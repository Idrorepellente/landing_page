import type { Guida } from './tipi';

export const overfittingBacktest: Guida = {
  slug: 'overfitting-backtest',
  nome: 'Overfitting nei backtest',
  titolo: 'Overfitting nel backtest: come riconoscerlo prima del live · Lyra Capital',
  descrizione: 'Una strategia in overfitting ha imparato il rumore del passato. Quanto Sharpe si trova per puro caso provando 10, 100 o 1.000 varianti, e come difendersi.',
  h1: 'Overfitting: quando il backtest impara il <em>rumore</em>.',
  risposta: 'Un backtest è in overfitting quando la strategia è adattata alle particolarità dei dati passati, che non si ripeteranno. Il segno tipico è un ottimo risultato nel periodo usato per costruirla e uno mediocre dopo. La causa principale è il numero di tentativi: provando abbastanza varianti, una bella curva esce sempre.',
  sezioni: [
    {
      id: 'per-caso', titolo: 'Quanto Sharpe si trova per puro caso?',
      html: `<p>Prendi strategie che non hanno alcun vantaggio, provale su 5 anni di dati giornalieri e tieni la migliore. Questo è lo Sharpe che ti aspetti di vedere:</p>
<table><thead><tr><th>Varianti provate</th><th>Sharpe atteso della migliore</th></tr></thead><tbody>
<tr><td>10</td><td>0,69</td></tr><tr><td>100</td><td>1,12</td></tr><tr><td>1.000</td><td>1,45</td></tr></tbody></table>
<p>Cento varianti non sono molte: due parametri con dieci valori ciascuno. Uno Sharpe di 1,1 trovato così vale quanto il lancio di una moneta.</p>
<p>La controprova è guardare che cosa succede dopo. Su 1.000 strategie casuali abbiamo scelto le 50 migliori dei primi 5 anni: Sharpe medio <b>0,92</b>. Nei 5 anni seguenti, le stesse 50 hanno fatto <b>0,06</b>.</p>`,
      prova: { file: 'overfitting.py', esito: '0.92  0.06' },
    },
    {
      id: 'segnali', titolo: 'I segnali da guardare',
      html: `<ul>
<li><b>Il risultato dipende da un valore preciso.</b> Con una media a 47 giorni funziona, con 45 e 50 no. Un effetto reale non sparisce spostando di poco un parametro.</li>
<li><b>Tutto il guadagno sta in pochi giorni o in un solo anno.</b></li>
<li><b>Le regole sono molte e le operazioni poche.</b> Con 30 operazioni non si giustificano 6 parametri.</li>
<li><b>Nessuno sa dire perché dovrebbe funzionare.</b> La spiegazione arriva dopo aver visto la curva.</li>
<li><b>Il fuori campione è molto peggiore del campione.</b></li>
</ul>`,
    },
    {
      id: 'difese', titolo: 'Come difendersi',
      html: `<ol>
<li><b>Parti da un'ipotesi</b> scritta prima di guardare i risultati.</li>
<li><b>Usa valori naturali</b> per i parametri: 21 giorni per un mese di borsa, 252 per un anno, soglie come 0,05 e non 0,073.</li>
<li><b>Tieni da parte un periodo</b> che non guardi finché non hai finito. Appena lo usi per scegliere, smette di essere fuori campione.</li>
<li><b>Misura con il <a href="/guide/walk-forward">walk-forward</a></b>, così il giudizio non dipende da un solo taglio dei dati.</li>
<li><b>Conta i tentativi</b>, anche quelli scartati, e correggi il risultato con lo <a href="/guide/sharpe-ratio-deflazionato">Sharpe deflazionato</a>.</li>
<li><b>Raddoppia i costi.</b> Se la strategia muore, viveva dentro lo spread.</li>
</ol>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Nella pagina di ogni risultato il primo pannello è quello della robustezza: probabilità che lo Sharpe sia sopra zero, Monte Carlo, track record minimo, stabilità fra i periodi fuori campione. Il verdetto è «robusta», «dubbia» o «probabile overfit».</p>
<p>«Dubbia» non vuol dire sbagliata. Vuol dire che i dati non bastano a distinguerla dal caso. Il modo di cambiare il verdetto è avere più storia, non ritoccare i parametri finché migliora.</p>
<p>Quando invece è l'agente a cercare una strategia che raggiunga un obiettivo, una parte dei dati gli resta nascosta. Il tentativo migliore si misura lì una volta sola, e lo Sharpe deflazionato tiene conto di quante prove ha fatto.</p>`,
    },
  ],
  domande: [
    { domanda: 'Quante operazioni servono perché un backtest sia credibile?', risposta: 'Non c\'è un numero valido per tutti: dipende da quanto rende ogni operazione rispetto a quanto oscilla e da quante varianti hai provato. Qualche decina di operazioni di solito non basta a escludere il caso.' },
    { domanda: 'Ottimizzare i parametri è sempre overfitting?', risposta: 'No. Lo diventa quando si giudica la strategia sugli stessi dati con cui si sono scelti i parametri. Se la scelta avviene su un periodo e la misura su quello dopo, il risultato resta onesto.' },
    { domanda: 'Che cos\'è il PBO?', risposta: 'La probability of backtest overfitting: la probabilità che la variante migliore nel campione risulti sotto la mediana fuori campione. Vicino al 50% la selezione non sta scegliendo niente di utile.' },
  ],
  manuale: { testo: 'Come si legge il pannello della robustezza', guida: 'User guide', capitolo: 'Robustness: the panel to read first' },
  fonti: [
    { testo: 'Bailey, López de Prado, «The Deflated Sharpe Ratio: Correcting for Selection Bias, Backtest Overfitting and Non-Normality», 2014', url: 'https://papers.ssrn.com/abstract=2460551' },
  ],
  correlate: ['walk-forward', 'sharpe-ratio-deflazionato', 'monte-carlo-backtest'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
