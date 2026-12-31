# Palestra: il movimento nuovo del personaggio

Istruzioni per chi entra in questo ramo (per primo la chat «Albisola opus»). Il ramo è `claude/trusting-knuth-igg3zx`, nato da `main` alla gt93.

## In breve

- Il ramo contiene **solo file nuovi**: nessun file del gioco è stato toccato. Finché non lo si monta, il gioco resta identico.
- **Non unirlo e non montarlo finché l'utente non lo dice.** Prima l'utente prova la palestra e sceglie i valori.
- Fatti: camminata, corsa, scatto, arresto, dietrofront, curve, spostamento del peso. **Non ancora fatti:** salti e parkour nuovi, urti e investimenti, porte, sedersi, moto, armi. Lì resta il movimento di prima.

| File | Che cos'è |
| --- | --- |
| `js/moto.js` | Il movimento nuovo. Ha le stesse uscite di `js/andatura.js`, che continua a usare per armi, nuoto, aria e atterraggi |
| `data/mosse_vere.bin` | 28 registrazioni di persone vere, 141 secondi, circa 700 KB |
| `palestra.html`, `js/palestra.js` | Il campo di prova. Non servono al gioco |
| `tools/mosse_vere.py` | Rifà `data/mosse_vere.bin` dai file BVH |
| `tools/prova_palestra.cjs` | Prove automatiche |
| `tools/palestra.mjs` | Prepara la palestra come pagina a sé |

## Come si prova

Dalla radice: `python3 -m http.server 8747`, poi `http://localhost:8747/palestra.html`. Prove automatiche: `node tools/prova_palestra.cjs`.

La palestra usa i veri `js/foot.js` e `js/persona.js`: una mappa degli import in `palestra.html` mette `js/moto.js` al posto di `js/andatura.js`. La versione la legge da `VERSION`.

## Come funziona

1. **Fisica** (`spingi`, `muovi`, `gira`). Da fermi, la levetta sposta prima il peso (`MOTO.peso` secondi) e solo dopo parte il passo: un colpetto non fa camminare. La frenata è uniforme. Chi inverte la marcia frena dritto, si gira quasi da fermo e riparte piano. Nelle curve strette si rallenta.
2. **Corpo** (`class Andatura`). Ogni decimo di secondo cerca, fra tutti i fotogrammi registrati e i loro specchi, quello che continua meglio la posa di adesso e va dove la fisica porterà il corpo. Il passaggio fra due pezzi si scioglie con l'inerzia di ogni osso. I piedi che appoggiano restano fermi a terra.

Se `data/mosse_vere.bin` non arriva, il corpo usa le mosse di prima. Con `MOTO.nuovo = false` torna tutto com'era; con `walker.vecchio = true` torna com'era un solo personaggio.

## Come si monta nel gioco (quando lo dice l'utente)

Queste modifiche sono state provate in una copia della gt93. Al posto di `gtNN` va la versione del momento.

1. Portare nel gioco `js/moto.js` e `data/mosse_vere.bin`. Poi mettere **la versione giusta dentro `js/moto.js`**: i suoi `?v=gt93` devono essere uguali a quelli degli altri file. Se sono diversi il browser carica `persona.js` due volte e il corpo nuovo non parte. Da lì in poi ci pensa `tools/version.sh`.
2. `js/moto.js`: `'./andatura.js?v=base'` diventa `'./andatura.js?v=gtNN'`.
3. `js/foot.js`: `import { spingi, gira, stima, CARICA } from './andatura.js?v=gtNN'` diventa `from './moto.js?v=gtNN'`.
4. `js/persona.js`: `import { Andatura } from './andatura.js?v=gtNN'` diventa `from './moto.js?v=gtNN'`.
5. `js/main.js`: `import { caricaMoto } from './moto.js?v=gtNN';` e, subito dopo `PERSONA_READY`:
   `caricaMoto('data/mosse_vere.bin?v=' + V).catch((e) => console.warn('movimento nuovo non caricato', e));`
6. Copiare i valori scelti dall'utente nei numeri di `MOTO` (`js/moto.js`) e di `FOOT.WALK`, `RUN`, `SPRINT` (`js/foot.js`). Il pulsante «Copia i valori» della palestra li dà pronti.
7. Aggiungere ai crediti di `js/main.js` (voce «Persone») e al `README.md`: *Movimenti: Advanced Computing Center for the Arts and Design (ACCAD), The Ohio State University, Open Motion Project, licenza CC BY 3.0, adattati.* La licenza lo richiede.

Dopo il montaggio `palestra.html` e `tools/palestra.mjs` non funzionano più così come sono: `moto.js` importerebbe sé stesso. Se serve ancora, nella mappa degli import di `palestra.html` va tolta la riga di `andatura.js` e `palestra:moto` deve puntare a `js/moto.js?v=gtNN`.

### Prove da fare dopo il montaggio

- `PORTA=8747 node tools/parkour.cjs albisola 4`, confrontata con la stessa prova su `main`.
  Già fatta sulla copia, attorno ad Albisola: 620 secondi di corse e salti a caso senza un guaio. Partendo da 1,3 m dall'ostacolo (com'è scritta la prova) cambiano due cose: le moto prese di muso non si scavalcano (0 su 9, prima 9 su 9) e il volteggio automatico in corsa non parte, perché in così poco spazio il personaggio non prende velocità. Con 4 m di rincorsa i risultati sono uguali a prima. Se all'utente non va, si alza `MOTO.spinta` o si abbassano le soglie di velocità in `js/parkour.js` (`PK.CORSA` e il `v < 3` di `M.oltre`).
- A mano: mirare e sparare, colpi e mazza, salto da fermi e in corsa, nuoto, salire e scendere da auto e moto, scale, moli, prima persona, passaggi stretti e negozi.
- Il protagonista ora si ferma in più spazio (circa 1,8 m dalla corsa, prima 0,7). Controllare i punti dove deve fermarsi preciso: porte, sportelli, tapis roulant, bordi.

## Che cosa non cambiare intanto

`js/moto.js` si appoggia a questi file: `js/andatura.js`, `js/persona.js`, `js/foot.js`, `js/parkour.js`, `js/salti.js`, `data/persona.bin`, `data/mosse.bin`. I cambi di numero di versione vanno bene. Se serve cambiarne il comportamento, avvisare prima l'utente: `js/moto.js` contiene una copia adattata della funzione `piedi` di `js/andatura.js`, da riallineare a mano.

## Misure (gt93, valori «Equilibrato»)

| | Nuovo | Di prima |
| --- | --- | --- |
| Arresto da 5,2 m/s | 0,75 s, 1,8 m | 0,33 s, 0,7 m |
| Dietrofront in corsa: girato / di nuovo in corsa | 0,8 s / 1,4 s | 0,4 s / 0,45 s |
| Calcolo a fotogramma (computer di prova) | 0,06 ms | 0,04 ms |
| Piedi in appoggio che scivolano, per metro di strada | 0,9 cm | 0,9 cm |

Non misurato: telefoni e iPad veri.

## Fonte delle registrazioni

ACCAD, The Ohio State University, *Open Motion Project*, raccolta `Male1` (`Male1_bvh.zip`), <https://accad.osu.edu/research/motion-lab/system-data>, licenza [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Adattate allo scheletro del gioco da `tools/mosse_vere.py`; i file originali non sono nel repository.
