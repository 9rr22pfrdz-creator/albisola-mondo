"""Bordi, spartitraffico, coperture e imbocchi dell'A10 secondo gli indizi delle foto (tools/indizi_a10.py).
Usato da tools/build_world.py nella sezione «guardrail e New Jersey»: dove gli indizi non dicono niente ogni funzione
restituisce la regola generale (guardrail a destra, New Jersey in mezzo). Il disegno è in js/autostrada.js.

Muri prodotti, sempre alla quota della strada (punti x, z, y) e sempre con la strada alla sinistra della linea:
  (9 | 10, ...)                                    guardrail e New Jersey di prima
  (11, altezza, punti, 0.2, 1, stile, segni)       stile = posto in STILI; segni: 1 ferma l'auto, 2 sospeso (ponte o sopra un altro pezzo)
  (12, altezza libera, asse, mezza larghezza a destra, 1, tipo, mezza larghezza a sinistra in dm, lati coi sostegni)     copertura
  (13, altezza, [base, base + verso], 0, 1, tipo, luce in dm)      1 colonnina SOS   2, 3 portale segnaletico"""
import math
from shapely import STRtree
from shapely.geometry import LineString, Point
from shapely.ops import unary_union
import indizi_a10 as I

STILI = 'gGnNpcsvtxkbwujramod'   # lo stesso ordine sta in js/autostrada.js
ALT = dict(g=0.75, G=1.3, n=0.85, N=1.2, p=1.8, c=2.0, s=1.5, v=3.0, t=3.5, x=3.5, k=3.5, b=3.0, w=3.5, u=3.5, j=3.5, r=2.0, a=3.5, m=2.5, o=1.8, d=0.75)
FERMA = set('gGnNpcsd')          # questi fermano l'auto; quello che sta dietro no, tanto non ci si arriva
ASSI = [LineString(a) for a in I.ASSI]
E = None                         # strumenti di build_world: free_parts, y_at, hw2_at, chunks, tangent, simp3, linee, nuove, vie


class Strumenti:
    def __init__(self, **k): self.__dict__.update(k)
def prepara(**k):
    global E
    E = Strumenti(**k)

def posto(x, z, tx, tz, dist=16.0):
    """(carreggiata, progressiva) del punto con verso di marcia (tx, tz), o None se non è su questa autostrada"""
    p = Point(x, z); best = None
    for c, a in enumerate(ASSI):
        d = a.distance(p)
        if d > dist or (best and d >= best[0]): continue
        s = a.project(p); q0, q1 = a.interpolate(max(0, s - 3)), a.interpolate(min(a.length, s + 3))
        if s < 0.5 or s > a.length - 0.5: continue
        if (q1.x - q0.x) * tx + (q1.y - q0.y) * tz < 3.0: continue
        best = (d, c, s)
    return best and best[1:]

def _gruppi(pts, cod):
    """tratti consecutivi con lo stesso codice; il punto di confine sta in tutti e due (nessun buco)"""
    k0 = 0
    for k in range(1, len(pts) + 1):
        if k == len(pts) or cod[k] != cod[k0]:
            if k - k0 >= 1: yield pts[k0:min(len(pts), k + 1)], cod[k0]
            k0 = k

def _sposta(pts, d):
    """linea parallela a distanza d sulla destra (d > 0 = verso fuori)"""
    out = []
    for k, (x, z) in enumerate(pts):
        a, b = pts[max(0, k - 1)], pts[min(len(pts) - 1, k + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        out.append((x - (b[1] - a[1]) / l * d, z + (b[0] - a[0]) / l * d))
    return out

def _strati(pts, strati, skip, quota, muri, sospeso=False, libero=None):
    """posa i pezzi di un bordo; pts sta dove va il primo; quota(x, z) = quota della strada"""
    n_ = 0
    for i, col in enumerate(strati):
        ln = pts if not i else _sposta(pts, (0.75 if strati[0][0][0] in 'gGnN' else 0.4) if not sospeso else 0.25)
        su = 0.0
        for j, (l, h) in enumerate(col):
            h = h or ALT[l]
            pezzi = libero(ln) if libero else E.free_parts(LineString(ln), skip, 0.6)
            for pc in pezzi:
                if pc.length < (1.0 if sospeso else 1.8): continue
                c3 = E.simp3([(x, z, quota(x, z)) for x, z in pc.coords], 0.05); c3 = [(x, z, y + su) for x, z, y in c3]
                for ch in E.chunks(_fitti(c3)):
                    if l == 'g' and not sospeso: muri.append((9, 0.75, ch, 0.2, 1))
                    else: muri.append((11, h, ch, 0.2, 1, STILI.index(l), (1 if l in FERMA and not i and not j else 0) | (2 if sospeso or su else 0)))
                if not i and not j: E.linee.append(pc)
                if not sospeso and not j: E.nuove.append(pc)
                n_ += 1
            su += h
    return n_

def _fitti(c3, passo=12.0):
    """un punto almeno ogni 12 m: i pezzi vanno nel riquadro del loro primo punto e la quota del terreno si legge ai vertici"""
    out = [c3[0]]
    for a, b in zip(c3, c3[1:]):
        n = max(1, math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / passo))
        out += [tuple(a[q] + (b[q] - a[q]) * k / n for q in range(3)) for k in range(1, n + 1)]
    return out

def _codici(pts, tab, verso):
    """codice degli indizi in ogni punto (None = regola generale); verso -1 se pts corre contro il senso di marcia"""
    out = []
    for k, (x, z) in enumerate(pts):
        a, b = pts[max(0, k - 1)], pts[min(len(pts) - 1, k + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        p = posto(x, z, (b[0] - a[0]) / l * verso, (b[1] - a[1]) / l * verso)
        out.append(I.cerca(tab[p[0]], p[1]) if p else None)
    return out

def bordo(r, pts, lato, regola, muri):
    """bordo destro (lato 1) o sinistro (-1) della via r; regola(pts) posa la barriera di sempre dove mancano gli indizi"""
    if len(pts) < 2: return 0
    if lato < 0: pts = pts[::-1]
    else:   # fino all'ultimo metro della via: la prossima (un ponte, una galleria) comincia da lì
        ln = r['line']; q = ln.interpolate(ln.length); tx, tz = E.tangent(ln, ln.length); o = E.hw2_at(r, ln.length) + 0.9
        if math.hypot(q.x - tz * o - pts[-1][0], q.y + tx * o - pts[-1][1]) < 3: pts = pts + [(q.x - tz * o, q.y + tx * o)]
    n_ = 0; q_ = lambda x, z: E.y_at(r, r['line'].project(Point(x, z)))
    sue = (r['id'],) + tuple(o['id'] for o in E.vie if o is not r and (o['nodes'][0] == r['nodes'][-1] or o['nodes'][-1] == r['nodes'][0]))   # la stessa carreggiata prima e dopo
    for tr, cod in _gruppi(pts, _codici(pts, I.DESTRA if lato > 0 else I.SINISTRA, lato)):
        if len(tr) < 2: continue
        n_ += regola(tr) if cod is None else _strati(tr, cod, sue, q_, muri)
    return n_

def mezzo(pts, vicine, regola, muri):
    """spartitraffico: pts è la mezzeria fra le due carreggiate affiancate"""
    if len(pts) < 2: return 0
    cod = []
    for x, z in pts:
        d = ASSI[0].distance(Point(x, z)); cod.append(I.cerca(I.MEZZO, ASSI[0].project(Point(x, z))) if d < 14 else None)
    n_ = 0; tutte = tuple(o['id'] for o in E.vie)   # la mezzeria non sta mai su una carreggiata: solo gli svincoli la tagliano
    q_ = lambda x, z: sum(E.y_at(o, o['line'].project(Point(x, z))) for o in vicine) / len(vicine)
    for tr, c in _gruppi(pts, cod):
        if len(tr) < 2: continue
        if c is None or not vicine: n_ += regola(tr); continue
        n_ += _strati(tr, c[:1], tutte, q_, muri)
        for col in c[1:]: _strati(tr, [col], tutte, q_, muri)   # siepe sulla mezzeria, dentro il guardrail doppio
    return n_

def viadotto(br, muri):
    """parapetti di un ponte dell'autostrada: i tratti già calcolati (br['pa'], mai sopra un'altra carreggiata) diventano muri dello stile giusto"""
    ln = br['line']; resta = []; n_ = 0
    for run in br['pa']:
        xz = [(x, z) for x, _, z in run]; L = LineString(xz)
        if L.length < 1.0: resta.append(run); continue
        m = L.interpolate(L.length / 2); s = ln.project(m); q0, q1 = ln.interpolate(max(0, s - 1)), ln.interpolate(min(ln.length, s + 1))
        tx, tz = q1.x - q0.x, q1.y - q0.y; lato = 1 if (m.x - ln.interpolate(s).x) * -tz + (m.y - ln.interpolate(s).y) * tx > 0 else -1
        if posto(m.x, m.y, *(v / math.hypot(tx, tz) for v in (tx, tz))) is None: resta.append(run); continue
        ps = [L.interpolate(v) for v in _passi(L.length)]; pts = [(p.x, p.y) for p in ps]
        ss = [L.project(Point(x, z)) for x, z in xz]
        def quota(x, z, L=L, ss=ss, run=run):
            v = L.project(Point(x, z))
            for k in range(len(ss) - 1):
                if v <= ss[k + 1] + 1e-6: f = (v - ss[k]) / max(ss[k + 1] - ss[k], 1e-6); return run[k][1] + (run[k + 1][1] - run[k][1]) * max(0.0, min(1.0, f))
            return run[-1][1]
        if lato < 0: pts = pts[::-1]
        cod = _codici(pts, I.DESTRA if lato > 0 else I.SINISTRA, lato)
        if lato < 0:   # lato interno: se le foto non dicono altro vale il materiale dello spartitraffico
            for k, (x, z) in enumerate(pts):
                if cod[k] is None:
                    mz = I.cerca(I.MEZZO, ASSI[0].project(Point(x, z))); cod[k] = [[('N' if mz and mz[0][0][0] == 'n' else 'G', None)]]
        cod = [c or [[('G', None)]] for c in cod]
        for tr, c in _gruppi(pts, cod):
            if len(tr) >= 2: n_ += _strati(tr, c, (), quota, muri, True, lambda q: [LineString(q)])
    br['pa'] = resta
    return n_

def mezzo_ponti(ponti, muri):
    """spartitraffico fra due impalcati affiancati, o fra due gallerie senza parete in mezzo: lì i parapetti interni non ci sono, perché
    cadrebbero sull'altra carreggiata"""
    vie = [b for b in ponti if b['hw'] == 'motorway']; n_ = 0
    q3 = lambda b, x, z: _quota3(b['pts'], b['line'], x, z)
    for br in vie:
        ln = br['line']; cur = []; tratti = [cur]
        for v in _passi(ln.length):
            p = ln.interpolate(v); tx, tz = E.tangent(ln, v); po = posto(p.x, p.y, tx, tz); ok = None
            if po and po[0] == 0:
                for o in vie:
                    if o is br or o['line'].distance(p) > 16: continue
                    w = o['line'].project(p); q = o['line'].interpolate(w); a, b = E.tangent(o['line'], w)
                    if a * tx + b * tz < -0.7 and 0.5 < w < o['line'].length - 0.5 and p.distance(q) - (br['w'] + o['w']) / 2 < (4.0 if '0' in str(br.get('wr', '')) else 1.25): ok = ((p.x + q.x) / 2, (p.y + q.y) / 2, po[1])
            if ok: cur.append(ok)
            elif cur: cur = []; tratti.append(cur)
        for t in tratti:
            for tr, c in _gruppi([(x, z) for x, z, _ in t], [I.cerca(I.MEZZO, s) or [[('d', None)]] for _, _, s in t]):
                if len(tr) >= 2: n_ += _strati(tr, c[:1], (), lambda x, z: q3(br, x, z), muri, True, lambda q: [LineString(q)])
    return n_

def _quota3(pts, ln, x, z):
    v = ln.project(Point(x, z)); ss = [ln.project(Point(a, b)) for a, _, b in pts]
    for k in range(len(ss) - 1):
        if v <= ss[k + 1] + 1e-6: f = (v - ss[k]) / max(ss[k + 1] - ss[k], 1e-6); return pts[k][1] + (pts[k + 1][1] - pts[k][1]) * max(0.0, min(1.0, f))
    return pts[-1][1]

def sgombra(muri, n0):
    """i muri e le recinzioni di prima (i primi n0) che corrono dove adesso c'è un bordo letto dalle foto: si tolgono, sarebbero doppi"""
    if not E.nuove: return muri
    zone = [pc.buffer(3.0, cap_style='flat') for pc in E.nuove]; T = STRtree(zone); out = []
    for w in muri[:n0]:
        if w[0] in (7, 8, 9, 10): out.append(w); continue
        ln = LineString(w[2]); k = T.query(ln, predicate='intersects')
        if not len(k): out.append(w); continue
        g = ln.difference(unary_union([zone[i] for i in k]))
        out += [(w[0], w[1], list(q.coords), *w[3:]) for q in (getattr(g, 'geoms', None) or [g]) if q.geom_type == 'LineString' and q.length > 1.5]
    return out + muri[n0:]

def posa(muri, suolo, pendio=0.08):
    """spartitraffico bassi fra due carreggiate a quote diverse: la quota media può finire sotto il ciglio di quella più alta. Dove il
    terreno li coprirebbe salgono fin lì, con rampe dolci prima e dopo; oltre 2.5 m è la collina sopra una galleria, non un ciglio.
    Conta anche il terreno appena accanto, dalla parte della carreggiata alta: con la sola mezzeria il New Jersey spuntava di
    30 cm o restava sepolto, e da lì lo spartitraffico sembrava interrotto. Dalla parte bassa il muro scende da sé fino a terra."""
    bassi = [k for k, w in enumerate(muri) if w[0] == 11 and STILI[w[5]] in 'dnN' and not w[6] & 2]; alza = {}
    linee = {k: _fitti(w[2], 2.0) for k in bassi for w in (muri[k],)}
    for k, q in linee.items():
        o = 0.9
        for i, (x, z, y) in enumerate(q):
            a, b = q[max(0, i - 1)], q[min(len(q) - 1, i + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; nx, nz = (a[1] - b[1]) / l * o, (b[0] - a[0]) / l * o
            su = suolo(x, z) - y; lati = max(suolo(x + nx, z + nz), suolo(x - nx, z - nz)) - y - 0.05
            if su < 2.5: su = max(su, min(lati, 1.5))
            if 0.05 < su < 2.5: alza[(x, z)] = su
    if not alza: return 0
    P = list(alza); T = STRtree([Point(p) for p in P]); n_ = 0
    for k, q in linee.items():
        out = [(x, z, y + max([0.0] + [alza[P[i]] - pendio * math.hypot(P[i][0] - x, P[i][1] - z) for i in T.query(Point(x, z), predicate='dwithin', distance=2.5 / pendio)])) for x, z, y in q]
        if any(a[2] > b[2] + 0.03 for a, b in zip(out, q)): w = muri[k]; muri[k] = (*w[:2], E.simp3(out, 0.05), *w[3:]); n_ += 1
    return n_

def senza_piante(piante, raggio):
    """alberi e cespugli che spunterebbero dalle barriere e dai muri nuovi: via; dietro restano. piante = (x, z, tipo, scala)"""
    if not E.nuove: return piante
    T = STRtree(E.nuove); out = []
    for t in piante:
        p = Point(t[0], t[1]); r = t[3] * raggio.get(t[2], 2.6); r = r + 0.3 if r < 2.0 else 1.6
        if not len(T.query(p, predicate='dwithin', distance=r)): out.append(t)
    return out

def _passi(L, passo=2.0):
    n = max(1, round(L / passo)); return [L * k / n for k in range(n + 1)]

def coperta(r):
    """vero se la via è un tratto coperto degli indizi (tettoie e solette): si tratta come strada normale, coi suoi bordi"""
    m = r['line'].interpolate(0.5, normalized=True); tx, tz = E.tangent(r['line'], r['line'].length / 2); p = posto(m.x, m.y, tx, tz)
    return bool(p) and any(c == p[0] and a - 5 <= p[1] <= b + 5 for c, a, b, *_ in I.COPERTURE)

def _libero(x, z, tx, tz, via):
    """vero se in (x, z) ci sta un sostegno: niente altre carreggiate per 4 m lungo la strada"""
    ln = LineString([(x - tx * 2, z - tz * 2), (x + tx * 2, z + tz * 2)]); return sum(p.length for p in E.free_parts(ln, (via,), 0.6)) > 3.9

def _sulla_via(vie, c, s):
    """la via che contiene la progressiva s della carreggiata c: (via, metro, x, z, tx, tz)"""
    p = ASSI[c].interpolate(s); q0, q1 = ASSI[c].interpolate(s - 2), ASSI[c].interpolate(s + 2); l = q0.distance(q1); tx, tz = (q1.x - q0.x) / l, (q1.y - q0.y) / l
    for r in vie:
        if r['line'].distance(p) > 1.5: continue
        v = r['line'].project(p); a, b = E.tangent(r['line'], v)
        if a * tx + b * tz > 0.8: q = r['line'].interpolate(v); return r, v, q.x, q.y, a, b
    return None

def oggetti(vie, muri, lampione):
    """coperture, colonnine SOS, portali segnaletici e lampioni; vie = tutte le carreggiate con un profilo, tranne i ponti"""
    n_ = dict(coperture=0, sos=0, portali=0, lampioni=0)
    for c, s0, s1, tipo, h in I.COPERTURE:
        pti = []
        for s in _passi(s1 - s0, 4.0):
            t = _sulla_via(vie, c, s0 + s)
            if t:
                r, v, x, z, tx, tz = t; d = ASSI[1 - c].distance(Point(x, z)); w = E.hw2_at(r, v)
                fuori = next((w + 1.5 + k / 2 for k in range(19) if _libero(x - tz * (w + 1.5 + k / 2), z + tx * (w + 1.5 + k / 2), tx, tz, r['id'])), None)   # oltre la corsia d'uscita, se c'è
                chiuso = [int(fuori is not None), int(_libero(x + tz * (w + 1.5), z - tx * (w + 1.5), tx, tz, r['id']))]
                pti.append((x, z, E.y_at(r, v), fuori or w + 1.5, d / 2 + 0.05 if d / 2 < w + 4 else w + 1.5, chiuso[0] + 2 * chiuso[1]))
        k = 0
        while k < len(pti) - 1:   # pezzi di 7 passi al massimo, col punto di confine in comune; lati: 1 destro, 2 sinistro coi sostegni (0 dove passa uno svincolo)
            q = [pti[k]]; lati = pti[k][5] & pti[k + 1][5]
            while k < len(pti) - 1 and len(q) < 8 and pti[k][5] & pti[k + 1][5] == lati: k += 1; q.append(pti[k])
            R_, L_ = max(p[3] for p in q), sum(p[4] for p in q) / len(q)
            E.nuove += [LineString(_sposta([p[:2] for p in q], o)) for o in (R_, -L_)]   # niente piante contro i fianchi
            muri.append((12, h, [p[:3] for p in q], R_, 1, tipo, round(L_ * 10), lati)); n_['coperture'] += 1
    for c, s in I.SOS:
        t = _sulla_via(vie, c, s + I.SCARTO[c])
        if t: r, v, x, z, tx, tz = t; o = E.hw2_at(r, v) + 1.35; x -= tz * o; z += tx * o; y = E.y_at(r, v); muri.append((13, 1.9, [(x, z, y), (x + tx, z + tz, y)], 0.0, 1, 1, 0)); n_['sos'] += 1
    for c, s, tipo in I.PORTALI:
        t = _sulla_via(vie, c, s + I.SCARTO[c])
        if t:   # un ritto fuori dal bordo destro, l'altro a sinistra: sulla mezzeria se l'altra carreggiata è affiancata, mai sulla sua corsia
            r, v, x, z, tx, tz = t; o = E.hw2_at(r, v) + 1.5; sx = min(o, ASSI[1 - c].distance(Point(x, z)) / 2); x -= tz * o; z += tx * o; y = E.y_at(r, v)
            muri.append((13, 5.8, [(x, z, y), (x + tx, z + tz, y)], 0.0, 1, tipo, round((o + sx) * 10))); n_['portali'] += 1
    for c, a, b in I.LAMPIONI:
        for s in range(int(a), int(b), 40):
            t = _sulla_via(vie, c, s + I.SCARTO[c])
            if t: r, v, x, z, tx, tz = t; o = E.hw2_at(r, v) + 2.2; lampione(x - tz * o, z + tx * o, math.atan2(tz, -tx)); n_['lampioni'] += 1
    return n_

def imbocco(tu):
    """stile dei portali di una galleria (0 = quello di sempre); tu può riunire più vie in fila. Una galleria con la soletta su
    pilastri (coperture di tipo 2) perde la parete di destra: la disegna la copertura"""
    m = tu['line'].interpolate(0.5, normalized=True); a, b = tu['line'].interpolate(0.49, normalized=True), tu['line'].interpolate(0.51, normalized=True); l = a.distance(b) or 1
    p = posto(m.x, m.y, (b.x - a.x) / l, (b.y - a.y) / l)
    for c, s0, s1, tipo, _ in I.COPERTURE if p else ():
        if c == p[0] and tipo == 2 and s0 - 10 <= p[1] <= s1 + 10: tu['wl'] = '0' * len(tu['wl'])
    for c, s0, s1, st in I.IMBOCCHI if p else ():
        if c == p[0] and s0 - 10 <= p[1] <= s1 + 10: return st
    return 0
