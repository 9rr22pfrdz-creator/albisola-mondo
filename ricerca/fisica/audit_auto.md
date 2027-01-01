# Perche' le auto si ribaltano: audit di js/telaio*.js

Solo prove in Node sul codice del repo (commit 7dce433). I file del repo non sono stati toccati: `patch.mjs` ne fa una copia in `js/` con interruttori.
A interruttori spenti la copia da' gli stessi risultati dell'originale (1512 urti, stessi 16 e 673 ribaltamenti).
Tutti i numeri sono MISURATI nel simulatore, salvo dove scritto LETTERATURA o STIMA. "Ribaltata" = inclinazione oltre 70 gradi.

## 1. Risposta breve
| # | causa | dove | peso |
|---|---|---|---|
| 1 | Le auto in sosta nascono larghe la META': `W = P.W \|\| v.W`, ma `P.W` e' la mezza larghezza (`v.W = v.P.W * 2`, js/vehicles.js) | `datiDi`, js/telaio_mondo.js | enorme: auto colpite 44,5% -> 3,0% |
| 2 | Gomma messa di traverso: la velocita' di strisciamento ignora quella di lato. Tiene 1,08 volte la presa massima invece di calare a circa 0,85 | `Vn` in `passetto`, js/telaio.js | grande: scivolata di lato senza urti 28% -> 6% |
| 3 | L'attrito fra lamiere e' solo orizzontale: in verticale i corpi scorrono liberi, e niente frena il rollio | `cede` | grande sul resto: auto colpite 2,6% -> 0,2% (588 urti) |
| 4 | Azione senza reazione: in `o.contro(this)` la forza su `o` finisce in `o.Fx`, che `o.passetto` azzera. Solo l'altro riceve la spinta | `muri`, `contro`, `cede` | crea energia: fino a 2,4 MJ |
| 5 | I due veicoli fanno 8 passetti ciascuno, uno dopo l'altro | js/strada.js, `muri` | medio: 4,1% -> 2,6% |
| 6 | Forza contro muri e pali sempre sotto il baricentro (`p[1] - 0.1 h`) | `cede`, `yy` | muro obliquo 10,7% -> 0; palo di fianco 14,3% -> 3,6%, e 0 con l'attrito 3D |
| 7 | Palo entrato oltre 0,5 m di fianco: la normale salta da laterale a longitudinale | ramo `c.c` di `muri` | crea energia: fino a 129 kJ su 133 |
| 8 | Scalini del terreno di 2-3 m presi per pavimento: gomma a 1200-1540 volte il suo carico | `terreno`, "per terra" in `muri` | raro ma vistoso |
| 9 | L'auto toccata non ha freno: `o.mano = true` non lo legge nessuno | `sosta` | nullo sul ribaltamento; in discesa al 6% scappa di 17 m in 10 s |

Causa 1: la carreggiata diventa 0,63 m e `m (0.35 W)^2` da' un'inerzia di rollio di un quarto. Il rapporto SSF (carreggiata / 2h) scende a 0,24-0,83; con la larghezza giusta quasi tutte stanno fra 1,0 e 1,5.
Delle auto del catalogo solo le 7 scritte in `DATI` sono esenti.

## 2. Banco urti: auto del giocatore contro auto in sosta
7 auto x 4 bersagli (libeccio, ponente, colle, mulo_c) x 9 modi x 20/30/40/50/70/90 km/h = 1512 urti.
| versione | mia ribaltata | altra ribaltata | energia creata, massimo |
|---|---|---|---|
| com'e', senza gas | 16 (1,1%) | 673 (44,5%) | 1495 kJ |
| com'e', gas pieno | 17 (1,1%) | 765 (50,6%) | (c'e' il motore) |
| solo larghezza giusta | 15 (1,0%) | 45 (3,0%) | 2391 kJ |
| tutto corretto, senza gas | 0 | 5 (0,3%) | 13 kJ |
| tutto corretto, gas pieno | 0 | 5 (0,3%) | (c'e' il motore) |

I 5 rimasti sono tutti il pulmino (h 0,80; SSF 1,06) preso in pieno fianco a 70-90 km/h.

### Catena delle correzioni (588 urti: 50/70/90 km/h, 7 modi)
| versione | mia | altra | casi in cui l'energia sale | massimo |
|---|---|---|---|---|
| com'e' | 16 | 347 (59,0%) | 209 | 1495 kJ |
| + larghezza | 15 | 43 (7,3%) | 92 | 2391 kJ |
| + gomma di traverso | 10 | 32 (5,4%) | 93 | 2839 kJ |
| + reazione | 7 | 24 (4,1%) | 22 | 83 kJ |
| + stesso passetto | 2 | 15 (2,6%) | 13 | 72 kJ |
| + attrito 3D a 0,5 | 1 | 1 (0,2%) | 4 | 61 kJ |
| + palo, gradino, freno | 1 | 0 | 5 | 97 kJ |
| in alternativa `coppia()` con tutte le correzioni | 0 | 5 (0,9%) | 0 | 10 kJ |

### Tolte una alla volta (da "tutto corretto" con `coppia()`, 588 urti)
| cosa manca | mia | altra |
|---|---|---|
| niente | 0 | 5 |
| larghezza | 0 | 326 |
| gomma di traverso (*) | 2 | 25 |
| attrito (zero) (*) | 2 | 18 |
| stesso passetto (*) | 0 | 7, energia fino a 148 kJ |

(*) in queste righe mancano anche le correzioni su muri, pali e gradini, che qui non intervengono.

### Cose provate che NON sono la causa (partendo da larghezza + reazione + stesso passetto: 9 mie, 27 altre)
| prova | mia | altra |
|---|---|---|
| tetto al carico della gomma (4 volte il fermo) | 9 | 34 |
| fine corsa piu' morbido (x 0,4) | 8 | 31 |
| tetto alla forza del suolo sulla scocca | 10 | 27 |
| attrito scocca-suolo a zero | 9 | 27 |
| gomma tonda (`bo`) spenta | 9 | 32 |
| inerzia di rollio della mia x 1,3 | 7 | 27 |
| baricentro della mia x 0,9 | 1 | 26 |
| freno a mano dell'auto colpita | 9 | 27 |
| gomme dell'auto colpita a meta' presa | 8 | 3 (conferma la causa 2) |
| urto all'altezza del baricentro di chi urta | 5 | 65 |
| ognuno al suo baricentro | 3 | 39 |
| altezza vera del punto | 10 | 36 |

Il carico enorme (fino a 38 volte sui marciapiedi) e' un sintomo, non la causa. Alzare il punto d'urto fra auto PEGGIORA: a meta' della sovrapposizione verticale le colpite ribaltate sono 169 su 588.
La doppia chiamata a `contro` non fa danno in se': lo fa la reazione persa. Toglierla (1512 urti) da' 66 ribaltate contro 45.
`perm` non condivisa non e' stata isolata da sola; `coppia()` la sostituisce con una memoria per coppia.

### L'esempio della coppia che riparte da sola
ponente contro ponente, fianco, 90 km/h, senza gas: dopo l'urto vanno insieme a 41 km/h, poi accelerano da sole fino a 114 km/h in 1,7 s.
Quantita' di moto da 35 a 89 kN s, energia da 207 a 1471 kJ.

## 3. Scivolata di lato senza nessun urto (99 auto del catalogo; 4, 8, 12, 16 m/s)
| versione | ribaltate |
|---|---|
| com'e' | 378 su 396 (95%) |
| larghezza | 112 (28%) |
| larghezza + gomma di traverso | 25 (6%) |
| idem + baricentro da `v.h`, o 0,385 H (STIMA) | 18 (5%) |

Con la sola larghezza si ribaltavano anche auto con SSF 1,3-1,5. Le rimaste sono tre ruote, furgoncini e scatolette con SSF circa 1,2 o meno.

Presa e limite (g), larghezza giusta:
| auto | SSF | ribalta, spinta lenta | ribalta, spinta di colpo | presa di traverso com'e' | presa corretta |
|---|---|---|---|---|---|
| ponente | 1,40 | 1,32 | 1,04 | 1,12 | 0,90 |
| pulce | 1,21 | 1,14 | 0,86 | 1,06 | 0,85 |
| falesia | 1,54 | 1,45 | 1,18 | 1,30 | 1,05 |
| lampo | 1,69 | 1,61 | 1,34 | 1,53 | 1,23 |
| squalo | 1,86 | 1,80 | 1,50 | 1,57 | 1,27 |
| camoscio | 1,04 | 0,97 | 0,72 | 0,95 | 0,76 |
| mulo | 1,07 | 1,07 | 0,76 | 0,97 | 0,78 |

Com'e', la presa di traverso supera il limite "di colpo" in TUTTE. Corretta, lo supera di poco solo in camoscio e mulo.

## 4. Muri, pali, marciapiedi, manovre in piano
| prova | com'e' | corretto |
|---|---|---|
| muro radente 10-30 gradi | 0/84 | 0/84 |
| muro obliquo 45-75 | 9/84 | 0/84 |
| muro dritto | 0/28 | 0/28 |
| palo di muso | 2/112 | 0/112 |
| palo di fianco 20-50 km/h | 30/84 | 0/84 |
| marciapiede 13 e 18 cm, diritto | 0/224 | 0/224 |
| marciapiede di traverso | 29/210 | 24/210 |
| fishhook | 3/56 | 3/56 |
| sterzate alternate | 3/56 | 3/56 |
| alternate svelte, freno a mano | 0/112 | 0/112 |

- Fishhook e alternate: solo camoscio, solo ad aiuti spenti, da 70 km/h. Con SSF 1,04 e' plausibile.
- Marciapiede di traverso: NON va "corretto". Velocita' critica d'inciampo di un corpo rigido (LETTERATURA, formula nota, non riverificata online):
  `v = sqrt(2 g I0/(m h^2) (sqrt(h^2+(T/2)^2) - h))`, `I0 = Ix + m (h^2+(T/2)^2)`. Da' 20 km/h per ponente, 17 pulce, 14 camoscio, 17 mulo, 29 squalo. Il simulatore e' gia' piu' indulgente.

## 5. Mappa vera attorno a piazza dei Mille
7 auto x 5 manovre x 8 partenze, 40-90 km/h, 7 s. Manovre volutamente esagerate.
| versione | mie | altre (su quelle toccate) |
|---|---|---|
| com'e' | 24/280 (8,6%) | 118/289 (40,8%) |
| larghezza | 17 | 4/296 (1,4%) |
| larghezza + gomma | 17 | 3/291 (1,0%) |
| tutto, contatti di adesso | 12 (4,3%) | 1/272 (0,4%) |
| tutto, con `coppia()` | 14 (5,0%) | 1/285 (0,4%) |

Con `coppia()`, 10 delle 14 rimaste sono camoscio e mulo; quasi tutte a 70-90 km/h di traverso in vie strette. Il pilota automatico non si ribalta mai (0/56).
Scalino: attorno a (-140, 870) e (-181, 870) il terreno sale di colpo da 2,5-3,5 a 5-6 m senza un muro. `terreno()` accetta subito i salti oltre 0,6 m.

## 6. Incastri e urti ripetuti
168 prove (auto fra me e un muro, gas pieno o avanti e indietro, 12 s): ribaltate 36 com'e', 0 con la larghezza giusta. Nessun lancio in aria.

## 7. Modifiche pronte
```js
// 1. telaio_mondo.js, datiDi
W = v.W;                                   // P.W e' MEZZA larghezza
h = v.h ?? 0.385 * v.H;                    // STIMA; oggi i furgoncini prendono h 0,8 dal mulo

// 2. telaio.js, passetto
const Vt = Math.max(Vn, Math.abs(Vy));
//   Vt al posto di Vn in tre punti: mx = lerp(1.15, 12, (Vt-0.3)/1.5); slit con (Vt-8)/40; if (Vt < 6) k = 1 - Vt/6
//   il rilassamento (ux, uy) resta con Vn. Presa in curva a 60 e 100 km/h identica alla terza cifra (ponente, lampo, camoscio)

// 3. telaio.js, cede: attrito in tre dimensioni
vy = velocita' verticale relativa nel punto;  vt3 = hypot(vt, vy)
f  = min(0.5*F, vt3*m*14)/vt3;   G = (nx F - tx f, -vy f, nz F - tz f)   // opposta sull'altro

// 4. reazione: fuori dal proprio passetto la forza va data subito
if (this.nelMioPasso) this.forza(G...) else this.urto(X, yy, Z, Gx*h, Gy*h, Gz*h)

// 5. Mondo.passo(dt): per ognuno degli 8 passetti, un passetto a ogni veicolo sveglio vicino
//    (raccolta dei muri vicini una volta sola per fotogramma)

// 6. muri e pali: yy = this.p[1].  FRA AUTO NO: lasciare min(Y, p[1]-0.1h), oppure coppia()

// 7. palo: la faccia toccata per prima resta quella finche' dura il contatto (Map palo -> faccia), senza la soglia e < 0.5

// 8. gradino: ruota: se suolo > lim  =>  min(suolo, g0). Scocca: se suolo > p[1]-h+0.45  =>  cede() orizzontale, normale contro la salita

// 9. sosta: guida che tiene r.Tb = 1500*m/1400 N m sulle ruote dietro
```
`coppia.js` (scritto per questo audit, nessun codice altrui) sostituisce i due `contro()`: rettangoli con asse di minima compenetrazione e memoria dell'asse,
`F = w (A + B x)` per larghezza di contatto (forma CRASH3/SAE, LETTERATURA), rigidezze in serie, ritorno al 10%, attrito 3D 0,5, altezza = il baricentro piu' basso dei due.
Costo in Node: 0,9 microsecondi a passetto contro 7,3 dei due `contro()`.
Valori A e B: quelli del gioco di adesso, da rivedere con le prove NHTSA. Con rigidezza x 0,6 / x 1,6 le colpite ribaltate sono 11 / 7 su 588.

Consiglio: fare prima 1-9 con i contatti di adesso, poi passare a `coppia()`: piu' leggera e senza energia creata, ma ribalta ancora il pulmino.

## 8. Limiti
- Non c'e' confronto con prove vere d'urto o di ribaltamento: questo audit trova errori, non convalida i valori.
- L'energia somma moto, giro, quota, molle e gomme; la lamiera elastica non c'e' (pochi kJ). Sotto 13 kJ puo' esserci anche il motore al minimo.
- Attrito fra lamiere 0,5 e h = 0,385 H sono STIME.
- Il costo e' misurato in Node, non su un telefono.

## 9. Come rifare le prove
In questa cartella: `node patch.mjs`, poi `node urti.mjs '{"larga":1}' 0 --chi`, `node lati.mjs`, `node scivola.mjs`, `node limite.mjs`, `node incastro.mjs`, `NP=8 node mappa.mjs`.
Interruttori: larga, vtot, reaz, pari, attV, attM, yy, palo, gradino, freno, sat.
