# Abitacolo delle auto chiuse: sedili, cruscotto, volante, tappeto, divano, cappelliera, pannelli delle porte. I posti sono quelli
# di js/cabin.js (seatFit, wheelAt, dashY): chi guida siede e impugna lì. Tutto con codice 8.
from auto_base import *
SED, SED2, SCURO, NEROI, VOL, STRUM = (37, 37, 38), (60, 59, 58), (25, 25, 26), (17, 17, 18), (52, 52, 54), (104, 112, 114)   # si guarda sempre da fuori: scuro, e un tono più chiari solo il volante e il bordo dei sedili
BASE = dict(sedile=SED, bordi=SED2, plancia=SCURO, fondo=NEROI, volante=VOL); C = dict(BASE)   # i colori di questo abitacolo: tratto `interni` (chi si guarda dall'alto li vuole più chiari)
stringi = lambda v, a, b: max(a, min(b, v))
def posto(P):
    F = P['L'] / 2; zb, zf = piani(P)[:2]; h = stringi(min(P['hb'] - .42, P['hr'] - .98), P['y0'] + .13, 1.6); rec = stringi(math.acos(stringi((P['hr'] - .05 - h) / .92, .7, 1)), .1, .62)
    return dict(x=P['W'] * .45, z=zb + .3 * (zf - zb), h=h, zb=zb, zf=zf, rec=rec)
def cruscotto(P): return min(P['hb'] - .04, max(P['hh'] + .04, P['hb'] - .035) - .03, P['hr'] - .3)
def volante(P):
    S = posto(P); s = math.sin(S['rec']); return dict(x=S['x'], y=min(cruscotto(P), S['h'] + .42 - .2 * max(0, s - .1)), z=min(S['zf'] - .3, S['z'] + max(.3, .56 - .6 * s)), r=.175, tilt=-.42)
def cuscino(Z, sez, x0, x1, col, tondo=.018, hi=True, **k):   # sezione (z, y) in un verso qualunque, tirata lungo x coi bordi rientrati
    s = np.array(sez, float); q = np.roll(s, -1, 0); s = s[::-1] if (s[:, 0] * q[:, 1] - q[:, 0] * s[:, 1]).sum() > 0 else s; c = s.mean(0); X = [x0, x0 + tondo, x1 - tondo, x1] if hi else [x0, x1]; G = [[(x, *(c + (s - c) * f)[i][::-1]) for i in range(len(s))] for x, f in zip(X, (.86, 1, 1, .86) if hi else (1, 1))]
    Z.rete(np.array(G), chiusa=True, liscia=55, pm=8, col=col, **k)
    for g, v in ((G[0], 1), (G[-1], -1)):
        if abs(g[0][0]) < 1e-6: continue   # niente tappo sulla mezzeria: visto di taglio bucava il cofano con un capello scuro
        t = [[g[0], g[i + 1], g[i]][::-1 if v > 0 else 1] for i in range(1, len(g) - 1)]; Z.add([q[::-1] for q in t], pm=8, col=col, **k)
def cassa(z0, z1, y0, y1, r, a=0, piv=None, n=1):   # rettangolo con gli angoli smussati, girato di a attorno a piv
    p = [(z0, y0), (z1, y0), (z1, y1 - r), (z1 - r, y1), (z0 + r, y1), (z0, y1 - r)]
    if a: c, s = math.cos(a), math.sin(a); o = piv; p = [(o[0] + (z - o[0]) * c - (y - o[1]) * s, o[1] + (z - o[0]) * s + (y - o[1]) * c) for z, y in p]
    return p[::-1]
def sedile(Z, x, y, z, w, rec, hi, yf=-9.):   # yf: il pavimento, che nelle auto basse sta subito sotto
    k = dict(hi=hi); cuscino(Z, cassa(z - .22, z + .29, max(y - .20, yf + .02), y - .045, .05, .06, (z, y)), x - w / 2, x + w / 2, C['sedile'], **k)
    cuscino(Z, cassa(z - .27, z - .15, y - .10, y + .47, .045, rec, (z - .2, y - .08)), x - w * .46, x + w * .46, C['sedile'], **k)
    if hi:   # i fianchetti, più chiari: sono il bordo che si legge da fuori
        for a, b in ((-.46, -.36), (.36, .46)): cuscino(Z, cassa(z - .165, z - .120, y + .02, y + .43, .012, rec, (z - .2, y - .08)), x + w * a, x + w * b, C['bordi'], hi=False)
    s, c = math.sin(rec), math.cos(rec); yy, zz = y - .08 + .575 * c, z - .21 - .575 * s; cuscino(Z, cassa(zz - .045, zz + .045, yy, yy + .17, .03, rec, (zz, yy)), x - .125, x + .125, C['sedile'], hi=False)
def divano(P, Z, S, yf, zr, larga, *_):   # sedile di dietro, poggiatesta e cappelliera
    zq = S['z'] - .84; hq = min(S['h'] + .02, P['hr'] - .98); cuscino(Z, cassa(zq - .24, zq + .24, hq - .18, hq - .035, .05, .06, (zq, hq)), 0, larga * .92, C['sedile'], hi=False); cuscino(Z, cassa(zq - .30, zq - .18, hq - .1, hq + .46, .04, .24, (zq - .24, hq - .08)), 0, larga * .88, C['sedile'], hi=False)
    zz = zq - .37; cuscino(Z, cassa(zz - .04, zz + .04, hq + .44, hq + .58, .02, .24, (zz, hq + .44)), S['x'] - .12, S['x'] + .12, C['sedile'], hi=False)
    ys = min(P['hb'] - .02, hq + .50); zs = zq - .36; xs = larga * .97
    if zs - zr > .12: Z.quad((0, ys, zs), (xs, ys, zs), (xs * .93, ys, zr), (0, ys, zr), col=C['plancia'], pm=8)   # cappelliera
def paratia(P, Z, S, yf, zr, larga, pelle, fianco):   # due posti: dietro i sedili una parete fino alla cintura e un ripiano scuro che arriva sotto il vetro
    z = S['z'] - .34 - .60 * math.sin(S['rec']); y = min(P['hb'] + .02, pelle(larga * .8, z) - .05); b = dict(pm=8, col=C['plancia']); x = larga * .97; Z.quad((0, yf, z), (x, yf, z), (x * .96, y, z), (0, y, z), **b); z1 = min(z - .05, zr); y1 = min(y, pelle(x * .85, z1) - .05); Z.quad((0, y, z), (x * .96, y, z), (x * .85, y1, z1), (0, y1, z1), **b)
def vano(P, Z, S, yf, zr, larga, pelle, fianco):   # furgonetta: un tramezzo dietro i sedili e il pavimento di carico
    z = S['z'] - .52; yp = max(yf + .06, P['y0'] + .22); Y = np.linspace(yf, pelle(0, z) - .03, 7); X = [min(larga, (fianco(y, z) if fianco else larga) - .06) for y in Y]; Y = [min(y, pelle(x, z) - .03) for x, y in zip(X, Y)]
    for a, c in ((1, (58, 59, 61)), (-1, (84, 86, 89))):   # dalla parte dei sedili e dalla parte del carico
        for x0, y0, x1, y1 in zip(X, Y, X[1:], Y[1:]): q = [(0, y0, z + .01 * a), (x0, y0, z + .01 * a), (x1, y1, z + .01 * a), (0, y1, z + .01 * a)]; Z.quad(*(q if a > 0 else q[::-1]), pm=8, col=c)
    Z.quad((0, yp, z), (larga * .8, yp, z), (larga * .8, yp, zr), (0, yp, zr), pm=8, col=(66, 67, 69))
def abitacolo(P, Z, I, hi, larga=.74, coda=None, pelle=lambda x, z: 9., fianco=None, posti=5, aperta=False, colori=None):   # Z a specchio, I interi. posti: 2 niente divano; aperta: le pareti le fa la vasca (tools/auto.py). coda: dove finisce il bagagliaio (z); pelle: quota della lamiera sopra (x, z); fianco: semilarghezza a (y, z), per il tramezzo delle furgonette
    C.update({**BASE, **{k: v for k, v in (colori or {}).items() if k in BASE}}); S, W = posto(P), volante(P); yd = cruscotto(P); yf = max(P['y0'] + .1, S['h'] - .3); F = P['L'] / 2; zr = -F + (P['eC'] + P['eD']) / 2 + .10 if coda is None else coda; zt = S['zf'] + .24
    basso = lambda z: min(pelle(x, z) for x in (larga, larga * .8, larga * .6, larga * .4, larga * .2, 0.)) - .03   # sotto il cofano, anche dove in mezzo scende
    b = dict(pm=8); lam = lambda T, c: Z.add(T, col=c, **b)
    Z.quad((0, yf, zt), (larga, yf, zt), (larga, yf, S['z'] - .75), (0, yf, S['z'] - .75), col=C['fondo'], **b); yt = min(yd, basso(zt)); Z.quad((0, yf, zt), (0, yt, zt), (larga, yt, zt), (larga, yf, zt), col=C['fondo'], **b)
    d0, d1 = S['zf'] - .24, S['zf'] + .22; cuscino(Z, [(d1, min(yd - .02, basso(d1))), (d0 + .10, yd), (d0 + .02, yd - .03), (d0, yd - .09), (d0 + .07, yd - .24), (d1, yd - .26)], 0, larga, C['plancia'], hi=False)
    g = [(S['zf'] - .16, yf), (S['zf'] - .16, yd - .16), (S['zf'] - .40, yf + .19), (S['z'] - .30, yf + .17), (S['z'] - .30, yf)][::-1]; cuscino(Z, g, 0, .105, C['plancia'], hi=False)   # tunnel fra i sedili
    sw = stringi(P['W'] * .56, .4, .52); sedile(Z, S['x'], S['h'], S['z'], sw, S['rec'], hi, yf)
    dietro_ = vano if P.get('panel') else paratia if posti == 2 else divano; aperta and posti == 2 or dietro_(P, Z, S, yf, zr, larga, pelle, fianco)
    # palpebra e strumenti, schermo, volante: da un lato solo
    x = W['x']; zc = max(W['z'] + .13, S['zf'] - .20); cuscino(I, [(zc + .09, yd - .02), (zc + .05, yd + .055), (zc - .07, yd + .05), (zc - .06, yd - .02)], x - .17, x + .17, C['plancia'], hi=False)
    I.quad((x + .14, yd - .015, zc - .064), (x - .14, yd - .015, zc - .064), (x - .13, yd + .038, zc - .072), (x + .13, yd + .038, zc - .072), col=STRUM, **b)
    I.quad((.115, yd - .10, d0 - .004), (-.115, yd - .10, d0 - .004), (-.115, yd + .02, d0 + .012), (.115, yd + .02, d0 + .012), col=(26, 32, 36), **b)
    n, m = (15, 3) if hi else (8, 3); c, s = math.cos(W['tilt']), math.sin(W['tilt']); R = lambda a, r, h: (x + r * math.cos(a), W['y'] + r * math.sin(a) * c - h * s, W['z'] + r * math.sin(a) * s + h * c)
    G = [[R(i / n * 2 * math.pi, W['r'] + .016 * math.cos(j / m * 2 * math.pi), .016 * math.sin(j / m * 2 * math.pi)) for j in range(m)] for i in range(n)]; G = np.array(G + G[:1])[::-1]; T = Zuppa().rete(G, chiusa=True, liscia=70, col=C['volante'], **b)
    p, q = T.p[0], T.n[0]; I.add(p, q, 8, C['volante'])
    for a in (math.pi / 2, -math.pi / 2, .0, math.pi)[1 if hi else 2:]:
        t = lambda u, v, h: np.array(R(a, u, h)) + (np.array(R(a + math.pi / 2, v, 0)) - np.array(R(0, 0, 0))); I.quad(t(.02, .03, -.012), t(W['r'], .016, -.004), t(W['r'], -.016, -.004), t(.02, -.03, -.012), col=C['volante'], **b)
    k = [R(i / 6 * 2 * math.pi + .3, .058, -.02) for i in range(6)]; I.add([[k[0], k[i + 1], k[i]] for i in range(1, 5)], col=(40, 41, 44), **b)
    if not hi: return   # il piantone si vede solo da dentro
    a0, a1 = np.array(R(0, 0, .0)), np.array((x, yd - .10, d0 + .10)); h = [(-.03, .02), (.03, .02), (0, -.035)]; I.rete([[a1 + (u, v, 0) for u, v in h], [a0 + (u, v, 0) for u, v in h]], chiusa=True, col=C['fondo'], **b)
