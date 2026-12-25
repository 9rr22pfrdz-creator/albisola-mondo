# Scocca `furgone`: parete alta, muso cortissimo che continua il vetro, metà di sotto tutta paraurti scuro in fuori. Mulo, Mulo Lungo (stessa testa e stessa coda, più lungo e col tetto alto) e Ambulanza.
# Le tre sono lunghe e alte in modo diverso e le z si contano dal mezzo dell'auto: la tabella è una funzione delle misure, con a(d) = d metri dietro la punta del muso e r(e) = e metri davanti alla coda.
# Una porta per lato a cerniera (van): la scorrevole è disegnata nel fianco. Misure uguali a js/vehicles.js (SHAPES), tratti descritti in tools/auto.py.
from auto_tinte import *
GREZZO, LAMIERA = (44, 45, 48), (112, 114, 118)   # plastica non verniciata; acciaio verniciato di grigio
ARANCIO, GIALLO, SATINATO = (232, 100, 27), (232, 190, 40), (176, 186, 190)   # la livrea del soccorso, i vetri opachi
SHAPES = {
    'furgone': dict(L=4.98, W=.985, hh=1.1, hb=1.18, hr=2.1, dA=.62, dB=1.42, eC=.08, eD=.06, yD=1.18, fa=.92, ra=1.01, wr=.345, y0=.19, tw=.9, nose=.18, tail=.05, bz=.57, zf=1.55, van=True, panel=True, cap=True),
}
SHAPES['mulo_l'] = {**SHAPES['furgone'], 'L': 5.8, 'ra': 1.13, 'hr': 2.5, 'bz': .98, 'zf': 1.96}
SHAPES['ambulanza'] = {**SHAPES['furgone'], 'L': 5.3, 'ra': 1.13, 'hr': 2.3, 'bz': .73, 'zf': 1.71, 'bar': True}
STAMPO = dict(pm=1, col=BIANCO, giu=.016, mpm=1, muro=BIANCO)   # lamiera appena scavata, dello stesso colore

TETTI = {   # d, y: il parabrezza è lo stesso; il tetto rialzato continua la salita e si stende più indietro
    2.1: [(.45, 1.045), (.62, 1.205), (.85, 1.465), (1.10, 1.735), (1.30, 1.915), (1.45, 2.005), (1.62, 2.055), (1.90, 2.085), (2.4, 2.099), (3.2, 2.10)],
    2.3: [(.45, 1.045), (.62, 1.205), (.85, 1.465), (1.10, 1.735), (1.30, 1.920), (1.45, 2.030), (1.62, 2.120), (1.90, 2.215), (2.25, 2.275), (2.7, 2.298), (3.3, 2.30)],
    2.5: [(.45, 1.045), (.62, 1.205), (.85, 1.465), (1.10, 1.735), (1.30, 1.925), (1.45, 2.045), (1.70, 2.200), (2.0, 2.345), (2.35, 2.445), (2.8, 2.490), (3.4, 2.50)],
}
def su(punti, x):   # il valore di una spezzata in x
    for (a, u), (b, v) in zip(punti, punti[1:]):
        if a <= x <= b: return u + (v - u) * (x - a) / (b - a)
    return punti[0][1] if x < punti[0][0] else punti[-1][1]

def tratti(P):
    F, H = P['L'] / 2, P['hr']; a = lambda d: round(F - d, 3); r = lambda e: round(e - F, 3); bz, zc = P['bz'], round(P['bz'] - 1.27, 3); T = TETTI[H]; h = H - 2.1   # zc: dove finisce la porta scorrevole
    alto = lambda d, e: (a(d), round(e + su(T, d) - su(TETTI[2.1], d), 3)); w = lambda x: round(x - .10 * h, 3)   # il filo alto del vetro resta dov'è anche col tetto rialzato; in alto la coda si stringe
    riquadro = lambda z1, z0, y0=1.265, y1=1.865: dict(q=[('f', z1, y0, .05), ('f', z0, y0, .05), ('f', z0 + .01, y1 - .012, .06), ('f', z1 - .01, y1, .06)], vicina=1, **STAMPO)
    listello = lambda z1, z0, y0=.455, y1=.590: dict(q=[('f', z1, y0, .014), ('f', z0, y0, .014), ('f', z0, y1, .014), ('f', z1, y1, .014)], col=GREZZO, giu=-.012, vicina=1)
    maniglia = lambda z, y=1.055: dict(q=[('f', z - .024, y - .088, .02), ('f', z + .024, y - .088, .02), ('f', z + .024, y + .088, .02), ('f', z - .024, y + .088, .02)], col=NERO, giu=.012, vicina=1)
    n = round((zc - r(.17)) / .85); passo = (zc - .04 - r(.14)) / n   # quanti riquadri dietro la scorrevole
    return dict(
        base=dict(y0=.19, hr=H),
        cintura=[(-F, 1.180), (bz - .3, 1.180), (a(1.72), 1.176), (a(1.42), 1.140), (a(1.20), 1.085), (a(.95), 1.060), (F, 1.0)],
        fianco=[(.13, .905), (.18, .935), (.22, .953), (.28, .966), (.36, .975), (.46, .984), (.58, .993), (.70, .998), (.80, 1.0), (.88, .998), (.94, .993), (1.0, .985), (1.06, .977), (1.2, .960), (1.35, .942), (1.47, .926), (1.6, .904), (1.75, .872), (1.91, .835), (2.05, .80)],
        pianta=[(-F, .975), (r(.4), .994), (r(.9), 1.0), (a(1.6), 1.0), (a(1.1), .994), (a(.7), .982), (a(.3), .955), (F, .915)],
        pianta_alta=[(-F, .980), (r(.4), .992), (r(1.2), 1.0), (a(2.2), 1.0), (a(1.7), .990), (a(1.2), .955), (a(.7), .90)],
        # il muso: la faccia pende all'indietro, il paraurti le sta davanti sei centimetri con un gradino netto che sale agli angoli, sotto i fari
        muso=[(.16, .130), (.20, .085), (.25, .048), (.32, .024), (.40, .014), (.50, .022), (.60, .036), (.70, .052), (.77, .064), (.82, .078), (.88, .097), (.95, .126), (1.02, .172), (1.10, .25)],
        # larga e piatta in mezzo, poi gli angoli tagliati a tre quarti
        muso_curva=(.012, 2), muso_pianta=[(.20, [(0, 0, .14), (.60, .024, .012), (.93, .235)]), (.50, [(0, 0, .14), (.655, .028, .012), (.93, .220)]), (.78, [(0, 0, .14), (.62, .030, .022), (.93, .215)]), (1.0, [(0, 0, .14), (.52, .020, .12), (.93, .170)])],
        muso_angolo=[(.2, .10), (.55, .11), (.75, .16), (.88, .22), (1.0, .26)],
        muso_spigoli=[dict(p=[(0, .765), (.34, .768), (.52, .790), (.70, .845), (.90, .880)], forte=.060, su=.020, giu=.38, pieno=1, sfuma=(0, .18), curva=.04)],
        cofano=[(0, .80), (.05, .870), (.10, .925), (.17, .985), (.26, 1.040), (.40, 1.110), (.55, 1.175), (.62, 1.205), (1.0, 1.36)],
        cofano_bombe=.060, nervatura=dict(davanti=.50, dietro=.62, alta=.014),
        tetto=[*T, (F * 2 - .8, H), (F * 2 - .3, H - .008), (F * 2, H - .025)],
        tetto_bombe=.040, vetro_curva=.19,
        coda=[(.16, .115), (.20, .060), (.25, .022), (.32, .004), (.40, 0), (.50, 0), (.58, .030), (.75, .036), (1.0, .044), (1.3, .054), (1.6, .066), (H - .25, .080), (H - .13, .098), (H - .06, .130), (H, .20)],
        coda_piega=dict(y=.520, alto=.022, fondo=.020), coda_curva=.031, coda_angolo=[(.2, .12), (.6, .10), (1.2, .085), (H - .2, .08)],
        smusso=[(-F, .060), (r(1.2), .085), (0, .095), (a(1.8), .090), (a(1.3), .080), (a(.9), .085), (a(.5), .115), (F, .13)],
        archi=(.014, .020, .020), labbro=(.016, .007),
        piega=dict(z=[(r(.1), 1.215), (bz, 1.215), (a(1.0), 1.10)], forte=.008, da=r(.14), a=bz + .05),
        solchi=(),
        fondo=.215, mezzo_punti=70,
        cofano_filo=dict(d=[(a(1.0), .085), (a(.70), .092), (a(.52), .105)], punti=[('t', .72, a(.465), .06), ('t', .60, a(.375), .08), ('t', .47, a(.215), .06), ('t', .40, a(.120), .05), ('t', .2, a(.095), .2), ('t', 0, a(.092))], punta=a(.52), angolo=('t', .40, a(.120))),
        montante=[(-F, .078), (bz, .078), (a(1.42), .070), (a(1.0), .060), (F, .056)],
        # un rettangolo morbido coricato, sull'angolo, subito sopra il gradino: due parabole affiancate e in basso la fascia arancio
        faro=None, muso_giunto=50, muso_fuga=(.012, 0, .024),
        fari=[dict(q=[('d', .515, .840, .04), ('d', .530, 1.005, .06), ('d', .68, 1.062, .10), ('d', .81, 1.078, .06), ('f', a(.445), 1.020, .06), ('f', a(.300), .925, .05), ('d', .72, .880, .10)], fondo='cromo', giu=.036, pezzi=[
            dict(t='parabola', p=(.618, .955), r=.060), dict(t='parabola', p=(.757, .996), r=.057),
            dict(t='zona', linea=[('d', .49, .864), ('d', .60, .880), ('d', .74, .916), ('d', .87, .972)], lato='giu', fondo='ambra', giu=.014)])],
        portellone=[('r', w(.815), H - .20, .05), ('r', .822, 1.310)], portellone_giu=[('r', .824, .95, .10), ('r', .822, .62, .05), ('r', .790, .575, .03), ('r', 0, .572)],
        # una colonna accanto ai battenti, più larga a metà: tre vetri in piedi
        fanale=[('r', .824, 1.05, .01), ('r', .826, .830, .02), ('f', r(.10), .795, .03), ('f', r(.170), .830, .04), ('f', r(.200), 1.10, .10), ('f', r(.135), 1.295, .03)], fanale_giunto=2, coda_giunto=138, coda_fuga=(.030, -.230),
        fanale_dentro=dict(col=(120, 10, 15), sporge=.012, strisce=[
            dict(q=[('r', .842, 1.275, .01), ('f', r(.140), 1.270, .01), ('f', r(.176), 1.115, .01), ('r', .842, 1.115, .01)], col=(214, 26, 32)),
            dict(q=[('r', .842, 1.095, .01), ('f', r(.178), 1.095, .01), ('f', r(.170), .995, .01), ('r', .842, .995, .01)], col=(204, 88, 18), pm=20),
            dict(q=[('r', .842, .975, .01), ('f', r(.166), .975, .01), ('f', r(.150), .885, .01), ('r', .842, .885, .01)], col=(226, 222, 218), pm=0)]),
        portellone_fuga=1, battenti=1, tetto_fine=r(.126),
        vetri=dict(sopra=[(-F, .24 + h), (bz - .3, .22 + h), alto(1.92, .22), alto(1.72, .15), alto(1.45, .085), alto(1.0, .062)], chiude=(r(.35), r(.33)), davanti=a(1.0), cornice=(.013, .015), montante=.050, telaio=.020, specchio=a(1.30), inclina=.12, barra=.040),
        porta=dict(y=.355, raggio=.06, arco=.045), maniglie=[maniglia(bz + .085)],
        sottoporta=(.255, .255),
        specchio=dict(p=(1.066, 1.33, a(1.10)), l=(.188, .330, .165), col=PLAST),
        muso_ap=[
            dict(q=[('d', 0, .786), ('d', .34, .789, .06), ('d', .52, .811, .06), ('d', .70, .866, .08), ('f', a(.25), .888, .06), ('f', a(.42), .806), ('f', a(.80), .67), ('f', a(.80), .10), ('d', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, .722), ('d', .36, .728, .03), ('d', .44, .742, .012), ('d', .425, .692, .012), ('d', .34, .672, .03), ('d', 0, .664)], col=NERO, giu=.026, ombra=.5, stecche=[(.694, .010)], scol=(70, 72, 76)),   # la mascherina ridotta a una feritoia, col suo sorriso piatto
            dict(q=[('d', 0, .412), ('d', .50, .412, .03), ('d', .555, .300, .04), ('d', 0, .290)], col=NERO, giu=.030, ombra=.8, stecche=[(.330, .013), (.370, .013)], scol=(62, 64, 68)),
            dict(q=[('d', .690, .610, .02), ('d', .860, .655, .02), ('d', .872, .530, .03), ('d', .735, .465, .03)], col=NERO, giu=.026, ombra=.6, stecche=[(.545, .012), (.590, .012)], scol=(62, 64, 68)),
        ], targa_ant=(.520, .055),
        coda_ap=[dict(q=[('r', 0, .545), ('r', .72, .545, .04), ('f', r(.10), .556), ('f', r(.20), .574), ('f', r(.57), .598), ('f', r(.80), .612), ('f', r(.80), .10), ('r', 0, .14)], col=GREZZO, lontana=1),
            dict(aste=[(0, .012, .575, H - .115)], col=FUGA, giu=.004),   # i due battenti: il taglio, i riquadri stampati, le cerniere, le maniglie in piedi
            dict(q=[('r', .080, H - .24, .05), ('r', w(.690), H - .255, .06), ('r', .700, 1.240, .05), ('r', .080, 1.240, .05)], vicina=1, **STAMPO),
            dict(q=[('r', .080, .980, .04), ('r', .700, .980, .04), ('r', .700, .670, .04), ('r', .080, .670, .04)], solo='minuti', **STAMPO),
            *[dict(q=[('r', x - .055, y + .026, .010), ('r', x + .065, y + .026, .010), ('r', x + .065, y - .026, .010), ('r', x - .055, y - .026, .010)], col=GREZZO, giu=-.016, vicina=1) for x, y in ((w(.815), H - .38), (.815, 1.380), (.815, .700))],
            dict(q=[('r', .036, 1.200, .012), ('r', .084, 1.200, .012), ('r', .084, 1.030, .012), ('r', .036, 1.030, .012)], col=NERO, giu=.012, vicina=1),
            dict(q=[('r', .60, .470, .01), ('r', .74, .470, .01), ('r', .74, .428, .01), ('r', .60, .428, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1)],
        targa_post=dict(y=.445, tasca=[('r', 0, .505), ('r', .275, .505, .02), ('r', .285, .385, .02), ('r', 0, .385)], pm=0, col=GREZZO),
        fianco_ap=[   # la scorrevole (taglio dietro, sopra e sotto, rotaia, maniglia in piedi), i riquadri stampati, la fascia di gomma
            dict(aste=[('f', zc, .010, .363, 1.945)], col=FUGA, giu=.004), dict(q=[('f', bz, 1.955, 0), ('f', zc - .005, 1.950, 0), ('f', zc - .005, 1.942, 0), ('f', bz, 1.947, 0)], col=FUGA, giu=.004, solo='minuti'),
            dict(q=[('f', bz, .363, 0), ('f', zc - .005, .363, 0), ('f', zc - .005, .355, 0), ('f', bz, .355, 0)], col=FUGA, giu=.004, solo='minuti'),
            dict(q=[('f', zc - .005, 1.024, 0), ('f', r(.30), 1.024, .010), ('f', r(.30), .996, .010), ('f', zc - .005, .996, 0)], col=NERO, giu=.012, ombra=.6),
            dict(q=[('f', zc, 1.028), ('f', r(.36), 1.028), ('f', r(.36), .992), ('f', zc, .992)], col=NERO, solo='lontana', lontana=1),
            maniglia(bz - .095), riquadro(bz - .10, zc + .07), *[riquadro(round(zc - .04 - passo * i - .03, 3), round(zc - .04 - passo * (i + 1) + .03, 3)) for i in range(n)], listello(bz - .03, zc + .03), listello(zc - .03, r(P['ra'] + .47))],
        sportellino=(a(1.66), .80, .062),
        ruota='ferro_furgone', larga_ruota=.215, ruota_dentro=.115, luce=.050,
        # sopra la cintura e in coda c'è lamiera e non vetro: file di punti anche lì, senza i riflessi si spezzano
        guidata=dict(muso=(.25, .31, .38, .46, .54, .62, .70, .90, .97), file=(.26, .34, .46, .60, .78, .95, 1.12, 1.30, 1.48, *([1.66] if h > .1 else [])), coda=(.25, .32, .42, .60, .72, .85, 1.0, 1.15, 1.35, 1.55, 1.75, 1.90, *([2.1] if h > .1 else []), *([2.3] if h > .3 else []))),
        vicina=dict(file=(.38, .60, .94, 1.20, 1.42), coda=(.28, .42, .60, .80, 1.05, 1.35, 1.70)), lontana=dict(liscia=.03, corda=.06, tol=.033, passo=5, file=(1.45,)),
    )
TRATTI = {k: tratti(P) for k, P in SHAPES.items()}

def lungo(T, P):   # Mulo Lungo: fari e paraurti dell'ultimo aggiornamento, archi scuri, il filo del tetto rialzato
    F = P['L'] / 2; a = lambda d: round(F - d, 3); r = lambda e: round(e - F, 3); f = T['fari'][0]
    return variante(T, guidata={**T['guidata'], 'passo': 1.9}, lontana={**T['lontana'], 'file': (1.72,)}, spigoli=[dict(z=[(r(.2), 2.02), (a(2.0), 2.02)], forte=.010, su=.10, giu=.05, da=r(.14), a=a(1.75), sfuma=.3)],
        fari=[{**f, 'fondo': 'fumo', 'pezzi': [
            dict(t='cubi', linea=[('d', .575, .950), ('d', .69, .982), ('d', .82, 1.018)], n=3, lato=(.062, .058), luce='led', giu=.018, lontana=1),
            dict(t='zona', linea=[('d', .49, .864), ('d', .60, .880), ('d', .74, .916), ('d', .87, .972)], lato='giu', fondo='ambra', giu=.014)]}],
        muso_ap=[*T['muso_ap'], dict(q=[('d', .64, .738, .010), ('d', .80, .770, .010), ('d', .80, .748, .010), ('d', .64, .716, .010)], pm=2, col=(228, 239, 255), giu=.006, solo='fuga', muro=(90, 92, 96))])   # il trattino di luce, staccato sotto il faro
TRATTI['mulo_l'] = lungo(TRATTI['mulo_l'], SHAPES['mulo_l'])

def soccorso(T, P):   # Ambulanza: la banda arancione da coda a muso, sotto gli scacchi rifrangenti, vetri dietro opachi a metà, lampeggianti. In coda le stesse quote delle porte aperte di js/rescue.js
    F = P['L'] / 2; a = lambda d: round(F - d, 3); r = lambda e: round(e - F, 3); bz, zc = P['bz'], round(P['bz'] - 1.27, 3); q4 = lambda t, u1, u0, y0, y1, R=0: [(t, u1, y0, R), (t, u0, y0, R), (t, u0, y1, R), (t, u1, y1, R)]
    tende = lambda t, u1, u0, y0, y1: [dict(q=q4(t, u1, u0, y0, y1, .05), col=LUCIDO, giu=.004, vicina=1), dict(q=q4(t, u1 - .02 * (u1 > u0) + .02 * (u1 < u0), u0 + .02 * (u1 > u0) - .02 * (u1 < u0), y0 + .02, (y0 + y1) / 2 + .03, .03), col=SATINATO, vicina=1)]   # il vetro scuro, e la metà di sotto satinata
    tieni = [q for q in T['fianco_ap'] if 'mpm' not in q and q.get('col') != GREZZO and q.get('solo') != 'lontana']
    return variante(T, guidata={**T['guidata'], 'passo': 1.9, 'tol': .0045}, vicina={**T['vicina'], 'tol': .020}, lontana={**T['lontana'], 'tol': .060, 'file': (1.60,)}, barra_luci=dict(z=a(2.18), x=.62, alta=.085, lunga=.26, luce=.012, mezzo=.12),
        fianco_ap=[dict(q=[('f', a(.52), .885, 0), ('f', r(.215), .860, 0), ('f', r(.215), 1.040, 0), ('f', a(.42), 1.020, 0)], col=ARANCIO, vicina=1, lontana=1),
            dict(q=q4('f', bz - .02, r(P['ra'] + .47), .505, .640), col=ARANCIO, vicina=1),
            *[dict(q=[('f', bz - .02 - .20 * i, .505), ('f', bz - .12 - .20 * i, .505), ('f', bz - .05 - .20 * i, .640), ('f', bz + .05 - .20 * i, .640)], col=GIALLO, solo='fuga') for i in range(1, 10)],
            *tende('f', bz - .14, zc + .10, 1.30, 1.84), *tende('f', zc - .12, zc - 1.05, 1.30, 1.84), dict(q=q4('f', bz - .14, zc - 1.05, 1.36, 1.82), col=(46, 48, 52), solo='lontana', lontana=1), *tieni],
        coda_ap=[T['coda_ap'][0], dict(q=[('r', 0, .860), ('r', .815, .860), ('r', .815, 1.040), ('r', 0, 1.040)], col=ARANCIO, vicina=1, lontana=1), dict(q=[('r', 0, .600), ('r', .80, .600), ('r', .80, .750), ('r', 0, .750)], col=(200, 30, 34), vicina=1),
            *[dict(q=[('r', .02 + .18 * i, .600), ('r', .11 + .18 * i, .600), ('r', .17 + .18 * i, .750), ('r', .08 + .18 * i, .750)], col=GIALLO, solo='fuga') for i in range(4)],
            T['coda_ap'][1], *tende('r', .10, .68, 1.47, 2.05), dict(q=q4('r', 0, .68, 1.55, 2.03), col=(46, 48, 52), solo='lontana', lontana=1), *T['coda_ap'][4:]])
TRATTI['ambulanza'] = soccorso(TRATTI['ambulanza'], SHAPES['ambulanza'])
CERCHI = {
    'ferro_furgone': dict(n=8, lati=16, mozzo=.62, dentro=.32, fuori=.46, tappo=.27, col=(98, 100, 104), lato=(34, 35, 38), bordo=(116, 118, 122), piatta=True, misure=dict(r=.345, larg=.215, quota=.57)),   # acciaio grigio, otto fori, coppetta in mezzo
}
