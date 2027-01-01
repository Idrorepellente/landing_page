import type { Metadata } from 'next';
import { traduzioniDi } from '@/content/sito/indirizzi';
import type { Pagina } from '@/content/sito/pagine';

type DaIndicizzare = Pick<Pagina, 'lingua' | 'percorso' | 'titolo' | 'descrizione' | 'indicizza'>;

/**
 * Titolo, descrizione, canonical e lingue di una pagina. Ogni lingua ha il
 * suo canonical, e le due pagine si dichiarano a vicenda con hreflang; una
 * pagina che c'è solo in italiano non dichiara niente. Chi non cerca né in
 * italiano né in inglese riceve l'inglese (x-default), come dal browser.
 */
export function metadatiDi(p: DaIndicizzare): Metadata {
  const traduzioni = traduzioniDi(p.percorso);
  return {
    title: { absolute: p.titolo },
    description: p.descrizione,
    // Quelle di app/layout.tsx sono in italiano.
    ...(p.lingua === 'en' && { keywords: null }),
    alternates: { canonical: p.percorso, languages: traduzioni && { ...traduzioni, 'x-default': traduzioni.en } },
    robots: p.indicizza ? undefined : { index: false, follow: true },
    openGraph: { title: p.titolo, description: p.descrizione, url: p.percorso, locale: p.lingua === 'en' ? 'en_US' : 'it_IT' },
    twitter: { title: p.titolo, description: p.descrizione },
  };
}
