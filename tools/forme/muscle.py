# Scocca `muscle`: la coupé americana muscolosa. Cofano lunghissimo e piano, muso ritto che pende in avanti con l'orlo del cofano a visiera sopra griglia e fari, abitacolo piccolo tirato indietro,
# schiena che spiove fino a una coda tronca, fianchi larghi. Voci e unità come in utilitaria.py e in cima a tools/auto.py; le misure sono gli stessi numeri di js/vehicles.js.
from auto_tinte import *
SHAPES = {
    'muscle': dict(L=4.78, W=.955, hr=1.38, hh=.83, hb=.98, fa=.92, ra=1.14, dA=1.72, dB=2.42, eC=1.5, eD=.55, yD=1.05, wr=.355, y0=.15, nose=.1, tail=.1, tw=.7, p3=True, bz=-.51, zf=.55),
}
CERCHI = {
    'nere5_muscle': dict(n=5, lati=16, mozzo=.25, dentro=.21, fuori=.34, cava=.022, tappo=.14, col=(46, 48, 52), lato=(24, 25, 27), bordo=(70, 72, 77), smusso=(150, 153, 158), misure=dict(r=.355, larg=.26, quota=.755, pinza=(176, 20, 26))),   # cinque razze larghe scure col filo tornito
}
FARO = [('d', .565, .704, .006), ('d', .72, .722, .03), ('d', .885, .748, .010), ('d', .896, .708, .010), ('d', .850, .640, .012), ('d', .580, .630, .010)]   # rettangolo stretto con l'angolo di fuori tagliato
FASCE = lambda q0, q1, x0=.050, x1=.235: [('t', x0, q0), ('t', x1, q0), ('t', x1, q1), ('t', x0, q1)]
TRATTI = {
    'muscle': dict(
        base=dict(y0=.15, hr=1.38),
        cintura=[(-2.39, 1.005), (-1.8, 1.018), (-1.25, 1.015), (-.7, .994), (-.1, .974), (.55, .955), (1.1, .930), (1.6, .880), (2.39, .78)],
        fianco=[(.11, .895), (.15, .932), (.20, .960), (.26, .973), (.34, .975), (.44, .975), (.56, .983), (.68, .995), (.78, 1.0), (.86, .995), (.92, .979), (.98, .950), (1.04, .905), (1.2, .812), (1.38, .705), (1.65, .53)],
        pianta=[(-2.39, .915), (-1.95, .972), (-1.3, 1.0), (-.7, .982), (0, .970), (.6, .970), (1.1, .982), (1.5, .994), (1.95, .982), (2.39, .950)],
        pianta_alta=[(-2.39, .80), (-1.8, .875), (-1.2, .935), (-.5, .985), (0, 1.0), (.6, .99), (1.1, .968), (1.7, .945), (2.39, .925)],
        muso=[(.10, .10), (.14, .045), (.18, .010), (.22, .002), (.28, .010), (.36, .028), (.46, .046), (.56, .054), (.65, .044), (.715, .014), (.742, 0), (.765, .006), (.79, .030), (.83, .10), (.93, .32)],   # il mento, poi la faccia rientra e l'orlo del cofano torna avanti
        muso_curva=(.030, 2), muso_angolo=[(.2, .05), (.5, .05), (.8, .06)],
        muso_pianta=[(.20, [(0, 0, .2), (.66, .024), (.93, .190)]), (.46, [(0, 0, .2), (.70, .026), (.93, .165)]), (.74, [(0, 0, .2), (.56, .020), (.93, .195)])],
        muso_spigoli=[dict(p=[(0, .738), (.52, .738), (.93, .766)], forte=.034, su=.12, giu=.014), dict(p=[(0, .440), (.60, .444), (.90, .478)], forte=.026, su=.014, giu=.17), dict(p=[(0, .212), (.66, .216), (.93, .235)], forte=.030, su=.035, giu=.03)],
        cofano=[(0, .715), (.03, .752), (.07, .776), (.14, .797), (.30, .824), (.60, .858), (1.0, .892), (1.4, .922), (1.72, .945), (1.95, .965)],
        cofano_bombe=.036, mezzeria=1, nervatura=[dict(davanti=.60, dietro=.70, alta=.012), dict(davanti=.285, dietro=.42, alta=.032)],
        tetto=[(1.50, .815), (1.72, .945), (1.95, 1.082), (2.18, 1.208), (2.40, 1.302), (2.58, 1.352), (2.80, 1.378), (3.05, 1.376), (3.32, 1.348), (3.60, 1.296), (3.88, 1.226), (4.12, 1.156), (4.30, 1.106), (4.44, 1.080), (4.58, 1.070), (4.70, 1.074), (4.78, 1.074)],
        tetto_bombe=.040, vetro_curva=.16,
        coda=[(.12, .24), (.16, .16), (.22, .09), (.30, .04), (.42, .006), (.56, 0), (.60, .012), (.64, .040), (.72, .058), (.84, .062), (.94, .046), (1.02, .016), (1.06, 0), (1.075, .008), (1.12, .07), (1.3, .36)],
        coda_curva=(.075, 2.5), coda_angolo=[(.2, .10), (.6, .10), (1.0, .09)],
        smusso=[(-2.39, .030), (-1.7, .055), (-1.0, .065), (0, .055), (.55, .050), (1.0, .050), (1.5, .046), (2.0, .038), (2.39, .024)], spigolo_coda=.014,
        archi=(.012, .024, .042), labbro=(.016, .007),
        piega=dict(z=[(-1.3, .52), (-.6, .47), (.3, .43), (1.1, .41)], forte=.013, da=-1.32, a=1.30),   # in basso, la conca delle porte
        spigoli=[dict(z=[(-.70, .824), (0, .826), (.6, .828), (1.2, .826), (1.8, .812), (2.1, .796)], forte=.016, su=.060, giu=.050, da=-.85, a=2.12, sfuma=.35),   # il filo alto, dal faro alla maniglia
            dict(z=[(-2.25, .905), (-1.8, .925), (-1.3, .915), (-.9, .855), (-.55, .760), (-.30, .680)], forte=.020, su=.075, giu=.060, da=-2.30, a=-.28, sfuma=.35)],   # l'anca, che sale dalla porta sopra la ruota
        fondo=.17,
        cofano_filo=dict(d=[(.9, .070), (1.3, .066), (2.05, .062)], punti=[('t', .800, 2.12, .03), ('t', .70, 2.225, .05), ('t', .45, 2.285, .2), ('t', 0, 2.300)], punta=2.06, angolo=('t', .800, 2.12)),
        montante=[(-2.39, .085), (-1.2, .080), (-.6, .070), (0, .062), (.25, .052), (1.1, .052)],
        muso_giunto=40, muso_fuga=(.012, 0, .024),
        dorso=1, tetto_fine=-.56, viste=(1.2, -1.2),
        lunotto=[('t', 0, -.615), ('t', .47, -.635, .05), ('t', .535, -1.45, .08), ('t', .30, -1.62, .2), ('t', 0, -1.645)],
        coperchio=[('t', 0, -1.735), ('t', .46, -1.725, .05), ('t', .575, -1.85, .06), ('t', .585, -2.25)],
        portellone=[('f', -2.20, .985, .02), ('f', -2.215, .80)], portellone_giu=[('r', .583, .72, .02), ('r', .575, .640, .04), ('r', 0, .630)],
        coda_giunto=130, coda_fuga=(.20, -.05),
        vetri=dict(sopra=[(-1.5, .074), (-1.0, .060), (-.3, .048), (.2, .046), (.6, .050), (1.0, .050)], chiude=(-1.30, -.98), spigolo=.03, sul_dorso=1, cornice=(.013, .013), montante=.040, telaio=.013, specchio=.42, inclina=.13, barra=.036),
        porta=dict(y=.270, raggio=.05, arco=.05), maniglie=[(.180, .800)],
        sottoporta=(.225, .215), gonna=dict(y=.225, fuori=.020),
        specchio=dict(p=(.985, .990, .44), l=(.215, .130, .165)),
        muso_ap=[
            dict(q=[('d', 0, .216), ('d', .60, .218), ('f', 2.0, .232), ('f', 2.0, .14), ('d', 0, .14)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .722), ('d', .535, .722, .010), ('d', .535, .600, .020), ('d', .50, .562, .020), ('d', 0, .558)], col=BOCCA, giu=.060, ombra=.8, lontana=1, stecche=[(.598, .012), (.640, .012), (.682, .012)], scol=GRIGLIA),
            dict(q=[('d', 0, .388), ('d', .64, .394, .02), ('d', .70, .345, .02), ('d', .66, .278, .03), ('d', 0, .268)], col=BOCCA, giu=.045, ombra=.8, lontana=1, stecche=[(.305, .012), (.345, .012)], scol=GRIGLIA),
            dict(q=[('d', .755, .404, .01), ('d', .840, .414, .01), ('d', .852, .295, .01), ('d', .768, .280, .01)], col=BOCCA, giu=.03, muro=NERO, ombra=.6),
            dict(q=[('d', .755, .424, .004), ('d', .842, .434, .004), ('d', .842, .452, .004), ('d', .755, .442, .004)], col=(214, 116, 26), pm=20, giu=.003, solo='minuti'),
            dict(q=[('d', .050, .752), ('d', .235, .752), ('d', .235, .806), ('d', .050, .810)], pm=15, col=BIANCO),
        ], targa_ant=(.480, .055),
        fari=[dict(q=FARO, fondo='nero', giu=.040, pezzi=[
            dict(t='lente', p=(.630, .690), r=.027, lontana=1), dict(t='lente', p=(.710, .694), r=.027), dict(t='lente', p=(.788, .700), r=.024),
            dict(t='guida', linea=[('d', .585, .645), ('d', .80, .655, .02), ('d', .852, .700, .03), ('d', .858, .738)], largo=(.007, .012, .016))]),
            dict(ovale=(.400, .640, .058, .058), fondo='cromo', giu=.030, cornice=dict(larga=.007, sporge=.004), pezzi=[dict(t='parabola', p=(.400, .640), r=.046)])],
        coda_ap=[
            dict(q=[('r', 0, .940), ('r', .80, .945, .02), ('r', .82, .765, .02), ('r', 0, .755)], col=LUCIDO, giu=.012, lontana=1),
            dict(q=[('r', 0, .372), ('r', .72, .372, .04), ('r', .80, .30, .04), ('r', .82, .14), ('r', 0, .14)], col=PLAST, giu=.012, lontana=1)],
        fanali=[dict(q=[('r', .405, .925, .012), ('r', .565, .927, .012), ('r', .565, .780, .012), ('r', .405, .778, .012)], sporge=.010, col=(226, 26, 34), strisce=[dict(q=[('r', .430, .900, .006), ('r', .540, .902, .006), ('r', .540, .805, .006), ('r', .430, .803, .006)], col=(58, 6, 10), filo=0)]),
            dict(q=[('r', .600, .927, .012), ('r', .765, .930, .012), ('r', .775, .782, .012), ('r', .600, .780, .012)], sporge=.010, pezzo=0, col=(226, 26, 34), strisce=[dict(q=[('r', .625, .902, .006), ('r', .740, .904, .006), ('r', .748, .807, .006), ('r', .625, .805, .006)], col=(58, 6, 10), filo=0), dict(q=[('r', .640, .864, .004), ('r', .728, .866, .004), ('r', .732, .842, .004), ('r', .640, .840, .004)], pm=20, col=(214, 104, 22))])],
        targa_post=dict(y=.500, tasca=[('r', 0, .580), ('r', .295, .578, .02), ('r', .31, .425, .02), ('r', 0, .423)], pm=1, col=BIANCO),
        scarico=[dict(x=.600, y=.268, z=.030, r=.058, doppio=1, vicina=1)],
        estrattore=dict(q=[('r', 0, .345), ('r', .42, .345, .03), ('r', .50, .14), ('r', 0, .14)], giu=.06, pinne=(.09, .27), fuori=.012),
        interni=dict(sportivi=1),
        ala=dict(tipo='labbro', x=.70, lungo=.050, alto=.022, largo=.12, punta=1),
        tetto_pm=1, cofano_ap=[dict(q=FASCE(2.296, .62), pm=15, col=BIANCO, lontana=1)], tetto_ap=[dict(q=FASCE(-.02, -.555), pm=15, col=BIANCO, lontana=1)],
        dorso_ap=[dict(q=FASCE(-1.755, -2.315), pm=15, col=BIANCO, lontana=1)],
        fianco_ap=[dict(q=[('f', 1.04, .214), ('f', -.81, .214), ('f', -.79, .12), ('f', 1.02, .12)], col=PLAST)],
        guidata=dict(tol=.0056, corda=.020, passo=2.0, torce=7, file=(.26, .36, .48, .62, .76, .95), anelli=(.024, .060, .110, .180, .265)), vicina=dict(tol=.019, corda=.056, passo=4, torce=21), lontana=dict(tol=.050, piatta=True),
        ruota='nere5_muscle', larga_ruota=(.25, .285), ruota_dentro=(.140, .150), luce=.045, canalina=0),
}
