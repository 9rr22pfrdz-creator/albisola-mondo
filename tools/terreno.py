"""Quote del terreno come nella carta regionale (gt88). Il terreno del gioco viene da un modello a maglie di 5 m, smussato: sull'asse delle vie grandi e' giusto (7 cm), ma ai bordi, sulle vie piccole e
accanto ai muri sbaglia anche di metri. Qui il terreno si corregge con le misure che valgono nel punto (bordi delle strade in 3D e quote al suolo isolate; NON le quote scritte sui palazzi, vedi
tools/rilievo/incongruenze.py): si cerca la correzione piu' liscia che passa per le misure, spezzata dove la carta ha un muro di sostegno, e che torna a zero in LUNG metri.
    python3 tools/terreno.py            corregge (rilanciabile: riparte dai dati di prima, tools/rilievo/terreno_prima.json)
    python3 tools/terreno.py --togli    rimette tutto com'era
    python3 tools/terreno.py --rete     dopo corsie.py: le quote del traffico (data/net.json) seguono il terreno corretto
    python3 tools/terreno.py --prova DIR   non scrive niente: salva la correzione in DIR/quote.npy
Va prima di salti.py; per annullare: ponti, muri, salti e poi questo."""
import json, math, os, sys
import numpy as np, shapely
from scipy import sparse, ndimage
from scipy.sparse.linalg import cg
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.join(ROOT, 'tools', 'rilievo'))
import incongruenze as I
PRIMA = os.path.join(ROOT, 'tools', 'rilievo', 'terreno_prima.json'); G = 2.5
ZONE = [(-1700, -1900, 800, 1000)]   # le zone gia' rilevate; le altre quando si fanno
LUNG = 10.; TAGLIO = .0005; MAX = 16.   # ritorno a zero; quanto passa attraverso un muro; oltre MAX non e' una correzione ma un'altra cosa (ponte, galleria)
# posti da lasciare come sono: (x, z, raggio, perche')
FERMI = [(-140, 890, 130, 'piazzale Marinetti, tools/salti.py')]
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
            if len(A.query(l, predicate='intersects')) or any(l.distance(Point(a, b)) < R for a, b, R, _ in FERMI): continue
            L.append((q, t))
    return L
def cime(Z, H, X0, Z0):   # misure ai due lati dei muri: di sopra la cima, di sotto il terreno com'e' 6 m piu' in la' (peso piccolo: comandano le vie e il muro dopo)
    U = []; g = lambda x, z: ndimage.map_coordinates(H, [[(z - Z0) / G], [(x - X0) / G]], order=1)[0]
    for q, t in muri(Z):
        for a, b in zip(q, q[1:]):
            l = math.dist(a[:2], b[:2]); n = max(1, round(l / 2.)); nx, nz = -(b[1] - a[1]) / l, (b[0] - a[0]) / l
            if l < .3: continue
            for k in range(n):
                x, z, y = (a[i] + (b[i] - a[i]) * (k + .5) / n for i in range(3)); h1, h0, giu = g(x + nx * 1.7, z + nz * 1.7), g(x - nx * 1.7, z - nz * 1.7), g(x - nx * 6, z - nz * 6)
                if not all(map(np.isfinite, (h1, h0, giu))) or abs(y - h1) > MAX: continue
                U.append((x + nx * 1.7, z + nz * 1.7, y - h1, 3.))
                if y - giu > .8: U.append((x - nx * 1.7, z - nz * 1.7, giu - h0, .6))
    return U
def campo(Z, parla=print):
    X0, Z0, X1, Z1 = Z[0] - 100, Z[1] - 100, Z[2] + 100, Z[3] + 100; NX, NZ = int((X1 - X0) / G) + 1, int((Z1 - Z0) / G) + 1; H = np.full((NZ, NX), np.nan)
    for i in range(int((X0 + 6800) // 200), int((X1 + 6800) // 200) + 1):
        for j in range(int((Z0 + 2800) // 200), int((Z1 + 2800) // 200) + 1):
            t = I.riq(-6799 + i * 200, -2799 + j * 200)
            if not t: continue
            c0, r0 = round((t['ox'] - X0) / G), round((t['oz'] - Z0) / G); h = np.array(t['h'], float).reshape(81, 81) * .05; a, b = max(0, r0), min(NZ, r0 + 81); c, d = max(0, c0), min(NX, c0 + 81)
            if a < b and c < d: H[a:b, c:d] = h[a - r0:b - r0, c - c0:d - c0]
    ok = np.isfinite(H); O, n = I.cerca(*Z, S=-1); O = [o for o in O if not o[5].startswith('palazzo') and abs(o[2]) < MAX and not any(math.hypot(o[0] - a, o[1] - b) < r for a, b, r, _ in FERMI)]
    A = STRtree([p.buffer(6) for p in autostrada(Z)]); pt = shapely.points([(o[0], o[1]) for o in O]); via = set(A.query(pt, predicate='intersects')[0].tolist()); O = [o for k, o in enumerate(O) if k not in via]
    P = np.array([(o[0], o[1], o[2], 6. if o[5] == 'via' else 12.) for o in O]); parla('misure', dict(n), 'usate', len(P), '| oltre 80 cm', int((abs(P[:, 2]) > .8).sum()))
    C = cime(Z, H, X0, Z0); parla('misure ai muri', len(C)); P = np.concatenate([P, C])
    # testate dei ponti: hanno la quota dell'impalcato, li' il terreno non si tocca
    B = [(b['p'][k], b['p'][k + 1]) for i in range(int((Z[0] + 6800) // 200), int((Z[2] + 6800) // 200) + 1) for j in range(int((Z[1] + 2800) // 200), int((Z[3] + 2800) // 200) + 1) for b in (I.riq(-6799 + i * 200, -2799 + j * 200) or {}).get('br', []) if len(b.get('p') or []) >= 6 for k in (0, len(b['p']) - 3)]
    if B: P = np.delete(P, np.unique(STRtree(shapely.points(P[:, :2])).query(shapely.points(B), predicate='dwithin', distance=6.)[1]), 0); P = np.concatenate([P, [(x, z, 0., 40.) for x, z in B]])
    # gli assi delle vie senza misure entro 5 m restano dove sono
    TM = STRtree(shapely.points(P[:, :2])); F = []
    for i in range(int((Z[0] + 6800) // 200), int((Z[2] + 6800) // 200) + 1):
        for j in range(int((Z[1] + 2800) // 200), int((Z[3] + 2800) // 200) + 1):
            for r in (I.riq(-6799 + i * 200, -2799 + j * 200) or {}).get('rd', []):
                q = r[4]
                if len(q) < 4: continue
                l = LineString(list(zip(q[::2], q[1::2]))); F += [l.interpolate(k * 2.5).coords[0] for k in range(int(l.length / 2.5) + 1)]
    F = np.array(F); far = np.ones(len(F), bool); far[TM.query(shapely.points(F), predicate='dwithin', distance=5.)[0]] = 0; F = F[far]; P = np.concatenate([P, np.column_stack([F, np.zeros(len(F)), np.full(len(F), 4.)])])
    P = P[(P[:, 0] > X0 + G) & (P[:, 0] < X1 - 2 * G) & (P[:, 1] > Z0 + G) & (P[:, 1] < Z1 - 2 * G)]
    # muri di sostegno: di qua e di la' la correzione non passa
    L = []
    for e in I.carta('sostegni'):
        for r in I.anelli([e['geometry']['coordinates']] if e['geometry']['type'] == 'LineString' else e['geometry']['coordinates']):
            q = [I.mx(c[0], c[1]) for c in r]
            if len(q) > 1 and any(X0 < a < X1 and Z0 < b < Z1 for a, b in q): L.append(LineString(q))
    ex = np.zeros((NZ, NX - 1), bool); ez = np.zeros((NZ - 1, NX), bool)
    for l in L:
        a, b, c, d = l.bounds; i0, i1 = max(0, int((a - X0) / G)), min(NX - 2, int((c - X0) / G) + 1); j0, j1 = max(0, int((b - Z0) / G)), min(NZ - 2, int((d - Z0) / G) + 1)
        if i1 < i0 or j1 < j0: continue
        ii, jj = (v.ravel() for v in np.meshgrid(np.arange(i0, i1 + 1), np.arange(j0, j1 + 1))); p = np.stack([X0 + ii * G, Z0 + jj * G], 1)
        for M, v in ((ex, (G, 0)), (ez, (0, G))): k = shapely.intersects(shapely.linestrings(np.stack([p, p + v], 1)), l); M[jj[k], ii[k]] = 1
    N = NX * NZ; q = np.arange(N).reshape(NZ, NX); a = np.concatenate([q[:, :-1].ravel(), q[:-1].ravel()]); b = np.concatenate([q[:, 1:].ravel(), q[1:].ravel()]); w = np.concatenate([np.where(ex, TAGLIO, 1.).ravel(), np.where(ez, TAGLIO, 1.).ravel()])
    k = ok.ravel()[a] & ok.ravel()[b]; a, b, w = a[k], b[k], w[k]; K = sparse.coo_matrix((np.concatenate([w, w, -w, -w]), (np.concatenate([a, b, a, b]), np.concatenate([a, b, b, a]))), shape=(N, N)).tocsr() + sparse.identity(N) * (G / LUNG) ** 2
    u, v = (P[:, 0] - X0) / G, (P[:, 1] - Z0) / G; i, j = u.astype(int), v.astype(int); f, g = u - i, v - j; ix = np.stack([j * NX + i, j * NX + i + 1, (j + 1) * NX + i, (j + 1) * NX + i + 1], 1); c = np.stack([(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], 1)
    s = ok.ravel()[ix].all(1); ix, c, y, W0 = ix[s], c[s], P[s, 2], P[s, 3]; J = sparse.csr_matrix((c.ravel(), (np.repeat(np.arange(len(y)), 4), ix.ravel())), shape=(len(y), N)); W = W0.copy(); r = None
    for giro in range(4):   # le misure che contraddicono le vicine perdono peso
        M = K + J.T @ sparse.diags(W) @ J; r, _ = cg(M, J.T @ (W * y), x0=r, rtol=1e-5, maxiter=3000, M=sparse.diags(1 / M.diagonal())); e = J @ r - y; W = W0 / (1 + (e / 1.2) ** 2)
    r = r.reshape(NZ, NX); r[~ok] = 0; r[abs(r) < .06] = 0; e = J @ r.ravel() - y; parla('scarto dalle misure: prima', np.percentile(abs(y), [50, 90, 99]).round(2), 'dopo', np.percentile(abs(e), [50, 90, 99]).round(2), '| oltre 80 cm', int((abs(y) > .8).sum()), '->', int((abs(e) > .8).sum()))
    parla('nodi cambiati di oltre 10 cm', int((abs(r) > .1).sum()), 'oltre 1 m', int((abs(r) > 1).sum()), 'estremi', r.min().round(1), r.max().round(1)); return X0, Z0, r, H
def rete():   # si puo' rilanciare: riconosce una quota a raso sia dal terreno di prima sia da quello nuovo
    pr = json.load(open(PRIMA)); f = os.path.join(ROOT, 'data', 'net.json'); net = json.load(open(f)); n = 0; V = {}
    for k, v in pr.items():
        t = I.riq(*(-6799 + int(k.split('_')[0]) * 200, -2799 + int(k.split('_')[1]) * 200)); h = np.array(t['h'], float).reshape(81, 81) * .05; o = h.copy()
        for q, y in v.items():
            if q[0] != 'w': o[int(q) // 81, int(q) % 81] = y * .05
        V[k] = t, h, o
    for e in net['edges']:
        for p in e:
            if not isinstance(p, list) or len(p) < 6 or len(p) % 3: continue
            for m in range(0, len(p) - 2, 3):
                k = f'{int((p[m] + 6800) // 200)}_{int((p[m + 1] + 2800) // 200)}'
                if not p[m + 2] or k not in V: continue
                t, h, o = V[k]; c = [[(p[m + 1] - t['oz']) / G], [(p[m] - t['ox']) / G]]; a, b = (float(ndimage.map_coordinates(q, c, order=1, mode='nearest')[0]) for q in (h, o))
                if abs(a - b) > .1 and min(abs(p[m + 2] - a), abs(p[m + 2] - b)) < .6 and abs(p[m + 2] - a) > .05: p[m + 2] = round(a, 2); n += 1
            break
    json.dump(net, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('rete: quote allineate', n)
def main():
    if '--rete' in sys.argv: return rete()
    pr = json.load(open(PRIMA)) if os.path.exists(PRIMA) else {}; D = {}
    for k, v in pr.items():
        t = D[k] = json.load(open(f_(*k.split('_'))))
        for q, y in v.items():
            if q[0] == 'w': w = t['wl'][int(q[1:])]; w[next(m for m, p in enumerate(w) if isinstance(p, list))] = y
            else: t['h'][int(q)] = y
        i, j = map(int, k.split('_')); I.T[i, j] = t
    pr = {}
    if '--prova' in sys.argv: X0, Z0, r, H = campo(ZONE[0]); np.savez(sys.argv[-1] + '/quote.npz', X0=X0, Z0=Z0, r=r, H=H); return
    if '--togli' not in sys.argv:
        for Z in ZONE:
            X0, Z0, r, H = campo(Z); NZ, NX = r.shape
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
