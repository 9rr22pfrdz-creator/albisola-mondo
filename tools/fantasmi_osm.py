#!/usr/bin/env python3
"""Palazzi che non esistono: piante di OpenStreetMap senza altezza che la carta regionale non ha (gt87).
    python3 tools/fantasmi_osm.py [--togli]     si puo' rilanciare; dopo: negozi.mjs, lontano.py, mappa3d.py, mappa3d_luoghi.mjs, controlla.mjs
Il generatore dava a queste piante l'altezza dei vicini: un prato di via Papa Paolo Sesto era diventato un condominio di 18 m (segnalato dall'utente). Regola: nell'ortofoto,
dentro la pianta, si guarda quanta e' vegetazione (infrarosso e rosso); oltre il 95%, e senza facciata rilevata dalla strada, il palazzo non c'e'. Quelli su terra battuta e i
bassi scambiati per alti (serre, muri dei cimiteri, un serbatoio) sono stati decisi guardando i ritagli. In tools/fantasmi_osm.json: via = si toglie, basse = altezza vera e tipo, prima = com'erano."""
import json, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); F = os.path.join(ROOT, 'tools', 'fantasmi_osm.json'); T = os.path.join(ROOT, 'data', 't')
def orecchie(r):   # triangoli di un anello semplice
    P = [(r[i], r[i + 1]) for i in range(0, len(r), 2)]; A = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])); P = P if A > 0 else P[::-1]; o = []; c = lambda a, b, d: (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])
    while len(P) > 3:
        for i in range(len(P)):
            a, b, d = P[i - 1], P[i], P[(i + 1) % len(P)]
            if c(a, b, d) > 1e-6 and not any(c(a, b, q) >= 0 and c(b, d, q) >= 0 and c(d, a, q) >= 0 for q in P if q not in (a, b, d)): o.append((a, b, d)); P.pop(i); break
        else: P.pop(min(range(len(P)), key=lambda i: abs(c(P[i - 1], P[i], P[(i + 1) % len(P)]))))
    return o + [tuple(P)]
def main():
    D = json.load(open(F)); pr = D.get('prima') or {}; via, basse = set(D['via']), D['basse']; n = m = 0; nuovo = {}
    for f in sorted(os.listdir(T)):
        if not f.endswith('.json'): continue
        s = open(os.path.join(T, f)).read()
        if f not in pr and not any(i in s for i in (*via, *basse)): continue
        t = json.loads(s)
        for i, b in sorted(pr.get(f, []), key=lambda q: q[0]):   # rimette tutto com'era
            if i < len(t['b']) and t['b'][i]['id'] == b['id']: t['b'][i] = b
            else: t['b'].insert(i, b)
        if '--togli' not in sys.argv:
            R = []
            for i, b in enumerate(t['b']):
                if b['id'] in via: nuovo.setdefault(f, []).append([i, b]); n += 1; continue
                if b['id'] in basse:
                    nuovo.setdefault(f, []).append([i, b]); h, k = basse[b['id']]; b = {q: v for q, v in b.items() if q not in ('fa', 'sd', 'rv')}; y = b['y0'] + h; m += 1
                    b.update(y1=round(y, 2), k=k, fh=round(h, 2), rk=0, ed=[[5, 0, 0]] * (len(b['r']) // 2), rv=[round(v, 2) for q in orecchie(b['r']) for x, z in q for v in (x, y + .02, z, x - b['r'][0], z - b['r'][1])])   # x, y, z e trama in metri
                    if k == 'serra': b.update(c=0xe3e6e2, g=0xe3e6e2, rc=0xd3dad4, u=6)
                R.append(b)
            t['b'] = R
        json.dump(t, open(os.path.join(T, f), 'w'), separators=(',', ':'), ensure_ascii=False)
    D['prima'] = nuovo; json.dump(D, open(F, 'w'), separators=(',', ':'), ensure_ascii=False); print('tolti', n, 'abbassati', m)
if __name__ == '__main__': main()
