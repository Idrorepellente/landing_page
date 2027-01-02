import { loadRaw } from '@/content/_loader';
import { trovaCapitolo } from '@/content/capitoli';
import type { Guida, Prova, Rimando, Sezione } from '@/content/sito/guide/tipi';
import type { Lingua } from '@/content/sito/lingua';
import { pulsanteScarica } from '@/content/sito/markup';
import { segno } from '@/content/sito/pezzi';
import { articoloDi, percorsoDi, type Raccolta } from '@/content/sito/raccolta';

/** Il markup di guide e confronti. Lo stile è in src/stile/articoli.css. */

/** I titoli degli articoli segnano una parola con <em>: qui i titoli sono di un colore solo. */
const senzaEnfasi = (s: string): string => s.replace(/<\/?(?:em|span)[^>]*>/g, '');

const testo = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Le parole intorno agli articoli. */
const PAROLE = {
  it: {
    formato: 'it-IT', prova: 'Rifai la prova: il codice Python', stampa: 'Stampa:', tabella: 'Tabella',
    domande: 'Domande frequenti', fonti: 'Per approfondire', capitolo: 'capitolo', manuale: ' (PDF, in inglese)',
    aggiornata: 'aggiornata il', pagina: 'In questa pagina',
    invito: 'Provalo sui tuoi dati', invitoTesto: 'Lyra è un\'app gratuita per costruire strategie, validarle fuori campione e portarle verso il live. Gira sul tuo computer.',
    protocollo: 'Il protocollo in cinque passi', indirizzoProtocollo: '/protocollo',
  },
  en: {
    formato: 'en-US', prova: 'Run the test yourself: the Python code', stampa: 'Output:', tabella: 'Table',
    domande: 'Frequently asked questions', fonti: 'Further reading', capitolo: 'chapter', manuale: ' (PDF)',
    aggiornata: 'updated', pagina: 'On this page',
    invito: 'Try it on your own data', invitoTesto: 'Lyra is a free app for building strategies, validating them out of sample and taking them live. It runs on your computer.',
    protocollo: 'The protocol in five steps', indirizzoProtocollo: '/en/protocol',
  },
} satisfies Record<Lingua, unknown>;
type Parole = (typeof PAROLE)[Lingua];
const paroleDi = (r: Raccolta): Parole => PAROLE[r.lingua ?? 'it'];

const data = (iso: string, p: Parole): string =>
  `<time datetime="${iso}">${new Intl.DateTimeFormat(p.formato, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))}</time>`;

function prova(x: Prova, p: Parole): string {
  return `<details class="prova"><summary>${p.prova}</summary>
<pre tabindex="0"><code>${testo(loadRaw('sito/guide/prove/' + x.file).trimEnd())}</code></pre>
<p>${p.stampa}</p><pre tabindex="0"><code>${testo(x.esito)}</code></pre></details>`;
}

/** Le tabelle larghe scorrono da sole sul telefono, senza allargare la pagina. Ognuna si chiama come la sua sezione. */
function tabelle(s: Sezione, p: Parole): string {
  let n = 0;
  const nome = () => testo(`${p.tabella}${++n > 1 ? ' ' + n : ''}: ${s.titolo}`).replace(/"/g, '&quot;');
  return s.html.replace(/<table>[\s\S]*?<\/table>/g, (t) => `<div class="tabella" tabindex="0" role="region" aria-label="${nome()}">${t}</div>`);
}

const sezione = (s: Sezione, p: Parole): string =>
  `<section id="${s.id}"><h2>${testo(s.titolo)}</h2>${tabelle(s, p)}${s.prova ? prova(s.prova, p) : ''}</section>`;

const domande = (g: Guida, p: Parole): string =>
  `<section id="domande"><h2>${p.domande}</h2>${g.domande.map((d) => `<h3>${testo(d.domanda)}</h3><p>${testo(d.risposta)}</p>`).join('')}</section>`;

function manuale(r: Rimando, p: Parole): string {
  const { url, numero } = trovaCapitolo(r.guida, r.capitolo);
  return `<li><a href="${url}">${testo(`${r.testo}: ${r.guida}, ${p.capitolo} ${numero}`)}</a>${p.manuale}</li>`;
}

function riferimenti(g: Guida, p: Parole): string {
  const voci = [
    ...(g.manuale ? [manuale(g.manuale, p)] : []),
    ...g.fonti.map((f) => `<li><a href="${f.url}" rel="noopener" target="_blank">${testo(f.testo)}</a></li>`),
  ];
  return voci.length ? `<section id="fonti"><h2>${p.fonti}</h2><ul>${voci.join('')}</ul></section>` : '';
}

const elenco = (r: Raccolta, articoli: Guida[]): string =>
  `<ul class="raccolta">${articoli.map((g) => `<li><a href="${percorsoDi(r, g)}"><h3>${testo(g.nome)}</h3><p>${testo(g.descrizione)}</p></a></li>`).join('')}</ul>`;

/** In fondo a ogni pagina: che cos'è Lyra, per chi arriva da una ricerca. */
const invito = (r: Raccolta, p: Parole): string => `<section class="sez">
  <div class="giro due">
    <header><h2>${p.invito}</h2></header>
    <div><p class="guida">${p.invitoTesto}</p>
      <div class="azioni sotto">${pulsanteScarica(r.lingua ?? 'it')}<a class="avanti" href="${p.indirizzoProtocollo}">${p.protocollo} ${segno('freccia')}</a></div>
    </div>
  </div>
</section>`;

const indietro = (dove: string, scritta: string): string => `<a class="indietro" href="${dove}">${segno('indietro')}${scritta}</a>`;

export function markupArticolo(r: Raccolta, g: Guida): string {
  const p = paroleDi(r);
  const indice = [...g.sezioni.map((s) => [s.id, s.titolo]), ['domande', p.domande]]
    .map(([id, t]) => `<li><a href="#${id}">${testo(t)}</a></li>`).join('');
  return `<section class="testa articolo-testa"><div class="giro">
  ${indietro(r.percorso, r.torna)}
  <h1>${senzaEnfasi(g.h1)}</h1>
  <p class="guida">${testo(g.risposta)}</p>
  <p class="articolo-data">Lyra Capital, ${p.aggiornata} ${data(g.aggiornata, p)}</p>
</div></section>
<div class="giro articolo">
  <nav class="articolo-indice" aria-labelledby="indice"><h2 id="indice">${p.pagina}</h2><ol>${indice}</ol></nav>
  <article class="testo">${g.sezioni.map((s) => sezione(s, p)).join('')}${domande(g, p)}${riferimenti(g, p)}</article>
</div>
<section class="seguito"><div class="giro">
  <div class="sopra"><h2>${r.dopo}</h2></div>
  ${elenco(r, g.correlate.map((s) => articoloDi(r, s)!))}
</div></section>
${invito(r, p)}`;
}

export function markupIndice(r: Raccolta): string {
  const temi = r.temi.map((t) => `<section class="sez"><div class="giro"><div class="sopra"><h2>${testo(t.titolo)}</h2></div>${elenco(r, t.articoli)}</div></section>`).join('');
  return `<section class="testa"><div class="giro"><h1>${senzaEnfasi(r.h1)}</h1><p class="guida">${testo(r.sottotitolo)}</p></div></section>
${temi}${invito(r, paroleDi(r))}`;
}
