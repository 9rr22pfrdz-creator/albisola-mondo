#!/usr/bin/env python3
"""Materiali veri per js/rilievo.js (gt77): dalle scansioni CC0 di Poly Haven (2k, in data-src/materiali) a un'immagine grigia per materiale.

Ogni data/materiali/N.webp è 2048 x 2048 in quattro quadri da 1024: in alto a sinistra la tinta divisa per la sua media (1 = 127,5), con le fughe scurite;
in alto a destra la pendenza lungo u; in basso a sinistra la pendenza lungo v (riga dopo riga); in basso a destra la ruvidità. Il colore non c'è: resta
quello del gioco, preso dalle foto. In fila: asfalto, mattoncini, cemento, intonaco, lastre di granito, legno. Nell'intonaco la ruvidità è sempre la stessa: al suo posto c'è la maschera delle colature, fatta qui. Grigia perché i colori delle webp sono a metà risoluzione e il rilievo verrebbe impastato.
    python3 tools/materiali.py
"""
import os
import numpy as np
from PIL import Image

Q, SRC, OUT = 1024, 'data-src/materiali', 'data/materiali'
# scansione, seconda scansione (tinta e rilievo in piccola parte), quanto si spianano le macchie larghe, forza del rilievo, fughe dalla quota, qualità webp
STRATI = [('asphalt_04', None, 0.7, 1.0, 0.0, 70), ('brick_floor_02', None, 0.5, 1.0, 0.55, 74), ('concrete_floor_worn_001', None, 0.7, 1.0, 0.0, 72), ('painted_plaster_wall', 'white_stucco_02', 0.6, 1.0, 0.0, 76),
          ('granite_tile_03', None, 0.6, 1.0, 0.35, 74), ('wood_table_001', None, 0.5, 1.4, 0.0, 76)]


def apri(n, m, modo):
    a = np.asarray(Image.open(f'{SRC}/{n}_{m}.jpg').convert(modo).resize((Q, Q), Image.LANCZOS), np.float32) / 255
    return a


def largo(a, s):   # media larga che gira sui bordi
    f = np.fft.fftfreq(Q) * Q
    g = np.exp(-(f[:, None] ** 2 + f[None, :] ** 2) / (2 * s * s))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def tinta(n, piano):
    c = apri(n, 'diff', 'RGB') ** 2.2
    l = c @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    l = l / np.maximum(largo(l, 4), 1e-4) ** piano
    return l / l.mean()


def colature():   # righe morbide che scendono, larghe da un dito a due palmi su 7 metri, più fitte in certi tratti
    rng, F = np.random.default_rng(7), np.fft.fftfreq(Q) * Q
    tot = 0
    for su, sv, peso in ((2.2, 60, 0.8), (6, 130, 1.0), (28, 90, 1.1)):
        g = np.exp(-2 * (np.pi / Q) ** 2 * ((F[None, :] * su) ** 2 + (F[:, None] * sv) ** 2))
        a = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((Q, Q))) * g))
        tot = tot + peso * a / a.std()
    tot /= tot.std()
    return np.clip(0.5 + tot * 0.2, 0, 1)


os.makedirs(OUT, exist_ok=True)
tot = 0
for i, (n, t, piano, forza, fughe, q) in enumerate(STRATI):
    arm, nor = apri(n, 'arm', 'RGB'), apri(n, 'nor_gl', 'RGB') * 2 - 1
    l = tinta(n, piano) * (arm[..., 0] ** 0.8)
    if t:
        l = l * tinta(t, piano) ** 0.35
    if fughe:
        d = apri(n, 'disp', 'L')
        a, b = np.percentile(d, [4, 45])
        l = l * (1 - fughe + fughe * np.clip((d - a) / (b - a), 0, 1))
    l /= l.mean()
    z = np.maximum(nor[..., 2], 0.25)
    sx, sy = forza * nor[..., 0] / z, -forza * nor[..., 1] / z   # verso +u e verso +v (v scende con le righe)
    if t:
        n2 = apri(t, 'nor_gl', 'RGB') * 2 - 1
        sx += 0.22 * n2[..., 0]; sy -= 0.22 * n2[..., 1]
    sx -= sx.mean(); sy -= sy.mean()
    r = colature() if t else arm[..., 1]
    P = np.block([[l * 0.5, sx * 0.5 + 0.5], [sy * 0.5 + 0.5, r]])
    f = f'{OUT}/{i}.webp'
    Image.fromarray((np.clip(P, 0, 1) * 255 + 0.5).astype(np.uint8), 'L').convert('RGB').save(f, quality=q, method=6)
    tot += os.path.getsize(f)
    print(i, n, os.path.getsize(f) // 1024, 'KB; tinta', l.std().round(3), 'pendenza', sx.std().round(3), sy.std().round(3), 'ruvidità', r.mean().round(2), r.std().round(3))
print('in tutto', tot // 1024, 'KB')
