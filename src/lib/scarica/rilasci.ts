/**
 * Quali file scaricare: l'ultima versione di Lyra per Windows e per Linux.
 *
 * Le versioni sono le release pubbliche di github.com/Lyra-Capital/release.
 * In beta escono come pre-release, che `releases/latest` non mostra; e i due
 * sistemi si pubblicano anche in momenti diversi. Quindi si guardano tutte le
 * release e, per ogni sistema, si prende la versione più alta che ha il suo
 * file. L'ordine lo dà il numero di versione, non la data: release sullo
 * stesso commit arrivano da GitHub in un ordine qualsiasi.
 */
export type Sistema = 'windows' | 'linux';

export interface FileRilascio { versione: string; nome: string; url: string; byte: number; data: string | null }
export type Ultimi = Record<Sistema, FileRilascio | null>;

/** Una release come la dà l'API di GitHub, per ciò che serve qui. */
export interface Release {
  tag_name: string;
  draft?: boolean;
  published_at?: string | null;
  assets?: { name: string; size: number; browser_download_url: string; state?: string }[];
}

const FILE: Record<Sistema, RegExp> = { windows: /^lyra-setup.*\.exe$/i, linux: /^lyra.*\.AppImage$/i };

export const eSistema = (s: string): s is Sistema => s in FILE;

interface Versione { numeri: number[]; prova: (string | number)[] }

/** «v1.0.1-beta.28» → [1, 0, 1] e ['beta', 28]; null se non è una versione. */
function leggi(tag: string): Versione | null {
  const m = tag.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
  if (!m) return null;
  return { numeri: [+m[1], +m[2], +m[3]], prova: (m[4] ?? '').split('.').filter(Boolean).map((p) => (/^\d+$/.test(p) ? +p : p)) };
}

/** Come l'ordine di semver: 1.0.1-beta.9 < 1.0.1-beta.28 < 1.0.1. */
export function confronta(a: string, b: string): number {
  const x = leggi(a), y = leggi(b);
  if (!x || !y) return x ? 1 : y ? -1 : 0;
  for (let i = 0; i < 3; i++) if (x.numeri[i] !== y.numeri[i]) return x.numeri[i] - y.numeri[i];
  if (!x.prova.length || !y.prova.length) return y.prova.length - x.prova.length;
  for (let i = 0; i < Math.max(x.prova.length, y.prova.length); i++) {
    const p = x.prova[i], q = y.prova[i];
    if (p === q) continue;
    if (p === undefined || q === undefined) return p === undefined ? -1 : 1;
    if (typeof p === 'number' && typeof q === 'number') return p - q;
    if (typeof p !== typeof q) return typeof p === 'number' ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}

/** Le versioni valide, dalla più nuova. */
export const inOrdine = (tag: string[]): string[] => tag.filter((t) => leggi(t)).sort((a, b) => confronta(b, a));

/** Il file più nuovo per ogni sistema. */
export function ultimiDa(release: Release[]): Ultimi {
  const pubbliche = release.filter((r) => !r.draft && leggi(r.tag_name)).sort((a, b) => confronta(b.tag_name, a.tag_name));
  const trova = (sistema: Sistema): FileRilascio | null => {
    for (const r of pubbliche) {
      const f = r.assets?.find((a) => FILE[sistema].test(a.name) && (a.state ?? 'uploaded') === 'uploaded');
      if (f) return { versione: r.tag_name.replace(/^v/, ''), nome: f.name, url: f.browser_download_url, byte: f.size, data: r.published_at ?? null };
    }
    return null;
  };
  return { windows: trova('windows'), linux: trova('linux') };
}
