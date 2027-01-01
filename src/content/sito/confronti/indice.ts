import { GUIDE } from '../guide/indice';
import { verifica, type Raccolta } from '../raccolta';
import { backtrader } from './backtrader';
import { quantconnect } from './quantconnect';
import { strategyquant } from './strategyquant';
import { tradingview } from './tradingview';

/** Lyra accanto agli strumenti che chi fa backtest usa già. */
export const CONFRONTI: Raccolta = {
  percorso: '/confronti',
  nome: 'Confronti',
  titolo: 'Lyra a confronto con QuantConnect, StrategyQuant, TradingView e Backtrader',
  descrizione: 'Quattro confronti fra Lyra e gli strumenti di backtest più usati: prezzi, dati, validazione e ordini reali, con le fonti e i casi in cui conviene l\'altro.',
  h1: 'Quale strumento per quale <em>lavoro</em>.',
  sottotitolo: 'Quattro confronti con prezzi e funzioni verificati il 29 dicembre 2026, con le fonti in fondo. Ognuno dice anche quando conviene l\'altro strumento.',
  etichetta: 'Confronto',
  torna: 'Tutti i confronti',
  dopo: 'Gli altri confronti',
  temi: [{ titolo: 'Lyra e gli altri', articoli: [quantconnect, strategyquant, tradingview, backtrader] }],
};

verifica(CONFRONTI, [GUIDE]);
