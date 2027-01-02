import { portaAllePagine } from './ancore';
import { attivaBeta } from './beta';
import { attivaMenu } from './menu';
import { attivaPassi } from './passi';
import { attivaPortatile } from './portatile';
import { attivaPrezzi } from './prezzi';
import { attivaScarica } from './scarica';
import { attivaTema } from './tema';

/**
 * Ciò che la pagina fa con lo script. Il testo è già tutto nell'HTML e i link
 * funzionano senza: qui ci sono il tema, i menu che si chiudono da soli, il
 * modulo della beta, la versione accanto ai due download e i pezzi di alcune
 * pagine. Ogni funzione cerca il suo elemento e, se non c'è, non fa niente.
 *
 * Torna la funzione che stacca tutto (React la chiama quando smonta).
 */
export function avvia(): () => void {
  const fine = new AbortController();
  for (const attiva of [portaAllePagine, attivaTema, attivaMenu, attivaBeta, attivaScarica, attivaPortatile, attivaPassi, attivaPrezzi]) attiva(fine.signal);
  return () => fine.abort();
}
