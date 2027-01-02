import { inInglese } from './indirizzi';
import type { Lingua } from './lingua';
import { markupCornice, markupVista } from './markup';
import { PAGINE, paginaDiVista, type Pagina } from './pagine';
import { PAGINE_EN } from './pagineEn';

/**
 * Le pagine del sito, composte al build: la cornice (intestazione, piè di
 * pagina, modulo della beta) e le viste di quella pagina, nell'ordine.
 *
 * Nel markup un link a un'altra vista si scrive con il suo nome, `#pricing`:
 * qui diventa l'indirizzo vero (`/prezzi`, o `/en/pricing` nelle pagine
 * inglesi), e un link a un punto di un'altra pagina (`#platform-build`)
 * diventa `/piattaforma#platform-build`. Le ancore della pagina stessa e
 * quelle che non sono viste (`#beta`, `#contenuto`) restano come sono.
 */

const VISTE: string[] = PAGINE.flatMap((p) => p.sezioni);

/* Ogni id di ogni vista, per sapere in che pagina sta un'ancora. */
const VISTA_DI_ID = new Map<string, string>();
for (const vista of VISTE) for (const m of markupVista(vista, 'it').matchAll(/\sid="([^"]+)"/g)) VISTA_DI_ID.set(m[1], vista);

/** La pagina di una vista nella lingua chiesta; quella italiana se in inglese non c'è (le pagine legali). */
const paginaIn = (lingua: Lingua, vista: string): Pagina | undefined =>
  (lingua === 'en' && PAGINE_EN.find((p) => p.sezioni.includes(vista))) || paginaDiVista(vista);

/** L'indirizzo di una vista: la sua pagina, o il punto della pagina se ne ha un'altra davanti (la mappa, in /motore). */
const indirizzoDi = (pagina: Pagina, vista: string): string => pagina.percorso + (pagina.sezioni[0] === vista ? '' : '#' + vista);

/** L'indirizzo a cui porta `#ancora` vista da `corrente`, o null se resta un'ancora. */
function destinazione(ancora: string, lingua: Lingua, corrente?: Pagina): string | null {
  if (VISTE.includes(ancora)) {
    const sua = paginaIn(lingua, ancora);
    return sua ? indirizzoDi(sua, ancora) : null;
  }
  const vista = VISTA_DI_ID.get(ancora);
  const pagina = vista && paginaIn(lingua, vista);
  return !pagina || pagina === corrente ? null : pagina.percorso + '#' + ancora;
}

/** Lo stesso punto della pagina inglese, se la pagina c'è anche in inglese. */
const versoInglese = (dove: string): string => dove.replace(/^[^#]+/, (percorso) => inInglese(percorso) ?? percorso);

function riscriviLink(markup: string, lingua: Lingua, corrente?: Pagina): string {
  const conPagine = markup.replace(/href="#([^"]+)"/g, (tutto, ancora: string) => {
    const dove = destinazione(ancora, lingua, corrente);
    return dove ? `href="${dove}"` : tutto;
  });
  if (lingua === 'it') return conPagine;
  return conPagine.replace(/href="(\/[^"]*)"/g, (_, dove: string) => `href="${versoInglese(dove)}"`);
}

/** Nell'intestazione e nel menu, la voce della pagina in cui si è. */
const conPaginaCorrente = (markup: string, percorso?: string): string =>
  percorso ? markup.replaceAll(`<a href="${percorso}">`, `<a href="${percorso}" aria-current="page">`) : markup;

/** Un prezzo non va a capo prima della sua valuta: «199,95 $», «8.000 €». */
const conValutaUnita = (markup: string): string => markup.replace(/(\d) (?=[€$])/g, '$1\u00a0');

/** La cornice del sito intorno a una vista. `percorso` è l'indirizzo della pagina. */
function componi(viste: string, lingua: Lingua, percorso?: string): string {
  const cornice = (pezzo: 'testata' | 'piede' | 'beta') => riscriviLink(markupCornice(pezzo, lingua), lingua);
  return conPaginaCorrente(cornice('testata'), percorso) + conValutaUnita(viste) + cornice('piede') + cornice('beta');
}

/** Una vista dopo la prima: l'id a cui portano i link, e il titolo di secondo livello, perché la pagina ne abbia uno solo di primo. */
const comeSeguito = (markup: string, vista: string): string => `<div id="${vista}">${markup.replace(/<(\/?)h1\b/g, '<$1h2')}</div>`;

/** Il markup completo di una pagina: cornice e le sole viste sue. */
export function markupDi(pagina: Pagina): string {
  const lingua = pagina.lingua ?? 'it';
  const viste = pagina.sezioni.map((v, i) => {
    const m = riscriviLink(markupVista(v, lingua), lingua, pagina);
    return i ? comeSeguito(m, v) : m;
  });
  return componi(viste.join('\n'), lingua, pagina.percorso);
}

/** La cornice del sito intorno a una pagina che non sta in `viste/` (guide e confronti). */
export const conCornice = (vista: string, lingua: Lingua = 'it', percorso?: string): string => componi(riscriviLink(vista, lingua), lingua, percorso);

/**
 * Per i vecchi link con l'ancora (`lyra-capital.it/#pricing`, già condivisi o
 * nei segnalibri): ancora → indirizzo. Lo legge src/sito/ancore.ts sulle due
 * home, e porta alla pagina giusta. Anche per la home inglese, dove quei link
 * arrivano con un browser in inglese.
 */
export const VECCHIE_ANCORE: Record<Lingua, Record<string, string>> = (() => {
  const mappa: Record<string, string> = {};
  for (const vista of VISTE) { const p = paginaDiVista(vista)!; if (p.percorso !== '/') mappa[vista] = indirizzoDi(p, vista); }
  for (const [id, vista] of VISTA_DI_ID) { const p = paginaDiVista(vista)!; if (p.percorso !== '/') mappa[id] = p.percorso + '#' + id; }
  return { it: mappa, en: Object.fromEntries(Object.entries(mappa).map(([ancora, dove]) => [ancora, versoInglese(dove)])) };
})();
