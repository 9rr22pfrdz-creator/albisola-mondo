"""Albisola Capo, settore nord-ovest delle vie a sezioni dritte (gt83): via Mariconi, il piazzale in fondo, la via che scende alla curva, via dei Levantino con la rotatoria. Formato in vie_dritte.py.
Fronti dalla carta e dalle piante dei palazzi, larghezze dagli scatti singoli; a ovest di x=-240 gli scatti stanno 2-3 m fuori posto e la posizione viene dall'ortofoto."""
import math
from vie_dritte import Via
R, A, G, B, D1 = 3, 17, 16, 11, [1.0, 1.0]   # autobloccanti rossi, asfalto rosso, autobloccanti grigi, asfalto di marciapiede
def dash(o, s0, s1, tr=D1): return (o, s0, s1, 'b', 12, tr)
def arco(K, a, b, r, piu=0, n=14):   # spigolo K fra due cordoli che partono nei versi a e b: i punti dell'arco di raggio r che li raccorda (piu = stesso centro, raggio cresciuto)
    n1, n2 = math.hypot(*a), math.hypot(*b); a, b = (a[0] / n1, a[1] / n1), (b[0] / n2, b[1] / n2); t = math.acos(a[0] * b[0] + a[1] * b[1]) / 2; k = (a[0] + b[0], a[1] + b[1]); m = math.hypot(*k); d = r / math.sin(t)
    c = (K[0] + k[0] / m * d, K[1] + k[1] / m * d); p, q = ((K[0] + v[0] * r / math.tan(t), K[1] + v[1] * r / math.tan(t)) for v in (a, b)); g0 = math.atan2(p[1] - c[1], p[0] - c[0]); g = (math.atan2(q[1] - c[1], q[0] - c[0]) - g0 + math.pi) % (2 * math.pi) - math.pi
    return [(c[0] + (r + piu) * math.cos(g0 + g * i / n), c[1] + (r + piu) * math.sin(g0 + g * i / n)) for i in range(n + 1)]
def centro(k):   # centro dell'arco che passa per primo, medio e ultimo punto
    (a, b), (c, d), (e, f) = k[0], k[7], k[-1]; g = 2 * (a * (d - f) + c * (f - b) + e * (b - d)); A2, C2, E2 = a * a + b * b, c * c + d * d, e * e + f * f
    return ((A2 * (d - f) + C2 * (f - b) + E2 * (b - d)) / g, (A2 * (e - c) + C2 * (a - e) + E2 * (c - a)) / g)
def incrocio(v, o, w, q):   # dove si tagliano il filo o della via v e il filo q della via w (primo tratto di ciascuna)
    (x, z), (u, h), (X, Z), (U, H) = v.p(1, o), v.u[0], w.p(1, q), w.u[0]; k = ((X - x) * H - (Z - z) * U) / (u * H - h * U); return (x + u * k, z + h * k)

VIE = [
 # via Mariconi, da corso Mazzini verso ovest: una corsia sola verso il corso, sosta a sinistra
 dict(n='no_mar_e', asse=[(-141.7, 396.6), (-181, 410.75), (-207, 416.4), (-227.2, 421.4)],
  fs=[(7.5, 5.7), (26.2, 6.45), (26.3, 4.0), (84, 4.0)], fd=[(9.5, 6.7), (12, 6.65), (23.6, 6.4), (23.7, 3.9), (50, 3.75), (63.4, 3.75), (76, 3.75), (89, 2.25)],
  cs=[(2, 3.0), (83.5, 3.0)], cd=[(2, 2.7), (12, 2.7), (12.1, 6.75), (23.6, 6.5), (23.7, 2.6), (63.4, 2.6), (63.5, 3.8), (76, 3.8), (89, 2.3)], ms=[(0, 26.3, G), (26.3, 90, B)], md=A,
  sosta=[('s', 'linea', 13, 24.5, 'b', dict(prof=2.0, verso=-1, tratto=D1)), ('s', 'linea', 30, 45.5, 'b', dict(prof=2.0, verso=-1, tratto=D1)), ('s', 'moto', 47, 58, 'b', dict(prof=1.9)), ('s', 'linea', 60, 71, 'b', dict(prof=2.0, verso=-1, tratto=D1))],
  righe=[dash(2.3, 12, 63), (2.6, 63.4, 75.4, 'b', 12, 0)], scivoli=[('s', 26.6, 29.8), ('d', 58.2, 63)], strisce=[(8.3, 3), (76.8, 2.6, dict(o1=2.4))], stop=[(12.2, .6, -1)]),
 dict(n='no_mar_p', solo=1, asse=[(-141.7, 396.6), (-181, 410.75)], cs=[(0, 0), (30, 0)], cd=[(0, 6.3), (30, 6.3)], sosta=[('d', 'linea', 14.6, 20, 'b', dict(prof=2.0, senza='tutto', occ=1, verso=-1))]),
 # la stradina fra gli orti e i palazzi: corsia sola verso est, striscia pedonale a destra
 dict(n='no_mar_o', asse=[(-227.2, 421.4), (-259, 429.6), (-303.5, 437.2)],
  fs=[(5.2, 2.65), (16.4, 3.65), (16.5, 1.9), (50.5, 1.9), (50.6, 2.8), (77, 2.8)], fd=[(.3, 2.35), (2.4, 4.3), (74, 4.3)],
  cs=[(5.2, 1.3), (16.4, 2.3), (16.5, 2.0), (50.5, 2.0), (50.6, 2.9), (77, 2.9)], cd=[(.3, 2.0), (77, 2.0)], ms=R, md=19,
  sosta=[('s', 'linea', 53.4, 69.4, 'b', dict(prof=1.85, senza='tutto', verso=-1))], righe=[(1.1, 3, 74, 'b', 12, 0)]),
 # posti contro i palazzi: cortile a meta' della stradina, piazzale in fondo (davanti alla casa e lungo il giardino)
 dict(n='no_cort_o', solo=1, asse=[(-244.8, 430.0), (-253.8, 433.2)], cs=[(0, 4.8), (10, 4.8)], cd=[(0, 0), (10, 0)], sosta=[('s', 'pettine', .7, 8.8, 'b', dict(prof=4.7, senza='tutto'))]),
 dict(n='no_piaz_o', solo=1, asse=[(-310.86, 443.4), (-308.7, 451.35)], cs=[(-3, 0), (9, 0)], cd=[(-3, 5.7), (9, 5.7)], sosta=[('d', 'pettine', -2.4, 5, 'b', dict(prof=4.8)), ('d', 'moto', 5.2, 8, 'b', dict(prof=2.0))]),
 dict(n='no_piaz_e', solo=1, asse=[(-304.9, 440.7), (-304.1, 459.7)], cs=[(0, 2.95), (19, 2.95)], cd=[(0, 0), (19, 0)], sosta=[('s', 'linea', 1, 17.6, 'b', dict(prof=2.05, tratto=D1))]),
 # dal piazzale verso ovest
 dict(n='no_fondo', asse=[(-308.6, 456.15), (-346, 467.6)],
  fs=[(5.5, 6.7), (39, 6.7)], fd=[(6.1, 4.8), (25.5, 4.8), (25.6, 3.1), (39, 3.1)], cs=[(0, 3.2), (11, 3.2), (11.1, 5.25), (39, 5.25)], cd=[(0, 3.2), (39, 3.2)], ms=R, md=A,
  sosta=[('s', 'linea', 11.6, 22, 'b', dict(prof=2.05)), ('s', 'linea', 32, 38.5, 'b', dict(prof=2.05))],
  righe=[(2.8, 6, 25.5, 'b', 12, 0), dash(0, 1.5, 6.6), dash(0, 11, 30), dash(-2.85, 22, 32)], scivoli=[('s', 24, 31)], strisce=[(8.8, 3)], frecce=[('freccia', 28.4, 1.5, 1)]),
 # la via che scende alla curva: due sensi, sosta a sinistra coi posti fra le aiuole, muri bianchi a destra
 dict(n='no_cade', asse=[(-308.6, 454.9), (-287.93, 515)],
  fs=[(5.6, 6.7), (50.5, 6.7)], fd=[(8.5, 5.6), (52.5, 5.6)], cs=[(3, 3.1), (15, 3.1), (15.1, 5.0), (49.2, 5.0), (49.3, 3.1), (62, 3.1)], cd=[(3, 3.1), (62, 3.1)], ms=R, md=R,
  sporgenze=[('s', 23.9, 2.2, 3.1, 'terra'), ('s', 36.4, 2.2, 3.1, 'prato')],
  sosta=[('s', 'linea', 15.6, 22.6, 'b', dict(prof=2.05, verso=-1, tratto=D1)), ('s', 'linea', 25.2, 35.2, 'b', dict(prof=2.05, verso=-1, tratto=D1)), ('s', 'linea', 37.6, 47.4, 'b', dict(prof=2.05, verso=-1, tratto=D1)), ('s', 'moto', 47.6, 49, 'b', dict(prof=2.0))],
  righe=[(0, 12.4, 28, 'b', 12, 0), (0, 3.6, 9, 'b', 12, 0), (0, 55.6, 60.6, 'b', 12, 0), (2.7, 12.4, 52.6, 'b', 12, 0)], strisce=[(10.7, 2.8), (54.1, 2.8)], stop=[(6.6, -1.55, -1), (57.9, 1.55, 1)], frecce=[('freccia', 17.7, -1.5, -1)]),
 # via dei Levantino da corso Mazzini alla rotatoria: due sensi, la sosta passa dal lato destro al sinistro e le corsie si spostano
 dict(n='no_lev_e', asse=[(-118.8, 453.8), (-204.2, 485.8)],
  fs=[(8.0, 5.8), (33, 5.8), (42, 6.05), (54, 6.0), (64, 5.8), (76, 5.25), (82, 5.0), (87.5, 4.9)], fd=[(9.3, 6.0), (24, 5.6), (36, 5.3), (54, 5.3), (66, 5.0), (75, 4.7), (84.5, 4.4), (89.5, 4.2)],
  cs=[(3, 2.4), (9.4, 2.4), (10, 3.0), (12.8, 3.0), (13.6, 4.6), (36.4, 4.6), (36.5, 3.9), (63.8, 3.9), (63.9, 4.3), (76.5, 4.15), (91.2, 3.7)], cd=[(3, 4.6), (24, 4.3), (36, 4.0), (54, 4.0), (66, 3.7), (75, 3.4), (84.5, 3.1), (91.2, 2.9)], ms=A, md=A,
  sosta=[('d', 'linea', 13.8, 28.6, 'b', dict(prof=2.1, tratto=D1)), ('s', 'moto', 37.2, 43.8, 'b', dict(prof=1.95)), ('s', 'linea', 48.6, 54, 'g', dict(prof=1.95)), ('s', 'linea', 55.4, 63.4, 'b', dict(prof=1.95)), ('s', 'linea', 64.6, 75.6, 'b', dict(prof=2.2))],
  righe=[(-1.95, 43.8, 48.6, 'b', 12, 0)], sporgenze=[], scivoli=[('s', 30.5, 35.5), ('d', 29, 33.4)], strisce=[(11.2, 3), (78.1, 3)], denti=[(82.4, .7, 3.0, 1)], stop=[(8.5, -1.05, -1)]),
 # posti privati nel cortile fra i due palazzi a destra
 dict(n='no_cortile', solo=1, asse=[(-118.8, 453.8), (-204.2, 485.8)], cs=[(40, 0), (60, 0)], cd=[(40, 10.2), (60, 10.2)], sosta=[('d', 'pettine', 46.8, 52, 'g', dict(prof=4.9))]),
 # via dei Levantino dalla rotatoria alla curva: corsia sola, sosta da tutt'e due i lati
 dict(n='no_lev_o', asse=[(-204.2, 485.8), (-288.4, 515)],
  fs=[(3.4, 5.9), (15, 6.2), (30, 6.6), (61.5, 6.7)], fd=[(4.6, 4.85), (55.6, 4.85), (55.7, 8.1), (64.4, 8.1), (64.5, 9.2), (77.6, 9.2)],
  cs=[(0, 4.2), (11.4, 4.2), (11.5, 3.85), (62.5, 3.85)], cd=[(0, 3.2), (11.4, 3.2), (11.5, 3.8), (54.9, 3.8), (55.0, 1.2), (89, 1.2)], ms=[(0, 13.6, A), (13.6, 90, 10)], md=[(0, 52, B), (52, 90, R)],
  sosta=[('s', 'linea', 12, 18, 'b', dict(prof=2.0)), ('s', 'linea', 28.6, 35.4, 'b', dict(prof=2.0)), ('s', 'linea', 37, 54, 'b', dict(prof=2.0)), ('d', 'linea', 12, 18.4, 'b', dict(prof=1.9, tratto=D1)), ('d', 'linea', 25.4, 37.4, 'b', dict(prof=1.9, tratto=D1)), ('d', 'linea', 38, 48.6, 'g', dict(prof=1.9))],
  righe=[dash(-1.55, 12, 54), (.8, 60, 78, 'b', 12, 0)], scivoli=[('s', 21.7, 25), ('d', 19.4, 24.6), ('d', 49.2, 53.4)], strisce=[(8.5, 3), (57.8, 2.6)]),
 # via dei Levantino dalla curva verso ovest, lungo il capannone
 dict(n='no_lev_f', asse=[(-285.2, 516.25), (-338.4, 537.35)],
  fs=[(-2.2, 4.65), (11.6, 4.65), (11.7, 5.6), (57.2, 5.6)], fd=[(13, 9.9), (43, 9.9), (43.1, 9.0), (57.2, 9.0)], cs=[(-2.2, 3.15), (57.2, 3.15)], cd=[(0, 3.15), (15.6, 3.15), (15.7, 5.6), (57.2, 5.6)], ms=R, md=R,
  sporgenze=[('d', 24.4, 2.6, 3.2, 'prato'), ('d', 38.6, 2.6, 3.2, 'prato'), ('d', 52.8, 2.6, 3.2, 'prato')],
  sosta=[('d', 'linea', a, b, 'b', dict(prof=2.4, tratto=D1)) for a, b in ((17, 22.8), (26, 37), (40.2, 51.2))], righe=[(-2.75, 0, 57.2, 'b', 12, 0), dash(0, 3, 10.4), dash(0, 14, 24)], strisce=[(12.2, 3)]),
 # la via che dalla curva scende a sud: due sensi, sosta blu a sinistra
 dict(n='no_curva', asse=[(-269.1, 508.45), (-253, 555.2)],
  fs=[(4, 8.0), (40.6, 8.0)], fd=[(16.1, 5.3), (41, 5.3)], cs=[(0, 4.6), (9.9, 4.6), (10, 5.6), (43.2, 5.6)], cd=[(0, 3.8), (43.2, 3.8)], ms=R, md=R,
  sporgenze=[('s', 41.9, 3.4, 3.4, None), ('s', 37.2, 6.6, 6.5, None), ('d', 37.4, 6, 4.7, None)],
  sosta=[('s', 'linea', 10.4, 40, 'u', dict(prof=2.3))], righe=[dash(-3.05, 10.4, 40), dash(0, 18, 38), (3.4, 16, 43, 'b', 12, 0)], denti=[(8.6, -4.2, -1.3, -1)]),
]

def DIETRO(v, lato, s0, s1, prof=7):   # striscia dietro i fronti, da ripulire dal ricalco di prima
    k = 1 if lato == 'd' else -1; f = [q for q in v.filo(v.d['f' + lato], k, s0, s1)]; return [tuple(v.p(s, o - k * .1)) for s, o in f] + [tuple(v.p(s, o + k * prof)) for s, o in reversed(f)]

def ALTRO(V):
    me, mo, fo, ca, le, lo, lf, cu = (V['no_' + k] for k in ('mar_e', 'mar_o', 'fondo', 'cade', 'lev_e', 'lev_o', 'lev_f', 'curva'))
    P = lambda v, *k: [tuple(float(c) for c in v.p(*z)) for z in k]; giu = lambda v: (float(v.u[0][0]), float(v.u[0][1])); su = lambda v: (-float(v.u[0][0]), -float(v.u[0][1]))
    # curva grande attorno al recinto del capannone: cordolo a raggio 11, muro a raggio 9,5
    I, J = incrocio(lf, -3.15, cu, 3.8), incrocio(lf, -4.65, cu, 5.3); C1, C2 = arco(I, giu(lf), giu(cu), 11), arco(J, giu(lf), giu(cu), 9.5)
    # angoli larghi del crocicchio in fondo: via che scende con le due vie
    K1, K2, K3, K4 = incrocio(ca, 3.1, lf, 3.15), incrocio(ca, -3.1, lo, 1.2), incrocio(ca, 3.1, fo, -3.2), incrocio(cu, -4.6, lo, -3.85)
    a1, a2, a3, a4 = arco(K1, su(ca), giu(lf), 6), arco(K2, su(ca), su(lo), 6), arco(K3, giu(ca), giu(fo), 6), arco(K4, giu(cu), su(lo), 3.5)
    # piazzale fra i palazzi in fondo a via Mariconi: posti a pettine contro la casa, in fila a est
    PZ = [(-327.2, 437.7), (-324.7, 447.2), (-316.65, 444.95), (-314.45, 452.9), *P(fo, (5, 3.2), (5, -3)), *P(ca, (9.5, 0), (9.5, -3.1), (5.8, -3.1)), (-301.1, 459.4), (-301.9, 440.3), (-297.3, 440.3), *P(mo, (70, -2.9), (74, 2.0)), (-318, 435.6), (-325.7, 436.4)]
    PD = PZ[:9] + P(ca, (9.5, -6.7), (5.8, -6.7)) + [(-298.6, 457), (-299.4, 440.6), (-299.4, 440.3), (-297.3, 440.3)] + P(mo, (70, -2.9), (72, 4.3)) + [(-318, 433.8), (-326, 434.4)]
    CO = [(-243.2, 427.4), (-243.5, 429.6), (-241, 436.6), (-247.3, 438.8), (-255, 441), (-256.7, 431.6), (-254.6, 427.4)]   # cortile coi posti fra i due palazzi
    BD = P(le, (45.2, 3.6), (53.8, 3.6), (54, 5), (52.6, 15.6), (46.4, 15.6), (45.2, 5))   # cortile privato a destra
    # rotatoria: gli spigoli dei quattro palazzi e i marciapiedi che li girano
    al, md = Via(dict(n='al', asse=[(-227.3, 421), (-201.0, 486)])), Via(dict(n='md', asse=[(-206.3, 479.8), (-186.7, 532)]))
    SP = [arco(incrocio(*k), da, a, 2.6) for k, da, a in (((al, 6.8, lo, 3.2), su(al), giu(lo)), ((lo, -4.2, md, 5.3), giu(lo), giu(md)), ((md, -4.6, le, -3.7), giu(md), su(le)), ((le, 2.95, al, -3.1), su(le), su(al)))]
    RC = [q for k in SP for q in k]; RO = [*P(al, (62, 9.6), (62, -5.45)), incrocio(le, 4.4, al, -5.45), incrocio(md, -6.8, le, -5.0), *P(md, (13, -6.8), (13, 6.65)), incrocio(lo, -5.9, md, 6.65), incrocio(al, 9.7, lo, 4.85)]; c = (-204.2, 485.8)
    disco = lambda r: [(c[0] + r * math.cos(i * math.pi / 12), c[1] + r * math.sin(i * math.pi / 12)) for i in range(25)]
    # aiuola e cordolo dell'angolo ovest, e piazzetta fino ai muretti
    W1 = P(ca, (51, 3.1), (51, 5.6), (52.5, 5.6)) + [(-304.4, 508.2)] + P(lf, (22.5, 9.9), (22.5, 5.6), (13, 3.15)) + [K1]
    E1 = P(ca, (49, -3.1), (49, -6.7)) + [(-279.6, 499.2), (-277.2, 501.6)] + P(lo, (77.6, 9.2), (60, 8.1), (60, 1.2)) + [K2]
    N1 = P(fo, (9, -3.2), (9, -6.7), (15.4, -6.7), (15.4, -9), (4, -13.6)) + P(ca, (15.5, 5.6), (15.5, 3.1)) + [K3]
    ISO = [incrocio(cu, 1.0, lo, -2.3), *P(cu, (8.7, 1.0)), *P(cu, (9.2, 1.8)), *P(lo, (76.2, -2.9)), *P(lo, (75.8, -2.3))]
    ZE = [*P(lo, (76.2, -2.9)), *P(lo, (75.8, -2.25), (80, -2.2)), *arco(I, giu(lf), giu(cu), 11, 3.2)[4:14], *P(cu, (15.4, .6), (9.6, 1.0), (9.2, 1.8))]
    canto = lambda k: k + [tuple(k[i][h] + (k[i][h] - o[h]) / 2.6 * 1.4 * math.sin(math.pi * i / 14) for h in (0, 1)) for o in [centro(k)] for i in range(13, 0, -1)]   # mezzaluna zebrata attorno allo spigolo
    return dict(
     dominio=[C1 + C2[::-1], [(-126.4, 462.9), *P(le, (9, -4), (5.5, -2.8)), (-122.4, 460), (-123.6, 463.8)], C1 + [I], PD, CO, BD, RO, W1, E1, N1, P(cu, (0, -3), (0, -8), (10, -8), (10, -3)) + [], P(lo, (56, -3), (56, -6.6), (70, -6.6), (70, -3)), P(cu, (39, -3), (39, -8), (43, -8), (43, -3))],
     carreggiata=[C1 + [I], a1 + [K1], a2 + [K2], a3 + [K3], a4 + [K4], PZ, CO, BD, RC, P(lo, (58, -3.85), (58, 1.2), (89, 1.2), (89, -2), (68, -6.5)), P(cu, (0, -4.6), (0, 3), (14, 3.8), (14, -4.6)), P(lf, (-3, -3.15), (-3, 3.4), (8, 3.15), (8, -3.15)), P(me, (84, -2.9), (84, 2.7), (91, 2.7), (91, -3.4))],
     isole=[(R, 13, ISO)], filo_strada=[(A, P(me, (63.5, 2.65), (76, 2.65), (89, 1.15), (89, 2.3), (76, 3.8), (63.5, 3.8))), (G, P(me, (12.1, 2.7), (23.6, 2.7), (23.6, 6.5), (12.1, 6.75)))],
     aiuole=[('prato', 12, [(-301, 434.2), (-318, 435.2), (-325.5, 436.0), (-326, 434.6), (-318, 434.0), (-301, 432.6)]), ('prato', 12, [(-301.4, 441), (-300.7, 458.6), (-298.8, 457), (-299.6, 441)]),
             ('prato', 12, P(mo, (2.6, 2.45), (32.8, 2.45), (74, 2.45), (74, 4.3), (32.8, 4.3), (2.6, 4.3))), ('prato', 13, P(lo, (60.6, 1.45), (79, 1.45), (79, 2.3), (60.6, 2.3))),
             ('prato', 14, P(fo, (8.4, -5.9), (15, -5.9), (15, -8.8)) + P(ca, (14.4, 5.7), (11.4, 5.8))),
             ('terra', 14, arco(K1, su(ca), giu(lf), 6, -.5)[2:13] + arco(K1, su(ca), giu(lf), 6, -3.2)[2:13][::-1]),
             ('prato', 14, P(lf, (15.9, 3.55), (15.9, 5.4), (13.9, 5.4), (13.9, 3.55))), ('terra', 14, P(lf, (23, 8.6), (43, 8.6), (43, 9.8), (23, 9.8))), ('terra', 14, P(cu, (5.4, -5.0), (9.4, -5.0), (9.4, -6.4), (5.4, -6.4))), ('prato', 14, P(cu, (40.6, -3.8), (40.6, -5.7), (43.2, -5.7), (43.2, -3.8)))]
            + [('prato', 13, P(ca, (s - 1, 3.4), (s + 1, 3.4), (s + 1, 4.3), (s - 1, 4.3))) for s in (25.2, 37, 50.8)],
     righe=[('b', 12, D1, P(le, (13, -1.3), (20, -1.6), (30, -1.5), (41, 1.05), (54, 1.05), (66, .8), (76.4, .5))), ('b', 12, D1, P(le, (13, .95), (30, 1.0), (41, 3.5), (54, 3.5), (66, 3.2), (76.4, 2.9))), ('b', 12, D1, P(le, (16, -4.15), (30, -4.1), (37, -2.6))),
            ('b', 12, 0, P(le, (7.4, .7), (9.6, .7))), ('b', 12, 0, P(me, (76, 2.65), (88.6, 1.2))), ('b', 12, 0, P(V['no_piaz_o'], (5.2, .9), (8.6, 1.1)) + P(fo, (5.4, 2.8)))]
           + [('b', 30, 0, disco(r)) for r in (.15, .45, .75, 1.05, 1.35)]
           + [('b', 30, 0, P(ca, (3.6, -3.0), (3.6, 0))), ('b', 30, 0, P(ca, (60.8, 0), (60.8, 3.0))), ('b', 30, 0, P(me, (3.6, -1), (3.6, 2.5))), ('b', 30, 0, P(le, (7.4, -2.6), (7.4, .7)))],
     zebrature=[('b', 40, [(-225, 427.4), (-227.4, 423.6), (-225, 423.0)], ((-226, 424), (-224.6, 425.5))),
                ('b', 35, P(mo, (5, -1.2), (5, -.4), (13, -1.15), (13, -1.95)), (mo.p(5, -1.2), mo.p(5.9, -.5))), ('b', 40, ZE, (lo.p(74, -2), lo.p(75.5, -6)))]
               + [('b', 40, canto(k), (k[0], k[7])) for k in SP[:3]],
     muri=[('ringhiera', 1.6, P(me, (24, 3.95), (47.4, 3.95))), ('ringhiera', 1.6, P(me, (63, 3.85), (76, 3.85), (88.5, 2.4))), ('ringhiera', 1.5, P(me, (45.8, -4.0), (57, -4.0))), ('ringhiera', 1.5, P(me, (68, -4.0), (72, -4.0), (81, -4.0))), ('ringhiera', 1.3, P(mo, (2.6, 4.3), (20, 4.3))), ('siepe', 2.2, P(mo, (20.5, 4.4), (32.8, 4.4), (73, 4.4))), ('siepe', 2.2, [(-301.4, 432.7), (-318, 434.1), (-325.4, 434.7)]),
           ('ringhiera', 1.2, P(mo, (31, -1.95), (32.8, -1.95), (50, -1.95))), ('muretto+siepe', 2.2, P(ca, (15.5, 5.6), (28.6, 5.6))), ('muretto', 1.1, P(ca, (31, 5.6), (52.5, 5.6)) + [(-304.4, 508.2)]), ('ringhiera', 1.3, P(ca, (14, -6.7), (48, -6.7))),
           ('muretto', .9, P(fo, (14.5, -6.7), (23.6, -6.7))), ('cancello', 1.8, P(fo, (24, -6.8), (28.6, -6.8))), ('muretto', 1.2, P(fo, (29, -6.7), (39, -6.7))), ('muretto', .8, [(-304.4, 508.2)] + P(lf, (22.5, 9.9), (43, 9.9))),
           ('ringhiera', 1.5, P(le, (30.4, -6.1), (31.4, -6.1))), ('cancello', 1.5, P(le, (31.4, -6.1), (35, -6.1))), ('ringhiera', 1.5, P(le, (35, -6.1), (40.6, -6.1))), ('muretto+siepe', 1.8, P(le, (66, -6.2), (75.6, -5.95))), ('muretto+ringhiera', 1.6, P(le, (24.6, 5.55), (28.4, 5.45))), ('cancello', 1.8, P(le, (28.4, 5.45), (33.2, 5.4))), ('muretto+ringhiera', 1.6, P(le, (65.6, 4.7), (73, 4.5))),
           ('muretto+siepe', 1.6, P(lo, (19, 4.9), (20, 4.9))), ('cancello', 1.7, P(lo, (20, 4.9), (24, 4.9))), ('muretto+siepe', 1.6, P(lo, (24, 4.9), (40.6, 4.9))), ('cancello', 1.8, P(lo, (52.2, 4.95), (55.4, 4.95))), ('muretto+ringhiera', 1.6, P(lo, (14.8, -6.25), (21.6, -6.35))), ('cancello', 1.8, P(lo, (21.6, -6.35), (25, -6.4))), ('muretto+ringhiera', 1.5, P(lo, (37, -6.55), (61, -6.6))),
           ('muretto+siepe', 1.3, P(cu, (6, -8.0), (39.5, -8.0))), ('cemento', 1.1, P(lf, (11.4, -4.65))[:1] + C2 + P(cu, (30, 5.3), (41, 5.3)))],
     oggetti=[['albero', *map(float, v.p(s, o)), 0, dict(sp='latifoglia', h=h)] for v, s, o, h in ((ca, 23.9, -4.0, 4.5), (ca, 36.4, -4.0, 4.5), (ca, 25.2, 3.85, 4), (ca, 37, 3.85, 4), (ca, 50.8, 3.85, 4.5), (lf, 24.4, 4.4, 4.5), (lf, 38.6, 4.4, 4.5), (lf, 52.8, 4.4, 4.5), (lf, 14.9, 4.5, 5), (lo, 72, 1.9, 5))] + [['cassonetti', -305.6, 436.9, 0, {}]],
     pulisci=[P(lf, (-4.5, -4.75), (4, -4.75), (4, -9), (-4.5, -9)), P(cu, (14, 5.4), (42, 5.4), (42, 9), (14, 9)), C2 + P(cu, (18, 11)) + P(lf, (0, -11)), [(-286, 496), (-277.5, 496), (-277.5, 501), (-286, 501)], [(-323, 466), (-308, 468), (-308, 473), (-323, 473)], [(-339.5, 538), (-335, 538), (-335, 543.5), (-339.5, 543.5)], [(-298, 451), (-295, 451), (-295, 454), (-298, 454)], P(mo, (-3.5, 2.3), (-3.5, 20), (32, 14), (78, 9), (78, 1)), P(ca, (6, -6), (0, -6), (-3, -12), (6, -13)), P(lf, (0, -4.6), (0, -8), (30, -8), (30, -5.5)), [(-226.5, 422), (-222, 420), (-200, 414), (-200, 407), (-227, 411)],
              DIETRO(me, 's', 8, 83, 5), DIETRO(me, 'd', 14, 80, 5), DIETRO(mo, 's', 5.3, 16, 3), DIETRO(fo, 'd', 7, 25, 3), DIETRO(ca, 's', 6, 50), DIETRO(ca, 'd', 15, 52, 5), DIETRO(le, 's', 9, 82, 5), DIETRO(le, 'd', 13, 84, 5), DIETRO(lo, 's', 8, 61, 5), DIETRO(lo, 'd', 8.3, 77, 6), [(-216, 480), (-212.6, 479), (-212.6, 483.4), (-216, 484.6)], DIETRO(lf, 's', 12, 57, 2), DIETRO(lf, 'd', 13, 57, 4), DIETRO(cu, 's', 4, 40.5, 9)])
