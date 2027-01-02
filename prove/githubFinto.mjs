/**
 * Un GitHub finto per le prove del download (prova-scarica.mjs) e per
 * provare il sito in locale senza interrogare quello vero.
 *
 *     node prove/githubFinto.mjs 4399
 *     LYRA_GITHUB_API=http://127.0.0.1:4399/api LYRA_GITHUB_WEB=http://127.0.0.1:4399 npx next start
 *
 * `stato` si cambia durante la prova: quali release ci sono, se l'API o il
 * feed si rifiutano di rispondere, e `altrove`, un altro sito da cui l'API dice
 * che si scaricano i file.
 */
import http from 'node:http';
import { pathToFileURL } from 'node:url';

const DEPOSITO = 'Lyra-Capital/release';
const MB = 1048576;

/** Una release con i file dei sistemi indicati, come le pubblica release.py. */
export function release(versione, sistemi = ['windows', 'linux'], altro = {}) {
  const file = [];
  if (sistemi.includes('windows')) file.push([`Lyra-Setup-${versione}.exe`, 241 * MB], [`Lyra-Setup-${versione}.exe.blockmap`, 260000], ['latest.yml', 400]);
  if (sistemi.includes('linux')) file.push([`Lyra-${versione}.AppImage`, 340 * MB], ['latest-linux.yml', 400]);
  return { versione, file, prerelease: true, draft: false, ...altro };
}

export function githubFinto() {
  const stato = { release: [release('1.0.1-beta.9'), release('1.0.1-beta.30'), release('1.0.1-beta.28')], api: 200, feed: 200, chiamate: [] };
  const server = http.createServer((req, res) => {
    const base = `http://${req.headers.host}`;
    const url = new URL(req.url, base);
    stato.chiamate.push(url.pathname);
    const rispondi = (codice, tipo, corpo) => { res.writeHead(codice, { 'Content-Type': tipo }); res.end(corpo); };
    const scarica = (r, nome) => `${stato.altrove ?? base}/${DEPOSITO}/releases/download/v${r.versione}/${nome}`;
    if (url.pathname === `/api/repos/${DEPOSITO}/releases`) {
      if (stato.api !== 200) return rispondi(stato.api, 'application/json', '{"message":"API rate limit exceeded"}');
      return rispondi(200, 'application/json', JSON.stringify(stato.release.map((r) => ({
        tag_name: 'v' + r.versione, draft: r.draft, prerelease: r.prerelease, published_at: '2027-01-01T10:00:00Z',
        assets: r.file.map(([name, size]) => ({ name, size, state: 'uploaded', browser_download_url: scarica(r, name) })),
      }))));
    }
    if (url.pathname === `/${DEPOSITO}/releases.atom`) {
      if (stato.feed !== 200) return rispondi(stato.feed, 'text/plain', 'no');
      return rispondi(200, 'application/atom+xml', `<feed>${stato.release.filter((r) => !r.draft).map((r) => `<entry><link rel="alternate" type="text/html" href="https://github.com/${DEPOSITO}/releases/tag/v${r.versione}"/></entry>`).join('')}</feed>`);
    }
    const m = url.pathname.match(/\/releases\/download\/v([^/]+)\/(.+)$/);
    const r = m && stato.release.find((x) => x.versione === decodeURIComponent(m[1]));
    const nome = m && decodeURIComponent(m[2]);
    if (r?.file.some(([n]) => n === nome)) {
      if (!nome.endsWith('.yml')) return rispondi(200, 'application/octet-stream', 'file');
      const [pacchetto, peso] = r.file.find(([n]) => (nome === 'latest.yml' ? n.endsWith('.exe') : n.endsWith('.AppImage')));
      return rispondi(200, 'text/yaml', `version: ${r.versione}\nfiles:\n  - url: ${pacchetto}\n    sha512: x\n    size: ${peso}\npath: ${pacchetto}\nsha512: x\nreleaseDate: '2027-01-01T10:00:00.000Z'\n`);
    }
    rispondi(404, 'text/plain', 'Not Found');
  });
  return { stato, server };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const porta = Number(process.argv[2] || 4399);
  githubFinto().server.listen(porta, '127.0.0.1', () => console.log(`GitHub finto su http://127.0.0.1:${porta}`));
}
