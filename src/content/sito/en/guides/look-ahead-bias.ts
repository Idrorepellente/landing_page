import type { Guida } from '../../guide/tipi';

export const lookAheadBias: Guida = {
  slug: 'look-ahead-bias', originale: 'look-ahead-bias',
  nome: 'Look-ahead bias',
  titolo: 'Look-ahead bias: what it is, how to find it and avoid it · Lyra Capital',
  descrizione: 'Look-ahead bias is the use, in a backtest, of data that did not exist yet on that day. A test on random prices, the most common mistakes and the checks that find it.',
  h1: 'Look-ahead bias: the backtest that knows the <em>future</em>.',
  risposta: 'Look-ahead bias is a flaw in method: the strategy decides using information that was not yet available at that moment. One bar of advance notice is enough to turn random prices into extraordinary results. You avoid it by deciding on the closed bar, executing on the next one and using each piece of data only from the day it was published.',
  sezioni: [
    {
      id: 'how-much', titolo: 'How much does one bar of advance notice matter?',
      html: `<p>We generated 200 random stocks with no trend to exploit. The rule buys when the price is above its 5-day average and sells short when it is below. On random prices it should earn zero.</p>
<p>If today's signal is applied to today's return, the average Sharpe per stock is <b>11.3</b>. If it is applied to tomorrow's return, as would really happen, it is <b>zero</b>. On the basket of 200 stocks the gap becomes absurd: 144 against -0.4.</p>
<p>The reason is simple. Today's close is used to calculate the signal, and that same close already contains today's return. The rule is buying days it already knows are positive.</p>`,
      prova: { file: 'en/look-ahead.py', esito: '11.3  -0.0\n144  -0.4' },
    },
    {
      id: 'where-it-hides', titolo: 'Where it hides',
      html: `<ul>
<li><b>Signal and execution on the same bar.</b> This is the test above: you decide with the close and credit yourself with the move that produced it.</li>
<li><b>Bars from different timeframes.</b> A 15-minute strategy reads today's daily bar while the day is still open.</li>
<li><b>Company accounts and macro data.</b> Earnings for the quarter that ended in March come out weeks later. Use them from the publication date, not from the quarter's. Many macro series are also revised: the value you download today is not the one people read at the time.</li>
<li><b>Calculations over the full period.</b> A mean, standard deviation, threshold or weight estimated on the whole history brings the future in, even when the signal is lagged correctly.</li>
<li><b>Today's universe.</b> Testing the past on the stocks that are in the index today is look-ahead in the choice of stocks: it is <a href="/en/guides/survivorship-bias">survivorship bias</a>.</li>
</ul>`,
    },
    {
      id: 'how-to-find-it', titolo: 'How to find it in an existing backtest',
      html: `<ol>
<li><b>Lag the signal by one bar.</b> A real strategy loses something. One that collapses was reading the bar it was supposed to predict.</li>
<li><b>Test on random prices.</b> With no trends in the data, a Sharpe far from zero over many series is a bug in the code.</li>
<li><b>Cut the history.</b> Recalculate everything stopping at a given date. The decisions made before the cut must be identical: if they change, they depended on later data.</li>
<li><b>Be suspicious of numbers that are too good.</b> An almost straight curve is more often a mistake than a discovery.</li>
</ol>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>The engine decides on the closed bar and executes at the next open. Fundamentals are dated to the day of publication. For overlays, which reduce the portfolio's exposure, Lyra runs the cut test by itself: it recalculates them on shorter histories and, if past decisions change, it doesn't apply them and says so on the project page.</p>
<p>One part remains that no engine can guarantee. If you write a Python strategy that computes its own returns, the lag between signal and return is up to you. That is exactly what the random-price test is for.</p>`,
    },
  ],
  domande: [
    { domanda: 'What is the difference between look-ahead bias and overfitting?', risposta: 'Look-ahead bias uses data you couldn\'t have had. Overfitting uses legitimate data but fits the strategy to the noise in it. You fix the first in the code, the second with out-of-sample tests and by counting your trials.' },
    { domanda: 'Does walk-forward remove look-ahead bias?', risposta: 'No. If the signal reads the bar it is supposed to predict, it does so in the out-of-sample windows too, and the result is still false.' },
    { domanda: 'Can I decide at the close and execute at the same close?', risposta: 'Only if the signal uses data from before the close, such as the price a few minutes earlier. Otherwise the price you buy at depends on information that arrives with the price itself. Executing at the next open is the more cautious assumption.' },
  ],
  manuale: { testo: 'How a project\'s weights and overlays go through the same tests', guida: 'User guide', capitolo: 'The weights are decided with the past only' },
  fonti: [],
  correlate: ['survivorship-bias', 'backtest-overfitting', 'walk-forward-analysis'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
