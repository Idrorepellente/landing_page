import type { Guida } from '../guide/tipi';

export const backtrader: Guida = {
  slug: 'backtrader',
  nome: 'Lyra e Backtrader',
  titolo: 'Backtrader: è ancora mantenuto? Confronto con Lyra · Lyra Capital',
  descrizione: 'Backtrader è una libreria Python gratuita e open source, ferma alla versione di aprile 2023. Che cosa fa ancora bene, che cosa devi scrivere tu e quando conviene Lyra.',
  h1: 'Lyra o <em>Backtrader</em>?',
  risposta: 'Backtrader è una libreria: se programmi in Python e vuoi controllare ogni dettaglio del motore, resta valida e gratuita, ma l\'ultima versione è dell\'aprile 2023. Lyra è un\'applicazione: dati, backtest, validazione e runner sono già montati, e il codice lo scrivi solo per la strategia.',
  sezioni: [
    {
      id: 'tabella', titolo: 'Le differenze in una tabella',
      html: `<table><thead><tr><th>Che cosa</th><th>Lyra</th><th>Backtrader</th></tr></thead><tbody>
<tr><td>Che cos'è</td><td>App desktop, Windows e Linux</td><td>Libreria Python</td></tr>
<tr><td>Prezzo e licenza</td><td>Gratuita; codice dell'app non pubblico</td><td>Gratuita e open source, GPL 3</td></tr>
<tr><td>Ultima versione</td><td>In beta, in sviluppo</td><td>1.9.78.123, 19 aprile 2023</td></tr>
<tr><td>Serve programmare?</td><td>No: anche blocchi e copilota</td><td>Sì, sempre</td></tr>
<tr><td>Dati</td><td>Scaricati dall'app o da file</td><td>CSV, pandas e fonti da collegare</td></tr>
<tr><td>Indicatori pronti</td><td>Una libreria, più i tuoi</td><td>122, più TA-Lib</td></tr>
<tr><td>Walk-forward e Monte Carlo</td><td>Integrati</td><td>Da scrivere</td></tr>
<tr><td>Ordini reali</td><td>MetaTrader 5, su Windows</td><td>Interactive Brokers, Oanda e Visual Chart, con pacchetti aggiuntivi</td></tr>
</tbody></table>
<p>Verificato il 29 dicembre 2026 sulle pagine elencate in fondo.</p>`,
    },
    {
      id: 'mantenuto', titolo: 'Backtrader è ancora mantenuto?',
      html: `<p>L'ultima versione su PyPI è la 1.9.78.123 del 19 aprile 2023, e le versioni di Python dichiarate si fermano alla 3.7. Il codice resta disponibile e molti lo usano ancora, ma se una libreria da cui dipende cambia, la correzione tocca a te o a una delle copie mantenute da altri.</p>
<p>Il collegamento a Interactive Brokers descritto nella documentazione usa IbPy, una libreria esterna: verificalo in simulazione prima di affidargli ordini veri.</p>`,
    },
    {
      id: 'bene', titolo: 'Che cosa fa ancora bene',
      html: `<ul>
<li><b>È trasparente.</b> Ogni riga del motore si può leggere e modificare.</li>
<li><b>Gli ordini sono curati.</b> Stop, trailing, OCO e bracket, con slippage e commissioni.</li>
<li><b>Il tempismo è corretto.</b> Un ordine a mercato si esegue all'apertura della barra dopo, come in Lyra. Così si evita il <a href="/guide/look-ahead-bias">look-ahead bias</a> più comune.</li>
<li><b>Sta dentro al tuo Python.</b> Notebook, script notturni, test automatici.</li>
</ul>`,
    },
    {
      id: 'da-scrivere', titolo: 'Che cosa devi scrivere tu',
      html: `<p>Il backtest è la prima parte del lavoro. Con una libreria restano da costruire il recupero e la pulizia dei dati, il <a href="/guide/walk-forward">walk-forward</a>, la simulazione <a href="/guide/monte-carlo-backtest">Monte Carlo</a>, lo <a href="/guide/sharpe-ratio-deflazionato">Sharpe deflazionato</a>, le pesature di portafoglio e le protezioni dal vivo. Backtrader ha <code>optstrategy</code> per provare più parametri, che da sola rende più facile l'<a href="/guide/overfitting-backtest">overfitting</a>.</p>
<p>In Lyra questi pezzi ci sono già. In cambio accetti la forma che l'app dà a una strategia: un file Python con le regole, mentre dimensione delle posizioni, costi e uscite li gestisce il motore.</p>`,
    },
    {
      id: 'scelta', titolo: 'Quando conviene l\'uno o l\'altro',
      html: `<h3>Backtrader, se</h3>
<ul><li>vuoi studiare o modificare il motore;</li><li>hai già strategie che funzionano e un ambiente Python stabile;</li><li>il backtest è un pezzo di un tuo programma più grande.</li></ul>
<h3>Lyra, se</h3>
<ul><li>vuoi arrivare alla validazione senza scriverla;</li><li>lavori con chi non programma;</li><li>vuoi grafici, confronto fra progetti, registro degli ordini e kill-switch già pronti.</li></ul>`,
    },
  ],
  domande: [
    { domanda: 'Backtrader è gratis?', risposta: 'Sì. È open source con licenza GPL 3: se distribuisci un programma che lo include, leggi bene gli obblighi della licenza.' },
    { domanda: 'Backtrader ha il walk-forward?', risposta: 'Non già pronto. Si può scrivere, ripetendo optstrategy su finestre successive e provando i parametri scelti sul periodo dopo.' },
    { domanda: 'Posso portare in Lyra una strategia di Backtrader?', risposta: 'La logica sì, la classe no: il metodo next va riscritto nella forma di Lyra. Gli indicatori calcolati con pandas o NumPy si riusano.' },
  ],
  fonti: [
    { testo: 'Backtrader su PyPI: versioni e funzioni', url: 'https://pypi.org/project/backtrader' },
    { testo: 'Backtrader su GitHub', url: 'https://github.com/mementum/backtrader' },
    { testo: 'Backtrader: esecuzione degli ordini', url: 'https://www.backtrader.com/docu/order-creation-execution/order-creation-execution' },
  ],
  correlate: ['quantconnect', 'strategyquant', 'tradingview'],
  pubblicata: '2026-12-29', aggiornata: '2026-12-29',
};
