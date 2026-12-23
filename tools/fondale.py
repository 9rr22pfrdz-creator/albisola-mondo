#!/usr/bin/env python3
"""Mappa del mare per js/mare.js (gt59): data/fondale.webp.

Il fondale vero non c'è nei dati aperti usati qui: si ricava dalla costa del mondo già costruito (le quote dei riquadri,
data/t/*.json, che sott'acqua scendono di 1 m ogni 20 fino a 180 m da riva) e da come è fatta la riva (spiaggia, scoglio,
banchina). La costa va da sud-ovest a nord-est: la mappa è una striscia ruotata lungo la costa, a 4 m per punto.
Un'immagine in grigio con quattro fasce una sopra l'altra, che js/mare.js ricompone nei quattro canali di una trama:
  0 profondità apparente (radice, 0..20 m)          1 distanza con segno da terra, moli e scogliere (-6..58 m)
  2 quanto è esposta al mare aperto (0 = porto)     3 luci della costa di notte
Le misure della striscia (origine, direzione, passo) stanno in data/fondale.json.
Uso: python3 tools/fondale.py   (dopo build_world.py; legge solo data/)
"""
import json, math, os
import numpy as np, cv2
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'data')
meta = json.load(open(os.path.join(D, 'meta.json')))
GS, TILE, X0, Z0 = meta['gs'], meta['tile'], meta['x0'], meta['z0']; C = round(TILE / GS)
NX, NZ = meta['ntx'] * C + 1, meta['ntz'] * C + 1
H = np.full((NZ, NX), np.nan, np.float32); LC = np.full((NZ, NX), 4, np.uint8); PIER = np.zeros((NZ, NX), np.uint8); LUCI = np.zeros((NZ, NX), np.float32)
px = lambda x, z: ((x - X0) / GS, (z - Z0) / GS)
for i, j, *_ in meta['tiles']:
    t = json.load(open(os.path.join(D, 't', f'{i}_{j}.json'))); n = C + 1; s = (slice(j * C, j * C + n), slice(i * C, i * C + n))
    H[s] = np.asarray(t['h'], np.float32).reshape(n, n) / 20; LC[s] = (np.frombuffer(t['lc'].encode(), np.uint8) - 48).reshape(n, n)
    for kind, ring, _ in t['pi']:
        r = np.asarray(ring, np.float64).reshape(-1, 2); q = np.round(np.stack(px(r[:, 0], r[:, 1]), -1) * 16).astype(np.int32)
        cv2.fillPoly(PIER, [q], 1, shift=4)
    for x, z in [(p[0], p[1]) for p in t['props'] if p[3] in (0, 30, 60, 61, 62, 63, 64, 65, 89)] + [((c[0] + c[3]) / 2, (c[1] + c[4]) / 2) for c in t.get('ca') or []]:   # lampioni e lampade appese ai cavi
        a, b = px(x, z); LUCI[min(NZ - 1, int(b)), min(NX - 1, int(a))] += 1.0
    for b in t['b']:   # palazzi: qualche finestra accesa per lato
        r = np.asarray(b['r'], np.float64).reshape(-1, 2); a, c = px(r[:, 0].mean(), r[:, 1].mean())
        if 0 <= a < NX and 0 <= c < NZ: LUCI[int(c), int(a)] += 0.6
manca = np.isnan(H); H[manca] = -9.4   # riquadri che non ci sono: tutti in mare
# mare = acqua collegata al largo (le buche a terra sotto lo zero non contano)
wet = (H < -0.05).astype(np.uint8); nl, lab, st, _ = cv2.connectedComponentsWithStats(wet, connectivity=4)
sea = lab == (1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])))
for k in range(1, nl):   # le darsene separate da una passerella o da un ponte: abbastanza grandi e profonde
    if st[k, cv2.CC_STAT_AREA] * GS * GS > 2500 and H[lab == k].min() < -1.5: sea |= lab == k
free = sea & (PIER == 0)
dt = lambda m: cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE) * GS
coast, dland = dt(sea), dt(~free); dall = dt(free)
sd = np.where(free, dall - GS / 2, -(dland - GS / 2))
H[manca] = -0.4 - np.minimum(coast[manca] * 0.05, 9)
# tipo di riva: sabbia o ciottoli (copertura 4) contro scoglio e banchina, dal punto di terra più vicino
land = ~sea; _, lb = cv2.distanceTransformWithLabels((~land).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
val = np.zeros(lb.max() + 1, np.float32); up = cv2.dilate(np.where(land, H, 0), np.ones((5, 5)))
val[lb[land]] = ((LC[land] == 4) | (up[land] < 1.6)) & (up[land] < 3.0); sand = cv2.GaussianBlur(val[lb], (0, 0), 6)
# profondità che si vede: quella dei riquadri, poi continua a scendere; ripida sotto scogli e banchine; secche parallele alla
# riva sulle spiagge; praterie di posidonia (chiazze scure) fra 4 e 14 m
rng = np.random.default_rng(59)
def noise(s):
    k = max(1, int(s / 4)); a = cv2.GaussianBlur(rng.standard_normal((NZ // k + 2, NX // k + 2)).astype(np.float32), (0, 0), s / k); a = cv2.resize(a, (NX, NZ), interpolation=cv2.INTER_CUBIC); return a / a.std()
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
dep = np.where(sea, np.maximum(-H, 0.05), 0) + np.clip(coast - 180, 0, None) * 0.035
n1, n2, n3 = noise(7), noise(22), noise(3.2)
dep = dep + (1 - sand) * np.clip(coast * 0.22, 0, 3.5) * sea
dep *= 1 - 0.42 * sand * np.exp(-((coast - 34 - 7 * n2) / 9) ** 2) * ss(6, 20, coast)              # secca
dep *= 1 + 0.18 * np.clip(n1, -1.5, 1.5) * ss(8, 30, coast)
posi = ss(0.25, 0.75, n1 * 0.6 + n2 * 0.7 + 0.2 * n3) * ss(35, 70, coast) * (1 - ss(190, 330, coast)); dep = dep + posi * 3.6
rock = (1 - sand) * ss(0.6, 1.2, n3 + 0.5 * n1) * ss(2, 8, coast) * (1 - ss(40, 90, coast)); dep = dep + rock * 2.2   # massi sommersi
dep = cv2.GaussianBlur(np.where(sea, dep, 0).astype(np.float32), (0, 0), 0.9)
# esposizione: quanta parte dell'orizzonte da cui arriva il mare (da est a ovest passando per sud) è libera, a passi di 20 m
k = 8; g = cv2.resize((~free).astype(np.float32), (NX // k + 1, NZ // k + 1), interpolation=cv2.INTER_AREA) > 0.22; gz, gx = g.shape; cell = k * GS
E = np.zeros(g.shape, np.float32); W = 0
jj, ii = np.mgrid[0:gz, 0:gx]
for a in np.arange(0, 180.1, 7.5):   # 0 = est, 90 = sud
    w = 0.35 + math.sin(math.radians(a)) if a < 150 else 0.2; W += w; op = np.ones(g.shape, bool); f = np.zeros(g.shape, np.float32); R = 1500
    for r in np.arange(cell, R, cell):
        x = np.round(ii + math.cos(math.radians(a)) * r / cell).astype(int); z = np.round(jj + math.sin(math.radians(a)) * r / cell).astype(int)
        ins = (x >= 0) & (x < gx) & (z >= 0) & (z < gz); hit = np.zeros(g.shape, bool); hit[ins] = g[z[ins], x[ins]]; op &= ~hit; f[op] = r
    E += w * (f / R) ** 1.5
E = np.clip((E / W - 0.05) / 0.5, 0, 1)
# in acqua il valore dell'acqua vicina, mai quello della terra: media pesata sulle sole celle d'acqua
w = (~g).astype(np.float32); E = cv2.GaussianBlur(E * w, (0, 0), 1.6) / np.maximum(cv2.GaussianBlur(w, (0, 0), 1.6), 1e-3)
M_ = np.float32([[1 / k, 0, (0.5 / k - 0.5)], [0, 1 / k, (0.5 / k - 0.5)]]); E = cv2.warpAffine(E, M_, (NX, NZ), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
L = cv2.GaussianBlur(LUCI, (0, 0), 14) * 14 ** 2 * 6.28 / 40 + cv2.GaussianBlur(LUCI, (0, 0), 40) * 40 ** 2 * 6.28 / 330
L = 1 - np.exp(-L * 1.3)
# striscia ruotata lungo la costa
S, ang, ORG = 4.0, math.radians(-39.9), (-5950.0, 5450.0); ux, uz = math.cos(ang), math.sin(ang); vx, vz = -uz, ux   # u lungo la costa (verso Celle), v verso il largo
WU, WV = 3392, 416
A = np.float32([[S * ux / GS, S * vx / GS, (ORG[0] - X0) / GS], [S * uz / GS, S * vz / GS, (ORG[1] - Z0) / GS]])
warp = lambda m, b: cv2.warpAffine(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.7), A, (WU, WV), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_CONSTANT, borderValue=b)
sd = np.clip(sd, -6, 58)
enc = [np.sqrt(np.clip(warp(dep, 20) / 20, 0, 1)), (warp(sd, 58) + 6) / 64, warp(E, 1), warp(L, 0)]
if os.environ.get('VEDI'): np.save(os.environ['VEDI'], np.stack([warp(sea, 1), *enc]))
out = np.clip(np.concatenate(enc) * 255 + 0.5, 0, 255).astype(np.uint8)
Image.fromarray(out).save(os.path.join(D, 'fondale.webp'), quality=92, method=6)
err = np.abs(np.asarray(Image.open(os.path.join(D, 'fondale.webp')).convert('L')).astype(int) - out)
json.dump({'v': 1, 'w': WU, 'h': WV, 's': S, 'o': ORG, 'u': [round(ux, 6), round(uz, 6)]}, open(os.path.join(D, 'fondale.json'), 'w'), separators=(',', ':'))
print('fondale.webp', os.path.getsize(os.path.join(D, 'fondale.webp')) // 1024, 'kB', out.shape, 'errore medio per fascia', [round(float(e.mean()), 2) for e in np.split(err, 4)], 'massimo', [int(np.percentile(e, 99.9)) for e in np.split(err, 4)])
