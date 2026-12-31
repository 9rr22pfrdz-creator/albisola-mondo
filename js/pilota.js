// Chi guida la moto, con la guida nuova (palestra; PALESTRA.md): la posa di js/sella.js più il peso che si sposta. Entra in curva per primo (bacino
// e spalla interni) e la moto lo segue; si siede indietro per impennare, si butta avanti e poi si puntella per gli stoppie; la testa resta quasi dritta.
//   come HeroMoto di js/sella.js: ride(dt, car, gas, posa, forma, z), off()
import { HeroMoto } from 'palestra:sella';
import { manopole } from 'palestra:bikes';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), A = 0.29, B = 0.3, C = 0.44, D = 0.4, P = [0, 0, 0], R = [0, 0, 0];   // braccio, avambraccio, coscia, gamba (js/foot.js)
const giraX = (p, a) => { const c = Math.cos(a), s = Math.sin(a), y = p[1]; p[1] = y * c - p[2] * s; p[2] = y * s + p[2] * c; }, giraY = (p, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0]; p[0] = x * c + p[2] * s; p[2] = -x * s + p[2] * c; }, giraZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0]; p[0] = x * c - p[1] * s; p[1] = x * s + p[1] * c; };
function ossa(ox, oy, a, b, sg) {   // due ossa dalla giuntura (ox, oy, 0) al punto P, come in js/sella.js
  let x = P[0] - ox, y = P[1] - oy, z = P[2]; const l = Math.hypot(x, y, z) || 1e-3, d = clamp(l, 0.12, a + b - 0.003); x *= d / l; y *= d / l; z *= d / l;
  const be = sg * (Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))), qy = -a - b * Math.cos(be), ph = Math.asin(clamp(-x / qy, -1, 1)); let r = Math.atan2(z, y) - Math.atan2(-b * Math.sin(be), qy * Math.cos(ph)); while (r > 1.7) r -= 2 * Math.PI; while (r < 1.7 - 2 * Math.PI) r += 2 * Math.PI; R[0] = r; R[1] = ph; R[2] = be; return l;
}
export class Pilota extends HeroMoto {
  ride(dt, car, thr, Q, F, z) {
    super.ride(dt, car, thr, Q, F, z); const m = (n, v, k) => { this[n] = (this[n] || 0) + (v - (this[n] || 0)) * Math.min(1, dt * k); };
    m('kd', clamp(car.lean / 0.85, -1, 1) * 0.55 - (car.dem || 0) * clamp(Math.abs(car.u) / 9, 0, 1) * 0.45, 9);   // il corpo parte con la mano, la moto arriva dopo
    m('pz', car.peso || 0, 8); this.st = car.stp || 0; m('fr', clamp((car.kb || 0) * clamp(car.u / 5, 0, 1), 0, 1), 8);
    m('chino', clamp((Math.abs(car.u) - 22) / 25, 0, 1) * (Q.lean > 0.5 ? 1 : 0.6) * clamp(1 - (car.wh + this.st) * 3, 0, 1), 3); this.gr = manopole(F); this.gr[2] -= z;
  }
  posa() {
    if (this.pz === undefined || !this.gr) return super.posa(); const T = this.T, Q = this.Q, k = this.kd, g = this.giu, s = this.lato, J = this.HM.J, a = Math.abs(k), e = this.e, pz = this.pz, wh = this.wh, st = this.st, M = this.gr, hx = 0.12 * k + 0.05 * s * g;
    let hz = pz < 0 ? 0.13 * pz : 0.1 * pz * (1 - this.fr); hz -= 0.1 * this.fr * clamp(pz + 0.4, 0, 1) + 0.16 * clamp(st * 1.6, 0, 1); T.hy = Q.seat - 0.02 * a + 0.05 * clamp(Math.abs(pz) - 0.3, 0, 1) + 0.05 * clamp(st * 2, 0, 1);
    T.lean = Q.lean + this.pt.dl * e + 0.08 * this.ax + 0.05 * a + 0.32 * this.chino + (pz > 0 ? 0.3 * pz * (1 - this.fr) : 0.1 * pz) + 0.45 * wh - 0.5 * st - 0.1 * this.fr; T.hz = -0.24 * k; T.chestZ = 0.16 * k; T.cu = 0.06 * a + 0.12 * this.chino;
    // le mani restano sulle manopole: se il braccio non ci arriva, il busto si avvicina
    const mano = (i) => { P[0] = i * (this.pt.m[0] + (M[0] - this.pt.m[0]) * e) - hx; P[1] = this.pt.m[1] + (M[1] - this.pt.m[1]) * e - T.hy; P[2] = this.pt.m[2] + (M[2] - this.pt.m[2]) * e - hz; giraX(P, -T.lean); giraZ(P, -T.hz); P[1] -= 0.1; giraX(P, -T.cu); giraY(P, -T.chestZ); return Math.hypot(P[0] - i * 0.255, P[1] - 0.43, P[2]); };
    for (let n = 0; n < 34 && Math.max(mano(-1), mano(1)) > A + B - 0.012; n++) { T.lean += 0.03; hz += 0.006; }
    T.head = -T.lean * 0.8 - T.cu * 0.8 + 0.1 * a - 0.5 * wh + 0.45 * st; T.hdy = clamp(0.42 * k, -0.55, 0.55); J.hips.position.x = hx; J.hips.position.z = hz; J.head.rotation.z = 0.32 * k + 0.12 * clamp(this.k, -1, 1);
    for (let i = -1; i < 2; i += 2) {
      mano(i); ossa(i * 0.255, 0.43, A, B, -1); if (i < 0) { T.la = R[0]; T.lz = R[1]; T.lf = R[2]; } else { T.ra = R[0]; T.rz = R[1]; T.rf = R[2]; }
      const w = i === s ? g : 0, p = this.pt.p; P[0] = i * (p[0] + (0.34 - p[0]) * w + 0.1 * clamp(i * k, 0, 1)) - hx; P[1] = p[1] + (0.1 - p[1]) * w - T.hy + 0.12 * Math.sin(Math.PI * w) * w; P[2] = p[2] + (0.14 - p[2]) * w - hz; giraX(P, -T.lean); giraZ(P, -T.hz); ossa(i * 0.1, -0.02, C, D, 1);
      if (i < 0) { T.ll = R[0]; T.llz = R[1]; T.lk = R[2]; } else { T.rl = R[0]; T.rlz = R[1]; T.rk = R[2]; }
    }
    return T;
  }
  off() { if (this.on) this.HM.J.hips.position.z = 0; super.off(); this.kd = this.fr = this.chino = 0; this.pz = undefined; }
}
