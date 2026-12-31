#!/usr/bin/env python3
"""Atlante dei muri rilevati (gt81), disegnato in codice (nessuna foto): python3 tools/atlas_muri.py [anteprima.png]
data/atlas_muri.webp   RGB: 4 colonne x 8 righe di caselle da 256 px; ogni casella è un'apertura intera, da spalla a spalla e dalla soglia
                       all'architrave: davanzali, spallette, tapparelle, inferriate e ombre le aggiunge lo shader (js/muri.js)
data/atlas_muri_m.png  RGB: R quanto prende la tinta del serramento, G quanto è vetro (di sera si accende, di giorno specchia il cielo)
Le caselle, in ordine (i numeri sono quelli di js/muri.js):
 0-3 finestre · 4-7 portefinestre · 8 persiane chiuse · 9 anta di persiana aperta · 10 vetrata delle scale · 11 veranda ·
 12-13 portoni di legno · 14-15 androni · 16 porta · 17 porta di servizio · 18 basculante · 19 garage a doghe · 20 serranda ·
 21 serranda a maglie · 22 vetrata · 23 finestra del bagno · 24 finestra ad arco · 25 portafinestra ad arco · 26 oblò · 27 lamelle ·
 28 vetrina spoglia · 29 vetrina con la porta · 30 porta blindata di casa · 31 grata di ferro"""
import os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C, K, COLS, ROWS = 256, 4, 4, 8          # lato della casella, quante volte più grande si disegna, colonne, righe
N = C * K
A = Image.new('RGB', (C * COLS, C * ROWS)); M = Image.new('RGB', A.size)
BIANCO, LEGNO, ALLU, NERO = (232, 230, 224), (112, 78, 54), (168, 172, 174), (30, 30, 32)
sc = lambda c, k: tuple(max(0, min(255, int(v * k))) for v in c)


class Cella:
    """una casella che rappresenta un'apertura di W x H metri; coordinate in metri, y verso l'alto"""
    def __init__(s, n, W, H, seme=1):
        s.n, s.W, s.H, s.r = n, W, H, random.Random(seme * 77 + n); s.im = Image.new('RGB', (N, N), (40, 44, 48)); s.ma = Image.new('RGB', (N, N))
        s.d, s.m = ImageDraw.Draw(s.im), ImageDraw.Draw(s.ma)
    def b(s, x0, y0, x1, y1): return [x0 / s.W * N, N - y1 / s.H * N, x1 / s.W * N - 1, N - y0 / s.H * N - 1]
    def q(s, x0, y0, x1, y1, col, t=0, g=0):
        b = s.b(x0, y0, x1, y1)
        if b[2] < b[0] or b[3] < b[1]: return
        s.d.rectangle(b, fill=tuple(col)); s.m.rectangle(b, fill=(t, g, 0))
    def e(s, x, y, rx, ry, col, t=0, g=0): b = s.b(x - rx, y - ry, x + rx, y + ry); s.d.ellipse(b, fill=tuple(col)); s.m.ellipse(b, fill=(t, g, 0))
    def p(s, P, col, t=0, g=0): Q = [(x / s.W * N, N - y / s.H * N) for x, y in P]; s.d.polygon(Q, fill=tuple(col)); s.m.polygon(Q, fill=(t, g, 0))
    def bar(s, x0, y0, x1, y1, col, t=0, l=0.008):
        """listello: luce da sopra a sinistra, ombra sotto e a destra"""
        s.q(x0, y0, x1, y1, col, t); s.q(x0, y1 - l, x1, y1, sc(col, 1.14), t); s.q(x0, y0, x0 + l, y1, sc(col, 1.1), t); s.q(x1 - l, y0, x1, y1, sc(col, 0.7), t); s.q(x0, y0, x1, y0 + l, sc(col, 0.62), t)
    def cornice(s, x0, y0, x1, y1, w, col, t=0): s.bar(x0, y0, x0 + w, y1, col, t); s.bar(x1 - w, y0, x1, y1, col, t); s.bar(x0, y1 - w, x1, y1, col, t); s.bar(x0, y0, x1, y0 + w, col, t)
    def bugna(s, x0, y0, x1, y1, col, t=0, w=0.03):
        """pannello in rilievo: gola scura, bordo smussato, campo"""
        s.q(x0, y0, x1, y1, sc(col, 0.55), t); a, b, c, d = x0 + 0.008, y0 + 0.008, x1 - 0.008, y1 - 0.008
        s.p([(a, d), (c, d), (c - w, d - w), (a + w, d - w)], sc(col, 1.2), t); s.p([(a, b), (a, d), (a + w, d - w), (a + w, b + w)], sc(col, 1.1), t)
        s.p([(c, b), (c, d), (c - w, d - w), (c - w, b + w)], sc(col, 0.8), t); s.p([(a, b), (c, b), (c - w, b + w), (a + w, b + w)], sc(col, 0.72), t); s.q(a + w, b + w, c - w, d - w, col, t)
    def vetro(s, x0, y0, x1, y1, dentro='buio', g=255, seme=0):
        """dietro il vetro: una stanza in penombra, più chiara verso il basso dove arriva la luce, e le tende"""
        n = 24; rr = random.Random(s.n * 13 + seme)
        for k in range(n):
            f = k / n; v = 30 + 16 * (1 - f) + 10 * f * f; s.q(x0, y0 + (y1 - y0) * f, x1, y0 + (y1 - y0) * (f + 1 / n) + 0.004, sc((94, 104, 112), v / 100), 0, g)
        w, h = x1 - x0, y1 - y0
        if dentro in ('buio', 'lati', 'mezza'):   # qualcosa in fondo alla stanza: un mobile, un quadro, la porta
            x = x0 + w * rr.uniform(0.1, 0.5); s.q(x, y0, x + w * 0.35, y0 + h * rr.uniform(0.4, 0.62), (46, 43, 40), 0, g); s.q(x0 + w * 0.55, y0 + h * 0.6, x0 + w * 0.85, y0 + h * 0.78, (58, 56, 52), 0, g)
        def telo(a, b, c0, c1, tinta, passo=0.075, ga=150):
            k, st = a, 0.0125
            while k < b:
                f = 0.5 + 0.5 * np.sin((k - x0) / passo * 6.283 + 1.4 * np.sin((k - x0) * 9 + seme)); v = 0.72 + 0.3 * f; s.q(k, c0, min(b, k + st), c1, sc(tinta, v), 0, ga); k += st
        T = [(196, 192, 180), (188, 178, 158), (206, 204, 198), (170, 160, 148)][(s.n + seme) % 4]
        if dentro == 'lati': telo(x0, x0 + w * 0.3, y0, y1, T); telo(x1 - w * 0.3, x1, y0, y1, T)
        elif dentro == 'velo': telo(x0, x1, y0, y1, (178, 180, 178), 0.06, 175)
        elif dentro == 'mezza': telo(x0, x1, y0, y0 + h * 0.52, (204, 202, 192), 0.05); s.q(x0, y0 + h * 0.52, x1, y0 + h * 0.535, (150, 126, 84))
        elif dentro == 'sinistra': telo(x0, x0 + w * 0.62, y0, y1, T)
    def ombra(s, x0, y0, x1, y1, k=0.6, d=0.05):
        """ombra del telaio sul bordo alto e sinistro del vetro"""
        b = [int(v) for v in s.b(x0, y0, x1, y1)]; a = np.asarray(s.im.crop((b[0], b[1], b[2] + 1, b[3] + 1))).astype(float); h, w = a.shape[:2]
        if h < 3 or w < 3: return
        yy = np.arange(h)[:, None] * s.H / N; xx = np.arange(w)[None, :] * s.W / N; f = np.minimum(1, k + (1 - k) * np.minimum(yy, xx) / d)[..., None]; s.im.paste(Image.fromarray((a * f).astype(np.uint8)), (b[0], b[1])); s.d = ImageDraw.Draw(s.im)
    def anta(s, x0, y0, x1, y1, col, dentro='buio', w=0.055, seme=0, t=0, sotto=0, traverse=()):
        """anta a vetro col suo telaio; sotto: altezza del pannello pieno"""
        s.q(x0, y0, x1, y1, sc(col, 0.5), t); a, b, c, d = x0 + 0.006, y0 + 0.006, x1 - 0.006, y1 - 0.006
        s.vetro(a + w, b + w, c - w, d - w, dentro, seme=seme); s.ombra(a + w, b + w, c - w, d - w); s.cornice(a, b, c, d, w, col, t)
        if sotto: s.bar(a, b + sotto, c, b + sotto + w, col, t); s.bugna(a + w, b + w, c - w, b + sotto, col, t)
        for f in traverse: y = b + (d - b) * f; s.bar(a + w, y - 0.014, c - w, y + 0.014, col, t, 0.005)
    def due(s, col, dentro=('buio', 'buio'), sotto=0, t=0, traverse=(), x0=0, x1=None, y0=0, y1=None, w=0.055):
        x1 = s.W if x1 is None else x1; y1 = s.H if y1 is None else y1; f = 0.035
        s.cornice(x0, y0, x1, y1, f, sc(col, 0.94), t); m = (x0 + x1) / 2
        s.anta(x0 + f, y0 + f, m, y1 - f, col, dentro[0], w, 1, t, sotto, traverse); s.anta(m, y0 + f, x1 - f, y1 - f, col, dentro[1], w, 2, t, sotto, traverse); s.bar(m - 0.022, y0 + f, m + 0.022, y1 - f, col, t)
        yy = y0 + min(1.02, (y1 - y0) * 0.48); s.q(m - 0.012, yy, m + 0.012, yy + 0.03, (90, 88, 84)); s.q(m - 0.009, yy - 0.1, m + 0.009, yy, (120, 118, 112))
    def grana(s, k=0.05, dy=1):
        """venature e polvere: niente è di una tinta sola"""
        r = np.random.default_rng(s.n); a = np.asarray(s.im).astype(float); n = r.normal(0, 1, (N // 8, N // 8 // dy)); n = np.asarray(Image.fromarray(n.astype(np.float32)).resize((N, N), Image.BICUBIC)); s.im = Image.fromarray(np.clip(a * (1 + k * n[..., None]), 0, 255).astype(np.uint8)); s.d = ImageDraw.Draw(s.im)
    def fine(s):
        o = ((s.n % COLS) * C, s.n // COLS * C); A.paste(s.im.resize((C, C), Image.LANCZOS), o); M.paste(s.ma.resize((C, C), Image.BOX), o)


# ---------------- finestre e portefinestre
c = Cella(0, 1.1, 1.4); c.due(BIANCO, ('lati', 'lati')); c.fine()
c = Cella(1, 1.1, 1.4); c.due(BIANCO, ('buio', 'mezza')); c.fine()
c = Cella(2, 1.1, 1.4); c.due(LEGNO, ('velo', 'velo'), w=0.065); c.grana(0.03); c.fine()
c = Cella(3, 1.1, 1.4); c.due((206, 206, 200), ('buio', 'sinistra')); c.fine()
c = Cella(4, 1.15, 2.3); c.due(BIANCO, ('lati', 'lati')); c.fine()
c = Cella(5, 1.15, 2.3); c.due(LEGNO, ('mezza', 'mezza'), sotto=0.55, w=0.065); c.grana(0.03); c.fine()
c = Cella(6, 1.15, 2.3); c.due(BIANCO, ('velo', 'velo')); c.fine()
c = Cella(7, 1.15, 2.3); c.due((206, 206, 200), ('buio', 'sinistra')); c.fine()
# ---------------- persiane: due ante chiuse, con le stecche inclinate e lo sportello alla genovese in basso
def persiana(c, x0, y0, x1, y1, sportello=True, g=0.86):
    G = tuple([int(200 * g)] * 3); w = 0.062; s = [y0, y0 + (y1 - y0) * 0.40, y1]
    c.q(x0, y0, x1, y1, sc(G, 0.4), 255); c.cornice(x0 + 0.004, y0, x1 - 0.004, y1, w, G, 255); c.bar(x0 + w, s[1] - 0.03, x1 - w, s[1] + 0.03, G, 255)
    for a, b in ((s[0] + w, s[1] - 0.03), (s[1] + 0.03, s[2] - w)):
        n = max(3, round((b - a) / 0.05)); h = (b - a) / n
        for k in range(n):
            y = a + k * h; c.q(x0 + w, y, x1 - w, y + h, sc(G, 0.34), 255); c.q(x0 + w, y + h * 0.26, x1 - w, y + h * 0.86, sc(G, 0.86), 255); c.q(x0 + w, y + h * 0.74, x1 - w, y + h * 0.92, sc(G, 1.12), 255)
    if sportello: c.cornice(x0 + w, s[0] + w, x1 - w, s[1] - 0.03, 0.03, sc(G, 0.94), 255)
    for y in (y0 + 0.2, y1 - 0.2): c.q(x0 + (0 if x0 < 0.3 else x1 - x0 - 0.03), y - 0.03, x0 + (0.03 if x0 < 0.3 else x1 - x0), y + 0.03, (70, 70, 70), 200)
c = Cella(8, 1.1, 1.8); c.q(0, 0, 1.1, 1.8, NERO); persiana(c, 0.008, 0, 0.547, 1.8); persiana(c, 0.553, 0, 1.092, 1.8); c.grana(0.02); c.fine()
c = Cella(9, 0.55, 1.8); persiana(c, 0, 0, 0.55, 1.8, True, 0.92); c.grana(0.02); c.fine()
# ---------------- vetrata delle scale (si ripete di piano in piano) e veranda
c = Cella(10, 1.5, 3.05); c.q(0, 0, 1.5, 3.05, ALLU)
for k in range(2):
    for j in range(4):
        x, y = k * 0.75, j * 3.05 / 4; c.vetro(x + 0.03, y + 0.025, x + 0.72, y + 0.74, 'buio', 235, k + j * 2); a = [(118, 128, 128), (104, 116, 118), (126, 134, 130), (96, 108, 112)][(k * 3 + j) % 4]
        for i in range(40): f = i / 40; c.q(x + 0.03, y + 0.025 + 0.715 * f, x + 0.72, y + 0.045 + 0.715 * f, sc(a, 0.84 + 0.2 * f + 0.05 * (i % 2)), 0, 235)
        c.ombra(x + 0.03, y + 0.025, x + 0.72, y + 0.74, 0.65, 0.06)
for k in range(3): c.bar(k * 0.75 - 0.03, 0, k * 0.75 + 0.03, 3.05, ALLU)
for j in range(5): c.bar(0, j * 3.05 / 4 - 0.025, 1.5, j * 3.05 / 4 + 0.025, ALLU)
c.fine()
c = Cella(11, 3.0, 2.5); c.q(0, 0, 3, 2.5, BIANCO)
for k in range(4): c.anta(k * 0.75, 0.86, k * 0.75 + 0.75, 2.46, BIANCO, ['lati', 'buio', 'velo', 'sinistra'][k], 0.045, k); c.bugna(k * 0.75 + 0.05, 0.06, k * 0.75 + 0.7, 0.82, (212, 210, 204))
c.bar(0, 0.83, 3, 0.9, BIANCO); c.fine()
# ---------------- portoni e porte
c = Cella(12, 1.7, 2.8); W = (112, 68, 40); c.q(0, 0, 1.7, 2.8, sc(W, 0.5)); c.anta(0.06, 2.3, 1.64, 2.76, W, 'buio', 0.05)   # sopraluce
for x in (0.06, 0.855):
    c.q(x, 0, x + 0.785, 2.27, W, 0); c.cornice(x, 0, x + 0.785, 2.27, 0.02, sc(W, 1.05))
    for a, b in ((0.14, 0.62), (0.74, 1.12), (1.24, 2.15)): c.bugna(x + 0.13, a, x + 0.655, b, W, 0, 0.05)
c.bar(0.825, 0, 0.875, 2.27, sc(W, 0.9)); c.e(0.95, 1.06, 0.035, 0.03, (196, 160, 84)); c.q(0.93, 1.2, 0.97, 1.3, (176, 142, 76)); c.q(0.06, 0, 1.64, 0.1, sc(W, 0.7)); c.grana(0.09, 4); c.fine()
c = Cella(13, 1.7, 2.8); W = (86, 58, 40); c.q(0, 0, 1.7, 2.8, sc(W, 0.5))
for x in (0.05, 0.86):   # legno con vetro e ferro battuto
    c.q(x, 0, x + 0.79, 2.74, W); c.bugna(x + 0.12, 0.12, x + 0.67, 0.78, W, 0, 0.05); c.vetro(x + 0.12, 0.92, x + 0.67, 2.62, 'velo', 220, 1); c.ombra(x + 0.12, 0.92, x + 0.67, 2.62)
    for k in range(5): c.q(x + 0.16 + k * 0.115, 0.92, x + 0.175 + k * 0.115, 2.62, NERO)
    for y in (1.2, 2.3): c.q(x + 0.12, y, x + 0.67, y + 0.018, NERO)
    c.e(x + 0.395, 1.76, 0.17, 0.2, NERO); c.e(x + 0.395, 1.76, 0.148, 0.178, (120, 122, 118), 0, 200)
c.bar(0.825, 0, 0.875, 2.74, sc(W, 0.9)); c.e(0.96, 0.86, 0.03, 0.03, (190, 156, 84)); c.grana(0.07, 4); c.fine()
def androne(n, tel, luce):
    c = Cella(n, 2.4, 2.6); c.q(0, 0, 2.4, 2.6, tel); X = (0.04, 0.52, 1.2, 1.88, 2.36)
    for k in range(4):   # un atrio in penombra: pavimento lucido, cassette della posta, prime rampe
        a, b = X[k] + 0.03, X[k + 1] - 0.03; c.vetro(a, 0.12, b, 2.08, 'niente'); c.q(a, 0.12, b, 0.62, (74, 70, 64), 0, 255); c.q(a, 0.58, b, 0.62, (92, 88, 80), 0, 255); c.vetro(a, 2.16, b, 2.54, 'niente')
        if luce: c.q(a, 1.9, b, 1.94, (176, 160, 124), 0, 255)
    for k in range(4): c.q(1.96 + (k % 2) * 0.16, 1.1 + (k // 2) * 0.2, 2.1 + (k % 2) * 0.16, 1.27 + (k // 2) * 0.2, (122, 120, 114), 0, 230)
    for k in range(6): c.q(0.56, 0.62 + k * 0.13, 1.17 - k * 0.09, 0.70 + k * 0.13, (108, 104, 96), 0, 240)
    for k in range(4): c.ombra(X[k] + 0.03, 0.12, X[k + 1] - 0.03, 2.08)
    for x in X: c.bar(x - 0.035, 0, x + 0.035, 2.6, tel)
    for a, b in ((0, 0.12), (2.08, 2.16), (2.54, 2.6)): c.bar(0, a, 2.4, b, tel)
    for x in (1.10, 1.27): c.q(x, 0.85, x + 0.03, 1.45, (208, 190, 140) if luce else (190, 192, 192))
    c.fine()
androne(14, (150, 154, 156), True); androne(15, (74, 58, 44), False)
c = Cella(16, 1.0, 2.3); W = (222, 218, 208); c.q(0, 0, 1, 2.3, sc(W, 0.5), 255); c.cornice(0, 0, 1, 2.3, 0.05, W, 255); c.bugna(0.14, 0.12, 0.86, 0.92, W, 255); c.vetro(0.14, 1.04, 0.86, 2.18, 'velo', 220); c.ombra(0.14, 1.04, 0.86, 2.18); c.bar(0.05, 0.93, 0.95, 1.04, W, 255); c.bar(0.05, 0.05, 0.14, 2.25, W, 255); c.bar(0.86, 0.05, 0.95, 2.25, W, 255); c.q(0.87, 0.98, 0.93, 1.1, (120, 120, 116)); c.fine()
c = Cella(17, 0.95, 2.2); W = (196, 196, 192); c.q(0, 0, 0.95, 2.2, sc(W, 0.5), 255); c.bar(0.035, 0.0, 0.915, 2.165, W, 255)
for k in range(9): c.q(0.2, 0.25 + k * 0.045, 0.75, 0.272 + k * 0.045, sc(W, 0.5), 255)
c.q(0.8, 0.98, 0.87, 1.16, (92, 92, 90)); c.q(0.72, 1.06, 0.85, 1.085, (60, 60, 60)); c.grana(0.015); c.fine()
c = Cella(18, 2.6, 2.3); W = (200, 200, 197); c.q(0, 0, 2.6, 2.3, sc(W, 0.6), 255)   # basculante: lamiera a greche verticali
for k in range(20): x = 0.06 + k * 0.124; c.q(x, 0.05, x + 0.124, 2.24, W, 255); c.q(x, 0.05, x + 0.012, 2.24, sc(W, 1.12), 255); c.q(x + 0.088, 0.05, x + 0.1, 2.24, sc(W, 0.62), 255); c.q(x + 0.1, 0.05, x + 0.124, 2.24, sc(W, 0.86), 255)
c.cornice(0, 0, 2.6, 2.3, 0.05, sc(W, 0.95), 255); c.bar(0.05, 1.0, 2.55, 1.05, W, 255); c.q(1.24, 0.9, 1.36, 0.98, (70, 70, 70)); c.q(0, 0, 2.6, 0.05, (46, 45, 44)); c.grana(0.018); c.fine()
c = Cella(19, 2.6, 2.3); W = (190, 190, 188); c.q(0, 0, 2.6, 2.3, sc(W, 0.5), 255)   # garage a doghe, quattro ante
for k in range(4):
    a = 0.05 + k * 0.625; c.q(a, 0.03, a + 0.618, 2.26, W, 255)
    for j in range(16): y = 0.1 + j * 0.13; c.q(a + 0.07, y, a + 0.55, y + 0.13, sc(W, 0.97 + 0.05 * c.r.random()), 255); c.q(a + 0.07, y, a + 0.55, y + 0.012, sc(W, 0.55), 255); c.q(a + 0.07, y + 0.115, a + 0.55, y + 0.13, sc(W, 1.1), 255)
    c.cornice(a, 0.03, a + 0.618, 2.26, 0.07, W, 255)
c.q(1.25, 0.95, 1.29, 1.12, (72, 70, 68)); c.grana(0.025, 1); c.fine()
def serranda(n, maglie):
    c = Cella(n, 2.6, 2.5); W = (196, 196, 194); c.q(0, 0, 2.6, 2.5, sc(W, 0.7), 255)
    if maglie: c.vetro(0.06, 0.14, 2.54, 2.44, 'buio', 230)
    k, h = 0, 0.076
    while 0.13 + k * h < 2.46:
        y = 0.13 + k * h
        if maglie:
            c.q(0.05, y, 2.55, y + 0.022, sc(W, 0.9), 255)
            for j in range(22): x = 0.06 + j * 0.118 + (k % 2) * 0.059; c.q(x, y, x + 0.016, y + h, sc(W, 0.75), 255)
        else: c.q(0.05, y, 2.55, y + h, W, 255); c.q(0.05, y + h * 0.7, 2.55, y + h * 0.94, sc(W, 1.12), 255); c.q(0.05, y, 2.55, y + h * 0.2, sc(W, 0.5), 255); c.q(0.05, y + h * 0.2, 2.55, y + h * 0.42, sc(W, 0.82), 255)
        k += 1
    for x in (0, 2.54): c.bar(x, 0, x + 0.06, 2.5, sc(W, 0.72), 255)
    c.bar(0.05, 0.0, 2.55, 0.13, sc(W, 0.9), 255); c.q(1.2, 0.03, 1.4, 0.09, (64, 64, 62)); c.q(0.05, 2.38, 2.55, 2.5, sc(W, 0.55), 255); c.grana(0.02); c.fine()
serranda(20, False); serranda(21, True)
c = Cella(22, 3.0, 2.6); W = (200, 200, 198); c.q(0, 0, 3, 2.6, W, 255)
for k in range(3): c.vetro(k + 0.04, 0.1, k + 0.96, 2.52, ['buio', 'velo', 'buio'][k], 240, k); c.ombra(k + 0.04, 0.1, k + 0.96, 2.52)
for x in (0, 1, 2, 3): c.bar(x - 0.035, 0, x + 0.035, 2.6, W, 255)
c.bar(0, 0, 3, 0.1, W, 255); c.bar(0, 2.52, 3, 2.6, W, 255); c.fine()
c = Cella(23, 0.7, 0.9); c.cornice(0, 0, 0.7, 0.9, 0.03, BIANCO); c.anta(0.03, 0.03, 0.67, 0.87, BIANCO, 'velo', 0.05); c.fine()
# ---------------- archi (la curva la taglia lo shader), oblò, lamelle
c = Cella(24, 1.2, 2.0); c.due(BIANCO, ('lati', 'lati'), traverse=(0.28, 0.56)); c.bar(0, 1.36, 1.2, 1.42, BIANCO); c.fine()
c = Cella(25, 1.4, 2.7); c.due(LEGNO, ('velo', 'velo'), sotto=0.6, traverse=(0.45,), w=0.065); c.bar(0, 1.96, 1.4, 2.03, LEGNO); c.grana(0.03); c.fine()
c = Cella(26, 0.9, 0.9); c.q(0, 0, 0.9, 0.9, ALLU); c.e(0.45, 0.45, 0.45, 0.45, sc(BIANCO, 0.9)); c.e(0.45, 0.45, 0.4, 0.4, (56, 66, 74), 0, 255); c.e(0.40, 0.52, 0.26, 0.24, (74, 86, 94), 0, 255); c.bar(0.435, 0.04, 0.465, 0.86, BIANCO); c.fine()
c = Cella(27, 1.6, 2.4); W = (190, 190, 188); c.q(0, 0, 1.6, 2.4, sc(W, 0.28), 255)   # lamelle orizzontali inclinate fra tre montanti
for k in range(20): y = 0.05 + k * 0.1165; c.q(0.05, y + 0.03, 1.55, y + 0.1, W, 255); c.q(0.05, y + 0.084, 1.55, y + 0.1, sc(W, 1.14), 255); c.q(0.05, y + 0.03, 1.55, y + 0.045, sc(W, 0.66), 255)
for x in (0, 0.77, 1.55): c.bar(x, 0, x + 0.05, 2.4, sc(W, 0.95), 255)
c.bar(0, 0, 1.6, 0.05, W, 255); c.bar(0, 2.35, 1.6, 2.4, W, 255); c.fine()
# ---------------- vetrine
def vetrina(n, porta):
    c = Cella(n, 3.0, 2.6); W = (200, 200, 198); c.q(0, 0, 3, 2.6, W, 255); X = ((0.05, 0.98), (1.04, 1.96), (2.02, 2.95)) if porta else ((0.05, 1.47), (1.53, 2.95))
    for k, (a, b) in enumerate(X):
        P = porta and k == 1; y0 = 0.1 if P else 0.42; c.vetro(a, y0, b, 2.5, 'niente', 255, k)
        c.q(a, 2.28, b, 2.31, (196, 178, 140), 0, 255); c.q(a, y0 + 1.5, b, 2.2, (66, 66, 64), 0, 255)   # luci e parete di fondo
        if not P:
            c.q(a, y0, b, y0 + 0.24, (122, 114, 100), 0, 255); x = a + 0.12
            while x < b - 0.2: h, l = c.r.uniform(0.18, 0.62), c.r.uniform(0.14, 0.3); t = c.r.choice([(168, 150, 118), (92, 106, 118), (150, 84, 64), (188, 182, 166), (112, 124, 96)]); c.q(x, y0 + 0.24, min(b - 0.04, x + l), y0 + 0.24 + h, t, 0, 255); c.q(x, y0 + 0.24, x + 0.03, y0 + 0.24 + h, sc(t, 1.15), 0, 255); x += l + c.r.uniform(0.06, 0.24)
        c.ombra(a, y0, b, 2.5, 0.55, 0.09); c.cornice(a - 0.03, y0 - 0.03, b + 0.03, 2.53, 0.045, W, 255)
        if not P: c.bugna(a, 0.05, b, 0.38, sc(W, 0.9), 255)
        else: c.q(b - 0.1, 0.8, b - 0.07, 1.4, (206, 208, 208)); c.bar(a, 2.06, b, 2.11, W, 255)
    c.fine()
vetrina(28, False); vetrina(29, True)
c = Cella(30, 1.0, 2.3); W = (124, 80, 50); c.q(0, 0, 1, 2.3, sc(W, 0.5), 255); c.bar(0.05, 0, 0.95, 2.25, sc(W, 1.5), 255)
for a, b in ((0.16, 0.86), (0.98, 1.3), (1.42, 2.12)): c.bugna(0.17, a, 0.83, b, sc(W, 1.5), 255, 0.045)
c.e(0.84, 1.08, 0.035, 0.018, (200, 170, 96)); c.q(0.8, 1.18, 0.83, 1.24, (180, 150, 84)); c.e(0.5, 1.62, 0.012, 0.006, (30, 30, 30)); c.grana(0.02, 2); c.fine()
c = Cella(31, 1.1, 1.4); c.due(BIANCO, ('mezza', 'mezza'))   # finestra dietro l'inferriata: i ferri li mette lo shader, davanti
c.fine()

# le parti da tingere hanno tutte la stessa chiarezza in media: la tinta della scheda esce giusta su stecche, doghe e pannelli
a, m = np.asarray(A).astype(float) / 255, np.asarray(M)[..., 0] > 127
for n, v in {8: 0.46, 9: 0.46, 17: 0.55, 18: 0.55, 19: 0.52, 20: 0.52, 21: 0.45, 27: 0.44, 30: 0.42}.items():
    y, x = n // 4 * 256, n % 4 * 256; q, t = a[y:y + 256, x:x + 256], m[y:y + 256, x:x + 256]
    for _ in range(4): q[t] = np.minimum(1, q[t] * (v / (q[t] ** 2.2).mean()) ** (1 / 2.2))
A = Image.fromarray((a * 255 + 0.5).astype(np.uint8))

if __name__ == '__main__':
    A.save(os.path.join(ROOT, 'data', 'atlas_muri.webp'), 'WEBP', lossless=True, quality=100, method=6, exact=True); M.save(os.path.join(ROOT, 'data', 'atlas_muri_m.png'), optimize=True)
    if len(sys.argv) > 1:   # anteprima con le parti da tingere in verde
        a, m = np.asarray(A).astype(float), np.asarray(M).astype(float) / 255; t = a[..., :1] / 200 * np.array([74, 116, 82]); Image.fromarray(np.clip(a * (1 - m[..., :1]) + t * m[..., :1], 0, 255).astype(np.uint8)).save(sys.argv[1])
    print('atlante dei muri', A.size)
