# i18n — plugin di traduzione

Questa cartella è **opzionale**. Se non esiste, la build produce `plugins.json` vuoto
e l'app funziona senza alcuna traduzione.

## Struttura

```
i18n/
  _source/           # generato da `npm run extract`: frasi da tradurre, non versionato
  it/
    manifest.json    # lingua, testimone di base, licenza, metodo, revisore
    chunks/C07.json  # frasi tradotte per unità di collazione
    lint.json        # generato dal linter
```

## Flusso

1. `npm run extract -- --chunk C07` estrae le frasi e gli intervalli di varianti.
2. `npm run translate -- --lang it --chunk C07` produce una bozza (una passata).
3. `npm run lint -- --lang it --chunk C07` esegue i cinque controlli.
4. La scheda di revisione dell'app registra ok / da rifare e le note.
5. `npm run build` copia le traduzioni e aggiorna `plugins.json`.

## Testimone di base

Il manifesto dichiara `base`, il testimone da cui parte la traduzione (oggi `1831`).
Quando leggi un altro testimone, il pannello riusa la traduzione di base **passo per passo**:
mostra la frase italiana solo dove il testo coincide con il 1831, e un segno
(`≠ Il testo qui diverge dal 1831`) dove una variante dentro quella frase ha una
lettura diversa. Il conto compare nell'intestazione: per esempio «3 frasi su 4
coincidono con il 1831, 1 diverge».

Il controllo sta in `fv-app/src/reuse.ts`: una variante esiste solo dove i testimoni
differiscono, quindi una frase senza varianti divergenti è identica per definizione.
Le frasi riusate si evidenziano al clic su una variante, come quelle del testimone
che possiede la traduzione.

## Stato attuale

`it/chunks/C07.json` contiene il capitolo I del 1831, 69 frasi, tradotto da
`anthropic/claude-opus-5` in una passata (circa 0,16 $). È una **bozza non revisionata**:
`method: "machine"`, `reviewedBy: null`. Gli altri 32 capitoli mancano.

Il linter misura la copertura sul testimone di base: `npm run lint -- --lang it --chunk C07`
legge `base` dal manifesto, quindi conta 69 frasi su 69, non su tutti i testimoni.
