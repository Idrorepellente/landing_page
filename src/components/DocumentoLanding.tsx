import '@/stile/comandi.css';
import '@/stile/cornice.css';
import '@/stile/sezioni.css';
import '@/stile/tabelle.css';
import '@/stile/beta.css';
import '@/stile/home.css';
import '@/stile/pagine.css';
import type { Lingua } from '@/content/sito/lingua';
import Comportamenti from './Comportamenti';

interface Props {
  /** Italiano, se manca. */
  lingua?: Lingua;
  /** Cornice e viste, già pronte. */
  markup: string;
  /** JSON-LD della pagina. */
  dati: string;
  /** Solo per le due home: vecchie ancore → indirizzi. */
  ancore?: Record<string, string>;
}

/**
 * Il contenitore di ogni pagina del sito: stile, dati strutturati, markup e
 * script.
 *
 * La pagina è statica: il markup si compone al build (content/sito), così il
 * testo è tutto nell'HTML e non c'è nessuna chiamata per mostrarlo. Gli script
 * (src/sito) partono dopo, e aggiungono: la pagina si legge anche senza.
 */
export default function DocumentoLanding({ lingua = 'it', markup, dati, ancore }: Props) {
  return (
    <>
      {/* app/layout.tsx scrive <html lang="it"> per tutto il sito: le pagine inglesi lo correggono prima di disegnare. */}
      {lingua === 'en' && <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.lang="en"' }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: dati }} />
      <div data-sito lang={lingua} data-ancore={ancore && JSON.stringify(ancore)} dangerouslySetInnerHTML={{ __html: markup }} />
      <Comportamenti />
    </>
  );
}
