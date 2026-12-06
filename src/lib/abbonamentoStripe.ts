/**
 * Un abbonamento di Stripe tradotto nelle colonne di "User".
 *
 * Sta qui, e non nel webhook, perche' lo scrivono DUE strade: l'evento che
 * Stripe consegna (api/market/webhook) e la rilettura che il sito fa da se'
 * quando l'app chiede lo stato (lib/allineaAbbonamento.ts). Due copie della
 * stessa traduzione divergerebbero alla prima correzione, e una disdetta
 * letta in un modo dal webhook e in un altro dalla rilettura e' proprio il
 * genere di errore che si vede solo in produzione.
 */
import { periodoValido, tierDelPiano, TIER_MAX } from '@/lib/abbonamenti';

/**
 * La fine del periodo pagato.
 *
 * Si guarda in DUE posti e non per abbondanza: Stripe ha spostato
 * `current_period_end` dall'abbonamento alla singola voce, e il sito dichiara
 * una versione dell'API configurabile (`STRIPE_API_VERSION`). Leggere solo il
 * primo posto significa che, cambiando versione, la scadenza arriva vuota e
 * ogni abbonato risulta scaduto subito — cioe' tutti perdono l'accesso in
 * blocco il giorno dell'aggiornamento.
 */
function finePeriodo(sub: any): Date | null {
  const n = Number(sub?.current_period_end
    ?? sub?.items?.data?.[0]?.current_period_end
    ?? 0);
  return n > 0 ? new Date(n * 1000) : null;
}

/** Lo stato di Stripe tradotto nel nostro, e se dà diritto a pubblicare. */
function traduciStato(stripeStatus: string): { stato: string; vale: boolean } {
  switch (String(stripeStatus || '').toLowerCase()) {
    case 'active':
    case 'trialing':
      return { stato: 'subscribed', vale: true };
    // Pagamento rifiutato: Stripe ritenta per giorni. Nel frattempo
    // l'abbonamento NON vale — dare il servizio a chi non lo sta pagando e
    // poi toglierlo è peggio che non darlo subito.
    case 'past_due':
    case 'unpaid':
    case 'incomplete':
    case 'paused':
      return { stato: 'past_due', vale: false };
    case 'canceled':
    case 'incomplete_expired':
      return { stato: 'cancelled', vale: false };
    default:
      return { stato: 'none', vale: false };
  }
}

/**
 * Scrive lo stato dell'abbonamento a partire dall'oggetto di Stripe.
 *
 * È IL SOLO PUNTO che tocca `subscriptionStatus` e `subscriptionTier`. Vale
 * per un abbonamento nuovo, per un rinnovo, per un cambio di livello e per
 * una disdetta fatta dal portale: in tutti i casi l'oggetto che arriva
 * descrive lo stato COMPLETO, quindi riscriverlo tutto è giusto ed è anche
 * idempotente — lo stesso evento consegnato due volte lascia lo stesso
 * risultato.
 *
 * Chi è stato attivato A MANO durante la beta non ha un abbonamento su
 * Stripe, quindi nessun evento lo riguarda e nessun evento lo tocca.
 */
export async function abbonamentoAggiornato(pool: any, sub: any): Promise<void> {
  const meta = sub?.metadata || {};
  const subId = String(sub?.id || '');
  const customer = String(sub?.customer || '');

  // Chi è: prima i metadati (li scriviamo noi al checkout), poi l'id del
  // cliente, poi l'id dell'abbonamento. Tre strade perché un evento che non
  // si sa a chi attribuire è un pagamento incassato e non accreditato.
  let uid = String(meta.uid || '');
  if (!uid && customer) {
    const r = await pool.query(
      'SELECT id FROM "User" WHERE "stripeCustomerId" = $1 LIMIT 1', [customer]);
    uid = String(r.rows[0]?.id || '');
  }
  if (!uid && subId) {
    const r = await pool.query(
      'SELECT id FROM "User" WHERE "stripeSubscriptionId" = $1 LIMIT 1', [subId]);
    uid = String(r.rows[0]?.id || '');
  }
  if (!uid) {
    console.error('[webhook] subscription without a known user:', subId, customer);
    return;
  }

  const { stato, vale } = traduciStato(sub?.status);
  // Il livello si riconosce prima dal CODICE del piano (nei metadati da
  // novembre 2026) e dal PRODOTTO Stripe, poi dal numero. Il numero da solo
  // non basta: Desk era il livello 3 prima che arrivasse Quant, e un
  // abbonamento Desk nato allora porta ancora «tier 3» nei metadati.
  const prodotto = String(sub?.items?.data?.[0]?.price?.product?.id
    || sub?.items?.data?.[0]?.price?.product || '');
  let tierPiano = await tierDelPiano(String(meta.code || ''), prodotto, pool);
  if (!tierPiano) tierPiano = Number(meta.tier || 0);
  const tier = vale && tierPiano >= 1 && tierPiano <= TIER_MAX ? tierPiano : 0;
  const periodo = periodoValido(meta.periodo)
    || (String(sub?.items?.data?.[0]?.price?.recurring?.interval || '') === 'year'
        ? 'annual' : 'monthly');
  const fine = finePeriodo(sub);
  // Disdetta chiesta ma periodo in corso: resta attivo fino alla fine. Senza
  // questa distinzione si toglierebbe l'accesso a qualcuno che ha pagato.
  //
  // Stripe la scrive in due modi. Prima con `cancel_at_period_end` vero (e la
  // data in `cancel_at`, o la fine del periodo); dalle API «basil», con la
  // fatturazione flessibile, e con «dahlia» (quella del sito, lib/stripe.ts)
  // il portale mette solo la data in `cancel_at` e lascia il flag falso.
  // Leggere il solo flag voleva dire non vedere mai una disdetta fatta dal
  // portale: l'app restava su «Cancel trial» e non confermava nulla.
  // Un abbonamento gia' chiuso non ha una disdetta in attesa, anche se Stripe
  // manda ancora `cancel_at` nell'ultimo evento.
  const dataDisdetta = Number(sub?.cancel_at || 0);
  const disdetta = stato !== 'cancelled' && (sub?.cancel_at_period_end || dataDisdetta > 0)
    ? (dataDisdetta > 0 ? new Date(dataDisdetta * 1000) : fine)
    : null;

  await pool.query(
    `UPDATE "User"
        SET "subscriptionStatus"     = $2::subscription_status,
            "subscriptionTier"       = $3,
            "subscriptionUntil"      = $4,
            "subscriptionPeriod"     = $5,
            "subscriptionCancelAt"   = $6,
            "stripeSubscriptionId"   = $7,
            "stripeCustomerId"       = COALESCE("stripeCustomerId", $8)
      WHERE id = $1`,
    [uid, stato, tier, fine, periodo, disdetta, subId || null, customer || null]);

  // ── la prova ──────────────────────────────────────────────────────────
  // In una UPDATE a parte, perche' le due colonne sono le ultime arrivate:
  // le aggiunge l'allineamento del catalogo (lib/allineaCatalogo.ts, passato
  // qui sopra con tierDelPiano), e se quello non e' riuscito lo stato
  // dell'abbonamento qui sopra deve essere scritto lo stesso.
  //   - `subscriptionTrialEnd`: la fine della prova finche' la prova e' in
  //     corso; vuota quando finisce (o se non c'e' mai stata);
  //   - `trialUsedAt`: la prima volta che l'account ha una prova. Non si
  //     svuota mai: la prova e' una per account.
  const fineProva = Number(sub?.trial_end || 0);
  const inProva = String(sub?.status || '').toLowerCase() === 'trialing'
    && fineProva * 1000 > Date.now();
  try {
    await pool.query(
      `UPDATE "User"
          SET "subscriptionTrialEnd" = $2,
              "trialUsedAt" = CASE WHEN $3::boolean
                                   THEN COALESCE("trialUsedAt", NOW())
                                   ELSE "trialUsedAt" END
        WHERE id = $1`,
      [uid, inProva ? new Date(fineProva * 1000) : null, fineProva > 0]);
  } catch (e: any) {
    console.error('[webhook] trial columns not written (the plan catalog is not aligned yet,'
                  + ' see the Plans card in the admin panel):', String(e?.message || e));
  }
}
