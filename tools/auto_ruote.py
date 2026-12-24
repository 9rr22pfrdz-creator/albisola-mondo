# Ruote dei veicoli: gomma con la spalla tonda, bordo, canale, fondo scuro col disco del freno, razze. Lato sinistro (faccia verso +x),
# centro nell'origine. Il pezzo 1 è il metallo del cerchio (prende il colore scelto in officina), 0 tutto il resto, 2 la pinza.
from auto_base import *
GOMMA, FONDO, DISCO = (24, 24, 25), (16, 16, 17), (146, 149, 153)
# n razze (coppia: ognuna doppia, aperta di `apre` radianti), mozzo e larghezze in quote del raggio del cerchio, col faccia, fianco delle razze
CERCHI = {
    'razze10': dict(n=10, mozzo=.27, dentro=.105, fuori=.150, col=(186, 189, 193), lato=(92, 94, 98), bordo=(180, 183, 187)),
    'razze7': dict(n=7, mozzo=.28, dentro=.15, fuori=.235, col=(182, 185, 189), lato=(88, 90, 94), bordo=(176, 179, 183)),
    'doppie5': dict(n=5, coppia=.30, mozzo=.26, dentro=.10, fuori=.135, col=(178, 181, 186), lato=(24, 25, 27), bordo=(40, 41, 44)),
    'coppa': dict(n=14, mozzo=.52, dentro=.155, fuori=.29, col=(164, 167, 171), lato=(112, 114, 118), bordo=(158, 161, 165), piatta=True),
    'ferro': dict(n=9, mozzo=.60, dentro=.24, fuori=.44, col=(30, 31, 33), lato=(18, 18, 19), bordo=(30, 31, 33), piatta=True),
}
def giro(Z, prof, n, liscia=45, **k):   # profilo (x, raggio) attorno all'asse x; il verso va da fuori a dentro lungo il profilo
    a = np.arange(n) / n * 2 * math.pi; G = np.array([[(x, r * math.sin(t), r * math.cos(t)) for t in a] for x, r in prof]); return Z.rete(G, chiusa=True, liscia=liscia, **k)
def ruota(nome, liv, r=.31, larg=.205, quota=.66):
    D = CERCHI[nome]; Z = Zuppa(); h = larg / 2; c = r * quota; f = lambda t, q, x: (x, q * math.sin(t), q * math.cos(t))
    if liv == 'lontana':
        n = 8; a = np.arange(n) / n * 2 * math.pi + math.pi / n; giro(Z, [(h, r), (-h, r)], n, col=GOMMA, liscia=60)
        for q, x, col, z, m in ((r, h, GOMMA, 0, n), (c * 1.02, h + .004, tuple(int(v * .54) for v in D['col']), 1, 6)): p = [f(i / m * 2 * math.pi + math.pi / m, q, x) for i in range(m)]; Z.add([[p[0], p[i + 1], p[i]] for i in range(1, m - 1)], col=col, pez=z)
        return Z
    hi = liv == 'guidata'; n = 24 if hi else 14
    if hi: giro(Z, [(h * .80, c), (h * 1.0, c + (r - c) * .45), (h * .84, r - .003), (-h * .84, r - .003)], n, col=GOMMA, liscia=62); p = [f(i / n * 2 * math.pi, r - .003, -h * .84) for i in range(n)]; Z.add([[p[0], p[i], p[i + 1]] for i in range(1, n - 1)], col=GOMMA)   # di dietro è chiusa e piatta: non si vede mai per intero
    else: giro(Z, [(h * .84, c), (h * .96, r - .022), (h * .62, r), (-h * .9, r - .004)], n, col=GOMMA, liscia=60)
    xb = h * .84; fondo = h * .15
    if hi: giro(Z, [(fondo, c * .90), (xb, c * .955), (h * .80, c + .001)], n, col=D['bordo'], pez=1, liscia=40)
    else: giro(Z, [(fondo, c * .90), (xb, c * 1.001)], n, col=D['bordo'], pez=1, buio=.6)
    a = np.arange(n) / n * 2 * math.pi; m = 1 if not hi else 2
    if hi:
        giro(Z, [(fondo, c * .64), (fondo, c * .90)], n, col=FONDO); giro(Z, [(fondo + .012, c * .2), (fondo + .012, c * .64)], 16, col=DISCO)
    else: p = [f(t, c * .90, fondo) for t in a]; Z.add([[p[0], p[i + 1], p[i]] for i in range(1, n - 1)], col=FONDO)
    # razze: faccia un po' concava, fianchi scuri
    xf = xb - .006; cav = 0 if D.get('piatta') else .010; W0, W1 = D['dentro'] * c, D['fuori'] * c; k = [0, .5, 1] if hi and not D.get('piatta') else [0, 1]; L = []
    for i in range(D['n']): t = i / D['n'] * 2 * math.pi + math.pi / 2; L += [(t - D['coppia'] / 2, -1), (t + D['coppia'] / 2, 1)] if 'coppia' in D else [(t, 0)]
    for t, sp in L:
        R0, R1 = D['mozzo'] * c * .8, c * .955; F = []; B = []
        t0 = t - sp * D.get('coppia', 0) * .28
        for u in k:
            q = R0 + (R1 - R0) * u; w = W0 + (W1 - W0) * u; tt = t0 + (t - t0) * u if sp else t; x = xf - cav * math.sin(math.pi * u) - .004 * (1 - u); A, C = np.array(f(tt, q, x)), np.array((0, math.cos(tt), -math.sin(tt)))
            F.append([A + C * w / 2, A - C * w / 2]); B.append([A + C * w * .42 - [.022, 0, 0], A - C * w * .42 - [.022, 0, 0]])
        F, B = np.array(F), np.array(B); Z.rete(F[:, ::-1], col=D['col'], pez=1, liscia=60)
        if hi or not D.get('piatta'):
            if hi: Z.rete(np.stack([B[:, 1], F[:, 1]], 1), col=D['lato'], pez=1 if 'coppia' not in D else 0, liscia=20); Z.rete(np.stack([F[:, 0], B[:, 0]], 1), col=D['lato'], pez=1 if 'coppia' not in D else 0, liscia=20)
    # mozzo
    nm = 10 if hi else 6; q = D['mozzo'] * c; a = np.arange(nm) / nm * 2 * math.pi; p = [f(t, q, xf - .003) for t in a]; o = (xf + (.006 if hi else .002), 0, 0); T = [[o, p[(i + 1) % nm], p[i]] for i in range(nm)]; Z.add(T, ammorbidisci(T, 40), col=D['col'], pez=1)
    if hi: a = np.arange(8) / 8 * 2 * math.pi; p = [f(t, c * .13, xf + .0075) for t in a]; Z.add([[p[0], p[i + 1], p[i]] for i in range(1, 7)], col=(40, 41, 44))
    return Z
def pinza(r=.31, larg=.205, quota=.66, col=(74, 76, 80)):   # la pinza del freno, davanti e in alto: sta ferma
    Z = Zuppa(); c = r * quota; x0, x1 = larg * .075 + .016, larg * .075 + .044; a = np.linspace(.35, 1.25, 5); G = [[(x, q * math.sin(t), q * math.cos(t)) for x, q in ((x0, c * .72), (x1, c * .70), (x1, c * .42), (x0, c * .40))] for t in a]
    Z.rete(G, liscia=30, col=col, pez=2)
    for g, s in ((G[0], 1), (G[-1], -1)): Z.add([[g[0], g[1], g[2]], [g[0], g[2], g[3]]] if s < 0 else [[g[2], g[1], g[0]], [g[3], g[2], g[0]]], col=col, pez=2)
    return Z
