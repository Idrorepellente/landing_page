/**
 * Chi puo' usare le rotte del pannello Admin dell'app (/api/dashboard/*).
 *
 * Due strade:
 *   - il segreto condiviso (DASHBOARD_API_SECRET), come prima: le macchine di
 *     chi sviluppa;
 *   - il token personale di un amministratore: l'app installata, che il
 *     segreto non lo ha e non deve averlo (finirebbe in ogni copia). Il
 *     token deve essere ancora valido (non revocato) e l'account deve avere
 *     la verifica in due passaggi accesa (src/lib/amministratori.ts).
 *
 * Con il token chi chiede e' l'account del token. Il campo `richiedente` del
 * corpo vale solo con il segreto: con il token chiunque potrebbe scriverci
 * l'indirizzo di un altro.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { checkSecret } from '@/lib/dashApi';
import { tokenValido } from '@/lib/appToken';
import { ruolo } from '@/lib/amministratori';

export type Pannello = { via: 'segreto' | 'token'; email: string | null };

/** Chi chiede, o la risposta di rifiuto da restituire cosi' com'e'.
 *  `soloSuper`: con il token serve il super amministratore. */
export async function autorizzaPannello(req: NextRequest, pool: any,
                                        opz: { soloSuper?: boolean } = {}): Promise<Pannello | NextResponse> {
  if (checkSecret(req)) return { via: 'segreto', email: null };
  const auth = await tokenValido(req, pool);
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const r = await ruolo(auth.email, pool);
  if (r.serve2fa) {
    return NextResponse.json({
      error: 'two-step verification required',
      detail: 'The administrator tools need two-step verification on this account: '
            + 'turn it on in Settings, Security.',
      code: 'serve_2fa',
    }, { status: 403 });
  }
  if (!r.admin || (opz.soloSuper && !r.super)) {
    return NextResponse.json({
      error: opz.soloSuper ? 'super administrator only' : 'administrators only',
    }, { status: 403 });
  }
  return { via: 'token', email: String(auth.email).trim().toLowerCase() };
}

/** Chi ha chiesto, per i registri e i controlli delle rotte: l'account del
 *  token, oppure (solo con il segreto) il campo del corpo. */
export function richiedente(a: Pannello, corpo: any, ripiego = ''): string {
  if (a.via === 'token') return a.email || '';
  return String(corpo?.richiedente || ripiego).trim().toLowerCase();
}
