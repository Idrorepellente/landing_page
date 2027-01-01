import { leggiElenco, type Elenco } from './documenti';

/** Un capitolo di una guida in PDF: il link alla pagina in cui comincia e il numero che ha oggi. */
export interface Capitolo { url: string; numero: string }

/**
 * Il capitolo di una guida, cercato per titolo nell'elenco dei documenti.
 *
 * Il numero e la pagina si spostano ogni volta che la guida cresce: li legge
 * dal PDF lo script che scrive l'elenco (`make sito`, nel repository della
 * documentazione), e un articolo non li riporta mai a mano. Un titolo che
 * nella guida non c'è più, o c'è due volte, ferma la build.
 */
export function trovaCapitolo(guida: string, titolo: string, elenco: Elenco = leggiElenco()): Capitolo {
  const pdf = [elenco.guidaUtente, ...elenco.guide].find((g) => g.titolo === guida);
  const trovati = Object.entries(pdf?.capitoli ?? {}).filter(([voce]) => voce.replace(/^[\d.]+ /, '') === titolo);
  if (!pdf || trovati.length !== 1) {
    throw new Error(`src/content/documenti.json: nella guida «${guida}» il capitolo «${titolo}» compare ${trovati.length} volte `
      + 'invece di una. Se la guida è cambiata, aggiorna il titolo nell\'articolo che la cita.');
  }
  const [voce, pagina] = trovati[0];
  return { url: `${pdf.file}#page=${pagina}`, numero: voce.split(' ')[0] };
}
