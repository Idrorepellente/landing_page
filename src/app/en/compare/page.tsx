import { metadatiIndice, PaginaIndice } from '@/components/PaginaRaccolta';
import { COMPARISONS } from '@/content/sito/en/comparisons/indice';

export const metadata = metadatiIndice(COMPARISONS);

export default function Page() {
  return <PaginaIndice raccolta={COMPARISONS} />;
}
