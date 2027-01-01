# Sito — aggiornamento del 1° gennaio 2027

## Ultime modifiche (v4.52.2, 1° gennaio 2027)
- **Via il pulsante «EN» / «IT»** dall'intestazione, dal menu e dal piè di pagina: la versione la sceglie la lingua del browser. Chi ha il browser in italiano vede l'italiano, tutti gli altri l'inglese, su qualunque pagina arrivino (conta la prima lingua dell'elenco).
- **Come funziona**: sono redirect temporanei che Vercel applica prima di leggere la pagina, senza eseguire una funzione. Le regole stanno in `src/lib/seo/linguaDelBrowser.mjs`, le coppie di indirizzi in `src/content/sito/indirizzi.json`.
- **Chi resta sulla pagina che ha chiesto**: Google, gli altri motori e le anteprime dei link, che così vedono tutte e due le versioni; chi arriva da una ricerca, perché il risultato è già nella lingua giusta; chi si muove dentro il sito. Le pagine legali ci sono solo in italiano: da lì i link tornano alla lingua del browser.
- **Per Google**, a chi non cerca né in italiano né in inglese si propone la versione inglese (`x-default`), come fa il sito.
- **I vecchi link con l'ancora** (`/#pricing`) funzionano anche con un browser in inglese: portano alla pagina inglese.
- **Per aggiungere una pagina o una guida inglese**: oltre al suo file, una riga «italiano»: «inglese» in `indirizzi.json`. Il campo `originale` non c'è più. Se la riga manca, o una delle due pagine non esiste, la build si ferma e lo dice.
- **Per vedere l'altra versione** si cambia la lingua del browser. Lo stesso vale in locale e per gli strumenti che misurano le pagine con un browser in inglese, come PageSpeed: ricevono la versione inglese.
- **Prove** (in locale): `npm run build` riuscito, `npm run lint` con gli stessi 3 avvisi di prima; `prove/prova-lingua.mjs`, nuova, 30 controlli su tutte le 31 coppie di pagine; le altre prove di `prove/`; 15 percorsi in un browser vero, in italiano, inglese e tedesco; 63 pagine della sitemap e tutti i link interni rispondono 200.
- **Da fare**: estrai lo zip nella cartella del sito, `npm run build`, pubblica. Nessun file da cancellare, niente sul database.
- File nuovi: `src/lib/seo/linguaDelBrowser.mjs`, `src/content/sito/indirizzi.json`, `prove/prova-lingua.mjs`. Cambiati: `next.config.mjs`, `src/content/sito/indirizzi.ts`, `landing.ts`, `pagine.ts` e `pagineEn.ts`, `src/content/sito/guide/tipi.ts`, `src/content/sito/en/guides/` e `comparisons/`, `src/content/capital.html` e `capital.css`, `src/components/` (`PaginaLanding.tsx`, `PaginaRaccolta.tsx`, `DocumentoLanding.tsx`), `src/lib/seo/metadati.ts`, `src/app/sitemap.ts`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.52.1, 1° gennaio 2027)
- **Due versioni in una.** La v4.52 (un indirizzo per ogni pagina, guide, confronti, inglese) era nata dalla v4.41, e intanto il sito pubblicato era arrivato alla v4.41.6, con la User guide e le guide nuove. Qui ci sono tutte e due, con le correzioni che seguono.
- **Le guide citano i capitoli con il titolo.** Il numero e la pagina li legge `src/content/capitoli.ts` da `documenti.json`. Prima erano scritti a mano: con la User guide di 171 pagine, 16 link su 24 portavano al capitolo o alla pagina sbagliati. Un titolo che nella guida non c'è più ferma la build, e l'errore dice quale.
- **Testi corretti, in italiano e in inglese**: che cosa fanno oggi i grafici di Lyra e gli avvisi sui prezzi, nel confronto con TradingView; i broker di QuantConnect, più di venti e non una quindicina; lo Sharpe deflazionato, che Lyra usa quando è l'agente a cercare la strategia e non in ogni verdetto; che cosa danno i piani a pagamento.
- **La mappa del motore** si apre al suo posto (`/motore#map`): i pulsanti «Mappa del motore» portavano in cima alla pagina del motore. Quella pagina ora ha un solo titolo principale.
- **Le sei cartelle da cancellare**: se in `src/app` restano `cookie`, `disclaimer`, `privacy`, `rischi`, `roadmap` o `termini`, la build si ferma e le elenca. Prima riusciva, e al posto delle pagine legali di oggi pubblicava quelle vecchie.
- **IndexNow** risponde solo al cron di Vercel. Prima bastava aprire `/api/indexnow`, anche su una copia in locale, per mandare gli indirizzi a Bing.
- **Pagine inglesi** senza le parole chiave in italiano nell'intestazione.
- **Prove** (in locale): `npm run build` riuscito, senza traduzioni mancanti, `npm run lint` con gli stessi 3 avvisi di prima; tutte le prove di `prove/`, anche quelle con il database (documenti 20, cinque nuove: l'inglese e i capitoli); 63 pagine nella sitemap e tutti i link interni rispondono 200; 24 vecchi indirizzi, con e senza ancora, aperti in un browser portano alla pagina giusta; pagine guardate a 1440 e a 390 pixel; i venti codici Python delle guide danno i numeri scritti nel testo.
- **Da fare**: cancella le sei cartelle, estrai lo zip nella cartella del sito, `npm run build`, pubblica. Niente sul database. Poi in Search Console: invia di nuovo la sitemap. Da qui in poi si parte da questa versione: gli zip dalla v4.42 alla v4.52, estratti sopra, toglierebbero queste correzioni. La v4.53 resta quella con iubenda e le statistiche accese.
- File nuovo: `src/content/capitoli.ts`. Cambiati rispetto alla v4.52: `src/content/documenti.json` e `documenti.ts`, `src/content/sito/landing.ts`, `src/content/sito/guide/` e `en/guides/` (i rimandi), `src/content/sito/confronti/` e `en/comparisons/`, `src/lib/guide/markup.ts`, `src/lib/seo/metadati.ts`, `src/app/[pagina]/page.tsx`, `src/app/api/indexnow/route.ts`, `next.config.mjs`, `prove/prova-documenti.mjs`, `MODIFICHE_SITO.md`. L'elenco dei capitoli lo scrive `strumenti/documenti-sito.py`, nel repository della documentazione.

## Modifiche precedenti (v4.52, 29 dicembre)
- **Il sito anche in inglese**, sotto `/en`: 13 pagine, le 12 guide e i 4 confronti con i loro indici. Un pulsante «EN» / «IT» nell'intestazione, nel menu e nel piè di pagina porta alla stessa pagina nell'altra lingua. Il sito italiano non cambia testo né indirizzi.
- **Per Google**: ogni coppia di pagine dichiara l'altra (hreflang, nelle pagine e nella sitemap); titoli, descrizioni e dati strutturati in inglese.
- **Restano in italiano**: termini, privacy, cookie, disclaimer e rischi, e le email che il sito manda a chi si iscrive alla beta.
- **Come si aggiorna**: il markup è uno solo, `src/content/capital.html`. Le frasi inglesi stanno in `src/content/sito/en/testi/<vista>.json`, «italiano»: «inglese». Se si cambia una frase italiana e manca la traduzione, la pagina inglese la mostra in italiano e `npm run build` lo segnala con «[inglese] manca la traduzione». Guide e confronti inglesi sono file a parte, in `src/content/sito/en/guides/` e `comparisons/`.
- **Prove** (in locale): `npm run build` riuscito; 63 pagine nella sitemap e tutti i link interni rispondono 200; hreflang reciproci; le 31 pagine inglesi senza testo italiano e dentro lo schermo a 1440 e a 390 pixel; modulo della beta provato con risposte simulate; il codice Python delle guide inglesi dà gli stessi numeri di quelle italiane.
- **Da fare**: usa questo zip al posto di quelli dalla v4.42 alla v4.50. È cumulativo; i passi sono quelli scritti sotto la v4.43. Banner e statistiche qui sono spenti: quando iubenda è completo si passa alla v4.53.

## Modifiche precedenti (v4.50, 29 dicembre)
- **Due guide nuove**, le più cercate in Italia: `/guide/backtest` (1.300 ricerche al mese) e `/guide/drawdown` (1.000). Aprono l'indice delle guide, nel nuovo gruppo «Le basi», e hanno ciascuna un esempio rifacibile in Python.
- **IndexNow**: il giorno dopo ogni pubblicazione il sito segnala da solo a Bing e agli altri motori che aderiscono le pagine cambiate. Lo fa un cron di Vercel, una volta al giorno (`vercel.json`, `/api/indexnow`). Google non usa IndexNow: per Google resta la sitemap.
- **Banner dei cookie e statistiche spenti** in questa versione: si può pubblicare senza aspettare iubenda. Quando iubenda è completo si passa alla v4.51.
- **Da fare**: usa questo zip al posto di quelli dalla v4.42 alla v4.46. È cumulativo; i passi sono quelli scritti sotto la v4.43.

## Modifiche precedenti (v4.46, 29 dicembre)
- **Titoli per Google** dei quattro confronti e della guida sullo Sharpe riscritti con i volumi di ricerca veri: in Italia si cerca il nome dello strumento (QuantConnect 480 al mese, StrategyQuant 210), quasi mai «alternativa a…».
- **Da fare**: usa questo zip al posto di quelli dalla v4.42 alla v4.45. È cumulativo; i passi sono quelli scritti sotto la v4.43.

## Modifiche precedenti (v4.45, 29 dicembre)
- **Quattro confronti** e la loro pagina indice, `/confronti`: QuantConnect, StrategyQuant, TradingView, Backtrader. Prezzi e funzioni verificati il 29 dicembre 2026, con le fonti in fondo a ogni pagina. Se un prezzo cambia, si corregge nel file del confronto e si aggiorna la data `aggiornata`.
- **Link ai confronti** nel menu e nel piè di pagina, accanto alle guide; confronti nella sitemap.
- **Banner dei cookie e Tag Manager pronti ma spenti**: si accendono scrivendo i due codici in `src/lib/misurazione.ts`. Finché manca quello di iubenda non si carica nulla.
- **Codice**: guide e confronti usano le stesse pagine (`src/components/PaginaRaccolta.tsx`, `src/content/sito/raccolta.ts`).
- **Da fare**: usa questo zip al posto di quelli dalla v4.42 alla v4.44. È cumulativo; i passi sono quelli scritti sotto la v4.43.

## Modifiche precedenti (v4.44, 29 dicembre)
- **I profili LinkedIn dei tre fondatori** restano: li ha aggiunti `9c01bf8` il 28 dicembre in `public/landing/landing.js`, dopo la preparazione della v4.43, che li avrebbe cancellati.
- **Da fare**: usa questo zip al posto di quelli della v4.42 e della v4.43. È cumulativo; i passi sono quelli scritti sotto la v4.43.
- File: `public/landing/landing.js`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.43, 28 dicembre)
- **Dieci guide nuove** e la loro pagina indice, `/guide`: look-ahead bias, survivorship bias, dividendi e prezzi rettificati, overfitting, walk-forward, Monte Carlo, Sharpe deflazionato, criterio di Kelly, Black-Litterman, backtest con MetaTrader 5. Partono dalla User guide e rimandano alla pagina giusta del PDF.
- **Esempi rifacibili**: otto guide hanno una simulazione, con il codice Python in `src/content/sito/guide/prove/`. I numeri del testo sono quelli che il codice stampa.
- **Dati strutturati** di ogni guida (articolo e briciole di pane) e guide nella sitemap, con la data vera dell'ultima modifica.
- **Link alle guide** nel menu, nel piè di pagina e in fondo a `/protocollo`.
- **Titolo delle pagine**: su alcune, dopo il caricamento, `landing.js` rimetteva quello corto («Lyra Capital», «Roadmap · Lyra Capital»). Ora resta quello scritto per Google.
- **Per aggiungere una guida**: un file in `src/content/sito/guide/` e una riga in `indice.ts`. Un rimando a una guida che non esiste ferma il build.
- **Prove** (in locale): `npm run build` riuscito, `npm run lint` con gli stessi 3 avvisi di prima; 27 pagine della sitemap e tutti i link interni rispondono 200; nessuna guida esce dallo schermo a 390 pixel; gli otto codici eseguiti.
- **Da fare**: lo zip è cumulativo e contiene anche la v4.42. Estrailo nella cartella del sito, cancella `src/app/cookie`, `disclaimer`, `privacy`, `rischi`, `roadmap` e `termini` (se non l'hai già fatto con la v4.42), `npm run build`, pubblica. Niente sul database. Poi in Search Console: invia di nuovo la sitemap.
- File nuovi: `src/content/sito/guide/`, `src/lib/guide/markup.ts`, `src/lib/seo/datiGuide.ts`, `src/components/DocumentoLanding.tsx`, `src/app/guide/`. Cambiati: `src/components/PaginaLanding.tsx`, `src/content/sito/landing.ts`, `src/lib/seo/datiStrutturati.ts`, `src/lib/seo/metadati.ts`, `src/app/sitemap.ts`, `src/content/capital.html`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.42, 27 dicembre)
- **Ogni pagina ha il suo indirizzo.** Le viste della home (#platform, #pricing…) diventano pagine vere: `/piattaforma`, `/motore` (motore e mappa insieme), `/protocollo`, `/capitale`, `/gestori`, `/dati`, `/prezzi`, `/roadmap`, `/community`, `/chi-siamo`, `/domande-frequenti`, `/documentazione`, `/termini`, `/privacy`, `/cookie`, `/disclaimer`, `/rischi`. Prima Google vedeva una pagina sola.
- **Il testo non cambia**: le pagine nascono da `capital.html` com'è, al build (`src/content/sito/landing.ts`); ogni pagina riceve la cornice (intestazione, menu, piè di pagina, modulo della beta) e le sole viste sue. Il testo di ogni vista è identico a quello di prima, verificato vista per vista.
- **Ogni pagina ha titolo, descrizione e canonical** (`src/content/sito/pagine.ts`) e i dati strutturati per Google e le AI: chi è Lyra Capital, che cos'è l'app, dove sta la pagina (`src/lib/seo/datiStrutturati.ts`). `/gestori` e `/community` sono in noindex finché non sono pronte.
- **I vecchi link funzionano**: `/#pricing`, `/#prezzi` e le altre ancore portano alla pagina giusta (`landing.js`); `/pricing`, `/team`, `/docs`, `/faq` e gli altri vecchi indirizzi portano alla pagina con un 301 (`next.config.mjs`). Un link alla pagina in cui si è riporta in cima, come prima.
- **Sitemap** con tutte le pagine da indicizzare (`src/app/sitemap.ts`).
- **Tolte** le cartelle `src/app/cookie`, `disclaimer`, `privacy`, `rischi`, `roadmap`, `termini`: non si raggiungevano (i redirect le scavalcavano) e ora andrebbero in conflitto con le pagine nuove.
- **Prove** (in locale): `npm run build` riuscito, `npm run lint` con gli stessi 3 avvisi di prima; tutte le 18 pagine rispondono 200 con la loro vista e il loro canonical; i vecchi indirizzi rispondono con il redirect; home, prezzi e motore guardati in Chrome.
- **Da fare**: estrai lo zip nella cartella del sito, cancella le sei cartelle elencate sopra, `npm run build`, pubblica. Niente sul database. Poi in Search Console: invia di nuovo la sitemap.
- File nuovi: `src/content/sito/pagine.ts`, `src/content/sito/landing.ts`, `src/components/PaginaLanding.tsx`, `src/lib/seo/datiStrutturati.ts`, `src/lib/seo/metadati.ts`, `src/app/[pagina]/page.tsx`. Cambiati: `src/app/page.tsx`, `src/app/sitemap.ts`, `next.config.mjs`, `public/landing/landing.js`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.41.6, 1° gennaio 2027)
- **La User guide** (171 pagine, erano 156) racconta l'app di oggi, fino all'aggiornamento 104. Due capitoli nuovi: «View», prima una parte di Streams, con i disegni e le loro impostazioni, il Volume Profile, gli allarmi sui prezzi, la compravendita a mano sul conto demo o con MetaTrader 5, gli indicatori che leggono le categorie di dati e i disegni a un posto fisso; e «Notes», i fogli di appunti. Nei capitoli di prima: quale parte della storia conta in un backtest, le etichette delle strategie, la leva e gli orari dei mercati nel live, le sezioni di Config, gli aggiornamenti che si installano all'avvio. 101 schermate, 11 nuove e 90 rifatte.
- **Le altre guide**, i Markdown, lo zip dell'agente e il controllo del codice non cambiano rispetto alla v4.41.5.
- **Prove** (in locale): documenti 15, controllo del codice 63, `npm run lint` senza errori, `npm run build` riuscito.
- **Da fare**: estrai lo zip nella cartella del sito, `npm run build`, pubblica **prima** di aggiornare l'app, per il controllo del codice della v4.41.5. Niente sul database. Lo zip contiene anche la v4.41.3, la v4.41.4 e la v4.41.5.
- File: `public/docs/lyra-user-guide.pdf`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.41.5, 31 dicembre)
- **La guida degli indicatori** (Markdown, 357 righe): un indicatore legge le categorie di dati (`data_series`, `data_rows`), dice ogni quanto aggiornarle in tempo reale (`refresh`) e disegna a un posto fisso del grafico (`table`, `profile`, `bar_chart`, `volume_profile`), con due esempi interi: il profilo dei volumi sulla destra e il gamma delle opzioni per strike.
- **La guida delle categorie di dati** (Markdown, 501 righe): la sezione «Real time», con `FASTEST` (quanto spesso si può chiedere a una fonte) e le istantanee, come una catena di opzioni.
- **Il controllo del codice che va nel marketplace** è quello dell'app con l'aggiornamento 104 (regole versione 6). Corretto un rifiuto sbagliato: una strategia che legge un file di una categoria condivisa con `file="VIX"` ora si pubblica.
- **Lo zip delle guide dell'agente** contiene le due guide nuove. La User guide e le guide in PDF non cambiano rispetto alla v4.41.4.
- **Prove** (in locale): documenti 15, controllo del codice 63 (sette nuove: le categorie condivise, gli indicatori con i disegni fissi, le fonti con `FASTEST`), `npm run lint` senza errori, `npm run build` riuscito.
- **Da fare**: estrai lo zip nella cartella del sito, `npm run build`, pubblica **prima** di aggiornare l'app: col sito di prima una strategia che l'app nuova accetta potrebbe essere rifiutata alla pubblicazione. Niente sul database. Lo zip contiene anche la v4.41.3 e la v4.41.4.
- File: `public/docs/agent/indicators/INDICATOR_TEMPLATE.md`, `public/docs/agent/DATA_SOURCE_TEMPLATE.md`, `public/docs/agent/strategies/GUIDE_STRATEGIE_CUSTOM.md` e `GUIDE_STRATEGIE_BLUEPRINT.md`, `public/docs/lyra-agent-guides.zip`, `public/docs/lyra-guide-strategies.pdf`, `src/content/documenti.json`, `src/lib/analisiCodice.generated.ts`, `prove/prova-verifica-codice.mjs`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.41.4, 31 dicembre)
- **«Writing strategies»** (93 pagine) e i Markdown delle strategie, in codice e a blocchi: quante barre passano prima della prima operazione di un backtest. Una strategia lo dichiara con `warmup_bars`, zero se le sue regole non leggono la storia; prima erano 300 per tutte. Gli esempi interi lo hanno.
- **Lo zip delle guide dell'agente** contiene gli stessi file. La User guide e le altre guide non cambiano, il controllo del codice neppure.
- **Prove** (in locale): documenti 15, controllo del codice 56, `npm run lint` senza errori, `npm run build` riuscito.
- **Da fare**: estrai lo zip nella cartella del sito, `npm run build`, pubblica insieme alla versione dell'app che conosce `warmup_bars` (aggiornamento 102): con una precedente una strategia che lo dichiara non si carica. Niente sul database. Lo zip contiene anche la v4.41.3.
- File: `public/docs/lyra-guide-strategies.pdf`, `public/docs/agent/strategies/GUIDE_STRATEGIE_CUSTOM.md` e `GUIDE_STRATEGIE_BLUEPRINT.md`, `public/docs/lyra-agent-guides.zip`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.41.3, 31 dicembre)
- **Un errore corretto in «Writing strategies»** e nel Markdown delle strategie in codice: `min_lookback_days`, la storia che il runner del live chiede, conta giorni a qualunque timeframe. La guida diceva barre, e l'esempio a 5 minuti ne chiedeva 300: ora 2 giorni.
- **Lo zip delle guide dell'agente** contiene lo stesso file. Le altre guide non cambiano, il controllo del codice neppure.
- **Prove** (in locale): documenti 15, controllo del codice 56, `npm run lint` senza errori, `npm run build` riuscito.
- **Da fare**: estrai lo zip nella cartella del sito, `npm run build`, pubblica. Niente sul database; non dipende dalla versione dell'app.
- File: `public/docs/lyra-guide-strategies.pdf`, `public/docs/agent/strategies/GUIDE_STRATEGIE_CUSTOM.md`, `public/docs/lyra-agent-guides.zip`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.41.2, 31 dicembre)
- **«Writing strategies»** e il Markdown delle strategie in codice: come avere un ordine d'ingresso e uno d'uscita per operazione. Nel dimensionamento di default le posizioni aperte si ritoccano quando entra un altro simbolo; chi fa operazioni separate dichiara la misura (`target_weight` con `strategy_mix_mode: explicit`).
- **Lo zip delle guide dell'agente** contiene lo stesso file. La User guide e le altre guide non cambiano, il controllo del codice neppure.
- **Prove** (in locale): documenti 15, controllo del codice 56, `npm run lint` senza errori, `npm run build` riuscito.
- **Da fare**: estrai lo zip nella cartella del sito, `npm run build`, pubblica. Niente sul database; non dipende dalla versione dell'app.
- File: `public/docs/lyra-guide-strategies.pdf`, `public/docs/agent/strategies/GUIDE_STRATEGIE_CUSTOM.md`, `public/docs/lyra-agent-guides.zip`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.41.1, 31 dicembre)
- **«Writing strategies»** (92 pagine) e i Markdown delle strategie, in codice e a blocchi: quanta storia resta fuori dai risultati di un backtest, quando una strategia può dichiarare un valore suo (`history_left_out`) e quando no; le etichette della scheda in Run backtest, con «Machine learning».
- **Lo zip delle guide dell'agente** contiene gli stessi file. La User guide e le altre guide non cambiano.
- **Il controllo del codice che va nel marketplace** è già quello dell'app di oggi: accetta una strategia che dichiara `history_left_out`, in codice e a blocchi.
- **Prove** (in locale): documenti 15, controllo del codice 56, `npm run lint` senza errori, `npm run build` riuscito.
- **Da fare**: estrai lo zip nella cartella del sito, `npm run build`, pubblica insieme alla versione dell'app che conosce `history_left_out`: con una precedente una strategia che lo dichiara non si carica. Niente sul database.
- File: `public/docs/lyra-guide-strategies.pdf`, `public/docs/agent/strategies/GUIDE_STRATEGIE_CUSTOM.md` e `GUIDE_STRATEGIE_BLUEPRINT.md`, `public/docs/lyra-agent-guides.zip`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.41, 27 dicembre)
- **Pagina Documentazione**: la User guide spiega i data feed aggiunti dall'utente (come si descrive un sito, scaricarne i dati, seguirli nella View, usarli nel live), che cosa succede chiudendo Lyra con un runner acceso, la scelta della società giusta su MetaTrader 5, i cicli di una strategia, il primo backtest senza dati. Le schermate cambiate sono rifatte.
- **«Writing strategies»** e i Markdown di strategie, indicatori e categorie di dati: l'order flow, nei backtest e nel live, può arrivare anche da un feed dell'utente.
- **Il controllo del codice che va nel marketplace** (`src/lib/analisiCodice.generated.ts`): la stessa versione dell'app di oggi. Le regole non cambiano.
- **Prove** (in locale): documenti 15, controllo del codice 55, `npm run lint` senza errori, `npm run build` riuscito.
- **Da fare**: estrai lo zip nella cartella del sito, `npm install`, `npm run build`, pubblica. Niente sul database. Lo zip è cumulativo: contiene anche v4.36–v4.40, con le cose da controllare scritte lì.
- File: `public/docs/`, `src/content/documenti.json`, `src/lib/analisiCodice.generated.ts`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.40, 24 dicembre)
- **Il logo è il busto di Talete con i capelli d'argento**, quello scelto per l'app. Nei segni piccoli (intestazione, piè di pagina, riquadro del team, card e dettagli dei piani) c'è la sola testa: un'immagine da 13 KB, `public/landing/img/lyra-testa.webp`, che la pagina scarica una volta e usa in 19 punti. Il disegno di prima stava dentro `capital.html`: tolto, la pagina pesa 15 KB in meno.
- **Le icone**: `src/app/icon.svg`, `icon.png`, `icon1.png` e `favicon.ico` con la testa, perché nelle schede e nei risultati di Google si vedono a 16–32 pixel; `apple-icon.png` con il busto intero. In `public/`: `logo.svg` (la testa), `logo-lyra.png` e `lyra-logo-bianco-su-blu.png` (il busto).
- **Le schermate dell'app**: 15 immagini, nelle due lingue, con il logo nuovo nella barra. Il resto dell'immagine è lo stesso.
- **Pagine interne** (`darkTheme.css`, `landing.css`): tolto il filtro che sui fondi scuri rendeva bianco il logo; andava bene per il primo, che era di un colore solo.
- **Pagina Documentazione**: i PDF hanno il logo nuovo in copertina e nelle figure. «Writing strategies» (91 pagine) è allineata alla guida dell'app, corretta il 23 dicembre dopo l'uscita della v4.39: le barre intraday, i timeframe aggiuntivi e gli indicatori tenuti in memoria. Lo stesso per il Markdown e per lo zip delle guide.
- **Prove** (in locale): documenti 15, catalogo 22, `npm run lint` senza errori, `npm run build` riuscito; la home guardata in Chrome nei due temi, al computer e al telefono.
- **Da fare**: estrai lo zip nella cartella del sito, `npm install`, `npm run build`, pubblica. Niente sul database. Google e i browser tengono in memoria l'icona di prima: può volerci qualche giorno. Lo zip è cumulativo: contiene anche v4.36–v4.39, con le cose da controllare scritte lì.
- File: `src/content/capital.html`, `capital.css`, `darkTheme.css`, `landing.css`, `documenti.json`; le icone in `src/app/`; in `public/`: `logo.svg`, `logo-lyra.png`, `lyra-logo-bianco-su-blu.png`, `landing/img/*.webp`, `docs/`; `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.39, 23 dicembre)
- **Il sito passa a Next.js 16** (16.5.3, da 14.2.5) e a React 19. La 14 non riceve più correzioni: `npm audit` contava 15 librerie con vulnerabilità note, 2 critiche; ora nessuna.
- **La posta** usa nodemailer 10 (da 6). Non la 11, uscita ieri: rifiuta gli indirizzi scritti in modo irregolare, e un `EMAIL_FROM` così fermerebbe tutte le email.
- **Le pagine sono le stesse**: 535 risposte confrontate prima e dopo (pagine, redirect, icone, documenti, rotte senza account), stessi codici e stesso testo; undici schermate identiche. Il codice cambia solo dove Next 16 lo chiede: `searchParams` si attende (`/marketplace`, `/subscription/thank-you`) e le opzioni di Pyodide in `next.config.mjs` hanno il nome nuovo.
- **`npm run lint`** usa ESLint con `eslint.config.mjs` (`next lint` non esiste più): `.eslintrc.json` si può cancellare.
- **Prove** (in locale, con un Postgres di prova): tutte quelle di `prove/`, con gli stessi numeri della v4.38; le stesse anche sul server con i soli file che la build porta nelle funzioni, come su Vercel. `npm run build` riuscito.
- **Node.js 22 anche su Vercel**: lo chiede `engines` in `package.json`, che vince sull'impostazione del progetto. È la versione con cui il sito è stato provato; la 20, Vercel l'ha tolta a ottobre.
- **Da fare**: sul computer serve Node.js 22.13 o successivo. Estrai lo zip nella cartella del sito, `npm install`, `npm run build`, pubblica. Niente sul database. Lo zip è cumulativo: contiene anche v4.36–v4.38, con le cose da controllare scritte lì.
- File: `package.json`, `package-lock.json`, `next.config.mjs`, `tsconfig.json`, `eslint.config.mjs` (nuovo), `src/app/marketplace/page.tsx`, `src/app/subscription/thank-you/page.tsx`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.38, 23 dicembre)
- **Un'app modificata non ottiene più ciò che non ha pagato.** Il token è di chi usa l'app: ogni controllo fatto solo lì si saltava chiamando le rotte a mano. Ora li fa il sito:
  - **il codice dei prodotti a pagamento** (`src/lib/accessoArtefatto.ts`) esce solo verso l'autore, chi ha la licenza attiva, chi l'ha preso quando era gratuito e chi amministra. Agli altri la scheda arriva con i soli nomi dei file;
  - **gli acquisti** li registra il sito (`src/lib/acquistiGratuiti.ts`): dall'app si prendono i gratuiti, e «pagato» lo scrive solo l'avviso di Stripe. Un rimborso non si riapre più dalla riconciliazione, due avvisi dello stesso incasso ne registrano uno, il download si conta una volta per account, un prodotto che qualcuno ha preso non si cancella (si ritira);
  - **i dati degli altri**: ogni query di `appQueries.json` porta la sua regola (`src/lib/elencoQuery.ts`, `src/lib/identitaQuery.ts`): l'identità dal token, la riga che dev'essere di chi chiede, la riserva al team. Senza una regola non si esegue;
  - **i limiti d'uso di un account** (`src/lib/quote.ts`, su `src/lib/limiti.ts`): 600 chiamate al minuto e 40.000 al giorno, il peso e il numero delle scritture per tabella, 40 MB al giorno, 10 email all'ora. Oltre, 429 con quanto aspettare. Valgono su ogni rotta con il token, che ora passa da `accountDi` (`src/lib/rotteApp.ts`).
- **Ci si iscrive solo con il codice per email** (`/api/app/verify`, come fa l'app): la strada diretta di `/api/app/account` creava account con indirizzi di altri. 30 codici all'ora per connessione.
- **Il pacchetto cifrato** vuole sempre il computer (`device`), e quello di un gratuito nascosto o ritirato arriva solo a chi l'aveva già preso.
- **Lo schema** (`/api/app/schema`) non tocca le tabelle quando è già a posto. Il messaggio dei troppi tentativi, che l'app mostra all'accesso, è in inglese come il resto.
- **Prove** (in locale, con un Postgres di prova): la nuova `prove/prova-client-modificato.mjs` (71 controlli: i tentativi falliscono, gli usi legittimi passano; sulla v4.37 ne falliscono 40) e tutte le altre: abbonamenti 33, allineamento 26, assistenza 43, beta 63, candidature 48, catalogo 40, documenti 15, email 24, pannello 32, raccolta 40, rimborsi 77, vendite 8, verifica del codice 55. `npm run build` riuscito.
- **Da fare**: niente a mano sul database. Il sito si pubblica **prima** dell'app; le copie già installate continuano a funzionare. Su Vercel vanno controllate due variabili: `APP_TOKEN_SECRET` presente e diversa da `DASHBOARD_API_SECRET`, `DASHBOARD_QUERY_DISABLED=1`. Lo zip è cumulativo: contiene anche v4.36 e v4.37. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File nuovi: `src/lib/accessoArtefatto.ts`, `acquistiGratuiti.ts`, `elencoQuery.ts`, `eseguiQuery.ts`, `identitaQuery.ts`, `quote.ts`, `prove/prova-client-modificato.mjs`, `prove/sql/marketplace.sql`. Cambiati: `src/lib/limiti.ts`, `marketplace.ts`, `rotteApp.ts`, `appToken.ts`, `pannello.ts`, `supporto.ts`, `appQueries.json`; le rotte di `src/app/api/app/`, `src/app/api/market/` e `src/app/api/beta`; `prove/prova-pannello.mjs`, `prove/prova-verifica-codice.mjs`.

## Modifiche precedenti (v4.37, 23 dicembre)
- **Il Mac non è più fra i sistemi supportati**: tolto dalla home (pillola «Windows · Linux», la parola che cambia nel titolo ora è «computer → PC»), dalle due FAQ sui sistemi, da quella sui broker e dalla scheda GitHub (`src/content/capital.html`).
- **User guide** (`public/docs/lyra-user-guide.pdf`): tolti la cartella, le scorciatoie e le note per macOS.
- Lo zip è cumulativo: contiene anche la v4.36.

## Modifiche precedenti (v4.36, 23 dicembre)
- **Il logo è il ritratto di Talete**, come nell'app: intestazione, menu, piè di pagina, card dei piani, icona della scheda del browser (`src/app/icon.svg`, `icon.png`, `icon1.png`, `apple-icon.png`, `favicon.ico`) e le copie in `public/` (`logo.svg`, usata dalle pagine interne, `logo-lyra.png`, `lyra-logo-bianco-su-blu.png`). Il disegno è lo sprite `#lyra-mark` in `capital.html`, con i suoi colori.
- **Le schermate dell'app rifatte** con lo stile nuovo: tutte quelle della home e di Piattaforma, più View e Asset universe (`public/landing/img/*.webp`). L'interfaccia è in inglese in tutte e due le lingue del sito, come l'app.
- **Testi corretti dove l'app è cambiata**: ordini solo su MetaTrader 5, su conti netting e hedging, e Interactive Brokers «in arrivo» (home, Piattaforma, FAQ, Roadmap); barre da un secondo al giornaliero; dati anche da dxFeed; l'agente che scrive ogni tipo di artefatto, comprese le categorie di dati con la loro fonte; le candidature che si propongono già dall'app; l'evoluzione genetica fra i modi di scrivere una strategia.
- **Nuove sezioni**: in Piattaforma «Il mercato sul grafico» (candele da un secondo, order flow, tempo reale con Finnhub e dxFeed, il Download), in Dati «Asset universe».
- **Tolte due frasi non vere**: «nessuna strategia che passa dai nostri server» (con la raccolta accesa da Admin non lo è) e «12 strategie pronte» (nell'app la libreria nasce nascosta): ora «14 + 7 pesature e overlay, più una libreria di strategie da cui partire».
- **Il controllo del codice** è quello dell'app di oggi (regole versione 5: i nomi inglesi dell'SDK, le fonti delle categorie, le market rules): `src/lib/analisiCodice.generated.ts`. **Il sito va pubblicato insieme all'app**: con quello di prima un artefatto scritto con i nomi nuovi verrebbe rifiutato.
- **Pagina Documentazione** aggiornata: User guide (149 pagine, tutte le figure nuove), Writing strategies (95), overlays (9), weight modes (9), metrics (14), i Markdown dell'agente e lo zip.
- **Prove** (in locale): tutte e tredici quelle di `prove/`, con un Postgres di prova: documenti 15, catalogo 22, verifica del codice 56 (la copia dell'analisi è quella dell'app), assistenza 43, rimborsi 77, raccolta 40, candidature 48, beta 63, email 24, abbonamenti 33, allineamento 26, pannello 32, vendite 8. `npm run build` riuscito; le pagine guardate in Chrome nei due temi, al computer e al telefono.
- **Da fare**: niente a mano sul database: i due tipi nuovi del marketplace li aggiunge lo schema alla prima chiamata dell'app (`/api/app/schema`). Lo zip è cumulativo. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- **Da decidere**: la privacy policy non descrive la raccolta delle strategie né le candidature. Finché un legale non la rivede, l'interruttore «Collected from the app» resta spento.
- File: `src/content/capital.html`, `src/content/capital.css`, `src/content/documenti.json`, `src/lib/analisiCodice.generated.ts`, `src/app/icon*`, `src/app/apple-icon.png`, `src/app/favicon.ico`, `public/landing/img/…`, `public/logo.svg`, `public/logo-lyra.png`, `public/lyra-logo-bianco-su-blu.png`, `public/docs/…`, `prove/prova-verifica-codice.mjs`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.35, dal 4 al 10 dicembre)
- **Parole chiave e marchio sobri** (4 dicembre): le parole in evidenza nel carattere del testo, nel verde dell'accento; «LYRA CAPITAL» in Inter maiuscolo spaziato. Caveat e Kaushan Script non si caricano più.
- **Categorie di dati e market rules nel marketplace** (10 dicembre): due tipi in più nello schema, l'analisi del codice con il profilo delle fonti, le tre guide in più fra i Markdown dell'agente.
- **Documentazione** (9 e 10 dicembre): User guide e guide degli artefatti nel nuovo stile.

## Modifiche precedenti (v4.34, 28 novembre)
- **User guide aggiornata** con l'aggiornamento 60 dell'app (`public/docs/lyra-user-guide.pdf`, 123 pagine): nella View «Markets in real time», i mercati mentre scambiano (azioni americane, cambi e cripto da Finnhub, con la chiave dell'utente) dalle candele di un secondo in su, con la scelta fra dati scaricati e tempo reale nella barra in alto, l'elenco degli strumenti di Finnhub, il replay e il resto della View, e due figure; in Settings › Data la card della chiave di Finnhub, con una figura. `documenti.json` porta pagine e dimensione nuove.
- **Nessun testo del sito da cambiare**: il «real-time con licenza di borsa» del Quant (dal 2032) è un'altra cosa, dati per uso business; quello dell'app è la chiave personale e gratuita di Finnhub, per guardare i grafici, e la strategia non lo usa.
- **Prove** (in locale): `node prove/prova-documenti.mjs` 15/15.
- **Da fare**: niente sul database. Lo zip è cumulativo: contiene anche v4.26–v4.33, se non sono ancora pubblicate. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `public/docs/lyra-user-guide.pdf`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.33, 27 novembre)
- **User guide aggiornata** con l'aggiornamento 59 dell'app (`public/docs/lyra-user-guide.pdf`, 120 pagine): nella View «The Volume Profile», lo strumento che oltre alle zone di supporto e resistenza disegna il volume scambiato a ogni prezzo e il POC, con una figura nuova; in Studio › AI agent la chat a tutto schermo (il pulsante con i quattro angoli, Esc), con le due figure della chat rifatte. `documenti.json` porta pagine e dimensione nuove.
- **Prove** (in locale): `node prove/prova-documenti.mjs` 15/15.
- **Da fare**: niente sul database. Lo zip è cumulativo: contiene anche v4.26–v4.32, se non sono ancora pubblicate. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `public/docs/lyra-user-guide.pdf`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.32, 27 novembre)
- **User guide aggiornata** con l'aggiornamento 58 dell'app (`public/docs/lyra-user-guide.pdf`, 118 pagine): in Studio › Genetics, le mutazioni guidate dall'agente usano un modello installato in Ollama, e l'elenco dei modelli arriva un attimo dopo la pagina («Looking for local models…» finché non arriva, «No local model found» se Ollama è spento). `documenti.json` porta il peso nuovo.
- **Prove** (in locale): `node prove/prova-documenti.mjs` 15/15.
- **Da fare**: niente sul database. Lo zip è cumulativo: contiene anche v4.26–v4.31, se non sono ancora pubblicate. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `public/docs/lyra-user-guide.pdf`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.31, 26 novembre)
- **User guide aggiornata** con l'aggiornamento 57 dell'app (`public/docs/lyra-user-guide.pdf`, 118 pagine): in Studio › Genetics, mentre la pagina carica, lo spazio a destra mostra l'albero che si accende dalla radice e la riga di ciò che sta arrivando (i mattoni, poi le strategie evolute). `documenti.json` porta il peso nuovo.
- **Prove** (in locale): `node prove/prova-documenti.mjs` 15/15.
- **Da fare**: niente sul database. Lo zip è cumulativo: contiene anche v4.26–v4.30, se non sono ancora pubblicate. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `public/docs/lyra-user-guide.pdf`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.30, 26 novembre)
- **Documenti aggiornati** con l'aggiornamento 56 dell'app: il replay della View resta allo stesso momento cambiando timeframe, asset o strategia, senza mostrare ciò che non è ancora successo. La User guide (`public/docs/lyra-user-guide.pdf`, 118 pagine), nella View, riscrive «Trading by hand in the replay»:
  - «One moment, every chart»: la candela in formazione (fermi alle 10:37 sul minuto, l'ora delle 10:00 con i soli primi 37 minuti), costruita dalle candele più fini e nascosta senza di loro, con una figura nuova;
  - avanti che completa la candela in formazione, indicatori e confronti con il valore a quel momento, i disegni della strategia fermi all'ultima candela completa;
  - «Trading»: una posizione per asset, misurata sul grafico su cui è stata aperta.
- «From your trades to a strategy» dice che ogni asset va all'agente come un replay a sé, sul timeframe più fine a cui vi si è operato. La guida delle strategie, in «In the View», dice che sulla candela in formazione i disegni aspettano la chiusura (PDF *Writing strategies*, Markdown `strategies/GUIDE_STRATEGIE_CUSTOM.md`, zip dei Markdown). `documenti.json` porta pagine, dimensioni e righe nuove.
- **Prove** (in locale): `node prove/prova-documenti.mjs` 15/15.
- **Da fare**: niente sul database. Lo zip è cumulativo: contiene anche v4.26–v4.29, se non sono ancora pubblicate. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `public/docs/lyra-user-guide.pdf`, `public/docs/lyra-guide-strategies.pdf`, `public/docs/agent/strategies/GUIDE_STRATEGIE_CUSTOM.md`, `public/docs/lyra-agent-guides.zip`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.29, 26 novembre)
- **Documenti aggiornati** con l'aggiornamento 55 dell'app: «Save debug data» si accende solo con «Keep the data the live downloads», perché la View disegna i dati di debug sulle barre del live. La User guide, nella pagina Data («The data of the live runners»), spiega:
  - perché il debug vuole i dati del live tenuti;
  - che spegnerli spegne anche il debug;
  - che riaccenderli lascia il debug spento finché non lo si sceglie;
  - che un runner partito senza tenerli registra dal suo prossimo avvio.
- La guida delle strategie, nelle «Three rules» dei disegni, dice la stessa cosa (PDF *Writing strategies*, Markdown `strategies/GUIDE_STRATEGIE_CUSTOM.md`, zip dei Markdown). `documenti.json` porta dimensioni e righe nuove.
- **Prove** (in locale): `node prove/prova-documenti.mjs` 15/15.
- **Da fare**: niente sul database. Lo zip è cumulativo: contiene anche v4.26–v4.28, se non sono ancora pubblicate. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `public/docs/lyra-user-guide.pdf`, `public/docs/lyra-guide-strategies.pdf`, `public/docs/agent/strategies/GUIDE_STRATEGIE_CUSTOM.md`, `public/docs/lyra-agent-guides.zip`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.28, 26 novembre)
- **User guide aggiornata** con l'aggiornamento 54 dell'app (`public/docs/lyra-user-guide.pdf`, 117 pagine): nella Overview «Computed once», i numeri di un progetto si calcolano una volta e si tengono finché il progetto, i suoi stream, i dati o il codice che usa non cambiano; nella View «While it loads», i tre pallini del caricamento. `documenti.json` porta pagine e peso nuovi.
- **Prove** (in locale): `node prove/prova-documenti.mjs` 15/15.
- **Da fare**: niente sul database. Lo zip è cumulativo (contiene anche v4.26 e v4.27). Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `public/docs/lyra-user-guide.pdf`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.27, 26 novembre)
- **Documenti aggiornati** con l'aggiornamento 53 dell'app (un titolo che smette di quotare: il backtest chiude la posizione alla sua ultima chiusura). La guida delle strategie ha la sezione «Delisted assets and index membership»: che cosa fa il motore quando una serie finisce, l'appartenenza a un indice letta da una categoria di dati, l'uscita dall'indice affidata alla strategia con un `flat_signal`. È nel PDF *Writing strategies* e nel Markdown `strategies/GUIDE_STRATEGIE_CUSTOM.md` (anche nello zip dei Markdown). La User guide ha la nota «Stocks that stopped trading» nella pagina Data. `documenti.json` porta le nuove dimensioni e righe.
- **Prove** (in locale): `node prove/prova-documenti.mjs` 15/15, `node prove/prova-catalogo.mjs` 22/22; in Chromium sul sito compilato le stesse 38 verifiche della v4.26, al computer in scuro e in chiaro e al telefono.
- **Da fare**: niente sul database. Lo zip è cumulativo: contiene anche la v4.26, se non è ancora pubblicata. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `public/docs/lyra-user-guide.pdf`, `public/docs/lyra-guide-strategies.pdf`, `public/docs/agent/strategies/GUIDE_STRATEGIE_CUSTOM.md`, `public/docs/lyra-agent-guides.zip`, `src/content/documenti.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.26, 26 novembre)
- **Pagina Documentazione** (`#docs`, anche `/documentazione`): una pagina interna come le altre, solo per scaricare i documenti. Tre sezioni:
  - **User guide**, il manuale dell'app: «Scarica la User guide» oppure «Aprila nel browser» (si apre prima di essere scaricata tutta), con pagine e peso;
  - **Le guide degli artefatti**: quattro PDF nuovi, *Writing strategies*, *Writing overlays*, *Writing weight modes*, *Writing metrics*. Sono le guide che l'agente legge prima di scrivere un artefatto, impaginate come la User guide e in inglese come i Markdown da cui sono generate. La guida delle strategie ha due parti, il codice e i blueprint;
  - **Gli originali dei Markdown** che l'agente legge, otto: per ciascuno la cartella in cui sta dentro la cartella di Lyra (per esempio `strategies/GUIDE_STRATEGIE_CUSTOM.md`), a che cosa serve, righe, peso e «Scarica», che salva il file con il suo nome. In fondo «Scarica tutti e 8 (zip)», con le cartelle: estratto nella cartella di Lyra rimette ogni file al suo posto, e la pagina avverte che sostituisce anche quelli cambiati apposta. Una nota dice che sono i file dell'ultima versione dell'app.
- **Footer › Documentazione** apre la pagina (prima apriva direttamente il PDF), e la pagina è anche nel menu, dopo FAQ. `/documentazione` e `/docs` portano alla pagina (`next.config.mjs`), come `#documentazione` (gli indirizzi italiani di `landing.js`); `/docs/<file>` resta il file. In `LYRA_CONFIG` non c'è più `docs`: serviva solo a quel link.
- **Come si aggiorna.** I file stanno in `public/docs` (i PDF, `agent/` con i Markdown nelle loro cartelle, lo zip) e l'elenco in `src/content/documenti.json`: li scrive il repository della documentazione con `make sito APP=<app> SITO=<sito>`, che prende i Markdown dall'elenco dell'agente (`dashboard/agent_guide.py`), quindi una guida nuova dell'agente entra nella pagina alla prossima esportazione. A build-time `src/content/documenti.ts` riempie i quattro segnaposto `<!--@DOC-…-->` della pagina in `capital.html`, come `prezzi.ts` riempie i prezzi; un file dell'elenco che non c'è in `public/` ferma la build e dice quale.
- **User guide aggiornata** (`public/docs/lyra-user-guide.pdf`, 115 pagine, ottimizzata per il web).
- **Elenco delle query dell'app** (`src/lib/appQueries.json`): la copia del sito non aveva le due query dell'app del 20 novembre (la vetrina del marketplace legge dati ausiliari ed equity degli artefatti; l'elenco dei venditori con i pagamenti attivi), consegnate allora in un altro zip. Ora ci sono: 95 query, quelle delle versioni precedenti restano valide. Senza, l'app riceve un rifiuto proprio su quelle due.
- **Prove** (in locale, non fanno parte della consegna): `node prove/prova-documenti.mjs` 15/15 (numeri all'italiana, ogni file dell'elenco in `public/` con la sua dimensione e il suo link, i Markdown con il loro nome, piè di pagina e menu, la build che si ferma per un file mancante, un segnaposto doppio o assente, un file fuori da `/docs/`, testi che entrano come testo); `node prove/prova-catalogo.mjs` 22/22. In Chromium sul sito compilato 38 verifiche, al computer in scuro e in chiaro e al telefono: la pagina con `#docs` e il suo titolo, ogni file con il suo link, ogni file risponde con la dimensione dell'elenco, il Markdown scaricato ha il suo nome e il contenuto dell'originale, piè di pagina e menu, `#documentazione` e `/documentazione`, niente scorre di lato, i percorsi lunghi vanno a capo dopo «/» e «_», nessun errore nella console.
- **Da fare**: niente sul database. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `src/content/documenti.ts`, `src/content/documenti.json`, `public/docs/lyra-guide-strategies.pdf`, `public/docs/lyra-guide-overlays.pdf`, `public/docs/lyra-guide-weight-modes.pdf`, `public/docs/lyra-guide-metrics.pdf`, `public/docs/lyra-agent-guides.zip`, `public/docs/agent/…` (8 Markdown), `prove/prova-documenti.mjs` (nuovi); `src/content/capital.html`, `src/content/capital.css`, `src/content/capital.ts`, `public/landing/landing.js`, `next.config.mjs`, `public/docs/lyra-user-guide.pdf`, `src/lib/appQueries.json`, `MODIFICHE_SITO.md`.

## Modifiche precedenti (v4.25, 17 novembre)
- **Desk: le demo per studi e società sono «in arrivo».** I bottoni che portavano al modulo per le aziende (non quello della beta) restano al loro posto ma **spenti**: «Richiedi demo» sulla scheda del Desk (home › Piani), «Richiedi demo» in fondo alla colonna Desk della tabella (pagina Prezzi) e «Richiedi una demo» nel riquadro dei dettagli del Desk.
  - Niente link, cursore «non consentito», nessun effetto al passaggio; il bottone è attenuato (sulla scheda) o solo contornato (tabella e riquadro), in chiaro e in scuro.
  - **Al passaggio del mouse e al focus da tastiera** compare **«Coming soon»**, una pillola nel verde del nastro delle card DARWIN con la freccia verso il bottone: sulla scheda sta sotto il bottone, per non coprire il prezzo; nella tabella e nel riquadro sopra. Esc la chiude.
  - **Sul telefono**, dove l'hover non c'è, il tocco trasforma per un paio di secondi il bottone stesso in «Coming soon», senza coprire niente intorno.
  - Per chi usa un lettore di schermo: bottone «non disponibile», con la descrizione «Coming soon». Si raggiunge con Tab (`aria-disabled`, non `disabled`).
- **Il riquadro della demo nei dettagli del Desk** ha l'etichetta «In arrivo» (la stessa della Roadmap) e dice «Le richieste di demo per studi e società aprono a breve; intanto potete scriverci:» con l'indirizzo commerciale. L'indirizzo è `email_desk` in `LYRA_CONFIG` (in cima a `public/landing/landing.js`): è ancora vuoto, quindi si vede il segnaposto «da completare · email commerciale», come prima. Il modulo (nome, studio, email, persone) c'è ancora, nascosto.
- Un indirizzo con `#desk-demo` apre ancora i dettagli del Desk sul riquadro.
- **Stessa cosa nell'app** (zip dell'app di oggi): in *Account › My subscription* «Request a demo» del Desk è spento e dice «Coming soon».
- **User guide aggiornata** (`public/docs/lyra-user-guide.pdf`, ottimizzata per il web): il capitolo sull'account dice che le demo del Desk aprono più avanti, con la figura dei piani nuova.
- **Per aprire le demo**, quando il modulo sarà collegato a un sistema di contatto (oggi è un'anteprima: all'invio dice «il modulo verrà collegato…»): in `capital.html` i bottoni della scheda e della tabella tornano link a `#desk-demo` (togliendo `presto`, `aria-disabled`, `aria-describedby`, `data-presto` e i due span), dal riquadro si tolgono la classe `pd-presto`, il bottone spento e `hidden` dal modulo; nell'app `DEMO_APERTA = true` in `dashboard/static/js/v2-subscription.js`. La classe `.presto` e lo script `[data-presto]` servono anche per altri bottoni «in arrivo».
- **Prove** (in locale, non fanno parte della consegna): `node prove/prova-catalogo.mjs` 22/22; in Chromium sul sito compilato 50 verifiche: niente più link a `#desk-demo`; per ciascun bottone, in chiaro e in scuro, messaggio nascosto a riposo e visibile al passaggio, cursore, nome e descrizione per i lettori di schermo; il clic non cambia pagina né apre i dettagli; Tab, Esc e Invio; al telefono il tocco, il messaggio dentro il bottone e il suo spegnersi; `/#desk-demo`; nessun errore nella console.
- **Da fare**: niente sul database. Estrai lo zip nella cartella del sito, `npm run build`, pubblica.
- File: `src/content/capital.html`, `src/content/capital.css`, `public/landing/landing.js`, `public/docs/lyra-user-guide.pdf`. Lo zip comprende anche i file della v4.24, v4.23 e v4.22 nella versione attuale (identici, salvo questi).

## Modifiche precedenti (v4.24, 17 novembre)
- **Beta: gli account li crea il sistema.** Ogni richiesta dal modulo «Entra nella beta» crea l'account di quell'indirizzo, con una password generata a caso: 16 caratteri in quattro gruppi (`Abcd-2efG-h3Jk-Lm4n`), con maiuscole, minuscole e cifre, senza i caratteri che si confondono (0/O, 1/l/I). Rispetta le regole delle password dell'app (almeno 8 caratteri). Chi aveva già un account lo tiene, con la sua password: viene solo ammesso.
- **Limite di 405 account con la beta attiva.** Conta tutti gli account del database, non solo quelli della beta: serve a contenere il caso peggiore di richieste al database. Raggiunto il limite, le richieste dal sito restano in **lista d'attesa**, senza account, e il modulo lo dice. Il limite si cambia dal pannello Admin dell'app; da lì l'amministratore aggiunge account **anche oltre il limite**. Con la beta spenta il limite non vale.
- **Con la beta attiva nessuno crea un account da sé**: chiuse l'iscrizione diretta, quella con codice (alla richiesta e alla conferma, anche per chi ha chiesto l'accesso: il suo account lo crea il sistema) e l'accesso con Google per chi non ha ancora un account. Il recupero della password non crea più account e non spedisce nulla agli indirizzi senza account (risponde comunque «inviato»: non si scopre chi è registrato). Codice nuovo `beta_iscrizioni_chiuse`; `beta_in_lista` per chi è in lista d'attesa.
- **«Invite all» dà inizio alla beta** (pannello Admin dell'app, scheda *Beta access*, con accanto il campo del link per scaricare l'app). A ogni account va un'email con il link, l'indirizzo e la prima password, in italiano con una parte in inglese; chi aveva già un account riceve il link e l'indicazione di entrare con la sua password. Dal primo «Invite all» in poi gli account nuovi — dal modulo o dal pannello — ricevono l'invito appena nascono.
  - Gli inviti partono a lotti di 8 (un lotto sta nel tempo di una funzione del sito) e il pannello li chiede uno dopo l'altro mostrando l'avanzamento. Le righe si prenotano prima di spedire: due pannelli aperti insieme non mandano due volte la stessa email.
  - Un indirizzo che il server di posta rifiuta non ferma gli altri: resta segnato con il motivo e si ritenta con «Retry failed» o con «Resend» sulla sua riga. Tre rifiuti di fila fermano il giro: è la posta, non gli indirizzi.
  - «Send me a preview» manda l'email all'amministratore, con credenziali d'esempio.
- **Primo accesso**: con la password dell'email il login non rilascia il token ma un passaggio di trenta minuti; l'app chiede una password nuova (`POST /api/app/login/password`) e solo allora si entra. Da quel momento la password dell'email non vale più. Finché non è cambiata, la prima password è conservata **cifrata** (AES-256-GCM, chiave derivata da `APP_TOKEN_SECRET`): serve a rimandare l'invito con le stesse credenziali.
- **Modulo della beta sulla home**: campo nascosto contro i programmi automatici, al massimo 6 richieste l'ora per indirizzo IP, controllo che il dominio riceva posta. Dopo l'invio dice cosa è successo: «Sei dentro» (con l'invito già spedito se la beta è iniziata), «Ci sei già», «Posti esauriti» (lista d'attesa).
- **Le richieste raccolte finora**: alla prima chiamata dopo la pubblicazione il sito crea gli account per le richieste già nel database e per gli indirizzi già aggiunti dal pannello, in ordine di arrivo e fino al limite (tabella nuova `"BetaAccount"`, creata da sola: **nessun file SQL da eseguire**).
- **Marketplace**: l'elenco delle query che l'app può chiedere (`src/lib/appQueries.json`) comprende le due nuove dell'app 17 novembre: la vetrina legge le **categorie di dati ausiliari** di ogni artefatto (`details.datiAusiliari`) e l'autore le completa sui propri artefatti pubblicati prima. Le query delle versioni precedenti restano valide: le app già installate continuano a funzionare.
- **User guide aggiornata** (`public/docs/lyra-user-guide.pdf`, 60 pagine, ottimizzata per il web): il primo accesso della beta con la password dell'invito, l'esportazione dei risultati in Excel o CSV, i dati ausiliari degli artefatti nel marketplace.
- **Prove**: `PROVA_PG=… node prove/prova-beta.mjs` (59 verifiche: richieste di prima, limite e lista d'attesa, campo nascosto e limite per IP, iscrizioni chiuse, aggiunte oltre il limite, inviti a lotti anche falliti, invito immediato dopo l'inizio, prima password, rimozione, richieste simultanee al limite, beta spenta) e `prove/prova-catalogo.mjs` (39). Dall'app, contro questo sito: `tests/prova_beta_accesso.py` (44) e `tests/prova_permessi_marketplace.py` (52). Tutte verdi.
- **Da fare**:
  1. **pubblicare il sito prima dell'app** (l'app nuova chiede le query nuove; il sito nuovo accetta anche quelle vecchie);
  2. la posta è quella dei codici di verifica (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` nelle variabili di Vercel): se i codici arrivano, arrivano anche gli inviti. Senza, il pannello lo dice e «Invite all» resta spento;
  3. nell'app: *Admin › Beta access* → incolla il link dell'eseguibile → *Save* → *Send me a preview* → controlla l'email → *Invite all*.
- File: `src/lib/betaAccount.ts` (nuovo), `src/lib/beta.ts`, `src/lib/mailer.ts`, `src/lib/appQueries.json`, `src/app/api/beta/route.ts`, `src/app/api/dashboard/beta/route.ts`, `src/app/api/app/login/route.ts`, `src/app/api/app/login/password/route.ts` (nuovo), `src/app/api/app/account/route.ts`, `src/app/api/app/security/route.ts`, `src/app/api/app/verify/route.ts`, `src/app/api/app/google/route.ts`, `src/app/api/app/google/scambio/route.ts`, `src/content/capital.html`, `src/content/capital.css`, `public/landing/landing.js`, `public/docs/lyra-user-guide.pdf`, `prove/prova-beta.mjs` (nuovo), `prove/sql/utenti.sql` (nuovo), `MODIFICHE_SITO.md`; dalla v4.23 e dalla v4.22 i loro file, nella versione attuale.

## Modifiche precedenti (v4.23, 16 novembre)
- **I piani dell'app ora sono sempre quelli della pagina Prezzi, senza passaggi a mano.** In *Account › My subscription* l'app mostrava ancora Author, Studio e Desk a 9/19/39 € (90/190/390 € l'anno): il file `marketplace_abbonamenti.sql` della v4.22 andava eseguito a mano sul Postgres del sito, e il database era rimasto al catalogo vecchio. Ora:
  - **un solo catalogo**: nomi, prezzi, frasi e voci dei quattro piani stanno in `src/lib/catalogo.ts`;
  - **il database si allinea da solo** (`src/lib/allineaCatalogo.ts`): alla prima richiesta dopo la pubblicazione (l'app che apre My subscription, il checkout, il webhook o il pannello) il sito confronta la tabella dei piani con il catalogo e, se differisce, in una sola transazione completa lo schema (colonne della prova, livelli da 0 a 4), sposta Desk dal livello 3 al 4 con abbonati e storico dei pagamenti, scrive i quattro piani e annota l'impronta del catalogo. Più istanze che partono insieme si mettono in fila (lucchetto di Postgres); se il database ha già il catalogo non scrive nulla; se rifiuta, i piani si leggono come sono, l'errore va al pannello e si riprova dopo un minuto;
  - **la pagina Prezzi prende i numeri dallo stesso catalogo**: in `capital.html` i prezzi sono segnaposto che `src/content/prezzi.ts` riempie durante la build. Le frasi che dipendono dai prezzi («10 mesi su 12», «2 mesi gratis», «tre volte il Pro», gli sconti, le quote, i 5 posti di Desk, la prova di 2 mesi) sono controllate: se un prezzo nuovo le rende false, `npm run build` si ferma e dice quale frase cambiare. La pagina pubblicata è identica a quella di prima, carattere per carattere;
  - **i prezzi non si cambiano più dal pannello Admin**: la scheda *Subscription plans* dell'app li mostra in sola lettura con lo stato dell'allineamento; `POST /api/dashboard/piani` risponde 410 e spiega dove cambiarli. Per cambiare un prezzo: `src/lib/catalogo.ts` (e, se la build lo chiede, la frase in `capital.html`), poi build e pubblicazione: pagina, database, app e checkout cambiano insieme. Gli abbonamenti già in corso tengono il prezzo con cui sono nati;
  - i messaggi d'errore che dicevano di eseguire il file SQL ora dicono perché lo schema manca (l'ultimo errore dell'allineamento).
- **Prove** (cartella nuova `prove/`): `node prove/prova-catalogo.mjs` controlla pagina e catalogo; con `PROVA_PG=postgres://utente@localhost:5432/postgres` (un Postgres locale su cui si possono creare database, **non** quello del sito) anche l'allineamento: database com'era in produzione, database vuoto, seconda istanza, prezzo cambiato a mano, tre istanze insieme, database che rifiuta. 39 controlli, tutti verdi.
- **User guide aggiornata**: `public/docs/lyra-user-guide.pdf` (Footer › Documentazione) è la versione attuale del manuale dell'app, 57 pagine invece di 44: comprende le funzioni arrivate dopo l'11 novembre (stream ed ensemble con le stesse parti, metriche da scegliere, dati del live e pulizia della cartella temporanea). Ottimizzata per il web come la precedente.
- **Lo zip comprende anche i file della v4.22**, nella versione attuale: se la v4.22 non era stata pubblicata, estrarre questo zip la porta con sé; se lo era, quei file sono identici o aggiornati.
- **Da fare**: niente sul database. Estrai lo zip nella cartella del sito, `npm run build`, pubblica. Alla prima apertura di My subscription l'app mostra Pro (49 €/mese, 490 €/anno), Professional (149/1.490), Quant (da 200/2.000) e Desk (8.000 €/anno). Per controllare: nell'app, *Admin › Subscription plans* deve dire «Same plans and prices as the site's Pricing page».
- File: `src/lib/catalogo.ts`, `src/lib/allineaCatalogo.ts`, `src/content/prezzi.ts` (nuovi), `src/content/capital.ts`, `src/content/capital.html`, `src/lib/abbonamenti.ts`, `src/app/api/dashboard/piani/route.ts`, `src/app/api/dashboard/vendite/route.ts`, `src/app/api/app/abbonamento/checkout/route.ts`, `src/app/api/app/abbonamento/portale/route.ts`, `src/app/api/market/webhook/route.ts`, `prove/prova-catalogo.mjs`, `prove/sql/vecchio.sql` (nuovi), `public/docs/lyra-user-guide.pdf`, `MODIFICHE_SITO.md`; dalla v4.22: `src/content/_footer.html`, `public/landing/landing.js`, `src/app/api/app/abbonamento/route.ts`, `src/app/api/app/abbonamento/fatture/route.ts`, `src/app/subscription/thank-you/page.tsx`.

## Modifiche precedenti (v4.22, 11 novembre)
- **Footer › Documentazione** apre la *User guide*, il manuale dell'app in inglese, in PDF in una scheda nuova. Il file è `public/docs/lyra-user-guide.pdf` (indirizzo `/docs/lyra-user-guide.pdf`), ottimizzato per il web: la prima pagina si vede prima che sia scaricato tutto. Stesso collegamento nel footer delle pagine vecchie (`src/content/_footer.html`), che comunque rimandano alla home.
- **Abbonamenti dell'app = piani del sito.** Il backend che l'app interroga ora vende i piani della pagina Prezzi: Pro (49 €/mese, 490 €/anno), Professional (149/1.490), Quant (da 200/2.000, più i dati) e Desk (8.000 €/anno). Prima erano tre segnaposto (Author, Studio, Desk a 9/19/39 €).
  - Livelli da 0 a 4 (`src/lib/abbonamenti.ts`, `TIER_MAX`), con Desk al 4.
  - Catalogo con le voci delle schede (`highlights`), l'etichetta, i mesi di prova, solo annuale, solo a contratto e prezzo «da»: escono da `features` e diventano campi del piano, così le app già installate non li scrivono come funzionalità.
  - Checkout: **prova di due mesi** su Pro, Professional e Quant, una per account (mesi di calendario, carta richiesta, primo addebito alla fine della prova); **Desk rifiutato** con il codice `sales_only` (si vende a contratto, dall'app si chiede una demo); il codice del piano nei metadati dell'abbonamento.
  - Webhook e fatture riconoscono il piano dal codice o dal prodotto Stripe: un abbonamento Desk nato quando Desk era il livello 3 resta Desk. Il webhook scrive la fine della prova e la prima prova dell'account; la fattura da zero della prova risulta «trial».
  - `GET /api/app/abbonamento` aggiunge `provaDisponibile` e `provaFino`; la pagina di ritorno dal pagamento, con la prova, dice che non è stato addebitato nulla.
- *(Superato dalla v4.23: il sito scrive da solo schema e piani.)* **Da fare sul database**: rieseguire `marketplace_abbonamenti.sql` (nel progetto dell'app) sul Postgres del sito. Scrive il catalogo una volta sola, sposta Desk dal livello 3 al 4 con abbonati e storico, allarga i vincoli e aggiunge le colonne della prova. Finché non passa, il sito continua a funzionare con i piani vecchi e senza la prova.
- File: `src/content/capital.html`, `src/content/_footer.html`, `public/landing/landing.js`, `public/docs/lyra-user-guide.pdf` (nuovo), `src/lib/abbonamenti.ts`, `src/app/api/app/abbonamento/route.ts`, `src/app/api/app/abbonamento/checkout/route.ts`, `src/app/api/app/abbonamento/fatture/route.ts`, `src/app/api/dashboard/piani/route.ts`, `src/app/api/market/webhook/route.ts`, `src/app/subscription/thank-you/page.tsx`.

## Modifiche precedenti (v4.21, 8 novembre)
- **Piattaforma › Runner e simulatore**, allineata alle protezioni aggiunte nell'app dopo la revisione degli ordini reali:
  - "Runner multi-strategia": la conferma degli ordini reali vale per un solo conto;
  - "Kill-switch a tre livelli": un conto oltre il limite chiude subito le posizioni e resta chiuso anche dopo un riavvio o con un altro runner, finché non lo riapri; un errore che si ripete ferma il runner;
  - "Registro di ogni runner": gli ordini reali di un titolo aspettano se i suoi prezzi non arrivano all'ultima seduta chiusa (calendario di borsa, festività comprese), al posto di "oltre un giorno di borsa".
- File: `src/content/capital.html`, `public/landing/landing.js`.

## Modifiche precedenti (v4.20, 8 novembre)
- **Ordini reali nell'app**: i runner su Interactive Brokers e MetaTrader 5 ora inviano davvero gli ordini, se li accendi tu (simulazione predefinita, conferma esplicita per ogni runner, registro di ogni ordine). I testi che dicevano "l'invio reale è in arrivo" sono aggiornati:
  - home, passo 04 "Esegui": titolo "Live sul tuo broker, *protetto*." e testo con simulazione, ordini reali accesi runner per runner, kill-switch e registro;
  - Piattaforma › Runner e simulatore: runner che mandano gli ordini, kill-switch del conto che resta chiuso anche dopo un riavvio, nuova voce "Registro di ogni runner" (ordini, esecuzioni, rifiuti, kill-switch; con dati indietro di oltre un giorno di borsa gli ordini reali aspettano);
  - Mappa: "Live e simulatore" e "Automazione" (i runner rifanno il ciclo al ritmo della barra più corta: ogni sei ore per una strategia giornaliera, non "ogni 60 secondi");
  - FAQ "Che broker supportate?".
- **Roadmap › In arrivo nell'app**: la scheda "Ordini reali sul broker" esce (la funzione è nell'app); al suo posto "Prezzi aggiornati da soli": oggi i runner decidono sui dati scaricati dall'app e, se sono indietro, trattengono gli ordini reali; il passo successivo li aggiorna prima di ogni ciclo. La scheda "Multi-conto e cruscotto live" dice che il registro di ordini, esecuzioni ed eventi del kill-switch c'è già.
- File: `src/content/capital.html`, `src/content/capital.css`, `public/landing/landing.js`.

## Modifiche precedenti (v4.19, 8 novembre)
- **Da PC come da telefono, anche con "Effetti di animazione" spenti** (Windows › Accessibilità › Effetti visivi; i browser lo leggono come "riduci movimento"). Prima, con quell'impostazione, il sito mostrava una versione ferma:
  - le tre frasi di "Perché Lyra" comparivano tutte insieme con il contatore fermo su "1 / 3": ora scorrono una alla volta con lo scroll, solo con dissolvenze (niente zoom, sfocature o icone che girano);
  - i quattro passi di "Dal backtest al capitale" non avanzavano con lo scroll: ora avanzano come sul telefono, senza transizioni.
- **Passi 01–05 su schermi larghi** (da circa 1680 px in su): il monitor non copre più il testo; resta nella sua colonna.
- **Icona e anteprima su Google**: aggiunta l'icona PNG 192×192 (`src/app/icon1.png`, multiplo di 48 px come chiede Google) accanto a ICO e SVG; titolo e descrizione della pagina aggiornati ("Lyra Capital — il desk quant che gira sul tuo computer"), indirizzo canonico, `robots.txt` e `sitemap.xml` (`src/app/robots.ts`, `src/app/sitemap.ts`). In `src/app/layout.tsx` tolto il campo `icons`, che Next ignora quando le icone sono file in `src/app`. Google aggiorna icona e testo del risultato solo quando ripassa sulla pagina: dopo la pubblicazione, in Google Search Console usa "Controllo URL" su https://www.lyra-capital.it/ e poi "Richiedi indicizzazione"; puoi anche inviare la sitemap da "Sitemap".

## Modifiche precedenti (v4.17–4.18, 8 novembre)
- **Testi allineati all'app**: ogni funzione descritta dal sito è stata confrontata con il codice dell'app. Quello che l'app non fa ancora non è più presentato come esistente: ora è segnato "in arrivo" oppure è stato tolto. Fra le correzioni principali: copilota con un modello locale (Ollama) al posto delle chiavi OpenAI/Anthropic; runner per Interactive Brokers e MetaTrader 5 che calcolano e registrano gli ordini, con l'invio reale in arrivo; Alpaca, Binance, multi-conto, scanner, trigger, capacità, report di due diligence e universo point-in-time segnati come in arrivo; "Robustness Critic" (AI) sostituito dal verdetto di robustezza statistico che l'app calcola davvero; sette overlay di rischio al posto dei "sei gate di regime"; stress su 2018, 2020 e 2022 (non 2008); 12 strategie e approcci in libreria (non 29); commissione del marketplace al 10%, come nell'app; fonti dati reali (Yahoo, Polygon, Dukascopy). I piani a pagamento, con la prova di due mesi, sono indicati come in apertura dopo la beta. L'elenco completo è nel documento di progetto "coerenza-sito-app".
- **Roadmap**: nuova sezione "01 · In arrivo nell'app" in cima, con il supporto alle opzioni in evidenza (grafico dei payoff a scadenza) e otto funzioni in arrivo; le release diventano la sezione 02 e il percorso dell'azienda la 03. Tolte dalla roadmap le voci già presenti nell'app (marketplace, linguaggio naturale, guardrail live) e "opzioni" dalle idee fuori piano.
- **Legale**: cookie policy con i soli cookie e local storage usati davvero (lyra-tema, qs-theme, g_state), niente banner; informativa privacy con il modulo della beta, l'impronta del dispositivo per le licenze del marketplace e il cloud descritto per quello che fa.
- **Team**: nomi dei fondatori nelle schede e nei testi alternativi delle foto.

## Modifiche precedenti (v4.15–4.16, 8 novembre)
- **Niente schermata di caricamento** ("Se regge, va."): tolta. La pagina resta invisibile, con lo sfondo del tema, finché stile, script e caratteri non sono pronti, e poi compare già finita: niente più frame senza stile o con la pagina sbagliata (`src/app/page.tsx`, `public/landing/landing.js`).
- **Sezione "Passo 01–05" (funzioni sul monitor)**: lo sfondo non si alterna più tra scuro e chiaro a ogni passo; resta blu notte con il tema scuro e avorio con il tema chiaro.
- **Striscia nera sotto i passi (smartphone)**: quando la barra del browser si nasconde, sotto la scena fissa non resta più lo spazio scuro: il colore del passo copre anche quella parte.
- **Team**: le tre schede dei fondatori hanno le foto vere (`public/landing/img/founder-1..3.webp`) al posto delle sfere low-poly.
- **Footer**: il copyright "© 2026 Lyra Capital" sta sotto i link (Termini … GitHub, Discord).

## Modifiche precedenti (v4.14)
- **Solo italiano**: tolto il selettore IT/EN e i testi inglesi. La pagina dichiara `lang="it"`: chi usa un altro browser la traduce con la traduzione automatica.
- **Iscrizione alla beta**: "Prova la demo", "Scarica gratis" e "Prova 2 mesi" aprono il modulo "Entra nella beta" (email + profilo), nello stile della landing. Scrive su `/api/beta`, la stessa lista che apre l'accesso durante la beta; il pannello Admin la vede come prima. Quando metterai i link veri in `LYRA_CONFIG` (`demo`, `download`), quei pulsanti torneranno link.
- **GitHub**: la voce del footer e la scheda GitHub della pagina Community portano a https://github.com/Lyra-Capital (`LYRA_CONFIG.github`).
- **Pagine interne con nomi inglesi**: `#platform`, `#engine`, `#map`, `#protocol`, `#capital`, `#for-managers`, `#data`, `#pricing`, `#roadmap`, `#community`, `#team`, `#faq`, `#terms`, `#privacy`, `#cookie`, `#disclaimer`, `#risks`. I vecchi nomi italiani (`#prezzi`, `#termini`, `#rischi`…) portano ancora alla pagina giusta e l'indirizzo viene corretto da solo.

Come installarlo: estrai lo zip nella cartella principale del sito (quella con `package.json`), accetta di sovrascrivere, poi `npm run build` e pubblica come al solito. Non servono librerie nuove.

## Landing nuova "Lyra Capital" sulla home
- La home (`/`) è ora la landing definitiva, la stessa dell'anteprima su Claude (v4.13): loader, hero con la vetrina, frase animata, funzioni sul monitor, "Dal backtest al capitale" con i passi, piani, FAQ, footer; le pagine interne (#piattaforma, #motore, #mappa, #protocollo, #capitale, #per-gestori, #dati, #prezzi, #roadmap, #community, #team, #faq e le cinque pagine legali); italiano/inglese; tema chiaro/scuro; il "coming soon" sulle card DARWIN e sull'immagine di Capitale.
- File: `src/content/capital.html` e `capital.css` (markup e stile, letti a build-time e resi dal server, quindi il testo è tutto nell'HTML e indicizzabile), `src/content/capital.ts`, `src/app/page.tsx`, `public/landing/landing.js` (loader, animazioni, lingua, tema, pagine interne) e `public/landing/img/` (le schermate dell'app e l'immagine 3D di Capitale).
- Le vecchie pagine pubbliche (`/pricing`, `/roadmap`, `/team`, `/terms`, `/privacy`, `/cookie`, `/disclaimer`, `/risks`, `/solution`, `/ecosystem`, `/engine-map`, `/fund-goal` e i loro indirizzi italiani) ora rimandano con un 301 alla pagina interna corrispondente della home (`next.config.mjs`). I file di quelle pagine restano nel progetto ma non si raggiungono più: si possono cancellare quando si vuole (`src/app/pricing` ecc. e i relativi `src/content/*`).
- Restano com'erano le pagine applicative: `/sign-in`, `/marketplace`, `/subscription` e le API.
- I link "da completare" della landing (GitHub, demo, docs, Discord, Kickstarter, sponsor, email, DARWIN) si compilano in cima a `public/landing/landing.js`, in `LYRA_CONFIG`: finché un valore è vuoto si vede il segnaposto, e per i DARWIN il "coming soon".
- Caratteri: Inter, Caveat e Kaushan Script arrivano da Google Fonts (link in `src/app/page.tsx`).

## Marchio nuovo (2 novembre)
- `public/logo.svg`, `src/app/icon.svg`, `src/app/apple-icon.png`, `src/app/favicon.ico`.

## Endpoint delle fatture e acquisto dei piani (1 novembre)
- `src/app/api/app/abbonamento/checkout`, `.../fatture`, `src/app/api/dashboard/vendite`, `src/app/api/market/checkout`, `src/app/marketplace/page.tsx`, `src/app/subscription/thank-you/page.tsx`. Vanno pubblicati insieme alla dashboard v2.
