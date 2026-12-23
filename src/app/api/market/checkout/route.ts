import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { accountDi } from '@/lib/rotteApp';
import { stripeCall, configurato, baseUrl, ErroreStripe } from '@/lib/stripe';
import { dividiPagamento, idNuovo, masterKeyReady } from '@/lib/marketplace';
import { puoAcquistare } from '@/lib/abbonamenti';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Avvia l'acquisto UNA TANTUM di un artefatto.
 *
 * Il denaro si divide alla fonte: `application_fee_amount` resta alla
 * piattaforma, il resto va al conto collegato del venditore. Non transita mai
 * da un conto nostro verso il suo.
 *
 * Qui NON si concede nulla: l'accesso lo apre il webhook, quando Stripe
 * conferma l'incasso. Fidarsi del ritorno del browser vorrebbe dire regalare
 * artefatti a chiunque sappia costruire un URL.
 */
/**
 * Avvio di un acquisto.
 *
 * L'INTERA funzione sta dentro un `try`. Prima le prime query — lettura
 * dell'artefatto, controllo di un acquisto gia' in corso — erano fuori: se
 * una falliva, Next.js rispondeva 500 SENZA corpo, e all'utente arrivava un
 * nudo «HTTP 500». Un errore che non dice niente e' peggio di un errore
 * brutto: non si sa nemmeno da che parte cercare.
 */
export async function POST(req: NextRequest) {
  try {
    return await gestisci(req);
  } catch (e: any) {
    const testo = String(e?.message || e);
    if (/column|relation|does not exist|violates|constraint/i.test(testo)) {
      return NextResponse.json({
        error: 'Il database del sito non e\' pronto per gli acquisti.',
        detail: testo + '. Esegui marketplace_schema.sql sul Postgres.',
        raw: testo,
      }, { status: 500 });
    }
    return NextResponse.json({
      error: 'Errore del sito durante l\'acquisto.',
      detail: testo, raw: testo,
    }, { status: 500 });
  }
}

async function gestisci(req: NextRequest) {
  const auth = await accountDi(req, getPool());
  if (auth instanceof NextResponse) return auth;

  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'bad json' }, { status: 400 }); }
  const artifactId = String(body?.artifactId || '');
  if (!artifactId) return NextResponse.json({ error: 'artifactId mancante' }, { status: 400 });

  const pool = getPool();
  const a = await pool.query(
    `SELECT a.id, a.name, a.summary, a."priceCents", a.currency, a."pricePeriod",
            a."isForSale", a."ownerId" AS "authorId", a.delivery::text AS delivery,
            (COALESCE(a."isPublic", TRUE) AND a."publishedAt" IS NOT NULL) AS "inVetrina",
            s."providerRef" AS "sellerAcct", s."payoutsEnabled"
       FROM "Artifact" a
       LEFT JOIN "SellerAccount" s ON s."userId" = a."ownerId"
      WHERE a.id = $1`, [artifactId]);
  const art = a.rows[0];
  if (!art) return NextResponse.json({ error: 'artefatto inesistente' }, { status: 404 });

  // ── IL MARKETPLACE E' CHIUSO? ──────────────────────────────────────
  // Il controllo sta QUI e non solo nell'interfaccia: l'applicazione gira
  // sul computer di chi la usa, e chiunque puo' modificarla per chiamare
  // questa rotta lo stesso. L'unico punto che non si puo' aggirare e' il
  // server.
  //
  // Gli AMMINISTRATORI passano, e questa e' la meta' «scaricare» del loro
  // potere: devono poter prendere qualunque artefatto — gratuito o a
  // pagamento — per verificare una contestazione o controllare cosa c'e'
  // dentro una pubblicazione, anche a marketplace chiuso. Chi paga lo fa per
  // scelta (vedi `installa-admin` per la strada che non paga).
  const acquisto = await puoAcquistare(auth.email, pool);
  if (!acquisto.ok) {
    return NextResponse.json(
      { error: acquisto.error, detail: acquisto.detail, code: acquisto.codice },
      { status: 403 });
  }

  // ── E' IN VETRINA? ───────────────────────────────────────────────
  // Si ottiene solo cio' che e' in vetrina: pubblicato e pubblico. Un
  // artefatto ritirato dal suo autore, o nascosto da un amministratore
  // (che spegne "isPublic"), sparisce dall'app; senza questo controllo
  // bastava chiamare la rotta con il suo id per prenderlo lo stesso.
  // Chi amministra passa, come per il lucchetto.
  if (acquisto.via !== 'admin' && !art.inVetrina) {
    return NextResponse.json(
      { error: 'this artifact is not on the marketplace' }, { status: 404 });
  }

  // ── gratuito: licenza subito, nessun pagamento ──

  if (!art.isForSale || Number(art.priceCents || 0) <= 0) {
    const licId = idNuovo();
    const nuova = await pool.query(
      `INSERT INTO "License" (id, "artifactId", "userId", status, "expiresAt", "releaseId")
       SELECT $1,$2,$3,'active'::license_status, NULL,
              (SELECT id FROM "ArtifactRelease" WHERE "artifactId"=$2 AND "isCurrent" ORDER BY "createdAt" DESC LIMIT 1)
       ON CONFLICT ("artifactId","userId") DO NOTHING RETURNING id`, [licId, artifactId, auth.uid]);
    // un download per account: riprenderlo non ne conta un altro
    if (nuova.rows[0]) {
      await pool.query('UPDATE "Artifact" SET downloads = COALESCE(downloads,0) + 1 WHERE id = $1', [artifactId]);
    }
    return NextResponse.json({ ok: true, free: true, granted: true });
  }

  // ── controlli prima di chiedere soldi ──
  // Solo acquisto una tantum. L'abbonamento non e' implementato: rifiutare qui
  // e' meglio che incassare qualcosa che poi nessuno sa rinnovare o revocare.
  if (String(art.pricePeriod || 'once') !== 'once') {
    return NextResponse.json(
      { error: 'i pagamenti ricorrenti non sono ancora attivi: questo artefatto non e\' acquistabile' },
      { status: 400 });
  }
  if (!configurato()) {
    return NextResponse.json({ error: 'incasso non configurato sul sito (STRIPE_SECRET_KEY)' }, { status: 503 });
  }
  if (art.delivery === 'streamed' && !masterKeyReady()) {
    // meglio bloccare adesso che incassare e non poter consegnare
    return NextResponse.json({ error: 'consegna cifrata non configurata (MARKETPLACE_MASTER_KEY)' },
      { status: 503 });
  }
  if (art.authorId === auth.uid) {
    return NextResponse.json({ error: 'non puoi acquistare un tuo artefatto' }, { status: 400 });
  }
  if (!art.sellerAcct || !art.payoutsEnabled) {
    return NextResponse.json({ error: 'il venditore non puo\' ancora ricevere pagamenti' }, { status: 409 });
  }

  const gia = await pool.query(
    `SELECT id FROM "License" WHERE "artifactId"=$1 AND "userId"=$2 AND status='active'`,
    [artifactId, auth.uid]);
  if (gia.rows[0]) return NextResponse.json({ ok: true, alreadyOwned: true });

  // ── PAGAMENTO GIA' AVVIATO ─────────────────────────────────────────────
  // Si controllava solo la LICENZA. Ma fra il pagamento e la licenza c'e' il
  // webhook, e finche' quello non arriva la licenza non esiste: al ritorno
  // dal browser l'utente vedeva di nuovo «Acquista» e poteva pagare due volte
  // la stessa cosa.
  // Solo i pagamenti RECENTI bloccano. Una sessione abbandonata — scheda
  // chiusa, carta rifiutata, ripensamento — lascia una riga 'pending' che
  // altrimenti impedirebbe per sempre di riprovare: e' successo, e chi voleva
  // comprare non poteva piu' farlo in nessun modo.
  //
  // Quindici minuti: le sessioni di Stripe scadono dopo, e prima di allora
  // riaprire il pagamento e' rischioso perche' il primo potrebbe ancora
  // concludersi.
  const inCorso = await pool.query(
    `SELECT id, status::text AS status, "createdAt"
       FROM "Purchase"
      WHERE "artifactId"=$1 AND "buyerId"=$2
        AND (status = 'paid'
             OR (status = 'pending' AND "createdAt" > NOW() - INTERVAL '15 minutes'))
      ORDER BY "createdAt" DESC LIMIT 1`, [artifactId, auth.uid]);
  const att = inCorso.rows[0];
  if (att) {
    // 'paid' senza licenza significa che il webhook e' arrivato a meta': si
    // dice, invece di far pagare di nuovo.
    return NextResponse.json({
      ok: false,
      inAttesa: true,
      error: att.status === 'paid'
        ? 'Il pagamento risulta incassato, ma l\'accesso non e\' ancora aperto.'
        : 'Hai gia\' un pagamento in corso per questo artefatto.',
      detail: att.status === 'paid'
        ? 'Stripe ha confermato l\'incasso ma la licenza non e\' stata creata: '
          + 'il webhook non ha completato. Contatta il supporto indicando '
          + 'l\'acquisto ' + att.id + '.'
        : 'Se hai appena pagato, l\'accesso si apre entro pochi istanti: '
          + 'ricarica la pagina. Se invece hai chiuso o annullato il '
          + 'pagamento, potrai riprovare fra 15 minuti: prima non si puo\', '
          + 'perche\' quel pagamento potrebbe ancora concludersi.',
      purchaseId: att.id,
    }, { status: 409 });
  }

  const div = await dividiPagamento(Number(art.priceCents));
  const valuta = String(art.currency || 'EUR').toLowerCase();
  const purchaseId = idNuovo();
  const base = baseUrl(req);

  try {
    const sess = await stripeCall('/checkout/sessions', {
      mode: 'payment',
      client_reference_id: purchaseId,
      customer_email: auth.email,
      success_url: `${base}/marketplace/thank-you?p=${purchaseId}`,
      cancel_url: `${base}/marketplace?cancelled=1`,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: valuta,
          unit_amount: div.totalCents,
          product_data: {
            name: String(art.name || 'Artifact'),
            description: String(art.summary || '').slice(0, 300) || undefined,
          },
        },
      }],
      payment_intent_data: {
        application_fee_amount: div.feeCents,
        transfer_data: { destination: art.sellerAcct },
        metadata: { purchaseId, artifactId, buyerId: auth.uid, sellerId: art.authorId },
      },
      metadata: { purchaseId, artifactId, buyerId: auth.uid, sellerId: art.authorId },
      // 30 minuti invece di 24 ore: vedi il checkout degli abbonamenti.
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60 + 60,
    }, { idempotencyKey: 'co:' + purchaseId });

    await pool.query(
      `INSERT INTO "Purchase"
         (id, "artifactId", "buyerId", "sellerId", "amountCents", currency, status,
          provider, "providerRef", "feeCents", "netCents", "periodType")
       VALUES ($1,$2,$3,$4,$5,$6,'pending','stripe',$7,$8,$9,'once')`,
      [purchaseId, artifactId, auth.uid, art.authorId, div.totalCents,
       String(art.currency || 'EUR'), sess.id, div.feeCents, div.netCents]);

    return NextResponse.json({
      ok: true, url: sess.url, purchaseId,
      amountCents: div.totalCents, feeCents: div.feeCents, netCents: div.netCents,
    });
  } catch (e: any) {
    const st = e instanceof ErroreStripe ? e.status : 500;
    const testo = String(e?.message || e);

    // Un errore del DATABASE e un errore di STRIPE si somigliano da fuori —
    // entrambi 500 — ma hanno cause opposte: uno e' uno schema incompleto,
    // l'altro un problema di configurazione dei pagamenti. Dirlo evita di
    // cercare dalla parte sbagliata.
    if (/column|relation|violates|constraint/i.test(testo)) {
      return NextResponse.json({
        error: 'Il database del sito non e\' pronto per gli acquisti.',
        detail: 'Manca qualcosa nella tabella Purchase: ' + testo
              + '. Esegui marketplace_schema.sql sul Postgres.',
        raw: testo,
      }, { status: 500 });
    }
    return NextResponse.json({ error: testo, raw: testo }, { status: st });
  }
}
