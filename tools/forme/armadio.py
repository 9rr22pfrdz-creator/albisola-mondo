# Scocca `armadio`: il fuoristrada di lusso (Armadio), cinque porte: una scatola alta coi fianchi dritti e i vetri piatti, cofano a coperchio fra due mensole larghe, faccia verticale piena da parte a parte coi fari
# quadri doppi in una fascia nera, paraurti a blocco, archi riportati in tinta, tre finestrini staccati, la scorta in un coperchio tondo sulla porta che si apre di lato. Le misure sono gli stessi numeri di
# js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
CROMO, GOMMA, SATINO = (190, 193, 198), (26, 27, 29), (150, 153, 157)   # fili lucidi; paracolpi; pedana e piastra
SHAPES = {
    'armadio': dict(L=4.6, W=.89, hr=1.95, hh=1.17, hb=1.25, fa=.80, ra=.95, dA=1.26, dB=1.58, eC=.31, eD=.25, yD=1.26, wr=.395, y0=.27, nose=.05, tail=.04, tw=.93, bz=-.06, zf=.92, zd=-.93, clad=True),
}
def striscia(z0, z1, y=.935, h=.019, **k): return dict(q=[('f', z0, y + h, .004), ('f', z1, y + h, .004), ('f', z1, y - h, .004), ('f', z0, y - h, .004)], **k)
STACCHI = ((1.960, .935), (.905, -.045), (-.075, -.915), (-.945, -1.960))   # il paracolpi si ferma alle porte
TRATTI = {
    'armadio': dict(
        base=dict(y0=.27, hr=1.95),
        cintura=[(-2.3, 1.250), (-1.0, 1.250), (.2, 1.248), (.95, 1.238), (2.3, 1.15)],
        fianco=[(.27, .925), (.31, .938), (.38, .944), (.60, .946), (.80, .948), (.90, .948), (1.0, .946), (1.1, .940), (1.2, .932), (1.35, .922), (1.6, .902), (1.8, .885), (1.95, .872)],
        pianta=[(-2.3, .992), (-1.2, 1.0), (1.2, 1.0), (1.8, .998), (2.3, .992)],
        pianta_alta=[(-2.3, .985), (-.6, 1.0), (.6, 1.0), (1.0, .992)],
        muso=[(.27, .26), (.36, .190), (.44, .150), (.52, .133), (.62, .127), (.85, .125), (1.02, .125), (1.07, .129), (1.11, .140), (1.16, .185), (1.25, .30)],
        muso_curva=(.014, 2), muso_angolo=[(.3, .050), (.9, .045)],
        muso_pianta=[(.50, [(0, 0), (.762, .006, .006), (.790, .026, .008), (.86, .034)]), (1.02, [(0, 0), (.762, .006, .006), (.790, .026, .008), (.86, .034)])],
        muso_spigoli=[dict(p=[(0, 1.066), (.60, 1.066), (.648, 1.056)], forte=.018, su=.050, giu=.012, sfuma=.04)],
        cofano=[(0, 1.012), (.08, 1.028), (.14, 1.040), (.22, 1.050), (.6, 1.080), (1.0, 1.108), (1.26, 1.130), (1.45, 1.145)],
        cofano_bombe=.010, nervatura=[dict(davanti=.650, dietro=.690, alta=.078, nasce=(-.4, -.2), cala=.12), dict(davanti=.330, dietro=.400, alta=.014)],
        tetto=[(1.08, .98), (1.26, 1.232), (1.34, 1.425), (1.42, 1.618), (1.50, 1.805), (1.545, 1.875), (1.60, 1.912), (1.72, 1.934), (2.1, 1.946), (2.6, 1.950), (3.4, 1.950), (3.9, 1.945), (4.25, 1.936), (4.5, 1.925)],
        tetto_bombe=.030, vetro_curva=.030,
        coda=[(.27, .32), (.34, .270), (.42, .248), (.50, .240), (1.20, .240), (1.30, .244), (1.6, .260), (1.84, .274), (1.92, .296), (2.0, .36)],
        coda_curva=(.012, 2), coda_angolo=[(.3, .045), (1.0, .045), (1.9, .045)],
        smusso=[(-2.3, .036), (-1.0, .038), (0, .038), (.6, .036), (1.0, .028), (1.4, .024), (2.3, .022)],
        archi=(.004, .003, .003), labbro=(.010, .004),
        piega=dict(z=[(-2.0, 1.135), (0, 1.135), (2.0, 1.110)], forte=.010, da=-2.26, a=2.10),
        spigoli=[dict(z=[(-2.2, .700), (0, .700), (2.2, .700)], forte=.007, su=.10, giu=.02, da=-2.26, a=2.26)],
        solchi=(), fondo=.285,
        cofano_filo=dict(fitto=.0015, d=[(1.0, .042), (1.5, .042), (2.08, .042)], punti=[('t', .795, 2.095, .010), ('t', .775, 2.110, .008), ('t', .30, 2.145, .1), ('t', 0, 2.148)], punta=2.06, angolo=('t', .795, 2.095)),
        montante=[(-2.3, .055), (-1.0, .055), (0, .055), (.25, .050), (1.1, .050)], angolo_vetro=.745, mezzo_punti=30,
        faro=None, muso_giunto=48, muso_fuga=(.05, -.10, .012),
        fari=[dict(q=[('d', .412, .996, .012), ('d', .571, .996, .012), ('d', .571, .834, .012), ('d', .412, .834, .012)], fondo='cromo', lontano=(240, 240, 234), giu=.034, bombato=.006, cornice=dict(larga=.009, sporge=.004, col=CROMO), pezzi=[
                dict(t='parabola', p=(.4915, .904), r=.055), dict(t='guida', linea=[('d', .425, .930), ('d', .425, .982), ('d', .561, .982)], largo=.012)]),
            dict(q=[('d', .587, .996, .012), ('d', .746, .996, .012), ('d', .746, .834, .012), ('d', .587, .834, .012)], fondo='cromo', lontano=(240, 240, 234), giu=.034, bombato=.006, cornice=dict(larga=.009, sporge=.004, col=CROMO), pezzi=[
                dict(t='parabola', p=(.6665, .904), r=.055), dict(t='guida', linea=[('d', .597, .982), ('d', .733, .982), ('d', .733, .930)], largo=.012)])],
        portellone=[('r', .690, 1.850), ('r', .705, 1.50), ('r', .722, 1.25)], portellone_giu=[('r', .725, .860, .03), ('r', .710, .805, .03), ('r', 0, .802)],
        fanale=None, fanale_giunto=1, coda_giunto=134, coda_fuga=(.06, -.10), paraurti_fuga=0,
        fanali=[dict(q=[('r', .545, .775, .010), ('r', .790, .775, .010), ('r', .790, .675, .010), ('r', .545, .675, .010)], pezzo=7, col=(118, 10, 14), sporge=.014, strisce=[
            dict(q=[('r', .554, .767, .006), ('r', .604, .767, .006), ('r', .604, .683, .006), ('r', .554, .683, .006)], col=(222, 218, 214), pm=0),
            dict(q=[('r', .614, .767, .006), ('r', .720, .767, .006), ('r', .720, .683, .006), ('r', .614, .683, .006)], col=(224, 26, 32)),
            dict(q=[('r', .730, .767, .006), ('r', .781, .767, .006), ('r', .781, .683, .006), ('r', .730, .683, .006)], col=(208, 98, 20), pm=20)])],
        lunotto=[('r', 0, 1.812), ('r', .530, 1.804, .05), ('r', .585, 1.330, .05), ('r', 0, 1.320)], tetto_fine=-1.955,
        vetri=dict(sopra=[(-1.9, .085), (-.3, .085), (.4, .082), (1.0, .066)], chiude=(-1.850, -1.830), spigolo=.055, divisori=[(-.060, .175, 1), (-.930, .175, 1)], cornice=(.014, .016), montante=.050, telaio=.013),
        porta=dict(y=.395, raggio=.05, arco=.05), maniglie=[(.115, 1.040), (.115, 1.040)], maniglia_col=GOMMA,
        sottoporta=(.390, .390),
        specchio=dict(p=(.965, 1.345, .850), l=(.175, .145, .080), col=GOMMA), canalina=dict(larga=.024, sporge=.012, col=GOMMA),
        paraurti=[dict(dove='muso', y=.600, alto=.205, sporge=.115, fino=1.975, raggio=.022, bombato=.004, punta=.03, col=None, basso=2, luci=[
                dict(x=(0, .400), y=(-.072, .022), pm=0, col=BOCCA, bordo=GOMMA), dict(x=(.450, .590), y=(-.072, .022), pm=0, col=BOCCA, bordo=GOMMA, lontana=0), dict(x=(.640, .765), y=(-.045, .020), bordo=GOMMA)]),
            dict(dove='coda', y=.560, alto=.150, sporge=.125, fino=-1.835, raggio=.020, bombato=.002, punta=.03, col=None, basso=2)],
        clad=dict(largo=.058, sporge=.046, col=None, quadro=2.8, spessi=1, corti=.530),
        muso_ap=[
            dict(q=[('d', 0, .520), ('d', .60, .520), ('f', 2.05, .520), ('f', 1.85, .520), ('f', 1.85, .10), ('d', 0, .10)], col=PLAST, tutto=1, lontana=1),
            dict(q=[('d', 0, 1.028), ('d', .757, 1.028, .010), ('d', .757, .800, .010), ('d', 0, .800)], col=LUCIDO, giu=.008, ombra=.2, lontana=1),
            dict(q=[('d', 0, 1.016), ('d', .388, 1.016, .012), ('d', .388, .812, .012), ('d', 0, .812)], col=CROMO, giu=-.003, vicina=1),
            dict(q=[('d', 0, 1.004), ('d', .376, 1.004, .008), ('d', .376, .824, .008), ('d', 0, .824)], col=BOCCA, giu=.034, ombra=.7, stecche=[(.848, .008), (.872, .008), (.960, .008), (.984, .008)], scol=GRIGLIA),
            dict(q=[('d', 0, .947), ('d', .383, .947), ('d', .383, .885), ('d', 0, .885)], pm=1, mpm=1, col=BIANCO, giu=-.004, vicina=1),
        ] + [dict(ovale=(x, .916, .021, .021), col=METALLO, giu=-.014, solo='minuti') for x in (0, .115)],
        targa_ant=(.445, .055),
        fianco_ap=[striscia(*z, col=GOMMA, giu=-.010, vicina=1) for z in STACCHI] + [striscia(z0 - .012, z1 + .012, h=.005, col=CROMO, giu=-.013, solo='minuti') for z0, z1 in STACCHI]
            + [dict(q=[('f', a, y + .024, .004), ('f', a + .040, y + .024, .004), ('f', a + .040, y - .024, .004), ('f', a, y - .024, .004)], col=GOMMA, giu=-.014, solo='minuti') for a in (.900, -.080) for y in (1.09, .62)],
        coda_ap=[dict(q=[('r', 0, .505), ('r', .70, .505), ('f', -1.95, .505), ('f', -1.60, .505), ('f', -1.60, .10), ('r', 0, .10)], col=PLAST, tutto=1, lontana=1)], targa_post=dict(y=.728, tasca=[('r', 0, .795), ('r', .280, .795, .006), ('r', .280, .662, .006), ('r', 0, .662)], giu=.006),
        tergilunotto=None, antenna=.55, scarico=[dict(x=-.45, y=.465, z=.100, r=.018, giu=.10)], sportellino=(-1.62, 1.040, .066),
        scorta=dict(x=.105, y=1.175, r=.375, larg=.215, su=.022, coperta=dict(anello=CROMO), cerniere=(1.30, .92), maniglia=1.03, cern_x=(.655, .775), man_x=(-.67, -.53)), cardine='lato',
        pedana=dict(z=(.955, -.805), y=.365, x=.900, larga=.115, alta=.045, tonda=1, col=SATINO, pianta=(GOMMA, .030), bracci=(.60, -.45), lontana=0, tubi=dict(z=(-.58, -.70), y=-.052, r=.032, fuori=-.015)),
        ruota='cinque_armadio', larga_ruota=.24, ruota_dentro=.120, luce=.050, passaruota=.425,
        guidata=dict(torce=8, corda=.024, tol=.006, passo=1.8), vicina=dict(tol=.028, corda=.095, torce=30), lontana=dict(piatta=True, stacchi=1, versi=1, vano=1, tol=.085, corda=.15),
        ),
}
CERCHI = {
    'cinque_armadio': dict(n=5, lati=16, mozzo=.30, dentro=.30, fuori=.40, tappo=.17, cava=.014, col=(150, 153, 158), lato=(58, 60, 64), bordo=(184, 187, 191), misure=dict(r=.395, larg=.24, quota=.66)),   # cinque razze piene
}
