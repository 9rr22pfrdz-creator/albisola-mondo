#!/usr/bin/env python3
"""Ridisegna un ricalco del suolo su fondo bianco, stessa misura, griglia e piante rosse del pannello, per confrontarlo con la vista.
Uso: ricalco.py X_Z [cartella dei ricalchi] [uscita.jpg]      controlla anche che il formato sia giusto e dice dove attraversano il bordo i pannelli accanto"""
import json, os, sys
import cv2, numpy as np
Q = os.path.dirname(os.path.abspath(__file__)); RAD = os.path.dirname(os.path.dirname(Q)); n = sys.argv[1]; D = sys.argv[2] if len(sys.argv) > 2 else os.path.join(Q, 'suolo'); U = sys.argv[3] if len(sys.argv) > 3 else os.path.join(D, n + '.jpg')
LM, HM = 36, 30   # metri del riquadro
W, H, S = 1536, 1280, 1536 / LM; f = cv2.FONT_HERSHEY_SIMPLEX; x0, z0 = map(int, n.split('_')); P = lambda q: np.array(q, float).round().astype(np.int32); T = lambda p: tuple(int(round(v)) for v in p)
OGG = 'caditoia tombino chiusino lampione palo cestino cestone panchina panca fioriera vaso paletto archetto catena pietra pilomat transenna armadietto parchimetro rastrelliera cassonetti fermata palina semaforo parcheggio divieto divieto_sosta precedenza stop senso_unico strisce pannello tricolore albero'.split()
def lista(e): return [q for q in e[1:] if isinstance(q, list) and len(q) > 1 and isinstance(q[0], list)]
def vicini():
    for nome, dx, dz in (('sinistra', -LM, 0), ('destra', LM, 0), ('sopra', 0, -HM), ('sotto', 0, HM)):
        g = os.path.join(D, f'g_{x0 + dx}_{z0 + dz}.json')
        if not os.path.exists(g): continue
        for e in json.load(open(g))['o']:
            if e[0] not in 'MRAIFSNC' or not lista(e): continue
            r = [[round(a + dx * S), round(b + dz * S)] for a, b in lista(e)[0]]; t = [q for q in r if (abs(q[0] - (0 if dx < 0 else W)) < 10 if dx else abs(q[1] - (0 if dz < 0 else H)) < 10)]
            if t: print('  dal pannello', nome, e[0], e[1] if e[0] != 'N' else '', e[2] if e[0] in 'MAIC' else '', t)
vicini(); F = os.path.join(D, f'g_{n}.json')
if not os.path.exists(F): print('ricalco non ancora scritto'); sys.exit()
d = json.load(open(F)); assert (d['x0'], d['z0'], d.get('w'), d.get('h')) == (x0, z0, LM, HM), 'x0 z0 w h non corrispondono al nome'; o = np.full((H, W, 3), 255, np.uint8); male = []
FIL = {'M': (190, 235, 250), 'R': (250, 225, 170), 'A': (170, 230, 170), 'I': (240, 190, 240), 'F': (190, 215, 250), 'N': (205, 205, 205)}; BOR = {'M': (0, 150, 190), 'R': (190, 130, 0), 'A': (0, 140, 0), 'I': (170, 0, 170), 'F': (0, 90, 210), 'N': (120, 120, 120)}
for t in 'NFMRAI':
    for i, e in enumerate(d['o']):
        if e[0] == t and lista(e): q = P(lista(e)[0]); cv2.fillPoly(o, [q], FIL[t]); cv2.polylines(o, [q], True, BOR[t], 2)
for a in (0, 1):
    for i, e in enumerate(d['o']):
        t = e[0]
        try:
            if t in 'MRAIFN':
                q = P(lista(e)[0]); assert len(q) > 2; (a and cv2.putText(o, f'{i}{t} {e[1] if t != "N" else ""}', T(q.mean(0)), f, .6, BOR[t], 2))
                if t in 'MAI': assert isinstance(e[2], (int, float)) and 2 <= e[2] <= 60, 'altezza in cm'
                if t == 'A': assert e[1] in ('prato', 'terra', 'ghiaia', 'ghiaino', 'cemento'), 'fondo'
                elif t != 'N': assert e[1] in range(20) and e[1] not in (8, 12, 14, 15, 18), 'materiale'
            elif t == 'S': assert e[3] == 0 or len(e[3]) == 2; cv2.polylines(o, [P(e[4])], False, {'b': (0, 0, 255), 'u': (255, 80, 0), 'g': (0, 170, 170)}[e[1]], max(2, int(e[2] * S / 100))); (a and cv2.putText(o, f'{i}' + (' tratt' if e[3] else ''), T(e[4][0]), f, .5, (0, 0, 160), 1))
            elif t == 'D': assert e[1] in ('A', 'I') and isinstance(e[3], (int, float)) and 2 <= e[3] <= 60 and e[5] > 10; cv2.circle(o, T(e[4]), int(e[5]), BOR[e[1]], 3); (a and cv2.putText(o, f'{i}D {e[2]}', (int(e[4][0]), int(e[4][1] - e[5]) + 20), f, .6, BOR[e[1]], 2))
            elif t == 'Z':
                a_, b, c, g = [np.array(q, float) for q in e[1]]; k = next((q for q in e[2:] if isinstance(q, int)), 0) or max(1, round((np.hypot(*(b - a_)) + np.hypot(*(c - g))) / 2 / S))
                for j in range(k): u, v = (j + .25) / k, (j + .75) / k; cv2.polylines(o, [P([a_ + (b - a_) * u, a_ + (b - a_) * v, g + (c - g) * v, g + (c - g) * u])], True, (0, 0, 255), 2)
            elif t == 'T': assert len(e) == 4 or e[4] == 'vuoto'; cv2.arrowedLine(o, T(e[2]), T(e[1]), (0, 0, 255), 3); assert e[3] > 10
            elif t == 'H': cv2.polylines(o, [P(e[3])], True, (200, 160, 0), 2); cv2.line(o, T(e[4][0]), T(e[4][1]), (200, 160, 0), 6)
            elif t == 'W': cv2.arrowedLine(o, T(e[2]), T(e[3]), (0, 0, 255), 3); cv2.putText(o, e[1], T(e[2]), f, .8, (0, 0, 255), 2); assert e[1] in ('STOP', 'BUS') and len(e) == 6
            elif t == 'P': assert e[1] in ('linea', 'pettine', 'spina', 'moto') and len(e[2]) == 4; cv2.polylines(o, [P(e[2])], True, (230, 60, 60), 3); cv2.line(o, T(e[2][0]), T(e[2][1]), (120, 0, 0), 5); (a and cv2.putText(o, f'{i} {e[1]}', T(P(e[2]).mean(0)), f, .6, (230, 60, 60), 2))
            elif t == 'G': assert e[1] in ('freccia', 'freccia_destra', 'freccia_sinistra', 'freccia_dritta_destra', 'freccia_dritta_sinistra', 'pedone', 'disabili'), 'simbolo'; cv2.arrowedLine(o, T(e[2]), T(e[3]), (0, 0, 255), 4); (a and cv2.putText(o, e[1], T(e[2]), f, .5, (0, 0, 160), 1))
            elif t == 'E': cv2.polylines(o, [P(e[1])], False, (0, 0, 0), 4)
            elif t == 'C': assert e[1] in ('muretto', 'ringhiera', 'siepe', 'muretto+ringhiera', 'muretto+siepe'); cv2.polylines(o, [P(e[3])], False, (0, 100, 0), 5); (a and cv2.putText(o, f'{e[1]} {e[2]}', T(e[3][0]), f, .5, (0, 100, 0), 2))
            elif t == 'O':
                assert e[1] in OGG, 'oggetto ' + e[1]; cv2.circle(o, T(e[2]), 9, (200, 0, 200), 2); (a and cv2.putText(o, e[1], (int(e[2][0]) + 11, int(e[2][1])), f, .45, (200, 0, 200), 1))
                if len(e) > 3 and e[3]: cv2.arrowedLine(o, T(e[2]), T(e[3]), (200, 0, 200), 2)
            elif t != 'X': raise ValueError('tipo sconosciuto')
        except Exception as x:
            if a: male.append((i, t, repr(x)[:90]))
for i in range(int((x0 - 10 + 6800) // 200), int((x0 + LM + 10 + 6800) // 200) + 1):   # piante dei palazzi del gioco
    for j in range(int((z0 - 10 + 2800) // 200), int((z0 + HM + 10 + 2800) // 200) + 1):
        g = os.path.join(RAD, 'data', 't', f'{i}_{j}.json')
        if os.path.exists(g): [cv2.polylines(o, [P((np.array(b['r'], float).reshape(-1, 2) - (x0, z0)) * S)], True, (0, 0, 255), 1) for b in json.load(open(g))['b']]
for v in range(x0 + x0 % 2, x0 + LM, 2): o[::6, int((v - x0) * S)] = (255, 160, 80); cv2.putText(o, str(v), (int((v - x0) * S) + 2, 12), f, .45, (255, 0, 0), 1)
for v in range(z0 + z0 % 2, z0 + HM, 2): o[int((v - z0) * S), ::6] = (255, 160, 80); cv2.putText(o, str(v), (1, int((v - z0) * S) - 2), f, .45, (255, 0, 0), 1)
cv2.imwrite(U, o, [1, 80]); print(U, 'oggetti', len(d['o']), 'ERRORI ' + str(male) if male else 'formato giusto')
