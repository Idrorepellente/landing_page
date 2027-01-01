import type { Metadata } from 'next';
import PaginaLanding from '@/components/PaginaLanding';
import { paginaA } from '@/content/sito/pagine';
import { metadatiDi } from '@/lib/seo/metadati';

const HOME = paginaA('/')!;

export const metadata: Metadata = metadatiDi(HOME);

export default function Page() {
  return <PaginaLanding pagina={HOME} />;
}
