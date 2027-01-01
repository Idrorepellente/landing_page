import { html as completa } from '@/content/capital';
import { inInglese, traduzioniDi } from './indirizzi';
import type { Lingua } from './lingua';
import { PAGINE, paginaDiVista, type Pagina } from './pagine';
import { PAGINE_EN } from './pagineEn';

/**
 * capital.html diviso per pagina, al build.
 *
 * Il file resta uno solo, come lo scrive chi disegna il sito: intestazione,
 * menu, le viste `<section class="pagina" data-route="…">` una dopo l'altra,
 * piè di pagina e modulo della beta. Qui si separano la cornice comune e le
 * viste, e ogni pagina riceve la cornice con le sole viste sue.
 *
 * I link interni `#pricing` diventano indirizzi veri (`/prezzi`); un link a
 * un elemento di un'altra pagina (`#platform-build`) diventa `/piattaforma#platform-build`.
 * I link che restano ancore (`#beta`, `#main`, `#` dei segnaposto) non cambiano.
 *
 * Le pagine inglesi si fanno allo stesso modo dal markup tradotto, con i link
 * verso le pagine inglesi. `<!--@LINGUA-->` diventa il link all'altra lingua.
 */

const APRE = /<section class="pagina" data-route="([^"]+)"[^>]*>/g;

/** Dove finisce la <section> che comincia in `da`, contando quelle annidate. */
function fineSezione(s: string, da: number): number {
  const tag = /<section\b|<\/section>/g;
  tag.lastIndex = da;
  let livello = 0;
  for (let m = tag.exec(s); m; m = tag.exec(s)) {
    livello += m[0] === '</section>' ? -1 : 1;
    if (livello === 0) return m.index + m[0].length;
  }
  throw new Error('capital.html: sezione senza chiusura a ' + da);
}

interface Diviso { prima: string; dopo: string; viste: Map<string, string>; }

function dividi(s: string): Diviso {
  const aperture = [...s.matchAll(APRE)];
  if (!aperture.length) throw new Error('capital.html: nessuna vista');
  const viste = new Map<string, string>();
  let fine = 0;
  for (const m of aperture) {
    const da = m.index!, a = fineSezione(s, da);
    viste.set(m[1], s.slice(da, a));
    fine = a;
  }
  return { prima: s.slice(0, aperture[0].index), dopo: s.slice(fine), viste };
}

const DIVISO: Record<Lingua, Diviso> = { it: dividi(completa.it), en: dividi(completa.en) };

/* Ogni id di ogni vista, per sapere in che pagina sta un'ancora. */
const VISTA_DI_ID = new Map<string, string>();
for (const [vista, markup] of DIVISO.it.viste) for (const m of markup.matchAll(/\sid="([^"]+)"/g)) VISTA_DI_ID.set(m[1], vista);

/** La pagina di una vista nella lingua chiesta; quella italiana se in inglese non c'è (le pagine legali). */
const paginaIn = (lingua: Lingua, vista: string): Pagina | undefined =>
  (lingua === 'en' && PAGINE_EN.find((p) => p.sezioni.includes(vista))) || paginaDiVista(vista);

/** L'indirizzo di una vista: la sua pagina, o il punto della pagina se ne ha un'altra davanti (la mappa, in /motore). */
const indirizzoDi = (pagina: Pagina, vista: string): string => pagina.percorso + (pagina.sezioni[0] === vista ? '' : '#' + vista);

/** L'indirizzo a cui porta `#ancora` vista da `corrente`, o null se resta un'ancora. */
function destinazione(ancora: string, lingua: Lingua, corrente?: Pagina): string | null {
  if (DIVISO.it.viste.has(ancora)) {
    const sua = paginaIn(lingua, ancora);
    return sua ? indirizzoDi(sua, ancora) : null;
  }
  const vista = VISTA_DI_ID.get(ancora);
  if (!vista) return null;
  const pagina = paginaIn(lingua, vista);
  if (!pagina || pagina === corrente) return null;
  return pagina.percorso + '#' + ancora;
}

function riscriviLink(markup: string, lingua: Lingua, corrente?: Pagina): string {
  const conPagine = markup.replace(/href="#([^"]+)"/g, (tutto, ancora: string) => {
    const dove = destinazione(ancora, lingua, corrente);
    return dove ? `href="${dove}"` : tutto;
  });
  if (lingua === 'it') return conPagine;
  return conPagine.replace(/href="(\/[^"#]*)(#[^"]*)?"/g, (_, percorso: string, ancora = '') => `href="${inInglese(percorso) ?? percorso}${ancora}"`);
}

/** Il link alla stessa pagina nell'altra lingua; alla home inglese, dalle pagine che ci sono solo in italiano. */
function cambiaLingua(percorso: string, lingua: Lingua): string {
  const traduzioni = traduzioniDi(percorso);
  return lingua === 'en'
    ? `<a class="cambia-lingua" href="${traduzioni?.it ?? '/'}" hreflang="it" lang="it" aria-label="Versione italiana">IT</a>`
    : `<a class="cambia-lingua" href="${traduzioni?.en ?? '/en'}" hreflang="en" lang="en" aria-label="English version">EN</a>`;
}

/** Cornice intorno a delle viste, con i link e il cambio di lingua a posto. */
function componi(viste: string, lingua: Lingua, percorso: string, pagina?: Pagina): string {
  const { prima, dopo } = DIVISO[lingua];
  const link = cambiaLingua(percorso, lingua);
  const conLink = (s: string) => riscriviLink(s, lingua, pagina).replaceAll('<!--@LINGUA-->', link);
  return conLink(prima) + (pagina ? riscriviLink(viste, lingua, pagina) : viste) + conLink(dopo);
}

/** Le viste di una pagina sono visibili da subito: nessun `hidden`. */
const visibile = (markup: string) => markup.replace(/^(<section class="pagina"[^>]*?)\s+hidden(?=[\s>])/, '$1');

/** landing.js scrive data-title-it (o -en) nel titolo della scheda: dev'essere quello della pagina, o Google ne legge uno più corto. */
const conTitolo = (markup: string, p: Pagina): string =>
  markup.replace(/^<section class="pagina"[^>]*>/, (apre) => apre.replace(/( data-title-(?:it|en)=")[^"]*/g, (_, nome: string) => nome + p.titolo.replace(/&/g, '&amp;').replace(/"/g, '&quot;')));

/** Una vista dopo la prima: l'id a cui portano i link, e il titolo di secondo livello, perché la pagina ne abbia uno solo di primo. */
const comeSeguito = (markup: string, vista: string): string =>
  markup.replace('<section class="pagina"', `<section class="pagina" id="${vista}"`).replace(/<(\/?)h1\b/g, '<$1h2');

/** Il markup completo di una pagina: cornice e le sole viste sue. */
export function markupDi(pagina: Pagina): string {
  const lingua = pagina.lingua ?? 'it';
  const viste = pagina.sezioni.map((v, i) => {
    const m = DIVISO[lingua].viste.get(v);
    if (!m) throw new Error('capital.html: manca la vista ' + v);
    const pronta = conTitolo(visibile(m), pagina);
    return i ? comeSeguito(pronta, v) : pronta;
  });
  return componi(viste.join('\n'), lingua, pagina.percorso, pagina);
}

/** La cornice della landing intorno a una vista che non sta in capital.html (le guide). */
export const conCornice = (vista: string, percorso: string, lingua: Lingua = 'it'): string => componi(vista, lingua, percorso);

/**
 * Per i vecchi link con l'ancora (`lyra-capital.it/#pricing`, già condivisi o
 * nei segnalibri): ancora → indirizzo. landing.js lo legge e porta alla
 * pagina giusta. Solo le viste e gli id a cui puntano i link del sito.
 */
export const VECCHIE_ANCORE: Record<string, string> = (() => {
  const mappa: Record<string, string> = {};
  for (const [vista] of DIVISO.it.viste) { const p = paginaDiVista(vista); if (p && p.percorso !== '/') mappa[vista] = indirizzoDi(p, vista); }
  for (const m of completa.it.matchAll(/href="#([^"]+)"/g)) {
    const vista = VISTA_DI_ID.get(m[1]), p = vista && paginaDiVista(vista);
    if (p && p.percorso !== '/') mappa[m[1]] = p.percorso + '#' + m[1];
  }
  return mappa;
})();

/* Ogni vista deve stare in una pagina, e ogni pagina deve avere le sue viste:
   se capital.html cambia, il build si ferma invece di perdere una pagina. */
for (const vista of DIVISO.it.viste.keys()) if (!paginaDiVista(vista)) throw new Error('capital.html: la vista ' + vista + ' non sta in nessuna pagina (content/sito/pagine.ts)');
for (const p of [...PAGINE, ...PAGINE_EN]) for (const v of p.sezioni) if (!DIVISO.it.viste.has(v)) throw new Error('pagine.ts: ' + p.percorso + ' chiede la vista ' + v + ', che non esiste');
