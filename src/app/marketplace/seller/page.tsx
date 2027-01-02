import type { Metadata } from 'next';
import PaginaServizio from '@/components/PaginaServizio';

/**
 * Pagina di ritorno dalla registrazione del venditore.
 *
 * Stripe rimanda qui (`return_url`) quando l'utente esce dal proprio modulo.
 * Mancava, e chi completava la registrazione si trovava un 404: sembrava che
 * qualcosa fosse andato storto proprio nel momento in cui era andato bene.
 *
 * ATTENZIONE al testo: essere reindirizzati qui NON significa che la
 * verifica sia conclusa. Stripe lo dice esplicitamente — il ritorno prova
 * solo che il modulo e' stato aperto e chiuso correttamente, non che tutti i
 * dati siano stati raccolti. Lo stato vero arriva dopo, con l'evento
 * `account.updated`, e si legge nell'applicazione. Scrivere "sei verificato"
 * qui sarebbe una bugia comoda che poi si scopre da soli.
 */
export const metadata: Metadata = {
  title: 'Registrazione venditore — Lyra',
  description: 'Registrazione del conto per gli incassi completata.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PaginaServizio titolo="Registrazione inviata a Stripe">
      <p>
        Hai completato il modulo. Da qui in avanti se ne occupa Stripe: i dati
        che hai inserito vengono verificati, e quando il conto è abilitato a
        incassare lo stato si aggiorna da solo.
      </p>
      <p>
        <strong>Torna nell&apos;applicazione</strong>, apri il Marketplace e
        premi <em>Earnings</em>: lì vedi lo stato reale del tuo conto. Se
        risulta ancora in corso, la verifica non è finita: richiede qualche
        minuto, e in alcuni casi Stripe chiede altri documenti.
      </p>
      <p className="nota">
        Puoi chiudere questa pagina. Le tue coordinate bancarie e i documenti
        restano su Stripe: non passano da Lyra e non vengono conservati qui.
      </p>
    </PaginaServizio>
  );
}
