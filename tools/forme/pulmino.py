# Scocca `pulmino` (Mulo Combi): la stessa scatola del furgone (furgone.py: curve, porte, muso) coi vetri tutto attorno, il paraurti in tinta, un portellone solo e nove posti.
# La vetrata del fianco è una fascia continua a tre lastre; la scorrevole è disegnata come nel furgone. Misure uguali a js/vehicles.js (SHAPES), tratti descritti in tools/auto.py.
import os, runpy
from auto_tinte import *
B = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'furgone.py')); GREZZO = B['GREZZO']
SHAPES = {'pulmino': {**{k: v for k, v in B['SHAPES']['furgone'].items() if k != 'panel'}, 'eC': .10}}
P = SHAPES['pulmino']; F, H = P['L'] / 2, P['hr']; a = lambda d: round(F - d, 3); r = lambda e: round(e - F, 3); bz, zc = P['bz'], round(P['bz'] - 1.27, 3); T = B['tratti']({**P, 'panel': True})
TINTA = dict(pm=1, mpm=1, col=BIANCO, muro=BIANCO)   # dello stesso colore della carrozzeria
listello = lambda z1, z0: dict(q=[('f', z1, .500, .012), ('f', z0, .500, .012), ('f', z0, .570, .012), ('f', z1, .570, .012)], giu=-.010, vicina=1, **TINTA)
FILO = [('d', 0, .784), ('d', .34, .787), ('d', .52, .809), ('d', .70, .864), ('f', a(.25), .886), ('f', a(.42), .806), ('f', a(.62), .738)]
TRATTI = {
    'pulmino': variante({k: v for k, v in T.items() if k not in ('battenti',)},
        # il faro: vetro scuro, una lente sola con la sua ghiera che sporge, e l'angolo di fuori chiaro con la freccia; il trattino di luce sta staccato, sotto, nel paraurti
        fari=[{**T['fari'][0], 'fondo': 'nero', 'pezzi': [
            dict(t='zona', linea=[('d', .775, .86), ('d', .735, 1.10)], lato='fuori', fondo='chiara', giu=.016),
            dict(t='lente', p=(.640, .957), r=.050), dict(t='parabola', p=(.812, 1.022), r=.032)]}],
        muso_ap=[
            dict(q=[*FILO, *[(t, u, round(y + .007, 3)) for t, u, y, *_ in FILO[::-1]]], col=FUGA, giu=.004, vicina=1),   # la fuga fra paraurti e cofano, sul gradino
            dict(q=[('d', 0, .270), ('d', .60, .275, .04), ('d', .74, .330, .04), ('f', a(.42), .345, .04), ('f', a(.80), .330), ('f', a(.80), .10), ('d', 0, .14)], col=GREZZO, lontana=1),   # solo la bavetta è grezza
            dict(q=[('d', 0, .738), ('d', .40, .748, .03), ('d', .500, .772, .015), ('d', .455, .668, .02), ('d', .36, .636, .03), ('d', 0, .626)], col=NERO, giu=.030, ombra=.5, lontana=1, stecche=[(.664, .012), (.702, .012)], scol=(70, 72, 76)),   # la feritoia, qui più alta: da lontano è la bocca
            dict(q=[('d', 0, .425), ('d', .52, .425, .03), ('d', .585, .300, .04), ('d', 0, .290)], col=NERO, giu=.030, ombra=.8, lontana=1, stecche=[(.334, .013), (.378, .013)], scol=(62, 64, 68)),
            dict(q=[('d', .700, .560, .02), ('d', .862, .595, .02), ('d', .868, .480, .03), ('d', .735, .440, .03)], col=NERO, giu=.024, ombra=.6, vicina=1, fendi=(.800, .515, .036)),
            dict(q=[('d', .640, .742, .010), ('d', .820, .786, .010), ('d', .820, .764, .010), ('d', .640, .720, .010)], pm=2, col=(228, 239, 255), giu=.006, solo='fuga', muro=(90, 92, 96))],
        portellone_fuga=1, file_posti=(.90,), interni=dict(sedile=(104, 110, 120), bordi=(78, 83, 92)),
        lunotto=[('r', 0, H - .235), ('r', .58, H - .250, .10), ('r', .690, H - .280, .05), ('r', .730, 1.300, .05), ('r', .64, 1.255, .08), ('r', 0, 1.245)], tergilunotto=dict(y=1.275, su=.02, l=.42),
        coda_ap=[dict(q=[('r', 0, .330), ('r', .74, .335, .04), ('f', r(.10), .345), ('f', r(.80), .335), ('f', r(.80), .10), ('r', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('r', 0, .548), ('r', .74, .546, .02), ('r', .74, .520, .02), ('r', 0, .522)], col=GREZZO, giu=.004, solo='fuga'),   # la soglia zigrinata del paraurti
            dict(q=[('r', 0, 1.015), ('r', .31, 1.013, .02), ('r', .31, .972, .02), ('r', 0, .974)], col=NERO, giu=-.014, vicina=1),   # la maniglia lunga sopra la targa
            dict(q=[('r', 0, H - .150), ('r', .17, H - .152, .006), ('r', .17, H - .178, .006), ('r', 0, H - .176)], pm=3, col=(150, 12, 18), solo='fuga'),
            dict(q=[('r', .58, .450, .01), ('r', .74, .450, .01), ('r', .74, .408, .01), ('r', .58, .408, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1)],
        targa_post=dict(y=.850, tasca=[('r', 0, .950), ('r', .300, .948, .02), ('r', .318, .755, .02), ('r', 0, .752)], pm=1, col=BIANCO),
        fanale_dentro=dict(col=(120, 10, 15), sporge=.012, strisce=[
            dict(q=[('r', .842, 1.275, .01), ('f', r(.140), 1.270, .01), ('f', r(.176), 1.080, .01), ('r', .842, 1.080, .01)], col=(214, 26, 32)),
            dict(q=[('r', .842, 1.060, .01), ('f', r(.180), 1.060, .01), ('f', r(.166), .960, .01), ('r', .842, .960, .01)], col=(226, 222, 218), pm=0),
            dict(q=[('r', .842, .940, .01), ('f', r(.166), .940, .01), ('f', r(.150), .885, .01), ('r', .842, .885, .01)], col=(204, 88, 18), pm=20)]),
        vetri={**T['vetri'], 'divisori': [(zc, .085), (round((zc + r(.40)) / 2, 3), .055)]},
        fianco_ap=[q for q in T['fianco_ap'] if 'mpm' not in q and q.get('col') != GREZZO] + [listello(bz - .03, zc + .03), listello(zc - .03, r(P['ra'] + .47))],
        specchio={k: v for k, v in T['specchio'].items() if k != 'col'},
        guidata={**T['guidata'], 'passo': 1.6}, ruota='coppa_pulmino'),
}
CERCHI = {
    'coppa_pulmino': dict(n=6, lati=16, mozzo=.40, dentro=.34, fuori=.62, tappo=.20, pancia=.06, col=(172, 175, 179), lato=(58, 60, 64), bordo=(180, 183, 187), piatta=True, misure=dict(r=.345, larg=.215, quota=.57)),   # copricerchio a sei pale larghe
}
