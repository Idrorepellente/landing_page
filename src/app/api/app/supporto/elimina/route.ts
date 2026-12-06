/**
 * Una richiesta di assistenza cancellata per sempre (lib/supporto.ts):
 *
 *   POST { id } → { eliminata }
 *
 * Solo chi amministra (403 agli altri); 404 se non c'e'. I messaggi se ne
 * vanno con lei.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { elimina, rispondi } from '@/lib/supporto';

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
