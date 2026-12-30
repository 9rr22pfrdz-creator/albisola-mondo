#!/usr/bin/env python3
"""Auto ferme al posto sbagliato (gt84): controlla_sosta.py [tutte]
Nessuna auto in sosta sta in mezzo alla strada: o e' dentro un posto disegnato, o e' accostata a un cordolo. Segnala anche chi si sovrappone a un'altra auto e le file scritte senza posti (per le corsie c'e' corsie.py --controlla). Le doppie file viste nelle foto sono di quel giorno: non si copiano."""
import math, os, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
QUI = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(QUI, '..', '..'); sys.path[:0] = [os.path.join(ROOT, 'tools'), QUI]
import vie_zona
from vie_aiuto import nuovo
from vie_dritte import Via, sosta
def sagoma(x, z, a, L=4.1, B=1.7):
    u, n = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a)); return Polygon([(x + u[0] * p * L / 2 + n[0] * q * B / 2, z + u[1] * p * L / 2 + n[1] * q * B / 2) for p, q in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
def chi():   # auto e posti di ogni fila scritta
    E = []
    for d in vie_zona.VIE:
        v = Via(d)
        for e in d.get('sosta', []):
            A = []; sosta(v, (*e[:5], {**(e[5] if len(e) > 5 else {}), 'occ': 2}), [], A, []); E += [(a, d['n'], e) for a in A]
    return E
def main():
    Q = nuovo(); auto = [a for a in Q.auto if a[4] < 10]; S = [sagoma(*a[:3]) for a in auto]; T = STRtree(S); F = chi(); P = STRtree([Point(a[0], a[1]) for a, _, _ in F]); K = unary_union([g for k, v in Q.p.items() if k[0] in 'MAI' for g in v]).buffer(0)
    male = 0
    for i, (a, s) in enumerate(zip(auto, S)):
        c = Point(a[0], a[1]); w = [F[j] for j in P.query(c.buffer(.6))]; nome, e = (w[0][1], w[0][2]) if w else ('ricalco', None); o = e[5] if e and len(e) > 5 else {}; dk = K.distance(s); m = []
        if (o.get('senza') == 'tutto' or not e) and dk > .7: m.append('fuori dai posti, a %.1f m dal cordolo' % dk)
        for j in T.query(s):
            if j > i and s.intersection(S[j]).area > .3: m.append('sopra un\'altra auto (%.1f, %.1f)' % tuple(auto[j][:2]))
        if m: male += 1; print('(%.1f, %.1f)' % (a[0], a[1]), nome, e[:4] if e else '', '; '.join(m))
    for d in vie_zona.VIE:
        for e in d.get('sosta', []):
            if len(e) > 5 and e[5].get('senza') == 'tutto' and e[5].get('occ', .8) > 0 and e[1] != 'moto' and 'tutte' in sys.argv: print('fila senza posti', d['n'], e)
    print('auto ferme', len(auto), 'da sistemare', male); return male
if __name__ == '__main__': sys.exit(1 if main() else 0)
