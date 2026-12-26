#!/usr/bin/env python3
"""Superfici della mappa di gioco in 3D stilizzato (gt73, js/mappa3d.js), ricavate dagli stessi riquadri del gioco (data/t): niente
fotografie e niente disegnato a mano, quindi spiagge, boschi e banchine stanno dove li costruisce il gioco.

Ogni superficie è un campo di distanza dal suo bordo (positivo dentro, negativo fuori): lo shader lo taglia a zero, così il bordo resta
netto e liscio a ogni ingrandimento con immagini piccole. Regola, uguale per tutte:
  1. maschera a 2,5 m dalle classi del terreno (lc) o dalle superfici dipinte (png), l'acqua presa in prestito dalla terra più vicina;
  2. via macchie e buchi più piccoli del minimo, contorno ammorbidito di pochi metri (toglie i gradini della griglia);
  3. distanza con segno a 1,25 m, tagliata a ± R metri, ridotta alla misura di uscita.

Scrive:
  data/mappa3d_a.webp   5 m per pixel: R mare, G torrenti e laghetti, B spiaggia (solo sabbia e ciottoli veri: niente moli e scogliere)
  data/mappa3d_b.webp   8 m per pixel: R verde (prati, boschi, campi, incolto), G bosco, B campi e terrazze
  data/mappa3d_c.webp   8 m per pixel: R piazzali e piazze, G rilievo ombreggiato (luce da nord-ovest), B bassifondi
  data/mappa3d.json     misure, binari della ferrovia, impronta dei riquadri
Uso: python3 tools/mappa3d.py   (dopo build_world.py e spianate.py; un paio di minuti, solo numpy, pillow e opencv)
     python3 tools/mappa3d.py --prova   dice se i file sono della stessa generazione dei riquadri
"""
import binascii, json, math, os, sys, time
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'data')
VERS = 1
FILES = ('mappa3d_a.webp', 'mappa3d_b.webp', 'mappa3d_c.webp')
R = 12.0            # metri coperti dalla distanza, da una parte e dall'altra del bordo
LIV = 60            # livelli della distanza (0,4 m l'uno: l'interpolazione fra pixel nasconde il resto)
meta = json.load(open(os.path.join(D, 'meta.json')))


def impronta():
    """una sola cifra per tutti i riquadri (json e png)"""
    c = 0
    for i, j, *_ in meta['tiles']:
        for e in ('json', 'png'):
            with open(os.path.join(D, 't', f'{i}_{j}.{e}'), 'rb') as f: c = binascii.crc32(f.read(), c)
    return c


def prova():
    err = []
    try: M = json.load(open(os.path.join(D, 'mappa3d.json')))
    except Exception as e: print('MAPPA 3D: manca data/mappa3d.json', e); sys.exit(1)
    if M['v'] != VERS: err.append(f'versione {M["v"]}, serve la {VERS}')
    if M['mondo'] != meta.get('mondo'): err.append(f'mondo {M["mondo"]}, i riquadri sono del {meta.get("mondo")}')
    if M['riquadri'] != impronta(): err.append('riquadri cambiati dopo la mappa')
    for f in FILES:
        p = os.path.join(D, f)
        if not os.path.exists(p) or binascii.crc32(open(p, 'rb').read()) != M['file'][f]: err.append(f'data/{f} manca o non è quello scritto insieme a mappa3d.json')
    if err: print('MAPPA 3D VECCHIA:\n  ' + '\n  '.join(err) + '\n  rimedio: python3 tools/mappa3d.py'); sys.exit(1)
    print('mappa 3D della stessa generazione dei riquadri')


if '--prova' in sys.argv: prova(); sys.exit(0)

import cv2
from PIL import Image
cv2.setNumThreads(2); t0 = time.time()
GS, T, X0, Z0, NTX, NTZ = meta['gs'], meta['tile'], meta['x0'], meta['z0'], meta['ntx'], meta['ntz']
C = round(T / GS); W, HH = NTX * C, NTZ * C          # celle da 2,5 m
MARE, BOSCO, PRATO, CAMPI, SABBIA, INCOLTO = 255, 1, 2, 3, 4, 9
Hv = np.full((HH + 1, W + 1), -9.4, np.float32); LC = np.full((HH + 1, W + 1), MARE, np.uint8)     # ai vertici della griglia; dove non c'è riquadro è mare
SP = np.zeros((HH, W, 3), np.uint8); ACQ = np.zeros((HH, W), np.uint8); MOLI = np.zeros((HH, W), np.uint8); BIN = []
px = lambda q: np.round((np.asarray(q, np.float64).reshape(-1, 2) - (X0, Z0)) / GS * 16).astype(np.int32)
for i, j, *_ in meta['tiles']:
    d = json.load(open(os.path.join(D, 't', f'{i}_{j}.json'))); s = (slice(j * C, j * C + C + 1), slice(i * C, i * C + C + 1)); u = (slice(j * C, j * C + C), slice(i * C, i * C + C))
    Hv[s] = np.asarray(d['h'], np.float32).reshape(C + 1, C + 1) / 20; LC[s] = (np.frombuffer(d['lc'].encode(), np.uint8) - 48).reshape(C + 1, C + 1)
    SP[u] = np.asarray(Image.open(os.path.join(D, 't', f'{i}_{j}.png')).convert('RGB').resize((C, C), Image.BOX))
    w = np.zeros((C * 4, C * 4), np.uint8); k = C * 4 / T * 16; ox, oz = d['ox'], d['oz']; rv = d.get('rv') or []
    tri = [((rv[q + e] - ox) * k, (rv[q + e + 2] - oz) * k) for q in range(0, len(rv) - 8, 9) for e in (0, 3, 6)]
    for _h, _p, t in d.get('wa') or []: tri += [((t[q] - ox) * k, (t[q + 1] - oz) * k) for q in range(0, len(t) // 6 * 6, 2)]
    for q in np.round(np.asarray(tri, np.float64).reshape(-1, 3, 2)).astype(np.int32): cv2.fillPoly(w, [q], 255, shift=4)
    ACQ[u] = cv2.resize(w, (C, C), interpolation=cv2.INTER_AREA)
    for _k, r, _t in d['pi']: cv2.fillPoly(MOLI, [px(r)], 1, shift=4)
    BIN += [e[5] for e in d.get('dec') or [] if e[0] == 3]
print('riquadri', round(time.time() - t0, 1), 's')

# ---------------------------------------------------------------- mare e terra
wet = (Hv < -0.05).astype(np.uint8); nl, lab, st, _ = cv2.connectedComponentsWithStats(wet, connectivity=4)
sea = lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
for k in range(1, nl):   # darsene separate da una passerella (stessa regola di tools/fondale.py)
    if st[k, cv2.CC_STAT_AREA] * GS * GS > 2500 and Hv[lab == k].min() < -1.5: sea |= lab == k
land = ~sea; _, lb = cv2.distanceTransformWithLabels(sea.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
val = np.zeros(lb.max() + 1, np.uint8); val[lb[land]] = LC[land]; TER = np.where(land, LC, val[lb]); del lb   # classe della terra anche sott'acqua: sulla riva si tocca col mare senza un filo grigio in mezzo
cella = lambda a: cv2.blur(a.astype(np.float32), (2, 2), anchor=(0, 0), borderType=cv2.BORDER_REPLICATE)[:HH, :W]   # dai vertici alle celle


def pulisci(m, minimo):
    """via le macchie e i buchi sotto i «minimo» metri quadri"""
    m = m.astype(np.uint8)
    for v in (1, 0):
        n, l, s, _ = cv2.connectedComponentsWithStats((m == v).astype(np.uint8), connectivity=4); a = s[:, cv2.CC_STAT_AREA] * GS * GS < minimo; a[0] = False; m[a[l]] = 1 - v
    return m


def apri(m, r):
    """toglie quello che è più stretto di 2 r metri"""
    n = max(1, round(r / GS)); k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1)); return cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, k)


def distanza(m, sfuma, passo, limite=R):
    """campo di distanza con segno a «passo» metri per pixel, 0..1 con 0,5 sul bordo"""
    f = cv2.resize(cv2.GaussianBlur(m.astype(np.float32), (0, 0), sfuma / GS), (W * 2, HH * 2), interpolation=cv2.INTER_LINEAR); on = (f > 0.5).astype(np.uint8); del f
    d = cv2.distanceTransform(on, cv2.DIST_L2, cv2.DIST_MASK_PRECISE); d -= cv2.distanceTransform(1 - on, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    d = np.clip(d * GS / 2, -limite * 1.5, limite * 1.5); d = cv2.resize(d, (round(W * GS / passo), round(HH * GS / passo)), interpolation=cv2.INTER_AREA)
    return np.clip(d / limite * 0.5 + 0.5, 0, 1)


liv = lambda a: np.round(np.round(a * LIV) / LIV * 255).astype(np.uint8)
mare = cella(sea)
_n = round(30 / GS) | 1; TERRAFERMA = cv2.dilate(cv2.morphologyEx((mare < 0.5).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (_n, _n))), np.ones((9, 9), np.uint8))   # la terra larga almeno 30 m: dighe e scogliere sottili restano grigie, né sabbia né prato
print('mare', round(time.time() - t0, 1), 's')

# ---------------------------------------------------------------- A: mare, acque interne, spiagge
sab = cella(TER == SABBIA) > 0.5
sab &= cv2.dilate(MOLI, np.ones((5, 5), np.uint8)) == 0                                     # moli, pennelli e scogliere non sono spiaggia
alto = cella(cv2.dilate(np.where(land, Hv, 0), np.ones((3, 3)))); sab &= (alto < 5.0) & (TERRAFERMA > 0)           # e nemmeno le scarpate
riva = cv2.distanceTransform((mare < 0.5).astype(np.uint8), cv2.DIST_L2, 5) * GS; vera = apri(sab & (riva < 160), 4)
_dm = cv2.distanceTransform((mare > 0.5).astype(np.uint8), cv2.DIST_L2, 5) * GS; vera &= cv2.distanceTransform((_dm < 130).astype(np.uint8), cv2.DIST_L2, 5) * GS < 230   # la spiaggia guarda il mare aperto: la rena in fondo a una darsena no
A = [distanza(mare, 2.2, 5), distanza(apri(ACQ > 110, 2.6) & (mare < 0.5), 4.5, 5), distanza(pulisci(vera, 500), 3, 5)]
# ---------------------------------------------------------------- B: verde, bosco, campi
fer = np.zeros((HH, W), np.uint8)
for p in BIN: cv2.polylines(fer, [px(p)], False, 1, round(18 / GS), shift=4)                  # fasci di binari: grigi, non prato
cl = cella(TER == BOSCO), cella(TER == PRATO), cella(TER == CAMPI), cella(TER == INCOLTO)
pav = cv2.GaussianBlur((SP[..., :2].max(-1) > 128).astype(np.float32), (0, 0), 14 / GS)       # quanto è costruito attorno: l'incolto fra le case resta grigio
bosco = cl[0] > 0.5; campi = cl[2] > 0.5; verde = (bosco | campi | (cl[1] > 0.5) | ((cl[3] > 0.5) & (pav < 0.3) & (fer == 0))) & (TERRAFERMA > 0)
B = [distanza(pulisci(apri(verde, 7.5), 900), 7, 8), distanza(pulisci(apri(bosco & (TERRAFERMA > 0), 7.5), 1500), 9, 8), distanza(pulisci(campi, 1500), 9, 8)]
# ---------------------------------------------------------------- C: piazzali, rilievo, bassifondi
piaz = apri(SP[..., 0] > 128, 8) | apri(SP[..., 1] > 200, 6)
piaz = distanza(pulisci(piaz, 350), 2.5, 8)
H = np.maximum(cella(Hv), 0); n8 = (round(W * GS / 8), round(HH * GS / 8))
sm = lambda a, s: cv2.GaussianBlur(a, (0, 0), s / GS)
def luce(h, s): gz, gx = np.gradient(sm(h, s), GS); return (gx * 0.75 + gz * 0.66) / np.sqrt(1 + (gx * gx + gz * gz) * 1.2)   # positivo dove il pendio guarda a nord-ovest
omb = luce(H, 8) * 0.45 + luce(H, 24) * 0.55
rng = np.random.default_rng(73)
def grana(s, lungo=1.0, ang=0.0):
    """macchie morbide larghe s metri; lungo: allungate nella direzione della costa"""
    g = 40.0; h, w = round(HH * GS / g) + 80, round(W * GS / g) + 80; n = 2 * int(math.hypot(h, w) / 2) + 2; a = rng.standard_normal((n, n)).astype(np.float32)
    a = cv2.GaussianBlur(a, (0, 0), sigmaX=max(s * lungo / g, 0.6), sigmaY=max(s / g, 0.6)); M = cv2.getRotationMatrix2D((n / 2, n / 2), ang, 1); a = cv2.warpAffine(a, M, (n, n), borderMode=cv2.BORDER_REFLECT)[(n - h) // 2:(n + h) // 2, (n - w) // 2:(n + w) // 2]
    a = cv2.resize(a[40:40 + round(HH * GS / g), 40:40 + round(W * GS / g)], (W, HH), interpolation=cv2.INTER_CUBIC); return a / a.std()
omb = np.clip(0.5 + omb * 0.62 + (grana(70) * 0.6 + grana(220) * 0.8) * 0.012 * (mare < 0.5), 0, 1); omb[mare > 0.5] = 0.5
# bassifondi: 1 a riva, 0 al largo. La fascia segue la costa, più larga davanti alle spiagge, stretta sotto banchine e scogli, col bordo che ondeggia;
# al largo restano solo scie lunghe e chiare nella direzione della costa
ds = cv2.distanceTransform((mare > 0.5).astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE) * GS
_, lb = cv2.distanceTransformWithLabels((mare > 0.5).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); val = np.zeros(lb.max() + 1, np.float32); val[lb[mare <= 0.5]] = vera[mare <= 0.5]; spi = sm(val[lb], 60); del lb
largo = (55 + 95 * spi) * np.clip(1 + 0.34 * grana(65) + 0.3 * grana(190), 0.35, 2.2)
bas = np.exp(-(ds / largo) * 0.69) ; bas = np.where(mare > 0.5, bas, 1.0)                      # 0,5 alla larghezza della fascia
scia = np.clip(grana(170, 4.5, 40) * 0.5 + grana(90, 3.5, 40) * 0.25 - 0.35, 0, 1) * np.clip((ds - 260) / 300, 0, 1); bas = np.maximum(bas, scia * 0.22)
giu = lambda a: cv2.resize(a.astype(np.float32), n8, interpolation=cv2.INTER_AREA)
Cc = [piaz, giu(omb), giu(sm(bas.astype(np.float32), 6))]
print('campi', round(time.time() - t0, 1), 's')

# ---------------------------------------------------------------- ferrovia: i pezzi dei riquadri ricuciti in linee lunghe
capi = {}; key = lambda x, z: (round(x), round(z)); L = [[(p[q], p[q + 1]) for q in range(0, len(p) - 1, 2)] for p in BIN if len(p) >= 4]; usato = [False] * len(L)
for n, p in enumerate(L):
    for e in (0, -1): capi.setdefault(key(*p[e]), []).append((n, e))
def segui(p):
    while True:
        k = key(*p[-1]); c = [(n, e) for a in (-1, 0, 1) for b in (-1, 0, 1) for n, e in capi.get((k[0] + a, k[1] + b), []) if not usato[n]]; d0 = math.atan2(p[-1][1] - p[-2][1], p[-1][0] - p[-2][0]); best = None
        for n, e in c:
            q = L[n] if e == 0 else L[n][::-1]; a = abs(math.remainder(math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) - d0, 2 * math.pi))
            if a < 0.5 and (best is None or a < best[0]): best = (a, n, q)
        if not best: return p
        usato[best[1]] = True; p = p + best[2][1:]
FER = []
for n in range(len(L)):
    if usato[n]: continue
    usato[n] = True; p = segui(segui(L[n])[::-1]); q = np.asarray(p, np.float32).reshape(-1, 1, 2); q = cv2.approxPolyDP(q, 0.6, False).reshape(-1, 2)
    if len(q) > 1: FER.append([round(float(v)) if abs(v) > 1e9 else round(float(v), 1) for v in q.ravel()])

info = {}
for f, b in zip(FILES, (A, B, Cc)):
    im = np.stack([liv(x) for x in b], -1); info[f[8]] = [im.shape[1], im.shape[0]]; Image.fromarray(im).save(os.path.join(D, f), lossless=True, quality=100, method=6)
J = dict(v=VERS, mondo=meta.get('mondo'), riquadri=impronta(), r=R, m=info, bin=FER, file={f: binascii.crc32(open(os.path.join(D, f), 'rb').read()) for f in FILES})
json.dump(J, open(os.path.join(D, 'mappa3d.json'), 'w'), separators=(',', ':'))
for f in (*FILES, 'mappa3d.json'): print(f, os.path.getsize(os.path.join(D, f)) // 1024, 'kB')
print('binari', len(FER), 'linee,', sum(len(p) // 2 for p in FER), 'punti;', round(time.time() - t0, 1), 's')
