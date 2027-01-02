/**
 * content/documenti.ts — la pagina Documentazione (#docs), dall'elenco dei file.
 *
 * I file stanno in public/docs e l'elenco in src/content/documenti.json: li
 * scrive il repository della documentazione con `make sito APP=… SITO=…`
 * (strumenti/documenti-sito.py). Sono la User guide, le quattro guide degli
 * artefatti in PDF e gli originali dei Markdown che l'agente legge, con la
 * cartella in cui stanno. Qui, a build-time, l'elenco diventa il markup dei
 * quattro segnaposto della pagina (content/sito/viste/docs.html):
 *
 *     <!--@DOC-MANUALE-->     i bottoni della User guide
 *     <!--@DOC-GUIDE-->       le schede delle guide degli artefatti
 *     <!--@DOC-AGENTE-->      una riga per Markdown dell'agente
 *     <!--@DOC-PACCHETTO-->   lo zip con tutti i Markdown
 *
 * Un file dell'elenco che non c'è in public/ ferma la build, come un
 * segnaposto che manca nella pagina: meglio una build ferma che un bottone
 * che porta a una pagina che non esiste.
 */
import fs from 'fs';
import path from 'path';
import { traduciFrase } from './sito/en/traduci';
import type { Lingua } from './sito/lingua';
import { segno } from './sito/pezzi';

interface FileElenco { file: string; byte: number }
interface Manuale extends FileElenco {
  titolo: string; pagine: number | null;
  /** «4.1.4 Running on the live bars» → la pagina del PDF in cui comincia (vedi capitoli.ts). */
  capitoli: Record<string, number>;
}
interface Guida extends Manuale { etichetta: string; descrizione: string; fonti: string[] }
interface GuidaAgente extends FileElenco { chiave: string; percorso: string; uso: string; righe: number }
export interface Elenco {
  guidaUtente: Manuale; guide: Guida[]; agente: GuidaAgente[]; pacchettoAgente: FileElenco;
}

class ErroreDocumenti extends Error {
  constructor(msg: string) {
    super('Pagina Documentazione (src/content/documenti.json, src/content/sito/viste/docs.html): ' + msg
          + '. Rigenera i file con `make sito APP=… SITO=…` nel repository della documentazione.');
  }
}

const SEGNAPOSTO = {
  manuale: '<!--@DOC-MANUALE-->', guide: '<!--@DOC-GUIDE-->',
  agente: '<!--@DOC-AGENTE-->', pacchetto: '<!--@DOC-PACCHETTO-->',
} as const;

/** L'elenco scritto dal repository della documentazione. */
export function leggiElenco(radice = process.cwd()): Elenco {
  const file = path.join(radice, 'src', 'content', 'documenti.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8')) as Elenco;
  } catch (e) {
    throw new ErroreDocumenti(`non si legge (${(e as Error).message})`);
  }
}

/** Le parole intorno ai file. I titoli e le descrizioni inglesi stanno con gli altri testi, in sito/en/testi/docs.json. */
const PAROLE = {
  it: {
    pdf: 'PDF in inglese', pagine: 'pagine', righe: 'righe', scarica: 'Scarica',
    scaricaManuale: 'Scarica la User guide', apri: 'Aprila nel browser', tutti: (n: number) => `Scarica tutti e ${n} (zip)`,
    testo: (s: string) => s,
  },
  en: {
    pdf: 'PDF', pagine: 'pages', righe: 'lines', scarica: 'Download',
    scaricaManuale: 'Download the User guide', apri: 'Open it in the browser', tutti: (n: number) => `Download all ${n} (zip)`,
    testo: (s: string) => traduciFrase(s, 'docs'),
  },
} satisfies Record<Lingua, unknown>;

/** Interi: 3065 -> «3.065» in italiano, «3,065» in inglese. */
export function intero(n: number, lingua: Lingua = 'it'): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, lingua === 'en' ? ',' : '.');
}

/** Il peso di un file: 931207 -> «0,9 MB» o «0.9 MB», 82964 -> «81 kB». */
export function peso(byte: number, lingua: Lingua = 'it'): string {
  if (byte >= 1e6) return (byte / 1048576).toFixed(1).replace('.', lingua === 'en' ? '.' : ',') + ' MB';
  return intero(Math.max(1, Math.round(byte / 1024)), lingua) + ' kB';
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Un percorso che può andare a capo dopo «/» e «_», e solo lì se basta. */
function percorso(s: string): string {
  return esc(s).replace(/([/_])/g, '$1<wbr>');
}

function maiuscola(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function controlla(e: Elenco, esiste: (file: string) => boolean): void {
  const tutti: FileElenco[] = [e.guidaUtente, ...e.guide, ...e.agente, e.pacchettoAgente];
  if (!e.guide?.length || !e.agente?.length) throw new ErroreDocumenti('elenco senza guide o senza Markdown');
  for (const f of tutti) {
    if (!f || typeof f.file !== 'string' || !f.file.startsWith('/docs/')) {
      throw new ErroreDocumenti(`un file fuori da /docs/: ${JSON.stringify(f?.file)}`);
    }
    if (!(f.byte > 0)) throw new ErroreDocumenti(`${f.file} senza dimensione`);
    if (!esiste(f.file)) throw new ErroreDocumenti(`${f.file} non c'è in public/`);
  }
}

/** «PDF in inglese, 82 pagine, 0,9 MB»: le pagine solo se l'elenco le sa. */
function datiPdf(f: Manuale | Guida, lingua: Lingua): string {
  const p = PAROLE[lingua];
  return [p.pdf, f.pagine ? `${intero(f.pagine, lingua)} ${p.pagine}` : '', peso(f.byte, lingua)]
    .filter(Boolean).join(', ');
}

const scarica = (file: string, nome: string, p: { scarica: string }): string =>
  `<a class="avanti" href="${esc(file)}" download${nome && `="${esc(nome)}"`}>${p.scarica} ${segno('scarica')}</a>`;

function manuale(m: Manuale, lingua: Lingua): string {
  const p = PAROLE[lingua];
  return `<div class="manuale">
      <div class="azioni">
        <a class="b b-pieno" href="${esc(m.file)}" download>${p.scaricaManuale}</a>
        <a class="b b-vuoto" href="${esc(m.file)}" target="_blank" rel="noopener">${p.apri}</a>
      </div>
      <p class="file-dati">${datiPdf(m, lingua)}</p>
    </div>`;
}

function guide(gg: Guida[], lingua: Lingua): string {
  const p = PAROLE[lingua];
  const righe = gg.map((g) => `<li>
        <h3><a href="${esc(g.file)}" target="_blank" rel="noopener">${esc(g.titolo)}</a></h3>
        <p>${esc(p.testo(g.descrizione))}</p>
        <span class="file-dati">${datiPdf(g, lingua)}</span>
        ${scarica(g.file, '', p)}
      </li>`);
  return `<ul class="file">\n      ${righe.join('\n      ')}\n    </ul>`;
}

function agente(aa: GuidaAgente[], lingua: Lingua): string {
  const p = PAROLE[lingua];
  const righe = aa.map((a) => {
    const nome = a.percorso.slice(a.percorso.lastIndexOf('/') + 1);
    return `<li>
        <h3><code>${percorso(a.percorso)}</code></h3>
        <p>${esc(maiuscola(p.testo(a.uso)))}.</p>
        <span class="file-dati">${intero(a.righe, lingua)} ${p.righe}, ${peso(a.byte, lingua)}</span>
        ${scarica(a.file, nome, p)}
      </li>`;
  });
  return `<ul class="file">\n      ${righe.join('\n      ')}\n    </ul>`;
}

function pacchetto(f: FileElenco, quanti: number, lingua: Lingua): string {
  const p = PAROLE[lingua];
  return `<div class="azioni"><a class="b b-vuoto" href="${esc(f.file)}" download>${p.tutti(quanti)}, ${peso(f.byte, lingua)}</a></div>`;
}

/** La pagina Documentazione, con i file dell'elenco. */
export function riempiDocumenti(
  html: string,
  lingua: Lingua = 'it',
  elenco: Elenco = leggiElenco(),
  esiste: (file: string) => boolean = (f) => fs.existsSync(path.join(process.cwd(), 'public', f)),
): string {
  controlla(elenco, esiste);
  const pezzi: Record<keyof typeof SEGNAPOSTO, string> = {
    manuale: manuale(elenco.guidaUtente, lingua),
    guide: guide(elenco.guide, lingua),
    agente: agente(elenco.agente, lingua),
    pacchetto: pacchetto(elenco.pacchettoAgente, elenco.agente.length, lingua),
  };
  let out = html;
  for (const chiave of Object.keys(SEGNAPOSTO) as (keyof typeof SEGNAPOSTO)[]) {
    const segno = SEGNAPOSTO[chiave];
    const volte = out.split(segno).length - 1;
    if (volte !== 1) throw new ErroreDocumenti(`il segnaposto ${segno} compare ${volte} volte invece di una`);
    out = out.replace(segno, pezzi[chiave]);
  }
  return out;
}
