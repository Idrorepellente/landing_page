/**
 * Il ruolo dell'account collegato: amministratore, super amministratore.
 *
 * L'app lo chiedeva con il segreto della dashboard (/api/dashboard/admins),
 * che nell'app installata non c'e': chi amministrava vedeva «Administrator»
 * nell'abbonamento (chiesto con il token) e nessuna funzione da
 * amministratore. Con il token risponde per chi chiede, e per nessun altro.
 *
 * `admin` e `super` valgono per agire: servono anche la verifica in due
 * passaggi (`serve2fa` quando manca solo quella) e un token non revocato.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { tokenValido } from '@/lib/appToken';
import { getPool } from '@/lib/pg';
import { ruolo } from '@/lib/amministratori';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const pool = getPool();
  const auth = await tokenValido(req, pool);
  if (!auth) {
    return NextResponse.json({ error: 'token missing or expired' }, { status: 401 });
  }
  const r = await ruolo(auth.email, pool);
  return NextResponse.json({
    ok: true,
    email: String(auth.email).trim().toLowerCase(),
    admin: r.admin,
    super: r.super,
    nominato: r.nominato,
    serve2fa: r.serve2fa,
  });
}
