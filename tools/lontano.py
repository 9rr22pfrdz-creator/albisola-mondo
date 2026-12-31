#!/usr/bin/env python3
"""Mondo lontano (gt60): tutto quello che si vede oltre i riquadri costruiti, ricavato dagli stessi riquadri (data/t).

Da vicino e da lontano il gioco usa gli stessi shader e gli stessi colori (js/world.js, js/lontano.js): qui si mettono solo
i dati in forma leggera, quindi non c'è una seconda tavolozza che possa restare indietro. Va lanciato per ULTIMO, dopo
build_world.py, spianate.py e mappa.py; `python3 tools/lontano.py --prova` dice se i file sono della stessa generazione
dei riquadri (e si ferma con errore se no).

Scrive:
  data/lontano.bin   terreno a 20 m, muri e tetti dei palazzi, ponti, moli, lampioni (tabella delle sezioni in testa, js/lontano.js)
  data/alberi.bin    dove sta ogni albero, che tipo e quanto grande (3 byte l'uno): si scarica a gioco avviato
  data/suolo.webp     superfici, come i png dei riquadri ma a ~2,5 m per pixel: R asfalto, G pavimentazione, B prato/sterrato/lastricato
  data/fondo.jpg     colore di base del terreno e acqua dei torrenti, a ~6,7 m per pixel
  data/luci.png      a 10 m per pixel: R luce dei lampioni a terra (di sera), G quanto sono fitti gli alberi, B se sono scuri o chiari
"""
import binascii, json, math, os, struct, sys, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import comprimi
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data')
VERS = 1
RX, RZ = 70, 90      # pixel per riquadro in suolo.webp (4060 x 4050: sotto i 4096 dei telefoni)
RB = 30              # pixel per riquadro in fondo.jpg
RL = 20              # pixel per riquadro in luci.png
FILES = ('lontano.bin', 'alberi.bin', 'suolo.webp', 'fondo.jpg', 'luci.png')


def impronte(meta):
    """impronta di ogni riquadro (json + png): dice di che generazione è"""
    out = np.zeros(len(meta['tiles']), np.uint32)
    for k, (i, j, *_r) in enumerate(meta['tiles']):
        c = 0
        for e in ('json', 'png'):
            with open(os.path.join(D, 't', f'{i}_{j}.{e}'), 'rb') as f: c = binascii.crc32(f.read(), c)
        out[k] = c
    return out


def leggi():
    """testata e sezioni di lontano.bin"""
    raw = comprimi.leggi(os.path.join(D, 'lontano.bin'))
    n, = struct.unpack('<I', raw[:4]); H = json.loads(raw[4:4 + n]); base = 4 + n
    return H, {k: np.frombuffer(raw, dt, cnt, base + off) for k, (dt, off, cnt) in H['sez'].items()}


def prova():
    meta = json.load(open(os.path.join(D, 'meta.json'))); err = []
    for f in FILES:
        if not os.path.exists(os.path.join(D, f)): err.append('manca data/' + f)
    if not err:
        H, S = leggi(); a = impronte(meta)
        if H['v'] != VERS: err.append(f'lontano.bin è della versione {H["v"]}, serve la {VERS}')
        if H.get('mondo') != meta.get('mondo'): err.append(f'mondo {H.get("mondo")} da lontano, {meta.get("mondo")} da vicino')
        if len(a) != len(S['crc']): err.append(f'{len(S["crc"])} riquadri da lontano, {len(a)} da vicino')
        else:
            q = np.flatnonzero(a != S['crc'])
            if len(q): err.append(f'{len(q)} riquadri cambiati dopo il mondo lontano: ' + ', '.join('%d_%d' % tuple(meta['tiles'][k][:2]) for k in q[:8]))
        for f in FILES[1:]:
            if binascii.crc32(comprimi.leggi(os.path.join(D, f))) != H['file'][f]: err.append(f'data/{f} non è quello scritto insieme a lontano.bin')
    if err: print('MONDO LONTANO VECCHIO:\n  ' + '\n  '.join(err) + '\n  rimedio: python3 tools/lontano.py'); sys.exit(1)
    print('mondo lontano della stessa generazione dei riquadri:', len(a), 'riquadri')


if '--prova' in sys.argv: prova(); sys.exit(0)

t0 = time.time()
meta = json.load(open(os.path.join(D, 'meta.json')))
X0, Z0, T, NTX, NTZ, GS = meta['x0'], meta['z0'], meta['tile'], meta['ntx'], meta['ntz'], meta['gs']
C = int(round(T / GS)); N = C + 1
F = json.load(open(os.path.join(D, 'far.json')))
Hf = np.array(F['h'], np.int16)
CRC = impronte(meta)

# ---------------------------------------------------------------- colore di base: lo stesso conto di js/world.js (buildSteps)
LC = np.array([[163, 159, 149], [74, 96, 54], [116, 120, 74], [140, 134, 86], [214, 198, 158], [140, 136, 128],
               [152, 130, 98], [196, 196, 186], [170, 160, 140], [122, 136, 78]], np.float32) / 255
def lin(h): return np.array([((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255], np.float32) ** 2.2
FERRO = lin(0x665c52)   # massicciata e traversine insieme (js/world.js buildDecals)
ACQUA = lin(0x4f7f86) * np.array([0.55, 0.94, 0.9], np.float32) * np.array([0.6, 0.7, 0.68], np.float32)   # torrente visto da lontano (js/mare.js wet); l'ultimo fattore toglie la grana che lo shader del terreno ci mette sopra (misurato con tools/lontano_colori.cjs)


def base_col(h, lc):
    c = LC[lc]; f = np.where((h < 0.45) & (lc != 4), np.minimum(1, (0.45 - h) / 0.45) * 0.85, 0)[..., None]
    c = c + (np.array([0.66, 0.62, 0.53], np.float32) - c) * f
    f = np.where(h < 0, np.minimum(1, -h / 7), 0)[..., None]
    return (c * (1 - f) + np.array([0.08, 0.25, 0.32], np.float32) * f) ** 2.2


def srgb(x): return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - 0.055)


def bil(a, ny, nx):
    """a sulla griglia N x N dei vertici -> ny x nx pixel (centri)"""
    y = (np.arange(ny) + 0.5) * C / ny; x = (np.arange(nx) + 0.5) * C / nx
    j = y.astype(int); i = x.astype(int); fy = (y - j)[:, None, None]; fx = (x - i)[None, :, None]
    A = a[j] * (1 - fy) + a[j + 1] * fy
    return A[:, i] * (1 - fx) + A[:, i + 1] * fx


def sst(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# fuori dai riquadri: bosco o fondo del mare, dal terreno a 20 m
hh = Hf.reshape(F['nz'], F['nx']) / 10.0
FO = np.empty((NTZ * RB, NTX * RB, 3), np.uint8)
k_ = T / F['step']
gy = (np.arange(NTZ * RB) + 0.5) * k_ / RB; gx = (np.arange(NTX * RB) + 0.5) * k_ / RB
jj = np.minimum(gy.astype(int), F['nz'] - 2); ii = np.minimum(gx.astype(int), F['nx'] - 2)
A_ = hh[jj] * (1 - (gy - jj))[:, None] + hh[jj + 1] * (gy - jj)[:, None]; hF = A_[:, ii] * (1 - (gx - ii)) + A_[:, ii + 1] * (gx - ii)
FO[:] = np.clip(srgb(base_col(hF, np.ones(hF.shape, int))) * 255 + 0.5, 0, 255).astype(np.uint8); del A_, hF
SU = np.zeros((NTZ * RZ, NTX * RX, 3), np.uint8); SU[..., 2] = 128
LU = np.zeros((NTZ * RL + 8, NTX * RL + 8), np.float32); AF = np.zeros_like(LU); AO = np.zeros_like(LU)   # lampioni; alberi: quanto sono fitti, quanto sono chiari
ALV = 2   # versione di alberi.bin (js/lontano.js): 2 = 16 specie
# raggio e tinta (0 leccio, 1 olivo) delle specie di js/alberi.js: latifoglia pino palma cipresso, leccio arbusto olivo oleandro, platano pero cedro magnolia, marittimo nana quercia macchia
CHIOMA = dict(enumerate([(2.6, 0.45), (4.0, 0.25), (1.9, 0.4), (1.5, 0.0), (3.0, 0.0), (0.95, 0.25), (2.0, 1.0), (1.2, 0.35), (4.1, 0.6), (1.5, 0.35), (3.6, 0.2), (2.8, 0.0), (2.7, 0.2), (1.0, 0.4), (3.1, 0.35), (1.7, 0.15)]))

# ---------------------------------------------------------------- sezioni
RING, EDGE, BLD, ROOFV, ROOFI, PIER, LAMP, BRP, BRI = [], [], [], [], [], [], [], [], []
ALB, ALBN = [], []
PIX = (np.arange(512) + 0.5) * T / 512


# complessi su più livelli (chiave cx, js/complesso.js): solai, fasce, muri, terrapieni e gradinate diventano triangoli a tinta
# unita. Tinte in sRGB come COL di js/complesso.js; l'ultimo byte dice se la tinta è la media di una trama (1 asfalto, 2 cemento, 3 lastre)
CXP, CXC = [], []
CXT = dict(cemento=0xc2beb4, pietra=0xa69c8a, parapetto=0xbdb9ae, scala=0xb5b0a5, erba=0x6f8a45, tetto=0xb0aca2, fascia=0xcac5b9, terra=0x7c7a55)


def complesso(cx, ti, tj):
    import shapely   # solo qui: chi ha steso il complesso (tools/complessi.py) ce l'ha
    def tri(a, b, c, col, tr=0): CXP.extend((*a, *b, *c)); CXC.append((ti, tj, col >> 16 & 255, col >> 8 & 255, col & 255, tr))
    def quad(a, b, c, d, col): tri(a, b, c, col); tri(a, c, d, col)
    def piano(r, y, col, tr=0):
        P = shapely.set_precision(shapely.Polygon(list(zip(r[::2], r[1::2]))).buffer(0), 0.05).simplify(0.05)   # via i punti ripetuti
        for t in (t for g in shapely.get_parts(P) if g.area > 0.5 for t in shapely.constrained_delaunay_triangles(g).geoms):
            a, b, c = t.exterior.coords[:3]
            if (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0: b, c = c, b
            tri(*((q[0], y(*q), q[1]) for q in (a, b, c)), col, tr)
    ox, oz = X0 + ti * T, Z0 + tj * T
    for k, _g, _sp, a, b, c, r in cx['p']:
        if k != 'niente': piano(r, lambda x, z: a * (x - ox) + b * (z - oz) + c, CXT.get(k, CXT['tetto']), dict(asfalto=1, cemento=2, pave=3).get(k, 0))
    for ax, az, bx, bz, ya, yb, la, lb in cx['e']: quad((ax, la, az), (bx, lb, bz), (bx, yb, bz), (ax, ya, az), CXT['fascia'])
    for k, ax, az, bx, bz, a0, b0, a1, b1, *_ in cx['w']: quad((ax, a0, az), (bx, b0, bz), (bx, b1, bz), (ax, a1, az), CXT.get(k, CXT['cemento']))
    for b in cx['b']:
        if b[0] == 'terrapieno': quad(b[1:4], b[4:7], b[7:10], b[10:13], CXT['terra']); continue
        _k, x, z, a, ls, lt, y, h, verde, col = b; fx, fz = math.sin(a), math.cos(a); col = int(col)
        q = [(x + fx * u - fz * v, z + fz * u + fx * v) for u, v in ((-ls / 2, -lt / 2), (ls / 2, -lt / 2), (ls / 2, lt / 2), (-ls / 2, lt / 2))]; h = h + (verde or 0)
        for e in range(4): (x0, z0), (x1, z1) = q[e], q[(e + 1) % 4]; quad((x0, y, z0), (x1, y, z1), (x1, y + h, z1), (x0, y + h, z0), col)
        quad(*((u, y + h, v) for u, v in q), CXT['erba'] if verde else col)
    for ax, az, bx, bz, y0, y1, w, *_ in cx['s']:
        L = math.hypot(bx - ax, bz - az) or 1; nx, nz = -(bz - az) / L * w / 2, (bx - ax) / L * w / 2
        quad((ax + nx, y0, az + nz), (bx + nx, y1, bz + nz), (bx - nx, y1, bz - nz), (ax - nx, y0, az - nz), CXT['scala'])
    for col, y, _da, r, _pali in cx['t']: piano(r, lambda x, z: y, int(col))


def ground(h, x, z):
    i = min(C - 1, max(0, int(x // GS))); j = min(C - 1, max(0, int(z // GS))); fi = min(1, max(0, x / GS - i)); fj = min(1, max(0, z / GS - j))
    a, b, c, d = h[j, i], h[j, i + 1], h[j + 1, i], h[j + 1, i + 1]
    return a + (b - a) * fi + (c - a) * fj if fi + fj <= 1 else d + (c - d) * (1 - fi) + (b - d) * (1 - fj)


def vie(d):
    """carreggiate dell'autostrada e gallerie con l'imbocco (js/world.js clearWays): lì gli alberi non ci sono"""
    L = []
    for r in d.get('rd') or []:
        if r[1] == 10: p = r[4]; L += [(p[q], p[q + 1], p[q + 2], p[q + 3], r[2] + 1.7) for q in range(0, len(p) - 3, 2)]
    return L


def libero(L, x, z):
    for ax, az, bx, bz, w in L:
        dx, dz = bx - ax, bz - az; u = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz or 1)))
        if (x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2 < w * w: return False
    return True


# macchia di luce di un lampione (js/daynight.js spotTexture), sommata a 10 m per pixel
SP = [(0, 1.0), (0.25, 0x9a / 255), (0.55, 0x3a / 255), (0.8, 0x10 / 255), (1.0, 0.0)]
def kern(R):
    m = 40; q = (np.arange(m) + 0.5) / m * 2 - 1; xx, zz = np.meshgrid(q, q); r = np.hypot(xx, zz)
    v = np.interp(r, [s[0] for s in SP], [s[1] for s in SP]);   # valori dello schermo, come li somma il gioco
    return xx.ravel() * R, zz.ravel() * R, v.ravel() * (2 * R / m) ** 2
# lampade di ogni tipo di lampione, come LAMPADE in js/arredo.js: raggio, forza, altezza, sbalzo sul davanti; 'ca' = appesa al cavo
KERN = {k: [(kern(r), f, y, s) for r, f, y, s in v] for k, v in {0: [(11, 0.8, 6.25, 1.3)], 30: [(19, 0.9, 8.1, 0)], 60: [(12, 0.75, 7.05, 0.68), (6, 0.45, 4.4, -0.5)], 61: [(9, 0.6, 5.3, 0.66), (9, 0.6, 5.3, -0.66)], 62: [(15, 0.8, 8.95, 0.8)],
        63: [(7.5, 0.65, 3.7, 0)], 64: [(9, 0.75, 3.6, 0)], 65: [(7, 0.6, 3.65, 0.62)], 89: [(7, 0.65, 3.95, 0.32)], 'ca': [(12, 0.85, 0, 0)]}.items()}

# tinte della pavimentazione lontana (js/world.js, PAVL): materiale di js/suoli.js -> 0 porfido ad archi, 0,5 ardesia, 0,625 asfalto e ciottoli, 0,75 pietra grigia, 0,875 piastrelle arancioni e ocra, 1 autobloccanti rossi e porfido
LIVM = {5: 0, 6: .5, 7: .625, 8: .625, 9: .625, 11: .625, 1: .875, 10: .875, 3: 1, 4: 1, 13: 1, 14: 1, 17: 1}
for ti, tj, _n, _s in meta['tiles']:
    d = json.load(open(os.path.join(D, 't', f'{ti}_{tj}.json'))); ox, oz = d['ox'], d['oz']
    h = np.array(d['h'], np.float32).reshape(N, N) / 20; lc = np.frombuffer(d['lc'].encode(), np.uint8).reshape(N, N).astype(int) - 48
    # superfici: medie dei png dei riquadri; prato e sterrato pesati solo fuori dalle carreggiate, il lastricato solo dentro
    sp = np.asarray(Image.open(os.path.join(D, 't', f'{ti}_{tj}.png')).convert('RGB'), np.float32) / 255
    b_ = sp[..., 2]; r_ = np.maximum(sst(0.44, 0.56, sp[..., 0]), sst(0.44, 0.56, sp[..., 1])); di = 1 - sst(0.06, 0.27, b_); gr = sst(0.81, 0.925, b_)
    pol = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((RX, RZ), Image.BOX))
    wr = pol(r_); st = pol(di * r_) / np.maximum(wr, 1e-3); ter = pol((gr - di) * (1 - r_)) / np.maximum(1 - wr, 1e-3)
    B = np.where(wr > 0.5, np.where(st > 0.5, 0, 0.5), 0.5 + 0.5 * ter); P_ = pol(sp[..., 1])
    B = np.where((P_ > .3) & (wr > .5) & (st <= .5), .75, B); su = d.get('su')
    if su and 'mt' in su:   # (gt62) sotto la pavimentazione B dice la tinta (LIVM, la stessa scala di js/world.js): in ogni pixel il materiale di tools/suoli.py che ne copre di più
        ma = np.array([LIVM.get(q[0], .75) for q in su['mt'][0]], np.float32)[np.repeat(su['mt'][1][::2], su['mt'][1][1::2])].reshape(256, 256)
        pv = np.asarray(Image.fromarray(sp[..., 1]).resize((256, 256), Image.BOX)) > .5; lv = np.unique(ma[pv]) if pv.any() else np.array([.75])
        mm = lv[np.argmax([pol((pv & (ma == v)).astype(np.float32)) for v in lv], 0)]; B = np.where((pol(pv.astype(np.float32)) > .3) & (wr > .5) & (st <= .5), mm, B)
        nt = (su.get('no') or {}).get('trees')
        if nt: nt = {(q[0], q[1]) for q in nt}; d['trees'] = [t for t in d['trees'] if (round(t[0], 2), round(t[1], 2)) not in nt]
    elif any(s_[0] == 1 for s_ in d.get('sw') or []):   # marciapiedi vecchi a piastrelle arancioni (js/world.js buildSidewalks): 1 sotto la pavimentazione
        om = Image.new('L', (400, 400), 0); do = ImageDraw.Draw(om)
        for kd, w_, pts in d['sw']:
            if kd != 1: continue
            for q in range(0, len(pts) - 3, 2):
                ax, az, bx, bz = pts[q:q + 4]; L = math.hypot(bx - ax, bz - az) or 1; nx, nz = -(bz - az) / L * w_, (bx - ax) / L * w_
                do.polygon([((x - ox) * 2, (z - oz) * 2) for x, z in ((ax, az), (bx, bz), (bx + nx, bz + nz), (ax + nx, az + nz))], fill=255)
        om = pol(np.asarray(om, np.float32) / 255); B = np.where(om > 0.3, .875, B); P_ = np.maximum(P_, om)
    o = np.stack([np.round(pol(sp[..., 0]) * 20) / 20, np.round(P_ * 20) / 20, np.round(B * 8) / 8], -1)
    # colore di base e torrenti
    c = bil(base_col(h, lc), 90, 90); rv = d.get('rv') or []; wa = d.get('wa') or []
    if rv or wa:
        wm = Image.new('L', (180, 180), 0); dw = ImageDraw.Draw(wm); k = 180 / T
        for q in range(0, len(rv) - 8, 9): dw.polygon([((rv[q + e] - ox) * k, (rv[q + e + 2] - oz) * k) for e in (0, 3, 6)], fill=255)
        for _hq, _p, tri in wa:
            for q in range(0, len(tri) - 5, 6): dw.polygon([((tri[q + e] - ox) * k, (tri[q + e + 1] - oz) * k) for e in (0, 2, 4)], fill=255)
        w = np.clip(np.asarray(wm.resize((90, 90), Image.BOX), np.float32)[..., None] / 255 * 1.7, 0, 1); c = c * (1 - w) + ACQUA * w
        w = np.asarray(wm.resize((RX, RZ), Image.BOX), np.float32)[..., None] / 255; ACQ = w[..., 0]
        o[..., 2] = np.where(ACQ > 0.15, 0.5, o[..., 2])   # il torrente non finisce sotto il prato
    fe = [e for e in d.get('dec') or [] if e[0] == 3 and not (len(e) > 6 and e[6])]   # ferrovia: la massicciata si vede anche da lontano
    if fe:
        wm = Image.new('L', (400, 400), 0); dw = ImageDraw.Draw(wm)
        for e in fe: dw.line([((x - ox) * 2, (z - oz) * 2) for x, z in zip(e[5][::2], e[5][1::2])], fill=255, width=max(1, round(e[1] * 2)))
        im = lambda *n: np.clip(np.asarray(wm.resize(n, Image.BOX), np.float32)[..., None] / 255 * 1.4, 0, 1); w = im(90, 90); c = c * (1 - w) + FERRO * w
        w = im(RX, RZ); o = np.round((o * (1 - w) + np.array([0, 0, 0.5], np.float32) * w) * 40) / 40
    SU[tj * RZ:(tj + 1) * RZ, ti * RX:(ti + 1) * RX] = (o * 255 + 0.5).astype(np.uint8)
    c = c.reshape(RB, 3, RB, 3, 3).mean((1, 3))
    FO[tj * RB:(tj + 1) * RB, ti * RB:(ti + 1) * RB] = np.clip(srgb(c) * 255 + 0.5, 0, 255).astype(np.uint8)
    # palazzi: pianta e altezze come le disegna il riquadro (js/world.js buildBuildings)
    for b in d['b']:
        r = b['r']; n = len(r) // 2
        if n < 3: continue
        xs, zs = r[::2], r[1::2]; rvb = b['rv']; x0, z0 = min(xs + rvb[::5]), min(zs + rvb[2::5]); W = max(max(xs + rvb[::5]) - x0, max(zs + rvb[2::5]) - z0, 1.0)
        ar = sum(xs[q] * zs[(q + 1) % n] - xs[(q + 1) % n] * zs[q] for q in range(n)); sg = 1 if ar > 0 else -1; pz = b.get('pz')
        for q in range(n):
            xa, za, xb, zb = xs[q], zs[q], xs[(q + 1) % n], zs[(q + 1) % n]; L = math.hypot(xb - xa, zb - za) or 1; nx, nz = sg * (zb - za) / L * 0.6, -sg * (xb - xa) / L * 0.6
            ge = pz[1] if pz else max(b['y0'], (ground(h, xa + nx - ox, za + nz - oz) + ground(h, xb + nx - ox, zb + nz - oz)) / 2)
            e = b['ed'][q] if q < len(b['ed']) else [0]; pcl = pz[2][q] if pz and q < len(pz[2]) else (1 if pz else -1)
            RING.append((round((xa - x0) / W * 255), round((za - z0) / W * 255)))
            EDGE.append((int(np.clip(round((ge - b['y0']) * 10) + 40, 0, 255)), (int(e[0]) & 7) | (8 if pcl == 2 else 0) | (16 if pcl == 0 else 0)))
        V, I = {}, []
        for q in range(0, len(rvb), 5):
            p = (rvb[q], rvb[q + 1], rvb[q + 2]); I.append(V.setdefault(p, len(V)))
        assert len(V) < 256
        for k in range(0, len(I), 3):   # faccia in su
            a, b2, c2 = (list(V)[I[k + e]] for e in range(3))
            if (b2[2] - a[2]) * (c2[0] - a[0]) - (b2[0] - a[0]) * (c2[2] - a[2]) < 0: I[k + 1], I[k + 2] = I[k + 2], I[k + 1]
        yt = 0.05 if b['rk'] == 0 and b['k'] != 'serra' else 0
        for x, y, z in V: ROOFV.append((round((x - x0) / W * 255), int(np.clip(round((y + yt - b['y1'] + 0.1) * 20), 0, 255)), round((z - z0) / W * 255)))
        ROOFI += I
        seed = int((''.join(ch for ch in str(b['id']) if ch.isdigit())[-5:] or '7')) or 7
        fl = (1 if b['rk'] == 0 else 0) | (2 if b['k'] == 'serra' else 0) | (4 if pz else 0)
        BLD.append((x0, z0, W, b['y0'], b['y1'], b['fh'], binascii.crc32(str(b['id']).encode()), b['c'], b['g'], b['s'], b['rc'], ti, tj, n, len(V), len(I) // 3, b['u'], fl, b['sd'] if 'sd' in b else seed % 211))   # (gt62) sd: stile della facciata
    # ponti: impalcati e piloni; moli
    for br in d['br']:
        p = br['p']; m = len(p) // 3; sl = br.get('sl') or br.get('sp') or 0.9; rail = br['hw'] == 'rail'
        if m < 2: continue
        BRI.append((ti, tj, m, 0, (1 if rail else 0) | (2 if br.get('cm') else 0), len(br['pl']) // 3, br['w'], sl)); BRP += p; BRP += br['pl']
    for kind, _ring, tri in d.get('pi') or []: PIER.append((ti, tj, 0 if kind == 'pier' else 1, _ring, tri))
    if d.get('cx'): complesso(d['cx'], ti, tj)
    # lampioni
    PL = [p for p in d['props'] if p[3] in KERN]
    for xa, za, ya, xb, zb, yb, fr, fz in d.get('ca') or []:   # lampade appese ai cavi (tools/arredo.py)
        for f in fz: x, z = xa + (xb - xa) * f, za + (zb - za) * f; PL.append((x, z, ya + (yb - ya) * f - 4 * fr * f * (1 - f) - 0.5 - float(ground(h, x - ox, z - oz)), 'ca'))
    for px_, pz_, a, kd in PL:
        for (kx, kz, kv), kk, hy, s in KERN[kd]:
            x, z = (px_, pz_) if kd == 'ca' else (px_ + math.sin(a) * s, pz_ + math.cos(a) * s); hy = a if kd == 'ca' else hy
            u = ((x + kx - X0) * RL / T).astype(int); v = ((z + kz - Z0) * RL / T).astype(int); np.add.at(LU, (v.clip(0, LU.shape[0] - 1), u.clip(0, LU.shape[1] - 1)), kv * kk * (RL / T) ** 2)
            LAMP.append((x, float(ground(h, x - ox, z - oz)) + hy, z, 1.0))
    # alberi: riquadro per riquadro, x e z in 255esimi di riquadro, specie (4 bit) e scala (4 bit, da 0,4 a 1,9)
    V = vie(d); q = 0; tr = d['trees']
    tr = [t[:4] for t in tr if not V or libero(V, t[0], t[1])]
    if tr:
        A = np.array(tr, np.float32); u = ((A[:, 0] - X0) * RL / T).astype(int).clip(0, NTX * RL - 1); v = ((A[:, 1] - Z0) * RL / T).astype(int).clip(0, NTZ * RL - 1)
        ch = np.array([CHIOMA.get(int(t), (2, 0.3)) for t in A[:, 2]]); ar = 3.14 * (ch[:, 0] * A[:, 3]) ** 2 / (T / RL) ** 2; np.add.at(AF, (v, u), ar); np.add.at(AO, (v, u), ar * ch[:, 1])
    for x, z, ty, s in tr: ALB.append((int(np.clip((x - ox) / T * 256, 0, 255)), int(np.clip((z - oz) / T * 256, 0, 255)), (int(ty) & 15) << 4 | int(np.clip(round((s - 0.4) / 0.1), 0, 15))))
    ALBN.append(len(tr))
print('riquadri letti', round(time.time() - t0, 1), 's')

# ---------------------------------------------------------------- scrittura
Image.fromarray(SU).save(os.path.join(D, 'suolo.webp'), lossless=True, method=6)
Image.fromarray(FO).save(os.path.join(D, 'fondo.jpg'), quality=90, subsampling=0, optimize=True)
def sfuma(a): a = np.pad(a, 1, mode='edge'); return sum(a[1 + j:a.shape[0] - 1 + j, 1 + i:a.shape[1] - 1 + i] * (4 >> (abs(i) + abs(j))) for i in (-1, 0, 1) for j in (-1, 0, 1)) / 16
def rado(a): h_, w_ = a.shape; a = sfuma(a.reshape(h_ // 2, 2, w_ // 2, 2).mean((1, 3))); return np.repeat(np.repeat(a, 2, 0), 2, 1)   # a 20 m e sfumati: un albero vale anche per i pixel accanto
AF, AO = rado(AF), rado(AO)
L3 = np.stack([np.clip(LU, 0, 1), np.clip(AF / 2, 0, 1), np.where(AF > 1e-3, AO / np.maximum(AF, 1e-3), 0)], -1)[:NTZ * RL, :NTX * RL]
L3[..., 1:] = np.round(L3[..., 1:] * 16) / 16
Image.fromarray((L3 * 255 + 0.5).astype(np.uint8)).save(os.path.join(D, 'luci.png'), optimize=True)
ALBN = np.array(ALBN, '<u2'); a = np.array(ALB, np.uint8).reshape(-1, 3)
comprimi.scrivi(os.path.join(D, 'alberi.bin'), struct.pack('<II', ALV, len(ALBN)) + ALBN.tobytes() + b''.join(a[:, k].tobytes() for k in range(3)))
SEZ, buf = {}, bytearray()


def sez(k, a, dt):
    global buf
    a = np.asarray(a, dt).ravel(); buf += b'\0' * (-len(buf) % 4); SEZ[k] = [dt, len(buf), int(a.size)]; buf += a.tobytes()


B = list(zip(*BLD))
sez('crc', CRC, '<u4'); sez('h', Hf, '<i2')
sez('bf', np.array(B[:6], np.float32).T, '<f4')                                                   # x0 z0 lato y0 y1 fh
sez('bid', B[6], '<u4'); sez('bc', np.array(B[7:11], np.uint32).T, '<u4')                          # id; muro, piano terra, persiane, tetto
sez('bn', np.array(B[11:19], np.int32).T, 'u1')                                                   # i j lati vertici triangoli finestre segni seme
sez('ring', RING, 'u1'); sez('edge', EDGE, 'u1'); sez('rv', ROOFV, 'u1'); sez('ri', ROOFI, 'u1')
sez('brn', [b_[:6] for b_ in BRI], '<u2'); sez('brf', [b_[6:] for b_ in BRI], '<f4'); sez('brp', BRP, '<f4')
sez('pin', [(p[0], p[1], p[2], len(p[3]), len(p[4]), 0) for p in PIER], '<u2'); sez('pip', [v for p in PIER for v in p[3] + p[4]], '<f4')
sez('cxp', CXP, '<f4'); sez('cxc', CXC, 'u1')
sez('lam', LAMP, '<f4')
H = dict(v=VERS, mondo=meta.get('mondo'), step=F['step'], nx=F['nx'], nz=F['nz'], palazzi=len(BLD), alberi=len(a), sez=SEZ,
         file={f: binascii.crc32(comprimi.leggi(os.path.join(D, f))) for f in FILES[1:]})
hd = json.dumps(H, separators=(',', ':')).encode(); hd += b' ' * (-(len(hd) + 4) % 4)
comprimi.scrivi(os.path.join(D, 'lontano.bin'), struct.pack('<I', len(hd)) + hd + bytes(buf))
print('palazzi', len(BLD), 'lati', len(EDGE), 'vertici dei tetti', len(ROOFV), 'triangoli', len(ROOFI) // 3, 'ponti', len(BRI), 'moli', len(PIER), 'triangoli dei complessi', len(CXC), 'lampioni', len(LAMP), 'alberi', len(a))
for f in FILES: print(f, round(os.path.getsize(os.path.join(D, f)) / 1e6, 2), 'MB')
print({k: v[2] for k, v in SEZ.items()}, round(time.time() - t0, 1), 's')
