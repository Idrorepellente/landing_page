/**
 * I due codici per misurare le visite nel rispetto del consenso. Sono
 * pubblici: chiunque li legge nel sorgente della pagina.
 *
 * Finché `iubenda` è vuoto non si carica nulla, nemmeno Tag Manager: senza
 * banner non c'è modo di chiedere il consenso. GA4 non sta qui: è un tag
 * dentro Tag Manager.
 */
export const MISURAZIONE = {
  /** iubenda, pannello del sito › Incorpora: il codice in https://embeds.iubenda.com/widgets/<codice>.js */
  iubenda: '',
  /** Google Tag Manager: GTM-XXXXXXX */
  tagManager: '',
};
