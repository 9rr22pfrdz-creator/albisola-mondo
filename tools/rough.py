"""Controllo delle strade: misura quanto è percorribile l'asfalto sul terreno costruito.

Uso:  GT_DUMP=/percorso/prefisso GT_STOP=1 python3 tools/build_world.py   (scrive prefisso_H.npy e prefisso_roads.pkl)
      python3 tools/rough.py /percorso/prefisso [quanti punti peggiori] [x z raggio]

Su ogni carreggiata a raso campiona ogni metro tre tracce (asse e i due lati a 0.8 della semilarghezza) e i due bordi
dell'asfalto, e conta i metri con:
  ripido   pendenza lungo la strada oltre il 28 % su una base di 3 m
  gobba    scarto dalla corda di 12 m oltre 0.4 m (dosso o cunetta che una strada vera non ha)
  sbieco   pendenza trasversale tra i due lati oltre il 12 %
  bordo    bordo dell'asfalto più alto o più basso dell'asse di oltre 0.5 m (asfalto che sale sulla parete o cade nel fosso)
Poi elenca i punti peggiori (celle di 30 m) con coordinate e via.
"""
import sys, pickle, math, collections
import numpy as np

pre = sys.argv[1]; NTOP = int(sys.argv[2]) if len(sys.argv) > 2 else 25
FOCUS = tuple(float(v) for v in sys.argv[3:6]) if len(sys.argv) >= 6 else None
H = np.load(pre + '_H.npy'); D = pickle.load(open(pre + '_roads.pkl', 'rb'))
X0, Z0, GS = D['x0'], D['z0'], D['gs']; NZ, NX = H.shape

def hat(x, z):
    fx = np.clip((x - X0) / GS, 0, NX - 1.001); fz = np.clip((z - Z0) / GS, 0, NZ - 1.001)
    i = fx.astype(int); j = fz.astype(int); u = fx - i; v = fz - j
    return (H[j, i] * (1 - u) + H[j, i + 1] * u) * (1 - v) + (H[j + 1, i] * (1 - u) + H[j + 1, i + 1] * u) * v

def resample(xy, step=1.0):
    xy = np.asarray(xy, float); seg = np.hypot(*np.diff(xy, axis=0).T); s = np.r_[0, np.cumsum(seg)]; L = s[-1]
    if L < 4: return None
    t = np.arange(0, L + 1e-6, step)
    x = np.interp(t, s, xy[:, 0]); z = np.interp(t, s, xy[:, 1])
    tx = np.gradient(x, t); tz = np.gradient(z, t); n = np.hypot(tx, tz) + 1e-9
    return t, x, z, tx / n, tz / n

TOT = collections.Counter(); KM = 0.0
CELL = collections.defaultdict(lambda: [0.0, collections.Counter(), None, 0.0])
ROWS = []
for r in D['roads']:
    if r['bridge'] or r['prof'] is None: continue
    rs = resample(r['xy'])
    if rs is None: continue
    t, x, z, tx, tz = rs
    hw = np.asarray(r['hw2'])[np.minimum(len(r['hw2']) - 1, (t / 2.0).astype(int))]
    ok = np.ones(len(t), bool)
    for a, b in r['skip']: ok &= ~((t >= a - 1) & (t <= b + 1))
    ok &= (x > X0 + 8) & (x < X0 + (NX - 4) * GS) & (z > Z0 + 8) & (z < Z0 + (NZ - 4) * GS)
    hc = hat(x, z)
    ix = np.minimum(len(r['hw2']) - 1, (t / 2.0).astype(int))   # larghezza per lato, se i bordi sono stati rifilati
    wl = np.asarray(r['hwL'])[ix] if r.get('hwL') is not None else hw; wr = np.asarray(r['hwR'])[ix] if r.get('hwR') is not None else hw
    hl = hat(x + tz * wl * 0.8, z - tx * wl * 0.8); hr_ = hat(x - tz * wr * 0.8, z + tx * wr * 0.8)
    el = hat(x + tz * (wl - 0.1), z - tx * (wl - 0.1)); er = hat(x - tz * (wr - 0.1), z + tx * (wr - 0.1))
    n = len(t); flag = np.zeros((4, n));
    # ripido: base 3 m, sulle tre tracce
    for hh in (hc, hl, hr_):
        g = np.zeros(n); g[:-3] = np.abs(hh[3:] - hh[:-3]) / 3.0
        flag[0] = np.maximum(flag[0], np.where(g > 0.28, g - 0.28, 0) * 4)
    # gobba: scarto dalla corda di 12 m
    if n > 13:
        for hh in (hc, hl, hr_):
            dv = np.zeros(n)
            for k in range(1, 12):
                dv[:-12] = np.maximum(dv[:-12], np.abs(hh[k:n - 12 + k] - (hh[:-12] * (12 - k) + hh[12:] * k) / 12.0))
            ex = np.where(dv > 0.4, dv - 0.4, 0); e2 = np.zeros(n); e2[6:] = ex[:-6]
            flag[1] = np.maximum(flag[1], e2)
    cs = np.abs(hl - hr_) / (0.8 * (wl + wr)); flag[2] = np.where(cs > 0.12, cs - 0.12, 0) * 4
    ed = np.maximum(np.abs(el - hc), np.abs(er - hc)); flag[3] = np.where(ed > 0.5, ed - 0.5, 0)
    flag *= ok
    KM += ok.sum() / 1000.0
    for q, nm in enumerate(('ripido', 'gobba', 'sbieco', 'bordo')): TOT[nm] += int((flag[q] > 0).sum())
    TOT['qualsiasi'] += int((flag.max(axis=0) > 0).sum())
    sev = flag.sum(axis=0)
    for k in np.flatnonzero(sev > 0):
        c = CELL[(int(x[k] // 30), int(z[k] // 30))]
        c[0] += float(sev[k])
        for q, nm in enumerate(('ripido', 'gobba', 'sbieco', 'bordo')):
            if flag[q, k] > 0: c[1][nm] += 1
        if sev[k] > c[3]: c[3] = float(sev[k]); c[2] = (round(float(x[k]), 1), round(float(z[k]), 1), r['name'] or r['hw'], r['id'], r['hw'])
    if FOCUS and np.any(np.hypot(x - FOCUS[0], z - FOCUS[1]) < FOCUS[2]):
        m = np.hypot(x - FOCUS[0], z - FOCUS[1]) < FOCUS[2]
        ROWS.append((r, t[m], x[m], z[m], hc[m], hl[m], hr_[m], el[m], er[m], np.interp(t[m], r['prof'][0], r['prof'][1]), flag[:, m]))

print(f'strade a raso controllate: {KM:.1f} km')
for nm in ('ripido', 'gobba', 'sbieco', 'bordo', 'qualsiasi'): print(f'  {nm:10s} {TOT[nm]:7d} m  ({TOT[nm] / (KM * 10):.2f} %)')
print('punti peggiori (cella di 30 m: gravità, metri per tipo, punto peggiore x z, via, id):')
for (ci, cj), c in sorted(CELL.items(), key=lambda kv: -kv[1][0])[:NTOP]:
    print(f'  {c[0]:7.1f}  {dict(c[1])}  {c[2]}')
if FOCUS:
    for r, t, x, z, hc, hl, hr_, el, er, pf, fl in ROWS:
        print(f"\n{r['id']} {r['name']} {r['hw']} w={r['w']} under={r['under']} rb={r['rb']} skip={r['skip']}")
        for k in range(0, len(t), 2):
            print(f'  s={t[k]:6.1f} ({x[k]:7.1f},{z[k]:7.1f}) prof {pf[k]:6.2f} asse {hc[k]:6.2f} sx {hl[k]:6.2f} dx {hr_[k]:6.2f} bordi {el[k]:6.2f} {er[k]:6.2f}  ' + ''.join('RGSB'[q] if fl[q, k] > 0 else '.' for q in range(4)))
