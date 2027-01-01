import type { Guida } from '../../guide/tipi';

export const adjustedCloseDividends: Guida = {
  slug: 'adjusted-close-dividends', originale: 'dividendi-prezzi-rettificati',
  nome: 'Adjusted close and dividends',
  titolo: 'Adjusted close and dividends in backtesting · Lyra Capital',
  descrizione: 'What the adjusted close is, why adjusting only the close distorts a backtest and how to adjust the whole bar. With a real case: a Sharpe of 0.97 that read 0.45.',
  h1: 'Dividends: the mistake hiding in the <em>close</em>.',
  risposta: 'The adjusted close is the closing price corrected for dividends and splits, so that the series reflects total return. If a backtest buys at the open and values at the close, all four prices of the bar have to be adjusted. Adjusting only the close creates a false jump at every entry and every exit.',
  sezioni: [
    {
      id: 'why', titolo: 'Why are prices adjusted?',
      html: `<p>On the ex-dividend date the stock opens lower, by roughly the amount of the dividend. Its owner has lost nothing: they have less value in shares and the rest in cash. An unadjusted series shows only the drop.</p>
<p>The adjustment multiplies all prices <i>before</i> the ex-date by a factor:</p>
<p class="formula">factor = 1 − dividend / previous day's close</p>
<p>The factors compound going back in time. A stock that pays 2% a year has an adjusted price ten years ago about 18% lower than the one people read at the time.</p>`,
    },
    {
      id: 'mistake', titolo: 'The mistake: adjusting only the close',
      html: `<p>Many sources give open, high and low as they were, plus a separate column with the adjusted close. If the backtest buys at the open and values the position with that column, it compares two different scales.</p>
<p>An example with the stock above, ten years ago, on a day when the price doesn't move:</p>
<table><thead><tr><th></th><th>Open</th><th>Close</th><th>Result for the day</th></tr></thead><tbody>
<tr><td>Only the close adjusted</td><td>100</td><td>82</td><td>-18%</td></tr>
<tr><td>Whole bar adjusted</td><td>82</td><td>82</td><td>0%</td></tr></tbody></table>
<p>At the exit the opposite happens: the position, valued at 82, is sold at 100. Entries and exits almost cancel out in the final return, but the jumps inflate volatility, trigger stops that never existed and crush the Sharpe.</p>
<p>We found this in our own engine. On a stock paying 2% a year, bought and sold every month, a Sharpe of <b>0.97</b> came out as <b>0.45</b>. Today Lyra adjusts the whole bar.</p>`,
    },
    {
      id: 'check', titolo: 'How to check your data',
      html: `<ol>
<li>Take a stock that pays dividends and look at a bar from many years ago. If the close is below the day's low, only the close is adjusted.</li>
<li>Compute <b>adjusted close / close</b> and multiply open, high and low by that ratio.</li>
<li>Check that the ratio becomes 1 on the most recent dates.</li>
<li>Download the whole series again after every ex-date. Adding new bars to a series adjusted months earlier creates a step.</li>
</ol>`,
    },
    {
      id: 'when-not', titolo: 'When you need unadjusted prices',
      html: `<p>Adjusted prices were never traded. For rules that depend on the price level, such as “only stocks above $5”, for calculating per-share commissions and for comparing a real order with the chart, you need the original ones. The right solution is to keep both and use each in its place.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>Lyra applies the same adjustment to open, high, low and close, in backtests and in live prices. If you load a file of your own, first check that the four columns are on the same scale.</p>`,
    },
  ],
  domande: [
    { domanda: 'What is the difference between close and adjusted close?', risposta: 'The close is the price at which the stock ended that day. The adjusted close is the same price reduced for the dividends paid and splits made afterward, so that the series measures total return.' },
    { domanda: 'Do dividends really matter that much?', risposta: 'Over long periods, yes: 2% a year reinvested for ten years is worth about 22%. A backtest that ignores them penalizes those who hold stocks and favors those who sell them short, who have to pay the dividends.' },
    { domanda: 'What about indices?', risposta: 'Many indices, such as the S&P 500 you usually see, are price only. For a fair comparison use the total return version, or an ETF with adjusted dividends.' },
  ],
  manuale: { testo: 'Prices and dividends on the Data page', guida: 'User guide', capitolo: 'Downloading' },
  fonti: [],
  correlate: ['survivorship-bias', 'look-ahead-bias', 'metatrader-5-backtesting'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
