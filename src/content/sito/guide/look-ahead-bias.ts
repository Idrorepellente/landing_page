import type { Guida } from './tipi';

export const lookAheadBias: Guida = {
  slug: 'look-ahead-bias',
  nome: 'Look-ahead bias',
  titolo: 'Look-ahead bias: cos\'è, come si trova e come si evita · Lyra Capital',
  descrizione: 'Il look-ahead bias è l\'uso, in un backtest, di dati che quel giorno non esistevano ancora. Una prova su prezzi casuali, gli errori più comuni e i controlli per trovarlo.',
  h1: 'Look-ahead bias: il backtest che conosce il <em>futuro</em>.',
  risposta: 'Il look-ahead bias è un errore di metodo: la strategia decide con un\'informazione che in quel momento non era ancora disponibile. Basta una barra di anticipo per trasformare prezzi casuali in risultati straordinari. Si evita decidendo sulla barra chiusa, eseguendo su quella dopo e usando ogni dato solo dal giorno in cui è stato pubblicato.',
  sezioni: [
    {
      id: 'quanto-pesa', titolo: 'Quanto pesa una sola barra di anticipo?',
      html: `<p>Abbiamo generato 200 titoli casuali, senza alcuna tendenza da sfruttare. La regola compra quando il prezzo è sopra la sua media a 5 giorni e vende allo scoperto quando è sotto. Su prezzi casuali deve guadagnare zero.</p>
<p>Se il segnale di oggi si applica al rendimento di oggi, lo Sharpe medio per titolo è <b>11,3</b>. Se si applica al rendimento di domani, come succederebbe davvero, è <b>zero</b>. Sul paniere dei 200 titoli la differenza diventa assurda: 144 contro -0,4.</p>
<p>Il motivo è semplice. La chiusura di oggi serve a calcolare il segnale, e la stessa chiusura contiene già il rendimento di oggi. La regola sta comprando i giorni che sa già positivi.</p>`,
      prova: { file: 'look-ahead.py', esito: '11.3  -0.0\n144  -0.4' },
    },
    {
      id: 'dove-si-nasconde', titolo: 'Dove si nasconde',
      html: `<ul>
<li><b>Segnale ed esecuzione sulla stessa barra.</b> È il caso della prova qui sopra: decidi con la chiusura e ti attribuisci il movimento che l'ha prodotta.</li>
<li><b>Barre di timeframe diversi.</b> Una strategia a 15 minuti legge la barra giornaliera di oggi mentre la giornata è ancora aperta.</li>
<li><b>Bilanci e dati macro.</b> L'utile del trimestre chiuso a marzo esce settimane dopo. Va usato dalla data di pubblicazione, non da quella del trimestre. Molte serie macro, inoltre, vengono riviste: il valore che scarichi oggi non è quello che si leggeva allora.</li>
<li><b>Calcoli sull'intero periodo.</b> Media, deviazione standard, soglie o pesi stimati su tutta la storia portano dentro il futuro, anche quando il segnale è ritardato bene.</li>
<li><b>Universo di oggi.</b> Testare sul passato i titoli che oggi stanno nell'indice è un look-ahead sulla scelta dei titoli: è il <a href="/guide/survivorship-bias">survivorship bias</a>.</li>
</ul>`,
    },
    {
      id: 'come-si-trova', titolo: 'Come si trova in un backtest già fatto',
      html: `<ol>
<li><b>Ritarda il segnale di una barra.</b> Una strategia vera perde qualcosa. Una che crolla stava leggendo la barra che doveva prevedere.</li>
<li><b>Prova su prezzi casuali.</b> Senza tendenze nei dati, uno Sharpe lontano da zero su molte serie è un errore nel codice.</li>
<li><b>Taglia la storia.</b> Ricalcola tutto fermandoti a una data. Le decisioni prese prima del taglio devono essere identiche: se cambiano, dipendevano da dati successivi.</li>
<li><b>Diffida dei numeri troppo belli.</b> Una curva quasi dritta è più spesso un errore che una scoperta.</li>
</ol>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Il motore decide sulla barra chiusa ed esegue all'apertura della successiva. I fondamentali sono datati al giorno della pubblicazione. Per gli overlay, che riducono l'esposizione del portafoglio, Lyra fa da sola la prova del taglio: li ricalcola su storie più corte e, se le decisioni passate cambiano, non li applica e lo scrive nella pagina del progetto.</p>
<p>Resta una parte che nessun motore può garantire. Se scrivi una strategia in Python che calcola da sé i propri rendimenti, il ritardo fra segnale e rendimento lo devi mettere tu. La prova con i prezzi casuali serve proprio a questo.</p>`,
    },
  ],
  domande: [
    { domanda: 'Che differenza c\'è fra look-ahead bias e overfitting?', risposta: 'Il look-ahead bias usa dati che non potevi avere. L\'overfitting usa dati leciti, ma adatta la strategia al rumore che contengono. Il primo si corregge nel codice, il secondo con prove fuori campione e contando i tentativi.' },
    { domanda: 'Il walk-forward elimina il look-ahead bias?', risposta: 'No. Se il segnale legge la barra che deve prevedere, lo fa anche nelle finestre fuori campione, e il risultato resta falso.' },
    { domanda: 'Posso decidere alla chiusura ed eseguire alla stessa chiusura?', risposta: 'Solo se il segnale usa dati precedenti alla chiusura, per esempio il prezzo di qualche minuto prima. Altrimenti il prezzo a cui compri dipende da un\'informazione che arriva insieme al prezzo stesso. Eseguire all\'apertura successiva è l\'ipotesi più prudente.' },
  ],
  manuale: { testo: 'Come passano le stesse prove i pesi e gli overlay di un progetto', guida: 'User guide', capitolo: 'The weights are decided with the past only' },
  fonti: [],
  correlate: ['survivorship-bias', 'overfitting-backtest', 'walk-forward'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
