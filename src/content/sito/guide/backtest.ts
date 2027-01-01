import type { Guida } from './tipi';

export const backtest: Guida = {
  slug: 'backtest',
  nome: 'Backtest',
  titolo: 'Backtest: cos\'è, come si fa e quando fidarsi · Lyra Capital',
  descrizione: 'Un backtest applica le regole di una strategia ai prezzi passati per vedere come sarebbe andata. Come si fa in sei passi, quali numeri guardare e quanto pesano i costi.',
  h1: 'Backtest: che cosa prova e che cosa <em>no</em>.',
  risposta: 'Un backtest applica le regole di una strategia di trading ai prezzi del passato e calcola come sarebbe andata, costi compresi. Serve a scartare le idee che non funzionano e a conoscere i rischi di quelle che restano. Non è una previsione: dice come una regola si sarebbe comportata, non come si comporterà.',
  sezioni: [
    {
      id: 'come-si-fa', titolo: 'Come si fa un backtest, in sei passi',
      html: `<ol>
<li><b>Scrivi le regole prima di guardare i risultati.</b> Che cosa compri, quando entri, quando esci, quanto capitale usi. Se una regola non si può scrivere, non si può provare.</li>
<li><b>Scegli dati adatti.</b> Abbastanza anni da contenere almeno un forte ribasso, <a href="/guide/dividendi-prezzi-rettificati">prezzi rettificati</a> per dividendi e frazionamenti, e anche i titoli che oggi <a href="/guide/survivorship-bias">non esistono più</a>.</li>
<li><b>Decidi su una barra, esegui su quella dopo.</b> Se la strategia compra allo stesso prezzo che ha usato per decidere, conosce il futuro: è il <a href="/guide/look-ahead-bias">look-ahead bias</a>.</li>
<li><b>Togli i costi.</b> Commissioni, spread e slippage, cioè la differenza fra il prezzo che volevi e quello che ottieni.</li>
<li><b>Tieni da parte un periodo mai visto.</b> Si usa per la verifica finale, oppure si ripete la prova su più finestre con il <a href="/guide/walk-forward">walk-forward</a>.</li>
<li><b>Prova a romperlo.</b> Raddoppia i costi, sposta di poco i parametri, cambia periodo. Un vantaggio vero peggiora, ma non sparisce.</li>
</ol>`,
    },
    {
      id: 'costi', titolo: 'Quanto pesano i costi: un esempio',
      html: `<p>Abbiamo simulato 200 mercati di 10 anni, costruiti apposta con un po' di tendenza da sfruttare. La regola sta dentro quando il prezzo è sopra la media a 10 giorni e fuori quando è sotto. Sono circa 42 operazioni all'anno, contando ingressi e uscite.</p>
<table><thead><tr><th>Costo per operazione</th><th>Rendimento annuo mediano</th></tr></thead><tbody>
<tr><td>Zero</td><td>7,2%</td></tr>
<tr><td>0,05%</td><td>5,0%</td></tr>
<tr><td>0,10%</td><td>2,9%</td></tr>
<tr><td>0,20%</td><td>-1,4%</td></tr></tbody></table>
<p>La regola è la stessa, il vantaggio c'è davvero, eppure con lo 0,20% a operazione si perde. Più una strategia opera, più il risultato dipende da una stima dei costi fatta bene.</p>`,
      prova: { file: 'backtest-costi.py', esito: 'operazioni all\'anno: 42\ncosto 0.00%  rendimento annuo 7.2%\ncosto 0.05%  rendimento annuo 5.0%\ncosto 0.10%  rendimento annuo 2.9%\ncosto 0.20%  rendimento annuo -1.4%' },
    },
    {
      id: 'numeri', titolo: 'Quali numeri guardare',
      html: `<ul>
<li><b><a href="/guide/drawdown">Drawdown massimo</a>.</b> La perdita peggiore da un massimo. Dice se riusciresti a tenere la strategia fino in fondo.</li>
<li><b>Sharpe ratio.</b> Quanto rende rispetto a quanto oscilla. Se hai provato molte varianti va <a href="/guide/sharpe-ratio-deflazionato">corretto per il numero di tentativi</a>.</li>
<li><b>Confronto con il mercato.</b> Una strategia che rende il 9% mentre l'indice fa il 10% non ha aggiunto niente.</li>
<li><b>Numero di operazioni.</b> Venti operazioni fortunate capitano. Servono abbastanza casi da distinguere un metodo da un colpo di fortuna.</li>
</ul>
<p>La percentuale di operazioni vincenti, da sola, dice poco: si può vincere nove volte su dieci e perdere comunque.</p>`,
    },
    {
      id: 'errori', titolo: 'Perché un bel backtest delude dal vivo',
      html: `<p>La causa più comune è la scelta. Se provi cento varianti e tieni la migliore, una parte di quel risultato è fortuna, e la fortuna non si ripete: è l'<a href="/guide/overfitting-backtest">overfitting</a>. Seguono i dati che contengono informazioni future e i costi stimati troppo bassi.</p>
<p>C'è poi un limite che nessun metodo toglie: i mercati cambiano. Per questo dopo il backtest viene un periodo in simulazione, con i prezzi veri del broker e senza soldi veri.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Il motore di Lyra decide sulla barra chiusa ed entra in quella successiva, e sottrae commissioni e slippage stimati. Scegli la strategia, premi <i>Run backtest</i> e il lavoro gira sul tuo computer.</p>
<p>Accanto ai numeri trovi il verdetto di robustezza. «Doubtful» non vuol dire che la strategia sia sbagliata: vuol dire che i dati non bastano per distinguerla dal caso.</p>`,
    },
  ],
  domande: [
    { domanda: 'Backtest e backtesting sono la stessa cosa?', risposta: 'Sì, in pratica. Backtesting è l\'attività, backtest è la singola prova con il suo risultato.' },
    { domanda: 'Quanti anni di dati servono?', risposta: 'Dipende da quanto opera la strategia. Con dati giornalieri conviene coprire almeno dieci anni e più fasi di mercato, compreso un forte ribasso.' },
    { domanda: 'Si può fare un backtest senza programmare?', risposta: 'Sì. Si può usare un foglio di calcolo per regole semplici, oppure un programma che costruisce la strategia a blocchi. Regole, dati e costi vanno curati allo stesso modo.' },
    { domanda: 'Un backtest positivo garantisce guadagni?', risposta: 'No. I risultati passati, anche simulati, non garantiscono quelli futuri. Un backtest serve soprattutto a scartare le strategie che non reggono.' },
  ],
  manuale: { testo: 'Dal primo backtest al primo risultato', guida: 'User guide', capitolo: 'The order in which you work' },
  fonti: [],
  correlate: ['drawdown', 'overfitting-backtest', 'walk-forward'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
