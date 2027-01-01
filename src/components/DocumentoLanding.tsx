import { css } from '@/content/capital';
import type { Lingua } from '@/content/sito/lingua';

interface Props {
  /** Italiano, se manca. */
  lingua?: Lingua;
  percorso: string;
  /** Cornice e viste, già pronte. */
  markup: string;
  /** JSON-LD della pagina. */
  dati: string;
  /** Stile in più, oltre a capital.css. */
  stile?: string;
  /** Solo per le due home: vecchie ancore → indirizzi. */
  ancore?: Record<string, string>;
}

/**
 * La testa e il contenitore di ogni pagina del sito: caratteri, tema, stile,
 * dati strutturati e landing.js.
 *
 * Pagina STATICA: markup e CSS sono letti al build da src/content e resi dal
 * server, cosi' il testo e' tutto nell'HTML (indicizzabile) e non c'e'
 * nessuna chiamata a runtime. Lo script in public/landing/landing.js fa
 * partire loader, animazioni e tema. E' un <script defer> normale, non
 * next/script: deve partire appena il DOM e' pronto, prima
 * dell'idratazione di React, altrimenti la pagina si vedrebbe per un istante
 * senza il loader.
 */
export default function DocumentoLanding({ lingua = 'it', percorso, markup, dati, stile, ancore }: Props) {
  return (
    <>
      {/* app/layout.tsx scrive <html lang="it"> per tutto il sito: le pagine inglesi lo correggono prima di disegnare. */}
      {lingua === 'en' && <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.lang="en";document.documentElement.dataset.lang="en"' }} />}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap"
        rel="stylesheet"
      />
      {/* Tema scelto prima di disegnare qualsiasi cosa, cosi' lo sfondo e' quello giusto fin dal primo frame */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            '(function(){var t=null;try{t=localStorage.getItem("lyra-tema")}catch(e){}if(t!=="chiaro"&&t!=="scuro"){t=window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches?"chiaro":"scuro"}document.documentElement.setAttribute("data-tema",t)})();',
        }}
      />
      {/* La landing resta invisibile finche' stile, script e caratteri non sono pronti (landing.js aggiunge .lyra-pronta) */}
      <style
        dangerouslySetInnerHTML={{
          __html:
            'html:not(.lyra-pronta) .lyra-landing-live{visibility:hidden}html:not(.lyra-pronta){background:#000}html[data-tema="chiaro"]:not(.lyra-pronta){background:#fff}',
        }}
      />
      <style dangerouslySetInnerHTML={{ __html: stile ? css + '\n' + stile : css }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: dati }} />
      <div
        className="lyra-landing-live"
        lang={lingua}
        data-pagina={percorso}
        data-ancore={ancore && JSON.stringify(ancore)}
        dangerouslySetInnerHTML={{ __html: markup }}
      />
      <script src="/landing/landing.js" defer />
    </>
  );
}
