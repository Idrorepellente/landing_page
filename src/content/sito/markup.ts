import { loadRaw } from '@/content/_loader';
import { riempiDocumenti } from '@/content/documenti';
import { riempiPrezzi } from '@/content/prezzi';
import { traduci } from './en/traduci';
import type { Lingua } from './lingua';
import { conPezzi } from './pezzi';

/**
 * Il markup di una vista o di un pezzo della cornice, pronto, al build.
 *
 * Ogni vista è un file italiano in `viste/`, ogni pezzo della cornice uno in
 * `cornice/`. Qui si aggiungono, nell'ordine: i pezzi che si ripetono
 * (pezzi.ts), la traduzione, i prezzi dal catalogo e, per la Documentazione,
 * l'elenco dei file. L'inglese è lo stesso markup con i testi di `en/testi`.
 */

/** Le pagine legali restano in italiano: il testo che vale è quello. */
const SOLO_ITALIANO = new Set(['terms', 'privacy', 'cookie', 'disclaimer', 'risks']);

function prepara(file: string, testi: string, lingua: Lingua): string {
  const intero = conPezzi(loadRaw(`sito/${file}.html`));
  const tradotto = lingua === 'en' && !SOLO_ITALIANO.has(testi) ? traduci(intero, testi) : intero;
  const conPrezzi = riempiPrezzi(tradotto, lingua);
  return testi === 'docs' ? riempiDocumenti(conPrezzi, lingua) : conPrezzi;
}

const PRONTI = new Map<string, string>();

/** Ogni pezzo si prepara una volta sola, anche se lo usano tutte le pagine. */
function pronto(file: string, testi: string, lingua: Lingua): string {
  const chiave = lingua + ':' + file;
  if (!PRONTI.has(chiave)) PRONTI.set(chiave, prepara(file, testi, lingua));
  return PRONTI.get(chiave)!;
}

export const markupVista = (vista: string, lingua: Lingua): string => pronto('viste/' + vista, vista, lingua);

export const markupCornice = (pezzo: 'testata' | 'piede' | 'beta', lingua: Lingua): string => pronto('cornice/' + pezzo, 'cornice', lingua);

/** Il pulsante Scarica, per le pagine che non nascono da una vista (guide e confronti). */
export const pulsanteScarica = (lingua: Lingua): string => {
  const pulsante = conPezzi('<!--@SCARICA-->');
  return lingua === 'en' ? traduci(pulsante, 'cornice') : pulsante;
};
