# Scocca `mini`: due volumi, tre porte: la piccola tonda. Cofano corto a guscio, tetto ad arco, coda tronca, montante dietro spesso con un oblò. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES),
# i tratti sono descritti in tools/auto.py.
from auto_tinte import *
AVORIO, SMALTO, CROMO = (232, 227, 212), (120, 9, 14), (212, 213, 215)   # cerchi e finiture chiare; plastica dei fanali; liste lucide
SHAPES = {
    'mini': dict(L=3.57, W=.815, hr=1.48, hh=.85, hb=.95, fa=.7, yD=.97, eD=.14, wr=.288, y0=.17, tw=.74, p3=True, nose=.2, tail=.16, ra=.55, dA=.94, dB=1.81, eC=.67, bz=-.455, zf=.72),
}
SHAPES['biglia_s'] = {**SHAPES['mini'], 'W': .83, 'hr': 1.455, 'y0': .145, 'wr': .295}
CERCHI = {
    'petali5_m': dict(n=5, lati=16, mozzo=.34, dentro=.34, fuori=.47, pancia=.27, cava=.012, tappo=.22, col=AVORIO, lato=(120, 117, 108), bordo=(204, 207, 211), misure=dict(r=.288, larg=.19, quota=.70)),   # cinque petali pieni color avorio, col bordo lucido
    'stella5_m': dict(n=5, lati=16, mozzo=.28, dentro=.24, fuori=.13, cava=.014, tappo=.16, col=(52, 54, 58), lato=(24, 25, 27), bordo=(66, 68, 73), smusso=(150, 153, 158), misure=dict(r=.295, larg=.205, quota=.76, pinza=(196, 24, 28))),   # cinque punte larghe al mozzo e sottili al bordo
}
TRATTI = {
    'mini': dict(
        base=dict(y0=.17, hr=1.48),
        cintura=[(-1.75, 1.030), (-1.2, 1.004), (-.8, .986), (-.3, .968), (.3, .950), (.9, .928), (1.785, .86)],
        fianco=[(.13, .872), (.17, .918), (.22, .952), (.28, .972), (.36, .984), (.46, .992), (.56, .998), (.66, 1.0), (.76, .998), (.84, .989), (.90, .970), (.95, .947), (1.0, .921), (1.06, .893), (1.2, .836), (1.32, .777), (1.44, .708), (1.6, .60)],
        pianta=[(-1.785, .90), (-1.5, .960), (-1.2, 1.0), (-.5, .994), (.3, .988), (1.085, .990), (1.4, .965), (1.785, .885)],
        pianta_alta=[(-1.785, .78), (-1.4, .88), (-1.0, .95), (-.5, .99), (0, 1.0), (.5, .985), (.9, .955), (1.4, .91)],
        # muso: mento dritto, poi una faccia sola che pende indietro fino allo spigolo del cofano
        muso=[(.12, .13), (.16, .075), (.20, .036), (.26, .012), (.34, .002), (.42, 0), (.50, .004), (.58, .017), (.66, .035), (.74, .054), (.80, .070), (.845, .092), (.89, .140), (.95, .27)],
        muso_curva=.168, muso_angolo=[(.2, .24), (.5, .27), (.8, .27)],
        cofano=[(0, .60), (.045, .735), (.085, .808), (.135, .850), (.22, .880), (.38, .912), (.60, .942), (.94, .980), (1.3, 1.0)],
        cofano_bombe=.090, nervatura=dict(davanti=.30, dietro=.50, alta=.012),
        tetto=[(.76, .850), (.94, .966), (1.15, 1.100), (1.36, 1.226), (1.56, 1.331), (1.73, 1.400), (1.88, 1.441), (2.06, 1.467), (2.28, 1.480), (2.5, 1.476), (2.72, 1.457), (2.92, 1.424), (3.10, 1.376), (3.3, 1.30), (3.7, 1.08)],
        tetto_bombe=.066, vetro_curva=.17,
        coda=[(.12, .15), (.17, .080), (.22, .038), (.30, .010), (.40, 0), (.50, .002), (.58, .010), (.66, .022), (.74, .036), (.82, .053), (.90, .078), (.97, .112), (1.04, .164), (1.12, .240), (1.22, .350), (1.34, .496), (1.44, .628), (1.55, .78)],
        coda_curva=.155, coda_angolo=[(.2, .22), (.6, .23), (.95, .20), (1.1, .16), (1.4, .12)],
        smusso=[(-1.785, .07), (-1.0, .08), (0, .075), (.3, .062), (.75, .056), (.95, .080), (1.3, .105), (1.785, .105)],
        archi=(.010, .026, .034), labbro=(.016, .007),
        piega=dict(z=[(-1.7, .905), (-1.2, .890), (0, .858), (1.1, .826)], forte=.008, da=-1.5, a=1.25),
        solchi=[dict(z=[(-1.0, .415), (.9, .395)], forte=-.008, alto=.090, da=-.86, a=.72, sfuma=.3)],
        fondo=.182,
        cofano_filo=dict(d=[(.76, .070), (1.0, .078), (1.26, .094)], punti=[('t', .590, 1.42, .10), ('t', .520, 1.535, .08), ('t', .40, 1.610, .10), ('t', .20, 1.655, .2), ('t', 0, 1.668)], punta=1.26, angolo=('t', .40, 1.610)),
        montante=[(-1.785, .085), (0, .085), (.25, .060), (.9, .056)],
        faro=None, muso_giunto=50, muso_fuga=(.012, 0, .024),
        # ovale in piedi, piccolo, tutto sulla faccia: una parabola grande che lo riempie, nel suo pannello scuro, e la goccia arancio; sotto, staccato, il trattino della casa
        fari=[dict(ovale=(.555, .700, .068, .086), fondo='nero', giu=.036, bombato=.010, cornice=dict(larga=.009, sporge=.005, col=METALLO), pezzi=[
                dict(t='parabola', p=(.555, .712), rx=.052, ry=.056, lontana=1), dict(t='perla', p=(.560, .634), rx=.020, ry=.009, luce='ambra')]),
            dict(aste=[('d', .545, .110, .556, .578)], fondo='led', filo=None, bordo=False, giu=.003, lontano=(228, 239, 255), pezzi=[])],
        portellone=[('r', .505, 1.360), ('r', .530, 1.20, .1), ('r', .535, 1.020)], portellone_giu=[('r', .535, .85, .08), ('r', .525, .69, .08), ('r', .43, .618, .1), ('r', 0, .604)],
        fanali=[dict(ovale=(.637, .905, .066, .070), pezzo=0, col=SMALTO, sporge=.016, anelli=[(.637, .905, .046)]),
            dict(ovale=(.652, .765, .042, .044), pezzo=0, col=SMALTO, sporge=.012, strisce=[dict(ovale=(.652, .765, .022, .023), col=(224, 220, 216), pm=0)])],
        coda_giunto=130, coda_fuga=(.250, .060), coda_paraurti=[('r', .52, .628), ('r', .65, .622)],
        lunotto=[('r', 0, 1.360), ('r', .36, 1.350, .1), ('r', .455, 1.325, .05), ('r', .525, 1.10, .07), ('r', .43, 1.050, .10), ('r', 0, 1.038)], tetto_fine=-1.060,
        vetri=dict(sopra=[(-1.3, .070), (-.3, .062), (.2, .058), (.6, .056), (.95, .054)], chiude=(-.865, -.735), spigolo=.045, cornice=(.012, .015), montante=.040, telaio=.013, specchio=.60, inclina=.13, barra=.038, filo=(.009, METALLO)),
        porta=dict(y=.300, raggio=.06, arco=.05), maniglie=[(.150, .868)], maniglia_col=METALLO,
        sottoporta=(.232, .226),
        specchio=dict(p=(.880, 1.020, .645), l=(.180, .150, .150)),
        fianco_ap=[dict(ovale=(-1.020, 1.172, .086, .086), col=METALLO, solo='fuga'), dict(ovale=(-1.020, 1.172, .076, .076), col=LUCIDO, solo='fuga'), dict(ovale=(-1.020, 1.172, .064, .064), pm=12, col=VETRO, lontana=1)],
        cofano_ap=[dict(q=[('t', 0, 1.660), ('t', .023, 1.659, .002), ('t', .010, .97), ('t', 0, .965)], col=CROMO)],   # la lista chiara: larga al muso, sottile al vetro
        muso_ap=[
            dict(q=[('d', 0, .218), ('d', .45, .218), ('f', 1.36, .228), ('f', 1.36, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .402), ('d', .36, .408, .04), ('d', .535, .440, .02), ('d', .520, .385, .03), ('d', .38, .300, .06), ('d', 0, .286)], col=BOCCA, giu=.026, ombra=.7, lontana=1),
            dict(q=[('d', 0, .438), ('d', .36, .442, .10), ('d', .600, .482, .02), ('f', 1.530, .494, .006), ('f', 1.530, .470, .006), ('d', .600, .456, .02), ('d', .36, .414, .10), ('d', 0, .410)], col=CROMO, giu=-.007, vicina=1),   # la lama chiara sopra la presa, che gira l'angolo
            dict(q=[('d', 0, .856), ('d', .024, .855, .002), ('d', .030, .715, .030), ('d', .016, .676, .014), ('d', 0, .673)], col=CROMO, giu=-.004, vicina=1),   # la lista del cofano scende oltre lo spigolo e finisce a goccia: il nasino
            *[dict(ovale=(x, .346 + .12 * x * x, .030, .036), col=NERO, giu=.038, ombra=.4, solo='minuti') for x in (0, .108, .216, .324)],
        ], targa_ant=(.520, .055),
        coda_ap=[
            dict(q=[('r', 0, .290), ('r', .42, .290, .06), ('r', .56, .265, .06), ('r', .66, .165), ('r', 0, .165)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('r', 0, .498), ('r', .55, .498), ('f', -1.60, .492, .008), ('f', -1.60, .464, .008), ('r', .55, .470), ('r', 0, .470)], col=METALLO, giu=-.007, solo='fuga'),
            *[dict(ovale=(x, y, a, b), col=METALLO, giu=-.004, solo='minuti') for x, y, a, b in ((.637, .905, .075, .079), (.652, .765, .050, .052))],
            dict(q=[('r', .48, .398, .01), ('r', .62, .404, .01), ('r', .625, .374, .01), ('r', .49, .368, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.735, tasca=[('r', 0, .842), ('r', .285, .840, .02), ('r', .300, .668, .02), ('r', 0, .665)], listello=(.200, .822, .013, METALLO)),
        tergilunotto=dict(y=1.062, su=.02, l=.30), antenna=-.98, scarico=[dict(x=-.38, y=.238, z=.050, r=.022, giu=.25)], sportellino=(-1.32, .845, .058),
        ala=dict(x=.46, davanti=.09, lungo=.085, scende=.012, h=.022, sotto=1.345, stop=.12),
        interni=dict(sedile=(150, 118, 88), bordi=(206, 196, 176), pannello=(118, 96, 74), inserto=(206, 196, 176)),
        viste=(.85, -.70), guidata=dict(torce=3.8), ruota='petali5_m', larga_ruota=.19, ruota_dentro=.098, luce=.045,
        ),
}
# la cattiva: più bassa e larga, sopracciglia in tinta che tagliano gli ovali verso il centro, lente nel fumo, bocca all'ingiù con due sfoghi obliqui, narici sul cofano, aletta lunga, quattro scarichi piccoli
TRATTI['biglia_s'] = variante(TRATTI['mini'],
    luce=.040, archi=(.018, .050, .060), gonna=dict(y=.262, fuori=.040, netta=1), sottoporta=(.232, .226),
    muso=[(.12, .045), (.16, .012), (.20, -.018), (.235, -.022), (.27, .000), (.34, .006), (.42, 0), (.50, .004), (.58, .017), (.66, .035), (.74, .054), (.80, .070), (.845, .092), (.89, .140), (.95, .27)],
    nervatura=[dict(davanti=.30, dietro=.50, alta=.020)],
    fari=[dict(ovale=(.555, .700, .070, .086), fondo='fumo', lontano=(38, 40, 44), giu=.038, bombato=.010, taglio=([(.44, .716), (.545, .742), (.67, .790)], 'giu'), cornice=dict(larga=.012, sporge=.006, col=LUCIDO), pezzi=[
            dict(t='lente', p=(.558, .692), r=.040, lontana=1), dict(t='perla', p=(.560, .633), rx=.018, ry=.008, luce='ambra')]),
        dict(q=[('d', .490, .556), ('d', .610, .586), ('d', .610, .570), ('d', .490, .538)], fondo='led', filo=None, bordo=False, giu=.003, lontano=(228, 239, 255), pezzi=[])],
    fanali=[dict(ovale=(.637, .905, .066, .070), pezzo=0, col=(46, 7, 11), sporge=.016, anelli=[(.637, .905, .050)]),
        dict(ovale=(.652, .765, .042, .044), pezzo=0, col=(46, 7, 11), sporge=.012, strisce=[dict(ovale=(.652, .765, .022, .023), col=(224, 220, 216), pm=0)])],
    cofano_ap=[dict(q=[('t', .16, 1.455, .006), ('t', .33, 1.395, .006), ('t', .33, 1.360, .006), ('t', .16, 1.415, .006)], col=NERO, giu=.012)],
    muso_ap=[
        dict(q=[('d', 0, .236), ('d', .50, .236), ('f', 1.36, .250), ('f', 1.36, .165), ('d', 0, .165)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .450), ('d', .30, .446, .05), ('d', .415, .400, .05), ('d', .455, .262, .03), ('d', 0, .262)], col=BOCCA, giu=.036, ombra=.85, lontana=1, stecche=[(.306, .012), (.352, .012), (.398, .012)], scol=GRIGLIA),
        dict(q=[('d', .485, .400, .015), ('d', .665, .470, .02), ('d', .690, .330, .03), ('d', .640, .272, .03), ('d', .512, .264, .02)], col=BOCCA, giu=.034, ombra=.8, lontana=1, stecche=[(.336, .012)], scol=GRIGLIA),
        dict(q=[('d', 0, .706), ('d', .30, .720, .1), ('d', .474, .752, .004), ('d', .474, .728, .004), ('d', .30, .694, .1), ('d', 0, .680)], col=LUCIDO, giu=.012, lontana=1),   # la fessura della casa scende in mezzo e unisce i due sopraccigli: fronte aggrottata
    ], targa_ant=(.515, .055), lontana=dict(piatta=True, tol=.037), vetri=dict(filo=(.009, LUCIDO)),
    fianco_ap=[*TRATTI['mini']['fianco_ap'], *[dict(q=[('f', .74, y), ('f', -.86, y + .012), ('f', -.86, y + .012 - h), ('f', .74, y - h)], col=ANTRACITE, solo='fuga') for y, h in ((.372, .040), (.322, .010))]],
    coda=[(.12, .10), (.17, .045), (.22, .015), (.30, .004), (.40, 0), (.50, .002), (.58, .010), (.66, .022), (.74, .036), (.82, .053), (.90, .078), (.97, .112), (1.04, .164), (1.12, .240), (1.22, .350), (1.34, .496), (1.44, .628), (1.55, .78)],
    coda_ap=[
        dict(q=[('r', 0, .345), ('r', .52, .345, .06), ('r', .62, .250, .04), ('f', -1.58, .230), ('f', -1.58, .165), ('r', 0, .165)], col=LUCIDO, giu=.012, lontana=1),
        dict(q=[('r', .52, .470, .02), ('r', .690, .500, .02), ('r', .700, .400, .02), ('r', .56, .372, .02)], col=NERO, giu=.026, ombra=.6, vicina=1),
    ], estrattore=dict(q=[('r', 0, .318), ('r', .19, .318, .02), ('r', .215, .165), ('r', 0, .165)], giu=.10, pinne=(0, .09)),
    scarico=[dict(x=x, y=.262, z=.018, r=.028, doppio=True, vicina=1) for x in (.300, .375)],
    targa_post=dict(listello=(.200, .822, .013, LUCIDO)),
    specchio=dict(col=LUCIDO), ruota='stella5_m', larga_ruota=.205, ruota_dentro=.085,
    ala=dict(x=.50, lungo=.190, scende=-.004, h=.028, davanti=.11, col=LUCIDO, stop=.15),
    interni=dict(sedile=(54, 55, 58), bordi=(170, 26, 30), pannello=(58, 59, 62), inserto=(170, 26, 30)))
