import { metadatiIndice, PaginaIndice } from '@/components/PaginaRaccolta';
import { GUIDES } from '@/content/sito/en/guides/indice';

export const metadata = metadatiIndice(GUIDES);

export default function Page() {
  return <PaginaIndice raccolta={GUIDES} />;
}
