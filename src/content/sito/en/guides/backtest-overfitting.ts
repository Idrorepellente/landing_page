import type { Guida } from '../../guide/tipi';

export const backtestOverfitting: Guida = {
  slug: 'backtest-overfitting', originale: 'overfitting-backtest',
  nome: 'Backtest overfitting',
  titolo: 'Backtest overfitting: how to spot it before you go live · Lyra Capital',
  descrizione: 'An overfitted strategy has learned the noise of the past. How much Sharpe you find by pure luck trying 10, 100 or 1,000 variants, and how to protect yourself.',
  h1: 'Overfitting: when the backtest learns the <em>noise</em>.',
  risposta: 'A backtest is overfitted when the strategy is adapted to quirks of past data that will not repeat. The typical sign is an excellent result in the period used to build it and a mediocre one afterward. The main cause is the number of trials: try enough variants and a beautiful curve always turns up.',
  sezioni: [
    {
      id: 'by-luck', titolo: 'How much Sharpe can you find by pure luck?',
      html: `<p>Take strategies with no edge at all, test them on 5 years of daily data and keep the best. This is the Sharpe you should expect to see:</p>
<table><thead><tr><th>Variants tried</th><th>Expected Sharpe of the best</th></tr></thead><tbody>
<tr><td>10</td><td>0.69</td></tr><tr><td>100</td><td>1.12</td></tr><tr><td>1,000</td><td>1.45</td></tr></tbody></table>
<p>A hundred variants isn't many: two parameters with ten values each. A Sharpe of 1.1 found that way is worth as much as a coin toss.</p>
<p>The proof is in what happens next. Out of 1,000 random strategies we picked the 50 best of the first 5 years: average Sharpe <b>0.92</b>. In the following 5 years the same 50 made <b>0.06</b>.</p>`,
      prova: { file: 'en/overfitting.py', esito: '0.92  0.06' },
    },
    {
      id: 'signs', titolo: 'The signs to look for',
      html: `<ul>
<li><b>The result depends on one precise value.</b> It works with a 47-day average, not with 45 or 50. A real effect doesn't vanish when you shift a parameter slightly.</li>
<li><b>All the profit comes from a few days or a single year.</b></li>
<li><b>Many rules, few trades.</b> Thirty trades can't justify 6 parameters.</li>
<li><b>Nobody can say why it should work.</b> The explanation arrives after the curve.</li>
<li><b>Out of sample is much worse than in sample.</b></li>
</ul>`,
    },
    {
      id: 'defenses', titolo: 'How to protect yourself',
      html: `<ol>
<li><b>Start from a hypothesis</b> written before you look at the results.</li>
<li><b>Use natural values</b> for parameters: 21 days for a trading month, 252 for a year, thresholds like 0.05 rather than 0.073.</li>
<li><b>Set aside a period</b> you don't look at until you have finished. As soon as you use it to choose, it stops being out of sample.</li>
<li><b>Measure with <a href="/en/guides/walk-forward-analysis">walk-forward</a></b>, so the judgment doesn't depend on a single cut of the data.</li>
<li><b>Count your trials</b>, discarded ones included, and correct the result with the <a href="/en/guides/deflated-sharpe-ratio">deflated Sharpe</a>.</li>
<li><b>Double the costs.</b> If the strategy dies, it was living inside the spread.</li>
</ol>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>On every result page the first panel is about robustness: the probability that the Sharpe is above zero, Monte Carlo, minimum track record, stability across out-of-sample periods. The verdict is “robust”, “doubtful” or “likely overfit”.</p>
<p>“Doubtful” doesn't mean wrong. It means the data isn't enough to tell it apart from chance. The way to change the verdict is to have more history, not to adjust the parameters until it improves.</p>
<p>When it is the agent that searches for a strategy to reach a goal, part of the data stays hidden from it. The best attempt is measured there once only, and the deflated Sharpe takes into account how many trials it made.</p>`,
    },
  ],
  domande: [
    { domanda: 'How many trades does a credible backtest need?', risposta: 'There is no number that fits everyone: it depends on how much each trade earns relative to how much it swings, and on how many variants you tried. A few dozen trades are usually not enough to rule out chance.' },
    { domanda: 'Is optimizing parameters always overfitting?', risposta: 'No. It becomes overfitting when you judge the strategy on the same data you used to choose the parameters. If you choose on one period and measure on the next, the result stays honest.' },
    { domanda: 'What is PBO?', risposta: 'The probability of backtest overfitting: the probability that the best variant in sample ends up below the median out of sample. Near 50%, the selection isn\'t picking anything useful.' },
  ],
  manuale: { testo: 'How to read the robustness panel', guida: 'User guide', capitolo: 'Robustness: the panel to read first' },
  fonti: [
    { testo: 'Bailey, López de Prado, “The Deflated Sharpe Ratio: Correcting for Selection Bias, Backtest Overfitting and Non-Normality”, 2014', url: 'https://papers.ssrn.com/abstract=2460551' },
  ],
  correlate: ['walk-forward-analysis', 'deflated-sharpe-ratio', 'monte-carlo-simulation'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
