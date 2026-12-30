# viste raddrizzate e facciate in piano dagli scatti (solo per leggere: niente di questo va nel gioco)
import json, os, cv2, numpy as np
from functools import lru_cache
from elenco import Z, dentro, dist, strada
X0, Z0 = -6800, -2800
MEI = [(1.94817, 4615.36, 4613.29, 2996.79, 3011.99, .36996204, 1.45379269, -4.25095463), (1.94817, 4624.82, 4624.77, 2998.39, 3008.34, .38929042, 1.34922862, -4.07857132)]
ALT = 1.65
POSE = {}
for v in json.load(open('pose.json')):
    S = set(map(int, open('l_%s.txt' % v['n']).read().split()))
    for p in v['p']:
        if p[0] in S: POSE[v['n'], p[0]] = p
C = {}
def tile(i, j):
    if (i, j) not in C:
        p = 't/%d_%d.json' % (i, j); C[i, j] = json.load(open(p)) if os.path.exists(p) else None
    return C[i, j]
def suolo(x, z):
    i, j = int((x - X0) // 200), int((z - Z0) // 200); t = tile(i, j)
    if not t: return 0
    a, b = (x - t['ox']) / 2.5, (z - t['oz']) / 2.5; return t['h'][min(80, round(b)) * 81 + min(80, round(a))] * .05
@lru_cache(None)
def quota(x, z):   # altezza della strada: sui ponti il terreno e' molto piu' in basso
    if os.path.exists('net.json'):
        d, y, _ = strada(x, z)
        if d < 9: return y
    return suolo(x, z)
@lru_cache(12)
def foto(n, f, k): return cv2.imread('occhi/%s_%d_%d.jpg' % (n, k, f))
def base(U, az):
    U = U / np.linalg.norm(U); f = np.array([0, 0, 1.]) - U * U[2]; f /= np.linalg.norm(f); r = np.cross(-U, f); W = np.array([[np.sin(az), 0, -np.cos(az)], [0, 1, 0], [np.cos(az), 0, np.sin(az)]]); return np.stack([f, U, r], 1) @ W
ALTV = json.load(open('alt.json')) if os.path.exists('alt.json') else {}
CORR = json.load(open('corr.json')) if os.path.exists('corr.json') else {}
INCL = json.load(open('incl.json')) if os.path.exists('incl.json') else {}
def camera(n, f):
    p = POSE[n, f]; dx, dz, da = CORR.get('%s_%d' % (n, f), (0, 0, 0)); x, z = p[1] + dx, p[2] + dz; return np.array([x, quota(x, z) + ALTV.get(n, ALT), z]), p[3] + da, p[6:9]
def lente(k, c, a):
    m = 1 if k == 0 else -1; return base(np.array([m * a[1], a[0], m * a[2]]), c + np.pi / 2 * m)
def colora(n, f, V):
    # V: direzioni nel mondo (…,3) -> colori, scegliendo l'occhio che guarda di là
    o, c, a = camera(n, f)
    if n in INCL:   # inclinazione della camera rispetto al suo giroscopio: beccheggio e rollio (gradi)
        p, r = np.radians(INCL[n]); F = np.array([np.sin(c), 0, -np.cos(c)]); S = np.array([np.cos(c), 0, np.sin(c)]); U = np.array([0, 1., 0]); B = np.stack([F, S, U]); Q = V @ B.T; x, y, z = Q[..., 0], Q[..., 1], Q[..., 2]; x, z = x * np.cos(p) + z * np.sin(p), -x * np.sin(p) + z * np.cos(p); y, z = y * np.cos(r) + z * np.sin(r), -y * np.sin(r) + z * np.cos(r); V = np.stack([x, y, z], -1) @ B
    V = V / np.linalg.norm(V, axis=-1, keepdims=True); out = np.zeros(V.shape[:-1] + (3,), np.uint8); D = [V @ lente(k, c, a).T for k in (0, 1)]; sc = D[0][..., 2] >= D[1][..., 2]
    for k in (0, 1):
        if not (sc if k == 0 else ~sc).any(): continue
        im = foto(n, f, k)
        if im is None: continue
        v = D[k]; xi, fx, fy, cx, cy, k1, k2, k3 = MEI[k]; d = np.maximum(v[..., 2] + xi, .3); A, B = v[..., 0] / d, v[..., 1] / d; r = A * A + B * B; g = 1 + r * (k1 + r * (k2 + r * k3))
        q = cv2.remap(im, ((fx * A * g + cx) * .64).astype(np.float32), ((fy * B * g + cy) * .64).astype(np.float32), cv2.INTER_AREA if 0 else cv2.INTER_LINEAR); m = sc if k == 0 else ~sc; out[m] = q[m]
    return out
def vista(n, f, az, fov=95, w=1100, h=760, su=.12):
    F = w / 2 / np.tan(np.radians(fov / 2)); x, y = np.meshgrid((np.arange(w) - w / 2) / F, (np.arange(h) - h / 2) / F - su); av = np.array([np.sin(az), 0, -np.cos(az)]); de = np.array([np.cos(az), 0, np.sin(az)])
    return colora(n, f, av + x[..., None] * de - y[..., None] * np.array([0, 1., 0])), F
def palazzi():
    P = {}
    xs, zs = [p[0] for p in Z], [p[1] for p in Z]
    for i in range(int((min(xs) - 60 - X0) // 200), int((max(xs) + 60 - X0) // 200) + 1):
        for j in range(int((min(zs) - 60 - Z0) // 200), int((max(zs) + 60 - Z0) // 200) + 1):
            t = tile(i, j)
            for b in (t or {'b': []})['b']: P[b['id']] = b
    return P
PAL = palazzi()
def lati(b):
    r = np.array(b['r']).reshape(-1, 2); ar = ((r[:, 0] * np.roll(r[:, 1], -1)) - np.roll(r[:, 0], -1) * r[:, 1]).sum(); L = []
    for i in range(len(r)):
        a, c = r[i], r[(i + 1) % len(r)]; d = c - a; l = np.hypot(*d)
        if l < .3: continue
        u = d / l; n = np.array([u[1], -u[0]]) * (1 if ar > 0 else -1); L.append((i, a, c, l, u, n))   # n in fuori
    return L
def fili(o, n, f, az, F, su=.12):
    P, _, _ = camera(n, f); h, w = o.shape[:2]; av = np.array([np.sin(az), 0, -np.cos(az)]); de = np.array([np.cos(az), 0, np.sin(az)])
    for b in PAL.values():
        R = np.array(b['r']).reshape(-1, 2)
        if np.hypot(*(R.mean(0) - P[[0, 2]])) > 70: continue
        for a, c in zip(R, np.roll(R, -1, 0)):
            q = []
            for (x, z), y in ((a, b['y0']), (c, b['y0']), (c, b['y1']), (a, b['y1'])):
                v = np.array([x, y, z]) - P; d = v @ av
                if d < .5: break
                q.append((v @ de / d * F + w / 2, (-v[1] / d + su) * F + h / 2))
            if len(q) == 4: cv2.polylines(o, [np.clip(np.array(q), -9e3, 9e3).astype(np.int32)], True, (0, 0, 255), 1)
def piano(n, f, a, u, s0, s1, y0, y1, ppm=30, fuori=0, nn=None):
    # facciata in piano: s lungo il lato da a verso u, y quota
    P, _, _ = camera(n, f); s, y = np.meshgrid(np.arange(s0, s1, 1 / ppm), np.arange(y1, y0, -1 / ppm)); a = np.asarray(a, float) + (fuori * nn if nn is not None else 0)
    return colora(n, f, np.stack([a[0] + u[0] * s - P[0], y - P[1], a[1] + u[1] * s - P[2]], -1))
