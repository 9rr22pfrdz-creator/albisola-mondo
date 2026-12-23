"""Quote della rete stradale, risolte tutte insieme.

Regola generale (vale per qualsiasi comune): una strada vera non fa gobbe né gradini. Le quote lungo l'asse di TUTTE le
vie (a raso, ponti, sottopassi, gallerie) sono le incognite di un unico sistema ai minimi quadrati:

  dati        quote 3D del DB Topografico (peso alto) e DTM lisciato (peso basso); entrambi con peso robusto: un dato
              lontano dal profilo che il resto della rete rende plausibile viene scartato (errore di mappa)
  rigidezza   la curvatura lungo la via costa: il profilo resta liscio, anche attraverso i nodi dove OSM spezza la via
  pendenza    oltre la pendenza massima della categoria scatta un vincolo (rotonde quasi in piano)
  nodi        due vie che condividono un nodo hanno lì la stessa quota
  innesti     la via che entra in un'altra resta sulla sua superficie finché le due carreggiate si sovrappongono
  incroci     due vie a raso che si incrociano senza nodo comune e quasi alla stessa quota vengono legate

Ponti e gallerie non hanno il DTM tra i dati (sotto o sopra c'è altro): dentro vale solo la rigidezza, più il rilievo
dove esiste. Così le testate e gli imbocchi sono la prosecuzione naturale della strada che arriva.
"""
import math, collections
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve
import shapely
from shapely import STRtree
from shapely.geometry import Point

LAMC = 650.0                      # rigidezza: lisciatura su ~6 m dove c'è il rilievo, ~12 m dove c'è solo il DTM
# (gt60) seconda passata, di sola lisciatura: ancorata alle quote già risolte (WA per metro, stretta: il profilo si sposta di
# centimetri), con una rigidezza che cresce col rango della via (lunghezza ∝ radice quarta: 9 m le residenziali, 24 l'autostrada).
# Le ondine del rilievo, pochi cm ogni 15-20 m, a 50 km/h erano dossi. Non va messa nella prima passata: lì una via rigida
# scarta il DTM e in collina se ne va di 10 m (provato)
WA = 0.35
RIG = {10: 250.0, 9: 100.0, 8: 40.0, 7: 30.0, 6: 16.0, 5: 5.0, 4: 4.0, 3: 2.5, 2: 1.0}
WD, WT, WREG = 0.5, 0.03, 5e-5    # pesi per metro: rilievo, DTM, ancoraggio minimo
WG, WTIE, WLAND, WX, WC = 40.0, 2000.0, 30.0, 10.0, 300.0
CD, CT = 1.5, 1.0                 # scala (m) oltre la quale un dato perde peso: rilievo, DTM


def _interp_cols(s, st):
    """indici e coefficienti per interpolare alla stazione st sui campioni s"""
    n = len(s)
    if st <= s[0]: return [0], [1.0]
    if st >= s[-1]: return [n - 1], [1.0]
    k = int(np.searchsorted(s, st)); a, b = s[k - 1], s[k]; f = (st - a) / max(b - a, 1e-9)
    if f < 1e-3: return [k - 1], [1.0]
    if f > 1 - 1e-3: return [k], [1.0]
    return [k - 1, k], [1.0 - f, f]


def solve(ways, log=print, n_huber=6, n_red=14, clear=()):
    """ways: lista di dict con line, nst [(nodo, stazione)], kind ('raso'|'ponte'|'galleria'|'sotto'), rank, gmax, hwid,
    rb, s, xs, zs, ydbt (nan dove manca), ydtm. clear: altezze libere [(via sotto, stazione, via sopra o None, stazione,
    quota fissa se la via sopra non è nella rete, franco)]. Ritorna la lista dei profili y e un dict di statistiche."""
    nW = len(ways)
    off = np.zeros(nW + 1, np.int64)
    for i, w in enumerate(ways): off[i + 1] = off[i] + len(w['s'])
    NV = int(off[-1])
    hbar = np.zeros(NV); ydbt = np.full(NV, np.nan); ydtm = np.zeros(NV); usedtm = np.zeros(NV, bool)
    for i, w in enumerate(ways):
        s = w['s']; d = np.diff(s); hb = np.zeros(len(s)); hb[:-1] += d / 2; hb[1:] += d / 2
        a, b = off[i], off[i + 1]
        hbar[a:b] = np.maximum(hb, 0.25); ydbt[a:b] = w['ydbt']; ydtm[a:b] = w['ydtm']; usedtm[a:b] = w['kind'] == 'raso'
    hasd = ~np.isnan(ydbt)

    R, Cc, V, Wt, Bb = [], [], [], [], []      # righe a peso fisso
    nrow = [0]; RF = {}   # righe di rigidezza → moltiplicatore della seconda passata
    def rig(w): return RIG.get(int(w['rank']), 1.0)
    def row(cols, coefs, w, b=0.0):
        r = nrow[0]; nrow[0] += 1
        for c, v in zip(cols, coefs): R.append(r); Cc.append(c); V.append(v)
        Wt.append(w); Bb.append(b)

    # rigidezza dentro ogni via (e attraverso la chiusura degli anelli)
    for i, w in enumerate(ways):
        s = w['s']; n = len(s); o = int(off[i]); r0 = nrow[0]
        for k in range(1, n - 1):
            h1, h2 = s[k] - s[k - 1], s[k + 1] - s[k]; q = 2.0 / (h1 * h2 * (h1 + h2))
            row([o + k - 1, o + k, o + k + 1], [h2 * q, -(h1 + h2) * q, h1 * q], LAMC * (h1 + h2) / 2)
        if w.get('closed') and n >= 4:
            h1, h2 = s[-1] - s[-2], s[1] - s[0]; q = 2.0 / (h1 * h2 * (h1 + h2))
            row([o + n - 2, o, o + 1], [h2 * q, -(h1 + h2) * q, h1 * q], LAMC * (h1 + h2) / 2)
        RF.update(dict.fromkeys(range(r0, nrow[0]), rig(w)))

    # nodi: incidenze (via, stazione)
    inc = collections.defaultdict(list)
    for i, w in enumerate(ways):
        seen = set()
        for nid, st in w['nst']:
            key = (nid, round(float(st), 2))
            if key in seen: continue
            seen.add(key); inc[nid].append((i, float(st)))
    def erank(w): return w['rank'] + (0.5 if w.get('rb') else 0.0)
    def outdir(w, st, sgn):
        ln = w['line']; L = ln.length; a = ln.interpolate(st); b = ln.interpolate(min(L, max(0.0, st + sgn * min(4.0, L))))
        dx, dz = b.x - a.x, b.y - a.y; n_ = math.hypot(dx, dz)
        return (dx / n_, dz / n_) if n_ > 1e-6 else None
    ntie = nthru = nland = 0
    for nid, lst in inc.items():
        if len(lst) < 2: continue
        # stessa quota nel nodo
        ref = max(lst, key=lambda q: erank(ways[q[0]]))
        rc, rf = _interp_cols(ways[ref[0]]['s'], ref[1]); rc = [int(off[ref[0]]) + c for c in rc]
        for q in lst:
            if q is ref: continue
            c, f = _interp_cols(ways[q[0]]['s'], q[1]); c = [int(off[q[0]]) + k for k in c]
            row(c + rc, list(f) + [-v for v in rf], WTIE); ntie += 1
        # rigidezza attraverso il nodo: i due capi che proseguono l'uno nell'altro
        ends = []
        for wi, st in lst:
            w = ways[wi]; L = w['s'][-1]
            if len(w['s']) < 2: continue
            if st < 0.05: ends.append((wi, 0, outdir(w, 0.0, 1)))
            elif st > L - 0.05: ends.append((wi, 1, outdir(w, L, -1)))
        cand = []
        for a in range(len(ends)):
            for b in range(a + 1, len(ends)):
                da, db = ends[a][2], ends[b][2]
                if da is None or db is None or ends[a][0] == ends[b][0]: continue   # l'anello chiuso ha già la sua riga
                dot = da[0] * db[0] + da[1] * db[1]
                if dot < -0.7: cand.append((abs(erank(ways[ends[a][0]]) - erank(ways[ends[b][0]])), dot, a, b))
        used = set(); cont = set()
        for _, _, a, b in sorted(cand):
            if a in used or b in used: continue
            used.add(a); used.add(b); cont.add(ends[a][0]); cont.add(ends[b][0])
            (wa, ea, _), (wb, eb, _) = ends[a], ends[b]
            sa, sb = ways[wa]['s'], ways[wb]['s']; oa, ob = int(off[wa]), int(off[wb])
            ca = oa + (0 if ea == 0 else len(sa) - 1); pa = oa + (1 if ea == 0 else len(sa) - 2); pb = ob + (1 if eb == 0 else len(sb) - 2)
            h1 = abs(sa[1] - sa[0]) if ea == 0 else abs(sa[-1] - sa[-2]); h2 = abs(sb[1] - sb[0]) if eb == 0 else abs(sb[-1] - sb[-2])
            if h1 < 0.2 or h2 < 0.2 or pa == pb: continue
            q = 2.0 / (h1 * h2 * (h1 + h2))
            row([pa, ca, pb], [h2 * q, -(h1 + h2) * q, h1 * q], LAMC * (h1 + h2) / 2); nthru += 1; RF[nrow[0] - 1] = min(rig(ways[wa]), rig(ways[wb]))
        # innesti: la via A resta sulla superficie di B finché le due carreggiate si sovrappongono (prima: finché l'asse
        # di A stava dentro la carreggiata di B; negli innesti ad angolo stretto la via minore correva per 30 m a un
        # metro dall'altra ma 5 m più in alto, e la griglia del terreno non può fare quel gradino)
        wis = sorted(set(q[0] for q in lst))
        if len(wis) < 2: continue
        for wa, sta in lst:
            A = ways[wa]; sA = A['s']; nA = len(sA); oA = int(off[wa])
            for wb in wis:
                if wb == wa: continue
                B = ways[wb]
                if erank(A) > erank(B): continue
                stb = next(st for wi, st in lst if wi == wb); LB = B['s'][-1]
                b_end = stb < 0.05 or stb > LB - 0.05
                if erank(A) == erank(B):   # pari grado: solo il "gambo" della T si adatta alla via che prosegue
                    a_end = sta < 0.05 or sta > sA[-1] - 0.05
                    if not a_end or wa in cont or (b_end and wb not in cont): continue
                db = outdir(B, 0.0, 1) if stb < 0.05 else outdir(B, LB, -1) if stb > LB - 0.05 else None
                for sgn in (1, -1):
                    da = outdir(A, sta, sgn)
                    if da is None: continue
                    if b_end and db is not None and da[0] * db[0] + da[1] * db[1] < -0.75: continue   # A è il seguito di B
                    k0 = int(np.searchsorted(sA, sta + 0.3)) if sgn > 0 else int(np.searchsorted(sA, sta - 0.3)) - 1
                    ks = range(k0, nA) if sgn > 0 else range(k0, -1, -1)
                    for k in ks:
                        if abs(sA[k] - sta) > 60: break
                        p = Point(A['xs'][k], A['zs'][k])
                        if B['line'].distance(p) > B['hwid'] + 0.8 * A['hwid']: break   # finché le due carreggiate si sovrappongono
                        c, f = _interp_cols(B['s'], B['line'].project(p)); c = [int(off[wb]) + q for q in c]
                        if oA + k in c: continue
                        row([oA + k] + c, [1.0] + [-v for v in f], WLAND * hbar[oA + k]); nland += 1

    # pendenze: una riga per ogni coppia di campioni consecutivi, attiva solo oltre il limite
    sr, sc, sv, sg, sh = [], [], [], [], []
    ns = 0
    for i, w in enumerate(ways):
        s = w['s']; o = int(off[i]); g0 = 0.05 if w.get('rb') else w['gmax']
        for k in range(len(s) - 1):
            h = s[k + 1] - s[k]
            if h < 0.2: continue
            sr += [ns, ns]; sc += [o + k, o + k + 1]; sv += [-1.0 / h, 1.0 / h]
            sg.append(g0 * (1.4 if (hasd[o + k] and hasd[o + k + 1] and not w.get('rb')) else 1.0)); sh.append(h); ns += 1
    AS = sparse.csr_matrix((sv, (sr, sc)), shape=(ns, NV)); sg = np.array(sg); sh = np.array(sh)

    # incroci a raso senza nodo comune (candidati: si legano dopo la prima fase se le quote sono vicine)
    cross = []
    gi = [i for i, w in enumerate(ways) if w['kind'] == 'raso']
    tree = STRtree([ways[i]['line'] for i in gi])
    nodeset = [set(n for n, _ in ways[i]['nst']) for i in gi]
    for a in range(len(gi)):
        for b in tree.query(ways[gi[a]]['line'], predicate='crosses'):
            b = int(b)
            if b <= a or nodeset[a] & nodeset[b]: continue
            X = ways[gi[a]]['line'].intersection(ways[gi[b]]['line'])
            for q in ([X] if X.geom_type == 'Point' else [g for g in getattr(X, 'geoms', []) if g.geom_type == 'Point']):
                cross.append((gi[a], ways[gi[a]]['line'].project(q), gi[b], ways[gi[b]]['line'].project(q)))

    # altezze libere: quota sopra - quota sotto >= franco (attive solo se violate)
    cr, cc, cv, cb = [], [], [], []
    for q, (wl, sl_, wu, su, yfix, gap) in enumerate(clear):
        c, f = _interp_cols(ways[wl]['s'], sl_)
        for k, v in zip(c, f): cr.append(q); cc.append(int(off[wl]) + k); cv.append(-v)
        if wu is None: cb.append(gap - yfix)
        else:
            c, f = _interp_cols(ways[wu]['s'], su)
            for k, v in zip(c, f): cr.append(q); cc.append(int(off[wu]) + k); cv.append(v)
            cb.append(gap)
    AC = sparse.csr_matrix((cv, (cr, cc)), shape=(len(clear), NV)) if clear else None; cfr = np.array(cb); cact = np.zeros(len(clear), bool)
    # un sottopasso senza rilievo non ha altro che dica quanto è fondo: lì il franco vale come quota, una volta acceso resta
    molle = np.array([ways[c[0]]['kind'] == 'sotto' and np.isnan(np.asarray(ways[c[0]]['ydbt'], float)).all() for c in clear], bool)

    def assemble():
        A = sparse.csr_matrix((V, (R, Cc)), shape=(nrow[0], NV)); W = np.array(Wt); b = np.array(Bb)
        return (A.T @ sparse.diags(W) @ A).tocsr(), A.T @ (W * b)
    MF, bF = assemble()
    wd0 = np.where(hasd, WD * hbar, 0.0); wt0 = np.where(usedtm, WT * hbar, 0.0); wr = WREG * hbar
    yd = np.where(hasd, ydbt, 0.0)
    wd, wt = wd0.copy(), wt0.copy(); act = np.zeros(ns, bool); sgn_ = np.zeros(ns)
    y = None; stats = {}
    for it in range(n_huber + n_red):
        diag = wd + wt + wr; rhs = bF + wd * yd + wt * ydtm + wr * ydtm
        M = MF + sparse.diags(diag)
        if act.any():
            ws = np.where(act, WG * sh, 0.0)
            M = M + (AS.T @ sparse.diags(ws) @ AS); rhs = rhs + AS.T @ (ws * sgn_ * sg)
        if cact.any():
            wc = np.where(cact, WC, 0.0)
            M = M + (AC.T @ sparse.diags(wc) @ AC); rhs = rhs + AC.T @ (wc * cfr)
        y = spsolve(M.tocsc(), rhs)
        if AC is not None:
            v = AC @ y - cfr; cact = (v < 0) | cact & molle & (v < 0.05)   # chi è attivo e tirerebbe le due vie una verso l'altra (scarto positivo) si spegne: restava acceso e «almeno 5,3 m» diventava «5,3 m giusti», l'uscita della galleria di Via Tissoni saliva di 2 m (gt60)
        if it == n_huber - 1 and cross:     # incroci senza nodo: stessa quota se già quasi alla stessa quota
            nx = 0
            for wa, sa, wb, sb in cross:
                ca, fa = _interp_cols(ways[wa]['s'], sa); cb, fb = _interp_cols(ways[wb]['s'], sb)
                ca = [int(off[wa]) + k for k in ca]; cb = [int(off[wb]) + k for k in cb]
                if abs(float(np.dot(y[ca], fa) - np.dot(y[cb], fb))) < 3.0:
                    row(ca + cb, list(fa) + [-v for v in fb], WX); nx += 1
            MF, bF = assemble(); stats['incroci legati'] = nx
        rd = np.abs(y - yd); rt = np.abs(y - ydtm)
        if it < n_huber - 1:
            wd = wd0 * np.minimum(1.0, 0.4 / np.maximum(rd, 1e-6)); wt = wt0 * np.minimum(1.0, 0.5 / np.maximum(rt, 1e-6))
        else:
            wd = wd0 / (1.0 + (rd / CD) ** 2) ** 2; wt = wt0 / (1.0 + (rt / CT) ** 2) ** 2
        sl = AS @ y
        act = (np.abs(sl) > sg) | (act & (np.abs(sl) > 0.9 * sg) & (np.sign(sl) == sgn_))
        sgn_ = np.where(act, np.sign(sl), 0.0)
    # lisciatura ancorata; dove si allontanerebbe di oltre 25 cm (dossi veri, cambi di pendenza forti) l'ancora si stringe
    A = sparse.csr_matrix((V, (R, Cc)), shape=(nrow[0], NV)); W = np.array(Wt); b = np.array(Bb)
    for r, f in RF.items(): W[r] *= f
    M0 = (A.T @ sparse.diags(W) @ A).tocsr(); b0 = A.T @ (W * b); ws = np.where(act, WG * sh, 0.0); M0 = M0 + AS.T @ sparse.diags(ws) @ AS; b0 = b0 + AS.T @ (ws * sgn_ * sg)
    if AC is not None: wc = np.where(cact, WC, 0.0); M0 = M0 + AC.T @ sparse.diags(wc) @ AC; b0 = b0 + AC.T @ (wc * cfr)
    wa = WA * hbar; y1 = y
    for _ in range(4): y = spsolve((M0 + sparse.diags(wa)).tocsc(), b0 + wa * y1); wa = np.where(np.abs(y - y1) > 0.25, wa * 6, wa)
    stats['lisciatura: scarto 95° e massimo'] = (round(float(np.percentile(np.abs(y - y1), 95)), 3), round(float(np.abs(y - y1).max()), 2))
    sl = np.abs(AS @ y)
    if AC is not None: stats['franchi attivi'] = int(cact.sum()); stats['franchi'] = len(clear)
    stats.update({'incognite': NV, 'nodi legati': ntie, 'proseguimenti': nthru, 'innesti': nland,
                  'rilievo scartato %': round(100 * float(((np.abs(y - yd) > 1.5) & hasd).sum()) / max(1, int(hasd.sum())), 1),
                  'DTM scartato %': round(100 * float(((np.abs(y - ydtm) > 1.5) & usedtm).sum()) / max(1, int(usedtm.sum())), 1),
                  'pendenza oltre il limite %': round(100 * float((sl > sg * 1.1).mean()), 2)})
    return [y[off[i]:off[i + 1]].copy() for i in range(nW)], stats
