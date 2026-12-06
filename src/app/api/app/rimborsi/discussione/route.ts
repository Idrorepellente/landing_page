/**
 * Una richiesta di rimborso (lib/rimborsi.ts):
 *
 *   GET  ?id=            → il riepilogo, i messaggi e cosa puo' fare chi guarda
 *                          (puoiScrivere, puoiRitirare, puoiRespingere,
 *                          puoiRimborsare, inAttesa, chiusa); segna letti
 *                          quelli dell'altra parte
 *   POST { id, testo }   → { messaggio }  una risposta; 409 con
 *                          { motivo: 'attesa' } se chi l'ha aperta scrive
 *                          prima della risposta del team, { motivo:
 *                          'chiusa' } se e' chiusa
 *
 * La propria richiesta, o qualunque per chi amministra; altrimenti 404.
 */
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { rispondi } from '@/lib/rotteApp';
import { leggi, scrivi } from '@/lib/rimborsi';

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
