# Albisola GT (test personale)

Tutta Albisola Superiore e Albissola Marina da guidare nel browser, in stile racing: auto con fisica (acceleratore, freno, freno a mano, 6 marce automatiche o manuali), rumore del motore sintetizzato, minimappa, contagiri. Funziona su iPhone (Safari, in orizzontale) e su computer.

**Gioca:** https://9rr22pfrdz-creator.github.io/albisola-mondo/

## Comandi
- **iPhone/iPad:** a sinistra lo slider dello sterzo (appoggia il pollice e scorri), a destra due zone grandi: FRENO e GAS. Col dito puoi passare dall'una all'altra. In mezzo c'è il FRENO A MANO. Con lo sterzo a inclinazione (menu ☰) il FRENO va a sinistra e il GAS a destra. Tieni premuto il freno da fermo per la retromarcia. In alto: ☰ menu e luoghi, 🎥 camera, ↺ rimetti in strada, 🚶 scendi a piedi.
- **Urti:** auto in sosta, cartelli, pali, lampioni, panchine, ombrelloni e alberi vengono sbalzati via e si continua a guidare; solo i muri fermano (e di striscio si scivola lungo il muro).
- **Computer:** frecce o WASD, Spazio freno a mano, E/Q marcia su/giù (cambio manuale, dal menu), C camera, R rimetti in strada, F a piedi, H clacson, M minimappa, Esc menu. Funziona anche con un gamepad.

## Come è fatto
- **Edifici:** Regione Liguria, CTR 1:5000 3D (WFS `M2237:L8178`, quota di gronda), integrati con gli edifici OpenStreetMap mancanti.
- **Terreno:** Regione Liguria, DTM 5 m (WCS `M2056`), georeferenziato con il cambio di datum corretto (Roma40/Monte Mario → WGS84) e tarato sulle quote stradali del DB Topografico.
- **Quote di strade, ponti, sottopassi e ferrovia:** Regione Liguria, DB Topografico (WFS `M1237`: elementi stradali 3D con sede "a raso / su ponte / in galleria" e livello "in sottopasso", ferrovia 3D, ponti, punti quotati). Così Corso Mazzini passa davvero sotto il ponte della ferrovia e l'A10, e i binari corrono sul loro rilevato.
- **Strade, marciapiedi, parcheggi, negozi, alberi, spiagge, ferrovia:** © OpenStreetMap contributors (ODbL).
- **Indizi dalle foto:** colori dei palazzi, persiane, negozi, portici, parcheggi, alberi e marciapiedi sono stati letti a mano dalle foto dei punti e scritti come testo in `tools/indizi_foto.py`; delle foto si usano solo posizione e direzione. **Nessuna foto né ritaglio di foto è pubblicato**. Le vie senza foto prendono lo stile della stessa via o uno stile ligure di default.
- Facciate procedurali (atlante disegnato in codice, `tools/atlas.py`), tetti a padiglione in ardesia o coppi, auto in sosta e arredo generati.
- Motore grafico: three.js (MIT). Il mondo è diviso in riquadri da 200 m caricati attorno all'auto.

Progetto personale, non commerciale.

## Rigenerare i dati
Servono i dati sorgente in `data-src/` (non inclusi: DTM, CTR, estratti OSM, DB Topografico).
```
python3 tools/fetch_dbt.py      # DB Topografico della Regione (strade 3D, ponti, ferrovia, quote)
python3 tools/atlas.py
python3 tools/build_world.py
tools/version.sh gt4   # nuova versione per svuotare la cache dei browser
```
