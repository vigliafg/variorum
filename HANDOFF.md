# Handoff — traduzione italiana del Frankenstein Variorum

Ultimo aggiornamento: 15 dicembre 2026.

## Obiettivo

Tradurre in italiano l'app del Variorum, prendendo come base il testo del 1831.
La traduzione la scrive l'assistente a mano, senza servizi a pagamento.
Qualità attesa: paragonabile a una traduzione umana.

## Stato attuale

| Voce | Valore |
|---|---|
| Copertura | 3.357 / 3.357 frasi (100%) |
| `lint` | 1 segnalata |
| `measure` | 2 sospette |
| Capitoli rifatti a mano | 32 su 32 |
| Capitoli ancora con il vecchio testo | nessuno |
| Commit | il lavoro è in `freebuff/8b4a1a50cbd62c74c53a22ee` |

Gli ultimi tre capitoli vecchi, C07 (69 frasi), C19 (79) e C20 (65), sono stati rifatti a mano il 15 dicembre e verificati nell'app.

Le 3 segnalate rimaste sono falsi positivi, spiegati sotto.

## Cosa resta da fare

1. Revisione umana dei capitoli vecchi non toccati, alla ricerca di scambi tra frasi di lunghezza simile.
2. Decidere se correggere i due falsi positivi di `measure` (C07 s69, C31 s93) o lasciarli:
   l'apice `’` dentro «parents’ house» e «days’ journey» viene letto come virgoletta.
3. Decidere se lasciare come falso positivo il lint di C14 s117 («Despair!» / «Disperazione!»).
4. Aprire una pull request per unire il ramo `freebuff/8b4a1a50cbd62c74c53a22ee` in `main`.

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
   Dopo un ripristino della macchina, se manca `.cache/fv-data`, clonare `fv-data` con
   `--sparse` e attivare `2023-variorum-chapters` e `2023-standoff_Spine`.
   Dopo `npm install` in `fv-app`, ricreare il link con `cloud_show_dev_server`.
   Nell'app la traduzione si accende con il pulsante «Traduzione: Italiano»: senza
   quel passaggio compare solo il testo inglese.

Attenzione: `lint.mjs --chunk X` riscrive `i18n/it/lint.json` con il solo capitolo X.
Per il report completo lanciare sempre senza `--chunk`.

## Regole tipografiche

- Discorso diretto: « »; si riapre a ogni capoverso, come nell'inglese.
- Citazione dentro il discorso: “ ”.
- ‘ ’ quando la fonte usa l'apice singolo.
- Titoli delle opere: si tengono in inglese quando il controllo dei nomi li cerca (per esempio `Paradise Lost`); altrimenti forma italiana.
- Frasi troncate o senza virgolette nella fonte: la traduzione segue la fonte.

## Problemi noti dei controlli

- `lint` non conosce i titoli tradotti: «Paradiso perduto» viene letto come nome mancante.
- `measure` legge l'apice `’` come virgoletta: segnala frasi corrette (C07 s69, C31 s93).
- `lint` segnala il rapporto di lunghezza su frasi di una parola: C14 s117, «Despair!» contro «Disperazione!».
- Il misuratore è un minimo: scambi fra frasi di lunghezza simile non si vedono.
  Per questo i capitoli sfasati sono stati rifatti per intero, non solo dove il controllo segnalava.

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
