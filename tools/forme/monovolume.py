# Scocca `monovolume`: cofano cortissimo che continua la linea del parabrezza, tanto vetro, coda in piedi, cinque porte. Due auto di due case che hanno in comune solo il pianale: il Nido, un cuneo solo dal muso al tetto,
# coi fari a mandorla e i fanali alti; e la Cinquantina Comitiva, un uovo in piedi col cofano a conchiglia, i fari tondi e il tetto piatto. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, CROMO = (46, 48, 52), (206, 208, 211)
SHAPES = {
    'monovolume': dict(L=4.30, W=.90, hr=1.64, hh=.94, hb=1.05, dA=1.0, dB=1.98, eC=.44, eD=.12, yD=1.06, fa=.84, ra=.77, wr=.32, y0=.18, tw=.72, nose=.2, tail=.16, bz=-.20, zf=.82, zd=-1.22),
}
SHAPES['biglia_l'] = {**SHAPES['monovolume'], 'L': 4.15, 'W': .89, 'hr': 1.665, 'hh': 1.0, 'hb': 1.10, 'dA': .92, 'dB': 1.74, 'eC': .30, 'eD': .10, 'yD': 1.11, 'fa': .82, 'ra': .72, 'y0': .17, 'tw': .80, 'bz': -.165, 'zf': .86, 'zd': -1.18}
CERCHI = {
    'larghe5_n': dict(n=5, lati=16, mozzo=.30, dentro=.22, fuori=.36, tappo=.17, cava=.012, col=(178, 181, 185), lato=(66, 68, 72), bordo=(190, 193, 197), misure=dict(r=.32, larg=.22, quota=.68)),   # cinque razze larghe che si aprono verso il bordo
    'forchette5': dict(n=5, lati=12, coppia=.50, mozzo=.27, dentro=.105, fuori=.165, tappo=.18, col=(150, 153, 158), lato=(52, 54, 58), bordo=(188, 191, 195), misure=dict(r=.32, larg=.22, quota=.70)),   # dieci razze a due a due
}
TRATTI = {
    'monovolume': dict(
        base=dict(y0=.18, hr=1.64),
        cintura=[(-2.15, 1.150), (-1.6, 1.125), (-1.1, 1.100), (-.4, 1.068), (.3, 1.034), (.7, 1.004), (1.0, .968), (1.2, .938), (2.15, .84)],
        fianco=[(.14, .880), (.18, .922), (.225, .956), (.28, .972), (.35, .974), (.45, .976), (.58, .988), (.70, .999), (.80, 1.0), (.88, .990), (.94, .970), (1.0, .944), (1.06, .914), (1.2, .850), (1.35, .782), (1.5, .716), (1.64, .655), (1.8, .58)],
        pianta=[(-2.15, .915), (-1.8, .972), (-1.38, 1.0), (-.5, .994), (.5, .992), (1.31, 1.0), (1.6, .984), (1.85, .952), (2.15, .895)],
        pianta_alta=[(-2.15, .86), (-1.7, .915), (-1.2, .955), (-.5, .99), (.1, 1.0), (.6, .985), (1.1, .945), (1.7, .87)],
        # muso: la punta è in basso, alla bocca; da lì la faccia pende indietro sempre di più finché diventa cofano. In pianta tondo e pieno, ma con una guancia che gira di colpo sotto il faro
        muso=[(.13, .13), (.17, .070), (.21, .032), (.27, .008), (.34, 0), (.42, .002), (.50, .010), (.58, .024), (.66, .046), (.73, .080), (.79, .125), (.85, .20), (.92, .32), (1.0, .50)],
        muso_curva=(.060, 2.0), muso_angolo=[(.2, .10), (.5, .14), (.8, .16)],
        muso_pianta=[(.24, [(0, 0, .14), (.62, .040, .025), (.90, .215)]), (.42, [(0, 0, .14), (.58, .036, .025), (.90, .205)]), (.64, [(0, 0, .14), (.46, .026, .03), (.90, .235)]), (.86, [(0, 0, .14), (.36, .022, .04), (.90, .290)])],
        muso_spigoli=[dict(p=[(0, .690), (.22, .694), (.44, .716), (.60, .760)], forte=.020, su=.09, giu=.014), dict(p=[(0, .566), (.28, .570), (.52, .596), (.84, .690)], forte=.018, su=.013, giu=.16, sfuma=.14), dict(p=[(0, .240), (.58, .246), (.86, .285)], forte=.014, su=.05, giu=.03)],
        cofano=[(0, .640), (.04, .715), (.09, .772), (.16, .828), (.28, .896), (.46, .968), (.70, 1.040), (1.0, 1.118), (1.3, 1.18)],
        cofano_bombe=.085, nervatura=dict(davanti=.40, dietro=.60, alta=.014),
        tetto=[(.80, 1.012), (1.0, 1.118), (1.25, 1.248), (1.5, 1.375), (1.75, 1.488), (1.98, 1.566), (2.2, 1.606), (2.5, 1.632), (2.85, 1.640), (3.2, 1.630), (3.55, 1.604), (3.85, 1.566), (4.30, 1.49)],
        tetto_bombe=.050, vetro_curva=.15,
        coda=[(.13, .16), (.17, .090), (.22, .045), (.30, .014), (.40, 0), (.50, 0), (.58, .012), (.70, .028), (.85, .044), (1.0, .066), (1.08, .086), (1.2, .134), (1.35, .212), (1.48, .292), (1.56, .352), (1.7, .50)],
        coda_piega=dict(y=.530, alto=.018, fondo=.018), coda_curva=(.120, 2.3), coda_angolo=[(.2, .17), (.6, .17), (.95, .15), (1.1, .12), (1.5, .10)],
        smusso=[(-2.15, .06), (-1.2, .068), (0, .068), (.3, .058), (.8, .055), (1.0, .075), (1.4, .12), (2.15, .13)],
        archi=(.012, .024, .030), labbro=(.016, .007),
        piega=dict(z=[(-2.0, .960), (-1.2, .930), (-.4, .896), (.4, .860), (1.2, .820)], forte=.012, da=-2.0, a=1.25),
        solchi=[dict(z=[(-1.0, .60), (.9, .54)], forte=-.010, alto=.13, da=-1.0, a=.9, sfuma=.3)],
        fondo=.198,
        cofano_filo=dict(d=[(.86, .080), (1.1, .088), (1.40, .110)], punti=[('t', .700, 1.60, .1), ('d', .585, .820, .10), ('d', .430, .728, .03), ('d', .22, .700, .1), ('d', 0, .696)], punta=1.50, angolo=('d', .430, .728)),
        montante=[(-2.2, .080), (0, .080), (.25, .058), (1.1, .056)],
        faro=[('f', 1.64, .800, .12), ('d', .74, .678, .10), ('d', .60, .612, .06), ('d', .440, .628, .015)], faro_giunto=1, muso_giunto=50,
        faro_dentro=dict(giu=.040, fondo='fumo', bombato=.010, pezzi=[   # due parabole una più su dell'altra dietro un vetro grigio, e sotto la luce di giorno che fa lo scalino fra le due; la freccia è nella punta
            dict(t='parabola', p=(.694, .806), r=.050), dict(t='parabola', p=(.560, .716), r=.040),
            dict(t='guida', linea=[('d', .468, .652), ('d', .634, .652, .012), ('d', .650, .716, .012), ('d', .790, .738)], largo=.014, lontana=1),
            dict(t='zona', linea=[('f', 1.600, .74), ('f', 1.545, .96)], lato='fuori', fondo='ambra', giu=.014)]),
        fanale=[('r', .672, 1.080, .02), ('r', .672, .985, .02), ('f', -1.985, .975, .04), ('f', -1.900, 1.010, .04), ('f', -1.790, 1.440, .02)],
        portellone=[('r', .575, 1.500), ('r', .596, 1.455)], portellone_giu=[('r', .672, 1.08, .05), ('r', .672, .95, .03), ('r', .655, .66, .06), ('r', .56, .585, .06), ('r', .40, .568, .08), ('r', 0, .564)],
        fanale_giunto=2, coda_giunto=130, coda_fuga=(.02, -.22), coda_paraurti=[('r', .655, .66), ('r', .76, .660)],
        fanale_dentro=dict(col=(116, 9, 14), sporge=.012, strisce=[
            dict(q=[('r', .612, 1.425, .01), ('f', -1.800, 1.420, .01), ('f', -1.860, 1.180, .01), ('r', .660, 1.180, .01)], col=(224, 220, 216), pm=0),
            *[dict(q=[('r', .64, y), ('f', -1.80 - (1.42 - y) * .25, y), ('f', -1.80 - (1.414 - y) * .25, y - .005), ('r', .64, y - .005)], col=(150, 60, 62), pm=0, solo='minuti', filo=0) for y in (1.36, 1.29, 1.22)],   # la parte alta è bianca, a lamelle
           
            dict(q=[('r', .664, 1.168, .01), ('f', -1.866, 1.168, .01), ('f', -1.905, 1.030, .02), ('r', .684, 1.000, .02)], col=(222, 26, 32))]),
        fanali=[dict(q=[('r', .662, 1.066), ('r', .56, 1.050, .02), ('r', .430, 1.000, .012), ('r', .50, .955, .03), ('r', .662, .950)], sporge=.010, col=(116, 9, 14), strisce=[   # la parte sul portellone, staccata dalla colonna: rossa sopra, freccia sotto
            dict(q=[('r', .650, 1.050, .006), ('r', .56, 1.036, .012), ('r', .478, 1.008, .006), ('r', .650, 1.008, .006)], col=(222, 26, 32)),
            dict(q=[('r', .650, .998, .006), ('r', .466, .998, .006), ('r', .508, .966, .010), ('r', .650, .962, .006)], col=(204, 88, 18), pm=20)])],
        lunotto=[('r', 0, 1.492), ('r', .42, 1.484, .1), ('r', .545, 1.460, .03), ('r', .618, 1.140, .06), ('r', .50, 1.085, .15), ('r', 0, 1.068)],
        tetto_fine=-1.735,
        vetri=dict(sopra=[(-1.8, .070), (-1.2, .062), (-.3, .056), (.2, .050), (.72, .050), (.95, .125), (1.2, .20)], coda=[(-1.60, .30), (-1.45, 0)], fine=(-1.50, .20), cornice=(.013, .016), montante=.042, telaio=.013, specchio=.600, inclina=.13, barra=.045, divisori=[]),
        porta=dict(y=.305, raggio=.06, arco=.05), maniglie=[(.165, .905), (.165, .935)],
        sottoporta=(.246, .240),
        specchio=dict(p=(.945, 1.080, .665), l=(.205, .160, .165)),
        muso_ap=[
            dict(q=[('d', 0, .222), ('d', .56, .226), ('d', .74, .250, .05), ('f', 1.68, .262), ('f', 1.68, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', .105, .674), ('d', .25, .678, .1), ('d', .424, .698, .006), ('d', .432, .634, .006), ('d', .25, .600, .1), ('d', .092, .592)], col=NERO, giu=.022, ombra=.5, vicina=1, lontana=1, stecche=[(.648, .014)], scol=CROMO, sgiu=.5),   # la fascia da faro a faro, interrotta in mezzo dalla lamiera
            dict(q=[('d', 0, .408), ('d', .48, .408, .03), ('d', .545, .300, .03), ('d', .50, .262, .03), ('d', 0, .256)], col=BOCCA, giu=.034, ombra=.85, lontana=1, stecche=[(.290, .012), (.325, .012), (.360, .012)], scol=GRIGLIA),
            dict(q=[('d', .640, .470, .02), ('d', .800, .505, .02), ('d', .815, .375, .03), ('d', .640, .345, .02)], col=BOCCA, giu=.026, ombra=.7, lontana=1, fendi=(.715, .425, .036)),
            dict(q=[('d', .612, .330, .006), ('d', .815, .358, .02), ('d', .835, .470, .006), ('d', .850, .470, .006), ('d', .832, .330, .03), ('d', .618, .300, .006)], col=CROMO, giu=-.005, vicina=1),   # uno scalino chiaro che gira sotto la presa e risale
        ], targa_ant=(.488, .055),
        coda_ap=[
            dict(q=[('r', 0, .400), ('r', .60, .400, .05), ('r', .76, .470, .04), ('f', -1.80, .470, .04), ('f', -1.72, .20), ('f', -1.72, .16), ('r', 0, .16)], col=GREZZO, giu=-.004, lontana=1),
        ], targa_post=dict(y=.760, tasca=[('r', 0, .862), ('r', .285, .860, .02), ('r', .30, .692, .02), ('r', 0, .690)], listello=(.250, .844, .010, METALLO)),
        fianco_ap=[dict(q=[('f', -.215, .372, .010), ('f', .800, .372, .010), ('f', .800, .452, .010), ('f', -.215, .452, .010)], col=GREZZO, giu=-.008, vicina=1),
            dict(q=[('f', -.90, .372, .030), ('f', -.232, .372, .010), ('f', -.232, .452, .010), ('f', -.955, .452, .010)], col=GREZZO, giu=-.008, vicina=1)],
        tergilunotto=dict(y=1.108, su=.02, l=.36), antenna=-1.50, scarico=[dict(x=-.46, y=.250, z=.055, r=.025, giu=.25)], sportellino=(-1.52, .900, .064),
        guidata=dict(corda=.0165, tol=.0040), ruota='larghe5_n', larga_ruota=.22, ruota_dentro=.110, luce=.048,
        ala=dict(x=.575, davanti=.10, lungo=.14, scende=.022, h=.026, sotto=1.500, stop=.15),
        ),
}
# Cinquantina Comitiva (casa Fiaccola): l'uovo in piedi. Faccia quasi dritta e tonda in pianta, cofano a conchiglia con l'orlo, tetto piatto e spesso (nelle bicolori d'un altro colore, con gli specchi), cinque posti.
# Faro tondo-quadro sull'angolo con due moduli uno sull'altro, il trattino della casa staccato sotto e la lucina; bocca nera larga e bassa; dietro due blocchi in piedi per lato
TRATTI['biglia_l'] = variante(TRATTI['monovolume'],
    base=dict(y0=.17, hr=1.665),
    cintura=[(-2.08, 1.178), (-1.6, 1.164), (-1.0, 1.146), (-.4, 1.128), (.2, 1.110), (.7, 1.088), (1.0, 1.066), (1.2, 1.045), (2.08, .95)],
    fianco=[(.13, .872), (.17, .915), (.215, .948), (.27, .966), (.35, .976), (.46, .985), (.58, .994), (.70, 1.0), (.82, 1.0), (.92, .993), (1.0, .979), (1.06, .962), (1.12, .940), (1.25, .894), (1.4, .840), (1.52, .795), (1.665, .735), (1.8, .67)],
    pianta=[(-2.08, .90), (-1.75, .965), (-1.36, 1.0), (-.5, .994), (.5, .990), (1.255, .998), (1.55, .985), (1.8, .955), (2.08, .89)],
    pianta_alta=[(-2.1, .84), (-1.7, .91), (-1.2, .96), (-.5, .99), (.1, 1.0), (.6, .985), (1.1, .95), (1.6, .88)],
    muso=[(.12, .14), (.16, .075), (.20, .035), (.26, .010), (.33, 0), (.42, 0), (.50, .004), (.55, .012), (.58, .024), (.66, .029), (.74, .038), (.82, .056), (.89, .086), (.95, .132), (1.0, .195), (1.05, .30), (1.1, .42)],
    muso_curva=(.090, 2.0), muso_angolo=[(.2, .14), (.5, .16), (.8, .20)],
    muso_pianta=[(.24, [(0, 0, .20), (.60, .060, .05), (.89, .260)]), (.50, [(0, 0, .20), (.62, .060, .05), (.89, .250)]), (.80, [(0, 0, .25), (.55, .062, .08), (.89, .300)]), (1.0, [(0, 0, .25), (.45, .055, .10), (.89, .360)])],
    muso_spigoli=[dict(p=[(0, .897), (.20, .899), (.36, .907), (.47, .942), (.54, 1.003)], forte=.012, su=.09, giu=.014), dict(p=[(0, .560), (.35, .563), (.62, .574), (.85, .596)], forte=.014, su=.012, giu=.10)],
    cofano=[(0, .700), (.05, .850), (.10, .930), (.16, .988), (.26, 1.036), (.42, 1.078), (.62, 1.110), (.92, 1.145), (1.25, 1.17)], cofano_bombe=.110, nervatura=None,
    tetto=[(.74, 1.010), (.92, 1.128), (1.15, 1.285), (1.38, 1.432), (1.58, 1.544), (1.74, 1.606), (1.92, 1.642), (2.2, 1.661), (2.6, 1.665), (3.0, 1.660), (3.35, 1.646), (3.65, 1.624), (4.15, 1.57)], tetto_bombe=.044, vetro_curva=.13,
    coda=[(.12, .15), (.16, .085), (.21, .042), (.29, .012), (.40, 0), (.50, 0), (.60, .006), (.70, .018), (.85, .034), (1.0, .052), (1.10, .076), (1.2, .118), (1.35, .198), (1.48, .278), (1.58, .345), (1.72, .47)],
    coda_piega=dict(y=.690, alto=.016, fondo=.010), coda_curva=.150, coda_angolo=[(.2, .20), (.6, .21), (.95, .19), (1.1, .15), (1.5, .11)],
    smusso=[(-2.08, .06), (-1.2, .064), (0, .062), (.3, .056), (.8, .055), (1.0, .085), (1.4, .14), (2.08, .15)],
    piega=dict(z=[(-2.0, .985), (-1.2, .975), (-.4, .962), (.4, .948), (1.2, .930)], forte=.008, da=-1.72, a=1.25),
    solchi=[dict(z=[(-1.0, .60), (.9, .58)], forte=-.008, alto=.13, da=-.95, a=.9, sfuma=.3)], fondo=.188,
    cofano_filo=dict(d=[(.80, .070), (1.1, .080), (1.32, .100)], punti=[('t', .715, 1.44, .14), ('t', .640, 1.61, .10), ('d', .540, .965, .06), ('d', .47, .915, .08), ('d', .36, .882, .10), ('d', .20, .870, .1), ('d', 0, .868)], punta=1.32, angolo=('t', .640, 1.61)),
    faro=None, faro_dentro=None, faro_giunto=None, muso_fuga=(.012, 0, .024),
    fari=[dict(q=[('d', .562, 1.010, .085), ('d', .755, 1.022, .09), ('d', .775, .806, .09), ('d', .566, .792, .085)], fondo='antracite', giu=.044, bombato=.012, taglio=([('d', .36, .882), ('d', .47, .915), ('d', .540, .965), ('t', .640, 1.61), ('t', .715, 1.44)], 'giu', -.021), cornice=dict(larga=.016, sporge=.005, col=METALLO), pezzi=[
            dict(t='lente', p=(.660, .938), r=.040, quadro=5, lontana=1), dict(t='lente', p=(.668, .849), r=.040, quadro=5)]),
        dict(aste=[('d', .672, .150, .748, .774)], fondo='led', filo=None, bordo=False, giu=.003, lontano=(228, 239, 255), pezzi=[]),
        dict(ovale=(.690, .672, .056, .048), fondo='cromo', giu=.022, pezzi=[dict(t='perla', p=(.690, .672), r=.022, luce='ambra')])],
    fanale=None, fanale_dentro=None, fanale_giunto=None, coda_giunto=130, coda_fuga=(.250, .060), coda_paraurti=[('r', .628, .755), ('r', .78, .745)],
    fanali=[dict(q=[('r', .668, 1.108, .055), ('r', .788, 1.094, .06), ('r', .818, .932, .05), ('r', .672, .925, .045)], pezzo=0, col=(116, 9, 14), sporge=.018, strisce=[   # due blocchi uno sull'altro, col vuoto in mezzo; quello alto è un quadro tondo dentro una cornice chiara
            dict(q=[('r', .682, 1.092, .045), ('r', .774, 1.080, .05), ('r', .800, .948, .04), ('r', .686, .942, .035)], col=(226, 28, 34))]),
        dict(q=[('r', .674, .892, .03), ('r', .824, .900, .035), ('r', .830, .826, .035), ('r', .676, .816, .03)], pezzo=0, col=(116, 9, 14), sporge=.014, strisce=[
            dict(q=[('r', .686, .880, .015), ('r', .744, .882, .006), ('r', .746, .832, .006), ('r', .688, .828, .015)], col=(204, 88, 18), pm=20), dict(q=[('r', .754, .883, .006), ('r', .814, .887, .02), ('r', .818, .838, .02), ('r', .756, .833, .006)], col=(224, 220, 216), pm=0)])],
    portellone=[('r', .580, 1.560), ('r', .632, 1.38, .1), ('r', .650, 1.16)], portellone_giu=[('r', .648, .98, .05), ('r', .640, .82, .06), ('r', .61, .748, .06), ('r', .42, .724, .08), ('r', 0, .720)],
    lunotto=[('r', 0, 1.552), ('r', .45, 1.546, .1), ('r', .560, 1.522, .04), ('r', .628, 1.225, .06), ('r', .54, 1.180, .12), ('r', 0, 1.166)], tetto_fine=-1.630,
    vetri=dict(sopra=[(-1.8, .070), (-1.2, .064), (-.3, .060), (.2, .056), (.85, .052), (1.05, .10), (1.2, .18)], coda=None, fine=(-1.652, 0), chiude=(-1.660, -1.520), spigolo=.045, montante=.044, specchio=.600, inclina=.20, barra=.070),
    porta=dict(y=.300, raggio=.07, arco=.05), maniglie=[(.165, .985), (.165, 1.005)], maniglia_col=METALLO,
    sottoporta=(.232, .226),
    specchio=dict(p=(.945, 1.158, .690), l=(.185, .165, .165), pm=15),
    muso_ap=[
        dict(q=[('d', 0, .216), ('d', .52, .218), ('d', .70, .240, .05), ('f', 1.62, .250), ('f', 1.62, .155), ('d', 0, .155)], col=PLAST, tutto=1),
        dict(q=[('d', 0, .512), ('d', .52, .512, .05), ('d', .650, .490, .04), ('d', .655, .330, .06), ('d', .52, .275, .06), ('d', 0, .268)], col=PLAST, giu=.024, ombra=.5, lontana=1, fendi=(.560, .345, .034)),
        dict(q=[('d', 0, .322), ('d', .44, .322, .02), ('d', .44, .292, .02), ('d', 0, .288)], col=BOCCA, giu=.018, solo='minuti'),
        dict(q=[('d', 0, .800), ('d', .30, .806, .12), ('d', .470, .845, .010), ('d', .455, .806, .02), ('d', .30, .766, .12), ('d', 0, .758)], col=LUCIDO, giu=.014, lontana=1),   # la fessura della casa, che ai capi sale appena: un sorriso piatto
        dict(q=[('d', 0, .787), ('d', .30, .793, .12), ('d', .440, .822, .006), ('d', .435, .810, .006), ('d', .30, .779, .12), ('d', 0, .772)], col=CROMO, giu=.002, vicina=1),
        dict(aste=[('d', .672, .164, .740, .782)], col=NERO, vicina=1),   # la cornice del trattino di luce
        dict(q=[('d', 0, .690), ('d', .27, .692, .02), ('d', .26, .652, .02), ('d', 0, .648)], col=BOCCA, giu=.018, ombra=.6, vicina=1),
    ], targa_ant=(.400, .055),
    coda_ap=[
        dict(q=[('r', 0, .240), ('r', .60, .240, .05), ('f', -1.80, .250), ('f', -1.72, .20), ('f', -1.72, .155), ('r', 0, .155)], col=PLAST, giu=.004, lontana=1),
        dict(q=[('r', 0, .672), ('r', .60, .672, .05), ('r', .690, .640, .05), ('r', .690, .500, .05), ('r', .60, .468, .05), ('r', 0, .462)], col=PLAST, giu=.012, lontana=1),
        dict(q=[('r', .656, 1.121, .065), ('r', .796, 1.106, .07), ('r', .832, .922, .06), ('r', .660, .912, .055)], col=METALLO, giu=-.004, solo='fuga'),
        dict(ovale=(.615, .570, .042, .042), pm=3, col=(150, 14, 18), giu=.004, solo='fuga'),
    ], targa_post=dict(y=.570, tasca=[('r', 0, .645), ('r', .285, .643, .02), ('r', .30, .497, .02), ('r', 0, .495)], pm=0, col=PLAST, pezzo=6, giu=.022, listello=None),
    fianco_ap=[dict(q=[('f', -.180, .350, .010), ('f', .820, .350, .03), ('f', .820, .462, .03), ('f', -.180, .462, .010)], col=PLAST, giu=-.010, vicina=1),
        dict(q=[('f', -.86, .350, .030), ('f', -.197, .350, .010), ('f', -.197, .462, .010), ('f', -.90, .462, .030)], col=PLAST, giu=-.010, vicina=1),
        dict(q=[('f', -.180, .398), ('f', .785, .398), ('f', .785, .414), ('f', -.180, .414)], col=METALLO, giu=-.013, solo='minuti'), dict(q=[('f', -.855, .398), ('f', -.197, .398), ('f', -.197, .414), ('f', -.855, .414)], col=METALLO, giu=-.013, solo='minuti')],
    tergilunotto=dict(y=1.200, su=.02, l=.34), antenna=-1.42, scarico=[dict(x=-.44, y=.235, z=.055, r=.024, giu=.25)], sportellino=(-1.46, 1.000, .062),
    ala=dict(x=.580, davanti=.10, lungo=.17, scende=.012, h=.030, sotto=1.560, stop=.15, pm=15),
    # muso: le file di punti stanno sopra e sotto la cresta del paraurti; se una la incrocia il riflesso si spezza
    guidata=dict(passo=1.75, corda=.023, torce=7.0, tol=.0056, arco=17, muso=(.215, .25, .31, .38, .46, .53, .62, .69, .74, .79, .84)), vicina=dict(muso=(.30, .46, .525, .625, .71, .80)), lontana=dict(tol=.050), ruota='forchette5', interni=dict(sedile=(120, 104, 86), bordi=(214, 206, 188), pannello=(104, 92, 78), inserto=(214, 206, 188)),
    )
