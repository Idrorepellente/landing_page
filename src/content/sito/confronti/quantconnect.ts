import type { Guida } from '../guide/tipi';

export const quantconnect: Guida = {
  slug: 'quantconnect',
  nome: 'Lyra e QuantConnect',
  titolo: 'QuantConnect: prezzi, limiti e confronto con Lyra · Lyra Capital',
  descrizione: 'QuantConnect lavora nel cloud con dati azionari USA inclusi; Lyra gira sul tuo computer con i tuoi dati. Prezzi, validazione, broker e quando conviene l\'uno o l\'altro.',
  h1: 'Lyra o <em>QuantConnect</em>?',
  risposta: 'Scegli QuantConnect se ti servono dati USA già pronti, compresi i titoli usciti dal listino, molti broker e server sempre accesi. Scegli Lyra se vuoi lavorare sul tuo computer con i tuoi dati, anche senza scrivere codice, e avere la validazione fuori campione già montata e gratuita.',
  sezioni: [
    {
      id: 'tabella', titolo: 'Le differenze in una tabella',
      html: `<table><thead><tr><th>Che cosa</th><th>Lyra</th><th>QuantConnect</th></tr></thead><tbody>
<tr><td>Dove gira</td><td>App desktop, Windows e Linux</td><td>Cloud; in locale con LEAN CLI, da un piano a pagamento</td></tr>
<tr><td>Come si scrive</td><td>Python, blocchi o copilota locale</td><td>Python o C#</td></tr>
<tr><td>Prezzo per iniziare</td><td>0 €, app completa</td><td>Piano gratuito, con un credito iniziale per i backtest</td></tr>
<tr><td>Prezzo per il live</td><td>0 €</td><td>Serve un piano a pagamento</td></tr>
<tr><td>Dati azionari USA</td><td>Li porti tu: file, Yahoo, Polygon, dxFeed</td><td>Inclusi nel cloud: circa 27.500 titoli dal 1998, anche usciti dal listino</td></tr>
<tr><td>Walk-forward</td><td>Integrato, a parametri fissi</td><td>Si programma nell'algoritmo</td></tr>
<tr><td>Broker per ordini reali</td><td>MetaTrader 5, su Windows</td><td>Più di venti, fra cui Interactive Brokers, Schwab e Kraken</td></tr>
<tr><td>Codice del motore</td><td>Non pubblico; le tue strategie restano file Python in chiaro</td><td>LEAN, il motore, è open source</td></tr>
</tbody></table>
<p>Verificato il 29 dicembre 2026 sulle pagine elencate in fondo; i broker, il 1° gennaio 2027.</p>`,
    },
    {
      id: 'prezzi', titolo: 'Quanto costa QuantConnect?',
      html: `<p>Il piano gratuito dà un nodo di backtest e uno di ricerca. La documentazione indica un credito iniziale di 10 $, ottenuto con un addebito unico di 1 $, e un costo di 0,25 $ per ogni backtest sul nodo base. I dati al secondo e al tick, la CLI per lavorare in locale e il trading dal vivo partono dal piano Researcher.</p>
<p>A pagamento il prezzo dipende dai server che scegli. Una recensione che ha letto il listino l'8 novembre 2026 riporta <b>84 $ al mese</b> per la configurazione consigliata a una persona, con un nodo di backtest, uno di ricerca, uno live e uno per l'assistente.</p>
<p>In Lyra l'app completa è gratuita, runner live compresi. I <a href="/prezzi">piani a pagamento</a> aprono dopo la beta e riguardano i dati, la vendita nel marketplace e la quota sul capitale, non l'uso dell'app.</p>`,
    },
    {
      id: 'dati', titolo: 'I dati: il punto forte di QuantConnect',
      html: `<p>L'archivio azionario americano di QuantConnect comprende i titoli delistati ed è dichiarato privo di <a href="/guide/survivorship-bias">survivorship bias</a>. Nel cloud si usa senza costi aggiuntivi. Scaricarlo sul proprio computer invece si paga a parte.</p>
<p>In Lyra i dati li porti tu e l'universo pronto è quello di oggi: il survivorship bias c'è ed è dichiarato. Se la tua strategia sceglie fra centinaia di azioni americane su vent'anni, QuantConnect parte avvantaggiato.</p>`,
    },
    {
      id: 'validazione', titolo: 'La validazione: il punto forte di Lyra',
      html: `<p>QuantConnect spiega bene l'overfitting e consiglia il walk-forward. Per farlo si scrivono nell'algoritmo la funzione di ottimizzazione, l'obiettivo e il calendario.</p>
<p>In Lyra il <a href="/guide/walk-forward">walk-forward</a> fa parte del backtest. Il risultato arriva con <a href="/guide/monte-carlo-backtest">Monte Carlo</a> a blocchi, <a href="/guide/sharpe-ratio-deflazionato">probabilità che lo Sharpe sia sopra zero</a>, stress sulle crisi e un verdetto: robusta, dubbia o probabile overfit.</p>`,
    },
    {
      id: 'scelta', titolo: 'Quando conviene l\'uno o l\'altro',
      html: `<h3>QuantConnect, se</h3>
<ul><li>lavori su molte azioni USA e ti servono i titoli usciti dal listino;</li><li>programmi in Python o C# e vuoi leggere il codice del motore;</li><li>operi con Interactive Brokers, Schwab o un exchange crypto;</li><li>vuoi una strategia accesa su un server, senza il tuo computer.</li></ul>
<h3>Lyra, se</h3>
<ul><li>vuoi che strategie e dati restino sulla tua macchina;</li><li>preferisci i blocchi o un copilota al solo codice;</li><li>vuoi la validazione già pronta, senza programmarla;</li><li>operi con MetaTrader 5.</li></ul>
<p>Nel nostro confronto di settembre 2026 su 83 funzioni, QuantConnect ne copre 51 e Lyra 48.</p>`,
    },
  ],
  domande: [
    { domanda: 'QuantConnect è gratis?', risposta: 'C\'è un piano gratuito per studiare e fare backtest nel cloud. Il trading dal vivo, il lavoro in locale con la CLI e i dati al secondo o al tick richiedono un piano a pagamento.' },
    { domanda: 'QuantConnect si può usare in locale?', risposta: 'Sì, con LEAN CLI e Docker, se fai parte di un\'organizzazione con un piano a pagamento. I dati in locale vanno comprati o portati da te.' },
    { domanda: 'Posso portare in Lyra un algoritmo scritto per QuantConnect?', risposta: 'Non in automatico. La logica in Python si può riusare, ma le chiamate a LEAN vanno riscritte nella forma che si aspetta Lyra.' },
  ],
  fonti: [
    { testo: 'QuantConnect: piani e nodi', url: 'https://www.quantconnect.com/pricing' },
    { testo: 'QuantConnect: che cosa include ogni piano', url: 'https://www.quantconnect.com/docs/v2/cloud-platform/organizations/tier-features' },
    { testo: 'QuantConnect: azioni USA, copertura e costi', url: 'https://www.quantconnect.com/data/algoseek-us-equities' },
    { testo: 'QuantConnect: i broker collegati', url: 'https://www.quantconnect.com/brokerages' },
    { testo: 'QuantConnect: walk-forward optimization', url: 'https://www.quantconnect.com/docs/v2/writing-algorithms/optimization/walk-forward-optimization' },
    { testo: 'QuantConnect: backtest in locale con LEAN CLI', url: 'https://www.quantconnect.com/docs/v2/lean-cli/backtesting/deployment' },
    { testo: 'Kagels Trading: prezzi di QuantConnect letti l\'8 novembre 2026', url: 'https://kagels-trading.com/blog/quantconnect-review/' },
  ],
  correlate: ['backtrader', 'strategyquant', 'tradingview'],
  pubblicata: '2026-12-29', aggiornata: '2027-01-01',
};
