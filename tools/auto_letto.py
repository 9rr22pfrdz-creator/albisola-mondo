# Il cassone dei pick-up (tratto cassone=dict(chiude, cabina, pareti, letto=dict(...))): dietro la cabina una seconda pelle, staccata di un dito, con le fiancate stampate che portano l'arco della ruota, la sponda, i fanali
# e il paraurti; dentro il vano aperto e vuoto, coi passaruota. È un'altra Auto più piccola, con gli stessi tratti della cabina (così la fiancata è la stessa curva) e i suoi per la coda, che scrive nelle stesse zuppe.
# Voci di letto:
#   da        la z del taglio verso la cabina: una, o (in alto, in basso) se pende. orlo: quota del bordo, una o [(d, y)...] metri dal muso. angolo: raggio degli spigoli in piedi in coda; giu_angolo: fin dove scende lo spigolo prima del paraurti
#   sponda    (x, y): mezza larghezza e quota bassa della sponda dietro, che è il pezzo 8 e si apre in giù. spessa: quanto è spessa lei e quanto sono larghi i bordi
#   piano     quota del pavimento; vasca=(mezza lunghezza, x di dentro, quota) i passaruota nel vano; col_orlo: colore del bordo (senza: in tinta); dentro: colore del vano, o None in tinta; nervi: quante costole ha il pavimento
#   prismi    [([(z, y)...], x0, x1, colore o None in tinta[, livello])]: pezzi in più tirati di traverso (arco dietro la cabina, tubi, ganci), uno per lato; come le scatole di cassone, che valgono anche qui
#   traverse  [([(z, y)...], x, colore[, livello])]: lo stesso, interi da -x a x
#   e tutti i tratti che cambiano dietro: coda, coda_curva, coda_angolo, smusso, fanali, coda_ap, targa_post, coda_paraurti, coda_fuga, coda_giunto, fondo, paraurti, fianco_ap, clad...
from auto_base import *
from auto_tinte import *
FI, RE, AL = Vista('fianco'), Vista('dietro'), Vista('alto')
SUE = 'da orlo angolo giu_angolo sponda spessa piano vasca col_orlo dentro nervi prismi traverse'.split()
def prisma(Z, sez, x0, x1, lo=False, **k):   # una sezione (z, y) qualunque tirata lungo x, chiusa ai due capi (non sulla mezzeria); da lontano senza le facce davanti e sotto, contro la cabina e sul bordo
    s = np.array(sez, float); q = np.roll(s, -1, 0); s = s if (s[:, 0] * q[:, 1] - q[:, 0] * s[:, 1]).sum() > 0 else s[::-1]; A, B = [np.array([(x, y, z) for z, y in s]) for x in (x0, x1)]; n = len(s)
    for i in range(n):
        j = (i + 1) % n; dz, dy = s[j] - s[i]; lo and (dz > abs(dy) or dy > abs(dz) * 2 and s[i][0] > s[:, 0].mean()) or Z.quad(A[i], B[i], B[j], A[j], **k)
    from mathutils import Vector; from mathutils.geometry import tessellate_polygon
    for a, b, c in tessellate_polygon([[Vector((z, y, 0)) for z, y in s]]):
        if (s[b][0] - s[a][0]) * (s[c][1] - s[a][1]) - (s[b][1] - s[a][1]) * (s[c][0] - s[a][0]) < 0: b, c = c, b
        Z.add([[B[a], B[c], B[b]]], **k); abs(x0) > 1e-6 and Z.add([[A[a], A[b], A[c]]], **k)
def letto(s):
    P, K, c = s.P, s.K, s.T['cassone']; L = {**dict(angolo=.045, spessa=.045, col_orlo=None, dentro=(46, 47, 50), nervi=6, prismi=(), traverse=()), **c['letto']}; F = P['L'] / 2; hi, lo = K['minuti'], K.get('lontana'); za_, zb_ = L['da'] if isinstance(L['da'], tuple) else (L['da'], L['da'])
    T = {k: v for k, v in s.T.items() if k not in ('cassone', 'dorso', 'gobbe', 'portellone_giu', 'fanale', 'fanale_dentro', 'fanali', 'lunotto', 'tergilunotto', 'coda_piega', 'solchi_c', 'muso_pianta', 'muso_spigoli')}; T.update({k: v for k, v in L.items() if k not in SUE})
    orlo = L['orlo'] if isinstance(L['orlo'], list) else [(0, L['orlo']), (P['L'], L['orlo'])]; vivo = K.get('angolo_letto'); ra = L['angolo']; T.update(tetto=orlo, tetto_bombe=0, vetro_curva=0, coda_angolo=[(0, vivo), (3., vivo)] if vivo else L.get('coda_angolo', [(.2, ra), (2., ra)]), smusso=L.get('smusso', [(-F, .022), (F, .022)]), montante=[(-F, .012), (F, .012)], fanale=None, coda_giunto=L.get('coda_giunto', 90), lunotto=None, portellone_giu=None)
    cl = type(s); b = cl.__new__(cl); b.P, b.T, b.K = P, T, K; S = b.S = b.SV = type(s.S)(P, T); S.corda, S.torce, S.liscia, S.creste, S.versi = [getattr(s.S, k) for k in ('corda', 'torce', 'liscia', 'creste', 'versi')]
    S.vivo, S.vivo_alto, S.rientro = vivo, 1, K.get('rientro_letto', 0)
    b.Z, b.I, b.A, b.M, b.V = s.Z, s.I, s.A, s.M, s.V; b.VM, b.VC = s.VM, (Vista('giro', L['viste'][1]) if 'viste' in L else s.VC); b.bz, b.zf, b.zd, b.p3, b.cieca, b.co = s.bz, s.zf, s.zd, s.p3, s.cieca, s.co; b.ap = b.do = b.sbieco = None; b.avvisi, b.fari_, b.fanali_, b.telai = s.avvisi, [], [], []; b.file(); b.cl = {**s.cl, **L.get('clad', {})} if s.cl else None
    dy = S.dy; yb = b.yb = b.q(T['fondo']); g0 = b.g0 = math.degrees(math.asin((yb - P['wr']) / S.arco)); arco = lambda a0, a1: S.punto(FI, b.arco(S.zp, a0, a1)); b.a3, b.a4 = arco(g0, T['coda_giunto']), arco(T['coda_giunto'], 180 - g0)
    # l'orlo, dalla cabina allo spigolo di coda; e lo spigolo, che scende nel mezzo della curva fra fianco e sponda
    h = float(S.tet(P['L'] - .1)); ang = lambda y: (float(S.largo(y, -F + S.cod(y - dy) + ra)) - .29 * ra - .001, y - dy); zt = -F + float(S.cod(h - dy)) + .29 * ra + .010; T['tetto_fine'] = zt; z = np.linspace(za_, zt, 120); t = b.bordo(z, .012 + (.27 * ra - .012) * passa(-(z - zt), -.10, 0) + .010 * passa(-(z - zt), -.03, 0)); b.mo2 = b.sf(t)
    T['portellone'] = [('r', *ang(y)) for y in np.linspace(h - .055, b.q(L['giu_angolo']), 5)]; b.dietro_(t)
    if b.cl: b.c3, b.i3 = b.incrocio(b.c3, S.zp)
    fr = S.punto(FI, np.stack([np.linspace(zb_, za_, 60), np.linspace(yb, t[0][1], 60)], 1)); fr[-1] = t[0]; fr = b.tagli(fr, b.rf); zz = np.linspace(zb_, b.a3[0][2], 20); so = b.sf(S.punto(FI, np.stack([zz, yb + 0 * zz], 1))); so[0], so[-1] = fr[0], b.a3[0]
    # la fiancata
    con = unisci(fr, b.mo2, b.po, b.fn2[::-1], b.c3, b.a3[::-1], so[::-1]); f = Falda(S, FI, con, (.42, 1)); f.unico = not K['fuga']; n = K['passo']; K['pareti'] and f.onda(S.labbro, .55); da, a = max(T['piega']['da'] + .24, -F + .28), min(za_, zb_) - .06; Zc = np.arange(round(.06 - F, 4), a, .125 * n); zp = Zc[Zc > da]
    if K['piega'] and T['piega']['forte']: z = np.concatenate([[da], zp[zp > da + .05]]); q = fr[int(np.abs(fr[:, 1] - S.pz(fr[:, 2])).argmin())]; f.linea(np.concatenate([S.punto(FI, np.stack([z, S.pz(z)], 1)), q[None]]), viva=T['piega']['forte'] > 0)
    if K['fuga']:
        for u, k in S.spi:
            z0, z1 = k['da'] + .2 * k['sfuma'], min(k['a'] - .2 * k['sfuma'], a); z = np.arange(z0, z1, .06 * n)
            if len(z) > 3: p = S.punto(FI, np.stack([z, u(z)], 1), vuoto=True); f.linea(p[~np.isnan(p).any(1)], viva=k['forte'] > 0)
    if K['anelli']: b.anelli(f, S.zp, g0, T['coda_giunto'])
    if K['piega'] and len(zp): f.trama(np.stack([S.punto(FI, np.stack([zp, S.pz(zp) + d], 1)) for d in K['piega']]), .012 * n)
    if K['file']: f.trama(np.stack([S.punto(FI, np.stack([Zc, q(Zc) + 0 * Zc], 1), vuoto=True) for q in b.rf[:len(K['file'])]]), .030 * n)
    b.aperture(f, T.get('fianco_ap', ()), FI); b.cl and b.archi_clad(f, b.a3, b.c3, b.i3, S.zp); b.fuga(f, b.c3[b.ip:], -1); b.f_fia = f.fai(b.Z)
    # la sponda: il pezzo 8, dall'orlo alla sua quota bassa; il contorno prende un punto suo sull'orlo
    xs, ys = L['sponda']; ys = b.q(ys); q = np.linspace(0, 1, 60); tf = S.punto(AL, np.stack([t[-1][0] * q, zt - .006 + .006 * q**2], 1)); tf[-1] = t[-1]; tf[0][0] = 0; i = int(np.abs(tf[:, 0] - xs).argmin()); b.tf = b.fc = b.sf(tf, tf[i]); g = b.lin([('r', tf[i][0], h - dy - .035), ('r', xs, ys - dy, .02), ('r', 0, ys - dy)], b.VC); g[-1][0] = 0; b.sp = b.sf(np.concatenate([tf[i:i + 1], g])); b.coda()
    pa = s.T.get('passaruota', .405); xi = round(P['W'] - (pa[1] if isinstance(pa, (tuple, list)) else pa), 4); b.arco_(np.concatenate([b.a3, b.a4[1:]]), S.zp, xi)
    # sotto: il bordo che gira in dentro e il fondo scuro, come nelle altre
    y1 = yb + .02; zr, re = S.zp, S.arco; X = round(P['W'] - .125, 4)
    if not lo:
        k = dict(pm=0, col=SOTTO, buio=.8); gc = sfoltisci(b.gc[::-1], .03); q = np.stack([gc[:, 0] * .93, 0 * gc[:, 0] + y1, gc[:, 2] + np.minimum(zr - re + .01 - gc[:, 2], .20)], 1); b.Z.rete(np.stack([q, gc]), pez=7, **k); b.Z.rete(np.stack([np.stack([np.minimum(q[:, 0], xi), q[:, 1], 0 * q[:, 0] + zr - re + .01], 1), q]), **k)
        o = sfoltisci(so, .03); b.Z.rete(np.stack([np.stack([0 * o[:, 0] + xi, 0 * o[:, 0] + y1, o[:, 2]], 1), o]), **k); b.Z.quad((0, y1, zb_), (0, y1, zr - re), (xi, y1, zr - re), (xi, y1, zb_), **k)
    vano(s, b, L, t, h, zt, max(za_, zb_), fr); s.fanali_ += b.fanali_; s.letto = b
def gira(Z, q, punto, segno=1):   # versa una zuppa nell'altra girando ogni pezzo perché guardi verso il punto (segno -1: via dal punto)
    for i, p in enumerate(q.p):
        n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
        if (n * (np.array(punto, float) - p.mean(1))).sum() * segno < 0: q.p[i], q.n[i], q.c[i], q.b[i] = p[:, ::-1], -q.n[i][:, ::-1], q.c[i][:, ::-1], q.b[i][:, ::-1]
    Z.unisci(q)
def vano(s, b, L, t, h, zt, z1, fr):   # l'orlo, le pareti di dentro, il pavimento, i passaruota, la faccia di dentro della sponda
    K, S, P = s.K, b.S, s.P; hi, lo = K['minuti'], K.get('lontana'); w = 0 if lo else L['spessa']; yp = b.q(L['piano']); xs = L['sponda'][0]; tinta = dict(pm=1); lamiera = L['col_orlo'] is None or lo; co = tinta if L['col_orlo'] is None else dict(pm=0, col=L['col_orlo']); de = dict(pm=1) if L['dentro'] is None else dict(pm=0, col=L['dentro'])
    M = b.sf(t); M = M[[0, len(M) // 2, -1]] if lo else M; zi = zt + w; z0 = float(M[0][2]); q = z0 - w; Mz = np.interp(np.clip(M[:, 2], zi, q), M[::-1, 2], M[::-1, 0]); D = np.stack([Mz - w, M[:, 1], np.clip(M[:, 2], zi, q)], 1); X = float(D[:, 0].min()) - .012; cen = (0, h, (zi + q) / 2); su, dentro_, fuori = Zuppa(), Zuppa(), Zuppa()
    # il bordo in alto: lamiera piegata, o un mancorrente di plastica che la copre
    if lo: pass   # da lontano pareti senza spessore
    elif lamiera: su.rete(np.stack([M, D], 1), **co)
    else: sez = [(.004, -.012), (.006, .004), (0, .008), (-w, .008), (-w - .004, -.030)] if hi else [(.006, -.012), (.002, .008), (-w, .008), (-w - .004, -.030)]; su.rete(np.array([[(m[0] + (D[j][0] + w - m[0] if a < -.01 else 0) + a, m[1] + u, D[j][2] if a < -.01 else m[2] + .002 * (j == len(M) - 1)) for a, u in sez] for j, m in enumerate(M)]), liscia=30, **co)
    x0 = float(M[0][0]); x1 = float(D[0][0]); lo or su.quad((0, h, z0), (x0, h, z0), (x1, h, q), (0, h, q), **co)
    # le pareti: di lato (interrotte sopra il passaruota, se no ci passa la gomma) e davanti
    va = L.get('vasca') if not lo else None; T = np.interp
    if va: l, xv, yv = va; yv = b.q(yv); a, c = min(S.zp + l, q - .01), max(S.zp - l, zi + .01)
    if va: e = .05; sez = [(c, yp), (c + e * .4, yv - e), (c + e * 1.6, yv), (a - e * 1.6, yv), (a - e * .4, yv - e), (a, yp)] if hi else [(c, yp), (c + .03, yv), (a - .03, yv), (a, yp)]
    z = np.unique(np.concatenate([[q, zi], [v for v, y in sez] if va else [], D[(D[:, 2] < q - .02) & (D[:, 2] > zi + .02), 2]]))[::-1]; x = T(z, D[::-1, 2], D[::-1, 0]); pie = T(z, *np.transpose(sez)) if va else yp + 0 * z; dentro_.rete(np.array([[(p, h - (0 if lamiera else .02), v), (X, y, v)] for p, v, y in zip(x, z, pie)]), buio=.75, **de)
    dentro_.quad((X, yp, q), (0, yp, q), (0, h, q), (x1, h, q), buio=.75, **de)
    # il pavimento, piatto o a costole per il lungo
    k = L['nervi'] if hi else 0; G = [(0, 0)]; xf = xv if va else X; u = xf / (k + .5)
    for i in range(k): m = u * (i + .5); G += [(m - u * .16, 0), (m - u * .10, .012), (m + u * .10, .012), (m + u * .16, 0)]
    G.append((xf, 0)); dentro_.rete([[(x, yp + y, zi) for x, y in G], [(x, yp + y, q) for x, y in G]], liscia=25, buio=.7, **de)
    if va: [dentro_.quad((xv, yp, v), (X, yp, v), (X, yp, w_), (xv, yp, w_), buio=.7, **de) for v, w_ in ((zi, c), (a, q))]   # sotto i passaruota il piano non c'è: è il posto della gomma
    gira(s.Z, su, (0, 50, cen[2])); gira(s.Z, dentro_, cen)
    if va:   # i passaruota: due scatole smussate contro le fiancate
        A = np.array([[(x, y, z) for z, y in sez] for x in (xv, X + .012)]); n = len(sez)
        for i in range(n - 1): fuori.quad(A[0][i], A[1][i], A[1][i + 1], A[0][i + 1], buio=.75, **de)
        for i in range(1, n - 1): fuori.add([[A[0][0], A[0][i], A[0][i + 1]]], buio=.7, **de)
        gira(s.Z, fuori, (X, yp, (a + c) / 2), -1)
    # la sponda in alto e dentro, e i due montanti che restano
    tf = b.fc if not lo else b.fc[[0, int(np.abs(b.fc[:, 0] - b.sp[0][0]).argmin()), -1]]; i = int(np.abs(tf[:, 0] - b.sp[0][0]).argmin()); p, r = tf[:i + 1], tf[i:]; g = 0 if lo else .004; xt = float(p[-1][0]) - g; zo = float(p[-1][2]); giu = float(b.sp[-1][1]); su, dentro_ = Zuppa(), Zuppa(); H = 0 if lamiera else .008
    bordo = lambda r, xm, **k: su.rete(np.stack([np.stack([np.minimum(r[:, 0], xm), 0 * r[:, 0] + h + H, 0 * r[:, 0] + zi], 1), r + [0, H, .001]], 1), **k); lo or (bordo(p, xt, pez=8, **co), bordo(r, x1, **co)); gira(s.Z, su, (0, 50, zt))
    dentro_.quad((0, yp, zi), (xt, yp, zi), (xt, h + H, zi), (0, h + H, zi), pez=8, buio=.75, **de); dentro_.quad((xt + g, yp, zi), (X, yp, zi), (x1, h + H, zi), (xt + g, h + H, zi), buio=.75, **de); gira(s.Z, dentro_, cen)
    if not lo:
        fi, me, bu = Zuppa(), Zuppa(), Zuppa(); fi.quad((xt, giu, zi), (xt, giu, zo), (xt, h, zo), (xt, h, zi), pez=8, buio=.6, **tinta); gira(s.Z, fi, (9, h, zi)); me.quad((xt + g, giu, zo + .004), (xt + g, giu, zi), (xt + g, h, zi), (xt + g, h, zo + .004), buio=.6, **tinta); gira(s.Z, me, (0, h, zi))
        bu.quad((0, yp - .002, zt + .006), (xt, yp - .002, zt + .006), (xt, yp - .002, zi), (0, yp - .002, zi), buio=.6, pm=0, col=NERO); m = s.T['cassone']['chiude'] + .01; bu.quad((0, h - .05, z0 - .01), (P['W'] - .11, h - .05, z0 - .01), (P['W'] - .11, h - .05, m), (0, h - .05, m), pm=0, col=NERO, buio=.4); gira(s.Z, bu, (0, 50, zt))
        r = sfoltisci(fr, .02); da = Zuppa(); da.rete(np.stack([r, np.stack([r[:, 0] - .10, r[:, 1], r[:, 2]], 1)], 1), pm=0, col=NERO, buio=.5); da.quad((0, yp - .05, z1), (P['W'] - .11, yp - .05, z1), (P['W'] - .11, h - .002, z1), (0, h - .002, z1), pm=0, col=NERO, buio=.5); gira(s.Z, da, (0, yp, 50))   # la fessura verso la cabina, scura, con un fondo
    ril = []
    for x0, sez, x1, col, *l in [(p[1], p[0], *p[2:]) for p in L['prismi']] + [(0, *p) for p in L['traverse']]:
        if l and not K.get(l[0]): continue   # 'fuga': guidata e vicina; 'minuti': solo guidata; 'lontana': solo da lontano
        sez = [(z, b.q(y)) for z, y in sez]; prisma(s.Z, sez, x0, x1, lo, **(tinta if col is None else dict(pm=0, col=col))); (not l or l[0] == 'fuga') and ril.append((x0, x1, sez))
    y = b.q(b.T['targa_post']['y']); s.targa_p = S.punto(RE, [(0, y)])[0]; s.pick = dict(X=X + w, y0=yp, y1=h, z0=zt, z1=z0, sp=w, ril=ril, vasca=va and (xv, c, a, yv)); s.sponda_ = dict(z0=round(zt, 3), z1=round(zi, 3), y=round(giu, 3), alto=round(h, 3), sponda=1)
def sopra(k, g, y):   # la quota di quello che sta sopra il cassone (l'arco dietro la cabina, i passaruota) nella tabella dell'altezza
    for x0, x1, s in k.get('ril', ()):
        q = np.array(s + s[:1], float); z0, z1 = q[:, 0].min(), q[:, 0].max(); gz = np.where((g[:, 1] > z0 - .055) & (g[:, 1] < z1 + .055) & (z1 - z0 < .06), (z0 + z1) / 2, g[:, 1])   # un tubo più sottile del passo della tabella si allarga alle due file accanto
        for i in np.nonzero((np.abs(g[:, 0]) >= x0 - .001) & (np.abs(g[:, 0]) <= x1 + .001))[0]:
            Y = [a[1] + (c[1] - a[1]) * (gz[i] - a[0]) / (c[0] - a[0]) for a, c in zip(q, q[1:]) if min(a[0], c[0]) <= gz[i] <= max(a[0], c[0]) and abs(a[0] - c[0]) > 1e-6]; y[i] = max([y[i], *(v + .012 for v in Y)])
    if k.get('vasca'): xv, a, c, yv = k['vasca']; m = (np.abs(g[:, 0]) > xv) & (np.abs(g[:, 0]) < k['X'] - k['sp']) & (g[:, 1] > a + .03) & (g[:, 1] < c - .03); y[m] = np.maximum(y[m], yv + .012)
