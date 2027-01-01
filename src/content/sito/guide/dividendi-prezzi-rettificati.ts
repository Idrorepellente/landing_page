import type { Guida } from './tipi';

export const dividendiPrezziRettificati: Guida = {
  slug: 'dividendi-prezzi-rettificati',
  nome: 'Dividendi e prezzi rettificati',
  titolo: 'Dividendi e prezzi rettificati (adjusted close) nel backtest · Lyra Capital',
  descrizione: 'Che cos\'è l\'adjusted close, perché rettificare solo la chiusura falsa un backtest e come si rettifica l\'intera barra. Con un caso reale: Sharpe da 0,97 a 0,45.',
  h1: 'Dividendi: l\'errore che si nasconde nella <em>chiusura</em>.',
  risposta: 'Il prezzo rettificato (adjusted close) è la chiusura corretta per dividendi e frazionamenti, così la serie riflette il rendimento totale. Se un backtest compra all\'apertura e valuta alla chiusura, vanno rettificati tutti e quattro i prezzi della barra. Rettificare solo la chiusura crea un salto falso a ogni ingresso e a ogni uscita.',
  sezioni: [
    {
      id: 'perche', titolo: 'Perché si rettificano i prezzi?',
      html: `<p>Il giorno dello stacco il titolo apre più basso, più o meno di quanto paga il dividendo. Chi lo possiede non ha perso niente: ha meno valore in azioni e il resto in contanti. Una serie non rettificata mostra invece solo la discesa.</p>
<p>La rettifica moltiplica tutti i prezzi <i>precedenti</i> allo stacco per un fattore:</p>
<p class="formula">fattore = 1 − dividendo / chiusura del giorno prima</p>
<p>I fattori si accumulano andando indietro nel tempo. Un titolo che paga il 2% l'anno, dieci anni fa ha un prezzo rettificato inferiore di circa il 18% a quello che si leggeva allora.</p>`,
    },
    {
      id: 'errore', titolo: 'L\'errore: rettificare solo la chiusura',
      html: `<p>Molte fonti danno apertura, massimo e minimo com'erano, più una colonna a parte con la chiusura rettificata. Se il backtest compra all'apertura e valuta la posizione con quella colonna, confronta due scale diverse.</p>
<p>Un esempio con il titolo di prima, dieci anni fa, in un giorno in cui il prezzo non si muove:</p>
<table><thead><tr><th></th><th>Apertura</th><th>Chiusura</th><th>Risultato del giorno</th></tr></thead><tbody>
<tr><td>Solo la chiusura rettificata</td><td>100</td><td>82</td><td>-18%</td></tr>
<tr><td>Barra intera rettificata</td><td>82</td><td>82</td><td>0%</td></tr></tbody></table>
<p>All'uscita succede il contrario: la posizione, valutata 82, si vende a 100. Entrate e uscite quasi si compensano nel rendimento finale, ma i salti gonfiano la volatilità, fanno scattare stop inesistenti e abbattono lo Sharpe.</p>
<p>Lo abbiamo trovato nel nostro stesso motore. Su un titolo che paga il 2% l'anno, comprato e venduto ogni mese, uno Sharpe di <b>0,97</b> risultava <b>0,45</b>. Oggi Lyra rettifica l'intera barra.</p>`,
    },
    {
      id: 'controllo', titolo: 'Come controllare i tuoi dati',
      html: `<ol>
<li>Prendi un titolo che paga dividendi e guarda una barra di molti anni fa. Se la chiusura è sotto il minimo della giornata, è rettificata solo lei.</li>
<li>Calcola <b>chiusura rettificata / chiusura</b> e moltiplica apertura, massimo e minimo per quel rapporto.</li>
<li>Controlla che il rapporto diventi 1 sulle date più recenti.</li>
<li>Scarica di nuovo l'intera serie dopo ogni stacco. Aggiungere le barre nuove a una serie rettificata mesi prima crea uno scalino.</li>
</ol>`,
    },
    {
      id: 'quando-no', titolo: 'Quando servono i prezzi non rettificati',
      html: `<p>I prezzi rettificati non sono mai stati scambiati. Per le regole che dipendono dal livello del prezzo, come «solo titoli sopra 5 dollari», per calcolare le commissioni per azione e per confrontare un ordine vero con il grafico servono quelli originali. La soluzione corretta è tenere entrambi e usare ciascuno al suo posto.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Lyra applica la stessa rettifica ad apertura, massimo, minimo e chiusura, nei backtest e nei prezzi del live. Se carichi un file tuo, controlla prima che le quattro colonne siano sulla stessa scala.</p>`,
    },
  ],
  domande: [
    { domanda: 'Che differenza c\'è fra close e adjusted close?', risposta: 'La close è il prezzo a cui il titolo ha chiuso quel giorno. L\'adjusted close è lo stesso prezzo ridotto per i dividendi pagati e i frazionamenti avvenuti dopo, così la serie misura il rendimento totale.' },
    { domanda: 'I dividendi pesano davvero così tanto?', risposta: 'Su periodi lunghi sì: il 2% l\'anno reinvestito per dieci anni vale circa il 22%. Un backtest che li ignora penalizza chi tiene azioni e favorisce chi le vende allo scoperto, che i dividendi li deve pagare.' },
    { domanda: 'E per gli indici?', risposta: 'Molti indici, come l\'S&P 500 che si vede di solito, sono solo prezzo. Per un confronto corretto usa la versione total return oppure un ETF con i dividendi rettificati.' },
  ],
  manuale: { testo: 'I prezzi e i dividendi nella pagina Data', guida: 'User guide', capitolo: 'Downloading' },
  fonti: [],
  correlate: ['survivorship-bias', 'look-ahead-bias', 'backtest-metatrader-5'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
