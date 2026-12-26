"""Limiti di velocità della rete (data/net.json) dove il dato manca o si contraddice (gt72). Chi non ha il limite sulla mappa aperta
prende quello del genere di strada (tools/net_export.py, _speed), che però guarda un tratto alla volta: un ponte o un argine senza case in mezzo
alla città diventava «fuori» (70), e la stessa strada fra due paesi cambiava limite a metà. Qui, via per via, solo sulle strade principali:
 - i ritagli di pochi metri fra due tratti con lo stesso limite prendono quello;
 - una strada fuori dai paesi tiene lo stesso limite per tutto il pezzo che sta fuori: il più alto fra quelli segnati (almeno 700 m);
 - un pezzo «fuori» corto, chiuso fra due pezzi in paese, è paese: 50 (le superstrade no).
Tocca solo il limite di ogni tratto: nodi, ordine e forma restano quelli. Da sola: python3 tools/limiti.py [--scrivi]"""
import collections, json, math, os, sys

URB, RB, LINK, EXIT = 128, 1, 32, 2
CORTO, LUNGO, RITAGLIO = 600, 700, 60


def _lung(e):
    p = e[9]
    return sum(math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]) for i in range(3, len(p), 3))


def limiti(net):
    E, N = net['edges'], net['nodes']
    main = [i for i, e in enumerate(E) if 7 <= e[3] <= 8 and not e[7] & LINK]
    svelte = {e[2] for e in E if e[3] == 9 and e[2]}   # vie che altrove sono superstrada
    al = collections.defaultdict(list)
    for i in main: al[E[i][0]].append(i); al[E[i][1]].append(i)
    fuori = lambda i: not E[i][7] & URB
    prima = {i: E[i][6] for i in main}

    def corse(buono):   # pezzi contigui della stessa via
        visti = set()
        for i in main:
            if i in visti or not buono(i): continue
            st, run = [i], []
            while st:
                k = st.pop()
                if k in visti: continue
                visti.add(k); run.append(k)
                for n in E[k][:2]: st += [q for q in al[n] if q not in visti and buono(q) and E[q][2] == E[k][2]]
            capi = [q for k in run for n in E[k][:2] for q in al[n] if q not in run]
            yield run, sum(_lung(E[k]) for k in run), capi, any(N[n][3] & EXIT for k in run for n in E[k][:2])

    rit = set()
    for run, L, capi, _ in list(corse(lambda i: not fuori(i))):   # ritagli «in paese» in mezzo a una strada fuori
        v = {E[q][2] == E[run[0]][2] and fuori(q) for q in capi}
        if L < RITAGLIO and v == {True}: rit.update(run)
    buono = lambda i: fuori(i) or i in rit
    for run, L, capi, uscita in list(corse(buono)):
        if E[run[0]][2] in svelte: continue
        if L >= LUNGO:
            v = max(E[k][6] for k in run)
            for k in run:
                if E[k][6] >= 50: E[k][6] = v   # un 30 o un 40 è scritto apposta: resta
        elif L < CORTO and not uscita and capi:
            for k in run: E[k][6] = min(E[k][6], 50)
    # ultimo: un ritaglio in capo a una strada fuori (gli ultimi metri prima dell'incrocio) non cambia limite da solo
    for k in main:
        if _lung(E[k]) < 15 and not E[k][7] & RB:
            v = {E[q][6] for n in E[k][:2] for q in al[n] if q != k and E[q][2] == E[k][2]}
            if len(v) == 1: E[k][6] = v.pop()
    return [(i, prima[i], E[i][6]) for i in main if E[i][6] != prima[i]]


if __name__ == '__main__':
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'net.json'); net = json.load(open(p))
    C = limiti(net); T = collections.defaultdict(float)
    for i, a, b in C: T[(net['names'][net['edges'][i][2]] or '-', a, b)] += _lung(net['edges'][i])
    for (n, a, b), L in sorted(T.items(), key=lambda q: -q[1]): print('%-50s %d -> %d  %5.0f m' % (n, a, b, L))
    print(len(C), 'tratti cambiati')
    if '--scrivi' in sys.argv: json.dump(net, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
