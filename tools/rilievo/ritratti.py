#!/usr/bin/env python3
"""ritratti.py CARTELLA: monta i fogli di ritratti.cjs (ID.json -> ID.jpg) con la scala in metri, come le viste raddrizzate."""
import sys, json, glob, base64, io, os
from PIL import Image, ImageDraw
for f in glob.glob(sys.argv[1] + '/*.json'):
    V = [(q, L, Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))) for q, L, u in json.load(open(f))]
    if not V: continue
    righe, r, w = [], [], 0
    for v in V:
        if r and w + v[2].width > 1900: righe.append(r); r = []; w = 0
        r.append(v); w += v[2].width + 30
    righe.append(r); o = Image.new('RGB', (max(sum(v[2].width + 30 for v in r) for r in righe), sum(max(v[2].height for v in r) + 34 for r in righe)), 'white'); d = ImageDraw.Draw(o); y = 0
    for r in righe:
        x = 28
        for q, L, i in r:
            o.paste(i, (x, y + 16)); d.text((x, y + 2), 'lato %d  L %.1f' % (q, L), fill='red'); b = y + 16 + i.height
            for m in range(0, int(i.height / 26 - 1.5) + 1, 2): d.text((x - 16, b - (m + 1.5) * 26 - 6), str(m), fill='black')
            for m in range(0, int(L) + 1, 2): d.text((x + (m + 1.5) * 26 - 3, b + 1), str(m), fill='black')
            x += i.width + 30
        y += max(v[2].height for v in r) + 34
    o.save(f[:-5] + '.jpg', quality=86); os.remove(f)
