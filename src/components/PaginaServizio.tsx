import '@/stile/comandi.css';
import '@/stile/cornice.css';
import '@/stile/servizio.css';
import type { ReactNode } from 'react';
import type { Lingua } from '@/content/sito/lingua';

interface Props {
  titolo?: string;
  /** La lingua del testo: italiano, se manca. */
  lingua?: Lingua;
  /** Il link «Torna al sito» in fondo. */
  ritorno?: boolean;
  children?: ReactNode;
}

/**
 * Una pagina dove si arriva da fuori: dopo Google, dopo Stripe, da un
 * indirizzo sbagliato. Stesso stile del sito, senza menu: il marchio, il testo
 * e, se serve, la strada per tornare.
 */
export default function PaginaServizio({ titolo, lingua = 'it', ritorno = true, children }: Props) {
  const en = lingua === 'en';
  return (
    <div className="giro servizio" lang={lingua}>
      <header className="servizio-testa">
        <a className="marchio" href="/" aria-label={en ? 'Lyra Capital, home page' : 'Lyra Capital, prima pagina'}>
          <img src="/sito/lyra-testa.webp" alt="" width={234} height={256} />
          <span><b>LYRA</b> CAPITAL</span>
        </a>
      </header>
      <main>
        {titolo && <h1>{titolo}</h1>}
        {children}
        {ritorno && <div className="vie"><a className="avanti" href="/">{en ? 'Back to the site' : 'Torna al sito'}</a></div>}
      </main>
    </div>
  );
}
