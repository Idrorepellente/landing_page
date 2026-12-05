/**
 * La domanda delle candidature a mano, prima di mandare il codice
 * (lib/candidature.ts).
 *
 *   POST { metrics: {cagr, sharpe} } → { ok, passa }
 *
 * Solo le metriche, come la domanda dell'automatico (verifica/route.ts), ma
 * senza il permesso di mezzo: la candidatura a mano e' una scelta esplicita
 * di chi la chiede. L'app manda il codice (api/app/candidature, origine
 * 'manual') solo se la risposta e' sì. Le soglie non escono di qui.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { tokenFromRequest, versioneValida } from '@/lib/appToken';
import { metricheValide, passa, soglie } from '@/lib/candidature';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const pool = getPool();
  const auth = tokenFromRequest(req);
  if (!auth || !(await versioneValida(auth, pool))) {
    return NextResponse.json({ error: 'token missing or expired' }, { status: 401 });
  }
  let b: any = {};
  try { b = await req.json(); } catch { /* vuoto */ }
  try {
    return NextResponse.json({ ok: true, passa: passa(metricheValide(b?.metrics), await soglie(pool)) });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
