#!/usr/bin/env python3
"""Vie a sezioni dritte (gt82), chiamato da tools/pianta.py alla fine di carica(): al posto del ricalco del mosaico di foto, che ne segue le storture, ogni via si descrive
a tratti lungo un asse dritto, coi fronti presi dalla carta regionale e le larghezze lette da uno scatto alla volta (tools/rilievo360/sezione.py).
I dati stanno in vie_*.py: una lista VIE di dizionari e un dizionario ALTRO. In una via tutto e' in coordinate (s, o): s metri lungo l'asse, o metri di lato (sinistra e destra di chi va avanti).
  n nome, asse [(x, z), ...]
  fs, fd    filo dei fronti a sinistra e a destra: [(s, o), ...] con o sempre positivo; fuori non c'e' piu' via
  cs, cd    cordolo a sinistra e a destra, uguale; fra due punti e' dritto, due punti vicini fanno un gradino raccordato
  ms, md    materiale del marciapiede: un numero o [(s0, s1, mat), ...]
  sosta     [(lato, tipo, s0, s1, colore, {prof, ang, senza, occ, passo})]     lato 's' o 'd'; tipo linea, spina, pettine, moto; colore b u g
  righe     [(o, s0, s1, colore, cm, tratto)]                          o negativo = sinistra
  strisce   [(s, largo, {o0, o1})]           attraversamento da cordolo a cordolo, con gli scivoli
  sporgenze [(lato, s, lungo, o, fondo o None)]     allargamenti nella fila di sosta, con l'aiuola quadrata
  scivoli   [(lato, s0, s1)]                 passi carrai
  denti     [(s, o0, o1, verso)], stop [(s, o, verso)], frecce [(tipo, s, o, verso)]      verso +1 = si legge andando avanti
ALTRO: carreggiata e dominio (poligoni in piu'), filo_strada [(mat, poligono)], aiuole [(fondo, cm, poligono)], isole, zebrature [(colore, cm, poligono, (p, q))], muri [(tipo, m, linea)], righe, oggetti.
Il marciapiede e' tutto quello che sta fra i cordoli e i fronti: arriva sempre al palazzo e il suo bordo e' dritto dove sono dritti i numeri.
"""
import hashlib, math, os, sys
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points, unary_union
COL = dict(b=0, u=1, g=2); MURI = {'muretto': 0, 'ringhiera': 1, 'siepe': 2, 'muretto+ringhiera': 3, 'muretto+siepe': 4, 'sbarra': 6, 'cemento': 14, 'cancello': 15, 'pietra': 16, 'guardrail': 17}; FONDI = dict(prato=20, terra=12, ghiaia=21, ghiaino=18, cemento=19); RAGGIO = 2.4
CARCOL = [0xe8e8e8, 0x2a2c30, 0x9a9da1, 0xc4c8cc, 0x3a6aa0, 0xb02a2a, 0xf4f4ee, 0x6d7d55, 0xd8c49a, 0x4a86c0, 0xb4b4b4, 0x7a3a3a, 0xf0f0f0, 0xdedede, 0x8e9296, 0xf2f2f2, 0x4c4f54, 0x3a3d42]
SIMB = {'freccia': ('FRE', 128, 256), 'freccia_destra': ('FRC', 192, 256), 'freccia_sinistra': ('FRC-', 192, 256), 'freccia_dritta_destra': ('FRM', 192, 256), 'freccia_dritta_sinistra': ('FRM-', 192, 256), 'pedone': ('PED', 160, 256), 'disabili': ('DIS', 224, 256)}
def caso(*k): return int.from_bytes(hashlib.md5('|'.join(map(str, k)).encode()).digest()[:6], 'big') / 2 ** 48
def pezzi(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .02] if g is not None and not g.is_empty else []
def linee(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'LineString' and p.length > .12] if g is not None and not g.is_empty else []

class Via:
    def __init__(v, d):
        v.d = d; v.n = d['n']; v.a = np.array(d['asse'], float); D = np.diff(v.a, axis=0); L = np.hypot(*D.T); v.s = np.r_[0, np.cumsum(L)]; v.u = D / L[:, None]; v.l = v.s[-1]
    def dir(v, s): return v.u[min(len(v.u) - 1, max(0, int(np.searchsorted(v.s, s, 'right')) - 1))]
    def p(v, s, o):   # (s, o) -> mondo; sui gomiti dell'asse la normale e' quella di mezzo
        i = int(np.argmin(np.abs(v.s - s)))
        if abs(v.s[i] - s) < .01 and 0 < i < len(v.s) - 1:
            n0, n1 = (np.array([-u[1], u[0]]) for u in (v.u[i - 1], v.u[i])); m = n0 + n1; m /= np.hypot(*m); return v.a[i] + m * o / m.dot(n1)
        i = min(len(v.u) - 1, max(0, int(np.searchsorted(v.s, s, 'right')) - 1)); u = v.u[i]; return v.a[i] + u * (s - v.s[i]) + np.array([-u[1], u[0]]) * o
    def filo(v, c, seg, s0=None, s1=None):   # i punti (s, o) di una linea, coi gomiti dell'asse in mezzo
        c = sorted(c, key=lambda q: q[0]) if all(c[i][0] <= c[i + 1][0] for i in range(len(c) - 1)) is False else c; S = [q[0] for q in c]; O = [q[1] for q in c]
        if s0 is None: s0, s1 = S[0], S[-1]
        K = sorted({s0, s1, *(s for s in S if s0 < s < s1), *(float(s) for s in v.s[1:-1] if s0 < s < s1)}); return [(s, seg * float(np.interp(s, S, O))) for s in K]
    def linea(v, q): return LineString([v.p(s, o) for s, o in q])
    def oriz(v, s, o0, o1): return LineString([v.p(s, o0), v.p(s, o1)])
    def dritta(v, o, s0, s1): return v.linea([(s0, o), *((float(s), o) for s in v.s[1:-1] if s0 < s < s1), (s1, o)])
    def banda(v, a, b): return Polygon([v.p(*q) for q in a] + [v.p(*q) for q in reversed(b)]).buffer(0)
    def cord(v, lato, s): c = v.d['c' + lato]; return float(np.interp(s, [q[0] for q in c], [q[1] for q in c]))
    def corridoio(v): return v.banda(v.filo(v.d['fs'], -1), v.filo(v.d['fd'], 1))
    def carreggiata(v):
        g = v.banda(v.filo(v.d['cs'], -1), v.filo(v.d['cd'], 1)); return g
    def riga(v, *q): s = [np.array(v.p(*k)) for k in q]; return LineString(s)

def dentello(a, b, w, R):   # triangolo pieno di precedenza: punta a, centro della base b
    a, b = np.array(a), np.array(b); u = (a - b) / np.hypot(*(a - b)); n = np.array([-u[1], u[0]]) * w / 2; g = Polygon([a, b + n, b - n])
    while g.area > 1e-3:
        g = g.buffer(-.05, join_style='mitre')
        if g.is_empty: break
        R.append((0, .11, 0, LineString(g.exterior.coords))); g = g.buffer(-.05, join_style='mitre')
def zebratura(g, p, q, L, col, R, passo=2.2):
    p, q = np.array(p, float), np.array(q, float); u = (q - p) / np.hypot(*(q - p)); n = np.array([-u[1], u[0]]); c = np.array(g.centroid.coords[0]); gi = g.buffer(-L * .3)
    for i in range(-60, 61):
        o = c + n * i * L * passo
        for z in linee(LineString([o - u * 60, o + u * 60]).intersection(gi)): R.append((COL[col], L, 0, z))
    R.append((COL[col], .12, 0, LineString(g.exterior.coords)))

def sosta(v, e, R, A, FILE):
    lato, tipo, s0, s1, col = e[:5]; o = e[5] if len(e) > 5 else {}; sg = -1 if lato == 's' else 1; prof = o.get('prof', dict(linea=2.0, spina=4.4, pettine=4.8, moto=2.0)[tipo]); L = s1 - s0; c = COL[col]; W = .12
    k = lambda s: v.cord(lato, s); fuori = lambda s: k(s) - prof   # il cordolo e la linea verso la corsia
    avanti = o.get('verso', 1); th = math.radians(o.get('ang', 55)); obl = prof / math.tan(th) * avanti if tipo == 'spina' else 0
    passo = o.get('passo', dict(linea=5.2, spina=2.4 / math.sin(th), pettine=2.4, moto=1.05)[tipo]); n = max(1, int((L - abs(obl)) / passo + .3)); passo = (L - abs(obl)) / n
    b0, b1 = (s0, s1 - obl) if obl >= 0 else (s0 - obl, s1); q = v.filo(v.d['c' + lato], 1, min(b0, s0) if obl < 0 else b0, b1)
    if o.get('senza') != 'tutto': R.append((c, W, o.get('tratto', 0), v.linea([(s, sg * (h - prof)) for s, h in q])))
    for i in range(n + 1):
        if o.get('senza') and (0 < i < n or o['senza'] == 'tutto'): continue
        s = b0 + i * passo; R.append((c, W, 0, v.linea([(s, sg * fuori(s)), (s + obl, sg * (k(s + obl) - .05))])))
    for i in range(n):
        m = b0 + (i + .5) * passo; h = caso(v.n, lato, round(m, 1), tipo)
        if h >= o.get('occ', .8 if tipo != 'moto' else .74): continue
        if tipo == 'linea': pos = (m, sg * (k(m) - prof / 2 + (.02))); u = v.dir(m) * (avanti if caso(h, 'v') < .97 else -avanti)
        else:
            f = .5; pos = (m + obl * f, sg * (k(m + obl * f) - prof * f)); a, b = np.array(v.p(m, sg * fuori(m))), np.array(v.p(m + obl, sg * k(m + obl))); u = (b - a) / np.hypot(*(b - a)); u = u if caso(h, 'v') < (.8 if tipo != 'moto' else .3) else -u
            if tipo != 'moto': pos = (pos[0], pos[1] - sg * .12)   # il muso resta di qua dal cordolo
        x, z = v.p(*pos); A.append([float(x), float(z), math.atan2(u[0], u[1]), CARCOL[int(caso(h, 'c') * len(CARCOL))], (10 if tipo == 'moto' else 0) + int(caso(h, 't') * (3 if tipo == 'moto' else 10))])

def applica(Q, VIE, ALTRO, casa=None):
    """mette le vie dritte dentro Q al posto di quello che c'era; torna (dominio, carreggiata)"""
    V = [Via(d) for d in VIE]; N = {v.n: v for v in V}; ALTRO = ALTRO(N) if callable(ALTRO) else ALTRO; pol = lambda c: Polygon(c).buffer(0)
    W = [v for v in V if not v.d.get('solo')]   # solo = non e' una via: file di sosta e righe in mezzo a uno slargo
    C = unary_union([v.carreggiata() for v in W] + [pol(c) for c in ALTRO.get('carreggiata', [])]); C = C.buffer(RAGGIO, 16).buffer(-RAGGIO, 16).union(C)
    D = unary_union([v.corridoio() for v in W] + [pol(c) for c in ALTRO.get('dominio', [])] + [C]).buffer(.02).buffer(-.02)
    P, R, Z, A, SG, FL = {}, [], [], [], [], []; sci = []
    SP = []
    for v in V:
        for lato, s, lungo, o, fondo in v.d.get('sporgenze', []):
            sg = -1 if lato == 's' else 1; k = v.cord(lato, s) + .1; t = min(.5, lungo / 4); b = Polygon([v.p(s - lungo / 2, sg * k), v.p(s - lungo / 2, sg * (o + t)), v.p(s - lungo / 2 + t, sg * o), v.p(s + lungo / 2 - t, sg * o), v.p(s + lungo / 2, sg * (o + t)), v.p(s + lungo / 2, sg * k)]); SP.append(b)
            if fondo: a = min(.75, lungo / 2 - .45); m = o + .4; P.setdefault(('A', FONDI[fondo], 14), []).append(Polygon([v.p(s - a, sg * m), v.p(s + a, sg * m), v.p(s + a, sg * (m + 1.5)), v.p(s - a, sg * (m + 1.5))]))
    ISO = [(k, pol(c)) for *k, c in ALTRO.get('isole', [])]; C = C.difference(unary_union(SP)).intersection(D); M = D.difference(C).buffer(-.03).buffer(.03)
    for v in W:   # materiali del marciapiede: ogni via il suo lato, il resto alla piu' vicina
        for lato in 'sd':
            m = v.d.get('m' + lato, 3); sg = -1 if lato == 's' else 1; f, c = v.d['f' + lato], v.d['c' + lato]; m = m if isinstance(m, list) else [(min(f[0][0], c[0][0]), max(f[-1][0], c[-1][0]), m)]
            for s0, s1, mat in m:
                s0, s1 = max(s0, f[0][0]), min(s1, f[-1][0])
                if s1 <= s0: continue
                b = v.banda([(s, sg * .3) for s, _ in v.filo(f, 1, s0, s1)], v.filo(f, sg, s0, s1)).buffer(.02).intersection(M); P.setdefault(('M', mat, 12), []).append(b); M = M.difference(b.buffer(.01))
    for p in pezzi(M):
        k = min((k for k in P if k[0] == 'M'), key=lambda k: min(q.distance(p) for q in P[k])); P[k].append(p)
    for v in V:
        d = v.d
        for e in d.get('sosta', []): sosta(v, e, R, A, FL)
        for o, s0, s1, col, cm, tr in d.get('righe', []): R.append((COL[col], cm / 100, tr, v.dritta(o, s0, s1)))
        for e in d.get('strisce', []):
            s, w, q = (*e, {})[:3]; a, b = -(q['o0'] if 'o0' in q else v.cord('s', s) - .25), q['o1'] if 'o1' in q else v.cord('d', s) - .25; Z.append((v.p(s - w / 2, a), v.p(s - w / 2, b), v.p(s + w / 2, b), v.p(s + w / 2, a), max(2, round((b - a) / 1.0))))
            for sg, k in ((-1, a), (1, b)):
                if q.get('scivoli', 1): sci.append(Polygon([v.p(s - w / 2 + .2, k - sg * .1), v.p(s + w / 2 - .2, k - sg * .1), v.p(s + w / 2 - .2, k + sg * 1.25), v.p(s - w / 2 + .2, k + sg * 1.25)]))
        for lato, s0, s1 in d.get('scivoli', []): sg = -1 if lato == 's' else 1; c = v.filo(d['c' + lato], sg, s0, s1); sci.append(v.banda([(s, o - sg * .1) for s, o in c], v.filo(d['f' + lato], sg, s0, s1)))
        for s, o0, o1, ve in d.get('denti', []):
            n = max(2, round(abs(o1 - o0) / .75))
            for i in range(n): o = o0 + (o1 - o0) * (i + .5) / n; dentello(v.p(s - ve * .35, o), v.p(s + ve * .35, o), .5, R)
        for s, o, ve in d.get('stop', []): a = np.array(v.p(s, o)); u = v.dir(s) * ve; SG.append(['STOP', *a, math.atan2(u[0], u[1]), 2.1, 1.7])
        for t, s, o, ve in d.get('frecce', []): a = np.array(v.p(s, o)); u = v.dir(s) * ve; k, l, h = SIMB[t]; al = 3.6 if 'fre' in t else 1.5; SG.append([k, *a, math.atan2(u[0], u[1]), round(al * l / h, 2), al])
    for mat, c in ALTRO.get('filo_strada', []): P.setdefault(('F', mat, 0), []).append(pol(c).intersection(D))
    for f, h, c in ALTRO.get('aiuole', []): P.setdefault(('A', FONDI[f], h), []).append(pol(c))
    for (m, h), g in ISO: P.setdefault(('I', m, h), []).append(g)
    for col, cm, c, (p, q) in ALTRO.get('zebrature', []): zebratura(pol(c), p, q, cm / 100, col, R)
    for col, cm, tr, l in ALTRO.get('righe', []): R.append((COL[col], cm / 100, tr, LineString(l)))
    for z in ALTRO.get('strisce', []): Z.append(z)
    for a, b, w in ALTRO.get('denti', []): dentello(a, b, w, R)
    for s in ALTRO.get('segni', []): SG.append(list(s))
    mar = {k: unary_union(v) for k, v in P.items() if k[0] == 'M'}
    for z in sci:
        for k, g in mar.items():
            y = g.intersection(z)
            if y.area > .1: P.setdefault(('R', k[1], 0), []).append(y.buffer(.03))
    # via il vecchio dal dominio
    from shapely.prepared import prep
    E = unary_union([D.buffer(.05), *(pol(c) for c in ALTRO.get('pulisci', []))]); pe = prep(E); via = lambda x, z: pe.contains(Point(x, z)); quiete = unary_union([D.buffer(ALTRO.get('muri_entro', 2.5)), E])
    for k, v in Q.p.items(): v[:] = [g.difference(E) if pe.intersects(g) else g for g in v]
    for k, v in P.items(): Q.p.setdefault(k, []).extend(v)
    zz = unary_union([Polygon(z[:4]).convex_hull for z in Z]).buffer(.3); R = [(c, w, t, q) for c, w, t, l in R for q in (linee(l.difference(zz)) if l.intersects(zz) and l.intersection(zz).length > .6 else [l])]
    Q.righe = [(c, w, t, q) for c, w, t, l in Q.righe for q in (linee(l.difference(E)) if pe.intersects(l) else [l])] + R
    Q.zeb = [z for z in Q.zeb if not via(*np.mean(z[:4], 0))] + Z; Q.sg = [s for s in Q.sg if not via(s[1], s[2])] + SG; vicino = prep(E.buffer(1.7)); Q.auto = [a for a in Q.auto if not vicino.contains(Point(a[0], a[1]))] + A   # anche quelle ricalcate a cavallo del bordo
    Q.muri = [(t, h, q) for t, h, l in Q.muri for q in linee(l.difference(quiete))] + [(MURI[t], h, LineString(l)) for t, h, l in ALTRO.get('muri', [])]; Q.file = [f for f in Q.file if not via(*np.mean(f[:4], 0))]
    # alberi rilevati: restano se cadono in un'aiuola nuova o a meno di 1,5 m da una, e lì non ce n'è già uno scritto
    AI = unary_union([g for k, v in P.items() if k[0] == 'A' for g in v]).buffer(-.3); NA = [(o[1], o[2]) for o in ALTRO.get('oggetti', []) if o[0] == 'albero']; tenuti = []
    for o in Q.og:
        if o[0] == 'albero' and via(o[1], o[2]) and not AI.is_empty and AI.distance(Point(o[1], o[2])) < 1.5 and all(math.hypot(a - o[1], b - o[2]) > 3 for a, b in NA):
            a = nearest_points(AI, Point(o[1], o[2]))[0]; tenuti.append([o[0], a.x, a.y, *o[3:]]); NA.append((a.x, a.y))
    Q.og = tenuti + [o for o in Q.og if not (via(o[1], o[2]) and (o[0] == 'albero' or ALTRO.get('og_via', lambda o: False)(o)))] + [list(o) for o in ALTRO.get('oggetti', [])]
    # paletti, cestini, cartelli rimasti in mezzo alla strada nuova: sul marciapiede piu' vicino, a 35 cm dal cordolo (oltre 4 m si tolgono)
    Mq = unary_union([g for k, v in P.items() if k[0] == 'M' for g in v]); Mi = Mq.buffer(-.35); pc = prep(C.buffer(.1)); is_ = prep(unary_union([g for _, g in ISO] or [Polygon()])); og = []
    for o in Q.og:
        if o[0] not in ('albero', 'strisce') and pc.contains(Point(o[1], o[2])) and not is_.contains(Point(o[1], o[2])) and not Mi.is_empty:   # sulle isole restano dove sono
            a = nearest_points(Mi, Point(o[1], o[2]))[0]
            if math.hypot(a.x - o[1], a.y - o[2]) > 4: continue
            o = [o[0], a.x, a.y, *o[3:]]
        og.append(o)
    Q.og = og; Q.rett.append(D); Q.dritte = D; Q.carr = C; Q.nogr = unary_union([l.buffer(3.2, cap_style=2) for t, _, l in Q.muri if t == 17]); Q.nomuri = unary_union([D.buffer(3.5), *(pol(c) for c in ALTRO.get('senza_muri', []))]); return D, C, N
