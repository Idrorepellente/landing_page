/**
 * Prova del sito contro un client modificato: chi non usa l'app originale ma
 * chiama le rotte a mano, con il token del proprio account.
 *
 *   PROVA_PG=postgres://utente@127.0.0.1:5432/postgres node prove/prova-client-modificato.mjs
 *
 * Serve un Postgres locale (NON quello del sito: la prova crea e cancella il
 * suo database) e la build del sito (npm run build). Stripe e la posta sono
 * finti (prove/stripeFinto.mjs, prove/postaFinta.mjs), il codice del sito e'
 * quello vero. Ogni sezione prova le due meta': il tentativo non riesce, e chi
 * ne ha diritto continua a passare.
 *   A. l'elenco delle query: ognuna ha una regola, e fuori non c'e' nulla;
 *   B. il codice dei prodotti a pagamento (lib/accessoArtefatto.ts);
 *   C. gli acquisti: li registra il sito (lib/acquistiGratuiti.ts);
 *   D. il pagamento vero, il doppio avviso e il rimborso (api/market/);
 *   E. i dati degli altri (lib/identitaQuery.ts);
 *   F. i limiti d'uso, con e senza un account (lib/quote.ts);
 *   G. l'iscrizione senza verifica.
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
const WHSEC = 'whsec_prova';
const ADMIN = 'admin@prova.it';
const PASSWORD = 'password-di-prova';
const DB_NOME = 'prova_client_modificato';
const CODICE = '"""Momentum."""\nimport numpy as np\n\n\ndef segnale(prezzi):\n    return np.sign(np.diff(prezzi))\n';

let ok = 0;
const fallite = [];
function verifica(cond, testo, dettaglio = '') {
  const d = typeof dettaglio === 'string' ? dettaglio : JSON.stringify(dettaglio);
  if (cond) { ok++; console.log('  OK   ' + testo); }
  else { fallite.push(testo + (d ? ' — ' + d : '')); console.log('  FAIL ' + testo + (d ? '  ' + d : '')); }
}
const b64url = (x) => Buffer.from(x).toString('base64url');
function token(uid, email) {
  const corpo = b64url(JSON.stringify({ uid, email, exp: Date.now() + 3600_000, scopo: 'accesso', ver: 1 }));
  return corpo + '.' + b64url(crypto.createHmac('sha256', SEGRETO_APP).update(corpo).digest());
}

// ------------------------------------------------------------- database
const amm = new Client({ connectionString: PG });
await amm.connect();
await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME} WITH (FORCE)`);
await amm.query(`CREATE DATABASE ${DB_NOME} ENCODING 'UTF8' TEMPLATE template0`);
const u = new URL(PG); u.pathname = '/' + DB_NOME;
const db = new Pool({ connectionString: u.toString(), max: 3 });
// alla fine il database si cancella chiudendo le connessioni rimaste: non e' un errore della prova
db.on('error', () => {});
for (const f of ['utenti.sql', 'marketplace.sql']) {
  await db.query(fs.readFileSync(path.join(RADICE, 'prove', 'sql', f), 'utf8'));
}
const una = async (sql, valori = []) => (await db.query(sql, valori)).rows[0];

/** Un account con il suo token. */
async function account(nome) {
  const email = nome === 'admin' ? ADMIN : `${nome}@prova.it`;
  await db.query(
    `INSERT INTO "User"(id, email, username, "passwordHash", "displayName", "twoFactorMode")
     VALUES ($1, $2, $3, $4, $5, $6)`,
    ['u-' + nome, email, nome, bcrypt.hashSync(PASSWORD, 4), nome, nome === 'admin' ? 'email' : 'none']);
  return { uid: 'u-' + nome, email, tok: token('u-' + nome, email) };
}
const CONTI = {};
for (const nome of ['admin', 'autore', 'curioso', 'cliente', 'altro', 'presto', 'esagera', 'scrive', 'posta']) {
  CONTI[nome] = await account(nome);
}

/** Un prodotto dell'autore, come lo lascia la pubblicazione dall'app. */
async function prodotto(id, { cents = 0, pubblico = true, inVetrina = true } = {}) {
  await db.query(
    `INSERT INTO "Artifact"(id, "ownerId", kind, name, code, files, "priceCents", "isForSale", "isPublic", "publishedAt")
     VALUES ($1, 'u-autore', 'STRATEGY', $1, $2, $3, $4, $5, $6, CASE WHEN $7 THEN NOW() END)`,
    [id, CODICE, JSON.stringify([{ name: 'strategy.py', code: CODICE }, { name: 'segnali.py', code: CODICE }]),
     cents, cents > 0, pubblico, inVetrina]);
}
await prodotto('a-49', { cents: 4900 });
await prodotto('a-gratis');
await prodotto('a-ritirato', { inVetrina: false });
await prodotto('a-nascosto', { pubblico: false });
await prodotto('a-poi-caro');
await prodotto('a-mai-preso');

await db.query(`INSERT INTO "AppSetting"(chiave, valore) VALUES ('marketplace_locked', 'false')`);
await db.query(`INSERT INTO "SellerAccount"("userId", "providerRef", status, "payoutsEnabled", "chargesEnabled")
                VALUES ('u-autore', 'acct_finto', 'verified', TRUE, TRUE)`);
await db.query(`INSERT INTO beta_signups(email, profile) VALUES ('iscritto@prova.it', 'trader')`);
await db.query(`INSERT INTO "Conversation"(id) VALUES ('conv')`);
await db.query(`INSERT INTO "ConversationParticipant" VALUES ('conv', 'u-altro'), ('conv', 'u-autore')`);
await db.query(`INSERT INTO "Message"(id, body, "conversationId", "senderId") VALUES ('m-1', 'privato', 'conv', 'u-altro')`);

// ------------------------------------------------------------- Stripe e posta finti
const sessioni = new Map();
const stripe = await avviaStripeFinto(({ metodo, percorso, corpo }) => {
  if (metodo === 'POST' && percorso === '/v1/checkout/sessions') {
    const id = 'cs_test_' + (sessioni.size + 1);
    sessioni.set(id, { id, url: 'https://checkout.stripe.com/c/pay/' + id, payment_status: 'unpaid', mode: corpo.mode,
                       client_reference_id: corpo.client_reference_id, payment_intent: 'pi_' + (sessioni.size + 1),
                       importo: corpo['line_items[0][price_data][unit_amount]'] });
    return { json: sessioni.get(id) };
  }
  const m = percorso.match(/^\/v1\/checkout\/sessions\/([^?]+)/);
  return m ? { json: sessioni.get(m[1]) || {} } : undefined;
});
const posta = await avviaPostaFinta();

// ------------------------------------------------------------- sito
const PORTA = await new Promise((pronta) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => pronta(p)); });
});
const BASE = `http://127.0.0.1:${PORTA}`;
const env = {
  ...process.env, ...stripe.env, DATABASE_URL: u.toString(), PGSSLMODE: 'disable',
  APP_TOKEN_SECRET: SEGRETO_APP, DASHBOARD_API_SECRET: 'segreto-dashboard-di-prova-5678', ADMIN_EMAILS: ADMIN,
  MARKETPLACE_MASTER_KEY: crypto.randomBytes(32).toString('base64'), STRIPE_WEBHOOK_SECRET: WHSEC,
  SMTP_HOST: '127.0.0.1', SMTP_PORT: String(posta.porta), SMTP_USER: 'lyra@prova.it', SMTP_PASS: 'x',
  NEXT_TELEMETRY_DISABLED: '1',
};
const sito = spawn(process.execPath, [require.resolve('next/dist/bin/next', { paths: [RADICE] }), 'start',
                                      '-p', String(PORTA), '-H', '127.0.0.1'],
                   { cwd: RADICE, env, stdio: ['ignore', 'pipe', 'pipe'] });
let registro = '';
sito.stdout.on('data', (d) => { registro += d; });
sito.stderr.on('data', (d) => { registro += d; });

async function chiama(metodo, percorso, { chi, corpo, testa } = {}) {
  const r = await fetch(BASE + percorso, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(chi ? { Authorization: 'Bearer ' + chi.tok } : {}), ...testa },
    body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
  });
  const j = await r.json().catch(() => ({}));
  return { st: r.status, j, attesa: r.headers.get('retry-after') };
}
for (let i = 0; i < 80; i++) {
  if (await chiama('GET', '/api/app/db').then((r) => r.st === 401, () => false)) break;
  await new Promise((r) => setTimeout(r, 250));
}

// ------------------------------------------------------------- le query dell'elenco
const OPS = JSON.parse(fs.readFileSync(path.join(RADICE, 'src/lib/appQueries.json'), 'utf8')).ops;
/** Il nome di una query, dal suo inizio e da pezzi del testo. */
function op(inizio, ...pezzi) {
  const c = Object.entries(OPS).find(([, v]) => v.sql.startsWith(inizio) && pezzi.every((p) => v.sql.includes(p)));
  if (!c) throw new Error('query non in elenco: ' + [inizio, ...pezzi].join(' … '));
  return c[0];
}
const canale = (chi, id, params) => chiama('POST', '/api/app/db', { chi, corpo: { op: id, params } });

const Q = {
  scheda: op('SELECT a.id', 'a.code', 'a.files', '"publishedAt" IS NOT NULL LIMIT 1'),
  schedaBreve: op('SELECT a.id', 'a.code', 'a."isPublic" = TRUE LIMIT 1'),
  acquisto: op('INSERT INTO "Purchase"'),
  download: op('UPDATE "Artifact" SET downloads'),
  posseduto: op('SELECT 1 AS x FROM "Purchase"'),
  cancella: op('DELETE FROM "Artifact" WHERE id = %s AND "ownerId"'),
  ritira: op('UPDATE "Artifact" SET "isPublic" = FALSE'),
  impronte: op('UPDATE "Artifact" SET "filesDigest"'),
  copertura: op('UPDATE "Artifact" SET "testedCategories"'),
  vendite: op('SELECT COUNT(*) AS n FROM "Purchase"'),
  iscritti: op('SELECT * FROM beta_signups'),
  profilo: op('SELECT u.id, u.email', 'WHERE u.id = %s'),
  nome: op('UPDATE "User" SET "displayName"'),
  leggiMessaggi: op('SELECT m.id, m.body'),
  scriviMessaggio: op('INSERT INTO "Message"'),
  commento: op('INSERT INTO "ArtifactComment"'),
  nuovaChat: op('INSERT INTO app_agent_chats'),
  scriviChat: op('INSERT INTO app_agent_messages'),
  leggiChat: op('SELECT id, role, content'),
  contaProdotti: op('SELECT COUNT(*) AS n FROM "Artifact" WHERE'),
};
/** I dieci valori che l'app manda con un acquisto. */
const acquisto = (artifactId, stato = 'free', cents = 0) =>
  ['p-' + crypto.randomUUID(), artifactId, 'u-chiunque', 'u-chiunque', cents, 'EUR', stato, 'stripe', null, true];
const codiceDi = (r) => r.j.rows?.[0]?.files?.[0]?.code;

/** Un evento come lo firma Stripe. */
function daStripe(evento, segreto = WHSEC) {
  const corpo = JSON.stringify(evento);
  const t = Math.floor(Date.now() / 1000);
  const v1 = crypto.createHmac('sha256', segreto).update(`${t}.${corpo}`).digest('hex');
  return { corpo, testa: { 'stripe-signature': `t=${t},v1=${v1}` } };
}

const { admin, autore, curioso, cliente, altro, presto, esagera, scrive } = CONTI;

try {
  console.log('\nA. l\'elenco delle query');
  const struttura = (v) => /^\s*(CREATE|ALTER)\b/i.test(v.sql);
  const senza = Object.values(OPS).filter((v) => !struttura(v) && !v.admin && !v.pubblica && !v.aperta && !v.regola
                                                 && typeof v.userParam !== 'number');
  verifica(!senza.length, 'ogni query dice chi la puo\' usare', senza.map((v) => v.sql.slice(0, 80)));
  let r = await canale(curioso, 'f'.repeat(32), []);
  verifica(r.st === 403, 'una query inventata non si esegue', r);
  r = await canale(curioso, 'constructor', []);
  verifica(r.st === 403, 'nemmeno un nome che esiste su ogni oggetto', r);
  const riservate = Object.entries(OPS).filter(([, v]) => v.admin);
  const esiti = await Promise.all(riservate.map(([id, v]) => canale(curioso, id, (v.sql.match(/%s/g) || []).map(() => null))));
  verifica(esiti.every((x) => x.st === 403), `le ${riservate.length} query del team sono negate a un account qualunque`,
           esiti.map((x) => x.st));
  r = await canale(admin, Q.iscritti, [100]);
  verifica(r.j.rows?.[0]?.email === 'iscritto@prova.it', 'chi amministra le usa', r);

  console.log('\nB. il codice dei prodotti a pagamento');
  r = await canale(curioso, Q.scheda, ['a-49']);
  verifica(r.st === 200 && r.j.rows[0].code === null && codiceDi(r) === undefined
           && r.j.rows[0].files.map((f) => f.name).join() === 'strategy.py,segnali.py'
           && r.j.rows[0].files.every((f) => f.locked), 'chi non l\'ha comprato vede solo i nomi dei file', r.j.rows?.[0]);
  r = await canale(curioso, Q.schedaBreve, ['a-49']);
  verifica(r.st === 200 && r.j.rows[0].code === null, 'anche dalla query di una versione precedente dell\'app', r.j.rows?.[0]);
  verifica(!JSON.stringify(await canale(curioso, Q.schedaBreve, ['a-ritirato'])).includes('Momentum'),
           'il codice di un gratuito ritirato non esce verso chi non l\'aveva preso');
  verifica(codiceDi(await canale(autore, Q.scheda, ['a-49'])) === CODICE, 'l\'autore ha il suo codice');
  verifica(codiceDi(await canale(admin, Q.scheda, ['a-49'])) === CODICE, 'chi amministra lo esamina');
  verifica(codiceDi(await canale(curioso, Q.scheda, ['a-gratis'])) === CODICE, 'un gratuito in vetrina e\' di tutti');
  await db.query(`INSERT INTO "License"(id, "artifactId", "userId") VALUES ('l-altro', 'a-49', 'u-altro')`);
  verifica(codiceDi(await canale(altro, Q.scheda, ['a-49'])) === CODICE, 'con la licenza attiva il codice arriva');
  await db.query(`UPDATE "License" SET status = 'revoked' WHERE id = 'l-altro'`);
  verifica(codiceDi(await canale(altro, Q.scheda, ['a-49'])) === undefined, 'con la licenza revocata no');
  await db.query(`UPDATE "License" SET status = 'active', "expiresAt" = NOW() - interval '1 day' WHERE id = 'l-altro'`);
  verifica(codiceDi(await canale(altro, Q.scheda, ['a-49'])) === undefined, 'ne\' con quella scaduta');
  await db.query(`DELETE FROM "License" WHERE id = 'l-altro'`);
  const pubblica = (artifactId) => chiama('POST', '/api/market/publish',
    { chi: autore, corpo: { artifactId, version: '1', files: [{ name: 'strategy.py', code: CODICE }] } });
  await chiama('GET', '/api/app/abbonamento', { chi: autore });       // crea le colonne del piano
  await db.query(`UPDATE "User" SET "subscriptionStatus" = 'subscribed', "subscriptionTier" = 1,
                         "subscriptionUntil" = NOW() + interval '30 days' WHERE id = 'u-autore'`);
  await prodotto('a-cifrato', { cents: 1900 });
  await prodotto('a-cifrato-nascosto', { pubblico: false });
  verifica((await pubblica('a-cifrato')).st === 200 && (await pubblica('a-cifrato-nascosto')).st === 200,
           'l\'autore con il piano pubblica una versione cifrata');
  const pacchetto = (chi, artifactId, device = 'pc-1') =>
    chiama('POST', '/api/market/entitlement', { chi, corpo: { artifactId, device } });
  r = await pacchetto(curioso, 'a-cifrato');
  verifica(r.st === 403 && r.j.code === 'no_license', 'il pacchetto non si consegna senza licenza', r);
  r = await pacchetto(curioso, 'a-cifrato-nascosto');
  verifica(r.st === 403, 'ne\' quello di un gratuito nascosto dalla moderazione', r);
  await db.query(`INSERT INTO "License"(id, "artifactId", "userId") VALUES ('l-cifrato', 'a-cifrato', 'u-altro')`);
  const computer = [];
  for (let i = 1; i <= 4; i++) computer.push((await pacchetto(altro, 'a-cifrato', 'pc-' + i)).st);
  verifica(computer.join() === '200,200,200,403', 'con la licenza si consegna, fino a tre computer', computer);
  r = await chiama('POST', '/api/market/entitlement', { chi: altro, corpo: { artifactId: 'a-cifrato' } });
  verifica(r.st === 400, 'e senza dire quale computer non si consegna', r);

  console.log('\nC. gli acquisti li registra il sito');
  r = await canale(curioso, Q.acquisto, acquisto('a-49', 'paid', 4900));
  verifica(r.st === 409 && !(await una(`SELECT 1 FROM "Purchase" WHERE "artifactId" = 'a-49'`)),
           'non ci si scrive da soli un acquisto pagato', r);
  r = await canale(curioso, Q.acquisto, acquisto('a-49', 'free'));
  verifica(r.st === 409, 'ne\' un prodotto a pagamento come gratuito', r);
  verifica(!(await canale(curioso, Q.posseduto, ['a-49', 'x'])).j.rows?.length, 'per l\'app non risulta suo');
  r = await canale(cliente, Q.acquisto, acquisto('a-gratis', 'paid', 990000));
  let p = await una(`SELECT * FROM "Purchase" WHERE "artifactId" = 'a-gratis'`);
  verifica(r.st === 200 && r.j.rowCount === 1 && p.status === 'free' && p.amountCents === 0 && p.provider === 'free'
           && p.buyerId === 'u-cliente' && p.sellerId === 'u-autore' && !!p.paidAt,
           'un gratuito si prende, e stato, importo e venditore li scrive il sito', p);
  verifica((await canale(cliente, Q.download, ['a-gratis'])).j.rowCount === 1, 'l\'app che conta il download riceve la sua conferma');
  for (let i = 0; i < 5; i++) {
    await canale(cliente, Q.acquisto, acquisto('a-gratis'));
    await canale(cliente, Q.download, ['a-gratis']);
  }
  p = await una(`SELECT downloads, (SELECT COUNT(*)::int FROM "Purchase" WHERE "artifactId" = 'a-gratis') AS righe
                   FROM "Artifact" WHERE id = 'a-gratis'`);
  verifica(p.downloads === 1 && p.righe === 1, 'ripeterlo non gonfia i download', p);
  for (const id of ['a-ritirato', 'a-nascosto', 'a-inesistente']) {
    r = await canale(cliente, Q.acquisto, acquisto(id));
    verifica(r.st === 404, `${id}: non e' in vetrina, non si prende`, r);
  }
  r = await canale(admin, Q.acquisto, acquisto('a-49'));
  p = await una(`SELECT status, provider, "amountCents" FROM "Purchase" WHERE "buyerId" = 'u-admin'`);
  verifica(r.st === 200 && p?.status === 'free' && p.provider === 'admin', 'chi amministra prende anche quelli a pagamento', p);
  await canale(presto, Q.acquisto, acquisto('a-poi-caro'));
  await db.query(`UPDATE "Artifact" SET "isForSale" = TRUE, "priceCents" = 900 WHERE id = 'a-poi-caro'`);
  verifica(codiceDi(await canale(presto, Q.scheda, ['a-poi-caro'])) === CODICE
           && codiceDi(await canale(curioso, Q.scheda, ['a-poi-caro'])) === undefined,
           'chi l\'ha preso quando era gratuito lo tiene, gli altri lo comprano');
  r = await canale(autore, Q.cancella, ['a-gratis', 'x']);
  verifica(r.st === 403 && !!(await una(`SELECT 1 FROM "Artifact" WHERE id = 'a-gratis'`)),
           'l\'autore non cancella un prodotto che qualcuno ha', r);
  r = await canale(autore, Q.ritira, ['a-gratis', 'x']);
  verifica(r.j.rowCount === 1 && codiceDi(await canale(cliente, Q.schedaBreve, ['a-gratis'])) === undefined,
           'lo puo\' ritirare', r);
  await db.query(`UPDATE "Artifact" SET "isPublic" = TRUE, "publishedAt" = NOW() WHERE id = 'a-gratis'`);
  r = await canale(autore, Q.cancella, ['a-mai-preso', 'x']);
  verifica(r.j.rowCount === 1, 'uno mai preso lo cancella', r);

  console.log('\nD. il pagamento vero');
  r = await chiama('POST', '/api/market/checkout', { chi: cliente, corpo: { artifactId: 'a-49', priceCents: 1, amountCents: 1 } });
  const sessione = sessioni.get(String(r.j.url || '').split('/').pop());
  const purchaseId = r.j.purchaseId;
  verifica(sessione?.importo === '4900', 'il prezzo lo decide il sito, non la richiesta', r);
  const riuscito = (id) => ({ id, type: 'checkout.session.completed', data: { object: { ...sessione, payment_status: 'paid' } } });
  r = await chiama('POST', '/api/market/webhook', daStripe(riuscito('evt_falso'), 'whsec_inventato'));
  verifica(r.st === 400 && !(await una(`SELECT 1 FROM "License" WHERE "userId" = 'u-cliente'`)),
           'un avviso di pagamento con la firma sbagliata non vale', r);
  const riconcilia = () => chiama('POST', '/api/market/riconcilia', { chi: cliente, corpo: { artifactId: 'a-49' } });
  sessione.payment_status = 'paid';
  await Promise.all([chiama('POST', '/api/market/webhook', daStripe(riuscito('evt_1'))), riconcilia(),
                     chiama('POST', '/api/market/webhook', daStripe(riuscito('evt_2')))]);
  const stato = () => una(
    `SELECT (SELECT status FROM "Purchase" WHERE id = $1) AS acquisto,
            (SELECT status::text FROM "License" WHERE "purchaseId" = $1) AS licenza,
            (SELECT COUNT(*)::int FROM "LedgerEntry" WHERE "purchaseId" = $1 AND kind = 'charge') AS incassi`, [purchaseId]);
  let s = await stato();
  verifica(s.acquisto === 'paid' && s.licenza === 'active' && s.incassi === 1,
           'pagato: la licenza c\'e\', e tre avvisi insieme fanno un incasso solo', s);
  verifica(codiceDi(await canale(cliente, Q.scheda, ['a-49'])) === CODICE, 'e il codice arriva');
  r = await canale(autore, Q.cancella, ['a-49', 'x']);
  verifica(r.st === 403, 'l\'autore non cancella un prodotto venduto', r);
  r = await chiama('POST', '/api/market/refund', { chi: cliente, corpo: { purchaseId } });
  verifica(r.st === 403, 'nessuno si rimborsa da solo', r);
  r = await chiama('POST', '/api/market/refund', { chi: admin, corpo: { purchaseId, reason: 'prova' } });
  s = await stato();
  verifica(r.st === 200 && s.acquisto === 'refunded' && s.licenza === 'refunded', 'il team rimborsa', s);
  await db.query(`UPDATE "Purchase" SET "providerRef" = $2 WHERE id = $1`, [purchaseId, sessione.id]);
  await riconcilia();
  await chiama('POST', '/api/market/webhook', daStripe(riuscito('evt_3')));
  s = await stato();
  verifica(s.acquisto === 'refunded' && s.licenza === 'refunded', 'dopo il rimborso la licenza non torna', s);
  verifica(codiceDi(await canale(cliente, Q.scheda, ['a-49'])) === undefined, 'ne\' il codice');

  console.log('\nE. i dati degli altri');
  r = await canale(curioso, Q.profilo, ['u-altro']);
  verifica(r.j.rows?.[0]?.email === curioso.email, 'chiedere il profilo di un altro da\' il proprio', r.j.rows);
  r = await canale(curioso, Q.nome, ['Lyra Support', 'bio', 'u-altro']);
  const nomi = (await db.query(`SELECT id, "displayName" AS n FROM "User" WHERE id IN ('u-altro', 'u-curioso') ORDER BY id`)).rows;
  verifica(nomi[0].n === 'altro' && nomi[1].n === 'Lyra Support', 'il nome si cambia solo a se stessi', nomi);
  r = await canale(curioso, Q.leggiMessaggi, ['conv']);
  verifica(r.st === 403, 'una conversazione altrui non si legge', r);
  r = await canale(curioso, Q.leggiMessaggi, [['conv']]);
  verifica(r.st === 403, 'nemmeno mandando l\'id in un\'altra forma', r);
  r = await canale(curioso, Q.scriviMessaggio, ['m-2', 'finto', 'conv', 'u-altro']);
  verifica(r.st === 403, 'e non ci si scrive', r);
  r = await canale(altro, Q.leggiMessaggi, ['conv']);
  verifica(r.j.rows?.[0]?.body === 'privato', 'chi vi partecipa la legge', r);
  await canale(altro, Q.scriviMessaggio, ['m-3', 'ciao', 'conv', 'u-autore']);
  verifica((await una(`SELECT "senderId" AS da FROM "Message" WHERE id = 'm-3'`))?.da === 'u-altro',
           'e scrive, ma solo a proprio nome');
  for (const [id, v] of Object.entries(OPS)) if (/^CREATE TABLE IF NOT EXISTS app_agent/.test(v.sql)) await canale(altro, id, []);
  await canale(altro, Q.nuovaChat, ['chat', 'x', 'La mia', null]);
  r = await canale(altro, Q.scriviChat, ['cm-1', 'chat', 'user', 'una domanda']);
  verifica(r.j.rowCount === 1 && (await canale(altro, Q.leggiChat, ['chat'])).j.rows?.length === 1, 'la propria chat con l\'agente funziona', r);
  verifica((await canale(curioso, Q.leggiChat, ['chat'])).st === 403
           && (await canale(curioso, Q.scriviChat, ['cm-2', 'chat', 'user', 'x'])).st === 403, 'quella di un altro no');
  verifica((await canale(curioso, Q.impronte, ['{}', 'a-49'])).st === 403
           && (await canale(curioso, Q.copertura, ['[]', '{}', true, 'a-49'])).st === 403
           && (await canale(curioso, Q.vendite, ['a-49'])).st === 403, 'ne\' si toccano i prodotti e le vendite degli altri');
  verifica((await canale(autore, Q.impronte, ['{"strategy.py":"00"}', 'a-49'])).j.rowCount === 1
           && (await canale(autore, Q.vendite, ['a-49'])).st === 200, 'l\'autore sui suoi lavora');

  console.log('\nF. i limiti d\'uso');
  await canale(scrive, Q.nuovaChat, ['chat-s', 'x', 'Chat', null]);
  r = await canale(scrive, Q.scriviChat, ['g-1', 'chat-s', 'user', 'x'.repeat(4_000_000)]);
  verifica(r.st === 413, 'una riga da 4 MB non entra', { st: r.st });
  r = await canale(scrive, Q.scriviChat, ['g-2', 'chat-s', 'user', 'à'.repeat(60_000)]);
  verifica(r.st === 200, 'il messaggio piu\' lungo che l\'app manda si\'', { st: r.st, j: r.j });
  const commenti = [];
  for (let i = 0; i < 32; i++) commenti.push(await canale(scrive, Q.commento, ['c-' + i, 'a-gratis', 'x', 'bello']));
  verifica(commenti.slice(0, 30).every((x) => x.st === 200) && commenti[30].st === 429 && Number(commenti[30].attesa) > 0,
           'trenta commenti in un\'ora, poi si aspetta', commenti.slice(28).map((x) => [x.st, x.attesa]));
  await db.query(`UPDATE "RateLimit" SET tentativi = 41900000 WHERE chiave = 'spazio:canale:u-scrive'`);
  r = await canale(scrive, Q.scriviChat, ['g-3', 'chat-s', 'user', 'x'.repeat(100_000)]);
  verifica(r.st === 429 && /changes/.test(r.j.error), 'finito lo spazio del giorno, si aspetta', r);
  verifica((await canale(scrive, Q.leggiChat, ['chat-s'])).st === 200, 'e intanto si legge');
  await db.query(`INSERT INTO "AppSetting"(chiave, valore) VALUES ('raccolta_attiva', 'true')
                  ON CONFLICT (chiave) DO UPDATE SET valore = 'true'`);
  r = await chiama('POST', '/api/app/raccolta', { chi: scrive, corpo: { origine: 'backtest',
    artefatti: [{ kind: 'STRATEGY', name: 'mia', files: [{ name: 'strategy.py', code: CODICE }] }] } });
  verifica(r.st === 200, 'la raccolta ha il suo spazio', r);

  const raffica = await Promise.all(Array.from({ length: 300 }, () => canale(esagera, Q.contaProdotti, [])));
  verifica(raffica.every((x) => x.st === 200), 'trecento chiamate insieme passano: piu\' di quante ne fa l\'app', raffica.filter((x) => x.st !== 200).length);
  await db.query(`UPDATE "RateLimit" SET tentativi = 600 WHERE chiave = 'chiamate:minuto:u-esagera'`);
  r = await canale(esagera, Q.contaProdotti, []);
  verifica(r.st === 429 && Number(r.attesa) > 0 && Number(r.attesa) <= 60, 'oltre seicento al minuto si aspetta', r);
  const prima = await una(`SELECT tentativi AS n FROM "RateLimit" WHERE chiave = 'chiamate:minuto:u-esagera'`);
  const altre = await Promise.all(['/api/app/ruolo', '/api/app/abbonamento', '/api/market/catalog', '/api/app/supporto',
                                   '/api/app/security', '/api/app/raccolta', '/api/dashboard/piani']
    .map((v) => chiama('GET', v, { chi: esagera })));
  verifica(altre.every((x) => x.st === 429), 'su ogni rotta', altre.map((x) => x.st));
  const dopo = await una(`SELECT tentativi AS n FROM "RateLimit" WHERE chiave = 'chiamate:minuto:u-esagera'`);
  verifica(prima.n === dopo.n, 'e il database non se ne accorge', [prima.n, dopo.n]);
  verifica((await canale(curioso, Q.contaProdotti, [])).st === 200, 'gli altri account non ne risentono');

  const cambia = (n) => chiama('POST', '/api/app/security', { chi: CONTI.posta,
    corpo: { action: 'email_start', newEmail: `vittima${n}@altrove.it`, currentPassword: PASSWORD } });
  const invii = [];
  for (let i = 0; i < 12; i++) invii.push((await cambia(i)).st);
  const partite = posta.messaggi.filter((m) => m.a[0].startsWith('vittima')).length;
  verifica(invii.filter((x) => x === 200).length === 10 && invii[11] === 429 && partite === 10,
           'dieci email all\'ora chieste da un account, poi basta', invii);
  const codici = [];
  for (let i = 0; i < 32; i++) {
    codici.push((await chiama('POST', '/api/app/verify',
      { corpo: { action: 'request', purpose: 'reset', email: `nessuno${i}@altrove.it` } })).st);
  }
  verifica(codici.slice(0, 30).every((x) => x === 200) && codici[31] === 429, 'e trenta codici all\'ora da una connessione', codici);
  const lunga = 'x'.repeat(100_000) + '@altrove.it';
  const senzaAccount = [
    await chiama('POST', '/api/app/verify', { corpo: { action: 'request', purpose: 'reset', email: lunga } }),
    await chiama('POST', '/api/app/login', { corpo: { email: lunga, password: PASSWORD } })];
  verifica(senzaAccount[0].st === 400 && senzaAccount[1].st === 401
           && !(await una(`SELECT 1 FROM "RateLimit" WHERE length(chiave) > 300`)),
           'chi non ha un account non scrive righe lunghe a piacere', senzaAccount.map((x) => x.st));

  r = await chiama('POST', '/api/app/schema', { chi: curioso });
  verifica(r.j.ok && r.j.applied === 0, 'lo schema gia\' a posto non si tocca', r);
  await db.query('ALTER TABLE "Artifact" DROP COLUMN "hiddenAt"');
  r = await chiama('POST', '/api/app/schema', { chi: curioso });
  verifica(r.j.ok && r.j.applied > 0 && !!(await una(
    `SELECT 1 FROM information_schema.columns WHERE table_name = 'Artifact' AND column_name = 'hiddenAt'`)),
           'uno indietro si allinea', r);

  console.log('\nG. l\'iscrizione');
  const iscrivi = () => chiama('POST', '/api/app/account',
    { corpo: { action: 'register', email: 'inventata@altrove.it', username: 'inventata', password: PASSWORD } });
  r = await iscrivi();
  verifica(r.st === 410 && !(await una(`SELECT 1 FROM "User" WHERE email = 'inventata@altrove.it'`)),
           'un account senza verificare l\'indirizzo non si crea', r);
  await db.query(`UPDATE "AppSetting" SET valore = 'true' WHERE chiave = 'beta_enabled'`);
  r = await iscrivi();
  verifica(r.st === 403 && !!r.j.error, 'durante la beta il motivo e\' che le iscrizioni sono chiuse', r);
} catch (e) {
  fallite.push('interrotta: ' + (e?.stack || e));
  console.error(registro.slice(-3000));
} finally {
  sito.kill('SIGTERM');
  stripe.chiudi();
  posta.chiudi();
  await db.end().catch(() => {});
  await amm.query(`DROP DATABASE IF EXISTS ${DB_NOME} WITH (FORCE)`).catch(() => {});
  await amm.end();
}

console.log(`\n${ok} passate, ${fallite.length} fallite`);
for (const f of fallite) console.log('  - ' + f);
process.exit(fallite.length ? 1 : 0);
