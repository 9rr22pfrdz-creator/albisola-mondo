# Scocca `utilitaria`: due volumi, cinque porte. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'utilitaria': dict(L=4.02, W=.865, hh=.86, hb=.98, hr=1.47, dA=1.0, dB=1.8, eC=.46, eD=.1, yD=1.02, fa=.75, ra=.69, wr=.31, y0=.17, tw=.72, nose=.18, tail=.16, bz=-.29, zf=.79, zd=-1.27),
}
SHAPES['utilitaria_s'] = {**SHAPES['utilitaria'], 'hr': 1.44, 'y0': .14, 'wr': .32}

VELA = [('d', .42, .672, .02), ('t', .5, 1.795, .08), ('t', .585, 1.715, .1), ('t', .668, 1.62, .1), ('t', .74, 1.44, .02), ('f', 1.48, .752, .03), ('d', .765, .66, .06), ('d', .5, .628, .05)]   # il faro della casa: una vela inclinata, dal filo del becco su per il parafango
# ---- tratti: quote y da terra; z misurate come in SHAPES (d = distanza dal muso, e = dalla coda) o assolute dove è scritto; larghezze in quote di W
TRATTI = {
    'utilitaria': dict(
        base=dict(y0=.17, hr=1.47), vetro_lontano=0,
        cintura=[(-1.95, 1.128), (-1.3, 1.088), (-.32, 1.014), (.5, .955), (1.0, .920), (2.0, .85)],                   # z, y: filo basso dei vetri
        fianco=[(.13, .885), (.17, .928), (.215, .964), (.26, .981), (.31, .984), (.37, .980), (.46, .984), (.58, .996), (.70, 1.0), (.80, .997), (.88, .985), (.94, .966), (1.0, .938), (1.06, .904), (1.2, .836), (1.35, .756), (1.47, .686), (1.65, .57)],   # y (con la cintura a 1), larghezza
        pianta=[(-2.01, .95), (-1.6, .982), (-1.2, 1.0), (-.3, 1.0), (.6, .996), (1.2, .984), (1.6, .955), (2.01, .90)],   # z: quanto si stringe in pianta
        pianta_alta=[(-2.0, .82), (-1.6, .895), (-1.2, .95), (-.6, .988), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .9)],
        muso=[(.1, .1), (.14, .042), (.18, .006), (.215, -.004), (.25, .004), (.3, .018), (.4, .024), (.5, .016), (.57, .005), (.615, 0), (.645, .008), (.67, .026), (.7, .062), (.75, .15), (.85, .38), (1.4, 1.05)],   # y, arretramento al centro
        muso_curva=(.03, 2), muso_angolo=[(.2, .16), (.5, .18), (.8, .22)],   # muso: y, arretramento al centro: un becco basso, sotto la faccia rientra e il mento torna fuori
        muso_pianta=[   # a prua: il centro stretto, poi le guance scappano
            (.2, [(0, 0, .16), (.44, .036, .04), (.62, .084, .05), (.86, .23)]),
            (.4, [(0, 0, .16), (.42, .038, .04), (.62, .145, .06), (.86, .25)]),
            (.62, [(0, 0, .16), (.4, .046, .05), (.62, .13, .07), (.86, .3)])],
        muso_spigoli=[   # il filo del becco, che corre fin sotto i fari; la pinna che dall'angolo della bocca sale verso la ruota
            dict(p=[(0, .618), (.3, .624), (.46, .64), (.66, .7)], forte=.012, su=.03, giu=.09),
            dict(p=[(.44, .262), (.6, .284), (.76, .36), (.87, .45)], forte=.024, su=.1, giu=.03, sfuma=(.18, .1))],
        muso_fuga=(.012, 0, .024),
        cofano=[(0, .6), (.03, .65), (.07, .694), (.14, .738), (.28, .797), (.48, .864), (.66, .920), (.78, .950), (1.0, .969), (1.3, .99)],    # d, y
        cofano_bombe=.082, nervatura=dict(davanti=.3, dietro=.56, alta=.018, alta_vetro=.016),
        tetto=[(.80, .842), (1.0, .978), (1.2, 1.116), (1.45, 1.272), (1.63, 1.363), (1.78, 1.412), (2.0, 1.446), (2.3, 1.465), (2.7, 1.469), (3.1, 1.452), (3.45, 1.420), (3.7, 1.388), (4.1, 1.32)],   # d, y (parabrezza e tetto)
        tetto_bombe=.05, vetro_curva=.17,
        coda=[(.12, .20), (.17, .12), (.22, .065), (.30, .025), (.42, .003), (.52, 0), (.59, .008), (.635, .030), (.67, .048), (.75, .060), (.88, .074), (1.0, .098), (1.06, .124), (1.2, .232), (1.36, .368), (1.5, .49)],   # y, avanzamento al centro
        coda_piega=dict(y=.452, alto=.020, fondo=.010), coda_curva=.12, coda_angolo=[(.2, .20), (.6, .20), (.95, .16), (1.1, .12), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .13), (2, .14)],          # z: raggio fra fianco e tetto o cofano
        archi=(.010, .018, .028), labbro=(.016, .007),                                                                   # bordo, parafango davanti, dietro; labbro: gli ultimi 16 mm girano in dentro di 7
        piega=dict(z=[(-1.9, .892), (-1.2, .853), (-.6, .824), (.2, .790), (1.1, .752)], forte=.013, da=-1.92, a=1.16),
        # linee e aperture. Ogni punto: ('f', z, y) visto di fianco, ('d', x, y) davanti, ('r', x, y) da dietro, ('t', x, z) dall'alto; l'ultimo numero è il raggio dello spigolo
        fondo=.185,                                                                       # quota del bordo basso
        cofano_filo=dict(d=[(.86, .075), (1.1, .085), (1.16, .089), (1.34, .118)], punti=[('t', .690, 1.45, .1), ('t', .643, 1.60, .1), ('t', .562, 1.692, .1), ('t', .475, 1.775, .1), ('t', .375, 1.868, .06), ('t', .20, 1.892, .2), ('t', 0, 1.897)], punta=1.34, angolo=('t', .375, 1.868)),
        montante=[(-2, .080), (0, .080), (.25, .054), (.9, .054)],                        # z: distanza dal fianco della linea fra montante e parabrezza o tetto
        muso_giunto=50,                                                                   # a che angolo dell'arco arriva la fuga del paraurti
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
            dict(q=[('d', 0, .212), ('d', .5, .212), ('f', 1.50, .222), ('f', 1.50, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .680), ('d', .28, .680, .05), ('d', .385, .674, .01), ('d', .398, .650, .01), ('d', .28, .642, .05), ('d', 0, .641)], col=BOCCA, giu=.016, ombra=.6, stecche=[(.661, .007)], scol=METALLO),   # sopra il becco solo una fessura
            dict(q=[('d', 0, .520), ('d', .280, .516, .02), ('d', .345, .420, .05), ('d', .470, .340, .04), ('d', .462, .292, .03), ('d', .38, .272, .05), ('d', 0, .268)], col=BOCCA, giu=.032, ombra=.85, lontana=1, stecche=[(.300, .012), (.332, .012), (.364, .012)], scol=GRIGLIA),
            dict(q=[('d', 0, .516), ('d', .270, .512, .01), ('d', .270, .394, .01), ('d', 0, .394)], col=PLAST, giu=.010, solo='minuti'),
            dict(q=[('d', .565, .438, .03), ('d', .70, .468, .03), ('d', .770, .464, .03), ('d', .766, .402, .03), ('d', .68, .350, .04), ('d', .590, .326, .04)], col=BOCCA, giu=.024, ombra=.8, lontana=1, fendi=(.678, .407, .036)),
        ], targa_ant=(.453, .055),
        # faro: incassato, col fondo chiaro, due parabole a conca con la lampada, la freccia arancio nella punta; sopra, un vetro bombato
        fari=[dict(q=VELA, giu=.030, fondo=(206, 208, 211), muro=(112, 115, 119), proiettori=[(.648, .722, .050), (.532, .672, .034)], strisce=[
            dict(q=[('t', .690, 1.590, .01), ('t', .735, 1.47, .01), ('f', 1.49, .775, .02), ('f', 1.56, .750, .01)], pm=20, col=(206, 112, 26), giu=.016, muro=(150, 78, 18))])],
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
        vicina=dict(corda=.030, torce=10, tol=.009, passo=2.2, arco=12, stecche=2, anelli=(.030, .075, .135, .21), piega=(-.030, -.085), muso=(.30, .46, .57, .76)),   # la prima auto disegnata è più fitta delle altre: chi parte da qui mette vicina=None
        guidata=dict(muso=(.215, .25, .31, .38, .46, .54, .69, .78)),   # le file di punti fra gli spigoli del muso: dove c'è già uno spigolo non servono
        ),
}
# la sportiva: stessa scocca più bassa, parafanghi larghi, paraurti con la bocca grande e il labbro, minigonne, diffusore grigio, doppio scarico,
# alettone lungo nero lucido, fari e fanali scuri con la loro firma di luce, cerchi grandi scuri col bordo chiaro, un filo rosso in basso
TRATTI['utilitaria_s'] = variante(TRATTI['utilitaria'],
    luce=.040, archi=(.020, .044, .056), gonna=dict(y=.270, fuori=.048, filo=ROSSO), sottoporta=(.276, .276),
    muso=[(.12, .03), (.15, -.02), (.18, -.04), (.215, -.04), (.245, -.012), (.275, .014), (.33, .022), (.42, .022), (.5, .016), (.57, .005), (.615, 0), (.645, .008), (.67, .026), (.7, .062), (.75, .15), (.85, .38), (1.4, 1.05)],
    muso_angolo=[(.2, .1), (.5, .14), (.8, .2)],
    muso_pianta=[
        (.2, [(0, 0, .16), (.5, .026, .03), (.62, .066, .04), (.86, .185)]),
        (.4, [(0, 0, .16), (.44, .034, .03), (.6, .13, .05), (.86, .23)]),
        (.62, [(0, 0, .16), (.4, .046, .05), (.62, .13, .07), (.86, .3)])],
    muso_spigoli=[
        dict(p=[(0, .618), (.3, .624), (.46, .64), (.66, .7)], forte=.012, su=.03, giu=.09),
        dict(p=[(.516, .236), (.462, .452)], forte=.028, dentro=.026, fuori=.09, sfuma=(.05, .19)),   # il dente: il labbro ai lati della bocca gira in su
        dict(p=[(.55, .468), (.62, .482), (.74, .5), (.87, .52)], forte=.02, su=.12, giu=.018, sfuma=(.16, .08))],   # il ciglio sopra le prese
    muso_fuga=(.012, 0, .024, 1), nervatura=dict(alta=.022),
    muso_ap=[
        dict(q=[('d', 0, .208), ('d', .56, .208), ('f', 1.50, .232), ('f', 1.50, .165), ('d', 0, .165)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .222), ('d', .56, .222), ('f', 1.56, .240), ('f', 1.56, .229), ('d', .56, .210), ('d', 0, .210)], col=ROSSO, solo='fuga'),
        dict(q=[('d', 0, .681), ('d', .28, .681, .05), ('d', .388, .675, .01), ('d', .400, .649, .01), ('d', .28, .641, .05), ('d', 0, .640)], col=LUCIDO, giu=.012, lontana=1),
        dict(q=[('d', 0, .530), ('d', .330, .524, .02), ('d', .372, .432, .02), ('d', 0, .426)], col=BOCCA, giu=.030, ombra=.85, stecche=[(.460, .011), (.494, .011)], scol=GRIGLIA),   # piccola quella sopra, con la targa
        dict(q=[('d', 0, .394), ('d', .425, .390, .02), ('d', .474, .266, .03), ('d', 0, .256)], col=BOCCA, giu=.036, ombra=.85, lontana=1, stecche=[(.306, .013), (.346, .013)], scol=GRIGLIA),   # larga e bassa quella fra i denti
        dict(q=[('d', .552, .450, .025), ('d', .70, .468, .03), ('d', .805, .480, .03), ('d', .805, .322, .04), ('d', .72, .264, .03), ('d', .588, .252, .03)], col=LUCIDO, solo='fuga'),   # la presa: un bordo sottile, il vano e due lamelle vere
        dict(q=[('d', .562, .441, .02), ('d', .70, .459, .03), ('d', .795, .471, .03), ('d', .795, .328, .04), ('d', .72, .273, .03), ('d', .597, .261, .03)], col=BOCCA, giu=.034, ombra=.8, lontana=1, stecche=[(.325, .013), (.392, .013)], scol=GRIGLIA, fino=.728),
        dict(q=[('d', .738, .446), ('d', .760, .449), ('d', .760, .328), ('d', .738, .312)], pm=2, col=LAMPADA, giu=.010, solo='fuga'),
    ], targa_ant=(.478, .055),
    fari=[dict(q=VELA, giu=.030, fondo=(30, 31, 34), muro=(40, 41, 45), filo=(96, 99, 104), pezzi=[   # scuro: due lenti e una lama di luce che segue tutto il bordo basso, la freccia in punta
        dict(t='lente', p=(.642, .726), r=.036, lati=12, sotto=.006), dict(t='lente', p=(.548, .686), r=.028, lati=10, sotto=.004),
        dict(t='guida', lontana=1, linea=[('d', .445, .652), ('d', .52, .642, .05), ('d', .70, .672, .06), ('d', .752, .715, .05), ('f', 1.50, .80)], largo=.013),
        dict(t='zona', linea=[('t', .60, 1.52), ('t', .80, 1.50)], lato='su', fondo='ambra', giu=.012)])],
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
    specchio=dict(col=LUCIDO), ruota='doppie5', larga_ruota=.225, ruota_dentro=.092, guidata=dict(muso=(.28, .40, .53, .70)))
