"""Est, settore B (gt85): corso Ferrari da via al Mare alla galleria con la rotonda della sfera, via Alba Docilia, via Lanfranco alta, corso Vittorio Poggi, via al Mare e via Torre del Capo.
Ortofoto misurata sulla rotonda e sui cordoli: vero = ortofoto + (1,2; -0,5) come in centro; i tetti alti pendono altri 2,5 m circa verso est e sud.
Formato in vie_dritte.py. Fronti dalla carta regionale (in collina e' da muro a muro, buona a mezzo metro), larghezze dagli scatti singoli, slarghi dall'ortofoto. A ponente si attacca a vie_estA.py sulla linea x = 475."""
import math
import numpy as np
from shapely.geometry import LineString, Polygon
RR, CB, AS, GR = 17, 5, 11, 16   # resina rossa, cubetti di porfido, asfalto di marciapiede, autobloccanti grigi
D1 = [1.0, 1.0]; D3 = [3.0, 3.0]
def dash(o, s0, s1, tr=D1): return (o, s0, s1, 'b', 12, tr)
def lin(o, s0, s1, col='b', cm=12): return (o, s0, s1, col, cm, 0)
def fuori(f, *capi): return [*capi[:1], *[(s, round(o + .1, 2)) for s, o in f], *capi[1:]]   # niente marciapiede: l'asfalto arriva al piede del muro
NUDO = [(0, 0), (400, 0)]
CEN = (555.8, 564.1)   # centro della rotonda
CORSO = [(543, 571.69), (502.6, 589.24), (470, 601.77)]   # a ponente della villa gialla gira di due gradi e prende la direzione di vie_estA.py
ALBA = [(470, 531.7), (521, 534.9)]
LANF = [(468.4, 528.4), (493.4, 492.2), (510.8, 466.9), (516.3, 457), (518.2, 448), (517.4, 441)]
POGGI = [(569.6, 574.85), (573, 578.5), (580, 586), (586, 595.4), (588.4, 601), (590.9, 612.9), (592.5, 622.7), (599.7, 682.3), (602.3, 696), (605.8, 705.4), (609.9, 712.3), (617.7, 721.4), (626.7, 729.3), (635.9, 733.1), (641.8, 734), (647.8, 734.4), (663.8, 733.9), (689.8, 734.7), (697.8, 734.7), (715.8, 733.7), (729.6, 731.5), (739.6, 731), (743.4, 732), (747.1, 733.7), (756.5, 739.9), (762.5, 741.6), (766.8, 739.8), (770.1, 735.9), (772.8, 731.7), (774.9, 727.3), (775.9, 722.5), (775.5, 717.5)]
MARE = [(463.8, 607), (466.5, 613.3), (494.7, 680.2), (497.6, 686.6), (501.7, 688.9), (517.6, 691), (531.5, 692.4), (556.6, 695.6), (563.2, 696.9), (566.6, 700.4), (567.7, 705.2), (568.6, 716.4), (571.2, 734.2), (574.1, 745.9), (579.8, 764.3), (583.4, 777)]
CAPO = [(775.9, 722.5), (775.5, 717.5), (772.4, 713.2), (767.9, 709.2), (764.5, 707.3), (760.6, 706.2), (752.6, 705.6), (742.6, 705.9), (718.7, 708.4), (706.7, 707.9), (702.8, 707.3), (699.4, 705.1), (696.5, 702.3), (693.2, 697.4), (691, 689.6), (690.9, 685.6), (691.5, 681.7), (695.6, 674.8), (699.9, 670.7), (703.5, 668.8), (711.2, 666.9), (717.2, 666.5), (725.2, 666.9), (747, 670.4), (750.9, 670.5), (776.7, 666.8), (794.3, 663.3), (800.3, 663.3), (808, 665.3), (814, 668.5), (822, 677.8), (828, 689)]
P_FS = [(5, 8.6), (9, 7.6), (14, 6.8), (26.4, 5.9), (38, 5.2), (129, 5.1), (134, 4.6), (150, 4.3), (161, 4.5), (167, 5.1), (175, 4.9), (180, 5.5), (194, 5.2), (195, 4.6), (204, 4.6), (205, 5.5), (264, 4.6), (288, 5.0), (292, 3.95), (296, 3.8), (311, 5.3), (316, 4.6), (319, 3.25), (326, 2.0), (336, 2.4)]
P_FD = [(3.5, 9.6), (14, 9.6), (15.2, 5.9), (16, 5.85), (25, 5.2), (32, 5.5), (54, 5.0), (125, 5.2), (146, 4.5), (170, 5.2), (173, 5.6), (180, 5.3), (188, 5.6), (206, 4.5), (224, 4.5), (235, 5.2), (260, 5.05), (270, 4.4), (288, 4.5), (294, 3.3), (299, 3.6), (303, 5.0), (310, 6.4), (315, 4.6), (320, 3.1), (326, 2.4), (336, 3.2)]
M_FS = [(6.9, 3.1), (31, 3.3), (78, 3.3), (85, 3.2), (88, 2.75), (111, 2.6), (124, 2.8), (146, 2.4), (152, 3.6), (157, 5.0), (161.5, 3.0), (165, 2.5), (207, 2.45), (222, 2.7)]
M_FD = [(6.9, 3.1), (38, 3.0), (60, 3.3), (80, 3.35), (86, 4.2), (89, 4.2), (92, 2.9), (131, 2.9), (146, 2.2), (153, 2.3), (158, 2.6), (175, 2.6), (196, 2.8), (222, 2.6)]
C_FS = [(5, 2.4), (22, 2.65), (29, 4.1), (51, 4.0), (76, 2.6), (90, 2.65), (94, 3.5), (107, 2.9), (114, 3.7), (129, 2.6), (134, 2.0), (140, 2.0), (175, 3.3), (209, 3.3), (226, 4.4), (239, 3.7), (244, 2.2), (262, 1.8)]
C_FD = [(5, 3.0), (21, 3.0), (34, 4.4), (72, 2.4), (87, 2.4), (95, 3.1), (105, 2.5), (113, 3.2), (134, 1.8), (144, 2.1), (160, 2.1), (175, 3.5), (215, 3.2), (224, 3.9), (246, 1.8), (262, 1.8)]
O_FS = [(7.5, 7.7), (37.6, 7.7)]
S_FD = [(5.5, 4.2), (15, 4.2), (22, 4.6), (34, 5.6), (44, 3.4)]

VIE = [
 # corso Ferrari fra la rotonda e via al Mare: a mare marciapiede d'asfalto coi platani, a monte marciapiede coi parapedonali fino alle strisce e poi posti a filo della strada
 dict(n='eb_corso', asse=CORSO, fs=[(0, 7.0), (34, 7.0), (35, 7.4), (74, 7.4)], fd=[(4.4, 8.6), (8, 6.8), (13, 6.4), (36, 6.3), (74, 6.3)],
  cs=[(-1, 4.6), (.5, 4.0), (79, 4.0)], cd=[(3.6, 6.1), (5, 5.6), (6.2, 5.2), (7.4, 4.9), (8.6, 4.6), (10, 4.3), (11.6, 4.0), (13.2, 3.75), (28.6, 2.3), (29.2, 6.4), (79, 6.4)], ms=AS, md=AS,
  righe=[lin(3.1, 14.2, 28.4), dash(-.1, 35, 70, D3), lin(-2.8, 34.6, 74), lin(-3.75, 13, 30)], strisce=[(32.3, 3.0, dict(o1=2.0))], scivoli=[('s', 8.3, 12.6)]),
 dict(n='eb_corso_n', solo=1, asse=CORSO, cs=NUDO, cd=[(0, 4.6), (90, 4.6)], sosta=[('d', 'linea', 36.4, 57.4, 'b', dict(prof=2.2, senza=1, verso=-1)), ('d', 'linea', 61.4, 71.8, 'b', dict(prof=2.2, verso=-1))]),
 # verso la galleria. Fino alle strisce dalle foto, poi stimata: sotto gli alberi l'ortofoto non fa vedere niente
 dict(n='eb_gall', asse=[(572, 570.2), (600, 570.2), (640, 570.9)], fs=[(8, 6.8), (18, 6.1), (28, 5.7), (48, 5.55), (64, 5.5)], fd=[(10, 5.0), (28, 5.4), (64, 5.4)],
  cs=[(6, 4.75), (8, 4.4), (18, 4.2), (29.4, 4.2), (30.6, 5.7), (48, 5.65), (68, 5.6)], cd=[(5, 3.5), (18, 4.2), (24, 4.2), (40, 2.3), (68, 1.6)], ms=AS, md=AS,
  righe=[lin(-4.0, 7, 29), lin(-.9, 22, 34), dash(-1.1, 34, 64, D3), lin(1.9, 40, 64)], strisce=[(20.4, 3.6, dict(o0=3.95, o1=-1.0))]),
 # via Alba Docilia: due sensi, auto dai due lati, resina rossa davanti ai palazzi; a ponente del 17937 niente marciapiede, un passaggio zebrato lungo il muretto
 dict(n='eb_alba', asse=ALBA, fs=[(15.6, 5.7), (44.7, 5.85), (45.2, 5.5), (51, 5.2)], fd=[(5, 5.2), (14, 6.3), (33, 5.4), (33.6, 5.3), (51.1, 5.4)],
  cs=[(-2, 8), (14.6, 8), (15.4, 4.95), (44.4, 5.1), (45.2, 5.6), (52, 5.3)], cd=[(-2, 4.4), (14.6, 4.4), (15.6, 6.4), (26.4, 5.8), (27.2, 3.75), (53, 3.75)], ms=RR, md=[(0, 15, AS), (15, 53, RR)],
  sosta=[('s', 'linea', 19.4, 45, 'b', dict(prof=1.9, senza=1, verso=-1)), ('d', 'linea', 5.2, 14.6, 'b', dict(prof=2.0, senza=1)), ('d', 'linea', 29.6, 40.4, 'b', dict(prof=1.9)), ('d', 'moto', 41.4, 54, 'b', dict(prof=1.75))],
  strisce=[(17.2, 3.2, dict(o1=6.2))]),
 # tre posti a pettine davanti allo spigolo del 17948: il giallo dei disabili, una zebra gialla, due bianchi
 dict(n='eb_alba_dis', solo=1, asse=[(481.0, 527), (477.4, 519.2)], cs=NUDO, cd=[(0, 3.9), (10, 3.9)], sosta=[('d', 'pettine', .1, 2.6, 'g', dict(prof=3.9, occ=0)), ('d', 'pettine', 4.0, 8.6, 'b', dict(prof=3.9, passo=2.3, occ=1))]),
 # parcheggio fra la rotonda e il palazzo curvo
 dict(n='eb_lotto', solo=1, asse=[(546.6, 536.6), (564.9, 553)], cs=NUDO, cd=[(0, 0), (18.3, 0), (18.4, -1.0), (30, -1.0)], sosta=[('d', 'pettine', .9, 18.1, 'b', dict(prof=4.7, passo=2.45)), ('d', 'moto', 18.6, 23.6, 'b', dict(prof=2.1))]),
 # via Lanfranco: muretto con ringhiera a sinistra, auto e rete scura a destra. Oltre l'incrocio col ramo di ponente stimata
 dict(n='eb_lanf', asse=LANF, fs=[(11, 3.4), (62, 3.4), (67, 4.0), (84.5, 4.0), (85.4, 4.8), (93.4, 4.75)], fd=[(15, 4.95), (70, 4.95), (75, 5.2), (85, 5.6), (98, 5.4), (102, 5.0)],
  cs=[(6, 3.5), (62, 3.5), (67, 4.1), (84, 4.1), (85.2, 3.4), (96, 3.4)], cd=[(6, 4.1), (70, 4.1), (70.8, 5.15), (75, 5.3), (85, 5.7), (98, 5.5), (104, 5.1)], ms=RR, md=AS,
  sosta=[('d', 'linea', 16.4, 32.4, 'b', dict(prof=2.1, senza=1)), ('d', 'linea', 34.6, 45.2, 'g', dict(prof=2.1, senza=1)), ('d', 'linea', 47.6, 68.8, 'b', dict(prof=2.1, senza=1))]),
 dict(n='eb_ramo', asse=[(510.8, 466.9), (470, 453.92)], fs=O_FS, fd=[(2.4, 5.0), (28.4, 4.6), (29.6, 5.5), (37.6, 5.5)], cs=fuori(O_FS, (6, 7.8), (42, 7.8)), cd=[(0, 3.8), (28.4, 3.5), (42, 4.2)], ms=AS, md=[(0, 28.4, RR), (28.4, 42, AS)],
  sosta=[('s', 'pettine', 8.6, 37.4, 'b', dict(prof=5.0, passo=2.4))], scivoli=[('d', 8, 26)]),
 # stimata: dietro il 17949, larghezza della carta, auto lungo il palazzo come nell'ortofoto
 dict(n='eb_dietro', asse=[(517.4, 443.5), (510, 444.7), (482, 436.4), (478.1, 427.7)], fs=[(5, 4.6), (7.6, 4.1), (39, 4.1), (44, 4.0)], fd=S_FD, cs=[(2, 3.0), (46, 3.0)], cd=fuori(S_FD, (2, 4.3), (46, 3.5)), ms=AS, md=AS, sosta=[('s', 'linea', 9, 35, 'b', dict(prof=1.95, senza='tutto', occ=.6))]),
 # corso Vittorio Poggi: dopo le prime case niente marciapiedi, muro contro muro. Fra s 50 e 110 nessuno scatto: stimata
 dict(n='eb_poggi', asse=POGGI, fs=P_FS, fd=P_FD, cs=[(0, 2.1), (8, 2.4), (9.6, 7.6), (14, 6.9), (26.4, 6.0), *[(s, round(o + .1, 2)) for s, o in P_FS[4:]], (339, 2.5)], cd=[(0, 7.0), (9, 7.0), (10.4, 3.4), (12, 3.1), (17, 3.05), (17.8, 4.1), (23, 4.0), (24.2, 4.4), (54, 4.2), (116.4, 4.2), (117.4, 5.25), (125, 5.3), *[(s, round(o + .1, 2)) for s, o in P_FD[8:]], (339, 3.3)], ms=AS, md=AS,
  sosta=[('s', 'linea', 18, 28.6, 'b', dict(prof=2.05, verso=-1)), ('d', 'moto', 18.2, 23, 'b', dict(prof=1.9)), ('d', 'linea', 25, 50.4, 'b', dict(prof=1.95, senza=1)), ('d', 'linea', 56, 71.6, 'b', dict(prof=2.0, senza=1, occ=.6)), ('d', 'linea', 77, 113, 'b', dict(prof=2.0, senza=1, occ=.7)),
         ('d', 'linea', 118, 138.8, 'b', dict(prof=2.0, senza=1)), ('d', 'linea', 150, 171, 'b', dict(prof=2.0, senza=1)), ('d', 'linea', 187, 202.6, 'b', dict(prof=2.0, senza=1)), ('d', 'linea', 210, 228, 'b', dict(prof=2.0, senza=1, occ=.6)), ('d', 'linea', 240, 261, 'b', dict(prof=2.0, senza=1))],
  righe=[lin(1.75, 3.4, 10)], stop=[(5.7, .2, -1)]),
 # via Torre del Capo: stimata, da muro a muro come nella carta
 dict(n='eb_capo', asse=CAPO, fs=C_FS, fd=C_FD, cs=fuori(C_FS, (0, 2.4), (266, 1.9)), cd=fuori(C_FD, (0, 3.1), (266, 1.9)), ms=AS, md=AS, sosta=[('s', 'linea', 29.6, 45.2, 'b', dict(prof=2.0, senza='tutto', occ=.7))]),
 # via al Mare: auto sulla destra nel primo tratto, passaggio pedonale segnato da una riga lungo il muro di sinistra fino al mare
 dict(n='eb_mare', asse=MARE, fs=M_FS, fd=M_FD, cs=fuori(M_FS, (2, 3.2), (226, 2.8)), cd=fuori(M_FD, (2, 3.2), (226, 2.7)), ms=AS, md=AS, sosta=[('d', 'linea', 16, 73, 'b', dict(prof=1.95, senza=1))],
  righe=[dash(-1.95, 10, 82), dash(-1.45, 92, 148), dash(-1.05, 166, 218)], stop=[(5.4, .4, -1)]),
 dict(n='eb_testa_d', solo=1, asse=[(573.2, 773.8), (576.8, 767.9)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', .2, 6.2, 'g', dict(prof=4.6, passo=3.0, occ=.5))]),
 dict(n='eb_testa_f', solo=1, asse=[(583.3, 764.5), (587.1, 778)], cs=NUDO, cd=NUDO, sosta=[('s', 'linea', 1.4, 12.4, 'g', dict(prof=2.1, passo=5.5))]),
]

def ALTRO(V):
    c, g, a, l, r, d, p, k, m = (V['eb_' + q] for q in ('corso', 'gall', 'alba', 'lanf', 'ramo', 'dietro', 'poggi', 'capo', 'mare'))
    pt = lambda v, *z: [tuple(map(float, v.p(*q))) for q in z]; q4 = lambda v, s0, s1, o0, o1: pt(v, (s0, o0), (s1, o0), (s1, o1), (s0, o1))
    scala = lambda v, s0, s1, o0, o1: (*q4(v, s0, s1, o0, o1), round((s1 - s0) / .9))   # passaggio zebrato che corre lungo la strada
    def muro(v, lato, s0, s1, tipo, h): return (tipo, h, pt(v, *v.filo(v.d['f' + lato], -1 if lato == 's' else 1, s0, s1)))
    def orlo(v, lato, s0, s1, q): return pt(v, *((s, o - math.copysign(q, o)) for s, o in v.filo(v.d['f' + lato], -1 if lato == 's' else 1, s0, s1)))   # riga che segue il muro
    giro = lambda raggio, n=48: [(CEN[0] + raggio * math.cos(2 * math.pi * i / n), CEN[1] + raggio * math.sin(2 * math.pi * i / n)) for i in range(n)]
    disco = lambda raggio: [(579.6 + raggio * math.cos(.196 * i), 780.7 + raggio * math.sin(.196 * i)) for i in range(32)]   # tondo di porfido a filo in fondo a via al Mare
    dentro = lambda poli, q: list(Polygon(poli).buffer(-q, join_style='mitre').exterior.coords)
    # rotonda: cordolo esterno (carreggiata) e filo dei muri (dominio)
    NORD_O = [(537.2, 567.6), (539.6, 565.3), (541.7, 562.7), (543.0, 560), (543.6, 557.2), (543.6, 554.5), (543.0, 552.0), (542.0, 550.2), (540.5, 548.7), (537.2, 545.2), (535.7, 542.5)]
    RES = [(532.5, 539.4), (529, 538.8), (526, 538.75), *pt(a, (50.5, 3.75))]   # cordolo della resina rossa davanti al 17937
    NORD_E = [(569, 558), (570.6, 561.2), (573.4, 563.8), (577, 565.2), (582, 565.85)]
    SUD = [(582, 573.75), (577, 573.6), (573.8, 574.3), (573.7, 575.4), (575.6, 577.9), (577.5, 579.8), *pt(p, (8, -2.4), (8, 7.0), (3, 7.0)), (566, 581.4), (564, 579.6), (560, 577.6), (557, 576.7), (555, 576.2), (546, 575.7), *pt(c, (.5, -4.0), (3.6, -4.0), (3.6, 6.1))]
    LOTTO = [(541.5, 531.2), (543, 529.7), (555.8, 529.5), (569.1, 543.7), (569.4, 550.0), (567.3, 552.6)]
    ROT = [*pt(a, (50.5, -4.6)), (526, 531.5), *LOTTO, *NORD_E, *SUD, *NORD_O, *RES]
    MURO_NO = [(530.5, 540.9), (534.2, 542.4), (535.6, 546.3), (537.8, 549.8), (540.4, 553.4), (541.0, 556.4), (540.6, 559.2), (539.6, 561.4), (537.6, 564.0), (535.2, 566.4), (533, 568.4), (530.9, 569.7), *pt(c, (13, 6.4))]
    MURO_NE = [*pt(V['eb_lotto'], (18.4, -.6), (24.9, -.6)), (567.6, 554.1), (569.6, 556), (571.2, 558.7), (573.7, 561.3), (576.6, 562.7), *pt(g, (8, -6.8), (18, -6.1))]
    MURO_S = [*pt(c, (0, -7.0)), (547, 579.5), (563, 579.7), *pt(p, (4, 9.6), (13.9, 9.6))]
    TUTTO = [*pt(a, (50.5, -5.2)), (528.7, 530.1), (540.3, 529.7), (555.8, 529.5), (569.3, 543.9), (571.6, 549.4), (567, 553), *MURO_NE[3:], *pt(g, (18, 5)), (582, 575.2), *pt(p, (14, -6.8), (14, 9.6)), *MURO_S[-2::-1], *pt(c, (13, 0)), *reversed(MURO_NO), *pt(a, (50.5, 5.4))]
    ISN = [(547.6, 530.9), (544.7, 530.9), (543.4, 533), (542.8, 535.6), (543.5, 538), (545.7, 540.3), (549.8, 544.7), (554.3, 549.1), (558.3, 551.1), (563.4, 552.6), (566.6, 555.4), (567.4, 553.2), (564.9, 553), (546.6, 536.6), (549.9, 533.0)]
    AIN = [(547.0, 537.5), (547.1, 539.4), (551.0, 543.6), (555.2, 547.7), (559.0, 549.6), (561.2, 550.3)]
    PUNTA_O, PUNTA_N, PUNTA_P = [*pt(c, (-2.0, 1.85), (-2.3, -1.85), (12.6, -.1))], [(551.2, 550.5), (546.1, 553.4), (545.6, 546.6)], [(569.9, 578.2), (568.6, 575.0), (565.4, 575.1), (567.0, 577.3)]
    PUNTA_E = [(570.2, 565.5), (571.4, 566.8), (574.8, 568.7), (578.4, 569.7), (582, 570.0), (582, 570.75), (571.5, 570.75)]
    NASO = [(573.8, 574.3), (577, 573.6), (580.4, 574.0), (580.2, 578.8), (577.5, 579.8), (575.6, 577.9), (573.7, 575.4)]
    # incrocio di via Lanfranco con via Alba Docilia, la meta' a levante di x = 470
    INCR = [*pt(a, (0, 3), (15, 3), (15.2, -4.9)), (484.4, 527.3), (484.3, 524.4), (483.4, 522.4), (481.5, 521.1), *pt(l, (15.2, 4.1), (8, 0)), (470, 526)]; INCRD = [*pt(a, (0, 3), (15.6, 3), (15.6, -5.7)), (485.5, 523.5), (484.4, 521.5), (482.3, 520), *pt(l, (15.2, 4.95), (8, 0)), (470, 526)]
    BOCCA = [*pt(a, (44.9, -5.2)), (515.1, 528.6), (526.2, 529.9), (526, 531.5), *pt(a, (50.8, -4))]
    NODO_L = [*pt(l, (72, 0), (69, -4.1), (66.5, -4.1)), *pt(r, (7, -7.8), (7, 3.8), (3.4, 3.8)), *pt(l, (84, 0))]
    NORD_L = [*pt(l, (93, -3.4)), (513.7, 441.2), (509.2, 433.4), (515.6, 431.2), (521.4, 440.6), (523.3, 447.4), *pt(l, (93, 0))]
    TESTA = [*pt(m, (219, -2.6)), (586.9, 778.6), (587.2, 786.4), (572, 787.4), (565.5, 785.6), (565.5, 777.4), (571.6, 775.9), (574.9, 770.4), (576.5, 767.2), (576.4, 763), *pt(m, (212, 2.7))]
    OVALE = [pt(c, (30.75 + 1.0 * math.cos(t), 3.35 + 1.0 * math.sin(t)))[0] for t in np.linspace(0, 6.283, 17)[:-1]]
    AIU_S = pt(c, (-.2, -4.15), (7.6, -4.15), (7.9, -4.6), (7.6, -5.8), (6.8, -6.1), (.4, -6.1), (-.4, -5.4)); vaso = lambda s: q4(c, s - .9, s + .9, -4.15, -5.5)
    sbieco = lambda v, s0, s1, o0, o1: (q4(v, s0, s1, o0, o1), (v.p(s0, o0), v.p(s0 + 1, o1)))
    PALI = LineString([(531.2, 572.3), (537.0, 567.9), (539.4, 565.7), (541.5, 562.9), (542.7, 560), (543.2, 557.2), (543.2, 554.5), (542.7, 552.2)]).parallel_offset(.0, 'left')
    PUNTI = [PALI.interpolate(t).coords[0] for t in np.arange(.5, PALI.length, 2.2)]
    return dict(
     dominio=[TUTTO, INCRD, BOCCA, NODO_L, NORD_L, TESTA], carreggiata=[ROT, INCR, BOCCA, NODO_L, NORD_L, TESTA],
     filo_strada=[(CB, pt(c, (8.4, -4.1), (12.4, -4.1), (12.4, -7.0), (8.4, -7.0))), (CB, disco(2.85))],
     isole=[(CB, 10, giro(6.6)), (AS, 12, ISN), (CB, 10, dentro(PUNTA_O[:2] + pt(c, (5.6, -1.0), (5.6, .85)), .5)), (CB, 10, dentro(PUNTA_N, .6)), (CB, 8, dentro(PUNTA_P, .3)), (AS, 12, OVALE), (RR, 12, [*pt(a, (50, 3.75)), (526, 538.75), (529, 538.8), (532.5, 539.4), (535.6, 542.5), (534.2, 542.4), (530.5, 540.9), *pt(a, (50, 5.4))])],
     aiuole=[('prato', 30, giro(4.9)), ('prato', 14, PUNTA_E), ('ghiaia', 20, NASO), ('ghiaia', 14, AIN), ('ghiaia', 14, AIU_S), ('terra', 13, vaso(16.5)), ('terra', 13, vaso(24.5)), ('terra', 12, q4(p, 146.6, 148.2, 3.1, 4.6)),
             ('ghiaia', 16, [(536.0, 542.9), (537.4, 545.3), (540.3, 548.8), (538.3, 549.6), (536.0, 546.1), (534.7, 542.7)]), ('ghiaia', 16, [(547.4, 576.0), (555, 576.5), (558.4, 577.3), (558, 577.9), (547.4, 577.8)]), ('terra', 14, [(560.4, 578.3), (563.8, 579.8), (565.8, 581.6), (569.8, 585.8), (568.6, 586.6), (563.6, 580.6), (560.4, 579.4)]),
             ('prato', 14, pt(g, (42, 3.9), (64, 3.3), (64, 5.3), (42, 5.3)))],
     strisce=[((537.9, 545.6), (545.2, 539.9), (546.9, 542.1), (539.6, 547.8), 9), scala(a, 45, 55, .35, 1.7), scala(a, 19.4, 26.2, 4.2, 5.9), scala(c, 36.4, 69, 5.1, 5.9)],
     zebrature=[('b', 40, *sbieco(c, 36, 65, -2.85, -3.9)), ('g', 50, *sbieco(c, 65, 74, -2.85, -3.9)), ('b', 40, [(582.2, 569.9), (592.6, 568.9), (592.6, 569.6), (582.2, 570.8)], ((582, 570.8), (583, 569.8))), ('g', 40, pt(V['eb_alba_dis'], (2.7, .1), (3.9, .1), (3.9, 3.8), (2.7, 3.8)), (V['eb_alba_dis'].p(2.7, 0), V['eb_alba_dis'].p(3.9, 2)))],
     righe=[('b', 12, 0, orlo(p, 's', 112, 180, .8)), ('b', 12, 0, orlo(p, 's', 250, 336, .6)), ('b', 14, 0, giro(6.95) + giro(6.95)[:1]), ('b', 30, 0, disco(2.7) + disco(2.7)[:1]), ('b', 14, 0, PUNTA_O + PUNTA_O[:1]), ('b', 12, 0, PUNTA_N + PUNTA_N[:1]), ('b', 12, 0, PUNTA_P + PUNTA_P[:1]), ('b', 12, 0, [(582, 570.95), (571.3, 570.95), (570.0, 565.2), (571.5, 566.6), (574.9, 568.5), (578.4, 569.5), (582, 569.8)]),
            ('b', 14, 0, [(554.4, 549.45), (558.2, 551.4), (563.2, 552.95), (568.6, 558.2), (570.3, 561.4), (573.2, 564.1), (577, 565.5), (582, 566.15)]), ('b', 14, 0, [*pt(c, (14.2, 3.1), (11.6, 3.7), (8.6, 4.3), (6.2, 4.9)), (537.5, 567.9), (539.9, 565.5), (542.0, 562.8), (543.3, 560)]), ('b', 14, 0, [(546, 575.4), (555, 575.9), (557.1, 576.4), (560.1, 577.3), (564.2, 579.3), (566.3, 581.2)]),
            ('b', 12, 0, [(525.6, 536.3), (529.4, 537.5), (533, 539.3)]), ('b', 12, 0, pt(p, (3.0, -1.5), (5, -1.6), (9, -1.9))), ('b', 45, 0, pt(p, (2.9, .05), (2.9, 1.65)))],
     denti=[((547.0 - .85, z), (547.0 - .15, z), .5) for z in (573.1, 573.8, 574.5, 575.1)] + [((x, z - .35), (x + .1, z + .35), .5) for x, z in ((543.95, 554.6), (544.6, 554.35), (545.25, 554.1))] + [((570.0, z), (569.3, z), .5) for z in (560.9, 562.0, 563.1, 564.2)],
     segni=[['DIS', *V['eb_alba_dis'].p(1.35, 1.6), math.atan2(.908, -.419), 1.3, 1.5], ['DIS', *V['eb_testa_d'].p(4.7, 2.6), 2.17, 1.3, 1.5]],
     muri=[muro(c, 's', 0, 7.6, 'muretto+siepe', 1.8), muro(c, 's', 8.4, 12.4, 'cancello', 2.1), muro(c, 's', 12.6, 30, 'muretto+ringhiera', 1.7), muro(c, 's', 30.2, 33.4, 'cancello', 1.9), muro(c, 's', 35, 74, 'muretto+siepe', 1.8),
           ('muretto+siepe', 2.4, MURO_NO[1:]), ('siepe', 2.4, pt(c, (13, 6.4), (26.4, 6.35))), ('cancello', 2.0, pt(c, (26.6, 6.35), (29.6, 6.35))), ('siepe', 2.4, pt(c, (29.8, 6.35), (35.6, 6.35))), ('muretto+ringhiera', 2.2, pt(c, (35.8, 6.35), (44, 6.35), (63.4, 6.35))), ('cancello', 2.8, pt(c, (63.6, 6.35), (67.8, 6.35))), ('muretto+ringhiera', 2.0, pt(c, (68, 6.35), (70, 6.35))),
           ('muretto+ringhiera', 1.9, MURO_NE), ('muretto+ringhiera', 1.8, pt(g, (18, -6.1), (28, -5.7), (48, -5.55), (62, -5.5))), ('muretto+siepe', 1.8, MURO_S[:3]), ('muretto+ringhiera', 1.6, [(563, 579.7), (566.6, 585.2), (568.9, 588.3)]), ('muretto', 1.4, pt(g, (11.5, 5.1), (28, 5.4), (62, 5.4))),
           ('muretto+siepe', 1.7, pt(a, (0, 5.15), (5, 5.2), (13.6, 6.25))), ('muretto+ringhiera', 1.6, pt(a, (15.2, 6.35), (33, 5.45))), ('muretto', .8, [(526.4, 530.2), (528.7, 531.4), (540.6, 531.0)]), ('sbarra', 1.0, [(516.2, 528.7), (524.6, 529.6)]),
           ('muretto+ringhiera', 1.6, pt(l, (16.8, -3.45), (18.6, -3.45))), ('muretto+ringhiera', 1.6, pt(l, (20.6, -3.45), (34.4, -3.45))), ('muretto+ringhiera', 1.6, pt(l, (37, -3.45), (62, -3.45), (66, -3.95))), ('muretto+ringhiera', 1.8, pt(l, (15.4, 5.0), (70, 5.0), (75, 5.25), (85, 5.65), (98, 5.45), (102, 5.05))),
           ('siepe', 1.8, pt(r, (8, -7.75), (35, -7.75))), ('muretto+ringhiera', 2.6, pt(r, (28.6, 4.65), (29.8, 5.5), (33, 5.55))), ('muretto+ringhiera', 1.6, pt(d, (6, 4.25), (15, 4.25), (22, 4.65), (33, 5.55))),
           # corso Poggi, lato a monte: pietra con l'edera, cancello della villa, muro di sostegno sempre piu' alto, garage, intonaco coi rampicanti
           muro(p, 's', 9, 29.2, 'muretto', 2.2), muro(p, 's', 29.4, 33.4, 'cancello', 2.3), muro(p, 's', 33.6, 114, 'muretto', 2.2), muro(p, 's', 114, 172, 'muretto+ringhiera', 3.9), muro(p, 's', 172, 184, 'muretto', 2.2), muro(p, 's', 184.2, 188, 'cancello', 2.0), muro(p, 's', 206, 250, 'muretto', 3.0), muro(p, 's', 250, 276, 'cemento', 4.0), muro(p, 's', 276, 288, 'cemento', 5.0), muro(p, 's', 288, 306, 'muretto+siepe', 2.4), muro(p, 's', 306, 321, 'muretto+ringhiera', 1.7), muro(p, 's', 321.2, 325, 'cancello', 1.9), muro(p, 's', 325.2, 334, 'muretto+ringhiera', 1.7),
           # lato a mare: ringhiere e siepi dei palazzi, poi muri intonacati
           muro(p, 'd', 15.6, 36, 'muretto+ringhiera', 1.6), muro(p, 'd', 39, 50, 'muretto+ringhiera', 1.6), muro(p, 'd', 50, 114, 'muretto+siepe', 1.6), muro(p, 'd', 114, 146, 'muretto+siepe', 1.7), muro(p, 'd', 146, 172, 'muretto+ringhiera', 1.6), muro(p, 'd', 178, 206, 'muretto', 2.0), muro(p, 'd', 206, 229, 'muretto+ringhiera', 2.0), muro(p, 'd', 229.2, 232.6, 'cancello', 2.0), muro(p, 'd', 232.8, 262, 'muretto', 2.2), muro(p, 'd', 262.2, 265.6, 'cancello', 2.2), muro(p, 'd', 265.8, 290, 'cemento', 2.5), muro(p, 'd', 290, 303, 'muretto', 2.0), ('cancello', 2.2, pt(p, (304.5, 5.4), (313.5, 5.6))), muro(p, 'd', 315, 328, 'muretto', 3.0), muro(p, 'd', 328.2, 332, 'cancello', 2.2), muro(p, 'd', 332.2, 336, 'muretto', 3.0),
           # via Torre del Capo, stimata: a monte muri a secco, a valle muretti con rete
           muro(k, 's', 6, 28, 'muretto', 1.8), muro(k, 's', 46, 110, 'muretto', 1.8), muro(k, 's', 118, 220, 'muretto', 1.8), muro(k, 'd', 6, 100, 'muretto+ringhiera', 1.5), muro(k, 'd', 116, 218, 'muretto+ringhiera', 1.5),
           # via al Mare
           muro(m, 's', 7.5, 44, 'muretto+ringhiera', 1.8), muro(m, 's', 44.2, 47.4, 'cancello', 1.8), muro(m, 's', 47.6, 84, 'muretto+siepe', 1.8), muro(m, 's', 93, 112, 'muretto', 2.0), muro(m, 's', 112.2, 115.4, 'cancello', 2.0), muro(m, 's', 115.6, 126, 'muretto', 2.0), muro(m, 's', 134, 144, 'muretto+ringhiera', 1.7), muro(m, 's', 144.2, 147.6, 'cancello', 1.9), muro(m, 's', 162, 186, 'muretto+siepe', 2.2), muro(m, 's', 186.2, 189.4, 'cancello', 2.0), muro(m, 's', 189.6, 220, 'muretto+siepe', 2.2),
           muro(m, 'd', 7.5, 40, 'muretto+ringhiera', 1.9), muro(m, 'd', 40.2, 43.4, 'cancello', 1.9), muro(m, 'd', 43.6, 82, 'muretto+ringhiera', 1.9), muro(m, 'd', 93, 150, 'ringhiera', 1.3), muro(m, 'd', 160, 211, 'ringhiera', 1.3),
           ('muretto', 1.6, [(576.5, 767.6), (575.0, 770.2)]), ('muretto+siepe', 2.2, [(585.2, 770.6), (587.0, 778.6), (587.3, 783.6)]), ('muretto', 1.2, [(583.4, 787.0), (587.4, 786.6), (594, 786.2)]), ('ringhiera', 1.0, [(566, 785.9), (572, 787.6), (575.6, 787.3)])],
     oggetti=[['albero', *c.p(16.5, -4.8), 0, dict(sp='platano', h=13)], ['albero', *c.p(24.5, -4.8), 0, dict(sp='platano', h=13)], ['albero', *c.p(59.4, 3.9), 0, dict(sp='platano', h=13)], ['albero', *c.p(73.4, 3.9), 0, dict(sp='platano', h=13)], ['albero', 567.6, 584.6, 0, dict(sp='platano', h=14)], ['albero', *p.p(147.4, 3.9), 0, dict(sp='leccio', h=5)], ['albero', 552.6, 543.6, 0, dict(sp='latifoglia', h=7)],
              ['albero', 556.6, 547.3, 0, dict(sp='arbusto', h=1.6)], ['albero', 548.4, 539.6, 0, dict(sp='arbusto', h=1.5)], ['albero', 576.2, 576.2, 0, dict(sp='arbusto', h=1.2)], ['albero', 578.6, 577.4, 0, dict(sp='arbusto', h=1.8)], ['albero', *c.p(2.4, -5.2), 0, dict(sp='arbusto', h=1.6)], ['albero', 561.8, 579.4, 0, dict(sp='arbusto', h=1.4)],
              ['lampione', *c.p(30.75, 3.35), 0, {}], ['lampione', 579.2, 575.6, 0, {}], ['cassonetti', *p.p(15.2, -5.6), 0, {}], ['cassonetti', 577.4, 766.4, 0, {}], ['panchina', *c.p(70.6, -6.7), math.atan2(.398, .917), {}]]
             + [['paletto', *map(float, q), 0, {}] for q in PUNTI] + [['paletto', *c.p(s, -3.3), 0, {}] for s in range(38, 74, 5)])

# traffico: nella rete la rotonda sta 7 m troppo a levante e troppo piccola; i nodi vanno sull'anello vero (raggio 9,3)
def giro_t(*gradi): return [(round(CEN[0] + 9.3 * math.cos(math.radians(q)), 1), round(CEN[1] + 9.3 * math.sin(math.radians(q)), 1)) for q in gradi]
NODI = {3349: giro_t(12)[0], 3331: giro_t(-125)[0], 3332: giro_t(149)[0], 3417: giro_t(45)[0], 3441: (534.5, 535.8), 3462: ('eb_alba', 49, -.7)}
TRATTI = {
 4145: ('Corso Filippo Ferrari', giro_t(-12, -36, -60, -82, -104)), 4131: ('Corso Filippo Ferrari', giro_t(-145, -167, -189)), 4215: ('Corso Filippo Ferrari', giro_t(129, 108, 87, 66)), 4216: ('Corso Filippo Ferrari', giro_t(28)),
 4306: ('Corso Filippo Ferrari', [('eb_corso', 0, .2), ('eb_corso', 14, -.4), ('eb_corso', 24, -.8), ('eb_corso', 34, -.7), ('eb_corso', 44, -.2), ('eb_corso', 76, -.2)]), 4214: ('Corso Filippo Ferrari', [(571, 568.9), (576, 569.8), (590, 569.8), (602, 569.2), (620, 568.6)]),
 4347: ('Via Alba Docilia', [(548.3, 551.6), (545.4, 546.4), (541.8, 541.4), (538.4, 537.9)], dict(hw=3.9)), 4348: ('Via Alba Docilia', []), 4290: ('Via Alba Docilia', None, dict(bandiere=128 | 64)),   # fra i palazzi, con la catena: non ci si passa
 4345: ('Corso Vittorio Poggi', [('eb_poggi', 2, 1.3), ('eb_poggi', 5, 1.3), ('eb_poggi', 10, .2), ('eb_poggi', 15.2, -.9), ('eb_poggi', 26.4, -.8), ('eb_poggi', 32.5, -.9)], dict(hw=3.9)),
}
