import type { Guida } from '../../guide/tipi';

export const drawdown: Guida = {
  slug: 'drawdown', originale: 'drawdown',
  nome: 'Drawdown',
  titolo: 'Drawdown: meaning, calculation and recovery · Lyra Capital',
  descrizione: 'Drawdown is the loss from the last peak. How to calculate maximum drawdown, how much you have to gain to recover, and why the future one will probably be worse.',
  h1: 'Drawdown: how much you lose before you <em>recover</em>.',
  risposta: 'Drawdown is the loss, in percent, from the most recent peak in capital. If an account rises to €12,000 and falls to €9,000, the drawdown is 25%, even if it started from €8,000. Maximum drawdown is the deepest one over the whole period: it measures how much you would have had to endure.',
  sezioni: [
    {
      id: 'calculation', titolo: 'How to calculate it',
      html: `<p>For each day you take the highest value reached so far and measure how far you have fallen from it:</p>
<p><b>drawdown = (peak − today's value) / peak</b></p>
<p>Maximum drawdown is the largest number in this series. With €12,000 and €9,000: (12,000 − 9,000) / 12,000 = 25%.</p>
<p>It should be calculated on the value of the account day by day, open positions included. If you count only closed trades, losses in progress vanish and the number looks better.</p>`,
    },
    {
      id: 'recovery', titolo: 'How much you have to gain to recover',
      html: `<p>A loss and the gain that cancels it are not equal, because after the loss you start again from a smaller amount of capital.</p>
<table><thead><tr><th>Drawdown</th><th>Gain needed to return to the peak</th></tr></thead><tbody>
<tr><td>10%</td><td>11%</td></tr>
<tr><td>20%</td><td>25%</td></tr>
<tr><td>30%</td><td>43%</td></tr>
<tr><td>50%</td><td>100%</td></tr>
<tr><td>70%</td><td>233%</td></tr></tbody></table>
<p>The formula is: gain = drawdown / (1 − drawdown). A real case: between October 2007 and March 2009 the S&amp;P 500 lost 56.8%, dividends excluded. To return to its peak it had to gain about 131%, and it got there in March 2013.</p>`,
    },
    {
      id: 'time', titolo: 'Why the future one will be worse',
      html: `<p>Maximum drawdown can only grow with time. We simulated a good strategy 2,000 times, one that returns 10% a year with 10% volatility, so a Sharpe of 1:</p>
<table><thead><tr><th>Length</th><th>Maximum drawdown, typical case</th><th>One case in twenty, more than</th><th>Longest time below the peak, typical case</th></tr></thead><tbody>
<tr><td>1 year</td><td>8%</td><td>15%</td><td>5 months</td></tr>
<tr><td>5 years</td><td>13%</td><td>22%</td><td>15 months</td></tr>
<tr><td>10 years</td><td>16%</td><td>25%</td><td>22 months</td></tr>
<tr><td>20 years</td><td>19%</td><td>29%</td><td>31 months</td></tr></tbody></table>
<p>Two consequences. You can't compare the drawdowns of two strategies measured over periods of different length. And even a strategy that works can stay below its peak for more than a year without anything being broken.</p>
<p>Real markets have extreme days more often than this simulation: treat these numbers as optimistic.</p>`,
      prova: { file: 'en/drawdown.py', esito: ' 1 years  drawdown 8% / 15%  below the peak 5 months\n 5 years  drawdown 13% / 22%  below the peak 15 months\n10 years  drawdown 16% / 25%  below the peak 22 months\n20 years  drawdown 19% / 29%  below the peak 31 months' },
    },
    {
      id: 'use', titolo: 'How to use it to decide',
      html: `<ul>
<li><b>Set the limit before you start.</b> How much can you lose without closing everything out of fear? A strategy abandoned at the bottom turns the drawdown into a real loss.</li>
<li><b>Don't trust the historical number.</b> It is a single observation. A <a href="/en/guides/monte-carlo-simulation">Monte Carlo simulation</a> shows how much worse it could have been with the same returns.</li>
<li><b>Adjust position size.</b> With half the capital invested, the drawdown is about half. This is the reasoning behind the fractional <a href="/en/guides/kelly-criterion">Kelly criterion</a>.</li>
<li><b>Look at the duration too.</b> A 15% recovered in two months and a 15% that lasts three years are two different experiences.</li>
</ul>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>Lyra compares the maximum drawdown of every strategy with a 15% limit and marks it in red when it goes over. The drawdown chart also shows how long each decline lasts.</p>
<p>Live, there is a three-level automatic stop, on by default. A strategy that loses 8% from its peak is suspended for 30 days. If the account falls 20% from its peak, Lyra closes the positions on its own instruments and opens no others. In a market that moves suddenly the loss can still go past the threshold.</p>`,
    },
  ],
  domande: [
    { domanda: 'What is the difference between drawdown and loss?', risposta: 'A loss is measured from the starting capital, a drawdown from the highest point reached. An account can be in profit and in drawdown at the same time.' },
    { domanda: 'What is a good maximum drawdown?', risposta: 'One you can live with without abandoning the strategy. Read it together with the return and the length of the period: 10% over one year and 10% over twenty years are not the same result.' },
    { domanda: 'What is the Calmar ratio?', risposta: 'The annual return divided by the maximum drawdown. It tells you how much a strategy returns for each point of loss endured. Compare it only between periods of equal length.' },
    { domanda: 'Does a stop loss prevent drawdown?', risposta: 'No. It limits the loss on a single trade, but many small losses in a row still add up to a drawdown.' },
  ],
  manuale: { testo: 'The three-level automatic stop', guida: 'User guide', capitolo: 'The kill-switch' },
  fonti: [
    { testo: 'Magdon-Ismail and Atiya, “Maximum Drawdown”: how drawdown, Sharpe and duration are linked', url: 'https://papers.ssrn.com/abstract=874069' },
    { testo: 'Plus500, S&P 500 corrections since 1950 and recovery times', url: 'https://us.plus500.com/en/newsandmarketinsights/stock-market-corrections-since-1950' },
  ],
  correlate: ['monte-carlo-simulation', 'kelly-criterion', 'backtesting'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
