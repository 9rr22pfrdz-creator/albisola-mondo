"""Albisola Superiore, settore nF delle vie a sezioni dritte (gt85): via Francesco Maria Della Rovere da Largo Gavotti lungo il torrente e sotto l'autostrada fino al viadotto della ferrovia (dove comincia
via Casarino, vie_ovest.py), e via Alessandria dal bivio di via Della Rovere (-183,85; -199,3) al distributore (-173,7; -496). Formato in vie_dritte.py.
Ortofoto: vero = ortofoto + (1,2; -0,5), rimisurato sui muri del rilievo regionale e sulla riga di mezzo di via Alessandria. Muri di cinta e argine: data-src/dbt (divisori, sostegni), controllati sulle foto.
Il video 154901 (via Della Rovere) accorcia le larghezze di 1,3-1,5 volte: fanno fede carta e muri rilevati, dalle foto si prende solo che cosa c'e'. Il video 153157 (via Alessandria) le accorcia del 5-8%.
Gli svincoli dell'autostrada (senza2, senza3, senza6: classe 10 nella rete) non si toccano."""
import math
import numpy as np
AS, R17, CEM = 11, 17, 9   # asfalto di marciapiede, asfalto rosso, cemento
D1, D3 = [1.0, 1.0], [2.0, 1.5]
ap = .1   # dove il marciapiede non c'e' il cordolo sta appena oltre il fronte
def lin(o, s0, s1, tr=0, cm=12): return (o, s0, s1, 'b', cm, tr)
def sasso(A, p):   # punto del mondo -> (s, o) sull'asse A
    A = np.array(A, float); p = np.array(p, float); T = 0; best = None
    for i, (a, b) in enumerate(zip(A, A[1:])):
        L = np.hypot(*(b - a)); u = (b - a) / L; t = (p - a) @ u; c = min(max(t, 0 if i else -1e3), L if i < len(A) - 2 else 1e3); d = np.hypot(*(p - a - u * c)); o = (p - a) @ np.array([-u[1], u[0]])
        if best is None or d < best[0] - 1e-9: best = (d, T + c, math.copysign(d, o) if 0 < i or t > 0 else o)
        T += L
    return round(float(best[1]), 2), round(float(best[2]), 2)
def fitti(P, passo=5.):   # punti in piu' sui tratti lunghi: accanto a un asse curvo un muro dritto resta dritto
    Q = [P[0]]
    for a, b in zip(P, P[1:]): n = max(1, round(math.dist(a, b) / passo)); Q += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return Q
def filo(A, sg, P, d=0.): return sorted((s, round(sg * o + d, 2)) for s, o in (sasso(A, p) for p in P))   # punti del mondo -> filo [(s, o)] del lato sg (-1 sinistra, 1 destra)
def smussa(P, i, j, n=2):   # curva dolce fra i punti i e j della spezzata
    A = np.array(P[i:j + 1], float)
    for _ in range(n): A = np.array([A[0]] + [q for a, b in zip(A, A[1:]) for q in (a * .75 + b * .25, a * .25 + b * .75)] + [A[-1]])
    return [tuple(map(float, p)) for p in P[:i]] + [tuple(round(float(v), 2) for v in p) for p in A] + [tuple(map(float, p)) for p in P[j + 1:]]

# ---- via Della Rovere, dal paese alla ferrovia: in mezzo fra i due muri; dopo l'autostrada in mezzo alla carreggiata
DR = smussa([(-319.6, -44.1), (-343.0, -6.2), (-362.9, 26.3), (-376.4, 50.9), (-391.0, 77.2), (-395.2, 84.8), (-399.0, 96.0), (-428.0, 185.2), (-435.2, 205.3), (-452.2, 238.0), (-465.6, 262.1), (-482.3, 293.6), (-492.1, 313.5), (-495.7, 324.0), (-498.7, 334.5), (-500.7, 347.7), (-502.2, 372.4), (-503.4, 404.6), (-503.4, 408)], 4, 16, 2)
dz = lambda z: float(np.interp(z, [p[1] for p in DR], [sasso(DR, p)[0] for p in DR]))   # s alla quota z
G1 = [(-316.1, -46.2), (-319.3, -34.7), (-320.7, -27.1)]                                 # casa 17170, a levante del bivio
G2 = [(-327.4, -23.8), (-328.2, -23.4), (-331.4, -19.0), (-340.5, -4.7), (-347.9, 7.0), (-360.7, 27.6)]   # capannoni 17095-17099
VILLA = [(-360.7, 27.6), (-374.2, 52.2)], [(-378.5, 59.1), (-392.1, 84.8), (-396.5, 97.7)]   # muro del giardino di villa Gavotti, col cancello in mezzo
LEV = [(-398.7, 104.0), (-425.2, 186.1), (-427.9, 193.4), (-432.4, 206.8), (-441.7, 225.1), (-449.3, 239.5), (-458.7, 256.1), (-463.3, 263.7), (-467.7, 271.4), (-479.5, 295.1)]   # muri a levante fino al viadotto dell'autostrada
SUD = [(-479.5, 295.1), (-483.9, 304.3), (-488.7, 315.0), (-492.2, 325.1), (-495.1, 335.3), (-497.0, 348.1), (-498.6, 372.5), (-498.4, 378.1), (-499.1, 390.8), (-499.8, 403.5)]   # dall'autostrada alla ferrovia
W94 = [(-324.6, -42.0), (-331.1, -31.7), (-343.0, -10.8), (-350.8, 1.5)]; W147 = [(-367.2, 28.7), (-374.0, 42.0), (-387.4, 63.9), (-394.7, 76.0)]
ARG1 = [(-398.2, 75.3), (-400.6, 81.7), (-404.3, 94.2)]; ARG2 = [(-401.8, 96.4), (-422.5, 158.3), (-435.5, 198.9), (-466.8, 258.9), (-475.0, 271.0)]   # parapetto del torrente
SPA = [(-475.6, 272.4), (-486.9, 294.6)]                                               # spalla di cemento sotto l'autostrada
W_S = [(-486.9, 294.6), (-492.4, 302.2), (-499.9, 318.6)]
KE, FE = 3.55, 5.2   # cordolo e bordo del marciapiede verso il torrente, a sud dell'autostrada
SIN = [*G1, *G2, *VILLA[0][1:], *VILLA[1], *fitti(LEV), *fitti(SUD)[1:]]
DES = [*W94, *W147, *ARG1, *fitti(ARG2), SPA[0], *fitti(W_S)]
# ---- traversa da Largo Gavotti
GV = [(-322.4, 9.5), (-322.8, -4.8), (-322.4, -18.0), (-322.6, -26.0), (-324.6, -35.0)]
GVO = [(-323.0, 9.5), (-325.1, 4.8), (-325.4, -4.8), (-324.6, -18.5), (-325.1, -22.0)]; GVE = [(-320.3, 3.5), (-320.6, -12.9), (-320.2, -18.0), (-319.9, -24.0)]
# ---- via Alessandria: l'asse e' la riga di mezzo vera (a sud di z -300 sta fino a 1,8 m a ponente della rete)
AL = smussa([(-173.7, -496), (-151.4, -382.2), (-140.7, -327), (-138.2, -308), (-140.0, -288), (-145.6, -268.4), (-155, -246.2), (-183.85, -199.3)], 1, 7, 2); LA = sasso(AL, AL[-1])[0]
M1 = [(-172.7, -515), (-160.3, -458.6), (-155.8, -436.6)]; M2 = [(-149.7, -411.2), (-148.2, -401.6), (-142.7, -374.1)]   # muri a levante
L_A = [(0, 5.1), *filo(AL, -1, M1[1:]), (64.6, 6.1), (64.7, 7.0), (69.3, 7.0), (69.4, 5.0), (80.2, 5.0), (80.3, 7.0), (87.4, 7.0), *filo(AL, -1, M2[1:2]), (125.6, 6.9), (125.7, 9.6), (131.6, 9.6), (131.7, 7.3), (164.6, 7.3), (165.4, 5.0), (199.6, 5.0), (199.7, 8.8), (204.6, 8.8), (204.7, 6.2), (232, 6.2), (246, 5.7), (250.8, 5.9)]
K_A = [(0, 5.2), (21, 5.55), (22, 4.55), (64, 4.55), (64.7, 7.04), (69.3, 7.04), (69.4, 4.6), (80.2, 4.6), (80.3, 7.04), (87.4, 7.04), (87.5, 4.6), (125.6, 4.6), (125.7, 9.64), (131.6, 9.64), (131.7, 4.9), (164.6, 4.9), (165.4, 5.04), (199.6, 5.04), (199.7, 8.84), (204.6, 8.84), (204.7, 6.24), (232, 6.24), (246, 5.74), (250.8, 5.94), (252, 5.94)]
S_FINE = [(261.4, 5.8), (282.2, 5.7), (283.2, 4.8), (LA, 4.8)]

VIE = [
 # stimata (nessuno scatto): dal bivio lungo i capannoni e il muro della villa, senso unico, niente marciapiedi; da z 100 le foto: muro contro muro, riga bianca lungo il parapetto del torrente
 dict(n='nf_rovere', asse=DR, fs=filo(DR, -1, SIN), cs=filo(DR, -1, SIN, ap) + [(dz(408), 3.6)],
  fd=[*filo(DR, 1, DES), (dz(321.2), 5.1), (dz(322), FE), (dz(337), FE), (dz(356), 5.3), (dz(385), 4.9), (dz(404.6), 4.1)],
  cd=[*filo(DR, 1, DES, ap), (dz(321.2), 5.14), (dz(322.2), KE), (dz(370), KE), (dz(404.6), 2.3), (dz(408), 2.3)], ms=AS, md=AS,
  sosta=[('d', 'linea', dz(86.4), dz(93.2), 'b', dict(prof=2.1, senza='tutto'))]),
 # stimata: fra il muro della villa e la casa 17172
 dict(n='nf_gav', asse=GV, fs=filo(GV, -1, GVO), cs=filo(GV, -1, GVO, ap), fd=filo(GV, 1, GVE), cd=[(0, 2.3), *filo(GV, 1, GVE, ap)], ms=AS, md=AS),
 # via Alessandria: due sensi, riga di mezzo; a levante muri con le inferriate, a ponente posti in linea e a spina con gli alberi e il marciapiede rosso
 dict(n='nf_aless', asse=AL, fs=[*L_A, *S_FINE], cs=[*K_A, (252.6, 12), (257.6, 12), (258.6, 10.5), (260.1, 8.0), (261.4, 5.9), (282.2, 5.74), (283.2, 4.84), (LA, 4.84)],
  fd=[(0, 6.0), (34, 6.0), (34.1, 5.2), (50.4, 5.2), (50.5, 8.2), (75.4, 8.2), (75.5, 12), (78.9, 12), (79, 8.2), (101.2, 8.2), (101.5, 12.5), (112.6, 12.5), (113, 10.2), (161.6, 10.2), (162.4, 5.0), (206, 4.6), (206.6, 4.0), (225.6, 3.8), (226.2, 12.2), (249.6, 12.2), (261.8, 12.2), (262.4, 5.6), (264, 5.75), (283, 6.05), (LA, 6.1)],
  cd=[(0, 4.7), (34, 4.7), (34.8, 5.24), (50.2, 5.24), (51, 6.8), (75, 6.8), (75.6, 12.04), (78.8, 12.04), (79.4, 6.8), (101, 6.8), (101.7, 12.54), (112.4, 12.54), (113.2, 8.8), (161.4, 8.8), (162.4, 5.04), (206, 4.64), (206.6, 4.04), (225.6, 3.84), (226.2, 12.24), (234.4, 12.24), (235, 10.4), (249.4, 10.4), (250, 12.24), (261.8, 12.24), (262.4, 5.64), (264, 5.79), (283, 6.09), (LA, 6.14)],
  ms=[(0, 80.2, AS), (80.2, 400, AS)], md=[(0, 50.4, CEM), (50.4, 400, R17)],
  sosta=[('d', 'linea', 51.6, 58, 'b', dict(prof=2.1, senza='tutto')), ('d', 'linea', 60.4, 65.2, 'g', dict(prof=2.1, occ=0)), ('d', 'linea', 65.4, 74.8, 'b', dict(prof=2.1, senza='tutto')), ('d', 'moto', 79.6, 81.4, 'b', dict(prof=2.0, senza='tutto')), ('d', 'linea', 83.6, 94.4, 'b', dict(prof=2.1, senza='tutto')),
         *[('d', 'spina', a, b, 'b', dict(prof=4.3, ang=42, senza='tutto', passo=3.7)) for a, b in ((114, 127.4), (130.6, 140), (143.2, 151.6))], ('d', 'spina', 236, 249, 'b', dict(prof=4.7, ang=70, senza='tutto', passo=2.75))],
  righe=[lin(0, 0, 36), lin(0, 36, 48, D3), lin(-.15, 48, 62), lin(-.15, 62, 76, D3), lin(-.25, 76, 126), lin(-.25, 126, 134, D3), lin(-.25, 134, 160), lin(0, 160, 248, D3), lin(0, 263, LA),
         lin(-4.0, .3, 37), lin(-4.0, 37, 42, D1), lin(-4.1, 42, 64), lin(-4.1, 69.6, 80), lin(-4.1, 80, 88, D1), lin(-4.2, 88, 125.6), lin(-4.2, 125.6, 132, D1), lin(-4.4, 132, 199.4), lin(-4.4, 199.4, 205, D1), lin(-4.4, 263, LA), lin(4.0, .3, 34)],
  strisce=[(252, 3.8, dict(o0=4.9, o1=10.2, scivoli=0))], sporgenze=[('d', 59.2, 2.0, 5.0, 'terra'), ('d', 82.4, 1.8, 5.0, 'terra'), ('d', 129, 2.4, 6.4, 'terra'), ('d', 141.6, 2.4, 6.4, 'terra'), ('d', 153.4, 2.4, 6.4, 'terra')]),
 # piazzale davanti al 17500: tre file a pettine contro i palazzi e contro il muro del 17509. Nelle foto le auto ci sono e le righe no (controlla_sosta.py le segnala perche' stanno contro un muro e non contro un cordolo)
 dict(n='nf_pz_n', solo=1, asse=[(-149.2, -317.1), (-163.2, -328.8)], cs=[(0, 0), (18, 0)], cd=[(0, 0), (18, 0)], sosta=[('s', 'pettine', .2, 14.7, 'b', dict(prof=4.7, senza='tutto'))]),
 dict(n='nf_pz_s', solo=1, asse=[(-148.1, -316.2), (-156.1, -306.65)], cs=[(0, 0), (13, 0)], cd=[(0, 0), (13, 0)], sosta=[('d', 'pettine', .2, 12.3, 'b', dict(prof=4.7, senza='tutto', occ=.98))]),
 dict(n='nf_pz_m', solo=1, asse=[(-156.0, -299.5), (-147.6, -294.7)], cs=[(0, 0), (10, 0)], cd=[(0, 0), (10, 0)], sosta=[('d', 'pettine', 1, 8.4, 'b', dict(prof=4.7, senza='tutto', occ=1))]),
]

# traffico: a sud di z -300 la riga di mezzo vera sta 1-1,8 m a ponente della rete (il nodo 3170, in fondo, e' del settore nC: andrebbe a (-183,8; -199,3))
_s = lambda z: float(np.interp(z, [p[1] for p in AL], [sasso(AL, p)[0] for p in AL]))
NODI = {3235: ('nf_aless', _s(-268.4), 0), 3250: ('nf_aless', _s(-243.3), 0)}
# via Della Rovere: fra z 220 e z 340 la rete passava 2-8 m a levante della strada vera, dentro i muri; il numero e' lo scarto fra l'asse e il mezzo della carreggiata
TRATTI = {3777: ('Via Francesco Maria Della Rovere', [('nf_rovere', dz(z), o) for z, o in ((96, .5), (106, .1), (140, 0), (180, 0), (199, -.2), (215, 0), (240, 0), (260, 0), (276, .4), (293, .3), (304, .6), (314, .7), (323, .2), (336, 0), (352, 0), (372, -.2), (388, -.4))]),
          4011: ('Via Alessandria', [('nf_aless', _s(z), 0) for z in (-360, -340, -325, -312, -300, -288, -278)]), 4012: ('Via Alessandria', [('nf_aless', _s(-256), 0)]), 4013: ('Via Alessandria', [('nf_aless', _s(-230), 0), ('nf_aless', _s(-208), 0)])}

def ALTRO(V):
    r, g, a = (V['nf_' + k] for k in ('rovere', 'gav', 'aless'))
    pt = lambda v, *k: [tuple(map(float, v.p(*q))) for q in k]
    def bordo(v, s0, s1, o0, o1=None, passo=3.): S = np.linspace(s0, s1, 2 + int(abs(s1 - s0) / passo)); return pt(v, *((s, o0 + ((o1 if o1 is not None else o0) - o0) * i / (len(S) - 1)) for i, s in enumerate(S)))
    fascia = lambda v, s0, s1, a0, a1: bordo(v, s0, s1, a0) + bordo(v, s1, s0, a1)
    def accanto(lato, z0, z1, d0, d1):   # striscia lungo il muro sinistro o destro di via Della Rovere, fra le distanze d0 e d1 dal muro
        sg = -1 if lato == 's' else 1; f = r.d['f' + lato]; S = np.linspace(dz(z0), dz(z1), 2 + int((z1 - z0) / 5)); w = lambda s: float(np.interp(s, [q[0] for q in f], [q[1] for q in f])); return pt(r, *((s, sg * (w(s) - d0)) for s in S)), pt(r, *((s, sg * (w(s) - d1)) for s in S))
    verde = lambda *k: (lambda p, q: p + q[::-1])(*accanto(*k)); riga = lambda *k: ('b', 12, 0, accanto(*k, 0)[0])
    alb = lambda p, sp, h: ['albero', float(p[0]), float(p[1]), 0, dict(sp=sp, h=h)]; ogg = lambda t, v, s, o, **k: [t, *map(float, v.p(s, o)), math.atan2(*v.dir(s)), k]
    BIVIO = [(-331.4, -19.0), (-328.2, -23.4), (-327.4, -23.8), (-325.1, -22.0), (-322.4, -19.0), (-320.0, -20.0), (-319.8, -23.9), (-320.2, -25.8), (-320.7, -27.1), (-319.3, -34.7), (-324, -40), (-332, -26)]
    CORTE = [(-396.5, 97.7), (-388.9, 101.5), (-387.6, 107.4), (-390.5, 109.0), (-398.7, 104.0), (-400.5, 101)]
    PIAZ = [*pt(a, (161, 3), (162.4, 7.5)), (-157.0, -336.0), (-163.5, -333.0), (-165.0, -330.2), (-149.1, -316.8), (-155.7, -309.0), (-158.6, -305.4), (-156.3, -300.2), (-147.3, -295.0), (-143.9, -292.6), *bordo(a, 206, 161, 3)]
    pini = [(287.6, 8.8), (297.4, 8.8)]
    HE = lambda z, d=0.: tuple(map(float, r.p(dz(z), float(np.interp(dz(z), [q[0] for q in r.d['fd']], [q[1] for q in r.d['fd']])) + d)))   # bordo del marciapiede verso il torrente, a sud
    siep = lambda z0, z1, d: [HE(z, d) for z in np.linspace(z0, z1, 2 + int((z1 - z0) / 5))]
    return dict(
     dominio=[BIVIO, CORTE, PIAZ, siep(300, 404, -.1) + siep(300, 404, 1.9)[::-1]], carreggiata=[BIVIO, CORTE, PIAZ],
     aiuole=[('prato', 3, verde('s', 142, 224, 0, .35)), ('prato', 3, verde('s', 240, 255.4, 0, .35)), ('prato', 3, verde('d', 160, 257, 0, .3)), ('terra', 4, siep(302, 336, 0) + siep(302, 336, 1.8)[::-1]), ('terra', 4, siep(343, 365.4, 0) + siep(343, 365.4, 1.8)[::-1]), ('terra', 4, siep(374.6, 403, 0) + siep(374.6, 403, 1.8)[::-1]),
             ('terra', 4, fascia(a, 87.8, 125.3, -4.75, -6.75)), ('terra', 4, fascia(a, 132, 164.4, -5.05, -7.2)), ('prato', 14, fascia(a, .4, 33.7, 4.9, 5.8)), ('terra', 12, fascia(a, 97.6, 101.0, 7.5, 11.0)), ('terra', 12, fascia(a, 69.7, 72.8, -4.7, -6.9))],
     filo_strada=[(CEM, pt(a, (64.8, -4.8), (69.2, -4.8), (69.2, -7), (64.8, -7))), (CEM, pt(a, (80.4, -4.8), (87.3, -4.8), (87.3, -7), (80.4, -7))), (CEM, pt(a, (125.8, -5), (131.5, -5), (131.5, -9.6), (125.8, -9.6)))],
     righe=[riga('d', 106, 292, .5), riga('s', 150, 254, .5), ('b', 12, 0, bordo(r, dz(340), dz(402), KE - .5, 1.85)), ('b', 12, 0, pt(a, (228.4, 4.6), (228.2, 8.4)))],
     strisce=[(*pt(a, (102, 6.6), (112.4, 6.6), (112.4, 8.6), (102, 8.6)), 10)],
     segni=[['STOP', -152.4, -272.9, math.pi / 2 - .45, 2.1, 1.7], ['STOP', -146.6, -300.6, math.pi / 2, 2.1, 1.7]],
     muri=[('muretto', 2.6, VILLA[0] + [(-373.9, 54.7)]), ('cancello', 2.6, [(-373.9, 54.7), (-375.9, 58.8)]), ('muretto', 2.6, [(-375.9, 58.8), *VILLA[1]]), ('muretto', 2.2, [(-396.5, 97.7), (-388.9, 101.5)]), ('ringhiera', 2.0, [(-321.9, 11.9), (-325.1, 4.8), (-325.4, -4.8), (-324.7, -17.0)]),
           ('muretto+ringhiera', 1.8, [(-388.0, 110.4), (-398.7, 104.0), (-401.9, 114.0)]), ('muretto+siepe', 2.4, [(-401.9, 114.0), (-408.3, 133.6)]), ('cancello', 2.2, [(-408.3, 133.6), (-409.5, 137.4)]), ('muretto', 3.0, [(-409.5, 137.4), LEV[1]]), ('muretto', 2.6, LEV[2:5]), ('muretto', 2.6, LEV[5:7]),
           ('cancello', 2.3, LEV[6:8]), ('ringhiera', 1.9, LEV[7:9]), ('cemento', .6, LEV[8:10]),
           ('muretto', 1.2, ARG1 + ARG2[:3] + [(-466.2, 257.8)]), ('muretto', 1.2, [(-467.6, 260.0), ARG2[-1]]), ('cemento', 3.6, SPA),
           ('muretto', 2.4, SUD[:6] + [(-497.2, 351.0)]), ('muretto+ringhiera', 1.8, [(-497.2, 351.0), SUD[6]]), ('cancello', 1.8, SUD[6:8]), ('muretto', 2.0, SUD[7:]),
           ('siepe', 3.0, siep(302, 336, .9)), ('cancello', 2.2, siep(336.6, 342.4, .7)), ('siepe', 3.0, siep(343, 365.4, .9)), ('cancello', 2.2, siep(366, 374, .7)), ('siepe', 3.0, siep(374.6, 403, .9)),
           # via Alessandria, levante
           ('muretto+ringhiera', 2.0, bordo(a, .2, 36.8, -5.15, -5.95)), ('cancello', 2.0, bordo(a, 36.8, 41.4, -5.95)), ('muretto+ringhiera', 2.0, bordo(a, 41.4, 64.6, -5.95, -6.15) + pt(a, (64.6, -14))), ('guardrail', .75, bordo(a, 72.8, 80, -5.0)), ('siepe', 1.3, bordo(a, 69.8, 72.6, -5.9)),
           ('cancello', 1.9, pt(a, (80.6, -7.2), (87.2, -7.2))), ('muretto+ringhiera', 1.7, bordo(a, 87.4, 125.6, -6.95)), ('cancello', 2.2, pt(a, (125.9, -9.7), (131.4, -9.7))), ('muretto+ringhiera', 1.7, bordo(a, 131.8, 164.6, -7.4)), ('cancello', 1.8, pt(a, (199.8, -8.9), (204.5, -8.9))),
           ('siepe', 2.6, bordo(a, 205.2, 249, -6.9, -6.7)), ('siepe', 2.2, bordo(a, 262.4, 281.6, -6.4)), ('guardrail', .75, bordo(a, 286.4, LA, -4.95)),
           # ponente
           ('siepe', .7, bordo(a, .8, 33.4, 5.35)), ('siepe', 1.1, bordo(a, 98, 100.6, 9.2)), ('siepe', 1.5, bordo(a, 60.6, 75, 8.4)), ('muretto+ringhiera', 1.5, bordo(a, 50.6, 60, 8.3)), ('muretto', 1.2, bordo(a, 84, 98.6, 8.35)), ('muretto+siepe', 1.7, bordo(a, 114, 143, 10.4)), ('muretto+ringhiera', 1.6, bordo(a, 143, 161, 10.4)),
           ('guardrail', .75, bordo(a, 207, 225.8, 4.15, 3.95)), ('muretto+ringhiera', 1.8, bordo(a, 262.6, 271.6, 5.8, 5.95))],
     oggetti=[ogg('lampione', a, s, -o) for s, o in ((48, 5.2), (93, 5.6), (136, 6), (180, 5.6), (214, 6.6), (253.4, 6.6))] + [ogg('paletto', a, s, -6.2) for s in np.arange(134, 163, 4.6)] + [ogg('archetto', a, s, 5.75) for s in np.arange(273, 298, 2.1)]
             + [ogg('armadietto', a, s, -6.2) for s in (89.2, 90.6)] + [ogg('cassonetti', a, 205.4, 6.2), ogg('lampione', r, dz(145), -3.5), ogg('lampione', r, dz(262), 3.5), ogg('lampione', r, dz(355), 4.9), ogg('palo', r, dz(385), -4.6), ogg('cassonetti', r, dz(139.4), -2.2)]
             + [alb(a.p(s, o), sp, h) for s, o, sp, h in ((59.2, 5.8, 'latifoglia', 6.5), (82.4, 5.8, 'latifoglia', 5), (96.6, 7.5, 'latifoglia', 7), (129, 7.3, 'latifoglia', 7.5), (141.6, 7.3, 'latifoglia', 7.5), (153.4, 7.3, 'latifoglia', 7.5), (209.4, 6.6, 'cedro', 9))] + [alb(a.p(*p), 'pino', 12) for p in pini]
             + [alb(a.p(s, -9.6), 'olivo', 4.5) for s in np.arange(91, 124, 5.2)] + [alb(a.p(s, -9.4), 'cipresso', 5) for s in np.arange(133.4, 164.6, 3.1)]
             + [alb(p, 'cipresso', h) for p, h in (((-397.6, 106.2), 9), ((-398.4, 108.8), 10), ((-399.2, 111.4), 9))] + [alb((-416.8, 166.0), 'pino', 10)] + [alb(HE(z, 1.0), 'cipresso', 4.6) for z in [*np.arange(303, 335.6, 4.6), *np.arange(344.6, 365, 4.6), *np.arange(376.4, 402, 4.6)]],
     pulisci=[fascia(a, 87.4, 125.4, -6.9, -8), fascia(a, 131.8, 164.6, -7.3, -9)])
