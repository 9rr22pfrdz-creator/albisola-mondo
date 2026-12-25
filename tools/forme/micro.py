# Scocca `micro`: la piccolissima di una volta, meno di tre metri, due porte e il motore dietro. Muso liscio senza bocca, due fari tondi dentro i parafanghi, paraurti a tubo, tettuccio di tela, il coperchio del motore
# con le dieci feritoie. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
CROMO, TELA, TELA2 = (198, 201, 205), (38, 38, 41), (28, 28, 30)
SHAPES = {
    'micro': dict(L=2.98, W=.67, hh=.73, hb=.86, hr=1.32, dA=.82, dB=1.07, eC=.85, eD=.46, yD=.74, fa=.53, ra=.62, wr=.262, y0=.17, tw=.72, nose=.3, tail=.3, bz=-.27, zf=.55, p3=True, cap=True),
}
TUBO = lambda v, z: dict(q=[(v, 0, .412), (v, .46, .412), ('f', z * 1.24, .412), ('f', z * 1.24, .376), (v, .46, .376), (v, 0, .376)], col=CROMO, giu=-.024, muro=CROMO, lontana=1)   # paraurti: un tubo cromato basso che gira sugli angoli
TRATTI = {
    'micro': dict(
        base=dict(y0=.17, hr=1.32),
        cintura=[(-1.49, .760), (-1.03, .842), (-.52, .862), (.08, .866), (.67, .856), (1.10, .800), (1.49, .69)],
        fianco=[(.14, .850), (.18, .888), (.24, .918), (.34, .950), (.46, .975), (.58, .992), (.70, 1.0), (.82, 1.0), (.90, .990), (.97, .958), (1.04, .922), (1.14, .888), (1.30, .842), (1.46, .792), (1.60, .728), (1.72, .650), (1.85, .55)],
        pianta=[(-1.49, .84), (-1.2, .960), (-.87, 1.0), (-.2, 1.0), (.5, .995), (.95, .990), (1.2, .950), (1.49, .82)],
        pianta_alta=[(-1.49, .78), (-1.0, .895), (-.5, .985), (0, 1.0), (.5, .985), (.9, .950)],
        muso=[(.14, .150), (.18, .118), (.23, .090), (.29, .066), (.36, .050), (.43, .042), (.50, .044), (.57, .058), (.63, .086), (.68, .124), (.72, .168), (.78, .250), (.90, .340), (1.4, .400)],
        muso_curva=(.030, 2), muso_pianta=[(.24, [(0, 0, .12), (.32, .046, .05), (.41, .090, .03), (.50, .066, .045), (.66, .135)]), (.54, [(0, 0, .12), (.31, .046, .05), (.405, .104, .025), (.50, .060, .045), (.66, .135)]), (.70, [(0, 0, .12), (.30, .046, .05), (.40, .104, .025), (.50, .050, .05), (.66, .135)])], muso_angolo=[(.2, .10), (.45, .11), (.8, .20)],
        cofano=[(0, .470), (.03, .560), (.08, .636), (.15, .690), (.26, .734), (.42, .770), (.62, .802), (.82, .830), (1.0, .855)],
        cofano_bombe=.060, nervatura=dict(davanti=.04, dietro=.06, alta=.005), gobbe=[dict(x=.43, piatta=.004, largo=.080, alta=[(.80, 0), (1.05, -.016), (1.25, -.026), (1.49, -.030), (1.60, 0)])],
        tetto=[(.70, .64), (.81, .826), (.89, .980), (.97, 1.128), (1.025, 1.218), (1.075, 1.262), (1.16, 1.294), (1.34, 1.314), (1.60, 1.320), (1.90, 1.308), (2.12, 1.280), (2.4, 1.234), (2.98, 1.10)],
        tetto_bombe=.060, vetro_curva=.080, viste=(.95, -.40),
        coda=[(.14, .13), (.18, .085), (.23, .048), (.29, .020), (.36, .004), (.43, 0), (.50, .010), (.57, .036), (.63, .076), (.69, .132), (.745, .200), (.795, .290), (.835, .370), (.88, .424), (.96, .470), (1.05, .515), (1.15, .572), (1.22, .630), (1.28, .730), (1.36, .92)],
        coda_curva=(.130, 2.3), coda_angolo=[(.2, .16), (.5, .18), (.8, .16), (1.2, .14)],
        smusso=[(-1.49, .14), (-.9, .10), (0, .085), (.5, .085), (.8, .12), (1.49, .15)],
        archi=(.014, .020, .024), labbro=(.016, .008),
        piega=dict(z=[(-1.4, .690), (0, .712), (1.3, .680)], forte=.012, da=-.98, a=1.02),
        solchi=(), fondo=.190,
        cofano_filo=dict(d=[(.6, .150), (.95, .195), (1.15, .225)], punti=[('t', .345, 1.245, .10), ('t', .20, 1.302, .10), ('t', 0, 1.330)], punta=1.14, angolo=('t', .345, 1.245)),
        montante=[(-1.5, .070), (0, .070), (.35, .056), (.9, .052)], angolo_vetro=.520,
        faro=None, muso_giunto=70, muso_fuga=(.012, 0, .024),
        fari=[dict(ovale=(.500, .598, .066, .066), fondo='cromo', giu=.030, bombato=.016, cornice=dict(larga=.013, sporge=.012, col=CROMO), pezzi=[dict(t='rigato', n=9, dentro=.004, bordo=(196, 198, 198))]),
            dict(ovale=(.520, .478, .022, .022), fondo='ambra', giu=.004, bombato=.008, lontano=(190, 104, 26), pezzi=[])],
        portellone=[('r', .400, 1.215), ('r', .440, 1.02), ('r', .448, .885)], portellone_giu=[('r', .440, .800, .10), ('r', .392, .560, .08), ('r', .350, .474, .05), ('r', 0, .466)],
        fanale=None, fanale_giunto=2, coda_giunto=118, coda_fuga=(.050, -.10),
        fanali=[dict(ovale=(.505, .618, .034, .042), pezzo=0, col=(150, 12, 18), sporge=.014), dict(ovale=(.505, .536, .026, .026), pezzo=0, col=(150, 12, 18), sporge=.010, strisce=[dict(ovale=(.505, .536, .018, .018), col=(208, 98, 20), pm=20)])],
        lunotto=[('r', 0, 1.200), ('r', .330, 1.190, .06), ('r', .400, .945, .06), ('r', 0, .930)], tetto_fine=-.770,
        vetri=dict(sopra=[(-1.2, .060), (0, .056), (.9, .046)], chiude=(-.820, -.640), spigolo=.05, divisori=[(-.300, .050, 1)], cornice=(.010, .012), montante=.030, telaio=.010, filo=(.006, CROMO)),
        porta=dict(y=.235, raggio=.05, arco=.045), maniglie=[(.110, .765)], maniglia_col=CROMO,
        sottoporta=(.228, .228),
        specchio=dict(p=(.735, .955, .470), l=(.115, .105, .070), col=CROMO, uno=1),
        cofano_ap=[dict(q=[('t', 0, 1.310), ('t', .009, 1.309), ('t', .007, .74), ('t', 0, .735)], col=CROMO, giu=-.004, lontana=0)],   # il profilo cromato in mezzo al cofano
        paraurti=[dict(dove='muso', y=.392, alto=.044, sporge=.046, raggio=.012, bombato=.006, fino=1.300, col=CROMO)],   # il tubo cromato, staccato dalla lamiera
        muso_ap=[
            *[dict(q=[('d', 0, y), ('d', x * .6, y + .006, .1), ('d', x, y + .020, .004), ('d', x, y + .033, .004), ('d', x * .6, y + .020, .1), ('d', 0, y + .014)], col=CROMO, giu=-.007, muro=(52, 54, 58), vicina=1) for x, y in ((.310, .514), (.235, .484))],   # due baffi cromati a sorriso, uno sotto l'altro, e niente bocca
        ], targa_ant=(.300, .055),
        coda_ap=[TUBO('r', -1.0),
            dict(q=[('r', 0, .888), ('r', .447, .888), ('r', .447, .882), ('r', 0, .882)], col=(16, 16, 18), giu=.004, solo='fuga'),   # il filo alto del coperchio
            *[dict(q=[('r', x, y + .052, .004), ('r', x + .034, y + .052, .004), ('r', x + .034, y, .004), ('r', x, y, .004)], copie=[(.058 * i, 0) for i in range(5)], col=NERO, giu=.010, solo='fuga') for x, y in ((.022, .668),)],   # dieci feritoie sul coperchio del motore
        ], targa_post=dict(y=.560, tasca=[('r', 0, .622), ('r', .272, .622, .010), ('r', .272, .498, .010), ('r', 0, .498)], giu=.004, listello=(.080, .640, .010, CROMO)),
        tetto_ap=[dict(q=[('t', 0, .245), ('t', .350, .235, .05), ('t', .365, -.560, .05), ('t', 0, -.570)], col=TELA, giu=-.010, lontana=1),
            *[dict(q=[('t', 0, z), ('t', .345, z - .004), ('t', .345, z - .018), ('t', 0, z - .014)], col=TELA2, giu=-.004, solo='minuti') for z in (.10, -.06, -.22, -.38)]],   # tettuccio di tela, con le stecche che si leggono sotto
        fianco_ap=(), tergilunotto=None, antenna=None, scarico=[dict(x=.33, y=.235, z=.020, r=.016, giu=.25)], sportellino=None, tergicristalli=((.33, .40, -.02, .060), (-.13, -.08, -.46, .055)), paraurti_fuga=0,
        ruota='cupola_micro', larga_ruota=.145, ruota_dentro=(.106, .100), luce=.050, posti=2, motore='post', motore_alto=.78,
        ),
}
CERCHI = {
    'cupola_micro': dict(n=10, lati=16, mozzo=.74, dentro=.13, fuori=.17, tappo=.50, col=(196, 199, 203), lato=(120, 122, 126), bordo=(206, 209, 213), piatta=True, misure=dict(r=.262, larg=.145, quota=.60)),   # coppa cromata bombata su un cerchio di ferro chiaro
}
