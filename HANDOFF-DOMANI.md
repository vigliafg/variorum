# Handoff — piano per domani (16 dicembre 2026)

## Punto di partenza

- Testo base 1831: 33 chunk su 33, 3.357 frasi su 3.357 tradotte a mano.
- Glosse di apparato: 33 chunk su 33, 12.296 gruppi su 12.296 glossati (9.444 testi italiani distinti).
- Controlli: `checkchars` OK, `lint --lang it` 0 segnalate, `measure --lang it` 0 sospette, `build.mjs` OK.
- Commit locale più recente: `a156de0` (glosse C08 e C33). Branch di lavoro: `freebuff/8b4a1a50cbd62c74c53a22ee`.
- Dopo il commit di questo documento: push del branch sul remoto.

## Obiettivo di domani

Chiudere la revisione umana della qualità. Le traduzioni sono complete, ma nessuno le ha ancora rilette tutte.

## Programma

### 1. Apertura sessione (10 minuti)

1. Controllare il branch e lo stato:
   ```
   git status --short
   git log --oneline -5
   ```
2. Se serve l'app in locale, reinstallare le dipendenze da lockfile (se assenti) e avviare Vite:
   ```
   node fv-app-data/src/build.mjs
   kill $(lsof -t -i:3000); cd fv-app && npm run dev
   ```
3. Rileggere `HANDOFF.md` per comandi e regole tipografiche.

### 2. Revisione dei capitoli vecchi (priorità alta)

Obiettivo: trovare scambi tra frasi di lunghezza simile e frasi sfasate sfuggite a `measure`.

- Partire dai capitoli vecchi non ancora riletti dopo la riscrittura. Segnare quelli già controllati in una lista.
- Per ogni capitolo:
  1. Confrontare le frasi italiane con le frasi inglesi 1831, una per una.
  2. Controllare in particolare l'inizio e la fine dei capoversi e le frasi brevi di lunghezza simile.
  3. Verificare i nomi invariati e le regole tipografiche (virgolette, trattini, titoli).
- Procedere a blocchi di 3 capitoli e segnare ogni blocco concluso.

### 3. Revisione delle glosse (priorità media)

- Campionare le glosse dei chunk più grandi: C08, C33, C13, C27, C14.
- Controllare in particolare:
  - le varianti manoscritte corrotte, dove si è scelta una resa letterale;
  - i testi lunghi del manoscritto, tradotti dove differiscono dal 1831;
  - le glosse con più varianti a stampa nello stesso gruppo.
- Annotare le correzioni in `i18n/_manual/Cxx.gloss.txt` e rilanciare `manual.mjs`.

### 4. Chiusura sessione

1. Applicare le correzioni trovate.
2. Eseguire i controlli completi:
   ```
   node fv-app-data/src/checkchars.mjs
   node fv-app-data/src/lint.mjs --lang it
   node fv-app-data/src/measure.mjs --lang it
   node fv-app-data/src/build.mjs
   ```
3. Riavviare sempre Vite dopo `build.mjs`.
4. Verificare in app almeno una glossa e una frase italiana per ogni capitolo modificato.
5. Aggiornare `HANDOFF.md` e questo piano.
6. Commit locale e push del branch.

## Da sapere

- `lint.mjs --chunk X` riscrive `i18n/it/lint.json` con il solo capitolo X. Usare sempre `lint.mjs --lang it` per il report completo.
- Il build cancella `fv-app/data/i18n`: senza riavvio Vite mostra i testi vecchi.
- I controlli automatici verificano copertura e forma, non il significato. La revisione umana è l'unico controllo della qualità.
- Non usare servizi di traduzione a pagamento. Le correzioni le scrive l'assistente a mano.
- Non fare push forzati. Se il push è rifiutato, integrare il remoto senza scartare le modifiche locali.

## Criterio di chiusura

- Tutti i capitoli vecchi segnati come riletti.
- Glosse campionate e corrette dove serve.
- Controlli e build verdi.
- `HANDOFF.md` aggiornato e branch pushato.
