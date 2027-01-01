import { verifica, type Raccolta } from '../../raccolta';
import { adjustedCloseDividends } from './adjusted-close-dividends';
import { backtestOverfitting } from './backtest-overfitting';
import { backtesting } from './backtesting';
import { blackLitterman } from './black-litterman';
import { deflatedSharpeRatio } from './deflated-sharpe-ratio';
import { drawdown } from './drawdown';
import { kellyCriterion } from './kelly-criterion';
import { lookAheadBias } from './look-ahead-bias';
import { metatrader5Backtesting } from './metatrader-5-backtesting';
import { monteCarloSimulation } from './monte-carlo-simulation';
import { survivorshipBias } from './survivorship-bias';
import { walkForwardAnalysis } from './walk-forward-analysis';

/** Le guide in inglese: le stesse di ../../guide, nello stesso ordine. */
export const GUIDES: Raccolta = {
  lingua: 'en',
  percorso: '/en/guides',
  nome: 'Guides',
  titolo: 'Guides to backtesting and strategy validation · Lyra Capital',
  descrizione: 'Twelve guides to find out whether a backtest tells the truth: drawdown, look-ahead and survivorship bias, overfitting, walk-forward, Monte Carlo, deflated Sharpe. With Python examples.',
  h1: 'Find out whether a backtest tells the <em>truth</em>.',
  sottotitolo: 'Twelve short guides, with worked numbers and, wherever there is a simulation, the code to run it yourself.',
  etichetta: 'Guide',
  torna: 'All guides',
  dopo: 'Read next',
  temi: [
    { titolo: 'The basics', articoli: [backtesting, drawdown] },
    { titolo: 'Honest data', articoli: [lookAheadBias, survivorshipBias, adjustedCloseDividends] },
    { titolo: 'Validation', articoli: [backtestOverfitting, walkForwardAnalysis, monteCarloSimulation, deflatedSharpeRatio] },
    { titolo: 'Capital and portfolio', articoli: [kellyCriterion, blackLitterman] },
    { titolo: 'Tools', articoli: [metatrader5Backtesting] },
  ],
};

verifica(GUIDES);
