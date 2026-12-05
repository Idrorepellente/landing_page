/**
 * Una richiesta di assistenza (lib/supporto.ts):
 *
 *   GET  ?id=            → i messaggi e cosa puo' fare chi guarda
 *                          (puoiScrivere, puoiRisolvere, inAttesa, risolta);
 *                          segna letti quelli dell'altra parte
 *   POST { id, testo }   → { messaggio }  una risposta; 409 con
 *                          { motivo: 'attesa' } se chi l'ha aperta scrive
 *                          prima della risposta del team, { motivo:
 *                          'risolta' } se e' chiusa
 *
 * La propria richiesta, o qualunque per chi amministra; altrimenti 404.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { leggi, rispondi, scrivi } from '@/lib/supporto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getPool();
  const id = req.nextUrl.searchParams.get('id');
  return rispondi(req, db, (chi) => leggi(db, chi, id));
}

export async function POST(req: NextRequest) {
  const db = getPool();
  const b: any = await req.json().catch(() => ({}));
  return rispondi(req, db, async (chi) => ({ messaggio: await scrivi(db, chi, b?.id, b?.testo) }));
}
