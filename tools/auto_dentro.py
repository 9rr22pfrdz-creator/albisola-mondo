# Abitacolo delle auto chiuse: sedili, cruscotto, volante, tappeto, divano, cappelliera, pannelli delle porte. I posti sono quelli
# di js/cabin.js (seatFit, wheelAt, dashY): chi guida siede e impugna lì. Tutto con codice 8.
from auto_base import *
SED, SED2, SCURO, NEROI, VOL, STRUM = (37, 37, 38), (60, 59, 58), (25, 25, 26), (17, 17, 18), (52, 52, 54), (104, 112, 114)   # si guarda sempre da fuori: scuro, e un tono più chiari solo il volante e il bordo dei sedili
BASE = dict(sedile=SED, bordi=SED2, plancia=SCURO, fondo=NEROI, volante=VOL, sportivi=0, poggiatesta=1); C = dict(BASE)   # i colori di questo abitacolo: tratto `interni` (chi si guarda dall'alto li vuole più chiari)
stringi = lambda v, a, b: max(a, min(b, v))
def posto(P):
    F = P['L'] / 2; zb, zf = piani(P)[:2]; h = stringi(min(P['hb'] - .42, P['hr'] - .98), P['y0'] + .13, 1.6); rec = stringi(math.acos(stringi((P['hr'] - .05 - h) / .92, .7, 1)), .1, .62)
    return dict(x=P['W'] * (.62 if P.get('bus') else .45), z=zb + .3 * (zf - zb), h=h, zb=zb, zf=zf, rec=rec)
def cruscotto(P): return min(P['hb'] - .04, max(P['hh'] + .04, P['hb'] - .035) - .03, P['hr'] - .3)
def volante(P):
    S = posto(P); s = math.sin(S['rec']); g = bool(P.get('bus') or P.get('cargo')); return dict(x=S['x'], y=min(cruscotto(P) + (.1 if P.get('bus') else 0), S['h'] + .42 - .2 * max(0, s - .1)), z=min(S['zf'] - .3, S['z'] + max(.3, .56 - .6 * s)), r=.23 if g else .175, tilt=-.95 if g else -.42)   # camion e corriere: largo e quasi coricato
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
    if not C['poggiatesta']: return   # schienali bassi delle scoperte di una volta
    s, c = math.sin(rec), math.cos(rec); yy, zz = y - .08 + .575 * c, z - .21 - .575 * s; cuscino(Z, cassa(zz - .045, zz + .045, yy, yy + .17, .03, rec, (zz, yy)), x - .125, x + .125, C['sedile'], hi=False)
def guscio(Z, x, y, z, w, rec, hi, yf=-9.):   # interni=dict(sportivi=1): sedile a guscio, poggiatesta tutt'uno con lo schienale, fianchi alti, in mezzo le cuciture di traverso
    s, c, k = math.sin(rec), math.cos(rec), w / .52; scuro = lambda v, q: tuple(int(a * q) for a in v); me, cu, gu = scuro(C['sedile'], .80), scuro(C['sedile'], .45), C['fondo']
    A = [(-.02, .200, .0, .03), (.20, .232, .020, .085), (.36, .240, .012, .085), (.48, .222, .0, .055), (.555, .165, -.004, .02), (.61, .124, .0, .0), (.68, .122, .014, .0), (.80, .112, .010, .0), (.84, .080, -.02, .0)]   # quota, mezza larghezza, quanto sta avanti il mezzo, quanto sporge il fianco
    G = [(.90, 1, 0), (.62, .12, 0), (0, 0, 0)] if hi else [(.84, 1, 0), (0, 0, 0)]; G = [(1, 0, 1), *G, *[(-a, b, d) for a, b, d in G[-2::-1]], (-1, 0, 1)]; n = len(G); G += [(0, 0, 1.25)]
    tinta = lambda m: [gu if j in (0, n - 2) or j >= n - 1 else C['sedile'] if abs(G[j][0] + G[j + 1][0]) > 1.6 or not hi else C['bordi'] if abs(G[j][0] + G[j + 1][0]) > 1.2 else m for j in range(len(G))]
    def pezzo(R, pos, verso):   # R: righe (posto, mezza larghezza, avanti, fianco, spessore, solco)
        col = [q for i in range(len(R) - 1) for m in tinta(cu if R[i][5] and R[i + 1][5] else me if hi and R[i + 1][6] else C['sedile']) for q in (m, m)]
        Z.rete([[pos(verso * a * r[1] * k, r[0], r[2] + b * r[3] - d * r[4] - (r[5] if a == 0 or abs(a) < .7 else 0)) for a, b, d in G] for r in R], chiusa=True, liscia=50, pm=8, col=np.array(col))
    L = [np.array([q[i] for q in A]) for i in range(4)]; ta = [.10 + .078 * i for i in range(5)] if hi else []; V = sorted({*(np.delete(L[0], 1) if hi else L[0][[0, 1, 3, 5, 8]]), *[t + d for t in ta for d in (-.007, .007)]})
    pezzo([(v, *[float(np.interp(v, L[0], q)) for q in L[1:]], .095 - .050 * float(np.clip((v - .45) / .39, 0, 1)), .005 if any(abs(v - t) < .008 for t in ta) else 0, v < .53) for v in V], lambda u, v, f: (x + u, y - .08 + v * c + f * s, z - .20 - v * s + f * c), -1)
    B = [(-.24, .200, -.060, .02), (-.08, .215, -.055, .05), (.10, .226, -.045, .06), (.24, .226, -.035, .045), (.29, .214, -.060, .02), (.300, .200, -.120, 0)]; pezzo([(*q, max(.06, q[2] - max(-.20, yf + .02 - y)), 0, True) for q in (B if hi else B[::2] + B[-1:])], lambda u, v, f: (x + u, max(y + f, yf + .004), z + v), 1)
def divano(P, Z, S, yf, zr, larga, *_):   # sedile di dietro, poggiatesta e cappelliera
    zq = S['z'] - .84; hq = min(S['h'] + .02, P['hr'] - .98); cuscino(Z, cassa(zq - .24, zq + .24, hq - .18, hq - .035, .05, .06, (zq, hq)), 0, larga * .92, C['sedile'], hi=False); cuscino(Z, cassa(zq - .30, zq - .18, hq - .1, hq + .46, .04, .24, (zq - .24, hq - .08)), 0, larga * .88, C['sedile'], hi=False)
    zz = zq - .37; cuscino(Z, cassa(zz - .04, zz + .04, hq + .44, hq + .58, .02, .24, (zz, hq + .44)), S['x'] - .12, S['x'] + .12, C['sedile'], hi=False)
    ys = min(P['hb'] - .02, hq + .50); zs = zq - .36; xs = larga * .97
    if zs - zr > .12: Z.quad((0, ys, zs), (xs, ys, zs), (xs * .93, ys, zr), (0, ys, zr), col=C['plancia'], pm=8)   # cappelliera
def paratia(P, Z, S, yf, zr, larga, pelle, fianco):   # due posti: dietro i sedili una parete fino alla cintura e un ripiano scuro che arriva sotto il vetro
    z = max(S['z'] - .34 - .60 * math.sin(S['rec']), S.get('parete', -9)); y = min(P['hb'] + .02, pelle(larga * .8, z) - .05); b = dict(pm=8, col=C['plancia']); x = larga * .97; Z.quad((0, yf, z), (x, yf, z), (x * .96, y, z), (0, y, z), **b); z1 = min(z - .05, zr) if 'parete' not in S else z - .02; y1 = min(y, pelle(x * .85, z1) - .05); Z.quad((0, y, z), (x * .96, y, z), (x * .85, y1, z1), (0, y1, z1), **b)
def vano(P, Z, S, yf, zr, larga, pelle, fianco):   # furgonetta: un tramezzo dietro i sedili e il pavimento di carico
    z = S['z'] - .52; yp = max(yf + .06, P['y0'] + .22); Y = np.linspace(yf, pelle(0, z) - .03, 7); X = [min(larga, (fianco(y, z) if fianco else larga) - .06) for y in Y]; Y = [min(y, pelle(x, z) - .03) for x, y in zip(X, Y)]
    for a, c in ((1, (58, 59, 61)), (-1, (84, 86, 89))):   # dalla parte dei sedili e dalla parte del carico
        for x0, y0, x1, y1 in zip(X, Y, X[1:], Y[1:]): q = [(0, y0, z + .01 * a), (x0, y0, z + .01 * a), (x1, y1, z + .01 * a), (0, y1, z + .01 * a)]; Z.quad(*(q if a > 0 else q[::-1]), pm=8, col=c)
    Z.quad((0, yp, z), (larga * .8, yp, z), (larga * .8, yp, zr), (0, yp, zr), pm=8, col=(66, 67, 69))
def cassetta(P, Z, S, yf, zr, larga, pelle, fianco):   # cabina di un camion: dietro i sedili la parete fino al cielo, coi fianchi e il soffitto che la chiudono
    z = S['parete']; za = S['zb'] + .02; Y = np.linspace(yf, pelle(0, z) - .06, 7); X = [min(larga, fianco(y, z) - .07) for y in Y]; X = [x if pelle(x, z) - .05 > y else larga * .8 for x, y in zip(X, Y)]; b = dict(pm=8, col=(74, 76, 80))
    for x0, y0, x1, y1 in zip(X, Y, X[1:], Y[1:]): Z.quad((0, y0, z), (x0, y0, z), (x1, y1, z), (0, y1, z), **b); Z.quad((x0, y0, za), (x1, y1, za), (x1, y1, z), (x0, y0, z), **{**b, 'col': (66, 68, 72)})
    zt = S['zf'] - .22; x, y = X[-1], Y[-1]; Z.quad((0, y, zt), (0, y, z), (x, y, z), (x, y, zt), **{**b, 'col': (96, 98, 101)})
def corsia(P, Z, S, yf, zr, larga, pelle, fianco):   # corriera (js/cabin.js): pavimento rialzato, coppie di sedili ai lati del corridoio, parete sotto i finestrini, soffitto coi portapacchi
    W, R = P['W'], -P['L'] / 2; hi = C['fitto']; y0 = P['y0'] + .5; hs = max(P['hb'] - .12, y0 + .42); z0 = S['zb'] - .7; z1 = R + .30; xl = fianco(P['hb'], 0.) - .07; b = lambda col: dict(pm=8, col=col); yt = pelle(0, 0.) - .07
    Z.quad((0, y0, z0 + .35), (xl, y0, z0 + .35), (xl, y0, z1), (0, y0, z1), **b((58, 60, 64))); Z.quad((0, yf, z0 + .35), (xl, yf, z0 + .35), (xl, y0, z0 + .35), (0, y0, z0 + .35), **b((48, 50, 54)))
    Z.quad((xl, y0, z0 + .35), (xl, P['hb'] + .03, z0 + .35), (xl, P['hb'] + .03, z1), (xl, y0, z1), **b(C['bordi'])); Z.quad((0, y0, z1), (xl, y0, z1), (xl, yt - .05, z1), (0, yt - .05, z1), **b((52, 54, 58)))   # fianco e parete in fondo
    x = xl * .52; zt = S['zf'] - .30; Z.quad((0, yt, zt), (0, yt, z1), (x, yt, z1), (x, yt, zt), **b((150, 152, 154))); Z.quad((x, yt, zt), (x, yt, z1), (xl - .02, yt - .20, z1), (xl - .02, yt - .20, zt), **b((112, 114, 118)))   # soffitto e cappelliere
    zz = z0 - .1; x0, x1 = W * .25, min(W * .99, xl - .01)
    while zz > R + .7:
        if hi:
            for a, c in ((x0, (x0 + x1) / 2 - .012), ((x0 + x1) / 2 + .012, x1)): cuscino(Z, cassa(zz - .30, zz - .19, hs - .08, hs + .62, .045, .20, (zz - .25, hs - .08)), a, c, C['sedile'], hi=False)
            cuscino(Z, cassa(zz - .23, zz + .23, hs - .18, hs - .02, .04), x0, x1, C['bordi'], hi=False)
        else: cuscino(Z, [(zz - .20, hs - .08), (zz - .34, hs + .60), (zz - .43, hs + .60), (zz - .30, hs - .08)], x0, x1, C['sedile'], hi=False)
        zz -= .92
def abitacolo(P, Z, I, hi, larga=.74, coda=None, pelle=lambda x, z: 9., fianco=None, posti=5, aperta=False, colori=None, pareti=None, file=()):   # file: altri divani dietro il primo, a quanti metri da lui (allora niente cappelliera). Z a specchio, I interi. pareti=(z davanti, z dietro): una cabina corta, dove i piedi e la parete dei sedili non vanno oltre. posti: 2 niente divano; aperta: le pareti le fa la vasca (tools/auto.py). coda: dove finisce il bagagliaio (z); pelle: quota della lamiera sopra (x, z); fianco: semilarghezza a (y, z), per il tramezzo delle furgonette
    C.update({**BASE, **{k: v for k, v in (colori or {}).items() if k in BASE}}); S, W = posto(P), volante(P); yd = cruscotto(P); yf = max(P['y0'] + .1, S['h'] - .3); F = P['L'] / 2; zr = -F + (P['eC'] + P['eD']) / 2 + .10 if coda is None else coda; zt = S['zf'] + .24
    if pareti: zt = min(zt, pareti[0]); S['parete'] = pareti[1]
    if P.get('bus'): zt = min(zt, F - .14)   # i piedi restano dietro la faccia
    basso = lambda z: min(pelle(x, z) for x in (larga, larga * .8, larga * .6, larga * .4, larga * .2, 0.)) - .03   # sotto il cofano, anche dove in mezzo scende
    b = dict(pm=8); lam = lambda T, c: Z.add(T, col=c, **b)
    Z.quad((0, yf, zt), (larga, yf, zt), (larga, yf, S['z'] - .75), (0, yf, S['z'] - .75), col=C['fondo'], **b); yt = min(yd, basso(zt)); Z.quad((0, yf, zt), (0, yt, zt), (larga, yt, zt), (larga, yf, zt), col=C['fondo'], **b)
    d0, d1 = S['zf'] - .24, S['zf'] + .22; d1 = min(d1, pareti[0]) if pareti and P.get('cargo') else min(d1, F - .16) if P.get('bus') else d1; cuscino(Z, [(d1, min(yd - .02, basso(d1))), (d0 + .10, yd), (d0 + .02, yd - .03), (d0, yd - .09), (d0 + .07, yd - .24), (d1, yd - .26)], 0, larga, C['plancia'], hi=False)
    if not P.get('bus'): g = [(S['zf'] - .16, yf), (S['zf'] - .16, yd - .16), (S['zf'] - .40, yf + .19), (S['z'] - .30, yf + .17), (S['z'] - .30, yf)][::-1]; cuscino(Z, g, 0, .105, C['plancia'], hi=False)   # tunnel fra i sedili
    sw = stringi(P['W'] * .56, .4, .52); C['fitto'] = hi; (guscio if C['sportivi'] else sedile)(I if P.get('bus') else Z, S['x'], S['h'], S['z'], sw, S['rec'], hi, yf)
    if C['sportivi']:   # plancia a due colori, bocchette tonde, tunnel foderato
        e = .004; r = lambda u: np.array((d0 + .07 * u - e, yd - .09 - .15 * u)); (za, ya), (zb, yb) = r(.10), r(.72); Z.quad((0, yb, zb), (0, ya, za), (larga, ya, za), (larga, yb, zb), col=C['sedile'], **b)
        g = [(S['zf'] - .165, yd - .155), (S['zf'] - .40, yf + .197), (S['z'] - .28, yf + .177)]; [Z.quad((0, p[1], p[0]), (.075, p[1], p[0]), (.075, q[1], q[0]), (0, q[1], q[0]), col=C['sedile'], **b) for p, q in zip(g, g[1:])]
        for xc in (.215, larga - .075) if hi else ():
            o = np.array((xc, yd - .058, d0 + .004)); cer = lambda q, f: [o + (q * math.cos(i / 10 * 2 * math.pi), q * math.sin(i / 10 * 2 * math.pi), -f) for i in range(10)]; A, B, D = cer(.040, .006), cer(.031, .012), cer(.030, .004)
            Z.rete([A, B, D], chiusa=True, liscia=30, col=(128, 130, 134), **b); Z.add([[D[0], D[i + 1], D[i]] for i in range(1, 9)], col=(12, 12, 13), **b)
    dietro_ = corsia if P.get('bus') else cassetta if P.get('cargo') else vano if P.get('panel') else paratia if posti == 2 else divano; aperta and posti == 2 or dietro_(P, Z, S, yf, 9 if file else zr, larga, pelle, fianco)
    for d in file: divano(P, Z, {**S, 'z': S['z'] - d}, yf, 9, larga)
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
