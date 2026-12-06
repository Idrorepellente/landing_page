/**
 * Gli esiti dei controlli del team su una richiesta di rimborso
 * (lib/rimborsi.ts), solo per chi amministra:
 *
 *   POST { id, integrita?, verifica? }  → { integrita, verifica }
 *       integrita: il confronto dei file installati con quelli venduti
 *       verifica:  il backtest sui dati del sistema; entra anche nella
 *                  conversazione, con l'esito allegato
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { rispondi } from '@/lib/rotteApp';
import { salvaControlli } from '@/lib/rimborsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const db = getPool();
  const b: any = await req.json().catch(() => ({}));
  return rispondi(req, db, (chi) => salvaControlli(db, chi, b?.id,
                                                    { integrita: b?.integrita, verifica: b?.verifica }));
}
