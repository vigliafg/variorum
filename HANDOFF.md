# Handoff — traduzione italiana del Frankenstein Variorum

Ultimo aggiornamento: 16 dicembre 2026.

## Obiettivo

Tradurre in italiano l'app del Variorum, prendendo come base il testo del 1831.
La traduzione la scrive l'assistente a mano, senza servizi a pagamento.
Qualità attesa: paragonabile a una traduzione umana.

## Stato attuale

| Voce | Valore |
|---|---|
| Copertura | 3.357 / 3.357 frasi (100%) |
| `lint` | 0 segnalate |
| `measure` | 0 sospette |
| Capitoli rifatti a mano | 32 su 32 |
| Glosse di apparato | 33 chunk su 33 (100%): 12.296 gruppi su 12.296; 9.444 testi italiani distinti |
| Commit | `main` a `0272809` (workflow CI, icone PWA, cache offline); tag locale `v0.10.0` su `0272809`, non pushato |

Gli ultimi tre capitoli vecchi, C07 (69 frasi), C19 (79) e C20 (65), sono stati rifatti a mano il 15 dicembre e verificati nell'app.
I falsi positivi di `lint` (C14 s117) e di `measure` (C07 s69, C29 s31, C31 s93, C33 s92 e seguenti con caporale di chiusura a fine frase) sono stati corretti nei controlli.

## Cosa resta da fare

1. Revisione del testo base: C01–C33 riletti frase per frase.
   Lista e dettagli: [REVISIONE.md](REVISIONE.md).
2. Rilettura umana finale, se richiesta.

## Correzioni end-to-end (16 dicembre 2026)

Corretti quattro difetti dell'app trovati dalla suite end-to-end:

- **Riuso traduzione altri testimoni**: mappatura delle unità tramite chunk condivisi e filtro dei blocchi sull'unità base mappata; tutte le 117 unità di MS, 1818, Thomas e 1823 mostrano traduzione o divergenze. Il 1831 resta a 3.357 frasi su 3.357 identiche ai chunk.
- **Lettore vuoto con gli stessi chunk**: chiave di caricamento completa (testimone e unità, oppure coppia del confronto), svuotamento dello stato sulle viste non di lettura e caricamento dei testi per unità di ogni testimone; funzionano ritorno alla stessa unità, cambio testimone e apertura da ricerca.
- **Confronto con nomi unità diversi**: ogni colonna carica la propria unità mappata, i chunk sono l'unione delle due unità e l'apparato viene solo dalla sinistra; funzionano 1818/1831, 1831/1818, 1818/1823, traduzione e deep link.
- **Riapertura stessa variante dopo Escape**: la scelta apre sempre la scheda Variazione e il pannello; funziona con clic, Invio e Spazio.

Verifica del 16 dicembre 2026: `npm run typecheck` e `npm run build` superati; suite end-to-end intensiva rilanciata nel browser con **130 controlli superati e 0 falliti**.

Nota offline (16 dicembre 2026): il pacchetto include ora anche `plugins.json`, i 33 chunk della traduzione con le glosse, `review.json`, il modulo della traduzione e la shell dell'app. Verificato in browser dopo cache vuota e solo download: lettore 1818, pannello Traduzione al primo uso offline (60 frasi riusate e 9 divergenze), reload completo offline, Revisione con 8 frasi, segno Ok, CSV e 1831 con 69 frasi. Il service worker prende il controllo della pagina, ignora `Vary` nel match della cache e gestisce tutte le GET dello stesso sito; `shellUrls`/`cacheShell` salvano shell e modulo traduzione.

### Verifica sulla build di produzione (16 dicembre 2026)

- `npm run build` superato; `vite preview` statico sulla porta 3000 con asset con hash (`/assets/index-*.js`, `/assets/index-*.css`) e nessun modulo Vite dev.
- Cache e service worker azzerati; download completato in 22,5 s con pulsante «Offline pronto».
- Cache: 77 voci. Contiene 70 file dati (33 chunk, 33 chunk italiani, `review.json`, `plugins.json`, indice e ricerca), la shell, il CSS e il modulo traduzione (`/assets/translation-*.js`).
- CSS in cache: `/assets/index-CyaYrS6y.css`, tipo `text/css`, 15.679 caratteri. Offline restano attive 174 regole, l'header ha display `flex` e il body ha margine 0, anche dopo reload.
- Offline, da cache appena scaricata: home con 33 unità e 5 edizioni; lettore 1818 con pannello Traduzione al primo uso (60 frasi riusate, 9 divergenze) e dopo reload; 1831 `chapter_i` con 69 frasi; pagina Revisione con 8 frasi, reload, segno Ok e CSV.
- 14 controlli superati su 14. Nessuna richiesta di risorsa mancante offline. Unico avviso console: 405 dallo script beacon del preview, non dall'app.
- Il preview statico resta attivo sulla porta 3000; il server Vite dev è stato fermato per la prova.

## Workflow CI e artefatti statici (16 dicembre 2026)

- Workflow in `.github/workflows/ci.yml`: push su `main`, tag `v*`, pull request su `main` e avvio manuale; Node 22.
- Passi: `npm --prefix fv-app ci`, `npm run typecheck`, sorgenti `fv-data`, build dati, `extract.mjs`, `checkchars`, `lint` con copertura 100%, `measure` con 0 sospette, `npm run build`.
- `fv-data` è fissato al commit `2debfb706fbe0c1cc2c90b5a75d41b5591aef9c4`, lo stesso usato per la 0.10.0, con sparse checkout di `2023-variorum-chapters` e `2023-standoff_Spine`. Il fetch usa lo SHA esatto, quindi l'artefatto statico si può ricostruire nel tempo.
- Le 8 segnalazioni note di `lint` (C33) sono stampate ma non bloccano la CI.
- Il workflow prepara due artefatti, conservati 30 giorni:
  - `variorum-0.10.0-static`: contenuto di `fv-app/dist/`;
  - `variorum-0.10.0-static-tarball`: `variorum-0.10.0-static.tar.gz` e `variorum-0.10.0-static.tar.gz.sha256`.
- Il doppio `npm run data` è voluto: il secondo, dentro `npm run build`, inserisce in `dist` il report `lint` aggiornato (`review.json`) e la copertura completa.
- Verifica locale del 16 dicembre 2026: tutti i passi superati (`checkchars` senza caratteri non latini, `lint` 3.357/3.357 frasi con 8 segnalate, `measure` 0 sospette su 3.357, build superata, tarball di 3,0 MB con checksum `OK`). Il workflow non è ancora stato eseguito su GitHub.

## Revisione del testo base

La lista dei 33 chunk, con numero di frasi, varianti e stato, è in [REVISIONE.md](REVISIONE.md).
Il primo blocco C01–C03 è stato riletto il 16 dicembre: in C03 mancavano due frasi e due erano duplicate.
Il secondo blocco C04–C06 è stato riletto il 16 dicembre: corretti punteggiatura e scelte lessicali.
Il terzo blocco C07–C09 è stato riletto il 16 dicembre: C07 senza correzioni; C08 e C09 con ritocchi a lessico e punteggiatura.
Il quarto blocco C10–C12 è stato riletto frase per frase il 16 dicembre: corrette scelte lessicali, una concordanza e la punteggiatura di alcune battute.
Il quinto blocco C13–C15 è stato riletto frase per frase il 16 dicembre: corrette scelte lessicali, concordanze e punteggiatura delle battute.
Il sesto blocco C16–C18 è stato riletto frase per frase il 16 dicembre: corrette scelte lessicali, concordanze, un caporale e punteggiatura delle battute.
Il settimo blocco C19–C21 è stato riletto frase per frase il 16 dicembre: aggiunte 17 caporali di apertura in C21 e corrette scelte lessicali e punteggiatura.
L'ottavo blocco C22–C24 è stato riletto frase per frase il 16 dicembre: sistemate le virgolette annidate di C22 e corrette scelte lessicali e punteggiatura.
Il nono blocco C25–C27 è stato riletto frase per frase il 16 dicembre: corrette scelte lessicali e punteggiatura delle battute.
Il decimo blocco C28–C30 è stato riletto frase per frase il 16 dicembre: corrette scelte lessicali e punteggiatura delle battute.
L'undicesimo blocco C31–C33 è stato riletto frase per frase il 16 dicembre: corrette scelte lessicali, punteggiatura delle battute e caporali mancanti alla fine dei discorsi.

Controllo di coerenza terminologica (16 dicembre 2026): uniformati nomi e termini ricorrenti in 24 chunk.
- «Mont Blanc» in «Monte Bianco» (C15) e «Monte Salêve» (C29); «Madame Frankenstein» (C14); «professore Krempe» (C09).
- «dæmon» e «fiend» in «demone» (C05, C16, C25, C33); «cottage» in «casa» e «cottagers»/«villagers» in «contadini» (C07, C15, C18–C21, C31).
- «knowledge» in «conoscenza» e «wisdom» in «sapienza» (C08–C10, C19, C21, C33); «vessel» in «vascello» (C02, C03, C05, C06, C33); «forest» in «foresta» (C17, C18); «murder» in «assassinio» (C14, C16, C22, C26–C28); «Natura» con la maiuscola (C22, C25).
Elenco completo in [REVISIONE.md](REVISIONE.md).

## Glosse dell'apparato

Stato: **33 chunk su 33 fatti e verificati nell'app** (12.296 gruppi, 9.444 testi italiani distinti).

- I testi di variante sono **9.800 distinti** (39.310 parole) in **12.296 gruppi** di apparato: tutti glossati.
- Le traduzioni sono 9.444 testi italiani distinti.
- Ultimi chunk glossati: C08 (988), C33 (781), C13 (744), C27 (682), C14 (678).
- Stima: circa 10 turni di lavoro in tutto (2 giornate). Il codice delle glosse non è più un costo: fatto.
- Tempo misurato: C01 2 minuti e 27 secondi (di cui 1 minuto di scrittura); C02–C04 circa 10 minuti in tutto, compresa la verifica in app.

Come si scrivono le glosse:

1. `i18n/_manual/Cxx.gloss.txt`: una riga per gruppo, `<gruppo> = <testo italiano>`, per esempio `C01_app4_rg1 = Iliade,`. Righe con `#` sono commenti.
2. `node fv-app-data/src/manual.mjs --lang it --chunk Cxx` controlla che ogni chiave sia un gruppo con variante e stampa `varianti glossate N/M, restano K`.
3. Dopo `build.mjs`, la glossa compare in app sotto la lettura della variante (`↳ Iliade,`).
- Le letture assenti o vuote non vogliono glossa.
- Lo stesso testo di variante si ripete fra chunk e gruppi: una traduzione vale per tutti.
- Per i titoli vale la stessa regola del testo base: `Paradise Lost` resta in inglese.

## Metodo di lavoro (importante)

Il vecchio italiano di molti capitoli è **sfasato**: una frase italiana sta sotto la frase inglese sbagliata.
Per questo, per ogni capitolo, si scrive tutto a mano e si usa il vecchio testo solo come confronto, dove è chiaramente allineato.

Per ogni capitolo:

1. Stampare le frasi inglesi con il numero:
   ```
   node -e "const fs=require('fs');const s=JSON.parse(fs.readFileSync('i18n/_source/C07.json','utf8')).witnesses['1831'];s.forEach((x,i)=>console.log((i+1)+' '+x.text))"
   ```
2. Scrivere `i18n/_manual/C07.txt`: **una riga per frase inglese**, nello stesso ordine, senza righe vuote.
3. Compilare il chunk:
   ```
   node fv-app-data/src/manual.mjs --lang it --chunk C07
   ```
   Il comando dà errore se il numero di righe non coincide con le frasi inglesi.
4. Controlli:
   ```
   node fv-app-data/src/lint.mjs --lang it
   node fv-app-data/src/measure.mjs --lang it
   ```
5. Build e riavvio del server:
   ```
   node fv-app-data/src/build.mjs
   kill $(lsof -t -i:3000); cd fv-app && npm run dev
   ```
   Il build cancella `fv-app/data/i18n`: senza riavvio l'app mostra i testi vecchi.
   Dopo un ripristino della macchina, se manca `.cache/fv-data`, scaricare il commit fissato:
   ```
   git init .cache/fv-data
   git -C .cache/fv-data remote add origin https://github.com/FrankensteinVariorum/fv-data.git
   git -C .cache/fv-data fetch --depth 1 --filter=blob:none origin 2debfb706fbe0c1cc2c90b5a75d41b5591aef9c4
   git -C .cache/fv-data sparse-checkout init --cone
   git -C .cache/fv-data sparse-checkout set 2023-variorum-chapters 2023-standoff_Spine
   git -C .cache/fv-data checkout -q FETCH_HEAD
   ```
   Dopo `npm install` in `fv-app`, ricreare il link con `cloud_show_dev_server`.
   Dopo `build.mjs` **riavviare sempre Vite** (kill del PID sulla porta 3000 e `npm run dev`):
   altrimenti serve i file `data/i18n` vecchi o risponde con la pagina HTML.
   Nell'app la traduzione si accende con il pulsante «Traduzione: Italiano»: senza
   quel passaggio compare solo il testo inglese. Le glosse si vedono nella scheda
   «Variazione»: se il pannello mostra «Italiano», cliccare la scheda «Variazione».

Attenzione: `lint.mjs --chunk X` riscrive `i18n/it/lint.json` con il solo capitolo X.
Per il report completo lanciare sempre senza `--chunk`.

## Regole tipografiche

- Discorso diretto: « »; si riapre a ogni capoverso, come nell'inglese.
- Citazione dentro il discorso: “ ”.
- ‘ ’ quando la fonte usa l'apice singolo.
- Titoli delle opere: si tengono in inglese quando il controllo dei nomi li cerca (per esempio `Paradise Lost`); altrimenti forma italiana.
- Frasi troncate o senza virgolette nella fonte: la traduzione segue la fonte.

## Problemi noti dei controlli

- Corretti il 15 dicembre: `lint` non controlla il rapporto di lunghezza sotto i 12 caratteri (C14 s117);
  `measure` non legge più come virgoletta l'apice del possessivo plurale inglese (`parents’ house`).
- `lint` non conosce i titoli tradotti: «Paradiso perduto» viene letto come nome mancante.
- Il misuratore è un minimo: scambi fra frasi di lunghezza simile non si vedono.
  Per questo i capitoli sfasati sono stati rifatti per intero, non solo dove il controllo segnalava.
- Non c'è ancora un controllo sulle glosse: `manual.mjs` verifica chiavi e conteggio, non la qualità.

## File utili

- `i18n/_source/Cxx.json`: frasi inglesi 1831, con `id` e `unit`.
- `i18n/_manual/Cxx.txt`: la traduzione scritta a mano, una riga per frase.
- `i18n/it/chunks/Cxx.json`: chunk compilati, con `witnesses['1831']`.
- `i18n/_manual/*.tail.txt`, `*.gap.txt`: appunti dei giri precedenti, non servono più.
- `fv-app-data/src/{manual,lint,measure,build,checkchars,diag}.mjs`: strumenti.

## Comandi rapidi

```
node fv-app-data/src/manual.mjs --lang it --chunk Cxx
node fv-app-data/src/lint.mjs --lang it
node fv-app-data/src/measure.mjs --lang it --detail
node fv-app-data/src/build.mjs
```

App in sviluppo: `cd fv-app && npm run dev`, porta 3000.
