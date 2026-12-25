# Scocca `furgoncino`: muso corto e subito la scatola, tetto alto e piatto, coda in piedi. Qui la furgonetta cieca (Zecchino Bottega); la versione coi finestrini parte dagli stessi tratti:
# toglie `panel` da SHAPES, da fianco_ap i riquadri stampati (STAMPI) e da coda_ap i due battenti (BATTENTI), e mette `lunotto` e un `divisori` dei vetri sul taglio della scorrevole, z -.935
# (il vetro di dietro finisce già a `chiude`). Provata così: sta nei limiti e il controllo passa.
# Una porta per lato a cerniera (van): la scorrevole è disegnata nel fianco, coi suoi tagli e la rotaia (SCORREVOLE). Misure uguali a js/vehicles.js (SHAPES), tratti descritti in tools/auto.py.
from auto_tinte import *
GREZZO, LAMIERA = (46, 47, 50), (102, 104, 108)   # plastica non verniciata; acciaio verniciato di grigio
SHAPES = {
    'furgoncino': dict(L=4.40, W=.915, hh=1.0, hb=1.10, hr=1.835, dA=.97, dB=1.90, eC=.16, eD=.06, yD=1.10, fa=.80, ra=.86, wr=.317, y0=.19, tw=.86, nose=.2, tail=.06, bz=.08, zf=.98, van=True, panel=True, cap=True),
}
STAMPO = dict(pm=1, col=BIANCO, giu=.012, mpm=1, muro=BIANCO)   # lamiera appena scavata, dello stesso colore
STAMPI = [   # i due riquadri stampati al posto dei vetri: sulla porta scorrevole e dietro
    dict(q=[('f', -.03, 1.165, .05), ('f', -.86, 1.165, .05), ('f', -.86, 1.610, .06), ('f', -.03, 1.625, .06)], vicina=1, **STAMPO),
    dict(q=[('f', -1.01, 1.165, .05), ('f', -1.88, 1.165, .05), ('f', -1.84, 1.590, .06), ('f', -1.01, 1.606, .06)], vicina=1, **STAMPO)]
SCORREVOLE = [   # taglio dietro, sopra e sotto; la rotaia; la maniglia coricata nel suo incavo
    dict(aste=[('f', -.935, .010, .300, 1.690)], col=FUGA, giu=.004), dict(q=[('f', .070, 1.700, 0), ('f', -.940, 1.690, 0), ('f', -.940, 1.682, 0), ('f', .070, 1.692, 0)], col=FUGA, giu=.004, solo='minuti'),
    dict(q=[('f', .070, .300, 0), ('f', -.940, .300, 0), ('f', -.940, .292, 0), ('f', .070, .292, 0)], col=FUGA, giu=.004, solo='minuti'),
    dict(q=[('f', -.940, .994, 0), ('f', -2.02, .994, .010), ('f', -2.02, .966, .010), ('f', -.940, .966, 0)], col=NERO, giu=.012, ombra=.6),
    dict(q=[('f', -.940, .998), ('f', -1.90, .998), ('f', -1.90, .962), ('f', -.940, .962)], col=NERO, solo='lontana', lontana=1),   # da lontano si ferma prima del fanale: a toccarlo aprirebbe una fessura
    dict(q=[('f', -.055, .925, .015), ('f', -.245, .925, .015), ('f', -.245, .870, .015), ('f', -.055, .870, .015)], col=NERO, giu=.014, stecche=[(.902, .020)], scol=PLAST, sgiu=.1)]
PARACOLPI = [   # due listelli di gomma, quello della scorrevole più alto di quello della porta
    dict(q=[('f', .10, .455, .012), ('f', .93, .455, .012), ('f', .93, .520, .012), ('f', .10, .520, .012)], col=GREZZO, giu=-.010, vicina=1),
    dict(q=[('f', -.905, .535, .012), ('f', .05, .535, .012), ('f', .05, .600, .012), ('f', -.905, .600, .012)], col=GREZZO, giu=-.010, vicina=1)]
BATTENTI = [   # la coda: il taglio in mezzo, un riquadro stampato per battente, tre cerniere in vista, la maniglia
    dict(aste=[(0, .012, .545, 1.690)], col=FUGA, giu=.004),
    dict(q=[('r', .085, 1.610, .05), ('r', .590, 1.590, .06), ('r', .605, 1.060, .05), ('r', .085, 1.060, .05)], vicina=1, **STAMPO),
    *[dict(q=[('r', .605, y + .022, .010), ('r', .735, y + .022, .010), ('r', .735, y - .022, .010), ('r', .605, y - .022, .010)], col=GREZZO, giu=-.014, vicina=1) for y in (1.480, 1.005, .690)],
    dict(q=[('r', .050, .960, .012), ('r', .230, .960, .012), ('r', .230, .905, .012), ('r', .050, .905, .012)], col=NERO, giu=.012, stecche=[(.936, .020)], scol=PLAST, sgiu=.1)]
TRATTI = {
    'furgoncino': dict(
        base=dict(y0=.19, hr=1.835), vetro_lontano=0,
        cintura=[(-2.2, 1.100), (-1.1, 1.092), (.07, 1.088), (.75, 1.078), (1.23, 1.055), (2.2, .955)],
        fianco=[(.13, .885), (.18, .925), (.22, .948), (.28, .964), (.36, .973), (.46, .980), (.58, .990), (.70, .998), (.80, 1.0), (.88, .997), (.94, .989), (1.0, .976), (1.06, .964), (1.2, .942), (1.35, .920), (1.47, .898), (1.6, .865), (1.75, .81)],
        pianta=[(-2.2, .965), (-1.8, .990), (-1.3, 1.0), (0, 1.0), (.8, .996), (1.3, .986), (1.75, .950), (2.2, .885)],
        pianta_alta=[(-2.2, .975), (-1.8, .985), (-1.0, .998), (0, 1.0), (.5, .985), (1.0, .945), (1.4, .90)],
        # il davanti da lavoro: in mezzo un blocco in piedi largo settanta centimetri, con due spigoli vivi ai fianchi; ai suoi lati due gusci quasi dritti fino all'angolo, con lo scalino che sale verso l'arco. Il cofano è corto e ripido
        muso=[(.13, .13), (.17, .070), (.21, .032), (.26, .010), (.34, 0), (.46, 0), (.56, .003), (.66, .010), (.74, .020), (.80, .034), (.85, .060), (.90, .108), (.945, .180), (.970, .29125), (.98, .310)],
        muso_curva=(.04, 2), muso_angolo=[(.2, .14), (.5, .18), (.9, .22), (1.10, .34), (1.20, .35), (1.30, .36), (1.40, .370), (1.49, .3792), (1.53, .380), (1.9, .38)],
        muso_pianta=[
            (.24, [(0, 0, .12), (.360, .008, .015), (.392, .036, .02), (.76, .1514, .06), (.915, .200)]),
            (.56, [(0, 0, .12), (.350, .008, .015), (.382, .046, .02), (.76, .1588, .06), (.915, .205)]),
            (.78, [(0, 0, .12), (.335, .012, .015), (.372, .056, .03), (.76, .2196, .06), (.915, .285)]),
            (.95, [(0, 0, .16), (.310, .016, .05), (.370, .044, .06), (.76, .2630, .06), (.915, .350)]),
            (1.14, [(0, -.0033, .16), (.310, .008, .05), (.560, .0361, .06), (.76, .0742, .06), (.915, .1143)])],   # sopra il cofano, il giro dei montanti di sempre
        muso_spigoli=[
            dict(p=[(.40, .612), (.62, .640), (.90, .700)], forte=.026, su=.014, giu=.15, sfuma=(.03, .06)),   # lo scalino dei gusci
            dict(p=[(0, .262), (.55, .268), (.88, .300)], forte=.012, su=.05, giu=.03)],
        muso_fuga=(.012, 0, .024),
        cofano=[(0, .740), (.05, .820), (.10, .876), (.20, .940), (.34, .992), (.54, 1.028), (.78, 1.054), (.97, 1.068), (1.3, 1.09)],
        cofano_bombe=.075, nervatura=dict(davanti=.33, dietro=.582, alta=.030, alta_vetro=.012),
        tetto=[(.78, .905), (.97, 1.068), (1.2, 1.262), (1.44, 1.462), (1.68, 1.650), (1.90, 1.772), (2.10, 1.815), (2.35, 1.831), (2.7, 1.835), (3.2, 1.835), (3.7, 1.832), (4.1, 1.826), (4.4, 1.815)],
        tetto_bombe=.040, vetro_curva=.17,
        coda=[(.13, .14), (.17, .080), (.22, .035), (.30, .010), (.40, 0), (.50, .002), (.58, .014), (.75, .022), (.95, .032), (1.1, .042), (1.3, .056), (1.5, .074), (1.65, .094), (1.76, .120), (1.85, .16)],
        coda_piega=dict(y=.520, alto=.020, fondo=.016), coda_curva=.055, coda_angolo=[(.2, .14), (.6, .12), (1.1, .10), (1.6, .09)],
        smusso=[(-2.2, .055), (-1.2, .070), (0, .075), (.3, .066), (.8, .058), (1.0, .085), (1.4, .115), (2.2, .13)],
        archi=(.012, .018, .022), labbro=(.016, .007),
        piega=dict(z=[(-2.1, .980), (.2, .980), (1.2, .930)], forte=.006, da=-2.10, a=1.20),
        solchi=(),
        fondo=.205, mezzo_punti=70,
        cofano_filo=dict(d=[(.88, .075), (1.2, .082), (1.64, .090)], punti=[('t', .700, 1.74, .08), ('t', .640, 1.835, .10), ('t', .55, 1.905, .10), ('t', .40, 1.978, .10), ('t', .2, 2.012, .2), ('t', 0, 2.018)], punta=1.60, angolo=('t', .55, 1.905)),
        montante=[(-2.2, .066), (0, .066), (.25, .056), (1.0, .054)],
        faro=None, muso_giunto=52,
        fari=[dict(q=[('d', .450, .752, .03), ('d', .580, .862, .08), ('f', 1.76, .940, .03), ('f', 1.69, .930, .03), ('f', 1.80, .770, .06), ('d', .70, .712, .05), ('d', .54, .700, .05)], fondo='cromo', giu=.036, pezzi=[   # una mandorla sola che dal blocco sale sul parafango: cromo, due parabole in fila e l'angolo arancio in punta
            dict(t='parabola', p=(.566, .768), r=.052), dict(t='parabola', p=(.682, .800), r=.048), dict(t='zona', linea=[('f', 1.800, .74), ('f', 1.765, .96)], lato='fuori', fondo='ambra', giu=.012)])],
        portellone=[('r', .722, 1.60, .05), ('r', .726, 1.350)], portellone_giu=[('r', .730, .75, .10), ('r', .726, .580, .05), ('r', .690, .545, .03), ('r', 0, .540)],
        # una colonna sola accanto ai battenti, con la fascia bianca in mezzo
        fanale=[('r', .729, 1.10, .01), ('r', .732, .790, .02), ('f', -2.095, .765, .03), ('f', -2.020, .790, .03), ('f', -1.985, 1.330, .03)], fanale_giunto=2, coda_giunto=138, coda_fuga=(.030, -.230),
        fanale_dentro=dict(col=(120, 10, 15), sporge=.010, strisce=[
            dict(q=[('r', .744, 1.310, .01), ('f', -2.030, 1.300, .01), ('f', -2.045, 1.125, .01), ('r', .744, 1.125, .01)], col=(214, 26, 32)),
            dict(q=[('r', .735, 1.105, 0), ('f', -2.020, 1.105, 0), ('f', -2.028, 1.010, 0), ('r', .735, 1.010, 0)], col=(226, 222, 218), pm=0, filo=0),
            dict(q=[('r', .746, .985, .01), ('f', -2.050, .985, .01), ('f', -2.058, .905, .01), ('r', .746, .905, .01)], col=(204, 88, 18), pm=20)]),
        portellone_fuga=1, battenti=1, tetto_fine=-2.055,
        vetri=dict(sopra=[(-1.8, .150), (-.3, .140), (.3, .100), (.7, .062), (1.0, .055)], chiude=(-1.90, -1.87), cornice=(.013, .015), montante=.045, telaio=.020, specchio=.80, inclina=.12, barra=.040),
        porta=dict(y=.292, raggio=.06, arco=.045), maniglie=[(.165, .905)], maniglia_col=NERO,
        sottoporta=(.235, .230),
        specchio=dict(p=(.990, 1.205, .815), l=(.185, .235, .150), col=PLAST),
        muso_ap=[
            dict(q=[('d', 0, .776), ('d', .316, .778, .03), ('d', .356, .622, .012), ('d', .62, .653), ('d', .80, .692), ('f', 1.79, .706), ('f', 1.58, .700), ('f', 1.58, .10), ('d', 0, .14)], col=GREZZO, lontana=1),   # tutta plastica: il blocco e i due gusci, fino allo scalino
            dict(q=[('d', 0, .756), ('d', .280, .757, .02), ('d', .294, .690, .02), ('d', 0, .688)], col=BOCCA, giu=.026, ombra=.7, vicina=1, rombi=(.062, .034, .006)),   # due feritoie dritte, una sull'altra
            dict(q=[('d', 0, .658), ('d', .302, .659, .015), ('d', .308, .620, .015), ('d', 0, .618)], col=BOCCA, giu=.026, ombra=.7, vicina=1),
            dict(q=[('d', 0, .432), ('d', .322, .432, .03), ('d', .334, .312, .03), ('d', 0, .308)], col=NERO, giu=.030, ombra=.8, stecche=[(.350, .013), (.392, .013)], scol=(62, 64, 68)),
            dict(ovale=(.590, .418, .066, .050), col=NERO, giu=.024, ombra=.6, vicina=1),   # tappi al posto dei fendinebbia
        ], targa_ant=(.548, .055),
        coda_ap=[dict(q=[('r', 0, .520), ('r', .72, .520, .04), ('f', -1.98, .530), ('f', -1.55, .530), ('f', -1.55, .10), ('r', 0, .14)], col=GREZZO, lontana=1), *BATTENTI,
            dict(q=[('r', .56, .435, .01), ('r', .72, .435, .01), ('r', .72, .398, .01), ('r', .56, .398, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
            dict(q=[('r', 0, 1.720), ('r', .15, 1.718, .006), ('r', .15, 1.694, .006), ('r', 0, 1.696)], pm=3, col=(150, 12, 18), solo='fuga')],
        targa_post=dict(y=.385, tasca=[('r', 0, .455), ('r', .285, .455, .02), ('r', .30, .315, .02), ('r', 0, .315)], pm=0, col=GREZZO),
        fianco_ap=[*SCORREVOLE, *STAMPI, *PARACOLPI],
        antenna=.10, sportellino=(-1.62, .800, .062),
        ruota='lamiera_grigia', larga_ruota=.21, ruota_dentro=.115, luce=.050,
        # sopra la cintura e in coda c'è lamiera e non vetro: file di punti anche lì, senza i riflessi si spezzano
        guidata=dict(file=(.26, .34, .42, .52, .62, .72, .95, 1.10, 1.24, 1.38, 1.50), coda=(.215, .26, .32, .38, .56, .60, .67, .75, .85, .98, 1.10, 1.22, 1.35, 1.48, 1.60)),
        vicina=dict(file=(.38, .60, .94, 1.20, 1.42), coda=(.28, .385, .58, .70, .90, 1.15, 1.42)), lontana=dict(liscia=.03, corda=.05, tol=.020, passo=3, file=(1.45,)),
        ),
}
CERCHI = {
    'lamiera_grigia': dict(n=8, lati=16, mozzo=.58, dentro=.25, fuori=.47, tappo=.24, col=LAMIERA, lato=(40, 41, 44), bordo=(110, 112, 116), piatta=True, misure=dict(r=.317, larg=.21, quota=.60)),   # acciaio grigio: disco pieno e otto fori larghi
}
