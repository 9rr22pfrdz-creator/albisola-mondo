#!/usr/bin/env python3
"""Atlante delle facciate (disegnato a mano in codice, nessuna foto):
data/atlas.png       RGBA: elementi della facciata (alpha 0 = muro, colorato nel gioco col colore del palazzo)
data/atlas_tint.png  L: maschera delle parti da tingere (persiane/tapparelle ai piani, insegne/tende al piano terra)
Griglia 8 colonne x 16 righe, cella = 1 campata (~3.3 m) x 1 piano (~3 m).
Righe 0-6: piani alti (famiglie: persiane, persiane+balconi, tapparelle, tapparelle+balconi, chiesa, industriale, serra)
Righe 8-14: piano terra (abitazione, negozi, garage, portici, bar, cieco, industriale)"""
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
def roller(cx, cy0, cy1, w, frac, door=False):
    """finestra moderna con tapparella abbassata per 'frac' (tinta)"""
    x0, x1 = cx - w // 2, cx + w // 2
    rect(x0 - 5, cy0 - 5, x1 + 5, cy1 + 4, (200, 200, 196))
    rect(x0, cy0, x1, cy1, GLASS); rect(x0 + 5, cy0 + 5, cx - 3, cy1 - 5, GLASS2); rect(cx + 3, cy0 + 5, x1 - 5, cy1 - 5, (60, 70, 80))
    rect(cx - 2, cy0, cx + 2, cy1, (190, 190, 186))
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
# ---------------- riga 1: persiane + balconi (porte-finestre)
for c in range(8):
    x, y = cell(c, 1)
    st = ['closed', 'open', 'half', 'closed', 'open', 'ajar', 'closed', 'open'][c]
    if c < 6:
        window_persiane(x + 128, y + 34, y + 236, 92, st if st != 'ajar' else 'closed', door=True, cornice=(c == 3))
        slab(x + 40, y + 228, x + 216)
        railing(x + 44, y + 168, x + 212, y + 228)
    else:
        window_persiane(x + 128, y + 58, y + 196, 92, st)
    marcapiano(x, y)
# ---------------- riga 2: tapparelle
for c in range(8):
    x, y = cell(c, 2)
    fr = [0.0, 0.35, 0.6, 1.0, 0.2, 0.5, 0.85, 0.4][c]
    if c == 7:
        roller(x + 128, y + 40, y + 236, 80, fr, door=True); railing(x + 70, y + 170, x + 186, y + 232)
    else:
        roller(x + 128, y + 62, y + 196, 110, fr)
    marcapiano(x, y)
# ---------------- riga 3: tapparelle + balconi lunghi (condominio)
for c in range(8):
    x, y = cell(c, 3)
    fr = [0.0, 0.5, 0.9, 0.3, 0.0, 1.0, 0.6, 0.2][c]
    if c in (6, 7):
        roller(x + 128, y + 62, y + 196, 100, fr)
        slab(x, y + 226, x + C); railing(x, y + 170, x + C, y + 226, glass=(c == 7))
    else:
        roller(x + 128, y + 36, y + 226, 96, fr, door=True)
        slab(x, y + 226, x + C)
        railing(x, y + 166, x + C, y + 226, glass=(c % 3 == 2))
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
def shop(x, y, variant):
    # insegna (tinta) in alto, vetrina sotto
    rect(x + 10, y + 26, x + C - 10, y + 70, (220, 220, 220), tint=True)
    rect(x + 30, y + 40, x + C - 30, y + 54, (250, 250, 250))
    for k in range(40, C - 40, 22): rect(x + k, y + 42, x + k + 12, y + 52, (60, 60, 60))
    if variant == 'shutter':   # saracinesca abbassata
        rect(x + 14, y + 76, x + C - 14, y + C, (150, 152, 154))
        for k in range(80, C, 7): rect(x + 14, y + k, x + C - 14, y + k + 2, (118, 120, 122))
        return
    rect(x + 14, y + 76, x + C - 14, y + C, (60, 58, 56))
    rect(x + 20, y + 82, x + C - 20, y + C - 6, (48, 60, 70))
    rect(x + 26, y + 88, x + 120, y + C - 12, (92, 110, 122))
    if variant == 'door':
        rect(x + 150, y + 82, x + 210, y + C, (40, 46, 52)); rect(x + 154, y + 86, x + 206, y + C - 2, (100, 120, 132))
    else:
        rect(x + 140, y + 88, x + C - 26, y + C - 12, (80, 96, 108))
        for k in range(110, C - 20, 26): rect(x + 30 + (k * 7) % 80, y + k, x + 60 + (k * 7) % 80, y + k + 14, (200, 180, 140))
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
def bar(x, y, k):
    # tenda da sole (tinta) + vetrina
    rect(x + 14, y + 96, x + C - 14, y + C, (60, 58, 56)); rect(x + 20, y + 102, x + C - 20, y + C - 6, (60, 74, 84))
    poly([(x + 4, y + 40), (x + C - 4, y + 40), (x + C - 4, y + 104), (x + 4, y + 104)], (225, 225, 225), tint=True)
    for s in range(4, C - 4, 36): rect(x + s, y + 40, x + s + 18, y + 104, (250, 250, 250), tint=True)
    for s in range(4, C - 4, 18): poly([(x + s, y + 104), (x + s + 18, y + 104), (x + s + 9, y + 116)], (210, 210, 210), tint=True)
for c in range(8):
    x, y = cell(c, 8)          # abitazione
    if c in (0, 3): portone(x + 128, y, col=[(96, 62, 38), (52, 80, 60)][c == 3])
    elif c == 6: rect(x + 76, y + 56, x + 180, y + C, (70, 72, 74)); rect(x + 84, y + 64, x + 172, y + C, (110, 128, 140))
    elif c == 4: stone_base(x, y, 70)
    else: grate_window(x + 128, y)
    if c != 4: stone_base(x, y, 30)
    x, y = cell(c, 9)          # negozi
    if c == 6: portone(x + 128, y, col=(96, 62, 38), arch=False); stone_base(x, y, 24)
    else: shop(x, y, ['plain', 'door', 'plain', 'shutter', 'door', 'plain', None, 'door'][c])
    x, y = cell(c, 10)         # garage
    if c in (3, 7): grate_window(x + 128, y); stone_base(x, y, 30)
    else: garage(x, y, c)
    x, y = cell(c, 11)         # portici
    arcade(x, y)
    x, y = cell(c, 12)         # bar
    if c == 7: portone(x + 128, y, arch=False)
    else: bar(x, y, c)
    x, y = cell(c, 13)         # cieco
    stone_base(x, y, 60 if c % 2 else 36)
    x, y = cell(c, 14)         # industriale
    rect(x + 8, y + 40, x + C - 8, y + C, (120, 124, 126))
    for k in range(46, C, 12): rect(x + 8, y + k, x + C - 8, y + k + 4, (96, 100, 102))

A2 = A.resize((128 * COLS, 128 * ROWS), Image.LANCZOS)
M2 = M.resize((128 * COLS, 128 * ROWS), Image.LANCZOS)
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
A2.save(os.path.join(ROOT, 'data', 'atlas.png'), optimize=True)
M2.save(os.path.join(ROOT, 'data', 'atlas_tint.png'), optimize=True)
# anteprima su muro color ocra con persiane verdi
prev = Image.new('RGB', A2.size, (224, 178, 94))
tinted = Image.new('RGB', A2.size, (63, 107, 70))
a = A2.convert('RGB'); lum = a.convert('L')
from PIL import ImageChops
tint_layer = ImageChops.multiply(tinted, Image.merge('RGB', [lum.point(lambda v: min(255, int(v * 1.6)))] * 3))
el = Image.composite(tint_layer, a, M2)
prev.paste(el, mask=A2.split()[3])
prev.save('/tmp/claude-0/s/297729836192/scratchpad/atlas_preview.png')
print('ok', A2.size)
