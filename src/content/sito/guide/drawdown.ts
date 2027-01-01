import type { Guida } from './tipi';

export const drawdown: Guida = {
  slug: 'drawdown',
  nome: 'Drawdown',
  titolo: 'Drawdown: significato, calcolo e recupero · Lyra Capital',
  descrizione: 'Il drawdown è la perdita dall\'ultimo massimo. Come si calcola il drawdown massimo, quanto bisogna guadagnare per recuperare e perché quello futuro sarà probabilmente peggiore.',
  h1: 'Drawdown: quanto si perde prima di <em>recuperare</em>.',
  risposta: 'Il drawdown è la perdita, in percentuale, dal massimo più recente del capitale. Se un conto sale a 12.000 euro e scende a 9.000, il drawdown è del 25%, anche se era partito da 8.000. Il drawdown massimo è il più profondo di tutto il periodo: misura quanto avresti dovuto sopportare.',
  sezioni: [
    {
      id: 'calcolo', titolo: 'Come si calcola',
      html: `<p>Per ogni giorno si prende il valore più alto raggiunto fino a quel momento e si misura quanto si è scesi:</p>
<p><b>drawdown = (massimo − valore di oggi) / massimo</b></p>
<p>Il drawdown massimo è il numero più grande di questa serie. Con 12.000 e 9.000 euro: (12.000 − 9.000) / 12.000 = 25%.</p>
<p>Va calcolato sul valore del conto giorno per giorno, comprese le posizioni aperte. Contando solo le operazioni chiuse, le perdite in corso spariscono e il numero sembra migliore.</p>`,
    },
    {
      id: 'recupero', titolo: 'Quanto bisogna guadagnare per recuperare',
      html: `<p>Una perdita e il guadagno che la annulla non sono uguali, perché dopo la perdita si riparte da un capitale più piccolo.</p>
<table><thead><tr><th>Drawdown</th><th>Guadagno per tornare al massimo</th></tr></thead><tbody>
<tr><td>10%</td><td>11%</td></tr>
<tr><td>20%</td><td>25%</td></tr>
<tr><td>30%</td><td>43%</td></tr>
<tr><td>50%</td><td>100%</td></tr>
<tr><td>70%</td><td>233%</td></tr></tbody></table>
<p>La formula è: guadagno = drawdown / (1 − drawdown). Un caso vero: fra ottobre 2007 e marzo 2009 l'indice S&amp;P 500 ha perso il 56,8%, dividendi esclusi. Per tornare al massimo ha dovuto guadagnare circa il 131%, e ci è riuscito a marzo 2013.</p>`,
    },
    {
      id: 'tempo', titolo: 'Perché quello futuro sarà peggiore',
      html: `<p>Il drawdown massimo può solo crescere con il tempo. Abbiamo simulato 2.000 volte una buona strategia, che rende il 10% l'anno e oscilla del 10%, cioè con Sharpe 1:</p>
<table><thead><tr><th>Durata</th><th>Drawdown massimo, caso tipico</th><th>Un caso su venti, oltre</th><th>Periodo più lungo sotto il massimo, caso tipico</th></tr></thead><tbody>
<tr><td>1 anno</td><td>8%</td><td>15%</td><td>5 mesi</td></tr>
<tr><td>5 anni</td><td>13%</td><td>22%</td><td>15 mesi</td></tr>
<tr><td>10 anni</td><td>16%</td><td>25%</td><td>22 mesi</td></tr>
<tr><td>20 anni</td><td>19%</td><td>29%</td><td>31 mesi</td></tr></tbody></table>
<p>Due conseguenze. Non si confrontano i drawdown di due strategie misurate su periodi di lunghezza diversa. E anche una strategia che funziona può restare più di un anno sotto il suo massimo senza che si sia rotto niente.</p>
<p>I mercati veri hanno giornate estreme più frequenti di questa simulazione: considera questi numeri ottimistici.</p>`,
      prova: { file: 'drawdown.py', esito: ' 1 anni  drawdown 8% / 15%  sotto il massimo 5 mesi\n 5 anni  drawdown 13% / 22%  sotto il massimo 15 mesi\n10 anni  drawdown 16% / 25%  sotto il massimo 22 mesi\n20 anni  drawdown 19% / 29%  sotto il massimo 31 mesi' },
    },
    {
      id: 'uso', titolo: 'Come usarlo per decidere',
      html: `<ul>
<li><b>Fissa il limite prima di partire.</b> Quanto puoi perdere senza chiudere tutto per paura? Una strategia abbandonata al minimo trasforma il drawdown in una perdita vera.</li>
<li><b>Non fidarti del numero storico.</b> È una sola osservazione. La <a href="/guide/monte-carlo-backtest">simulazione Monte Carlo</a> mostra quanto poteva andare peggio con gli stessi rendimenti.</li>
<li><b>Regola la dimensione delle posizioni.</b> Con metà del capitale investito il drawdown è circa la metà. È il ragionamento dietro al <a href="/guide/criterio-di-kelly">criterio di Kelly</a> frazionario.</li>
<li><b>Guarda anche la durata.</b> Un 15% recuperato in due mesi e un 15% che dura tre anni sono due esperienze diverse.</li>
</ul>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Lyra confronta il drawdown massimo di ogni strategia con un limite del 15% e lo segna in rosso quando lo supera. Il grafico del drawdown mostra anche quanto dura ogni discesa.</p>
<p>Dal vivo c'è un blocco automatico a tre livelli, acceso di serie. Una strategia che perde l'8% dal massimo viene sospesa per 30 giorni. Se il conto scende del 20% dal massimo, Lyra chiude le posizioni sui propri strumenti e non ne apre altre. In un mercato che si muove di colpo la perdita può comunque superare la soglia.</p>`,
    },
  ],
  domande: [
    { domanda: 'Che differenza c\'è fra drawdown e perdita?', risposta: 'La perdita si misura dal capitale di partenza, il drawdown dal massimo raggiunto. Un conto può essere in guadagno e allo stesso tempo in drawdown.' },
    { domanda: 'Qual è un buon drawdown massimo?', risposta: 'Quello che riesci a sopportare senza abbandonare la strategia. Va letto insieme al rendimento e alla durata del periodo misurato: un 10% su un anno e un 10% su vent\'anni non sono lo stesso risultato.' },
    { domanda: 'Che cos\'è il Calmar ratio?', risposta: 'Il rendimento annuo diviso per il drawdown massimo. Dice quanto rende una strategia per ogni punto di perdita sopportata. Si confronta solo fra periodi di uguale durata.' },
    { domanda: 'Uno stop loss evita il drawdown?', risposta: 'No. Limita la perdita di una singola operazione, ma molte piccole perdite di fila formano comunque un drawdown.' },
  ],
  manuale: { testo: 'Il blocco automatico a tre livelli', guida: 'User guide', capitolo: 'The kill-switch' },
  fonti: [
    { testo: 'Magdon-Ismail e Atiya, «Maximum Drawdown»: il legame fra drawdown, Sharpe e durata', url: 'https://papers.ssrn.com/abstract=874069' },
    { testo: 'Plus500, le correzioni dell\'S&P 500 dal 1950 e i tempi di recupero', url: 'https://us.plus500.com/en/newsandmarketinsights/stock-market-corrections-since-1950' },
  ],
  correlate: ['monte-carlo-backtest', 'criterio-di-kelly', 'backtest'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
