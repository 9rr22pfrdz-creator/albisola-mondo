# Palestra: movimento, motore fisico e guida delle moto

Istruzioni per chi entra in questo ramo (per primo la chat «Albisola opus»). Il ramo è `claude/trusting-knuth-igg3zx`, nato da `main` alla gt93.

## In breve

- Qui si costruiscono **le animazioni del personaggio e il motore fisico del gioco**, lontano dal gioco vero.
- Il ramo contiene **solo file nuovi**: nessun file del gioco è stato toccato. Finché non lo si monta, il gioco resta identico.
- **Non unirlo e non montarlo finché l'utente non lo dice.** Prima l'utente prova la palestra e sceglie i valori.
- Le tre parti si montano anche separatamente: **1** movimento a piedi, **2** incidenti, **3** guida delle moto.

| Fatto | Non ancora fatto |
| --- | --- |
| Camminata, corsa, scatto, arresto, dietrofront, curve, peso | Salti e parkour nuovi, porte, sedersi, armi |
| Corpo abbandonato con pesi e limiti delle articolazioni | Montaggio nel gioco, protagonista e passanti (`js/peds.js`, `js/gente.js`) |
| Cadute dalla moto, moto che cade da sola | Passeggero, biciclette, chi guida le altre moto nel traffico |
| Auto contro muri e contro auto, muso che si schiaccia | Portiere e fianchi: restano i danni di prima (`js/damage.js`) |
| Ribaltamenti: la palestra usa `js/ribalta.js` del gioco, che va già bene | |
| Guida di moto e scooter | Biciclette, impennata: restano quelle di prima |
| Coni, scatoloni e bidoni con un peso | Gli oggetti della città (pali, cestini, tavolini) |

| File | Che cos'è | Serve al gioco |
| --- | --- | --- |
| `js/moto.js` | Il movimento nuovo (moto = movimento). Stesse uscite di `js/andatura.js`, che continua a usare per armi, nuoto, aria e atterraggi | sì (1) |
| `data/mosse_vere.bin` | 28 registrazioni di persone vere, 141 secondi, circa 700 KB | sì (1) |
| `js/fisica.js` | Il motore: corpi rigidi, giunti con limiti, contatti con attrito. Non usa three.js | sì (2) |
| `js/anatomia.js` | Il corpo di una persona: pezzi, pesi, `LIMITI` delle articolazioni, `class Abbandono` | sì (2) |
| `js/schianto.js` | Moto che cade (`motoLibera`), pilota sbalzato (`disarciona`), pedone investito (`travolto`), valori `SCHIANTO` | sì (2) |
| `js/impatto.js` | Auto contro i muri (`monta`), muso che si schiaccia (`accartoccia`), valori `IMPATTO` | sì (2) |
| `js/duerote.js` | Guida di moto e scooter (`montaDue`), valori `DUE` | sì (3) |
| `palestra.html`, `js/palestra.js` | Il campo di prova: pagina, comandi, camera | no |
| `js/palestra_urti.js` | Le scene di incidente e il giro completo di un fotogramma. **Da leggere come esempio di montaggio** | no |
| `js/palestra_guida.js` | Il piazzale della guida libera: cadere, rialzarsi, risalire, oggetti con peso | no |
| `tools/prova_palestra.cjs`, `tools/prova_fisica.cjs` | Prove automatiche: movimento; incidenti e guida | no |
| `tools/mosse_vere.py` | Rifà `data/mosse_vere.bin` dai file BVH | no |
| `tools/palestra.mjs` | Prepara la palestra come pagina a sé | no |

## Come si prova

Dalla radice: `python3 -m http.server 8747`, poi `http://localhost:8747/palestra.html`. La pagina ha tre schede:

- **Movimento**: si guida il personaggio, si confronta col movimento di prima.
- **Incidenti**: quindici scene con velocità a scelta e rallentatore. Dopo una caduta basta muovere la levetta per rialzarsi.
- **Guida**: piazzale con slalom, marciapiede e muro da sfiorare, auto ferme, scatoloni, bidoni, muretto, rampa, un pedone. «Di prima» rimette la guida delle moto del gioco.

Comandi in guida: grilletto destro gas, sinistro freno, levetta sterzo, A freno a mano, B col gas impenna. Tastiera: WASD, Spazio, Maiusc, R ricomincia. Da toccare: levetta a sinistra, tasti Gas e Freno.

Prove automatiche: `node tools/prova_palestra.cjs` e `node tools/prova_fisica.cjs`. Finiscono con «tutto a posto» o con l'elenco di ciò che non va. Per provare una pagina già preparata: `node tools/prova_fisica.cjs <cartella> index.html`.

Dalla console, `PAL` dà tutto: `PAL.U.parti('Moto contro il muro', 80)`, `PAL.guida('Moto naked')`, `PAL.SCHIANTO`, `PAL.IMPATTO`, `PAL.DUE`.

La palestra usa i veri `js/foot.js` e `js/persona.js`: una mappa degli import in `palestra.html` mette `js/moto.js` al posto di `js/andatura.js` e indica i file delle auto (`palestra:car` e simili). Auto, danni e ribaltamenti sono quelli veri del gioco. La versione la legge da `VERSION`.

## 1. Movimento a piedi

### Come funziona

1. **Fisica** (`spingi`, `muovi`, `gira`). Da fermi, la levetta sposta prima il peso (`MOTO.peso` secondi) e solo dopo parte il passo: un colpetto non fa camminare. La frenata è uniforme. Chi inverte la marcia frena dritto, si gira quasi da fermo e riparte piano. Nelle curve strette si rallenta.
2. **Corpo** (`class Andatura`). Ogni decimo di secondo cerca, fra tutti i fotogrammi registrati e i loro specchi, quello che continua meglio la posa di adesso e va dove la fisica porterà il corpo. Il passaggio fra due pezzi si scioglie con l'inerzia di ogni osso. I piedi che appoggiano restano fermi a terra.

Se `data/mosse_vere.bin` non arriva, il corpo usa le mosse di prima. Con `MOTO.nuovo = false` torna tutto com'era; con `walker.vecchio = true` torna com'era un solo personaggio.

### Come si monta nel gioco (quando lo dice l'utente)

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

#### Prove da fare dopo il montaggio

- `PORTA=8747 node tools/parkour.cjs albisola 4`, confrontata con la stessa prova su `main`.
  Già fatta sulla copia, attorno ad Albisola: 620 secondi di corse e salti a caso senza un guaio. Partendo da 1,3 m dall'ostacolo (com'è scritta la prova) cambiano due cose: le moto prese di muso non si scavalcano (0 su 9, prima 9 su 9) e il volteggio automatico in corsa non parte, perché in così poco spazio il personaggio non prende velocità. Con 4 m di rincorsa i risultati sono uguali a prima. Se all'utente non va, si alza `MOTO.spinta` o si abbassano le soglie di velocità in `js/parkour.js` (`PK.CORSA` e il `v < 3` di `M.oltre`).
- A mano: mirare e sparare, colpi e mazza, salto da fermi e in corsa, nuoto, salire e scendere da auto e moto, scale, moli, prima persona, passaggi stretti e negozi.
- Il protagonista ora si ferma in più spazio (circa 1,8 m dalla corsa, prima 0,7). Controllare i punti dove deve fermarsi preciso: porte, sportelli, tapis roulant, bordi.

## 2. Incidenti

### Come funziona

- **Motore** (`js/fisica.js`). Dinamica a posizioni a piccoli passi. I contatti fermano, non rilanciano, e non aggiungono energia. Un corpo fermo si addormenta e non costa niente.
- **Persona** (`js/anatomia.js`). Tredici pezzi con il peso che hanno nel corpo vero. Ogni articolazione ha un cono e una torsione massimi (`LIMITI`), ginocchia e gomiti si piegano da una parte sola. Per un attimo i muscoli tengono la posa, poi cedono.
- **Caduta dalla moto** (`js/schianto.js`). Il pilota conserva la velocità che aveva **prima** dell'urto. Le auto non sono più scatole alte: hanno cofano, parabrezza e tetto, quindi ci si passa sopra. La moto è un corpo a parte.
- **Auto contro il muro** (`js/impatto.js`). La velocità contro il muro si spegne in pochi decimi mentre il muso si schiaccia; nessun rimbalzo. Di striscio resta quasi tutta la velocità lungo il muro e l'auto si raddrizza.

### Perché nel gioco si vola all'indietro (misurato sulla gt93)

Per chi cade ogni veicolo è un muro alto 2,2 m (`js/rotola.js`), e la velocità con cui parte è letta dopo che l'urto l'ha già invertita. In circa una prova su quattro il pilota torna indietro, fino a 30 m. Le auto contro un muro perdono tutto in un fotogramma e ripartono all'indietro a 8-11 km/h, per 7-17 m. Una traccia di regole più vecchie resta in `js/car.js` (verso le righe 613-635): un'auto che abbatte un oggetto o un muretto perde solo il 5% di velocità.

### Come si monta (non ancora provato nel gioco)

Il giro è già scritto in `js/palestra_urti.js`: conviene leggere quello. I punti del gioco (numeri di riga della gt93):

1. Togliere le provenienze `palestra:` negli import. In `js/anatomia.js`, `js/schianto.js`, `js/impatto.js` e `js/duerote.js` gli altri file nuovi sono importati senza `?v=`: aggiungerlo.
2. `js/main.js`, all'avvio: `monta(Car)`. Vale per tutte le auto. Con `IMPATTO.nuovo = false` torna com'era.
3. Un solo `Fisica` per tutto il gioco, con `suolo(x, z, y)` preso dal terreno e `ostacoli` presi dai muri e dai veicoli vicini. `F.passo(dt)` dopo le auto e prima di disegnare.
4. `fallOff(k)` (riga 495): al posto della caduta di prima, `motoLibera` e `disarciona`. Serve la velocità del fotogramma **prima** dell'urto. Le chiamate sono in `crashFx` (446), nella riga 631 e nella 3225.
5. Mentre `walker.lancio` è acceso `js/persona.js` lascia il corpo alla fisica. Per rialzarsi: `Urti.rialza` in `js/palestra_urti.js`.
6. `car.schiacciato` dice quanto e dove schiacciare il muso: `accartoccia(danni, …)`, poi va azzerato. **Da verificare** che la riparazione rimetta a posto la forma.
7. Passanti: `hitBy`, `knock`, `ragStep` e `rest` in `js/peds.js`, più `js/gente.js`. `travolto` è pronto, ma tenere accesi pochi corpi insieme (4-6) e misurare sui telefoni.

## 3. Guida di moto e scooter

La piega comanda la curva: quanto si stringe dipende da piega e velocità, non dal manubrio. Prima di piegare c'è un accenno di controsterzo. Andando forte la moto è più pesante da buttare giù. Da piegati si frena e si accelera meno, a tutto gas il retro si allarga un poco. **Sterzando non si cade mai**: si cade solo per un urto sopra 4,5 m/s, come adesso.

Montaggio: `montaDue(Car, { impenna })`, con `impenna` da `js/guida.js`. Una riga in `js/main.js`, dopo `monta(Car)`. `car.steer` delle moto diventa l'angolo del manubrio da disegnare. Biciclette, freno a mano e sgommata da fermi passano ancora dal codice di prima, e così tutto con `DUE.nuovo = false`. Da ricontrollare dopo il montaggio: moto del traffico e della polizia, missioni e gare a tempo, perché le moto ora girano più largo.

## Che cosa non cambiare intanto

`js/moto.js` si appoggia a questi file: `js/andatura.js`, `js/persona.js`, `js/foot.js`, `js/parkour.js`, `js/salti.js`, `data/persona.bin`, `data/mosse.bin`. La fisica e la guida si appoggiano a: `js/car.js`, `js/bodies.js`, `js/board.js`, `js/rotola.js`, `js/peds.js`, `js/ribalta.js`, `js/guida.js`, `js/molle.js`, `js/damage.js`, `js/vehicles.js`, `js/auto.js`, `js/sella.js` e alla parte `fallOff` di `js/main.js`. Correzioni di velocità di calcolo e cambi di numero di versione vanno bene. Se serve cambiarne il comportamento, avvisare prima l'utente: `js/moto.js` contiene una copia adattata della funzione `piedi` di `js/andatura.js`, da riallineare a mano.

## Misure

### Movimento (gt93, valori «Equilibrato»)

| | Nuovo | Di prima |
| --- | --- | --- |
| Arresto da 5,2 m/s | 0,75 s, 1,8 m | 0,33 s, 0,7 m |
| Dietrofront in corsa: girato / di nuovo in corsa | 0,8 s / 1,4 s | 0,4 s / 0,45 s |
| Calcolo a fotogramma (computer di prova) | 0,06 ms | 0,04 ms |
| Piedi in appoggio che scivolano, per metro di strada | 0,9 cm | 0,9 cm |

### Incidenti (palestra)

| | Nuovo | gt93 |
| --- | --- | --- |
| Cadute dalla moto finite all'indietro | nessuna su 25 | 4 su 15-18, fino a 30 m |
| Moto a 80 km/h contro la fiancata | 25 m in avanti | non misurato a questa velocità; a 50 km/h due su tre ferme dopo 1,9 m |
| Moto a 80 km/h contro un muro alto | il pilota si ferma lì | |
| Auto contro il muro a 110 / 160 km/h, quanto torna indietro | 0 / 0 m | 6,8 / 17,1 m |
| Calcolo a fotogramma (computer di prova) | 0,2-0,8 ms con un pilota e una moto | |

### Guida (moto naked)

| | Nuova | gt93 |
| --- | --- | --- |
| Tempo per arrivare in piega | 0,45-0,57 s | 0,27 s |
| Raggio di curva a 30 / 60 / 120 km/h | 4,5 / 18 / 64 m | 4,3 / 16 / 44 m |
| Frenata da 60 km/h | 12,6 m | 8,6 m |
| Da 0 a 60 km/h | 2,0 s | 2,0 s |

Non misurato: telefoni e iPad veri.

## Fonti

Limiti delle articolazioni: tabelle AAOS, CDC e DVA. Pesi dei segmenti: de Leva (1996). Alcuni valori non si trovavano nelle tabelle e sono stime.

### Registrazioni

ACCAD, The Ohio State University, *Open Motion Project*, raccolta `Male1` (`Male1_bvh.zip`), <https://accad.osu.edu/research/motion-lab/system-data>, licenza [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Adattate allo scheletro del gioco da `tools/mosse_vere.py`; i file originali non sono nel repository.
