import type { Metadata } from 'next';
import PaginaServizio from '@/components/PaginaServizio';

/**
 * Pagina di ritorno dopo l'attivazione di un abbonamento (`success_url`).
 *
 * Il testo NON dichiara l'abbonamento attivo con certezza: essere qui
 * significa che Stripe ha riportato indietro il browser, ma il livello si
 * scrive quando arriva il webhook. Nella quasi totalita' dei casi e' gia'
 * successo; dire il contrario creerebbe un'attesa sbagliata nel momento
 * peggiore, cioe' subito dopo aver speso del denaro.
 *
 * Con la PROVA DI DUE MESI (`?prova=1`, messo dal checkout) non si e' pagato
 * nulla: la pagina lo dice, invece di ringraziare per un pagamento che non
 * c'e' stato.
 */
export const metadata: Metadata = {
  title: 'Subscription active — Lyra',
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const prova = (await searchParams).prova === '1';
  return (
    <PaginaServizio titolo={prova ? 'Your trial has started' : 'Payment received'} lingua="en" ritorno={false}>
      <p>
        {prova
          ? 'Thank you. Nothing has been charged: your card is saved with '
            + 'Stripe and the first payment is taken when the two-month '
            + 'trial ends, unless you cancel before. The plan is activated '
            + 'as soon as Stripe confirms, which is normally immediate.'
          : 'Thank you. Your plan is activated as soon as Stripe confirms '
            + 'the payment, which is normally immediate.'}
      </p>
      <p>
        <strong>Go back to the application</strong>: the <em>My subscription</em>{' '}
        page updates by itself and shows your
        plan{prova ? ' and the day the trial ends' : ''}. If it does not appear
        within a few minutes, reload the page: the level is re-checked every
        time.
      </p>
      <p className="nota">
        The subscription renews on its own until you cancel it. You can
        cancel{prova ? ' (also during the trial, at no cost)' : ''}, change the
        payment method or download invoices at any time
        from <strong>Manage subscription</strong>, in the same place.
      </p>
    </PaginaServizio>
  );
}
