# Scocca `utilitaria`: due volumi, cinque porte. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'utilitaria': dict(L=4.02, W=.865, hh=.86, hb=.98, hr=1.47, dA=1.0, dB=1.8, eC=.46, eD=.1, yD=1.02, fa=.75, ra=.69, wr=.31, y0=.17, tw=.72, nose=.18, tail=.16, bz=-.29, zf=.79, zd=-1.27),
}
SHAPES['utilitaria_s'] = {**SHAPES['utilitaria'], 'hr': 1.44, 'y0': .14, 'wr': .32}

# ---- tratti: quote y da terra; z misurate come in SHAPES (d = distanza dal muso, e = dalla coda) o assolute dove è scritto; larghezze in quote di W
TRATTI = {
    'utilitaria': dict(
        base=dict(y0=.17, hr=1.47), vetro_lontano=0,
        cintura=[(-1.95, 1.128), (-1.3, 1.088), (-.32, 1.014), (.5, .955), (1.0, .920), (2.0, .85)],                   # z, y: filo basso dei vetri
        fianco=[(.13, .885), (.17, .928), (.215, .964), (.26, .981), (.31, .984), (.37, .980), (.46, .984), (.58, .996), (.70, 1.0), (.80, .997), (.88, .985), (.94, .966), (1.0, .938), (1.06, .904), (1.2, .836), (1.35, .756), (1.47, .686), (1.65, .57)],   # y (con la cintura a 1), larghezza
        pianta=[(-2.01, .95), (-1.6, .982), (-1.2, 1.0), (-.3, 1.0), (.6, .996), (1.2, .984), (1.6, .955), (2.01, .90)],   # z: quanto si stringe in pianta
        pianta_alta=[(-2.0, .82), (-1.6, .895), (-1.2, .95), (-.6, .988), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .9)],
        muso=[(.12, .19), (.16, .12), (.20, .062), (.26, .026), (.34, .008), (.44, 0), (.54, .001), (.63, .004), (.70, .013), (.76, .034), (.81, .070), (.86, .135), (.94, .28)],   # y, arretramento al centro
        muso_piega=dict(y=.622, alto=.022, fondo=.015), muso_curva=.165, muso_angolo=[(.2, .26), (.5, .30), (.8, .34)],   # piega: gradino orizzontale, sopra la lamiera rientra
        cofano=[(0, .690), (.05, .752), (.11, .805), (.20, .849), (.34, .888), (.54, .922), (.78, .950), (1.0, .969), (1.3, .99)],    # d, y
        cofano_bombe=.082, nervatura=dict(davanti=.36, dietro=.56, alta=.016),
        tetto=[(.80, .842), (1.0, .978), (1.2, 1.116), (1.45, 1.272), (1.63, 1.363), (1.78, 1.412), (2.0, 1.446), (2.3, 1.465), (2.7, 1.469), (3.1, 1.452), (3.45, 1.420), (3.7, 1.388), (4.1, 1.32)],   # d, y (parabrezza e tetto)
        tetto_bombe=.05, vetro_curva=.17,
        coda=[(.12, .20), (.17, .12), (.22, .065), (.30, .025), (.42, .003), (.52, 0), (.59, .008), (.635, .030), (.67, .048), (.75, .060), (.88, .074), (1.0, .098), (1.06, .124), (1.2, .232), (1.36, .368), (1.5, .49)],   # y, avanzamento al centro
        coda_piega=dict(y=.452, alto=.020, fondo=.010), coda_curva=.12, coda_angolo=[(.2, .20), (.6, .20), (.95, .16), (1.1, .12), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .13), (2, .14)],          # z: raggio fra fianco e tetto o cofano
        archi=(.010, .018, .028), labbro=(.016, .007),                                                                   # bordo, parafango davanti, dietro; labbro: gli ultimi 16 mm girano in dentro di 7
        piega=dict(z=[(-1.9, .892), (-1.2, .853), (-.6, .824), (.2, .790), (1.1, .752)], forte=.013, da=-1.92, a=1.16),
        # linee e aperture. Ogni punto: ('f', z, y) visto di fianco, ('d', x, y) davanti, ('r', x, y) da dietro, ('t', x, z) dall'alto; l'ultimo numero è il raggio dello spigolo
        fondo=.185,                                                                       # quota del bordo basso
        cofano_filo=dict(d=[(.86, .075), (1.1, .085), (1.36, .10)], punti=[('t', .713, 1.49, .1), ('t', .655, 1.605, .1), ('t', .575, 1.70, .1), ('t', .475, 1.782, .04), ('t', .25, 1.842, .2), ('t', 0, 1.860)], punta=1.36, angolo=('t', .475, 1.782)),
        montante=[(-2, .080), (0, .080), (.25, .054), (.9, .054)],                        # z: distanza dal fianco della linea fra montante e parabrezza o tetto
        faro=[('f', 1.49, .822, .06), ('f', 1.65, .758, .08), ('d', .72, .700, .08), ('d', .58, .672, .06), ('d', .452, .700, .025)],   # dalla punta dietro, sotto, fino all'angolo interno
        faro_giunto=1, muso_giunto=50,                                                    # da quale punto del faro parte la fuga del paraurti e a che angolo dell'arco arriva
        fanale=[('r', .628, 1.000, .06), ('r', .590, .955, .05), ('r', .462, .936, .018), ('r', .452, .862, .024), ('r', .60, .812, .10), ('f', -1.862, .796, .06), ('f', -1.735, .832, .08), ('f', -1.612, .905, .022), ('f', -1.668, 1.000, .10), ('f', -1.712, 1.100, .020)],   # dall'alto, dentro, sotto, fuori: la punta davanti sta sulla piega della spalla
        portellone=[('r', .565, 1.352), ('r', .612, 1.23, .1), ('r', .655, 1.105)], portellone_giu=[('r', .628, .94, .1), ('r', .622, .80, .05), ('r', .590, .690, .05), ('r', .40, .668, .1), ('r', 0, .664)],
        fanale_giunto=5, coda_giunto=128,
        lunotto=[('r', 0, 1.334), ('r', .45, 1.329, .1), ('r', .520, 1.312, .03), ('r', .598, 1.108, .06), ('r', .45, 1.080, .2), ('r', 0, 1.072)],
        tetto_fine=-1.585,
        # sopra: distanza dal filo del tetto; coda: dove la cintura risale fino in alto (z, sotto il filo alto / sulla cintura); telaio: quanto sta sopra i vetri il taglio delle porte;
        # specchio: dove finisce il vetro davanti, poi un montantino inclinato e il triangolo fisso
        vetri=dict(sopra=[(-1.6, .058), (-.3, .050), (.2, .048), (.6, .050), (1.0, .050)], coda=[(-1.49, .03), (-1.27, 0)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.665, inclina=.13, barra=.040),
        porta=dict(y=.305, raggio=.05, arco=.05), maniglie=[(.165, .872), (.165, .912)],                  # maniglie: distanza dal bordo dietro della porta, quota
        sottoporta=(.236, .222),
        specchio=dict(p=(.930, 1.010, .705), l=(.205, .145, .165)),
        muso_ap=[                                                                                   # aperture e finiture del muso, nell'ordine
            dict(q=[('d', 0, .222), ('d', .5, .222), ('f', 1.50, .232), ('f', 1.50, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .738), ('d', .30, .733, .05), ('d', .412, .722, .015), ('d', .432, .692, .015), ('d', .30, .684, .05), ('d', 0, .682)], col=BOCCA, giu=.022, ombra=.6, stecche=[(.712, .008)], scol=METALLO),
            dict(q=[('d', 0, .608), ('d', .272, .606, .012), ('d', .318, .482, .03), ('d', .470, .462, .03), ('d', .522, .310, .04), ('d', .42, .268, .06), ('d', 0, .260)], col=BOCCA, giu=.032, ombra=.85, lontana=1, stecche=[(.306, .013), (.346, .013), (.386, .013), (.426, .013)], scol=GRIGLIA),
            dict(q=[('d', 0, .604), ('d', .270, .602, .01), ('d', .270, .484, .01), ('d', 0, .484)], col=PLAST, giu=.010, solo='minuti'),
            dict(q=[('d', .545, .458, .02), ('d', .70, .478, .03), ('d', .790, .472, .03), ('d', .790, .380, .04), ('d', .70, .312, .04), ('d', .592, .306, .03)], col=BOCCA, giu=.026, ombra=.8, lontana=1, fendi=(.692, .396, .042), stecche=[(.442, .011)], scol=GRIGLIA),
        ], targa_ant=(.543, .055),
        # faro: incassato, col fondo chiaro, due parabole a conca con la lampada, la freccia arancio nella punta; sopra, un vetro bombato
        faro_dentro=dict(giu=.030, fondo=(206, 208, 211), muro=(112, 115, 119), proiettori=[(.676, .772, .054), (.545, .742, .040)], strisce=[
            dict(q=[('f', 1.625, .800, .01), ('f', 1.520, .845, .02), ('f', 1.500, .885, .01), ('f', 1.60, .868, .01)], pm=20, col=(206, 112, 26), giu=.016, muro=(150, 78, 18))]),
        coda_ap=[
            dict(q=[('r', 0, .375), ('r', .44, .375, .08), ('r', .60, .345, .06), ('r', .72, .245, .03), ('r', .74, .165), ('r', 0, .165)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('r', .50, .432, .01), ('r', .72, .438, .01), ('r', .725, .404, .01), ('r', .53, .396, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.806, tasca=[('r', 0, .905), ('r', .285, .902, .02), ('r', .30, .738, .02), ('r', 0, .735)], listello=(.250, .884, .010, METALLO)),
        # fanale: guscio che sporge, filo nero, plastica rossa scura; di vivo ci sono solo l'anello e la fascia (sono loro ad accendersi di notte), e sotto una banda sola fra retromarcia e freccia.
        # lungo: la zona segue il contorno fra i due punti dati, da `da` ad `a` metri dal bordo
        fanale_dentro=dict(col=(116, 9, 14), bordo=.0045, sporge=.014, anelli=[(.694, 1.000, .054)], strisce=[
            dict(lungo=(('r', .474, .852), ('r', .575, .820)), da=.012, a=.043, col=(224, 220, 216), pm=0),
            dict(lungo=(('r', .583, .817), ('f', -1.690, .858)), da=.012, a=.043, col=(204, 88, 18), pm=20),
            dict(lungo=(('r', .496, .845), ('f', -1.690, .858)), da=.050, a=.068, col=(206, 24, 30))]),
        tergilunotto=dict(y=1.096, su=.02, l=.36), antenna=-1.43, scarico=[dict(x=-.46, y=.246, z=.050, r=.026, giu=.25)], sportellino=(-1.44, .955, .066),
        ruota='razze10', larga_ruota=.205, ruota_dentro=.108, luce=.042,
        ala=dict(x=.545, davanti=.10, lungo=.14, scende=.018, h=.026, sotto=1.345, stop=.15),
        vicina=dict(corda=.030, torce=10, tol=.009, passo=2.2, arco=12, stecche=2, anelli=(.030, .075, .135, .21), piega=(-.030, -.085)),   # la prima auto disegnata è più fitta delle altre: chi parte da qui mette vicina=None
        ),
}
# la sportiva: stessa scocca più bassa, parafanghi larghi, paraurti con la bocca grande e il labbro, minigonne, diffusore grigio, doppio scarico,
# alettone lungo nero lucido, fari e fanali scuri con la loro firma di luce, cerchi grandi scuri col bordo chiaro, un filo rosso in basso
TRATTI['utilitaria_s'] = variante(TRATTI['utilitaria'],
    luce=.040, archi=(.020, .044, .056), gonna=dict(y=.270, fuori=.048, filo=ROSSO), sottoporta=(.276, .276),
    muso=[(.12, .05), (.16, .018), (.20, -.012), (.232, -.020), (.262, .002), (.31, .016), (.38, .014), (.46, .002), (.54, .001), (.63, .004), (.70, .013), (.76, .034), (.81, .070), (.86, .135), (.94, .28)],
    muso_ap=[
        dict(q=[('d', 0, .236), ('d', .56, .236), ('f', 1.50, .252), ('f', 1.50, .165), ('d', 0, .165)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .222), ('d', .56, .222), ('f', 1.56, .234), ('f', 1.56, .221), ('d', .56, .209), ('d', 0, .209)], col=ROSSO, solo='fuga'),
        dict(q=[('d', 0, .738), ('d', .30, .733, .05), ('d', .418, .722, .01), ('d', .440, .690, .01), ('d', .30, .682, .05), ('d', 0, .680)], col=LUCIDO, giu=.012, lontana=1),
        dict(q=[('d', 0, .608), ('d', .36, .604, .06), ('d', .44, .580, .04), ('d', .528, .300, .04), ('d', .44, .268, .06), ('d', 0, .262)], col=BOCCA, giu=.036, ombra=.85, lontana=1, stecche=[(.302, .012), (.340, .012), (.378, .012), (.416, .012), (.454, .012)], scol=GRIGLIA),
        dict(q=[('d', 0, .606), ('d', .355, .602, .05), ('d', .425, .580, .03), ('d', .452, .490, .02), ('d', 0, .480)], col=LUCIDO, giu=.008, lontana=1),
        dict(q=[('d', .562, .509, .025), ('d', .70, .529, .03), ('d', .810, .521, .03), ('d', .810, .326, .04), ('d', .72, .276, .03), ('d', .592, .273, .03)], col=LUCIDO, solo='fuga'),   # la presa: un bordo sottile, il vano e due lamelle vere
        dict(q=[('d', .572, .500, .02), ('d', .70, .520, .03), ('d', .800, .512, .03), ('d', .800, .330, .04), ('d', .72, .285, .03), ('d', .600, .282, .03)], col=BOCCA, giu=.034, ombra=.8, lontana=1, stecche=[(.355, .013), (.430, .013)], scol=GRIGLIA, fino=.728),
        dict(q=[('d', .742, .482, .008), ('d', .764, .478, .008), ('d', .764, .345, .008), ('d', .742, .325, .008)], pm=2, col=LAMPADA, giu=.010, solo='fuga'),
    ], targa_ant=(.543, .055),
    faro_dentro=dict(fondo=(30, 31, 34), muro=(40, 41, 45), filo=(96, 99, 104), strisce=[
        dict(q=[('d', .480, .722, .006), ('d', .590, .694, .03), ('d', .720, .724, .05), ('f', 1.61, .795, .03), ('f', 1.50, .848, .006), ('f', 1.50, .866, .006), ('f', 1.60, .815, .03), ('d', .708, .742, .05), ('d', .590, .713, .03), ('d', .488, .740, .006)], pm=2, col=LAMPADA, giu=.012, muro=(90, 92, 96)),
        dict(q=[('f', 1.60, .838, .01), ('f', 1.52, .872, .01), ('f', 1.52, .888, .01), ('f', 1.60, .868, .01)], pm=20, col=(206, 112, 26), giu=.020, muro=(60, 32, 10), solo='minuti')], proiettori=[(.664, .784, .040), (.560, .762, .034)]),
    coda=[(.12, .13), (.17, .070), (.22, .032), (.30, .010), (.42, 0), (.52, 0), (.59, .008), (.635, .030), (.67, .048), (.75, .060), (.88, .074), (1.0, .098), (1.06, .124), (1.2, .232), (1.36, .368), (1.5, .49)],
    coda_ap=[
        dict(q=[('r', 0, .420), ('r', .50, .420, .05), ('r', .60, .350, .04), ('r', .74, .315, .03), ('f', -1.72, .26, .02), ('f', -1.72, .165), ('r', 0, .165)], col=ANTRACITE, giu=.016, lontana=1),
        dict(q=[('r', 0, .335), ('r', .40, .335, .03), ('r', .425, .165), ('r', 0, .165)], col=NERO, giu=.050, vicina=1),
        dict(q=[('r', 0, .347), ('r', .404, .347, .03), ('r', .404, .336, .03), ('r', 0, .336)], col=ROSSO, giu=.012, solo='fuga'),
        dict(q=[('r', .56, .482, .01), ('r', .75, .490, .01), ('r', .755, .458, .01), ('r', .575, .446, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], alette=(.10, .20, .30), alette_su=.330, targa_post=dict(listello=(.250, .884, .010, LUCIDO)),
    fanale_dentro=dict(col=(46, 7, 11), anelli=(), strisce=[
        dict(q=[('r', .475, .908, .01), ('r', .60, .930, .04), ('f', -1.775, .985, .03), ('f', -1.76, 1.060, .008), ('f', -1.732, 1.056, .008), ('f', -1.742, .965, .03), ('r', .615, .905, .04), ('r', .478, .884, .01)], pm=3, col=(226, 24, 30)),
        dict(q=[('r', .480, .868, .01), ('r', .565, .862, .008), ('r', .562, .846, .008), ('r', .482, .852, .01)], col=(226, 220, 216), pm=0),
        dict(q=[('r', .580, .862, .008), ('f', -1.80, .858, .01), ('f', -1.80, .840, .01), ('r', .577, .845, .008)], col=(214, 104, 22), pm=20)]),
    scarico=[dict(x=.49, y=.268, z=.020, r=.040, ovale=1.25, doppio=True)], ala=dict(x=.575, lungo=.275, scende=-.004, h=.034, davanti=.13, col=LUCIDO, stop=.17),
    specchio=dict(col=LUCIDO), ruota='doppie5', larga_ruota=.225, ruota_dentro=.092)
