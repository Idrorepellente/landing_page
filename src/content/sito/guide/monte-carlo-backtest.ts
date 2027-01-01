import type { Guida } from './tipi';

export const monteCarloBacktest: Guida = {
  slug: 'monte-carlo-backtest',
  nome: 'Monte Carlo nei backtest',
  titolo: 'Simulazione Monte Carlo di un backtest: guida pratica · Lyra Capital',
  descrizione: 'La simulazione Monte Carlo rimescola i rendimenti di un backtest per vedere quante altre storie erano possibili. Perché usare i blocchi, codice Python ed errori da evitare.',
  h1: 'Monte Carlo: la tua curva è una sola fra <em>migliaia</em>.',
  risposta: 'In un backtest la simulazione Monte Carlo ricostruisce migliaia di storie alternative rimescolando i rendimenti ottenuti. Serve a due cose: capire quanto può essere profondo il drawdown con lo stesso tipo di rendimenti, e quanto è incerto lo Sharpe che hai misurato. Non corregge gli errori del backtest di partenza.',
  sezioni: [
    {
      id: 'esempio', titolo: 'Che cosa mostra, con un esempio',
      html: `<p>Una strategia simulata su 5 anni di dati giornalieri ha fatto un <a href="/guide/drawdown">drawdown massimo</a> del <b>22%</b>, con Sharpe <b>0,49</b>. Abbiamo rimescolato i suoi rendimenti 5.000 volte, a blocchi di un mese:</p>
<table><thead><tr><th></th><th>Storia vera</th><th>5.000 prove</th></tr></thead><tbody>
<tr><td>Drawdown massimo</td><td>22%</td><td>metà delle prove oltre il 22%, una su venti oltre il 38%</td></tr>
<tr><td>Sharpe</td><td>0,49</td><td>nel 90% dei casi fra -0,31 e 1,28</td></tr></tbody></table>
<p>Due conseguenze pratiche. Se il tuo limite è un drawdown del 25%, questa strategia lo supera facilmente anche se in passato non è successo. E cinque anni non bastano per dire che lo Sharpe è positivo.</p>`,
      prova: { file: 'monte-carlo.py', esito: 'storia     drawdown 22%  Sharpe 0.49\n5000 prove drawdown 22% / 38%  Sharpe da -0.31 a 1.28' },
    },
    {
      id: 'metodi', titolo: 'I tre modi di rimescolare',
      html: `<ul>
<li><b>Cambiare l'ordine delle operazioni.</b> È il più diffuso nei programmi di trading. Il guadagno finale composto resta lo stesso, cambia solo il percorso: dice qualcosa sul drawdown e niente sullo Sharpe.</li>
<li><b>Ricampionare i singoli giorni</b> con ripetizione. Cambia anche il risultato finale, ma tratta ogni giorno come indipendente dagli altri.</li>
<li><b>Ricampionare a blocchi.</b> Si pescano pezzi di storia di alcune settimane, così le fasi agitate restano insieme come nei mercati veri. È il metodo da preferire con dati giornalieri.</li>
</ul>
<p>La lunghezza del blocco è un compromesso: troppo corto rompe i legami fra i giorni, troppo lungo produce copie della stessa storia. Un mese di borsa è un buon punto di partenza.</p>`,
    },
    {
      id: 'limiti', titolo: 'Che cosa non può dirti',
      html: `<ul>
<li><b>Non vede ciò che non è mai successo.</b> Se nel periodo non c'è un crollo, nessuna prova ne conterrà uno.</li>
<li><b>Non trova gli errori.</b> Un backtest con <a href="/guide/look-ahead-bias">look-ahead bias</a> passa il Monte Carlo a pieni voti.</li>
<li><b>Non corregge la selezione.</b> Se hai scelto la strategia fra cento, serve lo <a href="/guide/sharpe-ratio-deflazionato">Sharpe deflazionato</a>.</li>
</ul>
<p>Per questo si applica ai rendimenti fuori campione, mai a quelli su cui la strategia è stata costruita.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Lyra fa il Monte Carlo a blocchi sui rendimenti fuori campione del walk-forward e ne riporta il p-value nel pannello della robustezza: quanto spesso, rimescolando i dati, un caso fortunato avrebbe fatto altrettanto bene. Più è piccolo, meglio è.</p>
<p>Accanto c'è il track record minimo: quanto a lungo la strategia dovrebbe operare perché il risultato sia credibile. Se è più lungo del periodo testato, la storia non basta ancora.</p>`,
    },
  ],
  domande: [
    { domanda: 'Quante simulazioni servono?', risposta: 'Per la mediana ne bastano poche centinaia. Per leggere bene la coda, come il caso peggiore su venti, conviene stare fra 1.000 e 10.000.' },
    { domanda: 'Quale drawdown devo considerare per dimensionare il capitale?', risposta: 'È più prudente usare un percentile alto delle prove, per esempio il 95°, invece del massimo storico, che è una sola osservazione.' },
    { domanda: 'Monte Carlo e walk-forward sono alternativi?', risposta: 'No. Il walk-forward produce rendimenti fuori campione, il Monte Carlo misura quanto sono incerti. Si usano in quest\'ordine.' },
  ],
  manuale: { testo: 'Il p-value e il track record minimo', guida: 'User guide', capitolo: 'Robustness: the panel to read first' },
  fonti: [],
  correlate: ['sharpe-ratio-deflazionato', 'walk-forward', 'criterio-di-kelly'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
