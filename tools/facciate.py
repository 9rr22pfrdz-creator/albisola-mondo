#!/usr/bin/env python3
"""Facciate (gt62): colori, serramenti, rivestimento del piano terra e stile dei balconi di tutti i palazzi del mondo.
    python3 tools/facciate.py            dopo build_world, complessi, spianate, suoli, alberate; prima di arredo, mappa, lontano
Riscrive in data/t/I_J.json solo l'aspetto: c muro, g piano terra, s serramenti, u famiglia di finestre, e due chiavi nuove, sd (stile
della facciata) e gm (rivestimento del piano terra): il loro significato è in cima a js/facciate.js. Piante, quote, porte, negozi e id
restano com'erano. Si può rilanciare quante volte si vuole: ogni scelta dipende solo dall'id, dal tipo, dai piani, dai negozi e dai
vicini, mai dai valori che questo passo ha scritto.
Tavolozze: tinte misurate su fotografie fatte per strada fra Albisola Superiore e Capo (creme, gialli, pesca, salmone, rosa, verde
acqua, tortora; il rosso mattone è un'eccezione), pesate per tipo di palazzo; due palazzi vicini non hanno mai la stessa tinta.
tools/facciate.json: schede dei palazzi riconosciuti uno per uno (id del riquadro; c g s colori esadecimali; u, gm; disp 0-5, ring 0-5,
tinta 0-5 = le tre cifre di sd; certo 1 sicuro, 0 probabile). I luoghi simbolo (js/luoghi*.js) e gli id in "salta" non si toccano."""
import glob, hashlib, json, math, os, re, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = os.path.join(ROOT, 'data', 't'); t0 = time.time()
CFG = json.load(open(os.path.join(ROOT, 'tools', 'facciate.json'))); SCHEDE = {s['id']: s for s in CFG['palazzi']}
SALTA = set(CFG.get('salta', []))
for f in glob.glob(os.path.join(ROOT, 'js', 'luoghi*.js')): SALTA |= set(re.findall(r"'((?:\d+_\d+|osm\d+)(?:_k\d+)?)'\s*:", open(f).read()))
SALTA -= set(SCHEDE)

H = lambda s: int(s, 16)
P = lambda txt: [(H(a), int(w)) for a, w in (v.split(':') for v in txt.split())]
MURI = {
    'condo': P('f0e2bc:11 efd9c0:9 f2d79a:10 ecca86:7 e2bc74:4 edbe93:8 e6a676:5 e6ab8a:7 e7b5a2:6 f0cfc0:6 cfe0cf:4 c9d3ac:4 beaf92:5 dcd3d3:5 f0eadb:8 d9c5a1:8 d8916c:2'),
    'storico': P('efd08a:12 e2b769:7 e9b09c:9 e39c7c:8 df8c72:5 ebb98e:11 f0ddb2:12 e4c5a9:9 d0d3b2:3 f2d6c4:7 cf8058:3 c2584a:1 e6dcc6:6 d9b98a:5'),
    'villa': P('f0e2bc:12 f2d79a:10 efd08a:7 edbe93:9 e9b09c:7 f0cfc0:7 f3ecdc:9 e6ab8a:6 d9c5a1:6 cfdcc4:3 e2b769:3 d98f6b:3'),
}
PERSIANE = P('3f6b46:46 2f5a43:18 55735a:9 6e4b35:12 7d8387:6 4f6f78:4 8a5a3c:5')
TAPPARELLE = P('d9cdb4:20 c9b28e:14 b98a5a:10 8c5a38:9 cf8d50:7 4d7a52:9 6b8ba0:6 e4e0d6:12 9a9b98:6 5a4636:7')
PIETRE = {1: P('d9ccb2:5 cfbd9c:4 d9c0ae:2'), 2: P('3f4a42:4 57463c:3 4a4a4c:2 5c3a34:1'), 3: P('a9694a:4 b57f5c:3 8f5a44:2 c9a078:2'), 4: P('b5a88f:4 9d9484:3 c2b092:2'), 5: P('dcd2bc:4 cfc6b6:2 d8bfa2:2 c9ab92:1')}
SRGB = lambda c: ((c >> 16) & 255, (c >> 8) & 255, c & 255)


def caso(b, *k):
    """numero fra 0 e 1 stabile per palazzo e domanda"""
    return int.from_bytes(hashlib.md5(('|'.join(map(str, (b,) + k))).encode()).digest()[:6], 'big') / 2 ** 48
def pesca(V, x):
    t = sum(w for _, w in V) * x
    for v, w in V:
        t -= w
        if t < 0: return v
    return V[-1][0]
def scala(c, k): return sum(min(255, max(0, round(v * k))) << s for v, s in zip(SRGB(c), (16, 8, 0)))
def lontane(a, b): a, b = SRGB(a), SRGB(b); return math.sqrt(2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2) / 3


def intonaco(c):
    """tinta letta in fotografia -> tinta del materiale. Il gioco satura: un giallo efd58a al sole esce b49d5d (blu/rosso 0,52), in
    fotografia è fddc9d (0,62). Si va verso un bianco caldo, di più per le tinte chiare (i rossi mattone restano rossi)"""
    k = 0.16 + 0.24 * min(1, max(0, (sum(a * b for a, b in zip(SRGB(c), (0.3, 0.59, 0.11))) - 105) / 85))
    return sum(round(v + (w - v) * k) << s for v, w, s in zip(SRGB(c), (252, 242, 228), (16, 8, 0)))
def serramento(c):
    """legno e tapparelle scuri letti in ombra: al sole sono più chiari"""
    l = sum(a * b for a, b in zip(SRGB(c), (0.3, 0.59, 0.11))); k = 0.3 * min(1, max(0, (120 - l) / 60))
    return sum(round(v + (w - v) * k) << s for v, w, s in zip(SRGB(c), (196, 178, 150), (16, 8, 0)))


D, V = {}, []   # riquadri; palazzi in un elenco solo
for f in sorted(glob.glob(os.path.join(T, '*.json'))):
    k = os.path.basename(f)[:-5]; txt = open(f).read(); D[k] = [json.loads(txt), txt]
    for b in D[k][0]['b']:
        r = b['r']; V.append((b, min(r[::2]), min(r[1::2]), max(r[::2]), max(r[1::2])))
base = lambda i: re.sub(r'_k\d+$', '', str(i))   # corpo pieno e corpo sospeso di un palazzo col portico: una facciata sola
G = {}
for o in V: G.setdefault(base(o[0]['id']), []).append(o)
CELLE = {}   # vicini: griglia di 40 m
for i, L in G.items():
    for _, x0, z0, x1, z1 in L:
        for a in range(int(x0 // 40), int(x1 // 40) + 1):
            for c in range(int(z0 // 40), int(z1 // 40) + 1): CELLE.setdefault((a, c), []).append((i, x0, z0, x1, z1))
def vicini(i, m=9):
    s = set()
    for _, x0, z0, x1, z1 in G[i]:
        for a in range(int((x0 - m) // 40), int((x1 + m) // 40) + 1):
            for c in range(int((z0 - m) // 40), int((z1 + m) // 40) + 1):
                for j, u0, w0, u1, w1 in CELLE.get((a, c), ()):
                    if j != i and u0 < x1 + m and u1 > x0 - m and w0 < z1 + m and w1 > z0 - m: s.add(j)
    return s

fatti, conta = {}, {}   # tinta già scelta per ogni palazzo
def scheda(i): return next((SCHEDE[str(o[0]['id'])] for o in G[i] if str(o[0]['id']) in SCHEDE), None)
def salta(i): return any(str(o[0]['id']) in SALTA for o in G[i])
for i in G:   # prima quelli decisi: schede e luoghi simbolo fanno da vicini a tutti gli altri
    s = scheda(i)
    if s and 'c' in s: fatti[i] = intonaco(H(s['c']))
    elif salta(i): fatti[i] = G[i][0][0]['c']
for i in sorted(G, key=lambda i: caso(i, 'giro')):
    L = G[i]; b = max((o[0] for o in L), key=lambda b: b['y1'] - b['y0']); k, s = b['k'], scheda(i)
    if (k not in MURI and not s) or (salta(i) and not s): continue
    piani = round((max(o[0]['y1'] for o in L) - min(o[0]['y0'] for o in L)) / b['fh']); negozi = any(e[0] in (1, 4) or len(e) > 3 and e[3] for o in L for e in o[0]['ed']); portico = any(o[0].get('pz') for o in L)
    soli = not any(True for _ in vicini(i, 0.6)); moderno = k == 'condo' or (k == 'storico' and piani >= 5 and soli)   # isolato e alto: è del Novecento, anche se il rilievo lo dice storico
    if i not in fatti:
        M, no = MURI.get(k, MURI['condo']), [fatti[j] for j in vicini(i) if j in fatti]
        prove = [pesca(M, caso(i, 'muro', n)) for n in range(12)]; c = next((p for p in prove if all(lontane(p, q) > 22 for q in no)), None)
        if c is None: c = max(prove, key=lambda p: min(lontane(p, q) for q in no))
        fatti[i] = scala(intonaco(c), 0.965 + 0.06 * caso(i, 'luce'))
    c = fatti[i]
    # finestre: 0 persiane, 1 persiane e balconcini, 2 tapparelle, 3 tapparelle e balconi lunghi
    if moderno: u = 2 if piani <= 1 else pesca([(3, 26), (1, 22), (2, 32), (0, 20)] if piani == 2 else [(3, 60), (1, 25), (2, 8), (0, 7)], caso(i, 'u'))
    elif k == 'storico': u = 0 if piani <= 2 else pesca([(0, 62), (1, 38)], caso(i, 'u'))
    else: u = pesca([(0, 60), (1, 40)], caso(i, 'u')) if piani >= 2 else 0
    if u == 3: disp, ring, tinta = pesca([(0, 24), (1, 22), (2, 18), (3, 12), (4, 18), (5, 6)], caso(i, 'd')), pesca([(0, 40), (1, 12), (2, 14), (3, 12), (4, 6), (5, 16)], caso(i, 'r')), pesca([(0, 36), (1, 11), (2, 13), (3, 15), (4, 16), (5, 9)], caso(i, 't'))
    elif moderno: disp, ring, tinta = pesca([(0, 25), (1, 25), (2, 8), (3, 22), (4, 14), (5, 6)], caso(i, 'd')), pesca([(0, 44), (1, 20), (2, 8), (3, 6), (4, 14), (5, 8)], caso(i, 'r')), pesca([(0, 40), (2, 12), (3, 16), (4, 26), (5, 6)], caso(i, 't'))
    else: disp, ring, tinta = pesca([(0, 14), (1, 26), (2, 46), (3, 14)], caso(i, 'd')), pesca([(0, 44), (1, 46), (4, 10)], caso(i, 'r')), pesca([(0, 34), (4, 66)], caso(i, 't'))
    sh = pesca(PERSIANE if u < 2 else TAPPARELLE, caso(i, 's'))
    x = caso(i, 'g')
    if portico or piani < 2: gm = 0
    elif moderno: gm = pesca([(1, 34), (2, 12), (3, 14), (4, 12), (5, 6), (0, 22)] if negozi else [(1, 13), (2, 3), (3, 11), (4, 13), (5, 8), (0, 52)], x)
    elif k == 'storico': gm = pesca([(5, 40), (1, 8), (4, 12), (0, 40)] if negozi else [(5, 24), (4, 9), (0, 67)], x)
    else: gm = pesca([(4, 16), (5, 6), (0, 78)], x)
    g = scala(c, 0.94) if not gm else pesca(PIETRE[gm], caso(i, 'gc'))
    if s:
        gm = s.get('gm', gm); g, sh, u = intonaco(H(s['g'])) if 'g' in s else scala(c, 0.94) if not gm else pesca(PIETRE[gm], caso(i, 'gc')), H(s['s']) if 's' in s else sh, s.get('u', u); disp, ring, tinta = s.get('disp', disp), s.get('ring', ring), s.get('tinta', tinta)
    sh = serramento(sh)
    for o in L:
        b = o[0]; b.update(c=c, g=c if portico and b.get('pz') else g, s=sh, sd=disp + 6 * ring + 36 * tinta)
        if b['u'] < 4: b['u'] = u
        if gm and not b.get('pz'): b['gm'] = gm
        else: b.pop('gm', None)
    q = 'schede' if s else k; conta[q] = conta.get(q, 0) + len(L)

n = 0
for k, (d, prima) in D.items():
    ora = json.dumps(d, separators=(',', ':'))
    if ora != prima: open(os.path.join(T, k + '.json'), 'w').write(ora); n += 1
persi = [i for i in SCHEDE if base(i) not in G]
print('facciate:', conta, '- riquadri riscritti', n, '- lasciati stare', len(SALTA), '- schede', len(SCHEDE), 'di cui sicure', sum(1 for s in SCHEDE.values() if s.get('certo')), '- schede senza palazzo', persi, '-', round(time.time() - t0, 1), 's')
