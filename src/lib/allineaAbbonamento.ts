/**
 * La rilettura dell'abbonamento da Stripe, quando il database potrebbe non
 * saperne abbastanza.
 *
 * La strada di tutti i giorni resta il webhook: Stripe avvisa in un secondo o
 * due e il database si aggiorna da solo. Ma un evento può non arrivare (una
 * destinazione registrata senza quel tipo di evento, un errore che Stripe
 * smette di ritentare dopo tre giorni) oppure arrivare a una versione del sito
 * che lo legge male. È successo con la disdetta dal portale: elaborata dal
 * codice di prima, è rimasta non vista, e rimandare l'evento dal pannello di
 * Stripe non serve, perché il webhook scarta un evento già visto (è la sua
 * protezione contro il doppio accredito). Senza un'altra strada uno stato
 * sbagliato resterebbe sbagliato per sempre.
 *
 * L'altra strada è chiedere a Stripe com'è l'abbonamento ADESSO e scriverlo
 * con la stessa traduzione del webhook (lib/abbonamentoStripe.ts). Quando:
 *   - la prima volta che l'app chiede lo stato di un abbonamento che sta su
 *     Stripe: così si raddrizza anche ciò che era già sbagliato;
 *   - poi al massimo una volta all'ora;
 *   - e ogni 15 secondi nei 15 minuti dopo l'apertura del portale, perché lì
 *     la persona cambia qualcosa fuori dall'app e sta guardando lo schermo in
 *     attesa della conferma.
 * Il turno lo prende UNA richiesta sola (una UPDATE con la condizione): più
 * richieste insieme, anche da istanze diverse del sito, non moltiplicano le
 * chiamate a Stripe.
 *
 * Non fa mai fallire chi chiede. Se Stripe non risponde, o tarda più di pochi
 * secondi, resta lo stato del database e si riprova al turno dopo.
 */
import { stripeCall, configurato } from '@/lib/stripe';
import { assicuraCatalogo } from '@/lib/allineaCatalogo';
import { abbonamentoAggiornato } from '@/lib/abbonamentoStripe';

/** Di norma: al massimo una rilettura all'ora per persona. */
const DI_NORMA = '1 hour';
/** Dopo l'apertura del portale: una ogni 15 secondi, per 15 minuti (l'app
 *  ricontrolla per 10 minuti dopo aver aperto una pagina di Stripe). */
const IN_ATTESA = '15 seconds';
const ATTESA = '15 minutes';
/** Oltre questo tempo Stripe non si aspetta: si risponde con il database. */
const TEMPO_MAX_MS = 4000;

function messaggio(e: any): string {
  return String(e?.message || e).slice(0, 300);
}

/**
 * La persona sta per cambiare qualcosa sul portale di Stripe: per i prossimi
 * 15 minuti lo stato si rilegge spesso. Si chiama quando si apre il portale.
 */
export async function attendiCambio(pool: any, uid: string): Promise<void> {
  if (!uid) return;
  try {
    await assicuraCatalogo(pool);
    await pool.query(
      `UPDATE "User" SET "subscriptionWatchUntil" = NOW() + $2::interval WHERE id = $1`,
      [uid, ATTESA]);
  } catch (e: any) {
    console.error('[abbonamento] portal wait not recorded:', messaggio(e));
  }
}

/**
 * Rilegge da Stripe l'abbonamento di questa persona, se è il suo turno, e lo
 * scrive. Da chiamare prima di leggere lo stato che si restituisce all'app.
 */
export async function allineaSeServe(pool: any, uid: string): Promise<void> {
  if (!uid || !configurato()) return;
  let subId = '';
  try {
    await assicuraCatalogo(pool);
    const r = await pool.query(
      `UPDATE "User" SET "subscriptionCheckedAt" = NOW()
        WHERE id = $1
          AND COALESCE("stripeSubscriptionId", '') <> ''
          -- chiuso su Stripe è chiuso per sempre: rileggerlo non dice nulla
          AND "subscriptionStatus" <> 'cancelled'
          -- attivato a mano (senza scadenza): non viene da Stripe, e Stripe
          -- non lo tocca, anche se l'account ha avuto un abbonamento prima
          AND NOT ("subscriptionStatus" = 'subscribed' AND "subscriptionUntil" IS NULL)
          AND ("subscriptionCheckedAt" IS NULL
               OR "subscriptionCheckedAt" < NOW() - $2::interval
               OR ("subscriptionWatchUntil" > NOW()
                   AND "subscriptionCheckedAt" < NOW() - $3::interval))
        RETURNING "stripeSubscriptionId" AS sub`,
      [uid, DI_NORMA, IN_ATTESA]);
    subId = String(r.rows[0]?.sub || '');
  } catch (e: any) {
    // Colonne assenti (allineamento del catalogo non riuscito): si legge il
    // database com'è, e il webhook continua a fare il suo lavoro.
    console.error('[abbonamento] Stripe re-read skipped:', messaggio(e));
    return;
  }
  if (!subId) return;

  try {
    const sub = await stripeCall(`/subscriptions/${encodeURIComponent(subId)}`, undefined,
                                 { timeoutMs: TEMPO_MAX_MS });
    await abbonamentoAggiornato(pool, sub);
  } catch (e: any) {
    console.error('[abbonamento] subscription not re-read from Stripe:', subId, messaggio(e));
  }
}
