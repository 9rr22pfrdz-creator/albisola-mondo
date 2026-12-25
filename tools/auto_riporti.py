# Pezzi riportati dei mezzi da lavoro (camion, autopompe, corriere): quello che sta fuori dalla pelle della cabina. Telai, serbatoi, furgonature, sponde, serrande, scale, bracci degli specchi, trombe.
# Tratto `riporti`: un elenco di dict con t=nome. Coordinate del gioco in metri: x a sinistra dalla mezzeria, y da terra, z in avanti dal centro del mezzo (non dal muso).
# Voci di tutti:
#   liv     in quali livelli c'è: 'g' guidata, 'v' vicina, 'l' lontana (di norma 'gv')
#   lato    0: a specchio, uno per parte (di norma; quello che attraversa la mezzeria si dà per metà, con x0 = 0); 1 solo a sinistra, -1 solo a destra (le x restano positive)
#   pez     il pezzo dei danni a cui sta attaccato (0 la scocca, 2 la porta, 6 e 7 i paraurti, 8 il portellone)
#   pm, col, buio   codice, colore e ombra come nel resto della ricetta (pm=1: la vernice; pm=3 fanale; pm=20 freccia; 4 e 5 i lampeggianti: con pm=4 il lato destro prende 5)
#   copie   [(dx, dy, dz), ...]: lo stesso pezzo ripetuto
# I pezzi:
#   scatola  x=(a, b), y=(a, b), z=(a, b); via='xXyYzZ': le facce che non si vedono e non si fanno (minuscola: quella verso i valori piccoli); smusso: gli spigoli lunghi tagliati (solo nella guidata), lungo='x'|'y'|'z'; pende=(dx, dy, dz): di quanto la faccia alta è spostata rispetto alla bassa; vuoto=b: della faccia di fuori resta solo un bordo largo b (sopra ci sta una serranda)
#   lastra   p=[quattro punti, in senso antiorario per chi la guarda]; doppia=1: si vede dalle due parti
#   tubo     p=[punti], r: raggio (o (r, r2): schiacciato, il secondo in altezza); lati (guidata, vicina); tappi=0: capi aperti; giro=1: chiuso ad anello
#   cilindro c=centro, r, l=lunghezza, asse 'x'|'y'|'z'; r2: raggio all'altro capo; lati; bordo=(quanto, col): uno smusso ai due capi; tappo: colore delle due basse; via: 'a' o 'b', una base che non si vede
#   onda     una parete a doghe (serrande, sponde, lamiera grecata): x=la x del piano (o x=(a, b) con z una sola: parete di traverso), y=(a, b), z=(a, b); n doghe, fondo: quanto rientra il solco, dorso: quota di doga piena, verso='y' doghe coricate o 'z' in piedi; semplice=1: nella vicina righe dipinte al posto dei solchi (col2)
#   cassa    una furgonatura intera: x=(0, mezza larghezza), y, z; r: raggio degli spigoli in alto e dei due davanti (0 dietro, se non c'è rd); via come nella scatola ('y' il fondo, 'z' la parete dietro); livrea=[[(y0 dietro, y0 davanti), (y1 dietro, y1 davanti), dict(pm, col)]]: fasce di colore nella lamiera di fianco; vuoti=[(z0, z1, y0, y1)] e vuoto_dietro=(x, y0, y1): niente lamiera dietro serrande e sportelli
#   arco     un guscio attorno a una ruota: c=(y, z), r, da, a (gradi da davanti in su), x=(a, b), spessa; orlo: quanto scende il labbro di fuori
#   gomma    una ruota ferma di gomma nera (la gemella di dentro, la scorta): c=(x, y, z), r, l, foro, asse; piena=1: chiusa e con meno giri (se ne vede solo il battistrada)
#   pelle    un pannello curvo: p=[[punti], [punti]...], file di punti tutte lunghe uguali, date in modo che si guardi in antiorario (la fila dopo sta sopra, i punti vanno da sinistra a destra di chi guarda); liscia: gradi (40); doppia=1: si vede dalle due parti (col2: il colore di dietro)
from auto_base import *
from auto_tinte import *
FACCE = dict(x=((0, 0), (0, 3, 7, 4)), X=((0, 1), (1, 5, 6, 2)), y=((1, 0), (0, 4, 5, 1)), Y=((1, 1), (3, 2, 6, 7)), z=((2, 0), (0, 1, 2, 3)), Z=((2, 1), (4, 7, 6, 5)))
def fuori(T, o=None):   # triangoli di un solido: girati in modo che guardino in fuori (dal centro o)
    T = np.asarray(T, float).reshape(-1, 3, 3); o = T.reshape(-1, 3).mean(0) if o is None else o; v = (np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * (T.mean(1) - o)).sum(); return T if v >= 0 else T[:, ::-1]
def rete(G, chiusa=False):
    G = np.asarray(G, float); r, c = G.shape[:2]; return np.array([t for i in range(r - 1) for j in range(c if chiusa else c - 1) for t in ((G[i, j], G[i, (j + 1) % c], G[i + 1, (j + 1) % c]), (G[i, j], G[i + 1, (j + 1) % c], G[i + 1, j]))])
class Riporti:
    def __init__(s, A):
        s.A = A; s.K = A.K; s.hi, s.lo = A.K['minuti'], bool(A.K.get('lontana')); s.liv = 'g' if s.hi else 'l' if s.lo else 'v'
        for a in A.T['riporti']:
            if s.liv not in a.get('liv', 'gv'): continue
            for d in a.get('copie', ((0, 0, 0),)): getattr(s, a['t'])({'pm': 0, 'pez': 0, 'buio': 1., 'col': BIANCO if a.get('pm') else PLAST, **a}, np.array(d, float))
    def metti(s, a, T, liscia=0, n=None, **k):   # T: triangoli già girati in fuori
        T = np.asarray(T, float).reshape(-1, 3, 3)
        if not len(T): return
        n = ammorbidisci(T, liscia) if liscia and n is None else n; q = {**dict(pm=a['pm'], col=a['col'], buio=a['buio'], pez=a['pez']), **k}; l = a.get('lato', 0)
        if not l and q['pm'] != 4: return s.A.Z.add(T, n, **q)
        for v in (1, -1) if not l else (l,):
            m = np.array([v, 1, 1.]); t = T * m; w = None if n is None else n * m; pz = {2: 3, 4: 5}.get(q['pez'], q['pez']) if v < 0 else q['pez']; s.A.I.add(t if v > 0 else t[:, ::-1], None if w is None else w if v > 0 else w[:, ::-1], **{**q, 'pez': pz, 'pm': 5 if q['pm'] == 4 and v < 0 else q['pm']})
    def scatola(s, a, d):
        (x0, x1), (y0, y1), (z0, z1) = [sorted(a[k]) for k in 'xyz']; via = a.get('via', ''); via += 'x' if x0 + d[0] < 1e-6 and 'x' not in via and not a.get('lato') else ''; sm = a.get('smusso', 0) if s.hi else 0
        if sm:   # sezione con gli angoli tagliati, tirata lungo un asse
            k = 'xyz'.index(a.get('lungo', 'z')); u, v = [i for i in range(3) if i != k]; L = [(x0, x1), (y0, y1), (z0, z1)]; (a0, a1), (b0, b1) = L[u], L[v]; p = [(a0 + sm, b0), (a1 - sm, b0), (a1, b0 + sm), (a1, b1 - sm), (a1 - sm, b1), (a0 + sm, b1), (a0, b1 - sm), (a0, b0 + sm)]
            if x0 < 1e-6 and u == 0: p = [(a0, b0), *p[1:5], (a0, b1)]
            def pt(q, w): o = np.zeros(3); o[u], o[v], o[k] = q[0], q[1], w; return o
            G = np.array([[pt(q, w) for q in p] for w in L[k]]); T = rete(G, True); T = [t for t in T if not (x0 < 1e-6 and (np.abs(t[:, 0]) < 1e-9).all())]; T += [(g[0], g[i], g[i + 1])[::e] for g, e in ((G[0], 1), (G[1], -1)) for i in range(1, len(p) - 1)]; T = np.array(T); c = np.array([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]); n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); r = (n * (T.mean(1) - c)).sum(1) < 0; T[r] = T[r][:, ::-1]
            return s.metti(a, s.cornice(a, T, x1, (y0 + sm, y1 - sm, z0, z1)) + d)
        V = np.array([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], float)[[0, 1, 2, 3, 4, 5, 6, 7]]; V[V[:, 1] > (y0 + y1) / 2] += a.get('pende', (0, 0, 0)); c = V.mean(0); T = []
        for f, (_, q) in FACCE.items():
            if f in via: continue
            p = V[list(q)]; n = np.cross(p[1] - p[0], p[2] - p[0]); p = p if n @ (p.mean(0) - c) > 0 else p[::-1]; T += [(p[0], p[1], p[2]), (p[0], p[2], p[3])]
        s.metti(a, s.cornice(a, np.array(T), x1, (y0, y1, z0, z1)) + d if T else T)
    def cornice(s, a, T, X, f):   # (gt69) vuoto=b: della faccia di fuori resta un bordo largo b. In mezzo ci sta sopra una serranda: la lamiera non si vede, e a un colpo la bucherebbe
        b = a.get('vuoto')
        if not b: return T
        (y0, y1, z0, z1), (p0, p1, q0, q1) = f, (f[0] + b, f[1] - b, f[2] + b, f[3] - b); E, I = [(X, y0, z0), (X, y1, z0), (X, y1, z1), (X, y0, z1)], [(X, p0, q0), (X, p1, q0), (X, p1, q1), (X, p0, q1)]
        return np.concatenate([T[~(np.abs(T[:, :, 0] - X) < 1e-6).all(1)], [t for i in range(4) for j in [(i + 1) % 4] for t in ((E[i], E[j], I[j]), (E[i], I[j], I[i]))]])
    # (gt69) la parete piana di una cassa a riquadri suoi. livrea: fasce [(y0 dietro, y0 davanti), (y1 dietro, y1 davanti), colore], dentro la lamiera e non
    # posate sopra: a un colpo si piegano con lei. vuoti: [z0, z1, y0, y1] dietro serrande e sportelli, dove la lamiera non si vede e bucherebbe fuori
    def parete(s, a, T, X, ya, yb, za, zb, d):
        C = T - d; via = (np.abs(C[:, :, 0] - X) < 1e-6).all(1) & (C[:, :, 1] > ya - 1e-6).all(1) & (C[:, :, 1] < yb + 1e-6).all(1) & (C[:, :, 2] > za - 1e-6).all(1) & (C[:, :, 2] < zb + 1e-6).all(1); assert via.any(), 'cassa: parete non trovata'
        L, V = a.get('livrea', []), a.get('vuoti', []); Z = sorted({za, zb, *[z for v in V for z in v[:2]]}); R = sorted({(ya, ya), (yb, yb), *[tuple(q) for l in L for q in l[:2]], *[(y, y) for v in V for y in v[2:4]]}); y = lambda q, z: q[0] + (q[1] - q[0]) * (z - za) / (zb - za)
        for p, q in zip(R, R[1:]):
            k = next((l[2] for l in L if tuple(l[0]) <= p and q <= tuple(l[1])), {}); t = []
            for u, w in zip(Z, Z[1:]):
                if any(v[0] <= u and w <= v[1] and v[2] <= p[0] and q[0] <= v[3] for v in V): continue
                A = [(X, y(p, u), u), (X, y(q, u), u), (X, y(q, w), w), (X, y(p, w), w)]; t += [(A[0], A[1], A[2]), (A[0], A[2], A[3])]
            if t: s.metti(a, np.array(t) + d, n=np.tile([1., 0, 0], (len(t), 3, 1)), **k)
        return T[~via]
    def cassa(s, a, d):   # sezioni lungo z, che davanti (e dietro, con rd) si stringono sull'arco dello spigolo
        (_, X), (y0, y1), (z0, z1) = a['x'], a['y'], a['z']; r, rd, m = a.get('r', .08), a.get('rd', 0), 5 if s.hi else 0 if s.lo else 2; w = np.linspace(0, math.pi / 2, m + 1) if m else np.array([math.pi / 4])
        giro = [(q * (1 - math.cos(v)), z0 + q * (1 - math.sin(v))) for q in (rd,) for v in w] if rd and not s.lo else [(0, z0)]; giro += [(r * (1 - math.cos(v)), z1 - r * (1 - math.sin(v))) for v in w] if not s.lo else [(0, z1)]; e = .02; giro += [(0, z1 - r - e), (0, z0 + rd + e + .02)] * bool(m); giro = sorted(giro, key=lambda q: q[1])   # un filo in piano prima di ogni curva e accanto agli orli, o la loro ombra si spande su tutta la parete
        G = np.array([[(X - i, y0, z), (X - i, y0 + e + .02, z), (X - i, y1 - i - r - e, z), *[(X - i - r + r * math.cos(v), y1 - i - r + r * math.sin(v), z) for v in w], (X - i - r - e, y1 - i, z), (0, y1 - i, z)] if m else [(X, y0, z), (X, y1 - r, z), (X - r, y1, z), (0, y1, z)] for i, z in giro]) + d; T = rete(G); q = T[0]; T = T if np.cross(q[1] - q[0], q[2] - q[0])[0] > 0 else T[:, ::-1]; via = a.get('via', '')
        if m and (a.get('livrea') or a.get('vuoti')): T = s.parete(a, T, X, y0 + e + .02, y1 - r - e, z0 + (rd + e + .02 if rd else e + .02), z1 - r - e, d)
        s.metti(a, T, liscia=40 if m else 0)
        for g, e, k in ((G[0], -1, 'z'), (G[-1], 1, 'Z')):
            if k in via: continue
            if k == 'z' and m and a.get('vuoto_dietro'):   # la parete dietro col vano della serranda: [x, y0, y1]
                x, p, q = a['vuoto_dietro']; z = g[0][2]; h = [v - d for v in g]; A, B, O = np.array([x, p, z - d[2]]), np.array([x, q, z - d[2]]), lambda y: np.array([0, y, z - d[2]])
                t = np.array([(h[0], O(y0), O(p)), (h[0], O(p), A), *[(A if i < 2 else B, h[i], h[i + 1]) for i in range(len(h) - 1)], (A, h[2], B), (B, h[-1], O(q))]); n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])[:, 2]; t = t[np.abs(n) > 1e-9]; n = n[np.abs(n) > 1e-9]; t[n > 0] = t[n > 0][:, ::-1]; s.metti(a, t + d); continue
            g = np.concatenate([g, [[0, g[0][1], g[0][2]]]]); s.metti(a, np.array([(g[-1], g[i], g[i + 1])[::e] for i in range(len(g) - 2)]))
        if 'y' not in via: s.metti(a, [((0, y0, z0) + d, (X, y0, z0) + d, (X, y0, z1) + d), ((0, y0, z0) + d, (X, y0, z1) + d, (0, y0, z1) + d)], col=a.get('sotto', SOTTO))
    def lastra(s, a, d): p = np.array(a['p'], float) + d; T = np.array([(p[0], p[i], p[i + 1]) for i in range(1, len(p) - 1)]); n = np.cross(T[0, 1] - T[0, 0], T[0, 2] - T[0, 0]); n = n / np.linalg.norm(n) * .003 if a.get('doppia') else 0 * n; s.metti(a, T + n); a.get('doppia') and s.metti(a, T[:, ::-1] - n)
    def pelle(s, a, d):
        T = rete(np.array(a['p'], float) + d); w = a.get('liscia', 40); s.metti(a, T, liscia=w)
        if a.get('doppia'): n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n = n / np.linalg.norm(n, axis=1)[:, None] * .004; s.metti(a, T[:, ::-1] - n[:, None], liscia=w, col=a.get('col2', a['col']))
    def tubo(s, a, d):
        P = np.array(a['p'], float) + d; r = a['r']; r, r2 = r if isinstance(r, tuple) else (r, r); m = a.get('lati', (6, 4)); m = 3 if s.lo else m[0 if s.hi else 1]; G = []; gi = a.get('giro'); n = len(P); su = np.array(a.get('su', (0, 1., 0)))
        for i, p in enumerate(P):
            q0, q1 = (P[i - 1], P[(i + 1) % n]) if gi else (P[max(i - 1, 0)], P[min(i + 1, n - 1)]); a0, a1 = [v / max(np.linalg.norm(v), 1e-9) for v in (p - q0, q1 - p)]; t = q1 - q0; t = t / np.linalg.norm(t); k = 1 / max(.5, math.sqrt((1 + min(1, a0 @ a1)) / 2)) if (gi or 0 < i < n - 1) else 1
            u = np.cross(t, su) if abs(t @ su) < .95 else np.cross(t, [0, 0, 1.] if abs(t[2]) < .9 else [1., 0, 0]); u /= np.linalg.norm(u); v = np.cross(u, t); G.append([p + (u * r * math.cos(w) + v * r2 * math.sin(w)) * k for w in np.arange(m) / m * 2 * math.pi + math.pi / m])
        G = np.array(G + (G[:1] if gi else [])); T = rete(G, True); c = P.mean(0) if gi else None; T = T if gi is None or not gi else T
        o = G[0].mean(0); b = G[0, 0] - o; f = np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0]) @ b; T = T if f > 0 else T[:, ::-1]
        s.metti(a, T, liscia=50 if m > 4 else 10)
        if a.get('tappi', 1) and not gi:
            for g, dr in ((G[0], P[0] - P[1]), (G[-1], P[-1] - P[-2])): t = np.array([(g[0], g[i], g[i + 1]) for i in range(1, m - 1)]); s.metti(a, t if np.cross(t[0, 1] - t[0, 0], t[0, 2] - t[0, 0]) @ dr > 0 else t[:, ::-1])
    def cilindro(s, a, d):
        c = np.array(a['c'], float) + d; m = a.get('lati', (16, 8, 5)); m = m[0 if s.hi else 2 if s.lo else 1]; k = 'xyz'.index(a.get('asse', 'y')); r, r2, l = a['r'], a.get('r2', a['r']), a['l'] / 2; u, v = (k + 1) % 3, (k + 2) % 3; w = np.arange(m) / m * 2 * math.pi + math.pi / m; bo, bc = a.get('bordo', (0, None)) if s.hi else (0, None)
        def cer(q, h): g = np.zeros((m, 3)); g[:, k] = h; g[:, u] = q * np.cos(w); g[:, v] = q * np.sin(w); return g + c
        L = [cer(r, -l), cer(r2, l)] if not bo else [cer(r - bo, -l), cer(r, -l + bo), cer(r2, l - bo), cer(r2 - bo, l)]; T = [rete(np.array([p, q]), True) for p, q in zip(L, L[1:])]
        for i, t in enumerate(T): s.metti(a, t, liscia=50, **(dict(col=bc) if bo and bc and i != 1 else {}))
        for g, e, x in ((L[0], -1, 'a'), (L[-1], 1, 'b')):
            if x not in a.get('via', ''): s.metti(a, np.array([(g[0], g[i], g[i + 1])[::e] for i in range(1, m - 1)]), **(dict(col=a['tappo']) if 'tappo' in a else {}))
    def onda(s, a, d):
        trav = isinstance(a['x'], tuple); n = a['n'] if s.hi or a.get('uguale') else max(2, a['n'] // 3); fo, do = a.get('fondo', .010), a.get('dorso', .7); cor = a.get('verso', 'y') == 'y'; (y0, y1), (u0, u1) = a['y'], a['x'] if trav else a['z']; w0, w1 = (y0, y1) if cor else (u0, u1); h = (w1 - w0) / n; e = min(.25 * (1 - do), .2); se = a.get('semplice') and not s.hi
        L = [(w0, 0)] if not se else [(w0, 0), (w1, 0)]
        for i in range(n) if not se else (): b = w0 + h * i; L += [(b + h * do, 0), (b + h * (do + e), fo), (b + h * (1 - e), fo), (b + h, 0)] if s.hi else [(b + h * do, 0), (b + h * (do + 1) / 2, fo), (b + h, 0)]
        P = lambda w, f, t: (((t, w, 0) if cor else (w, t, 0)) if trav else ((0, w, t) if cor else (0, t, w)), f); k = a.get('guarda', 1)   # guarda: 1 verso fuori (o in avanti), -1 verso dentro (o indietro)
        def pt(w, f, t): p = np.array(P(w, f, t)[0], float); p[2 if trav else 0] = (a['z'] if trav else a['x']) - f * k; return p
        t0, t1 = (u0, u1) if cor else (y0, y1); G = np.array([[pt(w, f, t) for t in (t0, t1)] for w, f in L]) + d; T = rete(G); dr = np.zeros(3); dr[2 if trav else 0] = k; T = T if np.cross(T[0, 1] - T[0, 0], T[0, 2] - T[0, 0]) @ dr > 0 else T[:, ::-1]; s.metti(a, T, liscia=20)
        if se and not s.lo:   # righe scure posate
            for i in range(1, n): b = w0 + h * i; q = np.array([pt(b - h * .10, -.003, t0), pt(b + h * .10, -.003, t0), pt(b + h * .10, -.003, t1), pt(b - h * .10, -.003, t1)]) + d; t = np.array([(q[0], q[1], q[2]), (q[0], q[2], q[3])]); s.metti(a, t if np.cross(t[0, 1] - t[0, 0], t[0, 2] - t[0, 0]) @ dr > 0 else t[:, ::-1], col=a.get('col2', tuple(int(v * .55) for v in a['col'])))
    def arco(s, a, d):
        y, z = a['c']; r, (x0, x1), sp, m = a['r'], a['x'], a.get('spessa', .012), 14 if s.hi else 3 if s.lo else 6; w = np.radians(np.linspace(a['da'], a['a'], m + 1)); C = lambda x, q: np.stack([0 * w + x, y + q * np.sin(w), z + q * np.cos(w)], 1) + d; o = a.get('orlo', .03)
        def gira(G, verso, **k): T = rete(np.array(G)); q = T[len(T) // 2]; T = T if np.cross(q[1] - q[0], q[2] - q[0]) @ verso(q.mean(0)) > 0 else T[:, ::-1]; s.metti(a, T, liscia=40, **k)
        rad = lambda p: np.array([0, p[1] - y - d[1], p[2] - z - d[2]]); gira([C(x0, r), C(x1, r)], rad); gira([C(x1, r), C(x1 + .003, r - o)], lambda p: np.array([1., 0, 0])); s.lo or gira([C(x0, r - sp), C(x1, r - sp)], lambda p: -rad(p), col=VANO, buio=.5)
        s.lo or a.get('chiuso') and gira([C(x0, r), C(x0, r - a['chiuso'])], lambda p: np.array([1., 0, 0]), col=VANO, buio=.5)
        for i in (0, -1) if not s.lo else (): q = [C(x, h)[i] for x, h in ((x0, r), (x1, r), (x1, r - sp), (x0, r - sp))]; t = np.array([(q[0], q[1], q[2]), (q[0], q[2], q[3])]); tg = (C(x0, r)[0] - C(x0, r)[1]) * (1 if i == 0 else 1); tg = tg if i == 0 else C(x0, r)[-1] - C(x0, r)[-2]; s.metti(a, t if np.cross(t[0, 1] - t[0, 0], t[0, 2] - t[0, 0]) @ tg > 0 else t[:, ::-1])
    def gomma(s, a, d):
        c = np.array(a['c'], float) + d; r, h, fo, m = a['r'], a['l'] / 2, a.get('foro', .58), (14 if a.get('piena') else 18) if s.hi else 8 if s.lo else 10; hi = s.hi and not a.get('piena'); k = 'xyz'.index(a.get('asse', 'x')); u, v = (k + 1) % 3, (k + 2) % 3; w = np.arange(m) / m * 2 * math.pi
        def cer(q, x): g = np.zeros((m, 3)); g[:, k] = x; g[:, u] = q * np.cos(w); g[:, v] = q * np.sin(w); return g + c
        G = np.array([cer(q * r, x * h) for q, x in (((fo, -.9), (.80, -1), (.985, -.82), (1, -.7), (1, .7), (.985, .82), (.80, 1), (fo, .9)) if hi else ((.80, -1), (1, -.76), (1, .76), (.80, 1)))]); T = rete(G, True); q = T[len(T) // 2]; T = T if np.cross(q[1] - q[0], q[2] - q[0]) @ (q.mean(0) - c) > 0 else T[:, ::-1]; s.metti({**a, 'col': a['col'] if a['col'] != PLAST else (24, 24, 25)}, T, liscia=50)
        if a.get('disco'):
            for e in (1, -1): p = cer(r * (fo if hi else .80), .55 * h * e if hi else h * e); s.metti({**a, 'col': a['disco']}, np.array([(p[0], p[i], p[i + 1])[::e] for i in range(1, m - 1)]))
