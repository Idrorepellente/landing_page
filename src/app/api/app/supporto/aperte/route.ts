/**
 * Gli argomenti su cui chi chiede ha gia' una richiesta aperta (lib/supporto.ts):
 *
 *   GET → { aperte: { tipo: id } }
 *
 * La pagina dell'abbonamento li usa per non proporre una seconda richiesta
 * sullo stesso argomento, che il sito rifiuterebbe.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { aperte, rispondi } from '@/lib/supporto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getPool();
  return rispondi(req, db, async (chi) => ({ aperte: await aperte(db, chi) }));
}
