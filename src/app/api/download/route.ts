import { NextResponse } from 'next/server';
import { ultimiRilasci } from '@/lib/scarica/github';

/** GET /api/download: versione, nome e peso degli ultimi file per Windows e Linux, per il pulsante Scarica. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const ultimi = await ultimiRilasci();
  if (!ultimi) return NextResponse.json({ error: 'GitHub non risponde' }, { status: 502 });
  return NextResponse.json(ultimi, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600' } });
}
