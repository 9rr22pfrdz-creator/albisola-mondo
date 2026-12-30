"""Mare est a sezioni dritte (gt83): rotonda in fondo a corso Mazzini, corso Filippo Ferrari est con la strada affiancata, via Garibaldi sud e slargo-parcheggio verso via Conradi.
Formato in vie_dritte.py. Fronti dalla carta regionale, larghezze dagli scatti singoli, slargo e incroci dall'ortofoto. Rotonda: cerchi e raccordi calcolati."""
import math
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
R, A, C, G = 3, 17, 2, 11   # mattoncini rossi, resina rossa, fasce grigie e rosse, asfalto di marciapiede
D1 = [1.0, 1.0]
def dash(o, s0, s1, tr=D1): return (o, s0, s1, 'b', 12, tr)
CX, CZ, R0, R1, R2 = 2.87, 780.32, 6.05, 4.76, 3.94   # rotonda: centro agganciato da tools/pianta.py (pv.ro), raggi di porfido, cordolo largo e prato

# asse dello slargo (AS) e di via Garibaldi sud: il primo tocca il fronte a s=0, 3,2 m a sinistra
LOT = [(-160.88, 758.6), (-129.0, 839.53)]   # s = 9 allo spigolo del palazzo
VIE = [
 # corso Ferrari fra la via del supermercato e la rotonda: asse in mezzo alla fascia zebrata
 dict(n='me_ferr_o', asse=[(-46.0, 807.67), (-20.0, 798.35)],
  fs=[(9, 10.2), (27.6, 10.2)], fd=[(.6, 9.45), (27.6, 8.05)], cs=[(0, 4.4), (27.6, 3.9)], cd=[(0, 4.7), (27.6, 3.3)], ms=4, md=R,
  righe=[(-.6, 0, 28, 'b', 12, 0), (.6, 0, 28, 'b', 12, 0)], strisce=[(21, 3, dict(o0=.75))]),
 # corso Ferrari est: asse sulla riga di mezzo, s 36,7 all'incrocio con via San Pietro
 dict(n='me_ferrari', asse=[(26.5, 778.9), (60.9, 766.2), (239.5, 694.3)],
  fs=[(1.5, 7.2), (30.6, 7.25), (30.7, 6.5), (31.5, 6.5), (38.6, 7.0), (39, 7.0), (74.5, 6.55), (74.6, 10.8), (92.3, 9.75), (92.4, 11.6), (101, 10.95), (101.1, 4.55), (229.1, 4.55)],
  fd=[(1.5, 8.35), (30.2, 7.25), (30.3, 10.5), (39.3, 10.5), (39.4, 6.05), (72, 6.6), (90, 6.75), (94.5, 6.7), (106.5, 6.0), (121, 5.4), (132, 5.4), (145, 5.5), (175, 5.5), (195, 6.6), (202, 7.7), (229.1, 7.7)],
  cs=[(0, 3.0), (33, 3.0), (38, 4.9), (58.4, 4.9), (59.4, 2.95), (74.2, 2.95), (75.2, 4.65), (217, 4.65), (229.3, 4.65)],
  cd=[(0, 3.65), (38.6, 3.65), (39.6, 4.7), (58, 4.7), (59, 2.85), (81, 2.85), (82, 3.65), (172, 3.65), (173, 4.6), (229.3, 4.6)],
  ms=[(0, 31, C), (31, 101, A), (101, 230, G)], md=[(0, 39.4, C), (39.4, 107, A), (107, 230, G)],
  sosta=[('d', 'linea', 40.6, 51.2, 'g', dict(prof=1.95, senza=1)), ('s', 'linea', 76.4, 103.5, 'b', dict(prof=2.1, senza=1, tratto=D1, verso=-1)), ('s', 'linea', 107.6, 122.4, 'b', dict(prof=2.1, senza=1, tratto=D1, verso=-1)), ('s', 'linea', 129.6, 215.5, 'b', dict(prof=2.1, senza=1, tratto=D1, verso=-1)), ('d', 'linea', 174, 228, 'u', dict(prof=2.2, senza=1))],
  righe=[(0, 5.5, 26.6, 'b', 12, 0), (0, 40, 112, 'b', 12, [3, 3]), (0, 112, 122.5, 'b', 12, 0), (0, 128, 176, 'b', 12, 0), (0, 176, 229, 'b', 12, [3, 3]), (-2.9, 40, 58.5, 'b', 12, 0), (2.8, 83, 122, 'b', 12, 0), (2.8, 146, 171.5, 'b', 12, 0)],
  strisce=[(28.6, 3.3), (125.3, 3.6)], scivoli=[('d', 92.6, 94.4), ('d', 167.5, 171.5)]),
 # stradina fra corso Ferrari e la strada di sopra, a ovest della piazza: nessuno scatto, larghezze di carta e ortofoto
 dict(n='me_strad', asse=[(-48.3, 733.0), (-48.5, 770), (-49.4, 799)],
  fs=[(3.0, 6.3), (18, 3.3), (24.2, 3.3), (24.3, 7.3), (34.6, 7.0), (34.8, 5.3), (41, 6.4), (59.2, 5.45)], fd=[(10, 2.95), (29.2, 4.2), (29.3, 9.9), (57.8, 8.6), (57.9, 7.4), (68, 7.1)],
  cs=[(0, 1.0), (12, 1.0), (23.6, 1.5), (24.8, 4.4), (59.2, 4.4), (63, 4.6)], cd=[(0, 2.0), (14, 2.2), (31, 3.2), (32, 8.4), (51, 7.5), (52, 3.5), (66, 3.5)], ms=R, md=R,
  sosta=[('d', 'pettine', 33, 50.5, 'b', dict(prof=4.4, passo=2.5)), ('s', 'linea', 36, 46, 'b', dict(prof=2.0, senza='tutto', occ=.6))]),
 # strada affiancata al corso, davanti al portico: posti a spina contro il portico, marciapiede solo davanti al primo palazzo
 dict(n='me_contro', asse=[(149.6, 720.85), (225.2, 690.42)],
  fs=[(9.9, 5.65), (17.6, 5.2), (17.7, 5.0), (65, 5.0), (80, 4.7)], fd=[(0, 2.5), (79, 2.5)], cs=[(0, 4.0), (17, 3.8), (17.8, 5.07), (65, 5.07), (82, 4.75)], cd=[(0, 2.62), (82, 2.62)], ms=G, md=G,
  sosta=[('s', 'spina', 20.5, 61, 'b', dict(prof=4.2, ang=65))], strisce=[(11.4, 3.0)]),
 # imbocco della traversa a mare del corso, di fronte a via San Giorgio
 dict(n='me_imbocco', asse=[(154.2, 729.5), (161.2, 748.2)], fs=[(4.2, 6.4), (14, 6.45)], fd=[(4.2, 6.5), (8.6, 5.4), (8.7, 3.2), (14, 3.2)], cs=[(0, 3.3), (5.2, 3.3), (6.2, 5.3), (15, 5.3)], cd=[(0, 2.4), (15, 2.4)], ms=G, md=G,
  sosta=[('s', 'linea', 6.8, 12, 'g', dict(prof=2.0))], strisce=[(4.7, 2.6)]),
 # via Garibaldi sud: si percorre verso la piazza (verso=-1)
 dict(n='me_garib', asse=[(-186.2, 766.8), (-152.7, 851)],
  fs=[(15, 5.8), (45.9, 5.8), (46, 8.05), (83.5, 8.05)], fd=[(0, 4.5), (38, 4.95), (49.3, 4.5), (81.2, 7.75), (83.5, 7.75)], cs=[(0, 5.9), (79.8, 5.9), (80.6, 3.3), (87, 3.3)], cd=[(0, 3.3), (49.3, 3.25), (80.8, 6.2), (81.6, 4.15), (87, 4.15)], ms=R, md=R,
  sosta=[('d', 'linea', 11, 21.4, 'g', dict(prof=1.8, verso=-1, occ=.5)), ('d', 'linea', 22, 44, 'u', dict(prof=1.8, verso=-1)), ('d', 'linea', 50, 62.5, 'u', dict(prof=1.8, verso=-1)), ('d', 'moto', 72, 80.5, 'b', dict(prof=2.9)),
         ('s', 'spina', 16.4, 57, 'u', dict(prof=4.3, ang=60, verso=-1)), ('s', 'linea', 69, 79.6, 'g', dict(prof=2.6, occ=.5, verso=-1))],
  righe=[dash(-1.35, 19.5, 79), dash(1.25, 11, 80), (1.5, 44.4, 49.6, 'u', 12, 0)], strisce=[(82.6, 3.2)], frecce=[('freccia', 4.6, .2, -1), ('freccia', 64, -.1, -1)]),
 # strada a est dello slargo, senso unico verso il corso
 dict(n='me_lotto', asse=LOT, fs=[(9.2, 3.2), (45.4, 3.2)], fd=[(44.5, 7.65), (78.6, 7.65)], cs=[(4, 1.95), (45.6, 1.95)], cd=[(4, 2.8), (43.5, 2.8), (44.4, 6.35), (76, 6.35), (77, 3.9), (85, 3.9)], ms=R, md=R,
  sosta=[('d', 'spina', 47.2, 65.4, 'u', dict(prof=3.9, ang=60)), ('d', 'spina', 68, 76.6, 'u', dict(prof=3.9, ang=60))],
  righe=[(2.45, 12, 35.5, 'b', 12, 0), dash(2.2, 47.5, 77)], scivoli=[('s', 20.4, 24.6)], strisce=[(44.6, 2.6, dict(o1=6.1)), (78.4, 3, dict(o0=.4))], frecce=[('freccia', 33, .3, 1), ('freccia', 63, -.6, 1)]),
 # file di posti dello slargo: accanto alla strada, contro l'isola, contro il palazzo a est
 dict(n='me_fila_e', solo=1, asse=LOT, cs=[(0, 0), (87, 0)], cd=[(0, 7.9), (87, 7.9)], sosta=[('d', 'pettine', 11, 36, 'u', dict(prof=5.1, passo=2.5))], frecce=[('freccia', 16, 10.5, 1), ('freccia', 32, 10.5, 1)], righe=[(7.9, 11, 36, 'u', 12, 0)]),
 dict(n='me_fila_o', solo=1, asse=LOT, cs=[(0, 0), (87, 0)], cd=[(0, 18.0), (87, 18.0)], sosta=[('d', 'pettine', 16.6, 36.6, 'u', dict(prof=4.9, passo=2.5))]),
 dict(n='me_fila_p', asse=[(-131.0, 800), (-131.4, 830)], fs=[(-.6, 2.0), (27.6, 2.05)], fd=[(0, 4.6), (27, 4.6)], cs=[(-.6, 0), (30, 0)], cd=[(0, 4.66), (27, 4.66)], ms=R, md=R,
  sosta=[('s', 'pettine', 3.8, 6.2, 'g', dict(prof=4.6, occ=.7)), ('s', 'pettine', 7.5, 9.9, 'g', dict(prof=4.6, occ=.7)), ('s', 'pettine', 10, 21.5, 'u', dict(prof=4.6, passo=2.3)), ('s', 'moto', 21.8, 26.8, 'b', dict(prof=1.95))]),
 # le due auto lungo il passaggio pedonale davanti alla pizzeria (la riga e' gia' in 'mille') e le strisce in fondo a corso Mazzini
 dict(n='me_fila_n', solo=1, asse=[(-179.9, 761.5), (-113.03, 734.76)], cs=[(0, 0), (20, 0)], cd=[(0, 7.3), (20, 7.3)], sosta=[('d', 'linea', 3, 13.4, 'b', dict(prof=2.1, senza='tutto', occ=1.1))]),
 # orlo della piazza: da' il materiale al marciapiede fra il portico e il corso Ferrari
 dict(n='me_piazza', asse=[(.6, 763.4), (-6.9, 775.2), (-12.4, 788.2), (-18.5, 795.4)], fs=[(0, .5), (36, .5)], fd=[(1, 6.3), (9, 8.5), (29, 8.5), (30, 6), (36, 6)], cs=[(0, .6), (36, .6)], cd=[(0, .6), (36, .6)], ms=4, md=4),
 dict(n='me_corso_f', solo=1, asse=[(-13.4, 719.7), (-1.2, 750.2)], cs=[(0, 4.0), (32.8, 4.0)], cd=[(0, 4.0), (32.8, 4.0)], strisce=[(29.9, 3.2)]),
]

def raccordi(P, n=14):   # spezzata coi gomiti raccordati da archi veri: [(x, z), (x, z, raggio), ...]
    o = [np.array(P[0][:2], float)]
    for a, b, c in zip(P, P[1:], P[2:]):
        a, c, v = (np.array(q[:2], float) for q in (a, c, b)); r = b[2] if len(b) > 2 else 0; u, w = (a - v) / np.hypot(*(a - v)), (c - v) / np.hypot(*(c - v)); m = math.acos(max(-1, min(1, u.dot(w)))) / 2
        if not r or m > 1.568: o.append(v); continue
        k = u + w; k /= np.hypot(*k); q = v + k * r / math.sin(m); a0, a1 = v + u * r / math.tan(m) - q, v + w * r / math.tan(m) - q; t0, t1 = math.atan2(a0[1], a0[0]), math.atan2(a1[1], a1[0]); d = (t1 - t0 + math.pi) % (2 * math.pi) - math.pi
        o += [q + r * np.array([math.cos(t0 + d * i / n), math.sin(t0 + d * i / n)]) for i in range(n + 1)]
    return [tuple(map(float, q)) for q in o + [np.array(P[-1][:2], float)]]
def cerchio(r, n=72): return [(CX + r * math.cos(2 * math.pi * i / n), CZ + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def anello(P, r):   # poligono con tutti gli spigoli raccordati
    a, b = np.array(P[-1][:2]), np.array(P[0][:2]); m = tuple((a + b) / 2); return raccordi([m, *((*q[:2], q[2] if len(q) > 2 else r) for q in P), m], 6)[:-1]

def ALTRO(V):
    fo, fe, co, ga, lo, mi, cz = (V[k] for k in ('me_ferr_o', 'me_ferrari', 'me_contro', 'me_garib', 'me_lotto', 'mille', 'corso'))
    pt = lambda v, *k: [tuple(map(float, v.p(*z))) for z in k]; q4 = lambda v, s0, s1, o0, o1: pt(v, (s0, o0), (s1, o0), (s1, o1), (s0, o1)); giu = lambda g: [list(p.exterior.coords) for p in (getattr(g, 'geoms', [g])) if p.geom_type == 'Polygon' and p.area > .3]
    # --- rotonda: cordoli esterni
    KO = raccordi([*pt(cz, (228, 4.0), (232, 4.0)), (-2.6, 761.5, 10), (-9.4, 773.5, 35), (*pt(fo, (32.2, -3.9))[0], 14), *pt(fo, (27, -3.92)), (*pt(fo, (9.5, -4.25))[0], 5), (-43.4, 795.2, 4), (-43.5, 790)])
    KE = raccordi([*pt(cz, (228, -4.0), (232, -4.0)), (15.0, 779.9, 12), *pt(fe, (3, -3.0))])
    KS = raccordi([*pt(fe, (3, 3.65)), (22.0, 785.1, 30), (9.0, 791.9, 14), (-1.8, 794.3, 14), *pt(fo, (28, 3.3), (15, 4.0))])
    k0 = LineString(KO).project(Point(pt(fo, (27, -3.9))[0])); KO1 = [q for q in KO if LineString(KO).project(Point(q)) < k0]
    CR = KO1 + pt(fo, (27, -3.9), (27, 3.25)) + KS[::-1][2:] + KE[::-1]
    BO = [(-52.8, 796.5), (-52.9, 802.6), (-53.6, 804.6), (-55.2, 806.2), (-55.2, 809), *pt(fo, (0, 0), (14, 0)), *[q for q in KO if q[0] < pt(fo, (14, -4))[0][0]]]   # sbocco della stradina sul corso
    # marciapiedi e aiuole attorno: dal cordolo ai fronti, la piazza per i primi 7 metri
    OV = Polygon(KO + [(-43.8, 792.3), (-42.1, 792.4), (-40.4, 795.6), (-37.9, 794.4), (-34.1, 792.5), (-33.5, 790.8), (-32.8, 790.7), (-30.1, 774.3), (-7.2, 764.7), (-8.3, 761.6), *pt(cz, (231, 10.65), (231, 4.0))]).buffer(0).intersection(LineString(KO).buffer(7))
    ES = Polygon(KE + pt(fe, (3, -7.2)) + [(19.8, 773.7), (17.7, 772.5)] + pt(cz, (231, -9.05), (231, -4))).buffer(0)
    SU = Polygon(KS + pt(fo, (15, 8.5)) + [(-4.2, 800.8), (8.6, 795.4), (12.8, 793.6)] + pt(fe, (3, 8.3))).buffer(0)
    RO = [(-2.6, 794.7), (-1.6, 794.1), *[q for q in KS if -1.6 < q[0] < 9.0][::-1], (9.2, 791.7), (10.6, 794.55), (8.6, 795.4), (-2.2, 799.95)]   # passo carraio rosso a filo strada
    lk = lambda K, a, b, t=None: Polygon(LineString(K).buffer(b, join_style=2)).difference(LineString(K).buffer(a)).intersection(t)
    zona = lambda x0, z0, x1, z1: Polygon([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
    prati = giu(lk(KO, .3, 1.5, OV).intersection(zona(-20, 752.5, 0, 763))) + giu(lk(KO, .3, 2.7, OV).intersection(zona(-36.5, 763.6, 0, 806)))
    prati += [pt(fo, (3.5, 4.8), (28, 3.6)) + [(-4.4, 796.25), (-3.6, 798.5)] + pt(fo, (28, 5.8), (3.5, 6.9))]
    sassi = giu(lk(KE, .3, 2.2, ES).intersection(zona(-5, 751.5, 40, 771))) + giu(lk(KE, .3, 1.6, ES).intersection(zona(0, 771.6, 40, 790))) + [q4(fe, 3.2, 23.6, -4.6, -3.3)]
    siepi = giu(lk(KS, .3, 1.5, SU).intersection(zona(13.5, 770, 40, 795))) + [q4(fe, 3.2, 24, 3.9, 4.5)]
    # isole spartitraffico di porfido, con la riga bianca attorno
    IO, IN, IE = anello([(-16.2, 797.3, .2), (-12.4, 793.1, 14), (-8.2, 789.4, .45), (-5.9, 791.8, .45)], .4), anello([(1.35, 761.9), (2.5, 761.9), (3.55, 766.5), (1.2, 766.5)], .35), anello([(15.3, 780.3), (15.7, 783.0), (21.6, 781.1, .3), (21.4, 780.35, .3)], .4)
    giro = lambda I: list(Polygon(I).buffer(.35, 8).exterior.coords)
    # punte zebrate dalla riga di mezzo alle isole
    punta = lambda a, b0, b1: [a, b0, b1]
    pn, pe, po = punta(pt(cz, (236.8, 0))[0], (.95, 761.7), (2.85, 761.6)), punta(pt(fe, (5.5, 0))[0], (21.9, 781.35), (21.7, 780.0)), pt(fo, (28, -.6), (28, .6)) + [(-16.3, 797.7), (-15.9, 796.75)]
    def scala(a0, a1, b0, b1, passo=2.0, tilt=.8):   # stanghette oblique fra due righe
        a0, a1, b0, b1 = map(np.array, (a0, a1, b0, b1)); L = np.hypot(*(a1 - a0)); n = int((L - tilt) / passo); return [('b', 40, 0, [tuple(a0 + (a1 - a0) * (i + .5) * passo / L), tuple(b0 + (b1 - b0) * ((i + .5) * passo + tilt) / L)]) for i in range(n + 1) if (i + .5) * passo + tilt < L]
    tri = lambda x, z, u: [tuple(np.array([x, z]) + np.array(u) * a + np.array([-u[1], u[0]]) * b) for a, b in ((-1.1, 0), (1.1, .55), (1.1, -.55), (-1.1, 0))]   # preavviso di precedenza: punta verso chi arriva
    un = (.3714, .9285); uo = tuple(map(float, fo.u[0])); ue = tuple(-fe.u[0])
    def denti(a, b, u, n): a, b, u = np.array(a), np.array(b), np.array(u); return [(tuple(a + (b - a) * (i + .5) / n - u * .35), tuple(a + (b - a) * (i + .5) / n + u * .35), .5) for i in range(n)]
    # --- via Garibaldi sud e slargo
    ISO = anello(pt(ga, (15.6, -5.95), (38, -5.95), (38, -8.45), (15.6, -8.45)), 1.1)
    d = np.array([.9441, -.3297]); w = np.array([.3297, .9441]) * 1.55; a = np.array([-187.3, 776.4]); L0, L1 = a + d * 1.75, a + d * 31.9   # il passaggio lungo, fino allo spigolo del palazzo a est
    lungo = (tuple(L0 - w), tuple(L1 - w), tuple(L1 + w), tuple(L0 + w), 30)
    corto = lambda s0, s1: (*pt(ga, (s0, -4.6), (s1, -4.6), (s1, -6.9), (s0, -6.9)), round((s1 - s0) / 1.0))
    naso_g = pt(ga, (15.4, -5.85), (15.3, -4.6), (15.9, -3.2), (17.1, -2.1), (18.9, -1.6), (16.4, -5.85))
    ESTP = [*pt(lo, (43, -1.95), (45.6, -1.95)), (-140.9, 800.3), (-131.0, 800.3), (-131.35, 827.2), *pt(lo, (76.6, .6), (85, .6), (85, 3.9), (76.9, 3.9), (76, 6.35), (43, 6.35))]
    segno = lambda t, p, u, l, h: [t, float(p[0]), float(p[1]), math.atan2(u[0], u[1]), l, h]; est = -np.array([-lo.u[0][1], lo.u[0][0]])
    bus = lambda s0, s1, o0, o1: q4(fe, s0, s1, o0, o1)
    return dict(
     dominio=[pt(fo, (-3, 4.75), (2, 4.75), (2, 9.3), (-.6, 9.4), (-3, 9.0)), *giu(OV), *giu(ES), *giu(SU), pt(lo, (44.4, 6.3), (44.4, 20.7), (46.4, 20.7), (46.4, 6.3)), pt(lo, (44.3, -3.2), (45.7, -3.2), (45.7, -1.9), (44.3, -1.9)),
              [(-56.4, 798.5), (-52.85, 798.5), (-52.9, 802.6), (-53.6, 804.6), (-55.2, 806.2), (-57.2, 803.0)], pt(fe, (30.6, -7.2), (30.6, -2.5), (39, -2.5), (39, -7.0))],
     carreggiata=[CR, RO, BO, [(-47, 751.7), (-41.2, 751.7), (-41.2, 756.5), (-47, 756.5)], q4(fe, 101.1, 210, -4.6, -6.5), pt(ga, (-4, 3.3), (18, 3.3), (18, -8.6), (1, -8.6), (1, -5), (-4, -5)), pt(mi, (2.5, 7.5), (20, 7.5)) + pt(lo, (6, -1.95), (45, -1.95), (45, 6.3), (44.4, 6.3), (44.4, 20.9), (11, 20.9)), ESTP,
                  pt(co, (70, 2.6), (80, 2.6), (86, 5.9), (86, -4.7), (70, -4.9))],
     filo_strada=[(R, RO), (G, q4(fe, 123.4, 127.2, -4.65, -6.45))],
     aiuole=[('prato', 14, p) for p in prati] + [('prato', 14, [(161.9, 733.2), (167.8, 730.7), (167.4, 733.2), (164.6, 735.0)])] + [('ghiaia', 13, p) for p in sassi] + [('terra', 13, p) for p in siepi] + [('prato', 16, cerchio(R2)), ('terra', 14, pt(ga, (17, -6.15), (36.6, -6.15), (36.6, -6.65), (17, -6.65)))],
     isole=[(5, 10, cerchio(R0)), (19, 14, cerchio(R1)), (5, 12, anello([(-49.2, 803.5), (-48.7, 800.6), (-43.9, 801.4)], .4)), (5, 12, IO), (5, 12, IN), (5, 12, IE), (4, 12, ISO), (A, 12, [(61.15, 755.9), (62.1, 755.7), (64.7, 757.25), (62.0, 758.4), (61.3, 757.9)])] + [(G, 12, anello(q4(fe, a, z, -4.65, -6.45), .5)) for a, z in ((101.2, 123.3), (127.3, 209))],
     zebrature=[('b', 40, pt(ga, (6.7, -1.9), (6.7, -4.35), (.8, -4.35), (2.6, -1.9)), (ga.p(3, -2), ga.p(5, -4.4))), ('b', 40, naso_g, (ga.p(16, -2), ga.p(17.6, -5))),
                ('b', 40, pt(lo, (36.2, 2.8), (38, 3.0), (38.8, 4.3), (38.6, 6.2), (37.6, 7.5), (36.2, 7.9)), (lo.p(36, 3), lo.p(38, 5))), ('b', 40, pt(lo, (16.4, 13.1), (15.2, 13.5), (14.2, 14.8), (14.0, 16.6), (14.6, 18), (16.4, 18)), (lo.p(14, 14), lo.p(16, 16))),
                ('g', 25, pt(V['me_fila_p'], (2.5, 4.6), (3.7, 4.6), (3.7, .1), (2.5, .1)), ((0, 0), (1, 1))), ('g', 25, pt(V['me_fila_p'], (6.3, 4.6), (7.4, 4.6), (7.4, .1), (6.3, .1)), ((0, 0), (1, 1))),
                ('b', 40, pt(V['me_fila_p'], (27, .2), (27, 1.95), (30, .3)), ((0, 0), (1, -1))),
                ('b', 40, bus(40, 58.2, -4.75, -2.9), (fe.p(40, -2.9), fe.p(41.6, -4.7))), ('g', 25, bus(51.6, 57.6, 2.75, 4.6), (fe.p(52, 2.8), fe.p(53.6, 4.6))),
                ('b', 45, bus(83, 122, 2.8, 3.55), (fe.p(83, 2.8), fe.p(83.8, 3.6))), ('b', 45, bus(146, 171.5, 2.8, 3.55), (fe.p(147, 2.8), fe.p(147.8, 3.6)))],
     righe=[('b', 12, 0, giro(I)) for I in (IO, IN, IE)] + [('b', 15, 0, cerchio(R0 + .3) + cerchio(R0 + .3)[:1])]
           + [('b', 12, 0, [pt(cz, (231.4, 0))[0], pn[0], pn[1]]), ('b', 12, 0, [pn[0], pn[2]]), ('b', 12, 0, pe[:2]), ('b', 12, 0, [pe[0], pe[2]]), ('b', 12, 0, [po[0], po[3]]), ('b', 12, 0, [po[1], po[2]])]
           + scala(pn[0], pn[1], pn[0], pn[2], 1.3, .5) + scala(pe[0], pe[1], pe[0], pe[2], 1.3, .5) + scala(*pt(fo, (0, -.6), (28, -.6), (0, .6), (28, .6)), 2.0, .9) + scala(po[0], po[3], po[1], po[2], 2.0, .9)
           + [('b', 12, 0, tri(-1.0, 756.6, un)), ('b', 12, 0, tri(-13.4, 799.0, uo)), ('b', 12, 0, tri(*pt(fe, (4.5, -1.6))[0], ue)), ('b', 14, [.9, .5], [q for q in RO[1:] if q[1] < 794.4 and q[0] < 9.3])]
           + [('b', 12, 0, pt(ga, (44.6, 1.5), (45.5, 3.2))), ('b', 12, 0, pt(ga, (49.4, 1.5), (48.5, 3.2))), ('b', 40, 0, pt(ga, (10.8, -4.3), (10.8, -2.2))), ('b', 12, 0, pt(ga, (10.8, -2.0), (12.2, -4.4))),
              ('b', 12, 0, pt(ga, (6.7, 1.5), (3.6, 1.5), (3.6, 3.2))), ('b', 30, 0, pt(lo, (38.9, 2.6), (43.2, 2.6)))],
     strisce=[lungo, corto(-3.3, 6.9), corto(10.9, 15.2), ((-50.9, 800.2), (-43.3, 795.3), (-44.7, 793.1), (-52.3, 798.0), 9), ((-140.6, 800.6), (-135.9, 800.6), (-135.9, 802.5), (-140.6, 802.5), 5)],
     denti=denti((-2.9, 767.0), (.8, 767.0), (0, 1), 3) + denti((-5.2, 792.5), (-4.0, 795.6), uo, 4) + denti((14.8, 776.6), (14.8, 780.0), (-1, 0), 3),
     segni=[segno('STOP', (-51.0, 802.8), (0, 1), 2.1, 1.7), segno('STOP', lo.p(41, 4.6), est, 2.1, 1.7), segno('DIS', ga.p(13.4, 2.4), -ga.u[0], 1.3, 1.5), segno('DIS', (160.9, 737.2), (-.35, -.94), 1.3, 1.5), segno('DIS', ga.p(18.6, 2.4), -ga.u[0], 1.3, 1.5), segno('DIS', (-133.4, 805.0), (1, 0), 1.3, 1.5), segno('DIS', (-133.4, 808.7), (1, 0), 1.3, 1.5), segno('STOP', lo.p(82, 2.2), lo.u[0], 2.1, 1.7)],
     pulisci=[[(-21, 808.2), (-4.2, 801), (-.5, 799.5), (9, 795.6), (13, 794), (26, 788.6), (26, 791), (0, 803.5), (-20, 811.5)], [(34.5, 767.9), (53.6, 760.7), (54.3, 760), (54.3, 752), (34, 752)], [(60.3, 755), (60.3, 758.2), (65, 757.7), (95.6, 746), (94, 741), (62.4, 741)],
              [(-161.1, 808.3), (-149.0, 838.5), (-138.4, 834.6), (-150.6, 804.3)], [(-154.8, 765.4), (-150.4, 776.2), (-146, 776), (-150, 764)], [(-148, 800.1), (-141, 799.2), (-129, 799), (-129, 801), (-141, 801)], [(-131.4, 827), (-128, 827), (-126.7, 829.6), (-129.4, 830.3)],
              pt(fo, (0, 9.2), (28, 7.8), (46, 8.5), (46, 14), (0, 14)), [(-30.1, 774.3), (-30.1, 772), (-7.6, 763), (-7.2, 764.7)], [(-43.8, 792.3), (-41, 789), (-33, 788), (-29, 791), (-37.9, 796.5)], [(9.2, 751.9), (17.7, 772.5), (19.8, 773.7), (34.5, 768.3), (34, 766), (20, 771), (10.5, 751.9)],
              pt(fe, (92, 5), (240, 5), (240, 17), (92, 17)), [(-62, 740), (-51.0, 740.5), (-51.2, 747), (-62, 747)], [(55.6, 757.4), (58, 757.4), (58, 761), (55.6, 761)], [(-46.6, 737), (-41, 735), (-41, 739.6), (-46.6, 740)]],
     muri=[('ringhiera', 1.1, [q for q in sorted(LineString(KE).parallel_offset(1.75, 'right').coords) if 19 < q[0] < 28] + pt(fe, (3.2, -4.75), (23.4, -4.75))), ('ringhiera', 1.1, pt(fe, (3.2, 4.7), (13, 4.7))), ('ringhiera', 1.1, pt(fe, (41.6, -5.2), (47.5, -5.2))),
           ('muretto', 1.0, pt(fe, (97.6, 6.5), (106.3, 6.0))), ('cancello', 1.6, pt(fe, (94.6, 6.7), (97.6, 6.5))), ('muretto', .8, pt(fe, (147, 5.5), (161, 5.5))), ('siepe', 1.0, pt(fe, (162, 5.5), (167, 5.5))), ('siepe', 1.0, pt(fe, (179, 5.75), (195, 6.65), (200.5, 7.5))),
           ('cancello', 1.8, pt(ga, (-2.4, 4.5), (4.5, 4.5))), ('muretto+ringhiera', 1.6, pt(ga, (4.5, 4.5), (10.4, 4.6))), ('muretto+siepe', 2.2, pt(ga, (38.6, 4.95), (44.6, 4.7))), ('cancello', 2.0, pt(ga, (44.6, 4.7), (49.2, 4.5))),
           ('ringhiera', 1.8, pt(ga, (64.2, 4.6), (64.2, 1.7), (71.4, 2.1), (71.4, 5.2))),
           ('sbarra', 1.0, pt(lo, (20.4, -3.3), (24.6, -3.3))), ('ringhiera', 1.6, pt(lo, (24.8, -3.25), (45.6, -3.25)) + [(-129.2, 799.4)])],
     oggetti=[['albero', *map(float, fe.p(123, 4.4)), 0, dict(sp='platano', h=11)], ['albero', *map(float, fe.p(199.5, 5.3)), 0, dict(sp='platano', h=12)], ['albero', *map(float, fe.p(211.5, -5.6)), 0, dict(sp='platano', h=11)]]
             + [['albero', *map(float, fe.p(s, -3.95)), 0, dict(sp='latifoglia', h=5)] for s in (4.5, 10, 15.5, 21)]
             + [['cassonetti', *map(float, ga.p(5.2, 2.5)), 0, {}]])
