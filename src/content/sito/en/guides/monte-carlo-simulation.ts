import type { Guida } from '../../guide/tipi';

export const monteCarloSimulation: Guida = {
  slug: 'monte-carlo-simulation', originale: 'monte-carlo-backtest',
  nome: 'Monte Carlo simulation',
  titolo: 'Monte Carlo simulation for trading strategies: a practical guide · Lyra Capital',
  descrizione: 'Monte Carlo simulation reshuffles a backtest\'s returns to see how many other histories were possible. Why to use blocks, Python code and mistakes to avoid.',
  h1: 'Monte Carlo: your curve is just one of <em>thousands</em>.',
  risposta: 'In a backtest, Monte Carlo simulation rebuilds thousands of alternative histories by reshuffling the returns you obtained. It does two things: it shows how deep the drawdown can get with the same kind of returns, and how uncertain the Sharpe you measured is. It doesn\'t correct mistakes in the original backtest.',
  sezioni: [
    {
      id: 'example', titolo: 'What it shows, with an example',
      html: `<p>A strategy simulated on 5 years of daily data had a <a href="/en/guides/drawdown">maximum drawdown</a> of <b>22%</b>, with a Sharpe of <b>0.49</b>. We reshuffled its returns 5,000 times, in one-month blocks:</p>
<table><thead><tr><th></th><th>Actual history</th><th>5,000 runs</th></tr></thead><tbody>
<tr><td>Maximum drawdown</td><td>22%</td><td>half of the runs above 22%, one in twenty above 38%</td></tr>
<tr><td>Sharpe</td><td>0.49</td><td>between -0.31 and 1.28 in 90% of cases</td></tr></tbody></table>
<p>Two practical consequences. If your limit is a 25% drawdown, this strategy can easily exceed it even though it never did in the past. And five years aren't enough to say the Sharpe is positive.</p>`,
      prova: { file: 'en/monte-carlo.py', esito: 'history    drawdown 22%  Sharpe 0.49\n5000 runs  drawdown 22% / 38%  Sharpe from -0.31 to 1.28' },
    },
    {
      id: 'methods', titolo: 'The three ways to reshuffle',
      html: `<ul>
<li><b>Changing the order of trades.</b> The most common in trading software. The final compounded profit stays the same and only the path changes: it says something about drawdown and nothing about the Sharpe.</li>
<li><b>Resampling single days</b> with replacement. The final result changes too, but every day is treated as independent of the others.</li>
<li><b>Resampling in blocks.</b> You draw pieces of history several weeks long, so turbulent phases stay together as they do in real markets. This is the method to prefer with daily data.</li>
</ul>
<p>Block length is a compromise: too short breaks the links between days, too long produces copies of the same history. One trading month is a good starting point.</p>`,
    },
    {
      id: 'limits', titolo: 'What it can\'t tell you',
      html: `<ul>
<li><b>It doesn't see what never happened.</b> If there is no crash in the period, no run will contain one.</li>
<li><b>It doesn't find mistakes.</b> A backtest with <a href="/en/guides/look-ahead-bias">look-ahead bias</a> passes Monte Carlo with flying colors.</li>
<li><b>It doesn't correct for selection.</b> If you picked the strategy out of a hundred, you need the <a href="/en/guides/deflated-sharpe-ratio">deflated Sharpe</a>.</li>
</ul>
<p>That is why it is applied to out-of-sample returns, never to the ones the strategy was built on.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>Lyra runs a block Monte Carlo on the out-of-sample returns of the walk-forward and reports its p-value in the robustness panel: how often, reshuffling the data, a lucky case would have done just as well. The smaller, the better.</p>
<p>Next to it is the minimum track record: how long the strategy would have to trade for the result to be credible. If it is longer than the period tested, the history isn't enough yet.</p>`,
    },
  ],
  domande: [
    { domanda: 'How many simulations do I need?', risposta: 'A few hundred are enough for the median. To read the tail well, such as the worst case in twenty, stay between 1,000 and 10,000.' },
    { domanda: 'Which drawdown should I use to size my capital?', risposta: 'It is more cautious to use a high percentile of the runs, such as the 95th, rather than the historical maximum, which is a single observation.' },
    { domanda: 'Are Monte Carlo and walk-forward alternatives?', risposta: 'No. Walk-forward produces out-of-sample returns, Monte Carlo measures how uncertain they are. Use them in that order.' },
  ],
  manuale: { testo: 'The p-value and the minimum track record', guida: 'User guide', capitolo: 'Robustness: the panel to read first' },
  fonti: [],
  correlate: ['deflated-sharpe-ratio', 'walk-forward-analysis', 'kelly-criterion'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
