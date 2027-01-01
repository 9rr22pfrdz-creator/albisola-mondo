# Massa, baricentro, inerzie e soglia di ribaltamento delle auto

## 0. In breve
1. I numeri di massa, baricentro e inerzia delle auto in `js/telaio_dati.js` sono **gia' vicini al vero**. Non sono la causa dei ribaltamenti facili. Correzioni: pochi cm e 2-20% sulle inerzie.
2. La soglia quasi statica del motore e' giusta: 0,85-0,92 x SSF, come ci si aspetta da molle e gomme (sez. 4).
3. **La causa trovata e' l'attrito di traverso.** In `telaio.js` la gomma misura quanto sta strisciando con `Vn = max(|Vx|, |w r|)`, cioe' solo in avanti. Se l'auto va di lato (urto sul fianco, testacoda, freno a mano) `Vn` vale quasi 0: la gomma viene tenuta a `ro <= 1,15` (presa massima) e in piu' il ramo `Vn < 6` la porta a 1,08 x il massimo. MISURATO nel motore: striscia di lato a **1,01 g** la berlina e **1,44 g** la lampo; vero, asciutto, ruota bloccata: **0,76 +- 0,03 g**.
   Effetto: pulce si ribalta in piano gia' a 7,0 m/s di lato, camoscio 5,0, mulo 6,5, lampo 12,8. Con lo scivolamento corretto: nessuna fino a 45 m/s.
4. I ribaltamenti veri sono quasi tutti "inciampi": 71% dei ribaltamenti a veicolo singolo (NHTSA DOT HS 809 692). Il cordolo deve poter ribaltare, ma sopra la CSV (sez. 5).

## 1. Fonti
| sigla | documento | cosa ne ho preso | natura |
|---|---|---|---|
| LVIPD | NHTSA Light Vehicle Inertial Parameter Database (SAE 1999-01-1336), 204 veicoli 1971-98 con h, SSF, Ixx, Iyy, Izz (41 con Ixz). Letto dai grafici dell'articolo kktse.github.io 2020-10-25 (https://codeload.github.com/kktse/kktse.github.io/tar.gz/refs/heads/main) | `lvipd_inerzie.csv` | MISURATO |
| NCAP | NHTSA LVIPD + prove NCAP 2001-2020, 1270 veicoli: massa, h, SSF, carreggiata media, tetto. Articolo 2022-07-12 dello stesso archivio | `nhtsa_ssf_1270.csv` | MISURATO |
| POLIMI | Politecnico di Milano, World Electric Vehicle Journal 2024, 15(6), 266, https://www.mdpi.com/2032-6653/15/6/266: 41 auto termiche e 18 elettriche europee 1997-2023, banco InTenso+ | formule sez. 2 | MISURATO (aggregato) |
| 809868 | https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/809868 | SSF medi di flotta 2003 | MISURATO |
| 812444 | https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/812444 | SSF medi 2004-2013 | MISURATO |
| 809692 | https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/809692 | come cominciano i ribaltamenti | MISURATO |
| PMC | https://pmc.ncbi.nlm.nih.gov/articles/PMC3217452/ | idem, con feriti MAIS 2-6 | MISURATO |
| CR | pacchetto commonroad-vehicle-models (BSD), parameters_vehicle1-3 | Escort, 320i, Vanagon | LETTERATURA |

I valori NHTSA recenti (NCAP) sono col solo guidatore a bordo. I dati di fatto NHTSA sono pubblici (governo USA); l'archivio kktse non va copiato (testo e grafici), solo i numeri. I CSV li ho ricavati io decodificando i grafici: carreggiata = 2 h SSF, tetto = rapporto x carreggiata.
Non ho letto i testi SAE originali (a pagamento).

## 2. Formule pronte
POLIMI, auto termiche (L lunghezza, W larghezza, H tetto, m massa), errore +-10% nell'80% dei casi, +-15% in quasi tutti:

    Ixx = 0.757 m (W^2 + H^2)/12     (rollio)
    Iyy = 0.823 m (L^2 + H^2)/12     (beccheggio)
    Izz = 0.852 m (L^2 + W^2)/12     (imbardata)
    elettriche: 0.719  0.743  0.769

Regole che ho calcolato io sui dati NHTSA (T carreggiata media, a b distanze dagli assi):

| classe | sqrt(Ixx/m)/T | Izz/(m a b) | Iyy/Izz | Ixz/m (m2) |
|---|---|---|---|---|
| auto (73) | 0,409 +- 0,016 | 1,09 +- 0,08 | 0,955 | 0,051 (10 auto) |
| auto sotto 1000 kg (14) | 0,412 | 1,09 | 0,947 | 0,036 (1 auto) |
| fuoristrada/SUV (56) | 0,417 +- 0,020 | 1,045 | 0,978 | 0,052 (15) |
| furgoni/monovolume (29) | 0,438 +- 0,026 | 0,99 +- 0,10 | 0,983 | 0,085 (7) |

Baricentro in rapporto al tetto, h/H (NCAP, dal 2001): berline 0,376 +- 0,010; due volumi 0,374 +- 0,014; coupe' 0,381; cabrio 0,369; SUV 0,388 +- 0,010; monovolume 0,374; furgoni 0,367 +- 0,018; fuoristrada corti tipo Wrangler/Samurai 0,33-0,40.
Una sola formula: auto h = 0,376 H (errore 17 mm); SUV e furgoni h = 0,385 H (errore 23 mm).

SSF = T/(2h). Medie di flotta: auto 1,41; SUV 1,17 (2003), 1,21 (2013); pick-up 1,18; monovolume 1,24; furgoni passeggeri 1,12. La maggior parte delle auto 1,30-1,50; veicoli alti 1,00-1,30.

## 3. I sette mezzi, riga per riga
### 3a. Auto vere piu' vicine (MISURATO, NCAP/LVIPD)
| auto | kg | h | T | tetto | SSF | Ixx | Iyy | Izz |
|---|---|---|---|---|---|---|---|---|
| Mazda 3 2014 | 1392 | 0,544 | 1,555 | 1,445 | 1,43 | - | - | - |
| VW Golf 2015 | 1400 | 0,549 | 1,532 | 1,441 | 1,40 | - | - | - |
| BMW 325i 1986 | 1251 | 0,533 | 1,398 | 1,372 | 1,31 | 381 | 2011 | 2027 |
| **Fiat 500 2012 (USA)** | 1220 | 0,548 | 1,409 | 1,487 | 1,28 | - | - | - |
| Toyota Yaris 2008 | 1138 | 0,563 | 1,464 | 1,511 | 1,30 | - | - | - |
| Chevrolet Metro 1998 | 879 | 0,534 | 1,373 | 1,401 | 1,29 | 274 | 987 | 1102 |
| BMW 328i coupe' 2010 | 1686 | 0,506 | 1,505 | 1,388 | 1,49 | - | - | - |
| Ford Mustang 2015 | 1685 | 0,515 | 1,624 | 1,365 | 1,58 | - | - | - |
| Scion FR-S (GT86) 2014 | 1351 | 0,463 | 1,534 | 1,281 | 1,66 | - | - | - |
| Toyota MR2 1986 (centrale) | 1071 | 0,508 | 1,440 | 1,232 | 1,42 | 342 | 1280 | 1457 |
| Suzuki Samurai 1988 | 1008 | 0,600 | 1,305 | 1,664 | 1,09 | - | - | - |
| Suzuki Samurai 1988 (carico) | 1229 | 0,679 | 1,308 | - | 0,96 | 358 | 1255 | 1341 |
| Jeep Wrangler 1987 | 1356 | 0,637 | 1,473 | 1,829 | 1,16 | 480 | 1749 | 1800 |
| Jeep Wrangler 2001 | 1661 | 0,657 | 1,482 | 1,805 | 1,13 | - | - | - |
| Ford Transit Connect 2010 | 1657 | 0,691 | 1,531 | 1,972 | 1,11 | - | - | - |
| Ford Transit 150 2015 | 2681 | 0,792 | 1,742 | 2,062 | 1,10 | - | - | - |
| Ford E150 1978 | 2058 | 0,752 | 1,729 | 2,057 | 1,15 | 1294 | 4809 | 4590 |
| Chevrolet Astro 1988 | 1798 | 0,736 | 1,648 | 1,873 | 1,12 | 962 | 3391 | 3413 |

Porsche 911, Lamborghini Huracan, Jimny nuova e Ducato **non sono nelle banche dati**: per loro h e' una STIMA dal rapporto h/H. Carreggiate vere dai listini (via ricerca web, non aperti i documenti originali): 992 1589/1557 mm; Huracan 1668/1620, pesi 42/58 o 43/57 secondo la fonte; Jimny 1395/1405, alta 1725, 1095-1135 kg; Ducato L1H1 1810/1790, alto 2254, 1895 kg; Panda III 4x4 1411/1408.

### 3b. Gioco contro valori consigliati
Consigliato = media fra formula POLIMI e regola NHTSA (STIMA mia, +-10%). m = massa del gioco, da intendere con guidatore gia' a bordo.

| mezzo | m | h gioco -> consigliata | T ant/post gioco -> consigliata | SSF gioco -> cons. | Ixx gioco -> cons. | Iyy | Izz | Ixz | peso davanti |
|---|---|---|---|---|---|---|---|---|---|
| ponente | 1400 | 0,55 -> 0,545 | 1,53/1,54 -> 1,54/1,54 | 1,39 -> 1,41 | 496 -> 520 | 2296 -> 2405 | 2468 -> 2560 | 70 | 0,59 ok |
| pulce | 980 | 0,57 -> 0,56 | 1,37/1,38 -> 1,40/1,40 | 1,21 -> 1,25 | 288 -> 325 | 1155 -> 1180 | 1242 -> 1235 | 45 | 0,62 ok |
| falesia | 1450 | 0,51 -> 0,52 | 1,57/1,58 -> 1,56/1,60 | 1,54 -> 1,52 | 537 -> 550 | 2604 -> 2600 | 2800 -> 2780 | 72 | 0,51 ok |
| lampo | 1500 | 0,47 -> 0,475 | 1,58/1,59 -> 1,59/1,56 | 1,69 -> 1,66 | 562 -> 555 | 1992 -> 2245 | 2141 -> 2430 | 75 | 0,39 ok |
| squalo | 1550 | 0,45 -> 0,44 | 1,67/1,68 -> 1,67/1,62 | 1,86 -> 1,87 | 638 -> 590 | 2410 -> 2355 | 2591 -> 2655 | 75 | 0,42 ok |
| camoscio | 1350 | 0,67 -> 0,64 | 1,39/1,40 -> 1,40/1,41 | 1,04 -> 1,10 | 407 -> 490 | 1861 -> 1870 | 2002 -> 1905 | 67 | 0,53 |
| mulo | 1950 | 0,80 -> 0,77 | 1,70/1,71 -> 1,74/1,72 | 1,07 -> 1,12 | 1295 -> 1060 | 4134 -> 4120 | 4446 -> 4185 | 165 | 0,57 vuoto |

Note. I pesi davanti sono quelli del gioco: confermato da fonte solo squalo (42-43%), gli altri plausibili ma non verificati. Camoscio e mulo sono gli unici con scarti veri: 3 cm di troppo in altezza. Mulo carico (+600 kg di merce a 0,9 m): h sale verso 0,80 e SSF verso 1,08 (STIMA).

Formula per `auto()` (al posto di quella di adesso), c = coefficienti di classe della tabella di sez. 2:

    T = (tf+tr)/2;  L = muso+coda
    Ixx = ( 0.757*m*(W*W+H*H)/12 + m*(cR*T)**2 ) / 2
    Izz = ( 0.852*m*(L*L+W*W)/12 + m*a*b*cZ ) / 2
    Iyy = ( 0.823*m*(L*L+H*H)/12 + m*a*b*cZ*cY ) / 2
    auto: cR .409 cZ 1.09 cY .955;  motore centrale (da MR2, 1 auto): .40 1.03 .90 ; fuoristrada corto .414 1.045 .964;  furgone .43 .99 .98

`datiDi()` (le altre auto del catalogo): oggi eredita `h` dal parente qualunque sia il tetto. Usare `h = 0.376*H` (auto), `0.388*H` (SUV e monovolume alti), `0.35*H` (fuoristrada corti), `0.36*H` (furgoni), e le stesse formule d'inerzia. Un SUV da 1,62 m oggi prende h = 0,67 (SSF circa 1,16 con W 1,82); vero circa 0,63 (1,2-1,26).

Ixz: il motore lo ignora. Vale il 3% di Izz: trascurabile (STIMA), non vale il costo.

## 4. Soglia quasi statica
    rigido:                 ay/g = SSF = T/(2h)
    con molle e gomme:      ay/g = SSF / (1 + Rphi*(1 - hr/h))     Rphi in rad per g, hr = altezza asse di rollio  (Gillespie, Fundamentals of Vehicle Dynamics, cap. 9: LETTERATURA, citata a memoria)
    in piu': la gomma schiacciata e spostata di lato. Regola: 0,85-0,92 x SSF
    manovra brusca: altro 10% in meno per auto, fino a 30% per SUV (stesso testo, a memoria)

Condizione perche' un'auto si ribalti in piano senza inciampare: presa laterale > soglia. Con gomme stradali (0,9-1,0) auto e SUV moderni slittano prima. NHTSA: 8-10% dei ribaltamenti a veicolo singolo e' "non inciampato" (da ricerca web, documento non aperto).

MISURATO nel motore del gioco (spinta laterale crescente al baricentro, gomme che non scivolano; `finale.mjs`):

| mezzo | rollio gradi/g | si staccano le ruote | si ribalta | rapporto con SSF |
|---|---|---|---|---|
| ponente | 5,2 | 1,16 g | 1,21 g | 0,87 |
| pulce | 7,2 | 1,00 | 1,05 | 0,87 |
| falesia | 3,4 | 1,32 | 1,37 | 0,89 |
| lampo | 2,4 | 1,47 | 1,53 | 0,91 |
| squalo | 1,7 | 1,66 | 1,72 | 0,92 |
| camoscio | 9,8 | 0,84 | 0,89 | 0,85 |
| mulo | 6,6 | 0,91 | 0,98 | 0,92 |

Coi valori consigliati: 1,23 / 1,09 / 1,35 / 1,50 / 1,71 / 0,94 / 1,01 g.
Camoscio e' l'unico in cui soglia (0,89) e presa (mu 0,88) si toccano: senza aiuti si ribalta nella prova a uncino gia' a 56 km/h. Con h 0,64 alza le ruote ma resta su. mu max consigliata camoscio 0,85-0,88, mulo 0,85-0,90.

## 5. Inciampo: CSV ed energia
Auto che striscia di lato a v e le due ruote si fermano di colpo contro un cordolo basso:

    d  = sqrt(h^2 + (T/2)^2)
    Io = Ixx + m d^2
    E  = m g (d - h)                         energia per arrivare al punto di equilibrio
    w0 = m v h / Io                          giro subito dopo l'urto
    wc = sqrt(2 E / Io)                      giro che basta per ribaltarsi
    CSV = sqrt( 2 g Io (d - h) / (m h^2) )   velocita' laterale minima
    angolo di equilibrio = atan( (T/2)/h )
    cordolo alto hc: sostituire h con h - hc (anche in d e Io)

E' il minimo teorico (corpo rigido, niente perdite). Nella realta' serve di piu' perche' gomme e ammortizzatori assorbono (NHTSA ESV 24-000153, da ricerca web, non aperto). Fascia da accettare nelle prove: **fra 1,0 e 1,5 x CSV** (il fattore 1,5 e' STIMA mia).

| mezzo (valori consigliati) | SSF | angolo | E (J) | Io | wc rad/s | CSV m/s (km/h) | CSV cordolo 12 cm m/s |
|---|---|---|---|---|---|---|---|
| ponente | 1,41 | 54,7 | 5471 | 1766 | 2,49 | 5,76 (20,7) | 7,5 |
| pulce | 1,25 | 51,3 | 3234 | 1113 | 2,41 | 4,89 (17,6) | 6,3 |
| falesia | 1,52 | 56,7 | 6057 | 1847 | 2,56 | 6,27 (22,6) | 8,3 |
| lampo | 1,66 | 58,9 | 6543 | 1824 | 2,68 | 6,86 (24,7) | 9,4 |
| squalo | 1,87 | 61,9 | 7493 | 1939 | 2,78 | 7,90 (28,4) | 11,2 |
| camoscio | 1,10 | 47,7 | 4110 | 1709 | 2,19 | 4,34 (15,6) | 5,4 |
| mulo | 1,12 | 48,3 | 7424 | 3675 | 2,01 | 4,92 (17,7) | 5,9 |

Come cominciano i ribaltamenti a veicolo singolo (809692, 1998-2001): inciampo 71%, caduta da un bordo 13%, "flip" 6%, rimbalzo 4%, sterzata pura 3%, urto con altro veicolo 1%. Fra tutti i ribaltamenti con feriti MAIS 2-6 (PMC): inciampo 60,3%, urto con altro veicolo 12,5%.
=> un'auto urtata sul fianco su asfalto piano deve quasi sempre **scivolare**, non ribaltarsi.

## 6. Cosa fa il motore oggi e cosa cambia con la correzione
Prova su una copia in `js4/` (patch `patchB.py`); il repo non e' stato toccato.

Correzione in `passetto()`:

    const Vc = Math.hypot(Vn, Vy);      // quanto striscia davvero, anche di lato
    // usare Vc al posto di Vn in: rilassamento ux e uy; mx = lerp(1.15, 12, (V-0.3)/1.5);
    // calo con la velocita' (slit); ramo "sotto 6 m/s"
    // dati gomma auto: cy 1.35 -> 1.5  (di traverso resta il 75% della presa invece dell'87%)

| prova | oggi | copia corretta + valori consigliati | bersaglio |
|---|---|---|---|
| decelerazione di traverso ponente / pulce / lampo / camoscio / mulo | 1,01 / (si ribalta) / 1,44 / (si ribalta) / (si ribalta) g | 0,78 / 0,73 / 1,04 / 0,66 / 0,68 g | 0,76 +- 0,03 gomme normali, asciutto (studio sulla frenata a ruote bloccate, da ricerca web, researchgate 300703447) |
| velocita' laterale che ribalta in piano | pulce 7,0; camoscio 5,0; mulo 6,5; lampo 12,8 m/s | nessuna fino a 45 m/s | nessuna |
| ponente a 58 km/h nel fianco di una ferma, inclinazione massima: pulce | 106 gradi | 9 | resta su |
| idem, mulo | 102 | 39 | resta su |
| idem, camoscio | 113 | 103 | limite: accettabile, e' un SUV alto |
| idem a 29 km/h, pulce / camoscio / mulo | 15 / 18 / 9 | 12 / 15 / 8 | resta su |
| cordolo 12 cm: ponente / pulce / falesia / camoscio / mulo | 9,3 / 4,7 / 11,1 / 3,7 / 5,6 m/s | >25 / 8,2 / >25 / 4,2 / >25 | 1,0-1,5 x CSV |
| guida normale, 5 auto provate (ponente, pulce, lampo, camoscio, mulo): 0-100, 100-0, g a 30 e 60 km/h | - | uguale entro 1-2% | uguale |
| idem, a 100 km/h | - | g da -4% (pulce, camoscio) a +7% (mulo); raggio del camoscio a 60-100 km/h piu' largo del 13-16% | da riguardare |
| ponente a 79 km/h nel fianco: camoscio, mulo | 110 / 103 gradi | 108 / 102: si ribaltano ancora | plausibile a quella velocita' |

Limite: il cordolo non e' ancora giusto. Oggi camoscio e pulce sono al minimo teorico o sotto; dopo la correzione la ruota "sale" sul cordolo e certe auto non inciampano mai. Il gradino e' letto come una rampa (pendenza fino a 0,6), manca il fianco della ruota che batte sullo spigolo. Consiglio (STIMA, da tarare con la tabella CSV): se il gradino di lato e' > 5 cm e la ruota ci va contro di traverso, forza orizzontale F = k s all'altezza min(gradino, 0,10 m), k circa 2,5e5 N/m per ruota, tetto circa 5 volte il peso statico della ruota, e non far salire la ruota finche' la velocita' laterale e' sotto 1 m/s.

## 7. Prove di verifica da mettere in tools/
1. Spinta laterale al baricentro, mu 4: ribaltamento fra 0,83 e 0,94 x SSF.
2. In piano, velocita' laterale 5-30 m/s, freno premuto: decelerazione 0,70-0,80 g (mu 1,0), nessun ribaltamento; lampo e squalo 0,95-1,1.
3. Cordolo 15 cm, auto di traverso: sotto 1,0 x CSV non si ribalta, sopra 1,5 x CSV(cordolo) si'.
4. Uncino (sterzo pieno da una parte e dall'altra) a 56-80 km/h: nessuna auto si ribalta; camoscio e mulo possono alzare due ruote senza aiuti.
5. Urto nel fianco a 30 e 58 km/h di berlina contro ogni mezzo: inclinazione < 20 gradi a 30 km/h; a 58 km/h solo camoscio puo' ribaltarsi.
6. Auto inclinata e lasciata: torna su se sotto l'angolo di equilibrio meno circa 5 gradi, cade se sopra.

## 8. Modo permissivo
Non toccare h o inerzie: togliere realismo in un posto solo. Abbassare `h` solo nel calcolo del momento di rollio delle forze laterali (per esempio x 0,8) o aggiungere un momento raddrizzante oltre 15 gradi di rollio. Il resto della guida resta vero.

## 9. Moto
Numeri di massa e h per le cinque moto: non trattati qui a fondo, nessuna misura trovata in questa ricerca.

## 10. Mancano
- Testi SAE 1999-01-1336, 2021-01-0970, 750461 (a pagamento): non letti.
- h misurata di 911, Huracan, Jimny 2018, Ducato, Panda: non trovata.
- Bloccati: downloads.regulations.gov (relazioni NCAP annuali), pagine PDF di www.nhtsa.gov (403: prova a uncino, fasi IV-VI), www-esv.nhtsa.dot.gov, www.automobile-catalog.com (403).
- Velocita' di ribaltamento misurate contro cordoli veri: non trovate.
