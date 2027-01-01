import { verifica, type Raccolta } from '../../raccolta';
import { GUIDES } from '../guides/indice';
import { backtrader } from './backtrader';
import { quantconnect } from './quantconnect';
import { strategyquant } from './strategyquant';
import { tradingview } from './tradingview';

/** I confronti in inglese: gli stessi di ../../confronti, nello stesso ordine. */
export const COMPARISONS: Raccolta = {
  lingua: 'en',
  percorso: '/en/compare',
  nome: 'Comparisons',
  titolo: 'Lyra compared with QuantConnect, StrategyQuant, TradingView and Backtrader',
  descrizione: 'Four comparisons between Lyra and the most used backtesting tools: pricing, data, validation and real orders, with sources and the cases where the other one makes more sense.',
  h1: 'Which tool for which <em>job</em>.',
  sottotitolo: 'Four comparisons with pricing and features verified on December 29, 2026, with sources at the bottom. Each one also says when the other tool makes more sense.',
  etichetta: 'Comparison',
  torna: 'All comparisons',
  dopo: 'The other comparisons',
  temi: [{ titolo: 'Lyra and the others', articoli: [quantconnect, strategyquant, tradingview, backtrader] }],
};

verifica(COMPARISONS, [GUIDES]);
