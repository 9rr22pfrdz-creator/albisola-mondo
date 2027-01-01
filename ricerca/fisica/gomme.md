# Pneumatici d'auto e di moto: dati veri, confronto col modello, formule da mettere

Tutte le prove si rifanno con gli script in `gomme/s` (`finale.mjs`, `confronta.mjs`, `moto.mjs`, `lancio.mjs`). Il codice del gioco non e' stato toccato: la versione corretta e' una copia in `gomme/s/nuovo/js`, le differenze sono in `gomme/gomma.diff`.
Sigle: MISURATO = viene da prove vere; LETTERATURA = parametri pubblicati, spesso ricavati da prove; STIMA = mia.

## 1. Il difetto trovato: perche' le auto si ribaltano
In `js/telaio.js` lo strisciamento si divide per `Vn = max(|Vx|, |wr|)`. Quando l'auto va di traverso (oltre i 70 gradi circa) Vx e wr tendono a zero, quindi:
1. `Vn < 0,3` blocca lo strisciamento a 1,15, cioe' subito dopo il picco: la gomma che striscia di lato tiene come se fosse al massimo;
2. `Vn < 6` accende il blocco «da fermo» anche a 90 km/h di traverso e porta la forza a 1,08 volte il massimo.

Presa laterale di `ponente` spinta di lato a 15 m/s, secondo l'angolo:

| gradi | oggi | vera TMeasy | proposta |
|---|---|---|---|
| 8 | 1,04 | 0,98 | 1,05 |
| 20 | 0,96 | 0,92 | 0,93 |
| 45 | 0,91 | 0,84 | 0,84 |
| 60 | 0,91 | 0,83 | 0,83 |
| 75 | **1,09** | 0,82 | 0,83 |
| 90 | **1,12** | 0,82 | 0,82 |

Prova `lancio.mjs`: auto su asfalto piano, senza muri ne' cordoli, lanciata di lato a 22-90 km/h, nessuno alla guida, ruote libere (SSF = mezza carreggiata / altezza del baricentro). Oggi:
```
ponente   SSF 1.40 | 21.6km/h mu 1.02 piega max 6 | 36km/h mu 1.02 piega max 6 | 54km/h mu 1.02 piega max 6 | 72km/h mu 1.02 piega max 6 | 90km/h mu 1.02 piega max 6 | 
pulce     SSF 1.21 | 21.6km/h mu 0.86 piega max 116 RIBALTA | 36km/h mu 0.89 piega max 180 RIBALTA | 54km/h mu 0.89 piega max 180 RIBALTA | 72km/h mu 0.89 piega max 180 RIBALTA | 90km/h mu 0.89 piega max 180 RIBALTA | 
falesia   SSF 1.54 | 21.6km/h mu 1.17 piega max 4 | 36km/h mu 1.17 piega max 4 | 54km/h mu 1.17 piega max 5 | 72km/h mu 1.17 piega max 4 | 90km/h mu 1.17 piega max 4 | 
lampo     SSF 1.69 | 21.6km/h mu 1.31 piega max 25 | 36km/h mu 1.29 piega max 180 RIBALTA | 54km/h mu 1.29 piega max 180 RIBALTA | 72km/h mu 1.29 piega max 179 RIBALTA | 90km/h mu 1.29 piega max 180 RIBALTA | 
squalo    SSF 1.86 | 21.6km/h mu 1.43 piega max 3 | 36km/h mu 1.44 piega max 3 | 54km/h mu 1.44 piega max 3 | 72km/h mu 1.44 piega max 3 | 90km/h mu 1.44 piega max 3 | 
camoscio  SSF 1.04 | 21.6km/h mu 0.92 piega max 106 RIBALTA | 36km/h mu 0.93 piega max 109 RIBALTA | 54km/h mu 0.93 piega max 109 RIBALTA | 72km/h mu 0.93 piega max 109 RIBALTA | 90km/h mu 0.93 piega max 109 RIBALTA | 
mulo      SSF 1.07 | 21.6km/h mu 0.87 piega max 106 RIBALTA | 36km/h mu 0.87 piega max 180 RIBALTA | 54km/h mu 0.87 piega max 179 RIBALTA | 72km/h mu 0.87 piega max 180 RIBALTA | 90km/h mu 0.87 piega max 179 RIBALTA | 
```
Cioe' pulce, lampo, camoscio e mulo si ribaltano da sole. Lampo ha SSF 1,69 e ci riesce solo perche' le sue gomme arrivano a 1,65 volte il peso, cosa che nessuna gomma stradale fa. Con la gomma proposta nessuna si ribalta:
```
ponente   SSF 1.40 | 21.6km/h mu 0.81 piega max 5 | 36km/h mu 0.79 piega max 5 | 54km/h mu 0.78 piega max 5 | 72km/h mu 0.78 piega max 5 | 90km/h mu 0.77 piega max 5 | 
pulce     SSF 1.21 | 21.6km/h mu 0.73 piega max 6 | 36km/h mu 0.71 piega max 6 | 54km/h mu 0.70 piega max 6 | 72km/h mu 0.70 piega max 6 | 90km/h mu 0.70 piega max 6 | 
falesia   SSF 1.54 | 21.6km/h mu 0.87 piega max 4 | 36km/h mu 0.85 piega max 4 | 54km/h mu 0.84 piega max 4 | 72km/h mu 0.84 piega max 4 | 90km/h mu 0.83 piega max 4 | 
lampo     SSF 1.69 | 21.6km/h mu 0.95 piega max 3 | 36km/h mu 0.93 piega max 3 | 54km/h mu 0.92 piega max 3 | 72km/h mu 0.91 piega max 4 | 90km/h mu 0.91 piega max 3 | 
squalo    SSF 1.86 | 21.6km/h mu 1.01 piega max 2 | 36km/h mu 0.98 piega max 3 | 54km/h mu 0.97 piega max 2 | 72km/h mu 0.96 piega max 3 | 90km/h mu 0.96 piega max 2 | 
camoscio  SSF 1.04 | 21.6km/h mu 0.66 piega max 8 | 36km/h mu 0.65 piega max 8 | 54km/h mu 0.64 piega max 8 | 72km/h mu 0.64 piega max 8 | 90km/h mu 0.64 piega max 8 | 
mulo      SSF 1.07 | 21.6km/h mu 0.67 piega max 6 | 36km/h mu 0.65 piega max 6 | 54km/h mu 0.65 piega max 6 | 72km/h mu 0.64 piega max 6 | 90km/h mu 0.64 piega max 6 | 
```
Correggendo **solo** Vn (cartella `soloVt`) da 36 km/h in su non si ribalta piu' nessuna; a 22 km/h pulce, camoscio e mulo ancora si', per colpa del blocco «da fermo» fino a 6 m/s: va portato a 3 m/s e il tetto da 1,08 a 1.
Soglia di ribaltamento (`soglia.mjs`): si alza la presa finche' l'auto lanciata di lato a 15 m/s si ribalta.

| veicolo | SSF | presa che ribalta, oggi | presa che ribalta, proposta | forza di lato / peso alla soglia (oggi; proposta) |
|---|---|---|---|---|
| ponente | 1,40 | 1,06 | 1,34 | 1,23; 1,26 |
| pulce | 1,21 | 0,96 | 1,32 | 1,03; 1,12 |
| falesia | 1,54 | 1,04 | 1,40 | 1,42; 1,41 |
| lampo | 1,69 | 1,00 | 1,42 | 1,65; 1,56 |
| squalo | 1,86 | 1,08 | 1,50 | 1,83; 1,75 |
| camoscio | 1,04 | 0,88 | 1,18 | 0,85; 0,90 |
| mulo | 1,07 | 0,90 | 1,18 | 0,89; 0,92 |

Oggi tutte le auto stanno fra il 12% sotto e l'8% sopra la soglia: basta un niente. Masse, baricentri e sospensioni invece danno soglie sensate (0,82-0,98 volte SSF): non vanno abbassati i baricentri per rimediare.
Per la guida permissiva: se si alza `presa` oltre 1,18-1,3 il ribaltamento torna. Meglio alzarla solo prima del picco, cioe' moltiplicare la forza oltre il picco (ro > 1) per `1/presa`.

Attenzione: questo e' il ribaltamento sul piano. Cordoli, gradini, terra che si ammucchia davanti alla gomma e urti (punto in cui spinge la forza) sono altre cause e qui non sono state provate.

## 2. Dati veri e confronto
Equazioni PAC2002 / Sharp / TMeasy programmate in `vere.mjs`, spostamenti di costruzione (conicita') azzerati. Il modello di oggi e' il blocco di `passetto` ricopiato riga per riga (`nostra.mjs`).
Colonne: Ca/N rigidezza di deriva per newton (1/rad); gradi = deriva al picco; F20/p, F45/p = forza a 20 e 45 gradi sul picco; Ck/N rigidezza longitudinale; bloccata/p = ruota ferma sul picco; Cgamma/N = rigidezza di piega (1/rad).
Cgamma delle auto PAC2002 in questa tabella NON e' valido (segni incoerenti fra i due termini nel mio programma): il valore giusto e' al punto 3.
Nelle moto Sharp «gradi» = 68,6 vuol dire che la curva non cala mai (Cy < 1): sono prove a deriva piccola, oltre i 10 gradi circa e' estrapolazione.

| gomma | N | Ca/N | mu lat | gradi | F20/p | F45/p | Ck/N | mu lon | k picco | bloccata/p | Cgamma/N |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 235/60R16 (PAC2002) | 2000 | 21.0 | 1.15 | 9.7 | 0.96 | 0.91 | 19.4 | 1.27 | 0.174 | 0.72 | 0.08 |
| 245/40R18 (berlina Chrono) | 2000 | 20.6 | 1.14 | 9.9 | 0.96 | 0.91 | 19.9 | 1.25 | 0.170 | 0.72 | 0.01 |
| 185/80R14 (furgone) | 2000 | 15.8 | 1.02 | 10.0 | 0.94 | 0.85 | 18.6 | 1.13 | 0.166 | 0.77 | 0.37 |
| 225/75R16 (UAZ) | 2000 | 21.2 | 1.09 | 7.7 | 0.95 | 0.91 | 18.7 | 1.22 | 0.182 | 0.69 | 0.09 |
| Hankook 205/65R15 | 2000 | 14.5 | 1.00 | 9.1 | 0.96 | 0.93 | 50.4 | 1.19 | 0.060 | 0.83 | 0.00 |
| TMeasy auto 70% | 2000 | 17.3 | 1.04 | 7.7 | 0.92 | 0.84 | 17.9 | 1.15 | 0.140 | 0.71 | 0.00 |
| **oggi ponente** | 2000 | 20.1 | 1.10 | 7.3 | 0.91 | 0.87 | 31.8 | 1.21 | 0.104 | 0.74 | 0.10 |
| **proposta ponente** | 2000 | 19.1 | 1.12 | 7.9 | 0.88 | 0.80 | 22.0 | 1.23 | 0.162 | 0.63 | 0.30 |
| 235/60R16 (PAC2002) | 4000 | 18.7 | 1.08 | 10.3 | 0.97 | 0.91 | 21.4 | 1.20 | 0.156 | 0.72 | 0.21 |
| 245/40R18 (berlina Chrono) | 4000 | 17.4 | 1.05 | 10.7 | 0.97 | 0.92 | 22.4 | 1.17 | 0.150 | 0.72 | 0.34 |
| 185/80R14 (furgone) | 4000 | 11.5 | 0.93 | 12.5 | 0.97 | 0.87 | 19.9 | 1.09 | 0.152 | 0.76 | 0.38 |
| 225/75R16 (UAZ) | 4000 | 19.2 | 1.05 | 8.1 | 0.95 | 0.91 | 18.8 | 1.18 | 0.170 | 0.65 | 0.01 |
| Hankook 205/65R15 | 4000 | 12.7 | 0.93 | 9.6 | 0.97 | 0.93 | 38.5 | 1.10 | 0.070 | 0.83 | 0.00 |
| TMeasy auto 70% | 4000 | 15.5 | 0.99 | 8.8 | 0.93 | 0.85 | 18.5 | 1.12 | 0.140 | 0.71 | 0.00 |
| **oggi ponente** | 4000 | 17.5 | 1.04 | 7.9 | 0.92 | 0.88 | 30.1 | 1.15 | 0.104 | 0.74 | 0.10 |
| **proposta ponente** | 4000 | 17.1 | 1.05 | 8.3 | 0.89 | 0.80 | 22.0 | 1.16 | 0.150 | 0.63 | 0.30 |
| 235/60R16 (PAC2002) | 8000 | 13.0 | 0.93 | 12.6 | 0.98 | 0.93 | 26.0 | 1.07 | 0.136 | 0.74 | 0.78 |
| 245/40R18 (berlina Chrono) | 8000 | 10.8 | 0.86 | 14.2 | 0.99 | 0.93 | 28.4 | 1.00 | 0.138 | 0.79 | 1.05 |
| 185/80R14 (furgone) | 8000 | 5.5 | 0.74 | 20.9 | 1.00 | 0.93 | 22.8 | 1.00 | 0.138 | 0.77 | 0.42 |
| 225/75R16 (UAZ) | 8000 | 13.9 | 0.97 | 10.2 | 0.97 | 0.92 | 18.9 | 1.09 | 0.150 | 0.59 | 0.20 |
| Hankook 205/65R15 | 8000 | 8.6 | 0.80 | 12.0 | 0.98 | 0.94 | 22.4 | 0.92 | 0.060 | 0.82 | 0.00 |
| TMeasy auto 70% | 8000 | 12.0 | 0.89 | 11.2 | 0.96 | 0.88 | 19.8 | 1.08 | 0.140 | 0.70 | 0.00 |
| **oggi ponente** | 8000 | 13.5 | 0.93 | 9.2 | 0.93 | 0.88 | 26.9 | 1.02 | 0.104 | 0.74 | 0.09 |
| **proposta ponente** | 8000 | 11.9 | 0.92 | 10.3 | 0.92 | 0.81 | 22.0 | 1.01 | 0.128 | 0.62 | 0.30 |
| Sharp 120/70 ant | 700 | 18.4 | 1.25 | 68.6 | 0.98 | 1.00 | 24.3 | 1.40 | 0.138 | 0.68 | 0.71 |
| **oggi falco ant** | 700 | 26.4 | 1.27 | 6.9 | 0.94 | 0.91 | 38.1 | 1.32 | 0.098 | 0.79 | 0.95 |
| **proposta falco ant** | 700 | 17.9 | 1.22 | 8.9 | 0.92 | 0.84 | 27.0 | 1.28 | 0.134 | 0.65 | 0.68 |
| Sharp 180/55 post | 700 | 17.1 | 1.28 | 68.6 | 0.99 | 1.00 | 23.4 | 1.39 | 0.142 | 0.67 | 0.45 |
| **oggi falco post** | 700 | 26.5 | 1.27 | 6.8 | 0.93 | 0.91 | 38.2 | 1.32 | 0.098 | 0.79 | 0.95 |
| **proposta falco post** | 700 | 17.7 | 1.22 | 9.1 | 0.92 | 0.84 | 27.0 | 1.28 | 0.134 | 0.65 | 0.45 |
| Sharp 120/70 ant | 1350 | 15.5 | 1.25 | 68.6 | 0.98 | 1.00 | 27.0 | 1.37 | 0.120 | 0.70 | 0.69 |
| **oggi falco ant** | 1350 | 23.7 | 1.24 | 7.4 | 0.94 | 0.91 | 37.2 | 1.29 | 0.098 | 0.79 | 0.93 |
| **proposta falco ant** | 1350 | 15.3 | 1.20 | 10.3 | 0.94 | 0.85 | 27.0 | 1.26 | 0.132 | 0.65 | 0.68 |
| Sharp 180/55 post | 1350 | 14.5 | 1.28 | 68.6 | 0.99 | 1.00 | 25.2 | 1.36 | 0.128 | 0.68 | 0.45 |
| **oggi falco post** | 1350 | 23.9 | 1.24 | 7.3 | 0.94 | 0.91 | 37.3 | 1.29 | 0.098 | 0.79 | 0.93 |
| **proposta falco post** | 1350 | 14.6 | 1.20 | 10.9 | 0.94 | 0.85 | 27.0 | 1.26 | 0.132 | 0.65 | 0.45 |
| Sharp 120/70 ant | 2700 | 9.3 | 1.24 | 68.6 | 0.96 | 0.99 | 32.3 | 1.32 | 0.096 | 0.73 | 0.65 |
| **oggi falco ant** | 2700 | 19.3 | 1.17 | 8.6 | 0.95 | 0.91 | 35.3 | 1.22 | 0.098 | 0.79 | 0.88 |
| **proposta falco ant** | 2700 | 9.6 | 1.16 | 16.0 | 0.99 | 0.88 | 27.0 | 1.22 | 0.126 | 0.65 | 0.68 |
| Sharp 180/55 post | 2700 | 9.3 | 1.28 | 68.6 | 0.97 | 1.00 | 29.0 | 1.31 | 0.108 | 0.71 | 0.46 |
| **oggi falco post** | 2700 | 19.6 | 1.18 | 8.5 | 0.95 | 0.91 | 35.4 | 1.23 | 0.098 | 0.79 | 0.88 |
| **proposta falco post** | 2700 | 8.4 | 1.16 | 18.3 | 1.00 | 0.91 | 27.0 | 1.22 | 0.126 | 0.65 | 0.45 |

Cosa si legge:
- **Auto fino a 20 gradi: quasi giusta gia' oggi** (Ca/N 17,5 contro 11,5-19,2 a 4000 N; picco 1,04 contro 0,93-1,08).
- **Auto in lungo: troppo rigida** (30 contro 19-22; una sola gomma a 38) e picco troppo presto (k 0,10 contro 0,14-0,17).
- **Carico doppio (3500 -> 7000 N)**: picco x1,81 contro 1,66-1,86; rigidezza x1,59 contro 1,04-1,61, media 1,41.
- **Moto: rigidezza di deriva oggi 23,7 contro 14,5-15,5 (+55/65%)**; saetta 29 (quasi il doppio). Rigidezza di piega uguale davanti e dietro (0,93); nel vero 0,69 davanti e 0,45 dietro.
- Attrito dei mezzi sportivi: lampo 1,33/1,47 e squalo 1,4/1,5 sono da semi-slick. Nessuna delle sei gomme stradali trovate passa 1,15 di lato.

Moto, sola piega (deriva 0), Fy/N a 10 20 30 40 45 50 gradi, e deriva che serve per reggersi (Fy/N = tan piega), N = 1350:
```
Sharp 120/70 ant 0.13 0.29 0.50 0.72 0.82 0.90  deriva 0.2 0.3 0.3 0.5 0.8 1.3
oggi ant 0.16 0.33 0.52 0.72 0.82 0.93  deriva 0.1 0.1 0.2 0.5 0.8 2.2
proposta ant 0.12 0.26 0.43 0.68 0.84 1.00  deriva 0.2 0.4 0.6 0.8 1.1 4.0
Sharp 180/55 post 0.08 0.19 0.34 0.51 0.59 0.67  deriva 0.4 0.7 1.1 1.7 2.3 3.4
oggi post 0.16 0.33 0.52 0.72 0.82 0.93  deriva 0.1 0.1 0.2 0.4 0.8 2.1
proposta post 0.08 0.17 0.29 0.46 0.59 0.76  deriva 0.4 0.8 1.2 1.8 2.3 5.6

```
Attrito combinato (235/60R16, 4000 N): deriva, k, vera Fx/N Fy/N | oggi | proposta
```
4 -0.02 -0.27 0.90 | -0.40 0.86 | -0.30 0.88
4 -0.05 -0.62 0.87 | -0.81 0.70 | -0.67 0.77
4 -0.1 -0.95 0.78 | -1.03 0.44 | -0.97 0.56
4 -0.2 -1.11 0.56 | -1.00 0.26 | -0.98 0.31
4 -0.5 -0.99 0.20 | -0.91 0.12 | -0.80 0.11
4 -1 -0.86 0.05 | -0.86 0.05 | -0.73 0.05
8 -0.02 -0.17 1.07 | -0.23 1.02 | -0.18 1.04
8 -0.05 -0.40 1.05 | -0.53 0.92 | -0.42 0.98
8 -0.1 -0.68 0.99 | -0.78 0.71 | -0.69 0.82
8 -0.2 -0.93 0.80 | -0.88 0.48 | -0.83 0.53
8 -0.5 -0.96 0.37 | -0.89 0.23 | -0.78 0.22
8 -1 -0.85 0.12 | -0.86 0.11 | -0.73 0.10
```
La proposta e' piu' vicina fino a k = -0,1; oltre, la forza di lato resta sotto al vero (0,31 contro 0,56 a 4 gradi e k -0,2).

## 3. Numeri

| cosa | valore | tipo | fonte |
|---|---|---|---|
| mu laterale auto, 4000 N | 0,93-1,08 (Hankook 205/65R15 0,93; 185/80R14 0,93; TMeasy 0,99; 225/75R16 1,05; 245/40R18 1,05; 235/60R16 1,08) | LETTERATURA, da prove al banco a 16,6 m/s | file .tir in Chrono; Hankook MDPI Sensors 18(3) 896 |
| mu longitudinale auto | 1,09-1,20, k 0,14-0,17 (Hankook 0,07) | LETTERATURA | come sopra |
| perdita di mu se il carico raddoppia | 9-20% del valore, tipico 13-15% | LETTERATURA | PDY2/PDY1 |
| carico dove la rigidezza di deriva e' massima | 1,4-2,3 volte il nominale | LETTERATURA | PKY2 |
| rigidezza di piega auto | 0,81-0,94 N/N per rad | LETTERATURA | PKY1*PHY3 + PVY3 dei .tir (somma coi segni del file) |
| rilassamento laterale auto | 0,29-0,35 m a 2000 N; 0,49-0,59 a 4000; 0,59-0,87 a 7000 | LETTERATURA | PTY1, PTY2 |
| rigidezza laterale / longitudinale della carcassa | 190 / 391 kN/m (255/55, 6752 N) | LETTERATURA | MagicFormula62_Parameters.json di Chrono |
| rigidezza verticale auto | 175 (185/80R14), 210 (235/60R16), 223 (225/75R16), 281 kN/m (245/40R18) | LETTERATURA | file .tir |
| smorzamento verticale | 50-2000 N s/m (valori di modello, poco affidabili) | LETTERATURA | file .tir |
| braccio a deriva zero, auto | circa 0,09 x raggio = 0,03 m | LETTERATURA | QDZ1 = 0,0935 |
| moto 120/70: Ca/N, Cgamma/N, mu lat, mu lon | 15,5; 0,69; 1,25-1,30; 1,37 (1350 N) | LETTERATURA | Sharp-Evangelou-Limebeer 2004, coefficienti dal foglio Data.xlsx di TUMFTM/motorcycle_model |
| moto 180/55: idem | 14,5; 0,45; 1,28-1,30; 1,36 | LETTERATURA | idem |
| moto, rilassamento | 0,19 m a 5 m/s; 0,20 a 15; 0,22 a 30; 0,26-0,27 a 50. La spinta da piega e' immediata | LETTERATURA | idem; Wikipedia Camber thrust |
| moto, braccio a 0,5-1 grado | 15 mm davanti, 20 mm dietro; 11-14 mm a 4 gradi; 6 a 8 | LETTERATURA | idem |
| moto, momento torcente da piega, 1350 N | 31 Nm a 40 gradi, 36-41 a 50 | LETTERATURA | idem |
| moto, rigidezza verticale e smorzamento | 130 / 141 kN/m, 800 N s/m | LETTERATURA | MDPI Applied Sciences 10(19) 6826, tab. A3 |
| moto, raggio del battistrada | 60 mm davanti, 95 mm dietro | LETTERATURA | idem, tab. A2 |
| moto sport su asciutto, frenata dritta | picco circa 1,2; ruota ferma 0,7-0,9 | MISURATO (letto solo il riassunto) | Lambourn e Wesley, SAE 2010-01-0054 |
| esempio di Cossalter | Ca/N 15, Cgamma/N 0,8 | LETTERATURA (da estratto di ricerca, non aperto) | Motorcycle Dynamics |
| attrito massimo, asfalto asciutto / bagnato | medie 0,97 / 0,72 | MISURATO, 3605 misure in 8 classi, medie mie dai centri di classe | arXiv 2407.11805 tab. 4 (Mueller 2019) |
| porfido o acciottolato, asciutto / bagnato | 0,74 / 0,39 | MISURATO, idem | idem |
| cemento, asciutto / bagnato | 1,00 / 0,81 | MISURATO, idem | idem |
| ruota bloccata, asfalto asciutto | 0,83 a 0 km/h; 0,64 a 20; 0,59 oltre 50 | MISURATO (curva adattata; 0 km/h estrapolato) | MDPI Sensors 18(3) 896, tab. 2 e 4 |
| ruota bloccata, asfalto bagnato | 0,49 a 20 km/h; 0,41 a 50; su strada liscia 0,33 | MISURATO | idem, tab. 3 |
| ruota bloccata, sterrato asciutto | 0,54 oltre 20 km/h | MISURATO | idem, tab. 4 |
| ghiaia, frenata senza ABS | 0,59-0,66 g | MISURATO (da estratto di ricerca, documento non aperto) | NHTSA ESV 98-S2-W-36 |
| resistenza al rotolamento | 0,0062-0,015; su sabbia 0,3 | LETTERATURA | Wikipedia Rolling resistance |
| erba | presa 0,50 asciutta, 0,30 bagnata; rotolamento 0,05 | **STIMA**, nessuna fonte aperta | - |

## 4. Formule definitive
Al posto del blocco gomma in `passetto`, da subito dopo la riga `if (pen > 0)` (la riga di N resta com'e'):
```js
const q = N / r.W, ec = clamp(q - 1, -0.9, 3), pr = r.presa * (this.presaK || 1), mu = T.mu * (1 - T.sens * ec) * pr, qq = Math.min(q, 4), ks = (T.k2 + 1) / (T.k2 + qq * qq), ka = T.ka * ks;   // rigidezza di deriva per newton: cala col carico (seno di due arcotangenti, senza seni)
        const ap = mu * T.ry / ka, kp = mu * T.lun * T.rx / T.kk, sy = Math.max(0.12, T.sy * ks * qq) * (1 + Vn * Vn * T.sv), sx = T.sx; r.ap = ap; r.kp = kp;
        // quanto striscia, diviso per quanto corre: di traverso a ruote ferme è 1, non infinito né zero
        const Vt = Math.sqrt(Vn * Vn + Vy * Vy); r.ux = (r.ux + h * (wr - Vx)) / (1 + h * Vt / sx); r.uy = (r.uy - h * Vy) / (1 + h * Vt / sy); let a = r.ux / sx, b = r.uy / sy; const tg = Math.tan(clamp(r.gam, -1, 1)), cam = T.cam * tg * (1 + T.conv * tg * tg) / ka; r.cam = cam;
        let X = a / kp, Y = (b + cam) / ap, ro = Math.sqrt(X * X + Y * Y); const mx = lerp(1, 12, clamp((Vt - 0.3) / 1.5, 0, 1)), r0 = Math.hypot(a / kp, b / ap); if (r0 > mx) { const k = mx / r0; r.ux *= k; r.uy *= k; a *= k; b *= k; X = a / kp; Y = (b + cam) / ap; ro = Math.sqrt(X * X + Y * Y); }
        if (ro > 1e-6) {
          const aX = Math.abs(X), aY = Math.abs(Y), t = aX / (aX + aY), C = T.cy + (T.cx - T.cy) * t, rg = T.ry + (T.rx - T.ry) * t, vs = Math.sqrt((wr - Vx) * (wr - Vx) + Vy * Vy), f = mu * N * curva(ro, C, rg) * (1 - T.slit * vs / (vs + 3.5) * clamp((ro - 1) / 2, 0, 1)); let dx = X / ro, dy = Y / ro;
          if (ro > 1.2) { const k = clamp((ro - 1.2) / 2, 0, 1), l = Math.hypot(a, b + cam) || 1; dx = lerp(dx, a / l, k); dy = lerp(dy, (b + cam) / l, k); const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; }
          Fx = f * dx * lerp(T.lun, 1, clamp(ro - 1, 0, 1)); Fy = f * dy; r.mz = -Fy * T.tr * qq * Math.max(0, 1 - Math.abs(b) / (1.1 * ap));
        }
        if (Vt < 3) { const k = 1 - Vt / 3, c = T.smorza * k; Fx += clamp(c * (wr - Vx), -mu * N * 0.5 * k, mu * N * 0.5 * k); Fy += clamp(-c * Vy, -mu * N * 0.5 * k, mu * N * 0.5 * k); const l = Math.hypot(Fx, Fy), M = mu * N; if (l > M) { Fx *= M / l; Fy *= M / l; } }
        
```
In breve, con q = N / carico statico:
- `mu = mu0 (1 - sens (q - 1)) presa`
- `ka = ka0 (k2 + 1) / (k2 + q^2)`: e' la legge di Pacejka `sin(2 atan(q/c))` con k2 = c^2, scritta senza seni
- picco laterale `ap = mu ry / ka`, picco in lungo `kp = mu lun rx / kk`: cosi' sul bagnato la gomma resta rigida uguale e il picco arriva prima, come nel vero
- **`Vt = sqrt(Vn^2 + Vy^2)` al posto di Vn**
- strisciando `f *= 1 - slit vs/(vs + 3,5) min(1, (ro-1)/2)`, vs = velocita' di strisciamento
- rilassamento `sy q (k2+1)/(k2+q^2) (1 + sv Vn^2)`
- piega `cam tan(g) (1 + conv tan(g)^2) / ka`, subito, senza rilassamento
- momento autoallineante `mz = -Fy tr q max(0, 1 - |b|/(1,1 ap))`: serve anche per far tornare il volante da solo e per il controsterzo

Spostamento dell'impronta (auto): la gomma cede verso l'interno della curva (`Fy/kl`, 2-3 cm) e quando l'auto si inclina appoggia sullo spigolo esterno (`cm g / N`, fino a 8 cm). Si aggiunge dove si applica la forza a terra:
```js
const es = T.largo ? clamp(T.cm * r.gam / Math.max(N, 300), -0.4 * T.largo, 0.4 * T.largo) + Fy / T.kl : 0; r.es = es; this.forza(ex, ey, ez, cx, cy, cz); if (es) { const m = N * es; this.Mx += m * (syy * nz - sz * ny); this.My += m * (sz * nx - sx * nz); this.Mz += m * (sx * ny - syy * nx); } if (r.mz) { this.Mx += nx * r.mz; this.My += ny * r.mz; this.Mz += nz * r.mz; } const bo = -rc * (nx * ax + ny * ay + nz * az); this.forza(R[3] * S, R[4] * S, R[5] * S, hx + ax * bo, hy + ay * bo, hz + az * bo);   // bo: una gomma tonda piegata tocca di fianco, non sotto il mozzo
```

Parametri di base:
```js
const gomma = (mu, x = {}) => ({ mu, lun: 1.1, sens: 0.13, conv: 0, ka: 16.5, k2: 5.8, kk: 22, cam: 0.3, cx: 1.5, cy: 1.35, rx: 2.5, ry: 2.35, slit: 0.14, sx: 0.2, sy: 0.48, sv: 0, tr: 0.03, largo: 0.2, cm: 720, kl: 1.5e5, kt: 2.15e5, ct: 350, tondo: 0.02, rol: 0.012, smorza: 2200, I: 1.15, m: 38, fine: 2.4e5, su: 0.085, giu: 0.1, rc: 0.06, anti: 0, ...x });
const gommaM = (mu, x = {}) => ({ mu, lun: 1.05, sens: 0.03, conv: 0.35, ka: 15.5, k2: 4.3, kk: 27, cam: 0.68, cx: 1.5, cy: 1.25, rx: 2.5, ry: 2.3, slit: 0.14, sx: 0.12, sy: 0.19, sv: 1.7e-4, tr: 0.016, largo: 0, kt: 1.6e5, ct: 260, tondo: 0.07, rol: 0.014, smorza: 700, barra: 0, fine: 1.2e5, rc: 0, anti: 0, ...x });
// moto, dietro: ka 14.5, k2 3.1, cam 0.45, tr 0.02
```
| veicolo | mu (oggi) | ka |
|---|---|---|
| ponente | 1,05 (1,04) | 17 |
| pulce | 0,95 (0,98) | 15,5 |
| falesia | 1,12 davanti, 1,15 dietro (1,17 / 1,24) | 19 / 21 |
| lampo | 1,20 / 1,25 (1,33 / 1,47) | 20 / 23 |
| squalo | 1,27 / 1,32 (1,4 / 1,5) | 22 / 25 |
| camoscio | 0,88 (0,88) | 14,5 |
| mulo | 0,88 (0,90) | 13,5 |
| falco, saetta, stambecco, zanzara, gabbiano | 1,20; 1,30; 1,06; 0,95; 1,05 (1,24; 1,40; 1,06; 0,98; 1,08) | 15,5 / 14,5 |

STIME mie fra questi: i mu dei singoli veicoli e ka (dentro o poco oltre la forchetta vera); `cam` 0,3 per le auto (il vero 0,8-0,9 ridotto perche' qui la ruota si inclina con la scocca mentre le sospensioni vere ne recuperano piu' di meta'); `sx`; `slit` 0,14 (compromesso fra il banco, che cala poco, e la strada, che cala molto); `kl` 150 kN/m; `conv`.

Superficie (`mondo.presa`, oggi non definita in `Mondo`): asfalto 1; asfalto bagnato 0,75; porfido asciutto 0,76; porfido bagnato 0,40; cemento 1,03, bagnato 0,84; sterrato o ghiaia 0,62; erba 0,50 / 0,30 (stima). Sul bagnato `slit` 0,35.

Chi guida: `telaio_auto.js` e `telaio_moto.js` leggono `f.ap`, `w.D.kp`, `T.cam`: ora `ap`, `kp` e `cam` stanno sulla ruota (`r.ap`, `r.kp`, `r.cam`). Nella moto l'inverso diventa `b = sl * A.ap - A.cam`; soglie di ABS e antipattinamento della moto a 0,7 kp, altrimenti la saetta a gas pieno in curva scivola (provato). `REG_MOTO.presa` da 1,1 a 1.

## 5. Effetto sulla guida (`prova_telaio.mjs`), prima e dopo
| veicolo | 100-0 m | g a 60 km/h | g a 100 km/h | 0-100 s |
|---|---|---|---|---|
| ponente | 38,5 -> 39,5 | 0,88 -> 0,85 | 0,89 -> 0,93 | 8,8 -> 9,0 |
| pulce | 40,4 -> 44,3 | 0,82 -> 0,77 | 0,84 -> 0,82 | 12,5 -> 12,7 |
| falesia | 34,0 -> 37,5 | 0,95 -> 0,89 | 0,98 -> 0,91 | 5,6 -> 6,2 |
| lampo | 29,6 -> 34,7 | 1,03 -> 0,91 | 1,07 -> 0,96 | 3,9 -> 4,2 |
| squalo | 27,3 -> 31,1 | 1,13 -> 1,01 | 1,18 -> 1,08 | 3,3 -> 3,3 |
| camoscio | 43,6 -> 45,4 | 0,72 -> 0,67 | 0,76 -> 0,72 | 13,8 -> 13,9 |

Se si vuole frenare prima si alza `lun` (1,10 -> 1,15: nel vero mu lungo / mu lato va da 1,11 a 1,18), non mu.
Lampo e squalo arrivano al 13-16% oltre la velocita' di imbardata finale (prima 10-11%): da ricontrollare.
Costo: 0,015-0,022 ms a fotogramma contro 0,014-0,021 su strada piana (macchina condivisa, misura rumorosa): differenza trascurabile.

**Moto: con la gomma giusta la guida cambia pochissimo** (stessa piega, stessi tempi: piega in 0,65 s, comincia a girare in 0,05-0,07 s). Il «paletto» quindi non nasce dalla gomma ma dal pilota di `telaio_moto.js`, che impone la piega e legge la gomma al contrario, annullandone le differenze. La gomma corretta serve (derive diverse davanti e dietro, ritardo che cresce con la velocita', momento torcente), ma non basta.

## 6. Mancano
- Articolo originale di Sharp 2004: spiral.imperial.ac.uk chiede una verifica umana. I coefficienti vengono dal modello TUM, che dichiara di prenderli da li' e che moltiplica per 0,8 la rigidezza di piega davanti; qui e' usato il valore intero.
- Tabelle di Cossalter 2003 e di de Vries e Pacejka 1998: non trovate aperte.
- www.nhtsa.gov risponde «Access Denied», quindi niente tabelle NHTSA su erba e ghiaia (SAE 1999-01-1287). Anche flore.unifi.it, idp.springer.com e typeset.io sono bloccati.
- Attrito di un'auto trascinata di lato: nessuna misura diretta aperta; 0,75-0,85 viene dalle curve di gomma.
- Scooter (gomme da 10-12 pollici) ed enduro: nessun set, valori stimati.

## 7. Licenze
Chrono e' BSD-3: formule e numeri usabili citandolo. Alcuni .tir portano la scritta MSC Software: usati solo per confronto, non vanno copiati nel gioco. TUMFTM/motorcycle_model e' LGPL: presi i numeri, non il codice. MDPI e' CC BY: citare. magic-formula-tyre-library e' GPL: non usata. Il blocco proposto e' scritto da me partendo da quello del gioco.

Fonti: https://github.com/projectchrono/chrono (data/vehicle, ChTMeasyTire.cpp); https://github.com/TUMFTM/motorcycle_model; https://www.mdpi.com/2076-3417/10/19/6826; https://www.mdpi.com/1424-8220/18/3/896; https://www.mdpi.com/2075-1702/10/10/921; https://arxiv.org/pdf/2407.11805; https://pypi.org/project/commonroad-vehicle-models/ (stessi coefficienti del 235/60R16 / 245/40R18); https://saemobilus.sae.org/content/2010-01-0054; https://en.wikipedia.org/wiki/Relaxation_length; https://en.wikipedia.org/wiki/Rolling_resistance
