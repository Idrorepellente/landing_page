/**
 * Prova delle richieste di rimborso (lib/rimborsi.ts, lib/rimborsiApertura.ts,
 * lib/rotteApp.ts, api/app/rimborsi/, api/app/messaggi/da-leggere).
 *
 *   PROVA_PG=postgres://utente@127.0.0.1:5432/postgres node prove/prova-rimborsi.mjs
 *
 * Serve un Postgres locale (NON quello del sito: la prova crea e cancella il
 * suo database) e la build del sito (npm run build). Prepara le tabelle del
 * marketplace come le lasciano marketplace_garanzia.sql e
 * marketplace_rimborsi.sql, avvia `next start` su una porta libera e prova:
 *   A. senza token nulla;
 *   B. l'apertura: solo su un acquisto pagato (o con la licenza attiva),
 *      non sui gratuiti ne' su cio' che non si e' comprato, non oltre la
 *      finestra, non su un acquisto gia' rimborsato; una aperta per acquisto,
 *      anche con due invii insieme; scostamento e confronto dei file agli atti;
 *   C. chi vede cosa: le proprie, o tutte per chi amministra;
 *   D. scrivere: chi l'ha aperta aspetta la prima risposta del team; i non
 *      letti per il pallino (anche le richieste nuove, per chi amministra);
 *   E. chiudere: chi l'ha aperta ritira, chi amministra respinge con il
 *      motivo; chiusa, nessuno scrive;
 *   F. i controlli del team, solo per chi amministra;
 *   G. il canale generico non tocca piu' le tabelle dei rimborsi;
 *   H. il rimborso da una richiesta (api/market/refund) con uno Stripe finto
 *      (prove/stripeFinto.mjs): il codice del sito resta quello vero;
 *   I. cancellare per sempre: solo chi amministra, con la conversazione;
 *      acquisto e movimenti restano.
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { avviaStripeFinto } from './stripeFinto.mjs';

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
const DB_NOME = 'prova_rimborsi';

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
// alla fine il database si cancella chiudendo le connessioni rimaste: non e' un errore della prova
db.on('error', () => {});
await db.query(fs.readFileSync(path.join(RADICE, 'prove', 'sql', 'utenti.sql'), 'utf8'));
await db.query(
  `INSERT INTO "User"(id, email, username, "passwordHash", "displayName") VALUES
     ('u-admin', '${ADMIN}', 'admin', 'x', 'Admin'),
     ('u-uno', 'uno@prova.it', 'uno', 'x', 'Uno'),
     ('u-due', 'due@prova.it', 'due', 'x', 'Due')`);

// i poteri da amministratore valgono con la verifica in due passaggi accesa
// (src/lib/amministratori.ts)
await db.query(`UPDATE "User" SET "twoFactorMode" = 'email' WHERE email = $1`, [ADMIN]);

// le tabelle come le lasciano marketplace_garanzia.sql e marketplace_rimborsi.sql
await db.query(`
  CREATE TYPE claim_status AS ENUM ('open', 'reviewing', 'accepted', 'rejected', 'withdrawn', 'cancelled');
  CREATE TYPE license_status AS ENUM ('active', 'past_due', 'canceled', 'refunded', 'revoked');
  CREATE TABLE "Artifact" (id text PRIMARY KEY, "ownerId" text, name text NOT NULL,
                           kind text NOT NULL DEFAULT 'STRATEGY', "declaredMetrics" jsonb);
  CREATE TABLE "Purchase" (id text PRIMARY KEY, "artifactId" text NOT NULL, "buyerId" text NOT NULL,
                           "amountCents" integer NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'EUR',
                           status text NOT NULL DEFAULT 'pending', "paidAt" timestamptz,
                           "providerRef" text, "feeCents" integer NOT NULL DEFAULT 0,
                           "netCents" integer NOT NULL DEFAULT 0, "refundedAt" timestamptz,
                           "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "LedgerEntry" (id bigserial PRIMARY KEY, "purchaseId" text, "userId" text, kind text,
                              "amountCents" integer, currency text, "providerRef" text, note text,
                              "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "License" (id text PRIMARY KEY, "artifactId" text NOT NULL, "userId" text NOT NULL,
                          status license_status NOT NULL DEFAULT 'active',
                          "updatedAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "PerformanceClaim" (
    id text PRIMARY KEY, "artifactId" text NOT NULL REFERENCES "Artifact"(id) ON DELETE CASCADE,
    "purchaseId" text, "buyerId" text NOT NULL, status claim_status NOT NULL DEFAULT 'open',
    "declaredMetrics" jsonb, "observedMetrics" jsonb, deviation jsonb, "buyerNote" text,
    "sellerNote" text, "adminNote" text, "refundCents" integer NOT NULL DEFAULT 0,
    "createdAt" timestamptz NOT NULL DEFAULT now(), "resolvedAt" timestamptz,
    "artifactChecked" boolean, "integrityReport" jsonb, "verifyReport" jsonb, "closedBy" text,
    "lastMessageAt" timestamptz);
  CREATE UNIQUE INDEX "Claim_una_aperta_per_acquisto" ON "PerformanceClaim" ("purchaseId")
    WHERE status IN ('open', 'reviewing') AND "purchaseId" IS NOT NULL;
  CREATE TABLE "ClaimMessage" (
    id bigserial PRIMARY KEY, "claimId" text NOT NULL REFERENCES "PerformanceClaim"(id) ON DELETE CASCADE,
    "userId" text, "isAdmin" boolean NOT NULL DEFAULT false, body text NOT NULL, attachment jsonb,
    "readByUser" boolean NOT NULL DEFAULT false, "readByAdmin" boolean NOT NULL DEFAULT false,
    "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "RefundPolicy" (id serial PRIMARY KEY, "windowDays" integer NOT NULL DEFAULT 30,
                               "validFrom" timestamptz NOT NULL DEFAULT now());
  INSERT INTO "RefundPolicy" ("windowDays") VALUES (30);

  INSERT INTO "Artifact" (id, "ownerId", name, "declaredMetrics") VALUES
    ('a-pagato', 'u-autore', 'Momentum', '{"sharpe": 1.6, "cagr": 0.14}'),
    ('a-secondo', 'u-autore', 'Mean reversion', NULL),
    ('a-gratis', 'u-autore', 'Free one', NULL),
    ('a-mai', 'u-autore', 'Never bought', NULL),
    ('a-vecchio', 'u-autore', 'Bought long ago', NULL),
    ('a-rimborsato', 'u-autore', 'Already refunded', NULL),
    ('a-licenza', 'u-autore', 'Licence only', NULL),
    ('a-insieme', 'u-autore', 'Two at once', NULL),
    ('a-da-rimborsare', 'u-autore', 'To be refunded', NULL);
  INSERT INTO "Purchase" (id, "artifactId", "buyerId", "amountCents", status, "paidAt") VALUES
    ('p-uno-pagato', 'a-pagato', 'u-uno', 4900, 'paid', now() - interval '3 days'),
    ('p-uno-secondo', 'a-secondo', 'u-uno', 1900, 'paid', now() - interval '2 days'),
    ('p-uno-gratis', 'a-gratis', 'u-uno', 0, 'free', now() - interval '1 day'),
    ('p-uno-vecchio', 'a-vecchio', 'u-uno', 2900, 'paid', now() - interval '40 days'),
    ('p-uno-rimborsato', 'a-rimborsato', 'u-uno', 2900, 'refunded', now() - interval '4 days'),
    ('p-due-licenza', 'a-licenza', 'u-due', 3900, 'pending', NULL),
    ('p-due-insieme', 'a-insieme', 'u-due', 990, 'paid', now() - interval '1 hour');
  INSERT INTO "Purchase" (id, "artifactId", "buyerId", "amountCents", status, "paidAt", "providerRef",
                          "feeCents", "netCents") VALUES
    ('p-uno-rimb', 'a-da-rimborsare', 'u-uno', 5900, 'paid', now() - interval '1 day', 'pi_finto', 590, 5310);
  INSERT INTO "License" (id, "artifactId", "userId", status) VALUES
    ('l-due', 'a-licenza', 'u-due', 'active'), ('l-uno-rimb', 'a-da-rimborsare', 'u-uno', 'active');
`);

const UNO = token('u-uno', 'uno@prova.it');
const DUE = token('u-due', 'due@prova.it');
const AMM = token('u-admin', ADMIN);

const stripe = await avviaStripeFinto();
const chiamateStripe = stripe.chiamate;

// ------------------------------------------------------------- sito
const PORTA = await portaLibera();
const BASE = `http://127.0.0.1:${PORTA}`;
const env = {
  ...process.env,
  DATABASE_URL: u.toString(), PGSSLMODE: 'disable',
  APP_TOKEN_SECRET: SEGRETO_APP, DASHBOARD_API_SECRET: SEGRETO_DASH,
  ADMIN_EMAILS: ADMIN, NEXT_TELEMETRY_DISABLED: '1',
  ...stripe.env, STRIPE_WEBHOOK_SECRET: '', SMTP_USER: '', SMTP_PASS: '',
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
const LAMENTELA = 'The live results are far below the declared ones over the last month.';
const elenco = (tok) => richiesta('GET', '/api/app/rimborsi', { tok });
const apri = (tok, artifactId, extra = {}) =>
  richiesta('POST', '/api/app/rimborsi', { tok, corpo: { artifactId, testo: LAMENTELA, ...extra } });
const aperta = (tok, artifactId) => richiesta('GET', '/api/app/rimborsi/aperta?artifactId=' + artifactId, { tok });
const leggi = (tok, id) => richiesta('GET', '/api/app/rimborsi/discussione?id=' + encodeURIComponent(id), { tok });
const scrivi = (tok, id, testo) => richiesta('POST', '/api/app/rimborsi/discussione', { tok, corpo: { id, testo } });
const chiudi = (tok, id, nota) => richiesta('POST', '/api/app/rimborsi/chiudi', { tok, corpo: { id, nota } });
const controlli = (tok, id, c) => richiesta('POST', '/api/app/rimborsi/controlli', { tok, corpo: { id, ...c } });
const pallino = async (tok) => (await richiesta('GET', '/api/app/messaggi/da-leggere', { tok })).d;
const righe = async (sql, p = []) => (await db.query(sql, p)).rows;

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }

  console.log('\nA. Senza token nulla');
  for (const [m, p, c] of [['GET', '/api/app/rimborsi'], ['POST', '/api/app/rimborsi', {}],
                           ['GET', '/api/app/rimborsi/aperta?artifactId=a'],
                           ['GET', '/api/app/rimborsi/discussione?id=x'], ['POST', '/api/app/rimborsi/discussione', {}],
                           ['POST', '/api/app/rimborsi/chiudi', {}], ['POST', '/api/app/rimborsi/controlli', {}],
                           ['GET', '/api/app/messaggi/da-leggere']]) {
    const r = await richiesta(m, p, { corpo: c });
    verifica(r.st === 401, `${m} ${p} senza token: 401`, String(r.st));
  }

  console.log('\nB. Aprire');
  let r = await apri(UNO, 'a-pagato', { osservate: { sharpe: 0.4, cagr: 0.05 },
                                        nota: LAMENTELA + '\n\n---\nRun on 5 instruments',
                                        integrita: { confrontabile: true, identico: true, verdetto: 'intact' } });
  verifica(r.st === 200 && r.d.id, 'un acquisto pagato: aperta', r.testo);
  const C1 = r.d.id;
  verifica(r.d.deviation?.sharpe?.rapporto === 0.25 && r.d.declared?.sharpe === 1.6,
           'lo scostamento dalle metriche dichiarate dall\'autore', r.testo);
  let c1 = (await righe('SELECT * FROM "PerformanceClaim" WHERE id = $1', [C1]))[0];
  verifica(c1 && c1.purchaseId === 'p-uno-pagato' && c1.status === 'open' && c1.buyerNote.includes('Run on 5')
           && c1.integrityReport?.identico === true && c1.artifactChecked === true,
           'agli atti: l\'acquisto, la nota, il confronto dei file', JSON.stringify(c1));
  let m1 = await righe('SELECT * FROM "ClaimMessage" WHERE "claimId" = $1', [C1]);
  verifica(m1.length === 1 && m1[0].body === LAMENTELA && !m1[0].isAdmin && m1[0].readByUser && !m1[0].readByAdmin,
           'il primo messaggio e\' la lamentela, da leggere per il team', JSON.stringify(m1));
  r = await apri(UNO, 'a-pagato');
  verifica(r.st === 409 && r.d.aperta === C1, 'la seconda sullo stesso acquisto: 409 con quella aperta', r.testo);
  r = await aperta(UNO, 'a-pagato');
  verifica(r.st === 200 && r.d.id === C1, 'la richiesta aperta per artefatto', r.testo);
  r = await aperta(DUE, 'a-pagato');
  verifica(r.st === 200 && r.d.id === null, 'per un altro utente: nessuna', r.testo);
  r = await apri(UNO, 'a-gratis');
  verifica(r.st === 403 && /free/.test(r.d.error), 'un artefatto gratuito: niente da rimborsare', r.testo);
  r = await apri(UNO, 'a-mai');
  verifica(r.st === 403 && /not among your purchases/.test(r.d.error), 'mai comprato: 403', r.testo);
  r = await apri(DUE, 'a-pagato');
  verifica(r.st === 403, 'l\'acquisto di un altro: 403', r.testo);
  r = await apri(UNO, 'a-vecchio');
  verifica(r.st === 409 && /30 days/.test(r.d.error), 'oltre la finestra: 409', r.testo);
  r = await apri(UNO, 'a-rimborsato');
  verifica(r.st === 409 && /already been refunded/.test(r.d.error), 'gia\' rimborsato: 409', r.testo);
  r = await richiesta('POST', '/api/app/rimborsi', { tok: UNO, corpo: { artifactId: 'a-secondo', testo: 'too short' } });
  verifica(r.st === 400, 'senza una frase che spieghi: 400', r.testo);
  r = await apri(DUE, 'a-licenza');
  verifica(r.st === 200 && r.d.id, 'licenza attiva con l\'acquisto rimasto indietro: aperta', r.testo);
  const C_LIC = r.d.id;
  const doppie = await Promise.all([apri(DUE, 'a-insieme'), apri(DUE, 'a-insieme')]);
  verifica(doppie.filter((x) => x.st === 200).length === 1 && doppie.filter((x) => x.st === 409).length === 1
           && (await righe(`SELECT 1 FROM "PerformanceClaim" WHERE "artifactId" = 'a-insieme'`)).length === 1,
           'due invii insieme: una sola richiesta', doppie.map((x) => x.st).join(','));
  const C_INS = doppie.find((x) => x.st === 200).d.id;
  r = await apri(UNO, 'a-secondo');
  const C2 = r.d.id;
  verifica(r.st === 200 && C2, 'un secondo acquisto: un\'altra richiesta', r.testo);

  console.log('\nC. Chi vede cosa');
  r = await elenco(UNO);
  verifica(r.st === 200 && r.d.admin === false && r.d.richieste.map((x) => x.id).sort().join() === [C1, C2].sort().join()
           && r.d.richieste.every((x) => !('buyerEmail' in x)),
           'chi ha comprato: le sue, senza indirizzi', r.testo.slice(0, 300));
  const v1 = r.d.richieste.find((x) => x.id === C1);
  verifica(v1.artifactName === 'Momentum' && v1.status === 'open' && v1.lastBody === LAMENTELA
           && v1.amountCents === 4900 && v1.unread === 0, 'la voce: artefatto, stato, ultimo messaggio, importo',
           JSON.stringify(v1));
  r = await elenco(AMM);
  verifica(r.st === 200 && r.d.admin === true && r.d.richieste.length === 4
           && r.d.richieste.find((x) => x.id === C1)?.buyerEmail === 'uno@prova.it'
           && r.d.richieste.find((x) => x.id === C1)?.unread === 1,
           'chi amministra: tutte, con chi le ha aperte e i non letti', r.testo.slice(0, 300));
  r = await leggi(DUE, C1);
  verifica(r.st === 404, 'la richiesta di un altro: 404', r.testo);
  r = await scrivi(DUE, C1, 'hello');
  verifica(r.st === 404, 'scrivere in quella di un altro: 404', r.testo);
  r = await chiudi(DUE, C1);
  verifica(r.st === 404, 'chiudere quella di un altro: 404', r.testo);

  console.log('\nD. Scrivere e i non letti');
  let p = await pallino(AMM);
  verifica(p.rimborsi === 4 && p.n === 4 && p.supporto === 0,
           'chi amministra: le richieste nuove accendono il pallino', JSON.stringify(p));
  r = await leggi(UNO, C1);
  verifica(r.st === 200 && r.d.inAttesa === true && r.d.puoiScrivere === false && r.d.puoiRitirare === true
           && r.d.puoiRespingere === false && r.d.puoiRimborsare === false && r.d.richiesta?.artifactName === 'Momentum'
           && r.d.richiesta?.amountCents === 4900 && !('buyer' in r.d.richiesta) && !('adminNote' in r.d.richiesta),
           'chi l\'ha aperta: in attesa, puo\' ritirarla, niente note interne', r.testo.slice(0, 400));
  r = await scrivi(UNO, C1, 'Any news?');
  verifica(r.st === 409 && r.d.motivo === 'attesa', 'prima della risposta del team non scrive: 409 attesa', r.testo);
  r = await leggi(AMM, C1);
  verifica(r.st === 200 && r.d.puoiScrivere === true && r.d.puoiRespingere === true && r.d.puoiRimborsare === true
           && r.d.richiesta?.buyer === 'uno@prova.it' && r.d.richiesta?.integrityReport?.identico === true
           && r.d.messaggi.length === 1 && r.d.messaggi[0].dalTeam === false,
           'chi amministra: il riepilogo con il compratore, puo\' rispondere, respingere, rimborsare', r.testo.slice(0, 400));
  p = await pallino(AMM);
  verifica(p.rimborsi === 3, 'aperta la richiesta, il suo messaggio e\' letto', JSON.stringify(p));
  r = await scrivi(AMM, C1, 'We are checking the files you installed.');
  verifica(r.st === 200 && r.d.messaggio?.dalTeam === true, 'la risposta del team', r.testo);
  verifica((await righe('SELECT status::text AS s FROM "PerformanceClaim" WHERE id = $1', [C1]))[0].s === 'reviewing',
           'la prima risposta la porta «in esame»');
  p = await pallino(UNO);
  verifica(p.rimborsi === 1 && p.n === 1, 'chi l\'ha aperta: la risposta accende il suo pallino', JSON.stringify(p));
  r = await scrivi(UNO, C1, 'Thanks, here are more details.');
  verifica(r.st === 200 && r.d.messaggio?.dalTeam === false, 'dopo la risposta scrive', r.testo);
  r = await scrivi(UNO, C1, 'And one more thing.');
  verifica(r.st === 200, 'e quanto vuole', r.testo);
  r = await leggi(UNO, C1);
  verifica(r.d.inAttesa === false && r.d.puoiScrivere === true && (await pallino(UNO)).rimborsi === 0,
           'letta: il pallino si spegne', r.testo.slice(0, 200));
  r = await scrivi(UNO, C1, '   ');
  verifica(r.st === 400, 'un messaggio vuoto: 400', r.testo);

  console.log('\nE. Chiudere');
  r = await chiudi(UNO, C2);
  verifica(r.st === 200 && r.d.status === 'withdrawn', 'chi l\'ha aperta la ritira', r.testo);
  let c2 = (await righe('SELECT status::text AS s, "closedBy", "resolvedAt" FROM "PerformanceClaim" WHERE id = $1', [C2]))[0];
  verifica(c2.s === 'withdrawn' && c2.closedBy === 'buyer' && c2.resolvedAt, 'agli atti: ritirata da chi l\'ha aperta',
           JSON.stringify(c2));
  let ultima = (await righe('SELECT * FROM "ClaimMessage" WHERE "claimId" = $1 ORDER BY id DESC LIMIT 1', [C2]))[0];
  verifica(ultima.userId === null && ultima.body === 'The request was withdrawn.' && !ultima.isAdmin && !ultima.readByAdmin,
           'una riga nella conversazione, che il team trova da leggere', JSON.stringify(ultima));
  r = await scrivi(UNO, C2, 'Sorry, one more question');
  verifica(r.st === 409 && r.d.motivo === 'chiusa', 'chiusa: nessuno scrive', r.testo);
  r = await scrivi(AMM, C2, 'Noted');
  verifica(r.st === 409 && r.d.motivo === 'chiusa', 'nemmeno il team', r.testo);
  r = await chiudi(UNO, C2);
  verifica(r.st === 409, 'di nuovo: e\' gia\' chiusa', r.testo);
  r = await leggi(UNO, C2);
  verifica(r.d.chiusa === true && r.d.puoiScrivere === false && r.d.puoiRitirare === false
           && r.d.messaggi.some((x) => x.sistema), 'la conversazione chiusa, con la riga di sistema', r.testo.slice(0, 300));
  r = await chiudi(AMM, C_LIC, 'The results match the declared ones on our data.');
  verifica(r.st === 200 && r.d.status === 'rejected', 'chi amministra respinge', r.testo);
  const cl = (await righe('SELECT status::text AS s, "adminNote", "closedBy" FROM "PerformanceClaim" WHERE id = $1', [C_LIC]))[0];
  ultima = (await righe('SELECT * FROM "ClaimMessage" WHERE "claimId" = $1 ORDER BY id DESC LIMIT 1', [C_LIC]))[0];
  verifica(cl.s === 'rejected' && cl.adminNote.startsWith('The results match') && cl.closedBy === 'admin'
           && ultima.body.startsWith('The request was rejected. Reason: The results match') && ultima.isAdmin
           && !ultima.readByUser, 'con il motivo agli atti e nella conversazione, da leggere per chi l\'aveva aperta',
           JSON.stringify(cl) + JSON.stringify(ultima));
  p = await pallino(DUE);
  verifica(p.rimborsi === 1, 'il respingimento accende il pallino di chi l\'aveva aperta', JSON.stringify(p));

  console.log('\nF. I controlli del team');
  r = await controlli(UNO, C1, { integrita: { identico: false } });
  verifica(r.st === 403, 'chi ha comprato non scrive i controlli: 403', r.testo);
  r = await controlli(AMM, C1, { integrita: { confrontabile: true, identico: false, codice_modificato: ['strategy.py'] } });
  c1 = (await righe('SELECT "integrityReport", "artifactChecked" FROM "PerformanceClaim" WHERE id = $1', [C1]))[0];
  verifica(r.st === 200 && c1.integrityReport.codice_modificato[0] === 'strategy.py' && c1.artifactChecked === false,
           'il confronto dei file, agli atti', r.testo);
  r = await controlli(AMM, C1, { verifica: { fondata: true, conclusione: 'Sharpe well below the declared one.' } });
  ultima = (await righe('SELECT * FROM "ClaimMessage" WHERE "claimId" = $1 ORDER BY id DESC LIMIT 1', [C1]))[0];
  verifica(r.st === 200 && ultima.isAdmin && ultima.attachment?.tipo === 'verifica'
           && ultima.body.includes('Sharpe well below'), 'la verifica sui dati: anche nella conversazione, con l\'esito',
           JSON.stringify(ultima));
  r = await controlli(AMM, C1, {});
  verifica(r.st === 400, 'niente da registrare: 400', r.testo);
  r = await leggi(UNO, C1);
  verifica(r.d.messaggi.some((x) => x.allegato?.tipo === 'verifica'), 'chi ha comprato vede la verifica allegata');
  r = await leggi(UNO, C_INS);
  verifica(r.st === 404, 'e solo le proprie', r.testo);

  console.log('\nG. Il canale generico non tocca le tabelle dei rimborsi');
  const manifest = JSON.parse(fs.readFileSync(path.join(RADICE, 'src', 'lib', 'appQueries.json'), 'utf8'));
  const tocca = Object.values(manifest.ops || {}).filter((v) => /"PerformanceClaim"|"ClaimMessage"/.test(v.sql || ''));
  verifica(tocca.length === 0, 'nessuna query dell\'elenco usa "PerformanceClaim" o "ClaimMessage"',
           tocca.map((v) => v.sql.slice(0, 80)).join(' | '));

  console.log('\nH. Il rimborso da una richiesta (api/market/refund, Stripe finto)');
  const rimborsa = (tok, corpo) => richiesta('POST', '/api/market/refund', { tok, corpo });
  r = await apri(UNO, 'a-da-rimborsare');
  verifica(r.st === 200 && r.d.id, 'una richiesta su un acquisto da 59 euro', r.testo);
  const C_R = r.d.id;
  r = await rimborsa(UNO, { claimId: C_R });
  verifica(r.st === 403 && chiamateStripe.length === 0, 'chi ha comprato non rimborsa: 403, niente a Stripe', r.testo);
  const primaDelRimborso = (await pallino(UNO)).rimborsi;
  r = await rimborsa(AMM, { claimId: C_R, reason: 'The results do not match the declared ones.' });
  const s = chiamateStripe[0] || { corpo: {} };
  verifica(r.st === 200 && r.d.amountCents === 5900 && s.percorso === '/v1/refunds'
           && s.corpo.payment_intent === 'pi_finto' && s.corpo.amount === '5900'
           && s.corpo.reverse_transfer === 'true' && s.corpo.refund_application_fee === 'true'
           && s.corpo['metadata[claimId]'] === C_R,
           'chi amministra rimborsa: l\'importo intero, con lo storno al venditore e la commissione',
           r.testo + ' ' + JSON.stringify(s));
  const cr = (await righe(`SELECT status::text AS s, "refundCents", "closedBy", "resolvedAt"
                             FROM "PerformanceClaim" WHERE id = $1`, [C_R]))[0];
  const acq = (await righe('SELECT status FROM "Purchase" WHERE id = $1', ['p-uno-rimb']))[0];
  const lic = (await righe('SELECT status::text AS s FROM "License" WHERE id = $1', ['l-uno-rimb']))[0];
  verifica(cr.s === 'accepted' && cr.refundCents === 5900 && cr.closedBy === 'admin' && cr.resolvedAt
           && acq.status === 'refunded' && lic.s === 'refunded',
           'agli atti: richiesta rimborsata, acquisto rimborsato, licenza spenta',
           JSON.stringify({ cr, acq, lic }));
  ultima = (await righe('SELECT * FROM "ClaimMessage" WHERE "claimId" = $1 ORDER BY id DESC LIMIT 1', [C_R]))[0];
  verifica(ultima.userId === null && ultima.isAdmin && !ultima.readByUser && ultima.readByAdmin
           && ultima.body === 'Refunded €59.00. Reason: The results do not match the declared ones.',
           'una riga nella conversazione, da leggere per chi l\'aveva aperta', JSON.stringify(ultima));
  p = await pallino(UNO);
  verifica(p.rimborsi === primaDelRimborso + 1, 'il rimborso accende il pallino di chi l\'aveva aperta',
           JSON.stringify(p) + ' prima ' + primaDelRimborso);
  r = await leggi(UNO, C_R);
  verifica(r.d.chiusa === true && r.d.puoiScrivere === false && r.d.puoiRitirare === false
           && r.d.richiesta?.status === 'accepted' && r.d.richiesta?.refundCents === 5900
           && r.d.messaggi.some((x) => x.sistema && x.body.startsWith('Refunded €59.00')),
           'chiusa come rimborsata: nessuno scrive, la riga e\' nella conversazione', r.testo.slice(0, 300));
  r = await leggi(AMM, C_R);
  verifica(r.d.puoiRimborsare === false && r.d.puoiRespingere === false && r.d.puoiScrivere === false,
           'chi amministra non la rimborsa ne\' la respinge di nuovo', r.testo.slice(0, 300));
  r = await rimborsa(AMM, { claimId: C_R });
  verifica(r.st === 409 && chiamateStripe.length === 1, 'una seconda volta: 409, niente a Stripe', r.testo);
  r = await rimborsa(AMM, { claimId: C_LIC });
  verifica(r.st === 409 && /closed/.test(r.d.error || '') && chiamateStripe.length === 1,
           'da una richiesta respinta non si rimborsa: 409, niente a Stripe', r.testo);

  console.log('\nI. Cancellare per sempre');
  const elimina = (tok, id) => richiesta('POST', '/api/app/rimborsi/elimina', { tok, corpo: { id } });
  r = await elimina(UNO, C1);
  verifica(r.st === 403 && (await righe('SELECT 1 FROM "PerformanceClaim" WHERE id = $1', [C1])).length === 1,
           'chi l\'ha aperta non la cancella: 403', r.testo);
  r = await elimina(DUE, C_R);
  verifica(r.st === 403, 'nemmeno un altro utente', r.testo);
  const primaDeiMovimenti = (await righe('SELECT COUNT(*)::int AS n FROM "LedgerEntry"'))[0].n;
  r = await elimina(AMM, C_R);
  verifica(r.st === 200 && r.d.eliminata === C_R
           && !(await righe('SELECT 1 FROM "PerformanceClaim" WHERE id = $1', [C_R])).length
           && !(await righe('SELECT 1 FROM "ClaimMessage" WHERE "claimId" = $1', [C_R])).length,
           'chi amministra la cancella, con tutta la conversazione', r.testo);
  verifica((await righe('SELECT status FROM "Purchase" WHERE id = $1', ['p-uno-rimb']))[0].status === 'refunded'
           && (await righe('SELECT COUNT(*)::int AS n FROM "LedgerEntry"'))[0].n === primaDeiMovimenti,
           'l\'acquisto resta rimborsato e i movimenti restano');
  r = await leggi(UNO, C_R);
  verifica(r.st === 404 && !(await elenco(UNO)).d.richieste.some((x) => x.id === C_R),
           'per chi l\'aveva aperta non c\'e\' piu\'', r.testo);
  r = await elimina(AMM, C_R);
  verifica(r.st === 404, 'una seconda volta: 404', r.testo);
  r = await elimina(AMM, C1);
  verifica(r.st === 200 && (await aperta(UNO, 'a-pagato')).d.id === null,
           'anche una richiesta aperta: l\'acquisto torna libero per una nuova', r.testo);
  r = await richiesta('POST', '/api/app/rimborsi/elimina', { corpo: { id: C2 } });
  verifica(r.st === 401, 'senza token: 401', r.testo);
} catch (e) {
  fallite.push('eccezione: ' + (e?.stack || e));
  console.log(e);
} finally {
  sito.kill('SIGTERM');
  stripe.chiudi();
  await db.end();
  await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME} WITH (FORCE)`).catch(() => {});
  await amm.end();
}

console.log('\n' + '='.repeat(70));
if (fallite.length) {
  console.log(`QUALCOSA NON VA (${ok} verifiche passate, ${fallite.length} fallite)`);
  for (const f of fallite) console.log('  - ' + f);
  if (process.env.PROVA_LOG) console.log(logSito.slice(-4000));
  process.exit(1);
}
console.log(`TUTTO A POSTO (${ok} verifiche)`);
