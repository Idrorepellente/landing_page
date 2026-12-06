/**
 * Prova delle richieste di assistenza (lib/supporto.ts, lib/supportoTabelle.ts,
 * api/app/supporto/).
 *
 *   PROVA_PG=postgres://utente@127.0.0.1:5432/postgres node prove/prova-supporto.mjs
 *
 * Serve un Postgres locale (NON quello del sito: la prova crea e cancella il
 * suo database) e la build del sito (npm run build). Prepara il database come
 * lo ha lasciato la versione del 5 dicembre (tabelle senza argomento ne'
 * stato, richieste anche fra i feedback) e le richieste di prima, ancora solo
 * fra i feedback; avvia `next start` su una porta libera e prova:
 *   A. senza token nulla;
 *   B. il travaso: le richieste lasciano i feedback e diventano discussioni,
 *      i doppioni spariscono, il resto dei feedback resta dov'e';
 *   C. le regole: una richiesta aperta per argomento (anche con due invii
 *      insieme); chi l'ha aperta scrive solo dopo la prima risposta del team,
 *      poi quanto vuole; la risolve solo il team, e risolta e' chiusa per tutti;
 *      i non letti; nessuno vede o scrive nelle richieste degli altri;
 *   D. un account cancellato si porta via le sue richieste;
 *   E. il team cancella una richiesta per sempre, con i messaggi; gli altri no.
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

const PG = process.env.PROVA_PG;
if (!PG) {
  console.log('PROVA_PG non impostata: serve un Postgres locale (vedi l\'intestazione).');
  process.exit(2);
}
if (!fs.existsSync(path.join(RADICE, '.next', 'BUILD_ID'))) {
  console.log('Manca la build: esegui prima «npm run build».');
  process.exit(2);
}

const SEGRETO_DASH = 'segreto-dashboard-di-prova-5678';
const SEGRETO_APP = 'segreto-di-prova-abbastanza-lungo-1234';
const ADMIN = 'admin@prova.it';
const DB_NOME = 'prova_supporto';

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
function b64url(x) {
  return Buffer.from(x).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function token(uid, email) {
  const corpo = b64url(JSON.stringify({ uid, email, exp: Date.now() + 3600_000, scopo: 'accesso', ver: 1 }));
  return corpo + '.' + b64url(crypto.createHmac('sha256', SEGRETO_APP).update(corpo).digest());
}

// ------------------------------------------------------------- database
const amm = new Client({ connectionString: PG });
await amm.connect();
await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME}`);
await amm.query(`CREATE DATABASE ${DB_NOME} ENCODING 'UTF8' TEMPLATE template0`);
const u = new URL(PG); u.pathname = '/' + DB_NOME;
const db = new Pool({ connectionString: u.toString(), max: 3 });
await db.query(fs.readFileSync(path.join(RADICE, 'prove', 'sql', 'utenti.sql'), 'utf8'));
await db.query(
  `INSERT INTO "User"(id, email, username, "passwordHash", "displayName") VALUES
     ('u-admin', '${ADMIN}', 'admin', 'x', 'Admin'),
     ('u-uno', 'uno@prova.it', 'uno', 'x', 'Uno'),
     ('u-due', 'due@prova.it', 'due', 'x', 'Due')`);

// i poteri da amministratore valgono con la verifica in due passaggi accesa
// (src/lib/amministratori.ts)
await db.query(`UPDATE "User" SET "twoFactorMode" = 'email' WHERE email = $1`, [ADMIN]);

// come le ha lasciate la versione del 5 dicembre, piu' le richieste di prima
await db.query(`
  CREATE TABLE app_feedback (id text PRIMARY KEY, "userId" text, category text NOT NULL,
                             message text NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE app_support_thread (id text PRIMARY KEY,
                                   "userId" text NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
                                   subject text NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE app_support_message (id text PRIMARY KEY,
    "threadId" text NOT NULL REFERENCES app_support_thread(id) ON DELETE CASCADE,
    "userId" text NOT NULL, "isAdmin" boolean NOT NULL, body text NOT NULL,
    "readByUser" boolean NOT NULL DEFAULT false, "readByAdmin" boolean NOT NULL DEFAULT false,
    "createdAt" timestamptz NOT NULL DEFAULT now());
  -- del 5 dicembre: la discussione e il suo doppione fra i feedback
  INSERT INTO app_support_thread VALUES ('t-uno-billing', 'u-uno', 'Subscription · Billing', now() - interval '3 hours');
  INSERT INTO app_support_message VALUES ('m-1', 't-uno-billing', 'u-uno', false, 'Need my VAT number on invoices.',
                                          true, false, now() - interval '3 hours');
  INSERT INTO app_feedback VALUES ('t-uno-billing', 'u-uno', 'Subscription · Billing',
                                   'Need my VAT number on invoices.', now() - interval '3 hours');
  -- del 5 dicembre: due aperte sullo stesso argomento (resta aperta la piu' recente)
  INSERT INTO app_support_thread VALUES ('t-due-vecchia', 'u-due', 'Subscription · Technical', now() - interval '5 hours');
  INSERT INTO app_support_thread VALUES ('t-due-nuova', 'u-due', 'Subscription · Technical', now() - interval '4 hours');
  -- prima: solo fra i feedback
  INSERT INTO app_feedback VALUES
    ('f-rimborso-1', 'u-uno', 'Subscription · Refund', 'refound please', now() - interval '2 days'),
    ('f-rimborso-2', 'u-uno', 'Subscription · Refund', 'still waiting for the refund', now() - interval '1 day'),
    ('f-disdetta', 'u-uno', 'Subscription · Cancellation', 'Reason: too expensive', now() - interval '1 day'),
    ('f-demo', 'u-due', 'Sales · Desk demo', 'Please call me', now() - interval '1 day'),
    ('f-fantasma', 'u-cancellato', 'Subscription · Billing', 'an account that no longer exists', now() - interval '6 days'),
    ('f-due-billing', 'u-due', 'Subscription · Billing', 'Wrong amount on the invoice', now() - interval '2 hours');
`);

const UNO = token('u-uno', 'uno@prova.it');
const DUE = token('u-due', 'due@prova.it');
const AMM = token('u-admin', ADMIN);

// ------------------------------------------------------------- sito
const PORTA = await portaLibera();
const BASE = `http://127.0.0.1:${PORTA}`;
const env = {
  ...process.env,
  DATABASE_URL: u.toString(), PGSSLMODE: 'disable',
  APP_TOKEN_SECRET: SEGRETO_APP, DASHBOARD_API_SECRET: SEGRETO_DASH,
  ADMIN_EMAILS: ADMIN, NEXT_TELEMETRY_DISABLED: '1',
  STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '',
};
const nextBin = require.resolve('next/dist/bin/next', { paths: [RADICE] });
const sito = spawn(process.execPath, [nextBin, 'start', '-p', String(PORTA), '-H', '127.0.0.1'],
                   { cwd: RADICE, env, stdio: ['ignore', 'pipe', 'pipe'] });
let logSito = '';
sito.stdout.on('data', (d) => { logSito += d; });
sito.stderr.on('data', (d) => { logSito += d; });

async function richiesta(metodo, percorso, { tok, corpo } = {}) {
  const r = await fetch(BASE + percorso, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  let d = {};
  try { d = await r.json(); } catch { /* vuoto */ }
  return { st: r.status, d, testo: JSON.stringify(d) };
}
const elenco = (tok) => richiesta('GET', '/api/app/supporto', { tok });
const apri = (tok, tipo, testo) => richiesta('POST', '/api/app/supporto', { tok, corpo: { tipo, testo } });
const aperte = (tok) => richiesta('GET', '/api/app/supporto/aperte', { tok });
const pallino = async (tok) => (await richiesta('GET', '/api/app/supporto/da-leggere', { tok })).d.n;
const leggi = (tok, id) => richiesta('GET', '/api/app/supporto/discussione?id=' + encodeURIComponent(id), { tok });
const scrivi = (tok, id, testo) => richiesta('POST', '/api/app/supporto/discussione', { tok, corpo: { id, testo } });
const risolvi = (tok, id) => richiesta('POST', '/api/app/supporto/risolvi', { tok, corpo: { id } });
const elimina = (tok, id) => richiesta('POST', '/api/app/supporto/elimina', { tok, corpo: { id } });
const righe = async (sql, p = []) => (await db.query(sql, p)).rows;

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }

  console.log('\nA. Senza token nulla');
  for (const [m, p, c] of [['GET', '/api/app/supporto'], ['POST', '/api/app/supporto', {}],
                           ['GET', '/api/app/supporto/aperte'], ['GET', '/api/app/supporto/da-leggere'],
                           ['GET', '/api/app/supporto/discussione?id=x'], ['POST', '/api/app/supporto/discussione', {}],
                           ['POST', '/api/app/supporto/risolvi', {}]]) {
    const r = await richiesta(m, p, { corpo: c });
    verifica(r.st === 401, `${m} ${p} senza token: 401`, String(r.st));
  }

  console.log('\nB. Il travaso dai feedback');
  let r = await elenco(UNO);
  verifica(r.st === 200 && r.d.admin === false, 'il primo elenco di «uno» (la prima chiamata prepara le tabelle)', r.testo);
  const unoT = await righe(`SELECT id, topic, subject, "resolvedAt" FROM app_support_thread WHERE "userId" = 'u-uno' ORDER BY id`);
  verifica(unoT.length === 2 && unoT[0].id === 'f-rimborso-1' && unoT[0].topic === 'refund' && !unoT[0].resolvedAt
           && unoT[1].id === 't-uno-billing' && unoT[1].topic === 'billing',
           'la discussione del 5 dicembre prende l\'argomento; la richiesta di prima diventa una discussione aperta',
           JSON.stringify(unoT));
  const rimb = await righe(`SELECT id, body, "isAdmin", "readByAdmin" FROM app_support_message
                             WHERE "threadId" = 'f-rimborso-1' ORDER BY "createdAt"`);
  verifica(rimb.map((x) => x.body).join('|') === 'refound please|still waiting for the refund'
           && rimb.every((x) => !x.isAdmin && !x.readByAdmin),
           'la seconda richiesta sullo stesso argomento diventa un messaggio della prima, da leggere per il team',
           JSON.stringify(rimb));
  verifica(r.d.discussioni.length === 2 && r.d.discussioni.every((d) => d.who === null),
           '«uno» vede le sue due richieste', r.testo);
  // l'elenco di prima era di «uno»: la prima chiamata fa il travaso per tutti
  const dueT = await righe(`SELECT id, topic, "resolvedAt" FROM app_support_thread WHERE "userId" = 'u-due' ORDER BY id`);
  verifica(dueT.length === 3 && dueT.find((x) => x.id === 't-due-nuova' && !x.resolvedAt)
           && dueT.find((x) => x.id === 't-due-vecchia' && x.resolvedAt)
           && dueT.find((x) => x.id === 'f-due-billing' && x.topic === 'billing' && !x.resolvedAt),
           'di due aperte sullo stesso argomento resta aperta la piu\' recente; anche le richieste di «due» passano',
           JSON.stringify(dueT));
  const fb2 = (await righe(`SELECT id FROM app_feedback ORDER BY id`)).map((x) => x.id);
  verifica(JSON.stringify(fb2) === JSON.stringify(['f-demo', 'f-disdetta', 'f-fantasma']),
           'fra i feedback restano la disdetta, la demo e la richiesta di un account che non c\'e\' piu\'',
           JSON.stringify(fb2));
  const idx = await righe(`SELECT indexdef FROM pg_indexes WHERE indexname = 'app_support_thread_aperta'`);
  verifica(idx.length === 1 && /UNIQUE/.test(idx[0].indexdef) && /resolvedAt/.test(idx[0].indexdef),
           'l\'indice unico sulle richieste aperte', JSON.stringify(idx));
  await db.query(`INSERT INTO app_feedback VALUES ('f-tardiva', 'u-due', 'Subscription · Plan change',
                  'sent from an old app version', now())`);
  r = await elenco(AMM);
  verifica(r.st === 200 && r.d.admin === true && r.d.discussioni.some((d) => d.id === 'f-tardiva' && d.who === 'due@prova.it')
           && !(await righe(`SELECT 1 FROM app_feedback WHERE id = 'f-tardiva'`)).length,
           'una richiesta arrivata dopo, da una versione vecchia dell\'app: la porta qui l\'elenco del team', r.testo);

  console.log('\nC. Le regole');
  r = await apri(UNO, 'refund', 'another refund');
  verifica(r.st === 409 && r.d.aperta === 'f-rimborso-1', 'un\'altra richiesta Refund mentre la prima e\' aperta: 409',
           r.testo);
  r = await apri(UNO, 'boh', 'x');
  verifica(r.st === 400, 'un argomento che non esiste: 400', r.testo);
  r = await apri(UNO, 'plan', '   ');
  verifica(r.st === 400, 'un testo vuoto: 400', r.testo);
  r = await apri(UNO, 'plan', 'I would like the yearly plan from next month.');
  const P = r.d.id;
  verifica(r.st === 200 && P, 'una richiesta Plan change: aperta', r.testo);
  r = await aperte(UNO);
  verifica(JSON.stringify(Object.keys(r.d.aperte).sort()) === JSON.stringify(['billing', 'plan', 'refund'])
           && r.d.aperte.plan === P, 'gli argomenti aperti di «uno»', r.testo);
  r = await scrivi(UNO, P, 'one more detail');
  verifica(r.st === 409 && r.d.motivo === 'attesa', 'prima della risposta del team non scrive altro: 409', r.testo);
  r = await leggi(UNO, P);
  verifica(r.st === 200 && r.d.inAttesa && !r.d.puoiScrivere && !r.d.puoiRisolvere && r.d.messaggi.length === 1,
           'lo vede anche la pagina: in attesa, senza scrivere ne\' risolvere', r.testo);
  verifica((await leggi(DUE, P)).st === 404 && (await scrivi(DUE, P, 'intruder')).st === 404
           && (await risolvi(DUE, P)).st === 403,
           'un altro utente non la legge, non ci scrive e non la risolve');
  r = await elenco(DUE);
  verifica(r.d.discussioni.every((d) => !['f-rimborso-1', 't-uno-billing', P].includes(d.id)),
           'e nel suo elenco non c\'e\'', r.testo);
  const primaDelTeam = await pallino(AMM);
  r = await elenco(AMM);
  const vp = r.d.discussioni.find((d) => d.id === P);
  verifica(vp && vp.who === 'uno@prova.it' && vp.unread === 1 && vp.topic === 'plan', 'il team la vede, con chi l\'ha scritta',
           JSON.stringify(vp));
  r = await leggi(AMM, P);
  verifica(r.d.puoiScrivere && r.d.puoiRisolvere && !r.d.inAttesa && (await pallino(AMM)) === primaDelTeam - 1,
           'il team la legge: puo\' scrivere e risolvere, e il suo pallino scende di uno', r.testo);
  r = await scrivi(AMM, P, 'Sure: switch it from Plans whenever you like.');
  verifica(r.st === 200 && r.d.messaggio.dalTeam === true && (await pallino(UNO)) === 1,
           'il team risponde: il pallino di «uno» si accende', r.testo);
  r = await leggi(UNO, P);
  verifica(r.d.puoiScrivere && !r.d.inAttesa && r.d.messaggi[1].dalTeam && (await pallino(UNO)) === 0,
           'dopo la risposta «uno» puo\' scrivere, e la lettura spegne il pallino', r.testo);
  const a = await scrivi(UNO, P, 'Thanks!');
  const b = await scrivi(UNO, P, 'And one more question.');
  verifica(a.st === 200 && b.st === 200, 'ora scrive quanto vuole', a.testo + b.testo);
  verifica((await risolvi(UNO, P)).st === 403, 'chi l\'ha aperta non la risolve: 403');
  r = await risolvi(AMM, P);
  const r2 = await risolvi(AMM, P);
  verifica(r.st === 200 && r.d.risoltaIl && r2.st === 200 && r2.d.risoltaIl === r.d.risoltaIl,
           'la risolve il team (la seconda volta non cambia nulla)', r.testo + r2.testo);
  verifica((await scrivi(UNO, P, 'hello?')).d.motivo === 'risolta' && (await scrivi(AMM, P, 'hi')).d.motivo === 'risolta',
           'risolta: nessuno ci scrive piu\'');
  r = await leggi(UNO, P);
  verifica(r.d.risolta && !r.d.puoiScrivere && !r.d.puoiRisolvere, 'la pagina la mostra risolta', r.testo);
  r = await apri(UNO, 'plan', 'A new question about plans.');
  verifica(r.st === 200 && r.d.id !== P, 'risolta la prima, una nuova richiesta sullo stesso argomento si apre', r.testo);
  const [x1, x2] = await Promise.all([apri(UNO, 'tech', 'The app crashes on start.'),
                                      apri(UNO, 'tech', 'The app crashes on start.')]);
  verifica([x1.st, x2.st].sort().join() === '200,409'
           && (await righe(`SELECT 1 FROM app_support_thread WHERE "userId" = 'u-uno' AND topic = 'tech'`)).length === 1,
           'due invii insieme sullo stesso argomento: ne passa uno solo', `${x1.st} ${x2.st}`);
  verifica((await leggi(UNO, 'non-esiste')).st === 404, 'una richiesta che non esiste: 404');

  console.log('\nD. Un account cancellato');
  await db.query(`DELETE FROM "User" WHERE id = 'u-due'`);
  const resti = await righe(`SELECT
      (SELECT COUNT(*) FROM app_support_thread WHERE "userId" = 'u-due')::int AS t,
      (SELECT COUNT(*) FROM app_support_message WHERE "userId" = 'u-due')::int AS m,
      (SELECT COUNT(*) FROM app_support_thread WHERE "userId" = 'u-uno')::int AS altri`);
  verifica(resti[0].t === 0 && resti[0].m === 0 && resti[0].altri === 5,
           'le sue richieste e i loro messaggi se ne vanno, quelle degli altri restano', JSON.stringify(resti[0]));

  console.log('\nE. Cancellare per sempre');
  r = await elimina(UNO, P);
  verifica(r.st === 403 && (await righe('SELECT 1 FROM app_support_thread WHERE id = $1', [P])).length === 1,
           'chi l\'ha aperta non la cancella: 403', r.testo);
  r = await elimina(AMM, P);
  verifica(r.st === 200 && r.d.eliminata === P
           && !(await righe('SELECT 1 FROM app_support_thread WHERE id = $1', [P])).length
           && !(await righe('SELECT 1 FROM app_support_message WHERE "threadId" = $1', [P])).length,
           'il team la cancella, con tutti i messaggi', r.testo);
  verifica((await leggi(UNO, P)).st === 404 && !(await elenco(UNO)).d.discussioni.some((d) => d.id === P),
           'per chi l\'aveva aperta non c\'e\' piu\'');
  verifica((await elimina(AMM, P)).st === 404, 'una seconda volta: 404');
  const tech = (await aperte(UNO)).d.aperte.tech;
  r = await elimina(AMM, tech);
  verifica(r.st === 200 && !(await aperte(UNO)).d.aperte.tech
           && (await apri(UNO, 'tech', 'The app still crashes on start.')).st === 200,
           'anche una richiesta aperta: l\'argomento torna libero', r.testo);
  verifica((await richiesta('POST', '/api/app/supporto/elimina', { corpo: { id: tech } })).st === 401,
           'senza token: 401');
} catch (e) {
  console.log(e);
  fallite.push('eccezione: ' + (e?.message || e));
} finally {
  sito.kill();
  await db.end();
  await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME}`).catch(() => {});
  await amm.end();
  if (fallite.length) {
    console.log('\n--- registro del sito (righe con errori) ---');
    console.log(logSito.split('\n').filter((l) => /error|Error|ERR/.test(l)).slice(-30).join('\n'));
  }
  console.log('\n' + '='.repeat(70));
  if (fallite.length) {
    console.log(`${fallite.length} FALLITE su ${ok + fallite.length}:`);
    for (const f of fallite) console.log('  - ' + f);
    process.exit(1);
  }
  console.log(`TUTTO A POSTO (${ok} verifiche)`);
}
