# Fisica nuova dei veicoli (prova su strada)

Auto, furgone, moto e scooter con una fisica scritta da capo, provata sulle vie attorno a piazza dei Mille. **Non è montata nel gioco**: i file del gioco non la
usano e non sono stati toccati. Si monta solo quando lo dice l'utente, dopo che ha guidato e scelto i valori.

## Com'è fatta
Tutto a 480 passi al secondo. Nessuna spinta nascosta: quello che non è fisica è un aiuto o una finzione dichiarata, con la sua manopola (vedi «Gli aiuti» e «Le due finzioni»).

**Auto e furgone**: un corpo rigido su quattro ruote.
- `js/telaio.js`: il corpo, sospensioni, gomme, motore, frizione (centrifuga negli scooter) e marce.
- `js/telaio_urti.js`: muri, pali, cordoli, veicoli fra loro. La lamiera cede e resta piegata, quindi l'urto si assorbe e non si rimbalza. Una strisciata non sterza.
- `js/telaio_dati.js`: pesi, misure, motori e gomme. Gli altri veicoli del catalogo li ricava `datiDi` in `js/telaio_mondo.js`.
- `js/telaio_auto.js`: chi guida (levetta, volante, cambio) e gli aiuti elettronici. `TIPI_AUTO` sono i caratteri.

**Moto e scooter**: pezzi snodati, 13 movimenti (telaio, sterzo, forca, forcellone, ruote, busto di chi guida). Nessuna forza la fa girare: chi guida spinge sul
manubrio, la moto piega e per questo curva. Di serie il corpo aiuta a buttarla giù; nel carattere Reale fa tutto il manubrio.
- `js/telaio_due.js`: il calcolo. `js/telaio_due_dati.js`: i dati e le tabelle `MANI`. `js/telaio_due_guida.js`: chi guida, `TIPI_DUE` e le manopole.
- `js/due_modello.js`: la moto disegnata. `js/due_pilota.js`: chi la guida. `js/due_camera.js`: la camera.
- Se cambi pesi, misure, gomme o postura rifai le tabelle con `node tools/prova_due.mjs --tabelle`, altrimenti chi guida usa quelle vecchie.

**Il mondo**: `js/telaio_mondo.js` aggancia la mappa (suolo, muri, pali) e fa nascere le auto in sosta, che sono corpi veri. `Mondo.passo(dt, t => comandi)` muove tutti insieme.

`js/telaio_moto.js` è la moto di prima. La pagina non la usa più: serve solo a `tools/prova_due.mjs`, che ci
confronta quella nuova.

## Assi e comandi
Veicolo: x a sinistra, y in alto, z avanti. Comandi: `{ gas, freno: 0…1, sterzo: -1…1 (destra +), mano, peso: -1 indietro … 1 avanti, dietro }`.
Dentro il motore sterzo, piega e imbardata sono positivi a **sinistra**.

La pagina toglie solo la zona morta della levetta (0,10, si regola). La curva la fa già chi guida nella fisica: aggiungerne un'altra renderebbe il centro molle. I tasti
passano da una rampa morbida, 0,4 s da zero a tutto.

## I caratteri
Si scelgono nella scheda Guida del pannello: decidono tutti i valori, e i cursori ne cambiano alcuni sopra. «Senza aiuti» resta nei file e nelle prove, ma nella pagina non c'è più: bastano gli interruttori.

| | Auto | Moto |
|---|---|---|
| di serie | Realistica: gomme e pesi veri, aiuti di serie | Equilibrata: gomme vere, chi guida è bravo |
| più facile | Generosa: un terzo di presa in più, si raddrizza da sola | Generosa: un quinto di presa in più, regge gli errori |
| gli altri | Vivace | Reale |

## Gli aiuti
- I controlli elettronici si spengono uno per uno: vedi «Gli interruttori». `aiuti` è quanto intervengono quelli accesi.
- Auto: raddrizzare da sé quando scappa il dietro (`controsterzo`).
- La Generosa dell'auto fino a mezza levetta curva come la Realistica; la presa in più arriva in fondo, così coi tasti non è nervosa (`mani` 0,85; Vivace 1).
- Con gli aiuti accesi la centralina toglie gas alle auto potenti quando, a ruote girate, il davanti si alleggerirebbe e tirerebbe dritto.
- Urti: `REG_URTI.raddrizza` spinge giù l'auto che si alza su un fianco, `REG_URTI.inciampo` toglie forza ai cordoli presi di traverso. Di serie 0 e 1, cioè niente aiuto.
  Valgono per **tutti** i veicoli del mondo: chi cambia carattere deve riscriverli.
- Moto: ginocchia e piedi da piano (`equilibrio`), il corpo che la butta giù (`corpo`), il corpo su una ruota sola e in volo. I cursori sono in `DUE_R`,
  ognuno con la sua spiegazione; gli altri valori stanno solo in `REG_DUE`.
  - `anticipo` (da 0 a 1, di serie 0,5): se la levetta si muove di scatto chi guida capisce prima dove si vuole andare, e quando la si lascia raddrizza prima. A 0 conta
    solo dov'è la levetta.
  - `tiene` («Resistenza alle botte»): quanto forte deve essere la botta per buttare giù. 1 di serie, 1,5 nella Generosa.
  - Ferma contro un cordolo, chi guida spinge coi piedi e la moto sale. Impennata e stoppie si misurano dalla strada, non dall'orizzonte: in salita il gas non viene tolto.
  - La Generosa, rispetto all'Equilibrata: presa 1,2 invece di 1; aiuti 1 invece di 0,75; corpo 0,7 invece di 0,45; anticipo 1 invece di 0,5; piega massima 1,1 invece di 1. È anche più svelta a
    piegare (1,15) e a rialzarsi (1,3 contro 1,25), ha braccia più forti (1,25 contro 1,15) e si muove meno sotto di sé (0,3 invece di 0,5). `subito` è un po' più basso: 0,5 invece di 0,6.
  - Se l'Equilibrata risulta lenta a buttarsi giù, la prima manopola da alzare è «Agilità». Poi va rilanciata `prova_vera`: alzandola qualche misura può uscire.

### Gli interruttori
Sono valori di `REG_AUTO` e `REG_DUE`, 1 acceso e 0 spento. Accesi tutti, la guida è quella di prima bit per bit.

| | che cosa fa | a spegnerlo |
|---|---|---|
| auto `abs` | ruote che non si bloccano, freno dietro che cala se il dietro si alleggerisce | bloccate per il 95% della frenata; da 80 km/h ci vuole il 37–50% di strada in più, e non si sterza |
| auto `tc` | toglie gas e frena la ruota che slitta; in curva toglie la spinta che porterebbe larghi | slittano le ruote che tirano: dietro, davanti, o tutte |
| auto `esp` | frena una ruota sola e toglie gas quando l'auto gira troppo o troppo poco | il dietro che scappa lo riprende chi guida |
| auto `rib` | frena di fuori se un fianco sta per alzarsi | poco: sul piano nessuna differenza misurata, sui cordoli piccola |
| moto `abs` | ruote che non si bloccano, dietro che non si alza, in piega solo la presa che resta | davanti si blocca: in piega si cade |
| moto `tc` | il gas non fa partire il dietro, e in piega è limitato | la sportiva cade col gas a fondo in piega; gli scooter non cambiano |
| moto `imp` | dritti, il gas da solo non alza la ruota davanti | la sportiva si alza a tutto gas e dopo circa un secondo si ribalta; le altre no |

- **Di traverso col gas**: basta spegnere il TC, con le auto a trazione posteriore (Coupé e Sportiva). Col TC spento l'ESP diventa «sportivo»: lascia uscire la coda e interviene solo fra 25 e 40 gradi, e non toglie più gas
  se l'auto va larga. Non salva dal testacoda chi tiene lo sterzo: appena il dietro parte bisogna controsterzare. Spento anche l'ESP non cambia molto, se non che nessuno aiuta più. Dai 60 la Sportiva va
  larga, e la fa partire mezzo secondo di freno a mano.
- Quanta presa reggono sta in `TIENE` (`js/strada_voci.js`), e da lì vengono le scritte: la Coupé si tiene fino a 1,2 (Realistica e Vivace), la Sportiva solo con la Realistica (a 1,05 è già incerta, a 1,1 mai).
  `prova_telaio` lo ricontrolla in ogni carattere: **se cambia la presa, va rifatto**. In «Senza aiuti», dove manca anche il controsterzo da solo, lo stesso pilota le tiene solo il 15–24% del tempo.
- **Di traverso col freno a mano** ci vanno tutte, anche a controlli accesi: mentre è tirato l'ESP non interviene. Supercar e Fuoristrada a TC spento ci restano di più (Supercar da 50 km/h: 2,5 s invece di 1).
- Ad ABS spento l'ESP continua a non bloccare la ruota che frena lui.
- Le scelte stanno in `strada.v2`, in `spenti`, e valgono con ogni carattere.
- Nella pagina: le spie del cruscotto si toccano (vale quando il dito si alza: il telefono non manda il clic se un altro dito tiene gas o levetta), tasti 1–4 (non con Ctrl, Alt o Cmd, che sono del browser), e gli interruttori nel pannello Regola. Testi in `AIUTI` (`js/strada_voci.js`).

## Le svolte in città
Due cursori: `svolte` («Quanto stringe») e `finoA` («Fino a che velocità stringe»). Gli altri numeri sono in `SVOLTE`, uno in `js/telaio_auto.js` e uno in `js/telaio_due_guida.js`.

| | `svolte` | `finoA` | da 0 a |
|---|---|---|---|
| auto: Realistica, Vivace, Generosa | 1 | 40 | 3 |
| moto: Equilibrata | 1,6 | 60 | 3 |
| moto: Generosa | 1,6 | 65 | 3 |
| Reale, Senza aiuti | 0 | 40 | |

Nasce da due osservazioni dell'utente: a 30 all'ora, che sullo schermo sembrano pochi, in certe vie non si girava; poi, in moto, doveva stringere di più e fino a una velocità un po' più alta, «perché se no non è
divertente». Fino a `finoA` vale tutto, poi sfuma e a 1,75 volte tanto non c'è più (lo Scooter 50 un quinto prima). Dritti non cambia niente. A 0 la fisica è quella vera.
- **Auto**: a levetta girata le gomme tengono fino a un terzo di più per ogni punto di `svolte` (finzione), e a gas chiuso l'auto frena da sé un quarto. Col TC spento il di più sparisce quando si dà gas, se no di
  traverso non ci andrebbe. A 2 nessuna si ribalta in piano, nemmeno passando di colpo da tutta a una parte a tutta dall'altra a 80 km/h.
- **Moto, fino a 1**: niente presa finta sull'asfalto. Chi guida osa di più: piega fino a circa 45 gradi anche lo scooter, usa l'88% della presa invece dell'80%, e a gas chiuso frena da sé un terzo. Su erba e
  porfido, finché è sdraiata, le gomme perdono meno.
- **Moto, oltre 1**: una finzione dichiarata. Stringere ancora vorrebbe dire sdraiarla a 60 gradi e avere gomme da gara; invece una mano la tira verso l'interno tanto quanto è sdraiata (`campo` in
  `js/telaio_due.js`: la stessa accelerazione di lato su tutti i pezzi, come un peso, che né frena né spinge). A 2 la curva è il doppio di quella che darebbe la piega, e la piega resta 45 gradi. Le gomme tengono un
  quarto in più per ogni punto (`tiene`): senza, a tutto gas si cadeva.

| levetta a fondo, gas lasciato: metri per girare di 90 gradi | da 30 | da 40 | da 50 | da 60 |
|---|---|---|---|---|
| Moto naked, senza (0) | 9,9 | 17,1 | 24,8 | |
| a 1, fino a 40 | 7,0 | 11,3 | 16,9 | 25,7 |
| **di serie (1,6, fino a 60)** | 5,6 | 9,4 | 13,6 | 18,6 |
| a 2,5, fino a 60 | 4,7 | 7,8 | 11,2 | 14,9 |
| Scooter 50 di serie | 6,5 | 10,4 | 14,9 | |
| Berlina di serie (1, fino a 40) | 5,9 | 8,8 | | 23,8 |
| Berlina a 2, fino a 60 | 5,6 | 7,7 | | 16,3 |

- `prova_vera` misura le auto e le moto con `svolte` a 0. La spia ABS si accende solo se chi guida sta frenando, non per il freno che la macchina mette da sé.
- La moto gira di più a parità di levetta: nella prova `ritardo` il pollice migliore è più leggero di prima, e ogni moto si giudica col suo. L'Equilibrata ci riesce 94 volte su 120, la Generosa 91, quella del gioco 95.
- Il campo visivo si apre di quattro gradi già fra 15 e 50 km/h, per far sentire la velocità in città.

## Il freno dietro delle moto
Barra spaziatrice, A o X del controller (lo stesso tasto del freno a mano delle auto). Prima arrivava alla ruota ma non si sentiva: l'ABS non la lasciava bloccare, e col gas aperto vinceva il motore. Ora quel tasto
blocca la ruota anche con l'ABS acceso e tira la frizione. Il freno normale resta com'era.
- **La coda esce quanto si gira la levetta** (`coda`, cursore «Freno dietro: quanto scivola», da 0 a 2; 1 di serie): dritti resta dritta, a 40 km/h con la levetta a 0,6 esce di circa 27 gradi, in fondo di 35. A 0 frena e basta.
- È una finzione dichiarata (`scivola` e `CODA` in `js/telaio_due_guida.js`): chi guida controsterza da solo, tiene la coda a quell'angolo e regge la piega; intanto la strada segue il muso, e di più quando si lascia
  il freno. Senza, ripresa la presa, la moto sbalzava via chi guida o tornava dritta com'era.
- Da 50 km/h dritti rallenta di 0,3-0,5 g. Prova `coda` in `prova_due`: nessuna caduta, in ogni carattere, da 25 a 90 km/h.
- Mentre scivola il piede interno scende dalla pedana (non negli scooter), la gomma fuma, stride e lascia il segno.

## Dal video dell'utente
L'utente ha filmato un altro gioco di moto come esempio di movimenti che gli piacciono («super soddisfacente»). Del video si sono presi i tempi e l'idea, niente altro. Che cosa è cambiato:
- **Cambi di direzione**: lì da 40 gradi a 40 gradi ci mette meno di un secondo. L'Equilibrata ora si rialza e si butta dall'altra parte più in fretta (`torna` 1,25, `corpo` 0,45, `mani` 1,15): da tutta da una
  parte a 30 gradi dall'altra 0,83 s a 60 km/h (prima 0,90) e 0,98 s a 90 (prima 1,07).
- **Chi guida si accuccia col gas** (`chino` in `js/due_pilota.js`, cursore «Chi guida si accuccia col gas»): dai 30 km/h in su, sdraiato del tutto sui 95. Se si chiude il gas si rialza, se si frena si tira su subito e il
  sedere si stacca dalla sella.
- **Il piede dentro la curva** scende dalla pedana quando si gira stretti, sotto i 30 km/h e oltre 30 gradi (`tocca`). Gli scooter no.
- **La camera** nelle svolte piano gira dopo la moto, che si vede un po' di fianco (`resta`, cursore «Resta indietro in curva»; sopra i 95 km/h non conta), si avvicina di 65 cm in frenata e si allontana di
  60 col gas (`gas` e `freno` in `js/due_camera.js`).
- Sono cose da vedere: a parte i cambi di direzione, la strada che fa la moto è la stessa.

## Le due finzioni
Chieste dall'utente dopo aver guidato. Accese di serie; a 0 la fisica torna quella vera.

**Assorbimento della strada** (`assorbe`, in `REG_AUTO` e `REG_DUE`): 0,5 di serie, 0,85 nelle Generose, 0,25 nella moto Reale. Un marciapiede di 12 cm preso in moto fa davvero scalciare la ruota dietro. Per
mezzo secondo dopo uno spigolo fra 2,5 e 25 cm, o un dosso corto, un ammortizzatore che non esiste frena la salita, il beccheggio, il dondolio e, nelle moto, lo scarto di lato; intanto il fine corsa è più morbido
(`scuote` e `assorbi` in `js/telaio_urti.js`). Frena soltanto, non spinge mai.
- Con la manopola a 0, o senza niente che scuota (piano, salite, gobbe lunghe), i numeri sono identici fino all'ultima cifra.
- Le rampe dei salti non la accendono, di qualunque pendenza: `scuote` guarda un passo più avanti e vede che si continua a salire. Uno scalino ai piedi o all'atterraggio sì. Fino al 50% le cadute sono quelle della
  fisica vera, più o meno due su 360; al 60% 15 invece di 11.
- Il primo colpo resta quasi uguale: quel che sparisce è il dopo. Le buche cambiano poco: la moto beccheggia meno, ma il colpo in su è lo stesso, nelle auto un filo più forte. Le lastre sconnesse di un centimetro e mezzo non cambiano.
- In auto si sente meno che in moto, perché in auto il marciapiede scuoteva già meno.
- La vista dal casco e quella dal cofano filtrano i colpi secchi con la stessa manopola (`liscia` in `js/due_camera.js`).

| cinque moto, marciapiede di 12 cm, 15-50 km/h | vera | di serie | Generosa |
|---|---|---|---|
| la ruota dietro si alza: media, massimo | 13,6 e 27 cm | 5,0 e 12 cm | 3,6 e 7 cm |
| resta in aria | 262 ms | 120 ms | 82 ms |
| dondola di lato, la peggiore | 3,7° | 3,2° | 1,3° |
| velocità persa | 3,5 km/h | 3,2 km/h | 3,2 km/h |

| di serie, 20-50 km/h, vera → di serie | moto: ruota dietro in aria | moto: beccheggio | auto: beccheggio |
|---|---|---|---|
| rallentatore di 12 cm, rampe di mezzo metro | 322 → 130 ms | 111 → 73 °/s | 43 → 31 °/s |
| dosso tondo di 10 cm, lungo un metro | 254 → 132 ms | 116 → 87 °/s | 22 → 18 °/s |
| buca di 10 cm, lunga 60 | 137 → 118 ms | 54 → 42 °/s | 11 → 10 °/s |
| marciapiede di 12 cm | 296 → 143 ms | 149 → 110 °/s | 27 → 21 °/s |

**Peso delle auto urtate** (`REG_URTI.peso`): 0,5 per tutti i caratteri, cursore «Peso delle auto che urti». Le masse del catalogo erano già giuste, e anche la velocità presa nell'urto. Ma dopo la botta le auto
in sosta scivolavano lontano: il freno a mano tiene solo dietro. Da 0,5 in su sono bloccate tutte e quattro le ruote, come in un'automatica in P; e pesano di più, un quarto a 0,5 e la metà a 1. Inoltre si
ribaltano molto meno contro i cordoli.
- Vale solo per le auto in sosta, e da quando le si tocca: chi guida e le moto in sosta non cambiano.
- `REG_URTI.gomme` è la presa delle auto in sosta: la stessa di chi guida, se no con la Generosa chi spinge sarebbe più forte di chi è spinto. La riscrive `applica` in `js/strada.js`.
- Quando strisciano stridono, fumano e lasciano il segno (`striscianti` in `js/strada.js`). Il segno lo fa solo la più vicina.
- **Spinta piano cede** (`sosta.passo` in `js/telaio_mondo.js`): dopo circa mezzo secondo che la si spinge, a passo d'uomo le ruote lasciano andare e tengono un terzo. Così in una via stretta si libera la
  strada: col gas a fondo per 6 s una Citycar sposta una Berlina di 3,5 m, il Furgone di 4,5. Oltre 2-4 m/s invece si pianta di più, se no un'auto potente se la portava via: la Supercar da 40 km/h
  13 m invece di 42. In salita, o una fila di tre, le auto normali non ce la fanno; messa di traverso si sposta poco. Smesso di spingere, si ferma.

| la Berlina contro una uguale, a 50 km/h | vera | di serie |
|---|---|---|
| tamponata, chi urta frena | 8,0 m | 3,2 m |
| tamponata, gas a fondo per 4 s | 27,3 m | 7,4 m (Generosa 6,4) |
| di fianco, chi urta lascia | 6,0 m | 4,2 m |
| nell'angolo dietro: gira di | 125° | 86° |
| chi urta perde subito, tamponando | 28,0 km/h | 31,8 km/h |
| di fianco accanto a un marciapiede: ribaltate | 5 su 7 | nessuna |

## Da dove vengono i numeri
Le ricerche sono in `ricerca/fisica/`: gomme, assetto, massa, urti, chrono, moto_teoria, moto_giochi, e i due audit. I bersagli delle prove stanno in `tools/bersagli_veri.mjs`; ogni
numero ha fonte e tipo: misurato, letteratura, norma, calcolato, stima, utente. Le **stime** sono scelte nostre, non misure.

## Prove
| comando | che cosa guarda |
|---|---|
| `node tools/prova_vera.mjs [auto\|urti\|moto] [veicolo…]` | la fisica contro i numeri dei mezzi veri |
| `node tools/prova_urti.mjs [parte…]` | muri, pali, cordoli, auto in sosta, casi a caso. Tutto con `peso` a 0; il valore di serie lo guardano le parti `peso` e `assorbe` |
| `node tools/prova_due.mjs [sezione…]` | moto: equazioni, città, salti, cadute, giro (tutto: circa otto minuti) |
| `node tools/prova_telaio.mjs [veicolo…]` | auto: tabella delle prestazioni, ribaltamenti, sovrasterzo |
| `node tools/prova_giro.mjs [veicolo…] [--v]` | un pilota automatico fa i due giri sulla mappa vera |

`prova_due` ha anche una sezione per ogni difetto trovato guidando: `subito` (va dalla parte giusta appena si tocca la levetta), `tasti` (tastiera), `piega` (gas e freno in piega), `cursori`
(ogni manopola ai due estremi), `coda` (il freno dietro), `ritardo` (un pilota che arriva tardi), `gas` (chiuso e riaperto), `stoppie` (in città), `scatti` (levetta da un capo all'altro, forte), `striscio` (cordoli
presi di striscio in piega), `controlli` (gli interruttori), `marciapiede` (la ruota dietro che salta; anche dossi, buche e rampe ripide). Si possono lanciare una alla volta. In `prova_telaio` gli interruttori delle auto sono in `controlli(k)`.

`prova_vera` mette `peso` a 0, perché confronta con auto vere, e lascia `assorbe` di serie. Con `--peso 0.5` si vede che cosa esce per la finzione, con `--assorbe 0` si prova la fisica nuda.

Ultimo giro di prove, fatto sul computer:

| prova | esito |
|---|---|
| contro i mezzi veri (`prova_vera`) | 525 su 525; uguale con `assorbe` a 0 |
| la stessa, tutta con le Generose | 182 su 182 |
| urti veri con `--peso 0.5` | 106 su 108: escono, di proposito, le due velocità prese da dietro (24,4 invece di 25-31; 20,1 invece di 20,5-26) |
| urti, prove proprie, con le parti `peso` e `assorbe` | 2301 su 2301 |
| auto (`prova_telaio`) | tutto a posto |
| auto, prove proprie (`prova_telaio`) | tutte a posto, con gli interruttori |
| moto, prove proprie, tutte le sezioni tranne `vera` | tutte a posto, lanciate a sezioni (senza `costo`); 31 sono degli interruttori. Quella del costo esce se intanto il computer fa altro: da sola passa |
| giro di piazza, 12 mezzi, lungo e corto | tutti finiti senza cadere, al massimo 1,7 m fuori linea; la Berlina sul lungo sposta tre auto, come prima delle due finzioni |

Costo in Node, nei giri: 0,1–0,5 millesimi di secondo a fotogramma, con altri programmi accesi.

## Autostrada e agilità in velocità
Terzo posto dove guidare nella pagina, chiesto dall'utente per provare i sorpassi: l'A10 vera del gioco a ponente di Savona, due carreggiate a senso unico di circa 5 km.
- `tools/strada_a10.mjs` scrive `js/strada_a10.js` da `data/net.json` (mezzeria lisciata, un punto ogni 10 m con la quota). Da rilanciare se cambia la rete stradale.
- `js/strada_traffico.js`: le auto in marcia (`Traffico`) vanno su un binario, con la distanza del modello IDM di Treiber, sorpassano e rientrano. Per la fisica sono corpi fermi (`fermo`) con la velocità giusta: non costano niente, e quando qualcuno le tocca il motore le sveglia e diventano veicoli veri. Da lì chi le guida frena. Non costa più di 0,4 ms a fotogramma con 12 auto.
- Corsie: +2,725 m (destra) e −1,025 m (sorpasso) dalla mezzeria, le stesse di `js/traffic.js`.
- In fondo alla carreggiata si passa all'inizio dell'altra con la stessa velocità (`altraCarreggiata` in `js/strada.js`).
- Chi cade dalla moto sbatte contro le auto in marcia (`mobili`); per camion e autobus la sagoma è un cassone dritto (`alto`), perché quella di `schianto.js` è pensata per le auto.
- «Agilità in velocità» (`veloce`, costanti `VELOCE` in `js/telaio_due_guida.js`): a 1 non cambia niente, i numeri sono identici a prima. Comincia a 70 km/h ed è piena a 120. Sopra 1 accelera la piega e aggiunge curva con la stessa finzione di `SVOLTE`.

Misure con i valori dell'utente, moto da enduro a 130 km/h, levetta in fondo:

| `veloce` | una corsia di lato | da un lato all'altro | raggio |
|---|---|---|---|
| 1 | 1,47 s | 1,35 s | 155 m |
| 1,5 | 1,32 s | 1,10 s | 132 m |
| 2 | 1,23 s | 0,97 s | 115 m |
| 3 | 1,11 s | 0,86 s | 91 m |

Nel pacchetto (`tools/strada.mjs`) tutto ciò che serve solo in autostrada sta in `data/c.bin`, 19 MB, scaricato quando si sceglie «Autostrada». Frenando forte il cursore si calma da solo (`VELOCE.frena`): senza, sopra 2, cambiando lato di scatto in staccata si cadeva. Con «Agilità» a 2 succede ancora, come prima.

Prova: `node tools/prova_a10.mjs [strada|sorpassi|botte] [mezzo…]` (gradini sulle corsie, sorpassi col pilota automatico su tutte e due le carreggiate, tamponamenti).

## Moto salda e fuoristrada
L'utente: la moto è «quasi perfetta», ma molliccia e traballante all'uscita dalle curve, in velocità si viene sbalzati senza motivo, e deve reggere chi zigzaga e chi va fuoristrada.
Cause trovate: la levetta che zigzagando va anche un po' avanti o indietro era presa per uno stoppie o un'impennata; dopo una strisciata sul guard-rail la moto si staccava da terra piegata e in quell'attimo si coricava; su dossi ripetuti la ruota dietro la capovolgeva.
- Cursore «Quanto è salda» (`salda`, costanti `SALDA` in `js/telaio_due_guida.js`): 1 in Equilibrata e Generosa, 0 in Reale e Senza aiuti, dove i conti sono quelli di prima. Margine da 0 a 3.
- È una rete: sotto `SALDA.soglia` (0,03 rad di scarto dalla piega voluta) non fa niente, così la prontezza resta quella. Lavora in `tieni()`.
- Levetta tenuta indietro col gas, o avanti col freno: ci si ribalta sempre, negli stessi tempi, a qualunque valore.
- Chi guida sta composto solo in quel che si vede (`SALDA.busto`, in `figura()`; molle di `js/due_pilota.js`). Irrigidire il busto nella fisica fa serpeggiare la moto: provato e tolto.

| cadute, valori dell'utente | `salda` 0 | `salda` 1 |
|---|---|---|
| zigzag, gas e freno a caso con la levetta storta, 70–130 km/h | 28 su 360 | 0 su 480 |
| dopo un contatto col guard-rail, guidando a caso | 231 su 360 | 7 su 120 |
| guard-rail preso fra 4 e 18 gradi, 60–130 km/h | 34 su 288 | 0 su 288 |
| otto terreni finti (sterrato, buche, sassi, dossi, salti, gradoni, pendio, colline) | 24 su 480 | 0 su 480 |

Contro il guard-rail oltre i 25 gradi a 130 km/h si cade ancora: è un incidente.

**Il campo sterrato** (`js/strada_sterrato.js`), quarto posto dove guidare: giro di 720 m con onde, due salti, dossi, buche, collina e curve in sponda, e altri dossi in mezzo. È finto e sta al largo, dove la mappa è vuota: `strada.js` aggiunge il suo terreno a `world.surfaceAt`, `world.groundAt` e `MO.presa` solo lì. Nel gioco non c'è.

Prove: `node tools/prova_scemo.mjs`, `node tools/prova_guardrail.mjs`, `node tools/prova_sterrato.mjs [terreno|campo]` (le istruzioni sono in cima ai file).

## Gas e freno in curva
Tre cursori delle moto, a levetta ferma (costanti `APRE` e `CHIUDE` in `js/telaio_due_guida.js`). La prima versione aveva un cursore solo, e col freno stringeva: per l'utente era troppo irrealistico.
- `apre`, «Dando gas: quanto si apre»: la moto si rialza un po' e allarga.
- `chiude`, «Chiudendo il gas: quanto stringe»: il peso va davanti e la curva si chiude; ridando gas si riapre.
- `dritta`, «Frenando: stringe o va dritta»: sopra 0 la moto si rialza e va più dritta, a 0 decidono solo le gomme, sotto 0 è la finzione di prima, il freno che stringe.

Equilibrata e Generosa hanno 1, 1, 1. Con i valori dell'utente e 1, 1, 1, moto da enduro a 80 km/h, curva rispetto a quella ad andatura costante (100): gas a fondo 88, gas chiuso 113, freno leggero 90, freno forte 56-66. Prova: `node tools/prova_curva.mjs`.

## Il gas mollato in piega
La manovra trovata dall'utente il 2-1-2027: levetta tutta girata, un po' di gas per partire, dopo 2-3 secondi si molla il gas e la levetta resta lì. La moto si rialzava con uno strattone e la curva si chiudeva di colpo.
- **Perché.** Che la moto si rialzi è giusto, e l'ha spiegato l'utente: la ruota davanti molto girata fa da perno, frena e riporta su. Qui però partiva una rincorsa: il manubrio passava da 21 a 32 gradi, la gomma frenava di quasi mezzo g, e per rialzarsi la moto girava ancora di più il manubrio. Sopra c'era un aiuto che frenava da solo (`SVOLTE.frena`), moltiplicato dal cursore «Freni».
- **Adesso** (`RILASCIO` in `js/telaio_due_guida.js`, valore `rilascio` 1): l'aiuto non c'è più; a gas chiuso la moto perde velocità a ritmo costante (`calo` e `svolta`, fino a 0,19 g), con una spinta dalla ruota dietro, come un filo di gas; chi guida tiene più fermo il manubrio (`ferme`). Vale fino a 40 km/h e sfuma a 65; sulla terra (presa sotto 0,85) sfuma e sotto 0,68 non c'è, perché lì faceva cadere di più.
- Il calo si legge dalla velocità e non da `t.acc`, che arriva 40 ms dopo: girando a 150 gradi al secondo ci finisce dentro la spinta di lato.
- **Come prima.** In Guida c'è «Quando molli il gas in piega»: «Nuovo» o «Come prima» (`rilascio` 0), che è identica alla versione precedente fino all'ultima cifra. Vale con qualunque carattere e resta salvata (`MEM.molla`). L'ha chiesta l'utente «per ora»: toglierla solo quando lo dice lui.
- Prova: `node tools/prova_due.mjs molla`.

## Da piano: la rotazione senza scatto
Segnalato dall'utente il 2-1-2027: verso i 20 km/h, passando da dritti alla piega, la moto accelerava di colpo nel girare su sé stessa, e si finiva a fare zig zag. «Quanto stringe» lo tiene alto (1,90) per le curve da 30 a 60 km/h, e quelle dovevano restare così.
- **Perché.** La mano che stringe le svolte arrivava tutta già a 20 km/h: a 12 si girava a 50 gradi al secondo, a 20 a 126, a 25 a 147, a 40 a 100. E il muso restava indietro per 4 decimi, poi recuperava di colpo: a 20 km/h 159, poi 90, poi 130.
- **Adesso** (`PIANO` in `js/telaio_due_guida.js`): la mano cresce piano fra 13 e 32 km/h, e il muso segue la piega da subito (`segue`) senza passarla (`muso`). Mentre la moto si rialza lo si lascia più libero (`libero`), o cambiare lato diventa lento. Sfuma fra 32 e 50 km/h. Nei primi gradi di piega (`primi`) non c'è: lì serve il controsterzo, senza la moto ruota attorno a dove tocca, «come un paletto». Con `svolte` a 0 (Reale, Senza aiuti) non c'è mai.
- **Cursore** `piano`, «Sotto i 30 all'ora: quanto stringe», di serie 0,2. A 1 è identica a prima, fino all'ultima cifra.
- Prova: `node tools/prova_due.mjs scatto`.

## I caratteri «Personale»
In `TIPI_DUE`, in fondo per non spostare gli altri. «Personale» sono i valori mandati dall'utente il 2-1-2027, con gas e freno come li aveva (`apre` 0,2, `chiude` 0, `dritta` -0,2). «Personale, gas e freno nuovi» sono gli stessi con 1, 1, 1, per confrontarli con un tocco. A sceglierli tornano anche la camera, la zona morta e i controlli elettronici di quel giorno. Non vanno cambiati senza che lo chieda lui.

## Sullo sterrato
L'utente: sullo sterrato non si riesce a entrare in piega, nemmeno con la moto da enduro. Cause trovate, misurate con `tools/prova_piega_terra.mjs`: a ruote che saltellano (`salta`) chi guida toglieva il 60% della piega; a ogni ruota staccata la piega voluta ripartiva da quella che c'era; sotto 0,68 di presa l'aiuto nelle curve (`SVOLTE`) era spento.
- Cursore «Fuoristrada» (`terra`, costanti `FUORI` in `js/telaio_due_guida.js`): 1 in Equilibrata e Generosa, 0 in Reale e Senza aiuti (come prima), fino a 3.
- `tasselli`: quanta parte dell'aiuto resta su terra ed erba, 0,55 per la moto da enduro e 0,35 per le altre. Uno stacco sotto 0,45 s è un saltello: la piega resta quella, la tengono le gambe e il corpo. La curva persa in aria si recupera quando la ruota tocca (`rec`).

Moto da enduro, valori dell'utente, levetta in fondo a 55 km/h, prima e dopo: terra liscia raggio 33 e 18 m; terreno mosso piega 17° e 40°; buche 20° e 43°; dossi 6° e 29°. Su asfalto non cambia niente.

## Chi guida sui salti
`GAMBE` in `js/telaio_due_guida.js`, disegnato da `js/due_pilota.js`. Non tocca la strada della moto. Sull'asfalto vale zero. Conta quanto va su e giù il terreno sotto le ruote: sul mosso si alza sulle pedane, in volo stende le gambe (fino a 24 cm), quando atterra piega ginocchia e gomiti e il busto va giù; il beccheggio e il rollio svelti della moto li prendono le braccia.

La testa (`SGUARDO` in `js/due_pilota.js`) segue la curva e non la levetta: gira solo se la curva dura da 0,4 s, e del tutto dopo 1 s. Negli zigzag guarda avanti.

## La derapata col gas
L'utente: in piega, un colpetto di freno dietro, e poi la coda si tiene fuori col gas; vale anche per le auto col freno a mano. Prima il motore ripartiva dal minimo (1300 giri) e la ruota riprendeva subito.
- A freno dietro (o a mano) tirato e gas aperto la frizione è giù (`friz` in `js/telaio.js`): il motore sale di giri e aspetta. Mollato il freno, la ruota slitta. Nelle auto con la trazione davanti la frizione resta su: il dietro scivola perché tiene meno.
- Una gomma che slitta spinge contro la strisciata e tiene meno di lato (`sciv`): la coda resta fuori finché ci sono gas e levetta. Il gas decide quanto è di traverso. Chiudendo, la presa torna piano e non sbalza.
- L'andatura si mantiene: col gas a fondo cresce appena, a mezzo gas cala e la curva stringe; molto di traverso si frena di più.
- L'angolo lo decidono gas e levetta: poco gas o levetta al centro, e la coda rientra; controsterzo, e rientra subito.
- Quando finisce: gas chiuso, coda quasi dritta (`fine`) o moto quasi in piedi (`piega`). Da lì la gomma ha ripreso, e per rifarla ci vuole di nuovo il freno dietro o a mano. Prima lo stato restava acceso finché c'era gas, e la moto ripartiva dall'altro lato.
- Cursore «Derapata col gas» (`deriva`): quanto va di traverso. 1 nei caratteri di serie, 0 in Senza aiuti (e in Reale per le moto), fino a 2.
- Cursore «Derapata: quanto ti aiuta» (`guidaD`), 0,3: a 0 la tiene tutta chi guida, e con gas e levetta a fondo le auto a trazione dietro e la moto da enduro si girano; a 1 sta da sola all'angolo giusto, come nella prima versione.

Costanti: `DERIVA` (moto) e `DERIVA_AUTO` (`js/telaio_auto.js`). Prova: `node tools/prova_derapata.mjs [valori json] [mezzo,…]`.

## La pagina
`strada.html`, `js/strada.js`, `js/strada_voci.js` (testi e cursori delle auto), `js/strada_barre.js` (come si disegna un cursore), `js/strada_via.js` (giro e pilota automatico), `js/strada_giri.js`.
La fisica del gioco e la tabella di confronto sono state tolte: l'utente ha detto che la nuova le batte e che voleva ordine.

**Il pannello** ha quattro schede: Mezzo, Guida, Camera, Comandi. I cursori sono solo quelli che si sentono guidando, 23 per le moto (`DUE_R`) e 12 per le auto (`AUTO_R`), più il peso delle auto urtate; ognuno ha margini
larghi, la tacca del valore di partenza e il tasto per rimetterlo. Tutti gli altri valori di `REG_DUE` e `REG_AUTO` li decide il carattere.
- `agile` («Agilità») vale per quattro valori insieme: moltiplica `pronta`, `torna`, `mani` e `corpo`.
- Ai due estremi, uno alla volta, le moto non cadono e le auto non si ribaltano in piano. Fa eccezione la presa a 0,6: 1 caduta su 198, a tutto gas.
- «Quanto stringe» sopra 2: passando di scatto da un lato all'altro la sportiva andava oltre la piega giusta e scivolava. Lì il corpo di chi guida la ferma (`oltre` in `SVOLTE`); fino a 2 i numeri sono identici.
- In memoria (`localStorage`, `strada.v2`) restano il carattere e solo i cursori mossi. I valori salvati col pannello di prima si leggono una volta (`MEM.v4`): si tengono i cursori che ci sono ancora.
- «Comandi» dice se il controller è collegato e quale tasto si sta premendo.

**Chi cade** (`cade`, `passoCaduta`): usa i corpi di `js/schianto.js`, come il gioco. In più la pagina gli dà quattro cose: i muri di sostegno pieni (`sostegni`), un suolo che dentro un muro non
sta sopra la testa, niente velocità all'indietro (`indietro`) e niente rimbalzo quando ricade. Senza, chi prendeva un muro di fronte ci restava appeso. Servono anche montandola nel gioco.

**Le auto urtate** tornano al loro posto (`riparcheggia`): tutte con «Ricomincia», quelle vicine con «Rimetti in strada», quelle lontane appena nessuno le guarda. «Rimetti in strada» cerca un posto
con qualche metro libero davanti (`inStrada`, `libero`): in certe vie strette la linea di mezzo passa fra le auto parcheggiate.

**Il fondo**: `fondo` in `js/strada.js` legge `r.fondo` di ogni ruota (i numeri di `FONDI` in `js/telaio_mondo.js`). Su terra, erba e sabbia c'è polvere e niente segni neri; porfido e sterrato hanno
il loro rumore.

Da pubblicare: `ESBUILD=<cartella con esbuild> node tools/strada.mjs <cartella vuota> 300`. Fa un file solo per il codice e mette solo i riquadri attorno al giro.

## Per montarla nel gioco
1. Farla decidere all'utente, con il carattere e i valori scelti.
2. Misurarla su un telefono vero.
3. Il traffico: oggi nella pagina non c'è. Le auto che si muovono da sole devono diventare corpi di `Mondo`, o almeno ostacoli che si spostano.
4. Passanti, danni, suoni, polizia, missioni e salvataggi leggono ancora i campi di `car.js` e `duerote.js` (`slipF`, `steer`, `lean`, `vel`). `Mezzo` in `js/strada.js` ne riempie una parte.
5. Ordine a ogni fotogramma per le moto: fisica, `M.pone`, `M.aggiorna`, `M.lamps`, pilota, camera. Chi cade: `disarciona`, poi `inSella` in `js/strada.js`.
6. Cambio di carattere: `Object.assign(REG_URTI, tipo[1].urti)`, e `REG_URTI.gomme` uguale alla presa di chi guida. Vale per tutto il mondo, anche per le auto in sosta.
7. La presa. Nel gioco di adesso un'auto tiene 1,1–1,8 g e la frenata da 100 delle moto è di 23 m; qui 0,7–1,1 g e circa 40 m. Le missioni a tempo vanno ritarate.

## Che cosa non è provato
- **Un telefono vero.** I formati del telefono sono stati guardati solo in un browser sul computer, con grafica via software: niente fotogrammi al secondo, niente prova del pollice.
- I suoni: si è visto che partono, nessuno li ha ascoltati.
- Come si sente alla guida: nessuna prova automatica lo dice.
- Le due finzioni: i valori di serie (0,5) li ha scelti il conto, non chi guida. Il rumore delle gomme delle auto urtate nessuno l'ha ascoltato.
- Le auto sullo sterrato: provate poco. La pioggia, le vie fuori dai riquadri attorno alla piazza.
