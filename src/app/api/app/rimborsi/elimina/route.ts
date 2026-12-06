/**
 * Una richiesta di rimborso cancellata per sempre (lib/rimborsi.ts):
 *
 *   POST { id } → { eliminata }
 *
 * Solo chi amministra (403 agli altri); 404 se non c'e'. Se ne va con la sua
 * conversazione; acquisto, licenza e movimenti restano.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { rispondi } from '@/lib/rotteApp';
import { elimina } from '@/lib/rimborsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const db = getPool();
  const b: any = await req.json().catch(() => ({}));
  return rispondi(req, db, async (chi) => {
    await elimina(db, chi, b?.id);
    return { eliminata: String(b?.id ?? '') };
  });
}
