# Scocca `falo`: due volumi lungo e a cuneo, cinque porte, parabrezza molto avanti e coricato, tetto in un arco solo che cala verso la coda alta, aletta a becco sul lunotto. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'falo': dict(L=4.36, W=.91, hr=1.485, hh=.87, hb=1.03, fa=.9, yD=1.12, eD=.16, wr=.32, y0=.155, tw=.68, nose=.22, tail=.14, ra=.81, dA=.96, dB=1.97, eC=.57, bz=-.08, zf=.88),
}
# sette razze appena girate, come lingue di fiamma
CERCHI = {
    'lingue7': dict(lati=16, n=7, mozzo=.28, dentro=.185, fuori=.265, gira=.20, cava=.012, col=(190, 193, 197), lato=(70, 72, 76), bordo=(196, 199, 203), misure=dict(r=.32, larg=.22, quota=.71)),
}
TRATTI = {
    'falo': dict(
        base=dict(y0=.155, hr=1.485), vetro_lontano=0,
        guidata=dict(torce=4.5, file=(.26, .34, .42, .52, .62, .72, .80, .88, .95), muso=(.254, .32, .39, .46, .53, .64, .69, .74, .79, .84)),
        cintura=[(-2.1, 1.165), (-1.5, 1.122), (-1.05, 1.082), (-.5, 1.040), (.09, 1.004), (.6, .978), (1.22, .950), (2.18, .84)],
        fianco=[(.13, .855), (.17, .906), (.215, .946), (.26, .966), (.31, .972), (.37, .970), (.46, .977), (.58, .992), (.70, 1.0), (.79, .998), (.87, .984), (.93, .960), (1.0, .920), (1.06, .884), (1.2, .806), (1.35, .716), (1.49, .628), (1.65, .52)],
        pianta=[(-2.18, .915), (-1.8, .976), (-1.4, 1.0), (-.8, .986), (0, .978), (.6, .984), (1.2, .992), (1.55, .968), (1.85, .915), (2.18, .83)],
        pianta_alta=[(-2.18, .74), (-1.75, .835), (-1.25, .915), (-.6, .976), (0, 1.0), (.5, .985), (1.0, .945), (1.5, .89), (2.1, .82)],
        # il davanti: naso di squalo. Il cofano scende in una linea sola fino alla punta, che è l'orlo sopra la feritoia; sotto, la faccia rientra e la lama in basso torna fuori. In pianta una freccia larga: in mezzo tesa, poi una retta sola che scappa fino all'arco
        muso=[(.12, .17), (.16, .105), (.20, .064), (.26, .044), (.34, .034), (.42, .022), (.48, .008), (.54, 0), (.60, .002), (.645, .012), (.69, .040), (.74, .090), (.80, .170), (.87, .300), (.94, .460), (1.10, .666), (1.40, 1.210), (1.60, 1.424)],
        muso_curva=(.03, 2), muso_angolo=[(.2, .14), (.5, .16), (.8, .20), (1.05, .38)],
        muso_pianta=dict(curva=.05, sezioni=[
            (.22, [(0, 0, .16), (.48, .040, .04), (.68, .130, .05), (.90, .320)]),
            (.45, [(0, 0, .16), (.46, .045, .03), (.62, .135, .05), (.90, .370)]),
            (.62, [(0, 0, .18), (.42, .050, .03), (.60, .155, .05), (.88, .400)]),
            (.78, [(0, 0, .20), (.34, .060, .05), (.56, .170, .06), (.86, .420)]),
            (1.05, [(0, 0, .20), (.34, .022, .05), (.56, .066, .06), (.86, .172)])]),   # sopra il cofano, il giro dei montanti di sempre
        muso_spigoli=strette(
            dict(p=[(0, .604), (.34, .613), (.47, .630)], forte=.019, su=.10, giu=.014, sfuma=.32),   # la punta: l'orlo sopra la feritoia
            dict(p=[(.28, .486), (.40, .508), (.62, .574), (.86, .670)], forte=.020, su=.03, giu=.15, sfuma=(.17, .10)),   # la piega che dalla feritoia sale sotto il faro e va all'arco
            dict(p=[(0, .208), (.52, .213), (.80, .243), (.92, .272)], forte=.024, su=.028, giu=.02, sfuma=.36)),   # la lama in basso
        muso_fuga=(.012, 0, .024),
        cofano=[(0, .592), (.03, .650), (.08, .715), (.15, .775), (.34, .866), (.67, .936), (.96, .982), (1.3, 1.01)],
        cofano_bombe=.085, nervatura=[dict(davanti=.46, dietro=.66, alta=.022, alta_vetro=0), dict(davanti=.20, dietro=.50, alta=.018, alta_vetro=.024)],
        tetto=[(.72, .862), (.96, .985), (1.22, 1.122), (1.46, 1.245), (1.72, 1.367), (1.97, 1.448), (2.2, 1.480), (2.45, 1.490), (2.75, 1.480), (3.05, 1.457), (3.35, 1.426), (3.6, 1.394), (3.8, 1.362), (4.36, 1.22)],
        tetto_bombe=.054, vetro_curva=.18,
        coda=[(.12, .23), (.17, .145), (.22, .080), (.30, .030), (.42, .005), (.52, 0), (.60, .008), (.68, .028), (.76, .044), (.86, .060), (.95, .080), (1.04, .112), (1.12, .168), (1.2, .290), (1.3, .455), (1.38, .580), (1.5, .76)],
        coda_piega=dict(y=.575, alto=.022, fondo=.014), coda_curva=.17, coda_angolo=[(.2, .22), (.6, .26), (.95, .20), (1.1, .13), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .13), (2, .15)],
        archi=(.012, .026, .058), labbro=(.016, .007),
        # la piega corta: nasce dalla codina del fanale, passa sotto la maniglia dietro e muore sulla porta davanti; in basso la lamiera scavata che risale verso la coda
        piega=dict(z=[(-2.1, 1.000), (-1.5, .962), (-.9, .925), (-.3, .892), (.4, .860)], forte=.024, da=-2.3, a=.50),
        solchi=[dict(z=[(-2.1, .880), (-1.37, .860), (-.5, .830)], forte=.014, alto=.13, da=-2.6, a=-.30, sfuma=1.0), dict(z=[(-1.0, .520), (-.2, .455), (.9, .390)], forte=-.018, alto=.085, da=-1.15, a=1.05, sfuma=.5)],
        fondo=.178,
        cofano_filo=dict(d=[(.86, .072), (1.05, .078), (1.42, .092)], punti=[('t', .738, 1.58, .12), ('t', .660, 1.75, .12), ('t', .548, 1.888, .12), ('t', .40, 1.990, .12), ('t', .20, 2.042, .2), ('t', 0, 2.054)], punta=1.42, angolo=('t', .40, 1.990)),
        montante=[(-2, .078), (0, .076), (.25, .054), (.9, .054)],
        # lama stretta tirata indietro sul parafango
        muso_giunto=50,
        fari=[dict(q=[('d', .465, .648, .012), ('d', .64, .722, .06), ('f', 1.64, .808, .015), ('f', 1.69, .762, .04), ('d', .765, .685, .06), ('d', .62, .606, .05), ('d', .475, .592, .012)], fondo='nero', giu=.030, pezzi=[   # verso il centro due barre basse una sull'altra; verso il fianco la virgola: testa tonda e codina che sale fino alla punta
            dict(t='lente', p=(.553, .667), rx=.058, ry=.0110, quadro=5, ghiera=None), dict(t='lente', p=(.553, .637), rx=.058, ry=.0110, quadro=5, ghiera=None),
            dict(t='guida', linea=[('d', .668, .690), ('d', .730, .718), ('f', 1.715, .766), ('f', 1.655, .800)], largo=(.036, .022, .013, .005), lontana=1), dict(t='perla', p=(.664, .689), r=.019, sotto=0),
            dict(t='guida', lungo=(('d', .49, .592), ('d', .75, .676)), dentro=.010, largo=.006, luce='ambra', solo='minuti')])],
        fanale=[('r', .640, .872, .004), ('r', .672, .945, .05), ('r', .735, .990, .06), ('f', -1.88, 1.020, .08), ('f', -1.67, 1.058, .010), ('f', -1.86, 1.078, .08)],
        portellone=[('r', .604, 1.265), ('r', .634, 1.18, .08), ('r', .662, 1.10, .05), ('r', .660, 1.040)], portellone_giu=[('r', .628, .800, .06), ('r', .600, .670, .06), ('r', .56, .620, .05), ('r', .40, .600, .1), ('r', 0, .594)],
        fanale_giunto=2, coda_giunto=124,
        lunotto=[('r', 0, 1.312), ('r', .42, 1.306, .1), ('r', .510, 1.288, .04), ('r', .590, 1.150, .06), ('r', .43, 1.108, .2), ('r', 0, 1.096)],
        tetto_fine=-1.615,
        vetri=dict(sopra=[(-1.6, .056), (-.3, .050), (.2, .048), (.6, .050), (1.0, .050)], coda=[(-1.66, .040), (-1.10, 0)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.72, inclina=.13, barra=.040, divisori=[(-1.33, .055)]),
        porta=dict(y=.285, raggio=.05, arco=.05, stacco=38), maniglie=[(.165, .872), (.300, .905)],
        sottoporta=(.232, .222),
        specchio=dict(p=(.965, 1.025, .76), l=(.205, .145, .165)),
        muso_ap=[
            dict(q=[('d', 0, .187), ('d', .55, .192), ('d', .80, .220), ('f', 1.70, .234), ('f', 1.50, .234), ('f', 1.50, .155), ('d', 0, .155)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .574), ('d', .30, .577, .15), ('d', .402, .587, .012), ('d', .384, .511, .025), ('d', .30, .502, .15), ('d', 0, .500)], col=BOCCA, giu=.030, ombra=.7, lontana=1, stecche=[(.538, .010)], scol=METALLO),   # la feritoia, all'ombra della punta
            dict(q=[('d', 0, .352), ('d', .428, .356, .03), ('d', .446, .278, .03), ('d', 0, .272)], col=BOCCA, giu=.032, ombra=.8, lontana=1, stecche=[(.299, .012), (.328, .012)], scol=GRIGLIA, fino=.44),
            # la virgola del fendinebbia, scavata nella guancia: la punta sale verso l'arco
            dict(q=[('d', .505, .352, .02), ('d', .640, .396, .05), ('d', .744, .476, .010), ('d', .768, .458, .010), ('d', .718, .334, .06), ('d', .64, .278, .05), ('d', .515, .272, .02)], col=BOCCA, giu=.030, ombra=.8, lontana=1, fendi=(.655, .340, .032)),
        ], targa_ant=(.427, .055),
        coda_ap=[
            dict(q=[('r', 0, .300), ('r', .50, .300, .06), ('r', .68, .270, .05), ('r', .75, .200, .03), ('r', .75, .155), ('r', 0, .155)], col=PLAST, giu=.012, lontana=1),
            dict(q=[('r', .54, .395, .01), ('r', .72, .405, .01), ('r', .725, .372, .01), ('r', .56, .360, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.760, tasca=[('r', 0, .850), ('r', .29, .847, .02), ('r', .305, .690, .02), ('r', 0, .687)], listello=(.255, .834, .010, METALLO)),
        fanale_dentro=dict(lontano=(84, 6, 10), col=(78, 5, 9), strisce=[
            dict(lungo=(('r', .672, .945), ('f', -1.70, 1.052)), da=.012, a=.036, col=(230, 34, 38))]),
        fanali=[dict(curva=[('r', .646, 1.038), ('r', .560, 1.056), ('r', .478, 1.022), ('r', .446, .955), ('r', .478, .888), ('r', .556, .856), ('r', .630, .868)], sporge=.012, col=(78, 5, 9), anelli=[(.552, .956, .070)])],
        tergilunotto=dict(y=1.115, su=.02, l=.32), antenna=-1.42, scarico=(), sportellino=(-1.56, .860, .064),
        ruota='lingue7', larga_ruota=.22, ruota_dentro=.098, luce=.045,
        ala=dict(x=.572, davanti=.10, lungo=.30, scende=.014, h=.040, sotto=1.302, stop=.17)),
}
