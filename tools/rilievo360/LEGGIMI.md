# Dai video a 360 gradi alla mappa

Programmi usati per la zona di prova di Albisola Capo. Girano sul computer dove stanno i video (macOS: `estrai.swift` e `tira.swift` leggono i fotogrammi; il resto è Python con numpy e opencv).
Video, scatti e viste **non si pubblicano e non entrano nel gioco**: servono solo per guardare. `VIDEO360` = cartella dei video.

## Ricetta breve: una zona nuova, nell'ordine giusto (stato alla gt88)
Il resto del documento spiega i singoli passi, i problemi e i rimedi. Dove due parti non concordano vale questa.

0. **Dati di partenza**, se `data-src/` manca: `fetch_base.py`, `fetch_dbt.py`, `fetch_orto.py`, `orto_dati.py` (vedi README, «Rigenerare i dati»).
1. **Confini** della zona decisi con chi gioca; contorno in `zone.json`, rettangolo in `../rilievo/zona.json`.
2. **Case che non esistono:** `../fantasmi_osm.py`, prima di leggere le facciate.
3. **Terreno e quote:** `../rilievo/muri_girati.py`, `../terreno.py`, poi `../rilievo/incongruenze.py`: ogni scarto si spiega o si corregge. La strada comanda, il terreno la segue.
4. **Posizione degli scatti:** `zona.py ZONA` sul computer dei video. Si va avanti solo se `diag2`, `diag3`, `affida` e 2-3 fogli di palazzi tornano.
5. **Fogli da guardare:** `schede_casa.py` (palazzi), `sez_zona.py` (vie).
6. **Facciate, una lettura sola:** `../rilievo/GUIDA_FACCIATE.md`. Prima 20 palazzi di prova accanto alle foto, poi gli altri. Dalle foto si contano piani e finestre; le altezze vengono dalla carta. Edifici particolari a mano.
7. **Vie a sezioni dritte:** `../rilievo/GUIDA_VIE.md`, un file per settore da 1,5 km circa. Fronti e larghezze dalla carta, misure interne da una foto per volta. Mai ricalcare il mosaico, mai una via metà e metà, auto solo nei parcheggi.
8. **Posa** nell'ordine scritto in «Quote e muri di sostegno» (gt88), poi corsie, soste, negozi, immagini della mappa e `controlla.mjs`.
9. **Controlli:** dall'alto a riquadri di 60 m, da terra lungo le vie, accanto alla foto e alla versione pubblicata; scale, rampe e sottopassi percorsi a piedi nei due versi; `../corsie.py --controlla`; peso del disegno.
10. **Dire che cosa non si è visto:** quello che nessun video copre si fa dalla carta e si dichiara.

## Ordine dei programmi della prima prova (gt81)
I passi 1-6 oggi li fa `zona.py`; il passo 8 (ricalco) è superato.

1. `pose.py` posizione e direzione di ogni scatto (GPS e giroscopio) → `pose.json`; `elenco.py` ha il contorno della zona; `tira.swift` tira fuori gli scatti.
2. `yaw.py`, `incl.py`, `liscia.py`, `aggancia*.py`, `rete*.py`: prima correzione video per video. Serve solo come partenza.
3. `sfm1.py` punti riconoscibili tutt'attorno; `sfm2.py` coppie di scatti; `sfm3.py`/`sfm4.py` calcolo unico appoggiato alle piante dei palazzi.
4. Giri successivi, ognuno dalle posizioni di prima: `sfm1b/1c.py` punti a terra, `sfm2b/2c/2d.py` coppie, `sfm5/7/8.py` calcolo.
5. `sfm9.py prova` (scrive il grafo), `sfm2e.py` (rifà gli agganci in disaccordo), `sfm9.py`, `sfm2f.py`, `sfm10.py` → `sfm/esito10.pkl`.
6. Controllo, **sempre prima delle viste**: `diag2.py esito10` (scarto dal GPS, salti), `diag3.py esito10 esito7 coppie_f` (agganci in disaccordo), `affida.py esito10 coppie_f esito7` (voto di ogni scatto).
   Poi il suolo: `suolo1.py esito10 suolo10` misura quanto combacia fra scatti vicini, `suolo2.py esito10 suolo10 esito11` corregge posto e direzione (`suolo2.py finta` lo prova su dati finti), `suolo1.py esito11 suolo11` rimisura.
7. `tutti36.py` riquadri dall'alto 36 x 30 m (`uno36.py` per provarne uno), `affianca2.py` accanto all'ortofoto, `schede3.py` facciate raddrizzate.
   `punto.py NOME X Z` mostra da piu lati una cosa che non e un palazzo (giostre, chioschi).
8. Ricalco con `../rilievo/GUIDA_SUOLO.md` e `GUIDA_FACCIATE.md`; `sovrapponi.py --scarica COMMIT` disegna i ricalchi sopra le viste per il controllo.

## Che cosa si è imparato
- Il sensore di verticale sbaglia fino a 5 gradi in curva e in frenata, il GPS 3-5 m: si ricostruisce tutto dalle immagini. La camera sta a circa 1,95 m da terra.
- GPS forte all'inizio e poi più debole: sotto la ferrovia gli scatti non si agganciano e i pezzi separati scivolavano di 5-16 m, con numeri che sembravano ottimi.
- Tolleranza larga all'inizio, poi stretta: con quella stretta da subito si buttavano gli agganci buoni che contraddicono il GPS.
- Gli agganci in curva sbagliano la direzione: si rifanno partendo da quella stabilita dagli altri, contando solo i punti lontani dall'orizzonte.
- Gli scatti dubbi si usano solo dove non c'è altro, e si segnano (arancione).
- Ogni punto dallo scatto più vicino, cambiandolo solo dove è un ostacolo. La media o la mediana dei punti danno un'immagine illeggibile.
- Un numero di errore piccolo non basta: guardare sempre qualche incrocio.
- La stabilità fra due calcoli (8 cm) **non** è la precisione: ricalcando si sono visti scatti vicini sfalsati di 0,5-2 m, a volte 3-5, anche fuori dall'arancione. Prima del ricalco va misurato quanto combacia il suolo fra scatti vicini.

## Problemi incontrati e soluzioni
| Problema | Soluzione |
|---|---|
| Il suolo di scatti vicini non combacia (0,4 m tipici, 1,7 nei casi peggiori) | `suolo1.py` + `suolo2.py`, due giri (`esito10` → `esito12`); il terzo non migliora |
| Numeri d'errore piccoli ma posizioni sbagliate | nascondere un aggancio su sei e vedere se torna; poi guardare 3-4 incroci |
| Agganci buoni che si spengono a catena | tolleranza finale non sotto i 30 cm; provare prima con `suolo2.py finta` |
| Circa 110 scatti su 813 senza conferme a terra | restano dubbi: si usano solo dove non c'è altro, bordati di arancione |
| Ricalco lanciato prima di controllare le posizioni | ordine fisso: posizioni, suolo, occhio, ricalco |
| Sul Mac manca scipy | solo numpy e opencv |
| Il Mac va in stop e si scollega | tenere acceso; i programmi salvano i risultati a ogni passo e ripartono |
| Luogo già disegnato a mano (rotonda) che si vede doppio | si aggancia al centro rilevato (`pv.ro`) |
| Mezzeria sopra le strisce pedonali | `pianta.py` ferma le righe prima delle strisce |
| Decine di lampioni ammucchiati agli incroci | Tipo e verso degli arredi scambiati (l'ordine e' `[x, z, verso, tipo]`): ogni palo diventava un lampione e i vecchi non sparivano. Ora ci pensa `tools/rilievo/arredi.py` |
| Dall'alto di un palo si vede solo il piede | Si decide che cos'e' da quello che ha accanto: strisce, STOP, denti di precedenza, sosta; un lampione ogni 14-34 m |
| Cordoli alti 45 cm in tutta la zona | Un solo gradino ricalcato a 45 cm comandava su tutti (si prendeva il massimo). Ora ogni marciapiede tiene la sua altezza |
| Strisce di prato fra marciapiede e palazzo | Gli spazi fino a 3,6 m si chiudono da soli con lo stesso marciapiede |
| Righe dipinte sopra gli spartitraffico | Si tagliano sul rialzo, tranne quelle fatte apposta sul marciapiede |
| `pianta.py` lento (88 s) | Le stesse zone allargate rifatte per ogni riga: calcolate una volta sola, 31 s |
| Un palo o un'auto in piu' non si nota dall'alto | Dopo ogni posa guardare 6-12 viste **ad altezza d'uomo** prese in automatico lungo gli assi delle vie: li' saltano fuori gli errori di altezza e i doppioni |
| Il disegno di controllo usciva specchiato rispetto alla foto | Verso del contorno letto al contrario in `scheda.py`: le viste e il gioco erano giusti. Provare sempre 3-4 facciate nel gioco prima di lanciarne centinaia |
| Persiane a battente dove ci sono avvolgibili | Regola scritta in `GUIDA_FACCIATE.md`: telo dentro il vano = avvolgibile |
| Viste dilatate: piani da 2,5 o 3,6 m | (gronda - terra) / (piani - 1) deve dare 2,9-3,2: si corregge la gronda, non il numero dei piani |
| Spalle dei balconi, verande a filo, finestrelle della scala, tettoie non si potevano scrivere | Aggiunti gli extra `spalla`, `veranda`, `luce`, `tettoia` |
| Vie che nessun video ha percorso | `tools/rilievo/vie.py`: larghezze prese dai capi rilevati, materiale del marciapiede vicino, strisce e scivoli agli incroci, alberi, panchine, cestini, muretto con siepe davanti ai giardini |
| Cortili fra i palazzi: dalla strada non si vedono e restano spogli | `cortili()` in `vie.py`: alberi in aiuola, fioriere e panchine lontano da muri, passaggi e auto |
| Cancelli, reti, staccionate e muri di sostegno annotati a parole | `pianta.py` li riconosce dagli appunti `X` e li disegna (i cantieri no) |
| Uno spiazzo bianco senza spiegazione in uno scatto di prova | Lo scatto era preso **dentro** la pianta di un palazzo: da dentro i muri non si vedono. Prima di cercare un difetto controllare che il punto non stia in una casa |

Chi legge le facciate (prova su 13 lati): Opus e Sonnet contano uguale piani e colonne e consumano quasi gli stessi gettoni (circa 13 mila a lato); Opus sbaglia meno i serramenti e i lati di sbieco. Opus per i palazzi affacciati sulle vie, Sonnet per quelli arretrati.
| Le facciate lette due volte (7,5 milioni di gettoni la prima, 3,6 la seconda): il formato non sapeva dire logge, piani a sbalzo, altre tinte, tetti | Ora il formato c'è tutto (`GUIDA_FACCIATE.md`): sulla mappa intera basta **una** lettura |
| Tetti a padiglione dappertutto, quando metà dei condomini è piana con la gronda di soletta | Dall'ortofoto coi contorni e i numeri dei palazzi si classificano 180 tetti in venti immagini, senza agenti; campo `tetto` nella scheda |
| Gli agenti dicevano «le piante non tornano»: confrontavano coi dati del deposito, non ancora corretti | Prima di posare i muri si lancia sempre `piante`, e le lunghezze si leggono da `case_zona.json` |
| Tinte più spente che in fotografia | In `muri.py` si sbianca molto meno la tinta letta (le viste sono già col cielo coperto) |
| Luoghi disegnati a mano senza foto: in gran parte inventati | Vince la scheda (`"luogo": 1`); a mano restano solo quelli più ricchi del formato, corretti sulle quote rilevate |
| Come controllare centinaia di facciate | `tools/rilievo/ritratti.cjs` + `ritratti.py`: ogni lato fotografato nel gioco di fronte e in scala, da mettere accanto alla vista raddrizzata |
| Secondo confronto foto/gioco: 177 palazzi, 474 lati ritoccati su 645, 2,3 milioni di gettoni e 18 minuti (9 agenti Opus) | Voto medio prima dei ritocchi 3,4 su 5. Metà dei difetti era del **motore**, non delle letture: sulla mappa intera prima si fa una prova su 20 palazzi e si correggono quelli, poi si leggono gli altri |
| Fasce e pannelli tagliavano le finestre sulle vie in salita; un revisore li aveva compensati a mano | Dal primo piano in su le quote si contano dal primo piano del palazzo (`quota` in `js/muri.js`): niente compensazioni nelle schede |
| Palazzi con la gronda coi piani fuori posto anche di 1,2 m | In `muri.py` il lato di riferimento veniva sovrascritto da un ciclo: chi scrive le quote e chi le legge deve usare lo **stesso** lato |
| Corpi sospesi sui portici coi piani stirati (3,85 m invece di 3,1) | Si misurano dalla loro base (`b.y0`) da tutte e due le parti |
| Insegne inventate o del mestiere sbagliato | Il campo `negozi` delle schede ora comanda: posto, larghezza e tinte vere, nome inventato; restano com'erano i negozi in cui si entra |
| Tetti rossi che nel gioco erano grigi | L'ortofoto sbaglia fra rosso e grigio: tinta del manto nella scheda (quinta voce di `tetto`) |
| Vetrine che sparivano a caso | Un ciclo su numeri non interi si fermava per arrotondamento: contare sempre con un margine |
| Agenti che chiedono il permesso a ogni foto sul Mac | Le letture dalla cartella di lavoro non chiedono niente in modalità automatica; con «accetta modifiche» chiedono tutte |
| Righe di parcheggio e auto sul prato | Il fondo di prima era erba: `tools/pianta.py` mette asfalto sotto ogni riga e ogni auto ricalcata. Prima di pubblicare guardare la zona anche **dall'alto**, a riquadri da 60 m: ad altezza d'uomo non si vedono |
| Zona copiata più pesante della vecchia (il doppio delle auto in sosta, arredo vero) | Le auto coperte dai palazzi non si disegnano più, una per una (`quante` in `js/sosta.js`), e i rilievi di pochi centimetri dei muri solo da vicino. Misurare col taglio di `js/vista.js` acceso (`VISTA.disegna()`), non con `renderer.render`: i numeri senza taglio sono il doppio del vero |

## Metodo giusto per il suolo: vie a sezioni dritte (gt82)

Ricalcare il mosaico di foto (gt81) dà bordi che ondeggiano, righe storte e auto in mezzo alla strada: **non rifarlo**. Si fa così:

1. Fronti dei palazzi e larghezza totale della via dalla carta tecnica regionale: concorda con le piante di partenza entro circa 10 cm. I palazzi non si spostano sui piedi dei muri letti nel mosaico.
2. Misure da **una foto per volta**, mai cucite: distanza facciata-cordolo, fondo dei parcheggi, corsie, e il punto lungo la via dove cambia qualcosa.
3. Si scrive ogni via come sezioni in `tools/rilievo/vie_capo.py` (asse, fronti, cordoli, sosta, righe, strisce, stop, scivoli): la larghezza cambia solo dove cambia davvero. `vie_dritte.py` disegna e toglie il ricalco sotto.
4. Si guarda il disegno sopra la carta e l'ortofoto **prima** di metterlo nel gioco, poi dall'alto e ad altezza d'uomo.
5. Traffico: nodi e tratti in `vie_capo.py`, poi `tools/corsie.py`; `--controlla` conta i punti dove un'auto tocca qualcosa.

| Problema | Soluzione |
|---|---|
| `piante.py` si ferma con un errore di indice | Prima `muri.py --togli`, poi piante, muri, pianta, corsie, lontano, mappa3d, mappa3d_luoghi, controlla |
| Marciapiede che gira tutto attorno a un palazzo: spariva | Un anello chiuso riempie l'interno: il cordolo si spezza in due |
| Muretti bianchi con ringhiera mai esistiti | Quelli dedotti si tolgono nelle vie nuove, tinta dell'intonaco più scura altrove; muri veri di cemento e cancelli hanno tipi loro (14 e 15; il 6 è la sbarra bianca e rossa) |
| Portico letto come colonne staccate | Pannello del piano terra rientrato più `pilastri` nella scheda: `muri.py` ne ricava la pianta percorribile |
| Mezzi del traffico che toccano le moto in sosta: 978 punti in tutta la zona | Posizioni a mano solo sulle vie nuove, centratura automatica sul resto: 1 punto nelle vie nuove, 155 nel resto (vie ancora ricalcate: spariranno rifacendole a sezioni) |
| Strisce pedonali che si incrociano e sembrano un errore | Guardare l'ortofoto prima di togliere: davanti alla pizzeria sono così davvero |

### Estensione a una zona intera (gt83)

Divisa in 7 settori, un agente ciascuno (circa 200 mila gettoni e 35-40 minuti l'uno), un file `vie_*.py` per settore. Prima si preparano tutti i fogli delle foto (pochi minuti), dopo si controlla ogni disegno sopra la carta **prima** di posarlo. Guida per chi scrive: `GUIDA_VIE.md`; strumenti: `vie_aiuto.py` (`fronti`, `mappa`, `cose`, `controlla`).

| Problema | Soluzione |
|---|---|
| Mezza via dritta e mezza ricalcata: è lì che si vedono le storture | Mai lasciare una via a metà: si pubblica solo quando il settore è finito |
| Due file sulla stessa via o sullo stesso incrocio | Assi sovrapposti di 4-5 m con le stesse misure; l'angolo lo scrive uno solo dei due |
| Ortofoto fuori posto | In questa zona vero = ortofoto + (1,2; -0,5) m; i tetti di più. Va rimisurato zona per zona |
| Foto che accorciano le distanze del 7-17% | Si riscala col passo delle strisce pedonali (1 m) e con la larghezza sulla carta |
| Isole e marciapiedi più stretti di 4,8 m che spariscono | La chiusura delle carreggiate li mangia: si scrivono come `isole` o `aiuole` |
| Sabbia o prato in mezzo a una strada nuova | `pianta.py` ora mette asfalto sotto ogni carreggiata scritta |
| Chiazze di porfido vecchio sull'asfalto | Il porfido della vecchia rete si azzera nella zona rilevata: lo mettono solo i pezzi `filo_strada` |
| Terrazze basse sopra i portici bianche e bucate dagli alberi | Pavimento aggiunto in `js/world.js`; `pianta.py` toglie gli alberi sotto ogni tetto |
| Traffico che gira nei cortili fra le auto in sosta | Tratti segnati come corsia di parcheggio in `vie_rete.py` |
| Corsia troppo stretta per due sensi (3,5 m) | Guardare da che parte puntano le auto a spina: dicono il senso unico |
| Fasce grigie di traverso che sembrano un errore | Guardare la foto prima di togliere: in piazza Papa Giulio sono lastre vere nel porfido |

Traffico, in tutta la zona: da 156 punti di contatto (gt82) a 22, quasi tutti di pochi centimetri. Con le strade a sezioni il centraggio automatico basta quasi ovunque: a mano sono serviti circa 20 tratti.

### Correzioni dopo la prova (gt84)
La gt83 è stata approvata come metodo da ripetere sul resto della mappa. Errori rimasti e regole per non rifarli:

| Problema | Soluzione |
|---|---|
| Due auto in doppia fila in mezzo alla strada | Erano davvero così il giorno delle foto. Le soste irregolari non si copiano: si scrive solo la sosta che ha un posto disegnato o un cordolo. Nel caso trovato la fila l'aveva aggiunta un secondo file sopra la via di un altro: una fila sta nel file che possiede la via |
| Uno stallo isolato in testa a una fila doppia | Le due file di un'isola di parcheggio cominciano e finiscono insieme, anche se quel giorno c'era un'auto in più |
| Auto ferme nelle corsie fuori dalle zone rilevate | `tools/soste.py`, dopo `corsie.py`: 9 in tutta la mappa, quasi tutte in autostrada (auto in marcia riprese dall'alto) |
| Controllo prima di pubblicare | `tools/rilievo/controlla_sosta.py`: guarda ogni auto rispetto ai posti e alle altre auto. Le segnalazioni nei cortili e nei piazzali senza righe si guardano dall'alto: di solito sono auto accostate a un muro |
| Edificio piccolo e particolare reso come una scatola | Il formato delle schede non sa dire gronde di tre metri, saette, vani rientrati, terrazzini. Questi si fanno a mano subito, misurandoli |

**Edificio a mano, misurato:** si scrive un modello a fil di ferro con poche misure (muri, gronda, colmo, sporto, archi), lo si proietta su 6-8 scatti attorno e si correggono le misure finché le linee cadono sugli spigoli in tutte le foto. Le foto danno le proporzioni, la carta dà il posto; se la pianta della carta è più grande dei muri di solito comprende terrazzini e rampe. I particolari si leggono dalle viste raddrizzate. Poi: funzione in `js/luoghi_*.js`, via le sue schede da `facciate.json`, `stile` può correggere la pianta (`b.r`), rampe e gradini si calpestano con `S.mondo.addRamp`.

### Una zona nuova dall'inizio (gt85): la strada corta
1. Contorno in `zone.json` (`[x,z]` nel mondo); sul Mac una cartella per zona con `contorno.json`, poi `zona.py ZONA ZONA …`: fa da solo estrazione, posizioni e suolo agganciato, riparte da dove era rimasto. Circa 14 minuti per 400 scatti. In fondo guardare `diag2`, `diag3`, `affida` e 2-3 fogli di palazzi: se gli spigoli stanno sulle righe rosse le posizioni sono buone.
2. `schede_casa.py K N` (dalla cartella della zona): **un foglio per palazzo** con tutti i lati visti alla stessa scala e una o due viste d'insieme. `sez_zona.py elenca` nel deposito scrive gli assi di tutte le vie da `net.json`; `sez_zona.py ZONA K N` sul Mac disegna i fogli delle sezioni. Un minuto l'uno.
3. Facciate: `scheda.py --casa FILE CARTELLA`, le parti comuni del palazzo si scrivono una volta. Vie: `vie_<settore>.py` con `GT_ZONA=x0,z0,x1,z1`.
4. In `tools/rilievo/zona.json` si aggiungono il rettangolo (`rett`, per il traffico) e il contorno (`zone`, per cortili e vie non percorse); in `js/rilievo.js` la zona dei materiali veri.

Problemi di questo giro:
- Il lettore video di macOS resta fermo in silenzio sui nomi `.insv`: `zona.py` fa dei collegamenti `v_*.mp4`. Un video si apre una volta sola per tutte le zone, non una per zona (da ore a meno di un minuto).
- Terrapieni, argini, ponti e passeggiate: il modello del terreno del gioco li smussa di 2-3 m. Le quote giuste stanno nella carta regionale (quote, muri di sostegno, ponti). `tools/ponti.py` alza il terreno (reversibile) e rifà gli impalcati; `js/ponti.js` li disegna. Dove il terreno scende dietro un muro il dislivello si nasconde sotto una striscia calpestabile (impalcato `cm`): va dalla parte della terra, non del mare. `parallel_offset(…, 'right')` con z verso sud è a monte se la linea va da ponente a levante.
- Un impalcato con `mano:1` non lo disegna il disegno generico (`js/world.js`), ma resta percorribile; `mr:[destra, sinistra, alzata]` alza i marciapiedi. L'asfalto lo mette comunque il disegno generico.
- `shapely` non dà errore se la striscia finisce dalla parte sbagliata: guardare sempre il risultato di traverso e da terra, non solo dall'alto.
- Il server locale va lanciato come compito in secondo piano, se no muore quando si riavvia la sessione e le foto restano quelle vecchie.

## Scoperte della gt85 (facciate e vie di una zona nuova)

- **Altezze**: nelle viste raddrizzate la verticale è dilatata di 1,15-1,9 volte. Le altezze non si leggono: si lasciano vuote e le calcola `scheda.py` (gronda = 0,955 dell'altezza sulla carta, piani da 3,15 m, `"auto": 1`). Dalla foto si contano piani, colonne, balconi, aperture.
- **Vie in salita**: le quote della scheda partono dalla base del palazzo (`"zero": 1`) e `muri.py` le riporta al suolo del lato di riferimento. Senza, qualche palazzo cresceva di 3,7 m.
- **Pianta nel foglio**: ogni foglio di `schede_casa.py` porta la piantina con numero e lunghezza dei lati: senza, i lati si scambiano.
- **Corpi sul tetto** (torrette, verande, pergole): voce `sopra` della scheda, disegnata da `js/sopra.js`.
- **Un palazzo in due zone**: si tiene il foglio con gli scatti più vicini e di fronte.
- **Consumo**: 2,6-4 mila gettoni a lato (prima 13 mila), lotti da 18-23 palazzi, 8 agenti insieme, 9 minuti. Prima un lotto di prova da guardare accanto alle foto.
- **Vie**: un agente per settore da 1,4-1,8 km, circa 300 mila gettoni e 40 minuti. Il tempo se ne va nel disegno di controllo: `vie_dritte.applica` ora impiega la metà (marciapiedi uniti una volta sola).
- **Muri di confine**: oltre a `aree_str` ci sono `divisori.json`, `sostegni.json` e `manufatti.json` in `data-src/dbt`, con muri, sostegni e marciapiedi rilevati.
- **Rallentatori ottici**: le bande bianche su una corsia sola non sono strisce pedonali.
- **`fs` e `fd` (o `cs` e `cd`) devono finire alla stessa `s`**: se no il bordo si chiude in diagonale e resta una punta o un buco, senza avviso.
- **Oggetti sulla carreggiata** a più di 4 m da un marciapiede vengono tolti; dentro una rotonda serve un buco nell'anello, se no sparisce anche il lampione.
- **Marciapiedi sotto 4,8 m fra strada e piazzale**: il raccordo dell'asfalto se li mangia; si salvano con `sporgenze` su una via `solo`.
- **Moduli in `attesa`** (`zona.json`): `controlla` dice 0 vie se non si nominano in `GT_VIE`, coi moduli da cui dipendono (`vie_ovest` vuole `vie_nordovest`).
- **Spostamento dell'ortofoto**: cambia da settore a settore, da 0 a 1,8 m; ogni agente lo rimisura e lo scrive in testa al file.
- **Campagna** (Luceto, La Pace): circa un terzo delle case non si vede dai video, dietro muri e alberi; non si inventano.
- **Muri**: tipi `pietra` e `guardrail` aggiunti a fine gt85: su colline e vecchi giardini quasi tutti i muri sono di pietra.
- **Terreno**: attorno a spalle e argini il modello smussato fa dossi; `ABBASSA` in `tools/ponti.py` li toglie, `RIALZI` li alza.
- **Foto nel gioco**: due giri di scatti insieme vogliono nomi di vista diversi, se no si sovrascrivono; con gli agenti che disegnano il browser va in tempo scaduto.

## Scoperte della gt86 (Albisola Superiore) e della gt87 (Luceto, La Pace)

- **Unire una zona nuova, in ordine:** togliere i suoi file da `attesa` e aggiungere i riquadri in `rett` (`tools/rilievo/zona.json`), allargare `ZONA` in `js/rilievo.js` (materiali), unire le schede in `facciate.json` per id con `"zero": 1` dove le note lo dicono, `tools/version.sh`, poi la catena intera (circa 13 minuti con 40 riquadri): `ponti --togli`, `muri --togli`, `piante`, `muri`, `pianta`, `corsie`, `soste`, `ponti`, `lontano`, `mappa3d`, `mappa3d_luoghi`, `negozi`, `controlla`.
- **`tools/negozi.mjs` va rifatto dopo ogni unione di facciate:** se no le porte dei negozi restano quelle di prima e `controlla` si ferma. I nomi inventati nuovi vanno anche in `tools/nomi.json`.
- **Punte di terreno nei sottopassi e sotto i muri alti:** la griglia del terreno ha passo 2,5 m; se la fascia bassa è larga quanto la strada, fra un punto e l'altro spunta un cuneo davanti al muro. Rimedio: `ABBASSA` in `tools/ponti.py` largo circa 3 m più del muro per parte, a pezzi di 7 m con la quota della via.
- **Isole:** gli oggetti posati sulle isole prima sparivano (contavano come in carreggiata); ora restano.
- **Spartitraffico dove la rete ha un tratto solo:** `NUOVI` nel file della via (`tools/corsie.py`) aggiunge la seconda carreggiata a senso unico; il tratto vecchio diventa a senso unico nell'altro verso.
- **Guard-rail vecchi:** si tolgono solo dove ne è stato scritto uno nuovo a meno di 3 m, se no si vedono doppi.
- **Case della campagna riconosciute nelle viste:** la casa vera sta spesso 3-7 m a destra delle righe rosse (scarto di 8-16 gradi): si riconosce dalla piantina, non dalla riga.
- **Agenti che modellano mentre si pubblica:** lavorano in una cartella a parte servita sopra il gioco vero (server a strati), un browser alla volta con un lucchetto (`flock`).
- **Resta da migliorare:** alle rotonde le auto del traffico sfiorano le isole triangolari in testa ai bracci, perché la corsia sta a distanza fissa dal mezzo.
- **Palazzi fantasma:** piante di OpenStreetMap del 2012-2015 senza altezza, che la carta regionale non ha, prendevano l'altezza dei vicini: un prato diventava un condominio di 18 m. `tools/fantasmi_osm.py`: oltre il 95% di verde nell'ortofoto (infrarosso contro rosso) e nessuna facciata rilevata = si toglie. Prati secchi, serre e cimiteri si decidono guardando un foglio di ritagli. **Farlo all'inizio di ogni zona nuova**, prima delle facciate.
- **Pezzi fatti a mano (viadotto con le lettere):** prima di metterci pilastri e scritte misurare quanto è lungo davvero quello che li copre, dalla carta regionale e dalle foto dei due lati; poi guardarlo nel gioco da tutti e due i lati. L'errore era una copertura di 23 m con pilastri e lettere pensati per 38.
- **Sottopassi pedonali:** in OpenStreetMap sono `footway` con `tunnel=yes`. Nel gioco basta una voce in `PEDONALI` (`tools/ponti.py`): il pavimento scende quanto serve a restare sotto gli avvallamenti del terreno, i muri davanti alle bocche si aprono da soli.
- **Muri tipo 9-13 (guard-rail, bordi dell'autostrada): punti a terne** x, z, quota. Letti a coppie finivano in cielo e in mezzo alla strada per centinaia di metri.
- **Piazzali rialzati (Piazzale Marinetti, segnalato dall'utente: a 3-5 m e storto, mentre è a 6):** nella carta regionale le aree stradali lì danno la quota ai piedi (3 m); quella giusta sta in `quote` («Al suolo» accanto agli edifici sopra) e nel coronamento di `sostegni`. **Per ogni zona nuova confrontare queste due con il terreno del gioco: dove scarta di oltre 1,5 m serve una voce in `TERRAZZE` di `tools/salti.py`.** Ordine: `salti.py` prima di `piante.py` e `muri.py`; per tornare indietro prima `ponti.py --togli`, poi `muri.py --togli`, poi `salti.py --togli`.
- **Incongruenze di quota, regola dell'utente:** quando gioco, carta e foto non concordano si cerca la causa e si fa com'è nella realtà; il gioco di partenza non è una fonte. `python3 tools/rilievo/incongruenze.py` confronta il terreno con le quote al suolo della carta (`VIE=1` solo vicino alle vie): va lanciato prima di disegnare le vie e di nuovo prima di pubblicare. Alla prima passata su tutta Albisola: 819 quote su 2.314 oltre 80 cm, 128 vicino alle vie. Il piazzale era passato perché si era controllata la pianta e non l'altezza.
- **Provare a piedi ogni scala e passaggio nuovo:** due scale delle spiagge si vedevano bene ma erano chiuse da ingombri (cabine, muro della passeggiata), e la bocca del tunnel da un marciapiede posato sul salto del terreno (`libera` in `js/pianta.js`).

## Quote e muri di sostegno come nella realtà (gt88)

- **Prima cosa da fare in ogni zona nuova:** il terreno di partenza del gioco è smussato: in collina sbaglia fino a 6 m, e un muro di sostegno diventava una scarpata d'asfalto. Nella carta regionale ci sono la quota di ogni via, le quote isolate e la **cima di ogni muro** (`data-src/dbt`, `sostegni`). `tools/terreno.py` rifà il terreno, `tools/vie_quote.py` la quota delle vie, `tools/muraglie.py` i muri verticali.
- **Riscontro con le foto:** sei muri su sei guardati nelle riprese esistono, con la stessa altezza della carta. Per guardare un punto dalle riprese (sul Mac, da `due/ZONA`): `../ve/bin/python ../punto.py NOME X Z 24`, poi aprire `s3/punto_NOME.jpg`; serve uno scatto entro 80 m.
- **La strada comanda:** prima si fissa la via, poi il terreno attorno, mai il contrario. Le misure per la quota di una via non devono attraversare un muro.
- **Pendenza massima su tutta la rete insieme, incroci compresi** (`Vie.spiana`): applicata via per via lasciava gradini agli incroci.
- **La cima di un muro è il terreno di sopra, da un lato solo.** Una via più in basso di 60 cm o più della cima è quella ai piedi, non quella di sopra: scambiarle apriva una V nel muro.
- **Muri di cinta e scale scambiati per sostegni** (`FALSI` in `tools/terreno.py`): la loro cima alzava la strada. Dove il muro vero si interrompe, come alle bocche dei sottopassi, si usa `VARCHI`.
- **Finti ponti:** pezzi di strada con id finito in `x…` e quelli in `FINTI` stavano sospesi a 1-3 m e tenevano ferma la quota sbagliata; ora sono strade a terra.
- **Due vie affiancate a quote diverse:** l'asfalto si taglia sul bordo; tratti di muro separati da piccoli vuoti si uniscono.
- **Punte isolate del terreno** (un nodo solo mezzo metro sopra i vicini senza un muro che lo spieghi) si tolgono: alzavano auto in sosta e facevano lembi a tenda.
- **Falsi allarmi:** i ponti danno sempre scarti grandi. Dei primi 128 punti quasi tutti lo erano; i difetti veri erano le vie di collina e circa 8,5 km di muri di sostegno.
- **Muretti doppi:** un muro disegnato a mano convive con quello vecchio, che può stare nel riquadro accanto: si toglie con `senza_muri` nel file della via.
- **Guardare le immagini, non solo i numeri,** e sempre accanto alla versione pubblicata (servita da git su un'altra porta) e alla foto dallo stesso posto. Un riquadro che non si carica dà un errore JS: cercarlo prima di dare la colpa ai dati.
- **Ordine:** `muraglie`, `fantasmi_osm`, `ponti`, `muri`, `salti`, `terreno` con `--togli`; poi `terreno`, `salti`, `piante`, `muri`, `pianta`, `corsie`, `terreno --rete`, `soste`, `ponti`, `fantasmi_osm`, `muraglie`, e in fondo le immagini della mappa.
- **Fessure fra una cella tagliata e la vicina intera:** la faccia va messa anche sul confine della cella (`cuci` in `tools/muraglie.py`), se no si vede il cielo sotto l'asfalto.
- **`pv.no.wl` conta i muri per posizione:** chi modifica `wl` dopo `pianta.py` lascia ogni muro al suo posto e mette i pezzi nuovi in fondo, se no tornano i muretti già tolti.

### Ultimo giro di controllo della gt88 (31-12-2026)

- **Muri disegnati al contrario nella carta.** La carta tiene il terreno alto sempre dalla stessa parte della linea, ma una dozzina di muri è girata: il gioco alzava il lato della strada. `tools/rilievo/muri_girati.py` li trova con due prove che devono concordare: quote misurate dei due lati e versante di partenza. Vanno in `GIRATI` di `tools/terreno.py`. Lanciarlo in ogni zona nuova, prima di `terreno.py`.
- **Rampe fra due muri** (`RAMPE` in `tools/vie_quote.py`): il terreno smussato dà una quota a metà fra strada e ferrovia. La quota vera è la cima del muro di sotto.
- **Muri fatti a mano:** la cima si prende dalla carta (è la fascia piena, sotto gli archetti del parapetto), non a occhio. Dove c'è il muro a mano la faccia automatica non si disegna (`A_MANO` in `tools/muraglie.py`), se no si vedono due pietre una dentro l'altra.
- **Ai piedi di un muro non vale la via che passa di sopra:** se no spuntano punte d'asfalto davanti al muro.
- **Correzioni vecchie sopra quelle nuove:** un `ABBASSA` della gt86 scavava dietro il muro giusto. Quando una regola generale sistema un posto, togliere la toppa di prima.
- **Rialzi (`RIALZI` in `tools/ponti.py`):** il contorno deve seguire tutti i vertici del muro. Saltandone uno, la scarpata usciva davanti al muro per 25 m e chiudeva la scala.
- **Quota di un muretto o quota della strada:** prima di usare un numero della carta guardare di che oggetto è. La rampa di via Balbi partiva 1,2 m sopra la strada perché era stata presa la cima del muretto.
- **Percorrere a piedi ogni scala e rampa, nei due versi, a ogni versione**, anche quelle che andavano già: la prima scala dei bagni era chiusa già nella gt87.
- Indici di `pv.no.wl` posizionali: chi aggiunge pezzi di muro li mette in fondo. Palazzi sospesi: confrontare base e terreno dei riquadri attuali con quelli della versione pubblicata, non con le quote salvate prima.
- **Guardare da vicino il piede di ogni scala e rampa:** sotto l'ultimo gradino e all'imbocco serve sempre la faccia verticale fino al suolo più basso (`soglia` in `tools/salti.py`), se no si vede il cielo. Un marciapiede vecchio a cavallo di un muro diventa una lastra in salita: lo toglie `libera` in `js/pianta.js`, che guarda se a metà lato è staccato dal suolo.

### Strade di nuovo lisce (gt94, 31-12-2026)

- **Errore della gt88:** le quote della carta regionale sono giuste in media, ma ballano di 20-40 cm da un vertice all'altro. Il terreno le seguiva una per una e la rotonda di piazza Dante, piana nella realtà, aveva preso conche e gobbe (segnalato dall'utente). In tutta Albisola i metri di strada con cunette erano passati da circa 1.500 a 7.100.
- **Rimedio (`Vie.liscia` in `tools/vie_quote.py`):** il profilo di tutte le vie si calcola insieme, con la rete più liscia che passa in mezzo alle misure: sotto 55 m di lunghezza niente su e giù, stessa quota agli incroci, le vie affiancate su una piazza quasi alla stessa quota. Fermi solo ponti, rampe e bordi della zona.
- **I dossi veri delle vie di collina tornano:** quello che resta fuori per più di 32 m di fila e di più di una spanna non è rumore. Senza questo passo le strade ripide venivano spianate fino a un metro.
- **Piazze, marciapiedi e isole sono una superficie sola:** si liscia anche il suolo fra una via e l'altra, fino a 6 m oltre il bordo, senza passare i muri e senza mai spostare più di mezzo metro.
- **Prima di pubblicare un cambio di quote:** `python3 tools/rilievo/cunette.py b18c3b3c ORA` (la gt87 è il metro di paragone) e una vista ad altezza d'uomo delle piazze. I controlli della gt88 guardavano se le quote erano giuste e non se la strada era liscia.
- **Bordo della zona:** la correzione delle quote finiva di colpo a 100 m dal confine e le vie a cavallo restavano inchiodate alle misure. Ora sfuma in 90 m verso il terreno di prima (`sfuma` in `tools/terreno.py`) e fuori dal confine non nascono muri.
- **Punti dei ponti (`br`, chiave `p`):** sono terne x, quota, z. Letti come x, z proteggevano posti a caso.

### Stop e precedenze letti dalle riprese (gt101, 1-1-2027)

- **Passi:** `node tools/rilievo360/incroci.mjs` scrive l'elenco dei bracci d'incrocio coperti dagli scatti (`incroci.json`); sul Mac `incroci.py ZONA K N` ne fa i fogli, quattro bracci l'uno, girati nel verso di chi arriva, col disegno del gioco in azzurro sopra; si legge il tipo di segno e la distanza in metri dalla linea e si scrive in `tools/rilievo/segni_visti.json`; `tools/segnaterra.mjs` li posa e aggiorna `data/net.json`. Dove le riprese dicono una cosa, vincono sulla regola generale.
- **Regola dove non si vede niente:** stop se la via minore arriva dritta, dare precedenza se arriva di sbieco. Lo stesso criterio lo usa il traffico anche dove a terra non c'è niente (`cartelli()` in `js/traffic.js`).
- **Errore fatto:** `segnaterra.mjs` lanciato due volte sullo stesso `data/net.json` somma i segni. Partire sempre da quello pubblicato senza i segni (`git show c90ef6c7:data/net.json`).
- **Errore fatto:** i segni nuovi si aggiungevano a quelli già dipinti presi dalle foto aeree, spostati di un metro o due, e si vedevano doppi. Ora un segno letto toglie quelli dello stesso braccio entro qualche metro.
- **Controllo:** un riquadro non ancora caricato mostra l'asfalto sfocato e senza segni: aspettare prima di dire che mancano.
