import { metadatiIndice, PaginaIndice } from '@/components/PaginaRaccolta';
import { GUIDE } from '@/content/sito/guide/indice';

export const metadata = metadatiIndice(GUIDE);

export default function Page() {
  return <PaginaIndice raccolta={GUIDE} />;
}
