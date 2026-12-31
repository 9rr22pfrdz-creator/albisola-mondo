# La gente (passanti, commessi, guidatori): otto corpi MakeHuman (CC0), quattro uomini e quattro donne, a data/gente.bin + data/gente.webp.
#   python tools/gente.py <cartella ara3d-data/package/assets> [cartella d'uscita, predefinita data]
# Riusa la prima parte di tools/personaggio.py (lettura dei pacchetti, forme, scheletro di 28 ossa). Ogni pezzo (volto, mani, capi, scarpe,
# capelli) si riduce una volta sola sul corpo di riferimento, in tre livelli di dettaglio; i suoi vertici si ritrovano poi sugli altri corpi
# (stesso triangolo, stessa posizione dentro al triangolo): così i quattro corpi di un sesso hanno gli stessi triangoli e cambiano solo
# posizioni e normali. Un solo atlante: tessuti in grigio da tingere, capelli, e i visi (età, carnagioni, barbe) uno accanto all'altro.
import sys, os, json, struct, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import comprimi
HERE = os.path.dirname(os.path.abspath(__file__)); _s = open(os.path.join(HERE, 'personaggio.py'), encoding='utf8').read()
exec(compile(_s[:_s.index('P = closehands(shape(TG))')], 'personaggio.py', 'exec'))
_fit = _s[_s.index('def jn(n)'):_s.index('# ---------------------------------------------------------------- pezzi')]
def load_(f, _c={}):
    if f not in _c: _c[f] = load(f)
    return _c[f]
def fit(f, P):   # come in personaggio.py, ma le scale mancanti valgono 1 e i file si leggono una volta
    m, a = load_('proxies/' + f + '.pack'); D = Piece(); D.R = a['refs'].reshape(-1, 3).astype('i8'); D.W = a['weights'].reshape(-1, 3); O = a['offsets'].reshape(-1, 3)
    s = np.array([abs(P[x[0]][i] - P[x[1]][i]) / x[2] if x else 1 for i, x in enumerate(m['scale'])]) if m.get('scale') else np.ones(3); s = np.where(s == 1, s[s != 1].mean() if (s != 1).any() else 1, s)
    D.V = (P[D.R] * D.W[:, :, None]).sum(1) + O * s; fs = a['faceSizes']; fv = a['faceVerts'].reshape(len(fs), -1); fu = a['faceUVs'].reshape(len(fs), -1)
    D.F = [fv[i][:n].tolist() for i, n in enumerate(fs)]; D.U = [fu[i][:n].tolist() for i, n in enumerate(fs)]; D.uv = a['uvs'].reshape(-1, 2); D.tex = m.get('material', {}).get('diffuse'); D.S = [0] * len(D.F); return D
M = 'macrodetails/'
def macro(sex, old=0, mus=0, wei=0, idl=.5, eth='caucasian', cup=0):   # età 0..1, muscoli e peso -1..1
    t = {}; T = targets()[0]['targets']
    for a, wa in (('young', 1 - old), ('old', old)):
        t[M + f'{eth}-{sex}-{a}'] = wa
        for mu, wm in (('averagemuscle', 1 - abs(mus)), ('maxmuscle' if mus > 0 else 'minmuscle', abs(mus))):
            for we, ww in (('averageweight', 1 - abs(wei)), ('maxweight' if wei > 0 else 'minweight', abs(wei))):
                w = wa * wm * ww; t[M + f'universal-{sex}-{a}-{mu}-{we}'] = w; t[M + f'proportions/{sex}-{a}-{mu}-{we}-idealproportions'] = w * idl
                if cup: t[f'breast/{sex}-{a}-{mu}-{we}-{"max" if cup > 0 else "min"}cup-averagefirmness'] = w * abs(cup)
    return {k: w for k, w in t.items() if w and k in T}
HGT = {'m': 1.76, 'f': 1.655}
# corpi: 0 magro e giovane, 1 medio (riferimento), 2 robusto, 3 anziano; con tratti del viso diversi
F_ = lambda **k: {('cheek/' if a.startswith(('l_', 'r_')) else a.split('_')[0] + '/') + a.replace('__', '-').replace('l_', 'l-').replace('r_', 'r-'): w for a, w in k.items()}
def tg(**k): return {a: w for a, w in k.items()}
BODIES = {
    'm': [(1.0, macro('male', .0, -.25, -.45), {'head/head-oval': .5, 'chin/chin-width-decr': .3, 'nose/nose-scale-vert-incr': .3}),
          (1.0, macro('male', .15, .25, .0), {'head/head-square': .2, 'chin/chin-bones-incr': .2, 'nose/nose-hump-incr': .2}),
          (.99, macro('male', .4, .2, .62), {'head/head-round': .5, 'nose/nose-volume-incr': .35, 'chin/chin-width-incr': .3, 'neck/neck-double-incr': .3}),
          (.965, macro('male', .95, -.45, .12), {'head/head-rectangular': .3, 'nose/nose-hump-incr': .5, 'nose/nose-scale-vert-incr': .4})],
    'f': [(1.0, macro('female', .0, -.2, -.4), {'head/head-oval': .5, 'nose/nose-scale-horiz-decr': .3, 'chin/chin-width-decr': .2}),
          (1.0, macro('female', .15, .0, .0), {'head/head-oval': .2, 'nose/nose-hump-incr': .15}),
          (.985, macro('female', .4, -.1, .62), {'head/head-round': .5, 'nose/nose-volume-incr': .25, 'neck/neck-double-incr': .25}),
          (.955, macro('female', .95, -.45, .22), {'head/head-square': .15, 'nose/nose-hump-incr': .35, 'nose/nose-scale-vert-incr': .3})]}
_T = targets()[0]['targets']
for L in BODIES.values():
    for h, m, f in L:
        for k in list(f):
            if k not in _T: print('manca', k); del f[k]
        m.update(f)
        m.update({'expression/units/caucasian/' + k: w for k, w in (('eyebrows-left-inner-up', .85), ('eyebrows-right-inner-up', .85), ('eyebrows-left-up', .3), ('eyebrows-right-up', .3), ('mouth-corner-puller', .4))})   # facce distese

# ---------------------------------------------------------------- un corpo: posizioni, scheletro, pezzi (sempre con gli stessi triangoli)
SEL = {}
def K(name, D, fn, slot=None):   # sottoinsieme di facce scelto sul corpo di riferimento, uguale per tutti
    if name not in SEL: SEL[name] = fn() if callable(fn) else list(fn)
    return keep(D, SEL[name], slot)
bpy.ops.wm.read_factory_settings(use_empty=True)
def norms(D):
    V = np.asarray(D.V); n = np.zeros_like(V)
    for f in D.F:
        for k in range(1, len(f) - 1): c = np.cross(V[f[k]] - V[f[0]], V[f[k + 1]] - V[f[0]]); n[f[0]] += c; n[f[k]] += c; n[f[k + 1]] += c
    key = {}; ix = np.array([key.setdefault(tuple(np.round(v, 4)), len(key)) for v in V]); a = np.zeros((len(key), 3)); np.add.at(a, ix, n); n = a[ix]   # le cuciture aperte valgono come chiuse
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def push(D, d): E = Piece(); E.__dict__.update(D.__dict__); E.V = D.V + norms(D) * (np.asarray(d)[:, None] if np.ndim(d) else d); return E
def cc(D): return islands(D.F, len(D.V))
def fy(D): return np.array([D.V[f].mean(0) for f in D.F])
def vw(D): return D.WW if hasattr(D, 'WW') else (BW[D.R] * np.abs(D.W)[:, :, None]).sum(1)
def slice_(name, D, g):   # taglio vero lungo la curva g = 0 (si tiene g > 0): i punti nuovi stanno sulla stoffa; deciso sul corpo di riferimento, uguale per tutti
    if name not in SEL:
        G = np.array([g(v) for v in D.V]); ne, nu, F, U, S_ = {}, [], [], [], []; nV, nT = len(D.V), len(D.uv)
        for i, f in enumerate(D.F):
            ff, uu = [], []
            for k in range(len(f)):
                a, b = f[k], f[(k + 1) % len(f)]; ua, ub = D.U[i][k], D.U[i][(k + 1) % len(f)]
                if G[a] > 0: ff.append(a); uu.append(ua)
                if (G[a] > 0) != (G[b] > 0):
                    e_ = (min(a, b), max(a, b)); t = G[e_[0]] / (G[e_[0]] - G[e_[1]]); ff.append(nV + ne.setdefault(e_, (len(ne), t))[0]); ta = t if a < b else 1 - t; uu.append(nT + len(nu)); nu.append((ua, ub, ta))
            if len(ff) > 2: F.append(ff); U.append(uu); S_.append(D.S[i])
        SEL[name] = (np.array([(*e_, t) for e_, (_, t) in ne.items()]).reshape(-1, 3), np.array(nu).reshape(-1, 3), F, U, S_)
    E_, N_, F, U, S_ = SEL[name]; mix = lambda A_, M: np.concatenate([A_, A_[M[:, 0].astype(int)] * (1 - M[:, 2:]) + A_[M[:, 1].astype(int)] * M[:, 2:]])
    R = Piece(); R.__dict__.update(D.__dict__); R.WW = mix(vw(D), E_); R.V = mix(np.asarray(D.V), E_); R.uv = mix(np.asarray(D.uv), N_); R.F, R.U, R.S = F, U, S_; return R
sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def body(sex, hgt, tg):
    global P, HEAD, RB, bones, thumbdir, TIP
    P = closehands(shape(tg)); s0 = fit('shoes_shoes05', P); low = s0.V[:, 1].min(); P[:, 1] -= low; P *= HGT[sex] * hgt / P[:13380, 1].max()
    ns = {**globals()}; exec(compile(_fit.replace("print('altezza'", "0 and print('altezza'"), 'scheletro', 'exec'), ns); HEAD, bones, thumbdir = ns['HEAD'], ns['bones'], ns['thumbdir']
    S = sex; Q = {}; B = fit('body_female1605' if sex == 'f' else 'body_male1591', P); hipy = HEAD['hips'][1]; knee = HEAD['shinL'][1]; neck = HEAD['neck'][1]; armw = BW[:, [BI[b + s] for b in ('uarm', 'fore', 'hand', 'fing', 'tip', 'thumb') for s in 'RL']].sum(1); hw = BW[:, [BI[b + s] for b in ('hand', 'fing', 'tip', 'thumb') for s in 'RL']].sum(1)
    fw = lambda D, w: np.array([np.mean([w[D.R[v]] @ np.abs(D.W[v]) for v in f]) for f in D.F])
    hdw = BW[:, [BI['head'], BI['neck']]].sum(1)
    def head():
        L = []
        for c in islands(B.U, len(B.uv)):
            if np.mean([hdw[B.R[v][0]] for i in c for v in B.F[i]]) > .6: L += c
        return L
    Q['volto'] = K(S + 'volto', B, head, 9); hs = set(SEL[S + 'volto']); hh = lambda: [i for i, w in enumerate(fw(B, hw)) if w > .5 and i not in hs]
    Q['mani'] = K(S + 'mani', B, hh, 0); hd = set(SEL[S + 'mani']); Q['corpo'] = K(S + 'corpo', B, lambda: [i for i in range(len(B.F)) if i not in hs and i not in hd], 0)
    e = fit('eyes_low-poly', P); Q['occhi'] = K(S + 'occhi', e, lambda: [i for i in range(len(e.F)) if fce(e, i)[2] > e.V[:, 2].mean()], 8)
    # ---- capi
    two = lambda D, nm, hi, sl: K(S + nm, D, lambda: [i for c in cc(D) if (fy(D)[c][:, 1].min() < hipy - .22) != hi for i in c], sl)   # sopra e sotto di un completo
    if sex == 'm': c1, c2, c3, c4, el = 'outfit_male_casualsuit04', 'outfit_male_casualsuit02', 'outfit_male_casualsuit03', 'outfit_male_casualsuit05', 'outfit_male_elegantsuit01'
    else: c1, c2, c3, c4, el = 'outfit_female_casualsuit01', 'outfit_male_casualsuit02', 'outfit_female_elegantsuit01', 'outfit_toigo_female_double-breasted_suit', 'outfit_toigo_female_double-breasted_suit'
    t = fit(c1, P); tee = two(t, 'tee', True, 1); jeans = two(t, 'jeans', False, 4)
    a = np.array([armw[tee.R[i]] @ np.abs(tee.W[i]) for i in range(len(tee.V))]); tee = push(tee, .007 * np.clip((a - .15) / .4, 0, 1)); hem = tee.V[[v for f in tee.F for v in f]][:, 1].min()
    tee.V = tee.V.copy(); q_ = np.clip((hem + .13 - tee.V[:, 1]) / .1, 0, 1); cz_ = np.median(tee.V[:, 2][tee.V[:, 1] < hem + .1]); dd = tee.V[:, [0, 2]] - [0, cz_]; tee.V[:, [0, 2]] += dd / np.maximum(np.linalg.norm(dd, axis=1, keepdims=True), 1e-6) * q_[:, None] * .006; tb = BVHTree.FromPolygons([tuple(v) for v in tee.V], tee.F)
    def tuck(D):   # in vita pantaloni e gonne stanno sotto la maglia: almeno 9 mm più dentro, dall'orlo in su
        D = push(D, 0); D.V = D.V.copy()
        for v in range(len(D.V)):
            r = min(1, max(0, (D.V[v][1] - hem + .035) / .03))
            if r > 0:
                l_, n_, _, d_ = tb.find_nearest(Vector(D.V[v]))
                if l_ is None: continue
                n_ = np.array(n_) * (1 if np.dot(np.array(n_)[[0, 2]], (np.array(l_) - [0, 0, cz_])[[0, 2]]) > 0 else -1); e_ = float((D.V[v] - np.array(l_)) @ n_) + .009
                if e_ > 0: D.V[v] = D.V[v] - n_ * e_ * r
        return D
    cut = lambda nm, D: K(S + nm + 'w', D, lambda: [i for i in range(len(D.F)) if fce(D, i)[1] < hem + .07])
    Q['maglietta'] = tee; Q['jeans'] = cut('jeans', tuck(jeans)); ft = fw(tee, armw) if S + 'canotta' not in SEL else None
    # canotta: la maglietta con lo scalfo pulito, un taglio curvo dalla spalla all'ascella (i vertici oltre il taglio ci si appoggiano)
    sx, sy = abs(HEAD['uarmR'][0]), HEAD['uarmR'][1]; pit = sy - .15
    def arm(y): return sx - .004 - .034 * math.sin(math.pi * min(1, max(0, (sy + .02 - y) / .17)))
    ca_ = K(S + 'canotta', tee, lambda: [i for i in range(len(tee.F)) if ft[i] < .7 and (fce(tee, i)[1] < pit and ft[i] < .4 or fce(tee, i)[1] >= pit and min(abs(tee.V[v][0]) - arm(tee.V[v][1]) for v in tee.F[i]) < 0)]); ca_.V = ca_.V.copy()
    for v in {v for f in ca_.F for v in f}:
        x, y, z = ca_.V[v]
        if y > pit - .01 and abs(x) > arm(y): ca_.V[v][0] = math.copysign(arm(y), x)
    # i vertici spostati prendono i pesi della maglia nel punto dove sono finiti (se no, a braccio alzato, l'orlo segue la manica)
    ca_.R = np.array(tee.R); ca_.W = np.array(tee.W); mv = np.nonzero(np.abs(ca_.V - tee.V).max(1) > .002)[0]; us_ = np.array(sorted({v for f in tee.F for v in f}))
    for v in mv: k = us_[np.argmin(((tee.V[us_] - ca_.V[v]) ** 2).sum(1))]; ca_.R[v] = tee.R[k]; ca_.W[v] = tee.W[k]
    ca_ = push(ca_, .003); Q['canotta'] = ca_
    f = fit(c2, P); fel = two(f, 'felpa', True, 1); Q['felpa'] = push(fel, .003)
    c = fit(c3, P); Q['camicia'] = two(c, 'camicia', True, 1)
    if sex == 'm':
        ej = fit(el, P); tr = two(ej, 'pant', False, 4); E = two(ej, 'eleg', True, 1); g = fit(c4, P); cg = cc(g)
        J = K(S + 'giacca', g, lambda: cg[0] + cg[3], 1); Q['giacca'] = J; Q['sotto'] = K(S + 'sotto', g, lambda: cg[2], 2)
        im = np.asarray(Image.open(A + 'textures/' + ej.tex).convert('L')).astype(int); H, Wd = im.shape[:2]
        if S + 'chiaro' not in SEL:   # isole chiare della trama = camicia
            SEL[S + 'chiaro'] = []; SEL[S + 'davanti'] = []
            for q in islands(E.U, len(E.uv)):
                if np.mean([im[min(H - 1, int((1 - fuv(E, i)[1]) * H)), min(Wd - 1, int(fuv(E, i)[0] * Wd))] for i in q]) > 100:
                    SEL[S + 'chiaro'] += q
                    if len(q) > 400: SEL[S + 'davanti'] = q
        for i in SEL[S + 'chiaro']: E.S[i] = 2
        Q['elegante'] = E; fr = SEL[S + 'davanti']
        def tie():
            yf = [fce(E, i)[1] for i in fr]; y1, y0 = max(yf) - .02, min(yf); return [i for i in fr if fce(E, i)[1] < y1 and abs(fce(E, i)[0]) < .017 + .02 * min(1, max(0, (y1 - .035 - fce(E, i)[1]) / (y1 - y0)))]
        T = K(S + 'cravatta', E, tie, 3); T.V = T.V + np.array([0, .001, .004]); Q['cravatta'] = T
        co = Q['camicia']; Q['collo'] = K(S + 'collo', co, lambda: [i for i in range(len(co.F)) if fce(co, i)[1] > neck - .055 and abs(fce(co, i)[0]) < .1])
        w = fit('outfit_male_worksuit01', P); Q['salopette'] = K(S + 'salopette', w, lambda: [i for c in cc(w) if fy(w)[c][:, 1].min() < knee for i in c] + [i for c in cc(w) if fy(w)[c][:, 1].min() > knee and len(c) < 300 for i in c], 4); Q['tutamaglia'] = K(S + 'tutamaglia', w, lambda: [i for c in cc(w) if fy(w)[c][:, 1].min() > knee and len(c) >= 300 for i in c], 1)
    else:
        ej = fit(el, P); tr = two(ej, 'pant', False, 4); E = two(ej, 'eleg', True, 1); im = np.asarray(Image.open(A + 'textures/' + ej.tex).convert('RGB')).astype(int); H, Wd = im.shape[:2]
        if S + 'chiaro' not in SEL: SEL[S + 'chiaro'] = [i for i in range(len(E.F)) if im[min(H - 1, int((1 - fuv(E, i)[1]) * H)), min(Wd - 1, int(fuv(E, i)[0] * Wd))].min() > 150]
        for i in SEL[S + 'chiaro']: E.S[i] = 2
        Q['giacca'] = E; sk = two(c, 'gonna', False, 4); Q['gonna'] = tuck(sk)
        d = fit('outfit_toigo_halter_dress_midi', P); D0 = K(S + 'vestito', d, lambda: [i for i in range(len(d.F))], 1); Q['vestito'] = push(D0, .003)
        mid = K(S + 'midi', d, lambda: [i for i in range(len(d.F)) if fce(d, i)[1] < hem + .07], 4); Q['gonnalunga'] = tuck(mid)
        s = fit('outfit_female_casualsuit02', P); sh = two(s, 'shorts0', True, 4); sh = K(S + 'shorts', s, lambda: [i for c in cc(s) if fy(s)[c][:, 1].min() < hipy and fy(s)[c][:, 1].max() < hipy + .14 for i in c], 4); Q['shorts'] = cut('shorts', tuck(push(sh, .003)))
    Q['pantaloni'] = cut('pant', tuck(tr)); p = Q['pantaloni']
    be = K(S + 'bermuda', p, lambda: [i for i in range(len(p.F)) if fce(p, i)[1] > knee - .02]); be = push(be, .004); be.V[:, 1] = np.maximum(be.V[:, 1], knee - .012); Q['bermuda'] = be
    for nm in ('felpa', 'camicia', 'giacca', 'elegante'):   # capi lunghi un filo più larghi in fondo, sopra i pantaloni
        if nm in Q: V_ = Q[nm].V = Q[nm].V.copy(); r_ = V_[:, [0, 2]] - [0, cz_]; V_[:, [0, 2]] += r_ / np.maximum(np.linalg.norm(r_, axis=1, keepdims=True), 1e-6) * (np.clip((hipy + .1 - V_[:, 1]) / .12, 0, 1) * np.clip((.24 - np.abs(V_[:, 0])) / .02, 0, 1))[:, None] * (.014 if nm != 'felpa' else .008)
    # ---- gilet, grembiule (dalla vita alle ginocchia, con la pettorina)
    ca = Q['camicia']; cw = fw(ca, armw) if S + 'gilet' not in SEL else None
    # gilet: la camicia senza maniche (scalfo pulito come la canotta) e con lo scollo a V: i vertici oltre i tagli ci si appoggiano
    def vee(y): return .012 + .27 * max(0, y - (neck - .27))
    gi = K(S + 'gilet_', ca, lambda: [i for i in range(len(ca.F)) if cw[i] < .75 and (fce(ca, i)[1] > pit or cw[i] < .3) and fce(ca, i)[1] < neck - .035 + .25 * max(0, abs(fce(ca, i)[0]) - .06)], 11)
    gi = slice_(S + 'gilet1', gi, lambda v: abs(v[0]) - vee(v[1]) if v[2] > 0 else 1); gi = slice_(S + 'gilet2', gi, lambda v: arm(v[1]) - .02 - abs(v[0]) if v[1] > pit - .01 else 1)
    c_ = (gi.V[:, 2] > 0) & (np.abs(gi.V[:, 0]) < .02) & (gi.V[:, 1] < neck - .26); gi = push(gi, .013); gi.V[c_, 0] = 0   # l'abbottonatura chiusa
    gh = gi.V[[v for f in gi.F for v in f]][:, 1].min(); k_ = np.clip((gh + .12 - gi.V[:, 1]) / .1, 0, 1); r_ = gi.V[:, [0, 2]] - [0, cz_]; gi.V[:, [0, 2]] += r_ / np.maximum(np.linalg.norm(r_, axis=1, keepdims=True), 1e-6) * k_[:, None] * .016; gi.V[:, 1] -= .022 * k_; Q['gilet'] = gi   # in fondo scende e si allarga sopra la camicia
    g2 = fit('outfit_female_elegantsuit01', P); g2 = push(K(S + 'gonna_', g2, lambda: [i for c in cc(g2) if fy(g2)[c][:, 1].min() < hipy - .22 for i in c]), .03 if sex == 'm' else .02); n2 = norms(g2) if S + 'grem' not in SEL else None
    # grembiule: un telo steso davanti sulla gonna, sopra la camicia che esce e sopra i pantaloni; pettorina: un rettangolo pulito steso sul petto, con due bretelle fino al collo; i pesi sono quelli della camicia sotto
    def telo(src, k_):
        D = Piece(); D.V = np.array(V); D.F = F; D.uv = np.array([[.3, .8], [.35, .8], [.35, .85], [.3, .85]]); D.U = [[0, 1, 2, 3]] * len(F); D.S = [11] * len(F)
        if S + k_ not in SEL: SEL[S + k_] = [int(np.argmin(((src.V - v) ** 2).sum(1))) for v in D.V]
        D.R = src.R[SEL[S + k_]]; D.W = src.W[SEL[S + k_]]; return D
    cb = BVHTree.FromPolygons([tuple(v) for D in (g2, ca, p) for v in D.V], [[v + o for v in f] for D, o in ((g2, 0), (ca, len(g2.V)), (p, len(g2.V) + len(ca.V))) for f in D.F]); V = []; F = []; yg = g2.V[[v for f in g2.F for v in f]]; yg0, yg1 = yg[:, 1].min(), yg[:, 1].max()
    def strip(xs, ys, off=.016, fl=0):   # fl: quanto si scosta in basso
        k = len(V); m = len(xs(0))
        for y in ys:
            for x in xs(y):
                h = [cb.ray_cast(Vector((x + e, y, .6)), Vector((0, 0, -1)))[0] for e in (-.02, 0, .02)]; V.append((x, y, max([q[2] for q in h if q is not None and q[2] > .02] or [.05 - off]) + off + fl * max(0, ys[0] < ys[-1] and (ys[-1] - y) / (ys[-1] - ys[0]))))
        for r_ in range(len(ys) - 1):
            for c in range(m - 1): F.append([k + r_ * m + c, k + r_ * m + c + 1, k + (r_ + 1) * m + c + 1, k + (r_ + 1) * m + c])
    strip(lambda y: [(.14 + .035 * min(1, (yg1 - y) / .1)) * e for e in (-1, -.7, -.35, 0, .35, .7, 1)], list(np.linspace(max(yg0 + .015, hipy - .4), yg1 - .008, 6)), .009, .045); ap = telo(g2, 'gremI'); hx_ = ap.V[:, 0]; t_ = .97 * sm(hipy + .05, hipy - .12, ap.V[:, 1]); l_ = sm(-.1, .1, hx_); ap.WW = np.zeros((len(ap.V), len(BONES))); ap.WW[:, BI['thighL']] = t_ * l_; ap.WW[:, BI['thighR']] = t_ * (1 - l_); ap.WW[:, BI['hips']] = 1 - t_   # segue le due cosce insieme: l'orlo resta diritto
    cb = BVHTree.FromPolygons([tuple(v) for v in ca.V], ca.F); V = []; F = []; yb, yt = min(yg1 - .03, hipy - .01), neck - .14
    strip(lambda y: [(.135 - .035 * (y - yb) / (yt - yb)) * e for e in (-1, -.5, 0, .5, 1)], list(np.linspace(yb, yt, 7)))
    for sd_ in (-1, 1): strip(lambda y, e=sd_: [e * (.088 - .02 * (y - yt) / .14) - .011, e * (.088 - .02 * (y - yt) / .14) + .011], list(np.linspace(yt - .01, neck - .015, 4)), .011)
    bib = telo(ca, 'pettI'); Q['grembiule'] = ap; Q['pettorina'] = bib
    # ---- scarpe
    def shoe(f, sl): D = fit(f, P); return D, lambda: [i for x in cc(D) if len(x) != 126 for i in x]
    s5, k5 = shoe('shoes_shoes05', 5); s4, k4 = shoe('shoes_shoes04', 5); sn = K(S + 'ginnastica', s5, k5, 5); el_ = K(S + 'scarpe', s4, k4, 5)
    gy = lambda D: D.V[[v for f in D.F for v in f]][:, 1].min()
    for nm, D in (('sn', sn), ('el', el_)):
        lo = gy(D)
        if S + nm + 'suola' not in SEL: SEL[S + nm + 'suola'] = {i for i in range(len(D.F)) if fce(D, i)[1] < lo + .022}
        D.S = [6 if i in SEL[S + nm + 'suola'] else 5 for i in range(len(D.F))]
    Q['ginnastica'] = sn; el_.V = el_.V.copy(); el_.V[:, 1] -= gy(el_); Q['scarpe'] = el_
    so = K(S + 'suola', el_, lambda: [i for i in range(len(el_.F)) if el_.S[i] == 6]); Q['suola'] = so; inf = push(B, .005); zf = HEAD['footL'][2]
    ft_ = lambda q: lambda: [i for i in SEL[S + 'corpo'] if q(fce(B, i))]
    Q['ballerine'] = K(S + 'ballerine', inf, ft_(lambda c: c[1] < .05 or (c[1] < .075 and (c[2] < zf - .005 or c[2] > zf + .118))), 5)
    Q['sandali'] = K(S + 'sandali', inf, ft_(lambda c: c[1] < .13 and ((c[1] > .022 and (.075 < c[2] - zf < .115 or -.005 < c[2] - zf < .03)) or (.05 < c[1] < .085 and c[2] < zf))), 5)
    s0 = K(S + 'calze', s5, lambda: [i for x in cc(s5) if len(x) == 126 for i in x], 12); Q['calze'] = push(s0, .004)
    # ---- capelli
    for nm, fl, sel in HAIR[sex]:
        D = fit(fl, P); H = K(S + nm, D, lambda: [i for k, x in enumerate(cc(D)) if sel(k, x) for i in x], 7); H.hair = True; Q[nm] = H
        if nm == 'h_lunghi': H.V = D.V.copy(); y = neck - .02; m = H.V[:, 1] < y; H.V[m, 1] = y + (H.V[m, 1] - y) * .42   # lunghi fino alle scapole, non alla vita
    # ---- borsa a tracolla: fianco sinistro, cinghia sulla spalla destra; appoggiata alla maglia
    G_ = [Q[k] for k in ('felpa', 'camicia', 'giacca') if k in Q and (k != 'giacca' or sex == 'f')]; o_ = np.cumsum([0] + [len(g.V) for g in G_]); bv = BVHTree.FromPolygons([tuple(v) for g in G_ for v in g.V], [[v + o for v in f] for g, o in zip(G_, o_) for f in g.F]); V = []; F = []; a0 = np.array([-.062, neck - .03, HEAD['uarmR'][2]]); top = np.array([.17, hipy + .02, 0.]); n = 15
    def ring(sgn):
        for i in range(n):
            u = i / (n - 1); x = a0[0] + (top[0] - a0[0]) * u; y = a0[1] + .035 + (top[1] - a0[1] - .035) * u; h = bv.ray_cast(Vector((x, y, .5 * sgn)), Vector((0, 0, -sgn))); z = h[0][2] if h[0] is not None and h[0][2] * sgn > -.03 else 0
            zz = z + sgn * .009; w = .016; d = np.array([top[1] - a0[1], -(top[0] - a0[0])]); d = d / np.linalg.norm(d); V.append((x - d[0] * w, y - d[1] * w, zz)); V.append((x + d[0] * w, y + d[1] * w, zz))
    ring(1); ring(-1)
    for s_ in (0, 2 * n):
        for i in range(n - 1): F.append([s_ + 2 * i, s_ + 2 * i + 1, s_ + 2 * i + 3, s_ + 2 * i + 2])
    F.append([0, 1, 2 * n + 1, 2 * n]); hx = max([.13] + [h[0][0] for zz in (-.06, 0, .06) for h in [bv.ray_cast(Vector((.6, hem + .05, zz)), Vector((-1, 0, 0)))] if h[0] is not None]) + .012
    k = len(V); bx = [(hx, hx + .075), (hipy - .2, hipy + .02), (-.13, .13)]; r = .02
    for y, ins in ((bx[1][0], r), (bx[1][0] + r, 0), (bx[1][1] - r, 0), (bx[1][1], r)):
        for sx, sz in ((0, 0), (1, 0), (1, 1), (0, 1)): V.append((bx[0][sx] + (ins if not sx else -ins), y, bx[2][sz] + (ins if not sz else -ins)))
    for j in range(3):
        for i in range(4): F.append([k + 4 * j + i, k + 4 * j + (i + 1) % 4, k + 4 * j + 4 + (i + 1) % 4, k + 4 * j + 4 + i])
    F += [[k + 3, k + 2, k + 1, k], [k + 12, k + 13, k + 14, k + 15]]
    V.append((hx - .01, hipy + .0, 0)); D = Piece(); D.V = np.array(V); D.F = F; D.uv = np.array([[.3, .8], [.35, .8], [.35, .85], [.3, .85]]); D.U = [[0, 1, 2, 3]] * len(F); D.S = [13] * len(F); kd = KDTree(len(P[:13380])); [kd.insert(v, i) for i, v in enumerate(P[:13380])]; kd.balance()
    if S + 'borsaW' not in SEL:
        W = np.zeros((len(V), len(BONES))); W[k:, BI['hips']] = 1
        for i in range(k): u = sm(hipy + .05, hipy + .3, V[i][1]); W[i, BI['sp3']] = u; W[i, BI['hips']] = 1 - u
        SEL[S + 'borsaW'] = W
    D.WW = SEL[S + 'borsaW']; Q['borsa'] = D
    # ---- bande chiare delle divise da soccorso: un anello attorno al torace e uno per gamba, appoggiati alla stoffa
    trb = BVHTree.FromPolygons([tuple(v) for v in p.V], p.F); V = []; F = []
    for bv_, cx, cz, y, h_, b_ in ((bv, 0, HEAD['sp2'][2], neck - .285, .045, 'sp3'), (trb, HEAD['shinR'][0], HEAD['shinR'][2], knee - .17, .04, 'shinR'), (trb, HEAD['shinL'][0], HEAD['shinL'][2], knee - .17, .04, 'shinL')):
        k = len(V); n = 14
        for i in range(n):
            a = i / n * 2 * math.pi; d = Vector((math.sin(a), 0, math.cos(a)))
            for yy in (y, y + h_): h = bv_.ray_cast(Vector((cx, yy, cz)), d, .3); r_ = (h[3] if h[0] is not None else .14) + .008; V.append((cx + d[0] * r_, yy, cz + d[2] * r_, b_))
        for i in range(n): j_ = (i + 1) % n; F.append([k + 2 * i, k + 2 * j_, k + 2 * j_ + 1, k + 2 * i + 1])
    G = Piece(); G.V = np.array([v[:3] for v in V]); G.F = F; G.uv = D.uv; G.U = [[0, 1, 2, 3]] * len(F); G.S = [14] * len(F); W = np.zeros((len(V), len(BONES)))
    for i, v in enumerate(V): W[i, BI[v[3]]] = 1
    G.WW = W; Q['bande'] = G
    eyeL = e.V[e.V[:, 0] > 0]; ey = eyeL[:, 1].mean(); hv = B.V[[v for f in Q['volto'].F for v in f]]; sk_ = hv[hv[:, 1] > ey]; hj = HEAD['head']; topy = hv[:, 1].max(); hc = [0, ey + .035, (sk_[:, 2].max() + sk_[:, 2].min()) / 2]
    half = lambda y, D: max([abs(v[0]) for f in D.F for v in [D.V[f].mean(0)] if abs(v[1] - y) < .05] or [0])
    info = {'h': round(float(topy), 4), 'bones': bones, 'thumb': thumbdir, 'skull': {'c': [round(float(hc[i] - hj[i]), 4) for i in range(3)], 'r': [round(float(np.abs(sk_[np.abs(sk_[:, 1] - ey - .03) < .02][:, 0]).max()), 4), round(float(topy - hc[1]), 4), round(float((sk_[:, 2].max() - sk_[:, 2].min()) / 2), 4)], 'eye': [round(float(eyeL[:, 0].mean()), 4), round(float(ey - hj[1]), 4), round(float(eyeL[:, 2].max() - hj[2]), 4)]},
            'hipW': round(float(half(hipy - .06, p)), 4), 'back': round(float(-min(v[2] for v in fel.V if abs(v[0]) < .06 and neck - .2 < v[1] < neck - .05)), 4), 'elbW': round(float(half(HEAD['hips'][1] + .15, Q['canotta'])), 4)}
    return Q, info
HAIR = {'m': [('h_corti', 'hair_short04', lambda k, x: k == 0), ('h_spettinati', 'hair_short01', lambda k, x: k < 3), ('h_riga', 'hair_culturalibre_hair_02', lambda k, x: 1), ('h_corta', 'hair_short02', lambda k, x: 1), ('h_ricci', 'hair_afro01', lambda k, x: k < 2)],
        'f': [('h_lunghi', 'hair_long01', lambda k, x: k < 1), ('h_coda', 'hair_ponytail01', lambda k, x: k in (1, 2)), ('h_chignon', 'hair_rehmanpolanski_hair_bun_brown', lambda k, x: k in (1, 2)), ('h_carre', 'hair_toigo_curled_under_bob', lambda k, x: 1), ('h_caschetto', 'hair_toigo_blunt_bob_with_bangs', lambda k, x: 1),
              ('h_bob', 'hair_bob02', lambda k, x: 1), ('h_corta', 'hair_short02', lambda k, x: 1), ('h_ricci', 'hair_afro01', lambda k, x: k < 2)]}
# triangoli per livello (vicino, medio, lontano) e trama
TRIS = {'volto': (440, 170, 60, 'volto'), 'mani': (150, 22, 8, 'corpo'), 'corpo': (360, 160, 96, 'corpo'), 'occhi': (24, 8, 0, 'occhi'),
        'maglietta': (420, 120, 40, 'maglia'), 'canotta': (260, 80, 30, 'maglia'), 'felpa': (430, 120, 44, 'felpa'), 'camicia': (460, 130, 44, 'camicia'), 'giacca': (520, 140, 46, 'giacca'), 'sotto': (90, 24, 0, 'liscio'), 'elegante': (560, 150, 48, 'elegante'), 'cravatta': (36, 8, 0, 'liscio'), 'collo': (60, 14, 0, 'liscio'),
        'salopette': (460, 130, 40, 'tuta'), 'tutamaglia': (300, 80, 26, 'liscio'), 'vestito': (460, 130, 44, 'vestito'), 'gonna': (170, 50, 20, 'liscio'), 'gonnalunga': (220, 64, 24, 'vestito'), 'shorts': (160, 44, 18, 'liscio'), 'jeans': (360, 100, 36, 'denim'), 'pantaloni': (340, 96, 36, 'liscio'), 'bermuda': (200, 56, 20, 'liscio'),
        'gilet': (220, 60, 22, 'liscio'), 'grembiule': (999, 30, 10, 'liscio'), 'pettorina': (999, 14, 0, 'liscio'), 'ginnastica': (150, 32, 14, 'sneaker'), 'scarpe': (150, 32, 14, 'cuoio'), 'suola': (40, 10, 0, 'liscio'), 'ballerine': (110, 28, 12, 'liscio'), 'sandali': (90, 20, 0, 'liscio'), 'calze': (60, 16, 0, 'liscio'), 'borsa': (999, 28, 12, 'liscio'), 'bande': (999, 42, 20, 'liscio')}
for L in HAIR.values():
    for nm, *_ in L: TRIS[nm] = (340, 96, 28, nm)
TOPS = ('maglietta', 'canotta', 'felpa', 'camicia', 'giacca', 'elegante', 'vestito', 'tutamaglia', 'salopette', 'jeans', 'pantaloni', 'bermuda', 'gonna', 'gonnalunga', 'shorts', 'ginnastica', 'scarpe')   # capi che coprono la pelle: un bit ciascuno
def tri(D): return [(f[0], f[k], f[k + 1], i, k) for i, f in enumerate(D.F) for k in range(1, len(f) - 1)]

rng = np.random.default_rng(3); _d = rng.normal(size=(28, 3)); _d /= np.linalg.norm(_d, axis=1, keepdims=True)
OUTP = {}; INFO = {}; UVS = {}
def reduce(D, W, tris):   # riduzione di Blender: posizioni, uv, pesi, tinta del triangolo
    used = sorted({v for f in D.F for v in f}); mp = {v: i for i, v in enumerate(used)}; m = bpy.data.meshes.new('m'); m.from_pydata([tuple(D.V[v]) for v in used], [], [[mp[v] for v in f] for f in D.F]); u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', np.array([D.uv[x] for f in D.U for x in f], 'f4').flatten()); o = bpy.data.objects.new('o', m); bpy.context.scene.collection.objects.link(o); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); WU = W[used]
    for b in range(len(BONES)):
        ix = np.nonzero(WU[:, b] > .004)[0]
        if len(ix):
            g = o.vertex_groups.new(name=str(b))
            for i in ix: g.add([int(i)], float(WU[i, b]), 'REPLACE')
    wl = o.modifiers.new('w', 'WELD'); wl.merge_threshold = .0004; n0 = sum(len(f) - 2 for f in D.F)
    if tris < n0: md = o.modifiers.new('d', 'DECIMATE'); md.ratio = tris / n0; md.use_collapse_triangulate = True
    else: o.modifiers.new('t', 'TRIANGULATE')
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); names = [int(g.name) for g in o.vertex_groups]; nv = len(me.vertices); WW = np.zeros((nv, len(BONES)))
    for v in me.vertices:
        for g in v.groups: WW[v.index, names[g.group]] = g.weight
    r = np.array([v.co[:] for v in me.vertices]), np.array([p.vertices[:] for p in me.polygons]), np.array([l.uv[:] for l in me.uv_layers[0].data]).reshape(-1, 3, 2), WW; bpy.data.objects.remove(o); return r
def ao(pos, nor, bv):
    o = np.ones(len(pos))
    for i in range(len(pos)):
        q = Vector(pos[i] + nor[i] * .007); h = t = 0
        for d in _d:
            c = d @ nor[i]
            if c < 0: d = -d; c = -c
            t += c; r = min((x[3] for x in (b.ray_cast(q, Vector(d), .26) for b in bv) if x[0] is not None), default=None)
            if r is not None: h += c * (1 - r / .26) ** .5
        o[i] = 1 - h / t
    return o
def bvh(D): return BVHTree.FromPolygons([tuple(v) for v in D.V], D.F)
FACEREF = {}
for sex in 'mf':
    refQ, ri = body(sex, *BODIES[sex][1][:2]); FACEREF[sex] = (P.copy(), dict(HEAD), refQ); BP = P.copy(); hipy = HEAD['hips'][1]
    alt = []
    for b in range(4): Qb, ib = (refQ, ri) if b == 1 else body(sex, *BODIES[sex][b][:2]); alt.append(Qb); ib and INFO.setdefault(sex, []).append(ib); print(sex, b, 'alto', ib['h'], 'fianchi', ib['hipW'], 'schiena', ib['back'])
    # pelle coperta da ogni capo (un bit ciascuno): stoffa davanti al punto, da poco sotto la pelle a qualche centimetro fuori
    CV = [(bit, nm, bvh(refQ[nm]), refQ[nm].V[[v for f in refQ[nm].F for v in f]][:, 1].min()) for bit, nm in enumerate(TOPS) if nm in refQ]
    def covers(p, n):
        m = 0
        for bit, nm, bv, lo in CV:
            if bv.ray_cast(Vector(p - n * .03), Vector(n), .1)[0] is not None or (nm in ('gonna', 'gonnalunga', 'vestito') and lo + .04 < p[1] < hipy + .02 and abs(p[0]) < .2): m |= 1 << bit
        return m
    legs = refQ['jeans']; jb = bvh(legs); BB = bvh(fit('body_female1605' if sex == 'f' else 'body_male1591', BP)); out = OUTP[sex] = {}
    for nm, D in refQ.items():
        *nt, tile = TRIS[nm]; W = vw(D) if not hasattr(D, 'hair') else None
        if W is None:
            W = np.zeros((len(D.V), len(BONES))); hy = FACEREF[sex][1]['head'][1]; t = np.clip((hy - .02 - D.V[:, 1]) / .12, 0, 1) * .75; W[:, BI['head']] = 1 - t; W[:, BI['sp3']] = t
        T = tri(D); bt = BVHTree.FromPolygons([tuple(v) for v in D.V], [t[:3] for t in T]); nN = [norms(q[nm]) for q in alt]; selfb = [bt] + ([jb] if nm in ('maglietta', 'canotta', 'felpa', 'camicia', 'giacca') else []) + ([BB] if nm in ('volto', 'mani', 'corpo', 'collo', 'sandali') or nm[:2] == 'h_' else [])
        lods = []
        for tris in nt:
            if not tris: lods.append(None); continue
            pos, tr, uv, WW = reduce(D, W, tris); ref = []
            for q in pos:
                loc, n, i, d = bt.find_nearest(Vector(q)); a, b, c = (np.array(D.V[x]) for x in T[i][:3]); v0, v1, v2 = b - a, c - a, np.array(loc) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; de = max(d00 * d11 - d01 * d01, 1e-14); v = (d11 * d20 - d01 * d21) / de; w = (d00 * d21 - d01 * d20) / de; fn = np.cross(v0, v1); fn /= max(np.linalg.norm(fn), 1e-12); ref.append((i, 1 - v - w, v, w, float((q - np.array(loc)) @ fn)))
            PB = []; NB = []
            for q, nn in zip(alt, nN):
                V = q[nm].V; pp = []; no = []
                for i, u, v, w, d in ref:
                    a, b, c = T[i][:3]; fn = np.cross(V[b] - V[a], V[c] - V[a]); fn /= max(np.linalg.norm(fn), 1e-12); pp.append(V[a] * u + V[b] * v + V[c] * w + fn * d); x = nn[a] * u + nn[b] * v + nn[c] * w; no.append(x / max(np.linalg.norm(x), 1e-9))
                PB.append(np.array(pp)); NB.append(np.array(no))
                if nm in PITS: NB[-1] = pits(PB[-1], NB[-1], WW[:, [BI[b_ + s_] for b_ in ('uarm', 'fore', 'hand') for s_ in 'RL']].sum(1), FACEREF[sex][1])
            occ = ao(PB[1], NB[1], selfb); kd = KDTree(len(D.F)); [kd.insert(D.V[f].mean(0), i) for i, f in enumerate(D.F)]; kd.balance(); slot = [D.S[kd.find(pos[t].mean(0))[1]] for t in tr]
            if nm in ('ginnastica', 'scarpe'): slot = [6 if pos[t][:, 1].max() < .032 else 5 for t in tr]   # suola: solo i triangoli tutti in basso (niente denti sulla punta)
            hid = hidt = None
            if nm == 'corpo':   # per vertice (la pelle sotto la stoffa rientra un po') e per triangolo in sette punti (nascosto solo se tutti coperti)
                N1 = NB[1]; hid = np.array([covers(q, n) for q, n in zip(PB[1], N1)], 'u4'); hidt = np.array([[covers(PB[1][t].T @ np.array(w), (lambda x: x / max(np.linalg.norm(x), 1e-9))(N1[t].T @ np.array(w))) for w in ((.86, .07, .07), (.07, .86, .07), (.07, .07, .86), (.48, .48, .04), (.04, .48, .48), (.48, .04, .48), (.34, .33, .33))] for t in tr], 'u4')
            UVS.setdefault(tile, []).append(uv.reshape(-1, 2)); lods.append(dict(pos=PB, nor=NB, tri=tr, uv=uv, w=WW, ao=occ, slot=slot, hid=hid, hidt=hidt)); 
        out[nm] = (lods, tile); print(' ', sex, nm, [0 if l is None else len(l['tri']) for l in lods], flush=True)

# ---------------------------------------------------------------- atlante 2048x2048
AT = (2048, 2048); atlas = Image.new('RGBA', AT, (200, 200, 200, 255)); TILES = {'corpo': (0, 0, 512, 512)}; free = [(x, y) for y in range(0, 2048, 256) for x in range(0, 2048, 256) if not (x < 512 and y < 512)]
SRC = {('denim', 'm'): 'outfit_male_casualsuit04', ('denim', 'f'): 'outfit_female_casualsuit01', ('maglia', 'm'): 'outfit_male_casualsuit04', ('maglia', 'f'): 'outfit_female_casualsuit01', ('felpa', 'm'): 'outfit_male_casualsuit02', ('camicia', 'm'): 'outfit_male_casualsuit03', ('camicia', 'f'): 'outfit_female_elegantsuit01',
       ('giacca', 'm'): 'outfit_male_casualsuit05', ('giacca', 'f'): 'outfit_toigo_female_double-breasted_suit', ('elegante', 'm'): 'outfit_male_elegantsuit01', ('tuta', 'm'): 'outfit_male_worksuit01', ('vestito', 'f'): 'outfit_toigo_halter_dress_midi', ('sneaker', 'm'): 'outfit_shoes05', ('cuoio', 'm'): 'outfit_shoes04'}
HSRC = {nm: fl for L in HAIR.values() for nm, fl, _ in L}; EXT = lambda f: next(x for x in (f + '_dye.jpg', f + '_dye.png', f + '.jpg', f + '.png') if os.path.exists(A + 'textures/' + x))
def uvbox(us): u0, v0 = us.min(0) - .005; u1, v1 = us.max(0) + .005; return (float(u0), float(v0), float(u1), float(v1))
UVR = {}; HOME = {}   # (trama, sesso) -> riquadro uv, riquadro dell'atlante
def cover(uvs, box, size, grow=5):
    cov = Image.new('L', size, 0); dr = ImageDraw.Draw(cov); u0, v0, u1, v1 = box
    for q in uvs: dr.polygon([((x - u0) / (u1 - u0) * size[0], (1 - (y - v0) / (v1 - v0)) * size[1]) for x, y in q], fill=255)
    return np.asarray(cov.filter(ImageFilter.MaxFilter(grow)) if grow else cov) > 0
def greyt(im, cov, mean, con):
    a = np.asarray(im.convert('L')).astype('f4'); al = cov.copy()
    if im.mode == 'RGBA': al &= np.asarray(im)[..., 3] > 128
    m = np.median(a[al]) if al.any() else a.mean(); return np.clip((a - m) * con + mean, 0, 255)
def put_tile(im, wh=(256, 256)):
    x, y = free.pop(0); atlas.paste(im.convert('RGBA').resize(wh, Image.LANCZOS), (x, y)); return (x, y, *wh)
VAR = {}
def add(tile, sex, f, mean=214, con=.8, hair=False):
    sx = [sex] if (tile, 'f') in SRC and (tile, 'm') in SRC else 'mf'; uvs = np.concatenate([l['uv'] for s in sx for lods, t in OUTP[s].values() if t == tile for l in lods if l] ); box = uvbox(uvs.reshape(-1, 2)); im = Image.open(A + 'textures/' + EXT(f)); im = im.convert('RGBA') if im.mode in ('RGBA', 'P', 'LA') else im.convert('RGB'); w, h = im.size
    c = [int(max(0, box[0]) * w), int(max(0, 1 - box[3]) * h), int(math.ceil(min(1, box[2]) * w)), int(math.ceil(min(1, 1 - box[1]) * h))]; box = (c[0] / w, 1 - c[3] / h, c[2] / w, 1 - c[1] / h); im = im.crop(c); cov = cover(uvs, box, im.size); g = greyt(im, cov, mean, con); 
    if not hair:   # fuori dai pezzi di stoffa il colore continua: niente puntini chiari o scuri lungo le cuciture
        ins = np.asarray(Image.fromarray((cover(uvs, box, im.size, 0) * 255).astype('u1')).filter(ImageFilter.MinFilter(3))) > 0; f_ = lambda z: np.asarray(Image.fromarray(np.clip(z, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(9))).astype('f4'); w_ = f_(ins * 255.) / 255; g = np.where(ins, g, np.where(w_ > .02, f_(g * ins) / np.maximum(w_, .02), mean))
    if tile in ('maglia', 'felpa'): g = np.minimum(g, mean + 4)
    if tile == 'maglia': g = np.maximum(g, mean - 60)
    return im, g, cov, box, sx
def rgb(g, a=None): g = Image.fromarray(np.clip(g, 0, 255).astype('u1')); return Image.merge('RGBA', (g, g, g, a if a is not None else Image.new('L', g.size, 255)))
def logo(g, box, cx, cy, r, sz):   # via il disegno sul petto: tessuto liscio attorno alla mediana
    w, h = sz; W0, H0 = g.shape[1], g.shape[0]; x = ((cx - box[0]) / (box[2] - box[0])) * W0; y = (1 - (1 - cy - box[1]) / (box[3] - box[1])) * H0; rx = r / (box[2] - box[0]) * W0; ry = r / (box[3] - box[1]) * H0; Y, X = np.mgrid[0:H0, 0:W0]; k = sm(1.0, .85, np.hypot((X - x) / rx, (Y - y) / ry)); n = np.random.default_rng(2).normal(0, 2.2, g.shape); return g * (1 - k) + (214 + n) * k
n = np.random.default_rng(5).normal(0, 1, (256, 256)); n = np.asarray(Image.fromarray(((n - n.min()) / (n.max() - n.min()) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(.8))).astype('f4'); HOME['liscio'] = put_tile(rgb(232 + (n - n.mean()) * .45))
def pattern(k, sz):   # disegni stampati sulla stoffa (grigi e chiari: li tinge il colore del capo)
    H0, W0 = sz; Y, X = np.mgrid[0:H0, 0:W0].astype('f4'); X *= 256 / W0; Y *= 256 / H0
    if k == 'righe': return 1 - .42 * (np.floor(Y / 6.4) % 2)
    if k == 'quadri': return 1 - .22 * (np.floor(X / 9) % 2) - .26 * (np.floor(Y / 9) % 2)
    if k == 'fiori':
        r = np.random.default_rng(4); o = np.full((H0, W0), .62, 'f4')
        for _ in range(420): cx, cy, s = r.uniform(0, 256), r.uniform(0, 256), r.uniform(2.6, 5.4); th = np.arctan2(Y - cy, X - cx); d = np.hypot(X - cx, Y - cy); o = np.where(d < s * (.72 + .28 * np.cos(5 * th)), r.uniform(.92, 1.12), o); o = np.where(d < s * .26, .45, o)
        return o
    if k == 'pois': return np.where(np.hypot((X + (np.floor(Y / 14) % 2) * 7) % 14 - 7, Y % 14 - 7) < 3, 1.1, .62)
for (t, s), f in SRC.items():
    im, g, cov, box, sx = add(t, s, f, 196 if t == 'denim' else 214, {'denim': .7, 'camicia': .25, 'elegante': .6, 'giacca': .7, 'tuta': .8, 'vestito': .7}.get(t, .8))
    if t in ('maglia', 'felpa'): sz = Image.open(A + 'textures/' + EXT(f)).size; g = logo(g, box, {'maglia': .555, 'felpa': .55}[t], .165, .095, sz) if s == 'm' or t == 'felpa' else logo(g, box, .5, .5, .001, sz)
    H = put_tile(rgb(g)); key = t + ('_' + s if (t, 'f') in SRC and (t, 'm') in SRC else '')
    for q in sx: UVR[t, q] = box; HOME[t, q] = H; VAR[t, q] = {}
    for k in {'maglia': ['righe'], 'camicia': ['righe', 'quadri'], 'vestito': ['fiori', 'pois']}.get(t, []):
        v = put_tile(rgb(g * pattern(k, g.shape)))
        for q in sx: VAR[t, q][k] = [(v[0] - H[0]) / AT[0], (v[1] - H[1]) / AT[1]]
for nm, f in HSRC.items():
    im, g, cov, box, sx = add(nm, 'x', f, 185, .6, True); a = np.asarray(im.convert('RGBA'))[..., 3].astype('f4') if im.mode == 'RGBA' else np.full(g.shape, 255, 'f4'); al = a / 255
    bl = lambda z: np.asarray(Image.fromarray(np.clip(z, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(14))).astype('f4'); w = bl(al * 255) / 255; fil = np.where(w > .01, bl(g * al) / np.maximum(w, .02), 150); g = np.where(al > .5, g, fil)   # il colore continua sotto il bordo trasparente
    H = put_tile(rgb(g, Image.fromarray(np.clip(a * 1.5, 0, 255).astype('u1'))))
    for q in 'mf': UVR[nm, q] = box; HOME[nm, q] = H
sk = Image.open(A + 'textures/skin_young_caucasian_male_bare.jpg').convert('RGB'); us = np.concatenate([l['uv'].reshape(-1, 2) for s in 'mf' for lods, t in OUTP[s].values() if t == 'corpo' for l in lods]); bx = uvbox(us); w, h = sk.size; atlas.paste(sk.crop((int(bx[0] * w), int((1 - bx[3]) * h), int(bx[2] * w), int((1 - bx[1]) * h))).resize((512, 512), Image.LANCZOS), (0, 0)); _b = atlas.crop((70, 90, 440, 330)).filter(ImageFilter.GaussianBlur(38)); _m = Image.new('L', _b.size, 0); ImageDraw.Draw(_m).rectangle((18, 18, _b.size[0] - 18, _b.size[1] - 18), fill=255); atlas.paste(_b, (70, 90), _m.filter(ImageFilter.GaussianBlur(9)))   # il busto sta sempre sotto i vestiti: tinta unita
bodyavg = np.asarray(sk.crop((int(.3 * w), int(.2 * h), int(.45 * w), int(.4 * h)))).reshape(-1, 3).mean(0)
ey_ = Image.open(A + 'textures/eyes_brown.png').convert('RGB'); us = np.concatenate([l['uv'].reshape(-1, 2) for s in 'mf' for lods, t in OUTP[s].values() if t == 'occhi' for l in lods if l]); be = uvbox(us); w, h = ey_.size; et = put_tile(ey_.crop((int(be[0] * w), int((1 - be[3]) * h), int(be[2] * w), int((1 - be[1]) * h))), (128, 128))
for q in 'mf': UVR['corpo', q] = bx; HOME['corpo', q] = (0, 0, 512, 512); UVR['occhi', q] = be; HOME['occhi', q] = et; HOME['liscio', q] = HOME['liscio']; UVR['liscio', q] = (0, 0, 1, 1)
print('riquadri liberi per i visi', len(free))

# ---------------------------------------------------------------- visi: pelle vera di età e carnagioni diverse, sopracciglia, ciglia, labbra, barbe
VT = 512; us = np.concatenate([l['uv'].reshape(-1, 2) for s in 'mf' for l in OUTP[s]['volto'][0]]); vb = uvbox(us); u0, v0, u1, v1 = vb
_r = _s[_s.index('def raster('):_s.index('raster(HB, pos3')]; exec(compile(_r, 'raster', 'exec'))
blur = lambda m, r: np.asarray(Image.fromarray(np.clip(m * 255, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype('f4') / 255
nzb = blur(np.random.default_rng(9).random((VT, VT)), 1); nzb = np.clip((nzb - .5) * 3 + .5, 0, 1); MK = {}
for s in 'mf':
    BP, HD, Qr = FACEREF[s]; P = BP; pos3 = np.full((VT, VT, 3), np.nan, 'f4'); D = Qr['volto']; raster(D, pos3, VT, (u0, v0, u1, v1), D.V); ns = {**globals(), 'P': P, 'HEAD': HD, 'RB': {}}; jn = lambda n: P[BM['joints'][n]].mean(0)
    e = Qr['occhi']; eL = e.V[[v for f in e.F for v in f]]; eL = eL[eL[:, 0] > 0]; ey = eL[:, 1].mean(); ez = eL[:, 2].max(); hj = HD['head']; X = np.abs(pos3[..., 0]); Y = pos3[..., 1]; Z = pos3[..., 2]; lipT = jn('oris05____head'); lipB = jn('oris01____head'); chin = jn('jaw____tail'); my = (lipT[1] + lipB[1]) / 2; earZ = hj[2] + .005; q = {}
    scalp = np.maximum(sm(ey + .062, ey + .076, Y - .25 * np.maximum(0, X - .035)), sm(-.012, -.028, Z - earZ - .25 * (Y - ey)) * sm(ey - .075, ey - .06, Y)); scalp = np.maximum(scalp, sm(.066, .072, X) * sm(earZ + .035, earZ + .02, Z) * sm(ey - .01, ey, Y)); earm = (X > .073) & (np.abs(Z - earZ) < .035) & (np.abs(Y - ey + .02) < .042); q['scalp'] = np.where(earm & (X > .078), 0, scalp)
    q['bald'] = np.maximum(sm(-.012, -.028, Z - earZ - .25 * (Y - ey)) * sm(ey + .075, ey + .05, Y), sm(.066, .072, X) * sm(earZ + .03, earZ + .015, Z) * sm(ey + .07, ey + .045, Y)) * sm(ey - .075, ey - .06, Y)
    lips = np.exp(-((X / .026) ** 2 + ((Y - my) / .0095) ** 2) ** 2) * (Z > ez - .02); q['lips'] = lips; front = Z > ez - .05; q['cheek'] = np.exp(-(((X - .042) / .018) ** 2 + ((Y - ey + .038) / .016) ** 2)) * front
    jaw = sm(ey - .045, ey - .06, Y + .35 * np.maximum(0, .05 - X)) * sm(earZ, earZ + .012, Z) * sm(chin[1] - .035, chin[1] - .015, Y - .35 * np.minimum(0, Z - chin[2] + .03)); must = sm(my + .003, my + .007, Y) * sm(my + .021, my + .017, Y) * sm(.032, .026, X) * front
    piz = np.maximum(must, np.maximum(sm(.03, .025, X) * sm(my + .012, my + .004, Y) * (X > .021) * front, sm(.026, .021, X) * sm(my - .011, my - .015, Y) * sm(chin[1] - .02, chin[1] - .008, Y) * front)); full = np.maximum(jaw * sm(.012, .03, X + np.maximum(0, my + .02 - Y) * 5), piz); q['full'] = full * (1 - lips); q['must'] = must * (1 - lips); q['piz'] = piz * (1 - lips); q['lid'] = np.exp(-(((X - .031) / .019) ** 2 + ((Y - ey - .010) / .008) ** 2)) * front
    ok = ~np.isnan(pos3[..., 0]) & (np.abs(Y - ey) < .05) & (Z > ez - .05); yy, xx = np.nonzero(ok); kd = KDTree(len(yy)); [kd.insert(pos3[a, b], i) for i, (a, b) in enumerate(zip(yy, xx))]; kd.balance()
    def splat(f, amp, bl):
        D = fit(f, P); tx = np.asarray(Image.open(A + 'textures/' + f + '.png').convert('RGBA'))[..., 3].astype('f4') / 255; hh, ww = tx.shape; T = 330; p3 = np.full((T, T, 3), np.nan, 'f4'); raster(D, p3, T, (0, 0, 1, 1), D.V); d = np.zeros((VT, VT), 'f4'); c = np.zeros((VT, VT), 'f4')
        for a in range(T):
            for b in range(T):
                if np.isnan(p3[a, b, 0]): continue
                i = kd.find(p3[a, b])[1]; d[yy[i], xx[i]] += tx[int((a + .5) / T * hh), int((b + .5) / T * ww)]; c[yy[i], xx[i]] += 1
        return blur(d / np.maximum(c, 1) * amp, bl)
    q['lash'] = splat('eyelashes_eyelashes0' + ('1' if s == 'm' else '3'), 1.3 if s == 'm' else 1.8, .9)
    for i, b in enumerate(('001', '004', '009') if s == 'm' else ('002', '006', '010')): q['brow%d' % i] = splat('eyebrows_eyebrow' + b, 1.6, .9)
    MK[s] = {k: np.nan_to_num(v) for k, v in q.items()}
DARK = (.17, .12, .09); GR = (.68, .64, .58)
# visi: sesso, corpo (età), pelle, sopracciglia, barba, colore dei peli, trucco
FACES = [('m', 0, 'young_caucasian_male', 0, '', DARK, 0), ('m', 0, 'young_caucasian_male2', 1, 'ombra', DARK, 0), ('m', 1, 'young_caucasian_male', 2, 'piena', DARK, 0), ('m', 1, 'middleage_caucasian_male', 0, '', DARK, 0), ('m', 1, 'young_caucasian_male2', 2, 'piz', DARK, 0), ('m', 2, 'middleage_caucasian_male', 1, 'ombra', DARK, 0), ('m', 2, 'middleage_caucasian_male', 0, 'must', DARK, 0),
         ('m', 3, 'old_caucasian_male', 1, '', GR, 0), ('m', 3, 'old_caucasian_male', 0, 'must', GR, 0), ('m', 3, 'old_caucasian_male', 2, 'piena', GR, 0), ('m', 0, 'young_african_male', 1, '', (.05, .04, .035), 0), ('m', 1, 'middleage_african_male', 0, 'ombra', (.05, .04, .035), 0), ('m', 1, 'young_asian_male', 0, '', (.08, .06, .05), 0),
         ('f', 0, 'young_caucasian_female', 0, '', DARK, 1), ('f', 0, 'young_caucasian_female2', 1, '', DARK, .5), ('f', 1, 'young_caucasian_female', 2, '', DARK, 0), ('f', 1, 'middleage_caucasian_female', 1, '', DARK, 1), ('f', 2, 'middleage_caucasian_female', 0, '', DARK, .4), ('f', 2, 'young_caucasian_female2', 2, '', DARK, 1), ('f', 3, 'old_caucasian_female', 1, '', (.4, .36, .32), .5), ('f', 3, 'old_caucasian_female', 2, '', (.4, .36, .32), 0),
         ('f', 0, 'young_african_female', 1, '', (.05, .04, .035), .5), ('f', 2, 'middleage_african_female', 0, '', (.05, .04, .035), 0), ('f', 1, 'young_asian_female', 0, '', (.08, .06, .05), .5)]
FO = []
WX = np.array([[0, .46, .60, .92, 1], [0, .17, .32, .95, 1]]); WY = np.array([[0, .30, .37, .55, .62, 1], [0, .17, .24, .78, .85, 1]])   # tratti: da (uv del volto) a (riquadro)
def wrp(a, W): return np.interp(a, W[0], W[1])
def warp(f): t = (np.arange(VT) + .5) / VT; ix = np.interp(t, WX[1], WX[0]) * VT - .5; iy = np.interp(t, WY[1], WY[0]) * VT - .5; X, Y = np.meshgrid(ix, iy); x0 = np.clip(np.floor(X), 0, VT - 2).astype(int); y0 = np.clip(np.floor(Y), 0, VT - 2).astype(int); a = np.clip(X - x0, 0, 1)[..., None]; b = np.clip(Y - y0, 0, 1)[..., None]; return (f[y0, x0] * (1 - a) + f[y0, x0 + 1] * a) * (1 - b) + (f[y0 + 1, x0] * (1 - a) + f[y0 + 1, x0 + 1] * a) * b
for s, b, skn, br, beard, hc, mk in FACES:
    im = Image.open(A + 'textures/skin_' + skn + '_bare.jpg').convert('RGB'); w, h = im.size; f = np.asarray(im.crop((int(u0 * w), int((1 - v1) * h), int(u1 * w), int((1 - v0) * h))).resize((VT, VT), Image.LANCZOS)).astype('f4'); m = MK[s]; hc = np.array(hc) * 255; c = m['cheek'] > .4; avg = f[c].mean(0)
    # la testa sotto i capelli (e le tempie) tinta come le guance: niente cranio chiaro o rossiccio tra le ciocche
    f = f * (1 - .75 * np.clip(m['lash'], 0, 1)[..., None]); L = np.clip(m['lips'], 0, 1)[..., None]; g = f.mean(2, keepdims=True); f = f * (1 - .4 * L) + (g * .55 + f * .45) * np.array([1.0, .8, .74]) * .4 * L
    if mk: col = np.array([170, 60, 66.]); f = f * (1 - .5 * mk * L) + (col * (g / 150)) * .5 * mk * L; ld = m['lid'][..., None] * .3 * mk; f = f * (1 - ld) + np.array([96, 70, 66.]) * ld; ck = m['cheek'][..., None] * .12 * mk; f = f * (1 - ck) + np.array([214, 110, 100.]) * ck
    lay = lambda f, a, col: f * (1 - a[..., None]) + col * a[..., None]
    if beard: a = {'ombra': m['full'] * (.2 + .32 * nzb), 'piena': m['full'] * (.72 + .28 * nzb), 'must': m['must'] * (.7 + .3 * nzb), 'piz': np.maximum(m['piz'] * (.7 + .3 * nzb), m['full'] * .16)}[beard]; f = lay(f, a, hc)
    f = lay(f, np.clip(m['brow%d' % br], 0, 1) * .92, hc * (.8 if beard else 1)); t = put_tile(Image.fromarray(np.clip(warp(f), 0, 255).astype('u1'))); FO.append({'s': s, 'b': b, 'k': skn.split('_')[1], 'beard': beard, 'uv': [t[0] / AT[0], t[1] / AT[1]], 'c': [round(float(x), 1) for x in avg]})
for q in 'mf': UVR['volto', q] = vb; HOME['volto', q] = (0, 0, 256, 256)
atlas.save(OUT + 'gente.webp', quality=84, method=6, exact=True)

# ---------------------------------------------------------------- scrittura
buf = bytearray(); lo = np.array([-1.0, -.1, -.6]); span = np.array([2.0, 2.1, 1.2]); hdr = {'lo': lo.tolist(), 'span': span.tolist(), 'skin': bodyavg.round(1).tolist(), 'faces': FO, 'hid': list(TOPS), 'liscio': [HOME['liscio'][0] / AT[0], HOME['liscio'][1] / AT[1]], 'names': [b for b, _ in BONES], 'par': [-1 if p is None else BI[p] for _, p in BONES], 'sex': {}}
def put(a):
    while len(buf) % 4: buf.append(0)
    o = len(buf); buf.extend(a.tobytes()); return o
for s in 'mf':
    H = hdr['sex'][s] = {'bodies': INFO[s], 'P': {}}
    for nm, (lods, tile) in OUTP[s].items():
        x0, y0, tw, th = HOME[tile, s]; a0, b0, a1, b1 = UVR[tile, s]; R = {'var': VAR.get((tile, s), {}), 'g': 0 if tile in ('volto', 'corpo', 'occhi') else 185 if nm[:2] == 'h_' else {'denim': 196, 'liscio': 232}.get(tile, 214), 'L': []}
        for l in lods:
            if l is None: R['L'].append(None); continue
            key = {}; vv = []; ii = []
            for t in range(len(l['tri'])):
                for c in range(3):
                    v = int(l['tri'][t][c]); u = l['uv'][t][c]; k = (v, round(float(u[0]), 3), round(float(u[1]), 3), int(l['slot'][t]))
                    if k not in key:
                        x = (u[0] - a0) / (a1 - a0); y = 1 - (u[1] - b0) / (b1 - b0)
                        if tile == 'volto': vv0 = (x, y); x = wrp(x, WX); y = wrp(y, WY)
                        if tile == 'liscio': x = u[0] % 1 * .9 + .05; y = u[1] % 1 * .9 + .05
                        key[k] = len(vv); vv.append((v, (x0 + np.clip(x, 0, 1) * tw) / AT[0], (y0 + np.clip(y, 0, 1) * th) / AT[1], int(l['slot'][t]), *(vv0 if tile == 'volto' else ())))
                    ii.append(key[k])
            vi = np.array([x[0] for x in vv]); W = l['w'][vi]; o = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9); wi = np.round(w4 * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); o = np.where(wi > 0, o, 0)
            r = {'n': len(vv), 't': len(ii) // 3, 'uv': put(np.round(np.array([[x[1], x[2]] for x in vv]).clip(0, 1) * 65535).astype('<u2')), 'sk': put(o.astype('u1')), 'sw': put(wi.astype('u1')), 'slot': put(np.array([x[3] for x in vv], 'u1')), 'ao': put(np.round(l['ao'][vi] * 255).clip(0, 255).astype('u1')), 'idx': put(np.array(ii, '<u2')),
                 'pos': [put(np.round((p[vi] - lo) / span * 65535).clip(0, 65535).astype('<u2')) for p in l['pos']], 'nor': [put(np.round(q[vi] * 127).astype('i1')) for q in l['nor']]}
            if l['hid'] is not None: r['hid'] = put(l['hid'][vi].astype('<u4')); r['hidt'] = put(l['hidt'].astype('<u4'))
            if nm == 'volto': m = MK[s]['scalp']; r['scalp'] = put(np.array([int(255 * m[int(np.clip(x[5] * VT, 0, VT - 1)), int(np.clip(x[4] * VT, 0, VT - 1))]) for x in vv], 'u1')); fr = [x[4:6] for x in vv if BP is not None and l['pos'][1][x[0]][2] > INFO[s][1]['skull']['eye'][2] * .75]; print('viso', s, np.min(fr, 0).round(2), np.max(fr, 0).round(2))
            R['L'].append(r)
        H['P'][nm] = R
j = json.dumps(hdr, separators=(',', ':')).encode(); j += b' ' * ((-len(j)) % 4); comprimi.scrivi(OUT + 'gente.bin', b'GENT' + struct.pack('<I', len(j)) + j + bytes(buf)); print('byte', len(j), len(buf), os.path.getsize(OUT + 'gente.webp'))
