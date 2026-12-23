/**
 * prove/prova-pannello.mjs — chi amministra dall'app installata: il token al
 * posto del segreto della dashboard, con le sue regole.
 *
 *     npm run build                    (una volta, dopo ogni modifica)
 *     PROVA_PG=postgres://utente@localhost:5432/postgres node prove/prova-pannello.mjs
 *
 *   A. il ruolo (api/app/ruolo): nell'elenco e con la verifica in due
 *      passaggi; senza, «serve2fa»; revocato dal pannello, niente;
 *   B. le rotte del pannello (api/dashboard/*) con il token di chi amministra,
 *      e chi chiede e' l'account del token, non un campo del corpo;
 *   C. la revoca («Sign out everywhere»): il token revocato non apre piu'
 *      niente, nemmeno le rotte che prima non controllavano;
 *   D. accendere la verifica in due passaggi vuole la password (chi entra
 *      solo con Google non ne ha una: la pagina lo sa, e basta il codice);
 *   E. ogni token si revoca: anche quelli senza versione (Google e il
 *      recupero, prima) cadono con la prima revoca; il recupero della
 *      password revoca le altre copie e da' un token con la versione nuova;
 *      il cambio di password con il solo token e' chiuso; l'iscrizione, con
 *      il codice spedito all'indirizzo, da' un token con la versione.
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { Client, Pool } = require(require.resolve('pg', { paths: [RADICE] }));
const bcrypt = require(require.resolve('bcryptjs', { paths: [RADICE] }));

const PG = process.env.PROVA_PG;
if (!PG) {
  console.log('PROVA_PG non impostata: serve un Postgres locale (vedi l\'intestazione).');
  process.exit(2);
}
if (!fs.existsSync(path.join(RADICE, '.next', 'BUILD_ID'))) {
  console.log('Manca la build: esegui prima «npm run build».');
  process.exit(2);
}

const DB_NOME = 'prova_pannello';
const SEGRETO_APP = 'segreto-di-prova-abbastanza-lungo-1234';
const SEGRETO_DASH = 'segreto-dashboard-di-prova-5678';
const PASSWORD = 'password-di-prova-1';
const SUPER = 'super@prova.it';
const ADMIN = 'admin@prova.it';
const SENZA2FA = 'senza2fa@prova.it';
const REVOCATO = 'revocato@prova.it';

let ok = 0;
const fallite = [];
function verifica(cond, testo, dettaglio = '') {
  if (cond) { ok++; console.log('  OK   ' + testo); }
  else {
    fallite.push(testo + (dettaglio ? ' — ' + dettaglio : ''));
    console.log('  FAIL ' + testo + (dettaglio ? '  ' + dettaglio : ''));
  }
}
function portaLibera() {
  return new Promise((ok_) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok_(p)); });
  });
}
function b64url(x) { return Buffer.from(x).toString('base64url'); }
/** Firmato come createToken del sito (lib/appToken.ts). */
function token(uid, email, ver = 1) {
  const corpo = b64url(JSON.stringify({ uid, email, exp: Date.now() + 3600_000, scopo: 'accesso', ver }));
  return corpo + '.' + b64url(crypto.createHmac('sha256', SEGRETO_APP).update(corpo).digest());
}
/** Come i token di Google e del recupero prima della correzione: senza versione. */
function tokenSenzaVersione(uid, email) {
  const corpo = b64url(JSON.stringify({ uid, email, exp: Date.now() + 3600_000, scopo: 'accesso' }));
  return corpo + '.' + b64url(crypto.createHmac('sha256', SEGRETO_APP).update(corpo).digest());
}
/** Il contenuto di un token. */
function carico(tok) {
  try { return JSON.parse(Buffer.from(String(tok).split('.')[0], 'base64url').toString()); } catch { return {}; }
}
/** Il codice di un'app di autenticazione (RFC 6238), come lib/totp.ts. */
function totp(segreto) {
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of segreto.toUpperCase().replace(/[^A-Z2-7]/g, '')) bits += alfabeto.indexOf(c).toString(2).padStart(5, '0');
  const chiave = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(Date.now() / 30000), 4);
  const h = crypto.createHmac('sha1', chiave).update(buf).digest();
  const o = h[h.length - 1] & 0x0f;
  return String((((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0');
}

// ------------------------------------------------------------- database
const amm = new Client({ connectionString: PG });
await amm.connect();
await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME} WITH (FORCE)`);
await amm.query(`CREATE DATABASE ${DB_NOME}`);
const u = new URL(PG); u.pathname = '/' + DB_NOME;
const db = new Pool({ connectionString: u.toString(), max: 3 });
db.on('error', () => {});
await db.query(fs.readFileSync(path.join(RADICE, 'prove', 'sql', 'utenti.sql'), 'utf8'));
const hash = bcrypt.hashSync(PASSWORD, 4);
await db.query(
  `INSERT INTO "User"(id, email, username, "passwordHash", "displayName", "twoFactorMode") VALUES
     ('u-super', '${SUPER}', 'super', $1, 'Super', 'email'),
     ('u-admin', '${ADMIN}', 'admin', $1, 'Admin', 'email'),
     ('u-senza', '${SENZA2FA}', 'senza', $1, 'Senza', 'none'),
     ('u-revocato', '${REVOCATO}', 'revocato', $1, 'Revocato', 'email'),
     ('u-uno', 'uno@prova.it', 'uno', $1, 'Uno', 'none')`, [hash]);
await db.query(
  `INSERT INTO "User"(id, email, username, "passwordHash", "displayName", "twoFactorMode", "googleSub")
   VALUES ('u-google', 'google@prova.it', 'google', '$google$', 'Google', 'none', 'g-123')`);
// come marketplace_admin.sql
await db.query(`
  CREATE TABLE "AdminEmail" (email TEXT PRIMARY KEY, "addedBy" TEXT NOT NULL,
                             "addedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(), nota TEXT,
                             revocato BOOLEAN NOT NULL DEFAULT FALSE);
  INSERT INTO "AdminEmail"(email, "addedBy", revocato) VALUES ('${REVOCATO}', '${SUPER}', TRUE);`);

// ------------------------------------------------------------- sito
const PORTA = await portaLibera();
const BASE = `http://127.0.0.1:${PORTA}`;
const env = {
  ...process.env,
  DATABASE_URL: u.toString(), PGSSLMODE: 'disable',
  APP_TOKEN_SECRET: SEGRETO_APP, DASHBOARD_API_SECRET: SEGRETO_DASH,
  SUPER_ADMIN: SUPER, ADMIN_EMAILS: [ADMIN, SENZA2FA, REVOCATO].join(','),
  NEXT_TELEMETRY_DISABLED: '1', STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '',
};
const nextBin = require.resolve('next/dist/bin/next', { paths: [RADICE] });
const sito = spawn(process.execPath, [nextBin, 'start', '-p', String(PORTA), '-H', '127.0.0.1'],
                   { cwd: RADICE, env, stdio: ['ignore', 'pipe', 'pipe'] });
sito.stdout.on('data', () => {});
sito.stderr.on('data', () => {});

async function richiesta(metodo, percorso, { tok, corpo, segreto } = {}) {
  const h = { 'Content-Type': 'application/json' };
  if (tok) h.Authorization = 'Bearer ' + tok;
  if (segreto) h['x-dashboard-secret'] = SEGRETO_DASH;
  const r = await fetch(BASE + percorso, { method: metodo, headers: h,
                                           body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  const testo = await r.text();
  let d = {};
  try { d = JSON.parse(testo); } catch { /* non JSON */ }
  return { st: r.status, d, testo: testo.slice(0, 300) };
}

const T = {
  super: token('u-super', SUPER), admin: token('u-admin', ADMIN), senza: token('u-senza', SENZA2FA),
  revocato: token('u-revocato', REVOCATO), uno: token('u-uno', 'uno@prova.it'),
};

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }

  console.log('\nA. Il ruolo');
  let r = await richiesta('GET', '/api/app/ruolo', { tok: T.super });
  verifica(r.st === 200 && r.d.admin && r.d.super && !r.d.serve2fa, 'il super amministratore', r.testo);
  r = await richiesta('GET', '/api/app/ruolo', { tok: T.admin });
  verifica(r.d.admin === true && r.d.super === false && r.d.email === ADMIN, 'un amministratore', r.testo);
  r = await richiesta('GET', '/api/app/ruolo', { tok: T.senza });
  verifica(r.d.admin === false && r.d.nominato === true && r.d.serve2fa === true,
           'nell\'elenco ma senza verifica in due passaggi: non agisce, e lo si sa', r.testo);
  r = await richiesta('GET', '/api/app/ruolo', { tok: T.revocato });
  verifica(r.d.admin === false && r.d.nominato === false,
           'revocato dal pannello: niente, anche se la variabile lo nomina ancora', r.testo);
  r = await richiesta('GET', '/api/app/ruolo', { tok: T.uno });
  verifica(r.d.admin === false && r.d.nominato === false && r.d.serve2fa === false, 'chi non amministra', r.testo);
  r = await richiesta('GET', '/api/app/ruolo');
  verifica(r.st === 401, 'senza token: 401');

  console.log('\nB. Il pannello con il token');
  r = await richiesta('GET', '/api/dashboard/admins', { tok: T.admin });
  verifica(r.st === 200 && r.d.admins.includes(ADMIN) && !r.d.admins.includes(REVOCATO),
           'chi amministra legge l\'elenco (i revocati no)', r.testo);
  r = await richiesta('GET', '/api/dashboard/admins', { tok: T.senza });
  verifica(r.st === 403 && r.d.code === 'serve_2fa', 'senza verifica in due passaggi: 403 e il perche\'', r.testo);
  r = await richiesta('GET', '/api/dashboard/admins', { tok: T.uno });
  verifica(r.st === 403, 'chi non amministra: 403', r.testo);
  r = await richiesta('GET', '/api/dashboard/admins', { tok: T.revocato });
  verifica(r.st === 403, 'il revocato: 403', r.testo);
  r = await richiesta('GET', '/api/dashboard/admins');
  verifica(r.st === 401, 'senza niente: 401', r.testo);
  r = await richiesta('GET', '/api/dashboard/admins', { segreto: true });
  verifica(r.st === 200, 'il segreto della dashboard vale come prima', r.testo);
  r = await richiesta('POST', '/api/dashboard/vendite',
                      { tok: T.admin, corpo: { bloccato: false, richiedente: 'qualcun.altro@prova.it' } });
  const lucchetto = await db.query(`SELECT "updatedBy" FROM "AppSetting" WHERE chiave LIKE '%' ORDER BY "updatedAt" DESC LIMIT 1`)
    .catch(() => ({ rows: [] }));
  verifica(r.st === 200 && r.d.bloccato === false && lucchetto.rows[0]?.updatedBy === ADMIN,
           'il marketplace si apre con il token, e agli atti c\'e\' l\'account del token, non il corpo',
           r.testo + ' ' + JSON.stringify(lucchetto.rows));
  r = await richiesta('POST', '/api/dashboard/admins', { tok: T.admin, corpo: { azione: 'aggiungi', email: 'nuovo@prova.it' } });
  verifica(r.st === 403, 'aggiungere un amministratore: solo il super amministratore', r.testo);
  r = await richiesta('POST', '/api/dashboard/admins',
                      { tok: T.super, corpo: { azione: 'aggiungi', email: 'nuovo@prova.it', richiedente: 'falso@prova.it' } });
  const nomina = await db.query(`SELECT "addedBy" FROM "AdminEmail" WHERE email = 'nuovo@prova.it'`);
  verifica(r.st === 200 && nomina.rows[0]?.addedBy === SUPER,
           'il super amministratore aggiunge, e risulta lui a farlo', r.testo + ' ' + JSON.stringify(nomina.rows));

  console.log('\nC. La revoca');
  r = await richiesta('GET', '/api/app/abbonamento', { tok: T.admin });
  verifica(r.st === 200 && r.d.admin === true, 'prima: il token apre l\'abbonamento, da amministratore', r.testo);
  r = await richiesta('POST', '/api/app/security', { tok: T.admin, corpo: { action: 'disconnetti_tutto' } });
  verifica(r.st === 200 && /signed out/.test(r.d.nota || ''), '«Sign out everywhere»', r.testo);
  const chiuse = [];
  for (const [metodo, percorso, corpo] of [
    ['GET', '/api/app/ruolo'], ['GET', '/api/app/abbonamento'], ['GET', '/api/app/security'],
    ['GET', '/api/dashboard/admins'], ['GET', '/api/market/admin/payments'],
    ['POST', '/api/market/refund', { purchaseId: 'nessuno' }], ['POST', '/api/app/rimborsi/chiudi', { id: 'x' }],
  ]) {
    r = await richiesta(metodo, percorso, { tok: T.admin, corpo });
    if (r.st !== 401) chiuse.push(`${percorso}: ${r.st}`);
  }
  verifica(!chiuse.length, 'dopo: il token revocato non apre piu\' niente (401 ovunque)', chiuse.join(' | '));
  r = await richiesta('GET', '/api/app/ruolo', { tok: token('u-admin', ADMIN, 2) });
  verifica(r.st === 200 && r.d.admin === true, 'il token nuovo, quello che da\' l\'accesso, si\'', r.testo);

  console.log('\nD. Accendere la verifica in due passaggi');
  r = await richiesta('POST', '/api/app/security', { tok: T.uno, corpo: { action: '2fa_setup', mode: 'totp' } });
  const segreto = r.d.secret;
  verifica(r.st === 200 && segreto, 'la preparazione', r.testo);
  r = await richiesta('POST', '/api/app/security', { tok: T.uno, corpo: { action: '2fa_enable', mode: 'totp', code: totp(segreto) } });
  verifica(r.st === 403, 'con il solo token no: serve la password', r.testo);
  r = await richiesta('POST', '/api/app/security',
                      { tok: T.uno, corpo: { action: '2fa_enable', mode: 'totp', code: totp(segreto), currentPassword: 'sbagliata' } });
  verifica(r.st === 403, 'con una password sbagliata no', r.testo);
  r = await richiesta('POST', '/api/app/security',
                      { tok: T.uno, corpo: { action: '2fa_enable', mode: 'totp', code: totp(segreto), currentPassword: PASSWORD } });
  verifica(r.st === 200 && r.d.twoFactor === 'totp', 'con la password si\'', r.testo);
  const tg = token('u-google', 'google@prova.it');
  r = await richiesta('GET', '/api/app/security', { tok: tg });
  const rUno = await richiesta('GET', '/api/app/security', { tok: T.uno });
  verifica(r.d.conPassword === false && rUno.d.conPassword === true,
           'la pagina sa chi ha una password sua e chi entra solo con Google', r.testo + ' | ' + rUno.testo);
  r = await richiesta('POST', '/api/app/security', { tok: tg, corpo: { action: '2fa_setup', mode: 'totp' } });
  const segretoG = r.d.secret;
  r = await richiesta('POST', '/api/app/security', { tok: tg, corpo: { action: '2fa_enable', mode: 'totp', code: totp(segretoG) } });
  verifica(r.st === 200 && r.d.twoFactor === 'totp', 'solo Google: si accende con il codice, senza password', r.testo);

  console.log('\nE. Ogni token si revoca');
  r = await richiesta('GET', '/api/app/ruolo', { tok: tokenSenzaVersione('u-uno', 'uno@prova.it') });
  verifica(r.st === 200, 'un token senza versione, su un account mai revocato: vale come prima', r.testo);
  r = await richiesta('GET', '/api/app/ruolo', { tok: tokenSenzaVersione('u-admin', ADMIN) });
  verifica(r.st === 401, 'dopo «Sign out everywhere» cade con gli altri', r.testo);
  // i codici per email, piazzati nella loro tabella (la crea la prima richiesta)
  await richiesta('POST', '/api/app/verify',
                  { corpo: { action: 'confirm', purpose: 'reset', email: 'nessuno@prova.it', code: '0', password: 'x'.repeat(8) } });
  const piazzaCodice = (email, scopo) => db.query(
    `INSERT INTO app_email_codes(email, purpose, code_hash, payload, expires_at, attempts, created_at)
     VALUES ($1, $2, $3, '{}'::jsonb, now() + interval '20 minutes', 0, now())
     ON CONFLICT (email, purpose) DO UPDATE SET code_hash = EXCLUDED.code_hash,
       expires_at = EXCLUDED.expires_at, attempts = 0`,
    [email, scopo, crypto.createHash('sha256').update('123456').digest('hex')]);
  await piazzaCodice('uno@prova.it', 'reset');
  const primaDelRecupero = token('u-uno', 'uno@prova.it');
  r = await richiesta('POST', '/api/app/verify',
                      { corpo: { action: 'confirm', purpose: 'reset', email: 'uno@prova.it', code: '123456',
                                 password: 'nuova-password-1' } });
  const delRecupero = r.d.token;
  verifica(r.st === 200 && carico(delRecupero).ver === 2, 'il recupero: il token che arriva ha la versione nuova', r.testo);
  r = await richiesta('GET', '/api/app/ruolo', { tok: primaDelRecupero });
  verifica(r.st === 401, 'e le altre copie restano fuori, come dopo un cambio di password', r.testo);
  r = await richiesta('GET', '/api/app/ruolo', { tok: delRecupero });
  verifica(r.st === 200, 'il token del recupero apre', r.testo);
  r = await richiesta('POST', '/api/app/account',
                      { tok: delRecupero, corpo: { action: 'password', email: 'uno@prova.it', password: 'rubata-1234' } });
  const hashUno = (await db.query(`SELECT "passwordHash" FROM "User" WHERE id = 'u-uno'`)).rows[0]?.passwordHash;
  verifica(r.st === 410 && bcrypt.compareSync('nuova-password-1', hashUno),
           'cambiare la password con il solo token: no (410), la password resta', r.testo);
  await piazzaCodice('nuovo-iscritto@prova.it', 'register');
  r = await richiesta('POST', '/api/app/verify',
                      { corpo: { action: 'confirm', purpose: 'register', email: 'nuovo-iscritto@prova.it', code: '123456',
                                 password: 'password-nuova-1' } });
  verifica(r.st === 200 && carico(r.d.token).ver === 1, "l'iscrizione: il token ha la versione", r.testo);
} catch (e) {
  fallite.push('eccezione: ' + (e?.stack || e));
  console.log(e);
} finally {
  sito.kill('SIGTERM');
  await db.end();
  await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME} WITH (FORCE)`).catch(() => {});
  await amm.end();
}

console.log('\n' + '='.repeat(70));
if (fallite.length) {
  console.log(`${fallite.length} FALLITE su ${ok + fallite.length}:`);
  for (const f of fallite) console.log('  - ' + f);
  process.exit(1);
}
console.log(`TUTTO A POSTO (${ok} verifiche)`);
