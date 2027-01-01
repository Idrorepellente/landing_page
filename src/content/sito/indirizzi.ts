import { CONFRONTI } from './confronti/indice';
import { COMPARISONS } from './en/comparisons/indice';
import { GUIDES } from './en/guides/indice';
import { GUIDE } from './guide/indice';
import INDIRIZZI from './indirizzi.json';
import { PAGINE, type Pagina } from './pagine';
import { PAGINE_EN } from './pagineEn';
import { articoliDi, percorsoDi, type Raccolta } from './raccolta';

/**
 * Quale pagina inglese corrisponde a quale italiana: per hreflang, sitemap e
 * link interni. L'elenco sta in indirizzi.json perché lo legge anche
 * next.config.mjs, per la lingua del browser (lib/seo/linguaDelBrowser.mjs).
 */
const COPPIE = Object.entries(INDIRIZZI);
const IN_INGLESE = new Map(COPPIE);
const IN_ITALIANO = new Map(COPPIE.map(([it, en]) => [en, it]));

export const inInglese = (percorso: string): string | undefined => IN_INGLESE.get(percorso);

/** Gli indirizzi della stessa pagina nelle due lingue, o undefined se c'è solo in italiano. */
export function traduzioniDi(percorso: string): { it: string; en: string } | undefined {
  const en = IN_INGLESE.get(percorso);
  if (en) return { it: percorso, en };
  const it = IN_ITALIANO.get(percorso);
  return it ? { it, en: percorso } : undefined;
}

/* L'elenco e le pagine devono dire la stessa cosa, o un hreflang porterebbe a una pagina che non c'è: il build si ferma. */
const indirizziDi = (pagine: Pagina[], raccolte: Raccolta[]): Set<string> =>
  new Set([...pagine.map((p) => p.percorso), ...raccolte.flatMap((r) => [r.percorso, ...articoliDi(r).map((g) => percorsoDi(r, g))])]);
const ITALIANE = indirizziDi(PAGINE, [GUIDE, CONFRONTI]), INGLESI = indirizziDi(PAGINE_EN, [GUIDES, COMPARISONS]);
for (const [it, en] of COPPIE) if (!ITALIANE.has(it) || !INGLESI.has(en)) throw new Error(`indirizzi.json: ${it} → ${en}, ma una delle due pagine non esiste`);
for (const en of INGLESI) if (!IN_ITALIANO.has(en)) throw new Error(`indirizzi.json: manca ${en}, con la sua pagina italiana`);
