# Scocca `giardinetta`: la vecchia berlina di famiglia col tetto lungo e il portellone quasi dritto. Porte, cofano e ruote sono quelli della scocca `vecchia` (tools/forme/vecchia.py), quattro centimetri più avanti;
# il terzo finestrino, il portellone e i fanali in piedi sono suoi, e il muso è quello della serie prima: un faro solo per lato, coricato, lamelle lucide e paraurti cromati. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES).
import os, runpy
from auto_tinte import *
U = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vecchia.py')); B = U['TRATTI']['vecchia']; CROMO, GOMMA = U['CROMO'], U['GOMMA']
AV = .04   # quanto il muso sta più avanti di quello della berlina
def avanti(p, d=AV): return (p[0], p[1] + d, *p[2:]) if p[0] == 'f' else (p[0], p[1], p[2] + d, *p[3:]) if p[0] == 't' else p   # un punto dei tratti spostato lungo l'auto
fila = lambda L, d=AV: [avanti(p, d) for p in L]
curva = lambda L, d=AV: [(z + d, *r) for z, *r in L]
SHAPES = {
    'giardinetta': dict(L=4.26, W=.81, hh=.84, hb=.93, hr=1.42, dA=1.17, dB=1.66, eC=.32, eD=.10, yD=.94, fa=.70, ra=1.08, wr=.29, y0=.2, tw=.84, nose=.1, tail=.08, bz=-.01, zf=.84, zd=-.89),
}
TRATTI = {
    'giardinetta': variante(B,
        base=dict(y0=.20, hr=1.42),
        cintura=[(-2.13, .926), (-1.2, .924), (-.4, .920), (.24, .912), (.84, .900), (2.13, .80)],
        pianta=[(-2.13, .955), (-1.6, .988), (-1.0, 1.0), (1.04, 1.0), (1.54, .992), (1.84, .978), (2.13, .955)],
        pianta_alta=[(-2.13, .955), (-1.4, .985), (-.6, .996), (.04, 1.0), (.54, .992), (.94, .975)],
        tetto=[(.95, .69), (1.17, .885), (1.32, 1.038), (1.50, 1.220), (1.605, 1.320), (1.665, 1.364), (1.74, 1.390), (1.92, 1.406), (2.3, 1.418), (2.8, 1.420), (3.3, 1.415), (3.7, 1.407), (3.94, 1.399), (4.26, 1.385)],
        coda=[(.17, .165), (.21, .132), (.26, .116), (.34, .100), (.42, .086), (.50, .073), (.60, .063), (.75, .058), (.86, .064), (.92, .080), (1.05, .134), (1.20, .200), (1.36, .276), (1.46, .330), (1.6, .41)],
        smusso=[(-2.13, .026), (-1.2, .030), (-.9, .032), (.04, .034), (.44, .034), (.89, .026), (1.24, .024), (2.13, .026)], spigolo_coda=None,
        piega=dict(z=[(-2.09, .862), (-1.0, .868), (.04, .862), (.84, .840), (1.24, .814), (1.64, .784), (2.04, .740)], forte=.017, da=-2.30, a=2.07),
        cofano_filo=dict(fitto=.0015, sopra=1, d=curva(B['cofano_filo']['d']), punti=fila(B['cofano_filo']['punti']), punta=B['cofano_filo']['punta'] + AV, angolo=avanti(B['cofano_filo']['angolo'])),
        montante=[(-2.13, .050), (-1.6, .050), (0, .048), (.29, .042), (.99, .042)],
        fari=[dict(q=[('d', .462, .722, .030), ('d', .676, .722, .022), ('d', .676, .600, .022), ('d', .462, .600, .030)], fondo='cromo', lontano=(240, 240, 234), giu=.024, bombato=.006, cornice=dict(larga=.008, sporge=.005, col=CROMO), pezzi=[dict(t='rigato', n=13, dentro=.004, bordo=(242, 242, 238), col=(255, 252, 242))]),
            dict(q=[('d', .690, .718, .012), ('f', 2.015, .712, .012), ('f', 2.015, .604, .012), ('d', .690, .604, .012)], fondo='ambra', lontano=(200, 106, 26), giu=.008, bombato=.004, cornice=dict(larga=.005, sporge=.003, col=CROMO), pezzi=[])],
        dorso=None, coperchio=None, viste=None, tetto_fine=-1.735,
        portellone=[('r', .590, 1.372), ('r', .626, 1.18), ('r', .650, .95)], portellone_giu=[('r', .650, .86), ('r', .642, .70, .02), ('r', .636, .585, .025), ('r', 0, .583)],
        fanale_giunto=2, coda_giunto=141, coda_fuga=(.004, -.425), coda_paraurti=[('r', .636, .585), ('r', .73, .575)],
        fanali=[dict(q=[('r', .664, y1, .010), ('r', .754, y1, .012), ('r', .754, y0, .012), ('r', .664, y0, .010)], pezzo=0, lontano=(200, 30, 28), col=(120, 9, 15), sporge=.010, strisce=S) for y0, y1, S in (
            (.768, .905, [dict(q=[('r', .672, .897, .006), ('r', .746, .897, .006), ('r', .746, .776, .006), ('r', .672, .776, .006)], col=(210, 26, 32))]),
            (.632, .752, [dict(q=[('r', .672, .744, .006), ('r', .746, .744, .006), ('r', .746, .690, .006), ('r', .672, .690, .006)], col=(208, 98, 20), pm=20), dict(q=[('r', .672, .682, .006), ('r', .746, .682, .006), ('r', .746, .640, .006), ('r', .672, .640, .006)], col=(222, 218, 214), pm=0)]))],
        lunotto=[('r', 0, 1.352), ('r', .545, 1.342, .035), ('r', .612, .985, .04), ('r', 0, .972)],
        vetri=dict(sopra=[(-2.0, .054), (-.8, .050), (.04, .046), (.94, .040)], chiude=(-1.895, -1.735), divisori=[(.560, .016), (-.935, .060, 1)]),
        porta=dict(cima=0),
        paraurti=[dict(dove='muso', y=.475, alto=.105, sporge=.060, fino=1.775, col=CROMO, fascia=(.034, GOMMA, .006), rostri=dict(x=.40, largo=.052, alto=.150, sporge=.022, col=CROMO, gomma=GOMMA)),
            dict(dove='coda', y=.475, alto=.105, sporge=.060, fino=-1.60, col=CROMO, fascia=(.034, GOMMA, .006), rostri=dict(x=.40, largo=.052, alto=.150, sporge=.022, col=CROMO, gomma=GOMMA))],
        muso_ap=[
            dict(q=[('d', 0, .727), ('d', .448, .727, .010), ('d', .448, .595, .010), ('d', 0, .595)], col=CROMO, giu=-.004, vicina=1),
            dict(q=[('d', 0, .720), ('d', .441, .720, .006), ('d', .441, .602, .006), ('d', 0, .602)], col=NERO, giu=.020, ombra=.3, lontana=1, stecche=[(.6215 + .0197 * i, .0075) for i in range(5)], scol=(172, 175, 179)),
            B['muso_ap'][3],
        ],
        coda_ap=[dict(q=[('r', 0, .938), ('r', .632, .938, .004), ('r', .632, .924, .004), ('r', 0, .924)], col=CROMO, giu=-.004, solo='fuga')],
        targa_post=dict(y=.700, tasca=[('r', 0, .780), ('r', .300, .780, .010), ('r', .300, .635, .010), ('r', 0, .635)], giu=.008, listello=(.120, .812, .012, NERO)),
        fianco_ap=[{**a, 'q': fila(a['q'])} for a in B['fianco_ap']] + [dict(q=[('f', a, .537, .003), ('f', b, .537, .003), ('f', b, .527, .003), ('f', a, .527, .003)], col=CROMO, giu=-.012, solo='minuti') for a, b in ((-.612, -.043), (.023, .807))], specchio=dict(p=(.900, .985, .630)),
        tergilunotto=dict(y=.995, su=.03, l=.40), portellone_fuga=1, scarico=[dict(x=-.42, y=.235, z=.080, r=.020, giu=.25)], sportellino=(-1.62, .700, .060),
        interni=dict(sedile=(74, 66, 58), bordi=(58, 52, 46), pannello=(70, 62, 54), inserto=(88, 78, 68), bracciolo=(44, 40, 36)),
        ruota='coppa_vecchia', lontana=dict(piatta=True, vano=1, tol=.038)),
}
CERCHI = {
    'coppa_vecchia': dict(n=8, lati=16, mozzo=.70, dentro=.12, fuori=.16, tappo=.42, col=(172, 175, 179), lato=(60, 61, 64), bordo=(184, 187, 191), piatta=True, misure=dict(r=.29, larg=.17, quota=.62)),   # coppa piatta lucida con otto feritoie
}
