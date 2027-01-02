import type { Metadata } from 'next';
import PaginaServizio from '@/components/PaginaServizio';

/**
 * Pagina del marketplace sul SITO.
 *
 * Il checkout la usa come `cancel_url`: chi annulla il pagamento finisce qui,
 * e prima trovava un 404 — cioe' l'impressione di aver rotto qualcosa proprio
 * mentre faceva la cosa piu' innocua possibile, cambiare idea.
 *
 * La vetrina vera sta nell'applicazione, non qui: questa pagina serve solo
 * come approdo dei ritorni da Stripe.
 */
export const metadata: Metadata = {
  title: 'Marketplace — Lyra',
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const parametri = await searchParams;
  // `cancelled` e' il parametro attuale; `annullato` resta per i link gia' emessi.
  const annullato = parametri.cancelled === '1' || parametri.annullato === '1';

  return (
    <PaginaServizio titolo={annullato ? 'Payment cancelled' : 'Marketplace'} lingua="en">
      <p>
        {annullato
          ? 'Nothing was charged. Go back to the Lyra application and try again whenever you like.'
          : 'The artifact storefront lives in the Lyra application, where you can try and install them.'}
      </p>
    </PaginaServizio>
  );
}
