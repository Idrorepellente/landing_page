import type { Guida } from './guide/tipi';
import type { Lingua } from './lingua';

/** Un gruppo di articoli con la sua pagina indice: le guide (/guide) e i confronti (/confronti). */
export interface Raccolta {
  /** Italiano, se manca. */
  lingua?: Lingua;
  percorso: string;
  /** Nome breve: briciole di pane e intestazione dell'indice. */
  nome: string;
  titolo: string;
  descrizione: string;
  h1: string;
  sottotitolo: string;
  /** Come si chiama un articolo solo: «Guida», «Confronto». */
  etichetta: string;
  /** Il link per tornare all'indice. */
  torna: string;
  /** Il titolo dell'elenco in fondo a un articolo. */
  dopo: string;
  temi: { titolo: string; articoli: Guida[] }[];
}

export const articoliDi = (r: Raccolta): Guida[] => r.temi.flatMap((t) => t.articoli);
export const articoloDi = (r: Raccolta, slug: string): Guida | undefined => articoliDi(r).find((g) => g.slug === slug);
export const percorsoDi = (r: Raccolta, g: Guida): string => r.percorso + '/' + g.slug;

/** Un rimando a un articolo che non c'è ferma il build, invece di diventare un 404. */
export function verifica(r: Raccolta, altre: Raccolta[] = []): void {
  const indirizzi = new Set([r, ...altre].flatMap((x) => articoliDi(x).map((g) => percorsoDi(x, g))));
  for (const g of articoliDi(r)) {
    const link = g.sezioni.flatMap((s) => [...s.html.matchAll(/href="(\/(?:guide|confronti|en\/guides|en\/compare)\/[^"#]+)/g)].map((m) => m[1]));
    for (const dove of [...g.correlate.map((s) => r.percorso + '/' + s), ...link]) {
      if (!indirizzi.has(dove)) throw new Error(`${percorsoDi(r, g)}: il link a ${dove} non esiste`);
    }
  }
}
