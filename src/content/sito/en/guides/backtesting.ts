import type { Guida } from '../../guide/tipi';

export const backtesting: Guida = {
  slug: 'backtesting', originale: 'backtest',
  nome: 'Backtesting',
  titolo: 'Backtesting: what it is, how to do it and when to trust it · Lyra Capital',
  descrizione: 'A backtest applies a strategy\'s rules to past prices to see how it would have done. How to run one in six steps, which numbers to read and how much costs matter.',
  h1: 'Backtesting: what it proves and what it <em>doesn\'t</em>.',
  risposta: 'A backtest applies the rules of a trading strategy to past prices and works out how it would have done, costs included. It is there to discard ideas that don\'t work and to learn the risks of the ones that remain. It is not a forecast: it tells you how a rule would have behaved, not how it will behave.',
  sezioni: [
    {
      id: 'how-to', titolo: 'How to run a backtest, in six steps',
      html: `<ol>
<li><b>Write the rules before you look at the results.</b> What you buy, when you get in, when you get out, how much capital you use. If a rule can't be written down, it can't be tested.</li>
<li><b>Choose suitable data.</b> Enough years to contain at least one deep decline, <a href="/en/guides/adjusted-close-dividends">prices adjusted</a> for dividends and splits, and also the stocks that <a href="/en/guides/survivorship-bias">no longer exist</a> today.</li>
<li><b>Decide on one bar, execute on the next.</b> If the strategy buys at the same price it used to decide, it knows the future: that is <a href="/en/guides/look-ahead-bias">look-ahead bias</a>.</li>
<li><b>Subtract the costs.</b> Commissions, spread and slippage, meaning the difference between the price you wanted and the one you get.</li>
<li><b>Set aside a period you never look at.</b> Use it for the final check, or repeat the test over several windows with <a href="/en/guides/walk-forward-analysis">walk-forward</a>.</li>
<li><b>Try to break it.</b> Double the costs, nudge the parameters, change the period. A real edge gets worse, but it doesn't disappear.</li>
</ol>`,
    },
    {
      id: 'costs', titolo: 'How much costs matter: an example',
      html: `<p>We simulated 200 markets over 10 years, built on purpose with a little trend to exploit. The rule is in the market when the price is above its 10-day average and out when it is below. That makes about 42 trades a year, counting entries and exits.</p>
<table><thead><tr><th>Cost per trade</th><th>Median annual return</th></tr></thead><tbody>
<tr><td>Zero</td><td>7.2%</td></tr>
<tr><td>0.05%</td><td>5.0%</td></tr>
<tr><td>0.10%</td><td>2.9%</td></tr>
<tr><td>0.20%</td><td>-1.4%</td></tr></tbody></table>
<p>The rule is the same and the edge is really there, yet at 0.20% per trade it loses money. The more a strategy trades, the more the result depends on a good estimate of costs.</p>`,
      prova: { file: 'en/backtest-costs.py', esito: 'trades per year: 42\ncost 0.00%  annual return 7.2%\ncost 0.05%  annual return 5.0%\ncost 0.10%  annual return 2.9%\ncost 0.20%  annual return -1.4%' },
    },
    {
      id: 'numbers', titolo: 'Which numbers to look at',
      html: `<ul>
<li><b><a href="/en/guides/drawdown">Maximum drawdown</a>.</b> The worst loss from a peak. It tells you whether you could stick with the strategy to the end.</li>
<li><b>Sharpe ratio.</b> How much it returns relative to how much it swings. If you tried many variants it has to be <a href="/en/guides/deflated-sharpe-ratio">corrected for the number of trials</a>.</li>
<li><b>Comparison with the market.</b> A strategy that returns 9% while the index makes 10% has added nothing.</li>
<li><b>Number of trades.</b> Twenty lucky trades happen. You need enough cases to tell a method from a stroke of luck.</li>
</ul>
<p>The percentage of winning trades says little on its own: you can win nine times out of ten and still lose money.</p>`,
    },
    {
      id: 'mistakes', titolo: 'Why a good backtest disappoints live',
      html: `<p>The most common cause is selection. If you try a hundred variants and keep the best, part of that result is luck, and luck doesn't repeat: that is <a href="/en/guides/backtest-overfitting">overfitting</a>. Next come data that contains future information and costs that were estimated too low.</p>
<p>Then there is a limit no method removes: markets change. That is why a backtest is followed by a period in simulation, with the broker's real prices and no real money.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>Lyra's engine decides on the closed bar and enters on the next one, and subtracts estimated commissions and slippage. You choose the strategy, press <i>Run backtest</i> and the job runs on your computer.</p>
<p>Next to the numbers you find the robustness verdict. “Doubtful” doesn't mean the strategy is wrong: it means the data isn't enough to tell it apart from chance.</p>`,
    },
  ],
  domande: [
    { domanda: 'Are backtest and backtesting the same thing?', risposta: 'In practice, yes. Backtesting is the activity, a backtest is the single test with its result.' },
    { domanda: 'How many years of data do I need?', risposta: 'It depends on how often the strategy trades. With daily data it is wise to cover at least ten years and several market phases, including a deep decline.' },
    { domanda: 'Can I backtest without coding?', risposta: 'Yes. You can use a spreadsheet for simple rules, or a program that builds the strategy from blocks. Rules, data and costs need the same care either way.' },
    { domanda: 'Does a positive backtest guarantee profits?', risposta: 'No. Past results, simulated ones included, do not guarantee future ones. A backtest is mostly useful for discarding strategies that don\'t hold up.' },
  ],
  manuale: { testo: 'From the first backtest to the first result', guida: 'User guide', capitolo: 'The order in which you work' },
  fonti: [],
  correlate: ['drawdown', 'backtest-overfitting', 'walk-forward-analysis'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
