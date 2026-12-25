# Scocca `furgoncino_c` (Zecchino): la scatola coi finestrini, sorella della furgonetta cieca (furgoncino.py): stesse curve di tetto e di fianco, ma vetri tutto attorno, un portellone solo, le barre sul tetto e un'altra faccia.
# Davanti il cofano corto cala sulla bocca a sorriso opaca, sotto cui il paraurti sporge come una mensola che sale verso i fari; i fari sono alti e stretti, e risalgono il parafango.
# Una porta per lato a cerniera (van): la scorrevole è disegnata nel fianco, coi suoi tagli, la rotaia e il vetro (SCORREVOLE). Misure uguali a js/vehicles.js (SHAPES), tratti descritti in tools/auto.py.
import os, runpy
from auto_tinte import *
GREZZO = (46, 47, 50)
B = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'furgoncino.py')); B['TRATTI']['furgoncino']['specchio'].pop('col')   # gli specchi qui sono in tinta
B['TRATTI']['furgoncino'].pop('muso_fuga'); B['TRATTI']['furgoncino']['nervatura'].pop('alta_vetro')   # voci del muso della cieca che qui non servono
SHAPES = {
    'furgoncino_c': dict(L=4.40, W=.915, hh=1.0, hb=1.10, hr=1.835, dA=.97, dB=1.90, eC=.19, eD=.06, yD=1.10, fa=.80, ra=.86, wr=.317, y0=.18, tw=.86, nose=.2, tail=.06, bz=.08, zf=.98, van=True, rails=True),
}
CERCHI = {
    'coppa7': dict(n=7, lati=14, mozzo=.44, dentro=.30, fuori=.52, tappo=.20, pancia=.10, col=(176, 179, 183), lato=(64, 66, 70), bordo=(184, 187, 191), piatta=True, misure=dict(r=.317, larg=.22, quota=.62)),   # copricerchio a sette pale piene, coi tagli in mezzo
}
SCORREVOLE = [   # taglio dietro, sotto; la rotaia sotto il terzo vetro; la maniglia coricata, lontana da quella della porta davanti
    dict(aste=[('f', -.935, .010, .290, 1.120)], col=FUGA, giu=.004), dict(aste=[('f', -.935, .010, 1.625, 1.690)], col=FUGA, giu=.004, solo='fuga'),
    dict(q=[('f', .070, 1.700, 0), ('f', -.940, 1.690, 0), ('f', -.940, 1.682, 0), ('f', .070, 1.692, 0)], col=FUGA, giu=.004, solo='minuti'),
    dict(q=[('f', .070, .290, 0), ('f', -.940, .290, 0), ('f', -.940, .282, 0), ('f', .070, .282, 0)], col=FUGA, giu=.004, solo='minuti'),
    dict(q=[('f', -.940, 1.048, 0), ('f', -1.93, 1.048, 0), ('f', -1.93, 1.014, 0), ('f', -.940, 1.014, 0)], col=NERO, giu=.012, ombra=.6),
    dict(q=[('f', -.940, 1.048), ('f', -1.88, 1.048), ('f', -1.88, 1.012), ('f', -.940, 1.012)], col=NERO, solo='lontana', lontana=1),
    dict(q=[('f', -.660, .935, .015), ('f', -.850, .935, .015), ('f', -.850, .880, .015), ('f', -.660, .880, .015)], col=NERO, giu=.014, stecche=[(.912, .020)], scol=PLAST, sgiu=.1)]
PARACOLPI = [   # un listello di gomma solo, che attraversa le due porte
    dict(q=[('f', .100, .470, .008), ('f', .930, .455, .020), ('f', .930, .520, .020), ('f', .100, .540, .008)], col=GREZZO, giu=-.010, vicina=1),
    dict(q=[('f', -.880, .488, .020), ('f', .058, .471, .008), ('f', .058, .541, .008), ('f', -.880, .560, .020)], col=GREZZO, giu=-.010, vicina=1)]
TRATTI = {
    'furgoncino_c': variante(B['TRATTI']['furgoncino'],
        base=dict(y0=.18, hr=1.835),
        cintura=[(-2.2, 1.118), (-1.1, 1.110), (.07, 1.100), (.75, 1.080), (1.05, 1.062), (1.23, 1.045), (2.2, .955)],
        fianco=[(.13, .885), (.18, .925), (.22, .948), (.28, .964), (.36, .970), (.46, .974), (.58, .984), (.70, .996), (.80, 1.0), (.88, .998), (.94, .990), (1.0, .978), (1.06, .964), (1.2, .940), (1.35, .914), (1.47, .888), (1.6, .852), (1.75, .79)],
        # la faccia: un paraurti che sporge fino alla bocca, poi lo scalino, la bocca in ombra e il labbro del cofano. In pianta quasi piatta, con l'angolo che gira di colpo
        muso=[(.12, .13), (.16, .070), (.20, .032), (.26, .008), (.34, 0), (.46, 0), (.54, .003), (.60, .010), (.64, .026), (.68, .044), (.74, .054), (.80, .070), (.85, .100), (.91, .162), (.98, .30)],
        muso_curva=(.050, 2.0), muso_angolo=[(.2, .12), (.5, .16), (.9, .20)],
        muso_pianta=[(.24, [(0, 0, .20), (.60, .035, .04), (.915, .235)]), (.50, [(0, 0, .20), (.62, .036, .04), (.915, .225)]), (.74, [(0, 0, .20), (.54, .036, .05), (.915, .270)]), (.95, [(0, 0, .20), (.46, .034, .07), (.915, .330)])],
        muso_spigoli=[dict(p=[(0, .628), (.26, .640), (.50, .684), (.72, .745), (.88, .800)], forte=.022, su=.014, giu=.15, sfuma=.12), dict(p=[(0, .838), (.28, .846), (.50, .880), (.62, .940)], forte=.016, su=.09, giu=.012), dict(p=[(0, .262), (.55, .268), (.86, .300)], forte=.012, su=.05, giu=.03)],
        cofano=[(0, .738), (.05, .828), (.10, .882), (.20, .944), (.34, .996), (.54, 1.034), (.78, 1.060), (.97, 1.076), (1.3, 1.096)], cofano_bombe=.090, nervatura=dict(davanti=.36, dietro=.56, alta=.018),
        coda=[(.13, .15), (.17, .085), (.22, .038), (.30, .010), (.40, 0), (.50, .002), (.58, .014), (.75, .022), (.95, .034), (1.1, .046), (1.3, .066), (1.5, .092), (1.65, .114), (1.75, .144), (1.82, .190), (1.88, .26)],
        coda_piega=dict(y=.555, alto=.018, fondo=.014), coda_curva=.070, fondo=.195,
        piega=dict(z=[(-2.1, .985), (.2, .975), (1.2, .930)], forte=.008, da=-1.95, a=1.20), solchi=[dict(z=[(-.9, .66), (.9, .62)], forte=-.012, alto=.15, da=-.85, a=.90, sfuma=.35)],
        cofano_filo=dict(d=[(.88, .075), (1.2, .082), (1.55, .100)], punti=[('t', .735, 1.66, .10), ('t', .660, 1.785, .10), ('d', .565, .850, .03), ('d', .30, .822, .1), ('d', 0, .814)], punta=1.55, angolo=('d', .565, .850)),
        fari=(), faro=[('f', 1.70, .870, .10), ('f', 1.795, .760, .05), ('d', .725, .722, .05), ('d', .575, .738, .02)], faro_giunto=1,
        faro_dentro=dict(giu=.044, fondo=(124, 128, 133), muro=(92, 95, 100), lontano=(74, 77, 82), bombato=.010, pezzi=[   # metà nero e metà cromo: accanto alla bocca il fondo scuro, dietro il riflettore a righe con la sua lampada; la freccia ha il posto suo in cima all'angolo
            dict(t='zona', linea=[('d', .640, .715), ('d', .668, .915)], lato='dentro', fondo='nero', giu=.034),
            dict(t='righe', linea=[('d', .650, .715), ('d', .678, .915)], lato='fuori', n=6, dentro=.012, solo='minuti'),
            dict(t='parabola', p=(.728, .832), r=.050, lontana=1),
            dict(t='zona', linea=[('f', 1.655, .78), ('f', 1.610, .97)], lato='fuori', fondo='ambra', giu=.012)]),
        tetto_fine=-2.012, portellone=[('r', .708, 1.68, .05), ('r', .722, 1.350)], portellone_giu=[('r', .726, .80, .10), ('r', .716, .640, .06), ('r', .640, .590, .06), ('r', 0, .582)],
        # fanale a colonna: gonfio in mezzo, si stringe in cima; il bianco è una mezzaluna verso il lunotto
        fanale=[('r', .725, 1.10, .01), ('r', .728, .860, .02), ('f', -2.080, .830, .03), ('f', -2.000, .900, .05), ('f', -1.970, 1.150, .10), ('f', -2.040, 1.450, .02)], fanale_giunto=2, coda_giunto=138, coda_fuga=(.030, -.230),
        fanale_dentro=dict(col=(120, 10, 15), sporge=.014, strisce=[
            dict(q=[('r', .738, 1.420, .01), ('f', -2.045, 1.395, .02), ('f', -1.995, 1.180, .06), ('r', .738, 1.180, .01)], col=(222, 26, 32)),
            dict(q=[('r', .738, 1.165, .01), ('r', .800, 1.160, .01), ('r', .805, 1.035, .01), ('r', .738, 1.030, .01)], col=(226, 222, 218), pm=0, filo=0),
            dict(q=[('r', .740, 1.012, .01), ('f', -2.015, 1.012, .01), ('f', -2.030, .905, .03), ('r', .742, .890, .01)], col=(204, 88, 18), pm=20)]),
        lunotto=[('r', 0, 1.675), ('r', .56, 1.660, .1), ('r', .655, 1.630, .05), ('r', .690, 1.180, .05), ('r', .60, 1.130, .08), ('r', 0, 1.120)], tergilunotto=dict(y=1.150, su=.02, l=.36), portellone_fuga=1,
        vetri=dict(sopra=[(-1.8, .150), (-.3, .140), (.3, .100), (.7, .056), (.95, .085), (1.15, .16)], chiude=(-1.915, -1.840), spigolo=.075, divisori=[(-.935, .078)], specchio=.760, inclina=.10, barra=.050),
        maniglie=[(.165, .925)], specchio=dict(p=(.990, 1.200, .840), l=(.185, .235, .150)),
        barre=dict(z=(-1.88, -.22), alte=.072, larghe=.050, spesse=.042, dentro=.060, col=(196, 199, 203), lontana=0),
        muso_ap=[
            dict(q=[('d', 0, .505), ('d', .44, .505, .04), ('d', .585, .345, .05), ('d', .74, .318, .03), ('f', 1.62, .320), ('f', 1.62, .15), ('d', 0, .15)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, .474), ('d', .415, .474, .03), ('d', .505, .330, .04), ('d', .46, .275, .03), ('d', 0, .270)], col=BOCCA, giu=.032, ombra=.85, stecche=[(.318, .014), (.366, .014), (.414, .014)], scol=GRIGLIA),
            dict(q=[('d', 0, .806), ('d', .30, .813, .1), ('d', .545, .838, .006), ('d', .560, .742, .02), ('d', .40, .690, .12), ('d', 0, .656)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.742, .016), (.782, .012), (.702, .016)], scol=GRIGLIA),   # il sorriso: dritto in alto, tondo in basso
            dict(q=[('d', .625, .485, .02), ('d', .800, .505, .02), ('d', .815, .410, .03), ('d', .660, .392, .02)], col=NERO, giu=.024, ombra=.6, vicina=1, fendi=(.755, .450, .034)),
            dict(aste=[('d', .690, .166, .664, .706)], col=NERO, vicina=1),
            dict(aste=[('d', .690, .150, .672, .698)], pm=23, col=(236, 242, 255), giu=.002, vicina=1, lontana=1),
        ], targa_ant=(.570, .055),
        coda_ap=[dict(q=[('r', 0, .345), ('r', .66, .345, .04), ('r', .78, .400, .04), ('f', -1.90, .400), ('f', -1.56, .330), ('f', -1.56, .15), ('r', 0, .15)], col=GREZZO, lontana=1),
            dict(q=[('r', 0, 1.080), ('r', .692, 1.080, .02), ('r', .692, .925, .03), ('r', 0, .905)], col=LUCIDO, giu=.004, lontana=1),   # la fascia nera sotto il lunotto, con la presa in tinta
            dict(q=[('r', 0, 1.062), ('r', .42, 1.062, .02), ('r', .40, 1.005, .02), ('r', 0, 1.000)], pm=1, mpm=1, col=BIANCO, giu=-.012, vicina=1),
            dict(q=[('r', .52, .330, .01), ('r', .68, .330, .01), ('r', .68, .293, .01), ('r', .52, .293, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
            dict(q=[('r', 0, 1.720), ('r', .15, 1.718, .006), ('r', .15, 1.694, .006), ('r', 0, 1.696)], pm=3, col=(150, 12, 18), solo='fuga')],
        battenti=None, vetro_lontano=1, targa_post=dict(y=.770, tasca=[('r', 0, .850), ('r', .290, .848, .02), ('r', .305, .695, .02), ('r', 0, .693)], pm=1, col=BIANCO),
        fianco_ap=[*SCORREVOLE, *PARACOLPI],
        antenna=.10, sportellino=(-1.46, .880, .070),
        interni=dict(sedile=(98, 100, 106), bordi=(70, 72, 78), pannello=(112, 114, 118), inserto=(86, 98, 116)), ruota='coppa7', larga_ruota=.22, ruota_dentro=.124,
        guidata=dict(corda=.0165, tol=.0040, file=(.26, .34, .42, .52, .62, .72, .95), coda=(.215, .26, .32, .38, .56, .60, .67, .75, .85, .98, 1.10)), vicina=dict(file=(.38, .60, .94), coda=(.28, .385, .58, .70, .90)), lontana=dict(corda=.09, tol=.036, passo=9, file=())),
}
