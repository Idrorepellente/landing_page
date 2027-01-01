import type { Guida } from './tipi';

export const survivorshipBias: Guida = {
  slug: 'survivorship-bias',
  nome: 'Survivorship bias',
  titolo: 'Survivorship bias: cos\'è e quanto falsa un backtest · Lyra Capital',
  descrizione: 'Il survivorship bias nasce quando si studia solo chi è sopravvissuto. Nei backtest vuol dire testare i titoli di oggi sul passato: un esempio con i numeri e come correggerlo.',
  h1: 'Survivorship bias: chi manca dai <em>dati</em>.',
  risposta: 'Il survivorship bias, o distorsione da sopravvivenza, è l\'errore di trarre conclusioni solo da chi è rimasto, ignorando chi è uscito. In un backtest succede quando si usano le società che oggi compongono un indice: fallite, acquisite ed escluse non ci sono, e il passato sembra migliore di com\'era.',
  sezioni: [
    {
      id: 'esempio', titolo: 'Quanto cambia un risultato?',
      html: `<p>Abbiamo simulato 500 titoli per 10 anni. Hanno tutti lo stesso rendimento atteso, quindi non c'è nessun titolo «buono» da scegliere. Chi arriva a perdere il 70% dal valore di partenza esce dall'indice, come succede nella realtà alle società che si riducono troppo.</p>
<p>Alla fine ne sono usciti 158. Chi avesse comprato tutti i 500 titoli avrebbe ottenuto circa lo <b>0,0%</b> l'anno. Chi facesse oggi il backtest sui soli rimasti leggerebbe <b>2,1%</b> l'anno. Quei due punti non li ha guadagnati nessuno.</p>
<p>La dimensione dell'errore dipende dalle ipotesi: più i titoli oscillano e più escono, più il numero è falso. La direzione invece è quasi sempre la stessa: verso l'alto.</p>`,
      prova: { file: 'survivorship.py', esito: '158\n0.0%  2.1%' },
    },
    {
      id: 'strategie-colpite', titolo: 'Quali strategie ne soffrono di più',
      html: `<ul>
<li><b>Comprare i ribassi.</b> È il caso peggiore: nel campione dei sopravvissuti ogni crollo è seguito da un recupero, perché chi non si è ripreso non c'è.</li>
<li><b>Azioni piccole e titoli «value».</b> Escono più spesso dagli indici e dal listino.</li>
<li><b>Portafogli di sole posizioni lunghe su un indice.</b> Il titolo entrato nell'indice l'anno scorso ci è entrato perché era salito, e il backtest lo compra dieci anni prima.</li>
</ul>
<p>Una strategia su valute, su un ETF o su un indice intero ne risente poco o niente.</p>
<p>Il fenomeno è documentato da decenni anche nei fondi comuni: quelli che spariscono tendono a farlo per i cattivi risultati, e una media calcolata sui superstiti sopravvaluta i gestori.</p>`,
    },
    {
      id: 'come-si-corregge', titolo: 'Come si corregge',
      html: `<p>Servono due cose insieme. Una sola non basta.</p>
<ol>
<li><b>I prezzi di tutti i titoli mai stati nell'indice</b>, compresi quelli delistati. Molte fonti gratuite, fra cui Yahoo Finance, tolgono i titoli che non scambiano più; Polygon li conserva.</li>
<li><b>La composizione dell'indice giorno per giorno</b>, cioè chi ne faceva parte in ogni data. La strategia deve poter scegliere solo fra quelli.</li>
</ol>
<p>Se questi dati non ci sono, conviene spostare la prova su strumenti che non hanno il problema, come ETF e valute, oppure dichiarare il limite accanto al risultato.</p>`,
    },
    {
      id: 'in-lyra', titolo: 'Come lo tratta Lyra',
      html: `<p>L'universo di partenza dell'app è fatto di società di oggi, quindi un backtest azionario su quell'elenco <b>ha</b> questo limite. L'universo point-in-time è in arrivo.</p>
<p>Nel frattempo puoi portare i tuoi dati. Quando la serie di un titolo finisce, perché acquisito o fallito, il motore chiude la posizione all'ultima chiusura, con i costi, e riporta il ricavato in liquidità. Una strategia può leggere la composizione storica dell'indice da una categoria di dati che carichi tu: la guida per scrivere strategie mostra come.</p>`,
    },
  ],
  domande: [
    { domanda: 'Come si dice survivorship bias in italiano?', risposta: 'Distorsione da sopravvivenza, o pregiudizio di sopravvivenza. Nella finanza quantitativa si usa quasi sempre il termine inglese.' },
    { domanda: 'Un ETF sull\'S&P 500 ha survivorship bias?', risposta: 'No. Il prezzo dell\'ETF contiene già gli ingressi e le uscite dall\'indice, avvenuti alle date giuste. Il problema nasce quando si ricostruisce l\'indice con i titoli di oggi.' },
    { domanda: 'Qual è l\'esempio più famoso?', risposta: 'Gli aerei della Seconda guerra mondiale studiati da Abraham Wald: i fori si vedevano solo sui velivoli rientrati, quindi le zone da rinforzare erano quelle senza fori. Gli aerei colpiti lì non tornavano.' },
  ],
  manuale: { testo: 'Titoli delistati e composizione dell\'indice', guida: 'Writing strategies', capitolo: 'Delisted assets and index membership' },
  fonti: [
    { testo: 'Elton, Gruber, Blake, «Survivorship Bias and Mutual Fund Performance», Review of Financial Studies, 1996', url: 'https://econpapers.repec.org/RePEc:oup:rfinst:v:9:y:1996:i:4:p:1097-1120' },
  ],
  correlate: ['look-ahead-bias', 'dividendi-prezzi-rettificati', 'overfitting-backtest'],
  pubblicata: '2026-12-28', aggiornata: '2026-12-28',
};
