# Scocca `morbida`: due volumi dalle spalle piene, muso lungo e liscio, vetri piccoli, fanali alti ai lati del lunotto. Voci e unità come in utilitaria.py e in cima a tools/auto.py.
from auto_tinte import *
SHAPES = {
    'morbida': dict(L=3.99, W=.85, hr=1.5, hh=.87, hb=1.0, fa=.84, ra=.66, yD=1.02, eD=.13, wr=.302, y0=.18, tw=.72, nose=.2, tail=.16, dA=1.11, dB=2.0, eC=.53, bz=-.185, zf=.72, zd=-1.2),
}
SHAPES['virgola_3'] = {**SHAPES['morbida'], 'p3': True, 'bz': -.5}
SHAPES['virgola_f'] = {**SHAPES['virgola_3'], 'panel': True}
SHAPES['iarda'] = {**SHAPES['morbida'], 'hr': 1.53, 'tw': .76, 'dA': .88, 'dB': 1.76, 'eC': .36, 'fa': .78, 'bz': -.13, 'zf': .80, 'zd': -1.29}
CERCHI = {   # cinque razze larghe
    'ferro_scuro': dict(n=9, lati=16, mozzo=.60, dentro=.24, fuori=.44, col=(82, 84, 88), lato=(38, 39, 42), bordo=(92, 94, 98), piatta=True, misure=dict(r=.302, larg=.19, quota=.66)),   # acciaio verniciato di grigio scuro
    'larghe5': dict(n=5, lati=16, mozzo=.26, dentro=.25, fuori=.42, col=(186, 189, 193), lato=(92, 94, 98), bordo=(188, 191, 195), misure=dict(r=.302, larg=.19, quota=.68)),
    'coppa10': dict(n=10, lati=20, mozzo=.42, dentro=.22, fuori=.34, col=(176, 179, 183), lato=(108, 110, 114), bordo=(170, 173, 177), piatta=True, misure=dict(r=.302, larg=.19, quota=.67)),   # copricerchio a dieci fessure strette
    'coppa8': dict(n=8, lati=16, mozzo=.50, dentro=.33, fuori=.60, col=(170, 173, 177), lato=(112, 114, 118), bordo=(166, 169, 173), piatta=True, misure=dict(r=.302, larg=.19, quota=.67)),   # copricerchio a otto fessure
}
TRATTI = {
    'morbida': dict(
        base=dict(y0=.18, hr=1.5), vetro_lontano=0,
        cintura=[(-1.95, 1.105), (-1.3, 1.080), (-.9, 1.062), (-.2, 1.024), (.4, .992), (.9, .968), (2.0, .90)],
        fianco=[(.13, .875), (.18, .925), (.23, .957), (.29, .974), (.36, .984), (.46, .992), (.58, .999), (.68, 1.0), (.78, .996), (.86, .985), (.93, .966), (1.0, .938), (1.06, .908), (1.2, .842), (1.35, .768), (1.47, .705), (1.65, .59)],
        pianta=[(-1.995, .935), (-1.6, .976), (-1.2, 1.0), (-.3, 1.0), (.6, .997), (1.1, .985), (1.55, .960), (1.995, .885)],
        pianta_alta=[(-1.995, .82), (-1.6, .90), (-1.2, .955), (-.6, .99), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .90)],
        muso=[(.12, .15), (.17, .082), (.21, .044), (.27, .016), (.35, .004), (.44, 0), (.52, .003), (.58, .015), (.63, .036), (.68, .07), (.73, .12), (.8, .22), (.92, .45)],
        muso_curva=(.03, 2), muso_angolo=[(.2, .22), (.5, .25), (.8, .28)],
        muso_pianta=[(.22, [(0, 0, .16), (.45, .042, .05), (.85, .3)]), (.48, [(0, 0, .16), (.43, .04, .05), (.85, .31)]), (.72, [(0, 0, .18), (.35, .046, .06), (.84, .34)])],
        muso_spigoli=[dict(p=[(0, .262), (.42, .272), (.8, .345)], forte=.012, su=.045, giu=.05)],
        cofano=[(0, .59), (.04, .664), (.09, .722), (.17, .782), (.3, .848), (.5, .918), (.8, .984), (1.11, 1.02), (1.4, 1.04)],
        cofano_bombe=.090, nervatura=dict(davanti=.3, dietro=.182, alta=.012, alta_vetro=.008),
        tetto=[(.90, .888), (1.11, 1.016), (1.3, 1.126), (1.5, 1.239), (1.7, 1.343), (1.86, 1.412), (2.0, 1.455), (2.2, 1.486), (2.45, 1.499), (2.65, 1.499), (3.0, 1.480), (3.25, 1.449), (3.46, 1.408), (3.7, 1.345), (4.1, 1.22)],
        tetto_bombe=.062, vetro_curva=.18,
        coda=[(.12, .18), (.17, .11), (.22, .063), (.30, .026), (.42, .004), (.52, 0), (.60, .002), (.68, .008), (.76, .018), (.86, .036), (.96, .066), (1.04, .106), (1.12, .166), (1.22, .262), (1.36, .408), (1.5, .555)],
        coda_piega=dict(y=.650, alto=.028, fondo=.014), coda_curva=.13, coda_angolo=[(.2, .22), (.6, .22), (.95, .18), (1.1, .13), (1.4, .10)],
        smusso=[(-2, .07), (-1.2, .08), (0, .08), (.3, .065), (.8, .06), (1.0, .10), (1.4, .16), (2, .17)],
        archi=(.010, .022, .034), labbro=(.016, .007),
        piega=dict(z=[(-1.9, .885), (-1.2, .860), (-.6, .838), (.2, .808), (1.1, .770)], forte=0, da=-1.88, a=1.05),
        solchi=[dict(z=[(-1.2, .400), (1.0, .375)], forte=-.013, alto=.075, da=-.95, a=.74, sfuma=.3)],
        fondo=.19,
        cofano_filo=dict(d=[(.76, .080), (1.00, .090), (1.18, .112), (1.37, .114)], punti=[('t', .672, 1.440, .10), ('t', .610, 1.575, .16), ('t', .520, 1.700, .14), ('t', .420, 1.810, .10), ('t', .22, 1.876, .2), ('t', 0, 1.890)], punta=1.37, angolo=('t', .420, 1.810)),
        montante=[(-2, .085), (0, .085), (.25, .058), (.9, .056)],
        faro=None, muso_giunto=50, muso_fuga=(.012, 0, .024),
        # goccia coricata: la punta in basso verso il mezzo, tonda e alta sul parafango; due moduli quadri a scaletta su fondo scuro, la luce che corre lungo il filo basso, la freccia è un filo arancio in alto (tools/auto_fari.py)
        fari=[dict(q=[('d', .425, .622, .02), ('d', .505, .694, .08), ('d', .590, .738, .12), ('f', 1.500, .792, .09), ('f', 1.418, .772, .06), ('f', 1.475, .690, .08), ('d', .720, .600, .10), ('d', .565, .545, .08)], giu=.040, fondo='antracite', pezzi=[
            dict(t='lente', p=(.548, .640), rx=.056, ry=.042, quadro=5, lati=12), dict(t='lente', p=(.664, .700), rx=.060, ry=.050, quadro=5, lati=12, lontana=1),
            dict(t='guida', lungo=(('d', .455, .600), ('f', 1.50, .690), ('d', .60, .555)), dentro=.014, largo=.012, lontana=1),
            dict(t='guida', lungo=(('d', .600, .742), ('f', 1.44, .790)), dentro=.014, largo=.012, luce='ambra')])],
        portellone=[('r', .528, 1.365), ('r', .542, 1.322)],
        fanale=[('r', .562, 1.20, .10), ('r', .598, 1.04, .06), ('r', .604, .960, .03), ('f', -1.80, .945, .05), ('f', -1.665, .985, .06), ('f', -1.575, 1.15, .12), ('f', -1.49, 1.312, .04)],
        portellone_giu=[('r', .552, 1.20, .10), ('r', .588, 1.04, .06), ('r', .597, .92, .05), ('r', .590, .735, .06), ('r', .48, .692, .08), ('r', 0, .686)],
        fanale_giunto=3, coda_giunto=128, coda_fuga=(-.03, -.20), coda_paraurti=[('r', .586, .735), ('r', .68, .742)],
        lunotto=[('r', 0, 1.370), ('r', .38, 1.364, .1), ('r', .470, 1.345, .03), ('r', .528, 1.16, .05), ('r', .548, 1.078, .045), ('r', .42, 1.052, .15), ('r', 0, 1.044)],
        tetto_fine=-1.470,
        vetri=dict(sopra=[(-1.6, .066), (-.9, .060), (-.3, .056), (.2, .052), (1.0, .050)], coda=[(-1.150, .05), (-1.045, .004)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.600, inclina=.13, barra=.040),
        porta=dict(y=.305, raggio=.06, arco=.05), maniglie=[(.165, .905), (.165, .935)],
        sottoporta=(.236, .226),
        specchio=dict(p=(.912, 1.045, .630), l=(.200, .150, .165)),
        muso_ap=[
            dict(q=[('d', 0, .228), ('d', .5, .228), ('f', 1.42, .238), ('f', 1.42, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(curva=[('d', 0, .562), ('d', .20, .564), ('d', .33, .571), ('d', .398, .570), ('d', .412, .548), ('d', .385, .510), ('d', .30, .482), ('d', .16, .471), ('d', 0, .468)], col=BOCCA, giu=.028, ombra=.75, lontana=1, stecche=[(.500, .010), (.532, .010)], scol=GRIGLIA),
            dict(q=[('d', 0, .358), ('d', .36, .358, .03), ('d', .475, .364, .02), ('d', .43, .300, .05), ('d', 0, .284)], col=BOCCA, giu=.032, ombra=.85, lontana=1, stecche=[(.312, .011), (.338, .011)], scol=GRIGLIA),
            dict(q=[('d', .590, .442, .02), ('d', .745, .462, .02), ('d', .752, .392, .02), ('d', .605, .368, .02)], col=BOCCA, giu=.024, ombra=.7, fendi=(.672, .414, .032)),
        ], targa_ant=(.415, .055),
        coda_ap=[
            dict(q=[('r', 0, .330), ('r', .46, .330, .06), ('r', .62, .300, .05), ('r', .72, .245, .03), ('r', .74, .165), ('r', 0, .165)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('r', .46, .392, .01), ('r', .70, .412, .01), ('r', .705, .380, .01), ('r', .47, .364, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.545, tasca=[('r', 0, .630), ('r', .300, .626, .02), ('r', .322, .466, .02), ('r', 0, .462)], pm=0, col=PLAST),
        fanale_dentro=dict(col=(104, 8, 13), bordo=.006, sporge=.012, vivo=(226, 30, 36), anelli=[(.668, 1.026, .036)], strisce=[
            dict(lungo=(('f', -1.655, .990), ('f', -1.500, 1.300)), da=.011, a=.027, col=(218, 26, 32), solo='minuti'),
            dict(q=[('r', .586, 1.122), ('f', -1.538, 1.144), ('f', -1.528, 1.168), ('r', .580, 1.146)], pm=20, col=(206, 92, 22), solo='minuti'),
            dict(q=[('r', .590, 1.076), ('f', -1.550, 1.096), ('f', -1.540, 1.120), ('r', .584, 1.100)], pm=0, col=(222, 220, 216), solo='minuti'),
            dict(q=[('r', .583, 1.100), ('f', -1.50, 1.120), ('f', -1.50, 1.144), ('r', .578, 1.122)], pm=1, col=BIANCO)]),
        tergilunotto=dict(y=1.075, su=.02, l=.34), antenna=-1.36, scarico=[dict(x=-.44, y=.246, z=.050, r=.024, giu=.25)], sportellino=(-1.43, .930, .062),
        guidata=dict(torce=3.6, file=(.26, .34, .42, .52, .62, .72, .83, .95), muso=(.215, .25, .30, .35, .40, .45, .50, .55, .60, .64, .69, .74, .79, .84)),   # muso: file più fitte, se no sulle guance i riflessi fanno la tenda
        ruota='larghe5', larga_ruota=.19, ruota_dentro=.106, luce=.045,
        ),
}
_taglio = [('d', .42, .640), ('d', .58, .672, .12), ('f', 1.56, .722, .12), ('f', 1.40, .760)]
# tre porte: porta lunga, dietro un vetro piccolo a trapezio, paracolpi neri, niente fendinebbia, copricerchio
TRATTI['virgola_3'] = variante(TRATTI['morbida'],
    vetri=dict(coda=[(-1.190, .05), (-1.080, .012)]), maniglie=[(.165, .915)],
    fianco_ap=[dict(q=[('f', -.86, .470, .015), ('f', .700, .455, .015), ('f', .700, .512, .015), ('f', -.90, .527, .015)], col=PLAST, giu=-.009, lontana=1)],
    # il paraurti sportivo: sotto la griglia la faccia non scappa, scende dritta fino a un labbro che sporge di tre centimetri, larga come un grembiule, e risale tesa verso la ruota
    muso=[(.12, .090), (.16, .040), (.20, .010), (.245, -.004), (.29, -.002), (.36, .002), (.44, 0), (.52, .003), (.58, .015), (.63, .036), (.68, .070), (.73, .120), (.80, .220), (.92, .45)],
    muso_pianta=[(.22, [(0, 0, .16), (.50, .030, .05), (.86, .235)]), (.48, [(0, 0, .16), (.43, .040, .05), (.85, .310)]), (.72, [(0, 0, .18), (.35, .046, .06), (.84, .340)])],
    muso_spigoli=[dict(p=[(0, .288), (.42, .300), (.64, .345), (.84, .425)], forte=.022, su=.030, giu=.060)],
    # sotto il cofano una narice stretta con le punte in su, la bocca è quella bassa, larga, appoggiata sul labbro. Non più lontana di così da `morbida`: oltre i trenta metri il gioco le presta il modello lontano di quella
    muso_ap=[TRATTI['morbida']['muso_ap'][0], dict(q=[('d', 0, .580), ('d', .30, .586, .03), ('d', .428, .600, .006), ('d', .345, .526, .03), ('d', 0, .512)], col=BOCCA, giu=.026, ombra=.8, lontana=1, stecche=[(.547, .010)], scol=GRIGLIA, fino=.35),
        dict(q=[('d', 0, .386), ('d', .42, .390, .03), ('d', .562, .436, .012), ('d', .49, .334, .05), ('d', .30, .306, .05), ('d', 0, .303)], col=BOCCA, giu=.034, ombra=.85, lontana=1, stecche=[(.331, .010), (.360, .010)], scol=GRIGLIA, fino=.47),
        dict(q=[('d', .585, .425, .02), ('d', .700, .470, .03), ('d', .755, .500, .02), ('d', .748, .448, .03), ('d', .660, .388, .03)], col=BOCCA, giu=.030, ombra=.8, vicina=1)], targa_ant=(.449, .055),
    # la stessa goccia tagliata in due da una fascia in tinta: sotto un riflettore a righe con la lampadina in vista, sopra una striscia scura e la freccia col vetro chiaro
    fari=[{**TRATTI['morbida']['fari'][0], 'fondo': 'cromo', 'giu': .034, 'pezzi': [
        dict(t='righe', n=9, linea=_taglio, lato='giu', dentro=.008), dict(t='perla', p=(.600, .620), r=.026, ghiera=(120, 123, 128), luce='calda', sotto=.008, lontana=1),
        dict(t='zona', linea=_taglio, lato='su', fondo='fumo', giu=.016), dict(t='zona', linea=[('f', 1.535, .60), ('f', 1.475, .90)], lato='fuori', fondo='chiara', giu=.010),
        dict(t='divisorio', linea=_taglio, largo=.024)]}], ruota='coppa8')
# furgonetta: dietro la porta il finestrino è di lamiera, stampato nel fianco; paraurti, specchi e maniglie di plastica nera, cerchi di ferro
TRATTI['virgola_f'] = variante(TRATTI['virgola_3'],
    fianco_ap=[dict(q=[('f', -1.10, 1.100, .05), ('f', -.59, 1.070, .03), ('f', -.59, 1.374, .03), ('f', -1.18, 1.338, .05)], pm=1, col=BIANCO, giu=.010, muro=BIANCO, mpm=1)],
    # il paraurti è un pezzo solo di plastica nera, in piedi, un centimetro e mezzo davanti alla lamiera: il gradino gira tutto il muso e sale verso la ruota, e il nero finisce lì
    muso=[(.12, .13), (.17, .062), (.21, .026), (.27, .002), (.35, -.012), (.44, -.016), (.52, -.013), (.56, -.004), (.58, .014), (.63, .036), (.68, .07), (.73, .12), (.8, .22), (.92, .45)], muso_angolo=[(.2, .17), (.5, .19), (.8, .28), (1.1, .31), (1.5, .35)],
    muso_pianta=TRATTI['morbida']['muso_pianta'], muso_spigoli=[dict(p=[(0, .566), (.4, .572), (.62, .600), (.84, .655)], forte=.024, su=.012, giu=.12)],
    muso_ap=[dict(q=[('d', 0, .579), ('d', .40, .585, .05), ('d', .62, .613, .05), ('d', .80, .657), ('f', 1.42, .668, .05), ('f', 1.29, .590), ('f', 1.29, .165), ('d', 0, .165)], col=PLAST, lontana=1),
        dict(q=[('d', 0, .388), ('d', .46, .394, .03), ('d', .58, .378, .03), ('d', .53, .290, .04), ('d', 0, .278)], col=BOCCA, giu=.030, ombra=.85, lontana=1, stecche=[(.312, .012), (.350, .012)], scol=GRIGLIA)], targa_ant=(.492, .055),
    fari=[dict(q=[('d', .44, .655, .03), ('t', .5, 1.765, .1), ('t', .585, 1.668, .15), ('t', .700, 1.425, .09), ('f', 1.46, .748, .06), ('d', .735, .685, .08), ('d', .57, .628, .06)], fondo='cromo', giu=.036, pezzi=[   # il più povero: una parabola sola e la freccia nella fascia sotto
        dict(t='parabola', p=(.622, .708), r=.052, lontana=1), dict(t='zona', linea=[('d', .42, .652), ('d', .57, .652, .15), ('d', .74, .705, .15), ('f', 1.42, .790)], lato='giu', fondo='ambra', giu=.010)])],
    coda_ap=[dict(q=[('r', 0, .676), ('r', .55, .676), ('r', .66, .732), ('f', -1.80, .740), ('f', -1.52, .600), ('f', -1.52, .165), ('r', 0, .165)], col=PLAST, lontana=1), *TRATTI['morbida']['coda_ap'][1:]],
    targa_post=dict(col=NERO), maniglia_col=NERO, specchio=dict(col=PLAST), sottoporta=(.262, .256), ruota='ferro_scuro')
# faccia sua: muso corto col becco in tinta che scende su una presa ovale, tre trattini di luce, vetri più grandi, fanali ad ala piegata sotto il lunotto
TRATTI['iarda'] = variante(TRATTI['morbida'], base=dict(hr=1.53),
    cintura=[(-1.95, 1.100), (-1.3, 1.068), (-.9, 1.040), (-.2, .992), (.4, .955), (.9, .928), (2.0, .86)],
    fianco=[(.13, .875), (.18, .925), (.23, .957), (.29, .976), (.36, .985), (.46, .992), (.58, .998), (.68, 1.0), (.78, .998), (.86, .990), (.93, .975), (1.0, .950), (1.06, .924), (1.2, .866), (1.35, .800), (1.47, .742), (1.65, .64)],
    muso=[(.12, .15), (.17, .085), (.21, .045), (.27, .020), (.35, .012), (.45, .014), (.53, .012), (.59, .004), (.64, 0), (.69, .008), (.74, .030), (.79, .068), (.84, .125), (.92, .27)], muso_curva=.20,
    cofano=[(0, .722), (.05, .802), (.11, .864), (.20, .920), (.34, .968), (.54, 1.008), (.72, 1.034), (.88, 1.052), (1.2, 1.08)], cofano_bombe=.080, nervatura=dict(davanti=.16, dietro=.50, alta=.012),
    tetto=[(.68, .920), (.88, 1.048), (1.08, 1.170), (1.28, 1.283), (1.48, 1.382), (1.65, 1.447), (1.80, 1.487), (2.0, 1.516), (2.3, 1.529), (2.6, 1.530), (3.0, 1.519), (3.3, 1.502), (3.56, 1.481), (3.8, 1.455), (4.1, 1.41)], tetto_bombe=.055,
    coda=[(.12, .17), (.17, .10), (.22, .052), (.30, .020), (.42, .003), (.52, 0), (.60, .004), (.68, .014), (.76, .024), (.86, .036), (.96, .050), (1.04, .066), (1.12, .094), (1.22, .144), (1.36, .226), (1.5, .32)],
    solchi=(), piega=dict(z=[(-1.9, .610), (-1.0, .515), (.7, .385), (1.1, .360)], forte=.013, da=-1.12, a=.92),
    cofano_filo=dict(d=[(.76, .078), (1.05, .086), (1.20, .096)], punti=[('t', .662, 1.40, .20), ('t', .590, 1.61, .15), ('t', .500, 1.80, .10), ('t', .390, 1.900, .03), ('t', .20, 1.911, .15), ('t', 0, 1.918)], punta=1.20, angolo=('t', .390, 1.900)),
    faro=[('f', 1.56, .716, .05), ('d', .70, .680, .10), ('d', .52, .690, .10)], faro_giunto=0,
    portellone=[('r', .558, 1.388), ('r', .585, 1.24, .1), ('r', .612, 1.110)],
    fanale=[('r', .56, 1.058, .02), ('r', .375, 1.012, .012), ('r', .56, .915, .06), ('f', -1.835, .835, .04), ('f', -1.73, .885, .06), ('f', -1.525, 1.050, .015), ('f', -1.67, 1.092, .05)], fanale_giunto=3, coda_fuga=(.05, -.12), coda_paraurti=None,
    portellone_giu=[('r', .605, .98, .1), ('r', .595, .76, .06), ('r', .48, .700, .08), ('r', 0, .692)],
    lunotto=[('r', 0, 1.402), ('r', .42, 1.396, .1), ('r', .520, 1.376, .03), ('r', .585, 1.120, .05), ('r', .42, 1.052, .10), ('r', 0, 1.040)],
    tetto_fine=-1.650,
    vetri=dict(sopra=[(-1.6, .062), (-.9, .056), (-.3, .052), (.2, .050), (.75, .056), (1.16, .125)], coda=[(-1.255, .05), (-1.130, .004)], specchio=.665),
    maniglie=[(.165, .890), (.165, .930)], specchio=dict(p=(.912, 1.018, .705)),
    muso_ap=[
        TRATTI['morbida']['muso_ap'][0],
        dict(q=[('d', 0, .590, .03), ('d', .10, .602, .10), ('d', .24, .652, .12), ('d', .434, .712, .004), ('d', .444, .697, .004), ('d', .25, .632, .12), ('d', .11, .582, .10), ('d', 0, .570, .03)], col=LUCIDO, giu=.012, lontana=1),   # il becco: una fessura sola che scende dai due fari e sorride nel mezzo
        dict(curva=[('d', 0, .500), ('d', .12, .508), ('d', .26, .520), ('d', .40, .504), ('d', .492, .450), ('d', .505, .375), ('d', .42, .306), ('d', .24, .272), ('d', 0, .264)], col=BOCCA, giu=.034, ombra=.85, lontana=1, stecche=[(.300, .012), (.340, .012), (.380, .012), (.420, .012), (.460, .012)], scol=GRIGLIA),
        dict(q=[('d', .600, .505, .02), ('d', .765, .540, .02), ('d', .765, .440, .03), ('d', .665, .420, .03)], col=BOCCA, giu=.024, ombra=.7, fendi=(.712, .482, .034)),
    ], targa_ant=(.400, .055),
    # un triangolo che sale sul parafango: verso il mezzo il riflettore a righe, verso il fianco nero coi tre trattini di luce in salita, in cima la freccia col vetro chiaro
    faro_dentro=dict(fondo='cromo', giu=.034, pezzi=[
        dict(t='righe', n=6, linea=[('d', .640, .66), ('d', .665, .90)], lato='dentro', dentro=.006, gira=90), dict(t='perla', p=(.570, .745), r=.026, ghiera=(120, 123, 128), luce='calda', sotto=.008),
        dict(t='zona', linea=[('d', .640, .66), ('d', .665, .90)], lato='fuori', fondo='nero'),
        dict(t='cubi', linea=[('d', .690, .735), ('f', 1.44, .860)], n=3, lato=(.052, .016), lontana=1),
        dict(t='zona', linea=[('f', 1.42, .74), ('f', 1.32, .95)], lato='fuori', fondo='chiara', giu=.010)]),
    coda_ap=[
        dict(q=[('r', 0, .345), ('r', .40, .345, .06), ('r', .56, .400, .06), ('r', .72, .405, .06), ('f', -1.78, .33, .08), ('f', -1.70, .165), ('r', 0, .165)], col=PLAST, giu=.012, lontana=1),
        dict(q=[('r', .60, .385, .01), ('r', .725, .390, .01), ('r', .725, .350, .01), ('r', .61, .345, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1)],
    targa_post=dict(y=.810, tasca=[('r', 0, .905), ('r', .285, .902, .02), ('r', .30, .738, .02), ('r', 0, .735)], pm=1, col=BIANCO, listello=(.250, .886, .010, LUCIDO)),
    fanale_dentro=dict(col=(120, 9, 14), strisce=[
        dict(q=[('r', .435, 1.016, .004), ('r', .610, .985, .04), ('f', -1.730, 1.008, .04), ('f', -1.570, 1.050, .004), ('f', -1.590, 1.028, .004), ('f', -1.745, .972, .04), ('r', .615, .950, .04), ('r', .455, .996, .004)], col=(222, 26, 32)),   # la piega dell'ala
        dict(lungo=(('r', .43, .980), ('f', -1.80, .850)), da=.010, a=.028, col=(224, 220, 216), pm=0),
        dict(lungo=(('f', -1.79, .855), ('f', -1.58, 1.00)), da=.010, a=.028, col=(204, 88, 18), pm=20)], anelli=()),
    tergilunotto=dict(y=1.070, su=.02, l=.34), antenna=-1.39, sportellino=(-1.44, .935, .062), ruota='coppa10',
    ala=dict(x=.53, davanti=.10, lungo=.13, scende=.014, h=.026, sotto=1.375, stop=.14))
