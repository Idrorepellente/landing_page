import { metadatiArticolo, PaginaArticolo } from '@/components/PaginaRaccolta';
import { GUIDE } from '@/content/sito/guide/indice';
import { articoliDi } from '@/content/sito/raccolta';

/** Generate tutte al build dall'elenco in content/sito/guide/indice.ts. */
export const dynamicParams = false;

export const generateStaticParams = () => articoliDi(GUIDE).map((g) => ({ slug: g.slug }));

type Props = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Props) => metadatiArticolo(GUIDE, (await params).slug);

export default async function Page({ params }: Props) {
  return <PaginaArticolo raccolta={GUIDE} slug={(await params).slug} />;
}
