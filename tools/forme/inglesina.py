# Scocca `inglesina`: due volumi, tre porte: la piccola piantata a terra. Ruote agli angoli, cofano lungo e piatto, parabrezza ritto, una fascia continua di vetro nero e sopra il tetto di un altro colore, che pare appoggiato.
# Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, CROMO, SMALTO = (42, 44, 48), (210, 212, 214), (120, 9, 14)   # plastica non verniciata; finiture lucide; plastica dei fanali
SHAPES = {
    'inglesina': dict(L=3.84, W=.865, hr=1.42, hh=.86, hb=.95, fa=.76, yD=.98, eD=.12, wr=.31, y0=.15, tw=.78, p3=True, nose=.2, tail=.16, ra=.58, dA=1.07, dB=1.71, eC=.4, bz=-.34, zf=.73, clad=True),
}
SHAPES['minestrina_s'] = {**SHAPES['inglesina'], 'W': .88, 'hr': 1.40, 'y0': .13, 'wr': .315}
CERCHI = {
    'vu8': dict(n=8, lati=16, coppia=.40, incrocia=.18, mozzo=.30, dentro=.105, fuori=.115, tappo=.18, col=(196, 199, 203), lato=(84, 86, 90), bordo=(204, 207, 211), misure=dict(r=.31, larg=.22, quota=.72)),   # otto razze a V chiare
    'vu8_s': dict(n=8, lati=16, coppia=.40, incrocia=.18, mozzo=.30, dentro=.115, fuori=.125, tappo=.18, col=(40, 41, 45), lato=(20, 21, 23), bordo=(168, 171, 176), misure=dict(r=.315, larg=.23, quota=.77, pinza=(196, 24, 28))),
}
TRATTI = {
    'inglesina': dict(
        base=dict(y0=.15, hr=1.42),
        cintura=[(-1.9, .985), (-1.0, .966), (-.08, .952), (.85, .936), (1.92, .86)],
        fianco=[(.11, .900), (.15, .935), (.20, .962), (.27, .978), (.36, .985), (.48, .993), (.60, 1.0), (.72, 1.0), (.82, .991), (.89, .974), (.95, .945), (1.0, .920), (1.1, .884), (1.22, .846), (1.34, .805), (1.42, .772), (1.6, .67)],
        pianta=[(-1.92, .935), (-1.6, .985), (-1.34, 1.0), (-.5, .984), (.3, .980), (1.16, .996), (1.5, .970), (1.92, .890)],
        pianta_alta=[(-1.92, .84), (-1.5, .915), (-1.0, .965), (-.4, .995), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .91)],
        muso=[(.10, .100), (.14, .042), (.18, -.004), (.210, -.028), (.238, -.022), (.262, .000), (.32, .004), (.50, .000), (.62, .000), (.70, .002), (.76, .010), (.80, .022), (.85, .056), (.89, .11), (.95, .26)],
        muso_curva=(.050, 2.6), muso_pianta=[(.20, [(0, 0, .12), (.46, .004, .03), (.60, .014, .04), (.88, .095)]), (.44, [(0, 0, .12), (.45, .004, .015), (.505, .050, .02), (.88, .118)]), (.70, [(0, 0, .12), (.47, .004, .015), (.52, .046, .02), (.88, .122)]), (.80, [(0, .006, .12), (.46, .010, .03), (.53, .022, .04), (.88, .130)])],
        muso_spigoli=[dict(p=[(0, .765), (.36, .776), (.60, .826), (.82, .872)], forte=.026, su=.10, giu=.018)], muso_angolo=[(.2, .11), (.5, .12), (.8, .14)],
        cofano=[(0, .70), (.030, .800), (.065, .850), (.12, .880), (.27, .902), (.50, .918), (.75, .930), (1.07, .940), (1.4, .955)],
        cofano_bombe=.078, nervatura=dict(davanti=.30, dietro=.44, alta=.014),
        tetto=[(.86, .760), (1.07, .925), (1.22, 1.050), (1.38, 1.180), (1.53, 1.288), (1.66, 1.352), (1.80, 1.388), (2.0, 1.409), (2.3, 1.420), (2.7, 1.419), (3.05, 1.408), (3.3, 1.392), (3.5, 1.362), (3.7, 1.29), (4.0, 1.12)],
        tetto_bombe=.050, vetro_curva=.14,
        coda=[(.10, .15), (.14, .085), (.19, .040), (.27, .010), (.36, 0), (.46, .002), (.54, .012), (.60, .026), (.68, .038), (.78, .048), (.88, .062), (.96, .082), (1.02, .112), (1.10, .168), (1.22, .258), (1.34, .348), (1.42, .425), (1.55, .57)],
        coda_curva=.130, coda_angolo=[(.2, .22), (.6, .22), (.95, .18), (1.1, .13), (1.4, .09)],
        smusso=[(-1.92, .055), (-1.0, .060), (0, .060), (.3, .054), (.75, .054), (.95, .078), (1.35, .105), (1.92, .110)],
        archi=(.012, .024, .030), labbro=(.016, .007), clad=dict(largo=.052, sporge=.010, col=GREZZO),
        piega=dict(z=[(-1.7, .872), (-1.0, .860), (0, .845), (1.2, .830)], forte=.008, da=-1.7, a=1.3),
        fondo=.165,
        cofano_filo=dict(d=[(.84, .075), (1.05, .085), (1.36, .105)], punti=[('t', .700, 1.52, .10), ('t', .655, 1.640, .08), ('t', .50, 1.758, .10), ('t', .24, 1.800, .2), ('t', 0, 1.808)], punta=1.36, angolo=('t', .655, 1.640)),
        montante=[(-1.92, .050), (0, .046), (.25, .046), (.85, .056)],
        faro=None, muso_giunto=50, muso_fuga=(.012, 0, .024),
        # ottagono dagli angoli morbidi, piccolo, dentro il muso, con mezza palpebra in tinta; una lente e una parabola nel cromo
        fari=[dict(q=[('d', .572, .794, .022), ('d', .668, .806, .022), ('d', .728, .762, .022), ('d', .730, .668, .022), ('d', .672, .612, .022), ('d', .576, .604, .022), ('d', .528, .650, .022), ('d', .526, .748, .022)], fondo='cromo', giu=.044, bombato=.012, pezzi=[
            dict(t='lente', p=(.600, .690), r=.054, lontana=1), dict(t='parabola', p=(.688, .680), r=.032), dict(t='palpebra', linea=[(.50, .752), (.63, .766), (.76, .756)], lato='su', sporge=.004)])],
        portellone=[('r', .590, 1.300), ('r', .625, 1.14, .1), ('r', .640, .985)], portellone_giu=[('r', .610, .90, .04), ('r', .560, .80, .06), ('r', .545, .620, .06), ('r', .40, .592, .08), ('r', 0, .588)],
        # mattoncini in piedi, tre barre rosse
        fanali=[dict(q=[('r', .632, .925, .022), ('r', .752, .930, .022), ('r', .762, .700, .022), ('r', .642, .695, .022)], pezzo=0, col=SMALTO, sporge=.012, strisce=[
            dict(q=[('r', .655, y + .017, .006), ('r', .738, y + .018, .006), ('r', .741, y - .017, .006), ('r', .658, y - .018, .006)], col=c, pm=p) for y, c, p in ((.884, (222, 30, 34), 3), (.812, (222, 30, 34), 3), (.742, (214, 104, 22), 20))])],
        coda_giunto=130, coda_fuga=(.250, -.040), coda_paraurti=[('r', .54, .640), ('r', .70, .636)],
        lunotto=[('r', 0, 1.348), ('r', .50, 1.345, .1), ('r', .574, 1.341, .006), ('r', .648, 1.020, .02), ('r', .60, .992, .03), ('r', 0, .984)], tetto_fine=-1.480,
        vetri=dict(sopra=[(-1.6, .026), (-.3, .024), (.2, .024), (.6, .028), (.95, .034)], chiude=(-1.420, -1.300), spigolo=.03, cornice=(.012, .014), montante=.045, telaio=.010, specchio=.64, inclina=.10, barra=.036),
        porta=dict(y=.300, raggio=.05, arco=.05), maniglie=[(.150, .865)], maniglia_col=METALLO,
        sottoporta=(.268, .268),
        specchio=dict(p=(.930, 1.000, .640), l=(.185, .150, .150), pm=15),
        fianco_ap=[   # montanti neri lucidi dal parabrezza al lunotto: col vetro fanno una fascia sola; sotto corre il filo chiaro
            dict(q=[('f', .735, .938), ('f', .735, .950), ('f', .636, 1.018), ('f', .483, 1.160), ('f', .331, 1.286), ('f', .178, 1.362), ('f', .026, 1.392), ('f', -.28, 1.411), ('f', -.90, 1.411), ('f', -1.20, 1.399), ('f', -1.45, 1.376), ('f', -1.525, 1.345), ('f', -1.590, 1.285), ('f', -1.69, 1.15), ('f', -1.80, .986), ('f', -1.45, .975), ('f', -1.0, .966), ('f', -.08, .952)], col=LUCIDO, lontana=1),
            dict(q=[('f', .735, .938), ('f', -.08, .953), ('f', -1.0, .967), ('f', -1.45, .976), ('f', -1.80, .987), ('f', -1.80, .975), ('f', -1.45, .964), ('f', -1.0, .955), ('f', -.08, .941), ('f', .750, .926)], col=CROMO, solo='fuga')],
        cofano_ap=[dict(q=[('t', .165, 1.72, .004), ('t', .285, 1.70, .004), ('t', .330, .93), ('t', .205, .925)], pm=15, col=BIANCO)],   # la striscia larga ha il colore del tetto
        muso_ap=[
            dict(q=[('d', 0, .232), ('d', .55, .232), ('f', 1.50, .250), ('f', 1.50, .10), ('d', 0, .10)], col=GREZZO, tutto=1),
            dict(q=[('d', 0, .694), ('d', .36, .692, .05), ('d', .470, .672, .02), ('d', .458, .590, .05), ('d', .345, .462, .09), ('d', 0, .432)], col=BOCCA, giu=.032, ombra=.7, lontana=1, pali=[(.082, .078), (.246, .078)], scol=(100, 103, 108), sgiu=.35),   # il sorriso coi quattro denti larghi
            dict(q=[('d', 0, .716), ('d', .36, .714, .05), ('d', .500, .682, .008), ('d', .492, .664, .008), ('d', .36, .693, .05), ('d', 0, .695)], col=CROMO, giu=-.006, vicina=1),   # e un baffo lucido sopra, che ai capi scende
            dict(ovale=(.610, .400, .050, .050), col=CROMO, giu=-.003, solo='fuga'), dict(ovale=(.610, .400, .040, .040), pm=2, col=(150, 153, 157), giu=.010, solo='fuga'),
            dict(ovale=(.612, .484, .040, .016), col=NERO, solo='fuga'), dict(ovale=(.612, .484, .035, .011), pm=20, col=(206, 112, 26), giu=.003, solo='fuga'),   # la freccia, a parte, sopra il fendinebbia
        ], targa_ant=(.336, .055),
        coda_ap=[
            dict(q=[('r', 0, .330), ('r', .50, .330, .06), ('r', .62, .300, .05), ('f', -1.60, .290), ('f', -1.60, .10), ('r', 0, .10)], col=GREZZO, giu=.008, lontana=1),
            dict(q=[('r', .46, .285, .01), ('r', .60, .285, .01), ('r', .60, .255, .01), ('r', .46, .255, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
            dict(q=[('r', 0, .888), ('r', .285, .884, .012), ('r', .285, .846, .012), ('r', 0, .846)], col=CROMO, giu=-.008, solo='fuga'),   # la maniglia larga
        ], targa_post=dict(y=.770, tasca=[('r', 0, .842), ('r', .285, .840, .02), ('r', .300, .700, .02), ('r', 0, .698)]),
        tergilunotto=dict(y=1.024, su=.02, l=.34), antenna=-1.30, scarico=[dict(x=-.36, y=.215, z=.030, r=.026, giu=.25)], sportellino=(-1.36, .868, .060),
        ala=dict(x=.57, davanti=.10, lungo=.145, scende=.004, h=.022, sotto=1.300, stop=.14, pm=15),
        interni=dict(sedile=(58, 58, 62), bordi=(128, 124, 116), pannello=(62, 62, 65), inserto=(128, 124, 116)),
        viste=(.95, -.85), vicina=dict(stecche=1, tol=.0145, muso=(.28, .44, .60, .705, .750, .800)), ruota='vu8', larga_ruota=.22, ruota_dentro=.092, luce=.045,
        ),
}
# la cattiva: palpebre nere oblique che scendono verso il centro, bocca aperta fino in basso, prese alte agli angoli, presa sul cofano, due scarichi in mezzo, aletta a due piani
TRATTI['minestrina_s'] = variante(TRATTI['inglesina'],
    luce=.036, vicina=dict(stecche=1, file=(.30, .44, .60, .76, .94), tol=.0145, muso=(.28, .44, .60, .705, .750, .800)), lontana=dict(piatta=True, tol=.046), archi=(.014, .036, .044), clad=dict(largo=.054, sporge=.009, col=LUCIDO), sottoporta=(.255, .255), gonna=dict(y=.262, fuori=.032, netta=1),
    muso=[(.10, .055), (.14, .012), (.18, -.024), (.215, -.032), (.25, -.010), (.32, 0), (.50, .002), (.62, .006), (.70, .014), (.76, .030), (.80, .056), (.85, .110), (.89, .18), (.95, .32)], muso_pianta=[(.20, [(0, 0, .12), (.46, .004, .02), (.60, .014, .02), (.72, .050, .03), (.88, .140)]), (.30, [(0, 0, .12), (.44, .004, .02), (.51, .055, .02), (.70, .058, .03), (.88, .140)]), (.52, [(0, 0, .12), (.43, .004, .02), (.50, .055, .02), (.70, .056, .03), (.88, .140)]), (.70, [(0, 0, .12), (.46, .004, .02), (.52, .034, .03), (.70, .080, .03), (.88, .150)]), (.80, [(0, .010, .12), (.46, .014, .03), (.53, .026, .04), (.70, .080, .03), (.88, .160)])],
    gobbe=[dict(x=0, piatta=.12, largo=.27, alta=[(.95, 0), (1.20, .018), (1.52, .022), (1.74, 0)])],
    fari=[dict(TRATTI['inglesina']['fari'][0], q=[('d', .529, .706, .008), ('d', .724, .786, .012), ('d', .734, .668, .022), ('d', .674, .608, .022), ('d', .576, .600, .022), ('d', .526, .646, .022)], fondo='nero', pezzi=[
        dict(t='lente', p=(.634, .688), r=.046, ghiera=(120, 123, 128), lontana=1), dict(t='guida', linea=[('d', .560, .632), ('d', .700, .637)], largo=.013, luce='ambra')])],
    cofano_ap=[*TRATTI['inglesina']['cofano_ap'], dict(q=[('t', 0, 1.500), ('t', .115, 1.480, .02), ('t', .125, 1.430, .015), ('t', 0, 1.440)], col=NERO, giu=.026)],
    muso_ap=[
        dict(q=[('d', 0, .226), ('d', .55, .226), ('f', 1.50, .246), ('f', 1.50, .10), ('d', 0, .10)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .694), ('d', .36, .692, .05), ('d', .474, .668, .02), ('d', .428, .480, .05), ('d', .450, .300, .03), ('d', .42, .256, .03), ('d', 0, .254)], col=BOCCA, giu=.038, ombra=.85, lontana=1, pali=[(.082, .050), (.245, .050)], scol=(74, 76, 81), sgiu=.45),
        dict(q=[('d', 0, .716), ('d', .36, .714, .05), ('d', .512, .678, .008), ('d', .508, .656, .008), ('d', .36, .691, .05), ('d', 0, .693)], col=LUCIDO, giu=-.006, vicina=1),
        dict(q=[('d', .515, .500, .02), ('d', .690, .530, .02), ('d', .715, .340, .03), ('d', .680, .272, .03), ('d', .535, .268, .02)], col=BOCCA, giu=.036, ombra=.8, vicina=1, stecche=[(.335, .012), (.415, .012)], scol=GRIGLIA),
    ], targa_ant=(.430, .055),
    coda=[(.10, .10), (.14, .045), (.19, .014), (.27, .002), (.36, 0), (.46, .002), (.54, .012), (.60, .026), (.68, .038), (.78, .048), (.88, .062), (.96, .082), (1.02, .112), (1.10, .168), (1.22, .258), (1.34, .348), (1.42, .425), (1.55, .57)],
    fanali=[dict(TRATTI['inglesina']['fanali'][0], col=(46, 7, 11))],
    coda_ap=[
        dict(q=[('r', 0, .400), ('r', .42, .400, .05), ('r', .50, .330, .05), ('r', .64, .310, .05), ('f', -1.60, .290), ('f', -1.60, .10), ('r', 0, .10)], col=LUCIDO, giu=.010, lontana=1),
        dict(q=[('r', .52, .480, .02), ('r', .725, .505, .02), ('r', .735, .390, .03), ('r', .57, .372, .02)], col=NERO, giu=.026, ombra=.6, vicina=1),
        dict(q=[('r', 0, .888), ('r', .285, .884, .012), ('r', .285, .846, .012), ('r', 0, .846)], col=LUCIDO, giu=-.008, solo='fuga'),
    ], estrattore=dict(q=[('r', 0, .350), ('r', .155, .350, .03), ('r', .175, .10), ('r', 0, .10)], giu=.10),
    scarico=[dict(x=.062, y=.275, z=.004, r=.046, doppio=True, vicina=1)],
    ala=[dict(x=.57, davanti=.12, lungo=.190, scende=-.006, h=.026, sotto=1.300, stop=.16, pm=15), dict(tipo='alta', x=.50, y=1.410, z=-1.525, corda=.150, spessa=.014, inclina=5, cala=.012, montanti=(.42,), sotto=.12, col=LUCIDO)],
    ruota='vu8_s', larga_ruota=.23, ruota_dentro=.080,
    interni=dict(sedile=(44, 45, 48), bordi=(170, 26, 30), pannello=(52, 53, 56), inserto=(170, 26, 30)))
