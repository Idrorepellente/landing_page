import type { Pagina } from './pagine';

/**
 * Le pagine inglesi: le stesse viste di capital.html, tradotte da en/traduci.ts,
 * con indirizzo, titolo e descrizione propri. Le pagine legali non ci sono: il
 * testo che vale è quello italiano, e i link inglesi portano lì.
 */
const en = (p: Omit<Pagina, 'lingua' | 'indicizza'> & { originale: string; indicizza?: boolean }): Pagina => ({ indicizza: true, ...p, lingua: 'en' });

export const PAGINE_EN: Pagina[] = [
  en({
    percorso: '/en', originale: '/', sezioni: ['home'], nome: 'Home',
    titolo: 'Lyra Capital — the quant desk that runs on your computer',
    descrizione: 'Build trading strategies with Python code, blocks or a local AI copilot, validate them out of sample with walk-forward and Monte Carlo, and take them live. Free, with your own data.',
  }),
  en({
    percorso: '/en/platform', originale: '/piattaforma', sezioni: ['platform'], nome: 'Platform',
    titolo: 'Backtesting and algorithmic trading platform · Lyra Capital',
    descrizione: 'Research, backtesting, validation, portfolio and execution in one desktop app: strategies in Python, in blocks or with a local AI copilot.',
  }),
  en({
    percorso: '/en/engine', originale: '/motore', sezioni: ['engine', 'map'], nome: 'Engine',
    titolo: 'The backtesting engine, node by node · Lyra Capital',
    descrizione: 'From raw data to positions with risk under control: how Lyra\'s systematic multi-strategy engine works and what each node hands to the next.',
  }),
  en({
    percorso: '/en/protocol', originale: '/protocollo', sezioni: ['protocol'], nome: 'Protocol',
    titolo: 'Trading strategy validation: out of sample, walk-forward, Monte Carlo · Lyra Capital',
    descrizione: 'Five steps, in this order, to find out whether a backtest tells the truth before you risk capital: the same for those who test locally and those who ask for an allocation.',
  }),
  en({
    percorso: '/en/capital', originale: '/capitale', sezioni: ['capital'], nome: 'Capital',
    titolo: 'From backtest to capital: DARWINs and licensing to managers · Lyra Capital',
    descrizione: 'How a strategy that passes the protocol can run on Darwinex accounts and be licensed to asset managers. Coming soon: our in-house DARWINs are being prepared.',
  }),
  en({
    percorso: '/en/asset-managers', originale: '/gestori', sezioni: ['for-managers'], nome: 'Asset managers', indicizza: false,
    titolo: 'For asset managers, boutiques and family offices · Lyra Capital',
    descrizione: 'Strategies validated by the protocol, with measured capacity and a live track record. Page in preparation.',
  }),
  en({
    percorso: '/en/data', originale: '/dati', sezioni: ['data'], nome: 'Data',
    titolo: 'Market data for backtesting and live trading, on four levels · Lyra Capital',
    descrizione: 'Four levels of data access and four different costs, instead of one expensive license for everyone. You can use your own feeds too. We don\'t resell data.',
  }),
  en({
    percorso: '/en/pricing', originale: '/prezzi', sezioni: ['pricing'], nome: 'Pricing',
    titolo: 'Pricing: the whole app is free · Lyra Capital',
    descrizione: 'The free plan is the complete app. You pay for data and for a higher share of earnings, not to use the app.',
  }),
  en({
    percorso: '/en/roadmap', originale: '/roadmap', sezioni: ['roadmap'], nome: 'Roadmap',
    titolo: 'Roadmap: we build in public · Lyra Capital',
    descrizione: 'Transparent releases and measurable milestones. The time windows are stated goals, not promises.',
  }),
  en({
    percorso: '/en/community', originale: '/community', sezioni: ['community'], nome: 'Community', indicizza: false,
    titolo: 'Community · Lyra Capital',
    descrizione: 'The free public release is coming to GitHub: the community tries it first and decides what comes next. Page in preparation.',
  }),
  en({
    percorso: '/en/about', originale: '/chi-siamo', sezioni: ['team'], nome: 'About us',
    titolo: 'About us: three founders, one method · Lyra Capital',
    descrizione: 'The three founders of Lyra Capital, full time since October 2026: who they are, what each one builds and how they work.',
  }),
  en({
    percorso: '/en/faq', originale: '/domande-frequenti', sezioni: ['faq'], nome: 'FAQ',
    titolo: 'Frequently asked questions · Lyra Capital',
    descrizione: 'Is Lyra a broker? Where does the data live? Which brokers does it work with? Answers to the questions we would ask ourselves.',
  }),
  en({
    percorso: '/en/documentation', originale: '/documentazione', sezioni: ['docs'], nome: 'Documentation',
    titolo: 'Documentation and guides · Lyra Capital',
    descrizione: 'The app\'s User guide, the guides to writing strategies, overlays, weight modes and metrics, and the originals of the files the agent reads.',
  }),
];
