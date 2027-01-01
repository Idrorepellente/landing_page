import type { Guida } from './tipi';

export const criterioDiKelly: Guida = {
  slug: 'criterio-di-kelly',
  nome: 'Criterio di Kelly',
  titolo: 'Criterio di Kelly nel trading: formula, esempio e rischi · Lyra Capital',
  descrizione: 'Il criterio di Kelly dice quanto capitale rischiare per far crescere il conto il più in fretta possibile. Formula, simulazione su 20 anni e perché si usa mezzo Kelly.',
  h1: 'Criterio di Kelly: quanto rischiare, e perché <em>meno</em>.',
  risposta: 'Il criterio di Kelly indica la quota di capitale che massimizza la crescita nel lungo periodo. Per una strategia è il rendimento sopra la liquidità diviso per la varianza; per una scommessa è p − (1 − p)/b. Presuppone però di conoscere il vantaggio esatto. Siccome nella realtà è una stima, di solito se ne usa una frazione, metà o meno.',
  sezioni: [
    {
      id: 'formula', titolo: 'La formula',
      html: `<p>Per una scommessa che vince con probabilità <i>p</i> e paga <i>b</i> volte la posta:</p>
<p class="formula">f* = p − (1 − p) / b</p>
<p>Con il 55% di vittorie e guadagno uguale alla perdita, f* = 0,55 − 0,45 = 10% del capitale.</p>
<p>Per una strategia con rendimento annuo μ sopra la liquidità e volatilità annua σ:</p>
<p class="formula">f* = μ / σ²</p>
<p>Con μ = 8% e σ = 16% si ottiene 0,08 / 0,0256 = <b>3,1</b>: una leva di oltre tre volte. È il primo segnale che la formula, presa alla lettera, è aggressiva.</p>`,
    },
    {
      id: 'simulazione', titolo: 'Che cosa succede davvero in 20 anni?',
      html: `<p>Abbiamo simulato 2.000 storie di 20 anni della strategia qui sopra, con il vantaggio noto con esattezza. Cambia solo la quota di Kelly:</p>
<table><thead><tr><th>Quota</th><th>Leva</th><th>Crescita annua mediana</th><th>Drawdown massimo mediano</th></tr></thead><tbody>
<tr><td>Un quarto</td><td>0,78</td><td>5,5%</td><td>31%</td></tr>
<tr><td>Metà</td><td>1,56</td><td>9,7%</td><td>55%</td></tr>
<tr><td>Kelly intero</td><td>3,13</td><td>13,0%</td><td>84%</td></tr>
<tr><td>Doppio</td><td>6,25</td><td>-0,7%</td><td>99%</td></tr></tbody></table>
<p>Kelly intero cresce più in fretta, ma nel caso tipico passa per una perdita dell'84%. Dimezzandolo si tiene circa il 75% della crescita con metà delle oscillazioni. Raddoppiandolo, la crescita sparisce.</p>`,
      prova: { file: 'kelly.py', esito: '0.25  leva 0.78  crescita 5.5%  drawdown 31%\n 0.5  leva 1.56  crescita 9.7%  drawdown 55%\n   1  leva 3.12  crescita 13.0%  drawdown 84%\n   2  leva 6.25  crescita -0.7%  drawdown 99%' },
    },
    {
      id: 'errore', titolo: 'Il problema vero: il vantaggio è una stima',
      html: `<p>Con una volatilità del 16%, dopo 10 anni di dati il rendimento medio ha ancora un errore standard di circa 5 punti l'anno (16% diviso per la radice di 10). Una strategia che ha reso l'8% può valere davvero il 4%. In quel caso il Kelly che hai calcolato è il doppio di quello giusto, cioè l'ultima riga della tabella.</p>
<p>L'errore non è simmetrico: rischiare metà del giusto costa un quarto della crescita, rischiare il doppio la azzera. Per questo, nel dubbio, si sta sotto.</p>`,
    },
    {
      id: 'uso', titolo: 'Come usarlo senza farsi male',
      html: `<ol>
<li>Calcolalo su rendimenti <b>fuori campione e al netto dei costi</b>.</li>
<li>Usa <b>metà o un quarto</b> del valore ottenuto.</li>
<li>Metti comunque un <b>tetto alla leva</b> e al peso di ogni posizione.</li>
<li>Con più strategie guarda le <b>correlazioni</b>: due scommesse sulla stessa idea non si sommano come se fossero indipendenti.</li>
</ol>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Kelly è uno dei modi con cui un progetto può distribuire il capitale fra le strategie. I pesi si ricalcolano a date fisse, di norma ogni 63 giorni di borsa, e ogni volta vedono solo i giorni precedenti.</p>
<p>La differenza si misura. Nelle nostre prove Kelly e Black-Litterman, stimati una volta sola sull'intero periodo, guadagnavano circa <b>0,13 di Sharpe</b> in più rispetto agli stessi metodi calcolati solo sul passato. Era conoscenza del futuro, non bravura. I metodi che guardano solo il rischio non perdevano quasi niente.</p>`,
    },
  ],
  domande: [
    { domanda: 'Che cos\'è mezzo Kelly?', risposta: 'Usare metà della quota indicata dalla formula. In teoria conserva tre quarti della crescita e dimezza la volatilità, e lascia margine se il vantaggio è stato sovrastimato.' },
    { domanda: 'Il criterio di Kelly può dare un valore negativo?', risposta: 'Sì: vuol dire che il vantaggio è negativo e la quota giusta è zero.' },
    { domanda: 'Kelly funziona per il trading discrezionale?', risposta: 'Solo se conosci probabilità di vittoria e rapporto fra guadagno e perdita da molte operazioni simili fra loro. Con pochi casi il risultato è soprattutto rumore.' },
  ],
  manuale: { testo: 'I pesi decisi solo con il passato', guida: 'User guide', capitolo: 'The weights are decided with the past only' },
  fonti: [
    { testo: 'Edward O. Thorp, «The Kelly Criterion in Blackjack, Sports Betting, and the Stock Market», 2006', url: 'https://www.gwern.net/doc/statistics/decision/2006-thorp.pdf' },
  ],
  correlate: ['black-litterman', 'monte-carlo-backtest', 'sharpe-ratio-deflazionato'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
