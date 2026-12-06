import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { getPool } from '@/lib/pg';
import { isConfigured, tokenAccesso } from '@/lib/appToken';
import { betaAttiva, BETA_ISCRIZIONI_CHIUSE } from '@/lib/beta';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Creazione account per l'app desktop.
 *
 * L'hashing avviene sul server: l'app non maneggia mai `passwordHash`, né in
 * lettura né in scrittura. Le query che toccano quel campo sono infatti escluse
 * dall'elenco delle operazioni consentite (vedi appQueries.json).
 *
 *   POST { action: "register", email, username, password, displayName? }
 *
 * Il cambio di password non sta piu' qui (`action: "password"` risponde 410):
 * bastava il token, senza la password di adesso e senza revocare le altre
 * copie, e chi avesse rubato il token poteva cambiarla e chiudere fuori il
 * titolare. Si cambia da Security (/api/app/security, con la password di
 * adesso) o con il recupero (/api/app/verify, con il codice per email).
 */

function cuid(): string {
  return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
}

export async function POST(req: NextRequest) {
  if (!isConfigured()) {
    return NextResponse.json(
      { error: 'APP_TOKEN_SECRET is not set on the site' },
      { status: 503 },
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }

  const action = String(body?.action || 'register');
  if (action === 'password') {
    return NextResponse.json(
      { error: 'Change the password from Settings, Security.' }, { status: 410 });
  }
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');

  if (!email || password.length < 8) {
    return NextResponse.json(
      { error: 'email mancante o password troppo corta (minimo 8 caratteri)' },
      { status: 400 },
    );
  }

  try {
    const pool = getPool();

    // ------------------------------------------------------------ iscrizione
    // ---- NIENTE ISCRIZIONI DURANTE LA BETA -------------------------------
    // Con la beta attiva NESSUNO crea un account da se', nemmeno un indirizzo
    // ammesso: gli account li crea il sistema, uno per ogni richiesta dal
    // form del sito (fino al limite) e quelli aggiunti dal pannello (vedi
    // lib/betaAccount.ts). Il motivo si DICE: chi prova a registrarsi deve
    // sapere dove andare, altrimenti riprova all'infinito credendo a un
    // guasto.
    if (await betaAttiva(pool)) {
      return NextResponse.json(BETA_ISCRIZIONI_CHIUSE, { status: 403 });
    }

    const username = String(body?.username || '').trim() || email.split('@')[0];
    const displayName = String(body?.displayName || '').trim() || username;

    const dup = await pool.query(
      'SELECT id FROM "User" WHERE lower(email) = $1 OR lower(username) = $2 LIMIT 1',
      [email, username.toLowerCase()],
    );
    if (dup.rows.length) {
      return NextResponse.json({ error: 'Email o username già in uso.' }, { status: 409 });
    }

    const id = cuid();
    const hash = await bcrypt.hash(password, 12);
    await pool.query(
      'INSERT INTO "User"(id, email, username, "passwordHash", "displayName", "createdAt") VALUES ($1,$2,$3,$4,$5, now())',
      [id, email, username, hash, displayName],
    );

    return NextResponse.json({
      ok: true,
      token: await tokenAccesso(pool, id, email),
      user: { id, email, username, displayName },
    });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
