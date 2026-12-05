/**
 * Le richieste di assistenza dall'app (lib/supporto.ts).
 *
 *   GET                    → { admin, discussioni }  le proprie richieste o,
 *                            per chi amministra, tutte
 *   POST { tipo, testo }   → { id }  una richiesta nuova, con il testo come
 *                            primo messaggio; 409 con { aperta } se ce n'e'
 *                            gia' una aperta sullo stesso argomento
 *
 * Chi chiede e' quello del token; senza: 401.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { apri, elenco, rispondi } from '@/lib/supporto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getPool();
  return rispondi(req, db, (chi) => elenco(db, chi));
}

export async function POST(req: NextRequest) {
  const db = getPool();
  const b: any = await req.json().catch(() => ({}));
  return rispondi(req, db, async (chi) => ({ id: await apri(db, chi, b?.tipo, b?.testo) }));
}
