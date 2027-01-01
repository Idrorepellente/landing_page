import type { Guida } from './tipi';

export const sharpeDeflazionato: Guida = {
  slug: 'sharpe-ratio-deflazionato',
  nome: 'Sharpe ratio deflazionato',
  titolo: 'Sharpe ratio (indice di Sharpe): formula, esempio e versione deflazionata · Lyra Capital',
  descrizione: 'Lo Sharpe ratio misura il rendimento per unità di rischio. Lo Sharpe deflazionato lo corregge per il numero di prove fatte: formula, codice Python ed esempio con i numeri.',
  h1: 'Sharpe ratio: quanto ne resta dopo aver contato le <em>prove</em>.',
  risposta: 'Lo Sharpe ratio è il rendimento sopra la liquidità diviso per la sua volatilità. Lo Sharpe ratio deflazionato (Deflated Sharpe Ratio, DSR) è la probabilità che quello Sharpe sia superiore a ciò che la fortuna avrebbe dato al migliore di tanti tentativi. Sopra il 95% il risultato è difficile da attribuire al caso.',
  sezioni: [
    {
      id: 'sharpe', titolo: 'Come si calcola lo Sharpe ratio',
      html: `<p class="formula">Sharpe = (rendimento medio − tasso privo di rischio) / deviazione standard dei rendimenti</p>
<p>Con rendimenti giornalieri si moltiplica per la radice di 252, i giorni di borsa in un anno. Uno Sharpe annuo di 1 vuol dire che in un anno la strategia rende in media quanto oscilla.</p>
<p>Il numero da solo ha tre difetti. È una stima, quindi incerta se la storia è corta. Ignora la forma dei rendimenti: chi incassa poco ogni giorno e ogni tanto perde moltissimo può avere uno Sharpe alto fino al giorno sbagliato. E non dice quante altre strategie sono state scartate prima di mostrare questa.</p>`,
    },
    {
      id: 'deflazionare', titolo: 'Che cosa vuol dire deflazionarlo',
      html: `<p>Il metodo è di David Bailey e Marcos López de Prado (2014) e si fa in due passi.</p>
<p>Prima si calcola lo Sharpe che il migliore di N tentativi senza valore raggiungerebbe in media. Dipende da N e da quanto gli Sharpe dei tentativi sono dispersi fra loro (σ):</p>
<p class="formula">SR₀ = σ · [(1 − γ) · Φ⁻¹(1 − 1/N) + γ · Φ⁻¹(1 − 1/(N·e))]</p>
<p>dove γ è la costante di Eulero-Mascheroni, 0,5772. Poi si calcola la probabilità che lo Sharpe vero superi quella soglia, tenendo conto di T osservazioni, dell'asimmetria g₃ e della curtosi g₄ dei rendimenti:</p>
<p class="formula">DSR = Φ[ (SR − SR₀) · √(T − 1) / √(1 − g₃·SR + (g₄ − 1)/4 · SR²) ]</p>
<p>Qui SR e SR₀ vanno espressi per singola osservazione, non annualizzati: è l'errore più comune quando si scrive la formula.</p>`,
    },
    {
      id: 'esempio', titolo: 'Un esempio: lo stesso Sharpe, quattro storie diverse',
      html: `<p>Una strategia ha Sharpe <b>1,2</b> su 5 anni di dati giornalieri, con asimmetria -0,5 e curtosi 6. I tentativi hanno Sharpe dispersi con deviazione standard 0,5. Cambia solo quante varianti sono state provate:</p>
<table><thead><tr><th>Varianti provate</th><th>Soglia del caso</th><th>Sharpe deflazionato</th></tr></thead><tbody>
<tr><td>1</td><td>0</td><td>oltre 99%</td></tr>
<tr><td>10</td><td>0,79</td><td>82%</td></tr>
<tr><td>100</td><td>1,27</td><td>44%</td></tr>
<tr><td>1.000</td><td>1,63</td><td>17%</td></tr></tbody></table>
<p>Con una sola prova il risultato è solido. Dopo cento varianti la stessa curva è meno credibile di un testa o croce.</p>`,
      prova: { file: 'sharpe-deflazionato.py', esito: '    1  soglia 0.00  DSR 100%\n   10  soglia 0.79  DSR 82%\n  100  soglia 1.27  DSR 44%\n 1000  soglia 1.63  DSR 17%' },
    },
    {
      id: 'contare', titolo: 'Come contare le prove',
      html: `<p>Contano tutte le varianti di cui hai guardato il risultato: parametri, filtri, titoli esclusi, periodi cambiati. Varianti quasi identiche valgono però meno di altrettante prove indipendenti. Dieci medie mobili fra 45 e 55 giorni sono, in pratica, poco più di una.</p>
<p>Se non hai tenuto il conto, prova con un numero prudente e guarda dove il DSR scende sotto il 95%. Se bastano dieci tentativi, il risultato è fragile.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Ogni risultato mostra il PSR, cioè la probabilità che lo Sharpe vero sia sopra zero: sotto il 95% la strategia non ha ancora dimostrato niente. Quando chiedi all'agente di raggiungere un obiettivo, i tentativi li conta Lyra e alla fine riporta lo Sharpe deflazionato della versione migliore, misurata una volta sola sui dati tenuti nascosti.</p>`,
    },
  ],
  domande: [
    { domanda: 'Qual è un buon Sharpe ratio?', risposta: 'Dipende dalla durata della storia e dal numero di prove. Come ordine di grandezza, un indice azionario ampio nel lungo periodo sta sotto 1. Un backtest giornaliero sopra 2 merita prima di tutto una ricerca degli errori.' },
    { domanda: 'Che differenza c\'è fra PSR e DSR?', risposta: 'Il PSR confronta lo Sharpe con una soglia fissa, di solito zero. Il DSR usa la stessa formula, ma la soglia è lo Sharpe che il migliore di N tentativi avrebbe raggiunto per caso.' },
    { domanda: 'Lo Sharpe ratio può essere negativo?', risposta: 'Sì, quando la strategia rende meno del tasso privo di rischio. In quel caso confrontare due valori negativi è fuorviante: a parità di perdita, più volatilità dà uno Sharpe che sembra migliore.' },
  ],
  manuale: { testo: 'I numeri della pagina di un risultato', guida: 'User guide', capitolo: 'The page of a result' },
  fonti: [
    { testo: 'Bailey, López de Prado, «The Deflated Sharpe Ratio», Journal of Portfolio Management, 2014', url: 'https://papers.ssrn.com/abstract=2460551' },
    { testo: 'Deflated Sharpe ratio, Wikipedia', url: 'https://en.wikipedia.org/wiki/Deflated_Sharpe_ratio' },
  ],
  correlate: ['overfitting-backtest', 'monte-carlo-backtest', 'walk-forward'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
