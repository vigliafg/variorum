# Frankenstein Variorum — edizione portabile

Versione **0.10.0** — base web/PWA.

Edizione digitale portatile del *Frankenstein Variorum*: confronta cinque versioni del romanzo
(MS, 1818, Thomas, 1823, 1831), mostra l'apparato critico, la traduzione italiana completa,
le glosse italiane, la ricerca e la pagina di revisione.

## Stato della release

Questa è una release **web/PWA**. Non contiene pacchetti nativi per Android, iOS, Windows,
macOS o Linux. L'app si può ospitare su un sito statico e installare come PWA dal browser.

- Traduzione: 33 chunk su 33, 3.357 frasi su 3.357.
- Glosse: 12.296 gruppi su 12.296, 9.444 testi italiani distinti.
- Offline: il pulsante **Salva offline** scarica indice, ricerca, 33 chunk, 33 chunk italiani
  con glosse, `review.json`, `plugins.json`, shell, CSS e modulo della traduzione.
- Dopo il download, lettore, pannello Traduzione e pagina Revisione funzionano senza rete.
- L'offline richiede **HTTPS o localhost** (service worker e Cache Storage). Non aprire
  `dist/index.html` con `file://`: l'app non funziona in quel modo.

## Requisiti

- Node.js 22 o successivo (verificato con Node 24.22.1 e npm 11.19.1).
- Git.
- Per rigenerare i dati: sorgenti TEI/XML `fv-data`.

## Avvio rapido

```bash
git clone https://github.com/vigliafg/variorum.git
cd variorum
npm --prefix fv-app ci
```

I dati generati in `fv-app/public/data/` non sono versionati. Per crearli, clonare i sorgenti
`fv-data` con sparse checkout:

```bash
git clone --sparse https://github.com/FrankensteinVariorum/fv-data.git .cache/fv-data
git -C .cache/fv-data sparse-checkout set \
  2023-variorum-chapters 2023-standoff_Spine
node fv-app-data/src/build.mjs
```

Avviare lo sviluppo:

```bash
npm run dev
```

Vite ascolta sulla porta 3000.

## Build e preview statica

```bash
npm run build
npm --prefix fv-app run preview
```

`npm run build` rigenera i dati e poi crea `fv-app/dist/`. La build di produzione è un sito
statico autonomo: pubblicare il contenuto di `fv-app/dist/` su qualunque hosting HTTPS.
I percorsi sono relativi, quindi l'app funziona anche in una sottocartella.

Per il preview statico dietro un hostname personalizzato, impostare
`__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=<hostname>` nell'ambiente.

## Comandi utili

```bash
npm run typecheck                         # controllo TypeScript
node fv-app-data/src/build.mjs            # rigenera fv-app/public/data/
node fv-app-data/src/checkchars.mjs       # controllo caratteri
node fv-app-data/src/lint.mjs --lang it   # controllo traduzione
node fv-app-data/src/measure.mjs --lang it # controllo lunghezze
```

Per modificare la traduzione italiana si usano i file in `i18n/_manual/` e
`fv-app-data/src/manual.mjs --lang it --chunk Cxx`. Dettagli in [HANDOFF.md](HANDOFF.md) e
[REVISIONE.md](REVISIONE.md).

## Struttura

- `fv-app/`: app Lit + Vite, PWA, service worker e CSS.
- `fv-app-data/`: conversione TEI/XML → JSON, controlli e strumenti di traduzione.
- `i18n/`: testi inglesi di origine e traduzioni/glosse italiane.
- `HANDOFF.md`, `REVISIONE.md`: metodo di lavoro e stato della revisione.
- `CHANGELOG.md`: note di rilascio.

## Verifiche della release

- Suite end-to-end nel browser: 130 controlli superati su 130.
- Build di produzione con preview statico: download da cache vuota e controlli offline
  superati (14 su 14) per home, lettore, Traduzione, Revisione e CSS.
- `npm run typecheck` e `npm run build` superati.

## Licenze

- **Codice** (`fv-app/`, `fv-app-data/` e script): GNU Affero General Public License 3.0
  (AGPL-3.0), testo in [LICENSE](LICENSE).
- **Contenuti dell'edizione**, incluse traduzioni e glosse: Creative Commons
  Attribution-NonCommercial 4.0 International (CC BY-NC 4.0), testo in
  [LICENSE-CONTENT](LICENSE-CONTENT).
- I dati derivano dal progetto Frankenstein Variorum; crediti e fonti sono nella pagina
  «Licenze e crediti» dell'app. Le dipendenze usano le proprie licenze.

Note di rilascio: [CHANGELOG.md](CHANGELOG.md).
