import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PaginaLanding from '@/components/PaginaLanding';
import { PAGINE_EN } from '@/content/sito/pagineEn';
import { metadatiDi } from '@/lib/seo/metadati';

/** Le pagine inglesi (/en/pricing, /en/protocol…): generate tutte al build dall'elenco in content/sito/pagineEn.ts. */
export const dynamicParams = false;

const PREFISSO = '/en/';

export const generateStaticParams = () =>
  PAGINE_EN.filter((p) => p.percorso.startsWith(PREFISSO)).map((p) => ({ pagina: p.percorso.slice(PREFISSO.length) }));

type Props = { params: Promise<{ pagina: string }> };

const cerca = async ({ params }: Props) => {
  const { pagina } = await params;
  return PAGINE_EN.find((p) => p.percorso === PREFISSO + pagina);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await cerca(props);
  return p ? metadatiDi(p) : {};
}

export default async function Page(props: Props) {
  const p = await cerca(props);
  if (!p) notFound();
  return <PaginaLanding pagina={p} />;
}
