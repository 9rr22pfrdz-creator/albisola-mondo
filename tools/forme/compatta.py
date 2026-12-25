# Scocca `compatta`: due volumi seria, cinque porte: tetto piatto, cintura quasi dritta, montante dietro largo e piegato in avanti. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
# Le creste del muso (muso_spigoli). Dove una cresta attraversa uno spigolo in piedi di muso_pianta il punto dell'incrocio non è sul suo filo, e il riflesso ci fa un dente: allora la si taglia lì in due pezzi della stessa curva, che
# finiscono tutt'e due in quel punto. Ogni voce è (cresta, x degli incroci, file): gli x stanno fra i punti della cresta, a una quota dove lo spigolo in piedi ha già un punto (fondo - .02, poi uno ogni 8 mm). Le file sono righe di punti
# parallele alla cresta, tanto più su o più giù: non spostano la lamiera, ma nel modello vicino tengono l'ombra del gradino attaccata al filo invece di spargerla in triangoli lunghi
def creste(*voci):
    pezzi, file = [], []
    for k, tagli, righe in voci:
        s = k.get('sfuma', .12); a, b = s if isinstance(s, tuple) else (s, s); n = len(tagli); T = [-9, *tagli, 9]
        pezzi += [{**k, 'p': [q for q in k['p'] if T[i] <= q[0] <= T[i + 1]], 'sfuma': (1e-9 if i else a, 0 if i < n else b)} for i in range(n + 1)]
        file += [dict(p=[(x, round(y + d, 4)) for x, y in k['p']], forte=1e-6, su=9, giu=9, sfuma=s, curva=k.get('curva', .02), vicina=1) for d in righe]
    return pezzi + file
SHAPES = {
    'compatta': dict(L=4.28, W=.9, hh=.83, hb=.97, hr=1.46, dA=1.13, dB=2.08, eC=.55, eD=.17, yD=1.0, fa=.86, ra=.79, wr=.318, y0=.16, tw=.72, nose=.2, tail=.16, bz=-.15, zf=.88, zd=-1.33),
}

# disegni di ruota: cinque coppie di razze d'argento
CERCHI = {
    'coppie5': dict(lati=16, n=5, coppia=.40, mozzo=.28, dentro=.125, fuori=.175, col=(190, 193, 197), lato=(84, 86, 90), bordo=(196, 199, 203), misure=dict(r=.318, larg=.22, quota=.70)),
}
TRATTI = {
    'compatta': dict(
        base=dict(y0=.16, hr=1.46), vetro_lontano=0,
        cintura=[(-2.1, 1.040), (-1.3, 1.006), (-.7, .980), (0, .956), (.5, .940), (1.0, .922), (2.1, .82)],
        fianco=[(.13, .885), (.17, .926), (.215, .960), (.26, .976), (.31, .980), (.37, .979), (.46, .984), (.58, .995), (.70, 1.0), (.80, .998), (.87, .988), (.93, .969), (1.0, .938), (1.06, .908), (1.2, .846), (1.35, .775), (1.46, .722), (1.65, .62)],
        pianta=[(-2.14, .925), (-1.8, .985), (-1.45, 1.0), (-.7, .994), (0, .992), (.7, .993), (1.25, .992), (1.6, .975), (1.9, .938), (2.14, .89)],
        pianta_alta=[(-2.1, .855), (-1.7, .925), (-1.3, .962), (-.6, .990), (0, 1.0), (.6, .985), (1.1, .957), (1.6, .925)],
        # il muso: un arco teso che si piega due volte (a mezzo faro e all'angolo), la punta nel paraurti; sopra il suo spigolo la fascia di mascherina e fari si sdraia all'indietro, sotto l'orlo del cofano
        muso=[(.12, .14), (.16, .07), (.20, .03), (.25, .024), (.34, .024), (.44, .017), (.52, .010), (.60, .006), (.66, .028), (.72, .048), (.76, .062), (.80, .090), (.85, .17), (.92, .34)],
        muso_curva=(.03, 2), muso_angolo=[(.2, .10), (.5, .11), (.8, .13)],
        muso_pianta=[(.24, [(0, 0, .20), (.45, .030, .10), (.70, .100, .05), (.90, .26)]), (.60, [(0, 0, .20), (.45, .032, .10), (.72, .100, .05), (.90, .25)]), (.76, [(0, 0, .20), (.45, .050, .10), (.70, .150, .05), (.88, .33)])],
        muso_spigoli=[dict(p=[(0, .768), (.40, .770), (.68, .795), (.88, .836)], forte=.022, su=.09, giu=.012), dict(p=[(0, .602), (.45, .602), (.70, .607), (.88, .630)], forte=.020, su=.014, giu=.16), dict(p=[(0, .246), (.55, .250), (.86, .300)], forte=.014, su=.06, giu=.03)],
        cofano=[(0, .700), (.04, .752), (.09, .790), (.18, .826), (.36, .868), (.65, .906), (.95, .932), (1.15, .948), (1.4, .97)],
        cofano_bombe=.078, nervatura=dict(davanti=.50, dietro=.66, alta=.018, alta_vetro=.014),
        tetto=[(.95, .840), (1.13, .948), (1.36, 1.092), (1.60, 1.236), (1.82, 1.360), (2.00, 1.425), (2.20, 1.450), (2.5, 1.460), (2.8, 1.459), (3.15, 1.449), (3.45, 1.436), (3.73, 1.418), (4.0, 1.394), (4.3, 1.34)],
        tetto_bombe=.046, vetro_curva=.17,
        coda=[(.12, .19), (.17, .11), (.22, .055), (.30, .018), (.42, .002), (.52, 0), (.60, .006), (.66, .018), (.71, .032), (.76, .050), (.79, .055), (.83, .051), (.88, .056), (.93, .072), (.985, .106), (1.04, .155), (1.2, .312), (1.36, .468), (1.5, .605)],
        coda_piega=dict(y=.618, alto=.020, fondo=.014), coda_curva=.13, coda_angolo=[(.2, .22), (.6, .23), (.95, .18), (1.1, .12), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .052), (1.0, .066), (1.4, .085), (2, .095)],
        archi=(.012, .022, .030), labbro=(.016, .007),
        # la nervatura sotto le maniglie, spezzata in due sulla porta dietro: lì sale di quattro dita e da spalla corre fino al fanale
        piega=dict(z=[(-1.95, .890), (-1.3, .876), (-.95, .868), (-.52, .818), (.4, .794), (1.3, .764)], forte=.016, da=-2.22, a=1.62), solchi=(),
        fondo=.178,
        cofano_filo=dict(d=[(1.0, .072), (1.2, .082), (1.55, .096)], punti=[('t', .752, 1.700, .05), ('t', .690, 1.822, .06), ('t', .56, 1.925, .10), ('t', .42, 1.985, .10), ('t', .22, 2.017, .2), ('t', 0, 2.029)], punta=1.60, angolo=('t', .42, 1.985)),
        montante=[(-2, .080), (0, .078), (.35, .054), (1.0, .054)],
        muso_giunto=50, muso_fuga=(.012, 0, .024), guidata=dict(muso=(.34, .52, .655, .72, .80)), vicina=dict(muso=(.32, .50, .58, .66, .72, .80)),   # una fila di punti sopra e una sotto lo spigolo
        fanale=[('r', .592, .800, .02), ('r', .72, .792, .06), ('f', -1.98, .796, .05), ('f', -1.815, .812, .03), ('f', -1.800, .930, .03), ('f', -1.89, .972, .05)],
        portellone=[('r', .600, 1.335), ('r', .665, 1.16, .1), ('r', .688, 1.05, .05), ('r', .640, .965)], portellone_giu=[('r', .575, .735, .05), ('r', .545, .665, .04), ('r', .38, .648, .08), ('r', 0, .645)],
        fanale_giunto=2, coda_giunto=124,
        lunotto=[('r', 0, 1.338), ('r', .47, 1.333, .1), ('r', .556, 1.314, .03), ('r', .646, 1.082, .05), ('r', .49, 1.044, .2), ('r', 0, 1.030)],
        tetto_fine=-1.59,
        vetri=dict(sopra=[(-1.6, .056), (-.3, .048), (.2, .047), (.7, .050), (1.1, .050)], chiude=(-1.285, -1.125), spigolo=.022, cornice=(.013, .017), montante=.042, telaio=.013, specchio=.765, inclina=.13, barra=.040, divisori=[(-1.030, .030), (.600, .018)]),
        porta=dict(y=.285, raggio=.05, arco=.05, cima=.165, stacco=60), maniglie=[(.165, .868), (.165, .888)],
        sottoporta=(.226, .214),
        specchio=dict(p=(.965, .985, .795), l=(.205, .145, .165)),
        muso_ap=[
            dict(q=[('d', 0, .216), ('d', .5, .216), ('f', 1.58, .226), ('f', 1.58, .155), ('d', 0, .155)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .744), ('d', .112, .744), ('d', .106, .654), ('d', 0, .653)], col=BOCCA, giu=.026, ombra=.7, lontana=1, stecche=[(.700, .011)], scol=GRIGLIA),
            dict(q=[('d', .140, .744), ('d', .392, .744), ('d', .392, .654), ('d', .134, .654)], col=BOCCA, giu=.026, ombra=.7, lontana=1, stecche=[(.700, .011)], scol=GRIGLIA),
            dict(q=[('d', 0, .650), ('d', .402, .650), ('d', .402, .637), ('d', 0, .637)], col=METALLO, giu=-.002, lontana=1),   # la riga chiara che va da faro a faro, in continuazione della loro linea di luce
            dict(q=[('d', 0, .392), ('d', .52, .392, .02), ('d', .49, .288, .03), ('d', 0, .286)], col=BOCCA, giu=.030, ombra=.85, lontana=1, stecche=[(.320, .013), (.357, .013)], scol=GRIGLIA),
            dict(q=[('d', .565, .396, .02), ('d', .780, .432, .02), ('d', .766, .346, .03), ('d', .560, .300, .02)], col=BOCCA, giu=.030, ombra=.85, lontana=1, stecche=[(.345, .012)], scol=GRIGLIA, fino=.65),
            dict(ovale=(.700, .374, .031, .031), col=(150, 153, 157), giu=.004, vicina=1), dict(ovale=(.700, .374, .023, .023), col=(236, 240, 246), pm=2, giu=.008, vicina=1),
            dict(q=[('d', 0, .270), ('d', .545, .275), ('d', .772, .326), ('d', .792, .425), ('d', .805, .425), ('d', .786, .316), ('d', .545, .262), ('d', 0, .257)], col=METALLO, giu=-.003, vicina=1),   # la lama chiara che agli angoli rigira in su attorno alle prese
        ], targa_ant=(.520, .055),
        fari=[dict(q=[('d', .405, .752), ('d', .62, .77, .04), ('f', 1.80, .805, .03), ('f', 1.845, .700, .04), ('d', .66, .638, .06), ('d', .405, .630)], fondo='cromo', giu=.036, pezzi=[
            dict(t='zona', linea=[('d', .555, .60), ('d', .540, .80)], lato='fuori', fondo='antracite', giu=.036),
            dict(t='parabola', p=(.484, .694), r=.040, lati=12),
            dict(t='lente', p=(.634, .708), r=.046, sporge=1.1, lati=14),
            dict(t='zona', linea=[('f', 1.880, .66), ('f', 1.842, .790)], lato='fuori', fondo='chiara', giu=.014),
            dict(t='guida', lungo=(('d', .415, .635), ('f', 1.83, .70), ('d', .56, .635)), dentro=.014, largo=.013, lontana=1)])],
        coda_ap=[
            dict(q=[('r', 0, .270), ('r', .58, .268, .05), ('r', .74, .240, .03), ('r', .76, .155), ('r', 0, .155)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('r', .58, .360, .01), ('r', .765, .368, .01), ('r', .77, .336, .01), ('r', .59, .326, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.480, tasca=[('r', 0, .556), ('r', .30, .553, .03), ('r', .32, .404, .03), ('r', 0, .402)], pm=1, col=BIANCO),
        # la C coricata: chiusa in fuori sul parafango, aperta verso la targa sul portellone
        fanale_dentro=dict(col=(98, 8, 13), strisce=[
            dict(lungo=(('r', .605, .803), ('r', .690, .972)), da=.012, a=.040, col=(232, 28, 34))]),
        fanali=[dict(q=[('r', .628, .962), ('r', .50, .950, .04), ('r', .362, .926, .012), ('r', .384, .806, .012), ('r', .582, .800)], sporge=.010, col=(98, 8, 13), strisce=[
            dict(q=[('r', .618, .950, .004), ('r', .50, .938, .04), ('r', .376, .915, .004), ('r', .383, .879, .004), ('r', .50, .899, .04), ('r', .608, .910, .004)], col=(232, 28, 34)),
            dict(q=[('r', .586, .844, .004), ('r', .580, .812, .004), ('r', .396, .816, .004), ('r', .390, .846, .004)], col=(232, 28, 34)),
            dict(q=[('r', .600, .898, .004), ('r', .592, .858, .004), ('r', .470, .860, .004), ('r', .474, .884, .004)], pm=0, col=(224, 220, 216))])],
        tergilunotto=dict(y=1.062, su=.02, l=.38), antenna=-1.46, scarico=[dict(x=-.50, y=.232, z=.060, r=.026, giu=.25)], sportellino=(-1.62, .850, .066),
        ruota='coppie5', larga_ruota=.22, ruota_dentro=.112, luce=.045,
        ala=dict(x=.575, davanti=.09, lungo=.135, scende=.018, h=.026, sotto=1.33, stop=.17)),
}

# ---- la sportiva della casa: la stessa scocca più bassa e più larga di spalle, con un'altra faccia: una fascia nera lucida da faro a faro, fari a rettangolo
# coricato con due lenti, bocca bassa a rombi, tre lame nere ai lati, un filo rosso sotto la bocca (non nella mascherina)
SHAPES['libeccio_c'] = {**SHAPES['compatta'], 'hr': 1.445, 'y0': .14, 'wr': .32}
CERCHI['girandola7'] = dict(lati=16, n=7, mozzo=.27, dentro=.150, fuori=.215, gira=.20, cava=.016, col=(50, 52, 56), lato=(24, 24, 26), smusso=(182, 185, 190), bordo=(58, 60, 64), misure=dict(r=.32, larg=.235, quota=.77, pinza=(176, 20, 26)))
TRATTI['libeccio_c'] = variante(TRATTI['compatta'],
    luce=.038, archi=(.018, .036, .046), gonna=dict(y=.270, fuori=.036), sottoporta=(.286, .286), porta=dict(y=.318),
    # sopra lo spigolo a mezza faccia è la sorella; sotto è un altro paraurti: la bocca aperta fino al labbro nero, due montanti in piedi, e fuori dai montanti tre tagli che lasciano tre lame in tinta e girano l'angolo
    muso=[(.12, .06), (.16, .024), (.20, -.004), (.232, -.010), (.262, .012), (.31, .020), (.38, .020), (.44, .016), (.52, .010), (.60, .006), (.66, .028), (.72, .048),  (.76, .062), (.80, .090), (.85, .17), (.92, .34)],
    muso_angolo=[(.2, .05), (.5, .07), (.8, .13)],
    muso_pianta=[(.22, [(0, 0, .20), (.50, .026, .03), (.80, .080, .02), (.91, .20)]), (.46, [(0, 0, .20), (.48, .030, .05), (.79, .098, .02), (.91, .215)]), (.60, [(0, 0, .20), (.47, .032, .08), (.78, .102, .025), (.91, .225)]), (.76, [(0, 0, .20), (.45, .050, .10), (.70, .150, .05), (.88, .33)])],
    muso_spigoli=[*TRATTI['compatta']['muso_spigoli'][:2], dict(p=[(0, .226), (.55, .230), (.88, .262)], forte=.022, su=.045, giu=.03), dict(p=[(.535, .265), (.507, .52)], forte=.028, dentro=.055, fuori=.12, sfuma=(.06, .16))],
    muso_fuga=(.012, 0, .024, 1),
    fari=[dict(q=[('d', .398, .738), ('d', .62, .772, .04), ('f', 1.780, .812, .02), ('f', 1.850, .712, .03), ('d', .66, .640, .05), ('d', .398, .664)], fondo='nero', giu=.036, pezzi=[
        dict(t='lente', p=(.520, .706), r=.038, lati=12), dict(t='lente', p=(.665, .716), r=.038, lati=12),
        dict(t='guida', lungo=(('d', .415, .665), ('f', 1.845, .775), ('d', .60, .65)), dentro=.010, largo=.013, lontana=1)])],
    muso_ap=[
        dict(q=[('d', 0, .240), ('d', .56, .244), ('f', 1.58, .262), ('f', 1.58, .135), ('d', 0, .135)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .748), ('d', .392, .748), ('d', .392, .654), ('d', 0, .653)], col=LUCIDO, giu=.004, lontana=1),   # una fascia nera sola da faro a faro, con dentro una rete bassa
        dict(q=[('d', 0, .732), ('d', .372, .732, .012), ('d', .372, .670, .012), ('d', 0, .669)], col=(52, 54, 58), giu=.022, ombra=.5, rombi=(.058, .036, .005)),
        dict(q=[('d', 0, .468), ('d', .455, .466, .02), ('d', .505, .252), ('d', 0, .248)], col=(46, 48, 52), giu=.034, ombra=.5, lontana=1, rombi=(.114, .068, .0065)),
        dict(q=[('d', .562, 0.300), ('d', .775, 0.314), ('f', 1.755, 0.334), ('f', 1.765, 0.364), ('d', .775, 0.347), ('d', .548, 0.334)], col=BOCCA, giu=.030, ombra=.7),
        dict(q=[('d', .562, 0.364), ('d', .775, 0.378), ('f', 1.755, 0.398), ('f', 1.765, 0.428), ('d', .775, 0.411), ('d', .548, 0.398)], col=BOCCA, giu=.030, ombra=.7),
        dict(q=[('d', .562, 0.428), ('d', .775, 0.442), ('f', 1.755, 0.462), ('f', 1.765, 0.492), ('d', .775, 0.475), ('d', .548, 0.462)], col=BOCCA, giu=.030, ombra=.7),
        dict(q=[('d', .556, .310), ('d', .775, .330), ('f', 1.755, .360), ('f', 1.765, .480), ('d', .775, .465), ('d', .548, .452)], col=(44, 45, 50), solo='lontana', lontana=1),   # da lontano i tre tagli sono una macchia sola
        dict(q=[('d', 0, .222), ('d', .56, .226), ('f', 1.70, .250), ('f', 1.70, .238), ('d', .56, .214), ('d', 0, .210)], col=ROSSO, giu=-.002, solo='fuga'),
    ], targa_ant=(.530, .055),
    coda_ap=[
        dict(q=[('r', 0, .352), ('r', .44, .352, .04), ('r', .52, .318, .04), ('r', .74, .330, .03), ('f', -1.80, .30, .03), ('f', -1.80, .135), ('r', 0, .135)], col=LUCIDO, giu=.012, lontana=1),
        dict(q=[('r', .58, .420, .01), ('r', .765, .428, .01), ('r', .77, .398, .01), ('r', .59, .390, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], estrattore=dict(q=[('r', 0, .318), ('r', .36, .318, .03), ('r', .40, .135), ('r', 0, .135)], giu=.10, pinne=(.10, .20, .30)),
    fanale_dentro=dict(col=(38, 6, 9), strisce=[
        dict(lungo=(('r', .605, .803), ('r', .690, .972)), da=.010, a=.029, col=(236, 30, 36), filo=0),
        dict(lungo=(('r', .605, .803), ('r', .690, .972)), da=.044, a=.054, col=(236, 30, 36), filo=0, solo='minuti')]),
    fanali=[dict(q=TRATTI['compatta']['fanali'][0]['q'], sporge=.010, col=(38, 6, 9), strisce=[
        dict(q=[('r', .618, .950, .004), ('r', .50, .938, .04), ('r', .376, .915, .004), ('r', .378, .895, .004), ('r', .50, .918, .04), ('r', .615, .930, .004)], col=(236, 30, 36), filo=0),
        dict(q=[('r', .586, .832, .004), ('r', .581, .812, .004), ('r', .394, .817, .004), ('r', .392, .837, .004)], col=(236, 30, 36), filo=0),
        dict(q=[('r', .597, .892, .004), ('r', .590, .858, .004), ('r', .44, .856, .004), ('r', .442, .876, .004)], pm=0, col=(196, 190, 186))])],
    scarico=[dict(x=.575, y=.246, z=.045, r=.043, doppio=True, vicina=1)], ala=dict(x=.585, lungo=.24, scende=-.002, h=.030, davanti=.12, col=LUCIDO, stop=.17),
    specchio=dict(col=LUCIDO), ruota='girandola7', larga_ruota=.235, ruota_dentro=.094)

# ---- l'altra marca sulla stessa scocca: cofano più basso e affilato, tetto che scende, lunotto più sdraiato sopra un codino di lamiera, terzo vetro a punta,
# una nervatura sola tirata col righello dal faro al fanale. Due piani davanti: una fessura sottile, la traversa in tinta con la targa, la bocca larga sotto
SHAPES['ascolta'] = dict(SHAPES['compatta'])
PETTINE = [('d', .650, .694), ('d', .74, .708), ('f', 1.818, .735)]   # il pettine di luce: dalla lente alla punta che gira sul fianco
# i denti del fanale, a passo uguale lungo la lamiera che gira: sullo spigolo si danno prima da dietro, poi di fianco
DENTI = [*[('r', x, .013, .830, .902) for x in (.651, .676, .701, .725, .749)], *[('f', z, l, .836, .900) for z, l in ((-1.985, .008), (-1.969, .009), (-1.951, .010), (-1.931, .011), (-1.909, .012), (-1.886, .012), (-1.861, .013), (-1.836, .013), (-1.810, .013))]]
CERCHI['diritte10'] = dict(lati=16, n=10, mozzo=.24, dentro=.085, fuori=.135, col=(196, 199, 203), lato=(70, 72, 76), bordo=(202, 205, 209), misure=dict(r=.318, larg=.225, quota=.74))
TRATTI['ascolta'] = variante(TRATTI['compatta'],
    cintura=[(-2.1, 1.030), (-1.3, 1.000), (-.7, .976), (0, .952), (.5, .934), (1.0, .914), (2.1, .80)],
    # il muso: una lastra ritta che si stringe in basso, due spigoli in piedi dove finiscono le pieghe del cofano, poi le guance dritte che scappano
    muso=[(.12, .15), (.16, .088), (.20, .056), (.26, .038), (.34, .027), (.46, .012), (.53, .003), (.585, 0), (.64, .008), (.70, .022), (.74, .036), (.78, .061), (.82, .11), (.88, .23), (.94, .38)],
    muso_angolo=[(.2, .09), (.5, .10), (.8, .11)],
    muso_pianta=[(.24, [(0, 0, .12), (.319, .012, .012), (.658, .117, .03), (.90, .27)]), (.46, [(0, -.014, .12), (.40, .004, .012), (.658, .125, .03), (.90, .28)]), (.70, [(0, -.018, .12), (.40, .004, .012), (.62, .128, .03), (.88, .34)])],
    muso_spigoli=[*creste((dict(p=[(.42, .588), (.63362, .614), (.88, .670)], forte=.018, su=.025, giu=.14, sfuma=(.1, .08)), (.63362,), ()), (dict(p=[(0, .238), (.32301, .238), (.658, .254), (.88, .2762)], forte=.020, su=.05, giu=.03, curva=.03), (.32301, .658), ())),
        dict(p=[(.337, .262), (.41, .46), (.418, .715)], forte=.0118, dentro=.055, fuori=.075, sfuma=(.05, .05))],   # l'ultimo è il bordo in piedi della lastra: la guancia gli sale incontro, un dito fuori dallo spigolo
    cofano=[(0, .665), (.05, .735), (.11, .782), (.20, .822), (.38, .864), (.65, .900), (.95, .930), (1.15, .947), (1.4, .97)], nervatura=dict(davanti=.40, dietro=.613, alta=.022, alta_vetro=.018),
    pianta=[(-2.14, .93), (-1.8, .985), (-1.45, 1.0), (-.7, .994), (0, .992), (.7, .994), (1.25, .994), (1.6, .972), (1.9, .925), (2.14, .87)],
    tetto=[(.95, .840), (1.13, .947), (1.36, 1.088), (1.60, 1.230), (1.82, 1.352), (2.00, 1.420), (2.20, 1.449), (2.45, 1.460), (2.75, 1.456), (3.10, 1.434), (3.40, 1.405), (3.70, 1.366), (4.0, 1.318)],
    coda=[(.12, .15), (.17, .085), (.22, .040), (.30, .012), (.42, 0), (.52, .003), (.60, .010), (.70, .016), (.80, .020), (.875, .022), (.915, .032), (.96, .072), (1.01, .138), (1.2, .400), (1.34, .595), (1.5, .82)],
    coda_piega=dict(y=.560, alto=.018, fondo=.012), coda_curva=.15, coda_angolo=[(.2, .20), (.6, .20), (.95, .14), (1.1, .12), (1.4, .10)],
    archi=(.012, .026, .036), piega=dict(z=[(-2.1, .905), (1.9, .787)], forte=.021, da=-2.32, a=2.00), solchi=[dict(z=[(-1.0, .372), (1.0, .345)], forte=-.010, alto=.045, da=-1.05, a=.95)],
    cofano_filo=dict(d=[(1.0, .072), (1.2, .080), (1.42, .090)], punti=[('t', .752, 1.735, .05), ('t', .690, 1.858, .05), ('t', .56, 1.953, .08), ('t', .41, 2.010, .04), ('t', .22, 2.014, .2), ('t', 0, 2.018)], punta=1.63, angolo=('t', .41, 2.010)),
    fari=[dict(q=[('d', .465, .705, .010), ('d', .64, .742, .05), ('f', 1.78, .790, .03), ('f', 1.835, .690, .03), ('d', .77, .650, .015), ('d', .615, .642, .012), ('d', .585, .662, .012), ('d', .47, .668, .010)], fondo='antracite', giu=.036, pezzi=[
        dict(t='lente', p=(.590, .698), r=.030),
        dict(t='cubi', linea=PETTINE, barre=[(.012 + .028 * i, .010, h) for i, h in enumerate((.056, .062, .066, .068, .066, .060, .050))], lato=(.010, .060), giu=.010, lontana=1)])],
    muso_ap=[
        dict(q=[('d', 0, .216), ('d', .5, .216), ('f', 1.58, .226), ('f', 1.58, .155), ('d', 0, .155)], col=PLAST, tutto=1),
        dict(q=[('d', 0, .738), ('d', .378, .730, .006), ('d', .374, .690, .006), ('d', 0, .696)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.714, .009)], scol=METALLO, sgiu=.2),
        dict(q=[('d', 0, .470), ('d', .372, .470, .012), ('d', .372, .440, .012), ('d', .312, .268, .02), ('d', 0, .264)], col=BOCCA, giu=.034, ombra=.8, lontana=1, pali=[(k * .055 + .0275, .010) for k in (1, 0, 2, 4, 3, 5)], scol=GRIGLIA, sgiu=.35),   # sta dentro la lastra e si stringe con lei
        dict(q=[('d', .440, .300, .015), ('d', .745, .398, .025), ('d', .755, .300, .03), ('d', .70, .268, .02), ('d', .450, .268, .015)], col=BOCCA, giu=.028, ombra=.8, lontana=1, stecche=[(.300, .011), (.335, .011)], scol=GRIGLIA),
    ], targa_ant=(.555, .055),
    fanale=[('r', .60, .815, .02), ('r', .73, .812, .05), ('f', -1.97, .815, .03), ('f', -1.74, .838, .02), ('f', -1.73, .895, .02), ('f', -1.95, .915, .04)],
    portellone=[('r', .600, 1.312), ('r', .665, 1.14, .1), ('r', .690, 1.01, .05), ('r', .655, .915)], portellone_giu=[('r', .60, .74, .05), ('r', .575, .640, .04), ('r', .40, .600, .08), ('r', 0, .596)],
    lunotto=[('r', 0, 1.318), ('r', .47, 1.312, .1), ('r', .560, 1.292, .03), ('r', .655, 1.055, .05), ('r', .49, 1.015, .2), ('r', 0, 1.002)], tetto_fine=-1.525,
    vetri=dict(filo=(.009, METALLO), divisori=()), porta=dict(y=.285),
    fanale_dentro=dict(col=(98, 8, 13), strisce=[
        dict(aste=DENTI, col=(236, 30, 36), filo=0)]),
    fanali=[dict(q=[('r', .643, .911), ('r', .40, .900, .05), ('r', .200, .862, .02), ('r', .215, .838, .02), ('r', .42, .820, .05), ('r', .590, .816)], sporge=.008, col=(98, 8, 13), strisce=[
        dict(aste=[(.596 - .026 * k, .013, .832 + .0015 * k, .898 - .0022 * k) for k in range(8)], col=(236, 30, 36), filo=0),
        dict(q=[('r', .372, .884, .004), ('r', .235, .858, .004), ('r', .235, .845, .004), ('r', .372, .838, .004)], pm=0, col=(224, 220, 216))])],
    coda_ap=[
        dict(q=[('r', 0, .318), ('r', .50, .316, .05), ('r', .66, .272, .04), ('r', .76, .262, .02), ('r', .76, .155), ('r', 0, .155)], col=PLAST, giu=.010, lontana=1),
        dict(q=[('r', .52, .418, .008), ('r', .775, .430, .008), ('r', .778, .410, .008), ('r', .525, .396, .008)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], targa_post=dict(y=.722, tasca=[('r', 0, .796), ('r', .29, .793, .03), ('r', .315, .652, .03), ('r', 0, .650)], pm=1, col=BIANCO),
    tergilunotto=dict(y=1.040), scarico=[dict(x=-.50, y=.236, z=.050, r=.027, giu=.2), dict(x=-.425, y=.236, z=.050, r=.027, giu=.2)], sportellino=(-1.60, .800, .062),
    guidata=dict(coda=(.215, .26, .32, .38, .50, .55, .60, .67, .74, .81, .868, .893, .915, .94, .975, 1.02, 1.14), muso=(.215, .25, .31, .38, .46, .53, .72, .76, .80, .84)), vicina=dict(muso=(.287, .50, .54, .72, .80)),   # il codino vuole più file; davanti lo spigolo sotto il faro sale di sbieco, e nessuna fila lo taglia
    ruota='diritte10', larga_ruota=.225, ruota_dentro=.120, ala=dict(x=.565, lungo=.105, scende=.020, h=.024))
TRATTI['ascolta']['porta'] = dict(y=.285, raggio=.05, arco=.05)
TRATTI['ascolta']['vetri'] = {**{k: v for k, v in TRATTI['ascolta']['vetri'].items() if k not in ('chiude', 'spigolo')}, 'coda': [(-1.500, .012), (-1.200, 0)]}

# ---- la cattiva: parafanghi davanti larghi, due piani tutti neri a rombi, fari con due moduli quadri, un ovale grande per lato, cerchi chiari a cinque razze larghe
SHAPES['ascolta_s'] = {**SHAPES['ascolta'], 'W': .91, 'hr': 1.43, 'y0': .125, 'wr': .324}
CERCHI['vanghe5'] = dict(lati=16, n=5, mozzo=.30, dentro=.23, fuori=.42, cava=.020, col=(204, 206, 209), lato=(96, 98, 102), bordo=(208, 211, 214), misure=dict(r=.324, larg=.245, quota=.79, pinza=(30, 31, 34)))
TRATTI['ascolta_s'] = variante(TRATTI['ascolta'],
    luce=.036, archi=(.022, .056, .048), gonna=dict(y=.255, fuori=.040), sottoporta=(.262, .262),
    # la stessa lastra, con due valli in piedi ai lati dove stanno le prese, e fuori una lama per angolo che torna a filo della faccia; sotto, lo spoiler piatto
    muso=[(.12, .05), (.16, .012), (.20, -.016), (.232, -.022), (.262, .002), (.31, .015), (.38, .016), (.46, .012), (.53, .003), (.585, 0), (.64, .008), (.70, .022), (.74, .036), (.78, .061), (.82, .11), (.88, .23), (.94, .38)],
    muso_angolo=[(.2, .04), (.5, .05), (.8, .11)],
    muso_pianta=[(.22, [(0, 0, .12), (.36, .010, .015), (.58, .045, .03), (.81, .095, .02), (.92, .20)]), (.40, [(0, -.012, .12), (.40, .008, .015), (.56, .095, .03), (.81, .110, .02), (.92, .23)]), (.655, [(0, -.014, .12), (.41, .008, .015), (.60, .092, .03), (.80, .128, .03), (.92, .25)]), (.74, [(0, -.014, .12), (.40, .010, .015), (.62, .118, .03), (.80, .24, .05), (.92, .40)])],
    muso_spigoli=[dict(p=[(0, .214), (.60, .216), (.92, .236)], forte=.026, su=.03, giu=.025), dict(p=[(.42, .588), (.62, .614), (.88, .670)], forte=.018, su=.025, giu=.14, sfuma=(.1, .08)), dict(p=[(.325, .262), (.402, .46), (.410, .715)], forte=.0118, dentro=.055, fuori=.075, sfuma=(.05, .05))], muso_fuga=(.012, 0, .024, 1),
    nervatura=dict(davanti=.40, dietro=.613, alta=.026, alta_vetro=.018),
    fari=[dict(q=[('d', .465, .700, .010), ('d', .64, .735, .05), ('f', 1.76, .784, .02), ('f', 1.80, .712, .02), ('d', .77, .664, .015), ('d', .640, .652, .012), ('d', .610, .666, .012), ('d', .47, .668, .010)], fondo='nero', giu=.036, pezzi=[
        dict(t='cubi', linea=[('d', .530, .686), ('d', .561, .690)], n=1, lato=(.032, .032), giu=.012), dict(t='lente', p=(.612, .696), r=.022, quadro=5, ghiera=(84, 87, 92)),
        dict(t='cubi', linea=PETTINE, barre=[(.020 + .046 * i, .018, h) for i, h in enumerate((.052, .058, .060, .056, .046))], lato=(.018, .060), giu=.010, lontana=1)])],
    muso_ap=[
        dict(q=[('d', 0, .204), ('d', .56, .204), ('f', 1.58, .222), ('f', 1.58, .120), ('d', 0, .120)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .738), ('d', .378, .730, .006), ('d', .374, .690, .006), ('d', 0, .696)], col=BOCCA, giu=.030, ombra=.8, lontana=1),
        dict(q=[('d', 0, .490), ('d', .388, .490, .012), ('d', .385, .420, .02), ('d', .345, .262, .02), ('d', 0, .258)], col=(46, 48, 52), giu=.034, ombra=.5, lontana=1, rombi=(.070, .080, .0065)),
        dict(q=[('d', .438, .470, .015), ('d', .770, .560, .03), ('d', .780, .300, .03), ('d', .74, .264, .02), ('d', .400, .262, .02)], col=(46, 48, 52), giu=.034, ombra=.5, lontana=1, rombi=(.070, .080, .0065)),
    ], targa_ant=(.560, .055),
    coda_ap=[
        dict(q=[('r', 0, .372), ('r', .60, .372, .05), ('r', .74, .345, .03), ('f', -1.80, .30, .03), ('f', -1.80, .120), ('r', 0, .120)], col=LUCIDO, giu=.012, lontana=1),
        dict(q=[('r', .52, .452, .008), ('r', .775, .464, .008), ('r', .778, .444, .008), ('r', .525, .430, .008)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], estrattore=dict(q=[('r', 0, .330), ('r', .30, .330, .03), ('r', .34, .120), ('r', 0, .120)], giu=.10, pinne=(0, .12, .24)),
    fanale_dentro=dict(col=(40, 6, 10), strisce=[dict(aste=[('r', .651, .022, .830, .902), ('r', .692, .022, .830, .902), ('r', .731, .021, .830, .902), *[('f', z, l, .836, .900) for z, l in ((-1.992, .013), (-1.966, .015), (-1.936, .017), (-1.901, .020), (-1.863, .021), (-1.822, .022))]], col=(236, 30, 36), filo=0, giu=0)]),
    fanali=[{**TRATTI['ascolta']['fanali'][0], 'col': (40, 6, 10), 'strisce': [
        dict(aste=[(.583 - .042 * k, .022, .832 + .002 * k, .898 - .0034 * k) for k in range(5)], col=(236, 30, 36), filo=0), TRATTI['ascolta']['fanali'][0]['strisce'][1]]}],
    scarico=[dict(x=.530, y=.258, z=.016, r=.050, ovale=1.55, doppio=True, vicina=1)], ala=dict(x=.575, lungo=.23, scende=-.004, h=.034, davanti=.12, col=LUCIDO, stop=.17),
    specchio=dict(p=(.975, .985, .795), col=(172, 175, 179)), guidata=dict(corda=.0155, muso=(.185, .27, .36, .46, .53, .73, .79, .84)), vicina=dict(muso=(.185, .27, .52, .72, .80)), ruota='vanghe5', larga_ruota=.245, ruota_dentro=.090)
