/**
 * Il pallino rosso di Messages nell'app: una sola chiamata per tutto cio' che
 * aspetta chi guarda.
 *
 *   GET → { n, supporto, rimborsi }
 *         per un utente le risposte del team non lette; per chi amministra i
 *         messaggi degli utenti non letti, comprese le richieste nuove
 *
 * Se le tabelle di una delle due parti mancano, quella parte vale zero: il
 * pallino dell'altra resta vero.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { rispondi } from '@/lib/rotteApp';
import { daLeggere as daLeggereSupporto } from '@/lib/supporto';
import { daLeggere as daLeggereRimborsi } from '@/lib/rimborsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getPool();
  return rispondi(req, db, async (chi) => {
    const [supporto, rimborsi] = await Promise.all([
      daLeggereSupporto(db, chi).catch(() => 0),
      daLeggereRimborsi(db, chi).catch(() => 0),
    ]);
    return { n: supporto + rimborsi, supporto, rimborsi };
  });
}
