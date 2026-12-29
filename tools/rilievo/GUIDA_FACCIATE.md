# Leggere una facciata dalla vista raddrizzata

Una vista `s/ID_LATO.jpg` mostra la stessa facciata da uno o due scatti vicini, raddrizzata in metri, e sotto una o due viste d'insieme da più lontano.
Numeri in basso = metri lungo il lato (s); a sinistra = metri dal marciapiede. Linee rosse punteggiate = inizio, fine, terra e altezza del palazzo **nel gioco**:
possono sbagliare, contano gli spigoli veri. Quello che sporge (balconi, tende) appare spostato via dalla camera e più grande: si misura dove tocca il muro.
Nell'insieme si contano i piani e si vede quello che in primo piano è tagliato o coperto.

Si scrive `CARTELLA/f_ID_LATO.json`, **una scheda**; il formato, le lettere, le tinte e i tipi stanno in testa a `tools/muri.py`. In breve:

1. **A e B**: i metri letti dove comincia e finisce davvero il muro. Se lo spigolo è fuori vista, omettere e dirlo in nota.
2. **piani** (terreno compreso) e **terra** (altezza del piano terra): contarli nella vista d'insieme. Portico, ammezzato, attico arretrato: in nota.
   **gronda**: metri dal marciapiede fin dove finisce il muro (sotto la gronda, o cima del parapetto). Se nella vista esce dal foglio, si ricava dal passo dei piani e dall'insieme; senza, il palazzo tiene l'altezza sbagliata del gioco.
   Le due viste dello stesso lato possono essere spostate fra loro anche di 3 m: i metri si leggono **su una sola**, quella in cui si vedono i due spigoli (o quella che combacia con le linee rosse), e A e B su quella stessa.
3. **col**: una voce per ogni colonna verticale di aperture, da sinistra a destra: [centro, larghezza dell'apertura, lettere dal primo piano in su]. Le colonne vere non sono regolari: si leggono, non si ripetono.
   Una porta che dà sul balcone è F o P, non f. Le tinte diverse si danno per colonna. Un piano che in quella colonna non ha niente è un punto.
4. **balc**: ogni balcone, o fila uguale di piani consecutivi; s0 e s1 al muro; sporgenza stimata (0,9-1,4). Balconi a piani alterni = voci separate.
5. **giu**: il piano terra senza buchi importanti: ogni vetrina, serranda, portone, garage con inizio, fine, altezza. Fra una e l'altra è muro.
6. **extra**: tende, condizionatori, pluviali, parabole, lesene, fasce: solo se si vedono; si mettono quelli che danno carattere, non ogni cavo.
7. **muro/base**: tinta del muro **asciutto e in piena luce**, con #rrggbb se la tavolozza non basta, e materiale vero. **sporco** 0 appena fatto, 1 normale, 2 colature evidenti, 3 trascurato.
8. **negozi**: `"negozi":[[s0,s1,"genere","tinta insegna","tinta scritta"]]`, genere generico (formaggi, bar, farmacia, abbigliamento…). **Mai un nome vero o un marchio, nemmeno in nota.**

Regole: niente ponteggi, teli o cantieri (dietro un telo si completa come il resto del palazzo e si dice in nota); auto, persone e alberi davanti si ignorano: quello che coprono si legge dall'altro scatto,
o si completa per simmetria abbassando **certo**. Non si inventa in silenzio: **certo** da 0 a 1 e in nota che cosa è supposto. Un lato illeggibile: `{"id":…,"q":[…],"certo":0,"nota":"perché"}`.
Misure entro 15 cm, conteggi esatti: una colonna o un piano in meno si nota subito, 10 cm no.

## Come si lavora
Si apre la vista, si scrive la scheda tutta in una volta, poi `python3 tools/rilievo/scheda.py ID_LATO … CARTELLA`: dice che cosa non torna e disegna `CARTELLA/ID_LATO.png` con gli stessi metri della vista.
Si confronta una volta: numero di piani e di colonne, balconi, piano terra, tinte. Si corregge e basta: niente terzo giro.
I lati dello stesso palazzo hanno gli stessi piani, la stessa gronda, le stesse tinte di muro, cornici e serramenti, se la foto non mostra il contrario. I colori si leggono sulla vista meglio esposta, non su quella abbagliata dal sole.
Lati corti (meno di 3 m) e rientranze: bastano muro, piani, gronda e le aperture che si vedono.