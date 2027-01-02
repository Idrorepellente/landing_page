'use client';

import { useEffect, useState } from 'react';
import PaginaServizio from '@/components/PaginaServizio';

/**
 * Approdo dell'accesso con Google.
 *
 * Google rimanda al sito, non all'applicazione: il segreto del client deve
 * restare sul server. Qui si mostra il token perché l'utente lo riporti
 * nell'app — che gira in locale e non è raggiungibile da qui.
 *
 * Il token sta nel FRAMMENTO dell'indirizzo (dopo `#`): i frammenti non
 * vengono inviati al server, non finiscono nei log e non passano
 * nell'intestazione Referer verso terzi.
 */
export default function Page() {
  const [token, setToken] = useState('');
  const [errore, setErrore] = useState('');
  const [copiato, setCopiato] = useState(false);

  useEffect(() => {
    const h = window.location.hash || '';
    const m = h.match(/token=([^&]+)/);
    if (m) {
      setToken(decodeURIComponent(m[1]));
      // si toglie dall'indirizzo: la cronologia del browser non deve
      // conservarlo
      history.replaceState(null, '', window.location.pathname);
      return;
    }
    const err = new URLSearchParams(window.location.search).get('err');
    if (err) {
      setErrore({
        config: 'L\u2019accesso con Google non è configurato sul sito.',
        state: 'Richiesta non riconosciuta: riprova dall\u2019applicazione.',
        token: 'Google non ha completato l\u2019accesso.',
        email: 'L\u2019indirizzo Google non risulta verificato.',
        scambio: 'Scambio con Google non riuscito.',
      }[err] || 'Accesso non riuscito.');
    }
  }, []);

  if (errore) return <PaginaServizio titolo="Accesso non riuscito" ritorno={false}><p>{errore}</p></PaginaServizio>;
  if (!token) return <PaginaServizio titolo="Attendere…" ritorno={false} />;
  return (
    <PaginaServizio titolo="Accesso completato" ritorno={false}>
      <p>Copia questo codice e incollalo nell&apos;applicazione, nel campo che ti sta aspettando.</p>
      <div className="codice"><code>{token}</code></div>
      <button
        className="b b-pieno"
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(token);
          setCopiato(true);
        }}
      >
        {copiato ? 'Copiato' : 'Copia il codice'}
      </button>
      <p className="nota">Vale per questo accesso soltanto. Non condividerlo: chi lo ha entra nel tuo account.</p>
    </PaginaServizio>
  );
}
