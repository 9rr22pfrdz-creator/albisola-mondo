// Parkour del protagonista (gt60): scavalca qualsiasi cosa solida di altezza nota, ci sale sopra, si appende ai bordi.
// Una sonda davanti ai piedi legge l'ostacolo (bordo, altezza, spessore, che cosa c'è di là, soffitto) dagli stessi ingombri che
// fermano il Walker, con le misure vere: muri e ringhiere (c.h, c.ya, c.yb), palazzi col tetto vero (c.ed), arredo (c.o), veicoli
// (profilo della carrozzeria), moli e impalcati. Poi sceglie la mossa:
//   0,5–1,15 m sottile: volteggio, una mano sull'ostacolo e le gambe di lato; se è spesso ci sale con un passo e una mano;
//   1,15–2,3 m: due mani sul bordo, spinta, una gamba su, scavalca e si butta di là, oppure resta in piedi se è spesso;
//   oltre, se le mani arrivano al bordo saltando: resta appeso; avanti o salto si tira su, indietro si lascia, di lato si sposta.
// Le pose sono procedurali, da pose chiave scritte nel sistema del bordo: mani e caviglie hanno posizioni nel mondo e le ossa ci
// arrivano da sole (cinematica inversa), col corpo nuovo e col «Classico». Solo per il protagonista: gli altri Walker non cambiano.
import { VEHICLES, headRoom } from './vehicles.js?v=gt102';
import { quandoAuto } from './auto.js?v=gt102';
import { legTo, handTo } from './occupants.js?v=gt102';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const INF = Infinity, R = 0.3, GR = 9.8;
export const PK = {
  MIN: 0.5, BASSO: 1.15, ALTO: 2.3,          // altezze delle fasce (sui piedi, da terra)
  PRESA: 1.93, APPESO: 1.97, MOLLE: 1.3, ACQUA: 2.9,     // in aria: quanto sopra i piedi arrivano le mani; piedi sotto il bordo da appesi; sotto questa altezza ci si tira su senza appendersi; fin dove si arriva nuotando (i piedi stanno 1,3 m sott'acqua)
  SOTTILE: 0.95, LUNGO: 2.4,                 // spessore fino a cui si passa di là; di slancio, se sopra non ci si sta (moto prese di muso, siepi)
  VUOTO: 1.7, CORSA: 4.4,                    // il volteggio parte da solo solo correndo e se di là, per tre metri, il salto è più basso di così
  ROTOLA: 8.2, DURO: 9.5,                    // velocità di caduta (m/s): capriola se si corre (da circa 3,4 m), sotto si piegano le gambe e si continua; oltre c'è lo stordimento
  CEDE: 0.11,                                // prima della capriola i piedi appoggiano e le ginocchia cedono per un attimo (s)
};

// ---------------------------------------------------------------- solidi: gli ingombri del mondo con la loro cima vera
const dentro = (x, z, r) => { let k = false; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) { const zi = r[i + 1], zj = r[j + 1]; if ((zi > z) !== (zj > z) && x < (r[j] - r[i]) * (z - zi) / (zj - zi) + r[i]) k = !k; } return k; };
// quota della cima di un muro nel punto t (0..1); Infinity se l'altezza non si sa (gallerie, pareti dei portici, isole dei caselli)
const cimaSeg = (c, t) => (c.h === undefined ? INF : c.ya + (c.yb - c.ya) * t + c.h);
const suSeg = (c, x, z) => { const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1]; return clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); };
const distSeg = (c, x, z) => { const s = c.seg, t = suSeg(c, x, z); return Math.hypot(x - s[0] - (s[2] - s[0]) * t, z - s[1] - (s[3] - s[1]) * t); };
// tetto vero di un palazzo nel punto, -Infinity se lì non c'è: dai triangoli delle falde, gronda compresa (sporge dal muro ed è lì
// che ci si aggrappa); i tetti piani stanno 5 cm sopra y1 (js/world.js)
const falde = (c) => !!c.ed && c.yr > c.y1 + 0.15;
function tetto(c, x, z) {
  const b = c.ed; if (!falde(c)) return dentro(x, z, b ? b.r : c.r) ? c.y1 + (b ? 0.05 : 0) : -INF; const v = b.rv; let y = -INF;
  for (let q = 0; q + 14 < v.length + 1; q += 15) {
    const ax = v[q], az = v[q + 2], bx = v[q + 5], bz = v[q + 7], cx = v[q + 10], cz = v[q + 12], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, w = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < -0.02 || w < -0.02 || u + w > 1.02) continue;
    const h = v[q + 1] * u + v[q + 6] * w + v[q + 11] * (1 - u - w); if (h > y) y = h;
  }
  return y > -INF ? y : dentro(x, z, b.r) ? c.y1 : -INF;
}
// quota della carrozzeria sopra la strada, a lf metri dal centro lungo il veicolo e ls di lato: cofano, parabrezza, tetto, cassone;
// di lato il tetto finisce prima delle portiere e i vetri scendono fino alla linea di cintura. Tabella 41 x 9, fatta una volta per tipo
const PROF = new Map(), NL = 8; quandoAuto(() => PROF.clear());
export function altoVeic(vt, lf, ls = 0) {
  const v = VEHICLES[vt]; if (!v) return INF; const P = v.P; if (P && (P.boat || P.plane)) return INF; if (v.two) return v.bici ? 0.95 : 0.98;
  let T = PROF.get(vt); if (!T) {
    T = []; const h = v.L / 2, W = v.W / 2; for (let i = 0; i <= 40; i++) { const z = clamp((i / 20 - 1) * h, -h + 0.04, h - 0.04), R = []; let p = 0.8; for (let k = 0; k <= NL; k++) { let y = headRoom(vt, k / NL * W, z, true) + 0.045; if (!(y < 9)) y = p; if (P && P.cargo && z < -h + P.eD) y = P.cargo; R.push(p = y); } T.push(R); }
    PROF.set(vt, T);
  }
  const f = clamp((lf / v.L + 0.5) * 40, 0, 39.999), i = f | 0, g = clamp(Math.abs(ls) / v.W * 2 * NL, 0, NL - 0.001), k = g | 0, u = f - i, w = g - k, a = T[i], b = T[i + 1]; return (a[k] * (1 - u) + b[k] * u) * (1 - w) + (a[k + 1] * (1 - u) + b[k + 1] * u) * w;
}
const tipoV = (b) => b.vt ?? (b.M ? b.M.veh : undefined);
const AUTO = {};
// auto in sosta: gli ingombri sono due cerchi, qui serve la carrozzeria intera
const sosta = (c) => { const it = c.b.item, o = c._pv || (c._pv = {}), V = VEHICLES[it._v]; o.x = it[0]; o.z = it[1]; o.yaw = it[2]; o.y = it._y ?? c.y0; o.L = V.L; o.W = V.W; o.vt = it._v; return o; };
// un oggetto dell'arredo si scavalca se non è un palo, un cartello o un albero (sottile e più alto di 1,6 m)
const oggetto = (c) => c.o && c.y0 !== undefined && !(c.b && c.b.dead) && (c.o[4] < 1.6 || (c.o[4] < 2.7 && Math.min(c.o[1] - c.o[0], c.o[3] - c.o[2]) > 0.55 && !(c.b && c.b.mode === 'topple' && c.b.len > 2.1)));

export class Parkour {
  constructor(hero) {
    this.h = hero; this.w = hero.w; hero.pk = this; this.on = false; this.k = ''; this.cool = 0; this.alti = []; this.ax = 1e9; this.az = 1e9; this.ay = 0; this.at = 0; this.cap = -1; this.n = 0; this.spento = false; this.lato = 1; this.M = null; this.pre = 0;
    this.clipFn = (w, dt) => this.posa(w, dt);
  }
  // fuori dal suo mondo (negozi, casa) o spento da chi chiama: niente parkour
  get attivo() { return !this.spento && this.h.w === this.w; }

  // ---------------------------------------------------------------- appoggi: tetti, veicoli, cassonetti su cui si sta in piedi
  // colonna dei solidi vicini: in alto o in aria; a terra quasi sempre la lista è vuota
  aggiorna(dt) {
    const h = this.h, L = this.alti; if (!this.attivo || h.swim) { L.length = 0; return; }
    this.at -= dt; if (Math.abs(h.x - this.ax) < 0.8 && Math.abs(h.z - this.az) < 0.8 && Math.abs(h.y - this.ay) < 0.5 && this.at > 0) return;
    this.ax = h.x; this.az = h.z; this.ay = h.y; this.at = 0.2; L.length = 0; const terra = h.ground && h.y < this.w.surfaceAt(h.x, h.z, h.y - 0.6) + 0.3;   // a terra contano solo i tetti a filo del pendio (box e cantine interrate): ci si passa sopra, se no scendendo si finiva dentro (gt60)
    for (const c of this.w.nearColliders(h.x, h.z, 2.2, [], true)) if (terra ? c.r && c.y1 < h.y + 0.5 && c.y1 > h.y - 1.5 && this.sta(c) : this.sta(c)) L.push(c);
  }
  sta(c) { return !!(c.r ? c.y1 !== undefined && !c.lin && c.y1 < this.h.y + 2.5 : c.seg ? c.hw > 0.45 && c.h !== undefined : c.b && c.b.car ? !c.b.dead && !VEHICLES[c.b.item._v].two : oggetto(c) && Math.min(c.o[1] - c.o[0], c.o[3] - c.o[2]) > 0.6); }
  // cima dell'appoggio c nel punto (x, z), -Infinity se non c'è
  cima(c, x, z, e = 0) {
    if (c.r) return tetto(c, x, z);
    if (c.seg) return distSeg(c, x, z) < (c.hw || 0.15) + e ? cimaSeg(c, suSeg(c, x, z)) : -INF;
    if (c.b && c.b.car) return this.cimaV(sosta(c), x, z, e);
    if (c.o) { const s = Math.sin(c.a), k = Math.cos(c.a), dx = x - c.c[0], dz = z - c.c[1], lf = dx * s + dz * k, ls = dx * k - dz * s, o = c.o; return ls > o[0] - e && ls < o[1] + e && lf > o[2] - e && lf < o[3] + e ? c.y0 + o[4] : -INF; }
    return -INF;
  }
  cimaV(b, x, z, e = 0) { const s = Math.sin(b.yaw), k = Math.cos(b.yaw), dx = x - b.x, dz = z - b.z, lf = dx * s + dz * k, ls = dx * k - dz * s; return Math.abs(lf) < b.L / 2 + e && Math.abs(ls) < b.W / 2 + e ? b.y + (b.rib ? b.rib.alto : altoVeic(tipoV(b), lf, ls)) : -INF; }
  // suolo più appoggi (Walker.surf): contano solo le cime che i piedi hanno già raggiunto
  piano(x, z, g) {
    if (!this.attivo) return g; const y = this.h.y; for (const c of this.alti) { if (c.b && c.b.dead) continue; const t = this.cima(c, x, z); if (t > g && t < y + (c.r ? 0.45 : 0.3)) g = t; }
    if (y > g + 0.3) for (const b of this.h.boxes) { if (Math.abs(b.x - x) > 7 || Math.abs(b.z - z) > 7) continue; const v = VEHICLES[tipoV(b)]; if (!v || v.two) continue; const t = this.cimaV(b, x, z); if (t > g && t < y + 0.45) g = t; }
    return g;
  }
  // l'ingombro c non ferma chi sta già sopra la sua cima (Walker.pushOut)
  sopra(c, x, z, y) {
    if (c.seg) return c.h !== undefined && y > cimaSeg(c, suSeg(c, x, z)) - 0.12;
    if (c.b && c.b.car) { const b = sosta(c); return y > b.y + 0.45 && y > b.y + this.vicinoV(b, x, z) - (VEHICLES[b.vt].two ? 0.05 : 0.4); }
    return !!c.o && oggetto(c) && y > c.y0 + c.o[4] - 0.12;
  }
  sopraV(b, x, z, y) { const v = VEHICLES[tipoV(b)]; return !!v && !(v.P && (v.P.boat || v.P.plane)) && y > b.y + 0.45 && y > b.y + this.vicinoV(b, x, z) - (v.two ? 0.05 : 0.4); }   // sulle moto non si sta in piedi
  vicinoV(b, x, z) { if (b.rib) return b.rib.alto; const s = Math.sin(b.yaw), k = Math.cos(b.yaw), dx = x - b.x, dz = z - b.z; return altoVeic(tipoV(b), clamp(dx * s + dz * k, -b.L / 2, b.L / 2), dx * k - dz * s); }
  // parapetto dei tetti piani: da sopra si resta dentro, si esce solo scavalcandolo (o saltandoci sopra)
  parapetto(c, nx, nz) {
    const h = this.h, y = h.y; if (!(c.par > 0.3) || y < c.y1 - 0.3 || y > c.y1 + c.par - 0.1) return null; const r = c.ed ? c.ed.r : c.r, n = r.length; if (!dentro(h.x, h.z, r) && !dentro(nx, nz, r)) return null;
    const io = dentro(h.x, h.z, r); let mosso = false;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const ax = r[j], az = r[j + 1], dx = r[i] - ax, dz = r[i + 1] - az, L2 = dx * dx + dz * dz || 1, t = clamp(((nx - ax) * dx + (nz - az) * dz) / L2, 0, 1), px = ax + dx * t, pz = az + dz * t; let ex = nx - px, ez = nz - pz; const d = Math.hypot(ex, ez) || 1e-3; if (d >= R + 0.05) continue;
      const same = (h.x - px) * ex + (h.z - pz) * ez >= 0 && io === dentro(nx, nz, r), m = R + 0.05; ex /= d; ez /= d; const k = same ? m - d : -(m + d); nx += ex * k; nz += ez * k; mosso = true;
    }
    return mosso ? [nx, nz] : null;
  }

  // ---------------------------------------------------------------- sonda
  raccogli(x, z, r) {
    const C = this.C = this.w.nearColliders(x, z, r, [], true), S = this.Sl = [];
    for (const c of C) {
      if (c.veh || (c.b && c.b.dead) || (c.w && c.w.dead)) continue;
      if (c.seg && c.w === undefined && c.h === undefined && c.tun) { S.push(c); continue; }
      S.push(c);
    }
    return S;
  }
  // la cosa solida più alta nel punto, vista da piedi alla quota y; this.q dice qual è. Quello che comincia sopra la testa è soffitto (this.sf)
  colonna(x, z, y) {
    const h = this.h; let g = this.w.surfaceAt(x, z, this.hint), q = null; this.sf = INF;
    for (const c of this.Sl) {
      let t = -INF;
      if (c.r) {
        const F = falde(c), m = F ? 0.7 : 0; if (c.bb && (x < c.bb[0] - m || x > c.bb[2] + m || z < c.bb[1] - m || z > c.bb[3] + m)) continue;
        if (!dentro(x, z, c.r)) { if (!F || c.lin) continue; t = tetto(c, x, z); if (t > y + 2.9) { if (t - 0.15 < this.sf) this.sf = t - 0.15; continue; } if (t > g) { g = t; q = c; } continue; }   // sotto la gronda: soffitto, o bordo se le mani ci arrivano
        if (c.y0 !== undefined && c.y0 > y + 1.9) { if (c.y0 < this.sf) this.sf = c.y0; continue; }
        if (c.lin) continue; t = c.y1 === undefined ? INF : c.par > 0.3 && this.orlo(c, x, z) ? c.y1 + c.par : tetto(c, x, z); if (c.ed === null && c.y1 - y < 4 && c.y1 > y) t = INF;   // luoghi simbolo ridisegnati: il corpo che si vede è un altro
      } else if (c.seg) {
        if (y > c.y + 6 || y < c.y - 3) continue; const u = suSeg(c, x, z), s = c.seg, d = Math.hypot(x - s[0] - (s[2] - s[0]) * u, z - s[1] - (s[3] - s[1]) * u); if (d > Math.max(0.09, c.hw || 0.15)) continue; t = cimaSeg(c, u); if (t === INF && y > c.y + 2.5) continue;
      } else if (c.c) {
        if (c.y1 !== undefined && c.y1 < y + 0.3 && !c.o) continue;
        if (c.b && c.b.car) t = this.cimaV(sosta(c), x, z);
        else if (oggetto(c)) t = this.cima(c, x, z);
        else { const r = Math.min(c.c[2], 1.2), y0 = c.y0 ?? c.c[3]; if (y0 !== undefined && y0 > y + 2.5) continue; t = Math.hypot(x - c.c[0], z - c.c[1]) < r ? INF : -INF; }
      }
      if (t > g) { g = t; q = c; }
    }
    for (const b of h.boxes) { if (Math.abs(b.y - y) > 3.2) continue; if (Math.hypot(b.x - x, b.z - z) > b.L / 2 + 1.5) continue; let t = this.cimaV(b, x, z); if (t > -INF && (b.vx || 0) ** 2 + (b.vz || 0) ** 2 > 0.3) t = INF; if (t > g) { g = t; q = b; } }
    this.q = q; return g;
  }
  orlo(c, x, z) { const r = c.ed ? c.ed.r : c.r; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) { const ax = r[j], az = r[j + 1], dx = r[i] - ax, dz = r[i + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 0.12) return true; } return false; }
  // primo fronte lungo (dx, dz) da (x, z) entro D: distanza, o -1
  fronte(x, z, dx, dz, D, y) {
    const st = 0.07; let p = Math.max(y, this.colonna(x, z, y)); if (p > y + 0.45) p = y;
    for (let s = st; s <= D; s += st) {
      const t = this.colonna(x + dx * s, z + dz * s, y); if (t > p + 0.3 && t > y + 0.3) { let a = s - st, b = s; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (this.colonna(x + dx * m, z + dz * m, y) > p + 0.3) b = m; else a = m; } return b; }
      p = Math.max(y, t);
    }
    return -1;
  }
  // direzione perpendicolare al bordo nel punto colpito, verso l'ostacolo
  normale(q, x, z, dx, dz, s, y) {
    let nx = 0, nz = 0;
    const lati = (yaw, a, b, c, d, px, pz) => {   // rettangolo girato: la faccia più vicina al punto
      const sn = Math.sin(yaw), k = Math.cos(yaw), ex = x - px, ez = z - pz, lf = ex * sn + ez * k, ls = ex * k - ez * sn, f = [[Math.abs(ls - a), -1, 0], [Math.abs(ls - b), 1, 0], [Math.abs(lf - c), 0, -1], [Math.abs(lf - d), 0, 1]].sort((u, v) => u[0] - v[0])[0]; nx = -(f[1] * k + f[2] * sn); nz = -(-f[1] * sn + f[2] * k);
    };
    if (q && q.seg) { const g = q.seg, l = Math.hypot(g[2] - g[0], g[3] - g[1]) || 1; nx = -(g[3] - g[1]) / l; nz = (g[2] - g[0]) / l; }
    else if (q && q.r) { const r = q.r; let b = 1e9; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) { const ax = r[j], az = r[j + 1], ex = r[i] - ax, ez = r[i + 1] - az, l2 = ex * ex + ez * ez; if (l2 < 1e-4) continue; const t = clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1), d = Math.hypot(ax + ex * t - x, az + ez * t - z); if (d < b - 1e-3) { b = d; const l = Math.sqrt(l2); nx = -ez / l; nz = ex / l; } } }
    else if (q && q.yaw !== undefined) lati(q.yaw, -q.W / 2, q.W / 2, -q.L / 2, q.L / 2, q.x, q.z);
    else if (q && q.b && q.b.car) { const b = sosta(q); lati(b.yaw, -b.W / 2, b.W / 2, -b.L / 2, b.L / 2, b.x, b.z); }
    else if (q && q.o) lati(q.a, q.o[0], q.o[1], q.o[2], q.o[3], q.c[0], q.c[1]);
    else {   // moli, impalcati, rampe: la pendenza del fronte, da due raggi accanto
      const ox = x - dx * s, oz = z - dz * s, a = this.fronte(ox - dz * 0.2, oz + dx * 0.2, dx, dz, s + 0.8, y), b = this.fronte(ox + dz * 0.2, oz - dx * 0.2, dx, dz, s + 0.8, y);
      if (a < 0 || b < 0) return [dx, dz]; const tx = -dz * 0.4 + dx * (a - b), tz = dx * 0.4 + dz * (a - b), l = Math.hypot(tx, tz); nx = tz / l; nz = -tx / l;
    }
    return nx * dx + nz * dz < 0 ? [-nx, -nz] : [nx, nz];
  }
  // legge l'ostacolo davanti: dir (dx, dz) unitaria, fino a D metri dal centro del corpo, coi piedi alla quota y. Torna null o la scheda M
  sonda(dx, dz, D, y = this.h.y, dietro = true) {
    const h = this.h, st = 0.07; let X = h.x, Z = h.z; this.hint = y + 1.2; this.raccogli(X + dx * 1.6, Z + dz * 1.6, 2.6);
    if (dietro && this.colonna(X, Z, y) > y + 0.45) { X -= dx * 0.45; Z -= dz * 0.45; D += 0.45; }   // già sotto la gronda o a filo di una scarpata: il bordo è appena dietro, si guarda da un passo prima
    let s = this.fronte(X, Z, dx, dz, D, y); if (s < 0) { for (const l of [0.17, -0.17]) { s = this.fronte(X + dz * l, Z - dx * l, dx, dz, D, y); if (s >= 0) { X_ = X + dz * l; Z_ = Z - dx * l; break; } } if (s < 0) return null; } else { X_ = X; Z_ = Z; }
    let px = X_ + dx * (s + 0.01), pz = Z_ + dz * (s + 0.01); this.colonna(px, pz, y); let q = this.q; const [nx, nz] = this.normale(q, px, pz, dx, dz, s, y);
    // si guarda di nuovo, dritto: dal corpo se il bordo c'è anche lì, se no dal punto colpito
    let dd = (px - X) * nx + (pz - Z) * nz, ox = X, oz = Z, s0 = this.fronte(X, Z, nx, nz, dd + 0.5, y); if (s0 < 0 || Math.abs(s0 - dd) > 0.3) { ox = px - nx * dd; oz = pz - nz * dd; s0 = this.fronte(ox, oz, nx, nz, dd + 0.5, y); if (s0 < 0) return null; }
    const col = (f) => this.colonna(ox + nx * f, oz + nz * f, y), M = { nx, nz, dot: nx * dx + nz * dz, y, sf: INF };
    let top = -INF, T = 0, muro = INF, libero = 0;
    for (let giro = 0; giro < 4; giro++) {   // un gradino e subito dietro qualcosa di più alto: conta quello dietro
      top = -INF; for (const f of [0.015, 0.06, 0.11]) { const t = col(s0 + f); if (t > top) { top = t; q = this.q; } } if (top === INF) return { ...M, top, e: INF, s0, T: 0, q, ox, oz };
      T = -1; muro = INF; let p = top, alto = 0; for (let f = 0.14; f < 3.2; f += st) { const t = col(s0 + f); if (this.sf < M.sf) M.sf = this.sf; if (t > p + 0.3 && t > top + 0.25) { muro = f; break; } if (t < p - 0.3) { T = f - st / 2; break; } p = t; if (f < 0.6 && t < INF) alto = Math.max(alto, t); }
      if (muro < 0.62) { s0 += muro - 0.02; continue; }
      if (giro < 2 && q && (q.yaw !== undefined || (q.b && q.b.car)) && alto > top + 0.25) { let f = 0; while (f < 0.6 && col(s0 + f) < alto - 0.1) f += 0.03; s0 += f; continue; }   // di fianco a un'auto: il bordo è quello del tetto, non la cintura
      break;
    }
    if (muro < 0.62) return null;
    M.ox = ox; M.oz = oz; M.s0 = s0; M.top = top; M.e = top - y; M.T = T; M.muro = muro; M.q = q; M.px = ox + nx * s0; M.pz = oz + nz * s0; M.sf = Math.min(M.sf, this.soffitto(ox + nx * (s0 - 0.25), oz + nz * (s0 - 0.25), y)); M.suolo = this.w.surfaceAt(ox + nx * (s0 - 0.32), oz + nz * (s0 - 0.32), this.hint);
    M.veh = !!q && (q.yaw !== undefined || !!(q.b && q.b.car)); M.mobile = !!q && q.yaw !== undefined; M.terra = !q; M.due = M.veh && VEHICLES[q.yaw !== undefined ? tipoV(q) : q.b.item._v]?.two;
    this.arrivo(M); return M;
  }
  // dritto non si passa (di là un tronco, un palo, un vaso): si prova un po' più a destra o a sinistra lungo lo stesso bordo
  scosta(M) {
    if (M.oltre || M.su || !(M.e >= PK.MIN && M.e <= PK.ALTO) || M.due) return M;
    for (const l of [0.32, -0.32, 0.62, -0.62]) {
      const ax = M.nz * l, az = -M.nx * l, N = { ...M, px: M.px + ax, pz: M.pz + az, ox: M.ox + ax, oz: M.oz + az }, C = (f) => this.colonna(N.px + M.nx * f, N.pz + M.nz * f, M.y);
      if (Math.abs(C(0.06) - M.top) > 0.15 || C(-0.3) > M.y + 0.45 || (M.T > 0 && C(M.T + 0.12) > M.top - 0.3)) continue; this.arrivo(N); if (N.oltre || N.su) return N;
    }
    return M;
  }
  soffitto(x, z, y) { this.colonna(x, z, y); return this.sf; }
  // dove si finisce: di là (M.fL, M.yL) se è sottile, sopra (M.su) se è spesso o se di là non c'è posto
  arrivo(M) {
    const { nx, nz, px, pz, top, y } = M, C = (f, l = 0) => this.colonna(px + nx * f + nz * l, pz + nz * f - nx * l, y); M.oltre = false; M.su = null;
    const sta = !M.q || this.stabile(M.q), Tm = sta ? PK.SOTTILE : PK.LUNGO; if (M.T > 0 && M.T <= Tm && M.sf > top + 0.95) {
      for (let f = M.T + 0.44; f < M.T + 1.5; f += 0.12) {
        const t = C(f), q = this.q; if (t > top + 0.12 || t === INF) break; if (q && !this.stabile(q)) continue;
        const x = px + nx * f, z = pz + nz * f; if (!this.posto(x, z, t, 0.03)) continue;
        let ok = true; for (const l of [-0.2, 0.2]) for (let g = 0.05; g < f && ok; g += 0.16) if (C(g, l) > top + 0.35) ok = false; if (!ok) break;
        M.oltre = true; M.fL = f; M.yL = t; M.qL = q; M.acqua = t < -0.6; break;
      }
    }
    // sopra: un appoggio vero, col posto per il corpo e la testa libera
    for (const f of sta ? [0.45, 0.36, 0.28] : [0.75, 0.55]) {   // un muretto con subito dietro il tetto di un'auto: si sta su quello
      if ((M.T > 0 && f > M.T - 0.16) || f > M.muro - 0.34) continue; const t = C(f), q = this.q; if (!sta && q && !this.stabile(q)) continue; if (t === INF || Math.abs(t - top) > 0.62 || this.sf < t + 1.8) continue; const x = px + nx * f, z = pz + nz * f; if (!this.posto(x, z, t, 0.05)) continue; M.su = { f, y: t }; break;
    }
    if (M.su && !(q2(M.q)) && M.T > 0 && M.T < 0.5) M.su = null;
  }
  stabile(q) { return q.r ? !q.lin && q.y1 !== undefined : q.seg ? q.hw > 0.45 && q.h !== undefined : q.yaw !== undefined ? !VEHICLES[tipoV(q)]?.two : q.b && q.b.car ? !VEHICLES[q.b.item._v].two : !!q.o && Math.min(q.o[1] - q.o[0], q.o[3] - q.o[2]) > 0.6; }
  // il corpo ci sta in (x, z) alla quota t? (nessun ingombro lo sposta più di eps)
  posto(x, z, t, eps) { const h = this.h, x0 = h.x, y0 = h.y, z0 = h.z; h.x = x; h.z = z; h.y = t; const [a, b] = h.pushOut(x, z); h.x = x0; h.y = y0; h.z = z0; return Math.hypot(a - x, b - z) < eps; }

  // ---------------------------------------------------------------- a ogni fotogramma, prima del Walker: true se la mossa guida il corpo
  update(dt, inp) {
    const h = this.h; if (this.cool > 0) this.cool -= dt;
    if (!this.attivo) { if (this.on) this.stop(); this.cap = -1; h.capriola = -1; this.alti.length = 0; return false; }
    // salto premuto un attimo prima del tempo (a fine mossa, appena prima di toccare terra): vale appena si può, così le mosse si legano
    if (inp.pk) { if (inp.jump && this.k !== 'appeso' && (this.on || !h.ground || h.jumpCD > 0)) this.pre = 0.2; else if (this.pre > 0) { this.pre -= dt; if (!this.on && h.ground && h.jumpCD <= 0 && this.cap < 0) { inp.jump = true; this.pre = 0; } } }
    if (this.on) { if (h.down > 0 || h.swim || h.stun > 0.3) this.stop(); else { this.passo(dt, inp); return true; } }
    this.aggiorna(dt); if (h.molle > 0) h.molle = Math.max(0, h.molle - dt * 2.6);
    if (this.cede > 0) {   // le ginocchia cedono, poi si va giù di spalla
      this.cede -= dt; if (!h.ground || h.down > 0 || h.swim) this.cede = 0; else { inp.mx = this.cx; inp.mz = this.cz; inp.jump = false; if (this.cede <= 0) { this.cap = 0; h.capriola = 0; h.molle = 0; h.events.push({ t: 'pk', k: 'capriola', s: 'fruscio' }); } }
    }
    if (this.cap >= 0) {   // capriola: si va avanti da soli, il salto la chiude
      this.cap += dt; h.capriola = this.cap / 0.72; if (h.capriola >= 1 || !h.ground || h.down > 0 || h.swim || h.surf(h.x + this.cx * 0.7, h.z + this.cz * 0.7) < h.y - 1.2) { this.cap = -1; h.capriola = -1; } else { inp.mx = this.cx; inp.mz = this.cz; inp.sprint = false; inp.walk = false; if (h.capriola < 0.75) inp.jump = false; }
      return false;
    }
    if (h.swim && inp.pk && inp.jump && !(h.stun > 0.05) && !(this.cool > 0)) {   // dall'acqua, sotto una banchina o un molo: salto e ci si aggrappa al bordo (gt60)
      const L = Math.hypot(inp.mx, inp.mz), M = this.sonda(L > 0.3 ? inp.mx / L : Math.sin(h.a), L > 0.3 ? inp.mz / L : Math.cos(h.a), 1);
      if (M && M.dot > 0.5 && M.e > PK.MOLLE && M.e <= PK.ACQUA && !M.due && !M.mobile && M.sf > M.top + 0.3) { h.swim = false; this.appendi(M); return true; }
    }
    if (!inp.pk || h.swim || h.stun > 0.05 || h.down > 0 || h.atk || h.ride || h.clip || this.cool > 0) return false;
    const L = Math.hypot(inp.mx, inp.mz), v = Math.hypot(h.vx, h.vz); let dx = Math.sin(h.a), dz = Math.cos(h.a); if (L > 0.3) { dx = inp.mx / L; dz = inp.mz / L; }
    if (h.ground) {
      if (inp.jump && h.jumpCD <= 0 && h.y > -0.7) {   // salto davanti a un ostacolo: la mossa giusta; se no il salto di sempre
        const M = this.sonda(dx, dz, 0.95 + v * 0.15); if (M && M.dot > 0.5 && this.scegli(this.scosta(M), v, false)) { inp.jump = false; return true; } return false;
      }
      if (v > PK.CORSA && L > 0.62 && !inp.walk && (this.n ^= 1)) {   // di corsa, dritto contro un ostacolo basso e sottile: parte da sola
        const w = (h.vx * dx + h.vz * dz) / v; if (w < 0.9 || !this.davanti(dx, dz, 0.7 + v * 0.27)) return false; const M = this.sonda(dx, dz, 0.7 + v * 0.27);
        if (M && M.s0 < this.stacco(M, v) + v * 0.03 && M.dot > 0.87 && M.e >= PK.MIN - 0.08 && M.e <= PK.BASSO + 0.03 && !M.veh && !M.terra && M.oltre && !M.acqua && !this.vuoto(M) && this.scegli(M, v, true)) return true;
      }
      return false;
    }
    // in aria: contro un muro, le mani cercano il bordo
    if (h.airT > 0.04 && h.vy < 3.2 && h.vy > -13) {
      const M = this.sonda(dx, dz, 0.72 + v * dt * 2); if (!M || M.dot < 0.6 || M.e === INF) return false;
      const av = L > 0.3 ? (inp.mx * M.nx + inp.mz * M.nz) / L : 0;
      if (M.e > PK.MOLLE && M.e <= PK.PRESA && !M.due && (L < 0.3 || av > -0.2) && M.sf > M.top + 0.3) {
        if (M.top - M.suolo > PK.APPESO + 0.08) { this.appendi(M); return true; } if (av > 0.4 && h.vy < 2 && this.scegli(M, v, false, true)) return true;   // per appendersi i piedi devono poter penzolare
      }
      if (M.e > 0.14 && M.e <= PK.MOLLE && av > 0.4 && h.vy < 2 && this.scegli(M, v, false, true)) return true;
    }
    return false;
  }
  // c'è almeno un muro o un arredo dell'altezza buona lì davanti? Controllo da poco prima di sondare: di corsa si passa di qui spesso
  davanti(dx, dz, D) {
    const h = this.h, r = D / 2 + 0.2, x = h.x + dx * r, z = h.z + dz * r; for (const c of this.w.nearColliders(x, z, r, [], true)) {
      let e; if (c.seg) { if (c.h === undefined || (c.w && c.w.dead) || distSeg(c, x, z) > r + 0.2) continue; e = cimaSeg(c, suSeg(c, x, z)) - h.y; } else if (c.o) e = c.y0 + c.o[4] - h.y; else if (c.r && c.y1 !== undefined) e = c.y1 + (c.par || 0) - h.y; else continue;
      if (e > PK.MIN - 0.1 && e < PK.BASSO + 0.3) return true;
    }
    return false;
  }
  // di là c'è un salto? Di slancio si finisce qualche metro oltre l'ostacolo: un parapetto sul vuoto non si scavalca da soli
  vuoto(M) { const y = this.h.y - PK.VUOTO; if (M.yL < y) return true; for (let f = M.fL + 0.5; f < M.fL + 3.1; f += 0.5) { const g = this.w.surfaceAt(M.px + M.nx * f, M.pz + M.nz * f, y + PK.VUOTO + 0.6); if (g < y || g < -0.6) return true; } return false; }
  scegli(M, v, auto, aria = false) {
    const e = M.e; if (!(e <= PK.ALTO) || (!aria && e < PK.MIN - 0.08)) return false; if (M.mobile && M.q && M.q.y === undefined) return false;
    if (M.oltre && M.T > PK.SOTTILE && (v < 3 || e > PK.BASSO + 0.03)) M.oltre = false;
    if (M.oltre && e <= PK.BASSO + 0.03 && (!aria || e < 0.9)) { this.volteggio(M, v, aria); return true; }
    if (auto) return false;
    if (M.oltre && !(M.su && M.T > 0.6)) { this.sali(M, v, false, aria); return true; }
    if (!M.su) return false;
    if (e <= PK.BASSO + 0.03) this.monta(M, v, aria); else this.sali(M, v, true, aria); return true;
  }
  // ---- inizio di una mossa: si passa al sistema del bordo (f verso l'ostacolo, Y dalla cima, s a sinistra)
  inizia(k, M, D) {
    const h = this.h; this.on = true; this.k = k; this.M = M; this.t = 0; this.D = D; this.ev = 0; this.a0 = h.a; this.a1 = Math.atan2(M.nx, M.nz); let da = this.a1 - this.a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; this.da = da;
    this.r0 = h.y - M.top; this.f0 = -M.s0; const lx = h.x - M.ox, lz = h.z - M.oz; this.sl = lx * M.nz - lz * M.nx; this.f0 += lx * M.nx + lz * M.nz; this.x0 = h.x; this.z0 = h.z;
    h.ground = false; h.vy = 0; h.airT = 0; h.clip = this.clipFn; this.primo = 0; this.vy1 = undefined; h.strafe = 0; h.guard = 0; this.u = 0; h.mani = h.feet = null; this.cap = -1; h.capriola = -1;
    if (k !== 'appeso') this.D = Math.max(D, Math.min(0.85, 3.4 * Math.abs(this.sl) / Math.max(4, Math.hypot(h.vx, h.vz))));   // preso di sbieco vicino a uno spigolo: il tempo di spostarsi di lato senza schizzare
    const c = h.tired ? 0.5 : 1; h.stamina = Math.max(0, h.stamina - { volteggio: 0.015, monta: 0.02, sali: 0.05, appeso: 0.02, su: 0.05 }[k] * c); h.rest = 0.4; if (h.tired) this.D *= 1.2;
    h.events.push({ t: 'pk', k, s: 'via' });
  }
  // da quando a quando, fra u0 e u1, il braccio sd arriva al punto (f, Y, s) del bordo: la mano ci sta solo in quel tratto
  tocca(sd, f, Y, s, u0, u1) {
    let a = -1, b = -1, m = 1e9, um = u0; for (let u = u0; u <= u1 + 1e-6; u += 0.01) {
      const P = curva(this.P, u), k = curva(this.K, u), l = k[0], up = SPALLA * Math.cos(l), z = Math.sin(k[2]), c = Math.cos(k[2]), d = Math.hypot(P[0] + SPALLA * Math.sin(l) - f, P[1] + 0.02 + up * c + sd * 0.17 * z - Y, P[2] + sd * 0.17 * c - up * z - s); if (d < m) { m = d; um = u; }
      if (d < BRACCIO) { if (a < 0) a = u; b = u; } else if (a >= 0) break;
    }
    return a < 0 ? [um, um] : [a, b];
  }
  // tempi del volteggio (gt63): la gravità è quella vera. ts spinta coi piedi a terra, tu salita del bacino fino a passare appena sopra il
  // bordo, so sospensione sulla mano, td discesa fino a toccare di là; apx e yl quote del bacino dalla cima
  tempi(M, v, aria) {
    const g = this.h.y - M.top, y0 = g + 0.95, k = clamp((v - 1.5) / 4, 0, 1), apx = Math.max(lerp(0.3, 0.24, k), g + (aria ? 0.98 : 1.06)), giu = M.yL - M.top, cade = giu < -1.45 - (aria ? 0 : 0.1);
    const ts = aria ? 0.03 : lerp(0.17, 0.1, k), tu = Math.max(0.1, Math.sqrt(2 * Math.max(0, apx - y0 - (aria ? 0 : 0.07)) / GR)), so = lerp(0.11, 0.1, k) + Math.max(0, M.T - 0.4) * 0.1, yl = cade ? apx - 0.4 : giu + 0.9, td = Math.sqrt(2 * Math.max(0.12, apx - yl) / GR);
    return { g, y0, k, apx, giu, cade, ts, tu, so, yl, td, D: ts + tu + so + td };
  }
  // da quanto lontano si stacca di corsa perché il punto più alto cada sull'ostacolo
  stacco(M, v) { const q = this.tempi(M, v, false); return Math.min(3, v * 0.94 * (q.ts + q.tu + q.so * 0.5) - M.T * 0.5); }
  volteggio(M, v, aria) {
    const e = M.e, d0 = Math.max(0.2, M.s0), q0 = this.tempi(M, v, aria); let fL = M.fL; const lungo = M.T + 0.42 + v * 0.15;   // si atterra più in là, secondo la velocità, se c'è posto alla stessa quota
    for (let f = lungo; f > M.fL + 0.08; f -= 0.12) { const x = M.px + M.nx * f, z = M.pz + M.nz * f, t = this.colonna(x, z, M.y); if (t < M.top + 0.1 && Math.abs(t - M.yL) < 0.35 && (!this.q || this.stabile(this.q)) && this.posto(x, z, t, 0.03)) { fL = f; M.yL = t; break; } }
    const q1 = this.tempi(M, v, aria), { g, y0, apx, giu, cade, tu, td, yl } = q1, L = d0 + fL, extra = clamp(L / Math.max(v, 2) - q1.D, 0, 0.12), D = q1.D + extra; this.inizia('volteggio', M, D);   // chi parte da lontano resta su un po' di più
    const kD = this.D / D, ts = q1.ts * kD, ta = ts + tu * kD, tb0 = ta + (q1.so + extra) * kD, DD = this.D, U = (t) => clamp(t / DD, 0, 1), vm = L / DD, v0 = clamp(v, 0, vm * 1.9), v1 = clamp(v, Math.min(2.2, vm * 1.6), vm * 1.35), m = this.lato = this.piede(ts, v), T = M.T, c = Math.min(T / 2, 0.16), gL = cade ? apx - 0.4 - 0.95 : giu;
    this.cade = cade; this.vf = Math.min(Math.max(v1, 2.2), Math.max(v, 2.2)); this.vy1 = -GR * td; this.fL = fL; this.yF = M.yL;
    const F = (t) => { const u = clamp(t / DD, 0, 1), a = u * u, b = a * u; return -d0 + (3 * a - 2 * b) * L + ((b - 2 * a + u) * v0 + (b - a) * v1) * DD; }, quando = (f) => { let a = 0, b = DD; for (let i = 0; i < 18; i++) { const x = (a + b) / 2; if (F(x) < f) a = x; else b = x; } return a; };
    // bacino: spinta, parabola che sale, appoggio sulla mano, parabola che scende
    const ys = y0 + (aria ? 0 : 0.05), Yb = (t) => (t <= ts ? lerp(y0, ys, ss(0, ts, t)) - (aria ? 0 : 0.05 * Math.sin(Math.PI * Math.min(1, t / ts))) : t < ta ? apx - (apx - ys) * ((ta - t) / (ta - ts)) ** 2 : t < tb0 ? apx + 0.012 * Math.sin((t - ta) / (tb0 - ta) * Math.PI) : apx - (apx - yl) * ((t - tb0) / (DD - tb0)) ** 2);
    this.P = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * DD; this.P.push([i / 16, F(t), Yb(t), -m * 0.07 * ss(ts, ta, t) * (1 - ss(tb0, DD, t))]); }
    this.G = [[0, g], [U(ta), g], [U(lerp(tb0, DD, 0.85)), gL], [1, gL]];
    const um = U((ta + tb0) / 2);
    const gi = clamp((0.95 - e) * 0.8, 0, 0.32); this.K = [[0, 0.16, 0, 0, 0, 0], [U(ts), 0.34 + gi * 0.6, 0.04, -m * 0.08, 0, 0.05], [U(ta), 0.56 + gi, 0.12, -m * 0.46, -0.34, 0.1], [U(tb0), 0.5 + gi * 0.7, 0.1, -m * 0.44, -0.32, 0], [U(lerp(tb0, DD, 0.6)), 0.24, 0.02, -m * 0.14, -0.14, 0], [1, 0.16, 0.02, 0, -0.04, 0]];
    // gambe: quella esterna (lato opposto alla mano) va prima e cerca il terreno lontano; l'altra spinge, la segue raccolta e fa il passo dopo
    const q = Math.min(0.2, 0.12 + e * 0.05), t1 = Math.max(ts + 0.06, quando(-0.55)), t2 = Math.max(t1 + 0.09, quando(T * 0.5 + 0.02)), t3 = lerp(Math.max(t2, tb0), DD, 0.55), s1 = Math.max(ts + 0.12, quando(0.02)), s2 = Math.max(s1 + 0.09, quando(T + 0.12)), pf = F(ts) - 0.28, P1 = (t) => Yb(t);
    const via = [[0, Math.min(-d0 - 0.12, pf + 0.1), g + 0.22, -m * 0.1], [U(ts), Math.min(F(ts) + 0.2, Math.max(-0.35, -d0 - 0.05)), Math.max(g + 0.42, -0.4), -m * 0.2], [U(t1), -0.12, q, -m * 0.48], [U(t2), T + 0.24, q + 0.02, -m * 0.5], [U(t3), lerp(T + 0.5, fL + 0.3, 0.62), Math.max(gL + 0.16, P1(t3) - 0.8), -m * 0.24], [1, fL + 0.24, gL + 0.09, -m * 0.1]];
    const segue = [[0, Math.max(pf, -d0 - 0.2), g + 0.09, m * 0.1], [U(ts * 0.8), Math.max(pf, -d0 - 0.2), g + 0.1, m * 0.1], [U(lerp(ts, s1, 0.5)), Math.min(-0.36, F(lerp(ts, s1, 0.5)) - 0.36), Math.max(g + 0.5, -0.24), -m * 0.12], [U(s1), -0.12, q + 0.03, -m * 0.3], [U(s2), T + 0.1, q + 0.04, -m * 0.28], [U(lerp(s2, DD, 0.6)), lerp(T + 0.1, fL - 0.28, 0.55), Math.max(gL + 0.4, P1(lerp(s2, DD, 0.6)) - 0.62), -m * 0.04], [1, fL - 0.28, gL + 0.4, m * 0.1]];
    this.A = { [-m]: via, [m]: segue }; const [ha, hb0] = this.tocca(m, c, 0.03, m * 0.27, U(ts * 0.8), U(tb0 + 0.12)), hb = Math.max(ha, Math.min(hb0, U(quando(c + 0.42)))), rit = Math.min(0.97, hb + 0.13 / DD);   // la mano tocca quando ci arriva, regge il peso finché il bacino è passato e si stacca spingendo
    this.H = { [m]: [[0, -d0 + 0.35, y0 + 0.2, m * 0.3, 0], [Math.max(0.05, ha - 0.1 / DD), Math.min(-0.1, F(ha * DD) + 0.35), 0.25, m * 0.28, 0.6], [ha, c, 0.03, m * 0.27, 1], [hb, c, 0.03, m * 0.27, 1], [rit, F(rit * DD) - 0.1, Math.max(0.2, P1(rit * DD) - 0.02), m * 0.42, 0]] };
    this.B = { opp: -m, op: [[0, 0], [um, 0], [1, 0.55]], la: [[0, 0.3], [um * 0.8, -1.0], [U(tb0), -0.7], [1, -0.1]], az: [[0, 0.2], [um, 0.95], [U(tb0) * 0.6 + 0.4, 0.62], [1, 0.2]], lf: [[0, -0.8], [um, -0.6], [U(tb0) * 0.5 + 0.5, -1.15], [1, -1.5]] }; this.stile = 'piatta'; this.suoni = [[ha, 'mano'], [U(ts), 'fruscio'], [0.96, 'piede']]; this.primo = -m;
  }
  // che lato appoggia (la mano sta dalla parte della gamba che spinge): dal passo in corso, così lo stacco cade sul piede a terra
  piede(ts, v) { const f = this.h.ph / 6.2832 + v * ts / 2.9; if (v < 1.5) return -this.lato; return ((f + 0.15) % 1 + 1) % 1 < 0.5 ? -1 : 1; }
  // ostacolo spesso e basso: una mano, un piede sopra, su. I tempi (gt63) sono quelli di chi solleva davvero il suo peso: prima erano la metà
  monta(M, v, aria) {
    const d0 = Math.max(0.2, M.s0), su = M.su, D = (0.36 + 0.44 * clamp(M.e, 0.3, 1.2)) * lerp(1, 0.84, clamp((v - 1.5) / 4, 0, 1)); this.inizia('monta', M, D); const m = this.lato = -this.lato, g = this.r0, y0 = g + 0.95, gL = su.y - M.top; this.cade = false; this.fL = su.f; this.yF = su.y; this.vf = Math.min(v, 4.5) * 0.9; const F = (u) => lerp(-d0, su.f, u);
    this.P = [[0, -d0, y0 - 0.04, 0], [0.18, F(0.24), y0 - 0.02, 0], [0.45, F(0.56), Math.max(0.42, y0 * 0.6 + 0.3), 0], [0.75, F(0.84), gL + 0.82, 0], [1, su.f, gL + 0.93, 0]]; this.G = [[0, g], [0.35, g], [0.75, gL], [1, gL]];
    const av = 0.26 * clamp((v - 2) / 3, 0, 1);   // di corsa l'altro piede fa già il passo dopo
    this.K = [[0, 0.12, 0, 0, 0, 0], [0.3, 0.6, 0.1, -m * 0.08, -0.25, 0], [0.52, 0.62, 0.1, -m * 0.06, -0.3, 0], [0.8, 0.28, 0, 0, -0.1, 0], [1, 0.05, 0, 0, 0, 0]];
    this.A = { [-m]: [[0, -d0 - 0.05, g + 0.1, -m * 0.1], [0.2, -d0 + 0.08, g + 0.38, -m * 0.17], [0.36, Math.max(-0.24, -d0 + 0.1), Math.max(g + 0.55, -0.04), -m * 0.34], [0.44, 0.02, 0.17, -m * 0.26], [0.52, su.f - 0.06, gL + 0.1, -m * 0.14], [1, su.f - 0.04, gL + 0.09, -m * 0.1]], [m]: [[0, -d0 + 0.08, g + 0.09, m * 0.1], [0.36, -d0 + 0.16, g + 0.12, m * 0.1], [0.56, -0.3, Math.max(-0.3, g + 0.3), m * 0.14], [0.72, -0.1, 0.24, m * 0.16], [0.9, su.f + 0.1 + av * 0.6, gL + 0.1 + av * 0.3, m * 0.1], [1, su.f + 0.1 + av, gL + 0.09, m * 0.1]] }; if (v > 3) this.primo = m;
    const [ta, tb] = this.tocca(m, 0.1, 0.03, m * 0.3, 0.16, 0.6), via = Math.min(0.92, tb + 0.12 / D);
    this.H = { [m]: [[0, -d0 + 0.3, y0 + 0.1, m * 0.3, 0], [Math.max(0.08, ta - 0.1), -0.05, 0.16, m * 0.3, 0.7], [ta, 0.1, 0.03, m * 0.3, 1], [tb, 0.1, 0.03, m * 0.3, 1], [via, F(via) - 0.05, gL + 0.85, m * 0.4, 0]] };
    this.B = { la: [[0, 0.2], [0.35, -1.0], [0.7, 0.3], [1, 0]], az: [[0, 0.15], [0.5, 0.4], [1, 0.1]], lf: [[0, -0.6], [0.5, -0.9], [1, -0.3]] }; this.stile = 'piatta'; this.suoni = [[ta, 'mano'], [0.52, 'piede'], [0.92, 'piede']];
  }
  // due mani sul bordo, su di braccia, una gamba sopra; poi in piedi (sopra) o giù dall'altra parte. Parte da terra, dall'aria o da appesi
  sali(M, v, sopra, aria, app = false) {
    const h = this.h, d0 = app ? 0.3 : Math.max(0.2, M.s0), g0 = h.y - M.top, y0 = g0 + 0.95, alza = Math.max(0, 0.14 - y0), TA = clamp(0.24 + 0.27 * alza + (d0 - 0.35) * 0.08 + (app ? 0.16 : 0), 0.32, 0.86), TB = sopra ? 0.62 : 0.56, D = TA + TB; this.inizia(app ? 'su' : 'sali', M, D);
    const a = TA / D, b = (x) => a + (1 - a) * x, g = this.r0, m = this.lato = -this.lato, T = Math.max(0.1, M.T); let gL, fL;
    if (sopra) { fL = M.su.f; gL = M.su.y - M.top; this.yF = M.su.y; this.cade = false; this.vf = Math.min(v * 0.5, 2.4); }
    else { fL = M.fL; gL = M.yL - M.top; this.yF = M.yL; this.cade = gL < -0.95; if (this.cade) gL = -0.72; this.vf = clamp(v * 0.45, 2.2, 3.4); } this.fL = fL;
    const pa = -0.32, tm = a * (app ? 0.02 : clamp(0.42 - alza * 0.12, 0.2, 0.45));   // tm: le mani sono al bordo
    this.P = [[0, -d0, y0, 0]]; if (!app && !aria) this.P.push([a * 0.18, lerp(-d0, pa - 0.06, 0.3), y0 - 0.09, 0]);
    this.P.push([a * 0.55, pa - 0.05, lerp(y0, 0.1, 0.5), 0], [a, pa + 0.02, 0.16, 0]);
    this.G = [[0, g], [a, Math.max(g, -0.79)]]; const fm = sopra ? fL * 0.55 : Math.min(T * 0.5, 0.22);
    if (sopra) { this.P.push([b(0.35), -0.12, 0.36, m * 0.05], [b(0.68), fL * 0.72, gL + 0.6, m * 0.03], [1, fL, gL + 0.93, 0]); this.G.push([b(0.75), gL], [1, gL]); }
    else { this.P.push([b(0.36), -0.1, 0.36, m * 0.06], [b(0.66), T * 0.5 + 0.08, 0.4, m * 0.08], [1, fL, gL + 0.9, 0]); this.G.push([b(0.6), Math.max(gL, -0.62)], [1, gL]); }
    this.K = [[0, app ? -0.02 : 0.1, 0, 0, app ? -0.35 : -0.2, 0], [a * 0.5, 0.06, 0, 0, -0.45, 0], [a, 0.42, 0.18, 0, -0.35, 0], [b(0.35), 0.72, 0.25, -m * 0.16, -0.5, 0], [b(0.7), sopra ? 0.6 : 0.5, 0.15, sopra ? 0 : -m * 0.2, -0.3, 0], [1, sopra ? 0.05 : 0.16, 0, 0, 0, 0]];
    // gambe distese contro il muro, un piede che spinge; poi quella esterna (-m) sale di lato, poggia sul bordo, e l'altra la segue
    const L = 0.86, py = (u) => curva(this.P, u)[1], giuP = (u, f, s) => [u, f, Math.max(g + 0.09, py(u) - L), s];
    const su1 = sopra ? [[b(0.3), -0.2, -0.04, -m * 0.5], [b(0.46), 0.12, 0.13, -m * 0.36], [b(0.6), fL * 0.75, gL + 0.1, -m * 0.16], [1, fL - 0.05, gL + 0.09, -m * 0.1]] : [[b(0.3), -0.18, -0.02, -m * 0.5], [b(0.46), fm, 0.12, -m * 0.4], [b(0.66), T + 0.16, 0.02, -m * 0.3], [b(0.84), T + 0.3, -0.35, -m * 0.16], [1, fL + 0.08, gL + 0.1, -m * 0.12]];
    const su2 = sopra ? [giuP(b(0.35), -0.38, m * 0.1), [b(0.56), -0.24, -0.2, m * 0.16], [b(0.72), -0.05, 0.22, m * 0.18], [b(0.9), fL + 0.1, gL + 0.11, m * 0.11], [1, fL + 0.1, gL + 0.09, m * 0.1]] : [giuP(b(0.35), -0.38, m * 0.08), [b(0.56), -0.22, -0.15, -m * 0.05], [b(0.7), -0.06, 0.2, -m * 0.12], [b(0.84), T + 0.12, 0.16, 0], [1, fL - 0.12, gL + 0.2, m * 0.1]];
    const da = (sd) => (app || aria ? [giuP(0, app ? -0.38 : -d0 + 0.05, sd * 0.1)] : [[0, -d0 + (sd === m ? 0.08 : -0.12), g + 0.09, sd * 0.1], [a * 0.2, -d0 + (sd === m ? 0.12 : 0), g + 0.1, sd * 0.11]]);
    this.A = { [-m]: [...da(-m), [a * 0.62, -0.2, Math.max(g + 0.12, py(a * 0.62) - 0.66), -m * 0.17], giuP(a, -0.4, -m * 0.12), ...su1], [m]: [...da(m), giuP(a * 0.62, -0.36, m * 0.11), [a, -0.22, Math.max(g + 0.12, py(a) - 0.7), m * 0.14], ...su2] };
    const hh = (sd, via) => {   // su ogni mano: arriva al bordo, tiene finché il braccio ci arriva, si stacca col corpo
      const [ta, tb] = app ? [tm, this.tocca(sd, 0.07, 0.035, sd * 0.25, a, b(via))[1]] : this.tocca(sd, 0.06, 0.035, sd * 0.25, tm, b(via)), rit = Math.min(0.97, tb + 0.13 / D), q = curva(this.P, rit);
      return [[0, app ? 0.02 : -d0 + 0.3, app ? 0.03 : Math.min(y0 + 0.75, 0), sd * 0.26, app ? 1 : 0.2], [ta, 0.05, 0.035, sd * 0.25, 1], [Math.max(ta + 0.02, tb), 0.07, 0.035, sd * 0.25, 1], [Math.max(ta + 0.08, rit), q[0] + 0.05, q[1] + 0.05, sd * 0.42, 0]]; };
    this.H = { [m]: hh(m, sopra ? 0.55 : 0.6), [-m]: hh(-m, sopra ? 0.36 : 0.4) }; this.presa = [[0, app ? 1 : 0.6], [a * 0.5, 0.7], [a, 0], [1, 0]];
    this.B = { la: [[0, -2.4], [a, -1], [b(0.75), -0.7], [1, sopra ? 0 : -0.5]], az: [[0, 0.1], [b(0.6), 0.5], [1, sopra ? 0.1 : 0.45]], lf: [[0, -0.5], [1, sopra ? -0.25 : -0.7]] }; this.stile = 'bordo'; this.suoni = [[tm, 'mano'], [a * 0.62, 'piede'], [b(0.3), 'fruscio'], [b(sopra ? 0.6 : 0.46), 'piede']];
  }
  appendi(M) {
    const h = this.h; const v = h.vy; this.inizia('appeso', M, 1e9); this.vh = v; this.yo = h.y; this.fo = this.f0; this.lt = 0; this.ph = 0; this.lm = 0; this.stile = 'bordo'; this.suoni = [[0, 'mano']]; this.att = 0; h.vx = h.vz = 0;
  }
  // ---- avanzamento
  passo(dt, inp) {
    const h = this.h, M = this.M; this.t += dt; h.jumpCD = 0.15; if (this.k === 'appeso') return this.appeso(dt, inp);
    const u = this.u = Math.min(1, this.t / this.D); for (; this.ev < this.suoni.length && u >= this.suoni[this.ev][0]; this.ev++) h.events.push({ t: 'pk', k: this.k, s: this.suoni[this.ev][1] });
    const x1 = h.x, y1 = h.y, z1 = h.z, P = curva(this.P, u), g = curva(this.G, u)[0], sl = this.sl * (1 - ss(0, 0.45, u)), r = Math.max(g, P[1] - 0.95); P[0] += (this.f0 - this.P[0][1]) * (1 - ss(0, 0.35, u));   // dal punto esatto in cui il corpo si trova, senza scatti
    this.al = ss(0, Math.min(0.3, 0.12 / this.D), u); h.a = this.a0 + this.da * this.al;
    this.metti(P[0], P[2] + sl, r); const gr = this.w.surfaceAt(h.x, h.z, h.y + 0.5); if (gr > h.y && gr < M.top + (P[0] < 0 || u < 0.35 ? -0.12 : 0.4)) h.y = Math.min(gr, Math.max(h.y, y1 + dt * 14, gr - 0.4)); else h.y = Math.max(h.y, y1 - dt * 10); this.pel = P;   // mai sotto una scarpata che sale prima del bordo, ma senza balzi
    const v = Math.hypot(h.x - x1, h.z - z1) / Math.max(dt, 1e-3); h.speed = Math.min(v, 9); h.vx = M.nx * this.vf; h.vz = M.nz * this.vf;
    if (u >= 1) this.fine();
  }
  metti(f, s, Y) { const M = this.M, h = this.h; h.x = M.px + M.nx * f + M.nz * s; h.z = M.pz + M.nz * f - M.nx * s; h.y = M.top + Y; }
  fine() {
    const h = this.h, M = this.M, cade = this.cade; this.on = false; this.k = ''; this.M = null; h.clip = null; h.mani = h.feet = null; h.a = this.a0 + this.da; this.cool = cade ? 0.25 : 0.06; this.ax = 1e9; h.vx = M.nx * this.vf; h.vz = M.nz * this.vf; h.airT = 0;
    if (cade) { h.ground = false; h.vy = this.vy1 ?? clamp((curva(this.P, 1)[1] - curva(this.P, 0.96)[1]) / (0.04 * this.D), -4, -0.8); } else if (h.y > this.yF + 0.3) { h.ground = false; h.vy = -0.5; }   // una scarpata l'ha tenuto più su: scende da sé
    else { h.ground = true; h.vy = 0; h.y = this.yF; this.aggiorna(0); const g = h.surf(h.x, h.z); if (g > h.y && g < h.y + 0.6) h.y = g; h.speed = this.vf; }   // più basso: ci scende il passo, senza scatti
    h.fase = this.primo; this.primo = 0; this.vy1 = undefined;
  }
  // interrotta (scoppio, spostamento, morte): il corpo torna alla fisica fuori dai muri
  stop() {
    this.pre = 0;
    if (!this.on) { this.cap = -1; this.h.capriola = -1; return; } const h = this.h, M = this.M, f = (h.x - M.px) * M.nx + (h.z - M.pz) * M.nz; this.on = false; this.k = ''; this.M = null; if (h.clip === this.clipFn) h.clip = null; h.mani = h.feet = null; this.cool = 0.4;
    if (M.su && f > 0.12 && h.y > M.top - 0.35) h.y = Math.max(h.y, M.top); else if (f > -0.45 && (f < M.T * 0.5 || M.T < 0)) this.indietro(M); this.ax = 1e9;
  }
  indietro(M) { const h = this.h, f = -0.45; h.x = M.px + M.nx * f; h.z = M.pz + M.nz * f; }
  // ---- appeso al bordo
  appeso(dt, inp) {
    const h = this.h, M = this.M, L = Math.hypot(inp.mx, inp.mz), av = L > 0.3 ? (inp.mx * M.nx + inp.mz * M.nz) : 0, la = L > 0.3 ? inp.mx * M.nz - inp.mz * M.nx : 0; this.lt += dt; if (this.ev === 0) { this.ev = 1; h.events.push({ t: 'pk', k: 'appeso', s: 'mano' }); }
    if (M.mobile && !h.boxes.includes(M.q)) { const b = h.boxes.find((q) => Math.hypot(q.x - M.q.x, q.z - M.q.z) < 0.4 && Math.abs(q.yaw - M.q.yaw) < 0.05); if (!b) return this.lascia(0.5); }   // il veicolo si è mosso
    if ((h.rest = 0.3, h.stamina -= dt / 40) <= 0) { h.stamina = 0; h.tired = true; h.events.push({ t: 'tired' }); return this.lascia(0.4); }
    this.al = ss(0, 0.12, this.t); h.a = this.a0 + this.da * this.al; const k = ss(0, 0.2, this.t), sw = Math.exp(-3.2 * this.t) * Math.sin(this.t * 9) * clamp(-this.vh * 0.012 + 0.04, 0, 0.12); this.sw = sw;
    // di lato lungo il bordo, finché il bordo continua e lo spazio è libero
    this.lm += ((Math.abs(la) > 0.45 && Math.abs(la) > Math.abs(av) && this.t > 0.25 ? Math.sign(la) : 0) - this.lm) * Math.min(1, dt * 10);
    if (Math.abs(this.lm) > 0.1) { const d = Math.sign(this.lm) * 0.75 * Math.abs(this.lm) * dt, y = this.bordo(Math.sign(this.lm) * 0.34 + d); if (y !== null) { M.px += M.nz * d; M.pz -= M.nx * d; M.ox += M.nz * d; M.oz -= M.nx * d; M.top += (y - M.top) * Math.min(1, dt * 6); const p = this.ph; this.ph += Math.abs(d) / 0.34; if (Math.floor(p) !== Math.floor(this.ph)) h.events.push({ t: 'pk', k: 'appeso', s: 'mano' }); this.mosso = true; } else this.lm = 0; }
    this.metti(lerp(this.fo, -0.3, k), this.sl * (1 - k), lerp(this.yo - M.top, -PK.APPESO, ss(0, 0.24, this.t)) - Math.max(0, sw) * 0.3); h.speed = 0; h.vx = h.vz = 0;
    if (av < -0.5 && this.t > 0.18) return this.lascia(0.45);
    if ((inp.jump && this.t > 0.1) || (av > 0.6 && this.t > 0.42)) this.tiraSu(inp);
  }
  // il bordo c'è ancora d metri più a sinistra? la sua quota, o null
  bordo(d) {
    const M = this.M, h = this.h, y = M.top - 1.5, x = M.px + M.nz * d, z = M.pz - M.nx * d; this.hint = M.top - 1.2; this.raccogli(x, z, 1); let t = -INF; for (const f of [0.02, 0.07, 0.12]) t = Math.max(t, this.colonna(x + M.nx * f, z + M.nz * f, y)); if (!(Math.abs(t - M.top) < 0.2)) return null;
    for (const f of [-0.15, -0.4]) if (this.colonna(x + M.nx * f, z + M.nz * f, y) > M.top - PK.APPESO - 0.03) return null; return t;
  }
  tiraSu() {
    const h = this.h, M0 = this.M, y = M0.top - 1.5; const x = h.x, z = h.z; h.x = M0.px - M0.nx * 0.4; h.z = M0.pz - M0.nz * 0.4; const M = this.sonda(M0.nx, M0.nz, 0.8, y, false); h.x = x; h.z = z;
    if (!M || Math.abs(M.top - M0.top) > 0.3 || !(M.oltre || M.su)) { this.att = 1; return false; } M.y = h.y; M.e = M.top - h.y; this.on = false; this.sali(M, 0, !!M.su && !(M.oltre && M.T < 0.6), true, true); return true;
  }
  lascia(cd) { const h = this.h, M = this.M; this.on = false; this.k = ''; this.M = null; h.clip = null; h.mani = h.feet = null; this.cool = cd; h.ground = false; h.vy = 0; h.airT = 0.05; h.vx = -M.nx * 1.1; h.vz = -M.nz * 1.1; this.ax = 1e9; h.events.push({ t: 'pk', k: 'appeso', s: 'fruscio' }); }
  // dopo il passo del Walker: come si atterra
  atterra(v, inp) {
    const h = this.h; if (!this.attivo || v > PK.DURO || v < 4.6 || h.down > 0 || h.swim) return; const L = Math.hypot(inp.mx || 0, inp.mz || 0), s = Math.hypot(h.vx, h.vz);
    h.molle = clamp((v - 3.6) / 4, 0.3, 1);
    if (v >= PK.ROTOLA && L > 0.4 && s > 3.2) { this.cede = PK.CEDE; this.cx = inp.mx / L; this.cz = inp.mz / L; h.vx = this.cx * Math.max(s, 4); h.vz = this.cz * Math.max(s, 4); }
  }

  // ---------------------------------------------------------------- posa: dal sistema del bordo alle articolazioni (ramo clip di js/foot.js)
  // punto del bordo (f, Y, s) nello spazio dell'eroe
  loc(f, Y, s) { const M = this.M, h = this.h, x = M.px + M.nx * f + M.nz * s - h.x, z = M.pz + M.nz * f - M.nx * s - h.z, sn = Math.sin(h.a), c = Math.cos(h.a); return [x * c - z * sn, M.top + Y - h.y, x * sn + z * c]; }
  dir(f, Y, s) { const M = this.M, h = this.h, x = M.nx * f + M.nz * s, z = M.nz * f - M.nx * s, sn = Math.sin(h.a), c = Math.cos(h.a), l = Math.hypot(f, Y, s) || 1; return [(x * c - z * sn) / l, Y / l, (x * sn + z * c) / l]; }
  posa(w, dt) {
    const h = this.h, T = { lean: 0, cu: 0, hz: 0, hy: 0.95, head: 0, chestZ: 0, la: 0, ra: 0, lf: -0.3, rf: -0.3, az: 0.1, lz: -0.1, rz: 0.1, ll: 0, rl: 0, lk: 0.05, rk: 0.05, llz: 0, rlz: 0, r: 90 }; if (!this.M) return T;
    const mani = h.mani = {}, feet = h.feet = { w: 1, polo: 1 };
    if (this.k === 'appeso') return this.posaAppeso(T, mani, feet, dt);
    const u = this.u, K = curva(this.K, u), P = this.pel || curva(this.P, u); T.lean = K[0]; T.cu = K[1]; T.hz = K[2]; T.head = K[3]; T.hy = clamp(this.M.top + P[1] - h.y, 0.2, 1.1);
    const B = this.B, la = curva(B.la, u)[0], az = curva(B.az, u)[0], lf = curva(B.lf, u)[0], pz = this.presa ? curva(this.presa, u)[0] : 0; T.la = T.ra = la - T.lean * 0.5; T.az = az; T.lz = -az; T.rz = az; T.lf = T.rf = lf; if (B.op) { const k = curva(B.op, u)[0] * -B.opp; T.la += k; T.ra -= k; } const sl = this.sl * (1 - ss(0, 0.45, u));
    for (const sd of [-1, 1]) { const q = curva(this.A[sd], u), p = this.loc(q[0], q[1], q[2] + sl); feet[sd] = p; legTo(T, sd, p); }
    for (const sd of [-1, 1]) { const q = this.H[sd] && curva(this.H[sd], u); if (!q || q[3] < 0.01) continue; this.mano(T, mani, sd, [q[0], q[1], q[2] + sl], clamp(q[3], 0, 1), pz); }
    h.presa = pz * 0.6; return T;
  }
  // mano sul bordo: pz 0 palmo piatto sopra, 1 dita agganciate da sotto
  mano(T, mani, sd, q, k, pz) {
    const p = this.loc(q[0] - 0.035 * pz, q[1] - 0.045 * pz, q[2]), t = { ...T }; handTo(t, sd, this.loc(q[0], q[1] + 0.02 - 0.03 * pz, q[2])); const [a, z, f] = sd < 0 ? ['la', 'lz', 'lf'] : ['ra', 'rz', 'rf']; T[a] = lerp(T[a], t[a], k); T[z] = lerp(T[z], t[z], k); T[f] = lerp(T[f], t[f], k);
    mani[sd] = { p, k, F: this.dir(lerp(1, 0.35, pz), pz, sd * 0.25 * (1 - pz)), N: this.dir(lerp(0, 1, pz), lerp(-1, -0.25, pz), 0) };
  }
  posaAppeso(T, mani, feet, dt) {
    const h = this.h, t = this.t, k = ss(0, 0.16, t), sw = this.sw || 0, br = Math.sin(t * 2.1) * 0.012, lm = this.lm, c = this.ph % 1, pari = Math.floor(this.ph) % 2 ? 1 : -1; T.lean = -0.03 + sw * 2; T.cu = 0.05; T.head = -0.38 + br; T.hy = 0.95 - Math.abs(br); T.hz = lm * 0.08;
    T.la = T.ra = -2.9; T.lf = T.rf = -0.25; T.az = 0.12;
    for (const sd of [-1, 1]) {
      const muove = Math.abs(lm) > 0.15 && (sd === pari * Math.sign(lm)); const su = muove ? Math.sin(c * Math.PI) : 0, dx = Math.abs(lm) > 0.15 ? Math.sign(lm) * (muove ? c - 0.5 : 0.5 - c) * 0.3 : 0;
      this.mano(T, mani, sd, [0.03 - 0.06 * su, 0.03 + 0.07 * su, sd * 0.25 + dx], k * (1 - 0.0 * su), 1);
      const q = this.loc(-0.36 - sw * 0.8 - (sd > 0 ? 0.06 : 0), -PK.APPESO + (sd > 0 ? 0.13 : 0.08) + 0.02 * Math.sin(t * 1.3 + sd) + 0.08 * su, sd * 0.11 + dx * 0.5); feet[sd] = q; legTo(T, sd, q);
    }
    h.presa = 0.75; return T;
  }
}
let X_ = 0, Z_ = 0; const SPALLA = 0.45, BRACCIO = 0.62;   // spalla sopra il bacino, spalla-palmo a braccio teso
const q2 = (q) => !q || q.r || q.yaw !== undefined || (q.b && q.b.car);
// curva morbida senza rimbalzi (cubica monotona) per le chiavi [[u, a, b, …], …]: tutti i canali al tempo u
function curva(K, u) {
  const n = K.length, m = K[0].length - 1, o = new Array(m); if (n < 2 || u <= K[0][0]) { for (let c = 0; c < m; c++) o[c] = K[0][c + 1]; return o; } if (u >= K[n - 1][0]) { for (let c = 0; c < m; c++) o[c] = K[n - 1][c + 1]; return o; }
  let i = 0; while (i < n - 2 && u >= K[i + 1][0]) i++; const A = K[i], B = K[i + 1], w = B[0] - A[0] || 1e-6, t = (u - A[0]) / w, t2 = t * t, t3 = t2 * t;
  for (let c = 1; c <= m; c++) {
    const d = (B[c] - A[c]) / w, tg = (j) => { if (j <= 0 || j >= n - 1) return d; const a = (K[j][c] - K[j - 1][c]) / (K[j][0] - K[j - 1][0] || 1e-6), b = (K[j + 1][c] - K[j][c]) / (K[j + 1][0] - K[j][0] || 1e-6); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    o[c - 1] = (2 * t3 - 3 * t2 + 1) * A[c] + (t3 - 2 * t2 + t) * w * tg(i) + (3 * t2 - 2 * t3) * B[c] + (t3 - t2) * w * tg(i + 1);
  }
  return o;
}
