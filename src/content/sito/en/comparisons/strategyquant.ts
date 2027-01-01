import type { Guida } from '../../guide/tipi';

export const strategyquant: Guida = {
  slug: 'strategyquant', originale: 'strategyquant',
  nome: 'Lyra and StrategyQuant',
  titolo: 'StrategyQuant X: pricing, licenses and comparison with Lyra · Lyra Capital',
  descrizione: 'StrategyQuant X generates strategies and exports them to MetaTrader and TradeStation, from $1,290. Lyra is free and starts from your idea. Pricing, robustness tests and differences.',
  h1: 'Lyra or <em>StrategyQuant</em>?',
  risposta: 'StrategyQuant X is made to generate thousands of strategies without writing code, filter them and export them as expert advisors. Lyra is made to start from an idea of yours, validate it out of sample and combine it in a portfolio, with plain Python code. StrategyQuant starts at $1,290, Lyra is free.',
  sezioni: [
    {
      id: 'table', titolo: 'The differences in a table',
      html: `<table><thead><tr><th>What</th><th>Lyra</th><th>StrategyQuant X</th></tr></thead><tbody>
<tr><td>Price</td><td>€0, complete app</td><td>$1,290, $1,490 or $2,900, lifetime license</td></tr>
<tr><td>Updates</td><td>Included</td><td>One year, then $300 a year; lifetime with Ultimate</td></tr>
<tr><td>Trial</td><td>Not needed: the free plan doesn't expire</td><td>14 days, with all features</td></tr>
<tr><td>Systems</td><td>Windows and Linux</td><td>Windows, Mac and Linux</td></tr>
<tr><td>How a strategy is born</td><td>Python, blocks, local copilot, genetic evolution</td><td>Automatic and genetic generation, no-code editor</td></tr>
<tr><td>What you get</td><td>A Python file that runs in the app</td><td>Code for MetaTrader 4 and 5, TradeStation, MultiCharts</td></tr>
<tr><td>Walk-forward</td><td>Built in, with fixed parameters</td><td>With re-optimization, plus a walk-forward matrix</td></tr>
<tr><td>Real orders</td><td>From the app to MetaTrader 5, on Windows</td><td>From the platform you export the code to</td></tr>
</tbody></table>
<p>Verified on December 29, 2026 on the pages listed at the bottom.</p>`,
    },
    {
      id: 'pricing', titolo: 'How much does StrategyQuant X cost?',
      html: `<ul>
<li><b>Starter, $1,290.</b> Generator, retester and editor. Advanced robustness tests and the optimizer are missing.</li>
<li><b>Professional, $1,490.</b> Adds advanced tests, the optimizer and custom projects.</li>
<li><b>Ultimate, $2,900.</b> Everything, with lifetime updates and lifetime stock and futures data.</li>
</ul>
<p>You can pay in twelve installments. The license covers one computer. These are the prices on December 29, 2026; next to Professional and Ultimate the site shows, crossed out, $1,790 and $4,900.</p>`,
    },
    {
      id: 'generating', titolo: 'Generating strategies or starting from an idea',
      html: `<p>A generator tries a huge number of combinations and keeps the best. It is fast, but the more trials you make, the easier it is for the best one to be merely lucky: that is the problem of <a href="/en/guides/backtest-overfitting">overfitting</a>. StrategyQuant tackles it with a series of checks: more precise data, other markets, Monte Carlo on trades and parameters, walk-forward.</p>
<p>Lyra has genetic evolution too, measured on data it has never seen, but normal work starts from a rule you can explain. When the agent is the one looking for the strategy, Lyra counts the attempts and uses the <a href="/en/guides/deflated-sharpe-ratio">deflated Sharpe</a>, which raises the bar with the number of attempts.</p>`,
    },
    {
      id: 'validation', titolo: 'Robustness tests',
      html: `<p>Here the two tools are close, with two different choices on <a href="/en/guides/walk-forward-analysis">walk-forward</a>.</p>
<ul>
<li><b>StrategyQuant</b> re-optimizes the parameters at every window. Its matrix repeats the test with different windows, to see whether the result depends on how you cut them.</li>
<li><b>Lyra</b> keeps the parameters fixed and measures only the out-of-sample stretches. Then it sums everything up in a verdict from 0 to 100.</li>
</ul>
<p>If you re-optimize often and want to choose how frequently to do it, StrategyQuant's matrix is a better fit.</p>`,
    },
    {
      id: 'choice', titolo: 'When each one makes sense',
      html: `<h3>StrategyQuant, if</h3>
<ul><li>you want to generate many strategies for forex, CFDs or futures without programming;</li><li>you need code ready for MetaTrader 4, TradeStation or MultiCharts;</li><li>you work on a Mac.</li></ul>
<h3>Lyra, if</h3>
<ul><li>you want to start without buying a license;</li><li>you program in Python, or want to be able to read and change the rules;</li><li>you think in portfolios: 14 weight modes, from HRP to Black-Litterman, and risk overlays;</li><li>you want backtest and live to use the same engine, without going through another platform.</li></ul>`,
    },
  ],
  domande: [
    { domanda: 'Is StrategyQuant a subscription?', risposta: 'No, the license is for life even when you pay for it in twelve installments. With Starter and Professional, updates and support after the first year cost $300 a year.' },
    { domanda: 'Is there a free alternative to StrategyQuant?', risposta: 'Lyra is free and has blocks, genetic evolution, walk-forward and Monte Carlo. It doesn\'t export expert advisors: strategies run in the app, which sends the orders to MetaTrader 5.' },
    { domanda: 'Does Lyra export to MQL5 or EasyLanguage?', risposta: 'No. A Lyra strategy is a Python file and the orders go out from the app\'s runner.' },
  ],
  fonti: [
    { testo: 'StrategyQuant: pricing and licenses', url: 'https://strategyquant.com/pricing/' },
    { testo: 'StrategyQuant: trial and supported systems', url: 'https://strategyquant.com/faq/' },
    { testo: 'StrategyQuant: engines and export', url: 'https://strategyquant.com/doc/strategyquant/backtesting-engines-metatrader-4metatrader-5-tradestation-%C2%B7-ninjatrader/' },
    { testo: 'StrategyQuant: robustness cross checks', url: 'https://strategyquant.com/doc/strategyquant/cross-checks-automated-strategy-robustness-tests/' },
    { testo: 'StrategyQuant: walk-forward matrix', url: 'https://strategyquant.com/doc-new/walk-forward-matrix/' },
  ],
  correlate: ['tradingview', 'quantconnect', 'backtrader'],
  pubblicata: '2026-12-29', aggiornata: '2027-01-01',
};
