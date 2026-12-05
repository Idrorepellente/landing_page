/**
 * Le candidature dall'app (lib/candidature.ts).
 *
 *   GET   → { consenso, candidature }   il permesso dell'automatico e le
 *           candidature dell'utente (senza codice), per il Profilo e per le
 *           pagine dello stream e del progetto
 *   POST  { artefatto: {kind, name, files, metrics}, origine: 'manual'|'auto' }
 *         → { ok, candidata, esito }
 *
 * Tutte e due le strade valgono solo con CAGR e Sharpe sopra le soglie del
 * team, e l'automatica anche solo con il permesso attivo. Altrimenti risponde
 * `candidata: false` senza salvare (`requisiti: false` se sono le metriche a
 * non bastare), senza dire di quanto: le soglie restano qui. L'app chiede
 * prima con le sole metriche (requisiti/ e verifica/) e non manda il codice
 * se la risposta e' no; il confronto si rifa' comunque, perche' l'app gira
 * sulla macchina di chi la usa e quella domanda la puo' saltare.
 *
 * L'utente è quello del token; senza: 401.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { tokenFromRequest, versioneValida } from '@/lib/appToken';
import { LIMITI } from '@/lib/raccolta';
import { consenso, controllaCandidatura, dellUtente, passa, salva, soglie,
         type Origine } from '@/lib/candidature';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function chi(req: NextRequest, pool: any): Promise<string | null> {
  const auth = tokenFromRequest(req);
  if (!auth || !(await versioneValida(auth, pool))) return null;
  return auth.uid;
}

export async function GET(req: NextRequest) {
  const pool = getPool();
  const uid = await chi(req, pool);
  if (!uid) return NextResponse.json({ error: 'token missing or expired' }, { status: 401 });
  try {
    const [attivo, mie] = await Promise.all([consenso(pool, uid), dellUtente(pool, uid)]);
    return NextResponse.json({ ok: true, consenso: attivo, candidature: mie });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const pool = getPool();
  const uid = await chi(req, pool);
  if (!uid) return NextResponse.json({ error: 'token missing or expired' }, { status: 401 });

  const grezzo = await req.text();
  if (Buffer.byteLength(grezzo, 'utf8') > LIMITI.byteRichiesta) {
    return NextResponse.json({ error: 'request too large' }, { status: 413 });
  }
  let b: any;
  try { b = JSON.parse(grezzo); } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }
  const origine: Origine | null = b?.origine === 'manual' ? 'manual'
    : b?.origine === 'auto' ? 'auto' : null;
  if (!origine) {
    return NextResponse.json({ error: 'origine must be "manual" or "auto"' }, { status: 400 });
  }
  const c = controllaCandidatura(b?.artefatto);
  if (!c.artefatto) return NextResponse.json({ error: c.motivo }, { status: 400 });

  try {
    if (origine === 'auto' && !(await consenso(pool, uid))) {
      return NextResponse.json({ ok: true, candidata: false, consenso: false });
    }
    if (!passa(c.artefatto.metrics, await soglie(pool))) {
      return NextResponse.json({ ok: true, candidata: false, requisiti: false });
    }
    const esito = await salva(pool, uid, c.artefatto, origine);
    return NextResponse.json({ ok: true, candidata: true, esito });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
