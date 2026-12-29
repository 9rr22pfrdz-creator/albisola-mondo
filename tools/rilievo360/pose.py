# ora, posizione e direzione di ogni scatto di ogni video (solo lettura dei video): scrive pose.json
import json, struct, glob, os, re, datetime, numpy as np
V = os.environ.get('VIDEO360', 'video') + '/'   # cartella dei video e del documento GPS
def leggi(F):
    f = open(F, 'rb'); n = f.seek(0, 2); f.seek(n - 40); T = n - struct.unpack('<I', f.read(4))[0]; f.seek(n - 328); ix = f.read(250); r = {}
    for k in range(0, 250, 10):
        i, s, o = struct.unpack('<HII', ix[k:k + 10])
        if s and i in (3, 4, 6, 0x101): f.seek(T + o); r[i] = f.read(s)
    return np.frombuffer(r[6], '<u8') / 1e6, np.frombuffer(r[3], np.dtype([('t', '<u8'), ('v', '<u2', 6)])), np.frombuffer(r[4], np.dtype([('t', '<u8'), ('e', '<f8')]))
J = json.load(open(glob.glob(V + 'percorso-auto-*.json')[0]))
G = [np.array(g['tr'], float) for g in J['giri']]
out = []
for F in sorted(glob.glob(V + '*.insv')):
    nome = re.search(r'VID_(\d{8}_\d{6})', F)[1]; ini = datetime.datetime.strptime(nome, '%Y%m%d_%H%M%S').timestamp()
    fr, g, e = leggi(F); t = g['t'] / 1e6; v = g['v'].astype(float) - 32768; acc = v[:, :3] / 1024
    # a 50 Hz
    p = max(1, int(round(.02 / np.median(np.diff(t[:5000]))))); m = len(t) // p; t = t[:m * p].reshape(-1, p).mean(1); acc = acc[:m * p].reshape(-1, p, 3).mean(1); gy = v[:m * p, 3:].reshape(-1, p, 3).mean(1)
    gy = gy - np.median(gy, 0) * 0; w = np.ones(501) / 501; am = np.stack([np.convolve(acc[:, i], w, 'same') for i in range(3)], 1); am /= np.linalg.norm(am, axis=1, keepdims=True)
    yaw = (gy * am).sum(1)
    gi = max(range(len(G)), key=lambda i: min(G[i][-1, 0] / 1e3, ini + fr[-1] - fr[0]) - max(G[i][0, 0] / 1e3, ini)); tr = G[gi]
    ok = (tr[:, 5] >= 0) & (tr[:, 4] > 2.5) & (tr[:, 3] < 20); T = tr[ok, 0] / 1e3; C = np.unwrap(np.radians(tr[ok, 5]))
    q = np.arange(T[0] + 5, T[-1] - 5, .25); vicino = np.abs(T[np.clip(np.searchsorted(T, q), 0, len(T) - 1)] - q) < 1.5
    rate = (np.interp(q + 1, T, C) - np.interp(q - 1, T, C)) / 2; cum = np.concatenate([[0], np.cumsum(yaw * np.gradient(t))]); tc = np.concatenate([[t[0]], t])
    best = (0, 0)
    for l in np.arange(-40, 40, .1):
        x = q - (ini - fr[0] + l); s = vicino & (x > t[0] + 2) & (x < t[-1] - 2)
        if s.sum() < 200: continue
        y = (np.interp(x + 1, tc, cum) - np.interp(x - 1, tc, cum)) / 2; c = np.corrcoef(y[s], rate[s])[0, 1]
        if abs(c) > abs(best[0]): best = (c, l, np.polyfit(y[s], rate[s], 1))
    c, l, (k, b) = best; T0 = ini - fr[0] + l - .8   # il GPS arriva 0,8 s dopo
    # direzione: giroscopio, agganciato alla rotta GPS quando si va
    psi = cum[1:] * k + b * (t - t[0]); tg = t + T0 + .8; sf = C - np.interp(T, tg, psi); sf = np.unwrap(sf); H = []
    for x in fr + T0:
        W = np.exp(-((T - x) / 14.) ** 2) + 1e-6 * np.exp(-np.abs(T - x) / 60); o = (W * sf).sum() / W.sum(); r = np.abs(sf - o) < .35; o = (W[r] * sf[r]).sum() / max(1e-12, W[r].sum()) if r.any() else o
        H.append(float(np.interp(x + .8, tg, psi) + o))
    X = (tr[:, 2] - 8.513) * 79738; Z = (44.3375 - tr[:, 1]) * 111118; tt = tr[:, 0] / 1e3; P = fr + T0 + .8 * 0
    # posizione: GPS all'ora dello scatto (il ritardo vale anche per la posizione)
    x = np.interp(fr + T0, tt, X); z = np.interp(fr + T0, tt, Z); vel = np.interp(fr + T0 + .8, tt, tr[:, 4]); er = np.interp(fr + T0 + .8, tt, tr[:, 3]); dentro = (fr + T0 > tt[0] - 1) & (fr + T0 < tt[-1] + 1)
    U = np.stack([[np.interp(f, t, am[:, i]) for i in range(3)] for f in fr]); esp = np.interp(fr, e['t'] / 1e6, e['e'])
    res = np.degrees(np.abs((np.interp(T, fr + T0 + .8, H) - C + np.pi) % (2 * np.pi) - np.pi))
    print(nome, 'scatti', len(fr), 'giro', gi, 'corr %.3f spost %.1f scala %.5f' % (c, l, k), 'dentro', dentro.sum(), 'residuo rotta mediano %.1f' % np.median(res), 'passo %.2f' % np.median(np.diff(fr)), 'err GPS %.1f' % np.median(er), flush=True)
    out.append(dict(f=os.path.basename(F), n=nome, p=[[i, round(float(x[i]), 2), round(float(z[i]), 2), round(H[i] % (2 * np.pi), 4), round(float(vel[i]), 2), round(float(er[i]), 1), *[round(float(u), 4) for u in U[i]], round(float(esp[i]), 5)] for i in range(len(fr)) if dentro[i]]))
json.dump(out, open('pose.json', 'w'))
