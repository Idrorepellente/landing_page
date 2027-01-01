import type { Guida } from '../../guide/tipi';

export const tradingview: Guida = {
  slug: 'tradingview', originale: 'tradingview',
  nome: 'Lyra and TradingView',
  titolo: 'TradingView backtesting: limits, pricing and an alternative · Lyra Capital',
  descrizione: 'How many bars a TradingView backtest uses, which plan you need for Deep Backtesting and when a validation tool like Lyra makes sense. With official sources.',
  h1: 'Backtesting: Lyra or <em>TradingView</em>?',
  risposta: 'TradingView is the most convenient place to watch markets and try an idea on a chart. Its backtest works on one symbol at a time and long history requires the Premium plan. Lyra is for the next step: finding out whether the result holds out of sample and how it fits in a portfolio. Many people will use both.',
  sezioni: [
    {
      id: 'table', titolo: 'The differences in a table',
      html: `<table><thead><tr><th>What</th><th>Lyra</th><th>TradingView</th></tr></thead><tbody>
<tr><td>Where it runs</td><td>Desktop app, Windows and Linux</td><td>Browser, desktop app and phone</td></tr>
<tr><td>Price</td><td>€0, complete app</td><td>Free; paid plans from $12.95 to $199.95 a month, billed annually</td></tr>
<tr><td>How you write strategies</td><td>Python, blocks or a local copilot</td><td>Pine Script</td></tr>
<tr><td>History in the backtest</td><td>Whatever data you load</td><td>10,000-40,000 bars on paid plans; up to 2 million with Deep Backtesting</td></tr>
<tr><td>Several symbols together</td><td>Yes, with a single pool of capital</td><td>No, one series at a time</td></tr>
<tr><td>Walk-forward</td><td>Built in</td><td>We didn't find it in the strategy documentation</td></tr>
<tr><td>Real orders from a strategy</td><td>MetaTrader 5, on Windows</td><td>Not directly: you go through alerts and external services</td></tr>
<tr><td>Charts and community</td><td>Drawings, Python indicators, footprint and order book from the feed you connect</td><td>Its strong point</td></tr>
</tbody></table>
<p>Verified on December 29, 2026 on the pages listed at the bottom.</p>`,
    },
    {
      id: 'plans', titolo: 'Which TradingView plan do you need for backtesting?',
      html: `<table><thead><tr><th>Plan</th><th>Price per month, billed annually</th><th>Historical bars</th><th>Deep Backtesting</th></tr></thead><tbody>
<tr><td>Essential</td><td>$12.95</td><td>10,000</td><td>No</td></tr>
<tr><td>Plus</td><td>$29.95</td><td>10,000</td><td>No</td></tr>
<tr><td>Premium</td><td>$59.95</td><td>20,000</td><td>Yes</td></tr>
<tr><td>Ultimate</td><td>$199.95</td><td>40,000</td><td>Yes</td></tr>
</tbody></table>
<p>How much is 10,000 bars? On daily data, almost forty years of trading. At 5 minutes, with a US session of 78 bars, <b>about 128 sessions, or six months</b>. Anyone testing intraday strategies soon reaches the limit, and six months contain only one kind of market.</p>
<p>Deep Backtesting goes up to two million bars and one million trades. The results appear in the report, not on the chart.</p>`,
    },
    {
      id: 'execution', titolo: 'How it fills orders',
      html: `<p>With the default settings, a market order decided on one bar is executed at the open of the next. It is the right choice, the same as Lyra's, and it avoids the most common <a href="/en/guides/look-ahead-bias">look-ahead bias</a>. TradingView itself warns that the <code>calc_on_order_fills</code> option can introduce it instead.</p>
<p>Before you believe the result, always check commissions and slippage in the strategy's properties.</p>`,
    },
    {
      id: 'next', titolo: 'What is missing after the first backtest',
      html: `<p>A good report on one symbol doesn't say whether you have found a rule or a coincidence. You need three more answers:</p>
<ul>
<li><b>Does it hold on data it has never seen?</b> With <a href="/en/guides/walk-forward-analysis">walk-forward</a>.</li>
<li><b>How much worse can it get?</b> With <a href="/en/guides/monte-carlo-simulation">Monte Carlo</a> simulation.</li>
<li><b>How many variants did you try?</b> With the <a href="/en/guides/deflated-sharpe-ratio">deflated Sharpe</a>.</li>
</ul>
<p>Lyra runs walk-forward and Monte Carlo together with the backtest, and gives a verdict. It counts the variants when the agent is the one looking for the strategy.</p>`,
    },
    {
      id: 'choice', titolo: 'When each one makes sense',
      html: `<h3>TradingView, if</h3>
<ul><li>you decide by looking at charts and want alerts on your phone even when your computer is off;</li><li>you want to try an indicator on a symbol quickly;</li><li>you are looking for scripts already written by the community.</li></ul>
<h3>Lyra, if</h3>
<ul><li>you test the same rule on many symbols, with a single pool of capital;</li><li>you want out-of-sample checks before you take risk;</li><li>you prefer Python to Pine Script, or blocks to code;</li><li>you want to go live with the same engine as the backtest.</li></ul>`,
    },
  ],
  domande: [
    { domanda: 'Is TradingView backtesting reliable?', risposta: 'The engine executes orders sensibly, but the result depends on costs, length of history and number of variants tried. A good report on a single symbol isn\'t enough to go live.' },
    { domanda: 'Is Deep Backtesting free?', risposta: 'No, it is reserved for the Premium plan and above.' },
    { domanda: 'Can a Pine Script strategy send orders to a broker?', risposta: 'Not directly: the documentation says that strategies and indicators cannot send orders to the markets. You use alerts, connected to an external service.' },
    { domanda: 'Does Lyra read Pine Script?', risposta: 'No. The rule has to be rewritten in Python or with blocks; you can also describe it to the copilot.' },
  ],
  fonti: [
    { testo: 'TradingView: plans and pricing', url: 'https://www.tradingview.com/pricing/' },
    { testo: 'TradingView: how Deep Backtesting works', url: 'https://www.tradingview.com/support/solutions/43000666265-how-deep-backtesting-works/' },
    { testo: 'Pine Script: strategies', url: 'https://www.tradingview.com/pine-script-docs/concepts/strategies/' },
    { testo: 'Pine Script: strategy FAQ', url: 'https://www.tradingview.com/pine-script-docs/faq/strategies/' },
  ],
  correlate: ['strategyquant', 'quantconnect', 'backtrader'],
  pubblicata: '2026-12-29', aggiornata: '2027-01-01',
};
