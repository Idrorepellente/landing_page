/**
 * prove/prova-lingua.mjs — la versione italiana o inglese la sceglie il
 * browser (src/lib/seo/linguaDelBrowser.mjs, con gli indirizzi di
 * src/content/sito/indirizzi.json).
 *
 *     npm run build                    (una volta, dopo ogni modifica)
 *     node prove/prova-lingua.mjs
 *
 * Avvia `next start` su una porta libera e chiede le pagine come le chiedono:
 *
 *   A. un browser in italiano, in inglese e in altre lingue, su ogni coppia
 *      di pagine: si arriva sempre alla versione giusta, in un passo solo;
 *   B. i motori di ricerca e le anteprime dei link: mai un redirect, su
 *      nessun indirizzo della sitemap;
 *   C. chi arriva da una ricerca o si muove dentro il sito: resta dov'è, tranne
 *      che dalle pagine legali, che ci sono solo in italiano;
 *   D. i vecchi indirizzi, la query, e le pagine in una lingua sola.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COPPIE = Object.entries(JSON.parse(fs.readFileSync(path.join(RADICE, 'src/content/sito/indirizzi.json'), 'utf8')));
const SITO = 'https://www.lyra-capital.it';

let ok = 0;
const fallite = [];
function verifica(cond, testo, dettaglio = '') {
  if (cond) { ok++; console.log('  OK   ' + testo); }
  else { fallite.push(testo); console.log('  FAIL ' + testo + (dettaglio ? '  ' + dettaglio : '')); }
}

// ---------------------------------------------------------------- il sito compilato
const porta = await new Promise((fatto) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => fatto(p)); });
});
const next = path.join(path.dirname(createRequire(import.meta.url).resolve('next/package.json')), 'dist/bin/next');
const sito = spawn(process.execPath, [next, 'start', '-p', String(porta), '-H', '127.0.0.1'], { cwd: RADICE, stdio: 'ignore' });
process.on('exit', () => sito.kill());

/** Una richiesta con le testate date: lo stato e il percorso del redirect. (fetch non lascia scrivere Sec-Fetch-Mode.) */
const chiedi = (percorso, headers = {}) => new Promise((fatto, guasto) => {
  http.get({ host: '127.0.0.1', port: porta, path: percorso, headers }, (r) => {
    let corpo = '';
    r.setEncoding('utf8').on('data', (x) => { corpo += x; }).on('end', () => fatto({ stato: r.statusCode, dove: r.headers.location ?? null, corpo }));
  }).on('error', guasto);
});
for (let i = 0; ; i++) {
  try { await chiedi('/robots.txt'); break; } catch (e) { if (i > 60) throw e; await new Promise((f) => setTimeout(f, 250)); }
}

/** Una persona con un browser in quella lingua: indirizzo scritto a mano, se non si dice da dove arriva. */
const persona = (lingua, da) => ({
  'Accept-Language': lingua, 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Site': !da ? 'none' : da.startsWith(SITO) ? 'same-origin' : 'cross-site', ...(da && { Referer: da }),
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
});
const IT = 'it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7', EN = 'en-US,en;q=0.9,it;q=0.8';

/** Le pagine che non si comportano come atteso: `attesa` dice dove si deve finire, null se si resta. */
async function sbagliate(pagine, testate, attesa) {
  const male = [];
  for (const p of pagine) {
    const { stato, dove } = await chiedi(p, testate), va = attesa(p);
    if (dove !== va || stato !== (va ? 307 : 200)) male.push(`${p} → ${stato} ${dove}`);
  }
  return male.join(', ');
}
const italiane = COPPIE.map(([it]) => it), inglesi = COPPIE.map(([, en]) => en);
const inInglese = new Map(COPPIE), inItaliano = new Map(COPPIE.map(([it, en]) => [en, it]));
const resta = () => null;

// ---------------------------------------------------------------- A. le lingue del browser
for (const [nome, lingua] of [['in italiano', IT], ['in italiano, da iPhone', 'it-IT,it;q=0.9'], ['in italiano, dalla Svizzera', 'it-CH,it;q=0.9']]) {
  const male = [await sbagliate(italiane, persona(lingua), resta), await sbagliate(inglesi, persona(lingua), (p) => inItaliano.get(p))].filter(Boolean);
  verifica(!male.length, `browser ${nome}: ${COPPIE.length} pagine italiane restano, ${COPPIE.length} inglesi passano all'italiano`, male.join(', '));
}
for (const [nome, lingua] of [['in inglese', EN], ['in tedesco', 'de-DE,de;q=0.9,en;q=0.8'], ['in francese, con l\'italiano fra le altre', 'fr-FR,fr;q=0.9,it;q=0.8']]) {
  const male = [await sbagliate(italiane, persona(lingua), (p) => inInglese.get(p)), await sbagliate(inglesi, persona(lingua), resta)].filter(Boolean);
  verifica(!male.length, `browser ${nome}: ${COPPIE.length} pagine italiane passano all'inglese, ${COPPIE.length} inglesi restano`, male.join(', '));
}

// ---------------------------------------------------------------- B. i motori e le anteprime
const mappa = [...(await chiedi('/sitemap.xml')).corpo.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITO, '') || '/');
verifica(mappa.length > 60, `la sitemap ha ${mappa.length} pagine`);
const GOOGLE = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const BING = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/143.0.0.0 Safari/537.36';
for (const [nome, testate] of [
  ['Google, che non dichiara una lingua', { 'User-Agent': GOOGLE }],
  ['un motore che si presenta come un browser in inglese', { ...persona(EN), 'User-Agent': BING }],
  ['l\'anteprima di un link, con una lingua ma senza navigare', { 'User-Agent': 'facebookexternalhit/1.1', 'Accept-Language': EN }],
]) {
  const male = await sbagliate(mappa, testate, resta);
  verifica(!male, `${nome}: nessun redirect`, male);
}
verifica((await chiedi('/prezzi')).corpo.includes(`hrefLang="x-default" href="${SITO}/en/pricing"`), 'a chi non cerca in italiano né in inglese Google propone la versione inglese');

// ---------------------------------------------------------------- C. da dove si arriva
for (const da of ['https://www.google.com/', 'https://www.google.it/', 'https://duckduckgo.com/', 'https://it.search.yahoo.com/', 'https://chatgpt.com/', 'https://www.perplexity.ai/']) {
  const male = [await sbagliate(italiane, persona(EN, da), resta), await sbagliate(inglesi, persona(IT, da), resta)].filter(Boolean);
  verifica(!male.length, `da ${new URL(da).host}: si apre il risultato scelto`, male.join(', '));
}
for (const da of ['https://www.linkedin.com/', 'https://t.co/abc', 'https://nongoogle.example/google.html']) {
  const male = [await sbagliate(italiane, persona(EN, da), (p) => inInglese.get(p)), await sbagliate(inglesi, persona(IT, da), (p) => inItaliano.get(p))].filter(Boolean);
  verifica(!male.length, `da ${new URL(da).host}: decide il browser`, male.join(', '));
}
verifica(!(await sbagliate(italiane, persona(EN, SITO + '/guide/drawdown'), resta)) && !(await sbagliate(inglesi, persona(IT, SITO + '/en/guides'), resta)),
         'dentro il sito i link non cambiano lingua');
const LEGALI = ['/termini', '/privacy', '/cookie', '/disclaimer', '/rischi'];
for (const da of LEGALI) {
  const male = [await sbagliate(italiane, persona(EN, SITO + da), (p) => inInglese.get(p)), await sbagliate(italiane, persona(IT, SITO + da), resta)].filter(Boolean);
  verifica(!male.length, `da ${da} si torna alla lingua del browser`, male.join(', '));
}

// ---------------------------------------------------------------- D. il resto
verifica(!(await sbagliate(LEGALI, persona(EN), resta)), 'le pagine legali restano in italiano, anche con un browser in inglese');
verifica((await chiedi('/prezzi?cancelled=1', persona(EN))).dove === '/en/pricing?cancelled=1', 'la query resta nell\'indirizzo');
const vecchio = await chiedi('/pricing?from=portal', persona(EN));
verifica(vecchio.stato === 308 && vecchio.dove === '/prezzi?from=portal', 'un vecchio indirizzo porta prima alla sua pagina');
verifica(!(await sbagliate(['/sign-in', '/docs/lyra-user-guide.pdf', '/robots.txt'], persona(EN), resta)), 'accesso, PDF e robots.txt non cambiano');

console.log(`\n${ok} controlli superati, ${fallite.length} falliti`);
process.exit(fallite.length ? 1 : 0);
