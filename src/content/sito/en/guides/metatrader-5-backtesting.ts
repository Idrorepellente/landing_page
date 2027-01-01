import type { Guida } from '../../guide/tipi';

export const metatrader5Backtesting: Guida = {
  slug: 'metatrader-5-backtesting', originale: 'backtest-metatrader-5',
  nome: 'MetaTrader 5 backtesting',
  titolo: 'MetaTrader 5 backtesting: settings and mistakes to avoid · Lyra Capital',
  descrizione: 'How to run a reliable backtest with the MetaTrader 5 Strategy Tester: which tick model to choose, forward testing, commissions and delays, and why live is different.',
  h1: 'MetaTrader 5 backtesting: the settings that <em>matter</em>.',
  risposta: 'MetaTrader 5 has a built-in tester that runs Expert Advisors on your broker\'s data. For a reliable result choose the model based on real ticks, set commissions and execution delay, reserve a period for the forward test and count how many combinations you tried. The “open prices only” model is fine only for strategies that decide at the start of the bar.',
  sezioni: [
    {
      id: 'models', titolo: 'Which tick model should you choose?',
      html: `<table><thead><tr><th>Model</th><th>What it does</th><th>When to use it</th></tr></thead><tbody>
<tr><td>Every tick based on real ticks</td><td>Uses the ticks recorded by the broker, with a spread that changes within the minute</td><td>The final test, and any strategy with tight stops or intraday trading</td></tr>
<tr><td>Every tick</td><td>Generates ticks from one-minute bars, with a fixed spread within the minute</td><td>When real ticks are missing</td></tr>
<tr><td>1 minute OHLC</td><td>Uses only the four prices of each minute</td><td>First tests, strategies with wide targets</td></tr>
<tr><td>Open prices only</td><td>Runs the code once, at the open of the bar</td><td>Strategies that decide only on a closed bar</td></tr></tbody></table>
<p>Even with real ticks, where they are missing the tester generates them itself. Before you trust a distant period, check when your broker's real ticks begin.</p>
<p>A useful check is to repeat the same test with two models. If the result changes a lot, the strategy depends on what happens inside the bar, and that is where the data is least certain.</p>`,
    },
    {
      id: 'settings', titolo: 'The settings you shouldn\'t leave as they are',
      html: `<ul>
<li><b>Commissions.</b> They are entered in the tester's advanced settings. Check that they match your account.</li>
<li><b>Execution delay.</b> Try a fixed delay close to your ping, then the random one. A strategy that dies with a few tenths of a second can't be executed.</li>
<li><b>Profit in pips.</b> Leave it off for the final test: it excludes swaps and commissions and doesn't check margin.</li>
<li><b>Deposit and leverage</b> equal to the ones you will really use.</li>
</ul>`,
    },
    {
      id: 'forward', titolo: 'Optimization and forward testing',
      html: `<p>Optimization tries many combinations of parameters and ranks them. The first in the ranking is, almost by definition, the luckiest one: that is the problem of <a href="/en/guides/backtest-overfitting">overfitting</a>.</p>
<p>The <b>Forward</b> option reserves the final part of the period, for example a third or a quarter, and tests only the best combinations there. See whether those that were good before stay good after, and be wary if the best is surrounded by mediocre combinations.</p>
<p>It is a single cut, though. If you look at the forward period, change something and try again, that period is no longer out of sample. <a href="/en/guides/walk-forward-analysis">Walk-forward</a> repeats the cut along the whole history.</p>`,
    },
    {
      id: 'live-is-different', titolo: 'Why live results are different',
      html: `<p>The most common causes are the real spread, slippage, server time and the prices themselves, which in forex change from one broker to another.</p>
<p>The last one matters more than people think. In a two-day test of ours on 15-minute currency pairs, the live strategy made 21 trades; the backtest on another source's prices made 13, and only 9 were the same. And yet the returns of the two sources had a correlation between 0.95 and 0.97.</p>
<p>The conclusion: before you look for a mistake in the strategy, rerun the backtest on the same bars the live strategy saw.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'What Lyra adds to MetaTrader 5',
      html: `<p>Lyra doesn't replace the MT5 tester and doesn't read Expert Advisor files. You write strategies in Python or with blocks, validate them with walk-forward and Monte Carlo, and then a runner sends the orders to the MT5 terminal installed on your computer, on netting and hedging accounts. You start in simulation; real orders require an explicit confirmation for that account.</p>
<p>After a live period, the <b>Run on the live bars</b> command reruns the backtest on the bars the broker gave the runner: it is the comparison described above.</p>`,
    },
  ],
  domande: [
    { domanda: 'Is MetaTrader 5 backtesting free?', risposta: 'Yes, the tester is included in the terminal, which is free. You need an account with a broker, even a demo one, for the historical data.' },
    { domanda: 'How many years of data do I need?', risposta: 'Enough to cover different market phases. For an intraday strategy the available real ticks matter too, and they often cover a shorter period than the bars.' },
    { domanda: 'Can I backtest in Python with MT5 data?', risposta: 'Yes. MetaTrader provides a Python library that reads bars and ticks from the open terminal. The built-in tester, however, runs only MQL5 programs: in Python you have to add the backtesting engine.' },
  ],
  manuale: { testo: 'Rerunning the backtest on the live bars', guida: 'User guide', capitolo: 'Running on the live bars' },
  fonti: [
    { testo: 'MetaTrader 5 Help, “Real and generated ticks”', url: 'https://www.metatrader5.com/en/terminal/help/algotrading/tick_generation' },
    { testo: 'MetaTrader 5 Help, “Strategy testing”', url: 'https://www.metatrader5.com/en/terminal/help/algotrading/testing' },
    { testo: 'MetaTrader 5 Help, “Strategy optimization”', url: 'https://www.metatrader5.com/en/terminal/help/algotrading/strategy_optimization' },
  ],
  correlate: ['walk-forward-analysis', 'backtest-overfitting', 'adjusted-close-dividends'],
  pubblicata: '2026-12-29', aggiornata: '2027-01-01',
};
