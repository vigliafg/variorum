# Note di rilascio

## 0.10.0 — 16 dicembre 2026

Prima base di rilascio **web/PWA portatile**. Non include pacchetti nativi per Android, iOS o
desktop.

### Contenuti

- Traduzione italiana completa: 33 chunk su 33, 3.357 frasi su 3.357.
- Revisione frase per frase chiusa su 33 chunk su 33.
- Glosse di apparato complete: 12.296 gruppi su 12.296, 9.444 testi italiani distinti.
- Controlli `checkchars`, `lint` e `measure` superati senza segnalazioni.

### App

- Lettore dei cinque testimoni, apparato critico con glosse, ricerca e revisione.
- Confronto tra edizioni anche con nomi di unità diversi.
- Riuso della traduzione sugli altri testimoni tramite mappatura delle unità.
- Lettore stabile al ritorno sulla stessa unità e al cambio testimone.
- Riapertura della stessa variante dopo Escape con clic, Invio e Spazio.
- Layout responsive a 360, 768 e 1280 px; pannello mobile e navigazione da tastiera.

### Offline e PWA

- Il pacchetto offline include `plugins.json`, 33 chunk italiani con glosse, `review.json`,
  shell, CSS e modulo della traduzione.
- Dopo un solo download da cache vuota, home, lettore, pannello Traduzione e pagina Revisione
  funzionano senza rete.
- Il service worker prende il controllo della pagina, ignora `Vary` e gestisce tutte le GET
  dello stesso sito.
- Il download dei fogli di stile usa `Accept: text/css` e verifica il tipo `text/css`.

### Verifiche

- Suite end-to-end intensiva: 130 controlli superati su 130.
- Build di produzione con preview statico: 14 controlli superati su 14, compresi download da
  cache vuota, home, lettore, Traduzione, Revisione, reload offline e CSS caricato.

### Limiti noti

- Release solo web/PWA: servono contenitori nativi e test su WebView reali per Android, iOS,
  Windows, macOS e Linux.
- Il funzionamento offline richiede HTTPS o localhost e non è disponibile da `file://`.
- Il manifest contiene solo l'icona SVG; mancano icone PNG 192/512 e maskable.
- La traduzione italiana è completa ma resta possibile una rilettura umana finale.
