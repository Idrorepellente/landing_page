import type { Metadata } from 'next';
import PaginaServizio from '@/components/PaginaServizio';

/** Un indirizzo che non c'è. La lingua di chi arriva qui non si sa: il testo è nelle due del sito. */
export const metadata: Metadata = { title: 'Pagina non trovata — Lyra Capital', robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <PaginaServizio titolo="Questa pagina non c'è" ritorno={false}>
      <p>L&apos;indirizzo è sbagliato, oppure la pagina è stata spostata.</p>
      <p lang="en">This page doesn&apos;t exist: the address is wrong, or the page has moved.</p>
      <div className="vie">
        <a className="avanti" href="/">Prima pagina</a>
        <a className="avanti" href="/en" lang="en">Home page</a>
      </div>
    </PaginaServizio>
  );
}
