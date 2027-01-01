// Dove il veicolo (js/telaio.js) tocca il mondo: terreno sotto le ruote, cordoli, muri, pali, gradini alti, altri veicoli. Sono metodi del Telaio, messi qui
// per tenerli insieme. Non usa three.js. Numeri e prove vere: ricerca/fisica/urti.md; le prove che li tengono d'occhio: tools/prova_urti.mjs.
//   · in pianta ogni veicolo è un quadrilatero (la sua ombra a terra: se è coricato è l'ombra di chi è coricato). Contro muri e veicoli la spinta cresce con
//     l'area di lamiera entrata: dentro ci sono già la profondità e la larghezza, e uno spigolo è morbido da solo
//   · chi si tocca riceve una forza sola, nello stesso punto e nello stesso istante, uguale e contraria
//   · la lamiera rende pochissimo di quello che ha preso, e mai di più (C.W, C.R): nessun urto può dare velocità
//   · quello che si è schiacciato resta: la sagoma si accorcia (t.am, gli angoli) e si vede (t.perm, t.schiaccio)
import { PASSI, G, clamp, sst } from './telaio.js';
// rimbalzo: quanto rende la lamiera a velocità alta (misurato 0,14) · molle: quanto rende di più da piano (i paraurti veri fino a 0,9: qui poco, non si rimbalza)
// muro, lamiere: attrito contro un muro e fra due carrozzerie · terra: la scocca che striscia sull'asfalto · inciampo: quanto tiene un cordolo preso di
// traverso (1 come uno vero; con 0 non ci si ribalta mai sui cordoli) · raddrizza: quanto aiuta a non capovolgersi (0 niente, 1 molto)
// peso: le auto in sosta, quando le si urta. 0 come quelle vere (freno a mano dietro e prima marcia); fino a 0,5 si fermano anche le altre due ruote, come nelle auto col cambio automatico in P (se le si spinge a passo d'uomo cedono); e pesano
// di più: un quarto a 0,5, la metà a 1. Una finzione voluta: in un gioco la botta si sente meno e le auto sembrano leggere · gomme: la presa delle auto in sosta, la stessa di chi guida
export const REG_URTI = { rimbalzo: 0.14, molle: 0.3, muro: 0.2, lamiere: 0.45, terra: 0.46, inciampo: 1, raddrizza: 0, peso: 0.5, gomme: 1 };
// resistenza della lamiera: N per m² di pianta entrata, per chilo di veicolo. Davanti e dietro vanno divise per la larghezza. PELLE: N per metro toccato, per chilo, che servono subito
const PICCO = 0.055, DAV = 535, DIE = 450, LATO = 141, RUOTE = 1.5, PELLE = 14, PALO_D = 390, PALO_L = 300, DUE_D = 2200, DUE_L = 400, FONDO = 0.72;

// ---------------------------------------------------------------- forme in pianta. Vettori di appoggio: niente si crea durante la guida
const QX = new Float64Array(4), QZ = new Float64Array(4), A_ = { S: 0, x: 0, z: 0, nx: 0, nz: 0, w: 0 }, V_ = [0, 0, 0], ZERO = new Float64Array(8);
let SX = new Float64Array(512), SZ = new Float64Array(512), SL = new Uint8Array(512), TX = new Float64Array(512), TZ = new Float64Array(512), TL = new Uint8Array(512);
// le misure di fuori di un veicolo, riferite al baricentro: coppie mezza larghezza, quota e coppie avanti, quota
function misure(t) {
  const D = t.D, h = t.h, w = D.W / 2, v = D.H > 1.9; if (t.due) { const a = Math.min(w, 0.36); return { la: [0.1, 0.06 - h, 0.17, 0.5 - h, a, Math.min(0.98, D.H * 0.85) - h, 0.14, D.H - h], lu: [D.muso, 0.3 - h, 0.35, 0.98 - h, -0.3, D.H - h, -D.coda, 0.55 - h], y0: 0.1, cof: D.H * 0.8 }; }
  return { la: [w, D.y0 - h, w, D.H * 0.55 - h, w * (v ? 0.9 : 0.72), D.H - h], lu: [D.muso, D.y0 + 0.1 - h, D.muso, D.H * (v ? 0.5 : 0.45) - h, D.tetto[0], D.H - h, D.tetto[1], D.H - h, -D.coda, D.H * (v ? 0.9 : 0.55) - h, -D.coda, D.y0 + 0.1 - h], y0: D.y0, cof: D.H * (v ? 1 : 0.62) };
}
// l'ombra a terra: t.sg = [avanti x, z, f0, f1, l0, l1, quota più bassa, più alta (dal baricentro)]
export function sagoma(t) {
  const M = t.sm || (t.sm = misure(t)), g = t.sg || (t.sg = new Float64Array(8)), R = t.R, d = t.d; let fx = R[6], fz = R[8], l = Math.sqrt(fx * fx + fz * fz); if (l < 0.2) { const s = R[7] > 0 ? -1 : 1; fx = R[3] * s; fz = R[5] * s; l = Math.sqrt(fx * fx + fz * fz) || 1; } fx /= l; fz /= l;   // in verticale (impennata a 90 gradi) avanti è dove guarda la pancia
  const lx = fz, lz = -fx, ff = R[6] * fx + R[8] * fz, fu = R[3] * fx + R[5] * fz, ll = R[0] * lx + R[2] * lz, lu = R[3] * lx + R[5] * lz; let f0 = 1e9, f1 = -1e9, l0 = 1e9, l1 = -1e9, y0 = 1e9, y1 = -1e9;
  const A = M.la, B = M.lu; for (let i = 0; i < B.length; i += 2) { const f = (B[i] - d[2]) * ff + (B[i + 1] - d[1]) * fu; if (f < f0) f0 = f; if (f > f1) f1 = f; }
  for (let i = 0; i < A.length; i += 2) for (let s = -1; s < 2; s += 2) { const x = A[i], y = A[i + 1], a = (x * s - d[0]) * ll + (y - d[1]) * lu, b = (x * s - d[0]) * R[1] + (y - d[1]) * R[4]; if (a < l0) l0 = a; if (a > l1) l1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; }
  g[0] = fx; g[1] = fz; g[2] = f0; g[3] = f1; g[4] = l0; g[5] = l1; g[6] = y0; g[7] = y1; return g;
}
// i quattro angoli in pianta (davanti sinistra, davanti destra, dietro destra, dietro sinistra), già ammaccati di am (avanti, sinistra)
function angoli(t, am, X, Z) {
  const g = t.sg, fx = g[0], fz = g[1], x = t.p[0], z = t.p[2]; for (let i = 0; i < 4; i++) { const f = (i < 2 ? g[3] : g[2]) + am[i * 2], l = (i === 0 || i === 3 ? g[5] : g[4]) + am[i * 2 + 1]; X[i] = x + fx * f + fz * l; Z[i] = z + fz * f - fx * l; }
}
// quanto un punto sta dentro il quadrilatero Q (o B, l'altro veicolo): la distanza dal lato più vicino
const BX = new Float64Array(4), BZ = new Float64Array(4);
function dentro(x, z, altro) { const X = altro ? BX : QX, Z = altro ? BZ : QZ; let m = 1e9; for (let k = 0; k < 4; k++) { const j = (k + 1) & 3, ex = X[j] - X[k], ez = Z[j] - Z[k], d = Math.abs(ex * (z - Z[k]) - ez * (x - X[k])) / (Math.sqrt(ex * ex + ez * ez) || 1); if (d < m) m = d; } return m; }
// taglia la forma in SX SZ (n lati; SL: 1 se il lato è del muro) dentro il quadrilatero QX QZ. Mette in A_ area, centro, e da che parte spinge (nx, nz) su quanta larghezza (w).
// Ogni lato conta per quanto è dentro: due musi alla pari non si spingono di lato per un centimetro di scarto. fra: sono due veicoli, e contano i lati di tutti e due allo stesso modo
function taglia(n, fra) {
  for (let k = 0; k < 4; k++) {
    const ax = QX[k], az = QZ[k], j = (k + 1) & 3, ex = QX[j] - ax, ez = QZ[j] - az; let m = 0, px = SX[n - 1], pz = SZ[n - 1], pl = SL[n - 1], pd = ex * (pz - az) - ez * (px - ax);
    for (let i = 0; i < n; i++) { const x = SX[i], z = SZ[i], d = ex * (z - az) - ez * (x - ax); if (pd >= 0) { TX[m] = px; TZ[m] = pz; TL[m++] = pl; } if (pd >= 0 !== d >= 0) { const q = pd / (pd - d); TX[m] = px + (x - px) * q; TZ[m] = pz + (z - pz) * q; TL[m++] = d >= 0 ? pl : 0; } px = x; pz = z; pl = SL[i]; pd = d; }
    if (m < 3) return false; let t = SX; SX = TX; TX = t; t = SZ; SZ = TZ; TZ = t; t = SL; SL = TL; TL = t; n = m;
  }
  let S = 0, cx = 0, cz = 0, nx = 0, nz = 0, mx = 0, mz = 0; const ox = SX[0], oz = SZ[0]; for (let i = 0; i < n; i++) { const j = i + 1 < n ? i + 1 : 0, ax = SX[i] - ox, az = SZ[i] - oz, bx = SX[j] - ox, bz = SZ[j] - oz, c = ax * bz - az * bx; S += c; cx += c * (ax + bx); cz += c * (az + bz); const ex = bx - ax, ez = bz - az; if (SL[i]) { nx += ez; nz -= ex; const k = dentro(ox + ax + ex / 2, oz + az + ez / 2); mx += ez * k; mz -= ex * k; } else if (fra) { const k = dentro(ox + ax + ex / 2, oz + az + ez / 2, true); mx -= ez * k; mz += ex * k; } }
  if (Math.abs(S) < 1e-9) return false; A_.x = ox + cx / (3 * S); A_.z = oz + cz / (3 * S); const s = S > 0 ? 1 : -1; S *= s / 2; const l = Math.sqrt(mx * mx + mz * mz); if (l < 1e-9) return false; mx /= l; mz /= l; const w = nx * mx + nz * mz; A_.S = S; A_.w = w; if (w < 0.01) return false; A_.nx = mx * s; A_.nz = mz * s; return true;
}
// metti la forma r (x, z, x, z...) nel tavolo da taglio
function forma(r) { const n = r.length / 2; if (n * 2 + 16 > SX.length) { const k = n * 4 + 64; SX = new Float64Array(k); SZ = new Float64Array(k); SL = new Uint8Array(k); TX = new Float64Array(k); TZ = new Float64Array(k); TL = new Uint8Array(k); } for (let i = 0; i < n; i++) { SX[i] = r[i * 2]; SZ[i] = r[i * 2 + 1]; SL[i] = 1; } return n; }

// ---------------------------------------------------------------- un contatto che dura. S area (o profondità) massima, F la forza lì, W e R lavoro preso e reso
const SCARTI = []; const nuovoC = (c) => { const C = SCARTI.pop() || { ia: new Float64Array(8), ib: new Float64Array(8) }; C.c = c; C.S = C.F = C.W = C.R = C.S0 = C.x = C.vn = 0; C.e2 = -1; C.i = -1; C.tipo = 0; C.nx = C.nz = 0; C.n = C.z = 0; C.lato = -1; return C; };
export const lasciaC = (C) => { C.c = null; SCARTI.push(C); };
export const contatto = nuovoC;
const vel = (t, X, Y, Z) => { const a = X - t.p[0], b = Y - t.p[1], c = Z - t.p[2], o = t.om, v = t.v; V_[0] = v[0] + o[1] * c - o[2] * b; V_[1] = v[1] + o[2] * a - o[0] * c; V_[2] = v[2] + o[0] * b - o[1] * a; };
const dai = (t, x, y, z, X, Y, Z) => { const e = t.eF, a = X - t.p[0], b = Y - t.p[1], c = Z - t.p[2]; e[0] += x; e[1] += y; e[2] += z; e[3] += b * z - c * y; e[4] += c * x - a * z; e[5] += a * y - b * x; };
// quanto è dura la faccia che guarda contro (nx, nz), in N/m². Di fianco le porte cedono, all'altezza delle ruote no
const durezza = (t, nx, nz, X, Z) => { const g = t.sg, f = nx * g[0] + nz * g[1], c = f * f, l = (X - t.p[0]) * g[0] + (Z - t.p[2]) * g[1]; return t.m * (t.due ? DUE_D * c + DUE_L * (1 - c) : (f < 0 ? DAV : DIE) / t.D.W * c + LATO * (1 + RUOTE * clamp((l > 0 ? l / t.a : -l / t.b) * 2.5 - 1, 0, 1)) * (1 - c)); };
// a che altezza spinge: il paraurti (0,82 dell'altezza del baricentro, misurato), la fiancata poco sopra il baricentro; coricati, il baricentro
const quota = (t, nx, nz, X, Z) => { const g = t.sg, R = t.R, f = nx * g[0] + nz * g[1]; if (R[4] < 0.8) return t.p[1]; const a = X - t.p[0], c = Z - t.p[2]; return t.p[1] - t.h * (f * f * 0.25 - 0.07) - (a * R[3] + c * R[5]) / R[4]; };
// da che quota a che quota c'è carrozzeria, lì dove si tocca
const sotto = (t, X, Z) => { const R = t.R; return t.p[1] + (R[4] < 0.8 ? t.sg[6] : t.sm.y0 - t.h - ((X - t.p[0]) * R[3] + (Z - t.p[2]) * R[5]) / R[4]); };
const sopra = (t, X, Z) => { const R = t.R; if (R[4] < 0.8) return t.p[1] + t.sg[7]; const a = X - t.p[0], c = Z - t.p[2], f = a * t.sg[0] + c * t.sg[1]; return t.p[1] + (f < t.D.tetto[0] + 0.3 && f > t.D.tetto[1] - 0.3 || t.due ? t.D.H : t.sm.cof) - t.h - (a * R[3] + c * R[5]) / R[4]; };
// la spinta: su a lungo +n e, se c'è, su b al contrario. S quanto è entrato, w su che larghezza, B N per unità di S, pe forza che serve subito. In coppia le forze vanno in eF
function spinta(a, b, C, S, w, B, pe, mu, nx, ny, nz, X, Y, Z, h) {
  vel(a, X, Y, Z); let rx = V_[0], ry = V_[1], rz = V_[2]; if (b) { vel(b, X, Y, Z); rx -= V_[0]; ry -= V_[1]; rz -= V_[2]; } const vn = rx * nx + ry * ny + rz * nz, x = S / w, Q = REG_URTI; C.n = 0; C.z++;
  if (C.e2 < 0) { const e = Q.rimbalzo + (1 - Q.rimbalzo) * Q.molle * Math.exp(-0.76 * Math.max(0, -vn)); C.e2 = e * e; C.vn = -vn; C.S0 = Math.max(0, x - 0.01 + vn * h * 1.5) * w; } S -= C.S0; if (S <= 0) return 0;   // S0: chi nasce già dentro non viene sparato fuori
  let F; if (S >= C.S) { const s = S / w; C.S = S; F = C.F = B * S * (s > FONDO ? 1 + (s - FONDO) * 4 : 1) + pe * s / (s + 0.012); C.x = Math.max(C.x, s); } else F = C.F * Math.max(0, 1 - (C.S - S) / (C.S * C.e2));
  const L = F * vn * h; if (L < 0) C.W -= L; else if (C.R + L > C.e2 * C.W) F = 0; else C.R += L; if (!(F > 0)) return 0; C.z = 0;
  const m = b ? a.m * b.m / (a.m + b.m) : a.m, tx = rx - vn * nx, ty = ry - vn * ny, tz = rz - vn * nz, vt = Math.sqrt(tx * tx + ty * ty + tz * tz), f = Math.min(mu * F, vt * m * 90) / (vt || 1), Gx = nx * F - tx * f, Gy = ny * F - ty * f, Gz = nz * F - tz * f;
  if (b) { dai(a, Gx, Gy, Gz, X, Y, Z); dai(b, -Gx, -Gy, -Gz, X, Y, Z); segna(b, F * h, X, Y, Z, -nx, -nz, vt); } else a.forza(Gx, Gy, Gz, X, Y, Z); segna(a, F * h, X, Y, Z, nx, nz, vt); return F;
}
function segna(t, J, X, Y, Z, nx, nz, vt) { t.bF = (t.bF || 0) + J; t.fiancoA = (t.fiancoA || 0) + J * (nx * t.R[0] + nz * t.R[2]); if (J > (t.bM || 0)) { const b = t.bP || (t.bP = new Float64Array(6)); t.bM = J; b[0] = X; b[1] = Y; b[2] = Z; b[3] = nx; b[4] = nz; b[5] = vt; } if (vt > (t.strV || 0)) t.strV = vt; t.toc[0] = 1; }
// quello che si è schiacciato resta. (nx, nz) da che parte è stato spinto, x di quanto (m), w su che larghezza; ia: com'era quando il contatto è cominciato
function ammacca(t, ia, nx, nz, X, Z, x, w) {
  if (x < 0.004) return; const g = t.sg, am = t.am || (t.am = new Float64Array(8)), nf = nx * g[0] + nz * g[1], nl = nx * g[1] - nz * g[0], a = X - t.p[0], b = Z - t.p[2], cf = a * g[0] + b * g[1], cl = a * g[1] - b * g[0], s = -cf * nl + cl * nf; let mx = -1e9, k = 0; for (let i = 0; i < 4; i++) { const d = -((i < 2 ? g[3] : g[2]) * nf + (i === 0 || i === 3 ? g[5] : g[4]) * nl); if (d > mx) mx = d; }
  for (let i = 0; i < 4; i++) { const f = i < 2 ? g[3] : g[2], l = i === 0 || i === 3 ? g[5] : g[4]; if (-(f * nf + l * nl) > mx - x * 1.5 - 0.02 && Math.abs(-f * nl + l * nf - s) < 0.62 * w + 0.1) k |= 1 << i; } const sola = (k & (k - 1)) === 0, dav = nf * nf > 0.45;
  for (let i = 0; i < 4; i++) if (k >> i & 1) { const d = Math.min(0.95, ia[i * 2] * nf + ia[i * 2 + 1] * nl + x * (sola ? 1.8 : 1) * (dav ? 1 : 0.5)) - (am[i * 2] * nf + am[i * 2 + 1] * nl); if (d > 0) { am[i * 2] += nf * d; am[i * 2 + 1] += nl * d; } }
  const v = Math.min(1.2, x - 0.03); if (v <= 0) return; const q = t.schiaccio || (t.schiaccio = { a: 0, d: 0, s: 0, dx: 0 }), fa = dav ? (nf < 0 ? 'a' : 'd') : nl < 0 ? 's' : 'dx'; if (v > q[fa]) q[fa] = v;
  const P = t.P; let bi = -1, bd = 1e9; for (let i = 0; i < P.length && (t.due || i < 12); i++) { const o = P[i]; if (!t.due && (dav ? o.f !== (nf < 0 ? 1 : 2) : o.f !== 3 || o.x * nl > 0)) continue; const d = dav && !t.due ? Math.abs(o.x - cl) : Math.abs(o.z - cf) + (t.due ? Math.abs(o.x - cl) : 0); if (d < bd) { bd = d; bi = i; } } if (bi >= 0 && v > t.perm[bi]) t.perm[bi] = v;
}
const ammaccato = (t) => t.am || ZERO;
// rimesso a nuovo (Telaio.azzera rifà perm): via ammaccature e contatti di prima
export function pulito(t) { t.pm0 = t.perm; if (t.am) t.am.fill(0); t.schiaccio = { a: 0, d: 0, s: 0, dx: 0 }; if (t.cn) { for (const C of t.cn) lasciaC(C); t.cn.length = 0; } for (const r of t.ruote) { r.cor = null; r.salta = 0; r.ar = false; r.hP = 1e9; } for (const o of t.P) { o.g = undefined; o.mur = false; } t.bF = t.bS = t.bM = 0; }

// ---------------------------------------------------------------- due veicoli. C: il contatto fra i due, che Mondo tiene finché dura (js/telaio_mondo.js). Restituisce la forza
export function scontro(a, b, C, h) {
  if (!C.c) { C.c = a; C.ia.set(ammaccato(a)); C.ib.set(ammaccato(b)); }
  angoli(b, C.ib, BX, BZ); for (let i = 0; i < 4; i++) { SX[i] = BX[i]; SZ[i] = BZ[i]; } SL[0] = SL[1] = SL[2] = SL[3] = 1; angoli(a, C.ia, QX, QZ); if (!taglia(4, true)) return 0; const S = A_.S, w = A_.w, X = A_.x, Z = A_.z; let nx = A_.nx, nz = A_.nz, lo = Math.max(sotto(a, X, Z), sotto(b, X, Z)), hi = Math.min(sopra(a, X, Z), sopra(b, X, Z)); const dv = hi - lo; if (dv <= 0) return 0;
  const Q = REG_URTI; if (C.e2 < 0) C.tipo = dv < 0.4 && dv < S / w * 1.2 ? (a.p[1] > b.p[1] ? 1 : -1) : 0;   // uno sopra l'altro: si appoggia, non si spinge di lato
  if (C.tipo) { const m = C.tipo > 0 ? a.m : b.m; C.S0 = 0; return spinta(a, b, C, dv, 1, m * 260, 0, Q.lamiere, 0, C.tipo, 0, X, (lo + hi) / 2, Z, h); }
  const Ba = durezza(a, nx, nz, X, Z), Bb = durezza(b, -nx, -nz, X, Z), B = Ba * Bb / (Ba + Bb), x0 = C.x, F = spinta(a, b, C, S, w, B, PELLE * Math.min(a.m, b.m) * w, Q.lamiere, nx, 0, nz, X, clamp((quota(a, nx, nz, X, Z) + quota(b, -nx, -nz, X, Z)) / 2, lo + 0.03, Math.max(lo + 0.03, hi - 0.03)), Z, h);
  if (C.x > x0) { const q = Bb / (Ba + Bb); ammacca(a, C.ia, nx, nz, X, Z, C.x * q, w); ammacca(b, C.ib, -nx, -nz, X, Z, C.x * (1 - q), w); } return F;
}

// assorbimento della strada: per quanti passetti lavora dopo un colpo; quanto frena, al secondo, la salita, il beccheggio e il rollio (moto, poi auto)
const SCOSSA = 240, ASS = [13, 12, 9, 9, 8, 8, 15];
const SALTO = 0.26, DIR = [0, 0, 0, 0];
// quota del terreno attorno a una ruota: a metri avanti e b a sinistra. Chi chiama ha messo in OC dove guardare (niente funzioni create a ogni sguardo)
const OC = { w: null, x: 0, z: 0, fx: 0, fz: 0, lim: 0, alto: 0 };
const H = (a, b) => OC.w.suolo(OC.x + OC.fx * a + OC.fz * b, OC.z + OC.fz * a - OC.fx * b, OC.lim), Hb = (a, b, se) => { const v = H(a, b); return v > OC.alto ? se : v; };
// c'è qualcosa che scuote, attorno a questa ruota (di raggio q)? O uno spigolo solo, fra 2,5 e 25 cm, fra due sguardi vicini: se è fra gli ultimi due si guarda un passo più in là, perché il piede di una rampa
// comincia uguale ma continua a salire (e se davanti c'è di più di quel che la ruota può salire, è una rampa ripida o un muro). O un dosso: davanti si comincia a salire di colpo, e prima di due metri si è già smesso, senza passare i 25 cm. Salite, gobbe lunghe e rampe dei salti no, di qualunque pendenza
const scuote = (q, h0, a1, a2, b1, b2, c1, c2) => {
  const s = 0.08 * q, a = Math.abs(a2 - a1), b = Math.abs(a1 - h0), c = Math.abs(h0 - b1), d = Math.abs(b1 - b2), L = Math.max(Math.abs(c1 - h0), Math.abs(h0 - c2)), M = Math.max(a, b, c, d); if (L > s && L < 0.25) return true;
  if (M > s && M < 0.25 && a + b + c + d - M < 0.8 * M && H(0.8 * q, 0) <= a2 + 0.01 && H(0, 0) <= h0 + 0.01 && (M === a ? (H(1.15 * q, 0) - a2) * Math.sign(a2 - a1) < 0.3 * a : M !== d || (H(-1.15 * q, 0) - b2) * Math.sign(b2 - b1) < 0.3 * d)) return true;
  if (a2 - a1 - (a1 - h0) * 0.78 < 0.035 * q) return false; const e = H(1.5, 0), m = Math.max(a2, H(0.5, 0), H(0.8, 0), H(1.1, 0), e) - h0; return m > 0.03 && m < 0.25 && Math.abs(H(1.9, 0) - e) < 0.03;
};
// per i gradini: quanto il terreno in un punto sta sopra il piano delle ruote di t, e dove tra A e B supera i 30 cm
const piano = (t, x, z) => t.p[1] - t.h / t.R[4] - ((x - t.p[0]) * t.R[3] + (z - t.p[2]) * t.R[5]) / t.R[4], salto = (t, x, z) => { const y = piano(t, x, z); return t.w.suolo(x, z, y + 1.2) - y; };
const spigolo = (t, ax, az, bx, bz) => { let a = 0, b = 1; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (salto(t, ax + (bx - ax) * m, az + (bz - az) * m) > 0.3) b = m; else a = m; } return (a + b) / 2; };
export const URTI = {
  // ---------------------------------------------------------------- sotto ogni ruota: quota e pendenza, guardando dove la gomma rotonda tocca davvero
  // su0: con l'auto inclinata il fondo della gomma sta più in alto di un raggio sotto il mozzo
  terreno() {
    const R = this.R, p = this.p, d = this.d, piatte = this.coricato(), sb = this.due ? 0 : 1 - Math.sqrt(1 - Math.min(1, R[1] * R[1])); for (const r of this.ruote) {
      if (piatte && r.N > 0) r.om *= 0.85;   // coricati: la gomma appoggia di fianco e striscia, non rotola
      const lx = r.x - d[0], ly = r.y0 - d[1], lz = r.z - d[2], hx = p[0] + R[0] * lx + R[3] * ly + R[6] * lz, hy = p[1] + R[1] * lx + R[4] * ly + R[7] * lz, hz = p[2] + R[2] * lx + R[5] * ly + R[8] * lz, cd = Math.cos(r.del), sd = Math.sin(r.del); let fx = R[6] * cd + R[0] * sd, fz = R[8] * cd + R[2] * sd; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
      const q = r.r, su0 = (q - r.D.tondo) * sb, lim = hy + su0 - q + 0.42, alto = hy + su0 - q + Math.min(0.32, q * 0.95); OC.w = this.w; OC.x = hx; OC.z = hz; OC.fx = fx; OC.fz = fz; OC.lim = lim; OC.alto = alto; let h0 = H(0, 0); if (h0 > alto) h0 = this.n < 2 ? hy - q : Math.min(h0, r.g0);   // più alto di così non ci si sale: è un muro (gradini, qui sotto)
      const a1 = Hb(0.45 * q, 0, h0), a2 = Hb(0.8 * q, 0, a1), b1 = Hb(-0.45 * q, 0, h0), b2 = Hb(-0.8 * q, 0, b1), L = this.due ? 0.05 : 0.09, c1 = Hb(0, L, h0), c2 = Hb(0, -L, h0); r.h0 = h0; if (this.assorbe > 0 && scuote(q, h0, a1, a2, b1, b2, c1, c2)) this.scossa = this.n + SCOSSA;
      if (!this.due) { if (r.cor) { if (hy + R[4] * r.s - q > r.cor.y - 0.015 || hx * r.cor.nx + hz * r.cor.nz - r.cor.c > 0.16) r.cor = null; } else { const da = a2 - h0 > 0.06 ? 1 : b2 - h0 > 0.06 ? -1 : 0; if (!da || !this.scalinata(r, hx, hz, fx, fz, da, h0)) this.cercaCordolo(r, hx, hz, fz, -fx, hy + R[4] * r.s - q, h0); } if (r.cor) { r.gX = hx; r.gZ = hz; r.gx = r.gz = 0; r.g0 = r.cor.g; this.fondo(r, hx, hz, h0, 1); continue; } }
      const e1 = q * 0.107, e2 = q * 0.4, moz = hy + R[4] * r.s + su0, pz = 2 / PASSI, vf = Math.abs(this.v[0] * fx + this.v[2] * fz) * pz, vt = Math.abs(this.v[0] * fz - this.v[2] * fx) * pz; let pmax = PICCO; let su = Math.max(h0, a1 - e1, a2 - e2, b1 - e1, b2 - e2, (c1 + c2) / 2), gx, gy = clamp((c1 - c2) / (2 * L), -0.6, 0.6);
      // uno spigolo davanti o dietro (più di 4 cm fra due sguardi): si cerca dov'è, e la ruota ci rotola sopra. La gomma si schiaccia sullo spigolo fino a un certo punto (PICCO, meno quanto entrerà prima del prossimo sguardo), poi è la ruota che sale
      const sp = a2 - h0 > 0.04 && (a1 - h0 > 0.04 || a2 - a1 > 0.04) ? 1 : b2 - h0 > 0.04 && (b1 - h0 > 0.04 || b2 - b1 > 0.04) ? -1 : 0; let sale = su > h0 + 0.01; if (sale && Math.abs(a1 + b1 - 2 * h0) < 0.015 && Math.abs(a2 + b2 - 2 * h0) < 0.03 && Math.abs(c1 + c2 - 2 * h0) < 0.01) { su = h0; sale = false; }   // una salita, non un gradino
      if (h0 > r.hP + 0.04 && h0 - moz + q > pmax) r.ar = true; r.hP = h0; if (r.ar) { if (h0 - moz + q < pmax) r.ar = false; else sale = true; }   // ar: lo spigolo è passato sotto il mozzo ma la ruota non è ancora su
      if (sp) {
        const m1 = sp > 0 ? a1 : b1, m2 = sp > 0 ? a2 : b2, vic = m1 - h0 > 0.04, T = vic ? m1 : m2, me = (T + (vic ? h0 : m1)) / 2; let a = vic ? 0 : 0.45 * q, b = vic ? 0.45 * q : 0.8 * q; for (let i = 0; i < 3; i++) { const m = (a + b) / 2, v = H(sp * m, 0); if (v > me && v <= alto) b = m; else a = m; }
        const g = (a + b) / 2, dy = Math.max(0.05, moz - T), pe = Math.min(Math.max(0.015, PICCO - vf * Math.min(0.9, g / dy) * 1.3), q - Math.sqrt(dy * dy + g * g)), pi = h0 - moz + q; gy *= 0.3; if (pe > 0 && pe > pi) { gx = Math.min(0.9, g / dy); su = moz - (q - pe) * Math.sqrt(1 + gx * gx); gx *= sp; sale = false; } else { su = h0; gx = 0; } }
      else { const da = Math.max(a1, a2 - (e2 - e1)) - Math.max(b1, b2 - (e2 - e1)); gx = clamp(da / (0.9 * q), -0.9, 0.9); if (Math.abs(a1 + b1 - 2 * h0) > 0.05) gy *= 0.3; }
      if (this.n > 1 && sale) { pmax = Math.max(0.015, PICCO - (vf * Math.abs(gx) + vt * Math.abs(gy)) * 1.3); su = Math.min(su, moz - (q - pmax) * Math.sqrt(1 + gx * gx + gy * gy)); }
      r.g0 = su; r.gX = hx; r.gZ = hz; r.gx = gx * fx + gy * fz; r.gz = gx * fz - gy * fx; this.fondo(r, hx, hz, h0, piatte ? 0.5 : 1);
    }
  },
  // ---- ASSORBIMENTO DELLA STRADA, una finzione dichiarata (assorbe in REG_AUTO e REG_DUE: 0 niente, tutto vero). Per mezzo secondo dopo che una ruota ha preso uno spigolo basso o un dosso corto (scuote), un ammortizzatore
  // che non c'è, fra la scocca e la strada, le toglie la spinta in su oltre quella che serve a salirci, e smorza beccheggio, dondolio e, nelle moto, lo scarto di lato. Frena soltanto, non spinge mai: sul liscio, nei salti e in impennata non fa niente. Intanto il fine corsa è più morbido (e nelle moto il freno in compressione): è da lì che viene il calcio della ruota dietro
  assorbi() {
    const k = this.assorbe; this.ass = 0; if (!(k > 0) || this.n > this.scossa || this.caduta || this.R[4] < 0.5) return; if (this.p[1] - this.h - this.ruote[0].h0 > 0.35) return;   // è già in volo: un salto resta un salto
    const V = this.ruote, R = this.R, om = this.om, I = this.I, m = this.m, due = this.due, q = this.ass = k * Math.min(1, (this.scossa - this.n) / 120), g = this.guida, o = due && g ? g.o : null, l = Math.hypot(R[6], R[8]) || 1;
    const pe = clamp(due ? (V[0].h0 - V[1].h0) / this.D.wb : (V[0].h0 + V[1].h0 - V[2].h0 - V[3].h0) / 2 / this.D.wb, -0.35, 0.35), su = this.v[1] - (this.v[0] * R[6] + this.v[2] * R[8]) / l * pe; if (su > 0) this.Fy -= Math.min(su * ASS[due ? 0 : 3] * q, G) * m;
    const B = o && (o.alza || o.giuM) ? 0 : (om[0] * R[0] + om[1] * R[1] + om[2] * R[2]) * ASS[due ? 1 : 4] * q * (I[0] + (due ? m * 0.3 : 0)), A = ((om[0] * R[6] + om[1] * R[7] + om[2] * R[8]) + (due && g ? g.pr || 0 : 0)) * ASS[due ? 2 : 5] * q * I[2]; this.Mx -= R[0] * B + R[6] * A; this.My -= R[1] * B + R[7] * A; this.Mz -= R[2] * B + R[8] * A;
    if (due) this.My += (G * Math.tan(clamp(this.lean, -0.9, 0.9)) / Math.max(4, this.vel) - om[1]) * ASS[6] * q * I[1];   // e la moto tira dritto, o continua la sua curva: un cordolo di sbieco non la gira
  },
  // su che cosa appoggia: quanto tiene, quanto frena chi ci rotola sopra, e che cos'è (js/telaio_mondo.js, FONDI: serve a chi fa polvere e rumore)
  fondo(r, x, z, y, k) { const W = this.w; r.presa = (W.presa ? W.presa(x, z, y) : 1) * k; r.rol = W.rotola || 0; r.fondo = W.fondo || 0; },
  // coricato su un fianco: le gomme appoggiano di taglio
  coricato() { return Math.abs(this.R[1]) > 0.8; },
  // ---------------------------------------------------------------- CORDOLO PRESO DI TRAVERSO. La ruota che ci striscia contro di fianco non ci sale: è un muretto basso che spinge all'altezza dello
  // spigolo, ed è così che le auto si ribaltano davvero (7 volte su 10). Guidando, e di striscio, resta una rampa. (lx, lz) la sinistra della ruota
  cercaCordolo(r, hx, hz, lx, lz, fondo, h0) {
    const v = this.v, om = this.om, vx = v[0] + om[1] * (hz - this.p[2]), vz = v[2] - om[1] * (hx - this.p[0]), Vl = vx * lx + vz * lz, Va = Math.abs(vx * lz - vz * lx); if (REG_URTI.inciampo <= 0.01 || this.n < r.salta || Math.abs(Vl) < 1 || Math.abs(Vl) < 0.6 * Va) return; const s = Vl > 0 ? 1 : -1, D0 = 0.11, pas = Math.abs(Vl) * 4 / PASSI + 0.02, T = H(0, s * (D0 + pas));
    if (T - h0 < 0.06 || fondo > T - 0.03 || T > fondo + 0.45) return; let a = 0, b = D0 + pas; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (H(0, s * m) - h0 > 0.05) b = m; else a = m; } const c = r.cor_ || (r.cor_ = {});
    c.nx = -s * lx; c.nz = -s * lz; c.c = (hx + lx * s * b) * c.nx + (hz + lz * s * b) * c.nz; c.y = T; c.g = h0; c.x = 0; c.w = D0; c.W = c.R = 0; c.F = 0; c.sp = 0; c.ba = sst(0.04, 0.15, T - h0); r.cor = c;
  },
  // UNA SCALINATA: gradini bassi, ma uno dietro l'altro (in un metro si sale di quasi quaranta centimetri). La ruota ne salirebbe uno alla volta come cordoli; un'auto vera lì si ferma. Il primo
  // gradino diventa un muretto davanti alla ruota. da: 1 davanti, -1 dietro
  scalinata(r, hx, hz, fx, fz, da, h0) {
    const q = r.r, D = 0.8 * q + 0.75; if ((this.v[0] * fx + this.v[2] * fz) * da < -0.1) return false;
    for (let k = 0; k < 3; k++) {   // dritto davanti, e di sbieco da una parte e dall'altra
      const u = da * (k ? 0.643 : 1), w = k ? (k > 1 ? -0.766 : 0.766) : 0; if (H(u * D, w * D) - h0 < 0.38 || this.parete(hx, hz, fx * u + fz * w, fz * u - fx * w, D, h0)) continue; let a = 0, b = 0.8 * q; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (H(u * m, w * m) - h0 > 0.05) b = m; else a = m; }
      const T = H(u * (b + 0.02), w * (b + 0.02)); if (T - h0 < 0.08 || T - H(u * (b - 0.06), w * (b - 0.06)) < 0.07) continue;   // sale liscio: una rampa
      const c = r.cor_ || (r.cor_ = {}), y = Math.min(T - h0, q), nx = -(fx * u + fz * w), nz = -(fz * u - fx * w); c.nx = nx; c.nz = nz; c.c = hx * nx + hz * nz - b; c.y = T; c.g = h0; c.x = 0; c.w = Math.min(b, Math.sqrt(y * (2 * q - y))); c.W = c.R = 0; c.F = 6; r.cor = c; return true;
    } return false;
  },
  // da (x, z) verso (ux, uz), entro D metri, c'è un salto solo più alto di un gradino? È un muro dietro al marciapiede, non una scala: ci si sale sul marciapiede, e poi ci pensa la carrozzeria
  parete(x, z, ux, uz, D, h0) { const n = Math.ceil(D * 10); for (let i = 1, y = h0; i <= n; i++) { const s = D * i / n, Y = this.w.suolo(x + ux * s, z + uz * s, h0 + 3); if (Y - y > SALTO) return true; y = Y; } return false; },
  // F = K x finché cerchio e bracci reggono (Fm), poi lo spigolo li sposta; non rende quasi niente.
  // ba: uno spigolo di dieci centimetri la gomma lo schiaccia e ci monta sopra, non ci inciampa come contro uno di quindici
  cordoli(h) {
    for (const r of this.ruote) {
      const c = r.cor; if (!c) continue; const R = this.R, lx = r.x - this.d[0], ly = r.y0 - this.d[1] + r.s, lz = r.z - this.d[2], X = this.p[0] + R[0] * lx + R[3] * ly + R[6] * lz, Y = this.p[1] + R[1] * lx + R[4] * ly + R[7] * lz, Z = this.p[2] + R[2] * lx + R[5] * ly + R[8] * lz; if (Y - r.r > c.y - 0.01) continue;
      const K = 300 * this.m, Fm = (c.F || 3 * (this.sta ? Math.min(REG_URTI.inciampo, 1 - 1.4 * Math.min(0.5, REG_URTI.peso)) : REG_URTI.inciampo) * c.ba) * this.m * G; let x = c.w - (X * c.nx + Z * c.nz - c.c); if (x <= 0) continue; if (K * x > Fm) { const d = x - Fm / K; c.c -= d; x -= d; if (!c.F && (c.sp += d) > 0.08 && c.ba < 0.9) { r.cor = null; r.salta = this.n + 240; continue; } } if (x > c.x) c.x = x; let F = K * Math.max(0, c.x - (c.x - x) / 0.04); if (F <= 0) continue; const y = c.y - 0.03; vel(this, X, y, Z); const L = F * (V_[0] * c.nx + V_[2] * c.nz) * h; if (L < 0) c.W -= L; else if (c.R + L > 0.05 * c.W) continue; else c.R += L;
      this.forza(c.nx * F, 0, c.nz * F, X, y, Z); segna(this, F * h * 0.5, X, y, Z, c.nx, c.nz, 0);
    }
  },
  // ---------------------------------------------------------------- tutto quello che non è asfalto sotto le ruote: un passetto
  muri(h) {
    const p = this.p, v4 = this.n % 4 === 1 || !this.pG; if (this.pm0 !== this.perm) pulito(this); this.toc.fill(0); this.strV = 0; sagoma(this); const g = this.sg; if (!this.due) this.cordoli(h); this.scocca(h, v4); this.pG = true;
    const K = this.cn || (this.cn = []); for (const C of K) C.n++; const rg = Math.max(g[3], -g[2], g[5], -g[4]) + 0.3, V = this.vic;
    for (let i = 0; i < V.length; i++) { const c = V[i]; if (c.veh || c.morto || (c.b && c.b.dead) || (c.w && c.w.dead)) continue; if (c.c) this.palo(c, h); else if (c.r) { const b = c.bb; if (b && (p[0] + rg < b[0] || p[0] - rg > b[2] || p[2] + rg < b[1] || p[2] - rg > b[3])) continue; this.muro(c, h, false); } else if (c.seg) this.muro(c, h, true); }
    if (!this.due) { if (v4) this.gradini(); if (this.gr) for (let i = 0; i < 12; i++) { const q = this.gr[i]; if (q && q.on) this.muro(q, h, true); } }
    for (let i = K.length - 1; i >= 0; i--) if (K[i].n > 12 || K[i].z > 24) { lasciaC(K[i]); K[i] = K[K.length - 1]; K.pop(); }
    const ra = this.sta ? Math.max(REG_URTI.raddrizza, Math.min(1, 2 * REG_URTI.peso)) : REG_URTI.raddrizza; if (ra > 0 && !this.due && this.R[4] > 0.3 && this.R[4] < 0.95) { const l = this.lean, D = this.D, k = -ra * this.m * G * (D.tf + D.tr) / 4 * Math.sign(l) * clamp((Math.abs(l) - 0.3) * 4, 0, 1); this.Mx += this.R[6] * -k; this.My += this.R[7] * -k; this.Mz += this.R[8] * -k; }
    this.botta(h);
  },
  conosce(c) { const K = this.cn; for (let i = 0; i < K.length; i++) if (K[i].c === c) return K[i]; return null; },
  comincia(c) { const C = nuovoC(c); C.ia.set(ammaccato(this)); this.cn.push(C); return C; },
  // un muro: una forma chiusa (palazzi) o un tratto (muretti, ringhiere, guard-rail)
  muro(c, h, tratto) {
    const p = this.p, g = this.sg; let y0, y1; if (tratto) { y0 = (c.y ?? 0) - (c.gra ? 0 : 2.5); y1 = (c.y ?? 0) + (c.h ?? 0.95) + (c.ya !== undefined && c.yb !== undefined ? Math.abs(c.ya - c.yb) : 0); } else { y0 = c.y0 ?? -1e9; y1 = c.y1 ?? 1e9; } if (p[1] + g[7] < y0 || p[1] + g[6] + 0.05 > y1) return 0; let C = this.conosce(c), n;
    if (tratto) {
      const s = c.seg; let ax = s[0], az = s[1], bx = s[2], bz = s[3], ex = bx - ax, ez = bz - az; const L = Math.sqrt(ex * ex + ez * ez); if (L < 0.01) return 0; ex /= L; ez /= L; if (C && C.i === 9) return this.cima(c, C, h, y0, y1); let nx = ez, nz = -ex, lato = C ? C.tipo : (p[0] - ax) * nx + (p[2] - az) * nz >= 0 ? 1 : -1; const d = (p[0] - ax) * nx + (p[2] - az) * nz, t = (p[0] - ax) * ex + (p[2] - az) * ez, rg = Math.max(g[3], -g[2]) + 1; if (Math.abs(d) > rg + (c.hw || 0) || t < -rg || t > L + rg) return 0;
      nx *= lato; nz *= lato; const sp = c.hw ?? 0.06; angoli(this, C ? C.ia : ammaccato(this), QX, QZ); let den = 0, fine = 0;
      if (!C) {   // la prima volta si guarda quanto muro è dentro: se l'auto ne ha preso la testa (un tratto che comincia lì) è come un palo, non come una parete
        let u0 = 0, u1 = L; for (let k = 0; k < 4 && u0 < u1; k++) { const j = (k + 1) & 3, qx = QX[j] - QX[k], qz = QZ[j] - QZ[k], e0 = qx * (az + nz * sp - QZ[k]) - qz * (ax + nx * sp - QX[k]), de = qx * ez - qz * ex; if (Math.abs(de) < 1e-9) { if (e0 < 0) u1 = -1; } else { const u = -e0 / de; if (de > 0) u0 = Math.max(u0, u); else u1 = Math.min(u1, u); } } den = u1 - u0; if (den <= 0) return 0; fine = u0 <= 0 ? 1 : u1 >= L ? 2 : 0;
      }
      ax += nx * sp; az += nz * sp; bx += nx * sp; bz += nz * sp; const f = -2.6; SX[0] = ax; SZ[0] = az; SX[1] = bx; SZ[1] = bz; SX[2] = bx + nx * f; SZ[2] = bz + nz * f; SX[3] = ax + nx * f; SZ[3] = az + nz * f; SL[0] = 1; SL[1] = SL[2] = SL[3] = 0; if (!taglia(4)) return 0; n = 1;
      if (!C && fine && A_.S / A_.w > den) { const ex1 = fine === 1 ? s[0] : s[2], ez1 = fine === 1 ? s[1] : s[3]; if (!this.libera(c, ex1, ez1)) return 0; if (this.rompeMuro(c, h)) return 0; C = this.comincia(c); C.i = 9; C.nx = ex1; C.nz = ez1; return this.cima(c, C, h, y0, y1); }
      if (!C) { if (this.rompeMuro(c, h)) return 0; C = this.comincia(c); C.tipo = lato; }
    } else { angoli(this, C ? C.ia : ammaccato(this), QX, QZ); n = forma(c.r); if (!taglia(n)) return 0; if (!C) C = this.comincia(c); }
    const S = A_.S, w = A_.w, X = A_.x, Z = A_.z, nx = A_.nx, nz = A_.nz, lo = Math.max(sotto(this, X, Z), y0), hi = Math.min(sopra(this, X, Z), y1); if (hi - lo < 0.02) return 0; const x0 = C.x, F = spinta(this, null, C, S, w, durezza(this, nx, nz, X, Z), PELLE * this.m * w, REG_URTI.muro, nx, 0, nz, X, clamp(quota(this, nx, nz, X, Z), lo + 0.02, Math.max(lo + 0.02, hi - 0.04)), Z, h); if (C.x > x0) ammacca(this, C.ia, nx, nz, X, Z, C.x, w); return F;
  },
  // un muretto che si sfascia: toglie un po' di velocità e vola via
  rompeMuro(c, h) { const W = this.w; if (!c.w || c.w.dead || !W.abbattiMuro || this.vel < 3) return false; const v = this.v, k = 0.12 * this.m; W.abbattiMuro(c, this); this.urto(A_.x, this.p[1] - this.h * 0.18, A_.z, -v[0] * k, 0, -v[2] * k); this.eventi.push({ t: 'oggetto', v: this.vel * 0.12, x: A_.x, z: A_.z }); void h; return true; },
  // la testa di un tratto è libera, o il muro continua lì accanto?
  libera(c, x, z) { for (const o of this.vic) { if (o === c) continue; if (o.seg) { const s = o.seg; if (Math.hypot(s[0] - x, s[1] - z) < 0.5 || Math.hypot(s[2] - x, s[3] - z) < 0.5) return false; } else if (o.bb && x > o.bb[0] - 0.3 && x < o.bb[2] + 0.3 && z > o.bb[1] - 0.3 && z < o.bb[3] + 0.3) return false; } return true; },
  cima(c, C, h, y0, y1) { return this.tondo(C, C.nx, C.nz, Math.max(0.08, c.hw || 0), h, y0, y1); },
  // un palo, un albero, un lampione, l'ingombro di un'auto in sosta
  palo(c, h) {
    const p = this.p, g = this.sg, W = this.w, q = c.c, a = q[0] - p[0], b = q[1] - p[2], rg = Math.max(g[3], -g[2]) + q[2] + 0.2; if (c.b && c.b.car) return this.inSosta(c, a - this.v[0] * 0.03, b - this.v[2] * 0.03); if (Math.abs(a) > rg + this.vel * 0.05 || Math.abs(b) > rg + this.vel * 0.05) return; const y0 = c.y0 ?? -1e9, y1 = c.y1 ?? 1e9; if (p[1] + g[7] < y0 || p[1] + g[6] + 0.05 > y1) return;
    if (c.b) {
      const v = this.vel; if (W.abbatti && (v > 2.5 || c.b.mass < 0.05)) { const f = a * g[0] + b * g[1], l = a * g[1] - b * g[0]; if (f > g[3] + q[2] || f < g[2] - q[2] || l > g[5] + q[2] || l < g[4] - q[2]) return; const mo = clamp((c.b.mass || 0.02) * 900, 4, 260), k = mo / (mo + this.m); W.abbatti(c, this); this.urto(q[0], p[1] - this.h * 0.1, q[1], -this.v[0] * k * this.m, 0, -this.v[2] * k * this.m); this.eventi.push({ t: 'oggetto', v: v * k, x: q[0], z: q[1] }); return; }
    }
    this.tondo(this.conosce(c), q[0], q[1], q[2], h, y0, y1, c);
  },
  // un'auto in sosta è segnata da due cerchi, uno davanti e uno dietro: un attimo prima di toccarla, anche in mezzo (un autobus fra i due cerchi è lungo), diventa un veicolo vero. (x, z) dov'è il cerchio fra tre centesimi
  inSosta(c, x, z) {
    const W = this.w, g = this.sg, V = this.vic, q = c.c; if (!W.auto || c.b.preso) return; let dx = 0, dz = 0; for (let i = 0; i < V.length; i++) { const o = V[i]; if (o !== c && o.b === c.b && o.c) { dx = o.c[0] - q[0]; dz = o.c[1] - q[1]; } } const L = Math.sqrt(dx * dx + dz * dz), n = L > 1.9 ? Math.ceil(L / 1.2) : 1, m = q[2] * (L > 4 ? 1.35 : 1) + 0.12;
    for (let i = 0; i <= n; i++) { const a = x + dx * i / n, b = z + dz * i / n, f = a * g[0] + b * g[1], l = a * g[1] - b * g[0]; if (f < g[3] + m && f > g[2] - m && l < g[5] + m && l > g[4] - m) { W.auto(c.b, this); return; } }
  },
  // un cerchio contro il quadrilatero. Da fuori spinge verso il punto più vicino; quando il centro è già dentro la lamiera tiene la faccia da cui è entrato
  tondo(C, X, Z, r, h, y0, y1, c) {
    angoli(this, C ? C.ia : ammaccato(this), QX, QZ); let bi = -1, bd = -1e9, fuori = false, bx = 0, bz = 0, bq = 1e9, in_ = false;
    for (let k = 0; k < 4; k++) { const j = (k + 1) & 3, ex = QX[j] - QX[k], ez = QZ[j] - QZ[k], L = Math.sqrt(ex * ex + ez * ez) || 1, d = ((X - QX[k]) * ez - (Z - QZ[k]) * ex) / L; DIR[k] = d; if (d > bd) { bd = d; bi = k; } if (d > 0) { fuori = true; const u = clamp(((X - QX[k]) * ex + (Z - QZ[k]) * ez) / (L * L), 0, 1), px = QX[k] + ex * u - X, pz = QZ[k] + ez * u - Z, e = px * px + pz * pz; if (e < bq) { bq = e; bx = px; bz = pz; in_ = u > 0 && u < 1; } } } if (bd > r) return 0; let x, nx, nz, i = bi;
    if (fuori) { const d = Math.sqrt(bq); x = r - d; if (x <= 0) return 0; if (d > 1e-4) { nx = bx / d; nz = bz / d; } if (C) C.i = C.i === 9 ? 9 : in_ ? bi : -1; if (C && C.i === 9) C.lato = in_ ? bi : -1; } else { const t = C ? (C.i === 9 ? C.lato : C.i) : -1; if (C && t < 0) { if (C.i === 9) C.lato = bi; else C.i = bi; } else if (C) i = t; x = r - DIR[i]; }
    if (nx === undefined) { const j = (i + 1) & 3, ex = QX[j] - QX[i], ez = QZ[j] - QZ[i], L = Math.sqrt(ex * ex + ez * ez) || 1; nx = -ez / L; nz = ex / L; } if (!C) { C = this.comincia(c); C.i = fuori && !in_ ? -1 : bi; }
    const g = this.sg, f = nx * g[0] + nz * g[1], k2 = f * f, lat = (X - this.p[0]) * g[1] - (Z - this.p[2]) * g[0], so = this.due ? 1 : clamp((Math.min(g[5] - lat, lat - g[4]) + r) / 0.4, 0.15, 1), K = this.m * (this.due ? 900 : (f < 0 ? PALO_D : PALO_D * 0.85) * k2 * so + PALO_L * (1 - k2)), lo = Math.max(sotto(this, X, Z), y0), hi = Math.min(sopra(this, X, Z), y1); if (hi - lo < 0.02) return 0;   // so: preso solo di spigolo la lamiera si strappa e si va avanti
    const ov = this.due ? 1 : Math.min(g[5] - lat, lat - g[4]) + r; if (C.tipo === 3 || ov < 0.25 && k2 > 0.5 && C.W > ov * 1.1e5) { C.tipo = 3; C.n = C.z = 0; return 0; }   // un faro portato via, e si passa
    const x0 = C.x, F = spinta(this, null, C, x, 1, K, PELLE * 0.3 * this.m, REG_URTI.muro, nx, 0, nz, X, clamp(quota(this, nx, nz, X, Z), lo + 0.02, Math.max(lo + 0.02, hi - 0.04)), Z, h); if (C.x > x0) ammacca(this, C.ia, nx, nz, X, Z, C.x, Math.min(0.5, 2 * r)); return F;
  },
  // ---------------------------------------------------------------- GRADINI ALTI. Il terreno a volte sale di colpo senza un muro: per le ruote sarebbe un pavimento che le spara in aria. Qui diventano tratti di muro,
  // cercando lo spigolo dal centro del veicolo verso i punti della carrozzeria
  gradini() {
    const P = this.P, p = this.p, R = this.R, T = this.gr; if (T) for (let i = 0; i < 12; i++) if (T[i]) T[i].on = false; if (R[4] < 0.5) return; const d = this.d;
    for (let i = 0; i < 12; i++) {
      const o = P[i]; if (!o || !o.f || o.f > 3 || o.g === undefined || o.g - piano(this, o.X, o.Z) < 0.31) continue; const zs = (o.z - d[2]) * 0.5, ix = p[0] + R[6] * zs, iz = p[2] + R[8] * zs; if (salto(this, ix, iz) > 0.25) continue;
      let dx = o.X - ix, dz = o.Z - iz; const L = Math.hypot(dx, dz) || 1, t = spigolo(this, ix, iz, o.X, o.Z), ex = ix + dx * t, ez = iz + dz * t; dx /= L; dz /= L; const sale = salto(this, ex + dx * 0.06, ez + dz * 0.06), giu = salto(this, ex - dx * 0.08, ez - dz * 0.08); let alto = sale - giu;
      if (alto < 0.22) { if (alto < 0.09) continue; alto = salto(this, ex + dx * 0.5, ez + dz * 0.5) - giu; if (alto < 0.27 || salto(this, ex - dx * 0.5, ez - dz * 0.5) > giu - 0.09) continue; }   // ripido ma non un gradino: ci pensano le ruote. Una scalinata (gradini bassi uno dietro l'altro) invece ferma come un muretto
      let ux = -dz, uz = dx; for (let s = 1; s > -2; s -= 2) { const qx = -dz * 0.35 * s, qz = dx * 0.35 * s, bx = ex + dx * 0.5 + qx, bz = ez + dz * 0.5 + qz, ax = ex - dx * 0.5 + qx, az = ez - dz * 0.5 + qz; if (salto(this, bx, bz) < 0.3 || salto(this, ax, az) > 0.3) continue; const k = spigolo(this, ax, az, bx, bz), vx = (ax + (bx - ax) * k - ex) * s, vz = (az + (bz - az) * k - ez) * s, l = Math.hypot(vx, vz); if (l > 0.1) { ux = vx / l; uz = vz / l; break; } }
      const G_ = this.gr || (this.gr = new Array(12).fill(null)), q = G_[i] || (G_[i] = { seg: [0, 0, 0, 0], y: 0, h: 0, hw: 0, gra: true, on: false }), yb = piano(this, ex, ez); q.seg[0] = ex - ux * 0.45; q.seg[1] = ez - uz * 0.45; q.seg[2] = ex + ux * 0.45; q.seg[3] = ez + uz * 0.45; q.y = yb + giu; q.h = alto; q.on = true;
    }
  },
  // ---------------------------------------------------------------- la scocca per terra: i suoi punti contro il suolo. Rende poco e striscia
  scocca(h, guarda) {
    const P = this.P, p = this.p, R = this.R, d = this.d, W = this.w, v = this.v, om = this.om, n = P.length, due = this.due; this.striscia = 0; let tocca = false; if (guarda) this.gC = W.suolo(p[0], p[2], p[1] + 0.1);
    for (let i = 0; i < n; i++) {
      const o = P[i], x = o.x - d[0], y = o.y - d[1], z = o.z - d[2], X = o.X = p[0] + R[0] * x + R[3] * y + R[6] * z, Y = o.Y = p[1] + R[1] * x + R[4] * y + R[7] * z, Z = o.Z = p[2] + R[2] * x + R[5] * y + R[8] * z; if (guarda || o.g === undefined) { const g = W.suolo(X, Z, p[1] + 0.1); if (g - o.g > 0.2) o.mur = true; o.g = g; } let k = o.g - Y; if (k <= 0) { o.k0 = 0; o.mur = false; continue; } if (!due && R[4] > 0.5 && k + o.y + this.h > 0.38 && o.g - this.gC > 0.3) continue; if (k > 0.45) k = 0.45;   // non è terra sotto la scocca: è un gradino (muri)
      const a = X - p[0], b = Y - p[1], c = Z - p[2], vx = v[0] + om[1] * c - om[2] * b, vy = v[1] + om[2] * a - om[0] * c, vz = v[2] + om[0] * b - om[1] * a; if (!o.k0 && k > 0.2 - vy * 0.0125) o.mur = true;
      if (o.mur) { if (!due && R[4] > 0.5) continue; const q = Math.sqrt(vx * vx + vz * vz), f = Math.min(this.m * 90, q * this.m * 25) / (q || 1); this.forza(-vx * f, 0, -vz * f, X, Y, Z); this.toc[i] = 1; continue; }   // è arrivato lì di lato, non cadendo: un gradino o una scarpata lo ferma, non lo tira su come un ascensore
      if (!o.k0 && vy < -2 && !due) this.eventi.push({ t: 'terra', v: -vy, x: X, y: Y, z: Z }); if (k > (o.k0 || 0)) o.k0 = k;
      const K = Math.min(o.k, 2.4e5) * (due ? 1 : this.m / 1400); let F = Math.min(K * k, this.m * 60); if (k < o.k0) F *= Math.max(0, 1 - (o.k0 - k) / (o.k0 * 0.16 + 0.002)); if (vy < 0) F -= 0.05 * K * vy * Math.min(1, k * 40); if (F <= 0) continue;
      const vt = Math.sqrt(vx * vx + vz * vz), f = Math.min((due ? 0.5 : REG_URTI.terra) * F, vt * this.m * 12) / (vt || 1); this.forza(-vx * f, F, -vz * f, X, Y, Z); this.toc[i] = 1; tocca = true; this.striscia = Math.max(this.striscia, Math.min(1, F / (this.m * 4)) * Math.min(1, vt / 4)); const s = this.stX || (this.stX = [0, 0, 0]); s[0] = X; s[1] = Y; s[2] = Z;
    }
    if (tocca && R[4] < 0.5 && v[0] * v[0] + v[1] * v[1] + v[2] * v[2] < 0.25) { const c = this.m * 8, I = this.I, k = 8 * (I[0] + I[1] + I[2]) / 3; this.Fx -= v[0] * c; this.Fy -= v[1] * c; this.Fz -= v[2] * c; this.Mx -= om[0] * k; this.My -= om[1] * k; this.Mz -= om[2] * k; }   // coricati e quasi fermi: le plastiche e la gomma si assestano, non tremano
  },
  urto(X, Y, Z, jx, jy, jz) {   // una botta istantanea (newton per secondo) in un punto
    const v = this.v, R = this.R, a = X - this.p[0], b = Y - this.p[1], c = Z - this.p[2], m = this.m, I = this.I, mx = b * jz - c * jy, my = c * jx - a * jz, mz = a * jy - b * jx; v[0] += jx / m; v[1] += jy / m; v[2] += jz / m; const x = (mx * R[0] + my * R[1] + mz * R[2]) / I[0], y = (mx * R[3] + my * R[4] + mz * R[5]) / I[1], z = (mx * R[6] + my * R[7] + mz * R[8]) / I[2]; for (let i = 0; i < 3; i++) this.om[i] += R[i] * x + R[3 + i] * y + R[6 + i] * z; this.sveglia();
  },
  // quanto è stata forte la botta, detta una volta sola: la velocità persa in un colpo
  botta(h) {
    if (this.bF > this.m * h * 5) { this.bT = 0; this.bS = (this.bS || 0) + this.bF / this.m; } else if (this.bS) { this.bT = (this.bT || 0) + h; if (this.bT > 0.03) { const q = this.bP; if (this.bS > 0.5 && q) this.eventi.push({ t: 'urto', v: this.bS, x: q[0], y: q[1], z: q[2], nx: q[3], nz: q[4], str: q[5] }); this.bS = 0; this.bM = 0; } }   // sotto mezzo g è già finita: ci si sta solo appoggiando
    this.fianco = (this.fiancoA || 0) / h; this.fiancoA = 0;   // quanto spinge di lato quello a cui si è appoggiati (N, verso sinistra +): js/telaio_auto.js
    this.bF = 0; this.colpo = Math.max(this.colpo, this.bS || 0);
  }
};
