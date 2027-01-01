# Come si fa sentire viva una moto (levetta, pilota, camera)

Legenda: **[M]** misurato (da altri su moto/persone vere, o da me sul codice: «M-codice»), **[L]** letteratura, norma o dato pubblicato, **[S]** stima mia da provare guidando.
**[R]** = letto solo nell'estratto del motore di ricerca: la pagina era bloccata, quindi il contesto non l'ho verificato.
Nessun file del repo è stato modificato. Prototipi e sonde in `src/` (usano i file del gioco in sola lettura).

## 0. Diagnosi: perché oggi sembra un paletto
Misure M-codice su `js/telaio_moto.js`, valori di partenza (`src/sonda.mjs`, `src/asse.mjs`).

| Causa | Che cosa succede adesso | Dove |
|---|---|---|
| **Rollio quasi a velocità costante** | A 90 km/h, levetta a fondo: 67-89 gradi/s ininterrotti da 0,15 a 0,60 s. A 50 km/h: 95 gradi/s di picco, sopra il 90% del picco per 0,27 s in andata e 0,35 s al ritorno. Al ritorno a 90 km/h è un piano a 78-91 gradi/s. È il profilo di un servo | `rate` dentro `pd = min(er*k0, sqrt(2*A2*er), rate)` |
| **Inseguimento quasi perfetto** | Errore di piega corretto con 130 e 20, cioè frequenza propria 11,4 rad/s e smorzamento 0,88, più l'accelerazione data in anticipo e fino a 26 rad/s2. Buche, gas e presa non si vedono nel rollio: un colpo di 34 gradi/s diventa 1,1 gradi e sparisce in 0,3 s | `pp = ar + ...*130 + ...*20` |
| **La spinta invisibile (`contro` 0,65)** | La moto accelera di lato prima di essere piegata: a 90 km/h 0,41 g con 3 gradi di piega. Una moto a 3 gradi ne regge 0,05. Dopo 0,35 s a terra le ruote sono uscite di 5 cm soli mentre il baricentro è già entrato di 11 | `K = max(Q.contro, len)` |
| **Il manubrio è fuso nel corpo** | In `vehicles.js` (ramo `P.two`) il gruppo `steer` contiene solo la ruota. Forcella, parafango, piastre, manopole e mani non girano | `js/bikes.js`, `js/vehicles.js` |
| **La forcella non si accorcia** | La ruota si muove di `r.s` in verticale; gli steli sono geometria fissa. L'asse di sterzo della ruota è verticale (`rotation.y`), non inclinato | `disegna()` in `strada.js` |
| **Il pilota non ha inerzia** | Le pose sono filtri del primo ordine su piega e levetta: niente accelerazione di rollio, niente sobbalzi, niente rimbalzo | `js/pilota.js` |
| **La camera è inchiodata** | La moto sta sempre al centro dello schermo, distanza e posizione laterale non cedono; il rollio è il 16% della piega con ritardo di 0,14 s. Lo schermo fa da perno | `inquadra()` in `strada.js` |

Da salvare: le sospensioni fisiche si muovono già (il davanti affonda di 5-6 cm entrando in piega a 1,1-1,2 g); testa e busto del pilota sono già separati. Il modello **non** è in piedi sul pavimento: il difetto sta nella forma del moto e in ciò che non si muove.
Nota: sotto i 75 km/h `PILOTA.dritto = 0.85` tiene il busto quasi verticale mentre la moto gli ruota sotto. Accentua l'effetto, ma il file dice che l'ha **scelto l'utente il 31-12-2026**: proporglielo, non cambiarlo di nascosto.

### L'asse di rollio apparente (misura da mettere nelle prove)
y* = altezza del punto della moto che non si è spostato di lato dall'inizio della manovra:
```
g = spostamento laterale del baricentro; c = g - h*sin(piega);  y* = h * (-c) / (g - c)
```
Spinta pura della gomma a terra: il punto fermo sta **sopra** il baricentro, di I/(m*h) (centro di percussione; per la naked 0,075/0,53 = 0,14 m). Coppia pura: sta nel baricentro. y* = 0: palo piantato a terra. y* negativo: peggio.

| naked 90 km/h, levetta 0,6 | y* a 0,10 s | a 0,20 s | a 0,30 s | a 0,40 s | ruote a terra a 0,30 s |
|---|---|---|---|---|---|
| contro 1 | 0,41 | 0,29 | 0,12 | -0,12 | 3 cm fuori |
| **contro 0,65 (oggi)** | 0,46 | 0,37 | 0,24 | 0,04 | 6 cm fuori |
| contro 0,15 | 0,53 | 0,48 | 0,40 | 0,27 | 10 cm fuori |
| contro 0 | 0,55 | 0,51 | 0,45 | 0,33 | 12 cm fuori |

Dopo mezzo secondo y* scende comunque, perché la moto sta davvero curvando. Va confrontato **a pari piega**, non a pari tempo. Con la taratura Media della sezione 3, naked a 90 km/h:

| | y* a circa 5 gradi | a circa 8 gradi | accelerazione laterale a 3 gradi (levetta a fondo) |
|---|---|---|---|
| Oggi (contro 0,65) | 0,42 (4 gradi) | 0,37 | **0,41 g** |
| Media, contro 0,20 | 0,39 | 0,35 | 0,22 g |
| **Media, contro 0,10** | 0,44 | 0,40 | 0,15 g |
| Media, contro 0 | 0,49 | 0,46 | 0,08 g |

Quindi: `contro` è la leva che conta; un rollio più dolce da solo **abbassa** y*, e cambiare solo la corsa della piega non cura il palo. Abbassando `contro` la moto si piega con gli stessi tempi; arriva un po' dopo la curva. **Obiettivo [S]: y* >= 0,40 m fino a 8 gradi di piega e accelerazione laterale <= 0,15 g a 3 gradi.**

## 1. Che cosa fanno gli altri
| Gioco o codice | Che cosa si sa | Fonte |
|---|---|---|
| MotoGP 26 (Milestone), fisica «Pro» | La levetta muove **il pilota**, il peso si sposta prima e la moto segue. Prima era la moto a seguire la levetta e il pilota era animazione. In «Arcade» il sistema vecchio resta | traxion.gg, wccftech.com [L][R] |
| MotoGP 18 (Caletti) | «you're telling the game that your rider, not your bike, wants to lean». Pose separate per ginocchia, torso, parte alta, testa, diverse in ogni fase della curva | motorsportmagazine.com [L][R] |
| MotoGP 21, critica | Animazioni da posa a posa che ogni piccolo comando interrompe e inverte: pilota a scatti. Da evitare: servono molle continue, non clip | racesimcentral.net [L][R] |
| TT Isle of Man 2 | Prima la fisica più vera possibile, poi gli aiuti. Effetto giroscopico e sbacchettamenti come avviso | gamespew.com, cyclenews.com [L][R] |
| TT Isle of Man 3 | Lodato perché il corpo del pilota fluttua di continuo e si vede che sono due cose; criticato perché lento a entrare | hardcoregamer.com, Steam [L][R] |
| MX vs ATV Reflex | Una levetta alla moto, una al corpo. Critica: il pilota a volte resta bloccato in piega | gameinformer.com [L][R] |
| MX Bikes | **Direct Lean**: 0 = lasciando la levetta la piega resta, 100 = torna su subito; l'uso tipico va da 10 a 50, un utente dice 27. Zona morta dal 5% al 15-20% consigliato a chi ha pad imprecisi | Steam guide 1886587670 e 2072533821 [L][R] |
| GP Bikes (autore) | Su una moto vera non c'è un comando «piega» indipendente: le alternative sono sterzo in angolo o **in coppia** | forum.piboso.com [L][R] |
| GTA V | Piega massima: Bati 38, Akuma 42, Sanchez 40 gradi. Animazione piena del pilota a 38. Ritorno 0,16 / 0,16 / 0,10. Nessun amplificatore di levetta (1) | gtacars.net; significati in gtamods.com [L][R] |
| Trials HD | 6 mesi di taratura della sola moto | destructoid.com [L][R] |
| Lonely Mountains | Provata la simulazione, cadeva sempre; passati a una fisica finta | gamedeveloper.com [L][R] |
| Road Redemption | Dichiara di fingere la gomma | roadredemption.com [L][R] |

Non ho trovato conferenze GDC sulla guida delle moto, né valori pubblicati da Milestone, Rockstar, Bend, United Front o KT su filtri e camera.

### Jolt MotorcycleController (MIT, letto per intero)
`raw.githubusercontent.com/jrouwe/JoltPhysics/master/Jolt/Physics/Vehicle/MotorcycleController.{h,cpp}` e `Samples/Tests/Vehicle/MotorcycleTest.cpp`. L'intestazione stessa avverte che servono molti aggiustamenti.
1. Levetta -> **angolo di sterzo**, limitato: `sterzo_max = asin(passo * tan(piega_max) * g / (v^2 * cos(caster)))`.
2. Piega bersaglio = direzione della somma delle **forze vere** del suolo sulle ruote (normale + laterale), filtrata 0,8/0,2 a passo e limitata a 45 gradi. La piega è una conseguenza, non un comando.
3. Coppia di rollio: `5000*errore - 1000*velocità` (integrale 0 di partenza), solo con tutte e due le ruote a terra.
4. **Il pezzo utile a noi**: dopo la coppia aggiunge un impulso al baricentro che annulla in media lo spostamento dei contatti (`-massa * media(dw x r)`). Serve a stabilizzare, ma fa ruotare la moto **attorno a terra**: è proprio l'effetto palo. Da NON copiare.
5. Freno ridotto in piega `(1 - sin(piega))^2`; tastiera a rampa 4/s. Esempio: 240 kg, passo 1,5 m, caster 30 gradi, molle 1,5 Hz davanti e 2,0 dietro, freni 500/250 Nm.

Il nostro modello è già più ricco. Da Jolt prendere solo l'idea 2 come controllo di plausibilità.
Godot «Simple Motorcycle Physics» è dichiarato MIT nella libreria di Godot, ma il sorgente non l'ho raggiunto. «ArcadeVehiclesPhysics» (Unity): licenza non trovata, non usare.

## 2. Numeri di riferimento
| Che cosa | Valore | Fonte | Tipo |
|---|---|---|---|
| Ritardo sterzo -> inizio rollio, slalom circa 80 km/h | circa 350 ms | Biral 2003, citato in flore.unifi.it (2019) | M [R] |
| Idem, cambio corsia | circa 200 ms | Cossalter e Sadauckas 2006, citazione | M [R] |
| Slalom 14 m a 13,5 m/s: rollio in ritardo sulla coppia di sterzo | circa 90 gradi di fase | Cossalter, modello multicorpo | L [R] |
| Cambio corsia d'emergenza automatico su moto vera | piega 25-35 gradi, rollio 50 gradi/s (bersaglio) | pubmed 42526024 | L [R] |
| Transitorio sinistra-destra in uno studio sul simulatore | circa 100 gradi/s, contesto incerto | researchgate 317737182 | L [R] |
| Piega scelta in curva, 213 motociclisti | 24-30 gradi i più | ifz 2018 Everyday Lean Angles | M [R] |
| Filtro neuromuscolare del pilota (bici) | secondo ordine, 30 rad/s, smorzamento 0,707; modo chiuso attorno a 10 rad/s | moorepants.github.io/dissertation/control.html (letto) | L |
| Frequenza d'incrocio del compito esterno | 2,0 rad/s | Hess, Moore, Hubbard 2012 | L [R] |
| Busto passivo in rollio | 0,8-1,5 Hz, smorzamento 0,1-0,3 | Cossalter, Lot, Massaro, Motorcycle Dynamics, cap. 1 | L [R] |
| Busto passivo di lato | 3,5-4,0 Hz, smorzamento 0,3-0,6 | idem | L [R] |
| Corpo seduto in verticale | risonanza 4-6 Hz | doi 10.3390/vibration5040051 | M [R] |
| Spostamento laterale del baricentro del SOLO pilota sporgendosi, da fermo | 250-257 mm in un pilota, «circa 200 mm» in generale | mdpi.com/2624-8921/8/3/52 (letto) | M |
| Sguardo prima della curva (auto) | 1-2 s; lo sterzo segue lo sguardo di 0,8 s | Land e Lee 1994 | M [R] |
| Rollio visivo nei simulatori | guadagni provati 0 / 0,2 / 0,4; altrove 0,5; lasciando scegliere, fino a circa 1,0 con rollio fisico | Lobjois 2016; Shahar 2014 in Grottoli 2023 | L [R] |
| Malessere col rollio visivo | uno studio dice sì a chi lo vuole grande, un altro no fino a 0,4 | Lobjois 2016 | L [R], **fonti discordi** |
| Zona morta di fabbrica Xbox, levetta sinistra | 7849/32767 = 24% | XInput | L [R] |
| Posizione del corpo | si prepara **prima** della curva, movimenti grandi fuori dalla curva | Lee Parks, da riassunti di allievi | L [R] |

Le medie di rollio della Virginia Tech (2-4 gradi/s) sono medie per tratti e non valgono come picco: **non usarle** come limite.

## 3. Dalla levetta alla piega
### 3.1 Levetta
```
r = |(x,y)|;  m = clamp((r - zm)/(zs - zm), 0, 1);  a = m * |x|/r;     // pad: zm 0.10, zs 0.95
f = segno(x) * (0.45*a + 0.55*a^2.9)                                    // la curva di oggi: va bene, tenerla
```
| Comando | Zona morta | Fine corsa | Curva | Rampa |
|---|---|---|---|---|
| Pad | 0,10 radiale, regolabile 0-0,25 (oggi 0,07 per asse: un pad usato può derivare) | 0,95 | 0,45 / 2,9 | nessuna |
| Tocco | 4 px su 62 | 62 px | 0,55 / 2,6 | 20 rad/s |
| Tastiera | - | - | lineare | su 2,6/s, giù 5,7/s, passando dall'altra parte 7/s |

Valori **[S]** tranne dove c'è la fonte. Il filtro a 30/s su `this.s` resta: 33 ms. Tocchi di tastiera oggi (M-codice, 50 km/h): 0,1 s = 2,1 gradi; 0,2 s = 8,3; 0,4 s = 31,2. Buoni: conservarli. Col prototipo «Media» diventano 1,7 / 6,9 / 25,6.

### 3.2 Corsa della piega: molla satura, non velocità tagliata (PROVATA)
Sostituisce `k0, rate, A1, A2, pd, ar` e i due guadagni. Codice completo in `src/moto2.js`.
```
w0 = lerp(w_lento, w_forte, sst(8,45,v)) + 2.5*ag        // rad/s
pM = lerp(p_lento, p_forte, sst(12,50,v)) + 0.6*ag       // rad/s, limite morbido
vd = pM * tanh( er*w0/(2*z) / pM )                       // velocità voluta
a1 = aL*(1+ag) * tanh( 2*z*w0*(vd - pr) / (aL*(1+ag)) )  // spinta dei muscoli, limitata
ar += (a1 - ar) * min(1, h*nm)                           // ritardo neuromuscolare
pr += ar*h;  fr_ += pr*h
pp = clamp(ar + (fr_ - phi)*k + (pr - p)*c, -26, 26)
```
`ag`, `er`, `qv` come oggi (w0, pM e aL si moltiplicano per `qv`).

| Taratura | w0 lento/forte | z | pM lento/forte | aL | nm | k | c | contro |
|---|---|---|---|---|---|---|---|---|
| **Reale** | 5,5 / 3,8 | 0,85 | 1,3 / 0,95 | 14 | 30 | 45 | 11 | **0,10** |
| **Media (consigliata)** | 7 / 4,5 | 0,80 | 1,7 / 1,2 | 18 | 35 | 60 | 12,5 | **0,10** |
| **Pronta** | 8 / 5 | 0,80 | 2,2 / 1,6 | 20 | 35 | 60 | 12,5 | 0,20 |

Risultati M-codice sulla naked (contro 0,20; per la Media ho rifatto a 0,10 e a 0 e i tempi di piega non cambiano):

| | Oggi | Reale | Media | Pronta |
|---|---|---|---|---|
| 50 km/h, mezza levetta: picco gradi/s | 68 | 39 | 50 | 58 |
| idem, tempo al 90% della piega | 0,43 s | 0,72 | 0,57 | 0,50 |
| 90 km/h, mezza levetta: picco | 60 | 33 | 42 | 48 |
| 90 km/h, a fondo: picco | 89 | 61 | 78 | 97 |
| idem, tempo al 90% | 0,68 s | 0,98 | 0,85 | 0,73 |
| 10% della piega, 90 km/h a fondo | 0,15 s | 0,23 | 0,20 | 0,18 |
| colpo di 34 gradi/s: piega massima | 1,1 gradi | non provata | 1,8 | 1,8 |

A mezza levetta il picco dura 0,13-0,18 s: il profilo diventa una campana. A fondo nella Reale resta un tratto lungo vicino al picco (0,37-0,43 s), perché il limite morbido lavora: il limite duro è sparito, il piano no. La Pronta a fondo è più nervosa di oggi.
Prove del repo (slalom, esse veloce, freno in curva, gas in curva): con contro 0,20 e 0,10 **nessuna caduta** nelle tre tarature sui cinque mezzi (scooter: solo le prove possibili alla sua velocità). Con contro 0 una caduta: sportiva, taratura Reale, freno a fondo in curva (`src/cadute.mjs`, `src/cadute0.mjs`). Per questo consiglio 0,10 e non 0. Le prove impennata e stoppie sulla naked finiscono come prima; sugli altri mezzi non le ho confrontate. Le prove di guida automatica sulla mappa (`prova_giro.mjs`) **non** le ho fatte. Costo invariato: 0,04-0,07 ms a fotogramma.

### 3.3 In coppia, non in posizione
Il cambio di sostanza è rendere cedevole l'inseguimento: k da 130 a 45-60 (7-8 rad/s). L'errore resta visibile e la strada si sente. Per la modalità «Simulazione piena»:
```
Tm = Ks*(piega_voluta - phi) - Kd*p         // coppia che la mano chiede, in Nm
Tm = limite * tanh(Tm/limite);  T'' = 30^2*(Tm - T) - 2*0.707*30*T'
I_sterzo * del'' = T + T_allineamento - smorzatore*del' - T_giroscopica
```
I valori di Ks, Kd, limite e inerzia dello sterzo spettano agli studi di dinamica: qui **non** li ho misurati.
Il ritardo vero di 200-350 ms fra sterzo e rollio a un pad sembrerebbe lentezza. Il rimedio è la sezione 4: pilota e manubrio si muovono subito, la moto dopo.

### 3.4 Limiti e ritorno al centro
- Tenere i limiti di oggi: piega massima del mezzo, presa, quota consumata da gas e freno.
- Carico: moltiplicare `aL` per `clamp(N/(m*g), 0.3, 1.2)`. In cima a un dosso la moto deve rispondere meno, in compressione di più [S].
- Centro: 1 = torna su da sola (oggi). Opzione «Tieni la piega» = 1 - Direct Lean, da 0 a 0,7: `ay_voluta = lerp(levetta, piega attuale, tieni * (1-|levetta|))` con rientro lento. Di partenza 0; 0,25 per chi vuole la simulazione [S].
- Il rientro è più veloce della discesa anche nella realtà percepita: `torna` 1,0-1,15 [S].

## 4. Il pilota
Prototipo: `src/molle.js`, 0,6 microsecondi a fotogramma in Node. Molla stabile a ogni passo:
```
f = 1 + 2*dt*z*w;  d = f + dt*dt*w*w;  v = (v + dt*(w*w*(c - x) + a))/d;  x += dt*v
```
Segni: destra positiva. s levetta, phi piega, p'' accelerazione di rollio. Angoli in radianti rispetto alla moto.

| Ordine | Parte | Comando c | w rad/s | z | 10% / 50% del moto a 60 km/h |
|---|---|---|---|---|---|
| 1 | Sguardo (imbardata testa) | 0,55*s*(1-0,5*sst(15,45,v)) + 0,5*curva, max 0,7 | 16 | 0,9 | 0,03 / 0,13 s |
| 1 | Spalle e braccio interno che spinge | 0,10*s*sst(4,12,v) | 12 | 0,8 | 0,03 / 0,12 s |
| 2 | Manubrio, colpetto contrario | dalla fisica, amplificato (sotto) | 25 | 0,8 | - |
| 3 | Bacino fuori sella | s*sst(14,32,v), fino a 0,10 strada, 0,17 sport (m) | 5 | 0,9 | 0,10 / 0,32 s |
| 4 | **La moto** | fisica | - | - | 0,15 / 0,32 s |
| 5 | Camera (rollio) | 0,28*phi | 6-8 | 1 | 0,35 / 0,63 s (con 6) |
| 6 | Ginocchio interno | (piega oltre 26 gradi)/23, solo sopra 12-25 m/s | 7 | 0,75 | 0,62 / 0,80 s |

Secondario, sempre acceso:
- **Busto in rollio**: c = 0,12*s, a = -0,35*p'', w = 7,5 (1,2 Hz, [L]), z = 0,35 (vero 0,1-0,3; un po' più alto perché il pilota si tiene). È la cosa che più separa pilota e moto.
- **Su e giù**: a = -0,5*accelerazione verticale della sella, w = 18-25 (3-4 Hz), z = 0,35, corsa +-5 cm. Sopra circa 1,3 g di colpo: si alza sulle pedane di 6-8 cm in 0,15 s e le gambe ammortizzano [S].
- **Avanti e indietro**: c = -0,09*accelerazione in g, w = 8, z = 0,5: in frenata le braccia si piegano, col gas il busto va indietro.
- **Testa**: rollio = -0,75*phi (oggi 0,72-0,82: giusto così). Per i piloti in sella non ho trovato una misura: [S]. Collo limitato a 45 gradi, poi la testa piega con la moto.
- **Asimmetria**: mai specchiare tutto insieme. Passando da un lato all'altro il bacino sale di 4-5 cm a metà, le spalle arrivano 0,1 s prima, il ginocchio vecchio si chiude prima che il nuovo si apra [S].
- **Da solo in rettilineo**: rumore lento 0,2-0,7 Hz, 0,3 gradi alla piega sotto i 30 km/h, 0,1 a 90; testa 0,5-1 gradi. Mai sinusoide [S].
- Il bacino fisico e quello disegnato devono coincidere: oggi `this.lat` (forza) e `this.sp` (disegno) sono due filtri diversi con soglie diverse. Usare lo stesso valore.
- Evitare clip e transizioni: solo molle, così un comando invertito a metà non fa scatti.

### Manubrio e mani (il singolo intervento grafico più visibile)
1. Togliere dal corpo forcella, parafango, fanale (naked/enduro), piastre, manubrio, specchi e leve; metterli in un gruppo figlio che ruota attorno all'asse di sterzo inclinato di 24-27 gradi. Gli steli disegnati oggi sono a circa 17 gradi.
2. Steli che scorrono: spostare la ruota lungo quell'asse di `r.s/cos(caster)`, tubo esterno fisso.
3. Forcellone che ruota attorno al suo perno: `angolo = asin(s_post/L)`.
4. `manopole()` calcolate dopo la rotazione del gruppo: la cinematica inversa delle braccia c'è già, basta dare il punto giusto.
5. Angolo mostrato: la fisica a 90 km/h dà 0,2-0,7 gradi contrari in entrata, invisibili. Solo disegno, sopra i 40 km/h:
```
del_vis = del + sst(8,14,v) * clamp(-0.045*pr_dot_filtrata, -0.07, 0.07)     // fino a 4 gradi; pr_dot filtrata a 20 rad/s, rad/s2
```
Il coefficiente è [S]. Il segno: durante l'entrata il manubrio va dalla parte opposta alla curva. A fondo lo sterzo vero resta intatto.

## 5. Camera
| Voce | Oggi | Consigliato da dietro | Dal casco |
|---|---|---|---|
| Rollio rispetto alla piega | 0,16 | **0,28**, tetto 15 gradi, regolabile 0-0,5 | 0,40 (oggi 0,55), regolabile 0-1 |
| Ritardo del rollio | primo ordine 7/s | molla 7 rad/s, z 1 (circa 0,28 s) | 12 rad/s |
| Ritardo di imbardata | 5,5/s | 4,5/s sotto 60 km/h, 6/s sopra 120 | - |
| Sguardo in curva | 0,12*r | `clamp(0.20*r + 0.10*s, -0.20, 0.20)` rad, 0,35 s | `clamp(0.25*r + 0.12*s, -0.35, 0.35)` |
| Cedimento laterale | 0 | molla 6 rad/s z 0,9 sul baricentro, tetto 0,35 m: la moto esce dal centro e torna | - |
| Distanza | 4,1 m (+10%) | 3,9 m; +0,35 m col gas a 0,8 g, -0,30 m in frenata a 1 g; molla 4 rad/s z 0,8 | - |
| Altezza occhio / punto guardato | circa 2,0-2,15 / 1,17 m | 1,75 / 1,0 m | sella + 0,72 |
| Altezza, inseguimento | 9/s | 6/s su, 10/s giù; un quarto dei sobbalzi | testa: metà dei sobbalzi |
| FOV verticale | 60-72 fra 36 e 198 km/h | 58-74, in 0,5 s | 68-80 |
| Vibrazione | solo urti | 0,15 gradi a 15-25 Hz sopra 120 km/h, rumore continuo; asfalto rotto 0,4 gradi; non `random()` per fotogramma | dimezzata |

Tutta la tabella «consigliato» è [S]; i guadagni di rollio stanno dentro l'intervallo provato nei simulatori (0,2-0,5). Con rollio 0,28 una piega di 45 gradi si vede a 32 sullo schermo, e il mondo si inclina di 13. Mettere un interruttore «Camera ferma» per chi sta male.
Importante: il cedimento laterale funziona solo se la camera segue il **baricentro**, come fa già, non il punto a terra. Così le ruote escono sotto al pilota invece di fare perno.

## 6. Ordine dei lavori e prove
1. `contro` 0,10, molla satura, k/c 60/12,5 (già provato fuori dal gioco, `src/moto2.js`).
2. Gruppo sterzo separato con mani agganciate, steli e forcellone.
3. Molle del pilota: busto, su e giù, ordine dei movimenti.
4. Camera: rollio 0,28, cedimento laterale e longitudinale, sguardo.
5. Opzioni: Reale / Media / Pronta, rollio camera, tieni la piega, zona morta.

Prove automatiche da aggiungere:
- y* >= 0,40 m fino a 8 gradi di piega a 50 e 90 km/h (la Media con contro 0,10 dà circa 0,41 e 0,40).
- Tempo sopra il 90% del picco di rollio <= 0,18 s a mezza levetta.
- 10% della piega entro 0,20 s; pilota visibile (sguardo) entro 2 fotogrammi.
- Accelerazione laterale a 3 gradi di piega <= 0,15 g (oggi 0,41 a fondo; Media con contro 0,10: 0,15).
- Nessuna caduta nel freno a fondo in curva con la sportiva: è la prova più delicata quando `contro` scende.
- Ordine: sguardo e spalle < moto < camera.

## 7. Che cosa manca
- Bloccati: gamingbolt.com, wccftech.com, roadredemption.com, 80.lv, steamcommunity.com, docs.vulkan.org, news.xbox.com, forum.piboso.com, motorsportmagazine.com, blog.playstation.com, ifz.de, tuprints.ulb.tu-darmstadt.de, global.honda, arpi.unipi.it, flore.unifi.it, vtechworks.lib.vt.edu, hal.archives-ouvertes.fr. I più utili da sbloccare: **vtechworks, tuprints (Pless), ifz.de, steamcommunity**.
- Collegamenti caduti anche su repository.tudelft.nl (identificatori di file) e articoli di link.springer.com (rimandano a un accesso).
- Nessuna misura di rollio della testa dei motociclisti, né dell'ordine cronologico testa-anca-ginocchio: la sequenza è da tecnica di guida più stima.
- Nessun picco di rollio misurato su strada con percentili.
- Nessun video analizzato. Nessun numero ufficiale di camera di un gioco di moto.
- Niente è stato provato a schermo né su telefono: le tarature del pilota e della camera vanno viste guidando.
