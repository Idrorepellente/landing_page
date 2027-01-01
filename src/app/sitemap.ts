import type { MetadataRoute } from 'next';
import { CONFRONTI } from '@/content/sito/confronti/indice';
import { COMPARISONS } from '@/content/sito/en/comparisons/indice';
import { GUIDES } from '@/content/sito/en/guides/indice';
import { GUIDE } from '@/content/sito/guide/indice';
import { traduzioniDi } from '@/content/sito/indirizzi';
import { PAGINE, type Pagina } from '@/content/sito/pagine';
import { PAGINE_EN } from '@/content/sito/pagineEn';
import { articoliDi, percorsoDi, type Raccolta } from '@/content/sito/raccolta';

const SITO = 'https://www.lyra-capital.it';

/** Le due lingue della stessa pagina, se ci sono. */
const lingue = (percorso: string) => {
  const t = traduzioniDi(percorso);
  return t && { languages: { it: SITO + t.it, en: SITO + t.en, 'x-default': SITO + t.en } };
};

// v4.42 · ogni pagina ha il suo indirizzo: in sitemap le pagine da indicizzare,
// con la versione nell'altra lingua quando c'e'. lastModified aiuta Google a ripassare.
const pagine = (elenco: Pagina[]): MetadataRoute.Sitemap => elenco.filter((p) => p.indicizza).map((p) => {
  const home = p.sezioni.includes('home');
  return {
    url: SITO + p.percorso,
    lastModified: new Date(),
    changeFrequency: home ? 'weekly' : 'monthly',
    priority: home ? 1 : 0.7,
    alternates: lingue(p.percorso),
  };
});

// v4.43 · guide e confronti portano la data vera dell'ultima modifica.
const raccolta = (r: Raccolta): MetadataRoute.Sitemap => {
  const articoli = articoliDi(r);
  const voce = (percorso: string, lastModified: string) =>
    ({ url: SITO + percorso, lastModified, changeFrequency: 'monthly' as const, priority: 0.7, alternates: lingue(percorso) });
  return [
    voce(r.percorso, articoli.map((g) => g.aggiornata).sort().at(-1)!),
    ...articoli.map((g) => voce(percorsoDi(r, g), g.aggiornata)),
  ];
};

export default function sitemap(): MetadataRoute.Sitemap {
  return [...pagine(PAGINE), ...pagine(PAGINE_EN), ...[GUIDE, CONFRONTI, GUIDES, COMPARISONS].flatMap(raccolta)];
}
