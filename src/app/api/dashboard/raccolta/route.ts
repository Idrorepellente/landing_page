/**
 * La raccolta degli artefatti, dal pannello admin dell'app (lib/raccolta.ts).
 *
 *   GET                → { attiva, totali, voci }   l'elenco, senza codice
 *                                                   (con i risultati delle strategie)
 *   GET ?ids=a,b,c     → { artefatti }              quelli scelti, con i file
 *   POST { attiva, richiedente } → { attiva }       l'interruttore
 *
 * Stesso canale delle altre rotte del pannello (vendite, beta,
 * amministratori): il segreto della dashboard, che sta solo nell'ambiente di
 * chi sviluppa, o il token di un amministratore (lib/pannello.ts).
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { autorizzaPannello, richiedente } from '@/lib/pannello';
import { getPool } from '@/lib/pg';
import { raccoltaAttiva, impostaRaccolta } from '@/lib/impostazioni';
import { elenco, conFile } from '@/lib/raccolta';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const accesso = await autorizzaPannello(req, getPool());
  if (accesso instanceof NextResponse) return accesso;
  const pool = getPool();
  try {
    const ids = req.nextUrl.searchParams.get('ids');
    if (ids !== null) {
      return NextResponse.json({ ok: true, artefatti: await conFile(pool, ids.split(',')) });
    }
    const [attiva, voci] = await Promise.all([raccoltaAttiva(pool), elenco(pool)]);
    const utenti = new Set(voci.map((v) => v.userId));
    return NextResponse.json({
      ok: true,
      attiva,
      totali: {
        artefatti: voci.length,
        utenti: utenti.size,
        byte: voci.reduce((s, v) => s + v.bytes, 0),
        ultimo: voci[0]?.updatedAt || null,
      },
      voci,
    });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const accesso = await autorizzaPannello(req, getPool());
  if (accesso instanceof NextResponse) return accesso;
  let b: any = {};
  try { b = await req.json(); } catch { /* vuoto */ }
  if (typeof b?.attiva !== 'boolean') {
    return NextResponse.json({ error: 'missing "attiva" (true or false)' }, { status: 400 });
  }
  const chi = richiedente(accesso, b, 'admin');
  try {
    const attiva = await impostaRaccolta(b.attiva, chi, getPool());
    return NextResponse.json({ ok: true, attiva });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
