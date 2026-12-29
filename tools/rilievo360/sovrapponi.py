# disegna i ricalchi sopra le viste: g/g_X_Z.json su p36/X_Z_0.jpg -> ov/X_Z.jpg. I file si prendono dal ramo pubblico del gioco (--scarica)
import json, os, sys, glob, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
U = 'https://raw.githubusercontent.com/9rr22pfrdz-creator/albisola-mondo/%s/tools/rilievo/suolo/g_%s.json'
def scarica(ref):
    import urllib.request, urllib.error
    def f(n):
        try: b = urllib.request.urlopen(U % (ref, n), timeout=20).read(); json.loads(b); open('g/g_%s.json' % n, 'wb').write(b); return 1
        except urllib.error.HTTPError as e: return 0
    N = sorted({os.path.basename(q)[:-6] for q in glob.glob('p36/*_0.jpg')}); os.makedirs('g', exist_ok=True); [os.remove(q) for q in glob.glob('g/g_*.json')]
    with ThreadPoolExecutor(8) as p: print('scaricati', sum(p.map(f, N)), 'su', len(N))
C = dict(M=(0, 220, 255), R=(255, 160, 0), A=(60, 255, 60), I=(255, 60, 255), F=(0, 120, 255), N=(200, 200, 200), E=(0, 0, 0), S=(0, 0, 255), Z=(0, 0, 255), H=(255, 255, 0), P=(255, 60, 60), C=(0, 130, 0), D=(255, 60, 255))
def segna(n):
    o = cv2.imread('p36/%s_0.jpg' % n)
    if o is None: return
    d = json.load(open('g/g_%s.json' % n)); q = lambda L: np.array(L, float).round().astype(np.int32); T = lambda p: tuple(int(round(v)) for v in p); f = cv2.FONT_HERSHEY_SIMPLEX
    def linea(L, c, chiusa, sp=2): cv2.polylines(o, [q(L)], chiusa, (255, 255, 255) if c == (0, 0, 0) else (0, 0, 0), sp + 2, cv2.LINE_AA); cv2.polylines(o, [q(L)], chiusa, c, sp, cv2.LINE_AA)
    for i, e in enumerate(d['o']):
        t = e[0]; c = C.get(t); L = None
        try:
            if t in 'MAI': L = e[-1] if isinstance(e[-1][0], list) else e[-2]
            elif t in 'RFN': L = e[-1]
            if L: linea(L, c, True); m = np.mean(L, 0); m = L[0] if t == 'N' else m; cv2.putText(o, '%d%s %s' % (i, t, e[1] if t != 'N' else ''), T(m), f, .55, (0, 0, 0), 4); cv2.putText(o, '%d%s %s' % (i, t, e[1] if t != 'N' else ''), T(m), f, .55, c, 1); continue
            if t == 'S': linea(e[4], c, False, 1); p = e[4][0]
            elif t == 'E': linea(e[1], c, False, 3); p = e[1][0]
            elif t == 'C': linea(e[3], c, False, 3); p = e[3][0]
            elif t == 'H': linea(e[3], c, True, 1); p = e[3][0]
            elif t == 'P': linea(e[2], c, True, 2); p = e[2][0]
            elif t == 'D': cv2.circle(o, T(e[4]), int(e[5]), c, 2, cv2.LINE_AA); p = e[4]
            elif t == 'Z':
                a, b, g, h = [np.array(v, float) for v in e[1]]; k = next((v for v in e[2:] if isinstance(v, int)), 0) or max(1, round(np.hypot(*(b - a)) / 42.67)); p = a
                for j in range(k): u, v = (j + .25) / k, (j + .75) / k; linea([a + (b - a) * u, a + (b - a) * v, h + (g - h) * v, h + (g - h) * u], c, True, 1)
            elif t == 'T': cv2.arrowedLine(o, T(e[2]), T(e[1]), (0, 0, 255), 2); p = e[1]
            elif t in 'WG': cv2.arrowedLine(o, T(e[2]), T(e[3]), (0, 0, 255), 2); p = e[2]
            elif t == 'O': cv2.circle(o, T(e[2]), 8, (255, 0, 200), 2); p = e[2]; cv2.putText(o, e[1], (int(p[0]) + 10, int(p[1])), f, .42, (0, 0, 0), 3); cv2.putText(o, e[1], (int(p[0]) + 10, int(p[1])), f, .42, (255, 120, 255), 1)
            else: continue
            cv2.putText(o, str(i), (int(p[0]) + 3, int(p[1]) + 14), f, .42, (0, 0, 0), 3); cv2.putText(o, str(i), (int(p[0]) + 3, int(p[1]) + 14), f, .42, (255, 255, 255), 1)
        except Exception as x: print(n, i, t, repr(x)[:80])
    cv2.imwrite('ov/%s.jpg' % n, o, [1, 88]); return n
if __name__ == '__main__':
    A = sys.argv[1:]; os.makedirs('ov', exist_ok=True)
    if A and A[0] == '--scarica': scarica(A[1]); A = A[2:]
    N = A or [os.path.basename(q)[2:-5] for q in sorted(glob.glob('g/g_*.json'))]; print('sovrapposti', len([n for n in map(segna, N) if n]))
