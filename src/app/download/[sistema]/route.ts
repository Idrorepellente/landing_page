import { NextResponse } from 'next/server';
import { indirizzoPer } from '@/lib/scarica/github';

/**
 * GET /download/windows e /download/linux: l'ultimo file pubblicato per quel
 * sistema. Un indirizzo che non cambia mai, da mettere anche in un messaggio:
 * il file lo sceglie il sito ogni volta (src/lib/scarica). Se GitHub non
 * risponde, la pagina delle release.
 */
export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ sistema: string }> }) {
  const dove = await indirizzoPer((await params).sistema);
  if (!dove) return NextResponse.json({ error: 'windows o linux' }, { status: 404 });
  return NextResponse.redirect(dove, { status: 302, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
