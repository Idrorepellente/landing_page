/**
 * Il pallino rosso dell'app (lib/supporto.ts):
 *
 *   GET → { n }  le risposte del team non lette, per un utente; i messaggi
 *                degli utenti non letti, per chi amministra
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { daLeggere, rispondi } from '@/lib/supporto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getPool();
  return rispondi(req, db, async (chi) => ({ n: await daLeggere(db, chi) }));
}
