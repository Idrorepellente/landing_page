import type { Metadata } from 'next';
import PaginaLanding from '@/components/PaginaLanding';
import { PAGINE_EN } from '@/content/sito/pagineEn';
import { metadatiDi } from '@/lib/seo/metadati';

const HOME = PAGINE_EN.find((p) => p.percorso === '/en')!;

export const metadata: Metadata = metadatiDi(HOME);

export default function Page() {
  return <PaginaLanding pagina={HOME} />;
}
