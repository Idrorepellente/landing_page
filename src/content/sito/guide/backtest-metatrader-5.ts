import type { Guida } from './tipi';

export const backtestMetatrader5: Guida = {
  slug: 'backtest-metatrader-5',
  nome: 'Backtest con MetaTrader 5',
  titolo: 'Backtest con MetaTrader 5: impostazioni ed errori da evitare · Lyra Capital',
  descrizione: 'Come fare un backtest affidabile con lo Strategy Tester di MetaTrader 5: quale modello di tick scegliere, forward test, commissioni e ritardi, e perché il live è diverso.',
  h1: 'Backtest con MetaTrader 5: le impostazioni che <em>contano</em>.',
  risposta: 'MetaTrader 5 ha un tester integrato che prova gli Expert Advisor sui dati del tuo broker. Per un risultato affidabile scegli il modello basato sui tick reali, imposta commissioni e ritardo di esecuzione, riserva un periodo al forward test e conta quante combinazioni hai provato. Il modello «solo prezzi di apertura» va bene solo per strategie che decidono a inizio barra.',
  sezioni: [
    {
      id: 'modelli', titolo: 'Quale modello di tick scegliere?',
      html: `<table><thead><tr><th>Modello</th><th>Che cosa fa</th><th>Quando usarlo</th></tr></thead><tbody>
<tr><td>Ogni tick basato su tick reali</td><td>Usa i tick registrati dal broker, con lo spread che cambia dentro il minuto</td><td>La prova finale, e ogni strategia con stop stretti o intraday</td></tr>
<tr><td>Ogni tick</td><td>Genera i tick a partire dalle barre da un minuto, con spread fisso nel minuto</td><td>Quando i tick reali mancano</td></tr>
<tr><td>OHLC a 1 minuto</td><td>Usa solo i quattro prezzi di ogni minuto</td><td>Prime prove, strategie con obiettivi larghi</td></tr>
<tr><td>Solo prezzi di apertura</td><td>Esegue il codice una volta, all'apertura della barra</td><td>Strategie che decidono solo a barra chiusa</td></tr></tbody></table>
<p>Anche con i tick reali, dove mancano il tester li genera da sé. Prima di fidarti di un periodo lontano controlla da quando il tuo broker ha i tick veri.</p>
<p>Un controllo utile è ripetere la stessa prova con due modelli. Se il risultato cambia molto, la strategia dipende da ciò che accade dentro la barra, ed è lì che i dati sono più incerti.</p>`,
    },
    {
      id: 'impostazioni', titolo: 'Le impostazioni da non lasciare come sono',
      html: `<ul>
<li><b>Commissioni.</b> Si inseriscono nelle impostazioni avanzate del tester. Controlla che corrispondano al tuo conto.</li>
<li><b>Ritardo di esecuzione.</b> Prova un ritardo fisso vicino al tuo ping, poi quello casuale. Una strategia che muore con pochi decimi di secondo non è eseguibile.</li>
<li><b>Profitto in pips.</b> Lascialo spento per la prova finale: esclude swap e commissioni e non controlla il margine.</li>
<li><b>Deposito e leva</b> uguali a quelli che userai davvero.</li>
</ul>`,
    },
    {
      id: 'forward', titolo: 'Ottimizzazione e forward test',
      html: `<p>L'ottimizzazione prova molte combinazioni di parametri e le mette in classifica. La prima della classifica è, quasi per definizione, quella più fortunata: è il problema dell'<a href="/guide/overfitting-backtest">overfitting</a>.</p>
<p>L'opzione <b>Forward</b> riserva la parte finale del periodo, per esempio un terzo o un quarto, e ci prova solo le combinazioni migliori. Guarda se quelle buone prima restano buone dopo, e diffida se la migliore è circondata da combinazioni mediocri.</p>
<p>È un solo taglio, però. Se guardi il forward, cambi qualcosa e riprovi, quel periodo non è più fuori campione. Il <a href="/guide/walk-forward">walk-forward</a> ripete il taglio lungo tutta la storia.</p>`,
    },
    {
      id: 'live-diverso', titolo: 'Perché il live dà risultati diversi',
      html: `<p>Le cause più comuni sono lo spread vero, lo slippage, gli orari del server e i prezzi stessi, che nel forex cambiano da un broker all'altro.</p>
<p>L'ultima pesa più di quanto si creda. In una nostra prova di due giorni su cambi a 15 minuti, la strategia dal vivo ha fatto 21 operazioni; il backtest sui prezzi di un'altra fonte ne ha fatte 13, e solo 9 erano le stesse. Eppure i rendimenti delle due fonti avevano una correlazione fra 0,95 e 0,97.</p>
<p>La conclusione: prima di cercare un errore nella strategia, rifai il backtest sulle stesse barre che ha visto il live.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'Che cosa aggiunge Lyra a MetaTrader 5',
      html: `<p>Lyra non sostituisce il tester di MT5 e non legge i file degli Expert Advisor. Le strategie si scrivono in Python o a blocchi, si validano con walk-forward e Monte Carlo, e poi un runner manda gli ordini al terminale MT5 installato sul computer, su conti netting e hedging. Si parte in simulazione; gli ordini reali richiedono una conferma esplicita per quel conto.</p>
<p>Dopo un periodo dal vivo, il comando <b>Run on the live bars</b> rifà il backtest sulle barre che il broker ha dato al runner: è il confronto descritto qui sopra.</p>`,
    },
  ],
  domande: [
    { domanda: 'Il backtest di MetaTrader 5 è gratuito?', risposta: 'Sì, il tester è incluso nel terminale, che è gratuito. Serve un conto presso un broker, anche demo, da cui arrivano i dati storici.' },
    { domanda: 'Quanti anni di dati servono?', risposta: 'Abbastanza da comprendere fasi di mercato diverse. Per una strategia intraday contano anche i tick reali disponibili, che spesso coprono un periodo più corto delle barre.' },
    { domanda: 'Posso fare backtest in Python con i dati di MT5?', risposta: 'Sì. MetaTrader mette a disposizione una libreria Python che legge barre e tick dal terminale aperto. Il tester integrato però esegue solo programmi MQL5: in Python il motore di backtest va aggiunto.' },
  ],
  manuale: { testo: 'Rifare il backtest sulle barre del live', guida: 'User guide', capitolo: 'Running on the live bars' },
  fonti: [
    { testo: 'MetaTrader 5 Help, «Real and generated ticks»', url: 'https://www.metatrader5.com/en/terminal/help/algotrading/tick_generation' },
    { testo: 'MetaTrader 5 Help, «Strategy testing»', url: 'https://www.metatrader5.com/en/terminal/help/algotrading/testing' },
    { testo: 'MetaTrader 5 Help, «Strategy optimization»', url: 'https://www.metatrader5.com/en/terminal/help/algotrading/strategy_optimization' },
  ],
  correlate: ['walk-forward', 'overfitting-backtest', 'dividendi-prezzi-rettificati'],
  pubblicata: '2026-12-28', aggiornata: '2027-01-01',
};
