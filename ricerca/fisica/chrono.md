# Simulatore di riferimento (Project Chrono) contro js/telaio.js

Etichette: **MISURATO** = uscito da una simulazione fatta qui (Chrono o nostro modello), non da un'auto vera. **LETTERATURA** = da fonte citata. **STIMA** = mia.
Nessun file del repo e' stato modificato; le correzioni sono provate in una copia, `telaio_fix.js`, in questa cartella.

## 1. Che cosa dice, in breve
1. **Su asfalto piano il nostro modello NON si ribalta troppo.** 32 fishhook (4 veicoli, 56-80 km/h, mu nominale e 1,0): 0 ribaltamenti in Chrono, 0 da noi. Anche le 7 auto del gioco non alzano mai due ruote.
2. **Negli urti fra veicoli c'e' un errore di programma**: la quantita' di moto non si conserva (sez. 3). Il colpito prende +58% di velocita' e scivola circa 6 volte piu' lontano.
3. **Manca l'attrito verticale fra le due carrozzerie.** In Chrono, tolto quello, la BMW che arrivava a 7,0 gradi si ribalta (99,7).
4. Con tre correzioni (spinta uguale e contraria, quota della sovrapposizione, attrito verticale) gli urti delle auto del gioco che finiscono ribaltati passano da **8 a 2 su 63** (restano 2 del mulo a 80 km/h). Scarto sulla velocita' presa: da 58% a 2%.
5. **Cordolo di fianco: NON risolto.** Due correzioni provate, nessuna migliora. E il riferimento stesso dipende dalla rigidezza di contatto che ho dovuto supporre.
6. Cordolo preso di muso: carico sulla ruota circa 3 volte quello di Chrono.

## 2. Veicoli di riferimento (MISURATO al banco in Chrono; modelli BSD-3, github.com/projectchrono/chrono)
| | m kg | h m | passo | carr. | SSF | Ixx/Iyy/Izz | rollio kNm/rad | centro rollio ant/post |
|---|---|---|---|---|---|---|---|---|
| bmw E90 | 1910 | .510 | 2.776 | 1.50 | 1.47 | 820/3425/3870 | 137 | .16/.13 |
| uaz | 2858 | .607 | 2.30 | 1.465 | 1.21 | 1014/3401/3669 | 67.7 | .41/.41 |
| van (VW T2) | 2611 | .588 | 2.40 | 1.395/1.455 | 1.21 | 920/3021/3246 | 166 | .81 (inaffidabile)/.20 |
| hmmwv | 2573 | .734 | 3.378 | 1.819 | 1.24 | 1435/4363/5218 | 281 | .30/.41 |

Nessuno e' basso di SSF come camoscio (1,04) e mulo (1,06): per quelli il riferimento diretto manca.

## 3. Urti fra veicoli
Blocco rigido 1400 kg contro la fiancata, auto ferma frenata. Valori Chrono / gioco com'e' / corretto (MISURATO):
| prova | grandezza | bmw | uaz | van | hmmwv |
|---|---|---|---|---|---|
| 30 km/h, q .5 | dv km/h | 12.5/19.5/11.6 | 9.4/14.8/9.3 | 9.9/15.7/9.6 | 9.7/15.9/9.8 |
| 50 km/h, q .5 | dv km/h | 21.2/32.4/20.4 | 16.2/24.9/15.9 | 16.8/26.2/16.8 | 16.4/27.5/17.1 |
| 50 km/h, q .5 | spostamento m | 2.43/9.26/2.76 | 1.38/7.38/1.96 | 1.72/9.52/2.30 | 1.40/8.06/2.22 |
| 50 km/h, q .8 | rollio max gradi | 7.0/4.2/12.5 | 11.3/4.1/9.8 | 7.4/6.8/10.0 | 16.3/4.8/3.3 |

Nota: a quota 0,8 il gioco "com'e'" rolla poco anche perche' applica la spinta sempre in basso, non perche' sia giusto. hmmwv corretto rolla troppo poco (3.3 contro 16.3).
Media |scarto| sui 16 urti: dv 58% -> 2%; spostamento 506% -> 39%; rollio massimo 42% -> 43% (**non migliora**); picco di g 62% -> 75% (confronto poco utile: il blocco di Chrono e' rigido, la nostra lamiera cede).

### Causa 1, l'errore (MISURATO + letto nel codice)
`contro()` viene chiamata nei due sensi nello stesso passo di `this`. In `cede()` chi spinge usa `this.forza()` (accumulatore) e l'altro `forza2()` (impulso subito). Quando `this` e' l'altro veicolo (`o.contro(this,h)`), la sua `forza()` finisce in un accumulatore che `o` azzera all'inizio del proprio passo: **la reazione si perde**. Ponente contro ponente a 50 km/h, somma delle velocita' dopo 79 ms (dovrebbe restare poco sotto 50, per l'attrito delle gomme): 79,6 oppure 40,7 a seconda di chi ha l'id piu' basso. Corretto: 48,3 e 48,2, l'ordine non conta piu'.

### Causa 2, attrito verticale (controprova in Chrono, `attrito0.py`, 50 km/h a quota 0,8)
| | attrito 0,4 | attrito 0 |
|---|---|---|
| bmw | 7.0 | **99.7 ribalta** |
| uaz | 11.3 | 17.7 |
| van | 7.4 | 22.3 |

### Formula (in `cede`, solo se `altro`)
```
q  = meta' della sovrapposizione di [y0, y0 + 0.55 (H - y0)] dei due veicoli (se vuota: media delle quote dei baricentri)
vy = velocita' verticale relativa nel punto (X,q,Z)
Gy = -clamp(vy * min(m1,m2) * 100, -0.4 F, +0.4 F)
this.urto (X,q,Z,  Gx h,  Gy h,  Gz h)      // impulso subito, NON forza()
altro.urto(X,q,Z, -Gx h, -Gy h, -Gz h)
```
0,4 e' l'attrito usato anche in Chrono (STIMA, ordine di grandezza lamiera su lamiera). 100 1/s approssima l'incollaggio: con 14 bmw e uaz a quota 0,8 si ribaltano (110 e 100 gradi), con 40 no (21 e 12), con 100 no (12,5 e 9,8). 0,55 e' una STIMA.
L'ordine conta: la sola causa 1 corretta lascia ribaltamenti (mulo, camoscio, pulce); serve anche l'attrito.

## 4. Cordolo di fianco (15 cm): il punto aperto
Ribaltamenti su 6 velocita' (15-50 km/h) per 4 veicoli, MISURATO:
| | Chrono morbido 1,2e5 N/m | Chrono duro 8e5 N/m | gioco |
|---|---|---|---|
| totale | 2/24 | 10/24 | 8/24 |
| bmw | mai | 30, 40 | 30, 40, 50 |
| uaz | mai | 25, 30, 50 | mai |
| van | 25, 30 | 25, 30, 40 | 25, 30, 40, 50 |
| hmmwv | mai | 25, 30 | 20 |

Il gioco sta dentro la forbice, tranne bmw e van a 50 km/h (Chrono scavalca il gradino in tutti e due i casi) e hmmwv a 20. Quindi: **non e' dimostrato che li' ci ribaltiamo troppo**; lo e' solo a velocita' alta.
Formula della velocita' critica di inciampo: `v = sqrt(2 Io dE)/(m h)`, `dE = m g (sqrt(h^2+(T/2)^2) - h)`, `Io = Ixx + m(h^2+(T/2)^2)`; bmw 22 km/h (calcolo mio). LETTERATURA: un abstract (SAE 900366, doi 10.4271/900366, visto solo nel riassunto di una ricerca, testo non letto) dice che questi metodi danno velocita' irrealisticamente basse, e un sunto secondario che 2 prove su 5 contro cordolo finirono in ribaltamento, intorno a 47-49 (unita' non confermata).
Provato e scartato, ribaltamenti di fianco delle 7 auto del gioco: com'e' 11; alzata della ruota limitata (`PM=.05`) 13; muretto laterale sulla gomma + limite 22.

## 5. Cordolo di muso e obliquo
N massimo sulla ruota (kN), Chrono / gioco: 30 km/h a 90 gradi bmw 24/51, uaz 22/58, van 9/34, hmmwv 18/56. Media |scarto|: N +209%, decelerazione +191%, altezza salita 19%. Nessun ribaltamento in nessuno dei due.
Limitare la compressione della gomma sul gradino a 5 cm (`r.g0 <= quota mozzo - raggio + 0.05`) abbassa bmw a 39 kN e van a 24, ma alza i ribaltamenti di fianco: da usare solo se il gradino arriva da davanti (non provato). Chrono qui usa TMeasy con inviluppo: il suo picco e' a sua volta un modello.

## 6. Guida su asfalto: gia' vicina
Media |scarto| gioco-Chrono, 4 veicoli: ay max in curva 5%; ay max fishhook 8%; rollio per g 16%; trasferimento di carico 14%; rollio max fishhook 26%; tempo 0-100 1%.
bmw: ay max .929/.879 g; rollio 3.54/3.94 gradi/g; imbardata a gradino t90 .42/.35 s; ay t90 .56/.49 s; rollio t90 .66/.53 s (noi 15-20% piu' pronti).
Scarti grossi:
- **Sottosterzo**, gradi/g Chrono/noi: bmw .08/-.02, uaz 1.36/.35, van 2.71/1.40, hmmwv .17/.11. Manca la sterzata indotta dalla sospensione. Proposta: `del_ruota += e * rollio`, con e = (differenza)/(rollio per g): uaz .16, van .29, bmw .03, hmmwv .02 gradi/grado (STIMA derivata, non provata).
- uaz, colpo di sterzo: imbardata 20.5 contro 12.2 gradi/s (stessa causa probabile).
- Frenata da 100 con ABS: bmw 33.8/38.6 m, van 41.5/49.7, uaz 57.4/57.6, hmmwv 46.2/44.5.
- Beccheggio in frenata: il confronto (+76%) e' fatto con `anti=0`, quindi **non** e' un difetto delle auto del gioco. Con i loro valori veri: ponente 2.19, pulce 2.96, camoscio 3.21, mulo 2.26, falesia 1.53, lampo 1.43, squalo .97 gradi/g; Chrono .65-4.7. Nessun cambio necessario.

## 7. Gomme (TMeasy di Chrono rifatte con la nostra `curva`; MISURATO)
| | mu | sens | ap | cy | ry |
|---|---|---|---|---|---|
| bmw ant | 1.032 | .176 | .124 | 1.62 | 2.77 |
| bmw post | 1.035 | .174 | .124 | 1.60 | 2.63 |
| gioco oggi | 1.04 | .11 | .14 | 1.35 | 2.35 |

Longitudinale bmw: kp .110-.118, cx 1.54-1.55, rx 2.9-3.0. Errore del fit .044-.050 (con le nostre forme attuali .09). Picco laterale/N a 0,3/1/1,5/2 volte il carico: 1.18/1.05/.96/.87. Altri veicoli in `dati/gomme.json`. Da provare sulle auto sportive; non provato sulle auto del gioco.

## 8. Costo
Modello corretto 0,0114 ms a fotogramma contro 0,0114 (Node, questa macchina, auto sola su piano, senza urti). Il costo durante un urto non e' stato misurato.

## 9. Ipotesi smentite
- "Il sollevamento da centro di rollio alto fa ribaltare la uaz": messa la spinta come coppia pura, il rollio resta 101 gradi.
- "Basta alzare la quota della spinta": da sola sposta i casi (camoscio e pulce si ribaltano gia' a 30), non li toglie.

## 10. Limiti
- Chrono e' un riferimento simulato, non una misura su strada. Molla posteriore BMW (10,7 kN/m) sospetta; gomme del van sovraccariche; "Sedan" e "Audi" di Chrono scartate (inerzie irreali), Nissan Patrol scartata (a fondo corsa).
- TMeasy usata senza rilassamento ne' camber; aerodinamica zero. Rigidezza del cordolo supposta, due estremi.
- Nelle prove nostre lo sterzo e' quello vero delle ruote misurato in Chrono; massa e sospensioni quelle di Chrono, non quelle delle auto del gioco.
- Smorzatori nostri tarati sul rilascio di Chrono: smorzamento medio bmw .75, uaz .40, van 1.55, hmmwv .45.
- Le moto non sono trattate qui.

## 11. Rifare tutto
`bash lancia.sh` (Chrono circa 40 minuti stimati, poi confronto e tabella). La seconda meta' dello script e' stata eseguita a pezzi, non in un colpo solo. Curve: `dati/<veicolo>_<prova>.csv` e `dati/nostro_<veicolo>_<prova>.csv` (100 Hz); scarti completi in `dati/scarti.csv`. Variabili per `telaio_fix.js`: `FIX=1 FV=.4 FK=100 QL= PM=`.
