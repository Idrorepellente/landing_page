/**
 * La raccolta degli artefatti dall'app (lib/raccolta.ts).
 *
 *   GET   → { attiva }: l'app lo chiede prima di leggere i file, così da
 *           raccolta spenta nessun codice esce dal computer
 *   POST  { artefatti: [{kind, name, files: [{name, code}], metrics?}], origine }
 *         → { ok, attiva, nuovi, aggiornati, invariati, scartati }
 *         (`metrics`: { cagr, sharpe } dell'ultimo backtest di una strategia)
 *
 * L'utente è quello del token, sempre: l'app non manda chi è, e se lo
 * mandasse non conterebbe. Senza accesso: 401, e l'app non manda nulla.
 *
 * Da raccolta spenta il POST risponde 200 senza salvare: l'invio è una cosa
 * di cui l'utente non sa nulla, e un errore qui non deve diventare niente
 * di visibile dall'altra parte.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { tokenFromRequest, versioneValida } from '@/lib/appToken';
import { raccoltaAttiva } from '@/lib/impostazioni';
import { controlla, salva, LIMITI, type ArtefattoInArrivo } from '@/lib/raccolta';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function chi(req: NextRequest, pool: any): Promise<string | null> {
  const auth = tokenFromRequest(req);
  if (!auth || !(await versioneValida(auth, pool))) return null;
  return auth.uid;
}

export async function GET(req: NextRequest) {
  const pool = getPool();
  if (!(await chi(req, pool))) {
    return NextResponse.json({ error: 'token missing or expired' }, { status: 401 });
  }
  return NextResponse.json({ ok: true, attiva: await raccoltaAttiva(pool) });
}

export async function POST(req: NextRequest) {
  const pool = getPool();
  const uid = await chi(req, pool);
  if (!uid) {
    return NextResponse.json({ error: 'token missing or expired' }, { status: 401 });
  }
  if (!(await raccoltaAttiva(pool))) {
    return NextResponse.json({ ok: true, attiva: false, nuovi: 0, aggiornati: 0,
                               invariati: 0, scartati: 0 });
  }

  const grezzo = await req.text();
  if (Buffer.byteLength(grezzo, 'utf8') > LIMITI.byteRichiesta) {
    return NextResponse.json({ error: 'request too large' }, { status: 413 });
  }
  let b: any;
  try { b = JSON.parse(grezzo); } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }
  const lista = Array.isArray(b?.artefatti) ? b.artefatti : [];
  if (!lista.length || lista.length > LIMITI.artefattiRichiesta) {
    return NextResponse.json({ error: 'from 1 to ' + LIMITI.artefattiRichiesta + ' artifacts' },
                             { status: 400 });
  }

  // Un artefatto che non va (nome, file, misura) si scarta da solo: gli altri
  // della stessa richiesta si salvano lo stesso.
  const buoni: ArtefattoInArrivo[] = [];
  let scartati = 0;
  for (const x of lista) {
    const c = controlla(x);
    if (c.artefatto) buoni.push(c.artefatto);
    else scartati++;
  }
  const origine = ['backtest', 'project'].includes(String(b?.origine)) ? String(b.origine) : '';
  try {
    const esito = buoni.length ? await salva(pool, uid, buoni, origine)
                               : { nuovi: 0, aggiornati: 0, invariati: 0 };
    return NextResponse.json({ ok: true, attiva: true, ...esito, scartati });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
