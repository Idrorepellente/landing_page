import type { Guida } from '../../guide/tipi';

export const kellyCriterion: Guida = {
  slug: 'kelly-criterion', originale: 'criterio-di-kelly',
  nome: 'Kelly criterion',
  titolo: 'Kelly criterion in trading: formula, example and risks · Lyra Capital',
  descrizione: 'The Kelly criterion tells you how much capital to risk to grow an account as fast as possible. Formula, a 20-year simulation and why people use half Kelly.',
  h1: 'Kelly criterion: how much to risk, and why <em>less</em>.',
  risposta: 'The Kelly criterion gives the share of capital that maximizes long-run growth. For a strategy it is the return above cash divided by the variance; for a bet it is p − (1 − p)/b. It assumes, however, that you know your exact edge. Since in reality that is an estimate, people usually use a fraction of it, half or less.',
  sezioni: [
    {
      id: 'formula', titolo: 'The formula',
      html: `<p>For a bet that wins with probability <i>p</i> and pays <i>b</i> times the stake:</p>
<p class="formula">f* = p − (1 − p) / b</p>
<p>With 55% wins and gains equal to losses, f* = 0.55 − 0.45 = 10% of capital.</p>
<p>For a strategy with annual return μ above cash and annual volatility σ:</p>
<p class="formula">f* = μ / σ²</p>
<p>With μ = 8% and σ = 16% you get 0.08 / 0.0256 = <b>3.1</b>: leverage of more than three times. That is the first sign that the formula, taken literally, is aggressive.</p>`,
    },
    {
      id: 'simulation', titolo: 'What really happens over 20 years?',
      html: `<p>We simulated 2,000 20-year histories of the strategy above, with the edge known exactly. Only the Kelly fraction changes:</p>
<table><thead><tr><th>Fraction</th><th>Leverage</th><th>Median annual growth</th><th>Median maximum drawdown</th></tr></thead><tbody>
<tr><td>A quarter</td><td>0.78</td><td>5.5%</td><td>31%</td></tr>
<tr><td>Half</td><td>1.56</td><td>9.7%</td><td>55%</td></tr>
<tr><td>Full Kelly</td><td>3.13</td><td>13.0%</td><td>84%</td></tr>
<tr><td>Double</td><td>6.25</td><td>-0.7%</td><td>99%</td></tr></tbody></table>
<p>Full Kelly grows faster, but in the typical case it goes through an 84% loss. Halving it keeps about 75% of the growth with half the swings. Doubling it makes the growth disappear.</p>`,
      prova: { file: 'en/kelly.py', esito: '0.25  leverage 0.78  growth 5.5%  drawdown 31%\n 0.5  leverage 1.56  growth 9.7%  drawdown 55%\n   1  leverage 3.12  growth 13.0%  drawdown 84%\n   2  leverage 6.25  growth -0.7%  drawdown 99%' },
    },
    {
      id: 'error', titolo: 'The real problem: the edge is an estimate',
      html: `<p>With 16% volatility, after 10 years of data the average return still has a standard error of about 5 points a year (16% divided by the square root of 10). A strategy that returned 8% may really be worth 4%. In that case the Kelly you calculated is double the right one, which is the last row of the table.</p>
<p>The error isn't symmetric: risking half the right amount costs a quarter of the growth, risking double wipes it out. That is why, when in doubt, you stay below.</p>`,
    },
    {
      id: 'use', titolo: 'How to use it without getting hurt',
      html: `<ol>
<li>Calculate it on returns that are <b>out of sample and net of costs</b>.</li>
<li>Use <b>half or a quarter</b> of the value you get.</li>
<li>Still put a <b>cap on leverage</b> and on the weight of each position.</li>
<li>With several strategies look at the <b>correlations</b>: two bets on the same idea don't add up as if they were independent.</li>
</ol>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>Kelly is one of the ways a project can spread capital across strategies. The weights are recalculated on fixed dates, normally every 63 trading days, and each time they see only the earlier days.</p>
<p>The difference can be measured. In our tests Kelly and Black-Litterman, estimated once on the full period, gained about <b>0.13 of Sharpe</b> more than the same methods calculated only on the past. That was knowledge of the future, not skill. Methods that look only at risk lost almost nothing.</p>`,
    },
  ],
  domande: [
    { domanda: 'What is half Kelly?', risposta: 'Using half the share given by the formula. In theory it keeps three quarters of the growth and halves the volatility, and it leaves room if the edge was overestimated.' },
    { domanda: 'Can the Kelly criterion give a negative value?', risposta: 'Yes: it means the edge is negative and the right share is zero.' },
    { domanda: 'Does Kelly work for discretionary trading?', risposta: 'Only if you know your win probability and win/loss ratio from many trades that are similar to each other. With few cases the result is mostly noise.' },
  ],
  manuale: { testo: 'Weights decided only on the past', guida: 'User guide', capitolo: 'The weights are decided with the past only' },
  fonti: [
    { testo: 'Edward O. Thorp, “The Kelly Criterion in Blackjack, Sports Betting, and the Stock Market”, 2006', url: 'https://www.gwern.net/doc/statistics/decision/2006-thorp.pdf' },
  ],
  correlate: ['black-litterman', 'monte-carlo-simulation', 'deflated-sharpe-ratio'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
