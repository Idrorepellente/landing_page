import { metadatiArticolo, PaginaArticolo } from '@/components/PaginaRaccolta';
import { COMPARISONS } from '@/content/sito/en/comparisons/indice';
import { articoliDi } from '@/content/sito/raccolta';

/** Generate tutte al build dall'elenco in content/sito/en/comparisons/indice.ts. */
export const dynamicParams = false;

export const generateStaticParams = () => articoliDi(COMPARISONS).map((g) => ({ slug: g.slug }));

type Props = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Props) => metadatiArticolo(COMPARISONS, (await params).slug);

export default async function Page({ params }: Props) {
  return <PaginaArticolo raccolta={COMPARISONS} slug={(await params).slug} />;
}
