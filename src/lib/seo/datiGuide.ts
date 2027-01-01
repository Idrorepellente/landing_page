import type { Guida } from '@/content/sito/guide/tipi';
import { articoliDi, percorsoDi, type Raccolta } from '@/content/sito/raccolta';
import { jsonLd, ORG, organizzazione, SITO } from './datiStrutturati';

/** I dati strutturati di guide e confronti: articolo e briciole di pane; per l'indice, l'elenco. */

const briciole = (voci: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: voci.map(([name, percorso], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITO + percorso })),
});

const radice = (r: Raccolta): [string, string][] => [['Lyra Capital', r.lingua === 'en' ? '/en' : '/'], [r.nome, r.percorso]];

export function datiArticolo(r: Raccolta, g: Guida): string {
  const url = SITO + percorsoDi(r, g);
  return jsonLd([
    organizzazione,
    {
      '@type': 'TechArticle',
      '@id': url + '#articolo',
      headline: g.titolo.replace(' · Lyra Capital', ''),
      description: g.descrizione,
      abstract: g.risposta,
      url,
      mainEntityOfPage: url,
      inLanguage: r.lingua ?? 'it',
      datePublished: g.pubblicata,
      dateModified: g.aggiornata,
      author: { '@id': ORG },
      publisher: { '@id': ORG },
      citation: g.fonti.length ? g.fonti.map((f) => f.url) : undefined,
    },
    briciole([...radice(r), [g.nome, percorsoDi(r, g)]]),
  ]);
}

export const datiIndice = (r: Raccolta): string => jsonLd([
  organizzazione,
  {
    '@type': 'CollectionPage',
    name: r.titolo,
    description: r.descrizione,
    url: SITO + r.percorso,
    inLanguage: r.lingua ?? 'it',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: articoliDi(r).map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.nome, url: SITO + percorsoDi(r, g) })),
    },
  },
  briciole(radice(r)),
]);
