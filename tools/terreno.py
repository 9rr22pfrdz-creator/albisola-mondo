"""Quote del terreno come nella carta regionale (gt88). Il terreno del gioco viene da un modello a maglie di 5 m, smussato: sull'asse delle vie grandi e' giusto (7 cm), ma ai bordi, sulle vie piccole e
accanto ai muri sbaglia anche di metri. Qui il terreno si corregge con le misure che valgono nel punto (bordi delle strade in 3D e quote al suolo isolate; NON le quote scritte sui palazzi, vedi
tools/rilievo/incongruenze.py): si cerca la correzione piu' liscia che passa per le misure, spezzata dove la carta ha un muro di sostegno, e che torna a zero in LUNG metri.
    python3 tools/terreno.py            corregge (rilanciabile: riparte dai dati di prima, tools/rilievo/terreno_prima.json)
    python3 tools/terreno.py --togli    rimette tutto com'era
    python3 tools/terreno.py --rete     dopo corsie.py: le quote del traffico (data/net.json) seguono il terreno corretto
    python3 tools/terreno.py --prova DIR   non scrive niente: salva la correzione in DIR/quote.npy
Va prima di salti.py; per annullare: ponti, muri, salti e poi questo."""
import functools, json, math, os, re, sys
import numpy as np, shapely
from scipy import sparse, ndimage
from scipy.sparse.linalg import cg
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.join(ROOT, 'tools', 'rilievo'))
import incongruenze as I
PRIMA = os.path.join(ROOT, 'tools', 'rilievo', 'terreno_prima.json'); TRATTI = os.path.join(ROOT, 'tools', 'rilievo', 'muraglie_tratti.json'); G = 2.5
ZONE = [(-1700, -1900, 800, 1000)]   # le zone gia' rilevate; le altre quando si fanno
LUNG = 15.; TAGLIO = .002; MAX = 16.   # ritorno a zero; quanto passa attraverso un muro; oltre MAX non e' una correzione ma un'altra cosa (ponte, galleria)
# posti da lasciare come sono: (x, z, raggio, perche')
FERMI = [(-140, 890, 130, 'piazzale Marinetti, tools/salti.py')] + [(x, z, 15, 'passeggiata a levante, tools/salti.py') for x, z in ((172, 872), (190, 868), (210, 863), (230, 857), (250, 853), (270, 849), (290, 846), (310, 841), (330, 837), (350, 832), (370, 827), (390, 823), (410, 820), (430, 817))]
# muri della carta la cui quota e' la testa di un muro di cinta o di una scala, non il terreno di sopra: (x, z, raggio, perche')
FALSI = [(269, 820, 4, "cinta fra via Balbi e il cortile: le quote al suolo li' attorno sono 3-4,5 m"), (294, 809, 4, 'scala della casa sul giardino')]
# dove il muro si interrompe, il resto del tratto si fa: (x, z, raggio, perche')
# muri che la carta ha disegnato al contrario (il terreno alto dalla parte sbagliata): lo dicono insieme le quote misurate dei due lati e il versante di partenza; elenco di tools/rilievo/muri_girati.py
GIRATI = [(-1329.2, -1628.45), (-1381.9, -1287.1), (-1392.1, -1508.5), (-1369.2, -1520.5), (-1148.7, -1385.3), (-1156.6, -1373.7), (-1339.0, -1621.4), (-858.5, -1295.0), (-130.7, -1793.2), (-1155.9, 510.2), (313.4, 210.7), (80, 301.6), (191, 267.3), (203, 261.3), (46, 322.5)]
VARCHI = [(-46.75, 254.45, 7, 'imbocco nord del sottopasso pedonale'), (-1421, 1036, 16, 'via Nomaxio: la via del gioco sta 3 m a ponente di quella vera e il muro finirebbe in mezzo')]
FINTI = {460690728, '144256767x35'}   # impalcati bassi sopra via dei Siri che non esistono
f_ = lambda i, j: os.path.join(ROOT, 'data', 't', f'{i}_{j}.json')
def autostrada(Z):
    P = []
    for e in I.carta('aree_str'):
        p = e['properties']
        if 'utostrad' in (p.get('def_class_funz') or '') or 'ponte' in (p.get('def_sede') or '').lower() or 'galler' in (p.get('def_sede') or '').lower() or (p.get('def_livello') or '').lower().startswith('in '):
            for r in I.anelli(e['geometry']['coordinates']):
                q = [I.mx(c[0], c[1]) for c in r]
                if len(q) > 3 and any(Z[0] < a < Z[2] and Z[1] < b < Z[3] for a, b in q): P.append(Polygon(q).buffer(0))
    return P
def unisci(L, D=2.6):
    """La carta spezza spesso un muro in piu' tratti con un varco di uno o due metri (via Lanfranco): si attaccano capo con coda, se vanno nello stesso verso e la cima non salta."""
    L = [([*q], t) for q, t in L]; mosso = True
    while mosso:
        mosso = False
        for a in range(len(L)):
            p = L[a][0]; u = (p[-1][0] - p[-2][0], p[-1][1] - p[-2][1]); best = None
            for b in range(len(L)):
                q = L[b][0]; d = math.dist(p[-1][:2], q[0][:2])
                if a == b or d > D or abs(p[-1][2] - q[0][2]) > max(.6, d * .7): continue
                v = (q[1][0] - q[0][0], q[1][1] - q[0][1]); c = (u[0] * v[0] + u[1] * v[1]) / (math.hypot(*u) * math.hypot(*v) or 1); w = (q[0][0] - p[-1][0], q[0][1] - p[-1][1])
                if c < .5 or d > .3 and (u[0] * w[0] + u[1] * w[1]) / (math.hypot(*u) * d or 1) < .5: continue
                if best is None or d < best[0]: best = d, b
            if best: b = best[1]; q = L[b][0]; L[a] = (p + (q if best[0] > .05 else q[1:]), L[a][1]); L.pop(b); mosso = True; break
    return L
@functools.lru_cache(None)
def muri(Z, terra=True):
    """Muri di sostegno della carta: linee (x, z, cima) col terreno di sopra a sinistra nel senso di shapely (in pianta, col nord in alto, a destra). Sopra il terreno sta alla quota della cima:
    provato sulle misure accanto ai muri, scarto tipico 3 cm; dall'altra parte sta ai piedi, 2,7 m piu' giu'."""
    A = STRtree([p.buffer(6) for p in autostrada(Z)]); L = []
    for e in I.carta('sostegni'):
        t = e['properties']['def_tipo']; c = e['geometry']['coordinates']
        if t == "Muri d'ala" or t.startswith('Terr') and not terra: continue
        for r in I.anelli([c] if e['geometry']['type'] == 'LineString' else c):
            q = [(*I.mx(a[0], a[1]), a[2]) for a in r]; q = [a for k, a in enumerate(q) if not k or math.dist(a[:2], q[k - 1][:2]) > .05]
            if len(q) < 2 or not any(Z[0] < a[0] < Z[2] and Z[1] < a[1] < Z[3] for a in q): continue
            l = LineString([a[:2] for a in q])
            if len(A.query(l, predicate='intersects')) or any(l.distance(Point(a, b)) < R for a, b, R, _ in FERMI + FALSI): continue
            L.append((q[::-1] if any(l.distance(Point(*g)) < .8 for g in GIRATI) else q, t))
    return unisci(L)
class Muri:   # le linee dei muri: chi vede chi
    def __init__(s, Z): s.M = [(LineString([a[:2] for a in q]), [a[2] for a in q], t) for q, t in muri(Z)]; s.L = [m[0] for m in s.M]; s.T = STRtree(s.L); s.d = [np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(l.coords, l.coords[1:])])] for l in s.L]
    def coperti(s, A, B):   # per ogni coppia di punti: c'e' un muro in mezzo?
        k = np.zeros(len(A), bool); k[np.unique(s.T.query(shapely.linestrings(np.stack([A, B], 1)), predicate='intersects')[0])] = 1; return k
def pesi(P, X0, Z0, NX, NZ, ok, U):
    """Per ogni punto i quattro nodi della sua cella e il peso di ciascuno, saltando quelli dall'altra parte di un muro; se non ne resta nessuno si guarda nelle celle accanto."""
    u, v = (P[:, 0] - X0) / G, (P[:, 1] - Z0) / G; i, j = np.clip(u.astype(int), 1, NX - 3), np.clip(v.astype(int), 1, NZ - 3); di, dj = (a.ravel() for a in np.meshgrid(np.arange(-1, 3), np.arange(-1, 3))); ii, jj = i[:, None] + di, j[:, None] + dj
    A = np.repeat(P[:, :2], 16, 0); B = np.stack([X0 + ii.ravel() * G, Z0 + jj.ravel() * G], 1); vis = ~U.coperti(A, B).reshape(-1, 16) & ok[jj, ii]; e = np.hypot(u[:, None] - ii, v[:, None] - jj)
    bil = np.clip(1 - abs(u[:, None] - ii), 0, 1) * np.clip(1 - abs(v[:, None] - jj), 0, 1); w = np.where(vis, bil, 0); s = w.sum(1); w2 = np.where(vis & (e < 1.7), 1 / (e + .1) ** 2, 0); w = np.where((s > .12)[:, None], w, w2); s = w.sum(1); return jj * NX + ii, w / np.maximum(s, 1e-9)[:, None], s > 0
BORDO = 90.   # (gt94) oltre il confine della zona la correzione cala fino a niente in questi metri: prima finiva di colpo, e le vie a cavallo restavano inchiodate alle misure
def fuori(Z, x, z): return np.maximum(np.maximum(Z[0] - x, x - Z[2]), np.maximum(Z[1] - z, z - Z[3])).clip(0)
def sfuma(Z, x, z): t = np.clip(1 - fuori(Z, x, z) / BORDO, 0, 1); return t * t * (3 - 2 * t)
def campo(Z, parla=print):
    X0, Z0, X1, Z1 = Z[0] - 120, Z[1] - 120, Z[2] + 220, Z[3] + 220; NX, NZ = int((X1 - X0) / G) + 1, int((Z1 - Z0) / G) + 1; H = np.full((NZ, NX), np.nan)
    for i in range(int((X0 + 6800) // 200), int((X1 + 6800) // 200) + 1):
        for j in range(int((Z0 + 2800) // 200), int((Z1 + 2800) // 200) + 1):
            t = I.riq(-6799 + i * 200, -2799 + j * 200)
            if not t: continue
            c0, r0 = round((t['ox'] - X0) / G), round((t['oz'] - Z0) / G); h = np.array(t['h'], float).reshape(81, 81) * .05; a, b = max(0, r0), min(NZ, r0 + 81); c, d = max(0, c0), min(NX, c0 + 81)
            if a < b and c < d: H[a:b, c:d] = h[a - r0:b - r0, c - c0:d - c0]
    ok = np.isfinite(H); U = Muri(Z); base = lambda P: ndimage.map_coordinates(np.where(ok, H, 0), [(P[:, 1] - Z0) / G, (P[:, 0] - X0) / G], order=1)
    A = STRtree([p.buffer(6) for p in autostrada(Z)]); fuori = lambda x, z: any(math.hypot(x - a, z - b) < r for a, b, r, _ in FERMI + VARCHI)
    Q = [(o[0], o[1], o[3], 12.) for o in I.cerca(*Z, S=-1)[0] if o[5] == 'punto']   # quote isolate
    for nome in ('aree_str', 'misto'):   # bordi delle strade in 3D, portati 70 cm dentro la strada: il muro sta spesso proprio sul bordo
        for e in I.carta(nome):
            if not isinstance(e['geometry']['coordinates'][0], list): continue
            for buco, r in ((n > 0, r) for g in ([e['geometry']['coordinates']] if e['geometry']['type'] == 'Polygon' else e['geometry']['coordinates'] if e['geometry']['type'] == 'MultiPolygon' else []) for n, r in enumerate(g)):
                if len(r) < 4 or len(r[0]) < 3: continue
                q = [(*I.mx(c[0], c[1]), c[2]) for c in r]
                if not any(Z[0] < c[0] < Z[2] and Z[1] < c[1] < Z[3] for c in q): continue
                ar = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])); s = 1 if (ar > 0) != buco else -1
                for a, b in zip(q, q[1:]):
                    l = math.dist(a[:2], b[:2])
                    if l < .4: continue
                    n = max(1, round(l / 3)); Q += [(a[0] + (b[0] - a[0]) * f - s * (b[1] - a[1]) / l * .7, a[1] + (b[1] - a[1]) * f + s * (b[0] - a[0]) / l * .7, a[2] + (b[2] - a[2]) * f, 6.) for f in ((k + .5) / n for k in range(n))]
    Q = np.array([q for q in Q if Z[0] < q[0] < Z[2] and Z[1] < q[1] < Z[3] and q[2] > .3 and not fuori(q[0], q[1])]); via = np.ones(len(Q), bool); via[np.unique(A.query(shapely.points(Q[:, :2]), predicate='intersects')[0])] = 0; Q = Q[via]; e = Q[:, 2] - base(Q); Q = Q[abs(e) < MAX]; nq = len(Q)
    # sopra i muri: i nodi della fascia alta stanno alla quota della cima
    jj, ii = np.mgrid[:NZ, :NX]; N_ = np.stack([X0 + ii.ravel() * G, Z0 + jj.ravel() * G], 1); N_ = N_[ok.ravel()]; a, b = U.T.query(shapely.points(N_), predicate='dwithin', distance=3.3); best = {}
    for k, m in zip(a, b):
        l = U.L[m]; p = Point(N_[k]); s = l.project(p); f = l.interpolate(s); d = p.distance(f)
        if s < .02 or s > l.length - .02 and d > 1: continue
        u, v = l.interpolate(max(0, s - .2)), l.interpolate(min(l.length, s + .2)); su = -(v.y - u.y) * (p.x - f.x) + (v.x - u.x) * (p.y - f.y) > 0
        if k not in best or d < best[k][0]: best[k] = (d, su, float(np.interp(s, U.d[m], U.M[m][1])), f.x, f.y)
    C = np.array([(*N_[k], v[2], 5.) for k, v in best.items() if v[1] and not fuori(*N_[k])]); e = C[:, 2] - base(C); C = C[abs(e) < MAX]; Q = np.concatenate([Q, C]); parla('misure', nq, 'nodi sopra i muri', len(C))
    # testate dei ponti: hanno la quota dell'impalcato, li' il terreno non si tocca. Gli assi delle vie senza misure entro 6 m restano dove sono
    B = [(b['p'][k], b['p'][k + 1]) for i in range(int((Z[0] + 6800) // 200), int((Z[2] + 6800) // 200) + 1) for j in range(int((Z[1] + 2800) // 200), int((Z[3] + 2800) // 200) + 1) for b in (I.riq(-6799 + i * 200, -2799 + j * 200) or {}).get('br', []) if len(b.get('p') or []) >= 6 for k in (0, len(b['p']) - 3)]
    if B: Q = np.delete(Q, np.unique(STRtree(shapely.points(Q[:, :2])).query(shapely.points(B), predicate='dwithin', distance=6.)[1]), 0)
    TM = STRtree(shapely.points(Q[:, :2])); F = []
    for i in range(int((Z[0] + 6800) // 200), int((Z[2] + 6800) // 200) + 1):
        for j in range(int((Z[1] + 2800) // 200), int((Z[3] + 2800) // 200) + 1):
            for r in (I.riq(-6799 + i * 200, -2799 + j * 200) or {}).get('rd', []):
                q = r[4]
                if len(q) < 4: continue
                l = LineString(list(zip(q[::2], q[1::2]))); F += [l.interpolate(k * 2.5).coords[0] for k in range(int(l.length / 2.5) + 1)]
    F = np.array(F); far = np.ones(len(F), bool); far[TM.query(shapely.points(F), predicate='dwithin', distance=6.)[0]] = 0; F = F[far]
    P = np.concatenate([np.column_stack([Q[:, :2], Q[:, 2] - base(Q), Q[:, 3]]), np.column_stack([F, np.zeros(len(F)), np.full(len(F), 4.)])] + ([[(x, z, 0., 40.) for x, z in B]] if B else []))
    P = P[(P[:, 0] > X0 + G) & (P[:, 0] < X1 - 2 * G) & (P[:, 1] > Z0 + G) & (P[:, 1] < Z1 - 2 * G)]
    N = NX * NZ; q = np.arange(N).reshape(NZ, NX); a = np.concatenate([q[:, :-1].ravel(), q[:-1].ravel()]); b = np.concatenate([q[:, 1:].ravel(), q[1:].ravel()]); k = ok.ravel()[a] & ok.ravel()[b]; a, b = a[k], b[k]; xz = np.stack([X0 + ii.ravel() * G, Z0 + jj.ravel() * G], 1); w = np.where(U.coperti(xz[a], xz[b]), TAGLIO, 1.)
    K = sparse.coo_matrix((np.concatenate([w, w, -w, -w]), (np.concatenate([a, b, a, b]), np.concatenate([a, b, b, a]))), shape=(N, N)).tocsr() + sparse.identity(N) * (G / LUNG) ** 2
    ix, c, s = pesi(P, X0, Z0, NX, NZ, ok, U); ix, c, y, W0 = ix[s], c[s], P[s, 2], P[s, 3]; J = sparse.csr_matrix((c.ravel(), (np.repeat(np.arange(len(y)), 16), ix.ravel())), shape=(len(y), N)); W = W0.copy(); r = None
    for giro in range(4):   # le misure che contraddicono le vicine perdono peso
        M = K + J.T @ sparse.diags(W) @ J; r, _ = cg(M, J.T @ (W * y), x0=r, rtol=1e-5, maxiter=3000, M=sparse.diags(1 / M.diagonal())); e = J @ r - y; W = W0 / (1 + (e / 1.2) ** 2)
    r = r.reshape(NZ, NX); r[~ok] = 0; r[abs(r) < .06] = 0; J_ = J @ r.ravel(); r *= sfuma(Z, X0 + np.arange(NX)[None] * G, Z0 + np.arange(NZ)[:, None] * G); e = J_ - y; parla('scarto dalle misure: prima', np.percentile(abs(y), [50, 90, 99]).round(2), 'dopo', np.percentile(abs(e), [50, 90, 99]).round(2), '| oltre 80 cm', int((abs(y) > .8).sum()), '->', int((abs(e) > .8).sum()))
    parla('nodi cambiati di oltre 10 cm', int((abs(r) > .1).sum()), 'oltre 1 m', int((abs(r) > 1).sum()), 'estremi', r.min().round(1), r.max().round(1))
    def visto(x, z):   # terreno corretto in punti qualunque, senza guardare oltre i muri
        P = np.column_stack([np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(z, float))]); ix, c, s = pesi(P, X0, Z0, NX, NZ, ok, U); m = (P[:, 0] > X0 + 2 * G) & (P[:, 0] < X0 + (NX - 4) * G) & (P[:, 1] > Z0 + 2 * G) & (P[:, 1] < Z0 + (NZ - 4) * G); return np.where(m & s & np.isfinite(H.ravel()[ix[:, 5]]), base(P) + (c * r.ravel()[ix]).sum(1), np.nan)
    return X0, Z0, r, H, visto
CLASSE = dict(primary=(9, 4.), secondary=(8, 3.5), tertiary=(7, 3.), unclassified=(5, 2.8), residential=(5, 2.8), service=(3, 1.8), track=(1, 1.5))
def appoggia(Z, pr, D):
    """I finti ponti: pezzi di impalcato a filo di terra che build_world.py metteva dove il terreno smussato cadeva sotto l'asfalto. Tenevano fermo il suolo alla quota sbagliata: qui tornano strade.
    Restano solo quelli attaccati a un ponte vero."""
    import vie_quote; finto = lambda b: (b['id'] in FINTI or (m := re.search(r'x(\d+)$', str(b['id']))) and int(m[1]) >= 600) and b['hw'] in CLASSE and len(b.get('p') or []) >= 6; asse = lambda b: LineString(list(zip(b['p'][::3], b['p'][2::3]))); R = list(vie_quote.riquadri(Z)); veri = [asse(b) for _, t in R for b in t.get('br', []) if len(b.get('p') or []) >= 6 and not finto(b)]; n = set()
    for k, t in R:
        F = [b for b in t.get('br', []) if finto(b) and all(asse(b).distance(v) > 1 for v in veri)]
        if not F: continue
        v = pr.setdefault(k, {}); v['br'] = t['br']; v['rd'] = len(t['rd']); t['br'] = [b for b in t['br'] if b not in F]; D[k] = t
        for b in F:
            l = asse(b); vic = [r for r in t['rd'][:v['rd']] if len(r[4]) >= 4 and min(Point(r[4][q], r[4][q + 1]).distance(Point(c)) for q in (0, len(r[4]) - 2) for c in (l.coords[0], l.coords[-1])) < .6]; r = max(vic, key=lambda r: r[1], default=None)
            t['rd'].append([r[0] if r else '', *(r[1:3] if r else CLASSE[b['hw']]), 0, [w for m, w in enumerate(b['p']) if m % 3 != 1]]); n.add(b['id'])
    print('finti ponti appoggiati a terra:', len(n))
def rete():   # si puo' rilanciare: riconosce una quota a raso sia dal terreno di prima sia da quello nuovo
    pr = json.load(open(PRIMA)); f = os.path.join(ROOT, 'data', 'net.json'); net = json.load(open(f)); n = 0; V = {}; FI = []
    for k, v in pr.items():
        t = I.riq(*(-6799 + int(k.split('_')[0]) * 200, -2799 + int(k.split('_')[1]) * 200)); h = np.array(t['h'], float).reshape(81, 81) * .05; o = h.copy()
        for q, y in v.items():
            if q[0].isdigit(): o[int(q) // 81, int(q) % 81] = y * .05
        V[k] = t, h, o
        for b in v.get('br', []):
            if all(b['id'] != c['id'] for c in t['br']): FI.append((LineString(list(zip(b['p'][::3], b['p'][2::3]))), b))
    TF = STRtree([f[0] for f in FI])
    for e in net['edges']:
        for p in e:
            if not isinstance(p, list) or len(p) < 6 or len(p) % 3: continue
            for m in range(0, len(p) - 2, 3):
                k = f'{int((p[m] + 6800) // 200)}_{int((p[m + 1] + 2800) // 200)}'
                if not p[m + 2] or k not in V: continue
                P = Point(p[m], p[m + 1]); finto = any(FI[u][0].distance(P) < FI[u][1]['w'] / 2 + 1 and abs(p[m + 2] - np.interp(FI[u][0].project(P), [FI[u][0].project(Point(a, b)) for a, b in FI[u][0].coords], FI[u][1]['p'][1::3])) < 1 for u in TF.query(P, predicate='dwithin', distance=6.))
                t, h, o = V[k]; c = [[(p[m + 1] - t['oz']) / G], [(p[m] - t['ox']) / G]]; a, b = (float(ndimage.map_coordinates(q, c, order=1, mode='nearest')[0]) for q in (h, o))
                if (finto or abs(a - b) > .1 and min(abs(p[m + 2] - a), abs(p[m + 2] - b)) < .6) and abs(p[m + 2] - a) > .05: p[m + 2] = round(a, 2); n += 1
            break
    json.dump(net, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('rete: quote allineate', n)
def main():
    if '--rete' in sys.argv: return rete()
    import vie_quote
    pr = json.load(open(PRIMA)) if os.path.exists(PRIMA) else {}; D = {}
    for k, v in pr.items():
        t = D[k] = json.load(open(f_(*k.split('_'))))
        for q, y in v.items():
            if q == 'br': t['br'] = y
            elif q == 'rd': del t['rd'][y:]
            elif q[0] == 'w': w = t['wl'][int(q[1:])]; w[next(m for m, p in enumerate(w) if isinstance(p, list))] = y
            else: t['h'][int(q)] = y
        i, j = map(int, k.split('_')); I.T[i, j] = t
    pr = {}
    if '--prova' in sys.argv: appoggia(ZONE[0], pr, D); X0, Z0, r, H, visto = campo(ZONE[0]); F, M = vie_quote.nodi(ZONE[0], X0, Z0, H + r, H, visto); r = np.where(np.isfinite(F), F - H, 0); json.dump(M, open(sys.argv[-1] + '/tratti.json', 'w')); np.savez(sys.argv[-1] + '/quote.npz', X0=X0, Z0=Z0, r=r, H=H); return
    if '--togli' not in sys.argv:
        for Z in ZONE:
            appoggia(Z, pr, D); X0, Z0, r, H, visto = campo(Z); NZ, NX = r.shape; F, M = vie_quote.nodi(Z, X0, Z0, H + r, H, visto); r = np.where(np.isfinite(F), F - H, 0); r[abs(r) < .03] = 0; json.dump(M, open(TRATTI, 'w'), separators=(',', ':'))
            for i in range(int((X0 + 6800) // 200), int((X0 + NX * G + 6800) // 200) + 1):
                for j in range(int((Z0 + 2800) // 200), int((Z0 + NZ * G + 2800) // 200) + 1):
                    t = I.riq(-6799 + i * 200, -2799 + j * 200)
                    if not t: continue
                    c0, r0 = round((t['ox'] - X0) / G), round((t['oz'] - Z0) / G); v = pr.setdefault(f'{i}_{j}', {})
                    for a in range(max(0, -r0), min(81, NZ - r0)):
                        for b in range(max(0, -c0), min(81, NX - c0)):
                            e = r[r0 + a, c0 + b]
                            if e: q = a * 81 + b; y = round(t['h'][q] + e * 20); (y != t['h'][q]) and (v.setdefault(str(q), t['h'][q]), t['h'].__setitem__(q, y))
                    for n, w in enumerate(t.get('wl', [])):   # muri e guard-rail con la quota scritta: seguono il terreno
                        if not 9 <= w[0] <= 13: continue
                        k = next(m for m, p in enumerate(w) if isinstance(p, list)); p = list(w[k]); e = [float(ndimage.map_coordinates(r, [[(p[m + 1] - Z0) / G], [(p[m] - X0) / G]], order=1)[0]) for m in range(0, len(p) - 2, 3)]
                        if max(map(abs, e), default=0) > .15: v[f'w{n}'] = w[k]; w[k] = [round(q + e[m // 3], 2) if m % 3 == 2 else q for m, q in enumerate(p)]
                    if v: D[f'{i}_{j}'] = t
                    else: pr.pop(f'{i}_{j}')
    for k, t in D.items(): json.dump(t, open(f_(*k.split('_')), 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(pr, open(PRIMA, 'w'), separators=(',', ':')); print('riquadri', len(pr), 'nodi', sum(len(v) for v in pr.values()))
if __name__ == '__main__': main()
