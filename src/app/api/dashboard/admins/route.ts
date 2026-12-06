import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getPool } from '@/lib/pg';
import { daEnv, elenco } from '@/lib/amministratori';
import { autorizzaPannello, richiedente } from '@/lib/pannello';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * L'elenco degli amministratori, e chi puo' modificarlo (le tre origini e la
 * regola delle revoche: src/lib/amministratori.ts).
 *
 * Chi chiede: il segreto della dashboard, o il token di un amministratore
 * (lib/pannello.ts). Per modificare l'elenco serve il super amministratore.
 */
export async function GET(req: NextRequest) {
  const pool = getPool();
  const accesso = await autorizzaPannello(req, pool);
  if (accesso instanceof NextResponse) return accesso;
  const e = await elenco(pool);
  return NextResponse.json({
    ok: true,
    admins: e.admins,
    super: e.super,
    da_env: e.daEnv,
    da_tabella: e.daTabella,
    revocati: e.revocati,
    configured: e.admins.length > 0,
  });
}

/** Aggiunge o rimuove un amministratore. Solo il super amministratore. */
export async function POST(req: NextRequest) {
  try {
    const accesso = await autorizzaPannello(req, getPool(), { soloSuper: true });
    if (accesso instanceof NextResponse) return accesso;
    let b: any = {};
    try { b = await req.json(); } catch { /* vuoto */ }

    const chiede = richiedente(accesso, b);
    const azione = String(b?.azione || '').trim();
    const bersaglio = String(b?.email || '').trim().toLowerCase();

    const super_ = daEnv('SUPER_ADMIN');
    if (!super_.length) {
      return NextResponse.json({
        error: 'SUPER_ADMIN non impostato sul sito.',
        detail: 'Finche\' quella variabile e\' vuota nessuno puo\' cambiare '
              + 'l\'elenco: e\' il livello che regge tutti gli altri.',
      }, { status: 503 });
    }
    if (!chiede || !super_.includes(chiede)) {
      return NextResponse.json({
        error: 'solo il super amministratore puo\' modificare l\'elenco',
      }, { status: 403 });
    }
    if (!bersaglio.includes('@')) {
      return NextResponse.json({ error: 'invalid address' }, { status: 400 });
    }

    // ── NON SI RIMUOVE SE STESSI ─────────────────────────────────────────
    // Senza questo vincolo basta un clic distratto per restare senza nessuno
    // in grado di nominare amministratori, e l'unico rimedio sarebbe tornare
    // su Vercel: esattamente il passaggio che si voleva evitare.
    if (azione === 'rimuovi' && super_.includes(bersaglio)) {
      return NextResponse.json({
        error: 'Il super amministratore non puo\' essere rimosso.',
        detail: 'E\' l\'unico account che puo\' nominare gli altri: toglierlo '
              + 'lascerebbe l\'elenco senza nessuno in grado di modificarlo. '
              + 'Per cambiarlo si passa dalla variabile SUPER_ADMIN.',
      }, { status: 409 });
    }

    const pool = getPool();
    if (azione === 'aggiungi') {
      // `revocato = FALSE` esplicito: aggiungere qualcuno che era stato
      // revocato deve rimetterlo davvero, non lasciarlo a meta'.
      await pool.query(
        `INSERT INTO "AdminEmail"(email, "addedBy", revocato, nota)
         VALUES ($1, $2, FALSE, $3)
         ON CONFLICT (email) DO UPDATE
           SET "addedBy" = EXCLUDED."addedBy", revocato = FALSE`,
        [bersaglio, chiede, String(b?.nota || '').slice(0, 200) || null]);
      return NextResponse.json({ ok: true, email: bersaglio, azione });
    }
    if (azione === 'rimuovi') {
      // Si REVOCA, non si cancella soltanto. Cancellare basterebbe per chi e'
      // stato aggiunto dal pannello, ma non per chi compare in ADMIN_EMAILS:
      // quello tornerebbe al primo ricaricamento, perche' la variabile e'
      // ancora li'. Una riga di revoca vince su entrambe le origini.
      await pool.query(
        `INSERT INTO "AdminEmail"(email, "addedBy", revocato, nota)
         VALUES ($1, $2, TRUE, $3)
         ON CONFLICT (email) DO UPDATE
           SET revocato = TRUE, "addedBy" = EXCLUDED."addedBy"`,
        [bersaglio, chiede, String(b?.nota || '').slice(0, 200) || null]);
      return NextResponse.json({ ok: true, email: bersaglio, azione });
    }
    return NextResponse.json({ error: 'azione sconosciuta: aggiungi o rimuovi' },
                             { status: 400 });
  } catch (e: any) {
    const testo = String(e?.message || e);
    if (/relation .*AdminEmail.* does not exist/i.test(testo)) {
      return NextResponse.json({
        error: 'La tabella degli amministratori non esiste ancora.',
        detail: 'Esegui marketplace_admin.sql sul Postgres del sito.',
        raw: testo,
      }, { status: 500 });
    }
    return NextResponse.json({ error: testo, raw: testo }, { status: 500 });
  }
}
