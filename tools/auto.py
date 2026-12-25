# Carrozzerie dei veicoli: modelli costruiti da uno script (bpy senza finestra). Serve il modulo bpy (pip install bpy).
#   python tools/auto.py                                    tutte: data/auto.bin (le lontane, che si scaricano all'avvio) e data/auto/ (vicine, guidate e cerchi, a richiesta): tools/pacchi.py dice cosa va dove
#   python tools/auto.py --solo citycar /cartella/prova.bin   solo queste forme (separate da virgole), con le loro ruote, tutto in un file di prova
# Lo stesso ingresso dà sempre lo stesso file, con uno o più processi (--processi, di norma due). --memoria /cartella: le forme già costruite si ritrovano lì, e si rifanno solo quelle cambiate.
# Le tabelle stanno in tools/forme/<scocca>.py, un file per scocca con tutte le sue versioni. Ogni file ha:
#   SHAPES   gli stessi numeri di js/vehicles.js (chiave = P.mod), booleani compresi: p3 due porte, doppia quattro porte anche col cassone (pick-up a doppia cabina), van una porta a cerniera per lato (la scorrevole si disegna in fianco_ap), panel fianchi ciechi dietro la porta, clad archi di plastica, rails barre sul tetto
#   TRATTI   le curve che fanno riconoscere la forma; una versione è variante(TRATTI['base'], voci che cambiano)
#   CERCHI   (se serve) disegni di ruota in più, come in tools/auto_ruote.py
# Voci dei tratti che si possono lasciare fuori (le altre sono in tools/forme/utilitaria.py, coi commenti):
#   base     dict(y0, hr): altezza da terra e tetto della scocca su cui sono prese le quote; una versione più alta o più bassa si sposta da sola. Senza: quelle della forma
#   solchi   [dict(z=[(z, y)...], forte, alto, da, a[, sfuma])]: incavi (forte < 0) o rilievi larghi lungo la fiancata, oltre alla piega. piega=dict(forte=0): fianco liscio; piega=dict(..., coda=1): il filo passa la fuga del paraurti e finisce sulla coda, invece di fermarsi lì
#   nervatura: dict(davanti, dietro, alta), una piega del cofano che stringe verso il muso, o un elenco di pieghe (la più fuori per prima); None: nessun rilievo, ma la sua fila di punti c'è
#     alta_vetro: quanto è alta la piega ai piedi del vetro (senza, come alta): il cofano si rifà e la lamiera dal vetro in poi non si muove
#     nasce=(.05, .35): fra quali distanze dal muso il rilievo cresce ((-.4, -.2): c'è già tutto sul filo davanti: il coperchio stretto dei fuoristrada). cala (.55): quanto verso il bordo il rilievo si abbassa: .1 = un coperchio piatto con lo scalino netto
#   gonna dict(y, fuori[, filo, netta]): lama sotto le porte; netta: il suo filo resta pulito anche accanto alle ruote
#   muso_piega, coda_piega, sottoporta; angolo_vetro: x dell'angolo basso del parabrezza; vetro_basso (.045): quanto dietro il piede del parabrezza, in metri lungo z, comincia il vetro (sotto resta la fascia nera). Un parabrezza quasi in piedi ne vuole di meno (anche meno di zero, fin quasi a -.03), se no la fascia ne copre metà
#   spigoli  [dict(z=[(z, y)...], forte, su, giu, da, a[, sfuma, curva])]: spigoli vivi lungo la fiancata, oltre alla piega: la lamiera sale dritta fino al filo e ne riscende, in `su` metri sopra e `giu` sotto
#     (forte < 0: una valle viva). Il filo prende una fila di punti sua, quindi il riflesso si spezza lì e non altrove
#   muso_curva, coda_curva: un numero, o (quanto, esponente): 2.2 di norma, tondo; verso 1.3 una freccia con la punta in mezzo
#   muso_pianta  la pianta del muso a facce, al posto della curva unica (muso_curva resta sotto: 0, o un filo di bombatura perché le facce non siano morte). Un elenco di sezioni dal basso in alto, tutte con gli stessi vertici: [(y, [(x, indietro[, tondo])...])...]:
#     a quella quota, visto dall'alto, il muso è una spezzata: a x dalla mezzeria sta `indietro` metri dietro la punta. Fra un vertice e l'altro la faccia è dritta, e ogni vertice è uno spigolo in piedi che sale da una sezione all'altra (se x cambia, di sbieco: facce tagliate
#     agli angoli, a freccia, a scudo). tondo: raggio (0 o niente: vivo; sul primo vertice, x = 0, smussa la chiglia di un muso a freccia). Oltre l'ultimo vertice l'ultima faccia continua. Le sezioni diverse fanno anche il profilo diverso fra mezzo e lati (il mezzo in piedi e gli angoli che
#     scappano, il paraurti che sporge solo ai lati) e le guance: un vertice più indietro dei due vicini è una valle. dict(sezioni=[...], curva=.03): quanto è morbido il passaggio da una sezione all'altra
#   muso_spigoli [dict(p=[(x, y)...], forte, ...)]: creste, valli (forte < 0) e scalini sul muso, lungo una linea vista da davanti: la lamiera viene in avanti di `forte` sul filo e ne riscende. Se la linea è coricata (o a V: il labbro del cofano sulla griglia, il filo del paraurti) i due
#     versanti sono `su` e `giu`; se è in piedi, `dentro` e `fuori` (verso la mezzeria e verso il fianco). Un versante di 1-3 cm è uno scalino: paraurti a mensola, cofano che copre la griglia. pieno: 2 di norma (versante cavo, come negli spigoli del fianco), 1 = facce piane,
#     .5 = gonfio. sfuma: gli ultimi metri dove si spegne, uno o (inizio, fine) (.12; sulla mezzeria non si spegne); curva: quanto è morbida la linea (.02). Il filo prende una fila di punti sua e il riflesso si spezza lì; vicina=1: anche nel modello vicino se è basso (da 12 mm in su c'è da solo)
#     Una cresta che attraversa uno spigolo in piedi di muso_pianta fa un dente nel riflesso: si scrive con creste(...) (tools/auto_tinte.py), che la taglia nell'incrocio
#   cofano_filo: con sopra=1 la fuga fra cofano e parafango è scavata nel cofano e non nel parafango (parafanghi alti, col filo sulla cresta); sopra=2: anche accanto ai fari e davanti (cofano in una valle, dove visto dal muso il versante di dentro del parafango è nascosto)
#   faro + faro_dentro (tocca il cofano) e/o fari=[dict(contorno, voci di faro_dentro)] (staccati: tondi, squadrati, nel paraurti; da_lontano=[punti]: il contorno del modello lontano, preso così com'è: un tondo che lì diventerebbe un rombo). Senza `faro` il cofano finisce dritto
#   fanale + fanale_dentro (tocca lo spigolo del portellone) e/o fanali=[dict(contorno, voci di fanale_dentro)] (in più blocchi, tondi, larghi; da_lontano=[punti]: il contorno solo che nel modello lontano prende il posto di blocchi sottili, che lì sparirebbero; con fine_lontano=.1 i suoi punti restano tutti). coda_fuga: (dz, dy) del gomito della fuga del paraurti; muso_fuga: lo stesso davanti, dal faro all'arco (nelle versioni alzate dy va dato: meno l'alzata). Un quarto numero, 1: nelle versioni alzate o ribassate senza dorso la fuga parte proprio dal filo del cofano. Un terzo numero: passo dei punti lungo la fuga (.024), per i fari staccati dal cofano: lì scavalca il parafango tondo, e coi punti radi fra muso e fianco resta un buco
#   coda_paraurti [('r', x, y)...]: fanali alti: il filo alto del paraurti dietro, dal portellone allo spigolo. Sopra resta parafango (pezzo 0), e la fuga comincia da lì invece che dal fanale
#   coda_sportello [('r', x, y)...]: al posto del portellone (portellone_giu non si dà) uno sportello più piccolo in mezzo alla coda, dalla mezzeria in alto alla mezzeria in basso (il cofano del motore di una corriera): è lui il pezzo 8. Quello che c'è dietro lo fanno i `riporti`
#   vetri: specchio assente = niente triangolo davanti; divisori [(z, largo[, 1 in tinta])] montanti in più; coda: dove il vetro finisce, anche prima di zd (allora il terzo vetro non c'è);
#     davanti=z: il primo vetro finisce lì con un lato dritto in piedi, e non a punta contro il montante (furgoni, col parabrezza molto più avanti della porta)
#     al posto di coda, chiude=(z in basso, z in alto): il lato dietro è dritto e in alto pende in avanti (terzo vetro a trapezio); spigolo: quanto sono morbidi i suoi angoli
#     oppure, con coda, fine=(z, inclina): non a punta ma con un lato netto, a quella z in basso, che per ogni mezzo metro d'altezza va indietro di `inclina` (negativo: in avanti, come il lunotto)
#     sul_dorso=1: il terzo vetro di `chiude` va oltre la fine del tetto, e il suo filo alto segue il dorso
#     filo=(largo, colore): un filo chiaro (cromo, alluminio) tutto attorno ai vetri di lato, preso dal bordo della cornice nera
#   antenna: z della bacchetta, o dict(z[, col]) per la pinna, in tinta
#   maniglie: una coppia per porta (un terzo valore: il colore della conca, dove passa una livrea), None = non c'è, dict = nascosta: l'incavo, dato come un'apertura; maniglia_col: colore (senza: in tinta)
#   porta: con `stacco` (gradi) il taglio dietro dell'ultima porta lascia l'arco della ruota a quell'angolo e va dritto fino al vetro in zd, di sbieco; con `cima` lì accanto al vetro sale in avanti di tanti metri
#   muso_ap, coda_ap, fianco_ap (paracolpi: giu negativo = sporge), cofano_ap (questa nella lontana c'è sempre, se non ha solo='minuti' o lontana=0): aperture e finiture; solo: si disegna quando il livello ha quella voce ('minuti' guidata, 'fuga' guidata e vicina, 'lontana', con lontana=1, solo da lontano: una livrea in una macchia sola); i contorni si danno con q, curva, ovale, copie (Auto.giri); dentro: stecche, pali, ombra, rombi=(largo, alto, filo): rete a rombi (col: il colore del filo)
#     vicina=1: nel modello vicino le stecche e i pali ci sono tutti, e una voce con solo='minuti' (i rombi di una rete) c'è anche lì: sono figure posate sul fondo, senza tagliare la lamiera, due triangoli per rombo
#   labbro_col=(r, g, b): il risvolto degli archi non è in tinta ma di quel colore (parafanghi di plastica o chiari, disegnati in fianco_ap)
#   clad=dict(largo, sporge, col (None: in tinta), quadro, spessi=1: sporgono anche nel modello vicino, corti=y: le due gambe di fuori, davanti all'arco davanti e dietro a quello di dietro, finiscono lì, contro i paraurti) e barre=dict(z, dentro, alte, larghe, spesse, col; lontana=0: non nella lontana): come sono fatti archi e barre, quando la forma ha clad e rails
#   guidata, vicina, lontana=dict(...): voci di LIVELLI diverse per questa forma (più dettaglio o meno); in più piatta=True nella lontana: prese e griglie senza pareti (una trentina di triangoli); paratia=z: una parete scura di traverso, che chiude la vista da un passaruota all'altro; vetro=[(x, metri dal muso)...]: punti in più dentro il parabrezza (un vetro grande coi bordi che girano: senza, da lontano riflette a spicchi)
#   portellone_fuga=1: il filo del portellone si vede anche in alto, dal tetto ai fanali (serve a chi non ha l'alettone)
#   scarico_comprato [dict(x, y, r[, doppio=1])]: dove l'officina monta il terminale comprato, se quello di serie sta nascosto sotto il paraurti o è solo disegnato; quanto sporge lo dà la lamiera. Senza: al posto di quelli di `scarico`
#   vetro_lontano=0: il parabrezza della lontana tiene ai bordi la luce del cofano e del tetto (le forme fatte prima di gt68); di norma prende la sua, se no nei triangoli grandi resta uno spicchio chiaro
#   ala, tergilunotto, antenna, scarico, sportellino, alette: chi non li ha non li scrive (o None). Un terminale di scarico con vicina=1 c'è anche nel modello vicino (le sportive, che da dietro si riconoscono da lì)
# Voci per le forme basse, a coda spiovente, a tre volumi e senza tetto (tutte facoltative; chi non le scrive resta com'era):
#   gobbe    [dict(x, piatta, largo, alta=[(z, h)...])]: creste (o avvallamenti, h < 0) in lungo su cofano, tetto e dietro i sedili: cima piatta larga il doppio di `piatta` attorno a x, che muore in `largo`;
#     z in ordine crescente, e agli estremi h deve tornare a 0. Il filo del cofano segue da solo la cresta del parafango
#   fianchi  [(z, curva)...]: il profilo del fianco che cambia lungo l'auto, al posto di `fianco`. baule=[(d, y)...], baule_bombe: il terzo volume, sopra la linea del tetto che scende (d come in `tetto`: metri dal muso)
#   cabina   (con baule) dict(z=[(z, x)...], ripida, sfuma, gola): da x in fuori il tetto scende (ripida: metri per metro) sulle spalle del baule e in pianta si stringe a goccia; gola: quanto è morbido l'incontro
#   dorso=1  dalla fine del tetto (tetto_fine) allo spigolo della coda è tutta pelle vista dall'alto: cofano del motore, coda spiovente, baule. Lo spigolo si trova da solo (spigolo_coda: il suo raggio) e `portellone` comincia da lì.
#     Lì sopra: `lunotto` in punti 't' (lunotto_bordo: larghezza del bordo nero); `coperchio` in punti 't' (il pezzo 8), dal mezzo davanti al fianco: o arriva allo spigolo, e portellone_giu lo continua sulla coda, o si richiude sulla mezzeria; coperchio_fine: di quanto stringere la tolleranza del suo orlo (.4: più punti, dove scavalca le gobbe; per una voce delle aperture lo stesso fa `fine`);
#     dorso_ap aperture in punti 't' (lamelle, vetro sul motore; prima=1: disegnata sotto il lunotto)
#   tetto_ap aperture sul tetto in punti 't': tetto di vetro (pm=16, col=VETRO, lontana=1), fasce. tetto_pm=1: tutto il tetto della tinta del corpo, e nelle bicolori (`bic` in js/vehicles.js) cambiano solo le fasce disegnate con pm=15. canalina=0: tetto senza canalina; canalina=dict(larga, col, sporge): gocciolatoio nero riportato delle auto vecchie
#   motore   'ant' (di norma), 'cen', 'post', 'ele': dove sta: davanti c'è allora un baule di moquette. Senza dorso il motore dietro sta sotto il portellone, fino alla quota motore_alto. motore_col=(testa, blocco): i colori; motore_vista=1: sotto un vetro, si tiene anche nella vicina
#   posti=2  una paratia al posto del divano. file_posti=(d, ...): pulmini, altri divani a d metri dietro il primo, senza cappelliera. interni=dict(sedile, bordi, plancia, fondo, volante, pannello, inserto, bracciolo): i colori dentro; sportivi=1: sedili a guscio e plancia a due colori; poggiatesta=0: schienali bassi senza (i sedili normali)
#   aperta=dict(...) si usa solo se la forma ha aperta: True in SHAPES. bordo=[(d, y)...] e bombe: la pelle dietro il parabrezza al posto del tetto; montante=[(z, d)...]: il filo alto del fianco da lì in poi;
#     vasca: il bordo dell'abitacolo in punti 't', dal mezzo davanti al mezzo dietro; gobbe: solo di questa; telaio=dict(largo, alto, col, piede): del parabrezza (piede: di quanto passa sotto il filo del cofano); ap: aperture attorno alla vasca. archi=[dict(x, z, larga, alta[, r, tondo, inclina, lunga, col, dentro])]: archetti a U dietro i sedili (Auto.archetto).
#     Il parabrezza viene dalle voci di sempre (cofano, tetto fino a dB, montante, vetro_curva), e la stessa tabella regge la chiusa e l'aperta
#   aperture: rampa=('x'|'y'|'z', a, b): fondo a filo in a e profondo `giu` in b (prese scavate); verso=(x, y, z): da che parte si scava; stecche dall'alto: (z, altezza); freccia: listelli di sbieco; spm, sgiu: codice e profondità dei listelli
#   fari/fanali da lato a lato: un contorno che comincia e finisce in x = 0; nelle strisce aste=[(x, larga, sotto, sopra) o ('f', z, larga, sotto, sopra)]: segmenti in piedi; filo=0: senza il filetto scuro attorno
#   maniglie dict(filo=(z, y, lunga, alta)): a filo della porta. specchio con camera=1: una telecamera al posto dello specchio; con uno=1 c'è solo quello del guidatore; piede=(col, quanto): il gambo d'un altro colore e più magro (1: nero, com'è di norma); con pm=15 il guscio ha la vernice del tetto e nelle bicolori cambia con lui (vale anche per l'alettone 'tetto'). estrattore=dict(q in punti 'r', giu, pinne=(x...), fuori, spessa, col, pcol)
#   mezzeria=1: anche il filo di mezzo del cofano tiene un punto a ogni fila (cofano senza nervatura che riflette da vicino). mezzo_punti (12): in quanti punti si misura quella linea, su cofano, vetro e tetto: di più se il tetto gira tutto in pochi centimetri (furgoni), o in mezzo resta una tacca. In `lontana` versi=1: ogni triangolo prende il verso dalla vista e non dalla lamiera più vicina (scatole con gli angoli del tetto vivi, dove se no resta un buco). In `vicina` e `lontana` angolo=.004: lo spigolo in piedi fra fianco e coda diventa vivo: tondo, con una striscia sola di triangoli (o uno solo per tutta la porta), piega le normali e lascia un riflesso bianco lungo lo spigolo o su tutto il fianco. angolo_letto=.004: lo stesso per il cassone di un pick-up; rientro_letto=.12 (meglio in `lontana`): lì lo spigolo resta tondo e le normali si prendono così tanto dentro ogni triangolo. In `lontana` stacchi=1: i montanti in tinta dei divisori si vedono anche lì. In `lontana` soglia=0: senza la soglia scura (una quindicina di triangoli). In `lontana` vano=1: il giro del passaruota (48 triangoli), se no da 30 m di tre quarti si vede il cielo sopra la ruota
#   ala      una voce o una lista: tipo 'tetto' (di norma); 'alta' (x mezza larghezza, y, z, corda, spessa, inclina, cala, montanti=(x...), paratie, col, mcol, largo_m, sotto); 'labbro' sullo spigolo della coda (x, lungo, alto, largo, col; z: un secondo labbro più avanti; punta=1: ai capi si spegne nella lamiera);
#            'pinna' una lama in piedi per il lungo (x, filo=[(z, y[, z al piede])...] l'orlo alto dal davanti all'indietro, spessa, col)
#   barra_luci dict(z, x mezza larghezza, alta, lunga, luce sul tetto, mezzo: metà del blocco chiaro, moduli per lato, col): la barra dei lampeggianti sul tetto. I due lati hanno i codici 4 (sinistro) e 5 (destro): nel gioco
#     si accendono a turno con la sirena (js/models.js). Con barra e rails la forma può arrivare a hr + 12 cm
#   scorta   dict(x, y centro, r raggio, larg, su quanto sta staccata dalla porta, ferro, quota): la ruota di scorta sulla porta di dietro, intera e fuori asse se x non è 0 (x > 0: a sinistra). Si apre con la porta (pezzo 8).
#     ferro: il nome di un cerchio di CERCHI, a vista; oppure coperta=dict(col, anello, quanto, cupola): un coperchio tondo, in tinta (col None) o di un colore, col suo anello in fondo alla fascia (quanto: dove comincia). La sua sporgenza conta nella lunghezza L
#     cerniere=(y...), maniglia=y: i ferri della porta, dalla parte del cardine e dall'altra (cern_x, man_x: da che x a che x, verso il cardine)
#   cardine  'lato': la porta di dietro si apre di lato come una portiera, incernierata dalla parte della scorta (o cardine=1 a sinistra, -1 a destra)
#   battenti 1: dietro ci sono due porte, una per lato: il gioco divide il pezzo 8 sulla mezzeria e ognuna gira attorno al suo spigolo (js/auto.js, js/damage.js). Il taglio in mezzo, le cerniere e la maniglia si disegnano in coda_ap
#   pedana   dict(z=(davanti, dietro), y, x mezza larghezza a cui arriva, larga, alta, col, tonda, bracci=(z...), pianta): la pedana sotto le porte, staccata dal sottoporta; tonda=1: un tubo. pianta: (col, quanto rientra) la striscia per i piedi. tubi=dict(z=(...), y, r, fuori, lungo): scarichi corti che escono di lato lì sotto
#   insegna  dict(z, x mezza larghezza, alta, lunga, luce sul tetto, col, segni=[(u0, v0, u1, v1, largo)...], scol): una scatola di traverso sul tetto, davanti e dietro si accende coi fari. segni: tratti sulle due facce (u da -1 a 1, v da 0 a 1), letti dallo stesso verso di chi guarda
#   riporti  [dict(t=..., ...)]: scatole, tubi, cilindri, serrande e parafanghi attaccati fuori dalla pelle (mezzi da lavoro): tools/auto_riporti.py
#   larga_ruota, ruota_dentro: un numero o (davanti, dietro). passaruota: quanto il vano della ruota entra dal fianco (.405; di più per le gomme larghe, che sterzando lo toccano; di meno dietro, se il divano sta fra le ruote e si vedrebbe dall'arco; un terzo numero: fin dove il fondo passa sotto, di norma come dietro). viste=(1., -1.2): da dove si svolgono muso e coda, quando il giro è molto stretto; un asse lontano vede anche il lato interno dei parafanghi e vuole raggi più lunghi: ((-.7, 3.1), -1.2). creste=1: parafanghi così tesi che dai loro bordi il raggio cade sull'altro versante (schegge accanto ai fari o sul parabrezza)
import argparse, glob, hashlib, os, pickle, runpy, shutil, subprocess, sys, tempfile, traceback
from concurrent.futures import ThreadPoolExecutor
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
from auto_base import *
from auto_ruote import CERCHI, ruota, pinza, giro as giro_
from auto_dentro import abitacolo, cuscino, posto
import auto_fari
from auto_letto import letto, sopra
from auto_riporti import Riporti
from auto_tinte import *
from pacchi import impacca
OUT = os.path.join(QUI, '..', 'data', 'auto.bin'); SHAPES, TRATTI = {}, {}
VOCI = set("""giri_archi base cintura fianco pianta pianta_alta muso muso_piega muso_curva muso_angolo muso_fuga cofano cofano_bombe nervatura tetto tetto_bombe vetro_curva coda coda_piega coda_curva coda_angolo smusso archi labbro piega solchi gonna
    fondo cofano_filo angolo_vetro montante faro faro_giunto muso_giunto muso_pianta muso_spigoli fanale portellone portellone_giu fanale_giunto coda_giunto coda_fuga coda_paraurti coda_sportello lunotto tetto_fine vetri porta maniglie maniglia_col sottoporta specchio
    muso_ap targa_ant faro_dentro fari mezzeria mezzo_punti coda_ap targa_post fanale_dentro fanali fianco_ap cofano_ap clad barre tergilunotto antenna scarico sportellino alette alette_su portellone_fuga ruota larga_ruota ruota_dentro scarico_comprato vetro_lontano luce ala guidata vicina lontana
    passaruota spigoli fianchi baule baule_bombe cabina gobbe spigolo_coda viste dorso dorso_ap coperchio coperchio_fine lunotto_bordo tetto_ap tetto_pm canalina aperta interni estrattore posti motore motore_col motore_vista creste scorta pedana barra_luci cassone cofano_chiuso tergicristalli motore_alto paraurti_fuga paraurti insegna cardine battenti file_posti riporti vetro_basso labbro_col""".split())
def raccogli(extra=()):   # le tabelle di tutte le scocche, in ordine di nome; extra: file di prova fuori da tools/forme
    if SHAPES: return
    for f in [*sorted(glob.glob(os.path.join(QUI, 'forme', '*.py'))), *extra]:
        m = runpy.run_path(f)
        for nome, qui in (('SHAPES', SHAPES), ('TRATTI', TRATTI), ('CERCHI', CERCHI)):
            for k, v in m.get(nome, {}).items():
                if k in qui: sys.exit(f'{f}: {nome} {k} c\'è già in un altro file')
                qui[k] = v
    for k in SHAPES:
        if k not in TRATTI: sys.exit(f'{k}: mancano i TRATTI')
        if TRATTI[k]['ruota'] not in CERCHI: sys.exit(f"{k}: ruota {TRATTI[k]['ruota']} sconosciuta")
        if set(TRATTI[k]) - VOCI: sys.exit(f'{k}: voci dei tratti sconosciute: {sorted(set(TRATTI[k]) - VOCI)}')

PIEGA = .10   # quanto sotto la piega della fiancata la lamiera è più rientrata
# ---- il corpo: fianco, muso, coda, e sopra il più alto fra cofano, abitacolo e, se c'è, il baule; ogni coppia si incontra con uno smusso. scoperta: al
# posto dell'abitacolo la linea alta della scocca senza tetto (tratto `aperta`).
# Le quote dei tratti valgono per una scocca a 17 cm da terra: dy la alza o la abbassa tutta (le versioni ribassate); gli archi seguono le ruote
def gradini(L, x):   # valori che cambiano lungo x: da un punto all'altro con un gradino morbido, fermi oltre i capi
    v = np.zeros(np.shape(x)) + L[0][1]
    for (a, _), (b, h) in zip(L, L[1:]): v = v + (h - v) * passa(x, a, b)
    return v
def nervature(T): n = T.get('nervatura'); return [n] if isinstance(n, dict) else list(n or ())   # una o più d'una (la prima guida le colonne di punti del cofano)
#   cassone  dietro la cabina un cassoncino a sponde al posto della coda (camioncini, tre ruote): la pelle finisce dove dice `coda` (che allora ha un avanzamento grande), senza baule né passaruota dietro. dict(chiude: la z del
#     taglio fra fianco e parete dietro della cabina; da: la z della sponda davanti; x: mezza larghezza; y: il piano; alto: le sponde; spessa; gole: quante nervature; cabina: mezza larghezza della cabina; pareti=(z davanti ai piedi, z dietro ai sedili): fin dove arriva l'abitacolo; x_ruota; parafanghi;
#     luci=(x0, x1, y0, y1); targa: quota; ganci: x; nudo=1: niente sponde, le fanno i `riporti`: qui restano piano, luci e targa). La sponda dietro è il pezzo 7; con sponda=1 è il pezzo 8, incernierata in basso, e si apre in giù (il paraurti, se c'è, lo fanno le scatole di pezzo 7)
#     vetri_luci=[(da, a, codice, colore)...]: come si divide il fanalino, da dentro (0) a fuori (1); senza: rosso e arancio
#     letto=dict(...): il cassone di un pick-up, con le fiancate stampate, l'arco della ruota, la sponda che si apre in giù e il paraurti: voci in tools/auto_letto.py. Allora di qui valgono solo chiude, cabina, pareti
#     col: il colore delle sponde, se non sono in tinta (alluminio); scatole=[(x0, x1, y0, y1, z0, z1, colore[, livello[, pezzo]])]: pezzi squadrati in più, uno per lato (montanti, telaio,
#     serbatoio, paraciclisti); livello: 'fuga' guidata e vicina, 'minuti' solo guidata, 'lontana' solo da lontano, niente ovunque
#   targa_ant=None: davanti la targa non c'è (tre ruote)
#   giri_archi=m: attorno alle ruote si tengono solo i giri di punti entro quella distanza dall'arco (musi bassi: un giro che finisce nella spalla del parafango ci lascia due denti di luce)
#   cofano_filo fitto=.0015: tolleranza sua per il filo di fianco. Dove il parafango in alto è quasi piano, un lato lungo passa mezzo centimetro sotto la lamiera, e di fianco al cofano resta aperta una fessura
#   cofano_filo trama=(file, fin dove dal muso): le file di traverso del cofano, di norma (9, .97). Un cofano lungo ne vuole fino al parabrezza, se no lì i riflessi sulle creste fanno le punte
#   cofano_filo fino=z: la fuga del cofano di fianco si disegna solo da quella z in avanti (sotto un gradino di lamiera; il pezzo resta intero)
#   paraurti_fuga=0: niente tagli fra il muso o la coda e i parafanghi (lamiera saldata di una volta, coi paraurti riportati)
#   specchio nudo=1: niente specchio d'auto (lo fanno i `riporti`)
#   cofano_chiuso=1: sotto il parabrezza non si apre niente: né fughe né vano. tergicristalli=[(perno, da x, a x, quanto alti)]: di norma due
#   passaruota=(davanti, dietro) con mezza larghezza davanti: niente parete in mezzo, la ruota è una sola e sta sulla mezzeria (ruota_dentro la mette lì: due mezze ruote affiancate). Il muso si stringe con `fianchi`
#   paraurti [dict(dove='muso' o 'coda', y=quota del mezzo, alto, fino=la z a cui finisce sul fianco, ...)]: paraurti a barra delle auto di una volta, riportati e staccati dalla lamiera, che girano sugli angoli (il muso o la coda lì sotto vanno
#     tenuti indietro di `sporge`). sporge: dalla lamiera alla faccia; raggio: dello spigolo; bombato; col; punta: gli ultimi centimetri, dove si stringe e torna verso la lamiera; basso=1: da lontano senza il lato di sotto, basso=2: neanche la punta (le barre in tinta di una scatola pesano); luci lontana=0: solo da vicino; da=la x a cui comincia (di norma 0, la mezzeria): due mezzi paraurti staccati, uno per lato; fascia=(alta, col, sporge): una striscia sulla faccia, la gomma o il
#     filo chiaro; col=None: in tinta; capi=(da che x, col): i cantonali; luci=[dict(x=(da, a), y=(giù, su) dal mezzo, col, pm)]: frecce nella barra; rostri=dict(x, largo, alto, sporge, col, gomma): i due blocchetti in piedi
class DueVolumi(Pelle):
    def __init__(s, P, T, scoperta=None):
        AL.cima = max(2.4, P['hr'] + .12)
        Vista.capo = max(3.5, P['L'] / 2 + .25); z = (T.get('cassone') or {}).get('chiude'); DI_LA.avanti = 1.6 if z is None or P['L'] / 2 + z < 2 else 2.1 + z if P['L'] < 6.5 else P['L'] / 2 + .25 + z - 2.8   # un mezzo lungo: si parte da oltre i suoi capi; la parete dietro la cabina si guarda da un metro e mezzo, in un camion da tre metri scarsi
        s.P, s.T = P, T; B = {**P, **T.get('base', {})}; s.dy = dy = P['y0'] - B['y0']; s.F = P['L'] / 2; s.W = P['W']; s.za = s.F - P['fa']; s.zp = -s.F + P['ra']; s.arco = P['wr'] + T.get('luce', .05); s.vani = [(s.za, P['wr'], s.arco), (s.zp, P['wr'], s.arco)]; s.pick = T.get('cassone'); c = lambda k, sig=.02: Curva(T[k], sig)
        s.cint, s.pz, s.cof, s.tet = [Curva([(a, b + dy) for a, b in L], sig) for L, sig in ((T['cintura'], .06), (T['piega']['z'], .1), (T['cofano'], .03), (T['tetto'], .035))]
        s.fia, s.pia, s.pia2, s.mus, s.cod, s.rm, s.rc, s.rs = c('fianco', .018) if 'fianco' in T else None, c('pianta', .08), c('pianta_alta', .08), c('muso', .018), c('coda', .016), c('muso_angolo', .05), c('coda_angolo', .05), c('smusso', .05); s.dh = P['hr'] - B['hr'] - dy; s.solchi = [(Curva([(a, b + dy) for a, b in k['z']], .06), k) for k in T.get('solchi', ())]; s.spi = [(Curva([(a, b + dy) for a, b in k['z']], k.get('curva', .05)), {**dict(sfuma=.25), **k}) for k in T.get('spigoli', ())]
        if s.pick: s.zp = s.pick['chiude']; s.vani[1] = (s.zp, T['fondo'] + dy, .005)   # il passaruota dietro si chiude: resta un'intaccatura di mezzo centimetro nel bordo basso
        s.mpi, s.msp = None, []
        if T.get('muso_pianta'):
            m = T['muso_pianta']; m = m if isinstance(m, dict) else dict(sezioni=m); L = sorted(m['sezioni'], key=lambda a: a[0]); n = len(L[0][1])
            if n < 2 or any(len(q) != n for _, q in L) or any(a[0] >= b[0] for _, q in L for a, b in zip(q, q[1:])): raise ValueError('muso_pianta: ogni sezione vuole gli stessi vertici (almeno due), dalla mezzeria in fuori')
            Y = [L[0][0] - .5, *(y for y, _ in L), L[-1][0] + .5]; fitta = np.unique(np.concatenate([np.arange(Y[0], Y[-1], .01), Y])); c = lambda k, i: Curva(list(zip(fitta, np.interp(fitta, Y, [L[0][1][k][i], *(q[k][i] for _, q in L), L[-1][1][k][i]]))), m.get('curva', .03))   # dritto fra due sezioni, morbido solo dove cambia
            s.mpi = [(c(k, 0), c(k, 1), max(q[k][2] if len(q[k]) > 2 else 0. for _, q in L)) for k in range(n)]; s.mpy = L[0][0], L[-1][0]
        for k in T.get('muso_spigoli', ()):
            k = {**dict(pieno=2, sfuma=.12, curva=.02), **k}; piedi = 'fuori' in k; p = sorted([q[::-1] if piedi else q for q in k['p']]); f = due(k['sfuma']); s.msp.append(({**k, 'piedi': piedi, 'da': p[0][0], 'a': p[-1][0], 'sf': (0 if not piedi and p[0][0] <= 0 else f[0], f[1])}, Curva(p, k['curva'])))
        s.fz = [(z, Curva(q, .018)) for z, q in T.get('fianchi', ())]; su = lambda L, sig: L and Curva([(a, b + dy) for a, b in L], sig); s.bau = su(T.get('baule'), .03); s.cab = T.get('cabina') and Curva(T['cabina']['z'], .06); s.sco = scoperta; s.bor = su(scoperta and scoperta['bordo'], .03); s.sc = T.get('spigolo_coda')
    def punto(s, vista, q, N=90, vuoto=False): return super().punto(vista if not s.pick or vista.t != 'dietro' else DI_LA, q, N, vuoto)   # col cassone la parete dietro sta un metro e mezzo più avanti
    def vano(s, zc): return s.vani[0 if zc == s.za else 1][1:]   # quota e raggio del passaruota che sta a quella z
    def sezione(s, q, z):   # larghezza del fianco alla quota q: una sezione sola (`fianco`) o più d'una lungo la macchina (`fianchi`), che sfumano l'una nell'altra
        if not s.fz: return s.fia(q)
        v = s.fz[0][1](q)
        for (a, _), (b, f) in zip(s.fz, s.fz[1:]): t = passa(z, a, b); v = v * (1 - t) + f(q) * t
        return v
    def largo(s, y, z):   # semilarghezza del fianco
        T, W = s.T, s.W; v = y - s.dy; yb = s.cint(z) - s.dy; q = np.where(v > .6, .6 + (v - .6) * .4 / np.maximum(yb - .6, .1), v); g = passa(q, .9, 1.2)
        w = W * s.sezione(q, z) * (s.pia(z) * (1 - g) + s.pia2(z) * g); a1, a2, a3 = T['archi']; su = 1 - passa(q, .84, 1.04)
        for zc, A in ((s.za, a2), (s.zp, a3))[:1 if s.pick else 2]: r = np.maximum(np.hypot(z - zc, y - s.P['wr']) - s.arco, 0); w = w + su * (a1 * np.exp(-(r / .035)**2) + A * np.exp(-(r / .17)**2))
        # piega: sopra scende in fuori, sotto una sola conca larga che va da un parafango all'altro; ai due capi sfuma in mezzo metro
        p = T['piega']; t = y - s.pz(z); f = p['forte'] * passa(z, p['da'], p['da'] + .55) * (1 - passa(z, p['a'] - .5, p['a'])); u = np.maximum(-t / PIEGA, 0)
        w = w + f * np.where(t > 0, .5 * np.exp(-t / .08), .5 * np.exp(np.minimum(t, 0) / .05) - .9 * u * np.exp(1 - u))
        for c, k in s.solchi: w = w + k['forte'] * np.exp(-((y - c(z)) / k['alto'])**2) * passa(z, k['da'], k['da'] + k.get('sfuma', .25)) * (1 - passa(z, k['a'] - k.get('sfuma', .25), k['a']))   # altri incavi (forte < 0) o rilievi lungo la fiancata
        for c, k in s.spi: t = y - c(z); w = w + k['forte'] * np.maximum(1 - np.where(t > 0, t / k['su'], -t / k['giu']), 0)**2 * passa(z, k['da'], k['da'] + k['sfuma']) * (1 - passa(z, k['a'] - k['sfuma'], k['a']))
        k = T.get('gonna')   # minigonna: una lama che sporge sotto le porte
        return w if not k else w + k['fuori'] * passa(z, s.zp + .30, s.zp + .44) * (1 - passa(z, s.za - .44, s.za - .30)) * (1 - passa(v, k['y'], k['y'] + .035))
    def labbro(s, P):   # gli ultimi millimetri della lamiera attorno alle ruote girano in dentro: è lì che l'arco prende luce
        b, h = s.T['labbro']; r = np.minimum(*[np.hypot(P[:, 2] - z, P[:, 1] - s.P['wr']) - s.arco for z in ((s.za, s.zp) if not s.pick else (s.za, s.za))]); return np.where((r > -.004) & (np.abs(P[:, 0]) > s.W - .365), h * np.maximum(1 - r / b, 0)**2, 0.)
    def nerva(s, x, d):   # il mezzo del cofano sta più alto, col bordo vivo lungo una linea che stringe verso il muso
        v = 0.
        for n in nervature(s.T): t = x - (n['davanti'] + (n['dietro'] - n['davanti']) * np.clip((d - .1) / .9, 0, 1.2)); v = v + (n['alta'] + (n.get('alta_vetro', n['alta']) - n['alta']) * passa(d, .45 * s.P['dA'], .95 * s.P['dA'])) * passa(d, *n.get('nasce', (.05, .35))) * np.where(t < 0, 1 - n.get('cala', .55) * np.exp(np.minimum(t, 0) / .10), (1 - n.get('cala', .55)) * np.exp(-np.maximum(t, 0) / .028))
        return v
    def sopra(s, x, z):
        T, P = s.T, s.P; k = (np.abs(x) / s.W)**2; d = s.F - z; cof = s.cof(d) - T['cofano_bombe'] * k + s.nerva(np.abs(x), d)
        if s.sco: t = passa(d, P['dA'] - .02, P['dA'] + .10); y = cof * (1 - t) + (s.bor(d) - s.sco.get('bombe', .02) * k) * t
        else: sp = T['vetro_curva'] * k * (1 - passa(d, P['dB'] + .1, P['dB'] + .7)); y = np.maximum(np.where(d > P['dB'], -9., cof), s.tet(d - sp) - T['tetto_bombe'] * k + s.dh * passa(d, P['dA'], P['dB']))
        if s.bau:
            b = np.where(d < T['baule'][0][0], -9., s.bau(d) - T.get('baule_bombe', .04) * k); c = T.get('cabina')
            if c and not s.sco: f = c.get('sfuma', .10); u = np.maximum(np.abs(x) - s.cab(z) + f, 0); y = y - c.get('ripida', 1.) * np.where(u < 2 * f, u * u / (4 * f), u - f)   # cabina più stretta del baule: ai lati scende sulle spalle
            r = c.get('gola', .06) if c else 1e-6; y = np.maximum(y, b) + np.maximum(r - np.abs(y - b), 0)**2 / (4 * r)
        for g in (*T.get('gobbe', ()), *(s.sco.get('gobbe', ()) if s.sco else ())): y = y + gradini(g['alta'], z) * (1 - passa(np.abs(np.abs(x) - g['x']), g.get('piatta', 0), g['largo']))   # gobbe (o conche) larghe sul cofano, sul tetto, dietro i sedili
        return y
    def gradino(s, k, y): p = s.T.get(k); return p['fondo'] * passa(y - s.dy, p['y'], p['y'] + p['alto']) if p else 0.
    def curva(s, k, x): v = s.T[k]; v, e = v if isinstance(v, tuple) else (v, 2.2); return v * (np.abs(x) / s.W)**e   # di quanto muso e coda, visti dall'alto, arretrano andando verso il fianco
    def fronte(s, x, y):
        z = s.F - s.mus(y - s.dy) - s.gradino('muso_piega', y) - s.curva('muso_curva', x)
        if not s.mpi and not s.msp: return z
        x, v = np.abs(x), y - s.dy
        if s.mpi:   # la spezzata: una rampa per vertice, smussata del suo raggio
            X, B, R = [c(v) for c, _, _ in s.mpi], [c(v) for _, c, _ in s.mpi], [r for *_, r in s.mpi]; rampa = lambda t, r: np.maximum(t, 0) if r <= 0 else np.where(np.abs(t) < r, (t + r)**2 / (4 * r), np.maximum(t, 0)); p = [(b1 - b0) / (x1 - x0) for x0, x1, b0, b1 in zip(X, X[1:], B, B[1:])]; r = R[0]
            z = z - B[0] - p[0] * (x if r <= 0 else np.where(x < r, (x * x + r * r) / (2 * r), x))
            for k in range(1, len(p)): z = z - (p[k] - p[k - 1]) * rampa(x - X[k], R[k])
        for k, c in s.msp:
            u, t = (v, x - c(v)) if k['piedi'] else (x, v - c(x)); a, b = (k['fuori'], k['dentro']) if k['piedi'] else (k['su'], k['giu']); z = z + k['forte'] * np.maximum(1 - np.where(t > 0, t / a, -t / b), 0)**k['pieno'] * s.spento(k, u)
        return z
    def spento(s, k, u): (a, b), da, fi = k['sf'], k['da'], k['a']; return (passa(u, da, da + a) if a else np.where(u < da, 0., 1.) if k['piedi'] else 1.) * (1 - passa(u, fi - b, fi) if b else np.where(u > fi, 0., 1.))
    def retro(s, x, y): return -s.F + s.cod(y - s.dy) + s.gradino('coda_piega', y) + s.curva('coda_curva', x)
    def G(s, x, y, z):
        v = y - s.dy; a = s.largo(y, z) - np.abs(x); g = smin(a, s.fronte(x, y) - z, s.rm(v)); r = z - s.retro(x, y); g = smin(g, r, s.rc(v)); q = s.rs(z); q = q if s.sc is None else q + (s.sc - q) * passa(a - r, -.06, .06); return smin(g, s.sopra(x, z) - y, q)   # spigolo_coda: raggio dello spigolo fra il dorso e la coda, quando non è quello dei fianchi

# ---- quanto dettaglio per livello. Una forma può cambiare qualche voce coi tratti `guidata`, `vicina`, `lontana` (dict con le sole voci diverse)
# La vicina è quella che pesa sul gioco (in un piazzale pieno sono cinquanta insieme): ruote comprese deve stare sotto 5000 triangoli, meglio 4500
LIVELLI = {
    'guidata': dict(corda=.014, torce=4.5, tol=.0035, passo=1.3, fuga=.0095, solco=.006, arco=20, pareti=True, stecche=1, minuti=True, file=(.26, .34, .42, .52, .62, .72, .95), anelli=(.018, .042, .075, .115, .16, .21, .265), piega=(.040, -.022, -.055, -PIEGA),
        muso=(.215, .25, .31, .38, .46, .54, .585, .69, .74, .79, .84), muso_linee=(-.6, 0, .5, 1, 1.8), coda=(.215, .26, .32, .38, .505, .55, .60, .635, .67, .73, .80, .89, 1.00, 1.14), coda_piega=(-.6, 0, .5, 1, 1.8)),
    'vicina': dict(liscia=.022, corda=.050, torce=18, tol=.016, passo=3.2, fuga=.0085, solco=0, arco=9, pareti=False, stecche=3, minuti=False, file=(.38, .60, .94), anelli=(.035, .10, .19), piega=(-.055,),
        muso=(.30, .46, .57, .71, .80), muso_linee=(-.3, .5, 1.3), coda=(.28, .385, .54, .605, .66, .74, .86, 1.0), coda_piega=(-.5, .5, 1.5)),
    'lontana': dict(corda=.09, torce=None, tol=.032, passo=9., fuga=0, solco=0, arco=3, pareti=False, stecche=0, minuti=False, lontana=True, file=(), anelli=(), piega=(), muso=(), muso_linee=(), coda=(), coda_piega=()),
}
FI, DA, RE, AL, DI_LA = Vista('fianco'), Vista('davanti'), Vista('dietro'), Vista('alto'), Vista('dietro'); DI_LA.avanti = 1.6

due = lambda v: tuple(v) if isinstance(v, (tuple, list)) else (v, v)   # una misura sola, o una davanti e una dietro
class Contorno(list): pass   # punti di un contorno; fine: quanto stringere la tolleranza con cui si semplifica
class Auto:
    """Una carrozzeria a un livello: Z metà da specchiare, I pezzi interi, A alettone di serie, M maniglie (nella metà, ma il loro buio sulla porta farebbe una stella: i triangoli attorno sono grandi), V vetri dei fari."""
    def __init__(s, P, T, livello):
        vivo = (T.get(livello) or {}).get('angolo')
        if vivo: T = {**T, 'coda_angolo': [(0, vivo), (3., vivo)]}
        s.P, s.T, s.K, s.S = P, T, {**LIVELLI[livello], **(T.get(livello) or {})}, DueVolumi(P, T); s.bz, s.zf, s.zd = piani(P); s.p3 = bool(P.get('p3') or P.get('van') or P.get('bed') and not P.get('doppia')); s.sp = s.sponda_ = None; s.cieca = bool(P.get('panel')); s.fari_, s.fanali_, s.avvisi, s.sbieco = [], [], [], None; s.ap = T['aperta'] if P.get('aperta') else None; s.SV = s.S; s.do = T.get('dorso'); s.co = {**dict(pannello=POR, inserto=INS, bracciolo=BRA), **T.get('interni', {})}
        if s.ap: s.S = DueVolumi(P, T, s.ap)   # senza tetto: SV, la pelle chiusa, resta solo per il parabrezza
        for q in (s.S, s.SV): q.corda, q.torce, q.liscia, q.creste, q.versi = s.K['corda'], s.K['torce'], s.K.get('liscia', .0015), T.get('creste', 0), s.K.get('versi', 0); q.vivo = vivo
        s.Z, s.I, s.A, s.M, s.V = [Zuppa() for _ in range(5)]; s.VM, s.VC = [Vista('giro', c) for c in T.get('viste', (1.0, -1.2))]; s.VM.fronte, s.VM.dietro = True, False; s.VC.fronte, s.VC.dietro = False, True; s.file(); s.linee(); s.fianco(); s.sopra_(); s.do and s.dorso_(); s.muso(); s.coda(); s.specchio(); s.barre(); s.riportati(); s.ap and s.vasca(); T.get('barra_luci') and s.lampeggianti(); T.get('scorta') and s.scorta(); T.get('pedana') and s.pedana(); T.get('insegna') and s.insegna(); T.get('riporti') and Riporti(s)
        for a in s.ali(): s.alettone(a) if a.get('tipo', 'tetto') == 'tetto' else dict(alta=s.ala_alta, pinna=s.pinna, labbro=s.codino)[a['tipo']](a)
        if s.K['minuti']: s.minuti(); s.vani()
        elif T.get('motore_vista') and s.K['fuga']: s.motore_dietro()
        if not s.K['minuti'] and not s.K.get('lontana'): s.scarichi(8)
    def file(s):   # le quote delle file: fiancata (rf, funzioni di z), muso (rm) e coda (rc)
        S, K, T = s.S, s.K, s.T; s.rf = [(lambda z, q=q: S.dy + (.6 + (q - .6) * (S.cint(z) - S.dy - .6) / .4 if q > .6 else q)) for q in K['file']] + [(lambda z, d=d: S.pz(z) + d) for d in ((0, *K['piega']) if K['piega'] else ())]
        g = lambda k, L: [s.q(T[k]['y'] + T[k]['alto'] * u) for u in L] if k in T else []; s.rm = [s.q(y) for y in K['muso']] + g('muso_piega', K['muso_linee']); s.rc = [s.q(y) for y in K['coda']] + g('coda_piega', K['coda_piega'])
    def ali(s): a = s.T.get('ala'); return [a] if isinstance(a, dict) else list(a or ())   # una o più d'una
    # punti e linee sulla pelle
    def p(s, q):
        V = dict(f=FI, d=DA, r=RE, t=AL)[q[0]]; P = s.S.punto(V, [q[1:3] if q[0] == 't' else (q[1], s.q(q[2]))], vuoto=True)[0]; di_striscio = lambda P: np.abs(s.S.normale(P)[:, 2]) < .10
        if np.isnan(P[0]) or q[0] in 'dr' and di_striscio(P[None])[0]:   # un punto dato da dietro o da davanti che manca la coda o il muso finirebbe a metà fiancata
            t = ''
            if q[0] in 'dr': X = np.arange(0, s.P['W'] + .02, .004); G = s.S.punto(V, np.stack([X, X * 0 + s.q(q[2])], 1), vuoto=True); k = ~np.isnan(G[:, 0]); k[k] = ~di_striscio(G[k]); t = f": a quella quota {'la coda' if q[0] == 'r' else 'il muso'} arriva a x {X[k].max():.3f}; più in là si dà di fianco, ('f', z, y)" if k.any() else ''
            raise ValueError(f'il punto {tuple(q)} cade fuori dalla scocca{t}')
        return P
    def avviso(s, t): s.K['minuti'] and t not in s.avvisi and s.avvisi.append(t)
    def lin(s, L, vista, chiusa=False, passo=.012):   # punti di controllo -> linea fitta sulla pelle
        q = [(*(vista.a2([s.p(a)])[0] if not isinstance(a[0], (int, float)) else a[:2]), a[3] if len(a) > 3 else 0) if not isinstance(a[0], (int, float)) else a for a in L]
        u = infittisci(arrotonda(q + ([q[0]] if chiusa else []), False), passo); P = s.S.punto(vista, u)
        for i in (0, -1):
            if abs(u[i][0]) < 1e-9 and vista.t != 'fianco': P[i][0] = 0
        return P
    def sf(s, p, *fissi):   # semplifica alla tolleranza del livello, tenendo i punti dati
        p = np.asarray(p); return sfoltisci(p, s.K['tol'], [int(np.linalg.norm(p - f, axis=1).argmin()) for f in fissi])
    def tagli(s, p, quote):   # semplifica una linea tenendo un punto dove attraversa ogni fila (quote: altezze, fisse o in funzione di z): fughe e contorni prendono le file, e i riflessi non fanno denti lì accanto
        p = np.asarray(p, float); out = [p[:1]]; f = []; n = 1
        for a, b in zip(p, p[1:]):
            t = []
            for q in quote:
                d = [c[1] - (float(q(c[2])) if callable(q) else q) for c in (a, b)]
                if d[0] * d[1] < 0: t.append(d[0] / (d[0] - d[1]))
            for u in sorted(t):
                if .02 < u < .98: out.append((a + (b - a) * u)[None]); f.append(out[-1][0]); n += 1
                else: f.append(a if u < .5 else b)
            out.append(b[None])
        return s.sf(np.concatenate(out), *f)
    def bordo(s, z, d, S=None):   # sul tetto, il punto a distanza d dal fianco
        S = S or s.S; z = np.asarray(z, float); y = np.full_like(z, 1.2); x = None
        for _ in range(30): x = S.largo(y, z) - d; y = S.sopra(x, z)
        return S.punto(AL, np.stack([x, z], 1))
    def spigolo(s, m):   # lo spigolo fra dorso e coda, trovato da solo: il punto di mezzo dello smusso, dalla mezzeria fin dove incontra la linea alta del fianco (m: quanto sta dentro); e due file, una sopra e una sotto
        S = s.S; a = math.pi - np.linspace(0, 1.45, 100); r = lambda z: S.rs(z) if S.sc is None else S.sc + 0 * z; z = -S.F + .1 + 0 * a; y = S.sopra(0 * a, z)
        for _ in range(12): p = S.punto(s.VC, np.stack([a, y - 1.4 * r(z)], 1)); z = p[:, 2]; y = S.sopra(p[:, 0], z)
        n = S.normale(p); n[:, 1] = 0; n /= np.linalg.norm(n, axis=1)[:, None]; k = lambda q: S.punto(AL, (p - n * (q * r(z))[:, None])[:, [0, 2]]) * np.where(np.arange(len(p))[:, None] == 0, [[0, 1, 1]], [[1, 1, 1]]); d = k(.27); e = S.largo(d[:, 1], d[:, 2]) - d[:, 0] - m(d[:, 2]); i = int(np.argmax(e < 0))
        q = d[i - 1] + (d[i] - d[i - 1]) * e[i - 1] / (e[i - 1] - e[i]); return np.concatenate([d[:i], S.punto(AL, [q[[0, 2]]])]), k(1.5)[:i - 6], p[:i - 6] * np.where(np.arange(i - 6)[:, None] == 0, [[0, 1, 1]], [[1, 1, 1]])
    def arco(s, zc, a0, a1): n = max(2, int(round(abs(a1 - a0) / 220 * s.K['arco'] * 2))); a = np.radians(np.linspace(a0, a1, n + 1)); y, r = s.S.vano(zc); return np.stack([zc + r * np.cos(a), y + r * np.sin(a)], 1)
    def anelli(s, f, zc, a0, a1):   # attorno agli archi: giri concentrici con gli stessi raggi del contorno: il parafango allargato piega in 25 cm, e i riflessi lo seguono solo se le file girano con lui
        if s.S.vano(zc)[1] < .1: return
        S, K = s.S, s.K; n = max(2, int(round(abs(a1 - a0) / 220 * K['arco'] * 2))); a = np.radians(np.linspace(a0, a1, n + 1)); D = np.array([v for v in K['anelli'] if v <= S.T.get('giri_archi', 9)]); R = S.arco + D[:, None]; q = np.stack([zc + R * np.cos(a), s.P['wr'] + R * np.sin(a)], 2); p = S.punto(FI, q.reshape(-1, 2), vuoto=True).reshape(q.shape[:2] + (3,)); p[q[:, :, 1] < s.yb + .012] = np.nan
        k = S.T.get('gonna') or {}; v = q[:, :, 1] - S.dy
        if k.get('netta'): p[(v > k['y'] + .002) & (v < k['y'] + .034)] = np.nan   # un punto dei giri a mezza rampa tira su la lama a dente
        f.trama(p, np.minimum(D * .7, .022 * K['passo'])[:, None])
    def linee(s):
        S, T, P, F = s.S, s.T, s.P, s.S.F; yb = s.q(T['fondo']); s.yb = yb; W = P['W']; g0 = math.degrees(math.asin((yb - P['wr']) / S.arco)); s.g0 = g0
        # filo del cofano: dall'angolo del parabrezza alla punta del faro, poi sopra il faro e lungo il bordo davanti
        cf = T['cofano_filo']; d = Curva(cf['d'], .03); xc = T.get('angolo_vetro', W - .165); zc = F - (P['dA'] + T['vetro_curva'] * (xc / P['W'])**2) + .03; s.zc = zc; z = np.linspace(zc, cf['punta'], 40); a = s.bordo(z, d(z))
        if T.get('gobbe'):   # un parafango che fa una gobba: il filo sta sulla sua cresta, mai nella valle, dove di fianco il parafango sarebbe nascosto
            x = np.array([(lambda X: X[int(np.argmax(np.round(S.sopra(X, X * 0 + p[2]), 4)))])(np.linspace(p[0], float(S.largo(p[1], p[2])) - .02, 60)) for p in a]); k = np.hanning(9)[1:-1]; x = np.maximum(np.convolve(np.pad(x, 3, 'edge'), k / k.sum(), 'valid'), a[:, 0]); x[0] = a[0][0]; a = S.punto(AL, np.stack([x, z], 1))
        b = s.lin([('t', a[-1][0], a[-1][2]), *cf['punti']], AL); an = s.p(cf['angolo'])
        k = int(np.linalg.norm(b - an, axis=1).argmin()); s.fk, s.fa, s.fd = sfoltisci(a, min(s.K['tol'], cf['fitto'] * (1 if s.K['minuti'] else 3))) if 'fitto' in cf else s.sf(a), s.sf(b[:k + 1]), s.sf(b[k:])   # tre tratti: parafango, sopra il faro, bordo davanti
        # montante e canalina del tetto: dallo stesso angolo fino in fondo al tetto
        m = Curva(T['montante'], .05); z = np.linspace(zc, T['tetto_fine'], 120); dd = m(z) + (d(zc) - m(zc)) * (1 - passa(zc - z, 0, .12)); t = s.bordo(z, dd, s.SV); s.mo_ = t
        s.zv = F - P['dB'] + .03; vz = lambda x, z0: z0 - T['vetro_curva'] * (np.asarray(x) / P['W'])**2
        i = int(np.abs(t[:, 2] - (s.zv - T['vetro_curva'] * (t[:, 0] / P['W'])**2)).argmin()); s.mo1, s.mo2 = s.sf(t[:i + 1]), s.sf(t[i:])
        q = np.linspace(0, 1, 30); s.vs = s.sf(s.SV.punto(AL, np.stack([t[i][0] * q, s.zv + (t[i][2] - s.zv) * q**2], 1)))       # bordo alto del parabrezza, dal centro
        s.ce = s.sf(S.punto(AL, np.stack([a[0][0] * q, F - P['dA'] + .03 + (zc - (F - P['dA'] + .03)) * q**2], 1))); s.ce[-1] = s.fk[0]; s.vs[-1] = s.mo2[0]                                      # bordo dietro del cofano, dal centro
        s.pi, s.cv = s.mo1, s.ce   # montante e base del parabrezza
        if s.ap:   # senza tetto: il montante resta al parabrezza, e la linea fra fianco e sopra corre bassa, dall'angolo del cofano fino alla coda
            s.cv = s.SV.punto(AL, s.ce[:, [0, 2]]); s.cv[-1] = s.pi[0]; z = np.unique(np.concatenate([np.linspace(zc, T['tetto_fine'], 120), [s.bz, s.zf]]))[::-1]; t = s.bordo(z, Curva(s.ap.get('montante') or T['montante'], .05)(z)); t[0] = s.fk[0]
            k = [int(np.abs(z - q).argmin()) for q in (s.zf, s.bz)]; s.alto_a = t; s.mo1, s.mo2, s.pd = t[:1], s.sf(t, *t[k]), t[k]   # pd: gli spigoli alti della porta
            h = s.lin(s.ap['vasca'], AL); s.hd = h; k = [int((np.linalg.norm(h - p, axis=1)).argmin()) for p in s.pd]; s.hk = h[k]; s.H = s.sf(h, *s.hk)   # il bordo dell'abitacolo, dal mezzo davanti al mezzo dietro
        if s.do:   # dorso: dal tetto allo spigolo della coda, dove la linea alta del fianco finisce
            m_ = Curva((s.ap or {}).get('montante') or T['montante'], .05); d, d1, d2 = s.spigolo(m_); z = np.linspace(T['tetto_fine'], d[-1][2], 90); u = s.bordo(z, m_(z)); u[0], u[-1] = t[-1], d[-1]; s.mo3 = s.sf(u); t = np.concatenate([t, u[1:]]); s.d1, s.d2 = s.sf(d1), s.sf(d2); k = ()
            if T.get('coperchio') and T.get('portellone_giu'): c = s.p(T['coperchio'][-1]); j = int(np.linalg.norm(d - c, axis=1).argmin()); k = (d[j], d[max(j - 1, 0)])   # dove il taglio del coperchio scavalca lo spigolo, e il punto accanto: la fuga lo taglia lì, e su un lato lungo un palmo restava una fessura nera di un millimetro
            s.df = s.sf(d, *k); s.cp = k[0] if k else None
        # faro: contorno basso, dalla punta all'angolo interno
        s.fb1 = s.fb2 = s.fk[-1:]   # senza `faro` (fari staccati dal cofano: tratto `fari`) la fuga del paraurti parte dalla punta del cofano
        if T.get('faro'): fa = s.lin([('t', *s.fk[-1][[0, 2]]), *T['faro'], ('t', *s.fd[0][[0, 2]])], s.VM); fa[0], fa[-1] = s.fk[-1], s.fd[0]; g = s.p(T['faro'][T['faro_giunto']]); i = int(np.linalg.norm(fa - g, axis=1).argmin()); s.fb1, s.fb2 = s.sf(fa[:i + 1]), s.sf(fa[i:])
        g = s.fb1[-1]
        A = lambda zc, a, b: S.punto(FI, s.arco(zc, a, b)); s.a1, s.a2 = A(S.za, g0, T['muso_giunto']), A(S.za, T['muso_giunto'], 180 - g0); g1 = math.degrees(math.asin((yb - S.vano(S.zp)[0]) / S.vano(S.zp)[1])); s.a3, s.a4 = A(S.zp, g1, T['coda_giunto']), A(S.zp, T['coda_giunto'], 180 - g1)
        su = np.array([0, S.dy]) if s.do else 0   # g ed e hanno già la quota vera, e lin aggiunge dy un'altra volta: si toglie. Senza dorso resta com'era: le versioni alte e basse già pubblicate hanno la fuga disegnata così
        fu = T.get('muso_fuga', (.012, 0)); sm = np.array([0, S.dy]) if len(fu) > 3 else su; c2 = s.lin([('f', *(g[[2, 1]] - sm - [0, .004 if T.get('gobbe') else 0])), ('f', *(s.a1[-1][[2, 1]] * .45 + g[[2, 1]] * .55 + fu[:2] - sm), .05), ('f', *(s.a1[-1][[2, 1]] - sm))], FI); s.c2 = s.sf(c2)
        if len(fu) > 2:   # punti a passo uguale sulla lamiera
            p = S.punto(FI, infittisci(FI.a2(c2), .0015)); p[0] = g; l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); s.c2 = p[np.unique(np.searchsorted(l, np.linspace(0, l[-1] - 1e-6, int(l[-1] / (fu[2] * s.K['passo'])) + 2)))]
        s.c2[0], s.c2[-1] = g, s.a1[-1]
        q = np.linspace(0, 1, 60); th = s.VM.a2(s.a1[:1])[0][0]; s.gm = s.sf(S.punto(s.VM, np.stack([th * q, yb + 0 * q], 1))); s.gm[0][0] = 0; s.gm[-1] = s.a1[0]
        zz = np.linspace(s.a2[-1][2], s.a3[0][2], 30); s.so = s.sf(S.punto(FI, np.stack([zz, yb + 0 * zz], 1))); s.so[0], s.so[-1] = s.a2[-1], s.a3[0]
        s.dietro_(t, su)
        if S.mpi or S.msp: s.spigoli_muso()
        s.cl = {**dict(largo=.042, sporge=.010, col=PLAST, quadro=2.), **T.get('clad', {})} if P.get('clad') else None   # archi di plastica (largo, quanto sporge; quadro: 2 tondi, 3-4 squadrati)
        if s.cl: s.c2, s.i2 = s.incrocio(s.c2, S.za); s.c3, s.i3 = s.incrocio(s.c3, S.zp) if not S.pick else (s.c3, 0)
    def dietro_(s, t, su=0):   # t: la linea alta del fianco, dal davanti alla coda; dal suo ultimo punto scendono il lato del portellone, il fanale e la fuga del paraurti
        S, T = s.S, s.T; yb = s.yb
        # dietro: lato del portellone, fanale, fuga del paraurti
        po = s.lin([('t', *t[-1][[0, 2]]), *T['portellone']], s.VC); po[0] = t[-1]; s.po = s.tagli(po, s.rc)   # (col dorso: dallo spigolo della coda in giù)
        s.fn1 = s.fn2 = s.po[-1:]; g = s.po[-1]; e = s.a3[-1]
        if T.get('fanale'):
            fn = s.lin([T['portellone'][-1], *T['fanale'], T['portellone'][-1]], s.VC); fn[0] = fn[-1] = s.po[-1]; s.fnd = fn[:-1]; j = int(np.linalg.norm(fn - s.p(T['fanale'][T['fanale_giunto']]), axis=1).argmin()); s.fn1, s.fn2 = s.sf(fn[:j + 1]), s.sf(fn[j:]); g = fn[j]   # fn1 dentro, fn2 fuori (da sotto a sopra)
        dz, dy = T.get('coda_fuga', (.075, -.13)); s.c3 = s.tagli(s.lin([('f', *(g[[2, 1]] - su)), ('f', *(g[[2, 1]] + [dz, dy] - su), .06), ('f', *(e[[2, 1]] - su))], FI), s.rc + ([S.pz] if s.K['piega'] and T['piega'].get('coda') else [])); s.c3[0], s.c3[-1] = g, e; s.pc = None
        if s.K['piega'] and T['piega'].get('coda'): d = np.abs(s.c3[:, 1] - S.pz(s.c3[:, 2])); i = int(d.argmin()); s.pc = s.c3[i] if d[i] < 1e-3 else None   # dove la piega attraversa la fuga: lo stesso punto nelle due falde
        s.ip, s.pb = 0, None
        gi0 = lambda: s.lin([T['portellone'][-1] if not s.do else ('t', *s.cp[[0, 2]]), *T['portellone_giu']], s.VC); s.gi = s.df[:1] if s.do and s.cp is None else s.po[-1:].copy() if not T.get('portellone_giu') else s.sf(gi0()); s.gi[0] = s.gi[0] if s.do and s.cp is None else s.cp if s.do else s.po[-1]   # lato e bordo basso del portellone (o del baule); un coperchio che finisce prima dello spigolo non ne ha
        if T.get('coda_paraurti'):   # il filo alto del paraurti: un capo sul bordo del portellone, l'altro sulla fuga c3: lì i due punti entrano nelle linee
            L = T['coda_paraurti']; y = s.q(L[-1][2])
            if len(s.gi) > 1: gi = gi0(); a = gi[int(np.linalg.norm(gi - s.p(L[0]), axis=1).argmin())]; gi[0] = s.gi[0]; s.gi = s.sf(gi, a)
            else: a = s.p(L[0]) * [0, 1, 1]
            i = int(np.nonzero((s.c3[:-1, 1] - y) * (s.c3[1:, 1] - y) <= 0)[0][0]); u = (s.c3[i][1] - y) / (s.c3[i][1] - s.c3[i + 1][1]); b = s.S.punto(FI, [(s.c3[i] + (s.c3[i + 1] - s.c3[i]) * u)[[2, 1]]])[0]; s.c3 = np.insert(s.c3, i + 1, b, 0); s.ip = i + 1
            s.pb = s.sf(s.lin([('r', a[0], a[1] - s.S.dy), *L[1:], ('f', b[2], b[1] - s.S.dy)], s.VC)); s.pb[0], s.pb[-1] = a, b
        th = s.VC.a2(s.a4[-1:])[0][0]; q = np.linspace(0, 1, 60); s.gc = s.sf(S.punto(s.VC, np.stack([math.pi + (th - math.pi) * q, yb + 0 * q], 1))); s.gc[0][0] = 0; s.gc[-1] = s.a4[-1]
        q = np.linspace(0, 1, 30); zt = T['tetto_fine']; tt = s.mo3[0] if s.do else t[-1]; s.tf = s.sf(S.punto(AL, np.stack([tt[0] * q, zt - .02 + .02 * q**2], 1))); s.tf[-1] = tt; s.tf[0][0] = 0; s.fc = s.df if s.do else s.tf   # fc: da dove comincia la coda
    def spigoli_muso(s):   # le linee degli spigoli del muso (muso_pianta, muso_spigoli) sulla pelle: s.sm = [(punti, vivo)]. Dove escono dalla falda del muso (bordo del cofano, fuga del parafango, fondo) il contorno prende lì un punto, così le due falde vicine lo hanno uguale; s.smy: le quote sulla mezzeria
        S, K = s.S, s.K; s.sm, s.smy = [], []; hi = K['minuti']
        if not K['fuga']: return
        L = []; y = np.arange(s.yb - .02, float(s.fd[0][1]) + .10, .008) - S.dy
        for i, (c, b, r) in enumerate(S.mpi or ()):
            if i and i < len(S.mpi) - 1: L.append((np.stack([c(y), y], 1), r <= 0, 0))
        for k, c in S.msp:
            if not hi and abs(k['forte']) < .012 and not k.get('vicina'): continue
            u = np.linspace(k['da'], k['a'], 160); u = u[S.spento(k, u) > .12]; f = lambda t: np.stack([c(u) + t, u] if k['piedi'] else [u, c(u) + t], 1); L.append((f(0), True, 1 if not k['piedi'] else 0)); k['piedi'] or k['da'] <= 0 and s.smy.append(s.q(float(c(0)))); a = (k['dentro'], k['fuori']) if k['piedi'] else (k['giu'], k['su'])
            if hi: L += [(f(g * d * (1 if d <= .06 else .38)), False, 0 if k['piedi'] else 1) for g, d in zip((-1, 1), a)]   # il piede di uno scalino, o il punto dove un versante lungo piega di più
        con = lambda: s.VM.a2(unisci(s.fd[::-1], s.fa[::-1], s.fb1, s.c2, s.a1[::-1], s.gm[::-1]))
        for q, vivo, cor in L:
            P = S.punto(DA, q + [0, S.dy], vuoto=True); P = P[~np.isnan(P).any(1)]
            if len(P) < 4: continue
            P[0][0] = 0 if P[0][0] < 1e-6 else P[0][0]; u = s.VM.a2(P); d = dentro(u + [1e-5, 0], con()); d[0] |= P[0][0] == 0; g = np.flatnonzero(np.diff(np.concatenate([[0], d.astype(int), [0]])))
            for i, j in zip(g[::2], g[1::2]):
                if j - i < 4: continue
                T = [P[i:j]]
                for a, b, capo in ((i - 1, i, 0), (j - 1, j, 1)):
                    if a < 0 or b >= len(P): continue
                    o = s.innesta(u[a], u[b])
                    if o is not None: T = [o[None], *T] if not capo else [*T, o[None]]
                p = np.concatenate(T); fi = (p[0], p[-1])
                if cor: a = s.VM.a2(p)[:, 0]; k = [int(np.abs(a - t).argmin()) for t in np.arange(0, a[-1], .085 * K['passo'])]; p = sfoltisci(p, K['tol'], [t for t in k if 0 < t < len(p) - 1 and a[0] < a[t]])
                else: p = s.tagli(p, s.rm)
                s.sm.append((p, vivo))
    def innesta(s, a, b):   # il punto dove il tratto a-b (nella vista del muso) attraversa il bordo del cofano, la fuga del parafango o il fondo: entra in quella linea
        for nome in ('fd', 'fa', 'fb1', 'c2', 'gm'):
            L = getattr(s, nome); q = s.VM.a2(L); d = b - a
            for i, (p, r) in enumerate(zip(q, q[1:])):
                e = r - p; n = d[0] * e[1] - d[1] * e[0]
                if abs(n) < 1e-14: continue
                w = p - a; t = (w[0] * e[1] - w[1] * e[0]) / n; k = (w[0] * d[1] - w[1] * d[0]) / n
                if not (-1e-9 <= t <= 1 + 1e-9 and 0 <= k <= 1): continue
                l = np.linalg.norm(L[i + 1] - L[i])
                if k * l < .006: return L[i]
                if (1 - k) * l < .006: return L[i + 1]
                o = s.S.punto(s.VM, [p + e * k])[0]; setattr(s, nome, np.insert(L, i + 1, o, 0)); return o
    def cinta(s, a): k = s.cl['quadro']; return (s.S.arco + s.cl['largo']) * (np.abs(np.cos(a))**k + np.abs(np.sin(a))**k)**(-1 / k)   # raggio del bordo di fuori degli archi di plastica
    def incrocio(s, L, zc):   # dove una fuga attraversa quel bordo: il punto entra nella linea, così le due falde che ci si incontrano lo hanno uguale
        y, z = L[:, 1] - s.P['wr'], L[:, 2] - zc; d = np.hypot(y, z) - s.cinta(np.arctan2(y, z)); i = np.nonzero(d[:-1] * d[1:] < 0)[0][-1]; q = L[i] + (L[i + 1] - L[i]) * d[i] / (d[i] - d[i + 1]); return np.insert(L, i + 1, s.S.punto(FI, [q[[2, 1]]]), 0), i + 1
    def archi_clad(s, f, arco, L, i, zc):   # la parte di un arco che sta in una falda: dal labbro alla fuga L (tagliata nel punto i), al bordo di fuori, giù fino al fondo
        if s.K.get('lontana') and s.cl['col'] is None: return   # in tinta e senza rilievo, da lontano, non si vedrebbero
        dentro_, fuga = (arco, L[i:][::-1]) if np.abs(arco[-1] - L[-1]).sum() < 1e-6 else (arco[::-1], L[i:][::-1]); p = L[i]; a0 = math.atan2(p[1] - s.P['wr'], p[2] - zc); basso = dentro_[0]; a1 = math.atan2(basso[1] - s.P['wr'], basso[2] - zc); a1 = a1 + 2 * math.pi if a1 < -math.pi / 2 else a1; corti = s.q(s.cl['corti']) if s.cl.get('corti') and math.cos(a1) * zc > 0 else None
        if corti: dentro_ = dentro_[int(np.abs(dentro_[:len(dentro_) // 2 + 1, 1] - corti).argmin()):]; corti = float(dentro_[0][1])
        a = np.linspace(a0, a1 + math.copysign(.25, a1 - a0), 30); R = s.cinta(a); q = np.stack([zc + R * np.cos(a), s.P['wr'] + R * np.sin(a)], 1)[1:]; k = np.nonzero(q[:, 1] < (corti or s.yb - .004))[0]; q = q[:k[0] + 1] if len(k) else q
        if corti: q[-1, 1] = corti
        c = s.cl; f.regione(np.concatenate([dentro_, fuga[1:], s.sf(s.S.punto(FI, q))]), **(dict(col=c['col']) if c['col'] is not None else dict(pm=1, col=BIANCO)), giu=-c['sporge'] if s.K['pareti'] or c.get('spessi') and not s.K.get('lontana') else 0, muro=dict(col=c['col'], buio=.8) if c['col'] is not None else dict(pm=1, col=BIANCO, buio=.8))
    # punti sparsi in modo regolare dentro una falda: colonne U, file V (di una vista); r = distanza minima da contorni e altri punti
    def semina(s, f, vista, U, V, r=.03): g = np.stack(np.meshgrid(U, V), -1); f.trama(f.S.punto(vista, g.reshape(-1, 2), vuoto=True).reshape(g.shape[:2] + (3,)), r)
    def giro(s, L, vista, passo=.01):
        p = s.lin(L, vista, True, passo); c = sfoltisci(p, s.K['tol'] * getattr(L, 'fine', 1.))[:-1]
        if s.K['minuti'] and annodato(vista.a2(c)): s.avviso(f'contorno che si incrocia: {[tuple(round(v, 3) if isinstance(v, float) else v for v in q) for q in list(L)[:5]]}...')
        return c
    def fuga(s, f, p, lato, larga=1., **k): s.K['fuga'] and len(p) > 1 and f.fuga(p, s.K['fuga'] * larga, lato, prof=s.K['solco'], col=FUGA if s.K['solco'] else FILO, **k)   # larga: dove la si guarda di striscio
    def q(s, y): return y + s.S.dy   # quota legata al fondo della scocca
    # ---- vetri di lato: filo alto e basso in funzione di z
    def vetrata(s):
        if s.ap: q = s.alto_a[::-1]; s.up = Curva([tuple(p) for p in q[:, [2, 1]]], 0); s.lo = lambda z: s.up(z) - .02; s.vz = (0, 0); s.fi = 0; return   # senza tetto: niente vetri, la porta finisce col bordo alto del fianco
        S, V = s.S, s.T['vetri']; e = Curva(V['sopra'], .1); a, b = round(min(s.T['tetto_fine'] - .165, V['coda'][0][0] - .06 if s.do and V.get('coda') else 9), 4), round(S.F - s.P['dA'] + .04, 4); a = min(a, V['chiude'][0] - .02) if V.get('sul_dorso') else a; z = np.linspace(a, b, int(round((b - a) / .01)) + 1); y = np.full_like(z, 1.3)
        for _ in range(40): y = S.sopra(S.largo(y, z), z) - e(z)
        if 'chiude' in V: (zb, zt) = V['chiude']; yb = float(S.cint(zb)); y = np.where(z < zt, np.minimum(y, yb + (z - zb) * (np.interp(zt, z, y) - yb) / (zt - zb)), y)   # il vetro in coda finisce con un lato dritto che in alto pende in avanti, come la coda
        up = Curva(list(zip(z, y)), .02 if 'chiude' not in V else V.get('spigolo', .012)); (z1, y1), (z0, y0) = V.get('coda') or ((zb - .10, 0), (zb, 0)); zz = np.linspace(z0 + .10, b - .05, 40); fine = [(z1 - .3, float(up(z1)) - y1 + .3), (z1, float(up(z1)) - y1), (z0, float(S.cint(z0)) + y0 + .012)] if 'chiude' not in V else [(q, float(S.cint(q))) for q in (z1 - .3, z1, z0)]
        lo = Curva([*fine, *zip(zz, S.cint(zz))], .022); g = np.linspace(s.zf - .29, b, 400); d = up(g) - lo(g); zf = float(g[np.argmax(d < .016)]); g = np.linspace(z1 - .1, V['chiude'][1] if 'chiude' in V else z0, 400); d = up(g) - lo(g); zr = float(g[np.argmax(d > .03)]); zr, s.fi = V.get('fine', (zr, 0)); zf = V.get('davanti', zf); s.up, s.lo, s.vz = up, lo, (zr, zf)
    def fascia(s, z0, z1, a, b, n=24, i0=0., i1=0.):   # poligono sulla pelle fra z0 e z1, rientrato di a sotto e b sopra; i0, i1: di quanto i due lati corti pendono all'indietro salendo
        k = lambda c, z: np.sqrt(1 + ((c(z + .01) - c(z - .01)) / .02)**2); L = lambda z: s.lo(z) + a * k(s.lo, z); U = lambda z: s.up(z) - b * k(s.up, z); g = np.linspace(z0 - .3, z1, 600); h = np.where((g >= z0 - i0) & (U(g) - L(g) > .008)); fine = g[h[0][-1]]
        def lato(z, inc):   # dove il lato corto inclinato incontra il filo alto
            if not inc: return z
            t = np.linspace(0, 1, 200); y = L(z) + t * .5; zz = z - inc * t; m = y >= U(zz); return float(zz[m][0]) if m.any() else z
        q = lambda c, z: s.S.punto(FI, np.stack([z, c(z)], 1)); zl = np.linspace(z0, min(z1, fine), n); zu = np.linspace(lato(z0, i0), min(lato(z1, i1), fine), n); m = lambda z: U(z) - L(z) > .0079; zl = zl[m(zl)]; zu = zu[m(zu)] if 'chiude' in s.T['vetri'] else zu
        return unisci(s.sf(q(L, zl)), s.sf(q(U, zu))[::-1])
    # ---- fianco: parafango, porte, vetri, montanti
    def fianco(s):
        S, T, P, K = s.S, s.T, s.P, s.K; con = unisci(s.fb1[::-1], s.fk[::-1], s.mo1, s.mo2, *([s.mo3] if s.do else ()), s.po, s.fn2[::-1], s.c3, s.a3[::-1], s.so[::-1], s.a2[::-1], s.c2[::-1]); f = Falda(S, FI, con, (.42, 1)); f.unico = not K['fuga']; s.vetrata(); V = T.get('vetri') or dict(telaio=0); zr, zf = s.vz; pv = K['pareti']; hi = K['minuti']
        if pv: f.onda(S.labbro, .55)
        # il taglio di ogni porta fa tutto il giro: sale lungo il finestrino e gira sopra i vetri, un dito sopra la cornice nera. Il bordo dietro dell'ultima gira attorno alla ruota, se ci arriva
        pp = T['porta']; ys = s.q(pp['y']); bz, z1, z2 = s.bz, s.zf, s.zd; ra = S.arco + pp['arco']; tl = K['tol']; su = lambda z: s.up(z) + (V['telaio'] if not s.ap else -.0006)
        def ultimo(z0, z):
            cima = [(z, float(s.lo(z)), .02), (z + pp['cima'], float(su(z + pp['cima'])))] if pp.get('cima') else [(z, float(su(z)))]
            h = ra**2 - (z - S.zp)**2
            if S.pick or z > S.zp and (h <= 0 or P['wr'] + math.sqrt(h) < ys + .06): return s.tagli(s.lin([(z0, ys), (z, ys, pp['raggio']), *cima], FI), s.rf)
            ar = lambda y: S.zp + math.sqrt(ra**2 - (y - P['wr'])**2); a1 = math.radians(pp['stacco']) if 'stacco' in pp else math.acos((z - S.zp) / ra) if h > 0 else math.pi / 2; a0 = math.asin((ys + .06 - P['wr']) / ra); arc = [(S.zp + ra * math.cos(a), P['wr'] + ra * math.sin(a)) for a in np.linspace(a0, a1, 14)]
            sb = [(z, float(s.lo(z)), .02)] if 'stacco' in pp else []; s.sbieco = (arc[-1], sb[0]) if sb else None; sb = [] if pp.get('cima') else sb
            return s.tagli(sfoltisci(s.lin([(z0, ys), (ar(ys + .06), ys, .05), *arc, *sb, *cima], FI), tl * .5), s.rf[-3:])
        zm = (z1 + bz) / 2 if s.p3 else bz; h1 = S.arco**2 - (z1 - S.za)**2; s.sopra_ruota = h1 > 0 and P['wr'] + math.sqrt(h1) > ys + .12
        if s.sopra_ruota:   # la porta comincia sopra la ruota davanti (musi corti): il suo bordo scende fino all'arco e gli gira attorno
            a0, a1 = math.acos((z1 - S.za) / ra), math.pi - math.asin((ys + .06 - P['wr']) / ra); arc = [(S.za + ra * math.cos(a), P['wr'] + ra * math.sin(a)) for a in np.linspace(a0, a1, 14)]; zm = min(zm, arc[-1][0] - .06)   # il filo di sotto riparte sempre da dietro la ruota
            g1 = s.tagli(sfoltisci(s.lin([(z1, float(su(z1))), (*arc[0], .06), *arc[2:], (arc[-1][0], ys, .05), (zm, ys)], FI), tl * .5), s.rf[-3:])
        else: g1 = s.tagli(s.lin([(z1, float(su(z1))), (z1, ys, pp['raggio']), (zm, ys)], FI), s.rf)
        zc = pp.get('cima', 0); alto = lambda a, b, n: (lambda zz: s.sf(S.punto(FI, np.stack([zz, su(zz)], 1))))(np.linspace(a, b, n)); u1 = alto(z1, bz + (zc if s.p3 else 0), 30)
        if s.p3: g2 = ultimo(zm, bz); s.telai = [(2, g1, g2, u1[::-1], bz, z1)]; tagli = [(g1, -1, 0), (g2, -1, -1)]; alti = (u1,)   # telai: numero, bordo davanti, dietro, in alto, piani; tagli: linea, da che parte la fuga, quale capo sta in alto
        else: g2 = s.tagli(s.lin([(bz, float(su(bz))), (bz, ys)], FI), s.rf); g3 = ultimo(bz, z2); u2 = alto(bz, z2 + zc, 24); s.telai = [(2, g1, g2[::-1], u1[::-1], bz, z1), (4, g2, g3, u2[::-1], z2, bz)]; tagli = [(g1, -1, 0), (g2, 1, 0), (g3, -1, -1)]; alti = (u1, u2)
        if s.ap:   # il taglio arriva giusto sul bordo alto, che lì ha già i suoi due punti
            for g, _, e in tagli: g[e] = s.pd[int(np.abs(s.pd[:, 2] - g[e][2]).argmin())]
        for pz, a, b, u, *_ in s.telai: f.pezzo(unisci(a, b, u) if not s.ap else np.concatenate([a, b, u[1:-1] + [0, .04, 0]]) if len(u) > 2 else unisci(a, b), pz)
        # file di punti lungo la fiancata: seguono piega, spalla e soglia, così i riflessi corrono dritti
        n = K['passo']; Zc = np.arange(round(.06 - S.F, 4), round(S.F - .11, 4), .125 * n); da, a = T['piega']['da'] + .24, T['piega']['a'] - .10; da = max(da, float(s.pc[2])) if s.pc is not None else da; da = max(da, S.zp + .03) if S.pick and 'letto' in S.pick else da; giunti = [(z2 if zc and g is tagli[-1][0] else g[e][2], l) for g, l, e in tagli]
        if K['piega']:   # la piega: uno spigolo vivo, e file parallele sotto e sopra. Dove una fuga la attraversa i punti sono gli stessi
            z = np.unique(np.round(np.concatenate([[da, a], Zc[(Zc > da + .05) & (Zc < a - .05)], *[[zg - l * K['fuga'] * k for k in ((0, .24, .72, 1) if K['solco'] else (0, 1))] for zg, l in giunti]]), 6)); p = S.punto(FI, np.stack([z, S.pz(z)], 1)); s.pc is not None and z[0] == round(da, 6) and p.__setitem__(0, s.pc); f.linea(p, viva=T['piega']['forte'] > 0)
        if K['fuga']:
            for c, k in S.spi:   # gli altri spigoli vivi: il loro filo, e due file dove la lamiera finisce di scendere
                z0, z1 = k['da'] + .2 * k['sfuma'], k['a'] - .2 * k['sfuma']; z = np.unique(np.round(np.concatenate([[z0, z1], Zc[(Zc > z0 + .05) & (Zc < z1 - .05)], *[[zg - l * K['fuga'] * u for u in ((0, .24, .72, 1) if K['solco'] else (0, 1))] for zg, l in giunti if z0 < zg < z1]]), 6)); p = S.punto(FI, np.stack([z, c(z)], 1), vuoto=True); f.linea(p[~np.isnan(p).any(1)], viva=k['forte'] > 0)
        if K['anelli']: s.anelli(f, S.za, T['muso_giunto'], 180 - s.g0); s.anelli(f, S.zp, s.g0, T['coda_giunto'])
        zp = Zc[(Zc > da) & (Zc < a)]
        if K['piega']: f.trama(np.stack([S.punto(FI, np.stack([zp, S.pz(zp) + dy], 1)) for dy in K['piega']]), .012 * n)
        if K['file']: f.trama(np.stack([S.punto(FI, np.stack([Zc, q(Zc) + 0 * Zc], 1), vuoto=True) for q in s.rf[:len(K['file'])]]), .030 * n)
        if T.get('sottoporta') and K.get('soglia', 1):   # soglia scura fra i due archi
            z = np.linspace(S.zp + .2, S.za - .2, 24); y = s.q(Curva([(S.zp, T['sottoporta'][0]), (S.za, T['sottoporta'][1])], 0)(z)); f.regione(S.punto(FI, np.concatenate([np.stack([z, y * 0 + s.yb - .03], 1)[[0, -1]], s.sfuv(np.stack([z, y], 1))[::-1]])), col=PLAST)
        s.aperture(f, T.get('fianco_ap', ()), FI)   # paracolpi, inserti, prese
        if s.cl: s.archi_clad(f, s.a2, s.c2, s.i2, S.za); S.pick or s.archi_clad(f, s.a3, s.c3, s.i3, S.zp)
        if s.cieca: zr = bz - V.get('cieco', .035)   # furgonetta: dietro la porta lamiera
        if s.ap:   # senza tetto: solo maniglie, tagli e bordi
            s.maniglie(f)
            for g, l, e in tagli: s.fuga(f, g, l)
            s.fuga(f, s.fk, 1); s.fuga(f, s.c2, 1); s.fuga(f, s.c3[s.ip:], -1); s.f_fia = f.fai(s.Z); s.archi_(); return pv and s.spessori()
        if K.get('lontana'):
            t = [q for d in sorted((d for d in V.get('divisori', ()) if K.get('stacchi') and len(d) > 2 and d[2]), reverse=True) for q in (d[0] + d[1] / 2, d[0] - d[1] / 2)]; t = [zf, *t, zr]
            for a, b in zip(t[::2], t[1::2]): f.regione(s.fascia(b, a, .005, .005, 60, i0=s.fi if b == zr else 0), pm=12, col=VETRO)
            f.fai(s.Z); return s.archi_()
        # vetri: una fascia nera, e dentro una lastra fra un montante e l'altro. divisori: montanti in più (z, largo[, 1 in tinta])
        l = 0
        if V.get('filo'): l = V['filo'][0] * (1 if hi else 1.25); f.regione(s.fascia(zr, zf, 0, 0, 240 if 'chiude' in V else 60, i0=s.fi), col=V['filo'][1])   # il filo chiaro: prima la fascia di metallo, poi la nera rientrata
        f.regione(s.fascia(zr + l, zf, l, l, 240 if 'chiude' in V else 60, i0=s.fi), col=LUCIDO)
        a, b = V['cornice']; zv = zr + (a if s.fi else 0); m = V['montante']; gv = .004 if pv else 0; w = dict(col=LUCIDO, buio=.8); ve = dict(col=VETRO, giu=gv, muro=w); tri = V.get('specchio') and zf - V['specchio'] - V['barra'] > .06; zs, inc = (V['specchio'], V['inclina']) if tri else (zf, 0)
        M = sorted([(bz, m, m, 0), *([] if s.p3 else [(z2, .024, .028, 0)]), *[(d[0], d[1] / 2, d[1] / 2, len(d) > 2 and d[2]) for d in V.get('divisori', ())]], reverse=True); cima = zs
        for z, dietro, davanti, tinta in [*M, (zv, 0, 0, 0)]:
            z0 = max(z + davanti, zv)
            if cima - z0 > .06 and not (s.cieca and cima < bz): f.regione(s.fascia(z0, cima, a, b, i0=s.fi if z0 == zv else 0, i1=inc if cima == zs else 0), pm=11 if z0 >= bz else 12, **ve)
            if tinta and z > zr: f.regione(s.fascia(z - dietro, z + davanti, -.0025, -.0025), pm=1, col=BIANCO)   # un pelo più alto della fascia nera, che se no spunta a puntini lungo i due bordi
            cima = min(cima, z - dietro)   # due montanti uno sull'altro (uno largo in tinta sopra il taglio fra le porte): il vetro dopo comincia dove finisce il più largo
        if hi and tri: f.regione(s.fascia(V['specchio'] + V['barra'], zf, a, b, i0=inc), pm=11, **ve)   # triangolo fisso davanti allo specchio
        s.maniglie(f)
        for g, l, e in tagli:   # sulla vernice il taglio ha i bordi del suo colore, fra i vetri è nero
            i = np.nonzero(g[:, 1] < s.lo(g[:, 2]) + .004)[0]; j, k = (max(i[0] - 1, 0), len(g)) if e == 0 else (0, i[-1] + 2); h = g[j:k].copy()
            if len(h) < len(g) or g[e][1] > s.lo(g[e][2]) + .004: y = float(s.lo(h[e][2])); h[e] = S.punto(FI, [(h[e][2], y)])[0]
            s.fuga(f, h, l)
            if hi: q = [g[e], h[e]]; s.fuga(f, S.punto(FI, np.stack([[p[2] for p in q], [p[1] for p in q]], 1))[::1 if e == 0 else -1], l, smusso=(0, LUCIDO))
        for g in alti: s.fuga(f, g, 1)
        if not T['cofano_filo'].get('sopra') and not T.get('cofano_chiuso'): s.fuga(f, s.fk if 'fino' not in T['cofano_filo'] else (lambda q: S.punto(AL, q[q[:, 1] >= T['cofano_filo']['fino']][::3]))(infittisci(s.fk[:, [0, 2]], .005)), 1)
        u = T.get('paraurti_fuga', 1); u and not T.get('cofano_chiuso') and s.fuga(f, s.c2, 1); u and not S.pick and s.fuga(f, s.c3[s.ip:], -1)
        s.f_fia = f.fai(s.Z); s.archi_()
        if pv: s.spessori()
    def maniglie(s, f):   # None: quella porta non ha maniglia; un'apertura (dict): è un incavo, di solito nel montante nero fra i vetri; filo=(z, y, lunga, alta): a filo della lamiera, si vede solo il suo contorno
        for h, (pz, *_, zb, _) in zip(s.T['maniglie'] if s.K['fuga'] else (), s.telai):
            if not h: continue
            if not isinstance(h, dict): s.maniglia(f, zb + h[0], s.q(h[1]), pz, *h[2:]); continue
            if 'filo' not in h: s.aperture(f, (h,), FI); continue
            z, y, l, a = h['filo']; z += zb; e = .0035 if s.K['minuti'] else .005; r = lambda k: s.giro([('f', z + i * (l / 2 + k), y + j * (a / 2 + k), min(.012, a * .35)) for i, j in ((-1, 1), (1, 1), (1, -1), (-1, -1))], FI)
            if not s.K['minuti']: r = lambda k: s.S.punto(FI, np.array([(z + i * (l / 2 + k), s.q(y) + j * (a / 2 + k)) for i, j in ((-1, 1), (1, 1), (1, -1), (-1, -1))]))   # quattro angoli e basta: sfoltito, il rettangolo di dentro spariva
            f.regione(r(e if s.K['minuti'] else 0), col=FUGA if s.K['minuti'] else FILO); f.regione(r(0 if s.K['minuti'] else -e), pm=h.get('pm', 1), col=h.get('col', BIANCO), giu=.0015 if s.K['minuti'] else 0)
    def sfuv(s, q): return s.sf(np.concatenate([q, 0 * q[:, :1]], 1))[:, :2]
    def maniglia(s, f, z, y, pz, tinta=None):   # arco di 19 cm staccato due dita, sopra una conca della stessa vernice (tinta: la conca di un altro colore, dove passa una fascia di livrea)
        S = s.S; hi = s.K['minuti']; n = 16 if hi else 8; a = np.linspace(0, 2 * math.pi, n, endpoint=False) + (.2 if hi else 0); e = lambda t, k: np.sign(t) * np.abs(t)**k; giro = lambda k, q: S.punto(FI, np.stack([z + (.104 - q) * e(np.cos(a), .62), y - .002 + (.034 - q) * e(np.sin(a), .75) * k], 1))
        ti = dict(pm=1, col=BIANCO) if tinta is None else dict(pm=0, col=tinta)
        if hi: f.regione(giro(1, 0), **ti); f.reg[-1]['conca'] = len(f.reg); f.regione(giro(1, .013), giu=.013, buio=.86, muro=dict(**ti, buio=.9), **ti)   # conca lunga quanto la maniglia: il bordo scende sfumato, della stessa tinta
        else: f.regione(giro(1, .006), buio=.80, **ti)
        u = np.linspace(-1, 1, 9 if hi else 4); pen = .010; mc = s.T.get('maniglia_col'); mc = dict(pm=1) if mc is None else dict(pm=0, col=mc); c = S.punto(FI, np.stack([z + .097 * u, y + .004 + pen * .5 * u], 1)); n = S.normale(c)
        if (n @ n.T).min() < .97: m = n.mean(0); m /= np.linalg.norm(m); r = c[0] + (c[-1] - c[0]) * (u[:, None] + 1) / 2; c = r + m * max(0, ((c - r) @ m).max()) * (1 - u[:, None]**4); n = np.tile(m, (len(u), 1))   # dove scavalca una piega della fiancata la presa resta dritta: una normale sola, da un capo all'altro, sul punto che sporge di più
        h = .026 * (1 - np.abs(u)**4) + (0 if hi else .004); r = .0135; G = []
        for i in range(len(u)): t = np.array([0, 1, 0]); t = t - n[i] * (t @ n[i]); t /= np.linalg.norm(t); k = r * (1 - .35 * u[i]**4); G.append([c[i] - t * k + n[i] * (h[i] - .010), c[i] - t * k * .7 + n[i] * h[i], c[i] + t * k * .7 + n[i] * (h[i] + .001), c[i] + t * k + n[i] * (h[i] - .010)])
        s.M.rete(np.array(G), liscia=70, pez=pz, **mc)
    # ---- spessore delle porte: bordo di 3 cm e pannello interno col numero della porta, battuta e montante del vano nella scocca
    def spessori(s):
        S, P = s.S, s.P; D = .03; tol = .007
        for pz, a, b, u, z0, z1 in s.telai:
            L = np.concatenate([a, b[1:], u if not s.ap else u[:0]]); L = sfoltisci(L, tol, [i for i in (len(a) - 1, len(a) + len(b) - 2, len(a) + len(b) - 1) if i < len(L)]); L = np.concatenate([L, L[:1]]) if not s.ap else L; n = S.normale(L); n[:, 2] = 0; n /= np.linalg.norm(n, axis=1)[:, None]; I = L - n * D; L = L - n * .004   # appena sotto la pelle: le corde non spuntano dalla fuga
            c = L[:-1].mean(0); d = L - c; ar = sum(np.cross(d[i], d[i + 1])[0] for i in range(len(d) - 1)); seq = 1 if ar > 0 else -1; alto = L[:, 1] > s.lo(L[:, 2]) - .14; t = np.nonzero(np.diff(alto.astype(int)))[0]
            K = L - n * (D + .055); q = [0, *(t + 1), len(L) - 1]   # in alto bordo e vano sono scuri: attraverso i vetri non si vede mai la vernice
            for i, j in zip(q, q[1:]):
                if j <= i: continue
                v = dict(col=NERO, pm=0) if alto[i:j + 1].mean() > .5 else dict(pm=1); A, B, C = I[i:j + 1], L[i:j + 1], K[i:j + 1]
                s.Z.rete(np.stack([A, B] if seq > 0 else [B, A]), liscia=30, buio=.45, pez=pz, **v); s.Z.rete(np.stack([C, B] if seq < 0 else [B, C]), liscia=30, buio=.5, col=(26, 27, 29))   # la faccia del vano guarda dentro l'apertura: il battitacco e le guarnizioni sono di plastica nera
            # pannello interno sotto la cintura, dal basso: tasca, bracciolo che sporge di tre centimetri, inserto chiaro, bordo; e la maniglia
            Zc = np.linspace(z0 + .012, z1 - .012, 5 if pz == 2 else 4); c = s.co; fasce = [(0, .004, c['pannello']), (.34, .018, c['pannello']), (.44, .022, c['bracciolo']), (.47, .058, c['bracciolo']), (.55, .058, c['bracciolo']), (.58, .024, c['inserto']), (.90, .026, c['pannello']), (1, .030, None)]; R = []
            for z in Zc:
                y0 = s.q(s.T['porta']['y']) + .012
                k = max([(S.arco + s.T['porta']['arco'])**2 - (z - c)**2 for c in (S.za, S.zp)[0 if s.sopra_ruota else 1:2 - bool(S.pick)]] or [-1]); y0 = max(y0, P['wr'] + math.sqrt(k) + .012) if k > 0 else y0
                if s.sbieco and pz == s.telai[-1][0] and z < s.sbieco[0][0]: (za, ya), (zb, yb, _) = s.sbieco; y0 = min(max(y0, ya + (yb - ya) * (za - z) / (za - zb) + .012), float(s.lo(z)) - .05)
                y1 = float(s.lo(z)) - .004 if not s.ap else float(s.up(z)) - .012; yy = y1 - (y1 - s.q(s.T['porta']['y']) - .012) * (1 - np.array([q[0] for q in fasce])); yy = np.maximum(yy, y0 + .002 * np.arange(len(yy))); p = S.punto(FI, np.stack([yy * 0 + z, yy], 1)); p[:, 0] -= D + np.array([q[1] for q in fasce]); R.append(p)
            R = np.array(R)
            for i, q in enumerate(fasce[:-1]): s.Z.rete(R[::-1, i:i + 2], liscia=30, pm=8, col=q[2], pez=pz)
            e = R[:, -1] + [D + .012, .004, 0] if not s.ap else np.stack([s.orlo_a(p[2]) for p in R[:, -1]]); s.Z.rete(np.stack([R[:, -1], e], 1), pm=8, col=s.co['pannello'], pez=pz)
            z = z1 - .30; p = S.punto(FI, [(z + a, float(s.lo(z)) - .085 + b) for a in (-.055, .055) for b in (-.012, 0, .012)]).reshape(2, 3, 3); p[..., 0] -= D + np.array([.024, .046, .024]); s.Z.rete(p[::-1], pm=8, col=(150, 152, 155), pez=pz)
        # dietro la fuga fra le porte e i tagli fra un vetro e l'altro una striscia nera: di sbieco non si vede il cielo dalla fessura, né i puntini chiari del bordo della porta
        for z in (s.bz,) if s.p3 else (s.bz, s.zd):
            y0 = s.q(s.T['porta']['y']) + .01 if z == s.bz else float(s.lo(z)) - .02; yy = np.linspace(y0, float(s.up(z)) + (.01 if not s.ap else -.01), 9 if z == s.bz else 4); p = S.punto(FI, np.stack([yy * 0 + z, yy], 1)) - S.normale(S.punto(FI, np.stack([yy * 0 + z, yy], 1))) * (.016 if s.p3 else .011); s.Z.rete(np.stack([p - [0, 0, .017], p + [0, 0, .017]], 1), liscia=20, col=NERO, buio=.6)
        # montante centrale dietro le porte
        yy = np.linspace(s.q(s.T['porta']['y']), float(s.up(s.bz)) - (.02 if s.ap else 0), 6); p = S.punto(FI, np.stack([yy * 0 + s.bz, yy], 1)) - [D + .012, 0, 0]; G = np.stack([p + [-.05, 0, -.06], p + [0, 0, -.045], p + [0, 0, .045], p + [-.05, 0, .06]], 1); s.Z.rete(G, liscia=20, col=NERO, buio=.7)
    # ---- quello che si vede con cofano e baule aperti: vano motore (piano, coperchio grigio, batteria, traversa e bordo in tinta) e bagagliaio col suo piano di moquette
    def vani(s):
        if s.T.get('cofano_chiuso'): return
        S, P, F, mot = s.S, s.P, s.S.F, s.T.get('motore', 'ant'); su = lambda x, z: float(S.sopra(x, z)); z0, z1 = float(s.ce[0][2]) - .02, float(s.fd[-1][2]); y = lambda x, z, d: min(su(x, z), su(0, z)) - d
        L = sfoltisci(unisci(s.fk, s.fa, s.fd), .012 if not s.T.get('gobbe') else .003)
        if s.T.get('gobbe'): L = np.concatenate([a + (b - a) * np.arange(n)[:, None] / n for a, b in zip(L, L[1:]) for n in [int(np.ceil(np.linalg.norm(b - a) / .05)) if min(abs(a[2] - S.za), abs(b[2] - S.za)) < S.arco + .05 else 1]] + [L[-1:]])   # fitto sopra la ruota: le corde non tagliano il passaruota
        c = np.array([0, 0, (z0 + z1) / 2]); t = L - c; t[:, 1] = 0; t /= np.linalg.norm(t, axis=1)[:, None]; A, B, C = L - [0, .016, 0], L - t * .055 - [0, .034, 0], L - t * .060 - [0, .12, 0]; A[-1][0] = B[-1][0] = C[-1][0] = 0
        q = (S.arco + .012)**2 - (C[:, 2] - S.za)**2; r = (q > 0) & (C[:, 0] > P['W'] - .34); C[r, 1] = np.maximum(C[r, 1], P['wr'] + np.sqrt(q[r])); B[:, 1] = np.maximum(B[:, 1], C[:, 1] + .004); B[:, 1] = np.minimum(B[:, 1], A[:, 1] - .004); C[:, 1] = np.minimum(C[:, 1], B[:, 1] - .004)   # il bordo in tinta non scende dentro il passaruota
        s.Z.rete(np.stack([A, B, C], 1), liscia=30, pm=1, buio=.72); xs = .60 * P['W']; yb = su(0, z1 - .1) - .22
        if mot != 'ant':   # davanti c'è il baule: una vasca di moquette. Il giro parte dal mezzo in fondo, così la parete chiude dietro e il piano è intero
            C = np.concatenate([C[:1] * [0, 1, 1], C]); r = np.abs(C[:, 2] - S.za) < S.arco + .03; C[r, 0] = np.minimum(C[r, 0], P['W'] - .43); C[r, 1] = np.minimum(C[r, 1], np.min([S.sopra(C[r, 0] + d, C[r, 2]) for d in (0, .06, .12)], 0) - .035); E = C * [.94, 0, 1] + [0, yb, 0]; E[:, 2] = np.clip(E[:, 2], z0 + .03, z1 - .16); s.Z.rete(np.stack([C, E], 1), liscia=40, pm=8, col=POR); o = np.array([0, yb, (z0 + z1) / 2]); s.Z.add([[o, a, b] for a, b in zip(E, E[1:])], pm=8, col=MOQ)
        else: s.motore_davanti(z0, z1, xs, yb, y)
        None if s.T.get('coda_sportello') else s.motore_dietro() if mot in ('cen', 'post') else s.bagagliaio() if s.gi is not None and len(s.gi) > 1 else None
    def motore_davanti(s, z0, z1, xs, yb, y):
        x = np.linspace(0, xs, 5); e = s.S.fronte(x, x * 0 + yb) - .03; m = np.minimum(z1 - .02, e)   # musi a freccia o a cuneo: il piano si ferma prima della lamiera, se no la buca. Di norma basta tagliare l'angolo
        if (z1 - .02 + (m[-1] - z1 + .02) * x / xs > e + .02).any(): o = np.ones(5); s.Z.rete(np.stack([np.stack([x, o * yb, o * z0], 1), np.stack([x, o * yb, m], 1)], 1), col=SOTTO, buio=.8)
        else: s.Z.quad((0, yb, z0), (0, yb, z1 - .02), (xs, yb, m[-1]), (xs, yb, z0), col=SOTTO, buio=.8)
        zc = z0 + (z1 - z0) * .44; cuscino(s.Z, [(zc - .19, yb), (zc - .19, y(0, zc - .19, .13)), (zc - .15, y(0, zc - .15, .10)), (zc + .13, y(0, zc + .13, .10)), (zc + .19, y(0, zc + .19, .14)), (zc + .19, yb)], -.05, .27, (84, 86, 90), tondo=.03)
        for x in (.06, .15): cuscino(s.Z, [(zc - .12, y(0, zc - .12, .102)), (zc - .12, y(0, zc - .12, .092)), (zc + .12, y(0, zc + .12, .092)), (zc + .12, y(0, zc + .12, .102))], x, x + .05, (112, 114, 118), hi=False)
        zb = z0 + .24; cuscino(s.I, [(zb - .09, yb), (zb - .09, y(.45, zb - .09, .10)), (zb + .09, y(.45, zb + .09, .10)), (zb + .09, yb)], .36, .58, (46, 47, 50), hi=False)
    def motore_dietro(s):   # sotto il coperchio: il pianale scuro, il blocco, le due testate, la scatola dell'aria. Nel modello vicino solo se si vede (motore_vista)
        S, T = s.S, s.T; hi = s.K['minuti']; Y = np.linspace(.3, T.get('motore_alto', .8), 60); c = s.lin(T['coperchio'], AL) if T.get('coperchio') else np.concatenate([s.tf, s.df]) if s.do else np.stack([Y * 0 + .42, Y, S.retro(Y * 0 + .38, Y) + .03], 1); z1, z0 = float(c[:, 2].max()) - .06, float(c[:, 2].min()) + .05; x = min(.52, float(c[:, 0].max()) - .06); y = (lambda z, d: float(S.sopra(0, z)) - d) if s.do else lambda z, d: float(np.interp(z, c[:, 2], Y)) - d; zc = (z0 + z1) / 2; k = min(.30, (z1 - z0) / 2 - .03); a, b = T.get('motore_col', ((84, 86, 90), (112, 114, 118))); yb = min(y(z0, .30), y(z1, .30)); q = lambda za, zb, d: [(za, yb), (za, y(za, d)), (zb, y(zb, d)), (zb, yb)]
        s.Z.quad((0, yb, z0), (0, yb, z1), (x, yb, z1), (x, yb, z0), col=NERO, buio=.7)
        if hi: L = np.array([(0, y(z1, .02) - .02, z1), (x, y(z1, .06) - .02, z1), (x, y(z0, .06) - .02, z0), (0, y(z0, .02) - .02, z0)]); s.Z.rete(np.stack([L * [1, 0, 1] + [0, yb, 0], L], 1), col=NERO, buio=.7)
        else: s.Z.quad((0, yb, z1), (x, yb, z1), (x, y(z1, .06) - .02, z1), (0, y(z1, .02) - .02, z1), col=NERO, buio=.7)   # dal finestrino non si vede il motore
        cuscino(s.Z, q(zc - k, zc + k, .11), -.02 if hi else 0, .13, a, tondo=.02, hi=hi); cuscino(s.Z, q(zc - k * .85, zc + k * .85, .15), .17, .31, b, tondo=.02, hi=hi)
        if hi: cuscino(s.Z, [(zc - k * .5, y(zc - k * .5, .115)), (zc - k * .5, y(zc - k * .5, .075)), (zc + k * .5, y(zc + k * .5, .075)), (zc + k * .5, y(zc + k * .5, .115))], .02, .20, (40, 41, 44), tondo=.02)
    def bagagliaio(s):   # piano all'altezza della soglia, fianchi fino alla cintura, soglia nera
        S, P, F = s.S, s.P, s.S.F; p = posto(P); carico = s.T.get('battenti') and s.cieca; zs = p['z'] - (.53 if carico else .84 + .34); yp = s.q(s.T['portellone_giu'][-1][2]) - .035; zq = -F + .13 if not s.T.get('scorta') else float(S.retro(.5 * P['W'], yp + .15)) + .05; X = lambda z: (.60 if not carico else .80) * P['W']; Zc = np.linspace(zq, zs, 4); G = []
        for z in Zc: x = X(z); yf = min(yp + .30, float(S.sopra(0, z)) - .10) if s.do else yp + .30 if not carico else P['hb'] - .06; w = float(S.punto(FI, [(z, yf)])[0][0]) - .075; G.append([(0, yp, z), (x * .5, yp, z), (x, yp, z), (min(w, x + .05), yp + .05, z), (w, yf, z)])
        G = np.array(G); G[0, :, 2] = np.maximum(G[0, :, 2], S.retro(G[0, :, 0], G[0, :, 1]) + .03)   # una coda scavata o molto girata resta davanti alla vasca
        s.Z.rete(G[:, :3], pm=8, col=MOQ); s.Z.rete(G[:, 2:], pm=8, col=POR, liscia=50)
        if carico:   # furgoni coi battenti: sopra, la lamiera verniciata fino al tetto
            Y = np.linspace(P['hb'] - .06, float(S.sopra(.5 * P['W'], (zq + zs) / 2)) - .13, 4); La = lambda y, z: float(S.largo(y, z)) - .075; in_fondo = [max(zq, float(S.retro(La(y, zq), y)) + .05) for y in Y]
            s.Z.rete(np.array([[(La(y, z), y, z) for y, z in zip(Y, [zs + (e - zs) * u for e in in_fondo])] for u in (0, .33, .67, 1)]), pm=1, buio=.6, liscia=50)   # la larghezza del fianco, non il punto: in coda il raggio troverebbe già l'angolo di dietro
        gi = sfoltisci(s.gi, .012); a, b = gi - [0, .010, 0] + [0, 0, .008], gi * [.93, 1, 1] + [0, -.012, .075]; b[:, 1] = np.maximum(b[:, 1], yp + .004) if len(b) else b[:, 1]; s.Z.rete(np.stack([a, b], 1), col=PLAST, buio=.8)
    # ---- archi: labbro in tinta, vano scuro; fondo
    def arco_(s, arc, zc, xi):   # il labbro e il vano di una ruota, dal labbro alla parete xi
        S, P = s.S, s.P; y1 = s.yb + .02; tetto = lambda N: np.stack([N[:, 0], np.minimum(N[:, 1], np.min([S.sopra(N[:, 0] + d, N[:, 2]) for d in (0, .08, .16)], 0) - .022), N[:, 2]], 1)   # sotto un parafango basso il cielo del passaruota resta sotto la lamiera
        if S.vano(zc)[1] < .1: return
        if s.K.get('lontana'):
            N = tetto(arc * [0, 1, 1] + [round(P['W'] - .265, 4) if xi > .01 else 0, 0, 0]); s.K.get('vano') and s.Z.rete(np.stack([N, arc]), pm=0, col=NERO, buio=.5); xi > .01 and s.Z.add([[N[0], b, a] for a, b in zip(N[1:], N[2:])], pm=0, col=NERO, buio=.5); return
        if s.K['pareti']: arc = arc - S.normale(arc) * (s.T['labbro'][1] - (s.cl['sporge'] if s.cl else 0))   # il bordo girato in dentro; sotto un arco di plastica sta in fuori con lui
        c = np.array([0, P['wr'], zc]); r = arc - c; r[:, 0] = 0; r /= np.linalg.norm(r, axis=1)[:, None]; L = arc - [.016, 0, 0]; M = L + r * .014; M[:, 0] = L[:, 0] - .003; vera = lambda N: np.where(N[:, 1] > P['wr'] + .1, np.nan_to_num(S.punto(AL, N[:, [0, 2]], vuoto=True)[:, 1], nan=9.), 9.); h = vera(M) - (.012 if s.K['minuti'] else .020); q = (M[:, 1] > h) & (r[:, 1] > .5); M[q, 1] = np.maximum(h[q], L[q, 1])   # dove la lamiera sopra l'arco è sottile
        y = arc[:, 1] > s.q((s.T.get('sottoporta') or (0,))[0]) - .004; i, j = np.nonzero(y)[0][[0, -1]]   # il risvolto è verniciato solo sopra la soglia scura
        for a, b, w in ((0, i, 0), (i, j, 1), (j, len(arc) - 1, 0)):
            if b > a: s.Z.rete(np.stack([L[a:b + 1], arc[a:b + 1]]), buio=.62, **(dict(pm=0, col=s.T['labbro_col']) if s.T.get('labbro_col') else dict(pm=1) if w and (not s.cl or s.cl['col'] is None) else dict(pm=0, col=s.cl['col'] or PLAST if s.cl else PLAST)))
        k = np.arange(0, len(arc), 3); k = k if k[-1] == len(arc) - 1 else np.append(k, len(arc) - 1); Mt = M; M = Mt[k]; N = M.copy(); N[:, 0] = xi; N = tetto(N); X = [N + (M - N) * u for u in (.4, .7)]; B = [tetto(q) for q in X]; V = max(np.abs(a - b).max() for a, b in zip(X, B)) > .004 or q.any()
        if V and s.K['minuti']: M = Mt[np.unique(np.append(np.arange(0, len(Mt), 2), len(Mt) - 1))]; N = M.copy(); N[:, 0] = xi; N = tetto(N); B = [tetto(N + (M - N) * u) - [0, .006, 0] for u in (.25, .5, .72, .88)]; [b.__setitem__((slice(None), 1), np.minimum(b[:, 1], vera(b) - .018)) for b in B]
        s.Z.rete(np.stack([N, *(B if V else ()), M]), pm=0, col=VANO, buio=.8)   # dove fra cofano e parafango c'è una valle il cielo la segue, a passi fitti da vicino
        q = np.array([xi, y1, zc]); xi > .01 and s.Z.add([[q, b, a] for a, b in zip(N, N[1:])], pm=0, col=VANO, buio=.6)
    def archi_(s):
        S, P = s.S, s.P; XI = [round(P['W'] - v, 4) for v in due(s.T.get('passaruota', .405))]; sola = XI[0] < .01; y1 = s.yb + .02
        for arc, zc, xi in ((np.concatenate([s.a1, s.a2[1:]]), S.za, XI[0]), (np.concatenate([s.a3, s.a4[1:]]), S.zp, XI[1])): s.arco_(arc, zc, xi)
        xi = XI[-1]
        if s.K.get('paratia') is not None:   # da lontano, di tre quarti, si vedeva il cielo da un passaruota all'altro
            z, y, x = s.K['paratia'], P['hb'] - .12, round(P['W'] - .10, 4); q = [(0, y1, z), (0, y, z), (x, y, z), (x, y1, z)]; s.Z.quad(*q, pm=0, col=NERO, buio=.5); s.Z.quad(*q[::-1], pm=0, col=NERO, buio=.5)
        if s.K.get('lontana'): a, b, e = S.za - S.arco if sola else S.F - .15, S.zp if S.pick and 'letto' not in S.pick else -S.F + .15, 0 if sola or S.pick else .35; return s.Z.quad((0, y1, a), (0, y1, b), (round(P['W'] - .125, 4), y1, b + e), (round(P['W'] - .125, 4), y1, a - e), pm=0, col=NERO, buio=.5)
        rz = lambda L, f, pz=0: s.Z.rete(np.stack([[f(p) for p in L], L]), pm=0, col=SOTTO, buio=.8, pez=pz); za, zp, ra = S.za, S.zp, S.arco; rp = S.vano(zp)[1]
        for L, z, pz in ((sfoltisci(s.gm, .03), za + ra - .01, 6), (sfoltisci(s.gc[::-1], .03), zp - rp + .01, 7 if not S.pick else 0)):   # davanti e dietro i primi venti centimetri sono del paraurti: se ne va, il fondo non resta fuori come una mensola
            q = np.stack([L[:, 0] * .93, L[:, 1] * 0 + y1, L[:, 2] + np.clip(z - L[:, 2], -.20, .20) * np.minimum(1, np.abs(z - L[:, 2]) / .20)], 1); rz(L, lambda p: q[int(np.abs(L - p).sum(1).argmin())], pz); rz(q, lambda p: (min(p[0], xi), y1, z))
        rz(sfoltisci(s.so, .03), lambda p: (min(xi, p[0] - .01) if sola else xi, y1, p[2])); za = za - ra if sola else za + ra; s.Z.quad((0, y1, za), (0, y1, zp - rp), (xi, y1, zp - rp), (min(xi, s.so[0][0] - .01) if sola else xi, y1, za), pm=0, col=SOTTO, buio=.8)
    def asse(s, a, b, S=None, file=()):   # la mezzeria vista dall'alto; file: le z che tengono un punto comunque
        z = np.unique(np.concatenate([np.linspace(a, b, s.T.get('mezzo_punti', 12)), [f for f in file if min(a, b) + .02 < f < max(a, b) - .02]])); z = z if a < b else z[::-1]; p = (S or s.S).punto(AL, np.stack([0 * z, z], 1)) * [0, 1, 1]; return s.sf(p, *[p[np.abs(z - f).argmin()] for f in file if min(a, b) + .02 < f < max(a, b) - .02])
    def sopra_(s):
        S, K, P, T = s.S, s.K, s.P, s.T; n = K['passo']; X = np.arange(0, P['W'] - .015, .13 * n); nf, df = T['cofano_filo'].get('trama', (9, .97)); nf = nf if K['minuti'] else nf // 2 + 1
        co = unisci(s.ce, s.fk, s.fa, s.fd, s.asse(s.fd[-1][2], s.ce[0][2], file=S.F - np.linspace(.17, df, nf) if T.get('mezzeria') and K['fuga'] else ())); f = Falda(S, AL, co, (1, .8), pez=0 if T.get('cofano_chiuso') else 1, centro=True)
        if K['fuga']:   # file di traverso e colonne che stringono verso il muso come la nervatura; il suo spigolo è vivo
            v = (nervature(T) or [dict(davanti=.36, dietro=.56)])[0]; hi = K['minuti']; d = np.linspace(.17, df, nf); x = v['davanti'] + (v['dietro'] - v['davanti']) * (d - .1) / .9
            for q in nervature(T) or ([v] if 'nervatura' in T else []): f.linea(S.punto(AL, np.stack([q['davanti'] + (q['dietro'] - q['davanti']) * (d - .1) / .9, S.F - d], 1)), viva=True)
            X_ = np.stack([*(x * u for u in ((0, .25, .5, .75, .9) if hi else (0, .4, .8))), x + .035, *((x + .085, x + .16) if hi else (x + .12,))], 1); f.trama(S.punto(AL, np.stack([X_, np.broadcast_to(S.F - d[:, None], X_.shape)], 2).reshape(-1, 2), vuoto=True).reshape(X_.shape + (3,)), .016 * n)
        if T['cofano_filo'].get('sopra') and K['fuga'] and not s.ap: s.fuga(f, s.fk if T['cofano_filo']['sopra'] == 1 else unisci(s.fk, s.fa, s.fd), -1)   # sopra=1: dove il filo corre sulla cresta del parafango la fuga sta dalla parte del cofano, che da lì si vede
        for a in T.get('cofano_ap', ()):
            if a.get('solo') and not K.get(a['solo']) or K.get('lontana') and not a.get('lontana', 1): continue
            for q in s.giri(a, AL): f.regione(s.giro(q, AL), pm=a.get('pm', 0), col=a.get('col', NERO), giu=a.get('giu', 0), muro=dict(col=NERO))
        f.fai(s.Z)
        # parabrezza: fascia nera attorno, vetro, griglia sotto i tergicristalli
        S = s.SV; vb = T.get('vetro_basso', .045); zz = S.F - P['dA'] - vb - np.arange(0, .16, .005); nn = S.normale(S.punto(AL, np.stack([0 * zz, zz], 1))); i = int(np.argmax(nn @ nn[-1] > .995)) if K['fuga'] and nn[0] @ nn[-1] < .98 else 0   # il bordo basso del vetro può stare ancora sul cofano, con la sua luce: sulla mezzeria serve un punto dove il vetro comincia davvero, se no quella luce sale a lama fino a metà parabrezza
        pa = unisci(s.cv[::-1], s.asse(s.cv[0][2], s.vs[0][2], S, (zz[i],) if i else ()), s.vs, s.pi[::-1]); f = Falda(S, AL, pa, (1, .8), pm=0, col=LUCIDO, centro=True); s.semina(f, AL, X, np.arange(round(S.F - P['dB'] - .11, 4), S.F - P['dA'] + .19, .15 * n), .05 * n)
        x1 = np.linspace(0, 1, 16); zb = P['dA'] + vb; k = lambda x: T['vetro_curva'] * (x / P['W'])**2; xa = np.interp(S.F - zb - .10, s.pi[::-1, 2], s.pi[::-1, 0]) - .026; b = S.punto(AL, np.stack([xa * x1, S.F - zb - k(xa * x1)], 1)); t = s.vs[-1]; xt = t[0] - .022; c = S.punto(AL, np.stack([xt * x1, s.zv + .024 - k(xt * x1)], 1)); m = s.pi; m = m[(m[:, 2] < b[-1][2] - .02) & (m[:, 2] > c[-1][2] + .02)] - [.024, 0, 0]; m = S.punto(AL, m[:, [0, 2]]) if len(m) else m
        if K['minuti']: f.regione(np.concatenate([s.cv[:-1], S.punto(AL, np.stack([xa * x1, S.F - zb + min(.018, (vb + .03) * .25) - k(xa * x1)], 1))[::-1]]), col=NERO)
        if K.get('lontana'):
            f = Falda(S, AL, pa, (1, .8), pm=10, col=VETRO, centro=True); K.get('vetro') and f.punti(S.punto(AL, [(x, S.F - d) for x, d in K['vetro']])); a = len(s.Z.p); f.fai(s.Z); cu = lambda x: T['vetro_curva'] * (x / P['W'])**2
            for q, m in zip(s.Z.p[a:], s.Z.n[a:]) if T.get('vetro_lontano', 1) else ():   # ai bordi la luce del vetro, presa 15 cm più dentro, e non quella del cofano o del tetto: con due triangoli grandi restava uno spicchio chiaro
                g = q.reshape(-1, 3); x = np.abs(g[:, 0]); zb = S.F - P['dA'] - vb - cu(x) - .15; zt = s.zv - cu(x) + .12; zb = np.where(g[:, 2] > zb, zb, zt); j = np.where((g[:, 2] > zb) == (zb != zt))[0]
                if len(j): w = S.normale(S.punto(AL, np.stack([np.minimum(x[j], .85 * x.max()), zb[j]], 1))); w[:, 0] *= np.where(g[j, 0] < 0, -1, 1); w[x[j] < 1e-6, 0] = 0; m.reshape(-1, 3)[j] = w / np.linalg.norm(w, axis=1)[:, None]
        else:
            s.vb = b; f.regione(unisci(s.sf(b), m, s.sf(c)[::-1]), pm=10, col=VETRO)
            if K['minuti']: g = S.punto(AL, np.stack([(xt - .012) * x1, s.zv + .024 + .115 - k(xt * x1)], 1)); f.linea(s.sf(g))
            f.fai(s.Z)
            if K['minuti']:   # fascia scura in cima al vetro: più buio verso il tetto (js/models.js)
                for a in range(len(s.Z.p)):
                    w = s.Z.pm[a] == 10
                    if w.any(): d = distanza(s.Z.p[a][w].reshape(-1, 3), c[:-1], c[1:]).reshape(-1, 3); s.Z.b[a][w] = 1 - .85 * np.clip(1 - d / .11, 0, 1)
        if s.ap: return
        te = unisci(s.vs[::-1], s.asse(s.vs[0][2], s.tf[0][2]), s.tf, s.mo2[::-1]); f = Falda(S, AL, te, (1, .6), pm=T.get('tetto_pm', 15), centro=True);   # 15: la vernice del tetto, che le versioni bicolori hanno nera
        s.semina(f, AL, X, np.arange(round(T['tetto_fine'] - .115, 4), S.F - P['dB'] + .19, .2 * n), .06 * n)
        s.aperture(f, T.get('tetto_ap', ()), AL)   # tetto di vetro (pm=16), nastri, prese
        c = T.get('canalina', 1)
        if isinstance(c, dict) and K['fuga']: f.fuga(s.mo2, c.get('larga', .02), 1, smusso=(0, BIANCO), col=c.get('col', FUGA), giu=-c.get('sporge', .004), orlo=True)   # gocciolatoio: una striscia nera riportata, con la sponda verso il fianco
        elif c and K['minuti']: f.fuga(s.mo2, .013, 1, prof=.007, smusso=(15, BIANCO), col=FUGA)   # canalina
        f.fai(s.Z)
    # ---- dorso: quello che sta fra il tetto e lo spigolo della coda, visto dall'alto. Lunotto, coperchio (del motore, del baule, o il portellone di una coda spiovente), lamelle
    def dorso_(s):
        S, K, T = s.S, s.K, s.T; n = K['passo']; z0, z1 = float(s.df[0][2]), float(s.tf[0][2]); f = Falda(S, AL, unisci(s.tf[::-1], s.asse(z1, z0), s.df, s.mo3[::-1]), (1, .7), centro=True); L = T.get('dorso_ap', ())
        s.semina(f, AL, np.arange(0, s.P['W'] - .015, .13 * n), np.arange(round(z0 + .06, 4), z1, .15 * n), .05 * n)
        if K['fuga']: f.linea(s.d1)
        if T.get('coperchio'):
            c = sfoltisci(s.lin(T['coperchio'], AL), K['tol'] * (T.get('coperchio_fine', 1) if K['fuga'] else 1)); c[-1] = s.cp if s.cp is not None else c[-1]; j = [] if s.cp is None else s.df[:int(np.linalg.norm(s.df - s.cp, axis=1).argmin()) + 1][::-1]; f.pezzo(unisci(c, j) if len(j) else c, 8)
        s.aperture(f, [a for a in L if a.get('prima')], AL)
        if T.get('lunotto') and T['lunotto'][0][0] == 't': s.lunotto(f, AL)
        s.aperture(f, [a for a in L if not a.get('prima')], AL)
        if T.get('coperchio'): s.fuga(f, c, 1)
        f.fai(s.Z)
    # ---- senza tetto: la pelle attorno ai sedili col buco dell'abitacolo, le pareti della vasca fino al pavimento, il telaio del parabrezza
    def orlo_a(s, z): h = s.hd[s.hd[:, 0] > s.hd[:, 0].max() * .7]; h = h[np.argsort(h[:, 2])]; return np.array([np.interp(z, h[:, 2], h[:, i]) for i in range(3)])
    def vasca(s):
        S, K, T, P, H = s.S, s.K, s.T, s.P, s.H; n = K['passo']; hi = K['minuti']; pv = K['pareti']; ys = s.q(T['porta']['y']); f = Falda(S, AL, unisci(s.ce[::-1], s.asse(s.ce[0][2], s.tf[0][2]), s.tf, s.mo2[::-1]), (1, .8), centro=True); (a1, a0), (h1, h0) = s.pd, s.hk; fu = np.array([.12, 0, 0]); f.pezzo(np.array([h1 - fu / 2, h1, a1, a1 + fu, a0 + fu, a0, h0, h0 - fu / 2]), 2)
        if K['fuga']: s.semina(f, AL, np.arange(0, P['W'] - .015, .13 * n), np.arange(round(s.tf[0][2] + .06, 4), float(s.ce[0][2]) - .05, .16 * n), .05 * n)
        k = int(np.linalg.norm(H - h1, axis=1).argmin()); f.regione(np.concatenate([s.ce, H[:k + 1][::-1]]), col=NERO)   # la plancia, dal cofano al bordo della vasca
        s.aperture(f, s.ap.get('ap', ()), AL); lon = K.get('lontana'); f.regione(H, via=True) if not lon else f.regione(H, pm=8, col=s.co.get('sedile', INS), giu=0 if K.get('piatta') else .12, muro=dict(col=NERO))   # da lontano la vasca è una macchia del colore dei sedili
        if K['fuga']:
            for a, h, l in ((a1, h1, 1), (a0, h0, -1)): s.fuga(f, S.punto(AL, np.stack([np.linspace(a[0], h[0], 4), np.linspace(a[2], h[2], 4)], 1)), l * (1 if a[0] > h[0] else -1))
        f.fai(s.Z)
        if lon: return s.telaio()
        p = posto(P); yf = max(P['y0'] + .1, p['h'] - .3) + .002; c = np.array([0, 0, H[:, 2].mean()]); d = H - c; t = np.gradient(H, axis=0); m = np.stack([-t[:, 2], 0 * t[:, 0], t[:, 0]], 1); m *= np.sign((m * -d).sum(1))[:, None]; m /= np.linalg.norm(m, axis=1)[:, None]; m[np.abs(H[:, 0]) < 1e-6, 0] = 0
        A, B = H + m * .012 - [0, .012, 0], H + m * .020 - [0, .060, 0]; C = H + m * .035; C[:, 1] = yf; por = (H[:, 2] <= h1[2] + 1e-6) & (H[:, 2] >= h0[2] - 1e-6) & (H[:, 0] > .3 * H[:, 0].max())
        for i in range(len(H) - 1):
            dt = por[i] and por[i + 1]; g = [q[i:i + 2] for q in (H, A, B, C)]; z = 2 if dt else 0
            if dt and pv: D = g[2].copy(); D[:, 1] = ys + .02; s.Z.rete(np.stack([g[3], D])[:, ::-1], pm=8, col=s.co['pannello']); continue   # coi pannelli veri delle porte resta solo la soglia
            s.Z.rete(np.stack([g[1], g[0]])[:, ::-1], col=PLAST, pez=z); s.Z.rete(np.stack([g[2], g[1]])[:, ::-1], col=PLAST, pez=z); s.Z.rete(np.stack([g[3], g[2]])[:, ::-1], pm=8, col=s.co['pannello'] if H[i][2] < h1[2] - .02 else NERO, pez=z)
        for q in s.ap.get('archi', ()): s.archetto(**q)
        s.telaio()
    def archetto(s, x, z, larga, alta, r=.02, tondo=.09, inclina=.10, lunga=1.6, col=PLAST, dentro=None):   # tratto aperta, voce archi: un tubo a U rovescia piantato nella pelle dietro ogni sedile. x il mezzo, alta: quota da terra della cima, tondo: raggio degli angoli, inclina: quanto pende indietro, lunga: sezione più lunga che larga, dentro: il colore del pannello che lo chiude
        hi = s.K['minuti']; y0 = float(s.S.punto(AL, [(x, z)])[0][1]) - .05; y1 = s.q(alta) - r; h = larga / 2; a = np.radians(np.linspace(180, 90, 6 if hi else 3)); g = np.concatenate([[(-h, y0)], np.stack([-h + tondo + tondo * np.cos(a), y1 - tondo + tondo * np.sin(a)], 1)]); g = np.concatenate([g, (g * [-1, 1])[::-1]]); P = np.stack([x + g[:, 0], g[:, 1], z - (g[:, 1] - y0) * inclina], 1)
        t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; b = np.array([0, inclina, 1.]) / math.hypot(1, inclina); n = np.cross(t, b); m = 8 if hi else 4; u = np.arange(m) / m * 2 * math.pi + (0 if hi else math.pi / 4)
        G = np.stack([P + n * r * math.cos(v) + b * r * lunga * math.sin(v) for v in u], 1); o = np.cross(G[1, 1] - G[1, 0], G[2, 0] - G[1, 0]) @ (G[1, 0] - P[1]); s.Z.rete(G if o > 0 else G[:, ::-1], chiusa=True, liscia=60, pm=0, col=col)
        if dentro: c = P.mean(0); T = np.array([[c, P[i], P[(i + 1) % len(P)]] for i in range(len(P))]); s.Z.add(T, pm=0, col=dentro); s.Z.add(T[:, ::-1], pm=0, col=dentro)
    def telaio(s):   # del parabrezza: un tubo schiacciato lungo i montanti e in cima
        K = s.K; hi = K['minuti']
        te = {**dict(largo=.050, alto=.030, col=None), **s.ap.get('telaio', {})}; L = unisci(s.pi, s.vs[::-1]) if not K.get('lontana') else np.array([s.pi[0], s.pi[-1], s.vs[0]]); L = np.concatenate([[L[0] + (L[0] - L[1]) / np.linalg.norm(L[0] - L[1]) * te.get('piede', .05)], L]); N = s.SV.normale(L); t = np.gradient(L, axis=0); b = np.cross(N, t); b /= np.linalg.norm(b, axis=1)[:, None]; b *= np.sign((b * (L - s.vs[0] * .5 - s.cv[0] * .5)).sum(1))[:, None]; w, h = te['largo'], te['alto']; sez = [(-.40, .15), (.05, .30), (.50, .15), (.66, -.45), (.40, -1), (-.30, -1)] if hi else [(-.4, .2), (.55, .2), (.55, -1), (-.3, -1)] if K['fuga'] else [(-.4, .2), (.6, .2), (.1, -1)]
        G = np.stack([L + b * w * u + N * h * v for u, v in sez], 1); G[-1, :, 0] = 0; o = G[1].mean(0); q = np.cross(G[1, 1] - G[1, 0], G[2, 0] - G[1, 0]); G = G[:, ::-1] if q @ (G[1, 0] - o) < 0 else G; s.Z.rete(G, chiusa=True, liscia=50, **(dict(pm=1) if te['col'] is None else dict(pm=0, col=te['col'])))
    def lunotto(s, f, vista):   # una fascia nera e dentro il vetro
        con = s.giro(s.T['lunotto'], vista)
        if not s.K['fuga']: f.regione(con, pm=13, col=VETRO); return
        f.regione(con, col=LUCIDO); f.regione(s.dentro_(con, s.T.get('lunotto_bordo', .026), vista), pm=13, col=VETRO)
    def giri(s, a, vista):   # i contorni di una voce dei tratti (più d'uno con le copie), sulla pelle. Si danno con: q, punti di controllo coi raggi; curva, punti per cui passa una curva morbida (se comincia e finisce in x = 0 è mezza figura);
        # ovale=(x, y, mezza larghezza, mezza altezza[, quadro]), 2 tondo, 4 quasi un rettangolo; aste=[(x, larga, sotto, sopra), ...]: barrette in piedi, una diversa dall'altra (x = 0: quella in mezzo; ('f', z, larga, sotto, sopra): oltre lo spigolo);
        # in più copie=[(dx, dy), ...]: lo stesso disegno ripetuto, spostato
        if 'aste' in a:
            t = 'd' if vista.fronte or vista.t == 'davanti' else 'r' if vista.t in ('giro', 'dietro') else 'f'; out = []
            for q in a['aste']: v, x, l, y0, y1 = (t, *q) if len(q) == 4 else q; x0, x1 = (0. if v != 'f' and abs(x) < 1e-6 else x - l / 2), x + l / 2; c = Contorno([(v, x0, y0), (v, x1, y0), (v, x1, y1), (v, x0, y1)]); c.fine = .2; out.append(c)
            return out
        t = {'fianco': 'f', 'davanti': 'd', 'dietro': 'r', 'alto': 't'}.get(vista.t) or ('d' if vista.fronte else 'r'); out = []
        for dx, dy in a.get('copie', ((0, 0),)):
            if 'ovale' in a:
                x, y, rx, ry, k = (*a['ovale'], 2.)[:5]; mezza = abs(x + dx) < 1e-9 and t in 'dr'; w = np.linspace(math.pi / 2, -math.pi / 2, 17) if mezza else np.arange(32) / 32 * 2 * math.pi; e = lambda v: np.sign(v) * np.abs(v)**(2 / k); q = [(t, max(0., x + dx + rx * float(e(np.cos(u)))) if mezza else x + dx + rx * float(e(np.cos(u))), y + dy + ry * float(e(np.sin(u)))) for u in w]
            else: q = [(p[0], p[1] + dx, p[2] + dy, *p[3:]) for p in a.get('q') or a['curva']]
            if 'curva' in a: q = s.morbida(np.array([vista.a2([s.p(p)])[0] for p in q]), vista, abs(q[0][1]) < 1e-9 and abs(q[-1][1]) < 1e-9 and t in 'dr')
            q = Contorno(q); q.fine = a['fine_lontano'] if 'fine_lontano' in a and s.K.get('lontana') else a['fine'] if 'fine' in a and not s.K.get('lontana') else .4 if 'ovale' in a or 'curva' in a else 1.; out.append(q)   # il tondo si vede: più punti
        return out
    def morbida(s, q, vista, mezza):   # curva morbida per i punti dati (Catmull-Rom); mezza: agli estremi arriva dritta sulla mezzeria
        u = math.pi if vista.dietro else 0.; g = np.concatenate([[[2 * u - q[1][0], q[1][1]]], q, [[2 * u - q[-2][0], q[-2][1]]]]) if mezza else np.concatenate([q[-1:], q, q[:2]]); out = []
        for i in range(1, len(g) - 2):
            for t in np.linspace(0, 1, 8, endpoint=False): out.append(tuple(.5 * (2 * g[i] + (g[i + 1] - g[i - 1]) * t + (2 * g[i - 1] - 5 * g[i] + 4 * g[i + 1] - g[i + 2]) * t**2 + (3 * g[i] - g[i - 1] - 3 * g[i + 1] + g[i + 2]) * t**3)))
        return out + [tuple(g[-2])] if mezza else out
    def aperture(s, f, L, vista):   # solo: a quale voce del livello (minuti, fuga, lontana) è legata; lontana: si tiene anche lì; vicina: nel modello vicino stecche, pali e minuti si posano invece di tagliare. stecche: listelli (y, altezza); pali: listelli in piedi (x, larghezza)
        for a in L:
            posa = bool(a.get('vicina')) and not s.K['minuti'] and not s.K.get('lontana'); via = a.get('solo') and not s.K.get(a['solo'])
            if via and not posa or s.K.get('lontana') and not a.get('lontana'): continue
            for giro in s.giri(a, vista):
                if via: s.posato(f, s.giro(giro, vista), vista, pm=a.get('pm', 0), col=a.get('col', NERO)); continue
                q = s.giro(giro, vista); pv = s.K['pareti'] or a.get('giu', 0) > .015 and not s.K.get('piatta'); g = a.get('giu', 0) * (1 if s.K['pareti'] else .7) if pv else 0; ra = a.get('rampa'); fo = (lambda P, g=g, ra=ra: g * passa(P[:, 'xyz'.index(ra[0])], ra[1], ra[2])) if ra else g; col = a.get('col', NERO) if 'rombi' not in a or s.K['fuga'] else BOCCA; oy, om = (q[:, 1].min(), q[:, 1].max()), a.get('ombra', 0)
                f.regione(q, pm=a.get('pm', 0), col=col, giu=fo, dir=a.get('verso'), buio=(lambda p, oy=oy, om=om: 1 - om * np.clip((p[..., 1] - oy[0]) / (oy[1] - oy[0]), 0, 1)) if om else 1., muro=dict(col=a.get('muro', col), pm=a.get('mpm', 0), buio=.6)); io = len(f.reg) - 1; listello = dict(pm=a.get('spm', 0), col=a.get('scol', PLAST), giu=g * a.get('sgiu', .4), muro=dict(col=NERO, buio=.7))
                if s.K['stecche']:
                    passo = 1 if posa else s.K['stecche']; uv = vista.a2(q); l, u = uv.min(0), uv.max(0); alt = 1 + .35 * (passo - 1); mette = (lambda P: s.posato(f, P, vista, g * a.get('sgiu', .4), pm=listello['pm'], col=listello['col'], strisce=True)) if posa else lambda P: f.regione(P, **listello)
                    for y, h in a.get('stecche', ())[::passo]:   # listelli dentro la griglia; sulla vicina uno sì e uno no, e più alti (con vicina=1 tutti, posati). Dall'alto y è una z; freccia: quanto il listello va indietro (o in su) verso il fianco
                        y = y if vista is AL else s.q(y); fr = a.get('freccia', 0); xx = np.linspace(l[0] if vista is FI else max(l[0], 0), u[0], 120); m = dentro(np.stack([xx + 1e-4, y + fr * xx / u[0]], 1), uv)
                        if not m.any(): continue
                        xa, xb = xx[m].min(), xx[m].max(); xa = 0 if abs(xa) < 1e-3 else xa + .004; xb = min(xb, a.get('fino', 9)); h *= alt; e = np.linspace(xa, xb - .004, 6 if s.K['minuti'] else 3); mette(s.S.punto(vista, np.concatenate([np.stack([e, y + fr * e / u[0] - h / 2], 1), np.stack([e, y + fr * e / u[0] + h / 2], 1)[::-1]])))
                    for x, h in a.get('pali', ())[::passo]:
                        x0, x1 = (x - h * alt / 2, x + h * alt / 2) if vista is AL else [float(vista.a2([s.S.punto(FI if vista is FI else DA if vista.fronte else RE, [(x + k * h * alt / 2, (l[1] + u[1]) / 2)])[0]])[0][0]) for k in (-1, 1)]; yy = np.linspace(l[1], u[1], 80); m = dentro(np.stack([yy * 0 + (x0 + x1) / 2, yy + 1e-4], 1), uv)
                        if m.any(): e = np.linspace(yy[m].min() + .003, yy[m].max() - .003, 4 if s.K['minuti'] else 2); mette(s.S.punto(vista, np.concatenate([np.stack([e * 0 + x0, e], 1), np.stack([e * 0 + x1, e], 1)[::-1]])))
                if 'rombi' in a and s.K['fuga']: f.dopo.append(lambda q=q, g=g, a=a, i=io: s.rombi(f, i, q, vista, g, *[v * (1 if s.K['minuti'] else 1.7) for v in a['rombi']], pez=6 if vista.c > 0 else 7))
                if 'fendi' in a and s.K['fuga']: x, y, r = a['fendi']; s.conca(f, DA, x, s.q(y), r, g, pez=6)
    def rombi(s, f, zona, con, vista, g, w, h, filo, col=NERO, pez=0):   # rete a rombi sul fondo di una griglia: la voce `col` è il filo, qui si posano i buchi scuri, larghi w e alti h, tagliati sul contorno, appena sopra i triangoli del fondo. Due triangoli l'uno, niente tagli nella lamiera
        uv = vista.a2(s.dentro_(con, .004, vista)); l, u = uv.min(0), uv.max(0); i, j = uv[:, 0].argmin(), uv[:, 0].argmax(); p = s.S.punto(vista, uv[[i, j]]); w = w * (u[0] - l[0]) / max(np.linalg.norm((p[1] - p[0])[[0, 2]]), .01); k = 1 - filo * math.hypot(1 / w, 1 / h); R = np.array([(w / 2 * k, 0), (0, h / 2 * k), (-w / 2 * k, 0), (0, -h / 2 * k)])
        y0 = (l[1] + u[1]) / 2; n = int((u[1] - l[1]) / h) + 2
        for r in range(-n, n + 1):
            for c in range(0, int((u[0] - max(l[0], 0)) / w) + 3):
                q = [np.array(v) for v in uv]; C = R + [max(l[0], 0) + (c + r % 2 / 2) * w, y0 + r * h / 2]
                for a, b in zip(C, np.roll(C, -1, 0)):   # il contorno tagliato dai quattro lati del rombo
                    d = b - a; e = [d[0] * (v[1] - a[1]) - d[1] * (v[0] - a[0]) for v in q]; o = []
                    for v, x, v2, x2 in zip(q, e, q[1:] + q[:1], e[1:] + e[:1]):
                        if x >= 0: o.append(v)
                        if x * x2 < 0: o.append(v + (v2 - v) * x / (x - x2))
                    q = o
                    if len(q) < 3: break
                if len(q) < 3: continue
                q = np.array(q); q = q[np.linalg.norm(q - np.roll(q, 1, 0), axis=1) > w * .03]
                if len(q) < 3: continue
                P = s.S.punto(vista, q); N = s.S.normale(P); P = P - N * (g - .005); m = (P + np.roll(P, -1, 0)) / 2; su = f.sopra_fondo(zona, np.concatenate([P, m, P.mean(0)[None], (P + P.mean(0)) / 2]), np.concatenate([N, N, N[:1], N])); P = P + N * su; T = np.array([[P[0], P[m], P[m + 1]] for m in range(1, len(P) - 1)]); K = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); T = T[np.linalg.norm(K, axis=1) > 4e-5]
                if len(T): s.Z.add(T if K.sum(0) @ N[0] > 0 else T[:, ::-1], np.broadcast_to(N[0], (len(T), 3, 3)), col=col, pez=pez)
    def posato(s, f, P, vista, giu=None, strisce=False, **k):   # una figura piatta e convessa (o una striscia: metà punti da una parte, metà in ritorno dall'altra) posata dentro un'apertura senza tagliare la lamiera: giu metri sotto la pelle, o 4 mm sopra il fondo che trova sotto di sé
        u = vista.a2(P); c = u.mean(0)[None]; sotto = [r for r in f.reg[1:] if not r['via'] and dentro(c, vista.a2(r['q']))[0]]
        if giu is None: giu = (sotto[-1]['giu'](P) if callable(sotto[-1]['giu']) else sotto[-1]['giu']) - .004 if sotto else -.002
        pez = next((z for q, z in f.pez[:0:-1] if dentro(c, vista.a2(q))[0]), f.pez[0][1]) if not f.unico else f.pez[0][1]; N = s.S.normale(P); Q = P - N * np.reshape(giu, (-1, 1)); n = len(Q); m = n // 2
        T = [t for i in range(m - 1) for t in ((i, i + 1, n - 2 - i), (i, n - 2 - i, n - 1 - i))] if strisce else [(0, i, i + 1) for i in range(1, n - 1)]; T = np.array(T); p, w = Q[T], N[T]; g = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); r = (g * w.mean(1)).sum(1) < 0; p[r] = p[r][:, ::-1]; w[r] = w[r][:, ::-1]; s.Z.add(p, w, pez=pez, **k)
    # ---- parabola: ghiera chiara, conca che specchia, lampada. g0: la quota del fondo attorno; davanti l'asse guarda un po' più avanti della lamiera
    def conca(s, f, vista, x, y, r, g0, su=.012, fondo=.030, pm=2, col=(METALLO, PARABOLA, LAMPADA), alta=1., pez=0):
        S = s.S; hi = s.K['minuti']; n = 14 if hi else 12 if r > .045 else 10; t = np.linspace(0, 2 * math.pi, n, endpoint=False); C = lambda k: S.punto(vista, np.stack([x + r * k * np.cos(t), y + r * alta * k * np.sin(t)], 1)); R = C(1.); f.regione(R, via=True); d = -S.normale(C(0.))[0] * .8 + np.array([0, 0, -.35 if vista is DA else .35]); d /= np.linalg.norm(d); su = min(su, g0); f_ = min(fondo, r * .75)
        e = f.piega(R); g0 = g0 + float(np.mean(e)); A = R - S.normale(R) * (g0 - np.mean(e) + e)[:, None]; B, B1 = C(1.) + d * (g0 - su), C(.90) + d * (g0 - su); W = [C(.80) + d * (g0 - su + f_ * .45), C(.56) + d * (g0 - su + f_ * .85), C(.30) + d * (g0 - su + f_)] if hi else [C(.34) + d * (g0 - su + f_ * .8)]; L = [W[-1], C(.24) + d * (g0 - su + f_ * .45), C(.10) + d * (g0 - su + f_ * .30)] if hi else [W[-1] * 1., C(.10) + d * (g0 - su + f_ * .5)]
        def anello(G, **k):
            G = np.array(G); c = np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0]); out = G[0].mean(0) - G[0, 0]; G = G[:, ::-1] if (np.cross(G[0, 1] - G[0, 0], out) @ -d) < 0 else G; Z = Zuppa().rete(G, chiusa=True, liscia=80, pez=pez, **k); return s.Z.unisci(Z)
        g = pm if pm == 3 else 0; su > 0 and anello([A, B], col=(150, 153, 157), buio=.8); anello([B, B1], pm=g, col=col[0]); anello([B1, *W], pm=pm, col=col[1]); anello(L, pm=pm, col=col[2])
        q = L[-1]; T = np.array([[q[0], q[i], q[i + 1]] for i in range(1, n - 1)]); m = np.cross(T[0, 1] - T[0, 0], T[0, 2] - T[0, 0]) @ -d; s.Z.add(T if m > 0 else T[:, ::-1], pm=pm, col=col[2], pez=pez)
    def targa(s, f, y, h, vista, tasca=0., pez=None):   # y centro, h mezza altezza; pez: a chi sta attaccata (dietro, se non si dice: al portellone, o al paraurti se sta più in basso)
        q = lambda x0, x1, e=0: s.S.punto(vista, np.array([(x0, y - h - e), (x1, y - h - e), (x1, y + h + e), (x0, y + h + e)], float)); g = tasca - .006 if s.K['pareti'] else 0
        if s.K['minuti']: f.regione(q(0, .268, .008), col=PLAST, giu=tasca - .002)
        if s.K.get('lontana'): f.regione(q(0, .26), col=(210, 212, 210)); return
        f.regione(q(0, .216), col=TARGA, giu=g, muro=dict(col=PLAST)); f.regione(q(.216, .260), col=(34, 66, 140), giu=g, muro=dict(col=PLAST))
        # segni finti a gruppi di due, tre e due: macchie di grigio a scacchi, che da qualche metro sembrano caratteri fuori fuoco e da vicino non sono lettere
        def macchia(x0, x1, y0, y1, col): p = s.S.punto(vista, np.array([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], float)); p = p + s.S.normale(p) * (.0035 - g); s.I.quad(*(p if vista is DA else p[::-1]), col=col, pez=pez or (6 if vista is DA else 8 if y > s.gi[-1][1] else 7))
        s.segni(y, macchia)
    def segni(s, y, macchia):
        X = [k * .0405 + c for c, n in ((-.142, 2), (0, 3), (.142, 2)) for k in np.arange(n) - (n - 1) / 2]; hi = s.K['minuti']
        for i, x in enumerate(X):
            w = .0125 + .0022 * ((i * 5 + 2) % 3 - 1); a = y + .031; b = y - .031 + .003 * ((i * 7) % 3 - 1)
            if not hi: macchia(x - w, x + w, b, a, (126, 128, 131)); continue
            for j in range(3):
                for k in range(2): v = SEGNI[(i * 6 + j * 2 + k * 3 + i * i) % len(SEGNI)]; macchia(x - w + w * k, x + w * k, b + (a - b) * j / 3, b + (a - b) * (j + 1) / 3, v)
    # ---- cassoncino a sponde: sponde nervate, sponda dietro che si stacca (pezzo 7) o si apre in giù (sponda=1: pezzo 8), piano, longheroni, ponte, parafanghi piccoli, luci e targa su staffe
    def cassone_(s):
        S, P, K, F = s.S, s.P, s.K, s.S.F; c = {**dict(x=P['W'], alto=.28, spessa=.022, gole=2, cava=.010, x_ruota=None, parafanghi=1, nudo=0, luci=None, vetri_luci=None, targa=None, ganci=None, sponda=0, ponte=1, dentro=(98, 100, 104), ferro=(52, 53, 57)), **s.T['cassone']}
        Z, hi, lo = s.Z, K['minuti'], K.get('lontana'); X, y0, y1, sp = c['x'], s.q(c['y']), s.q(c['y']) + c['alto'], c['spessa']; yb, z0, z1 = y0 - .020, -F, c['da']; tinta = dict(pm=1) if 'col' not in c else dict(col=c['col']); n = c['gole'] if K['fuga'] else 0; e = .004 if K['fuga'] else 0
        def gole(g, a, b):   # quote e rientri di una sponda da a a b: n nervature stampate
            p = [(a, 0)]; h = (b - a) / (n * 2 + 1) if n else 0
            for i in range(n): u = a + h * (2 * i + 1); w = .010 if hi else 0; p += [(u, 0), (u + w, g), (u + h - w, g), (u + h, 0)] if hi else [(u, 0), (u + h * .5, g), (u + h, 0)]
            return p + [(b, 0)]
        fuori = [(X - d, y) for y, d in gole(c['cava'], yb, y1)]; L = lambda q, z: [(x, y, z) for x, y in q]; x = X - sp - 2 * e; zt = z0 - .002; ps = 8 if c['sponda'] else 7
        if not c['nudo']:   # nudo=1: niente sponde, il cassone lo fanno i `riporti` (furgonature, attrezzature)
            Z.rete([L(fuori, z0), L(fuori, z1)], liscia=25, **tinta); orlo = [(X, y1), (X - sp, y1)]; Z.rete([L(orlo, z0), L(orlo, z1)], **tinta)   # sponda di lato, orlo
            Z.rete([L([(X - sp, y1), (X - sp, y0)], z0), L([(X - sp, y1), (X - sp, y0)], z1 - sp)], buio=.72, **tinta)   # dentro: la vernice consumata
            gx, gz = np.linspace(0, X - sp, 2 if lo else 5), np.linspace(z0, z1 - sp, 2 if lo else 7)   # il piano a riquadri: l'ombra si calcola ai vertici, e con due triangoli soli diventava due spicchi
            for a, b in zip(gx, gx[1:]):
                for u, v in zip(gz, gz[1:]): Z.quad((a, y0, u), (a, y0, v), (b, y0, v), (b, y0, u), col=c['dentro'], buio=.70)
            Z.quad((0, yb, z1), (X, yb, z1), (X, y1, z1), (0, y1, z1), buio=.8, **tinta); Z.quad((0, y1, z1 - sp), (0, y1, z1), (X, y1, z1), (X, y1, z1 - sp), **tinta); Z.quad((X - sp, y0, z1 - sp), (0, y0, z1 - sp), (0, y1, z1 - sp), (X - sp, y1, z1 - sp), buio=.72, **tinta)   # sponda davanti
            Z.quad((X, yb, z0), (X - sp - e, yb, z0), (X - sp - e, y1, z0), (X, y1, z0), **tinta); Z.quad((0, yb, z0), (X, yb, z0), (X, yb, z1), (0, yb, z1), col=SOTTO, buio=.6)   # testa della sponda, sotto
            t = [(y, zt + d) for y, d in gole(c['cava'], yb + e, y1)]; Z.rete([[(0, y, z) for y, z in t], [(x, y, z) for y, z in t]], liscia=25, pez=ps, **tinta); Z.quad((0, y1, zt), (0, y1, zt + sp), (x, y1, zt + sp), (x, y1, zt), pez=ps, **tinta); Z.quad((0, y0, zt + sp), (x, y0, zt + sp), (x, y1, zt + sp), (0, y1, zt + sp), pez=ps, buio=.72, **tinta)   # sponda dietro
            if ps == 8: s.sponda_ = dict(z0=round(zt, 3), z1=round(zt + sp + .01, 3), y=round(yb + e, 3), alto=round(y1, 3), sponda=1)
        def mattone(x0, x1, ya, yb_, za, zb, **k):   # sei facce, meno quella sulla mezzeria
            q = lambda *v: Z.quad(*v, **k); q((x1, ya, za), (x1, yb_, za), (x1, yb_, zb), (x1, ya, zb)); q((x0, yb_, za), (x0, yb_, zb), (x1, yb_, zb), (x1, yb_, za)); q((x0, ya, zb), (x0, ya, za), (x1, ya, za), (x1, ya, zb)); q((x0, ya, zb), (x1, ya, zb), (x1, yb_, zb), (x0, yb_, zb)); q((x1, ya, za), (x0, ya, za), (x0, yb_, za), (x1, yb_, za)); x0 > 1e-6 and q((x0, ya, zb), (x0, yb_, zb), (x0, yb_, za), (x0, ya, za))
        zr = -F + P['ra']; de, la = due(s.T['ruota_dentro'])[1], due(s.T['larga_ruota'])[1]; xr = P['W'] - de
        if K['fuga'] and c['ponte']:   # telaio, ponte e motore: roba scura che si legge sotto il piano
            mattone(.20, .25, yb - .10, yb - .001, z0 + .10, s.gc[0][2] + .10, col=c['ferro'], buio=.8); mattone(0, xr - la / 2, P['wr'] - .030, P['wr'] + .030, zr - .03, zr + .03, col=c['ferro'], buio=.7); mattone(0, .16, P['wr'] - .03, yb - .05, zr + .05, zr + .46, col=(70, 72, 76), buio=.7)
        elif lo: Z.quad((.30, yb - .22, z0 + .3), (.30, yb, z0 + .3), (.30, yb, z1), (.30, yb - .22, z1), col=NERO, buio=.5)
        if c['parafanghi'] and K['fuga']:   # un guscio stretto sopra ogni ruota
            m = 12 if hi else 5; a = np.radians(np.linspace(-10, 188, m + 1)); R = S.arco; x0, x1 = xr - la / 2 - .02, xr + la / 2 + .012; A = lambda x, r: np.stack([0 * a + x, P['wr'] + r * np.sin(a), zr + r * np.cos(a)], 1); g = dict(col=c['ferro'])
            Z.rete([A(x1 + .004, R - .014), A(x1, R), A(x0, R)], liscia=40, **g); Z.rete([A(x0, R - .004), A(x1 - .004, R - .004), A(x1 + .003, R - .014)], liscia=40, buio=.5, col=VANO)
        if c['luci']:   # lampade quadre su una staffa sotto la sponda: rosso dentro, arancio fuori
            a, b, u, v = c['luci']; u, v = s.q(u), s.q(v); w = a + (b - a) * .62; s.fanali_.append(np.array([(a + b) / 2, (u + v) / 2, z0]))
            if lo: k = max(0, yb - v); Z.quad((b, u + k, z0), (a, u + k, z0), (a, v + k, z0), (b, v + k, z0), pm=3, col=(170, 16, 22))   # senza staffa: accostate al cassone, se no da lontano restano a mezz'aria
            else:
                mattone(a - .008, b + .008, u - .008, v + .008, z0 + .004, z0 + .055, col=PLAST); mattone((a + b) / 2 - .012, (a + b) / 2 + .012, v, yb + .001, z0 + .02, z0 + .04, col=c['ferro'])
                for i, j, pm, col in c['vetri_luci'] or ((0, .62, 3, (196, 20, 28)), (.62, 1, 20, (208, 98, 20))): mattone(a + (b - a) * i + .003 * (i > 0), a + (b - a) * j - .003 * (j < 1), u, v, z0 - .006, z0 + .006, pm=pm, col=col, pez=0)
        if c['ganci'] and K['fuga']:   # i due ganci che tengono su la sponda
            x = c['ganci']; mattone(x, x + .022, y1 - .085, y1 + .010, zt - .014, zt + .002, col=METALLO, pez=ps)
        y = s.q(c['targa']); h = .055; q = lambda x0, x1, ya, yb_, d, **k: Z.quad((x1, ya, z0 - d), (x0, ya, z0 - d), (x0, yb_, z0 - d), (x1, yb_, z0 - d), **k); s.targa_p = np.array([0, y, z0])   # targa sotto la sponda, su un lamierino
        if lo: y = max(y, yb - h); q(0, .26, y - h, y + h, 0, col=(210, 212, 210))
        else: mattone(0, .268, y - h - .008, y + h + .008, z0 + .002, z0 + .010, col=PLAST); mattone(.10, .13, y, yb + .001, z0 + .010, z0 + .022, col=c['ferro']); q(0, .216, y - h, y + h, 0, col=TARGA); q(.216, .260, y - h, y + h, 0, col=(34, 66, 140)); s.segni(y, lambda x0, x1, ya, yb_, col: s.I.quad((x1, ya, z0 - .0035), (x0, ya, z0 - .0035), (x0, yb_, z0 - .0035), (x1, yb_, z0 - .0035), col=col, pez=0))
        for q in c.get('scatole', ()):
            if len(q) < 8 or K.get(q[7]): mattone(*q[:2], s.q(q[2]), s.q(q[3]), *sorted(q[4:6]), col=q[6], pez=q[8] if len(q) > 8 else 0)
        s.pick = dict(X=X, y0=y0, y1=y1, z0=z0, z1=z1, sp=sp) if not (c['nudo'] and P.get('cargo')) else dict(X=X, y0=P['cargo'], y1=P['cargo'], z0=z0, z1=z1, sp=0.)
    def righe(s, f, vista, k, linee, x1):   # le quote di un gradino: due fili e il mezzo, dove la lamiera guarda in su
        p = s.T.get(k)
        for u in linee if p else (): t = x1 if hasattr(x1, '__len__') else np.linspace(0, x1, 40); q = s.S.punto(vista, np.stack([t, t * 0 + s.q(p['y'] + p['alto'] * u)], 1), vuoto=True); f.linea(q[~np.isnan(q).any(1)])
    def muso(s):
        S, K, T = s.S, s.K, s.T; y0, y1 = s.gm[0][1], s.fd[-1][1]; yy = np.linspace(y0, y1, 60); ce = s.tagli(S.punto(s.VM, np.stack([0 * yy, yy], 1)) * [0, 1, 1], s.rm if not hasattr(s, 'smy') else [*s.rm, *s.smy])
        pe = S.punto(s.VM, np.stack([0 * ce[:, 1], ce[:, 1]], 1)) * [0, 1, 1]; k = np.abs(pe[:, 2] - ce[:, 2]) > .0012; ce[k] = pe[k]; ce[-1] = s.fd[-1]; ce[0] = s.gm[0]; n = K['passo']   # i punti presi in linea retta fra due campioni tagliano gli spigoli che passano in mezzo (muso_spigoli): tornano sulla pelle, o lì il labbro si spiana e il riflesso si rompe
        con = unisci(ce, s.fd[::-1], s.fa[::-1], s.fb1, s.c2, s.a1[::-1], s.gm[::-1]); f = Falda(S, s.VM, con, (.7, 1), pez=6, centro=True); f.unico = not K['fuga']; th = np.arange(0, 1.4, .085 * n)
        if K['pareti']: f.onda(S.labbro, .55)
        for q, vivo in getattr(s, 'sm', ()): f.linea(q, viva=vivo)
        s.righe(f, s.VM, 'muso_piega', K['muso_linee'], th[th < 1.2])
        if K['anelli']: s.anelli(f, S.za, s.g0, T['muso_giunto'])
        s.semina(f, s.VM, th, s.q(np.array(K['muso'])), .020 * n) if K['muso'] else None
        s.aperture(f, T['muso_ap'], s.VM); T['targa_ant'] and s.targa(f, s.q(T['targa_ant'][0]), T['targa_ant'][1], DA); s.cl and s.archi_clad(f, s.a1, s.c2, s.i2, S.za); s.faro(f); T.get('cofano_chiuso') or T['cofano_filo'].get('sopra') == 2 or s.fuga(f, s.fd if T.get('faro') else unisci(s.fa, s.fd), 1, larga=.8, smusso=(0, LUCIDO)); f.fai(s.Z)
    def dentro_(s, con, d, vista, esatto=False):   # contorno rientrato di d (esatto: proprio di d, per chi misura una zona dal bordo; se no una barretta stretta rientra di meno); una mezza figura (che comincia e finisce in x = 0) si fa intera e poi se ne tiene metà, così sulla mezzeria non rientra
        con = np.asarray(con, float); m = np.abs(con[:, 0]) < 1e-6; u = vista.a2(con); v = np.roll(u, -1, 0); w = abs((u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]).sum()) / np.linalg.norm(u - v, axis=1).sum(); d = d if esatto else min(d, .3 * w)   # w: quanto è larga una striscia
        if m.sum() > 1:
            c = con[~(m & np.roll(m, 1) & np.roll(m, -1))]; m = np.abs(c[:, 0]) < 1e-6; k = int(np.nonzero(m & np.roll(m, 1))[0][0]); c = np.roll(c, -k, 0); w = np.concatenate([c, c[1:-1][::-1] * [-1, 1, 1]]); n = s.S.normale(w); t = np.roll(w, -1, 0) - np.roll(w, 1, 0); b = np.cross(n, t); b /= np.linalg.norm(b, axis=1)[:, None]; e = lambda v: np.where(np.abs(c[:, :1]) < 1e-6, v[:len(c)] * [0, 1, 1], v[:len(c)])
            a = [e(w + b * d * i) for i in (1, -1)]; q = a[0] if dentro(vista.a2(a[0][1:-1]), vista.a2(c)).mean() > .5 else a[1]; return s.S.punto(vista, vista.a2(q)) * np.where(np.abs(c[:, :1]) < 1e-6, [[0, 1, 1]], [[1, 1, 1]])
        n = s.S.normale(con); t = np.roll(con, -1, 0) - np.roll(con, 1, 0); b = np.cross(n, t); b /= np.linalg.norm(b, axis=1)[:, None]; u0 = vista.a2(con); q = con + b * d
        return s.S.punto(vista, vista.a2(q if dentro(vista.a2(q), u0).mean() > .5 else con - b * d))
    # ---- faro: la fessura attorno, un filo chiaro, il vano con le pareti e il fondo, le parabole, la freccia; il vetro sta a parte (V), a filo della lamiera
    def faro(s, f):   # quello che tocca il cofano (`faro` e `faro_dentro`) e quelli staccati (`fari`: contorno come nelle aperture, più le voci di faro_dentro)
        T = s.T; base = dict(giu=.030, fondo=(206, 208, 211), muro=(112, 115, 119), strisce=(), proiettori=()); L = [(unisci(s.fa, s.fb2[::-1], s.fb1[::-1]), T['faro_dentro'])] if T.get('faro') else []; L += [(s.giro(q, s.VM), a) for a in T.get('fari', ()) for q in s.giri(dict(q=a['da_lontano'], fine_lontano=.1) if 'da_lontano' in a and s.K.get('lontana') else a, s.VM)]
        for con, D in L: s.un_faro(f, con, {**base, **D}, con is L[0][0] and bool(T.get('faro')))
    def un_faro(s, f, con, L, unito):
        if L.get('pezzi') is not None: return auto_fari.faro(s, f, con, L, unito)   # fatto a pezzi (tools/auto_fari.py): lenti, guide di luce, cubetti, lamelle, vetri rigati, palpebre
        K = s.K; p = L['proiettori']; s.fari_.append(s.S.punto(DA, [(p[0][0], s.q(p[0][1]))])[0] if p else con.mean(0)); f.pezzo(con, L.get('pezzo', 0))
        if K.get('lontana'): f.regione(con, pm=2, col=L.get('lontano') or ((150, 153, 158) if sum(L['fondo']) > 300 else (70, 72, 76))); return
        hi = K['pareti']; f.regione(con, col=FUGA if hi else FILO); c1 = s.dentro_(con, .0045 if hi else .008, s.VM); g = L['giu'] * (1 if hi else .55)
        if hi: f.regione(c1, col=L.get('filo', METALLO), giu=.002); f.regione(s.dentro_(con, .0095, s.VM), pm=2 if sum(L['fondo']) > 300 else 0, col=L['fondo'], giu=g, muro=dict(col=L['muro'], buio=.85))
        else: f.regione(c1, pm=2 if sum(L['fondo']) > 300 else 0, col=L['fondo'], giu=g, muro=dict(col=L['muro'], buio=.85))
        for a in L['strisce']:
            if a.get('solo') and not K[a['solo']]: continue
            for q in s.giri(a, s.VM): f.regione(s.giro(q, s.VM), pm=a.get('pm', 2), col=a.get('col', LAMPADA), giu=min(a.get('giu', .006), g), muro=dict(col=a.get('muro', METALLO), buio=.8))
        for x, y, r in p: s.conca(f, DA, x, s.q(y), r, g)
        if hi: v = Falda(s.S, s.VM, s.sf(np.concatenate([c1, c1[:1]]))[:-1], (.7, 1), pm=10, col=VETRO, centro=bool((np.abs(c1[:, 0]) < 1e-6).sum() > 1)); v.torce = 7; v.gonfia(c1, L.get('bombato', .006), .05); s.semina(v, s.VM, np.arange(0, 1.5, .05), np.arange(.25, 1.3, .035), .03); v.fai(s.V)
    def coda(s):
        S, K, T = s.S, s.K, s.T; n = K['passo']; y0, y1 = s.gc[0][1], s.fc[0][1]; yy = np.linspace(y1, y0, 80); ce = s.tagli(S.punto(s.VC, np.stack([0 * yy + math.pi, yy], 1)) * [0, 1, 1], s.rc); ce[0] = s.fc[0]; ce[-1] = s.gc[0]
        con = unisci(ce, s.gc, s.a4[::-1], s.c3[::-1], s.fn2, s.po[::-1], s.fc[::-1]); f = Falda(S, s.VC, con, (.6, 1), pez=7 if not S.pick else 0, centro=True); f.unico = not K['fuga']; th = math.pi - np.arange(0, 1.7, .10 * n)
        if K['pareti']: f.onda(S.labbro, .55)
        s.righe(f, s.VC, 'coda_piega', K['coda_piega'], th[th > math.pi - 1.2])
        if s.pc is not None: z = np.linspace(float(s.pc[2]), max(T['piega']['da'] + .12, float(S.retro(.3, float(s.pc[1]))) + .05), 4); p = S.punto(FI, np.stack([z, S.pz(z)], 1)); p[0] = s.pc; f.linea(p, viva=T['piega']['forte'] > 0)   # la piega che continua sulla coda
        if K['anelli']: s.anelli(f, S.zp, T['coda_giunto'], 180 - s.g0)
        if s.do and K['fuga']: f.linea(s.d2)
        s.semina(f, s.VC, th, s.q(np.array(K['coda'])), .020 * n) if K['coda'] else None
        gi = s.gi; k = int(np.linalg.norm(s.fc - gi[0], axis=1).argmin()) if s.do else 0; alto = lambda y: ce[ce[:, 1] > y + .01][::-1]
        if s.pb is not None: f.pezzo(unisci(gi[:int(np.linalg.norm(gi - s.pb[0], axis=1).argmin()) + 1], s.pb, s.c3[:s.ip + 1][::-1], s.fn2, *([s.po[::-1], s.fc[k:][::-1]] if s.do else ())) if len(gi) > 1 or not s.do and not T.get('coda_sportello') else unisci(s.pb, s.c3[:s.ip + 1][::-1], s.fn2, s.po[::-1], s.fc[::-1], alto(s.pb[0][1])[::-1]), 0)
        s.lid = (unisci(s.fc[:k + 1], gi, alto(gi[-1][1])) if s.do else unisci(s.tf, s.po, gi, alto(gi[-1][1]))) if len(gi) > 1 and not S.pick else unisci(s.fc[:int(np.linalg.norm(s.fc - s.sp[0], axis=1).argmin()) + 1], s.sp, alto(s.sp[-1][1])) if s.sp is not None else None   # il contorno del pezzo che si alza; la sponda dei pick-up (tools/auto_letto.py) ha il suo
        if T.get('coda_sportello'): s.lid = s.giro(T['coda_sportello'], s.VC)
        if s.lid is not None: f.pezzo(s.lid, 8); T.get('battenti') and K['pareti'] and s.battenti_()
        # lunotto: fascia nera e vetro
        dietro = T.get('lunotto') and T['lunotto'][0][0] != 't'   # il lunotto sta sulla coda, o sul dorso (punti dati dall'alto)
        if K['minuti'] and dietro: x, y = T['lunotto'][-1][1:3]; xl = max(a[1] for a in T['lunotto']); f.linea(s.sf(s.lin([('r', x, y - .035), ('r', round(xl * .3345, 2), y - .034), ('r', round(xl * .7023, 2), y - .022)], s.VC)))   # sotto il vetro una fila di punti: senza, la luce fa una piega a V sulla mezzeria
        if dietro: lu = s.giro(T['lunotto'], s.VC); f.regione(lu, col=LUCIDO) if K['fuga'] else f.regione(lu, pm=13, col=VETRO); ym = (min(a[2] for a in T['lunotto']) + max(a[2] for a in T['lunotto'])) / 2; vi = [('r', a[1] - .028 * (a[1] > .1), a[2] + (.026 if a[2] < ym else -.030), *a[3:]) for a in T['lunotto']]; K['fuga'] and f.regione(s.giro(vi, s.VC), pm=13, col=VETRO)
        s.aperture(f, T['coda_ap'], s.VC); T.get('estrattore') and s.estrattore(f)
        if S.pick: s.fanale(f); f.fai(s.Z); return letto(s) if 'letto' in S.pick else s.cassone_()
        t = T['targa_post']; g = t.get('giu', .014) if K['pareti'] else 0; K['fuga'] and f.regione(s.giro(t['tasca'], s.VC), pm=t.get('pm', 1), col=t.get('col', BIANCO), giu=g, buio=.75, muro=dict(pm=t.get('pm', 1), col=t.get('col', BIANCO), buio=.6)); s.targa(f, s.q(t['y']), .055, RE, g, t.get('pezzo'))
        if t.get('listello') and K['fuga']: x, y, h, col = t['listello']; f.regione(s.giro([('r', 0, y + h), ('r', x, y + h, .004), ('r', x, y - h, .004), ('r', 0, y - h)], s.VC), col=col, giu=g - .020 if K['pareti'] else 0, muro=dict(col=PLAST))   # il listello sopra la targa, con la maniglia sotto
        s.cl and s.archi_clad(f, s.a4, s.c3, s.i3, S.zp); s.fuga(f, gi if s.sp is None else s.sp, 1); T.get('coda_sportello') and s.fuga(f, s.sf(s.lin(T['coda_sportello'], s.VC)), 1); s.pb is not None and T.get('paraurti_fuga', 1) and s.fuga(f, s.pb, 1); T.get('portellone_fuga') and K['minuti'] and s.fuga(f, unisci(s.fc, s.po) if not s.do else s.po, 1); s.fanale(f); f.fai(s.Z)
    def battenti_(s):   # la faccia di dentro dei due battenti: bordo in tinta, pannello scuro fino alla cintura, lamiera sopra (o il vuoto del vetro)
        S, lu = s.S, s.T.get('lunotto'); y0, y1 = float(s.gi[-1][1]) + .022, float(s.po[0][1]) - .030; o = np.argsort(s.po[:, 1]); xf = lambda y: np.interp(y, s.po[o, 1], s.po[o, 0]) - .020
        ym = s.P['hb'] + s.S.dy - .04; g0, g1 = (min(s.q(a[2]) for a in lu) - .012, max(s.q(a[2]) for a in lu) + .012) if lu else (ym, ym); Y = [*np.linspace(y0, g0, 5), *(np.linspace(g1, y1, 2 if lu else 4)[0 if lu else 1:])]
        tf = s.tf[np.argsort(s.tf[:, 0])]; A = np.array([[S.punto(RE, [(x, y if y < Y[-1] else max(y, float(np.interp(x, tf[:, 0], tf[:, 1])) - .028))])[0] for x in (.014 + (xf(y) - .014) * k for k in (0, .5, 1))] for y in Y]); B = A + [0, 0, .046]; B[:, 0, 0] += .010; B[:, 2, 0] -= .016   # tre centimetri dietro la lamiera dei riquadri stampati, che stanno un centimetro e mezzo più in dentro
        for i in range(len(Y) - 1):
            if lu and i == 4: continue
            s.Z.rete(B[i:i + 2], liscia=30, pez=8, **(dict(pm=8, col=POR) if i < 4 else dict(pm=1, buio=.72)))
        G = lambda M: np.concatenate([M[0], M[1:, 2], M[-1][1::-1], M[-2:0:-1, 0], M[:1, 0]]); s.Z.rete(np.stack([G(A) + [0, 0, .006], G(B)]), liscia=30, pm=1, buio=.6, pez=8)
    # ---- fanale: guscio bombato che sporge dalla lamiera, dentro un bordo nero
    def fanale(s, f):
        T = s.T; base = dict(col=(116, 9, 14), bordo=.0045, sporge=.014, strisce=(), anelli=()); L = [(unisci(s.fn1, s.fn2), s.fnd, {'pezzo': 0, **T['fanale_dentro']})] if T.get('fanale') else []
        L += [(s.giro(q, s.VC), s.lin(q, s.VC, True, .01)[:-1], a) for a in T.get('fanali', ()) for q in s.giri(dict(q=a['da_lontano'], fine_lontano=a.get('fine_lontano', 1.)) if 'da_lontano' in a and s.K.get('lontana') else a, s.VC)]   # da_lontano: il contorno solo che prende il posto di blocchi troppo sottili per il modello lontano. Fanali staccati dal portellone, o in più blocchi: contorno come nelle aperture, più le voci di fanale_dentro. pezzo: a chi restano attaccati (senza, a quello su cui stanno)
        for con, fitto, D in L: s.un_fanale(f, con, fitto, {**base, **D})
    def un_fanale(s, f, con, fitto, L):
        K, T = s.K, s.T; s.fanali_.append(con.mean(0)); 'pezzo' in L and f.pezzo(con, L['pezzo'])
        if L.get('pezzo') == 0 and s.lid is not None:   # un fanale della scocca che entra nel portellone di più di tre centimetri si divide sul taglio: la punta si alza col portellone, se no resta sospesa sul vano aperto
            q = con[dentro(s.VC.a2(con), s.VC.a2(s.lid))]
            if len(q) and distanza(q, s.lid, np.roll(s.lid, -1, 0)).max() > .035: f.pezzo(s.lid, 8)
        if K.get('lontana'): f.regione(con, pm=3, col=L.get('lontano', (130, 9, 15))); return
        f.regione(con, col=LUCIDO); c1 = s.dentro_(con, L['bordo'], s.VC); f.regione(c1, pm=3, col=L['col'])
        if K['pareti']: f.gonfia(c1, L['sporge'], .035)
        u = s.VC.a2(c1); a, b = u.min(0), u.max(0); k = 1 if K['minuti'] else 2.4; s.semina(f, s.VC, np.arange(a[0], b[0], .045 * k), np.arange(b[1], a[1], -.035 * k), .017 * k); filo = dict(col=(30, 4, 6))
        def zona(q, d=.0022, bordo=1, **z):   # ogni zona ha un filo scuro attorno (filo=0: no, per le barrette sottili)
            if not bordo: return f.regione(q, **z)
            f.regione(q, pm=3, **filo); f.regione(s.dentro_(q, d if K['minuti'] else .004, s.VC), **z)
        def lungo(a):
            i, j = [int(np.linalg.norm(fitto - s.p(q), axis=1).argmin()) for q in a['lungo']]; A, B = [s.dentro_(fitto, a[k], s.VC, True)[i:j + 1] for k in ('da', 'a')]; np.linalg.norm(A - B, axis=1).mean() < .5 * (a['a'] - a['da']) and s.avviso(f"striscia del fanale schiacciata: {a['lungo']}"); return np.concatenate([s.sf(A), s.sf(B)[::-1]])
        for a in L['strisce']:
            if not (a.get('solo') and not K[a['solo']]):
                for q in [lungo(a)] if 'lungo' in a else [s.giro(q, s.VC) for q in s.giri(a, s.VC)]: zona(q, pm=a.get('pm', 3), col=a['col'], bordo=a.get('filo', 1))
        for x, y, r in L.get('anelli', ()):   # lampada tonda: un anello vivo in una conca, che verso il bordo e verso il centro sfuma nella plastica scura
            n = 20 if K['minuti'] else 12; t = np.arange(n) / n * 2 * math.pi; C = lambda k: s.S.punto(RE, np.stack([x + r * k * np.cos(t), s.q(y) + r * 1.1 * k * np.sin(t)], 1)); R = C(1.); f.regione(R, via=True); sc = np.array(L['col']); vi = np.array(L.get('vivo', (222, 34, 38))); G = []; e = f.piega(R)
            for k, h in ((1, 0), (.86, .003), (.62, .009), (.46, .012), (.02, .005)): q = C(k); G.append(q - s.S.normale(q) * ((e if k == 1 else e.mean()) + h + 0 * e)[:, None])
            s.Z.rete(np.array(G)[:, ::-1], chiusa=True, liscia=70, pm=3, tinte=[sc, vi, vi, sc, sc * .8], pez=f.di_chi(R.mean(0)))   # sul portellone si alza con lui
    # ---- pezzi riportati: specchi, tergicristalli, antenna, scarico, sportellino, alettone di serie
    def specchio(s):
        if s.T['specchio'].get('nudo'): return   # quelli dei camion e delle corriere stanno fra i `riporti`
        S, T = s.S, s.T; hi = s.K['minuti']; m = T['specchio']; Z = s.I if m.get('uno') else s.Z; c = np.array(m['p']); c[1] = s.q(c[1]); lx, ly, lz = m['l']; n = 12 if hi else 8
        if s.K.get('lontana'):   # senza piede: se il guscio è a più di 6 cm dalla lamiera la sua punta di dentro va a toccarla, sulla cintura; se no da lontano resta sospeso
            p, a, b, d = [c + np.array(q) * [lx, ly, lz] for q in ((-.5, 0, -.3), (.45, .45, -.7), (.45, -.35, -.7), (.1, .05, .6))]; r = S.punto(FI, [(p[2], float(s.lo(p[2])))])[0]; p = r if np.linalg.norm(p - r) > .06 else p; Z.add([[a, p, d], [a, d, b], [b, d, p]], **(dict(pm=m.get('pm', 1)) if 'col' not in m else dict(pm=0, col=m['col']))); Z.add([[p, a, b]], pm=0, col=NERO); return
        # guscio a goccia: dietro un taglio netto col vetro, davanti una punta tonda che piega verso la portiera; sotto, il piede nero nel triangolo del finestrino
        n = 16 if hi else 9; a = np.arange(n) / n * 2 * math.pi; e = lambda t, k: np.sign(t) * np.abs(t)**k; x = e(np.cos(a), .60) * lx / 2; y = e(np.sin(a), .60) * ly / 2; y = y * (1.04 - .34 * (x / lx + .5)) + .012 * (x / lx + .5); G = []   # verso fuori si stringe
        for u in (0, .08, .28, .52, .74, .90, .98) if hi else (0, .45, .85): k = (1 - u**2.3)**.5; G.append(np.stack([c[0] + x * k - .06 * u * lx, c[1] + y * k - .010 * u, c[2] - lz * .42 + lz * u - .26 * (x * k + lx / 2) * (1 - .3 * u)], 1))
        G = np.array(G); mc = dict(pm=m.get('pm', 1)) if 'col' not in m else dict(pm=0, col=m['col']); q = G[-1]; o = q.mean(0) + [0, 0, .004]; t = Zuppa().rete(G, chiusa=True).p[0]; t = np.concatenate([t, [[o, q[i], q[(i + 1) % n]] for i in range(n)]]); giu = np.sin(a + math.pi / n) < -.5; g = np.concatenate([np.tile(np.repeat(giu, 2), len(G) - 1), giu]); N = ammorbidisci(t, 80); Z.add(t[~g], N[~g], pez=2, **mc); Z.add(t[g], N[g], pez=2, col=PLAST)   # sotto una fascia nera, col taglio che corre da dietro alla punta
        q = G[0]; o = q.mean(0); W = o + (q - o) * .90
        if hi: Vv = W + [0, 0, .008]; Z.rete(np.stack([W, q]), chiusa=True, pez=2, **mc); Z.rete(np.stack([Vv, W]), chiusa=True, col=NERO, pez=2)
        else: Vv = q
        Z.add([[o + [0, 0, .008 if hi else 0], Vv[(i + 1) % n], Vv[i]] for i in range(n)], pez=2, **(dict(pm=22, col=(150, 162, 176)) if not m.get('camera') else dict(col=LUCIDO)))
        zb = c[2] + .012; b = S.punto(FI, [(zb, float(s.lo(zb)) + (.024 if not s.ap else 0))])[0]; e_ = np.array([c[0] - lx * .24, c[1] - ly * .36, c[2] + .006]); g = []; pc, pk = m.get('piede', (LUCIDO, 1))   # piede: largo sulla portiera, sottile sotto il guscio
        for p, hh, ll in ((b - [.012, 0, 0], .026, .062), (b * .55 + e_ * .45 + [0, -.010, 0], .017, .040), (e_, .015, .040)): t = np.arange(8 if hi else 4) / (8 if hi else 4) * 2 * math.pi + math.pi / 4; g.append(np.stack([p[0] + 0 * t, p[1] + hh * pk * np.sin(t), p[2] + ll * pk * np.cos(t)], 1))
        Z.rete(np.array(g if hi else g[::2])[:, ::-1], chiusa=True, liscia=50, col=pc, pez=2)
    def barre(s):   # barre sul tetto: nascono dal tetto, corrono parallele alla canalina e ci tornano. z: dove cominciano e finiscono; spesse: quanto è alta la barra (le massicce)
        if not s.P.get('rails') or s.K.get('lontana') and not s.T.get('barre', {}).get('lontana', 1): return   # lontana=0: a trenta metri costano 36 triangoli, e chi ha altro sul tetto ne fa a meno
        S, K = s.S, s.K; zt = s.T['tetto_fine']; b = {**dict(z=(zt + .10, s.mo2[0][2] - .12), dentro=.045, alte=.052, larghe=.026, spesse=.022, col=(166, 168, 172)), **s.T.get('barre', {})}; z0, z1 = b['z']; n = 9 if K['minuti'] else 5; e = .10 / (z1 - z0); t = np.array([0, .25 * e, .7 * e, *np.linspace(1.5 * e, 1 - 1.5 * e, n - 6), 1 - .7 * e, 1 - .25 * e, 1]) if K['minuti'] else np.array([0, e * .6, .5, 1 - e * .6, 1]) if K['fuga'] else np.array([0, .02, .98, 1])
        z = z0 + (z1 - z0) * t; m = Curva(s.T['montante'], .05); p = s.bordo(z, m(z) + b['dentro']); h = b['alte'] * np.minimum(1, passa(np.minimum(t, 1 - t) / e, -.25, .8)) if K['fuga'] else b['alte'] * np.array([0, 1, 1, 0]); c = p + np.stack([0 * z, h - .022, 0 * z], 1); w = b['larghe'] / 2; so = .012 - b['spesse']; sez = [(-w, so), (-w, .006), (-w * .5, .012), (w * .5, .012), (w, .006), (w, so)] if K['minuti'] else [(-w, so), (-w * .7, .012), (w * .7, .012), (w, so)] if K['fuga'] else [(-w, so), (0, .012), (w, so)]
        G = np.array([[q + [x, y, 0] for x, y in sez] for q in c]); G[..., 1] = np.maximum(G[..., 1], S.sopra(G[..., 0].ravel(), G[..., 2].ravel()).reshape(G.shape[:2]) - .009)   # i piedi entrano nel tetto un dito scarso: di più bucherebbero il cielo dell'abitacolo
        s.Z.rete(G[::-1], chiusa=True, liscia=50, col=b['col'])
    def scorta(s):   # la ruota appesa alla porta di dietro: gira la faccia all'indietro, e sta fra i pezzi interi perché di solito è fuori asse
        S, lo, hi = s.S, s.K.get('lontana'), s.K['minuti']; c = {**dict(x=0., r=.34, larg=.19, su=.022, ferro=None, coperta=None), **s.T['scorta']}; x, y, r, l = c['x'], s.q(c['y']), c['r'], c['larg']; h = l / 2; a = np.linspace(0, 2 * math.pi, 24, endpoint=False)
        z = float(S.punto(RE, np.stack([x + .80 * r * np.sin(a), y + .80 * r * np.cos(a)], 1))[:, 2].min()) - c['su']; mette = lambda p: np.stack([p[..., 2] + x, p[..., 1] + y, z - l / 2 - p[..., 0]], -1)   # dalla ruota che guarda di lato a quella che guarda indietro
        if c['ferro']: Z = ruota(c['ferro'], 'lontana' if lo else 'guidata' if hi else 'vicina', r, l, c.get('quota', CERCHI[c['ferro']]['misure']['quota']))
        else:
            q = {**dict(col=None, anello=METALLO, quanto=.62, cupola=.016), **(c['coperta'] or {})}; Z = Zuppa(); n = 28 if hi else 14 if not lo else 8; ti = dict(pm=1) if q['col'] is None else dict(col=q['col'])
            if lo: giro_(Z, [(h, r), (-h, r)], n, liscia=60, **ti); p = [(h, r * math.sin(t), r * math.cos(t)) for t in np.arange(n) / n * 2 * math.pi]; Z.add([[p[0], p[i + 1], p[i]] for i in range(1, n - 1)], **ti)
            else:
                g, u = h - l * q['quanto'], q['cupola']; v = (0, .08, .45, .80, .94, 1) if hi else (0, .62, 1); e = .945 if hi else .97   # la faccia bombata, lo spigolo tondo, la fascia in tinta, e in fondo l'anello lucido
                giro_(Z, [(h + u * (1 - k * k), r * e * k) for k in v[1:]] + ([(h - .006, r * .982), (h - .022, r), (g, r)] if hi else [(g, r)]), n, liscia=40, **ti); p = [(h + u * (1 - v[1]**2), r * e * v[1] * math.sin(t), r * e * v[1] * math.cos(t)) for t in np.arange(n) / n * 2 * math.pi]; Z.add([[p[0], p[i + 1], p[i]] for i in range(1, n - 1)], **ti)
                giro_(Z, [(g, r), (g - .002, r * 1.012), (-h + .03, r * 1.012), (-h + .012, r * .98)] if hi else [(g, r * 1.01), (-h, r)], n, col=q['anello'], liscia=30)
        if not lo: m = 10 if hi else 6; giro_(Z, [(-h + .004, r * .42), (-h - c['su'] - .02, r * .42)], m, col=(26, 27, 29), liscia=60)   # il braccio che la tiene
        if not lo and (c.get('cerniere') or c.get('maniglia')):   # due cerniere dalla parte del cardine e la maniglia dall'altra: mattoncini scuri appoggiati alla lamiera
            k = s.cardine() or 1
            for m, (x0, x1, y0, hh, f) in enumerate([*((*c.get('cern_x', (.60, .74)), q, .022, .022) for q in c.get('cerniere', ())), *([(*c.get('man_x', (-.66, -.54)), c['maniglia'], .016, .030)] if c.get('maniglia') else [])]):
                y0 = s.q(y0); q = S.punto(RE, [(abs(x0), y0), (abs(x1), y0)]); e = [np.array([k * v, y0, w[2]]) for v, w in zip((x0, x1), q)]; g = np.array([[p + [0, u * hh, .004 - d * f] for u, d in ((1, 0), (1, 1), (-1, 1), (-1, 0))] for p in e]); g = g if k < 0 else g[::-1]
                s.I.rete(g, liscia=10, col=c.get('ccol', (30, 31, 33)), pez=8); [s.I.add([[w[0], w[1], w[2]], [w[0], w[2], w[3]]][::1] if d > 0 else [[w[0], w[2], w[1]], [w[0], w[3], w[2]]], col=c.get('ccol', (30, 31, 33)), pez=8) for w, d in ((g[0], -1), (g[-1], 1))]
        Z.p = [mette(p) for p in Z.p]; Z.n = [np.stack([p[..., 2], p[..., 1], -p[..., 0]], -1) for p in Z.n]; Z.z = [0 * p + 8 for p in Z.z]; s.I.unisci(Z)
    def cardine(s):   # da che parte sta il cardine della porta di dietro, se si apre di lato: 1 sinistra, -1 destra, 0 si alza
        k = s.T.get('cardine', 0); return (1 if (s.T.get('scorta') or {}).get('x', 1) > 0 else -1) if k == 'lato' else k
    def pedana(s):   # sotto le porte: un profilo tirato lungo z, chiuso ai capi, coi suoi bracci
        S, lo, hi = s.S, s.K.get('lontana'), s.K['minuti']; c = {**dict(larga=.12, alta=.035, col=(150, 153, 157), tonda=0, bracci=(), pianta=None, punta=.05), **s.T['pedana']}; z0, z1 = sorted(c['z']); y, X, w, h, e = s.q(c['y']), c['x'], c['larga'] / 2, c['alta'] / 2, c['punta']
        if lo and not c.get('lontana', 1): return
        sez = [(math.cos(t) * w, math.sin(t) * h) for t in np.linspace(math.pi, -math.pi, (9 if hi else 7) , endpoint=False)] if c['tonda'] and not lo else [(-w, h), (w * .86, h), (w, h * .5), (w, -h * .6), (w * .8, -h), (-w, -h)] if hi else [(-w, h), (w, h * .8), (w, -h * .8), (-w, -h)] if not lo else [(-w, h), (w, h), (w, -h)]
        capi = [(z1, .35), (z1 - e * .4, .80), (z1 - e, 1), (z0 + e, 1), (z0 + e * .4, .80), (z0, .35)] if hi else [(z1, .5), (z1 - e, 1), (z0 + e, 1), (z0, .5)] if not lo else [(z1, 1), (z0, 1)]
        G = np.array([[(X - w + a - (1 - k) * w * .9, y + b, z) for a, b in sez] for z, k in capi]); s.Z.rete(G, chiusa=not lo, liscia=50, col=c['col'])
        if not lo:
            for g, d in ((G[0], 1), (G[-1], -1)): s.Z.add([[g[0], g[i + 1], g[i]][::d] for i in range(1, len(g) - 1)], col=c['col'])
        if c['pianta'] and not lo: col, d = c['pianta']; s.Z.quad((X - 2 * w + d, y + h + .002, z0 + e * 1.4), (X - 2 * w + d, y + h + .002, z1 - e * 1.4), (X - d, y + h + .002, z1 - e * 1.4), (X - d, y + h + .002, z0 + e * 1.4), col=col)
        if c.get('tubi') and not lo:   # gli scarichi corti che escono di lato sotto la pedana
            q = {**dict(z=(), y=-.05, r=.030, fuori=-.01, lungo=.20, col=METALLO), **c['tubi']}; m = 10 if hi else 6
            for z in q['z']: g = [[(X + q['fuori'] - d, y + q['y'] + q['r'] * k * math.sin(t), z + q['r'] * k * math.cos(t)) for t in np.arange(m) / m * 2 * math.pi] for d, k in ((q['lungo'], 1), (0, 1), (0, .80))]; g = np.array(g); s.Z.rete(g[::-1], chiusa=True, liscia=40, col=q['col']); b = g[2] - [.004, 0, 0]; s.Z.add([[b[0], b[i], b[i + 1]][::-1] for i in range(1, m - 1)], col=(10, 10, 11))
        if hi:
            for z in c['bracci']: s.asta(s.Z, [(X - 2 * w - .10, y + .06, z), (X - 1.4 * w, y, z)], .016, col=(26, 27, 29))
    def riportati(s):   # paraurti a barra: una sezione che corre lungo la lamiera, a distanza, dalla mezzeria al fianco
        S, K, Z = s.S, s.K, s.Z; hi, lo = K['minuti'], K.get('lontana')
        for a in s.T.get('paraurti', ()):
            a = {**dict(alto=.10, sporge=.055, raggio=.016, bombato=.004, col=METALLO, punta=.05, fascia=None, capi=None, luci=(), rostri=None, da=0), **a}; av = a['dove'] == 'muso'; V = s.VM if av else s.VC; y = s.q(a['y']); pz = 6 if av else 7; t0 = 0. if av else math.pi
            th = V.a2(S.punto(FI, [(a['fino'], y)]))[0][0]; u = np.linspace(t0, th, 360); p = S.punto(V, np.stack([u, y + 0 * u], 1)); p[0][0] = 0; l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); x = np.arange(0, l[-1], .006); x = np.append(x[:-1], l[-1]); p = np.stack([np.interp(x, l, p[:, i]) for i in range(3)], 1)
            n = S.normale(p); n[:, 1] = 0; k = np.hanning(13)[1:-1]; k /= k.sum(); m = np.concatenate([n[1:6][::-1] * [-1, 1, 1], n, np.repeat(n[-1:], 5, 0)]); n = np.stack([np.convolve(m[:, i], k, 'valid') for i in range(3)], 1); n /= np.linalg.norm(n, axis=1)[:, None]
            if a['da']: j = int(np.abs(p[:, 0] - a['da']).argmin()); p, n, x = p[j:], n[j:], x[j:] - x[j]   # mezzo paraurti: comincia a quella x, con la punta tonda anche lì
            h, sp, r, b = a['alto'] / 2, a['sporge'], a['raggio'], a['bombato']; v = np.clip((np.minimum(x[-1] - x, x) if a['da'] else x[-1] - x) / a['punta'], 0, 1); v = np.sqrt(1 - (1 - v)**2); out = .010 + (sp - .010) * v; al = h * (.72 + .28 * v)   # in punta torna verso la lamiera, tondo
            G = lambda i, q: np.array([[p[j] + n[j] * (out[j] + d * min(1, out[j] / sp)) + [0, e * al[j], 0] for d, e in q] for j in i])
            def posa(g, liscia=55, **k):   # la rete guarda in fuori: il verso si trova da solo; sulla mezzeria la normale non va di lato
                g = np.array(g); i = len(g) // 2; i = min(i, len(g) - 2); j = (g.shape[1] - 1) // 2; q = np.cross(g[i, j + 1] - g[i, j], g[i + 1, j] - g[i, j]); f = p[np.linalg.norm(p - g[i, j], axis=1).argmin()]; g = g[:, ::-1] if q @ n[np.linalg.norm(p - g[i, j], axis=1).argmin()] < 0 else g; Z.rete(g, liscia=liscia, pez=pz, **k)
                w = np.abs(Z.p[-1][:, :, 0]) < 1e-6; Z.n[-1][w, 0] = 0; Z.n[-1] /= np.maximum(np.linalg.norm(Z.n[-1], axis=2), 1e-9)[:, :, None]
            tagli = [np.interp(q, p[:, 0], x) for e in a['luci'] for q in e['x']] + ([np.interp(a['capi'][0], p[:, 0], x)] if a['capi'] else []); tagli = [int(np.abs(x - t).argmin()) for t in tagli]
            c = p + n * out[:, None]; fine = [int(np.abs(x - (x[-1] - a['punta'] * q)).argmin()) for q in ((1, .5, .18) if hi else (.8,) if not lo else ())]; fine += [len(x) - 1 - i for i in fine] if a['da'] else []; T = sfoltisci(c, max(K['tol'], .006) if not lo else .05, [*(tagli if not lo else ()), *fine]); I = sorted({int(np.linalg.norm(c - q, axis=1).argmin()) for q in T}); I = [i for i in I if not (lo and a.get('basso') == 2 and i < I[-1] and x[-1] - x[i] < .06)]
            if lo: sez = [(-sp * .7, 1), (0, .3), (0, -.7), (-sp * .7, -1)][:3 if a.get('basso') else 4]
            elif hi: sez = [(-sp + .004, 1), (-r, 1), (-r * .3, 1 - r * .3 / h), (0, 1 - r / h), (b, .0), (0, -1 + r / h), (-r * .3, -1 + r * .3 / h), (-r, -1), (-sp + .004, -1)]
            else: sez = [(-sp + .004, 1), (-r * .4, 1 - r * .2 / h), (b, .30), (b, -.30), (-r * .4, -1 + r * .2 / h), (-sp + .004, -1)]
            ic = I.index(tagli[-1]) if a['capi'] and tagli[-1] in I and not lo else None
            ti = lambda c: dict(col=c) if c is not None else dict(pm=1)
            for i, col in ((I, a['col']),) if ic is None else ((I[:ic + 1], a['col']), (I[ic:], a['capi'][1])): posa(G(i, sez), **ti(col))
            e = G(I[-1:], sez)[0]; o = e.mean(0); q = np.array([[o, e[i], e[i + 1]] for i in range(len(e) - 1)]); w = np.cross(q[0, 1] - q[0, 0], q[0, 2] - q[0, 0]) @ (c[-1] - c[-6]); not lo and Z.add(q if w > 0 else q[:, ::-1], **ti(a['capi'][1] if a['capi'] else a['col']), pez=pz)
            if a['da'] and not lo: e = G(I[:1], sez)[0]; o = e.mean(0); q = np.array([[o, e[i], e[i + 1]] for i in range(len(e) - 1)]); w = np.cross(q[0, 1] - q[0, 0], q[0, 2] - q[0, 0]) @ (c[0] - c[5]); Z.add(q if w > 0 else q[:, ::-1], **ti(a['col']), pez=pz)
            if a['fascia'] and not lo:
                fa, col, fs = a['fascia']; fh = fa / 2 / h; J = [i for i in I if x[-1] - x[i] > a['punta'] * .45 and (x[i] > a['punta'] * .45 or not a['da'])]; q = [(b - .002, fh), (b + fs, fh * .72), (b + fs, -fh * .72), (b - .002, -fh)] if hi else [(b + fs * .7, fh), (b + fs * .7, -fh)]; posa(G(J, q), liscia=30, col=col)
            for e in a['luci']:
                if lo and not e.get('lontana', 1): continue
                i0, i1 = [int(np.abs(x - np.interp(q, p[:, 0], x)).argmin()) for q in e['x']]; J = [i0, *[i for i in I if i0 < i < i1], i1]; g, su = [q / h for q in e['y']]; f = b + (a['fascia'][2] if a['fascia'] else 0) + .002
                if hi: d = .006; J2 = [int(np.abs(x - (x[i0] - d)).argmin()), *J, int(np.abs(x - (x[i1] + d)).argmin())]; posa(G(J2, [(f - .008, su + d / h), (f, su + d / h), (f, g - d / h), (f - .008, g - d / h)]), liscia=20, col=e.get('bordo', LUCIDO))
                posa(G(J, [(f + .0025, su), (f + .0025, g)]), liscia=20, pm=e.get('pm', 20), col=e.get('col', (206, 112, 26)))
            if a['rostri'] and not lo:
                e = {**dict(x=.36, largo=.05, alto=.14, sporge=.030, col=a['col'], gomma=None), **a['rostri']}; j = int(np.abs(x - np.interp(e['x'], p[:, 0], x)).argmin()); t = np.cross([0, 1., 0], n[j]); o = p[j]; w, hh, f = e['largo'] / 2, e['alto'] / 2, sp + e['sporge']; R = lambda d, k: np.array([o + n[j] * d + t * w * kx * k + [0, hh * ky * k, 0] for kx, ky in (((-1, .72), (-.6, 1), (.6, 1), (1, .72), (1, -.72), (.6, -1), (-.6, -1), (-1, -.72)) if hi else ((-1, 1), (1, 1), (1, -1), (-1, -1)))])
                g = np.array([R(.01, 1), R(f - .010, 1), R(f, .80)] if hi else [R(.01, 1), R(f, .92)]); q = np.cross(g[0, 1] - g[0, 0], g[1, 0] - g[0, 0]) @ (g[0, 0] - g[0].mean(0)); g = g if q > 0 else g[:, ::-1]; Z.rete(g, chiusa=True, liscia=40, col=e['col'], pez=pz); v = g[-1]; q = np.array([[v[0], v[i], v[i + 1]] for i in range(1, len(v) - 1)]); w = np.cross(q[0, 1] - q[0, 0], q[0, 2] - q[0, 0]) @ n[j]; Z.add(q if w > 0 else q[:, ::-1], col=e['gomma'] or e['col'], pez=pz)
    def lampeggianti(s):   # sul tetto, di traverso: vaschetta scura, due piedi, i moduli colorati ai lati e un blocco chiaro in mezzo. Sta fra i pezzi interi e non nella metà da specchiare: i due lati hanno codici diversi
        b = {**dict(z=-.30, x=.54, alta=.080, lunga=.23, luce=.018, mezzo=.09, moduli=3, col=(42, 89, 216), chiara=(214, 217, 221)), **s.T['barra_luci']}; K, X, l = s.K, b['x'], b['lunga'] / 2; hi, lo = K['minuti'], K.get('lontana')
        tetto = lambda x: float(s.S.punto(AL, [(abs(x), b['z'])])[0][1]); y0 = tetto(0) + b['luce']; h = b['alta']; v = .24 * h
        def pezzo(x0, x1, y, h, l, stretto=.62, capi=(0, 0), tappi=(1, 1), **k):   # un mattone lungo x, più stretto in alto; capi: di quanto si ritira ai due estremi
            z = np.array([(-l, 0), (-l, .45), (-l * (1 + stretto) / 2, .86), (-l * stretto, 1), (l * stretto, 1), (l * (1 + stretto) / 2, .86), (l, .45), (l, 0)] if hi else [(-l, 0), (-l, .5), (-l * stretto, 1), (l * stretto, 1), (l, .5), (l, 0)] if not lo else [(-l, 0), (-l * .8, 1), (l * .8, 1), (l, 0)])
            G = []
            for i, x in enumerate((x0, x0 + capi[0], x1 - capi[1], x1) if hi and any(capi) else (x0, x1)): f = .72 if hi and any(capi) and (i == 0 and capi[0] or i == 3 and capi[1]) else 1; G.append([(x, y + q[1] * h * (f if q[1] else 1), b['z'] + q[0] * f) for q in z])
            G = np.array(G); s.I.rete(G, chiusa=not lo, liscia=40, **k)   # da lontano senza fondo
            for g, d, t in ((G[0], -1, tappi[0]), (G[-1], 1, tappi[1])): t and s.I.add([[g[0], g[i], g[i + 1]][::d] for i in range(1, len(g) - 1)], **k)
        if not lo:
            pezzo(-X, X, y0, v, l * 1.04, .96, col=PLAST)
            for x in (-.7 * X, .7 * X): a = tetto(x) - .006; pezzo(x - .035, x + .035, a, y0 - a + .004, l * .55, 1, col=NERO)
        n = b['moduli'] if hi else 1; e = .0035 if hi else 0; m = b['mezzo']; p = (X - m) / n; ya, ha = (y0 + v, h - v) if not lo else (tetto(X), y0 + h - tetto(X))   # da lontano niente vaschetta né piedi: i moduli scendono fino al tetto, se no la barra galleggia
        if hi: pezzo(-X + .02, X - .02, ya, ha * .82, l * .84, .6, col=LUCIDO)   # l'anima scura che si vede fra un modulo e l'altro
        pezzo(-m + e, m - e, ya, ha * (.93 if hi else 1), l * .97, tappi=(hi, hi), col=b['chiara'])
        for i in range(n):
            a, c = m + i * p + e, m + (i + 1) * p - e; r = .035 if i == n - 1 else 0
            pezzo(a, c, ya, ha, l, capi=(0, r), tappi=(hi, 1), pm=4, col=b['col']); pezzo(-c, -a, ya, ha, l, capi=(r, 0), tappi=(1, hi), pm=5, col=b['col'])
    def insegna(s):   # sul tetto, di traverso: due piedi e una scatola che stringe salendo; le facce davanti e dietro sono luce (codice 2)
        b = {**dict(z=.0, x=.21, alta=.10, lunga=.13, luce=.012, col=(242, 194, 58), segni=(), scol=NERO, piede=PLAST), **s.T['insegna']}; K = s.K; hi, lo = K['minuti'], K.get('lontana'); X, l, h, z0 = b['x'], b['lunga'] / 2, b['alta'], b['z']
        tetto = lambda x: float(s.S.punto(AL, [(abs(x), z0)])[0][1]); y0 = tetto(0) + b['luce'] if not lo else tetto(X)
        if lo: h += tetto(0) + b['luce'] - y0
        prof = [(-1, 0), (-1, .14), (-.62, .90), (-.48, 1), (.48, 1), (.62, .90), (1, .14), (1, 0)] if hi else [(-1, 0), (-.56, 1), (.56, 1), (1, 0)]
        G = np.array([[(x, y0 + v * h * a, z0 + u * l * a) for u, v in prof] for x, a in (((-X, .90), (-X + .014, 1), (X - .014, 1), (X, .90)) if hi else ((-X, 1), (X, 1)))]); s.I.rete(G, liscia=40, pm=2, col=b['col'])
        for g, d in ((G[0], -1), (G[-1], 1)): s.I.add([[g[0], g[i], g[i + 1]][::d] for i in range(1, len(g) - 1)], pm=2, col=b['col'])
        if lo: return
        for x in (-.62 * X, .62 * X): a = tetto(x) - .006; q = np.array([[(x + u * .030, y, z0 + v * l * .7) for u, v in ((-1, -1), (-1, 1), (1, 1), (1, -1))] for y in (a, y0 + .002)]); s.I.rete(q, chiusa=True, liscia=10, col=b['piede'])
        q = [(-X + .02, z0 - l * .92), (-X + .02, z0 + l * .92), (X - .02, z0 + l * .92), (X - .02, z0 - l * .92)]; s.I.quad(*[(x, y0 + .001, z) for x, z in q][::-1], col=b['piede'])   # il fondo
        (u0, v0), (u1, v1) = [(prof[i][0], prof[i][1]) for i in ((-2, -3) if hi else (-1, -2))]; n = np.array([0, (u0 - u1) * l, (v1 - v0) * h]); n /= np.linalg.norm(n)
        for lato in (1, -1):
            f = lambda u, v: np.array([u * X * .93 * lato, y0 + (v0 + (v1 - v0) * (.04 + .92 * v)) * h, z0 + (u0 + (u1 - u0) * (.04 + .92 * v)) * l * lato]) + n * [1, 1, lato] * .0018
            for a, c, e, g, w in b['segni']:
                P, Q = f(a, c), f(e, g); t = (Q - P) / np.linalg.norm(Q - P); m = np.cross(n * [1, 1, lato], t) * w / 2; s.I.quad(P + m, P - m, Q - m, Q + m, col=b['scol'])
    def asta(s, Z, P0, r, **k):   # tubetto a sezione triangolare lungo i punti
        P0 = np.asarray(P0, float); G = []
        for i, p in enumerate(P0): t = P0[min(i + 1, len(P0) - 1)] - P0[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.cross(t, [0, 1, 0]) if abs(t[1]) < .9 else np.cross(t, [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(a, t); rr = r[i] if hasattr(r, '__len__') else r; G.append([p + (a * math.cos(q) + b * math.sin(q)) * rr for q in (math.pi / 2, math.pi / 2 + 2.1, math.pi / 2 - 2.1)])
        Z.rete(np.array(G)[::-1], chiusa=True, liscia=10, **k)
    def minuti(s):
        S, T, P = s.S, s.T, s.P; F = S.F
        def suv(x, d, h): S = s.SV; p = S.punto(AL, [(x, F - d - T['vetro_curva'] * (x / P['W'])**2)]); return (p + S.normale(p) * h)[0]
        d0 = P['dA'] + .02
        for xp, x0, x1, dd in T.get('tergicristalli', ((.50, .60, -.02, .075), (-.10, -.04, -.60, .070))):   # perno, spazzola da x0 a x1
            sp = [suv(x, d0 + dd + .035 * abs(x - xp), .012) for x in np.linspace(x0, x1, 5)]; s.asta(s.I, sp, .008, col=NERO); m = sp[2]; s.asta(s.I, [suv(xp, d0 + .0, .012), suv((xp + (x0 + x1) / 2) / 2, d0 + dd * .55, .024), m + np.array([0, .008, 0])], .010, col=NERO)
        def die(x, y, h): q = S.punto(RE, [(x, y)]); return (q + S.normale(q) * h)[0]
        if T.get('tergilunotto'): t = dict(T['tergilunotto']); t['y'] = s.q(t['y']); sp = [die(x, t['y'] + t['su'] * x, .012) for x in np.linspace(0, t['l'], 4)]; s.asta(s.I, sp, .008, col=NERO, pez=8); s.asta(s.I, [die(0, t['y'] - .035, .004), die(0, t['y'] - .02, .022), sp[1] + np.array([0, .004, -.004])], .011, col=NERO, pez=8)
        if isinstance(T.get('antenna'), dict): z = T['antenna']['z']; col = T['antenna'].get('col'); G = [[(x, float(S.sopra(0, z + d)) + h, z + d) for x, h in ((-w, -.003), (-w * .45, a * .62), (0, a), (w * .45, a * .62), (w, -.003))] for d, w, a in ((.085, .006, 0), (.04, .019, .017), (-.01, .022, .036), (-.055, .019, .058), (-.075, .012, .060), (-.082, .008, 0))]; s.I.rete(np.array(G), liscia=50, **(dict(pm=1) if col is None else dict(col=col)))
        elif T.get('antenna') is not None: z = T['antenna']; p = S.punto(AL, [(0, z)])[0]; s.asta(s.I, [p + [0, -.004, .03], p + [0, .022, 0], p + [0, .11, -.11]], [.016, .009, .003], col=NERO)
        s.scarichi()
        for x in T.get('alette', ()):   # lame verticali sotto il paraurti dietro
            for k in (x, -x):
                y0, y1 = s.yb - .012, s.q(T['alette_su']); q = S.punto(RE, [(k, y1), (k, (y0 + y1) / 2), (k, s.yb + .004)]); o = [q[0] + [0, 0, .02], q[1] + [0, 0, -.012], q[2] + [0, 0, -.004], q[2] + [0, -.016, .16]]; h = np.array([.004, 0, 0]); A, B = [p + h for p in o], [p - h for p in o]
                s.I.add([[A[0], A[1], A[2]], [A[0], A[2], A[3]], [B[0], B[2], B[1]], [B[0], B[3], B[2]]], col=ALETTA); s.I.rete(np.stack([B, A], 1), col=ALETTA, liscia=10)
        if not T.get('sportellino'): return
        z, y, r = T['sportellino']; y = s.q(y); a = np.linspace(0, 2 * math.pi, 41); u = lambda k: S.punto(FI, np.stack([z + (r + k) * np.sign(np.cos(a)) * np.abs(np.cos(a))**.6, y + (r + k) * np.sign(np.sin(a)) * np.abs(np.sin(a))**.6], 1)); A, B = [s.posa(u(k), .0016) * [-1, 1, 1] for k in (0, .005)]; s.I.rete(np.stack([B, A]), liscia=60, col=FUGA)
    def scarichi(s, n=12):   # terminali: tubo e bocca scura. Nel modello vicino solo quelli con `vicina`, più semplici e senza l'incavo
        S, T, F, hi = s.S, s.T, s.S.F, s.K['minuti']
        for e in T.get('scarico') or ():
            if not hi and not e.get('vicina'): continue
            a = np.arange(n) / n * 2 * math.pi; r, x, y, z = e['r'], e['x'], s.q(e['y']), -F + e['z']; ov = e.get('ovale', 1); giu = e.get('giu', 0); C = lambda k, dz: np.stack([x + r * ov * k * np.cos(a), y + r * k * np.sin(a) + giu * dz, 0 * a + z + dz - giu * r * k * np.sin(a)], 1)
            if hi and not e.get('libero'): fa = next((q.get('giu', 0) for q in T['coda_ap'] if q.get('q', q.get('curva', ((0, 0, 9),)))[-1][2] < .2), 0); fa = e.get('fondo', fa); w = S.punto(RE, np.stack([x + (r * ov + .014) * np.cos(a), y + (r + .012) * np.sin(a)], 1)); w = w + S.normale(w) * (.003 - fa); wo = w.mean(0)   # l'incavo: un'ombra nella fascia attorno al tubo
            for sx in ((1, -1) if e.get('doppio') else (1,)) if hi and not e.get('libero') else (): m = [sx, 1, 1]; s.I.add([[wo * m, w[i] * m, w[(i + 1) % n] * m][::1 if sx < 0 else -1] for i in range(n)], col=(9, 9, 10), buio=.3)
            for sx in ((1, -1) if e.get('doppio') else (1,)): G = [C(k, d) * [sx, 1, 1] for k, d in ((1, .14), (1, .0), (.82, .0))]; G = np.array(G); s.I.rete(G[:, ::-1] if sx > 0 else G, chiusa=True, liscia=30, col=METALLO if e.get('doppio') else (148, 150, 154), buio=np.array(1.)); q = C(.83, .012) * [sx, 1, 1]; s.I.add([[q[0], q[i], q[i + 1]][::-1 if sx > 0 else 1] for i in range(1, n - 1)], col=NERO, buio=.4)
    def posa(s, P, h):   # punti del fianco appoggiati (h sopra) ai triangoli della falda e non alla pelle vera, che fra un punto e l'altro sta qualche millimetro più in fuori: un segno sottile affondava a tratti
        f = s.f_fia; T = f.P3[f.f]; q = f.uv[f.f]; out = P.copy()
        for i, p in enumerate(P):
            x = p[[2, 1]]; a, b, c = q[:, 0], q[:, 1], q[:, 2]; d = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); d = np.where(np.abs(d) < 1e-12, 1e-12, d); v = ((x[0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (x[1] - a[:, 1]) * (c[:, 0] - a[:, 0])) / d; w = ((b[:, 0] - a[:, 0]) * (x[1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (x[0] - a[:, 0])) / d; m = np.minimum(np.minimum(v, w), 1 - v - w); j = int(np.argmax(m))
            if m[j] > -1e-6: out[i] = T[j][0] + (T[j][1] - T[j][0]) * v[j] + (T[j][2] - T[j][0]) * w[j]
        return out + s.S.normale(P) * h
    def estrattore(s, f):   # la bocca bassa della coda, profonda, con le pinne in piedi che spuntano appena. q: contorno; giu: quanto è fonda (dritta in avanti); pinne: le loro x (0: quella in mezzo); fuori: quanto sporgono
        e = {**dict(giu=.12, fuori=.012, col=NERO, pinne=(), spessa=.012, pcol=PLAST), **s.T['estrattore']}; K = s.K
        if K.get('lontana'): f.regione(s.giro(e['q'], s.VC), col=e['col']); return
        q = s.giro(e['q'], s.VC); f.regione(q, col=e['col'], giu=e['giu'], dir=(0, 0, 1), buio=lambda P, y=(q[:, 1].min(), q[:, 1].max()): .9 - .6 * np.clip((P[..., 1] - y[0]) / (y[1] - y[0]), 0, 1), muro=dict(col=e['col'], buio=.5))
        yy = np.linspace(q[:, 1].min(), q[:, 1].max(), 60)
        for x in e['pinne'][::1 if K['minuti'] else 2]:
            m = dentro(np.stack([yy * 0 + x + 1e-4, yy + 1e-5], 1), q[:, :2])
            if not m.any(): continue
            b, a = yy[m].min() + .002, yy[m].max() - .004; w = e['spessa'] / 2 * (1 if K['minuti'] else 1.5); p = s.S.punto(RE, [(x, b), (x, (a + b) / 2), (x, a)]); o = p - [0, 0, e['fuori']]; i = p + [0, 0, e['giu'] - .004]; o[0][2] += .5 * e['fuori']
            for sx in ((1, -1) if x > 1e-6 else (1,)):
                m_ = [sx, 1, 1]; A, B = (o + [w, 0, 0]) * m_, (o - [w, 0, 0]) * m_; Ai, Bi = (i + [w, 0, 0]) * m_, (i - [w, 0, 0]) * m_; r = 1 if sx > 0 else -1
                for G in (np.stack([Ai, A], 1), np.stack([A, B], 1), np.stack([B, Bi], 1)): s.I.rete(G[:, ::r], liscia=10, col=e['pcol'], pez=7)
    def ala_alta(s, a):   # un'ala staccata: pala, montanti, paratie. y, z: quota e fondo della pala in mezzo; x: mezza apertura; corda, spessa; inclina: gradi; cala: quanto scende ai lati; montanti: x dei sostegni; paratie: alte
        a = {**dict(corda=.24, spessa=.022, inclina=6, cala=0., montanti=(.45,), paratie=.0, col=None, mcol=NERO, largo_m=.022), **a}; hi = s.K['minuti']; lont = s.K.get('lontana'); c = dict(pm=1) if a['col'] is None else dict(pm=0, col=a['col']); pz = a.get('pezzo', 8 if not s.do or s.cp is not None else 0); k = a['corda']; t = a['spessa']; i = math.radians(a['inclina']); y0, z0 = s.q(a['y']), a['z']
        P = [(0, 0), (k * .10, t * .55), (k * .40, t * .75), (k, t * .30), (k, 0), (k * .40, -t * .30), (k * .12, -t * .42)] if hi else [(0, 0), (k * .3, t * .75), (k, t * .2), (k * .35, -t * .35)]; sez = [(p * math.cos(i) - q * math.sin(i), p * math.sin(i) + q * math.cos(i)) for p, q in P]   # (dal davanti all'indietro, in su): il filo dietro sta più alto
        X = np.linspace(0, a['x'], (6 if a['cala'] else 3) if hi else 2); G = [[(x, y0 + q - a['cala'] * (x / a['x'])**2.5, z0 - p) for p, q in sez] for x in X]; s.A.rete(np.array(G)[::-1], chiusa=True, liscia=45, pez=pz, **c)
        g = np.array(G[-1]); s.A.add([[g[0], g[j + 1], g[j]] for j in range(1, len(g) - 1)], pez=pz, **c)
        if a['paratie']:
            h = a['paratie']; w = .008; q = [(-.03, -h * .55), (k + .03, -h * .45), (k + .03, h * .55), (.02, h * .35)]; A, B = [np.array([(a['x'] + e, y0 - a['cala'] + v, z0 - u) for u, v in q]) for e in (w, -w)]; s.A.quad(*A, pez=pz, **c); s.A.quad(*B[::-1], pez=pz, **c)
            if not lont: s.A.rete(np.stack([B, A]), chiusa=True, liscia=10, pez=pz, **c)
        for x in a['montanti']:
            w = a['largo_m'] / 2; z1 = z0 - k * a.get('sotto', .45); zz = [z1 + .055, z1 - .045]; giu = [float(s.S.punto(AL, [(x, z)])[0][1]) - .012 for z in zz]; su = [y0 + float(np.interp(z0 - z, [p for p, _ in sez[:4 if hi else 3]], [q for _, q in sez[:4 if hi else 3]])) - t * .5 - a['cala'] * (x / a['x'])**2.5 for z in zz]
            A, B = [np.array([(x + e, giu[0], zz[0]), (x + e * (not lont), giu[1], zz[1]), (x + e * (not lont), su[1], zz[1]), (x + e, su[0], zz[0])]) for e in ((w, -w) if not lont else (.016, -.016))]   # da lontano un cuneo con lo spigolo dietro: due facce, che si vedono di fianco e da dietro
            s.A.quad(*A, pez=pz, col=a['mcol']); s.A.quad(*B[::-1], pez=pz, col=a['mcol']); lont or s.A.rete(np.stack([B, A]), chiusa=True, liscia=10, pez=pz, col=a['mcol'])
    def pinna(s, a):   # una lama in piedi per il lungo, che nasce dalla pelle: filo [(z, y[, z al piede])...] il suo orlo alto, dal davanti all'indietro; x: 0 una sola in mezzo, se no una per parte. È lamiera della scocca, non alettone: segue il pezzo su cui sta (pezzo) e resta quando l'officina cambia l'ala
        a = {**dict(x=0., spessa=.030, col=None), **a}; c = dict(pm=1) if a['col'] is None else dict(pm=0, col=a['col']); w = a['spessa'] / 2; G = []; pz = a.get('pezzo', 8 if not s.do or s.cp is not None else 0); lati = (1,) if a['x'] < 1e-6 else (1, -1)
        F = np.array([(p[0], s.q(p[1]), p[2] if len(p) > 2 else p[0]) for p in a['filo']]); F = F if not s.K.get('lontana') or len(F) < 4 else F[sorted({0, int(F[:, 1].argmax()) // 2, int(F[:, 1].argmax()), len(F) - 1})]
        for sx in lati:
            piede = s.S.punto(AL, np.stack([F[:, 0] * 0 + a['x'] + sx * w, F[:, 2]], 1)) - [0, .012, 0]; orlo = np.stack([F[:, 0] * 0 + a['x'] + sx * (w * .25 if a['x'] else 0), F[:, 1], F[:, 0]], 1); g = np.stack([piede, orlo], 1)[::-sx]; s.Z.rete(g, liscia=25, pez=pz, **c); G.append((piede, orlo))
        (p, o), (q, u) = G[0], G[-1] if len(G) > 1 else (G[0][0] * [0, 1, 1], G[0][1]); s.Z.add([[p[-1], q[-1], o[-1]]] + ([[o[-1], q[-1], u[-1]]] if len(G) > 1 else []), pez=pz, buio=.9, **c)
        if len(G) > 1: s.Z.rete(np.stack([o, u], 1)[::-1], liscia=25, pez=pz, **c)
    def codino(s, a):   # una lama bassa lungo lo spigolo della coda (o su qualunque linea di traverso: z): x mezza apertura, lungo quanto sporge oltre lo spigolo, alto quanto sale, largo quanto entra sul dorso
        a = {**dict(lungo=.03, alto=.03, largo=.10, col=None, spessa=.012), **a}; hi = s.K['minuti']; X = np.linspace(0, 1, 7 if hi else 4 if s.K['fuga'] else 2); X = a['x'] * (np.sin(X * math.pi / 2) if a.get('punta') else X); G = []; c = dict(pm=1) if a['col'] is None else dict(pm=0, col=a['col']); d = s.fc if a.get('z') is None else np.array([[0, 0, a['z']], [1.2, 0, a['z']]])
        for x in X:
            u = x / a['x']; z = float(np.interp(x, d[:, 0], d[:, 2])); k = 1 - .8 * u**6 if not a.get('punta') else 1 - .98 * u**4; p = s.S.punto(AL, [(x, z + a['largo'] * (.4 + .6 * k if not a.get('punta') else .16 + .84 * k)), (x, z + .012)]); y = float(p[1][1]) + a['alto'] * k; zz = z - a['lungo'] * k; b = s.S.punto(RE, [(x, float(p[1][1]) - .030)])[0] if a.get('z') is None else p[1]
            G.append([p[0] - [0, .003, 0], (x, (p[0][1] + y) / 2 + .1 * a['alto'] * k, (p[0][2] + zz) / 2), (x, y, zz + .006), (x, y - a['spessa'] * (k if a.get('punta') else 1), zz), (x, b[1] + .004, b[2] + .026) if a.get('z') is None else (x, b[1] - .002, b[2] + .004)])   # l'orlo di sotto finisce ben dentro la coda: così la taglia netto
        G = np.array(G); G = G if not s.K.get('lontana') else G[:, [0, 2, 4]]; s.A.rete(G[::-1], liscia=38, pez=a.get('pezzo', 8 if s.cp is not None else 7), **c); e = G[-1]; s.A.add([[e[0], e[i + 1], e[i]] for i in range(1, len(e) - 1)], pez=a.get('pezzo', 8 if s.cp is not None else 7), **c)
        for n in s.A.n[-2:-1]: n[np.abs(s.A.p[-2][:, :, 0]) < 1e-6, 0] = 0
    def alettone(s, a):   # prolunga il tetto oltre il lunotto; sotto l'orlo resta la terza luce di stop
        S, T, K = s.S, s.T, s.K; hi = K['minuti']; X = np.linspace(0, a['x'], 8 if hi else 4 if K['fuga'] else 2); G = []; zt = T['tetto_fine']
        for x in X:
            u = x / a['x']; k = 1 - .30 * u**4; z0 = zt + a['davanti']; z1 = zt - a['lungo'] * k + .02 * u**2; y0 = float(S.punto(AL, [(x, z0)])[0][1]); y1 = float(S.punto(AL, [(x, zt + .02)])[0][1]) - a['scende'] - .02 * u**4; h = a['h'] * (1 - .35 * u**4)
            yb = y1 - h; pr = S.punto(RE, [(x, min(yb - .012, s.q(a.get('sotto', 1.33))))])[0]
            G.append([(x, y0 + .001, z0), (x, y0 * .45 + y1 * .55 + a['h'] * .35, z0 * .5 + z1 * .5), (x, y1, z1 + .012), (x, y1 - h * .35, z1), (x, yb, z1 + .012), tuple(pr + [0, 0, .004])])
        c = dict(pm=a.get('pm', 1)) if 'col' not in a else dict(pm=0, col=a['col'])   # pm=15: del colore del tetto
        if K.get('lontana'): return s.A.rete(np.array(G)[::-1, [0, 3, 5]], liscia=38, pez=8, **c)
        G = np.array(G); s.A.rete(G[::-1], liscia=38, pez=8, **c); e = G[-1]; o = e.mean(0); s.A.add([[o, e[i + 1], e[i]] for i in range(5)] + [[o, e[0], e[5]]], pez=8, buio=.9, **c)
        if a.get('stop'):   # terza luce di stop nel labbro
            g = np.array([[np.interp(x, X, G[:, i, j]) for j in range(3)] for x in np.linspace(0, a['stop'], 3) for i in (3, 4)]).reshape(3, 2, 3); A, B = g[:, 0] * .84 + g[:, 1] * .16, g[:, 0] * .12 + g[:, 1] * .88; g = np.stack([B, A], 1) - [0, 0, .003]; s.A.rete(g if hi else g[::2], pm=3, col=(150, 12, 18), pez=8)
        for i in range(len(s.A.p)):
            p = s.A.p[i]; n = s.A.n[i]; q = np.abs(p[:, :, 0]) < 1e-6; n[q, 0] = 0
    # ---- tabella dell'altezza interna: la prima lamiera o vetro sopra ogni punto, e il bordo del tetto
    def altezza(s, F):
        S, P = s.S, s.P; f = P['L'] / 2; dx = dz = .05; nx = int(P['W'] / dx) + 2; nz = int(round(P['L'] / dz)) + 1; X = np.arange(nx) * dx; Zz = -f + np.arange(nz) * dz; g = np.stack(np.meshgrid(X, Zz), -1).reshape(-1, 2)
        y = S.punto(AL, g, vuoto=True)[:, 1]; y = np.where(dentro(g, s.hd[:, [0, 2]] + [[-1e-3, 0]]), np.nan, y) if s.ap else y; v = dentro(g, unisci(s.cv, s.pi, s.vs[::-1])[:, [0, 2]] + [[-1e-3, 0]]) if s.ap else g[:, 0] < -9; y[v] = s.SV.punto(AL, g[v])[:, 1] if v.any() else 0   # senza tetto: niente sopra i sedili, il vetro dov'è il parabrezza
        if S.pick: k = s.pick; m = (g[:, 1] < (S.pick['chiude'] + .03 if 'letto' in S.pick else k['z1'] + .026)) & np.isnan(y); y[m] = np.where((np.abs(g[m, 0]) < k['X'] - k['sp'] / 2) & (g[m, 1] < k['z1'] - k['sp'] / 2) & (g[m, 1] > k['z0'] + k['sp'] / 2), k['y0'], k['y1']) + .012   # il cassone: il piano, e l'orlo delle sponde
        if S.pick and 'letto' in S.pick: sopra(s.pick, g, y)
        lam = np.where(np.abs(g[:, 0]) < .55, .012, .008); H = np.where(np.isnan(y), 0, np.round((y - lam) * 1000)).astype('<u2'); B = np.zeros((nz, 2), '<u2'); m = Curva(s.T['montante'], .05)
        for i, z in enumerate(Zz):
            if s.T['tetto_fine'] - .02 <= z <= s.mo2[0][2]: p = s.bordo([z], m([z]))[0]; B[i] = round(p[0] * 1000), round((p[1] - .012) * 1000)
        return dict(x0=0, dx=dx, nx=nx, z0=round(-f, 4), dz=dz, nz=nz, h=F.put(H), b=F.put(B))
    # ---- punti di attacco delle elaborazioni, presi dalla lamiera
    def att(s):
        S, P, T, F = s.S, s.P, s.T, s.S.F; r3 = lambda v: [round(float(q), 3) for q in v]; la, de = due(T['larga_ruota']), due(T['ruota_dentro']); ru = lambda z, i: dict(x=round(P['W'] - de[i], 3), y=P['wr'], z=round(z, 3), r=P['wr'], larg=la[i], arco=round(S.arco, 3))
        zt = T['tetto_fine'] + .04 if not s.do else float(s.df[0][2]) + .16; p = S.punto(AL, [(.42, zt)]); n = S.normale(p)[0]
        while not s.do and n[2] < -.40 * n[1] and zt < T['tetto_fine'] + .30: zt += .01; p = S.punto(AL, [(.42, zt)]); n = S.normale(p)[0]   # dove il tetto già gira verso la coda i piedi di un alettone non si posano: più avanti
        c = S.punto(RE, [(0, s.q(T['targa_post']['y']))])[0] if not S.pick else s.targa_p; d = T['targa_ant'] and S.punto(DA, [(0, s.q(T['targa_ant'][0]))])[0]; fan = s.fn1.mean(0) if T.get('fanale') else s.fanali_[0]; y0 = s.q(T['porta']['y']); z = np.linspace(s.telai[-1][4], s.zf, 40); ala = next((a for a in s.ali() if a.get('tipo', 'tetto') == 'tetto'), None) or dict(x=round(P['W'] * (.63 if not s.do else .84), 3)); sca = T.get('scarico') or (); sco = T.get('scarico_comprato'); sca = [dict(e, z=F - .035 + min(float(S.punto(RE, [(abs(e['x']) + a, s.q(e['y']) + b)])[0][2]) for a, b in ((0, 0), (.045, 0), (-.045, 0), (0, .045)))) for e in sco] if sco else sca; yt = float(s.up(z).max()); co = S.punto(AL, [(0, F - P['dA'] - .0)])[0]
        mi = S.punto(FI, [(0, s.q(.24))], vuoto=True)[0]; mi = mi if mi[0] == mi[0] else S.punto(FI, [(S.zp + S.arco + .10, s.yb + .06)])[0]   # cabine corte e alte da terra: a metà macchina lì sotto non c'è lamiera
        return dict(ruote=dict(ant=ru(S.za, 0), post=ru(-F + P['ra'], 1), su=.05, giu=.09, cerchio=T['ruota'], diam=round(2 * P['wr'] * CERCHI[T['ruota']]['misure']['quota'], 3)), terra=P['y0'], ala=[dict(id='tetto' if not s.do else 'coda', p=r3(p[0]), n=r3(n), largo=round(2 * ala['x'], 2), corda=.24, serie='roof' if not s.do else 'deck')], **{q: T[k] for k, q in (('posti', 'posti'), ('motore', 'motore_dove')) if k in T}, **(dict(specchio_uno=1) if T['specchio'].get('uno') else {}), **(dict(aperta=dict(z0=round(float(s.hd[:, 2].min()), 3), z1=round(float(s.hd[:, 2].max()), 3), x=round(float(s.hd[:, 0].max()), 3))) if s.ap else {}),
            min=dict(z0=round(S.zp + S.arco + .03, 3), z1=round(S.za - S.arco - .03, 3), x=r3(mi)[0] if not P.get('cargo') else round(P['W'] - .03, 3), y=round(s.yb, 3), h=.09), sca=[dict(p=r3([e['x'] * k, s.q(e['y']), -F + e['z']]), dir=[0, 0, -1], r=e['r'], forma='tondo' if e.get('ovale', 1) == 1 else 'ovale', solo=len(sca) == 1 and not e.get('doppio')) for e in sca for k in ((1, -1) if e.get('doppio') else (1,))],
            neon=dict(L=round(P['L'] - .12, 2), W=round(P['W'] * 2 - .13, 2), y=round(s.yb - .01, 3)), targa=dict(**(dict(ant=dict(p=r3(d), n=[0, 0, 1], w=.52)) if T['targa_ant'] else {}), post=dict(p=r3(c), n=[0, 0, -1], w=.52)), luci=dict(fari=[r3(s.fari_[0])], fanali=[r3(fan)], stop3=r3(S.punto(RE, [(0, s.q(T['lunotto'][0][2] - .012 if T.get('lunotto') else T['portellone'][0][2]) if not s.do else float(s.df[0][1]) - .03)])[0])),
            pezzi=dict(**({} if T.get('cofano_chiuso') else dict(cofano=dict(z0=round(float(s.ce[0][2]), 3), z1=round(float(s.fd[-1][2]), 3), y=round(float(s.fd[-1][1]), 3), cern='dietro'))), **(dict(baule=s.sponda_) if s.sponda_ else {} if S.pick else dict(baule=s.att_baule())), porte=[dict(z=[t[4], t[5]], y=[round(y0, 3), round(yt, 3)], tipo='cerniera') for t in s.telai]), motore=[0, round(float(co[1]) - .25, 2), round(S.za - .05, 2)] if T.get('motore', 'ant') in ('ant', 'ele') else [0, round(float(S.sopra(0, S.zp + .25)) - .15, 2), round(S.zp + .25, 2)], presa=None)
    def att_cardine(s):   # se si apre di lato: dove sta il cardine; coi due battenti, quello di sinistra (l'altro è il suo specchio)
        k = s.cardine(); p = s.po[len(s.po) // 2]
        return dict(battenti=[round(float(p[0]), 3), round(float(p[2]), 3)]) if s.T.get('battenti') else dict(lato=[round(k * float(p[0]), 3), round(float(p[2]), 3)]) if k else {}
    def att_baule(s):   # il pezzo 8: dove comincia (la cerniera sta davanti in alto) e fin dove scende
        if s.T.get('coda_sportello'): c = s.lin(s.T['coda_sportello'], s.VC); return dict(z0=round(float(-s.S.F + .02), 3), z1=round(float(c[0][2]) + .03, 3), y=round(float(c[:, 1].min()), 3), alto=round(float(c[:, 1].max()), 3))
        if not s.do: return dict(z0=round(float(-s.S.F + .02), 3), z1=round(s.T['tetto_fine'], 3), y=round(s.q(s.T['portellone_giu'][-1][2]), 3), alto=round(float(s.tf[0][1]), 3), **s.att_cardine())
        c = s.lin(s.T['coperchio'], AL); return dict(z0=round(float(c[:, 2].min()), 3), z1=round(float(c[0][2]), 3), y=round(float(s.gi[-1][1] if len(s.gi) > 1 else c[:, 1].min()), 3), alto=round(float(c[0][1]), 3))


# ---- forme e ruote: ognuna si costruisce da sola in un File suo, così si fanno in processi paralleli; poi si uniscono sempre nello stesso ordine
def ruota_cotta(k, l, r, larg, quota, **_):
    Z = ruota(k, l, r, larg, quota)
    if l != 'lontana': buio([(Z, 0)], strada=False, lungo=.10, forza=.7)
    return Z
def una_ruota(k):   # le voci senza dati, e a parte ogni livello nel suo File: {livello: (File, descrizione)}. La pinza sta con la guidata
    m = {**dict(r=.31, larg=.205, quota=.66, pinza=(74, 76, 80)), **CERCHI[k].get('misure', {})}; L = {}
    for l in LIVELLI: F = File(); L[l] = F, dict(livelli={l: blocco(F, ruota_cotta(k, l, **m))}, **(dict(pinza=blocco(F, pinza(m['r'], m['larg'], m['quota'], m['pinza']))) if l == 'guidata' else {}))
    return dict(r=m['r'], larg=m['larg'], scala=SCALA), L, []
def fai(P, T, livello, cotto=True):   # un livello completo: carrozzeria, abitacolo, buio
    A = Auto(P, T, livello); hi = livello == 'guidata'
    if livello != 'lontana': abitacolo(P, A.Z, A.I, hi, larga=round((T.get('cassone') or {}).get('cabina', P['W']) - .125, 4), posti=T.get('posti', 5), file=T.get('file_posti', ()), aperta=bool(A.ap), colori=T.get('interni'), pareti=(T.get('cassone') or {}).get('pareti'), pelle=lambda x, z: float(A.S.sopra(x, z)), fianco=lambda y, z: float(A.S.largo(y, z)))
    if cotto:
        R = Zuppa()
        for z, l, d in zip((A.S.za, -A.S.F + P['ra']), due(T['larga_ruota']), due(T['ruota_dentro'])): W = ruota(T['ruota'], 'vicina', P['wr'], l, CERCHI[T['ruota']]['misure']['quota']); W.sposta(lambda p: p + np.array([P['W'] - d, P['wr'], z])); R.unisci(W)
        buio([(A.Z, 1), (A.I, 0), (A.A, 1)], ombra=[(R, 1)], lungo=.5, forza=.72, **(dict(dentro_min=.72) if A.ap else {}))   # senza tetto dentro c'è il cielo
    A.Z.unisci(A.M); return A
def una_forma(k):   # come una_ruota; l'altezza interna sta con la lontana, che c'è sempre. In fondo quello che c'è da dire a chi costruisce
    P, T = SHAPES[k], TRATTI[k]; L = {}; detto = []; avvisi = []; Passo.scala = SCALA if P['L'] < 6.5 else 2 * SCALA   # js/auto.js legge il passo di ogni forma
    for l in LIVELLI:
        A = fai(P, T, l); F = File(); avvisi += A.avvisi; B = A if l == 'guidata' else B
        L[l] = F, dict(livelli={l: dict(corpo=coppia(F, A.Z, A.I), parti=dict(ala=coppia(F, A.A, None), **({'lenti': coppia(F, A.V, None, tutto_vetro=True)} if len(A.V) else {})))}); detto.append(f"{k} {l}: {2 * (len(A.Z) + len(A.A) + len(A.V)) + len(A.I)} triangoli (corpo {len(A.Z) * 2}, interi {len(A.I)}, alettone {len(A.A) * 2}, lenti {len(A.V) * 2})")
    F, J = L['lontana']; J['altezza'] = B.altezza(F); return dict(P=P, impronta=impronta(P), scala=Passo.scala, ruota=T['ruota'], att=B.att()), L, detto + [f'  avviso {k}: {t}' for t in avvisi]
def nome_memoria(che, k):   # cambia se cambiano la ricetta (tools/auto*.py), la tabella della forma o la sua ruota
    d = repr((SHAPES[k], TRATTI[k], CERCHI[TRATTI[k]['ruota']]) if che == 'forma' else CERCHI[k]); L = sorted(glob.glob(os.path.join(QUI, 'auto*.py'))) + (sorted(glob.glob(os.path.join(QUI, 'forme', '*.py'))) if ' at 0x' in d else [])   # una funzione nella tabella non si legge: allora contano tutti i file
    return f"{che}_{k}_{hashlib.sha1((d + ''.join(open(f).read() for f in L)).encode()).hexdigest()[:16]}"
def lavoro(che, k, extra, memoria=None):   # una forma o una ruota in un processo suo (bpy non sopporta i processi figli di multiprocessing): il risultato passa per un file provvisorio, o per la cartella `memoria`, dove si ritrova la volta dopo
    m = memoria and os.path.join(memoria, nome_memoria(che, k))
    if m and os.path.exists(m): return pickle.load(open(m, 'rb'))
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, 'pezzo'); q = subprocess.run([sys.executable, os.path.abspath(__file__), f, '--pezzo', f'{che}:{k}', *[a for e in extra for a in ('--forme', e)]], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        if q.returncode: raise SystemExit(f'{che} {k} non riesce:\n{q.stdout[-3000:]}')
        if m: os.makedirs(memoria, exist_ok=True); shutil.copyfile(f, m + '.tmp'); os.replace(m + '.tmp', m)
        return pickle.load(open(f, 'rb'))
def esporta(out=OUT, solo=None, processi=2, extra=(), memoria=None):
    raccogli(extra); forme = list(SHAPES) if not solo else solo; manca = [k for k in forme if k not in SHAPES]
    if manca: sys.exit(f"forme sconosciute: {' '.join(manca)}. Ci sono: {' '.join(SHAPES)}")
    ruote = list(CERCHI) if not solo else list(dict.fromkeys(TRATTI[k]['ruota'] for k in forme)); L = [('forma', k, extra) for k in forme] + [('ruota', k, extra) for k in ruote]; R = {'forma': {}, 'ruota': {}}
    with ThreadPoolExecutor(max(1, processi)) as pool:
        for (che, k, _), (q, pezzi, detto) in zip(L, pool.map(lambda t: lavoro(*t, memoria), L)): R[che][k] = q, pezzi; detto and print('\n'.join(detto), flush=True)
    impacca(out, R['forma'], R['ruota'], bool(solo))
if __name__ == '__main__':
    a = argparse.ArgumentParser(description='Costruisce le auto disegnate.'); a.add_argument('uscita', nargs='?', help='file da scrivere (senza: data/auto.bin e data/auto/)'); a.add_argument('--solo', help='solo queste forme, separate da virgole: tutto in un file di prova'); a.add_argument('--processi', type=int, default=2)
    a.add_argument('--forme', action='append', default=[], help='un file di forme in più, fuori da tools/forme (per provare)'); a.add_argument('--memoria', help='una cartella fuori dal repository dove tenere le forme già costruite: si rifanno solo quelle con la tabella cambiata (o tutte, se cambia la ricetta)'); a.add_argument('--pezzo', help=argparse.SUPPRESS); a = a.parse_args(); extra = tuple(os.path.abspath(f) for f in a.forme)
    if a.pezzo:
        raccogli(extra); che, k = a.pezzo.split(':')
        try: q = una_ruota(k) if che == 'ruota' else una_forma(k)
        except Exception as e: sys.exit(f'{type(e).__name__}: {e}\n  in ' + ' < '.join(f'{t.name} (riga {t.lineno} di {os.path.basename(t.filename)})' for t in reversed(traceback.extract_tb(e.__traceback__))))
        pickle.dump(q, open(a.uscita, 'wb')); sys.exit()
    if a.solo and not a.uscita: sys.exit('con --solo serve il file di prova da scrivere: python tools/auto.py --solo citycar /cartella/prova.bin')
    esporta(a.uscita or OUT, a.solo.split(',') if a.solo else None, a.processi, extra, a.memoria)
