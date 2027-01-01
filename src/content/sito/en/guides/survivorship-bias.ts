import type { Guida } from '../../guide/tipi';

export const survivorshipBias: Guida = {
  slug: 'survivorship-bias', originale: 'survivorship-bias',
  nome: 'Survivorship bias',
  titolo: 'Survivorship bias: what it is and how much it distorts a backtest · Lyra Capital',
  descrizione: 'Survivorship bias comes from studying only those who survived. In backtests it means testing today\'s stocks on the past: an example with numbers and how to fix it.',
  h1: 'Survivorship bias: who is missing from the <em>data</em>.',
  risposta: 'Survivorship bias is the mistake of drawing conclusions only from those who are still here, ignoring those who left. In a backtest it happens when you use the companies that make up an index today: the ones that failed, were acquired or were removed aren\'t there, and the past looks better than it was.',
  sezioni: [
    {
      id: 'example', titolo: 'How much does it change a result?',
      html: `<p>We simulated 500 stocks over 10 years. They all have the same expected return, so there is no “good” stock to pick. Any that lose 70% of their starting value leave the index, as happens in reality to companies that shrink too much.</p>
<p>By the end, 158 had left. Someone who had bought all 500 stocks would have earned about <b>0.0%</b> a year. Someone who ran the backtest today on the ones that remain would read <b>2.1%</b> a year. Nobody ever earned those two points.</p>
<p>The size of the error depends on the assumptions: the more stocks swing and the more of them leave, the more false the number. The direction, though, is almost always the same: upward.</p>`,
      prova: { file: 'en/survivorship.py', esito: '158\n0.0%  2.1%' },
    },
    {
      id: 'affected-strategies', titolo: 'Which strategies suffer most',
      html: `<ul>
<li><b>Buying the dip.</b> This is the worst case: in a sample of survivors every crash is followed by a recovery, because those that didn't recover aren't there.</li>
<li><b>Small caps and value stocks.</b> They leave indices and exchanges more often.</li>
<li><b>Long-only portfolios on an index.</b> The stock that joined the index last year got in because it had risen, and the backtest buys it ten years earlier.</li>
</ul>
<p>A strategy on currencies, on an ETF or on a whole index is affected little or not at all.</p>
<p>The effect has been documented for decades in mutual funds too: the ones that disappear tend to do so because of poor results, and an average computed on the survivors overstates the managers.</p>`,
    },
    {
      id: 'how-to-fix-it', titolo: 'How to fix it',
      html: `<p>You need two things together. One alone isn't enough.</p>
<ol>
<li><b>The prices of every stock that was ever in the index</b>, delisted ones included. Many free sources, Yahoo Finance among them, remove stocks that no longer trade; Polygon keeps them.</li>
<li><b>The composition of the index day by day</b>, meaning who was in it on each date. The strategy must be able to choose only among those.</li>
</ol>
<p>If you don't have this data, it is better to move the test to instruments that don't have the problem, such as ETFs and currencies, or to state the limitation next to the result.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>The app's starting universe is made of today's companies, so a stock backtest on that list <b>does have</b> this limitation. The point-in-time universe is coming soon.</p>
<p>In the meantime you can bring your own data. When a stock's series ends, because it was acquired or failed, the engine closes the position at the last close, with costs, and returns the proceeds to cash. A strategy can read the historical composition of the index from a data category you load yourself: the guide to writing strategies shows how.</p>`,
    },
  ],
  domande: [
    { domanda: 'What does survivorship bias mean in simple terms?', risposta: 'You look only at the winners because the losers have left the picture, and so success looks easier than it was.' },
    { domanda: 'Does an S&P 500 ETF have survivorship bias?', risposta: 'No. The price of the ETF already includes the additions to and removals from the index, made on the right dates. The problem arises when you rebuild the index from today\'s stocks.' },
    { domanda: 'What is the most famous example?', risposta: 'The Second World War aircraft studied by Abraham Wald: the bullet holes were visible only on the planes that came back, so the areas to reinforce were the ones without holes. Planes hit there didn\'t return.' },
  ],
  manuale: { testo: 'Delisted stocks and index composition', guida: 'Writing strategies', capitolo: 'Delisted assets and index membership' },
  fonti: [
    { testo: 'Elton, Gruber, Blake, “Survivorship Bias and Mutual Fund Performance”, Review of Financial Studies, 1996', url: 'https://econpapers.repec.org/RePEc:oup:rfinst:v:9:y:1996:i:4:p:1097-1120' },
  ],
  correlate: ['look-ahead-bias', 'adjusted-close-dividends', 'backtest-overfitting'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
