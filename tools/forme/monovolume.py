# Scocca `monovolume`: cofano cortissimo che continua la linea del parabrezza, tanto vetro, coda in piedi, cinque porte. Due auto di due case che hanno in comune solo il pianale: il Nido, un cuneo solo dal muso al tetto,
# coi fari a mandorla e i fanali alti; e la Cinquantina Comitiva, un uovo in piedi col cofano a conchiglia, i fari tondi e il tetto piatto. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, CROMO = (46, 48, 52), (206, 208, 211)
SHAPES = {
    'monovolume': dict(L=4.30, W=.90, hr=1.64, hh=.94, hb=1.05, dA=1.0, dB=1.98, eC=.44, eD=.12, yD=1.06, fa=.84, ra=.77, wr=.32, y0=.18, tw=.72, nose=.2, tail=.16, hl='wedge', st='vert', bz=-.20, zf=.82, zd=-1.22),
}
for k in ('hl', 'st'): SHAPES['monovolume'].pop(k)
CERCHI = {
    'larghe5_n': dict(n=5, lati=16, mozzo=.30, dentro=.22, fuori=.36, tappo=.17, cava=.012, col=(178, 181, 185), lato=(66, 68, 72), bordo=(190, 193, 197), misure=dict(r=.32, larg=.22, quota=.68)),   # cinque razze larghe che si aprono verso il bordo
}
TRATTI = {
    'monovolume': dict(
        base=dict(y0=.18, hr=1.64),
        cintura=[(-2.15, 1.150), (-1.6, 1.125), (-1.1, 1.100), (-.4, 1.068), (.3, 1.036), (.9, .998), (1.2, .955), (2.15, .84)],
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
        tetto_bombe=.050, vetro_curva=.19,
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
            dict(t='zona', linea=[('f', 1.640, .74), ('f', 1.585, .96)], lato='fuori', fondo='ambra', giu=.014)]),
        fanale=[('r', .672, 1.080, .02), ('r', .672, .985, .02), ('f', -1.985, .975, .04), ('f', -1.900, 1.010, .04), ('f', -1.790, 1.440, .02)],
        portellone=[('r', .575, 1.500), ('r', .596, 1.455)], portellone_giu=[('r', .672, 1.08, .05), ('r', .672, .95, .03), ('r', .655, .66, .06), ('r', .56, .585, .06), ('r', .40, .568, .08), ('r', 0, .564)],
        fanale_giunto=2, coda_giunto=130, coda_fuga=(.02, -.22), coda_paraurti=[('r', .655, .66), ('r', .76, .660)],
        fanale_dentro=dict(col=(116, 9, 14), sporge=.012, strisce=[
            dict(q=[('r', .612, 1.425, .01), ('f', -1.800, 1.420, .01), ('f', -1.860, 1.180, .01), ('r', .660, 1.180, .01)], col=(224, 220, 216), pm=0),
            dict(q=[('r', .664, 1.168, .01), ('f', -1.866, 1.168, .01), ('f', -1.905, 1.030, .02), ('r', .684, 1.000, .02)], col=(222, 26, 32))]),
        fanali=[dict(q=[('r', .662, 1.066), ('r', .56, 1.050, .02), ('r', .430, 1.000, .012), ('r', .50, .955, .03), ('r', .662, .950)], sporge=.010, col=(116, 9, 14), strisce=[   # la parte sul portellone, staccata dalla colonna: rossa sopra, freccia sotto
            dict(q=[('r', .650, 1.050, .006), ('r', .56, 1.036, .012), ('r', .478, 1.008, .006), ('r', .650, 1.008, .006)], col=(222, 26, 32)),
            dict(q=[('r', .650, .998, .006), ('r', .466, .998, .006), ('r', .508, .966, .010), ('r', .650, .962, .006)], col=(204, 88, 18), pm=20)])],
        lunotto=[('r', 0, 1.492), ('r', .42, 1.484, .1), ('r', .545, 1.460, .03), ('r', .618, 1.140, .06), ('r', .50, 1.085, .15), ('r', 0, 1.068)],
        tetto_fine=-1.735,
        vetri=dict(sopra=[(-1.8, .070), (-1.2, .062), (-.3, .056), (.2, .054), (1.1, .054)], coda=[(-1.60, .30), (-1.45, 0)], fine=(-1.50, .20), cornice=(.013, .016), montante=.042, telaio=.013, specchio=.640, inclina=.16, barra=.040, divisori=[]),
        porta=dict(y=.305, raggio=.06, arco=.05), maniglie=[(.165, .905), (.165, .935)],
        sottoporta=(.246, .240),
        specchio=dict(p=(.945, 1.085, .715), l=(.205, .160, .165)),
        muso_ap=[
            dict(q=[('d', 0, .222), ('d', .56, .226), ('d', .74, .250, .05), ('f', 1.68, .262), ('f', 1.68, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', .105, .674), ('d', .25, .678, .1), ('d', .424, .698, .006), ('d', .432, .634, .006), ('d', .25, .600, .1), ('d', .092, .592)], col=NERO, giu=.022, ombra=.5, lontana=1),   # la fascia da faro a faro, interrotta in mezzo dalla lamiera
            dict(q=[('d', .098, .644), ('d', .25, .650, .1), ('d', .428, .676), ('d', .429, .664), ('d', .25, .637, .1), ('d', .097, .631)], col=CROMO, giu=.006, vicina=1),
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
        ruota='larghe5_n', larga_ruota=.22, ruota_dentro=.110, luce=.048,
        ala=dict(x=.575, davanti=.10, lungo=.14, scende=.022, h=.026, sotto=1.500, stop=.15),
        ),
}
