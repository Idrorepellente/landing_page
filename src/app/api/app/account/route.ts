/**
 * Le strade di prima per creare un account e cambiare la password dall'app.
 * Chiuse: la rotta resta per dire dove andare a chi la chiama ancora.
 *
 *   - `register` creava l'account senza provare che l'indirizzo fosse di chi
 *     lo scriveva: uno script ne faceva quanti ne voleva, con gli indirizzi
 *     degli altri. L'app si iscrive da /api/app/verify, con il codice spedito
 *     per email.
 *   - `password` chiedeva il solo token, senza la password di adesso e senza
 *     revocare le altre copie: chi avesse rubato il token poteva cambiarla e
 *     chiudere fuori il titolare. Si cambia da Security (/api/app/security) o
 *     con il recupero (/api/app/verify).
 */
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/pg';
import { betaAttiva, BETA_ISCRIZIONI_CHIUSE } from '@/lib/beta';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body: any = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'bad json' }, { status: 400 });

  if (body.action === 'password') {
    return NextResponse.json(
      { error: 'Change the password from Settings, Security.' }, { status: 410 });
  }
  // Con la beta attiva gli account li crea il sistema: il motivo si dice,
  // altrimenti chi prova a registrarsi riprova credendo a un guasto.
  if (await betaAttiva(getPool())) {
    return NextResponse.json(BETA_ISCRIZIONI_CHIUSE, { status: 403 });
  }
  return NextResponse.json(
    { error: 'Update Lyra to create an account: the address is confirmed with a code sent by email.' },
    { status: 410 });
}
