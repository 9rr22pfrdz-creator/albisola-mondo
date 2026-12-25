# Scocca `signora_f`: le due familiari di pregio, sulla pianta di tools/forme/signora.py (muso e porte sono quelli della berlina). La coda è pensata a parte: tetto che resta alto fin sopra la ruota dietro e poi cala,
# lunotto molto inclinato, terzo vetro lungo con l'angolo vivo, fanali della casa più tozzi. I fari sono più piccoli e più bassi di quelli delle berline. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
import os, runpy
from auto_tinte import *
_M = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'signora.py')); _B = _M['TRATTI']
BARRA = (178, 181, 185)
SHAPES = {
    'signora_f': dict(L=4.7, W=.91, hr=1.455, hh=.8, hb=.96, fa=.745, yD=1.01, eD=.16, wr=.33, y0=.145, tw=.7, rails=True, nose=.2, tail=.16, ra=1.14, dA=1.35, dB=2.4, eC=.65, bz=-.17, zf=.88, zd=-1.09),
}
SHAPES['vaniglia_f'] = dict(SHAPES['signora_f'])
def avanti(o, dz):   # sposta in avanti le quote prese dal mezzo dell'auto: il muso è lo stesso, ma la familiare è più lunga
    if isinstance(o, tuple) and o and o[0] == 'f': return ('f', round(o[1] + dz, 3), *o[2:])
    if isinstance(o, tuple) and o and o[0] == 't': return ('t', o[1], round(o[2] + dz, 3), *o[3:])
    return type(o)(avanti(v, dz) for v in o) if isinstance(o, (list, tuple)) else {k: avanti(v, dz) for k, v in o.items()} if isinstance(o, dict) else o
_B['vaniglia']['vetri'] = {k: v for k, v in _B['vaniglia']['vetri'].items() if k not in ('coda', 'fine')}   # il terzo vetro è un altro
for k in ('signora', 'vaniglia'): _B[k]['guidata'] = {a: b for a, b in _B[k].get('guidata', {}).items() if a != 'muso'}   # e le file di punti del muso delle berline seguono la loro faccia, non questa
_B['signora'].pop('nervatura')
# quello che è della familiare e non della casa: tetto, profilo e pianta della coda, lunotto, portellone, barre
_f = dict(
    base=dict(y0=.145, hr=1.455), vetro_lontano=1,
    pianta_alta=[(-2.35, .835), (-1.9, .895), (-1.4, .945), (-.8, .980), (0, 1.0), (.5, .988), (1.0, .955), (1.6, .915), (2.35, .83)],
    tetto=[(1.15, .826), (1.35, .930), (1.6, 1.068), (1.85, 1.203), (2.1, 1.328), (2.30, 1.413), (2.50, 1.449), (2.74, 1.459), (3.05, 1.459), (3.35, 1.451), (3.65, 1.434), (3.90, 1.414), (4.10, 1.394), (4.35, 1.360), (4.7, 1.30)],
    tetto_bombe=.046, tetto_fine=-1.70, dorso=None, coperchio=None, spigolo_coda=None, viste=None,
    antenna=dict(z=-1.42), barre=dict(col=BARRA, alte=.036, larghe=.026, dentro=.040),
    specchio=dict(p=(.965, .980, .76), l=(.205, .135, .165)), scarico=(), scarico_comprato=[dict(x=.525, y=.250, r=.034, doppio=1)], sportellino=(-1.66, .840, .066),
    tergilunotto=dict(y=1.050, su=.02, l=.36), guidata=dict(torce=5.6, tol=.0045, corda=.0165, passo=1.6), vicina=None)
# ---- la prima casa: elegante. Tetto ad arco, vetri bordati di chiaro che finiscono a punta, fanali a goccia coi petali, una lista chiara sul portellone da un fanale all'altro
TRATTI = {'signora_f': variante(variante(avanti(_B['signora'], .02), **_f),
    cintura=[(-2.35, 1.030), (-1.8, 1.012), (-1.1, .982), (-.4, .952), (.3, .934), (.98, .918), (1.6, .864), (2.35, .74)],
    pianta=[(-2.35, .905), (-1.95, .968), (-1.4, 1.0), (-.6, .992), (.2, .988), (1.0, .992), (1.62, 1.0), (1.97, .965), (2.35, .875)],
    coda=[(.10, .14), (.15, .085), (.20, .050), (.28, .022), (.38, .006), (.50, 0), (.62, .002), (.72, .010), (.82, .024), (.90, .044), (.96, .072), (1.02, .122), (1.10, .212), (1.22, .358), (1.34, .508), (1.45, .648), (1.55, .775)],
    coda_piega=dict(y=.560, alto=.034, fondo=.014), coda_curva=.18, coda_angolo=[(.2, .23), (.6, .26), (.95, .21), (1.1, .15), (1.4, .12)],
    smusso=[(-2.35, .060), (-1.6, .070), (-1.0, .070), (0, .065), (.4, .055), (.9, .055), (1.15, .075), (1.6, .100), (2.35, .105)],
    muso=[(.10, .13), (.14, .065), (.18, .030), (.24, .014), (.32, .008), (.40, .002), (.46, 0), (.52, .004), (.58, .013), (.64, .026), (.69, .042), (.73, .062), (.77, .098), (.82, .18), (.90, .36)],
    muso_curva=(.080, 2), muso_angolo=[(.2, .16), (.5, .20), (.8, .20)],   # la più tonda delle auto di pregio: la bocca un poco in fuori, le due nervature del cofano che le corrono incontro e uno spigolo che dal faro scende alla presa
    muso_pianta=[(.22, [(0, 0, .14), (.43, .016, .06), (.555, .036, .04), (.90, .192)]), (.36, [(0, 0, .14), (.43, .018, .05), (.585, .050, .04), (.90, .206)]), (.50, [(0, -.004, .14), (.42, .010, .04), (.665, .090, .04), (.90, .222)]), (.64, [(0, -.014, .14), (.42, -.002, .04), (.770, .150, .04), (.90, .248)]), (.74, [(0, -.014, .14), (.42, .000, .04), (.790, .180, .04), (.90, .285)])],
    muso_spigoli=[dict(p=[(0, .212), (.50, .216), (.86, .262)], forte=.012, su=.06, giu=.035)],
    cofano=[(0, .640), (.03, .692), (.07, .730), (.14, .768), (.28, .806), (.55, .846), (.90, .888), (1.2, .920), (1.35, .936), (1.6, .955)],
    cofano_bombe=.066, nervatura=dict(davanti=.41, dietro=.64, alta=.036),
    piega=dict(z=[(-1.7, .690), (-.9, .735), (-.3, .775), (.4, .808), (1.1, .814), (1.8, .784)], forte=.016, da=-1.62, a=1.80),
    cofano_filo=dict(d=[(.88, .070), (1.3, .083), (1.70, .080), (1.95, .074)], punti=[('t', .705, 2.026, .06), ('t', .600, 2.114, .08), ('t', .455, 2.203, .03), ('t', .22, 2.243, .2), ('t', 0, 2.252)], punta=1.945, angolo=('t', .455, 2.203)),
    faro=[('f', 1.968, .728, .05), ('d', .790, .664, .07), ('d', .620, .606, .08), ('d', .464, .616, .015)], faro_giunto=1,
    faro_dentro=dict(fondo='antracite', giu=.034, cornice=dict(larga=.006, sporge=.003), pezzi=[dict(t='lente', p=(.570, .672), r=.040, lontana=1), dict(t='lente', p=(.686, .700), r=.037, lontana=1),
        dict(t='guida', lungo=(('t', .470, 2.194), ('t', .595, 2.110)), dentro=.013, largo=.013, lontana=1), dict(t='guida', lungo=(('t', .628, 2.088), ('t', .744, 1.968)), dentro=.013, largo=.013)]),
    portellone=[('r', .560, 1.350), ('r', .640, 1.16, .1), ('r', .670, 1.05, .05), ('r', .632, .955)], portellone_giu=[('r', .590, .735, .06), ('r', .555, .640, .06), ('r', .46, .600, .08), ('r', 0, .592)],
    lunotto=[('r', 0, 1.352), ('r', .43, 1.347, .1), ('r', .520, 1.328, .03), ('r', .610, 1.085, .05), ('r', .46, 1.040, .2), ('r', 0, 1.028)],
    fanale=[('r', .610, .740, .02), ('r', .74, .712, .06), ('f', -2.10, .780, .07), ('f', -1.925, .945, .03), ('f', -1.965, .992, .03), ('f', -2.06, 1.004, .04), ('r', .720, .985, .05)], fanale_giunto=2, coda_giunto=128, coda_fuga=(.30, -.070),
    fanali=(), fanale_dentro=dict(sporge=.010, col=(84, 7, 11), strisce=[   # tre petali che partono dal portellone e si aprono verso il fianco
        dict(q=[('r', .650, .935, .01), ('r', .73, .962, .04), ('f', -2.05, .980, .02), ('f', -1.975, .960, .006), ('f', -2.05, .950, .02), ('r', .73, .934, .04), ('r', .645, .907, .01)], col=(232, 30, 36)),
        dict(q=[('r', .638, .880, .01), ('r', .74, .908, .04), ('f', -2.06, .918, .02), ('f', -1.995, .900, .006), ('f', -2.07, .888, .02), ('r', .74, .880, .04), ('r', .633, .852, .01)], col=(232, 30, 36)),
        dict(q=[('r', .625, .800, .01), ('r', .75, .822, .03), ('f', -2.09, .845, .006), ('f', -2.11, .820, .01), ('r', .75, .794, .03), ('r', .620, .774, .01)], col=(204, 88, 18), pm=20)]),
    vetri=dict(sopra=[(-1.9, .058), (-1.0, .048), (-.3, .044), (.2, .042), (.6, .046), (1.0, .046)], chiude=(-1.96, -1.50), spigolo=.05, sul_dorso=None, filo=(.011, METALLO), divisori=[(-1.045, .034)]),
    muso_ap=[*avanti(_M['_v']['muso_ap'][:6], .02),   # la mascherina è quella della casa (_v): quella della berlina è un'altra
        dict(q=[('d', 0, .345), ('d', .44, .345, .04), ('d', .50, .225, .04), ('d', 0, .215)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.258, .012), (.300, .012)], scol=GRIGLIA),
        dict(q=[('d', .548, .372, .05), ('d', .690, .418, .10), ('d', .815, .432, .03), ('d', .825, .300, .05), ('d', .690, .232, .06), ('d', .585, .216, .03)], col=BOCCA, giu=.028, ombra=.8, lontana=1, stecche=[(.290, .011), (.345, .011)], scol=GRIGLIA),   # due prese ad ala, che si allargano verso il fianco
        dict(ovale=(0, .614, .023, .023), col=METALLO, giu=-.012, solo='minuti'), dict(ovale=(.122, .612, .023, .023), col=METALLO, giu=-.012, solo='minuti')],   # i tre bottoni chiari come quelli della Dogaressa: sulle tinte scure quelli neri sparivano
    coda_ap=[
        dict(q=[('r', 0, .330), ('r', .60, .330, .06), ('r', .745, .275, .04), ('r', .76, .14), ('r', 0, .14)], col=PLAST, giu=.010, lontana=1),
        dict(q=[('r', .395, .292, .02), ('r', .655, .292, .03), ('r', .630, .208, .03), ('r', .42, .208, .03)], col=METALLO, giu=-.010, vicina=1),
        dict(q=[('r', .411, .280, .02), ('r', .637, .280, .02), ('r', .617, .220, .02), ('r', .432, .220, .02)], col=NERO, giu=.03, vicina=1),
        dict(q=[('r', .58, .430, .01), ('r', .76, .438, .01), ('r', .76, .414, .01), ('r', .585, .406, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        dict(q=[('r', 0, .918), ('r', .600, .910, .004), ('r', .600, .890, .004), ('r', 0, .896)], col=METALLO, giu=-.005, vicina=1),
    ], targa_post=dict(y=.785, tasca=[('r', 0, .872), ('r', .30, .870, .02), ('r', .318, .718, .03), ('r', 0, .714)], pm=1, col=BIANCO, listello=None),
    ala=dict(x=.520, davanti=.08, lungo=.12, scende=.012, h=.026, sotto=1.345, stop=.15))}
# ---- la seconda casa: tesa. Filo delle maniglie da faro a fanale, terzo vetro tagliato dritto, fanali a trapezio coricato che passano sul portellone con un taglio obliquo
TRATTI['vaniglia_f'] = variante(variante(avanti(_B['vaniglia'], .02), **_f),
    cintura=[(-2.35, 1.020), (-1.8, 1.004), (-1.1, .978), (-.4, .950), (.3, .930), (.98, .910), (1.6, .852), (2.35, .72)],
    pianta=[(-2.35, .925), (-1.95, .978), (-1.4, 1.0), (-.6, .990), (.2, .988), (1.0, .992), (1.62, 1.0), (1.97, .975), (2.35, .90)],
    coda=[(.10, .12), (.15, .070), (.20, .040), (.28, .016), (.38, .004), (.50, 0), (.60, .004), (.68, .016), (.76, .026), (.86, .036), (.93, .050), (.98, .076), (1.03, .125), (1.10, .200), (1.22, .335), (1.34, .475), (1.45, .605), (1.55, .725)],
    coda_piega=dict(y=.530, alto=.014, fondo=.022), coda_curva=(.15, 1.7), coda_angolo=[(.2, .15), (.6, .15), (.95, .14), (1.1, .12), (1.4, .11)],
    smusso=[(-2.35, .045), (-1.6, .055), (-1.0, .060), (0, .060), (.4, .055), (.9, .055), (1.15, .070), (1.6, .070), (2.0, .050), (2.35, .024)],
    muso=[(.10, .15), (.14, .090), (.18, .056), (.24, .040), (.32, .036), (.40, .038), (.48, .032), (.55, .022), (.61, .011), (.66, .002), (.70, 0), (.73, .010), (.76, .036), (.80, .10), (.86, .22), (.92, .36)],
    muso_curva=(.030, 2), muso_angolo=[(.2, .10), (.5, .10), (.75, .10)],
    muso_pianta=[(.22, [(0, 0, .12), (.36, .022, .03), (.525, .044, .015), (.90, .235)]), (.40, [(0, 0, .12), (.37, .026, .03), (.600, .070, .015), (.90, .255)]), (.56, [(0, 0, .12), (.39, .034, .03), (.690, .128, .015), (.90, .280)]), (.72, [(0, 0, .12), (.40, .040, .03), (.700, .185, .015), (.90, .325)])],   # a freccia larga, con le guance che dal faro scendono di sbieco alla presa
    muso_spigoli=[dict(p=[(0, .700), (.40, .690), (.88, .742)], forte=.022, su=.09, giu=.020), dict(p=[(0, .215), (.50, .220), (.86, .270)], forte=.016, su=.06, giu=.035)],
    cofano=[(0, .690), (.03, .716), (.07, .742), (.14, .772), (.28, .806), (.55, .846), (.90, .888), (1.2, .920), (1.35, .936), (1.6, .955)],
    cofano_bombe=.050, nervatura=[dict(davanti=.36, dietro=.66, alta=.028), dict(davanti=.12, dietro=.40, alta=.018)],
    piega=dict(z=[(-2.25, .892), (-1.2, .874), (0, .848), (1.0, .821), (1.74, .791)], forte=.026, da=-2.18, a=1.72),
    cofano_filo=dict(d=[(.88, .070), (1.3, .074), (1.75, .066), (2.01, .052)], punti=[('t', .750, 2.055, .03), ('t', .600, 2.172, .05), ('t', .42, 2.278, .05), ('t', .22, 2.308, .2), ('t', 0, 2.314)], punta=1.98, angolo=('t', .750, 2.055)),
    lontana=dict(tol=.042), faro=None, faro_giunto=None, faro_dentro=None, muso_giunto=44, muso_fuga=(.012, 0, .024),   # il faro sta sotto l'orlo del cofano, piatto di sopra, e si assottiglia fino a toccare la bocca
    fari=[dict(q=[('d', .405, .667, .006), ('d', .600, .686, .05), ('d', .790, .708, .02), ('f', 1.985, .736, .015), ('f', 2.050, .660, .04), ('d', .790, .612, .05), ('d', .620, .594, .05), ('d', .405, .632, .006)], fondo='cromo', giu=.034, cornice=dict(larga=.006, sporge=.003), pezzi=[
        dict(t='zona', linea=[('d', .640, .56), ('d', .672, .74)], lato='dentro', fondo='nero'),
        dict(t='lente', p=(.572, .648), r=.029, lontana=1), dict(t='parabola', p=(.708, .658), r=.032),
        dict(t='guida', arco=(.572, .650, (.045, .043), 195, 345), largo=.012), dict(t='guida', arco=(.709, .660, (.047, .046), 195, 345), largo=.012)])],
    portellone=[('r', .575, 1.350), ('r', .650, 1.16, .1), ('r', .682, 1.04, .04), ('r', .668, .945)], portellone_giu=[('r', .640, .760, .02), ('r', .600, .600, .05), ('r', 0, .575)],
    lunotto=[('r', 0, 1.352), ('r', .44, 1.347, .1), ('r', .535, 1.328, .03), ('r', .632, 1.070, .04), ('r', .50, 1.040, .2), ('r', 0, 1.032)],
    fanale=[('r', .652, .780, .01), ('f', -2.14, .782, .04), ('f', -1.985, .930, .03), ('f', -2.08, .966, .04), ('r', .74, .950, .02)], fanale_giunto=1, coda_giunto=128, coda_fuga=(.30, -.045),
    fanale_dentro=dict(sporge=.010, col=(96, 8, 12), strisce=[   # due L coricate: la gamba lunga in basso, quella corta che sale sul fianco
        dict(q=[('r', .688, .925, .008), ('f', -2.10, .938, .02), ('f', -2.02, .918, .008), ('f', -2.10, .905, .02), ('r', .686, .897, .008)], col=(232, 30, 36)),
        dict(q=[('r', .676, .830, .008), ('f', -2.12, .836, .02), ('f', -2.135, .806, .01), ('r', .672, .800, .008)], col=(204, 88, 18), pm=20)]),
    fanali=[dict(q=[('r', .650, .940, .01), ('r', .425, .915, .012), ('r', .470, .782, .012), ('r', .634, .778, .01)], sporge=.010, pezzo=8, col=(96, 8, 12), strisce=[
        dict(q=[('r', .636, .918, .008), ('r', .448, .898, .008), ('r', .457, .870, .008), ('r', .634, .890, .008)], col=(232, 30, 36)),
        dict(q=[('r', .624, .828, .008), ('r', .478, .826, .008), ('r', .486, .800, .008), ('r', .622, .800, .008)], col=(224, 220, 216), pm=0)])],
    vetri=dict(sopra=[(-1.9, .062), (-1.0, .050), (-.3, .044), (.2, .042), (.6, .046), (1.0, .046)], chiude=(-1.90, -1.62), spigolo=.022, filo=None, divisori=[(-1.045, .034)]),
    muso_ap=[*avanti(_B['vaniglia']['muso_ap'], .02)[:1],
        dict(q=[('d', .036, .673, .006), ('d', .390, .665, .008), ('d', .390, .628, .008), ('d', .345, .552, .012), ('d', .075, .545, .012)], col=METALLO, giu=-.003, lontana=1),
        dict(q=[('d', .050, .664, .004), ('d', .378, .656, .006), ('d', .378, .630, .006), ('d', .338, .562, .010), ('d', .084, .556, .010)], col=BOCCA, giu=.030, ombra=.7, lontana=1, stecche=[(.584, .008), (.610, .008), (.636, .008)], scol=GRIGLIA, freccia=.006),
        dict(q=[('d', 0, .338), ('d', .44, .338, .02), ('d', .485, .262, .02), ('d', .440, .238, .02), ('d', 0, .234)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.268, .012), (.302, .012)], scol=GRIGLIA),
        dict(q=[('d', .655, .410, .012), ('d', .805, .432, .012), ('d', .800, .330, .03), ('d', .720, .270, .03), ('d', .585, .262, .02)], col=BOCCA, giu=.026, ombra=.8, lontana=1, stecche=[(.330, .010)], scol=METALLO)],
    coda_ap=[
        dict(q=[('r', 0, .310), ('r', .58, .310, .03), ('r', .69, .265, .04), ('r', .72, .14), ('r', 0, .14)], col=PLAST, giu=.010, lontana=1),
        dict(q=[('r', .58, .420, .01), ('r', .78, .428, .01), ('r', .78, .405, .01), ('r', .59, .397, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], targa_ant=(.440, .055), targa_post=dict(y=.785, tasca=[('r', 0, .870), ('r', .285, .868, .02), ('r', .31, .716, .02), ('r', 0, .712)], pm=1, col=BIANCO),
    scarico=[dict(x=.50, y=.240, z=.052, r=.034), dict(x=.410, y=.240, z=.038, r=.034)], scarico_comprato=None,
    ala=dict(x=.540, davanti=.08, lungo=.17, scende=.016, h=.030, sotto=1.345, stop=.16))
