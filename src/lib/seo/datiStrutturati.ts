import type { Lingua } from '@/content/sito/lingua';
import type { Pagina } from '@/content/sito/pagine';

/**
 * I dati strutturati (schema.org, JSON-LD) di ogni pagina: chi è Lyra
 * Capital, che cos'è l'app e dove sta la pagina nel sito. Li leggono Google
 * e gli assistenti AI per collegare il sito al marchio e all'app.
 *
 * Solo fatti già scritti sul sito: niente valutazioni, recensioni o
 * rendimenti (vedi le regole in visibilita/lezioni.md).
 */

export const SITO = 'https://www.lyra-capital.it';
export const ORG = SITO + '/#org';

export const organizzazione = {
  '@type': 'Organization',
  '@id': ORG,
  name: 'Lyra Capital',
  url: SITO + '/',
  logo: SITO + '/logo-lyra.png',
  sameAs: ['https://github.com/Lyra-Capital'],
};

const sitoWeb = { '@type': 'WebSite', '@id': SITO + '/#sito', name: 'Lyra Capital', url: SITO + '/', inLanguage: ['it', 'en'], publisher: { '@id': ORG } };

const DESCRIZIONE: Record<Lingua, string> = {
  it: 'App desktop per costruire strategie di trading in Python, a blocchi o con un copilota AI locale, validarle fuori campione e portarle verso il live.',
  en: 'Desktop app for building trading strategies in Python, with blocks or with a local AI copilot, validating them out of sample and taking them live.',
};

const app = (lingua: Lingua) => ({
  '@type': 'SoftwareApplication',
  '@id': SITO + '/#app',
  name: 'Lyra Capital',
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Windows, Linux',
  description: DESCRIZIONE[lingua],
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  publisher: { '@id': ORG },
});

const briciole = (p: Pagina, home: string) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Lyra Capital', item: SITO + home },
    { '@type': 'ListItem', position: 2, name: p.nome, item: SITO + p.percorso },
  ],
});

/** Il blocco JSON-LD di una pagina, già pronto per <script type="application/ld+json">. */
export function datiStrutturati(p: Pagina): string {
  const lingua = p.lingua ?? 'it', home = lingua === 'en' ? '/en' : '/';
  const grafo: object[] = [organizzazione];
  if (p.percorso === home) grafo.push(sitoWeb);
  else grafo.push(briciole(p, home));
  if (p.sezioni.includes('home') || p.sezioni.includes('platform')) grafo.push(app(lingua));
  return jsonLd(grafo);
}

/** Un grafo schema.org scritto per <script>: '<' diventa \u003c, così il JSON non può chiudere il tag. */
export const jsonLd = (grafo: object[]): string =>
  JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo }).replace(/</g, '\\u003c');
