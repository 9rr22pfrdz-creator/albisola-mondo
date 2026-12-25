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
def prisma(Z, sez, x0, x1, **k):   # una sezione (z, y) qualunque tirata lungo x, chiusa ai due capi (non sulla mezzeria)
    s = np.array(sez, float); q = np.roll(s, -1, 0); s = s if (s[:, 0] * q[:, 1] - q[:, 0] * s[:, 1]).sum() > 0 else s[::-1]; A, B = [np.array([(x, y, z) for z, y in s]) for x in (x0, x1)]; n = len(s)
    for i in range(n): j = (i + 1) % n; Z.quad(A[i], B[i], B[j], A[j], **k)
    from mathutils import Vector; from mathutils.geometry import tessellate_polygon
    for a, b, c in tessellate_polygon([[Vector((z, y, 0)) for z, y in s]]):
        if (s[b][0] - s[a][0]) * (s[c][1] - s[a][1]) - (s[b][1] - s[a][1]) * (s[c][0] - s[a][0]) < 0: b, c = c, b
        Z.add([[B[a], B[c], B[b]]], **k); abs(x0) > 1e-6 and Z.add([[A[a], A[b], A[c]]], **k)
def letto(s):
    P, K, c = s.P, s.K, s.T['cassone']; L = {**dict(angolo=.045, spessa=.045, col_orlo=None, dentro=(46, 47, 50), nervi=6, prismi=(), traverse=()), **c['letto']}; F = P['L'] / 2; hi, lo = K['minuti'], K.get('lontana'); za_, zb_ = L['da'] if isinstance(L['da'], tuple) else (L['da'], L['da'])
    T = {k: v for k, v in s.T.items() if k not in ('cassone', 'dorso', 'gobbe', 'portellone_giu', 'fanale', 'fanale_dentro', 'fanali', 'lunotto', 'tergilunotto', 'coda_piega', 'solchi_c', 'muso_pianta', 'muso_spigoli')}; T.update({k: v for k, v in L.items() if k not in SUE})
    orlo = L['orlo'] if isinstance(L['orlo'], list) else [(0, L['orlo']), (P['L'], L['orlo'])]; ra = L['angolo']; T.update(tetto=orlo, tetto_bombe=0, vetro_curva=0, coda_angolo=L.get('coda_angolo', [(.2, ra), (2., ra)]), smusso=L.get('smusso', [(-F, .022), (F, .022)]), montante=[(-F, .012), (F, .012)], fanale=None, coda_giunto=L.get('coda_giunto', 90), lunotto=None, portellone_giu=None)
    cl = type(s); b = cl.__new__(cl); b.P, b.T, b.K = P, T, K; S = b.S = b.SV = type(s.S)(P, T); S.corda, S.torce, S.liscia, S.creste, S.versi = [getattr(s.S, k) for k in ('corda', 'torce', 'liscia', 'creste', 'versi')]
    b.Z, b.I, b.A, b.M, b.V = s.Z, s.I, s.A, s.M, s.V; b.VM, b.VC = s.VM, (Vista('giro', L['viste'][1]) if 'viste' in L else s.VC); b.bz, b.zf, b.zd, b.p3, b.cieca, b.co = s.bz, s.zf, s.zd, s.p3, s.cieca, s.co; b.ap = b.do = b.sbieco = None; b.avvisi, b.fari_, b.fanali_, b.telai = s.avvisi, [], [], []; b.file(); b.cl = {**s.cl, **L.get('clad', {})} if s.cl else None
    dy = S.dy; yb = b.yb = b.q(T['fondo']); g0 = b.g0 = math.degrees(math.asin((yb - P['wr']) / S.arco)); arco = lambda a0, a1: S.punto(FI, b.arco(S.zp, a0, a1)); b.a3, b.a4 = arco(g0, T['coda_giunto']), arco(T['coda_giunto'], 180 - g0)
    # l'orlo, dalla cabina allo spigolo di coda; e lo spigolo, che scende nel mezzo della curva fra fianco e sponda
    h = float(S.tet(P['L'] - .1)); ang = lambda y: (float(S.largo(y, -F + S.cod(y - dy) + ra)) - .29 * ra - .001, y - dy); zt = -F + float(S.cod(h - dy)) + .29 * ra; T['tetto_fine'] = zt; z = np.linspace(za_, zt, 120); t = b.bordo(z, .012 + (.27 * ra - .012) * passa(-(z - zt), -.10, 0)); b.mo2 = b.sf(t)
    T['portellone'] = [('r', *ang(y)) for y in np.linspace(h - .05, b.q(L['giu_angolo']), 5)]; b.dietro_(t)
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
    if lo: b.Z.quad((0, y1, min(za_, zb_)), (0, y1, -F + .15), (X - .05, y1, -F + .25), (X, y1, min(za_, zb_)), pm=0, col=NERO, buio=.5)
    else:
        k = dict(pm=0, col=SOTTO, buio=.8); gc = sfoltisci(b.gc[::-1], .03); q = np.stack([gc[:, 0] * .93, 0 * gc[:, 0] + y1, gc[:, 2] + np.minimum(zr - re + .01 - gc[:, 2], .20)], 1); b.Z.rete(np.stack([q, gc]), pez=7, **k); b.Z.rete(np.stack([np.stack([np.minimum(q[:, 0], xi), q[:, 1], 0 * q[:, 0] + zr - re + .01], 1), q]), **k)
        o = sfoltisci(so, .03); b.Z.rete(np.stack([np.stack([0 * o[:, 0] + xi, 0 * o[:, 0] + y1, o[:, 2]], 1), o]), **k); b.Z.quad((0, y1, zb_), (0, y1, zr - re), (xi, y1, zr - re), (xi, y1, zb_), **k)
    vano(s, b, L, t, h, zt, max(za_, zb_), fr); s.fanali_ += b.fanali_; s.letto = b
def vano(s, b, L, t, h, zt, z1, fr):   # l'orlo, le pareti di dentro, il pavimento, i passaruota, la faccia di dentro della sponda
    Z, K, S, P = s.Z, s.K, b.S, s.P; hi, lo = K['minuti'], K.get('lontana'); w = L['spessa']; yp = b.q(L['piano']); xs = L['sponda'][0]; tinta = dict(pm=1); co = tinta if L['col_orlo'] is None else dict(pm=0, col=L['col_orlo']); de = dict(pm=1) if L['dentro'] is None else dict(pm=0, col=L['dentro'])
    M = b.sf(t); zi = zt + w; z0 = float(M[0][2]); D = M * [0, 1, 1] + [0, 0, 0]; D[:, 0] = M[:, 0] - w; D[:, 2] = np.clip(D[:, 2], zi, z0 - w); xi = float(D[:, 0].min()); lu = 0 if L['col_orlo'] is None or lo else .008
    if lu: sez = [(.004, -.012), (.006, lu * .5), (0, lu), (-w, lu), (-w - .004, -.030)]; Z.rete(np.array([[(m[0] + a, m[1] + u, m[2]) for a, u in sez] for m in M[:-1]] + [[(M[-1][0] + a, M[-1][1] + u, zt - .002) for a, u in sez]]), liscia=30, **co)   # il bordo di plastica, che copre la piega della lamiera
    else: Z.rete(np.stack([M, D], 1), **co)
    d = np.array([[x, y, z] for x, y, z in D]); d[:, 0] = np.minimum(d[:, 0], xi + .02); Z.rete(np.stack([D - [0, .02, 0] if lu else D, d * [1, 0, 1] + [0, yp, 0]], 1), buio=.75, **de)   # parete di lato
    X = float(d[0][0]); q = z0 - w
    Z.quad((0, h, z0), (float(M[0][0]), h, z0), (float(D[0][0]), h, q), (0, h, q), **co); Z.quad((X, yp, q), (0, yp, q), (0, h, q), (float(D[0][0]), h, q), buio=.75, **de)   # parete davanti, col suo bordo
    if not lo: r = sfoltisci(fr, .02); Z.rete(np.stack([r, r * [0, 1, 1] + [0, 0, 0] + np.stack([r[:, 0] - .10, 0 * r[:, 0], 0 * r[:, 0]], 1)], 1), pm=0, col=NERO, buio=.5); Z.quad((0, yp - .05, z1), (P['W'] - .11, yp - .05, z1), (P['W'] - .11, h - .002, z1), (0, h - .002, z1), pm=0, col=NERO, buio=.5)   # la fessura verso la cabina, scura
    k = L['nervi'] if hi else 0; G = [(0, 0)]   # pavimento: piatto, o a costole per il lungo
    if k:
        u = X / (k + .5)
        for i in range(k): a = u * (i + .5); G += [(a - u * .16, 0), (a - u * .10, .012), (a + u * .10, .012), (a + u * .16, 0)]
    G.append((X, 0)); G = np.array(G); Z.rete([[(x, yp + y, zi) for x, y in G], [(x, yp + y, q) for x, y in G]], liscia=25, buio=.7, **de)
    if L.get('vasca'):
        l, xv, yv = L['vasca']; yv = b.q(yv); a, c = max(S.zp - l, zi), min(S.zp + l, q); e = .05 if not lo else 0; sez = [(a, yp), (a + e * .4, yv - e), (a + e * 1.6, yv), (c - e * 1.6, yv), (c - e * .4, yv - e), (c, yp)] if e else [(a, yp), (a, yv), (c, yv), (c, yp)]; A = np.array([[(x, y, z) for z, y in sez] for x in (xv, X + .02)])
        for i in range(len(sez) - 1): Z.quad(A[0][i], A[1][i], A[1][i + 1], A[0][i + 1], buio=.75, **de)
        for i in range(1, len(sez) - 1): Z.add([[A[0][0], A[0][i], A[0][i + 1]]], buio=.7, **de)
    # la sponda, dentro e in alto; e i due montanti che restano
    tf = sfoltisci(b.fc, .004); p = tf[tf[:, 0] <= xs + 1e-3]; xt = float(p[-1][0]); r = np.stack([p[:, 0], 0 * p[:, 0] + h, 0 * p[:, 0] + zi], 1); g = .004 if not lo else 0; Z.rete(np.stack([r, p]), pez=8, **(co if lu else tinta)); xt -= g
    Z.quad((0, yp, zi), (xt, yp, zi), (xt, h, zi), (0, h, zi), pez=8, buio=.75, **de); o = p[-1]; giu = float(b.sp[-1][1]); Z.quad((xt, giu, zi), (xt, giu, float(o[2])), (xt, h, float(o[2])), (xt, h, zi), pez=8, buio=.6, **tinta)
    r = tf[tf[:, 0] >= xs - 1e-3]; Z.rete(np.stack([np.stack([np.minimum(r[:, 0], xi + .01), 0 * r[:, 0] + h, 0 * r[:, 0] + zi], 1), r]), **(co if lu else tinta)); Z.quad((xt + g, yp, zi), (X, yp, zi), (X, h, zi), (xt + g, h, zi), buio=.75, **de)
    if not lo: Z.quad((xt + g, giu, float(o[2]) + .004), (xt + g, giu, zi), (xt + g, h, zi), (xt + g, h, float(o[2]) + .004), buio=.6, **tinta); Z.quad((0, yp - .002, zt + .006), (xt, yp - .002, zt + .006), (xt, yp - .002, zi), (0, yp - .002, zi), buio=.6, pm=0, col=NERO)   # le due battute, e il gradino che si vede a sponda aperta
    for sez, x0, x1, col, *l in L['prismi']:
        if not l or K.get(l[0]): prisma(Z, [(z, b.q(y)) for z, y in sez], x0, x1, **(tinta if col is None else dict(pm=0, col=col)))
    for sez, x, col, *l in L['traverse']:
        if not l or K.get(l[0]): prisma(Z, [(z, b.q(y)) for z, y in sez], 0, x, **(tinta if col is None else dict(pm=0, col=col)))
    y = b.q(b.T['targa_post']['y']); s.targa_p = S.punto(RE, [(0, y)])[0]; s.pick = dict(X=X + w, y0=yp, y1=h, z0=zt, z1=z0, sp=w); s.sponda_ = dict(z0=round(zt, 3), z1=round(zi, 3), y=round(giu, 3), alto=round(h, 3), sponda=1)
