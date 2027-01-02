import type { Metadata } from 'next';
import PaginaServizio from '@/components/PaginaServizio';

/**
 * Pagina di ritorno dopo un acquisto riuscito (`success_url` del checkout).
 *
 * Mancava, come quella del venditore: chi pagava si trovava un 404 subito
 * dopo aver speso del denaro — il momento peggiore per far credere che
 * qualcosa sia andato storto.
 *
 * Il testo NON dice "acquisto completato" con certezza assoluta: essere qui
 * significa che Stripe ha riportato indietro il browser, ma la licenza si apre
 * quando arriva il webhook `checkout.session.completed`. Nella quasi totalita'
 * dei casi e' gia' successo; se cosi' non fosse, dire il contrario creerebbe
 * un'attesa sbagliata.
 */
export const metadata: Metadata = {
  title: 'Acquisto completato — Lyra',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PaginaServizio titolo="Pagamento ricevuto">
      <p>
        Grazie. L&apos;accesso all&apos;artefatto viene attivato appena Stripe
        conferma il pagamento: di norma è immediato.
      </p>
      <p>
        <strong>Torna nell&apos;applicazione</strong> e apri il Marketplace:
        troverai l&apos;artefatto fra i tuoi acquisti, pronto da installare. Se
        non compare entro qualche minuto, riapri la pagina del prodotto:
        l&apos;accesso viene ricontrollato ogni volta.
      </p>
      <p className="nota">
        La ricevuta arriva via email da Stripe. Il pagamento è stato diviso alla
        fonte: la quota del marketplace resta alla piattaforma, il resto va
        all&apos;autore.
      </p>
    </PaginaServizio>
  );
}
