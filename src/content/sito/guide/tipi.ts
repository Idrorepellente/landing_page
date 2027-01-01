/** Un articolo del sito (guida o confronto): solo testo e riferimenti, il markup lo fa lib/guide/markup.ts. */
export interface Guida {
  /** Ultimo pezzo dell'indirizzo: /guide/<slug>, /confronti/<slug>. */
  slug: string;
  /** Per un articolo inglese: lo slug di quello italiano. */
  originale?: string;
  /** Nome breve: briciole di pane, elenco delle guide, link fra guide. */
  nome: string;
  titolo: string;
  descrizione: string;
  /** Titolo in pagina; <em> per la parola chiave, come nel resto del sito. */
  h1: string;
  /** La risposta in due o tre frasi, prima di tutto il resto. */
  risposta: string;
  sezioni: Sezione[];
  domande: Domanda[];
  /** Dove l'argomento sta nella documentazione dell'app. */
  manuale?: Rimando;
  fonti: Fonte[];
  /** Slug degli articoli della stessa raccolta da leggere dopo. */
  correlate: string[];
  /** Date ISO. */
  pubblicata: string;
  aggiornata: string;
}

export interface Sezione {
  id: string;
  titolo: string;
  /** HTML del testo: paragrafi, elenchi, tabelle. */
  html: string;
  prova?: Prova;
}

/** Una prova che il lettore può rifare: il codice sta in guide/prove/<file>. */
export interface Prova {
  file: string;
  /** Quello che il codice stampa. */
  esito: string;
}

export interface Domanda { domanda: string; risposta: string; }
export interface Fonte { testo: string; url: string; }
/** Un capitolo di una guida in PDF, con il suo titolo: il numero e la pagina li trova content/capitoli.ts. */
export interface Rimando { testo: string; guida: string; capitolo: string; }
