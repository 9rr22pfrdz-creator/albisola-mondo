# Urti tra auto, contro muri e cordoli, e quando ci si ribalta

Nessun file del gioco e' stato toccato. Tutto sta in `/tmp/claude-0/s/462332028815/scratchpad/rif/urti/`:
`js2/` prototipo che gira (gomma corretta, `urti.js`, cordolo), `js1/` solo gomma corretta, `prove/` banchi, `nrd/` dati NHTSA, `doc/` documenti.
Etichette: **MISURATO** = segnali o schede di prova elaborati da me; **LETTERATURA** = letto nel documento citato; **STIMA** = scelta mia; **SIMULATO** = uscito dal modello, non dalla realta'.

## 1. Perche' oggi ci si ribalta (cause trovate, in ordine di peso)

Banchi: `prove/singoli.mjs`, `tbone.mjs`, `tbone2.mjs`, `geo.mjs` sul codice del repo.

| # | Dove | Errore | Effetto simulato |
|---|---|---|---|
| 1 | `passetto`, gomma: `Vn = max(abs(Vx), abs(wr))` | Ignora la velocita' di lato. In scivolata pura di traverso Vn=0: lo slittamento resta fermo a 1,15 (il picco) anche a 90 km/h, e si accende l'aiuto da fermo `if (Vn<6)` che porta il limite a 1,08 mu N | Frena di lato a 1,04-1,45 g (vero: circa 0,8). **In piano, senza urti**: pulce 102 gradi a 8 m/s, 540 a 15, 1538 a 25; camoscio 100/540/1350; mulo 100 |
| 2 | `muri()`: `o.contro(this,h)` chiama `o.forza()`, ma `o.passetto` riparte azzerando le forze; la reazione invece arriva a `this` con `forza2/urto`. L'altro mezzo resta pure immobile per tutti gli 8 passetti | Azione e reazione non sono uguali | Dipende dall'ordine della lista. Colpita per prima: quantita' di moto 1,5-2,35 volte quella iniziale, auto a 300 km/h, 1090 e 2663 gradi. Chi urta per primo (caso del gioco): ne manca circa il 15-20% oltre all'attrito |
| 3 | `terreno()`: il cordolo di lato e' una rampa che alza la ruota a 5 m/s con la normale inclinata | Lancia l'auto in alto invece di fermarle le ruote | ponente, 15 cm: si ribalta a 6 m/s ma NON a 8-10 (ci sale sopra). Camoscio e mulo da 5 m/s |
| 4 | `cede()`: scarico F x 0,1 | Quasi niente rimbalzo | e = 0-0,06 (vero 0,13-0,15) |
| 5 | Muro in diagonale, punti singoli con quote diverse | Coppia di rollio falsa | mulo a 45 gradi e 56 km/h: 103 gradi |

La sola correzione della gomma (`js1`) leva **tutti** i ribaltamenti in piano, ma non quelli dopo un urto (camoscio a 50 e mulo a 80 cadono ancora): servono anche gli urti.

## 2. Misure

### 2.1 Contro un muro rigido, di fronte (MISURATO)
Archivio NHTSA, https://nrd.api.nhtsa.dot.gov e https://nrd-static.nhtsa.dot.gov ; 711 prove, accelerometri di scocca, filtro 100 Hz, elaborazione mia (`prove/front.py`). Valori 10/50/90%.

| V km/h | n | picco g | tempo a v=0 ms | fine urto ms | restituzione e | schiacciamento dinamico m | K/m 1/s2 |
|---|---|---|---|---|---|---|---|
| 56 | 542 | 34,6/**41,7**/54,2 | 63/**72**/82 | 89/**110**/133 | 0,099/**0,146**/0,192 | 0,587/**0,675**/0,766 | **535** |
| 48 | 60 | 33,4 | 78 | 109 | 0,134 | 0,636 | 428 |
| 40 | 100 | 31,1 | 70 | 112 | 0,133 | 0,461 | 576 |
| 32 | 2 | 17 | 79 | 124 | 0,139 | 0,432 | 411 |
| 24 | 3 | 17 | 81 | 178 | 0,163 | 0,289 | 489 |

Molla unica K = 535 m: pulsazione 23 1/s, v=0 in 68 ms, 37 g e 0,67 m a 56 km/h. La durata NON dipende dalla velocita': e' una molla.

### 2.2 Coefficienti CRASH3
F/larghezza = A + B C; energia/larghezza = A C + B C^2/2 + G; G = A^2/(2B).

Fronte, ricavati da me dai residui delle prove (anni dal 2000, muro rigido, soglia senza danno 2,24 m/s ipotizzata; `prove/rigid.py`). MISURATO il residuo, STIMA la soglia:

| Classe | n | A kN/m | B kN/m2 (10/50/90%) | G kN | massa kg | residuo m |
|---|---|---|---|---|---|---|
| passo < 2,60 | 98 | 80 | 644/1167/3101 | 2,5 | 1361 | 0,34 |
| 2,60-2,75 | 309 | 79 | 714/1056/2446 | 2,9 | 1602 | 0,39 |
| > 2,75 | 275 | 91 | 769/1223/2381 | 3,3 | 1870 | 0,41 |
| SUV | 443 | 100 | 862/1359/2461 | 3,7 | 2100 | 0,43 |
| pickup | 138 | 92 | 667/1125/2293 | 3,7 | 2493 | 0,48 |
| van | 64 | 89 | 713/1107/1966 | 3,5 | 2203 | 0,46 |

Fronte, auto anni 70-80 (LETTERATURA, DOT HS 807 336, https://rosap.ntl.bts.gov/view/dot/29986, tab. 4.2), convertiti (x175,13 e x6894,76):

| Cat. | A kN/m | B kN/m2 | G kN |
|---|---|---|---|
| 1 | 52,8 | 324 | 4,30 |
| 2 | 45,4 | 298 | 3,46 |
| 3 | 55,6 | 385 | 4,01 |
| 4 | 62,3 | 233 | 8,33 |
| 5-6 | 57,0 | 255 | 6,36 |
| tutte | 49,5 | 334 | 3,67 |

Le auto dopo il 2000 sono circa 3-3,5 volte piu' rigide (B): non usare le tabelle storiche per il fronte. Il documento dice anche che un solo gruppo di valori e' preciso quanto le classi.

Dietro: barriera mobile a circa 50 km/h, 13 prove, schiacciamento massimo 0,18/0,28/0,40 m, 72 kJ, K/m = 955 (MISURATO ma e' il residuo; con la dinamica scelgo 450, STIMA).
Le tabelle CRASH3 di lato e dietro non le ho trovate scritte in una fonte aperta: non le riporto come dati.

### 2.3 Colpita di lato
| Prova (MISURATO) | n | delta-v km/h | tempo 90% | picco g | frenata dopo, g | delta-v / teorico plastico |
|---|---|---|---|---|---|---|
| Barriera mobile 1368 kg, 62 km/h a 27 gradi | 558 | 22,3/**27,3**/32,3 | 51 ms | 18/**23**/30 | 0,42/**0,80**/1,08 | 1,10/**1,17**/1,25 |
| Auto o pickup nel fianco, circa 50 km/h | 53 | 23,8/**26,6**/32,2 | 92 ms | 11/**15,4**/20,4 | 0,47/**0,82**/1,18 | **1,05** |

**Scivola, non rotola.** Giroscopi al baricentro dell'auto colpita:

| Prova | Urto | delta-v | rollio a 100/200/300 ms | imbardata | lamiera |
|---|---|---|---|---|---|
| 3508 | Lumina 1806 kg, 53,2 km/h, in Accord 1521 kg | 27,2 | 3,2/5,1/**7,0** | -10,5 | 0,589 (chi urta 0,064) |
| 3492 | Lumina 2057 kg, 54 km/h | 29,1 | 4,2/4,9/**10,0** | 5,4 | - |
| 3507 | pickup K2500 2020 kg, 52,7 km/h | 23,5 | 2,2/**7,6**/4,7 | -22,9 | 0,432 |

Nella 3508 scende da 27,2 a 23,3 km/h fra 150 e 300 ms: 0,74 g.

### 2.4 Palo di lato (MISURATO)
847 prove a circa 32 km/h (dal 1995): schiacciamento massimo 0,24/**0,35**/0,47 m, 70 kJ. Segnali di 10 prove: picco 12-18 g, rollio massimo 1-13 gradi e poi torna giu', imbardata 5-48 gradi, delta-v 29-36 km/h (2662-2664, 2366, 2278, 5045, 4859, 6942, 6445, 4860).

### 2.5 Altezza della forza (LETTERATURA, https://rosap.ntl.bts.gov/view/dot/9159, tab. 1)
AHOF400: Focus 433 mm, Odyssey 437, Ridgeline 504, Silverado 563, F-250 688. Zona paraurti 406-508 mm.

### 2.6 Restituzione e attrito
- Bassa velocita': e = 0,1 + 0,9 exp(-0,34 V in mph) (LETTERATURA, brevetti US 6470303 e 6885981). In m/s l'esponente e' 0,76. Ad alta velocita' il limite misurato e' 0,14.
- Auto-barriera di cemento: 0,2 statico e 0,15 dinamico (https://rosap.ntl.bts.gov/view/dot/74499); 0,3/0,2 (doi 10.1007/s43452-020-00065-7).
- Auto-auto: nessuna misura trovata. Uso 0,45 (STIMA). Nei programmi di ricostruzione e' un rapporto d'impulso scelto dall'utente, non una costante (arXiv 2507.08033).

### 2.7 Ribaltamenti
- 28% degli incidenti da soli con auto rimossa; di tutti i ribaltamenti 81% da soli, 19% con altri mezzi. Innesco: inciampo 71%, caduta da un dislivello 13%, rampa 6%, rimbalzo 4%, **senza inciampo 3%**, urto con un altro veicolo 1%. Nel 67% inciampano ruote o gomme (LETTERATURA, DOT HS 809 692).
- Circa 95% inciampati, 5% no. SSF = T/(2h): auto 1,41; SUV 1,17-1,21; pickup 1,18-1,21; monovolume 1,25-1,29; furgoni grandi 1,07-1,11 (LETTERATURA, DOT HS 812 444).
- Quarti di giro: 1 = 16%, 2 = 39-45%, 3 o piu' = 38-40% (809 692).
- Frenata mentre rotola: 0,38-0,50 g, media 0,44 (LETTERATURA, Arndt 2011, 81 prove).
- Cordolo, modello ITRS (https://rosap.ntl.bts.gov/view/dot/30033): auto con carreggiata 1,52 m, cordolo 15 cm: a 20 ft/s (22 km/h) si alza e ricade, critica 22,13 ft/s (**24,3 km/h**). Cade se l'energia di rollio supera m g (R - h). L'altezza del cordolo conta poco.

Ford Expedition circa 2930 kg (MISURATO, prove NHTSA 6954-6963):

| Prova | Velocita' | Esito |
|---|---|---|
| Cordolo | 33,2 km/h | mezzo giro; 226-235 gradi/s; rollio 29-32 a 0,2 s, 78-87 a 0,5 s; 15 g; delta-v 7,1-7,8 m/s in 0,10-0,15 s; salita al piu' 2,4 m/s |
| Cordolo | 33,1 km/h | 3/4 di giro |
| Terra | 49,1 e 48,8 km/h | 1 giro e 3/4, e 2 giri; 2,8-4,5 g |
| Carrello a 23 gradi | 48 km/h | una e' rimasta **in piedi**, una su un fianco, una 2 giri |
| Rampa | 48 km/h | 1/2 e 1/4 di giro |

Explorer sul carrello, 48,3 km/h: 5,4 e circa 9 quarti.

## 3. Il modello proposto

### 3.1 Gomma (4 sostituzioni)
```
Vs = max(|Vx|, |w r|, |Vy|)
mx    = lerp(1.15, 12, clamp((Vs - 0.3)/1.5, 0, 1))      // era Vn
perdita = 1 - slit * clamp((Vs - 8)/40, 0, 1) * ...       // era Vn
if (Vs < 1.5) { k = 1 - Vs/1.5; ... }                     // era Vn < 6
```
La soglia 1,5 conta: con 6 m/s mulo e camoscio cadono ancora dopo un urto lento (simulato: mulo 104 gradi con 6, 10 gradi con 1,5). Il rilassamento (`Vn/T.sx`, `Vn/T.sy`) resta com'e'.

### 3.2 Un solo tempo per tutti
```
ogni passetto h = 1/480:
  per ogni coppia vicina (i<j): calcola UNA forza; +F su i e -F su j, stesso punto, in eF
  per ogni mezzo: muri, pali
  per ogni mezzo sveglio: terreno (ogni 4), passetto (somma eF dopo l'azzeramento, poi eF = 0)
```
Via `forza2()` e `urto()` dai contatti continui. Risultato identico con la lista invertita (provato).

### 3.3 Forza = rigidezza x area di lamiera entrata
In pianta i mezzi sono rettangoli. Si taglia A dentro B (Sutherland-Hodgman) e si hanno area S e centro. L'area contiene gia' profondita' x larghezza: un urto di spigolo esce morbido da solo.
```
B_davanti = 535 m / W    B_dietro = 450 m / W    B_lato = 141 m     [N/m2, m in kg, W in m]
B = Ba Bb / (Ba + Bb)                       // in serie
S cresce:  F = B S ;  Smax = S
S cala:    F = B max(0, Smax - (Smax - S)/e^2)
e(v) = 0.14 + 0.86 exp(-0.76 v)             // v normale al primo contatto, m/s
passivita': lavoro reso <= e^2 * lavoro preso, altrimenti F = 0    // INDISPENSABILE
```
Senza l'ultima riga una prova guadagnava energia (30 -> 70 kJ) quando l'auto girava e cambiava faccia.
- Normale: la faccia con meno penetrazione al primo contatto, **tenuta** finche' F>0. Sempre orizzontale.
- Attrito: f = min(mu F, 25 m_rid v_t), contrario a tutto lo scorrimento, anche verticale. mu 0,45 fra auto, 0,30 muro (STIMA; fonti 0,15-0,3).
- Quota: 0,82 h davanti/dietro, 0,95 h fianco, media dei due (0,82 h da' 0,45 m su ponente, come l'AHOF; 0,95 h e' STIMA).
- Palo: F = K x, K = 390 m davanti e 300 m di lato (tarata sui 12-18 g a 32 km/h, STIMA).
- Ammaccatura visibile: x_max - 0,15 m, mai sotto zero (STIMA: differenza fra dinamico 0,67 e residuo 0,40-0,52).
- Stabilita': in scarico omega h = (23/0,14)/480 = 0,34, limite 2.

### 3.4 Cordolo di lato
Solo se |V_lato| > 1 m/s e > 0,6 |V_avanti|, gradino > 6 cm, fondo ruota sotto lo spigolo. Altrimenti resta la rampa (salire sul marciapiede guidando va bene).
```
trova lo spigolo con 4 bisezioni (solo al primo contatto); g0 della ruota resta quello di prima
F = min(K x, Fm), orizzontale, 3 cm sotto lo spigolo
K = 300 m [N/m] per ruota ;  Fm = 5 m g per ruota ;  oltre Fm lo spigolo si sposta (cerchio e bracci cedono)
scarico: F = K max(0, xmax - (xmax - x)/0.04)
libera quando il fondo ruota supera lo spigolo o si allontana di 5 cm
```
Controllo a mano (blocco rigido): V^2 = 2 g Io (R - h)/(m h^2), R^2 = h^2+(T/2)^2, Io = Ixx + m R^2. Ponente 5,6 m/s, camoscio 4,0: il gioco NON deve cadere sotto questi.

## 4. Il prototipo contro le misure (SIMULATO)

Ferma, colpita al centro del fianco, chi urta non frena:

| Caso | Oggi: v colpita, rollio max | Prototipo: v colpita, rollio max, strada | Vero |
|---|---|---|---|
| ponente in ponente 30 | 11,8 km/h, 6 | 15,8, 5,5, 2,0 m | teoria 17,1 meno gomme |
| ponente in ponente **50** | 20,7, 6,9 | **27,2, 6,0, 5,7 m** | 26,6 km/h (23,8-32,2), 5-10 gradi |
| ponente in ponente 80 | 33,3, 8,6 | 44,8, 6,9, 14,4 m | - |
| squalo in pulce 50 | 25,4, **107** | 34,1, 10,5, 11,2 m | - |
| squalo in pulce 80 | 41,6, **121** | 54,8, 16,4, 27,5 m | - |
| ponente in camoscio 50 | 20,0, **104** | 28,2, 12,9, 7,3 m | - |
| ponente in mulo 50 | 15,0, 26,6 | 23,1, 10,4, 4,2 m | - |
| ponente in mulo 80 | 25,4, 104 | 37,4, **111** | SSF 1,06 |
| ponente in camoscio 80 | 79,3 (falso), 22 | 45,6, **123** | SSF 1,04 |

Restano a terra a 80 km/h solo i due mezzi con SSF 1,04-1,06, piu' bassi della media del loro tipo; non ho una prova vera per dire se e' giusto. Colpite 1,2 m fuori centro girano molto (47-103 gradi e oltre) e non cade nessuna delle 21 combinazioni.

Muro di fronte (ponente): 30 km/h 19,4 g, e 0,14; 56 km/h 36,5 g, e 0,14, muso giu' 2,4 gradi (misurato 41,7 g, 0,146). 8 km/h: 5,1 g, e 0,29.
Muro di striscio a 56 km/h: velocita' lungo il muro tenuta 66% a 45 gradi, 90% a 20; rollio massimo 4,3 e 0,6; il mulo a 45 gradi 4,3 (oggi 103).
Palo di lato 32 km/h: 15 g, rollio 4-7,6 (misurato 12-18 g, 1-13).
Frontale 50+50 uguali: -6,5 e +6,5 km/h (teoria 7).

Cordolo 15 cm, rollio massimo per velocita' di lato:

| m/s | ponente | camoscio | mulo |
|---|---|---|---|
| 4 | 12 | 21 | 16 |
| 5 | 18 | **73 cade** | 32 |
| 6 | 26 | 102 | 102 cade |
| 8 | 87 cade | 116 | 107 |
| 10 | 182 | 370 | 204 |

Mulo a circa 33 km/h: 3/4 di giro, delta-v 7,4 m/s, 24 gradi a 0,1 s e 45 a 0,2 s, 294 gradi/s. Expedition: 1/2-3/4, 7,1-7,8 m/s, 29-32 gradi a 0,2 s, 226-235 gradi/s. **Limite noto: il prototipo ruota circa il 25-45% troppo svelto** e sale fino a 3,1-3,7 m/s a 10 m/s (vero 2,4 a 9,2).

Scivolata di lato in piano: nessuno cade fino a 25 m/s, rollio massimo 11 gradi. Frenata: ponente 0,85-0,95 g, pulce 0,80-0,89, mulo 0,74-0,82; falesia 0,97-1,09 e squalo 1,18-1,32 sono sopra il misurato 0,42-1,08: abbassare il mu o alzare slit e' materia di chi studia le gomme.

Costo in Node, veicoli in fila a contatto: 4 mezzi 0,20 ms, 8 mezzi 0,36 ms per fotogramma, tutto compreso.

## 5. Casi di verifica da mettere in `tools/prova_telaio.mjs`

1. Auto ferma colpita al centro del fianco a 50 km/h da una uguale: v massima 25-30 km/h; rollio <= 10 gradi; imbardata < 15; strada 4-7 m se chi urta non frena. Regola: v = 50 (1+e)/2 = 28,5 meno 0,8 g x durata; poi v^2/(2 x 0,8 g) = 3,7 m piu' la spinta.
2. Quantita' di moto: (finale + impulso delle gomme)/iniziale = 1,00 +- 0,02, e uguale con la lista invertita.
3. Energia totale mai in aumento durante un contatto.
4. Scivolata di lato in piano a 8, 15, 25, 40 m/s: mai oltre 15 gradi, per ogni mezzo.
5. Muro 56 km/h: 34-54 g, v=0 in 63-82 ms, 0,59-0,77 m, e 0,10-0,19.
6. Muro a 45, 20, 10 gradi: rollio < 10; a 20 gradi tiene almeno l'85% della velocita' lungo il muro.
7. Palo di lato 32 km/h: 12-18 g, rollio < 13.
8. Cordolo 15 cm: l'esito non torna mai indietro salendo di velocita'; ponente in piedi a 6 m/s e giu' fra 7 e 9; mulo a 9,2 m/s da 2 a 3 quarti.
9. Mentre rotola perde 0,38-0,50 g (non verificato nel prototipo: oggi attrito lamiera-terra 0,48).

## 6. Modalita' permissiva
Non cambiare gli urti. Basta: soglia Fm del cordolo da 5 a 2 m g, e una coppia di rollio contraria oltre 20 gradi con ruote a terra (STIMA, non provata).

## 7. Quel che manca
- Non entrano qui: www.nhtsa.gov, saemobilus.sae.org, core.ac.uk, jsheld.com, fau.edu. Persi SAE 900366 e 980022 (velocita' dei cordoli).
- CRASH3 di lato e dietro con fonte; attrito misurato fra due auto; auto contro moto o scooter fermo: nessun numero trovato (SAE 2002-01-0551 ha 17 prove a 10-49 mph, letto solo il riassunto).
- Auto contro moto ferma, solo conto (STIMA): m2 180 kg, e 0,14, auto 1400 kg a 50 km/h: moto a 50 x 1,14 x 1400/1580 = 50,5 km/h, auto a 43,5; la moto cade e striscia.
- Il prototipo ha muri a segmento, non le scatole del gioco; non ha provato le moto, le vetture una sopra l'altra, ne' l'ammaccatura visibile. Controlla tutte le coppie: con molto traffico va filtrato per vicinanza.
