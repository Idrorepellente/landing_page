/**
 * Una richiesta di assistenza risolta (lib/supporto.ts):
 *
 *   POST { id } → { risoltaIl }
 *
 * Solo chi amministra (403 agli altri). Risolta, la discussione e' chiusa per
 * tutti, e chi l'ha aperta puo' mandarne una nuova sullo stesso argomento.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { risolvi, rispondi } from '@/lib/supporto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const db = getPool();
  const b: any = await req.json().catch(() => ({}));
  return rispondi(req, db, async (chi) => ({ risoltaIl: await risolvi(db, chi, b?.id) }));
}
