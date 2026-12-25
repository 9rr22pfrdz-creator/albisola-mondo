# Scocca `moderna`: due volumi bassi e larghi, cinque porte, parabrezza molto inclinato, coda corta e coricata. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
AZZURRO = (38, 122, 214)
SHAPES = {
    'moderna': dict(L=4.05, W=.875, hh=.85, hb=.97, hr=1.43, dA=1.02, dB=1.95, eC=.55, eD=.15, yD=.99, fa=.83, ra=.66, wr=.32, y0=.155, tw=.7, nose=.2, tail=.16, bz=-.135, zf=.77, zd=-1.27),
}
SHAPES['clizia_e'] = {**SHAPES['moderna']}
SHAPES['refolo'] = {**SHAPES['moderna'], 'hr': 1.475, 'tw': .75, 'dA': 1.10, 'dB': 1.86, 'eC': .42, 'eD': .09, 'yD': 1.02, 'wr': .31, 'y0': .165, 'zd': -1.32}

# disegni di ruota: cinque coppie di razze lucide su fondo nero; cinque pale quasi piene per l'elettrica; otto razze a ventaglio, argento
CERCHI = {
    'bicolori5': dict(lati=16, n=5, coppia=.50, mozzo=.30, dentro=.16, fuori=.285, col=(206, 209, 213), lato=(20, 21, 23), bordo=(172, 175, 180), smusso=(34, 35, 38), misure=dict(r=.315, larg=.19, quota=.745)),
    'pale5': dict(lati=16, n=5, mozzo=.46, dentro=.40, fuori=.86, col=(176, 179, 184), lato=(20, 21, 23), bordo=(160, 163, 168), smusso=(120, 123, 128), misure=dict(r=.315, larg=.19, quota=.73)),
    'ventaglio8': dict(lati=16, n=8, mozzo=.30, dentro=.15, fuori=.33, col=(184, 187, 191), lato=(92, 94, 98), bordo=(186, 189, 193), misure=dict(r=.315, larg=.19, quota=.70)),
}
TRATTI = {
    'moderna': dict(
        base=dict(y0=.155, hr=1.43), vetro_lontano=0,
        guidata=dict(torce=2.6, file=(.26, .34, .42, .52, .62, .72, .80, .88, .96), muso=(.215, .25, .30, .35, .40, .45, .50, .545, .585, .625, .66, .70, .74, .78, .82, .86)),   # la porta dietro sta fra la cintura che sale e il parafango largo: file più fitte, se no il riflesso si spezza
        cintura=[(-1.95, 1.115), (-1.3, 1.068), (-.7, 1.012), (-.1, .968), (.5, .938), (1.0, .915), (2.0, .85)],
        fianco=[(.13, .865), (.17, .912), (.215, .950), (.26, .968), (.31, .972), (.37, .970), (.46, .977), (.58, .992), (.70, 1.0), (.80, .997), (.87, .983), (.93, .958), (1.0, .920), (1.06, .884), (1.2, .808), (1.35, .720), (1.47, .645), (1.65, .53)],
        pianta=[(-2.025, .93), (-1.7, .985), (-1.35, 1.0), (-.7, .986), (0, .980), (.6, .985), (1.15, .990), (1.5, .966), (1.8, .915), (2.025, .85)],
        pianta_alta=[(-2.0, .74), (-1.6, .845), (-1.2, .920), (-.6, .978), (0, 1.0), (.5, .985), (1.0, .95), (1.5, .90)],
        # la prua: una chiglia stretta in mezzo e due ali che scappano; a mezza faccia una mensola ad ali di gabbiano, bassa nel mezzo e alta verso i fari, sotto cui il paraurti è pieno; il labbro del cofano fa ombra sulla fascia nera
        muso=[(.12, .15), (.16, .075), (.2, .03), (.26, .006), (.33, 0), (.42, .002), (.5, .008), (.56, .018), (.62, .034), (.68, .046), (.73, .058), (.78, .088), (.84, .16), (.92, .31)],
        muso_curva=(.03, 2), muso_angolo=[(.2, .16), (.5, .18), (.8, .22)],
        muso_pianta=[
            (.24, [(0, 0, .12), (.3, .02, .05), (.7, .115, .08), (.88, .27)]), (.5, [(0, 0, .16), (.26, .016, .05), (.7, .135, .08), (.88, .3)]),
            (.68, [(0, -.024, .05), (.15, .012, .03), (.66, .14, .08), (.86, .34)]), (.8, [(0, -.02, .06), (.17, .016, .05), (.62, .15, .08), (.86, .38)])],
        muso_spigoli=[
            dict(p=[(0, .574), (.16, .596), (.42, .64), (.8, .662)], forte=.028, su=.016, giu=.2, sfuma=.1),
            dict(p=[(0, .772), (.16, .764), (.42, .772), (.66, .83), (.8, .876)], forte=.018, su=.09, giu=.014),
            dict(p=[(0, .234), (.5, .24), (.84, .29)], forte=.012, su=.05, giu=.03)],
        cofano=[(0, .69), (.05, .75), (.11, .793), (.2, .834), (.36, .876), (.6, .913), (.85, .941), (1.03, .957), (1.3, .985)],
        cofano_bombe=.078, nervatura=dict(davanti=.12, dietro=.596, alta=.02, alta_vetro=.014),
        tetto=[(.80, .848), (1.02, .953), (1.25, 1.066), (1.5, 1.186), (1.75, 1.307), (1.95, 1.381), (2.15, 1.419), (2.4, 1.436), (2.6, 1.434), (2.85, 1.419), (3.1, 1.394), (3.3, 1.364), (3.5, 1.330), (4.05, 1.21)],
        tetto_bombe=.052, vetro_curva=.18,
        coda=[(.12, .24), (.17, .155), (.22, .09), (.30, .038), (.42, .006), (.52, 0), (.58, .008), (.66, .032), (.74, .052), (.84, .070), (.92, .090), (.98, .116), (1.04, .168), (1.2, .340), (1.34, .490), (1.5, .66)],
        coda_piega=dict(y=.585, alto=.020, fondo=.014), coda_curva=.15, coda_angolo=[(.2, .22), (.6, .24), (.95, .18), (1.1, .12), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .13), (2, .14)],
        archi=(.012, .024, .046), labbro=(.016, .007),
        # la fiancata: in basso una piega che sale verso la coda, con sotto la lamiera scavata; in alto un fianco largo che nasce a metà della porta dietro
        piega=dict(z=[(-1.0, .530), (-.4, .490), (.2, .455), (.8, .425)], forte=.014, da=-1.35, a=1.10),
        solchi=[dict(z=[(-1.95, .950), (-1.3, .935), (-.7, .895), (0, .86)], forte=.026, alto=.090, da=-2.3, a=.10, sfuma=1.1)],
        fondo=.178,
        cofano_filo=dict(d=[(.86, .072), (1.0, .076), (1.20, .078), (1.46, .084)], punti=[('t', .692, 1.500, .05), ('t', .655, 1.575, .08), ('t', .555, 1.715, .08), ('t', .420, 1.808, .05), ('t', .22, 1.868, .2), ('t', 0, 1.888)], punta=1.46, angolo=('t', .420, 1.808)),
        montante=[(-2, .080), (0, .078), (.25, .054), (.9, .054)],
        faro=None, muso_giunto=50, muso_fuga=(.012, 0, .024),
        # il faro è un cuneo posato sulla mensola: basso accanto alla fascia, la coda alta sul parafango sotto il labbro del cofano. Verso il centro nero, come la fascia; fuori cromato, con la lente in piedi sul confine e l'angolo di vetro chiaro; la luce entra dalla fascia, scende di un gradino e passa sotto la lente
        fari=[dict(q=[('d', .42, .742, .01), ('d', .6, .778, .06), ('f', 1.565, .828, .015), ('f', 1.69, .728, .06), ('d', .72, .690, .05), ('d', .56, .664, .05), ('d', .42, .672, .01)], giu=.036, fondo='cromo', lontano=(206, 208, 211), pezzi=[   # lontano: resta cromo anche nel modello lontano, se no di notte si accende tutto
            dict(t='zona', linea=[('d', .556, .62), ('d', .600, .85)], lato='dentro', fondo='nero', giu=.034, lontana=1),
            dict(t='lente', p=(.652, .752), r=.040, lontana=1), dict(t='zona', linea=[('f', 1.70, .64), ('f', 1.61, .86)], lato='fuori', fondo='chiara', giu=.008),
            dict(t='guida', linea=[('d', .432, .716), ('d', .578, .726, .005), ('d', .568, .686, .005), ('d', .725, .708)], largo=.012)])],
        fanale=[('r', .612, .835, .02), ('r', .70, .822, .06), ('f', -1.84, .826, .05), ('f', -1.66, .895, .03), ('f', -1.80, .962, .08)],
        portellone=[('r', .560, 1.290), ('r', .640, 1.14, .1), ('r', .660, 1.04, .06), ('r', .640, .965)], portellone_giu=[('r', .590, .720, .06), ('r', .560, .630, .05), ('r', .40, .612, .1), ('r', 0, .608)],
        fanale_giunto=2, coda_giunto=122,
        lunotto=[('r', 0, 1.274), ('r', .45, 1.268, .1), ('r', .535, 1.250, .03), ('r', .605, 1.105, .05), ('r', .47, 1.034, .2), ('r', 0, 1.018)],
        tetto_fine=-1.48,
        vetri=dict(sopra=[(-1.6, .058), (-.3, .050), (.2, .048), (.6, .050), (1.0, .050)], coda=[(-1.43, .060), (-.80, 0)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.66, inclina=.13, barra=.040, divisori=[(-1.187, .110)]),
        porta=dict(y=.275, raggio=.05, arco=.05, stacco=36), maniglie=[(.160, .845), dict(q=[('f', -1.150, 1.180, .012), ('f', -1.160, 1.280, .015), ('f', -1.212, 1.276, .015), ('f', -1.196, 1.195, .015)], col=NERO, giu=.014, ombra=.6, solo='minuti')],
        sottoporta=(.222, .210),
        specchio=dict(p=(.945, .990, .69), l=(.205, .145, .165), col=LUCIDO),
        muso_ap=[
            dict(q=[('d', 0, .212), ('d', .5, .212), ('f', 1.46, .222), ('f', 1.46, .155), ('d', 0, .155)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .743), ('d', .16, .738, .1), ('d', .30, .742, .2), ('d', .4165, .739), ('d', .4165, .673), ('d', .28, .646, .2), ('d', .16, .624, .1), ('d', 0, .604)], col=LUCIDO, giu=.012, lontana=1, stecche=[(.712, .009)], scol=METALLO),   # l'ala nera segue la mensola, e il suo listello prosegue nella luce del faro
            dict(q=[('d', 0, .743), ('d', .070, .740, .006), ('d', .050, .628, .016), ('d', 0, .614)], pm=1, mpm=1, col=BIANCO, giu=-.006, lontana=1),
            dict(q=[('d', 0, .482), ('d', .36, .484, .2), ('d', .56, .494, .1), ('d', .715, .512, .035), ('d', .735, .440, .05), ('d', .62, .325, .08), ('d', .36, .264, .1), ('d', 0, .256)], col=BOCCA, giu=.030, ombra=.85, lontana=1, fendi=(.655, .430, .038), stecche=[(.334, .012), (.374, .012), (.414, .012), (.454, .012)], scol=GRIGLIA, fino=.575),
        ], targa_ant=(.420, .055),
        coda_ap=[
            dict(q=[('r', 0, .548), ('r', .34, .545, .06), ('r', .50, .440, .08), ('r', .68, .345, .05), ('r', .74, .155), ('r', 0, .155)], col=PLAST, giu=.012, lontana=1),
            dict(q=[('r', .11, .905, .004), ('r', .46, .905), ('r', .46, .872), ('r', .11, .872, .004)], col=LUCIDO, giu=.006, vicina=1),
            dict(q=[('r', 0, .650), ('r', .49, .656, .004), ('r', .495, .640, .004), ('r', 0, .634)], col=METALLO, giu=0, solo='fuga'),
            dict(q=[('r', .56, .325, .01), ('r', .72, .335, .01), ('r', .725, .300, .01), ('r', .58, .290, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.460, tasca=[('r', 0, .530), ('r', .285, .528, .02), ('r', .29, .390, .02), ('r', 0, .388)], pm=0, col=PLAST),
        fanale_dentro=dict(col=(92, 7, 12), strisce=[
            dict(q=[('r', .64, .908, .01), ('f', -1.79, .910, .01), ('f', -1.79, .884, .01), ('r', .64, .878, .01)], col=(236, 34, 38)),
            dict(q=[('r', .64, .866, .01), ('f', -1.84, .866, .01), ('f', -1.84, .845, .01), ('r', .64, .845, .01)], col=(204, 88, 18), pm=20)]),
        fanali=[dict(q=[('r', .632, .960), ('r', .52, .940, .05), ('r', .425, .896, .03), ('r', .50, .855, .05), ('r', .606, .838)], sporge=.010, strisce=[
            dict(q=[('r', .604, .908, .01), ('r', .604, .878, .01), ('r', .462, .887, .01), ('r', .462, .905, .01)], col=(236, 34, 38)),
            dict(q=[('r', .598, .868, .01), ('r', .598, .850, .01), ('r', .53, .858, .01), ('r', .52, .870, .01)], col=(224, 220, 216), pm=0)])],
        fianco_ap=[dict(q=[('f', .73, .292, .01), ('f', .30, .378, .4), ('f', -.30, .452, .3), ('f', -.84, .448, .10), ('f', -.965, .345, .04), ('f', -.50, .318, .3), ('f', .20, .298, .3)], col=PLAST, giu=-.006, lontana=1),
            dict(q=[('f', .60, .300, .004), ('f', .10, .322, .3), ('f', -.50, .352, .3), ('f', -.92, .372, .01), ('f', -.94, .352, .004), ('f', -.50, .336, .3), ('f', .10, .308, .3)], col=METALLO, giu=-.010, solo='minuti')],
        tergilunotto=dict(y=1.042, su=.02, l=.34), antenna=-1.36, scarico=[dict(x=-.44, y=.225, z=.070, r=.025, giu=.25)], sportellino=(-1.50, .930, .062),
        ruota='bicolori5', larga_ruota=.19, ruota_dentro=.098, luce=.045,
        ala=dict(x=.545, davanti=.10, lungo=.185, scende=.030, h=.028, sotto=1.27, stop=.16)),
}
# l'elettrica: davanti la fascia è una lastra chiusa in tinta con un filo azzurro che finisce nella luce del faro; faro nero sottile con quattro cubetti in fila sopra una riga a gradino, una virgola nera nella guancia; una feritoia sola in basso, bassa e larga, niente scarico; un filo azzurro corre in basso tutto attorno, ruote a pale quasi piene
TRATTI['clizia_e'] = variante(TRATTI['moderna'],
    # un sasso di fiume: dal vetro alla bocca scende in un arco solo, la punta è bassa, le guance scappano presto; un labbro largo sopra la bocca e una tacca in piedi davanti alla ruota
    muso=[(.12, .16), (.16, .085), (.2, .036), (.26, .008), (.32, 0), (.4, .003), (.48, .012), (.56, .028), (.63, .05), (.69, .08), (.74, .118), (.79, .175), (.86, .29), (.93, .44)],
    muso_angolo=[(.2, .18), (.5, .2), (.8, .24)],
    muso_pianta=[
        (.26, [(0, 0, .22), (.5, .035, .1), (.72, .11, .07), (.88, .27)]), (.5, [(0, 0, .22), (.46, .048, .08), (.7, .155, .06), (.88, .33)]), (.72, [(0, -.012, .08), (.34, .07, .08), (.62, .17, .08), (.86, .4)])],
    muso_spigoli=[
        dict(p=[(0, .386), (.4, .39), (.6, .418)], forte=.018, su=.12, giu=.016, sfuma=.12),
        dict(p=[(.640, .37), (.700, .48), (.725, .62)], forte=-.014, dentro=.045, fuori=.07, sfuma=.08)],
    cofano=[(0, .6), (.05, .685), (.11, .748), (.2, .804), (.36, .862), (.6, .913), (.85, .941), (1.03, .957), (1.3, .985)],
    nervatura=dict(davanti=.06, dietro=.595, alta=.016, alta_vetro=.014),
    muso_ap=[
        dict(q=[('d', 0, .212), ('d', .5, .212), ('f', 1.46, .222), ('f', 1.46, .155), ('d', 0, .155)], col=PLAST, tutto=1),
        dict(q=[('d', .100, .668, .008), ('d', .27, .673, .2), ('d', .3965, .682), ('d', .3965, .622), ('d', .27, .596, .2), ('d', .078, .578, .008)], col=FILO, giu=.007, solo='fuga'),
        dict(q=[('d', .104, .664, .006), ('d', .27, .669, .2), ('d', .3965, .678), ('d', .3965, .626), ('d', .27, .600, .2), ('d', .082, .582, .006)], pm=1, mpm=1, col=BIANCO, giu=.009, buio=.86, stecche=[(.650, .010)], scol=AZZURRO),
        dict(q=[('d', 0, .684), ('d', .096, .678, .008), ('d', .072, .560, .018), ('d', 0, .546)], pm=1, mpm=1, col=BIANCO, giu=-.004, solo='fuga'),
        dict(q=[('d', 0, .366), ('d', .42, .370, .05), ('d', .60, .396, .03), ('d', .655, .372, .03), ('d', .55, .278, .06), ('d', 0, .252)], col=BOCCA, giu=.028, ombra=.8, lontana=1, stecche=[(.296, .014), (.330, .014)], scol=PLAST, fino=.50),
        dict(q=[('d', 0, .378), ('d', .42, .382, .05), ('d', .61, .410, .01), ('d', .606, .398, .01), ('d', .42, .370, .05), ('d', 0, .366)], col=AZZURRO, giu=.002, vicina=1),
        dict(curva=[('d', .688, .548), ('d', .712, .556), ('d', .727, .535), ('d', .716, .492), ('d', .690, .446), ('d', .655, .412), ('d', .676, .452), ('d', .690, .500)], col=NERO, giu=.016, ombra=.6, vicina=1),   # la tacca a virgola davanti alla ruota
    ], targa_ant=(.480, .055),
    cofano_filo=dict(d=[(.86, .072), (1.0, .076), (1.20, .078), (1.44, .084)], punti=[('t', .690, 1.460, .05), ('t', .645, 1.560, .10), ('t', .575, 1.725, .10), ('t', .46, 1.800, .10), ('t', .30, 1.862, .15), ('t', 0, 1.893)], punta=1.44, angolo=('t', .46, 1.800)),
    # un taglio sottile, dalla V in mezzo fin sul parafango
    fari=[dict(q=[('d', .4, .682, .012), ('d', .58, .722, .08), ('f', 1.56, .800, .010), ('f', 1.655, .742, .04), ('d', .68, .662, .08), ('d', .52, .618, .06), ('d', .4, .622, .012)], giu=.030, fondo='nero', filo=None, pezzi=[
        dict(t='guida', lontana=1, linea=[('d', .410, .660), ('d', .560, .672, .005), ('d', .552, .634, .005), ('d', .700, .672)], largo=.011),
        dict(t='cubi', linea=[('d', .505, .692), ('d', .58, .712), ('d', .695, .752)], n=5, lato=(.030, .024))])],
    coda_ap=[
        dict(q=[('r', 0, .345), ('r', .52, .345, .06), ('r', .68, .300, .05), ('r', .74, .155), ('r', 0, .155)], col=PLAST, giu=.012, lontana=1),
        dict(q=[('r', 0, .357), ('r', .525, .357, .06), ('r', .690, .310, .02), ('r', .684, .298, .02), ('r', .52, .345, .06), ('r', 0, .345)], col=AZZURRO, giu=.002, vicina=1),
        dict(q=[('r', .11, .905, .004), ('r', .46, .905), ('r', .46, .872), ('r', .11, .872, .004)], col=LUCIDO, giu=.006, vicina=1),
        dict(q=[('r', .60, .280, .01), ('r', .715, .270, .01), ('r', .72, .240, .01), ('r', .61, .250, .01)], pm=3, col=(116, 10, 15), giu=.003, solo='fuga'),
    ], targa_post=dict(tasca=[('r', 0, .540), ('r', .30, .538, .02), ('r', .31, .384, .02), ('r', 0, .382)], pm=1, col=BIANCO),
    fanale_dentro=dict(col=(58, 8, 13)), fanali=[{**TRATTI['moderna']['fanali'][0], 'col': (58, 8, 13)}],
    fianco_ap=[*TRATTI['moderna']['fianco_ap'][:1], dict(q=[('f', .78, .250, .004), ('f', -.94, .262, .004), ('f', -.94, .246, .004), ('f', .78, .234, .004)], col=AZZURRO, giu=-.002, vicina=1)],
    scarico=(), sportellino=(-1.50, .925, .078), ruota='pale5', ala=dict(col=LUCIDO, lungo=.20))
# il Refolo: più squadrato, tetto lungo, coda ritta, montante dietro largo in tinta; davanti una fessura sola da un faro all'altro, coi tre trattini della casa in fila dentro, e il faro a trapezio, diviso in due stanze da un montantino in tinta: una lente e una riga di luce per stanza, un filo teso lungo tutta la fiancata
TRATTI['refolo'] = variante(TRATTI['moderna'], base=dict(y0=.165, hr=1.475),
    cintura=[(-1.95, 1.052), (-1.3, 1.026), (-.7, .999), (0, .972), (.5, .952), (1.0, .928), (2.0, .86)],
    fianco=[(.13, .885), (.17, .928), (.215, .962), (.26, .978), (.31, .982), (.37, .981), (.46, .985), (.58, .995), (.70, 1.0), (.80, .998), (.87, .989), (.93, .970), (1.0, .938), (1.06, .908), (1.2, .845), (1.35, .775), (1.46, .715), (1.65, .61)],
    pianta=[(-2.025, .94), (-1.7, .985), (-1.35, 1.0), (-.7, .996), (0, .994), (.6, .994), (1.15, .990), (1.5, .972), (1.8, .935), (2.025, .89)],
    pianta_alta=[(-2.0, .83), (-1.6, .905), (-1.2, .955), (-.6, .988), (0, 1.0), (.5, .985), (1.0, .95), (1.5, .90)],
    guidata=dict(muso=(.225, .31, .46, .60, .66, .74, .80)),
    # largo e squadrato: fronte piatta fin quasi all'angolo, che gira corto; tutto a righe orizzontali: l'orlo del cofano sopra griglia e fari, la mensola del paraurti dritta, la faccia in piedi, la lama in basso più fuori di tutto
    muso=[(.11, .09), (.15, .035), (.19, .002), (.225, -.01), (.255, .002), (.29, .010), (.4, .006), (.52, 0), (.57, .002), (.6, .012), (.64, .031), (.69, .042), (.73, .05), (.77, .062), (.8, .09), (.85, .17), (.93, .34)],
    muso_curva=(.04, 2.4), muso_angolo=[(.2, .1), (.5, .11), (.8, .12)],
    muso_pianta=[(.24, [(0, 0, .12), (.61, .026, .04), (.87, .155)]), (.52, [(0, 0, .12), (.63, .03, .04), (.87, .145)]), (.76, [(0, 0, .12), (.6, .038, .04), (.87, .205)])],
    muso_spigoli=[
        dict(p=[(0, .776), (.42, .78), (.66, .8), (.86, .822)], forte=.024, su=.07, giu=.012),
        dict(p=[(0, .228), (.46, .232), (.7, .262), (.86, .32)], forte=.014, su=.06, giu=.05)],
    cofano=[(0, .735), (.04, .77), (.08, .797), (.14, .822), (.24, .848), (.4, .883), (.6, .921), (.85, .945), (1.1, .967), (1.35, .99)], nervatura=dict(davanti=.5, dietro=.634, alta=.014, alta_vetro=.014),
    tetto=[(.90, .845), (1.10, .967), (1.32, 1.103), (1.54, 1.239), (1.70, 1.334), (1.84, 1.399), (2.0, 1.440), (2.3, 1.468), (2.6, 1.475), (2.95, 1.471), (3.25, 1.456), (3.5, 1.435), (3.7, 1.410), (4.05, 1.35)],
    tetto_bombe=.045, vetro_curva=.16,
    coda=[(.12, .16), (.17, .085), (.22, .040), (.30, .014), (.42, .002), (.52, 0), (.60, .004), (.66, .010), (.74, .014), (.84, .020), (.92, .028), (.98, .040), (1.04, .070), (1.2, .172), (1.40, .302), (1.5, .37)],
    coda_piega=dict(y=.600, alto=.020, fondo=.014), coda_curva=.13,
    archi=(.012, .024, .030), piega=dict(z=[(-1.95, .925), (-1.2, .906), (-.4, .882), (.4, .857), (1.3, .822)], forte=.013, da=-2.0, a=1.62), solchi=(),
    cofano_filo=dict(d=[(.86, .072), (1.05, .080), (1.56, .086)], punti=[('t', .735, 1.645, .04), ('t', .660, 1.756, .05), ('t', .555, 1.823, .05), ('t', .42, 1.866, .1), ('t', .22, 1.890, .2), ('t', 0, 1.902)], punta=1.56, angolo=('t', .555, 1.823)),
    # il faro è un trapezio chiuso sotto l'orlo, con la punta in basso verso la griglia: due stanze divise da un montantino in tinta, una lente e una riga di luce per stanza; sotto la grande corre la freccia
    fari=[dict(q=[('d', .43, .760, .01), ('d', .66, .782, .04), ('f', 1.665, .797, .025), ('f', 1.715, .675, .04), ('d', .72, .634, .05), ('d', .47, .630, .015)], giu=.036, fondo='antracite', pezzi=[
        dict(t='lente', p=(.512, .708), r=.034, lati=12, lontana=1), dict(t='lente', p=(.672, .724), r=.048, lati=12, lontana=1),
        dict(t='divisorio', linea=[('d', .592, .60), ('d', .575, .82)], lato='fuori', largo=.022),
        dict(t='zona', linea=[('d', .60, .652), ('f', 1.68, .690)], lato='giu', fondo='ambra', giu=.006),
        dict(t='guida', linea=[('d', .464, .662), ('d', .572, .664)], largo=.012), dict(t='guida', linea=[('d', .606, .668), ('f', 1.70, .700)], largo=.012)])],
    muso_ap=[
        dict(q=[('d', 0, .222), ('d', .5, .222), ('f', 1.46, .232), ('f', 1.46, .155), ('d', 0, .155)], col=PLAST, tutto=1),
        # la griglia è una fessura sola che tocca i due fari; in basso tre trattini chiari in fila, un listello che continua la riga di luce dei fari
        dict(q=[('d', 0, .750), ('d', .427, .752, .003), ('d', .458, .650, .003), ('d', 0, .648)], col=BOCCA, giu=.028, ombra=.75, lontana=1, stecche=[(.712, .010)], scol=GRIGLIA),
        dict(q=[('d', 0, .677), ('d', .128, .677, .003), ('d', .128, .664, .003), ('d', 0, .664)], col=METALLO, giu=.004, solo='fuga'), dict(q=[('d', .152, .677, .003), ('d', .438, .678, .003), ('d', .442, .665, .003), ('d', .152, .664, .003)], col=METALLO, giu=.004, solo='fuga'),
        # la fascia scura da parte a parte, con le punte ad ala e i fendinebbia dentro
        dict(q=[('d', 0, .430), ('d', .58, .430, .05), ('d', .792, .460, .012), ('d', .772, .352, .04), ('d', .60, .290, .06), ('d', 0, .284)], col=BOCCA, giu=.028, ombra=.8, lontana=1, stecche=[(.352, .016)], scol=GRIGLIA, fendi=(.700, .372, .034), fino=.63),
    ], targa_ant=(.510, .055),
    fanale=[('r', .650, .985, .03), ('r', .465, .965, .03), ('r', .452, .815, .035), ('r', .62, .790, .06), ('f', -1.88, .796, .05), ('f', -1.748, .826, .05), ('f', -1.742, .965, .05), ('f', -1.81, .995, .03)],
    portellone=[('r', .610, 1.392), ('r', .656, 1.22, .1), ('r', .680, 1.06, .04), ('r', .665, .990)], portellone_giu=[('r', .645, .90, .05), ('r', .635, .76, .05), ('r', .605, .650, .05), ('r', .42, .628, .08), ('r', 0, .624)],
    fanale_giunto=4, coda_giunto=126, coda_fuga=(.10, -.10),
    lunotto=[('r', 0, 1.378), ('r', .48, 1.373, .1), ('r', .566, 1.355, .03), ('r', .632, 1.090, .05), ('r', .47, 1.052, .15), ('r', 0, 1.050)], tetto_fine=-1.655,
    fanale_dentro=dict(anelli=(), strisce=[
        dict(lungo=(('r', .466, .940), ('f', -1.746, .945)), da=.014, a=.036, col=(214, 24, 30)),
        dict(q=[('r', .505, .925, .01), ('f', -1.83, .938, .01), ('f', -1.83, .912, .01), ('r', .505, .899, .01)], col=(204, 88, 18), pm=20),
        dict(q=[('r', .505, .883, .01), ('r', .63, .884, .01), ('r', .63, .858, .01), ('r', .505, .857, .01)], col=(224, 220, 216), pm=0)]), fanali=(),
    coda_ap=[
        dict(q=[('r', 0, .275), ('r', .58, .272, .05), ('r', .73, .240, .03), ('r', .74, .155), ('r', 0, .155)], col=PLAST, giu=.010, lontana=1),
        dict(q=[('r', .56, .372, .01), ('r', .735, .378, .01), ('r', .74, .345, .01), ('r', .57, .338, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], targa_post=dict(y=.480, tasca=[('r', 0, .555), ('r', .31, .552, .03), ('r', .33, .402, .03), ('r', 0, .400)], pm=1, col=BIANCO),
    vetri=dict(sopra=[(-1.6, .052), (-.3, .046), (.2, .046), (.6, .048), (1.0, .050)], coda=[(-1.60, .10), (-1.45, 0)], fine=(-1.285, -.17), specchio=.665, divisori=()),
    porta=dict(y=.275, raggio=.05, arco=.05, cima=.115), maniglie=[(.165, .815), (.165, .835)], fianco_ap=(),
    specchio=dict(p=(.940, 1.000, .70), col=None),
    tergilunotto=dict(y=1.070, su=.02, l=.36), antenna=-1.52, sportellino=(-1.52, .800, .062), scarico=[dict(x=-.46, y=.235, z=.060, r=.025, giu=.25)],
    ruota='ventaglio8', ala=dict(x=.585, davanti=.09, lungo=.125, scende=.014, h=.024, sotto=1.37, stop=.16))
for k in ('stacco',): TRATTI['refolo']['porta'].pop(k, None)
del TRATTI['refolo']['specchio']['col']
