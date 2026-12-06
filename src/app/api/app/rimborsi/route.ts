/**
 * Le richieste di rimborso (lib/rimborsi.ts, lib/rimborsiApertura.ts):
 *
 *   GET                         → { admin, richieste }  le proprie, o tutte per
 *                                 chi amministra (con chi le ha aperte)
 *   POST { artifactId, testo,   → { id, deviation, declared, observed }; 403 se
 *          nota?, osservate?,     l'artefatto non e' stato pagato da chi chiede,
 *          integrita? }           409 con { aperta } se ce n'e' gia' una aperta
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { rispondi } from '@/lib/rotteApp';
import { elenco } from '@/lib/rimborsi';
import { apri } from '@/lib/rimborsiApertura';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getPool();
  return rispondi(req, db, (chi) => elenco(db, chi));
}

export async function POST(req: NextRequest) {
  const db = getPool();
  const b: any = await req.json().catch(() => ({}));
  return rispondi(req, db, (chi) => apri(db, chi, b || {}));
}
