# Scocca `station`: la berlina di tutti con la coda lunga. Due volumi, tetto disteso, terzo finestrino lungo che finisce a punta verso l'alto, barre chiare sul tetto, lunotto coricato: non è un furgone.
# Muso, porte e segno del fianco sono quelli della scocca `berlina` (tools/forme/berlina.py), sette centimetri più avanti. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
import os, runpy
from auto_tinte import *
U = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'berlina.py')); B = U['TRATTI']['berlina']
AV = .07   # quanto il muso sta più avanti di quello della berlina
def avanti(p, d=AV): return (p[0], p[1] + d, *p[2:]) if p[0] == 'f' else (p[0], p[1], p[2] + d, *p[3:]) if p[0] == 't' else p   # un punto dei tratti spostato lungo l'auto
fila = lambda L, d=AV: [avanti(p, d) for p in L]
curva = lambda L, d=AV: [(z + d, *r) for z, *r in L]
SHAPES = {
    'station': dict(L=4.74, W=.905, hr=1.475, hh=.82, hb=.97, fa=.88, yD=1.01, eD=.16, wr=.322, y0=.16, tw=.72, rails=True, nose=.2, tail=.16, ra=1.14, dA=1.16, dB=2.14, eC=.61, bz=-.01, zf=1.09, zd=-1.02),
}
CERCHI = {
    'dieci_station': dict(n=10, lati=16, mozzo=.27, dentro=.105, fuori=.170, tappo=.15, cava=.016, col=(192, 195, 199), lato=(58, 60, 64), bordo=(198, 201, 205), misure=dict(r=.322, larg=.22, quota=.69)),   # dieci razze sottili
}
TRATTI = {
    'station': variante(B,
        base=dict(y0=.16, hr=1.475),
        cintura=[(-2.37, 1.020), (-1.75, 1.000), (-1.10, .978), (-.35, .958), (.35, .943), (1.21, .922), (1.67, .868), (2.37, .76)],
        fianco=[(.11, .900), (.15, .935), (.20, .962), (.25, .975), (.31, .980), (.38, .981), (.48, .985), (.60, .992), (.70, .998), (.80, 1.0), (.86, .997), (.91, .985), (.96, .963), (1.02, .932), (1.2, .850), (1.35, .782), (1.46, .728), (1.65, .63)],
        pianta=[(-2.37, .925), (-1.9, .978), (-1.35, 1.0), (-.6, .994), (.2, .992), (1.07, .994), (1.52, .996), (1.87, .985), (2.37, .945)],
        pianta_alta=[(-2.37, .850), (-1.8, .915), (-1.3, .958), (-.6, .990), (0, 1.0), (.5, .990), (1.07, .957), (1.67, .915), (2.37, .84)],
        tetto=[(.95, .828), (1.16, .936), (1.4, 1.080), (1.66, 1.229), (1.90, 1.352), (2.10, 1.424), (2.30, 1.458), (2.55, 1.472), (2.85, 1.476), (3.2, 1.471), (3.55, 1.461), (3.85, 1.448), (4.11, 1.432), (4.4, 1.41), (4.74, 1.37)],
        coda=[(.10, .13), (.15, .078), (.20, .044), (.28, .016), (.38, .003), (.50, 0), (.60, .004), (.68, .012), (.76, .024), (.84, .042), (.91, .068), (.97, .108), (1.03, .166), (1.10, .238), (1.20, .342), (1.30, .447), (1.40, .552), (1.5, .657)],
        coda_piega=dict(y=.540, alto=.014, fondo=.024), coda_curva=(.105, 2.6), coda_angolo=[(.2, .12), (.6, .12), (.95, .12), (1.1, .10), (1.4, .10)],
        smusso=[(-2.37, .060), (-1.3, .068), (0, .066), (.45, .055), (.97, .050), (1.22, .058), (1.67, .062), (2.07, .050), (2.37, .022)], spigolo_coda=None,
        piega=dict(z=[(-1.05, .400), (-.35, .378), (.37, .362), (1.27, .350)], da=-1.23, a=1.49),
        spigoli=[dict(z=[(-2.3, .912), (-1.7, .902), (-1.23, .892), (-.45, .866), (.36, .842), (1.07, .825), (1.49, .818), (1.82, .804), (2.07, .790)], forte=.015, su=.075, giu=.050, da=-2.24, a=2.09, sfuma=.20)],
        cofano_filo=dict(d=curva(B['cofano_filo']['d']), punti=fila(B['cofano_filo']['punti']), punta=B['cofano_filo']['punta'] + AV, angolo=avanti(B['cofano_filo']['angolo'])),
        montante=[(-2.3, .080), (0, .076), (.32, .054), (1.07, .054)],
        muso_ap=[{**a, 'q': fila(a['q'])} for a in B['muso_ap']],
        # cubetti in fila su fondo grigio, la riga di luce sotto; la freccia sta nella riga e di giorno non si vede
        fari=[dict(q=fila(U['FARO']), fondo='fumo', giu=.034, pezzi=[
            dict(t='cubi', linea=[('d', .478, .688), ('d', .700, .698)], n=5, lato=(.032, .042), base=NERO, lontana=1),
            dict(t='guida', lungo=(('d', .440, .625), ('f', 2.03, .738), ('d', .60, .630)), dentro=.011, largo=.013)])],
        dorso=None, coperchio=None, viste=None, coda_fuga=(.24, -.03), tetto_fine=-1.75,
        portellone=[('r', .600, 1.348), ('r', .668, 1.15, .1), ('r', .692, 1.045)], portellone_giu=[('r', .618, .705, .05), ('r', .596, .590, .05), ('r', .40, .572, .10), ('r', 0, .568)],
        # fanali alti che girano sul fianco, con la C coricata della casa ripresa sul portellone
        fanale=[('r', .650, .806, .02), ('r', .74, .800, .05), ('f', -2.17, .806, .04), ('f', -1.985, .962, .015), ('f', -2.09, 1.052, .04)], fanale_giunto=2, coda_giunto=124,
        fanale_dentro=dict(col=(100, 8, 13), anelli=(), strisce=[
            dict(lungo=(('r', .668, .81), ('r', .745, 1.052)), da=.012, a=.036, col=(232, 30, 36)),
            dict(q=[('r', .704, .872, .004), ('f', -2.150, .874, .01), ('f', -2.088, .926, .004), ('r', .716, .920, .004)], col=(204, 88, 18), pm=20)]),
        fanali=[dict(q=[('r', .640, .925, .010), ('r', .430, .900, .012), ('r', .446, .812, .015), ('r', .622, .806, .010)], sporge=.010, pezzo=8, col=(100, 8, 13), strisce=[
            dict(q=[('r', .630, .912, .004), ('r', .446, .889, .012), ('r', .459, .822, .012), ('r', .616, .817, .004), ('r', .618, .836, .004), ('r', .478, .840, .006), ('r', .470, .873, .006), ('r', .627, .893, .004)], col=(232, 30, 36)),
            dict(q=[('r', .612, .880, .004), ('r', .535, .871, .004), ('r', .537, .848, .004), ('r', .610, .850, .004)], col=(224, 220, 216), pm=0, solo='minuti')])],
        lunotto=[('r', 0, 1.352), ('r', .48, 1.347, .1), ('r', .566, 1.328, .03), ('r', .652, 1.072, .05), ('r', .50, 1.030, .2), ('r', 0, 1.018)],
        vetri=dict(sopra=[(-1.9, .120), (-1.70, .086), (-1.3, .056), (-.3, .048), (.27, .046), (.67, .049), (1.07, .049)], chiude=None, sul_dorso=None, coda=[(-1.80, .020), (-1.34, 0)], specchio=.87),
        coda_ap=[*B['coda_ap'][:3]], targa_post=dict(y=.690, tasca=[('r', 0, .768), ('r', .288, .766, .02), ('r', .304, .618, .02), ('r', 0, .616)], pm=1, col=BIANCO, listello=(.255, .752, .010, METALLO)),
        barre=dict(col=(176, 179, 183), alte=.040, larghe=.030, dentro=.045), antenna=dict(z=-1.42),
        tergilunotto=dict(y=1.048, su=.02, l=.40), sportellino=(-1.58, .825, .064),
        ruota='dieci_station', lontana=dict(tol=.042),
        ala=dict(x=.585, davanti=.10, lungo=.16, scende=.018, h=.028, sotto=1.342, stop=.17)),
}
T = TRATTI['station']; T['vetri'] = {a: b for a, b in T['vetri'].items() if b is not None}
