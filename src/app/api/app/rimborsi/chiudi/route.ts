/**
 * Chiudere una richiesta di rimborso (lib/rimborsi.ts):
 *
 *   POST { id, nota? }  → { status, avvisato }  'withdrawn' per chi l'ha
 *                         aperta, 'rejected' per chi amministra (la nota resta
 *                         agli atti e compare nella conversazione); 409 se e'
 *                         gia' chiusa. `avvisato`: e' partita l'email a chi
 *                         l'ha aperta (la manda il sito)
 *
 * Il rimborso non passa da qui: api/market/refund.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { rispondi } from '@/lib/rotteApp';
import { chiudi } from '@/lib/rimborsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const db = getPool();
  const b: any = await req.json().catch(() => ({}));
  return rispondi(req, db, (chi) => chiudi(db, chi, b?.id, b?.nota));
}
