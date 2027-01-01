import type { Guida } from '../../guide/tipi';

export const blackLitterman: Guida = {
  slug: 'black-litterman', originale: 'black-litterman',
  nome: 'Black-Litterman',
  titolo: 'The Black-Litterman model explained with a Python example · Lyra Capital',
  descrizione: 'The Black-Litterman model starts from market weights and shifts them toward your views, in proportion to how sure you are. Formula, a three-asset example and Python code.',
  h1: 'Black-Litterman: opinions, but in <em>measure</em>.',
  risposta: 'The Black-Litterman model builds a portfolio in two steps. It derives from market weights the expected returns that justify them, then corrects those with your opinions (the “views”), each weighted by its uncertainty. It is used to avoid the extreme portfolios that classic mean-variance produces from small changes in returns.',
  sezioni: [
    {
      id: 'problem', titolo: 'What problem does it solve?',
      html: `<p>Markowitz optimization asks for an expected return for every asset. Those estimates are uncertain and the calculation takes them as certainties: move one slightly and the portfolio turns upside down.</p>
<p>Fischer Black and Robert Litterman, at Goldman Sachs, started from the other end. If you have no opinions, the sensible starting point is the portfolio the market already holds. You move away from there only where you have a reason, and only by as much as you are sure of it.</p>`,
    },
    {
      id: 'formula', titolo: 'The formula, one piece at a time',
      html: `<p><b>1. The implied returns.</b> With market weights w, covariance Σ and risk aversion δ:</p>
<p class="formula">π = δ · Σ · w</p>
<p><b>2. The views.</b> A matrix P says which assets each view concerns, Q how much it is worth, Ω how uncertain it is.</p>
<p><b>3. The corrected returns.</b></p>
<p class="formula">μ = π + τΣPᵀ (PτΣPᵀ + Ω)⁻¹ (Q − Pπ)</p>
<p>τ is a small number, often between 0.01 and 0.05, that says how uncertain the starting point is. If Ω is very large the view doesn't count and you stay at π; if it tends to zero, the view is taken literally.</p>`,
    },
    {
      id: 'example', titolo: 'A three-asset example',
      html: `<p>The market holds 45% in US stocks, 15% in European stocks and 40% in bonds. You have a single opinion: Europe will return 2% more than the United States.</p>
<table><thead><tr><th></th><th>US</th><th>Europe</th><th>Bonds</th></tr></thead><tbody>
<tr><td>Market</td><td>45%</td><td>15%</td><td>40%</td></tr>
<tr><td>Black-Litterman</td><td>13%</td><td>47%</td><td>40%</td></tr>
<tr><td>Mean-variance with the view taken as a certainty</td><td>-14%</td><td>81%</td><td>36%</td></tr></tbody></table>
<p>The same opinion leads to two very different portfolios. Black-Litterman moves weight from the US to Europe and leaves bonds alone, since the view said nothing about them. Mean-variance goes short the US because of a 2% opinion.</p>
<p>The shift is still large, because with a correlation of 0.8 the two stock markets are almost interchangeable. With a more uncertain view it would be smaller.</p>`,
      prova: { file: 'en/black-litterman.py', esito: 'Black-Litterman [0.13 0.47 0.4 ]\nMean-variance   [-0.14  0.81  0.36]' },
    },
    {
      id: 'limits', titolo: 'The limits',
      html: `<ul>
<li><b>The views are yours.</b> The model measures them out, it doesn't make them right.</li>
<li><b>τ and Ω are hard to choose</b> and they change the result. A common choice is to tie Ω to τΣ, as in the example, so that only the ratio between the two uncertainties matters.</li>
<li><b>The covariance is estimated</b>, and in crises correlations rise together.</li>
<li><b>You need a sensible starting portfolio.</b> Between trading strategies there is no such thing as a “market weight”: people usually start from equal or risk-based weights.</li>
</ul>`,
    },
    {
      id: 'in-lyra', titolo: 'How Lyra handles it',
      html: `<p>Black-Litterman is one of the 14 weight modes a project uses to split capital across strategies. Like all the others, it is recalculated on fixed dates using only the earlier days. Estimated once on the full period it looked better by about 0.13 of Sharpe: that was the future leaking into the weights.</p>
<p>The manual's advice applies here too: start from equal weights. If a complicated method doesn't beat them, equal weights are the answer, because they have one less parameter to get wrong.</p>`,
    },
  ],
  domande: [
    { domanda: 'What is the difference between Black-Litterman and Markowitz?', risposta: 'Markowitz optimizes from expected returns that you have to supply. Black-Litterman gives you those returns, combining the ones implied by the market with your opinions. The final optimization can be the same.' },
    { domanda: 'What happens if I have no views?', risposta: 'The returns stay the implied ones and the optimal portfolio is the market portfolio.' },
    { domanda: 'What value should tau have?', risposta: 'There is no single value. In practice people often use numbers between 0.01 and 0.05. If Ω is proportional to τΣ, tau cancels out and doesn\'t affect the corrected returns.' },
  ],
  manuale: { testo: 'A project\'s weight modes', guida: 'User guide', capitolo: 'Step 2 — Weighting' },
  fonti: [
    { testo: 'Black-Litterman Allocation, PyPortfolioOpt documentation', url: 'https://pyportfolioopt.readthedocs.io/en/stable/BlackLitterman.html' },
  ],
  correlate: ['kelly-criterion', 'backtest-overfitting', 'look-ahead-bias'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
