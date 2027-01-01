# Dinamica vera della motocicletta: equazioni, numeri, bersagli

Cartella: `/tmp/claude-0/s/462332028815/scratchpad/rif/moto_teoria/`. Nessun file del gioco e' stato toccato.
Assi: x sinistra, y alto, z avanti (come `js/telaio.js`). Sterzo, piega, imbardata positivi a sinistra. SI, gradi solo dove scritto.

**Tipo di ogni numero.** MISURATO = preso su un mezzo vero da chi lo pubblica. LETTERATURA = valore o definizione di un lavoro o di una scheda. STIMA = scelto da me. CALCOLATO = esce dal modello di riferimento di questa cartella, quindi vale quanto i dati che ci entrano (molti sono stime).

## 0. In breve

1. **Perche' oggi sembra un paletto.** In `js/telaio_moto.js` la piega segue una corsa gia' decisa (`fr_`, `pr`), un momento invisibile (`aMz`) la costringe a seguirla, e lo sterzo si ricava dopo, rovesciando la curva della gomma. `contro: 0.65` toglie gran parte del controsterzo. Chi guida e' solo uno spostamento del baricentro. Mancano quindi le quattro cose che si vedono in una moto vera: lo sterzo che parte prima e dalla parte sbagliata, le ruote che escono da sotto, le sospensioni che si schiacciano in piega, il busto che arriva in ritardo.
2. **Cura.** Sterzo come grado di liberta' vero, mosso dalla coppia delle mani. La piega e' una conseguenza.
3. **Ho scritto e provato il modello** (`moto_rif.mjs`, 13 gradi, codice mio): conserva energia e momento angolare, ritrova gli andamenti di Sharp 2004, costa circa 0,11 ms a fotogramma con la macchina carica (limite chiesto 0,5).
4. **Ho scritto chi guida** (`pilota.mjs`): solo coppia al manubrio, niente spinte invisibili. 156 corse a caso da 15 s con dossi, da 10 m/s in su, cinque moto: nessuna caduta. Sotto i 7-8 m/s qualche caduta c'e' ancora (paragrafo 7).

## 1. Controlli fatti sul modello

| prova | esito |
|---|---|
| volo libero 0,2 s senza attriti: energia | 6578,2276 -> 6578,2278 J a passo 0,1 ms |
| momento angolare verticale | 82,91527 -> 82,91525 |
| GSX-R1000 dritta: weave | 8,7 rad/s, -6,5 1/s da lento; 28,5 rad/s, -0,3 a 75 m/s. Sharp, letto dai grafici: 8,5/-6,4 e 28,5/-0,3 |
| GSX-R1000 dritta: wobble | 45,7 rad/s, -1,6 a 75 m/s. Sharp: 47, circa -1,7 |
| curva a 30 gradi: coppia | -15,3 Nm a 6 m/s, -4,7 a 75. Sharp: circa -17 e -4 |
| curva a 30 gradi: sterzo nullo | 21 m/s. Sharp: poco sopra 20 |
| costo | 0,11-0,12 ms a fotogramma (8 passi da 1/480 s), modello e chi guida, macchina condivisa carica; una misura a 0,19 |

Il confronto con Sharp e' a occhio sui grafici pubblicati, non su tabelle. Vale per la GSX-R; **per le cinque moto del gioco non esiste qui una misura vera con cui confrontarle**.

**Trappola del passo di calcolo (importante).** Con Eulero semi-implicito a 480 Hz il wobble perde quasi tutto lo smorzamento: falco a 20 m/s -0,97 invece di -3,5 1/s, saetta a 50 m/s -0,56 invece di -3,3. (Misure fatte con smorzatore falco a 2,5, prima delle ultime correzioni ai dati.) Le moto si mettevano a sventolare lo sterzo e non si assestavano. Con Adams-Bashforth 2 (stesso costo) a 480 Hz: -3,76 contro -3,72 col passo finissimo.

```
u_new = u + h*(1.5*a - 0.5*a_prima);   q += h*(u+u_new)/2
alfa += (1.5*as - 0.5*as_prima - alfa)*(1 - exp(-h*V/sigma))      // ritardo della gomma, uguale per kappa
```

## 2. Equazioni pronte

### 2.1 Gradi di liberta' (13)
Telaio 6; torsione del telaio sull'asse perpendicolare allo sterzo (facoltativa); sterzo `del`; forcella `xf`; forcellone `th`; busto `be`; giro ruota anteriore e posteriore.
Albero dei pezzi: telaio+gambe -> [torsione] -> sterzo (piastre, manubrio, steli) -> forcella (foderi) -> ruota ant; telaio -> forcellone -> ruota post; telaio -> busto.

Asse di sterzo `s = (0, cos e, -sin e)`; asse di torsione `(0, sin e, cos e)`. Il punto dell'asse all'altezza z sta a `x = L + t - z*tan e` dal contatto posteriore (L interasse, t avancorsa). Scostamento ruota-asse `off = R*sin e - t*cos e`.

### 2.2 Moto: Newton-Eulero proiettate
Per ogni giunto i con asse a, genitore P, braccio r:
```
w_i  = w_P + a*q'                       (rotazione)
al_i = al_P + w_P x (a*q')              (accelerazione con q''=0)
o_i  = o_P + r ;  v_i = v_P + w_P x r   [+ a*q' se scorre]
c_i  = c_P + al_P x r + w_P x (w_P x r) [+ 2*w_P x (a*q') se scorre]
```
Per ogni corpo b (massa m, baricentro p, inerzia I nel mondo), con colonne jacobiane `Jw_j = a_j`, `Jv_j = a_j x (p - o_j)` (o `0, a_j` se scorre):
```
M_jk += Jw_j.I.Jw_k + m*Jv_j.Jv_k
Q_j  += Jv_j.(F - m*c_b) + Jw_j.(T - I*al_b - w_b x (I*w_b))
M q'' = Q   ->  Cholesky 13x13
```
**Le ruote sono corpi che girano**: `w_b = w_forcella + asse*Omega`. Il termine `w x (I w)` da' da solo l'effetto giroscopico su sterzo, piega e imbardata: non va aggiunto a mano.
**Motore**: coppia sul telaio `-w x H`, `H = I_mot*Omega_mot*verso*asse x`. La reazione all'accelerazione dell'albero non e' inclusa.

### 2.3 Gomma toroidale
Ruota con asse `a`, raggio R, raggio di corona rho, terreno di normale n:
```
f = norm(a x n) ; s = n x f ; su = f x a
C = centro - (R-rho)*su                 // centro del cerchietto di corona
pen = rho - n.C + altezza_terreno       // schiacciamento
contatto G = C - (rho-pen)*n
N = max(0, kt*pen - ct*vC.n)
campanatura g = -asin(a.n)
kappa_s = -(vG_con_giro.f)/|vx| ;  alfa_s = atan(-vy_C/|vx|)
```
Il contatto si sposta da solo di circa `rho*sin(phi)` verso l'interno: da qui vengono la piega in piu' rispetto ad atan(g) e il raddrizzarsi in frenata.

### 2.4 Forze di gomma (Magic Formula da moto)
Coefficienti di Sharp 2004, tabelle I-III, in `GOMME` dentro `moto_rif.mjs` (anteriore 120/70, posteriori 160 e 180). Forma, con `d=(Fz-Fz0)/Fz0`:
```
Ky = pK1*Fz0*sin(pK2*atan(Fz/((pK3+pK4*g^2)*Fz0)))/(1+pK5*g^2)
Kg = (pK6+pK7*d)*Fz                       // rigidezza di campanatura
Dy = Fz*pD1*exp(pD2*d)/(1+pD3*g^2)*mu
Fy = Dy*sin( Cy*atan(By*a - Ey*(By*a-atan(By*a))) + Cg*atan(Bg*g - Eg*(Bg*g-atan(Bg*g))) )
```
piu' riduzione combinata con kappa, momento di autoallineamento e momento dovuto alla campanatura (funzione `gomma()`).
Lunghezza di rilassamento (V in m/s):
```
sig_ant  = Ky*(8.633e-6 + 3.725e-8*V + 8.389e-10*V^2)
sig_post = Ky*(9.694e-6 - 1.333e-8*V + 1.898e-9*V^2)
```
In curva stazionaria la deriva e' piccola (davanti -0,4...+0,9 gradi, dietro 0,2...2,0; zanzara a 45 gradi 3,1): **la moto gira quasi tutta di campanatura**.

### 2.5 Sterzo
```
Q_del += Tmani - cSter*del' - 3000*max(0,|del|-fine)*segno(del)
```
Avancorsa, peso sull'avantreno, momenti di gomma e giroscopi entrano gia' da 2.2 e 2.3.

### 2.6 Sospensioni
```
Ff = F0 + k*x + (x'>0 ? 0.7c : 1.3c)*x'      lungo l'asse inclinato, >=0
     + 2e6*max(0, x-(xmax-0.025))^2           fondo idraulico
Mr = M0 + K*th*(1+0.6*th) + (th'>0 ? 0.7C : 1.3C)*th'      K = k_ruota*Lo^2, C = c_ruota*Lo^2
```
F0 e M0 si trovano una volta sola chiedendo l'equilibrio da fermi.
**Tiro catena**: forza `T = M_ruota/Rc` lungo la tangente comune ai due pignoni, uguale e contraria su ruota/forcellone e telaio. Con gas tira il ramo alto, in rilascio il basso. Scooter: niente catena, coppia direttamente sul gruppo motore-forcellone.
**Freni**: coppia fra ruota e fodero (davanti), fra ruota e forcellone (dietro).

### 2.7 Busto
```
Q_be += -kb*(be - be_voluto) - cb*be'        33.68 kg: kb = 380 Nm/rad, cb = 34 Nms/rad
```
Frequenza 1,27 Hz, smorzamento 0,489 (LETTERATURA, Sharp 2004). Cerniera 0,30 m sotto il baricentro del busto. Per altre masse si scala in proporzione. 46,8% di chi guida sta nel busto, il resto nel telaio.

### 2.8 Chi guida
```
// 1. piega voluta: generatore morbido
ap = min(ap, 0.75*v)
pm = min(pmax, 0.13*v+0.05, 0.75*Tmax/max(1,|a1|))        // le braccia limitano la corsa di piega
pd = segno(er)*min(5|er|, sqrt(1.2*ap*|er|), pm)
acc = clamp(12*(pd-pr), -ap, ap) ;  pr += acc*h ;  fr += pr*h
// 2. coppia che serve
Tff = Tferma(fr,v) + a1(v)*pr + a2(v)*acc  -  Fxa*rho_a*sin(phi)*cos(e)      // ultimo: freno davanti
// 3. correzione
Tfb = Kphi*(phi-fr) + Kp*(phi'-pr) + Kd*del' + Ki*int(phi-fr)
// 4. muscoli
T += (clamp(Tff+Tfb, -Tmax, Tmax) - T)*h/0.05
```
Il termine del freno conta molto: senza, con 0,3 g davanti la falco a 20 m/s scendeva da 30 a 23 gradi pur «tenendo la piega»; con, resta fra 30 e 32.

**Da dove viene a1.** A velocita' alta la coppia che fa piegare serve a vincere il giroscopio della ruota davanti: `a1 = circa -1.15*V*Ia*cos(e)/R` (verificato da 30 m/s in su, 1,11-1,16). E' la ragione fisica per cui una moto e' piu' lenta a piegare quanto piu' va forte. **a1 cambia segno fra 8 e 10 m/s**: sotto, la moto cade dentro da sola e va trattenuta.

Legge per le moto del traffico (senza 13 gradi):
```
phi'' = (T - Tferma(phi,v) - a1*phi')/a2        |T|<=Tmax, v > 12 m/s
```

### Coefficienti della coppia T = a0*phi + a1*phi' + a2*phi'' (CALCOLATO, attorno al dritto)
| moto | v m/s | a0 | a1 | a2 | scarto fit |
|---|---|---|---|---|---|
| falco | 3.5 | -79.58 | 43.93 | -8.02 | 0.11 |
| falco | 5 | -46.95 | 23.73 | -5.6 | 0.15 |
| falco | 7 | -28.76 | 8.76 | -4.46 | 0.15 |
| falco | 10 | -18.29 | -4.34 | -3.9 | 0.10 |
| falco | 15 | -12.36 | -18.24 | -3.64 | 0.03 |
| falco | 22 | -9.42 | -32.86 | -3.54 | 0.01 |
| falco | 30 | -7.7 | -47.4 | -3.5 | 0.01 |
| falco | 40 | -6.08 | -64.29 | -3.46 | 0.01 |
| falco | 55 | -4.04 | -88.22 | -3.37 | 0.01 |
| falco | 75 | -2.15 | -118.08 | -2.79 | 0.01 |
| saetta | 3.5 | -93.15 | 48.04 | -10.23 | 0.08 |
| saetta | 5 | -58.7 | 27.66 | -6.93 | 0.12 |
| saetta | 7 | -38.05 | 11.72 | -5.24 | 0.14 |
| saetta | 10 | -25.68 | -2.48 | -4.36 | 0.11 |
| saetta | 15 | -18.6 | -17.33 | -3.93 | 0.04 |
| saetta | 22 | -15.23 | -32.58 | -3.77 | 0.01 |
| saetta | 30 | -13.4 | -47.54 | -3.7 | 0.01 |
| saetta | 40 | -11.76 | -64.89 | -3.65 | 0.01 |
| saetta | 55 | -9.43 | -89.61 | -3.58 | 0.01 |
| saetta | 75 | -6.24 | -121.12 | -3.42 | 0.01 |
| stambecco | 3.5 | -111.53 | 70.79 | -10.79 | 0.12 |
| stambecco | 5 | -62.45 | 40.29 | -7.23 | 0.16 |
| stambecco | 7 | -34.85 | 18.0 | -5.6 | 0.18 |
| stambecco | 10 | -19.0 | -0.95 | -4.86 | 0.15 |
| stambecco | 15 | -10.18 | -20.28 | -4.54 | 0.06 |
| stambecco | 22 | -5.97 | -39.95 | -4.43 | 0.02 |
| stambecco | 30 | -3.67 | -59.18 | -4.39 | 0.01 |
| stambecco | 40 | -1.69 | -81.34 | -4.36 | 0.00 |
| stambecco | 55 | 0.57 | -112.61 | -4.27 | 0.00 |
| stambecco | 75 | 3.24 | -147.36 | -2.22 | 0.01 |
| zanzara | 3.5 | -29.54 | 18.8 | -2.52 | 0.16 |
| zanzara | 5 | -14.74 | 8.99 | -1.84 | 0.19 |
| zanzara | 7 | -7.48 | 2.39 | -1.61 | 0.16 |
| zanzara | 10 | -3.62 | -3.11 | -1.55 | 0.08 |
| zanzara | 14 | -1.75 | -7.91 | -1.54 | 0.03 |
| gabbiano | 3.5 | -68.71 | 41.55 | -5.67 | 0.14 |
| gabbiano | 5 | -35.84 | 21.31 | -3.9 | 0.18 |
| gabbiano | 7 | -19.0 | 7.27 | -3.22 | 0.19 |
| gabbiano | 10 | -9.86 | -4.56 | -2.96 | 0.11 |
| gabbiano | 15 | -4.89 | -17.02 | -2.87 | 0.04 |
| gabbiano | 22 | -2.47 | -30.22 | -2.84 | 0.01 |
| gabbiano | 30 | -1.09 | -43.43 | -2.83 | 0.01 |
| gabbiano | 38 | -0.15 | -55.8 | -2.8 | 0.01 |

Scarto = errore relativo del fit fra 0 e 1,2 Hz: sotto i 10 m/s la legge e' grossolana.

### Guadagni usati (CALCOLATO, ottimizzati insieme a 0, 20, 30, 40 gradi)
| moto | v | Kphi | Kp | Kdelta' | Ki |
|---|---|---|---|---|---|
| falco | 3.5 | -43.48 | 39.74 | -7.99 | 5.56 |
| falco | 5 | 283.47 | 138.37 | -25.84 | 0.0 |
| falco | 7 | 327.7 | 140.67 | -18.34 | 0.0 |
| falco | 10 | 47.14 | 14.08 | -0.0 | 0.0 |
| falco | 15 | 68.07 | 2.36 | -0.0 | 17.06 |
| falco | 22 | 150.03 | 1.16 | -11.48 | 41.22 |
| falco | 30 | 36.57 | -24.09 | -20.47 | 0.0 |
| falco | 40 | 42.61 | -36.21 | -13.91 | 0.0 |
| falco | 55 | 59.05 | -51.87 | -0.73 | 5.22 |
| falco | 70 | 1080.55 | -71.75 | -14.15 | 0.0 |
| saetta | 3.5 | 275.36 | 157.42 | -25.06 | 33.89 |
| saetta | 5 | 304.83 | 149.6 | -24.58 | 0.0 |
| saetta | 7 | 429.1 | 184.49 | -17.29 | 0.0 |
| saetta | 10 | 231.1 | 87.44 | -46.72 | 2.9 |
| saetta | 15 | 120.61 | 26.59 | -34.41 | 33.6 |
| saetta | 22 | 50.88 | -9.75 | -38.46 | 14.4 |
| saetta | 30 | 34.53 | -23.1 | -31.17 | 2.55 |
| saetta | 40 | 39.34 | -35.71 | -22.6 | 0.0 |
| saetta | 55 | 46.87 | -54.95 | -9.75 | 0.0 |
| saetta | 70 | 61.41 | -72.98 | -0.0 | 10.57 |
| stambecco | 3.5 | -77.88 | 126.29 | -46.76 | 11.32 |
| stambecco | 5 | 38.7 | 79.65 | -14.12 | 7.03 |
| stambecco | 7 | 359.09 | 143.06 | -22.79 | 13.69 |
| stambecco | 10 | 69.95 | 24.59 | -0.0 | 0.0 |
| stambecco | 15 | 48.99 | -3.51 | -0.0 | 0.06 |
| stambecco | 22 | 53.6 | -14.76 | -0.0 | 0.27 |
| stambecco | 30 | 57.15 | -28.08 | -0.88 | 0.0 |
| stambecco | 40 | 71.01 | -40.61 | -2.63 | 0.01 |
| stambecco | 55 | 15.58 | -57.19 | -5.13 | 4.79 |
| zanzara | 3.5 | 276.8 | 129.25 | -15.77 | 0.0 |
| zanzara | 5 | 281.05 | 128.02 | -27.74 | 0.0 |
| zanzara | 7 | 214.27 | 88.97 | -17.63 | 0.0 |
| zanzara | 10 | 26.36 | 5.37 | -1.95 | 0.0 |
| zanzara | 14 | 27.48 | 1.28 | -6.51 | 0.0 |
| gabbiano | 3.5 | 147.49 | 215.23 | -56.67 | 73.33 |
| gabbiano | 5 | 263.25 | 126.89 | -23.49 | 0.0 |
| gabbiano | 7 | 196.44 | 85.51 | -21.13 | 0.0 |
| gabbiano | 10 | 37.66 | 7.51 | -0.0 | 0.0 |
| gabbiano | 15 | 34.96 | -4.28 | -0.24 | 0.01 |
| gabbiano | 22 | 55.73 | -5.59 | -0.0 | 0.0 |
| gabbiano | 30 | 76.95 | -7.66 | -0.0 | 0.0 |
| gabbiano | 38 | 68.51 | -21.26 | -0.0 | 0.0 |

Valgono per questo modello con questi dati: se cambiano i dati si rifanno con `guadagni2.py`.

## 3. Parametri completi delle cinque moto
Le righe sotto sono quelle date al modello. x e' avanti dal contatto posteriore, z l'altezza. Ordine delle inerzie: rollio, beccheggio, imbardata.

| dato | falco | saetta | stambecco | zanzara | gabbiano |
|---|---|---|---|---|---|
| massa totale kg | 262 | 279 | 283 | 166 | 247 |
| telaio+gambe: m kg | 176.3 | 191.2 | 193.0 | 90.3 | 133.5 |
| telaio: x, z m | 0.671 / 0.528 | 0.717 / 0.525 | 0.747 / 0.644 | 0.504 / 0.545 | 0.608 / 0.580 |
| telaio: Ixx Iyy Izz Ixz kgm2 | 11.67 / 23.17 / 15.77 / 3.88 | 12.84 / 25.49 / 17.35 / 4.27 | 16.58 / 32.92 / 22.41 / 5.52 | 4.50 / 8.94 / 6.08 / 1.50 | 9.32 / 18.51 / 12.60 / 3.10 |
| sterzo (molleggiato): m | 9.5 | 10.0 | 10.5 | 6.0 | 8.0 |
| sterzo: x,z | 1.116 / 0.798 | 1.161 / 0.768 | 1.211 / 0.948 | 0.946 / 0.678 | 1.115 / 0.798 |
| sterzo: Ixx Iyy Izz | 1.377 / 1.626 / 0.423 | 1.342 / 1.586 / 0.413 | 2.145 / 2.534 / 0.660 | 0.628 / 0.742 / 0.193 | 1.159 / 1.369 / 0.357 |
| foderi: m | 7.2 | 7.3 | 8.0 | 3.5 | 6.5 |
| foderi: x,z | 1.351 / 0.353 | 1.370 / 0.350 | 1.526 / 0.411 | 1.183 / 0.242 | 1.388 / 0.328 |
| foderi: I | 0.149 / 0.149 / 0.020 | 0.150 / 0.150 / 0.020 | 0.166 / 0.166 / 0.022 | 0.072 / 0.072 / 0.010 | 0.134 / 0.134 / 0.018 |
| ruota ant: m, Iasse, Idiam | 11.500 / 0.470 / 0.263 | 11.500 / 0.460 / 0.258 | 13.000 / 0.710 / 0.398 | 5.000 / 0.150 / 0.084 | 9.500 / 0.400 / 0.224 |
| ruota post: m, Iasse, Idiam | 14.000 / 0.600 / 0.360 | 14.500 / 0.640 / 0.384 | 15.000 / 0.850 / 0.510 | 5.500 / 0.170 / 0.102 | 11.000 / 0.650 / 0.390 |
| forcellone: m | 7.0 | 8.0 | 7.0 | 22.0 | 42.0 |
| forcellone: x,z | 0.191 / 0.341 | 0.205 / 0.358 | 0.209 / 0.380 | 0.231 / 0.235 | 0.264 / 0.300 |
| forcellone: I | 0.016 / 0.211 / 0.211 | 0.021 / 0.278 / 0.278 | 0.019 / 0.252 / 0.252 | 0.032 / 0.416 / 0.416 | 0.080 / 1.036 / 1.036 |
| perno forcellone x,z | 0.530 / 0.370 | 0.570 / 0.400 | 0.580 / 0.430 | 0.420 / 0.260 | 0.480 / 0.310 |
| busto: m | 36.5 | 36.5 | 36.5 | 33.7 | 36.5 |
| busto: x,z | 0.500 / 1.200 | 0.500 / 1.140 | 0.570 / 1.330 | 0.420 / 1.130 | 0.500 / 1.200 |
| busto: cerniera x,z | 0.450 / 0.900 | 0.450 / 0.840 | 0.520 / 1.030 | 0.370 / 0.830 | 0.450 / 0.900 |
| busto: I | 1.548 / 1.460 / 0.993 / -0.480 | 1.548 / 1.460 / 0.993 / -0.480 | 1.548 / 1.460 / 0.993 / -0.480 | 1.429 / 1.348 / 0.916 / -0.443 | 1.548 / 1.460 / 0.993 / -0.480 |
| busto: k Nm/rad, c Nms/rad | 411.9 / 36.9 | 411.9 / 36.9 | 411.9 / 36.9 | 380.2 / 34.0 | 411.9 / 36.9 |
| punto asse sterzo x,z | 1.144 / 0.749 | 1.175 / 0.749 | 1.318 / 0.749 | 0.917 / 0.749 | 1.146 / 0.749 |
| forca: k N/m, c comp, c est | 17000 / 980 / 1820 | 20000 / 1470 / 2730 | 11000 / 805 / 1495 | 9500 / 490 / 910 | 14000 / 770 / 1430 |
| forca: corsa su/giu mm | 88 / 42 | 82 / 38 | 143 / 67 | 48 / 22 | 78 / 37 |
| retro: k Nm/rad, c comp, c est Nms/rad | 5273 / 389 / 722 | 6357 / 623 / 1157 | 4733 / 411 / 764 | 2782 / 134 / 249 | 5520 / 306 / 568 |
| precarico forca N | 942 | 1070 | 979 | 508 | 720 |
| precarico retro Nm | 619 | 678 | 743 | 347 | 557 |
| carico statico ant/post N | 1221 / 1349 | 1355 / 1382 | 1305 / 1471 | 651 / 977 | 969 / 1454 |
| h baricentro, x baricentro | 0.600 / 0.665 | 0.585 / 0.698 | 0.700 / 0.750 | 0.600 / 0.486 | 0.600 / 0.575 |
| I ruota·cos(eps)/R (indice di rollio teorico) kg m | 1.38 | 1.36 | 1.78 | 0.63 | 1.25 |
| stoppie g / impennata g | 1.23 / 1.11 | 1.22 / 1.19 | 1.21 / 1.07 | 1.22 / 0.81 | 1.44 / 0.96 |
| periodo pendolo rovesciato sqrt(h/g) s | 0.247 | 0.244 | 0.267 | 0.247 | 0.247 |

| dato di scheda | falco | saetta | stambecco | zanzara | gabbiano |
|---|---|---|---|---|---|
| riferimento | Yamaha MT-07 | R1 / CBR1000RR / GSX-R1000 | Yamaha Tenere 700 | Piaggio Zip | Honda SH300i |
| interasse m | 1,40 | 1,41 | 1,595 | 1,215 | 1,438 |
| inclinazione gradi | 24,8 | 24 | 27 | 26,5 STIMA | 27,5 |
| avancorsa mm | 90 | 98 | 105 | 75 STIMA | 98 |
| moto kg | 184 | 201 | 205 | 94 | 169 |
| chi guida kg (STIMA) | 78 | 78 | 78 | 72 | 78 |
| R ant / post m | 0,299 / 0,312 | 0,299 / 0,316 | 0,345 / 0,330 | 0,206 / 0,210 | 0,277 / 0,290 |
| corona ant / post m | 0,060 / 0,090 | 0,060 / 0,095 | 0,048 / 0,075 | 0,050 / 0,060 | 0,055 / 0,065 |
| kt ant / post kN/m | 130 / 141 | 130 / 141 | 125 / 135 | 110 / 120 | 125 / 135 |
| mu (x1,3 = picco) STIMA | 0,93 | 1,00 | 0,83 | 0,76 | 0,84 |
| forca: k N/m, c, corsa m STIMA | 17000, 1400, 0,13 | 20000, 2100, 0,12 | 11000, 1150, 0,21 | 9500, 700, 0,07 | 14000, 1100, 0,115 |
| retro alla ruota: k, c, corsa STIMA | 19000, 2000, 0,13 | 20000, 2800, 0,125 | 14500, 1800, 0,20 | 16000, 1100, 0,075 | 24000, 1900, 0,095 |
| corona / pignone m STIMA | 0,106 / 0,041 | 0,108 / 0,041 | 0,115 / 0,038 | gruppo | gruppo |
| I motore kgm2 STIMA | 0,018 | 0,014 | 0,018 | 0,003 | 0,008 |
| smorz. sterzo Nms/rad | 4 STIMA | 7 (Sharp 6,944 misurato) | 3,5 STIMA | 1,5 STIMA | 2 STIMA |
| torsione telaio Nm/rad | 93000 | 100000 | 93000 | 33000 | 63000 |
| fine sterzo gradi STIMA | 35 | 27 | 38 | 42 | 40 |
| CdA m2 STIMA | 0,45 | 0,33 | 0,52 | 0,50 | 0,55 |

**Origine.** Geometria e pesi: schede ufficiali e Wikipedia. Corpi e inerzie: GSX-R1000 di Sharp 2004, pesata e misurata, riportata in proporzione di massa e interasse (quindi STIMA per le altre). Gomme ant/post della GSX-R: kt 130/141 kN/m. Inerzie di ruota di falco e saetta dalla GSX-R (0,484 e 0,638).
Inerzie di ruota e torsioni di scooter ed enduro: ricavate dalla tabella qui sotto scalando col raggio.

### Mezzi veri con piu' dati (Machines 2025, 13(3), 198, tabella 1)
| | scooter elettrico | scooter 150 | cruiser 250 | turistica 600 |
|---|---|---|---|---|
| massa kg | 131,2 | 156,2 | 180,8 | 218,4 |
| interasse mm | 1262 | 1325 | 1557 | 1470 |
| inclinazione gradi | 25,9 | 26,2 | 34,8 | 28,13 |
| baricentro: da ruota ant / da terra mm | 717 / 395 | 753 / 443 | 819 / 440 | 749 / 565,5 |
| inerzia ruota ant / post kgm2 | 0,222 / 0,249 | 0,323 / 0,475 | 0,535 / 0,724 | 0,613 / 0,801 |
| torsione telaio Nm/rad | 33314 | 62680 | 83756 | 92988 |
| flessione forcella Nm/rad | 30056 | 33247 | 34177 | 38741 |
| gomme | 90/90-12, 100/80-12 | 100/80-14, 120/70-14 | 90/90-18, 130/90-15 | 110/80-19, 150/70-17 |

L'articolo dice che il baricentro e' stato misurato; per le altre righe non dice come, quindi LETTERATURA.

### Che cosa correggere subito nel gioco
| moto | oggi | dato vero |
|---|---|---|
| stambecco | 232 kg in tutto, interasse 1,51 | 283 kg (205+78), interasse 1,595 |
| zanzara | interasse 1,10 | 1,215 |
| gabbiano | 262 kg, 1,38 | 247 kg, 1,438 |
| falco | 272 kg, 1,38 | 262 kg, 1,40 |
| saetta | 276 kg, 1,39 | 279 kg, 1,41 |

I baricentri non risultano troppo alti rispetto a quelli ipotizzati qui (0,58-0,70 m con chi guida): **l'altezza non spiega l'effetto paletto**. Non ho guardato i modelli grafici.

## 4. Come si comporta una moto viva (CALCOLATO)

### 4.1 Entrare in piega con la sola coppia di sterzo
«normale»: 0,7 rad/s, prontezza 4 rad/s2, braccia 60 Nm. «svelto»: 1,6 rad/s, 10 rad/s2, 90 Nm. Coppia negativa = spinge il manubrio verso fuori.

| moto, stile | v | piega chiesta | 10-90% s | rollio max gr/s | sterzo contrario gr @ s | sterzo ripassa 0 @ s | coppia piu fuori Nm @ s | coppia finale | meta imbardata / meta piega s | scarto verso fuori ant / post m | sorpasso gr |
|---|---|---|---|---|---|---|---|---|---|---|---|
| falco normale | 6 | 40 | 0.82 | 47 | -5.67 @ 0.20 | 0.38 | -29.5 @ 1.23 | -17.0 | 0.71 / 0.61 | -0.20 / -0.14 | -0.0 |
| falco normale | 10 | 40 | 1.30 | 42 | -2.15 @ 0.19 | 0.36 | -19.4 @ 0.91 | -13.7 | 0.73 / 0.67 | -0.16 / -0.13 | -0.1 |
| falco normale | 15 | 40 | 0.82 | 41 | -1.23 @ 0.14 | 0.35 | -24.6 @ 0.91 | -11.6 | 0.70 / 0.64 | -0.15 / -0.14 | 0.6 |
| falco normale | 20 | 40 | 0.79 | 44 | -0.97 @ 0.12 | 0.98 | -30.4 @ 0.91 | -10.5 | 0.63 / 0.62 | -0.15 / -0.15 | 0.3 |
| falco normale | 30 | 40 | 0.81 | 42 | -0.79 @ 0.93 | mai | -42.2 @ 0.90 | -9.2 | 0.67 / 0.67 | -0.13 / -0.14 | 0.8 |
| falco normale | 40 | 40 | 0.81 | 43 | -1.16 @ 0.93 | mai | -53.8 @ 0.90 | -7.9 | 0.67 / 0.68 | -0.13 / -0.13 | 1.2 |
| falco svelto | 6 | 40 | 0.70 | 56 | -6.59 @ 0.21 | 0.38 | -32.1 @ 0.11 | -17.0 | 0.59 / 0.53 | -0.23 / -0.17 | -0.0 |
| falco svelto | 10 | 40 | 1.02 | 80 | -4.11 @ 0.19 | 0.37 | -35.3 @ 0.12 | -13.7 | 0.47 / 0.41 | -0.30 / -0.25 | -0.1 |
| falco svelto | 15 | 40 | 0.39 | 94 | -2.97 @ 0.13 | 0.36 | -45.7 @ 0.14 | -11.6 | 0.40 / 0.36 | -0.33 / -0.30 | 0.6 |
| falco svelto | 20 | 40 | 0.36 | 99 | -2.39 @ 0.11 | 0.41 | -61.1 @ 0.26 | -10.6 | 0.36 / 0.35 | -0.33 / -0.32 | 1.8 |
| falco svelto | 30 | 40 | 0.46 | 79 | -1.52 @ 0.09 | mai | -71.7 @ 0.39 | -9.2 | 0.46 / 0.41 | -0.26 / -0.26 | 2.0 |
| falco svelto | 40 | 40 | 0.59 | 63 | -1.38 @ 0.57 | mai | -76.2 @ 0.55 | -7.9 | 0.43 / 0.49 | -0.19 / -0.20 | 1.9 |
| saetta normale | 10 | 45 | 0.89 | 52 | -2.42 @ 0.19 | 0.37 | -25.8 @ 1.03 | -18.8 | 0.63 / 0.66 | -0.18 / -0.15 | -0.0 |
| saetta normale | 20 | 45 | 0.89 | 44 | -0.80 @ 0.16 | 1.10 | -35.5 @ 1.03 | -15.4 | 0.74 / 0.69 | -0.14 / -0.14 | 0.6 |
| saetta normale | 30 | 45 | 0.91 | 43 | -0.81 @ 1.05 | mai | -46.8 @ 1.03 | -14.1 | 0.76 / 0.73 | -0.12 / -0.13 | 0.4 |
| saetta normale | 45 | 45 | 1.02 | 38 | -1.25 @ 1.19 | mai | -57.2 @ 1.17 | -12.4 | 0.75 / 0.79 | -0.10 / -0.11 | 0.8 |
| saetta normale | 60 | 45 | 1.31 | 30 | -1.48 @ 1.61 | mai | -55.4 @ 1.58 | -10.3 | 0.89 / 0.97 | -0.08 / -0.08 | 1.5 |
| saetta svelto | 10 | 45 | 0.43 | 98 | -4.63 @ 0.19 | 0.38 | -46.3 @ 0.13 | -18.8 | 0.46 / 0.40 | -0.34 / -0.28 | -0.0 |
| saetta svelto | 20 | 45 | 0.40 | 101 | -1.83 @ 0.16 | 0.47 | -63.7 @ 0.32 | -15.4 | 0.42 / 0.39 | -0.32 / -0.31 | 2.1 |
| saetta svelto | 30 | 45 | 0.50 | 82 | -1.21 @ 0.09 | mai | -77.3 @ 0.45 | -14.1 | 0.50 / 0.44 | -0.25 / -0.25 | 1.8 |
| saetta svelto | 45 | 45 | 0.71 | 57 | -1.36 @ 0.76 | mai | -82.4 @ 0.73 | -12.4 | 0.46 / 0.58 | -0.16 / -0.17 | 1.6 |
| saetta svelto | 60 | 45 | 0.89 | 44 | -1.66 @ 1.02 | mai | -81.4 @ 0.91 | -10.3 | 0.17 / 0.71 | -0.12 / -0.13 | 2.1 |
| stambecco normale | 6 | 35 | 0.83 | 47 | -6.09 @ 0.24 | 0.44 | -30.3 @ 0.11 | -13.5 | 0.63 / 0.56 | -0.25 / -0.17 | -0.0 |
| stambecco normale | 10 | 35 | 1.31 | 43 | -2.66 @ 0.21 | 0.38 | -23.8 @ 0.12 | -10.4 | 0.59 / 0.61 | -0.20 / -0.16 | -0.4 |
| stambecco normale | 20 | 35 | 0.75 | 40 | -1.07 @ 0.13 | 0.34 | -31.9 @ 0.78 | -6.7 | 0.69 / 0.62 | -0.17 / -0.16 | -0.3 |
| stambecco normale | 30 | 35 | 0.72 | 42 | -0.87 @ 0.11 | 0.87 | -48.7 @ 0.78 | -5.2 | 0.66 / 0.61 | -0.17 / -0.16 | 0.7 |
| stambecco normale | 40 | 35 | 0.86 | 34 | -0.80 @ 0.10 | mai | -51.2 @ 0.92 | -4.0 | 0.74 / 0.70 | -0.13 / -0.13 | 1.2 |
| stambecco svelto | 6 | 35 | 0.99 | 55 | -7.09 @ 0.25 | 0.44 | -34.6 @ 0.11 | -13.5 | 0.60 / 0.50 | -0.30 / -0.20 | -0.0 |
| stambecco svelto | 10 | 35 | 1.04 | 80 | -5.07 @ 0.21 | 0.39 | -45.2 @ 0.13 | -10.4 | 0.46 / 0.39 | -0.37 / -0.29 | -0.4 |
| stambecco svelto | 20 | 35 | 0.42 | 83 | -2.62 @ 0.12 | 0.33 | -62.1 @ 0.28 | -6.7 | 0.38 / 0.36 | -0.33 / -0.31 | -0.3 |
| stambecco svelto | 30 | 35 | 0.49 | 65 | -1.83 @ 0.10 | 0.52 | -72.3 @ 0.42 | -5.2 | 0.49 / 0.42 | -0.27 / -0.26 | 1.2 |
| stambecco svelto | 40 | 35 | 0.61 | 51 | -1.34 @ 0.09 | 0.16 | -76.1 @ 0.61 | -4.0 | 0.20 / 0.51 | -0.20 / -0.20 | 1.7 |
| zanzara normale | 5 | 30 | 0.55 | 52 | -7.04 @ 0.22 | 0.41 | -10.8 @ 0.10 | -6.4 | 0.54 / 0.46 | -0.24 / -0.16 | 0.4 |
| zanzara normale | 8 | 30 | 0.59 | 52 | -4.28 @ 0.18 | 0.31 | -12.0 @ 0.11 | -4.1 | 0.40 / 0.47 | -0.19 / -0.15 | 0.0 |
| zanzara normale | 12.5 | 30 | 0.60 | 44 | -1.43 @ 0.16 | 0.34 | -7.6 @ 0.20 | -2.8 | 0.54 / 0.52 | -0.17 / -0.15 | 0.2 |
| zanzara svelto | 5 | 30 | 0.55 | 52 | -7.04 @ 0.22 | 0.41 | -10.8 @ 0.10 | -6.4 | 0.54 / 0.46 | -0.24 / -0.16 | 0.4 |
| zanzara svelto | 8 | 30 | 0.39 | 79 | -6.58 @ 0.19 | 0.32 | -18.2 @ 0.12 | -4.1 | 0.37 / 0.34 | -0.29 / -0.23 | 0.0 |
| zanzara svelto | 12.5 | 30 | 0.30 | 91 | -3.29 @ 0.16 | 0.32 | -17.3 @ 0.19 | -2.8 | 0.37 / 0.32 | -0.31 / -0.28 | 1.0 |
| gabbiano normale | 6 | 35 | 0.71 | 51 | -6.01 @ 0.23 | 0.40 | -20.8 @ 0.11 | -10.9 | 0.56 / 0.53 | -0.23 / -0.16 | -0.1 |
| gabbiano normale | 10 | 35 | 1.27 | 41 | -2.13 @ 0.19 | 0.36 | -13.9 @ 0.12 | -7.3 | 0.63 / 0.62 | -0.16 / -0.14 | -0.5 |
| gabbiano normale | 20 | 35 | 0.71 | 42 | -1.00 @ 0.12 | 0.29 | -23.5 @ 0.78 | -4.5 | 0.64 / 0.59 | -0.15 / -0.14 | -0.2 |
| gabbiano normale | 30 | 35 | 0.69 | 44 | -0.93 @ 0.10 | 0.89 | -34.4 @ 0.78 | -3.3 | 0.54 / 0.57 | -0.15 / -0.15 | 0.9 |
| gabbiano svelto | 6 | 35 | 0.60 | 60 | -7.00 @ 0.23 | 0.40 | -23.9 @ 0.12 | -10.9 | 0.54 / 0.47 | -0.27 / -0.19 | -0.1 |
| gabbiano svelto | 10 | 35 | 1.05 | 78 | -4.08 @ 0.19 | 0.37 | -26.5 @ 0.13 | -7.3 | 0.46 / 0.40 | -0.30 / -0.25 | -0.5 |
| gabbiano svelto | 20 | 35 | 0.37 | 89 | -2.48 @ 0.11 | 0.29 | -48.1 @ 0.28 | -4.5 | 0.34 / 0.34 | -0.30 / -0.29 | 0.7 |
| gabbiano svelto | 30 | 35 | 0.36 | 86 | -2.35 @ 0.10 | 0.41 | -71.8 @ 0.29 | -3.3 | 0.23 / 0.33 | -0.29 / -0.30 | 2.2 |

Ordine degli eventi, sempre uguale: **coppia in fuori -> sterzo in fuori (0,1-0,25 s) -> le ruote escono di 10-35 cm -> la moto piega -> lo sterzo ripassa lo zero e va dentro (sotto i 20 m/s circa) -> imbardata e piega vanno insieme -> resta una coppia in fuori di 3-19 Nm.** Oltre i 25-30 m/s lo sterzo puo' non tornare mai dentro.
A 10 m/s i tempi 10-90% di 1-1,3 s vengono da una coda lenta di chi guida, non dalla moto: li' l'errore di regime e' rimasto fino a 0,5 gradi.

### 4.2 Fasi a 0,5 Hz (falco, 15-30 m/s)
Coppia -> piega: -100...-110 gradi. Piega -> imbardata: -1...+11. Piega per 10 Nm: 8,3 gradi a 15 m/s, 5,3 a 22, 3,8 a 30. Cioe': **la piega segue l'integrale della coppia; imbardata e piega sono quasi insieme**.

### 4.3 Rovesciare da una parte all'altra (30 -> -30)
| moto | v | stile | da +27 a -27 s | rollio max gr/s | coppia max Nm | carico totale min/max (1 = fermo) |
|---|---|---|---|---|---|---|
| falco | 10 | normale | 1.66 | 57 | 16 | 0.87 / 1.18 |
| falco | 10 | svelto | 1.39 | 85 | 24 | 0.77 / 1.25 |
| falco | 20 | normale | 1.05 | 56 | 33 | 0.89 / 1.17 |
| falco | 20 | svelto | 0.49 | 125 | 69 | 0.60 / 1.43 |
| falco | 30 | normale | 1.07 | 56 | 49 | 0.93 / 1.14 |
| falco | 30 | svelto | 0.68 | 97 | 81 | 0.80 / 1.24 |
| saetta | 15 | normale | 1.05 | 62 | 27 | 0.88 / 1.17 |
| saetta | 15 | svelto | 0.47 | 134 | 55 | 0.56 / 1.43 |
| saetta | 25 | normale | 1.05 | 56 | 43 | 0.93 / 1.14 |
| saetta | 25 | svelto | 0.55 | 111 | 79 | 0.72 / 1.28 |
| saetta | 40 | normale | 1.35 | 44 | 53 | 0.95 / 1.10 |
| saetta | 40 | svelto | 0.86 | 74 | 86 | 0.89 / 1.17 |
| stambecco | 10 | normale | 1.75 | 59 | 20 | 0.84 / 1.20 |
| stambecco | 10 | svelto | 1.44 | 89 | 35 | 0.73 / 1.29 |
| stambecco | 20 | normale | 1.16 | 51 | 38 | 0.90 / 1.17 |
| stambecco | 20 | svelto | 0.62 | 113 | 74 | 0.63 / 1.37 |
| stambecco | 30 | normale | 1.26 | 46 | 51 | 0.94 / 1.15 |
| stambecco | 30 | svelto | 0.81 | 77 | 84 | 0.84 / 1.24 |
| zanzara | 7 | normale | 1.05 | 67 | 10 | 0.82 / 1.35 |
| zanzara | 7 | svelto | 0.99 | 71 | 11 | 0.80 / 1.37 |
| zanzara | 11 | normale | 1.13 | 56 | 8 | 0.86 / 1.19 |
| zanzara | 11 | svelto | 0.71 | 90 | 12 | 0.73 / 1.31 |
| gabbiano | 10 | normale | 1.68 | 55 | 13 | 0.87 / 1.18 |
| gabbiano | 10 | svelto | 1.41 | 82 | 20 | 0.77 / 1.26 |
| gabbiano | 20 | normale | 1.08 | 54 | 28 | 0.88 / 1.18 |
| gabbiano | 20 | svelto | 0.54 | 118 | 57 | 0.62 / 1.37 |
| gabbiano | 30 | normale | 1.05 | 56 | 42 | 0.89 / 1.18 |
| gabbiano | 30 | svelto | 0.59 | 113 | 83 | 0.69 / 1.35 |

Passando dal dritto la moto si alleggerisce e poi si carica: 0,6-0,95 e 1,1-1,45 volte il peso. Questo respiro delle sospensioni oggi manca.

### 4.4 In curva: gas, freno (30 gradi, freno e gas saliti in 0,15 s)
| moto | v | gesto | mani | piega a 0,5 / 1 s (da 30) | coppia prima, a 0,5, a 1 s | raggio prima, 0,5, 1 s | sterzo prima, 1 s | forca prima, 1 s |
|---|---|---|---|---|---|---|---|---|
| falco | 20 | chiude gas | coppia ferma | 29.6 / 29.1 | -8.6, -8.6, -8.6 | 82.1, 82.0, 79.3 | 0.07, 0.15 | 3, 8 |
| falco | 20 | chiude gas | tiene piega | 29.7 / 29.8 | -8.6, -9.3, -9.3 | 82.1, 82.7, 77.3 | 0.07, 0.14 | 3, 8 |
| falco | 20 | freno motore .1g | coppia ferma | 29.1 / 28.0 | -8.6, -8.6, -8.6 | 82.1, 82.4, 75.9 | 0.07, 0.25 | 3, 13 |
| falco | 20 | freno motore .1g | tiene piega | 29.3 / 29.4 | -8.6, -10.1, -10.2 | 82.1, 84.2, 71.8 | 0.07, 0.24 | 3, 14 |
| falco | 20 | apre +.2g | coppia ferma | 31.0 / 32.3 | -8.6, -8.6, -8.6 | 82.1, 83.7, 88.9 | 0.07, -0.17 | 3, -8 |
| falco | 20 | apre +.2g | tiene piega | 30.8 / 30.6 | -8.6, -6.8, -6.5 | 82.1, 82.5, 95.5 | 0.07, -0.14 | 3, -9 |
| falco | 20 | freno ant .3g | coppia ferma | 20.8 / 13.2 | -8.6, -8.6, -8.6 | 82.1, 134.2, 164.3 | 0.07, 0.33 | 3, 39 |
| falco | 20 | freno ant .3g | tiene piega | 30.3 / 31.5 | -8.6, -29.9, -28.7 | 82.1, 70.5, 54.9 | 0.07, 0.67 | 3, 48 |
| falco | 20 | freno post .2g | coppia ferma | 28.6 / 26.9 | -8.6, -8.6, -8.6 | 82.1, 82.6, 72.6 | 0.07, 0.32 | 3, 18 |
| falco | 20 | freno post .2g | tiene piega | 28.9 / 29.1 | -8.6, -10.9, -11.0 | 82.1, 85.9, 66.7 | 0.07, 0.32 | 3, 20 |
| saetta | 25 | chiude gas | coppia ferma | 29.7 / 29.2 | -11.4, -11.4, -11.4 | 129.0, 129.3, 125.7 | -0.25, -0.18 | 3, 7 |
| saetta | 25 | chiude gas | tiene piega | 29.7 / 29.4 | -11.4, -11.4, -12.1 | 129.0, 130.4, 125.3 | -0.25, -0.19 | 3, 7 |
| saetta | 25 | freno motore .1g | coppia ferma | 29.2 / 28.3 | -11.4, -11.4, -11.4 | 129.0, 130.7, 121.0 | -0.25, -0.10 | 3, 12 |
| saetta | 25 | freno motore .1g | tiene piega | 29.2 / 28.7 | -11.4, -11.5, -13.0 | 129.0, 133.2, 120.6 | -0.25, -0.14 | 3, 12 |
| saetta | 25 | apre +.2g | coppia ferma | 31.0 / 32.1 | -11.4, -11.4, -11.4 | 129.0, 130.9, 136.6 | -0.25, -0.42 | 3, -6 |
| saetta | 25 | apre +.2g | tiene piega | 31.1 / 31.9 | -11.4, -11.6, -10.0 | 129.0, 128.3, 137.3 | -0.25, -0.41 | 3, -6 |
| saetta | 25 | freno ant .3g | coppia ferma | 22.2 / 15.5 | -11.4, -11.4, -11.4 | 129.0, 187.9, 192.6 | -0.25, 0.19 | 3, 35 |
| saetta | 25 | freno ant .3g | tiene piega | 30.3 / 32.5 | -11.4, -35.4, -34.2 | 129.0, 111.4, 84.2 | -0.25, 0.09 | 3, 44 |
| saetta | 25 | freno post .2g | coppia ferma | 28.8 / 27.3 | -11.4, -11.4, -11.4 | 129.0, 131.7, 115.3 | -0.25, -0.03 | 3, 17 |
| saetta | 25 | freno post .2g | tiene piega | 28.7 / 28.0 | -11.4, -11.7, -13.9 | 129.0, 136.5, 115.5 | -0.25, -0.10 | 3, 17 |
| stambecco | 20 | chiude gas | coppia ferma | 29.7 / 29.2 | -6.2, -6.2, -6.2 | 78.7, 77.5, 75.7 | 0.67, 0.77 | 6, 14 |
| stambecco | 20 | chiude gas | tiene piega | 29.7 / 29.4 | -6.2, -6.2, -6.8 | 78.7, 77.7, 75.3 | 0.67, 0.76 | 6, 14 |
| stambecco | 20 | freno motore .1g | coppia ferma | 29.3 / 28.2 | -6.2, -6.2, -6.2 | 78.7, 76.0, 72.0 | 0.67, 0.89 | 6, 23 |
| stambecco | 20 | freno motore .1g | tiene piega | 29.2 / 28.7 | -6.2, -6.3, -7.6 | 78.7, 76.4, 70.9 | 0.67, 0.88 | 6, 23 |
| stambecco | 20 | apre +.2g | coppia ferma | 30.7 / 31.8 | -6.2, -6.2, -6.2 | 78.7, 80.9, 86.5 | 0.67, 0.40 | 6, -13 |
| stambecco | 20 | apre +.2g | tiene piega | 30.8 / 31.4 | -6.2, -6.0, -4.7 | 78.7, 80.3, 87.7 | 0.67, 0.42 | 6, -13 |
| stambecco | 20 | freno ant .3g | coppia ferma | 23.8 / 17.0 | -6.2, -6.2, -6.2 | 78.7, 91.1, 107.8 | 0.67, 1.01 | 6, 72 |
| stambecco | 20 | freno ant .3g | tiene piega | 30.5 / 33.0 | -6.2, -24.9, -24.1 | 78.7, 64.6, 47.7 | 0.67, 1.30 | 6, 89 |
| stambecco | 20 | freno post .2g | coppia ferma | 28.9 / 27.2 | -6.2, -6.2, -6.2 | 78.7, 74.6, 68.2 | 0.67, 1.00 | 6, 32 |
| stambecco | 20 | freno post .2g | tiene piega | 28.8 / 28.0 | -6.2, -6.4, -8.4 | 78.7, 75.1, 66.5 | 0.67, 0.98 | 6, 32 |
| zanzara | 11 | chiude gas | coppia ferma | 29.3 / 27.9 | -3.1, -3.1, -3.1 | 23.6, 23.0, 23.0 | 2.18, 2.42 | 7, 11 |
| zanzara | 11 | chiude gas | tiene piega | 29.5 / 29.4 | -3.1, -3.5, -3.5 | 23.6, 23.4, 21.4 | 2.18, 2.50 | 7, 13 |
| zanzara | 11 | freno motore .1g | coppia ferma | 28.0 / 24.7 | -3.1, -3.1, -3.1 | 23.6, 22.4, 22.2 | 2.18, 2.75 | 7, 17 |
| zanzara | 11 | freno motore .1g | tiene piega | 28.7 / 28.7 | -3.1, -4.1, -4.5 | 23.6, 23.5, 18.8 | 2.18, 2.95 | 7, 21 |
| zanzara | 11 | apre +.2g | coppia ferma | 32.1 / 35.5 | -3.1, -3.1, -3.1 | 23.6, 25.1, 25.6 | 2.18, 1.47 | 7, -7 |
| zanzara | 11 | apre +.2g | tiene piega | 31.4 / 31.7 | -3.1, -2.1, -1.9 | 23.6, 24.6, 30.1 | 2.18, 1.43 | 7, -10 |
| zanzara | 11 | freno ant .3g | coppia ferma | 15.3 / 2.5 | -3.1, -3.1, -3.1 | 23.6, 35.0, -66.8 | 2.18, -1.04 | 7, 32 |
| zanzara | 11 | freno ant .3g | tiene piega | 30.6 / 31.3 | -3.1, -12.5, -12.6 | 23.6, 16.6, 10.8 | 2.18, 5.39 | 7, 35 |
| zanzara | 11 | freno post .2g | coppia ferma | 26.9 / 21.4 | -3.1, -3.1, -3.1 | 23.6, 23.3, 21.6 | 2.18, 3.02 | 7, 23 |
| zanzara | 11 | freno post .2g | tiene piega | 27.9 / 28.8 | -3.1, -5.0, -5.5 | 23.6, 25.5, 14.5 | 2.18, 3.81 | 7, 27 |
| gabbiano | 20 | chiude gas | coppia ferma | 29.6 / 29.1 | -4.1, -4.1, -4.1 | 79.7, 79.7, 76.4 | 0.55, 0.66 | 2, 7 |
| gabbiano | 20 | chiude gas | tiene piega | 29.6 / 29.5 | -4.1, -4.4, -4.7 | 79.7, 80.3, 75.5 | 0.55, 0.65 | 2, 7 |
| gabbiano | 20 | freno motore .1g | coppia ferma | 29.2 / 28.1 | -4.1, -4.1, -4.1 | 79.7, 79.6, 72.9 | 0.55, 0.78 | 2, 13 |
| gabbiano | 20 | freno motore .1g | tiene piega | 29.2 / 28.8 | -4.1, -4.6, -5.3 | 79.7, 81.1, 71.1 | 0.55, 0.76 | 2, 13 |
| gabbiano | 20 | apre +.2g | coppia ferma | 30.8 / 31.8 | -4.1, -4.1, -4.1 | 79.7, 81.8, 87.5 | 0.55, 0.28 | 2, -11 |
| gabbiano | 20 | apre +.2g | tiene piega | 30.7 / 31.0 | -4.1, -3.6, -2.9 | 79.7, 80.7, 90.2 | 0.55, 0.31 | 2, -11 |
| gabbiano | 20 | freno ant .3g | coppia ferma | 21.1 / 12.8 | -4.1, -4.1, -4.1 | 79.7, 108.2, 149.2 | 0.55, 0.72 | 2, 45 |
| gabbiano | 20 | freno ant .3g | tiene piega | 30.0 / 32.4 | -4.1, -22.7, -22.4 | 79.7, 68.2, 49.2 | 0.55, 1.16 | 2, 55 |
| gabbiano | 20 | freno post .2g | coppia ferma | 28.7 / 27.0 | -4.1, -4.1, -4.1 | 79.7, 79.5, 69.6 | 0.55, 0.90 | 2, 19 |
| gabbiano | 20 | freno post .2g | tiene piega | 28.7 / 28.1 | -4.1, -4.9, -5.9 | 79.7, 82.1, 67.1 | 0.55, 0.87 | 2, 20 |

- Chiudere il gas: la moto **chiude la curva**, soprattutto perche' rallenta. Aprire: allarga, e a mani ferme la piega cresce di 2-5 gradi.
- Freno davanti 0,3 g, mani ferme: la moto si **raddrizza** di 13-17 gradi in 1 s (le moto grandi a 20-25 m/s), di 27 la zanzara a 11 m/s. Per tenerla giu' servono circa 18-24 Nm in piu' verso fuori (stima rapida `Fx*rho*sin(phi)*cos(e)`), 9-10 sulla zanzara.
- Freno dietro 0,2 g: raddrizza poco (3 gradi; zanzara 9). E' il modo di correggere in curva.

### 4.5 Curva stazionaria
| moto | v | piega | g lat | T ferma Nm | sterzo gr | forca mm | retro mm | h baric. m | R m | deriva ant/post gr |
|---|---|---|---|---|---|---|---|---|---|---|
| falco | 5 | 15 | 0.24 | -8.89 | 7.26 | 3.1 | 0.9 | 0.5791 | 10.6 | -0.09 / 0.46 |
| falco | 5 | 30 | 0.515 | -15.99 | 12.86 | 13.3 | 4.3 | 0.5191 | 5 | -0.34 / 0.82 |
| falco | 5 | 40 | 0.742 | -17.94 | 15.4 | 26.3 | 8.1 | 0.4603 | 3.4 | -0.1 / 1.23 |
| falco | 5 | 45 | 0.877 | -18.45 | 16.27 | 35.6 | 10.7 | 0.4261 | 2.9 | 0.33 / 1.65 |
| falco | 10 | 15 | 0.235 | -4.83 | 1.52 | 1.3 | 1.4 | 0.5804 | 43.4 | 0.02 / 0.44 |
| falco | 10 | 30 | 0.501 | -11.11 | 2.76 | 7.4 | 6 | 0.5224 | 20.3 | -0.21 / 0.77 |
| falco | 10 | 40 | 0.72 | -13.61 | 3.43 | 15.2 | 11.7 | 0.4644 | 14.2 | -0.23 / 1.18 |
| falco | 10 | 45 | 0.85 | -13.41 | 3.7 | 20.7 | 15.8 | 0.4303 | 12 | -0.06 / 1.59 |
| falco | 15 | 15 | 0.234 | -3.91 | 0.45 | -0.2 | 1.7 | 0.5809 | 98.2 | 0.04 / 0.44 |
| falco | 15 | 30 | 0.497 | -9.34 | 0.77 | 5.2 | 6.5 | 0.5235 | 46.1 | -0.17 / 0.76 |
| falco | 15 | 40 | 0.713 | -11.52 | 0.94 | 12 | 12.5 | 0.4659 | 32.2 | -0.21 / 1.15 |
| falco | 15 | 45 | 0.84 | -11.24 | 0.99 | 16.7 | 16.8 | 0.432 | 27.3 | -0.07 / 1.56 |
| falco | 22 | 15 | 0.233 | -3.38 | -0.01 | -2.9 | 2.2 | 0.5817 | 211.5 | 0.04 / 0.44 |
| falco | 22 | 30 | 0.496 | -8.23 | -0.09 | 2.2 | 7.2 | 0.5244 | 99.5 | -0.15 / 0.76 |
| falco | 22 | 40 | 0.71 | -10.15 | -0.16 | 8.6 | 13.4 | 0.467 | 69.5 | -0.2 / 1.15 |
| falco | 22 | 45 | 0.836 | -9.79 | -0.21 | 13 | 17.8 | 0.4331 | 59 | -0.08 / 1.55 |
| falco | 30 | 15 | 0.233 | -2.98 | -0.21 | -7 | 3.1 | 0.5829 | 393.2 | 0.04 / 0.45 |
| falco | 30 | 30 | 0.496 | -7.36 | -0.46 | -2.1 | 8.2 | 0.5255 | 185.1 | -0.16 / 0.77 |
| falco | 30 | 40 | 0.709 | -9.11 | -0.62 | 4.1 | 14.5 | 0.468 | 129.4 | -0.21 / 1.16 |
| falco | 30 | 45 | 0.835 | -8.75 | -0.72 | 8.4 | 19 | 0.4342 | 109.8 | -0.09 / 1.56 |
| falco | 40 | 15 | 0.234 | -2.5 | -0.34 | -14 | 4.5 | 0.5847 | 697.7 | 0.03 / 0.46 |
| falco | 40 | 30 | 0.496 | -6.3 | -0.68 | -9.1 | 9.8 | 0.5272 | 328.7 | -0.18 / 0.79 |
| falco | 40 | 40 | 0.709 | -7.88 | -0.9 | -3 | 16.3 | 0.4695 | 230 | -0.23 / 1.18 |
| falco | 40 | 45 | 0.836 | -7.57 | -1.02 | 1.2 | 21 | 0.4356 | 195.1 | -0.12 / 1.59 |
| falco | 55 | 15 | 0.235 | -1.74 | -0.48 | -28 | 7.2 | 0.5885 | 1310.9 | -0.01 / 0.5 |
| falco | 55 | 30 | 0.498 | -4.54 | -0.9 | -23.2 | 12.8 | 0.5305 | 619 | -0.23 / 0.84 |
| falco | 55 | 40 | 0.712 | -5.81 | -1.16 | -17.1 | 19.8 | 0.4724 | 433.2 | -0.3 / 1.25 |
| falco | 55 | 45 | 0.839 | -5.58 | -1.31 | -12.9 | 24.7 | 0.4382 | 367.4 | -0.19 / 1.69 |
| saetta | 5 | 15 | 0.24 | -10.98 | 7.28 | 3 | 0.7 | 0.5646 | 10.6 | -0.06 / 0.47 |
| saetta | 5 | 30 | 0.512 | -19.6 | 12.87 | 12.5 | 3.8 | 0.5061 | 5 | -0.27 / 0.85 |
| saetta | 5 | 40 | 0.735 | -22.4 | 15.34 | 24.6 | 7.3 | 0.449 | 3.5 | -0.1 / 1.24 |
| saetta | 5 | 45 | 0.866 | -23.45 | 16.15 | 33.2 | 9.6 | 0.4158 | 2.9 | 0.25 / 1.6 |
| saetta | 10 | 15 | 0.234 | -6.53 | 1.52 | 1.6 | 0.9 | 0.566 | 43.6 | 0.03 / 0.44 |
| saetta | 10 | 30 | 0.498 | -14.56 | 2.76 | 7.4 | 5.3 | 0.5097 | 20.5 | -0.16 / 0.81 |
| saetta | 10 | 40 | 0.715 | -18.27 | 3.42 | 14.9 | 10.7 | 0.4534 | 14.3 | -0.21 / 1.19 |
| saetta | 10 | 45 | 0.843 | -18.71 | 3.68 | 20.1 | 14.5 | 0.4203 | 12.1 | -0.09 / 1.55 |
| saetta | 15 | 15 | 0.232 | -5.55 | 0.46 | 0.7 | 1 | 0.5665 | 98.7 | 0.05 / 0.44 |
| saetta | 15 | 30 | 0.495 | -12.72 | 0.78 | 5.9 | 5.5 | 0.5108 | 46.4 | -0.12 / 0.79 |
| saetta | 15 | 40 | 0.708 | -16.15 | 0.94 | 12.4 | 11.2 | 0.455 | 32.4 | -0.19 / 1.16 |
| saetta | 15 | 45 | 0.834 | -16.52 | 1 | 17 | 15.2 | 0.4221 | 27.5 | -0.09 / 1.52 |
| saetta | 22 | 15 | 0.232 | -5.01 | 0 | -0.7 | 1 | 0.5671 | 212.7 | 0.06 / 0.44 |
| saetta | 22 | 30 | 0.493 | -11.64 | -0.08 | 4.1 | 5.6 | 0.5116 | 100.1 | -0.11 / 0.79 |
| saetta | 22 | 40 | 0.705 | -14.8 | -0.14 | 10.3 | 11.4 | 0.456 | 70 | -0.18 / 1.15 |
| saetta | 22 | 45 | 0.83 | -15.09 | -0.18 | 14.5 | 15.6 | 0.4232 | 59.4 | -0.09 / 1.51 |
| saetta | 30 | 15 | 0.232 | -4.65 | -0.19 | -3 | 0.9 | 0.5681 | 395.6 | 0.06 / 0.44 |
| saetta | 30 | 30 | 0.493 | -10.87 | -0.43 | 1.8 | 5.7 | 0.5125 | 186.3 | -0.11 / 0.79 |
| saetta | 30 | 40 | 0.704 | -13.87 | -0.58 | 7.7 | 11.6 | 0.4569 | 130.4 | -0.18 / 1.15 |
| saetta | 30 | 45 | 0.828 | -14.12 | -0.67 | 11.9 | 15.8 | 0.4241 | 110.7 | -0.1 / 1.5 |
| saetta | 40 | 15 | 0.232 | -4.23 | -0.3 | -6.8 | 0.8 | 0.5696 | 702.8 | 0.05 / 0.45 |
| saetta | 40 | 30 | 0.493 | -9.99 | -0.62 | -2.1 | 5.7 | 0.514 | 331.1 | -0.11 / 0.8 |
| saetta | 40 | 40 | 0.704 | -12.82 | -0.83 | 3.9 | 11.7 | 0.4582 | 231.8 | -0.19 / 1.16 |
| saetta | 40 | 45 | 0.828 | -13.08 | -0.93 | 8 | 16 | 0.4253 | 196.9 | -0.11 / 1.51 |
| saetta | 55 | 15 | 0.233 | -3.52 | -0.39 | -14.4 | 0.4 | 0.5728 | 1325.1 | 0.03 / 0.47 |
| saetta | 55 | 30 | 0.493 | -8.48 | -0.78 | -9.7 | 5.5 | 0.5168 | 624.9 | -0.14 / 0.82 |
| saetta | 55 | 40 | 0.705 | -11.04 | -1.01 | -3.8 | 11.9 | 0.4606 | 437.6 | -0.21 / 1.19 |
| saetta | 55 | 45 | 0.83 | -11.32 | -1.14 | 0.3 | 16.3 | 0.4276 | 371.6 | -0.14 / 1.55 |
| stambecco | 5 | 15 | 0.251 | -10.12 | 9.13 | 6.6 | 0.9 | 0.6734 | 10.1 | -0.13 / 0.11 |
| stambecco | 5 | 30 | 0.536 | -13.98 | 15.49 | 27 | 5.7 | 0.5981 | 4.8 | -0.35 / 0.39 |
| stambecco | 5 | 40 | 0.771 | -12.18 | 17.97 | 52.1 | 10.8 | 0.5252 | 3.3 | 0.17 / 1.12 |
| stambecco | 5 | 45 | 0.91 | -11.1 | 18.73 | 69.6 | 14.2 | 0.4831 | 2.8 | 0.9 / 1.87 |
| stambecco | 10 | 15 | 0.245 | -4.48 | 2.29 | 2.8 | 1.6 | 0.6757 | 41.7 | 0.02 / 0.09 |
| stambecco | 10 | 30 | 0.524 | -9.53 | 3.89 | 14.6 | 8.9 | 0.6034 | 19.5 | -0.21 / 0.35 |
| stambecco | 10 | 40 | 0.756 | -10.3 | 4.53 | 28.8 | 18 | 0.5314 | 13.5 | -0.08 / 1.08 |
| stambecco | 10 | 45 | 0.895 | -8.94 | 4.73 | 38.5 | 24.4 | 0.4893 | 11.4 | 0.26 / 1.82 |
| stambecco | 15 | 15 | 0.243 | -3.15 | 1.02 | 0 | 2 | 0.6767 | 94.3 | 0.05 / 0.08 |
| stambecco | 15 | 30 | 0.52 | -7.22 | 1.52 | 10.2 | 9.7 | 0.6052 | 44.1 | -0.16 / 0.33 |
| stambecco | 15 | 40 | 0.748 | -7.82 | 1.55 | 22.2 | 19.3 | 0.534 | 30.7 | -0.07 / 1.06 |
| stambecco | 15 | 45 | 0.885 | -6.56 | 1.51 | 30.2 | 26.2 | 0.4922 | 25.9 | 0.22 / 1.77 |
| stambecco | 22 | 15 | 0.243 | -2.43 | 0.47 | -5 | 2.5 | 0.6783 | 203.4 | 0.06 / 0.08 |
| stambecco | 22 | 30 | 0.518 | -5.79 | 0.48 | 4.5 | 10.5 | 0.607 | 95.3 | -0.14 / 0.33 |
| stambecco | 22 | 40 | 0.745 | -6.1 | 0.23 | 15.5 | 20.4 | 0.536 | 66.2 | -0.06 / 1.05 |
| stambecco | 22 | 45 | 0.881 | -4.79 | 0.05 | 22.7 | 27.5 | 0.4943 | 56 | 0.2 / 1.76 |
| stambecco | 30 | 15 | 0.242 | -1.94 | 0.24 | -12.7 | 3.2 | 0.6807 | 378.8 | 0.05 / 0.08 |
| stambecco | 30 | 30 | 0.517 | -4.79 | 0.05 | -3.6 | 11.4 | 0.6092 | 177.4 | -0.14 / 0.33 |
| stambecco | 30 | 40 | 0.744 | -4.92 | -0.33 | 7 | 21.7 | 0.5381 | 123.3 | -0.07 / 1.06 |
| stambecco | 30 | 45 | 0.88 | -3.61 | -0.57 | 13.9 | 29 | 0.4964 | 104.3 | 0.18 / 1.78 |
| stambecco | 40 | 15 | 0.242 | -1.42 | 0.1 | -25.5 | 4.2 | 0.6845 | 673.9 | 0.04 / 0.08 |
| stambecco | 40 | 30 | 0.517 | -3.69 | -0.2 | -16.6 | 12.8 | 0.6127 | 315.5 | -0.16 / 0.34 |
| stambecco | 40 | 40 | 0.744 | -3.69 | -0.67 | -6.3 | 23.6 | 0.5412 | 219.1 | -0.1 / 1.09 |
| stambecco | 40 | 45 | 0.881 | -2.45 | -0.96 | 0.4 | 31.2 | 0.4993 | 185.1 | 0.13 / 1.84 |
| stambecco | 55 | 15 | 0.242 | -0.71 | -0.02 | -51.3 | 5.5 | 0.6924 | 1273.6 | 0 / 0.1 |
| stambecco | 55 | 30 | 0.518 | -2.1 | -0.44 | -42.6 | 15 | 0.6196 | 595.7 | -0.23 / 0.38 |
| stambecco | 55 | 40 | 0.748 | -1.89 | -1 | -32.6 | 26.7 | 0.5473 | 412.5 | -0.18 / 1.18 |
| stambecco | 55 | 45 | 0.887 | -0.72 | -1.4 | -26.3 | 34.9 | 0.505 | 347.6 | 0.03 / 2.02 |
| zanzara | 5 | 15 | 0.248 | -3.19 | 6.86 | 3.5 | 0.2 | 0.5793 | 10.3 | -0.12 / 0.09 |
| zanzara | 5 | 30 | 0.536 | -6.32 | 11.86 | 15.3 | 2.6 | 0.5183 | 4.8 | -0.36 / 0.46 |
| zanzara | 5 | 40 | 0.784 | -6.71 | 14.09 | 26.5 | 5.8 | 0.4585 | 3.2 | 0.22 / 1.45 |
| zanzara | 10 | 15 | 0.244 | -1.32 | 1.71 | 0.5 | 0.8 | 0.5804 | 41.8 | 0 / 0.08 |
| zanzara | 10 | 30 | 0.523 | -3.32 | 2.74 | 7.4 | 4.5 | 0.521 | 19.5 | -0.25 / 0.41 |
| zanzara | 10 | 40 | 0.755 | -3.43 | 3.1 | 15.3 | 9.5 | 0.4617 | 13.5 | -0.05 / 1.3 |
| zanzara | 10 | 45 | 0.895 | -2.07 | 2.5 | 18.8 | 13.5 | 0.4271 | 11.4 | 0.37 / 3.08 |
| zanzara | 14 | 15 | 0.243 | -0.94 | 0.86 | -1.9 | 1 | 0.581 | 82.2 | 0.02 / 0.07 |
| zanzara | 14 | 30 | 0.52 | -2.5 | 1.15 | 4.2 | 5.1 | 0.5219 | 38.4 | -0.22 / 0.4 |
| zanzara | 14 | 40 | 0.749 | -2.38 | 1.07 | 11 | 10.3 | 0.4628 | 26.7 | -0.05 / 1.28 |
| zanzara | 14 | 45 | 0.888 | -1.1 | 0.56 | 14.4 | 14.4 | 0.4283 | 22.5 | 0.32 / 2.66 |
| gabbiano | 5 | 15 | 0.246 | -6.8 | 8.12 | 3.5 | 0.2 | 0.579 | 10.4 | -0.13 / 0.1 |
| gabbiano | 5 | 30 | 0.528 | -11.51 | 13.93 | 14.5 | 2.6 | 0.5183 | 4.8 | -0.4 / 0.36 |
| gabbiano | 5 | 40 | 0.762 | -11.73 | 16.29 | 28.2 | 5.6 | 0.4586 | 3.3 | 0.03 / 1.1 |
| gabbiano | 5 | 45 | 0.904 | -11.04 | 17.02 | 37.7 | 7.6 | 0.4238 | 2.8 | 0.67 / 1.86 |
| gabbiano | 10 | 15 | 0.241 | -2.88 | 2.04 | 1.1 | 0.5 | 0.5804 | 42.3 | 0.01 / 0.07 |
| gabbiano | 10 | 30 | 0.515 | -6.66 | 3.42 | 7.5 | 3.9 | 0.5216 | 19.8 | -0.25 / 0.3 |
| gabbiano | 10 | 40 | 0.742 | -7.38 | 3.95 | 15.2 | 8.3 | 0.4629 | 13.7 | -0.16 / 1 |
| gabbiano | 10 | 45 | 0.879 | -6.43 | 4.12 | 20.3 | 11.5 | 0.4284 | 11.6 | 0.12 / 1.68 |
| gabbiano | 15 | 15 | 0.24 | -1.99 | 0.9 | -1 | 0.5 | 0.5811 | 95.7 | 0.03 / 0.07 |
| gabbiano | 15 | 30 | 0.512 | -4.92 | 1.31 | 4.6 | 4.2 | 0.5227 | 44.8 | -0.2 / 0.29 |
| gabbiano | 15 | 40 | 0.736 | -5.25 | 1.28 | 11.1 | 8.8 | 0.4645 | 31.2 | -0.15 / 0.98 |
| gabbiano | 15 | 45 | 0.871 | -4.18 | 1.23 | 15.3 | 12.1 | 0.4302 | 26.3 | 0.09 / 1.63 |
| gabbiano | 22 | 15 | 0.239 | -1.48 | 0.4 | -4.9 | 0.5 | 0.5822 | 206.1 | 0.04 / 0.07 |
| gabbiano | 22 | 30 | 0.511 | -3.84 | 0.37 | 0.3 | 4.3 | 0.5239 | 96.6 | -0.19 / 0.29 |
| gabbiano | 22 | 40 | 0.734 | -3.92 | 0.09 | 6.3 | 9 | 0.4658 | 67.2 | -0.15 / 0.98 |
| gabbiano | 22 | 45 | 0.868 | -2.79 | -0.08 | 10.1 | 12.5 | 0.4316 | 56.8 | 0.07 / 1.63 |
| gabbiano | 30 | 15 | 0.239 | -1.11 | 0.19 | -11 | 0.4 | 0.5839 | 383.2 | 0.03 / 0.07 |
| gabbiano | 30 | 30 | 0.511 | -3.05 | -0.03 | -6 | 4.3 | 0.5256 | 179.6 | -0.2 / 0.3 |
| gabbiano | 30 | 40 | 0.735 | -3.03 | -0.43 | -0.3 | 9.3 | 0.4673 | 124.9 | -0.17 / 0.99 |
| gabbiano | 30 | 45 | 0.869 | -1.96 | -0.67 | 3.4 | 12.8 | 0.4331 | 105.6 | 0.04 / 1.66 |

Per la stessa accelerazione laterale la moto piega **piu'** di atan(g): a 45 gradi fa 0,83-0,91 g, non 1. La forca si chiude di 10-39 mm a 45 gradi fra 10 e 22 m/s; ad alta velocita' il tiro dell'aria la riapre.

### 4.6 Busto
Mani libere e busto 10 gradi da una parte: dopo 1 s la moto piega di 1,5-5,5 gradi, dopo 3 s di 4-9 (zanzara a 11 m/s: 7 e 14). **Il corpo da solo fa girare piano; lo sterzo fa girare forte.** In curva a 30 gradi, busto 14 gradi dentro: servono 2-3,5 Nm in meno. L'aumento di g a pari piega (0,50 -> 0,54-0,67) esce da una lettura istantanea a velocita' non fissa: prenderlo solo come segno, non come numero.

### 4.7 Frenare dritto
| | 0,3 g | 0,6 g | 0,9 g | limite stoppie | limite impennata |
|---|---|---|---|---|---|
| falco: forca mm, becco gr | 34, -2,1 | 66, -4,2 | 76, -5,3 | 1,23 g | 1,11 g |
| saetta | 30, -1,9 | 59, -3,9 | 69, -5,0 | 1,22 | 1,19 |
| stambecco | 61, -3,0 | 118, -6,1 | 131, -7,5 | 1,21 | 1,07 |
| zanzara | 31, -2,2 | 38, -3,2 | ruota davanti bloccata | 1,22 | 0,81 |
| gabbiano | 39, -2,0 | 63, -3,5 | 71, -4,4 | 1,44 | 0,96 |

Frenata 80% davanti. Limiti = `b/h` e `a/h` da fermi, senza aria ne' affondamento.

### 4.8 Weave e wobble (CALCOLATO; rad/s / smorzamento 1/s; Hz = rad/s : 6,28)
| | weave 20 m/s | weave 30 | weave forte | wobble 12 | wobble 30 | wobble forte |
|---|---|---|---|---|---|---|
| falco | 17,3/-7,2 | 23,1/-4,6 | 27,9/-1,7 @50 | 53,4/-5,0 | 48,6/-3,0 | 44,0/-1,1 @50 |
| saetta | 16,2/-7,2 | 22,0/-4,6 | 28,6/-0,2 @70 | 55,6/-3,6 | 53,8/-3,1 | 47,9/-1,6 @70 |
| stambecco | 15,0/-7,0 | 21,9/-5,7 | 29,0/-2,0 @50 | 50,4/-6,4 | 43,1/-4,2 | 36,7/-1,8 @50 |
| gabbiano | 18,1/-5,9 | 22,8/-3,9 @28 | 25,4/-2,5 @35 | 55,2/-7,8 | 47,1/-5,2 @28 | 44,3/-3,9 @35 |
| zanzara | 13,4/-6,8 @12 | - | 15,1/-7,1 @14 | 57,2/-10,0 | - | 55,7/-10,3 @14 |

Letteratura: weave 0-4 Hz, wobble 4-10 Hz. Qui weave 2-4,6 Hz, wobble 6-9 Hz: il weave delle moto grandi oltre i 30 m/s passa di poco i 4 Hz, come nella GSX-R di Sharp (28,5 rad/s = 4,5 Hz).
Sotto 5-6 m/s la moto senza mani e' instabile (parte reale +0,7...+1,2 a 5 m/s). In piega il wobble e' meno smorzato (saetta 30 gradi a 12 m/s: -0,7).
Effetti provati: smorzatore tolto -> wobble instabile (saetta +2,1 a 30 m/s). Telaio rigido -> wobble piu' smorzato da lento, **meno da veloce** (falco da +0,4 a +3,0 a 50 m/s, con smorzatore 2,5): la torsione va tenuta.

### 4.9 Dosso di 20 mm lungo 0,3 m, piega 35 gradi
Lo sterzo da' un colpo di 40-85 gradi/s che si spegne; la piega si muove di 1 grado al massimo; il carico va da quasi zero a 2100-4000 N. Nessuna caduta.

## 5. Banco di prova: bersagli e tolleranze
Tolleranze STIMA. La colonna «valore» viene da 4 salvo dove indicato.

| # | prova | misura | valore | tolleranza |
|---|---|---|---|---|
| 1 | volo libero senza attriti 0,2 s | energia | costante | 0,05% a 1/10000 s |
| 2 | curva 30 gradi, 20-22 m/s | g laterale | 0,49-0,52 | +-0,03 |
| 3 | curva 45 gradi, 22 m/s (falco, saetta, stambecco, gabbiano) | g laterale | 0,836 / 0,83 / 0,88 / 0,87 | +-0,04 |
| 4 | curva 30 gradi | coppia ferma | sempre in fuori: falco -8...-11, saetta -11...-15, scooter e enduro -3...-10 | +-4 Nm, segno obbligatorio |
| 5 | falco, 30 gradi | velocita' a cui lo sterzo e' nullo | 21 m/s | +-4 |
| 6 | falco 45 gradi a 15 m/s | forca / retro | +17 / +17 mm | +-6 |
| 7 | entrata «normale» 20 m/s | tempo 10-90% | 0,7-0,9 s | +-0,2 |
| 8 | entrata «normale» 20 m/s | corsa massima | 40-44 gr/s | 35-60 |
| 9 | entrata «svelta» 20 m/s | corsa massima | 83-101 gr/s | 75-115 |
| 10 | saetta «svelta» 20 -> 45 -> 60 m/s | corsa massima | 101 -> 57 -> 44 | deve calare; ciascuno +-15 |
| 11 | entrata a 10 m/s | sterzo contrario | 2-5 gradi fra 0,15 e 0,25 s | presente, ripassa 0 entro 0,5 s |
| 12 | entrata a 20 m/s | sterzo contrario | 0,8-2,6 gradi a 0,1-0,16 s | presente |
| 13 | ogni entrata | contatto anteriore verso fuori | 0,13-0,37 m (0,08-0,2 oltre 40 m/s) | +-0,1, prima della piega |
| 14 | entrata 20 m/s | meta' imbardata meno meta' piega | 0...0,07 s | entro 0,15 s |
| 15 | entrata | sorpasso della piega | 0-2,2 gradi | sotto 4 |
| 16 | 0,5 Hz, 15-30 m/s | fase coppia -> piega | -100...-110 gradi | +-15 |
| 17 | rovesciata +-30, «svelta», 20 m/s | tempo da +27 a -27 | 0,49-0,62 s | 0,4-0,8 |
| 18 | rovesciata | carico totale | minimo 0,6-0,9, massimo 1,15-1,45 | deve esserci |
| 19 | 30 gradi, 20 m/s, freno ant 0,3 g, mani ferme | piega dopo 1 s | 13-17 gradi (zanzara a 11 m/s: 2,5) | deve calare di 8-25 |
| 20 | idem tenendo la piega | coppia in piu' in fuori | 18-24 Nm (moto grandi) | +-8 |
| 21 | 30 gradi, 20 m/s, gas chiuso | raggio dopo 1 s | -3...-6% | deve calare |
| 22 | 30 gradi, +0,2 g | raggio dopo 1 s | +6...+16% | deve crescere |
| 23 | frenata 0,6 g | forca | falco 66, saetta 59, stambecco 118, gabbiano 63 mm | +-25% |
| 24 | senza mani, 20-30 m/s | weave | 2,4-3,7 Hz, smorz. <= -3,9 | +-0,6 Hz, sempre negativo |
| 25 | senza mani, 12-30 m/s | wobble | 6,9-9 Hz, smorz. <= -3 | 6-10 Hz, sempre negativo |
| 26 | senza mani, 5 m/s | crescita della piega | +0,7...+1,2 1/s | deve cadere da sola |
| 27 | senza mani, da circa 8 m/s | stabilita' | rientra | soglia 6-9 m/s |
| 28 | mani libere, busto 10 gradi, 20 m/s | piega a 1 s / 3 s | 2-3 / 6-8 gradi | +-50% |
| 29 | dosso 20 mm in piega 35, 20 m/s | piega persa | <= 1 grado | <= 3 |
| 30 | 15 s di pieghe a caso e dossi, >= 10 m/s | cadute | 0 su 156 | 0 |
| 31 | passo 1/480 contro 1/7680 | smorzamento del wobble | uguale | +-15% |
| 32 | costo in Node | ms a fotogramma | 0,11-0,12 | < 0,5 |

**Due numeri misurati da altri per orientarsi.** Corsa di rollio massima 58,2 gr/s in una prova di frenata in curva (TU Darmstadt; visto solo nell'estratto di ricerca, non nel documento: trattarlo come LETTERATURA da confermare). Slalom con scooter e 250/600: frequenza di base 0,42 Hz a 45 km/h con birilli a 15 m, e coppia di sterzo come ingresso principale (MDPI 13/3/198). Una tabella di corse di rollio massime misurate per tipo di moto **non l'ho trovata**.

## 6. Come portarlo nel gioco
1. Nuovo solutore per la moto del giocatore: struttura di `moto_rif.mjs`, parametri di `moto_dati.mjs`, 480 Hz con Adams-Bashforth 2. Le matrici vanno preallocate (oggi crea molte liste: da misurare la raccolta della memoria nel browser, che non ho provato).
2. Togliere `aMz`, `aMy`, `aMx` e `contro`. Comando del giocatore -> piega voluta -> coppia (2.8).
3. Il manubrio disegnato deve usare `del`, la forca `xf`, il forcellone `th`, il busto `be`. Anche la sola parte visiva, con questi segnali in ritardo fra loro, toglie l'effetto paletto.
4. Limite della piega chiesta: non oltre circa 6 gradi per ogni m/s sotto i 7 m/s, e mai oltre la presa.
5. Impennata, stoppie, perdita di aderenza in piega, salti e cadute **non sono stati provati** con questo modello.

**Impostazione permissiva** (forze sempre vere, cambia chi guida): `Tmax` da 60 a 120 Nm, `pmax` da 0,7 a 1,6; freno ridotto da un ABS in curva; termine del freno davanti sempre attivo; aiuto sotto gli 8 m/s piu' forte. Non alzare invece `mu` oltre 1,1 e non rimettere il momento che tiene la piega. STIMA: non provata con un giocatore.

## 7. Bassa velocita'
Sotto gli 8 m/s serve un aiuto dichiarato (piedi, ginocchia, equilibrio) che svanisce:
```
s = clamp((8-v)/4, 0, 1)
M = s*q*(m*g*h*(phi-fr) + 0.35*m*g*h*(phi'-pr)) ,  |M| <= 0.3*m*g*h      (riporta la piega verso fr)
```
| q | cadute a 3 m/s su 4: falco, stambecco | 4-7 m/s, tutte le moto | momento massimo usato, parte di m*g*h, da 4 m/s |
|---|---|---|---|
| 0 | 3, 4 | 0 | - |
| 0,3 | 0, 2 | 0 | 0,04 |
| 0,6 | 0, 0 | 0 | 0,08 |
| 1,0 | 0, 0 | 0 | 0,11 |

Pieghe chieste fino a 6 gradi per m/s (massimo 30). Le altre tre moto non cadono mai neppure a q=0. **Consiglio q = 0,6.** Sotto i 3 m/s e da fermi non provato.
Prova dura senza aiuto, pieghe fino a 32-45 gradi: a 7 m/s 2 cadute su 30 (saetta svelta), a 5 m/s 2 su 30, zanzara a 4 m/s 2 su 6.

## 8. Limiti di questo lavoro
- Le cinque moto sono GSX-R riportate in scala: inerzie, baricentri, molle, smorzatori, presa e CdA sono stime. Gli andamenti sono solidi, i valori singoli no.
- Le gomme di scooter ed enduro usano i coefficienti di una sportiva con presa ridotta.
- Manca la flessione della forcella (presente nei modelli a 16 gradi).
- A 45-70 m/s, in stile «normale», saetta non raggiunge la piega chiesta in 1,5 s: e' il limite delle braccia, non un errore.
- La coda lenta a 10 m/s e' un difetto di chi guida, da sistemare con un integrale piccolo.

## 9. Fonti
- Sharp, Evangelou, Limebeer 2004, *Advances in the modelling of motorcycle dynamics*: https://spiral.imperial.ac.uk/bitstreams/ac67b0dc-1a1b-4608-bf6c-a843d37764ba/download . Masse e inerzie GSX-R1000, gomme, rilassamento, busto, grafici di confronto.
- Slalom su quattro mezzi, Machines 2025, 13(3), 198 (tabella 1): https://doi.org/10.3390/machines13030198
- Passigato e altri, Appl. Sci. 2020, 10(19), 6826, https://doi.org/10.3390/app10196826 : torsione 163000 Nm/rad, flessione forcella 55300, braccia 1053 Nm/rad e 19,28 Nms/rad, wobble 7-10 Hz.
- Machines 2020, 8(2), 24, https://doi.org/10.3390/machines8020024 : wobble 4-10 Hz. Appl. Sci. 2020, 10(5), 1754, https://doi.org/10.3390/app10051754 : soglie di perdita di controllo in frenata (sterzo 39,5 gr/s; imbardata 0,269 rad/s).
- arXiv 2410.07973, tabella 3: parametri GSX-R1000. PMC8512544: altro insieme di inerzie.
- Wikipedia in inglese: *Bicycle and motorcycle dynamics*, *Weave and wobble*, *Countersteering*, *Yamaha MT-07*, *Yamaha Tenere 700*, *Honda SH300i*, *Piaggio Zip*, *Yamaha YZF-R1*, *Honda CBR1000RR*, *Suzuki GSX-R1000*.
- Indice di Koch e indice di rollio: definizione da Wikipedia e da estratti di Cossalter-Sadauckas 2006 (non letto intero).

Licenze: usati solo numeri e formule; tutto il codice di questa cartella (fuori da `src/`) e' scritto da zero. PMC11550194 e' CC BY-NC-ND: non copiarne testo o figure.

## 10. File
`moto_rif.mjs` modello; `moto_dati.mjs` cinque moto; `gsxr.mjs` GSX-R; `pilota.mjs` chi guida; `guadagni.json`, `avanti.json`, `coppie.json` tabelle; `lin.mjs` curva stazionaria e linearizzazione; prove: `t1` energia, `t2` Sharp, `t3` cinque moto, `t4` passo, `man1` entrata, `man2` gas/freno/rovesciata/busto/dossi/frenata, `rob` corse a caso, `lento` bassa velocita', `costo` tempo. `tutto.sh` rifa' le tabelle se cambiano i dati.
