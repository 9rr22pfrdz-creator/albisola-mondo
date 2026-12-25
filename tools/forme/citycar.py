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
        muso=[(.12, .13), (.16, .062), (.2, .022), (.25, .004), (.33, 0), (.44, 0), (.52, .002), (.58, .008), (.615, .016), (.64, .034), (.67, .048), (.72, .061), (.78, .076), (.82, .092), (.855, .122), (.89, .18), (.95, .32)],
        muso_curva=(.03, 2.4), muso_angolo=[(.2, .12), (.5, .125), (.8, .16)],
        muso_pianta=[   # una scatola: fronte piatta, poi l'angolo che gira su un raggio corto
            (.24, [(0, 0, .14), (.54, .012, .06), (.84, .115)]),
            (.5, [(0, 0, .14), (.56, .012, .06), (.84, .105)]),
            (.76, [(0, 0, .14), (.50, .014, .06), (.84, .155)])],
        muso_spigoli=strette(   # l'orlo del cofano che fa ombra sulla fessura, la mensola del paraurti, il mento
            dict(p=[(0, .796), (.40, .804), (.50, .826), (.62, .874)], forte=.024, su=.06, giu=.012),
            dict(p=[(0, .625), (.44, .632), (.82, .664)], forte=.028, su=.014, giu=.12),
            dict(p=[(0, .262), (.5, .268), (.8, .3)], forte=.016, su=.05, giu=.03)),
        muso_fuga=(.012, 0, .024),
        cofano=[(0, .80), (.05, .855), (.10, .888), (.16, .912), (.30, .936), (.54, .958), (.78, .974), (.97, .991), (1.3, 1.01)],
        cofano_bombe=.075, nervatura=dict(davanti=.44, dietro=.56, alta=.014, alta_vetro=0),
        tetto=[(.78, .83), (.97, .97), (1.2, 1.12), (1.44, 1.27), (1.70, 1.42), (1.92, 1.505), (2.15, 1.545), (2.34, 1.558), (2.6, 1.56), (2.9, 1.553), (3.15, 1.541), (3.32, 1.528), (3.65, 1.48)],
        tetto_bombe=.045, vetro_curva=.15,
        coda=[(.12, .16), (.17, .09), (.22, .045), (.30, .015), (.42, .002), (.52, 0), (.59, .006), (.66, .020), (.75, .034), (.88, .050), (.98, .066), (1.1, .092), (1.27, .142), (1.42, .200), (1.5, .248), (1.6, .34)],
        coda_curva=.10, coda_angolo=[(.2, .18), (.6, .18), (.95, .15), (1.1, .13), (1.5, .11)],
        smusso=[(-2, .07), (-1.2, .08), (0, .08), (.3, .066), (.8, .055), (1.0, .085), (1.4, .12), (2, .13)],
        archi=(.014, .028, .032), labbro=(.016, .007),
        piega=dict(z=[(-1.7, .875), (-.6, .862), (.2, .850), (1.1, .820)], forte=.010, da=-1.74, a=1.12), solchi=[dict(z=[(-1.2, .68), (1.1, .66)], forte=-.007, alto=.085, da=-.95, a=.82)],
        fondo=.195,
        cofano_filo=dict(d=[(.80, .075), (1.0, .082), (1.2, .088), (1.40, .125)], punti=[('t', .640, 1.47, .08), ('t', .575, 1.600, .08), ('t', .47, 1.682, .08), ('t', .30, 1.717, .15), ('t', 0, 1.729)], punta=1.40, angolo=('t', .47, 1.682)),
        montante=[(-2, .074), (0, .074), (.25, .056), (.9, .054)],
        muso_giunto=50,
        fari=[dict(q=[('d', .425, .782, .025), ('t', .60, 1.650, .10), ('t', .685, 1.485, .06), ('f', 1.425, .845, .06), ('f', 1.425, .735, .06), ('d', .72, .672, .06), ('d', .462, .656, .035)], giu=.036, fondo='cromo', pezzi=[   # alto e in piedi sull'angolo: un riflettore a righe, una parabola sola, grande, e la freccia arancio in una fettina in fondo (tools/auto_fari.py)
            dict(t='righe', n=9, gira=0, dentro=.012),
            dict(t='parabola', p=(.618, .760), r=.064, lontana=1), dict(t='perla', p=(.505, .718), r=.024),
            dict(t='zona', linea=[('f', 1.478, .68), ('f', 1.466, .87)], lato='fuori', fondo='ambra', giu=.010)])],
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
        sottoporta=(.240, .230), coda_piega=dict(y=.500, alto=.020, fondo=.012),
        specchio=dict(p=(.888, 1.050, .625), l=(.190, .155, .155)),
        muso_ap=[
            dict(q=[('d', 0, .240), ('d', .5, .240), ('f', 1.36, .250), ('f', 1.36, .175), ('d', 0, .175)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .783), ('d', .30, .785), ('d', .408, .789, .006), ('d', .432, .728, .008), ('d', 0, .722)], col=BOCCA, giu=.022, ombra=.6, lontana=1),   # la fessura scura da faro a faro, all'ombra dell'orlo del cofano
            dict(q=[('d', 0, .578), ('d', .530, .570, .05), ('d', .425, .284, .06), ('d', 0, .278)], col=PLAST, giu=.006),   # la cornice di plastica della bocca, un trapezio più largo in alto
            dict(q=[('d', 0, .552), ('d', .488, .545, .035), ('d', .405, .308, .045), ('d', 0, .302)], col=BOCCA, giu=.036, ombra=.8, lontana=1, stecche=[(.336, .014), (.372, .014), (.408, .014)], scol=GRIGLIA),
            dict(q=[('d', .590, .500, .03), ('d', .778, .510, .03), ('d', .778, .385, .03), ('d', .548, .345, .04)], col=PLAST, giu=.008, lontana=1),   # la tasca di plastica, larga, e il fendinebbia in fondo
            dict(ovale=(.672, .430, .054, .046), col=NERO, giu=.026, fendi=(.672, .430, .038)),
        ], targa_ant=(.488, .055),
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
TRATTI['pulce_4'] = variante(_b, muso_fuga=(.012, 0, .024, 1),
    muso=[(.12, .07), (.155, .014), (.185, -.022), (.225, -.03), (.275, -.022), (.31, -.004), (.33, .008), (.4, .008), (.5, .004), (.58, .008), (.615, .016), (.64, .034), (.67, .048), (.72, .061), (.78, .076), (.82, .092), (.855, .122), (.89, .18), (.95, .32)],   # la piastra sporge come un vassoio, tre centimetri davanti alla faccia
    muso_curva=(.03, 2), muso_angolo=[(.2, .08), (.5, .09), (.8, .14)],
    muso_pianta=[   # la stessa scatola a facce: pannello in mezzo, faccetta di sbieco, angolo
        (.2, [(0, 0, .1), (.45, .008, .02), (.56, .062, .02), (.84, .165)]),
        (.34, [(0, 0, .1), (.5, .01, .02), (.6, .034, .02), (.84, .145)]),
        (.62, [(0, 0, .1), (.5, .01, .02), (.62, .028, .03), (.84, .14)]),
        (.78, [(0, 0, .14), (.48, .014, .05), (.62, .05, .06), (.84, .17)])],
    muso_spigoli=[
        dict(p=[(0, .796), (.40, .804), (.50, .826), (.62, .874)], forte=.024, su=.06, giu=.012), dict(p=[(0, .625), (.44, .632), (.82, .664)], forte=.024, su=.014, giu=.10),
        dict(p=[(.545, .33), (.518, .625)], forte=.020, dentro=.022, fuori=.16, sfuma=(.08, .12)),   # lo spigolo in piedi dove finisce la tinta e comincia la plastica
    ], fari=[{**_b['fari'][0], 'giu': .040, 'fondo': 'antracite', 'cornice': dict(larga=.016, sporge=0, col=GRIGIO), 'pezzi': [   # stesso contorno in una cornice di plastica, dentro un proiettore solo, grande, su fondo scuro, e l'angolo di vetro chiaro
        dict(t='lente', p=(.604, .758), r=.049, lati=14, sotto=.006), dict(t='zona', linea=[('f', 1.560, .70), ('f', 1.545, .84)], lato='fuori', fondo='chiara', giu=.010)]}],
    clad=dict(col=GRIGIO, largo=.046, sporge=.012), porta=dict(arco=.060), barre=dict(col=(204, 206, 210), alte=.068, larghe=.034), maniglia_col=GRIGIO, sottoporta=(.345, .340),
    muso_ap=[
        dict(q=[('d', 0, .345), ('d', .420, .345), ('d', .511, .430, .02), ('d', .493, .634, .01), ('d', .70, .650, .1), ('f', 1.46, .662, .06), ('f', 1.33, .56), ('f', 1.25, .53), ('f', 1.25, .175), ('d', 0, .175)], col=GRIGIO, lontana=1),   # la plastica grigia: gli angoli, che sporgono di uno scalino dal pannello in tinta, fino alla ruota e sotto il faro
        dict(q=[('d', 0, .787), ('d', .412, .790, .006), ('d', .452, .648, .01), ('d', 0, .640)], col=GRIGIO, giu=.003, lontana=1),   # la stessa plastica passa da un faro all'altro, con una feritoia
        dict(q=[('d', 0, .744), ('d', .372, .748, .02), ('d', .390, .702, .02), ('d', 0, .696)], col=BOCCA, giu=.018, ombra=.7),
        dict(q=[('d', 0, .448), ('d', .425, .444, .02), ('d', .445, .400, .03), ('d', .410, .362, .02), ('d', 0, .358)], col=BOCCA, giu=.026, ombra=.8, stecche=[(.404, .014)], scol=GRIGLIA),   # bocca stretta e lunga, sopra il vassoio
        dict(ovale=(.606, .553, .052, .048), col=NERO, giu=.018, fendi=(.606, .553, .040)),   # il faretto tondo, subito sotto il faro
        dict(q=[('d', .600, .432), ('d', .760, .440), ('d', .755, .372), ('d', .625, .360)], col=BOCCA, giu=.022, ombra=.8),   # presa bassa, cieca
        dict(q=[('d', 0, .318), ('d', .400, .324, .02), ('d', .472, .452, .01), ('d', .503, .452, .01), ('d', .511, .350, .03), ('d', .420, .200, .03), ('d', 0, .192)], col=ALLUMINIO, giu=-.006, solo='fuga'),   # la piastra, con le due ali che salgono; da lontano senza ali
        dict(q=[('d', 0, .322), ('d', .490, .322), ('d', .430, .175), ('d', 0, .175)], col=ALLUMINIO, solo='lontana', lontana=1),
        dict(q=[('d', .038, .276), ('d', .142, .276), ('d', .142, .248), ('d', .038, .248)], copie=[(0, 0), (.15, 0), (.30, 0)], col=NERO, giu=.012, solo='minuti'),
    ], targa_ant=(.545, .055),
    fianco_ap=[
        dict(q=[('f', -.825, .395, .012), ('f', .640, .395, .012), ('f', .640, .515, .012), ('f', -.880, .515, .012)], col=GRIGIO, giu=-.012, lontana=1),
        dict(q=[('f', -.78, .430, .008), ('f', .600, .430, .008), ('f', .600, .480, .008), ('f', -.805, .480, .008)], col=ALLUMINIO, giu=-.015, solo='fuga'), _b['fianco_ap'][1]],
    coda_ap=[
        dict(q=[('r', 0, .500), ('r', .60, .500, .06), ('f', -1.60, .515, .02), ('f', -1.45, .515), ('f', -1.45, .175), ('r', 0, .175)], col=GRIGIO, lontana=1),
        dict(q=[('r', 0, .380), ('r', .44, .380, .03), ('r', .48, .350, .03), ('r', .40, .215, .03), ('r', 0, .215)], col=ALLUMINIO, giu=-.010),
        dict(ovale=(.09, .297, .052, .017, 4), copie=[(0, 0), (.15, 0), (.30, 0)], col=NERO, giu=.012, solo='minuti'),
        *_b['coda_ap'][2:]],
    specchio=dict(col=GRIGIO), ruota='bosco5', guidata=dict(muso=(.26, .40, .54, .70, .80)), lontana=dict(tol=.050))
CERCHI = {
    'fessure7': dict(lati=16, n=7, mozzo=.44, dentro=.29, fuori=.60, col=(188, 191, 195), lato=(112, 114, 118), bordo=(186, 189, 193), piatta=True, misure=dict(r=.285, larg=.19, quota=.66)),
    'bosco5': dict(lati=16, n=5, mozzo=.30, dentro=.24, fuori=.36, col=(150, 153, 157), lato=(70, 72, 76), bordo=(140, 143, 147), tasselli=.012, misure=dict(r=.305, larg=.195, quota=.63)),
}
