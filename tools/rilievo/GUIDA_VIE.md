# Guida: scrivere le vie a sezioni dritte

È il metodo approvato per strade, marciapiedi e auto in sosta. **Non si ricalca niente**: si capisce come è fatta la via e la si scrive in numeri regolari.
Il formato completo è nella testa di `vie_dritte.py`; l'esempio buono è `vie_capo.py` (via Bixio, Garibaldi, Conradi, corso Mazzini).

## Come deve venire
- Cordoli dritti e paralleli ai palazzi. La larghezza cambia **solo dove cambia davvero** (finisce la sosta, il palazzo arretra, c'è l'incrocio), con un gradino corto (due punti a 0,1-1,2 m) e non con una linea di sbieco.
- «Qui ci sono i parcheggi, qui il marciapiede è 1 metro, qui si allarga perché i parcheggi finiscono»: ragionare così, tratto per tratto.
- Nelle vie strette il marciapiede è circa 1-1,5 m dal palazzo. Sotto 0,75 m o sopra 3,5 m (fuori dal corso e dalle piazze) è quasi sempre un errore di lettura.
- Posti auto tutti uguali e paralleli, auto dentro i posti, una corsia libera di almeno 2,7 m (5 m se a doppio senso).
- Righe parallele al cordolo. Niente righe che non si vedono in nessuna foto.
- Niente muretti o ringhiere non visti in foto.

## Da dove vengono i numeri
1. **Fronti e larghezza totale**: dalla carta e dalle piante dei palazzi, `python3 tools/rilievo/vie_aiuto.py fronti x,z x,z ...` (colonne «carta» e «palazzi»: fanno fede). La colonna «cordolo ricalcato» è il vecchio ricalco: serve solo per capire **dove** cambia qualcosa, sbaglia anche di 1-2 m.
2. **Larghezze dentro la via**: dai fogli delle sezioni, una foto per volta. A sinistra il suolo dall'alto col righello in metri **dallo scatto** (non dall'asse); a destra la via in avanti e i due lati. Contano le **distanze**: muro-cordolo, cordolo-riga, riga-riga. Il piede del muro si legge dove il marciapiede tocca la facciata; tutto quello che è alto (auto, muri) si allunga verso fuori: di un'auto conta la ruota, non la sagoma. Controllo: (muro sinistro -> muro destro) del foglio deve dare la larghezza della carta entro 30 cm; se no lo scatto è storto e si usa il vicino.
3. **Posizione lungo la via**: `s` scritto sul foglio (metri dal primo punto dell'asse usato per il foglio) e `q` = posizione nel mondo dello scatto, buona a circa mezzo metro. Il righello verticale del foglio è 10 m in tutto (5 avanti, 5 indietro). Strisce, inizio e fine della sosta si appoggiano agli spigoli dei palazzi.
4. **Ortofoto** (`vie_aiuto.py mappa ... orto`): per incroci, slarghi, aiuole, alberi e per le vie senza scatti. È spostata di qualche decimetro e i palazzi alti coprono la strada.
Fra due misure diverse di 10-15 cm si sceglie **un** numero e lo si tiene per tutto il tratto.

## Passi
1. `mappa` della zona (scala 6-10) con `rete`, poi con `orto`; leggere i fogli delle proprie vie.
2. Scegliere l'asse: dritto da incrocio a incrocio, in mezzo ai fronti o in mezzo alla carreggiata, coi gomiti solo dove la via gira. Nei curvoni, un punto ogni 4-6 m sull'arco.
3. Scrivere il file `tools/rilievo/vie_<zona>.py` con `VIE` e, se serve, `ALTRO(V)`: `V['nome']` dà le vie, `.p(s, o)` il punto nel mondo. I nomi delle vie iniziano con la sigla della zona.
4. `python3 tools/rilievo/vie_aiuto.py controlla vie_<zona>` e correggere (o spiegare) ogni riga.
5. `mappa ... disegno assi` e `mappa ... orto disegno`: guardarle davvero, a scala 10-14, a pezzi di 60-80 m. Correggere finché non sembrano il progetto di un geometra.

## Regole del formato che ingannano
- `o` in `fs, fd, cs, cd` è **sempre positivo** dai due lati; in `righe, frecce, stop, denti` è negativo a sinistra.
- Sinistra e destra di chi va dal primo all'ultimo punto dell'asse.
- I fronti (`fs`, `fd`) cominciano allo spigolo del palazzo, non in mezzo all'incrocio; i cordoli (`cs`, `cd`) e l'asse vanno qualche metro dentro l'incrocio: le carreggiate si uniscono da sole e gli angoli si arrotondano (raggio 2,4 m).
- `prof` della sosta si misura dal cordolo. Spina: circa 4,1-4,6; linea: 1,9-2,1; pettine: 4,7-5; moto: 1,9-2,1. `ang` 55 di partenza; 60-75 quando i posti sono quasi dritti. `verso=-1` se le auto entrano dal verso opposto a quello dell'asse.
- Mai auto in doppia fila o fuori dai posti, anche se nella foto ci sono: quel giorno era così, la via no. Le due file di un'isola di parcheggio cominciano e finiscono insieme. Una fila si scrive solo nel file che possiede la via. Alla fine `python3 tools/rilievo/controlla_sosta.py`.
- Auto davvero a cavallo del marciapiede: si fa il cordolo dov'è e la sosta con meno `prof`, non il marciapiede storto.
- Slarghi e parcheggi: una via `solo=1` per ogni fila di posti, più `dominio` e `carreggiata` in `ALTRO` per il piano d'asfalto.
- Il dominio cancella il ricalco vecchio: quello che resta fuori resta storto. Le vie confinanti devono toccarsi, i cortili e le aiuole lungo la strada vanno presi dentro o messi in `pulisci`.
- Alberi: quelli ricalcati dentro il dominio spariscono; riscriverli (`sporgenze` con aiuola nella fila di sosta, oppure `oggetti`: `['albero', x, z, 0, dict(sp='platano', h=9)]`). Elenco di prima: `vie_aiuto.py cose x0 z0 w h`. Pali, cestini, cartelli restano e vanno da soli sul marciapiede.
- Materiali: 3 mattoncini rossi, 17 resina rossa o asfalto rosso, 2 fasce grigie e rosse di corso Mazzini, 16 cemento, 11 pietra grigia, 1 lastre; aiuole prato, terra, ghiaia, ghiaino, cemento.
- Muri: muretto, ringhiera, siepe, muretto+ringhiera, muretto+siepe, cemento, pietra (vecchia, a vista), guardrail (.7), cancello, sbarra; altezza in metri.
