import type { Guida } from './tipi';

export const blackLitterman: Guida = {
  slug: 'black-litterman',
  nome: 'Black-Litterman',
  titolo: 'Modello Black-Litterman spiegato con un esempio in Python · Lyra Capital',
  descrizione: 'Il modello Black-Litterman parte dai pesi di mercato e li sposta secondo le tue opinioni, in proporzione a quanto ne sei sicuro. Formula, esempio a tre asset e codice Python.',
  h1: 'Black-Litterman: opinioni, ma con <em>misura</em>.',
  risposta: 'Il modello Black-Litterman costruisce un portafoglio in due passi. Ricava dai pesi di mercato i rendimenti attesi che li giustificano, poi li corregge con le tue opinioni (le «viste»), ciascuna pesata per la sua incertezza. Serve a evitare i portafogli estremi che la media-varianza classica produce con piccole variazioni dei rendimenti.',
  sezioni: [
    {
      id: 'problema', titolo: 'Quale problema risolve?',
      html: `<p>L'ottimizzazione di Markowitz chiede un rendimento atteso per ogni asset. Quelle stime sono incerte, e il calcolo le prende come certezze: basta spostarne una di poco per ribaltare il portafoglio.</p>
<p>Fischer Black e Robert Litterman, in Goldman Sachs, partirono dall'altro capo. Se non hai opinioni, il punto di partenza sensato è il portafoglio che il mercato già detiene. Ti allontani da lì solo dove hai una ragione, e solo di quanto ne sei sicuro.</p>`,
    },
    {
      id: 'formula', titolo: 'La formula, un pezzo alla volta',
      html: `<p><b>1. I rendimenti impliciti.</b> Con pesi di mercato w, covarianza Σ e avversione al rischio δ:</p>
<p class="formula">π = δ · Σ · w</p>
<p><b>2. Le viste.</b> Una matrice P dice quali asset riguarda ogni vista, Q quanto vale, Ω quanto è incerta.</p>
<p><b>3. I rendimenti corretti.</b></p>
<p class="formula">μ = π + τΣPᵀ (PτΣPᵀ + Ω)⁻¹ (Q − Pπ)</p>
<p>τ è un numero piccolo, spesso fra 0,01 e 0,05, che dice quanto è incerto il punto di partenza. Se Ω è molto grande la vista non conta e si resta a π; se tende a zero, la vista viene presa alla lettera.</p>`,
    },
    {
      id: 'esempio', titolo: 'Un esempio a tre asset',
      html: `<p>Il mercato ha il 45% in azioni USA, il 15% in azioni europee e il 40% in obbligazioni. Hai una sola opinione: l'Europa renderà il 2% più degli Stati Uniti.</p>
<table><thead><tr><th></th><th>USA</th><th>Europa</th><th>Obbligazioni</th></tr></thead><tbody>
<tr><td>Mercato</td><td>45%</td><td>15%</td><td>40%</td></tr>
<tr><td>Black-Litterman</td><td>13%</td><td>47%</td><td>40%</td></tr>
<tr><td>Media-varianza con la vista presa come certezza</td><td>-14%</td><td>81%</td><td>36%</td></tr></tbody></table>
<p>La stessa opinione porta a due portafogli molto diversi. Black-Litterman sposta peso dagli USA all'Europa e lascia ferme le obbligazioni, di cui la vista non parlava. La media-varianza va allo scoperto sugli USA per un'opinione del 2%.</p>
<p>Lo spostamento resta comunque ampio, perché con una correlazione di 0,8 le due azioni sono quasi intercambiabili. Con una vista più incerta sarebbe minore.</p>`,
      prova: { file: 'black-litterman.py', esito: 'Black-Litterman [0.13 0.47 0.4 ]\nMedia-varianza  [-0.14  0.81  0.36]' },
    },
    {
      id: 'limiti', titolo: 'I limiti',
      html: `<ul>
<li><b>Le viste sono tue.</b> Il modello le dosa, non le rende giuste.</li>
<li><b>τ e Ω sono difficili da scegliere</b> e cambiano il risultato. Una scelta comune è legare Ω a τΣ, come nell'esempio, così conta solo il rapporto fra le due incertezze.</li>
<li><b>La covarianza è stimata</b>, e nelle crisi le correlazioni salgono insieme.</li>
<li><b>Serve un portafoglio di partenza sensato.</b> Fra strategie di trading un «peso di mercato» non esiste: si parte di solito da pesi uguali o basati sul rischio.</li>
</ul>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>Black-Litterman è fra le 14 pesature con cui un progetto divide il capitale fra le strategie. Come tutte le altre, si ricalcola a date fisse usando solo i giorni precedenti. Stimato una volta sull'intero periodo sembrava migliore di circa 0,13 di Sharpe: era il futuro che si infiltrava nei pesi.</p>
<p>Il consiglio del manuale vale anche qui: parti da pesi uguali. Se un metodo complicato non li batte, pesi uguali è la risposta, perché ha un parametro in meno da sbagliare.</p>`,
    },
  ],
  domande: [
    { domanda: 'Che differenza c\'è fra Black-Litterman e Markowitz?', risposta: 'Markowitz ottimizza partendo da rendimenti attesi che devi fornire tu. Black-Litterman ti dà quei rendimenti, combinando quelli impliciti nel mercato con le tue opinioni. L\'ottimizzazione finale può essere la stessa.' },
    { domanda: 'Che cosa succede se non ho opinioni?', risposta: 'I rendimenti restano quelli impliciti e il portafoglio ottimo coincide con quello di mercato.' },
    { domanda: 'Quanto deve valere tau?', risposta: 'Non c\'è un valore unico. Nella pratica si usano spesso numeri fra 0,01 e 0,05. Se Ω è proporzionale a τΣ, tau si semplifica e non influisce sui rendimenti corretti.' },
  ],
  manuale: { testo: 'Le pesature di un progetto', guida: 'User guide', capitolo: 'Step 2 — Weighting' },
  fonti: [
    { testo: 'Black-Litterman Allocation, documentazione di PyPortfolioOpt', url: 'https://pyportfolioopt.readthedocs.io/en/stable/BlackLitterman.html' },
  ],
  correlate: ['criterio-di-kelly', 'overfitting-backtest', 'look-ahead-bias'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
