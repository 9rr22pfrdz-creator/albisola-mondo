# Scocca `suvcuneo`: suv a cuneo, cinque porte, tutto a facce. Il muso è un prisma: tre facce per lato con gli spigoli vivi che si spostano salendo; cofano a pieghe, vetri stretti, tetto che corre giù
# fino alla coda tronca. Archi e soglie di plastica nera. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py e in tools/forme/utilitaria.py.
from auto_tinte import *
CARBONE = (34, 35, 38)   # plastica scura satinata di archi, soglie e paraurti
SHAPES = {
    'suvcuneo': dict(L=5.06, W=1, hr=1.635, hh=.95, hb=1.15, fa=.97, ra=1.1, dA=1.55, dB=2.42, eC=1.35, eD=.42, yD=1.2, wr=.39, y0=.17, tw=.66, nose=.2, tail=.16, bz=-.13, zf=.86, zd=-1.28, clad=True),
}
CERCHI = {
    'spicchi_cuneo': dict(n=6, lati=16, coppia=.36, mozzo=.20, dentro=.10, fuori=.235, cava=.018, tappo=.14, col=(46, 48, 52), lato=(22, 23, 25), bordo=(60, 62, 66), smusso=(188, 191, 195), misure=dict(r=.39, larg=.30, quota=.765, pinza=(226, 178, 28))),
}
TRATTI = {
    'suvcuneo': dict(
        base=dict(y0=.17, hr=1.635),
        cintura=[(-2.53, 1.215), (-1.9, 1.235), (-1.3, 1.215), (-.5, 1.175), (.3, 1.135), (.98, 1.095), (1.5, 1.045), (2.0, .985), (2.53, .88)],
        fianco=[(.13, .90), (.18, .935), (.24, .955), (.34, .965), (.44, .968), (.56, .985), (.70, 1.0), (.80, 1.0), (.90, .990), (.96, .972), (1.0, .945), (1.05, .905), (1.2, .800), (1.35, .705), (1.47, .635), (1.65, .54)],
        pianta=[(-2.53, .90), (-2.1, .965), (-1.45, 1.0), (-.8, .985), (0, .975), (.8, .980), (1.5, 1.0), (1.95, .975), (2.53, .90)],
        pianta_alta=[(-2.53, .74), (-1.9, .85), (-1.3, .93), (-.6, .985), (0, 1.0), (.5, .985), (1.0, .955), (1.6, .92)],
        muso=[(.13, .09), (.18, .045), (.24, .020), (.34, .010), (.50, .004), (.64, 0), (.72, .004), (.80, .022), (.86, .050), (.92, .11), (1.0, .28)], muso_curva=(.02, 2), muso_angolo=[(.2, .04), (.5, .045), (.9, .06)],
        muso_pianta=[(.22, [(0, 0, .05), (.44, .020), (.72, .105), (.93, .34)]), (.46, [(0, 0, .05), (.58, .035), (.80, .135), (.95, .33)]), (.66, [(0, -.010, .05), (.46, .022), (.76, .120), (.95, .36)]), (.88, [(0, .0, .05), (.36, .030), (.70, .150), (.94, .44)])],
        muso_spigoli=[dict(p=[(0, .640), (.46, .655), (.90, .700)], forte=.016, su=.12, giu=.05)],
        cofano=[(0, .845), (.05, .872), (.12, .898), (.30, .938), (.60, .985), (1.0, 1.035), (1.3, 1.072), (1.55, 1.105), (1.8, 1.14)], cofano_bombe=.055, nervatura=[dict(davanti=.42, dietro=.74, alta=.024), dict(davanti=.12, dietro=.36, alta=.018)],
        tetto=[(1.32, .96), (1.55, 1.110), (1.78, 1.258), (2.02, 1.402), (2.22, 1.510), (2.42, 1.588), (2.64, 1.626), (2.92, 1.635), (3.25, 1.618), (3.60, 1.574), (3.92, 1.505), (4.22, 1.412), (4.48, 1.318), (4.70, 1.250), (4.90, 1.225), (5.06, 1.225)], tetto_bombe=.046, vetro_curva=.18,
        coda=[(.17, .20), (.24, .12), (.32, .060), (.42, .022), (.55, .0), (.66, .004), (.74, .030), (.80, .050), (.92, .058), (1.02, .048), (1.10, .022), (1.17, 0), (1.22, 0), (1.35, .2)], coda_curva=(.16, 1.7), coda_angolo=[(.2, .05), (.6, .06), (1.2, .05)],
        smusso=[(-2.53, .025), (-1.3, .045), (0, .05), (.4, .045), (1.0, .040), (1.5, .035), (2.5, .030)], spigolo_coda=.012, archi=(.012, .028, .044), labbro=(.016, .007),
        piega=dict(z=[(-2.3, 1.010), (-1.43, 1.000), (-.7, .955), (.3, .905), (1.5, .845), (2.2, .80)], forte=.024, da=-2.35, a=2.1),
        spigoli=[dict(z=[(-1.0, .62), (0, .50), (1.0, .40)], forte=.022, su=.20, giu=.10, da=-1.05, a=1.10, sfuma=.35)],
        fondo=.215,
        cofano_filo=dict(d=[(.9, .090), (1.4, .088), (1.8, .075)], punti=[('t', .80, 2.02, .03), ('t', .62, 2.24, .03), ('t', .40, 2.40, .03), ('t', 0, 2.46)], punta=1.80, angolo=('t', .40, 2.40)),
        montante=[(-2.53, .075), (-1.1, .070), (0, .060), (.25, .052), (1.1, .052)],
        faro=None, muso_giunto=50, muso_fuga=(.012, 0, .024),
        fari=[dict(q=[('d', .43, .800, .006), ('d', .62, .765, .006), ('d', .655, .725, .006), ('d', .84, .752, .02), ('f', 2.06, .815, .006), ('f', 2.03, .868, .006), ('d', .82, .845, .02), ('d', .47, .838, .006)], fondo='antracite', giu=.032, pezzi=[
            dict(t='cubi', linea=[('d', .49, .812), ('d', .64, .805)], n=3, lato=(.034, .024)), dict(t='cubi', linea=[('d', .68, .79), ('d', .84, .805)], n=3, lato=(.013, .055), inclina=30, lontana=1)])],
        portellone=[('f', -2.30, 1.11)], tetto_fine=-1.20,
        dorso=1, lunotto=[('t', 0, -1.27), ('t', .50, -1.30, .03), ('t', .60, -2.02, .05), ('t', 0, -2.10)], coperchio=[('t', 0, -1.235), ('t', .545, -1.265, .05), ('t', .68, -2.10, .05), ('t', .70, -2.33)], portellone_giu=[('r', .68, .92, .04), ('r', .60, .70, .04), ('r', 0, .69)],
        coda_giunto=128, coda_fuga=(.10, -.10),
        vetri=dict(sopra=[(-1.8, .060), (-1.0, .050), (-.3, .044), (.2, .042), (.6, .046), (1.1, .046)], cornice=(.013, .016), montante=.040, telaio=.013, specchio=.74, inclina=.13, barra=.036, chiude=(-1.72, -1.34), spigolo=.04, sul_dorso=1),
        porta=dict(y=.385, raggio=.05, arco=.05, stacco=40), maniglie=[(.165, .965), (.175, 1.005)],
        sottoporta=(.375, .345), specchio=dict(p=(1.0, 1.155, .80), l=(.215, .145, .170), col=LUCIDO),
        clad=dict(largo=.060, sporge=.014, col=CARBONE, quadro=2.),
        muso_ap=[
            dict(q=[('d', 0, .268), ('d', .60, .268), ('f', 2.02, .300), ('f', 2.02, .14), ('d', 0, .14)], col=CARBONE, tutto=1),
            dict(q=[('d', 0, .625), ('d', .42, .625, .01), ('d', .54, .500, .01), ('d', .44, .335, .01), ('d', 0, .335)], col=BOCCA, giu=.05, ombra=.7, lontana=1, pali=[(.30, .034)], scol=CARBONE, vicina=1),
            dict(q=[('d', .60, .610, .01), ('d', .86, .640, .01), ('d', .90, .48, .01), ('d', .80, .345, .01), ('d', .56, .335, .01), ('d', .66, .47, .01)], col=BOCCA, giu=.05, ombra=.8, lontana=1, stecche=[(.43, .014), (.52, .014)], scol=GRIGLIA, vicina=1),
        ], targa_ant=(.430, .055),
        coda_ap=[dict(q=[('r', 0, .52), ('r', .58, .52, .03), ('r', .72, .62, .03), ('f', -2.2, .62, .02), ('f', -2.1, .10), ('r', 0, .14)], col=CARBONE, giu=.0, lontana=1)],
        targa_post=dict(y=.80, tasca=[('r', 0, .885), ('r', .30, .885, .01), ('r', .27, .725, .01), ('r', 0, .725)], col=NERO, pm=0),
        fanali=[dict(q=[('r', .46, 1.075, .005), ('r', .60, 1.085, .005), ('r', .56, .985, .005), ('r', .42, .985, .005)], copie=[(0, 0), (.13, 0), (.26, 0)], sporge=.0, strisce=[], col=(190, 20, 28), lontano=(190, 20, 28))],
        estrattore=dict(q=[('r', 0, .42), ('r', .46, .42, .02), ('r', .56, .20), ('r', 0, .20)], giu=.16, pinne=(.10, .28), fuori=.03, spessa=.018),
        scarico=[dict(x=.66, y=.330, z=.06, r=.050, doppio=True, fondo=0, vicina=1), dict(x=.78, y=.330, z=.06, r=.050, doppio=True, fondo=0, vicina=1)],
        fianco_ap=[dict(q=[('f', 1.10, .235), ('f', 1.06, .345, .02), ('f', -.86, .385, .02), ('f', -.95, .235)], col=CARBONE, giu=-.010, lontana=1),
            dict(q=[('f', 1.04, .985, .012), ('f', .915, 1.015, .012), ('f', .955, .845, .012)], col=NERO, giu=.02, vicina=1)],
        ruota='spicchi_cuneo', larga_ruota=.30, ruota_dentro=(.150, .150), luce=.055, antenna=dict(z=-1.05),
        interni=dict(sportivi=1, sedile=(52, 51, 52), bordi=(206, 168, 40), pannello=(48, 48, 49), inserto=(70, 70, 72), bracciolo=(46, 46, 47)),
        ala=dict(tipo='labbro', x=.74, lungo=.040, alto=.022, largo=.12),
        guidata=dict(passo=1.6, anelli=(.030, .060, .110, .180, .265)), lontana=dict(piatta=True, tol=.06, corda=.14)),
}
