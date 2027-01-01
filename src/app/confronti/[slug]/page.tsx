import { metadatiArticolo, PaginaArticolo } from '@/components/PaginaRaccolta';
import { CONFRONTI } from '@/content/sito/confronti/indice';
import { articoliDi } from '@/content/sito/raccolta';

/** Generate tutte al build dall'elenco in content/sito/confronti/indice.ts. */
export const dynamicParams = false;

export const generateStaticParams = () => articoliDi(CONFRONTI).map((g) => ({ slug: g.slug }));

type Props = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Props) => metadatiArticolo(CONFRONTI, (await params).slug);

export default async function Page({ params }: Props) {
  return <PaginaArticolo raccolta={CONFRONTI} slug={(await params).slug} />;
}
