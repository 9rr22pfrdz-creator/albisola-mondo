# Carrozzerie dei veicoli: modelli costruiti da uno script (bpy senza finestra) ed esportati in data/auto.bin.
# Uso: python tools/auto.py      (serve il modulo bpy: pip install bpy). Lo stesso ingresso dà sempre lo stesso file.
# SHAPES: gli stessi numeri di js/vehicles.js. TRATTI: le curve che fanno riconoscere una forma. Una forma nuova = una riga e una tabella.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from auto_base import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'auto.bin')

NERO, PLAST, LUCIDO, FUGA = (12, 12, 13), (30, 31, 33), (9, 9, 10), (6, 6, 7)
VETRO = (16, 19, 23)
SHAPES = {
    'utilitaria': dict(L=4.02, W=.865, hh=.86, hb=.98, hr=1.47, dA=1.0, dB=1.8, eC=.46, eD=.1, yD=1.02, fa=.78, ra=.66, wr=.31, y0=.17, tw=.72, nose=.18, tail=.16, bz=-.32, zf=.8, zd=-1.28),
}
SHAPES['utilitaria_s'] = {**SHAPES['utilitaria'], 'hr': 1.44, 'y0': .14, 'wr': .32}

# ---- tratti: quote y da terra; z misurate come in SHAPES (d = distanza dal muso, e = dalla coda) o assolute dove è scritto; larghezze in quote di W
TRATTI = {
    'utilitaria': dict(
        cintura=[(-1.95, 1.085), (-1.3, 1.052), (-.32, 1.0), (.5, .955), (1.0, .925), (2.0, .85)],                   # z, y: filo basso dei vetri
        fianco=[(.13, .885), (.17, .925), (.215, .962), (.27, .980), (.34, .979), (.46, .985), (.60, .998), (.70, 1.0), (.80, .997), (.88, .985), (.94, .966), (1.0, .938), (1.06, .904), (1.2, .836), (1.35, .756), (1.47, .686), (1.65, .57)],   # y (con la cintura a 1), larghezza
        pianta=[(-2.01, .95), (-1.6, .982), (-1.2, 1.0), (-.3, 1.0), (.6, .996), (1.2, .984), (1.6, .955), (2.01, .90)],   # z: quanto si stringe in pianta
        pianta_alta=[(-2.0, .82), (-1.6, .895), (-1.2, .95), (-.6, .988), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .9)],
        muso=[(.12, .20), (.16, .13), (.20, .07), (.26, .028), (.34, .008), (.44, 0), (.52, .004), (.60, .022), (.66, .046), (.72, .085), (.78, .15), (.86, .28)],   # y, arretramento al centro
        muso_curva=.165, muso_angolo=[(.2, .26), (.5, .30), (.8, .34)],
        cofano=[(0, .60), (.06, .682), (.13, .735), (.24, .785), (.40, .835), (.60, .885), (.80, .932), (1.0, .975), (1.3, 1.03)],    # d, y
        cofano_bombe=.075,
        tetto=[(.80, .86), (1.0, .972), (1.2, 1.092), (1.45, 1.236), (1.65, 1.338), (1.80, 1.396), (2.0, 1.440), (2.3, 1.467), (2.7, 1.462), (3.1, 1.438), (3.45, 1.404), (3.7, 1.374), (4.1, 1.32)],   # d, y (parabrezza e tetto)
        tetto_bombe=.05, vetro_curva=.17,
        coda=[(.12, .20), (.17, .12), (.22, .065), (.30, .025), (.42, .003), (.52, 0), (.59, .010), (.635, .030), (.67, .048), (.75, .060), (.88, .074), (1.0, .100), (1.06, .130), (1.2, .245), (1.36, .385), (1.5, .51)],   # y, avanzamento al centro
        coda_curva=.12, coda_angolo=[(.2, .20), (.6, .20), (.95, .16), (1.1, .12), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .13), (2, .14)],          # z: raggio fra fianco e tetto o cofano
        archi=(.010, .018, .030),                                                                                       # labbro, parafango davanti, dietro
        piega=dict(z=[(-1.2, .762), (-.6, .782), (.2, .812), (1.0, .838)], forte=.009, da=-.95, a=1.02),
        soglia=.010,
        # linee e aperture. Ogni punto: ('f', z, y) visto di fianco, ('d', x, y) davanti, ('r', x, y) da dietro, ('t', x, z) dall'alto; l'ultimo numero è il raggio dello spigolo
        fondo=.185,                                                                       # quota del bordo basso
        cofano_filo=dict(d=[(.86, .075), (1.1, .085), (1.36, .10)], punti=[('t', .713, 1.49, .1), ('t', .655, 1.605, .1), ('t', .575, 1.70, .1), ('t', .475, 1.782, .04), ('t', .25, 1.842, .2), ('t', 0, 1.860)], punta=1.36, angolo=('t', .475, 1.782)),
        montante=[(-2, .085), (0, .085), (.25, .062), (.9, .068)],                        # z: distanza dal fianco della linea fra montante e parabrezza o tetto
        faro=[('f', 1.48, .795, .05), ('f', 1.60, .742, .06), ('d', .70, .682, .06), ('d', .56, .652, .06), ('d', .452, .672, .02)],   # dalla punta dietro, sotto, fino all'angolo interno
        faro_giunto=1, muso_giunto=50,                                                    # da quale punto del faro parte la fuga del paraurti e a che angolo dell'arco arriva
        fanale=[('r', .60, .985, .05), ('r', .475, .935, .03), ('r', .455, .868, .03), ('r', .62, .826, .05), ('f', -1.835, .812, .05), ('f', -1.69, .872, .06), ('f', -1.655, .955, .04), ('f', -1.735, 1.06, .06)],   # dall'alto, dentro, sotto, fuori
        portellone=[('r', .565, 1.355), ('r', .612, 1.22, .1), ('r', .655, 1.085)], portellone_giu=[('r', .617, .96, .1), ('r', .612, .80, .05), ('r', .585, .665, .05), ('r', .40, .645, .1), ('r', 0, .642)],
        fanale_giunto=4, coda_giunto=128,
        lunotto=[('r', 0, 1.335), ('r', .45, 1.33, .1), ('r', .515, 1.315, .03), ('r', .592, 1.085, .06), ('r', .45, 1.058, .2), ('r', 0, 1.05)],
        tetto_fine=-1.585,
        vetri=dict(sopra=[(-1.6, .078), (-.3, .076), (.2, .088), (.6, .112), (1.0, .118)], coda=[(-1.53, .03), (-1.29, 0)], cornice=(.013, .021), montante=.042, specchio=.70),   # sopra: distanza dal filo del tetto; coda: dove la cintura risale fino in alto (z, sotto il filo alto / sulla cintura)
        porta=dict(y=.305, raggio=.05, arco=.045), maniglie=[(.17, .868), (.17, .902)],                  # maniglie: distanza dal bordo dietro della porta, quota
        sottoporta=.228,
        specchio=dict(p=(.905, .998, .735), l=(.155, .118, .115)),
        muso_ap=[                                                                                   # aperture e finiture del muso, nell'ordine
            dict(q=[('d', 0, .213), ('d', .5, .213), ('f', 1.50, .222), ('f', 1.50, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .708), ('d', .30, .704, .05), ('d', .405, .694, .01), ('d', .425, .668, .01), ('d', .30, .672, .05), ('d', 0, .674)], col=NERO, giu=.018),
            dict(q=[('d', 0, .432), ('d', .44, .428, .1), ('d', .545, .405, .03), ('d', .49, .285, .03), ('d', .30, .264, .1), ('d', 0, .260)], col=NERO, giu=.030, stecche=[(.318, .014), (.372, .014)]),
            dict(q=[('d', .635, .452, .02), ('d', .765, .492, .03), ('d', .785, .39, .03), ('d', .70, .315, .03), ('d', .605, .325, .03)], col=NERO, giu=.022, fendi=(.692, .392, .040)),
        ], targa_ant=(.553, .055), 
        coda_ap=[
            dict(q=[('r', 0, .335), ('r', .40, .335, .1), ('r', .60, .31, .06), ('r', .70, .20, .03), ('r', .72, .165), ('r', 0, .165)], col=PLAST, giu=.006, tutto=1),
            dict(q=[('r', .50, .418, .01), ('r', .70, .43, .01), ('r', .705, .395, .01), ('r', .52, .383, .01)], pm=3, col=(120, 12, 16), giu=.004),
        ], targa_post=dict(y=.812, tasca=[('r', 0, .905), ('r', .285, .902, .02), ('r', .30, .745, .02), ('r', 0, .742)]),
        ),
}
TRATTI['utilitaria_s'] = {**TRATTI['utilitaria']}

# ---- corpo a due volumi: fianco, muso, coda, e sopra il più alto fra cofano e abitacolo; ogni coppia si incontra con uno smusso
class DueVolumi(Pelle):
    def __init__(s, P, T):
        s.P, s.T = P, T; s.F = P['L'] / 2; s.W = P['W']; s.za = s.F - P['fa']; s.zp = -s.F + P['ra']; s.arco = P['wr'] + T.get('luce', .05); c = lambda k, sig=.02: Curva(T[k], sig)
        s.cint, s.fia, s.pia, s.pia2, s.mus, s.cof, s.tet, s.cod = c('cintura', .06), c('fianco', .018), c('pianta', .08), c('pianta_alta', .08), c('muso', .018), c('cofano', .03), c('tetto', .035), c('coda', .016)
        s.rm, s.rc, s.rs = c('muso_angolo', .05), c('coda_angolo', .05), c('smusso', .05); s.pz = Curva(T['piega']['z'], .1)
        s.dh = P['hr'] - 1.47 if 'dh' not in T else T['dh']
    def largo(s, y, z):   # semilarghezza del fianco
        T, W = s.T, s.W; yb = s.cint(z); q = np.where(y > .6, .6 + (y - .6) * .4 / np.maximum(yb - .6, .1), y); g = passa(q, .9, 1.2)
        w = W * s.fia(q) * (s.pia(z) * (1 - g) + s.pia2(z) * g); a1, a2, a3 = T['archi']; su = 1 - passa(q, .86, 1.02)
        for zc, A in ((s.za, a2), (s.zp, a3)): r = np.maximum(np.hypot(z - zc, y - s.P['wr']) - s.arco, 0); w = w + su * (a1 * np.exp(-(r / .035)**2) + A * np.exp(-(r / .17)**2))
        p = T['piega']; t = y - s.pz(z); f = p['forte'] * passa(z, p['da'], p['da'] + .45) * (1 - passa(z, p['a'] - .35, p['a']))
        w = w + f * np.where(t > 0, .55 * np.exp(-t / .05), .55 * np.exp(t / .10) - 1.35 * (1 - np.exp(t / .012)) * np.exp(t / .085))   # piega: sopra scende in fuori, sotto rientra di colpo e torna piano
        m = passa(z, s.zp + .35, s.zp + .6) * (1 - passa(z, s.za - .6, s.za - .35)); w = w - T['soglia'] * m * np.exp(-((y - .41) / .065)**2) + .6 * T['soglia'] * m * np.exp(-((y - .28) / .035)**2)
        return w
    def sopra(s, x, z):
        T = s.T; k = (np.abs(x) / s.W)**2; d = s.F - z; cof = s.cof(d) - T['cofano_bombe'] * k; sp = T['vetro_curva'] * k * (1 - passa(d, 1.9, 2.5)); return np.maximum(cof, s.tet(d - sp) - T['tetto_bombe'] * k + s.dh * passa(d, 1.0, 1.8))
    def fronte(s, x, y): return s.F - s.mus(y) - s.T['muso_curva'] * (np.abs(x) / s.W)**2.2
    def retro(s, x, y): return -s.F + s.cod(y) + s.T['coda_curva'] * (np.abs(x) / s.W)**2.2
    def G(s, x, y, z):
        a = s.largo(y, z) - np.abs(x); g = smin(a, s.fronte(x, y) - z, s.rm(y)); g = smin(g, z - s.retro(x, y), s.rc(y)); return smin(g, s.sopra(x, z) - y, s.rs(z))

# ---- quanto dettaglio per livello
LIVELLI = {
    'guidata': dict(tol=.0016, passo=1., fuga=.006, arco=22, pareti=True, vani=14, stecche=True, minuti=True),
    'vicina': dict(tol=.006, passo=1.9, fuga=.007, arco=11, pareti=False, vani=8, stecche=False, minuti=False),
}
FI, DA, RE, AL = Vista('fianco'), Vista('davanti'), Vista('dietro'), Vista('alto')

class Auto:
    """Una carrozzeria a un livello: Z metà da specchiare, I pezzi interi, A alettone di serie, L lenti dei fari."""
    def __init__(s, P, T, livello):
        s.P, s.T, s.K, s.S = P, T, LIVELLI[livello], DueVolumi(P, T); s.Z, s.I, s.A, s.L = Zuppa(), Zuppa(), Zuppa(), Zuppa(); s.VM, s.VC = Vista('giro', 1.0), Vista('giro', -1.2); s.linee(); s.fianco(); s.sopra_(); s.muso(); s.coda()
    # punti e linee sulla pelle
    def p(s, q): return s.S.punto(dict(f=FI, d=DA, r=RE, t=AL)[q[0]], [q[1:3]])[0]
    def lin(s, L, vista, chiusa=False, passo=.012):   # punti di controllo -> linea fitta sulla pelle
        q = [(*(vista.a2([s.p(a)])[0] if not isinstance(a[0], (int, float)) else a[:2]), a[3] if len(a) > 3 else 0) if not isinstance(a[0], (int, float)) else a for a in L]
        u = infittisci(arrotonda(q + ([q[0]] if chiusa else []), False), passo); P = s.S.punto(vista, u)
        for i in (0, -1):
            if abs(u[i][0]) < 1e-9 and vista.t != 'fianco': P[i][0] = 0
        return P
    def sf(s, p, *fissi):   # semplifica alla tolleranza del livello, tenendo i punti dati
        p = np.asarray(p); return sfoltisci(p, s.K['tol'], [int(np.linalg.norm(p - f, axis=1).argmin()) for f in fissi])
    def bordo(s, z, d):   # sul tetto, il punto a distanza d dal fianco
        z = np.asarray(z, float); y = np.full_like(z, 1.2); x = None
        for _ in range(30): x = s.S.largo(y, z) - d; y = s.S.sopra(x, z)
        return s.S.punto(AL, np.stack([x, z], 1))
    def arco(s, zc, a0, a1): n = max(2, int(round(abs(a1 - a0) / 220 * s.K['arco'] * 2))); a = np.radians(np.linspace(a0, a1, n + 1)); return np.stack([zc + s.S.arco * np.cos(a), s.P['wr'] + s.S.arco * np.sin(a)], 1)
    def linee(s):
        S, T, P, F = s.S, s.T, s.P, s.S.F; yb = T['fondo'] + P['y0'] - .17; s.yb = yb; g0 = math.degrees(math.asin((yb - P['wr']) / S.arco)); s.g0 = g0
        # filo del cofano: dall'angolo del parabrezza alla punta del faro, poi sopra il faro e lungo il bordo davanti
        cf = T['cofano_filo']; d = Curva(cf['d'], .03); xc = .70; zc = F - (P['dA'] + T['vetro_curva'] * (xc / P['W'])**2) + .03; s.zc = zc; z = np.linspace(zc, cf['punta'], 40); a = s.bordo(z, d(z)); b = s.lin([('t', a[-1][0], a[-1][2]), *cf['punti']], AL); an = s.p(cf['angolo'])
        k = int(np.linalg.norm(b - an, axis=1).argmin()); s.fk, s.fa, s.fd = s.sf(a), s.sf(b[:k + 1]), s.sf(b[k:])   # tre tratti: parafango, sopra il faro, bordo davanti
        # montante e canalina del tetto: dallo stesso angolo fino in fondo al tetto
        m = Curva(T['montante'], .05); z = np.linspace(zc, T['tetto_fine'], 120); dd = m(z) + (d(zc) - m(zc)) * (1 - passa(zc - z, 0, .12)); t = s.bordo(z, dd); s.mo_ = t
        s.zv = F - P['dB'] + .03; vz = lambda x, z0: z0 - T['vetro_curva'] * (np.asarray(x) / P['W'])**2
        i = int(np.abs(t[:, 2] - (s.zv - T['vetro_curva'] * (t[:, 0] / P['W'])**2)).argmin()); s.mo1, s.mo2 = s.sf(t[:i + 1]), s.sf(t[i:])
        q = np.linspace(0, 1, 30); s.vs = s.sf(S.punto(AL, np.stack([t[i][0] * q, s.zv + (t[i][2] - s.zv) * q**2], 1)))       # bordo alto del parabrezza, dal centro
        s.ce = s.sf(S.punto(AL, np.stack([a[0][0] * q, F - P['dA'] + .03 + (zc - (F - P['dA'] + .03)) * q**2], 1))); s.ce[-1] = s.fk[0]; s.vs[-1] = s.mo2[0]                                      # bordo dietro del cofano, dal centro
        # faro: contorno basso, dalla punta all'angolo interno
        fa = s.lin([('t', *s.fk[-1][[0, 2]]), *T['faro'], ('t', *s.fd[0][[0, 2]])], s.VM); fa[0], fa[-1] = s.fk[-1], s.fd[0]; g = s.p(T['faro'][T['faro_giunto']]); i = int(np.linalg.norm(fa - g, axis=1).argmin()); s.fb1, s.fb2 = s.sf(fa[:i + 1]), s.sf(fa[i:])
        A = lambda zc, a, b: S.punto(FI, s.arco(zc, a, b)); s.a1, s.a2 = A(S.za, g0, T['muso_giunto']), A(S.za, T['muso_giunto'], 180 - g0); s.a3, s.a4 = A(S.zp, g0, T['coda_giunto']), A(S.zp, T['coda_giunto'], 180 - g0)
        c2 = s.lin([('f', *fa[i][[2, 1]]), ('f', *(s.a1[-1][[2, 1]] * .45 + fa[i][[2, 1]] * .55 + [.012, 0]), .05), ('f', *s.a1[-1][[2, 1]])], FI); s.c2 = s.sf(c2); s.c2[0], s.c2[-1] = s.fb1[-1], s.a1[-1]
        q = np.linspace(0, 1, 60); th = s.VM.a2(s.a1[:1])[0][0]; s.gm = s.sf(S.punto(s.VM, np.stack([th * q, yb + 0 * q], 1))); s.gm[0][0] = 0; s.gm[-1] = s.a1[0]
        zz = np.linspace(s.a2[-1][2], s.a3[0][2], 30); s.so = s.sf(S.punto(FI, np.stack([zz, yb + 0 * zz], 1))); s.so[0], s.so[-1] = s.a2[-1], s.a3[0]
        # dietro: lato del portellone, fanale, fuga del paraurti
        po = s.lin([('t', *t[-1][[0, 2]]), *T['portellone']], s.VC); po[0] = t[-1]; s.po = s.sf(po)
        fn = s.lin([T['portellone'][-1], *T['fanale'], T['portellone'][-1]], s.VC); fn[0] = fn[-1] = s.po[-1]; j = int(np.linalg.norm(fn - s.p(T['fanale'][T['fanale_giunto']]), axis=1).argmin()); s.fn1, s.fn2 = s.sf(fn[:j + 1]), s.sf(fn[j:])   # fn1 dentro, fn2 fuori (da sotto a sopra)
        e = s.a3[-1]; g = fn[j]; s.c3 = s.sf(s.lin([('f', g[2], g[1]), ('f', g[2] + .075, g[1] - .13, .06), ('f', e[2], e[1])], FI)); s.c3[0], s.c3[-1] = g, e
        th = s.VC.a2(s.a4[-1:])[0][0]; q = np.linspace(0, 1, 60); s.gc = s.sf(S.punto(s.VC, np.stack([math.pi + (th - math.pi) * q, yb + 0 * q], 1))); s.gc[0][0] = 0; s.gc[-1] = s.a4[-1]
        q = np.linspace(0, 1, 30); zt = T['tetto_fine']; s.tf = s.sf(S.punto(AL, np.stack([t[-1][0] * q, zt - .02 + .02 * q**2], 1))); s.tf[-1] = t[-1]; s.tf[0][0] = 0
    # ---- vetri di lato: filo alto e basso in funzione di z
    def vetrata(s):
        S, V = s.S, s.T['vetri']; e = Curva(V['sopra'], .1); z = np.linspace(-1.75, 1.05, 281); y = np.full_like(z, 1.3)
        for _ in range(40): y = S.sopra(S.largo(y, z), z) - e(z)
        up = Curva(list(zip(z, y)), .02); (z1, y1), (z0, y0) = V['coda']; zz = np.linspace(z0 + .10, 1.0, 40)
        lo = Curva([(z1 - .3, float(up(z1)) - y1 + .3), (z1, float(up(z1)) - y1), (z0, float(S.cint(z0)) + y0 + .012), *zip(zz, S.cint(zz))], .022); g = np.linspace(.5, 1.05, 400); d = up(g) - lo(g); zf = float(g[np.argmax(d < .016)]); g = np.linspace(z1 - .1, z0, 400); d = up(g) - lo(g); zr = float(g[np.argmax(d > .03)]); s.up, s.lo, s.vz = up, lo, (zr, zf)
    def fascia(s, z0, z1, a, b, n=24):   # poligono sulla pelle fra z0 e z1, rientrato di a sotto e b sopra
        z = np.linspace(z0, z1, n); k = lambda c: np.sqrt(1 + ((c(z + .01) - c(z - .01)) / .02)**2); lo, up = s.lo(z) + a * k(s.lo), s.up(z) - b * k(s.up); m = up - lo > .008; z, lo, up = z[m], lo[m], up[m]
        q = lambda y: s.S.punto(FI, np.stack([z, y], 1)); return unisci(s.sf(q(lo)), s.sf(q(up))[::-1])
    def giro(s, L, vista, passo=.01): return s.sf(s.lin(L, vista, True, passo))[:-1]
    # ---- fianco: parafango, porte, vetri, montanti
    def fianco(s):
        S, T, P, K = s.S, s.T, s.P, s.K; con = unisci(s.fb1[::-1], s.fk[::-1], s.mo1, s.mo2, s.po, s.fn2[::-1], s.c3, s.a3[::-1], s.so[::-1], s.a2[::-1], s.c2[::-1]); f = Falda(S, FI, con, (.24 * K['passo'], .062 * K['passo'])); s.vetrata(); V = T['vetri']; zr, zf = s.vz; pv = K['pareti']
        pp = T['porta']; ys = pp['y'] + P['y0'] - .17; bz, z1, z2 = P['bz'], P['zf'], P['zd']; ra = S.arco + pp['arco']; ar = lambda y: S.zp + math.sqrt(ra**2 - (y - P['wr'])**2); a1 = math.acos((z2 - S.zp) / ra) if abs(z2 - S.zp) < ra else math.pi / 2
        a0 = math.asin((ys + .06 - P['wr']) / ra); arc = [(S.zp + ra * math.cos(a), P['wr'] + ra * math.sin(a)) for a in np.linspace(a0, a1, 14)]
        g1 = s.sf(s.lin([(z1, float(s.lo(z1))), (z1, ys, pp['raggio']), (bz, ys)], FI)); g2 = s.sf(s.lin([(bz, float(s.lo(bz))), (bz, ys)], FI)); g3 = s.sf(s.lin([(bz, ys), (ar(ys + .06) - .0, ys, .05), *arc, (z2, float(s.lo(z2)))], FI))
        zz = np.linspace(z1, bz, 30); u1 = s.sf(S.punto(FI, np.stack([zz, s.up(zz)], 1))); zz = np.linspace(bz, z2, 24); u2 = s.sf(S.punto(FI, np.stack([zz, s.up(zz)], 1)))
        f.pezzo(unisci(g1, g2[::-1], u1[::-1]), 2); f.pezzo(unisci(g2, g3, u2[::-1]), 4)
        z = np.linspace(T['piega']['da'] + .12, T['piega']['a'] - .04, 40); y = S.pz(z); pg = s.sf(S.punto(FI, np.stack([z, y], 1)))
        if pv: f.linea(pg); f.linea(s.sf(S.punto(FI, np.stack([z, y - .016], 1))))
        f.regione(unisci(s.so, s.sf(S.punto(FI, np.stack([np.linspace(S.zp + ar(T['sottoporta']) - S.zp - pp['arco'], S.za - math.sqrt(S.arco**2 - (T['sottoporta'] + P['y0'] - .17 - P['wr'])**2), 12), np.full(12, T['sottoporta'] + P['y0'] - .17)], 1)))[::1]), col=PLAST) if 0 else None
        for g, l in ((g1, -1), (g2, 1), (g3, -1)): f.fuga(g, K['fuga'], l)
        f.regione(s.fascia(zr, zf, 0, 0, 60), col=LUCIDO); a, b = V['cornice']; m = V['montante']; gv = .004 if pv else 0; w = dict(col=LUCIDO, buio=.8)
        f.regione(s.fascia(bz + m, V['specchio'], a, b), pm=11, col=VETRO, giu=gv, muro=w); f.regione(s.fascia(z2 + .028, bz - m, a, b), pm=12, col=VETRO, giu=gv, muro=w); f.regione(s.fascia(zr, z2 - .024, a, b), pm=12, col=VETRO, giu=gv, muro=w)
        for (dz, y), zb, pz in zip(T['maniglie'], (bz, z2), (2, 4)): s.maniglia(f, zb + dz, y, pz)
        f.fuga(s.fk, K['fuga'], 1); f.fuga(s.c2, K['fuga'], 1); f.fuga(s.c3, K['fuga'], -1)
        f.fai(s.Z); s.archi_()
    def maniglia(s, f, z, y, pz):
        S = s.S; n = 20 if s.K['minuti'] else 10; a = np.linspace(0, 2 * math.pi, n, endpoint=False); f.regione(S.punto(FI, np.stack([z + .082 * np.cos(a), y + .030 * np.sin(a)], 1)), pm=1, col=BIANCO, giu=.011 if s.K['pareti'] else 0, buio=.42, muro=dict(pm=1, col=BIANCO, buio=.55))
        u = np.linspace(-1, 1, 9 if s.K['minuti'] else 4); c = S.punto(FI, np.stack([z + .098 * u, y + .004 + 0 * u], 1)); n = S.normale(c); h = .024 * (1 - np.abs(u)**5) + .0; r = .0115; G = []
        for i in range(len(u)): t = np.array([0, 1, 0]); t = t - n[i] * (t @ n[i]); t /= np.linalg.norm(t); k = r * (1 - .25 * u[i]**4); G.append([c[i] - t * k + n[i] * (h[i] - .010), c[i] - t * k * .8 + n[i] * h[i], c[i] + t * k * .8 + n[i] * h[i], c[i] + t * k + n[i] * (h[i] - .010)])
        s.Z.rete(np.array(G)[::-1], liscia=50, pm=1, pez=pz)
    # ---- archi: labbro in tinta, vano scuro; fondo
    def archi_(s):
        S, P = s.S, s.P; xi = .46; y1 = s.yb + .02
        for arc, zc in ((np.concatenate([s.a1, s.a2[1:]]), S.za), (np.concatenate([s.a3, s.a4[1:]]), S.zp)):
            if s.K['vani'] < 12: arc = arc[::2] if len(arc) % 2 else np.concatenate([arc[::2], arc[-1:]])
            c = np.array([0, P['wr'], zc]); L = arc - [.022, 0, 0]; r = arc - c; r[:, 0] = 0; r /= np.linalg.norm(r, axis=1)[:, None]; M = L + r * .012; M[:, 0] = L[:, 0] - .004; N = M.copy(); N[:, 0] = xi
            s.Z.rete(np.stack([L, arc]), pm=1, buio=.5); s.Z.rete(np.stack([N, M]), pm=0, col=NERO, buio=.6)
            q = np.array([xi, y1, zc]); s.Z.add([[q, a, b] for a, b in zip(N, N[1:])], pm=0, col=NERO, buio=.5)
        rz = lambda L, f: s.Z.rete(np.stack([L, [f(p) for p in L]]), pm=0, col=NERO, buio=.5); za, zp, ra = S.za, S.zp, S.arco
        rz(s.gm, lambda p: (min(p[0], xi), y1, za + ra - .01)); rz(s.so, lambda p: (xi, y1, p[2])); rz(s.gc[::-1], lambda p: (min(p[0], xi), y1, zp - ra + .01)); s.Z.quad((0, y1, za + ra), (0, y1, zp - ra), (xi, y1, zp - ra), (xi, y1, za + ra), pm=0, col=NERO, buio=.5)
    def sopra_(s):
        S, K, P, T = s.S, s.K, s.P, s.T; ax = lambda a, b: S.punto(AL, np.stack([np.zeros(12), np.linspace(a, b, 12)], 1)) * [0, 1, 1]
        co = unisci(s.ce, s.fk, s.fa, s.fd, s.sf(ax(s.fd[-1][2], s.ce[0][2]))); Falda(S, AL, co, (.16 * K['passo'], .15 * K['passo']), pez=1, centro=True).fai(s.Z)
        pa = unisci(s.ce[::-1], s.sf(ax(s.ce[0][2], s.vs[0][2])), s.vs, s.mo1[::-1]); f = Falda(S, AL, pa, (.16 * K['passo'], .15 * K['passo']), pm=0, col=LUCIDO, centro=True)
        x1 = np.linspace(0, 1, 16); zb = P['dA'] + .035; k = lambda x: T['vetro_curva'] * (x / P['W'])**2; xa = np.interp(S.F - zb - .10, s.mo1[::-1, 2], s.mo1[::-1, 0]) - .024; b = S.punto(AL, np.stack([xa * x1, S.F - zb - k(xa * x1)], 1)); t = s.vs[-1]; xt = t[0] - .020; c = S.punto(AL, np.stack([xt * x1, s.zv + .022 - k(xt * x1)], 1)); m = s.mo1; m = m[(m[:, 2] < b[-1][2] - .02) & (m[:, 2] > c[-1][2] + .02)] - [.022, 0, 0]; m = S.punto(AL, m[:, [0, 2]]) if len(m) else m
        f.regione(unisci(s.sf(b), m, s.sf(c)[::-1]) * [1, 1, 1], pm=10, col=VETRO); f.fai(s.Z)
        te = unisci(s.vs[::-1], s.sf(ax(s.vs[0][2], s.tf[0][2])), s.tf, s.mo2[::-1]); f = Falda(S, AL, te, (.16 * K['passo'], .24 * K['passo']), centro=True); f.fuga(s.mo2, .010, 1, col=NERO); f.fai(s.Z)
    def aperture(s, f, L, vista):
        for a in L:
            q = s.giro(a['q'], vista); pv = s.K['pareti'] or a.get('giu', 0) > .015; g = a.get('giu', 0) if pv else 0; col = a.get('col', NERO); f.regione(q, pm=a.get('pm', 0), col=col, giu=g, muro=dict(col=col, buio=.6))
            if s.K['stecche']:
                for y, h in a.get('stecche', ()):   # listelli dentro la griglia
                    uv = vista.a2(q); l, u = uv.min(0), uv.max(0); xx = np.linspace(0, u[0], 40); m = dentro(np.stack([xx + 1e-4, xx * 0 + y], 1), uv); xm = xx[m].max() - .004; e = np.linspace(0, xm, 9); f.regione(s.S.punto(vista, np.concatenate([np.stack([e, e * 0 + y - h / 2], 1), np.stack([e, e * 0 + y + h / 2], 1)[::-1]])), pm=0, col=PLAST, giu=g * .35, muro=dict(col=NERO, buio=.7))
            if 'fendi' in a:
                x, y, r = a['fendi']; n = 16 if s.K['minuti'] else 8; t = np.linspace(0, 2 * math.pi, n, endpoint=False); C = lambda r: s.S.punto(DA, np.stack([x + r * np.cos(t), y + r * np.sin(t)], 1)); f.regione(C(r), pm=0, col=(120, 124, 130), giu=g * .5); f.regione(C(r * .72), pm=2, col=(214, 220, 226), giu=g * .6)
    def targa(s, f, y, h, vista, tasca=0.):   # y centro, h mezza altezza
        q = lambda x0, x1, e=0: s.S.punto(vista, np.array([(x0, y - h - e), (x1, y - h - e), (x1, y + h + e), (x0, y + h + e)], float)); g = tasca - .006 if s.K['pareti'] else 0
        if s.K['minuti']: f.regione(q(0, .268, .008), col=PLAST, giu=tasca - .002)
        f.regione(q(0, .216), col=(232, 233, 228), giu=g, muro=dict(col=PLAST)); f.regione(q(.216, .260), col=(28, 66, 150), giu=g, muro=dict(col=PLAST))
    def muso(s):
        S, K, T = s.S, s.K, s.T; y0, y1 = s.gm[0][1], s.fd[-1][1]; yy = np.linspace(y0, y1, 40); ce = s.sf(S.punto(s.VM, np.stack([0 * yy, yy], 1)) * [0, 1, 1]); ce[-1] = s.fd[-1]; ce[0] = s.gm[0]
        con = unisci(ce, s.fd[::-1], s.fa[::-1], s.fb1, s.c2, s.a1[::-1], s.gm[::-1]); f = Falda(S, s.VM, con, (.12 * K['passo'], .06 * K['passo']), pez=6, centro=True)
        s.aperture(f, T['muso_ap'], s.VM); s.targa(f, *T['targa_ant'], DA); s.faro(f); f.fuga(s.fd, K['fuga'], -1); f.fai(s.Z)
    def faro(s, f):
        S, K = s.S, s.K; con = unisci(s.fa, s.fb2[::-1], s.fb1[::-1]); f.pezzo(con, 0); f.regione(con, col=LUCIDO, giu=0)
        c = s.VM.a2(con); m = c.mean(0)
        def ins(d):   # contorno rientrato di d
            p = con; n = S.normale(p); t = np.roll(p, -1, 0) - np.roll(p, 1, 0); b = np.cross(n, t); b /= np.linalg.norm(b, axis=1)[:, None]; q = p + b * d; return q if dentro(s.VM.a2(q), c).mean() > .5 else p - b * d
        q = ins(.010); f.regione(q, col=(58, 61, 66), giu=.020 if K['pareti'] else 0, muro=dict(col=LUCIDO, buio=.7))
    def coda(s):
        S, K, T = s.S, s.K, s.T; y0, y1 = s.gc[0][1], s.tf[0][1]; yy = np.linspace(y1, y0, 60); ce = s.sf(S.punto(s.VC, np.stack([0 * yy + math.pi, yy], 1)) * [0, 1, 1]); ce[0] = s.tf[0]; ce[-1] = s.gc[0]
        con = unisci(ce, s.gc, s.a4[::-1], s.c3[::-1], s.fn2, s.po[::-1], s.tf[::-1]); f = Falda(S, s.VC, con, (.12 * K['passo'], .06 * K['passo']), pez=7, centro=True)
        gi = s.sf(s.lin([T['portellone'][-1], *T['portellone_giu']], s.VC)); gi[0] = s.po[-1]; f.pezzo(unisci(s.tf[::-1] * 1, ce[ce[:, 1] > gi[-1][1]], gi[::-1], s.po[::-1]) if 0 else unisci(s.tf, s.po, gi, ce[ce[:, 1] > gi[-1][1] + .01][::-1]), 8)
        lu = s.giro(T['lunotto'], s.VC); f.regione(lu, col=LUCIDO); m = lu.mean(0); vi = [('r', a[1] - .028 * (a[1] > .1), a[2] + (.026 if a[2] < 1.2 else -.026), *a[3:]) for a in T['lunotto']]; f.regione(s.giro(vi, s.VC), pm=13, col=VETRO, giu=0)
        s.aperture(f, T['coda_ap'], s.VC); t = T['targa_post']; f.regione(s.giro(t['tasca'], s.VC), pm=1, col=BIANCO, giu=.014 if K['pareti'] else 0, buio=.75, muro=dict(pm=1, col=BIANCO, buio=.6)); s.targa(f, t['y'], .055, RE, .014 if K['pareti'] else 0)
        f.fuga(gi, K['fuga'], 1); s.fanale(f); f.fai(s.Z)
    def fanale(s, f):
        con = unisci(s.fn1, s.fn2); f.pezzo(con, 0); f.regione(con, pm=3, col=(128, 10, 16), giu=-.005 if s.K['pareti'] else 0, muro=dict(col=(60, 6, 9)))
