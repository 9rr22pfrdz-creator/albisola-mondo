# Mosse del personaggio: dalle due raccolte «Universal Animation Library» di Quaternius (CC0) a data/mosse.bin.
#   python tools/mosse.py <UAL1 .glb> <UAL2 .glb> <persona.bin> [cartella d'uscita, predefinita data]
# Ogni mossa è riportata sullo scheletro di tools/personaggio.py (rotazioni a zero = sull'attenti), campionata a passo fisso; rotazioni
# locali a 16 bit, più lo spostamento delle anche in frazioni della gamba. Le mosse cicliche combaciano tra ultimo e primo fotogramma.
import sys, os, json, struct
import numpy as np
F1, F2, PERS = sys.argv[1:4]
OUT = (sys.argv[4] if len(sys.argv) > 4 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')).rstrip('/') + '/'
b = open(PERS, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; HDR = json.loads(b[8:8 + n]); BONES = [x['n'] for x in HDR['bones']]; PAR = [x['p'] for x in HDR['bones']]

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
ADJ = {'Idle_Loop': (.45, .35), 'Idle_Talking_Loop': (.6, .35), 'Idle_FoldArms_Loop': (1, .35), 'Idle_TalkingPhone_Loop': (.6, .35), 'Walk_Loop': (.55, .8), 'Walk_Formal_Loop': (.55, .8), 'Jog_Fwd_Loop': (.75, .9), 'Sprint_Loop': (.8, .9), 'Pistol_Idle_Loop': (.8, .5), 'Yes': (.6, .35), 'Idle_No_Loop': (.6, .35), 'Interact': (.8, .5), 'Consume': (.8, .5)}
GROUND = {'Idle_Loop': 1, 'Idle_Talking_Loop': 1, 'Idle_FoldArms_Loop': 1, 'Idle_TalkingPhone_Loop': 1, 'Walk_Loop': 1, 'Walk_Formal_Loop': 1, 'Jog_Fwd_Loop': 0, 'Sprint_Loop': 0, 'Punch_Jab': 1, 'Punch_Cross': 1, 'Punch_Enter': 1, 'Crouch_Idle_Loop': 1, 'Crouch_Fwd_Loop': 1, 'Yes': 1, 'Idle_No_Loop': 1, 'Interact': 1, 'Consume': 1, 'Sword_Attack': 1, 'OverhandThrow': 1, 'Melee_Hook': 1, 'Jump_Land': 1}
ix = {b: i for i, b in enumerate(BONES)}; RST = np.zeros((len(BONES), 3))   # posizioni a riposo rispetto alle anche
for i, x in enumerate(HDR['bones']): RST[i] = 0 if x['p'] < 0 else RST[x['p']] + np.array(x['o'])
LEG = RST[ix['thighR'], 1] - RST[ix['footR'], 1]
S1, S2 = Src(F1, 0), Src(F2, 1)
CL = [  # nome nel gioco, raccolta, mossa, fotogrammi al secondo, ciclica
    ('idle', 1, 'Idle_Loop', 10, 1), ('talk', 1, 'Idle_Talking_Loop', 15, 1), ('fold', 2, 'Idle_FoldArms_Loop', 10, 1), ('phone', 2, 'Idle_TalkingPhone_Loop', 12, 1), ('walk', 1, 'Walk_Loop', 24, 1), ('walkf', 1, 'Walk_Formal_Loop', 24, 1), ('jog', 1, 'Jog_Fwd_Loop', 24, 1), ('sprint', 1, 'Sprint_Loop', 24, 1),
    ('jump0', 1, 'Jump_Start', 24, 0), ('jump1', 1, 'Jump_Loop', 12, 1), ('land', 1, 'Jump_Land', 24, 0), ('swim', 1, 'Swim_Fwd_Loop', 20, 1), ('float', 1, 'Swim_Idle_Loop', 15, 1), ('jab', 1, 'Punch_Jab', 30, 0), ('cross', 1, 'Punch_Cross', 30, 0), ('hook', 2, 'Melee_Hook', 30, 0),
    ('hitC', 1, 'Hit_Chest', 24, 0), ('hitH', 1, 'Hit_Head', 24, 0), ('death', 1, 'Death01', 20, 0), ('getup', 2, 'LayToIdle', 20, 0), ('drive', 1, 'Driving_Loop', 10, 1), ('sit', 1, 'Sitting_Idle_Loop', 10, 1), ('sitTalk', 1, 'Sitting_Talking_Loop', 12, 1), ('crouch', 1, 'Crouch_Idle_Loop', 10, 1), ('crouchW', 1, 'Crouch_Fwd_Loop', 20, 1),
    ('pistolN', 1, 'Pistol_Aim_Neutral', 10, 0), ('pistolU', 1, 'Pistol_Aim_Up', 10, 0), ('pistolD', 1, 'Pistol_Aim_Down', 10, 0), ('pistolI', 1, 'Pistol_Idle_Loop', 10, 1), ('shoot', 1, 'Pistol_Shoot', 30, 0), ('reload', 1, 'Pistol_Reload', 20, 0), ('throw', 2, 'OverhandThrow', 24, 0), ('swing', 1, 'Sword_Attack', 30, 0), ('guard', 1, 'Punch_Enter', 24, 0),
    ('push', 1, 'Push_Loop', 20, 1), ('eat', 2, 'Consume', 20, 0), ('use', 1, 'Interact', 20, 0), ('pick', 1, 'PickUp_Table', 20, 0), ('kneel', 1, 'Fixing_Kneeling', 15, 1), ('roll', 1, 'Roll', 24, 0), ('carry', 2, 'Walk_Carry_Loop', 20, 1), ('yes', 2, 'Yes', 15, 0), ('no', 2, 'Idle_No_Loop', 15, 1)]
if __name__ == '__main__':
    buf = bytearray(); hdr = {}
    for nm, lib, src, fps, loop in CL:
        S = (S1, S2)[lib - 1]
        if src not in S.L.clips: print('manca', src, [c for c in S.L.clips if src[:5] in c]); continue
        q, h, d, fr, fl = S.bake(src, fps, loop); o = len(buf); buf += np.round(q.clip(-1, 1) * 32767).astype('<i2').tobytes(); buf += np.round(h.clip(-4, 4) * 8191).astype('<i2').tobytes(); buf += b'\0' * ((-len(buf)) % 4)
        dz = (fr - fl)[:, 2]; ph = float(np.argmax(dz[:-1])) / (len(dz) - 1); v = 0
        if loop and nm in ('walk', 'walkf', 'jog', 'sprint', 'crouchW', 'carry'):   # velocità del passo: quanto corre indietro il piede a terra
            n = len(fr); vs = []
            for f in (fr, fl):
                y = f[:-1, 1]; vz = np.diff(f[:, 2]) * (n - 1) / d; vs += list(-vz[y < y.min() + .03])
            v = float(np.median(vs)) / S.leg
        hdr[nm] = {'o': o, 'n': len(q), 'd': round(d, 4), 'l': loop, 'ph': round(ph, 3), 'v': round(v, 3)}; print(nm, src, len(q), round(d, 2), 'fase', round(ph, 2), 'passo', round(v * .91, 2), 'anche y', h[:, 1].min().round(2), h[:, 1].max().round(2))
    j = json.dumps({'bones': len(BONES), 'clips': hdr}, separators=(',', ':')).encode(); j += b' ' * ((-len(j)) % 4); open(OUT + 'mosse.bin', 'wb').write(b'MOSS' + struct.pack('<I', len(j)) + j + bytes(buf)); print('byte', len(buf))
