# Perche' la nostra moto sembra un paletto: misure e correzioni

Cartella `/tmp/claude-0/s/462332028815/scratchpad/rif/audit_moto/`. Nessun file del repo modificato.
Tipi: **MIS-CODICE** = misurato da me facendo girare il codice o leggendo i modelli 3D; **RIF** = calcolato col modello a 13 gradi di `../moto_teoria` (dati Sharp 2004 + stime); **LETT** = scheda o articolo; **STIMA** = scelta mia.
Prove su piano, 480 passi/s, valori di serie (`contro 0,65 aiuti 0,7 presa 1,1`), moto `falco` se non detto. Sinistra positiva.

## 0. In breve
1. **Il rollio lo fa tutto la spinta invisibile.** `aMz` arriva a 672 Nm (1088 a 30 km/h; il corpo di chi guida, sporto di 20 cm, ne darebbe circa 150). Nell'entrata in piega `aMz` fa +420 J e le gomme -413 J: le forze vere **frenano** il rollio invece di crearlo.
2. **Ruota attorno al punto sbagliato.** Una moto vera gira attorno a un punto a 0,74 m da terra, sopra il baricentro, e le ruote le scappano di sotto di 22-27 cm. La nostra parte da 0,55 e in 0,3 s scende sotto l'asfalto: ruote fuori 8 cm.
3. **Curva prima di piegarsi.** Nello slalom la forza laterale e' in anticipo sulla piega di 23-57 gradi di fase. In una moto vera: 0-2. A 3 gradi di piega sta gia' a 0,2-0,4 g: e' un'auto che si inclina.
4. **Corsa gia' decisa, sempre uguale.** Errore sulla corsa entro 0,5 gradi nello slalom e 1,7-2,3 nel rovesciamento, sorpasso 0,0-0,2, sinistra e destra identiche a 3 decimali, in rettilineo 0,000 gradi/s.
5. **Anche a vedersi e' un pezzo unico.** Girano solo le due ruote. Forcella, parafango, faro, manubrio, mani e forcellone sono fusi. Da 90 km/h in su il busto sta a 3 gradi dalla moto.
6. **I modelli SONO troppo alti e le gomme troppo grosse**, al contrario di quanto pensava l'utente: selle +10/+14,5 cm sulle moto, gomme davanti larghe 17 cm invece di 12, a cilindro, e in piega sprofondano di 3-4 cm nell'asfalto.
7. **Rimedio rapido provato** (4 numeri e una riga): da 50 km/h in su la spinta della falco cala da 672 a 160 Nm (con la levetta a fondo a 80-120 fino a 265; saetta fino a 474), fase 1-2 gradi, ruote fuori 16-19 cm a 0,3 s, 0 cadute su 5 moto nelle manovre di prova sul piano. Sotto i 30 km/h la spinta resta grande. Il rimedio pieno e' lo sterzo in coppia di `../moto_teoria`.

## 1. Fisica: misure

### 1.1 Levetta a gradino, falco (MIS-CODICE, `gradino.mjs`)
| km/h | levetta | piega gr | sorpasso | 10% / 90% s | rollio max gr/s | sopra il 90% del max per s | acc. rollio rad/s2 | spinta invisibile max Nm | gomme max Nm | lavoro invisibile / gomme J | ay a 3 gr | controsterzo max gr | ruote fuori cm |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 30 | 0,3 | 8,0 | 0 | 0,10 / 0,35 | 33 | 0,09 | 5,3 / -2,9 | 367 | 290 | 20 / -19 | 0,20 | -1,04 | -1,8 |
| 30 | 0,6 | 20,2 | 0 | 0,11 / 0,35 | 84 | 0,09 | 13,3 / -7,0 | 911 | 720 | 132 / -128 | 0,47 | -2,53 | -4,6 |
| 30 | 1 | 44,1 | 0,2 | 0,12 / 0,45 | 135 | 0,11 | 18,7 / -11,7 | 1088 | 1004 | 533 / -517 | 0,63 | -2,66 | -4,0 |
| 50 | 0,3 | 10,1 | 0 | 0,11 / 0,44 | 35 | 0,10 | 5,3 / -2,5 | 272 | 182 | 16 / -16 | 0,14 | -0,68 | -3,1 |
| 50 | 0,6 | 25,2 | 0 | 0,12 / 0,44 | 86 | 0,10 | 12,3 / -6,0 | 669 | 445 | 106 / -104 | 0,32 | -1,54 | -7,4 |
| 50 | 1 | 51,8 | 0 | 0,15 / 0,65 | 95 | 0,26 | 11,4 / -7,0 | 672 | 647 | 426 / -418 | 0,39 | -0,78 | -4,8 |
| 80 | 0,3 | 9,4 | 0 | 0,11 / 0,45 | 32 | 0,10 | 4,8 / -2,1 | 222 | 145 | 14 / -14 | 0,13 | -0,31 | -3,4 |
| 80 | 0,6 | 23,6 | 0 | 0,12 / 0,45 | 79 | 0,10 | 11,9 / -5,2 | 551 | 364 | 95 / -93 | 0,28 | -0,73 | -8,5 |
| 80 | 1 | 51,1 | 0,1 | 0,15 / 0,67 | 91 | 0,21 | 11,5 / -6,1 | 672 | 660 | 420 / -413 | 0,41 | -0,28 | -7,0 |
| 120 | 0,3 | 9,4 | 0 | 0,12 / 0,50 | 29 | 0,11 | 4,2 / -1,7 | 189 | 133 | 15 / -15 | 0,13 | -0,14 | -3,1 |
| 120 | 0,6 | 23,5 | 0 | 0,13 / 0,51 | 67 | 0,14 | 10,5 / -3,9 | 464 | 329 | 98 / -97 | 0,25 | -0,33 | -7,3 |
| 120 | 1 | 51,0 | 0,1 | 0,16 / 0,77 | 80 | 0,20 | 11,4 / -4,7 | 672 | 682 | 431 / -425 | 0,42 | -0,77 | -6,1 |

- «Gomme» e' il momento attorno all'asse lungo di tutto il resto (gomme, giroscopi, aria). Lavoro fino al 90% della piega.
- La saetta arriva a 694 Nm (1111 a 30 km/h), stambecco 650, gabbiano 626, zanzara 411. Stesso disegno su tutte.
- **672 Nm e' il tetto** `Mm = m g h (0,12 + 0,3 contro + 0,15 aiuti) = 0,42 m g h`. Con la levetta a fondo il tetto viene toccato.
- **Anche con `contro 0` la spinta resta**: 316 Nm a 50 km/h, 243 a 80, 191 a 120. La riga `aMz = Ie*pp - N*e + Fy*H` chiude sempre il conto fra forza voluta e forza vera. La scritta nel file «A 0 fa come quella vera» non e' esatta.

### 1.2 Attorno a che cosa ruota, vista di fronte (`asse.mjs`, `asse_rif.mjs`)
```
y*  = z_bar - spostamento_laterale_baricentro / tan(piega)     punto fermo dall'inizio della manovra
y*i = z_bar - v_laterale / vel_rollio                          punto fermo in quell'istante
```
80 km/h, verso 24 gradi. Oggi = levetta 0,6. Rapido = paragrafo 4.1 completo, inerzia compresa (`asse_rapido.mjs`). Riferimento = modello a 13 gradi con la sola coppia al manubrio, stile svelto.

| t s | OGGI piega / y*i / ay g / ruote cm | RAPIDO piega / y*i / ay / ruote | RIFERIMENTO piega / y*i / ay / ruote |
|---|---|---|---|
| 0,10 | 1,6 / 0,50 / +0,22 / -1,9 | 1,6 / 0,67 / -0,08 / -2,2 | 1,0 / 0,73 / -0,21 / -1,3 |
| 0,15 | 4,6 / 0,42 / +0,31 / -4,3 | 4,5 / 0,65 / +0,02 / -5,5 | 3,7 / 0,74 / -0,15 / -4,8 |
| 0,20 | 8,4 / 0,33 / +0,32 / -6,7 | 8,2 / 0,62 / +0,12 / -9,6 | 7,8 / 0,74 / -0,05 / -10,1 |
| 0,25 | 12,2 / 0,17 / +0,34 / -8,3 | 12,0 / 0,55 / +0,21 / -13,4 | 12,6 / 0,72 / +0,11 / -16,3 |
| 0,30 | 15,5 / **-0,10** / +0,36 / -8,4 | 15,3 / 0,41 / +0,30 / -16,1 | 17,1 / **0,67** / +0,28 / -21,9 |

Conto di controllo indipendente (stessa piega nel tempo, sole gomme, `F=(N e - I p')/H`): 0,72 m all'inizio con la nostra inerzia. Teoria: `z = h + I/(m h)`.

**Inerzia di rollio troppo piccola.** Oggi `I[2] = 0,075 m`. Dalla GSX-R1000 con chi guida in sella (Sharp, Evangelou, Limebeer 2004, somma dei pezzi, CALCOLATO): massa 250,65 kg, baricentro 0,545 m, Ixx 30,4 kg m2 = **0,121 m**. La nostra e' il 38% sotto.

### 1.3 Quanto e' rigida
`pp = ar + 130*errore + 20*errore'` e' una molla di 11,4 rad/s (1,8 Hz), smorzamento 0,88, piu' l'accelerazione gia' data in anticipo.
| prova | oggi | rapido con k 60, c 12,5 |
|---|---|---|
| colpo di rollio 34 gr/s: massimo / tempo al massimo / rientro al 10% | 1,2 gr / 0,10 s / 0,37 s, uguale a 50, 80 e 120 | 1,8 gr / 0,135 s / 0,53 s |
| errore sulla corsa nello slalom a 50 | 0,37 gr | 0,58 gr |
| gradino 5 cm in piega a 50: disturbo | -1,5 gr, rollio rms 4,9 gr/s | -3,0 gr, rms 9,7 |
| gas a fondo in piega a 80: disturbo sulla corsa | -0,6 gr | -2,35 gr (l'avantreno si allarga e si sente) |

Il colpo finisce identico a 50, 80 e 120 km/h: una moto vera cambia carattere con la velocita' (giroscopi).

### 1.4 Manovre
| manovra (falco) | misura oggi | vera o riferimento |
|---|---|---|
| Da una parte all'altra 0,7, 50 km/h | -95 gr/s, zero a 0,46 s, 90% del max per 0,32 s; baricentro su di 11 cm; carico totale 0,71-1,34 g | RIF svelto a 72 km/h: 125 gr/s, 0,60-1,43 g |
| Slalom 14 m, fase di ay sulla piega a 50 / 80 / 120 | **+23 / +39 / +57 gr** | 0-2 (pendolo inverso: `ay = g phi (1 + w2 I/(m g h))`, in fase). Col rapido: +2 / +1 / +2 |
| Slalom, fase dello sterzo | +3 / -1 / -19 | rapido: -9 / -14 / -18 |
| Rilascio a 50 da 31,5 gr | 2,5 gr dopo 0,5 s, sorpasso 0,00 | RIF: 0,5-2 gr di sorpasso |
| Freno 0,6 in piega (-0,8 g) a 80 | da 29,7 a 25,5 gr in 1 s, forcella +55 mm, becco -3,8 gr | buono |
| Freno a fondo dritto | forcella 62 mm, mono -49, becco -5,1 gr | plausibile |
| Gas a fondo dritto da 50 | forcella -58 mm, becco +3,4 gr | plausibile |
| Curva ferma a 51 gr | forcella +32, mono +27 mm; deriva 0,32 gr davanti e 0,33 dietro | plausibile |
| Rettilineo liscio | rollio, sterzo, beccheggio **0,000** | una moto vera non sta mai ferma |
| Rettilineo ruvido (classe B) a 80 | rollio rms 0,19 gr/s, molle da +-10 a 13 mm | le sospensioni lavorano, il rollio no |
| Buca 3 cm a 50 dritto | forcella -23/+27, mono -18/+26 mm, ruote che si staccano | plausibile |
| Dosso 8 cm a 50 dritto | forcella -53/+71, becco -5,7/+2,9 gr | plausibile |

**Le sospensioni non sono il problema**: si muovono gia' bene, ma nel disegno non si vede (sezione 2).
Il picco di rollio (80-95 gr/s) sta nell'intervallo di chi guida svelto; il «normale» di riferimento e' 42-56. Non e' troppo veloce: e' sbagliato **come** ruota.

## 2. Che cosa si vede

Foto in `foto/`: `falco_60_pieghe`, `falco_140_pieghe`, `falco_50_passaggio`, `falco_60_freno`, `saetta_80_pieghe`, `stambecco_60_pieghe`, `gabbiano_60_pieghe`, `zanzara_45_pieghe`, `zoom` (.jpg). Scena svuotata; qualche auto in sosta e' rimasta e in alcune caselle copre la moto.

### 2.1 Che cosa si muove e che cosa no
| parte | si muove? | misura |
|---|---|---|
| Ruota davanti | sterza attorno a un asse **verticale**, sale e scende in verticale | caster 0 invece di 24-25 gr |
| Forcella, parafango, faro, piastre, manubrio, specchi | **no** | fusi nell'unica mesh del corpo. In `zoom.jpg` a 29 gr la ruota gira e il parafango resta dritto |
| Steli forcella | **no** | in frenata la ruota sale di 5 cm e il piede della forcella resta sotto il mozzo |
| Forcellone, mono | **no** | la ruota sale da sola |
| Mani | ferme sul punto manopola (errore 0,0-0,2 cm nello scheletro) ma **la mano non stringe**: sta sotto e di fianco al manubrio, dita aperte | zoom |
| Busto sotto i 75 km/h | si', resta dritto: 12 gr con la moto a 31,5 | valore scelto dall'utente il 31-12 |
| Busto a 90 e 140 km/h | **quasi no**: 32,6 e 34,2 gr con la moto a 29,6 | 3-5 gr di differenza: un blocco solo |
| Bacino | 1,3 cm a 90, 2,5 a 140 (saetta 3,0) | la fisica intanto sposta il pilota di **15 cm** (piega 51 gr a 80 km/h): non coincidono |
| Testa | si', 9-11 gr con la moto a 30 | bene |
| Ginocchio interno | +5 / +9 cm (naked), +10 (sport) | poco, mai vicino a terra |
| Tempi | bacino, busto, testa e moto passano dallo zero entro 0,03-0,05 s | nessun anticipo, nessun ritardo |

### 2.2 La camera fa da perno (px su 1180x680, piega 30 gr a sinistra)
| km/h | ruota dietro | baricentro | testa |
|---|---|---|---|
| 50 | +28 | -12 | -43 |
| 90 | +37 | -9 | -74 |
| 140 | +23 | -7 | -51 |

La camera e' agganciata al baricentro: lo sposta di 12 px al massimo mentre testa e ruote vanno ai lati opposti. **Sullo schermo la moto gira sempre attorno allo stesso punto fisso**, qualunque cosa faccia la fisica. Il rollio della camera (16%) arriva a 4,7 gr e passa dallo zero 0,12-0,23 s dopo la moto. Quindi la sola fisica corretta non si vedrebbe tutta: serve il cedimento laterale.

### 2.3 Misure dei modelli contro moto vere
| | nostra | vera (LETT) | differenza |
|---|---|---|---|
| **falco** sella | 0,95 m | MT-07 2021: 0,805 | **+14,5 cm** |
| passo | 1,38 | 1,40 | -2 |
| altezza senza / con specchi | circa 1,12 / 1,32 | 1,105 (scheda) | sopra |
| gomme: larghezza | 17 e 17 cm | 12 e 18 (120/70-17, 180/55-17) | **davanti +5** |
| gomme: raggio | 0,32 e 0,32 | 0,300 e 0,315 | davanti +2 |
| cima del casco (pilota in sella) | 1,81 m | circa 1,70 STIMA | +10 |
| forcella disegnata | 17 gr | 24 (sterzo) | in piedi |
| **saetta** sella | 0,95 | R1 2020: 0,855; CBR1000RR-R: 0,830 | **+9,5 / +12** |
| passo | 1,39 | 1,405 / 1,455 | -1,5 / -6,5 |
| gomme | 17 e 17; r 0,31 | 12 e 19; r 0,300 e 0,320 | davanti +5 |
| casco | 1,69 | - | - |
| **stambecco** sella | 1,01 | Tenere 700: 0,875 | **+13,5** |
| passo | 1,51 | 1,59 | -8 |
| gomme | 11 e 11; r 0,36 | 9 e 15; r 0,348 e 0,334 | dietro -4, +2,6 di raggio |
| forcella | 16 gr | 24,8 | in piedi |
| casco | 1,84 | - | - |
| **gabbiano** sella | 0,835 | SH300i 0,805; X-MAX 0,795 | +3 / +4 |
| passo | 1,38 | 1,438 / 1,54 | -6 / -16 |
| gomme | 14 e 14; r 0,30 | SH 11 e 13; r 0,280 e 0,294 | davanti +3 |
| casco | 1,71 | - | - |
| **zanzara** sella | 0,835 | Piaggio Zip 50: 0,75-0,765 | **+7 / +8,5** |
| passo | 1,10 | 1,20-1,23 | **-10 / -13** |
| gomme | 11 e 11; r 0,22 | 10 e 12; r 0,207 e 0,211 | quasi giuste |
| casco | 1,74 | - | - |

Il serbatoio arriva a 1,08 m. Cima del casco / passo: falco 1,31 contro circa 1,21 vera; zanzara **1,58**. Sono strette, corte e alte: proprio le proporzioni di un palo.
Raggi dalle sigle: `r = cerchio*25,4/2 + larghezza*rapporto` (CALCOLATO). Il baricentro **fisico** (0,58-0,68 m) e' invece ragionevole: il difetto di altezza e' nei disegni.

### 2.4 Gomma a cilindro
Disegno: cilindro piatto a 16 lati. Fisica: toroide di raggio 6 cm davanti e 8,5 dietro. In piega lo spigolo entra nell'asfalto di `R cos + w/2 sin - (R-rc) cos - rc` (CALCOLATO):
| | 25 gr | 47-53 gr |
|---|---|---|
| falco davanti / dietro | 3,0 / 2,8 cm | 4,3 / 3,5 |
| saetta davanti | 3,4 (29 gr) | 4,4 |
| gabbiano davanti | 2,0 (20 gr) | 3,1 |
| zanzara davanti | 1,3 (16 gr) | 2,1 |

Nelle foto di fianco la ruota e' tagliata piatta dalla strada: sembra **piantata**. In piu' i 16 lati fanno 6 mm di gobba a ogni spigolo.

## 3. Difetti in ordine di peso
| # | difetto | misura | correzione |
|---|---|---|---|
| 1 | Spinta invisibile che comanda il rollio | 672 Nm, lavoro gomme negativo | tetto 0,10 m g h e `contro` 0; poi sterzo in coppia |
| 2 | La curva arriva prima della piega | fase 23-57 gr, 0,4 g a 3 gr | la stessa |
| 3 | Camera inchiodata al baricentro | 12 px | cedimento laterale e rollio 0,28 (`../moto_giochi`) |
| 4 | Moto e pilota un blocco solo sopra i 75 km/h | busto +3 gr, bacino 1-3 cm contro 15 fisici | usare `t.guida.lat` per il bacino; busto a molla |
| 5 | Avantreno e forcellone fusi | 0 gradi di liberta' | gruppo sterzo inclinato, steli, forcellone |
| 6 | Gomme a cilindro, larghe, che sprofondano | 3-4,4 cm | toroide con le misure vere |
| 7 | Selle e serbatoi alti, passi corti | +7/+14,5 cm; passo fino a -13/-16 | tabella 4.4 |
| 8 | Corsa di piega rigida e tutta uguale | errore <= 0,5 gr nello slalom, sorpasso 0-0,2 | k 60, c 12,5; poi la coppia |
| 9 | Inerzia di rollio bassa | 0,075 contro 0,121 m | `I[2] = 0,12 m` |
| 10 | Immobile in rettilineo | 0,000 gr/s | fondo ruvido + busto + rumore lento |
| 11 | Mani che non stringono, casco a calotta col viso scoperto | foto | dita chiuse sulla manopola; casco intero |

## 4. Modifiche pronte

### 4.1 Rimedio rapido in `js/telaio_moto.js` (PROVATO in `moto_par.js`, `par3.mjs`)
```
contro: 0                                                  // in REG_MOTO
len = 1 - sst(2, 8, v)                                     // era sst(3.5, 11, v)
rete = 0.10 + 0.32 * sst(0.03, 0.10, Math.abs(phi - this.fr_))
Mm = mgh * lerp(rete, 1.3, Math.max(len, ruota || ced ? 0.3 : 0))
pp = clamp(ar + (this.fr_ - phi) * 60 + (this.pr - p) * 12.5, -26, 26)   // era 130 e 20
```
In `js/telaio_dati.js`, `moto()`: `I[2] = v.m * 0.12` (era 0.075).

- 0,10 m g h = 160 Nm: quello che il corpo puo' dare (`78 kg * 9,81 * 0,20 m = 153`). La `rete` torna a 0,42 solo se la moto si stacca di oltre 2-6 gradi dalla corsa. Senza rete si cade col freno o col gas a fondo in piega (`par.mjs`).
- Esito su falco, saetta, stambecco, gabbiano, zanzara (gradini a 20-120 km/h, slalom, esse, freno e gas in piega, partenza sterzata): **0 cadute**. Tempi al 90% come oggi o piu' lunghi di 0,03-0,04 s (falco). Da 50 km/h in su ay a 3 gradi passa da 0,2-0,4 a -0,08...+0,06 g; a 30 km/h resta 0,04-0,22.
- Spinta massima da 50 km/h in su, falco: 160 Nm, ma 265 a 80 e 248 a 120 con la levetta a fondo (la rete si apre); saetta a fondo 206 / 474 / 427.
- Con lo stesso codice e `contro 0,1`: 0 cadute, quasi uguale.
- Da sapere: a 30 km/h a fondo passa di 0-3,3 gradi; sotto i 30 km/h la spinta resta alta (fino a 1200 Nm), perche' li' serve davvero la coppia di sterzo.
- **Non provato**: sulla mappa vera (`prova_giro.mjs`), a schermo, su telefono, impennata e stoppie.
- Chi vuole la moto facile tiene `contro` 0,2-0,65 nella modalita' permissiva.

### 4.2 Rimedio pieno
Sostituire `aMz` e la gomma letta al contrario con sterzo libero mosso dalla coppia: equazioni, guadagni e dati in `../moto_teoria/rapporto.md` (codice nostro; dichiarato circa 0,11 ms a fotogramma; qualche caduta sotto i 7-8 m/s ancora aperta).

### 4.3 Disegno
```
asse sterzo e = 24-25 gr:  gruppo.rotation.x = -e ;  dentro: gruppo.rotation.y = del
steli:      ruota lungo l'asse di  r.s / cos(e)   (non in verticale)
forcellone: angolo = asin(s_post / Lb), perno a (0.46, -0.12), Lb = circa 0.56 m
mani:       manopole(P) ruotate con lo stesso gruppo prima di braccio()
gomma:      profilo  y(x) = R - rc + sqrt(rc^2 - x^2),  |x| <= w/2,  rc = w/2,  32-40 spicchi
bacino:     spostamento di lato = t.guida.lat   (metri, positivo a sinistra, gia' calcolato dalla fisica; segno da controllare in pilota.js)
busto:      molla 1,27 Hz, smorzamento 0,49 sulla piega (Sharp 2004)
```
Quei `s_post` e `Lb` valgono per la naked (da `bikes.js`: forcellone da (0,46; -0,12) al mozzo). Il segno delle rotazioni va controllato a schermo.

### 4.4 Misure dei modelli (dalle schede; manubri e serbatoi STIMA)
| | sella a | `RIDE.seat` | `top` in bikes.js | passo | gomme ant / post: larghezza, raggio |
|---|---|---|---|---|---|
| falco | 0,805 | 0,79 | 0,775 | 1,40 | 0,12 r 0,300 / 0,18 r 0,315 |
| saetta | 0,84 | 0,82 | 0,81 | 1,42 | 0,12 r 0,300 / 0,19 r 0,320 |
| stambecco | 0,875 | 0,86 | 0,845 | 1,57 | 0,09 r 0,348 / 0,15 r 0,334 |
| gabbiano | 0,80 | 0,82 | - | 1,45 | 0,11 r 0,280 / 0,13 r 0,294 |
| zanzara | 0,76 | 0,79 | - | 1,21 | 0,10 r 0,207 / 0,12 r 0,211 |

`RIDE.seat` segue lo scarto attuale fra sella disegnata e bacino. Abbassando la sella si chiudono le ginocchia: spostare le pedane indietro e controllare la posa. Cambiare raggio, passo e `tondo` (0,06 davanti; 0,09 dietro) anche in `telaio_dati.js`. I modelli sono usati pure nel gioco: **chiedere all'utente prima di cambiare `bikes.js`**.

### 4.5 Prove da aggiungere a `tools/prova_telaio.mjs`
- y*i >= 0,50 m a 8 gradi di piega, 50 e 80 km/h (oggi 0,33 a 80 km/h; rapido 0,62; riferimento 0,74).
- Fase ay-piega nello slalom da 14 m <= 5 gr (oggi 23-57).
- |aMz| <= 0,12 m g h sopra i 40 km/h fuori dalle emergenze (oggi 0,42).
- Lavoro delle gomme sul rollio > 0 col rimedio pieno.
- Nel disegno: punto piu' basso della gomma entro 5 mm dall'asfalto a ogni piega.

## 5. Fonti
- Sharp, Evangelou, Limebeer 2004, «Advances in the Modelling of Motorcycle Dynamics», appendice dati GSX-R1000: letto attraverso `../moto_teoria/gsxr.mjs`, non riaperto da me.
- en.wikipedia.org/wiki/Yamaha_MT-07 (sella 805, passo 1400, sterzo 24 gr / 90 mm); Yamaha_YZF-R1 (24 gr); Yamaha_Tenere_700 (sella 875, passo 1590, 24,8 gr, 90/90R21 e 150/70R18).
- Da ricerca web, riassunto letto e non la pagina: global.yamaha-motor.com MT-07 (altezza 1105, 120/70 e 180/55); cdn2.yamaha-motor.eu 2020-YZF1000R1_en.pdf (690 x 1165, sella 855, passo 1405); motorcycles.honda.com.au CBR1000RR-R SP (2100 x 745 x 1140, sella 830, passo 1455); honda.co.uk brochure SH300i (sella 805, passo 1438, 110/70-16 e 130/70-16); cdn2.yamaha-motor.eu XMAX300 (sella 795, passo 1540, 120/70-15 e 140/70-14); 1000ps.com, motorimagazine.it, insella.it Piaggio Zip 50 (sella 750-765, passo 1200-1230, 100/80-10 e 120/70-10).

## 6. Che cosa manca
- `www.bikez.com` rimanda a `bikez.com`, che e' bloccato: le schede vengono da Wikipedia e dalla ricerca.
- Altezza delle manopole, del serbatoio e del pilota in sella vere: non trovate. La cima del casco vera e' una stima.
- Nessuna registrazione di una moto vera vista di fronte: il punto di rotazione vero viene da teoria e modello.
- Foto al massimo della piega di fianco coperte per falco a 60, stambecco e gabbiano (falco a 140 e saetta si vedono).

## 7. Come rifare le misure
`node gradino.mjs falco` (1.1), `asse.mjs` / `asse_rapido.mjs` / `asse_rif.mjs` (1.2), `manovre.mjs` / `manovre_par.mjs` (1.3, 1.4), `par3.mjs <moto>` (4.1), `modelli.mjs` (gomme), `m1.cjs` `m2.cjs` `foto.cjs` `zoom.cjs` con `../../br.cjs` (modelli, schermo, foto). `asse_par.mjs` e' la prova a meta' (solo il tetto, `contro` e inerzia di serie): li' il punto fermo resta a 0,56 m, quindi **servono tutti e tre: tetto, contro 0, inerzia**.

Limite del confronto: «RIFERIMENTO» e' un modello, non una moto misurata su strada.
