/**
 * prove/prova-abbonamenti.mjs — gli abbonamenti: il lucchetto del marketplace
 * davanti al checkout, e la vita di un abbonamento mensile e annuale come la
 * scrivono gli eventi di Stripe (api/market/webhook) e come la legge l'app
 * (api/app/abbonamento), scadenza compresa.
 *
 *     npm run build                    (una volta, dopo ogni modifica)
 *     PROVA_PG=postgres://utente:password@localhost:5432/postgres node prove/prova-abbonamenti.mjs
 *
 * Crea un database di prova su quel server Postgres (NON indicare quello del
 * sito) con lo schema di prima del catalogo (prove/sql/utenti.sql e
 * vecchio.sql: il sito lo allinea da solo), avvia `next start` su una porta
 * libera senza chiave di Stripe (nessuna chiamata esce) e con un segreto dei
 * webhook di prova, con cui la prova firma gli eventi come li firma Stripe.
 *
 *   A. marketplace chiuso: il checkout di un abbonamento si rifiuta (403
 *      «locked»), tranne all'amministratore; l'app lo sa (`bloccato`);
 *   B. marketplace aperto dal pannello: il checkout passa il lucchetto e si
 *      ferma solo dove serve Stripe (503 senza chiave); i piani ci sono;
 *   C. un abbonamento MENSILE: attivato, rinnovato da una fattura pagata (la
 *      scadenza si sposta, l'incasso si registra una volta sola anche se
 *      Stripe ritenta), scaduto senza rinnovo (livello zero);
 *   D. un abbonamento ANNUALE: attivato, rinnovato, la scadenza a un anno;
 *   E. la disdetta a fine periodo: resta attivo fino alla scadenza, poi
 *      l'evento della chiusura lo toglie; anche quella del portale con le API
 *      di oggi (solo `cancel_at`, il flag resta falso), durante la prova, e
 *      il suo ritiro;
 *   F. un pagamento rifiutato (past_due) toglie il livello, il pagamento
 *      riuscito lo rende;
 *   G. la prova: attiva senza addebito, una per account;
 *   H. un evento con la firma sbagliata non tocca nulla.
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
const SEGRETO_WEBHOOK = 'whsec_prova_abbonamenti_1234';
const ADMIN = 'admin@prova.it';
const DB_NOME = 'prova_abbonamenti';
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
// il registro degli eventi già visti (lo crea lo schema del marketplace)
await db.query(
  `CREATE TABLE IF NOT EXISTS "WebhookEvent" (
     id TEXT PRIMARY KEY, provider TEXT NOT NULL, type TEXT, payload JSONB,
     "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
const UTENTI = {
  admin: ['u-admin', ADMIN], mese: ['u-mese', 'mese@prova.it'], anno: ['u-anno', 'anno@prova.it'],
  disdetta: ['u-disd', 'disdetta@prova.it'], moroso: ['u-moroso', 'moroso@prova.it'],
  prova: ['u-prova', 'prova@prova.it'], libero: ['u-libero', 'libero@prova.it'],
  portale: ['u-portale', 'portale@prova.it'],
};
for (const [id, email] of Object.values(UTENTI)) {
  await db.query(`INSERT INTO "User"(id, email, username, "passwordHash") VALUES ($1, $2, $1, 'x')`,
                 [id, email]);
}
// i poteri da amministratore valgono con la verifica in due passaggi accesa
// (src/lib/amministratori.ts)
await db.query(`UPDATE "User" SET "twoFactorMode" = 'email' WHERE email = $1`, [ADMIN]);
const TOK = Object.fromEntries(Object.entries(UTENTI).map(([k, [id, email]]) => [k, token(id, email)]));

// ------------------------------------------------------------- sito
const PORTA = await portaLibera();
const BASE = `http://127.0.0.1:${PORTA}`;
const env = {
  ...process.env,
  DATABASE_URL: u.toString(), PGSSLMODE: 'disable',
  APP_TOKEN_SECRET: SEGRETO_APP, DASHBOARD_API_SECRET: SEGRETO_DASH,
  ADMIN_EMAILS: ADMIN, NEXT_TELEMETRY_DISABLED: '1',
  STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: SEGRETO_WEBHOOK,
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
const checkout = (tok, tier, periodo) =>
  richiesta('POST', '/api/app/abbonamento/checkout', { tok, corpo: { tier, periodo } });
const stato = async (tok) => (await richiesta('GET', '/api/app/abbonamento', { tok })).d;

/** Un evento firmato come lo firma Stripe (intestazione `Stripe-Signature`). */
let nEventi = 0;
async function evento(type, oggetto, { id, segreto = SEGRETO_WEBHOOK } = {}) {
  const corpo = JSON.stringify({ id: id || `evt_prova_${++nEventi}`, type, data: { object: oggetto } });
  const t = adesso();
  const v1 = crypto.createHmac('sha256', segreto).update(`${t}.${corpo}`).digest('hex');
  return richiesta('POST', '/api/market/webhook',
                   { corpo, intestazioni: { 'stripe-signature': `t=${t},v1=${v1}` } });
}
/** Un abbonamento come lo descrive Stripe (con la scadenza sulla voce, API nuove). */
function abbonamento(uid, code, tier, periodo, { stato: st = 'active', fine, extra = {} } = {}) {
  return {
    id: 'sub_' + uid, object: 'subscription', customer: 'cus_' + uid, status: st,
    metadata: { uid, tier: String(tier), code, periodo },
    items: { data: [{ current_period_end: fine,
                      price: { product: 'prod_' + code,
                               recurring: { interval: periodo === 'annual' ? 'year' : 'month' } } }] },
    cancel_at_period_end: false, cancel_at: null, ...extra,
  };
}
function fattura(uid, id, inizio, fine, centesimi) {
  return { id, object: 'invoice', customer: 'cus_' + uid, subscription: 'sub_' + uid,
           amount_paid: centesimi, amount_due: centesimi, currency: 'eur',
           lines: { data: [{ period: { start: inizio, end: fine } }] } };
}
const riga = async (id) => (await db.query(
  `SELECT "subscriptionStatus"::text AS stato, "subscriptionTier" AS tier, "subscriptionUntil" AS fino,
          "subscriptionPeriod" AS periodo, "subscriptionCancelAt" AS disdetta
     FROM "User" WHERE id = $1`, [id])).rows[0];
const incassi = async (id) => (await db.query(
  `SELECT "providerRef", "amountCents", period, status FROM "SubscriptionPayment"
    WHERE "userId" = $1 ORDER BY "createdAt"`, [id])).rows;
const vicino = (iso, sec) => Math.abs(new Date(iso).getTime() / 1000 - sec) < 2;

try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/api/beta'); if (r.status) break; } catch { /* non ancora */ }
    await new Promise((x) => setTimeout(x, 500));
  }

  console.log('\nA. Marketplace chiuso: niente abbonamenti (tranne all\'amministratore)');
  let { st, d } = await checkout(TOK.mese, 1, 'monthly');
  verifica(st === 403 && d.code === 'locked', 'chiuso: il checkout di Pro si rifiuta («locked»)', `${st} ${JSON.stringify(d)}`);
  ({ st, d } = await checkout(TOK.mese, 2, 'annual'));
  verifica(st === 403 && d.code === 'locked', 'anche l\'annuale di Professional', String(st));
  ({ st, d } = await checkout(TOK.admin, 1, 'monthly'));
  verifica(st === 503 && /not configured/.test(d.error || ''),
           'l\'amministratore passa il lucchetto (qui si ferma solo per la chiave di Stripe che manca)',
           `${st} ${JSON.stringify(d)}`);
  d = await stato(TOK.mese);
  verifica(d.bloccato === true && d.abbonamentoAttivo === false && d.tier === 0,
           'l\'app lo sa: marketplace chiuso, nessun abbonamento', JSON.stringify(d).slice(0, 200));

  console.log('\nB. Marketplace aperto dal pannello: gli abbonamenti si possono comprare');
  ({ st, d } = await richiesta('POST', '/api/dashboard/vendite',
                               { corpo: { bloccato: false, richiedente: ADMIN },
                                 intestazioni: { 'x-dashboard-secret': SEGRETO_DASH } }));
  verifica(st === 200 && d.bloccato === false, 'il pannello apre il marketplace', `${st} ${JSON.stringify(d)}`);
  d = await stato(TOK.mese);
  const codici = (d.piani || []).map((p) => p.code).join(',');
  verifica(d.bloccato === false && codici === 'pro,professional,quant,desk',
           'l\'app vede il marketplace aperto e i quattro piani', `${d.bloccato} ${codici}`);
  ({ st, d } = await checkout(TOK.mese, 1, 'monthly'));
  verifica(st === 503 && /not configured/.test(d.error || ''),
           'aperto: il checkout di Pro passa, e si ferma solo dove serve Stripe (la chiave)', `${st} ${JSON.stringify(d)}`);
  ({ st, d } = await checkout(TOK.mese, 3, 'annual'));
  verifica(st === 503, 'anche l\'annuale di Quant', String(st));
  ({ st, d } = await checkout(TOK.mese, 4, 'annual'));
  verifica(st === 409 && d.code === 'sales_only', 'Desk resta a contratto (si chiede una demo)', `${st} ${d.code}`);
  ({ st, d } = await checkout(TOK.mese, 1, 'weekly'));
  verifica(st === 400, 'un periodo che non esiste: 400', String(st));

  console.log('\nC. Un abbonamento mensile: attivato, rinnovato, scaduto');
  const [idM] = UTENTI.mese;
  const fine1 = adesso() + 30 * GIORNO;
  ({ st, d } = await evento('customer.subscription.created', abbonamento(idM, 'pro', 1, 'monthly', { fine: fine1 })));
  let r = await riga(idM);
  verifica(st === 200 && r.stato === 'subscribed' && r.tier === 1 && r.periodo === 'monthly'
           && vicino(r.fino, fine1), 'attivato: Pro, mensile, fino alla fine del periodo pagato', JSON.stringify(r));
  d = await stato(TOK.mese);
  verifica(d.abbonamentoAttivo === true && d.tier === 1 && d.periodo === 'monthly' && vicino(d.fino, fine1),
           'l\'app lo legge attivo, livello 1', JSON.stringify(d).slice(0, 160));
  ({ st, d } = await checkout(TOK.mese, 1, 'monthly'));
  verifica(st === 409 && d.giaAbbonato === true, 'lo stesso piano non si ricompra', `${st} ${JSON.stringify(d).slice(0, 120)}`);
  const fine2 = fine1 + 30 * GIORNO;
  const rinnovo = fattura(idM, 'in_mese_2', fine1, fine2, 4900);
  ({ st } = await evento('invoice.paid', rinnovo, { id: 'evt_rinnovo_mese' }));
  r = await riga(idM);
  verifica(st === 200 && vicino(r.fino, fine2), 'una fattura pagata sposta la scadenza di un mese', JSON.stringify(r));
  ({ st, d } = await evento('invoice.paid', rinnovo, { id: 'evt_rinnovo_mese' }));
  verifica(st === 200 && d.duplicato === true, 'lo stesso evento rimandato da Stripe: già visto', JSON.stringify(d));
  ({ st } = await evento('invoice.paid', rinnovo, { id: 'evt_rinnovo_mese_bis' }));
  const inc = await incassi(idM);
  verifica(inc.length === 1 && inc[0].amountCents === 4900 && inc[0].period === 'monthly' && inc[0].status === 'paid',
           'l\'incasso si registra una volta sola (anche con un altro evento per la stessa fattura)', JSON.stringify(inc));
  await db.query(`UPDATE "User" SET "subscriptionUntil" = NOW() - interval '1 minute' WHERE id = $1`, [idM]);
  d = await stato(TOK.mese);
  verifica(d.abbonamentoAttivo === false && d.tier === 0 && d.stato === 'subscribed',
           'passata la scadenza senza rinnovo: non vale più, livello zero (anche senza nessun evento)',
           JSON.stringify(d).slice(0, 160));

  console.log('\nD. Un abbonamento annuale');
  const [idA] = UTENTI.anno;
  const fineA = adesso() + 365 * GIORNO;
  ({ st } = await evento('customer.subscription.created', abbonamento(idA, 'professional', 2, 'annual', { fine: fineA })));
  r = await riga(idA);
  d = await stato(TOK.anno);
  verifica(st === 200 && r.tier === 2 && r.periodo === 'annual' && vicino(r.fino, fineA)
           && d.abbonamentoAttivo === true && d.tier === 2 && d.periodo === 'annual',
           'attivato: Professional, annuale, fino a fra un anno', JSON.stringify(r));
  const fineA2 = fineA + 365 * GIORNO;
  ({ st } = await evento('invoice.paid', fattura(idA, 'in_anno_2', fineA, fineA2, 149000)));
  r = await riga(idA);
  verifica(vicino(r.fino, fineA2) && (await incassi(idA))[0]?.period === 'annual',
           'il rinnovo annuale sposta la scadenza di un anno', JSON.stringify(r));
  ({ st } = await evento('invoice.paid', fattura(idA, 'in_anno_vecchia', fineA - 365 * GIORNO, fineA, 149000)));
  r = await riga(idA);
  verifica(vicino(r.fino, fineA2), 'una fattura vecchia arrivata in ritardo non accorcia la scadenza', JSON.stringify(r));
  ({ st } = await evento('customer.subscription.updated', abbonamento(idA, 'professional', 2, 'annual',
                                                                     { fine: fineA2 - 10 * GIORNO })));
  ({ st } = await evento('customer.subscription.updated', abbonamento(idA, 'quant', 3, 'annual', { fine: fineA2 })));
  d = await stato(TOK.anno);
  verifica(d.tier === 3 && d.periodo === 'annual', 'un cambio di livello arriva con l\'evento dell\'abbonamento', JSON.stringify(d).slice(0, 120));

  console.log('\nE. La disdetta a fine periodo');
  const [idD] = UTENTI.disdetta;
  const fineD = adesso() + 20 * GIORNO;
  await evento('customer.subscription.created', abbonamento(idD, 'pro', 1, 'monthly', { fine: fineD }));
  ({ st } = await evento('customer.subscription.updated',
                         abbonamento(idD, 'pro', 1, 'monthly', { fine: fineD, extra: { cancel_at_period_end: true } })));
  d = await stato(TOK.disdetta);
  verifica(st === 200 && d.abbonamentoAttivo === true && d.tier === 1 && vicino(d.disdettaDal, fineD),
           'disdetto: resta attivo fino alla fine del periodo già pagato, e l\'app sa quando finisce',
           JSON.stringify(d).slice(0, 200));
  ({ st } = await evento('customer.subscription.deleted',
                         abbonamento(idD, 'pro', 1, 'monthly', { stato: 'canceled', fine: fineD })));
  r = await riga(idD);
  d = await stato(TOK.disdetta);
  verifica(r.stato === 'cancelled' && r.tier === 0 && d.abbonamentoAttivo === false && d.tier === 0,
           'a periodo finito Stripe lo chiude: livello zero', JSON.stringify(r));

  // Il portale con le API di oggi («dahlia»): la data in `cancel_at`, il flag
  // falso. Durante la prova la data e' la fine della prova.
  const [idQ] = UTENTI.portale;
  const fineQ = adesso() + 60 * GIORNO;
  await evento('customer.subscription.created',
               abbonamento(idQ, 'pro', 1, 'monthly', { stato: 'trialing', fine: fineQ, extra: { trial_end: fineQ } }));
  ({ st } = await evento('customer.subscription.updated',
                         abbonamento(idQ, 'pro', 1, 'monthly', { stato: 'trialing', fine: fineQ,
                                     extra: { trial_end: fineQ, cancel_at: fineQ, canceled_at: adesso() } })));
  d = await stato(TOK.portale);
  verifica(st === 200 && d.abbonamentoAttivo === true && d.tier === 1 && vicino(d.disdettaDal, fineQ),
           'disdetta dal portale con le API di oggi (solo cancel_at): registrata, attivo fino alla fine della prova',
           JSON.stringify(d).slice(0, 200));
  ({ st } = await evento('customer.subscription.updated',
                         abbonamento(idQ, 'pro', 1, 'monthly', { stato: 'trialing', fine: fineQ, extra: { trial_end: fineQ } })));
  d = await stato(TOK.portale);
  verifica(st === 200 && d.abbonamentoAttivo === true && !d.disdettaDal,
           '«Non annullare l\'abbonamento» nel portale: la disdetta sparisce', JSON.stringify(d).slice(0, 200));
  ({ st } = await evento('customer.subscription.deleted',
                         abbonamento(idQ, 'pro', 1, 'monthly', { stato: 'canceled', fine: fineQ,
                                     extra: { cancel_at: fineQ } })));
  r = await riga(idQ);
  verifica(r.stato === 'cancelled' && r.tier === 0 && r.disdetta === null,
           'chiuso: livello zero, e nessuna disdetta «in attesa» anche se Stripe manda ancora cancel_at',
           JSON.stringify(r));

  console.log('\nF. Un pagamento rifiutato');
  const [idP] = UTENTI.moroso;
  const fineP = adesso() + 10 * GIORNO;
  await evento('customer.subscription.created', abbonamento(idP, 'pro', 1, 'monthly', { fine: fineP }));
  ({ st } = await evento('invoice.payment_failed', fattura(idP, 'in_moroso_2', fineP, fineP + 30 * GIORNO, 4900)));
  await evento('customer.subscription.updated', abbonamento(idP, 'pro', 1, 'monthly', { stato: 'past_due', fine: fineP }));
  d = await stato(TOK.moroso);
  const incP = await incassi(idP);
  verifica(d.abbonamentoAttivo === false && d.tier === 0 && d.stato === 'past_due'
           && incP.length === 1 && incP[0].status === 'failed',
           'rinnovo rifiutato: il livello si toglie subito, e il tentativo resta nello storico', JSON.stringify(d).slice(0, 160));
  await evento('customer.subscription.updated',
               abbonamento(idP, 'pro', 1, 'monthly', { fine: fineP + 30 * GIORNO }));
  d = await stato(TOK.moroso);
  verifica(d.abbonamentoAttivo === true && d.tier === 1, 'pagato al nuovo tentativo: il livello torna');

  console.log('\nG. La prova');
  const [idT] = UTENTI.prova;
  d = await stato(TOK.prova);
  verifica(d.provaDisponibile === true, 'un account nuovo può avere la prova');
  const fineT = adesso() + 61 * GIORNO;
  await evento('customer.subscription.created',
               abbonamento(idT, 'pro', 1, 'monthly', { stato: 'trialing', fine: fineT, extra: { trial_end: fineT } }));
  d = await stato(TOK.prova);
  verifica(d.abbonamentoAttivo === true && d.tier === 1 && vicino(d.provaFino, fineT),
           'in prova: il piano vale, e l\'app sa quando finisce la prova', JSON.stringify(d).slice(0, 200));
  await evento('customer.subscription.deleted',
               abbonamento(idT, 'pro', 1, 'monthly', { stato: 'canceled', fine: fineT, extra: { trial_end: fineT } }));
  d = await stato(TOK.prova);
  verifica(d.abbonamentoAttivo === false && d.provaDisponibile === false,
           'disdetta durante la prova: niente piano, e la prova non si rifà', JSON.stringify(d).slice(0, 160));

  console.log('\nH. Un evento senza la firma giusta');
  const [idL] = UTENTI.libero;
  ({ st } = await evento('customer.subscription.created',
                         abbonamento(idL, 'quant', 3, 'annual', { fine: adesso() + 365 * GIORNO }),
                         { segreto: 'whsec_di_qualcun_altro' }));
  r = await riga(idL);
  verifica(st === 400 && r.stato === 'none' && r.tier === 0, 'firma sbagliata: 400 e nessun abbonamento regalato',
           `${st} ${JSON.stringify(r)}`);

  console.log('\nI. Richiuso il marketplace, chi ha già un abbonamento lo tiene');
  ({ st, d } = await richiesta('POST', '/api/dashboard/vendite',
                               { corpo: { bloccato: true, richiedente: ADMIN },
                                 intestazioni: { 'x-dashboard-secret': SEGRETO_DASH } }));
  d = await stato(TOK.anno);
  const nuovo = await checkout(TOK.libero, 1, 'monthly');
  verifica(d.bloccato === true && d.abbonamentoAttivo === true && d.tier === 3 && nuovo.st === 403,
           'gli abbonati restano abbonati, i nuovi checkout si rifiutano', `${d.tier} ${nuovo.st}`);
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
