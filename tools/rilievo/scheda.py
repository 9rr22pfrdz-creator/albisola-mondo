#!/usr/bin/env python3
"""Controllo e disegno di una scheda di facciata, da confrontare con la vista raddrizzata.
Uso: scheda.py ID_LATO [ID_LATO ...] CARTELLA     legge CARTELLA/f_ID_LATO.json, dice che cosa non torna e disegna CARTELLA/ID_LATO.png (stessi metri e stesso verso della vista).
     scheda.py --casa FILE.json CARTELLA    FILE = [{"id":…, "comune":{piani, terra, gronda, muro, scuri…}, "tetto":[…], "lati":[{"q":[2], "col":…}, …]}, …]: apre in schede per lato, le controlla e
                                            disegna un foglio solo per palazzo, CARTELLA/ID.png. Quello che sta in un lato vince su «comune»; «copia»: q di un lato gia' scritto da cui prendere il resto.
     scheda.py --unisci CARTELLA USCITA.json      tutte le schede in un elenco solo, per tools/muri.py"""
import glob, json, os, sys
import cv2, numpy as np
Q = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(Q))
import muri
CASE = json.load(open(os.path.join(os.path.dirname(Q), 'rilievo360', 'case_zona.json')))
def auto(p):   # altezze di partenza, se la scheda non le dice: le viste sono spesso dilatate, la carta no (misurato su 118 palazzi: gronda = 0,955 volte l'altezza del gioco, piani da 3,15 m)
    c = {**p['lati'][0], **p.get('comune', {})}; r, y0, y1 = CASE[p['id']]; g = c.get('gronda') or round(.955 * (y1 - y0), 1); n = c.get('piani') or 1
    return {**({} if c.get('gronda') else {'auto': 1}), 'gronda': g, 'terra': g if n < 2 else round(min(5.5, max(2.6, g - 3.15 * (n - 1))), 1)}
def altre():   # palazzi fuori dalla prima zona: contorno e quote direttamente dai riquadri
    for i in range(24, 40):
        for j in range(0, 20):
            p = os.path.join(os.path.dirname(Q), '..', 'data', 't', f'{i}_{j}.json')
            if os.path.exists(p):
                for b in json.load(open(p))['b']: CASE.setdefault(b['id'], [b['r'], b['y0'], b.get('fa', {}).get('o', {}).get('y1', b['y1'])])
if any(not a.startswith('-') and a.rsplit('_', 1)[0] not in CASE for a in sys.argv[1:-1]): altre()
bgr = lambda c: (c & 255, (c >> 8) & 255, (c >> 16) & 255)
def disegna(nome, cart):
    s = json.load(open(f'{cart}/f_{nome}.json')); r, y0, y1 = CASE[s['id']]; R = np.array(r).reshape(-1, 2); n = len(R); qs = s['q'] if isinstance(s['q'], list) else [s['q']]; H = s.get('gronda') or y1 - y0
    if s.get('certo') == 0 or 'piani' not in s: print(nome, 'illeggibile:', s.get('nota')); return
    HB = y1 - y0
    muri.AVVISI.clear(); O = muri.lati(s, {'r': r, 'id': s['id']}); LL = [float(np.hypot(*(R[(q + 1) % n] - R[q]))) for q in qs]; L = sum(LL)
    fh = (H - s['terra']) / max(1, s['piani'] - 1)
    if s['piani'] > 1 and not 2.65 <= fh <= 4.3: print(f"  attenzione: {nome}: piani da {fh:.2f} m (gronda {H:.1f}, terra {s['terra']}): ricontare i piani o rimisurare")
    for a in muri.AVVISI: print('  attenzione:', a)
    k = min(26, 1300 / (L + 2), 760 / (H + 2)); W, h = int((L + 2) * k), int((H + 2) * k); I = np.full((h + 24, W, 3), 235, np.uint8); ar = float((R[:, 0] * np.roll(R[:, 1], -1) - np.roll(R[:, 0], -1) * R[:, 1]).sum()); rov = ar > 0   # contorno in senso orario visto dall'alto: da fuori i metri crescono verso sinistra, come nella vista
    X = lambda x: int(((L - x) if rov else x) * k + k); Y = lambda y: int(h - k * .6 - y * k)
    def ret(a, b, y, z, c, bordo=(60, 60, 60)): p, q = (min(X(a), X(b)), Y(z)), (max(X(a), X(b)), Y(y)); cv2.rectangle(I, p, q, c, -1); cv2.rectangle(I, p, q, bordo, 1)
    M = muri.tinta(s, (s.get('muro') or ['crema'])[0]); B = muri.tinta(s, (s.get('base') or [M])[0]); x0 = 0; ret(0, L, 0, H, bgr(max(0, M))); ret(0, L, 0, s['terra'], bgr(max(0, B)))
    for e in s.get('extra') or []:
        if e[0] == 'pannello': a0, k0 = s.get('A', 0), L / ((s.get('B') or L) - s.get('A', 0)); ret((e[3] - a0) * k0, (e[4] - a0) * k0, e[1], e[2], bgr(max(0, muri.tinta(s, e[5]))))
    if s.get('sbalzo'): cv2.line(I, (0, Y(s['terra'])), (W, Y(s['terra'])), (0, 0, 255), 2)   # riga rossa: da qui in su sporge
    PY = lambda p: s['terra'] + (p - 1) * fh
    for q, l in zip(qs, LL):
        o = O.get(q) or {'c': [], 'b': [], 'g': [], 'x': []}
        for c in o['c']:
            for p, t in enumerate(c[2], 1):
                if t == '.': continue
                x, w = x0 + c[0] / 100, c[1] / 200; porta = t in 'FPAdlV'; y = PY(p) + (.05 if porta else .95); z = PY(p) + (2.3 if t != 'b' else 1.9); y = PY(p) + 1.35 if t == 'b' else y; col = bgr(c[3]) if c[3] >= 0 else (90, 90, 90)
                if t in 'pP': ret(x - w - w * .9, x - w, y, z, col); ret(x + w, x + w + w * .9, y, z, col)
                ret(x - w, x + w, y, z, (70, 60, 50))
                if t in 'fF': ret(x - w, x + w, y + (z - y) * .6, z, col)
                if t not in 'fFpP': cv2.putText(I, t, (X(x) - 4, (Y(y) + Y(z)) // 2 + 4), 0, .4, (255, 255, 255), 1)
        for b in o['b']:
            for p in range(b[0], b[1] + 1): a, z = x0 + b[2] / 100, x0 + b[3] / 100; ret(a, z, PY(p) - .2, PY(p) + .02, bgr(b[6]) if b[6] >= 0 else (200, 200, 200)); F = I.copy(); I2 = I; ret(a, z, PY(p), PY(p) + 1, bgr(b[7]) if b[7] >= 0 else (70, 70, 70)); cv2.addWeighted(F, .45, I, .55, 0, I)
        for g in o['g']: ret(x0 + g[1] / 100, x0 + g[2] / 100, (g[5] if len(g) > 5 else 0) / 100, g[3] / 100, bgr(g[4]) if g[4] >= 0 else (120, 100, 80)); cv2.putText(I, muri.TIPI[g[0]][:8], (min(X(x0 + g[1] / 100), X(x0 + g[2] / 100)) + 2, Y(.4)), 0, .33, (255, 255, 255), 1)
        for e in o['x']:
            if e[0] == 'tenda': y = PY(e[1]) + 2.4 if e[1] else min(2.9, s['terra']); ret(x0 + e[2] / 100, x0 + e[3] / 100, y - .5, y, bgr(max(0, e[4])))
            elif e[0] in ('clima', 'parabola'): x = x0 + e[2] / 100; ret(x - .4, x + .4, PY(max(1, e[1])) + .1, PY(max(1, e[1])) + .7, (250, 250, 250))
            elif e[0] == 'spalla': ret(x0 + e[3] / 100 - .12, x0 + e[3] / 100 + .12, PY(e[1]), min(H, PY(e[2] + 1)), bgr(e[5]) if e[5] >= 0 else (150, 150, 200))
            elif e[0] == 'veranda': [ret(x0 + e[3] / 100, x0 + e[4] / 100, PY(p) + .1, PY(p + 1) - .1, (150, 130, 110), bgr(max(0, e[6]))) for p in range(e[1], e[2] + 1)]
            elif e[0] == 'luce': ret(x0 + (e[2] - e[3] / 2) / 100, x0 + (e[2] + e[3] / 2) / 100, e[1] / 100, (e[1] + e[4]) / 100, (70, 60, 50))
            elif e[0] == 'tettoia': ret(x0 + e[2] / 100, x0 + e[3] / 100, PY(e[1]) + 2.35, PY(e[1]) + 2.6, bgr(max(0, e[5])))
            elif e[0] == 'pluviale': x = x0 + e[1] / 100; cv2.line(I, (X(x), Y(0)), (X(x), Y(H)), (90, 90, 90), 2)
        x0 += l
    A, Z = s.get('A', 0), s.get('B') or L   # i metri come si leggono sulla vista
    for m in range(int(np.ceil(min(A, Z))), int(max(A, Z)) + 1):
        x = X((m - A) * L / (Z - A)); cv2.line(I, (x, h), (x, h + 5), (0, 0, 0), 1)
        if m % 2 == 0: cv2.putText(I, str(m), (x - 6, h + 18), 0, .38, (0, 0, 0), 1)
    cv2.imwrite(f'{cart}/{nome}.png', I); print(nome, 'disegnata', f"{L:.1f} x {H:.1f} m, {s['piani']} piani da {fh:.2f}")
if __name__ == '__main__':
    A = sys.argv[1:]
    if A[0] == '--casa':
        P = json.load(open(A[1])); C = A[2]; os.makedirs(C, exist_ok=True); P = P if isinstance(P, list) else [P]
        if any(p['id'] not in CASE for p in P): altre()
        for p in P:
            [os.remove(f) for f in glob.glob(f"{C}/f_{p['id']}_[0-9]*.json")]; F = {}; I = []
            if p['id'] not in CASE: print('SCONOSCIUTO', p['id']); continue
            for k, l in enumerate(p['lati']):
                q = l['q'] if isinstance(l['q'], list) else [l['q']]; s = {**auto(p), **p.get('comune', {}), **(F.get(l.get('copia'), {})), **l, 'id': p['id'], 'q': q}; s.pop('copia', None); s.setdefault('certo', .8); F[q[0]] = {a: v for a, v in s.items() if a != 'tetto'}
                if k == 0 and p.get('tetto'): s['tetto'] = p['tetto']
                n = f"{p['id']}_{q[0]}"; json.dump(s, open(f'{C}/f_{n}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
                try: disegna(n, C)
                except Exception as e: print('ERRORE', n, type(e).__name__, e); continue
                if os.path.exists(f'{C}/{n}.png'): i = cv2.imread(f'{C}/{n}.png'); os.remove(f'{C}/{n}.png'); i = cv2.copyMakeBorder(i, 22, 0, 4, 8, cv2.BORDER_CONSTANT, value=(255, 255, 255)); cv2.putText(i, 'lato %s' % q, (8, 16), 0, .5, (0, 0, 200), 1); I.append(i)
            R = []; r = []; w = 0
            for i in I:
                if r and w + i.shape[1] > 1900: R.append(r); r = []; w = 0
                r.append(i); w += i.shape[1]
            if r: R.append(r)
            if R: O = [np.hstack([cv2.copyMakeBorder(i, max(j.shape[0] for j in r) - i.shape[0], 0, 0, 0, cv2.BORDER_CONSTANT, value=(255, 255, 255)) for i in r]) for r in R]; W = max(o.shape[1] for o in O); o = np.vstack([cv2.copyMakeBorder(o, 0, 0, 0, W - o.shape[1], cv2.BORDER_CONSTANT, value=(255, 255, 255)) for o in O]); k = min(1, 1500 / max(o.shape)); cv2.imwrite(f"{C}/{p['id']}.png", cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA))
    elif A[0] == '--unisci': S = [json.load(open(f)) for f in sorted(glob.glob(A[1] + '/f_*.json'))]; V = [s for s in S if s.get('certo') and 'piani' in s]; json.dump(V, open(A[2], 'w'), ensure_ascii=False, separators=(',', ':')); print(len(V), 'schede su', len(S))
    else:
        for n in A[:-1]: disegna(n, A[-1])
