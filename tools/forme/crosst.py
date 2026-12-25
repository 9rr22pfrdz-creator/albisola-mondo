# Scocca `crosst`: crossover piccolo, cinque porte: una goccia alta sulle ruote, cintura che sale, vetri a mandorla, lunotto coricato; una parte ha il tetto di un altro colore.
# Tre case, tre facce: Acciuffa (crosst), Cinquantona (biglia_x), Giuggiola (giuggiola). Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, PIASTRA = (42, 44, 48), (150, 153, 157)   # plastica non verniciata; piastre basse dei paraurti
SHAPES = {
    'crosst': dict(L=4.2, W=.895, hh=.96, hb=1.08, hr=1.59, dA=1.11, dB=2.02, eC=.71, eD=.15, yD=1.1, fa=.86, ra=.77, wr=.337, y0=.2, tw=.7, nose=.2, tail=.16, bz=-.14, zf=.82, clad=True),
}
SHAPES['biglia_x'] = {**SHAPES['crosst'], 'hr': 1.6, 'W': .9}
SHAPES['giuggiola'] = {**SHAPES['crosst'], 'hr': 1.57, 'W': .885, 'tw': .66}
CERCHI = {
    'pale5s': dict(n=5, lati=16, mozzo=.34, dentro=.33, fuori=.70, tappo=.16, col=(56, 58, 62), lato=(20, 21, 23), bordo=(150, 153, 158), smusso=(120, 123, 128), misure=dict(r=.337, larg=.22, quota=.72)),   # cinque pale piene, scure, col filo chiaro
    'raggi10': dict(n=10, lati=16, mozzo=.28, dentro=.085, fuori=.135, tappo=.17, col=(190, 193, 197), lato=(88, 90, 94), bordo=(196, 199, 203), misure=dict(r=.337, larg=.22, quota=.71)),   # dieci razze sottili, chiare
    'doppie6': dict(n=6, lati=16, coppia=.34, mozzo=.26, dentro=.13, fuori=.19, tappo=.15, col=(200, 203, 207), lato=(22, 23, 25), bordo=(58, 60, 64), smusso=(34, 35, 38), misure=dict(r=.337, larg=.22, quota=.73)),   # sei razze doppie lucide su fondo nero
}
TRATTI = {
    'crosst': dict(
        base=dict(y0=.2, hr=1.59), vetro_lontano=0,
        cintura=[(-2.1, 1.205), (-1.6, 1.168), (-1.07, 1.130), (-.5, 1.100), (0, 1.080), (.5, 1.060), (.99, 1.038), (2.1, .94)],
        fianco=[(.16, .895), (.20, .925), (.25, .950), (.30, .966), (.36, .973), (.45, .976), (.56, .985), (.68, .997), (.77, 1.0), (.85, .996), (.92, .981), (.99, .950), (1.05, .914), (1.18, .838), (1.32, .752), (1.44, .678), (1.6, .565)],
        pianta=[(-2.1, .905), (-1.75, .960), (-1.33, 1.0), (-.6, .990), (.3, .982), (1.0, .984), (1.3, .980), (1.65, .945), (2.1, .855)],
        pianta_alta=[(-2.1, .76), (-1.7, .850), (-1.25, .925), (-.6, .982), (0, 1.0), (.5, .985), (1.0, .950), (1.5, .90)],
        # il davanti: un volume solo, gonfio e liscio, con la punta alta sotto la bocca e il mento che scappa indietro. È una delle poche tonde davvero: uno spigolo solo, il baffo che regge la bocca, e lo scalino sulla plastica
        muso=[(.16, .17), (.20, .118), (.25, .086), (.31, .064), (.375, .050), (.40, .036), (.46, .022), (.53, .010), (.60, .002), (.66, 0), (.71, .003), (.745, .016), (.79, .030), (.84, .048), (.88, .076), (.92, .128), (.97, .24)],
        muso_curva=(.095, 2), muso_angolo=[(.2, .24), (.5, .27), (.85, .30)],
        muso_pianta=dict(curva=.05, sezioni=[
            (.26, [(0, 0, .25), (.56, .012, .06), (.885, .150)]),
            (.62, [(0, 0, .25), (.52, .012, .12), (.885, .185)]),
            (.90, [(0, 0, .25), (.42, .014, .14), (.885, .250)])]),
        muso_spigoli=[
            dict(p=[(0, .700), (.18, .716), (.40, .758), (.56, .772)], forte=.020, su=.016, giu=.16, sfuma=.14),   # il baffo: dal mezzo sale e muore nel faro
            dict(p=[(0, .388), (.50, .392), (.62, .422), (.88, .460)], forte=.014, su=.10, giu=.012)],   # lo scalino sulla plastica
        muso_fuga=(.012, 0, .024),
        cofano=[(0, .780), (.045, .848), (.10, .900), (.19, .946), (.33, .980), (.54, 1.008), (.80, 1.030), (1.11, 1.050), (1.42, 1.07)],
        cofano_bombe=.080, nervatura=dict(davanti=.34, dietro=.62, alta=.026, alta_vetro=.022),
        gobbe=[dict(x=0, piatta=.08, largo=.24, alta=[(1.05, 0), (1.22, -.004), (1.42, -.013), (1.8, -.017), (2.05, 0)])],   # la conca larga in mezzo al cofano
        tetto=[(.90, .915), (1.11, 1.055), (1.34, 1.212), (1.58, 1.366), (1.80, 1.482), (2.00, 1.552), (2.20, 1.581), (2.46, 1.590), (2.8, 1.586), (3.1, 1.570), (3.35, 1.546), (3.55, 1.518), (4.1, 1.42)],
        tetto_bombe=.054, vetro_curva=.18,
        coda=[(.16, .19), (.20, .125), (.25, .070), (.33, .026), (.43, .004), (.53, 0), (.63, .005), (.72, .014), (.84, .026), (.94, .040), (1.02, .060), (1.09, .100), (1.20, .200), (1.33, .342), (1.45, .482), (1.6, .68)],
        coda_piega=dict(y=.650, alto=.022, fondo=.012), coda_curva=.14, coda_angolo=[(.2, .24), (.6, .24), (1.0, .20), (1.15, .15), (1.5, .11)],
        smusso=[(-2.1, .06), (-1.3, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .125), (2.1, .14)],
        archi=(.012, .024, .042), labbro=(.016, .007),
        piega=dict(z=[(-2.0, 1.040), (-1.3, 1.000), (-.5, .950), (.3, .912), (1.2, .880)], forte=.012, da=-2.0, a=1.3),
        solchi=[dict(z=[(-1.0, .680), (-.2, .625), (.8, .560)], forte=-.022, alto=.130, da=-1.0, a=.85, sfuma=.40)],
        fondo=.226,
        cofano_filo=dict(d=[(.82, .078), (1.2, .086), (1.50, .092)], punti=[('t', .690, 1.66, .08), ('t', .642, 1.765, .06), ('t', .558, 1.815, .02), ('t', .526, 1.895, .02), ('t', .430, 1.925, .03), ('t', .22, 1.945, .2), ('t', 0, 1.953)], punta=1.53, angolo=('t', .430, 1.925)),
        montante=[(-2.1, .080), (-1.42, .076), (-1.05, .046), (0, .042), (.25, .050), (.95, .056)],
        # contorno a gradino: basso accanto alla fascia nera, poi uno scalino in su e uno in giù e il faro prende tutta l'altezza
        faro=[('f', 1.635, .892, .02), ('f', 1.715, .758, .03), ('d', .745, .715, .03), ('d', .575, .712, .018), ('d', .565, .782, .012), ('d', .430, .792, .01)], faro_giunto=1, muso_giunto=50,
        faro_dentro=dict(fondo='nero', giu=.038, pezzi=[
            dict(t='cubi', linea=[('d', .606, .792), ('f', 1.740, .797)], n=3, lato=(.036, .032), file=2, passo=.060),   # sei tasselli a scacchiera: nessun'altra li ha
            dict(t='guida', linea=[('d', .440, .838), ('d', .556, .838, .006), ('d', .566, .872, .006), ('f', 1.660, .880)], largo=.013, lontana=1)]),
        portellone=[('r', .570, 1.465), ('r', .625, 1.29, .1), ('r', .655, 1.110)], portellone_giu=[('r', .650, .92, .05), ('r', .640, .80, .05), ('r', .600, .700, .05), ('r', .48, .660, .08), ('r', 0, .652)],
        # goccia coricata: grossa sul parafango, si assottiglia verso il centro; la luce corre in orizzontale e si interrompe
        fanale=[('r', .605, 1.062, .04), ('r', .400, 1.000, .04), ('r', .335, .966, .012), ('r', .410, .938, .04), ('r', .610, .868, .08), ('r', .74, .840, .05), ('f', -1.90, .842, .07), ('f', -1.715, .930, .07), ('f', -1.675, 1.060, .05), ('f', -1.79, 1.112, .06)],
        fanale_giunto=5, coda_giunto=134, coda_fuga=(.050, -.150), coda_paraurti=[('r', .600, .672), ('r', .72, .655)],
        fanale_dentro=dict(col=(76, 7, 11), anelli=(), strisce=[
            dict(q=[('r', .395, .985, .006), ('r', .575, 1.010, .006), ('r', .575, .966, .006), ('r', .395, .960, .006)], col=(228, 28, 34)),
            dict(q=[('r', .632, 1.020, .006), ('f', -1.90, 1.045, .02), ('f', -1.73, 1.050, .008), ('f', -1.73, 1.004, .008), ('f', -1.90, .998, .02), ('r', .632, .974, .006)], col=(228, 28, 34)),
            dict(q=[('r', .640, .940, .008), ('r', .72, .945, .008), ('r', .72, .905, .008), ('r', .640, .910, .008)], col=(224, 220, 216), pm=0, solo='fuga')]),
        lunotto=[('r', 0, 1.470), ('r', .44, 1.462, .1), ('r', .540, 1.440, .03), ('r', .632, 1.190, .035), ('r', .580, 1.140, .05), ('r', 0, 1.126)], tetto_fine=-1.42,
        vetri=dict(sopra=[(-1.6, .062), (-.3, .056), (.3, .052), (.95, .052)], coda=[(-1.52, .040), (-1.02, 0)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.68, inclina=.13, barra=.040),
        porta=dict(y=.385, raggio=.06, arco=.060), maniglie=[(.160, .960), (.160, .995)],
        sottoporta=(.365, .365),
        specchio=dict(p=(.955, 1.120, .74), l=(.200, .155, .170), pm=15),
        muso_ap=[
            # la plastica sale un centimetro sopra lo scalino e lo segue: se finisce sotto, il risvolto resta in tinta e fa un filo d'ombra a denti
            dict(q=[('d', 0, .400), ('d', .44, .403), ('d', .49, .406), ('d', .53, .4125), ('d', .57, .422), ('d', .61, .432), ('d', .66, .443), ('d', .72, .452), ('d', .77, .459), ('f', 1.70, .468), ('f', 1.636, .474), ('f', 1.50, .490), ('f', 1.50, .10), ('d', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, .846), ('d', .425, .866), ('d', .425, .784), ('d', .20, .740, .10), ('d', 0, .722)], col=LUCIDO, giu=.016, lontana=1, stecche=[(.826, .011), (.796, .006)], scol=METALLO),
            dict(q=[('d', 0, .864), ('d', .140, .866, .008), ('d', .098, .720, .015), ('d', 0, .710)], pm=1, mpm=1, col=BIANCO, giu=-.008, lontana=1),
            dict(q=[('d', 0, .362), ('d', .46, .366, .03), ('d', .50, .340, .02), ('d', .46, .304, .02), ('d', 0, .300)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.331, .012)], scol=(60, 62, 66)),
            dict(q=[('d', 0, .287), ('d', .42, .290, .02), ('d', .50, .270, .02), ('d', .42, .236, .02), ('d', 0, .233)], col=PIASTRA, giu=-.008, vicina=1),
            dict(q=[('d', .600, .538, .012), ('d', .762, .552, .012), ('d', .766, .482, .02), ('d', .628, .472, .02)], col=NERO, giu=.018, ombra=.5, vicina=1),   # la lama d'angolo, corta e opaca, con la freccia dentro
        ], targa_ant=(.462, .055),
        fari=[dict(q=[('d', .628, .520, .006), ('d', .742, .531, .006), ('d', .744, .498, .006), ('d', .640, .490, .006)], fondo='ambra', giu=.004, pezzo=6, pezzi=[])],
        coda_ap=[
            dict(q=[('r', 0, .600), ('r', .72, .610), ('f', -1.90, .612), ('f', -1.45, .600), ('f', -1.45, .10), ('r', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('r', 0, .345), ('r', .40, .345, .02), ('r', .48, .318, .02), ('r', .38, .222, .03), ('r', 0, .218)], col=PIASTRA, giu=-.008, vicina=1),
            dict(q=[('r', .56, .515, .01), ('r', .73, .520, .01), ('r', .73, .482, .01), ('r', .58, .478, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.810, tasca=[('r', 0, .880), ('r', .285, .877, .02), ('r', .30, .742, .02), ('r', 0, .739)]),
        clad=dict(largo=.050, sporge=.012, col=GREZZO),
        ala=dict(x=.555, davanti=.10, lungo=.19, scende=.024, h=.034, sotto=1.485, stop=.15, pm=15),
        tergilunotto=dict(y=1.145, su=.02, l=.34), antenna=-1.34, sportellino=(-1.52, .900, .064),
        fianco_ap=[dict(q=[('f', .74, .355), ('f', .68, .425, .02), ('f', -.80, .545, .03), ('f', -.93, .355)], col=GREZZO, giu=-.008, lontana=1)],
        ruota='pale5s', larga_ruota=.22, ruota_dentro=(.115, .098), luce=.050,
        guidata=dict(passo=1.5, anelli=(.030, .060, .110, .180, .265)), lontana=dict(tol=.064, piatta=True),
        ),
}
# Cinquantona (casa Fiaccola): la piccola tonda gonfiata. Cofano bombato, fari ovali in piedi cerchiati di nero, fessura a sorriso piatto, fanali tondi doppi
TRATTI['biglia_x'] = variante(TRATTI['crosst'],
    cintura=[(-2.1, 1.165), (-1.6, 1.140), (-1.07, 1.116), (-.5, 1.096), (0, 1.082), (.5, 1.068), (.99, 1.050), (2.1, .96)],
    fianco=[(.16, .870), (.20, .905), (.25, .935), (.30, .954), (.36, .966), (.45, .980), (.56, .993), (.66, 1.0), (.75, 1.0), (.84, .991), (.92, .970), (.99, .938), (1.05, .902), (1.18, .828), (1.32, .746), (1.44, .672), (1.6, .555)],
    pianta=[(-2.1, .885), (-1.75, .955), (-1.33, 1.0), (-.6, .988), (.3, .980), (1.0, .985), (1.3, .982), (1.65, .945), (2.1, .835)],
    # il davanti: in mezzo un grugno largo che sporge fra i due fari, ognuno nella sua gobba; sotto, il paraurti è un vassoio tutto a un arco, ed è la punta
    muso=[(.16, .15), (.20, .085), (.24, .040), (.30, .012), (.38, 0), (.48, 0), (.545, .004), (.565, .018), (.60, .026), (.70, .026), (.78, .032), (.84, .050), (.89, .088), (.94, .165), (.99, .29), (1.10, .528), (1.60, 1.586)],
    muso_curva=(.05, 2.2), muso_angolo=[(.2, .24), (.5, .28), (.85, .36), (1.10, .40)],
    muso_pianta=dict(curva=.03, sezioni=[
        (.30, [(0, 0, .20), (.40, .024, .12), (.58, .060, .12), (.92, .270)]),
        (.54, [(0, 0, .20), (.40, .024, .12), (.58, .060, .12), (.92, .270)]),
        (.64, [(0, -.020, .20), (.39, 0, .02), (.45, .045, .03), (.92, .300)]),
        (.88, [(0, -.016, .20), (.35, .012, .02), (.42, .056, .03), (.92, .330)]),
        (1.12, [(0, 0, .20), (.35, .023, .02), (.42, .035, .03), (.92, .194)])]),   # sopra il cofano, il giro dei montanti di sempre
    muso_spigoli=creste(
        (dict(p=[(0, .872), (.24, .876), (.44, .890)], forte=.016, su=.09, giu=.012, sfuma=.22), (), ()),   # l'orlo del cofano, che gira sopra il grugno
        (dict(p=[(0, .254), (.50, .259), (.84, .314)], forte=.022, su=.026, giu=.03, sfuma=.30), (), (-.022, .022))),
    cofano=[(0, .745), (.045, .826), (.10, .890), (.19, .950), (.32, .998), (.50, 1.034), (.78, 1.058), (1.11, 1.068), (1.42, 1.085)], cofano_bombe=.110, nervatura=dict(davanti=.10, dietro=.18, alta=.012, alta_vetro=.008), gobbe=None,
    tetto=[(.90, .930), (1.11, 1.070), (1.33, 1.226), (1.55, 1.374), (1.76, 1.485), (1.97, 1.552), (2.20, 1.584), (2.48, 1.590), (2.8, 1.583), (3.1, 1.560), (3.35, 1.524), (3.55, 1.482), (4.1, 1.34)], tetto_bombe=.075,
    coda=[(.16, .17), (.20, .11), (.25, .062), (.33, .022), (.43, .003), (.53, 0), (.63, .004), (.74, .016), (.86, .036), (.96, .062), (1.05, .100), (1.13, .155), (1.23, .250), (1.34, .375), (1.45, .510), (1.6, .71)],
    coda_piega=dict(y=.630, alto=.018, fondo=.008), coda_curva=.175,
    piega=dict(z=[(-2.0, 1.035), (-1.3, 1.010), (-.5, .985), (.3, .965), (1.3, .945)], forte=.010, da=-1.56, a=1.4),
    cofano_filo=dict(d=[(.82, .080), (1.2, .094), (1.42, .110)], punti=[('t', .690, 1.54, .10), ('t', .625, 1.735, .12), ('t', .47, 1.858, .10), ('t', .22, 1.945, .2), ('t', 0, 1.957)], punta=1.42, angolo=('t', .47, 1.858)),
    faro=None, faro_dentro=None, muso_fuga=(.012, 0, .024),
    fari=[dict(ovale=(.603, .782, .108, .086), fondo='cromo', giu=.046, bombato=.012, cornice=dict(larga=.018, sporge=.004, col=LUCIDO), pezzi=[   # ovale coricato: guarda, non strabuzza
            dict(t='lente', p=(.562, .786), r=.046, lontana=1, lati=14), dict(t='parabola', p=(.655, .776), r=.044, lati=14)]),
        dict(aste=[('d', .592, .170, .600, .628)], fondo='led', filo=None, bordo=False, giu=.003, lontano=(228, 239, 255), pezzo=6, pezzi=[]),
        dict(ovale=(.700, .432, .034, .026), fondo='ambra', giu=.004, pezzo=6, pezzi=[])],
    fanale=None, fanale_dentro=None, coda_giunto=130, coda_fuga=(.300, .060), coda_paraurti=[('r', .590, .665), ('r', .72, .662)],
    fanali=[dict(ovale=(.707, .982, .084, .086), pezzo=0, col=(120, 9, 14), sporge=.018, anelli=[(.707, .982, .058)]),
        dict(ovale=(.712, .796, .074, .076), pezzo=0, col=(120, 9, 14), sporge=.018, strisce=[dict(ovale=(.712, .796, .038, .040), col=(224, 220, 216), pm=0)])],
    portellone=[('r', .560, 1.470), ('r', .598, 1.30, .1), ('r', .605, 1.110)], portellone_giu=[('r', .600, .90, .05), ('r', .590, .78, .06), ('r', .55, .690, .08), ('r', .40, .660, .08), ('r', 0, .652)],
    lunotto=[('r', 0, 1.470), ('r', .42, 1.460, .1), ('r', .520, 1.430, .05), ('r', .580, 1.200, .06), ('r', .50, 1.140, .10), ('r', 0, 1.126)],
    vetri=dict(sopra=[(-1.6, .070), (-.3, .062), (.3, .056), (.95, .054)], coda=[(-1.145, .060), (-.78, 0)]),
    specchio=dict(p=(.960, 1.125, .74), l=(.190, .165, .170), pm=1),
    cofano_ap=[dict(q=[('t', 0, 1.885), ('t', .019, 1.884), ('t', .015, 1.17), ('t', 0, 1.165)], col=METALLO)],
    muso_ap=[
        dict(q=[('d', 0, .232), ('d', .50, .237), ('d', .74, .272), ('f', 1.70, .310), ('f', 1.50, .350), ('f', 1.50, .10), ('d', 0, .14)], col=GREZZO, lontana=1),
        dict(q=[('d', 0, .840), ('d', .315, .846, .012), ('d', .335, .822, .010), ('d', .300, .796, .012), ('d', 0, .790)], col=LUCIDO, giu=.014, lontana=1, stecche=[(.818, .012)], scol=METALLO),   # il baffo sottile in cima al grugno
        dict(q=[('d', 0, .418), ('d', .40, .420, .04), ('d', .468, .376, .04), ('d', .42, .331, .04), ('d', 0, .327)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.373, .014)], scol=(60, 62, 66)),
        dict(q=[('d', 0, .218), ('d', .40, .221, .02), ('d', .47, .205, .02), ('d', .40, .176, .02), ('d', 0, .172)], col=PIASTRA, giu=-.010, vicina=1),
        dict(q=[('d', .610, .470, .02), ('d', .770, .482, .02), ('d', .776, .398, .03), ('d', .640, .378, .03)], col=NERO, giu=.016, ombra=.5, vicina=1),   # la tasca coricata, con la freccia dentro
        dict(aste=[('d', .592, .186, .592, .636)], col=NERO),   # la cornice del trattino di luce
    ], targa_ant=(.485, .055), targa_post=dict(listello=(.270, .902, .012, PLAST)),
    fianco_ap=[dict(q=[('f', .74, .355), ('f', .70, .425, .02), ('f', -.83, .425, .02), ('f', -.93, .355)], col=GREZZO, giu=-.008)],
    ruota='raggi10', guidata=dict(passo=1.95, muso=(.30, .40, .48, .545, .575, .60, .65, .71, .78, .84)), vicina=dict(muso=(.32, .54, .76)), lontana=dict(tol=.070, corda=.12),
    )
# Giuggiola (casa Nespola): bassa di tetto e gonfia di parafanghi. Luce ad angolo in alto, faro squadrato sotto nella plastica nera, trapezio stretto con due traverse, gomiti spezzati dietro
TRATTI['giuggiola'] = variante(TRATTI['crosst'],
    cintura=[(-2.1, 1.225), (-1.6, 1.188), (-1.07, 1.148), (-.5, 1.118), (0, 1.098), (.5, 1.080), (.99, 1.060), (2.1, .96)],
    pianta=[(-2.1, .885), (-1.75, .965), (-1.33, 1.0), (-.8, .966), (-.1, .938), (.5, .948), (.95, .982), (1.27, 1.0), (1.65, .958), (2.1, .850)],
    pianta_alta=[(-2.1, .72), (-1.7, .815), (-1.25, .900), (-.6, .972), (0, 1.0), (.5, .985), (1.0, .950), (1.5, .90)],
    # il davanti a tre piani: l'orlo del cofano, sotto una fascia nera rientrata, poi il paraurti gonfio con le guance avanti quanto il mezzo, e il mento nero più indietro. Il cofano è stretto e piatto, ai suoi lati i parafanghi si alzano in due creste
    muso=[(.16, .16), (.20, .105), (.25, .078), (.32, .066), (.385, .060), (.405, .040), (.425, .014), (.47, .004), (.54, 0), (.61, .003), (.67, .014), (.715, .032), (.745, .058), (.78, .072), (.83, .074), (.865, .078), (.90, .108), (.94, .180), (1.00, .330)], muso_piega=None,
    muso_curva=(.04, 2), muso_angolo=[(.2, .16), (.5, .20), (.85, .22)],
    muso_pianta=[
        (.26, [(0, 0, .16), (.50, .040, .04), (.72, .095, .04), (.875, .220)]),
        (.58, [(0, 0, .16), (.40, .034, .06), (.68, .058, .07), (.875, .215)]),
        (.70, [(0, 0, .16), (.38, .036, .05), (.68, .090, .06), (.875, .250)]),
        (.86, [(0, 0, .16), (.46, .030, .06), (.66, .115, .06), (.875, .330)])],
    muso_spigoli=[
        dict(p=[(0, .646), (.08, .647), (.20, .654), (.44, .713), (.66, .785)], curva=.05, forte=.016, su=.014, giu=.12, sfuma=(.02, .10)),   # il labbro del paraurti: una V larga
        dict(p=[(0, .878), (.44, .880), (.68, .902)], forte=.016, su=.08, giu=.014, sfuma=.22)],   # l'orlo del cofano sulla fascia
    cofano=[(0, .800), (.05, .858), (.09, .892), (.18, .936), (.33, .978), (.54, 1.010), (.80, 1.036), (1.11, 1.058), (1.42, 1.08)], cofano_bombe=.050, nervatura=dict(davanti=.34, dietro=.62, alta=.010, alta_vetro=.022),
    gobbe=[dict(x=.70, piatta=.03, largo=.17, alta=[(.98, 0), (1.36, .046), (1.66, .060), (1.97, 0)])],
    tetto=[(.90, .925), (1.11, 1.065), (1.33, 1.222), (1.55, 1.374), (1.75, 1.478), (1.95, 1.535), (2.15, 1.558), (2.40, 1.560), (2.7, 1.545), (3.0, 1.514), (3.3, 1.468), (3.55, 1.415), (4.1, 1.27)],
    coda=[(.16, .19), (.20, .125), (.25, .070), (.33, .026), (.43, .004), (.53, 0), (.63, .005), (.74, .016), (.86, .032), (.95, .050), (1.03, .080), (1.10, .140), (1.19, .255), (1.30, .400), (1.41, .550), (1.55, .75)],
    archi=(.014, .034, .058),
    piega=dict(z=[(-2.0, 1.060), (-1.3, 1.030), (-.6, .975), (0, .900), (.6, .800)], forte=.016, da=-1.54, a=.7),
    cofano_filo=dict(d=[(.82, .080), (1.2, .092), (1.50, .100)], punti=[('t', .600, 1.66, .06), ('t', .560, 1.81, .06), ('t', .48, 1.905, .08), ('t', .22, 1.944, .2), ('t', 0, 1.952)], punta=1.52, angolo=('t', .48, 1.905)),
    faro=None, faro_dentro=None, muso_fuga=(.012, 0, .024),
    fari=[dict(q=[('t', .588, 1.850, .01), ('t', .690, 1.750, .03), ('t', .732, 1.552, .01), ('t', .668, 1.585, .02), ('t', .618, 1.720, .02)], fondo='antracite', giu=.014, pezzi=[   # la scheggia coricata sulla cresta: si vede dal posto di guida
            dict(t='guida', linea=[('t', .612, 1.822), ('t', .672, 1.735, .02), ('t', .710, 1.575)], largo=.018, lontana=1)]),
        dict(q=[('d', .540, .688, .04), ('d', .715, .692, .05), ('d', .715, .530, .05), ('d', .540, .526, .05)], fondo='antracite', giu=.042, cornice=dict(larga=.012, sporge=.006, col=PLAST), pezzi=[   # sta sulla scocca, come sulle altre: se cade il paraurti il faro resta, intero e col suo vetro
            dict(t='lente', p=(.628, .648), rx=.066, ry=.032, quadro=5, lati=12), dict(t='lente', p=(.628, .570), rx=.066, ry=.032, quadro=5, lati=12)])],
    portellone=[('r', .530, 1.360), ('r', .590, 1.24, .1), ('r', .622, 1.090)], portellone_giu=[('r', .630, .92, .05), ('r', .620, .80, .05), ('r', .585, .700, .05), ('r', .46, .660, .08), ('r', 0, .652)],
    # il gomito della casa, spezzato in due: un braccio coricato sul parafango, uno in piedi sullo spigolo, e fra i due la lamiera
    fanale=None, fanale_dentro=None, coda_giunto=130, coda_fuga=(.440, .075), coda_paraurti=[('r', .600, .668), ('r', .72, .662)],
    fanali=[dict(q=[('r', .655, 1.066, .012), ('r', .770, 1.066, .03), ('f', -1.50, 1.088, .008), ('f', -1.61, 1.008, .02), ('r', .790, .982, .03), ('r', .655, .980, .012)], pezzo=0, sporge=.012, strisce=[
            dict(q=[('r', .668, 1.045, .006), ('r', .775, 1.045, .02), ('f', -1.60, 1.060, .006), ('f', -1.64, 1.028, .006), ('r', .785, 1.004, .02), ('r', .668, 1.003, .006)], col=(228, 28, 34))]),
        dict(q=[('r', .672, .942, .012), ('r', .806, .944, .02), ('r', .806, .762, .03), ('r', .742, .728, .02), ('r', .712, .738, .015)], pezzo=0, sporge=.012, strisce=[
            dict(q=[('r', .700, .922, .006), ('r', .786, .924, .008), ('r', .786, .840, .006), ('r', .712, .838, .006)], col=(228, 28, 34)),
            dict(q=[('r', .722, .822, .006), ('r', .784, .824, .006), ('r', .782, .775, .008), ('r', .732, .768, .006)], col=(224, 220, 216), pm=0, solo='fuga')])],
    lunotto=[('r', 0, 1.372), ('r', .40, 1.362, .1), ('r', .490, 1.340, .03), ('r', .582, 1.170, .035), ('r', .530, 1.130, .05), ('r', 0, 1.116)], tetto_fine=-1.36,
    vetri=dict(sopra=[(-1.6, .080), (-.3, .080), (.3, .074), (.95, .060)], coda=[(-1.45, .030), (-.95, 0)], divisori=[(-1.107, .110)]),
    maniglie=[(.160, .975), dict(q=[('f', -1.070, 1.235, .012), ('f', -1.080, 1.330, .015), ('f', -1.132, 1.326, .015), ('f', -1.116, 1.250, .015)], col=NERO, giu=.014, ombra=.6, solo='minuti')],
    specchio=dict(p=(.945, 1.135, .74), l=(.205, .140, .170), col=LUCIDO),
    muso_ap=[
        dict(q=[('d', 0, .406), ('d', .50, .408), ('d', .76, .416), ('f', 1.70, .430), ('f', 1.60, .450, .05), ('f', 1.50, .470), ('f', 1.50, .10), ('d', 0, .14)], col=GREZZO, lontana=1),   # solo il mento: la guancia è lamiera
        dict(q=[('d', 0, .847), ('d', .46, .851, .02), ('d', .640, .876, .015), ('d', .632, .822, .015), ('d', .44, .754, .06), ('d', .20, .692, .05), ('d', 0, .684)], col=BOCCA, giu=.022, ombra=.75, lontana=1, rombi=(.094, .062, .008)),   # la fascia rientrata, larga quasi quanto l'auto, che in mezzo scende a V
        dict(q=[('d', 0, .850), ('d', .165, .850, .008), ('d', .118, .690, .010), ('d', 0, .686)], col=NERO, giu=.012, lontana=1),
        *[dict(q=[('d', 0, y + .015), ('d', x, y + .015), ('d', x - .009, y - .015), ('d', 0, y - .015)], col=(172, 175, 179), giu=.006) for x, y in ((.146, .806), (.128, .745))],   # le due traverse del trapezio: a parte e non come listelli, così ci sono tutte e due anche nel modello vicino
        dict(q=[('d', 0, .372), ('d', .46, .373, .03), ('d', .53, .300, .03), ('d', 0, .296)], col=NERO, giu=.030, ombra=.8, stecche=[(.334, .012)], scol=(60, 62, 66)),
        dict(q=[('d', 0, .278), ('d', .44, .280, .02), ('d', .53, .258, .02), ('d', .42, .204, .03), ('d', 0, .200)], col=PIASTRA, giu=-.008, vicina=1),
    ], targa_ant=(.485, .055),
    ala=dict(x=.500, davanti=.10, lungo=.19, scende=.034, h=.034, sotto=1.385, stop=.15),
    fianco_ap=[dict(q=[('f', .74, .355), ('f', .68, .470, .02), ('f', -.10, .455, .10), ('f', -.86, .560, .02), ('f', -.93, .355)], col=GREZZO, giu=-.008)],
    ruota='doppie6', guidata=dict(passo=1.85, muso=(.31, .405, .425, .50, .58, .636, .72, .80)), vicina=dict(muso=(.33, .47, .56, .80)), lontana=dict(tol=.078, corda=.12),
    )
