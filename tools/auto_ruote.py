# Ruote dei veicoli: gomma con la spalla a gradino e i solchi, bordo, canale, fondo scuro col disco del freno, razze smussate, tappo e
# bulloni. Lato sinistro (faccia verso +x), centro nell'origine. Il pezzo 1 è il metallo del cerchio (prende il colore scelto in
# officina), 0 tutto il resto, 2 la pinza.
from auto_base import *
GOMMA, ANELLO, BATTISTRADA, SOLCO, FONDO, DISCO = (24, 24, 25), (40, 40, 41), (31, 31, 32), (15, 16, 18), (16, 16, 17), (150, 153, 157)
# misure: raggio e larghezza della gomma con cui il disegno è fatto (il gioco li scala su ogni auto), quota del cerchio nella ruota, colore della pinza.
# n razze (coppia: ognuna doppia, aperta di `apre` radianti), mozzo e larghezze in quote del raggio del cerchio, col faccia, fianco delle razze.
# tasselli: gomma scolpita da fuoristrada: quanto rientrano gli intagli sul bordo (metri; solo nella guidata)
# tappo: raggio del coprimozzo in rilievo (quota del cerchio), che copre i bulloni; senza, un tappo piccolo coi bulloni a vista
# pancia: quanto le razze si allargano a metà (petali). gira: di quanti radianti il piede di ogni razza sta girato (girandola); incrocia: nelle doppie, quanto i due piedi si scavalcano (raggi). cava: quanto la faccia rientra
# fessure=dict(n, da, a, arco, largo): al posto delle razze un disco pieno bombato con n fessure curve che vanno a spirale da un raggio all'altro (quote del cerchio), lunghe `arco` gradi e larghe `largo`; col2: il colore fuori dalle fessure, cupola: quanto il mezzo sporge
# lati: quanti lati ha il giro nel modello vicino (di norma 20; con 16 una ruota passa da 246 a circa 200 triangoli, e sono quattro)
CERCHI = {
    'razze10': dict(n=10, mozzo=.27, dentro=.120, fuori=.175, col=(192, 195, 199), lato=(98, 100, 104), bordo=(196, 199, 203), misure=dict(quota=.715)),
    'razze7': dict(n=7, mozzo=.28, dentro=.16, fuori=.245, col=(188, 191, 195), lato=(92, 94, 98), bordo=(190, 193, 197), misure=dict(quota=.66)),
    'doppie5': dict(n=5, coppia=.32, mozzo=.26, dentro=.115, fuori=.150, col=(60, 62, 66), lato=(30, 31, 33), bordo=(200, 203, 207), smusso=(168, 171, 176), misure=dict(r=.32, larg=.225, quota=.755, pinza=(176, 20, 26))),
    'coppa': dict(n=14, mozzo=.52, dentro=.155, fuori=.29, col=(168, 171, 175), lato=(112, 114, 118), bordo=(164, 167, 171), piatta=True, misure=dict(quota=.66)),
    'ferro': dict(n=9, mozzo=.60, dentro=.24, fuori=.44, col=(30, 31, 33), lato=(18, 18, 19), bordo=(30, 31, 33), piatta=True, misure=dict(quota=.66)),
    'petali5': dict(n=5, lati=16, mozzo=.30, dentro=.30, fuori=.50, pancia=.13, cava=.020, tappo=.16, col=(186, 189, 193), lato=(78, 80, 84), bordo=(196, 199, 203), misure=dict(r=.345, larg=.245, quota=.74)),   # cinque petali larghi e concavi
    'raggi': dict(n=14, lati=16, coppia=.2244, incrocia=.30, mozzo=.20, dentro=.052, fuori=.040, tappo=.15, col=(196, 199, 203), lato=(96, 98, 102), bordo=(206, 209, 213), misure=dict(r=.32, larg=.18, quota=.70)),   # ventotto raggi sottili che si scavalcano
    'disco': dict(n=9, lati=16, mozzo=.66, dentro=.44, fuori=.545, gira=.16, tappo=.15, col=(150, 153, 157), lato=(40, 41, 44), bordo=(190, 193, 197), cava=.004, misure=dict(r=.345, larg=.235, quota=.75)),   # quasi pieno: nove fessure girate lungo il bordo
    'fessure3': dict(lati=16, fessure=dict(n=3, da=.67, a=.80, arco=98, largo=.105), cupola=.018, tappo=.13, col=(166, 169, 174), col2=(190, 193, 198), lato=(34, 35, 38), bordo=(198, 201, 205), misure=dict(r=.355, larg=.24, quota=.76)),   # pieno: tre fessure a spirale
}
def giro(Z, prof, n, liscia=45, dente=None, **k):   # profilo (x, raggio) attorno all'asse x; il verso va da fuori a dentro lungo il profilo. dente=(quanto, x, raggio): oltre quella x e quel raggio un punto sì e uno no sta più verso il mezzo; e uno spicchio sì e uno no è scuro (tasselli)
    a = np.arange(n) / n * 2 * math.pi; te = dente or (0, 9, 9); G = np.array([[(x - (i % 2) * te[0] * (x > te[1] and r > te[2]), r * math.sin(t), r * math.cos(t)) for i, t in enumerate(a)] for x, r in prof])
    if dente: k['col'] = np.tile(np.repeat([k['col'], SOLCO] * (n // 2), 2, 0), (len(prof) - 1, 1))
    return Z.rete(G, chiusa=True, liscia=liscia, **k)
def ruota(nome, liv, r=.31, larg=.205, quota=.66):
    D = CERCHI[nome]; Z = Zuppa(); h = larg / 2; c = r * quota; d = r - c; f = lambda t, q, x: (x, q * math.sin(t), q * math.cos(t))
    if liv == 'lontana':
        n = 8; a = np.arange(n) / n * 2 * math.pi + math.pi / n; giro(Z, [(h, r), (-h, r)], n, col=GOMMA, liscia=60)
        for q, x, col, z, m in ((r, h, GOMMA, 0, n), (c * 1.02, h + .004, tuple(int(v * .54) for v in D['bordo']), 1, 6)): p = [f(i / m * 2 * math.pi + math.pi / m, q, x) for i in range(m)]; Z.add([[p[0], p[i + 1], p[i]] for i in range(1, m - 1)], col=col, pez=z)
        return Z
    hi = liv == 'guidata'; n = 28 if hi else D.get('lati', 20); te = (D['tasselli'], h * .8, r - .004) if D.get('tasselli') else None; a = np.arange(n) / n * 2 * math.pi
    if hi:   # spalla: dal cerchio, un gradino con l'anello più chiaro, la pancia, il bordo del battistrada; poi le costole e i quattro solchi
        F = [(h * .80, c), (h * .93, c + d * .20), (h * .985, c + d * .36), (h * .955, c + d * .40), (h * .965, c + d * .52), (h * 1.0, c + d * .56), (h * .97, c + d * .80), (h * .84, r - .003)]
        for i, col in ((0, GOMMA), (1, GOMMA), (2, SOLCO), (3, ANELLO), (4, SOLCO), (5, GOMMA), (6, GOMMA)): giro(Z, F[i:i + 2], n, col=col, liscia=60 if not te or i < 6 else 25, dente=te if i == 6 else None)
        k = [.84, .60, .52, .22, .14, -.14, -.22, -.52, -.60, -.84]
        for i in range(9): giro(Z, [(h * k[i], r - (.003 if i in (0, 8) else 0)), (h * k[i + 1], r - (.003 if i in (0, 8) else 0))], n, col=SOLCO if i % 2 else BATTISTRADA, dente=te if i == 0 else None)
        p = [f(t, r - .003, -h * .84) for t in a]; Z.add([[p[0], p[i], p[i + 1]] for i in range(1, n - 1)], col=GOMMA)   # di dietro è chiusa e piatta: non si vede mai per intero
    else: giro(Z, [(h * .84, c), (h * .98, c + d * .55), (h * .80, r - .003), (-h * .84, r - .003)], n, col=GOMMA, liscia=60)
    xb = h * .86; fondo = h * .15
    if hi: giro(Z, [(fondo, c * .87), (h * .72, c * .925), (xb, c * .945), (xb, c * .985), (h * .80, c + .001)], n, col=D['bordo'], pez=1, liscia=50)
    else: giro(Z, [(fondo, c * .90), (xb, c * .94), (h * .84, c * 1.001)], n, col=D['bordo'], pez=1, buio=.85)
    if hi:
        giro(Z, [(fondo, c * .60), (fondo, c * .87)], n, col=FONDO); giro(Z, [(fondo + .012, c * .2), (fondo + .012, c * .64)], 20, col=DISCO)
    else: p = [f(t, c * .90, fondo) for t in a]; Z.add([[p[0], p[i + 1], p[i]] for i in range(1, n - 1)], col=FONDO)
    if 'fessure' in D: return pieno(Z, D, c, xb - .010, hi)
    # razze: faccia un po' concava, bordi smussati, fianchi scuri
    xf = xb - .010; cav = 0 if D.get('piatta') else D.get('cava', .010); W0, W1 = D['dentro'] * c, D['fuori'] * c; pan = D.get('pancia', 0) * c; k = [0, .25, .5, .75, 1] if hi and pan else [0, .5, 1] if hi and not D.get('piatta') and 'incrocia' not in D or pan else [0, 1]; L = []; sm = hi and not D.get('piatta') and 'incrocia' not in D   # i raggi sottili non hanno smusso
    for i in range(D['n']): t = i / D['n'] * 2 * math.pi + math.pi / 2; L += [(t - D['coppia'] / 2, -1), (t + D['coppia'] / 2, 1)] if 'coppia' in D else [(t, 0)]
    for t, sp in L:
        R0, R1 = D['mozzo'] * c * .8, c * .95; F = []; E = []; B = []
        t0 = t - sp * D.get('coppia', 0) * .28 if 'incrocia' not in D else t - sp * D['incrocia']; t0 -= D.get('gira', 0); sp = sp or D.get('gira', 0)
        for u in k:
            q = R0 + (R1 - R0) * u; w = W0 + (W1 - W0) * u + pan * math.sin(math.pi * u); tt = t0 + (t - t0) * u if sp else t; x = xf - cav * math.sin(math.pi * u) - .004 * (1 - u); A, C = np.array(f(tt, q, x)), np.array((0, math.cos(tt), -math.sin(tt)))
            F.append([A + C * w * (.34 if sm else .5), A - C * w * (.34 if sm else .5)]); E.append([A + C * w * .5 - [.0055, 0, 0], A - C * w * .5 - [.0055, 0, 0]]); B.append([A + C * w * .44 - [.026, 0, 0], A - C * w * .44 - [.026, 0, 0]])
        F, E, B = np.array(F), np.array(E), np.array(B); Z.rete(F[:, ::-1], col=D['col'], pez=1, liscia=60); fi = dict(col=D['lato'], pez=1 if 'coppia' not in D else 0, liscia=20)
        if sm:
            for g in (np.stack([E[:, 1], F[:, 1]], 1), np.stack([F[:, 0], E[:, 0]], 1)): Z.rete(g, col=D.get('smusso', D['col']), pez=1, liscia=20)
            Z.rete(np.stack([B[:, 1], E[:, 1]], 1), **fi); Z.rete(np.stack([E[:, 0], B[:, 0]], 1), **fi)
        elif hi: Z.rete(np.stack([B[:, 1], F[:, 1]], 1), **fi); Z.rete(np.stack([F[:, 0], B[:, 0]], 1), **fi)
    # mozzo: un disco un po' bombato, cinque bulloni scuri, il tappo chiuso e liscio
    def disco(q, x0, x1, m, col, pez=1, g=0): p = [f(i / m * 2 * math.pi + g, q, x0) for i in range(m)]; o = (x1, 0, 0); T = [[o, p[(i + 1) % m], p[i]] for i in range(m)]; Z.add(T, ammorbidisci(T, 50), col=col, pez=pez)
    q = D['mozzo'] * c; disco(q, xf - .004, xf + (.004 if hi else .003), 20 if hi else 8, D['col'])
    if 'tappo' in D: t = c * D['tappo']; col = tuple(int(v * .93) for v in D['col']); giro(Z, [(xf + .014, t * .82), (xf + .010, t), (xf - .004, t)][::1 if hi else 2], 20 if hi else 8, col=col, pez=1, liscia=50); disco(t * .82, xf + .014, xf + .016, 20 if hi else 8, col)
    elif hi:
        ch = sum(D['col']) > 300; m = 14; giro(Z, [(xf + .0095, c * .105), (xf + .002, c * .125)], m, col=D['col'], pez=1); disco(c * .105, xf + .0095, xf + .0125, m, tuple(int(v * .86) for v in D['col']) if ch else (84, 86, 90))
        for i in range(5):
            t = i / 5 * 2 * math.pi + math.pi / 2 + math.pi / 5; o = np.array(f(t, c * .195, 0)); m = 6; p = [o + np.array(f(j / m * 2 * math.pi, .0085, xf + .006)) for j in range(m)]; Z.add([[p[0], p[j + 1], p[j]] for j in range(1, m - 1)], col=(52, 53, 56) if ch else (120, 123, 127))
    return Z
def pieno(Z, D, c, xf, hi):   # disco con le fessure: tre corone (fino al filo di dentro, fra i due fili, fuori), che la fessura interrompe; le sue pareti scendono scure
    q = D['fessure']; n, m, cu = q['n'], 11 if hi else 4, D.get('cupola', .012); ar = math.radians(q['arco']); pa = 2 * math.pi / n; u = np.linspace(0, 1, m + 1); g = 1 if hi else 0; T, A, B, F = [], [], [], []
    for i in range(n):
        rc = q['da'] + (q['a'] - q['da']) * u; w = q['largo'] / 2 * np.sin(math.pi * u)**.55; T += list(math.pi / 2 - i * pa - ar * u); A += list(rc - w); B += list(rc + w); F += [True] * m + [False]
        if g: v = (pa - ar) / 2; T.append(math.pi / 2 - i * pa - ar - v); r = (q['a'] + q['da']) / 2; A.append(r); B.append(r); F.append(False)
    T = np.array(T)[::-1]; A, B = np.array(A)[::-1], np.array(B)[::-1]; F = np.array(F[::-1][1:] + F[::-1][:1]); N = len(T)   # F[i]: fra i e i + 1 c'è fessura
    P = lambda r, giu=0.: np.stack([xf + cu * (1 - (r + 0 * T)**2) - giu, c * r * np.sin(T), c * r * np.cos(T)], 1); t = D.get('tappo', .13); L = lambda a, b, col, **k: Z.rete(np.array([a, b]), chiusa=True, liscia=60, col=col, **{'pez': 1, **k})
    c1, c2 = D['col'], D.get('col2', D['col']); L(P(t), P(A), c1); L(P(B), P(.975), c2)
    for i in range(N):
        j = (i + 1) % N
        if not F[i]: Z.rete(np.array([P(A), P(B)])[:, [i, j]], col=c1, pez=1, liscia=60); continue
        if hi: a0, a1, b0, b1 = P(A), P(A, .022), P(B), P(B, .022); Z.rete(np.array([a0, a1])[:, [i, j]], col=D['lato'], liscia=30); Z.rete(np.array([b1, b0])[:, [i, j]], col=D['lato'], liscia=30)
    if hi: giro(Z, [(xf + cu + .006, c * t * .80), (xf + cu + .004, c * t * .97), (xf + cu - .003, c * t)], 20, col=tuple(int(v * .9) for v in c1), pez=1, liscia=50)
    k, r, x = (20, t * .80, xf + cu + .006) if hi else (N, t, xf + cu * (1 - t * t)); p = [(x, c * r * math.sin(a), c * r * math.cos(a)) for a in (np.arange(20) / 20 * 2 * math.pi if hi else T)]; Z.add([[p[0], p[i + 1], p[i]] for i in range(1, k - 1)], np.broadcast_to((1., 0, 0), (k - 2, 3, 3)), col=tuple(int(v * .9) for v in c1), pez=1)
    return Z
def pinza(r=.31, larg=.205, quota=.66, col=(74, 76, 80)):   # la pinza del freno, davanti e in alto: sta ferma
    Z = Zuppa(); c = r * quota; x0, x1 = larg * .075 + .016, larg * .075 + .044; a = np.linspace(.35, 1.25, 5); G = [[(x, q * math.sin(t), q * math.cos(t)) for x, q in ((x0, c * .72), (x1, c * .70), (x1, c * .42), (x0, c * .40))] for t in a]
    Z.rete(G, liscia=30, col=col, pez=2)
    for g, s in ((G[0], 1), (G[-1], -1)): Z.add([[g[0], g[1], g[2]], [g[0], g[2], g[3]]] if s < 0 else [[g[2], g[1], g[0]], [g[3], g[2], g[0]]], col=col, pez=2)
    return Z
