# Assetto, sterzo e comportamento delle auto: dati veri, misure sul modello di adesso, valori da mettere

Legenda: **M** misurato su veicoli veri · **L** letteratura / modello tarato su prove · **S** stima mia. File del repo non toccati. Tutto quello che segue sotto "banco" e' stato
girato in Node con `banco/` (vedi in fondo) usando `js/telaio.js` cosi' com'e' oppure una copia corretta (`banco/telaio_p.js`, generata da `banco/patch.mjs`).

## 0. In breve
1. **Perche' le auto colpite si ribaltano: un errore nella gomma.** In `passetto` la velocita' usata per lo strisciamento e' `Vn = max(|Vx|, |wr|)`: manca quella di lato. Un'auto che
   scivola di traverso ha Vn circa 0, lo strisciamento viene tagliato a 1,15 (il picco) e in piu' entra il termine "sotto i 6 m/s" fino a 1,08 volte la presa. Cioe' di traverso la gomma
   tiene **piu' del massimo**, mentre una vera che striscia tutta tiene il 10-30% in meno (asfalto asciutto: picco 0,8-0,9, strisciante 0,75; L, FHWA/STI 1301-1, tab. E-1).
   Banco, spinta di lato su asfalto piatto a 20/35/50 km/h: ora citycar, fuoristrada e furgone si capovolgono e la sportiva pure a 50. Con la sola correzione 1 resta solo il fuoristrada a 20 km/h (e citycar/furgone alzano le ruote per circa 1 s); con tutte e quattro (par. 3) **nessuno**.
2. Con la sola levetta, ai valori di serie (presa 1), **nessuna** delle 7 auto si ribalta gia' adesso. Si ribaltano fuoristrada a "Vivace" (1,2) e fuoristrada + furgone a "Generosa" (1,45):
   la presa supera la meta' carreggiata / altezza del baricentro (1,04 e 1,07). Nessuna auto vera alta regge quella presa. Serve una regola per il modo permissivo (par. 6).
3. **Le auto sono quasi neutre**: gradiente di sottosterzo 0,15-0,65 gradi/g contro 2-4 delle vere. Manca la cedevolezza di sterzo e boccole. Con quella: il tempo di imbardata della berlina
   passa da 0,27 a 0,16 s e c'e' la piccola sovraelongazione delle vere (9%). Secondo me e' la cosa che si sente di piu' guidando (giudizio, non misura).
4. **Citycar e fuoristrada rollano troppo**: 7,4 e 10,3 gradi/g. Barre troppo molli, centro di rollio a 6 cm per tutti (un ponte rigido ce l'ha a 25-30).
5. Slalom 18 m del banco vicino alle riviste (par. 5), **ma era gia' cosi' per falesia, lampo, squalo, camoscio, mulo**: migliora in modo chiaro solo ponente (60 -> 63-64). I vantaggi veri
   delle modifiche sono rollio, prontezza, sottosterzo e ribaltamenti, non la velocita' fra i coni.
6. Il fuoristrada senza ESC nell'amo da pesca si alza a 64 e si ribalta a 72 km/h: **e' plausibile** (la Bronco II, stesso rapporto 1,04, in alcune prove alzo' molto le ruote a 68-72 km/h, in altre niente fino a 75). Con l'antiribaltamento del par. 7: mai, fino a 96.

## 1. Auto vere: parametri completi
### 1a. Insiemi pubblici (per auto)
| | Ford Escort | BMW 320i (anni 80) | VW Vanagon | Ford Taurus 1994 | BMW E90 330i |
|---|---|---|---|---|---|
| fonte | CommonRoad veh.1 (L) | CommonRoad veh.2 (L) | CommonRoad veh.3 (L) | STI/FHWA 1301-1 tab. B-1, C-1 (M, parametri misurati) | Chrono, BSD, da SAE 2007-01-0817/0818 (L, tarato su prove) |
| massa / sospesa kg | 1226 / 1095 | 1093 / 966 | 1479 / 1317 | 1649 / 1471 | 1442 scocca |
| non sospesa per asse kg (d/p) | 66 / 66 | 64 / 64 | 81 / 81 | 98 / 80 | |
| a / b m (baricentro-assi) | 0,884 / 1,509 | 1,156 / 1,423 | 1,151 / 1,321 | 0,968 / 1,725 | passo 2,757 |
| carreggiate m | 1,390 / 1,423 | 1,387 / 1,364 | 1,574 / 1,544 | 1,564 / 1,533 | 1,500 / 1,499 |
| altezza baricentro m | 0,558 | 0,575 | 0,748 | 0,543 | |
| molla alla ruota N/m (d/p) | 21898 / 21898 | 24453 / 19636 | 33577 / 39125 | 26530 / 17512 | 29770 / 37130 (sulla molla) |
| smorzamento alla ruota Ns/m | 1459 / 1459 | 1786 / 1649 | 2406 / 2770 | 2450 / 1728 | 4352 (calante) / 5810 |
| barra Nm/rad (d/p) | 12880 / 0 | 6915 / 2644 | 33948 / 7731 | 103200 / 37900 | 13000 divisa 69/31% |
| frequenza sospesa Hz (calcolata) | 1,27 / 1,66 | 1,52 / 1,52 | 1,55 / 1,80 | 1,19 / 1,30 | |
| smorzamento relativo (calc.) | 0,27 / 0,35 | 0,35 / 0,40 | 0,35 / 0,40 | 0,35 / 0,40 | |
| rigidezza a rollio Nm/grado | 594 / 387 | 531 / 365 | 1319 / 949 | 2367 / 1021 | |
| quota davanti | 61% | 59% | 58% | 70% | barre 69% |
| gomma verticale N/m | 189800 | 158300 | 212600 | 220300 | |
| inerzie Ix sosp. / Iy / Iz | 244 / 1342 / 1539 | 207 / 1566 / 1792 | 480 / 2204 / 2473 | 438 / 2490 / 3048 | |
| Iz / (m a b) | 0,94 | 1,00 | 1,10 | 1,11 | |
| centro di rollio m (d/p) | 0 (posto) | 0 | 0 | **0,133 / 0,107** | 0,02 / 0,05 (calcolati da me dagli attacchi) |
| rapporto di sterzo | | | | 15,97 | volta tra muri 11,4 m |

Taurus, altro (M): tamponi: contatto 58 / 66 mm in compressione, rigidezza 142 / 146 kN/m; fine corsa in estensione 66 / 114 mm, 1400 kN/m; pendenza anti-affondamento 0,08 davanti,
0,10 dietro; sterzo per scuotimento +0,118 / -0,108 rad/m; cedevolezza dello sterzo al momento autoallineante 8,5e-5 rad/Nm.
ATTENZIONE: la "sedan" di Chrono ha molle da 500 kN/m e inerzie generiche, VW bus e G500 hanno la stessa inerzia copiata: **non sono dati veri**, non usarli. Buono solo l'E90.

### 1b. Cinque auto JPL D-13461 (1996), tab. 1 e fig. 3-7 (L: modello VDANL validato su strada)
| | Le Car | Sentra | Escort | T-bird | Mark VIII |
|---|---|---|---|---|---|
| kg | 816 | 1068 | 1229 | 1649 | 1756 |
| Ix / Iy / Iz kg m2 | 147/798/987 | 217/1101/1315 | 244/1342/1539 | 349/2537/2976 | 716/3500/3627 |
| rigidezza rollio molle Nm/grado d/p | 165/183 | 394/295 | 380/380 | 305/356 | 329/422 |
| barre Nm/grado d/p | 146/75 | 0/0 | 225/0 | 715/88* | 2118/299 |
| smorz. rollio Nms/grado d/p | 15,8/15 | 27/17 | 25/25 | 35/33 | 39/42 |
| rapporto sterzo | 20,8 | 16,9 | 18,2 | 14,3 | 13,4 |
| rollio (letto dal grafico) gradi/g | 9,5 | 9,7 | 7,5 | 7 | 3,6 |
| sottosterzo a 0,15 g gradi/g | 2 | 3,5 | 2 | 3 | 2 |
| accelerazione laterale al 90%, gradino a 80 km/h, s | 0,47 | 0,38 | 0,51 | 0,40 | 0,39 |

*segno + nel documento. Nota JPL: cambiare molto lo smorzamento sposta quel tempo solo da 0,43 a 0,51 s. Ammortizzatori veri a 0,75 m/s: estensione 1200-3400 N, compressione 670-900 N (piu' duri in estensione).

### 1c. Rollio e sottosterzo misurati
| cosa | valore | fonte |
|---|---|---|
| BMW E90, rollio | 2,0 gradi a 0,6 g = **3,3 gradi/g** | SAE 2007-01-0817, nei commenti di BMW_E90_Vehicle.cpp (Chrono) (M) |
| Jeep Cherokee 97 (ponti rigidi) | 5,5-6,5 gradi a 0,80-0,88 g, circa 7 gradi/g | DOT HS 809 357, tab. 7.3 (M) |
| Ford Bronco II | 5,1-6,4 gradi a 0,72-0,82 g, circa 7,4 | idem tab. 7.2 (M) |
| Toyota 4Runner 90 | 6-7,5 gradi a 0,72-0,84 g, circa 9 | idem tab. 7.1 (M) |
| furgoni 15 posti E-350 / Savana, sottosterzo con 2 a bordo | 3,05 / 3,26 (la tabella scrive "deg/deg") | DOT HS 809 704 tab. 5.1 (M) |
| autocarro del rapporto DOT HS 813 177 | rollio 4,8 +-0,2 gradi/g; sottosterzo 2,7 +-0,2 | (M; non e' un'auto) |

### 1d. Ribaltamento in piano, prove NHTSA Fase I-A (DOT HS 809 357, rosap dot_41761) — senza ESC (M)
| | carreggiata/2h | tavola inclinata | velocita' critica di scivolata km/h | J-turn volante 330 gradi | amo da pesca: prima alzata |
|---|---|---|---|---|---|
| Bronco II | 1,04 | 0,91 | 15,1 | nessuna alzata fino a **94 km/h** | 68-72 km/h "grande" (20 gradi, retta dai bracci); altre volte nessuna a 75 |
| Cherokee | 1,08 | 1,01 | 15,7 | nessuna fino a **97 km/h**, 0,85 g | 81-87 km/h "minima/media"; nessuna a 89 con gomme nuove |
| 4Runner | 0,99 | 0,91 | 14,4 | minima a 76, media a 90-95 km/h | 58-62 km/h |

Il doppio cambio di corsia NHTSA "pulito" riusci' al massimo a 69, 70, 73 km/h circa per questi tre. Questi numeri valgono per camoscio: un fuoristrada corto **non si ribalta** sterzando a fondo a 95.

### 1e. Prove di rivista (M; dai riassunti di ricerca delle pagine "Technische Daten", sito bloccato da qui: ricontrollare se servono al decimale)
| classe | auto | slalom 18 m km/h | doppio cambio (pista lunga AMS) km/h | 100-0 m |
|---|---|---|---|---|
| ponente | Golf 1.5 TSI 65,1-65,9; Octavia 65,2-65,5; Scala 63,2-63,8 | 63-66 | 130-137 | 35,4-37 |
| pulce | Panda 1.2 (TCS) | - | - | 38,6 (TCS); 44 (ADAC, Panda vecchia) |
| falesia | M240i xDrive 67,1-67,4 (AMS), 71,0 (Auto Bild) | 67-71 | 141-142 | - |
| lampo | 911 992 4S 70,3-70,6; 991.2 S 72,8; 991.1 S 72,6 | 70-73 | 147,8 | 30,7; 991.2: 32,9-36,4 |
| squalo | Huracan STO 71,6 (piu' estrema dell'LP610) | ~71 | - | 130-0: 50,6; Performante 1,11 g |
| camoscio | Jimny 2018 | 53,9 | 109 | 43,7-44,7 (ADAC 44) |
| mulo | T6 / V / Traveller | 53-57,4 | 115-120 | ~38 (Multivan) |

ISO 3888-2 (km77, entrata): Jimny **passa a 68**, tocca un cono a 71, fallisce a 76, alza la ruota interna ma non si ribalta; utilitarie 66-79; Model 3 e Focus 77 o poco meno; MX-5 75, 124 Spider 81;
Teknikens Varld: 72 km/h per passare, record 85 (Xantia Activa), la Classe A 1997 senza ESC si ribalto' a 60 (en.wikipedia "Moose test").
Jeep Wrangler Unlimited Rubicon: 0,61 g (Car and Driver, da ricerca): la presa 0,70-0,74 del camoscio e' giusta, non alzarla.
Diametro di volta: Panda 9,3 m, 911 992 11,2 m, Huracan 11,5 m (schede trovate); Jimny 9,8 m e furgone ~12 m: **S**, non verificati.

## 2. Il modello di adesso, misurato (banco, presa 1, senza aiuti)
| | sottost. gradi/g | rollio gradi/g | max g | quota dav. | imbardata 90% s | lat. 90% s | sovrael. | spinto di lato 20/35/50 | amo 56/64/72/80 |
|---|---|---|---|---|---|---|---|---|---|
| ponente | 0,15 | 5,3 | 0,88 | 58% | 0,27 | 0,45 | 0% | ok | ok |
| pulce | 0,26 | **7,4** | 0,79 | 61% | 0,25 | 0,45 | 3% | 22 gradi / **RIB / RIB** | ruote su da 72 |
| falesia | 0,47 | 3,6 | 1,01 | 56% | 0,19 | 0,33 | 0% | ok | ok |
| lampo | 0,60 | 2,5 | 1,09 | 47% | 0,14 | 0,25 | 2% | ok / 18 gradi / **RIB** | ok |
| squalo | 0,65 | 1,8 | 1,18 | 49% | 0,14 | 0,23 | 1% | ok | ok |
| camoscio | 0,53 | **10,3** | 0,74 | 56% | 0,27 | 0,54 | 7% | **RIB / RIB / RIB** | ok / **RIB** ... |
| mulo | 0,34 | 6,8 | 0,72 | 57% | 0,30 | 0,55 | 4% | 25 gradi / **RIB / RIB** | ok/ok/ruote su/**RIB** |

Anche di traverso contro un cordolo di 12 cm (ora: pulce RIB a 25, camoscio e mulo RIB da 25 in su, ponente e falesia a 60; dopo: solo camoscio, da 45; lo squalo arriva a 41 gradi a 45). Velocita' critica teorica
CSV = sqrt(2 g Io/(m h^2) (sqrt(T^2+h^2) - h)), T = mezza carreggiata, Io = Ix + m(T^2+h^2): camoscio 14,4 km/h, come le misure NHTSA: geometria e inerzia del camoscio sono giuste.

## 3. Correzioni al motore (provate; costo da 0,028 a 0,041 ms a fotogramma in Node, berlina)
Sono in `banco/patch.mjs` come sostituzioni esatte.
```js
// 1. velocita di strisciamento: anche di lato  (DA SOLA toglie quasi tutti i ribaltamenti da urto)
Vn = Math.max(Math.abs(Vx), Math.abs(wr), Math.abs(Vy));
// 2. gomma che striscia tutta: cala (T.sci = 0.10 oltre alla curva, che da sola scende a ~0.87). Totale ~0,78 della presa massima
f *= 1 - T.sci * sst(1.5, 5, ro);
// ...e il tetto a bassa velocita non e' 1.08 ma segue la stessa caduta
M = mu * N * (1 - (T.sci + 0.13) * sst(1.5, 5, ro));
// 3. cedevolezza di sterzo e boccole: davanti apre, dietro chiude in curva. T.ced in rad per g; ritardo 20 ms
r.ceF += (r.Fy / r.W - r.ceF) * Math.min(1, h / 0.02);
del_vero = r.del + (r.ant ? -1 : 1) * T.ced * clamp(r.ceF, -1.6, 1.6);    // usare del_vero per i versori della ruota
// 4. tamponi progressivi che restituiscono solo il 60% (oggi 240 kN/m secchi: rimbalzano e lanciano la scocca in aria di 10-20 cm)
if (r.s > T.su) { const x = r.s - T.su; S += T.fine * x * (1 + x / 0.03) * (r.sv > 0 ? 1 : 0.6); }   // T.fine = 9e4
```
Auto pilota: la levetta piena oggi arriva a `atan(L k) + ap*1.02`; va aggiunto `D.ant.ced * ay/G` (ay = mu g), altrimenti a 100 km/h il furgone scende da 0,75 a 0,66 g e il camoscio da 0,76 a 0,70.
`kus` in GuidaAuto (0,0022) deve essere `K/(57,3*9,81)` con K del par. 5: 0,0041 ponente, 0,0044 pulce, 0,0038 falesia, 0,0028 lampo e squalo, 0,0052 camoscio, 0,0048 mulo.
Facoltativo (S): ammortizzatore calante, `Fd = c*v / (1 + |v|/v0)`, v0 = 0,6 m/s in compressione e 1,2 in estensione; oggi e' lineare.

Formule di controllo: `k = (W/g)(2 pi f)^2`; rigidezza a rollio dell'asse `Kr = T^2 (k/2 + barra)` Nm/rad; gomme in serie `Kg = kt T^2/2`; rollio `gradi/g = 57,3 m g (h-rc) / (somma (Kr Kg/(Kr+Kg)) - m g (h-rc))`;
anti-affondamento davanti % = `anti * quota freno dav. * passo / h` (oggi ponente 14%, Taurus vera ~28%, nuovo ~28%);
sottosterzo K = ced_ant + ced_post + gomme (queste danno da sole solo 0,15-0,65).

## 4. Valori da mettere in telaio_dati.js (attuale -> nuovo)
Dove c'e' un solo numero non cambia. `ced` in gradi/g (nel file: x pi/180). Per tutti: `fine: 9e4` (era 2,4e5), `sci: 0.10`. Inerzie: `Iy = 0,88 Iz` (era 0,93; vere 0,82-0,89).
Sono S guidati dai dati del par. 1 e **tarati** sul banco (due giri) per portare sottosterzo e rollio sui bersagli: che li centrino e' quindi voluto, non e' una conferma.

| | ponente | pulce | falesia | lampo | squalo | camoscio | mulo |
|---|---|---|---|---|---|---|---|
| h m | 0,55 | 0,57 | 0,51 | 0,47 | 0,45 | 0,67 | 0,80 -> 0,78 |
| gira (Iz/mab) | 1 -> 1,04 | 1 | 1 | 1 -> 0,95 | 1 -> 0,92 | 1 | 1 -> 1,05 |
| Ix | = | = | = | = | = | = | x 0,8 |
| volante gradi | 35 | 37 -> 36 | 36 | 35 -> 31,5 | 34 -> 32,5 | 35 | 36 -> 37 |
| volta fra marciapiedi m (calc.) | 10,9 | 9,2 | 11,0 | 11,1 | 11,5 | 9,9 | 11,8 |
| ant.hz | 1,3 | 1,35 -> 1,4 | 1,5 -> 1,45 | 1,8 -> 1,6 | 2,0 -> 1,85 | 1,35 | 1,3 |
| post.hz | 1,5 | 1,55 -> 1,6 | 1,65 -> 1,6 | 1,95 -> 1,75 | 2,15 -> 2,0 | 1,5 | 1,7 -> 1,65 |
| ant.zb/zr | .30/.50 -> .28/.45 | .28/.45 | .33/.55 | .38/.60 | .40/.62 | .25/.42 -> .28/.45 | .27/.45 -> .28/.45 |
| post.zb/zr | .30/.50 | .28/.45 | .33/.55 | .38/.60 | .40/.62 | .25/.42 -> .28/.45 | .27/.45 -> .28/.45 |
| ant.barra N/m | 11000 -> 20000 | 6000 -> 10000 | 18000 -> 20000 | 20000 -> 28000 | 24000 | 6000 -> 8000 | 15000 -> 20000 |
| post.barra N/m | 4500 -> 7000 | 1500 -> 4500 | 6000 -> 7500 | 9000 -> 11000 | 12000 -> 14000 | 0 | 0 |
| ant.rc m | 0,06 -> 0,08 | 0,06 | 0,06 -> 0,07 | 0,06 -> 0,07 | 0,06 -> 0,05 | 0,06 -> **0,25** | 0,06 -> 0,08 |
| post.rc m | 0,06 -> 0,12 | 0,06 -> 0,14 | 0,06 -> 0,10 | 0,06 -> 0,10 | 0,06 -> 0,09 | 0,06 -> **0,30** | 0,06 -> 0,22 |
| ant.anti | 0,04 -> 0,08 | 0,04 -> 0,07 | 0,03 -> 0,06 | 0,03 -> 0,05 | 0,03 -> 0,05 | 0,04 -> 0,06 | 0,04 -> 0,07 |
| post.anti | 0,09 -> 0,10 | 0,08 -> 0,09 | 0,10 -> 0,12 | 0,10 -> 0,12 | 0,10 -> 0,12 | 0,10 | 0,09 |
| ant.ced gradi/g | 0 -> 1,7 | 0 -> 1,9 | 0 -> 1,1 | 0 -> 0,5 | 0 -> 0,5 | 0 -> 1,9 | 0 -> 1,9 |
| post.ced gradi/g | 0 -> 0,35 | 0 -> 0,3 | 0 -> 0,45 | 0 -> 0,4 | 0 -> 0,35 | 0 -> 0,3 | 0 -> 0,3 |
| rapporto sterzo (per animare il volante, S) | 14,5 | 15,5 | 14,5 | 14,5 | 14 | 18,5 | 16,5 |

rc 0,25-0,30 del camoscio: S, ponti rigidi con barra Panhard quasi all'altezza del mozzo (ruota 0,38). Motivo di `ced`: nella Taurus il solo sterzo, 8,5e-5 rad/Nm per circa 5 cm di braccio, vale circa 2,5 gradi/g (conto mio).
File pronto: `banco/dati2.mjs`.

## 5. Bersagli per il banco automatico (valore +- tolleranza) e risultato dei valori nuovi
Prove: A sterzo lento 80 km/h (SAE J266), pendenze fra 0,1 e 0,4 g, angolo alla ruota. B gradino a 80 km/h fino a 0,4 g, volante 400 gradi/s, tempi dal 50% dello sterzo (ISO 7401).
C seno a 1 Hz, ampiezza da 0,2 g. D J-turn 330 gradi/0,33 s in folle a 60-80-96. E amo NHTSA (6,5 x angolo a 0,3 g, 720 gradi/s). F spinta di lato, freno a mano.

| | ponente | pulce | falesia | lampo | squalo | camoscio | mulo |
|---|---|---|---|---|---|---|---|
| A sottosterzo gradi/g | 2,5+-0,7 -> **2,3** | 2,6+-0,8 -> **2,5** | 2,0+-0,6 -> **2,1** | 1,6+-0,5 -> **1,6** | 1,5+-0,5 -> **1,55** | 3,0+-1 -> **2,9** | 3,0+-0,8 -> **2,7** |
| A rollio gradi/g | 4,2+-0,7 -> **4,1** | 5,5+-1 -> **5,5** | 3,3+-0,5 -> **3,4** | 2,4+-0,5 -> **2,4** | 2,0+-0,4 -> **1,9** | 7,2+-1 -> **7,1** | 5,8+-1 -> **5,7** |
| A massimo g | 0,88+-0,05 -> 0,87 | 0,82+-0,05 -> 0,82 | 0,98+-0,05 -> 1,02 | 1,07+-0,06 -> 1,07 | 1,15+-0,06 -> 1,18 | 0,72+-0,06 -> 0,74 | 0,74+-0,05 -> 0,72 |
| A quota trasf. davanti | .60+-.05 -> .59 | .58+-.05 -> .57 | .55+-.04 -> .55 | .49+-.04 -> .49 | .48+-.04 -> .47 | .55+-.05 -> .55 | .57+-.05 -> .57 |
| B imbardata 90% s | .16+-.04 -> .16 | .15+-.04 -> .14 | .13+-.03 -> .13 | .11+-.03 -> .11 | .11+-.03 -> .10 | .17+-.05 -> .16 | .20+-.05 -> .20 |
| B laterale 90% s | .32+-.08 -> .30 | .32+-.08 -> .29 | .24+-.06 -> .23 | .20+-.05 -> .19 | .18+-.05 -> .17 | .38+-.10 -> .38 | .40+-.10 -> .40 |
| B sovraelongazione | 1,03-1,18 -> 1,09 | 1,15 | 1,06 | 1,08 | 1,06 | fino a 1,28 -> 1,23 | 1,13 |
| C guadagno / sfasamento a 1 Hz | 1,04 / -31 | 1,12 / -27 | 1,00 / -24 | 1,00 / -20 | 0,99 / -19 | 1,12 / -41 | 1,00 / -44 |
| D J-turn: ruote su | mai | mai | mai | mai | mai | mai -> ok | mai -> ok |
| E amo, senza ESC | mai | mai fino a 72 | mai | mai | mai | prima alzata 60-85 -> 64 | mai fino a 80 |
| F di lato 20/35/50 | mai piu' di 8 gradi | idem | idem | idem | idem | <12 | <10 (tutti ok) |
| 100-0 m (ABS) | 37+-2 -> 38,6 | 40+-2,5 -> 40,8 | 34+-1,5 -> 34,0 | 31+-2 -> 29,7 | 29,5+-2 -> 27,3 | 44+-2 -> 43,9 | 42+-3 -> 44,4 |
| affondamento in frenata gradi (regime) | 1,5-2,8 -> 2,2 | 2,7 | 1,9 | 2,2 | 1,6 | 3,1 | 2,1 |
| slalom 18 m km/h (rivista -> nuovo) | 65+-3 -> 62-65 | 62+-4 (S) -> 64 | 67+-3 -> 66 | 71+-3 -> 70 | 72+-3 -> 72 | 54+-3 -> 56 | 55+-3 -> 55 |
| slalom, modello di adesso | 59-61 | 61 | 69 | 71 | 73 | 55 (rollio 8) | 53 |
| ISO 3888-2 entrata km/h: vere | 66-79 | 66-79 | n.d. | n.d. | n.d. | 68 | n.d. |
| ISO, nuovo | 61-67 | 68 | 72 | 80 | 82 | 63 | 58 |
| ISO, modello di adesso | 54-68 | 60 | 72 | 65 | 80 | 57 | 58 |

**Quanto vale questa tabella.**
- *Indipendenti* (dati veri, non usati per tarare): slalom, 100-0, J-turn e amo del camoscio, velocita' critica di scivolata. Qui **fuori o al limite**: ponente frena in 38,6 m (vere 35,4-37), squalo 27,3 m (troppo poco),
  mulo 44,4 m (Multivan ~38): sono questioni di gomma e freni, non toccate qui; ISO di ponente e camoscio sotto le vere.
- *Tarati*: sottosterzo e rollio. Solo ponente, falesia, camoscio hanno un rollio misurato su auto simili; gli altri sono S.
- *Solo controllo di regressione*: quota davanti, B e C. Ho messo il bersaglio **intorno al risultato ottenuto**, perche' per auto moderne non ho trovato misure: servono ad accorgersi se una modifica sposta qualcosa, non provano che sia giusto.
  L'unico confronto vero per B sono le auto JPL (0,38-0,51 s al 90% laterale a 80 km/h, modelli del 1996): il modello di adesso (0,45) ci sta dentro, il nuovo (0,30) e' piu' pronto. La maggiore prontezza e' quindi una scelta S, plausibile per auto di oggi, non dimostrata.
- *Rumore*: slalom e ISO usano un pilota che cerca i parametri a caso. Ripetuti 4 volte sulla ponente: slalom nuovo 62-65, vecchio 59-61; ISO nuovo 61-67, vecchio 54-68 e una volta fallito. **Differenze sotto 4 km/h nello slalom (8 nell'ISO) non vogliono dire niente**; le altre auto sono state provate una volta sola. Mulo con 400 tentativi invece di 120.
- Il pilota non ha ESC.

Geometria ISO 3888-2 usata (a memoria, da verificare sulla norma): corsie lunghe 12 / 11 / 12 m, vuoti 13,5 e 12,5; larghe 1,1W+0,25 / W+1 / 1,3W+0,25 (min 3); scarto 1 m; gas tolto dopo 2 m.

## 6. Modo permissivo senza ribaltamenti (provato)
La presa alta e' incompatibile con il baricentro vero. Regola: quando `presaK > 1`, le forze orizzontali della gomma si applicano piu' in alto, cosi' il rapporto resta da auto vera:
```js
// dopo Gx,Gy,Gz in passetto; non per le moto
if (this.presaK > 1 && !this.due && N > 0) { const he = Math.min(D.h, 0.8 * (D.tf + D.tr) / 4 / (T.mu * this.presaK)), d = D.h - he,
  qx = Gx - nx*N, qy = Gy - ny*N, qz = Gz - nz*N, a = nx*d, b = ny*d, c = nz*d; this.Mx += b*qz - c*qy; this.My += c*qx - a*qz; this.Mz += a*qy - b*qx; }
```
Levetta tutta destra-sinistra, 50/80/110 km/h, periodi 1-4 s (GuidaAuto com'e' oggi, `banco/telaio_h.js`):

| | Vivace (1,2) | Generosa (1,45) |
|---|---|---|
| codice di adesso | RIB camoscio a 110 | RIB camoscio e mulo sempre; pulce 45 gradi |
| correzioni par. 3 + valori par. 4, **senza** questa regola | RIB camoscio a 110 | RIB camoscio e mulo a 80-110, **e anche falesia e lampo a 110 (peggio di adesso)** |
| con questa regola, 0,80 | nessuno, ruote su al massimo 0,03 s | **nessuno**, ruote su al massimo 0,07 s, rollio max 6 gradi |
| con questa regola, valori di oggi | nessuno | nessuno, ruote su al massimo 0,16 s |

Quindi **i valori del par. 4 non vanno messi senza questa regola** se restano le guide permissive. Con 0,70 zero ruote alzate; 0,60 inutile. A presa 1 non fa nulla.
Senza aiuti a presa 1 il camoscio si ribalta ancora a 80-110 km/h (prima anche il mulo a 110): li' serve il par. 7 oppure e' la simulazione.

## 7. ABS, ESC, antiribaltamento
- ABS vero (L): controlla decelerazione della ruota e slittamento; fasi rilascio, tenuta, ripresa (DOT HS 812 574; en.wikipedia "Anti-lock braking system": fino a 15 volte al secondo). Slittamento bersaglio 0,20 +-0,02 in uno studio, zona di tenuta 0,1-0,4 e uscita sotto 6 km/h in un altro (Springer, da ricerca).
  Il gioco lavora a 0,11-0,12 (1,15-1,3 x kp) e spegne sotto 1,6 m/s (5,8 km/h): **gia' coerente**, niente da cambiare salvo un ciclo a 5-10 Hz da far sentire nel pedale e nel suono (S).
- ESC vero (L): imbardata voluta dal modello a bicicletta, limitata dalla presa; se lo scarto supera una banda morta si frena **una** ruota: troppo sovrasterzo, davanti esterna; sottosterzo, dietro interna (nel gioco questa seconda manca). Soglia di deriva circa 5 gradi in un brevetto. Le soglie Bosch non sono pubbliche.
  Proposta (S, **non provata**): `rif = clamp(u*del/(L + kus u^2), +-0,95 mu g/u)`, passato in un filtro di 0,10 s; interviene se scarto > 3 + 0,03*v_kmh gradi/s per piu' di 30 ms, oppure deriva > 5-6 gradi e crescente; coppia 90 Nm per ogni grado/s oltre la soglia, tetto 2600 Nm.
  Collaudo FMVSS 126 (M, norma 49 CFR 571.126): seno con sosta; 1,00 s dopo la fine dello sterzo imbardata <= 35% del picco, 1,75 s dopo <= 20%; spostamento laterale >= 1,83 m a 1,07 s.
- Antiribaltamento (**provato**, `banco/ror.mjs`), solo camoscio, mulo, pulce:
```js
const ind = Math.abs(ay_g) / SSF + 0.25 * Math.max(0, velRollio * Math.sign(rollio));   // SSF = carreggiata/(2h); velRollio rad/s verso fuori
k -> clamp((ind - 0.68) / 0.12, 0, 1)                     // sale in 30 ms, scende in 250 ms
ruotaEsternaDavanti.Tb += k * 0.9 * D.fre[0]; ruotaEsternaDietro.Tb += k * 0.4 * D.fre[1]; 
```
  Amo da pesca 56-64-72-80-96 km/h: camoscio da "ruote su a 64, RIBALTA da 72" a **rollio 6 gradi e nessuna ruota alzata**. Il gioco oggi interviene solo quando due ruote sono gia' in aria.
  Limiti: provato solo nell'amo, su piano, in folle. La soglia 0,68 equivale a 0,71 g sul camoscio, cioe' quasi il suo massimo in curva: frenera' un poco anche nelle curve tirate. Da spegnere con "Senza aiuti".

## 8. Come rifare le misure
Cartella `/tmp/claude-0/s/462332028815/scratchpad/rif/assetto/banco`:
`node patch.mjs` (crea telaio_p.js) · `node banco.mjs` (modello di adesso) · `TEL=$PWD/telaio_p.js node banco.mjs $PWD/dati2.mjs` (corretto; 4 s) · `percorsi.mjs dati k...` (slalom e ISO, circa un minuto ad auto) · `zig.mjs`, `zig2.mjs` (levetta destra-sinistra, tutte le guide) · `rumore.mjs` (ripetibilita') · `cordolo.mjs`, `freni.mjs`, `ror.mjs`, `costo.mjs` · `rc.py` (conti sui dati veri).

## 9. Fonti
- NHTSA DOT HS 809 357: https://rosap.ntl.bts.gov/view/dot/41761/dot_41761_DS1.pdf
- STI 1301-1 (FHWA, 1998), VDANL e Taurus: https://rosap.ntl.bts.gov/view/dot/88343/dot_88343_DS1.pdf
- JPL D-13461 (1996): https://rosap.ntl.bts.gov/view/dot/2606/dot_2606_DS1.pdf · Milliken 1997: https://rosap.ntl.bts.gov/view/dot/2521/dot_2521_DS1.pdf
- DOT HS 809 704 (furgoni): https://rosap.ntl.bts.gov/view/dot/16484/dot_16484_DS1.pdf · DOT HS 813 177: .../57509/dot_57509_DS1.pdf · DOT HS 812 574: .../37210/dot_37210_DS1.pdf
- CommonRoad vehicle models (pacchetto commonroad-vehicle-models, parametri yaml) · Project Chrono (BSD-3): src/chrono_models/vehicle/bmw
- AMS, pagine "technische-daten": suzuki-jimny-allgrip-gelaendewagen, skoda-scala-15-tsi-vw-golf-15-tsi, opel-astra-sports-tourer-skoda-octavia-vw-golf-variant-vergleich, porsche-911-992-carrera-4s, porsche-911-carrera-s-supertest-2016, lamborghini-huracan-sto, kosten-realverbrauch-bmw-m240i-xdrive-coupe, v-klasse-gegen-multivan-vergleich-2016, vw-multivan-und-peugeot-traveller-im-vergleichstest (lette solo dai riassunti di ricerca)
- Jimny ISO 3888-2: https://www.drivencarguide.co.nz/news/watch-turns-out-the-2019-suzuki-jimny-doesnt-like-the-moose-test/ · https://en.wikipedia.org/wiki/Moose_test

## 10. Cosa manca
Moto (sospensioni e prove) non trattate qui: ci sono le cartelle moto_teoria, moto_giochi, audit_moto. Nessun dato K&C misurato trovato per Panda, 911, Huracan, Jimny, Ducato. Niente prova su telefono. `ced` non provato insieme a un `kus` aggiornato. Nessun tempo di imbardata ISO 7401 misurato su auto moderne.
Rapporto NHTSA sui 26 veicoli (Fase VI: rollio e sottosterzo per modello) non scaricabile (www.nhtsa.gov risponde 403).
