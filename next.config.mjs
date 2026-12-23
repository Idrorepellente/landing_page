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

  // «npm run dev» non scrive un AGENTS.md nel progetto.
  agentRules: false,
  experimental: { agentUpgrade: false },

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

      // Dalla landing "Lyra Capital" in poi, le pagine pubbliche (prezzi, roadmap,
      // team, legali…) vivono dentro la home come pagine interne (#prezzi, #roadmap…).
      // I vecchi indirizzi, italiani e inglesi, portano alla pagina interna giusta.
      { source: '/pricing',                destination: '/#pricing',     permanent: true },
      { source: '/prezzi',                 destination: '/#pricing',     permanent: true },
      { source: '/roadmap',                destination: '/#roadmap',    permanent: true },
      { source: '/team',                   destination: '/#team',       permanent: true },
      { source: '/terms',                  destination: '/#terms',    permanent: true },
      { source: '/termini',                destination: '/#terms',    permanent: true },
      { source: '/privacy',                destination: '/#privacy',    permanent: true },
      { source: '/cookie',                 destination: '/#cookie',     permanent: true },
      { source: '/disclaimer',             destination: '/#disclaimer', permanent: true },
      { source: '/risks',                  destination: '/#risks',     permanent: true },
      { source: '/rischi',                 destination: '/#risks',     permanent: true },
      { source: '/solution',               destination: '/#platform', permanent: true },
      { source: '/soluzione',              destination: '/#platform', permanent: true },
      { source: '/ecosystem',              destination: '/#community',  permanent: true },
      { source: '/ecosistema',             destination: '/#community',  permanent: true },
      { source: '/engine-map',             destination: '/#map',      permanent: true },
      { source: '/motore-mappa',           destination: '/#map',      permanent: true },
      { source: '/fund-goal',              destination: '/#capital',   permanent: true },
      { source: '/obiettivo-fondo',        destination: '/#capital',   permanent: true },
      // v4.26 · la pagina Documentazione ha anche un indirizzo da scrivere a mano
      // o da stampare (i PDF delle guide la citano); /docs/<file> resta il file.
      { source: '/documentazione',         destination: '/#docs',      permanent: true },
      { source: '/docs',                   destination: '/#docs',      permanent: true },
      { source: '/marketplace/grazie',     destination: '/marketplace/thank-you', permanent: true },
      { source: '/marketplace/venditore',  destination: '/marketplace/seller',    permanent: true },
    ];
  },
};
export default nextConfig;
