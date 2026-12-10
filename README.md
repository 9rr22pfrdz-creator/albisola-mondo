# Albisola – mondo 3D (test personale)

Piccolo mondo 3D giocabile nel browser (Safari iPhone in orizzontale e Mac) della zona di Albisola Superiore / Albissola Marina attorno a Piazza dei Mille, Via Garibaldi, Via dei Conradi, Via Nino Bixio, Via dei Sciaccarama e Corso Filippo Ferrari.

**Gioca:** https://9rr22pfrdz-creator.github.io/albisola-mondo/

## Comandi
- **Mac:** WASD / frecce per muoverti · Shift corri (in auto: turbo) · Spazio freno · E sali/scendi dall'auto · C cambia camera · trascina col mouse per guardarti intorno · M minimappa
- **iPhone (orizzontale):** joystick a sinistra · trascina a destra per girare la camera · pulsanti Cam, Corri, Sali/Scendi

## Dati
- Edifici e altezze: Regione Liguria, CTR 1:5000 3D (DB Topografico, WFS M2237:L8178 – quota di gronda)
- Terreno: Regione Liguria, DTM 5 m ed. 2023 (WCS M2056)
- Strade, marciapiedi, alberi, parcheggi: © OpenStreetMap contributors (ODbL)
- Alberi, parcheggi, auto in sosta, arredo e facciate: lettura manuale di foto di riferimento (osservazioni in `notes/`, risultato per punto in `scene/`). Le foto originali non sono pubblicate; sono usati solo 2 ritagli ridotti di facciata (`tex/`).
- Motore: three.js (MIT)

Progetto personale, non commerciale. Le auto parcheggiate sono generate a caso.

## Rigenerare
`tools/base.py` → `tools/scene.py` → `tools/build.sh <versione>` (richiede i dati sorgente locali, non inclusi).
