# Pezzi dei fari (gt66). Un faro si compone coi tratti: la voce `pezzi` in `faro_dentro` (il faro che tocca il cofano) o in una voce di `fari`
# (staccati dal cofano) dice che cosa c'è dentro, in ordine; il contorno resta quello di sempre (faro; q, curva, ovale, copie). Chi non ha `pezzi` resta com'era.
# Voci del faro:
#   fondo     'cromo' specchia, 'fumo' grigio che specchia poco, 'antracite' opaco, 'nero' lucido, 'tinta' il colore dell'auto; 'ambra' o 'chiara' per una freccia intera; o un colore suo, con muro (le pareti)
#   giu       quanto è profondo (.030; con lenti grandi o fari molto coricati .045)
#   taglio    (linea, lato): del contorno resta solo la parte 'su', 'giu', 'dentro' o 'fuori' della linea (tondo tagliato, mezzaluna)
#   cornice   dict(larga, sporge, col): un anello attorno, fuori dal contorno. filo: il filo chiaro subito dentro (None = non c'è). bordo=False: niente fessura nera
#   fume      0-1: quanto è scuro il vetro (scurisce tutto quello che non è luce). bombato: quanto è gonfio. vetro=False: senza vetro
#   pezzo     a chi resta attaccato: 0 la scocca (di norma), 6 il paraurti. lontano: il colore da lontano (senza: quello del fondo)
# I pezzi sono dict con t=nome. Punti: (x, y) visti da davanti o le solite forme ('d', x, y), ('f', z, y), ('t', x, z), con un raggio in più per lo spigolo.
#   lente     proiettore: ghiera e cupola scura, che di notte è un disco acceso netto. p, r (o rx, ry), quadro (2 tondo, 5 modulo quadro), ghiera colore (None = senza), sporge, avanti, sotto, lati (quanti spigoli ha nella guidata: di norma 20 il quadro, 16 o 12 il tondo)
#   parabola  conca che specchia con la lampada: stesse voci. perla: una goccia di luce, piena: p, r (o rx, ry)
#   guida     linea di luce sottile. linea=[punti], o lungo=(da, a[, passa per]) accanto al contorno, o arco=(x, y, r o (rx, ry), gradi da, a), o giro=True tutto attorno; largo (uno, o i valori lungo la linea); dentro: distanza dal contorno
#   cubi      cubetti o lame in fila su una linea: n, lato=(largo, alto), inclina (gradi), file (quante), passo fra le file; o barre=[(posizione, largo, alto)]; base: colore della striscia scura sotto
#   righe     riflettore a lamelle: n, gira (gradi; 0 in piedi, 90 coricate), dentro (distanza dal contorno), o su una parte: linea e lato
#   rigato    vetro rigato dei fari vecchi, chiaro in mezzo e più scuro ai bordi: n, gira, dentro
#   zona      una parte di faro con un altro fondo: linea e lato, o un contorno suo (q, curva, ovale); fondo, giu
#   palpebra  la parte sopra (o lato) la linea torna carrozzeria: col 'tinta' o un fondo, sporge
#   divisorio una fascia in tinta che attraversa il faro lungo la linea: largo, col
# luce, per guide, perle, cubi e lampade: 'led' bianco freddo, 'calda' lampadina, 'ambra' freccia arancio, 'chiara' freccia col vetro chiaro, 'spenta' solo plastica; o un colore.
# solo='minuti': il pezzo c'è solo sulla guidata; solo='fuga': anche sulla vicina, che è la norma; solo='lontana' (con lontana=1): solo da lontano, dove una fila di gocce diventa una linea sola. lontana=1: è il pezzo che si vede da lontano (due o quattro triangoli; se nessuno lo ha, sui fondi scuri tocca al primo)
from auto_base import *
from auto_tinte import *

FONDI = dict(cromo=((206, 208, 211), 2, (112, 115, 119)), fumo=((146, 149, 154), 0, (74, 77, 82)), antracite=((54, 56, 60), 0, (40, 42, 46)), nero=(LUCIDO, 0, NERO), tinta=(BIANCO, 1, BIANCO))   # colore, codice, pareti
# come li legge js/models.js: 2 si accende secondo quanto è chiaro (bianco tutto, parabola un quarto, fondo quasi niente), 23 di giorno è vetro scuro e di notte si accende tutto, 20 freccia
LUCE = dict(led=((228, 239, 255), 2), calda=((255, 246, 214), 2), ambra=((206, 112, 26), 20), chiara=((190, 184, 170), 0), spenta=((168, 171, 175), 0))
CUPOLA = np.array([(60, 67, 80), (96, 105, 121), (150, 160, 176)], float)   # la cupola di vetro: dal bordo al centro
LATI = dict(su=(1, 1), giu=(1, -1), fuori=(0, 1), dentro=(0, -1))

def faro(A, f, con, L, unito): Faro(A, f, con, L, unito)
class Faro:
    def __init__(s, A, f, con, L, unito):
        s.A, s.f, s.S, s.K, s.V, s.L = A, f, A.S, A.K, A.VM, L; hi = s.hi = A.K['pareti']; s.pez = L.get('pezzo', 0); s.fume = 1 - .62 * L.get('fume', 0); s.g = L['giu'] * (1 if hi else .55)
        if L.get('taglio'): con = s.taglia(con, *L['taglio'])
        s.con = s.c1 = con; f.pezzo(con, s.pez); P = L['pezzi']; p = next((a['p'] for a in P if a['t'] in ('lente', 'parabola', 'perla')), None); A.fari_.append(s.pt(p) if p else s.sulla(con.mean(0)[None])[0])
        fo = L['fondo']; col, pm, muro = FONDI[fo] if isinstance(fo, str) and fo in FONDI else (*LUCE[fo], tuple(x * .7 for x in LUCE[fo][0])) if isinstance(fo, str) else (fo, 2 if sum(fo) > 300 else 0, L['muro']); s.fondo = dict(col=s.scuro(col, pm), pm=pm); s.muro = dict(col=s.scuro(muro, pm), buio=.85, pm=1 if pm == 1 else 0)
        if A.K.get('lontana'):   # da lontano: il contorno, e sui fondi scuri un pezzo di luce solo (il primo, se nessuno ha lontana=1), o di notte sembrerebbe a fari spenti
            chiaro = pm == 2 or any(a['t'] in ('righe', 'rigato') for a in P); f.regione(con, pm=2 if chiaro else pm, col=L.get('lontano') or ((150, 153, 158) if chiaro else s.fondo['col']))
            for a in [a for a in P if a.get('lontana')] or ([] if chiaro else [a for a in P if a['t'] in ('lente', 'parabola', 'perla', 'cubi', 'guida') and a.get('luce') not in ('ambra', 'chiara', 'spenta')][:1]): getattr(s, a['t'])(a) if a['t'] in ('palpebra', 'zona') else s.di_lontano(a)
            return
        if L.get('cornice'): c = {**dict(larga=.010, sporge=.004, col=METALLO), **L['cornice']}; f.regione(s.rientra(con, -c['larga']), col=c['col'], giu=-c['sporge'] if hi else 0, muro=dict(col=c['col'], buio=.8))
        filo = L.get('filo', METALLO if pm == 2 else (92, 95, 100)); c1 = s.c1 = s.rientra(con, .0045 if hi else .007)
        if L.get('bordo', True): f.regione(con, col=FUGA if hi else FILO)
        if hi and filo is not None: f.regione(c1, col=filo, giu=.002); f.regione(s.rientra(con, .0085), giu=s.g, muro=s.muro, **s.fondo)
        else: f.regione(c1, giu=s.g, muro=s.muro, **s.fondo)
        for a in P:
            if not (a.get('solo') and not s.K.get(a['solo'])): getattr(s, a['t'])(a)
        if hi and L.get('vetro', True): v = Falda(s.S, s.V, c1, (.7, 1), pm=10, col=VETRO, pez=s.pez); v.torce = 7; v.gonfia(c1, L.get('bombato', .006), .05); A.semina(v, s.V, np.arange(0, 1.5, .05), np.arange(.25, 1.3, .035), .03); v.fai(A.V)
    # ---- punti e linee sulla pelle
    def scuro(s, col, pm=0):   # col vetro fumé. Fra 135 e 165 un grigio con codice 2 di notte si accende tutto (è il faro intero del modello lontano): si passa sotto o sopra
        if pm in (1, 20, 23) or s.fume == 1: return col
        c = [x * s.fume for x in col]; m = max(c); k = (134 if m < 150 else 166) / m if pm == 2 and 134 < m < 166 else 1; return tuple(x * k for x in c)
    def pt(s, p): return s.A.p(p if isinstance(p[0], str) else ('d', *p[:2]))
    def sulla(s, P): return s.S.punto(s.V, s.V.a2(P))
    def linea(s, L, passo=.006):
        L = [p if isinstance(p[0], str) else ('d', *p) for p in L]; return s.A.lin([s.sul_muso(p, L[1] if i == 0 else L[-2]) if i in (0, len(L) - 1) else p for i, p in enumerate(L)], s.V, False, passo)
    def sul_muso(s, p, q):   # un capo fuori dalla sagoma scivola verso il punto accanto finché tocca la scocca: le linee che tagliano un faro si possono dare più lunghe del faro
        try: s.A.p(p); return p
        except ValueError:
            if p[0] != q[0]: raise
        a, b = 0., 1.; f = lambda u: (p[0], p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u)
        for _ in range(9):
            m = (a + b) / 2
            try: s.A.p(f(m)); b = m
            except ValueError: a = m
        return f(b)
    def quota(s, P):   # quanto sta sotto la pelle ogni punto, e la normale lì
        x, y, z = P.T; h = .0015; G = s.S.G; g = np.stack([G(x + h, y, z) - G(x - h, y, z), G(x, y + h, z) - G(x, y - h, z), G(x, y, z + h) - G(x, y, z - h)], 1) / (2 * h); l = np.maximum(np.linalg.norm(g, axis=1), 1e-9); return G(x, y, z) / l, -g / l[:, None]
    def a_quota(s, P, giu):   # porta ogni punto a `giu` metri sotto la pelle, lungo la normale
        P = np.asarray(P, float).reshape(-1, 3)
        for _ in range(2): d, n = s.quota(P); P = P + n * (d - giu)[:, None]
        return P
    def snello(s, c, tol=None): c = np.asarray(c); return sfoltisci(np.concatenate([c, c[:1]]), tol or s.K['tol'] * .5)[:-1]
    def rientra(s, con, d, crudo=False):   # contorno chiuso rientrato di d (negativo: allargato), senza riccioli agli spigoli. crudo: tutti i punti
        q = infittisci(np.concatenate([con, con[:1]]), .004)[:-1]; D = s.sulla(q); m = D[:, 0] < 3e-4; ap = m.sum() > 1
        if ap: D = np.roll(D, -(np.nonzero(m & ~np.roll(m, -1))[0][0]), 0); k = np.nonzero(D[:, 0] < 3e-4)[0]; D = D[:k[1] + 1] if len(k) > 1 else D; D[[0, -1], 0] = 0   # mezza figura: sulla mezzeria non c'è bordo
        sp = np.array([-1., 1, 1]); E = np.concatenate([D[1:2] * sp, D, D[-2:-1] * sp]) if ap else np.concatenate([D[-1:], D, D[:1]]); t = E[2:] - E[:-2]; n = s.S.normale(D); b = np.cross(n, t); b /= np.maximum(np.linalg.norm(b, axis=1), 1e-9)[:, None]
        u = s.V.a2(q); b *= 1 if dentro(s.V.a2(D + b * .003), u).mean() > .5 else -1
        if ap: b[[0, -1], 0] = 0
        Q = D + b * d; B = np.roll(D, -1, 0); A_, B = (D[:-1], B[:-1]) if ap else (D, B); Q = Q[distanza(Q, A_, B) > abs(d) * .96]; Q = s.sulla(Q)
        if ap: Q[[0, -1], 0] = 0
        return Q if crudo else s.snello(Q)
    def taglia(s, con, L, lato, sposta=0.):   # la parte di un contorno da un lato di una linea che lo attraversa (la linea si allunga da sé ai due capi)
        l = s.linea(L); 
        if sposta: n = s.S.normale(l); b = np.cross(n, np.gradient(l, axis=0)); l = l + b / np.linalg.norm(b, axis=1)[:, None] * sposta
        u = sfoltisci(np.concatenate([s.V.a2(l), np.zeros((len(l), 1))], 1), s.K['tol'] * .4)[:, :2]; e = lambda a, b: a + (a - b) / max(np.linalg.norm(a - b), 1e-9) * .12; u = np.concatenate([[e(u[0], u[1])], u, [e(u[-1], u[-2])]]); c = s.V.a2(con); X = []
        for j, (a, b) in enumerate(zip(u, u[1:])):
            for i, (p, q) in enumerate(zip(c, np.roll(c, -1, 0))):
                d, g = b - a, q - p; k = d[0] * g[1] - d[1] * g[0]
                if abs(k) < 1e-12: continue
                w, t = ((p - a)[0] * g[1] - (p - a)[1] * g[0]) / k, ((p - a)[0] * d[1] - (p - a)[1] * d[0]) / k
                if 0 <= w < 1 and 0 <= t < 1: X.append((j + w, i, t, p + g * t))
        if len(X) < 2: l, u = con.min(0), con.max(0); raise ValueError(f'la linea {[tuple(p) for p in L]} non attraversa il faro (x {l[0]:.2f}-{u[0]:.2f}, y {l[1] - s.S.dy:.2f}-{u[1] - s.S.dy:.2f}, z {l[2]:.2f}-{u[2]:.2f}): dove gira sul parafango i punti si danno di fianco, ("f", z, y)')
        X.sort(key=lambda x: x[0]); (w1, i1, _, p1), (w2, i2, _, p2) = X[0], X[-1]; m = [u[k] for k in range(int(w1) + 1, int(w2) + 1)]; n = len(c); arco = lambda i, j: [c[(i + 1 + k) % n] for k in range((j - i) % n)]
        Q = [np.array([p1, *arco(i1, i2), p2, *m[::-1]]), np.array([p2, *arco(i2, i1), p1, *m])]; k, v = LATI[lato]; q = max(Q, key=lambda q: s.centro(q)[k] * v); q = q[np.linalg.norm(q - np.roll(q, 1, 0), axis=1) > 4e-4]; return s.S.punto(s.V, q)
    def centro(s, q): x, y = q.T; X, Y = np.roll(q, -1, 0).T; k = x * Y - X * y; return np.array([((x + X) * k).sum(), ((y + Y) * k).sum()]) / max(1e-12, 3 * abs(k.sum())) * np.sign(k.sum())
    def luce(s, a, di='led'): v = a.get('luce', di); c, pm = LUCE[v] if isinstance(v, str) else (v, 2); return dict(col=c, pm=pm)
    # ---- superfici: dritte verso fuori, qualunque sia il verso dei punti
    def rete(s, G, verso, chiusa=False, liscia=30, tinte=None, dove=None, **k):   # dove: G -> posizioni da scrivere, con le normali di G (una conca bassa che specchia come una fonda)
        G = np.asarray(G, float); H = np.roll(G, -1, 1) if chiusa else G[:, 1:]; q = G if chiusa else G[:, :-1]; n = np.cross(H[:-1] - q[:-1], q[1:] - q[:-1]); gira = (n * verso).sum() <= 0; f = lambda G: G[:, ::-1] if gira else G; Z = Zuppa().rete(f(G), chiusa=chiusa, liscia=liscia, tinte=tinte, pez=s.pez, **k)
        if dove: Z.p = Zuppa().rete(f(dove(G)), chiusa=chiusa).p
        s.A.Z.unisci(Z)
    def fila(s, a, passo=.004):   # la linea di un pezzo: (punti fitti sulla pelle, chiusa)
        d = a.get('dentro', .014)
        if a.get('giro'): q = s.rientra(s.con, d, True); return (q, False) if q[0][0] < 1e-6 and q[-1][0] < 1e-6 else (np.concatenate([q, q[:1]]), True)
        if 'lungo' in a:
            q = s.rientra(s.con, d, True); n = len(q); i, j = [int(np.linalg.norm(q - s.pt(p), axis=1).argmin()) for p in a['lungo'][:2]]; A, B = [np.take(q, np.arange(x, x + (y - x) % n + 1), 0, mode='wrap') for x, y in ((i, j), (j, i))]; B = B[::-1]
            if len(a['lungo']) > 2: m = s.pt(a['lungo'][2]); return min((A, B), key=lambda c: np.linalg.norm(c - m, axis=1).min()), False
            l = lambda c: np.linalg.norm(np.diff(c, axis=0), axis=1).sum(); return min((A, B), key=l), False
        if 'arco' in a: x, y, r, g0, g1 = a['arco']; rx, ry = r if isinstance(r, (tuple, list)) else (r, r); w = np.radians(np.linspace(g0, g1, max(6, int(abs(g1 - g0) / 6)))); return s.S.punto(DAV, np.stack([x + rx * np.cos(w), s.A.q(y) + ry * np.sin(w)], 1)), abs(g1 - g0) >= 359.9
        return s.linea(a['linea'], passo), False
    def nastro(s, c, largo, giu, chiuso=False, tol=None, alto=None, lati=None, **k):   # striscia larga `largo` (o i suoi valori lungo la linea) a `giu` sotto la pelle
        c = sfoltisci(c, tol or (.0009 if s.hi else .007)); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]) ; w = np.interp(l / l[-1], np.linspace(0, 1, len(largo)), largo) if isinstance(largo, (tuple, list)) else np.full(len(c), float(largo)); m = len(c)
        d = np.diff(c, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1), 1e-9)[:, None]; a, b = (np.concatenate([d[-1:], d]), np.concatenate([d, d[:1]])) if chiuso else (np.concatenate([d[:1], d]), np.concatenate([d, d[-1:]])); t = a + b; t /= np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]
        n = s.S.normale(c); b = np.cross(n, t); b /= np.linalg.norm(b, axis=1)[:, None]; b = b * (w / 2 / np.maximum(.55, (a * t).sum(1)))[:, None]; p = c - n * giu; s.rete([p - b, p + b], n[m // 2], liscia=60, **k)
        if s.hi and giu < s.g:
            h = n * (alto or min(.007, max(.002, s.g - giu))); la = lati or dict(col=(112, 115, 120) if k.get('pm') else k['col'], pm=0)
            for e in (1, -1): s.rete([p + b * e, p + b * e - h], b[m // 2] * e, liscia=60, **la)
            if not chiuso:
                for i, e in ((0, -1), (-1, 1)): s.rete([[p[i] - b[i], p[i] + b[i]], [p[i] - b[i] - h[i], p[i] + b[i] - h[i]]], t[i] * e, **la)
    def tornito(s, a, prof, n, giu=.004):   # corpo tornito attorno a un asse che guarda un po' più avanti della lamiera. prof: reti di anelli (quota del raggio, altezza lungo l'asse, colore), con codice; l'ultimo anello si chiude
        P = s.pt(a['p']); rx, ry = (a['rx'], a['ry']) if 'rx' in a else (a['r'], a['r']); q = a.get('quadro', 2.); N = s.S.normale(P[None])[0]; av = a.get('avanti', .22) if s.hi else 0; x = N * (1 - av) + np.array([0, 0, av]); x /= np.linalg.norm(x); e1 = np.cross([0, 1., 0], x); e1 /= np.linalg.norm(e1); e2 = np.cross(x, e1)
        gi = math.radians(a.get('gira', 0)); e1, e2 = e1 * math.cos(gi) + e2 * math.sin(gi), e2 * math.cos(gi) - e1 * math.sin(gi); w = np.arange(n) / n * 2 * math.pi + (math.pi / n if q > 3 else 0); f = lambda v: np.sign(v) * np.abs(v)**(2 / q); C = lambda k: e1 * (rx * k * f(np.cos(w)))[:, None] + e2 * (ry * k * f(np.sin(w)))[:, None]
        alto = max(h for R in prof for _, h, _ in R['anelli']); giu = a.get('sotto', giu)
        if s.hi:   # il corpo sta dritto: scende finché il suo punto più alto è sotto il vetro
            B = P + C(1.) + x * max(h for k, h, _ in prof[0]['anelli']); T = P + x * alto; o = 0
            for _ in range(8): d = s.quota(np.concatenate([B, T[None]]) - x * o)[0]; o += max(0, giu + .002 - d.min()) if d.min() < giu + .002 else -(d.min() - giu - .002) * .5
            D = lambda k, h: P + C(k) + x * (h - o)
            def sul_fondo(q): d, m = s.quota(q); return q + m * np.maximum(0, d - s.g + .004)[:, None]   # niente finisce sotto il fondo del faro, tranne l'orlo (h sotto -.02)
        else: D = lambda k, h: s.a_quota(P + C(k), giu + (alto - h) * .55); sul_fondo = lambda q: q   # nella vicina segue la pelle: niente spigoli che escono
        G_ = lambda R, k, h: sul_fondo(D(k, h * (R['piatto'] if h < 0 else 1))) if 'piatto' in R else D(k, h) if h < -.02 else sul_fondo(D(k, h))
        for i, R in enumerate(prof):
            T = [s.scuro(c, R['pm']) for _, _, c in R['anelli']]; s.rete([D(k, h) for k, h, _ in R['anelli']], x, True, R.get('liscia', 80), T, lambda _: np.array([G_(R, k, h) for k, h, _ in R['anelli']]), pm=R['pm'], **({'buio': R['buio']} if 'buio' in R else {}))
        k, h, c = R['anelli'][-1]; q = G_(R, k, h); T = np.array([[q[0], q[i], q[i + 1]] for i in range(1, n - 1)]); m = np.cross(T[0, 1] - T[0, 0], T[0, 2] - T[0, 0]) @ x; s.A.Z.add(T if m > 0 else T[:, ::-1], np.broadcast_to(x, (len(T), 3, 3)), pm=R['pm'], col=c, pez=s.pez)
    def lati(s, a, r): return a['lati'] if s.hi and a.get('lati') else (20 if a.get('quadro', 2) > 3 else 16 if r > .030 else 12) if s.hi else 4 if a.get('quadro', 2) > 3 else 8 if r > .030 else 6
    # ---- i pezzi
    def lente(s, a):
        r = a.get('r') or min(a['rx'], a['ry']); gh = a.get('ghiera', METALLO); S = a.get('sporge', 1.) * r; n = s.lati(a, r); C = CUPOLA * (np.array([1.04, 1., .86]) if a.get('luce') == 'calda' else 1.); C = np.minimum(C, 255); P = []; k = .80 if gh is not None else 1.
        if gh is not None: P.append(dict(pm=0, liscia=40, anelli=[(1., -.045, gh), (1., 0, gh), (.92, .06 * r, gh), (.82, 0, gh), (.80, -.10 * r, gh)] if s.hi else [(1., 0, gh), (.76, 0, gh)]))
        if s.hi: P += [dict(pm=0, buio=.6, anelli=[(k, -.10 * r if gh is not None else -.04, NERO), (k * .92, -.12 * r, NERO)]), dict(pm=23, anelli=[(k * .92, -.12 * r, C[0]), (k * .72, .04 * S, C[0]), (k * .42, .17 * S, C[1]), (k * .14, .22 * S, C[2])])]
        else: P.append(dict(pm=23, anelli=[(.76 if gh is not None else 1., 0, C[0]), (.34, .1 * S, C[2])]))
        s.tornito(a, P, n)
    def parabola(s, a):
        r = a.get('r') or min(a['rx'], a['ry']); d = r * .72; pi = min(1., (s.g * .62 - .006 if s.hi else .006) / d); gh = a.get('ghiera', METALLO); l = s.luce(a, 'calda'); c, PA = l['col'], PARABOLA; n = s.lati(a, r); P = []
        if s.hi: P = [dict(pm=0, liscia=40, anelli=[(1., -.03, gh or PA), (1., 0, gh or PA), (.93, .001, gh or PA)]), dict(pm=2, piatto=pi, anelli=[(.93, .001, PA), (.78, -.40 * d, PA), (.54, -.82 * d, PA), (.28, -d, PA)]), dict(piatto=pi, anelli=[(.28, -d, c), (.23, -.45 * d, c), (.10, -.25 * d, c)], pm=l['pm'])]
        else: P = [dict(pm=0, anelli=[(1., 0, gh or PA), (.86, 0, gh or PA)]), dict(pm=2, piatto=pi, anelli=[(.86, 0, PA), (.32, -d, PA)]), dict(pm=l['pm'], piatto=pi, anelli=[(.32, -d, c), (.12, -.4 * d, c)])]
        s.tornito(a, P, n)
    def perla(s, a):
        r = a.get('r') or min(a['rx'], a['ry']); l = s.luce(a); c = l['col']; gh = a.get('ghiera'); P = [dict(pm=0, anelli=[(1., -.02, gh), (1., 0, gh), (.80, 0, gh)] if s.hi else [(1., 0, gh), (.8, 0, gh)])] if gh is not None else []; k = .8 if gh is not None else 1.
        P.append(dict(pm=l['pm'], anelli=[*([] if gh is not None else [(1., -.02, c)]), (k, 0, c), (k * .72, .22 * r, c), (k * .30, .36 * r, c)] if s.hi else [(k, 0, c), (k * .3, .1 * r, c)])); s.tornito(a, P, s.lati(a, r))
    def guida(s, a):   # nella vicina un po' più larga: a 8-10 m una linea sotto i 13 mm non si vede
        c, ch = s.fila(a); w = a.get('largo', .009); f = lambda v: v if s.hi else max(v * 1.35, .013); s.nastro(c, [f(v) for v in w] if isinstance(w, (tuple, list)) else f(w), min(a.get('giu', .006), s.g * .7), ch, **s.luce(a))
    def cubi(s, a):
        c, _ = s.fila(a); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); giu = min(a.get('giu', .007), s.g * .7); l = s.luce(a); w, h = a.get('lato', (.018, .018)); n = a.get('n', 4); file = a.get('file', 1); pf = a.get('passo', h + .006); B = a.get('barre') or [((i + .5) / n * L[-1], w, h) for i in range(n)]; to = math.tan(math.radians(a.get('inclina', 0))); T = np.gradient(c, axis=0)
        if a.get('base') is not None: m = max(q[2] for q in B); s.nastro(c, m + pf * (file - 1) + .012, giu + .004, col=a['base'], pm=0)
        for j in range(file):
            y = (j - (file - 1) / 2) * pf
            for u, w, h in B:
                u += a.get('sfalsa', 0) * j; k = int(np.clip(np.searchsorted(L, u), 0, len(c) - 1)); p, t = c[k], T[k] / np.linalg.norm(T[k]); nn = s.S.normale(p[None])[0]; b = np.cross(nn, t); b *= np.sign(b[1]) or 1; b /= np.linalg.norm(b); q = np.array([p + t * (x * w / 2 + (z * h / 2 + y) * to) + b * (z * h / 2 + y) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); q = s.a_quota(q, giu); s.rete([[q[0], q[1]], [q[3], q[2]]], nn, **l)
                if s.hi and giu < s.g: q1 = q - nn * min(.008, s.g - giu); m = q.mean(0); [s.rete([[q[i], q[(i + 1) % 4]], [q1[i], q1[(i + 1) % 4]]], (q[i] + q[(i + 1) % 4]) / 2 - m, col=(112, 115, 120) if l['pm'] else l['col'], pm=0) for i in range(4)]
    def bande(s, a, n, m):   # una parte del faro divisa in strisce: per ogni riga di confine (e di mezzo) i punti dal basso in alto
        d = a.get('dentro', .012); Q = s.rientra(s.con, d) if 'linea' not in a else s.rientra(s.taglia(s.con, a['linea'], a.get('lato', 'su')), d); u = s.V.a2(Q); g = math.radians(a.get('gira', 0)); R = np.array([[math.cos(g), -math.sin(g)], [math.sin(g), math.cos(g)]]); v = u @ R.T; x0, x1 = v[:, 0].min(), v[:, 0].max(); e = (x1 - x0) * .012; out = []
        for x in np.linspace(x0 + e, x1 - e, n + 1):
            A, B = v, np.roll(v, -1, 0); k = (A[:, 0] - x) * (B[:, 0] - x) <= 0; dd = B[k, 0] - A[k, 0]; y = A[k, 1] + (B[k, 1] - A[k, 1]) * np.where(np.abs(dd) < 1e-9, 0, (x - A[k, 0]) / np.where(np.abs(dd) < 1e-9, 1, dd)); out.append(np.stack([np.full(m + 1, x), np.linspace(y.min(), y.max(), m + 1)], 1) @ R)
        return np.array([s.S.punto(s.V, q) for q in out]), Q
    def righe(s, a):
        n = a.get('n', 8); n = n if s.hi else max(3, int(round(n * .6))); co = 3 if abs(math.sin(math.radians(a.get('gira', 0)))) > .5 else 1; C, _ = s.bande(a, n * 2 if s.hi else n, 2 * co if s.hi else co); giu = min(a.get('giu', 1), s.g * .72); col = a.get('col', (213, 215, 218)); fo = s.g - .001; N = s.S.normale(C[len(C) // 2][:1])[0]
        if s.hi:
            D = np.array([s.a_quota(q, giu if i % 2 else fo) for i, q in enumerate(C)]); [s.rete(D[i:i + 2], N, pm=2, col=s.scuro(col if (i % 2) ^ (i % 4 > 1) else tuple(c * .91 for c in col)), liscia=5) for i in range(len(D) - 1)]
        else:
            D = np.array([s.a_quota(q, giu) for q in C]); [s.rete(D[i:i + 2], N, **(dict(pm=2, col=s.scuro(col)) if i % 2 == 0 else dict(pm=0, col=s.scuro((112, 116, 122)))), liscia=5) for i in range(len(D) - 1)]
    def rigato(s, a):
        n, m, giu, c1, c0 = a.get('n', 9), 4, a.get('giu', .005), np.array(a.get('col', (255, 247, 222)), float), np.array(a.get('bordo', (172, 175, 178)), float); k = dict(pm=a.get('pm', 2))
        if not s.hi:   # a raggiera: centro chiaro, bordo spento
            Q = s.rientra(s.con, a.get('dentro', .008) + .002); o = Q.mean(0); s.rete([s.a_quota(o + (Q - o) * v, giu) for v in (1, .62, .12)], s.S.normale(o[None])[0], True, 60, tinte=[c0, c0 + (c1 - c0) * .55, c1], **k); q = s.a_quota(o + (Q - o) * .12, giu); s.A.Z.add([[q[0], q[i], q[i + 1]] if np.cross(q[i] - q[0], q[i + 1] - q[0]) @ s.S.normale(o[None])[0] > 0 else [q[0], q[i + 1], q[i]] for i in range(1, len(q) - 1)], None, col=c1, pez=s.pez, **k); return
        C, Q = s.bande(a, n * 2, m); o = Q.mean(0); R = np.linalg.norm(Q - o, axis=1).max(); N = s.S.normale(o[None])[0]; D = np.array([s.a_quota(q, giu + (.0025 if i % 2 else 0)) for i, q in enumerate(C)]); sf = lambda p: c1 + (c0 - c1) * passa(np.linalg.norm(p - o, axis=-1) / R, .18, .95)[..., None]
        for i in range(len(D) - 1):
            A, B = D[i], D[i + 1]; T = np.array([q for j in range(m) for q in ((A[j], B[j], B[j + 1]), (A[j], B[j + 1], A[j + 1]))]); w = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) @ N < 0; T[w] = T[w][:, ::-1]; s.A.Z.add(T, col=np.minimum(sf(T) * (1 if i % 2 else .955), 255), pez=s.pez, **k)
    def parte(s, a, con): return s.taglia(con, a['linea'], a.get('lato', 'su'))
    def riempi(s, a, di):   # colore e codice di una zona
        v = a.get('fondo', di); c, pm, m = FONDI[v] if isinstance(v, str) and v in FONDI else (*LUCE[v], tuple(x * .7 for x in LUCE[v][0])) if isinstance(v, str) else (v, a.get('pm', 0), v); return dict(col=s.scuro(c, pm), pm=pm, muro=dict(col=s.scuro(m, pm), pm=1 if pm == 1 else 0, buio=.8))
    def zona(s, a):
        for q in ([s.parte(a, s.rientra(s.con, .0085) if s.hi else s.c1)] if 'linea' in a else [s.A.giro(q, s.V) for q in s.A.giri(a, s.V)]): s.f.regione(q, giu=0 if s.K.get('lontana') else min(a.get('giu', s.g * .6), s.g), **s.riempi(a, 'nero'))
    def palpebra(s, a):
        q = s.parte(a, s.con); s.f.regione(q, giu=-a.get('sporge', 0) if s.hi else 0, **s.riempi({'fondo': a.get('col', 'tinta')}, 'tinta'))
        if s.K['fuga'] and not a.get('sporge'): s.f.regione(s.taglia(q, a['linea'], dict(su='giu', giu='su', fuori='dentro', dentro='fuori')[a.get('lato', 'su')], .004 * s.segno(a)), col=FUGA if s.hi else FILO)
    def segno(s, a):   # da che parte sta il lato chiesto rispetto alla normale della linea
        l = s.linea(a['linea']); m = len(l) // 2; b = np.cross(s.S.normale(l[m:m + 1])[0], l[min(m + 1, len(l) - 1)] - l[m - 1]); q = s.V.a2(np.stack([l[m] + b / np.linalg.norm(b) * .01, l[m]])); k, v = LATI[a.get('lato', 'su')]; return 1 if (q[0] - q[1])[k] * v > 0 else -1
    def divisorio(s, a):
        w = a.get('largo', .012)
        for e, z in ((.0035 if s.hi else .003, dict(col=FUGA if s.hi else FILO)), (0, s.riempi({'fondo': a.get('col', 'tinta')}, 'tinta'))): q = s.taglia(s.con, a['linea'], 'su' if a.get('lato', 'su') in ('su', 'giu') else 'fuori', 0); q = s.fra(a, w / 2 + e); s.f.regione(q, giu=0, **z)
    def fra(s, a, w):
        m = s.segno({**a, 'lato': 'su' if a.get('lato', 'su') in ('su', 'giu') else 'fuori'}); su, giu = ('su', 'giu') if a.get('lato', 'su') in ('su', 'giu') else ('fuori', 'dentro'); return s.taglia(s.taglia(s.con, a['linea'], su, -w * m), a['linea'], giu, w * m)
    # ---- da lontano: due o quattro triangoli appena fuori dalla lamiera
    def di_lontano(s, a):
        if a['t'] in ('guida', 'cubi'): c, _ = s.fila(a); w = a.get('largo') or a.get('lato', (0, .03))[1] * a.get('file', 1); w = max(w) if isinstance(w, (tuple, list)) else w; k = c[[0, len(c) // 2, -1]]; e = np.linalg.norm(np.cross(k[1] - k[0], k[2] - k[0])) / max(np.linalg.norm(k[2] - k[0])**2, 1e-6) > .10; l = s.luce(a); s.nastro(c if e else c[[0, -1]], max(w, .016), -.010, tol=9 if not e else .03, **l); return
        P = s.pt(a['p']); r = a.get('r') or (a['rx'] + a['ry']) / 2; n = s.S.normale(P[None])[0]; e1 = np.cross([0, 1., 0], n); e1 /= np.linalg.norm(e1); e2 = np.cross(n, e1); q = [P + (e1 * x + e2 * y) * r * .8 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; q = s.a_quota(q, -.010); s.rete([[q[0], q[1]], [q[3], q[2]]], n, **(s.luce(a, 'led') if a['t'] != 'parabola' else dict(pm=2, col=PARABOLA)))
DAV = Vista('davanti')
