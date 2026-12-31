# Mosse del personaggio: dalle due raccolte «Universal Animation Library» di Quaternius (CC0) a data/mosse.bin.
#   python tools/mosse.py <UAL1 .glb> <UAL2 .glb> <persona.bin> [cartella d'uscita, predefinita data]
# Ogni mossa è riportata sullo scheletro di tools/personaggio.py (rotazioni a zero = sull'attenti), campionata a passo fisso; rotazioni
# locali a 16 bit, più lo spostamento delle anche in frazioni della gamba. Le mosse cicliche combaciano tra ultimo e primo fotogramma.
import sys, os, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import comprimi
import numpy as np
F1, F2, PERS = sys.argv[1:4]
OUT = (sys.argv[4] if len(sys.argv) > 4 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')).rstrip('/') + '/'
b = comprimi.leggi(PERS); n = struct.unpack('<I', b[4:8])[0]; HDR = json.loads(b[8:8 + n]); BONES = [x['n'] for x in HDR['bones']]; PAR = [x['p'] for x in HDR['bones']]

def qm(a, b):
    x1, y1, z1, w1 = np.moveaxis(a, -1, 0); x2, y2, z2, w2 = np.moveaxis(b, -1, 0)
    return np.stack([w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2, w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2], -1)
def qi(a): return a * np.array([-1, -1, -1, 1])
def qr(q, v): u = q[..., :3]; w = q[..., 3:]; return v + 2 * np.cross(u, np.cross(u, v) + w * v)
def arc(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); q = np.append(np.cross(a, b), 1 + a @ b); return q / np.linalg.norm(q)
class Lib:
    def __init__(s, f):
        b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.b = b[20 + n + 8:]; N = s.j['nodes']; s.name = [x.get('name') for x in N]; s.ix = {k: i for i, k in enumerate(s.name)}; s.par = [-1] * len(N)
        for i, x in enumerate(N):
            for c in x.get('children', []): s.par[c] = i
        s.T = np.array([x.get('translation', [0, 0, 0]) for x in N], float); s.R = np.array([x.get('rotation', [0, 0, 0, 1]) for x in N], float); s.order = []
        def go(i):
            s.order.append(i)
            for c in N[i].get('children', []): go(c)
        [go(i) for i in range(len(N)) if s.par[i] < 0]; s.clips = {a['name']: a for a in s.j['animations']}
        sk = s.j['skins'][0]; ibm = s.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); s.bind = {}
        for k, nd in enumerate(sk['joints']): s.bind[s.name[nd]] = np.linalg.inv(ibm[k])
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}[a['componentType']]
        return np.frombuffer(s.b, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    def world(s, T, R):
        P = np.zeros_like(T); Q = np.zeros_like(R)
        for i in s.order:
            p = s.par[i]
            if p < 0: P[:, i] = T[:, i]; Q[:, i] = R[:, i]
            else: P[:, i] = P[:, p] + qr(Q[:, p], T[:, i]); Q[:, i] = qm(Q[:, p], R[:, i])
        return P, Q
    def dur(s, nm): return float(max(s.acc(x['input']).max() for x in s.clips[nm]['samplers']))
    def sample(s, nm, t):
        a = s.clips[nm]; T = np.repeat(s.T[None], len(t), 0); R = np.repeat(s.R[None], len(t), 0)
        for c in a['channels']:
            p = c['target']['path']; n = c['target']['node']
            if p == 'scale': continue
            sm = a['samplers'][c['sampler']]; ti = s.acc(sm['input'])[:, 0]; v = s.acc(sm['output']).astype(float)
            k = np.clip(np.searchsorted(ti, t, side='right') - 1, 0, len(ti) - 1); k2 = np.minimum(k + 1, len(ti) - 1); f = np.where(k2 > k, (t - ti[k]) / np.maximum(ti[k2] - ti[k], 1e-9), 0).clip(0, 1)[:, None]
            if sm.get('interpolation') == 'STEP': f = f * 0
            q = v[k2].copy()
            if p == 'rotation': q[(v[k] * q).sum(1) < 0] *= -1
            r = v[k] * (1 - f) + q * f
            if p == 'rotation': R[:, n] = r / np.linalg.norm(r, axis=1, keepdims=True)
            else: T[:, n] = r
        return s.world(T, R)
# osso del gioco -> (nome nella raccolta 1, nome nella 2)
MAP = {'hips': ('DEF-hips', 'pelvis'), 'sp1': ('DEF-spine.001', 'spine_01'), 'sp2': ('DEF-spine.002', 'spine_02'), 'sp3': ('DEF-spine.003', 'spine_03'), 'neck': ('DEF-neck', 'neck_01'), 'head': ('DEF-head', 'Head')}
for s in 'RL':
    l = s.lower(); MAP.update({'clav' + s: (f'DEF-shoulder.{s}', f'clavicle_{l}'), 'uarm' + s: (f'DEF-upper_arm.{s}', f'upperarm_{l}'), 'fore' + s: (f'DEF-forearm.{s}', f'lowerarm_{l}'), 'hand' + s: (f'DEF-hand.{s}', f'hand_{l}'), 'fing' + s: (f'DEF-f_middle.01.{s}', f'middle_01_{l}'),
        'tip' + s: (f'DEF-f_middle.02.{s}', f'middle_02_{l}'), 'thumb' + s: (f'DEF-thumb.02.{s}', f'thumb_02_{l}'), 'thigh' + s: (f'DEF-thigh.{s}', f'thigh_{l}'), 'shin' + s: (f'DEF-shin.{s}', f'calf_{l}'), 'foot' + s: (f'DEF-foot.{s}', f'foot_{l}'), 'toe' + s: (f'DEF-toe.{s}', f'ball_{l}')})
NEXT = {'uarm': 'fore', 'fore': 'hand', 'hand': 'fing', 'fing': 'tip', 'thigh': 'shin', 'shin': 'foot'}
def m2q(M):
    M = M[:3, :3] / np.linalg.norm(M[:3, :3], axis=0); K = np.array([[M[0, 0] - M[1, 1] - M[2, 2], 0, 0, 0], [M[0, 1] + M[1, 0], M[1, 1] - M[0, 0] - M[2, 2], 0, 0], [M[0, 2] + M[2, 0], M[1, 2] + M[2, 1], M[2, 2] - M[0, 0] - M[1, 1], 0], [M[2, 1] - M[1, 2], M[0, 2] - M[2, 0], M[1, 0] - M[0, 1], M[0, 0] + M[1, 1] + M[2, 2]]]) / 3
    w, v = np.linalg.eigh(K, UPLO='L'); return v[:, -1]
class Src:
    def __init__(s, f, k):
        s.L = Lib(f); s.k = k; s.C = {}; B = s.L.bind; DN = np.array([0, -1., 0])
        for b in BONES:
            nm = MAP[b][k]; q0 = qi(m2q(B[nm])); base = b[:-1]; sd = b[-1]; c = np.array([0, 0, 0, 1.])
            if base in NEXT: c = arc(DN, B[MAP[NEXT[base] + sd][k]][:3, 3] - B[nm][:3, 3])
            elif base == 'tip': c = arc(DN, B[nm][:3, 3] - B[MAP['fing' + sd][k]][:3, 3])
            elif base == 'thumb': c = arc(np.array(HDR['thumb'][sd]), B[nm][:3, 3] - B[MAP['thumb' + sd][k].replace('02', '01')][:3, 3])
            s.C[b] = qm(q0, c)
        s.leg = B[MAP['thighL'][k]][1, 3] - B[MAP['footL'][k]][1, 3]; s.h0 = B[MAP['thighL'][k]][1, 3]
        s.off = qr(qi(m2q(B[MAP['hips'][k]])), (B[MAP['thighL'][k]][:3, 3] + B[MAP['thighR'][k]][:3, 3]) / 2 - B[MAP['hips'][k]][:3, 3])
    def bake(s, nm, fps, loop, t0=0, t1=None, still=False):
        d = s.L.dur(nm) if t1 is None else t1; n = max(2, int(round((d - t0) * fps)) + 1); t = np.linspace(t0, d, n); P, Q = s.L.sample(nm, t); W = {b: qm(Q[:, s.L.ix[MAP[b][s.k]]], np.broadcast_to(s.C[b], (n, 4))) for b in BONES}
        # il manichino della raccolta è più largo del nostro: braccia più vicine al corpo e, da fermi, gambe meno divaricate
        al, ll = ADJ.get(nm, (1, 1))
        for bs, k in ((('uarm', 'fore'), al), (('thigh', 'shin'), ll)):
            if k == 1: continue
            for sd in 'RL':
                fw = qr(W['hips'], np.broadcast_to([1., 0, 0], (n, 3))); fw[:, 1] = 0; fw /= np.linalg.norm(fw, axis=1, keepdims=True); R = []
                for b in bs:
                    v = qr(W[b + sd], np.broadcast_to([0., -1, 0], (n, 3))); v2 = v - fw * ((v * fw).sum(1, keepdims=True) * (1 - k)); R = np.stack([arc(x, y) for x, y in zip(v, v2)]); W[b + sd] = qm(R, W[b + sd])
                if bs[0] == 'uarm':
                    for b in ('hand', 'fing', 'tip', 'thumb'): W[b + sd] = qm(R, W[b + sd])
        out = np.zeros((n, len(BONES), 4))
        for i, b in enumerate(BONES): out[:, i] = W[b] if PAR[i] < 0 else qm(qi(W[BONES[PAR[i]]]), W[b])
        h = s.L.ix[MAP['hips'][s.k]]; hp = P[:, h] + qr(Q[:, h], np.broadcast_to(s.off, (n, 3))); hp = np.stack([hp[:, 0], hp[:, 1] - s.h0, hp[:, 2]], 1) / s.leg
        if still: hp[:, [0, 2]] -= hp[:1, [0, 2]]
        if loop:   # il primo e l'ultimo fotogramma coincidono: la differenza che resta si spalma sulla coda
            m = max(2, n // 6); hp[:, [0, 2]] -= np.linspace(0, 1, n)[:, None] * (hp[-1] - hp[0])[[0, 2]]
            for i in range(m):
                f = (i + 1) / m; k = n - m + i; q0 = out[0].copy(); q0[(q0 * out[k]).sum(1) < 0] *= -1
                if i == m - 1: out[k] = q0; hp[k] = hp[0]
        if nm in GROUND:   # i piedi del nostro scheletro toccano terra: l'altezza delle anche si ricalcola dal più basso
            low = []
            for f in range(n):
                P0 = np.zeros((len(BONES), 3)); Q0 = np.zeros((len(BONES), 4))
                for i in range(len(BONES)):
                    p = PAR[i]
                    if p < 0: Q0[i] = out[f, i]
                    else: P0[i] = P0[p] + qr(Q0[p], np.array(HDR['bones'][i]['o'])); Q0[i] = qm(Q0[p], out[f, i])
                low.append(min(min(P0[ix[b + sd], 1] - RST[ix[b + sd], 1] for b in ('foot', 'toe')) for sd in 'RL'))
            low = np.array(low); hp[:, 1] = -(low if GROUND[nm] else np.full(n, low.min())) / LEG
        for i in range(1, n): out[i][(out[i] * out[i - 1]).sum(1) < 0] *= -1
        # altezza minima dei piedi (per appoggiare a terra) e fase del passo: istante in cui la caviglia destra è più avanti
        fr = P[:, s.L.ix[MAP['footR'][s.k]]]; fl = P[:, s.L.ix[MAP['footL'][s.k]]]; return out, hp, d - t0, fr, fl
ADJ = {'Idle_Loop': (.45, .35), 'Idle_Talking_Loop': (.6, .35), 'Idle_FoldArms_Loop': (1, .35), 'Idle_TalkingPhone_Loop': (.6, .35), 'Walk_Loop': (.55, .8), 'Walk_Formal_Loop': (.55, .8), 'Pistol_Idle_Loop': (.8, .5), 'Yes': (.6, .35), 'Idle_No_Loop': (.6, .35), 'Interact': (.8, .5), 'Consume': (.8, .5)}
GROUND = {'Idle_Loop': 1, 'Idle_Talking_Loop': 1, 'Idle_FoldArms_Loop': 1, 'Idle_TalkingPhone_Loop': 1, 'Walk_Loop': 1, 'Walk_Formal_Loop': 1, 'Punch_Jab': 1, 'Punch_Cross': 1, 'Punch_Enter': 1, 'Crouch_Idle_Loop': 1, 'Crouch_Fwd_Loop': 1, 'Yes': 1, 'Idle_No_Loop': 1, 'Interact': 1, 'Consume': 1, 'Sword_Attack': 1, 'OverhandThrow': 1, 'Melee_Hook': 1, 'Jump_Land': 1}
ix = {b: i for i, b in enumerate(BONES)}; RST = np.zeros((len(BONES), 3))   # posizioni a riposo rispetto alle anche
for i, x in enumerate(HDR['bones']): RST[i] = 0 if x['p'] < 0 else RST[x['p']] + np.array(x['o'])
LEG = RST[ix['thighR'], 1] - RST[ix['footR'], 1]
S1, S2 = Src(F1, 0), Src(F2, 1)
# ---- corsa e scatto. Le clip della raccolta (Jog_Fwd_Loop, Sprint_Loop) sono da cartone animato: busto e petto piegati di 40-50 gradi,
# bacino che sale e scende di 23 cm, falcate da salto. Qui il ciclo nasce dalle curve degli angoli di chi corre davvero (biomeccanica
# della corsa: coscia, ginocchio, piede sul piano del moto), poi il piede a terra si inchioda al suolo che scorre (cinematica
# inversa: niente scivolamento) e il bacino segue la fisica: in volo cade come un sasso, in appoggio si ammortizza.
# f = 0: il piede destro tocca terra; angoli in gradi, avanti e verso l'alto positivi; v in m/s, D falcata (due passi) in metri
RUN = {
    'jog': dict(v=4.3, D=2.9, to=.25, z0=.26, lean=6.5, pel=9, head=1, py=6, cy=11, lst=3.5, lat=.05,
        thigh=[(0, 26), (.07, 22), (.14, 10), (.21, -8), (.27, -22), (.34, -28), (.42, -23), (.52, -2), (.62, 25), (.72, 48), (.80, 56), (.90, 43)],
        knee=[(0, 20), (.06, 32), (.12, 38), (.20, 32), (.27, 18), (.33, 25), (.42, 55), (.53, 90), (.62, 106), (.71, 104), (.79, 83), (.87, 47), (.95, 18)],
        foot=[(0, 5), (.045, 0), (.12, 0), (.18, -14), (.27, -54), (.34, -78), (.43, -98), (.54, -106), (.65, -84), (.74, -48), (.82, -14), (.92, 11)],
        arm=(-13, 33), elb=(92, 13), abd=11, rot=(9, 10), clav=5),
    'sprint': dict(v=7.0, D=4.0, to=.195, z0=.27, lean=12, pel=14, head=1, py=8, cy=14, lst=3, lat=.045,
        thigh=[(0, 28), (.06, 21), (.13, 5), (.20, -19), (.26, -31), (.33, -31), (.42, -15), (.52, 17), (.62, 52), (.70, 73), (.77, 79), (.88, 60)],
        knee=[(0, 24), (.05, 32), (.09, 35), (.15, 27), (.21, 17), (.28, 32), (.37, 74), (.47, 112), (.56, 126), (.65, 122), (.74, 99), (.83, 62), (.93, 24)],
        foot=[(0, -6), (.04, -2), (.09, -6), (.15, -26), (.21, -60), (.29, -88), (.38, -110), (.49, -114), (.60, -84), (.70, -44), (.80, -8), (.91, 4)],
        arm=(-10, 47), elb=(94, 20), abd=11, rot=(9, 10), clav=7)}
def per(K, f):   # curva periodica morbida per i punti K [(fase, valore)]
    x = np.array([k[0] for k in K]); y = np.array([k[1] for k in K], float); x = np.concatenate([x[-2:] - 1, x, x[:3] + 1]); y = np.concatenate([y[-2:], y, y[:3]]); m = np.zeros(len(x))
    for i in range(1, len(x) - 1): a = x[i] - x[i - 1]; b = x[i + 1] - x[i]; m[i] = ((y[i] - y[i - 1]) / a * b + (y[i + 1] - y[i]) / b * a) / (a + b)
    f = np.asarray(f) % 1; i = np.clip(np.searchsorted(x, f, side='right') - 1, 1, len(x) - 3); w = x[i + 1] - x[i]; t = (f - x[i]) / w
    return (2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * w * m[i] + (3 * t ** 2 - 2 * t ** 3) * y[i + 1] + (t ** 3 - t ** 2) * w * m[i + 1]
def qx(a, k=0): a = np.radians(np.asarray(a, float)) / 2; q = np.zeros(a.shape + (4,)); q[..., k] = np.sin(a); q[..., 3] = np.cos(a); return q
def dirq(d, h):   # osso (asse -y) in direzione d, piegamento attorno a h
    d = d / np.linalg.norm(d); x = h - d * (h @ d); x /= np.linalg.norm(x); return m2q(np.stack([x, -d, np.cross(x, -d)], 1))
def corsa(k, n=29):
    R = RUN[k]; D, to, T = R['D'], R['to'], R['D'] / R['v']; f = np.linspace(0, 1, n); c = lambda p: np.cos(2 * np.pi * (f - p)); O = {b: np.array(HDR['bones'][i]['o'], float) for b, i in ix.items()}; W = {}
    # bacino: in volo parabola, in appoggio mezza onda con la stessa velocita agli estremi (due appoggi per ciclo)
    tf = (.5 - to) * T; tc = to * T; vz = 9.81 * tf / 2; u = (f % .5) * T; y = np.where(u < tc, -vz * tc / np.pi * np.sin(np.pi * u / tc), vz * (u - tc) - 9.81 * (u - tc) ** 2 / 2)
    W['hips'] = qm(qx(R['py'] * c(.80), 1), qm(qx(-R['lst'] * c(.12), 2), qx(R['pel'] + 1.5 * np.cos(4 * np.pi * (f - .05)))))
    W['sp3'] = qm(qx(-R['cy'] * c(.86), 1), qm(qx(R['lst'] * .5 * c(.12), 2), qx(R['lean'] + 1.5 * np.cos(4 * np.pi * (f - .14)))))
    def nl(a, b, t): b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); q = a * (1 - t) + b * t; return q / np.linalg.norm(q, axis=-1, keepdims=True)
    W['sp1'] = nl(W['hips'], W['sp3'], .35); W['sp2'] = nl(W['hips'], W['sp3'], .7); W['head'] = qm(qx(-R['cy'] * .12 * c(.86), 1), qx(np.full(n, float(R['head'])))); W['neck'] = nl(W['sp3'], W['head'], .5)
    sway = np.stack([-.012 * c(.14), y, 0 * f], 1); P = {'hips': sway}
    # gambe: caviglia dalle curve, corretta perche in appoggio segua il suolo; la correzione si scioglie nel volo
    L1, L2 = -O['shinR'][1], -O['footR'][1]; ank = -RST[ix['footR'], 1]; gy = {}
    legs = {}
    for s, ph in (('R', 0), ('L', .5)):
        g = (f - ph) % 1; fp = per(R['foot'], g); hip = P['hips'] + qr(W['hips'], np.broadcast_to(O['thigh' + s], (n, 3))); legs[s] = (g, fp, hip)
    hl, ba = np.array([0, -RST[ix['footR'], 1] * 0 - .084, -.045]), np.array([0, O['toeR'][1], O['toeR'][2]])
    def stance(g, fp, base):   # caviglia in appoggio (rispetto alle anche a riposo: y del suolo = base)
        z = R['z0'] - D * g; pv = np.where(fp[:, None] > 0, hl, ba); r = pv - qr(qx(-fp), pv); return np.stack([0 * z, base + r[:, 1], z + r[:, 2]], 1)
    def fkank(g, hip):
        a = np.radians(per(R['thigh'], g)); b = a - np.radians(per(R['knee'], g)); return np.stack([0 * a, hip[:, 1] - L1 * np.cos(a) - L2 * np.cos(b), hip[:, 2] + L1 * np.sin(a) + L2 * np.sin(b)], 1)
    # quota del suolo: la gamba piu tesa in appoggio arriva al 99% della sua lunghezza
    g, fp, hip = legs['R']; st = g <= to; lo, hi = -1.1, -.6
    for _ in range(40):
        base = (lo + hi) / 2; A = stance(g, fp, base); A[:, 0] = -R['lat']; m = (np.linalg.norm(A - hip, axis=1)[st]).max(); lo, hi = (base, hi) if m > .99 * (L1 + L2) else (lo, base)
    H = -base - (-RST[ix['footR'], 1])   # quanto il bacino sta sopra (o sotto) il riposo
    gg = np.linspace(0, to, 41); hipf = lambda q: np.stack([np.interp(q % 1, f, hip[:, i]) for i in range(3)], 1); de = stance(gg, per(R['foot'], gg), base) - fkank(gg, hipf(gg)); d0, d1 = de[0], de[-1]; s0 = (de[1] - de[0]) / (gg[1] - gg[0]); s1 = (de[-1] - de[-2]) / (gg[1] - gg[0]); sw = 1 - to
    print(k, 'correzione a contatto e stacco (cm)', (d0 * 100).round(1), (d1 * 100).round(1))
    for s, sx in (('R', -1), ('L', 1)):
        g, fp, hip = legs[s]; S = stance(g, fp, base); K = fkank(g, hip); t = ((g - to) / sw)[:, None]; x1 = (g - to)[:, None]; x0 = (g - 1)[:, None]; m = .14; dl = d1 + (d0 - d1) * (3 * t ** 2 - 2 * t ** 3) + s1 * x1 * np.clip(1 - x1 / m, 0, 1) ** 2 + s0 * x0 * np.clip(1 + x0 / m, 0, 1) ** 2
        A = np.where((g <= to)[:, None], S, K + dl); A[:, 0] = sx * (R['lat'] + .03 * np.sin(np.pi * np.clip((g - to) / sw, 0, 1)) ** 2); ts, ss = [], []
        for i in range(n):
            h = np.array([1., 0, sx * -.10]); h /= np.linalg.norm(h); d = A[i] - hip[i]; L = min(np.linalg.norm(d), .995 * (L1 + L2)); d /= np.linalg.norm(d); hx = h - d * (h @ d); hx /= np.linalg.norm(hx)
            a = np.degrees(np.arccos((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L))); b = np.degrees(np.arccos((L2 * L2 + L * L - L1 * L1) / (2 * L2 * L))); rot = lambda v, w: v * np.cos(np.radians(w)) + np.cross(hx, v) * np.sin(np.radians(w)) + hx * (hx @ v) * (1 - np.cos(np.radians(w)))
            ts.append(dirq(rot(d, -a), hx)); ss.append(dirq(rot(d, b), hx))
        W['thigh' + s], W['shin' + s] = np.array(ts), np.array(ss); yaw = qx(np.full(n, sx * 5.), 1); W['foot' + s] = qm(yaw, qx(-fp)); fl = np.where(g <= to, np.minimum(fp, 0), np.minimum(fp, 0) * np.clip(1 - (g - to) / .12, 0, 1)); W['toe' + s] = qm(W['foot' + s], qx(fl)); gy[s] = A
        # braccia: gomito ad angolo retto, opposte alla gamba dello stesso lato; il gomito si chiude davanti e si apre dietro
        o = np.cos(2 * np.pi * (g - .36)); o2 = np.cos(2 * np.pi * (g - .41)); al = R['arm'][0] + R['arm'][1] * o; el = R['elb'][0] + R['elb'][1] * o2
        W['clav' + s] = qm(W['sp3'], qx(-sx * R['clav'] * o, 1)); W['uarm' + s] = qm(W['sp3'], qm(qx(sx * (R['abd'] - 3 * o), 2), qm(qx(-al), qx(-sx * (R['rot'][0] + R['rot'][1] * o), 1)))); W['fore' + s] = qm(W['uarm' + s], qx(-el)); W['hand' + s] = qm(W['fore' + s], qm(qx(-8 - 6 * o2), qx(sx * 4., 2) if 0 else qx(np.zeros(n))))
        for b in ('fing', 'tip', 'thumb'): W[b + s] = W['hand' + s]
    out = np.zeros((n, len(BONES), 4))
    for i, b in enumerate(BONES): out[:, i] = W[b] if PAR[i] < 0 else qm(qi(W[BONES[PAR[i]]]), W[b])
    hp = sway.copy(); hp[:, 1] += H; out[-1] = out[0] * np.sign((out[-1] * out[0]).sum(1, keepdims=True)); hp[-1] = hp[0]
    for i in range(1, n): out[i][(out[i] * out[i - 1]).sum(1) < 0] *= -1
    return out, hp / LEG, T, gy['R'], gy['L']
# ---- gt63 corpo: il protagonista a piedi. Cinque andature (piano, passo, trotto, corri, scatta) nate dalle curve degli angoli di chi
# cammina e corre davvero, con quello che le rende sciolte: bacino e spalle che girano al contrario e non insieme (la torsione sale dalle
# anche al collo un po' alla volta), braccia che arrivano dopo le spalle, avambracci e mani dopo le braccia, testa ferma. Poi le pose in
# aria: volo (la corsa che continua, più larga), salto (da fermo), cade (si aspetta il suolo), agita (caduta lunga), molla (ammortizza), frena.
# f = 0: il piede destro tocca terra. to: durata dell'appoggio; oltre 0,5 è un passo (doppio appoggio), sotto è una corsa (volo).
AND = {
    'piano': dict(v=.95, D=1.12, to=.64, z0=.24, lat=.085, lean=2, pel=3, head=2, py=3.5, cy=3.5, lst=2.5, roll=1, vy=.012, sway=.028, su=.018, bob=.5,
        thigh=[(0, 17), (.10, 13), (.20, 7), (.30, 0), (.40, -7), (.50, -13), (.57, -13), (.64, -7), (.74, 8), (.84, 18), (.92, 20)],
        knee=[(0, 4), (.09, 12), (.17, 13), (.28, 9), (.40, 6), (.50, 12), (.58, 26), (.66, 42), (.74, 50), (.82, 40), (.91, 13)],
        foot=[(0, 13), (.05, 5), (.09, 0), (.38, 0), (.46, -7), (.55, -24), (.64, -42), (.72, -36), (.80, -14), (.89, 8), (.95, 14)],
        arm=(1, 11), elb=(15, 5), abd=7, rot=(10, 4), clav=1.5),
    'passo': dict(v=1.8, D=1.66, to=.60, z0=.355, lat=.07, lean=4, pel=4, head=2, py=7, cy=8, lst=4, roll=1.6, vy=.019, sway=.024, su=.02, bob=.9,
        thigh=[(0, 26), (.10, 20), (.20, 11), (.30, 2), (.40, -8), (.50, -17), (.55, -18), (.61, -13), (.71, 7), (.81, 24), (.90, 30)],
        knee=[(0, 5), (.08, 17), (.15, 20), (.26, 13), (.38, 7), (.48, 14), (.55, 30), (.62, 48), (.70, 63), (.77, 59), (.86, 34), (.94, 9)],
        foot=[(0, 20), (.045, 8), (.08, 0), (.34, 0), (.41, -5), (.50, -24), (.58, -50), (.63, -60), (.70, -53), (.78, -25), (.87, 6), (.94, 20)],
        arm=(-1, 24), elb=(24, 13), abd=8, rot=(12, 6), clav=3),
    'trotto': dict(v=3.4, D=2.35, to=.34, z0=.25, lat=.055, lean=6, pel=7, head=1, py=6, cy=9, lst=3.5, roll=2, sway=.014, bob=1.4,
        thigh=[(0, 25), (.08, 22), (.16, 12), (.25, -4), (.33, -18), (.39, -23), (.47, -17), (.56, 1), (.65, 22), (.74, 38), (.82, 42), (.91, 34)],
        knee=[(0, 16), (.07, 29), (.14, 36), (.23, 30), (.32, 18), (.39, 26), (.47, 52), (.57, 80), (.66, 88), (.74, 80), (.82, 57), (.90, 30), (.96, 17)],
        foot=[(0, 7), (.05, 0), (.17, 0), (.24, -14), (.33, -48), (.40, -68), (.49, -84), (.59, -84), (.69, -58), (.78, -28), (.87, 0), (.94, 10)],
        arm=(-9, 25), elb=(82, 11), abd=13, rot=(16, 8), clav=4),
    'corri': dict(v=5.5, D=3.35, to=.265, z0=.30, lat=.045, lean=8.5, pel=10, head=1, py=8, cy=13, lst=4, roll=2.4, sway=.012, bob=1.7,
        thigh=[(0, 29), (.07, 24), (.14, 11), (.21, -8), (.28, -25), (.34, -31), (.42, -25), (.52, -2), (.62, 28), (.71, 52), (.79, 60), (.90, 46)],
        knee=[(0, 19), (.06, 32), (.12, 38), (.20, 31), (.28, 17), (.34, 26), (.43, 60), (.53, 95), (.62, 110), (.71, 105), (.79, 82), (.87, 47), (.95, 18)],
        foot=[(0, 5), (.045, 0), (.13, 0), (.19, -14), (.28, -55), (.35, -80), (.44, -100), (.54, -106), (.65, -82), (.74, -45), (.82, -12), (.92, 11)],
        arm=(-12, 37), elb=(88, 17), abd=14, rot=(17, 11), clav=6),
    'scatta': dict(v=9.3, D=4.4, to=.205, z0=.31, lat=.04, lean=13, pel=15, head=1, py=9, cy=16, lst=3.5, roll=2, sway=.01, bob=1.8,
        thigh=[(0, 32), (.06, 24), (.13, 6), (.20, -20), (.26, -33), (.33, -34), (.42, -18), (.52, 16), (.62, 53), (.70, 75), (.77, 81), (.88, 63)],
        knee=[(0, 22), (.05, 32), (.09, 36), (.15, 27), (.21, 16), (.28, 32), (.37, 76), (.47, 113), (.56, 127), (.65, 123), (.74, 100), (.83, 62), (.93, 24)],
        foot=[(0, -5), (.04, -2), (.09, -5), (.15, -25), (.21, -60), (.29, -88), (.38, -110), (.49, -114), (.60, -84), (.70, -44), (.80, -8), (.91, 5)],
        arm=(-9, 53), elb=(90, 27), abd=14, rot=(18, 12), clav=8)}
OB = {b: np.array(HDR['bones'][i]['o'], float) for b, i in ix.items()}
def nl63(a, b, t): b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); q = a * (1 - t) + b * t; return q / np.linalg.norm(q, axis=-1, keepdims=True)
def locali(W, n):   # da rotazioni assolute a rotazioni rispetto al padre, senza salti di segno
    out = np.zeros((n, len(BONES), 4))
    for i, b in enumerate(BONES): out[:, i] = W[b] if PAR[i] < 0 else qm(qi(W[BONES[PAR[i]]]), W[b])
    for i in range(1, n): out[i][(out[i] * out[i - 1]).sum(1) < 0] *= -1
    return out
def braccio(W, s, sx, al, abd, rot, el, mano=0, clav=0, alza=0):   # al avanti, abd in fuori, rot verso il centro, el gomito, clav spalla avanti, alza spalla su
    W['clav' + s] = qm(W['sp3'], qm(qx(-sx * clav, 1), qx(sx * alza, 2))); W['uarm' + s] = qm(W['sp3'], qm(qx(sx * abd, 2), qm(qx(-al), qx(-sx * rot, 1)))); W['fore' + s] = qm(W['uarm' + s], qx(-el)); W['hand' + s] = qm(W['fore' + s], qx(-mano))
    for b in ('fing', 'tip', 'thumb'): W[b + s] = W['hand' + s]
def busto(W, R, f, c, u=0):   # la torsione sale dal bacino alle spalle: ogni vertebra un po' dopo quella sotto; la testa resta quasi ferma
    W['hips'] = qm(qx(R['py'] * c(.80), 1), qm(qx(-R['lst'] * c(.13), 2), qx(R['pel'] + R['bob'] * np.cos(4 * np.pi * (f - .05)))))
    def v(k, ph, pi): return qm(qx(k * -R['cy'] * c(ph), 1), qm(qx(R['roll'] * k * c(.15), 2), qx(R['lean'] + R['bob'] * np.cos(4 * np.pi * (f - pi)))))
    W['sp3'] = v(1, .87, .15); W['sp1'] = nl63(W['hips'], v(.55, .84, .10), .4); W['sp2'] = nl63(W['hips'], v(.85, .855, .125), .75)
    W['head'] = qm(qx(-R['cy'] * .14 * c(.90), 1), qm(qx(R['roll'] * -.3 * c(.18), 2), qx(R['head'] - .5 * R['bob'] * np.cos(4 * np.pi * (f - .20))))); W['neck'] = nl63(W['sp3'], W['head'], .5)
def anda(k, n=33):
    R = AND[k]; D, to, T = R['D'], R['to'], R['D'] / R['v']; f = np.linspace(0, 1, n); c = lambda p: np.cos(2 * np.pi * (f - p)); W = {}; busto(W, R, f, c)
    if to < .5: tf = (.5 - to) * T; tc = to * T; vz = 9.81 * tf / 2; u = (f % .5) * T; y = np.where(u < tc, -vz * tc / np.pi * np.sin(np.pi * u / tc), vz * (u - tc) - 9.81 * (u - tc) ** 2 / 2)   # in volo cade come un sasso
    else: y = R['vy'] * (np.cos(4 * np.pi * (f - to / 2)) - 1)   # passo: pendolo rovesciato, più alto a metà appoggio
    sway = np.stack([-R['sway'] * c(to / 2 + .02), y, 0 * f], 1); L1, L2 = -OB['shinR'][1], -OB['footR'][1]; hl, ba = np.array([0, -.084, -.045]), np.array([0, OB['toeR'][1], OB['toeR'][2]]); legs = {}; gy = {}; sw = 1 - to
    for s, ph in (('R', 0), ('L', .5)): g = (f - ph) % 1; legs[s] = (g, per(R['foot'], g), sway + qr(W['hips'], np.broadcast_to(OB['thigh' + s], (n, 3))))
    def stance(g, fp, base): z = R['z0'] - D * g; pv = np.where(fp[:, None] > 0, hl, ba); r = pv - qr(qx(-fp), pv); return np.stack([0 * z, base + r[:, 1], z + r[:, 2]], 1)
    def fkank(g, hip): a = np.radians(per(R['thigh'], g)); b = a - np.radians(per(R['knee'], g)); return np.stack([0 * a, hip[:, 1] - L1 * np.cos(a) - L2 * np.cos(b), hip[:, 2] + L1 * np.sin(a) + L2 * np.sin(b)], 1)
    g, fp, hip = legs['R']; st = g <= to; lo, hi = -1.1, -.6
    for _ in range(40):
        base = (lo + hi) / 2; A = stance(g, fp, base); A[:, 0] = -R['lat']; m = (np.linalg.norm(A - hip, axis=1)[st]).max(); lo, hi = (base, hi) if m > .988 * (L1 + L2) else (lo, base)
    H = -base + RST[ix['footR'], 1]; gg = np.linspace(0, to, 41); hipf = lambda q: np.stack([np.interp(q % 1, f, hip[:, i]) for i in range(3)], 1)
    de = stance(gg, per(R['foot'], gg), base) - fkank(gg, hipf(gg)); d0, d1 = de[0], de[-1]; s0 = (de[1] - de[0]) / (gg[1] - gg[0]); s1 = (de[-1] - de[-2]) / (gg[1] - gg[0]); print(k, 'correzione a contatto e stacco (cm)', (d0 * 100).round(1), (d1 * 100).round(1), 'bacino', round(H * 100, 1))
    for s, sx in (('R', -1), ('L', 1)):
        g, fp, hip = legs[s]; S = stance(g, fp, base); t = ((g - to) / sw)[:, None]; x1 = (g - to)[:, None]; x0 = (g - 1)[:, None]; m = .14; dl = d1 + (d0 - d1) * (3 * t ** 2 - 2 * t ** 3) + s1 * x1 * np.clip(1 - x1 / m, 0, 1) ** 2 + s0 * x0 * np.clip(1 + x0 / m, 0, 1) ** 2
        A = np.where((g <= to)[:, None], S, fkank(g, hip) + dl); A[:, 1] += R.get('su', 0) * np.sin(np.pi * np.clip((g - to) / sw, 0, 1)) ** 2 * (g > to); A[:, 0] = sx * (R['lat'] + .025 * np.sin(np.pi * np.clip((g - to) / sw, 0, 1)) ** 2); ts, ss = [], []
        for i in range(n):
            h = np.array([1., 0, sx * -.10]); h /= np.linalg.norm(h); d = A[i] - hip[i]; L = min(np.linalg.norm(d), .995 * (L1 + L2)); d /= np.linalg.norm(d); hx = h - d * (h @ d); hx /= np.linalg.norm(hx)
            a = np.degrees(np.arccos((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L))); b = np.degrees(np.arccos((L2 * L2 + L * L - L1 * L1) / (2 * L2 * L))); rot = lambda v, w: v * np.cos(np.radians(w)) + np.cross(hx, v) * np.sin(np.radians(w)) + hx * (hx @ v) * (1 - np.cos(np.radians(w)))
            ts.append(dirq(rot(d, -a), hx)); ss.append(dirq(rot(d, b), hx))
        W['thigh' + s], W['shin' + s] = np.array(ts), np.array(ss); W['foot' + s] = qm(qx(np.full(n, sx * 6.), 1), qx(-fp)); fl = np.where(g <= to, np.minimum(fp, 0), np.minimum(fp, 0) * np.clip(1 - (g - to) / .12, 0, 1)); W['toe' + s] = qm(W['foot' + s], qx(np.maximum(fl, -50))); gy[s] = A
        # braccia: la spalla opposta alla gamba, il braccio dopo la spalla, il gomito dopo il braccio, la mano per ultima; davanti rientrano, dietro si aprono
        o0, o, o2, o3 = (np.cos(2 * np.pi * (g - q)) for q in ((.40, .46, .53, .60) if to > .5 else (.34, .385, .435, .49))); el = R['elb'][0] + R['elb'][1] * o2 + (.18 * R['elb'][1] * np.cos(4 * np.pi * (g - .2)))
        braccio(W, s, sx, R['arm'][0] + R['arm'][1] * o, R['abd'] - 4 * o, R['rot'][0] + R['rot'][1] * o, el, mano=4 + 7 * o3, clav=R['clav'] * o0, alza=1.2 * o0)
    hp = sway.copy(); hp[:, 1] += H; out = locali(W, n); out[-1] = out[0] * np.sign((out[-1] * out[0]).sum(1, keepdims=True)); hp[-1] = hp[0]; R['H'] = H + y[0]; return out, hp / LEG, T, gy['R'], gy['L'], dict(D=D, to=to, v=R['v'])
def gamba(W, s, sx, th, abd, kn, fp, fuori=6.):   # coscia avanti, in fuori, ginocchio, punta su (angoli del mondo)
    W['thigh' + s] = qm(qx(sx * abd, 2), qx(-th)); W['shin' + s] = qm(W['thigh' + s], qx(kn)); W['foot' + s] = qm(qx(np.full(len(th), sx * fuori), 1), qx(-fp)); W['toe' + s] = W['foot' + s]
def volo(n=33):   # la corsa in aria: un passo in più, largo e lento; gomiti più in fuori, braccia che mulinano nel senso della corsa
    R = dict(AND['corri'], lean=5, pel=7, py=9, cy=15, bob=0, roll=3); f = np.linspace(0, 1, n); c = lambda p: np.cos(2 * np.pi * (f - p)); W = {}; busto(W, R, f, c)
    for s, sx, ph in (('R', -1, 0), ('L', 1, .5)):
        g = (f - ph) % 1; th = per([(0, 34), (.10, 26), (.20, 6), (.30, -19), (.38, -30), (.47, -26), (.57, -4), (.68, 30), (.78, 56), (.86, 60), (.94, 47)], g); kn = per([(0, 14), (.10, 20), (.20, 24), (.30, 27), (.40, 50), (.50, 78), (.60, 92), (.70, 88), (.80, 62), (.89, 30), (.96, 14)], g)
        gamba(W, s, sx, th, 3 + 0 * g, kn, per([(0, 2), (.10, -6), (.20, -24), (.30, -48), (.42, -78), (.54, -86), (.66, -58), (.78, -20), (.90, 2)], g)); o0, o, o2, o3 = (np.cos(2 * np.pi * (g - q)) for q in (.34, .385, .45, .51))
        a = np.cos(2 * np.pi * (g - .16)); braccio(W, s, sx, -2 + 54 * o, 35 - 5 * o + 13 * a, 18 + 12 * o, 72 + 14 * o2 + 20 * a, mano=2 + 9 * o3, clav=9 * o0, alza=6 + 3 * o0 + 5 * a)   # il gomito esce e sale mentre il braccio va avanti, rientra mentre torna: un cerchio, non un avanti e indietro
    out = locali(W, n); h = np.zeros((n, 3)); h[:, 1] = AND['corri']['H'] / LEG; return out, h, 1., None, None, {}
def chiave(K, u):   # curva morbida non periodica per i punti [(u, valore)], ferma agli estremi
    x = np.array([k[0] for k in K]); y = np.array([k[1] for k in K], float); m = np.zeros(len(x))
    for i in range(1, len(x) - 1): m[i] = 0 if (y[i] - y[i - 1]) * (y[i + 1] - y[i]) <= 0 else (y[i + 1] - y[i - 1]) / (x[i + 1] - x[i - 1])
    i = np.clip(np.searchsorted(x, u, side='right') - 1, 0, len(x) - 2); w = x[i + 1] - x[i]; t = np.clip((u - x[i]) / w, 0, 1); return (2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * w * m[i] + (3 * t ** 2 - 2 * t ** 3) * y[i + 1] + (t ** 3 - t ** 2) * w * m[i + 1]
def posa63(n, C, giu=1, alto=None):   # posa o mossa da angoli: C = nome -> valore, curva (array) o punti chiave; giu 1: il piede più basso sta a zero a ogni fotogramma, 0: anche ferme (alto, metri)
    u = np.linspace(0, 1, n); q = lambda k, d=0: (chiave(C[k], u) if isinstance(C.get(k), list) else np.broadcast_to(np.asarray(C.get(k, d), float), (n,)).copy()); W = {}
    W['hips'] = qm(qx(q('py'), 1), qm(qx(q('pr'), 2), qx(q('pel')))); W['sp3'] = qm(qx(q('cy'), 1), qm(qx(q('cr'), 2), qx(q('lean')))); W['sp1'] = nl63(W['hips'], W['sp3'], .35); W['sp2'] = nl63(W['hips'], W['sp3'], .7); W['head'] = qm(qx(q('hy'), 1), qm(qx(q('hr'), 2), qx(q('head')))); W['neck'] = nl63(W['sp3'], W['head'], .5)
    for s, sx in (('R', -1), ('L', 1)): gamba(W, s, sx, q('th' + s), q('ap' + s, 4), q('kn' + s), q('fp' + s), 9.); braccio(W, s, sx, q('al' + s), q('ab' + s, 10), q('ro' + s, 10), q('el' + s, 20), q('ma' + s), q('cl' + s), q('su' + s))
    h = np.zeros((n, 3)); low = []
    for f in range(n):
        y = {}
        for s in 'RL': a = qr(W['hips'][f], OB['thigh' + s]) + qr(W['thigh' + s][f], OB['shin' + s]) + qr(W['shin' + s][f], OB['foot' + s]); y[s] = min(a[1] - RST[ix['foot' + s], 1], (a + qr(W['foot' + s][f], OB['toe' + s]))[1] - RST[ix['toe' + s], 1])
        low.append(min(y.values()))
    h[:, 1] = -np.array(low) if giu else (alto if alto is not None else -min(low)); h[:, 2] = q('hz'); return locali(W, n), h / LEG
def salto63():   # da fermo, u = 0..1 dal caricamento all'attimo prima di toccare terra (lo stacco è a 0,16): schiena e ginocchia caricano, le braccia tirano su, in alto ci si raccoglie, poi le gambe cercano terra
    q, h = posa63(29, dict(pel=[(0, 24), (.09, 27), (.2, 4), (.5, 9), (.8, 8), (1, 10)], lean=[(0, 34), (.09, 38), (.2, 4), (.5, 12), (.8, 11), (1, 14)], head=[(0, 6), (.2, -9), (.5, 4), (.8, 16), (1, 14)],
        thR=[(0, 44), (.09, 48), (.2, 1), (.5, 46), (.8, 28), (1, 22)], knR=[(0, 74), (.09, 80), (.2, 8), (.5, 72), (.8, 40), (1, 26)], fpR=[(0, 0), (.09, 0), (.2, -56), (.36, -46), (.6, -30), (.85, -16), (1, -10)],
        thL=[(0, 41), (.09, 45), (.2, -5), (.5, 30), (.8, 20), (1, 17)], knL=[(0, 72), (.09, 78), (.2, 9), (.5, 64), (.8, 39), (1, 27)], fpL=[(0, 0), (.09, 0), (.2, -60), (.36, -52), (.6, -34), (.85, -18), (1, -10)],
        alR=[(0, -34), (.09, -42), (.27, 62), (.38, 70), (.58, 30), (.82, 16), (1, 20)], abR=[(0, 14), (.2, 18), (.40, 44), (.62, 62), (.85, 54), (1, 40)], elR=[(0, 28), (.09, 24), (.24, 62), (.40, 80), (.75, 52), (1, 46)], roR=[(0, 16), (.3, 14), (.6, 4), (1, 14)], suR=[(0, 0), (.25, 9), (.6, 4), (1, 0)],
        alL=[(0, -30), (.09, -38), (.28, 52), (.40, 58), (.60, 18), (.85, 6), (1, 12)], abL=[(0, 14), (.2, 20), (.42, 50), (.66, 68), (.88, 58), (1, 43)], elL=[(0, 30), (.09, 26), (.24, 68), (.42, 86), (.75, 58), (1, 50)], roL=[(0, 16), (.3, 14), (.6, 2), (1, 12)], suL=[(0, 0), (.25, 9), (.6, 4), (1, 0)], cy=[(0, 0), (.4, 4), (1, 0)]), 0, 0)
    # anche: ferme in aria (la quota la dà la fisica), basse nel caricamento, coi piedi a terra
    q1, h1 = posa63(29, dict(pel=0), 1); u = np.linspace(0, 1, 29); h[:, 1] = chiave([(0, -.19), (.09, -.225), (.19, .035), (.5, -.03), (1, -.045)], u) / LEG; return q, h, 1., None, None, {}
def onda(n, a, b, p, k=1): return a + b * np.cos(2 * np.pi * (k * np.linspace(0, 1, n) - p))
def cade63(n=25):   # si aspetta il suolo: ginocchia pronte, una gamba più avanti, braccia larghe che tengono l'equilibrio, occhi giù
    w = lambda a, b, p, k=1: onda(n, a, b, p, k); q, h = posa63(n, dict(pel=w(9, 1.5, .1), pr=w(0, 1.6, .3), py=w(5, 2, .2), lean=w(17, 2, .2), cr=w(0, 2.5, .55), cy=w(-4, 3, .4), head=w(27, 1.5, .4), hy=w(0, 2, .4),
        thR=w(40, 4, .0), knR=w(58, 5, .06), fpR=w(-10, 4, .1), apR=6, thL=w(19, 4, .45), knL=w(46, 5, .5), fpL=w(-20, 4, .55), apL=8, alR=w(20, 9, .15), abR=w(50, 9, .40), elR=w(46, 8, .3), roR=16, maR=w(-8, 8, .5), suR=6, alL=w(6, 9, .65), abL=w(56, 9, .9), elL=w(40, 8, .8), roL=14, maL=w(-8, 8, 0), suL=6), 0); return q, h, 1.1, None, None, {}
def agita63(n=33):   # caduta lunga: le braccia mulinano una dopo l'altra, le gambe cercano un appoggio che non c'è
    w = lambda a, b, p, k=1: onda(n, a, b, p, k); q, h = posa63(n, dict(pel=w(4, 5, .1), pr=w(0, 5, .3), py=w(0, 7, .1), lean=w(6, 7, .2), cr=w(0, 7, .5), cy=w(0, 10, .6), head=w(24, 5, .3), hy=w(0, 6, .7),
        thR=w(30, 30, .0), knR=w(56, 26, .14), fpR=w(-24, 16, .2), apR=9, thL=w(26, 30, .5), knL=w(56, 26, .64), fpL=w(-24, 16, .7), apL=10, alR=w(62, 62, .2), abR=w(66, 24, .45), elR=w(38, 18, .36), roR=8, suR=9, alL=w(58, 62, .72), abL=w(68, 24, .97), elL=w(38, 18, .88), roL=8, suL=9), 0); return q, h, .82, None, None, {}
def molla63():   # u = 0 in piedi, 1 accovacciati: la discesa dell'ammortizzata, il gioco sceglie quanto
    K = lambda a, b: [(0, a), (1, b)]; q, h = posa63(9, dict(pel=K(4, 30), lean=K(6, 44), head=K(6, 12), thR=K(6, 92), knR=K(11, 118), fpR=0, apR=K(5, 12), thL=K(2, 78), knL=K(9, 112), fpL=0, apL=K(5, 13), alR=K(14, 34), abR=K(24, 34), elR=K(34, 44), roR=20, alL=K(8, 26), abL=K(26, 38), elL=K(36, 50), roL=20), 1); return q, h, 1., None, None, {}
def fermo63(n=61):   # da fermi, sciolti: il peso su una gamba, il bacino che ondeggia piano, le braccia che pendono e si muovono appena dopo
    w = lambda a, b, p, k=1: onda(n, a, b, p, k); q, h = posa63(n, dict(pel=w(3, .5, .1), pr=w(2.2, 1.1, .2), py=w(4, 1.2, .3), lean=w(3.5, .8, .15, 2), cr=w(-1.4, .9, .28), cy=w(1.5, 1.6, .4), head=w(2, 1.3, .5), hy=w(-1, 3.5, .55), hr=w(.8, .8, .3),
        thR=w(4, .5, .1), knR=w(7, .8, .1), fpR=0, apR=w(3.5, .7, .2), thL=w(12, .8, .6), knL=w(17, 1.4, .6), fpL=0, apL=w(5, .7, .2), alR=w(3, 1.6, .3), abR=w(9, .8, .45), elR=w(17, 1.8, .4), roR=20, maR=w(6, 2, .5), alL=w(6, 1.8, .42), abL=w(10, .8, .55), elL=w(20, 2, .5), roL=22, maL=w(6, 2, .6)), 1); h[:, 0] = onda(n, -.012, .012, .2) / LEG; return q, h, 7.4, None, None, {}
def frena63():   # busto e braccia di chi frena: petto indietro, gomiti larghi, mani avanti a tenere l'equilibrio
    q, h = posa63(3, dict(pel=-6, lean=-9, cy=0, head=5, thR=30, knR=40, thL=0, knL=40, alR=2, abR=44, elR=68, roR=8, suR=7, alL=-10, abL=50, elL=60, roL=4, suL=6), 0); return q, h, 1., None, None, {}
FAB = {**{k: (lambda k=k: anda(k)) for k in AND}, 'volo': volo, 'salto': salto63, 'cade': cade63, 'agita': agita63, 'molla': molla63, 'fermo': fermo63, 'frena': frena63}
CL63 = [(k, 0, 'gt63', 0, 1 if k in AND or k in ('volo', 'cade', 'agita', 'fermo') else 0) for k in FAB]
# ---- gt63 azioni: mosse scritte a mano da chiavi di angoli (rotolare a terra, stile libero, colpi in corsa). Ogni canale e una curva [(fase, gradi)];
# anche: root (dato a parte), sf/sl/st schiena in avanti, di lato, torsione; nf/nl/nt collo e testa; per lato (R, L) sh alza il braccio in avanti,
# ab lo apre, ro lo gira, el gomito, wr polso; hf coscia avanti, ha di fuori, hr girata, kn ginocchio, an punta del piede in giu
def corpo(root, K, f, cic=True):
    n = len(f); W = {}; cur = (lambda P: per(P, f)) if cic else (lambda P: una(P, f)); c = lambda k, d=0.: cur(K[k]) if k in K else np.full(n, float(d)); q = lambda x, y, z: qm(qx(y, 1), qm(qx(x), qx(z, 2)))
    W['hips'] = root; b = W['hips']
    for k in ('sp1', 'sp2', 'sp3'): b = qm(b, q(c('sf') / 3, c('st') / 3, c('sl') / 3)); W[k] = b
    W['neck'] = qm(b, q(c('nf') * .45, c('nt') * .45, c('nl') * .45)); W['head'] = qm(b, q(c('nf'), c('nt'), c('nl')))
    for s, sx in (('R', -1), ('L', 1)):
        g = lambda k, d=0.: c(k + s, d); cl = np.clip(g('sh') - 60, 0, 120) * .22 + g('cl'); ca = np.clip(g('ab') - 50, 0, 130) * .28
        W['clav' + s] = qm(W['sp3'], qm(qx(sx * (ca + cl * .9), 2), qx(-sx * cl * .5, 1))); W['uarm' + s] = qm(W['sp3'], qm(qx(sx * g('ab', 8), 2), qm(qx(-g('sh')), qx(-sx * g('ro', 8), 1)))); W['fore' + s] = qm(W['uarm' + s], qx(-np.maximum(3, g('el', 15)))); W['hand' + s] = qm(W['fore' + s], qx(-g('wr', 5)))
        for b2 in ('fing', 'tip', 'thumb'): W[b2 + s] = W['hand' + s]
        W['thigh' + s] = qm(W['hips'], qm(qx(sx * g('ha', 4), 2), qm(qx(-g('hf')), qx(sx * g('hr', 4), 1)))); W['shin' + s] = qm(W['thigh' + s], qx(np.maximum(2, g('kn', 8)))); W['foot' + s] = qm(W['shin' + s], qx(g('an', 25))); W['toe' + s] = W['foot' + s]
    return W
def una(P, f):   # curva morbida non periodica, piatta agli estremi
    x = np.array([p[0] for p in P], float); y = np.array([p[1] for p in P], float); f = np.asarray(f, float)
    m = np.zeros(len(x))
    for i in range(1, len(x) - 1): a = x[i] - x[i - 1]; b = x[i + 1] - x[i]; m[i] = ((y[i] - y[i - 1]) / a * b + (y[i + 1] - y[i]) / b * a) / (a + b)
    f = np.clip(f, x[0], x[-1]); i = np.clip(np.searchsorted(x, f, side='right') - 1, 0, len(x) - 2); w = x[i + 1] - x[i]; t = (f - x[i]) / w
    return (2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * w * m[i] + (3 * t ** 2 - 2 * t ** 3) * y[i + 1] + (t ** 3 - t ** 2) * w * m[i + 1]
def posti(W):   # posizioni delle ossa rispetto alle anche
    P = {}
    for i, b in enumerate(BONES): P[b] = np.zeros((len(W['hips']), 3)) if PAR[i] < 0 else P[BONES[PAR[i]]] + qr(W[BONES[PAR[i]]], np.broadcast_to(np.array(HDR['bones'][i]['o'], float), (len(W['hips']), 3)))
    return P
def localiAz(W, hp, cic):
    n = len(hp); out = np.zeros((n, len(BONES), 4))
    for i, b in enumerate(BONES): out[:, i] = W[b] if PAR[i] < 0 else qm(qi(W[BONES[PAR[i]]]), W[b])
    if cic: out[-1] = out[0]; hp[-1] = hp[0]
    for i in range(1, n): out[i][(out[i] * out[i - 1]).sum(1) < 0] *= -1
    return out, hp / LEG
def specchio(W):   # destra per sinistra
    return {(b[:-1] + ('L' if b[-1] == 'R' else 'R') if b[-1] in 'RL' else b): W[b] * np.array([1, -1, -1, 1]) for b in W}
# rotolata scomposta di chi e sbalzato da un veicolo: due giri diversi attorno all'asse lungo, verso la sinistra (rotS) o la destra (rotD) del
# corpo; fase 0 e .5 = sulla schiena, testa verso -z. Le anche stanno all'altezza giusta perche il corpo appoggi sempre a terra
ROTOLO = dict(
    sf=[(0, 6), (.13, 24), (.25, 4), (.38, 26), (.5, 8), (.64, 34), (.75, 2), (.88, 22)], sl=[(0, 0), (.13, 10), (.25, -4), (.38, -12), (.5, 0), (.62, 14), (.75, 5), (.87, -10)], st=[(0, 10), (.12, 24), (.25, 6), (.38, 22), (.5, 8), (.62, 26), (.75, 4), (.88, 20)],
    nf=[(0, 18), (.12, 30), (.25, -14), (.38, 26), (.5, 16), (.62, 32), (.75, -18), (.88, 28)], nt=[(0, 14), (.13, -10), (.25, 38), (.38, -16), (.5, 10), (.63, -14), (.75, 34), (.88, -20)], nl=[(0, 0), (.13, -14), (.38, 14), (.5, 0), (.63, -12), (.88, 12)],
    shL=[(0, 22), (.13, 105), (.25, 125), (.38, 40), (.5, 14), (.63, 120), (.75, 95), (.88, 25)], abL=[(0, 70), (.13, 60), (.25, 40), (.38, 62), (.5, 78), (.63, 20), (.75, 48), (.88, 74)], elL=[(0, 38), (.13, 50), (.25, 95), (.38, 50), (.5, 40), (.63, 88), (.75, 110), (.88, 42)], roL=[(0, 20), (.25, 40), (.5, 10), (.75, 45)],
    shR=[(0, 10), (.13, 74), (.25, 118), (.38, 88), (.5, 12), (.63, 84), (.75, 135), (.88, 70)], abR=[(0, 58), (.13, 14), (.25, 34), (.38, 12), (.5, 72), (.63, 16), (.75, 30), (.88, 10)], elR=[(0, 34), (.13, 62), (.25, 88), (.38, 96), (.5, 35), (.63, 75), (.75, 70), (.88, 100)], roR=[(0, 0), (.13, 45), (.25, 40), (.38, 50), (.5, 10), (.63, 45), (.75, 30), (.88, 45)],
    hfR=[(0, 40), (.12, 66), (.25, 14), (.38, 30), (.5, 22), (.62, 48), (.75, 6), (.88, 46)], haR=[(0, 8), (.12, -10), (.25, 16), (.38, 4), (.5, 18), (.62, -6), (.75, 22), (.88, 4)], knR=[(0, 62), (.12, 74), (.25, 40), (.38, 58), (.5, 30), (.62, 66), (.75, 48), (.88, 78)],
    hfL=[(0, 14), (.12, 22), (.25, 2), (.38, 56), (.5, 34), (.62, 18), (.75, 20), (.88, 38)], haL=[(0, 14), (.12, 6), (.25, 20), (.38, -4), (.5, 10), (.62, 10), (.75, 14), (.88, -8)], knL=[(0, 24), (.12, 36), (.25, 26), (.38, 72), (.5, 52), (.62, 30), (.75, 64), (.88, 50)], anR=[(0, 25), (.5, 35)], anL=[(0, 35), (.5, 20)])
def rotolo(k, n=61):
    f = np.linspace(0, 1, n); g = f + .012 * np.sin(4 * np.pi * f); pit = per([(0, 0), (.12, 7), (.25, -5), (.38, 6), (.5, -2), (.62, 9), (.75, -7), (.88, 4)], f); W = corpo(qm(qx(-720 * g, 2), qx(-90 + pit)), ROTOLO, f); P = posti(W)
    tr = lambda b, v: P[b] + qr(W[b], np.broadcast_to(np.array(v, float), (n, 3)))   # punti di pelle: (posto, raggio)
    core = [(tr('hips', (x, -.02, z)), .075) for x in (-.1, .1) for z in (-.04, .035)] + [(tr('sp3', (x, .2, z)), .075) for x in (-.13, .13) for z in (-.03, .055)] + [(tr('head', (0, .1, .02)), .105)] + [(P['uarm' + s], .065) for s in 'RL']
    arti = [(P[b + s], r) for s in 'RL' for b, r in (('fore', .045), ('hand', .035), ('shin', .06), ('foot', .05), ('toe', .035))]; low = lambda L: np.max([r - p[:, 1] for p, r in L], 0); h = np.maximum(low(core), low(arti) - .05)
    for _ in range(3): h = np.maximum(h * .6, (np.roll(h[:-1], 1)[np.arange(n) % (n - 1)] + 2 * h + np.roll(h[:-1], -1)[np.arange(n) % (n - 1)]) / 4)   # niente sobbalzi a scatti
    hp = np.zeros((n, 3)); hp[:, 1] = h - HDR['bones'][0]['o'][1]; W = W if k == 'rotS' else specchio(W); return (*localiAz(W, hp, True), 2., 0, 1)
# stile libero: tre cicli (sei bracciate) in una mossa, il respiro ogni tre bracciate, una volta per parte; gambe a sei battute. Le mani seguono un
# percorso nell'acqua rispetto alla spalla (avanti, su, in fuori; metri), il gomito resta alto: entrata, presa, trazione, spinta, uscita, recupero
CR_M = [(0, .47, -.07, .02), (.13, .54, -.10, .03), (.25, .45, -.29, .08), (.37, .16, -.47, .03), (.48, -.18, -.45, -.02), (.57, -.45, -.18, .04), (.64, -.42, .06, .14), (.73, -.18, .13, .28), (.83, .14, .12, .25), (.92, .37, .07, .11)]
def ik2n(A, T, a, b, polo):   # due ossa verso T col gomito verso polo: direzioni di braccio e avambraccio e asse di piegamento
    d = T - A; L = np.linalg.norm(d, axis=1); D = np.clip(L, .1, (a + b) * .995); u = d / L[:, None]; q = polo - (polo * u).sum(1)[:, None] * u; q /= np.linalg.norm(q, axis=1)[:, None]
    c = np.clip((a * a + D * D - b * b) / (2 * a * D), -1, 1); E = u * (a * c)[:, None] + q * (a * np.sqrt(1 - c * c))[:, None]; return E, u * D[:, None] - E, np.cross(q, u)
def crawl(k, n=79):
    f = np.linspace(0, 1, n); c = 3 * f; F = {'R': c, 'L': c + .5}; cs = lambda x: np.cos(2 * np.pi * x); rl = -cs(c - .79); g = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    boc = lambda t0: (lambda x: g(x, -.27, -.05) * (1 - g(x, .06, .24)))((c - t0 + 1.5) % 3 - 1.5)   # testa girata a respirare intorno a t0 (in cicli)
    bR, bL = boc(.68), boc(2.18); con = lambda v: list(zip(f[:-1], v[:-1])); gam = lambda ph: 3 * c + ph
    K = dict(st=con(17 * rl), sf=[(0, -5)], nt=con(-40 * rl * (1 - bR - bL) - 62 * bR + 62 * bL), nf=con(-24 + 14 * (bR + bL)), nl=[(0, 0)])
    for s, ph in (('R', 0), ('L', .5)):
        x = gam(ph); K['hf' + s] = con(7 + 13 * cs(x)); K['kn' + s] = con(13 + 11 * cs(x + .30)); K['ha' + s] = [(0, 3)]; K['hr' + s] = [(0, -6)]; K['an' + s] = con(62 + 12 * cs(x + .45)); K['cl' + s] = con(16 + 16 * cs(F[s] - .06))
    W = corpo(qm(qx(83 + 0 * f), qx(27 * rl, 1)), K, f); P = posti(W); h1, h2 = (np.linalg.norm(RST[ix[b]] - RST[ix[a]]) for a, b in (('uarmR', 'foreR'), ('foreR', 'handR')))
    for s, o in (('R', -1), ('L', 1)):
        x = F[s] % 1; A = P['uarm' + s]; m = [per([(q[0], q[i]) for q in CR_M], x) for i in (1, 2, 3)]; e = g(x, .5, .68) * (1 - g(x, .84, 1.)); T = A + np.stack([o * m[2], m[1], m[0]], 1); polo = np.stack([o * (.75 - .25 * e), .65 + .5 * e, -.15 + .25 * e], 1)
        a, b, hx = ik2n(A, T, h1, h2, polo); dq = lambda d: np.array([dirq(d[i], hx[i]) for i in range(n)]); W['uarm' + s] = dq(a); W['fore' + s] = dq(b); w = -12 + 40 * e + 25 * g(x, .3, .5) * (1 - g(x, .5, .6)); W['hand' + s] = qm(W['fore' + s], qx(w))
        for b2 in ('fing', 'tip', 'thumb'): W[b2 + s] = W['hand' + s]
    hp = np.zeros((n, 3)); return (*localiAz(W, hp, True), 3., 0, 1)
MIE = {'rotS': rotolo, 'rotD': rotolo, 'crawl': crawl}
CL = [  # nome nel gioco, raccolta, mossa, fotogrammi al secondo, ciclica
    ('idle', 1, 'Idle_Loop', 10, 1), ('talk', 1, 'Idle_Talking_Loop', 15, 1), ('fold', 2, 'Idle_FoldArms_Loop', 10, 1), ('phone', 2, 'Idle_TalkingPhone_Loop', 12, 1), ('walk', 1, 'Walk_Loop', 24, 1), ('walkf', 1, 'Walk_Formal_Loop', 24, 1), ('jog', 0, 'corsa', 0, 1), ('sprint', 0, 'corsa', 0, 1),
    ('jump0', 1, 'Jump_Start', 24, 0), ('jump1', 1, 'Jump_Loop', 12, 1), ('land', 1, 'Jump_Land', 24, 0), ('swim', 1, 'Swim_Fwd_Loop', 20, 1), ('float', 1, 'Swim_Idle_Loop', 15, 1), ('jab', 1, 'Punch_Jab', 30, 0), ('cross', 1, 'Punch_Cross', 30, 0), ('hook', 2, 'Melee_Hook', 30, 0),
    ('hitC', 1, 'Hit_Chest', 24, 0), ('hitH', 1, 'Hit_Head', 24, 0), ('death', 1, 'Death01', 20, 0), ('getup', 2, 'LayToIdle', 20, 0), ('drive', 1, 'Driving_Loop', 10, 1), ('sit', 1, 'Sitting_Idle_Loop', 10, 1), ('sitTalk', 1, 'Sitting_Talking_Loop', 12, 1), ('crouch', 1, 'Crouch_Idle_Loop', 10, 1), ('crouchW', 1, 'Crouch_Fwd_Loop', 20, 1),
    ('pistolN', 1, 'Pistol_Aim_Neutral', 10, 0), ('pistolU', 1, 'Pistol_Aim_Up', 10, 0), ('pistolD', 1, 'Pistol_Aim_Down', 10, 0), ('pistolI', 1, 'Pistol_Idle_Loop', 10, 1), ('shoot', 1, 'Pistol_Shoot', 30, 0), ('reload', 1, 'Pistol_Reload', 20, 0), ('throw', 2, 'OverhandThrow', 24, 0), ('swing', 1, 'Sword_Attack', 30, 0), ('guard', 1, 'Punch_Enter', 24, 0),
    ('push', 1, 'Push_Loop', 20, 1), ('eat', 2, 'Consume', 20, 0), ('use', 1, 'Interact', 20, 0), ('pick', 1, 'PickUp_Table', 20, 0), ('kneel', 1, 'Fixing_Kneeling', 15, 1), ('roll', 1, 'Roll', 24, 0), ('carry', 2, 'Walk_Carry_Loop', 20, 1), ('yes', 2, 'Yes', 15, 0), ('no', 2, 'Idle_No_Loop', 15, 1),
    ('rotS', 0, 'gt63', 0, 1), ('rotD', 0, 'gt63', 0, 1), ('crawl', 0, 'gt63', 0, 1)]
if __name__ == '__main__':
    buf = bytearray(); hdr = {}
    for nm, lib, src, fps, loop in CL + CL63:
        if nm in FAB:   # gt63: mosse costruite
            q, h, d, fr, fl, ex = FAB[nm](); o = len(buf); buf += np.round(q.clip(-1, 1) * 32767).astype('<i2').tobytes(); buf += np.round(h.clip(-4, 4) * 8191).astype('<i2').tobytes(); buf += b'\0' * ((-len(buf)) % 4)
            hdr[nm] = {**ex, 'o': o, 'n': len(q), 'd': round(d, 4), 'l': loop, 'ph': 0}; print(nm, len(q), round(d, 2), 'anche y', h[:, 1].min().round(2), h[:, 1].max().round(2)); continue
        if nm in MIE:   # (gt63 azioni)
            q, h, d, ph, loop = MIE[nm](nm); o = len(buf); buf += np.round(q.clip(-1, 1) * 32767).astype('<i2').tobytes(); buf += np.round(h.clip(-4, 4) * 8191).astype('<i2').tobytes(); buf += b'\0' * ((-len(buf)) % 4); hdr[nm] = {'o': o, 'n': len(q), 'd': round(d, 4), 'l': loop, 'ph': round(ph, 3), 'v': 0}; print(nm, len(q), 'anche y', h[:, 1].min().round(2), h[:, 1].max().round(2)); continue
        S = (S1, S2)[lib - 1]
        if lib and src not in S.L.clips: print('manca', src, [c for c in S.L.clips if src[:5] in c]); continue
        q, h, d, fr, fl = S.bake(src, fps, loop) if lib else corsa(nm); o = len(buf); buf += np.round(q.clip(-1, 1) * 32767).astype('<i2').tobytes(); buf += np.round(h.clip(-4, 4) * 8191).astype('<i2').tobytes(); buf += b'\0' * ((-len(buf)) % 4)
        dz = (fr - fl)[:, 2]; ph = float(np.argmax(dz[:-1])) / (len(dz) - 1); v = 0
        if not lib: v = RUN[nm]['D'] / RUN[nm]['v'] and RUN[nm]['v'] / LEG
        elif loop and nm in ('walk', 'walkf', 'crouchW', 'carry'):   # velocità del passo: quanto corre indietro il piede a terra
            n = len(fr); vs = []
            for f in (fr, fl):
                y = f[:-1, 1]; vz = np.diff(f[:, 2]) * (n - 1) / d; vs += list(-vz[y < y.min() + .03])
            v = float(np.median(vs)) / S.leg
        hdr[nm] = {**({'D': RUN[nm]['D']} if not lib else {}), 'o': o, 'n': len(q), 'd': round(d, 4), 'l': loop, 'ph': round(ph, 3), 'v': round(v, 3)}; print(nm, src, len(q), round(d, 2), 'fase', round(ph, 2), 'passo', round(v * .91, 2), 'anche y', h[:, 1].min().round(2), h[:, 1].max().round(2))
    j = json.dumps({'bones': len(BONES), 'clips': hdr}, separators=(',', ':')).encode(); j += b' ' * ((-len(j)) % 4); comprimi.scrivi(OUT + 'mosse.bin', b'MOSS' + struct.pack('<I', len(j)) + j + bytes(buf)); print('byte', len(buf))
