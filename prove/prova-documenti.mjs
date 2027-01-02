/**
 * prove/prova-documenti.mjs — la pagina Documentazione nelle due lingue
 * (src/content/documenti.ts, l'elenco src/content/documenti.json e i file in
 * public/docs che il repository della documentazione scrive con `make sito`) e
 * i rimandi degli articoli ai capitoli delle guide (src/content/capitoli.ts).
 *
 *     node prove/prova-documenti.mjs
 *
 * Il modulo TypeScript si compila con il tsc del progetto in una cartella
 * temporanea, come in prova-catalogo.mjs.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-prova-documenti-'));
const require = createRequire(import.meta.url);

let ok = 0;
const fallite = [];
function verifica(cond, testo, dettaglio = '') {
  if (cond) { ok++; console.log('  OK   ' + testo); }
  else { fallite.push(testo); console.log('  FAIL ' + testo + (dettaglio ? '  ' + dettaglio : '')); }
}
function errore(fn) {
  try { fn(); return ''; } catch (e) { return String(e.message || e); }
}

// ---------------------------------------------------------------- compilazione
const conf = {
  compilerOptions: {
    target: 'ES2020', module: 'commonjs', moduleResolution: 'node', strict: true,
    esModuleInterop: true, resolveJsonModule: true, skipLibCheck: true, outDir: OUT, rootDir: path.join(RADICE, 'src'),
    types: ['node'], typeRoots: [path.join(RADICE, 'node_modules', '@types')],
  },
  files: ['documenti.ts', 'capitoli.ts', 'sito/guide/indice.ts', 'sito/en/guides/indice.ts']
    .map((f) => path.join(RADICE, 'src', 'content', f)),
};
fs.writeFileSync(path.join(OUT, 'tsconfig.json'), JSON.stringify(conf));
execFileSync(process.execPath,
             [require.resolve('typescript/bin/tsc', { paths: [RADICE] }), '-p', path.join(OUT, 'tsconfig.json')],
             { stdio: 'inherit' });
const modulo = (nome) => require(path.join(OUT, 'content', nome));
const doc = modulo('documenti.js');

// ---------------------------------------------------------------- numeri
verifica(doc.intero(3065) === '3.065' && doc.intero(93) === '93', 'interi all\'italiana');
verifica(doc.peso(933303) === '911 kB' && doc.peso(21924165) === '20,9 MB' && doc.peso(300) === '1 kB',
         'pesi all\'italiana', [doc.peso(933303), doc.peso(21924165), doc.peso(300)].join(' / '));

// ---------------------------------------------------------------- la pagina vera
const elenco = doc.leggiElenco(RADICE);
const sito = (f) => fs.readFileSync(path.join(RADICE, 'src', 'content', 'sito', f), 'utf8');
const vista = sito('viste/docs.html');
const esiste = (f) => fs.existsSync(path.join(RADICE, 'public', f));
const pagina = doc.riempiDocumenti(vista, 'it', elenco, esiste);
verifica(!pagina.includes('<!--@DOC-'), 'nessun segnaposto resta nella pagina');
const avvisi = [];
const avvisa = console.warn;
console.warn = (x) => avvisi.push(x);
const inglese = doc.riempiDocumenti(vista, 'en', elenco, esiste);
console.warn = avvisa;
verifica(!inglese.includes('<!--@DOC-') && !avvisi.length, 'e in inglese non manca nessuna traduzione', avvisi.join(' / '));
const tutti = [elenco.guidaUtente, ...elenco.guide, ...elenco.agente, elenco.pacchettoAgente];
verifica(tutti.every((f) => esiste(f.file)), `i ${tutti.length} file dell'elenco sono in public/`);
verifica(tutti.every((f) => fs.statSync(path.join(RADICE, 'public', f.file)).size === f.byte),
         'con la dimensione che l\'elenco dice');
verifica(tutti.every((f) => pagina.includes(`href="${f.file}"`)), 'ogni file ha il suo link nella pagina');
verifica(elenco.agente.every((a) => pagina.includes(`href="${a.file}" download="${path.basename(a.percorso)}"`)),
         'i Markdown si scaricano con il loro nome');
verifica(elenco.guide.length === 4 && elenco.agente.length >= 8, 'quattro guide e almeno otto Markdown');
verifica(['cornice/piede.html', 'cornice/testata.html'].every((f) => sito(f).includes('<a href="#docs">Documentazione</a>')
         && !sito(f).includes('lyra-user-guide.pdf')),
         'l\'intestazione e il piè di pagina portano alla pagina, non al PDF');
verifica(/class="menu-altre"[\s\S]*?href="#docs"[\s\S]*?<\/nav>/.test(sito('cornice/testata.html')), 'e anche il menu del telefono');

// ---------------------------------------------------------------- errori che fermano la build
const manca = elenco.agente[0].file;
verifica(errore(() => doc.riempiDocumenti(vista, 'it', elenco, (f) => f !== manca)).includes(manca),
         'un file che manca in public/ ferma la build e dice quale');
verifica(/compare 2 volte/.test(errore(() => doc.riempiDocumenti(vista + '<!--@DOC-GUIDE-->', 'it', elenco, esiste))),
         'un segnaposto doppio ferma la build');
verifica(/compare 0 volte/.test(errore(() => doc.riempiDocumenti(vista.replace('<!--@DOC-AGENTE-->', ''), 'it', elenco, esiste))),
         'un segnaposto che manca ferma la build');
const fuori = { ...elenco, pacchettoAgente: { file: '/altro/x.zip', byte: 1 } };
verifica(/fuori da \/docs\//.test(errore(() => doc.riempiDocumenti(vista, 'it', fuori, () => true))),
         'un file fuori da /docs/ ferma la build');
const conHtml = { ...elenco, guide: [{ ...elenco.guide[0], titolo: 'A <b>&</b> "B"' }, ...elenco.guide.slice(1)] };
verifica(doc.riempiDocumenti(vista, 'it', conHtml, () => true).includes('A &lt;b&gt;&amp;&lt;/b&gt; &quot;B&quot;'),
         'i testi dell\'elenco entrano nella pagina come testo, non come HTML');

// ---------------------------------------------------------------- i rimandi degli articoli ai capitoli
const { trovaCapitolo } = modulo('capitoli.js');
const articoli = [modulo('sito/guide/indice.js').GUIDE, modulo('sito/en/guides/indice.js').GUIDES]
  .flatMap((r) => r.temi.flatMap((t) => t.articoli)).filter((g) => g.manuale);
const persi = articoli.map((g) => errore(() => trovaCapitolo(g.manuale.guida, g.manuale.capitolo, elenco))).filter(Boolean);
verifica(articoli.length === 24 && !persi.length, `i ${articoli.length} rimandi degli articoli trovano il loro capitolo`, persi.join(' / '));
const pdf = [elenco.guidaUtente, ...elenco.guide];
verifica(pdf.every((g) => Object.values(g.capitoli).every((p) => p >= 1 && p <= g.pagine)), 'ogni capitolo sta in una pagina del suo PDF');
const spostata = { ...elenco, guidaUtente: { ...elenco.guidaUtente, capitoli: { '7.2 The kill-switch': 99, '7.3 Journal': 100, '8.1 Journal': 110 } } };
const capitolo = trovaCapitolo('User guide', 'The kill-switch', spostata);
verifica(capitolo.numero === '7.2' && capitolo.url === '/docs/lyra-user-guide.pdf#page=99', 'se la guida cambia, numero e pagina cambiano con lei');
verifica(/compare 0 volte/.test(errore(() => trovaCapitolo('User guide', 'Retrainings', spostata)))
         && /compare 2 volte/.test(errore(() => trovaCapitolo('User guide', 'Journal', spostata)))
         && /compare 0 volte/.test(errore(() => trovaCapitolo('Altra guida', 'Journal', spostata))),
         'un titolo che non c\'e\' piu\', o c\'e\' due volte, ferma la build');

fs.rmSync(OUT, { recursive: true, force: true });
console.log(`\n${ok} controlli superati, ${fallite.length} falliti`);
process.exit(fallite.length ? 1 : 0);
