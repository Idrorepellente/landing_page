/**
 * La lingua la sceglie il browser: chi apre una pagina nella lingua che non è
 * la sua passa alla stessa pagina nell'altra. Conta la prima lingua del
 * browser (Accept-Language): italiano per chi ha l'italiano, inglese per
 * tutti gli altri.
 *
 * Sono redirect di next.config.mjs, temporanei: Vercel li applica prima di
 * leggere la pagina, senza eseguire una funzione. Resta dov'è:
 *
 *   - chi non è un browser, come i motori di ricerca e le anteprime dei link:
 *     così ogni versione si trova al suo indirizzo;
 *   - chi arriva da un motore o da un assistente, perché il risultato che ha
 *     scelto è già nella lingua della sua ricerca;
 *   - chi si muove dentro il sito, perché i link portano già alla versione
 *     giusta. Fanno eccezione le pagine legali, che ci sono solo in italiano:
 *     da lì si torna alla lingua del browser.
 */

const testata = (key, value) => ({ type: 'header', key, value });

const BROWSER = testata('sec-fetch-mode', 'navigate');
const ROBOT = testata('user-agent', '.*([Bb]ot|[Cc]rawler|[Ss]pider).*');
const UNA_LINGUA = testata('accept-language', '.+');
const ITALIANO = testata('accept-language', 'it.*');
const DAL_SITO = testata('sec-fetch-site', 'same-origin');
const DA_UNA_RICERCA = testata('referer', 'https?://([^/]+\\.)?(google|bing|duckduckgo|ecosia|qwant|yahoo|brave|startpage|chatgpt|perplexity|claude|copilot)\\..*');
const DA_UNA_PAGINA_LEGALE = testata('referer', 'https?://[^/]+/(termini|privacy|cookie|disclaimer|rischi)');

/** I redirect per le coppie «italiano»: «inglese» di content/sito/indirizzi.json. */
export function redirectDellaLingua(indirizzi) {
  return Object.entries(indirizzi).flatMap(([it, en]) => [
    { source: it, destination: en, permanent: false, has: [BROWSER, UNA_LINGUA], missing: [ITALIANO, ROBOT, DAL_SITO, DA_UNA_RICERCA] },
    { source: it, destination: en, permanent: false, has: [BROWSER, UNA_LINGUA, DAL_SITO, DA_UNA_PAGINA_LEGALE], missing: [ITALIANO, ROBOT] },
    { source: en, destination: it, permanent: false, has: [BROWSER, ITALIANO], missing: [ROBOT, DAL_SITO, DA_UNA_RICERCA] },
  ]);
}
