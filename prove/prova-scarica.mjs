/**
 * prove/prova-scarica.mjs — il pulsante Scarica porta all'ultimo file
 * pubblicato per il sistema scelto (src/lib/scarica, /download/<sistema>,
 * /api/download).
 *
 *     npm run build                    (una volta, dopo ogni modifica)
 *     node prove/prova-scarica.mjs
 *
 * GitHub qui è finto (prove/githubFinto.mjs): nessuna richiesta a quello vero.
 *
 *   A. quale versione è la più nuova, e che cosa si prende per ogni sistema;
 *   B. il sito con l'API di GitHub che risponde;
 *   C. con l'API che rifiuta (il limite delle 60 richieste l'ora): il feed;
 *   D. con GitHub che non risponde, o risponde cose strane: la pagina delle release.
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { githubFinto, release } from './githubFinto.mjs';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const PAGINA = 'https://github.com/Lyra-Capital/release/releases';

let ok = 0;
const fallite = [];
function verifica(cond, testo, dettaglio = '') {
  if (cond) { ok++; console.log('  OK   ' + testo); }
  else { fallite.push(testo); console.log('  FAIL ' + testo + (dettaglio ? '  ' + dettaglio : '')); }
}

// ---------------------------------------------------------------- A. la scelta
console.log('\nA. Quale versione, per quale sistema');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-prova-scarica-'));
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc', { paths: [RADICE] }), path.join(RADICE, 'src/lib/scarica/rilasci.ts'),
  '--outDir', OUT, '--target', 'ES2022', '--module', 'commonjs'], { cwd: OUT, stdio: 'inherit' });
const { inOrdine, ultimiDa } = require(path.join(OUT, 'rilasci.js'));
verifica(inOrdine(['v1.0.1-beta.9', 'v1.0.1-beta.28', 'v1.0.0', 'nightly', 'v1.0.1', 'v1.0.1-beta.3']).join(' ')
         === 'v1.0.1 v1.0.1-beta.28 v1.0.1-beta.9 v1.0.1-beta.3 v1.0.0', 'beta.28 viene dopo beta.9, e la 1.0.1 dopo tutte le sue beta');
const comeApi = (r) => ({ tag_name: 'v' + r.versione, draft: r.draft, published_at: null,
  assets: r.file.map(([name, size]) => ({ name, size, state: 'uploaded', browser_download_url: `https://x/${r.versione}/${name}` })) });
const nomi = (rr) => { const u = ultimiDa(rr.map(comeApi)); return [u.windows?.nome, u.linux?.nome].join(' '); };
verifica(nomi([release('1.0.1-beta.9'), release('1.0.1-beta.30'), release('1.0.1-beta.28')]) === 'Lyra-Setup-1.0.1-beta.30.exe Lyra-1.0.1-beta.30.AppImage',
         'conta il numero di versione, non l\'ordine in cui GitHub le elenca');
verifica(nomi([release('1.0.2', ['windows']), release('1.0.1')]) === 'Lyra-Setup-1.0.2.exe Lyra-1.0.1.AppImage',
         'una versione uscita solo per Windows: chi ha Linux prende l\'ultima che ha il suo file');
verifica(nomi([release('1.0.3', undefined, { draft: true }), release('1.0.1')]) === 'Lyra-Setup-1.0.1.exe Lyra-1.0.1.AppImage', 'una bozza non si prende');
verifica(nomi([]) === ' ', 'senza release, niente');
fs.rmSync(OUT, { recursive: true, force: true });

// ---------------------------------------------------------------- il sito con un GitHub finto
const ascolta = (s) => new Promise((f) => s.listen(0, '127.0.0.1', () => f(s.address().port)));
const libera = async () => { const s = http.createServer(); const p = await ascolta(s); await new Promise((f) => s.close(f)); return p; };
const next = path.join(path.dirname(require.resolve('next/package.json')), 'dist/bin/next');
const accesi = new Set();
process.on('exit', () => accesi.forEach((s) => s.kill()));

/** Il sito compilato, che crede che `finto` sia GitHub; `usa` riceve chi fa le richieste. */
async function conGitHub(prepara, usa) {
  const finto = githubFinto();
  prepara(finto.stato);
  const web = `http://127.0.0.1:${await ascolta(finto.server)}`, porta = await libera();
  const sito = spawn(process.execPath, [next, 'start', '-p', String(porta), '-H', '127.0.0.1'],
                     { cwd: RADICE, stdio: 'ignore', env: { ...process.env, LYRA_GITHUB_API: web + '/api', LYRA_GITHUB_WEB: web } });
  accesi.add(sito);
  const chiedi = (p) => fetch(`http://127.0.0.1:${porta}${p}`, { redirect: 'manual' });
  for (let i = 0; ; i++) { try { await chiedi('/robots.txt'); break; } catch (e) { if (i > 80) throw e; await new Promise((f) => setTimeout(f, 250)); } }
  try { await usa({ chiedi, stato: finto.stato, file: (v, nome) => `${web}/Lyra-Capital/release/releases/download/v${v}/${nome}` }); }
  finally { sito.kill(); accesi.delete(sito); finto.server.closeAllConnections(); await new Promise((f) => finto.server.close(f)); }
}
const dove = async (chiedi, p) => { const r = await chiedi(p); return `${r.status} ${r.headers.get('location')}`; };

console.log('\nB. L\'API di GitHub risponde');
await conGitHub(() => {}, async ({ chiedi, stato, file }) => {
  verifica(await dove(chiedi, '/download/windows') === `302 ${file('1.0.1-beta.30', 'Lyra-Setup-1.0.1-beta.30.exe')}`, '/download/windows porta all\'installer più nuovo');
  verifica(await dove(chiedi, '/download/linux') === `302 ${file('1.0.1-beta.30', 'Lyra-1.0.1-beta.30.AppImage')}`, '/download/linux all\'AppImage più nuova');
  const r = await chiedi('/api/download'), u = await r.json();
  verifica(r.status === 200 && u.windows.versione === '1.0.1-beta.30' && u.linux.byte === 340 * 1048576, '/api/download dice versione e peso', JSON.stringify(u));
  verifica(stato.chiamate.length === 1, 'tre richieste al sito, una sola a GitHub: la risposta si tiene', JSON.stringify(stato.chiamate));
  const mac = await chiedi('/download/mac');
  verifica(mac.status === 404, 'un sistema che non c\'è: 404');
  const testa = await chiedi('/download/windows');
  verifica(testa.headers.get('cache-control') === 'no-store', 'il rimando non si tiene in memoria: domani può portare a un altro file');
});

console.log('\nC. L\'API rifiuta: la strada che usa l\'app per aggiornarsi');
await conGitHub((s) => { s.api = 403; s.release = [release('1.0.1-beta.9'), release('1.0.1-beta.31', ['windows']), release('1.0.1-beta.30')]; }, async ({ chiedi, file }) => {
  verifica(await dove(chiedi, '/download/windows') === `302 ${file('1.0.1-beta.31', 'Lyra-Setup-1.0.1-beta.31.exe')}`, 'Windows: la beta.31');
  verifica(await dove(chiedi, '/download/linux') === `302 ${file('1.0.1-beta.30', 'Lyra-1.0.1-beta.30.AppImage')}`, 'Linux: la beta.30, perché la 31 non ha il suo file');
  const u = await (await chiedi('/api/download')).json();
  verifica(u.windows.byte === 241 * 1048576, 'anche il peso', JSON.stringify(u));
});

console.log('\nD. GitHub non risponde, o risponde cose strane');
await conGitHub((s) => { s.api = 500; s.feed = 500; }, async ({ chiedi }) => {
  verifica(await dove(chiedi, '/download/windows') === `302 ${PAGINA}`, 'il pulsante porta alla pagina delle release');
  verifica((await chiedi('/api/download')).status === 502, 'e il menu resta senza versione');
});
await conGitHub((s) => { s.altrove = 'https://esempio.test/'; }, async ({ chiedi }) => {
  verifica(await dove(chiedi, '/download/windows') === `302 ${PAGINA}`, 'un file che sta in un altro posto non si segue');
});

console.log(`\n${ok} controlli superati, ${fallite.length} falliti`);
process.exit(fallite.length ? 1 : 0);
