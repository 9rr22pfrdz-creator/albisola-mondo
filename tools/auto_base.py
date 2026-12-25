# Attrezzi dei modelli delle auto (tools/auto.py): curve, superficie della carrozzeria come incontro smussato di pareti,
# falde triangolate coi contorni esatti (vetri, fari, fughe, archi), buio cotto, scrittura del file.
# Coordinate del gioco: x a sinistra, y in alto, z in avanti. Si modella la metà x >= 0.
import gzip, json, math, os, struct
import bpy   # serve prima di mathutils
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from auto_tinte import BIANCO

SCALA = 1e-4   # metri per unità delle posizioni
passa = lambda x, a=0., b=1.: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))   # gradino morbido fra a e b

# ---- curve d'una variabile: passano vicino ai punti senza gobbe (PCHIP) e poi si lisciano di sig metri: niente salti di curvatura nei riflessi
class Curva:
    def __init__(s, pts, sig=.02, passo=.002):
        a = np.array(sorted(pts), float); x, y = a[:, 0], a[:, 1]; h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
        for i in range(1, len(x) - 1):
            if d[i - 1] * d[i] > 0: w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
        X = np.arange(x[0] - .6, x[-1] + .6, passo); i = np.clip(np.searchsorted(x, X) - 1, 0, len(h) - 1); t = (X - x[i]) / h[i]
        Y = (2 * t**3 - 3 * t**2 + 1) * y[i] + (t**3 - 2 * t * t + t) * h[i] * m[i] + (-2 * t**3 + 3 * t * t) * y[i + 1] + (t**3 - t * t) * h[i] * m[i + 1]
        Y = np.where(X < x[0], y[0] + (X - x[0]) * m[0], np.where(X > x[-1], y[-1] + (X - x[-1]) * m[-1], Y))
        if sig > 0:
            n = int(3 * sig / passo); k = np.exp(-.5 * (np.arange(-n, n + 1) * passo / sig)**2); k /= k.sum(); E = np.concatenate([Y[0] + (np.arange(-n, 0)) * (Y[1] - Y[0]), Y, Y[-1] + np.arange(1, n + 1) * (Y[-1] - Y[-2])]); Y = np.convolve(E, k, 'valid')
        s.x, s.y = X, Y
    def __call__(s, x): return np.interp(x, s.x, s.y)

# due pareti che si incontrano con uno smusso di raggio r (m: 2 cerchio, di più = spigolo più teso). a e b: distanza dentro ogni parete
def smin(a, b, r, m=2.3):
    return np.where(np.minimum(a, b) >= r, np.minimum(a, b), r - (np.maximum(r - a, 0)**m + np.maximum(r - b, 0)**m)**(1 / m))

# ---- viste: come si proietta un punto del piano sulla superficie. a3: piano -> raggio (origine, direzione verso dentro); a2: punto -> piano
class Vista:
    avanti = 0.   # da dietro: di quanto si parte più avanti, per una coda che finisce a metà macchina (tratto `cassone`)
    cima = 2.4   # dall'alto: da che quota si parte (di più per i tetti rialzati)
    capo = 3.5   # davanti e dietro: da che z si parte (di più per i mezzi oltre i sei metri e mezzo)
    def __init__(s, tipo, c=0.): s.t = tipo; s.c, s.l = c if isinstance(c, tuple) else (c, 2.2); s.fronte, s.dietro = s.c > 0, s.c < 0   # l: quanto sono lunghi i raggi del giro (di più, se l'asse sta lontano dal muso)
    def raggio(s, q):
        u, v = np.asarray(q, float).T; o = np.zeros(len(u)); i = np.ones(len(u))
        if s.t == 'fianco': return np.stack([o + 1.3, v, u], 1), np.stack([-i, o, o], 1), 1.3      # (z, y)
        if s.t == 'davanti': return np.stack([u, v, o + s.capo], 1), np.stack([o, o, -i], 1), 3.
        if s.t == 'dietro': return np.stack([u, v, o - s.capo + s.avanti], 1), np.stack([o, o, i], 1), 3.
        if s.t == 'alto': return np.stack([u, o + s.cima, v], 1), np.stack([o, -i, o], 1), s.cima - .2 if s.cima > 2.4 else 2.2          # (x, z)
        if s.t == 'giro': d = np.stack([np.sin(u), o, np.cos(u)], 1); return np.stack([o, v, o + s.c], 1) + d * s.l, -d, s.l   # (angolo da z avanti, y) attorno all'asse x = 0, z = c
    def a2(s, p):
        x, y, z = np.asarray(p, float).T
        return np.stack(dict(fianco=(z, y), davanti=(x, y), dietro=(x, y), alto=(x, z), giro=(np.arctan2(np.maximum(x, 0.), z - s.c), y))[s.t], 1)   # x mai sotto zero: dietro, sulla mezzeria, l'angolo salterebbe da pi a -pi

# ---- superficie: una funzione G(x, y, z) >= 0 dentro
class Pelle:
    corda = .012   # quanto un lato di triangolo può star lontano dalla superficie vera
    liscia = .0015   # passo con cui si misura la normale dei vertici: nei modelli semplici più largo, così i riflessi non inciampano in pieghe che lì non ci stanno
    torce = None   # di quanto la normale in mezzo a un lato può scostarsi dalla media dei capi (gradi): oltre, i riflessi si spezzano e il lato prende un punto
    def punto(s, vista, q, N=90, vuoto=False):   # il primo incontro da fuori (vuoto: chi manca la sagoma dà NaN)
        q = np.asarray(q, float).reshape(-1, 2); o, d, L = vista.raggio(q); n = len(q); T = np.linspace(0, L, N); lo = np.full(n, L); hi = np.full(n, L); ok = np.zeros(n, bool)
        for a, b in zip(T, T[1:]):
            p = o + d * b; g = s.G(*p.T) >= 0; k = g & ~ok; lo[k] = a; hi[k] = b; ok |= g
            if ok.all(): break
        for _ in range(26): m = (lo + hi) / 2; p = o + d * m[:, None]; g = s.G(*p.T) >= 0; hi = np.where(g, m, hi); lo = np.where(g, lo, m)
        if not ok.all() and not vuoto and vista.t == 'fianco':   # proprio sul filo di una cresta il pieno è più sottile di un passo, o la corda fra due punti gli passa sopra: si riprova fitto, scendendo di qualche millimetro
            P = o + d * hi[:, None]
            for giu in (0, .001, .003, .006):
                k = np.flatnonzero(~ok); p = s.punto(vista, q[k] - [0, giu], 900, True); v = ~np.isnan(p[:, 0]); P[k[v]] = p[v]; ok[k[v]] = True
                if ok.all(): return P
        if not ok.all() and not vuoto: raise ValueError(f'raggio a vuoto ({vista.t}): {q[~ok][:4].tolist()}')
        return np.where(ok[:, None], o + d * hi[:, None], np.nan)
    def dentro(s, P, d=.003):   # quanto dentro il triangolo si prende la normale di un vertice: 3 mm; attorno allo spigolo vivo fra fianco e coda (voce angolo di un livello) 16, perché il contorno gli passa a un centimetro e la normale presa lì guarderebbe dall'altra parte
        if getattr(s, 'rientro', 0): return np.full(np.shape(P)[:-1] + (1,), s.rientro if d else 0.)   # rientro: così tanto per tutti i vertici
        if not getattr(s, 'vivo', 0): return d
        x, y, z = np.moveaxis(np.asarray(P, float), -1, 0); x = np.abs(x); q = (np.abs(z - s.retro(x, y)) < .035) * 1 + (np.abs(s.largo(y, z) - x) < .035) + (np.abs(s.sopra(x, z) - y) < .035) * getattr(s, 'vivo_alto', 0); return np.where(q > 1, .016 + .008 * getattr(s, 'vivo_alto', 0), d)[..., None]   # vivo_alto: anche lungo l'orlo del cassone
    def normale(s, p, h=.0015):
        x, y, z = np.asarray(p, float).T; g = -np.stack([s.G(x + h, y, z) - s.G(x - h, y, z), s.G(x, y + h, z) - s.G(x, y - h, z), s.G(x, y, z + h) - s.G(x, y, z - h)], 1)
        return g / np.maximum(np.linalg.norm(g, axis=1), 1e-12)[:, None]

# ---- linee
def arrotonda(P, chiusa=False, n=6):   # spezzata con gli spigoli arrotondati: punti (u, v[, raggio])
    P = [tuple(p) + (0,) * (3 - len(p)) for p in P]; m = len(P); out = []
    for i, (u, v, r) in enumerate(P):
        if r <= 0 or (not chiusa and i in (0, m - 1)): out.append((u, v)); continue
        a = np.array(P[i - 1][:2]); b = np.array((u, v)); c = np.array(P[(i + 1) % m][:2]); da, dc = np.linalg.norm(a - b), np.linalg.norm(c - b); k = min(r, da * .49, dc * .49); A = b + (a - b) / da * k; C = b + (c - b) / dc * k
        for t in np.linspace(0, 1, n): out.append(tuple((1 - t)**2 * A + 2 * t * (1 - t) * b + t * t * C))
    return np.array(out)
def infittisci(q, passo):
    q = np.asarray(q, float); out = [q[:1]]
    for a, b in zip(q, q[1:]): n = max(1, int(math.ceil(np.linalg.norm(b - a) / passo))); out.append(a + (b - a) * np.linspace(0, 1, n + 1)[1:, None])
    return np.concatenate(out)
def sfoltisci(p, tol, fissi=()):   # Douglas-Peucker in 3D; fissi: indici da tenere
    p = np.asarray(p, float); keep = {0, len(p) - 1, *fissi}
    def rec(a, b):
        if b - a < 2: return
        d = p[b] - p[a]; l = np.linalg.norm(d); q = p[a + 1:b] - p[a]; e = np.linalg.norm(q - np.outer(q @ d / max(l * l, 1e-12), d), axis=1) if l > 1e-6 else np.linalg.norm(q, axis=1); k = int(e.argmax())
        if e[k] > tol: k += a + 1; keep.add(k); rec(a, k); rec(k, b)
    f = sorted(keep); [rec(a, b) for a, b in zip(f, f[1:])]; return p[sorted(keep)]
def unisci(*L):   # curve 3D una in fila all'altra, senza doppioni
    out = [np.asarray(L[0])]
    for q in L[1:]:
        q = np.asarray(q); q = q[1:] if len(q) and np.linalg.norm(q[0] - out[-1][-1]) < 1e-5 else q
        if len(q): out.append(q)
    r = np.concatenate(out); return r[:-1] if np.linalg.norm(r[0] - r[-1]) < 1e-5 else r
def dentro(q, poly):   # punti nel poligono
    x, y = q[:, 0], q[:, 1]; r = np.zeros(len(q), bool); a = poly; b = np.roll(poly, -1, 0)
    for (x0, y0), (x1, y1) in zip(a, b):
        if y0 != y1: r ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return r
def distanza(q, A, B):   # dalla spezzata: distanza dal segmento più vicino
    d = np.full(len(q), 9.)
    for a, b in zip(A, B): e = b - a; l = e @ e; t = np.clip(((q - a) @ e) / l, 0, 1) if l > 1e-14 else np.zeros(len(q)); d = np.minimum(d, np.linalg.norm(q - a - np.outer(t, e), axis=1))
    return d
def incrociano(a, b, A, B):   # quali segmenti a-b (nel piano) ne attraversano almeno uno di A-B
    d = b - a; e = B - A; cr = lambda u, v: u[..., 0] * v[..., 1] - u[..., 1] * v[..., 0]; w = A[None] - a[:, None]; n = cr(d[:, None], e[None]); n = np.where(np.abs(n) < 1e-15, 1e-15, n); t = cr(w, e[None]) / n; u = cr(w, d[:, None]) / n; return ((t > 1e-6) & (t < 1 - 1e-6) & (u > -1e-6) & (u < 1 + 1e-6)).any(1)
def annodato(q):   # un contorno chiuso che attraversa sé stesso
    m = len(q); a, b = q, np.roll(q, -1, 0); o = lambda u, v, w: (v[..., 0] - u[..., 0]) * (w[..., 1] - u[..., 1]) - (v[..., 1] - u[..., 1]) * (w[..., 0] - u[..., 0]); A, B, C, D = a[:, None], b[:, None], a[None], b[None]; k = 1e-9
    f = [np.sign(np.where(np.abs(v) < k, 0, v)) for v in np.broadcast_arrays(o(A, B, C), o(A, B, D), o(C, D, A), o(C, D, B))]; return bool(((f[0] * f[1] < 0) & (f[2] * f[3] < 0)).any())
def lontani(q, A, B, r):   # quali punti stanno a più di r da tutti i segmenti A-B
    ok = np.ones(len(q), bool)
    for a, b in zip(A, B): d = b - a; l = d @ d; t = np.clip(((q - a) @ d) / l, 0, 1) if l > 1e-14 else np.zeros(len(q)); ok &= np.linalg.norm(q - a - np.outer(t, d), axis=1) > r
    return ok

# ---- lista di triangoli: posizioni e normali per spigolo, codice di materiale, colore sRGB, buio, pezzo
class Zuppa:
    def __init__(s): s.p = []; s.n = []; s.pm = []; s.c = []; s.b = []; s.z = []
    def add(s, p, n=None, pm=0, col=BIANCO, buio=1.0, pez=0):
        p = np.asarray(p, float).reshape(-1, 3, 3); m = len(p)
        if not m: return s
        if n is None: q = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); q /= np.maximum(np.linalg.norm(q, axis=1), 1e-12)[:, None]; n = np.repeat(q[:, None], 3, 1)
        s.p.append(p); s.n.append(np.asarray(n, float).reshape(-1, 3, 3)); s.pm.append(np.broadcast_to(np.asarray(pm), (m,)).astype(int))
        c = np.asarray(col, float); c = np.broadcast_to(c if c.ndim == 3 else c.reshape(-1, 1, 3), (m, 3, 3)); s.c.append(np.array(c))
        b = np.asarray(buio, float); s.b.append(np.array(np.broadcast_to(b if b.ndim == 2 else b.reshape(-1, 1), (m, 3)))); s.z.append(np.array(np.broadcast_to(np.asarray(pez), (m,))).astype(int)); return s
    def quad(s, a, b, c, d, **k): return s.add([[a, b, c], [a, c, d]], **k)
    def rete(s, G, chiusa=False, liscia=40, tinte=None, **k):   # griglia di punti [righe][colonne][3]: normali morbide sotto l'angolo dato; tinte: un colore per riga, sfumati fra l'una e l'altra
        G = np.asarray(G, float); r, c = G.shape[:2]; t = []
        for i in range(r - 1):
            for j in range(c if chiusa else c - 1): a, b, d, e = G[i, j], G[i, (j + 1) % c], G[i + 1, j], G[i + 1, (j + 1) % c]; t += [[a, b, e], [a, e, d]]
        if tinte is not None: q = np.asarray(tinte, float); k['col'] = np.concatenate([np.tile(np.stack([np.stack([q[i], q[i], q[i + 1]]), np.stack([q[i], q[i + 1], q[i + 1]])]), (c if chiusa else c - 1, 1, 1)) for i in range(r - 1)])
        t = np.array(t); return s.add(t, ammorbidisci(t, liscia), **k)
    def unisci(s, o):
        for a, b in zip((s.p, s.n, s.pm, s.c, s.b, s.z), (o.p, o.n, o.pm, o.c, o.b, o.z)): a.extend(b)
        return s
    def uni(s):
        return [np.concatenate(a) if a else np.zeros((0, 3, 3) if i in (0, 1, 3) else (0, 3) if i == 4 else (0,)) for i, a in enumerate((s.p, s.n, s.pm, s.c, s.b, s.z))]
    def __len__(s): return sum(len(p) for p in s.p)
    def sposta(s, f, inverti=False):   # f sulle posizioni; le normali con la derivata non servono: solo spostamenti e specchi rigidi
        s.p = [f(p) for p in s.p]
        return s
def ammorbidisci(t, ang=40, n0=None):   # normali per spigolo: media pesata delle facce attorno allo stesso punto entro l'angolo
    t = np.asarray(t, float).reshape(-1, 3, 3); f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); A = np.linalg.norm(f, axis=1); u = f / np.maximum(A, 1e-12)[:, None]; K = {}
    for i, q in enumerate(np.round(t.reshape(-1, 3) / 2e-4).astype(int)): K.setdefault(tuple(q), []).append(i // 3)
    c = math.cos(math.radians(ang)); out = np.repeat(u[:, None], 3, 1)
    for i, q in enumerate(np.round(t.reshape(-1, 3) / 2e-4).astype(int)):
        L = np.array(K[tuple(q)]); k = u[L] @ u[i // 3] >= c - 1e-9; w = (u[L[k]] * A[L[k]][:, None]).sum(0); l = np.linalg.norm(w)
        if l > 1e-12: out[i // 3, i % 3] = w / l
    return out

# ---- falda: un pezzo di pelle visto da una vista, coi contorni esatti. Le regioni (vetro, faro, griglia, fuga...) si sovrappongono
# in ordine: vince l'ultima. giu: quanto è incassata (metri lungo la normale, negativo = sporge; anche una funzione dei punti: un fondo in discesa); fra due quote diverse si alza la parete.
# onde: funzioni (punti -> metri verso dentro) che piegano la pelle senza pareti (labbro degli archi, bombatura d'un fanale)
class Falda:
    def __init__(s, pelle, vista, contorno, scala=(1., 1.), pm=1, col=BIANCO, pez=0, buio=1., centro=False):
        s.S = pelle; s.v = vista; s.con = np.asarray(contorno, float); s.k2 = np.array(scala, float); s.reg = [dict(q=None, pm=pm, col=col, giu=0., buio=buio, muro=None, via=False)]; s.pez = [(None, pez)]; s.lin = []; s.pun = []; s.tra = []; s.vive = []; s.corda = pelle.corda; s.centro = centro; s.unico = False; s.onde = []; s.luce = []; s.torce = pelle.torce; s.dopo = []; s.facce = {}; s.alberi = {}   # dopo: cose da posare quando i triangoli della falda ci sono già
    def regione(s, p3, pm=0, col=(12, 12, 13), giu=0., buio=1., muro=None, via=False, dir=None, orlo=False): s.reg.append(dict(q=np.asarray(p3, float), pm=pm, col=col, giu=giu, buio=buio, muro=muro, via=via, dir=dir, orlo=orlo)); return s   # orlo: una zona riportata in fuori che arriva al bordo della falda ha la sua sponda anche lì, fino alla pelle; se no da sotto si vede attraverso l'auto
    def pezzo(s, p3, pez): s.pez.append((np.asarray(p3, float), pez)); return s
    def di_chi(s, p3): return [z for q, z in s.pez if q is None or dentro(s.v.a2(np.array([p3], float)), s.v.a2(q))[0]][-1]   # il pezzo mobile su cui sta un punto della pelle
    def linea(s, p3, viva=False): p3 = np.asarray(p3, float); s.lin.append(p3); viva and s.vive.append(p3); return s   # viva: spigolo della superficie, le normali si prendono ben separate dalle due parti
    def punti(s, p3, r=.03): s.pun.append((np.asarray(p3, float).reshape(-1, 3), r)); return s   # punti della superficie dentro la falda: si tengono quelli a più di r (3D) dai contorni e dagli altri
    def trama(s, G, r=.03): G = np.asarray(G, float); s.tra.append((G, np.broadcast_to(np.asarray(r, float), G.shape[:2]).reshape(-1))); return s   # griglia di punti [righe][colonne] della superficie, legati in fila per riga e per colonna: è l'ordito che tiene continui i riflessi. Cade chi sta a meno di r dai contorni
    def fuga(s, p3, larga=.006, lato=0, prof=0., smusso=(1, BIANCO), **k):   # striscia lungo una linea: lato 0 a cavallo, +1 / -1 tutta da una parte; prof: quanto è profonda. Codice 17: una linea sulla vernice, che da lontano (più sottile di un pixel) il gioco schiarisce, se no diventa una fila di puntini
        p = np.asarray(p3, float); t = np.gradient(p, axis=0); n = s.S.normale(p); b = np.cross(n, t); b /= np.maximum(np.linalg.norm(b, axis=1), 1e-12)[:, None]
        for i in range(1, len(p) - 1):   # agli angoli la striscia tiene la larghezza
            a, c = p[i] - p[i - 1], p[i + 1] - p[i]; q = (a @ c) / max(np.linalg.norm(a) * np.linalg.norm(c), 1e-12); b[i] /= max(.5, math.sqrt((1 + min(1, q)) / 2))
        x0, x1 = (-.5, .5) if lato == 0 else (0, lato); nastro = lambda a, c: s.sulx(np.concatenate([p + b * larga * (x0 + (x1 - x0) * a), (p + b * larga * (x0 + (x1 - x0) * c))[::-1]]))
        k = {'pm': 17 if smusso[0] in (1, 15) else 0, 'col': (7, 7, 8), **k}
        if not prof: return s.regione(nastro(0, 1), **{'buio': 1., **k})
        # solco vero: due bordi smussati del colore della lamiera che scendono, e il fondo scuro
        s.regione(nastro(0, 1), pm=smusso[0], col=smusso[1], buio=1.); s.reg[-1]['conca'] = len(s.reg); s.reg[-1]['segue'] = smusso == (1, BIANCO); s.regione(nastro(.24, .72), **{'buio': .5, **k, 'giu': prof}); s.reg[-1]['solco'] = True; return s
    def sulx(s, p):
        if s.centro: p[:, 0] = np.where(p[:, 0] < 3e-4, 0, p[:, 0])
        return p
    def onda(s, f, luce=1.): s.onde.append(f); s.luce.append(luce); return s   # luce: quanto la piega si vede nelle normali. Un bordo che gira in un triangolo solo piega la luce al massimo quanto lui, se no di striscio specchia bianco
    def gonfia(s, p3, h, w):   # bombatura: dentro il contorno la pelle sporge di h, partendo da zero sul bordo e in w metri
        p3 = np.asarray(p3, float); q = s.v.a2(p3); a, b = p3, np.roll(p3, -1, 0); k = ~((np.abs(a[:, 0]) < 1e-6) & (np.abs(b[:, 0]) < 1e-6)); a, b = a[k], b[k]; return s.onda(lambda P: np.where(dentro(s.v.a2(P), q), -h * passa(distanza(P, a, b), -.35 * w, w) + h * passa(0, -.35 * w, w), 0.))   # mezza figura: sulla mezzeria non c'è bordo
    def piega(s, P): return sum((f(P) for f in s.onde), np.zeros(len(P)))
    def normale(s, P, h=.0012, largo=.0015):   # largo: passo della misura sulla pelle (uno, o uno per punto)
        n = s.S.normale(P, largo)
        if not s.onde: return n
        pi = lambda P: sum((f(P) * k for f, k in zip(s.onde, s.luce)), np.zeros(len(P))); g = np.stack([pi(P + h * e) - pi(P - h * e) for e in np.eye(3)], 1) / (2 * h); g -= (g * n).sum(1)[:, None] * n; n = n + g; return n / np.linalg.norm(n, axis=1)[:, None]
    def diagonali(s, f, uv, P3, legati):   # fra due triangoli vicini la diagonale che segue meglio la luce: quella a metà della quale la normale vera somiglia di più alla media dei suoi capi. Stessi punti, stessi triangoli, e i riflessi non fanno denti
        n = s.S.normale(P3); q2 = uv * s.k2; ar = lambda a, b, c: (q2[b, 0] - q2[a, 0]) * (q2[c, 1] - q2[a, 1]) - (q2[b, 1] - q2[a, 1]) * (q2[c, 0] - q2[a, 0]); f = f.copy(); w = ar(*f.T) < 0; f[w] = f[w][:, ::-1]; viva = np.zeros(len(uv), bool); memo = {}
        for l in s.vive:
            for a, b in zip(l, l[1:]): e = b - a; L = e @ e; t = np.clip((P3 - a) @ e / max(L, 1e-14), 0, 1); viva |= np.linalg.norm(P3 - a - np.outer(t, e), axis=1) < 6e-4
        def errore(E):   # gradi fra la normale vera a metà del lato e la media dei capi, e quanto lì il lato sta lontano dalla pelle
            nuovi = [e for e in dict.fromkeys(E) if e not in memo]
            if nuovi: i, j = np.array(nuovi).T; m = s.S.punto(s.v, (uv[i] + uv[j]) / 2, vuoto=True); k = ~np.isnan(m).any(1); h = n[i] + n[j]; h /= np.linalg.norm(h, axis=1)[:, None]; r = np.full((len(i), 2), 99.); r[k, 0] = np.degrees(np.arccos(np.clip((s.S.normale(m[k]) * h[k]).sum(1), -1, 1))); r[k, 1] = np.linalg.norm(m[k] - (P3[i] + P3[j])[k] / 2, axis=1); memo.update(zip(nuovi, r))
            return np.array([memo[e] for e in E]).T
        for _ in range(4):
            lati = {}; [lati.setdefault((min(t[j], t[j - 1]), max(t[j], t[j - 1])), []).append(i) for i, t in enumerate(f.tolist()) for j in range(3)]; C = []
            for (a, b), t in lati.items():
                if len(t) != 2 or (a, b) in legati or viva[a] or viva[b]: continue
                c, d = [int(next(v for v in f[i] if v != a and v != b)) for i in t]; k = [abs(ar(*x)) for x in ((a, b, c), (a, b, d), (c, d, a), (c, d, b))]
                if viva[c] or viva[d] or ar(c, d, a) * ar(c, d, b) >= 0 or min(k[2:]) < .6 * min(k[:2]) or (min(c, d), max(c, d)) in lati: continue
                C.append((a, b, c, d, *t))
            if not C: break
            (e0, l0), (e1, l1) = errore([(a, b) for a, b, *_ in C]), errore([(min(c, d), max(c, d)) for _, _, c, d, *_ in C]); g = e0 - e1; presi = set(); fatti = 0
            for i in np.argsort(-g):
                if g[i] < .3 or e1[i] > .8 * e0[i] or l1[i] > l0[i] + .2 * s.corda: continue   # nelle file strette di una piega la diagonale lunga taglierebbe la curva del paraurti per dentro: una mensola, cioè un filo scuro lungo la piega
                a, b, c, d, t, u = C[i]
                if t in presi or u in presi: continue
                presi |= {t, u}; fatti += 1
                for x, (p, q, r) in zip((t, u), ((c, d, a), (d, c, b))): f[x] = (p, q, r) if ar(p, q, r) > 0 else (q, p, r)
            if not fatti: break
        return f
    def fai(s, Z):
        S = s.S; k2 = s.k2; V = []; V3 = []; E = []
        def anello(p3, chiuso):
            q = s.v.a2(p3); o = len(V); V.extend((q * k2).tolist()); V3.extend(np.asarray(p3).tolist()); m = len(q); E.extend((o + i, o + (i + 1) % m) for i in range(m if chiuso else m - 1)); return q
        con = anello(s.con, True); R = []
        for r in s.reg: o = len(V); R.append(dict(r, uv=None if r['q'] is None else anello(r['q'], True), o=(o, len(V))))
        PZ = [(None if q is None else anello(q, True), z) for q, z in (s.pez[:1] if s.unico else s.pez)]
        a3, b3, a2, b2 = [np.array([W[e[i]] for e in E]) for W in (V3, V) for i in (0, 1)]
        for l in s.lin:   # un punto a meno di un millimetro e mezzo da un contorno ci va sopra: senza, resta una scheggia che spezza il riflesso
            l = np.array(l); q = s.v.a2(l) * k2
            for i, w in enumerate(l):
                e = b3 - a3; t = np.clip(((w - a3) * e).sum(1) / np.maximum((e * e).sum(1), 1e-14), 0, 1); d = np.linalg.norm(w - a3 - t[:, None] * e, axis=1); j = int(d.argmin())
                if d[j] < .0015: u = t[j]; u = 0. if u * np.linalg.norm(e[j]) < .0015 else 1. if (1 - u) * np.linalg.norm(e[j]) < .0015 else u; l[i] = a3[j] + u * e[j]; q[i] = a2[j] + u * (b2[j] - a2[j])
            o = len(V); V.extend(q.tolist()); V3.extend(l.tolist()); E.extend((o + i, o + i + 1) for i in range(len(l) - 1))
        A3 = np.array([V3[a] for a, b in E]); B3 = np.array([V3[b] for a, b in E]); inn = np.zeros((0, 2)); pr = np.zeros((0, 3))
        A2, B2 = np.array(V)[[a for a, b in E]], np.array(V)[[b for a, b in E]]
        for G, r in s.tra:
            nr, nc_ = G.shape[:2]; p3 = G.reshape(-1, 3); ok = ~np.isnan(p3).any(1); q = s.v.a2(np.nan_to_num(p3)); ok &= dentro(q, con); ok[ok] = lontani(p3[ok], A3, B3, r[ok])
            for i in np.nonzero(ok)[0]: ok[i] = not len(pr) or np.linalg.norm(pr - p3[i], axis=1).min() > r[i] * .9
            id_ = np.full(len(p3), -1); k = np.nonzero(ok)[0]; id_[k] = len(V) + np.arange(len(k)); V.extend((q[k] * k2).tolist()); V3.extend(p3[k].tolist()); pr = np.concatenate([pr, p3[k]]); g = np.arange(len(p3)).reshape(nr, nc_)
            L = np.concatenate([np.stack([g[:, :-1].ravel(), g[:, 1:].ravel()], 1), np.stack([g[:-1].ravel(), g[1:].ravel()], 1)]); L = L[ok[L].all(1)]
            if len(L): a, b = q[L[:, 0]] * k2, q[L[:, 1]] * k2; L = L[~incrociano(a, b, A2, B2)]; a, b = q[L[:, 0]] * k2, q[L[:, 1]] * k2; E.extend((int(id_[i]), int(id_[j])) for i, j in L); A2, B2 = np.concatenate([A2, a]), np.concatenate([B2, b])
        for p3, r in s.pun:
            p3 = p3[~np.isnan(p3).any(1)]; q = s.v.a2(p3); k = dentro(q, con); p3, q = p3[k], q[k]; k = lontani(p3, A3, B3, r); p3, q = p3[k], q[k]
            for a, b in zip(p3, q):
                if not len(pr) or np.linalg.norm(pr - a, axis=1).min() > r * .9: pr = np.concatenate([pr, a[None]]); inn = np.concatenate([inn, b[None]])
        nc = len(s.con)
        for prova in range(5):   # un lato che taglia dentro la curva della pelle (corda troppo lunga), o fra due capi con la luce diversa, prende un punto in mezzo, e si rifà
            cv, ce, cf, ov, oe, _ = delaunay_2d_cdt([Vector(q) for q in V + (inn * k2).tolist()], E, [], 0, 1e-5, True)
            uv = np.array([tuple(v) for v in cv]) / k2; f = np.array([tuple(t) for t in cf], int); c = uv[f].mean(1); k = dentro(c, con); f, c = f[k], c[k]
            a = uv[f]; u, w = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]; k = np.abs(u[:, 0] * w[:, 1] - u[:, 1] * w[:, 0]) > 1e-12; f, c = f[k], c[k]
            P3 = np.zeros((len(uv), 3)); nuovi = []; orlo = np.zeros(len(uv), bool)
            for i, o in enumerate(ov):
                orlo[i] = any(w < nc for w in o); o = [w for w in o if w < len(V)]
                if o: P3[i] = V3[o[0]]
                else: nuovi.append(i)
            usa = np.zeros(len(uv), bool); usa[f.ravel()] = True; nuovi = [i for i in nuovi if usa[i]]
            if nuovi:
                q = uv[nuovi]; p = S.punto(s.v, q, vuoto=True); d = con.mean(0) - q; d /= np.linalg.norm(d, axis=1)[:, None]
                for u in (.001, .002, .004, .006):   # dove il bordo è il profilo stesso (la cresta di un parafango vista di fianco) la corda gli passa sopra di un pelo: si cerca la pelle poco più dentro
                    m = np.isnan(p).any(1)
                    if m.any(): p[m] = S.punto(s.v, q[m] + d[m] * u, vuoto=True)
                p = p if not np.isnan(p).any() else S.punto(s.v, q); P3[nuovi] = p
                a, b = con, np.roll(con, -1, 0); e = b - a; u = q[:, None] - a; t = np.clip((u * e).sum(2) / np.maximum((e * e).sum(1), 1e-14), 0, 1); d = np.linalg.norm(u - t[..., None] * e, axis=2); j = d.argmin(1); r = np.arange(len(j)); A, B = s.con[j], np.roll(s.con, -1, 0)[j]; w = A + (B - A) * t[r, j][:, None]
                k = (d[r, j] < 3e-5) & (np.linalg.norm(p - w, axis=1) > .006) & (np.abs(A[:, 0]) + np.abs(B[:, 0]) > 1e-5); p[k] = w[k]; P3[nuovi] = p   # un punto nuovo sul bordo (dove una zona esce dalla falda) sta sulla corda, che è tutto quello che ha la falda accanto: sulla pelle, con le corde lunghe del modello lontano, fra le due restava un buco
                if getattr(S, 'creste', 0):   # creste=1: sulla corda di una cresta (un bordo, l'incrocio di due contorni), che passa sopra la pelle, il raggio la manca e tocca l'altro versante, più in là: lì il punto resta sulla corda
                    a, b = np.array(E).T; q = np.array(V) / k2; W = np.array(V3); u = uv[nuovi]; e = q[b] - q[a]; t = np.clip(((u[:, None] - q[a]) * e).sum(2) / np.maximum((e * e).sum(1), 1e-14), 0, 1); d = np.linalg.norm(u[:, None] - q[a] - t[..., None] * e, axis=2); j = d.argmin(1); t = t[np.arange(len(j)), j][:, None]
                    w = W[a[j]] + t * (W[b] - W[a])[j]; o = p - w; k = np.nonzero((d.min(1) < .012) & ((o * s.v.raggio(u)[1]).sum(1) > np.where(j < nc, .06, .08)))[0]
                    if len(k): g = S.punto(s.v, (q[a[j]] + t * e[j])[k]); k = k[(np.linalg.norm(g - w[k], axis=1) > .03) & (np.linalg.norm(p[k] - g, axis=1) < np.linalg.norm(o[k], axis=1))]; p[k] = w[k]; P3[nuovi] = p   # non dove la pelle c'è, solo vista di taglio
            e = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0); e = e[~(orlo[e[:, 0]] & orlo[e[:, 1]] & (np.abs(e[:, 0] - e[:, 1]) <= 1))]
            um = uv[e].mean(1); m = S.punto(s.v, um, vuoto=True); d = np.linalg.norm(m - P3[e].mean(1), axis=1); k = d > s.corda
            if s.torce and prova < 4:
                g = ~np.isnan(m).any(1); l = np.linalg.norm(P3[e[:, 1]] - P3[e[:, 0]], axis=1); g &= (l > .055) & (distanza(np.nan_to_num(m), A3, B3) > .016); w = np.zeros(len(e))
                if g.any(): qa, qb = [P3[e[g, i]] + (m[g] - P3[e[g, i]]) * 2 / l[g][:, None] * S.dentro(P3[e[g, i]], 0) for i in (0, 1)]; na, nb, nm = [s.normale(q) for q in (qa, qb, m[g])]; q = na + nb; q /= np.linalg.norm(q, axis=1)[:, None]; w[g] = np.degrees(np.arccos(np.clip((q * nm).sum(1), -1, 1)))
                k |= w > s.torce
            k &= ~(d > .02 + .5 * np.linalg.norm(P3[e[:, 1]] - P3[e[:, 0]], axis=1))   # il punto di mezzo è scappato oltre il profilo, su un'altra parte della scocca (dal fianco al parabrezza): farebbe una punta
            if not k.any() or prova == 4: break
            um, m = um[k], m[k]; q = np.argsort(-d[k]); tieni = []   # due punti troppo vicini farebbero schegge: ne resta uno
            for i in q:
                if np.isnan(m[i]).any() or all(np.linalg.norm(m[i] - m[j]) > .022 for j in tieni): tieni.append(i)
            inn = np.concatenate([inn, um[tieni]])
        if s.torce: f = s.diagonali(f, uv, P3, {tuple(sorted(e)) for e, o in zip(ce, oe) if len(o)}); c = uv[f].mean(1)
        rid = np.zeros(len(f), int); pid = np.zeros(len(f), int) + PZ[0][1]
        for i, r in enumerate(R[1:], 1): rid[dentro(c, r['uv'])] = i
        for q, z in PZ[1:]: pid[dentro(c, q)] = z
        for i, r in enumerate(R[:]):   # dove una fuga attraversa un pezzo non verniciato (archi, soglie, inserti) i suoi bordi ne prendono colore e quota: sulla plastica nera non resta un filo in tinta
            if not (r.get('segue') or r['pm'] == 17) or not (rid == i).any(): continue
            k = np.nonzero(rid == i)[0]; w = np.zeros(len(k), int)
            for j in range(1, i):
                if 'segue' not in R[j] and 'solco' not in R[j] and R[j]['pm'] != 17 and not R[j]['via']: w[dentro(c[k], R[j]['uv'])] = j
            for j in np.unique(w[w > 0]):
                if R[j]['pm'] == 0 or r['pm'] == 17 and R[j]['pm'] not in (1, 15): R.append(dict(r, pm=0, **(dict(col=R[j]['col'], giu=R[j]['giu']) if r['pm'] != 17 else dict(da=i)))); rid[k[w == j]] = len(R) - 1
        # verso dei triangoli: fuori secondo la normale della superficie
        p = P3[f]; g = S.normale(p.mean(1)); nf = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); w = (nf * g).sum(1) < 0; u = uv[f]; u = (u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 1, 1] - u[:, 0, 1]) * (u[:, 2, 0] - u[:, 0, 0]); x = np.linalg.norm(nf, axis=1); m = x > 2e-5; x = x < 2e-6 if not getattr(S, 'versi', 0) else x < 9; w[x] = (u[x] < 0) ^ bool(np.median(w[m] ^ (u[m] < 0)) > .5) if m.any() else w[x]; f[w] = f[w][:, ::-1]; p = P3[f]   # una scheggia non ha un verso suo: prende quello delle altre
        # normali per spigolo prese appena dentro il triangolo: sulle pieghe si dividono, altrove si fondono
        cc = p.mean(1, keepdims=True); d = cc - p; d /= np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-9)
        hh = np.full(p.shape[:2], S.liscia)
        for l in s.vive:   # sui vertici di uno spigolo ci si scosta di traverso, sempre della stessa misura
            for a, b in zip(l, l[1:]):
                e = b - a; L = np.linalg.norm(e); e = e / max(L, 1e-9); w = P3 - a; t = np.clip(w @ e, 0, L); k = (np.linalg.norm(w - t[:, None] * e, axis=1) < 6e-4)[f]
                hh[k] = .0015
                if k.any(): q = (cc - p)[k]; q = q - (q @ e)[:, None] * e; d[k] = q / np.maximum(np.linalg.norm(q, axis=1), 1e-9)[:, None] * .85
        q = S.dentro(p); q = q if np.ndim(q) == 0 else np.minimum(q, np.maximum(.003, .7 * np.linalg.norm(cc - p, axis=2, keepdims=True))); ns = s.normale((p + d * q).reshape(-1, 3), largo=hh.ravel()).reshape(-1, 3, 3); n0 = s.normale(P3, largo=S.liscia); lato = np.ravel(S.dentro(P3) * np.ones((len(P3), 1))) > .003; fuse = {}
        for t in range(len(f)):
            for j in range(3): fuse.setdefault(int(f[t, j]), []).append((t, j))
        for v, L in fuse.items():
            while L:
                a0 = ns[L[0][0], L[0][1]]; g1 = [(t, j) for t, j in L if ns[t, j] @ a0 > .985]; L = [q for q in L if q not in g1]; m = n0[v] if not L and len(g1) == len(fuse[v]) and not lato[v] else sum(ns[t, j] for t, j in g1); m = m / np.linalg.norm(m)
                for t, j in g1: ns[t, j] = m
        if s.centro: q = np.abs(p[:, :, 0]) < 1e-6; ns[q, 0] = 0; ns /= np.linalg.norm(ns, axis=2, keepdims=True); p[q, 0] = 0
        giu = np.stack([r['giu'](P3) if callable(r['giu']) else np.full(len(P3), float(r['giu'])) for r in R]); nv_ = S.normale(P3); ond = s.piega(P3) if s.onde else np.zeros(len(P3))
        if s.centro: q = np.abs(P3[:, 0]) < 1e-6; nv_[q, 0] = 0; nv_ /= np.linalg.norm(nv_, axis=1)[:, None]; P3[q, 0] = 0
        dirv = lambda i, idx: -nv_[idx] if R[i].get('dir') is None else np.broadcast_to(np.asarray(R[i]['dir'], float), (*np.shape(idx), 3))
        for i, r in enumerate(R):
            for z in np.unique(pid[rid == i]) if (rid == i).any() else []:
                k = (rid == i) & (pid == z)
                if r['via'] or not k.any(): continue
                q, n_, b_ = giu[i][f[k]] + ond[f[k]], ns[k], r['buio'](P3[f[k]]) if callable(r['buio']) else r['buio']
                if callable(r['giu']): n_ = ammorbidisci(P3[f[k]] + dirv(i, f[k]) * q[..., None], 35)
                if 'conca' in r:   # bordo smussato d'un solco: dove tocca il fondo scende alla sua quota, e lì è già buio
                    j = r['conca']; a, b = R[j]['o']; g = np.array([any(a <= w < b for w in o) for o in ov])[f[k]]; q = q + (giu[j] - giu[i])[f[k]] * g; pp = P3[f[k]] - nv_[f[k]] * q[..., None]
                    m = np.cross(pp[:, 1] - pp[:, 0], pp[:, 2] - pp[:, 0]); m /= np.maximum(np.linalg.norm(m, axis=1), 1e-12)[:, None]; n_ = np.where(g[..., None], m[:, None], n_ * .55 + m[:, None] * .45); n_ /= np.linalg.norm(n_, axis=2)[..., None]; b_ = np.where(g, .45, 1.) * r['buio']
                Z.add(P3[f[k]] + dirv(i, f[k]) * q[..., None], n_, r['pm'], r['col'], b_, z); s.facce.setdefault(i, []).append(Z.p[-1])
        # pareti fra quote diverse
        ed = {}
        for t in range(len(f)):
            for j in range(3): a, b = int(f[t, j]), int(f[t, (j + 1) % 3]); ed[(a, b)] = t
        for (a, b), t in ed.items():
            o = ed.get((b, a))
            if o is None:
                i = rid[t]; g_ = giu[i][[a, b]]
                if R[i].get('orlo') and g_.sum() < -2e-6: lo_, hi_ = [[P3[q] + dirv(i, np.array([q]))[0] * h for q, h in zip((a, b), H)] for H in ((0., 0.), g_)]; Z.quad(lo_[0], lo_[1], hi_[1], hi_[0], pm=0, col=R[i]['col'], buio=.7, pez=int(pid[t]))
                continue
            i, j = rid[t], rid[o]
            gi, gj = giu[i][[a, b]], giu[j][[a, b]]
            if i == j or R[i]['via'] or R[j]['via'] or gi.sum() <= gj.sum() + 2e-6 or R[j].get('conca') == R[i].get('da', i): continue   # t è il lato più basso
            r = R[i] if gi.sum() > 0 else R[j]; m = r['muro'] or {}
            lo_ = [P3[q] + dirv(i, np.array([q]))[0] * (giu[i][q] + ond[q]) for q in (a, b)]; hi_ = [P3[q] + dirv(j, np.array([q]))[0] * (giu[j][q] + ond[q]) for q in (a, b)]
            Z.quad(lo_[1], lo_[0], hi_[0], hi_[1], pm=m.get('pm', 0), col=m.get('col', r['col']), buio=m.get('buio', .7), pez=int(pid[t] if gi.sum() > 0 else pid[o]))
        s.uv, s.f, s.P3, s.rid, s.pid = uv, f, P3, rid, pid; [g() for g in s.dopo]; return s
    def sopra_fondo(s, i, P, N, alto=.004, minimo=.002):   # di quanto alzare un pezzetto piatto (i suoi punti e le normali) perché stia sopra i triangoli veri della zona i: su una pelle che rientra le corde lunghe del modello vicino passano davanti, e il fondo spuntava a macchie
        if i not in s.facce: return 0.
        if i not in s.alberi: t = np.concatenate(s.facce[i]); s.alberi[i] = BVHTree.FromPolygons([Vector(p) for p in t.reshape(-1, 3)], [(3 * j, 3 * j + 1, 3 * j + 2) for j in range(len(t))])
        d = [s.alberi[i].ray_cast(Vector(p + n * .06), Vector(-n), .12)[3] for p, n in zip(P, N)]; d = [x - .06 for x in d if x is not None]; return alto - min(d) if d and min(d) < minimo else 0.

# ---- buio cotto: quanta aria vede ogni vertice entro `lungo` metri (128 direzioni fisse), con l'altra metà e la strada
def direzioni(n=128):
    k = np.arange(n) + .5; f = k * math.pi * (3 - math.sqrt(5)); r = np.sqrt(k / n); return np.stack([r * np.cos(f), r * np.sin(f), np.sqrt(1 - k / n)], 1)   # già pesate col coseno
def buio(pezzi, ombra=(), lungo=.6, forza=.85, n=96, strada=True, dentro_min=.5, porte_min=.8):   # i vetri restano chiari; l'abitacolo non scende sotto dentro_min
    tri = []
    for Z, sp in [*pezzi, *ombra]:
        p = Z.uni()[0]
        if not len(p): continue
        tri.append(p)
        if sp: tri.append((p * [-1, 1, 1])[:, ::-1])
    t = np.concatenate(tri + ([np.array([[[-9, 0, -9], [-9, 0, 9], [9, 0, 9]], [[-9, 0, -9], [9, 0, 9], [9, 0, -9]]], float)] if strada else [])); q = t.reshape(-1, 3)
    T = BVHTree.FromPolygons([Vector(v) for v in q], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(t))], all_triangles=True); D = direzioni(n); memo = {}
    for Z, _ in pezzi:
        for a, (p, nn) in enumerate(zip(Z.p, Z.n)):
            b = Z.b[a]; pm = Z.pm[a]
            for i in range(len(p)):
                if pm[i] in VETRI: continue
                mn = (porte_min if 2 <= Z.z[a][i] <= 5 else dentro_min) if pm[i] == 8 else .8 if pm[i] in (2, 3, 20, 23) else .12   # luci: una parabola chiara riempie il suo vano
                cen = p[i].mean(0)
                for j in range(3):
                    u = nn[i, j]
                    if not u @ u > .5: continue
                    v = p[i, j] + (cen - p[i, j]) * .04; k = (*np.round(v / 1e-3).astype(int), *np.round(u * 20).astype(int)); r = memo.get(k)
                    if r is None:
                        s = np.array([1., 0, 0]) if abs(u[0]) < .8 else np.array([0, 1., 0]); x = np.cross(u, s); x /= np.linalg.norm(x); y = np.cross(u, x); d = D[:, :1] * x + D[:, 1:2] * y + D[:, 2:] * u; o = Vector(v + u * .004); s = 0.
                        for w in d:
                            h = T.ray_cast(o, Vector(w), lungo)
                            if h[0] is not None: s += 1 - (h[3] / lungo)**1.5
                        r = memo[k] = 1 - forza * s / n
                    b[i, j] *= max(mn, r)

# ---- scrittura
class Posto(int): pass   # dove comincia una tabella nel file: a parte dagli altri numeri, così un file si può accodare a un altro
class File:
    def __init__(s): s.buf = bytearray()
    def put(s, a):
        o = len(s.buf); s.buf += a.tobytes(); s.buf += b'\0' * (-len(s.buf) % 4); return Posto(o)
    def unisci(s, o, J):   # accoda il file o; rende la sua descrizione J coi posti nuovi
        d = len(s.buf); s.buf += o.buf; f = lambda q: Posto(q + d) if isinstance(q, Posto) else {k: f(v) for k, v in q.items()} if isinstance(q, dict) else [f(v) for v in q] if isinstance(q, (list, tuple)) else q
        return f(J)
def otta(n):   # normale ottaedrica a 16 bit
    n = n / np.maximum(np.abs(n).sum(1), 1e-12)[:, None]; x, y, z = n.T; g = z < 0
    a = np.where(g, (1 - np.abs(y)) * np.where(x < 0, -1, 1), x); b = np.where(g, (1 - np.abs(x)) * np.where(y < 0, -1, 1), y)
    return np.round(np.stack([a, b], 1) * 32767).astype('<i2')
VETRI = (10, 11, 12, 13, 14, 16)   # 16: tetto di vetro
def fondi(Q, n, b, stretto=.9994, chiaro=14):   # gli spigoli nello stesso punto, con lo stesso colore e pezzo (Q), prendono una normale e un buio soli se quasi uguali (entro 2 gradi e 14/255): così i triangoli vicini hanno i vertici in comune
    g = np.unique(Q, axis=0, return_inverse=True)[1].reshape(-1); o = np.argsort(g, kind='stable'); n, b = n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None], b.copy(); t = np.nonzero(np.diff(g[o], prepend=-1))[0]
    for i, j in zip(t, np.append(t[1:], len(o))):
        L = o[i:j]; L = L[np.argsort(b[L], kind='stable')]
        while len(L) > 1:
            k = (n[L] @ n[L[0]] > stretto) & (b[L] - b[L[0]] <= chiaro); k[0] = True; u = L[k]; L = L[~k]; m = n[u].sum(0); n[u] = m / max(np.linalg.norm(m), 1e-9); b[u] = b[u].mean()
    return n, b
class Passo: scala = SCALA   # il passo delle posizioni della forma che si sta scrivendo: 16 bit bastano fino a 3,27 metri dal centro, chi è più lungo lo raddoppia
def blocco(F, Z, tutto_vetro=False):   # una Zuppa in vertici unici e indici; i vetri in coda
    if Z is None or not len(Z): return None
    p, n, pm, c, b, z = Z.uni(); q = np.round(p / Passo.scala).astype(int)
    ar = np.cross((q[:, 1] - q[:, 0]).astype(float), (q[:, 2] - q[:, 0]).astype(float)); ok = np.linalg.norm(ar, axis=1) > 60   # via i triangoli nulli (meno di 0,3 mm²), ma non le schegge fra tre punti diversi: senza, lì resta una fessura dove si vede sotto
    ok |= np.min([np.abs(q[:, i] - q[:, i - 1]).max(1) for i in range(3)], 0) > 4
    q, n, pm, c, b, z = [a[ok] for a in (q, n, pm, c, b, z)]
    vet = np.isin(pm, VETRI); o = np.argsort(vet, kind='stable'); q, n, pm, c, b, z, vet = [a[o] for a in (q, n, pm, c, b, z, vet)]
    Q = np.concatenate([q.reshape(-1, 3), np.repeat(pm, 3)[:, None], np.round(c.reshape(-1, 3)).astype(int), np.repeat(z, 3)[:, None]], 1).astype(int); n, b = fondi(Q, n.reshape(-1, 3), np.clip(b.reshape(-1), 0, 1) * 255)
    K = np.concatenate([Q[:, :3], np.round(otta(n) / 24.).astype(int) * 24, Q[:, 3:7], np.round(b).astype(int)[:, None], Q[:, 7:]], 1).astype(int)
    U, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    r = np.empty(len(U), int); oo = np.argsort(first, kind='stable'); r[oo] = np.arange(len(U)); U = U[oo]; I = r[inv]; assert len(U) < 65536 and np.abs(U[:, :3]).max() < 32768
    return dict(nv=len(U), ni=len(I), g0=0 if tutto_vetro else int((~vet).sum() * 3), pos=F.put(U[:, 0:3].astype('<i2')), nor=F.put(np.clip(U[:, 3:5], -32767, 32767).astype('<i2')), pm=F.put(U[:, 5].astype('u1')), col=F.put(U[:, 6:10].astype('u1')), pez=F.put(U[:, 10].astype('u1')), idx=F.put(I.astype('<u2')))
def coppia(F, m, i, **k):
    r = {}; a = blocco(F, m, **k); b = blocco(F, i, **k)
    if a: r['meta'] = a
    if b: r['intero'] = b
    return r
def piani(P):   # piani delle porte (bz fra le due, zf davanti, zd dietro): scritti nelle misure, o calcolati come fa js/damage.js
    F = P['L'] / 2; bz = P.get('bz', round(F - (P['dB'] + (P['L'] - P['eC'] - P['dB']) * .42), 4)); return bz, P.get('zf', round(F - P['dA'] - .12, 4)), round(min(P.get('zd', -F + P['eC'] + .2), bz - .9), 4)
def num(x): return str(int(x)) if float(x) == int(x) else repr(round(float(x), 4))
def impronta(P): return '|'.join(k + num(P[k]) for k in sorted(P))
def scrivi(path, F, J):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    b = b'AUTO' + struct.pack('<I', len(j)) + j + bytes(F.buf); z = gzip.compress(b, 9, mtime=0); open(path, 'wb').write(z); print(f'scritto {path}: {len(b)} byte, compressi {len(z)}')   # js/auto.js li apre con DecompressionStream; mtime=0: stesso ingresso, stesso file
