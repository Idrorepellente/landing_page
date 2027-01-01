import { loadRaw } from './_loader';
import { traduci } from './sito/en/traduci';
import type { Lingua } from './sito/lingua';
import { riempiPrezzi } from './prezzi';
import { riempiDocumenti } from './documenti';
/**
 * Landing "Lyra Capital": markup e CSS completi, letti a build-time. Lo script
 * sta in public/landing/landing.js.
 *
 * I prezzi dei piani nel markup sono segnaposto, riempiti qui dal catalogo
 * (src/lib/catalogo.ts) che il sito scrive anche nel database e che l'app
 * mostra in My subscription: vedi content/prezzi.ts.
 *
 * Anche i file della pagina Documentazione (#docs) sono segnaposto, riempiti
 * dall'elenco che scrive il repository della documentazione: vedi
 * content/documenti.ts.
 *
 * La versione inglese è lo stesso markup con i testi di sito/en/testi.
 */
const markup = loadRaw('capital.html');
export const html: Record<Lingua, string> = {
  it: riempiDocumenti(riempiPrezzi(markup)),
  en: riempiDocumenti(riempiPrezzi(traduci(markup), 'en'), 'en'),
};
export const css = loadRaw('capital.css');
