# fogli di misura di tutte le vie di una zona (gt85).
#   nel deposito:  python3 tools/rilievo360/sez_zona.py elenca     -> tools/rilievo360/assi.json   {zona: [[nome, via, [x,z, ...]], ...]}  (catene di tratti con lo stesso nome)
#   sul Mac, dalla cartella della zona:  ../ve/bin/python ../sez_zona.py ZONA K N     lancia sezione.py sulla parte K di N; un asse senza scatti non lascia fogli
import sys, os, json, re, math, subprocess
QUI = os.path.dirname(os.path.abspath(__file__))
if sys.argv[1] == 'elenca':
    N = json.load(open(QUI + '/../../data/net.json')); Z = json.load(open(QUI + '/zone.json')); Z = Z.get('zone', Z); GIA = json.load(open(QUI + '/../rilievo/zona.json')); G = GIA['rett']; O = {}
    def dentro(p, P):
        c = False
        for i in range(len(P)):
            (a, b), (d, e) = P[i], P[i - 1]
            if (b > p[1]) != (e > p[1]) and p[0] < (d - a) * (p[1] - b) / (e - b) + a: c = not c
        return c
    fatto = lambda x, z: any(a < x < c and b < z < d for a, b, c, d in G)
    for nome, P in Z.items():
        P = P.get('poly', P) if isinstance(P, dict) else P; T = {}
        for k, e in enumerate(N['edges']):
            q = [(e[9][i], e[9][i + 1]) for i in range(0, len(e[9]), 3)]; m = q[len(q) // 2] if len(q) > 2 else ((q[0][0] + q[-1][0]) / 2, (q[0][1] + q[-1][1]) / 2)
            if not dentro(m, P) or e[7] & 2 or fatto(*m) or sum(math.dist(a, b) for a, b in zip(q, q[1:])) < 6: continue
            T.setdefault(N['names'][e[2]] or 'senza', []).append([e[0], e[1], q])
        R = []
        for via, S in T.items():
            while S:   # catene: si allunga finche' un altro tratto della stessa via continua dritto
                a, b, q = S.pop(0); q = list(q)
                for giro in range(2):
                    while True:
                        best = None
                        for i, (c, d, r) in enumerate(S):
                            for f, g, w in ((c, d, r), (d, c, r[::-1])):
                                if f == b and len(q) > 1 and len(w) > 1:
                                    u = math.atan2(q[-1][1] - q[-2][1], q[-1][0] - q[-2][0]); v = math.atan2(w[1][1] - w[0][1], w[1][0] - w[0][0]); t = abs((u - v + math.pi) % (2 * math.pi) - math.pi)
                                    if t < 1.1 and (best is None or t < best[0]): best = (t, i, g, w)
                        if not best: break
                        q += best[3][1:]; b = best[2]; S.pop(best[1])
                    q.reverse(); a, b = b, a
                L = 0; pezzo = [q[0]]; n = 0; s = re.sub('[^a-z]', '', via.lower())[-9:]   # pezzi da non piu' di 220 m
                for x, y in zip(q, q[1:]):
                    pezzo.append(y); L += math.dist(x, y)
                    if L > 220: R.append([f'{s}{len(R)}', via, [round(v, 1) for p in pezzo for v in p]]); pezzo = [y]; L = 0
                if len(pezzo) > 1: R.append([f'{s}{len(R)}', via, [round(v, 1) for p in pezzo for v in p]])
        O[nome] = R; print(nome, len(R), 'assi', len(T), 'nomi', round(sum(math.dist(r[2][i:i + 2], r[2][i + 2:i + 4]) for r in R for i in range(0, len(r[2]) - 2, 2))), 'm')
    json.dump(O, open(QUI + '/assi.json', 'w'), ensure_ascii=False, separators=(',', ':'))
else:
    z, K, M = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    for n, via, q in json.load(open(QUI + '/assi.json'))[z][K::M]:
        p = subprocess.run([sys.executable, QUI + '/sezione.py', n, *['%s,%s' % (q[i], q[i + 1]) for i in range(0, len(q), 2)], '7'], capture_output=True, text=True); print(p.stdout.strip().split('\n')[-1] if p.returncode == 0 else n + ' ERRORE ' + p.stderr.strip()[-160:], via, flush=True)
