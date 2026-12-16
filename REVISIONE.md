# Revisione del testo base 1831

Stato al 16 dicembre 2026.

La traduzione è completa. Questa lista serve per la revisione umana della qualità.
Per ogni chunk si confrontano le frasi italiane con quelle inglesi del 1831, una per una.

Legenda: **Riletto frase per frase** = confronto riga per riga con la fonte inglese; **Solo scansioni automatiche** = controlli automatici (conteggi, duplicati, numeri, lunghezze, virgolette) senza rilettura integrale.

| Chunk | Unità | Frasi | Varianti | Stato |
|---|---|---:|---:|---|
| C01 | introduction_preface | 115 | 17 | Riletto frase per frase (16 dicembre 2026) |
| C02 | introduction_preface, letter_i | 57 | 31 | Riletto frase per frase (16 dicembre 2026) |
| C03 | letter_ii | 54 | 46 | Riletto frase per frase (16 dicembre 2026) |
| C04 | letter_iii | 22 | 32 | Riletto frase per frase (16 dicembre 2026) |
| C05 | letter_iv | 61 | 29 | Riletto frase per frase (16 dicembre 2026) |
| C06 | letter_iv | 57 | 40 | Riletto frase per frase (16 dicembre 2026) |
| C07 | chapter_i | 69 | 38 | Riletto frase per frase (16 dicembre 2026) |
| C08 | chapter_ii, chapter_iii | 208 | 798 | Riletto frase per frase (16 dicembre 2026) |
| C09 | chapter_iv | 86 | 439 | Riletto frase per frase (16 dicembre 2026) |
| C10 | chapter_v | 96 | 408 | Riletto frase per frase (16 dicembre 2026) |
| C11 | chapter_vi | 68 | 354 | Riletto frase per frase (16 dicembre 2026) |
| C12 | chapter_vi | 55 | 277 | Riletto frase per frase (16 dicembre 2026) |
| C13 | chapter_vii | 194 | 666 | Riletto frase per frase (16 dicembre 2026) |
| C14 | chapter_viii | 151 | 627 | Riletto frase per frase (16 dicembre 2026) |
| C15 | chapter_ix | 96 | 443 | Riletto frase per frase (16 dicembre 2026) |
| C16 | chapter_x | 117 | 506 | Riletto frase per frase (16 dicembre 2026) |
| C17 | chapter_xi | 112 | 608 | Riletto frase per frase (16 dicembre 2026) |
| C18 | chapter_xii | 89 | 276 | Riletto frase per frase (16 dicembre 2026) |
| C19 | chapter_xiii | 79 | 55 | Riletto frase per frase (16 dicembre 2026) |
| C20 | chapter_xiv | 65 | 169 | Riletto frase per frase (16 dicembre 2026) |
| C21 | chapter_xv | 145 | 603 | Riletto frase per frase (16 dicembre 2026) |
| C22 | chapter_xvi | 140 | 568 | Riletto frase per frase (16 dicembre 2026) |
| C23 | chapter_xvii | 85 | 370 | Riletto frase per frase (16 dicembre 2026) |
| C24 | chapter_xviii | 113 | 355 | Riletto frase per frase (16 dicembre 2026) |
| C25 | chapter_xviii, chapter_xix | 111 | 417 | Riletto frase per frase (16 dicembre 2026) |
| C26 | chapter_xx | 144 | 573 | Riletto frase per frase (16 dicembre 2026) |
| C27 | chapter_xxi | 142 | 638 | Riletto frase per frase (16 dicembre 2026) |
| C28 | chapter_xxii | 34 | 133 | Riletto frase per frase (16 dicembre 2026) |
| C29 | chapter_xxii | 111 | 448 | Riletto frase per frase (16 dicembre 2026) |
| C30 | chapter_xxiii | 102 | 448 | Riletto frase per frase (16 dicembre 2026) |
| C31 | chapter_xxiv | 114 | 585 | Riletto frase per frase (16 dicembre 2026) |
| C32 | chapter_xxiv | 51 | 233 | Riletto frase per frase (16 dicembre 2026) |
| C33 | chapter_xxiv | 214 | 740 | Riletto frase per frase (16 dicembre 2026) |

Totale: 33 chunk, 3.357 frasi. Riletti frase per frase: 33 chunk su 33. Solo scansioni automatiche: 0 chunk.

## Correzioni end-to-end (16 dicembre 2026)

Corretti i quattro difetti trovati dalla suite end-to-end dell'app.

- **Riuso della traduzione sugli altri testimoni.** Le unità dei testimoni non base hanno nomi diversi da quelle del 1831. Ora l'app sceglie l'unità base che condivide più chunk e carica i blocchi tradotti di quell'unità. Su tutte le 117 unità di MS, 1818, Thomas e 1823 compaiono le frasi riusate o i segnali di divergenza, senza più «Nessuna frase per questa unità». Il 1831 resta a 3.357 frasi su 3.357, identiche ai chunk.
- **Lettore vuoto con gli stessi chunk.** Il ritorno alla stessa unità dopo home, ricerca, info o revisione e il cambio di testimone svuotavano lo stato del lettore ma non la chiave dei chunk caricati. Ora la chiave include testimone e unità (o la coppia del confronto), lo stato si azzera sulle viste non di lettura e il caricamento mappa l'unità di ogni testimone. Lettore, ritorno, cambio testimone e clic sui risultati di ricerca mostrano subito il testo.
- **Confronto tra edizioni con nomi unità diversi.** Il confronto caricava l'unità sinistra per entrambe le colonne. Ora carica l'unità propria di sinistra e l'unità mappata di destra, unisce i chunk necessari e prende l'apparato solo dalla sinistra. Funzionano 1818/1831, 1831/1818, 1818/1823, cambio destra, cambio capitolo, traduzione nella colonna giusta e deep link con variazione.
- **Riapertura della stessa variante dopo Escape.** Dopo Escape la stessa variante non riapriva il pannello. Ora ogni scelta porta alla scheda Variazione e riapre il pannello; la variante si riapre con clic, Invio o Spazio.

Verifica: `npm run typecheck` e `npm run build` superati; suite end-to-end intensiva rilanciata nel browser il 16 dicembre 2026 con 130 controlli superati e 0 falliti.

Nota offline (16 dicembre 2026): il pacchetto offline include anche `plugins.json`, i 33 chunk italiani con le glosse, `review.json`, il modulo della traduzione e la shell dell'app. Dopo un solo download da cache vuota, lettore, pannello Traduzione e pagina Revisione funzionano senza rete. Verificato in browser: 10 controlli superati su 10, compreso il reload completo offline.

## Correzioni del primo blocco (C01–C03)

- C01: aggiunto «occhi» nella frase 69; corretti «voli aerei» in «voli leggeri», «La notte invecchiava» in «La notte declinava» e la punteggiatura di due frasi.
- C02: corretti «Animato» in «Animati», «effluvi» in «effusioni», «ordine morente» in «ordine in punto di morte», «primo corso» in «primo indirizzo», «mi assunsi» in «mi feci assumere», «poteva passare» in «avrei potuto trascorrere» e la firma «WALTON».
- C03: ripristinata la traduzione delle frasi 41 e 45, che erano mancanti, e rimosse due frasi duplicate; corretti «capitano in seconda» in «nostromo», «antica promessa» in «antica amata», «mite e pure coraggioso» e la resa di «detracts from».

## Correzioni del secondo blocco (C04–C06)

- C04: normalizzata l'intestazione «MIA CARA SORELLA,» al posto delle maiuscole spaziate della fonte.
- C05: resa più chiara la frase 15 («udimmo il mare agitarsi in profondità»).
- C06: sistemata la punteggiatura delle battute (virgole dopo le virgolette e virgoletta mancante nella frase 50).
- C03: corretto «capitano» in «nostromo» per coerenza con C05 (la fonte usa «master»).

## Correzioni del terzo blocco (C07–C09)

- C07: nessuna correzione necessaria.
- C08: corretti «per se stessi» in «per il loro stesso valore», il singolare/plurale di «nome»/«benefattori», «quel ometto» in «quell'ometto» e la punteggiatura di cinque battute.
- C09: corretti «si volgeva con disgusto al mio lavoro» in «si ritraeva con disgusto dal mio lavoro» e «avessi riuscito» in «fossi riuscito».

## Correzioni del quarto blocco (C10–C12)

- C10: corretti «fu preso da convulsa» in «fu scosso da convulsioni», «in miseria» in «miseramente», la sintassi di «Ricordo la prima volta...» e la punteggiatura di cinque battute.
- C11: corretti «ceppo» in «ceppo ai piedi», l'apostrofo di «l'idea», una concordanza e «compiaciuto» in «concederti».
- C12: corretti l'iniziale di «Esclamai», la punteggiatura di una battuta, l'ordine di «racconti meravigliosi...» e «Il mio animo era alto» in «Ero di ottimo umore...».

## Correzioni del quinto blocco (C13–C15)

- C13: corretti «tradì il segreto con Elizabeth», «ultimo tesoro», «angelo madre», «V'indanno», «stabilii» e vari tempi verbali; aggiunte le virgole a dieci battute.
- C14: corretti «uno un bambino», «era stato senza saperlo», «da sempre», «miseria senza mescolanza», «averti diffidato»; aggiunte le virgole a nove battute.
- C15: corretti «disse,», «aborrimento», «Lo so, lo sento», «parole così», «membra svenute», «datavo», «di quella di Servox», «aghi», una concordanza e un'espressione letterale.

## Correzioni del sesto blocco (C16–C18)

- C16: corretta la frase sulle parole e sulle scene, «culle» in «stretti letti», «appena lo osservai», la concordanza di «a te legata», «il misero origine» e la punteggiatura di tre battute.
- C17: corretti «ricevere ombra», «saporito», «emigrazione», una forma verbale, «chiusi con legno», «di cui» in «delle quali» e il caporale finale mancante.
- C18: corretti «stabilii», «ritmo», «fatiche dentro», «molte cose», un doppio «che», un ordine di parole, «udii chiamarli», «mezzogiorno», «coltivavano», «udii» in «scoprii» e «anticipazioni» in «presentimenti».

## Correzioni del settimo blocco (C19–C21)

- C19: corretti «tramonto tardi», «caduta» in «decadenza», i plurali di «di lui» e «la sua» e «sentivo di nessuno» in «sentivo parlare di nessuno».
- C20: corretti «allevato» in «educato», «del tutto», «miseria di denaro», «la lasciò adirato» e «emergenza» in «frangente».
- C21: oltre alle 17 virgolette caporali di apertura, corretti «a ammirare», «nell'agonia», «orridezza», la punteggiatura di tre battute, «umanità presente», «caddi sulla sedia» e «si abbassò dentro».

## Correzioni dell'ottavo blocco (C22–C24)

- C22: normalizzate le virgolette annidate; corretti «senza simpatia», «espormi» in «ad espormi», «preghiere» in «parole», «rabbia di collera», «Mezzo sorpreso», «suoni di voci», «riparato», «rive», «godere del piacere», «pensiero», «parole» in «ingiurie», «Potete» in «Puoi» e la dimenticanza di «a me».
- C23: corretti «Lasciate che viva» in «Lascialo vivere», una frase con «perché... le vedano», «Paradiso» in «Cielo», «distruggeva» in «opprimeva» e la punteggiatura di cinque battute.
- C24: corretti «l'una per l'altro», «imporre a te», «Rivolsi», «Esprimevo», «era inteso», «reclamare», «invasioni», «senza cura», «ci pensai», «che ad ascoltare», «meriti così eminente», «è decaduta» e la punteggiatura di tre battute.

## Correzioni del nono blocco (C25–C27)

- C25: corretti «non me ne dolsi», «sporcizia» in «squallore», «sporca povertà» in «squallida povertà», «spiriti disuguali» in «umore instabile», la frase su «non venisse» e la punteggiatura di tre battute.
- C26: corretti «istinti» in «indole», «uno la cui avidità», «Devi essere felice» in «Dovresti», «codardo da piegarmi», «avesse trovato» in «visto», «gettarli» in «gettare i resti», «meandri della terra» in «della costa», «presa per timore» e la punteggiatura di sei battute.
- C27: corretti «segno» in «marchio», «Cercai l'aria con un sospiro», «Giacevo da due mesi», «sporcizia» in «squallore», «Come le immagini», «adatto a nessuna agitazione», «Come la malattia», «conservavano una vita» in «mi conservavano in vita», «visse la prima volta» e la punteggiatura di quattro battute.

## Correzioni del decimo blocco (C28–C30)

- C28: corretti «e che dovevo riposare» in «e di dover riposare», «Oh, non l'orrore!» in «Oh, no, non li avevo in orrore!» e la punteggiatura di una battuta.
- C29: corretti «ansia sospesa», «crescendo» in «nel crescere», la chiusura del caporale dopo la minaccia, «rubarono il cuore» in «entrarono furtivi nel cuore», «gelare di orrore» in «gelare le membra dall'orrore», «vi alludete» in «alludetevi», «magrezza» in «corpo emaciato», un doppio «le», «decorazione» in «decorazioni», «potente» in «onnipotente», «cure» in «inquietudini» e la punteggiatura di due battute.
- C30: corretti «luce che passava» in «luce fugace», «caduto a sud» in «che era caduto a sud», «curato» in «avuto tanto cara», «aperte» in «spalancate», «l'unico amico» in «i miei soli amici superstiti», «da trovare» in «da procurarsi», «di notte» in «entro la notte», «assicurarmelo» in «catturarlo», «mezzo credere» in «mezza fede», «ritireranno» in «si ribelleranno» e la punteggiatura di quattro battute.

## Correzioni dell'undicesimo blocco (C31–C33)

- C31: corretti «calcolatore e freddo» in «calcolatore e calmo», «per aiutarmi e guidarmi» in «perché mi aiutiate e guidiate», «suonò... con peso» in «risuonò... gravemente», «assumere il mio pellegrinaggio» in «intraprendere il mio pellegrinaggio», «eruzione» in «fiotto», «sparso» in «isolato», un tempo verbale, il punto e virgola dopo «soddisfatto» e la virgola dopo la parentesi di s 55.
- C32: corretti «dolore chino» in «tristezza abbattuta», «nella pace» in «alla pace», «abitudine e affetto» in «abitudine e consuetudine» e la punteggiatura di tre battute.
- C33: corretti «è in pericolo» in «sia in pericolo», «a che punto» in «quale», «sentirai della mia rovina» in «avrai notizia della mia distruzione», «visite» in «accessi», «monticelli di talpe» in «monticelli di terra», «attesa delusa» in «attesa rinviata», «scosso» in «riscosso», «deputazione» in «delegazione», «in possibilità» in «come possibilità», «accidente» in «caso», «chiamata in causa» in «messa alla prova», «immaginazione di un pericolo» in «sola idea di un pericolo», «materiale» in «sostanza», «crepavano» in «fendevano», «assumere» in «intraprendere», «buon peso» in «giusta ponderazione», «stabilii» in «stabilì», «condivisione» in «comprensione», «disprezzo» in «obbrobrio», «falsamente» in «a torto», «malvagio» in «maligno», «struttura» in «spoglia», «sensi» in «senso», «perso» in «perduto», la punteggiatura di sei battute e i caporali mancanti alla fine dei discorsi (s 92, 95, 139, 170, 181, 187, 199, 205).

## Controllo di coerenza terminologica (16 dicembre 2026)

Controllo sui 33 chunk italiani, confrontando le rese dello stesso termine inglese.

Nomi, luoghi e titoli:

- «Mont Blanc» reso ovunque «Monte Bianco» (corretti C15 s87 e s95); «Mont Salêve» in C29 s97 corretto in «Monte Salêve», come in C13.
- «Madame Frankenstein» in C14 s49 con la maiuscola; «professore Krempe» in C09 s11.

Termini ricorrenti:

- «fiend» e «dæmon»: «demone» (corretti «demonio» in C16 s57, s71, s116 e C33 s155, «dèmone» in C05 s46 e «mostro» in C25 s65); «monster» resta «mostro», «devil» «diavolo».
- «cottage»: «casa» (corrette «casetta» e «capanna» in C07 s44, C15 s80, C19 s18 e s21, C20 s48, s62 e s65, C21 s9, s32, s61, s83, s87, s92, s94, s139 e s141); «hut» resta «capanna», «hovel» «tugurio» (corretto C31 s63).
- «cottagers»: «contadini» (C21 s2, s56 e s75); «villagers» e «rustics»: «contadini» (C07 s66, C18 s5, C31 s77).
- «knowledge»: «conoscenza» (corrette le rese con «sapere» in C08 s12, s67, s72, s141, s164, s197 e s204, C09 s7, s43 e s77, C10 s45, C19 s62, s64 e s72, C21 s65); «wisdom»: «sapienza» (C33 s89).
- «vessel»: «vascello» (corrette le rese con «nave» o «bastimento» in C02 s38, C03 s6, C05 s18, s20 e s25, C06 s57, C33 s4, s29, s192 e s212); «ship» resta «nave». Restano «baleniera» per «whale vessel» e «barche da pesca» per «fishing vessels».
- «forest»: «foresta» (C17 s9, s29 e s80, C18 s31); «woods» resta «bosco».
- «murder»: «assassinio» (corrette le rese con «omicidio» in C14 s5, C16 s94, C22 s123 e s130, C26 s5, C27 s22 e s71, C28 s13); «murderer» resta «assassino».
- «Nature» personificata: «Natura» con la maiuscola (C22 s68, C25 s27).
