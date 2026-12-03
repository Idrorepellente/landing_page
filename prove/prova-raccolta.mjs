/**
 * prove/prova-raccolta.mjs — la raccolta degli artefatti dall'app
 * (src/lib/raccolta.ts, api/app/raccolta, api/dashboard/raccolta), con le
 * rotte vere del sito.
 *
 *     npm run build                    (una volta, dopo ogni modifica)
 *     PROVA_PG=postgres://utente:password@localhost:5432/postgres node prove/prova-raccolta.mjs
 *
 * Crea un database di prova su quel server Postgres (NON indicare quello del
 * sito), avvia `next start` su una porta libera e prova: senza accesso non si
 * manda nulla; da raccolta spenta non si salva nulla; un artefatto uguale non
 * cambia, uno cambiato con lo stesso nome prende il posto del vecchio; ogni
 * utente ha i suoi; l'utente è quello del token; i limiti; l'interruttore e
 * l'elenco dal pannello; i risultati delle strategie (CAGR e Sharpe) e come
 * seguono il codice; una tabella nata prima dei risultati; un token
 * revocato; la cancellazione dell'account.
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
const DB_NOME = 'prova_raccolta';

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

/** Un token come lo firma il sito (lib/appToken.ts, createToken). */
function b64url(x) {
  return Buffer.from(x).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function token(uid, email, ver) {
  const p = { uid, email, exp: Date.now() + 3600_000, scopo: 'accesso' };
  if (ver !== undefined) p.ver = ver;
  const corpo = b64url(JSON.stringify(p));
  return corpo + '.' + b64url(crypto.createHmac('sha256', SEGRETO_APP).update(corpo).digest());
}

// ------------------------------------------------------------- database
const amm = new Client({ connectionString: PG });
await amm.connect();
await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME}`);
await amm.query(`CREATE DATABASE ${DB_NOME}`);
const u = new URL(PG); u.pathname = '/' + DB_NOME;
const db = new Pool({ connectionString: u.toString(), max: 3 });
await db.query(fs.readFileSync(path.join(RADICE, 'prove', 'sql', 'utenti.sql'), 'utf8'));
await db.query(
  `INSERT INTO "User"(id, email, username, "passwordHash", "displayName") VALUES
     ('u-admin', '${ADMIN}', 'admin', 'x', 'Admin'),
     ('u-uno', 'uno@prova.it', 'uno', 'x', 'Uno'),
     ('u-due', 'due@prova.it', 'due', 'x', 'Due'),
     ('u-tre', 'tre@prova.it', 'tre', 'x', 'Tre')`);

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

const UNO = token('u-uno', 'uno@prova.it', 1);
const DUE = token('u-due', 'due@prova.it', 1);
const TRE = token('u-tre', 'tre@prova.it', 1);

async function app(tok, corpo, grezzo) {
  const r = await fetch(BASE + '/api/app/raccolta', {
    method: corpo === undefined && grezzo === undefined ? 'GET' : 'POST',
    headers: { ...(tok ? { Authorization: 'Bearer ' + tok } : {}),
               'Content-Type': 'application/json' },
    body: grezzo !== undefined ? grezzo : (corpo === undefined ? undefined : JSON.stringify(corpo)),
  });
  let d = {};
  try { d = await r.json(); } catch { /* vuoto */ }
  return { st: r.status, d };
}
async function pannello(metodo, corpo, query = '', segreto = SEGRETO_DASH) {
  const r = await fetch(BASE + '/api/dashboard/raccolta' + query, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'x-dashboard-secret': segreto },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  let d = {};
  try { d = await r.json(); } catch { /* vuoto */ }
  return { st: r.status, d };
}
const strategia = (nome, codice) => ({
  kind: 'STRATEGY', name: nome,
  files: [{ name: 'strategy.py', code: codice }, { name: '__init__.py', code: '' }],
});
const righe = async (uid) => (await db.query(
  `SELECT kind, name, files, hash, "updatedAt", origin FROM "CollectedArtifact"
    WHERE "userId" = $1 ORDER BY kind, name`, [uid])).rows;

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }

  console.log('\nA. Senza accesso non si manda nulla');
  let { st, d } = await app(null);
  verifica(st === 401, 'GET senza token: 401', String(st));
  ({ st } = await app(null, { artefatti: [strategia('s1', 'x = 1')] }));
  verifica(st === 401, 'POST senza token: 401', String(st));
  ({ st } = await app('non.valido', { artefatti: [strategia('s1', 'x = 1')] }));
  verifica(st === 401, 'token falso: 401', String(st));

  console.log('\nB. Da raccolta spenta (riga assente) non si salva nulla');
  ({ st, d } = await app(UNO));
  verifica(st === 200 && d.attiva === false, 'appena installato la raccolta è spenta', JSON.stringify(d));
  ({ st, d } = await app(UNO, { artefatti: [strategia('s1', 'x = 1')], origine: 'backtest' }));
  verifica(st === 200 && d.attiva === false && d.nuovi === 0, 'il POST risponde senza salvare', JSON.stringify(d));
  const tab = await db.query(`SELECT to_regclass('public."CollectedArtifact"') AS t`);
  verifica(!tab.rows[0].t, 'la tabella non è nemmeno nata');

  console.log('\nC. L\'interruttore dal pannello');
  // la tabella com'era prima dei risultati (senza «metrics»): il sito la completa
  await db.query(
    `CREATE TABLE "CollectedArtifact" (
       id TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
       kind TEXT NOT NULL, name TEXT NOT NULL, files JSONB NOT NULL, hash TEXT NOT NULL,
       bytes INTEGER NOT NULL, origin TEXT,
       "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(), "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  ({ st } = await pannello('GET', undefined, '', 'sbagliato'));
  verifica(st === 401, 'senza il segreto della dashboard: 401', String(st));
  ({ st, d } = await pannello('GET'));
  verifica(st === 200 && d.attiva === false && d.totali.artefatti === 0, 'il pannello la legge spenta, nessun artefatto',
           JSON.stringify(d).slice(0, 200));
  ({ st } = await pannello('POST', { richiedente: ADMIN }));
  verifica(st === 400, 'senza dire accesa o spenta: 400', String(st));
  ({ st, d } = await pannello('POST', { attiva: true, richiedente: ADMIN }));
  verifica(st === 200 && d.attiva === true, 'si accende', JSON.stringify(d));
  const imp = await db.query(`SELECT valore, "updatedBy" FROM "AppSetting" WHERE chiave = 'artifact_collection'`);
  verifica(imp.rows[0]?.valore === 'true' && imp.rows[0]?.updatedBy === ADMIN, 'scritto in AppSetting con chi l\'ha accesa',
           JSON.stringify(imp.rows[0]));
  ({ d } = await app(UNO));
  verifica(d.attiva === true, 'e l\'app lo sa');

  console.log('\nD. Solo l\'ultima versione');
  const progetto = { kind: 'PROJECT', name: 'Misto', files: [{ name: 'project.json', code: '{"name":"Misto"}' }] };
  ({ st, d } = await app(UNO, { artefatti: [strategia('s1', 'x = 1'), progetto], origine: 'project' }));
  verifica(st === 200 && d.nuovi === 2 && d.aggiornati === 0, 'due artefatti nuovi', JSON.stringify(d));
  const prima = await righe('u-uno');
  await new Promise((x) => setTimeout(x, 30));
  const rovescio = { kind: 'STRATEGY', name: 's1',
                     files: [{ name: '__init__.py', code: '' }, { name: 'strategy.py', code: 'x = 1' }] };
  ({ st, d } = await app(UNO, { artefatti: [rovescio, progetto], origine: 'backtest' }));
  verifica(d.invariati === 2 && d.nuovi === 0 && d.aggiornati === 0,
           'uguali (anche con i file in un altro ordine): non cambia nulla', JSON.stringify(d));
  const dopo = await righe('u-uno');
  verifica(dopo.length === 2 && dopo.every((r, i) => +r.updatedAt === +prima[i].updatedAt),
           'nemmeno la data dell\'ultimo aggiornamento');
  ({ st, d } = await app(UNO, { artefatti: [strategia('s1', 'x = 2  # cambiata'), progetto], origine: 'backtest' }));
  verifica(d.aggiornati === 1 && d.invariati === 1, 'cambiata con lo stesso nome: aggiornata', JSON.stringify(d));
  const ora = await righe('u-uno');
  const s1 = ora.find((r) => r.name === 's1');
  verifica(ora.length === 2 && s1.files.find((f) => f.name === 'strategy.py').code === 'x = 2  # cambiata'
           && s1.origin === 'backtest' && +s1.updatedAt > +prima.find((r) => r.name === 's1').updatedAt,
           'una riga sola per s1, con il codice nuovo', JSON.stringify(s1.files));

  console.log('\nE. Ogni utente ha i suoi, e l\'utente è quello del token');
  ({ st, d } = await app(DUE, { artefatti: [strategia('s1', 'y = 1')], origine: 'backtest', userId: 'u-uno' }));
  verifica(d.nuovi === 1, 'la «s1» di un altro utente è un artefatto suo', JSON.stringify(d));
  verifica((await righe('u-due')).length === 1
           && (await righe('u-uno')).find((r) => r.name === 's1').files
                .find((f) => f.name === 'strategy.py').code === 'x = 2  # cambiata',
           'un userId nel corpo non conta: la s1 di «uno» non è stata toccata');

  console.log('\nF. I limiti');
  const pezzo = (n) => ({ kind: 'OVERLAY', name: 'pesante' + n,
                          files: [{ name: 'o.py', code: 'x'.repeat(1_600_000) }] });
  ({ st } = await app(UNO, { artefatti: [pezzo(1), pezzo(2), pezzo(3)] }));
  verifica(st === 413, 'una richiesta oltre i 4 MB: 413', String(st));
  ({ st, d } = await app(UNO, { artefatti: [
    { kind: 'MALWARE', name: 'a', files: [{ name: 'a.py', code: '' }] },
    { kind: 'STRATEGY', name: 'fuga', files: [{ name: '../../fuori.py', code: 'x' }] },
    { kind: 'OVERLAY', name: 'assoluto', files: [{ name: '/etc/x.py', code: 'x' }] },
    { kind: 'OVERLAY', name: 'buono', files: [{ name: 'buono.py', code: 'def compute(): pass' }] },
  ] }));
  verifica(st === 200 && d.scartati === 3 && d.nuovi === 1,
           'tipo sconosciuto e percorsi che escono dalla cartella si scartano, il resto si salva', JSON.stringify(d));
  ({ st, d } = await app(UNO, { artefatti: [{ kind: 'WEIGHT_MODE', name: 'grosso',
                                              files: [{ name: 'w.py', code: 'x'.repeat(2 * 1024 * 1024 + 10) }] }] }));
  verifica(st === 200 && d.scartati === 1 && d.nuovi === 0, 'un artefatto oltre i 2 MB si scarta', JSON.stringify(d));
  ({ st } = await app(UNO, { artefatti: Array.from({ length: 81 }, (_, i) => strategia('m' + i, 'x')) }));
  verifica(st === 400, 'più di 80 artefatti in una richiesta: 400', String(st));
  ({ st } = await app(UNO, undefined, '{rotto'));
  verifica(st === 400, 'JSON rotto: 400', String(st));

  console.log('\nG. L\'elenco del pannello');
  ({ st, d } = await pannello('GET'));
  const vUno = d.voci.filter((v) => v.userId === 'u-uno');
  verifica(st === 200 && d.attiva === true && d.totali.artefatti === 4 && d.totali.utenti === 2
           && vUno.length === 3 && vUno.every((v) => v.email === 'uno@prova.it'),
           'quattro artefatti di due utenti, con l\'email', JSON.stringify(d.totali));
  verifica(d.voci.every((v) => !('files' in v) || typeof v.files === 'number'),
           'nell\'elenco niente codice, solo quanti file');
  const id = vUno.find((v) => v.name === 's1').id;
  ({ st, d } = await pannello('GET', undefined, '?ids=' + id + ',inesistente'));
  verifica(st === 200 && d.artefatti.length === 1 && d.artefatti[0].files.length === 2,
           'con gli id: i file dell\'artefatto (e niente per un id che non c\'è)', JSON.stringify(d).slice(0, 160));

  console.log('\nH. I risultati delle strategie (CAGR e Sharpe dell\'ultimo backtest)');
  const colonna = await db.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_name = 'CollectedArtifact' AND column_name = 'metrics'`);
  verifica(colonna.rows.length === 1, 'la tabella nata prima dei risultati ha ora la loro colonna');
  const conRis = (nome, codice, metrics) => ({ ...strategia(nome, codice), metrics });
  const ris = async (nome) => (await db.query(
    `SELECT metrics, "updatedAt" FROM "CollectedArtifact" WHERE "userId" = 'u-tre' AND name = $1`,
    [nome])).rows[0];
  ({ st, d } = await app(TRE, { artefatti: [conRis('r1', 'x = 1', { cagr: 0.1234567891, sharpe: 1.234567 })],
                                origine: 'backtest' }));
  let r = await ris('r1');
  verifica(st === 200 && d.nuovi === 1 && r?.metrics?.cagr === 0.123457 && r.metrics.sharpe === 1.2346,
           'una strategia con i risultati del suo backtest (arrotondati)', JSON.stringify(r?.metrics));
  ({ d } = await app(TRE, { artefatti: [conRis('r1', 'x = 1', { cagr: 0.123457, sharpe: 1.2346 })],
                            origine: 'backtest' }));
  verifica(d.invariati === 1, 'stesso codice e stessi risultati: non cambia nulla', JSON.stringify(d));
  const t1 = r.updatedAt;
  await new Promise((x) => setTimeout(x, 30));
  ({ d } = await app(TRE, { artefatti: [conRis('r1', 'x = 1', { cagr: -0.05, sharpe: -0.4 })],
                            origine: 'backtest' }));
  r = await ris('r1');
  verifica(d.aggiornati === 1 && r.metrics.cagr === -0.05 && r.metrics.sharpe === -0.4 && +r.updatedAt > +t1,
           'un nuovo backtest dello stesso codice: i risultati nuovi prendono il posto dei vecchi',
           JSON.stringify(r.metrics));
  ({ d } = await app(TRE, { artefatti: [strategia('r1', 'x = 1')], origine: 'project' }));
  r = await ris('r1');
  verifica(d.invariati === 1 && r.metrics?.cagr === -0.05,
           'salvata con un progetto, stesso codice e senza risultati: restano quelli di prima', JSON.stringify(d));
  ({ d } = await app(TRE, { artefatti: [strategia('r1', 'x = 2')], origine: 'backtest' }));
  r = await ris('r1');
  verifica(d.aggiornati === 1 && r.metrics === null,
           'codice cambiato e nessun risultato (backtest fallito): quelli vecchi se ne vanno', JSON.stringify(r.metrics));
  ({ d } = await app(TRE, { artefatti: [conRis('r1', 'x = 3', { cagr: 0.2, sharpe: 2 })], origine: 'backtest' }));
  r = await ris('r1');
  verifica(d.aggiornati === 1 && r.metrics.cagr === 0.2 && r.metrics.sharpe === 2,
           'codice cambiato con i suoi risultati: tutto nuovo', JSON.stringify(r.metrics));
  ({ d } = await app(TRE, { artefatti: [
    conRis('r2', 'a', { cagr: 'molto', sharpe: 1 }),
    conRis('r3', 'b', { cagr: 0.1 }),
    conRis('r4', 'c', { cagr: 1e9, sharpe: 1 }),
    { kind: 'OVERLAY', name: 'r5', files: [{ name: 'o.py', code: 'x' }], metrics: { cagr: 0.1, sharpe: 1 } },
    conRis('r6', 'e', null),
  ], origine: 'backtest' }));
  const altri = (await db.query(
    `SELECT name, metrics FROM "CollectedArtifact" WHERE "userId" = 'u-tre' AND name <> 'r1'`)).rows;
  verifica(d.nuovi === 5 && altri.length === 5 && altri.every((x) => x.metrics === null),
           'risultati non numerici, incompleti, assurdi o di un overlay: l\'artefatto si salva senza',
           JSON.stringify(altri));
  ({ d } = await pannello('GET'));
  const vTre = d.voci.filter((v) => v.userId === 'u-tre');
  const v1 = vTre.find((v) => v.name === 'r1');
  verifica(v1?.metrics?.cagr === 0.2 && v1.metrics.sharpe === 2
           && vTre.filter((v) => v.metrics === null).length === 5
           && d.voci.filter((v) => v.userId !== 'u-tre').every((v) => v.metrics === null),
           'l\'elenco del pannello porta i risultati, null dove non ci sono', JSON.stringify(v1));

  console.log('\nI. Un token revocato non manda più nulla');
  await db.query(`UPDATE "User" SET "tokenVersion" = 2 WHERE id = 'u-uno'`);
  ({ st } = await app(UNO, { artefatti: [strategia('s9', 'x')] }));
  verifica(st === 401, 'versione del token superata: 401', String(st));

  console.log('\nJ. Spenta di nuovo: non si salva, e ciò che c\'era resta');
  ({ d } = await pannello('POST', { attiva: false, richiedente: ADMIN }));
  verifica(d.attiva === false, 'si spegne');
  ({ st, d } = await app(DUE, { artefatti: [strategia('s2', 'z = 1')] }));
  verifica(st === 200 && d.attiva === false && (await righe('u-due')).length === 1,
           'il POST non salva nulla, la riga di prima resta', JSON.stringify(d));

  console.log('\nK. Un account cancellato si porta via i suoi artefatti');
  await db.query(`DELETE FROM "User" WHERE id = 'u-due'`);
  verifica((await righe('u-due')).length === 0 && (await righe('u-uno')).length === 3,
           'quelli dell\'account cancellato se ne vanno, gli altri restano');
} catch (e) {
  fallite.push('eccezione: ' + (e && e.stack || e));
  console.log(e);
} finally {
  sito.kill('SIGTERM');
  await db.end();
  await new Promise((r) => setTimeout(r, 800));
  await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME}`).catch(() => {});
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
