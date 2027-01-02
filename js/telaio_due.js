// La moto vera (FISICA.md). Un corpo rigido solo che viene inclinato sembra un paletto: una moto è fatta di pezzi che si muovono uno dopo l'altro, e qui ci sono
// tutti. Telaio, avantreno che può torcersi, STERZO LIBERO, forcella inclinata, forcellone, busto di chi guida, due ruote che girano: 13 gradi di libertà.
//   · lo sterzo non ha una posizione decisa da nessuno: lo muovono la coppia delle mani, l'avancorsa, il peso, le gomme e l'effetto giroscopico
//   · la piega è una conseguenza: la mano spinge dalla parte sbagliata, le ruote escono di sotto, la moto va giù. In marcia nessun momento invisibile la tiene
//   · le gomme sono tonde: piegando, il punto che tocca si sposta di fianco, e a far curvare è quasi solo la piega della gomma
//   · chi guida ha un busto con la sua molla e un bacino che si sposta: arrivano prima o dopo la moto, mai insieme
// Equazioni di Newton ed Eulero proiettate sui gradi di libertà (M·a = Q), 480 passi al secondo. Le accelerazioni si estrapolano col passo prima (Adams-Bashforth 2):
// con Eulero lo sbacchettamento dello sterzo perderebbe quasi tutto lo smorzamento. Modello, conti e confronti in ricerca/fisica/moto_teoria.md.
// È un Telaio a tutti gli effetti (js/telaio.js): stesso motore e cambio, stesso terreno e stessi urti, che gli arrivano da forza(), eF e urto(). Quando cade diventa
// un corpo rigido solo e prosegue come gli altri. I numeri sono in js/telaio_due_dati.js, chi guida in js/telaio_due_guida.js. Non usa three.js.
import { Telaio, G, clamp } from './telaio.js';
import { sagoma } from './telaio_urti.js';
import { GuidaDue } from './telaio_due_guida.js';
export { GuidaDue, REG_DUE, TIPI_DUE, DUE_R } from './telaio_due_guida.js';
export { DATI_DUE } from './telaio_due_dati.js';
// i gradi: 0-2 velocità del corpo, 3-5 velocità di rotazione, poi questi
export const TORS = 6, STER = 7, FORCA = 8, BRACCIO = 9, BUSTO = 10, GIRA = 11, GIRP = 12, N = 13;
const PAR = [-1, 0, 1, 2, 0, 0];   // da chi pende ogni pezzo: telaio, torsione, sterzo, forcella, forcellone, busto. Il pezzo i ha il grado 5 + i
const CAT = [[], [1], [1, 2], [1, 2, 3], [4], [5]];
const at = Math.atan, seg = Math.sign, CUORE = 0.12, F_ = { f: 0, s: 1, d: 0, w: 0, duro: false };
// la gomma. N carico, k scorrimento in avanti (+ spinge), b deriva (+ spinge a sinistra), g campanatura (+ piegata a sinistra), mu quanto tiene. Mette in o le forze
export function gomma(T, Fz, k, b, g, mu, o) {
  if (Fz < 1) { o.Fx = o.Fy = o.Mz = 0; o.Ky = 500; return; }
  const d = Math.min(3, (Fz - T.Fz0) / T.Fz0), P = T.pKy, ag = Math.abs(g), g2 = g * g, sb = b > 0 ? 1 : b < 0 ? -1 : 0, sk = k > 0 ? 1 : k < 0 ? -1 : 0;
  const Dx = (T.pDx[0] + T.pDx[1] * d) * Fz * mu, Ex = Math.min(0.99, (T.pEx[0] + T.pEx[1] * d + T.pEx[2] * d * d) * (1 - T.pEx[3] * sk)), Kx = Fz * (T.pKx[0] + T.pKx[1] * d) * Math.exp(T.pKx[2] * d), xk = Kx / (T.Cx * Dx) * k, Fx0 = Dx * Math.sin(T.Cx * at(xk - Ex * (xk - at(xk))));
  const D0 = Fz * T.pDy[0] * Math.exp(T.pDy[1] * d) * mu, Dy = D0 / (1 + T.pDy[2] * g2), Ey = Math.min(0.99, T.pEy[0] + T.pEy[1] * g2 + T.pEy[2] * g * sb), Ky = P[0] * T.Fz0 * Math.sin(P[1] * at(Fz / ((P[2] + P[3] * g2) * T.Fz0))) / (1 + P[4] * g2), By = Ky / (T.Cy * Dy), yb = By * b, yg = (P[5] + P[6] * d) * Fz / (T.Cg * Dy) * g;
  const Fy0 = Dy * Math.sin(T.Cy * at(yb - Ey * (yb - at(yb))) + T.Cg * at(yg - T.Eg * (yg - at(yg))));
  const K0 = P[0] * T.Fz0 * Math.sin(P[1] * at(Fz / (P[2] * T.Fz0))), y0 = K0 / (T.Cy * D0) * b, F00 = D0 * Math.sin(T.Cy * at(y0 - Math.min(0.99, T.pEy[0]) * (y0 - at(y0))));
  const Gx = Math.max(0, Math.cos(1.1231 * at(13.476 / Math.sqrt(1 + 128.9 * k * k) * b))), Gy = Math.max(0, Math.cos(1.0533 * at(7.7856 / Math.sqrt(1 + 66.74 * b * b) * k)));   // avanti e di lato si dividono la stessa presa
  const q = T.qB, D = T.qD, E = T.qE, Bt = (q[0] + q[1] * d) * Math.max(0.1, 1 + q[2] * ag + q[3] * g2), Dt = Fz * (T.R0 / T.Fz0) * (D[0] + D[1] * d) * (1 + D[2] * ag + D[3] * g2), q1 = Kx * k / K0, yt = Bt * Math.sqrt(b * b + q1 * q1) * (sb || 1), Et = Math.min(0.99, (E[0] + E[1] * d) * (1 + E[2] * g * 0.63662 * at(Bt * T.Ct * b))), c1 = 1 / Math.sqrt(1 + b * b);
  const br = b + (T.qH[0] + T.qH[1] * d) * g, Dr = Fz * T.R0 * ((D[4] + D[5] * d) * g + (D[6] + D[7] * d) * g * ag) * c1;
  o.Fx = Gx * Fx0; o.Fy = Gy * Fy0; o.Ky = Math.max(Math.abs(Ky), 500); o.Mz = -Dt * Math.cos(T.Ct * at(yt - Et * (yt - at(yt)))) * c1 * Gy * F00 + Dr / Math.sqrt(1 + (q[4] + q[5] * By * T.Cy) ** 2 * (br * br + q1 * q1));
}
// più pezzi rigidi in uno: massa, baricentro [0, y, z] e inerzia [xx, yy, zz, yz]. Sono tutti simmetrici rispetto al piano della moto
function unisci(L) {
  let m = 0, y = 0, z = 0; for (const b of L) { m += b.m; y += b.m * b.y; z += b.m * b.z; } y /= m; z /= m; const I = [0, 0, 0, 0];
  for (const b of L) { const a = b.y - y, c = b.z - z; I[0] += b.I[0] + b.m * (a * a + c * c); I[1] += b.I[1] + b.m * c * c; I[2] += b.I[2] + b.m * a * a; I[3] += b.I[3] - b.m * a * c; } return { m, y, z, I };
}
export class Due extends Telaio {
  constructor(mondo, D, guida = new GuidaDue()) {
    super(mondo, D, guida); const P = D.P, h = D.h, b = D.b, e = P.eps, se = Math.sin(e), ce = Math.cos(e), Y = (c) => c[1] - h, Z = (c) => c[0] - b, S = P.sterzo, V = P.perno, H = P.busto.perno, dI = ([r, be, im, p = 0]) => [be, im, r, p];
    const foL = ([r, be, im]) => [be, ce * ce * im + se * se * r, se * se * im + ce * ce * r, ce * se * (r - im)], pz = (q, o, I) => ({ m: q.m, y: q.c[1] - o[1], z: q.c[0] - o[0], I }), ruo = (w) => [w.Ia, w.Id, w.Id, 0];   // l'avantreno ha gli assi lungo la forcella
    const o = [b, h]; this.corpi = [unisci([pz(P.telaio, o, dI(P.telaio.I))]), null, unisci([pz(P.avan, S, foL(P.avan.I))]), unisci([pz(P.fod, S, foL(P.fod.I)), pz(P.ra, S, ruo(P.ra))]), unisci([pz(P.braccio, V, dI(P.braccio.I)), pz(P.rp, V, ruo(P.rp))]), unisci([pz(P.busto, H, dI(P.busto.I))])];
    // assi e agganci dei pezzi, nel riferimento di chi li porta. Lo sterzo è inclinato all'indietro di e; la torsione gira attorno all'asse perpendicolare
    this.ax0 = new Float64Array([0, 0, 0, 0, se, ce, 0, ce, -se, 0, ce, -se, 1, 0, 0, 0, 0, -1]); this.of0 = new Float64Array([0, 0, 0, 0, Y(S), Z(S), 0, 0, 0, 0, 0, 0, 0, Y(V), Z(V), 0, Y(H), Z(H)]);
    this.hub = [[3, P.ra.c[1] - S[1], P.ra.c[0] - S[0], P.ra.Ia, GIRA], [4, P.rp.c[1] - V[1], P.rp.c[0] - V[0], P.rp.Ia, GIRP]];   // mozzi: su che pezzo, dove, inerzia attorno all'asse, grado
    this.bac = [P.bacino.m, Y(P.bacino.c), Z(P.bacino.c)]; const ct = P.catena; if (ct) this.pig = [ct.x - b, ct.z - h];
    this.L = new Float64Array(54); for (const k of ['O', 'W', 'U', 'B', 'E', 'A', 'WF', 'WM']) this[k] = new Float64Array(18); this.gu = new Float64Array(N); this.acG = new Float64Array(N); this.ac0 = new Float64Array(N); this.Q = new Float64Array(N); this.M = new Float64Array(N * N); this.qj = new Float64Array(6); this.Jw = new Float64Array(9); this.Jv = new Float64Array(9); this.Lb = new Float64Array(3);
    this.po = new Float64Array(9);   // bacino: di lato, su, avanti; poi velocità e accelerazioni
    this.ruote.forEach((r, i) => Object.assign(r, { R: i ? P.Rp + r.W / r.D.kt : P.Ra + r.W / r.D.kt, b: 0, k: 0, b0: 0, k0: 0, Mz: 0, Ky: 1, ax: new Float64Array(3), pz: new Float64Array(3) }));
    this.eF = this.eF || new Float64Array(6); this.vis = { del: 0, forca: 0, forcellone: 0, busto: 0, bustoAv: 0, lat: 0, su: 0, Tman: 0, piede: 1 }; this.F0 = this.M0 = 0; this.due13 = true; this.riposa();
    this.R.set([1, 0, 0, 0, 1, 0, 0, 0, 1]); this.Fx = this.Fy = this.Fz = this.Mx = this.My = this.Mz = 0; this.fermaQ = true; this.calcola(1 / 480); this.fermaQ = false; this.F0 = this.Q[FORCA]; this.M0 = this.Q[BRACCIO];   // precarichi: seduti e fermi la moto sta come nel disegno
    this.matrice(); this.riposa();
  }
  // tutti i pezzi al loro posto, fermi fra loro
  riposa() {
    this.qj.fill(0); this.gu.fill(0); this.ac0.fill(0); this.acG.fill(0); this.po.fill(0); this.pronto = false; this.caduta = false; this.sfi = -999; this.Tm0 = 0; this.Tst = 0; this.bRef = 0; this.cedK = 1; this.Mas = this.Mal = this.Mim = this.campo = 0;
    for (const r of this.ruote) { r.b = r.k = r.b0 = r.k0 = 0; r.del = 0; r.x = 0; r.Tb = 0; }
  }
  azzera() { super.azzera(); if (this.qj) { this.riposa(); this.eF.fill(0); } }
  metti(x, z, yaw, y = null, v = 0) { super.metti(x, z, yaw, y, v); for (const r of this.ruote) r.om = v / (r.r - r.W / r.D.kt);
    const D = this.D, M = D.mot, w = Math.abs(v) / D.post.r * 30 / Math.PI * D.fin; if (M && v > 2) { if (D.cvt) this.cvt = clamp(M.cvt * 0.72 / Math.max(1, w), D.cvt[1], D.cvt[0]); else { let i = 1; while (i < D.marce.length && w * D.marce[i - 1] > M.max * 0.5) i++; this.marcia = i; } this.rpm = clamp(w * (D.cvt ? this.cvt : D.marce[this.marcia - 1]), M.min, M.max); } return this; }   // messa giù in corsa: marcia e giri già giusti, o il motore freddo inchioda la ruota dietro
  get del() { return this.qj[2]; }
  get phid() { const R = this.R, l = Math.hypot(R[6], R[8]) || 1; return -(this.om[0] * R[6] + this.om[2] * R[8]) / l; }   // quanto in fretta si piega
  // sotto le ruote si guarda dove la gomma tocca, non sotto il mozzo: piegati sono una ventina di centimetri di differenza
  terreno() {
    const R = this.R, si = clamp(-R[1], -0.9, 0.9), c = Math.max(0.35, R[4]); for (const r of this.ruote) r.x = this.caduta ? 0 : -(r.R - r.D.tondo) * si / c; super.terreno(); this.ruote[0].x = this.ruote[1].x = 0;
  }
  coricato() { return this.caduta && Math.abs(this.R[1]) > 0.8; }   // le gomme di taglio, solo quando è a terra: una sportiva in piega passa i 53 gradi e rotola ancora
  // ---- pali e oggetti presi con un fianco. In pianta la moto è un rettangolo largo come il manubrio, ma davanti di duro c'è solo la ruota (CUORE): il resto sono specchi, leve, gomiti
  // e ginocchia, che si piegano. Un palo che passa lì frena un po' e spinge di lato, senza girarla: un rettangolo rigido in quel punto la farebbe ruotare su sé stessa
  dilato(X, Z, r) { const g = this.sg, a = X - this.p[0], b = Z - this.p[2], l = a * g[1] - b * g[0], c = (g[4] + g[5]) / 2; F_.f = a * g[0] + b * g[1]; F_.s = l > c ? 1 : -1; F_.d = Math.abs(l - c); F_.w = (g[5] - g[4]) / 2; F_.duro = F_.d - r < CUORE; return F_; }   // f: quanto avanti, s: da che parte, d: quanto di lato, w: mezza larghezza
  palo(c, h) {
    const W = this.w, q = c.c; if (this.caduta || !c.b || c.b.car || !W.abbatti || !(this.vel > 2.5 || c.b.mass < 0.05)) return super.palo(c, h); const g = this.sg || sagoma(this), p = this.p, y = p[1]; if (y + g[7] < (c.y0 ?? -1e9) || y + g[6] + 0.05 > (c.y1 ?? 1e9)) return;
    // si abbatte: porta via velocità secondo quanto è preso in pieno, e la botta passa dalla ruota o dalle braccia, quindi vicino al mezzo
    const F = this.dilato(q[0], q[1], q[2]), e = F.w + q[2] - F.d; if (e <= 0 || F.f > g[3] + q[2] || F.f < g[2] - q[2]) return; const mo = clamp((c.b.mass || 0.02) * 900, 4, 260), k = mo / (mo + this.m), n = clamp(e / F.w, 0.1, 1), l = (g[4] + g[5]) / 2 + F.s * Math.min(F.d, F.w) * n * 0.3, J = -k * n * this.m, v = this.v, V = this.vel; W.abbatti(c, this);
    this.urto(p[0] + g[0] * F.f + g[1] * l, y - this.h * 0.1, p[2] + g[1] * F.f - g[0] * l, v[0] * J, 0, v[2] * J); this.eventi.push({ t: 'oggetto', v: V * k * n, x: q[0], z: q[1] });
  }
  tondo(C, X, Z, r, h, y0, y1, c) {
    if (this.caduta || C && C.S > 0) return super.tondo(C, X, Z, r, h, y0, y1, c); const g = this.sg, F = this.dilato(X, Z, r), e = F.w + r - F.d; if (F.duro && this.sfi < this.n - 40) return super.tondo(C, X, Z, r, h, y0, y1, c); if (e <= 0 || F.f > g[3] + r || F.f < g[2] - r) return 0;   // sfi: quando ha cominciato a passare di fianco resta di fianco, anche se la coda gli si avvicina
    this.sfi = this.n; const v = this.v, m = this.m, q = Math.min(1, e / (F.w - CUORE + 0.02)), va = v[0] * g[0] + v[2] * g[1], vl = (v[0] * g[1] - v[2] * g[0]) * F.s, L = m * clamp((vl + Math.min(0.8, e * 6)) * 14, 0, 11) * Math.min(1, e * 30), A = -m * q * clamp(va * (1.2 + 0.05 * Math.abs(va)), -25, 25), l = -L * F.s, fx = g[0] * A + g[1] * l, fz = g[1] * A - g[0] * l;
    this.forza(fx, 0, fz, this.p[0], this.p[1], this.p[2]); const J = Math.hypot(fx, fz) * h; this.bF = (this.bF || 0) + J; this.toc[0] = 1; this.strV = Math.max(this.strV || 0, Math.abs(va)); if (J > (this.bM || 0)) { const b = this.bP || (this.bP = new Float64Array(6)); this.bM = J; b[0] = X; b[1] = this.p[1]; b[2] = Z; b[3] = -F.s * g[1]; b[4] = F.s * g[0]; b[5] = Math.abs(va); } return Math.abs(L) + 1;
  }
  // posizioni, velocità e accelerazioni «di trascinamento» di ogni pezzo (quelle che ha anche quando i gradi non accelerano)
  cinematica() {
    const L = this.L, O = this.O, W = this.W, U = this.U, B = this.B, E = this.E, A = this.A, R = this.R, u = this.gu, a0 = this.ax0, f0 = this.of0, q = this.qj, po = this.po;
    L[0] = R[0]; L[1] = R[3]; L[2] = R[6]; L[3] = R[1]; L[4] = R[4]; L[5] = R[7]; L[6] = R[2]; L[7] = R[5]; L[8] = R[8]; O[0] = O[1] = O[2] = 0; U[0] = u[0]; U[1] = u[1]; U[2] = u[2]; W[0] = u[3]; W[1] = u[4]; W[2] = u[5]; for (let i = 0; i < 3; i++) B[i] = E[i] = 0;   // O: posizioni rispetto a p
    for (let i = 1; i < 6; i++) {
      const j = PAR[i], J = j * 9, K = j * 3, I = i * 9, k = i * 3, r0 = L[J], r1 = L[J + 1], r2 = L[J + 2], r3 = L[J + 3], r4 = L[J + 4], r5 = L[J + 5], r6 = L[J + 6], r7 = L[J + 7], r8 = L[J + 8], qd = u[5 + i];
      const x = a0[k], y = a0[k + 1], z = a0[k + 2], ax = r0 * x + r1 * y + r2 * z, ay = r3 * x + r4 * y + r5 * z, az = r6 * x + r7 * y + r8 * z; A[k] = ax; A[k + 1] = ay; A[k + 2] = az;
      let fx = f0[k], fy = f0[k + 1], fz = f0[k + 2]; if (i === 5) { fx += po[0]; fy += po[1]; fz += po[2]; } let rx = r0 * fx + r1 * fy + r2 * fz, ry = r3 * fx + r4 * fy + r5 * fz, rz = r6 * fx + r7 * fy + r8 * fz; const wx = W[K], wy = W[K + 1], wz = W[K + 2], ex = E[K], ey = E[K + 1], ez = E[K + 2];
      if (i === 3) { rx += ax * q[3]; ry += ay * q[3]; rz += az * q[3]; for (let n = 0; n < 9; n++) L[I + n] = L[J + n]; W[k] = wx; W[k + 1] = wy; W[k + 2] = wz; E[k] = ex; E[k + 1] = ey; E[k + 2] = ez; }
      else {
        const s = Math.sin(q[i]), c = Math.cos(q[i]), t = 1 - c; for (let n = 0; n < 3; n++) { const vx = L[J + n], vy = L[J + 3 + n], vz = L[J + 6 + n], d = (ax * vx + ay * vy + az * vz) * t; L[I + n] = vx * c + (ay * vz - az * vy) * s + ax * d; L[I + 3 + n] = vy * c + (az * vx - ax * vz) * s + ay * d; L[I + 6 + n] = vz * c + (ax * vy - ay * vx) * s + az * d; }
        W[k] = wx + ax * qd; W[k + 1] = wy + ay * qd; W[k + 2] = wz + az * qd; E[k] = ex + (wy * az - wz * ay) * qd; E[k + 1] = ey + (wz * ax - wx * az) * qd; E[k + 2] = ez + (wx * ay - wy * ax) * qd;
      }
      let cx = wy * rz - wz * ry, cy = wz * rx - wx * rz, cz = wx * ry - wy * rx, bx = B[K] + ey * rz - ez * ry + wy * cz - wz * cy, by = B[K + 1] + ez * rx - ex * rz + wz * cx - wx * cz, bz = B[K + 2] + ex * ry - ey * rx + wx * cy - wy * cx;
      if (i === 3) { bx += 2 * qd * (wy * az - wz * ay); by += 2 * qd * (wz * ax - wx * az); bz += 2 * qd * (wx * ay - wy * ax); cx += ax * qd; cy += ay * qd; cz += az * qd; }
      if (i === 5) { const a = r0 * po[3] + r1 * po[4] + r2 * po[5], b = r3 * po[3] + r4 * po[4] + r5 * po[5], c = r6 * po[3] + r7 * po[4] + r8 * po[5]; bx += 2 * (wy * c - wz * b) + r0 * po[6] + r1 * po[7] + r2 * po[8]; by += 2 * (wz * a - wx * c) + r3 * po[6] + r4 * po[7] + r5 * po[8]; bz += 2 * (wx * b - wy * a) + r6 * po[6] + r7 * po[7] + r8 * po[8]; cx += a; cy += b; cz += c; }
      O[k] = O[K] + rx; O[k + 1] = O[K + 1] + ry; O[k + 2] = O[K + 2] + rz; U[k] = U[K] + cx; U[k + 1] = U[K + 1] + cy; U[k + 2] = U[K + 2] + cz; B[k] = bx; B[k + 1] = by; B[k + 2] = bz;
    }
  }
  // una forza e un momento sul pezzo i, nel punto r rispetto a p
  su(i, fx, fy, fz, rx, ry, rz, mx, my, mz) { const k = i * 3, F = this.WF, M = this.WM; F[k] += fx; F[k + 1] += fy; F[k + 2] += fz; M[k] += ry * fz - rz * fy + mx; M[k + 1] += rz * fx - rx * fz + my; M[k + 2] += rx * fy - ry * fx + mz; }
  ruota(i, h) {
    const r = this.ruote[i], T = r.D, H = this.hub[i], l = H[0], J = l * 9, k = l * 3, L = this.L, O = this.O, W = this.W, U = this.U, Q = this.Q, p = this.p, om = this.gu[H[4]], rho = T.tondo, R = r.R;
    const ax = L[J], ay = L[J + 3], az = L[J + 6], hx = O[k] + L[J + 1] * H[1] + L[J + 2] * H[2], hy = O[k + 1] + L[J + 4] * H[1] + L[J + 5] * H[2], hz = O[k + 2] + L[J + 7] * H[1] + L[J + 8] * H[2]; r.ax[0] = ax; r.ax[1] = ay; r.ax[2] = az; r.pz[0] = hx; r.pz[1] = hy; r.pz[2] = hz;
    if (this.fermaQ) { this.su(l, 0, r.W, 0, hx, 0, hz, 0, 0, 0); return; }
    const nl = 1 / Math.sqrt(1 + r.gx * r.gx + r.gz * r.gz), nx = -r.gx * nl, ny = nl, nz = -r.gz * nl, na = ax * nx + ay * ny + az * nz;
    let fx = ay * nz - az * ny, fy = az * nx - ax * nz, fz = ax * ny - ay * nx; const fl = 1 / (Math.sqrt(fx * fx + fy * fy + fz * fz) || 1); fx *= fl; fy *= fl; fz *= fl; const sx = ny * fz - nz * fy, sy = nz * fx - nx * fz, sz = nx * fy - ny * fx, ux = fy * az - fz * ay, uy = fz * ax - fx * az, uz = fx * ay - fy * ax;
    const q = R - rho, Cx = hx - ux * q, Cy = hy - uy * q, Cz = hz - uz * q, pen = rho - (p[1] + Cy - r.g0 - r.gx * (p[0] + Cx - r.gX) - r.gz * (p[2] + Cz - r.gZ)) * ny, wx = W[k], wy = W[k + 1], wz = W[k + 2], ox = O[k], oy = O[k + 1], oz = O[k + 2];
    const vx = U[k] + wy * (Cz - oz) - wz * (Cy - oy), vy = U[k + 1] + wz * (Cx - ox) - wx * (Cz - oz), vz = U[k + 2] + wx * (Cy - oy) - wy * (Cx - ox), g = -Math.asin(na < -1 ? -1 : na > 1 ? 1 : na), Vx = vx * fx + vy * fy + vz * fz, Vy = vx * sx + vy * sy + vz * sz, d = rho - pen; r.aria = pen <= 0; r.gam = g; r.vx = Vx; r.vy = Vy;
    let N = 0, Mb = 0; const gx = Cx - nx * d, gy = Cy - ny * d, gz = Cz - nz * d; r.cx = p[0] + gx; r.cy = p[1] + gy; r.cz = p[2] + gz;
    // oltre i 3 centimetri la gomma arriva verso il cerchio: più dura, e soprattutto mangia la botta invece di restituirla
    if (pen > 0) N = Math.max(0, T.kt * pen * (1 + Math.max(0, pen - 0.03) * 20) - T.ct * (1 + Math.max(0, pen - 0.03) * 200) * (vx * nx + vy * ny + vz * nz)); r.N = N;
    if (N > 1) {
      const rx = gx - hx, ry = gy - hy, rz = gz - hz, V0 = vx - wy * (Cz - gz) + wz * (Cy - gy) + (ay * rz - az * ry) * om, V1 = vy - wz * (Cx - gx) + wx * (Cz - gz) + (az * rx - ax * rz) * om, V2 = vz - wx * (Cy - gy) + wy * (Cx - gx) + (ax * ry - ay * rx) * om, sl = -(V0 * fx + V1 * fy + V2 * fz);   // striscio in avanti: + spinge
      const Vn = Math.max(Math.abs(Vx), 0.6 * Math.abs(om) * R), mu = T.G.mu * (this.presaK || 1) * r.presa * (r.sciv || 1), S = T.G.sig;   // sciv: la gomma che slitta tiene meno (DERIVA in js/telaio_due_guida.js)
     
      // la gomma si deforma prima di tirare: ci vuole un po' di strada (S), e da fermi è una molla che tiene
      const ab = this.pronto, sly = ab ? 1.5 * Vy - 0.5 * r.b0 : Vy, slx = ab ? 1.5 * sl - 0.5 * r.k0 : sl, Ly = Math.max(0.05, r.Ky * (S[0] + S[1] * Vn + S[2] * Vn * Vn)), Lx = 0.08, cy = h * Vn / Ly, cx = h * Vn / Lx, ky = cy > 1e-4 ? (1 - Math.exp(-cy)) / cy : 1, kx = cx > 1e-4 ? (1 - Math.exp(-cx)) / cx : 1; r.b0 = Vy; r.k0 = sl;
      if (!this.sonda) { r.b = clamp(r.b - (sly + Vn * r.b) / Ly * ky * h, -1.6, 1.6); r.k = clamp(r.k + (slx - Vn * r.k) / Lx * kx * h, -3, 3); }
      gomma(T.G, N, r.k, at(r.b), clamp(g, -1.25, 1.25), mu, r); if (this.sonda) { r.dbt = -(Vy + Vn * r.b) / Math.max(0.05, r.Ky * (S[0] + S[1] * Vn + S[2] * Vn * Vn)); r.dkt = (sl - Vn * r.k) / Lx; } let X = r.Fx, Y = r.Fy; if (Vn < 4) { const c = T.smorza * (1 - Vn / 4), M = 1.3 * mu * N; X = clamp(X + c * sl, -M, M); Y = clamp(Y - c * Vy, -M, M); r.Fx = X; r.Fy = Y; }
      const Fx = nx * N + sx * Y + fx * X, Fy = ny * N + sy * Y + fy * X, Fz = nz * N + sz * Y + fz * X, Mz = r.Mz * Math.min(1, Vn / 1.5); this.su(l, Fx, Fy, Fz, gx, gy, gz, nx * Mz, ny * Mz, nz * Mz);
      Mb = ax * (ry * Fz - rz * Fy + nx * Mz) + ay * (rz * Fx - rx * Fz + ny * Mz) + az * (rx * Fy - ry * Fx + nz * Mz); r.mu = 1.3 * mu; r.ro = Math.hypot(r.k / T.kp, r.b / T.ap);
    } else { r.Fx = r.Fy = r.Mz = 0; r.b *= 0.95; r.k *= 0.95; r.b0 = Vy; r.k0 = 0; r.ro = 0; r.dbt = r.dkt = 0; }
    r.kap = N > 1 ? r.k : 0; r.alf = at(r.b); r.Tt = Mb; r.ux = r.k * 0.08; r.uy = r.b * 0.15;
    // la ruota gira: asfalto, motore, freno. Il freno tiene fino alla sua coppia e non rovescia mai il giro
    let M = Mb; if (i && r.Tm) { if (this.pig) this.catena(r, hx, hy, hz, ax, ay, az, Q); else { Q[GIRP] += r.Tm; } M += r.Tm; } Q[H[4]] += Mb; const fre = r.Tb + N * T.rol * R; if (fre > 0) Q[H[4]] += clamp(-M - om * H[3] / h * 0.6, -fre, fre);
  }
  // il tiro della catena: col gas tira il ramo di sopra, in rilascio quello di sotto. È lui a far lavorare il retro quando si apre e si chiude
  catena(r, hx, hy, hz, ax, ay, az, Q) {
    const L = this.L, ct = this.D.P.catena, x = L[1] * this.pig[1] + L[2] * this.pig[0], y = L[4] * this.pig[1] + L[5] * this.pig[0], z = L[7] * this.pig[1] + L[8] * this.pig[0]; let dx = x - hx, dy = y - hy, dz = z - hz; const l = Math.sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l;
    const ux = dy * az - dz * ay, uy = dz * ax - dx * az, uz = dx * ay - dy * ax, t = r.Tm >= 0 ? 1 : -1, s = (ct.Rc - ct.Rp) / l, c = Math.sqrt(1 - s * s), ex = dx * c - ux * t * s, ey = dy * c - uy * t * s, ez = dz * c - uz * t * s, nx = ey * az - ez * ay, ny = ez * ax - ex * az, nz = ex * ay - ey * ax, T = Math.abs(r.Tm) / ct.Rc, a = t * ct.Rc, b = t * ct.Rp;
    this.su(4, ex * T, ey * T, ez * T, hx + nx * a, hy + ny * a, hz + nz * a, 0, 0, 0); this.su(0, -ex * T, -ey * T, -ez * T, x + nx * b, y + ny * b, z + nz * b, 0, 0, 0); Q[GIRP] += a * (ax * (ny * ez - nz * ey) + ay * (nz * ex - nx * ez) + az * (nx * ey - ny * ex)) * T;
  }
  // la frizione di js/telaio.js calcola la coppia giusta per un passo di Eulero; qui il passo è 1,5 volte questa meno mezza volta quella di prima, e a gas parzializzato la spinta
  // tremerebbe da un passo all'altro (fino a 1600 N, e mezza spinta persa). I parastrappi del mozzo la smorzano: 3 millesimi di secondo
  trasmetti(h) { super.trasmetti(h); if (this.caduta) return; const r = this.ruote[1]; r.Tm = this.Tm0 += (r.Tm - this.Tm0) * 0.5; }
  // forze e accelerazioni di questo istante (in acG). Fx..Mz hanno già dentro quel che arriva da fuori sul telaio
  calcola(h) {
    const D = this.D, P = D.P, Q = this.Q, u = this.gu, q = this.qj, WF = this.WF, WM = this.WM; WF.fill(0); WM.fill(0); Q.fill(0); this.cinematica(); this.ruota(0, h); this.ruota(1, h);
    if (!this.fermaQ) {
      Q[STER] += this.Tst - P.cSter * u[STER] * this.cedK; const ol = Math.abs(q[2]) - P.fineS; if (ol > 0) Q[STER] -= (3000 * ol + 25 * u[STER] * seg(q[2])) * seg(q[2]);
      { const v = u[FORCA], k = P.forca, x = q[3]; let f = this.F0 + k.k * x + (v > 0 ? k.cc * (1 - 0.5 * this.ass) : k.cr) * v; if (f < 0 && x > -k.giu) f = 0; const e = x - k.su + 0.025; if (e > 0) f += (1 - 0.75 * this.ass) * (Math.min(k.fine * e * e, 2.2e5 * e) + (v > 0 ? 1500 * v : 0)); if (x < -k.giu) f += 1e5 * (x + k.giu) + 800 * v; Q[FORCA] -= f; }
      { const v = u[BRACCIO], k = P.mono, x = q[4]; let f = this.M0 + k.k * x * (1 + k.prog * x) + (v > 0 ? k.cc * (1 - 0.5 * this.ass) : k.cr) * v; if (x > k.su) f += (1 - 0.75 * this.ass) * k.k * 12 * (x - k.su) * clamp(1 + 1.5 * v, 0.3, 2);   // il tampone di gomma rende solo un terzo di quel che prende: se no dopo un salto rimbalza
        if (x < -k.giu) f = k.k * 12 * (x + k.giu) + k.cr * v; Q[BRACCIO] -= f; }
      Q[BUSTO] -= P.busto.k * (q[5] - this.bRef) + P.busto.cs * u[BUSTO]; Q[TORS] -= P.kTors * q[1] + P.cTors * u[TORS];
      // l'albero motore che gira, sul telaio
      { const L = this.L, H = P.Imot * this.rpm * 0.10472, x = L[0] * H, y = L[3] * H, z = L[6] * H; this.su(0, 0, 0, 0, 0, 0, 0, -(u[4] * z - u[5] * y), -(u[5] * x - u[3] * z), -(u[3] * y - u[4] * x)); }
    }
    WF[0] += this.Fx; WF[1] += this.Fy; WF[2] += this.Fz; WM[0] += this.Mx; WM[1] += this.My; WM[2] += this.Mz; this.massa(); return this.risolvi();
  }
  // matrice delle masse e forze d'inerzia: un giro su ogni pezzo, sommando a chi lo porta
  massa() {
    const M = this.M, Q = this.Q, L = this.L, O = this.O, W = this.W, B = this.B, E = this.E, A = this.A, WF = this.WF, WM = this.WM, Jw = this.Jw, Jv = this.Jv, gr = G, u = this.gu; M.fill(0); let ms = 0, sx = 0, sy = 0, sz = 0;
    for (let c = 0; c < 6; c++) {
      const bac = c === 1, i = bac ? 0 : c, C = this.corpi[c], J = i * 9, K = i * 3; let m, rx, ry, rz, Ixx = 0, Iyy = 0, Izz = 0, Ixy = 0, Ixz = 0, Iyz = 0, bx, by, bz; const wx = W[K], wy = W[K + 1], wz = W[K + 2], ex = E[K], ey = E[K + 1], ez = E[K + 2], r0 = L[J], r1 = L[J + 1], r2 = L[J + 2], r3 = L[J + 3], r4 = L[J + 4], r5 = L[J + 5], r6 = L[J + 6], r7 = L[J + 7], r8 = L[J + 8];
      if (bac) { const b = this.bac, po = this.po, x = po[0], y = b[1] + po[1], z = b[2] + po[2]; m = b[0]; rx = r0 * x + r1 * y + r2 * z; ry = r3 * x + r4 * y + r5 * z; rz = r6 * x + r7 * y + r8 * z; }
      else { m = C.m; rx = r1 * C.y + r2 * C.z; ry = r4 * C.y + r5 * C.z; rz = r7 * C.y + r8 * C.z; }
      const tx = wy * rz - wz * ry, ty = wz * rx - wx * rz, tz = wx * ry - wy * rx; bx = B[K] + ey * rz - ez * ry + wy * tz - wz * ty; by = B[K + 1] + ez * rx - ex * rz + wz * tx - wx * tz; bz = B[K + 2] + ex * ry - ey * rx + wx * ty - wy * tx;
      if (bac) { const po = this.po, a = r0 * po[3] + r1 * po[4] + r2 * po[5], b = r3 * po[3] + r4 * po[4] + r5 * po[5], d = r6 * po[3] + r7 * po[4] + r8 * po[5]; bx += 2 * (wy * d - wz * b) + r0 * po[6] + r1 * po[7] + r2 * po[8]; by += 2 * (wz * a - wx * d) + r3 * po[6] + r4 * po[7] + r5 * po[8]; bz += 2 * (wx * b - wy * a) + r6 * po[6] + r7 * po[7] + r8 * po[8]; }
      const ox = O[K], oy = O[K + 1], oz = O[K + 2], px = ox + rx, py = oy + ry, pz = oz + rz, Fx = -m * bx, Fy = -m * (by + gr), Fz = -m * bz; let Tx = 0, Ty = 0, Tz = 0;
      if (!bac) {
        const I = C.I, a = I[0], b = I[1], d = I[2], g = I[3], y0 = b * r1 + g * r2, y1 = b * r4 + g * r5, y2 = b * r7 + g * r8, z0 = g * r1 + d * r2, z1 = g * r4 + d * r5, z2 = g * r7 + d * r8; Ixx = a * r0 * r0 + y0 * r1 + z0 * r2; Iyy = a * r3 * r3 + y1 * r4 + z1 * r5; Izz = a * r6 * r6 + y2 * r7 + z2 * r8; Ixy = a * r0 * r3 + y0 * r4 + z0 * r5; Ixz = a * r0 * r6 + y0 * r7 + z0 * r8; Iyz = a * r3 * r6 + y1 * r7 + z1 * r8;
        const hx = Ixx * wx + Ixy * wy + Ixz * wz, hy = Ixy * wx + Iyy * wy + Iyz * wz, hz = Ixz * wx + Iyz * wy + Izz * wz; Tx = -(Ixx * ex + Ixy * ey + Ixz * ez + wy * hz - wz * hy); Ty = -(Ixy * ex + Iyy * ey + Iyz * ez + wz * hx - wx * hz); Tz = -(Ixz * ex + Iyz * ey + Izz * ez + wx * hy - wy * hx);
      }
      WF[K] += Fx; WF[K + 1] += Fy; WF[K + 2] += Fz; WM[K] += py * Fz - pz * Fy + Tx; WM[K + 1] += pz * Fx - px * Fz + Ty; WM[K + 2] += px * Fy - py * Fx + Tz;
      ms += m; sx += m * px; sy += m * py; sz += m * pz; M[42] += Ixx + m * (py * py + pz * pz); M[43] += Ixy - m * px * py; M[44] += Ixz - m * px * pz; M[56] += Iyy + m * (px * px + pz * pz); M[57] += Iyz - m * py * pz; M[70] += Izz + m * (px * px + py * py);
      const S = CAT[c === 1 ? 0 : c], n = S.length; for (let a = 0; a < n; a++) {
        const l = S[a], k = l * 3, ax = A[k], ay = A[k + 1], az = A[k + 2], j = 5 + l, e = a * 3; let vx, vy, vz, ix, iy, iz; if (l === 3) { vx = ax; vy = ay; vz = az; Jw[e] = Jw[e + 1] = Jw[e + 2] = 0; ix = iy = iz = 0; }
        else { const qx = px - O[k], qy = py - O[k + 1], qz = pz - O[k + 2]; vx = ay * qz - az * qy; vy = az * qx - ax * qz; vz = ax * qy - ay * qx; Jw[e] = ax; Jw[e + 1] = ay; Jw[e + 2] = az; ix = Ixx * ax + Ixy * ay + Ixz * az; iy = Ixy * ax + Iyy * ay + Iyz * az; iz = Ixz * ax + Iyz * ay + Izz * az; }
        Jv[e] = vx; Jv[e + 1] = vy; Jv[e + 2] = vz; M[j] += m * vx; M[13 + j] += m * vy; M[26 + j] += m * vz; M[39 + j] += ix + m * (py * vz - pz * vy); M[52 + j] += iy + m * (pz * vx - px * vz); M[65 + j] += iz + m * (px * vy - py * vx); for (let b = 0; b <= a; b++) { const f = b * 3; M[(5 + S[b]) * 13 + j] += Jw[f] * ix + Jw[f + 1] * iy + Jw[f + 2] * iz + m * (Jv[f] * vx + Jv[f + 1] * vy + Jv[f + 2] * vz); }
      }
    }
    M[0] = M[14] = M[28] = ms; M[4] = sz; M[5] = -sy; M[16] = -sz; M[18] = sx; M[29] = sy; M[30] = -sx;
    // le ruote che girano: il giroscopio viene da qui, su piega, sterzo e imbardata insieme
    for (let w = 0; w < 2; w++) { const H = this.hub[w], l = H[0], k = l * 3, I = H[3], j = H[4], r = this.ruote[w].ax, x = r[0], y = r[1], z = r[2], Lw = I * u[j], a = W[k], b = W[k + 1], c = W[k + 2]; WM[k] -= (b * z - c * y) * Lw; WM[k + 1] -= (c * x - a * z) * Lw; WM[k + 2] -= (a * y - b * x) * Lw; Q[j] -= I * (x * E[k] + y * E[k + 1] + z * E[k + 2]); M[39 + j] = I * x; M[52 + j] = I * y; M[65 + j] = I * z; M[j * 14] = I; if (w) M[9 * 13 + j] = I * (A[12] * x + A[13] * y + A[14] * z); else { M[6 * 13 + j] = I * (A[3] * x + A[4] * y + A[5] * z); M[7 * 13 + j] = I * (A[6] * x + A[7] * y + A[8] * z); } }
    // dai pezzi ai gradi: ognuno porta a chi lo regge tutto quel che ha addosso
    for (let i = 5; i > 0; i--) { const k = i * 3, K = PAR[i] * 3, ax = A[k], ay = A[k + 1], az = A[k + 2], fx = WF[k], fy = WF[k + 1], fz = WF[k + 2], x = O[k], y = O[k + 1], z = O[k + 2], mx = WM[k], my = WM[k + 1], mz = WM[k + 2]; Q[5 + i] += i === 3 ? ax * fx + ay * fy + az * fz : ax * (mx - y * fz + z * fy) + ay * (my - z * fx + x * fz) + az * (mz - x * fy + y * fx); WF[K] += fx; WF[K + 1] += fy; WF[K + 2] += fz; WM[K] += mx; WM[K + 1] += my; WM[K + 2] += mz; }
    for (let i = 0; i < 3; i++) { Q[i] += WF[i]; Q[3 + i] += WM[i]; }
  }
  // Cholesky sul triangolo di sopra; M resta fattorizzata e serve anche alle botte istantanee (urto)
  risolvi() {
    const M = this.M; for (let i = 0; i < N; i++) { const ii = i * N; for (let j = i; j < N; j++) { let s = M[ii + j]; for (let k = 0; k < i; k++) { const a = M[k * N + i]; if (a !== 0) s -= a * M[k * N + j]; } if (i === j) M[ii + i] = Math.sqrt(s > 1e-9 ? s : 1e-9); else M[ii + j] = s / M[ii + i]; } } return this.sostituisci(this.Q, this.acG);
  }
  sostituisci(b, x) { const M = this.M; for (let i = 0; i < N; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= M[k * N + i] * x[k]; x[i] = s / M[i * N + i]; } for (let i = N - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < N; k++) s -= M[i * N + k] * x[k]; x[i] = s / M[i * N + i]; } return x; }
  prendi() { const u = this.gu, v = this.v, o = this.om, r = this.ruote; u[0] = v[0]; u[1] = v[1]; u[2] = v[2]; u[3] = o[0]; u[4] = o[1]; u[5] = o[2]; u[GIRA] = r[0].om; u[GIRP] = r[1].om; }   // da fuori possono averle cambiate
  passetto(h) {
    if (this.caduta) return super.passetto(h); if (this.guida && this.guida.caduto) { this.cade(); return super.passetto(h); }
    const e = this.eF; this.t += h; this.Fx = e[0]; this.Fy = e[1]; this.Fz = e[2]; this.Mx = e[3]; this.My = e[4]; this.Mz = e[5]; e.fill(0); this.prendi(); this.muri(h); this.assorbi(); this.fuX = this.Fx; this.fuY = this.Fy; this.fuZ = this.Fz; this.fuM = Math.abs(this.Mx) + Math.abs(this.My) + Math.abs(this.Mz);
    this.guida.passo(this, h, this.inp); this.trasmetti(h); this.aria();
    const R = this.R, l = Math.hypot(R[6], R[8]) || 1, fx = R[6] / l, fz = R[8] / l, D = this.D; if (this.Mas) { this.Mx -= fx * this.Mas; this.Mz -= fz * this.Mas; } if (this.Mal) { this.Mx += R[0] * this.Mal; this.My += R[1] * this.Mal; this.Mz += R[2] * this.Mal; } if (this.Mim) this.My += this.Mim;   // gli aiuti dichiarati di chi guida: piega (sinistra +), muso in giù, imbardata
    if (this.aFx) { const y = this.p[1] - 0.2; this.forza(this.aFx[0], 0, this.aFx[1], this.p[0], y, this.p[2]); }
    const a = this.calcola(h), u = this.gu, a0 = this.ac0, q = this.qj, p = this.p, v = this.v, om = this.om;
    if (this.campo) { const w = this.campo / Math.max(1, Math.hypot(v[0], v[2])); a[0] += v[2] * w; a[2] -= v[0] * w; }   // la mano che stringe le svolte in città (SVOLTE.mano): tira di lato ogni pezzo in parti uguali, come un peso. Né frena né spinge (m/s², sinistra +)
    if (!this.pronto) { a0.set(a); this.pronto = true; }
    for (let i = 0; i < 3; i++) { const b = a[i]; this.fs[i] = b; this.acc[i] += (b - this.acc[i]) * Math.min(1, h * 25); }
    for (let i = 0; i < N; i++) { const b = u[i] + (1.5 * a[i] - 0.5 * a0[i]) * h; a0[i] = a[i]; const m = (u[i] + b) / 2; u[i] = b; if (i < 3) p[i] += m * h; else if (i < 6) this.Lb[i - 3] = m * h; else if (i < 11) q[i - 5] += m * h; else { const r = this.ruote[i - 11]; r.gi = (r.gi + m * h) % 62.83185; } }
    for (let i = 0; i < 3; i++) { v[i] = u[i]; om[i] = u[3 + i] = clamp(u[3 + i], -16, 16); } const X = this.Lb, t = Math.sqrt(X[0] * X[0] + X[1] * X[1] + X[2] * X[2]), s = t > 1e-9 ? Math.sin(t / 2) / t : 0.5, c = Math.cos(t / 2), Q = this.q, x = X[0] * s, y = X[1] * s, z = X[2] * s, a1 = Q[0], b1 = Q[1], c1 = Q[2], d1 = Q[3];
    Q[0] = c * a1 + x * d1 + y * c1 - z * b1; Q[1] = c * b1 + y * d1 + z * a1 - x * c1; Q[2] = c * c1 + z * d1 + x * b1 - y * a1; Q[3] = c * d1 - x * a1 - y * b1 - z * c1; const n = 1 / Math.sqrt(Q[0] * Q[0] + Q[1] * Q[1] + Q[2] * Q[2] + Q[3] * Q[3]); Q[0] *= n; Q[1] *= n; Q[2] *= n; Q[3] *= n; this.matrice();
    const A = this.ruote[0], B = this.ruote[1], P = D.P; A.om = u[GIRA]; B.om = u[GIRP]; A.del = q[2]; A.s = q[3] * Math.cos(P.eps); A.sv = u[FORCA] * Math.cos(P.eps); B.s = q[4] * P.Lo; B.sv = u[BRACCIO] * P.Lo; this.FyT = A.Fy + B.Fy; this.NT = A.N + B.N; if (!Number.isFinite(p[0] + p[1] + p[2] + Q[3] + u[STER])) this.rotto = true;
  }
  aria() { const D = this.D, v = this.v, R = this.R, p = this.p, y = D.hAria, A = 0.61 * D.cda * (this.cdaK || 1) * Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); this.forza(-v[0] * A, -v[1] * A, -v[2] * A, p[0] + R[3] * y, p[1] + R[4] * y, p[2] + R[5] * y); }
  // a terra: da qui in poi è un corpo solo, con la velocità e il giro che aveva
  // l'estrapolazione (Adams-Bashforth) ha sempre mezzo passo di accelerazione in più: chi prosegue con Eulero la deve rendere, o a ogni caduta nascerebbe un po' di quantità di moto
  cade() { if (this.pronto) for (let i = 0; i < 3; i++) { this.v[i] -= this.ac0[i] / 960; this.om[i] -= this.ac0[3 + i] / 960; } this.caduta = true; this.Tst = 0; this.Mas = this.Mal = this.Mim = this.campo = 0; this.aMx = this.aMy = this.aMz = 0; this.aFx = null; this.po.fill(0); for (const r of this.ruote) { r.ux = r.uy = 0; r.s = clamp(r.s, -r.D.giu, r.D.su); r.sv = 0; r.Te = r.Tb = 0; } }
  // una botta istantanea: ogni pezzo la prende secondo il suo peso e come è attaccato agli altri
  urto(X, Y, Z, jx, jy, jz) {
    if (this.caduta || !this.pronto) return super.urto(X, Y, Z, jx, jy, jz); this.prendi(); const b = this.Q, a = X - this.p[0], y = Y - this.p[1], c = Z - this.p[2], u = this.gu; b.fill(0); b[0] = jx; b[1] = jy; b[2] = jz; b[3] = y * jz - c * jy; b[4] = c * jx - a * jz; b[5] = a * jy - y * jx; this.sostituisci(b, this.acG); for (let i = 0; i < N; i++) u[i] += this.acG[i]; for (let i = 0; i < 3; i++) { this.v[i] = u[i]; this.om[i] = u[3 + i]; } this.ruote[0].om = u[GIRA]; this.ruote[1].om = u[GIRP]; this.fuB = (this.fuB || 0) + Math.hypot(jx, jy, jz) / this.m; this.sveglia();
  }
  // quel che serve a disegnarla: ogni pezzo col suo movimento
  finisci(dt) { super.finisci(dt); if (!this.caduta && this.guida && this.guida.figura) this.guida.figura(this, dt); }
}
