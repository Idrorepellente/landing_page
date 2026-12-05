/**
 * prove/prova-candidature.mjs — le candidature di strategie e progetti
 * (src/lib/candidature.ts, api/app/candidature, api/dashboard/candidature),
 * con le rotte vere del sito.
 *
 *     npm run build                    (una volta, dopo ogni modifica)
 *     PROVA_PG=postgres://utente:password@localhost:5432/postgres node prove/prova-candidature.mjs
 *
 * Crea un database di prova su quel server Postgres (NON indicare quello del
 * sito), avvia `next start` su una porta libera e prova: senza accesso nulla;
 * la candidatura a mano solo sopra le soglie (strette, senza bisogno del
 * permesso dell'automatico: la domanda requisiti/ e il confronto rifatto
 * alla candidatura), solo per strategie e progetti e con i risultati;
 * l'ultima versione prende il posto della vecchia; l'automatico solo con il
 * permesso e sopra le soglie, e le soglie non arrivano mai all'app; le soglie
 * dal pannello; l'elenco e i file per il pannello; un token revocato; un
 * account cancellato.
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
const DB_NOME = 'prova_candidature';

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
await amm.query(`CREATE DATABASE ${DB_NOME}`);
const u = new URL(PG); u.pathname = '/' + DB_NOME;
const db = new Pool({ connectionString: u.toString(), max: 3 });
await db.query(fs.readFileSync(path.join(RADICE, 'prove', 'sql', 'utenti.sql'), 'utf8'));
await db.query(
  `INSERT INTO "User"(id, email, username, "passwordHash", "displayName") VALUES
     ('u-admin', '${ADMIN}', 'admin', 'x', 'Admin'),
     ('u-uno', 'uno@prova.it', 'uno', 'x', 'Uno'),
     ('u-due', 'due@prova.it', 'due', 'x', 'Due')`);
const UNO = token('u-uno', 'uno@prova.it');
const DUE = token('u-due', 'due@prova.it');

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

async function richiesta(metodo, percorso, { tok, corpo, segreto } = {}) {
  const r = await fetch(BASE + percorso, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}),
               ...(segreto ? { 'x-dashboard-secret': segreto } : {}) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  let d = {};
  try { d = await r.json(); } catch { /* vuoto */ }
  return { st: r.status, d, testo: JSON.stringify(d) };
}
const stato = (tok) => richiesta('GET', '/api/app/candidature', { tok });
const candida = (tok, artefatto, origine) =>
  richiesta('POST', '/api/app/candidature', { tok, corpo: { artefatto, origine } });
const domanda = (tok, metrics) => richiesta('POST', '/api/app/candidature/verifica', { tok, corpo: { metrics } });
const requisiti = (tok, metrics) => richiesta('POST', '/api/app/candidature/requisiti', { tok, corpo: { metrics } });
const permesso = (tok, attiva) => richiesta('POST', '/api/app/candidature/consenso', { tok, corpo: { attiva } });
const pannello = (metodo, corpo, query = '') =>
  richiesta(metodo, '/api/dashboard/candidature' + query, { corpo, segreto: SEGRETO_DASH });

const strategia = (nome, codice, metrics) => ({
  kind: 'STRATEGY', name: nome, metrics,
  files: [{ name: 'strategy.py', code: codice }, { name: 'regole.py', code: 'def r(): return 1\n' }],
});
const righe = async (uid) => (await db.query(
  `SELECT kind, name, metrics, origin, hash, "updatedAt" FROM "CandidateArtifact"
    WHERE "userId" = $1 ORDER BY kind, name`, [uid])).rows;
const BASSI = { cagr: 0.04, sharpe: 0.6 };
const ALTI = { cagr: 0.25, sharpe: 2.6 };

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }

  console.log('\nA. Senza accesso nulla');
  for (const [m, p, c] of [['GET', '/api/app/candidature'], ['POST', '/api/app/candidature', {}],
                           ['POST', '/api/app/candidature/verifica', {}], ['POST', '/api/app/candidature/requisiti', {}],
                           ['POST', '/api/app/candidature/consenso', {}]]) {
    const r = await richiesta(m, p, { corpo: c });
    verifica(r.st === 401, `${m} ${p} senza token: 401`, String(r.st));
  }
  let r = await richiesta('GET', '/api/dashboard/candidature', { segreto: 'sbagliato' });
  verifica(r.st === 401, 'il pannello senza il segreto: 401', String(r.st));

  console.log('\nB. All\'inizio');
  r = await stato(UNO);
  verifica(r.st === 200 && r.d.consenso === false && Array.isArray(r.d.candidature) && !r.d.candidature.length,
           'l\'automatico è spento e non c\'è nessuna candidatura', r.testo);
  r = await pannello('GET');
  verifica(r.st === 200 && r.d.soglie.sharpe === 2 && r.d.soglie.cagr === 0.1 && r.d.predefinite === true
           && r.d.totali.candidature === 0, 'il pannello: le soglie iniziali (Sharpe 2, CAGR 10%), nessuna candidatura',
           r.testo.slice(0, 200));

  console.log('\nC. A mano: solo sopra le soglie, solo strategie e progetti, con i risultati');
  r = await requisiti(UNO, BASSI);
  verifica(r.st === 200 && r.d.passa === false, 'la domanda di chi candida a mano: sotto le soglie no', r.testo);
  r = await requisiti(UNO, { cagr: 0.1, sharpe: 2.0 });
  verifica(r.d.passa === false, 'uguali alle soglie: no (il confronto è stretto)', r.testo);
  r = await requisiti(UNO, ALTI);
  verifica(r.d.passa === true && !('consenso' in r.d),
           'sopra le soglie: sì, anche con l\'automatico spento', r.testo);
  r = await requisiti(UNO, null);
  verifica(r.st === 200 && r.d.passa === false, 'senza metriche: no', r.testo);
  r = await candida(UNO, strategia('s0', 'x = 0', BASSI), 'manual');
  verifica(r.st === 200 && r.d.candidata === false && r.d.requisiti === false
           && !(await righe('u-uno')).length,
           'una strategia sotto le soglie candidata a mano: rifiutata, e non si salva', r.testo);
  r = await candida(UNO, strategia('s1', 'x = 1', ALTI), 'manual');
  let mie = await righe('u-uno');
  verifica(r.st === 200 && r.d.candidata === true && r.d.esito === 'nuova' && mie.length === 1
           && mie[0].origin === 'manual' && mie[0].metrics.sharpe === 2.6,
           'una strategia sopra le soglie: candidata a mano', r.testo);
  r = await candida(UNO, strategia('s1', 'x = 1', ALTI), 'manual');
  verifica(r.d.esito === 'invariata', 'la stessa candidatura di nuovo: non cambia nulla', r.testo);
  const prima = (await righe('u-uno'))[0].updatedAt;
  await new Promise((x) => setTimeout(x, 30));
  r = await candida(UNO, strategia('s1', 'x = 2', { cagr: 0.26, sharpe: 2.7 }), 'manual');
  mie = await righe('u-uno');
  verifica(r.d.esito === 'aggiornata' && mie.length === 1 && mie[0].metrics.sharpe === 2.7 && +mie[0].updatedAt > +prima,
           'il codice cambiato: l\'ultima versione prende il posto della vecchia', r.testo);
  r = await candida(UNO, strategia('s1', 'x = 3', BASSI), 'manual');
  mie = await righe('u-uno');
  verifica(r.d.candidata === false && mie.length === 1 && mie[0].metrics.sharpe === 2.7,
           'una versione nuova sotto le soglie non prende il posto di quella candidata', r.testo);
  r = await candida(UNO, { ...strategia('s2', 'x', null) }, 'manual');
  verifica(r.st === 400 && /results/.test(r.d.error || ''), 'senza risultati: 400', r.testo);
  r = await candida(UNO, { kind: 'OVERLAY', name: 'o', files: [{ name: 'o.py', code: 'x' }], metrics: ALTI }, 'manual');
  verifica(r.st === 400, 'un overlay da solo non si candida: 400', r.testo);
  r = await candida(UNO, strategia('s3', 'x', ALTI), 'altro');
  verifica(r.st === 400, 'un\'origine che non esiste: 400', r.testo);
  r = await candida(UNO, { kind: 'STRATEGY', name: 'fuga', metrics: ALTI, files: [{ name: '../x.py', code: 'x' }] }, 'manual');
  verifica(r.st === 400, 'un file che esce dalla cartella: 400', r.testo);

  console.log('\nD. L\'automatico senza permesso');
  r = await domanda(UNO, ALTI);
  verifica(r.st === 200 && r.d.passa === false && r.d.consenso === false, 'la domanda risponde no', r.testo);
  r = await candida(UNO, strategia('auto1', 'y = 1', ALTI), 'auto');
  verifica(r.d.candidata === false && !(await righe('u-uno')).some((x) => x.name === 'auto1'),
           'e la candidatura automatica non si salva', r.testo);

  console.log('\nE. L\'automatico con il permesso: solo sopra le soglie, strette');
  r = await permesso(UNO, true);
  verifica(r.st === 200 && r.d.consenso === true && (await stato(UNO)).d.consenso === true,
           'il permesso si accende e l\'app lo legge', r.testo);
  r = await permesso(UNO, 'si');
  verifica(r.st === 400, 'un permesso che non è vero o falso: 400', r.testo);
  r = await domanda(UNO, BASSI);
  verifica(r.d.passa === false, 'risultati sotto le soglie: no', r.testo);
  r = await domanda(UNO, { cagr: 0.1, sharpe: 2.0 });
  verifica(r.d.passa === false, 'uguali alle soglie: no (il confronto è stretto)', r.testo);
  r = await domanda(UNO, { cagr: 0.5, sharpe: 1.9 });
  verifica(r.d.passa === false, 'un CAGR alto non basta senza lo Sharpe', r.testo);
  r = await domanda(UNO, ALTI);
  verifica(r.d.passa === true, 'sopra tutte e due: sì', r.testo);
  r = await candida(UNO, strategia('auto2', 'z = 1', BASSI), 'auto');
  verifica(r.d.candidata === false && !(await righe('u-uno')).some((x) => x.name === 'auto2'),
           'una candidatura automatica sotto le soglie non si salva (il server rifà il confronto)', r.testo);
  r = await candida(UNO, strategia('auto3', 'w = 1', ALTI), 'auto');
  mie = await righe('u-uno');
  verifica(r.d.candidata === true && mie.find((x) => x.name === 'auto3')?.origin === 'auto',
           'sopra le soglie: candidata, «automatica»', r.testo);
  const testi = [(await stato(UNO)).testo, (await domanda(UNO, ALTI)).testo, (await requisiti(UNO, BASSI)).testo,
                 r.testo].join(' ');
  verifica(!/soglie|threshold/i.test(testi) && !/"sharpe":2[,}]/.test(testi),
           'nessuna risposta all\'app contiene le soglie', testi.slice(0, 160));

  console.log('\nF. A mano e in automatico sullo stesso artefatto');
  r = await candida(UNO, strategia('auto3', 'w = 1', ALTI), 'manual');
  verifica(r.d.esito === 'aggiornata' && (await righe('u-uno')).find((x) => x.name === 'auto3').origin === 'manual',
           'la stessa versione candidata poi a mano: diventa «a mano»', r.testo);
  r = await candida(UNO, strategia('auto3', 'w = 1', ALTI), 'auto');
  verifica(r.d.esito === 'invariata' && (await righe('u-uno')).find((x) => x.name === 'auto3').origin === 'manual',
           'la stessa versione che torna dall\'automatico resta «a mano»', r.testo);
  r = await candida(UNO, strategia('auto3', 'w = 2', { cagr: 0.3, sharpe: 2.9 }), 'auto');
  verifica(r.d.esito === 'aggiornata' && (await righe('u-uno')).find((x) => x.name === 'auto3').origin === 'auto',
           'una versione nuova dall\'automatico: «automatica»', r.testo);

  console.log('\nG. Un progetto: un artefatto solo, con i componenti');
  const progetto = {
    kind: 'PROJECT', name: 'Misto', metrics: { cagr: 0.18, sharpe: 2.4 },
    files: [{ name: 'project.json', code: '{"name":"Misto","streams":["s1","s9"]}' },
            { name: 'strategies/s1/strategy.py', code: 'x = 2' },
            { name: 'strategies/s9/strategy.py', code: 'y = 9' },
            { name: 'overlays/ov.py', code: 'def compute(e, p): return p' },
            { name: 'weights/w/weight_mode.py', code: 'def compute(e, s): return {}' }],
  };
  r = await candida(UNO, progetto, 'manual');
  mie = await righe('u-uno');
  verifica(r.d.candidata === true && mie.some((x) => x.kind === 'PROJECT' && x.name === 'Misto' && x.metrics.cagr === 0.18),
           'il progetto candidato a mano, con i suoi risultati', r.testo);
  r = await stato(UNO);
  verifica(r.d.candidature.length === mie.length && r.d.candidature.every((v) => !('files' in v))
           && r.d.candidature.some((v) => v.kind === 'PROJECT' && v.name === 'Misto' && v.origin === 'manual'),
           'l\'app vede le sue candidature, senza codice', r.testo.slice(0, 160));
  r = await stato(DUE);
  verifica(r.d.candidature.length === 0 && r.d.consenso === false, 'un altro utente non vede quelle di «uno»', r.testo);

  console.log('\nH. Le soglie dal pannello');
  r = await pannello('POST', { soglie: { sharpe: 'alto', cagr: 0.1 }, richiedente: ADMIN });
  verifica(r.st === 400, 'soglie che non sono numeri: 400', r.testo);
  r = await pannello('POST', { soglie: { sharpe: 1.0, cagr: 0.03 }, richiedente: ADMIN });
  const riga = await db.query(`SELECT valore, "updatedBy" FROM "AppSetting" WHERE chiave = 'candidacy_thresholds'`);
  verifica(r.st === 200 && r.d.soglie.sharpe === 1 && riga.rows[0]?.updatedBy === ADMIN,
           'il pannello le cambia (e resta scritto chi)', JSON.stringify(riga.rows[0]));
  r = await domanda(UNO, BASSI);
  verifica(r.d.passa === false, 'Sharpe 0,6 sotto la soglia nuova di 1,0: no', r.testo);
  r = await domanda(UNO, { cagr: 0.05, sharpe: 1.2 });
  verifica(r.d.passa === true, 'con le soglie nuove passa ciò che prima non passava', r.testo);
  r = await pannello('GET');
  verifica(r.d.soglie.sharpe === 1 && r.d.soglie.cagr === 0.03 && r.d.predefinite === false,
           'il pannello rilegge le soglie scelte', JSON.stringify(r.d.soglie));

  console.log('\nI. L\'elenco del pannello');
  r = await candida(DUE, strategia('d1', 'q = 1', ALTI), 'manual');
  await permesso(DUE, true);
  r = await pannello('GET');
  const t = r.d.totali;
  verifica(t.candidature === 4 && t.utenti === 2 && t.automatiche === 1 && t.consensi === 2,
           'quattro candidature di due account (s1, auto3, Misto, d1), una automatica, due permessi accesi',
           JSON.stringify(t));
  verifica(r.d.voci.every((v) => typeof v.files === 'number' && v.metrics && v.email),
           'nell\'elenco niente codice: quanti file, i risultati, l\'account');
  const id = r.d.voci.find((v) => v.kind === 'PROJECT').id;
  r = await pannello('GET', undefined, '?ids=' + id + ',inesistente');
  verifica(r.d.artefatti.length === 1 && r.d.artefatti[0].files.length === 5
           && r.d.artefatti[0].files.some((f) => f.name === 'strategies/s9/strategy.py'),
           'con gli id: i file, quelli dei componenti compresi', r.testo.slice(0, 160));

  console.log('\nJ. Un token revocato, un account cancellato');
  await db.query(`UPDATE "User" SET "tokenVersion" = 2 WHERE id = 'u-due'`);
  r = await candida(DUE, strategia('d2', 'q = 2', ALTI), 'manual');
  verifica(r.st === 401, 'versione del token superata: 401', String(r.st));
  await db.query(`DELETE FROM "User" WHERE id = 'u-due'`);
  const resti = await db.query(`SELECT
      (SELECT COUNT(*) FROM "CandidateArtifact" WHERE "userId" = 'u-due')::int AS c,
      (SELECT COUNT(*) FROM "CandidacyConsent" WHERE "userId" = 'u-due')::int AS p,
      (SELECT COUNT(*) FROM "CandidateArtifact" WHERE "userId" = 'u-uno')::int AS altri`);
  verifica(resti.rows[0].c === 0 && resti.rows[0].p === 0 && resti.rows[0].altri === 3,
           'le candidature e il permesso dell\'account cancellato se ne vanno, gli altri restano',
           JSON.stringify(resti.rows[0]));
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
