# quali vie hanno i video: copertura.py net.json x0 z0 x1 z1 → metri coperti via per via (il resto si fa da carta e ortofoto) e mappa copertura.jpg
import json, sys, numpy as np, cv2
net = json.load(open(sys.argv[1])); x0, z0, x1, z1 = map(float, sys.argv[2:6]); P = []
for v in json.load(open('pose.json')): P += [(p[1], p[2]) for p in v['p']]
P = np.array(P); P = P[(P[:, 0] > x0 - 30) & (P[:, 0] < x1 + 30) & (P[:, 1] > z0 - 30) & (P[:, 1] < z1 + 30)]; k = .6; T = lambda x, z: (int((x - x0) * k), int((z - z0) * k))
im = np.full((int((z1 - z0) * k), int((x1 - x0) * k), 3), 255, np.uint8); V = {}
for i, e in enumerate(net['edges']):
    q = np.array(e[9]).reshape(-1, 3)[:, :2]; m = q.mean(0)
    if not (x0 < m[0] < x1 and z0 < m[1] < z1) or e[7] & (8 | 64): continue
    for a, b in zip(q, q[1:]):
        d = np.hypot(*(b - a)); n = max(1, int(d / 5))
        for t in range(n):
            c = a + (b - a) * (t + .5) / n; s = np.hypot(*(P - c).T).min() < 9 if len(P) else False; u = V.setdefault(net['names'][e[2]] or '(senza nome)', [0, 0]); u[0] += d / n; u[1] += d / n * s
            cv2.circle(im, T(*c), 2, (60, 170, 0) if s else (0, 0, 230), -1)
    if e[2]: cv2.putText(im, net['names'][e[2]].replace('Via ', '')[:20], T(*m), 0, .34, (90, 0, 90), 1, cv2.LINE_AA)
cv2.imwrite('copertura.jpg', im); print('scatti', len(P))
for n, (a, b) in sorted(V.items(), key=lambda q: -q[1][0]): print('%s %d/%d' % (n, b, a), end=' | ')
print('\nin tutto', int(sum(b for a, b in V.values())), 'm su', int(sum(a for a, b in V.values())))
