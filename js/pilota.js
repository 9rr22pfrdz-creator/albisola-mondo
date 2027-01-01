// Chi guida la moto, con la guida nuova (palestra; PALESTRA.md): come sta in sella dipende dalla velocità (richiesta dell'utente, 31-12-2026).
//   · piano: è la moto ad andare giù, lui resta quasi dritto rispetto al terreno: braccio interno steso, quello esterno piegato col gomito alto
//   · a velocità medie piega insieme alla moto e basta
//   · fortissimo: bacino fuori dalla sella e busto giù all'interno, ginocchio aperto; torna al centro con la levetta e passa dall'altra parte alzandosi appena
// Bacino, busto e testa si decidono nello spazio della moto con l'inclinazione che devono avere davvero, poi mani e piedi tornano su manopole e pedane.
// Il peso avanti e indietro resta: si siede indietro per impennare, si butta avanti e si puntella per gli stoppie.
//   come HeroMoto di js/sella.js: ride(dt, car, gas, posa, forma, z), off(). È solo da vedere: la strada della moto non cambia
import { Quaternion, Vector3, Euler, Matrix4 } from 'three';
import { HeroMoto } from './sella.js?v=gt102';
import { manopole } from './bikes.js?v=gt102';
export const PILOTA = {   // valori scelti dall'utente il 31-12-2026
  dritto: 0.85,     // andando piano, quanta della piega della moto il busto non segue (1: resta del tutto verticale)
  piano: 75,        // km/h oltre cui non resta più dritto (lo è del tutto sotto metà)
  sporge: 0.55,     // quanto tira fuori il bacino e si butta giù andando forte
  forte: 125 };     // km/h da cui comincia a sporgersi (del tutto 55 km/h più su)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, A = 0.29, B = 0.3, C = 0.44, D = 0.4;   // braccio, avambraccio, coscia, gamba (js/foot.js)
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), q1 = new Quaternion(), q2 = new Quaternion(), qB = new Quaternion(), qC = new Quaternion(), qT = new Quaternion(), qi = new Quaternion(), O = new Vector3(), P = new Vector3(), G = new Vector3(), U = new Vector3(), E = new Euler();
// rotazione nello spazio della moto: chino in avanti di p, girato di y (verso +x), poi inclinato di r verso +x
const verso = (q, p, y, r) => q.setFromAxisAngle(Z, -r).multiply(q1.setFromAxisAngle(Y, y)).multiply(q2.setFromAxisAngle(X, p));
// due ossa da (ox, oy, 0) al punto P, come in js/sella.js; giro: quanto gomito o ginocchio ruotano attorno alla linea fra giuntura e punto. Angoli in E, piega resa
function ossa(ox, oy, a, b, sg, giro) {
  U.set(P.x - ox, P.y - oy, P.z); const l = U.length() || 1e-3, d = clamp(l, 0.12, a + b - 0.003); U.multiplyScalar(1 / l); const x = U.x * d, y = U.y * d, z = U.z * d;
  const be = sg * (Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))), qy = -a - b * Math.cos(be), ph = Math.asin(clamp(-x / qy, -1, 1)); let r = Math.atan2(z, y) - Math.atan2(-b * Math.sin(be), qy * Math.cos(ph)); while (r > 1.7) r -= 2 * Math.PI; while (r < 1.7 - 2 * Math.PI) r += 2 * Math.PI;
  E.set(r, 0, ph); if (giro) { E.setFromQuaternion(q2.setFromEuler(E).premultiply(q1.setFromAxisAngle(U, giro))); if (E.x - r > Math.PI) E.x -= 2 * Math.PI; else if (r - E.x > Math.PI) E.x += 2 * Math.PI; } return be;
}
// il braccio dalla spalla (ox, oy, 0) alla mano in P, col gomito dalla parte (px, py, pz): una formula sola e senza salti anche con la mano vicina alla spalla
const V1 = new Vector3(), V2 = new Vector3(), V3 = new Vector3(), M4 = new Matrix4();
function braccio(ox, oy, px, py, pz, x0) {
  U.set(P.x - ox, P.y - oy, P.z); const d = clamp(U.length(), 0.12, A + B - 0.003); U.normalize(); const c = clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1);
  V1.set(px, py, pz); V1.addScaledVector(U, -V1.dot(U)).normalize(); V2.copy(U).multiplyScalar(c).addScaledVector(V1, Math.sqrt(1 - c * c)).normalize();   // V2: dalla spalla al gomito
  V3.copy(U).addScaledVector(V2, -U.dot(V2)); if (V3.lengthSq() < 1e-8) V3.copy(V1).negate(); V3.normalize(); V2.negate(); V1.crossVectors(V2, V3); E.setFromRotationMatrix(M4.makeBasis(V1, V2, V3)); if (E.x - x0 > Math.PI) E.x -= 2 * Math.PI; else if (x0 - E.x > Math.PI) E.x += 2 * Math.PI;
  return -(Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1)));
}
export class Pilota extends HeroMoto {
  ride(dt, car, thr, Q, F, z) {
    super.ride(dt, car, thr, Q, F, z); this.dt = dt; const m = (n, v, k) => { this[n] = (this[n] || 0) + (v - (this[n] || 0)) * Math.min(1, dt * k); }, v = Math.abs(car.u) * 3.6, W = PILOTA, sportivo = Q.seat > 0.9 ? 1 : 0.35;   // sugli scooter ci si sporge poco
    this.L = clamp(car.lean, -1.25, 1.25); this.piano = 1 - sst(W.piano * 0.45, Math.max(1, W.piano), v); m('fo', sst(W.forte, W.forte + 55, v) * W.sporge * sportivo, 3);
    const x = 0.5 * clamp(car.lean / 0.7, -1, 1) - 0.5 * clamp(car.dem || 0, -1, 1), S = Math.sign(x) * sst(0.1, 0.6, Math.abs(x)), s0 = this.sp || 0; m('sp', S, 7); m('vs', Math.min(1, Math.abs(this.sp - s0) / Math.max(dt, 1e-3) / 4), 12);   // da che parte si sporge: la levetta e la piega insieme
    m('kd', clamp(car.lean / 0.85, -1, 1) * 0.6 - (car.dem || 0) * clamp(Math.abs(car.u) / 9, 0, 1) * 0.4, 9);   // spalle e testa partono con la mano
    m('pz', car.peso || 0, 8); this.st = car.stp || 0; m('fr', clamp((car.kb || 0) * clamp(car.u / 5, 0, 1), 0, 1), 8);
    m('chino', clamp((Math.abs(car.u) - 22) / 25, 0, 1) * (Q.lean > 0.5 ? 1 : 0.6) * clamp(1 - (car.wh + this.st) * 3, 0, 1), 3); this.gr = manopole(F); this.gr[2] -= z;
  }
  posa() {
    if (this.pz === undefined || !this.gr) return super.posa(); const T = this.T, Q = this.Q, L = this.L, k = this.kd, g = this.giu, s = this.lato, J = this.HM.J, a = Math.abs(k), e = this.e, pz = this.pz, wh = this.wh, st = this.st, M = this.gr, pt = this.pt, h = this.sp * this.fo, ah = Math.abs(h), pia = this.piano * (1 - ah), Lp = L * pia, ap = Math.min(1, Math.abs(Lp) / 0.8), int = Math.sign(L) || 1;
    // il bacino: piano si siede sul bordo alto della sella, forte esce verso l'interno; cambiando lato si alza un attimo
    const hx = 0.02 * k - 0.075 * clamp(Lp / 0.8, -1, 1) + 0.17 * h + 0.05 * s * g; let hz = pz < 0 ? 0.13 * pz : 0.1 * pz * (1 - this.fr); hz -= 0.1 * this.fr * clamp(pz + 0.4, 0, 1) + 0.16 * clamp(st * 1.6, 0, 1) + 0.02 * ah;
    T.hy = Q.seat - 0.02 * a - 0.045 * ah + 0.05 * this.vs * Math.min(1, this.fo) + 0.05 * clamp(Math.abs(pz) - 0.3, 0, 1) + 0.05 * clamp(st * 2, 0, 1);
    let lean = Q.lean + pt.dl * e + 0.08 * this.ax + 0.04 * a + 0.32 * this.chino + 0.1 * ah + (pz > 0 ? 0.3 * pz * (1 - this.fr) : 0.1 * pz) + 0.45 * wh - 0.5 * st - 0.1 * this.fr, su = PILOTA.dritto * Lp; const cu = 0.06 * a + 0.12 * this.chino + 0.06 * ah;
    // inclinazione rispetto alla moto (su: verso l'esterno). Se un braccio non arriva alla manopola prima ci si china, poi si resta meno dritti
    const mano = (i) => { G.set(i * (pt.m[0] + (M[0] - pt.m[0]) * e), pt.m[1] + (M[1] - pt.m[1]) * e, pt.m[2] + (M[2] - pt.m[2]) * e); P.copy(G).sub(O).applyQuaternion(qi.copy(qC).invert()); return Math.hypot(P.x - i * 0.255, P.y - 0.43, P.z); };
    const busto = () => { verso(qB, lean, 0.05 * h, -0.45 * su + 0.02 * k + 0.1 * h); verso(qC, lean + cu, 0.1 * k * (1 - ap) - 0.3 * ap * int + 0.12 * h, -su + 0.03 * k + 0.15 * h); O.set(hx, T.hy, hz).add(P.set(0, 0.1, 0).applyQuaternion(qB)); };
    busto(); for (let n = 0; n < 40 && Math.max(mano(-1), mano(1)) > A + B - 0.012; n++) { lean += 0.025; hz += 0.005; if (n > 7) su *= 0.95; busto(); }
    // la testa: quasi dritta rispetto al terreno e girata dove si va; il collo arriva fino a un certo punto
    verso(qT, 0.2 * (lean + cu) + 0.1 * a - 0.5 * wh + 0.45 * st, clamp(0.42 * k + 0.1 * h, -0.55, 0.55), -L * (0.72 + 0.1 * pia)); const an = qC.angleTo(qT); if (an > 1.2) qT.slerp(qC, 1 - 1.2 / an);
    const r = Math.min(1, (this.dt || 1 / 60) * T.r), F = this.dy || (this.dy = {}), dir = (o, n, ax, v) => { F[n] = F[n] === undefined ? v : F[n] + (v - F[n]) * r; o.rotation[ax] = F[n]; };   // i canali che js/foot.js non conosce, con la stessa dolcezza degli altri
    E.setFromQuaternion(qB); T.lean = E.x; dir(J.hips, 'by', 'y', E.y); T.hz = E.z; qi.copy(qB).invert(); E.setFromQuaternion(q1.copy(qi).multiply(qC)); T.cu = E.x; T.chestZ = E.y; dir(J.chest, 'cz', 'z', E.z); E.setFromQuaternion(q1.copy(qC).invert().multiply(qT)); T.head = E.x; T.hdy = E.y; dir(J.head, 'tz', 'z', E.z);
    J.hips.position.x = hx; J.hips.position.z = hz;
    for (let i = -1; i < 2; i += 2) {
      const d = clamp(i * k, 0, 1), f = clamp(-i * k, 0, 1), hi = clamp(i * h, 0, 1.4), est = clamp(-i * Lp / 0.8, 0, 1);   // d: lato interno, f: esterno
      mano(i); let be = braccio(i * 0.255, 0.43, i * (0.4 + 0.4 * this.chino + 0.9 * est + 0.4 * hi), -1 + 0.6 * est, -0.35, (i < 0 ? T.la : T.ra) || 0); if (i < 0) { T.la = E.x; T.lz = E.z; T.lf = be; dir(J.la, 'ly', 'y', E.y); } else { T.ra = E.x; T.rz = E.z; T.rf = be; dir(J.ra, 'ry', 'y', E.y); }
      const w = i === s ? g : 0, p = pt.p; P.set(i * (p[0] + (0.34 - p[0]) * w + 0.03 * d), p[1] + (0.1 - p[1]) * w + 0.12 * Math.sin(Math.PI * w) * w, p[2] + (0.14 - p[2]) * w); P.x -= hx; P.y -= T.hy; P.z -= hz; P.applyQuaternion(qi.copy(qB).invert());
      let gi = (1 - w) * (0.2 * d * (1 - pia) + 0.35 * clamp(i * Lp / 0.8, 0, 1) + 0.85 * Math.min(1, hi) - 0.12 * f);
      for (let n = 0; n < 12; n++) {   // il ginocchio si apre fino a sfiorare l'asfalto, non oltre
        be = ossa(i * 0.1, -0.02, C, D, 1, -i * gi); if (gi <= 0) break; G.set(0, -C, 0).applyEuler(E); G.x += i * 0.1; G.y -= 0.02; G.applyQuaternion(qB); const y = (G.y + T.hy) * Math.cos(L) - (G.x + hx) * Math.sin(L); if (y > 0.1) break; gi = Math.max(0, gi - 0.08);
      }
      be = ossa(i * 0.1, -0.02, C, D, 1, -i * gi); if (i < 0) { T.ll = E.x; T.llz = E.z; T.lk = be; dir(J.ll, 'gy', 'y', E.y); } else { T.rl = E.x; T.rlz = E.z; T.rk = be; dir(J.rl, 'dy', 'y', E.y); }
    }
    return T;
  }
  off() { if (this.on) { const J = this.HM.J; J.hips.position.z = 0; J.chest.rotation.z = 0; for (const n of ['hips', 'la', 'ra', 'll', 'rl']) J[n].rotation.y = 0; } super.off(); this.kd = this.fr = this.chino = this.sp = this.vs = this.fo = 0; this.dy = null; this.pz = undefined; }
}
