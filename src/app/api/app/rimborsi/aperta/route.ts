/**
 * La richiesta di rimborso ancora aperta di chi chiede su un artefatto
 * (lib/rimborsi.ts):
 *
 *   GET ?artifactId=  → { id }  null se non ce n'e'
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { rispondi } from '@/lib/rotteApp';
import { aperta } from '@/lib/rimborsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getPool();
  const artifactId = req.nextUrl.searchParams.get('artifactId');
  return rispondi(req, db, async (chi) => ({ id: await aperta(db, chi, artifactId) }));
}
