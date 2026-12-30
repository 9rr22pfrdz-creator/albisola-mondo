# Leggere una facciata dalla vista raddrizzata

Una vista `s/ID_LATO.jpg` mostra la stessa facciata da uno o due scatti vicini, raddrizzata in metri, e sotto una o due viste d'insieme da più lontano.
Numeri in basso = metri lungo il lato (s), di solito crescenti verso destra, in qualche palazzo verso sinistra: vale sempre il numero scritto; a sinistra = metri dal marciapiede. Linee rosse punteggiate = inizio, fine, terra e altezza del palazzo **nel gioco**:
possono sbagliare, contano gli spigoli veri. Quello che sporge (balconi, tende) appare spostato via dalla camera e più grande: si misura dove tocca il muro.
Nell'insieme si contano i piani e si vede quello che in primo piano è tagliato o coperto.

Si scrive `CARTELLA/f_ID_LATO.json`, **una scheda**; il formato, le lettere, le tinte e i tipi stanno in testa a `tools/muri.py`. In breve:

1. **A e B**: i metri letti dove comincia e finisce davvero il muro. Se lo spigolo è fuori vista, omettere e dirlo in nota.
   Se la vista è chiaramente dilatata o i due spigoli non si vedono, `gronda` e `terra` si **omettono**: con `scheda.py --casa` vengono dall'altezza della carta (piani da 3,15 m). Si scrivono solo quando si leggono bene.
2. **piani** (terreno compreso) e **terra** (altezza del piano terra): contarli nella vista d'insieme. Portico, ammezzato, attico arretrato: in nota.
   **gronda**: metri dal marciapiede fin dove finisce il muro (sotto la gronda, o cima del parapetto). Se nella vista esce dal foglio, si ricava dal passo dei piani e dall'insieme; senza, il palazzo tiene l'altezza sbagliata del gioco.
   Le due viste dello stesso lato possono essere spostate fra loro anche di 3 m: i metri si leggono **su una sola**, quella in cui si vedono i due spigoli (o quella che combacia con le linee rosse), e A e B su quella stessa.
3. **col**: una voce per ogni colonna verticale di aperture, da sinistra a destra: [centro, larghezza dell'apertura, lettere dal primo piano in su]. Le colonne vere non sono regolari: si leggono, non si ripetono.
   Una porta che dà sul balcone è F o P, non f. Le tinte diverse si danno per colonna. Un piano che in quella colonna non ha niente è un punto.
   **Avvolgibile o persiana?** Avvolgibile (f F): un telo a stecche che scende **dentro** il vano, con cassonetto; accanto al vano c'è solo muro. Persiana (p P): due ante che si aprono **fuori**, appoggiate al muro ai lati, o chiuse con la riga in mezzo.
   Nei palazzi dal 1955 in poi sono quasi sempre avvolgibili, anche verdi. Se in una sola apertura si vede il telo a mezza altezza, tutto il palazzo ha avvolgibili.
   Finestrelle della scala a mezzo piano: non lettera b, ma extra **luce**. Balcone chiuso a vetri a filo ringhiera: extra **veranda**. Muro pieno che chiude di fianco i balconi: extra **spalla**.
4. **balc**: ogni balcone, o fila uguale di piani consecutivi; s0 e s1 al muro; sporgenza stimata (0,9-1,4). Balconi a piani alterni = voci separate.
5. **giu**: il piano terra senza buchi importanti: ogni vetrina, serranda, portone, garage con inizio, fine, altezza. Fra una e l'altra è muro.
6. **extra**: tende, condizionatori, pluviali, parabole, lesene, fasce: solo se si vedono; si mettono quelli che danno carattere, non ogni cavo.
7. **muro/base**: tinta del muro **asciutto e in piena luce**, con #rrggbb se la tavolozza non basta, e materiale vero. **sporco** 0 appena fatto, 1 normale, 2 colature evidenti, 3 trascurato.
8. **negozi**: `"negozi":[[s0,s1,"genere","tinta insegna","tinta scritta"]]`, genere generico (formaggi, bar, farmacia, abbigliamento…). **Mai un nome vero o un marchio, nemmeno in nota.** s0 e s1 sono quelli **dell'insegna**: nel gioco viene larga così, in quel punto, con quelle tinte; il nome lo inventa `tools/muri.py` (elenco GENERI). Le vetrine sotto diventano di quel mestiere.

Regole: niente ponteggi, teli o cantieri (dietro un telo si completa come il resto del palazzo e si dice in nota); auto, persone e alberi davanti si ignorano: quello che coprono si legge dall'altro scatto,
o si completa per simmetria abbassando **certo**. Non si inventa in silenzio: **certo** da 0 a 1 e in nota che cosa è supposto. Un lato illeggibile: `{"id":…,"q":[…],"certo":0,"nota":"perché"}`.
Misure entro 15 cm, conteggi esatti: una colonna o un piano in meno si nota subito, 10 cm no.

## Come si lavora
Si apre la vista, si scrive la scheda tutta in una volta, poi `python3 tools/rilievo/scheda.py ID_LATO … CARTELLA`: dice che cosa non torna e disegna `CARTELLA/ID_LATO.png` con gli stessi metri della vista.
Si confronta una volta: numero di piani e di colonne, balconi, piano terra, tinte. Si corregge e basta: niente terzo giro.
**Prova dei piani**: (gronda − terra) / (piani − 1) è quasi sempre 2,9-3,2. Se viene fuori di lì, la vista è dilatata: si corregge la gronda (e con lei terra) in proporzione, non il numero dei piani.
Il marciapiede vero nella vista può stare a +0,5 o −0,5 m: le altezze si contano dal piede del muro, non dallo zero.
I lati dello stesso palazzo hanno gli stessi piani, la stessa gronda, le stesse tinte di muro, cornici e serramenti, se la foto non mostra il contrario. I colori si leggono sulla vista meglio esposta, non su quella abbagliata dal sole.
Lati corti (meno di 3 m) e rientranze: bastano muro, piani, gronda e le aperture che si vedono.

## Volumi e tinte diverse sullo stesso lato
Sono le cose che piu' fanno riconoscere un palazzo: vanno scritte sempre, quando si vedono.
- **Piani alti in fuori sul terreno**: `"sbalzo": [1.0, 1]` nella scheda (metri, piano da cui comincia; 2 se sotto c'e' l'ammezzato). Tutti i lati dello stesso palazzo che sporgono devono avere lo stesso valore. Di solito 0,8-1,2 m.
- **Loggia** (balcone incassato, il muro di fondo sta piu' indietro): `["pannello", da_quota, a_quota, s0, s1, "tinta del fondo", materiale, rientro]` largo come la loggia, dal pavimento del primo piano con la loggia alla cima dell'ultimo (fino a 0,4 m sotto la gronda, se ci arriva). Rientro 1,0-1,3 m. Il balcone davanti resta in `balc`, largo uguale, con sporgenza 0,1-0,2 se la ringhiera e' a filo della facciata, o quanto sporge davvero oltre il filo.
- **Muro di altra tinta o materiale** a filo (fasce sopra le finestre, riquadri, strisce della scala, meta' palazzo di un altro colore): lo stesso `pannello`, senza rientro. Uno per riquadro: se si ripete a ogni piano, uno per piano. Vince l'ultimo scritto, quindi prima i grandi e poi i piccoli.
- Le quote sono in metri dal marciapiede **di quel lato**, come per `fascia` e `luce`: dal primo piano in su il gioco le riporta da solo al primo piano del palazzo, quindi sulle vie in salita non si compensa niente a mano. s0 e s1 sono i metri della vista, come per le colonne.
- `spalla` serve per i setti che sporgono dal muro; se il balcone e' incassato usare la loggia, non le spalle.
- Con questi elementi le lesene larghe usate per fingere un'altra tinta vanno tolte.
- **Loggia sullo spigolo**: farla arrivare allo spigolo (s0 = A oppure s1 = B). Se resta entro mezzo metro si apre da sola anche di fianco e il balcone gira l'angolo; niente setto finto di 20 cm.
- **Corpo che sporge solo su una parte del lato** (bovindo, avancorpo, cassone della scala): `pannello` col rientro **negativo**, per esempio -1.0. Finestre e balconi che ci cadono sopra si spostano con lui.
- **Condizionatori, parabole, divisori dentro una loggia**: si scrivono normalmente, finiscono da soli sul muro di fondo.
- `"sbalzo": 0` = questo lato resta a filo; `"sbalzo_altri": 0` = i lati senza scheda restano a filo anche se quasi tutti gli altri sporgono.
- Materiale 9 = **mosaico** (tessere verticali di due tinte).
- Una **fascia** bassa usata da zoccolo si interrompe da sola davanti a porte e serrande.

## Il tetto
`"tetto": ["tipo", sporgenza, "tinta della gronda", "tinta della ringhiera", "tinta del manto", altezza della gronda]`, su **un solo lato** per palazzo. L'ortofoto dice il tipo, la facciata dice la gronda.
- **Tinta del manto**: `cotto`, `bruno`, `ardesia` o #hex; `null` lascia quella dell'ortofoto, che spesso sbaglia fra rosso e grigio: se si vede, si scrive.
- **Altezza della gronda**: solo se è una fascia alta (0,5-0,8 m); le voci saltate sono `null`.
- `piano`: con sporgenza 0 finisce con un parapetto (e allora `gronda` è la **cima del parapetto**); con 0,6-1,4 finisce con una soletta sottile in fuori (la gronda bianca dei condomini).
- `basse`: tegole con poca pendenza dietro la gronda, che dalla strada quasi non si vedono (quasi tutti i condomini col tetto rosso). `falde`: tetto a padiglione che si vede bene (ville, case vecchie).
- `capanna`: si scrive sul lato che mostra il triangolo del timpano.
- La ringhiera solo se in cima c'e' davvero un terrazzo con la ringhiera; se c'e' solo la gronda, tre voci.

## Balconi, scale, corpi sospesi
- Ringhiera **misto**: la tinta della soletta colora il parapetto basso, quella della ringhiera i ferri. Ringhiera **vetro**: con una tinta chiara o celeste la lastra è opalina, senza tinta è vetro scuro trasparente.
- Ringhiere diverse nella stessa colonna: due voci `balc` coi loro piani; da lontano se ne vedono al massimo due tipi per colonna.
- Montanti sottili a tutta altezza sul filo dei balconi: `["pali", dal piano, al piano, s0, s1, sporgenza, passo, "tinta"]`.
- Finestre della scala: `["luce", quota, centro, larghezza, altezza, "tinta del telaio", "vetrocemento"]`; le ultime due sono facoltative (telaio bianco e vetro).
- **Corpo sospeso sopra un portico** (id che finisce in `_k0`, `_k1`): gronda, terra e pannelli si misurano **dalla base del corpo**, non dal marciapiede; `piani` conta un terreno finto alto `terra` (spesso 0-0,5 m).

## Sopra il tetto
Attico arretrato, torretta della scala, piano in più su metà casa, pergolato, veranda: `"sopra": [[s0, s1, da, a, quota, "piano|falde|capanna|pergola|vetro", "tinta", "tinta gronda", [[centro, larghezza, davanzale, altezza, "tinta"]]]]` nel lato da cui si vede (formato in `tools/muri.py`).
In quel caso `gronda` è quella del corpo **sotto**, e il corpo sopra parte da lì. Se le altezze del palazzo sono due (metà a 7,5 e metà a 10,5) si fa così: gronda 7,5 e un corpo sopra fino a 10,5.
