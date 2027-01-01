# i bracci d'incrocio visti dagli scatti, girati nel verso di chi arriva: le righe a terra si leggono e si misurano da qui (gt101). Sul Mac, dalla cartella della zona:
#   ../ve/bin/python ../incroci.py ZONA K N     fogli s3/inc_ZONA_K_*.jpg, quattro bracci a foglio; a sinistra due scatti dall'alto (x a destra dell'asse della via, y avanti,
#   zero = linea dell'incrocio nella rete; quadretti da 1 m; in azzurro quello che il gioco ha gia'), a destra la stessa via guardata in avanti
import sys, json, os, numpy as np, cv2
from pannello3 import *
ZONA, K, N = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); QUI = os.path.dirname(os.path.abspath(__file__)); L = [q for q in json.load(open(QUI + '/incroci.json')) if q['zona'] == ZONA][K::N]; Q = np.array(E['Q'])[:, [0, 2]]; PPM = 34; X0, X1, Y0, Y1 = -6., 6., -10., 4.; R = []; senza = []
for q in L:
    c = np.array([q['x'], q['z']]); u = np.array([np.sin(q['a']), np.cos(q['a'])]); r = np.array([-u[1], u[0]]); d = Q - c; al = d @ u; la = d @ r; C = []
    for i in range(len(Q)):
        if not (BU[i] or AF.get(E['K'][i], 12) >= 12) or abs(al[i] + 2.5) > 13 or abs(la[i]) > 9: continue
        C.append((abs(np.hypot(al[i] + 2.5, la[i]) - 5.5) + (0 if BU[i] else 4), i))
    C.sort(); V = []
    for _, i in C:
        if all(np.hypot(*(Q[i] - Q[k])) > 2.5 for k in V): V.append(i)
        if len(V) == 2: break
    if not V: senza.append(q['id']); continue
    W, H = int((X1 - X0) * PPM), int((Y1 - Y0) * PPM); x, y = np.meshgrid(X0 + np.arange(W) / PPM, Y1 - np.arange(H) / PPM); riga = []
    def ritocca(o, t): return np.clip(o * np.array(t[:3]), 0, 255).astype(np.uint8)
    for i in V:
        wx = c[0] + u[0] * y + r[0] * x - Q[i, 0]; wz = c[1] + u[1] * y + r[1] * x - Q[i, 1]; p = fondo(i); o = ritocca(colori(i, wx, p[0] + p[1] * wx + p[2] * wz, wz), TI['%s_%d' % E['K'][i]]); px = lambda a, b: (int((a - X0) * PPM), int((Y1 - b) * PPM))
        for m in range(int(X0), int(X1) + 1): cv2.line(o, px(m, Y1), px(m, Y1 - (.5 if m % 2 == 0 else .25)), (0, 0, 255), 1); m % 2 == 0 and cv2.putText(o, str(m), (px(m, Y1)[0] - 6, 30), 0, .42, (0, 0, 255), 1, 16)
        for m in range(int(Y0), int(Y1) + 1): cv2.line(o, px(X0, m), px(X0 + (.5 if m % 2 == 0 else .25), m), (0, 0, 255), 1); m % 2 == 0 and cv2.putText(o, str(m), (18, px(X0, m)[1] + 4), 0, .42, (0, 0, 255), 1, 16)
        for t, w, P in q['g']:
            pt = np.array([px(P[k], P[k + 1]) for k in range(0, len(P), 2)], np.int32)
            if len(pt) == 1: cv2.putText(o, str(t), tuple(int(v) for v in pt[0]), 0, .4, (255, 200, 0), 1, 16); cv2.circle(o, tuple(int(v) for v in pt[0]), 4, (255, 200, 0), 1)
            else: cv2.polylines(o, [pt], False, (255, 200, 0), 1, 16)
        cv2.putText(o, '%d m' % round(float(np.hypot(al[i], la[i]))), (W - 50, H - 8), 0, .45, (0, 0, 255), 1, 16); riga.append(o)
    while len(riga) < 2: riga.append(np.full((H, W, 3), 235, np.uint8))
    D = sorted((abs(al[i] + 9) + 2 * abs(la[i] - .8), i) for _, i in C if al[i] < -3.5 and abs(la[i]) < 5) or [(0, V[0])]; i = D[0][1]; FW = 620; av, de = u, r; F = FW / 2 / np.tan(np.radians(46)); a_, b_ = np.meshgrid((np.arange(FW) - FW / 2) / F, (np.arange(H) - H * .33) / F)
    f = ritocca(colori(i, av[0] + a_ * de[0], -b_, av[1] + a_ * de[1]), TI['%s_%d' % E['K'][i]]); cv2.putText(f, '%d m prima' % round(-float(al[i])), (8, H - 10), 0, .55, (0, 0, 255), 1, 16); riga.append(f)
    o = np.hstack(riga); cv2.rectangle(o, (0, H - 24), (330, H), (255, 255, 255), -1); cv2.putText(o, 'n. %d  larga %.1f %s%s' % (q['id'], q['hw'] * 2, 'senso unico ' if q['ow'] else '', 'rotonda' if q['ring'] else ''), (4, H - 7), 0, .5, (0, 0, 0), 1, 16); R.append(o)
for k in range(0, len(R), 4): cv2.imwrite('s3/inc_%s_%d_%02d.jpg' % (ZONA, K, k // 4), np.vstack(R[k:k + 4]), [1, 84])
print(ZONA, K, 'bracci', len(L), 'visti', len(R), 'senza scatti', senza)
