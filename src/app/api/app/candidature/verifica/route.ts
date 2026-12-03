/**
 * La domanda dell'automatico, prima di mandare il codice (lib/candidature.ts).
 *
 *   POST { metrics: {cagr, sharpe} } → { ok, passa, consenso }
 *
 * Solo le metriche: il codice parte (api/app/candidature) solo se la risposta
 * è sì. Le soglie non escono di qui. Con il permesso spento la risposta è no.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { tokenFromRequest, versioneValida } from '@/lib/appToken';
import { consenso, metricheValide, passa, soglie } from '@/lib/candidature';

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
    const attivo = await consenso(pool, auth.uid);
    const m = metricheValide(b?.metrics);
    return NextResponse.json({ ok: true, consenso: attivo,
                               passa: attivo && passa(m, await soglie(pool)) });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
