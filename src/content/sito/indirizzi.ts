import { CONFRONTI } from './confronti/indice';
import { COMPARISONS } from './en/comparisons/indice';
import { GUIDES } from './en/guides/indice';
import { GUIDE } from './guide/indice';
import { PAGINE } from './pagine';
import { PAGINE_EN } from './pagineEn';
import { articoliDi, percorsoDi, type Raccolta } from './raccolta';

/** Quale pagina inglese corrisponde a quale italiana: per hreflang, sitemap, pulsante della lingua e link interni. */

const RADDOPPIATE: [Raccolta, Raccolta][] = [[GUIDE, GUIDES], [CONFRONTI, COMPARISONS]];

const COPPIE: [it: string, en: string][] = [
  ...PAGINE_EN.map((p): [string, string] => [p.originale!, p.percorso]),
  ...RADDOPPIATE.flatMap(([it, en]) => [
    [it.percorso, en.percorso] as [string, string],
    ...articoliDi(en).map((g): [string, string] => [`${it.percorso}/${g.originale}`, percorsoDi(en, g)]),
  ]),
];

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

/* Una pagina inglese senza la sua italiana darebbe un hreflang rotto: il build si ferma. */
const ITALIANI = new Set([...PAGINE.map((p) => p.percorso), ...RADDOPPIATE.flatMap(([it]) => [it.percorso, ...articoliDi(it).map((g) => percorsoDi(it, g))])]);
for (const [it, en] of COPPIE) if (!ITALIANI.has(it)) throw new Error(`${en}: la pagina italiana ${it} non esiste`);
