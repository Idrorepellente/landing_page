import type { Guida } from '../../guide/tipi';

export const backtrader: Guida = {
  slug: 'backtrader', originale: 'backtrader',
  nome: 'Lyra and Backtrader',
  titolo: 'Backtrader: is it still maintained? Comparison with Lyra · Lyra Capital',
  descrizione: 'Backtrader is a free, open source Python library whose latest version dates from April 2023. What it still does well, what you have to write yourself and when Lyra makes sense.',
  h1: 'Lyra or <em>Backtrader</em>?',
  risposta: 'Backtrader is a library: if you program in Python and want to control every detail of the engine, it is still valid and free, but its latest version is from April 2023. Lyra is an application: data, backtest, validation and runners are already assembled, and you write code only for the strategy.',
  sezioni: [
    {
      id: 'table', titolo: 'The differences in a table',
      html: `<table><thead><tr><th>What</th><th>Lyra</th><th>Backtrader</th></tr></thead><tbody>
<tr><td>What it is</td><td>Desktop app, Windows and Linux</td><td>Python library</td></tr>
<tr><td>Price and license</td><td>Free; the app's code isn't public</td><td>Free and open source, GPL 3</td></tr>
<tr><td>Latest version</td><td>In beta, in development</td><td>1.9.78.123, April 19, 2023</td></tr>
<tr><td>Do you need to code?</td><td>No: there are also blocks and a copilot</td><td>Yes, always</td></tr>
<tr><td>Data</td><td>Downloaded from the app or from files</td><td>CSV, pandas and sources you connect</td></tr>
<tr><td>Ready-made indicators</td><td>A library, plus your own</td><td>122, plus TA-Lib</td></tr>
<tr><td>Walk-forward and Monte Carlo</td><td>Built in</td><td>To be written</td></tr>
<tr><td>Real orders</td><td>MetaTrader 5, on Windows</td><td>Interactive Brokers, Oanda and Visual Chart, with additional packages</td></tr>
</tbody></table>
<p>Verified on December 29, 2026 on the pages listed at the bottom.</p>`,
    },
    {
      id: 'maintained', titolo: 'Is Backtrader still maintained?',
      html: `<p>The latest version on PyPI is 1.9.78.123 from April 19, 2023, and the declared Python versions stop at 3.7. The code remains available and many people still use it, but if a library it depends on changes, the fix is up to you or to one of the forks maintained by others.</p>
<p>The Interactive Brokers connection described in the documentation uses IbPy, an external library: check it in simulation before you trust it with real orders.</p>`,
    },
    {
      id: 'strengths', titolo: 'What it still does well',
      html: `<ul>
<li><b>It is transparent.</b> Every line of the engine can be read and changed.</li>
<li><b>Orders are well handled.</b> Stops, trailing stops, OCO and brackets, with slippage and commissions.</li>
<li><b>The timing is right.</b> A market order is executed at the open of the next bar, as in Lyra. That avoids the most common <a href="/en/guides/look-ahead-bias">look-ahead bias</a>.</li>
<li><b>It lives inside your Python.</b> Notebooks, overnight scripts, automated tests.</li>
</ul>`,
    },
    {
      id: 'to-write', titolo: 'What you have to write yourself',
      html: `<p>The backtest is the first part of the job. With a library you still have to build data retrieval and cleaning, <a href="/en/guides/walk-forward-analysis">walk-forward</a>, <a href="/en/guides/monte-carlo-simulation">Monte Carlo</a> simulation, the <a href="/en/guides/deflated-sharpe-ratio">deflated Sharpe</a>, portfolio weighting and live protections. Backtrader has <code>optstrategy</code> for trying several parameters, which on its own makes <a href="/en/guides/backtest-overfitting">overfitting</a> easier.</p>
<p>In Lyra these pieces are already there. In exchange you accept the shape the app gives a strategy: a Python file with the rules, while position sizing, costs and exits are handled by the engine.</p>`,
    },
    {
      id: 'choice', titolo: 'When each one makes sense',
      html: `<h3>Backtrader, if</h3>
<ul><li>you want to study or modify the engine;</li><li>you already have working strategies and a stable Python environment;</li><li>the backtest is one piece of a larger program of yours.</li></ul>
<h3>Lyra, if</h3>
<ul><li>you want to get to validation without writing it;</li><li>you work with people who don't code;</li><li>you want charts, project comparison, an order log and a kill-switch ready to use.</li></ul>`,
    },
  ],
  domande: [
    { domanda: 'Is Backtrader free?', risposta: 'Yes. It is open source under the GPL 3 license: if you distribute a program that includes it, read the license obligations carefully.' },
    { domanda: 'Does Backtrader have walk-forward?', risposta: 'Not ready-made. You can write it, repeating optstrategy on successive windows and testing the chosen parameters on the following period.' },
    { domanda: 'Can I bring a Backtrader strategy into Lyra?', risposta: 'The logic yes, the class no: the next method has to be rewritten in Lyra\'s form. Indicators calculated with pandas or NumPy can be reused.' },
  ],
  fonti: [
    { testo: 'Backtrader on PyPI: versions and features', url: 'https://pypi.org/project/backtrader' },
    { testo: 'Backtrader on GitHub', url: 'https://github.com/mementum/backtrader' },
    { testo: 'Backtrader: order execution', url: 'https://www.backtrader.com/docu/order-creation-execution/order-creation-execution' },
  ],
  correlate: ['quantconnect', 'strategyquant', 'tradingview'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
