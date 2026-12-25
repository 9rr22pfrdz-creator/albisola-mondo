# Scocca `camion`: autocarro con la furgonatura e autopompa. Una cabina avanzata squadrata, staccata dal cassone: sotto il parabrezza uno scudo di lamiera che stringe verso il basso, due feritoie larghe, e il paraurti
# scuro alto e quadro che sporge di dieci centimetri coi fari dentro. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py, i pezzi fuori dalla cabina in tools/auto_riporti.py.
from auto_tinte import *
FERRO, PLA, ALLU, GRIGIO = (46, 47, 50), (38, 39, 42), (176, 179, 183), (120, 123, 128)
SHAPES = {
    'camion': dict(L=7.2, W=1.14, hh=1.5, hb=1.62, hr=2.56, dA=.215, dB=.47, eC=5.3, eD=5.22, yD=1.14, fa=1.2, ra=1.7, wr=.46, y0=.42, tw=.9, nose=.5, tail=.03, bed=.1, box=True, cap=True, cargo=3.3, bz=2.02, zf=3.27),
}
def riga(p, largo=.007):   # una riga sottile lungo i punti dati ('d', x, y): il contorno di una fessura disegnata
    s = largo / 2; return [(v, x + s, y + s) for v, x, y in p] + [(v, x - s, y - s) for v, x, y in p[::-1]]
def specchi(x, col=PLA, pez=2):   # i due specchi neri, grande e grandangolare, su due bracci di tubo che escono dal montante della porta
    return [dict(t='scatola', x=(1.135, 1.305), y=(1.66, 2.00), z=(3.18, 3.29), smusso=.034, lungo='y', col=col, pez=pez), dict(t='scatola', x=(1.135, 1.300), y=(2.035, 2.215), z=(3.18, 3.28), smusso=.034, lungo='y', col=col, pez=pez),
        dict(t='lastra', p=[(1.150, 1.68, 3.176), (1.150, 1.98, 3.176), (1.290, 1.98, 3.176), (1.290, 1.68, 3.176)], pm=22, col=(150, 162, 176), pez=pez), dict(t='lastra', p=[(1.150, 2.05, 3.176), (1.150, 2.20, 3.176), (1.285, 2.20, 3.176), (1.285, 2.05, 3.176)], pm=22, col=(150, 162, 176), pez=pez),
        dict(t='tubo', p=[(x - .06, 1.50, 3.20), (1.16, 1.50, 3.25), (1.215, 1.56, 3.25), (1.215, 1.68, 3.24)], r=.016, col=col, pez=pez), dict(t='tubo', p=[(x - .12, 2.27, 3.16), (1.14, 2.29, 3.23), (1.215, 2.25, 3.23), (1.215, 2.19, 3.23)], r=.016, col=col, pez=pez)]
TRATTI = {
    'camion': dict(
        base=dict(y0=.42, hr=2.56),
        cintura=[(-3.6, 1.62), (2.2, 1.62), (2.8, 1.60), (3.1, 1.55), (3.6, 1.48)],
        fianco=[(.42, .925), (.60, .935), (.80, .935), (1.0, .922), (1.10, .908), (1.22, .884), (1.32, .862), (1.369, .845), (1.45, .82)],
        pianta=[(-3.6, .985), (1.7, .985), (2.0, 1.0), (3.0, 1.0), (3.6, .985)], pianta_alta=[(-3.6, .985), (1.7, .985), (2.0, 1.0), (3.0, 1.0), (3.6, .985)],
        muso=[(.42, .030), (.47, .008), (.52, 0), (.88, 0), (.925, .008), (.950, .040), (.972, .086), (1.0, .092), (1.25, .098), (1.42, .105), (1.47, .118), (1.505, .155), (1.54, .180), (2.6, .28)],
        muso_curva=(.060, 2.0), muso_pianta=dict(sezioni=[(.44, [(0, 0, .20), (.91, .028, .03), (1.06, .150)]), (.92, [(0, 0, .20), (.91, .028, .03), (1.06, .150)]), (1.01, [(0, 0, .20), (.80, .018, .03), (1.0, .185)]), (1.48, [(0, 0, .20), (.890, .030, .03), (1.0, .100)])], curva=.02), muso_angolo=[(.42, .07), (.88, .08), (1.0, .11), (1.5, .13)],
        cofano=[(0, 1.10), (.06, 1.25), (.10, 1.42), (.122, 1.476), (.15, 1.493), (.185, 1.503), (.24, 1.517), (.6, 1.60)],
        cofano_bombe=-.020, nervatura=None,
        tetto=[(.10, 1.220), (.200, 1.500), (.27, 1.780), (.350, 2.100), (.42, 2.380), (.45, 2.455), (.51, 2.515), (.70, 2.550), (1.1, 2.560), (1.7, 2.555), (2.1, 2.535)],
        tetto_bombe=.045, vetro_curva=.150, viste=((2.55, 2.2), (2.75, 2.2)), mezzo_punti=40,
        coda=[(.42, 5.30), (2.30, 5.30), (2.45, 5.33), (2.56, 5.42)], coda_curva=(.02, 2.5), coda_angolo=[(.4, .06), (2.5, .08)],
        smusso=[(-3.6, .09), (2.2, .09), (3.0, .09), (3.6, .10)],
        archi=(.006, .010, .002), labbro=(.014, .006), piega=dict(z=[(1.7, 1.42), (2.9, 1.40), (3.6, 1.36)], forte=.006, da=1.6, a=3.4), solchi=(), fondo=.46,
        cofano_filo=dict(d=[(3.0, .100), (3.320, .100), (3.30, .070)], punti=[('t', .90, 3.386, .05), ('t', .75, 3.412, .08), ('t', .60, 3.424, .08), ('t', .30, 3.440, .10), ('t', 0, 3.445)], punta=3.300, angolo=('t', .75, 3.412)), cofano_chiuso=1,
        montante=[(1.6, .060), (2.8, .060), (3.4, .055)], angolo_vetro=.905,
        faro=None, muso_giunto=24, muso_fuga=(.190, -.170, .010),
        fari=[dict(q=[('d', .575, .628, .025), ('d', .872, .628, .025), ('d', .872, .806, .03), ('d', .575, .800, .03)], fondo='antracite', giu=.030, pezzo=6, pezzi=[dict(t='parabola', p=(.650, .735), r=.056, lontana=1), dict(t='parabola', p=(.772, .735), r=.056),
            dict(t='guida', linea=[('d', .846, .665), ('d', .846, .785)], largo=.016), dict(t='cubi', linea=[('d', .60, .652), ('d', .815, .652)], n=6, lato=(.028, .020), luce='ambra')])],
        portellone=[('r', .900, 2.35), ('r', .960, 1.80), ('r', .960, 1.0)], fanale=None, fanale_giunto=2, coda_giunto=90, coda_fuga=(.008, -.40), fanali=[], lunotto=None, tetto_fine=1.82,
        vetri=dict(sopra=[(1.8, .135), (2.8, .130), (3.4, .105)], chiude=(2.060, 2.110), spigolo=.030, inclina=0, barra=.036, cornice=(.016, .018), montante=.030, telaio=.014),
        porta=dict(y=1.02, raggio=.06, arco=.045), maniglie=[(.120, 1.22)], maniglia_col=NERO, sottoporta=None,
        specchio=dict(p=(1.22, 1.83, 3.235), l=(.17, .34, .11), col=PLA),
        muso_ap=[dict(q=[('d', 0, .978), ('d', .80, .978), ('f', 3.05, .985), ('f', 2.70, .985), ('f', 2.70, .40), ('d', 0, .43)], col=PLA, lontana=1),
            dict(q=[('d', 0, .982), ('d', .575, .982, .01), ('d', .600, 1.050, .02), ('d', 0, 1.045)], col=NERO, giu=.02, buio=.7),   # la fessura scura fra paraurti e scudo
            dict(q=[('d', 0, 1.110), ('d', .425, 1.112, .015), ('d', .440, 1.158, .02), ('d', 0, 1.154)], col=NERO, giu=.025, lontana=1), dict(q=[('d', 0, 1.186), ('d', .455, 1.190, .015), ('d', .470, 1.236, .02), ('d', 0, 1.230)], col=NERO, giu=.025, lontana=1),   # le due feritoie dello scudo
            dict(q=[('d', .800, 1.030, .02), ('d', .895, 1.045, .02), ('d', .925, 1.200, .05), ('d', .905, 1.370, .03), ('d', .880, 1.392, .02), ('d', .845, 1.300, .08)], col=NERO, giu=.03, stecche=[(1.10, .014), (1.17, .014), (1.24, .014), (1.31, .014)], lontana=1),   # le prese a goccia sugli spigoli
            dict(q=riga([('d', .625, 1.056), ('d', .690, 1.10), ('d', .770, 1.25), ('d', .845, 1.405)]), col=FUGA, solo='fuga'),   # il contorno dello scudo
            dict(q=[('d', 0, .500), ('d', .400, .505, .02), ('d', .430, .590, .03), ('d', 0, .588)], col=NERO, giu=.03),
            dict(q=[('f', 3.33, .56, .03), ('f', 3.00, .56, .03), ('f', 3.04, .80, .04), ('f', 3.31, .80, .04)], col=NERO, giu=.05, solo='fuga')], targa_ant=(.70, .055),
        coda_ap=(), targa_post=dict(y=.70), fianco_ap=[dict(q=[('f', 3.32, .43), ('f', 3.32, .985), ('f', 1.90, .985), ('f', 1.712, .93), ('f', 1.712, .43)], col=PLA, lontana=1), dict(q=[('f', 3.262, 1.13, .02), ('f', 3.13, 1.13, .03), ('f', 3.09, 1.56, .02), ('f', 3.262, 1.52, .02)], col=LUCIDO, lontana=1)], tergilunotto=None, antenna=None, scarico=[], sportellino=None, tergicristalli=((.62, .55, -.02, .075), (-.10, -.15, -.72, .075)),
        cassone=dict(chiude=1.80, da=1.58, x=1.12, y=1.08, alto=.04, nudo=1, parafanghi=0, ponte=0, cabina=.98, pareti=(3.36, 1.80), luci=(.62, 1.0, .66, .78), targa=.70),
        passaruota=(.62, .62), lontana=dict(piatta=True), guidata=dict(muso=(.50, .60, .72, .85, 1.02, 1.12, 1.22, 1.32, 1.42), file=(.30, .42, .54, .66, .78, .90), coda=(.6, 1.0, 1.4, 1.8, 2.2)), vicina=dict(muso=(.60, .85, 1.10, 1.35), file=(.45, .72, .94), coda=(1.2, 2.0)),
        ruota='ferro_camion', larga_ruota=(.26, .25), ruota_dentro=(.235, .155), luce=.055, posti=2, motore='ant', riporti=None,
        ),
}
# ---- quello che sta fuori dalla cabina
def telaio(z0, z1):   # longheroni, traverse, ponte dietro, gomme gemelle di dentro
    return [dict(t='scatola', x=(.37, .445), y=(.74, .965), z=(z0, z1), col=FERRO, buio=.8), dict(t='scatola', x=(0, .37), y=(.80, .93), z=(-.04, .04), col=FERRO, buio=.7, via='zZ' if False else '', copie=[(0, 0, z) for z in (z0 + .06, -2.6, -1.2, .1, 1.3)], liv='g'),
        dict(t='cilindro', c=(.30, .46, -1.9), r=.075, l=.60, asse='x', col=FERRO, buio=.8), dict(t='cilindro', c=(0, .46, -1.9), r=.19, l=.30, asse='z', lati=(12, 6, 4), col=FERRO, buio=.8, liv='g'), dict(t='scatola', x=(0, .30), y=(.50, .92), z=(1.55, 2.95), col=(54, 55, 58), buio=.7, via='Y'),
        dict(t='gomma', c=(.700, .46, -1.9), r=.452, l=.24), dict(t='arco', c=(.46, -1.9), r=.520, da=8, a=172, x=(.56, 1.128), orlo=.035, col=PLA, liv='gvl')]
FARI_DIETRO = [dict(t='scatola', x=(0, 1.05), y=(.48, .60), z=(-3.565, -3.50), col=GRIGIO, pez=7, liv='gvl', smusso=.012, lungo='x'), dict(t='scatola', x=(.38, .43), y=(.60, .80), z=(-3.54, -3.50), col=FERRO, pez=7), dict(t='lastra', p=[(.60, .385, -2.55), (1.11, .385, -2.55), (1.11, .80, -2.47), (.60, .80, -2.47)], doppia=1, col=(30, 31, 33))]
def paraciclisti(z0, z1): return [dict(t='scatola', x=(1.085, 1.112), y=(.50, .61), z=(z0, z1), col=ALLU, smusso=.008, copie=[(0, 0, 0), (0, .23, 0)], liv='gvl'), dict(t='scatola', x=(1.060, 1.085), y=(.49, 1.06), z=(-.03, .03), col=FERRO, copie=[(0, 0, z) for z in (z0 + .18, (z0 + z1) / 2, z1 - .18)], via='X')]
def parafango(col): return [dict(t='arco', c=(.46, 2.4), r=.518, da=22, a=178, x=(1.02, 1.105), spessa=.030, orlo=.0, col=col, liv='gv')]
AUTOCARRO = [*telaio(-3.46, 3.0), *FARI_DIETRO, *paraciclisti(-1.28, 1.42), *parafango(PLA),
    dict(t='cassa', x=(0, 1.120), y=(1.150, 3.27), z=(-3.555, 1.58), r=.075, col=(228, 229, 225), liv='gvl'),   # la furgonatura
    dict(t='scatola', x=(1.050, 1.132), y=(1.075, 1.165), z=(-3.57, 1.56), col=ALLU, smusso=.010, liv='gvl'), dict(t='scatola', x=(0, 1.050), y=(1.075, 1.150), z=(-3.57, 1.56), col=FERRO, via='xXY', buio=.7),
    dict(t='scatola', x=(1.070, 1.134), y=(1.165, 3.235), z=(-3.575, -3.500), col=ALLU, smusso=.008, lungo='y'), dict(t='scatola', x=(0, 1.134), y=(3.200, 3.285), z=(-3.575, -3.500), col=ALLU, smusso=.008, lungo='x'),   # la cornice delle porte
    dict(t='lastra', p=[(1.1245, 2.18, -3.49), (1.1245, 1.50, 1.46), (1.1245, 1.185, 1.46), (1.1245, 1.185, -3.49)], pm=1, col=BIANCO, liv='gvl'), dict(t='lastra', p=[(1.1245, 2.330, -3.49), (1.1245, 1.600, 1.46), (1.1245, 1.555, 1.46), (1.1245, 2.235, -3.49)], pm=1, col=BIANCO),   # la livrea: un cuneo del colore della cabina
    dict(t='lastra', lato=1, p=[(-.45, 1.21, -3.560), (-.98, 1.21, -3.560), (-.98, 1.34, -3.560), (-.45, 1.34, -3.560)], col=(214, 160, 40), copie=[(0, 0, 0), (1.43, 0, 0)]), dict(t='lastra', lato=1, p=[(-.48, 1.235, -3.562), (-.95, 1.235, -3.562), (-.95, 1.315, -3.562), (-.48, 1.315, -3.562)], col=(178, 40, 32), copie=[(0, 0, 0), (1.43, 0, 0)], liv='g'),   # i pannelli che riflettono
    dict(t='lastra', p=[(0, 1.18, -3.5585), (.004, 1.18, -3.5585), (.004, 3.20, -3.5585), (0, 3.20, -3.5585)], col=NERO, liv='g'),
    dict(t='tubo', p=[(.22, 1.12, -3.585), (.22, 3.20, -3.585)], r=.013, col=ALLU, copie=[(0, 0, 0), (.44, 0, 0)]), dict(t='scatola', x=(.13, .235), y=(1.50, 1.535), z=(-3.600, -3.585), col=GRIGIO, copie=[(0, 0, 0), (.44, 0, 0)], liv='g'), dict(t='scatola', x=(.195, .245), y=(1.19, 1.25), z=(-3.592, -3.556), col=GRIGIO, copie=[(dx, dy, 0) for dx in (0, .44) for dy in (0, .95, 1.92)], liv='g'),
    dict(t='scatola', x=(.98, 1.075), y=(1.38, 1.45), z=(-3.572, -3.556), col=GRIGIO, copie=[(0, 0, 0), (0, .80, 0), (0, 1.55, 0)], liv='g'),
    dict(t='scatola', x=(1.130, 1.140), y=(1.10, 1.135), z=(-.045, .045), pm=20, col=(208, 98, 20), copie=[(0, 0, z) for z in (1.2, -.5, -2.75)], liv='g'), dict(t='scatola', x=(.90, 1.0), y=(3.225, 3.260), z=(-3.584, -3.574), pm=3, col=(196, 20, 28), liv='g'),
    dict(t='scatola', lato=1, x=(.56, 1.03), y=(.52, .99), z=(.42, 1.22), smusso=.06, col=(150, 153, 157)), dict(t='scatola', lato=1, x=(.555, 1.036), y=(.515, .995), z=(-.02, .02), smusso=.06, col=FERRO, copie=[(0, 0, .62), (0, 0, 1.02)], liv='g'), dict(t='cilindro', lato=1, c=(.80, 1.0, .60), r=.045, l=.03, col=NERO, liv='g'),   # il serbatoio
    dict(t='scatola', lato=-1, x=(.56, 1.03), y=(.56, .98), z=(.62, 1.20), smusso=.015, col=PLA), dict(t='cilindro', lato=-1, c=(.78, .70, .05), r=.13, l=.80, asse='z', col=FERRO), dict(t='gomma', c=(0, .74, -2.98), r=.42, l=.22, asse='y', disco=(120, 122, 125), liv='g')]
TRATTI['camion']['riporti'] = [*AUTOCARRO, *specchi(1.03)]
CERCHI = {
    'ferro_camion': dict(n=10, lati=16, mozzo=.60, dentro=.20, fuori=.36, tappo=.34, col=(196, 197, 196), lato=(60, 62, 65), bordo=(186, 188, 188), piatta=True, misure=dict(r=.46, larg=.26, quota=.56)),   # cerchio di ferro chiaro, dieci asole, il mozzo che sporge
}
