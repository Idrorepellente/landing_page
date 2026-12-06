/**
 * Prova delle email del sito: le fa partire tutte, con le rotte vere, verso
 * un server di posta finto (prove/postaFinta.mjs), e controlla che siano in
 * inglese, con importi e date scritti all'inglese.
 *
 *   PROVA_PG=postgres://utente@127.0.0.1:5432/postgres node prove/prova-email.mjs
 *
 * Serve un Postgres locale (NON quello del sito: la prova crea e cancella il
 * suo database) e la build del sito (npm run build). Le email:
 *   A. i codici di conferma e di recupero (api/app/verify);
 *   B. il codice d'accesso in due passaggi (api/app/login);
 *   C. cambio d'indirizzo e verifica in due passaggi (api/app/security);
 *   D. l'invito alla beta, in anteprima (api/dashboard/beta);
 *   E. la ricevuta d'acquisto (api/market/webhook, evento firmato);
 *   F. il rimborso senza richiesta, intero e parziale (api/market/refund, Stripe finto);
 *   G. il rimborso da una richiesta: una sola email, l'esito;
 *   H. gli altri esiti di una richiesta (api/market/claim-esito, per le app di prima);
 *   H2. la chiusura dal sito (api/app/rimborsi/chiudi): respinta o ritirata,
 *       l'email la manda il sito, senza il segreto della dashboard;
 *   I. nessuna email in italiano.
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { avviaPostaFinta } from './postaFinta.mjs';
import { avviaStripeFinto } from './stripeFinto.mjs';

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

const SEGRETO_APP = 'segreto-di-prova-abbastanza-lungo-1234';
const SEGRETO_DASH = 'segreto-dashboard-di-prova-5678';
const SEGRETO_WEBHOOK = 'whsec_prova_email_1234';
const ADMIN = 'admin@prova.it';
const PASSWORD = 'una-password-lunga-1';
const DB_NOME = 'prova_email';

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

/** Le parole e i segni che in un'email in inglese non ci devono essere. */
const ITALIANO = new RegExp('\\b(il|lo|gli|della|delle|degli|dello|del|dei|che|con|una|sono|hai|puoi|questa|'
  + 'questo|grazie|ciao|acquisto|rimborso|rimborsato|artefatto|riferimento|motivo|dicembre|novembre|gennaio|'
  + 'febbraio|giorni|giorno|lavorativo|lavorativi|consultabile|sezione|richiesta|accolta|scarica|accesso|'
  + 'verifica|passaggi|attivata|disattivata|anteprima|nella|pagina|pagamento|andato|buon|ricevuto|indirizzo|'
  + 'iscritto|ignorala|domande|rispondi|codice|scade|minuti|conferma|confermato|effettuato|ore|alle)\\b'
  + "|\\b(l|dell|nell|sull|dall|un|po)'|[àèéìòù]", 'i');
function parteItaliana(testo) {
  const m = String(testo || '').match(ITALIANO);
  return m ? m[0] : '';
}

// ------------------------------------------------------------- database
const amm = new Client({ connectionString: PG });
await amm.connect();
await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME}`);
await amm.query(`CREATE DATABASE ${DB_NOME} ENCODING 'UTF8' TEMPLATE template0`);
const u = new URL(PG); u.pathname = '/' + DB_NOME;
const db = new Pool({ connectionString: u.toString(), max: 3 });
db.on('error', () => {});
await db.query(fs.readFileSync(path.join(RADICE, 'prove', 'sql', 'utenti.sql'), 'utf8'));
const hash = bcrypt.hashSync(PASSWORD, 4);
await db.query(
  `INSERT INTO "User"(id, email, username, "passwordHash", "displayName", "twoFactorMode") VALUES
     ('u-admin', '${ADMIN}', 'admin', $1, 'Admin', 'email'),     -- l'admin agisce con il secondo fattore
     ('u-uno', 'uno@prova.it', 'uno', $1, 'Uno', 'none'),
     ('u-due', 'due@prova.it', 'due', $1, 'Due', 'none'),
     ('u-tre', 'tre@prova.it', 'tre', $1, 'Tre', 'email'),
     ('u-autore', 'autore@prova.it', 'autore', $1, 'Autore', 'none')`, [hash]);
await db.query(`
  CREATE TYPE claim_status AS ENUM ('open', 'reviewing', 'accepted', 'rejected', 'withdrawn', 'cancelled');
  CREATE TYPE license_status AS ENUM ('active', 'past_due', 'canceled', 'refunded', 'revoked');
  CREATE TABLE "Artifact" (id text PRIMARY KEY, "ownerId" text, name text NOT NULL,
                           kind text NOT NULL DEFAULT 'INDICATOR', delivery text NOT NULL DEFAULT 'local',
                           downloads integer NOT NULL DEFAULT 0, "declaredMetrics" jsonb);
  CREATE TABLE "ArtifactRelease" (id text PRIMARY KEY, "artifactId" text NOT NULL,
                                  "isCurrent" boolean NOT NULL DEFAULT true,
                                  "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "Purchase" (id text PRIMARY KEY, "artifactId" text NOT NULL, "buyerId" text NOT NULL,
                           "sellerId" text, "amountCents" integer NOT NULL DEFAULT 0,
                           currency text NOT NULL DEFAULT 'EUR', status text NOT NULL DEFAULT 'pending',
                           "paidAt" timestamptz, "providerRef" text, "feeCents" integer NOT NULL DEFAULT 0,
                           "netCents" integer NOT NULL DEFAULT 0, "refundedAt" timestamptz, "licenseId" text,
                           "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "License" (id text PRIMARY KEY, "artifactId" text NOT NULL, "userId" text NOT NULL,
                          status license_status NOT NULL DEFAULT 'active', "expiresAt" timestamptz,
                          "purchaseId" text, "releaseId" text, "updatedAt" timestamptz NOT NULL DEFAULT now(),
                          UNIQUE ("artifactId", "userId"));
  CREATE TABLE "LedgerEntry" (id bigserial PRIMARY KEY, "purchaseId" text, "userId" text, kind text,
                              "amountCents" integer, currency text, "providerRef" text, note text,
                              "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "WebhookEvent" (id text PRIMARY KEY, provider text NOT NULL, type text, payload jsonb,
                               "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "SellerAccount" ("userId" text PRIMARY KEY, "providerRef" text);
  CREATE TABLE "AuthCode" (id text PRIMARY KEY, "userId" text NOT NULL, scope text NOT NULL,
                           "codeHash" text NOT NULL, payload jsonb, attempts int NOT NULL DEFAULT 0,
                           "expiresAt" timestamptz NOT NULL, "usedAt" timestamptz,
                           "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "PerformanceClaim" (
    id text PRIMARY KEY, "artifactId" text NOT NULL REFERENCES "Artifact"(id) ON DELETE CASCADE,
    "purchaseId" text, "buyerId" text NOT NULL, status claim_status NOT NULL DEFAULT 'open',
    "declaredMetrics" jsonb, "observedMetrics" jsonb, deviation jsonb, "buyerNote" text,
    "sellerNote" text, "adminNote" text, "refundCents" integer NOT NULL DEFAULT 0,
    "createdAt" timestamptz NOT NULL DEFAULT now(), "resolvedAt" timestamptz,
    "artifactChecked" boolean, "integrityReport" jsonb, "verifyReport" jsonb, "closedBy" text);
  CREATE TABLE "ClaimMessage" (
    id bigserial PRIMARY KEY, "claimId" text NOT NULL REFERENCES "PerformanceClaim"(id) ON DELETE CASCADE,
    "userId" text, "isAdmin" boolean NOT NULL DEFAULT false, body text NOT NULL, attachment jsonb,
    "readByUser" boolean NOT NULL DEFAULT false, "readByAdmin" boolean NOT NULL DEFAULT false,
    "createdAt" timestamptz NOT NULL DEFAULT now());
  CREATE TABLE "RefundPolicy" (id serial PRIMARY KEY, "windowDays" integer NOT NULL DEFAULT 30,
                               "validFrom" timestamptz NOT NULL DEFAULT now());
  INSERT INTO "RefundPolicy" ("windowDays") VALUES (30);

  INSERT INTO "Artifact" (id, "ownerId", name) VALUES
    ('a-ricevuta', 'u-autore', 'Trend filter'), ('a-parziale', 'u-autore', 'Volatility band'),
    ('a-richiesta', 'u-autore', 'Breakout signal'), ('a-esiti', 'u-autore', 'Mean reversion'),
    ('a-chiusura', 'u-autore', 'Kalman filter'), ('a-ritiro', 'u-autore', 'Pairs spread');
  INSERT INTO "Purchase" (id, "artifactId", "buyerId", "sellerId", "amountCents", status, "paidAt",
                          "providerRef", "feeCents", "netCents") VALUES
    ('p-ricevuta', 'a-ricevuta', 'u-due', 'u-autore', 4900, 'pending', NULL, NULL, 490, 4410),
    ('p-parziale', 'a-parziale', 'u-due', 'u-autore', 123450, 'paid', now() - interval '1 day',
     'pi_parziale', 12345, 111105),
    ('p-richiesta', 'a-richiesta', 'u-uno', 'u-autore', 5900, 'paid', now() - interval '1 day',
     'pi_richiesta', 590, 5310),
    ('p-esiti', 'a-esiti', 'u-uno', 'u-autore', 1900, 'paid', now() - interval '1 day',
     'pi_esiti', 190, 1710),
    ('p-chiusura', 'a-chiusura', 'u-uno', 'u-autore', 2900, 'paid', now() - interval '1 day',
     'pi_chiusura', 290, 2610),
    ('p-ritiro', 'a-ritiro', 'u-uno', 'u-autore', 3900, 'paid', now() - interval '1 day',
     'pi_ritiro', 390, 3510);
`);

// ------------------------------------------------------------- sito
const posta = await avviaPostaFinta();
const stripe = await avviaStripeFinto();
const PORTA = await portaLibera();
const BASE = `http://127.0.0.1:${PORTA}`;
const env = {
  ...process.env, ...stripe.env,
  DATABASE_URL: u.toString(), PGSSLMODE: 'disable',
  APP_TOKEN_SECRET: SEGRETO_APP, DASHBOARD_API_SECRET: SEGRETO_DASH,
  ADMIN_EMAILS: ADMIN, NEXT_TELEMETRY_DISABLED: '1', STRIPE_WEBHOOK_SECRET: SEGRETO_WEBHOOK,
  SMTP_HOST: '127.0.0.1', SMTP_PORT: String(posta.porta),
  SMTP_USER: 'noreply@prova.it', SMTP_PASS: 'x', EMAIL_FROM: 'Lyra <noreply@prova.it>',
  BETA_CONTROLLO_DOMINIO: '0',
};
const nextBin = require.resolve('next/dist/bin/next', { paths: [RADICE] });
const sito = spawn(process.execPath, [nextBin, 'start', '-p', String(PORTA), '-H', '127.0.0.1'],
                   { cwd: RADICE, env, stdio: ['ignore', 'pipe', 'pipe'] });
let logSito = '';
sito.stdout.on('data', (d) => { logSito += d; });
sito.stderr.on('data', (d) => { logSito += d; });

async function richiesta(metodo, percorso, { tok, corpo, dash, intestazioni } = {}) {
  const h = { 'Content-Type': 'application/json', ...(intestazioni || {}) };
  if (tok) h.Authorization = 'Bearer ' + tok;
  if (dash) h['x-dashboard-secret'] = SEGRETO_DASH;
  const r = await fetch(BASE + percorso, {
    method: metodo, headers: h,
    body: corpo === undefined ? undefined : (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)),
  });
  let d = {};
  try { d = await r.json(); } catch { /* vuoto */ }
  return { st: r.status, d, testo: JSON.stringify(d) };
}
/** L'email arrivata a un indirizzo dopo un'azione: attende che il sito la spedisca. */
async function attendiEmail(a, prima, quante = 1) {
  for (let i = 0; i < 60 && posta.perChi(a).length < prima + quante; i++) {
    await new Promise((x) => setTimeout(x, 100));
  }
  return posta.perChi(a).slice(prima);
}
const conteggio = (a) => posta.perChi(a).length;
const codiceIn = (m) => ((m && m.testo.match(/\b(\d{6})\b/)) || [])[1] || '';
const UNO = token('u-uno', 'uno@prova.it');
const AMM = token('u-admin', ADMIN);

/** Un evento firmato come lo firma Stripe (intestazione `Stripe-Signature`). */
async function eventoStripe(type, oggetto) {
  const corpo = JSON.stringify({ id: 'evt_' + crypto.randomUUID(), type, data: { object: oggetto } });
  const t = Math.floor(Date.now() / 1000);
  const v1 = crypto.createHmac('sha256', SEGRETO_WEBHOOK).update(`${t}.${corpo}`).digest('hex');
  return richiesta('POST', '/api/market/webhook', { corpo, intestazioni: { 'stripe-signature': `t=${t},v1=${v1}` } });
}

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }

  console.log('\nA. Codici di conferma e di recupero');
  let n = conteggio('nuovo@prova.it');
  let r = await richiesta('POST', '/api/app/verify', { corpo: { action: 'request', purpose: 'register', email: 'nuovo@prova.it' } });
  let [m] = await attendiEmail('nuovo@prova.it', n);
  verifica(r.st === 200 && m && m.oggetto === 'Lyra · confirmation code' && /confirm your address: \d{6}/.test(m.testo),
           'il codice per confermare l\'indirizzo', r.testo + ' ' + (m && m.oggetto));
  n = conteggio('uno@prova.it');
  r = await richiesta('POST', '/api/app/verify', { corpo: { action: 'request', purpose: 'reset', email: 'uno@prova.it' } });
  [m] = await attendiEmail('uno@prova.it', n);
  verifica(r.st === 200 && m && m.oggetto === 'Lyra · password code' && /reset your password: \d{6}/.test(m.testo),
           'il codice per una password nuova', r.testo + ' ' + (m && m.oggetto));

  console.log('\nB. Accesso in due passaggi');
  n = conteggio('tre@prova.it');
  r = await richiesta('POST', '/api/app/login', { corpo: { email: 'tre@prova.it', password: PASSWORD } });
  [m] = await attendiEmail('tre@prova.it', n);
  verifica(r.st === 200 && r.d.need2fa && m && m.oggetto === 'Lyra sign-in code' && codiceIn(m),
           'il codice d\'accesso', r.testo + ' ' + (m && m.oggetto));

  console.log('\nC. Indirizzo e verifica in due passaggi');
  n = conteggio('uno.nuovo@prova.it');
  r = await richiesta('POST', '/api/app/security', { tok: UNO,
    corpo: { action: 'email_start', newEmail: 'uno.nuovo@prova.it', currentPassword: PASSWORD } });
  [m] = await attendiEmail('uno.nuovo@prova.it', n);
  verifica(r.st === 200 && m && m.oggetto === 'Confirm your new address' && codiceIn(m),
           'il codice al nuovo indirizzo', r.testo + ' ' + (m && m.oggetto));
  n = conteggio('uno@prova.it');
  r = await richiesta('POST', '/api/app/security', { tok: UNO, corpo: { action: 'email_confirm', code: codiceIn(m) } });
  [m] = await attendiEmail('uno@prova.it', n);
  verifica(r.st === 200 && m && m.oggetto === 'Your Lyra address has changed' && m.testo.includes('uno.nuovo@prova.it'),
           'l\'avviso al vecchio indirizzo', r.testo + ' ' + (m && m.oggetto));
  n = conteggio('uno.nuovo@prova.it');
  r = await richiesta('POST', '/api/app/security', { tok: UNO, corpo: { action: '2fa_setup', mode: 'email' } });
  [m] = await attendiEmail('uno.nuovo@prova.it', n);
  verifica(r.st === 200 && m && m.oggetto === 'Lyra verification code' && codiceIn(m), 'il codice per attivarla',
           r.testo + ' ' + (m && m.oggetto));
  n = conteggio('uno.nuovo@prova.it');
  r = await richiesta('POST', '/api/app/security', { tok: UNO, corpo: { action: '2fa_enable', mode: 'email', code: codiceIn(m), currentPassword: PASSWORD } });
  [m] = await attendiEmail('uno.nuovo@prova.it', n);
  verifica(r.st === 200 && m && m.oggetto === 'Two-step verification turned on', 'attivata: l\'avviso in inglese',
           r.testo + ' ' + (m && m.oggetto));
  n = conteggio('uno.nuovo@prova.it');
  r = await richiesta('POST', '/api/app/security', { tok: UNO, corpo: { action: '2fa_disable', currentPassword: PASSWORD } });
  [m] = await attendiEmail('uno.nuovo@prova.it', n);
  verifica(r.st === 200 && m && m.oggetto === 'Two-step verification turned off', 'disattivata: l\'avviso in inglese',
           r.testo + ' ' + (m && m.oggetto));
  await db.query(`UPDATE "User" SET email = 'uno@prova.it' WHERE id = 'u-uno'`);

  console.log('\nD. L\'invito alla beta');
  await richiesta('POST', '/api/dashboard/beta', { dash: true,
    corpo: { azione: 'impostazioni', link: 'https://download.prova.it/Lyra-Setup.exe', richiedente: ADMIN } });
  n = conteggio(ADMIN);
  r = await richiesta('POST', '/api/dashboard/beta', { dash: true, corpo: { azione: 'anteprima', richiedente: ADMIN } });
  [m] = await attendiEmail(ADMIN, n);
  verifica(r.st === 200 && m && m.oggetto === '[Preview] Your access to the Lyra beta'
           && m.testo.includes('Download Lyra') && /Password:\s*\S+/.test(m.testo)
           && m.testo.includes('https://download.prova.it/Lyra-Setup.exe'),
           'l\'anteprima: oggetto, pulsante, credenziali e link in inglese', r.testo + ' ' + (m && m.oggetto));

  console.log('\nE. La ricevuta d\'acquisto');
  n = conteggio('due@prova.it');
  r = await eventoStripe('checkout.session.completed', { id: 'cs_ricevuta', mode: 'payment', payment_status: 'paid',
    client_reference_id: 'p-ricevuta', payment_intent: 'pi_ricevuta', metadata: { purchaseId: 'p-ricevuta' } });
  [m] = await attendiEmail('due@prova.it', n);
  verifica(r.st === 200 && m && m.oggetto === 'Purchase confirmed — Trend filter' && m.testo.includes('€49.00')
           && /\d{1,2} [A-Z][a-z]+ 20\d\d at \d{2}:\d{2} UTC/.test(m.testo) && m.testo.includes('p-ricevuta')
           && m.testo.includes('Marketplace page'),
           'la ricevuta: importo, data in inglese con UTC, riferimento', r.testo + ' ' + (m && m.oggetto));

  console.log('\nF. Il rimborso da Admin › Payments');
  n = conteggio('due@prova.it');
  r = await richiesta('POST', '/api/market/refund', { tok: AMM, corpo: { purchaseId: 'p-ricevuta', reason: 'Duplicate purchase.' } });
  let arrivate = await attendiEmail('due@prova.it', n);
  verifica(r.st === 200 && arrivate.length === 1 && arrivate[0].oggetto === 'Refund issued — Trend filter'
           && arrivate[0].testo.includes('We have refunded €49.00 for your purchase of "Trend filter".')
           && arrivate[0].testo.includes('Reason: Duplicate purchase.'),
           'intero: una email, con l\'importo e il motivo', r.testo + ' ' + arrivate.map((x) => x.oggetto).join(' | '));
  n = conteggio('due@prova.it');
  r = await richiesta('POST', '/api/market/refund', { tok: AMM, corpo: { purchaseId: 'p-parziale', amountCents: 23450 } });
  arrivate = await attendiEmail('due@prova.it', n);
  verifica(r.st === 200 && arrivate.length === 1
           && arrivate[0].testo.includes('We have refunded €234.50 of the €1,234.50 you paid for "Volatility band".'),
           'parziale: quanto su quanto, con le migliaia', r.testo + ' ' + (arrivate[0] && arrivate[0].testo.slice(0, 160)));

  console.log('\nG. Il rimborso da una richiesta');
  r = await richiesta('POST', '/api/app/rimborsi', { tok: UNO, corpo: { artifactId: 'a-richiesta',
    testo: 'The breakout signal never fires on the instruments it lists.' } });
  const C = r.d.id;
  verifica(r.st === 200 && C, 'la richiesta', r.testo);
  n = conteggio('uno@prova.it');
  r = await richiesta('POST', '/api/market/refund', { tok: AMM, corpo: { claimId: C, reason: 'The signal does not fire.' } });
  await new Promise((x) => setTimeout(x, 1500));
  arrivate = posta.perChi('uno@prova.it').slice(n);
  verifica(r.st === 200 && arrivate.length === 1, 'una sola email per il rimborso', arrivate.map((x) => x.oggetto).join(' | '));
  m = arrivate[0];
  verifica(m && m.oggetto === 'Refund approved — Breakout signal' && m.testo.includes('Your refund request was accepted')
           && m.testo.includes('€59.00') && m.testo.includes('Reason: The signal does not fire.')
           && m.testo.includes('Community › Messages') && m.testo.includes(C) && !/Refund section|sezione/i.test(m.testo),
           'l\'esito: accettata, importo, motivo, rimanda a Messages', m && m.testo.slice(0, 300));

  console.log('\nH. Gli altri esiti di una richiesta');
  r = await richiesta('POST', '/api/app/rimborsi', { tok: UNO, corpo: { artifactId: 'a-esiti',
    testo: 'The mean reversion entries are late compared to the declared ones.' } });
  const E = r.d.id;
  const attesi = { respinto: 'Refund request declined — Mean reversion', ritirato: 'Refund request withdrawn — Mean reversion',
                   chiuso: 'Refund request closed — Mean reversion' };
  for (const [esito, oggetto] of Object.entries(attesi)) {
    n = conteggio('uno@prova.it');
    r = await richiesta('POST', '/api/market/claim-esito', { dash: true,
      corpo: { claimId: E, esito, motivo: esito === 'respinto' ? 'The results match on our data.' : '' } });
    [m] = await attendiEmail('uno@prova.it', n);
    verifica(r.st === 200 && r.d.inviata && m && m.oggetto === oggetto && m.testo.includes('Community › Messages'),
             `${esito}: «${oggetto}»`, r.testo + ' ' + (m && m.oggetto));
  }
  const respinta = posta.perChi('uno@prova.it').find((x) => x.oggetto.startsWith('Refund request declined'));
  verifica(respinta && respinta.testo.includes('Reason: The results match on our data.')
           && respinta.testo.includes('the artifact remains yours'), 'respinta: con il motivo, l\'acquisto resta',
           respinta && respinta.testo.slice(0, 300));

  console.log('\nH2. La chiusura dal sito: l\'email la manda il sito');
  r = await richiesta('POST', '/api/app/rimborsi', { tok: UNO, corpo: { artifactId: 'a-chiusura',
    testo: 'The Kalman filter lags the price by several bars on every instrument.' } });
  const K = r.d.id;
  n = conteggio('uno@prova.it');
  r = await richiesta('POST', '/api/app/rimborsi/chiudi', { tok: AMM, corpo: { id: K, nota: 'The lag is the declared one.' } });
  [m] = await attendiEmail('uno@prova.it', n);
  verifica(r.st === 200 && r.d.status === 'rejected' && r.d.avvisato === true && m
           && m.oggetto === 'Refund request declined — Kalman filter' && m.testo.includes('Reason: The lag is the declared one.'),
           'respinta dal team: l\'email parte dal sito', r.testo + ' ' + (m && m.oggetto));
  r = await richiesta('POST', '/api/app/rimborsi', { tok: UNO, corpo: { artifactId: 'a-ritiro',
    testo: 'The spread never reverts to the mean on my data over the last month.' } });
  const W = r.d.id;
  n = conteggio('uno@prova.it');
  r = await richiesta('POST', '/api/app/rimborsi/chiudi', { tok: UNO, corpo: { id: W } });
  [m] = await attendiEmail('uno@prova.it', n);
  verifica(r.st === 200 && r.d.status === 'withdrawn' && r.d.avvisato === true && m
           && m.oggetto === 'Refund request withdrawn — Pairs spread',
           'ritirata da chi l\'aveva aperta: anche', r.testo + ' ' + (m && m.oggetto));

  console.log('\nI. Nessuna email in italiano');
  const tutte = posta.messaggi;
  const italiane = tutte.map((x) => [x.oggetto, parteItaliana(x.oggetto + '\n' + x.testo)]).filter((x) => x[1]);
  verifica(tutte.length === 18 && !italiane.length, `${tutte.length} email, nessuna con parole italiane`,
           italiane.map((x) => `«${x[0]}»: ${x[1]}`).join(' | '));
  const vecchiFormati = tutte.filter((x) => /\d,\d{2}(?!\d)\s*(€|EUR)|€\s*\d+,\d{2}(?!\d)/.test(x.testo));
  verifica(!vecchiFormati.length, 'importi scritti all\'inglese (€2.00, non 2,00 €)',
           vecchiFormati.map((x) => x.oggetto).join(' | '));
  verifica(tutte.every((x) => !/[àèéìòù]/i.test(x.oggetto)), 'oggetti senza lettere accentate');
} catch (e) {
  fallite.push('eccezione: ' + (e?.stack || e));
  console.log(e);
} finally {
  sito.kill('SIGTERM');
  posta.chiudi();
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
