import { verifica, type Raccolta } from '../raccolta';
import { backtest } from './backtest';
import { drawdown } from './drawdown';
import { lookAheadBias } from './look-ahead-bias';
import { survivorshipBias } from './survivorship-bias';
import { overfittingBacktest } from './overfitting-backtest';
import { walkForward } from './walk-forward';
import { monteCarloBacktest } from './monte-carlo-backtest';
import { sharpeDeflazionato } from './sharpe-ratio-deflazionato';
import { criterioDiKelly } from './criterio-di-kelly';
import { blackLitterman } from './black-litterman';
import { dividendiPrezziRettificati } from './dividendi-prezzi-rettificati';
import { backtestMetatrader5 } from './backtest-metatrader-5';

/** Le guide, divise per tema nell'ordine in cui conviene leggerle. */
export const GUIDE: Raccolta = {
  percorso: '/guide',
  nome: 'Guide',
  titolo: 'Guide al backtest e alla validazione delle strategie · Lyra Capital',
  descrizione: 'Dodici guide per capire se un backtest dice il vero: drawdown, look-ahead e survivorship bias, overfitting, walk-forward, Monte Carlo, Sharpe deflazionato. Con esempi in Python.',
  h1: 'Capire se un backtest dice il <em>vero</em>.',
  sottotitolo: 'Dodici guide brevi, con esempi numerici e, dove c\'è una simulazione, il codice per rifarla.',
  etichetta: 'Guida',
  torna: 'Tutte le guide',
  dopo: 'Da leggere dopo',
  temi: [
    { titolo: 'Le basi', articoli: [backtest, drawdown] },
    { titolo: 'Dati onesti', articoli: [lookAheadBias, survivorshipBias, dividendiPrezziRettificati] },
    { titolo: 'Validazione', articoli: [overfittingBacktest, walkForward, monteCarloBacktest, sharpeDeflazionato] },
    { titolo: 'Capitale e portafoglio', articoli: [criterioDiKelly, blackLitterman] },
    { titolo: 'Strumenti', articoli: [backtestMetatrader5] },
  ],
};

verifica(GUIDE);
