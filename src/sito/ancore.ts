/** I nomi italiani di prima delle viste: i vecchi link con quell'ancora portano ancora alla pagina giusta. */
const VECCHI_NOMI: Record<string, string> = {
  piattaforma: 'platform', motore: 'engine', mappa: 'map', protocollo: 'protocol', capitale: 'capital', 'per-gestori': 'for-managers',
  dati: 'data', prezzi: 'pricing', termini: 'terms', rischi: 'risks', documentazione: 'docs',
  'piattaforma-costruisci': 'platform-build', 'piattaforma-esegui': 'platform-run', 'piattaforma-portafoglio': 'platform-portfolio',
  'gestori-contatto': 'managers-contact',
};

/**
 * Un vecchio link alla home con l'ancora (`/#pricing`, `/#prezzi`) porta alla
 * pagina che oggi ha un indirizzo suo. L'elenco è in `data-ancore`, solo sulle
 * due home (content/sito/landing.ts).
 */
export function portaAllePagine(signal: AbortSignal): void {
  const mappa: Record<string, string> = JSON.parse(document.querySelector<HTMLElement>('[data-ancore]')?.dataset.ancore ?? '{}');
  const vai = () => {
    const ancora = decodeURIComponent(location.hash.slice(1));
    const dove = mappa[VECCHI_NOMI[ancora] ?? ancora];
    if (dove) location.replace(dove);
  };
  addEventListener('hashchange', vai, { signal });
  vai();
}
