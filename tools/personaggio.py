# Personaggio umano: dal corpo MakeHuman (CC0) a data/persona.bin + data/persona.webp (atlante) + data/volto.webp + data/peli.webp.
#   python tools/personaggio.py <cartella ara3d-data/package/assets> [cartella d'uscita, predefinita data]
# Serve Python con bpy (Blender come modulo), numpy e pillow. Un solo corpo con uno scheletro di 28 ossa; i capi, le scarpe e i tagli di
# capelli sono pezzi separati sullo stesso scheletro e sullo stesso atlante in grigio: il gioco (js/persona.js) li unisce e li colora.
# Ossa: posa di riposo "sull'attenti" (braccia lungo il corpo) con tutte le rotazioni a zero, come i gruppi del vecchio eroe di js/foot.js.
import sys, os, gzip, json, struct, math, functools; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import comprimi
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from PIL import Image, ImageDraw, ImageFilter

A = sys.argv[1].rstrip('/') + '/'
OUT = (sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')).rstrip('/') + '/'

# ---------------------------------------------------------------- lettura dei pacchetti
def load(f):
    d = gzip.decompress(open(A + f, 'rb').read()); n = struct.unpack('<I', d[4:8])[0]; j = json.loads(d[8:8 + n].decode()); o = 8 + n; o += (-o) % 4
    T = {'Uint32Array': '<u4', 'Uint8Array': 'u1', 'Float32Array': '<f4', 'Uint16Array': '<u2'}
    return j['meta'], {a['name']: np.frombuffer(d, T[a['type']], a['length'], o + a['offset']).copy() for a in j['arrays']}
BM, BA = load('base.pack')
@functools.lru_cache(None)
def targets(): return load('targets.pack')
def shape(tg):
    P = BA['positions'].reshape(-1, 3).astype('f8').copy(); tm, t = targets()
    for k, w in tg.items():
        s, n, sc = tm['targets'][k]; sl = slice(s, s + n)
        d = np.stack([(t[c + 'lo'][sl].astype('i4') | (t[c + 'hi'][sl].astype('i4') << 8)).cumsum().astype('u2').astype('i2') for c in 'xyz'], 1) * sc
        np.add.at(P, np.cumsum(t['idx'][sl].astype('i8')), d * w)   # indici e valori scritti come differenze
    return P
class Piece: pass
def fit(f, P):
    m, a = load('proxies/' + f + '.pack'); D = Piece()
    D.R = a['refs'].reshape(-1, 3).astype('i8'); D.W = a['weights'].reshape(-1, 3); O = a['offsets'].reshape(-1, 3)
    s = np.array([abs(P[x[0]][i] - P[x[1]][i]) / x[2] for i, x in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    D.V = (P[D.R] * D.W[:, :, None]).sum(1) + O * s
    fs = a['faceSizes']; fv = a['faceVerts'].reshape(len(fs), -1); fu = a['faceUVs'].reshape(len(fs), -1)
    D.F = [fv[i][:n].tolist() for i, n in enumerate(fs)]; D.U = [fu[i][:n].tolist() for i, n in enumerate(fs)]
    D.uv = a['uvs'].reshape(-1, 2); D.hide = set(a['deleteVerts'].tolist()) if 'deleteVerts' in a else set(); D.tex = m.get('material', {}).get('diffuse')
    D.S = [0] * len(D.F); return D
def islands(F, n):
    p = list(range(n))
    def f(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for fc in F:
        for v in fc[1:]: p[f(v)] = f(fc[0])
    g = {}
    for i, fc in enumerate(F): g.setdefault(f(fc[0]), []).append(i)
    return sorted(g.values(), key=lambda x: -len(x))
def fuv(D, i): return D.uv[D.U[i]].mean(0)
def fce(D, i): return D.V[D.F[i]].mean(0)
def keep(D, idx, slot=None):   # sottoinsieme di facce
    E = Piece(); E.__dict__.update(D.__dict__); E.F = [D.F[i] for i in idx]; E.U = [D.U[i] for i in idx]; E.S = [D.S[i] if slot is None else slot for i in idx]; return E
def join(*Ds):
    E = Piece(); E.V = np.concatenate([d.V for d in Ds]); E.R = np.concatenate([d.R for d in Ds]); E.W = np.concatenate([d.W for d in Ds]); E.uv = np.concatenate([d.uv for d in Ds]); E.F = []; E.U = []; E.S = []; a = b = 0
    for d in Ds: E.F += [[v + a for v in f] for f in d.F]; E.U += [[v + b for v in f] for f in d.U]; E.S += d.S; a += len(d.V); b += len(d.uv)
    return E

# ---------------------------------------------------------------- il protagonista: uomo sui trenta, asciutto
M = 'macrodetails/'
def mix(old, mus, hgt, idl):
    t = {}
    for a, wa in (('young', 1 - old), ('old', old)):
        t[M + f'caucasian-male-{a}'] = wa
        for mu, wm in (('averagemuscle', 1 - mus), ('maxmuscle', mus)):
            w = wa * wm; t[M + f'universal-male-{a}-{mu}-averageweight'] = w
            t[M + f'height/male-{a}-{mu}-averageweight-maxheight'] = w * hgt; t[M + f'proportions/male-{a}-{mu}-averageweight-idealproportions'] = w * idl
    return t
FACE = {'head/head-square': .15, 'chin/chin-width-incr': .1, 'chin/chin-bones-incr': .2, 'nose/nose-hump-incr': .25, 'nose/nose-point-width-decr': .25, 'eyebrows/eyebrows-trans-down': .2,
        'cheek/l-cheek-volume-decr': .25, 'cheek/r-cheek-volume-decr': .25}
TG = {**mix(.2, .45, .1, .6), **FACE}

# ---------------------------------------------------------------- scheletro
BONES = [('hips', None), ('sp1', 'hips'), ('sp2', 'sp1'), ('sp3', 'sp2'), ('neck', 'sp3'), ('head', 'neck')]
for s in 'RL': BONES += [('clav' + s, 'sp3'), ('uarm' + s, 'clav' + s), ('fore' + s, 'uarm' + s), ('hand' + s, 'fore' + s), ('fing' + s, 'hand' + s), ('tip' + s, 'fing' + s), ('thumb' + s, 'hand' + s)]
for s in 'RL': BONES += [('thigh' + s, 'hips'), ('shin' + s, 'thigh' + s), ('foot' + s, 'shin' + s), ('toe' + s, 'foot' + s)]
BI = {b: i for i, (b, _) in enumerate(BONES)}
def side(n): return n[-1] if n[-2:] in ('.L', '.R') else ''
def bmap(n):   # osso di MakeHuman -> osso del gioco
    s = side(n); b = n[:-2] if s else n
    if b.startswith(('upperleg', 'pelvis')): return 'thigh' + s if b.startswith('upper') else 'hips'
    if b.startswith('lowerleg'): return 'shin' + s
    if b == 'foot': return 'foot' + s
    if b.startswith('toe'): return 'toe' + s
    if b in ('clavicle',): return 'clav' + s
    if b.startswith('shoulder01'): return 'uarm' + s if False else 'clav' + s
    if b.startswith('upperarm'): return 'uarm' + s
    if b.startswith('lowerarm'): return 'fore' + s
    if b == 'wrist' or b.startswith('metacarpal'): return 'hand' + s
    if b.startswith('finger1'): return 'hand' + s if b == 'finger1-1' and False else 'thumb' + s
    if b.startswith('finger'): return ('fing' if b.endswith('-1') else 'tip') + s
    if b in ('root', 'spine05'): return 'hips'
    if b == 'spine04': return 'sp1'
    if b == 'spine03': return 'sp2'
    if b in ('spine02', 'spine01') or b.startswith('breast'): return 'sp3'
    if b.startswith('neck'): return 'neck'
    return 'head'
bmapi = np.array([BI[bmap(b['name'])] for b in BM['bones']])
def baseweights():
    W = np.zeros((len(BA['positions']) // 3, len(BONES)), 'f4'); o = BA['wOff']
    vi = np.repeat(np.arange(len(o) - 1), np.diff(o)); np.add.at(W, (vi, bmapi[BA['wBone']]), BA['wVal']); s = W.sum(1, keepdims=True); W /= np.maximum(s, 1e-9); return W
BW = baseweights()

def arcm(a, b):   # rotazione minima che porta a su b
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def closehands(P):   # la mano di MakeHuman ha le dita a ventaglio: si raccolgono verso il medio
    nm = [b['name'] for b in BM['bones']]; o = BA['wOff']; vi = np.repeat(np.arange(len(o) - 1), np.diff(o)); J = lambda n: P[BM['joints'][n]].mean(0)
    for s in 'LR':
        mid = J(f'finger3-3.{s}____tail') - J(f'finger3-1.{s}____head'); mid /= np.linalg.norm(mid)
        for k, amt in ((1, .42), (2, .85), (4, .85), (5, .85)):
            h = J(f'finger{k}-1.{s}____head'); d = J(f'finger{k}-3.{s}____tail') - h; d /= np.linalg.norm(d); t = d * (1 - amt) + mid * amt; R = arcm(d, t); w = np.zeros(len(P)); ids = [i for i, n in enumerate(nm) if n.startswith(f'finger{k}-') and n.endswith('.' + s)]; m = np.isin(BA['wBone'], ids); np.add.at(w, vi[m], BA['wVal'][m]); w = np.clip(w, 0, 1)[:, None]; P = P * (1 - w) + ((P - h) @ R.T + h) * w
    return P
# sotto l'ascella le normali guardano in giù: a braccio indietro la maglia lì si apre e resterebbe una macchia nera sul fianco. Dalla parte del
# busto si voltano in fuori (posizioni, normali e peso del braccio con la stessa forma; anche per tools/gente.py)
PITS = ('maglietta', 'canotta', 'camicia', 'felpa', 'giacca', 'elegante', 'corpo', 'tutamaglia', 'gilet')
def pits(pos, nor, arm, HEAD):
    x, y = np.abs(pos[..., 0]), pos[..., 1]; r = np.hypot(x - abs(HEAD['uarmR'][0]) - .02, y - HEAD['uarmR'][1] + .13)
    k = (np.clip((.13 - r) / .09, 0, 1) * (1 - .7 * np.clip(arm, 0, 1)) * np.clip((.05 - nor[..., 1]) / .3, 0, 1))[..., None]
    nor = nor * (1 - k * np.array([.35, .92, .35])) + k * np.sign(pos[..., :1]) * np.array([.75, 0, 0]); return nor / np.maximum(np.linalg.norm(nor, axis=-1, keepdims=True), 1e-9)
P = closehands(shape(TG))
shoes0 = fit('shoes_shoes05', P)
low = shoes0.V[:, 1].min(); P[:, 1] -= low; P *= 1.78 / P[:13380, 1].max()   # metri: alto 1,78, suola a terra
def jn(n): return P[BM['joints'][n]].mean(0)
def hd(n): return jn(n + '____head')
HEAD = {'hips': (hd('upperleg01.L') + hd('upperleg01.R')) / 2, 'sp1': hd('spine04'), 'sp2': hd('spine03'), 'sp3': hd('spine02'), 'neck': hd('neck01'), 'head': hd('head')}
for s in 'RL':
    e = '.' + s
    HEAD.update({'clav' + s: hd('clavicle' + e), 'uarm' + s: hd('upperarm01' + e), 'fore' + s: hd('lowerarm01' + e), 'hand' + s: hd('wrist' + e), 'fing' + s: hd('finger3-1' + e), 'tip' + s: hd('finger3-2' + e), 'thumb' + s: hd('finger1-1' + e),
                 'thigh' + s: hd('upperleg01' + e), 'shin' + s: hd('lowerleg01' + e), 'foot' + s: hd('foot' + e), 'toe' + s: hd('toe2-1' + e)})
TIP = {s: jn('finger3-3.' + s + '____tail') for s in 'RL'}
DOWN = np.array([0, -1., 0]); RB = {b: np.eye(3) for b in BI}
for s in 'RL':
    RB['uarm' + s] = arcm(HEAD['fore' + s] - HEAD['uarm' + s], DOWN); RB['fore' + s] = arcm(HEAD['hand' + s] - HEAD['fore' + s], DOWN); RB['hand' + s] = arcm(HEAD['fing' + s] - HEAD['hand' + s], DOWN)
    RB['fing' + s] = arcm(HEAD['tip' + s] - HEAD['fing' + s], DOWN); RB['tip' + s] = arcm(TIP[s] - HEAD['tip' + s], DOWN); RB['thumb' + s] = RB['hand' + s]
    RB['thigh' + s] = arcm(HEAD['shin' + s] - HEAD['thigh' + s], DOWN); RB['shin' + s] = arcm(HEAD['foot' + s] - HEAD['shin' + s], DOWN)
    d = HEAD['toe' + s] - HEAD['foot' + s]; yw = math.atan2(d[0], d[2]) * .8; RB['foot' + s] = RB['toe' + s] = np.array([[math.cos(yw), 0, -math.sin(yw)], [0, 1, 0], [math.sin(yw), 0, math.cos(yw)]])
bones = []
for b, p in BONES:
    o = HEAD[b] if p is None else RB[p] @ (HEAD[b] - HEAD[p]); inv = np.eye(4); inv[:3, :3] = RB[b]; inv[:3, 3] = -RB[b] @ HEAD[b]
    bones.append({'n': b, 'p': -1 if p is None else BI[p], 'o': [round(float(x), 5) for x in o], 'inv': [round(float(x), 6) for x in inv.T.flatten()]})
thumbdir = {s: (RB['hand' + s] @ (jn('finger1-3.' + s + '____tail') - HEAD['thumb' + s])).tolist() for s in 'RL'}
print('altezza', P[:13380, 1].max(), 'anche', HEAD['hips'], 'spalla', HEAD['uarmL'], 'braccio', np.linalg.norm(HEAD['foreL'] - HEAD['uarmL']), np.linalg.norm(HEAD['handL'] - HEAD['foreL']), 'gamba', np.linalg.norm(HEAD['shinL'] - HEAD['thighL']), np.linalg.norm(HEAD['footL'] - HEAD['shinL']))

# ---------------------------------------------------------------- pezzi
# tinte: 0 pelle, 1 sopra, 2 sotto la giacca, 3 cravatta, 4 pantaloni, 5 scarpe, 6 suola, 7 capelli, 8 nessuna, 9 volto (trama a parte)
bpy.ops.wm.read_factory_settings(use_empty=True)
def vweights(D): return (BW[D.R] * np.abs(D.W)[:, :, None]).sum(1)
def mesh(D, W=None):
    m = bpy.data.meshes.new('m'); m.from_pydata([tuple(v) for v in D.V], [], D.F); u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', np.array([D.uv[x] for f in D.U for x in f], 'f4').flatten())
    m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); o = bpy.data.objects.new('o', m); bpy.context.scene.collection.objects.link(o)
    if W is not None:
        for b in range(len(BONES)):
            w = W[:, b]; idx = np.nonzero(w > .004)[0]
            if len(idx):
                g = o.vertex_groups.new(name=str(b))
                for i in idx: g.add([int(i)], float(w[i]), 'REPLACE')
    return o
PIECES = {}
def bvh(D): return BVHTree.FromPolygons([tuple(v) for v in D.V], D.F)
rng = np.random.default_rng(3); _d = rng.normal(size=(40, 3)); _d /= np.linalg.norm(_d, axis=1, keepdims=True)
def piece(name, D, tris, tile, ao=None, W=None, hide=None, noDec=False, uvkeep=False):
    used = sorted({v for f in D.F for v in f}); mp = {v: i for i, v in enumerate(used)}
    E = Piece(); E.V = D.V[used]; E.F = [[mp[v] for v in f] for f in D.F]; E.U = D.U; E.uv = D.uv; E.S = D.S
    W = (vweights(D) if W is None else W)[used]; o = mesh(E, W); n0 = sum(len(f) - 2 for f in E.F)
    if hide is None:   # le cuciture aperte si chiudono: niente fessure dopo la riduzione
        wl = o.modifiers.new('w', 'WELD'); wl.merge_threshold = .0004
    if tris < n0 and not noDec:
        md = o.modifiers.new('d', 'DECIMATE'); md.ratio = tris / n0; md.use_collapse_triangulate = True
    else: md = o.modifiers.new('t', 'TRIANGULATE')
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()), preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get())
    names = [int(g.name) for g in o.vertex_groups]; nv = len(me.vertices); WW = np.zeros((nv, len(BONES)))
    for v in me.vertices:
        for g in v.groups: WW[v.index, names[g.group]] = g.weight
    pos = np.array([v.co[:] for v in me.vertices]); tri = np.array([p.vertices[:] for p in me.polygons]); uv = np.array([l.uv[:] for l in me.uv_layers[0].data]).reshape(-1, 3, 2); nor = np.array([x.vector[:] for x in me.corner_normals]).reshape(-1, 3, 3)
    kd = KDTree(len(E.F)); [kd.insert(E.V[f].mean(0), i) for i, f in enumerate(E.F)]; kd.balance(); slot = np.array([E.S[kd.find(pos[t].mean(0))[1]] for t in tri])
    vn = np.zeros((nv, 3)); np.add.at(vn, tri.flatten(), nor.reshape(-1, 3)); vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9)
    if name in PITS: nor = pits(pos[tri], nor, WW[:, [BI[b + s] for b in ('uarm', 'fore', 'hand') for s in 'RL']].sum(1)[tri], HEAD)
    occ = np.ones(nv)
    if ao:
        for i in range(nv):
            q = Vector(pos[i] + vn[i] * .006); h = t = 0
            for d in _d:
                c = d @ vn[i]
                if c < 0: d = -d; c = -c
                t += c; r = min((x[3] for x in (b.ray_cast(q, Vector(d), .28) for b in ao) if x[0] is not None), default=None)
                if r is not None: h += c * (1 - r / .28) ** .5
            occ[i] = 1 - h / t
    hid = None
    if hide:   # vertici del corpo coperti da ogni capo
        kv = KDTree(len(E.V)); [kv.insert(v, i) for i, v in enumerate(E.V)]; kv.balance(); near = [used[kv.find(p)[1]] for p in pos]; hid = np.zeros(nv, 'u2')
        for bit, hs in enumerate(hide): hid |= (np.array([int(D.R[v][int(np.argmax(D.W[v]))]) in hs for v in near]).astype('u2') << bit)
    PIECES[name] = dict(pos=pos, tri=tri, uv=uv, nor=nor, slot=slot, w=WW, ao=occ, hid=hid, tile=tile); print(f'  {name}: {n0} -> {len(tri)}'); bpy.data.objects.remove(o)

BODY = fit('body_male1591', P); UI = islands(BODY.U, len(BODY.uv))
tee = fit('outfit_male_casualsuit04', P); sweat = fit('outfit_male_casualsuit02', P); shirt = fit('outfit_male_casualsuit03', P); jack = fit('outfit_male_casualsuit05', P); suit = fit('outfit_male_elegantsuit01', P)
def cc(D): return islands(D.F, len(D.V))
cT = cc(tee); jeans = keep(tee, cT[0], 4); teeT = keep(tee, cT[1], 1); cS = cc(sweat); sweatT = keep(sweat, cS[0], 1)
cJ = cc(jack); jackT = keep(jack, cJ[0] + cJ[3], 1); jackIn = keep(jack, cJ[2], 2)
cE = cc(suit); trous = keep(suit, cE[1], 4); suitT = keep(suit, cE[0], 1)
im = np.asarray(Image.open(A + 'textures/' + suit.tex).convert('L')).astype(int); H, Wd = im.shape[:2]; front = []
for c in islands(suitT.U, len(suitT.uv)):   # isole della trama: chiare = camicia (collo, polsini, davanti), scure = giacca
    v = np.mean([im[min(H - 1, int((1 - fuv(suitT, i)[1]) * H)), min(Wd - 1, int(fuv(suitT, i)[0] * Wd))] for i in c])
    if v > 100:
        for i in c: suitT.S[i] = 2
        if len(c) > 400: front = c
yf = [fce(suitT, i)[1] for i in front]; y1, y0 = max(yf) - .02, min(yf)
tieT = keep(suitT, [i for i in front if fce(suitT, i)[1] < y1 and abs(fce(suitT, i)[0]) < .017 + .02 * min(1, max(0, (y1 - .035 - fce(suitT, i)[1]) / (y1 - y0))) - (.006 if fce(suitT, i)[1] < y1 - .035 and fce(suitT, i)[1] > y1 - .06 else 0)], 3)
tieT.V = suitT.V.copy(); tieT.V[:, 2] += .004; tieT.V[:, 1] += .001
cH = cc(shirt); print('camicia', [(len(c), shirt.V[[v for i in c for v in shirt.F[i]]][:, 1].min().round(2)) for c in cH[:6]])
def ypants(c, D): return D.V[[v for i in c for v in D.F[i]]][:, 1].min() < .4
shirtT = keep(shirt, [i for c in cH if not ypants(c, shirt) for i in c], 1)
collar = keep(shirtT, [i for i in range(len(shirtT.F)) if fce(shirtT, i)[1] > HEAD['neck'][1] - .055 and abs(fce(shirtT, i)[0]) < .1])
# coperture del corpo per capo: bit 0.. = maglietta, canotta, polo, camicia, felpa, giacca, pelle, elegante | lunghi, bermuda | scarpe
waist = HEAD['hips'][1] + .06; armb = [BI[b + s] for b in ('uarm', 'fore', 'hand') for s in 'RL']; armw = BW[:, armb].sum(1); knee = HEAD['shinL'][1] + .06
def up(D): return {v for v in D.hide if P[v][1] > waist}

def dn(D): return {v for v in D.hide if P[v][1] <= waist + .08}
isfoot = set(np.nonzero(BW[:, [BI['footL'], BI['footR'], BI['toeL'], BI['toeR']]].sum(1) > .3)[0].tolist())
sockY = fit('shoes_shoes05', P).V[:, 1].max() - .012; hemY = teeT.V[[v for f in teeT.F for v in f]][:, 1].min() + .05   # sopra l'orlo della maglia i pantaloni non servono
jeans = keep(jeans, [i for i in range(len(jeans.F)) if fce(jeans, i)[1] < hemY]); trous = keep(trous, [i for i in range(len(trous.F)) if fce(trous, i)[1] < hemY])
def norms(D): o = mesh(D); o.data.update(); n = np.array([v.normal[:] for v in o.data.vertices]); bpy.data.objects.remove(o); return n
hem0 = hemY - .05
_a = np.array([np.mean([armw[v] for v in teeT.R[i]]) for i in range(len(teeT.V))]); teeT.V = teeT.V + norms(teeT) * (.008 * np.clip((_a - .15) / .4, 0, 1))[:, None]   # manica un po' più larga del braccio
for D in (jeans, trous): D.V = D.V - norms(D) * (.018 * np.clip((D.V[:, 1] - hem0 + .04) / .05, 0, 1))[:, None]   # in vita stanno sotto la maglia
canH = {v for v in up(tee) if armw[v] < .25 and abs(P[v][0]) < .165}
_tv = teeT.V[[v for f in teeT.F for v in f]]; slx = np.abs(_tv[:, 0]).max()
def sl(h): return {v for v in h if armw[v] < .5 or abs(P[v][0]) < slx - .055}   # maniche corte: il braccio comincia poco dentro l'orlo
hnd = BW[:, [BI[b + s] for b in ('hand', 'fing', 'tip', 'thumb') for s in 'RL']].sum(1); slv = {v for v in range(13380) if armw[v] > .5 and hnd[v] < .05 and min(np.linalg.norm(P[v] - HEAD['handR']), np.linalg.norm(P[v] - HEAD['handL'])) > .05}   # maniche lunghe
HID = [sl(up(tee)), canH, sl(up(tee)), up(shirt) | slv, up(sweat) | slv, up(jack) | slv, up(jack) | slv, up(suit) | slv, dn(tee) | dn(suit) | {v for v in range(13380) if .1 < P[v][1] < waist and armw[v] < .1 and v not in isfoot}, {v for v in range(13380) if knee + .02 < P[v][1] < waist and armw[v] < .1}, isfoot | {v for v in range(13380) if P[v][1] < sockY and armw[v] < .1}]
# bit 11..15: dove il capo passa davvero sopra la pelle, fino all'orlo (maglietta e polo, camicia, felpa, giacche, elegante): lì non si toglie ma rientra (js/persona.js)
_bn = np.zeros((len(P), 3))
for f in BODY.F:
    c_ = np.cross(BODY.V[f[1]] - BODY.V[f[0]], BODY.V[f[2]] - BODY.V[f[0]])
    for v in f: _bn[int(BODY.R[v][int(np.argmax(BODY.W[v]))])] += c_
_bn /= np.maximum(np.linalg.norm(_bn, axis=1, keepdims=True), 1e-9)
def under(D): b = bvh(D); return {v for v in range(len(P)) if P[v][1] > waist - .1 and _bn[v].any() and b.ray_cast(Vector(P[v] - _bn[v] * .012), Vector(_bn[v]), .06)[0] is not None}
HID += [under(teeT), under(shirtT), under(sweatT), under(jackT) | under(jackIn), under(suitT)]
uvb = np.array([BODY.uv[[x for i in c for x in BODY.U[i]]].mean(0) for c in UI]); headI = [k for k, c in enumerate(UI) if np.mean([BW[BODY.R[v][0], [BI['head'], BI['neck']]].sum() for i in c for v in BODY.F[i]]) > .6]
print('isole UV corpo', [(k, len(UI[k]), np.round(uvb[k], 2).tolist()) for k in range(len(UI))], 'testa', headI)
headF = [i for k in headI for i in UI[k]]; hs = set(headF); handF = [i for i in range(len(BODY.F)) if i not in hs and np.mean([BW[BODY.R[v][0], [BI[b + s] for b in ('hand', 'fing', 'tip', 'thumb') for s in 'RL']].sum() for v in BODY.F[i]]) > .5]; hh = set(handF)
restF = [i for i in range(len(BODY.F)) if i not in hs and i not in hh]
bB = bvh(BODY)
piece('volto', keep(BODY, headF, 9), 1150, 'volto', [bB], hide=HID); piece('mani', keep(BODY, handF, 0), 420, 'corpo', [bB], hide=HID); piece('corpo', keep(BODY, restF, 0), 900, 'corpo', [bB], hide=HID)
eyes = fit('eyes_low-poly', P); ef = [i for i in range(len(eyes.F)) if fce(eyes, i)[2] > eyes.V[:, 2].mean()]; piece('occhi', keep(eyes, ef, 8), 90, 'occhi')
jt, tt = bvh(jeans), bvh(trous)
piece('jeans', jeans, 840, 'denim', [jt]); piece('pantaloni', trous, 760, 'liscio', [tt])
berm = keep(trous, [i for i in range(len(trous.F)) if fce(trous, i)[1] > knee - .02]); berm.V = trous.V.copy(); berm.V[:, 1] = np.maximum(berm.V[:, 1], knee - .012); piece('bermuda', berm, 420, 'liscio', [tt])
legs = [jt]
piece('maglietta', teeT, 700, 'maglia', legs + [bvh(teeT)])
noslv = keep(teeT, [i for i in range(len(teeT.F)) if fuv(teeT, i)[0] < .72]); piece('canotta', noslv, 420, 'maglia', legs + [bvh(noslv)])
piece('cravatta', tieT, 90, 'liscio')
piece('collo', collar, 90, 'liscio', [bvh(collar), bB])
piece('camicia', shirtT, 900, 'liscio', legs + [bvh(shirtT)]); piece('felpa', sweatT, 720, 'maglia2', legs + [bvh(sweatT)])
def hoodmesh():   # cappuccio abbassato: una sacca dietro al collo
    c = HEAD['neck'] + np.array([0, -.005, -.005]); V = []; F = []; n = 14; m = 8
    for i in range(n + 1):
        a = math.pi * (-.62 + 1.24 * i / n); back = max(0, math.cos(a)) ; r = .018 + .042 * back ** 1.5; px = math.sin(a) * .1; pz = -math.cos(a) * .085 + .03 * (1 - back) - .01; py = -.03 * back - .045 * (1 - back) ** 2 + .02
        out = np.array([math.sin(a), 0, -math.cos(a)])
        for j in range(m): b = 2 * math.pi * j / m; V.append(c + np.array([px, py, pz]) + out * math.cos(b) * r * .85 + np.array([0, math.sin(b) * r * (1.15 if math.sin(b) < 0 else .8), 0]))
    for i in range(n):
        for j in range(m): F.append([i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j])
    D = Piece(); D.V = np.array(V); D.F = F; D.uv = np.array([[.3, .8], [.35, .8], [.35, .85], [.3, .85]]); D.U = [[0, 1, 2, 3]] * len(F); D.S = [1] * len(F); W = np.zeros((len(V), len(BONES))); W[:, BI['sp3']] = 1; return D, W
hD, hW = hoodmesh(); piece('cappuccio', hD, 999, 'maglia2', [bvh(hD), bB], W=hW)
jk = join(jackT, jackIn); piece('giacca', jackT, 900, 'giacca', legs + [bvh(jk)]); piece('sotto', jackIn, 170, 'liscio', [bvh(jk)])
piece('elegante', suitT, 1100, 'liscio', legs + [bvh(suitT)])
def shoe(f): D = fit(f, P); c = cc(D); return D, keep(D, [i for x in c if len(x) > 300 or 'shoes03' in f and len(x) != 126 for i in x], 5), keep(D, [i for x in c if len(x) == 126 for i in x], 8)
s5, sn, sock = shoe('shoes_shoes05'); s4, el, _ = shoe('shoes_shoes04'); g0 = lambda D: D.V[[v for f in D.F for v in f]][:, 1].min()
for D in (sn, el):
    lo = g0(D)
    for i in range(len(D.F)): D.S[i] = 6 if fce(D, i)[1] < lo + .022 else 5
elB = keep(el, range(len(el.F))); elB.V = el.V.copy(); elB.V[:, 1] -= g0(el)
piece('ginnastica', sn, 440, 'sneaker', [bvh(sn)]); piece('scarpe', elB, 420, 'cuoio', [bvh(elB)]); sock.V = sock.V + norms(sock) * .004; piece('calze', sock, 220, 'liscio')
# sandali: suola e due fasce prese dal piede stesso, un po' gonfiate
sole = keep(elB, [i for i in range(len(elB.F)) if elB.S[i] == 6]); footF = [i for i in restF if fce(BODY, i)[1] < .13]; bn = norms(BODY)
infl = Piece(); infl.__dict__.update(BODY.__dict__); infl.V = BODY.V + bn * .006; zf = HEAD['footL'][2]
def band(i): c = fce(BODY, i); return (c[1] > .022 and (.075 < c[2] - zf < .115 or -.005 < c[2] - zf < .03)) or (.05 < c[1] < .085 and c[2] < zf)
piece('fasce', keep(infl, [i for i in footF if band(i)], 5), 300, 'liscio'); piece('suola', sole, 120, 'liscio')
# capelli
def hair(name, f, sel, tris, tile):
    D = fit(f, P); c = cc(D); idx = [i for k, x in enumerate(c) if sel(k, x) for i in x]; E = keep(D, idx, 7); W = np.zeros((len(D.V), len(BONES))); W[:, BI['head']] = 1; low = D.V[:, 1] < HEAD['head'][1] - .02
    if low.any(): t = np.clip((HEAD['head'][1] - .02 - D.V[:, 1]) / .12, 0, 1) * .75; W[:, BI['head']] = 1 - t; W[:, BI['sp3']] = t
    piece(name, E, tris, tile, [bvh(E)], W=W)
hair('h_corti', 'hair_short04', lambda k, x: k == 0, 512, 'h4'); hair('h_spettinati', 'hair_short01', lambda k, x: k < 3, 700, 'h1'); hair('h_riga', 'hair_short02', lambda k, x: 1, 620, 'h2')
hair('h_ricci', 'hair_afro01', lambda k, x: k < 2, 700, 'hafro'); hair('h_caschetto', 'hair_toigo_blunt_bob_with_bangs', lambda k, x: 1, 700, 'hbob'); hair('h_lunghi', 'hair_long01', lambda k, x: k < 1, 800, 'hlong')
hair('h_coda', 'hair_ponytail01', lambda k, x: k in (1, 2), 800, 'hpony'); hair('h_chignon', 'hair_rehmanpolanski_hair_bun_brown', lambda k, x: k in (1, 2), 700, 'hbun')

# ---------------------------------------------------------------- atlante (grigi da tingere; pelle, occhi e suole a colori)
AT = (2048, 1024); atlas = Image.new('RGBA', AT, (200, 200, 200, 255))
TILES = {'corpo': (0, 0, 512, 512), 'denim': (512, 0, 512, 512), 'giacca': (1024, 0, 512, 512), 'maglia': (1536, 0, 256, 256), 'maglia2': (1792, 0, 256, 256), 'sneaker': (1536, 256, 256, 256), 'cuoio': (1792, 256, 256, 256),
         'h4': (0, 512, 256, 256), 'h1': (256, 512, 256, 256), 'h2': (512, 512, 256, 256), 'hafro': (768, 512, 256, 256), 'hbob': (1024, 512, 256, 256), 'hlong': (1280, 512, 256, 512), 'hpony': (1536, 512, 256, 256), 'hbun': (1792, 512, 256, 256), 'liscio': (0, 768, 256, 256), 'occhi': (256, 768, 128, 128)}
SRC = {'corpo': 'skin_young_caucasian_male.jpg', 'denim': 'outfit_male_casualsuit04_dye.jpg', 'giacca': 'outfit_male_casualsuit05_dye.jpg', 'maglia': 'outfit_male_casualsuit04_dye.jpg', 'maglia2': 'outfit_male_casualsuit02_dye.jpg', 'sneaker': 'outfit_shoes05.jpg', 'cuoio': 'outfit_shoes04.jpg',
       'h4': 'hair_short04_dye.png', 'h1': 'hair_short01_dye.png', 'h2': 'hair_short02_dye.png', 'hafro': 'hair_afro01_dye.png', 'hbob': 'hair_toigo_blunt_bob_with_bangs_dye.png', 'hlong': 'hair_long01_dye.png', 'hpony': 'hair_ponytail01_dye.png', 'hbun': 'hair_rehmanpolanski_hair_bun_brown_dye.png', 'occhi': 'eyes_brown.png'}
def grey(im, mean, con=1.0, cov=None):   # grigio con media voluta: la tinta del negozio resta quella
    a = np.asarray(im.convert('L')).astype('f4'); al = np.asarray(im)[..., 3] > 128 if im.mode == 'RGBA' else np.ones(a.shape, bool); al &= cov; m = a[al].mean(); a = np.clip((a - m) * con + mean, 0, 255).astype('u1')
    o = Image.merge('RGBA', [Image.fromarray(a)] * 3 + [im.split()[3] if im.mode == 'RGBA' else Image.new('L', im.size, 255)]); return o
UVR = {}
for t, (tx, ty, tw, th) in TILES.items():
    if t == 'liscio':
        n = np.random.default_rng(5).normal(0, 1, (th, tw)); n = np.asarray(Image.fromarray(((n - n.min()) / (n.max() - n.min()) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(.8))).astype('f4'); n = np.clip(232 + (n - n.mean()) * .45, 0, 255).astype('u1'); atlas.paste(Image.merge('RGBA', [Image.fromarray(n)] * 3 + [Image.new('L', (tw, th), 255)]), (tx, ty)); UVR[t] = (0, 0, 1, 1); continue
    us = np.concatenate([p['uv'].reshape(-1, 2) for p in PIECES.values() if p['tile'] == t]); u0, v0 = us.min(0); u1, v1 = us.max(0); e = .006; u0 -= e; v0 -= e; u1 += e; v1 += e; UVR[t] = (u0, v0, u1, v1)
    f = SRC[t]; f = f if os.path.exists(A + 'textures/' + f) else f.replace('_dye', ''); im = Image.open(A + 'textures/' + f); im = im.convert('RGBA') if im.mode in ('RGBA', 'P', 'LA') else im.convert('RGB'); w, h = im.size
    if t in ('maglia', 'maglia2'):   # via il disegno sul petto: tessuto preso dalla schiena
        cx, cy, r = [(.555, .165, .08), (.55, .165, .08)][t == 'maglia2']; px = np.asarray(im.crop((int((cx - .09) * w), int((cy + r) * h), int((cx + .09) * w), int((cy + r + .05) * h)))).reshape(-1, 3); k = int(r * w); n = np.random.default_rng(2).choice(len(px), (2 * k, 2 * k)); mk = Image.new('L', (2 * k, 2 * k), 0); ImageDraw.Draw(mk).ellipse((8, 8, 2 * k - 8, 2 * k - 8), fill=255); im.paste(Image.fromarray(px[n].astype('u1')), (int(cx * w) - k, int(cy * h) - k), mk.filter(ImageFilter.GaussianBlur(4)))
    im = im.crop((int(u0 * w), int((1 - v1) * h), int(math.ceil(u1 * w)), int(math.ceil((1 - v0) * h))))
    cov = Image.new('L', im.size, 0); dr = ImageDraw.Draw(cov)   # la parte della trama davvero usata dai pezzi
    for p in PIECES.values():
        if p['tile'] == t:
            for q in p['uv']: dr.polygon([((x - u0) / (u1 - u0) * im.size[0], (1 - (y - v0) / (v1 - v0)) * im.size[1]) for x, y in q], fill=255)
    cov = np.asarray(cov) > 0
    if t.startswith('h') or t in ('denim', 'giacca', 'maglia', 'maglia2', 'cuoio', 'sneaker'): im = grey(im, 185 if t.startswith('h') else 214 if t != 'denim' else 196, .6 if t.startswith('h') else .8 if t != 'denim' else .7, cov)
    if t in ('maglia', 'maglia2'):   # cuciture e orli appena più chiari del tessuto
        _r, _g, _b, _al = im.split(); _m = int(np.median(np.asarray(_r)[cov])); print(t, 'mediana', _m); _r = _r.point(lambda x: min(x, _m + 5)); im = Image.merge('RGBA', (_r, _r, _r, _al))
    im = im.convert('RGBA')
    if t.startswith('h'):   # il colore dei capelli continua sotto il bordo trasparente, così nei mipmap non diventa nero
        a = np.asarray(im).astype('f4'); al = a[..., 3:] / 255; pre = Image.fromarray(np.concatenate([a[..., :3] * al, a[..., 3:]], 2).astype('u1')); bl = np.asarray(pre.filter(ImageFilter.GaussianBlur(14))).astype('f4'); fil = bl[..., :3] / np.maximum(bl[..., 3:] / 255, .02); fil = np.where(bl[..., 3:] > 3, fil, 150); im = Image.fromarray(np.clip(np.concatenate([np.where(al > .5, a[..., :3], fil), a[..., 3:]], 2), 0, 255).astype('u1'))
    im = im.resize((tw, th), Image.LANCZOS)
    if t.startswith('h'): r, g, b, a = im.split(); im = Image.merge('RGBA', (r, g, b, a.point(lambda x: min(255, int(x * 1.5)))))
    else: im.putalpha(255)
    atlas.paste(im, (tx, ty))
atlas.save(OUT + 'persona.webp', quality=86, method=6)

# ---------------------------------------------------------------- volto: pelle (512x512) e maschere dei peli (rasato, barbe, sopracciglia)
VT = 512; us = PIECES['volto']['uv'].reshape(-1, 2); u0, v0 = us.min(0) - .004; u1, v1 = us.max(0) + .004; UVR['volto'] = (u0, v0, u1, v1)
sk = Image.open(A + 'textures/skin_young_caucasian_male.jpg').convert('RGB'); w, h = sk.size; crop = (int(u0 * w), int((1 - v1) * h), int(u1 * w), int((1 - v0) * h)); face = sk.crop(crop).resize((VT, VT), Image.LANCZOS)
# posizione 3D di ogni punto della trama
HB = keep(BODY, headF, 9); pos3 = np.full((VT, VT, 3), np.nan, 'f4')
def raster(D, img, VTT, box, val):
    a0, b0, a1, b1 = box
    for f, uu in zip(D.F, D.U):
        for k in range(1, len(f) - 1):
            ix = (0, k, k + 1); t = np.array([[(D.uv[uu[i]][0] - a0) / (a1 - a0) * VTT, (1 - (D.uv[uu[i]][1] - b0) / (b1 - b0)) * VTT] for i in ix]); x0, y0 = np.maximum(np.floor(t.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(t.max(0)).astype(int) + 2, VTT)
            if x1 <= x0 or y1 <= y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (t[1] - t[0])[0] * (t[2] - t[0])[1] - (t[1] - t[0])[1] * (t[2] - t[0])[0]
            if abs(d) < 1e-9: continue
            b = ((X - t[0, 0]) * (t[2] - t[0])[1] - (Y - t[0, 1]) * (t[2] - t[0])[0]) / d; c = ((t[1] - t[0])[0] * (Y - t[0, 1]) - (t[1] - t[0])[1] * (X - t[0, 0])) / d; a = 1 - b - c; ok = (a > -.05) & (b > -.05) & (c > -.05)
            v = np.array([val[f[i]] for i in ix]); img[y0:y1, x0:x1][ok] = (a[..., None] * v[0] + b[..., None] * v[1] + c[..., None] * v[2])[ok]
raster(HB, pos3, VT, (u0, v0, u1, v1), BODY.V)
hj = HEAD['head']; X = np.abs(pos3[..., 0]); Y = pos3[..., 1]; Z = pos3[..., 2]; eyeL = eyes.V[eyes.V[:, 0] > 0]; ey = eyeL[:, 1].mean(); ex = eyeL[:, 0].mean(); ez = eyeL[:, 2].max()
mj = jn('oris05____tail') if 'oris05____tail' in BM['joints'] else None; lipT = jn('oris05____head'); lipB = jn('oris01____head'); chin = jn('jaw____tail'); nose = P[:13380][np.argmax(np.where(np.abs(P[:13380, 0]) < .02, P[:13380, 2] - (np.abs(P[:13380, 1] - (ey - .035)) > .02), -9))]
mouthY = (lipT[1] + lipB[1]) / 2; print('occhi', ex, ey, ez, 'bocca', mouthY, lipT, lipB, 'mento', chin, 'naso', nose)
sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)); nz = np.random.default_rng(9).random((VT, VT)); nzb = np.asarray(Image.fromarray((nz * 255).astype('u1')).filter(ImageFilter.GaussianBlur(1))).astype('f4') / 255; nzb = np.clip((nzb - .5) * 3 + .5, 0, 1)
top = P[:13380, 1].max(); earZ = hj[2] + .005
scalp = np.maximum(sm(ey + .062, ey + .072, Y - .25 * np.maximum(0, X - .035) + .6 * np.maximum(0, .02 - (Z - earZ)) * 0), sm(-.012, -.028, Z - earZ - .25 * (Y - ey)) * sm(ey - .075, ey - .06, Y)); scalp = np.maximum(scalp, sm(.066, .072, X) * sm(earZ + .035, earZ + .02, Z) * sm(ey - .01, ey, Y)); earm = (X > .073) & (np.abs(Z - earZ) < .035) & (np.abs(Y - ey + .02) < .042); scalp = np.where(earm & (X > .078), 0, scalp)
lips = np.exp(-((X / .026) ** 2 + ((Y - mouthY) / .0095) ** 2) ** 2) * (Z > ez - .02)
jaw = sm(ey - .045 - .0, ey - .06, Y + .35 * np.maximum(0, .05 - X) - .0) * sm(earZ + .0, earZ + .012, Z) * sm(chin[1] - .035, chin[1] - .015, Y - .35 * np.minimum(0, Z - chin[2] + .03)); front = Z > ez - .05
must = sm(mouthY + .003, mouthY + .007, Y) * sm(mouthY + .021, mouthY + .017, Y) * sm(.032, .026, X) * front
piz = np.maximum(must * sm(.0, .001, X + 1), sm(.03, .025, X) * sm(mouthY + .012, mouthY + .004, Y) * (X > .021) * front); piz = np.maximum(piz, sm(.026, .021, X) * sm(mouthY - .011, mouthY - .015, Y) * sm(chin[1] - .02, chin[1] - .008, Y) * front)
cheeks = sm(.012, .03, X + np.maximum(0, mouthY + .02 - Y) * 5); full = np.maximum(jaw * cheeks, np.maximum(must, piz)) * (1 - lips); must *= 1 - lips; piz *= 1 - lips
brow = np.zeros((VT, VT), 'f4'); lash = np.zeros((VT, VT), 'f4')
def splat(f, dst, amp):   # sopracciglia e ciglia: ogni punto opaco va sul punto più vicino del viso
    D = fit(f, P); tx = np.asarray(Image.open(A + 'textures/' + [x for x in os.listdir(A + 'textures') if x.startswith(f.split('_', 1)[0] + '_' + f.split('_', 1)[1].split('_')[-1]) or x == f + '.png'][0]).convert('RGBA'))[..., 3].astype('f4') / 255; hh, ww = tx.shape; T = 420; p3 = np.full((T, T, 3), np.nan, 'f4'); raster(D, p3, T, (0, 0, 1, 1), D.V)
    ok = ~np.isnan(pos3[..., 0]) & (np.abs(Y - ey) < .05) & (Z > ez - .05); yy, xx = np.nonzero(ok); kd = KDTree(len(yy)); [kd.insert(pos3[a, b], i) for i, (a, b) in enumerate(zip(yy, xx))]; kd.balance(); cnt = np.zeros((VT, VT), 'f4')
    for a in range(T):
        for b in range(T):
            if np.isnan(p3[a, b, 0]): continue
            i = kd.find(p3[a, b])[1]; dst[yy[i], xx[i]] += tx[int((a + .5) / T * hh), int((b + .5) / T * ww)]; cnt[yy[i], xx[i]] += 1
    dst /= np.maximum(cnt, 1); dst[:] = np.asarray(Image.fromarray(np.clip(dst * 255 * amp, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(.9))).astype('f4') / 255
splat('eyebrows_eyebrow001', brow, 1.6); splat('eyelashes_eyelashes01', lash, 1.2)
scalp, full, must, piz, lips, brow, lash = [np.nan_to_num(m) for m in (scalp, full, must, piz, lips, brow, lash)]; f = np.asarray(face).astype('f4'); f = f * (1 - .75 * np.clip(lash, 0, 1)[..., None]); lipc = np.clip(lips, 0, 1)[..., None]; g = f.mean(2, keepdims=True); f = f * (1 - .45 * lipc) + (g * .55 + f * .45) * np.array([1.0, .8, .74]) * .45 * lipc; Image.fromarray(np.clip(f, 0, 255).astype('u1')).save(OUT + 'volto.webp', quality=90, method=6)
masks = [scalp * (.45 + .55 * nzb), full * (.18 + .5 * nzb), must * (.7 + .3 * nzb), piz * (.7 + .3 * nzb), full * (.72 + .28 * nzb), np.clip(brow, 0, 1)]
sheet = Image.new('L', (256 * 3, 512))
for i, m in enumerate(masks): sheet.paste(Image.fromarray(np.nan_to_num(np.clip(m, 0, 1) * 255).astype('u1')).resize((256, 256), Image.LANCZOS), (256 * (i % 3), 256 * (i // 3)))
sheet.save(OUT + 'peli.webp', quality=88, method=6)
bodyavg = np.asarray(sk.crop((int(.3 * w), int(.2 * h), int(.45 * w), int(.4 * h)))).reshape(-1, 3).mean(0)

# ---------------------------------------------------------------- scrittura
buf = bytearray(); arrs = {}
def put(a):
    while len(buf) % 4: buf.append(0)
    o = len(buf); buf.extend(a.tobytes()); return o
outp = {}; lo = np.array([-1.0, -.1, -.6]); span = np.array([2.0, 2.1, 1.2])
for n, p in PIECES.items():
    key = {}; vv = []; ii = []; tu0, tv0, tu1, tv1 = UVR[p['tile']]
    if p['tile'] == 'volto': tx = ty = 0; tw = th = 1; aw = ah = 1
    else: tx, ty, tw, th = TILES[p['tile']]; aw, ah = AT
    for t in range(len(p['tri'])):
        for c in range(3):
            v = int(p['tri'][t][c]); u = p['uv'][t][c]; q = p['nor'][t][c]; k = (v, round(float(u[0]), 4), round(float(u[1]), 4), int(p['slot'][t]), tuple(np.round(q, 1)))
            if k not in key:
                key[k] = len(vv); x = (u[0] - tu0) / (tu1 - tu0); y = 1 - (u[1] - tv0) / (tv1 - tv0)
                if p['tile'] == 'liscio': x = (u[0] * 1) % 1 * .96 + .02; y = (u[1] * 1) % 1 * .96 + .02
                vv.append((v, (tx + x * tw) / aw, (ty + y * th) / ah, int(p['slot'][t]), q))
            ii.append(key[k])
    n0 = len(vv); vi = np.array([x[0] for x in vv]); W = p['w'][vi]; o = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9); wi = np.round(w4 * 255).astype(int); wi[:, 0] += 255 - wi.sum(1)
    r = {'n': n0, 't': len(ii) // 3, 'pos': put(np.round((p['pos'][vi] - lo) / span * 65535).clip(0, 65535).astype('<u2')), 'uv': put(np.round(np.array([[x[1], x[2]] for x in vv]).clip(0, 1) * 65535).astype('<u2')), 'nor': put(np.round(np.array([x[4] for x in vv]) * 127).astype('i1')),
         'sk': put(o.astype('u1')), 'sw': put(wi.astype('u1')), 'slot': put(np.array([x[3] for x in vv], 'u1')), 'ao': put(np.round(p['ao'][vi] * 255).clip(0, 255).astype('u1')), 'idx': put(np.array(ii, '<u2'))}
    if p['hid'] is not None: r['hid'] = put(p['hid'][vi].astype('<u2'))
    outp[n] = r
hv = PIECES['volto']['pos']; sk_ = hv[hv[:, 1] > ey]; hc = [0, float(ey + .035), float((sk_[:, 2].max() + sk_[:, 2].min()) / 2)]
hdr = {'bones': bones, 'pieces': outp, 'lo': lo.tolist(), 'span': span.tolist(), 'height': float(top), 'skin': bodyavg.round(1).tolist(), 'thumb': thumbdir, 'tips': {s: (RB['tip' + s] @ (TIP[s] - HEAD['tip' + s])).tolist() for s in 'RL'},
       'skull': {'c': [round(hc[i] - float(hj[i]), 4) for i in range(3)], 'r': [float(np.abs(sk_[np.abs(sk_[:, 1] - ey - .03) < .02][:, 0]).max()), float(top - hc[1]), float((sk_[:, 2].max() - sk_[:, 2].min()) / 2)], 'eye': [float(ex), float(ey - hj[1]), float(ez - hj[2])]}}
j = json.dumps(hdr, separators=(',', ':')).encode(); j += b' ' * ((-len(j)) % 4); comprimi.scrivi(OUT + 'persona.bin', b'PERS' + struct.pack('<I', len(j)) + j + bytes(buf)); print('teschio', hdr['skull'], 'pelle', hdr['skin']); print('byte', len(j), len(buf), [os.path.getsize(OUT + f) for f in ('persona.bin', 'persona.webp', 'volto.webp', 'peli.webp')])
