import { COLLEGAMENTI } from '@/content/sito/collegamenti';
import { eSistema, inOrdine, ultimiDa, type FileRilascio, type Release, type Sistema, type Ultimi } from './rilasci';

/**
 * Da dove il sito sa qual è l'ultima versione: l'elenco delle release di
 * GitHub, chiesto dal server e tenuto cinque minuti.
 *
 * Senza credenziali l'API di GitHub accetta 60 richieste l'ora per indirizzo,
 * e su Vercel lo stesso indirizzo lo usano anche altri siti. Se dice di no si
 * passa alla strada che usa l'app per aggiornarsi, che limiti non ne ha: il
 * feed delle release e, per ognuna, il file `latest.yml` che nomina
 * l'installer.
 */
const DEPOSITO = 'Lyra-Capital/release';
// Le prove mettono un GitHub finto al posto di quello vero (prove/prova-scarica.mjs).
const WEB = (process.env.LYRA_GITHUB_WEB || 'https://github.com').replace(/\/+$/, '');
const API = (process.env.LYRA_GITHUB_API || 'https://api.github.com').replace(/\/+$/, '');
const TIENI = 300;
const ELENCO: Record<Sistema, string> = { windows: 'latest.yml', linux: 'latest-linux.yml' };

const chiedi = (url: string, accetta: string): Promise<Response> =>
  fetch(url, { headers: { Accept: accetta, 'User-Agent': 'lyra-capital.it' }, next: { revalidate: TIENI }, signal: AbortSignal.timeout(8000) });

async function dallApi(): Promise<Ultimi> {
  const r = await chiedi(`${API}/repos/${DEPOSITO}/releases?per_page=100`, 'application/vnd.github+json');
  if (!r.ok) throw new Error(`GitHub API: ${r.status}`);
  return ultimiDa((await r.json()) as Release[]);
}

/** Il file nominato in un latest.yml: le prime righe `path:` e `size:`. */
async function daElenco(tag: string, sistema: Sistema): Promise<FileRilascio | null> {
  const cartella = `${WEB}/${DEPOSITO}/releases/download/${encodeURIComponent(tag)}/`;
  const r = await chiedi(cartella + ELENCO[sistema], 'text/yaml').catch(() => null);
  if (!r?.ok) return null;
  const testo = await r.text();
  const nome = testo.match(/^path:\s*['"]?([^'"\r\n]+)/m)?.[1].trim();
  if (!nome || nome.includes('/')) return null;
  return { versione: tag.replace(/^v/, ''), nome, url: cartella + encodeURIComponent(nome), byte: Number(testo.match(/\bsize:\s*(\d+)/)?.[1] ?? 0), data: testo.match(/^releaseDate:\s*['"]?([^'"\r\n]+)/m)?.[1] ?? null };
}

async function dalFeed(): Promise<Ultimi> {
  const r = await chiedi(`${WEB}/${DEPOSITO}/releases.atom`, 'application/atom+xml');
  if (!r.ok) throw new Error(`feed delle release: ${r.status}`);
  const tag = inOrdine([...(await r.text()).matchAll(/\/releases\/tag\/([^"<\s]+)/g)].map((m) => decodeURIComponent(m[1])));
  const trova = async (sistema: Sistema) => {
    for (const t of new Set(tag)) { const f = await daElenco(t, sistema); if (f) return f; }
    return null;
  };
  const [windows, linux] = await Promise.all([trova('windows'), trova('linux')]);
  return { windows, linux };
}

const vuoti = (u: Ultimi): boolean => !u.windows && !u.linux;

/** Gli ultimi file, o null se GitHub non risponde in nessuno dei due modi. */
export async function ultimiRilasci(): Promise<Ultimi | null> {
  const api = await dallApi().catch(() => null);
  if (api && !vuoti(api)) return api;
  return dalFeed().catch(() => api);
}

/** Dove mandare chi scarica: il file, o la pagina delle release se il file non si trova. */
export async function indirizzoPer(sistema: string): Promise<string | null> {
  if (!eSistema(sistema)) return null;
  const url = (await ultimiRilasci())?.[sistema]?.url;
  // Solo file di quel deposito: una risposta strana non deve poter mandare altrove.
  return url?.startsWith(`${WEB}/${DEPOSITO}/releases/download/`) ? url : COLLEGAMENTI.rilasci;
}
