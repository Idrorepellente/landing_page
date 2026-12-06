/**
 * Cio' che serve alle rotte dell'app con regole proprie (le richieste di
 * assistenza, lib/supporto.ts; le richieste di rimborso, lib/rimborsi.ts):
 * chi chiede, ricavato dal token, e una risposta uniforme in cui i rifiuti
 * arrivano con il loro codice e con cio' che serve a chi li riceve.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAdminCompleto, tokenFromRequest, versioneValida } from '@/lib/appToken';

export type Chi = { uid: string; email: string; admin: boolean };

/** Un no, con il suo codice e cio' che serve a chi lo riceve. */
export class Rifiuto extends Error {
  constructor(public stato: number, messaggio: string, public extra: Record<string, unknown> = {}) {
    super(messaggio);
  }
}

/** Chi chiede, dal token; null se manca o non vale piu'. */
export async function chiChiede(req: NextRequest, db: any): Promise<Chi | null> {
  const auth = tokenFromRequest(req);
  if (!auth || !(await versioneValida(auth, db))) return null;
  return { uid: auth.uid, email: auth.email, admin: await isAdminCompleto(auth.email, db) };
}

/** La risposta di una rotta: chi chiede, poi il lavoro; i rifiuti col loro codice. */
export async function rispondi(req: NextRequest, db: any,
                               lavoro: (chi: Chi) => Promise<object>): Promise<NextResponse> {
  try {
    const chi = await chiChiede(req, db);
    if (!chi) return NextResponse.json({ error: 'token missing or expired' }, { status: 401 });
    return NextResponse.json({ ok: true, ...(await lavoro(chi)) });
  } catch (e: any) {
    if (e instanceof Rifiuto) {
      return NextResponse.json({ error: e.message, ...e.extra }, { status: e.stato });
    }
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
