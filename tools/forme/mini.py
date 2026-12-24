# Scocca `mini`: due volumi, tre porte: la piccola tonda. Cofano a guscio, tetto ad arco, coda tronca, montante dietro spesso con un oblò. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES),
# i tratti sono descritti in tools/auto.py.
from auto_tinte import *
AVORIO = (232, 227, 212)   # cerchi e finiture chiare
SHAPES = {
    'mini': dict(L=3.57, W=.815, hr=1.48, hh=.85, hb=.95, fa=.7, yD=.97, eD=.14, wr=.288, y0=.17, tw=.74, p3=True, nose=.2, tail=.16, ra=.55, dA=.94, dB=1.81, eC=.67, bz=-.455, zf=.72),
}
SHAPES['biglia_s'] = {**SHAPES['mini'], 'y0': .145, 'wr': .295}
CERCHI = {
    'petali5_m': dict(n=5, lati=16, mozzo=.36, dentro=.36, fuori=.44, pancia=.20, cava=.010, tappo=.24, col=AVORIO, lato=(120, 117, 108), bordo=(204, 207, 211), misure=dict(r=.288, larg=.19, quota=.70)),   # cinque petali pieni color avorio, col bordo lucido
    'stella5_m': dict(n=5, lati=16, mozzo=.28, dentro=.24, fuori=.13, cava=.014, tappo=.16, col=(52, 54, 58), lato=(24, 25, 27), bordo=(66, 68, 73), smusso=(150, 153, 158), misure=dict(r=.295, larg=.205, quota=.76, pinza=(196, 24, 28))),   # cinque punte larghe al mozzo e sottili al bordo
}
TRATTI = {
    'mini': dict(
        base=dict(y0=.17, hr=1.48),
        cintura=[(-1.75, 1.020), (-1.2, .998), (-.8, .982), (-.3, .966), (.3, .950), (.9, .930), (1.785, .86)],
        fianco=[(.13, .860), (.17, .910), (.22, .948), (.28, .970), (.36, .984), (.46, .994), (.56, 1.0), (.66, 1.0), (.76, .995), (.85, .980), (.92, .955), (.97, .928), (1.02, .902), (1.08, .874), (1.2, .818), (1.32, .755), (1.44, .685), (1.6, .57)],
        pianta=[(-1.785, .90), (-1.5, .965), (-1.2, 1.0), (-.5, .995), (.3, .990), (1.085, .985), (1.4, .945), (1.785, .84)],
        pianta_alta=[(-1.785, .78), (-1.4, .88), (-1.0, .95), (-.5, .99), (0, 1.0), (.5, .985), (.9, .955), (1.4, .90)],
        muso=[(.12, .16), (.16, .10), (.20, .058), (.26, .024), (.34, .006), (.44, 0), (.54, .002), (.62, .012), (.69, .028), (.75, .050), (.80, .080), (.85, .130), (.92, .24)],
        muso_curva=.21, muso_angolo=[(.2, .30), (.5, .36), (.8, .38)],
        cofano=[(0, .625), (.04, .722), (.09, .793), (.17, .852), (.30, .902), (.50, .940), (.72, .965), (.94, .982), (1.3, 1.0)],
        cofano_bombe=.115, nervatura=dict(davanti=.10, dietro=.18, alta=.006),
        tetto=[(.76, .850), (.94, .966), (1.15, 1.100), (1.36, 1.226), (1.56, 1.331), (1.73, 1.400), (1.88, 1.441), (2.06, 1.467), (2.28, 1.480), (2.5, 1.476), (2.72, 1.457), (2.92, 1.422), (3.10, 1.370), (3.3, 1.29), (3.7, 1.07)],
        tetto_bombe=.070, vetro_curva=.19,
        coda=[(.12, .16), (.17, .095), (.22, .050), (.30, .016), (.40, .002), (.50, 0), (.58, .004), (.66, .014), (.74, .028), (.82, .048), (.90, .078), (.97, .118), (1.04, .172), (1.12, .248), (1.22, .356), (1.34, .500), (1.44, .630), (1.55, .78)],
        coda_curva=.175, coda_angolo=[(.2, .26), (.6, .27), (.95, .22), (1.1, .17), (1.4, .12)],
        smusso=[(-1.785, .08), (-1.0, .09), (0, .08), (.3, .065), (.75, .060), (.95, .105), (1.4, .17), (1.785, .18)],
        archi=(.010, .028, .034), labbro=(.016, .007),
        piega=dict(z=[(-1.7, .860), (-1.2, .850), (0, .820), (1.0, .79)], forte=0, da=-1.7, a=1.0),
        solchi=[dict(z=[(-1.0, .415), (.9, .395)], forte=-.014, alto=.060, da=-.86, a=.72, sfuma=.3)],
        fondo=.182,
        cofano_filo=dict(d=[(.76, .070), (1.0, .080), (1.20, .10)], punti=[('t', .565, 1.32, .10), ('t', .50, 1.47, .10), ('t', .39, 1.590, .10), ('t', .20, 1.665, .2), ('t', 0, 1.688)], punta=1.20, angolo=('t', .39, 1.590)),
        montante=[(-1.785, .085), (0, .085), (.25, .060), (.9, .056)],
        faro=None, muso_giunto=50, muso_fuga=(.012, 0, .024),
        # ovale in piedi: una parabola grande e una lampadina, come una pupilla, nel suo pannello scuro; sotto, staccato, il trattino della casa
        fari=[dict(ovale=(.560, .715, .092, .122), fondo='nero', giu=.040, bombato=.012, cornice=dict(larga=.010, sporge=.005, col=METALLO), pezzi=[
                dict(t='parabola', p=(.556, .728), rx=.066, ry=.072, lontana=1), dict(t='perla', p=(.572, .624), rx=.026, ry=.010, luce='ambra')]),
            dict(aste=[('d', .552, .130, .543, .570)], fondo='led', filo=None, bordo=False, giu=.003, lontano=(228, 239, 255), pezzi=[])],
        portellone=[('r', .505, 1.360), ('r', .530, 1.20, .1), ('r', .535, 1.020)], portellone_giu=[('r', .535, .85, .08), ('r', .525, .69, .08), ('r', .43, .618, .1), ('r', 0, .604)],
        fanali=[dict(ovale=(.637, .905, .072, .076), pezzo=0, col=(120, 9, 14), sporge=.018, anelli=[(.637, .905, .046)]),
            dict(ovale=(.652, .750, .046, .049), pezzo=0, col=(120, 9, 14), sporge=.014, strisce=[dict(ovale=(.652, .750, .024, .026), col=(224, 220, 216), pm=0)])],
        coda_giunto=130, coda_fuga=(.250, .060), coda_paraurti=[('r', .52, .628), ('r', .65, .622)],
        lunotto=[('r', 0, 1.360), ('r', .36, 1.350, .1), ('r', .455, 1.325, .05), ('r', .525, 1.10, .07), ('r', .43, 1.050, .10), ('r', 0, 1.038)], tetto_fine=-1.060,
        vetri=dict(sopra=[(-1.3, .070), (-.3, .062), (.2, .058), (.6, .056), (.95, .054)], coda=[(-.95, .05), (-.80, 0)], fine=(-.780, .06), cornice=(.012, .015), montante=.040, telaio=.013, specchio=.60, inclina=.13, barra=.038, filo=(.009, METALLO)),
        porta=dict(y=.300, raggio=.06, arco=.05), maniglie=[(.150, .868)], maniglia_col=METALLO,
        sottoporta=(.232, .226),
        specchio=dict(p=(.880, 1.020, .645), l=(.180, .150, .150)),
        fianco_ap=[dict(ovale=(-.985, 1.175, .090, .090), col=METALLO, solo='fuga'), dict(ovale=(-.985, 1.175, .080, .080), col=LUCIDO, solo='fuga'), dict(ovale=(-.985, 1.175, .068, .068), pm=12, col=VETRO, lontana=1)],
        cofano_ap=[dict(q=[('t', 0, 1.660), ('t', .013, 1.659), ('t', .013, .97), ('t', 0, .965)], col=METALLO)],
        muso_ap=[
            dict(q=[('d', 0, .222), ('d', .45, .222), ('f', 1.32, .232), ('f', 1.32, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .432), ('d', .30, .440, .06), ('d', .455, .475, .025), ('d', .440, .400, .05), ('d', .30, .318, .08), ('d', 0, .295)], col=ANTRACITE, giu=.012, lontana=1),
            dict(ovale=(0, .363, .036, .036), col=NERO, giu=.024, ombra=.4, solo='fuga'),
            *[dict(ovale=(x, y, .034, .036), col=NERO, giu=.024, ombra=.4, solo='fuga') for x, y in ((.105, .366), (.208, .376), (.308, .394))],
        ], targa_ant=(.535, .055),
        coda_ap=[
            dict(q=[('r', 0, .290), ('r', .42, .290, .06), ('r', .56, .265, .06), ('r', .66, .165), ('r', 0, .165)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('r', 0, .498), ('r', .55, .498), ('f', -1.60, .492, .008), ('f', -1.60, .464, .008), ('r', .55, .470), ('r', 0, .470)], col=METALLO, giu=-.007, solo='fuga'),
            *[dict(ovale=(x, y, a, b), col=METALLO, giu=-.004, solo='minuti') for x, y, a, b in ((.637, .905, .082, .086), (.652, .750, .055, .058))],
            dict(q=[('r', .48, .398, .01), ('r', .62, .404, .01), ('r', .625, .374, .01), ('r', .49, .368, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.735, tasca=[('r', 0, .842), ('r', .285, .840, .02), ('r', .300, .668, .02), ('r', 0, .665)], listello=(.200, .822, .013, METALLO)),
        tergilunotto=dict(y=1.062, su=.02, l=.30), antenna=-.98, scarico=[dict(x=-.38, y=.238, z=.050, r=.022, giu=.25)], sportellino=(-1.32, .845, .058),
        ala=dict(x=.46, davanti=.09, lungo=.085, scende=.012, h=.022, sotto=1.345, stop=.12),
        interni=dict(sedile=(150, 118, 88), bordi=(206, 196, 176), pannello=(118, 96, 74), inserto=(206, 196, 176)),
        viste=(.85, -.70), guidata=dict(torce=3.8), ruota='petali5_m', larga_ruota=.19, ruota_dentro=.098, luce=.045,
        ),
}
TRATTI['biglia_s'] = variante(TRATTI['mini'], ruota='stella5_m')
