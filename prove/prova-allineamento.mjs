/**
 * prove/prova-allineamento.mjs — la rilettura dell'abbonamento da Stripe
 * (lib/allineaAbbonamento.ts), passando dalle rotte vere: quella che l'app
 * interroga (api/app/abbonamento), il portale e il webhook.
 *
 *     npm run build                    (una volta, dopo ogni modifica)
 *     PROVA_PG=postgres://utente:password@localhost:5432/postgres node prove/prova-allineamento.mjs
 *
 * Crea un database di prova su quel server Postgres (NON indicare quello del
 * sito), avvia `next start` con uno Stripe finto (prove/stripeFinto.mjs) che
 * risponde con gli abbonamenti che la prova tiene in una mappa, e controlla:
 *
 *   A. il caso di partenza: una disdetta dal portale elaborata dal codice di
 *      prima (nel database l'abbonamento non risulta disdetto) e l'evento già
 *      visto, che rimandato si scarta; alla prima domanda dell'app il sito
 *      rilegge da Stripe e la disdetta c'è, con la data giusta;
 *   B. il turno: subito dopo non si rilegge; passata un'ora sì;
 *   C. il portale: aperto, per 15 minuti si rilegge ogni 15 secondi (non più
 *      spesso); finita la finestra si torna a una volta all'ora;
 *   D. molte domande insieme: una sola lettura da Stripe;
 *   E. chi non si rilegge: un'attivazione a mano (anche con un vecchio
 *      abbonamento su Stripe), un abbonamento chiuso, chi non ne ha;
 *   F. Stripe che non trova l'abbonamento, o che tarda: l'app riceve lo stato
 *      del database in pochi secondi, e al turno dopo si riprova;
 *   G. il webhook scrive come prima (la traduzione è la stessa).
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
const SEGRETO_WEBHOOK = 'whsec_prova_allineamento_1234';
const DB_NOME = 'prova_allineamento';
const GIORNO = 86400;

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
const adesso = () => Math.floor(Date.now() / 1000);
const vicino = (iso, sec) => !!iso && Math.abs(new Date(iso).getTime() / 1000 - sec) < 2;

/** Un token come lo firma il sito (lib/appToken.ts, createToken). */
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
const sql = (nome) => fs.readFileSync(path.join(RADICE, 'prove', 'sql', nome), 'utf8');
await db.query(sql('utenti.sql'));
await db.query(sql('vecchio.sql'));
await db.query(
  `CREATE TABLE IF NOT EXISTS "WebhookEvent" (
     id TEXT PRIMARY KEY, provider TEXT NOT NULL, type TEXT, payload JSONB,
     "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
const UTENTI = {
  caso: 'u-caso', folla: 'u-folla', mano: 'u-mano', chiuso: 'u-chiuso', libero: 'u-libero',
  assente: 'u-assente', lento: 'u-lento', evento: 'u-evento',
};
for (const id of Object.values(UTENTI)) {
  await db.query(`INSERT INTO "User"(id, email, username, "passwordHash") VALUES ($1, $2, $1, 'x')`,
                 [id, id + '@prova.it']);
}
const TOK = Object.fromEntries(Object.entries(UTENTI).map(([k, id]) => [k, token(id, id + '@prova.it')]));

// ------------------------------------------------------------- Stripe finto
/** Gli abbonamenti come li ha Stripe ADESSO: la prova li cambia quando serve. */
const SU_STRIPE = new Map();
const stripe = await avviaStripeFinto(({ metodo, percorso }) => {
  const m = percorso.match(/^\/v1\/subscriptions\/([^/?]+)$/);
  if (metodo === 'GET' && m) {
    const id = decodeURIComponent(m[1]);
    const s = SU_STRIPE.get(id);
    if (!s) {
      return { stato: 404, json: { error: { type: 'invalid_request_error', code: 'resource_missing',
                                             message: `No such subscription: '${id}'` } } };
    }
    return { json: s, ritardoMs: id === 'sub_u-lento' ? 6000 : 0 };
  }
  if (metodo === 'POST' && percorso === '/v1/billing_portal/sessions') {
    return { json: { id: 'bps_finto', url: 'https://billing.stripe.com/p/session/finta' } };
  }
  return undefined;
});
const letture = (uid) => stripe.chiamate.filter(
  (c) => c.metodo === 'GET' && c.percorso === `/v1/subscriptions/sub_${uid}`).length;

/** Un abbonamento come lo descrive Stripe con le API del sito («dahlia»). */
function abbonamento(uid, { stato = 'trialing', fine, prova = null, cancelAt = null, flag = false } = {}) {
  return {
    id: 'sub_' + uid, object: 'subscription', customer: 'cus_' + uid, status: stato,
    metadata: { uid, tier: '1', code: 'pro', periodo: 'monthly' },
    items: { data: [{ id: 'si_' + uid, current_period_end: fine,
                      price: { product: 'prod_pro', recurring: { interval: 'month' } } }] },
    trial_end: prova, cancel_at_period_end: flag, cancel_at: cancelAt,
  };
}
/** Lo stato nel database come l'avrebbe lasciato il webhook di prima. */
async function nelDatabase(uid, { stato = 'subscribed', tier = 1, fino, disdetta = null, prova = null,
                                  sub = 'sub_' + uid } = {}) {
  await db.query(
    `UPDATE "User" SET "subscriptionStatus" = $2::subscription_status, "subscriptionTier" = $3,
            "subscriptionUntil" = $4, "subscriptionPeriod" = 'monthly', "subscriptionCancelAt" = $5,
            "stripeSubscriptionId" = $6, "stripeCustomerId" = $7, "subscriptionTrialEnd" = $8,
            "subscriptionCheckedAt" = NULL, "subscriptionWatchUntil" = NULL
      WHERE id = $1`,
    [uid, stato, tier, fino ? new Date(fino * 1000) : null,
     disdetta ? new Date(disdetta * 1000) : null, sub, 'cus_' + uid,
     prova ? new Date(prova * 1000) : null]);
}
const colonne = async (uid) => (await db.query(
  `SELECT "subscriptionCheckedAt" AS controllato, "subscriptionWatchUntil" AS finestra,
          "subscriptionCancelAt" AS disdetta, "subscriptionStatus"::text AS stato, "subscriptionTier" AS tier
     FROM "User" WHERE id = $1`, [uid])).rows[0];
/** Il tempo che passa, spostando indietro l'ultima rilettura. */
const indietro = (uid, intervallo) => db.query(
  `UPDATE "User" SET "subscriptionCheckedAt" = NOW() - $2::interval WHERE id = $1`, [uid, intervallo]);

// ------------------------------------------------------------- sito
const PORTA = await portaLibera();
const BASE = `http://127.0.0.1:${PORTA}`;
const env = {
  ...process.env, ...stripe.env,
  DATABASE_URL: u.toString(), PGSSLMODE: 'disable',
  APP_TOKEN_SECRET: SEGRETO_APP, DASHBOARD_API_SECRET: SEGRETO_DASH,
  NEXT_TELEMETRY_DISABLED: '1', STRIPE_WEBHOOK_SECRET: SEGRETO_WEBHOOK,
};
const nextBin = require.resolve('next/dist/bin/next', { paths: [RADICE] });
const sito = spawn(process.execPath, [nextBin, 'start', '-p', String(PORTA), '-H', '127.0.0.1'],
                   { cwd: RADICE, env, stdio: ['ignore', 'pipe', 'pipe'] });
let logSito = '';
sito.stdout.on('data', (d) => { logSito += d; });
sito.stderr.on('data', (d) => { logSito += d; });

async function richiesta(metodo, percorso, { tok, corpo, intestazioni } = {}) {
  const r = await fetch(BASE + percorso, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}),
               ...(intestazioni || {}) },
    body: corpo === undefined ? undefined : (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)),
  });
  let d = {};
  try { d = await r.json(); } catch { /* vuoto */ }
  return { st: r.status, d };
}
/** Quello che l'app chiede: lo stato dell'abbonamento. */
const stato = async (tok) => (await richiesta('GET', '/api/app/abbonamento', { tok })).d;
async function evento(type, oggetto, { id } = {}) {
  const corpo = JSON.stringify({ id, type, data: { object: oggetto } });
  const t = adesso();
  const v1 = crypto.createHmac('sha256', SEGRETO_WEBHOOK).update(`${t}.${corpo}`).digest('hex');
  return richiesta('POST', '/api/market/webhook',
                   { corpo, intestazioni: { 'stripe-signature': `t=${t},v1=${v1}` } });
}

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }
  // la prima domanda allinea lo schema (le colonne della rilettura comprese)
  const prima = await stato(TOK.libero);
  verifica(prima.ok === true, 'il sito risponde all\'app', JSON.stringify(prima).slice(0, 160));
  const col = (await db.query(
    `SELECT column_name FROM information_schema.columns WHERE table_name = 'User'`)).rows
    .map((x) => x.column_name);
  verifica(col.includes('subscriptionCheckedAt') && col.includes('subscriptionWatchUntil'),
           'le due colonne della rilettura le crea il sito da solo');

  // ── A ───────────────────────────────────────────────────────────────
  console.log('\nA. La disdetta dal portale che il codice di prima non vedeva');
  const idC = UTENTI.caso;
  const fineProva = adesso() + 61 * GIORNO;
  await nelDatabase(idC, { fino: fineProva, prova: fineProva });
  // l'evento della disdetta, elaborato allora e quindi già nel registro
  const disdetta = abbonamento(idC, { fine: fineProva, prova: fineProva, cancelAt: fineProva });
  await db.query(`INSERT INTO "WebhookEvent"(id, provider, type) VALUES ('evt_disdetta', 'stripe',
                  'customer.subscription.updated')`);
  SU_STRIPE.set('sub_' + idC, disdetta);
  let { st, d } = await evento('customer.subscription.updated', disdetta, { id: 'evt_disdetta' });
  let c = await colonne(idC);
  verifica(st === 200 && d.duplicato === true && c.disdetta === null,
           'rimandato da Stripe, l\'evento si scarta come già visto: la disdetta resta non vista',
           `${st} ${JSON.stringify(d)} ${c.disdetta}`);
  d = await stato(TOK.caso);
  verifica(vicino(d.disdettaDal, fineProva) && d.abbonamentoAttivo === true && vicino(d.provaFino, fineProva),
           'alla prima domanda dell\'app il sito rilegge da Stripe: disdetta il giorno giusto, ancora attivo fino ad allora',
           JSON.stringify({ disdettaDal: d.disdettaDal, attivo: d.abbonamentoAttivo, provaFino: d.provaFino }));
  verifica(letture(idC) === 1, 'una sola lettura da Stripe', String(letture(idC)));
  c = await colonne(idC);
  verifica(c.controllato && Date.now() - new Date(c.controllato).getTime() < 10_000,
           'la rilettura è segnata', String(c.controllato));

  // ── B ───────────────────────────────────────────────────────────────
  console.log('\nB. Il turno: non a ogni domanda, una volta all\'ora');
  // su Stripe la persona riprende l'abbonamento, ma l'evento non arriva
  SU_STRIPE.set('sub_' + idC, abbonamento(idC, { fine: fineProva, prova: fineProva }));
  d = await stato(TOK.caso);
  verifica(letture(idC) === 1 && !!d.disdettaDal,
           'subito dopo non si rilegge (lo stato è quello del database)', `${letture(idC)} ${d.disdettaDal}`);
  await indietro(idC, '59 minutes');
  d = await stato(TOK.caso);
  verifica(letture(idC) === 1, 'dopo 59 minuti ancora no', String(letture(idC)));
  await indietro(idC, '61 minutes');
  d = await stato(TOK.caso);
  verifica(letture(idC) === 2 && d.disdettaDal === null && d.abbonamentoAttivo === true,
           'passata l\'ora si rilegge: la ripresa c\'è anche senza evento', `${letture(idC)} ${d.disdettaDal}`);

  // ── C ───────────────────────────────────────────────────────────────
  console.log('\nC. Il portale: per 15 minuti si rilegge ogni 15 secondi');
  ({ st, d } = await richiesta('POST', '/api/app/abbonamento/portale', { tok: TOK.caso, corpo: {} }));
  c = await colonne(idC);
  const minuti = c.finestra ? (new Date(c.finestra).getTime() - Date.now()) / 60000 : 0;
  verifica(st === 200 && /^https:\/\/billing\.stripe\.com\//.test(d.url || '') && minuti > 14 && minuti <= 15.1,
           'il portale si apre e la finestra dura 15 minuti', `${st} ${d.url} ${minuti.toFixed(2)}`);
  d = await stato(TOK.caso);
  verifica(letture(idC) === 2, 'appena riletto (meno di 15 secondi fa): non si rilegge', String(letture(idC)));
  // nel portale la persona disdice di nuovo; passano 16 secondi
  SU_STRIPE.set('sub_' + idC, abbonamento(idC, { fine: fineProva, prova: fineProva, cancelAt: fineProva }));
  await indietro(idC, '16 seconds');
  d = await stato(TOK.caso);
  verifica(letture(idC) === 3 && vicino(d.disdettaDal, fineProva),
           'dopo 16 secondi si rilegge: la disdetta appena fatta c\'è', `${letture(idC)} ${d.disdettaDal}`);
  d = await stato(TOK.caso);
  await indietro(idC, '10 seconds');
  d = await stato(TOK.caso);
  verifica(letture(idC) === 3, 'non più spesso di ogni 15 secondi', String(letture(idC)));
  await db.query(`UPDATE "User" SET "subscriptionWatchUntil" = NOW() - interval '1 second' WHERE id = $1`, [idC]);
  await indietro(idC, '16 seconds');
  d = await stato(TOK.caso);
  verifica(letture(idC) === 3, 'finita la finestra si torna a una volta all\'ora', String(letture(idC)));

  // ── D ───────────────────────────────────────────────────────────────
  console.log('\nD. Molte domande insieme');
  const idF = UTENTI.folla;
  const fineF = adesso() + 20 * GIORNO;
  await nelDatabase(idF, { stato: 'subscribed', fino: fineF });
  SU_STRIPE.set('sub_' + idF, abbonamento(idF, { stato: 'active', fine: fineF, cancelAt: fineF }));
  const tutte = await Promise.all(Array.from({ length: 6 }, () => stato(TOK.folla)));
  verifica(tutte.every((x) => x.ok === true) && letture(idF) === 1,
           'sei domande nello stesso momento: tutte risposte, una sola lettura da Stripe',
           `${tutte.map((x) => x.ok).join(',')} letture=${letture(idF)}`);
  d = await stato(TOK.folla);
  verifica(vicino(d.disdettaDal, fineF), 'e la disdetta è scritta', String(d.disdettaDal));

  // ── E ───────────────────────────────────────────────────────────────
  console.log('\nE. Chi non si rilegge');
  const idM = UTENTI.mano;
  // attivato a mano (senza scadenza) dopo un vecchio abbonamento ormai chiuso
  await nelDatabase(idM, { stato: 'subscribed', tier: 2, fino: null });
  SU_STRIPE.set('sub_' + idM, abbonamento(idM, { stato: 'canceled', fine: adesso() - 5 * GIORNO }));
  d = await stato(TOK.mano);
  c = await colonne(idM);
  verifica(letture(idM) === 0 && c.stato === 'subscribed' && c.tier === 2 && d.abbonamentoAttivo === true,
           'un\'attivazione a mano non si tocca, anche con un vecchio abbonamento chiuso su Stripe',
           `${letture(idM)} ${c.stato} ${c.tier}`);
  const idX = UTENTI.chiuso;
  await nelDatabase(idX, { stato: 'cancelled', tier: 0, fino: adesso() - 3 * GIORNO });
  SU_STRIPE.set('sub_' + idX, abbonamento(idX, { stato: 'canceled', fine: adesso() - 3 * GIORNO }));
  await stato(TOK.chiuso);
  verifica(letture(idX) === 0, 'un abbonamento chiuso non si rilegge (su Stripe non si riapre)', String(letture(idX)));
  await stato(TOK.libero);
  verifica(stripe.chiamate.filter((x) => /u-libero/.test(x.percorso)).length === 0,
           'chi non ha un abbonamento su Stripe: nessuna chiamata');

  // ── F ───────────────────────────────────────────────────────────────
  console.log('\nF. Stripe che non trova l\'abbonamento, o che tarda');
  const idA = UTENTI.assente;
  const fineA = adesso() + 10 * GIORNO;
  await nelDatabase(idA, { stato: 'subscribed', fino: fineA });
  ({ st, d } = await richiesta('GET', '/api/app/abbonamento', { tok: TOK.assente }));
  c = await colonne(idA);
  verifica(st === 200 && d.abbonamentoAttivo === true && letture(idA) === 1 && c.stato === 'subscribed',
           'abbonamento che Stripe non trova (404): l\'app riceve lo stato del database, che resta com\'era',
           `${st} ${d.abbonamentoAttivo} ${letture(idA)} ${c.stato}`);
  await stato(TOK.assente);
  verifica(letture(idA) === 1, 'e non si riprova a ogni domanda, ma al turno dopo', String(letture(idA)));

  const idL = UTENTI.lento;
  const fineL = adesso() + 10 * GIORNO;
  await nelDatabase(idL, { stato: 'subscribed', fino: fineL });
  SU_STRIPE.set('sub_' + idL, abbonamento(idL, { stato: 'active', fine: fineL, cancelAt: fineL }));
  const t0 = Date.now();
  ({ st, d } = await richiesta('GET', '/api/app/abbonamento', { tok: TOK.lento }));
  const ms = Date.now() - t0;
  verifica(st === 200 && d.abbonamentoAttivo === true && d.disdettaDal === null && ms < 6000 && ms >= 3500,
           'Stripe che tarda 6 secondi: dopo 4 l\'app riceve lo stato del database', `${st} ${ms} ms ${d.disdettaDal}`);
  ({ st, d } = await richiesta('GET', '/api/app/abbonamento', { tok: TOK.lento }));
  verifica(st === 200 && letture(idL) === 1, 'e la domanda dopo non aspetta di nuovo Stripe', `${letture(idL)}`);

  // ── G ───────────────────────────────────────────────────────────────
  console.log('\nG. Il webhook scrive come prima');
  const idE = UTENTI.evento;
  const fineE = adesso() + 30 * GIORNO;
  ({ st } = await evento('customer.subscription.created',
                         abbonamento(idE, { stato: 'active', fine: fineE }), { id: 'evt_g_1' }));
  c = await colonne(idE);
  verifica(st === 200 && c.stato === 'subscribed' && c.tier === 1 && c.disdetta === null,
           'attivazione dall\'evento: Pro, attivo', JSON.stringify(c));
  ({ st } = await evento('customer.subscription.updated',
                         abbonamento(idE, { stato: 'active', fine: fineE, cancelAt: fineE }), { id: 'evt_g_2' }));
  c = await colonne(idE);
  verifica(st === 200 && vicino(c.disdetta, fineE), 'disdetta dal portale (solo `cancel_at`) dall\'evento',
           String(c.disdetta));
  ({ st } = await evento('customer.subscription.deleted',
                         abbonamento(idE, { stato: 'canceled', fine: fineE, cancelAt: fineE }), { id: 'evt_g_3' }));
  c = await colonne(idE);
  verifica(st === 200 && c.stato === 'cancelled' && c.tier === 0 && c.disdetta === null,
           'chiuso: nessuna disdetta in attesa, livello zero', JSON.stringify(c));
} catch (e) {
  verifica(false, 'eccezione', String(e?.stack || e));
} finally {
  sito.kill('SIGTERM');
  stripe.chiudi();
  await db.end();
  await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME} WITH (FORCE)`).catch(() => {});
  await amm.end();
}

console.log(`\n${ok} OK, ${fallite.length} FAIL`);
if (fallite.length) {
  console.log('\nFALLITE:\n  - ' + fallite.join('\n  - '));
  const righe = logSito.split('\n').filter((r) => /error|errore|\[abbonamento\]|\[webhook\]/i.test(r)).slice(-30);
  if (righe.length) console.log('\nDal sito:\n' + righe.join('\n'));
  process.exit(1);
}
