import fs from 'fs';
import path from 'path';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PaginaLanding from '@/components/PaginaLanding';
import { PAGINE, paginaA } from '@/content/sito/pagine';
import { metadatiDi } from '@/lib/seo/metadati';

/**
 * Le pagine del sito con un indirizzo di un livello (/prezzi, /protocollo…):
 * generate tutte al build dall'elenco in content/sito/pagine.ts. Un
 * indirizzo che non e' nell'elenco e' un 404.
 */
export const dynamicParams = false;

/**
 * Una cartella di src/app con il nome di una di queste pagine la coprirebbe,
 * e la build non direbbe niente: le pagine legali di prima (src/app/privacy,
 * src/app/termini…) tornerebbero in linea al posto di quelle di oggi.
 */
function controllaCartelle(nomi: string[]): void {
  const rimaste = nomi.filter((n) => fs.existsSync(path.join(process.cwd(), 'src', 'app', n))).map((n) => 'src/app/' + n);
  if (rimaste.length) throw new Error(`Cancella ${rimaste.join(', ')}: quelle pagine ora le fa src/app/[pagina], e le cartelle rimaste le coprirebbero.`);
}

export function generateStaticParams() {
  const nomi = PAGINE.filter((p) => p.percorso !== '/').map((p) => p.percorso.slice(1));
  controllaCartelle(nomi);
  return nomi.map((pagina) => ({ pagina }));
}

type Props = { params: Promise<{ pagina: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = paginaA('/' + (await params).pagina);
  return p ? metadatiDi(p) : {};
}

export default async function Page({ params }: Props) {
  const p = paginaA('/' + (await params).pagina);
  if (!p) notFound();
  return <PaginaLanding pagina={p} />;
}
