import { loadRaw } from '@/content/_loader';
import { trovaCapitolo } from '@/content/capitoli';
import type { Guida, Prova, Rimando, Sezione } from '@/content/sito/guide/tipi';
import type { Lingua } from '@/content/sito/lingua';
import { articoloDi, percorsoDi, type Raccolta } from '@/content/sito/raccolta';

/** Il markup di guide e confronti, con le classi della landing (wk-head, righe, faq) e quelle di guide.css. */

const testo = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Le parole intorno agli articoli. */
const PAROLE = {
  it: {
    formato: 'it-IT', prova: 'Rifai la prova: il codice Python', stampa: 'Stampa:', tabella: 'Tabella',
    domande: 'Domande frequenti', fonti: 'Per approfondire', capitolo: 'capitolo', manuale: ' (PDF, in inglese)',
    aggiornata: 'aggiornata il', pagina: 'In questa pagina', home: 'Torna alla home',
    invito: `<div class="jn-door"><p class="jn-ask">Provalo sui tuoi <em>dati</em>.</p>
<p>Lyra è un'app gratuita per costruire strategie, validarle fuori campione e portarle verso il live. Gira sul tuo computer.</p>
<div class="wk-azioni"><a class="btn" href="#beta" data-beta-open>Prova la demo</a><a class="btn-link" href="/protocollo">Il protocollo in cinque passi</a></div></div>`,
  },
  en: {
    formato: 'en-US', prova: 'Run the test yourself: the Python code', stampa: 'Output:', tabella: 'Table',
    domande: 'Frequently asked questions', fonti: 'Further reading', capitolo: 'chapter', manuale: ' (PDF)',
    aggiornata: 'updated', pagina: 'On this page', home: 'Back to home',
    invito: `<div class="jn-door"><p class="jn-ask">Try it on your own <em>data</em>.</p>
<p>Lyra is a free app for building strategies, validating them out of sample and taking them live. It runs on your computer.</p>
<div class="wk-azioni"><a class="btn" href="#beta" data-beta-open>Try the demo</a><a class="btn-link" href="/en/protocol">The protocol in five steps</a></div></div>`,
  },
} satisfies Record<Lingua, unknown>;
type Parole = (typeof PAROLE)[Lingua];
const paroleDi = (r: Raccolta): Parole => PAROLE[r.lingua ?? 'it'];

const data = (iso: string, p: Parole): string =>
  `<time datetime="${iso}">${new Intl.DateTimeFormat(p.formato, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))}</time>`;

const FRECCIA = '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>';

function vista(titolo: string, corpo: string): string {
  const t = testo(titolo).replace(/"/g, '&quot;');
  return `<section class="pagina" data-route="guide" data-title-it="${t}" data-title-en="${t}">${corpo}</section>`;
}

function prova(x: Prova, p: Parole): string {
  return `<details class="g-prova"><summary>${p.prova}</summary>
<pre tabindex="0"><code>${testo(loadRaw('sito/guide/prove/' + x.file).trimEnd())}</code></pre>
<p>${p.stampa}</p><pre tabindex="0"><code>${testo(x.esito)}</code></pre></details>`;
}

/* Le tabelle larghe scorrono da sole sul telefono, senza allargare la pagina. */
const tabelle = (html: string, p: Parole): string =>
  html.replace(/<table>[\s\S]*?<\/table>/g, `<div class="g-tab" tabindex="0" role="region" aria-label="${p.tabella}">$&</div>`);

const sezione = (s: Sezione, p: Parole): string =>
  `<section id="${s.id}"><h2>${testo(s.titolo)}</h2>${tabelle(s.html, p)}${s.prova ? prova(s.prova, p) : ''}</section>`;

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

const riga = (r: Raccolta, g: Guida): string =>
  `<li><a class="k" href="${percorsoDi(r, g)}">${testo(g.nome)}</a><span class="v">${testo(g.descrizione)}</span></li>`;

export function markupArticolo(r: Raccolta, g: Guida): string {
  const p = paroleDi(r);
  const indice = [...g.sezioni.map((s) => [s.id, s.titolo]), ['domande', p.domande]]
    .map(([id, t]) => `<li><a href="#${id}">${testo(t)}</a></li>`).join('');
  return vista(g.titolo, `
<section class="wk-head giro g-testa">
  <a class="wk-back" href="${r.percorso}">${FRECCIA}<span>${r.torna}</span></a>
  <p class="wk-eye">${r.etichetta}</p>
  <h1 class="wk-t">${g.h1}</h1>
  <p class="g-risposta">${testo(g.risposta)}</p>
  <p class="g-data">Lyra Capital · ${p.aggiornata} ${data(g.aggiornata, p)}</p>
</section>
<div class="giro g-corpo">
  <nav class="g-indice" aria-label="${p.pagina}"><p>${p.pagina}</p><ol>${indice}</ol></nav>
  <article class="g-testo">${g.sezioni.map((s) => sezione(s, p)).join('')}${domande(g, p)}${riferimenti(g, p)}</article>
</div>
<section class="giro g-dopo"><h2 class="titolo">${r.dopo}</h2>
  <ul class="righe g-elenco">${g.correlate.map((s) => riga(r, articoloDi(r, s)!)).join('')}</ul>${p.invito}
</section>`);
}

export function markupIndice(r: Raccolta): string {
  const p = paroleDi(r);
  return vista(r.titolo, `
<section class="wk-head giro g-testa">
  <a class="wk-back" href="${r.lingua === 'en' ? '/en' : '/'}">${FRECCIA}<span>${p.home}</span></a>
  <p class="wk-eye">${r.nome}</p>
  <h1 class="wk-t">${r.h1}</h1>
  <p class="wk-lede">${testo(r.sottotitolo)}</p>
</section>
<section class="giro g-dopo">${r.temi.map((t) => `<h2 class="titolo">${testo(t.titolo)}</h2><ul class="righe g-elenco">${t.articoli.map((g) => riga(r, g)).join('')}</ul>`).join('')}${p.invito}</section>`);
}
