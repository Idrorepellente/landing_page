import type { Guida } from '../guide/tipi';

export const strategyquant: Guida = {
  slug: 'strategyquant',
  nome: 'Lyra e StrategyQuant',
  titolo: 'StrategyQuant X: prezzi, licenze e confronto con Lyra · Lyra Capital',
  descrizione: 'StrategyQuant X genera strategie e le esporta per MetaTrader e TradeStation, da 1.290 $. Lyra è gratuita e parte dalla tua idea. Prezzi, test di robustezza e differenze.',
  h1: 'Lyra o <em>StrategyQuant</em>?',
  risposta: 'StrategyQuant X è fatto per generare migliaia di strategie senza scrivere codice, filtrarle ed esportarle come expert advisor. Lyra è fatta per partire da un\'idea tua, validarla fuori campione e combinarla in un portafoglio, con codice Python in chiaro. StrategyQuant parte da 1.290 $, Lyra è gratuita.',
  sezioni: [
    {
      id: 'tabella', titolo: 'Le differenze in una tabella',
      html: `<table><thead><tr><th>Che cosa</th><th>Lyra</th><th>StrategyQuant X</th></tr></thead><tbody>
<tr><td>Prezzo</td><td>0 €, app completa</td><td>1.290 $, 1.490 $ o 2.900 $, licenza a vita</td></tr>
<tr><td>Aggiornamenti</td><td>Inclusi</td><td>Un anno, poi 300 $ l'anno; a vita con Ultimate</td></tr>
<tr><td>Prova</td><td>Non serve: il piano gratuito non scade</td><td>14 giorni, con tutte le funzioni</td></tr>
<tr><td>Sistemi</td><td>Windows e Linux</td><td>Windows, Mac e Linux</td></tr>
<tr><td>Come nasce una strategia</td><td>Python, blocchi, copilota locale, evoluzione genetica</td><td>Generazione automatica e genetica, editor senza codice</td></tr>
<tr><td>Che cosa ottieni</td><td>Un file Python che gira nell'app</td><td>Codice per MetaTrader 4 e 5, TradeStation, MultiCharts</td></tr>
<tr><td>Walk-forward</td><td>Integrato, a parametri fissi</td><td>Con riottimizzazione, e matrice di walk-forward</td></tr>
<tr><td>Ordini reali</td><td>Dall'app a MetaTrader 5, su Windows</td><td>Dalla piattaforma in cui esporti il codice</td></tr>
</tbody></table>
<p>Verificato il 29 dicembre 2026 sulle pagine elencate in fondo.</p>`,
    },
    {
      id: 'prezzi', titolo: 'Quanto costa StrategyQuant X?',
      html: `<ul>
<li><b>Starter, 1.290 $.</b> Generatore, retest ed editor. Mancano i test di robustezza avanzati e l'ottimizzatore.</li>
<li><b>Professional, 1.490 $.</b> Aggiunge test avanzati, ottimizzatore e progetti personalizzati.</li>
<li><b>Ultimate, 2.900 $.</b> Tutto, con aggiornamenti e dati azionari e futures a vita.</li>
</ul>
<p>Si può pagare in dodici rate. La licenza vale per un computer. Sono i prezzi del 29 dicembre 2026; accanto a Professional e Ultimate il sito mostra, barrati, 1.790 $ e 4.900 $.</p>`,
    },
    {
      id: 'generare', titolo: 'Generare strategie o partire da un\'idea',
      html: `<p>Un generatore prova moltissime combinazioni e tiene le migliori. È veloce, ma più tentativi fai, più è facile che la migliore sia solo fortunata: è il problema dell'<a href="/guide/overfitting-backtest">overfitting</a>. StrategyQuant lo affronta con una serie di controlli: dati più precisi, altri mercati, Monte Carlo su operazioni e parametri, walk-forward.</p>
<p>Anche Lyra ha un'evoluzione genetica, che misura il risultato su dati mai visti, ma il lavoro normale parte da una regola che sai spiegare. Quando è l'agente a cercare la strategia, Lyra conta i tentativi e usa lo <a href="/guide/sharpe-ratio-deflazionato">Sharpe deflazionato</a>, che alza l'asticella con il numero di prove.</p>`,
    },
    {
      id: 'validazione', titolo: 'I test di robustezza',
      html: `<p>Qui i due strumenti sono vicini, con due scelte diverse sul <a href="/guide/walk-forward">walk-forward</a>.</p>
<ul>
<li><b>StrategyQuant</b> riottimizza i parametri a ogni finestra. La sua matrice ripete la prova con finestre diverse, per vedere se il risultato dipende da come le hai tagliate.</li>
<li><b>Lyra</b> tiene i parametri fissi e misura solo i tratti fuori campione. Poi riassume tutto in un verdetto da 0 a 100.</li>
</ul>
<p>Se riottimizzi spesso e vuoi scegliere ogni quanto farlo, la matrice di StrategyQuant è più adatta.</p>`,
    },
    {
      id: 'scelta', titolo: 'Quando conviene l\'uno o l\'altro',
      html: `<h3>StrategyQuant, se</h3>
<ul><li>vuoi generare tante strategie per forex, CFD o futures senza programmare;</li><li>ti serve il codice pronto per MetaTrader 4, TradeStation o MultiCharts;</li><li>lavori su Mac.</li></ul>
<h3>Lyra, se</h3>
<ul><li>vuoi iniziare senza comprare una licenza;</li><li>programmi in Python, o vuoi poter leggere e cambiare le regole;</li><li>ragioni da portafoglio: 14 pesature, da HRP a Black-Litterman, e overlay di rischio;</li><li>vuoi che backtest e live usino lo stesso motore, senza passare da un'altra piattaforma.</li></ul>`,
    },
  ],
  domande: [
    { domanda: 'StrategyQuant è un abbonamento?', risposta: 'No, la licenza è a vita anche quando la paghi in dodici rate. Con Starter e Professional gli aggiornamenti e l\'assistenza dopo il primo anno costano 300 $ l\'anno.' },
    { domanda: 'C\'è un\'alternativa gratuita a StrategyQuant?', risposta: 'Lyra è gratuita e ha blocchi, evoluzione genetica, walk-forward e Monte Carlo. Non esporta expert advisor: le strategie girano nell\'app, che manda gli ordini a MetaTrader 5.' },
    { domanda: 'Lyra esporta in MQL5 o EasyLanguage?', risposta: 'No. Una strategia di Lyra è un file Python e gli ordini partono dal runner dell\'app.' },
  ],
  fonti: [
    { testo: 'StrategyQuant: prezzi e licenze', url: 'https://strategyquant.com/pricing/' },
    { testo: 'StrategyQuant: prova e sistemi supportati', url: 'https://strategyquant.com/faq/' },
    { testo: 'StrategyQuant: motori ed esportazione', url: 'https://strategyquant.com/doc/strategyquant/backtesting-engines-metatrader-4metatrader-5-tradestation-%C2%B7-ninjatrader/' },
    { testo: 'StrategyQuant: controlli di robustezza', url: 'https://strategyquant.com/doc/strategyquant/cross-checks-automated-strategy-robustness-tests/' },
    { testo: 'StrategyQuant: matrice di walk-forward', url: 'https://strategyquant.com/doc-new/walk-forward-matrix/' },
  ],
  correlate: ['tradingview', 'quantconnect', 'backtrader'],
  pubblicata: '2026-12-29', aggiornata: '2027-01-01',
};
