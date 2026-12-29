# Ricalcare il suolo da un pannello

Un pannello è un pezzo di strada visto dall'alto, 36 x 30 m, 1536 x 1280 pixel, **42,67 pixel al metro** (una casella della griglia = 2 m = 85 pixel); nord in alto, x cresce verso est
(destra), z verso sud (basso). Si chiama come il suo angolo in alto a sinistra: `X_Z`. Due immagini:
- `p36/X_Z_0.jpg`: dove si può, senza auto e passanti (presi da un altro scatto); `p36/X_Z_1.jpg`: ogni punto dallo scatto più vicino, un po' più nitido ma con tutti gli ostacoli. Si guardano tutt'e due.
Linee rosse = piante dei palazzi nel gioco (possono sbagliare di qualche decimetro). Numeri blu = metri del mondo. Grigio chiaro = non visto.
**I muri dei palazzi appaiono sdraiati** oltre il loro piede: una fascia colorata lungo la casa con stipiti, serrande o insegne accanto è la facciata, non un marciapiede dipinto.
Le cose alte (auto, pali, persone, muri) appaiono sdraiate, allungate via dalla camera: **conta il piede**, dove toccano terra.
Fuori dall'arancione gli scatti di solito combaciano entro 5-20 cm, in qualche punto anche 50; ai bordi del visto (oltre 8 m dalla strada percorsa) 30-50. La linea vera è una sola, continua e liscia: si segue la media, mai lo scalino.
Dove si incrociano due passaggi la stessa cosa può comparire due volte, spostata: è una sola; vale la copia più nitida e più vicina al centro della strada percorsa, e si annota nei dubbi.

**Contorno arancione** = pezzo preso da scatti dalla posizione dubbia (anche 1-2 m fuori): di lì si prende che cosa c'è (materiali, tipo di sosta, larghezze), ma la posizione si aggancia ai pezzi fuori dall'arancione e ai muri; se non combacia, le linee si fanno continuare da quelle sicure.

## Che cosa si scrive
`suolo/g_X_Z.json`: `{"x0":X,"z0":Z,"w":36,"h":30,"o":[ ...oggetti... ]}`, coordinate in **pixel dell'immagine** (interi), un oggetto per riga.

| oggetto | esempio | quando |
|---|---|---|
| marciapiede rialzato | `["M",mat,cm,[[x,y],…]]` | tutto il rialzo dal ciglio della strada al muro dei palazzi (entrare di 40 px dentro il muro vero, non fermarsi alla linea rossa) |
| scivolo | `["R",mat,[[x,y],…]]` | dove il marciapiede scende a filo: attraversamenti, passi carrai. Va disegnato SOPRA il marciapiede, fino al ciglio |
| aiuola | `["A",fondo,cm,[…]]` | fondo: prato, terra, ghiaia (sassi grossi), ghiaino, cemento. Anche la buca quadrata di un albero |
| isola | `["I",mat,cm,[…]]` | spartitraffico, isole pavimentate |
| pavimentazione a filo | `["F",mat,[…]]` | strada o piazza lastricata senza cordolo, percorsi pedonali a filo dell'asfalto |
| non rilevato | `["N",[…]]` | zona non vista o illeggibile, che NON va indovinata (dietro muri, cortili, bordo del cerchio visto) |
| piede dei muri | `["E",[[x,y],…]]` | dove i muri dei palazzi toccano terra **nella vista** (non le linee rosse, che possono sbagliare anche di 2 m): una linea per facciata, da spigolo a spigolo. Servono i muri di tutt'e due i lati della via: `tools/rilievo/campo.py` ne ricava lo scarto comune del rilievo, `tools/piante.py` corregge il resto |
| riga | `["S",colore,cm,tratto,[[x,y],…]]` | colore b bianca, g gialla, u blu; cm larghezza vera (12 di solito, 30-50 le linee di stop); tratto 0 = continua, `[pieno,vuoto]` in metri = tratteggiata: una sola riga da capo a fondo. Doppia riga = due righe |
| strisce pedonali | `["Z",[a,b,c,d],7]` | il numero = quante strisce bianche si contano (sempre, quando si vedono). I quattro angoli del rettangolo che contiene tutte le strisce: a-b lungo la fila (di traverso alla strada), b-c lungo le singole strisce |
| triangolo | `["T",punta,centroBase,larghezzaBase]` | dente di precedenza, pieno: uno per dente, tutta la fila. Il simbolo grande a solo contorno: aggiungere `,"vuoto"` |
| rotonda | `["D","I",mat,cm,centro,raggio]` o `["D","A",fondo,cm,centro,raggio]` | disco **intero** in pixel, anche se esce dal riquadro: si scrive una volta sola, nel riquadro dove sta il centro. Anelli = dischi uno sull'altro (il più piccolo sta sopra). Negli altri riquadri lì non si disegna niente |
| zebratura | `["H",colore,cm,[contorno],[p,q]]` | cm larghezza delle bande, p-q una banda |
| scritta | `["W","STOP",centro,cima,largoM,altoM]` | STOP o BUS; cima = punto verso cui è l'alto delle lettere |
| simbolo | `["G","freccia",centro,cima]` | freccia, freccia_destra, freccia_sinistra, freccia_dritta_destra, freccia_dritta_sinistra, pedone, disabili; cima = la punta, o l'alto della figura |
| parcheggi | `["P","linea",[a,b,c,d]]` | fila di sosta: a-b lungo il marciapiede, c-d verso la strada. linea = parallele, pettine = a 90 gradi, spina = oblique (aggiungere `[p,q]`, asse di un'auto), moto. Quinto valore facoltativo: quanti posti |
| recinzioni | `["C","siepe",metri,[[x,y],…]]` | muretto, ringhiera, siepe, muretto+ringhiera, muretto+siepe; altezza stimata |
| oggetto | `["O","cestino",[x,y],[verso] o null,{…}]` | vedi elenco |

Oggetti: caditoia, tombino (tondo), chiusino (quadrato), lampione, palo, cestino, cestone (cilindro grande), panchina, panca (senza schienale), fioriera, vaso, paletto, archetto,
catena, pietra (dissuasore di pietra), pilomat, transenna, armadietto, parchimetro, rastrelliera, cassonetti, fermata (pensilina), palina, semaforo, parcheggio, divieto, divieto_sosta, precedenza, stop, senso_unico, strisce (cartello del passaggio pedonale), pannello (cartellone), tricolore, albero.
`verso`: un punto nella direzione in cui guarda (panchina: dove guarda chi siede; caditoia: lungo il lato lungo; cartelli: verso chi li legge).
Albero: `{"h":altezza m,"sp":"pero|platano|leccio|palma|pino|cipresso|olivo|oleandro|arbusto|magnolia|latifoglia"}`.

Materiali (mat): 0 lastre grigie, 1 piastrelle quadrate vecchie rossastre, 2 fasce di pietra grigia e porfido rosso (corso principale), 3 autobloccanti rossi, 4 piastrelle rosse rigate,
5 porfido a cubetti ad archi, 6 ardesia in diagonale, 7 ciottoli, 9 asfalto chiaro screpolato, 10 mattoncini ocra e rosa, 11 asfalto di marciapiede, 13 porfido a lastre, 16 autobloccanti grigi, 17 asfalto rosso, 19 quadrotti di cemento.
Se nessuno somiglia, il più vicino e in fondo al file `"nota":"…"` che cosa si vede davvero.
Altezza del cordolo: 12-14 cm di norma; 3-6 se si vede quasi a filo; a filo → F.

Quello che si vede ma non ha un tipo suo (scritta TAXI, bicicletta, numeri degli stalli, simbolo giallo, sbarra, cancello, griglia, dosso, scala, muro di sostegno, staccionata) si annota con
`["X","che cos'è",[punti in pixel],"colore o altezza"]`: per ora non si disegna, ma così non si perde.
Le righe degli stalli che si vedono si scrivono come S, oltre alla fila P.

## Regole
1. Quello che non è coperto da un oggetto è asfalto della strada: le parti di marciapiede dimenticate diventano strada. Il bordo del marciapiede è la cosa più importante di tutte.
2. Punti fitti nelle curve (uno ogni 20-30 px), radi nei dritti. I contorni che si toccano usano gli stessi punti.
3. Sul bordo del pannello i contorni arrivano esattamente a x=0, x=1536, y=0, y=1280. Se il pannello vicino è già fatto (`ricalco.py` dice dove le sue linee attraversano il bordo) si riparte da quei punti.
4. **Le auto non si disegnano**: si segna solo la fila di sosta con P, e sotto l'auto il marciapiede e le righe continuano. Un'auto in marcia o ferma al semaforo non è sosta.
5. **Niente cantieri**: ponteggi, teli, transenne di cantiere, new jersey, buche aperte non si disegnano; al loro posto si continua il marciapiede e la strada come nel tratto accanto.
6. Niente persone, ombre, sporcizia, cassette, tavolini mobili. Mai nomi di negozi o marche, nemmeno nelle note.
7. Quello che non si capisce non si inventa: N, oppure `"dubbi":["…"]` nel file, con il punto in pixel e che cosa potrebbe essere.

8. Le file di sosta e gli oggetti a cavallo di due pannelli si disegnano una volta sola, nel pannello dove sta il loro centro; le coordinate possono uscire dal pannello. Le superfici invece si tagliano al bordo.
9. Fasce bianche larghe di traverso alla corsia (rallentamento): zebratura H con le bande parallele alla strada o di traverso, come si vedono. Cemento grezzo: 19 se a quadrotti, 9 se liscio.
10. Se in mezzo alla strada due scatti non combaciano per più di mezzo metro **non si media**: si sceglie il più nitido, si ricalca quello e si scrive nei dubbi dove e di quanto.
11. Il piede dei muri (E) serve a correggere le piante dei palazzi: dove si vede, si segna sempre, con precisione, anche se la linea rossa è altrove. È lo spigolo fra marciapiede e muro, non il bordo di una tenda, di un gradino o di un'insegna.
13. Stessa strada, stesse regole: righe, larghezza e materiale del marciapiede di una via continuano uguali da un riquadro all'altro; se cambiano, è perché si vede.
14. Strisce e zebrature: sotto a un'auto o in un buco non visto si completano se si vedono i due capi.
12. Una strada ha due lati: se da una parte il marciapiede manca davvero (muro o aiuola a filo dell'asfalto) lo si dice in nota, così non sembra una dimenticanza.

## Controllo di un ricalco già fatto
I ricalchi della prima metà sono stati spostati in automatico insieme agli scatti corretti: le cose sono quelle giuste, ma dove si passa da uno scatto all'altro possono restare gradini, linee spezzate, forme un po' storte.
Si guarda `ov/X_Z.jpg` e si rimette ogni bordo, riga, striscia, dente e piede di muro sulla vista: linee di nuovo dritte e continue, rettangoli di nuovo rettangoli, bordi attaccati fra loro, N solo dove non si vede.
Si aggiunge quello che manca e ora si legge, si toglie quello che era doppio. Quello che è già giusto non si tocca.

## Lavoro
Per ogni pannello: `ricalco.py X_Z CARTELLA USCITA.jpg` dice prima di tutto da quali punti ripartire sui bordi dei pannelli già fatti; guardare la vista `_0` (la `_1` solo dove
la `_0` non si capisce); scrivere `CARTELLA/g_X_Z.json`; rilanciare `ricalco.py`, che controlla il formato e ridisegna il ricalco su bianco con la stessa griglia: guardarlo una volta
accanto alla vista e correggere finché ogni bordo passa dagli stessi punti della griglia, entro 4-6 px (10-14 cm).
Il controllore lavora invece su `ov/X_Z.jpg`, il ricalco disegnato **sopra** la vista: giallo M, azzurro R, verde A, viola I e D, arancio F, grigio N, nero E, rosso righe e strisce, ciano H, blu P, verde scuro C,
magenta gli oggetti; il numero accanto è la posizione nell'elenco `o` (da 0).
