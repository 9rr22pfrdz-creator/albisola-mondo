import sys; from pannello3 import *; from pannello import griglia
os.makedirs('prova36', exist_ok=True)
for t in sys.argv[1:]:
    x0, z0 = map(int, t.split('_')); o, p, c, n = mosaico(x0, z0, 36, 30, 1536 / 36); cv2.imwrite('prova36/%s.jpg' % t, griglia(o.copy(), x0, z0, 36, 30, 1536 / 36), [1, 88]); print(t, round(c, 2), n)
