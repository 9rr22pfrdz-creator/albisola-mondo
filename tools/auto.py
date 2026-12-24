# Carrozzerie dei veicoli: modelli costruiti da uno script (bpy senza finestra) ed esportati in data/auto.bin.
# Uso: python tools/auto.py [cartella delle prove] [forma ...]      (serve il modulo bpy: pip install bpy)
import json, math, os, struct, sys
import numpy as np
QUI = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(QUI, '..', 'data', 'auto.bin')
SCALA = 1e-4   # metri per unità delle posizioni

# ---- lista di triangoli: posizioni e normali per spigolo, codice di materiale, colore sRGB, buio, pezzo
class Zuppa:
    def __init__(s): s.p = []; s.n = []; s.pm = []; s.c = []; s.b = []; s.z = []
    def add(s, p, n, pm, col=(255, 255, 255), buio=1.0, pez=0):
        p = np.asarray(p, float).reshape(-1, 3, 3); m = len(p)
        if not m: return s
        if n is None: q = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); q /= np.maximum(np.linalg.norm(q, axis=1), 1e-12)[:, None]; n = np.repeat(q[:, None], 3, 1)
        s.p.append(p); s.n.append(np.asarray(n, float).reshape(-1, 3, 3)); s.pm.append(np.broadcast_to(np.asarray(pm), (m,)).astype(int))
        c = np.asarray(col, float); c = np.broadcast_to(c if c.ndim == 3 else c.reshape(-1, 1, 3), (m, 3, 3)); s.c.append(np.array(c))
        b = np.asarray(buio, float); s.b.append(np.array(np.broadcast_to(b if b.ndim == 2 else b.reshape(-1, 1), (m, 3)))); s.z.append(np.array(np.broadcast_to(np.asarray(pez), (m,))).astype(int)); return s
    def uni(s):
        return [np.concatenate(a) if a else np.zeros((0, 3, 3) if i in (0, 1, 3) else (0, 3) if i == 4 else (0,)) for i, a in enumerate((s.p, s.n, s.pm, s.c, s.b, s.z))]
    def __len__(s): return sum(len(p) for p in s.p)

# ---- scrittura
class File:
    def __init__(s): s.buf = bytearray()
    def put(s, a):
        o = len(s.buf); s.buf += a.tobytes(); s.buf += b'\0' * (-len(s.buf) % 4); return o
def otta(n):   # normale ottaedrica a 16 bit
    n = n / np.maximum(np.abs(n).sum(1), 1e-12)[:, None]; x, y, z = n.T; g = z < 0
    a = np.where(g, (1 - np.abs(y)) * np.where(x < 0, -1, 1), x); b = np.where(g, (1 - np.abs(x)) * np.where(y < 0, -1, 1), y)
    return np.round(np.stack([a, b], 1) * 32767).astype('<i2')
VETRI = (10, 11, 12, 13, 14)
def blocco(F, Z, tutto_vetro=False):   # una Zuppa in vertici unici e indici; i vetri in coda
    if Z is None or not len(Z): return None
    p, n, pm, c, b, z = Z.uni(); q = np.round(p / SCALA).astype(int)
    ar = np.cross((q[:, 1] - q[:, 0]).astype(float), (q[:, 2] - q[:, 0]).astype(float)); ok = np.linalg.norm(ar, axis=1) > 60   # via i triangoli nulli (meno di 0,3 mm²)
    p, q, n, pm, c, b, z = [a[ok] for a in (p, q, n, pm, c, b, z)]
    vet = np.isin(pm, VETRI); o = np.argsort(vet, kind='stable'); q, n, pm, c, b, z, vet = [a[o] for a in (q, n, pm, c, b, z, vet)]
    m = len(q); N = otta(n.reshape(-1, 3)); K = np.concatenate([q.reshape(-1, 3), N, np.repeat(pm, 3)[:, None], np.round(c.reshape(-1, 3)).astype(int), np.round(np.clip(b.reshape(-1, 1), 0, 1) * 255).astype(int), np.repeat(z, 3)[:, None]], 1).astype(int)
    U, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    r = np.empty(len(U), int); oo = np.argsort(first, kind='stable'); r[oo] = np.arange(len(U)); U = U[oo]; I = r[inv]; assert len(U) < 65536
    return dict(nv=len(U), ni=len(I), g0=0 if tutto_vetro else int((~vet).sum() * 3), pos=F.put(U[:, 0:3].astype('<i2')), nor=F.put(U[:, 3:5].astype('<i2')), pm=F.put(U[:, 5].astype('u1')), col=F.put(U[:, 6:10].astype('u1')), pez=F.put(U[:, 10].astype('u1')), idx=F.put(I.astype('<u2')))
def coppia(F, m, i, **k):
    r = {}; a = blocco(F, m, **k); b = blocco(F, i, **k)
    if a: r['meta'] = a
    if b: r['intero'] = b
    return r
def num(x): return str(int(x)) if float(x) == int(x) else repr(round(float(x), 4))
def impronta(P): return '|'.join(k + num(P[k]) for k in sorted(P))
def scrivi(path, F, J):
    j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(b'AUTO' + struct.pack('<I', len(j)) + j + bytes(F.buf)); print('scritto', path, 8 + len(j) + len(F.buf), 'byte')

SHAPES = {
    'utilitaria': dict(L=4.02, W=.865, hh=.86, hb=.98, hr=1.47, dA=1.0, dB=1.8, eC=.46, eD=.1, yD=1.02, fa=.78, ra=.66, wr=.31, y0=.17, tw=.72, nose=.18, tail=.16, bz=-.32, zf=.8, zd=-1.28),
}
SHAPES['utilitaria_s'] = {**SHAPES['utilitaria'], 'hr': 1.44, 'y0': .14, 'wr': .32}
