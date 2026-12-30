"""Albisola Capo, settore ovest delle vie a sezioni dritte (gt85): via Casarino lungo il Sansobbia, via Mariconi fino al torrente, via Ferraria coi suoi rami, via dei Levantino e via Trieste, l'attacco del corso
al ponte e, di la', la testata di Albissola Marina (viale Matteotti e viale Faraggiana). Formato in vie_dritte.py. Il ponte (-318.08,917.51)-(-395.58,948.91) e' gia' fatto altrove: le vie si fermano a 0,3 m.
Ortofoto: vero = ortofoto + (1,2; -0,5), rimisurato sui tetti e sul muro del torrente. Muri di cinta e fili dei fronti: rilievo regionale (data-src/dbt/divisori.json, manufatti.json), controllato sulle foto.
In via Casarino le foto danno larghezze totali piu' piccole della carta (7,5-7,9 contro 8,9-10): fanno fede carta e ortofoto, le distanze delle foto sono riportate in proporzione."""
import math
import numpy as np
R3, R4, R17, C10, AS, CEM, LA, PO, CIO = 3, 4, 17, 10, 11, 9, 0, 5, 7   # mattoncini rossi, piastrelle rosse rigate, asfalto rosso, mattoncini ocra, asfalto di marciapiede, cemento, lastre grigie, porfido, ciottoli
D1, D3 = [1.0, 1.0], [3.0, 3.0]
def dash(o, s0, s1, tr=D3): return (o, s0, s1, 'b', 12, tr)
def sasso(A, p):   # punto del mondo -> (s, o) sull'asse A
    A = np.array(A, float); p = np.array(p, float); T = 0; best = None
    for i, (a, b) in enumerate(zip(A, A[1:])):
        L = np.hypot(*(b - a)); u = (b - a) / L; t = (p - a) @ u; c = min(max(t, 0 if i else -1e3), L if i < len(A) - 2 else 1e3); d = np.hypot(*(p - a - u * c)); o = (p - a) @ np.array([-u[1], u[0]])
        if best is None or d < best[0] - 1e-9: best = (d, T + c, o)
        T += L
    return round(float(best[1]), 2), round(float(best[2]), 2)
def S(A, x, z): return sasso(A, (x, z))[0]
def filo(A, sg, P, d=0.): return sorted((s, round(sg * o + d, 2)) for s, o in (sasso(A, p) for p in P))   # punti del mondo -> filo [(s, o)] del lato sg (-1 sinistra, 1 destra)
def parallela(P, d):   # la spezzata P spostata di d a destra
    P = np.array(P, float); U = np.diff(P, axis=0); U /= np.hypot(*U.T)[:, None]; N = np.c_[-U[:, 1], U[:, 0]]; Q = [P[0] + N[0] * d]
    for a, b, p in zip(N, N[1:], P[1:]): m = a + b; m /= np.hypot(*m); Q.append(p + m * d / (m @ b))
    return [tuple(round(float(v), 2) for v in q) for q in Q + [P[-1] + N[-1] * d]]
def allunga(P, a=0., b=0.):   # spezzata allungata di a in testa e di b in coda
    P = np.array(P, float); u, w = P[0] - P[1], P[-1] - P[-2]; P[0] = P[0] + u / np.hypot(*u) * a; P[-1] = P[-1] + w / np.hypot(*w) * b; return [tuple(round(float(v), 2) for v in p) for p in P]

# muro del Sansobbia, dal corso alla ferrovia
FIUME = [(-319.0, 911.1), (-351.6, 836.2), (-365.6, 805.8), (-423.1, 679.7), (-452.6, 614.9), (-481.1, 552.5), (-506.9, 495.4), (-525.8, 426.7)]
CAS = allunga(parallela(FIUME[:5] + [(-463.2, 591.7)], 4.3), 1.5)   # via Casarino dal corso alla rotatoria: riga di mezzo, a 4,3 m dal muro
sc = lambda z: float(np.interp(-z, [-p[1] for p in CAS], [S(CAS, *p) for p in CAS]))   # s alla quota z
CAN = [(-465.8, 570.2), (-475.2, 554.6), (-480.9, 542.3), (-503.0, 493.6), (-505.5, 468.0), (-504.5, 440.0), (-503.2, 421.8), (-503.4, 404.6)]   # dalla rotatoria al viadotto
sn = lambda z: float(np.interp(-z, [-p[1] for p in CAN], [S(CAN, *p) for p in CAN]))
MAR = [(-501.5, 462.6), (-477.0, 460.5), (-446.5, 457.6), (-400.5, 452.4)]; sm = lambda x: S(MAR, x, float(np.interp(x, [p[0] for p in MAR], [p[1] for p in MAR])))
VIC = [(-401.5, 451.0), (-377.0, 448.6), (-366.0, 446.6), (-359.5, 445.8)]
NM = [(-499.2, 458.8), (-477.0, 457.4), (-446.5, 454.5), (-377.0, 446.6), (-359.7, 443.3)]   # muro a monte di via Mariconi
FER = [(-487.5, 513.3), (-484.3, 512.3), (-394.5, 484.8), (-383.6, 481.5)]; sf = lambda x: S(FER, x, float(np.interp(x, [p[0] for p in FER], [p[1] for p in FER])))
F11 = [(-400.55, 451.0), (-393.0, 487.2)]; s1 = lambda z: S(F11, float(np.interp(z, [451, 487.2], [-400.55, -393.0])), z)
LEV = [(-338.4, 537.35), (-362.0, 544.7), (-436.0, 572.1), (-447.0, 575.4)]; sl = lambda x: S(LEV, x, float(np.interp(-x, [-p[0] for p in LEV], [p[1] for p in LEV])))
TRI = [(-368.5, 546.6), (-374.3, 543.2), (-378.0, 539.9), (-381.5, 538.8), (-386.0, 540.6), (-391.0, 542.9), (-436.0, 559.6), (-444.0, 562.6), (-451.0, 566.0), (-457.0, 570.2)]; st = lambda x: S(TRI, x, float(np.interp(-x, [-p[0] for p in TRI], [p[1] for p in TRI])))
PS = parallela([(-458.3, 564.2), (-475.4, 520.7)], -4.3); PS = allunga(PS, 3.5, 5)      # parallela davanti a 16890, senso unico verso monte
PN = parallela([(-484.8, 496.1), (-489.6, 480.5)], -4.5); PN = allunga(PN, 14, 16)      # parallela davanti a 16888, senso unico verso monte
LA1 = allunga(parallela([(-480.9, 469.7), (-471.5, 500.4)], -7.0), 9, 5); LB = allunga(parallela([(-466.2, 517.0), (-449.0, 560.6)], -7.0), 9, 2)   # stradine fra i palazzi, da monte a mare
LC = allunga(parallela([(-456.7, 463.2), (-447.9, 492.7)], -7.9), 4.5, 6); LD = allunga(parallela([(-443.0, 508.1), (-426.3, 551.5)], -4.9), 8, 6)
GER = allunga([(-331.0, 605.8), (-421.5, 647.0), (-428.5, 650.2)], 1.0)
CO = [(-283.83, 904.42), (-317.8, 917.4)]; MAT = [(-395.86, 949.02), (-486.7, 985.8)]; FAR = [(-482.6, 930.0), (-470.2, 973.4), (-469.0, 977.6)]
sz = lambda A: (lambda z: float(np.interp(z, *zip(*sorted((p[1], S(A, *p)) for p in A)))))
za, zb, zc, zd, zs, zn, zf = (sz(A) for A in (LA1, LB, LC, LD, PS, PN, FAR))
P88 = [(-480.9, 469.7), (-490.8, 472.7), (-481.4, 503.4), (-471.5, 500.4)]; P87 = [(-459.4, 496.1), (-447.9, 492.7), (-456.7, 463.2), (-468.2, 466.7)]; P89 = [(-454.1, 512.4), (-437.4, 555.7), (-426.3, 551.5), (-443.0, 508.1)]
P90 = [(-458.3, 564.2), (-449.0, 560.6), (-466.2, 517.0), (-475.4, 520.7)]; P72 = [(-442.7, 463.0), (-436.5, 484.2), (-402.4, 476.0), (-406.0, 458.8), (-432.1, 460.0)]   # palazzi fra via Mariconi e via Trieste (229074_168.., 17200)
def spigoli(P, w, quali=None):   # il marciapiede che gira attorno agli spigoli del palazzo P
    P = np.array(P, float); c = P.mean(0); E = []
    for i in quali if quali is not None else range(len(P)):
        N = []
        for a, b in ((P[i - 1], P[i]), (P[i], P[(i + 1) % len(P)])): u = (b - a) / np.hypot(*(b - a)); n = np.array([-u[1], u[0]]); N.append(n if n @ (a - c) > 0 else -n)
        E.append([tuple(float(v) for v in P[i] + d * w) for d in (0 * N[0], N[0], N[0] + N[1], N[1])])
    return E
ap = .04   # dove il marciapiede non c'e' il cordolo sta appena oltre il fronte
EST = [(-316.6, 894.7), (-323.9, 877.8), (-325.9, 874.1), (-341.7, 836.0), (-346.7, 824.9), (-369.4, 771.6), (-378.4, 750.5), (-389.5, 726.5), (-400.4, 705.3), (-409.4, 685.7), (-415.0, 673.5), (-420.7, 660.8), (-423.0, 655.7)]   # fronti a levante di via Casarino

VIE = [
 # corso Ferrari fra l'ultima casa e il ponte: finita la sosta il marciapiede a mare torna in fila con quello del ponte
 dict(n='ov_corso', asse=CO, fs=[(0, 5.86), (1.4, 5.86), (3, 6.2), (36.3, 6.2)], fd=[(0, 7.4), *filo(CO, 1, [(-287.0, 897.9), (-298.2, 902.2), (-305.3, 905.0)])], cs=[(0, 5.92), (1.4, 5.92), (2.8, 4.2), (36.36, 4.2)], cd=[(0, 4.1), (36.36, 4.2)], ms=R4, md=C10,
  righe=[dash(0, 1.5, 24), (0, 24, 36, 'b', 12, 0), (3.6, .2, 20, 'b', 12, 0), (-3.75, 3, 36, 'b', 12, 0)]),
 # via Casarino dal corso alla rotatoria: due sensi, a ponente il muro del torrente senza marciapiede, a levante striscia pedonale con gli archetti
 dict(n='ov_cas', asse=CAS,
  fs=[(sc(909.5), 4.3), (sc(601), 4.3), (sc(593), 4.3)], cs=[(0, 4.34), (sc(601), 4.34), (sc(600), 3.5), (S(CAS, *CAS[-1]), 3.0)],
  fd=filo(CAS, 1, EST) + [(sc(642.8), 5.3), (sc(635), 5.2), *filo(CAS, 1, [(-437.6, 624.8), (-446.1, 607.8), (-453.6, 591.9)])],
  cd=[(0, 5.0), (sc(902), 4.9), (sc(896), 3.9), (sc(840), 3.4), (sc(836), 3.4), (sc(835), 5.0), (sc(826), 5.0), (sc(825), 3.4), (sc(674), 3.4), (sc(672.8), 5.95), (sc(655), 6.1), (sc(643.5), 5.6), (sc(638.6), 5.5), (sc(637.4), 3.6), (sc(622), 3.6), (sc(621), 4.9), (sc(605), 4.8), (sc(602), 4.5), (sc(596), 4.7), (S(CAS, *CAS[-1]), 5.0)],
  ms=R3, md=[(0, sc(874), LA), (sc(874), 400, AS)],
  sosta=[('s', 'linea', sc(780.5), sc(759), 'b', dict(prof=2.1, senza='tutto')), ('s', 'linea', sc(730.5), sc(694), 'b', dict(prof=2.1, senza='tutto'))],
  righe=[(-3.0, sc(903), sc(782), 'b', 12, 0), (-3.0, sc(757), sc(732), 'b', 12, 0), (-3.0, sc(692), sc(603), 'b', 12, 0), (3.0, sc(893), sc(838), 'b', 12, 0), (3.0, sc(823), sc(675), 'b', 12, 0), (3.0, sc(641), sc(622), 'b', 12, 0),
         (0, sc(650), sc(625), 'b', 12, 0), dash(0, sc(625), sc(604), D1), dash(2.9, sc(620), sc(600), D1), (0, sc(604), sc(594), 'b', 12, 0), (0, sc(906), sc(893), 'b', 12, 0)],
  strisce=[(sc(904.3), 3.5, dict(o0=-.3, o1=4.7))]),
 # dalla rotatoria al viadotto: muro del torrente a sinistra, aiuole a destra
 dict(n='ov_cas_n', asse=CAN,
  fs=[(sn(566), 5.0), *filo(CAN, -1, FIUME[5:7]), *filo(CAN, -1, [(-514.2, 469.0), (-518.6, 453.0), (-523.0, 437.0)]), (sn(424.5), 21.0), (sn(420.2), 21.0), (sn(420), 4.1), (sn(405), 4.1)],
  cs=[(0, 2.6), (sn(560), 2.9), (sn(552), 3.4), (sn(546), 3.4), (sn(545), 4.06), *[(s, o + ap) for s, o in filo(CAN, -1, [(-506.9, 495.4), (-514.2, 469.0), (-518.6, 453.0), (-523.0, 437.0)])], (sn(424.5), 21.04), (sn(420.2), 21.04), (sn(420), 3.4), (sn(405), 3.4)],
  fd=[(sn(562), 3.0), (sn(552), 4.0), (sn(545), 4.46), (sn(524), 4.46), (sn(506), 5.2), (sn(495), 5.2), (sn(480), 3.8), (sn(471), 3.4), (sn(459), 5.9), (sn(445), 5.7), (sn(427), 5.6), (sn(421), 5.6), (sn(405), 5.4)],
  cd=[(0, 2.4), (sn(562), 3.04), (sn(552), 4.04), (sn(545), 4.5), (sn(524), 4.5), (sn(506), 5.24), (sn(495), 5.24), (sn(480), 3.84), (sn(471), 3.44), (sn(459), 5.94), (sn(445), 5.74), (sn(427), 5.64), (sn(420.6), 5.64), (sn(419.8), 3.7), (sn(405), 3.7)],
  ms=[(0, sn(500), R3), (sn(500), 400, AS)], md=AS,
  sosta=[('d', 'linea', sn(547), sn(526.4), 'b', dict(prof=1.9, verso=-1))],
  righe=[(0, sn(567.5), sn(521), 'b', 12, 0), (-3.2, sn(544), sn(478), 'b', 12, 0), (2.75, sn(561), sn(549), 'b', 12, 0), (-3.4, sn(466), sn(441), 'b', 12, 0)],
  denti=[(sn(568.2), -2.4, -.2, -1)]),
 # contro il muro del torrente: posti a spina (piu' a monte lo spiazzo dei camper, senza posti)
 dict(n='ov_fiume', solo=1, asse=[(-508.7, 461.4), (-508.2, 441.0)], cs=[(0, 4.6), (21, 4.6)], cd=[(0, 0), (21, 0)], sosta=[('s', 'spina', .3, 20.2, 'b', dict(prof=4.5, ang=70, verso=-1))]),
 dict(n='ov_par_s', asse=PS, fs=[(zs(560), 2.7), (zs(523), 2.7)], fd=filo(PS, 1, [P90[0], P90[3]]), cs=[(0, 2.74), (S(PS, *PS[-1]), 2.74)], cd=[(0, 2.7), (S(PS, *PS[-1]), 2.7)], ms=R3, md=R3,
  sosta=[('d', 'linea', zs(558), zs(526), 'b', dict(prof=2.0))], righe=[(-2.55, zs(560), zs(526), 'b', 12, 0)], stop=[(zs(521.5), -.4, 1)]),
 dict(n='ov_par_n', asse=PN, fs=[(zn(504), 2.7), (zn(472), 2.7)], fd=filo(PN, 1, [(-481.4, 503.4), (-483.7, 495.8)]) + [(zn(495), 4.5), (zn(481), 4.5), (zn(479.6), 5.5), (zn(473), 5.5)], cs=[(0, 2.74), (S(PN, *PN[-1]), 2.74)], cd=[(0, 2.9), (S(PN, *PN[-1]), 2.9)], ms=R3, md=R3,
  sosta=[('d', 'linea', zn(503.5), zn(476), 'b', dict(prof=2.0))], stop=[(zn(470.5), -.3, 1)]),
 # via Mariconi dal torrente al parcheggio: a monte cordolo di cemento con la rete, a mare i palazzi
 dict(n='ov_mar', asse=MAR, fs=filo(MAR, -1, NM[:3] + [(-400.5, 449.27)]), cs=filo(MAR, -1, NM[:3] + [(-400.5, 449.27)], ap),
  fd=[*filo(MAR, 1, P88[:2]), (sm(-477), 3.4), (sm(-469.3), 3.4), *filo(MAR, 1, P87[2:]), (sm(-455.8), 3.4), (sm(-444), 3.4), *filo(MAR, 1, [P72[0], P72[4]]), (sm(-430.8), 13.6), (sm(-417), 12.6), (sm(-416.6), 8.0), (sm(-409.0), 5.6)],
  cd=[(0, 3.4), (sm(-492.8), 3.4), (sm(-492.4), 8.3), (sm(-478.8), 8.3), (sm(-478.4), 3.44), (sm(-443.4), 3.44), (sm(-442.7), 3.0), (sm(-432.3), 3.0), (sm(-431.6), 10.6), (sm(-416.8), 10.6), (sm(-416.2), .9), (sm(-405.6), .9), (sm(-404.6), 2.2), (S(MAR, *MAR[-1]), 2.2)], ms=AS, md=R3,
  sosta=[('d', 'spina', sm(-491.6), sm(-479.2), 'b', dict(prof=4.2, ang=72)), ('d', 'pettine', sm(-430.8), sm(-417.6), 'b', dict(prof=4.8, passo=2.6))],
  righe=[(-2.85, 2, sm(-403), 'b', 12, 0), dash(3.0, sm(-431), sm(-417.4), D1)], strisce=[(sm(-494.7), 3.6, dict(o0=2.4, o1=4.6, scivoli=0))]),
 dict(n='ov_vicolo', asse=VIC, fs=filo(VIC, -1, [(-396, 448.76), *NM[3:]]), cs=[(0, 2.0), *filo(VIC, -1, [(-396, 448.76), *NM[3:]], ap)], fd=filo(VIC, 1, [(-393.0, 451.8), (-378.0, 450.9), (-367.4, 450.2)]), cd=[(0, 2.0), *filo(VIC, 1, [(-393.0, 451.8), (-378.0, 450.9), (-367.4, 450.2)], ap), (43, 3.5)], ms=AS, md=AS),
 # parcheggio in fondo: la fila contro il muro bianco a mare segue quella di no_fondo
 dict(n='ov_piaz', asse=[(-345.95, 467.58), (-359.4, 471.7)], fs=[(0, 6.7), (14, 6.7)], fd=[(0, 3.0), (14, 3.0)], cs=[(0, 5.25), (14, 5.25)], cd=[(0, 3.04), (14, 3.04)], ms=R3, md=AS, sosta=[('s', 'linea', .2, 11.2, 'b', dict(prof=2.05))]),
 dict(n='ov_p_o', solo=1, asse=[(-360.9, 451.2), (-357.8, 469.6)], cs=[(0, 0), (19, 0)], cd=[(0, 4.9), (19, 4.9)], sosta=[('d', 'pettine', 0, 18.6, 'b', dict(prof=4.9, passo=2.35))]),
 dict(n='ov_p_c', solo=1, asse=[(-356.4, 446.8), (-353.1, 462.6)], cs=[(0, 4.6), (17, 4.6)], cd=[(0, 0), (17, 0)], sosta=[('s', 'pettine', 0, 16.1, 'b', dict(prof=4.6, passo=2.3))], righe=[(-4.6, 0, 16.1, 'b', 12, 0)]),
 dict(n='ov_p_e', solo=1, asse=[(-349.2, 438.4), (-342.3, 462.8)], cs=[(0, 4.7), (26, 4.7)], cd=[(0, 0), (26, 0)], sosta=[('s', 'pettine', 0, 25.3, 'b', dict(prof=4.7, passo=2.35))]),
 dict(n='ov_p_n', solo=1, asse=[(-358.2, 438.2), (-350.8, 436.6)], cs=[(0, 4.8), (8, 4.8)], cd=[(0, 0), (8, 0)], sosta=[('s', 'pettine', 0, 7.2, 'b', dict(prof=4.8))]),
 # via Ferraria: due sensi fra i palazzi, posti a pettine dai due lati
 dict(n='ov_ferr', asse=FER,
  fs=[*filo(FER, -1, P88[2:]), (sf(-468.4), 5.5), (sf(-462.4), 5.5), *filo(FER, -1, P87[:2]), (sf(-444.6), 5.5), (sf(-440.6), 5.5), *filo(FER, -1, [(-436.5, 484.2), (-422.7, 480.6), (-421.2, 481.8), (-402.4, 476.0)])],
  cs=[(0, 5.5), (sf(-480.4), 5.5), (sf(-479.4), 6.2), (sf(-469.4), 6.2), (sf(-468.6), 5.54), (sf(-439.9), 5.54), (sf(-439), 10.5), (sf(-425.6), 10.5), (sf(-424.8), 9.0), (sf(-397.4), 9.0), (sf(-396.6), 5.0), (S(FER, *FER[-1]), 4.0)],
  fd=[*filo(FER, 1, P90[2:]), (sf(-468.7), 7.94), (sf(-462.2), 7.94), (sf(-461), 6.4), (sf(-457.0), 6.4), *filo(FER, 1, [P89[0], P89[3]]), (sf(-445.0), 6.4), (sf(-437.4), 6.4), (sf(-437.2), 8.0), (sf(-386), 8.2)],
  cd=[(0, 7.9), (sf(-461.9), 7.9), (sf(-461), 6.44), (sf(-437.8), 6.44), (sf(-437), 6.0), (S(FER, *FER[-1]), 6.0)], ms=R3, md=R3,
  sosta=[('s', 'pettine', sf(-478.6), sf(-469.6), 'b', dict(prof=4.4)), ('d', 'pettine', sf(-478.2), sf(-466.1), 'b', dict(prof=4.6)), ('d', 'pettine', sf(-464.9), sf(-462.3), 'g', dict(prof=4.6, passo=2.7, occ=.4)),
         ('s', 'pettine', sf(-435.8), sf(-426.0), 'b', dict(prof=4.7)), ('s', 'pettine', sf(-424.2), sf(-406), 'b', dict(prof=4.6)), ('d', 'pettine', sf(-436), sf(-390.6), 'b', dict(prof=4.7))],
  strisce=[(sf(-480.6), 1.7, dict(o0=5.2, o1=7.6))]),
 # rami di via Ferraria verso via Mariconi e via Trieste
 dict(n='ov_f_est', asse=F11, fs=filo(F11, -1, [(-396.8, 453.7), (-394.7, 467.2), (-388.6, 473.4), (-383.5, 481.1)]), cs=[(0, 3.6), *filo(F11, -1, [(-396.8, 453.7), (-394.7, 467.2)], ap), (s1(470.4), 4.9), (s1(472.4), 7.0), (s1(486.5), 7.0)],
  fd=[(s1(461), 6.75), (s1(477.2), 6.75)], cd=[(0, 4.3), (s1(486.5), 4.3)], ms=AS, md=R3, sosta=[('d', 'linea', s1(460.6), s1(470.8), 'b', dict(prof=2.0)), ('s', 'pettine', s1(473.6), s1(483.4), 'b', dict(prof=4.6))], frecce=[('freccia', s1(457), .8, 1)]),
 dict(n='ov_l_a', asse=LA1, fs=filo(LA1, -1, [P87[3], P87[0]]), fd=filo(LA1, 1, [P88[0], P88[3]]), cs=[(0, 4.4), (S(LA1, *LA1[-1]), 4.4)], cd=[(0, 4.6), (S(LA1, *LA1[-1]), 4.6)], ms=R3, md=R3,
  sosta=[('d', 'pettine', za(474.4), za(498), 'b', dict(prof=4.8, passo=2.4))]),
 dict(n='ov_l_b', asse=LB, fs=filo(LB, -1, P89[:2]), fd=filo(LB, 1, P90[1:3]), cs=[(0, 4.4), (S(LB, *LB[-1]), 4.4)], cd=[(0, 4.6), (S(LB, *LB[-1]), 4.6)], ms=R3, md=R3,
  sosta=[('d', 'pettine', zb(521.4), zb(556), 'b', dict(prof=4.8, passo=2.4))]),
 dict(n='ov_l_c', asse=LC, fs=filo(LC, -1, P72[:2]), fd=filo(LC, 1, P87[1:3]), cs=[(0, 3.8), (S(LC, *LC[-1]), 3.8)], cd=[(0, 6.2), (S(LC, *LC[-1]), 6.2)], ms=R3, md=R3,
  sosta=[('d', 'pettine', zc(468.2), zc(484.4), 'b', dict(prof=4.6, passo=2.4)), ('d', 'moto', zc(486), zc(491.4), 'b', dict(prof=2.0)), ('s', 'linea', zc(464), zc(480), 'b', dict(prof=2.0))], strisce=[(zc(462.6), 2.4)]),
 dict(n='ov_l_d', asse=LD, fs=[(zd(505.4), 3.9), (zd(547.4), 3.9)], fd=filo(LD, 1, P89[2:]), cs=[(0, 1.75), (S(LD, *LD[-1]), 1.75)], cd=[(0, 3.4), (S(LD, *LD[-1]), 3.4)], ms=R3, md=R3, sosta=[('d', 'linea', zd(515), zd(549), 'b', dict(prof=2.0))]),   # stimata nelle larghezze
 # via dei Levantino: due sensi, marciapiede di mattoni a mare, aiuola a monte
 dict(n='ov_lev', asse=LEV, fs=[(0, 5.6), (sl(-348.6), 6.2), (sl(-349), 3.1), (sl(-356), 3.1), (sl(-356.4), 5.0), (sl(-380), 5.0), (sl(-436), 5.0)], fd=[(0, 9.0), (sl(-356), 8.4), (sl(-356.2), 3.2), (sl(-444), 3.2)],
  cs=[(0, 3.15), (sl(-447), 3.0)], cd=[(0, 5.6), (sl(-353.6), 5.6), (sl(-355), 3.24), (sl(-447), 3.24)], ms=R3, md=R3, sosta=[('d', 'linea', 1.2, 12.4, 'b', dict(prof=2.4, tratto=D1))],
  righe=[(-2.75, 0, sl(-435), 'b', 12, 0), dash(0, 2, sl(-357)), (0, sl(-363.6), sl(-396), 'b', 12, 0), dash(0, sl(-396), sl(-424)), (0, sl(-424), sl(-435.6), 'b', 12, 0), (2.9, sl(-377), sl(-436), 'b', 12, 0)], strisce=[(sl(-360.2), 3.2), (sl(-438.8), 3.6)]),
 # via Trieste: senso unico verso la rotatoria, posti a spina contro l'aiuola di via dei Levantino
 dict(n='ov_trieste', asse=TRI, fs=[(st(-386), 6.1), (st(-435.5), 6.1)], fd=[*filo(TRI, 1, [(-391.0, 538.3), (-418.7, 548.9)]), (st(-421), 1.6), (st(-424), 1.6), *filo(TRI, 1, P89[1:3]), (st(-439.6), 1.4), (st(-446.6), 1.4), *filo(TRI, 1, P90[:2])],
  cs=[(0, 2.0), (st(-383.6), 1.9), (st(-384.4), 6.0), (st(-436.4), 6.0), (st(-437.4), 1.6), (S(TRI, *TRI[-1]), 1.5)], cd=[(0, 1.7), (st(-418), 1.9), (st(-420), 1.4), (S(TRI, *TRI[-1]), 1.4)], ms=R3, md=R3,
  sosta=[('s', 'spina', st(-386), st(-435), 'b', dict(prof=3.95, ang=58, passo=2.8))], strisce=[(st(-444), 4.0)]),
 # stimata: via dei Gervasio dal muro grigio della F.A.C. a via Casarino
 dict(n='ov_gervasio', asse=GER, fs=[(0, 3.9), (S(GER, -418, 649.7), 3.9)], fd=[(0, 3.6), (S(GER, -412, 640), 3.6)], cs=[(0, 3.94), (S(GER, *GER[-1]), 3.94)], cd=[(0, 2.1), (S(GER, *GER[-1]), 2.1)], ms=AS, md=R3,
  sosta=[('s', 'linea', 20, 82, 'b', dict(prof=2.0, senza='tutto', occ=.65))], righe=[(1.75, .5, 90, 'b', 12, 0)]),
 # oltre il ponte, Albissola Marina: viale Matteotti fino all'incrocio e la testa di viale Faraggiana
 dict(n='ov_matt', asse=MAT, fs=[(0, 6.2), (1.5, 6.2), (3, 6.9), (98, 8.2)], fd=[(0, 6.2), (72.4, 5.95), (72.6, 3.6), (84.8, 3.6), (85, 5.9), (98, 5.9)], cs=[(0, 4.2), (30, 4.4), (56, 5.5), (98, 5.5)], cd=[(0, 4.2), (70, 3.45), (85, 3.6), (98, 4.0)], ms=PO, md=C10,
  righe=[(0, .3, 6, 'b', 12, 0), dash(0, 8, 38), (0, 38, 62, 'b', 12, 0), (-2.9, 42, 62, 'b', 12, 0), (3.0, .3, 62, 'b', 12, 0), (-3.9, .3, 38, 'b', 12, 0), (-2.4, 84, 98, 'b', 12, 0)], strisce=[(66, 3.6)]),
 dict(n='ov_fara', asse=FAR, fs=[(0, 7.1), (zf(966), 5.2)], fd=[(0, 6.1), (zf(971), 5.3)], cs=[(0, 3.75), (zf(971), 3.0), (S(FAR, *FAR[-1]), 3.0)], cd=[(0, 3.75), (zf(971), 3.0), (S(FAR, *FAR[-1]), 3.0)], ms=C10, md=C10,
  righe=[(0, 0, zf(959.4), 'b', 12, 0), (0, zf(964), zf(973), 'b', 12, 0), (-3.3, 0, zf(958), 'b', 12, 0)], strisce=[(zf(961.7), 2.9)], stop=[(zf(969.5), 1.5, 1)]),
]

def ALTRO(V):
    co, ca, n, ps, pn, m, vi, fe, f1, la, lb, lc, ld, lv, tr, ge, ma, fa = (V['ov_' + k] for k in ('corso', 'cas', 'cas_n', 'par_s', 'par_n', 'mar', 'vicolo', 'ferr', 'f_est', 'l_a', 'l_b', 'l_c', 'l_d', 'lev', 'trieste', 'gervasio', 'matt', 'fara')); fo = V['no_fondo']
    pt = lambda w, *z: [tuple(float(q) for q in w.p(*a)) for a in z]; q = lambda w, a, b, c, d: pt(w, (a, c), (b, c), (b, d), (a, d)); bordo = lambda w, a, z, o, k=8: pt(w, *((a + (z - a) * i / k, o) for i in range(k + 1)))
    alb = lambda x, z, sp='latifoglia', h=7.: ['albero', float(x), float(z), 0, dict(sp=sp, h=h)]; ogg = lambda t, w, s, o, **k: [t, *map(float, w.p(s, o)), math.atan2(*w.dir(s)), k]
    def rallenta(w, s, o0, o1, ve):   # rallentatori ottici: cinque bande di traverso su una corsia sola, sempre piu' larghe nel verso di marcia
        return [('b', cm, 0, pt(w, (s + ve * d, o0), (s + ve * d, o1))) for cm, d in ((20, 0), (30, 1.05), (50, 2.15), (70, 3.3), (95, 4.6))]
    # rotatoria: disco rosso con l'anello chiaro, cordoli letti sull'ortofoto
    GIRO = [(-470.9, 565.4), (-468.4, 571.2), (-467.3, 577.0), (-465.5, 583.0), (-462.6, 590.0), (-460.9, 595.0), (-452.6, 594.0), (-455.2, 588.0), (-453.2, 583.8), (-450.0, 580.0), (-446.0, 577.9), (-441.5, 576.4), (-441.5, 570.9), (-447.0, 571.0), (-451.6, 569.6), (-453.4, 567.6), (-457.6, 567.5), (-461.6, 564.6), (-464.6, 560.5)]
    disco = lambda r, k=28: [(-457.9 + r * math.cos(2 * math.pi * i / k), 576.6 + r * math.sin(2 * math.pi * i / k)) for i in range(k)]
    PONENTE = [(-481.1, 552.5), (-463.2, 591.7), (-460.2, 598.3), (-456, 596), (-462, 580), (-470, 560)]   # marciapiede di mattoni fra la strada e il muro
    CURVA = [(-436, 579.4), (-455.0, 588.5), (-453.6, 591.9), (-455, 592), (-457, 588), (-452, 580), (-440, 574)]   # e quello di levante, con l'aiuola davanti alla casa col muretto bianco
    # aiuole fra la strada del torrente e le due parallele
    AS0 = bordo(n, sn(525), sn(545), 4.62) + pt(n, (sn(552), 4.15), (sn(557.5), 3.55)); AS1 = bordo(ps, zs(560.5), zs(524.4), -2.86, 4)
    AN0 = bordo(n, sn(505.4), sn(495), 5.36, 3) + pt(n, (sn(480), 3.96), (sn(473.4), 3.6)); AN1 = bordo(pn, zn(473.6), zn(504.6), -2.86, 4)
    AIU_S = AS0 + AS1; AIU_N = AN0 + AN1
    LETTO = bordo(lv, sl(-383), sl(-434.6), 3.4, 6) + bordo(lv, sl(-434.6), sl(-383), 5.0, 6)   # aiuola fra via dei Levantino e i posti di via Trieste
    PUNTA_E = pt(lv, (sl(-376.8), 3.2), (sl(-385), 3.2), (sl(-385), 6)) + pt(tr, (st(-384.6), 2.2), (st(-381.5), 1.9), (st(-378), 1.9)); PUNTA_O = pt(lv, (sl(-435.2), 3.2), (sl(-441.8), 3.2)) + [(-441.5, 565.2), (-437.6, 562.4), (-435.6, 563.2)]
    TRIANG = [(-452.0, 569.3), (-447, 571.0), (-441.5, 570.9), (-441.5, 564.6), (-445.5, 565.0), (-450.2, 567.2)]
    PIAZZ = [(-380.0, 534.1), (-366.1, 528.7), (-360.2, 530.6), (-357.8, 536.6), (-356.0, 541.6), (-362, 543), (-368, 544), (-372, 542.6), (-376, 540), (-380, 537.8), (-386, 538.4), (-391, 541), (-392, 538.7)]   # piazzetta di mattoni all'imbocco di via Trieste
    BORDO_LEV = pt(lv, (sl(-376), -4.9), (sl(-436), -4.9), (sl(-436), -7.6)) + [(-434.5, 578.7), (-433.6, 580.8), (-426.2, 577.6), (-374.4, 554.9)]
    # parcheggio in fondo a via Mariconi
    PARK = [(-360.2, 443.4), (-362.4, 433.2), (-358.6, 431.4), (-350, 431.2), (-344.7, 437.0), (-338.6, 457.6), *pt(fo, (32, 3.2), (39, 3.2), (39, -5.2)), (-356.9, 476.2), (-363.6, 474.4), (-367.1, 450.4), (-366.4, 444.6)]
    RAMPA = [(-416.0, 461.0), (-416.6, 456.4), (-413.0, 454.7), (-409.4, 454.5), (-406.2, 455.4), (-404.0, 457.4), (-403.2, 460.4), (-405.6, 460.6), (-406.0, 458.8)]
    FONDO_F = [(-400.6, 478), (-392.6, 473.4), (-388.9, 473.6), (-383.7, 481.2), (-381.8, 487.6), (-396, 492)]
    SPONDA = [(-507.2, 494.4), (-525.6, 427.0), (-524.8, 425.4), (-509.4, 421.4), (-503, 421.6), (-503, 494)]   # spiazzo d'asfalto fra la strada e il muro del torrente
    CANTO = [*pt(co, (17.5, 3.6), (22.5, 4.15)), (-310.6, 906.2), (-312.2, 902.6), (-316, 900), (-318, 912)]   # imbocco largo di via Casarino
    CAFFE = [(-316.6, 894.7), (-309.3, 898.4), (-306.7, 901.0), (-305.3, 905.0), (-306, 911), (-316, 908), (-320, 893)]
    CORT = [(-414.9, 467.1), (-428.7, 471.2), (-432.1, 460.0), (-415.9, 461.0)]
    CROCE = [*pt(ma, (71, 3), (86, 3)), (-478.0, 976.4), (-474.6, 970.6), (-467.6, 967.6), (-464.6, 970.6)]; CROCE_M = [(-462.8, 969.7), (-466.1, 967.0), (-476.3, 970.9), (-478.4, 976.0), *pt(ma, (86, 4.0), (72, 3))]
    ex = lambda s, o, w=lv: tuple(map(float, w.p(s, o)))
    archi = [ogg('archetto', ca, s, 3.62) for a, z in ((866, 838.4), (823.4, 775), (636, 623)) for s in np.arange(sc(a), sc(z), 2.1)]
    return dict(
     dominio=[GIRO, PONENTE, CURVA, AIU_S, AIU_N, PUNTA_E, PUNTA_O, TRIANG, PIAZZ, BORDO_LEV, PARK, RAMPA, FONDO_F, SPONDA, CANTO, CAFFE, CORT, CROCE, CROCE_M, LETTO, [(-441, 575), (-434, 573.5), (-433.6, 580.8), (-438, 580.3)], [(-458.3, 564.2), (-461.5, 557), (-463.2, 560.5), (-461.5, 564.6), (-457.6, 567.4), (-452, 566), (-449, 560.6)], [(-471, 962), (-466.0, 966.9), (-462.8, 969.7), (-464, 972), (-469.5, 968)], *(c for P in (P88, P87, P89, P90) for c in spigoli(P, 2.2)), *spigoli(P72, 2.2, (0, 1, 2, 4)), bordo(tr, st(-385), st(-436), -5.8, 5) + bordo(lv, sl(-436), sl(-385), 3.2, 5)],
     carreggiata=[GIRO, PARK, FONDO_F, SPONDA, CANTO, CROCE],
     filo_strada=[(R17, bordo(n, sn(458.4), sn(421), 5.6, 6) + bordo(n, sn(421), sn(458.4), 3.7, 6)), (R17, q(m, 1.6, 8.6, -3.1, -2.3)), (AS, disco(2.35))],
     aiuole=[('prato', 14, AIU_S), ('prato', 14, AIU_N), ('terra', 14, LETTO), ('prato', 14, [(-441.2, 569.9), (-435.6, 568.2), (-435.9, 564.0), (-437.7, 563.2), (-438.8, 566)]), ('prato', 14, [(-451.2, 569.0), (-447, 570.6), (-443.6, 570.5), (-444.2, 566.2), (-449.8, 567.6)]),
             ('terra', 14, [(-379.0, 532.9), (-367.0, 529.4), (-365.5, 531.0), (-371.0, 533.4)]), ('terra', 14, [(-377.4, 536.6), (-371.2, 535.4), (-365.3, 539.8), (-367.0, 541.8), (-371.0, 541.2), (-374.6, 538.8)]),
             ('prato', 14, [ex(sl(x), -o) for x, o in ((-385, 5.15), (-423.4, 5.15), (-423.4, 8.1), (-400, 7.3), (-385, 6.0))]), ('prato', 14, [ex(sl(x), -o) for x, o in ((-427.6, 5.2), (-433.4, 5.2), (-433.4, 8.1), (-427.6, 8.1))]),
             ('prato', 14, [(-438.2, 578.8), (-445.4, 580.6), (-449.4, 583.4), (-452.4, 587.0), (-437, 579.7)]), ('prato', 14, q(ld, zd(507), zd(547), -3.85, -1.95)), ('terra', 14, pt(fe, (sf(-433), 8.05), (sf(-416), 8.05)) + [(-414.8, 499.6), (-433.8, 507.0)]),
             ('prato', 14, [(-388.4, 474.0), (-384.0, 480.9), (-386.6, 481.6), (-389.0, 474.6)]), ('prato', 14, pt(la, (za(471.4), 4.7), (za(474), 4.7), (za(474), .6), (za(471.4), 1.4))), ('prato', 14, q(la, za(498.4), za(500.4), .4, 4.7)), ('prato', 14, q(lb, zb(518.6), zb(520.8), .4, 4.7))],
     isole=[(R17, 10, disco(2.1)), (CEM, 60, RAMPA)],
     zebrature=[('b', 25, [(-357.6, 444.8), (-353.6, 444.0), (-352.0, 445.9), (-356.4, 446.7)], ((-357, 444), (-355, 447))), ('b', 25, [(-353.1, 462.8), (-348.6, 461.9), (-348.1, 464.2), (-350.0, 465.9), (-352.3, 465.2)], ((-353, 462), (-350, 466))),
                ('g', 25, q(fe, sf(-466.0), sf(-465.0), 3.3, 7.8), (fe.p(sf(-466), 3), fe.p(sf(-465), 4.2))), ('b', 40, [(-448.8, 573.2), (-448.8, 575.6), (-442.2, 574.2)], ((-449, 573), (-448, 575))), ('b', 30, [(-499.0, 473.0), (-501.9, 472.2), (-500.0, 467.0)], ((-501, 467), (-499, 469)))],
     muri=[('muretto', 1.5, FIUME[:7]), ('muretto', 1.5, FIUME[6:]),
           ('muretto+ringhiera', 1.6, [(-309.8, 868.0), (-325.9, 874.1), (-341.7, 836.0), (-326.4, 831.0)]), ('muretto', 1.2, [(-317.1, 818.7), (-338.8, 827.0), (-346.7, 824.9)]), ('muretto', 2.2, [(-346.7, 824.9), (-369.0, 772.4)]), ('muretto', 2.2, [(-373.4, 762.6), (-376.1, 755.6), (-378.4, 750.5)]),
           ('cancello', 2.6, [(-420.5, 661.0), (-415.1, 673.2)]), ('cancello', 2.0, [(-429.6, 643.2), (-431.2, 639.2)]), ('cancello', 2.0, [(-497.7, 420.8), (-497.9, 426.4)]), ('muretto', 2.0, [(-507.6, 405.0), (-507.4, 420.0)]), ('muretto', 2.3, [(-431.2, 639.2), (-437.5, 625.2)]), ('muretto+ringhiera', 2.2, [(-453.9, 591.2), (-455.0, 588.5), (-434.5, 578.7)]),
           ('muretto+ringhiera', 1.8, [(-498.9, 446), (-499.3, 458.7), (-477.0, 457.4)]), ('muretto+ringhiera', 2.3, [(-477.0, 457.4), (-446.5, 454.5), (-377.0, 446.6), (-359.7, 443.3), (-364.3, 421.7)]),
           ('muretto+siepe', 1.8, [(-393.0, 451.6), (-396.8, 453.7), (-394.7, 467.2), (-388.6, 473.4), (-383.5, 481.1)]), ('siepe', 2.0, [(-381.3, 489.8), (-394.2, 493.5)]), ('ringhiera', 1.8, [(-382.9, 483.4), (-381.3, 489.8)]),
           ('muretto', 1.3, [(-344.6, 473.9), (-359.2, 478.0), (-363.2, 476.7)]), ('muretto+siepe', 1.6, [(-367.2, 450.3), (-363.4, 475.6)]), ('ringhiera', 1.0, RAMPA[1:7]),
           ('siepe', 2.0, [(-414.6, 499.6), (-434.0, 507.1), (-418.7, 548.9), (-403.4, 543.0)]), ('siepe', 2.0, [(-399.4, 541.5), (-366.1, 528.7)]), ('cancello', 2.0, [(-403.2, 542.9), (-399.6, 541.6)]),
           ('muretto+ringhiera', 1.2, pt(lv, (sl(-357), -5.1), (sl(-374.6), -5.1)) + [(-426.2, 577.6)]), ('muretto+ringhiera', 1.6, [(-338.9, 598.9), (-381.2, 615.7)]), ('siepe', 1.4, bordo(ge, 12, 60, 3.75, 4)),
           ('muretto', .8, pt(co, (3, -6.35), (36.3, -6.35))), ('muretto+ringhiera', 1.7, pt(ma, (10, -7.1), (24, -7.3))), ('muretto+siepe', 1.6, [(-402.0, 944.8), (-419.5, 952.1)]), ('muretto+ringhiera', 1.6, [(-423.5, 953.7), (-430.7, 956.7)]), ('muretto+siepe', 1.8, [(-436.7, 959.1), (-462.8, 969.7), (-466.1, 967.0), (-475.3, 930.0)]), ('muretto+ringhiera', 1.6, [(-476.6, 970.6), (-488.8, 930.4)])],
     righe=[('b', 50, 0, [(-317.3, 912.3), (-312.8, 910.3)]), ('b', 80, 0, pt(fa, (zf(974.8), .1), (zf(974.8), 2.9))), ('b', 12, 0, disco(2.35) + disco(2.35)[:1]), ('b', 30, 0, [(-448.9, 571.2), (-448.9, 573.4)]), ('b', 40, 0, pt(ps, (zs(519.6), -2.4), (zs(519.6), 2.4))), ('b', 40, 0, pt(pn, (zn(468.8), -2.4), (zn(468.8), 2.4)))]
           + rallenta(ca, sc(645.4), .3, 2.8, 1) + rallenta(ca, sc(613.4), .3, 2.8, 1) + rallenta(n, sn(548.6), -3.1, -.3, -1) + rallenta(n, sn(516.6), -3.3, -.4, -1) + rallenta(lv, sl(-383.2), .3, 2.7, 1) + rallenta(lv, sl(-418.6), .3, 2.7, 1)
           + [('b', 45, 0, pt(n, (s, -4.8), (s, -3.3))) for s in np.arange(sn(440), sn(422), .95)],   # scaletta pedonale lungo la strada, dal viadotto al parcheggio
     segni=[['PED', *map(float, n.p(sn(z), 4.65)), 3.1, 1.0, 1.7] for z in (426, 438, 450)],
     oggetti=archi + [ogg('lampione', ca, s, -4.22) for s in np.arange(sc(890) + 2.7, sc(606), 27)] + [ogg('lampione', n, sn(z), 5.4) for z in (532, 551)] + [ogg('lampione', lv, sl(x), 4.1) for x in (-391, -409, -428)]
             + [alb(-496, 485.8, 'pino', 13), alb(-490.6, 503.4, 'cipresso', 8), alb(-498.6, 478, 'arbusto', 1.6)] + [alb(*n.p(sn(z), 5.6), 'platano', 11) for z in (537.5, 547.5)] + [alb(*n.p(sn(z), 5.5), 'palma', 3.2) for z in (528.4, 532.6, 542.6)] + [alb(-471.6, 552.6, 'latifoglia', 6)]
             + [alb(*lv.p(sl(x), 4.2), sp, h) for x, sp, h in ((-389, 'latifoglia', 4.5), (-394, 'arbusto', 1.2), (-399, 'latifoglia', 4.5), (-404, 'arbusto', 1.2), (-409.5, 'latifoglia', 4.5), (-415, 'arbusto', 1.2), (-420, 'latifoglia', 4.5), (-426, 'arbusto', 1.2), (-431, 'latifoglia', 4.5))]
             + [alb(-430.4, 576.8, 'leccio', 7), alb(-437.4, 565.6, 'latifoglia', 5), alb(-447.2, 568.6, 'arbusto', 1.3), alb(-368.4, 540.2, 'arbusto', 1.3), alb(-372, 537.4, 'arbusto', 1.3), alb(-372.6, 531.6, 'arbusto', 1.3)] + [alb(*lv.p(sl(x), -6.3), 'arbusto', 1.5) for x in (-391.7, -400, -408, -416.3)]
             + [alb(*la.p(za(472.7), 2.8), 'leccio', 4), alb(*la.p(za(499.4), 2.4), 'olivo', 3), alb(*lb.p(zb(519.7), 2.4), 'latifoglia', 4)] + [alb(*ld.p(zd(z), -2.9), 'latifoglia', h) for z, h in ((512, 6), (521, 7), (531, 6), (541, 7))]
             + [alb(-396.4, 742, 'platano', 14)] + [alb(x, z, sp, h) for x, z, sp, h in ((-458.3, 435.1, 'latifoglia', 7), (-440, 451.4, 'olivo', 5), (-428, 450, 'olivo', 5), (-416, 448.4, 'leccio', 7), (-404, 447, 'olivo', 5), (-391, 445.4, 'leccio', 7), (-519.2, 447.4, 'latifoglia', 9), (-520.9, 441.0, 'latifoglia', 9), (-350.6, 430.0, 'latifoglia', 8), (-357.4, 430.6, 'latifoglia', 8), (-346.2, 432.6, 'latifoglia', 7))]
             + [alb(*ma.p(s, -9.2), sp, h) for s, sp, h in ((26, 'leccio', 8), (44, 'palma', 7), (52, 'leccio', 8), (60, 'palma', 7))]
             + [ogg('cassonetti', m, sm(-465), 4.6), ogg('cassonetti', n, sn(550.2), 5.0), ['cassonetti', -422.7, 652.9, math.atan2(-.35, -.94), {}], ogg('panca', lv, sl(-428.6), -4.6)] + [ogg('paletto', co, s, 4.5) for s in np.arange(4, 20, 2.)] + [['paletto', x, z, 0, {}] for x, z in ((-312.0, 901.8), (-311.0, 904.0), (-310.0, 906.2), (-308.4, 906.7), (-475.0, 969.2), (-475.6, 971.6), (-466.8, 968.4), (-465.4, 970.0))],
     pulisci=[q(ge, 0, 92, 3.5, 7), q(ma, 2, 60, -10.5, -6.2), q(ma, 2, 60, 5.9, 8)])
