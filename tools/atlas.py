#!/usr/bin/env python3
"""Atlante delle facciate (disegnato a mano in codice, nessuna foto):
data/atlas.webp      RGBA: elementi della facciata (alpha 0 = muro, colorato nel gioco col colore del palazzo)
data/atlas_tint.png  L: maschera delle parti da tingere (persiane/tapparelle ai piani, insegne/tende al piano terra)
Griglia 8 colonne x 16 righe, cella = 1 campata (~3.3 m) x 1 piano (~3 m).
Righe 0-6: piani alti (famiglie: persiane, persiane+balconi, tapparelle, tapparelle+balconi, chiesa, industriale, serra)
Righe 8-15: piano terra (abitazione, negozi, garage, portici, bar, cieco, industriale, vetrine particolari); nelle caselle libere di
11, 13 e 14 le vetrine per mestiere e i piani terra senza negozio (gt62): js/signs.js sceglie, js/world.js le usa solo se scelte
Le vetrine non hanno insegna disegnata: insegne e tende sono oggetti veri, costruiti dal gioco (js/signs.js)."""
import os, random
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = 256              # disegno a 256, poi riduco a 128
COLS, ROWS = 8, 16
A = Image.new('RGBA', (C * COLS, C * ROWS), (0, 0, 0, 0))
M = Image.new('L', (C * COLS, C * ROWS), 0)
da = ImageDraw.Draw(A); dm = ImageDraw.Draw(M)
R = random.Random(5)

def rect(x0, y0, x1, y1, col, tint=False, a=255):
    da.rectangle([x0, y0, x1, y1], fill=col + (a,) if len(col) == 3 else col)
    dm.rectangle([x0, y0, x1, y1], fill=255 if tint else 0)
def poly(pts, col, tint=False):
    da.polygon(pts, fill=col + (255,)); dm.polygon(pts, fill=255 if tint else 0)
def ell(b, col, tint=False):
    da.ellipse(b, fill=col + (255,)); dm.ellipse(b, fill=255 if tint else 0)

FRAME = (238, 232, 218)      # cornice chiara dipinta
SILL = (222, 214, 198)
GLASS = (46, 52, 58)
GLASS2 = (70, 82, 92)
DARK = (34, 32, 30)
IRON = (40, 40, 42)

def slats(x0, y0, x1, y1, step=9):
    """persiana a lamelle (da tingere)"""
    rect(x0, y0, x1, y1, (150, 150, 150), tint=True)
    for y in range(y0 + 4, y1 - 2, step):
        rect(x0 + 3, y, x1 - 3, y + 3, (96, 96, 96), tint=True)
    rect(x0, y0, x1, y0 + 3, (110, 110, 110), tint=True); rect(x0, y1 - 3, x1, y1, (110, 110, 110), tint=True)
def window_persiane(cx, cy0, cy1, w, state, frame=True, cornice=False, door=False):
    """finestra ligure: cornice chiara, davanzale, persiane verdi/marroni (tinta)"""
    x0, x1 = cx - w // 2, cx + w // 2
    if frame:
        rect(x0 - 12, cy0 - 12, x1 + 12, cy1 + (0 if door else 6), FRAME)
        if cornice:
            poly([(x0 - 22, cy0 - 14), (cx, cy0 - 42), (x1 + 22, cy0 - 14)], FRAME)
            poly([(x0 - 10, cy0 - 18), (cx, cy0 - 34), (x1 + 10, cy0 - 18)], (214, 204, 186))
    if not door: rect(x0 - 16, cy1, x1 + 16, cy1 + 8, SILL)
    if state == 'closed':
        slats(x0, cy0, cx - 1, cy1); slats(cx + 1, cy0, x1, cy1)
        rect(cx - 1, cy0, cx + 1, cy1, (70, 70, 70), tint=True)
    elif state == 'open':
        rect(x0, cy0, x1, cy1, GLASS); rect(x0 + 6, cy0 + 6, cx - 3, cy1 - 6, GLASS2); rect(cx + 3, cy0 + 6, x1 - 6, cy1 - 6, (58, 66, 74))
        rect(cx - 2, cy0, cx + 2, cy1, (200, 196, 188))
        hw = w // 2
        slats(x0 - 12 - hw + 4, cy0, x0 - 14, cy1); slats(x1 + 14, cy0, x1 + 12 + hw - 4, cy1)
    elif state == 'half':
        slats(x0, cy0, cx - 1, cy1)
        rect(cx + 1, cy0, x1, cy1, GLASS); rect(cx + 6, cy0 + 6, x1 - 6, cy1 - 6, GLASS2)
        slats(x1 + 14, cy0, x1 + 12 + w // 2 - 4, cy1)
    elif state == 'ajar':
        slats(x0, cy0, cx - 1, cy1); slats(cx + 1, cy0, x1, cy1)
        rect(x0 + 4, cy0 + (cy1 - cy0) * 2 // 3, x1 - 4, cy1 - 4, GLASS)
def railing(x0, y0, x1, y1, col=IRON, glass=False):
    if glass:
        rect(x0, y0, x1, y1, (150, 168, 176)); rect(x0, y0, x1, y0 + 5, (90, 92, 94))
        return
    rect(x0, y0, x1, y0 + 5, col); rect(x0, y1 - 4, x1, y1, col)
    for x in range(x0, x1, 11): rect(x, y0, x + 3, y1, col)
def slab(x0, y, x1, h=12):
    rect(x0, y, x1, y + h, (205, 200, 190)); rect(x0, y + h, x1, y + h + 5, (120, 116, 110))
def roller(cx, cy0, cy1, w, frac, door=False, tende=0):
    """finestra moderna con tapparella abbassata per 'frac' (tinta)"""
    x0, x1 = cx - w // 2, cx + w // 2
    rect(x0 - 5, cy0 - 5, x1 + 5, cy1 + 4, (200, 200, 196))
    rect(x0, cy0, x1, cy1, GLASS); rect(x0 + 5, cy0 + 5, cx - 3, cy1 - 5, GLASS2); rect(cx + 3, cy0 + 5, x1 - 5, cy1 - 5, (60, 70, 80))
    rect(cx - 2, cy0, cx + 2, cy1, (190, 190, 186))
    if tende:                               # tendine chiare dietro i vetri: 1 a sinistra, 2 a destra, 3 tutt'e due
        for q, (a, b) in enumerate(((x0 + 5, cx - 3), (cx + 3, x1 - 5))):
            if tende >> q & 1:
                rect(a, cy0 + 5, b, cy1 - 5, (176, 172, 160))
                for k in range(a + 4, b, 9): rect(k, cy0 + 5, k + 2, cy1 - 5, (156, 152, 142))
    ry = cy0 + int((cy1 - cy0) * frac)
    if frac > 0:
        rect(x0, cy0, x1, ry, (170, 170, 170), tint=True)
        for y in range(cy0 + 3, ry - 1, 6): rect(x0, y, x1, y + 2, (120, 120, 120), tint=True)
    if not door: rect(x0 - 10, cy1 + 4, x1 + 10, cy1 + 10, (215, 212, 205))
def cell(c, r):
    return c * C, r * C
def marcapiano(x, y, col=(255, 255, 255), a=46):
    rect(x, y + C - 10, x + C, y + C, (235, 228, 214), a=150)

# ---------------- riga 0: persiane
states = ['closed', 'open', 'half', 'closed', 'ajar', 'closed', 'open', None]
for c in range(8):
    x, y = cell(c, 0)
    if states[c] is None:
        rect(x + 96, y + 70, x + 160, y + 150, FRAME); slats(x + 104, y + 78, x + 152, y + 142)   # finestrella
    elif c == 6:
        window_persiane(x + 128, y + 58, y + 200, 92, 'closed', cornice=True)
    else:
        window_persiane(x + 128, y + 58, y + 196, 92, states[c], cornice=(c == 3))
    marcapiano(x, y)
# (gt62) balconi: qui solo le porte-finestre, fino alla soletta (y 241); soletta e ringhiera (riga 7) le mette lo shader, campata per
# campata, oppure i balconi veri da vicino (js/facciate.js)
PT = 242
# ---------------- riga 1: porte-finestre con le persiane
for c in range(8):
    x, y = cell(c, 1)
    window_persiane(x + 128, y + 34, y + PT, 92, ['closed', 'open', 'half', 'closed', 'open', 'ajar', 'closed', 'open'][c], door=True, cornice=(c == 3))
# ---------------- riga 2: tapparelle
for c in range(8):
    x, y = cell(c, 2)
    fr = [0.4, 1.0, 0.6, 1.0, 0.2, 0.5, 1.0, 0.4][c]   # quasi tutte abbassate o a mezzo, come dal vero
    if c == 7: roller(x + 128, y + 62, y + 150, 54, fr)   # finestrella del bagno
    else: roller(x + 128, y + 62, y + 196, 110, fr, tende=[2, 0, 3, 0, 1, 0, 0, 0][c])
# ---------------- riga 3: porte-finestre con le tapparelle
for c in range(8):
    x, y = cell(c, 3)
    roller(x + 128, y + 36, y + PT, 118 if c % 3 == 0 else 92, [0.35, 1.0, 0.9, 0.3, 0.0, 1.0, 1.0, 0.5][c], door=True, tende=[2, 0, 0, 3, 1, 0, 0, 2][c])
# ---------------- riga 7: ringhiere dei balconi disegnati (y 154-241 della cella), nell'ordine di js/facciate.js
def barre(x, y0, y1, passo, w, g=150):
    for k in range(passo // 2, C, passo): rect(x + k, y0, x + k + w - 1, y1, (g, g, g), tint=True)
Y0, Y1 = 154, 241
for c in range(6):
    x, y = cell(c, 7); a, b = y + Y0, y + Y1
    if c == 0: barre(x, a, b, 10, 3); rect(x, a, x + C - 1, a + 4, (190,) * 3, tint=True)
    elif c == 1:
        barre(x, a, b, 16, 3)
        for k in range(0, C, 16): da.ellipse([x + k + 3, a + 28, x + k + 13, a + 54], outline=(170, 170, 170, 255), width=3); dm.ellipse([x + k + 3, a + 28, x + k + 13, a + 54], outline=255, width=3)
        for k in (0, 18, 80): rect(x, a + k, x + C - 1, a + k + 3, (190,) * 3, tint=True)
    elif c == 2: rect(x, a, x + C - 1, b, (206,) * 3, tint=True); rect(x, a, x + C - 1, a + 6, (236, 229, 212))
    elif c == 3:
        rect(x, a + 7, x + C - 1, b - 6, (158, 170, 164))
        for k in range(0, C, 48): rect(x + k, a, x + k + 4, b, (190,) * 3, tint=True)
        rect(x, a, x + C - 1, a + 5, (190,) * 3, tint=True)
    elif c == 4:
        for k in range(8, C, 16): poly([(x + k - 3, a + 9), (x + k + 3, a + 9), (x + k + 4, a + 30), (x + k + 6, a + 56), (x + k + 3, b), (x + k - 3, b), (x + k - 6, a + 56), (x + k - 4, a + 30)], (205, 205, 205), tint=True)
        rect(x, a, x + C - 1, a + 10, (215,) * 3, tint=True); rect(x, b - 9, x + C - 1, b, (205,) * 3, tint=True)
    else: barre(x, a, b, 10, 3); rect(x, a, x + C - 1, a + 4, (190,) * 3, tint=True); rect(x, a + 42, x + C - 1, b, (206,) * 3, tint=True)
# ---------------- riga 4: chiesa (un solo "piano" alto: lesene e finestroni ad arco)
for c in range(8):
    x, y = cell(c, 4)
    rect(x, y, x + 26, y + C, (236, 230, 214)); rect(x + C - 26, y, x + C, y + C, (236, 230, 214))
    if c % 2 == 0:
        ell([x + 84, y + 40, x + 172, y + 128], FRAME); rect(x + 84, y + 84, x + 172, y + 200, FRAME)
        ell([x + 94, y + 50, x + 162, y + 118], (52, 60, 70)); rect(x + 94, y + 84, x + 162, y + 192, (52, 60, 70))
        rect(x + 126, y + 50, x + 130, y + 192, (140, 130, 110)); rect(x + 94, y + 120, x + 162, y + 124, (140, 130, 110))
    rect(x, y + C - 14, x + C, y + C, (232, 224, 206))
# ---------------- riga 5: industriale
for c in range(8):
    x, y = cell(c, 5)
    for k in range(0, C, 16): rect(x + k, y, x + k + 8, y + C, (150, 152, 150), a=120)
    rect(x + 10, y + 40, x + C - 10, y + 100, (60, 72, 80)); rect(x + 10, y + 40, x + C - 10, y + 46, (180, 182, 180))
    for k in range(10, C - 10, 60): rect(x + k, y + 40, x + k + 4, y + 100, (180, 182, 180))
# ---------------- riga 6: serra
for c in range(8):
    x, y = cell(c, 6)
    rect(x, y, x + C, y + C, (214, 228, 224))
    for k in range(0, C, 64): rect(x + k, y, x + k + 5, y + C, (240, 242, 240))
    rect(x, y + 120, x + C, y + 125, (240, 242, 240))

# ---------------- piano terra
def stone_base(x, y, h=40):
    rect(x, y + C - h, x + C, y + C, (176, 168, 152), a=255)
    for k in range(0, C, 48): rect(x + k, y + C - h, x + k + 2, y + C, (140, 132, 118))
def portone(cx, y, w=86, col=(96, 62, 38), arch=True):
    rect(cx - w // 2 - 12, y + 44, cx + w // 2 + 12, y + C, (226, 218, 202))
    if arch: ell([cx - w // 2 - 12, y + 20, cx + w // 2 + 12, y + 68], (226, 218, 202)); ell([cx - w // 2, y + 32, cx + w // 2, y + 80], col)
    rect(cx - w // 2, y + 56, cx + w // 2, y + C, col)
    for k in (cx - w // 4, cx + w // 4): rect(k - 2, y + 64, k + 2, y + C - 4, (70, 44, 28))
    rect(cx - 2, y + 56, cx + 2, y + C, (60, 38, 24))
def grate_window(cx, y, shut=None):
    rect(cx - 50, y + 60, cx + 50, y + 170, FRAME); rect(cx - 40, y + 70, cx + 40, y + 164, GLASS)
    for k in range(cx - 38, cx + 40, 16): rect(k, y + 70, k + 3, y + 164, IRON)
    rect(cx - 40, y + 110, cx + 40, y + 113, IRON)
    rect(cx - 56, y + 168, cx + 56, y + 176, SILL)
# ---- vetrine: niente insegna disegnata (insegne e tende sono oggetti veri, js/signs.js); la fascia alta della cella resta muro.
# I serramenti sono "da tingere": il gioco li colora negozio per negozio. Bordo alto della vetrina a WT, terra a C.
WT = 60
def tfr(x0, y0, x1, y1, g=150):            # pezzo di serramento (grigio g, tinto dal gioco)
    rect(x0, y0, x1, y1, (g, g, g), tint=True)
def merce(che, x0, y0, x1, y1, rr):
    """quel che si vede dietro il vetro, mestiere per mestiere (gt62): fondo scuro, poca roba, toni smorzati"""
    w, h, P = x1 - x0, y1 - y0, lambda f: int(y0 + (y1 - y0) * f)
    def piano(f, c=(104, 98, 88)): rect(x0 + 3, P(f), x1 - 3, P(f) + 2, c)
    def fila(f, passo, fn):
        n = max(1, int(w - 8) // passo)
        for k in range(n): fn(int(x0 + 4 + (k + 0.5) * (w - 8) / n), P(f))
    luce = lambda c=(168, 150, 112): rect(x0 + 2, y0 + 8, x1 - 2, y0 + 10, c)
    if che == 'libri':
        for f in (0.42, 0.64, 0.86):
            piano(f); xx = x0 + 6
            while xx < x1 - 9:
                a, b = rr.randint(3, 7), rr.randint(14, 22); rect(xx, P(f) - b, xx + a, P(f) - 1, rr.choice([(118, 74, 62), (74, 92, 108), (150, 138, 114), (92, 108, 82), (146, 118, 68), (84, 72, 84)])); xx += a + (1 if rr.random() < 0.8 else rr.randint(8, 20))
    elif che == 'abiti':                    # manichini senza testa e un paio di capi appesi
        luce(); rect(x0 + 2, P(0.88), x1 - 2, y1 - 1, (92, 88, 82))
        def man(cx, y):
            c = rr.choice([(150, 60, 56), (196, 188, 172), (70, 86, 112), (54, 56, 62), (168, 140, 96), (112, 120, 98)]); t = P(0.30)
            rect(cx - 2, t - 5, cx + 2, t + 2, (190, 178, 160)); poly([(cx - 11, t + 2), (cx + 11, t + 2), (cx + 7, P(0.52)), (cx - 7, P(0.52))], c); g = tuple(int(v * 0.8) for v in c)
            poly([(cx - 7, P(0.52)), (cx + 7, P(0.52)), (cx + 13, P(0.76)), (cx - 13, P(0.76))], g); rect(cx - 1, P(0.76), cx + 1, P(0.88), (150, 146, 138))
        fila(0.88, 44, man)
    elif che == 'scarpe':                   # ripiani di vetro coi pezzi radi
        luce()
        for f in (0.40, 0.60, 0.80):
            piano(f, (124, 134, 138))
            def paio(cx, y):
                if rr.random() < 0.2: return
                c = rr.choice([(116, 78, 54), (48, 46, 46), (170, 156, 132), (134, 60, 54), (82, 92, 104)]); rect(cx - 9, y - 5, cx + 8, y - 1, c); rect(cx - 9, y - 12, cx - 2, y - 4, c)
            fila(f, 30, paio)
    elif che == 'frutta':                   # cassette a gradoni
        for i, f in enumerate((0.62, 0.78, 0.94)):
            def cassa(cx, y):
                c = rr.choice([(172, 96, 46), (120, 138, 62), (158, 62, 48), (186, 158, 72), (90, 116, 58), (150, 116, 138)]); rect(cx - 16, y - 8, cx + 16, y, (142, 114, 78)); rect(cx - 16, y - 4, cx + 16, y - 3, (112, 88, 60))
                for k in range(-13, 14, 6): ell([cx + k - 4, y - 15 - (k % 4), cx + k + 4, y - 7 - (k % 4)], c)
            fila(f, 38, cassa)
    elif che == 'pane':                     # banco basso illuminato e ceste di pane sul fondo
        luce((206, 172, 108))
        for f in (0.38, 0.54):
            piano(f, (120, 92, 62)); fila(f, 24, lambda cx, y: ell([cx - 10, y - 11, cx + 10, y - 1], rr.choice([(176, 126, 70), (192, 148, 90), (150, 102, 56)])))
        rect(x0 + 3, P(0.70), x1 - 3, y1 - 1, (120, 98, 76)); rect(x0 + 3, P(0.66), x1 - 3, P(0.72), (196, 184, 160))
    elif che == 'carne':                    # banco frigorifero e salumi appesi
        luce((214, 204, 190)); fila(0.12, 26, lambda cx, y: (rect(cx - 1, y, cx + 1, y + 8, (110, 106, 100)), ell([cx - 7, y + 7, cx + 7, y + 34], rr.choice([(128, 66, 52), (150, 88, 66), (112, 56, 46)]))))
        rect(x0 + 3, P(0.62), x1 - 3, P(0.78), (164, 172, 174)); fila(0.76, 20, lambda cx, y: rect(cx - 8, y - 8, cx + 8, y - 1, rr.choice([(150, 62, 56), (178, 98, 84), (196, 170, 150)]))); rect(x0 + 3, P(0.78), x1 - 3, y1 - 1, (196, 194, 188))
    elif che == 'capelli':                  # specchi tondi, poltroncine, fascia satinata
        def posto(cx, y): ell([cx - 14, P(0.20), cx + 14, P(0.20) + 34], (196, 190, 176)); ell([cx - 11, P(0.20) + 3, cx + 11, P(0.20) + 31], (120, 138, 148)); rect(cx - 12, P(0.62), cx + 12, P(0.82), (66, 56, 58)); rect(cx - 9, P(0.50), cx + 9, P(0.62), (78, 66, 68)); rect(cx - 2, P(0.82), cx + 2, P(0.94), (150, 150, 150))
        fila(0.9, 48, posto)
    elif che == 'farmacia':                 # cassettiere chiare e scatolette in ordine
        luce((206, 220, 214))
        for f in (0.36, 0.52, 0.68):
            piano(f, (150, 160, 158)); fila(f, 11, lambda cx, y: rr.random() < 0.85 and rect(cx - 4, y - rr.choice([8, 11, 14]), cx + 4, y - 1, rr.choice([(196, 202, 200), (178, 196, 190), (150, 180, 188), (204, 190, 160)])))
        rect(x0 + 3, P(0.74), x1 - 3, y1 - 1, (178, 186, 182)); [rect(k, P(0.74), k + 1, y1 - 1, (142, 152, 148)) for k in range(x0 + 24, x1 - 4, 24)]
    elif che == 'fogli':                    # annunci appesi in file ordinate
        fila(0.2, 26, lambda cx, y: [(rect(cx - 9, P(f), cx + 9, P(f) + 24, (206, 206, 198)), rect(cx - 7, P(f) + 2, cx + 7, P(f) + 12, rr.choice([(120, 138, 150), (164, 140, 108), (128, 146, 112)])), rect(cx - 7, P(f) + 16, cx + 4, P(f) + 18, (120, 120, 118))) for f in (0.16, 0.38, 0.60)])
    elif che == 'vasi':                     # ceramiche: vasi e piatti
        luce(); C2 = [(196, 190, 174), (70, 104, 142), (166, 92, 60), (86, 124, 110), (188, 156, 84)]
        for f in (0.50, 0.86):
            piano(f)
            def pezzo(cx, y):
                c = rr.choice(C2)
                if rr.random() < 0.4: ell([cx - 11, y - 23, cx + 11, y - 1], c); ell([cx - 6, y - 18, cx + 6, y - 6], rr.choice(C2))
                else: k = rr.randint(18, 32); ell([cx - 9, y - k, cx + 9, y - 1], c); rect(cx - 4, y - k - 6, cx + 4, y - k + 4, c); rect(cx - 6, y - k - 8, cx + 6, y - k - 5, c)
            fila(f, 34, pezzo)
    elif che == 'attrezzi':                 # pannello forato con gli attrezzi, bidoni in basso
        rect(x0 + 4, P(0.10), x1 - 4, P(0.62), (92, 88, 80))
        for f in (0.16, 0.38): fila(f, 18, lambda cx, y: (rect(cx - 1, y, cx + 1, y + rr.randint(16, 24), (160, 150, 130)), rect(cx - 5, y, cx + 5, y + 5, rr.choice([(150, 70, 52), (120, 124, 126), (176, 144, 62)]))))
        fila(0.92, 30, lambda cx, y: (rect(cx - 10, y - 26, cx + 10, y, rr.choice([(168, 168, 164), (92, 112, 134), (160, 84, 60), (120, 126, 96)])), rect(cx - 10, y - 26, cx + 10, y - 23, (190, 190, 186))))
    elif che == 'fiori':                    # secchi e foglie
        for f in (0.66, 0.95):
            def secchio(cx, y):
                for _ in range(16): a, b = cx + rr.randint(-15, 15), y - rr.randint(16, 44); ell([a - 4, b - 3, a + 4, b + 3], rr.choice([(74, 100, 58), (92, 118, 68), (62, 86, 52)]))
                for _ in range(5): a, b = cx + rr.randint(-13, 13), y - rr.randint(24, 46); ell([a - 3, b - 3, a + 3, b + 3], rr.choice([(196, 150, 164), (190, 80, 70), (206, 196, 176), (196, 160, 74)]))
                poly([(cx - 9, y - 16), (cx + 9, y - 16), (cx + 6, y), (cx - 6, y)], (140, 142, 140))
            fila(f, 40, secchio)
    elif che == 'oblo':                     # lavatrici in fila
        fila(0.94, 40, lambda cx, y: [(rect(cx - 17, t, cx + 17, t + 42, (190, 194, 194)), ell([cx - 12, t + 12, cx + 12, t + 36], (120, 126, 130)), ell([cx - 9, t + 15, cx + 9, t + 33], (52, 64, 76))) for t in (P(0.94) - 42, P(0.94) - 88)])
    elif che == 'smeriglio':                # vetro satinato: dentro non si vede
        rect(x0, y0, x1, y1, (150, 160, 162)); rect(x0, y0, x1, P(0.2), (164, 174, 176)); rect(x0, P(0.86), x1, y1, (136, 146, 148))
    elif che == 'casa':                     # oggetti diversi, radi, su un gradino
        luce(); rect(x0 + 2, P(0.84), x1 - 2, y1 - 1, (104, 98, 90))
        def cosa(cx, y):
            k = rr.randint(0, 3); c = rr.choice([(168, 150, 118), (120, 84, 66), (96, 112, 124), (182, 176, 160), (130, 140, 112)])
            if k == 0: rect(cx - 1, y - 34, cx + 1, y, (120, 112, 100)); poly([(cx - 7, y - 50), (cx + 7, y - 50), (cx + 12, y - 32), (cx - 12, y - 32)], c)
            elif k == 1: ell([cx - 11, y - 20, cx + 11, y - 1], c)
            elif k == 2: rect(cx - 14, y - 14, cx + 12, y - 1, c); rect(cx - 10, y - 24, cx + 8, y - 15, tuple(int(v * 0.8) for v in c))
            else: rect(cx - 12, y - 38, cx + 12, y - 8, (150, 132, 100)); rect(cx - 9, y - 35, cx + 9, y - 11, c)
        fila(0.84, 38, cosa); rect(x0 + 8, P(0.22), x0 + 8 + w // 4, P(0.46), (168, 162, 148))
def glass(x0, y0, x1, y1, goods=0, seed=0):
    """vetro scuro con riflesso; goods: un mestiere di merce(), 2 tavolini, 3 tendina a mezza altezza, 4 veneziana, 5 carta"""
    rect(x0, y0, x1, y1, (40, 50, 60))
    h = y1 - y0
    for k in range(6):                      # sfumatura: più chiaro in alto (cielo riflesso)
        v = 26 - k * 4
        rect(x0, y0 + h * k // 12, x1, y0 + h * (k + 1) // 12, (40 + v, 50 + v, 60 + v))
    rr = random.Random(seed * 31 + 7)
    if isinstance(goods, str): merce(goods, x0, y0, x1, y1, rr)
    if goods == 2:
        for cx in range(x0 + 22, x1 - 16, 40):
            rect(cx - 12, y1 - 44, cx + 12, y1 - 41, (150, 132, 104)); rect(cx - 1, y1 - 41, cx + 1, y1 - 14, (70, 66, 60))
            rect(cx - 18, y1 - 58, cx - 15, y1 - 14, (84, 70, 56)); rect(cx + 15, y1 - 58, cx + 18, y1 - 14, (84, 70, 56))
        rect(x0 + 2, y0 + 16, x1 - 2, y0 + 20, (190, 160, 96))     # luce calda in alto
    elif goods == 3:
        rect(x0, y0 + h // 2, x1, y1, (226, 220, 204)); rect(x0, y0 + h // 2 - 3, x1, y0 + h // 2, (170, 150, 110))
        for xx in range(x0 + 6, x1 - 2, 10): rect(xx, y0 + h // 2 + 2, xx + 1, y1, (204, 196, 178))
    elif goods == 4:
        for yy in range(y0 + 3, y1 - 2, 6): rect(x0, yy, x1, yy + 3, (198, 200, 196))
    elif goods == 5:
        rect(x0, y0, x1, y1, (196, 186, 160))
        for k in range(5):
            xa, ya = rr.randint(x0, x1 - 30), rr.randint(y0, y1 - 30)
            rect(xa, ya, min(x1, xa + rr.randint(30, 70)), min(y1, ya + rr.randint(26, 60)), rr.choice([(206, 198, 174), (184, 174, 150), (214, 208, 190)]))
    if goods != 5 and goods != 4 and goods != 'smeriglio':           # riflesso diagonale
        w = x1 - x0
        da.polygon([(x0 + w * 0.12, y0), (x0 + w * 0.30, y0), (x0 + w * 0.10, y0 + h * 0.5), (x0, y0 + h * 0.5), (x0, y0 + h * 0.3)], fill=(72, 86, 98, 255))
def pane(x0, y0, x1, y1, goods=0, seed=0, t=5, g=150):   # vetro con telaio tinto
    tfr(x0, y0, x1, y1, g); glass(x0 + t, y0 + t, x1 - t, y1 - t, goods, seed)
def sdoor(x0, x1, y, seed=0, g=150, top=WT, leaves=1):   # porta a vetri (fino a terra), con sopraluce
    tfr(x0, y + top, x1, y + C, g)
    glass(x0 + 5, y + top + 5, x1 - 5, y + top + 30)                       # sopraluce
    w = (x1 - x0 - 10) // leaves
    for k in range(leaves):
        a = x0 + 5 + k * w
        glass(a + (2 if k else 0), y + top + 36, a + w - (2 if k < leaves - 1 else 0), y + C - 12, 0, seed + k)
        hx = a + w - 10 if k == 0 else a + 6
        rect(hx, y + 150, hx + 3, y + 176, (214, 208, 190))
    tfr(x0 + 5, y + C - 12, x1 - 5, y + C - 2, g - 30)
def zocc(x0, x1, y, hgt=22, tinted=False, g=120):          # zoccolo sotto la vetrina
    if tinted: tfr(x0, y + C - hgt, x1, y + C, g)
    else:
        rect(x0, y + C - hgt, x1, y + C, (150, 146, 138)); rect(x0, y + C - hgt, x1, y + C - hgt + 3, (176, 172, 162))
def rshutter(x0, y0, x1, y1, col=(150, 152, 154), mesh=False, tinta=False):   # tinta: serranda verniciata, col colore che dà il gioco
    if mesh:
        rect(x0, y0, x1, y1, (52, 58, 64))
        for k in range(y0, y1, 9): rect(x0, k, x1, k + 2, (132, 134, 136))
        for k in range(x0 + 4, x1, 12): rect(k, y0, k + 1, y1, (120, 122, 124))
    else:
        if tinta: col = (178, 178, 178)
        rect(x0, y0, x1, y1, col, tinta)
        d = tuple(int(v * 0.78) for v in col); l = tuple(min(255, int(v * 1.08)) for v in col)
        for k in range(y0 + 2, y1, 8): rect(x0, k, x1, k + 2, d, tinta); rect(x0, k + 3, x1, k + 3, l, tinta)
    rect(x0 - 4, y0 - 8, x1 + 4, y0, (112, 114, 116))                       # cassonetto
    rect(x0 - 4, y0, x0, y1, (104, 106, 108)); rect(x1, y0, x1 + 4, y1, (104, 106, 108))   # guide
def shop(x, y, variant, m='casa', m2=None):
    y0 = y + WT; m2 = m2 or m; sd = (x + y) // C
    if variant == 'plain':                  # vetrina unica
        pane(x + 16, y0, x + C - 16, y + C - 22, m, 1 + sd); zocc(x + 16, x + C - 16, y)
    elif variant == 'doorL':
        sdoor(x + 18, x + 86, y, 2); pane(x + 92, y0, x + C - 14, y + C - 26, m, 2 + sd); zocc(x + 92, x + C - 14, y, 26)
    elif variant == 'doorR':
        pane(x + 14, y0, x + 164, y + C - 26, m, 3 + sd); zocc(x + 14, x + 164, y, 26); sdoor(x + 170, x + C - 18, y, 3)
    elif variant == 'shutter':
        rshutter(x + 18, y0 + 6, x + C - 18, y + C, tinta=True)
    elif variant == 'doorC':                # porta in mezzo a due vetrine
        pane(x + 10, y0, x + 88, y + C - 24, m, 4 + sd); zocc(x + 10, x + 88, y, 24)
        sdoor(x + 94, x + 162, y, 4)
        pane(x + 168, y0, x + C - 10, y + C - 24, m, 5 + sd); zocc(x + 168, x + C - 10, y, 24)
    elif variant == 'double':               # due specchi e sopraluce continuo
        tfr(x + 14, y0, x + C - 14, y + C - 20)
        glass(x + 19, y0 + 5, x + C - 19, y0 + 34)
        glass(x + 19, y0 + 40, x + 125, y + C - 25, m, 6 + sd); glass(x + 131, y0 + 40, x + C - 19, y + C - 25, m, 7 + sd)
        zocc(x + 14, x + C - 14, y, 20)
    elif variant == 'mesh':                 # serranda a maglie abbassata a metà sulla vetrina
        pane(x + 16, y0, x + C - 16, y + C - 22, m, 8 + sd); zocc(x + 16, x + C - 16, y)
        rshutter(x + 18, y0 + 6, x + C - 18, y0 + 96, mesh=True)
def barfront(x, y, variant):
    y0 = y + WT
    if variant == 'wide':                   # vetrata con porta centrale a due ante
        pane(x + 10, y0, x + 84, y + C - 30, 2, 11); zocc(x + 10, x + 84, y, 30, True)
        sdoor(x + 88, x + 168, y, 11, leaves=2)
        pane(x + 172, y0, x + C - 10, y + C - 30, 2, 12); zocc(x + 172, x + C - 10, y, 30, True)
    elif variant == 'sill':                 # porta e finestra col davanzale alto e la tendina
        sdoor(x + 20, x + 92, y, 13)
        pane(x + 112, y0 + 10, x + C - 20, y + 178, 3, 13, t=7); rect(x + 106, y + 178, x + C - 14, y + 186, SILL)
    elif variant == 'fold':                 # vetrata a libro, quattro ante
        tfr(x + 10, y0, x + C - 10, y + C)
        for k in range(4):
            a = x + 15 + k * 57; glass(a, y0 + 5, a + 53, y + C - 14, 2 if k in (1, 2) else 0, 14 + k)
        tfr(x + 10, y + C - 14, x + C - 10, y + C, 118)
    elif variant == 'menu':                 # finestra, lavagna del menu, porta
        pane(x + 14, y0 + 6, x + 120, y + 190, 2, 15, t=6); zocc(x + 14, x + 120, y, 62, True, 128)
        rect(x + 128, y + 96, x + 162, y + 168, (60, 44, 30)); rect(x + 131, y + 99, x + 159, y + 165, (38, 42, 40))
        for k in range(104, 160, 9): rect(x + 135, y + k, x + 135 + (k * 7) % 14 + 8, y + k + 2, (214, 212, 200))
        sdoor(x + 170, x + C - 16, y, 15)
    elif variant == 'arch':                 # due aperture ad arco
        for cx in (x + 70, x + 186):
            da.pieslice([cx - 48, y0 - 2, cx + 48, y0 + 94], 180, 360, fill=(150, 150, 150, 255)); dm.pieslice([cx - 48, y0 - 2, cx + 48, y0 + 94], 180, 360, fill=255)
            tfr(cx - 48, y0 + 46, cx + 48, y + C)
            da.pieslice([cx - 42, y0 + 4, cx + 42, y0 + 88], 180, 360, fill=(62, 72, 82, 255)); dm.pieslice([cx - 42, y0 + 4, cx + 42, y0 + 88], 180, 360, fill=0)
            glass(cx - 42, y0 + 48, cx + 42, y + C - (10 if cx > x + 128 else 34), 2 if cx < x + 128 else 0, 16)
            tfr(cx - 2, y0 + 4, cx + 2, y + C - 10)
            if cx < x + 128: zocc(cx - 48, cx + 48, y, 34, True, 124)
    elif variant == 'two':                  # due finestre col davanzale e le tendine
        for cx in (x + 72, x + 184):
            pane(cx - 44, y0 + 12, cx + 44, y + 180, 3, 17, t=7); rect(cx - 50, y + 180, cx + 50, y + 188, SILL)
    elif variant == 'shutter':
        rshutter(x + 14, y0 + 6, x + C - 14, y + C, tinta=True)
def special(x, y, variant):
    y0 = y + WT
    if variant == 'wood':                   # bottega di legno a specchiature, porta in mezzo
        tfr(x + 8, y0 - 8, x + C - 8, y + C, 138)
        tfr(x + 8, y0 - 8, x + C - 8, y0 + 2, 104)
        for a, b_ in ((x + 16, x + 92), (x + 164, x + C - 16)):
            glass(a, y0 + 10, b_, y + 176, 'vasi', 21 + a % 3); tfr(a, y + 186, b_, y + C - 8, 112); tfr(a + 6, y + 192, b_ - 6, y + C - 14, 150)
        glass(x + 104, y0 + 10, x + 152, y0 + 34)
        glass(x + 104, y0 + 42, x + 152, y + 190, 0, 22); tfr(x + 104, y + 196, x + 152, y + C - 4, 112)
        rect(x + 146, y + 150, x + 149, y + 172, (214, 200, 150))
    elif variant == 'bank':                 # vetrata a fasce e sportello automatico
        pane(x + 12, y0, x + 150, y + C - 16, 4, 23); zocc(x + 12, x + 150, y, 16)
        rect(x + 12, y + 150, x + 150, y + 162, (214, 216, 214))
        rect(x + 166, y + 92, x + C - 18, y + 206, (206, 208, 206)); rect(x + 174, y + 102, x + C - 26, y + 140, (40, 60, 84))
        rect(x + 180, y + 150, x + C - 32, y + 176, (120, 124, 126))
        for k in range(3):
            for j in range(3): rect(x + 184 + k * 12, y + 154 + j * 7, x + 191 + k * 12, y + 158 + j * 7, (220, 220, 216))
        rect(x + 176, y + 186, x + C - 28, y + 192, (36, 38, 40))
    elif variant == 'office':               # porta e finestra con la veneziana
        sdoor(x + 22, x + 94, y, 24)
        pane(x + 114, y0 + 8, x + C - 18, y + 186, 4, 24, t=6); rect(x + 108, y + 186, x + C - 12, y + 194, SILL)
        rect(x + 100, y + 128, x + 108, y + 150, (196, 168, 96))   # targa d'ottone accanto alla porta
    elif variant == 'posters':              # serranda abbassata con vecchi manifesti
        rshutter(x + 18, y0 + 6, x + C - 18, y + C, tinta=True)
        for (a, b_, w, h, col) in ((40, 120, 44, 60, (214, 204, 170)), (92, 132, 50, 66, (190, 196, 200)), (156, 110, 40, 54, (206, 170, 150)), (170, 172, 46, 30, (220, 214, 196))):
            rect(x + a, y + b_, x + a + w, y + b_ + h, col); rect(x + a + 5, y + b_ + 8, x + a + w - 5, y + b_ + 12, tuple(int(v * 0.6) for v in col))
            rect(x + a + 5, y + b_ + 18, x + a + w - 12, y + b_ + 20, tuple(int(v * 0.72) for v in col))
    elif variant == 'workshop':             # officina: apertura larga, serranda mezza alzata
        rect(x + 12, y0 + 4, x + C - 12, y + C, (30, 30, 32))
        rect(x + 30, y + 170, x + 110, y + C, (46, 48, 52)); rect(x + 150, y + 150, x + 226, y + 200, (60, 56, 50)); rect(x + 160, y + 200, x + 216, y + C, (40, 40, 42))
        rshutter(x + 12, y0 + 6, x + C - 12, y0 + 62, (124, 130, 136))
    elif variant == 'super':                # porte scorrevoli e locandine delle offerte
        tfr(x + 8, y0, x + C - 8, y + C)
        glass(x + 13, y0 + 5, x + C - 13, y0 + 30)
        glass(x + 13, y0 + 36, x + 96, y + C - 6, 0, 25); glass(x + 100, y0 + 36, x + 156, y + C - 6, 0, 26); glass(x + 160, y0 + 36, x + C - 13, y + C - 6, 0, 27)
        for (a, b_, col) in ((20, 110, (226, 196, 60)), (56, 110, (190, 90, 72)), (20, 156, (240, 240, 232)), (200, 112, (226, 196, 60)), (200, 160, (90, 150, 90))):
            rect(x + a, y + b_, x + a + 30, y + b_ + 38, col); rect(x + a + 5, y + b_ + 8, x + a + 25, y + b_ + 14, (40, 40, 40)); rect(x + a + 5, y + b_ + 22, x + a + 18, y + b_ + 26, (70, 70, 70))
        rect(x + 126, y + 130, x + 129, y + 200, (220, 220, 216))
    elif variant == 'papered':              # vetrina di un negozio chiuso da tempo, vetri coperti di carta
        pane(x + 16, y0, x + 150, y + C - 22, 5, 28); zocc(x + 16, x + 150, y)
        tfr(x + 158, y0, x + C - 18, y + C); glass(x + 163, y0 + 5, x + C - 23, y + C - 12, 5, 29)
    elif variant == 'small':                # botteguccia: porticina e finestrella con la cornice di pietra
        rect(x + 34, y + 84, x + 106, y + C, FRAME); tfr(x + 42, y + 92, x + 98, y + C); glass(x + 47, y + 97, x + 93, y + 190, 0, 30); tfr(x + 47, y + 196, x + 93, y + C - 4, 112)
        rect(x + 134, y + 96, x + 226, y + 196, FRAME); pane(x + 142, y + 104, x + 218, y + 186, 'casa', 30, t=5); rect(x + 128, y + 194, x + 232, y + 202, SILL)
def terra(x, y, variant):
    """piano terra dove il negozio non c'è (gt62)"""
    y0 = y + WT
    if variant == 'atrio':                  # portone di vetro e alluminio fra due spalle di marmo, coi campanelli
        rect(x + 52, y0 - 14, x + 204, y + C, (206, 198, 182)); rect(x + 52, y0 - 14, x + 204, y0 - 8, (226, 220, 206)); tfr(x + 68, y0, x + 188, y + C)
        glass(x + 73, y0 + 5, x + 183, y0 + 30); glass(x + 73, y0 + 36, x + 112, y + C - 10, 0, 41); glass(x + 118, y0 + 36, x + 183, y + C - 10, 0, 42); rect(x + 122, y + 150, x + 125, y + 182, (196, 184, 150)); rect(x + 192, y + 122, x + 200, y + 156, (150, 140, 116))
        for k in range(126, 154, 6): rect(x + 194, y + k, x + 198, y + k + 3, (90, 84, 74))
    elif variant == 'inferriate':           # due finestrelle alte con le sbarre
        for cx in (x + 70, x + 186):
            rect(cx - 44, y + 78, cx + 44, y + 146, FRAME); rect(cx - 36, y + 86, cx + 36, y + 138, GLASS)
            for k in range(cx - 32, cx + 36, 13): rect(k, y + 86, k + 2, y + 138, IRON)
            rect(cx - 36, y + 111, cx + 36, y + 113, IRON); rect(cx - 48, y + 146, cx + 48, y + 153, SILL)
    elif variant == 'tapparella':           # finestra di casa con la tapparella a mezzo e la grata
        rect(x + 74, y + 76, x + 182, y + 182, (200, 200, 196)); rect(x + 80, y + 82, x + 176, y + 178, GLASS); rect(x + 80, y + 82, x + 176, y + 144, (170, 170, 170), tint=True)
        for k in range(y + 85, y + 142, 6): rect(x + 80, k, x + 176, k + 2, (120, 120, 120), tint=True)
        for k in range(x + 84, x + 176, 15): rect(k, y + 78, k + 2, y + 180, (70, 70, 72))
        rect(x + 68, y + 182, x + 188, y + 190, SILL)
    elif variant == 'servizio':             # porticina di ferro e sportello dei contatori
        rect(x + 40, y + 72, x + 124, y + C, (190, 184, 172)); tfr(x + 47, y + 79, x + 117, y + C, 150); tfr(x + 55, y + 90, x + 109, y + 150, 128); tfr(x + 55, y + 160, x + 109, y + C - 12, 128); rect(x + 108, y + 160, x + 113, y + 172, (200, 196, 186))
        rect(x + 160, y + 120, x + 216, y + 190, (150, 152, 150)); rect(x + 163, y + 123, x + 213, y + 187, (178, 180, 178)); rect(x + 187, y + 123, x + 189, y + 187, (140, 142, 140))
    elif variant == 'basculante':           # garage a pannelli
        rect(x + 14, y + 52, x + C - 14, y + C, (196, 190, 178)); tfr(x + 24, y0 + 2, x + C - 24, y + C, 168)
        for r in range(4):
            for q in range(4): a, b_ = x + 30 + q * 50, y0 + 9 + r * 47; tfr(a, b_, a + 44, b_ + 39, 146); tfr(a + 4, b_ + 4, a + 42, b_ + 37, 178)
        rect(x + 124, y + 196, x + 134, y + 200, (90, 90, 90))
    elif variant == 'serrande':             # due serrande strette col pilastrino in mezzo
        rshutter(x + 18, y0 + 6, x + 116, y + C, tinta=True); rshutter(x + 140, y0 + 6, x + C - 18, y + C, tinta=True)
    elif variant == 'smeriglio':            # studio o magazzino: vetri satinati
        sdoor(x + 20, x + 88, y, 44); pane(x + 98, y0 + 6, x + C - 18, y + C - 60, 'smeriglio', 44); zocc(x + 98, x + C - 18, y, 60)
def garage(x, y, kind):
    rect(x + 22, y + 60, x + C - 22, y + C, (200, 196, 186))
    col = [(150, 152, 150), (110, 120, 104), (128, 98, 70), (170, 170, 164)][kind % 4]
    rect(x + 30, y + 70, x + C - 30, y + C, col)
    for k in range(76, C, 10): rect(x + 30, y + k, x + C - 30, y + k + 3, tuple(int(v * 0.8) for v in col))
def arcade(x, y):
    rect(x, y, x + C, y + C, (40, 36, 32))
    rect(x, y, x + 34, y + C, (222, 212, 196)); rect(x + C - 34, y, x + C, y + C, (222, 212, 196))
    poly([(x, y), (x + C, y), (x + C, y + 60), (x + C - 34, y + 60), (x + 128, y + 20), (x + 34, y + 60), (x, y + 60)], (222, 212, 196))
    rect(x + 70, y + 110, x + 186, y + C - 10, (90, 100, 104)); rect(x + 76, y + 116, x + 180, y + C - 14, (130, 140, 140))
for c in range(8):
    x, y = cell(c, 8)          # abitazione
    if c in (0, 3): portone(x + 128, y, col=[(96, 62, 38), (52, 80, 60)][c == 3])
    elif c == 6: rect(x + 76, y + 56, x + 180, y + C, (70, 72, 74)); rect(x + 84, y + 64, x + 172, y + C, (110, 128, 140))
    elif c == 4: stone_base(x, y, 70)
    else: grate_window(x + 128, y)
    if c != 4: stone_base(x, y, 30)
    x, y = cell(c, 9)          # negozi
    if c == 6: portone(x + 128, y, col=(96, 62, 38), arch=False); stone_base(x, y, 24)
    else: shop(x, y, ['plain', 'doorL', 'doorR', 'shutter', 'doorC', 'double', None, 'mesh'][c], ['casa', 'casa', 'casa', None, 'casa', 'attrezzi', None, 'casa'][c])
    x, y = cell(c, 10)         # garage
    if c in (3, 7): grate_window(x + 128, y); stone_base(x, y, 30)
    else: garage(x, y, c)
    x, y = cell(c, 11)         # portici
    if c == 0: arcade(x, y)
    elif c == 7: shop(x, y, 'doorR', 'carne')
    else:
        terra(x, y, ['', 'inferriate', 'tapparella', 'servizio', 'basculante', 'serrande', 'smeriglio'][c])
        if c < 4: stone_base(x, y, 30) if c < 3 else None
    x, y = cell(c, 12)         # bar
    if c == 7: portone(x + 128, y, arch=False)
    else: barfront(x, y, ['wide', 'sill', 'fold', 'menu', 'arch', 'two', 'shutter'][c])
    x, y = cell(c, 13)         # cieco
    if c < 2: stone_base(x, y, 60 if c % 2 else 36)
    else: shop(x, y, ['doorR', 'doorL', 'doorR', 'doorL', 'double', 'doorC'][c - 2], ['abiti', 'frutta', 'pane', 'capelli', 'scarpe', 'farmacia'][c - 2])
    x, y = cell(c, 15)         # vetrine particolari
    special(x, y, ['wood', 'bank', 'office', 'posters', 'workshop', 'super', 'papered', 'small'][c])
    x, y = cell(c, 14)         # industriale
    if c == 0:
        rect(x + 8, y + 40, x + C - 8, y + C, (120, 124, 126))
        for k in range(46, C, 12): rect(x + 8, y + k, x + C - 8, y + k + 4, (96, 100, 102))
    elif c == 6: terra(x, y, 'atrio')
    else: shop(x, y, ['', 'doorL', 'plain', 'doorR', 'doorC', 'plain', '', 'doorR'][c], ['', 'fogli', 'vasi', 'attrezzi', 'fiori', 'libri', '', 'oblo'][c])

A2 = A.resize((128 * COLS, 128 * ROWS), Image.LANCZOS)
M2 = M.resize((128 * COLS, 128 * ROWS), Image.LANCZOS)
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
A2.save(os.path.join(ROOT, 'data', 'atlas.webp'), 'WEBP', lossless=True, quality=100, method=6, exact=True)
M2.save(os.path.join(ROOT, 'data', 'atlas_tint.png'), optimize=True)
# anteprima su muro color ocra con persiane verdi
prev = Image.new('RGB', A2.size, (224, 178, 94))
tinted = Image.new('RGB', A2.size, (63, 107, 70))
a = A2.convert('RGB'); lum = a.convert('L')
from PIL import ImageChops
tint_layer = ImageChops.multiply(tinted, Image.merge('RGB', [lum.point(lambda v: min(255, int(v * 1.6)))] * 3))
el = Image.composite(tint_layer, a, M2)
prev.paste(el, mask=A2.split()[3])
if os.environ.get('ANTEPRIMA'): prev.save(os.environ['ANTEPRIMA'])   # file di prova, fuori dal repo
print('ok', A2.size)
