# Scocca `scatola`: la vecchia utilitaria di lamiera piegata, tutta pannelli piatti e vetri piani. La Scatolina è corta, a tre porte, col paraurti nero che gira fino alle ruote; la Nessuno è allungata,
# a cinque porte, più liscia. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, FASCIA, RIGA, LATTA, STINTO = (44, 45, 49), (40, 41, 44), (176, 178, 180), (150, 153, 157), (84, 86, 90)   # (stinto: paraurti scoloriti dal sole) plastica nera dei paraurti; fascia bassa delle porte; la riga chiara; coppe grigie
SHAPES = {
    'scatola': dict(L=3.42, W=.745, hh=.80, hb=.89, hr=1.44, dA=1.04, dB=1.65, eC=.41, eD=.1, yD=.92, fa=.62, ra=.61, wr=.265, y0=.2, tw=.86, nose=.1, tail=.08, bz=-.34, zf=.55, p3=True, cap=True),
}
SHAPES['nessuno'] = {k: v for k, v in {**SHAPES['scatola'], 'L': 3.65, 'W': .775, 'hr': 1.435, 'fa': .7, 'ra': .6, 'dA': 1.12, 'dB': 1.72, 'eC': .37, 'eD': .11, 'bz': -.33, 'zf': .58, 'zd': -1.17}.items() if k != 'p3'}
TRATTI = {
    'scatola': dict(
        base=dict(y0=.20, hr=1.44),
        cintura=[(-1.71, .915), (-.90, .902), (-.12, .884), (.67, .862), (1.71, .80)],
        fianco=[(.17, .945), (.20, .960), (.26, .972), (.36, .980), (.48, .986), (.60, .993), (.70, .998), (.80, 1.0), (.90, .997), (.97, .988), (1.03, .974), (1.15, .945), (1.35, .896), (1.60, .834), (1.80, .784), (1.95, .745)],
        pianta=[(-1.71, .955), (-1.3, .985), (-.8, 1.0), (.5, 1.0), (1.0, 1.0), (1.4, .992), (1.71, .965)],
        pianta_alta=[(-1.7, .93), (-1.2, .97), (-.6, .995), (0, 1.0), (.5, .99), (.9, .97)],
        muso=[(.17, .05), (.21, .020), (.25, .005), (.30, 0), (.48, 0), (.56, .002), (.62, .010), (.68, .020), (.72, .028), (.78, .042), (.86, .06)],
        muso_piega=dict(y=.512, alto=.012, fondo=.052), muso_curva=(.050, 2.6), muso_angolo=[(.2, .055), (.5, .055), (.56, .040), (.9, .040)],
        cofano=[(0, .700), (.05, .712), (.15, .729), (.36, .757), (.73, .805), (1.04, .845), (1.3, .88)],
        cofano_bombe=.016, nervatura=dict(davanti=.44, dietro=.48, alta=.006),
        tetto=[(.88, .69), (1.04, .845), (1.20, 1.000), (1.40, 1.193), (1.55, 1.335), (1.62, 1.385), (1.70, 1.408), (1.85, 1.424), (2.06, 1.436), (2.4, 1.440), (2.8, 1.432), (3.01, 1.422), (3.42, 1.40)],
        tetto_bombe=.030, vetro_curva=.055,
        coda=[(.17, .05), (.21, .020), (.25, .005), (.30, 0), (.48, 0), (.56, .002), (.70, .012), (.84, .026), (.90, .036), (.94, .056), (1.10, .152), (1.26, .250), (1.36, .312), (1.46, .374), (1.6, .46)],
        coda_piega=dict(y=.512, alto=.012, fondo=.046), coda_curva=(.040, 2.6), coda_angolo=[(.2, .055), (.5, .055), (.56, .038), (1.0, .040), (1.4, .045)],
        smusso=[(-1.7, .035), (-1.2, .045), (0, .045), (.4, .042), (.7, .032), (1.0, .030), (1.7, .030)],
        archi=(.012, .010, .010), labbro=(.014, .006),
        piega=dict(z=[(-1.65, .612), (.3, .606), (1.6, .600)], forte=.012, da=-1.62, a=1.66),
        solchi=(), fondo=.215,
        cofano_filo=dict(d=[(.8, .034), (1.2, .034), (1.56, .034)], punti=[('t', .676, 1.588, .02), ('t', .655, 1.600, .02), ('t', .40, 1.608, .1), ('t', .20, 1.606, .3), ('t', 0, 1.604)], punta=1.54, angolo=('t', .655, 1.600)),
        montante=[(-2, .052), (0, .052), (.25, .046), (.9, .046)], angolo_vetro=.640,
        faro=None, muso_giunto=52, muso_fuga=(.112, -.096),
        fari=[dict(q=[('d', .420, .688, .010), ('d', .580, .688, .010), ('d', .580, .564, .010), ('d', .420, .564, .010)], fondo='cromo', giu=.024, bombato=.004, cornice=dict(larga=.007, sporge=.003, col=LUCIDO), pezzi=[dict(t='rigato', n=9, dentro=.004, bordo=(205, 206, 206))]),
            dict(q=[('d', .594, .688, .008), ('d', .665, .690, .010), ('f', 1.555, .690, .010), ('f', 1.555, .566, .010), ('d', .665, .564, .010), ('d', .594, .564, .008)], fondo='ambra', giu=.012, bombato=.004, lontano=(190, 104, 26), pezzi=[])],
        portellone=[('r', .580, 1.375), ('r', .605, 1.20), ('r', .628, .96)], portellone_giu=[('r', .628, .90), ('r', .560, .78, .02), ('r', .548, .60, .02), ('r', .540, .548, .02), ('r', 0, .546)],
        fanale=None, fanale_giunto=2, coda_giunto=128, coda_fuga=(-.030, -.425), coda_paraurti=[('r', .540, .548), ('r', .69, .532)],
        fanali=[dict(q=[('r', .572, .772, .010), ('r', .690, .772, .012), ('r', .690, .548, .012), ('r', .572, .548, .010)], pezzo=0, col=(124, 10, 15), sporge=.010, strisce=[
            dict(q=[('r', .580, .764, .006), ('r', .682, .764, .006), ('r', .682, .664, .006), ('r', .580, .664, .006)], col=(210, 26, 32)),
            dict(q=[('r', .580, .656, .006), ('r', .682, .656, .006), ('r', .682, .594, .006), ('r', .580, .594, .006)], col=(208, 98, 20), pm=20),
            dict(q=[('r', .580, .586, .004), ('r', .682, .586, .004), ('r', .682, .556, .004), ('r', .580, .556, .004)], col=(222, 218, 214), pm=0)])],
        lunotto=[('r', 0, 1.362), ('r', .535, 1.350, .035), ('r', .598, .965, .04), ('r', 0, .950)], tetto_fine=-1.275,
        vetri=dict(sopra=[(-1.6, .062), (-.3, .060), (.3, .056), (1.0, .046)], chiude=(-1.395, -1.170), spigolo=.03, divisori=[(-.34, .080, 1)], cornice=(.013, .015), montante=.040, telaio=.012),
        porta=dict(y=.262, raggio=.04, arco=.05), maniglie=[(.115, .800)], maniglia_col=NERO,
        sottoporta=(.372, .372),
        specchio=dict(p=(.835, .950, .470), l=(.135, .105, .080), col=NERO, uno=1), canalina=dict(larga=.022),
        muso_ap=[
            dict(q=[('d', 0, .525), ('d', .60, .525), ('f', 1.62, .525), ('f', 1.30, .518), ('f', 1.30, .10), ('d', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, .440), ('d', .60, .440), ('f', 1.60, .440), ('f', 1.45, .440), ('f', 1.45, .424), ('f', 1.60, .424), ('d', .60, .424), ('d', 0, .424)], col=RIGA, giu=-.002, vicina=1),
            dict(q=[('d', 0, .690), ('d', .410, .690, .006), ('d', .410, .562, .006), ('d', 0, .562)], col=NERO, giu=.018, ombra=.35, lontana=1, stecche=[(.586, .009), (.6065, .009), (.627, .009), (.6475, .009), (.668, .009)], pali=[(.0005 + .0405 * i, .009) for i in range(1, 11)], scol=(74, 76, 80)),
        ], targa_ant=(.350, .055),
        coda_ap=[
            dict(q=[('r', 0, .525), ('r', .60, .525), ('f', -1.62, .525), ('f', -1.28, .518), ('f', -1.28, .10), ('r', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('r', 0, .440), ('r', .60, .440), ('f', -1.60, .440), ('f', -1.45, .440), ('f', -1.45, .424), ('f', -1.60, .424), ('r', .60, .424), ('r', 0, .424)], col=RIGA, giu=-.002, vicina=1),
        ], targa_post=dict(y=.690, tasca=[('r', 0, .770), ('r', .285, .770, .010), ('r', .285, .625, .010), ('r', 0, .625)], giu=.008, listello=(.120, .800, .010, NERO)),
        cofano_ap=[dict(q=[('t', 0, .905 + .024 * i), ('t', .150, .905 + .024 * i, .004), ('t', .150, .917 + .024 * i, .004), ('t', 0, .917 + .024 * i)], col=NERO, giu=.006, solo='fuga', lontana=0) for i in range(5)],   # la presa d'aria della cabina
        tergilunotto=None, portellone_fuga=1, antenna=.62, scarico=[dict(x=-.40, y=.262, z=.040, r=.022, giu=.25)], scarico_comprato=[dict(x=-.40, y=.262, r=.030)], sportellino=None,
        ruota='latta12', larga_ruota=.17, ruota_dentro=.092, luce=.050,
        ),
}
# la Nessuno: la stessa lamiera tirata in lungo e a cinque porte, ripresa dal cortile e rimessa in strada. Davanti niente mascherina: un muso liscio con la feritoia piatta della casa, le lampade gialline, i paraurti
# stinti dal sole; dietro la coda più dritta, il terzo finestrino stretto, le luci quadre basse agli angoli; ruote di ferro a vista
TRATTI['nessuno'] = variante(TRATTI['scatola'],
    base=dict(y0=.20, hr=1.435),
    fianco=[(.17, .945), (.20, .960), (.26, .972), (.36, .980), (.48, .986), (.62, .992), (.76, .9975), (.90, 1.0), (.97, .997), (1.02, .988), (1.07, .974), (1.17, .945), (1.36, .896), (1.60, .834), (1.80, .784), (1.95, .745)],
    cintura=[(-1.83, .938), (-1.2, .922), (-.27, .898), (.70, .884), (1.2, .866), (1.83, .80)],
    pianta=[(-1.83, .955), (-1.4, .990), (-.9, 1.0), (.5, 1.0), (1.0, 1.0), (1.45, .986), (1.83, .945)],
    muso=[(.17, .06), (.21, .025), (.25, .007), (.30, 0), (.46, 0), (.54, .005), (.60, .022), (.66, .042), (.70, .056), (.76, .080), (.86, .12)],
    muso_piega=dict(y=.488, alto=.012, fondo=.040), muso_curva=(.030, 2), muso_pianta=[(.30, [(0, 0, .12), (.61, .022, .040), (.80, .120)]), (.66, [(0, 0, .12), (.61, .022, .040), (.80, .130)])], muso_angolo=[(.2, .07), (.48, .07), (.54, .055), (.9, .055)],
    cofano=[(0, .672), (.05, .690), (.15, .716), (.36, .760), (.73, .825), (1.12, .882), (1.35, .915)], nervatura=dict(davanti=.30, dietro=.44, alta=.006),
    tetto=[(.96, .72), (1.12, .882), (1.28, 1.042), (1.46, 1.214), (1.60, 1.336), (1.68, 1.382), (1.78, 1.406), (1.95, 1.422), (2.25, 1.434), (2.6, 1.435), (3.0, 1.426), (3.25, 1.416), (3.65, 1.39)],
    coda=[(.17, .06), (.21, .025), (.25, .007), (.30, 0), (.46, 0), (.54, .003), (.70, .012), (.86, .030), (.93, .050), (1.10, .118), (1.26, .192), (1.36, .242), (1.44, .286), (1.6, .38)],
    coda_piega=dict(y=.488, alto=.012, fondo=.034), coda_curva=(.055, 2.5), coda_angolo=[(.2, .07), (.48, .07), (.54, .05), (1.0, .05), (1.4, .05)],
    piega=dict(z=[(-1.78, .600), (.3, .590), (1.7, .580)], forte=.007, da=-1.74, a=1.74),
    cofano_filo=dict(d=[(.8, .034), (1.3, .034), (1.585, .034)], punti=[('t', .690, 1.622, .02), ('t', .640, 1.656, .02), ('t', .40, 1.683, .1), ('t', .20, 1.690, .3), ('t', 0, 1.692)], punta=1.585, angolo=('t', .640, 1.656)),
    angolo_vetro=.665, muso_giunto=48, muso_fuga=(.112, -.090),
    fari=[dict(q=[('d', .440, .664, .008), ('d', .614, .664, .008), ('d', .614, .566, .008), ('d', .440, .566, .008)], fondo='nero', giu=.024, bombato=.004, cornice=dict(larga=.006, sporge=.003, col=LUCIDO), pezzi=[dict(t='rigato', n=11, dentro=.010, col=(255, 232, 170), bordo=(196, 168, 92))]),
        dict(q=[('d', .626, .664, .008), ('d', .690, .664, .010), ('f', 1.640, .664, .010), ('f', 1.640, .568, .010), ('d', .690, .566, .010), ('d', .626, .566, .008)], fondo='ambra', giu=.012, bombato=.004, lontano=(190, 104, 26), pezzi=[])],
    portellone=[('r', .600, 1.375), ('r', .630, 1.20), ('r', .655, .97)], portellone_giu=[('r', .655, .86), ('r', .572, .78, .02), ('r', .566, .60, .02), ('r', .560, .522, .02), ('r', 0, .520)],
    coda_giunto=132, coda_fuga=(-.030, -.450), coda_paraurti=[('r', .560, .522), ('r', .72, .508)],
    fanali=[dict(q=[('r', .590, .772, .010), ('f', -1.735, .772, .012), ('f', -1.735, .560, .012), ('r', .590, .560, .010)], pezzo=0, col=(124, 10, 15), sporge=.008, strisce=[
        dict(q=[('r', .598, .764, .006), ('f', -1.742, .764, .006), ('f', -1.742, .700, .006), ('r', .598, .700, .006)], col=(208, 98, 20), pm=20),
        dict(q=[('r', .598, .692, .006), ('f', -1.742, .692, .006), ('f', -1.742, .568, .006), ('r', .660, .568, .006), ('r', .660, .622, .004), ('r', .598, .622, .004)], col=(210, 26, 32)),
        dict(q=[('r', .598, .614, .004), ('r', .652, .614, .004), ('r', .652, .568, .004), ('r', .598, .568, .004)], col=(222, 218, 214), pm=0)])],
    lunotto=[('r', 0, 1.360), ('r', .560, 1.350, .035), ('r', .618, .985, .04), ('r', 0, .972)], tetto_fine=-1.440,
    vetri=dict(chiude=(-1.545, -1.400), divisori=[(-1.200, .070, 1)], spigolo=.025),
    porta=dict(y=.262, raggio=.04, arco=.05, stacco=62), maniglie=[(.115, .820), (.115, .835)],
    sottoporta=(.262, .262),
    specchio=dict(p=(.865, .975, .490), l=(.150, .115, .100), uno=None), canalina=None,
    muso_ap=[
        dict(q=[('d', 0, .501), ('d', .60, .501), ('f', 1.70, .501), ('f', 1.35, .494), ('f', 1.35, .10), ('d', 0, .14)], col=STINTO, lontana=1),
        dict(q=[('d', 0, .268), ('d', .58, .268), ('f', 1.70, .268), ('f', 1.35, .268), ('f', 1.35, .10), ('d', 0, .14)], col=GREZZO, giu=.004),
        dict(q=[('d', 0, .656), ('d', .418, .656, .006), ('d', .418, .628, .006), ('d', .30, .620, .05), ('d', 0, .620)], col=NERO, giu=.018, ombra=.3, lontana=1, stecche=[(.638, .008)], scol=(84, 86, 90)),
    ], targa_ant=(.385, .055),
    coda_ap=[
        dict(q=[('r', 0, .501), ('r', .60, .501), ('f', -1.70, .501), ('f', -1.38, .494), ('f', -1.38, .10), ('r', 0, .14)], col=STINTO, lontana=1),
        dict(q=[('r', 0, .268), ('r', .58, .268), ('f', -1.70, .268), ('f', -1.38, .268), ('f', -1.38, .10), ('r', 0, .14)], col=GREZZO, giu=.004),
    ], targa_post=dict(y=.660, tasca=[('r', 0, .740), ('r', .285, .740, .010), ('r', .285, .595, .010), ('r', 0, .595)], listello=(.120, .772, .010, NERO)),
    giri_archi=.17, smusso=[(-1.8, .035), (-1.2, .045), (0, .045), (.4, .042), (.7, .030), (1.0, .028), (1.8, .028)],
    fianco_ap=[dict(q=[('f', -.80, .488, .006), ('f', .745, .488, .006), ('f', .745, .528, .006), ('f', -.80, .528, .006)], col=STINTO, giu=-.008, lontana=1)],
    vicina=dict(tol=.014, muso=(.28, .43, .478, .57, .71, .80)), tergilunotto=dict(y=.995, su=.03, l=.40), antenna=.55, ruota='ferro_scatola', larga_ruota=.17, ruota_dentro=.092)
CERCHI = {
    'ferro_scatola': dict(n=8, lati=16, mozzo=.60, dentro=.30, fuori=.44, tappo=.20, col=(112, 114, 118), lato=(38, 39, 42), bordo=(122, 125, 129), piatta=True, misure=dict(r=.265, larg=.17, quota=.64)),   # ferro a vista: otto fori, il mozzo piccolo
    'latta12': dict(n=14, lati=16, mozzo=.58, dentro=.17, fuori=.30, tappo=.34, col=LATTA, lato=(58, 60, 64), bordo=(126, 129, 133), piatta=True, misure=dict(r=.265, larg=.17, quota=.62)),   # coppa grigia piatta: un giro di feritoie strette sul bordo
}
