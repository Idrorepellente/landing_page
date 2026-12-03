/**
 * prove/prova-vendite.mjs — il lucchetto del marketplace dal pannello admin
 * (src/app/api/dashboard/vendite/route.ts), con le rotte vere del sito.
 *
 *     npm run build                    (una volta, dopo ogni modifica)
 *     PROVA_PG=postgres://utente@localhost:5432/postgres node prove/prova-vendite.mjs
 *
 * Crea un database di prova su quel server Postgres (NON indicare quello del
 * sito), avvia `next start` su una porta libera e prova: che il pannello conti
 * in vetrina solo cio' che la vetrina mostra (pubblico, pubblicato, con un
 * autore che esiste), e che il marketplace si apra e si chiuda senza chiedere
 * che qualche autore abbia gia' un conto d'incasso.
 */
import { spawn } from 'node:child_process';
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
const ADMIN = 'admin@prova.it';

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

// ------------------------------------------------------------- database
const amm = new Client({ connectionString: PG });
await amm.connect();
await amm.query('DROP DATABASE IF EXISTS prova_vendite');
await amm.query('CREATE DATABASE prova_vendite');
const u = new URL(PG); u.pathname = '/prova_vendite';
const db = new Pool({ connectionString: u.toString(), max: 3 });
await db.query(fs.readFileSync(path.join(RADICE, 'prove', 'sql', 'utenti.sql'), 'utf8'));
await db.query(
  `INSERT INTO "User"(id, email, username, "passwordHash", "displayName") VALUES
     ('u-admin', '${ADMIN}', 'admin', 'x', 'Admin'),
     ('u-autore', 'autore@prova.it', 'autore', 'x', 'Autore')`);
// Le colonne di "Artifact" che contano qui. Nessun vincolo sull'autore: cosi'
// si puo' provare anche la riga rimasta senza account.
await db.query(
  `CREATE TABLE "Artifact" (
     id            TEXT PRIMARY KEY,
     "ownerId"     TEXT NOT NULL,
     name          TEXT NOT NULL,
     "isPublic"    BOOLEAN NOT NULL DEFAULT TRUE,
     "isForSale"   BOOLEAN,
     "publishedAt" TIMESTAMPTZ,
     "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT NOW()
   )`);
await db.query(
  `INSERT INTO "Artifact"(id, "ownerId", name, "isPublic", "isForSale", "publishedAt") VALUES
     ('a-gratis',   'u-autore', 'In vetrina, gratis',         TRUE,  FALSE, NOW()),
     ('a-prezzo',   'u-autore', 'In vetrina, con un prezzo',  TRUE,  TRUE,  NOW()),
     ('a-privato',  'u-autore', 'Caricato, non pubblico',     FALSE, TRUE,  NOW()),
     ('a-ritirato', 'u-autore', 'Ritirato dalla vetrina',     TRUE,  TRUE,  NULL),
     ('a-orfano',   'u-sparito', 'Autore non piu'' esistente', TRUE, TRUE,  NOW())`);

// ------------------------------------------------------------- sito
const PORTA = await portaLibera();
const BASE = `http://127.0.0.1:${PORTA}`;
const env = {
  ...process.env,
  DATABASE_URL: u.toString(), PGSSLMODE: 'disable',
  APP_TOKEN_SECRET: 'segreto-di-prova-abbastanza-lungo-1234', DASHBOARD_API_SECRET: SEGRETO_DASH,
  ADMIN_EMAILS: ADMIN, NEXT_TELEMETRY_DISABLED: '1',
  STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '',
};
const nextBin = require.resolve('next/dist/bin/next', { paths: [RADICE] });
const sito = spawn(process.execPath, [nextBin, 'start', '-p', String(PORTA), '-H', '127.0.0.1'],
                   { cwd: RADICE, env, stdio: ['ignore', 'pipe', 'pipe'] });
let logSito = '';
sito.stdout.on('data', (d) => { logSito += d; });
sito.stderr.on('data', (d) => { logSito += d; });

async function lucchetto(corpo) {
  const r = await fetch(BASE + '/api/dashboard/vendite', {
    method: corpo === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', 'x-dashboard-secret': SEGRETO_DASH },
    body: corpo === undefined ? undefined : JSON.stringify({ richiedente: ADMIN, ...corpo }),
  });
  let d = {};
  try { d = await r.json(); } catch { /* vuoto */ }
  return { st: r.status, d };
}

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }

  console.log('\nA. Quanti artefatti sono davvero in vetrina');
  let { st, d } = await lucchetto();
  verifica(st === 200 && d.ok, 'il pannello legge il lucchetto', JSON.stringify(d).slice(0, 200));
  verifica(d.pubblicati === 2 && d.inVendita === 1,
           'in vetrina 2, uno con un prezzo: non contano il privato, il ritirato e quello senza autore',
           JSON.stringify({ pubblicati: d.pubblicati, inVendita: d.inVendita }));
  verifica(d.bloccato === true && d.attive === false, 'appena installato il marketplace e\' chiuso');

  console.log('\nB. Aprire e chiudere, senza conti d\'incasso');
  const conti = await db.query(`SELECT to_regclass('public."SellerAccount"') AS t`);
  const nessunConto = !conti.rows[0].t
    || !(await db.query('SELECT COUNT(*)::int AS n FROM "SellerAccount"')).rows[0].n;
  verifica(nessunConto, 'nessun autore ha un conto d\'incasso');
  ({ st, d } = await lucchetto({ bloccato: false }));
  verifica(st === 200 && d.ok && d.bloccato === false,
           'si apre lo stesso: il conto serve a chi vende, non all\'apertura', JSON.stringify(d).slice(0, 200));
  ({ d } = await lucchetto());
  verifica(d.bloccato === false && d.attive === true, 'e resta aperto');
  ({ st, d } = await lucchetto({ attive: false }));
  verifica(st === 200 && d.bloccato === true, 'il nome vecchio («attive») lo richiude');
  ({ st, d } = await lucchetto({}));
  verifica(st === 400, 'senza dire aperto o chiuso: richiesta non valida');
} catch (e) {
  fallite.push('eccezione: ' + (e && e.stack || e));
  console.log(e);
} finally {
  sito.kill('SIGTERM');
  await db.end();
  await new Promise((r) => setTimeout(r, 800));
  await amm.query('DROP DATABASE IF EXISTS prova_vendite').catch(() => {});
  await amm.end();
  if (fallite.length && /error/i.test(logSito)) {
    console.log('\n--- registro del sito (righe con errori) ---');
    console.log(logSito.split('\n').filter((r) => /error/i.test(r)).slice(-20).join('\n'));
  }
  console.log('\n' + '='.repeat(70));
  if (fallite.length) {
    console.log(`FALLITE ${fallite.length} (su ${ok + fallite.length}):`);
    fallite.forEach((f) => console.log('  - ' + f));
    process.exit(1);
  }
  console.log(`TUTTO A POSTO (${ok} verifiche)`);
}
