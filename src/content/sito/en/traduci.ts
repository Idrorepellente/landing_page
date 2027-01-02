import capital from './testi/capital.json';
import community from './testi/community.json';
import cornice from './testi/cornice.json';
import data from './testi/data.json';
import docs from './testi/docs.json';
import engine from './testi/engine.json';
import faq from './testi/faq.json';
import forManagers from './testi/for-managers.json';
import home from './testi/home.json';
import map from './testi/map.json';
import platform from './testi/platform.json';
import pricing from './testi/pricing.json';
import protocol from './testi/protocol.json';
import roadmap from './testi/roadmap.json';
import team from './testi/team.json';

/**
 * Una vista o un pezzo della cornice in inglese, al build.
 *
 * Il markup resta uno solo, quello italiano: qui si sostituiscono i testi,
 * frase per frase, con quelli di testi/<vista>.json («italiano»: «inglese»).
 * Una frase si cerca prima nel file della sua vista, poi in quello della
 * cornice, poi negli altri: la stessa parola può così avere due traduzioni in
 * due viste diverse.
 *
 * Una frase nuova che qui manca resta in italiano e il build lo dice con un
 * avviso: chi cambia il sito italiano non resta bloccato.
 */
type Testi = Record<string, string>;

const TESTI: Record<string, Testi> = {
  cornice, home, platform, engine, map, protocol, capital, 'for-managers': forManagers,
  data, pricing, roadmap, community, team, faq, docs,
};

const PEZZI = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<[^>]+>|[^<]+/g;
const ATTRIBUTI = /\s(alt|aria-label|placeholder|title)="([^"]*)"/g;

const ENTITA: Testi = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&nbsp;': ' ' };
const leggi = (s: string): string => s.replace(/&(?:amp|lt|gt|quot|#39|#x27|nbsp);/g, (e) => ENTITA[e]).split(/\s+/).filter(Boolean).join(' ');
const scrivi = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const cerca = (frase: string, vista: string): string | undefined =>
  [TESTI[vista], cornice as Testi, ...Object.values(TESTI)].find((t) => t && frase in t)?.[frase];

const mancanti = new Set<string>();

/** Una frase in inglese; se la traduzione manca, la frase com'è e un avviso nel build. */
export function traduciFrase(frase: string, vista: string): string {
  const en = cerca(frase, vista);
  if (en !== undefined) return en;
  if (/[A-Za-zÀ-ú]{2}/.test(frase.replace(/\{\{[^}]*\}\}/g, '')) && !mancanti.has(frase)) {
    mancanti.add(frase);
    console.warn(`[inglese] manca la traduzione (vista ${vista}, src/content/sito/en/testi/${vista}.json): ${frase}`);
  }
  return frase;
}

function traduciTesto(testo: string, vista: string): string {
  const frase = leggi(testo);
  if (!frase) return testo;
  const [prima] = testo.match(/^\s*/)!, [dopo] = testo.match(/\s*$/)!;
  return prima + scrivi(traduciFrase(frase, vista)) + dopo;
}

const traduciTag = (tag: string, vista: string): string =>
  tag.replace(ATTRIBUTI, (_, nome: string, valore: string) => ` ${nome}="${scrivi(traduciFrase(leggi(valore), vista))}"`);

/** Il markup con i testi inglesi di `vista` (il nome del file in testi/). */
export function traduci(html: string, vista: string): string {
  return html
    // Il valore inviato dai moduli resta quello italiano, uguale per le due lingue.
    .replace(/<option>([^<]*)<\/option>/g, '<option value="$1">$1</option>')
    .replace(PEZZI, (pezzo) => {
      if (/^<(?:!--|script|style)/.test(pezzo)) return pezzo;
      return pezzo.startsWith('<') ? traduciTag(pezzo, vista) : traduciTesto(pezzo, vista);
    });
}
