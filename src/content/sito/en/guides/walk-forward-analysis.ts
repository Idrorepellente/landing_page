import type { Guida } from '../../guide/tipi';

export const walkForwardAnalysis: Guida = {
  slug: 'walk-forward-analysis', originale: 'walk-forward',
  nome: 'Walk-forward analysis',
  titolo: 'Walk-forward analysis: what it is and how to read it · Lyra Capital',
  descrizione: 'Walk-forward analysis chooses parameters on one window and measures them on the next, repeating along the history. How to set it up, an example with numbers and its limits.',
  h1: 'Walk-forward: judging only on what it hasn\'t <em>seen</em>.',
  risposta: 'Walk-forward analysis splits the history into successive windows. In each one you choose or prepare the strategy on earlier data and measure it on the period that follows. The measured stretches, placed one after another, form a curve that is entirely out of sample: the closest thing to what you would have lived through.',
  sezioni: [
    {
      id: 'difference', titolo: 'How different is it from a normal backtest?',
      html: `<p>A normal <a href="/en/guides/backtesting">backtest</a> chooses and measures on the same data. To see how much that matters we took 60 random 10-year markets and 42 pairs of moving averages. Where there is nothing to find, the right result is zero.</p>
<ul>
<li><b>Backtest on the full history</b>, keeping the best pair: average Sharpe <b>0.47</b>.</li>
<li><b>Walk-forward</b>, choosing the pair on 2 years and measuring it on the next 6 months: <b>0.08</b>.</li>
</ul>
<p>The first number is the reward for choosing after you have seen the end of the film. The second is close to zero, as it should be.</p>`,
      prova: { file: 'en/walk-forward.py', esito: '42 0.47  0.08' },
    },
    {
      id: 'two-ways', titolo: 'Fixed or re-optimized parameters',
      html: `<p>The same name is used for two different tests.</p>
<ul>
<li><b>Re-optimized.</b> At every window you choose the parameters again. It measures the selection procedure, not a single strategy. It makes sense if you will also re-optimize live with the same frequency.</li>
<li><b>Fixed parameters.</b> The strategy doesn't change and the windows show whether the result holds in different periods. The initial window warms up the indicators.</li>
</ul>
<p>In the second case there is one condition: the parameters must not have been chosen by looking at those same periods. Otherwise the windows are out of sample in name only.</p>`,
    },
    {
      id: 'windows', titolo: 'How to choose the windows',
      html: `<ul>
<li><b>The measurement window</b> should be as long as the time that will pass, live, between one re-optimization and the next.</li>
<li><b>The selection window</b> must contain enough trades to tell one variant from another.</li>
<li><b>Rolling or anchored.</b> Rolling forgets old data and follows change; anchored always starts from the beginning and gives more stable estimates.</li>
<li><b>A gap between the two</b>, if trades last several days: it keeps a position opened in the first window from telling the story of the second.</li>
</ul>
<p>Changing the length of the windows until the result improves is another form of <a href="/en/guides/backtest-overfitting">overfitting</a>. Choose it beforehand, for a reason.</p>`,
    },
    {
      id: 'reading', titolo: 'How to read the result',
      html: `<p>Don't stop at the overall Sharpe. Look at how many windows end in a loss, how much the Sharpe changes from one to the next and whether all the profit comes from a single period. A strategy that is decent in almost every window is worth more than one that is exceptional in one and negative in the others.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>Lyra's walk-forward uses fixed parameters on rolling windows and measures only the out-of-sample stretches. The result page reports how unstable the Sharpe is across periods and the share of periods that ended in a loss, and compares the curve with SPY on the same days.</p>
<p>Strategies evolved genetically can instead retrain along the history: each version trades only in the period after the data it has seen, and live it retrains on the same schedule.</p>`,
    },
  ],
  domande: [
    { domanda: 'What is the difference between walk-forward and out-of-sample?', risposta: 'Out-of-sample means data not used to choose the strategy. Walk-forward is a way to have plenty of it: instead of a single final cut, an out-of-sample stretch after every window.' },
    { domanda: 'How many windows do I need?', risposta: 'Enough to cross different markets, including at least one deep decline. Four or five windows in a single bull market say little.' },
    { domanda: 'Is a positive walk-forward enough to go live?', risposta: 'No. Check it with realistic costs, Monte Carlo and the deflated Sharpe, and follow it with a period in simulation on the broker\'s prices.' },
  ],
  manuale: { testo: 'Retraining a strategy along the history', guida: 'User guide', capitolo: 'Retrainings' },
  fonti: [],
  correlate: ['backtest-overfitting', 'monte-carlo-simulation', 'deflated-sharpe-ratio'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
