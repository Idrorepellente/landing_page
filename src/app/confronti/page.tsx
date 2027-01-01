import { metadatiIndice, PaginaIndice } from '@/components/PaginaRaccolta';
import { CONFRONTI } from '@/content/sito/confronti/indice';

export const metadata = metadatiIndice(CONFRONTI);

export default function Page() {
  return <PaginaIndice raccolta={CONFRONTI} />;
}
