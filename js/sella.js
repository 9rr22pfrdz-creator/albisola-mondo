// In sella a moto e scooter (gt63): il pilota si muove col mezzo. In piega sposta il bacino e il busto verso l'interno e tiene la testa più
// dritta, girata dove si va; frenando si puntella sulle braccia, accelerando si abbassa, impennando si tiene in avanti; da fermo mette giù un
// piede (nella sgommata quello interno, che fa da perno). Le mani stanno sulle manopole (js/bikes.js), i piedi dove li mette la
// posa ferma di RIDE (js/main.js), da cui si parte salendo e a cui si torna scendendo. Le biciclette hanno la loro pedalata (js/bicycles.js)
import { manopole } from './bikes.js?v=gt102';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), A = 0.29, B = 0.3, C = 0.44, D = 0.4;   // braccio, avambraccio, coscia, gamba (js/foot.js)
const P = [0, 0, 0], R = [0, 0, 0];
const giraX = (p, a) => { const c = Math.cos(a), s = Math.sin(a), y = p[1]; p[1] = y * c - p[2] * s; p[2] = y * s + p[2] * c; };
const giraY = (p, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0]; p[0] = x * c + p[2] * s; p[2] = -x * s + p[2] * c; };
const giraZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0]; p[0] = x * c - p[1] * s; p[1] = x * s + p[1] * c; };
// due ossa dalla giuntura (ox, oy, 0) al punto P: rotazione x, rotazione z, gomito o ginocchio (in R)
function ossa(ox, oy, a, b, sg) {
  let x = P[0] - ox, y = P[1] - oy, z = P[2]; const l = Math.hypot(x, y, z) || 1e-3, d = clamp(l, 0.12, a + b - 0.003); x *= d / l; y *= d / l; z *= d / l;
  const be = sg * (Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))), qy = -a - b * Math.cos(be), ph = Math.asin(clamp(-x / qy, -1, 1)); let r = Math.atan2(z, y) - Math.atan2(-b * Math.sin(be), qy * Math.cos(ph));
  while (r > 1.7) r -= 2 * Math.PI; while (r < 1.7 - 2 * Math.PI) r += 2 * Math.PI; R[0] = r; R[1] = ph; R[2] = be;
}
// dove stanno mani (m) e caviglie (p) nella posa ferma, nello spazio del pilota, lato +x (l'altro è lo specchio); g le manopole vere, dl quanto ci si
// deve piegare in più perché le braccia ci arrivino
function punti(Q, F, z) {
  P[0] = 0; P[1] = -B; P[2] = 0; giraX(P, -Q.el); P[1] -= A; giraZ(P, 0.12); giraX(P, -Q.arm); P[0] += 0.255; P[1] += 0.53; giraX(P, Q.lean); const m = [P[0], P[1] + Q.seat, P[2]];
  P[0] = 0; P[1] = -D; P[2] = 0; giraX(P, Q.knee); P[1] -= C; giraX(P, -Q.thigh); P[0] += 0.1; P[1] -= 0.02; giraX(P, Q.lean); const p = [P[0] + 0.03, P[1] + Q.seat, P[2]], g = manopole(F); g[2] -= z;
  let dl = 0; while (dl < 0.45 && Math.hypot(g[0] - 0.255, Q.seat + 0.53 * Math.cos(Q.lean + dl) - g[1], g[2] - 0.53 * Math.sin(Q.lean + dl)) > 0.545) dl += 0.02; return { m, p, g, dl };
}
export class HeroMoto {
  constructor(hero, HM) {
    this.hero = hero; this.HM = HM; this.on = false; this.giu = 0; this.lato = 1; this.tilt = 0; this.ax = 0; this.k = 0; this.Q = null; this.pt = null;
    this.T = { lean: 0, hy: 0, head: 0, chestZ: 0, cu: 0, hz: 0, hdy: 0, la: 0, ra: 0, lf: 0, rf: 0, lz: 0, rz: 0, az: 0.12, ll: 0, rl: 0, llz: 0, rlz: 0, lk: 0, rk: 0, r: 40 };
    this.clip = () => this.posa();
  }
  // Q posa di RIDE, F forma del mezzo, z dove sta la sella
  ride(dt, car, thr, Q, F, z) {
    if (Q !== this.Q) { this.Q = Q; this.pt = punti(Q, F, z); } if (!this.on) this.e = 0; this.on = true; this.e = Math.min(1, this.e + dt * 3); const sp = Math.abs(car.u), bo = car.boOn && car.bo > 0.2;
    const f = !car.air && (bo || sp < 0.5 && car.wh < 0.05 && thr < 0.1) ? 1 : 0; if (this.giu < 0.05) this.lato = bo ? (car.dem > 0.1 ? -1 : 1) : 1; else if (bo && car.dem * this.lato > 0.2) { this.giu = Math.max(0, this.giu - dt * 9); }
    if (!(bo && car.dem * this.lato > 0.2)) this.giu += (f - this.giu) * Math.min(1, dt * (f ? 6 : 8));
    this.tilt = -0.07 * this.lato * this.giu * (bo ? 0.4 : 1); this.ax += (clamp((car.lastAx || 0) / 10, -1, 1) - this.ax) * Math.min(1, dt * 7); this.k = clamp(car.lean / 0.85, -1, 1); this.wh = car.wh; this.dem = car.dem; this.hero.clip = this.clip;
  }
  posa() {
    const T = this.T, Q = this.Q, k = this.k, a = Math.abs(k), g = this.giu, s = this.lato, J = this.HM.J, hx = 0.085 * k + 0.05 * s * g;   // k > 0: piega a sinistra (+x)
    T.lean = Q.lean + 0.1 * Math.max(0, this.ax) + 0.1 * Math.min(0, this.ax) * (Q.lean > 0.5 ? 1.6 : 1) + 0.05 * a + 0.3 * this.wh; T.hy = Q.seat - 0.015 * a; T.hz = -0.2 * k; T.chestZ = 0.12 * k; T.cu = 0.06 * a;
    T.head = -T.lean * 0.8 - T.cu * 0.8 + 0.12 * a - 0.25 * this.wh; T.hdy = clamp(0.32 * k - 0.12 * this.dem, -0.5, 0.5); J.hips.position.x = hx; J.head.rotation.z = 0.36 * k;
    const { m, p, g: M, dl } = this.pt, e = this.e; T.lean += dl * e; T.head -= dl * e * 0.8;
    for (let i = -1; i < 2; i += 2) {   // −1: J.la e J.ll, lato −x; +1: lato +x
      P[0] = i * (m[0] + (M[0] - m[0]) * e) - hx; P[1] = m[1] + (M[1] - m[1]) * e - T.hy; P[2] = m[2] + (M[2] - m[2]) * e; giraX(P, -T.lean); giraZ(P, -T.hz); P[1] -= 0.1; giraX(P, -T.cu); giraY(P, -T.chestZ); ossa(i * 0.255, 0.43, A, B, -1);
      if (i < 0) { T.la = R[0]; T.lz = R[1]; T.lf = R[2]; } else { T.ra = R[0]; T.rz = R[1]; T.rf = R[2]; }
      const w = i === s ? g : 0; P[0] = i * (p[0] + (0.34 - p[0]) * w) - hx; P[1] = p[1] + (0.1 - p[1]) * w - T.hy + 0.12 * Math.sin(Math.PI * w) * w; P[2] = p[2] + (0.14 - p[2]) * w; giraX(P, -T.lean); giraZ(P, -T.hz); ossa(i * 0.1, -0.02, C, D, 1);
      if (i < 0) { T.ll = R[0]; T.llz = R[1]; T.lk = R[2]; } else { T.rl = R[0]; T.rlz = R[1]; T.rk = R[2]; }
    }
    return T;
  }
  // la stessa posa da fermi, col piede del lato giu a terra, per chi sale e scende (js/board.js): una copia, le anche e la testa le rimette a posto off()
  ferma(Q, F, z, lato, giu = 1) { if (Q !== this.Q) { this.Q = Q; this.pt = punti(Q, F, z); } this.k = this.ax = this.wh = this.dem = 0; this.e = 1; this.lato = lato; this.giu = giu; const J = this.HM.J, x = J.hips.position.x, h = J.head.rotation.z, T = { ...this.posa() }; J.hips.position.x = x; J.head.rotation.z = h; return T; }
  // appena salito: le mani sono già sulle manopole e il piede è già a terra
  salito(lato) { this.on = true; this.e = 1; this.giu = 1; this.lato = lato; this.k = this.ax = 0; }
  off() {
    if (!this.on) return; this.on = false; this.tilt = this.giu = 0; if (this.hero.clip === this.clip) this.hero.clip = null; this.HM.J.hips.position.x = 0; this.HM.J.head.rotation.z = 0;
  }
}
