import DocumentoLanding from '@/components/DocumentoLanding';
import { markupDi, VECCHIE_ANCORE } from '@/content/sito/landing';
import type { Pagina } from '@/content/sito/pagine';
import { datiStrutturati } from '@/lib/seo/datiStrutturati';

/** Una pagina fatta di viste (content/sito/viste): la cornice del sito con le sole viste sue. */
export default function PaginaLanding({ pagina }: { pagina: Pagina }) {
  return (
    <DocumentoLanding
      lingua={pagina.lingua}
      markup={markupDi(pagina)}
      dati={datiStrutturati(pagina)}
      ancore={pagina.sezioni.includes('home') ? VECCHIE_ANCORE[pagina.lingua ?? 'it'] : undefined}
    />
  );
}
