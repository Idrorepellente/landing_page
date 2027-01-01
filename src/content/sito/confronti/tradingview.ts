import type { Guida } from '../guide/tipi';

export const tradingview: Guida = {
  slug: 'tradingview',
  nome: 'Lyra e TradingView',
  titolo: 'TradingView per il backtest: limiti, prezzi e alternativa · Lyra Capital',
  descrizione: 'Quante barre ha il backtest di TradingView, quale piano serve per il Deep Backtesting e quando conviene uno strumento di validazione come Lyra. Con le fonti ufficiali.',
  h1: 'Backtest: Lyra o <em>TradingView</em>?',
  risposta: 'TradingView è il posto più comodo per guardare i mercati e provare un\'idea su un grafico. Il suo backtest lavora su un titolo alla volta e la storia lunga richiede il piano Premium. Lyra serve al passo dopo: capire se il risultato regge fuori campione e come sta in un portafoglio. Molti useranno entrambi.',
  sezioni: [
    {
      id: 'tabella', titolo: 'Le differenze in una tabella',
      html: `<table><thead><tr><th>Che cosa</th><th>Lyra</th><th>TradingView</th></tr></thead><tbody>
<tr><td>Dove gira</td><td>App desktop, Windows e Linux</td><td>Browser, app desktop e telefono</td></tr>
<tr><td>Prezzo</td><td>0 €, app completa</td><td>Gratis; a pagamento da 12,95 a 199,95 $ al mese con fattura annuale</td></tr>
<tr><td>Come si scrive</td><td>Python, blocchi o copilota locale</td><td>Pine Script</td></tr>
<tr><td>Storia nel backtest</td><td>Quella dei dati che carichi</td><td>10.000-40.000 barre nei piani a pagamento; fino a 2 milioni con il Deep Backtesting</td></tr>
<tr><td>Più titoli insieme</td><td>Sì, con un solo capitale</td><td>No, una serie alla volta</td></tr>
<tr><td>Walk-forward</td><td>Integrato</td><td>Non lo abbiamo trovato nella documentazione delle strategie</td></tr>
<tr><td>Ordini reali da una strategia</td><td>MetaTrader 5, su Windows</td><td>Non diretti: si passa da avvisi e servizi esterni</td></tr>
<tr><td>Grafici e community</td><td>Disegni, indicatori in Python, footprint e book dal fornitore che colleghi</td><td>Il punto di forza</td></tr>
</tbody></table>
<p>Verificato il 29 dicembre 2026 sulle pagine elencate in fondo.</p>`,
    },
    {
      id: 'piani', titolo: 'Quale piano di TradingView serve per il backtest?',
      html: `<table><thead><tr><th>Piano</th><th>Prezzo al mese, fattura annuale</th><th>Barre storiche</th><th>Deep Backtesting</th></tr></thead><tbody>
<tr><td>Essential</td><td>12,95 $</td><td>10.000</td><td>No</td></tr>
<tr><td>Plus</td><td>29,95 $</td><td>10.000</td><td>No</td></tr>
<tr><td>Premium</td><td>59,95 $</td><td>20.000</td><td>Sì</td></tr>
<tr><td>Ultimate</td><td>199,95 $</td><td>40.000</td><td>Sì</td></tr>
</tbody></table>
<p>Quanto sono 10.000 barre? Sul giornaliero quasi quarant'anni di borsa. A 5 minuti, con una seduta USA di 78 barre, <b>circa 128 sedute, sei mesi</b>. Chi prova strategie intraday arriva quindi presto al limite, e sei mesi contengono un solo tipo di mercato.</p>
<p>Il Deep Backtesting arriva a due milioni di barre e un milione di operazioni. I risultati compaiono nel rapporto, non sul grafico.</p>`,
    },
    {
      id: 'esecuzione', titolo: 'Come riempie gli ordini',
      html: `<p>Con le impostazioni predefinite, un ordine a mercato deciso su una barra si esegue all'apertura della successiva. È la scelta corretta, la stessa di Lyra, ed evita il <a href="/guide/look-ahead-bias">look-ahead bias</a> più comune. TradingView stessa avverte che l'opzione <code>calc_on_order_fills</code> può invece introdurlo.</p>
<p>Prima di credere al risultato, controlla sempre commissioni e slippage nelle proprietà della strategia.</p>`,
    },
    {
      id: 'dopo', titolo: 'Che cosa manca dopo il primo backtest',
      html: `<p>Un buon rapporto su un titolo non dice se hai trovato una regola o una coincidenza. Servono altre tre risposte:</p>
<ul>
<li><b>Regge su dati mai visti?</b> Con il <a href="/guide/walk-forward">walk-forward</a>.</li>
<li><b>Quanto può andare peggio?</b> Con la simulazione <a href="/guide/monte-carlo-backtest">Monte Carlo</a>.</li>
<li><b>Quante varianti hai provato?</b> Con lo <a href="/guide/sharpe-ratio-deflazionato">Sharpe deflazionato</a>.</li>
</ul>
<p>Lyra fa walk-forward e Monte Carlo insieme al backtest, e dà un verdetto. Le varianti le conta quando è l'agente a cercare la strategia.</p>`,
    },
    {
      id: 'scelta', titolo: 'Quando conviene l\'uno o l\'altro',
      html: `<h3>TradingView, se</h3>
<ul><li>decidi guardando i grafici e vuoi avvisi sul telefono anche a computer spento;</li><li>vuoi provare in fretta un indicatore su un titolo;</li><li>cerchi script già scritti dalla community.</li></ul>
<h3>Lyra, se</h3>
<ul><li>provi la stessa regola su molti titoli, con un solo capitale;</li><li>vuoi i controlli fuori campione prima di rischiare;</li><li>preferisci Python a Pine Script, o i blocchi al codice;</li><li>vuoi passare al live con lo stesso motore del backtest.</li></ul>`,
    },
  ],
  domande: [
    { domanda: 'Il backtest di TradingView è affidabile?', risposta: 'Il motore esegue gli ordini in modo sensato, ma il risultato dipende da costi, lunghezza della storia e numero di varianti provate. Un buon rapporto su un titolo solo non basta per andare dal vivo.' },
    { domanda: 'Il Deep Backtesting è gratis?', risposta: 'No, è riservato ai piani Premium e superiori.' },
    { domanda: 'Una strategia Pine Script può mandare ordini al broker?', risposta: 'Non direttamente: la documentazione dice che strategie e indicatori non possono inviare ordini ai mercati. Si usano gli avvisi, collegati a un servizio esterno.' },
    { domanda: 'Lyra legge Pine Script?', risposta: 'No. La regola va riscritta in Python o con i blocchi; puoi anche descriverla al copilota.' },
  ],
  fonti: [
    { testo: 'TradingView: piani e prezzi', url: 'https://www.tradingview.com/pricing/' },
    { testo: 'TradingView: come funziona il Deep Backtesting', url: 'https://www.tradingview.com/support/solutions/43000666265-how-deep-backtesting-works/' },
    { testo: 'Pine Script: le strategie', url: 'https://www.tradingview.com/pine-script-docs/concepts/strategies/' },
    { testo: 'Pine Script: domande sulle strategie', url: 'https://www.tradingview.com/pine-script-docs/faq/strategies/' },
  ],
  correlate: ['strategyquant', 'quantconnect', 'backtrader'],
  pubblicata: '2026-12-29', aggiornata: '2027-01-01',
};
