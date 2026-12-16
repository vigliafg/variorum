# Frankenstein Variorum — edizione portabile

Versione **0.10.0** — app web installabile.

Edizione digitale portatile del *Frankenstein Variorum*: confronta cinque versioni del romanzo
(MS, 1818, Thomas, 1823, 1831), mostra l'apparato critico, la traduzione italiana completa,
le glosse italiane, la ricerca e la pagina di revisione.

## Cosa contiene

- Traduzione italiana completa: 33 parti su 33, 3.357 frasi su 3.357.
- Glosse dell'apparato: 12.296 gruppi su 12.296, 9.444 testi italiani diversi.
- Funzionamento senza connessione dopo il download.
- Icone per telefono, tablet e computer.

Questa versione è pensata per il web. Non contiene programmi da installare da App Store,
Play Store o altri negozi. Si usa nel browser e si può aggiungere alla schermata iniziale
come un'app.

## Come usare l'app

### Aprire l'app nel browser

Apri l'indirizzo del sito nel browser. L'app funziona senza installare nulla.

### Installare l'app sul dispositivo

Puoi aggiungere l'app alla schermata iniziale o al menu delle app:

- **Android, con Chrome**: apri il menu del browser (i tre puntini) e tocca **Installa app**
  o **Aggiungi a schermata Home**.
- **iPhone e iPad, con Safari**: tocca **Condividi** e poi **Aggiungi a schermata Home**.
- **Computer, con Chrome o Edge**: cerca **Installa** nella barra dell'indirizzo o nel menu
  del browser.

L'installazione funziona solo se il sito usa una connessione sicura (**HTTPS**).

### Usare l'app senza connessione

1. Apri l'app con la connessione attiva.
2. Premi **Salva offline** e attendi il messaggio **Offline pronto**.
3. Chiudi la connessione. L'app funziona ancora: lettore, traduzione, revisione e confronto.

Non aprire il file `index.html` con un doppio clic. Il browser non permette il salvataggio
offline sui file locali. Serve un indirizzo web sicuro (HTTPS) oppure `localhost`.

## Pubblicare l'app

Per pubblicare l'app serve uno spazio web con HTTPS.

1. Prendi il contenuto della cartella `fv-app/dist/`. Lo trovi anche tra i file pronti
   scaricabili da GitHub Actions (vedi sotto), con il nome `variorum-0.10.0-static`.
2. Carica tutto il contenuto su uno spazio web con HTTPS. Puoi usare anche una sottocartella.
3. Apri l'indirizzo nel browser. L'app funziona subito e si può installare.

I collegamenti tra i file sono relativi: l'app funziona anche dentro una sottocartella.

### Pubblicare con Cloudflare Workers

Il file [`wrangler.jsonc`](wrangler.jsonc) descrive il Worker `frankenstein-variorum-app` e
indica i file da pubblicare: la cartella `fv-app/dist/`.

1. In Cloudflare, collega il repository GitHub al Worker `frankenstein-variorum-app` e
   scegli il ramo `main`.
2. Come comando di build scrivi `npm run build`. Il comando scarica da solo i testi fissati
   di `fv-data` e i componenti mancanti, poi crea il sito.
3. Come comando di pubblicazione scrivi `npx wrangler deploy`. Il file `wrangler.jsonc`
   indica già la cartella `fv-app/dist/`.
4. Avvia la pubblicazione. Il sito è pronto su
   `https://frankenstein-variorum-app.vigliafg.workers.dev/`.

Cloudflare usa Node 24 oppure Node 22 e successive, vanno bene.

Se usi Cloudflare Pages, imposta `npm run build` come comando di build e `fv-app/dist` come
cartella di output. Il comando `npm run pages:build` prepara anche i componenti.

## Preparare l'app dal codice

Per lavorare al codice servono:

- **Node.js 22** o successivo (verificato con Node 24.22.1 e npm 11.19.1).
- **Git**.

Scarica il codice e installa i componenti:

```bash
git clone https://github.com/vigliafg/variorum.git
cd variorum
npm --prefix fv-app ci
```

I dati dell'app non sono inclusi nel codice. `npm run build` li prepara da solo: se
mancano, scarica i testi di partenza di `fv-data` alla versione fissata e installa i
componenti dell'app. Per farlo a mano, usa questi comandi:

```bash
git init .cache/fv-data
git -C .cache/fv-data remote add origin https://github.com/FrankensteinVariorum/fv-data.git
git -C .cache/fv-data fetch --depth 1 --filter=blob:none origin 2debfb706fbe0c1cc2c90b5a75d41b5591aef9c4
git -C .cache/fv-data sparse-checkout init --cone
git -C .cache/fv-data sparse-checkout set 2023-variorum-chapters 2023-standoff_Spine
git -C .cache/fv-data checkout -q FETCH_HEAD
node fv-app-data/src/build.mjs
```

Questi comandi usano la versione fissata `2debfb706fbe0c1cc2c90b5a75d41b5591aef9c4` dei
testi di partenza, la stessa usata per la versione 0.10.0. L'app è pronta all'indirizzo
`http://localhost:3000`.

Avvia l'app in sviluppo:

```bash
npm run dev
```

### Creare il sito pronto per il web

```bash
npm run build
npm --prefix fv-app run preview
```

`npm run build` prepara i testi fissati di `fv-data` e i componenti se mancano, rigenera i
dati e crea la cartella `fv-app/dist/`. Quella cartella è il sito pronto da pubblicare.
`npm --prefix fv-app run preview` mostra il sito su `http://localhost:3000`.

`npm run pages:build` fa la stessa cosa per Cloudflare Pages e reinstalla sempre i
componenti con `npm ci`. Va bene anche `npm run build`.

Se usi un nome di sito diverso da `localhost` per la prova, imposta la variabile
`__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` con quel nome.

## Comandi utili

```bash
npm run typecheck                          # controllo del codice
npm run pages:build                        # prepara il sito per Cloudflare Pages
node fv-app-data/src/build.mjs             # rigenera i dati dell'app
node fv-app-data/src/checkchars.mjs        # controllo dei caratteri
node fv-app-data/src/lint.mjs --lang it    # controllo della traduzione
node fv-app-data/src/measure.mjs --lang it # controllo degli allineamenti
```

Per modificare la traduzione italiana si usano i file in `i18n/_manual/` e il comando
`fv-app-data/src/manual.mjs --lang it --chunk Cxx`. Dettagli in [HANDOFF.md](HANDOFF.md) e
[REVISIONE.md](REVISIONE.md).

## File pronti e controlli automatici

A ogni modifica inviata su `main`, a ogni versione contrassegnata con un tag `v*` e a ogni
proposta di modifica, il servizio GitHub Actions esegue il controllo automatico definito in
[`.github/workflows/ci.yml`](.github/workflows/ci.yml). Il controllo automatico:

- installa i componenti e controlla il codice;
- scarica i testi `fv-data` nella versione fissata
  `2debfb706fbe0c1cc2c90b5a75d41b5591aef9c4`;
- esegue i controlli dei caratteri, della traduzione e degli allineamenti;
- crea il sito statico e lo prepara in due file scaricabili:
  - `variorum-0.10.0-static`: il contenuto di `fv-app/dist/`;
  - `variorum-0.10.0-static-tarball`: l'archivio
    `variorum-0.10.0-static.tar.gz` e il file di controllo
    `variorum-0.10.0-static.tar.gz.sha256`.

I due file restano disponibili per 30 giorni. Si scaricano dalla pagina **Actions** su
GitHub, aprendo l'ultima esecuzione e poi la sezione **Artifacts**.

Il controllo della traduzione richiede il 100% delle frasi tradotte e zero frasi sospette.
Le 8 segnalazioni note di `lint` vengono mostrate ma non bloccano il controllo automatico.

## Struttura

- `fv-app/`: codice dell'app, immagini e stili.
- `fv-app-data/`: strumenti per preparare i dati e fare i controlli.
- `i18n/`: testi inglesi di partenza, traduzione italiana e glosse.
- `HANDOFF.md`, `REVISIONE.md`: metodo di lavoro e stato della revisione.
- `CHANGELOG.md`: note di rilascio.

## Verifiche della release

- 130 controlli nel browser superati su 130.
- Prova del sito pubblicato: 14 controlli superati su 14, con download da memoria vuota,
  lettura, traduzione, revisione e stili senza connessione.
- Prova senza connessione con le icone: 82 risorse nella memoria del browser, comprese
  le 6 icone, tutte disponibili senza rete.
- `npm run typecheck` e `npm run build` superati.
- Controllo automatico GitHub superato su `main`; caricati `variorum-0.10.0-static` e
  `variorum-0.10.0-static-tarball`.

## Licenze

- **Codice** (`fv-app/`, `fv-app-data/` e programmi di supporto): GNU Affero General Public License 3.0
  (AGPL-3.0), testo in [LICENSE](LICENSE).
- **Contenuti dell'edizione**, incluse traduzioni e glosse: Creative Commons
  Attribution-NonCommercial 4.0 International (CC BY-NC 4.0), testo in
  [LICENSE-CONTENT](LICENSE-CONTENT).
- I dati derivano dal progetto Frankenstein Variorum; crediti e fonti sono nella pagina
  «Licenze e crediti» dell'app. Le dipendenze usano le proprie licenze.

Note di rilascio: [CHANGELOG.md](CHANGELOG.md).
