# Movimenti di persone vere per la palestra: dalle registrazioni BVH dell'Open Motion Project (ACCAD, The Ohio State University,
# CC BY 3.0, https://accad.osu.edu/research/motion-lab/system-data) a data/mosse_vere.bin.
#   python tools/mosse_vere.py <cartella coi .bvh di Male1_bvh.zip> [uscita, predefinita data/mosse_vere.bin]
# Ogni presa è riportata sullo scheletro di data/persona.bin (rotazioni a zero = sull'attenti), con la radice a terra sotto il bacino
# (posizione e direzione lisciate), le ossa rispetto alla radice, e per ogni piede se appoggia. In più: gli specchi (destra <-> sinistra)
# si fanno nel gioco, i cicli (camminata, corsa) si ricavano qui da un passo intero. 30 fotogrammi al secondo, 22 ossa (senza dita).
import sys, os, json, struct, glob, gzip; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import comprimi
import numpy as np
SRC = sys.argv[1]; QUI = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(QUI, '..', 'data', 'mosse_vere.bin')
b = comprimi.leggi(os.path.join(QUI, '..', 'data', 'persona.bin')); n = struct.unpack('<I', b[4:8])[0]; HDR = json.loads(b[8:8 + n])
TUTTE = [x['n'] for x in HDR['bones']]; OSSA = [k for k in TUTTE if not k.startswith(('fing', 'tip', 'thumb'))]; PAR = [OSSA.index(TUTTE[HDR['bones'][TUTTE.index(k)]['p']]) if HDR['bones'][TUTTE.index(k)]['p'] >= 0 else -1 for k in OSSA]
O = np.array([HDR['bones'][TUTTE.index(k)]['o'] for k in OSSA], float); IX = {k: i for i, k in enumerate(OSSA)}; GAMBA = -(O[IX['shinR'], 1] + O[IX['footR'], 1])
DA = {'hips': 'Hips', 'sp1': 'ToSpine', 'sp2': 'Spine', 'sp3': 'Spine1', 'neck': 'Neck', 'head': 'Head'}
for s, l in (('R', 'Right'), ('L', 'Left')): DA.update({'clav' + s: l + 'Shoulder', 'uarm' + s: l + 'Arm', 'fore' + s: l + 'ForeArm', 'hand' + s: l + 'Hand', 'thigh' + s: l + 'UpLeg', 'shin' + s: l + 'Leg', 'foot' + s: l + 'Foot', 'toe' + s: l + 'ToeBase'})
FIGLIO = {'uarm': 'fore', 'fore': 'hand', 'thigh': 'shin', 'shin': 'foot'}   # ossa di cui conta la direzione

def qm(a, b):
    x1, y1, z1, w1 = np.moveaxis(np.asarray(a, float), -1, 0); x2, y2, z2, w2 = np.moveaxis(np.asarray(b, float), -1, 0)
    return np.stack([w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2, w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2], -1)
def qi(a): return np.asarray(a) * np.array([-1, -1, -1, 1.])
def qr(q, v): q = np.asarray(q); v = np.broadcast_to(np.asarray(v, float), q.shape[:-1] + (3,)); u = q[..., :3]; return v + 2 * np.cross(u, np.cross(u, v) + q[..., 3:] * v)
def qa(k, a): a = np.asarray(a, float) / 2; q = np.zeros(a.shape + (4,)); q[..., k] = np.sin(a); q[..., 3] = np.cos(a); return q
def arc(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); q = np.append(np.cross(a, b), 1 + a @ b); return q / np.linalg.norm(q)
def liscia(v, s):   # gaussiana sul tempo, coi capi prolungati
    r = int(3 * s) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); m = len(v); i = np.arange(-r, m + r); lo, hi = v[0] * 2 - v[np.clip(-i, 0, m - 1)], v[-1] * 2 - v[np.clip(2 * (m - 1) - i, 0, m - 1)]
    p = np.where((i < 0)[:, None], lo, np.where((i >= m)[:, None], hi, v[np.clip(i, 0, m - 1)])); return np.stack([np.convolve(p[:, c], k, 'valid') for c in range(v.shape[1])], 1)

def bvh(f):
    L = open(f, errors='ignore').read().split('\n'); nomi, par, off, pila, k = [], [], [], [], 0
    fine = False
    while not L[k].strip().startswith('MOTION'):
        t = L[k].split(); k += 1
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): nomi.append(t[1]); par.append(pila[-1] if pila else -1); off.append(None); nuovo = len(nomi) - 1
        elif t[0] == 'End': fine = True
        elif t[0] == '{': pila.append(-9 if fine else nuovo); fine = False
        elif t[0] == '}': pila.pop()
        elif t[0] == 'OFFSET' and pila[-1] >= 0: off[pila[-1]] = [float(x) for x in t[1:4]]
        elif t[0] == 'CHANNELS': assert t[-3:] == ['Zrotation', 'Xrotation', 'Yrotation'], t
    dt = float(L[k + 2].split(':')[1]); D = np.array([[float(x) for x in l.split()] for l in L[k + 3:] if l.strip()]); assert abs(dt - 1 / 30) < 1e-3, dt
    P, Q = {}, {}
    for i, nm in enumerate(nomi):
        e = np.radians(D[:, 3 + 3 * i:6 + 3 * i]); q = qm(qm(qa(2, e[:, 0]), qa(0, e[:, 1])), qa(1, e[:, 2]))
        if par[i] < 0: P[nm] = D[:, :3] / 100; Q[nm] = q
        else: p = nomi[par[i]]; P[nm] = P[p] + qr(Q[p], np.array(off[i]) / 100); Q[nm] = qm(Q[p], q)
    return P, Q
def verso(P):   # direzione del corpo: dalle anche e dalle spalle
    v = (P['LeftUpLeg'] - P['RightUpLeg']) + .5 * (P['LeftArm'] - P['RightArm']); return np.arctan2(-v[:, 2], v[:, 0])
F = {os.path.basename(f)[:-4].split('_', 1)[1]: f for f in glob.glob(os.path.join(SRC, '**', '*.bvh'), recursive=True)}
# ---- taratura: la persona in piedi (A1_Stand) è il nostro sull'attenti, con le braccia e le gambe dove le tiene lei
P0, Q0 = bvh(F['A1_Stand']); y0 = verso(P0)[5]; Y0 = qa(1, y0); C = {}
for k in OSSA:
    q = Q0[DA[k]][5]; t = Y0; base, sd = k[:-1], k[-1]
    if base in FIGLIO: d = P0[DA[FIGLIO[base] + sd]][5] - P0[DA[k]][5]; t = qm(arc(np.array([0, -1., 0]), d), Y0)
    elif base == 'hand': t = qm(arc(np.array([0, -1., 0]), P0[DA[k]][5] - P0[DA['fore' + sd]][5]), Y0)
    elif base in ('foot', 'toe'): d = P0[DA['toe' + sd]][5] - P0[DA['foot' + sd]][5]; t = qa(1, np.arctan2(d[0], d[2]))
    C[k] = qm(qi(q), t)
SCALA = GAMBA / sum(np.linalg.norm(P0[a][5] - P0[c][5]) for a, c in (('RightUpLeg', 'RightLeg'), ('RightLeg', 'RightFoot')))
FL = O[IX['footR'], 1] + O[IX['toeR'], 1]

def presa(nm, t0=0, t1=None):
    P, Q = bvh(F[nm]); W = {k: qm(Q[DA[k]], np.broadcast_to(C[k], (len(Q[DA[k]]), 4))) for k in OSSA}; m = len(W['hips']); a = np.unwrap(verso(P)); an = (P['LeftUpLeg'] + P['RightUpLeg']) / 2 * SCALA
    # l'altezza delle anche: i piedi del nostro scheletro toccano terra dove li tocca lei
    fk = fkw(W, an); low = np.minimum(np.minimum(fk[:, IX['toeR'], 1], fk[:, IX['toeL'], 1]), np.minimum(fk[:, IX['footR'], 1], fk[:, IX['footL'], 1]) + O[IX['toeR'], 1]); suolo = np.percentile(low, 12)
    an[:, 1] += HY + FL - suolo   # punta a riposo
    rad = liscia(an[:, [0, 2]], 3.2); ya = liscia(a[:, None], 3.2)[:, 0]; R = qa(1, ya)
    q = np.zeros((m, len(OSSA), 4)); 
    for i, k in enumerate(OSSA): q[:, i] = qm(qi(R), W[k]) if PAR[i] < 0 else qm(qi(W[OSSA[PAR[i]]]), W[k])
    h = an.copy(); h[:, 0] -= rad[:, 0]; h[:, 2] -= rad[:, 1]; h = qr(qi(R), h); h[:, 1] -= HY; h /= GAMBA
    fk = fkw(W, an); c = np.zeros((m, 2), bool)
    for j, s in enumerate('RL'):
        t = fk[:, IX['toe' + s]]; v = np.linalg.norm(np.gradient(t, axis=0), axis=1) * 30; vv = np.convolve(np.pad(v, 1, 'edge'), [.25, .5, .25], 'valid'); vr = np.linalg.norm(np.gradient(rad, axis=0), axis=1) * 30; g = (vv < .5 + .27 * vr) & (t[:, 1] < FLt + .05 + .012 * vr)
        for i in range(1, m - 1):   # buchi e lampi di un fotogramma
            if g[i - 1] == g[i + 1]: g[i] = g[i - 1]
        c[:, j] = g
    s = slice(t0, t1); return dict(q=q[s], h=h[s], r=np.concatenate([rad, ya[:, None]], 1)[s], c=c[s], l=0, n=nm)
HY = O[0, 1]; FLt = HY + O[IX['shinR'], 1] + O[IX['footR'], 1] + O[IX['toeR'], 1]; FL = FLt - HY
def fkw(W, an):
    m = len(an); p = np.zeros((m, len(OSSA), 3)); p[:, 0] = an
    for i in range(1, len(OSSA)): p[:, i] = p[:, PAR[i]] + qr(W[OSSA[PAR[i]]], O[i])
    return p
def ciclo(p, nm):   # un passo intero (due appoggi) che ricomincia: si cerca il pezzo coi capi più simili e la differenza si spalma
    q, r = p['q'], p['r']; m = len(q); best = None; v = np.gradient(r[:, :2], axis=0) * 30
    for a in range(2, m - 14):
        for b_ in range(a + 14, min(m - 2, a + 45)):
            if p['c'][a, 0] == p['c'][b_, 0] and p['c'][a, 1] == p['c'][b_, 1]:
                e = (1 - np.abs((q[a] * q[b_]).sum(-1))).sum() * 40 + np.abs(np.linalg.norm(v[a]) - np.linalg.norm(v[b_]))
                if best is None or e < best[0]: best = (e, a, b_)
    e, a, b_ = best; N = b_ - a; t = np.arange(N + 1) / N; Q = q[a:b_ + 1].copy(); H = p['h'][a:b_ + 1].copy(); H -= (t - .5)[:, None] * (H[-1] - H[0]); R = r[a:b_ + 1].copy(); D = np.linalg.norm(R[-1, :2] - R[0, :2])
    for i in range(Q.shape[1]):
        e1 = Q[-1, i] * np.sign((Q[0, i] * Q[-1, i]).sum()); d = qm(Q[0, i], qi(e1)); d *= np.sign(d[3]) or 1
        for f in range(N + 1): z = (t[f] - .5); w = np.array([*(d[:3] * z), 1]); w[3] = np.sqrt(max(0, 1 - (w[:3] ** 2).sum())); Q[f, i] = qm(w, Q[f, i])
    Q /= np.linalg.norm(Q, axis=-1, keepdims=True); R = np.stack([np.zeros(N + 1), t * D, np.zeros(N + 1)], 1); print('ciclo', nm, 'capi', round(e, 2), 'passi', N / 30, 's', round(D, 2), 'm', round(D / N * 30, 2), 'm/s')
    c = p['c'][a:b_ + 1].copy(); c[-1] = c[0]; return dict(q=Q, h=H, r=R, c=c, l=1, n=nm)

NOMI = [k for k in sorted(F) if k[0] in 'BC' and not any(x in k for x in ('Box', 'box', 'Hop', 'Leap', 'Jump', 'Skip', 'Crouch', 'SideStep', 'Back'))] if __name__ == '__main__' else []
if __name__ == '__main__':
    PRESE = [presa('A1_Stand', 4, 140), presa('A2_Sway')] + [presa(k) for k in NOMI]
    d = {p['n']: p for p in PRESE}
    for k, nm in (('B3_Walk', 'ciclo_passo'), ('C03_Run', 'ciclo_corsa')): PRESE.append(ciclo(d[k], nm))
    T = sum(len(p['q']) for p in PRESE); testa = {'ossa': OSSA, 'fps': 30, 'fonte': 'Open Motion Project, ACCAD, The Ohio State University, CC BY 3.0', 'prese': []}; o = 0; Qs, Hs, Rs, Cs = [], [], [], []
    for p in PRESE:
        q = p['q']; 
        for i in range(1, len(q)): q[i][(q[i] * q[i - 1]).sum(1) < 0] *= -1
        r = p['r'].copy(); r[:, :2] -= r[0, :2].copy(); testa['prese'].append({'n': p['n'], 'o': o, 'm': len(q), 'l': p['l']}); o += len(q); Qs.append(q); Hs.append(p['h']); Rs.append(r); Cs.append(p['c'])
    Q = np.round(np.concatenate(Qs) * 32767).clip(-32767, 32767).astype('<i2'); H = np.round(np.concatenate(Hs) * 8191).astype('<i2'); R = np.concatenate(Rs).astype('<f4'); c = np.concatenate(Cs); c = (c[:, 0] | c[:, 1] * 2).astype('u1')
    testa['tot'] = o; j = json.dumps(testa, separators=(',', ':')).encode(); j += b' ' * (-(8 + len(j)) % 4); out = b'MOV1' + struct.pack('<I', len(j)) + j + R.tobytes() + Q.tobytes() + H.tobytes() + c.tobytes()
    open(OUT, 'wb').write(gzip.compress(out, 9, mtime=0)); print(len(PRESE), 'prese,', o, 'fotogrammi,', round(o / 30), 's,', os.path.getsize(OUT) // 1024, 'KB; scala', round(SCALA, 3))
    for p in PRESE:
        v = np.linalg.norm(np.gradient(p['r'][:, :2], axis=0), axis=1) * 30; g = np.degrees(p['r'][-1, 2] - p['r'][0, 2]); print(f"{p['n']:28s} {len(v):4d}  v {v[0]:.1f}>{v.max():.1f}>{v[-1]:.1f}  gira {g:5.0f}  appoggio D {p['c'][:, 0].mean():.2f} S {p['c'][:, 1].mean():.2f}  anche {p['h'][:, 1].min() * GAMBA:+.2f} {p['h'][:, 1].max() * GAMBA:+.2f}")
