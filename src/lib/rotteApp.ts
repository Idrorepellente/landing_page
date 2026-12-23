/**
 * Cio' che serve alle rotte dell'app: chi chiede, ricavato dal token
 * (`accountDi`), e per quelle con regole proprie (le richieste di assistenza,
 * lib/supporto.ts; le richieste di rimborso, lib/rimborsi.ts) una risposta
 * uniforme in cui i rifiuti arrivano con il loro codice e con cio' che serve a
 * chi li riceve (`rispondi`).
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { amministratoreAttivo, tokenFromRequest, versioneValida, type AppTokenPayload } from '@/lib/appToken';
import { oltreLeChiamate } from '@/lib/quote';

export type Chi = { uid: string; email: string; admin: boolean };

/** Un no, con il suo codice e cio' che serve a chi lo riceve. */
export class Rifiuto extends Error {
  constructor(public stato: number, messaggio: string, public extra: Record<string, unknown> = {}) {
    super(messaggio);
  }
}

function rifiutaAccesso(error: string): NextResponse {
  return NextResponse.json({ ok: false, error }, { status: 401 });
}

/**
 * L'account del token, entro le sue chiamate; altrimenti la risposta da
 * restituire cosi' com'e': 401 se il token manca, e' scaduto o e' stato
 * revocato, 429 se l'account ne ha fatte troppe (lib/quote.ts).
 *
 * E' il primo passo di ogni rotta con il token: le due cose stanno insieme
 * perche' nessuna rotta ne salti una.
 */
export async function accountDi(req: Request, db: any): Promise<AppTokenPayload | NextResponse> {
  const auth = tokenFromRequest(req);
  if (!auth) return rifiutaAccesso('token missing or expired: sign in again');
  // Il token e' firmato e non scaduto, ma potrebbe essere stato REVOCATO: e'
  // il controllo che rende utile cambiare la password dopo un furto.
  if (!(await versioneValida(auth, db))) return rifiutaAccesso('access revoked: sign in again');
  return (await oltreLeChiamate(auth.uid)) || auth;
}

/** La risposta di una rotta: chi chiede, poi il lavoro; i rifiuti col loro codice. */
export async function rispondi(req: NextRequest, db: any,
                               lavoro: (chi: Chi) => Promise<object>): Promise<NextResponse> {
  try {
    const auth = await accountDi(req, db);
    if (auth instanceof NextResponse) return auth;
    // `admin`: puo' agire da amministratore (nell'elenco e con la verifica in
    // due passaggi)
    const admin = await amministratoreAttivo(auth.email, db);
    return NextResponse.json({ ok: true, ...(await lavoro({ uid: auth.uid, email: auth.email, admin })) });
  } catch (e: any) {
    if (e instanceof Rifiuto) {
      return NextResponse.json({ error: e.message, ...e.extra }, { status: e.stato });
    }
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
