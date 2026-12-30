"""Nord, settore B (gt85): via Papa Paolo Sesto da x -165 all'incrocio coi sottopassi e poi via San Sebastiano a levante fino a (251; 166), via San Sebastiano sotto autostrada e ferrovia e giu' fino a z 368 (dove comincia ea_sebast di vie_estA.py),
via Papa Sisto Quarto dallo slargo del sottopasso a co_est di vie_corsonord.py (x 28), con lo slargo dei parcheggi e la laterale. Formato in vie_dritte.py.
Ortofoto: qui sta giusta entro 30 cm (marciapiede rosso di via Papa Paolo Sesto e piedi dei muri della carta regionale): nessuna correzione. I posti degli scatti in via Papa Sisto Quarto sono fuori di 1-2 m di traverso: riportati sui muri.
Marciapiede di via Papa Paolo Sesto, muri di sostegno e muri dell'orto vengono dalla carta regionale (manufatti, sostegni, divisori), le larghezze dagli scatti singoli.
'# stimata' = tratto che non sta su nessun foglio: via San Sebastiano a levante di x 190 e a sud di z 270, via Papa Sisto Quarto a ponente di x 70, la laterale oltre l'imbocco."""
import math
import numpy as np
from vie_dritte import Via
T4, RR, PR, AS, CC = 4, 17, 3, 11, 9   # piastrelle rosse rigate, resina rossa, mattoni rossi, asfalto di marciapiede, cemento chiaro
D1 = [1.0, 1.0]
def dash(o, s0, s1, tr=D1): return (o, s0, s1, 'b', 12, tr)
def lin(o, s0, s1, col='b', cm=12): return (o, s0, s1, col, cm, 0)
def off(P, d): v = Via(dict(n='', asse=P)); return [tuple(round(float(c), 2) for c in v.p(s, d)) for s in v.s]   # parallela a una linea della carta
def ascissa(A):   # s dell'asse dove x vale X (assi che non tornano indietro)
    v = Via(dict(n='', asse=A)); X = v.a[:, 0]; k = 1 if X[-1] > X[0] else -1; return lambda x: round(float(np.interp(k * x, k * X, v.s)), 1)
NUDO = [(0, 0), (500, 0)]
# cordolo nord di via Papa Paolo Sesto (carta); l'asse gli sta 3,1 m a sud, in mezzo alla parte libera dalle auto
PAPA = off([(-165.45, 268.45), (-99.4, 258.73), (177.8, 183.1), (201.9, 176.5), (213.6, 173.3), (224, 170.8), (234, 168.3), (243, 165.7)], 3.1) + [(251.0, 166.0)]
# muro ad archi di via Papa Sisto Quarto (carta), dallo slargo verso ponente; l'asse gli sta 4,95 m a sud
SISTO = [(183.0, 281.64), *off([(177, 277.93), (140, 286.4), (129.8, 288.7), (112.2, 294.6), (97.9, 300.4), (86.3, 306.2), (61.7, 321.1), (31.5, 340.9)], -4.95)[1:], (26.6, 350.0)]
# via San Sebastiano: dritta nel sottopasso, poi a 4,6 m dal filo del portico giallo e dal bordo di fuori del marciapiede visto in ortofoto
SEB = [(199.8, 198.0), (214.0, 258.3), (216.9, 265.2), (222.54, 273.04), (229.5, 278.6), (236.54, 283.73), (244.79, 288.52), (250.9, 292.6), (255.7, 296.7), (260.1, 300.61), (263.85, 304.25), (267.61, 308.11), (271.47, 312.08), (275.0, 315.8), (278.3, 319.6), (281.0, 323.6), (282.9, 328.2), (284.0, 333.0), (284.55, 339.0), (284.7, 346.0), (284.9, 356.0), (285.25, 369.6)]
LATER = [(181.9, 287.6), (187.9, 312.9)]
MURO_SISTO = [(177, 277.93), (140, 286.4), (129.8, 288.7), (112.2, 294.6), (97.9, 300.4), (86.3, 306.2), (61.7, 321.1), (31.5, 340.9)]
px, sx = ascissa(PAPA), ascissa(SISTO)
_z = Via(dict(n='', asse=SEB)); zs = lambda z: round(float(np.interp(z, _z.a[:, 1], _z.s)), 1)   # via San Sebastiano scende sempre: ascissa dalla z

VIE = [
 # via Papa Paolo Sesto, due sensi: a nord marciapiede rosso largo 2,9 lungo gli orti, a sud auto in fila contro il muro dell'autostrada
 dict(n='nb_papa', asse=PAPA, fs=[(0, 6.0), (px(213.6), 5.85)], fd=[(0, 5.35), (px(178), 5.35)], cs=[(-2, 3.1), (px(213.6), 3.1), (px(214.4), 5.9), (px(217), 5.9)], cd=[(-2, 5.45), (px(217), 5.45)], ms=T4, md=AS,
  sosta=[('d', 'linea', 0, px(-53.4), 'b', dict(prof=2.35, senza=1, tratto=D1)), ('d', 'linea', px(-38.6), px(75), 'b', dict(prof=2.35, senza=1, tratto=D1)), ('d', 'linea', px(75), px(176), 'b', dict(prof=2.35, senza=1, tratto=D1, occ=.55))],
  righe=[lin(-2.8, 0, px(-116.4)), lin(-2.8, px(-104), px(191))], strisce=[(px(-47.7), 3.6, dict(o1=5.3))], scivoli=[('s', px(-97.8), px(-93.4)), ('s', px(-50.8), px(-47)), ('s', px(47), px(58)), ('s', px(124.4), px(131.4))]),
 # via San Sebastiano a levante: stimata. A nord una piazzola di sosta, a sud auto sotto gli alberi contro la siepe
 dict(n='nb_seb_n', asse=PAPA, fs=[(px(214.4), 5.8), (px(235), 5.8), (px(236), 3.3), (px(251), 3.3)], fd=[(px(206), 5.35), (px(251), 5.35)], cs=[(px(212), 5.9), (px(235), 5.9), (px(236), 3.4), (px(251) + 2, 3.4)], cd=[(px(204), 5.45), (px(251) + 2, 5.45)], ms=AS, md=AS,   # stimata
  sosta=[('d', 'linea', px(208.5), px(240), 'b', dict(prof=2.35, senza='tutto', occ=.75)), ('s', 'linea', px(216), px(232.6), 'b', dict(prof=2.2, senza='tutto', occ=.4, verso=-1))]),
 # via San Sebastiano: sottopasso con due marciapiedi stretti, slargo, curva attorno al palazzo giallo; dalla z 275 in giu' stimata
 dict(n='nb_seb', asse=SEB, fs=[(0, 4.5), (62, 4.5), (62.1, 4.6), (zs(361.4), 4.6), (zs(361.5), 7.85), (zs(369.2), 7.85)], fd=[(0, 4.5), (62, 4.5), (zs(276.5), 3.5), (zs(290), 3.5), (zs(304), 4.3), (zs(318), 4.1), (zs(333), 3.4), (zs(346), 3.1), (zs(361), 3.1), (zs(361.1), 3.5), (zs(369.2), 3.45)],
  cs=[(-2, 3.5), (61, 3.5), (62.4, 3.2), (zs(361.2), 3.2), (zs(362.2), 6.6), ((zs(369.2) + .8), 6.75)], cd=[(-2, 3.1), (62, 3.1), (zs(276.5), 3.6), (zs(290), 3.6), (zs(304), 4.4), (zs(318), 4.2), (zs(333), 3.5), (zs(346), 3.2), (zs(360.6), 3.2), (zs(361.8), 1.75), ((zs(369.2) + .8), 1.6)], ms=[(0, 62, CC), (62, zs(290), PR), (zs(290), zs(353), AS), (zs(353), zs(369.2), PR)], md=[(0, 62, CC), (62, zs(369.2), AS)],
  sosta=[('s', 'linea', zs(362.6), zs(368.6), 'b', dict(prof=1.9))], strisce=[(zs(274.2), 3.0)], scivoli=[('s', zs(300.5), zs(306.6)), ('s', zs(354), zs(361))]),
 # via Papa Sisto Quarto, senso unico verso ponente: siepi dei condomini a sinistra, muro di pietra ad archi a destra, auto e moto dai due lati
 dict(n='nb_sisto', asse=SISTO, fs=[(sx(175.8), 4.7), (sx(80.2), 4.7), (sx(80.1), 1.5), (sx(27), 1.5)], fd=[(sx(178), 4.95), (sx(27), 4.95)], cs=[(-3, 3.35), (sx(66), 3.35)], cd=[(-3, 3.35), (sx(73.4), 3.35), (sx(71.8), 2.5), (sx(62.6), 2.5), (sx(61.2), 3.65), (sx(27) + 1, 3.6)], ms=CC, md=[(0, sx(72), AS), (sx(72), sx(27) + 1, PR)],
  sosta=[('s', 'moto', sx(175), sx(170), 'b', dict(prof=1.95)), ('s', 'linea', sx(169), sx(163.6), 'b', dict(prof=1.95)), ('s', 'linea', sx(159), sx(143.2), 'b', dict(prof=1.95)), ('s', 'moto', sx(142.4), sx(135), 'b', dict(prof=1.95)), ('s', 'linea', sx(131.6), sx(95), 'b', dict(prof=1.95)), ('s', 'linea', sx(90.6), sx(80.4), 'b', dict(prof=1.95)),
         ('d', 'linea', sx(175.4), sx(75), 'b', dict(prof=2.0, senza=1, occ=.88)), ('d', 'linea', sx(60.6), sx(29.4), 'b', dict(prof=2.0))]),
 # stimata (solo il lato sud: quello nord e' di nb_sisto, stimato anche lui da x 70): fra il muro e la recinzione, larghezza della carta, auto come nell'ortofoto
 dict(n='nb_sisto_o', asse=SISTO, fs=[(sx(69), 4.3), (sx(33), 4.3), (sx(28.6), 4.9), (sx(27), 4.9)], fd=[(sx(69), 1.5), (sx(27), 1.5)], cs=[(sx(72), 3.05), (sx(33.4), 3.05), (sx(29), 2.75), (sx(27) + 1, 2.75)], cd=[(sx(72), 1.6), (sx(27) + 1, 1.6)], ms=[(sx(69), sx(33), AS), (sx(33), sx(27), PR)], md=AS,   # stimata
  sosta=[('s', 'linea', sx(60), sx(34), 'b', dict(prof=1.9, occ=.7))]),
 # laterale fra i due condomini, fino ai garage: imbocco dalle foto, il resto stimato
 dict(n='nb_later', asse=LATER, fs=[(3.2, 4.1), (25, 4.1)], fd=[(4.6, 4.3), (25, 4.3)], cs=[(-6, 4.2), (26, 4.2)], cd=[(-6, 3.3), (26, 3.3)], ms=AS, md=CC, sosta=[('d', 'linea', 14, 24.4, 'b', dict(prof=1.95, senza='tutto', occ=1))]),
 # posti dello slargo: due file contro il muro della ferrovia, una (gialla, privata) contro il condominio
 dict(n='nb_st_n1', solo=1, asse=[(190.8, 267.35), (196.3, 266.05)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', .2, 5.5, 'b', dict(prof=4.8, passo=2.6))]),
 dict(n='nb_st_n2', solo=1, asse=[(196.0, 262.92), (209.4, 259.8)], cs=NUDO, cd=NUDO, sosta=[('s', 'pettine', .3, 13.3, 'b', dict(prof=4.8, passo=2.6))]),
 dict(n='nb_st_s1', solo=1, asse=[(187.4, 288.9), (201.2, 285.5)], cs=NUDO, cd=NUDO, sosta=[('d', 'pettine', .4, 14, 'g', dict(prof=4.3, passo=2.45))]),
 dict(n='nb_st_s2', solo=1, asse=[(201.4, 285.5), (214.9, 285.4)], cs=NUDO, cd=NUDO, sosta=[('d', 'pettine', .6, 13.2, 'g', dict(prof=4.3, passo=2.45))]),
]

def ALTRO(V):
    p, n, b, s, o, l = (V['nb_' + k] for k in ('papa', 'seb_n', 'seb', 'sisto', 'sisto_o', 'later'))
    pt = lambda v, *k: [tuple(map(float, v.p(*z))) for z in k]
    def muro(v, lato, s0, s1, tipo, h, fuori=.1): g = -1 if lato == 's' else 1; return (tipo, h, pt(v, *[(q, w + g * fuori) for q, w in v.filo(v.d['f' + lato], g, s0, s1)]))
    def scala(v, k, w): return [(*pt(v, (a, o0), (c, o1), (c, o1 + w), (a, o0 + w)), max(2, round((c - a) / 1.0))) for a, o0, c, o1 in k]
    # imbocco di via San Pietro in via Papa Paolo Sesto
    PIETRO = [(-117, 261.6), (-116.2, 261.2), (-115.1, 257.9), (-114.4, 256.6), (-111.6, 254.8), (-107.8, 257.6), (-104.4, 260.1), (-103, 262), (-116, 264)]
    # incrocio con via Papa Paolo Sesto, fino alla bocca del sottopasso
    NODO = [*pt(p, (px(176), 0), (px(176), 5.45)), (180.6, 191.9), (185.2, 190.7), (188.7, 191.7), (191.3, 193.8), (193.4, 196.6), (195.4, 199.0), (199.8, 198), (204.2, 197.0), (203.8, 193.0), (203.7, 189.4), (204.7, 186.6), (207.6, 184.6), *pt(p, (px(208.6), 5.4), (px(208.6), 0))]
    # slargo davanti al sottopasso
    PIAZ = [(209.65, 259.3), (204.2, 261.0), (195.9, 262.95), (196.5, 266.0), (186.5, 268.35), (172, 271.75), (172, 278.6), (176, 277.8), (180.4, 277.1), (181, 278.2), (180.4, 279.2), (176.6, 279.7), (176.6, 285.4), (178.2, 286.2), (187.3, 288.9), (201.2, 285.5), (215.2, 285.4), (215.9, 283), (215.9, 277), (216.6, 275.8), (218.2, 275.4), (220.6, 276.6), *pt(b, (zs(276), 0), (62, 0))]
    PASSEGGIO = [(187.3, 288.9), (201.2, 285.5), (215.2, 285.4), (214.6, 287.6), (201.2, 287.5), (187, 291)]
    NASO = [(169, 279.85), (176, 278.2), (176.4, 277.8), (180.4, 277.1), (181, 278.2), (180.4, 279.2), (176.6, 279.7), (169, 281.45)]
    ISOLA = [(215.9, 285.4), (215.9, 277), (216.6, 275.8), (218.2, 275.4), (220.4, 276.4), *pt(b, *[(zs(z), float(np.interp(zs(z), [q[0] for q in b.d['cd']], [q[1] for q in b.d['cd']]))) for z in (276.5, 279, 283.7, 288.5, 292.6)]), (244.2, 298.2), (238, 295.6), (230.5, 291.6), (222.5, 287.6)]
    VICOLO = [(282.4, 356.6), (282.4, 360.6), (276.6, 361.2), (276.2, 357.8)]   # imbocco della stradina vecchia
    MEZZO = [(215.4, 271.2), (211.4, 272.5), (207.5, 275.0), (204, 277.2), (197, 280.2), (189.6, 282.4), (186, 283.2)]   # mezzeria a tratti dello slargo
    def passaggio(L, w):   # passaggio pedonale zebrato che gira: un pezzo per ogni lato della linea di mezzo
        Q, v = [], Via(dict(n='', asse=L))
        for i in range(len(v.s) - 1): a, c = v.s[i] + .15, v.s[i + 1] - .15; Q.append((*pt(v, (a, -w / 2), (c, -w / 2), (c, w / 2), (a, w / 2)), max(2, round((c - a) / 1.0))))
        return Q
    bande = lambda s0, k, o0, o1, passo=1.15: [('b', 30 + 5 * i, 0, pt(p, (s0 + k * i * passo, o0), (s0 + k * i * passo, o1))) for i in range(5)]   # rallentatori ottici prima delle strisce
    fila = lambda K, h: ('pietra', h, K)
    MU = [(178.6, 277.57), (177, 277.93), (140, 286.4), (129.8, 288.7), (112.2, 294.6), (97.9, 300.4), (86.3, 306.2), (61.7, 321.1), (31.5, 340.9), (27, 343.7)]; mu = Via(dict(n='', asse=MU)); ms_ = ascissa(MU)
    pezzo = lambda x0, x1, h: fila(pt(mu, *[(q, .1) for q in [ms_(x0), *[float(k) for k in mu.s if ms_(x0) + .3 < k < ms_(x1) - .3], ms_(x1)]]), h)
    return dict(
     dominio=[PIETRO, NODO, PIAZ, PASSEGGIO, NASO, VICOLO],
     carreggiata=[PIETRO, NODO, PIAZ, VICOLO],
     isole=[(RR, 8, PASSEGGIO), (AS, 13, NASO)],
     aiuole=[('prato', 13, ISOLA)],
     strisce=passaggio([(210.3, 260.6), (209.4, 265.2), (207.8, 268.4), (204.2, 271.0), (198, 274.0), (189.6, 276.9), (181.6, 278.7)], 1.5),
     zebrature=[('b', 40, [(185.2, 268.9), (190.6, 267.6), (190.6, 272.1)], ((185.2, 268.7), (190.6, 271.4))),
                # triangolo che divide la corsia verso il sottopasso da quella di via San Sebastiano (ortofoto)
                ('b', 40, [(193.2, 179.9), (197.0, 184.2), (207.6, 178.0)], ((194, 181), (200, 179.4)))],
     righe=[('b', 40, 0, [(-115.2, 261.3), (-105.2, 260.0)]), ('b', 12, 0, [(181.6, 185.6), (185.6, 185.0), (189.4, 185.2)]), ('b', 12, D1, MEZZO), ('b', 40, 0, [(215.4, 271.2), (215.4, 275.0)])]
           + bande(px(-27.3), -1, -2.6, -.1) + bande(px(-68.2), 1, .2, 2.9)
           + [('b', 40, 0, pt(b, (k, -3.2), (k, -.4))) for k in (39, 40.2, 41.4, 42.6, 55, 56.2, 57.4, 58.6)],
     senza_muri=[[(x + d, z + e) for d, e, q in ((-2.5, -4.3, 1), (2.5, 4.3, -1)) for x, z in MURO_SISTO[::q]]],   # al posto del muretto doppio c'e' il muro ad archi di js/luoghi_nord.js
     segni=[['STOP', -110.3, 257.9, math.atan2(.35, .94), 2.0, 1.6], ['STOP', 213.0, 273.7, math.atan2(1, -.15), 2.2, 1.7]],
     muri=[# via Papa Paolo Sesto, lato degli orti: muretto con la rete verde, cancelli, muretto di pietra con la ringhiera, poi solo rete
           muro(p, 's', 0, px(-115.9), 'muretto+ringhiera', 1.7), ('muretto', 1.3, [(-115.1, 257.9), (-114.4, 256.6), (-121.6, 251.9)]), ('muretto+ringhiera', 1.6, [(-111.2, 254.8), (-107.8, 257.5)]), muro(p, 's', px(-106.9), px(-98.2), 'muretto+ringhiera', 1.5), muro(p, 's', px(-98), px(-93.6), 'cancello', 1.7), muro(p, 's', px(-93.4), px(-56.8), 'muretto+ringhiera', 1.3), muro(p, 's', px(-56.6), px(-54.8), 'cancello', 1.6), muro(p, 's', px(-54.6), px(-50.8), 'muretto+ringhiera', 1.3),
           muro(p, 's', px(-50.6), px(-47.2), 'cancello', 1.6), muro(p, 's', px(-46.8), px(46.6), 'ringhiera', 1.1), muro(p, 's', px(58.4), px(124), 'ringhiera', 1.1), muro(p, 's', px(131.8), px(213), 'ringhiera', 1.1),
           # lato dell'autostrada: rete, muro di cemento che cresce, bocca del sottopasso pedonale con le ali in discesa, muretto basso con la rete
           muro(p, 'd', 0, px(-152), 'ringhiera', 1.3), muro(p, 'd', px(-151.6), px(-118), 'cemento', 1.9), muro(p, 'd', px(-118), px(-53.4), 'cemento', 2.5), 
           muro(p, 'd', px(-38.4), px(177.6), 'cemento', .6), muro(p, 'd', px(-38.4), px(177.6), 'ringhiera', 1.7, .2),
           # a levante: siepe a sud e a nord dell'orto (ortofoto e carta)
           muro(n, 'd', px(209), px(247), 'siepe', 1.8), ('siepe', 1.6, [(214, 170.4), (230.2, 165.0), (246.3, 159.5), (250.1, 157.0), (250.6, 155.6)]),
           # sottopasso
           muro(b, 's', 0, 25, 'cemento', 6.5), muro(b, 'd', 0, 25, 'cemento', 6.5), muro(b, 's', 25, 61.6, 'cemento', 5.0), muro(b, 'd', 25, 61.6, 'cemento', 5.0), ('cemento', 3.0, [(195.3, 199.0), (193.2, 196.8)]), ('cemento', 3.0, [(204.3, 196.9), (204.2, 193.4)]), muro(b, 's', 62.2, 68, 'muretto', 2.4),
           # siepe fra la curva e la casa, vista in ortofoto
           muro(b, 'd', zs(320.5), zs(355.4), 'siepe', 1.9, .5),
           # muro di pietra della ferrovia intorno allo slargo
           fila([(172, 271.55), (186.5, 268.15), (196.55, 265.85), (195.95, 262.7), (204.2, 260.75), (209.6, 259.1)], 4.2),
           # via Papa Sisto Quarto: il muro di pietra cresce andando a ponente (sopra ci corre il parapetto ad archi)
           pezzo(31.6, 27.1, 3.6),   # il resto, cogli archetti in cima, e' disegnato a mano in js/luoghi_nord.js
           muro(s, 's', sx(175.6), sx(161.6), 'siepe', 1.5, .4), muro(s, 's', sx(159.6), sx(132.8), 'siepe', 1.5, .4), muro(s, 's', sx(131.2), sx(92.2), 'siepe', 1.6, .4), muro(s, 's', sx(90.6), sx(80.4), 'siepe', 1.6, .4),
           muro(o, 's', sx(68.6), sx(33), 'muretto+ringhiera', 1.4), ('siepe', 1.5, [(176.6, 288.5), (177.1, 290.4), (178.1, 292.4)]), ('muretto', .6, pt(l, (4.8, 4.35), (11, 4.35))),
           ('sbarra', 1.0, [(177.2, 286.5), (177.6, 288.2)]), ('sbarra', 1.0, pt(s, (sx(79.6), -3.6), (sx(79.0), -2.4)))],
     oggetti=[['cassonetti', *s.p(sx(160.6), -4.0), 0, {}], ['cassonetti', *s.p(sx(133.4), -4.0), 0, {}], ['cassonetti', *s.p(sx(93), -4.0), 0, {}], ['albero', 219.4, 279.6, 0, dict(sp='pino', h=11)], ['albero', 224.6, 283.0, 0, dict(sp='platano', h=13)], ['albero', 222.0, 284.6, 0, dict(sp='cipresso', h=11)], ['albero', 217.6, 283.4, 0, dict(sp='cedro', h=9)], ['fioriera', 216.9, 276.9, 0, {}]])

# traffico: gli assi nuovi stanno fino a 2 m piu' in la' di quelli della rete; via Papa Sisto Quarto e' a senso unico verso ponente da x 178
NODI = {2995: ('nb_papa', px(-110), 0), 2996: (194.0, 184.6), 3489: ('nb_seb', 1, .2), 3490: ('nb_seb', 27, .2), 3521: ('nb_seb', 36, .2), 3350: ('nb_seb', 62, .1), 3311: (215.0, 269.6), 3312: (197.0, 278.6), 3313: ('nb_sisto', sx(178), 0), 3418: ('nb_sisto', sx(71.4), .1), 3471: ('nb_later', 25, -.6), 3448: ('nb_seb', zs(298.4), .3), 3454: ('nb_seb', zs(308.8), .4), 3455: ('nb_seb', zs(361.5), -.4)}
_l = lambda via, A, *X: [(via, A(x), 0) for x in X]
TRATTI = {
 3668: ('Via Papa Paolo Sesto', _l('nb_papa', px, -165, -140)), 3669: ('Via Papa Paolo Sesto', _l('nb_papa', px, -98.76, -40, 40, 120, 172) + [(185.0, 184.7)]),
 4356: ('Via San Sebastiano', [(198.4, 188.4), (199.6, 193.2)]), 4387: ('Via San Sebastiano', [(203.6, 180.2), *_l('nb_seb_n', px, 214.4, 224.7, 234.8, 244.2)]),
 4357: ('Via San Sebastiano', []), 4388: ('Via San Sebastiano', []), 4389: ('Via San Sebastiano', []), 4147: ('Via San Sebastiano', []),
 4116: ('Via Papa Sisto Quarto', [(210.0, 272.8), (204, 276.0)]), 4117: ('Via Papa Sisto Quarto', []), 4217: ('Via Papa Sisto Quarto', _l('nb_sisto', sx, 141.1, 131.1, 113.9, 99.9, 88.7)), 4218: ('Via Papa Sisto Quarto', [('nb_sisto_o', sx(64), .2), ('nb_sisto_o', sx(56), .3), ('nb_sisto_o', sx(34), .3), (18.0, 353.4), (8.0, 357.9)]),
 4264: ('Via San Sebastiano', [('nb_seb', zs(z), .3) for z in (292.6, 288.5, 283.7, 278.6, 273.6)]), 4281: ('Via San Sebastiano', []), 4282: ('Via San Sebastiano', [('nb_seb', zs(z), .4 if z < 325 else .1) for z in (312.1, 319.6, 328.2, 339, 350)]),
 4316: ('Via Papa Sisto Quarto', [('nb_later', 1, 0), ('nb_later', 12, -.6)], dict(bandiere=128 | 64)),
}
