# Scocca `camion`: autocarro con la furgonatura e autopompa. Una cabina avanzata squadrata, staccata dal cassone: sotto il parabrezza uno scudo di lamiera che stringe verso il basso, due feritoie larghe, e il paraurti
# scuro alto e quadro che sporge di dieci centimetri coi fari dentro. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py, i pezzi fuori dalla cabina in tools/auto_riporti.py.
from auto_tinte import *
FERRO, PLA, ALLU, GRIGIO = (46, 47, 50), (38, 39, 42), (176, 179, 183), (120, 123, 128)
SHAPES = {
    'camion': dict(L=7.2, W=1.14, hh=1.5, hb=1.62, hr=2.56, dA=.215, dB=.47, eC=5.3, eD=5.22, yD=1.14, fa=1.2, ra=1.7, wr=.46, y0=.42, tw=.9, nose=.5, tail=.03, bed=.1, box=True, cap=True, cargo=3.3, bz=2.02, zf=3.27),
}
def riga(p, largo=.007):   # una riga sottile lungo i punti dati (vista, x, y): il contorno di una fessura disegnata
    n = []
    for i in range(len(p)): a, b = p[max(i - 1, 0)], p[min(i + 1, len(p) - 1)]; dx, dy = b[1] - a[1], b[2] - a[2]; l = (dx * dx + dy * dy)**.5 * 2 / largo; n.append((-dy / l, dx / l))
    return [(v, x + a, y + b) for (v, x, y), (a, b) in zip(p, n)] + [(v, x - a, y - b) for (v, x, y), (a, b) in [*zip(p, n)][::-1]]
def specchi(x, col=PLA, pez=2):   # i due specchi neri, grande e grandangolare, su due bracci di tubo che escono dal montante della porta
    return [dict(t='scatola', x=(1.135, 1.305), y=(1.66, 2.00), z=(3.18, 3.29), smusso=.034, lungo='y', col=col, pez=pez), dict(t='scatola', x=(1.135, 1.300), y=(2.035, 2.215), z=(3.18, 3.28), smusso=.034, lungo='y', col=col, pez=pez),
        dict(t='lastra', p=[(1.150, 1.68, 3.176), (1.150, 1.98, 3.176), (1.290, 1.98, 3.176), (1.290, 1.68, 3.176)], pm=22, col=(150, 162, 176), pez=pez), dict(t='lastra', p=[(1.150, 2.05, 3.176), (1.150, 2.20, 3.176), (1.285, 2.20, 3.176), (1.285, 2.05, 3.176)], pm=22, col=(150, 162, 176), pez=pez),
        dict(t='scatola', x=(1.135, 1.302), y=(1.66, 2.21), z=(3.18, 3.285), via='xyY', col=col, liv='l'), dict(t='lastra', p=[(x - .06, 1.46, 3.20), (1.22, 1.68, 3.23), (x - .06, 1.60, 3.20)], doppia=1, col=col, liv='l'), dict(t='tubo', p=[(x - .06, 1.50, 3.20), (1.16, 1.50, 3.25), (1.215, 1.56, 3.25), (1.215, 1.68, 3.24)], r=.016, lati=(6, 3), col=col, pez=pez), dict(t='tubo', p=[(x - .12, 2.27, 3.16), (1.14, 2.29, 3.23), (1.215, 2.25, 3.23), (1.215, 2.19, 3.23)], r=.016, lati=(6, 3), col=col, pez=pez)]
def faccia(col, su=0, altro=(), bocca=(.485, .612)):   # mascherina e paraurti: col la tinta del paraurti, su: di quanto è più alto, bocca: quota della presa bassa
    return [dict(q=[('d', 0, .978 + su), ('d', .80, .978 + su), ('f', 3.36, .985 + su), ('f', 3.30, .985), ('f', 2.70, .985), ('f', 2.70, .40), ('d', 0, .43)], col=col, lontana=1),
        dict(q=[('d', 0, .982 + su), ('d', .575, .982 + su, .01), ('d', .600, 1.050 + su, .02), ('d', 0, 1.045 + su)], col=NERO, giu=.02, buio=.7),   # la fessura scura fra paraurti e scudo
        dict(q=[('d', 0, 1.110 + su * .7), ('d', .425, 1.112 + su * .7, .015), ('d', .440, 1.158 + su * .7, .02), ('d', 0, 1.154 + su * .7)], col=NERO, giu=.025), dict(q=[('d', 0, 1.186 + su * .7), ('d', .455, 1.190 + su * .7, .015), ('d', .470, 1.236 + su * .7, .02), ('d', 0, 1.230 + su * .7)], col=NERO, giu=.025, lontana=1),   # le due feritoie dello scudo
        dict(q=[('d', .800, 1.030 + su, .02), ('d', .895, 1.045 + su, .02), ('d', .925, 1.200 + su * .5, .05), ('d', .905, 1.370, .03), ('d', .880, 1.392, .02), ('d', .845, 1.300, .08)], col=NERO, giu=.03, stecche=[(1.10 + su, .014), (1.17 + su * .7, .014), (1.24 + su * .4, .014), (1.31, .014)], lontana=1),   # le prese a goccia sugli spigoli
        dict(q=riga([('d', .612, 1.052 + su), ('d', .668, 1.076 + su), ('d', .712, 1.135 + su * .8), ('d', .758, 1.225 + su * .5), ('d', .800, 1.315), ('d', .838, 1.392), ('d', .856, 1.420)], .008), col=FUGA, solo='fuga'), dict(q=riga([('d', 0, 1.392), ('d', .30, 1.396), ('d', .60, 1.410), ('d', .79, 1.428)], .007), col=FUGA, solo='minuti'),   # il contorno dello scudo
        dict(q=[('d', 0, bocca[0]), ('d', .395, bocca[0] + .004, .02), ('d', .432, bocca[1] + .002, .03), ('d', 0, bocca[1])], col=NERO, giu=.035, stecche=[(bocca[0] + (bocca[1] - bocca[0]) * k, .012) for k in (.36, .68)], scol=(58, 59, 62)),   # la bocca sotto la targa
        *[dict(ovale=(x, y, .017, .017), col=NERO, giu=.006, solo='minuti') for x, y in ((.452, .835 + su), (.452, .705))],
        dict(q=[('f', 3.325, .555, .03), ('f', 3.00, .555, .03), ('f', 3.045, .825, .04), ('f', 3.30, .825, .04)], col=NERO, giu=.06, solo='fuga', stecche=[(.690, .030)], scol=ALLU), *altro]   # il gradino per salire
def faro(dx=0., dy=0.):   # due parabole affiancate, la barretta in piedi verso il fianco e sotto la fila della freccia
    d = lambda x, y, *z: ('d', x + dx, y + dy, *z); return [dict(q=[d(.532, .622, .025), d(.898, .622, .025), d(.898, .815, .03), d(.532, .808, .03)], fondo='antracite', giu=.030, pezzo=6, pezzi=[dict(t='parabola', p=(.612 + dx, .738 + dy), r=.063, lontana=1), dict(t='parabola', p=(.752 + dx, .738 + dy), r=.063),
        dict(t='guida', linea=[d(.866, .660), d(.866, .790)], largo=.018), dict(t='cubi', linea=[d(.560, .648), d(.832, .648)], n=7, lato=(.030, .021), luce='ambra')])]
def lato(col, *altro):   # il parafango e il pannello nero sotto lo specchio
    return [dict(q=[('f', 3.32, .43), ('f', 3.32, .985), ('f', 1.90, .985), ('f', 1.705, .93), ('f', 1.705, .43)], col=col, lontana=1), dict(q=[('f', 3.262, 1.13, .02), ('f', 3.13, 1.13, .03), ('f', 3.09, 1.56, .02), ('f', 3.262, 1.52, .02)], col=LUCIDO, lontana=1), *altro]
_b = [(0, .016, .20), (.470, .018), (.498, .002), (.91, .026, .03), (1.06, .150)]   # la pianta del paraurti: in mezzo rientra, ai lati due blocchi in fuori coi fari
_s = [(0, 0, .20), (.470, .011), (.498, .0115), (.80, .018, .03), (1.0, .185)]   # e quella dello scudo
TRATTI = {
    'camion': dict(
        base=dict(y0=.42, hr=2.56),
        cintura=[(-3.6, 1.62), (2.2, 1.62), (2.8, 1.60), (3.1, 1.55), (3.6, 1.48)],
        fianco=[(.42, .925), (.60, .935), (.80, .935), (1.0, .922), (1.10, .908), (1.22, .884), (1.32, .862), (1.369, .845), (1.45, .82)],
        pianta=[(-3.6, .985), (1.7, .985), (2.0, 1.0), (3.0, 1.0), (3.6, .985)], pianta_alta=[(-3.6, .985), (1.7, .985), (2.0, 1.0), (3.0, 1.0), (3.6, .985)],
        muso=[(.42, .030), (.47, .008), (.52, 0), (.88, 0), (.925, .008), (.950, .040), (.972, .086), (1.0, .092), (1.25, .098), (1.42, .105), (1.47, .118), (1.505, .155), (1.54, .180), (2.6, .28)],
        muso_curva=(.060, 2.0), muso_pianta=dict(sezioni=[(.44, _b), (.92, _b), (1.01, _s), (1.48, [(0, 0, .20), (.470, .0085), (.498, .009), (.890, .030, .03), (1.0, .100)])], curva=.02), muso_spigoli=[dict(p=[(.500, .858), (.905, .858)], forte=.013, su=.075, giu=.012, sfuma=(.02, .05))], muso_angolo=[(.42, .07), (.88, .08), (1.0, .11), (1.5, .13)],
        cofano=[(0, 1.10), (.06, 1.25), (.10, 1.42), (.122, 1.476), (.15, 1.493), (.185, 1.503), (.24, 1.517), (.6, 1.60)],
        cofano_bombe=-.020, nervatura=None,
        tetto=[(.10, 1.220), (.200, 1.500), (.27, 1.780), (.350, 2.100), (.42, 2.380), (.45, 2.455), (.51, 2.515), (.70, 2.550), (1.1, 2.560), (1.7, 2.555), (2.1, 2.535)],
        tetto_bombe=.034, vetro_curva=.125, viste=((2.55, 2.2), (2.75, 2.2)), mezzo_punti=40,
        coda=[(.42, 5.30), (2.30, 5.30), (2.45, 5.33), (2.56, 5.42)], coda_curva=(.02, 2.5), coda_angolo=[(.4, .06), (2.5, .08)],
        smusso=[(-3.6, .09), (2.2, .09), (3.0, .09), (3.6, .10)],
        archi=(.006, .010, .002), labbro=(.014, .006), labbro_col=PLA, piega=dict(z=[(1.7, 1.42), (2.9, 1.40), (3.6, 1.36)], forte=.006, da=1.6, a=3.4), solchi=(), fondo=.46,
        cofano_filo=dict(d=[(3.0, .100), (3.320, .100), (3.30, .070)], punti=[('t', .90, 3.386, .05), ('t', .75, 3.412, .08), ('t', .60, 3.424, .08), ('t', .30, 3.440, .10), ('t', 0, 3.445)], punta=3.300, angolo=('t', .75, 3.412)), cofano_chiuso=1, vetro_basso=.016,
        montante=[(1.6, .060), (2.8, .060), (3.4, .055)], angolo_vetro=.905,
        faro=None, muso_giunto=24, muso_fuga=(.190, -.170, .010),
        fari=faro(),
        portellone=[('r', .900, 2.35), ('r', .960, 1.80), ('r', .960, 1.0)], fanale=None, fanale_giunto=2, coda_giunto=90, coda_fuga=(.008, -.40), fanali=[], lunotto=None, tetto_fine=1.82,
        vetri=dict(sopra=[(1.8, .135), (2.8, .130), (3.4, .105)], chiude=(2.060, 2.110), spigolo=.030, inclina=0, barra=.036, cornice=(.016, .018), montante=.030, telaio=.014),
        porta=dict(y=1.02, raggio=.06, arco=.045), maniglie=[(.120, 1.22)], maniglia_col=NERO, sottoporta=None,
        specchio=dict(p=(1.22, 1.83, 3.235), l=(.17, .34, .11), col=PLA, nudo=1),
        muso_ap=faccia(PLA), targa_ant=(.70, .055),
        coda_ap=(dict(q=[('r', 0, .44), ('r', 1.0615, .44), ('r', 1.0500, .93), ('r', 0, .93)], col=PLA, lontana=1),), targa_post=dict(y=.70), fianco_ap=lato(PLA), tergilunotto=None, antenna=None, scarico=[], sportellino=None, tergicristalli=((.70, .62, -.04, .020), (-.02, -.10, -.76, .020)),
        cassone=dict(chiude=1.80, da=1.58, x=1.12, y=1.08, alto=.04, nudo=1, parafanghi=0, ponte=0, cabina=.98, pareti=(3.36, 1.80), luci=(.62, 1.0, .66, .78), targa=.70),
        passaruota=(.62, .62), lontana=dict(piatta=True, tol=.024), guidata=dict(muso=(.50, .60, .72, .85, .905, .935, .960, 1.0, 1.12, 1.22, 1.32, 1.42), file=(.30, .42, .54, .66, .78, .90), coda=(.6, 1.0, 1.4, 1.8, 2.2)), vicina=dict(corda=.058, tol=.019, passo=4.2, anelli=(.04, .17), muso=(.47, .92, 1.25, 1.41), file=(.5, .92), coda=(1.2, 2.0)),
        ruota='ferro_camion', larga_ruota=(.26, .25), ruota_dentro=(.235, .155), luce=.055, posti=2, motore='ant', riporti=None,
        ),
}
# ---- quello che sta fuori dalla cabina
def telaio(z0, z1, col=PLA):   # longheroni, traverse, ponte dietro, gomme gemelle di dentro
    return [dict(t='scatola', x=(.37, .445), y=(.74, .965), z=(z0, z1), col=FERRO, buio=.8), dict(t='scatola', x=(0, .37), y=(.80, .93), z=(-.04, .04), col=FERRO, buio=.7, via='zZ' if False else '', copie=[(0, 0, z) for z in (z0 + .06, -2.6, -1.2, .1, 1.3)], liv='g'),
        dict(t='cilindro', c=(.30, .46, -1.9), r=.075, l=.60, asse='x', lati=(8, 4, 3), col=FERRO, buio=.8, liv='g'), dict(t='cilindro', c=(0, .46, -1.9), r=.19, l=.30, asse='z', lati=(12, 6, 4), col=FERRO, buio=.8, liv='g'), dict(t='scatola', x=(0, .30), y=(.50, .92), z=(1.55, 2.95), col=(54, 55, 58), buio=.7, via='Y'),
        dict(t='gomma', c=(.700, .46, -1.9), r=.452, l=.24, piena=1), dict(t='arco', c=(.46, -1.9), r=.520, da=8, a=172, x=(.56, 1.128), orlo=.035, col=col), dict(t='lastra', p=[(1.128, .62, -1.41), (1.128, .975, -1.66), (1.128, .975, -2.14), (1.128, .62, -2.39)], col=col, liv='l')]
FARI_DIETRO = [dict(t='scatola', x=(0, 1.05), y=(.48, .60), z=(-3.565, -3.50), col=GRIGIO, pez=7, smusso=.012, lungo='x'), dict(t='lastra', p=[(0, .48, -3.565), (0, .60, -3.565), (1.05, .60, -3.565), (1.05, .48, -3.565)], col=GRIGIO, pez=7, liv='l'), dict(t='scatola', x=(.38, .43), y=(.60, .80), z=(-3.54, -3.50), col=FERRO, pez=7), dict(t='lastra', p=[(.60, .385, -2.55), (1.11, .385, -2.55), (1.11, .80, -2.47), (.60, .80, -2.47)], doppia=1, col=(30, 31, 33))]
def lontana(X, y0, y1, z0, z1, r, col):   # la furgonatura da lontano, col fianco già diviso fra il bianco e la livrea (una lastra posata sopra ci farebbe un'ombra a spicchio)
    k = dict(t='lastra', liv='l'); d0, d1 = 2.18, 1.50
    return [dict(k, p=[(X, d0, z0), (X, y1 - r, z0), (X, y1 - r, z1), (X, d1, z1)], col=col), dict(k, p=[(X, y0, z0), (X, d0, z0), (X, d1, z1), (X, y0, z1)], pm=1, col=BIANCO), dict(k, p=[(X, y1 - r, z0), (X - r, y1, z0), (X - r, y1, z1), (X, y1 - r, z1)], col=col), dict(k, p=[(0, y1, z0), (0, y1, z1), (X - r, y1, z1), (X - r, y1, z0)], col=col),
        dict(k, p=[(0, y0, z1), (X, y0, z1), (X, y1 - r, z1), (X - r, y1, z1), (0, y1, z1)], col=col), dict(k, p=[(0, y1, z0), (X - r, y1, z0), (X, y1 - r, z0), (X, y0, z0), (0, y0, z0)], col=col), dict(k, p=[(0, y0, z0), (X, y0, z0), (X, y0, z1), (0, y0, z1)], col=(44, 45, 47))]
def paraciclisti(z0, z1): return [dict(t='scatola', x=(1.085, 1.112), y=(.50, .61), z=(z0, z1), col=ALLU, smusso=.008, copie=[(0, 0, 0), (0, .23, 0)]), dict(t='lastra', p=[(1.112, .61, z0), (1.112, .61, z1), (1.112, .50, z1), (1.112, .50, z0)], col=ALLU, copie=[(0, 0, 0), (0, .23, 0)], liv='l'), dict(t='scatola', x=(1.060, 1.085), y=(.49, 1.06), z=(-.03, .03), col=FERRO, copie=[(0, 0, z) for z in (z0 + .18, (z0 + z1) / 2, z1 - .18)])]
def parafango(col): return [dict(t='scatola', x=(.76, 1.134), y=(.375, .64), z=(1.655, 1.722), via='xY', col=(30, 31, 33)), dict(t='arco', c=(.46, 2.4), r=.545, da=22, a=172, x=(.94, 1.036), spessa=.030, orlo=.0, col=col, liv='gv')]
AUTOCARRO = [*telaio(-3.46, 3.0), *FARI_DIETRO, *paraciclisti(-1.28, 1.42), *parafango(PLA),
    dict(t='cassa', x=(0, 1.120), y=(1.150, 3.27), z=(-3.555, 1.58), r=.075, col=(228, 229, 225), liv='gv', livrea=[[(1.195, 1.195), (2.18, 1.50), dict(pm=1, col=BIANCO)], [(2.235, 1.555), (2.330, 1.600), dict(pm=1, col=BIANCO)]]), *lontana(1.120, 1.150, 3.27, -3.555, 1.58, .075, (228, 229, 225)),   # la furgonatura, con la livrea: un cuneo del colore della cabina
    dict(t='scatola', x=(1.050, 1.132), y=(1.075, 1.165), z=(-3.57, 1.56), col=ALLU, smusso=.010), dict(t='scatola', x=(0, 1.050), y=(1.075, 1.150), z=(-3.57, 1.56), col=FERRO, via='xXY', buio=.7),
    dict(t='scatola', x=(1.070, 1.134), y=(1.165, 3.235), z=(-3.575, -3.500), col=ALLU, smusso=.008, lungo='y'), dict(t='scatola', x=(0, 1.134), y=(3.200, 3.285), z=(-3.575, -3.500), col=ALLU, smusso=.008, lungo='x'),   # la cornice delle porte
    dict(t='lastra', lato=1, p=[(-.45, 1.21, -3.560), (-.98, 1.21, -3.560), (-.98, 1.34, -3.560), (-.45, 1.34, -3.560)], col=(214, 160, 40), copie=[(0, 0, 0), (1.43, 0, 0)]), dict(t='lastra', lato=1, p=[(-.48, 1.235, -3.562), (-.95, 1.235, -3.562), (-.95, 1.315, -3.562), (-.48, 1.315, -3.562)], col=(178, 40, 32), copie=[(0, 0, 0), (1.43, 0, 0)], liv='g'),   # i pannelli che riflettono
    dict(t='lastra', p=[(0, 1.18, -3.5585), (.004, 1.18, -3.5585), (.004, 3.20, -3.5585), (0, 3.20, -3.5585)], col=NERO, liv='g'),
    dict(t='tubo', p=[(.22, 1.12, -3.585), (.22, 3.20, -3.585)], r=.013, col=ALLU, copie=[(0, 0, 0), (.44, 0, 0)]), dict(t='scatola', x=(.13, .235), y=(1.50, 1.535), z=(-3.600, -3.585), col=GRIGIO, copie=[(0, 0, 0), (.44, 0, 0)], liv='g'), dict(t='scatola', x=(.195, .245), y=(1.19, 1.25), z=(-3.592, -3.556), col=GRIGIO, copie=[(dx, dy, 0) for dx in (0, .44) for dy in (0, .95, 1.92)], liv='g'),
    dict(t='scatola', x=(.98, 1.075), y=(1.38, 1.45), z=(-3.572, -3.556), col=GRIGIO, copie=[(0, 0, 0), (0, .80, 0), (0, 1.55, 0)], liv='g'),
    dict(t='scatola', x=(1.130, 1.140), y=(1.10, 1.135), z=(-.045, .045), pm=20, col=(208, 98, 20), copie=[(0, 0, z) for z in (1.2, -.5, -2.75)], liv='g'), dict(t='scatola', x=(.90, 1.0), y=(3.225, 3.260), z=(-3.584, -3.574), pm=3, col=(196, 20, 28), liv='g'),
    dict(t='scatola', lato=1, x=(.56, 1.03), y=(.52, .99), z=(.42, 1.22), smusso=.06, col=(150, 153, 157)), dict(t='scatola', lato=1, x=(.555, 1.036), y=(.515, .995), z=(-.02, .02), smusso=.06, col=FERRO, copie=[(0, 0, .62), (0, 0, 1.02)], liv='g'), dict(t='cilindro', lato=1, c=(.80, 1.0, .60), r=.045, l=.03, col=NERO, liv='g'),   # il serbatoio
    dict(t='scatola', lato=-1, x=(.56, 1.03), y=(.56, .98), z=(.62, 1.20), smusso=.015, col=PLA), dict(t='cilindro', lato=-1, c=(.78, .70, .05), r=.13, l=.80, asse='z', col=FERRO), dict(t='gomma', c=(0, .74, -2.98), r=.42, l=.22, asse='y', piena=1, liv='g')]
_g = [(2.700, 2.518), (2.45, 2.735), (2.20, 2.925), (1.96, 3.085), (1.76, 3.190)]   # il profilo del deflettore sul tetto (z, y)
DEFLETTORE = [dict(t='pelle', p=[[(0, y + .025, z + .015), (.55, y + .018, z + .010), (.84, y, z), (.925, y - .022, z - .045), (.960, y - .055, z - .11)] for z, y in _g], pm=1, liscia=60, liv='gv'),
    dict(t='pelle', p=[[(.960, h, z - .11), (.992, h - .01, 1.70)] for z, h in [(2.735, 2.450), *[(z, y - .055) for z, y in _g]]], pm=1, liv='gv'), dict(t='pelle', p=[[(0, y + .02, z), (.94, y, z - .04)] for z, y in (_g[0], _g[-1])], pm=1, liv='l'), dict(t='lastra', p=[(.94, 2.54, 2.62), (.97, 2.54, 1.72), (.97, 3.17, 1.72)], pm=1, liv='l')]
TRATTI['camion']['riporti'] = [*AUTOCARRO, *DEFLETTORE, *specchi(1.03)]
# ---- l'autopompa: serrande d'argento sui fianchi e dietro, sportelli bassi, parafanghi e paraurti chiari, scala d'alluminio, barra e lampeggianti
CHIARO, ARGENTO, SCURO = (238, 238, 232), (190, 193, 197), (118, 122, 127)
def serranda(z0, z1, y0, y1, n, x=1.140): return [dict(t='onda', x=x, y=(y0, y1), z=(z0, z1), n=n, fondo=.006, dorso=.78, col=ARGENTO, col2=SCURO, semplice=1, liv='gvl'), dict(t='scatola', x=(x - .002, x + .012), y=(y0 + .015, y0 + .045), z=((z0 + z1) / 2 - .22, (z0 + z1) / 2 + .22), col=GRIGIO, liv='g')]
def sportello(z0, z1, y0, y1): return [dict(t='scatola', x=(1.02, 1.132), y=(y0, y1), z=(z0, z1), smusso=.012, vuoto=.075, col=BIANCO, pm=1, liv='gv'), dict(t='lastra', p=[(1.130, y1, z0), (1.130, y1, z1), (1.130, y0, z1), (1.130, y0, z0)], pm=1, col=BIANCO, liv='l'), dict(t='onda', x=1.139, y=(y0 + .05, y1 - .05), z=(z0 + .06, z1 - .06), n=6, fondo=.006, dorso=.78, col=ARGENTO, col2=SCURO, semplice=1, liv='gv')]
BAIE = [(.42, 1.40), (-.76, .30), (-1.94, -.88), (-3.42, -2.06)]
AUTOPOMPA = [*telaio(-3.46, 3.0, CHIARO)[:-1], *FARI_DIETRO[:2], FARI_DIETRO[-1], *parafango(CHIARO),
    dict(t='cassa', x=(0, 1.126), y=(1.02, 2.88), z=(-3.540, 1.52), r=.050, pm=1, col=BIANCO, liv='gvl', vuoti=[(a + .02, b - .02, 1.38, 2.58) for a, b in BAIE], vuoto_dietro=(.72, 1.12, 2.44), livrea=[[(1.115, 1.115), (1.285, 1.285), dict(pm=0, col=CHIARO)]]),   # con la fascia chiara, in fila con quella della cabina
    *[p for z0, z1 in BAIE for p in serranda(z0, z1, 1.36, 2.60, 17)], *sportello(.36, 1.46, .50, 1.02), *sportello(-1.26, .335, .50, 1.02), *sportello(-3.50, -2.50, .56, 1.02),
    dict(t='lastra', p=[(1.134, 1.285, -3.540), (1.134, 1.285, 1.47), (1.134, 1.115, 1.47), (1.134, 1.115, -3.540)], col=CHIARO, liv='l'),
    dict(t='onda', x=(0, .74), y=(1.10, 2.46), z=-3.554, n=18, fondo=.006, dorso=.78, guarda=-1, col=ARGENTO, col2=SCURO, semplice=1, liv='gvl'), dict(t='scatola', x=(0, .24), y=(1.12, 1.15), z=(-3.568, -3.550), col=GRIGIO, liv='g'), dict(t='scatola', x=(0, 1.126), y=(.60, 1.03), z=(-3.538, -3.50), via='xYZ', pm=1, col=BIANCO),
    *[dict(t='lastra', p=[(.80, y, -3.546), (.80, y + .17, -3.546), (1.10, y + .42, -3.546), (1.10, y + .25, -3.546)], col=c) for y, c in ((1.12, (216, 170, 38)), (1.46, (216, 170, 38)), (1.80, (216, 170, 38)))],   # le bande di sbieco dietro
    dict(t='tubo', p=[(1.095, 2.875, -3.42), (1.095, 2.985, -3.36), (1.095, 2.985, 1.30), (1.095, 2.875, 1.36)], r=.017, lati=(6, 3), col=ALLU), dict(t='tubo', p=[(1.095, 2.87, 0), (1.095, 2.985, 0)], r=.014, col=ALLU, tappi=0, copie=[(0, 0, z) for z in (-2.3, -1.1, .15)], liv='g'),   # il corrimano sul tetto
    dict(t='scatola', x=(.235, .275), y=(3.06, 3.15), z=(-3.50, 1.42), col=ALLU, liv='gv'), dict(t='scatola', x=(.175, .205), y=(3.00, 3.06), z=(-3.30, 1.10), col=(156, 160, 165), liv='g'), dict(t='lastra', p=[(.275, 3.15, -3.50), (.275, 3.15, 1.42), (.275, 3.03, 1.42), (.275, 3.03, -3.50)], col=ALLU, doppia=1, liv='l'),
    dict(t='cilindro', c=(0, 3.105, -3.38), r=.016, l=.48, asse='x', lati=(4, 4, 3), via='ab', col=ALLU, lato=1, copie=[(0, 0, .30 * i) for i in range(16)], liv='g'), dict(t='lastra', p=[(0, 3.12, -3.36), (.24, 3.12, -3.36), (.24, 3.12, -3.40), (0, 3.12, -3.40)], col=ALLU, copie=[(0, 0, .60 * i) for i in range(8)], liv='v'),
    dict(t='scatola', x=(0, .30), y=(2.875, 3.06), z=(-2.9, -2.84), col=FERRO, copie=[(0, 0, 0), (0, 0, 3.7)]), dict(t='scatola', x=(.46, .98), y=(2.875, 3.00), z=(-2.6, -1.2), smusso=.02, lungo='z', col=ALLU, liv='g'), dict(t='scatola', lato=1, x=(.46, .98), y=(2.875, 2.985), z=(-.7, .9), smusso=.02, lungo='z', col=(52, 54, 58), liv='g'),
    dict(t='cilindro', c=(.98, 2.955, -3.44), r=.062, l=.14, asse='y', col=(42, 89, 216), pm=4, tappo=(42, 89, 216), lati=(12, 6, 4)),   # i lampeggianti dietro
    dict(t='cilindro', c=(.11, 2.640, 2.98), r=.056, r2=.022, l=.28, asse='z', col=(196, 198, 201), tappo=(60, 62, 66), liv='g'), dict(t='scatola', x=(.09, .13), y=(2.52, 2.60), z=(2.90, 2.94), col=FERRO, liv='g')]
SHAPES['autopompa'] = {**SHAPES['camion'], 'cargo': 2.9}
_c = TRATTI['camion']; _p = [(0, .018, .20), (.470, .020), (.498, .002), (.852, .012), (1.05, .205)]; _z = [(0, .034, .20), (.470, .036), (.498, .020), (.840, .034), (1.04, .215)]   # il paraurti chiaro: i canti tagliati di sbieco
TRATTI['autopompa'] = variante(_c, muso=[(.42, .075), (.495, .070), (.518, .020), (.535, .004), (.56, 0), (.93, 0), (.975, .008), (1.0, .040), (1.022, .086), *_c['muso'][7:]], muso_pianta=dict(sezioni=[(.44, _z), (.50, _z), (.55, _p), (.97, _p), (1.04, _s), _c['muso_pianta']['sezioni'][3]], curva=.02),
    muso_spigoli=[dict(p=[(.500, .888), (.850, .888)], forte=.013, su=.075, giu=.012, sfuma=(.02, .05))], fari=faro(-.052, .022),
    muso_ap=[*faccia(CHIARO, .050, [dict(q=[('d', .335, 1.236, .012), ('d', .405, 1.236, .012), ('d', .405, 1.256, .012), ('d', .335, 1.256, .012)], pm=4, col=(42, 89, 216), solo='minuti')], (.545, .640)), dict(q=[('d', .655, .558, .012), ('d', .765, .558, .012), ('d', .765, .612, .012), ('d', .655, .612, .012)], col=(200, 202, 204), giu=.012, solo='minuti')],
    labbro_col=CHIARO, fianco_ap=lato(CHIARO, dict(q=[('f', 3.072, 1.115), ('f', 3.072, 1.285), ('f', 1.712, 1.285), ('f', 1.712, 1.115)], col=CHIARO, lontana=1)), maniglie=[(.120, 1.375)], lontana=dict(tol=.044), vicina=dict(muso=(.53, .95, 1.25, 1.41)), guidata=dict(muso=(.46, .53, .60, .72, .85, .950, .985, 1.010, 1.05, 1.12, 1.22, 1.32, 1.42)),
    riporti=[*AUTOPOMPA, *specchi(1.03)], barra_luci=dict(z=2.62, x=.86, alta=.105, lunga=.27, mezzo=.20, luce=.03, moduli=3))
# ---- il carro attrezzi (gt101): la stessa cabina, dietro un telaio nudo col pianale. Da guidare il pianale non c'è: scivola e si inclina, lo disegna js/rimozione.js con le stesse misure (PIANO); da più lontano sta fermo ed è qui
GIALLO, ARANCIO = (226, 166, 30), (232, 132, 24)
PONTE = [dict(t='scatola', x=(0, 1.125), y=(1.000, 1.075), z=(-3.56, 1.46), col=(150, 153, 156), liv='v'), dict(t='scatola', x=(1.055, 1.135), y=(1.000, 1.150), z=(-3.56, 1.46), col=GIALLO, liv='v'),
    dict(t='lastra', p=[(0, 1.075, -3.56), (1.135, 1.075, -3.56), (1.135, 1.075, 1.46), (0, 1.075, 1.46)], col=(150, 153, 156), liv='l'), dict(t='lastra', p=[(1.135, 1.150, -3.56), (1.135, 1.150, 1.46), (1.135, .985, 1.46), (1.135, .985, -3.56)], col=GIALLO, liv='l'),
    dict(t='lastra', p=[(0, .985, -3.56), (0, 1.075, -3.56), (1.135, 1.150, -3.56), (1.135, .985, -3.56)], col=GIALLO, liv='l')]
CARRO = [*telaio(-3.46, 3.0), *FARI_DIETRO, *paraciclisti(-.55, 1.42), *parafango(PLA), *PONTE,
    dict(t='scatola', x=(1.00, 1.075), y=(.98, 2.34), z=(1.54, 1.62), col=GIALLO, smusso=.014, lungo='y'), dict(t='scatola', x=(0, 1.075), y=(2.27, 2.345), z=(1.54, 1.62), col=GIALLO, smusso=.014, lungo='x'),   # il castello dietro la cabina: due montanti, tre traverse e la rete
    dict(t='scatola', x=(0, 1.00), y=(1.42, 1.48), z=(1.555, 1.605), col=GIALLO, liv='gv'), dict(t='scatola', x=(0, 1.00), y=(1.86, 1.91), z=(1.555, 1.605), col=GIALLO, liv='gv'), dict(t='scatola', x=(0, 1.00), y=(1.00, 1.42), z=(1.565, 1.595), col=FERRO),
    dict(t='scatola', x=(.10, .118), y=(1.48, 2.27), z=(1.570, 1.590), col=FERRO, copie=[(.18 * i, 0, 0) for i in range(5)], liv='g'),
    dict(t='scatola', x=(.70, 1.10), y=(.50, .955), z=(.42, 1.36), smusso=.02, col=GIALLO), dict(t='lastra', p=[(1.1005, .935, .46), (1.1005, .935, 1.32), (1.1005, .52, 1.32), (1.1005, .52, .46)], col=(205, 148, 24), liv='gv'),   # le cassette degli attrezzi
    dict(t='scatola', x=(1.098, 1.114), y=(.71, .745), z=(.80, .98), col=GRIGIO, liv='g'), dict(t='scatola', x=(1.10, 1.118), y=(.50, .955), z=(-.02, .02), col=PLA, liv='g'),
    dict(t='scatola', x=(.985, 1.055), y=(2.345, 2.43), z=(1.545, 1.615), pm=4, col=(244, 140, 22), liv='gv'),   # i due lampeggianti sul castello, oltre alla barra sul tetto
    *[dict(t='lastra', p=[(.16 + .3 * i, .61, -3.567), (.16 + .3 * i, .795, -3.567), (.31 + .3 * i, .795, -3.567), (.31 + .3 * i, .61, -3.567)], col=c) for i, c in ((0, (206, 40, 34)), (1, (236, 236, 230)), (2, (206, 40, 34)))]]   # le bande dietro
SHAPES['carroattrezzi'] = {**SHAPES['camion'], 'cargo': 1.15}
TRATTI['carroattrezzi'] = variante(_c, riporti=[*CARRO, *specchi(1.03)], barra_luci=dict(z=2.50, x=.80, alta=.115, lunga=.26, mezzo=.14, luce=.03, moduli=3, col=(244, 140, 22)))
CERCHI = {
    'ferro_camion': dict(n=10, lati=16, mozzo=.60, dentro=.20, fuori=.36, tappo=.34, col=(196, 197, 196), lato=(60, 62, 65), bordo=(186, 188, 188), piatta=True, misure=dict(r=.46, larg=.26, quota=.56)),   # cerchio di ferro chiaro, dieci asole, il mozzo che sporge
}
