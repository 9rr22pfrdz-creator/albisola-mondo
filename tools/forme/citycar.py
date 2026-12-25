# Scocca `citycar`: scatola in piedi con gli angoli morbidi, cinque porte, tre finestrini per lato. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'citycar': dict(L=3.65, W=.82, hh=.93, hb=.99, hr=1.56, dA=.97, dB=1.92, eC=.33, eD=.1, yD=.98, fa=.76, ra=.57, wr=.285, y0=.18, tw=.8, nose=.2, tail=.16, bz=-.315, zf=.7, zd=-1.16),
}
SHAPES['pulce_4'] = {**SHAPES['citycar'], 'y0': .235, 'hr': 1.615, 'wr': .305, 'clad': True, 'rails': True}

PARAURTI, GRIGIO, ALLUMINIO = (46, 47, 51), (76, 78, 82), (188, 191, 195)   # plastica nera non verniciata; plastica grigia e piastre della versione rialzata
TRATTI = {
    'citycar': dict(
        base=dict(y0=.18, hr=1.56), vetro_lontano=0,
        cintura=[(-1.71, 1.000), (-.94, .992), (-.04, .982), (.85, .968), (1.82, .89)],
        fianco=[(.13, .885), (.18, .925), (.22, .950), (.28, .965), (.36, .972), (.46, .976), (.58, .983), (.70, .987), (.80, .986), (.88, .978), (.94, .965), (1.0, .948), (1.06, .932), (1.2, .893), (1.35, .850), (1.47, .812), (1.56, .782), (1.7, .735)],
        pianta=[(-1.83, .945), (-1.5, .980), (-1.1, 1.0), (0, 1.0), (.9, .994), (1.35, .975), (1.6, .948), (1.83, .905)],
        pianta_alta=[(-1.82, .90), (-1.4, .95), (-.9, .985), (0, 1.0), (.5, .99), (1.0, .955), (1.4, .91)],
        muso=[(.12, .15), (.16, .085), (.20, .045), (.26, .018), (.34, .005), (.44, 0), (.54, .001), (.63, .007), (.70, .018), (.76, .034), (.81, .056), (.86, .098), (.94, .22)],
        muso_curva=.135, muso_angolo=[(.2, .24), (.5, .28), (.8, .30)],
        cofano=[(0, .70), (.05, .785), (.10, .836), (.18, .876), (.32, .912), (.54, .946), (.78, .974), (.97, .991), (1.3, 1.01)],
        cofano_bombe=.075,
        tetto=[(.78, .83), (.97, .97), (1.2, 1.12), (1.44, 1.27), (1.70, 1.42), (1.92, 1.505), (2.15, 1.545), (2.34, 1.558), (2.6, 1.56), (2.9, 1.553), (3.15, 1.541), (3.32, 1.528), (3.65, 1.48)],
        tetto_bombe=.045, vetro_curva=.15,
        coda=[(.12, .16), (.17, .09), (.22, .045), (.30, .015), (.42, .002), (.52, 0), (.59, .006), (.66, .020), (.75, .034), (.88, .050), (.98, .066), (1.1, .092), (1.27, .142), (1.42, .200), (1.5, .248), (1.6, .34)],
        coda_curva=.10, coda_angolo=[(.2, .18), (.6, .18), (.95, .15), (1.1, .13), (1.5, .11)],
        smusso=[(-2, .07), (-1.2, .08), (0, .08), (.3, .066), (.8, .055), (1.0, .085), (1.4, .12), (2, .13)],
        archi=(.014, .028, .032), labbro=(.016, .007),
        piega=dict(z=[(-1.7, .875), (-.6, .862), (.2, .850), (1.1, .820)], forte=.010, da=-1.74, a=1.12), solchi=[dict(z=[(-1.2, .68), (1.1, .66)], forte=-.007, alto=.085, da=-.95, a=.82)],
        fondo=.195,
        cofano_filo=dict(d=[(.80, .075), (1.0, .082), (1.545, .082)], punti=[('t', .640, 1.585, .05), ('t', .545, 1.648, .08), ('t', .435, 1.690, .03), ('t', .22, 1.722, .2), ('t', 0, 1.735)], punta=1.545, angolo=('t', .435, 1.690)),
        montante=[(-2, .074), (0, .074), (.25, .056), (.9, .054)],
        faro=[('f', 1.552, .690, .03), ('d', .68, .668, .04), ('d', .525, .668, .012), ('d', .430, .752, .012)],   # una scatola in piedi con un angolo solo tagliato, quello basso verso il centro
        faro_giunto=0, muso_giunto=50,
        faro_dentro=dict(giu=.030, fondo='cromo', pezzi=[   # riflettore a righe con la lampadina in vista e la freccia arancio nell'angolo (tools/auto_fari.py)
            dict(t='righe', n=9, dentro=.011), dict(t='perla', p=(.555, .752), r=.026, ghiera=(120, 123, 128), luce='calda', sotto=.008),
            dict(t='zona', linea=[('d', .664, .69), ('d', .648, .80)], lato='fuori', fondo='ambra', giu=.010)]),
        portellone=[('r', .525, 1.455), ('r', .545, 1.42, .04), ('r', .550, 1.385)], portellone_giu=[('r', .572, .74, .1), ('r', .565, .60, .05), ('r', .50, .572, .05), ('r', .30, .562, .1), ('r', 0, .56)],
        fanale=[('r', .558, 1.10, .01), ('r', .562, .855, .03), ('f', -1.700, .835, .03), ('f', -1.615, .87, .03), ('f', -1.498, 1.385, .03)], fanale_giunto=2, coda_giunto=138, coda_fuga=(.030, -.300),
        fanale_dentro=dict(anelli=(), sporge=.011, strisce=[
            dict(q=[('r', .5605, 1.040, 0), ('f', -1.574, 1.040, 0), ('f', -1.565, 1.080, 0), ('r', .5600, 1.080, 0)], pm=1, col=BIANCO),
            dict(q=[('r', .572, 1.340, .01), ('r', .628, 1.340, .01), ('r', .648, 1.110, .01), ('r', .576, 1.110, .01)], col=(206, 24, 30)),
            dict(q=[('r', .578, 1.015, .01), ('f', -1.655, 1.015, .01), ('f', -1.668, .955, .01), ('r', .579, .955, .01)], col=(204, 88, 18), pm=20),
            dict(q=[('r', .579, .935, .01), ('f', -1.678, .935, .01), ('f', -1.690, .880, .01), ('r', .581, .880, .01)], col=(224, 220, 216), pm=0)]),
        lunotto=[('r', 0, 1.445), ('r', .40, 1.44, .1), ('r', .508, 1.42, .03), ('r', .532, 1.10, .06), ('r', .42, 1.065, .2), ('r', 0, 1.06)], tetto_fine=-1.495,
        vetri=dict(sopra=[(-1.6, .062), (-.3, .058), (1.0, .055)], chiude=(-1.545, -1.425), cornice=(.013, .017), montante=.042, telaio=.013, specchio=.60, inclina=.12, barra=.040),
        porta=dict(y=.305, raggio=.05, arco=.05), maniglie=[(.165, .885), (.165, .90)],
        sottoporta=(.240, .230), muso_piega=dict(y=.655, alto=.016, fondo=.009), coda_piega=dict(y=.500, alto=.020, fondo=.012),
        specchio=dict(p=(.888, 1.050, .625), l=(.190, .155, .155)),
        muso_ap=[
            dict(q=[('d', 0, .240), ('d', .5, .240), ('f', 1.36, .250), ('f', 1.36, .175), ('d', 0, .175)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .820), ('d', .30, .820), ('d', .418, .828), ('d', .418, .750, .01), ('d', .33, .7375, .10), ('d', .16, .726, .12), ('d', 0, .7225)], col=LUCIDO, giu=.006, lontana=1),   # la mascherina scura da faro a faro, e dentro il sorriso piatto
            dict(curva=[('d', 0, .761), ('d', .20, .768), ('d', .385, .794), ('d', .390, .782), ('d', .20, .752), ('d', 0, .745)], col=METALLO, giu=.002),
            dict(q=[('d', 0, .548), ('d', .455, .542, .06), ('d', .475, .43, .10), ('d', .42, .290, .06), ('d', 0, .280)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.315, .013), (.350, .013), (.385, .013), (.517, .013)], scol=GRIGLIA),
            dict(q=[('d', .535, .475, .03), ('d', .720, .485, .03), ('d', .720, .385, .03), ('d', .565, .355, .04)], col=BOCCA, giu=.026, ombra=.8, lontana=1, fendi=(.630, .425, .038)),
            dict(q=[('d', .530, .632, .015), ('d', .715, .642, .015), ('d', .715, .590, .015), ('d', .555, .582, .015)], col=LUCIDO, giu=.006),
            dict(q=[('d', .546, .622, .01), ('d', .705, .631, .01), ('d', .705, .601, .01), ('d', .561, .593, .01)], pm=2, col=LAMPADA, giu=.004),
        ], targa_ant=(.465, .055),
        coda_ap=[
            dict(q=[('r', 0, .500), ('r', .60, .500, .06), ('f', -1.60, .515, .02), ('f', -1.45, .515), ('f', -1.45, .175), ('r', 0, .175)], col=PARAURTI, giu=0, lontana=1),
            dict(q=[('r', 0, .372), ('r', .50, .372, .02), ('r', .53, .335, .03), ('r', .48, .240, .03), ('r', 0, .240)], col=PLAST, giu=.014),
            dict(q=[('r', .56, .462, .01), ('r', .705, .462, .01), ('r', .705, .400, .01), ('r', .56, .400, .01)], pm=3, col=(150, 12, 18), giu=.004, vicina=1),
            dict(q=[('r', 0, 1.474), ('r', .12, 1.473, .006), ('r', .12, 1.456, .006), ('r', 0, 1.457)], pm=3, col=(150, 12, 18), giu=.002, solo='fuga'),
        ], targa_post=dict(y=.800, tasca=[('r', 0, .900), ('r', .285, .897, .02), ('r', .30, .733, .02), ('r', 0, .730)], listello=(.250, .879, .010, PLAST)),
        fianco_ap=[dict(q=[('f', -.86, .425, .012), ('f', .655, .425, .012), ('f', .655, .515, .012), ('f', -.915, .515, .012)], col=PARAURTI, giu=-.010, lontana=1),
            dict(q=[('f', .800, .850, .008), ('f', .860, .850, .008), ('f', .855, .828, .008), ('f', .795, .828, .008)], pm=20, col=(206, 112, 26), giu=-.004, solo='minuti')],
        tergilunotto=dict(y=1.084, su=.02, l=.34), antenna=-1.34, scarico=[dict(x=-.42, y=.250, z=.060, r=.024, giu=.25)], sportellino=(-1.36, .915, .062),
        ruota='fessure7', larga_ruota=.19, ruota_dentro=.10, luce=.05,
        vicina=dict(file=(.36, .50, .66, .80, .94)), lontana=dict(liscia=.03, piatta=True),
        ),
}
# la rialzata: archi, paraurti e cornici dei fari di plastica grigia, piastre chiare davanti e dietro, barre sul tetto, gomme scolpite
_b = TRATTI['citycar']
TRATTI['pulce_4'] = variante(_b, muso_fuga=(.012, -.055), faro_dentro=dict(giu=.040, fondo='antracite', pezzi=[   # stesso contorno, dentro un proiettore solo, grande, su fondo scuro, e l'angolo di vetro chiaro
        dict(t='lente', p=(.560, .750), r=.058), dict(t='zona', linea=[('d', .672, .69), ('d', .655, .80)], lato='fuori', fondo='chiara', giu=.010)]),
    clad=dict(col=GRIGIO, largo=.046, sporge=.012), porta=dict(arco=.060), barre=dict(col=(204, 206, 210), alte=.068, larghe=.034), maniglia_col=GRIGIO, sottoporta=(.345, .340),
    muso_ap=[
        dict(q=[('d', 0, .420), ('d', .490, .420), ('d', .520, .475, .05), ('d', .516, .635, .05), ('d', .408, .738, .02), ('d', .408, .832), ('f', 1.30, .88), ('f', 1.30, .175), ('d', 0, .175)], col=GRIGIO, lontana=1),   # la plastica grigia sale agli angoli: faro, trattino e fendinebbia stanno in una fascia sola
        *_b['muso_ap'][1:3],
        dict(q=[('d', 0, .548), ('d', .455, .542, .06), ('d', .475, .43, .10), ('d', .45, .360, .06), ('d', 0, .350)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.385, .013), (.517, .013)], scol=GRIGLIA),
        dict(q=[('d', .565, .475, .03), ('d', .730, .485, .03), ('d', .730, .385, .03), ('d', .585, .365, .04)], col=BOCCA, giu=.026, ombra=.8, fendi=(.650, .428, .038)),
        *_b['muso_ap'][5:],
        dict(q=[('d', 0, .335), ('d', .47, .345, .03), ('d', .50, .320, .03), ('d', .40, .205, .03), ('d', 0, .200)], col=ALLUMINIO, giu=-.010, lontana=1),
        dict(ovale=(.09, .275, .052, .017, 4), copie=[(0, 0), (.15, 0), (.30, 0)], col=NERO, giu=.012, solo='minuti'),
    ],
    fianco_ap=[
        dict(q=[('f', 1.60, .815), ('f', 1.55, .842), ('f', 1.50, .845, .04), ('f', 1.490, .720, .06), ('f', 1.40, .600, .02), ('f', 1.40, .50), ('f', 1.60, .50)], col=GRIGIO, giu=0),
        dict(q=[('f', -.825, .395, .012), ('f', .640, .395, .012), ('f', .640, .515, .012), ('f', -.880, .515, .012)], col=GRIGIO, giu=-.012, lontana=1),
        dict(q=[('f', -.78, .430, .008), ('f', .600, .430, .008), ('f', .600, .480, .008), ('f', -.805, .480, .008)], col=ALLUMINIO, giu=-.015, solo='fuga'), _b['fianco_ap'][1]],
    coda_ap=[
        dict(q=[('r', 0, .500), ('r', .60, .500, .06), ('f', -1.60, .515, .02), ('f', -1.45, .515), ('f', -1.45, .175), ('r', 0, .175)], col=GRIGIO, lontana=1),
        dict(q=[('r', 0, .380), ('r', .44, .380, .03), ('r', .48, .350, .03), ('r', .40, .215, .03), ('r', 0, .215)], col=ALLUMINIO, giu=-.010),
        dict(ovale=(.09, .297, .052, .017, 4), copie=[(0, 0), (.15, 0), (.30, 0)], col=NERO, giu=.012, solo='minuti'),
        *_b['coda_ap'][2:]],
    specchio=dict(col=GRIGIO), ruota='bosco5', lontana=dict(tol=.050))
CERCHI = {
    'fessure7': dict(lati=16, n=7, mozzo=.44, dentro=.29, fuori=.60, col=(188, 191, 195), lato=(112, 114, 118), bordo=(186, 189, 193), piatta=True, misure=dict(r=.285, larg=.19, quota=.66)),
    'bosco5': dict(lati=16, n=5, mozzo=.30, dentro=.24, fuori=.36, col=(150, 153, 157), lato=(70, 72, 76), bordo=(140, 143, 147), tasselli=.012, misure=dict(r=.305, larg=.195, quota=.63)),
}
