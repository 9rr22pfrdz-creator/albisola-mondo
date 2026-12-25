# Scocca `crossq`: crossover squadrato con le ruote alte, cinque porte. Due auto di due case, due caratteri: la Brigante, furba e squadrata (una mascherina nera da faro a faro che gira sui parafanghi,
# ogni segno a due tacche orizzontali), e la Strofinaccio, onesta e robusta (parafanghi gonfi, tre vetri separati dalla lamiera, barre massicce, fori tondi). Le misure sono gli stessi numeri di js/vehicles.js
# (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, PIASTRA, MASCHERA, NIDO = (42, 44, 48), (158, 161, 165), (24, 25, 28), (52, 54, 58)   # plastica non verniciata; piastre basse e pedane; la mascherina e le celle chiuse del nido
SHAPES = {
    'crossq': dict(L=4.24, W=.9, hh=1.03, hb=1.12, hr=1.685, dA=1.17, dB=1.76, eC=.27, eD=.1, yD=1.14, fa=.82, ra=.83, wr=.345, y0=.22, tw=.82, nose=.12, tail=.1, bz=-.1, zf=.83, zd=-1.14, clad=True),
}
SHAPES['strofinaccio'] = {**SHAPES['crossq'], 'L': 4.3, 'ra': .89, 'hh': 1.0, 'dA': 1.16, 'dB': 1.84, 'eC': .42, 'eD': .14, 'y0': .23, 'rails': True}
def nido(r, passo, righe):   # celle chiuse di un nido, a file sfalsate, solo la metà sinistra (quella sulla mezzeria è mezza). r: raggio; righe: [(y, sfalsata, quante)]
    c = [(0, 1), (.866, .5), (.866, -.5), (0, -1), (-.866, -.5), (-.866, .5)]
    return [dict(q=[('d', x + r * a, y + r * b) for a, b in (c if x else c[:4])], col=NIDO, solo='minuti') for y, s, n in righe for x in [(i + .5 * s) * passo for i in range(n)]]
TRATTI = {
    'crossq': dict(
        base=dict(y0=.22, hr=1.685), vetro_lontano=0,
        cintura=[(-2.1, 1.180), (-1.3, 1.166), (-.1, 1.150), (.5, 1.138), (1.0, 1.118), (2.1, 1.03)],
        fianco=[(.17, .925), (.21, .952), (.26, .970), (.31, .979), (.37, .983), (.46, .987), (.58, .993), (.70, .998), (.82, 1.0), (.90, .995), (.96, .984), (1.0, .972), (1.06, .950), (1.2, .902), (1.35, .850), (1.47, .808), (1.65, .74)],
        pianta=[(-2.12, .955), (-1.8, .985), (-1.4, 1.0), (0, 1.0), (1.0, 1.0), (1.5, .988), (1.8, .968), (2.12, .935)],
        pianta_alta=[(-2.1, .90), (-1.7, .945), (-1.2, .985), (-.6, 1.0), (.4, .998), (.95, .97), (1.5, .93)],
        muso=[(.17, .13), (.21, .075), (.26, .035), (.32, .012), (.40, 0), (.52, 0), (.62, .002), (.72, .005), (.82, .009), (.90, .018), (.955, .042), (1.005, .100), (1.05, .195)],
        muso_curva=.115, muso_angolo=[(.2, .16), (.5, .18), (.9, .20)],
        cofano=[(0, .885), (.035, .945), (.075, .983), (.14, 1.011), (.28, 1.034), (.54, 1.050), (.82, 1.065), (1.17, 1.088), (1.45, 1.10)],
        cofano_bombe=.045, nervatura=dict(davanti=.46, dietro=.60, alta=.022),
        tetto=[(.99, .876), (1.17, 1.088), (1.30, 1.241), (1.44, 1.405), (1.56, 1.543), (1.645, 1.626), (1.74, 1.663), (1.95, 1.679), (2.45, 1.685), (3.0, 1.685), (3.5, 1.681), (3.93, 1.672), (4.3, 1.660)],
        tetto_bombe=.034, vetro_curva=.13,
        coda=[(.17, .15), (.21, .09), (.26, .045), (.34, .012), (.44, 0), (.60, 0), (.68, .012), (.78, .020), (.92, .026), (1.05, .034), (1.14, .050), (1.25, .085), (1.40, .136), (1.55, .190), (1.64, .224), (1.74, .280)],
        coda_curva=.085, coda_angolo=[(.2, .14), (.6, .14), (1.0, .125), (1.15, .115), (1.5, .10)],
        smusso=[(-2.1, .05), (-1.3, .058), (0, .06), (.3, .055), (.8, .055), (1.0, .060), (1.5, .072), (2.1, .085)],
        archi=(.012, .018, .022), labbro=(.016, .007),
        piega=dict(z=[(-1.95, .985), (-1.3, .978), (-.3, .966), (1.2, .950)], forte=.012, da=-1.98, a=1.40),
        solchi=[dict(z=[(-1.0, .625), (.85, .615)], forte=-.013, alto=.115, da=-1.0, a=.88, sfuma=.25)],
        fondo=.235,
        cofano_filo=dict(d=[(.9, .070), (1.3, .072), (1.56, .078)], punti=[('t', .755, 1.70, .1), ('t', .715, 1.84, .1), ('t', .625, 1.955, .08), ('t', .50, 2.005, .05), ('t', .25, 2.040, .2), ('t', 0, 2.048)], punta=1.56, angolo=('t', .50, 2.005)),
        montante=[(-2.2, .072), (0, .072), (.25, .056), (1.02, .054)],
        faro=None, muso_giunto=50,
        fari=[dict(q=[('d', .470, .908, .020), ('d', .742, .942, .020), ('d', .748, .752, .020), ('d', .478, .742, .020)], fondo='antracite', giu=.036, pezzi=[   # due moduli quadri uno sull'altro dentro una cornice di luce quadra, aperta in basso; la freccia è un punto arancio sotto
            dict(t='lente', p=(.606, .868), rx=.072, ry=.026, quadro=5), dict(t='lente', p=(.606, .803), rx=.072, ry=.026, quadro=5),
            dict(t='guida', linea=[('d', .496, .775), ('d', .490, .890, .010), ('d', .724, .919, .010), ('d', .728, .785)], largo=.013, lontana=1),
            dict(t='perla', p=(.694, .766), rx=.020, ry=.007, luce='ambra')])],
        portellone=[('r', .610, 1.585), ('r', .645, 1.38, .08), ('r', .664, 1.105)], portellone_giu=[('r', .660, .87, .04), ('r', .650, .73, .04), ('r', .610, .672, .05), ('r', .45, .660, .06), ('r', 0, .656)],
        fanale=[('r', .560, 1.105, .018), ('r', .565, .875, .018), ('r', .71, .872, .02), ('f', -1.990, .876, .03), ('f', -1.930, 1.110, .03)], fanale_giunto=3, coda_giunto=134,
        coda_fuga=(.050, -.130), coda_paraurti=[('r', .605, .670), ('r', .72, .672)],
        fanale_dentro=dict(col=(40, 7, 10), anelli=(), strisce=[   # due tacche orizzontali che girano lo spigolo
            dict(q=[('r', .580, 1.075, .008), ('r', .72, 1.075, .02), ('f', -1.955, 1.080, .008), ('f', -1.965, 1.018, .008), ('r', .72, 1.015, .02), ('r', .582, 1.015, .008)], col=(222, 26, 32)),
            dict(q=[('r', .646, .965, .008), ('r', .72, .965, .02), ('f', -1.975, .968, .008), ('f', -1.985, .908, .008), ('r', .72, .905, .02), ('r', .648, .905, .008)], col=(222, 26, 32)),
            dict(q=[('r', .583, .965, .008), ('r', .634, .965, .008), ('r', .636, .905, .008), ('r', .585, .905, .008)], col=(214, 104, 22), pm=20)]),
        lunotto=[('r', 0, 1.612), ('r', .48, 1.606, .08), ('r', .572, 1.584, .025), ('r', .612, 1.235, .045), ('r', .50, 1.205, .10), ('r', 0, 1.196)], tetto_fine=-1.850,
        vetri=dict(sopra=[(-1.8, .078), (-.3, .074), (.3, .066), (1.0, .056)], chiude=(-1.690, -1.635), spigolo=.012, cornice=(.013, .017), montante=.044, telaio=.013, specchio=.70, inclina=.10, barra=.040),
        porta=dict(y=.420, raggio=.05, arco=.138), maniglie=[(.165, 1.000), (.165, 1.012)],
        sottoporta=(.400, .400),
        specchio=dict(p=(.965, 1.200, .770), l=(.195, .190, .160)),
        muso_ap=[
            dict(q=[('d', 0, .600), ('d', .56, .600, .05), ('d', .70, .640, .05), ('f', 1.80, .650), ('f', 1.55, .640), ('f', 1.55, .10), ('d', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, .922), ('d', .46, .922, .06), ('d', .74, .956, .02), ('f', 1.760, .960, .02), ('f', 1.590, .940, .014), ('f', 1.590, .892, .014), ('f', 1.760, .800, .06), ('f', 1.880, .735, .04), ('d', .72, .730, .03), ('d', .468, .722, .02), ('d', .438, .782, .02), ('d', 0, .782)], col=MASCHERA, giu=.004, lontana=1),
            *nido(.0315, .0610, [(.880, 0, 8), (.827, 1, 7)]),
            dict(q=[('d', 0, .735), ('d', .395, .735, .012), ('d', .405, .698, .012), ('d', 0, .698)], col=NERO, giu=.028, ombra=.6, lontana=1),
            dict(q=[('d', 0, .668), ('d', .405, .668, .012), ('d', .395, .631, .012), ('d', 0, .631)], col=NERO, giu=.028, ombra=.6, lontana=1),
            dict(q=[('d', 0, .440), ('d', .46, .440, .03), ('d', .50, .335, .03), ('d', 0, .335)], col=NERO, giu=.030, ombra=.8, stecche=[(.370, .012), (.405, .012)], scol=(60, 62, 66)),
            dict(q=[('d', 0, .312), ('d', .36, .312, .02), ('d', .40, .290, .02), ('d', .34, .222, .02), ('d', 0, .220)], col=PIASTRA, giu=-.008, vicina=1),
            dict(q=[('d', .600, .525, .02), ('d', .745, .528, .02), ('d', .745, .430, .02), ('d', .610, .428, .02)], col=NERO, giu=.022, ombra=.5, fendi=(.675, .478, .034)),
        ], targa_ant=(.525, .055),
        coda_ap=[
            dict(q=[('r', 0, .656), ('r', .45, .660, .06), ('r', .605, .670), ('r', .72, .672), ('f', -1.95, .672), ('f', -1.50, .660), ('f', -1.50, .10), ('r', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('r', 0, .330), ('r', .36, .330, .02), ('r', .40, .305, .02), ('r', .34, .232, .02), ('r', 0, .230)], col=PIASTRA, giu=-.008, vicina=1),
            dict(q=[('r', .56, .530, .01), ('r', .70, .532, .01), ('r', .70, .478, .01), ('r', .565, .476, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.810, tasca=[('r', 0, .912), ('r', .285, .910, .015), ('r', .297, .745, .015), ('r', 0, .742)], listello=(.250, .888, .010, PLAST)),
        fianco_ap=[dict(q=[('f', .880, y - .012, .006), ('f', 1.035, y - .012, .006), ('f', 1.050, y + .012, .006), ('f', .880, y + .012, .006)], col=NERO, giu=.010, solo='fuga') for y in (.985, .940)],   # le due tacche anche sul parafango
        clad=dict(largo=.070, sporge=.014, quadro=3.2, col=GREZZO),
        ala=dict(x=.590, davanti=.10, lungo=.13, scende=.010, h=.034, sotto=1.622, stop=.15),
        tergilunotto=dict(y=1.212, su=.02, l=.36), portellone_fuga=1, antenna=-1.52, sportellino=(-1.62, .900, .066),
        ruota='tozze5', larga_ruota=.22, ruota_dentro=.108, luce=.05,
        guidata=dict(passo=1.4, corda=.021, anelli=(.030, .060, .110, .180, .265)), lontana=dict(tol=.045, piatta=True),
        ),
}
# la Strofinaccio ha curve sue dappertutto: in comune restano le misure, le porte e il pianale
TRATTI['strofinaccio'] = variante(TRATTI['crossq'],
    base=dict(y0=.23, hr=1.685),
    cintura=[(-2.1, 1.185), (-1.3, 1.150), (-.1, 1.105), (.5, 1.085), (1.0, 1.068), (2.1, .97)],
    fianco=[(.17, .895), (.21, .925), (.26, .950), (.31, .964), (.37, .969), (.46, .973), (.58, .984), (.70, .997), (.78, 1.0), (.86, .994), (.93, .976), (1.0, .950), (1.06, .920), (1.2, .860), (1.35, .796), (1.47, .744), (1.65, .65)],
    pianta=[(-2.15, .930), (-1.8, .966), (-1.35, .975), (-.8, .960), (0, .955), (.7, .958), (1.3, .972), (1.75, .966), (2.15, .895)],
    pianta_alta=[(-2.1, .84), (-1.7, .90), (-1.2, .955), (-.6, .985), (0, .985), (.5, .975), (1.0, .945), (1.5, .90)],
    # il davanti di traverso è una scala: l'orlo vivo del cofano fa ombra a una fascia rientrata coi fari, poi una mensola, il paraurti che esce a becco, e sotto si taglia all'indietro come una slitta. In pianta è larga e quadra
    muso=[(.17, .14), (.21, .092), (.26, .060), (.32, .036), (.40, .014), (.48, .002), (.56, 0), (.612, .003), (.630, .016), (.652, .068), (.70, .074), (.78, .084), (.86, .096), (.895, .104), (.93, .134), (.98, .228), (1.04, .360), (1.12, .530), (1.60, 1.610), (1.64, 1.700), (1.90, 1.700)],
    muso_curva=(.03, 2), muso_angolo=[(.2, .12), (.5, .12), (.9, .13), (1.12, .382), (1.5, .42), (1.9, .42)],
    muso_pianta=[
        (.30, [(0, 0, .20), (.42, .018, .03), (.66, .080, .04), (.93, .280)]),
        (.58, [(0, 0, .20), (.48, .024, .04), (.72, .080, .04), (.93, .230)]),
        (.68, [(0, 0, .20), (.50, .022, .03), (.71, .070, .03), (.93, .260)]),
        (.90, [(0, 0, .20), (.50, .028, .03), (.70, .085, .03), (.92, .330)]),
        (1.14, [(0, 0, .20), (.50, .039, .03), (.70, .083, .03), (.92, .152)])],   # sopra il cofano, il giro dei montanti di sempre
    muso_spigoli=strette(
        dict(p=[(0, .902), (.48, .902), (.72, .914), (.90, .950)], forte=.024, su=.07, giu=.013),   # l'orlo del cofano
        dict(p=[(0, .618), (.50, .622), (.74, .632), (.92, .650)], forte=.012, su=.010, giu=.09)),   # la mensola
    muso_fuga=(.012, 0, .024),
    cofano=[(0, .820), (.05, .882), (.11, .925), (.20, .957), (.34, .987), (.54, 1.013), (.82, 1.042), (1.16, 1.072), (1.45, 1.09)],
    cofano_bombe=.080, nervatura=dict(davanti=.44, dietro=.521, alta=.026, alta_vetro=.020),
    tetto=[(.96, .885), (1.16, 1.072), (1.33, 1.224), (1.50, 1.374), (1.66, 1.505), (1.82, 1.602), (2.0, 1.652), (2.25, 1.677), (2.6, 1.685), (3.0, 1.682), (3.4, 1.668), (3.7, 1.648), (3.88, 1.628), (4.3, 1.56)],
    tetto_bombe=.050, vetro_curva=.17,
    coda=[(.17, .18), (.21, .115), (.26, .062), (.34, .022), (.44, .003), (.54, 0), (.64, .008), (.74, .022), (.86, .040), (1.0, .064), (1.10, .096), (1.16, .134), (1.30, .232), (1.45, .334), (1.58, .420), (1.70, .50)],
    coda_curva=.145, coda_angolo=[(.2, .22), (.6, .24), (1.0, .22), (1.15, .17), (1.5, .12)],
    smusso=[(-2.1, .07), (-1.3, .08), (0, .08), (.3, .066), (.8, .060), (1.0, .085), (1.5, .12), (2.1, .13)],
    archi=(.014, .066, .080),
    piega=dict(z=[(-1.95, .955), (-.6, .930), (1.2, .900)], forte=.004, da=-1.98, a=1.35),
    solchi=[dict(z=[(-1.0, .660), (.85, .580)], forte=-.024, alto=.165, da=-1.05, a=.95, sfuma=.45)],
    fondo=.245,
    cofano_filo=dict(d=[(.9, .085), (1.3, .095), (1.58, .098)], punti=[('t', .738, 1.70, .06), ('t', .715, 1.826, .06), ('t', .640, 1.893, .06), ('t', .50, 1.948, .10), ('t', .22, 1.986, .2), ('t', 0, 1.994)], punta=1.58, angolo=('t', .715, 1.826)),
    montante=[(-2.2, .085), (0, .085), (.25, .060), (1.02, .058)],
    fari=[dict(q=[('d', .485, .861, .03), ('d', .68, .870, .03), ('f', 1.895, .884, .035), ('f', 1.925, .715, .035), ('d', .68, .678, .03), ('d', .540, .676, .02), ('d', .487, .738, .02)], fondo='cromo', giu=.040, pezzi=[   # due parabole tonde sovrapposte nel cromo, fuori il nero con le due barrette della casa e l'angolo arancio
        dict(t='zona', linea=[('d', .655, .66), ('d', .657, .90)], lato='fuori', fondo='nero'),
        dict(t='parabola', p=(.574, .817), r=.041, lati=12), dict(t='parabola', p=(.574, .724), r=.041, lati=12),
        dict(t='zona', linea=[('f', 1.945, .66), ('f', 1.912, .92)], lato='fuori', fondo='ambra', giu=.012),
        dict(t='zona', q=[('d', .676, .832), ('d', .736, .835), ('d', .736, .819), ('d', .676, .816)], fine=.2, fondo='led', giu=.005, lontana=1), dict(t='zona', q=[('d', .676, .742), ('d', .742, .745), ('d', .742, .729), ('d', .676, .726)], fine=.2, fondo='led', giu=.005)])],   # ritagliate nel fondo, non posate dentro: nel modello vicino il fondo le copriva a triangoli
    portellone=[('r', .580, 1.530), ('r', .610, 1.33, .1), ('r', .620, 1.165)], portellone_giu=[('r', .622, .90, .05), ('r', .612, .77, .06), ('r', .56, .695, .07), ('r', .40, .676, .06), ('r', 0, .672)],
    fanale=None, fanale_dentro=None, coda_giunto=130, coda_fuga=(.190, -.190), coda_paraurti=[('r', .590, .715), ('r', .72, .712)],
    fanali=[dict(q=[('r', .645, 1.105, .02), ('r', .775, 1.105, .03), ('r', .785, .985, .03), ('r', .645, .985, .02)], pezzo=0, col=(116, 9, 14), sporge=.014, strisce=[dict(q=[('r', .668, 1.082, .01), ('r', .756, 1.082, .01), ('r', .760, 1.010, .01), ('r', .668, 1.010, .01)], col=(222, 28, 34))]),
        dict(q=[('r', .645, .955, .02), ('r', .787, .955, .03), ('r', .790, .835, .03), ('r', .645, .835, .02)], pezzo=0, col=(116, 9, 14), sporge=.014, strisce=[
            dict(q=[('r', .668, .934, .01), ('r', .764, .934, .01), ('r', .764, .902, .01), ('r', .668, .902, .01)], col=(204, 88, 18), pm=20), dict(q=[('r', .668, .888, .01), ('r', .764, .888, .01), ('r', .764, .858, .01), ('r', .668, .858, .01)], col=(224, 220, 216), pm=0)])],
    lunotto=[('r', 0, 1.555), ('r', .42, 1.548, .1), ('r', .528, 1.522, .04), ('r', .582, 1.225, .06), ('r', .46, 1.180, .12), ('r', 0, 1.170)], tetto_fine=-1.720,
    vetri=dict(sopra=[(-1.8, .075), (-.3, .070), (.3, .064), (1.0, .058)], chiude=(-1.800, -1.575), spigolo=.030, divisori=[(-.1, .10, 1), (-1.265, .25, 1)], telaio=.030),
    porta=dict(y=.390, raggio=.07, arco=.078), maniglie=[(.165, .955), (.165, .985)],
    sottoporta=(.360, .360),
    specchio=dict(p=(.960, 1.150, .750), l=(.205, .165, .165), col=PLAST),
    muso_ap=[
        dict(q=[('d', 0, .618), ('d', .50, .622), ('d', .74, .632), ('f', 1.80, .643), ('f', 1.55, .655), ('f', 1.55, .10), ('d', 0, .14)], col=GREZZO, lontana=1),
        dict(q=[('d', 0, .860), ('d', .450, .857, .015), ('d', .452, .736, .015), ('d', .500, .680, .012), ('d', 0, .678)], col=PLAST, giu=.010, lontana=1),
        dict(ovale=(0, .772, .044, .042), copie=[(dx, dy) for dx in (0, .166, .332) for dy in (.043, -.043)], col=PIASTRA, giu=.002, solo='fuga'),
        dict(ovale=(0, .772, .033, .031), copie=[(dx, dy) for dx in (0, .166, .332) for dy in (.043, -.043)], col=NERO, giu=.026, ombra=.6),
        dict(q=[('d', 0, .468), ('d', .42, .468, .03), ('d', .48, .394, .03), ('d', 0, .391)], col=NERO, giu=.030, ombra=.8, stecche=[(.429, .013)], scol=(60, 62, 66)),
        dict(q=[('d', 0, .372), ('d', .50, .378, .02), ('d', .60, .345, .03), ('d', .46, .228, .03), ('d', 0, .224)], col=PIASTRA, giu=-.012, lontana=1),
        dict(ovale=(.665, .452, .054, .050), col=NERO, giu=.022, ombra=.5, fendi=(.665, .452, .038)),
    ], targa_ant=(.553, .055),
    coda_ap=[
        dict(q=[('r', 0, .545), ('r', .50, .545, .05), ('r', .62, .590, .05), ('r', .74, .600), ('f', -1.90, .610), ('f', -1.50, .610), ('f', -1.50, .10), ('r', 0, .14)], col=GREZZO, lontana=1),
        dict(q=[('r', 0, .385), ('r', .46, .385, .02), ('r', .56, .350, .03), ('r', .44, .238, .03), ('r', 0, .235)], col=PIASTRA, giu=-.012, lontana=1),
        dict(q=[('r', .60, .500, .01), ('r', .74, .505, .01), ('r', .74, .462, .01), ('r', .61, .458, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], targa_post=dict(y=.865, tasca=[('r', 0, .965), ('r', .285, .962, .02), ('r', .30, .800, .02), ('r', 0, .797)], listello=(.290, .945, .014, PLAST)),
    fianco_ap=[dict(q=[('f', -.80, .318, .01), ('f', .86, .318, .01), ('f', .86, .352, .01), ('f', -.80, .352, .01)], col=PIASTRA, giu=-.012, vicina=1)],   # la pedana
    clad=dict(largo=.045, sporge=.010, quadro=2.3), barre=dict(col=(150, 153, 157), alte=.092, larghe=.060, spesse=.052, dentro=.045),
    ala=None, tergilunotto=dict(y=1.185, su=.02, l=.36), antenna=-.02, sportellino=(-1.60, .925, .072), maniglia_col=NERO,
    ruota='ferro8', larga_ruota=.22, ruota_dentro=.095, guidata=dict(muso=(.225, .28, .36, .44, .53, .59, .664, .70, .78, .84)), vicina=dict(corda=.060, tol=.020, passo=3.6, muso=(.30, .46, .59, .78)), lontana=dict(tol=.058))
CERCHI = {
    'tozze5': dict(n=5, lati=16, mozzo=.38, dentro=.38, fuori=.54, tappo=.17, col=(84, 87, 92), lato=(30, 31, 34), smusso=(186, 189, 193), bordo=(150, 153, 157), piatta=True, misure=dict(r=.345, larg=.22, quota=.68)),   # cinque razze tozze scure col filo chiaro
    'ferro8': dict(n=8, lati=16, mozzo=.56, dentro=.26, fuori=.42, tappo=.30, col=(102, 104, 108), lato=(40, 41, 44), bordo=(110, 112, 116), piatta=True, misure=dict(r=.345, larg=.22, quota=.66)),   # acciaio a vista, otto fori grandi
}
