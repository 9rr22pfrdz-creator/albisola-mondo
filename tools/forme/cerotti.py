# Scocca `cerotti`: due volumi corto e tondo, cinque porte, muso alto e spuntato, cupola di vetro in piedi, lunotto e coda in una curva sola fino al paraurti. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
import math
from auto_tinte import *
SHAPES = {
    'cerotti': dict(L=3.96, W=.87, hr=1.47, hh=.89, hb=.99, fa=.78, yD=1.06, eD=.22, wr=.305, y0=.165, tw=.73, nose=.16, tail=.36, ra=.64, dA=.91, dB=1.7, eC=.58, bz=-.08, zf=.82),
}
# cinque petali larghi e tondi
CERCHI = {
    'margherita5': dict(lati=16, n=5, mozzo=.34, dentro=.27, fuori=.40, pancia=.12, cava=.012, tappo=.18, col=(186, 189, 193), lato=(82, 84, 88), bordo=(190, 193, 197), misure=dict(r=.305, larg=.19, quota=.69)),
}
def punto(x, y, l=.090, s=.018, g=25):   # un punto della cucitura: un bastoncino inclinato di g gradi, coi capi tondi
    a = math.radians(g); u, v = (math.sin(a) * l / 2, math.cos(a) * l / 2), (math.cos(a) * s / 2, -math.sin(a) * s / 2)
    return [('d', x + i * u[0] + j * v[0], y + i * u[1] + j * v[1], s * .45) for i, j in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
TRATTI = {
    'cerotti': dict(
        base=dict(y0=.165, hr=1.47),
        guidata=dict(torce=4.5, file=(.26, .34, .42, .52, .62, .72, .80, .88, .95)),
        cintura=[(-1.95, 1.062), (-1.3, 1.030), (-.91, 1.010), (-.4, .984), (.08, .962), (.6, .942), (1.07, .922), (1.98, .86)],
        fianco=[(.13, .865), (.17, .914), (.215, .950), (.26, .970), (.31, .979), (.37, .984), (.46, .991), (.58, .998), (.68, 1.0), (.78, .998), (.87, .987), (.94, .966), (1.0, .938), (1.06, .908), (1.2, .840), (1.35, .762), (1.47, .690), (1.65, .57)],
        pianta=[(-1.98, .90), (-1.65, .966), (-1.3, 1.0), (-.7, .996), (0, .992), (.6, .994), (1.1, .986), (1.45, .955), (1.7, .905), (1.98, .83)],
        pianta_alta=[(-1.98, .72), (-1.6, .835), (-1.2, .920), (-.6, .980), (0, 1.0), (.5, .985), (1.0, .950), (1.5, .90)],
        muso=[(.12, .20), (.16, .13), (.20, .072), (.26, .030), (.34, .008), (.44, 0), (.56, 0), (.64, .006), (.70, .020), (.75, .042), (.80, .080), (.86, .150), (.94, .30)],
        muso_curva=.215, muso_angolo=[(.2, .30), (.5, .38), (.8, .38)],
        cofano=[(0, .690), (.06, .770), (.15, .834), (.32, .890), (.64, .930), (.91, .950), (1.2, .97)],
        cofano_bombe=.088, nervatura=dict(davanti=.34, dietro=.52, alta=.010),
        tetto=[(.70, .800), (.91, .950), (1.1, 1.086), (1.3, 1.222), (1.5, 1.342), (1.68, 1.420), (1.9, 1.456), (2.15, 1.470), (2.45, 1.466), (2.75, 1.450), (3.05, 1.428), (3.3, 1.400), (3.42, 1.372), (3.96, 1.17)],
        tetto_bombe=.056, vetro_curva=.17,
        coda=[(.12, .22), (.17, .140), (.22, .088), (.30, .046), (.40, .018), (.50, .004), (.60, 0), (.70, .006), (.80, .030), (.88, .064), (.96, .112), (1.04, .182), (1.12, .268), (1.22, .384), (1.32, .500), (1.40, .600), (1.5, .73)],
        coda_curva=.20, coda_angolo=[(.2, .28), (.6, .36), (.95, .30), (1.1, .20), (1.4, .13)],
        smusso=[(-2, .10), (-1.2, .09), (0, .075), (.3, .060), (.8, .057), (1.0, .090), (1.4, .13), (2, .15)],
        archi=(.012, .024, .034), labbro=(.016, .007),
        # fianco liscio e pieno: una sola piega tonda appena sotto le maniglie
        piega=dict(z=[(-1.9, .82), (0, .80), (1.1, .78)], forte=0, da=-1.92, a=1.16),
        solchi=[dict(z=[(-1.9, .800), (-.8, .792), (.2, .776), (1.3, .752)], forte=-.010, alto=.045, da=-1.95, a=1.35, sfuma=.7)],
        fondo=.186,
        cofano_filo=dict(d=[(.86, .072), (1.0, .080), (1.25, .100)], punti=[('t', .725, 1.38, .12), ('t', .650, 1.53, .14), ('t', .53, 1.675, .14), ('t', .38, 1.795, .04), ('t', .20, 1.846, .2), ('t', 0, 1.862)], punta=1.25, angolo=('t', .38, 1.795)),
        montante=[(-2, .090), (0, .080), (.25, .054), (.9, .054)],
        # mandorla: la punta verso il centro
        faro=[('f', 1.35, .770, .10), ('f', 1.52, .700, .10), ('d', .66, .662, .12), ('d', .52, .690, .12), ('d', .365, .762, .010)],
        faro_giunto=1, muso_giunto=50,
        faro_dentro=dict(fondo='cromo', fume=.45, giu=.040, pezzi=[
            dict(t='lente', p=(.520, .755), r=.036, lontana=1), dict(t='lente', p=(.615, .755), r=.044)]),
        fanale=[('r', .600, .815, .02), ('r', .70, .850, .05), ('f', -1.70, .880, .04), ('f', -1.62, .975, .06), ('f', -1.69, 1.030, .05)],
        portellone=[('r', .530, 1.345), ('r', .610, 1.18, .1), ('r', .640, 1.06, .06), ('r', .625, .970)], portellone_giu=[('r', .575, .740, .08), ('r', .520, .640, .08), ('r', .38, .606, .1), ('r', 0, .600)],
        fanale_giunto=2, coda_giunto=126, portellone_fuga=1,
        lunotto=[('r', 0, 1.345), ('r', .40, 1.338, .1), ('r', .500, 1.316, .09), ('r', .585, 1.120, .10), ('r', .43, 1.060, .2), ('r', 0, 1.045)],
        tetto_fine=-1.415,
        vetri=dict(sopra=[(-1.6, .070), (-.3, .056), (.2, .050), (.6, .050), (1.0, .050)], chiude=(-1.150, -1.120), spigolo=.045, cornice=(.013, .015), montante=.042, telaio=.015, specchio=.66, inclina=.13, barra=.040),
        porta=dict(y=.300, raggio=.06, arco=.05), maniglie=[(.165, .842), (.165, .858)],
        sottoporta=(.242, .232),
        specchio=dict(p=(.930, 1.005, .72), l=(.200, .145, .160)),
        muso_ap=[
            dict(q=[('d', 0, .220), ('d', .5, .220), ('f', 1.42, .230), ('f', 1.42, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .619), ('d', .300, .619, .016), ('d', .312, .600), ('d', .300, .581, .016), ('d', 0, .581)], col=BOCCA, giu=.024, ombra=.7, lontana=1),
            *[dict(q=punto(x, .600), col=METALLO, giu=-.008, solo='fuga') for x in (.112, .224)],
            dict(q=[('d', 0, .382), ('d', .425, .382, .038), ('d', .425, .300, .038), ('d', 0, .300)], col=BOCCA, giu=.028, ombra=.8, lontana=1, stecche=[(.341, .012)], scol=GRIGLIA),
        ], targa_ant=(.475, .055),
        coda_ap=[
            dict(q=[('r', 0, .285), ('r', .48, .285, .06), ('r', .64, .265, .05), ('r', .70, .165), ('r', 0, .165)], col=PLAST, giu=.012, lontana=1),
            dict(q=[('r', .46, .392, .01), ('r', .62, .398, .01), ('r', .62, .368, .01), ('r', .47, .362, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.760, tasca=[('r', 0, .848), ('r', .285, .845, .02), ('r', .30, .690, .02), ('r', 0, .687)]),
        fanale_dentro=dict(col=(130, 9, 14)),
        fanali=[dict(q=[('r', .612, .955), ('r', .50, .905, .05), ('r', .47, .835, .05), ('r', .52, .790, .05), ('r', .590, .805)], sporge=.012, col=(130, 9, 14))],
        tergilunotto=dict(y=1.075, su=.02, l=.34), antenna=-1.22, scarico=[dict(x=-.44, y=.240, z=.070, r=.025, giu=.25)], sportellino=(-1.42, .870, .062),
        ruota='margherita5', larga_ruota=.19, ruota_dentro=.098, luce=.045),
}
