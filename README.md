# Lyra — il sito

Il sito di Lyra Capital: le pagine pubbliche, in italiano e in inglese, e il server che l'app usa per account, abbonamenti e marketplace. Next.js 16, React 19, TypeScript; si pubblica su Vercel. Che cosa è cambiato, versione per versione, è in `MODIFICHE_SITO.md`.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint
```

Serve Node.js 22.

## Le pagine

| Dove | Che cosa |
|---|---|
| `src/content/sito/pagine.ts`, `pagineEn.ts` | l'elenco delle pagine: indirizzo, titolo, descrizione, quali viste contengono |
| `src/content/sito/viste/` | il testo di ogni pagina, un file HTML per vista |
| `src/content/sito/cornice/` | intestazione, piè di pagina, finestra della beta |
| `src/content/sito/en/testi/` | le frasi in inglese, «italiano»: «inglese», un file per vista |
| `src/content/sito/guide/`, `confronti/` | gli articoli; in inglese `en/guides/` e `en/comparisons/` |
| `src/content/sito/collegamenti.ts` | i link fuori dal sito; uno vuoto non si mostra |
| `src/content/documenti.json`, `public/docs/` | la pagina Documentazione: li scrive il repository della documentazione con `make sito` |

Il markup si compone al build (`landing.ts`, `markup.ts`): la pagina arriva già intera, senza chiamate. Nei file HTML un link a un'altra pagina si scrive con il nome della vista (`#pricing`) e diventa l'indirizzo giusto nelle due lingue. Ci sono quattro segni che si riempiono da soli (`pezzi.ts`): `<!--@SEGNO freccia-->` un'icona, `<!--@SCARICA-->` il pulsante con i due sistemi, `<!--@SCHERMATA nome | descrizione-->` una pagina dell'app nei due temi, `<!--@COLLEGAMENTO nome Testo-->` un link di `collegamenti.ts`. I prezzi sono segnaposto (`{{prezzo:pro:mese}}`) presi da `src/lib/catalogo.ts`.

Una frase italiana senza traduzione resta in italiano nella pagina inglese, e la build lo dice: «[inglese] manca la traduzione».

## Lo stile

`src/stile/`, un file per cosa: `fondamenta.css` (colori, corpi, misure: si cambiano solo lì), `comandi.css` (ciò che si preme), `cornice.css`, `sezioni.css` (i pezzi di ogni pagina), `tabelle.css`, `home.css`, `beta.css`, `pagine.css`, `articoli.css`, `servizio.css`. I valori sono quelli dell'app, nei due temi. Il carattere è Geist, servito dal sito (`src/caratteri/`).

## Gli script della pagina

`src/sito/`, un modulo per cosa (tema, menu, beta, scarica, portatile, passi, prezzi, vecchie ancore); li accende `avvia.ts`. Senza script le pagine si leggono e i link funzionano.

## Scaricare l'app

`/download/windows` e `/download/linux` portano al file più nuovo di `Lyra-Capital/release`; `/api/download` ne dà versione e peso. La scelta è in `src/lib/scarica/`.

## Le prove

`prove/prova-*.mjs`, ognuna con la sua spiegazione in testa: `node prove/prova-scarica.mjs`. Quelle che usano il database vogliono un Postgres di prova in `PROVA_PG`, mai quello del sito.
