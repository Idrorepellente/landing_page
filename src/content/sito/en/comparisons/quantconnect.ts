import type { Guida } from '../../guide/tipi';

export const quantconnect: Guida = {
  slug: 'quantconnect', originale: 'quantconnect',
  nome: 'Lyra and QuantConnect',
  titolo: 'QuantConnect: pricing, limits and comparison with Lyra · Lyra Capital',
  descrizione: 'QuantConnect works in the cloud with US stock data included; Lyra runs on your computer with your own data. Pricing, validation, brokers and when each one makes sense.',
  h1: 'Lyra or <em>QuantConnect</em>?',
  risposta: 'Choose QuantConnect if you need ready-made US data, delisted stocks included, many brokers and servers that are always on. Choose Lyra if you want to work on your own computer with your own data, even without writing code, and have out-of-sample validation already built in and free.',
  sezioni: [
    {
      id: 'table', titolo: 'The differences in a table',
      html: `<table><thead><tr><th>What</th><th>Lyra</th><th>QuantConnect</th></tr></thead><tbody>
<tr><td>Where it runs</td><td>Desktop app, Windows and Linux</td><td>Cloud; locally with LEAN CLI, on a paid plan</td></tr>
<tr><td>How you write strategies</td><td>Python, blocks or a local copilot</td><td>Python or C#</td></tr>
<tr><td>Price to start</td><td>€0, complete app</td><td>Free plan, with an initial credit for backtests</td></tr>
<tr><td>Price for live trading</td><td>€0</td><td>Requires a paid plan</td></tr>
<tr><td>US stock data</td><td>You bring it: files, Yahoo, Polygon, dxFeed</td><td>Included in the cloud: about 27,500 stocks since 1998, delisted ones too</td></tr>
<tr><td>Walk-forward</td><td>Built in, with fixed parameters</td><td>You program it in the algorithm</td></tr>
<tr><td>Brokers for real orders</td><td>MetaTrader 5, on Windows</td><td>More than twenty, including Interactive Brokers, Schwab and Kraken</td></tr>
<tr><td>Engine code</td><td>Not public; your strategies remain plain Python files</td><td>LEAN, the engine, is open source</td></tr>
</tbody></table>
<p>Verified on December 29, 2026 on the pages listed at the bottom; brokers on January 1, 2027.</p>`,
    },
    {
      id: 'pricing', titolo: 'How much does QuantConnect cost?',
      html: `<p>The free plan gives you one backtest node and one research node. The documentation indicates an initial credit of $10, obtained with a one-time $1 charge, and a cost of $0.25 for each backtest on the base node. Second and tick data, the CLI for working locally and live trading start from the Researcher plan.</p>
<p>On paid plans the price depends on the servers you choose. A review that read the price list on November 8, 2026 reports <b>$84 a month</b> for the configuration recommended for one person, with one backtest node, one research node, one live node and one for the assistant.</p>
<p>In Lyra the complete app is free, live runners included. The <a href="/en/pricing">paid plans</a> open after the beta and concern data, selling in the marketplace and the share of earnings on capital, not the use of the app.</p>`,
    },
    {
      id: 'data', titolo: 'Data: QuantConnect\'s strength',
      html: `<p>QuantConnect's US stock archive includes delisted stocks and is declared free of <a href="/en/guides/survivorship-bias">survivorship bias</a>. In the cloud you use it at no extra cost. Downloading it to your own computer is paid for separately.</p>
<p>In Lyra you bring the data, and the ready-made universe is today's: the survivorship bias is there and it is declared. If your strategy chooses among hundreds of US stocks over twenty years, QuantConnect starts with an advantage.</p>`,
    },
    {
      id: 'validation', titolo: 'Validation: Lyra\'s strength',
      html: `<p>QuantConnect explains overfitting well and recommends walk-forward. To do it you write the optimization function, the objective and the schedule in the algorithm.</p>
<p>In Lyra <a href="/en/guides/walk-forward-analysis">walk-forward</a> is part of the backtest. The result comes with block <a href="/en/guides/monte-carlo-simulation">Monte Carlo</a>, the <a href="/en/guides/deflated-sharpe-ratio">probability that the Sharpe is above zero</a>, crisis stress tests and a verdict: robust, doubtful or likely overfit.</p>`,
    },
    {
      id: 'choice', titolo: 'When each one makes sense',
      html: `<h3>QuantConnect, if</h3>
<ul><li>you work on many US stocks and need the delisted ones;</li><li>you program in Python or C# and want to read the engine's code;</li><li>you trade with Interactive Brokers, Schwab or a crypto exchange;</li><li>you want a strategy running on a server, without your computer.</li></ul>
<h3>Lyra, if</h3>
<ul><li>you want strategies and data to stay on your machine;</li><li>you prefer blocks or a copilot to code alone;</li><li>you want validation ready to use, without programming it;</li><li>you trade with MetaTrader 5.</li></ul>
<p>In our September 2026 comparison of 83 features, QuantConnect covers 51 and Lyra 48.</p>`,
    },
  ],
  domande: [
    { domanda: 'Is QuantConnect free?', risposta: 'There is a free plan for studying and backtesting in the cloud. Live trading, working locally with the CLI and second or tick data require a paid plan.' },
    { domanda: 'Can QuantConnect run locally?', risposta: 'Yes, with LEAN CLI and Docker, if you belong to an organization on a paid plan. Local data has to be bought or supplied by you.' },
    { domanda: 'Can I bring an algorithm written for QuantConnect into Lyra?', risposta: 'Not automatically. The Python logic can be reused, but the calls to LEAN have to be rewritten in the form Lyra expects.' },
  ],
  fonti: [
    { testo: 'QuantConnect: plans and nodes', url: 'https://www.quantconnect.com/pricing' },
    { testo: 'QuantConnect: what each plan includes', url: 'https://www.quantconnect.com/docs/v2/cloud-platform/organizations/tier-features' },
    { testo: 'QuantConnect: US equities, coverage and costs', url: 'https://www.quantconnect.com/data/algoseek-us-equities' },
    { testo: 'QuantConnect: brokerage integrations', url: 'https://www.quantconnect.com/brokerages' },
    { testo: 'QuantConnect: walk-forward optimization', url: 'https://www.quantconnect.com/docs/v2/writing-algorithms/optimization/walk-forward-optimization' },
    { testo: 'QuantConnect: local backtesting with LEAN CLI', url: 'https://www.quantconnect.com/docs/v2/lean-cli/backtesting/deployment' },
    { testo: 'Kagels Trading: QuantConnect pricing as read on November 8, 2026', url: 'https://kagels-trading.com/blog/quantconnect-review/' },
  ],
  correlate: ['backtrader', 'strategyquant', 'tradingview'],
  pubblicata: '2026-12-29', aggiornata: '2027-01-01',
};
