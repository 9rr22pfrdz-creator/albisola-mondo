# un punto qualsiasi del mondo visto dagli scatti migliori: per le cose che non sono palazzi (giostre, chioschi, fontane, aiuole)
#   punto.py NOME X Z [LARGO]    fino a 8 viste da lati diversi in un foglio solo: s3/punto_NOME.jpg  (LARGO = metri da inquadrare, di norma 20)
import sys, numpy as np, cv2
import schede3 as Q, viste
nome, X, Z = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); LA = float(sys.argv[4]) if len(sys.argv) > 4 else 20
D = np.hypot(Q.PP[:, 0] - X, Q.PP[:, 1] - Z); T = []; V = []
for i in np.argsort(D):
    if D[i] > 80 or len(V) == 8: break
    if D[i] < 4 or any(np.hypot(*(Q.PP[i] - Q.PP[k])) < 7 for k in V): continue
    V.append(i)
for i in V:
    n, f = Q.PK[i]; az = np.arctan2(X - Q.PP[i, 0], -(Z - Q.PP[i, 1])); fov = np.degrees(2 * np.arctan(LA / 2 / D[i])) + 8
    o, _ = viste.vista(n, f, az, min(110, max(28, fov)), 940, 560, .12); cv2.putText(o, '%s_%d  a %.0f m da (%.0f, %.0f)' % (n, f, D[i], *Q.PP[i]), (8, 22), 0, .6, (0, 0, 255), 2); T.append(o)
print(len(V), 'viste, la piu vicina a', round(float(D.min()), 1), 'm')
if T:
    if len(T) % 2: T.append(np.full_like(T[0], 255))
    cv2.imwrite('s3/punto_%s.jpg' % nome, np.vstack([np.hstack(T[k:k + 2]) for k in range(0, len(T), 2)]), [1, 88])
