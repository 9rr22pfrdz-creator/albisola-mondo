#!/usr/bin/env python3
"""Immagini della mappa ricavate dai riquadri del gioco (data/t), così strade, palazzi, mare e fiumi stanno
esattamente dove li costruisce il gioco.

Scrive:
  data/map/c_I_J.jpg   pezzi da 1600 m (800 px, 2 m per pixel) per la minimappa e la mappa grande da vicino
  data/map/all.jpg     tutta l'area a 8 m per pixel, per la mappa grande da lontano e mentre i pezzi arrivano
  data/map/map.json    misure dei pezzi e punti d'interesse (farmacie, distributori)
  data/world.jpg       colori del terreno lontano (stessi colori del gioco), stirata sul quadrato 4096 come vuole
                       la UV del terreno lontano (js/world.js)

Ogni riquadro (200 m) è disegnato a 1 m per pixel e poi ridotto a 2 m: terreno colorato con il rilievo, mare
per profondità, prati, sterrati, pavimentazioni e asfalto dalla mappa delle superfici (data/t/I_J.png),
fiumi, vasche, moli e palazzi. Dove non c'è un riquadro decide il rilievo lontano (data/far.json): mare o bosco.
Solo numpy e pillow. Uso: python3 tools/mappa.py
"""
import json, os, time
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data')
meta = json.load(open(os.path.join(D, 'meta.json')))
X0, Z0, T, NTX, NTZ, GS = meta['x0'], meta['z0'], meta['tile'], meta['ntx'], meta['ntz'], meta['gs']
MPP = 2.0                      # metri per pixel della mappa
PX = int(T / MPP)              # pixel per riquadro nella mappa (100)
SS = 2                         # disegno a 1 m per pixel, poi riduco
TP = PX * SS                   # pixel per riquadro nel disegno (200)
CH = 8                         # riquadri per lato di un pezzo (1600 m)
W, H = NTX * PX, NTZ * PX

# tavolozze: mappa (scura e leggibile) e terreno lontano (i colori del gioco)
LC_GAME = np.array([[178, 170, 150], [74, 96, 54], [116, 120, 74], [140, 134, 86], [214, 198, 158], [140, 136, 128],
                    [152, 130, 98], [196, 196, 186], [170, 160, 140], [122, 136, 78]], np.float32)
PAL = {
    'map': dict(lc=LC_GAME * 0.42, sea=(26, 58, 88), shallow=(44, 86, 116), grass=(38, 54, 30), dirt=(78, 70, 56),
                pave=(124, 122, 114), asph=(198, 198, 192), water=(42, 96, 134), bld=(150, 140, 127), bldE=(104, 97, 88)),
    'game': dict(lc=LC_GAME, sea=(36, 78, 108), shallow=(46, 94, 128), grass=(96, 130, 64), dirt=(160, 140, 105),
                 pave=(196, 188, 174), asph=(92, 94, 98), water=(70, 120, 130), bld=None, bldE=None),
}


def shade_of(h, s):
    """ombreggiatura del rilievo (luce da nord-ovest), come il vecchio costruttore"""
    gz, gx = np.gradient(h, s)
    return np.clip(1.0 - (gx * -0.6 + gz * -0.6) * 0.5, 0.65, 1.25)


def bilerp(a, gy, gx):
    """interpolazione bilineare di a (ny, nx[, c]) nei punti di griglia gy, gx (array 2D)"""
    ny, nx = a.shape[:2]
    gx = np.clip(gx, 0, nx - 1.001); gy = np.clip(gy, 0, ny - 1.001)
    i0 = gx.astype(np.int32); j0 = gy.astype(np.int32); fx = gx - i0; fy = gy - j0
    if a.ndim == 3: fx = fx[..., None]; fy = fy[..., None]
    return (a[j0, i0] * (1 - fx) * (1 - fy) + a[j0, i0 + 1] * fx * (1 - fy)
            + a[j0 + 1, i0] * (1 - fx) * fy + a[j0 + 1, i0 + 1] * fx * fy)


def mix(c, col, f):
    f = f[..., None]
    return c * (1 - f) + np.array(col, np.float32) * f


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def sea_col(P, h):
    """mare: più scuro dove è profondo"""
    f = np.clip(-h / 12.0, 0, 1)[..., None]
    return np.array(P['shallow'], np.float32) * (1 - f) + np.array(P['sea'], np.float32) * f


t0 = time.time()
# ---------------------------------------------------------------- fondo: rilievo lontano (20 m) per tutta l'area
F = json.load(open(os.path.join(D, 'far.json')))
Hf = np.array(F['h'], np.float32).reshape(F['nz'], F['nx']) / 10.0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
gyF = ((yy + 0.5) * MPP) / F['step']; gxF = ((xx + 0.5) * MPP) / F['step']
hF = bilerp(Hf, gyF, gxF); shF = bilerp(shade_of(Hf, F['step']), gyF, gxF)
OUT = {}
for name, P in PAL.items():
    land = np.empty((H, W, 3), np.float32); land[:] = P['lc'][1]; land *= shF[..., None]
    sea = sea_col(P, hF)
    OUT[name] = np.clip(np.where((hF < 0)[..., None], sea, land), 0, 255).astype(np.uint8)
del yy, xx, gyF, gxF, hF, shF, land, sea
print('fondo', round(time.time() - t0, 1), 's')

# ---------------------------------------------------------------- riquadri
py, px = np.mgrid[0:TP, 0:TP].astype(np.float32)
gyT = (py + 0.5) * (T / TP) / GS; gxT = (px + 0.5) * (T / TP) / GS   # pixel -> griglia 2,5 m
k = TP / T                                                              # pixel per metro nel disegno
n_t = 0
POI = dict(farmacia=[], benzina=[])


def inside(r, x, z):
    c = False; n = len(r) // 2
    for i in range(n):
        xa, za, xb, zb = r[2 * i], r[2 * i + 1], r[2 * ((i + 1) % n)], r[2 * ((i + 1) % n) + 1]
        if (za > z) != (zb > z) and x < (xb - xa) * (z - za) / (zb - za) + xa: c = not c
    return c


def shops_of(b, kind):
    """le porte dei negozi di un tipo: sul lato del palazzo, 1,5 m fuori"""
    r = b['r']; n = len(r) // 2; out = []
    for q, e in enumerate(b.get('ed') or []):
        if len(e) <= 3 or not e[3] or q >= n: continue
        xa, za, xb, zb = r[2 * q], r[2 * q + 1], r[2 * ((q + 1) % n)], r[2 * ((q + 1) % n) + 1]
        L = max(1e-6, ((xb - xa) ** 2 + (zb - za) ** 2) ** 0.5); nx, nz = (zb - za) / L, -(xb - xa) / L
        for sh in e[3]:
            if str(sh[3]).replace('!', '') != kind: continue
            f = max(0.1, min(0.9, float(sh[1] or 0.5))); x, z = xa + (xb - xa) * f, za + (zb - za) * f
            if inside(r, x + nx * 0.5, z + nz * 0.5): nx, nz = -nx, -nz
            out.append((round(x + nx * 1.5, 1), round(z + nz * 1.5, 1)))
    return out


# (gt60) un palazzo sta scritto in un solo riquadro ma può sporgere nei vicini: lì si disegna lo stesso, se no la mappa lo taglia sul bordo
SPORGE = {}
for ti, tj, _nb, _sea in meta['tiles']:
    fj = os.path.join(D, 't', f'{ti}_{tj}.json')
    if not os.path.exists(fj): continue
    d = json.load(open(fj))
    for b in d.get('b') or []:
        r = b['r']; i0, i1 = (int((f(r[::2]) - X0) // T) for f in (min, max)); j0, j1 = (int((f(r[1::2]) - Z0) // T) for f in (min, max))
        for i in range(i0, i1 + 1):
            for j in range(j0, j1 + 1):
                if (i, j) != (ti, tj): SPORGE.setdefault((i, j), []).append(b)


for ti, tj, _nb, _sea in meta['tiles']:
    fj = os.path.join(D, 't', f'{ti}_{tj}.json')
    if not os.path.exists(fj): continue
    d = json.load(open(fj)); n = int(round(len(d['h']) ** 0.5)); ox, oz = d['ox'], d['oz']
    # punti d'interesse per la mappa e il navigatore (due vetrine vicine della stessa farmacia contano una volta)
    for b in d.get('b') or []:
        for x, z in shops_of(b, 'pharmacy'):
            if all((x - q[0]) ** 2 + (z - q[1]) ** 2 > 40 ** 2 for q in POI['farmacia']): POI['farmacia'].append((x, z))
    for f in d.get('fu') or []:
        if all((f[0] - q[0]) ** 2 + (f[1] - q[1]) ** 2 > 40 ** 2 for q in POI['benzina']): POI['benzina'].append((round(f[0], 1), round(f[1], 1)))
    h = np.array(d['h'], np.float32).reshape(n, n) / 20.0
    lc = (np.frombuffer(d['lc'].encode(), np.uint8).reshape(n, n) - 48).clip(0, 9)
    hp = bilerp(h, gyT, gxT); sh = bilerp(shade_of(h, GS), gyT, gxT)
    sp = np.array(Image.open(os.path.join(D, 't', f'{ti}_{tj}.png')).convert('RGB'))
    # prati e sterrati (B) non arrivano all'ultimo pixel del bordo: lo copio dall'interno, se no resta una riga sul bordo
    b_ = sp[..., 2]; b_[:3] = b_[3]; b_[-3:] = b_[-4]; b_[:, :3] = b_[:, 3:4]; b_[:, -3:] = b_[:, -4:-3]
    sp = np.asarray(Image.fromarray(sp).resize((TP, TP), Image.BOX), np.float32) / 255.0
    a = sstep(0.44, 0.56, sp[..., 0]); p = sstep(0.44, 0.56, sp[..., 1])
    gr = sstep(0.81, 0.925, sp[..., 2]); di = 1 - sstep(0.06, 0.27, sp[..., 2])
    # acque (fiumi, vasche), moli e palazzi come maschere disegnate a 1 m
    def P2(x, z): return ((x - ox) * k, (z - oz) * k)
    wm = Image.new('L', (TP, TP), 0); dw = ImageDraw.Draw(wm)
    rv = d.get('rv') or []
    for q in range(0, len(rv) - 8, 9): dw.polygon([P2(rv[q], rv[q + 2]), P2(rv[q + 3], rv[q + 5]), P2(rv[q + 6], rv[q + 8])], fill=255)
    for _hq, _pool, tri in d.get('wa') or []:
        for q in range(0, len(tri) - 5, 6): dw.polygon([P2(tri[q], tri[q + 1]), P2(tri[q + 2], tri[q + 3]), P2(tri[q + 4], tri[q + 5])], fill=255)
    pm = Image.new('L', (TP, TP), 0); dp = ImageDraw.Draw(pm)
    for _kind, ring, _tri in d.get('pi') or []:
        if len(ring) >= 6: dp.polygon([P2(ring[q], ring[q + 1]) for q in range(0, len(ring) - 1, 2)], fill=255)
    if d.get('cx'):   # (gt60) solai dei complessi su più livelli: sulla mappa si vede quello di sopra (piazza o parcheggio), sotto i tetti
        so = Image.new('L', (TP, TP), 0); ds = ImageDraw.Draw(so)
        for k_, gente, _sp, _a, _b, _c, r in sorted(d['cx']['p'], key=lambda q: q[5]):
            ds.polygon([P2(r[q], r[q + 1]) for q in range(0, len(r) - 1, 2)], fill=0 if k_ in ('erba', 'tetto') else 1 if gente else 2)
        so = np.asarray(so); a = np.where(so == 2, 1, np.where(so == 1, 0, a)); p = np.where(so == 1, 1, np.where(so == 2, 0, p))
    bm = Image.new('L', (TP, TP), 0); db = ImageDraw.Draw(bm)
    bc = Image.new('RGB', (TP, TP), 0); dbc = ImageDraw.Draw(bc)
    for b in (d.get('b') or []) + SPORGE.get((ti, tj), []):
        r = b['r']
        if len(r) < 6 or b.get('sotto'): continue   # sotto: coperto dal solaio di un complesso
        pts = [P2(r[q], r[q + 1]) for q in range(0, len(r) - 1, 2)]
        db.polygon(pts, fill=255); rc = b.get('rc', 0x8c847a); dbc.polygon(pts, fill=((rc >> 16) & 255, (rc >> 8) & 255, rc & 255))
    wmA = np.asarray(wm, np.float32) / 255; pmA = np.asarray(pm, np.float32) / 255; bmA = np.asarray(bm, np.float32) / 255
    bcA = np.asarray(bc, np.float32)
    # bordo dei palazzi (solo mappa): la maschera meno la maschera ristretta di un pixel
    er = np.minimum.reduce([bmA, np.roll(bmA, 1, 0), np.roll(bmA, -1, 0), np.roll(bmA, 1, 1), np.roll(bmA, -1, 1)])
    edge = np.clip(bmA - er, 0, 1)
    for name, P in PAL.items():
        c = P['lc'][lc]                                           # (n, n, 3)
        c = bilerp(c, gyT, gxT) * sh[..., None]
        c = np.where((hp < 0)[..., None], sea_col(P, hp), c)
        c = mix(c, P['dirt'], di * (hp >= 0)); c = mix(c, P['grass'], gr * (hp >= 0)); c = mix(c, P['pave'], p)
        c = mix(c, P['pave'], pmA); c = mix(c, P['asph'], a); c = mix(c, P['water'], wmA)
        if P['bld'] is not None:
            c = mix(c, P['bld'], bmA); c = mix(c, P['bldE'], edge * 0.8)
        else:
            c = c * (1 - bmA[..., None]) + bcA * bmA[..., None]
        im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).resize((PX, PX), Image.BOX)
        OUT[name][tj * PX:(tj + 1) * PX, ti * PX:(ti + 1) * PX] = np.asarray(im)
    n_t += 1
    if n_t % 200 == 0: print('riquadri', n_t, round(time.time() - t0, 1), 's')
print('riquadri', n_t, round(time.time() - t0, 1), 's')

# ---------------------------------------------------------------- scrittura
os.makedirs(os.path.join(D, 'map'), exist_ok=True)
M = OUT['map']
CPX = CH * PX
NCX, NCZ = -(-NTX // CH), -(-NTZ // CH)
sea_rgb = np.array(PAL['map']['sea'], np.uint8)
for cj in range(NCZ):
    for ci in range(NCX):
        blk = np.empty((CPX, CPX, 3), np.uint8); blk[:] = sea_rgb
        part = M[cj * CPX:(cj + 1) * CPX, ci * CPX:(ci + 1) * CPX]
        blk[:part.shape[0], :part.shape[1]] = part
        Image.fromarray(blk).save(os.path.join(D, 'map', f'c_{ci}_{cj}.jpg'), quality=84, optimize=True, progressive=True)
Image.fromarray(M).resize((W // 4, H // 4), Image.BOX).save(os.path.join(D, 'map', 'all.jpg'), quality=86, optimize=True)
G = OUT['game']
Image.fromarray(G).resize((4096, 4096), Image.BILINEAR).save(os.path.join(D, 'world.jpg'), quality=88)
json.dump(dict(mpp=MPP, chunk=CH * T, ncx=NCX, ncz=NCZ, all=4 * MPP, poi=POI), open(os.path.join(D, 'map', 'map.json'), 'w'), separators=(',', ':'))
print('farmacie', len(POI['farmacia']), 'distributori', len(POI['benzina']))
print('fatto', NCX, 'x', NCZ, 'pezzi', round(time.time() - t0, 1), 's')
