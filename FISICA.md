# Fisica nuova dei veicoli (prova su strada)

Auto, furgone, moto e scooter con una fisica scritta da capo, provata sulle vie attorno a piazza dei Mille. **Non è montata nel gioco**: i file del gioco non
la usano e non sono stati toccati. Si monta solo quando lo dice l'utente, dopo che ha guidato e scelto i valori.

## I file
- `js/telaio.js`: il corpo rigido (480 passi al secondo), sospensioni, gomme, motore, frizione e marce, ABS, antipattinamento, stabilità, urti. La lamiera
  cede un po' per volta e resta piegata: l'urto si assorbe e non si rimbalza.
- `js/telaio_dati.js`: pesi, misure, motori e gomme dei 12 veicoli. `datiDi` in `js/telaio_mondo.js` ricava gli altri dal catalogo.
- `js/telaio_auto.js`, `js/telaio_moto.js`: chi guida. Traducono la levetta in volante, o in piega e manubrio. I valori di partenza sono `REG_AUTO` e `REG_MOTO`.
- `js/telaio_mondo.js`: aggancio alla mappa (suolo, muri, pali, auto in sosta che si spostano se colpite).
- `js/strada.js`, `js/strada_voci.js`, `js/strada_via.js`, `js/strada_giri.js`, `strada.html`: la pagina di prova. I numeri del confronto stanno in `strada_voci.js`.

## Assi e comandi
Veicolo: x a sinistra, y in alto, z avanti. Comandi: `{ gas, freno: 0…1, sterzo: -1…1 (destra +), mano, peso: -1 indietro … 1 avanti, dietro }`.
Dentro il motore sterzo, piega e imbardata sono positivi a **sinistra**.

## Prove
- `node tools/prova_telaio.mjs [veicolo…]`: accelerazione, frenata, presa, slalom, gas e freno in curva, impennata, stoppie.
- `node tools/prova_giro.mjs [veicolo…] [--v]`: un pilota automatico fa il giro lungo e quello corto sulla mappa vera.
- Costo misurato in Node: 0,10–0,46 millesimi di secondo a fotogramma. **Mai misurata su un telefono vero.**

## La pagina da pubblicare
`ESBUILD=<cartella con esbuild> node tools/strada.mjs <cartella vuota> 300`: solo i riquadri attorno al giro, un file solo per il codice, due pacchi per i dati.

## Prima di montarla nel gioco
Misurare un telefono vero; decidere quanta presa dare (nel gioco di adesso auto e moto tengono da 1,1 a 2,1 g, molto più del vero); collegare traffico,
passanti, danni, suoni e salvataggi; tenere i valori `DUE` e `AUTO` scelti dall'utente finché non sceglie i nuovi.
