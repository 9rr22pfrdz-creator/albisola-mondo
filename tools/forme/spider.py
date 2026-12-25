# Scocca `spider`: la due posti d'epoca senza tetto, una barca. Muso lunghissimo e basso che in pianta si stringe a punta tonda, coda che scende e si chiude allo stesso modo, fari tondi in cima ai
# parafanghi, due mezzi paraurti sottili per parte, una nervatura in rilievo lungo tutto il fianco. Voci e unità come in utilitaria.py e in cima a tools/auto.py; le misure sono gli stessi numeri di js/vehicles.js.
from auto_tinte import *
SHAPES = {
    'spider': dict(L=4.15, W=.81, hr=1.25, hh=.64, hb=.8, fa=.87, ra=1.03, dA=1.55, dB=1.85, eC=1.45, eD=.95, yD=.8, wr=.3, y0=.16, nose=.2, tail=.18, tw=.78, aperta=True, p3=True, cap=True, bz=-.425, zf=.41),
}
CERCHI = {
    'ferro_spider': dict(n=16, lati=16, mozzo=.66, dentro=.14, fuori=.19, tappo=.44, col=(176, 179, 183), lato=(44, 45, 48), bordo=(196, 199, 203), piatta=True, misure=dict(r=.30, larg=.17, quota=.60)),   # acciaio lucido forato, sedici fori e la coppa cromata
}
CROMO, TELA = (190, 193, 198), (40, 38, 38)
MEZZO = dict(alto=.052, sporge=.054, raggio=.019, bombato=.006, col=CROMO, punta=.05)
TRATTI = {
    'spider': dict(
        base=dict(y0=.16, hr=1.25),
        cintura=[(-2.075, .60), (-1.75, .72), (-1.3, .785), (-.7, .800), (0, .790), (.53, .790), (.95, .785), (1.3, .765), (1.65, .690), (2.075, .47)],
        fianco=[(.14, .80), (.18, .865), (.25, .920), (.34, .958), (.44, .984), (.54, .998), (.61, 1.0), (.73, .986), (.81, .962), (.89, .928), (.98, .882), (1.06, .848), (1.44, .780), (1.97, .705), (2.3, .66)],
        pianta=[(-2.075, .66), (-1.8, .82), (-1.4, .945), (-1.0, .99), (-.5, 1.0), (.3, 1.0), (.9, .995), (1.25, .995), (1.55, .975), (1.8, .90), (2.075, .72)],
        pianta_alta=[(-2.075, .62), (-1.8, .78), (-1.4, .91), (-1.0, .96), (-.5, .99), (.3, 1.0), (.9, .99), (1.25, .98), (1.55, .95), (1.8, .88), (2.075, .74)],
        muso=[(.12, .27), (.16, .175), (.21, .105), (.27, .058), (.33, .025), (.39, .008), (.425, 0), (.455, .008), (.50, .040), (.56, .088), (.62, .140), (.70, .22), (.80, .35)], muso_curva=(.06, 2.6), muso_angolo=[(.2, .16), (.45, .15), (.7, .14)],
        muso_pianta=[(.25, [(0, -.066, .30), (.93, .34)]), (.45, [(0, -.066, .30), (.93, .37)])],
        cofano=[(0, .420), (.06, .500), (.15, .552), (.35, .618), (.54, .658), (.80, .698), (1.08, .730), (1.55, .775), (1.8, .81)], cofano_bombe=.026,
        gobbe=[dict(x=.625, piatta=.045, largo=.20, alta=[(.45, 0), (1.0, .046), (1.43, .092), (1.79, 0)])],
        tetto=[(1.38, .60), (1.55, .770), (1.70, 1.010), (1.85, 1.215), (2.1, 1.27), (2.6, 1.13), (3.2, .82), (4.15, .56)], tetto_bombe=.030, vetro_curva=.13,
        coda=[(.14, .28), (.19, .185), (.26, .100), (.34, .040), (.42, .008), (.48, 0), (.53, .008), (.57, .035), (.61, .085), (.66, .175), (.74, .36)], coda_curva=(.40, 2.3), coda_angolo=[(.2, .20), (.5, .24), (.8, .24)],
        smusso=[(-2.075, .04), (-1.3, .06), (-.5, .050), (0, .045), (.6, .042), (1.1, .040), (1.5, .042), (2.075, .04)], spigolo_coda=.05,
        archi=(.008, .018, .030), labbro=(.014, .006),
        piega=dict(z=[(-1.95, .555), (-1.4, .600), (-.7, .612), (0, .605), (.8, .592), (1.35, .570), (1.75, .530)], forte=.007, da=-1.95, a=1.75),
        spigoli=[dict(z=[(-1.95, .555), (-1.4, .600), (-.7, .612), (0, .605), (.8, .592), (1.35, .570), (1.75, .530)], forte=.011, su=.050, giu=.045, da=-1.95, a=1.72, sfuma=.35)],
        fondo=.175,
        nervatura=dict(davanti=.34, dietro=.47, alta=0),   # non si vede: mette le file del cofano per lungo sulla scarpa del parafango, dove i riflessi facevano le punte
        cofano_filo=dict(fitto=.002, trama=(14, 1.52), d=[(.47, .110), (.6, .110), (.9, .108), (1.3, .108)], punti=[('t', .605, 1.42, .06), ('t', .525, 1.56, .10), ('t', .36, 1.705, .18), ('t', .15, 1.775, .2), ('t', 0, 1.785)], punta=1.30, angolo=('t', .525, 1.56)),
        montante=[(-2.075, .09), (-.9, .08), (-.4, .05), (0, .045), (.25, .040), (.9, .040)], muso_giunto=44, muso_fuga=(.012, 0, .024), coda_giunto=130, coda_fuga=(.12, -.05),
        tetto_fine=-.625, dorso=1, viste=((-.7, 3.1), -1.0), creste=1,
        aperta=dict(bordo=[(1.30, .735), (1.55, .770), (1.9, .782), (2.4, .790), (2.9, .800), (3.2, .800), (3.5, .787), (3.77, .752), (3.98, .700), (4.15, .625)], bombe=.026, montante=[(-2.075, .10), (-.9, .08), (-.5, .055), (0, .030), (1.0, .030)],
            vasca=[('t', 0, .33), ('t', .46, .305, .06), ('t', .620, .20, .08), ('t', .620, -.50, .10), ('t', .46, -.605, .06), ('t', 0, -.615)], gobbe=[dict(x=0, piatta=.46, largo=.14, alta=[(-1.02, 0), (-.86, .050), (-.68, .058), (-.626, 0)])],
            telaio=dict(largo=.030, alto=.022, piede=.012, col=CROMO)),
        coperchio=[('t', 0, -1.045), ('t', .42, -1.030, .08), ('t', .530, -1.16, .10), ('t', .400, -1.80)], portellone=[('f', -1.86, .60)], portellone_giu=[('r', .355, .52, .03), ('r', .33, .455, .04), ('r', 0, .445)],
        dorso_ap=[dict(q=[('t', 0, -.630), ('t', .52, -.630, .03), ('t', .615, -.655, .04), ('t', .59, -.88, .10), ('t', .42, -.975, .15), ('t', 0, -1.0)], col=TELA, giu=-.008, lontana=1, fine=.5),
            dict(q=[('t', 0, -.780), ('t', .38, -.775, .1), ('t', .57, -.750), ('t', .57, -.761), ('t', .38, -.788, .1), ('t', 0, -.793)], col=(22, 21, 21), giu=-.010, solo='minuti'),
            dict(q=[('t', 0, -.880), ('t', .38, -.870, .1), ('t', .56, -.835), ('t', .56, -.846), ('t', .38, -.883, .1), ('t', 0, -.893)], col=(22, 21, 21), giu=-.010, solo='minuti')],
        vetri=dict(sopra=[(-1.2, .05), (-.4, .05), (.1, .045), (.45, .040), (1.0, .040)], cornice=(.013, .013), montante=.03, telaio=.004, divisori=[]),
        porta=dict(y=.245, raggio=.06, arco=.05), maniglie=[(.15, .700)], maniglia_col=CROMO, sottoporta=(.215, .210),
        specchio=dict(p=(.790, .885, .335), l=(.120, .100, .100), col=CROMO, uno=1, piede=(CROMO, .5)),
        muso_ap=[
            dict(ovale=(0, .340, .252, .072, 2.4), col=CROMO, giu=-.004, solo='fuga'),
            dict(ovale=(0, .340, .236, .058, 2.4), col=BOCCA, giu=.05, ombra=.7, lontana=1, stecche=[(.309, .011), (.340, .011), (.371, .011)], scol=CROMO, sgiu=.2),
            dict(q=[('d', 0, .402), ('d', .016, .402), ('d', .016, .278), ('d', 0, .278)], pm=1, col=BIANCO, solo='minuti'),
            dict(q=[('d', .455, .338, .012), ('d', .625, .352, .015), ('d', .625, .312, .015), ('d', .455, .298, .012)], pm=20, col=(206, 112, 26), giu=.002)], targa_ant=(.216, .048),
        fari=[dict(ovale=(.592, .628, .085, .085), fondo='cromo', giu=.030, cornice=dict(larga=.011, sporge=.010, col=CROMO), pezzi=[
            dict(t='parabola', p=(.592, .624), r=.062, lontana=1), dict(t='palpebra', linea=[('d', .48, .678), ('d', .70, .684)], lato='su')])],
        paraurti=[dict(dove='muso', y=.405, da=.265, fino=1.58, **MEZZO), dict(dove='coda', y=.405, da=.30, fino=-1.62, **MEZZO, rostri=dict(x=.330, largo=.046, alto=.105, sporge=.018))],
        coda_ap=[],
        fanali=[dict(q=[('r', .400, .560, .015), ('r', .560, .572, .02), ('r', .600, .540, .02), ('r', .580, .488, .02), ('r', .405, .478, .015)], sporge=.016, pezzo=0, col=(196, 18, 24), strisce=[dict(q=[('r', .505, .560, .006), ('r', .556, .564, .02), ('r', .590, .538, .02), ('r', .572, .496, .02), ('r', .505, .490, .006)], col=(214, 110, 26), pm=20)])],
        targa_post=dict(y=.385, tasca=[('r', 0, .450), ('r', .27, .448, .02), ('r', .28, .322, .02), ('r', 0, .320)], pm=1, col=BIANCO),
        scarico=[dict(x=-.26, y=.215, z=.055, r=.024, giu=.1, vicina=1)], sportellino=(-1.28, .69, .050),
        interni=dict(poggiatesta=0, sedile=(134, 84, 52), bordi=(160, 108, 72), pannello=(112, 70, 44), inserto=(134, 84, 52), bracciolo=(50, 40, 38), plancia=(54, 51, 50), fondo=(40, 36, 34), volante=(122, 76, 40)),
        ruota='ferro_spider', larga_ruota=.17, ruota_dentro=(.130, .110), luce=.052, posti=2, canalina=0,
        guidata=dict(torce=6, corda=.015, tol=.0026, passo=1.35, arco=17, piega=(-.05, -.022, .022, .055), file=(.26, .36, .46, .74)), vicina=dict(torce=22, corda=.058), lontana=dict(piatta=True, tol=.055, corda=.14)),
}
