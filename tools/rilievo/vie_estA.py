"""Zona est, settore A (gt85), a sezioni dritte: corso Filippo Ferrari da x 239 a 475, piazza San Francesco col parcheggio, via De Rege e la rotonda, via Papa Giovanni est, via San Sebastiano, via Alba Docilia fino a x 475,
via del Cantau, via Lanfranco a ovest di x 475 con lo slargo; senza foto: via Balbi, via Martini, via Don Leone, via del Parasio. Formato in vie_dritte.py.
Scarto dell'ortofoto: a terra e sulle ville e' giusta entro mezzo metro (circa +0,3 est, +0,5 sud); i palazzi alti pendono a sud-est di circa 15 cm per metro d'altezza, quindi i tetti non si usano come fronti.
Fronti dalla carta e dalle piante dei palazzi, larghezze dagli scatti singoli, file di sosta e strisce dall'ortofoto. I posti degli scatti sono fuori di 0,5-1,3 m: sono stati riportati sui fronti.
'# stimata' = tratto che non sta su nessun foglio. ea_ferr_p e ea_papa_p coprono i buchi fino a me_ferrari (x 239,5) e a le_papa (x 190): se quelle vie vengono allungate, qui si tolgono."""
import numpy as np
from shapely.geometry import Polygon, box
RO, PR, T4, OC, AS, GR = 17, 3, 4, 10, 11, 16   # asfalto rosso, mattoni rossi, piastrelle rosse rigate, pietra ocra, asfalto di marciapiede, autobloccanti grigi
D1, D3 = [1.0, 1.0], [3.0, 3.0]
def dash(o, s0, s1, tr=D1, col='b'): return (o, s0, s1, col, 12, tr)
def lin(o, s0, s1, col='b', cm=12): return (o, s0, s1, col, cm, 0)
FER = [(239.5, 694.3), (482.0, 598.1)]   # corso Ferrari: un asse solo, dritto; s 253 = x 475
PAPA = [(190.0, 570.3), (250.0, 553.9), (275.0, 549.4), (299.0, 546.9)]
DOC = [(330.0, 543.1), (379.7, 536.7), (394.0, 531.9), (415.0, 529.4), (433.0, 530.15), (455.0, 531.4), (482.0, 532.2)]   # x 475 = s 146,4
NUDO = [(0, 0), (300, 0)]

VIE = [
 # ---- corso Filippo Ferrari, due sensi. Il pezzo di raccordo con me_ferrari
 dict(n='ea_ferr_p', asse=FER, fs=[(-1, 4.6), (19.8, 5.4)], fd=[(-1, 7.7), (10, 7.0)], cs=[(-1, 4.7), (19.8, 5.5)], cd=[(-1, 4.7), (19.8, 5.0)], ms=GR, md=GR,   # stimata
  sosta=[('d', 'linea', 1, 9.4, 'b', dict(prof=2.0))], righe=[dash(-.1, 0, 19.7, D3)]),
 # dalla fascia verde a nord fino a via Balbi: a sud una striscia alberata divide il corso dalla corsia dei palazzi
 dict(n='ea_ferr_o', asse=FER, fs=[(19.8, 6.5), (42, 7.4), (60.2, 8.3), (98, 8.3)], fd=[(19.8, 4.9), (127, 4.9)], cs=[(15.6, 5.5), (60, 5.5), (61.2, 8.4), (98, 8.4)], cd=[(15.6, 5.0), (127, 5.0)], ms=GR, md=GR,   # stimata
  sosta=[('s', 'linea', 17, 47, 'b', dict(prof=2.0, verso=-1)), ('d', 'linea', 21, 66, 'b', dict(prof=2.0)), ('d', 'linea', 71, 112, 'b', dict(prof=2.0))], righe=[dash(-.2, 19.7, 127, D3)]),
 # da via Balbi a x 475: a nord niente marciapiede ma il passaggio zebrato a filo lungo i muri, a sud marciapiede d'asfalto coi platani
 dict(n='ea_ferrari', asse=FER, fs=[(98, 7.2), (116, 6.55), (128, 6.6), (160, 5.95), (168.2, 6.5), (172.6, 6.6), (172.7, 8.8), (199.2, 8.8), (199.3, 6.7), (215, 6.5), (230, 6.7), (257.6, 7.2)], fd=[(141, 6.7), (192, 6.6), (257.6, 6.5)],
  cs=[(98, 7.3), (116, 6.65), (128, 6.7), (160, 6.05), (172.6, 6.7), (173.4, 3.6), (198.4, 3.6), (199.3, 6.8), (215, 6.6), (230, 6.8), (257.6, 7.3)], cd=[(123, 5.0), (135.4, 5.0), (136.8, 3.1), (257.6, 3.1)], ms=AS, md=AS,
  righe=[dash(-.55, 127, 160.4, D3), dash(-.9, 165, 257.6, D3), lin(2.45, 144, 160.6), lin(2.45, 164.6, 235), lin(2.45, 247.5, 254), dash(-3.5, 200, 230, D1)], strisce=[(162.6, 3.0, dict(o0=5.6))]),
 dict(n='ea_fer_n', solo=1, asse=FER, cs=[(0, 5.5), (260, 5.5)], cd=NUDO, sosta=[('s', 'linea', 65, 96, 'b', dict(prof=2.0, verso=-1)), ('s', 'linea', 101, 121, 'b', dict(prof=2.0, verso=-1, occ=.5)), ('s', 'linea', 139, 159.5, 'b', dict(prof=2.0, verso=-1, occ=.5)), ('s', 'linea', 232, 253, 'b', dict(prof=2.0, verso=-1))]),
 # corsia di servizio davanti al palazzo lungo: una fila contro la striscia alberata
 dict(n='ea_serv', asse=[(258.4, 698.6), (357.0, 659.5)], fs=[(-3, 3.1), (105, 3.1)], fd=[(-3, 3.6), (100, 3.6)], cs=[(-3, 3.2), (105, 3.2)], cd=[(-3, 3.7), (100, 3.7)], ms=GR, md=GR,   # stimata
  sosta=[('s', 'linea', 6, 100, 'b', dict(prof=2.0, occ=.6))]),
 # ---- piazza San Francesco: corsia a senso unico verso via De Rege, marciapiede di pietra ocra coi paletti bianchi
 dict(n='ea_piazza', asse=[(422.6, 597.3), (396.9, 608.2)], fs=[(1, 2.6), (26, 2.6)], fd=[(1, 5.7), (26, 4.3)], cs=[(0, 2.7), (28, 2.7)], cd=[(0, 3.2), (28, 2.3)], ms=AS, md=OC, righe=[lin(1.2, 14.6, 25.5)], frecce=[('freccia_dritta_sinistra', 23.4, -.6, 1), ('pedone', 19, 1.85, 1)]),
 # il parcheggio: due blocchi di file a pettine schiena contro schiena, le auto parallele al corso
 dict(n='ea_park1', solo=1, asse=[(403.1, 608.6), (406.8, 617.9)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', 0, 9.9, 'b', dict(prof=4.5, passo=2.45)), ('d', 'pettine', 0, 9.9, 'b', dict(prof=4.5, passo=2.45))]),
 dict(n='ea_park2', solo=1, asse=[(415.0, 604.8), (419.5, 616.1)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', 0, 12.2, 'b', dict(prof=4.5, passo=2.44)), ('d', 'pettine', 2.44, 12.2, 'b', dict(prof=4.5, passo=2.44)), ('d', 'pettine', 0, 2.44, 'g', dict(prof=4.5, occ=0))]),
 # ---- via De Rege, senso unico verso via Alba Docilia: marciapiede d'asfalto con gli archetti a sinistra, muro delle ville a destra
 dict(n='ea_derege', asse=[(395.6, 614.0), (391.7, 608.0), (365.8, 567.3), (343.3, 544.6)],
  fs=[(4, 3.4), (12, 3.0), (17, 2.65), (21.6, 2.55), (21.9, 3.9), (34.8, 3.9), (34.9, 2.5), (38.6, 2.5), (38.7, 3.9), (46, 3.9), (51, 5.65), (57.4, 5.65), (59, 5.0), (86, 5.0)], fd=[(8, 1.85), (52.4, 1.85)],
  cs=[(5, 1.3), (46, 1.2), (47.2, 4.4), (51, 5.75), (57.4, 5.75), (59, 5.1), (87.4, 5.1)], cd=[(5, 1.95), (53, 1.95), (87.4, 2.6)], ms=AS, md=AS,
  sosta=[('s', 'spina', 59.4, 85.4, 'b', dict(prof=4.1, ang=50, verso=-1))], righe=[dash(-1.05, 8, 46), lin(1.6, 8, 32.8), lin(1.6, 35.6, 52)], strisce=[(34.2, 2.4, dict(o0=1.0, o1=1.8, scivoli=0))], stop=[(84.0, .8, 1)], frecce=[('freccia', 28, .3, 1)]),
 # triangolo fra via De Rege e la traversa: posti in mezzo, corsia a est verso sud
 dict(n='ea_tri1', solo=1, asse=[(366.0, 545.6), (364.4, 555.6)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', 0, 10, 'b', dict(prof=4.6, passo=2.5))]),
 dict(n='ea_tri2', solo=1, asse=[(356.7, 550.0), (356.0, 555.0)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', 0, 2.5, 'b', dict(prof=4.6, passo=2.5, occ=1))]),
 dict(n='ea_traversa', solo=1, asse=[(376.6, 538.5), (369.2, 548.4), (366.0, 556.4), (365.6, 563.4)], cs=NUDO, cd=NUDO, frecce=[('freccia', 19.5, .2, 1)]),
 # ---- via De Rege nord, dalla rotonda a via San Sebastiano: due sensi; a sinistra pettine davanti al palazzo, a destra muri e garage
 dict(n='ea_derege_n', asse=[(316.2, 520.3), (310.0, 499.2), (304.4, 482.2), (297.0, 460.0)], fs=[(-3, 8.8), (0, 8.8), (9.6, 7.0), (9.7, 6.9), (27.4, 6.9), (27.5, 10.4), (57, 9.3), (57.1, 6.3), (63.3, 6.3)], fd=[(7.6, 4.0), (30.8, 3.9), (31, 3.45), (63.3, 3.45)],
  cs=[(-3, 7.2), (9.4, 5.0), (10.6, 7.0), (27.2, 7.0), (28.2, 9.3), (56.6, 8.4), (57.6, 5.3), (63.3, 5.3)], cd=[(5, 2.7), (31, 2.5), (63.3, 2.2)], ms=RO, md=[(7.6, 30.9, AS), (30.9, 63.3, RO)],
  sosta=[('s', 'pettine', 29, 56, 'b', dict(prof=4.7, passo=2.45))], righe=[lin(-.32, 1.5, 11), lin(-.08, 1.5, 11), dash(-.2, 11, 63.3, D3), dash(-3.3, 10.8, 27)]),
 dict(n='ea_moto_r', solo=1, asse=[(310.2, 531.0), (308.7, 513.0)], cs=NUDO, cd=NUDO, sosta=[('s', 'moto', 1.0, 6.4, 'b', dict(prof=2.0)), ('s', 'moto', 11.2, 17.4, 'b', dict(prof=2.0))]),
 # ---- via San Sebastiano (la strada nuova, dritta: la carta ha ancora quella vecchia piu' a ovest), due sensi; auto a est lungo il muro grigio
 dict(n='ea_sebast', asse=[(288.7, 368.0), (288.4, 418.3), (291.2, 433.0), (294.6, 447.0), (297.0, 460.0)], fs=[(1, 4.6), (31, 4.6), (31.1, 3.1), (37, 3.1), (37.1, 2.9), (50.5, 2.8), (53, 2.35), (65, 3.4), (94.9, 3.4)], fd=[(1, 6.9), (36, 6.9), (36.1, 6.3), (94.9, 6.3)],
  cs=[(1, 3.35), (30.6, 3.35), (31.8, 2.0), (44.4, 1.6), (54, 1.35), (67, 2.3), (94.9, 2.25)], cd=[(1, 5.1), (94.9, 5.3)], ms=PR, md=AS,
  sosta=[('s', 'linea', 1.6, 30, 'b', dict(prof=1.9))], righe=[dash(1.0, 1, 34, D3), dash(1.2, 38.6, 94.9, D3), lin(4.45, 1, 34.2), lin(4.45, 38.4, 90)], strisce=[(36.3, 3.2, dict(o1=4.8))]),
 # via del Parasio: vicolo fra i muri degli orti, senso vietato all'imbocco
 dict(n='ea_parasio', asse=[(289.5, 408.9), (301.0, 406.6), (312.0, 402.8), (320.0, 399.8), (341.0, 385.0), (351.0, 379.0), (364.0, 371.0)], fs=[(2, 2.7), (14, 1.55), (93, 1.55)], fd=[(2, 2.7), (14, 1.55), (93, 1.55)], cs=[(0, 2.8), (14, 1.65), (93, 1.65)], cd=[(0, 2.8), (14, 1.65), (93, 1.65)], ms=AS, md=AS),   # stimata
 # ---- via Papa Giovanni Ventitreesimo, due sensi. Prima il raccordo con le_papa
 dict(n='ea_papa_p', asse=PAPA, fs=[(-1, 7.1), (10, 7.1), (20, 6.1), (25, 5.65), (42.4, 5.25), (43.5, 6.7), (62, 6.7)], fd=[(-1, 6.3), (62, 6.3)], cs=[(-1, 5.6), (17.4, 5.6), (18.6, 4.4), (42.6, 4.3), (43.8, 5.5), (64, 5.5)], cd=[(-1, 5.05), (64, 5.0)], ms=T4, md=T4,   # stimata
  sosta=[('d', 'linea', 3, 60.6, 'b', dict(prof=2.1)), ('s', 'linea', 45, 60.6, 'b', dict(prof=2.0, verso=-1))], righe=[dash(0, 0, 60.4)]),
 dict(n='ea_papa', asse=PAPA, fs=[(62, 6.7), (64.7, 6.7), (64.8, 7.6), (85.6, 7.6), (85.7, 6.8), (107, 6.65)], fd=[(62, 6.0), (84.6, 6.0), (84.7, 7.1), (99.8, 6.7), (99.9, 5.8), (109, 5.8)], cs=[(58, 5.5), (64.4, 5.5), (65.4, 7.7), (85, 7.7), (86, 5.5), (109, 5.5)], cd=[(58, 5.0), (86, 5.0), (87, 5.6), (99.4, 5.6), (100.6, 4.2), (110, 4.2)], ms=RO, md=RO,
  sosta=[('d', 'linea', 66, 81.6, 'b', dict(prof=2.1)), ('d', 'linea', 91.6, 97.4, 'b', dict(prof=2.1, occ=1)), ('s', 'linea', 87, 103, 'b', dict(prof=2.0, verso=-1))], righe=[lin(-.2, 66, 103), dash(-3.5, 69.6, 79.4)], strisce=[(63.4, 3.0), (105.6, 2.8, dict(o0=4.6))]),
 dict(n='ea_papa_n', solo=1, asse=PAPA, cs=[(0, 5.5), (120, 5.5)], cd=NUDO, sosta=[('s', 'linea', 65.6, 69.6, 'b', dict(prof=2.0, verso=-1, occ=1)), ('s', 'linea', 79.4, 86, 'g', dict(prof=2.0, verso=-1, occ=1))]),
 # piazzale a sud della rotonda: spina contro il giardino a ovest, pettine contro il palazzo a est
 dict(n='ea_pz_o', solo=1, asse=[(306.8, 551.8), (314.8, 559.8)], cs=NUDO, cd=NUDO, sosta=[('d', 'pettine', .3, 11.0, 'b', dict(prof=4.6, passo=2.6))]),
 dict(n='ea_pz_e', solo=1, asse=[(332.9, 549.9), (325.6, 557.5)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', .4, 10.4, 'b', dict(prof=4.6, passo=2.5))]),
 dict(n='ea_pz_n', solo=1, asse=[(296.8, 551.4), (307.0, 551.2)], cs=NUDO, cd=NUDO, sosta=[('d', 'linea', 0, 9.6, 'b', dict(prof=2.0, passo=4.8))]),
 # ---- via Alba Docilia, due sensi: a ovest passaggio zebrato lungo il lato sud e prato a nord, poi sosta in linea dai due lati fra i palazzi
 dict(n='ea_docilia', asse=DOC, fs=[(11, 7.0), (42.8, 7.0), (42.9, 7.8), (59, 7.8), (71.6, 7.8), (71.7, 7.2), (86.3, 6.1), (92.4, 6.6), (104.3, 6.2), (104.4, 7.6), (112.8, 7.6), (112.9, 5.0), (150.6, 5.0)],
  fd=[(6, 5.2), (43, 5.2), (43.1, 4.2), (61, 4.2), (61.1, 5.8), (67, 6.2), (76, 5.8), (86.7, 5.1), (101.5, 5.5), (108.4, 5.7), (114.8, 5.25), (121, 5.5), (138.6, 5.7), (150.6, 5.9)],
  cs=[(4, 3.1), (41.8, 3.1), (42.8, 7.9), (71, 7.9), (72.2, 5.9), (86.3, 4.8), (104.4, 5.0), (112.4, 5.1), (150.6, 5.1)],
  cd=[(4, 5.3), (42.6, 5.3), (43.8, 4.3), (60.4, 4.3), (61.6, 5.0), (74.4, 5.0), (86.7, 4.25), (101.5, 4.6), (108.4, 4.7), (114.8, 4.4), (124, 4.45), (150.6, 4.4)], ms=[(11, 43, AS), (43, 113, RO), (113, 151, RO)], md=[(6, 138, RO), (138, 151, AS)],
  sosta=[('s', 'linea', 73, 89, 'b', dict(prof=2.2, verso=-1)), ('s', 'linea', 94, 103.8, 'b', dict(prof=2.2, verso=-1)), ('s', 'linea', 105.6, 111.2, 'b', dict(prof=2.2, verso=-1)), ('d', 'linea', 69, 79.6, 'b', dict(prof=1.9)), ('d', 'linea', 81.6, 107.4, 'b', dict(prof=1.9)), ('d', 'moto', 114.8, 122.4, 'b', dict(prof=1.8)), ('d', 'linea', 139, 146.2, 'b', dict(prof=2.0))],
  righe=[lin(0, 24, 42), dash(0, 60, 124, D3), dash(0, 129, 150.6, D3), lin(-2.75, 114, 124.4), dash(-3.1, 45, 53.6)], strisce=[(21.4, 3.0, dict(o1=2.8)), (55.8, 3.2, dict(o0=5.4, o1=2.1, scivoli=0)), (126.2, 3.0, dict(o0=2.7, o1=4.1))]),
 # posti davanti all'albergo, fra via Alba Docilia e il marciapiede dell'ingresso
 dict(n='ea_alb', solo=1, asse=[(450.2, 518.7), (467.6, 522.6)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', .4, 17.4, 'b', dict(prof=4.6, passo=2.4))]),
 # ---- via Lanfranco sud, senso unico verso la piazza (l'asse va all'incontrario, verso nord-est)
 dict(n='ea_lanfr_s', asse=[(421.5, 594.0), (466.5, 534.8)], fs=[(3, 4.9), (17.6, 4.9), (30, 5.6), (30.1, 6.0), (39.5, 6.0), (39.6, 6.15), (63, 6.1)], fd=[(5, 6.4), (24.4, 6.4), (24.5, 6.2), (36, 6.1), (36.2, 5.4), (58.8, 5.15), (58.9, 1.5), (69.5, 1.5)],
  cs=[(2, 5.0), (17.6, 5.0), (29.8, 5.7), (31, 6.1), (39.2, 6.1), (40.2, 5.0), (59.6, 5.0), (60.8, 4.2), (70, 4.2)], cd=[(4, 4.0), (24.4, 4.0), (25.4, 4.75), (35.6, 4.6), (58.4, 4.35), (59.6, 1.6), (69.6, 1.6)], ms=RO, md=RO,
  sosta=[('s', 'linea', 41, 57.6, 'b', dict(prof=1.9, verso=-1)), ('d', 'spina', 26.4, 57.6, 'b', dict(prof=3.9, ang=48, verso=-1))], righe=[lin(1.65, 4, 24), dash(-2.8, 24, 40)], frecce=[('freccia', 34, -1.2, -1), ('freccia', 12, -.6, -1)]),
 # via Lanfranco a nord di via Alba Docilia, fino a x 475
 dict(n='ea_lanfr_m', asse=[(466.0, 531.0), (475.0, 519.6), (480.5, 512.6)], fs=[(9, 3.5), (18.6, 3.5)], fd=[(9, 4.0), (18.6, 4.0)], cs=[(3, 3.6), (18.6, 3.6)], cd=[(3, 4.1), (18.6, 4.1)], ms=AS, md=AS, stop=[(6.4, -1.7, -1)], righe=[dash(0, 8.6, 18.6)]),
 # via Lanfranco nord e lo slargo: pettine a sud, a nord marciapiede stretto sotto il muro di pietra
 dict(n='ea_lanfr_n', asse=[(482.0, 456.6), (456.0, 449.5)], fs=[(3, 8.2), (22, 8.2)], fd=[(3, 4.4), (10.6, 4.4), (12, 4.2), (19, 4.2)], cs=[(2.6, 8.3), (22, 8.3)], cd=[(2.6, 3.5), (20, 3.4)], ms=AS, md=RO, sosta=[('s', 'pettine', 7.5, 26.0, 'b', dict(prof=4.8, passo=2.5))]),
 dict(n='ea_slargo', solo=1, asse=[(447.7, 452.0), (456.6, 441.2)], cs=NUDO, cd=NUDO, sosta=[('s', 'spina', .5, 12.6, 'b', dict(prof=3.8, ang=48))]),
 # ---- via del Cantau: scende stretta dallo slargo a via Alba Docilia
 dict(n='ea_cantau', asse=[(459.0, 456.3), (428.5, 485.0), (401.3, 518.3), (398.2, 524.5), (397.0, 530.0)], fs=[(5, 3.9), (42, 3.9), (47, 4.2), (80.2, 4.2), (80.4, 4.0), (88, 4.0)], fd=[(6, 3.8), (12.4, 3.8), (12.6, 5.5), (39, 5.7), (40.4, 7.4), (62.4, 7.4), (62.6, 4.9), (84, 5.3), (88, 5.3)],
  cs=[(3, 4.0), (42, 4.0), (47, 4.3), (80, 4.3), (81, 2.3), (89, 2.3)], cd=[(6, 3.9), (12.2, 3.9), (13.2, 4.2), (38.4, 4.3), (39.6, 6.2), (61.8, 6.2), (63, 5.0), (84, 5.4), (89, 5.4)], ms=AS, md=RO,
  sosta=[('s', 'linea', 12.6, 24, 'b', dict(prof=1.9, verso=-1)), ('d', 'linea', 7, 37.6, 'b', dict(prof=2.1)), ('d', 'spina', 40.4, 55.4, 'b', dict(prof=4.3, ang=60)), ('d', 'spina', 55.4, 60.8, 'g', dict(prof=4.3, ang=60, occ=.5, passo=2.8)), ('d', 'spina', 63.6, 84, 'b', dict(prof=4.3, ang=60)), ('s', 'moto', 46, 56, 'b', dict(prof=1.4))],
  strisce=[(91.4, 2.2, dict(o0=2.2, o1=5.0, scivoli=0))], stop=[(87.6, -.4, 1)]),
 # ---- senza foto. Via Balbi: una fila continua lungo il lato est, la punta del palazzo stringe la corsia
 dict(n='ea_balbi', asse=[(366.3, 649.9), (276.1, 777.5)], fs=[(2, 3.9), (153, 3.9)], fd=[(17, 3.1), (18.4, .75), (46.6, .75), (48, 2.5), (84, 2.9), (90, 2.9), (120, 2.9), (120.1, 2.5), (150, 2.5)], cs=[(0, 4.0), (156, 4.0)], cd=[(0, 3.2), (17, 3.2), (18.4, .85), (46.6, .85), (48, 2.6), (84, 3.0), (119, 3.0), (156, 2.7)], ms=AS, md=AS,   # stimata
  sosta=[('s', 'linea', 7, 88, 'b', dict(prof=2.0, senza='tutto')), ('s', 'linea', 90, 137, 'b', dict(prof=2.0, senza='tutto'))]),
 # via Arturo Martini: pettine contro il prato a sud, poi fra i palazzi
 dict(n='ea_martini', asse=[(306.0, 730.9), (232.0, 752.7), (199.6, 765.0), (165.5, 776.7)], fs=[(18, 9.1), (43.4, 9.1), (44.6, 4.5), (44.7, 5.6), (54, 5.3), (77, 6.15), (96, 6.1), (146, 7.2)], fd=[(9, 6.1), (76, 5.8), (76.1, 5.4), (111, 5.4), (111.1, 3.6), (146, 2.95)], cs=[(4, 9.2), (43.4, 9.2), (44.6, 4.6), (77, 4.8), (96, 5.0), (146, 5.8)], cd=[(4, 4.8), (77, 4.6), (110.6, 4.4), (111.8, 2.5), (146, 2.0)], ms=GR, md=GR,   # stimata
  sosta=[('s', 'pettine', 20, 43, 'b', dict(prof=4.6, passo=2.5)), ('s', 'linea', 46, 74, 'b', dict(prof=2.0, occ=.4, senza='tutto'))]),
 dict(n='ea_mart_p', solo=1, asse=[(298.9, 725.9), (307.4, 722.4)], cs=NUDO, cd=NUDO, sosta=[('s', 'spina', 0, 9, 'b', dict(prof=4.2, senza='tutto', occ=1))]),
 # via Don Natale Leone: pettine a nord davanti al giardino, fila lungo i muri a sud
 dict(n='ea_leone', asse=[(178.7, 799.8), (265.0, 782.0), (276.0, 778.4)], fs=[(1, 5.1), (18.6, 7.7), (19.8, 8.8), (31, 8.8), (32.2, 7.9), (49, 7.5), (50.2, 6.8), (86, 6.4)], fd=[(1, 3.6), (84, 3.6)], cs=[(1, 4.1), (18.6, 6.6), (19.8, 8.9), (31, 8.9), (32.2, 6.7), (49, 6.5), (50.2, 5.8), (86, 5.4)], cd=[(1, 3.7), (86, 3.7)], ms=GR, md=GR,   # stimata
  sosta=[('s', 'pettine', 20.4, 30.6, 'b', dict(prof=4.6, passo=2.5)), ('s', 'pettine', 51.6, 76, 'b', dict(prof=4.5, passo=2.44)), ('d', 'linea', 4, 36, 'b', dict(prof=2.0, senza='tutto'))]),
]

def ALTRO(V):
    f, pz, d9, dn, ss, pg, dc, ls, lm, ln, cn, ba, am, le, par, sv = (V['ea_' + q] for q in 'ferrari piazza derege derege_n sebast papa docilia lanfr_s lanfr_m lanfr_n cantau balbi martini leone parasio serv'.split())
    pt = lambda v, *k: [tuple(map(float, v.p(*z))) for z in k]; q4 = lambda v, s0, s1, o0, o1: pt(v, (s0, o0), (s1, o0), (s1, o1), (s0, o1))
    scala = lambda v, s0, s1, o0, o1: (*q4(v, s0, s1, o0, o1), max(2, round((s1 - s0) / .95)))   # passaggio zebrato che corre lungo la strada
    lungo = lambda v, *k: [tuple(map(float, v.p(s, float(np.interp(s, [q[0] for q in k], [q[1] for q in k]))))) for s in sorted({q[0] for q in k} | {float(s) for s in v.s[1:-1] if k[0][0] < s < k[-1][0]})]
    cer = lambda r, n=40: [(RX + r * float(np.cos(2 * np.pi * i / n)), RZ + r * float(np.sin(2 * np.pi * i / n))) for i in range(n)]
    alb = lambda p, sp='platano', h=9: ['albero', float(p[0]), float(p[1]), 0, dict(sp=sp, h=h)]
    def fila(t, v, s0, s1, o, passo): return [[t, *map(float, v.p(s, o)), float(np.arctan2(*v.dir(s))), {}] for s in np.arange(s0, s1 + .01, passo)]
    RX, RZ = 319.5, 535.9   # rotonda: anello di pietra grigia da 1,3 m, in mezzo palma nana e cespugli
    RING = pt(pg, (107, -5.5)) + [(304.3, 538.0), (309.6, 534.0), (310.1, 531.4), (309.2, 520.5)] + pt(dn, (6, 2.7), (3, 3.4), (0, 3.9)) + [(323.4, 525.0), (328.6, 529.0), (331.0, 532.8), (332.2, 536.4)] + pt(dc, (6, -3.1), (8, 5.3)) + [(334.2, 548.6), (325.8, 557.3), (324.2, 561.0), (315.6, 560.6), (306.4, 551.4)] + pt(pg, (107, 4.2))
    ANELLO = [list(q.exterior.coords) for b in (box(200, 400, RX, 700), box(RX, 400, 500, 700)) for q in [Polygon(RING).buffer(0).difference(Polygon(cer(4.4))).intersection(b)]]   # due mezzi anelli: in mezzo resta l'isola, cosi' il lampione non viene tolto dalla strada
    TRI = pt(d9, (54, 1.5), (56, 2.2)) + [(366.9, 561.6), (367.2, 557.6), (369.6, 553.8), (379.6, 541.8)] + pt(dc, (48.5, 3), (12, 4)) + pt(d9, (82, 2))
    PARK = q4(f, 178.6, 206.2, -20.4, -9.1); ENTRA = q4(f, 188.2, 206.2, -9.6, -3.3); BOCCA = q4(f, 173.2, 182.2, -10, -3.3); DER = pt(f, (173.4, -9.5), (173.6, -13)) + [(394.6, 613.6)] + pt(d9, (6, -1.3), (9.6, 1.95), (6, 4.5)) + pt(f, (182, -20), (182, -9.5))
    PZL = pt(ls, (2.2, -5.0), (4.5, 3.9)) + [(427.4, 594.8), (425.0, 600.6)] + pt(f, (206.2, -20.2), (203, -25.2)) + [(420.4, 592.4)]
    TERR = [(424.8, 602.4), (427.0, 596.2), (429.7, 594.4), (433.0, 604.2), (434.7, 603.7), (436.9, 608.9)] + pt(f, (213.5, -6.9), (207.2, -7.2), (206.4, -10))
    SLP = pt(cn, (8, 3.9)) + [(446.6, 454.8), (447.6, 451.8), (456.8, 440.6), (461.4, 444.4), (463.4, 447.4)] + pt(ln, (19, 3.4), (19, -8.3)) + pt(cn, (5, -4.0), (8, -4))
    CAM = pt(cn, (86, 5.4)) + [(391.6, 524.4), (388.4, 527.6), (388.4, 532), (402.6, 531)] + pt(dc, (74, -5.9)) + pt(cn, (88, -2.3))
    TRB = [(404.6, 522.2), (415.4, 509.2), (420.6, 522.6)]   # aiuola triangolare fra via del Cantau e via Alba Docilia
    LOT = [(443.4, 527), (443.6, 512.5), (451.6, 511.4), (451.4, 518.8), (467.6, 522.5), (471.0, 519.6), (474, 526), (474, 528)]   # posti davanti all'albergo
    FL = [(454.6, 541.6), (457.6, 536.9), (456.6, 535.8), (450.0, 535.7), (450.0, 536.6), (451.0, 539.0)]
    LEB = [(262, 775.8), (275.4, 773.2), (281.5, 769.4), (279.2, 779.4), (274.9, 786.2), (262, 787.2)]
    AMB = pt(ba, (87, 2.6), (87, 5.4)) + [(304.6, 721.6), (298.4, 726.4)] + pt(am, (10, 4.7), (18, -9.2)) + [(290.4, 743.4), (293.2, 745.4), (293.7, 748.4)] + pt(ba, (124, 2.6))
    ISB = pt(f, (182.4, -8.8), (188.0, -8.8), (188.0, -3.8), (182.4, -3.8))
    prato = pt(f, (20.4, -5.8), (59.6, -5.8), (59.6, -8.1), (42, -7.2), (20.4, -6.3))
    return dict(
     pulisci=[cer(4.6)], carreggiata=[*ANELLO, TRI, PARK, ENTRA, BOCCA, DER, PZL, SLP, CAM, LOT, LEB, AMB, q4(f, 9.6, 17.4, 4.5, 14.6), q4(f, 116, 127, 7.8, 14.6), pt(ss, (37.6, -1.5), (37.6, -3.2), (45.4, -3.2), (45.4, -1.2)), pt(ls, (62, -4.2), (73, -9), (76, 6), (69, 1.6)), pt(lm, (-1, -3.6), (5, -3.6), (5, 3.6), (-1, 6))],
     dominio=[[(307.2, 519), (308.4, 531.2), (308.3, 531.6), (309.6, 534), (310.1, 531.4), (309.2, 520.0)], pt(pg, (106, -6.65)) + [(303.4, 536.7), (308.3, 531.6), (309.6, 534), (304.3, 538)] + pt(pg, (107, -5.5)), [(316.8, 513.2), (320.0, 512.8), (323.0, 517.2), (329.6, 523.8), (333.4, 528.2), (339.9, 534.7)] + pt(dc, (12, -7), (12, -3.1), (6, -3.1)) + [(331.0, 532.8), (323.4, 525.0)] + pt(dn, (0, 3.9)), pt(pg, (106.4, 4.2), (106.4, 5.8)) + [(304.6, 553.0), (306.4, 551.4)],
      TRB, FL, TERR, pt(dc, (72, -5.9), (72, -7.4), (92.4, -7), (92.4, -4.8)), pt(f, (182.2, -9.2), (188.3, -9.2), (188.3, -3.5), (182.2, -3.5)), pt(f, (166, -6.4), (173.2, -6.4), (173.2, -11.4), (168.4, -7.2)), [(451.6, 511.4), (451.4, 518.8), (467.6, 522.5), (470.6, 520.0), (468.4, 519.3), (456.2, 510.2)]],
     isole=[(GR, 12, cer(4.45)), (GR, 12, pt(f, (19.4, 5.6), (20, 5.0), (123.4, 5.0), (124, 5.5), (121, 7.5), (120.2, 7.8), (20, 7.8), (19.4, 7.2)))],
     aiuole=[('terra', 26, cer(3.15)), ('prato', 14, prato), ('prato', 14, q4(dc, 12, 42, -6.7, -4.7)), ('terra', 14, ISB), ('terra', 40, TRB), ('terra', 45, pt(ls, (5.4, 4.2), (23.6, 4.2), (23.6, 6.2), (5.4, 6.2))), ('ghiaino', 8, q4(ss, 1.2, 34, 5.3, 6.8)), ('terra', 40, q4(cn, 81.4, 88, -3.9, -2.5)), ('terra', 14, pt(f, (168.8, -6.8), (172.6, -6.8), (172.6, -10.6))),
      *(('prato', 14, q4(f, s, s + 14.4, 5.4, 7.5)) for s in (21, 38, 55, 72, 89)), ('terra', 14, pt(f, (106, 5.4), (122.6, 5.4), (120.2, 7.4), (106, 7.4)))],
     strisce=[scala(f, 199.6, 215.4, -6.1, -3.7), scala(f, 221, 257.4, -6.85, -5.65), scala(f, 173.8, 181.8, -7.0, -4.2), scala(f, 129, 136.4, 3.2, 6.0), scala(f, 236.6, 245.4, 3.6, 5.9), scala(f, 191.4, 203.2, -21.1, -19.4), (*pt(f, (203.7, -18.6), (203.7, -7.4), (205.7, -7.4), (205.7, -18.6)), 12),
      (*pt(ls, (1.6, -4.6), (1.6, 3.4), (4.2, 3.4), (4.2, -4.6)), 8), ((365.4, 563.0), (363.2, 573.4), (365.5, 573.9), (367.8, 563.6), 10), ((310.0, 521.5), (318.9, 518.8), (319.5, 521.0), (310.6, 523.7), 9), scala(dc, 9, 41, 3.0, 5.1), scala(dc, 49, 60, 2.4, 4.1), scala(dc, 46, 53.6, -6.7, -5.0),
      scala(pg, 65.6, 85, -7.5, -5.9), scala(ls, 4.6, 24, -4.9, -3.0), scala(ls, 5, 24, 1.9, 3.6), scala(ls, 59.8, 70.6, -.5, 1.3), scala(ba, 90, 113, 2.3, 3.9)],
     zebrature=[('b', 40, [(300.6, 544.5), (309.2, 539.4), (310.2, 541.0), (302.4, 545.0)], ((0, 0), (1, 1))), ('b', 40, [(312.4, 514.6), (314.2, 517.9), (312.0, 518.6)], ((0, 0), (1, 1))), ('b', 40, [(330.8, 538.6), (342.6, 540.9), (332.0, 541.4)], ((0, 0), (1, 1))),
      ('b', 40, [(354.4, 546.7), (360.8, 545.9), (361.4, 547.4), (358.6, 549.3), (355.6, 549.5)], ((0, 0), (1, 1))), ('b', 40, [(361.4, 556.6), (364.0, 556.6), (364.3, 561.6), (363.4, 561.8)], ((0, 0), (1, 1))), ('b', 40, pt(ls, (61.4, -4.1), (68.6, -4.1), (66.6, -3.4), (62.4, -3.4)), (ls.p(61, 0), ls.p(62, 1)))],
     righe=[('b', 30, 0, cer(4.75) + cer(4.75)[:1]), ('b', 12, D1, [(311.3, 533.6), (311.0, 524.2)]), ('b', 12, 0, [(361.4, 556.4), (363.5, 561.7)]), ('b', 12, 0, [(320.6, 521.8), (323.9, 526.5), (327.7, 530.4), (329.8, 533.8), (330.8, 536.8)]), ('b', 12, D1, [(388.6, 528.6), (391.2, 529.0), (395.4, 528.3)]),
      ('b', 40, 0, pt(f, (174.4, -8.4), (178.0, -8.4))), ('b', 12, 0, pt(ls, (59.8, 1.45), (70, 1.45))), ('b', 40, 0, pt(d9, (86, .0), (86, 2.4)))],
     denti=[((312.0 + i * .75, 525.4 - i * .22), (312.2 + i * .75, 526.07 - i * .22), .5) for i in range(5)] + [((310.2 + i * .02, 543.0 + i * .78), (310.9 + i * .02, 543.0 + i * .78), .5) for i in range(7)] + [((332.6 - i * .1, 537.1 + i * .7), (331.9 - i * .1, 537.0 + i * .7), .5) for i in range(3)],
     segni=[['STOP', *pt(f, (176.2, -10.4))[0], float(np.arctan2(.3688, .9295)), 2.1, 1.7]],
     muri=[
      # corso Ferrari: a nord ville e giardini, rotti ai cancelli; a sud siepe su muretto
      ('muretto+siepe', 1.6, pt(f, (99, -7.15), (108.6, -6.8))), ('muretto+ringhiera', 1.6, pt(f, (118.6, -6.6), (128, -6.6), (140, -6.35))), ('muretto+siepe', 1.6, pt(f, (143.5, -6.25), (157, -6.0))), ('muretto+ringhiera', 1.7, pt(f, (229, -6.75), (236, -6.85))), ('cancello', 1.8, pt(f, (236, -6.85), (239.2, -6.9))), ('muretto+ringhiera', 1.7, pt(f, (239.2, -6.9), (249, -7.05))), ('cancello', 1.8, pt(f, (249, -7.05), (252, -7.1))), ('muretto+ringhiera', 1.7, pt(f, (252, -7.1), (253.6, -7.1))),
      ('muretto+siepe', 1.7, pt(f, (143, 6.7), (166, 6.65))), ('muretto+siepe', 1.7, pt(f, (191, 6.6), (207, 6.55))), ('muretto+siepe', 1.7, pt(f, (211, 6.55), (234.5, 6.5))), ('muretto+siepe', 1.7, pt(f, (248.6, 6.5), (253.4, 6.5))),
      # piazza: muretto di pietra con ringhiera verde in fondo al marciapiede, terrazza del palazzo a est
      ('muretto+ringhiera', 1.7, [(396.6, 598.9), (394.9, 602.6)]), ('muretto+ringhiera', 1.6, pt(f, (206.6, -17.4), (206.6, -10)) + pt(f, (207.4, -7.3), (213.4, -7.0))),
      # via De Rege
      ('cemento', 2.2, lungo(d9, (22, -3.85), (34.7, -3.85))), ('cancello', 1.9, lungo(d9, (38.9, -3.85), (42.4, -3.85))), ('cemento', 1.8, lungo(d9, (42.4, -3.85), (45.8, -3.85))), ('cemento', .9, lungo(d9, (9.4, 1.9), (19, 1.9))), ('cemento', 1.3, lungo(d9, (19, 1.9), (36, 1.9))), ('ringhiera', 2.4, lungo(d9, (19, 2.05), (36, 2.05))), ('cemento', 1.2, lungo(d9, (39.2, 1.9), (47.6, 1.9))), ('siepe', 2.2, lungo(d9, (39.2, 2.5), (47.6, 2.5))),
      ('muretto+siepe', 1.8, [(367.2, 561.4), (367.5, 557.8), (369.8, 554.1), (371.4, 552.2)]), ('muretto+siepe', 1.8, [(373.6, 549.5), (379.8, 542.0)]),
      # rotonda e braccio nord
      ('ringhiera', 1.4, [(297.6, 540.0), (303.2, 536.4), (308.0, 531.9)]), ('muretto+ringhiera', 2.2, [(319.8, 512.6), (322.8, 516.9), (326.2, 520.4)]), ('cancello', 1.6, [(326.2, 520.4), (327.6, 521.8)]), ('muretto+ringhiera', 2.2, [(327.6, 521.8), (331.4, 525.6)]), ('cancello', 2.3, [(331.4, 525.6), (333.8, 528.2)]), ('muretto+ringhiera', 1.6, [(333.8, 528.2), (339.4, 534.0)]),
      ('muretto+ringhiera', 1.9, lungo(dn, (8, 4.0), (16, 3.95))), ('cancello', 1.8, lungo(dn, (16, 3.95), (18.4, 3.95))), ('cemento', 1.8, lungo(dn, (18.4, 3.9), (30.6, 3.9))), ('siepe', 2.4, lungo(dn, (18.4, 4.4), (30.6, 4.4))), ('muretto+ringhiera', 1.7, [(306.2, 551.9), (314.4, 560.1)]),
      # via San Sebastiano: a est muro grigio con la siepe, a ovest muretto grigio e poi muro con siepe
      ('cemento', 1.0, lungo(ss, (1.2, -4.55), (31, -4.55))), ('siepe', 1.9, lungo(ss, (1.2, -4.9), (31, -4.9))), ('cemento', 1.6, lungo(ss, (31.2, -3.05), (37, -3.05))), ('cemento', .8, lungo(ss, (1.2, 6.85), (35.6, 6.85))), ('cemento', 1.9, lungo(ss, (43.4, 6.25), (86, 6.25))), ('siepe', 2.6, lungo(ss, (43.4, 6.7), (86, 6.7))), ('cemento', 1.2, [(290.9, 413.6), (293.6, 412.4), (299.4, 410.4)]),
      ('cemento', 1.8, lungo(par, (15, -1.6), (93, -1.6))), ('cemento', 1.4, lungo(par, (15, 1.6), (93, 1.6))),
      # via Papa Giovanni
      ('cemento', 2.5, lungo(pg, (66, 5.95), (84, 5.95))), ('muretto+ringhiera', 1.5, lungo(pg, (66, -7.55), (74.6, -7.55))), ('muretto+ringhiera', 1.5, lungo(pg, (77.6, -7.55), (85.4, -7.55))), ('ringhiera', 1.2, lungo(pg, (100.4, 5.75), (106, 5.75))), ('siepe', 1.5, lungo(pg, (100.4, 6.1), (106, 6.1))),
      # via Alba Docilia
      ('cemento', .4, q4(dc, 12, 42, -4.65, -4.65)[:2]), ('muretto+siepe', 1.4, pt(dc, (49.4, 4.25), (55, 4.25))), ('cancello', 1.8, pt(dc, (55, 4.25), (58, 4.25))), ('muretto+siepe', 1.4, pt(dc, (58, 4.25), (60.4, 4.25))), ('cancello', 1.7, pt(dc, (61.2, 5.9), (64, 5.95))), ('muretto+ringhiera', 1.3, lungo(dc, (64, 5.95), (67.4, 6.2))), ('muretto+siepe', 1.5, pt(dc, (139.6, 5.75), (146.6, 5.85))),
      ('muretto', .5, TRB + TRB[:1]),
      # via Lanfranco
      ('cemento', 1.8, pt(ls, (3.4, -4.95), (9, -4.95))), ('cancello', 1.9, pt(ls, (9, -4.95), (12.4, -4.95))), ('cemento', 1.8, pt(ls, (12.4, -4.95), (17.4, -4.95))), ('muretto', .6, pt(ls, (5, 4.1), (24, 4.1))), ('cancello', 1.9, pt(ls, (59.4, 1.55), (62.8, 1.55))), ('muretto+siepe', 1.5, pt(ls, (62.8, 1.55), (69.4, 1.55))), ('muretto+siepe', 1.5, pt(ls, (69.4, 1.55)) + pt(dc, (139.6, 5.75))),
      ('muretto+ringhiera', 1.5, lungo(lm, (9, -3.55), (14.6, -3.55))), ('cemento', 3.0, pt(ln, (7.4, 4.35), (10.4, 4.35))), ('ringhiera', 4.0, pt(ln, (7.4, 4.5), (10.4, 4.5))), ('cemento', 1.2, pt(ln, (7.6, -8.25), (17, -8.25))),
      # via del Cantau
      ('cemento', 1.0, [*pt(cn, (12.4, 3.85), (8, 3.85)), (446.3, 454.8), (447.3, 451.7), (456.5, 440.5)]), ('ringhiera', 4.0, [*pt(cn, (12.4, 4.0), (8, 4.0)), (446.1, 454.7), (447.1, 451.6), (456.3, 440.4)]), ('cemento', 1.6, lungo(cn, (6, -3.95), (28, -3.95))), ('cemento', 1.2, lungo(cn, (33, -3.95), (47, -4.25), (80, -4.25))), ('cemento', 1.2, lungo(cn, (80.6, -4.05), (87.6, -4.05))),
      ('muretto', .6, lungo(cn, (13.4, 5.5), (30, 5.6))), ('ringhiera', 1.8, lungo(cn, (31, 5.7), (38.6, 5.7))), ('muretto+ringhiera', 1.5, lungo(cn, (41, 7.4), (62, 7.4))), ('siepe', 2.0, lungo(cn, (63.4, 5.3), (87, 5.6))),
      # via Balbi, campo a est
      ('siepe', 1.5, lungo(ba, (12, -4.15), (86, -4.15))), ('ringhiera', 1.4, lungo(ba, (92, -4.15), (150, -4.15)))],
     oggetti=[alb((RX, RZ), 'palma', 3), alb((RX - 1.7, RZ + 1.1), 'arbusto', 1.2), alb((RX + 1.5, RZ + 1.5), 'arbusto', 1.1), alb((RX + .6, RZ - 1.9), 'arbusto', 1.2), ['lampione', RX + .9, RZ - .4, 0, {}],
      # corso: platani e pini
      alb(f.p(8, -6.4), 'pino', 11), alb(f.p(15, -6.6), 'pino', 11), alb(f.p(53, -6.9), 'latifoglia', 7), alb(f.p(70.5, -7.4), 'latifoglia', 8), alb(f.p(97.6, -7.9), 'leccio', 7), *(alb(f.p(s, 6.4)) for s in (29, 46, 63, 80, 97, 110, 119)), *(alb(f.p(s, 3.9)) for s in (149, 174, 196, 206, 217, 228, 251)), alb(f.p(185.2, -6.2)), alb(f.p(171.4, -8.2), 'palma', 7),
      *fila('paletto', f, 145, 233, 3.4, 4.0), *(['panchina', *map(float, f.p(s, 5.9)), float(np.arctan2(-f.u[0][1] * -1, -f.u[0][0])), {}] for s in (201, 212, 223)),
      # piazza
      *fila('paletto', pz, 4, 24, 3.2, 2.0), alb(f.p(207.8, -15.2), 'oleandro', 2.2), alb(f.p(208.6, -12), 'oleandro', 2), ['cassonetti', *map(float, f.p(190, -19.4)), float(np.arctan2(.9295, -.3688)), {}],
      # via De Rege
      *fila('archetto', d9, 9, 21, -1.55, 2.2), *fila('archetto', d9, 24, 32.6, -1.55, 2.2), *(alb(p, 'oleandro', 2.4) for p in ((368.6, 560.6), (368.9, 557.6), (371.2, 555.6))), *(['cassonetti', x, z, 2.4, {}] for x, z in ((371.4, 550.6), (305.0, 552.3))),
      # rotonda: archetti sui cordoli
      *(['archetto', x, z, 0, {}] for x, z in ((302.0, 538.3), (304.4, 537.0), (306.6, 535.4), (308.6, 533.4), (324.0, 524.4), (326.2, 526.0), (328.6, 527.6), (331.0, 530.2), (332.4, 533.4), (334.4, 536.6))), alb((301.0, 535.8), 'magnolia', 5), alb((305.6, 533.0), 'latifoglia', 4), alb((325.0, 515.0), 'olivo', 4), alb((336.0, 528.4), 'latifoglia', 5),
      *fila('archetto', dn, 9.5, 29, 2.95, 2.4), *fila('archetto', dc, 14, 40, -3.5, 3.0),
      # via Papa Giovanni: il pino a ombrello dietro il muro
      alb(pg.p(87.6, 8.2), 'pino', 12),
      # aiuola triangolare e albergo
      alb((407.4, 520.6), 'leccio', 6), alb((417.6, 520.4), 'leccio', 6), alb((447.6, 509.4), 'cipresso', 11), alb((455.2, 514.6), 'palma', 4), alb((469.0, 520.9), 'palma', 4), ['cassonetti', 391.0, 523.4, 2.4, {}],
      # via Lanfranco: oleandri nella vasca di mattoni; via del Cantau: pini
      *(alb(ls.p(s, 5.2), 'oleandro', 2.2) for s in (8, 13, 18, 22)), *fila('archetto', ls, 6, 23, 3.75, 2.8), alb(cn.p(17, 6.8), 'pino', 12), alb(cn.p(24, 7.0), 'pino', 12), alb(cn.p(33, 7.2), 'pino', 11),
      *(alb(p, 'latifoglia', 7) for p in ((288.0, 747.6), (274.0, 764.0), (268.6, 768.0)))])
# traffico: percorsi che passavano sopra gli stalli (De Rege), sullo spigolo del marciapiede (Balbi)
TRATTI = {
    4241: ('Via Amedeo De Rege', [(364.9, 559.6), (366.6, 556), (367.7, 551.5), (369.2, 546), (371.4, 541.2)]),
    4198: ('Via Balbi', [(363.6, 651.8), (366.6, 646.6), (369.9, 643.7)]),
}
