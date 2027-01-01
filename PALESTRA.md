# Palestra: movimento, salti, motore fisico e guida di moto e auto

> La fisica nuova dei veicoli, con il giro di piazza dei Mille, sta in una pagina a parte: vedi `FISICA.md`. Non è montata nel gioco.

Istruzioni per chi entra in questo ramo (per primo la chat «Albisola opus»). Il ramo è `claude/trusting-knuth-igg3zx`, nato da `main` alla gt93. Dalla gt96 è riunito a `main`.

## In breve

- Qui si costruiscono **le animazioni del personaggio e il motore fisico del gioco**, lontano dal gioco vero.
- **Montati nel gioco con la gt96** (chiesto dall'utente il 31-12-2026): la guida di moto e scooter (parte 3) e i corpi veri di chi cade dalla moto, di chi viene investito e di chi è vicino a uno scoppio (dalla parte 2).
- **Non ancora montati, e da non montare finché l'utente non lo dice**: movimento a piedi e salto (parte 1), auto contro i muri (`js/impatto.js`, dalla parte 2), regolazioni delle auto (parte 4).
- I file di queste parti (`js/duerote.js`, `js/pilota.js`, `js/fisica.js`, `js/anatomia.js`, `js/schianto.js`) adesso servono sia al gioco sia alla palestra: chi li cambia prova tutti e due.
- Le parti si montano anche separatamente: **1** movimento a piedi e salto, **2** incidenti, **3** guida delle moto, **4** regolazioni delle auto.

| Fatto | Non ancora fatto |
| --- | --- |
| Camminata, corsa, scatto, arresto, dietrofront, curve, scale, peso sulla gamba | Porte, sedersi, armi |
| Salto con lo slancio, atterraggi secondo l'altezza | Mosse di parkour nuove: restano quelle del gioco |
| Corpo abbandonato con pesi e limiti delle articolazioni, che si ripara e si rannicchia; nel gioco dalla gt96 | Cadute dall'alto e pugni: restano quelli di prima |
| Cadute dalla moto, moto che cade da sola | Passeggero, chi guida le altre moto nel traffico |
| Auto contro muri e contro auto, muso che si schiaccia | Portiere e fianchi: restano i danni di prima (`js/damage.js`) |
| Ribaltamenti: la palestra usa `js/ribalta.js` del gioco, che va già bene | |
| Guida di moto e scooter: piega, peso di chi guida, impennata, stoppie | Biciclette: restano quelle di prima |
| Regolazioni della guida delle auto, separate da quelle delle moto | Le auto a 1 sono identiche al gioco: i valori li sceglie l'utente |
| Coni, scatoloni e bidoni con un peso | Gli oggetti della città (pali, cestini, tavolini) |

| File | Che cos'è | Serve al gioco |
| --- | --- | --- |
| `js/moto.js` | Il movimento nuovo (moto = movimento). Stesse uscite di `js/andatura.js`, che continua a usare per armi, guardia, colpi e pose in volo | sì (1) |
| `js/salto.js` | Slancio, salto e tipo di atterraggio (`montaSalto`), valori `SALTO` | sì (1) |
| `data/mosse_vere.bin` | Tre pezzi di movimento vero (in piedi, camminata, corsa), 27 KB | sì (1) |
| `js/fisica.js` | Il motore: corpi rigidi, giunti con limiti, contatti con attrito. Non usa three.js | sì (2) |
| `js/anatomia.js` | Il corpo di una persona: pezzi, pesi, `LIMITI` delle articolazioni, `class Abbandono` | sì (2) |
| `js/schianto.js` | Moto che cade (`motoLibera`), pilota sbalzato (`disarciona`), pedone investito (`travolto`), valori `SCHIANTO` | sì (2) |
| `js/impatto.js` | Auto contro i muri (`monta`), muso che si schiaccia (`accartoccia`), valori `IMPATTO` | sì (2) |
| `js/caduta.js` | Nel gioco: la caduta del protagonista (dalla moto, investito, scoppio), dal botto a quando si rialza (`Caduta`) | nel gioco (2) |
| `js/investiti.js` | Nel gioco: i corpi veri dei passanti (`Corpi`), quanti insieme e che cosa hanno attorno | nel gioco (2) |
| `js/duerote.js` | Guida di moto e scooter (`montaDue`), valori `DUE` | sì (3) |
| `js/pilota.js` | Il corpo di chi guida la moto: entra in curva per primo, si sposta avanti e indietro | sì (3) |
| `js/quattroruote.js` | Regolazioni della guida delle auto (`montaAuto`), valori `AUTO` | sì (4) |
| `palestra.html`, `js/palestra.js` | Il campo di prova: pagina, comandi, camera | no |
| `js/palestra_urti.js` | Le scene di incidente e il giro completo di un fotogramma. **Da leggere come esempio di montaggio** | no |
| `js/palestra_guida.js` | Guida libera, Piazzale e Autostrada col traffico: cadere, rialzarsi, risalire, oggetti con peso | no |
| `js/palestra_barre.js` | Le barrette: intervalli e spiegazione di ognuna | no |
| `tools/prova_palestra.cjs`, `tools/prova_fisica.cjs`, `tools/prova_barre.cjs` | Prove automatiche: movimento; incidenti e guida; barrette agli estremi | no |
| `tools/mosse_vere.py` | Rifà `data/mosse_vere.bin` dai file BVH | no |
| `tools/palestra.mjs` | Prepara la palestra come pagina a sé | no |

## Come si prova

Dalla radice: `python3 -m http.server 8747`, poi `http://localhost:8747/palestra.html`. La pagina ha tre schede:

- **Movimento**: si guida il personaggio, si confronta col movimento di prima. Prove già pronte per arresto, dietrofront, salti e cadute da 2, 3, 4 e 6 m; la torre dei salti è a destra della partenza, con la salita dietro.
- **Incidenti**: quindici scene con velocità a scelta e rallentatore. Dopo una caduta basta muovere la levetta per rialzarsi.
- **Guida**: undici mezzi, sei sono auto. Autostrada con quindici auto in marcia, oppure piazzale con slalom, marciapiede e muro da sfiorare, auto ferme, scatoloni, bidoni, muretto, rampa, un pedone. «Di prima» rimette la guida delle moto del gioco.

Comandi in guida: grilletto destro gas, sinistro freno, levetta di lato sterza, A freno a mano. In moto la levetta **su e giù sposta il peso**: giù col gas impenna, su col freno fa lo stoppie. Tastiera: WASD, frecce su e giù per il peso, Spazio freno a mano, R ricomincia. Da toccare: levetta a sinistra, tasti Gas e Freno. A piedi: A (o Spazio) salta, B o Maiusc scatta.

Prove automatiche: `node tools/prova_palestra.cjs`, `node tools/prova_fisica.cjs` e `node tools/prova_barre.cjs`. Finiscono con «tutto a posto» o con l'elenco di ciò che non va. Per provare una pagina già preparata: `node tools/prova_fisica.cjs <cartella> index.html`.

Dalla console, `PAL` dà tutto: `PAL.U.parti('Moto contro il muro', 80)`, `PAL.guida('Moto naked')`, `PAL.SCHIANTO`, `PAL.IMPATTO`, `PAL.DUE`, `PAL.AUTO`, `PAL.SALTO`.

`node tools/prova_corpi.cjs` prova invece il gioco vero: cadute dalla moto e persone investite.

La palestra usa i veri `js/foot.js` e `js/persona.js`: una mappa degli import in `palestra.html` mette `js/moto.js` al posto di `js/andatura.js` e indica i file delle auto (`palestra:car` e simili). Auto, danni e ribaltamenti sono quelli veri del gioco. La versione la legge da `VERSION`.

## 1. Movimento a piedi e salto

### Come funziona

1. **Fisica** (`spingi`, `muovi`, `gira`). Da fermi, la levetta sposta prima il peso (`MOTO.peso` secondi) e solo dopo parte il passo: un colpetto non fa camminare. La frenata è uniforme. Chi inverte la marcia frena dritto, si gira quasi da fermo e riparte piano. Nelle curve strette si rallenta.
2. **Passi** (`class Andatura`). Ogni piede o è piantato, e la punta non si muove, o è in volo verso il punto dove servirà, calcolato con la strada che la fisica farà nei prossimi decimi. Se la gamba non ci arriva si fa un passo: non si trascina mai.
3. **Corpo**. Camminata e corsa di una persona vera, portate a tempo coi passi. Il bacino sta sopra ai piedi e il peso va sulla gamba che lo porta. Niente ricerca fra le registrazioni: è la parte rifatta da capo.
4. **Cambi di direzione** (`inverti`, `volta`, `meta`), misurati su un video dell'utente che cammina e si volta. Camminando il corpo gira a non più di 180 gradi al secondo (valori «Equilibrato») e il piede si posa dalla parte opposta alla spinta: più avanti frenando, più in fuori in curva. Il dietrofront ha tre appoggi: un piede frena davanti; l'altro si riappoggia vicino, già girato; il primo spinge e passa. Ci si volta dalla parte che apre le gambe; se la levetta obbliga all'altra, il secondo piede gira all'esterno.
5. **Salto** (`js/salto.js`). Il tasto prenota il salto. Da fermi ci si piega (circa 0,16 s); di corsa si aspetta che appoggi il piede da cui staccare e ci si abbassa in quel passo (da 0,05 a 0,18 s). La spinta dura quanto le gambe ci mettono a stendersi. Premuto un attimo prima di toccare terra vale lo stesso, ma prima le gambe assorbono: due salti di fila non partono più attaccati.
6. **Atterraggio**, secondo i metri di caduta (cursori): gambe che cedono, sempre più giù → da 2,3 m mani a terra → da 2,6 m, andando avanti, rotolata → da 4,8 m le gambe non reggono e si finisce a faccia in giù (corpo abbandonato, poi ci si rialza).

Se `data/mosse_vere.bin` non arriva, il corpo usa le mosse di prima. Con `SALTO.nuovo = false` torna il salto di prima. Con `MOTO.nuovo = false` torna tutto com'era; con `walker.vecchio = true` torna com'era un solo personaggio.

### Come si monta nel gioco (quando lo dice l'utente)

Queste modifiche sono state provate in una copia della gt94. Al posto di `gtNN` va la versione del momento.

1. Portare nel gioco `js/moto.js`, `js/salto.js` e `data/mosse_vere.bin`. Poi mettere **la versione giusta dentro `js/moto.js`**: i suoi `?v=gt93` devono essere uguali a quelli degli altri file. Se sono diversi il browser carica `persona.js` due volte e il corpo nuovo non parte. Da lì in poi ci pensa `tools/version.sh`.
2. `js/moto.js`: `'./andatura.js?v=base'` diventa `'./andatura.js?v=gtNN'`.
3. `js/foot.js`: `import { spingi, gira, stima, CARICA } from './andatura.js?v=gtNN'` diventa `from './moto.js?v=gtNN'`.
4. `js/persona.js`: `import { Andatura } from './andatura.js?v=gtNN'` diventa `from './moto.js?v=gtNN'`.
5. `js/main.js`: `import { caricaMoto } from './moto.js?v=gtNN';` e, subito dopo `PERSONA_READY`:
   `caricaMoto('data/mosse_vere.bin?v=' + V).catch((e) => console.warn('movimento nuovo non caricato', e));`
6. Il salto, sempre in `js/main.js`: `FOOT` va aggiunto all'import di `js/foot.js`, poi `import { montaSalto } from './salto.js?v=gtNN';` e, prima di creare il protagonista, `montaSalto(Walker, FOOT);`. Il parkour ha la precedenza sul tasto: davanti a un ostacolo parte la sua mossa. La rotolata la decide `js/salto.js` al posto di `PK.ROTOLA`. La faccia a terra è già pronta ma serve la parte 2: `hero.aFaccia = (v, vx, vz) => …`, come `facciata` in `js/palestra_urti.js`. Finché `aFaccia` non c'è, dalle altezze più grandi si finisce con le mani a terra. L'evento `land` e i danni da caduta restano com'erano: decidere con l'utente se i danni vanno rivisti.
7. Copiare i valori scelti dall'utente nei numeri di `MOTO` (`js/moto.js`), di `SALTO` (`js/salto.js`) e di `FOOT.WALK`, `RUN`, `SPRINT` (`js/foot.js`). Il pulsante «Copia i valori» della palestra li dà pronti.
8. Aggiungere ai crediti di `js/main.js` (voce «Persone») e al `README.md`: *Movimenti: Advanced Computing Center for the Arts and Design (ACCAD), The Ohio State University, Open Motion Project, licenza CC BY 3.0, adattati.* La licenza lo richiede.

Dopo il montaggio `palestra.html` e `tools/palestra.mjs` non funzionano più così come sono: `moto.js` importerebbe sé stesso. Se serve ancora, nella mappa degli import di `palestra.html` va tolta la riga di `andatura.js` e `palestra:moto` deve puntare a `js/moto.js?v=gtNN`.

#### Prove da fare dopo il montaggio

- `PORTA=8747 node tools/parkour.cjs albisola 4`, confrontata con la stessa prova su `main`.
  Già fatta sulla copia della gt94, attorno ad Albisola, col salto montato: 620 secondi di corse e salti a caso senza un guaio, e gli stessi risultati di `main` su tutti gli ostacoli tranne uno. Le moto in sosta prese di muso non si scavalcano (0 su 9, prima 9 su 9), perché la prova parte da 1,3 m e in così poco spazio il personaggio non prende velocità; sulla gt93, con 4 m di rincorsa, passavano. Se all'utente non va, si alza `MOTO.spinta` o si abbassano le soglie di velocità in `js/parkour.js` (`PK.CORSA` e il `v < 3` di `M.oltre`).
- A mano: mirare e sparare, colpi e mazza, salto da fermi e in corsa, nuoto, salire e scendere da auto e moto, scale, moli, prima persona, passaggi stretti e negozi.
- Il protagonista ora si ferma in più spazio (circa 1,6 m dalla corsa, prima 0,7). Controllare i punti dove deve fermarsi preciso: porte, sportelli, tapis roulant, bordi.

## 2. Incidenti

### Come funziona

- **Motore** (`js/fisica.js`). Dinamica a posizioni a piccoli passi. I contatti fermano, non rilanciano, e non aggiungono energia. Un corpo fermo si addormenta e non costa niente.
- **Persona** (`js/anatomia.js`). Tredici pezzi con il peso che hanno nel corpo vero. Ogni articolazione ha un cono e una torsione massimi (`LIMITI`), ginocchia e gomiti si piegano da una parte sola. Dopo un decimo di secondo chi è cosciente porta le braccia davanti alla faccia e si raccoglie: ogni articolazione ha una forza massima (`GIUNTI`), quindi se l'urto è più forte non ci riesce. La forza cambia un po' ogni volta e da un braccio all'altro, e un colpo forte alla testa la toglie quasi tutta. È una richiesta dell'utente: i primi corpi erano «un po' troppo molli».
- **Caduta dalla moto** (`js/schianto.js`). Il pilota conserva la velocità che aveva **prima** dell'urto. Le auto non sono più scatole alte: hanno cofano, parabrezza e tetto, quindi ci si passa sopra. La moto è un corpo a parte.
- **Chi viene investito** (`Investe` e valori `INVESTE` in `js/schianto.js`, regola dell'utente). Preso dritto da un'auto bassa (`cofano`) viene alzato, passa sopra cofano, vetro e tetto e resta dietro. Preso di spigolo, piano, da una moto o da un furgone (`spigolo`) scivola lungo la fiancata. In nessuno dei due casi prende più di un quinto della velocità del veicolo: **mai sparato in avanti**. Se lo colpiscono fianco o coda (`fianco`), per esempio in derapata, va dove va quel punto dell'auto.
- **Auto contro il muro** (`js/impatto.js`). La velocità contro il muro si spegne in pochi decimi mentre il muso si schiaccia; nessun rimbalzo. Di striscio resta quasi tutta la velocità lungo il muro e l'auto si raddrizza.

### Perché nel gioco si vola all'indietro (misurato sulla gt93)

Per chi cade ogni veicolo è un muro alto 2,2 m (`js/rotola.js`), e la velocità con cui parte è letta dopo che l'urto l'ha già invertita. In circa una prova su quattro il pilota torna indietro, fino a 30 m. Le auto contro un muro perdono tutto in un fotogramma e ripartono all'indietro a 8-11 km/h, per 7-17 m. Una traccia di regole più vecchie resta in `js/car.js` (verso le righe 613-635): un'auto che abbatte un oggetto o un muretto perde solo il 5% di velocità.

### Com'è montato nel gioco (gt96)

- `js/caduta.js`: `fallOff` in `js/main.js` chiama `CADE`; se non può partire (`DUE.nuovo = false`, guida «Classica» o «Precedente», bicicletta) resta la caduta di prima. A piedi, `CADE.cadi` quando un veicolo investe il protagonista o qualcosa scoppia vicino.
- `js/investiti.js`: `crowd.corpi`, al massimo quattro corpi insieme (due sui telefoni) entro 60 m. Oltre, il volo semplice di `js/peds.js` con la stessa regola. Il disegno passa da `Anima.fisico` in `js/gente.js`.
- Prova nel gioco vero: `node tools/prova_corpi.cjs`.

### Come si monta il resto

I punti 2 e 6 (auto contro i muri) sono ancora da fare; gli altri sono fatti e restano come spiegazione.

Il giro è già scritto in `js/palestra_urti.js`: conviene leggere quello. I punti del gioco (numeri di riga della gt93):

1. Togliere le provenienze `palestra:` negli import. In `js/anatomia.js`, `js/schianto.js`, `js/impatto.js`, `js/pilota.js` e `js/duerote.js` gli altri file nuovi sono importati senza `?v=`: aggiungerlo.
2. `js/main.js`, all'avvio: `monta(Car)`. Vale per tutte le auto. Con `IMPATTO.nuovo = false` torna com'era.
3. Un solo `Fisica` per tutto il gioco, con `suolo(x, z, y)` preso dal terreno e `ostacoli` presi dai muri e dai veicoli vicini. `F.passo(dt)` dopo le auto e prima di disegnare.
4. `fallOff(k)` (riga 495): al posto della caduta di prima, `motoLibera` e `disarciona`. Serve la velocità del fotogramma **prima** dell'urto. Le chiamate sono in `crashFx` (446), nella riga 631 e nella 3225.
5. Mentre `walker.lancio` è acceso `js/persona.js` lascia il corpo alla fisica. Per rialzarsi: `Urti.rialza` in `js/palestra_urti.js`.
6. `car.schiacciato` dice quanto e dove schiacciare il muso: `accartoccia(danni, …)`, poi va azzerato. **Da verificare** che la riparazione rimetta a posto la forma.
7. Passanti: `hitBy`, `knock`, `ragStep` e `rest` in `js/peds.js`, più `js/gente.js`. `travolto` è pronto, ma tenere accesi pochi corpi insieme (4-6) e misurare sui telefoni.

## 3. Guida di moto e scooter

La levetta comanda subito la curva, la piega la insegue (richiesta dell'utente del 31-12-2026; prima era la piega a comandare, e il muso andava per 0,2 s dalla parte sbagliata). Quanto si può stringere dipende sempre da piega massima e velocità.

- `gira`: prontezza della curva. `subito`: parte della curva che c'è al primo tocco; il resto arriva in `tenuta` secondi. `ritardo`: quanto dopo parte la piega, senza cambiare la strada (raddrizzandosi, la metà).
- I valori di serie di `DUE` sono quelli mandati dall'utente (preset «La tua», aggiornato il 31-12-2026): ha detto «così mi piace». Lo stesso vale per `AUTO`. Le barrette `corpo` e `aiuto` non ci sono più: vedi il punto su impennata e stoppie.
- Scendendo in piega sono le ruote a spostarsi sotto al peso, dalla parte opposta (controsterzo): può rallentare l'ingresso in curva, mai rovesciarlo. La ruota dietro segue quella davanti senza strisciare.
- Il peso di chi guida (`inp.peso`: −1 indietro, 1 avanti) conta davvero. Impennata: gas e peso indietro. Stoppie: freno e peso avanti. Senza spostarsi non succede né l'una né l'altro.
- **Impennata e stoppie** (`C.wheelie`, richiesta dell'utente del 31-12-2026). Gas e levetta indietro, freno e levetta avanti. Si sale, si resta in bilico (circa 41-64° impennando, 29-50° in stoppie), e **a tenere tutto a fondo ci si ribalta sempre**: nessun valore lo impedisce. A metà levetta si resta su, mollando si torna giù. Su una ruota si curva un po', a elastico: all'inizio la moto resiste, poi si lascia andare, e fatica anche a raddrizzarsi; più si va forte meno curva (`curvaU` quanto, `molla` quanto resiste). Per ognuna delle due ci sono tre valori: quanto si alza facilmente (`alzaI`, `alzaS`), quanto sale in fretta (`saleI`, `saleS`), secondi di bilico (`reggeI`, `reggeS`). `coppia` dice quanto conta la spinta vera del mezzo in quel momento, quindi motore, marcia e velocità. Andando piano uno stoppie può finire prima, perché la moto si ferma.
- **Ribaltandosi** (`cade` in `js/palestra_guida.js`) moto e pilota continuano la rotazione che avevano attorno alla ruota a terra. Tre cose da non perdere nel montaggio: partire con le gomme appoggiate e non dentro l'asfalto, azzerare l'inclinazione del gruppo del personaggio (è già nel corpo), e per mezzo secondo la gomma dietro che rotola senza attrito.
- **Il corpo di chi guida** (`js/pilota.js`, valori `PILOTA`; solo da vedere) dipende dalla velocità. Con i valori scelti dall'utente il 31-12-2026, sotto 35 km/h resta quasi dritto rispetto al terreno e va giù la moto, con il braccio interno steso e quello esterno piegato; a velocità medie piega con lei; da 125 km/h si sporge verso l'interno, del tutto a 180. Segue la levetta: al centro torna sulla sella, dall'altra parte passa dall'altro lato. Sugli scooter si sporge poco.
- **Sterzando non si cade mai**: si cade solo per un urto sopra 4,5 m/s, come adesso.

**Montata nel gioco dalla gt96** per moto e scooter del protagonista; le moto del traffico e della polizia hanno il loro movimento di sempre. Com'è fatto: `montaDue(Car)`, una riga in `js/main.js`. In `inp` va aggiunto `peso`, dalla levetta su e giù quando si guida una moto; il vecchio tasto dell'impennata continua a valere (è come il peso tutto indietro). Per il corpo, `Pilota` di `js/pilota.js` al posto di `HeroMoto`. `car.steer` delle moto diventa l'angolo del manubrio da disegnare, `car.stp` l'angolo dello stoppie, `car.y1` quanto il muso guarda fuori dalla strada: come disegnarli è in `js/palestra_guida.js`. Biciclette, freno a mano e sgommata da fermi passano ancora dal codice di prima, e così tutto con `DUE.nuovo = false`.

## 4. Regolazioni delle auto

La guida delle auto è quella del gioco: `js/quattroruote.js` moltiplica i suoi numeri (levetta, volante, prontezza a girare, tenuta, retro, motore, freni, scocca, aiuti). **Con tutti i valori a 1 (pulsante «Come nel gioco») è identica al gioco**, verificato su sei auto. È separata dalle moto: `AUTO` e `DUE` non hanno niente in comune.

Montaggio: `montaAuto(Car)` dopo gli altri, e `car.regolata = true` sull'auto del protagonista. Le auto senza quel segno, cioè il traffico, non cambiano.

Non montate: aspettano il sì dell'utente.

## Che cosa non cambiare intanto

`js/moto.js` si appoggia a questi file: `js/andatura.js`, `js/persona.js`, `js/foot.js`, `js/parkour.js`, `js/salti.js`, `data/persona.bin`, `data/mosse.bin`. La fisica e la guida si appoggiano a: `js/car.js`, `js/bodies.js`, `js/board.js`, `js/rotola.js`, `js/peds.js`, `js/ribalta.js`, `js/guida.js`, `js/molle.js`, `js/damage.js`, `js/vehicles.js`, `js/auto.js`, `js/sella.js` e alla parte `fallOff` di `js/main.js`. Correzioni di velocità di calcolo e cambi di numero di versione vanno bene. Se serve cambiarne il comportamento, avvisare prima l'utente: `js/moto.js` contiene una copia adattata della funzione `piedi` di `js/andatura.js`, da riallineare a mano.

## Misure

### Movimento (valori «Equilibrato»)

| | Nuovo | Di prima |
| --- | --- | --- |
| Arresto dalla corsa, 4,9 m/s | 0,70 s, 1,6 m | 0,32 s, 0,7 m |
| Dietrofront in corsa: girato / di nuovo in corsa | 1,5 s / 1,6 s | 0,4 s / 0,45 s |
| Dietrofront camminando: di nuovo in cammino | circa 0,9 s (nel video dell'utente circa 1,5 s) | non misurato |
| Piedi in appoggio che scivolano, per metro di strada | 0,2 cm | 0,9 cm |
| Calcolo a fotogramma (computer di prova) | 0,04 ms | 0,05 ms |

### Salto (valori «Equilibrato»)

| | Dal tasto allo stacco | Altezza |
| --- | --- | --- |
| Da fermo | 0,15-0,17 s | 0,62 m |
| Camminando | 0,13 s | 0,64 m |
| Di corsa | 0,07-0,18 s | 0,82 m |
| Scattando | 0,10-0,18 s | 0,86 m |

La velocità in avanti resta tutta. Fra due salti di fila si sta a terra almeno 0,13 s.

### Incidenti (palestra)

| | Nuovo | gt93 |
| --- | --- | --- |
| Cadute dalla moto finite all'indietro | nessuna su 25 | 4 su 15-18, fino a 30 m |
| Moto a 80 km/h contro la fiancata | 25 m in avanti | non misurato a questa velocità; a 50 km/h due su tre ferme dopo 1,9 m |
| Moto a 80 km/h contro un muro alto | il pilota si ferma lì | |
| Auto contro il muro a 110 / 160 km/h, quanto torna indietro | 0 / 0 m | 6,8 / 17,1 m |
| Calcolo a fotogramma (computer di prova) | 0,2-0,8 ms con un pilota e una moto | |

### Guida (moto naked a 60 km/h, levetta a fondo, primi valori «La tua»)

| | |
| --- | --- |
| Strada già girata dopo 0,1 / 0,2 / 0,5 / 1 s | 1° / 4° / 21° / 62° (prima −3° / −5° / 8° / 45°) |
| Piega dopo 0,1 / 0,2 / 0,5 / 1 s | 0° / 4° / 34° / 50° |
| Lasciando la levetta, quanto gira ancora | circa 7° |
| Quanto sposta un colpetto di levetta in autostrada («Equilibrata») | 0,65-0,75 m |
| Impennata tenuta a fondo, valori dell'utente, naked da 30 km/h: ruota su / ribaltata | 0,7 s / 1,8 s |
| La stessa da 110 km/h; stoppie da 90 km/h | 1,0 s / 2,5 s; 0,8 s / 1,6 s |
| Curva in impennata, levetta a fondo per 1,7 s: a 35 / 130 km/h | 57° / 5° |
| Calcolo a fotogramma in autostrada con quindici auto | 0,2-0,5 ms |

Con i primi valori del pilota (0,75; 70; 1; 100), inclinazione del busto con la moto a 52-53°, levetta a fondo: 15° a 30 km/h, 56° a 85, 73° a 180 (bacino fuori di 19 cm). Misurata dal bacino al collo.

Non misurato: telefoni e iPad veri.

## Fonti

Limiti delle articolazioni: tabelle AAOS, CDC e DVA. Pesi dei segmenti: de Leva (1996). Alcuni valori non si trovavano nelle tabelle e sono stime.

### Registrazioni

ACCAD, The Ohio State University, *Open Motion Project*, raccolta `Male1` (`Male1_bvh.zip`), <https://accad.osu.edu/research/motion-lab/system-data>, licenza [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Adattate allo scheletro del gioco da `tools/mosse_vere.py`; i file originali non sono nel repository.
