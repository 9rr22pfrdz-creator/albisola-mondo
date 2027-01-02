# Albisola GT: istruzioni per ogni chat

Gioco di guida e città aperta nel browser: Savona, le Albisole e Celle Ligure. three.js r170, nessuna compilazione: quello che sta su `main` è il gioco online
(GitHub Pages, https://9rr22pfrdz-creator.github.io/albisola-mondo/). Mandare su `main` vuol dire pubblicare.

## Con chi lavori
- L'utente non è un programmatore. Italiano, frasi brevi, parole semplici; niente nomi di file se non servono a lui.
- Prima di un lavoro grande: come lo faresti, che cosa cambia nel gioco, quanto costa. Poi aspetta il suo sì. Quello che si vede o si sente guidando si dice prima.
- Alla fine: che cosa provare, dove, e che cosa qui non si è potuto provare (telefono, controller, scheda grafica vera).
- Impegno: mai Max. Se un lavoro ne chiede più del solito, dillo e aspetta.
- Se manca un sito o uno strumento nell'ambiente, chiedi di aggiungerlo invece di rinunciare.

## Prima di cominciare
1. `git fetch origin main` e parti da `origin/main` aggiornato: altre chat possono avere pubblicato da poco.
2. Trova il passo nel **piano d'azione**: è nell'artifact privato «Cosa manca al gioco» (cercalo per titolo fra gli artifact dell'utente). Ogni passo dice perché viene
   adesso, quando è finito e su che cosa poggia. Fai quel passo, senza anticipare i successivi. Un'idea nuova va in fondo alla lista, non dentro il lavoro in corso.
3. Non leggere tutto `README.md`: sono 24.000 parole. Cerca l'argomento con `grep -n`. Ogni file in `js/` e in `tools/` spiega in testa che cosa fa:
   `grep -m1 -H '^//' js/*.js | cut -c1-170` dà la mappa del codice in una riga a file.
4. Se il lavoro tocca uno di questi argomenti, leggi prima la sua guida:

| Argomento | Guida |
| --- | --- |
| Camminata, salto, corpi che cadono, guida delle moto | `PALESTRA.md` |
| Mappa dai video a 360 gradi, vie, facciate, quote | `tools/rilievo360/LEGGIMI.md`, poi `tools/rilievo/GUIDA_VIE.md` e `GUIDA_FACCIATE.md` |
| Rigenerare i dati della mappa e in che ordine | `README.md`, «Rigenerare i dati» |
| Prestazioni, scatti, shader | `README.md`, voci «Prestazioni» e paragrafi dalla gt90 in poi |

## Più chat sullo stesso gioco
- **Una sola chat alla volta modifica i file del gioco e pubblica**: quella che sta facendo il passo del piano. Se non sai se sei tu, chiedi.
- Le altre (ricerche, documenti, campi di prova) lavorano sul loro ramo con file nuovi e non toccano `main`.
- Quello che sta in un campo di prova si monta nel gioco solo quando lo dice l'utente. I valori di guida li ha scelti lui provando: non cambiarli di tua iniziativa.
- La macchina della chat si cancella: nei lavori lunghi salva e manda spesso sul tuo ramo.

## Su che cosa gira (deciso dall'utente il 2-1-2027)
- **Motore:** three.js col WebGL di oggi. WebGPU provato sull'iPhone Air e messo da parte: più lento, e il metodo di oggi regge già pioggia e folla (`README.md`, «Prova WebGPU»).
  Non riproporlo senza un motivo nuovo.
- **Fotogrammi minimi:** 30 stabili, anche di sera. È un traguardo: di sera in Alta l'iPhone Air oggi non ci arriva. A frenare è la scheda grafica, non il processore.
- **Telefoni più deboli da reggere:** iPhone 12 e Android di fascia media di 3-4 anni fa, in Bassa. Ancora da verificare su telefoni veri.

## Com'è fatto
- `index.html` carica `js/main.js`, che tiene insieme tutto ed è già troppo grande (3.400 righe). Un sistema nuovo va in un file suo; in `main.js` solo l'aggancio.
- La città è a riquadri: `js/world.js` carica `data/t/`. I dati in `data/` escono dai programmi in `tools/`: si corregge il programma o la sua tabella, mai il risultato a mano.
  Le fonti (`data-src/`) non sono nel deposito e si riscaricano.
- Anche `js/sagome.js` è generato (`tools/sagome_volo.mjs`).
- Le partite stanno nel browser (`js/hud.js`). Un salvataggio vecchio deve sempre aprirsi: un campo nuovo ha il suo valore di partenza in `blank()`. Gli id già pubblicati di case, gare e
  salti non cambiano; se cambia la mappa ci pensa `js/vecchi.js`.
- I lavori lunghi si fanno a tappe (`js/lavori.js`), mai tutti in un fotogramma.
- Un materiale nuovo che si incontra di rado va messo nei campioni (`campioni` in `js/world.js`, vedi `js/provini.js`), se no il gioco si ferma la prima volta che compare.

## Scrivere il codice
- Nomi e commenti in italiano, come il resto. In testa al file nuovo: che cosa fa e da quale versione, per esempio `(gt103)`.
- Gli import fra file del gioco portano la versione scritta in `VERSION`: `import { X } from './x.js?v=gtNN'`. Senza, il browser carica il file due volte. Il numero lo cambia
  solo `tools/version.sh`.
- `window.__game` dà lo stato del gioco alle prove e alla console.

## Prove
Dalla cartella del deposito, secondo quello che hai toccato. Durate misurate nella macchina della chat.

| Hai toccato | Lancia | Dura circa |
| --- | --- | --- |
| Guida, urti, ribaltamenti | `node tools/guida.mjs`, `urti.mjs`, `ribalta.mjs` | 15 secondi |
| Moto, corpi, investiti, incidenti | `node tools/prova_corpi.cjs`, `prova_fisica.cjs` | 45 secondi |
| Camminata e salto (palestra) | `node tools/prova_palestra.cjs` | 5 secondi |
| Officina, catalogo dei veicoli | `node tools/elabora.mjs`, `auto.mjs` | 1 minuto l'una |
| Traffico | `node tools/svolte.mjs`, `traffico.mjs --posti savona --min 2` | 30 secondi |
| Passanti | `node tools/pedoni.mjs folla --posti 0-1 --sec 60` | 20 secondi |
| Materiali, aspetto della città | `node tools/provini.mjs` | 1 minuto |
| Dati della mappa | `node tools/controlla.mjs`, `zone.mjs`, `ostacoli.mjs`, `liscio.mjs` | 2 minuti insieme |
| Schermo, menu, mappa grande | `tools/schermo.cjs` | 6 minuti |
| Tasti e controller | `tools/pad.cjs computer` | 3-4 minuti |

- `schermo.cjs` e `pad.cjs` vogliono il gioco servito: `python3 -m http.server 8703 &`, poi `GT_URL=http://localhost:8703 node tools/schermo.cjs`.
- `traffico.mjs`, `pedoni.mjs` e `liscio.mjs` danno numeri, non un sì o un no: confrontali con la versione pubblicata.
- Si possono lanciare insieme, due o tre alla volta. Altre opzioni in testa a ogni file.
- Già così nella gt102, non per colpa tua: `auto.mjs` dà 83 difetti, tutti del carro attrezzi; `schermo.cjs` ne dà 2, sui telefoni larghi 667 (la scheda del segnaposto
  copre i tasti della mappa); in `prova_fisica` «Scivolata in curva a 80» ogni tanto fallisce da sola. Chi le sistema toglie questa riga.
- Chi tocca `js/duerote.js`, `pilota.js`, `fisica.js`, `anatomia.js`, `schianto.js`, `caduta.js`, `investiti.js`, `main.js`, `peds.js` o `gente.js` lancia sempre `prova_corpi` e `prova_fisica`
  (regola dell'utente).
- Oltre alle prove, guarda il gioco: aprilo in Playwright e fai una schermata del punto che hai cambiato. Qui la scheda grafica è finta e si va a pochi fotogrammi al secondo:
  i fotogrammi veri li misura l'utente con Sviluppatore > Dati e prove > «Prova di consumo».
- Se una prova fallisce, lanciala anche su `origin/main` prima di dare la colpa al tuo lavoro.

## Pubblicare una versione
L'utente vuole che una versione finita e provata vada su `main` subito, senza chiederglielo ogni volta.

1. `git fetch origin main`. Se `main` è andato avanti, uniscilo al tuo ramo e rifai le prove.
2. `tools/version.sh gtNN`, col numero dopo quello in `VERSION`.
3. In `README.md` un paragrafo `**gtNN**: …` accanto a quelli delle ultime versioni: che cosa cambia, in quali file, che cosa si è imparato.
4. Commit `gtNN: che cosa cambia`, poi `git status`: un file nuovo in `vendor/` o `data/` si dimentica facilmente.
5. `git push` sul tuo ramo, poi su `main` solo se va avanti dritto:
   `git merge-base --is-ancestor origin/main HEAD && git push origin HEAD:main`. Mai forzare.
6. Dopo un minuto controlla che sia online:
   `gh api "repos/9rr22pfrdz-creator/albisola-mondo/commits/main/check-runs" --jq '.check_runs[]|[.name,.conclusion]'` deve dire `deploy`, `success`.

## Sempre
- **Il deposito è pubblico.** Mai foto o video dell'utente, persone, targhe, dati personali, chiavi; niente immagini dell'ortofoto. Marche, modelli e negozi hanno nomi inventati.
- Suoni, modelli e immagini da fuori: solo con una licenza che permette anche l'uso commerciale; fonte e licenza nel `README.md`.
- La mappa segue la realtà. Se gioco, carte e foto non concordano si cerca il perché; «era già così» non è un motivo.
- Una versione non deve girare peggio di quella prima.

## Quando il passo è finito
Tutto mandato su GitHub, README aggiornato, decisioni dell'utente salvate in memoria. Poi digli di spuntare il passo nel piano e di archiviare la chat: il passo dopo va in una chat nuova.
Se qui una riga non è più vera, correggila nello stesso lavoro. Questo file resta sotto le 150 righe.
