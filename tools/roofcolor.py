"""Median roof colour per footprint from the reference orthophoto tiles in data-src/esri (colour only; imagery not published)."""
import glob, math, os
import numpy as np
from PIL import Image
from shapely.geometry import Point
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def roof_colors(B, polys):
    o = B['origin']; Z = 19
    files = glob.glob(f'{ROOT}/data-src/esri/19_*.jpg')
    xs = sorted({int(f.split('_')[1]) for f in files}); ys = sorted({int(f.split('_')[2].split('.')[0]) for f in files})
    mos = Image.new('RGB', ((xs[-1] - xs[0] + 1) * 256, (ys[-1] - ys[0] + 1) * 256))
    for f in files:
        try: mos.paste(Image.open(f), ((int(f.split('_')[1]) - xs[0]) * 256, (int(f.split('_')[2].split('.')[0]) - ys[0]) * 256))
        except Exception: pass
    A = np.asarray(mos).astype(int)
    def px(x, z):
        lat = o['lat'] - z / o['kz']; lng = o['lng'] + x / o['kx']; n = 2 ** Z
        return (lng + 180) / 360 * n * 256 - xs[0] * 256, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n * 256 - ys[0] * 256
    out = []
    for P in polys:
        ins = P.buffer(-1.2)
        if ins.is_empty: ins = P
        minx, minz, maxx, maxz = ins.bounds; samp = []
        for i in range(12):
            for j in range(12):
                x = minx + (maxx - minx) * (i + .5) / 12; z = minz + (maxz - minz) * (j + .5) / 12
                if ins.contains(Point(x, z)):
                    u, v = px(x, z)
                    if 0 <= int(v) < A.shape[0] and 0 <= int(u) < A.shape[1]: samp.append(A[int(v), int(u)])
        if len(samp) < 3: out.append(None); continue
        s = np.array(samp); br = s.sum(1); s = s[(br > np.percentile(br, 35))]  # drop shadowed samples
        out.append(tuple(int(v) for v in np.median(s, 0)))
    return out

def tree_candidates(B, region, exclude, spacing=5.5):
    """Tree positions from dark-green canopy pixels of the reference orthophoto inside `region` (positions only)."""
    o = B['origin']; Z = 19
    files = glob.glob(f'{ROOT}/data-src/esri/19_*.jpg')
    xs = sorted({int(f.split('_')[1]) for f in files}); ys = sorted({int(f.split('_')[2].split('.')[0]) for f in files})
    mos = Image.new('RGB', ((xs[-1] - xs[0] + 1) * 256, (ys[-1] - ys[0] + 1) * 256))
    for f in files:
        try: mos.paste(Image.open(f), ((int(f.split('_')[1]) - xs[0]) * 256, (int(f.split('_')[2].split('.')[0]) - ys[0]) * 256))
        except Exception: pass
    A = np.asarray(mos).astype(int)
    def px(x, z):
        lat = o['lat'] - z / o['kz']; lng = o['lng'] + x / o['kx']; n = 2 ** Z
        return (lng + 180) / 360 * n * 256 - xs[0] * 256, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n * 256 - ys[0] * 256
    from shapely.prepared import prep
    R = prep(region); E = prep(exclude)
    minx, minz, maxx, maxz = region.bounds
    gx = np.arange(minx, maxx, 1.0); gz = np.arange(minz, maxz, 1.0)
    M = np.zeros((len(gz), len(gx)), bool)
    for j, z in enumerate(gz):
        for i, x in enumerate(gx):
            u, v = px(x, z)
            if not (0 <= int(v) < A.shape[0] and 0 <= int(u) < A.shape[1]): continue
            r, g, b = A[int(v), int(u)]
            if g > r + 6 and g >= b and r + g + b < 330: M[j, i] = True
    # density in 5x5 window
    from numpy.lib.stride_tricks import sliding_window_view
    P = np.pad(M.astype(int), 2); D = sliding_window_view(P, (5, 5)).sum((2, 3))
    order = np.dstack(np.unravel_index(np.argsort(-D, axis=None), D.shape))[0]
    out = []
    for j, i in order:
        if D[j, i] < 17: break
        x, z = gx[i], gz[j]
        from shapely.geometry import Point as Pt
        p = Pt(x, z)
        if not R.contains(p) or E.contains(p): continue
        if any((x - a) ** 2 + (z - b) ** 2 < spacing ** 2 for a, b in out): continue
        out.append((float(x), float(z)))
    return out
