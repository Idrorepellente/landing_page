import type { Lingua } from './lingua';

/**
 * Le pagine pubbliche del sito, una per indirizzo. Quelle inglesi sono in pagineEn.ts.
 *
 * Fino alla v4.41 erano viste della home (#platform, #pricing…) mostrate e
 * nascoste da landing.js: per Google il sito era una pagina sola. Ora ogni
 * vista ha il suo indirizzo, il suo titolo e la sua descrizione, e il server
 * rende solo le sezioni di quella pagina (content/sito/landing.ts).
 *
 * `sezioni`: le viste di capital.html (data-route) che compongono la pagina,
 * nell'ordine.
 * `indicizza: false` per le pagine in arrivo che non devono entrare
 * nell'indice prima del parere legale o dei link veri.
 */

export interface Pagina {
  /** Indirizzo, senza barra finale ('/' per la home). */
  percorso: string;
  /** Italiano, se manca. */
  lingua?: Lingua;
  /** Per una pagina inglese: l'indirizzo di quella italiana. */
  originale?: string;
  sezioni: string[];
  titolo: string;
  descrizione: string;
  /** Nome breve per le briciole di pane. */
  nome: string;
  indicizza: boolean;
}

export const PAGINE: Pagina[] = [
  {
    percorso: '/', sezioni: ['home'], nome: 'Home', indicizza: true,
    titolo: 'Lyra Capital — il desk quant che gira sul tuo computer',
    descrizione: 'Costruisci strategie con codice Python, blocchi o un copilota AI locale, validale fuori campione con walk-forward e Monte Carlo e portale verso il live. Gratis, con i tuoi dati.',
  },
  {
    percorso: '/piattaforma', sezioni: ['platform'], nome: 'Piattaforma', indicizza: true,
    titolo: 'Piattaforma per backtest e trading algoritmico · Lyra Capital',
    descrizione: 'Ricerca, backtest, validazione, portafoglio ed esecuzione nella stessa app desktop: strategie in Python, a blocchi o con un copilota AI locale.',
  },
  {
    percorso: '/motore', sezioni: ['engine', 'map'], nome: 'Motore', indicizza: true,
    titolo: 'Il motore di backtest, nodo per nodo · Lyra Capital',
    descrizione: 'Dai dati grezzi a posizioni a rischio controllato: come lavora il motore sistematico multi-strategia di Lyra e cosa passa da un nodo al successivo.',
  },
  {
    percorso: '/protocollo', sezioni: ['protocol'], nome: 'Protocollo', indicizza: true,
    titolo: 'Protocollo di validazione delle strategie: fuori campione, walk-forward, Monte Carlo · Lyra Capital',
    descrizione: 'Cinque passi, in quest\'ordine, per capire se un backtest dice il vero prima di rischiare capitale: gli stessi per chi testa in locale e per chi chiede un\'allocazione.',
  },
  {
    percorso: '/capitale', sezioni: ['capital'], nome: 'Capitale', indicizza: true,
    titolo: 'Dal backtest al capitale: DARWIN e licenze ai gestori · Lyra Capital',
    descrizione: 'Come una strategia che supera il protocollo può girare su conti Darwinex e andare in licenza ai gestori. In arrivo: i DARWIN interni sono in preparazione.',
  },
  {
    percorso: '/gestori', sezioni: ['for-managers'], nome: 'Gestori', indicizza: false,
    titolo: 'Per gestori, boutique e family office · Lyra Capital',
    descrizione: 'Strategie validate dal protocollo, con capacità misurata e track record dal vivo. Pagina in preparazione.',
  },
  {
    percorso: '/dati', sezioni: ['data'], nome: 'Dati', indicizza: true,
    titolo: 'Dati di mercato per backtest e live, a quattro livelli · Lyra Capital',
    descrizione: 'Quattro livelli di accesso ai dati e quattro costi diversi, invece di una licenza cara per tutti. Usi anche i tuoi feed. Non rivendiamo dati.',
  },
  {
    percorso: '/prezzi', sezioni: ['pricing'], nome: 'Prezzi', indicizza: true,
    titolo: 'Prezzi: l\'app intera è gratuita · Lyra Capital',
    descrizione: 'Il piano gratuito è l\'app completa. Si paga per i dati e per una quota più alta del generato, non per usare l\'app.',
  },
  {
    percorso: '/roadmap', sezioni: ['roadmap'], nome: 'Roadmap', indicizza: true,
    titolo: 'Roadmap: costruiamo in pubblico · Lyra Capital',
    descrizione: 'Release trasparenti e traguardi misurabili. Le finestre di tempo sono obiettivi dichiarati, non promesse.',
  },
  {
    percorso: '/community', sezioni: ['community'], nome: 'Community', indicizza: false,
    titolo: 'Community · Lyra Capital',
    descrizione: 'La release pubblica e gratuita arriva su GitHub: la community la prova per prima e decide cosa viene dopo. Pagina in preparazione.',
  },
  {
    percorso: '/chi-siamo', sezioni: ['team'], nome: 'Chi siamo', indicizza: true,
    titolo: 'Chi siamo: tre fondatori, un metodo · Lyra Capital',
    descrizione: 'I tre fondatori di Lyra Capital, a tempo pieno da ottobre 2026: chi sono, cosa costruisce ognuno e come lavorano.',
  },
  {
    percorso: '/domande-frequenti', sezioni: ['faq'], nome: 'Domande frequenti', indicizza: true,
    titolo: 'Domande frequenti · Lyra Capital',
    descrizione: 'Lyra è un broker? Dove girano i dati? Con quali broker funziona? Le risposte alle domande che faremmo noi.',
  },
  {
    percorso: '/documentazione', sezioni: ['docs'], nome: 'Documentazione', indicizza: true,
    titolo: 'Documentazione e guide · Lyra Capital',
    descrizione: 'La User guide dell\'app, le guide per scrivere strategie, overlay, weight mode e metriche, e gli originali dei file che l\'agente legge.',
  },
  {
    percorso: '/termini', sezioni: ['terms'], nome: 'Termini', indicizza: true,
    titolo: 'Termini di servizio · Lyra Capital',
    descrizione: 'Le regole d\'uso del sito, dell\'app desktop e dei servizi collegati.',
  },
  {
    percorso: '/privacy', sezioni: ['privacy'], nome: 'Privacy', indicizza: true,
    titolo: 'Informativa privacy · Lyra Capital',
    descrizione: 'Come trattiamo i dati personali, ai sensi del GDPR e della normativa italiana.',
  },
  {
    percorso: '/cookie', sezioni: ['cookie'], nome: 'Cookie', indicizza: true,
    titolo: 'Cookie policy · Lyra Capital',
    descrizione: 'Quali cookie usa il sito, perché e come gestirli.',
  },
  {
    percorso: '/disclaimer', sezioni: ['disclaimer'], nome: 'Disclaimer', indicizza: true,
    titolo: 'Disclaimer · Lyra Capital',
    descrizione: 'Lyra Capital sviluppa software: non è un broker né un gestore e nulla nel sito è consulenza finanziaria.',
  },
  {
    percorso: '/rischi', sezioni: ['risks'], nome: 'Rischi', indicizza: true,
    titolo: 'Avvertenze sui rischi · Lyra Capital',
    descrizione: 'I rischi del trading e dei backtest, da leggere insieme al Disclaimer prima di operare con denaro reale.',
  },
];

/** La pagina che contiene una vista (data-route) di capital.html. */
export const paginaDiVista = (vista: string): Pagina | undefined => PAGINE.find((p) => p.sezioni.includes(vista));

/** La pagina a un indirizzo ('/prezzi'). */
export const paginaA = (percorso: string): Pagina | undefined => PAGINE.find((p) => p.percorso === percorso);
