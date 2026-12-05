/**
 * Le richieste di assistenza: discussioni fra chi chiede e il team, nella
 * pagina Messages dell'app (dashboard/supporto/; rotte in api/app/supporto/).
 *
 * Le regole stanno qui, non nell'app, che gira sul computer di chi la usa:
 *   - una richiesta nasce da «Contact support» con un argomento (TIPI), e ce
 *     n'e' una sola aperta per argomento: la successiva quando e' risolta;
 *   - chi l'ha aperta non scrive altro finche' il team non ha risposto; dopo
 *     la prima risposta scrive quanto vuole;
 *   - la risolve il team, e risolta la discussione e' chiusa per tutti.
 * Chi amministra (isAdminCompleto) vede tutte le richieste e scrive a nome
 * del team. I feedback sono un'altra cosa: si inviano e basta (app_feedback).
 *
 * Le tabelle e il travaso delle richieste di prima: lib/supportoTabelle.ts.
 */
import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAdminCompleto, tokenFromRequest, versioneValida } from '@/lib/appToken';
import { assicuraTabelle, travasa, TIPI } from '@/lib/supportoTabelle';

export { TIPI };

const TESTO_MAX = 8000;
const APERTA = 'You already have an open request on this topic: follow it in Messages. '
  + 'You can send a new one once it is resolved.';
const ATTESA = 'You can write again once the Lyra team has replied.';
const RISOLTA = 'This request is resolved.';
const NON_TROVATA = 'Conversation not found.';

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

function nuovoId(): string {
  return randomUUID().replace(/-/g, '').slice(0, 24);
}

function testoValido(testo: unknown): string {
  const t = String(testo ?? '').trim();
  if (!t) throw new Rifiuto(400, 'Empty message.');
  return t.slice(0, TESTO_MAX);
}

/** Gli argomenti con una richiesta aperta di chi chiede: { tipo: id }. */
export async function aperte(db: any, chi: Chi): Promise<Record<string, string>> {
  await assicuraTabelle(db);
  const r = await db.query(
    `SELECT topic, id FROM app_support_thread WHERE "userId" = $1 AND "resolvedAt" IS NULL`, [chi.uid]);
  return Object.fromEntries(r.rows.map((x: any) => [x.topic, x.id]));
}

/** Una richiesta nuova, con il testo come primo messaggio: l'id. */
export async function apri(db: any, chi: Chi, tipo: unknown, testo: unknown): Promise<string> {
  const argomento = String(tipo ?? '');
  if (!Object.prototype.hasOwnProperty.call(TIPI, argomento)) throw new Rifiuto(400, 'Unknown topic.');
  const corpo = testoValido(testo);
  await assicuraTabelle(db);
  const id = nuovoId();
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    // l'indice unico rifiuta la seconda richiesta aperta sullo stesso argomento
    const t = await c.query(
      `INSERT INTO app_support_thread (id, "userId", topic, subject) VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING RETURNING id`, [id, chi.uid, argomento, TIPI[argomento]]);
    if (t.rows.length) {
      await c.query(
        `INSERT INTO app_support_message (id, "threadId", "userId", "isAdmin", body, "readByUser", "readByAdmin")
         VALUES ($1, $2, $3, FALSE, $4, TRUE, FALSE)`, [nuovoId(), id, chi.uid, corpo]);
    }
    await c.query('COMMIT');
    if (!t.rows.length) {
      throw new Rifiuto(409, APERTA, { aperta: (await aperte(db, chi))[argomento] || null });
    }
    return id;
  } catch (e) {
    if (!(e instanceof Rifiuto)) await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** L'elenco per la pagina Messages: le proprie richieste o, per chi
 *  amministra, tutte, con chi le ha aperte. */
export async function elenco(db: any, chi: Chi): Promise<{ admin: boolean; discussioni: object[] }> {
  await assicuraTabelle(db);
  if (chi.admin) await travasa(db);
  const colonne = `t.id, t.topic, t.subject, t."createdAt", t."resolvedAt",
    (SELECT m.body FROM app_support_message m WHERE m."threadId" = t.id
      ORDER BY m."createdAt" DESC, m.id DESC LIMIT 1) AS "lastBody",
    (SELECT MAX(m."createdAt") FROM app_support_message m WHERE m."threadId" = t.id) AS "lastAt"`;
  const r = chi.admin
    ? await db.query(
      `SELECT ${colonne}, u.email, u.username, u."displayName",
         (SELECT COUNT(*)::int FROM app_support_message m
           WHERE m."threadId" = t.id AND NOT m."isAdmin" AND NOT m."readByAdmin") AS unread
         FROM app_support_thread t LEFT JOIN "User" u ON u.id = t."userId"
        ORDER BY "lastAt" DESC NULLS LAST LIMIT 200`)
    : await db.query(
      `SELECT ${colonne},
         (SELECT COUNT(*)::int FROM app_support_message m
           WHERE m."threadId" = t.id AND m."isAdmin" AND NOT m."readByUser") AS unread
         FROM app_support_thread t WHERE t."userId" = $1
        ORDER BY "lastAt" DESC NULLS LAST LIMIT 100`, [chi.uid]);
  return {
    admin: chi.admin,
    discussioni: r.rows.map((x: any) => ({
      id: x.id, topic: x.topic, subject: x.subject,
      who: chi.admin ? (x.email || x.username || x.displayName || 'User') : null,
      lastBody: x.lastBody || '', lastAt: x.lastAt || x.createdAt,
      unread: x.unread || 0, resolvedAt: x.resolvedAt,
    })),
  };
}

/** La discussione, se chi chiede la puo' vedere: la sua, o chiunque per chi amministra. */
async function discussione(db: any, chi: Chi, id: unknown): Promise<any | null> {
  const r = await db.query(
    `SELECT id, "userId", topic, "resolvedAt" FROM app_support_thread
      WHERE id = $1 AND ($2::boolean OR "userId" = $3)`, [String(id ?? ''), chi.admin, chi.uid]);
  return r.rows[0] || null;
}

/** I messaggi e quello che chi guarda puo' fare; segna letti quelli dell'altra parte. */
export async function leggi(db: any, chi: Chi, id: unknown): Promise<object> {
  await assicuraTabelle(db);
  const t = await discussione(db, chi, id);
  if (!t) throw new Rifiuto(404, NON_TROVATA);
  const m = await db.query(
    `SELECT id, "isAdmin", body, "createdAt", "readByUser", "readByAdmin"
       FROM app_support_message WHERE "threadId" = $1 ORDER BY "createdAt", id`, [t.id]);
  const daSegnare = m.rows.some((x: any) => x.isAdmin !== chi.admin
    && !(chi.admin ? x.readByAdmin : x.readByUser));
  if (daSegnare) {
    await db.query(chi.admin
      ? `UPDATE app_support_message SET "readByAdmin" = TRUE
          WHERE "threadId" = $1 AND NOT "isAdmin" AND NOT "readByAdmin"`
      : `UPDATE app_support_message SET "readByUser" = TRUE
          WHERE "threadId" = $1 AND "isAdmin" AND NOT "readByUser"`, [t.id]);
  }
  const aperta = !t.resolvedAt;
  const risposta = m.rows.some((x: any) => x.isAdmin);
  return {
    admin: chi.admin,
    risolta: !aperta,
    risoltaIl: t.resolvedAt,
    inAttesa: aperta && !chi.admin && !risposta,
    puoiScrivere: aperta && (chi.admin || risposta),
    puoiRisolvere: aperta && chi.admin,
    messaggi: m.rows.map((x: any) => ({ id: x.id, body: x.body, createdAt: x.createdAt, dalTeam: x.isAdmin })),
  };
}

/** Una risposta. Chi ha aperto la richiesta scrive solo dopo la prima
 *  risposta del team; nessuno scrive in una richiesta risolta. */
export async function scrivi(db: any, chi: Chi, id: unknown, testo: unknown): Promise<object> {
  const corpo = testoValido(testo);
  await assicuraTabelle(db);
  const t = await discussione(db, chi, id);
  if (!t) throw new Rifiuto(404, NON_TROVATA);
  if (t.resolvedAt) throw new Rifiuto(409, RISOLTA, { motivo: 'risolta' });
  // le stesse condizioni dentro l'inserimento: valgono anche per due invii insieme
  const r = await db.query(
    `INSERT INTO app_support_message (id, "threadId", "userId", "isAdmin", body, "readByUser", "readByAdmin")
     SELECT $1, t.id, t."userId", $2::boolean, $3, NOT $2::boolean, $2::boolean
       FROM app_support_thread t
      WHERE t.id = $4 AND t."resolvedAt" IS NULL
        AND ($2::boolean OR EXISTS (SELECT 1 FROM app_support_message a
                                     WHERE a."threadId" = t.id AND a."isAdmin"))
     RETURNING id, "createdAt"`, [nuovoId(), chi.admin, corpo, t.id]);
  if (!r.rows.length) {
    if (chi.admin) throw new Rifiuto(409, RISOLTA, { motivo: 'risolta' });
    throw new Rifiuto(409, ATTESA, { motivo: 'attesa' });
  }
  return { id: r.rows[0].id, body: corpo, createdAt: r.rows[0].createdAt, dalTeam: chi.admin };
}

/** La richiesta e' risolta: chiusa per tutti. Solo il team. */
export async function risolvi(db: any, chi: Chi, id: unknown): Promise<string> {
  if (!chi.admin) throw new Rifiuto(403, 'administrators only');
  await assicuraTabelle(db);
  const r = await db.query(
    `UPDATE app_support_thread SET "resolvedAt" = now()
      WHERE id = $1 AND "resolvedAt" IS NULL RETURNING "resolvedAt"`, [String(id ?? '')]);
  if (r.rows.length) return r.rows[0].resolvedAt;
  const t = await discussione(db, chi, id);
  if (!t) throw new Rifiuto(404, NON_TROVATA);
  return t.resolvedAt;                       // era gia' risolta
}

/** Quanti messaggi aspettano chi chiede: le risposte del team per un
 *  utente, i messaggi degli utenti per chi amministra. */
export async function daLeggere(db: any, chi: Chi): Promise<number> {
  await assicuraTabelle(db);
  if (chi.admin) await travasa(db);
  const r = chi.admin
    ? await db.query(
      `SELECT COUNT(*)::int AS n FROM app_support_message WHERE NOT "isAdmin" AND NOT "readByAdmin"`)
    : await db.query(
      `SELECT COUNT(*)::int AS n FROM app_support_message
        WHERE "userId" = $1 AND "isAdmin" AND NOT "readByUser"`, [chi.uid]);
  return r.rows[0]?.n || 0;
}
