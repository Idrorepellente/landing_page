import type { Guida } from './tipi';

export const walkForward: Guida = {
  slug: 'walk-forward',
  nome: 'Walk-forward',
  titolo: 'Walk-forward analysis: cos\'è e come si legge · Lyra Capital',
  descrizione: 'La walk-forward analysis sceglie i parametri su una finestra e li misura su quella dopo, ripetendo lungo la storia. Come si imposta, un esempio con i numeri e i suoi limiti.',
  h1: 'Walk-forward: giudicare solo ciò che non ha <em>visto</em>.',
  risposta: 'La walk-forward analysis divide la storia in finestre successive. In ognuna si sceglie o si prepara la strategia sui dati precedenti e la si misura sul periodo che segue. I tratti di misura, messi uno dopo l\'altro, formano una curva tutta fuori campione: la più vicina a ciò che avresti vissuto dal vivo.',
  sezioni: [
    {
      id: 'differenza', titolo: 'Quanto cambia rispetto a un backtest normale?',
      html: `<p>Un <a href="/guide/backtest">backtest</a> normale sceglie e misura sugli stessi dati. Per vedere quanto conta abbiamo preso 60 mercati casuali di 10 anni e 42 coppie di medie mobili. Dove non c'è niente da trovare, il risultato giusto è zero.</p>
<ul>
<li><b>Backtest su tutta la storia</b>, tenendo la coppia migliore: Sharpe medio <b>0,47</b>.</li>
<li><b>Walk-forward</b>, scegliendo la coppia su 2 anni e misurandola sui 6 mesi dopo: <b>0,08</b>.</li>
</ul>
<p>Il primo numero è il premio per aver scelto guardando la fine del film. Il secondo è vicino a zero, come deve essere.</p>`,
      prova: { file: 'walk-forward.py', esito: '42 0.47  0.08' },
    },
    {
      id: 'due-modi', titolo: 'Parametri fissi o riottimizzati',
      html: `<p>Con lo stesso nome si indicano due prove diverse.</p>
<ul>
<li><b>Riottimizzato.</b> A ogni finestra si scelgono di nuovo i parametri. Misura il procedimento di scelta, non una singola strategia. Ha senso se anche dal vivo riottimizzerai con la stessa frequenza.</li>
<li><b>A parametri fissi.</b> La strategia non cambia e le finestre servono a vedere se il risultato regge in periodi diversi. La finestra iniziale scalda gli indicatori.</li>
</ul>
<p>Nel secondo caso c'è una condizione: i parametri non devono essere stati scelti guardando proprio quei periodi. Altrimenti le finestre sono fuori campione solo di nome.</p>`,
    },
    {
      id: 'finestre', titolo: 'Come scegliere le finestre',
      html: `<ul>
<li><b>La finestra di misura</b> dovrebbe essere lunga quanto il tempo che passerà, dal vivo, fra una riottimizzazione e l'altra.</li>
<li><b>La finestra di scelta</b> deve contenere abbastanza operazioni da distinguere una variante dall'altra.</li>
<li><b>Mobile o ancorata.</b> Mobile dimentica i dati vecchi e segue i cambiamenti; ancorata parte sempre dall'inizio e dà stime più stabili.</li>
<li><b>Uno stacco fra le due</b>, se le operazioni durano più giorni: evita che una posizione aperta nella prima finestra racconti la seconda.</li>
</ul>
<p>Cambiare la lunghezza delle finestre finché il risultato migliora è un'altra forma di <a href="/guide/overfitting-backtest">overfitting</a>. Sceglila prima, per una ragione.</p>`,
    },
    {
      id: 'lettura', titolo: 'Come si legge il risultato',
      html: `<p>Non fermarti allo Sharpe complessivo. Guarda quante finestre chiudono in perdita, quanto cambia lo Sharpe da una all'altra e se il guadagno viene tutto da un solo periodo. Una strategia discreta in quasi tutte le finestre vale più di una eccezionale in una e negativa nelle altre.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Il walk-forward di Lyra usa parametri fissi su finestre che scorrono e misura solo i tratti fuori campione. La pagina del risultato riporta l'instabilità dello Sharpe fra i periodi e la quota di periodi chiusi in perdita, e confronta la curva con SPY sugli stessi giorni.</p>
<p>Le strategie evolute con la genetica possono invece riaddestrarsi lungo la storia: ogni versione opera solo sul periodo dopo i dati che ha visto, e dal vivo si riaddestra con lo stesso calendario.</p>`,
    },
  ],
  domande: [
    { domanda: 'Che differenza c\'è fra walk-forward e out-of-sample?', risposta: 'Out-of-sample indica dati non usati per scegliere la strategia. Il walk-forward è un modo di averne molti: invece di un solo taglio finale, un tratto fuori campione dopo ogni finestra.' },
    { domanda: 'Quante finestre servono?', risposta: 'Abbastanza da attraversare mercati diversi, compreso almeno un forte ribasso. Quattro o cinque finestre in un unico mercato rialzista dicono poco.' },
    { domanda: 'Un walk-forward positivo basta per andare dal vivo?', risposta: 'No. Va controllato con costi realistici, Monte Carlo e Sharpe deflazionato, e seguito da un periodo in simulazione con i prezzi del broker.' },
  ],
  manuale: { testo: 'Riaddestrare una strategia lungo la storia', guida: 'User guide', capitolo: 'Retrainings' },
  fonti: [],
  correlate: ['overfitting-backtest', 'monte-carlo-backtest', 'sharpe-ratio-deflazionato'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
