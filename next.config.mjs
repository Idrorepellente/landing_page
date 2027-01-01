import { readFileSync } from 'node:fs';
import { redirectDellaLingua } from './src/lib/seo/linguaDelBrowser.mjs';

/** «Indirizzo italiano»: «indirizzo inglese» della stessa pagina. */
const INDIRIZZI = JSON.parse(readFileSync(new URL('./src/content/sito/indirizzi.json', import.meta.url), 'utf8'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  /**
   * Pyodide controlla il codice che entra nel marketplace
   * (src/lib/verificaCodice.ts). Si carica da node_modules a runtime, con i
   * suoi file (l'interprete .wasm, la libreria standard): fuori dal bundle,
   * e portato intero nelle funzioni che lo usano.
   */
  serverExternalPackages: ['pyodide'],
  outputFileTracingIncludes: {
    '/api/market/publish': ['./node_modules/pyodide/**/*'],
    '/api/app/db': ['./node_modules/pyodide/**/*'],
  },

  // La data del build: serve a IndexNow per sapere se il sito è appena stato pubblicato (src/lib/seo/indexnow.ts).
  env: { PUBBLICATO_IL: new Date().toISOString() },

  // «npm run dev» non scrive un AGENTS.md nel progetto.
  agentRules: false,
  experimental: { agentUpgrade: false },

  // Le pagine inglesi dichiarano la lingua anche nella risposta: l'<html> del layout, uguale per tutte, dice «it».
  async headers() {
    const headers = [{ key: 'Content-Language', value: 'en' }];
    return [{ source: '/en', headers }, { source: '/en/:path*', headers }];
  },

  /**
   * I vecchi indirizzi italiani continuano a funzionare.
   *
   * Cambiare un indirizzo pubblico non e' come rinominare un file: quello
   * vecchio e' gia' nei segnalibri di qualcuno, nell'indice di Google, in
   * un messaggio inviato mesi fa. Toglierlo di colpo trasforma tutti quei
   * riferimenti in un 404.
   *
   * `permanent: true` (301) dice ai motori di ricerca di trasferire sul
   * nuovo indirizzo la reputazione accumulata dal vecchio, invece di
   * ricominciare da zero. Con un 302 la terrebbero sospesa.
   */
  async redirects() {
    return [
      { source: '/accesso',                destination: '/sign-in',    permanent: true },

      // v4.42 · le pagine interne hanno di nuovo un indirizzo vero (/prezzi, /protocollo…,
      // vedi src/content/sito/pagine.ts). I vecchi indirizzi inglesi e quelli delle pagine
      // di prima della landing portano alla pagina giusta, non piu' a un'ancora della home.
      { source: '/pricing',                destination: '/prezzi',            permanent: true },
      { source: '/team',                   destination: '/chi-siamo',         permanent: true },
      { source: '/terms',                  destination: '/termini',           permanent: true },
      { source: '/risks',                  destination: '/rischi',            permanent: true },
      { source: '/solution',               destination: '/piattaforma',       permanent: true },
      { source: '/soluzione',              destination: '/piattaforma',       permanent: true },
      { source: '/ecosystem',              destination: '/community',         permanent: true },
      { source: '/ecosistema',             destination: '/community',         permanent: true },
      { source: '/engine-map',             destination: '/motore#map',        permanent: true },
      { source: '/motore-mappa',           destination: '/motore#map',        permanent: true },
      { source: '/fund-goal',              destination: '/capitale',          permanent: true },
      { source: '/obiettivo-fondo',        destination: '/capitale',          permanent: true },
      { source: '/faq',                    destination: '/domande-frequenti', permanent: true },
      // /docs/<file> resta il file: si sposta solo l'indirizzo esatto.
      { source: '/docs',                   destination: '/documentazione',    permanent: true },
      { source: '/marketplace/grazie',     destination: '/marketplace/thank-you', permanent: true },
      { source: '/marketplace/venditore',  destination: '/marketplace/seller',    permanent: true },

      ...redirectDellaLingua(INDIRIZZI),
    ];
  },
};
export default nextConfig;
