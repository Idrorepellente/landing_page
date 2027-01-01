import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import DocumentoLanding from '@/components/DocumentoLanding';
import { loadRaw } from '@/content/_loader';
import { conCornice } from '@/content/sito/landing';
import { articoloDi, percorsoDi, type Raccolta } from '@/content/sito/raccolta';
import { markupArticolo, markupIndice } from '@/lib/guide/markup';
import { datiArticolo, datiIndice } from '@/lib/seo/datiGuide';
import { metadatiDi } from '@/lib/seo/metadati';

/** Le pagine di una raccolta (guide, confronti): l'indice e il singolo articolo, con i loro metadati. */

const stile = (): string => loadRaw('sito/guide/guide.css');

export const metadatiIndice = (r: Raccolta): Metadata =>
  metadatiDi({ lingua: r.lingua, percorso: r.percorso, titolo: r.titolo, descrizione: r.descrizione, indicizza: true });

export function metadatiArticolo(r: Raccolta, slug: string): Metadata {
  const g = articoloDi(r, slug);
  return g ? metadatiDi({ lingua: r.lingua, percorso: percorsoDi(r, g), titolo: g.titolo, descrizione: g.descrizione, indicizza: true }) : {};
}

export function PaginaIndice({ raccolta: r }: { raccolta: Raccolta }) {
  return <DocumentoLanding lingua={r.lingua} percorso={r.percorso} markup={conCornice(markupIndice(r), r.percorso, r.lingua)} dati={datiIndice(r)} stile={stile()} />;
}

export function PaginaArticolo({ raccolta: r, slug }: { raccolta: Raccolta; slug: string }) {
  const g = articoloDi(r, slug);
  if (!g) notFound();
  return <DocumentoLanding lingua={r.lingua} percorso={percorsoDi(r, g)} markup={conCornice(markupArticolo(r, g), percorsoDi(r, g), r.lingua)} dati={datiArticolo(r, g)} stile={stile()} />;
}
