import type { Guida } from '../../guide/tipi';

export const deflatedSharpeRatio: Guida = {
  slug: 'deflated-sharpe-ratio', originale: 'sharpe-ratio-deflazionato',
  nome: 'Deflated Sharpe ratio',
  titolo: 'Deflated Sharpe ratio: formula, example and Python code · Lyra Capital',
  descrizione: 'The Sharpe ratio measures return per unit of risk. The deflated Sharpe ratio corrects it for the number of trials: formula, Python code and an example with numbers.',
  h1: 'Sharpe ratio: how much is left once you count the <em>trials</em>.',
  risposta: 'The Sharpe ratio is the return above cash divided by its volatility. The deflated Sharpe ratio (DSR) is the probability that this Sharpe is higher than what luck would have given the best of many attempts. Above 95%, the result is hard to put down to chance.',
  sezioni: [
    {
      id: 'sharpe', titolo: 'How to calculate the Sharpe ratio',
      html: `<p class="formula">Sharpe = (average return − risk-free rate) / standard deviation of returns</p>
<p>With daily returns you multiply by the square root of 252, the trading days in a year. An annual Sharpe of 1 means that in a year the strategy returns on average as much as it swings.</p>
<p>The number alone has three flaws. It is an estimate, so it is uncertain when the history is short. It ignores the shape of returns: someone who earns a little every day and now and then loses a great deal can have a high Sharpe until the wrong day. And it doesn't say how many other strategies were discarded before this one was shown.</p>`,
    },
    {
      id: 'deflating', titolo: 'What deflating it means',
      html: `<p>The method is by David Bailey and Marcos López de Prado (2014) and takes two steps.</p>
<p>First you calculate the Sharpe that the best of N worthless trials would reach on average. It depends on N and on how spread out the Sharpes of the trials are (σ):</p>
<p class="formula">SR₀ = σ · [(1 − γ) · Φ⁻¹(1 − 1/N) + γ · Φ⁻¹(1 − 1/(N·e))]</p>
<p>where γ is the Euler-Mascheroni constant, 0.5772. Then you calculate the probability that the true Sharpe exceeds that threshold, taking into account T observations, the skewness g₃ and the kurtosis g₄ of returns:</p>
<p class="formula">DSR = Φ[ (SR − SR₀) · √(T − 1) / √(1 − g₃·SR + (g₄ − 1)/4 · SR²) ]</p>
<p>Here SR and SR₀ must be expressed per single observation, not annualized: this is the most common mistake when writing the formula.</p>`,
    },
    {
      id: 'example', titolo: 'An example: the same Sharpe, four different stories',
      html: `<p>A strategy has a Sharpe of <b>1.2</b> on 5 years of daily data, with skewness -0.5 and kurtosis 6. The Sharpes of the trials have a standard deviation of 0.5. The only thing that changes is how many variants were tried:</p>
<table><thead><tr><th>Variants tried</th><th>Luck threshold</th><th>Deflated Sharpe</th></tr></thead><tbody>
<tr><td>1</td><td>0</td><td>over 99%</td></tr>
<tr><td>10</td><td>0.79</td><td>82%</td></tr>
<tr><td>100</td><td>1.27</td><td>44%</td></tr>
<tr><td>1,000</td><td>1.63</td><td>17%</td></tr></tbody></table>
<p>With a single trial the result is solid. After a hundred variants the same curve is less credible than heads or tails.</p>`,
      prova: { file: 'en/deflated-sharpe.py', esito: '    1  threshold 0.00  DSR 100%\n   10  threshold 0.79  DSR 82%\n  100  threshold 1.27  DSR 44%\n 1000  threshold 1.63  DSR 17%' },
    },
    {
      id: 'counting', titolo: 'How to count the trials',
      html: `<p>Every variant whose result you looked at counts: parameters, filters, excluded stocks, changed periods. Nearly identical variants, however, are worth less than the same number of independent trials. Ten moving averages between 45 and 55 days are, in practice, little more than one.</p>
<p>If you didn't keep count, try a cautious number and see where the DSR drops below 95%. If ten trials are enough, the result is fragile.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>Every result shows the PSR, the probability that the true Sharpe is above zero: below 95% the strategy hasn't proved anything yet. When you ask the agent to reach a goal, Lyra counts the trials and at the end reports the deflated Sharpe of the best version, measured once only on the data kept hidden.</p>`,
    },
  ],
  domande: [
    { domanda: 'What is a good Sharpe ratio?', risposta: 'It depends on the length of the history and the number of trials. As an order of magnitude, a broad stock index sits below 1 over the long run. A daily backtest above 2 calls first of all for a hunt for mistakes.' },
    { domanda: 'What is the difference between PSR and DSR?', risposta: 'The PSR compares the Sharpe with a fixed threshold, usually zero. The DSR uses the same formula, but the threshold is the Sharpe that the best of N trials would have reached by luck.' },
    { domanda: 'Can the Sharpe ratio be negative?', risposta: 'Yes, when the strategy returns less than the risk-free rate. In that case comparing two negative values is misleading: for the same loss, more volatility gives a Sharpe that looks better.' },
  ],
  manuale: { testo: 'The numbers on a result page', guida: 'User guide', capitolo: 'The page of a result' },
  fonti: [
    { testo: 'Bailey, López de Prado, “The Deflated Sharpe Ratio”, Journal of Portfolio Management, 2014', url: 'https://papers.ssrn.com/abstract=2460551' },
    { testo: 'Deflated Sharpe ratio, Wikipedia', url: 'https://en.wikipedia.org/wiki/Deflated_Sharpe_ratio' },
  ],
  correlate: ['backtest-overfitting', 'monte-carlo-simulation', 'walk-forward-analysis'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
