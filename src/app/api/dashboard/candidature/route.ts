/**
 * Le candidature, dal pannello admin dell'app (lib/candidature.ts).
 *
 *   GET                → { soglie, totali, voci }   l'elenco, senza codice
 *   GET ?ids=a,b,c     → { artefatti }              quelle scelte, con i file
 *   POST { soglie: {sharpe, cagr}, richiedente } → { soglie }
 *
 * Stesso canale delle altre rotte del pannello: il segreto della dashboard o
 * il token di un amministratore (lib/pannello.ts).
 * Le soglie si leggono e si scrivono solo da qui.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { autorizzaPannello, richiedente } from '@/lib/pannello';
import { getPool } from '@/lib/pg';
import { conFile, elenco, impostaSoglie, quantiConsensi, soglie } from '@/lib/candidature';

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
    const [s, voci, consensi] = await Promise.all([soglie(pool), elenco(pool), quantiConsensi(pool)]);
    return NextResponse.json({
      ok: true,
      soglie: { sharpe: s.sharpe, cagr: s.cagr },
      predefinite: s.predefinite,
      totali: {
        candidature: voci.length,
        utenti: new Set(voci.map((v) => v.userId)).size,
        automatiche: voci.filter((v) => v.origin === 'auto').length,
        consensi,
        ultima: voci[0]?.updatedAt || null,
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
  const chi = richiedente(accesso, b, 'admin');
  try {
    const s = await impostaSoglie(getPool(), b?.soglie, chi);
    if (!s) {
      return NextResponse.json({ error: 'thresholds must be numbers: sharpe between -100 and 100, '
                                        + 'cagr (a fraction) between -1 and 100' }, { status: 400 });
    }
    return NextResponse.json({ ok: true, soglie: s });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
