import { NextResponse } from 'next/server';
import { daSegnalare, segnala } from '@/lib/seo/indexnow';

export const dynamic = 'force-dynamic';

/**
 * Il cron di Vercel si riconosce dal segreto, se CRON_SECRET è fra le
 * variabili del progetto, altrimenti dal nome con cui si presenta.
 */
function dalCron(testata: Headers): boolean {
  const segreto = process.env.CRON_SECRET;
  return segreto ? testata.get('authorization') === `Bearer ${segreto}` : !!testata.get('user-agent')?.startsWith('vercel-cron/');
}

/**
 * GET /api/indexnow, chiamato ogni giorno dal cron di Vercel (vercel.json).
 * Se il sito è stato pubblicato nelle ultime ore segnala le pagine cambiate,
 * altrimenti non fa niente. A chi non è il cron risponde 401: chi prova il
 * sito in locale, o un motore che passa di qui, non segnala niente.
 */
export async function GET(req: Request) {
  if (!dalCron(req.headers)) return NextResponse.json({ ok: false }, { status: 401 });
  const pagine = daSegnalare(new Date(process.env.PUBBLICATO_IL!), new Date());
  if (!pagine.length) return NextResponse.json({ ok: true, segnalate: 0 });
  const stato = await segnala(pagine);
  const ok = stato === 200 || stato === 202;
  if (!ok) console.error('IndexNow ha risposto', stato);
  return NextResponse.json({ ok, segnalate: ok ? pagine.length : 0, stato }, { status: ok ? 200 : 502 });
}
