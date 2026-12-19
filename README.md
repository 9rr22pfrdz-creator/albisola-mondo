# Albisola GT (test personale)

Savona, Albisola Superiore, Albissola Marina e Celle Ligure da guidare nel browser, in stile racing: auto con fisica (acceleratore, freno, freno a mano, 6 marce automatiche o manuali), rumore del motore sintetizzato, minimappa, contagiri. Funziona su iPhone (Safari, in orizzontale) e su computer.

**Gioca:** https://9rr22pfrdz-creator.github.io/albisola-mondo/

## Comandi
- **iPhone/iPad:** a sinistra lo slider dello sterzo (appoggia il pollice e scorri), a destra due zone grandi: FRENO e GAS. Col dito puoi passare dall'una all'altra. In mezzo c'è il FRENO A MANO. Con lo sterzo a inclinazione (menu ☰) il FRENO va a sinistra e il GAS a destra. Tieni premuto il freno da fermo per la retromarcia. In alto: ☰ menu e luoghi, 🎥 camera, ↺ rimetti in strada, 🚶 scendi a piedi.
- **Urti:** auto in sosta, cartelli, pali, lampioni, panchine, ombrelloni e alberi vengono sbalzati via e si continua a guidare; solo i muri fermano (e di striscio si scivola lungo il muro).
- **Computer:** frecce o WASD, Spazio freno a mano, E/Q marcia su/giù (cambio manuale, dal menu), C camera, R rimetti in strada, F a piedi, H clacson, M minimappa, Esc menu. Funziona anche con un gamepad.

## Come è fatto
- **Edifici:** Regione Liguria, CTR 1:5000 3D (WFS `M2237:L8178`, quota di gronda), integrati con gli edifici OpenStreetMap mancanti.
- **Terreno:** Regione Liguria, DTM 5 m (WCS `M2056`), georeferenziato con il cambio di datum corretto (Roma40/Monte Mario → WGS84) e tarato sulle quote stradali del DB Topografico.
- **Quote di strade, ponti, sottopassi e ferrovia:** Regione Liguria, DB Topografico (WFS `M1237`: elementi stradali 3D con sede "a raso / su ponte / in galleria" e livello "in sottopasso", ferrovia 3D, ponti, punti quotati). Così Corso Mazzini passa davvero sotto il ponte della ferrovia e l'A10, e i binari corrono sul loro rilevato.
- **Muri, recinzioni, siepi, tettoie, marciapiedi e piazze, giardini, parcheggi, vasche, alberi rilevati, portici:** Regione Liguria, DB Topografico (strati divisori, filari, manufatti, verde, aree di servizio, alberi isolati, aree stradali "sottopasso pedonale/portico").
- **Alberi, prati e aiuole, righe a terra:** misurati sull'ortofoto 2022 della Regione Liguria (WMS `M2555:L10401` colori e `M2639:L10400` infrarosso) con `tools/orto_dati.py` e `tools/orto_righe.py`: chiome (centro e raggio) da infrarosso e verde, prati chiari distinti dalle chiome scure, segnaletica orizzontale (righe continue o tratteggiate con la loro distanza dall'asse, zebre, linee d'arresto) dai profili trasversali di ogni strada. Le strade dove l'ortofoto non mostra righe restano senza. **Dall'ortofoto si ricavano solo misure: nessun pixel dell'ortofoto è pubblicato** (sta in `data-src/`, fuori dal repository).
- **Strade, marciapiedi, parcheggi, negozi, alberi, spiagge, ferrovia:** © OpenStreetMap contributors (ODbL).
- **Luoghi riconoscibili (catalogo da OpenStreetMap):** distributori con pensilina, colonnine e totem della marca; pista d'atletica con corsie e campi (calcio, tennis, padel, basket…) con le loro righe e il colore del fondo misurato sull'ortofoto; sculture e statue; parchi giochi.
- **Muri e siepi:** tipo e altezza scelti guardando l'ortofoto ai due lati (giardino, aiuola, strada); sul bordo strada muretto con ringhiera; siepi lunghe e strette riconosciute dall'alto. Non bloccano l'auto (solo i palazzi la fermano): passandoci attraverso si sfasciano in pietre o foglie.
- **Fiumi e rii:** alvei da OpenStreetMap e dal DB Topografico (aree bagnate, mezzerie dei corsi d'acqua a cielo aperto); nei torrenti larghi il letto è scavato e l'acqua scende verso il mare. Mai sopra una carreggiata.
- **Gallerie e casello:** le gallerie stradali (OSM `tunnel=yes`, quote "in galleria" del DB Topografico) sono tubi guidabili con luci e portali, con il terreno aperto agli imbocchi; il casello di Albisola nasce dai nodi OSM `barrier=toll_booth`.
- **Insegne, tende e vetrine (`js/signs.js`):** ogni negozio di OpenStreetMap ha il suo nome come insegna. Il tipo di attività decide la famiglia di stile (caratteri, colori e forme tipiche: bar, ristoranti, alimentari, farmacie, moda, uffici, officine…), il singolo negozio varia dentro la famiglia con scelte casuali ma fisse: fascia dipinta, cassonetto luminoso, lettere staccate sul muro, tavola di legno, lavagna, targa accanto alla porta, nome sulla tenda o sul vetro, insegna a bandiera, più o meno consumata dal sole. Le vetrine senza un negozio mappato prendono tende corte (mai oltre lo spazio libero davanti al palazzo, che il costruttore del mondo misura lato per lato), insegne di mestiere generiche, insegne vecchie senza più scritta, saracinesche abbassate. Nessun logo: solo testo e simboli generici (croce verde, T). Le insegne di un riquadro stanno in un'unica immagine e in due sole mesh; i caratteri sono liberi (cartella `fonts/`, licenza OFL). Nei dati di ogni lato restano il tipo di attività e la posizione di ogni negozio, che serviranno agli interni.
- **Portici veri, selciati e torri (`js/portici.js`):** dove la mappa dice che sotto un palazzo si passa (aree "portico" del DB Topografico; in OpenStreetMap i percorsi pedonali `covered=arcade|colonnade|yes` o `tunnel=building_passage` e le parti di edificio `covered=arcade`), il costruttore del mondo divide il palazzo in un corpo pieno e in un corpo sospeso: sotto si cammina e si guida. Ogni lato del corpo sospeso è classificato (aperto, di fondo, cieco contro il vicino, giunzione col portico accanto) e il gioco ci mette quello che serve: pilastri con il loro urto, archi a tutto sesto con volte a crociera e lanterne nei portici alti e profondi dei palazzi dell'Ottocento (due piani d'altezza, come in Via Paleocapa), archi ribassati o pilastri e travi negli altri, un semplice varco nei passaggi pedonali; il pavimento a disegni (scacchi, ottagoni, cubi, stelle, graniglia, lastre) è posato sul terreno; sul muro di fondo stanno le vetrine e le insegne dei negozi. Le strade mappate come selciato (`surface=sett|cobblestone`) hanno i cubetti di porfido bruno al posto dell'asfalto. Le torri difensive di OpenStreetMap (`tower:type=defensive` o nome "torre") sono fusti bruni senza finestre con scarpa, coronamento sporgente su beccatelli e merli; la Torretta di Savona ha anche il torrino e le due edicole.
- **Strade sempre lisce e libere:** le quote di tutte le strade, dei ponti, delle gallerie e dei sottopassi si calcolano insieme, come una rete (`tools/quote_rete.py`): ogni via segue il rilievo 3D della Regione dove c'è e il DTM dove manca, ma i dati che obbligherebbero a una pendenza o a una gobba irreale vengono scartati (il DTM sbaglia anche di 8 m: rotonda del Priamar), la pendenza ha un massimo per tipo di strada, agli incroci le vie hanno la stessa quota e sotto ponti e ferrovia resta l'altezza libera. La carreggiata è in piano da bordo a bordo (distanza esatta dall'asse, non a scatti di griglia), il terreno vicino segue la strada dove il DTM è sfasato, due carreggiate affiancate a quote diverse si stringono per lasciare posto al muro e dove una via passa sopra un'altra diventa un impalcato. L'asfalto ha il bordo netto: la mappa delle superfici contiene la distanza dal bordo, non la sfumatura. `tools/rough.py` misura i metri di strada con pendenze, gobbe o bordi irreali (dal 10,3 % di gt21 all'1,8 %); i parapetti dei ponti si interrompono dove c'è un'altra carreggiata.
- **Mappa, radio, auto:** tocca la minimappa per la mappa grande e il teletrasporto; 📻 radio italiane dall'elenco aperto radio-browser.info (in mancanza, i flussi Rai); a piedi il tasto 🚗 fa comparire l'auto dove sei.
- **Segnala (📍):** mentre giri salvi un punto con una nota; dal menu le copi tutte per mandarle e correggerle.
- **Indizi dalle foto:** colori dei palazzi, persiane, negozi, portici, parcheggi, alberi e marciapiedi sono stati letti a mano dalle foto dei punti e scritti come testo in `tools/indizi_foto.py`; delle foto si usano solo posizione e direzione. **Nessuna foto né ritaglio di foto è pubblicato**. Le vie senza foto prendono lo stile della stessa via o uno stile ligure di default.
- **Auto del giocatore:** berlina a due volumi nera modellata in codice per sezioni arrotondate, vernice con trasparente lucido che riflette cielo e orizzonte (mappa d'ambiente generata), fanali a doppio elemento LED, doppio scarico, spoiler sul tetto. Nessun marchio.
- Facciate procedurali (atlante disegnato in codice, `tools/atlas.py`), tetti a padiglione in ardesia o coppi, auto in sosta e arredo generati.
- Motore grafico: three.js (MIT). Il mondo è diviso in riquadri da 200 m caricati attorno all'auto.

Progetto personale, non commerciale.

## Rigenerare i dati
Servono i dati sorgente in `data-src/` (non inclusi: DTM, CTR, estratti OSM, DB Topografico, ortofoto).
Librerie Python: `numpy scipy shapely pillow pyproj tifffile opencv-python-headless`.
```
python3 tools/fetch_base.py     # DTM, edifici CTR e OpenStreetMap per tutta l'area (Celle–Savona)
python3 tools/fetch_dbt.py      # DB Topografico della Regione (strade 3D, ponti, ferrovia, quote)
python3 tools/fetch_orto.py     # ortofoto 2022 (solo per l'elaborazione, mai pubblicata)
python3 tools/orto_dati.py      # ne ricava chiome, prati e mappa della vernice a terra
python3 tools/atlas.py
python3 tools/build_world.py
# controllo delle strade senza rifare tutto (3 minuti):
#   GT_DUMP=/tmp/prova GT_STOP=1 python3 tools/build_world.py && python3 tools/rough.py /tmp/prova
tools/version.sh gt24   # nuova versione per svuotare la cache dei browser
```
