# Scocca `inglesina`: due volumi, tre porte: la piccola piantata a terra. Ruote agli angoli, cofano lungo e piatto, parabrezza ritto, una fascia continua di vetro nero e sopra il tetto di un altro colore, che pare appoggiato.
# Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, CROMO, SMALTO = (42, 44, 48), (210, 212, 214), (120, 9, 14)   # plastica non verniciata; finiture lucide; plastica dei fanali
SHAPES = {
    'inglesina': dict(L=3.84, W=.865, hr=1.42, hh=.86, hb=.95, fa=.76, yD=.98, eD=.12, wr=.31, y0=.15, tw=.78, p3=True, nose=.2, tail=.16, ra=.58, dA=1.07, dB=1.71, eC=.4, bz=-.34, zf=.73, clad=True),
}
SHAPES['minestrina_s'] = {**SHAPES['inglesina'], 'y0': .13, 'wr': .315}
CERCHI = {
    'vu8': dict(n=8, lati=16, coppia=.40, incrocia=.18, mozzo=.30, dentro=.105, fuori=.115, tappo=.18, col=(196, 199, 203), lato=(84, 86, 90), bordo=(204, 207, 211), misure=dict(r=.31, larg=.22, quota=.72)),   # otto razze a V chiare
    'vu8_s': dict(n=8, lati=16, coppia=.40, incrocia=.18, mozzo=.30, dentro=.115, fuori=.125, tappo=.18, col=(40, 41, 45), lato=(20, 21, 23), bordo=(168, 171, 176), misure=dict(r=.315, larg=.23, quota=.77, pinza=(196, 24, 28))),
}
TRATTI = {
    'inglesina': dict(
        base=dict(y0=.15, hr=1.42),
        cintura=[(-1.9, .985), (-1.0, .966), (-.08, .952), (.85, .936), (1.92, .86)],
        fianco=[(.11, .900), (.15, .935), (.20, .962), (.27, .978), (.36, .985), (.48, .993), (.60, 1.0), (.72, 1.0), (.82, .991), (.89, .974), (.95, .945), (1.0, .920), (1.1, .884), (1.22, .846), (1.34, .805), (1.42, .772), (1.6, .67)],
        pianta=[(-1.92, .90), (-1.6, .965), (-1.34, 1.0), (-.5, .984), (.3, .980), (1.16, .996), (1.5, .970), (1.92, .890)],
        pianta_alta=[(-1.92, .84), (-1.5, .915), (-1.0, .965), (-.4, .995), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .91)],
        muso=[(.10, .11), (.14, .060), (.18, .026), (.24, .007), (.32, 0), (.44, .002), (.56, .007), (.66, .015), (.74, .026), (.80, .040), (.85, .064), (.89, .115), (.95, .26)],
        muso_curva=.150, muso_angolo=[(.2, .22), (.5, .24), (.8, .25)],
        cofano=[(0, .61), (.045, .755), (.09, .826), (.15, .864), (.27, .890), (.50, .911), (.75, .926), (1.07, .940), (1.4, .955)],
        cofano_bombe=.078, nervatura=dict(davanti=.30, dietro=.44, alta=.014),
        tetto=[(.86, .760), (1.07, .925), (1.22, 1.050), (1.38, 1.180), (1.53, 1.288), (1.66, 1.352), (1.80, 1.388), (2.0, 1.409), (2.3, 1.420), (2.7, 1.419), (3.05, 1.408), (3.3, 1.392), (3.5, 1.362), (3.7, 1.29), (4.0, 1.12)],
        tetto_bombe=.050, vetro_curva=.14,
        coda=[(.10, .15), (.14, .085), (.19, .040), (.27, .010), (.36, 0), (.46, .002), (.54, .012), (.60, .026), (.68, .038), (.78, .048), (.88, .062), (.96, .082), (1.02, .112), (1.10, .168), (1.22, .258), (1.34, .348), (1.42, .425), (1.55, .57)],
        coda_curva=.130, coda_angolo=[(.2, .22), (.6, .22), (.95, .18), (1.1, .13), (1.4, .09)],
        smusso=[(-1.92, .055), (-1.0, .060), (0, .060), (.3, .054), (.75, .054), (.95, .078), (1.35, .105), (1.92, .110)],
        archi=(.012, .024, .030), labbro=(.016, .007), clad=dict(largo=.052, sporge=.010, col=GREZZO),
        piega=dict(z=[(-1.7, .872), (-1.0, .860), (0, .845), (1.2, .830)], forte=.008, da=-1.7, a=1.3),
        fondo=.165,
        cofano_filo=dict(d=[(.84, .075), (1.05, .085), (1.36, .105)], punti=[('t', .690, 1.52, .10), ('t', .625, 1.660, .08), ('t', .48, 1.755, .10), ('t', .24, 1.800, .2), ('t', 0, 1.812)], punta=1.36, angolo=('t', .48, 1.755)),
        montante=[(-1.92, .050), (0, .046), (.25, .046), (.85, .056)],
        faro=None, muso_giunto=50, muso_fuga=(.012, 0, .024),
        # ottagono dagli angoli morbidi, piccolo, dentro il muso, con mezza palpebra in tinta; una lente e una parabola nel cromo
        fari=[dict(q=[('d', .560, .782, .018), ('d', .644, .788, .018), ('d', .692, .744, .018), ('d', .692, .666, .018), ('d', .644, .620, .018), ('d', .560, .616, .018), ('d', .516, .658, .018), ('d', .516, .738, .018)], fondo='cromo', giu=.042, bombato=.010, pezzi=[
            dict(t='lente', p=(.578, .690), r=.044, lontana=1), dict(t='parabola', p=(.655, .678), r=.026), dict(t='palpebra', linea=[(.50, .748), (.605, .757), (.71, .750)], lato='su', sporge=.004)])],
        portellone=[('r', .590, 1.300), ('r', .625, 1.14, .1), ('r', .640, .985)], portellone_giu=[('r', .610, .90, .04), ('r', .560, .80, .06), ('r', .545, .620, .06), ('r', .40, .592, .08), ('r', 0, .588)],
        # mattoncini in piedi, tre barre rosse
        fanali=[dict(q=[('r', .632, .925, .022), ('r', .752, .930, .022), ('r', .762, .700, .022), ('r', .642, .695, .022)], pezzo=0, col=SMALTO, sporge=.012, strisce=[
            dict(q=[('r', .655, y + .017, .006), ('r', .738, y + .018, .006), ('r', .741, y - .017, .006), ('r', .658, y - .018, .006)], col=c, pm=p) for y, c, p in ((.884, (222, 30, 34), 3), (.812, (222, 30, 34), 3), (.742, (214, 104, 22), 20))])],
        coda_giunto=130, coda_fuga=(.250, .060), coda_paraurti=[('r', .54, .640), ('r', .70, .636)],
        lunotto=[('r', 0, 1.318), ('r', .50, 1.308, .1), ('r', .588, 1.294, .02), ('r', .642, 1.020, .02), ('r', .60, .992, .03), ('r', 0, .984)], tetto_fine=-1.480,
        vetri=dict(sopra=[(-1.6, .026), (-.3, .024), (.2, .024), (.6, .028), (.95, .034)], chiude=(-1.300, -1.180), spigolo=.03, cornice=(.012, .014), montante=.045, telaio=.010, specchio=.64, inclina=.10, barra=.036),
        porta=dict(y=.300, raggio=.05, arco=.05), maniglie=[(.150, .865)], maniglia_col=METALLO,
        sottoporta=(.268, .268),
        specchio=dict(p=(.930, 1.000, .640), l=(.185, .150, .150), pm=15),
        fianco_ap=[   # montanti neri lucidi dal parabrezza al lunotto: col vetro fanno una fascia sola; sotto corre il filo chiaro
            dict(q=[('f', .735, .938), ('f', .620, 1.022), ('f', .483, 1.142), ('f', .331, 1.262), ('f', .178, 1.342), ('f', .026, 1.380), ('f', -.28, 1.404), ('f', -.90, 1.404), ('f', -1.35, 1.382), ('r', .52, 1.340), ('r', .52, .985), ('f', -1.45, .974), ('f', -1.0, .966), ('f', -.08, .952)], col=LUCIDO, lontana=1),
            dict(q=[('f', .735, .938), ('f', -.08, .953), ('f', -1.0, .967), ('f', -1.45, .975), ('r', .52, .986), ('r', .52, .974), ('f', -1.45, .963), ('f', -1.0, .955), ('f', -.08, .941), ('f', .750, .926)], col=CROMO, solo='fuga')],
        cofano_ap=[dict(q=[('t', .165, 1.72, .004), ('t', .285, 1.70, .004), ('t', .330, .93), ('t', .205, .925)], pm=15, col=BIANCO)],   # la striscia larga ha il colore del tetto
        muso_ap=[
            dict(q=[('d', 0, .232), ('d', .55, .232), ('f', 1.50, .250), ('f', 1.50, .10), ('d', 0, .10)], col=GREZZO, tutto=1),
            dict(q=[('d', 0, .662), ('d', .36, .660, .05), ('d', .462, .640, .02), ('d', .440, .580, .05), ('d', .30, .502, .08), ('d', 0, .488)], col=BOCCA, giu=.030, ombra=.7, lontana=1, pali=[(.082, .060), (.245, .060)], scol=(118, 121, 126), sgiu=.30),   # il sorriso coi quattro denti larghi
            dict(q=[('d', 0, .684), ('d', .36, .682, .05), ('d', .492, .652, .008), ('d', .486, .636, .008), ('d', .36, .661, .05), ('d', 0, .663)], col=CROMO, giu=-.006, vicina=1),   # e un baffo lucido sopra, che ai capi scende
            dict(q=[('d', 0, .300), ('d', .40, .302, .02), ('d', .47, .278, .015), ('d', .42, .246, .02), ('d', 0, .244)], col=NERO, giu=.020, ombra=.6, vicina=1),
            dict(ovale=(.610, .400, .050, .050), col=CROMO, giu=-.003, solo='fuga'), dict(ovale=(.610, .400, .040, .040), pm=2, col=(150, 153, 157), giu=.010, solo='fuga'),
        ], targa_ant=(.390, .055),
        coda_ap=[
            dict(q=[('r', 0, .330), ('r', .50, .330, .06), ('r', .62, .300, .05), ('f', -1.60, .290), ('f', -1.60, .10), ('r', 0, .10)], col=GREZZO, giu=.008, lontana=1),
            dict(q=[('r', .46, .285, .01), ('r', .60, .285, .01), ('r', .60, .255, .01), ('r', .46, .255, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
            dict(q=[('r', 0, .888), ('r', .285, .884, .012), ('r', .285, .846, .012), ('r', 0, .846)], col=CROMO, giu=-.008, solo='fuga'),   # la maniglia larga
        ], targa_post=dict(y=.770, tasca=[('r', 0, .842), ('r', .285, .840, .02), ('r', .300, .700, .02), ('r', 0, .698)]),
        tergilunotto=dict(y=1.024, su=.02, l=.34), antenna=-1.30, scarico=[dict(x=-.36, y=.215, z=.030, r=.026, giu=.25)], sportellino=(-1.36, .868, .060),
        ala=dict(x=.56, davanti=.10, lungo=.10, scende=.008, h=.024, sotto=1.300, stop=.14, pm=15),
        interni=dict(sedile=(58, 58, 62), bordi=(128, 124, 116), pannello=(62, 62, 65), inserto=(128, 124, 116)),
        viste=(.95, -.85), ruota='vu8', larga_ruota=.22, ruota_dentro=.092, luce=.045,
        ),
}
# la cattiva: palpebre nere oblique che scendono verso il centro, bocca aperta fino in basso, prese alte agli angoli, presa sul cofano, due scarichi in mezzo, aletta a due piani
TRATTI['minestrina_s'] = variante(TRATTI['inglesina'],
    luce=.040, archi=(.014, .036, .044), clad=dict(largo=.056, sporge=.014, col=LUCIDO), sottoporta=(.255, .255), gonna=dict(y=.262, fuori=.032, netta=1),
    muso=[(.10, .055), (.14, .018), (.18, -.012), (.215, -.018), (.25, .002), (.32, .006), (.44, .002), (.56, .007), (.66, .015), (.74, .026), (.80, .040), (.85, .064), (.89, .115), (.95, .26)],
    gobbe=[dict(x=0, piatta=.12, largo=.27, alta=[(.95, 0), (1.20, .018), (1.52, .022), (1.74, 0)])],
    fari=[dict(TRATTI['inglesina']['fari'][0], fondo='nero', pezzi=[
        dict(t='lente', p=(.604, .690), r=.048, ghiera=(120, 123, 128), lontana=1), dict(t='guida', linea=[('d', .545, .640), ('d', .665, .643)], largo=.012, luce='ambra'), dict(t='palpebra', linea=[(.48, .708), (.60, .742), (.73, .780)], lato='su', sporge=.006)])],
    cofano_ap=[*TRATTI['inglesina']['cofano_ap'], dict(q=[('t', 0, 1.500), ('t', .115, 1.480, .02), ('t', .125, 1.430, .015), ('t', 0, 1.440)], col=NERO, giu=.026)],
    muso_ap=[
        dict(q=[('d', 0, .226), ('d', .55, .226), ('f', 1.50, .246), ('f', 1.50, .10), ('d', 0, .10)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .664), ('d', .36, .662, .05), ('d', .470, .640, .02), ('d', .425, .470, .05), ('d', .450, .300, .03), ('d', .42, .256, .03), ('d', 0, .254)], col=BOCCA, giu=.038, ombra=.85, lontana=1, pali=[(.082, .050), (.245, .050)], scol=(74, 76, 81), sgiu=.45),
        dict(q=[('d', 0, .686), ('d', .36, .684, .05), ('d', .496, .656, .008), ('d', .488, .636, .008), ('d', .36, .661, .05), ('d', 0, .663)], col=LUCIDO, giu=-.006, vicina=1),
        dict(q=[('d', .490, .500, .02), ('d', .675, .535, .02), ('d', .705, .330, .03), ('d', .660, .262, .03), ('d', .515, .254, .02)], col=BOCCA, giu=.036, ombra=.8, lontana=1, stecche=[(.335, .012), (.415, .012)], scol=GRIGLIA),
    ], targa_ant=(.420, .055),
    coda=[(.10, .10), (.14, .045), (.19, .014), (.27, .002), (.36, 0), (.46, .002), (.54, .012), (.60, .026), (.68, .038), (.78, .048), (.88, .062), (.96, .082), (1.02, .112), (1.10, .168), (1.22, .258), (1.34, .348), (1.42, .425), (1.55, .57)],
    fanali=[dict(TRATTI['inglesina']['fanali'][0], col=(46, 7, 11))],
    coda_ap=[
        dict(q=[('r', 0, .400), ('r', .42, .400, .05), ('r', .50, .330, .05), ('r', .64, .310, .05), ('f', -1.60, .290), ('f', -1.60, .10), ('r', 0, .10)], col=LUCIDO, giu=.010, lontana=1),
        dict(q=[('r', .52, .480, .02), ('r', .725, .505, .02), ('r', .735, .390, .03), ('r', .57, .372, .02)], col=NERO, giu=.026, ombra=.6, vicina=1),
        dict(q=[('r', 0, .888), ('r', .285, .884, .012), ('r', .285, .846, .012), ('r', 0, .846)], col=LUCIDO, giu=-.008, solo='fuga'),
    ], estrattore=dict(q=[('r', 0, .350), ('r', .155, .350, .03), ('r', .175, .10), ('r', 0, .10)], giu=.10),
    scarico=[dict(x=.062, y=.275, z=.004, r=.046, doppio=True, vicina=1)],
    ala=[dict(x=.57, davanti=.12, lungo=.190, scende=-.006, h=.026, sotto=1.300, stop=.16, pm=15), dict(tipo='alta', x=.48, y=1.478, z=-1.545, corda=.17, spessa=.018, inclina=5, montanti=(.30,), sotto=.45, col=LUCIDO)],
    ruota='vu8_s', larga_ruota=.23, ruota_dentro=.080,
    interni=dict(sedile=(44, 45, 48), bordi=(170, 26, 30), pannello=(52, 53, 56), inserto=(170, 26, 30)))
