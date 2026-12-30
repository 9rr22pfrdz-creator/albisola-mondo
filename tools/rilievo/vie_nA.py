"""Nord, settore A (gt85): corso Mazzini dal sottopasso della ferrovia a largo Gavotti con lo svincolo davanti al casello, via dell'Arte Figulina col triangolo degli oleandri, via alle Cantine, via San Pietro alta e l'imbocco di via Papa Paolo Sesto.
Formato in vie_dritte.py. Fronti dalla carta regionale (muri rilevati compresi: divisori.json), larghezze dagli scatti singoli, isole e svincolo dall'ortofoto.
Ortofoto misurata sui muri di cinta: vero = ortofoto + (0,9; -0,6) a nord di z 140, + (1,2; -0,5) fra 140 e 200, + (1,8; +0,1) attorno alla villa di via San Pietro. Le posizioni degli scatti sbagliano di 1-1,5 m di lato: contano le distanze dai muri.
Il corso e' un'unica retta da z 74 a z 358, la stessa di vie_corsonord.py: li' si attacca con le stesse misure (s 301-306 di qui = s 0-5 di la'). Gli svincoli dell'autostrada non sono toccati: il piano d'asfalto si ferma alla loro bocca."""
import math
import numpy as np
from shapely.geometry import LineString, Polygon
R, RM, AS, CC, GR = 17, 3, 11, 16, 16   # resina o piastrelle rosse, mattoncini, asfalto di marciapiede, cemento
D1 = [1.0, 1.0]; D3 = [3.0, 3.0]
def dash(o, s0, s1, tr=D1): return (o, s0, s1, 'b', 12, tr)
def lin(o, s0, s1, col='b', cm=12): return (o, s0, s1, col, cm, 0)
B = dict(prof=2.0, senza=1, tratto=D1); N = dict(B, verso=-1); W = dict(prof=2.1, senza=1, tratto=D1)
NUDO = [(0, 0), (400, 0)]
CORSO = [(-270.33, 74), (-156.92, 358)]
FIGW = [(-255.82, 107.58), (-213.76, 92.15), (-206.4, 87.9), (-199.4, 82.6)]
FIG = [(-196.5, 109.7), (-96.4, 168), (-88.6, 172.5)]
CANT = [(-93.5, 161.2), (-128.9, 244.2), (-130.0, 246.8)]
PIET = [(-213.5, 209.2), (-196, 209.6), (-183, 213.2), (-175, 214.4), (-168, 217.8), (-128, 244.4), (-110.6, 257.5), (-106.6, 261.6)]
SESTO = [(-188.5, 275.15), (-160.5, 270.92)]
MASSA = [(-195.4, 79), (-197.0, 87.4), (-198.3, 92.6), (-198.9, 97.2), (-198.3, 101.4), (-195.2, 108.4)]   # riga di mezzo fra le due corsie, dal triangolo a via dell'Arte Figulina

VIE = [
 # corso: due corsie; a nord del casello la terza per chi volta all'autostrada. Doppia riga a 0,4 m dall'asse verso levante, cordoli a 5,7 e 4,9
 dict(n='na_corso', asse=CORSO,
  fs=[(3, 8.5), (25.9, 8.7), (26, 7.8), (32, 7.7), (44.4, 7.7), (44.5, 8.6), (95, 8.5), (107, 8.2), (117, 7.75), (135.5, 7.1), (145.5, 8.1), (153, 8.0), (212, 8.15), (228.5, 8.9), (255, 10.9), (262, 10.9), (300.9, 10.1), (301, 8.9), (304.1, 8.9)],
  fd=[(3, 7.4), (36, 9.4), (49.6, 10.2), (49.7, 8), (95, 8), (95.1, 8.6), (104, 7.9), (128.3, 8), (128.4, 11.1), (139.6, 11.1), (139.7, 8), (173.6, 8), (173.7, 11.1), (205.4, 11.3), (205.5, 8.1), (226, 8.2), (248, 8.7), (248.1, 9.7), (258.4, 9.8), (258.5, 10.8), (300.9, 10.7), (301, 13.1), (304.1, 13.1)],
  cs=[(0, 5.7), (105, 5.7), (120, 5.5), (143, 5.5), (155, 5.8), (212, 5.8), (227, 7.5), (258, 7.4), (300, 6.5), (306, 6.5)],
  cd=[(0, 3.6), (20, 5.6), (36, 6.9), (44, 7.8), (49.6, 9.8), (49.8, 8.1), (94.9, 8.1), (95.1, 8.7), (104, 8.0), (118.4, 8.1), (119.4, 4.9), (224, 4.9), (243, 7.0), (258, 7.7), (306, 7.8)],
  ms=[(0, 72, R), (72, 228, R), (228, 306, R)], md=[(0, 119, AS), (119, 306, R)],
  sporgenze=[('s', 78, 5.6, 3.9, 'terra'), ('s', 126, 3.4, 3.9, 'terra'), ('d', 137, 3.6, 3.1, 'terra'), ('d', 160.8, 3.4, 3.1, 'terra')],
  sosta=[('s', 'linea', 46.6, 73.8, 'b', N), ('s', 'linea', 81.6, 94, 'b', N), ('s', 'linea', 128.6, 144.4, 'b', N), ('s', 'linea', 161.6, 185.4, 'b', N), ('s', 'linea', 189.4, 210.4, 'b', N), ('s', 'linea', 263, 291, 'b', dict(N, occ=.6)),
         ('d', 'linea', 119.8, 134.6, 'b', W), ('d', 'linea', 139.4, 150.4, 'b', W), ('d', 'linea', 163.2, 168.6, 'b', W), ('d', 'linea', 173.8, 206.2, 'b', W), ('d', 'linea', 211.4, 224, 'b', W), ('d', 'linea', 228, 238.6, 'b', W), ('d', 'linea', 262, 290, 'b', dict(W, occ=.5))],
  righe=[dash(1.5, 4, 40), dash(-3.7, 100, 122), dash(-3.7, 146, 153.4), dash(-3.7, 158.4, 161.6), dash(3.3, 80, 97), dash(2.8, 97, 119.6), dash(2.8, 158.4, 163.2)],
  strisce=[(155.8, 3.6)], scivoli=[('s', 98.4, 106.2), ('s', 157.8, 161), ('s', 186, 189), ('d', 169.2, 173.2), ('d', 207.2, 210.8)],
  frecce=[('freccia', 11, -.1, 1), ('freccia_destra', 11.6, 3.3, 1), ('freccia', 33, .1, 1), ('freccia_destra', 34, 3.9, 1)]),
 # via dell'Arte Figulina, primo ramo: senso unico verso levante, muro della fabbrica a filo della strada, auto contro il marciapiede di mattoncini
 dict(n='na_figw', asse=FIGW, fs=[(7, 4.3), (44.8, 4.3)], fd=[(8.2, 7.8), (30, 7.2), (35, 6.8), (40, 6.0)], cs=[(-1, 4.4), (45, 4.4), (50, 4.0), (61, 3.6)], cd=[(-1, 4.5), (8, 4.4), (40, 2.9), (47, 3.0), (61, 3.2)], ms=AS, md=RM,
  sosta=[('d', 'linea', 12.5, 38.6, 'b', dict(B))], righe=[lin(-4.1, 12, 44)], strisce=[(9.6, 3.0, dict(o0=4.1, o1=4.2))]),
 # da via alla Massa a via alle Cantine: due sensi fino a s 30, poi senso unico verso levante; auto lungo il marciapiede a sud
 dict(n='na_fig', asse=FIG, fs=[(9, 7.0), (34.6, 7.1), (34.7, 5.4), (56, 4.2), (96, 3.9), (113, 3.8), (124, 4.4)], fd=[(4, 3.7), (30, 3.8), (52, 3.6), (87.4, 3.2), (87.5, 3.1), (111, 2.9), (118.6, 3.0), (124, 4.2)],
  cs=[(1, 5.0), (34.6, 5.1), (35.6, 5.5), (56, 4.3), (96, 4.0), (113, 3.9), (124, 4.5)], cd=[(1, 1.9), (87, 2.2), (87.8, 3.2), (111, 3.0), (124, 4.3)], ms=RM, md=RM,
  sosta=[('d', 'linea', 9.4, 22, 'b', dict(prof=1.95, senza=1)), ('d', 'linea', 22.4, 27.4, 'g', dict(prof=1.95, occ=0)), ('d', 'linea', 37.4, 57, 'b', dict(prof=1.95, senza=1)), ('d', 'linea', 58.6, 86.4, 'b', dict(prof=1.95, senza=1))],
  righe=[lin(-2.3, 7, 16), dash(-2.3, 16, 31), lin(-4.7, 7, 18), dash(-4.7, 18, 34), lin(-3.85, 38, 110)], strisce=[(5.2, 2.8)], frecce=[('freccia', 13, -3.5, -1), ('freccia', 15.6, -1.1, 1), ('freccia', 36, -1.9, 1)], scivoli=[('d', 31, 35.6)]),
 # via alle Cantine: senso unico verso via San Pietro, marciapiede rosso a levante, auto lungo il muro a ponente
 dict(n='na_cant', asse=CANT, fs=[(11.6, 5.3), (29.8, 4.8), (29.9, 4.1), (56, 3.7), (64.4, 3.5), (64.5, 5.3), (75.9, 4.0), (83.6, 4.6), (83.7, 3.4), (85.6, 3.3)], fd=[(12, 4.6), (19.4, 4.7), (20.4, 4.7), (26.6, 4.7), (26.7, 2.25), (45, 2.4), (87, 2.8)],
  cs=[(6, 3.0), (30, 3.0), (84, 2.5), (92, 2.6)], cd=[(6, 2.2), (19.6, 2.2), (20.4, 4.8), (26.6, 4.8), (26.8, 2.35), (45, 2.5), (87, 2.9), (92, 2.9)], ms=R, md=CC,
  sosta=[('d', 'moto', 20.6, 26, 'b', dict(prof=2.4)), ('d', 'linea', 29, 56, 'b', dict(prof=1.95)), ('d', 'linea', 56.8, 82.4, 'b', dict(prof=1.95))], righe=[lin(-2.45, 9, 82)], frecce=[('freccia', 82.4, -.6, 1), ('freccia', 12.4, -.6, 1)], scivoli=[('s', 30.4, 37)]),
 # via San Pietro fra i muri: niente marciapiede, solo quello del palazzo d'angolo
 dict(n='na_pietro', asse=PIET, fs=[(7.2, 3.25), (17.4, 3.1), (17.5, 2.9), (27, 1.8), (36, 1.8), (39, 1.55), (47, 1.9), (68, 1.6), (90.4, 1.5), (95.5, 1.6), (112, 1.7), (115.6, 1.8)], fd=[(7, 3.1), (15, 3.9), (21, 3.7), (31, 2.05), (39, 2.05), (47, 2.9), (75, 2.3), (91, 2.8), (111.6, 1.7), (113.6, 1.75)],
  cs=[(0, 2.1), (17, 2.1), (17.6, 3.0), (27, 1.9), (36, 1.9), (39, 1.65), (47, 2.0), (68, 1.7), (90.4, 1.6), (95.5, 1.7), (112, 1.8), (121, 2.2)], cd=[(0, 3.0), (7, 3.2), (15, 4.0), (21, 3.8), (31, 2.15), (39, 2.15), (47, 3.0), (75, 2.4), (91, 2.9), (111.6, 1.8), (121, 2.4)], ms=R, md=AS,
  strisce=[(5.2, 3.0, dict(scivoli=0))], stop=[(86.4, .5, 1)], frecce=[('freccia', 82, .5, 1)], righe=[(.5, 88.6, 88.9, 'b', 280, 0)]),
 # via Papa Paolo Sesto, imbocco: marciapiede rosso di 3 m contro la villa, auto a sud lungo la scarpata. Prosegue in vie_nB.py da x = -165
 dict(n='na_sesto', asse=SESTO, fs=[(5.6, 6.1), (23.8, 6.1)], fd=[(9.4, 7.2), (23.8, 6.6)], cs=[(0, 3.1), (23.8, 3.05)], cd=[(0, 5.6), (23.8, 5.6)], ms=4, md=AS,
  sosta=[('d', 'linea', 15.2, 23.8, 'b', B)], righe=[lin(-2.75, 12.8, 23.8), lin(0, 3.4, 8.9)], strisce=[(10.8, 3.0, dict(o0=2.85, o1=3.4))]),
 # via alla Massa fra il triangolo e via dell'Arte Figulina: qui solo le righe; l'asfalto e' il poligono NODO, le auto lungo il cordolo di levante sono in nc_massa_s di vie_nC.py
 dict(n='na_massa', solo=1, asse=MASSA, cs=[(0, 4.7), (31, 4.7)], cd=NUDO, righe=[dash(0, 1, 20), lin(0, 20, 27)], frecce=[('freccia', 9, 1.6, -1), ('freccia', 12.4, -1.4, 1)]),
 # posti sul lastricato di mattoncini fra le due strade: una fila contro la recinzione, una lungo il cordolo
 dict(n='na_piazzola', solo=1, asse=[(-213.6, 100.6), (-200.4, 108.2)], cs=[(0, 2.9), (20, 2.9)], cd=[(0, 2.9), (20, 2.9)], sosta=[('s', 'linea', 1.4, 12.2, 'b', dict(prof=2.0, senza='tutto', verso=-1)), ('d', 'linea', -1.4, 9.4, 'b', dict(prof=2.0, senza='tutto'))]),
]

def ALTRO(V):
    c, g, f, k, p, x, m = (V['na_' + q] for q in ('corso', 'figw', 'fig', 'cant', 'pietro', 'sesto', 'massa'))
    pt = lambda v, *k: [tuple(map(float, v.p(*z))) for z in k]; q = lambda v, s0, s1, o0, o1: pt(v, (s0, o0), (s1, o0), (s1, o1), (s0, o1))
    lungo = lambda v, *k: list(LineString([v.p(s, float(np.interp(s, [q[0] for q in k], [q[1] for q in k]))) for s in np.linspace(k[0][0], k[-1][0], 2 + int(abs(k[-1][0] - k[0][0]) / 1.2))]).simplify(.03).coords)   # muro che segue la via anche nelle curve
    fronte = lambda v, lato, s0, s1, d=.06: lungo(v, *[(s, (-1 if lato == 's' else 1) * (o + d)) for s, o in [(s0, float(np.interp(s0, *zip(*v.d['f' + lato])))), *[z for z in v.d['f' + lato] if s0 < z[0] < s1], (s1, float(np.interp(s1, *zip(*v.d['f' + lato]))))]])
    # svincolo davanti al casello: fra il corso, la corsia che entra e quelle che escono; in mezzo il triangolo di pietra e l'isola del pannello luminoso
    SVINC = pt(c, (36, 0), (36, 6.9), (44, 7.8), (50, 9.9), (56, 13.7), (60, 17.6), (62.8, 21.6), (81.4, 21.6), (83.4, 14), (88, 8.6), (89.4, 8.3), (91.6, 13), (92.6, 19), (95.4, 19), (95, 8.7), (96, 0))
    VERDE = pt(c, (82.3, 19.4), (84.4, 13.7), (88, 9.2), (89.6, 11.4), (91.2, 19.4))
    # triangolo degli oleandri
    TRI = [(-209.0, 91.0), (-203.0, 88.0), (-202.2, 96.3)]
    NODO = [*pt(g, (44, 4.2), (44, -4.4)), (-211.4, 85.9), (-203.6, 82.3), (-201.8, 80.2), (-201.2, 78.6), (-190.8, 78.6), (-192.3, 87), (-193.6, 92), (-194.2, 97), (-193.8, 101), (-192.2, 105.2), *pt(f, (4, -5), (4, 1.9)), (-194, 113.1), (-200.8, 104.5), (-211.4, 97.3), (-213.5, 96.1), *pt(g, (40, 2.9))]
    PIAZ = [(-221.4, 101.9), (-219.9, 97.7), (-216.2, 96.2), (-213.5, 96.2), (-211.4, 97.3), (-200.8, 104.5), (-196.6, 109.8), (-198.6, 112.4), (-203.1, 110), (-213.9, 104.5)]
    NODOD = [*pt(g, (43, 7), (43, -4.3)), (-205.2, 82.2), (-201.6, 78.6), (-189.2, 78.6), (-191.4, 91), (-191.7, 99.5), (-190.2, 101.6), (-188.4, 106.2), *pt(f, (9, -7), (9, 3.7)), (-203.1, 110), (-213.8, 104.4), (-220.8, 101.9)]
    doppia = lambda *k: [r for d in (-.13, .13) for r in [('b', 12, 0, pt(c, *[(s, o + d) for s, o in k]))]]
    tratt = lambda *k: [('b', 12, D1, pt(c, *[(s, o + d) for s, o in k])) for d in (-.13, .13)]
    alb = lambda xz, sp, h: ['albero', float(xz[0]), float(xz[1]), 0, dict(sp=sp, h=h)]
    og = lambda t, xz, r=0: [t, float(xz[0]), float(xz[1]), float(r), {}]
    vc = math.atan2(*c.u[0]); mr = 'muretto+ringhiera'
    ANGOLO = [*pt(c, (231.5, -6.7), (225.6, -6.9), (222.8, -8.3)), *pt(x, (8.6, 3.7), (14.8, 3.6), (14.8, 5.5), (9.6, 5.5)), *pt(c, (229, -7.4), (231.5, -7.4))]
    return dict(dominio=[SVINC, VERDE, NODOD, pt(g, (3, 3), (10, 3), (10, 7.85), (5.6, 7.9)), pt(c, (212, -8.1), (212, 0), (229, 0), (229, -8.9)) + pt(x, (9.4, 7.2)), pt(p, (17.4, -3), (27, -1.8), (27, 0), (17.4, 0))], carreggiata=[SVINC, NODO, PIAZ],
     filo_strada=[(RM, PIAZ)],
     aiuole=[('prato', 14, pt(c, (3, 3.95), (20, 5.95), (36, 7.25), (44, 8.15), (47.4, 9.2), (47.4, 10.0), (36, 9.35), (3, 7.35))), ('prato', 14, TRI), ('prato', 12, VERDE), ('prato', 8, pt(x, (15, 5.85), (23.8, 5.85), (23.8, 6.65), (15, 6.95)))],
     # triangolo di pietra rosa fra chi esce verso nord e chi esce verso sud, isola col pannello luminoso, spartitraffico fra le due canne sotto la ferrovia, cordolo della piazzola
     isole=[(4, 12, pt(c, (75.4, 6.4), (81.4, 7.2), (76.6, 14.2))), (CC, 14, pt(c, (57.4, 4.0), (61.8, 3.9), (62.6, 5.2), (60.6, 7.2), (57.6, 6.2))), (CC, 15, pt(c, (257.4, -.6), (257.4, .6), (302.2, .6), (302.2, -.6))), (CC, 12, [tuple(z) for z in LineString([(-212.4, 97.0), (-200.95, 104.75), (-197.5, 109.1)]).buffer(.16, cap_style='flat').exterior.coords[:-1]])],
     zebrature=[('b', 40, pt(c, (48.6, 2.9), (57, 2.9), (57, 6.6), (60.6, 7.6)), (c.p(50, 3), c.p(51, 4.2))), ('b', 40, pt(c, (62.9, 3.1), (68.4, 3.4), (70.6, 8), (68.8, 15.4), (65, 12.2), (61.4, 7.7), (63, 5.4)), (c.p(64, 3), c.p(65.3, 7))),
                ('b', 50, pt(c, (221.4, -.05), (229, -1.9), (243, -2.4), (257, -2.2), (257, 2.2), (243, 2.2), (229, .5)), (c.p(240, 0), c.p(241.2, 1))), ('b', 40, pt(c, (257.6, .8), (302, .8), (302, 1.75), (285, 2.1), (257.6, 2.2)), (c.p(260, 0), c.p(261.2, 1))), ('b', 40, pt(c, (257.6, -.8), (302, -.8), (302, -1.75), (285, -2.1), (257.6, -2.2)), (c.p(260, 0), c.p(261.2, -1))),
                ('b', 40, ANGOLO, (x.p(9, 3), x.p(10.4, 5))), ('b', 35, pt(c, (95, -3.8), (98.2, -3.8), (97.4, -5.5), (95, -5.5)), (c.p(95, -4), c.p(96, -5))), ('b', 35, pt(c, (106.4, -5.5), (107.2, -3.8), (111.4, -3.8), (109.6, -5.5)), (c.p(107, -4), c.p(108, -5.2))), ('b', 35, pt(c, (150.4, -5.6), (151, -3.9), (153.2, -3.9), (153.2, -5.6)), (c.p(151, -4), c.p(152, -5.2)))],
     righe=[*doppia((4, -1.5), (30, -1.5), (62, -.4), (100, -.4)), *tratt((100, -.4), (145, -.4)), *doppia((145, -.4), (153.6, -.4)), *doppia((158, -.4), (178, -.4)), *tratt((178, -.4), (200, -.4)), *doppia((200, -.4), (221.4, -.1)),
            ('b', 12, 0, pt(c, (3, 3.25), (20, 5.25), (36, 6.45), (43, 7.2))), ('b', 12, D1, pt(c, (43, 7.2), (49.6, 9.2), (55.6, 12.9))), ('b', 12, D1, pt(c, (210.6, -3.8), (222, -5.3), (231, -5.7))), ('b', 12, 0, pt(c, (231, -5.7), (256, -5.7))), ('b', 12, 0, [(-203.4, 84.6), (-201.6, 88.4)]), ('b', 12, 0, [(-212.8, 95.9), (-210.9, 96.8), (-200.4, 104.0), (-197.6, 107.6)])],
     strisce=[((-211.8, 86.9), (-213.3, 95.8), (-210.4, 96.6), (-208.8, 85.7), 10)], segni=[['STOP', -202.8, 85.9, math.atan2(.86, -.5), 2.1, 1.7]],
     muri=[('ringhiera', 1.9, pt(c, (26.2, -7.85), (31.8, -7.8))), ('ringhiera', 1.7, pt(g, (7.4, -4.36), (20.6, -4.36))), (mr, 1.9, [*pt(g, (20.6, -4.36), (44.8, -4.36)), (-205.2, 82.2), (-201.6, 78.8)]),
           ('ringhiera', 2.0, pt(c, (62.6, -9.4), (71.8, -9.4))), ('ringhiera', 1.8, pt(c, (94.4, -8.55), (98.6, -8.5))), (mr, 1.6, pt(c, (117.6, -7.8), (124.4, -7.55))), (mr, 1.6, pt(c, (127.6, -7.45), (130.4, -7.3))),
           # villa d'angolo: muretto con pannelli verdi e pilastrini, poi siepe
           (mr, 1.9, pt(c, (152.6, -8.1), (157.6, -8.1))), ('cancello', 1.9, pt(c, (157.6, -8.1), (161.2, -8.1))), (mr, 1.9, pt(c, (161.2, -8.1), (170, -8.1))), ('cancello', 1.9, pt(c, (170, -8.1), (173.4, -8.1))), (mr, 1.7, pt(c, (173.4, -8.1), (185.8, -8.15))), ('cancello', 1.8, pt(c, (185.8, -8.15), (189.2, -8.15))), ('muretto+siepe', 1.8, [*pt(c, (189.2, -8.15), (209.6, -8.2)), (-184.0, 268.3), *pt(x, (12, -6.15))]),
           ('cancello', 1.8, pt(x, (12, -6.15), (15, -6.15))), ('muretto', 1.5, pt(x, (15, -6.15), (16.2, -6.15))), ('cancello', 1.8, pt(x, (16.2, -6.15), (20.6, -6.15))), (mr, 1.6, pt(x, (20.6, -6.15), (23.8, -6.15))), ('ringhiera', 1.1, pt(x, (11, 7.15), (23.8, 6.75), (24, 5.6))),
           # corso, lato di ponente
           ('muretto+siepe', 1.8, pt(c, (106.4, 8.05), (110.4, 8.05))), ('cancello', 1.8, pt(c, (110.4, 8.05), (113.4, 8.05))), ('muretto+siepe', 1.8, pt(c, (113.4, 8.05), (122, 8.05))), (mr, 1.7, pt(c, (151.6, 8.05), (168.8, 8.05))), ('cancello', 1.7, pt(c, (207, 8.2), (211, 8.2))),
           ('ringhiera', .8, pt(c, (82.6, 19), (84.6, 13.8), (88, 9.5), (89.4, 11.6))), ('pietra', 1.6, [(-289.5, 79), (-287.1, 85.3), (-265.9, 121.2)]),
           # via San Pietro: a sud muro di pietra continuo, a nord recinti bassi, poi intonaco
           ('pietra', 2.1, fronte(p, 'd', 7, 104.5)), ('muretto+siepe', 1.9, fronte(p, 's', 29.6, 38.4)), (mr, 1.5, fronte(p, 's', 40.4, 47)), ('cemento', 1.8, fronte(p, 's', 49.6, 81.6)), ('cemento', 2.0, fronte(p, 's', 87.4, 90.4)), (mr, 1.7, [*pt(k, (84.4, -3.4), (87.4, -3.2)), *fronte(p, 's', 95.6, 107.6)]), ('cancello', 1.7, fronte(p, 's', 107.6, 110)), (mr, 1.6, fronte(p, 's', 110, 113.8)),   # da qui i muri e lo STOP sono in vie_nB.py
           # via alle Cantine
           ('cemento', 1.8, fronte(k, 'd', 26.9, 52)), ('cemento', 1.7, [*fronte(k, 'd', 52, 87.2), *pt(p, (90.4, -1.6))]), (mr, 1.5, fronte(k, 's', 47, 64.3)),
           # via dell'Arte Figulina
           (mr, 1.6, [(-191.35, 91), (-191.65, 99.5), (-190.1, 101.7), (-188.6, 105.6)]), ('ringhiera', 1.5, [(-220.8, 101.8), (-213.9, 104.5), (-203.3, 110)]), ('cancello', 1.6, fronte(f, 's', 35, 39)), (mr, 1.6, fronte(f, 's', 39, 56)), (mr, 1.6, fronte(f, 's', 56, 93)), (mr, 1.9, fronte(f, 's', 93, 101)), ('cancello', 1.9, fronte(f, 's', 101, 104)), (mr, 1.9, fronte(f, 's', 104, 113.4)),
           (mr, 1.5, fronte(f, 'd', 37, 42.4)), (mr, 1.5, fronte(f, 'd', 54.6, 62.4)), (mr, 1.6, fronte(f, 'd', 84.4, 88.6))],
     oggetti=[alb(c.p(78, -4.9), 'platano', 12), alb(c.p(126, -4.9), 'platano', 11), alb(c.p(137, 4.1), 'platano', 13), alb(c.p(160.8, 4.1), 'platano', 13), alb(c.p(9, 12.6), 'latifoglia', 13), alb(c.p(17, 13.4), 'latifoglia', 13), alb(c.p(26, 19), 'cipresso', 11), alb(c.p(221, 13), 'cipresso', 11), alb(c.p(217.5, 14.6), 'latifoglia', 10),
              alb((-207.4, 91.4), 'oleandro', 2.6), alb((-204.6, 90.4), 'oleandro', 3.2), alb((-203.6, 93.6), 'oleandro', 2.8), alb((-96.6, 156.4), 'pino', 11), alb((-116.4, 145.0), 'latifoglia', 9), alb((-111.9, 252.2), 'arbusto', 2.6), alb((-116.8, 248.6), 'arbusto', 2.8), alb((-182.2, 264.6), 'palma', 11),
              og('lampione', (-205.4, 92.0)), og('lampione', c.p(26, 6.9)), og('lampione', c.p(12, 6.6)), og('lampione', c.p(206.6, -7.4)), og('lampione', c.p(154, 5.6)), og('lampione', k.p(77, 2.75)), og('lampione', x.p(24.6, -5.7)), og('lampione', p.p(35.2, 1.9)),
              og('cassonetti', c.p(96.4, -4.9), vc), og('cassonetti', c.p(148.6, -5.0), vc), og('cassonetti', f.p(1.6, 2.6), 1.0), *[og('archetto', k.p(s, -3.2), 0) for s in (13, 17.2, 21.4)], *[og('paletto', c.p(s, -5.95)) for s in (108.2, 110, 117.6, 119.2)], *[og('paletto', f.p(s, 3.05)) for s in (111.6, 113)]])

CORTILE = dict(bandiere=128 | 64)   # corsia di parcheggio: ci si guida, ma il traffico non ci passa
NODI = {3180: ('na_corso', 3.8, -1.5), 3229: ('na_corso', 37.5, -1.3), 3241: ('na_corso', 67.7, -.4), 3134: ('na_corso', 92.8, -.4), 3135: ('na_corso', 101.7, -.4), 3136: ('na_corso', 125.4, -.4), 3137: ('na_corso', 147, -.4), 3138: ('na_corso', 149.4, -.4), 2940: ('na_corso', 217, -.4), 2941: ('na_corso', 223, -.3),
        3132: ('na_corso', 249.8, 3.9), 3130: ('na_corso', 260, 3.9), 3112: ('na_corso', 251.9, -4.0), 3111: ('na_corso', 261, -4.0), 3491: ('na_cant', 37, -.8), 3273: ('na_fig', 33, -2.1)}
TRATTI = {
 4073: ('Corso Giuseppe Mazzini', [('na_corso', 28, -1.4), ('na_corso', 14, -.3)]), 3985: ('Via alla Massa', [('na_massa', 9, 0), ('na_massa', 15, 0)]),
 4070: ('Corso Giuseppe Mazzini', [('na_corso', 50, -.8), ('na_corso', 62, -.4)]), 3833: ('Corso Giuseppe Mazzini', [('na_corso', 229, 2.4), ('na_corso', 240, 3.9)]), 3795: ('Corso Giuseppe Mazzini', [('na_corso', 240, -4.0), ('na_corso', 229, -3.4)]),
 3981: ("Via dell'Arte Figulina", [('na_figw', 6, -.6), ('na_figw', 14, -1.2), ('na_figw', 32, -1.2)]), 4056: ("Via dell'Arte Figulina", [('na_fig', 6, -2.3), ('na_fig', 30, -2.3)]), 4055: ("Via dell'Arte Figulina", [('na_fig', 40, -1.9), ('na_fig', 90, -1.7), ('na_fig', 108, -.8)]), 4358: ('Via alle Cantine', [('na_cant', 10, -.6), ('na_cant', 28, -.8)]), 4359: ('Via alle Cantine', [('na_cant', 45, -.8), ('na_cant', 80, -.7)]),
 3973: ("Via dell'Arte Figulina", [(-213.6, 100.6), (-200.4, 108.2)], CORTILE),
}
