# Scocca `ovetto`: citycar vecchia a uovo, due porte. Cofano e tetto fanno un arco solo, la coda è una cupola, le ruote stanno agli angoli; paraurti di plastica grigia sbiadita che davanti
# gira anche sopra la ruota. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
from math import cos, sin, radians
SHAPES = {
    'ovetto': dict(L=3.48, W=.8, hr=1.43, hh=.8, hb=.92, fa=.64, yD=.94, eD=.1, wr=.268, y0=.18, tw=.72, p3=True, nose=.26, tail=.24, ra=.53, dA=.82, dB=1.69, eC=.44, bz=-.38, zf=.75),
}
CERCHI = {   # copricerchio di plastica con sei fori larghi vicino al bordo
    'coppa6o': dict(n=6, lati=16, mozzo=.56, dentro=.36, fuori=.50, tappo=.17, col=(170, 173, 177), lato=(96, 98, 102), bordo=(166, 169, 173), piatta=True, misure=dict(r=.268, larg=.19, quota=.64)),
}
GRIGIO, SCURO = (88, 90, 94), (52, 54, 57)   # plastica cotta dal sole; quella delle prese e dei ripari sotto
ARCO = [('f', round(1.10 + r * cos(radians(g)), 4), round(.268 + r * sin(radians(g)), 4)) for r, G in ((.374, range(20, 181, 20)), (.29, range(180, 19, -40))) for g in G]   # il paraurti che continua in un arco sopra la ruota davanti
TRATTI = {
    'ovetto': dict(
        base=dict(y0=.18, hr=1.43),
        cintura=[(-1.74, 1.030), (-1.2, .978), (-.86, .948), (-.4, .918), (.03, .896), (.5, .876), (.92, .852), (1.74, .75)],
        fianco=[(.13, .87), (.17, .915), (.215, .948), (.26, .966), (.31, .976), (.37, .984), (.46, .993), (.58, 1.0), (.68, .999), (.78, .992), (.86, .978), (.93, .956), (1.0, .926), (1.06, .895), (1.2, .820), (1.35, .735), (1.47, .660), (1.65, .53)],
        pianta=[(-1.74, .925), (-1.5, .982), (-1.2, 1.0), (-.5, 1.0), (.2, .994), (.8, .992), (1.2, .976), (1.5, .938), (1.74, .865)],
        pianta_alta=[(-1.74, .72), (-1.4, .825), (-1.0, .915), (-.5, .978), (0, 1.0), (.5, .982), (.9, .950), (1.4, .89)],
        muso=[(.12, .16), (.16, .092), (.20, .048), (.26, .016), (.34, .002), (.42, 0), (.50, .003), (.56, .010), (.60, .018), (.65, .032), (.70, .054), (.76, .100), (.84, .20)],
        muso_piega=dict(y=.560, alto=.022, fondo=.022), muso_curva=.185, muso_angolo=[(.2, .22), (.5, .25), (.8, .26)],   # sopra il paraurti la lamiera rientra
        cofano=[(0, .668), (.05, .696), (.11, .724), (.20, .758), (.36, .806), (.57, .855), (.82, .902), (1.1, .945)],
        cofano_bombe=.072, nervatura=dict(davanti=.40, dietro=.50, alta=.012),
        tetto=[(.60, .750), (.82, .894), (1.0, 1.010), (1.25, 1.158), (1.47, 1.276), (1.69, 1.364), (1.88, 1.408), (2.1, 1.428), (2.35, 1.430), (2.6, 1.418), (2.82, 1.388), (3.02, 1.340), (3.2, 1.272), (3.48, 1.13)],
        tetto_bombe=.058, vetro_curva=.17,
        coda=[(.12, .20), (.17, .12), (.22, .068), (.30, .025), (.40, .004), (.50, 0), (.57, .006), (.64, .018), (.72, .038), (.82, .070), (.92, .112), (1.0, .156), (1.08, .212), (1.18, .300), (1.28, .405), (1.40, .55)],
        coda_piega=dict(y=.555, alto=.022, fondo=.022), coda_curva=.155, coda_angolo=[(.2, .15), (.45, .17), (.65, .23), (.95, .25), (1.1, .19), (1.35, .13)],
        smusso=[(-2, .10), (-1.2, .10), (-.9, .085), (0, .075), (.3, .062), (.6, .058), (.85, .080), (1.2, .085), (1.8, .075)],
        archi=(.008, .014, .026), labbro=(.016, .007),
        piega=dict(z=[(-1.6, .800), (0, .780), (1.1, .745)], forte=.007, da=-1.60, a=1.40),
        fondo=.195,
        cofano_filo=dict(d=[(.62, .075), (.8, .080), (1.10, .088)], punti=[('t', .665, 1.24, .10), ('t', .600, 1.44, .10), ('t', .485, 1.555, .10), ('t', .28, 1.625, .15), ('t', 0, 1.655)], punta=1.10, angolo=('t', .485, 1.555)),
        montante=[(-2, .080), (0, .080), (.25, .054), (.9, .054)],
        faro=None, muso_giunto=48, muso_fuga=(.012, 0, .024),
        # un ovale coricato col filo cromato: dentro il faro tondo e, accanto, la freccia tonda
        fari=[dict(ovale=(.588, .642, .108, .060, 2.3), fondo='cromo', giu=.036, bombato=.012, cornice=dict(larga=.011, sporge=.005, col=METALLO), pezzi=[
            dict(t='rigato', n=9, dentro=.010),
            dict(t='parabola', p=(.562, .642), r=.047, ghiera=(104, 107, 112), lontana=1),
            dict(t='zona', ovale=(.6545, .643, .0325, .0365), fondo=(108, 111, 116), giu=.016, muro=(80, 83, 88)), dict(t='zona', ovale=(.6545, .643, .0265, .030), fondo='ambra', giu=.008)])],
        fanale=None, coda_giunto=134, coda_fuga=(.20, 0), coda_paraurti=[('r', .56, .586), ('r', .68, .586)],
        fanali=[dict(curva=[('r', .550, .737), ('r', .512, .718), ('r', .497, .675), ('r', .512, .631), ('r', .550, .612), ('r', .66, .610), ('f', -1.525, .613), ('f', -1.480, .631), ('f', -1.460, .676), ('f', -1.472, .719), ('f', -1.515, .738), ('r', .66, .738)], pezzo=0, col=(118, 9, 14), sporge=.012, strisce=[
            dict(q=[('r', .545, .725, .01), ('r', .519, .708, .02), ('r', .510, .675, .02), ('r', .519, .641, .02), ('r', .545, .624, .01), ('r', .566, .623, .004), ('r', .566, .726, .004)], col=(226, 222, 216), pm=0),
            dict(q=[('r', .580, .726, .006), ('r', .580, .624, .006), ('r', .664, .623, .006), ('r', .664, .726, .006)], col=(214, 28, 34)),
            dict(q=[('r', .678, .726, .006), ('r', .678, .623, .006), ('f', -1.525, .626, .01), ('f', -1.492, .642, .02), ('f', -1.474, .677, .02), ('f', -1.484, .710, .02), ('f', -1.518, .726, .01)], col=(204, 88, 18), pm=20)])],
        portellone=[('r', .470, 1.255), ('r', .525, 1.12, .1), ('r', .545, .94)], portellone_giu=[('r', .520, .80, .06), ('r', .480, .750, .05), ('r', .478, .630, .05), ('r', .45, .595, .04), ('r', .30, .588, .1), ('r', 0, .586)], portellone_fuga=1,
        lunotto=[('r', 0, 1.272), ('r', .28, 1.262, .12), ('r', .425, 1.205, .10), ('r', .505, 1.05, .10), ('r', .475, .915, .09), ('r', .30, .878, .12), ('r', 0, .872)], tetto_fine=-1.315,
        vetri=dict(sopra=[(-1.6, .070), (-.9, .056), (-.3, .050), (.2, .048), (.6, .050), (.9, .052)], chiude=(-1.17, -.93), spigolo=.075, cornice=(.012, .015), montante=.046, telaio=.014, specchio=.52, inclina=.13, barra=.036),
        porta=dict(y=.300, raggio=.06, arco=.05), maniglie=[(.150, .800)], maniglia_col=NERO, sottoporta=(.246, .236),
        specchio=dict(p=(.868, .938, .505), l=(.180, .130, .150), pm=0, col=PLAST),
        muso_ap=[
            dict(q=[('d', 0, .556), ('d', .5, .556, .1), ('d', .66, .558, .1), ('f', 1.46, .556), ('f', 1.30, .520), ('f', 1.20, .165), ('d', 0, .165)], col=GRIGIO, lontana=1),
            dict(q=[('d', 0, .222), ('d', .5, .222), ('f', 1.44, .235), ('f', 1.44, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(curva=[('d', 0, .622), ('d', .22, .626), ('d', .395, .646), ('d', .402, .636), ('d', .22, .606), ('d', 0, .601)], col=LUCIDO, giu=.014, lontana=1),
            dict(q=[('d', 0, .335), ('d', .40, .335, .03), ('d', .46, .300, .03), ('d', .40, .248, .03), ('d', 0, .245)], col=BOCCA, giu=.028, ombra=.8, lontana=1, stecche=[(.275, .012), (.305, .012)], scol=GRIGLIA),
            dict(ovale=(.585, .345, .036, .036), col=SCURO, giu=.010, solo='fuga'),
        ], targa_ant=(.430, .055),
        cofano_ap=[dict(q=[('t', .150, 1.085, .008), ('t', .330, 1.070, .008), ('t', .330, 1.048, .008), ('t', .150, 1.062, .008)], col=NERO, giu=.010, solo='fuga', lontana=0)],   # due feritoie in fondo al cofano
        coda_ap=[
            dict(q=[('r', 0, .552), ('r', .5, .552), ('r', .66, .554), ('f', -1.50, .552), ('f', -1.38, .515), ('f', -1.38, .165), ('r', 0, .165)], col=GRIGIO, lontana=1),
            dict(q=[('r', 0, .240), ('r', .60, .240, .04), ('r', .66, .165), ('r', 0, .165)], col=PLAST, giu=.010),
            dict(q=[('r', .52, .345, .01), ('r', .66, .350, .01), ('r', .665, .318, .01), ('r', .53, .312, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.425, tasca=[('r', 0, .497), ('r', .275, .495, .02), ('r', .285, .355, .02), ('r', 0, .352)], pm=0, col=SCURO),
        fianco_ap=[dict(q=ARCO, col=GRIGIO, giu=-.007, vicina=1),
            dict(q=[('f', -.86, .440, .012), ('f', .660, .425, .012), ('f', .660, .482, .012), ('f', -.88, .497, .012)], col=GRIGIO, giu=-.010, lontana=1),
            dict(q=[('f', .845, .700, .008), ('f', .895, .700, .008), ('f', .890, .676, .008), ('f', .840, .676, .008)], pm=20, col=(206, 112, 26), giu=-.004, solo='minuti')],
        tergilunotto=dict(y=.905, su=.02, l=.34), antenna=-.03, scarico=[dict(x=-.40, y=.250, z=.060, r=.022, giu=.25)], sportellino=(-1.26, .800, .058),
        ruota='coppa6o', larga_ruota=.19, ruota_dentro=(.096, .108), luce=.050,
        interni=dict(sedile=(84, 88, 98), inserto=(108, 112, 122))),
}
