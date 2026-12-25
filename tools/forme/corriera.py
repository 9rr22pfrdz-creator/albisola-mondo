# Scocca `corriera`: un autobus di linea da dieci metri. Una scatola coi bordi tondi, il parabrezza unico alto fino a un metro e trenta da terra, sotto una faccia liscia col coperchio tagliato a sorriso che scende dagli angoli
# del vetro verso i fari, il paraurti a filo; sui fianchi una vetrata nera continua, a destra due porte di vetro, dietro il cofano del motore. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py, i pezzi riportati in tools/auto_riporti.py.
from auto_tinte import *
FERRO, PLA, ALLU, GRIGIO = (46, 47, 50), (38, 39, 42), (176, 179, 183), (120, 123, 128)
VERDE, SCURO = (28, 122, 90), (18, 84, 62)   # la fascia della linea
SHAPES = {
    'corriera': dict(L=10.4, W=1.24, hh=1.3, hb=1.42, hr=3.02, dA=.10, dB=.29, eC=.1, eD=.06, yD=1.42, fa=2.3, ra=2.9, wr=.48, y0=.34, nose=.5, tail=.1, van=True, box=True, tw=.92, cap=True, bus=True, bz=4.112, zf=4.98),
}
def riga(p, largo=.007):   # una riga sottile lungo i punti dati (vista, x, y)
    n = []
    for i in range(len(p)): a, b = p[max(i - 1, 0)], p[min(i + 1, len(p) - 1)]; dx, dy = b[1] - a[1], b[2] - a[2]; l = (dx * dx + dy * dy)**.5 * 2 / largo; n.append((-dy / l, dx / l))
    return [(v, x + a, y + b) for (v, x, y), (a, b) in zip(p, n)] + [(v, x - a, y - b) for (v, x, y), (a, b) in [*zip(p, n)][::-1]]
def morbida(P, m=3):   # gli stessi punti, con m tratti fra l'uno e l'altro (curva che ci passa)
    n = []
    for i in range(len(P) - 1):
        a, b, c, d = [P[max(0, min(len(P) - 1, j))][1:] for j in (i - 1, i, i + 1, i + 2)]
        for q in range(m): u = q / m; n.append((P[0][0], *[.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u**3) for k in (0, 1)]))
    return n + [P[-1]]
SORRISO = morbida([('d', 1.085, 1.215), ('d', 1.045, 1.090), ('d', .955, .985), ('d', .840, .920), ('d', .655, .881)])   # il taglio del coperchio, dall'angolo del vetro a sopra il faro
MUSO = [
    dict(q=[('d', 0, .834), ('d', .45, .843), ('d', .665, .876, .004), ('d', .665, .886, .004), ('d', .50, .882), ('d', 0, .877)], col=NERO, giu=.03, buio=.7, lontana=0),   # la fessura scura sotto il coperchio
    dict(q=riga(SORRISO, .009), col=FUGA, solo='fuga'),
    dict(q=riga([('d', .700, .622), ('d', .700, .42)]), col=FUGA, solo='fuga'),
    dict(ovale=(.985, .505, .045, .045), col=NERO, giu=.012, solo='fuga'),   # i fendinebbia
    dict(q=[('d', 1.000, 1.02), ('d', .957, .973), ('d', .925, .954), ('d', .885, .932), ('d', .840, .908), ('d', .775, .885), ('f', 4.98, .885), ('f', 4.98, 1.02)], col=VERDE, lontana=1),   # la fascia della linea arriva fin sul taglio del coperchio
]
FIANCO = [
    dict(q=[('f', -3.42, 1.02), ('f', -4.16, 1.385), ('f', -5.09, 1.385), ('f', -5.09, 1.02)], col=VERDE, lontana=0), dict(q=[('f', -3.20, 1.02), ('f', -3.94, 1.385), ('f', -4.06, 1.385), ('f', -3.32, 1.02)], col=SCURO, solo='fuga'),   # dietro la fascia sale di sbieco fino ai vetri
    dict(q=[('f', 5.09, 1.02), ('f', -5.09, 1.02), ('f', -5.09, .885), ('f', 5.09, .885)], col=VERDE, lontana=1), dict(q=[('f', 4.98, .845), ('f', -5.06, .845), ('f', -5.06, .810), ('f', 4.98, .810)], col=VERDE, solo='fuga'),
    dict(aste=[('f', z, .008, .37, .79) for z in (2.10, .85, -1.64, -3.10, -4.55)], col=FUGA, solo='minuti'),   # gli sportelli bassi
]
CODA = [dict(q=[('r', 0, 1.285), ('r', .62, 1.285, .03), ('r', .62, .93, .03), ('r', 0, .93)], col=NERO, giu=.02, stecche=[(.965 + .045 * i, .026) for i in range(7)], scol=(196, 198, 194), lontana=0)]
# ---- quello che sta fuori dalla pelle
def lx(y): return 1.24 - max(0, y - 1.42) * .0165   # la x del fianco
def anta(z0, z1, y0, y1, col, su, cade=0., **k):   # cade: di quanto, un metro più su, il lato davanti va indietro (accanto al montante del parabrezza)
    f = lambda y: z1 - cade * max(0, y - 1.42); return [dict(t='lastra', p=[(lx(b) + su, b, z0), (lx(b) + su, b, f(b)), (lx(a) + su, a, f(a)), (lx(a) + su, a, z0)], col=col, **k) for a, b in ((y0, 1.42), (1.42, y1))]
def davanti(x, y, giu=0.): return (x, y, 5.2 - (.0725 + (y - 1.28) * .094 + max(0, y - 2.4) * .075 + .075 * (x / 1.24)**2) - giu)   # il vetro del parabrezza
LETTERE = dict(M=[((0, 0), (0, 1)), ((0, 1), (.5, .45)), ((.5, .45), (1, 1)), ((1, 1), (1, 0))], A=[((0, 0), (0, 1)), ((0, 1), (1, 1)), ((1, 1), (1, 0)), ((0, .5), (1, .5))], R=[((0, 0), (0, 1)), ((0, 1), (1, 1)), ((1, 1), (1, .5)), ((0, .5), (1, .5)), ((.4, .5), (1, 0))], E=[((0, 0), (0, 1)), ((0, 1), (1, 1)), ((0, .5), (.8, .5)), ((0, 0), (1, 0))])
def cartello(parola, y=2.545, alto=.145, passo=.21, s=.012):   # il cartello luminoso dietro il vetro: tratti d'ambra su fondo nero, letti da davanti
    P = [dict(t='lastra', p=[davanti(a, 2.46, .035), davanti(b, 2.46, .035), davanti(b, 2.79, .035), davanti(a, 2.79, .035)], col=(10, 10, 11)) for a, b in ((0, .55), (.55, .85), (.85, 1.07))]
    for i, c in enumerate(parola):
        x0 = passo * i - passo * len(parola) / 2 + .03
        for (u0, v0), (u1, v1) in LETTERE[c]:
            a, b = (x0 + u0 * alto * .85, y + v0 * alto), (x0 + u1 * alto * .85, y + v1 * alto); dx, dy = b[0] - a[0], b[1] - a[1]; l = (dx * dx + dy * dy)**.5; ex, ey = dx / l * s, dy / l * s; nx, ny = -ey, ex
            q = [(a[0] - ex + nx, a[1] - ey + ny), (a[0] - ex - nx, a[1] - ey - ny), (b[0] + ex - nx, b[1] + ey - ny), (b[0] + ex + nx, b[1] + ey + ny)]; P.append(dict(t='lastra', lato=1, p=[(x, h, davanti(abs(x), h, .028)[2]) for x, h in q], pm=2, col=(255, 176, 60), liv='g'))
    return P
def spazzola(perno, gomito, x0, x1, y, lato): f = lambda x, h, su: davanti(x, h, -su); return [dict(t='tubo', p=[f(*perno, .030), f(*gomito, .045)], r=.012, col=NERO, lato=lato), dict(t='tubo', p=[f(x0, y, .022), f((x0 + x1) / 2, y + .02, .022), f(x1, y, .022)], r=.010, col=NERO, lato=lato)]
RIPORTI = [
    dict(t='cilindro', c=(.33, 1.86, 0), r=.017, l=2.04, lati=(5, 3, 3), via='ab', pm=8, col=(222, 172, 34), copie=[(0, 0, z) for z in (3.55, 2.35, .55, -1.65, -3.45)], liv='g'), dict(t='cilindro', c=(.33, 1.86, 3.55), r=.020, l=2.04, lati=(5, 3, 3), via='ab', pm=8, col=(222, 172, 34), copie=[(0, 0, 0), (0, 0, -3.0)], liv='v'), dict(t='tubo', p=[(.70, 1.95, 3.52), (.70, 1.95, 4.05), (.98, 1.95, 4.05)], r=.017, tappi=0, lati=(5, 3), pm=8, col=(222, 172, 34), lato=-1, liv='g'),   # i mancorrenti gialli
    dict(t='lastra', p=[(0, .885, 5.212), (0, .832, 5.212), (.66, .872, 5.196), (.66, .890, 5.196)], col=NERO, liv='l'),   # la fessura del coperchio, da lontano
    *[p for z0, z1 in ((4.15, 4.945),) for p in (*anta(z0, z1, .49, 2.70, LUCIDO, .005, .085, lato=-1, pez=2, liv='gvl'), *anta(z0 + .05, z1 - .05, .60, 2.64, VETRO, .009, .085, pm=11, lato=-1, pez=2))], dict(t='tubo', lato=-1, p=[(1.258, .95, 4.28), (1.262, 1.65, 4.28)], r=.012, col=(196, 160, 40), pez=2, liv='g'),   # a destra la porta davanti è tutta di vetro
    *anta(-1.48, -.42, .45, 2.70, LUCIDO, .005, lato=-1, liv='gvl'), *anta(-1.43, -.985, .56, 2.64, VETRO, .009, pm=12, lato=-1), *anta(-.915, -.47, .56, 2.64, VETRO, .009, pm=12, lato=-1),   # e quella in mezzo, a due ante
    dict(t='tubo', lato=-1, p=[(1.262, .95, -.89), (1.262, 1.55, -.89)], r=.012, col=(196, 160, 40), copie=[(0, 0, 0), (0, 0, -.12)], liv='g'),
    *cartello('MARE'), *spazzola((.98, 1.27), (.44, 1.44), .02, .86, 1.41, 1), *spazzola((.74, 1.27), (.16, 1.42), .0, .60, 1.44, -1),
    dict(t='scatola', x=(1.150, 1.375), y=(2.00, 2.47), z=(5.06, 5.215), smusso=.055, lungo='y', pm=1, liv='gv'), dict(t='scatola', x=(1.150, 1.375), y=(2.47, 2.585), z=(5.06, 5.215), smusso=.055, lungo='y', col=PLA, liv='gv'), dict(t='scatola', x=(1.150, 1.375), y=(2.00, 2.58), z=(5.06, 5.215), via='yY', pm=1, liv='l'),   # gli specchi a orecchio, appesi agli angoli del tetto
    dict(t='lastra', p=[(1.20, 2.04, 5.057), (1.20, 2.43, 5.057), (1.325, 2.43, 5.057), (1.325, 2.04, 5.057)], pm=22, col=(150, 162, 176)), dict(t='tubo', p=[(1.06, 2.80, 4.86), (1.19, 2.76, 5.02), (1.26, 2.58, 5.13)], r=.032, col=PLA),
    dict(t='scatola', x=(0, .72), y=(2.96, 3.082), z=(-1.75, .45), smusso=.04, lungo='z', pm=1), dict(t='scatola', x=(0, .62), y=(3.081, 3.085), z=(-1.45, .15), col=(150, 152, 154), via='y', liv='g'), dict(t='scatola', x=(0, .72), y=(2.96, 3.082), z=(-1.75, .45), via='y', pm=1, liv='l'),   # il condizionatore
    dict(t='scatola', x=(0, .30), y=(2.99, 3.055), z=(-.30, .30), smusso=.02, lungo='z', col=(206, 208, 205), copie=[(0, 0, 2.6), (0, 0, -3.4)], liv='g'),   # le botole
    dict(t='gomma', c=(.735, .48, -2.3), r=.472, l=.25, piena=1), dict(t='scatola', x=(1.236, 1.246), y=(.60, .635), z=(-.045, .045), pm=20, col=(208, 98, 20), copie=[(0, 0, z) for z in (1.45, -3.55, -4.75)], liv='g'),
    dict(t='scatola', x=(0, .86), y=(.42, 1.44), z=(-4.72, -4.70), col=(20, 20, 22), buio=.7, liv='g'), dict(t='scatola', x=(0, .42), y=(.42, 1.12), z=(-5.05, -4.72), smusso=.03, col=(84, 86, 90), buio=.8, liv='g'), dict(t='scatola', x=(.48, .76), y=(.50, 1.25), z=(-5.02, -4.72), smusso=.02, col=(112, 114, 118), buio=.8, liv='g'),   # il motore dietro lo sportello
]
TRATTI = {
    'corriera': dict(
        base=dict(y0=.34, hr=3.02),
        cintura=[(-5.2, 1.42), (4.2, 1.42), (4.9, 1.41), (5.2, 1.40)],
        fianco=[(.34, .985), (.42, .996), (.60, 1.0), (1.0, 1.0), (1.3, .994), (1.6, .984), (1.9, .972)],
        pianta=[(-5.2, .995), (-4.6, 1.0), (4.6, 1.0), (5.2, .995)], pianta_alta=[(-5.2, .995), (-4.6, 1.0), (4.6, 1.0), (5.2, .990)],
        muso=[(.34, .035), (.39, .008), (.45, 0), (.80, 0), (.92, .004), (1.10, .016), (1.24, .030), (1.285, .042), (1.31, .060), (3.2, .10)],
        muso_spigoli=[dict(p=[(0, .865), (.50, .870), (.70, .888), (.84, .920), (.95, .985), (1.04, 1.09), (1.10, 1.24)], forte=.012, su=.30, giu=.016, sfuma=(0, .06), curva=.02)],
        muso_curva=(.075, 2.4), muso_angolo=[(.34, .13), (.8, .16), (1.3, .17), (3.0, .16)],
        cofano=[(0, .90), (.02, 1.12), (.035, 1.25), (.050, 1.300), (.075, 1.318), (.11, 1.33), (.2, 1.345), (.6, 1.40)],
        cofano_bombe=-.010, nervatura=None,
        tetto=[(.03, 1.02), (.075, 1.32), (.10, 1.55), (.135, 1.95), (.175, 2.35), (.210, 2.62), (.245, 2.80), (.30, 2.90), (.40, 2.965), (.60, 3.005), (1.0, 3.02), (9.6, 3.02), (10.1, 3.01), (10.4, 2.99)],
        tetto_bombe=.045, vetro_curva=.075, viste=((3.05, 2.9), (-3.05, 2.9)), mezzo_punti=50,
        coda=[(.34, .05), (.40, .015), (.48, 0), (1.40, 0), (1.60, .006), (2.6, .05), (2.85, .07), (3.02, .11)], coda_curva=(.035, 2.4), coda_angolo=[(.4, .12), (3.0, .13)],
        smusso=[(-5.2, .12), (4.4, .12), (5.0, .12), (5.2, .13)],
        archi=(.006, .008, .008), labbro=(.014, .006), piega=dict(z=[(-5.0, .92), (5.0, .92)], forte=0, da=-4.9, a=4.6), solchi=(), fondo=.36,
        cofano_filo=dict(d=[(4.6, .125), (5.07, .125), (5.10, .130)], punti=[('t', 1.00, 5.122, .05), ('t', .85, 5.134, .08), ('t', .60, 5.145, .08), ('t', .30, 5.153, .10), ('t', 0, 5.155)], punta=5.090, angolo=('t', .85, 5.134)), cofano_chiuso=1, vetro_basso=-.020, interni=dict(sedile=(50, 72, 104), bordi=(76, 98, 128), plancia=(34, 35, 38)),
        montante=[(-5.2, .10), (4.6, .10), (4.9, .085), (5.1, .055)], angolo_vetro=1.125,
        faro=None, muso_giunto=-7, muso_fuga=(.692, -.506, .02),
        fari=[dict(q=[('d', .700, .634, .02), ('d', 1.125, .634, .02), ('d', 1.145, .822, .025), ('d', .700, .822, .025)], fondo='antracite', giu=.030, pezzo=6, pezzi=[dict(t='parabola', p=(.782, .728), r=.066, lontana=1), dict(t='parabola', p=(.927, .728), r=.066), dict(t='guida', linea=[('d', 1.018, .668), ('d', 1.018, .792)], largo=.017), dict(t='zona', linea=[('d', 1.045, .62), ('d', 1.045, .84)], lato='fuori', fondo='ambra', giu=.012)])],
        portellone=[('r', 1.08, 2.80), ('r', 1.10, 2.4), ('r', 1.10, .90)], fanale=None, fanale_giunto=2, coda_giunto=187, coda_fuga=(.04, -.48), coda_paraurti=[('r', 0, .560), ('r', 1.10, .560)], coda_sportello=[('r', 0, 1.38), ('r', .80, 1.38, .05), ('r', .80, .60, .05), ('r', 0, .60)],
        fanali=[dict(q=[('r', .945, .700, .025), ('r', 1.090, .700, .025), ('r', 1.090, 1.240, .025), ('r', .945, 1.240, .025)], pezzo=0, col=(150, 14, 20), sporge=.010, strisce=[   # la colonna: freccia in alto, posizione e freno in mezzo, retromarcia in basso
            dict(q=[('r', .955, 1.230, .015), ('r', 1.080, 1.230, .015), ('r', 1.080, 1.075, .010), ('r', .955, 1.075, .010)], col=(214, 96, 20), pm=20), dict(q=[('r', .955, .865, .010), ('r', 1.080, .865, .010), ('r', 1.080, .710, .015), ('r', .955, .710, .015)], col=(226, 222, 218), pm=0, filo=0)])],
        lunotto=[('r', 0, 2.62), ('r', 1.00, 2.62, .08), ('r', 1.03, 1.60, .08), ('r', 0, 1.60)], tetto_fine=-5.05,
        vetri=dict(sopra=[(-5.0, .24), (4.0, .24), (5.0, .24)], chiude=(-4.985, -4.955), spigolo=.030, inclina=0, barra=.036, cornice=(.016, .018), montante=.030, telaio=.014, divisori=[(2.62, .035), (1.12, .035), (-.40, .035), (-1.50, .035), (-3.00, .035), (-4.10, .035)]),
        porta=dict(y=.47, raggio=.05, arco=.045), maniglie=[(.10, 1.20)], maniglia_col=NERO, sottoporta=None,
        specchio=dict(p=(1.22, 1.83, 3.235), l=(.17, .34, .11), col=PLA, nudo=1),
        muso_ap=MUSO, targa_ant=(.505, .055),
        coda_ap=CODA, targa_post=dict(y=.73, tasca=[('r', 0, .805), ('r', .30, .805, .02), ('r', .30, .655, .02), ('r', 0, .655)], giu=.014, pezzo=8), fianco_ap=FIANCO, tergilunotto=None, antenna=None, scarico=[], sportellino=None, tergicristalli=(), riporti=RIPORTI,
        passaruota=(.62, .62), lontana=dict(piatta=True, tol=.046, vetro=[(.92, .150), (.92, .250), (.35, .160)]), guidata=dict(corda=.020, passo=1.55, muso=(.45, .56, .70, .82, .95, 1.05, 1.15, 1.23), file=(.30, .42, .54, .66, .78, .90), coda=(.45, .60, .95, 1.45, 2.0, 2.6, 2.8)), vicina=dict(corda=.062, tol=.019, passo=4.8, anelli=(.04, .17), muso=(.45, .75, 1.0, 1.2), file=(.5, .92), coda=(.5, 1.5, 2.7)),
        ruota='ferro_corriera', larga_ruota=(.28, .27), ruota_dentro=(.178, .168), luce=.055, motore='post',
        ),
}
CERCHI = {
    'ferro_corriera': dict(n=8, lati=16, mozzo=.56, dentro=.22, fuori=.36, tappo=.34, col=(200, 201, 200), lato=(60, 62, 65), bordo=(190, 192, 192), piatta=True, misure=dict(r=.48, larg=.28, quota=.56)),
}
