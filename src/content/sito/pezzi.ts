import { COLLEGAMENTI, type Collegamento } from './collegamenti';

/**
 * I pezzi che tornano in più pagine, scritti una volta sola. Nel markup delle
 * viste e della cornice stanno come commenti:
 *
 *     <!--@SEGNO freccia-->                      un'icona
 *     <!--@SCARICA-->  <!--@SCARICA destra-->    il pulsante Scarica, con Windows e Linux
 *     <!--@SCHERMATA studio | Testo per chi non vede-->   una pagina dell'app, nei due temi
 *     <!--@COLLEGAMENTO discord Discord-->       un link di collegamenti.ts, se c'è
 *
 * Un nome sbagliato ferma la build.
 */

/* Tratto 1.6, estremi tondi, riquadro 24. */
const SEGNI: Record<string, string> = {
  freccia: '<path d="M5 12h14m-5.5-5.5L19 12l-5.5 5.5"/>',
  indietro: '<path d="M19 12H5m5.5-5.5L5 12l5.5 5.5"/>',
  giu: '<path d="m6 9.5 6 6 6-6"/>',
  scarica: '<path d="M12 4v11m-5-5 5 5 5-5M5 19.5h14"/>',
  fuori: '<path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/>',
  chiudi: '<path d="m6.5 6.5 11 11m0-11-11 11"/>',
  menu: '<path d="M4.5 8.5h15m-15 7h15"/>',
  spunta: '<path d="m5.5 12.5 4.2 4.2 8.8-9.2"/>',
  sole: '<circle cx="12" cy="12" r="3.9"/><path d="M12 3v1.8M12 19.2V21M3 12h1.8M19.2 12H21M5.6 5.6l1.3 1.3M17.1 17.1l1.3 1.3M5.6 18.4l1.3-1.3M17.1 6.9l1.3-1.3"/>',
  luna: '<path d="M19.5 14.4A7.9 7.9 0 0 1 9.6 4.5a7.9 7.9 0 1 0 9.9 9.9Z"/>',
};
const CLASSE: Record<string, string> = { giu: 'segno giu', sole: 'segno tema-sole', luna: 'segno tema-luna' };

export function segno(nome: string): string {
  const d = SEGNI[nome];
  if (!d) throw new Error(`pezzi.ts: il segno «${nome}» non c'è`);
  return `<svg class="${CLASSE[nome] ?? 'segno'}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${d}</svg>`;
}

/**
 * Scarica, con la scelta del sistema. I due link portano all'ultimo file
 * pubblicato su GitHub (src/app/download): versione e peso li aggiunge lo
 * script, e senza script resta il tipo di file.
 */
function scarica(opzioni: string): string {
  const inTestata = opzioni === 'destra';
  const voce = (sistema: string, nome: string, tipo: string) =>
    `<li><a href="/download/${sistema}" rel="nofollow" data-sistema="${sistema}"><span>${nome}</span><small>${tipo}</small></a></li>`;
  return `<details class="scarica${inTestata ? ' scarica-destra' : ''}" data-si-chiude data-scarica>
  <summary class="b ${inTestata ? 'b-vuoto b-piccolo' : 'b-pieno'}">${inTestata ? 'Scarica' : "Scarica l'app"} ${segno('giu')}</summary>
  <div class="scarica-scelta">
    <ul>${voce('windows', 'Windows', '.exe')}${voce('linux', 'Linux', '.AppImage')}</ul>
    <p class="scarica-nota">Sempre l'ultima versione pubblicata. <a href="${COLLEGAMENTI.rilasci}" target="_blank" rel="noopener">Tutte le versioni</a></p>
  </div>
</details>`;
}

/** Le pagine dell'app: 1600×1000, una per tema. */
function schermata(nome: string, testo: string): string {
  if (!/^[a-z-]+$/.test(nome) || !testo) throw new Error(`pezzi.ts: schermata «${nome}» senza nome o senza testo`);
  const img = (tema: string) =>
    `<img class="solo-${tema}" src="/sito/app/${nome}-${tema}.webp" width="1600" height="1000" alt="${testo}" loading="lazy" decoding="async">`;
  return img('scuro') + img('chiaro');
}

function collegamento(nome: string, testo: string): string {
  if (!(nome in COLLEGAMENTI)) throw new Error(`pezzi.ts: il collegamento «${nome}» non c'è`);
  const url = COLLEGAMENTI[nome as Collegamento];
  return url && `<a href="${url}" target="_blank" rel="noopener">${testo}</a>`;
}

/** Mette i pezzi al loro posto. */
export function conPezzi(html: string): string {
  return html
    .replace(/<!--@SEGNO ([a-z]+)-->/g, (_, nome: string) => segno(nome))
    .replace(/<!--@SCARICA( destra)?-->/g, (_, dove?: string) => scarica((dove ?? '').trim()))
    .replace(/<!--@SCHERMATA ([a-z-]+) \| ([^>]+?)-->/g, (_, nome: string, testo: string) => schermata(nome, testo.trim()))
    .replace(/<!--@COLLEGAMENTO ([a-z]+) ([^>]+?)-->/g, (_, nome: string, testo: string) => collegamento(nome, testo.trim()))
    .replace(/<li><\/li>/g, '');
}
