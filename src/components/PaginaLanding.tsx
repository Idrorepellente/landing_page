import DocumentoLanding from '@/components/DocumentoLanding';
import { markupDi, VECCHIE_ANCORE } from '@/content/sito/landing';
import type { Pagina } from '@/content/sito/pagine';
import { datiStrutturati } from '@/lib/seo/datiStrutturati';

/** Una pagina di capital.html: la cornice della landing con le sole viste di quella pagina. */
export default function PaginaLanding({ pagina }: { pagina: Pagina }) {
  return (
    <DocumentoLanding
      lingua={pagina.lingua}
      percorso={pagina.percorso}
      markup={markupDi(pagina)}
      dati={datiStrutturati(pagina)}
      ancore={pagina.sezioni.includes('home') ? VECCHIE_ANCORE[pagina.lingua ?? 'it'] : undefined}
    />
  );
}
