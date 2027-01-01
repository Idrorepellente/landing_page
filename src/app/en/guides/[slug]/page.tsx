import { metadatiArticolo, PaginaArticolo } from '@/components/PaginaRaccolta';
import { GUIDES } from '@/content/sito/en/guides/indice';
import { articoliDi } from '@/content/sito/raccolta';

/** Generate tutte al build dall'elenco in content/sito/en/guides/indice.ts. */
export const dynamicParams = false;

export const generateStaticParams = () => articoliDi(GUIDES).map((g) => ({ slug: g.slug }));

type Props = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Props) => metadatiArticolo(GUIDES, (await params).slug);

export default async function Page({ params }: Props) {
  return <PaginaArticolo raccolta={GUIDES} slug={(await params).slug} />;
}
