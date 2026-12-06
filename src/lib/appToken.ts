import crypto from 'node:crypto';
import { ruolo, ruoloNominale } from '@/lib/amministratori';

/**
 * Token PERSONALE dell'utente per l'app desktop.
 *
 * Sostituisce il segreto condiviso: prima ogni copia dell'app portava con sé la
 * stessa chiave, e chi la estraeva poteva interrogare il database di tutti.
 * Qui il token vale per un solo utente, scade, e la chiave che lo firma resta
 * sul server — nel pacchetto distribuito non c'è nulla di riutilizzabile.
 *
 * Formato: <payload base64url>.<firma base64url>, firma HMAC-SHA256.
 */

const DAY = 24 * 60 * 60 * 1000;
const DEFAULT_TTL = 30 * DAY;

export type AppTokenPayload = {
  uid: string;
  email: string;
  exp: number; // millisecondi epoch
  scopo?: string; // 'accesso' oppure il passo per cui vale (es. '2fa')
  ver?: number;   // versione dei token dell'utente: vedi verificaVersione
};

function secret(): string {
  // APP_TOKEN_SECRET è la chiave dedicata; in mancanza si riusa quella già
  // presente sul sito, così l'installazione non si blocca.
  const s =
    process.env.APP_TOKEN_SECRET ||
    process.env.DASHBOARD_API_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    '';
  return s;
}

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function unb64url(s: string): Buffer {
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

export function isConfigured(): boolean {
  return secret().length >= 16;
}

/**
 * `scopo` distingue un token d'accesso da un token di PASSAGGIO.
 *
 * Il codice del secondo fattore viaggia con un `challenge`, che finora era un
 * token identico a quello d'accesso: chi conosceva la password otteneva, per
 * dieci minuti, una chiave funzionante verso i dati — cioe' esattamente cio'
 * che il secondo fattore deve impedire.
 *
 * Un token con uno scopo diverso da 'accesso' non apre nulla: serve solo a
 * completare il passo per cui e' stato emesso.
 */
export function createToken(uid: string, email: string, ttlMs: number = DEFAULT_TTL,
                            scopo: string = 'accesso', ver?: number): string {
  const payload: AppTokenPayload = { uid, email, exp: Date.now() + ttlMs, scopo };
  // La versione rende il token REVOCABILE: senza, un token rubato resta
  // valido trenta giorni anche cambiando la password, e la vittima non ha
  // modo di chiudere fuori chi lo possiede.
  if (typeof ver === 'number') payload.ver = ver;
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(crypto.createHmac('sha256', secret()).update(body).digest());
  return `${body}.${sig}`;
}

/** Payload se il token è valido e non scaduto, altrimenti null. */
export function verifyToken(token: string | null | undefined): AppTokenPayload | null {
  if (!token || !isConfigured()) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;

  const expected = crypto.createHmac('sha256', secret()).update(body).digest();
  let got: Buffer;
  try {
    got = unb64url(sig);
  } catch {
    return null;
  }
  // confronto a tempo costante: evita di rivelare la firma un byte alla volta
  if (got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) return null;

  try {
    const payload = JSON.parse(unb64url(body).toString('utf8')) as AppTokenPayload;
    if (!payload?.uid || !payload?.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Legge il token dall'header Authorization: Bearer … oppure x-app-token. */
/**
 * Il token e' ancora valido per QUESTO utente?
 *
 * Confronta la versione che il token porta con quella sul database.
 * Incrementando `tokenVersion` si invalidano in un colpo tutti i token di
 * un utente — l'unica cosa che serve davvero quando non si sa quali siano
 * in giro.
 *
 * Un token senza `ver` (emesso prima della versione, o da una strada che non
 * la metteva: Google, il recupero della password) vale come versione 1:
 * resta buono finche' l'account non revoca niente, e cade con la prima
 * revoca. Prima valeva sempre, e «Sign out everywhere» lasciava aperti
 * proprio quei token. Nessuno viene scollegato da questa regola: chi non ha
 * mai revocato e' ancora alla versione 1.
 */
export async function versioneValida(p: AppTokenPayload | null,
                                     pool: any): Promise<boolean> {
  if (!p) return false;
  const ver = typeof p.ver === 'number' ? p.ver : 1;
  try {
    const r = await pool.query(
      'SELECT "tokenVersion" FROM "User" WHERE id = $1 LIMIT 1', [p.uid]);
    const attuale = Number(r.rows[0]?.tokenVersion ?? 1);
    return ver === attuale;
  } catch {
    // Colonna non ancora creata: si lascia passare. Un controllo che non si
    // puo' fare non deve chiudere fuori tutti.
    return true;
  }
}


/**
 * La versione attuale dei token dell'account, da mettere in ogni token che
 * si emette: senza, il token non si potrebbe revocare. Senza la colonna
 * (schema vecchio) undefined: il token esce senza versione, come prima.
 */
export async function versioneAttuale(pool: any, uid: string): Promise<number | undefined> {
  try {
    const r = await pool.query(
      'SELECT COALESCE("tokenVersion", 1) AS v FROM "User" WHERE id = $1 LIMIT 1', [uid]);
    return r.rows[0] ? Number(r.rows[0].v) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Revoca ogni token dell'account (la versione sale di uno) e ritorna la
 * versione nuova, per il token che si emette subito dopo.
 */
export async function revocaTutti(pool: any, uid: string): Promise<number | undefined> {
  try {
    const r = await pool.query(
      `UPDATE "User" SET "tokenVersion" = COALESCE("tokenVersion", 1) + 1
        WHERE id = $1 RETURNING "tokenVersion"`, [uid]);
    return r.rows[0] ? Number(r.rows[0].tokenVersion) : undefined;
  } catch {
    return undefined;
  }
}

/** Il token d'accesso dell'app per un account, con la sua versione. */
export async function tokenAccesso(pool: any, uid: string, email: string): Promise<string> {
  return createToken(uid, email, DEFAULT_TTL, 'accesso', await versioneAttuale(pool, uid));
}

/**
 * Il token della richiesta, se e' valido E non e' stato revocato (un cambio
 * di password, «Sign out everywhere»). Le rotte usano questa: con il solo
 * `tokenFromRequest` un token revocato continuava ad aprire rimborsi,
 * acquisti, incassi e sicurezza per trenta giorni, e revocarlo non chiudeva
 * fuori nessuno.
 */
export async function tokenValido(req: Request, pool: any): Promise<AppTokenPayload | null> {
  const p = tokenFromRequest(req);
  return p && (await versioneValida(p, pool)) ? p : null;
}

export function tokenFromRequest(req: Request): AppTokenPayload | null {
  const auth = req.headers.get('authorization') || '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const p = verifyToken(bearer || req.headers.get('x-app-token'));
  // Un token di PASSAGGIO non vale come token d'accesso. I token emessi prima
  // di questa distinzione non hanno `scopo`: valgono, altrimenti si
  // scollegherebbero tutti insieme senza motivo.
  if (p && p.scopo && p.scopo !== 'accesso') return null;
  return p;
}

/** Il token per un passo intermedio: verificato, ma solo per quel passo. */
export function verificaPassaggio(token: string | null | undefined,
                                  scopo: string): AppTokenPayload | null {
  const p = verifyToken(token);
  return p && p.scopo === scopo ? p : null;
}

/** Elenco degli amministratori, definito solo lato server. */
/** Solo le variabili d'ambiente. Sincrona, per i punti che non possono
 *  aspettare una lettura dal database. */
export function isAdmin(email: string | undefined): boolean {
  if (!email) return false;
  const list = [process.env.ADMIN_EMAILS, process.env.SUPER_ADMIN]
    .join(',')
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

/**
 * Nell'elenco degli amministratori secondo TUTTE le origini: le variabili e
 * la tabella, con le revoche (src/lib/amministratori.ts, la stessa regola
 * dell'elenco del pannello). Serve dove conta chi e' nominato: l'ammissione
 * alla beta, «non puoi togliere te stesso». Per AGIRE da amministratore si
 * usa `amministratoreAttivo`.
 *
 * Da quando gli amministratori si aggiungono dal pannello, guardare la sola
 * `ADMIN_EMAILS` non basta piu': chi e' stato nominato li' veniva rifiutato
 * dagli endpoint riservati, e svuotare quella variabile — cosa che il
 * pannello incoraggia a fare — toglieva l'accesso a tutti in un colpo. E chi
 * il pannello revocava doveva smettere di passare anche da qui.
 */
export async function isAdminCompleto(email: string | undefined,
                                      pool: any): Promise<boolean> {
  return (await ruoloNominale(email, pool)).admin;
}

/** Puo' agire da amministratore: nell'elenco E con la verifica in due
 *  passaggi accesa (src/lib/amministratori.ts, «Essere nell'elenco non
 *  basta per agire»). */
export async function amministratoreAttivo(email: string | undefined,
                                           pool: any): Promise<boolean> {
  return (await ruolo(email, pool)).admin;
}
