/**
 * Il permesso dell'automatico, dal Profilo dell'app (lib/candidature.ts).
 *
 *   POST { attiva: boolean } → { ok, consenso }
 *
 * Per account: vale su ogni computer dove l'utente ha fatto l'accesso.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { accountDi } from '@/lib/rotteApp';
import { impostaConsenso } from '@/lib/candidature';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const pool = getPool();
  const auth = await accountDi(req, pool);
  if (auth instanceof NextResponse) return auth;
  let b: any = {};
  try { b = await req.json(); } catch { /* vuoto */ }
  if (typeof b?.attiva !== 'boolean') {
    return NextResponse.json({ error: 'missing "attiva" (true or false)' }, { status: 400 });
  }
  try {
    return NextResponse.json({ ok: true, consenso: await impostaConsenso(pool, auth.uid, b.attiva) });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
