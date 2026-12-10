"""Rectified, downscaled ground-floor crops from the facade screenshots (kept minimal: 2 textures)."""
import os
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# point id -> (photo file, quad TL,TR,BR,BL in photo pixels, real width in metres covered)
CROPS = {
    'centro-86': ('foto/centro-86/20261210T195207Z-mnqh.jpg', [(800, 680), (1215, 652), (1215, 882), (800, 852)], 9.0, [(318, 78, 24)]),
    'centro-189': ('foto/centro-189/20261210T195306Z-ekte.jpg', [(280, 680), (1090, 676), (1090, 960), (280, 960)], 10.0, [(106, 57, 22), (480, 236, 30)]),
}
def coeffs(dst, src):
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()
def make(out_dir):
    os.makedirs(out_dir, exist_ok=True); res = {}
    for pid, (f, quad, wm, holes) in CROPS.items():
        im = Image.open(os.path.join(ROOT, 'src-foto', f)).convert('RGB')
        W, H = 512, 256
        c = coeffs([(0, 0), (W, 0), (W, H), (0, H)], quad)
        out = im.transform((W, H), Image.PERSPECTIVE, c, Image.BICUBIC)
        # hide Street View UI pins / watermark with a blurred patch
        from PIL import ImageFilter, ImageDraw
        bl = out.filter(ImageFilter.GaussianBlur(14))
        for (hx, hy, hr) in holes:
            m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=255)
            out.paste(bl, (0, 0), m.filter(ImageFilter.GaussianBlur(3)))
        name = f'f_{pid}.jpg'; out.save(os.path.join(out_dir, name), quality=72)
        res[pid] = dict(tex='tex/' + name, w=wm)
    return res
if __name__ == '__main__':
    print(make(os.path.join(ROOT, 'site', 'tex')))
