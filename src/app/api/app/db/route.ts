import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { amministratoreAttivo } from '@/lib/appToken';
import { accountDi } from '@/lib/rotteApp';
import { puoPubblicare } from '@/lib/abbonamenti';
import { trovaQuery, cambiaStruttura, QUANTE, VERSIONE, type OpDef } from '@/lib/elencoQuery';
import { haUnaRegola, conIdentita, rigaSua } from '@/lib/identitaQuery';
import { eseguiQuery } from '@/lib/eseguiQuery';
import { senzaCodiceAltrui } from '@/lib/accessoArtefatto';
import { prendiGratuito } from '@/lib/acquistiGratuiti';
import { oltreLeScritture } from '@/lib/quote';
import { verificaCodice, fileDaPubblicazione, rifiuto, colonneArtefatto } from '@/lib/verificaCodice';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Canale dati dell'app desktop.
 *
 * L'app NON invia SQL: chiede una query per nome, scegliendola da un elenco
 * che il sito conosce in anticipo (lib/elencoQuery.ts). Tutto il resto viene
 * rifiutato, quindi non e' possibile leggere tabelle non previste ne' alterare
 * il database, nemmeno con un token valido.
 *
 * Ma l'app gira sulla macchina di chi la usa e il token e' suo: una query
 * dell'elenco si puo' chiamare a mano, con i valori che si vogliono. Prima di
 * eseguirla si controlla quindi, nell'ordine:
 *   1. il token, e che l'account non abbia superato le sue chiamate
 *      (lib/rotteApp.ts, lib/quote.ts);
 *   2. chi puo' usare quella query e su quali righe (lib/identitaQuery.ts), la
 *      riserva al team, il permesso di pubblicare (lib/abbonamenti.ts);
 *   3. quanto scrive (lib/quote.ts) e, se pubblica, il codice
 *      (lib/verificaCodice.ts).
 * E dalla risposta si toglie il codice dei prodotti che chi chiede non puo'
 * avere (lib/accessoArtefatto.ts).
 */

const WRITE = /^\s*(INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE)/i;

/** Niente dettagli: un elenco delle query valide aiuterebbe solo chi sonda, e
 *  sapere che una esiste ed e' negata e' gia' un'informazione. */
function nonAmmessa(): NextResponse {
  return NextResponse.json({ error: 'action not allowed' }, { status: 403 });
}

/** Il codice di un artefatto che entra nel marketplace: la stessa analisi
 *  dell'app, qui dove non si aggira. null se passa (o se non pubblica). */
async function codiceNonAmmesso(def: OpDef, params: any[]): Promise<NextResponse | null> {
  if (!/INSERT\s+INTO\s+"Artifact"/i.test(def.sql)) return null;
  const v = colonneArtefatto(def.sql, params);
  if (!v) return nonAmmessa();
  const file = fileDaPubblicazione(String(v.kind || ''), String(v.name || ''), v.code, v.files);
  if (!file.length) return null;
  try {
    const esito = await verificaCodice(file, String(v.kind || ''), String(v.name || ''));
    return esito.ok ? null : NextResponse.json({ ok: false, ...rifiuto(esito) }, { status: 422 });
  } catch (e: any) {
    return NextResponse.json(
      { error: 'the code check is not available right now: try again in a minute',
        detail: String(e?.message || e).slice(0, 300) },
      { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const db = getPool();
  const auth = await accountDi(req, db);
  if (auth instanceof NextResponse) return auth;

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }

  const def = trovaQuery(body?.op);
  if (!def || !haUnaRegola(def) || cambiaStruttura(def.sql)) return nonAmmessa();
  if (def.admin && !(await amministratoreAttivo(auth.email, db))) return nonAmmessa();

  // Pubblicare: lucchetto del marketplace, poi abbonamento. Gli amministratori
  // passano sopra entrambi. Qui la risposta DICE il motivo, al contrario delle
  // altre: sapere che il marketplace e' chiuso, o che serve un abbonamento, e'
  // utile a chi sta provando a pubblicare, ed e' cio' che l'app gli mostra.
  if (def.pubblica) {
    const esito = await puoPubblicare(auth.uid, auth.email, db);
    if (!esito.ok) {
      return NextResponse.json(
        { error: esito.error, detail: esito.detail, code: esito.codice }, { status: 403 });
    }
  }

  const mandati: unknown[] = Array.isArray(body?.params) ? body.params : [];
  const attesi = (def.sql.match(/%s/g) || []).length;
  if (mandati.length !== attesi) {
    return NextResponse.json(
      { error: `parametri attesi ${attesi}, ricevuti ${mandati.length}` }, { status: 400 });
  }
  const params = conIdentita(def, mandati, auth) as any[];

  try {
    const tetto = await oltreLeScritture(auth.uid, def.sql, params);
    if (tetto) return tetto;

    // Due scritture il sito le fa da se': di cio' che manda l'app conta solo
    // quale prodotto e' (lib/acquistiGratuiti.ts). Il download l'ha gia'
    // contato chi ha registrato l'acquisto: la richiesta a parte dell'app non
    // lo ripete.
    if (def.regola?.nome === 'conteggio-download') {
      return NextResponse.json({ ok: true, rows: [], rowCount: 1, write: true });
    }
    if (def.regola?.nome === 'acquisto-gratuito') {
      const admin = await amministratoreAttivo(auth.email, db);
      const preso = await prendiGratuito(db, { uid: auth.uid, admin }, String(params[def.regola.param]));
      return preso.ok
        ? NextResponse.json({ ok: true, rows: [], rowCount: 1, write: true })
        : NextResponse.json({ ok: false, error: preso.error }, { status: preso.stato });
    }

    if (!(await rigaSua(def, params, auth.uid, db))) return nonAmmessa();
    const codice = await codiceNonAmmesso(def, params);
    if (codice) return codice;

    const r = await eseguiQuery(db, def.sql, params);
    return NextResponse.json({
      ok: true,
      rows: def.admin ? r.rows : await senzaCodiceAltrui(r.rows, auth, db),
      rowCount: r.rowCount,
      write: WRITE.test(def.sql) || undefined,
      nota: r.nota,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) }, { status: 500 });
  }
}

/** Diagnostica: dice se il token è valido, senza rivelare altro. */
export async function GET(req: NextRequest) {
  const db = getPool();
  const auth = await accountDi(req, db);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json({
    ok: true,
    email: auth.email,
    admin: await amministratoreAttivo(auth.email, db),
    ops: QUANTE,
    version: VERSIONE,
  });
}

/**
 * Verifica di allineamento.
 *
 * L'app invia le impronte delle query che intende usare e riceve l'elenco di
 * quelle che il sito non conosce. Serve a distinguere subito "il sito e'
 * indietro di un aggiornamento" da un guasto vero: sono situazioni con gli
 * stessi sintomi ma rimedi opposti. Non espone nulla — chi chiede possiede gia'
 * le impronte, e non si restituisce mai il testo delle query.
 */
export async function PUT(req: NextRequest) {
  const auth = await accountDi(req, getPool());
  if (auth instanceof NextResponse) return auth;
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }
  const wanted: string[] = Array.isArray(body?.ops) ? body.ops.map(String) : [];
  const missing = wanted.filter((h) => !trovaQuery(h));
  return NextResponse.json({
    ok: missing.length === 0,
    richieste: wanted.length,
    sconosciute: missing.length,
    ops: QUANTE,
  });
}
