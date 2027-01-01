// La fisica nuova dei veicoli (palestra di guida: strada.html, FISICA.md). Una sola per tutto: guida, salti, muri e ribaltamenti li fa lo stesso corpo, con
// le stesse forze. Non c'è un punto in cui si passa da un sistema all'altro. Non usa three.js: gira anche in Node (tools/prova_telaio.mjs).
//   · il veicolo è un corpo rigido nelle tre dimensioni, con il suo peso e quanto fatica a girare attorno ai tre assi
//   · ogni ruota ha molla, ammortizzatore, barra, fine corsa, una massa sua e una gomma che è a sua volta una molla
//   · la gomma spinge in proporzione a quanto striscia, fino a un massimo e poi meno; avanti e di lato si dividono la stessa presa; più è carica
//     meno rende; se è piegata (moto) spinge dalla parte della piega
//   · motore con la sua coppia e la sua inerzia, frizione, marce, differenziale; freni con una coppia massima. ABS, antipattinamento e stabilità
//     fanno quello che fanno sulle auto vere: tolgono freno o gas a una ruota
//   · contro i muri la lamiera cede come nelle prove d'urto: una forza che cresce con lo schiacciamento, e quello che si è schiacciato resta
// Assi del veicolo: x a sinistra, y in alto, z avanti. Mondo: y in alto; avanti = (sin yaw, 0, cos yaw). Sterzo, imbardata e piega positivi a sinistra.
// I numeri dei veicoli sono in js/telaio_dati.js; chi guida in js/telaio_auto.js e js/telaio_moto.js.
export const G = 9.81, PASSI = 480;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, vai = (v, w, d) => v + clamp(w - v, -d, d);

// ---------------------------------------------------------------- la gomma
// forza (0..1) secondo lo strisciamento s, 1 = dove la presa è massima. C decide quanto cala dopo, rig quanto è rigida prima
export function curva(s, C, rig) { const B = rig / C, x1 = Math.tan(Math.PI / 2 / C), E = (B - x1) / (B - Math.atan(B)), x = B * s; return Math.sin(C * Math.atan(x - E * (x - Math.atan(x)))); }
// l'inverso, sul tratto che sale: quanto deve strisciare per dare la parte f della presa
export function inversa(f, C, rig) { const q = Math.abs(f); if (q >= 0.999) return Math.sign(f); let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (curva(m, C, rig) < q) a = m; else b = m; } return Math.sign(f) * (a + b) / 2; }

class Ruota {
  constructor(t, x, z, ant, D) {
    this.ant = ant; this.x = x; this.z = z; this.D = D; this.r = D.r; this.lato = Math.sign(x); this.s = 0; this.sv = 0; this.om = 0; this.gi = 0; this.ux = 0; this.uy = 0; this.N = 0; this.Fx = 0; this.Fy = 0; this.Tt = 0; this.kap = 0; this.alf = 0; this.ro = 0; this.abs = 1; this.Tm = 0; this.Tb = 0; this.Te = 0;
    this.del = 0; this.g0 = 0; this.gx = this.gz = this.gX = this.gZ = 0; this.presa = 1; this.aria = false; this.vx = this.vy = 0; this.cx = this.cy = this.cz = 0; this.gam = 0;
  }
}

export class Telaio {
  // mondo: { suolo(x, z, y), vicini(x, z, r, lista), presa?(x, z), abbatti?(c, t), vivi?: altri Telai }; D: js/telaio_dati.js; guida: chi comanda (js/telaio_auto.js, js/telaio_moto.js)
  constructor(mondo, D, guida) {
    this.w = mondo; this.D = D; this.guida = guida; this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.om = [0, 0, 0]; this.R = new Float64Array(9); this.m = D.m; this.I = D.I; this.h = D.h; this.due = !!D.due;
    const a = D.a = D.wb * (1 - D.davanti), b = D.b = D.wb * D.davanti; this.a = a; this.b = b; this.d = [0, 0, 0]; this.dB = [0, 0, 0];   // d: di quanto chi guida ha spostato il baricentro
    this.ruote = this.due ? [new Ruota(this, 0, a, true, D.ant), new Ruota(this, 0, -b, false, D.post)] : [new Ruota(this, D.tf / 2, a, true, D.ant), new Ruota(this, -D.tf / 2, a, true, D.ant), new Ruota(this, D.tr / 2, -b, false, D.post), new Ruota(this, -D.tr / 2, -b, false, D.post)];
    const nf = this.due ? 1 : 2; for (const r of this.ruote) { const K = r.D; r.W = D.m * G * (r.ant ? D.davanti : 1 - D.davanti) / nf; const ms = r.W / G; r.k = ms * (2 * Math.PI * K.hz) ** 2; const c = 2 * ms * 2 * Math.PI * K.hz; r.cb = c * K.zb; r.cr = c * K.zr; r.y0 = -D.h + K.r - r.W / K.kt; }
    this.traente = this.ruote.filter((r) => D.traz === 'int' || (D.traz === 'ant') === r.ant); this.corpo(); this.azzera();
  }
  azzera() {
    Object.assign(this, { rpm: this.D.mot ? this.D.mot.min : 0, marcia: 1, cambio: 0, gas: 0, tc: 1, t: 0, colpo: 0, fermo: false, quieto: 0, Mx: 0, My: 0, Mz: 0, aMz: 0, aMy: 0, aMx: 0, bot: 0, tCam: 0, fm: 1 }); this.eventi = []; this.perm = new Float64Array(this.P.length); this.toc = new Uint8Array(this.P.length); this.vic = []; this.n = 0; this.acc = [0, 0, 0]; this.fs = [0, G, 0];
    for (const r of this.ruote) Object.assign(r, { s: 0, sv: 0, om: 0, ux: 0, uy: 0, N: r.W, Fx: 0, Fy: 0, Tt: 0, abs: 1, Te: 0, Tm: 0 });
  }
  metti(x, z, yaw, y = null, v = 0) {
    this.azzera(); const g = this.w.suolo(x, z, y === null ? 1e9 : y + 0.6), s = Math.sin(yaw), c = Math.cos(yaw), q = (e) => this.w.suolo(x + s * e, z + c * e, g + 0.6), A = q(this.a), B = q(-this.b), pi = -Math.atan2(A - B, this.a + this.b), l = this.due ? 0 : (this.w.suolo(x + c * 0.7, z - s * 0.7, g + 0.6) - this.w.suolo(x - c * 0.7, z + s * 0.7, g + 0.6)) / 1.4, ro = Math.atan(l);
    this.p = [x, (A * this.b + B * this.a) / (this.a + this.b) + this.h, z]; const qy = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], qx = [Math.sin(pi / 2), 0, 0, Math.cos(pi / 2)], qz = [0, 0, Math.sin(ro / 2), Math.cos(ro / 2)]; this.q = per(per(qy, qx), qz); this.v = [s * v, 0, c * v]; this.om = [0, 0, 0]; for (const r of this.ruote) r.om = v / r.r; this.matrice(); this.terreno(); if (this.guida && this.guida.azzera) this.guida.azzera(this); if (v > 1 && this.D.mot && this.D.marce) { let m = 1; while (m < this.D.marce.length && this.giri(m) > this.D.mot.max * 0.7) m++; this.marcia = m; this.rpm = this.giri(m); } return this;
  }
  giri(m = this.marcia) { let w = 0; for (const r of this.traente) w += r.om; return Math.abs(w / this.traente.length * this.rapporto(m)) * 30 / Math.PI; }
  rapporto(m = this.marcia) { const D = this.D; return m === 0 ? 0 : m < 0 ? -D.retro * D.fin : (D.cvt ? this.cvt || D.cvt[0] : D.marce[m - 1]) * D.fin; }
  // i punti della carrozzeria che toccano muri e terra: [x, y, z, rigidezza, di quale faccia]. y è dal suolo
  corpo() {
    const D = this.D, w = D.W / 2, f = D.muso, r = -D.coda, h = D.h, P = this.P = [], metti = (x, y, z, k, f) => P.push({ x, y: y - h, z, k, f });
    if (this.due) { const pe = 0.34 / Math.tan((D.piega + 17) * Math.PI / 180); for (const [x, y, z, k] of [[0, 0.45, f, 6e4], [0, 0.55, r, 4e4], [w, 0.98, 0.35, 3e4], [-w, 0.98, 0.35, 3e4], [pe, 0.34, 0.05, 5e4], [-pe, 0.34, 0.05, 5e4], [0.2, 0.75, -0.45, 4e4], [-0.2, 0.75, -0.45, 4e4], [0, 1.1, 0.3, 3e4], [0, D.H * 0.8, -0.3, 3e4]]) metti(x, y, z, k, 0); return; }
    const kf = D.rigida * D.m / 1400, y = D.y0 + 0.25; for (const x of [w * 0.92, 0, -w * 0.92]) { metti(x, y, f - (x ? 0.1 : 0), kf / 3, 1); metti(x, y, r + (x ? 0.1 : 0), kf / 3 * 0.8, 2); } for (const s of [1, -1]) for (const z of [f * 0.55, 0, r * 0.55]) metti(s * w, y + 0.15, z, kf / 4, 3);
    for (const s of [1, -1]) { metti(s * w * 0.72, D.H, D.tetto[0], 2.4e5, 4); metti(s * w * 0.72, D.H, D.tetto[1], 2.4e5, 4); metti(s * w * 0.9, D.y0 + (D.H - D.y0) * 0.5, f * 0.8, 2.4e5, 4); metti(s * w * 0.9, D.y0 + (D.H - D.y0) * 0.5, r * 0.85, 2.4e5, 4); }
    for (const s of [0.8, -0.8]) { metti(s * w, D.y0, f * 0.9, 2e5, 5); metti(s * w, D.y0, r * 0.9, 2e5, 5); metti(s * w, D.y0, 0, 2e5, 5); }
  }
  matrice() {
    const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + z * w); R[2] = 2 * (x * z - y * w);   // sinistra
    R[3] = 2 * (x * y - z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + x * w);   // alto
    R[6] = 2 * (x * z + y * w); R[7] = 2 * (y * z - x * w); R[8] = 1 - 2 * (x * x + y * y);   // avanti
  }
  get yaw() { return Math.atan2(this.R[6], this.R[8]); }
  get u() { const R = this.R, v = this.v, l = Math.hypot(R[6], R[8]) || 1; return (v[0] * R[6] + v[2] * R[8]) / l; }        // velocità in avanti e di lato (a sinistra), in piano
  get vl() { const R = this.R, v = this.v, l = Math.hypot(R[6], R[8]) || 1; return (v[0] * R[8] - v[2] * R[6]) / l; }
  get r() { return this.om[1]; }
  get vel() { return Math.hypot(this.v[0], this.v[2]); }
  get lean() { return Math.atan2(-this.R[1], this.R[4]); }   // positiva a sinistra
  get becco() { return Math.asin(clamp(this.R[7], -1, 1)); }   // muso in su positivo
  // sotto ogni ruota: quota e pendenza, guardando dove la gomma rotonda tocca davvero (un gradino la alza a poco a poco)
  terreno() {
    const R = this.R, p = this.p; for (const r of this.ruote) {
      const hx = p[0] + R[0] * r.x + R[3] * r.y0 + R[6] * (r.z - this.d[2]), hy = p[1] + R[1] * r.x + R[4] * r.y0 + R[7] * (r.z - this.d[2]), hz = p[2] + R[2] * r.x + R[5] * r.y0 + R[8] * (r.z - this.d[2]); let fx = R[6] * Math.cos(r.del) + R[0] * Math.sin(r.del), fz = R[8] * Math.cos(r.del) + R[2] * Math.sin(r.del); const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
      const lim = hy - r.r + 0.42, H = (a, b) => this.w.suolo(hx + fx * a + fz * b, hz + fz * a - fx * b, lim), q = r.r, h0 = H(0, 0), a1 = H(0.45 * q, 0), a2 = H(0.8 * q, 0), b1 = H(-0.45 * q, 0), b2 = H(-0.8 * q, 0), L = this.due ? 0.05 : 0.09, c1 = H(0, L), c2 = H(0, -L);
      const e1 = q * 0.107, e2 = q * 0.4, su = Math.max(h0, a1 - e1, a2 - e2, b1 - e1, b2 - e2, (c1 + c2) / 2), da = Math.max(a1, a2 - (e2 - e1)) - Math.max(b1, b2 - (e2 - e1)); let gx = clamp(da / (0.9 * q), -0.9, 0.9), gy = clamp((c1 - c2) / (2 * L), -0.6, 0.6); if (Math.abs(a1 + b1 - 2 * h0) > 0.05) gy *= 0.3;
      const sal = (this.due ? 2.4 : 5) * 4 / PASSI; r.g0 = this.n < 2 || Math.abs(su - r.g0) > 0.6 || su < r.g0 + sal ? su : r.g0 + sal; r.gX = hx;   // la gomma si deforma sullo spigolo: il gradino la alza svelto, ma non di colpo
      r.gZ = hz; r.gx = gx * fx + gy * fz; r.gz = gx * fz - gy * fx; r.presa = this.w.presa ? this.w.presa(hx, hz, h0) : 1;
    }
  }
  // un fotogramma
  passo(dt, inp) {
    if (this.fermo && !inp) { return; } this.inp = inp; const n = Math.max(1, Math.ceil(dt * PASSI - 1e-6)), h = dt / n, rag = Math.max(this.D.muso, this.D.coda) + 1 + this.vel * dt; this.vic.length = 0; this.w.vicini(this.p[0], this.p[2], rag, this.vic); this.colpo = Math.max(0, this.colpo - 30 * dt);
    for (let i = 0; i < n; i++) { if (this.n++ % 4 === 0) this.terreno(); this.passetto(h); }
    if (!inp) { const e = this.vel + Math.abs(this.om[0]) + Math.abs(this.om[1]) + Math.abs(this.om[2]); this.quieto = e < 0.06 ? this.quieto + dt : 0; if (this.quieto > 0.6) { this.fermo = true; this.v = [0, 0, 0]; this.om = [0, 0, 0]; } }
  }
  sveglia() { this.fermo = false; this.quieto = 0; }
  // una forza (x, y, z) nel punto (px, py, pz) del mondo
  forza(x, y, z, px, py, pz) { this.Fx += x; this.Fy += y; this.Fz += z; const a = px - this.p[0], b = py - this.p[1], c = pz - this.p[2]; this.Mx += b * z - c * y; this.My += c * x - a * z; this.Mz += a * y - b * x; }
  passetto(h) {
    const D = this.D, R = this.R, p = this.p, v = this.v, om = this.om, K = this.K; this.t += h; this.Fx = 0; this.Fy = -this.m * G; this.Fz = 0; this.Mx = this.My = this.Mz = 0; if (this.guida) this.guida.passo(this, h, this.inp); this.trasmetti(h);
    const d = this.d, V = this.ruote; let fl = 0, fu = 0;
    for (let i = 0; i < V.length; i++) {
      const r = V[i], T = r.D, lx = r.x - d[0], ly = r.y0 - d[1], lz = r.z - d[2], sy = ly + r.s, hx = p[0] + R[0] * lx + R[3] * sy + R[6] * lz, hy = p[1] + R[1] * lx + R[4] * sy + R[7] * lz, hz = p[2] + R[2] * lx + R[5] * sy + R[8] * lz;
      // terreno: un piano attorno al punto guardato
      const nl = 1 / Math.sqrt(1 + r.gx * r.gx + r.gz * r.gz), nx = -r.gx * nl, ny = nl, nz = -r.gz * nl, cd = Math.cos(r.del), sd = Math.sin(r.del), ax = R[0] * cd - R[6] * sd, ay = R[1] * cd - R[7] * sd, az = R[2] * cd - R[8] * sd, fx = R[6] * cd + R[0] * sd, fy = R[7] * cd + R[1] * sd, fz = R[8] * cd + R[2] * sd;
      const na = nx * ax + ny * ay + nz * az; let ux = nx - ax * na, uy = ny - ay * na, uz = nz - az * na; const ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul; const rc = T.tondo, q = r.r - rc, cx = hx - ux * q - nx * rc, cy = hy - uy * q - ny * rc, cz = hz - uz * q - nz * rc;
      const pen = (r.g0 + r.gx * (cx - r.gX) + r.gz * (cz - r.gZ) - cy) * ny, rx = cx - p[0], ry = cy - p[1], rz = cz - p[2], vx = v[0] + om[1] * rz - om[2] * ry, vy = v[1] + om[2] * rx - om[0] * rz, vz = v[2] + om[0] * ry - om[1] * rx, su = R[3] * nx + R[4] * ny + R[5] * nz;
      let N = 0, Fx = 0, Fy = 0, tx = 0, ty = 0, tz = 0, sx = 0, syy = 0, sz = 0; r.cx = cx; r.cy = cy; r.cz = cz; r.aria = pen <= 0;
      const fn = fx * nx + fy * ny + fz * nz; tx = fx - nx * fn; ty = fy - ny * fn; tz = fz - nz * fn; const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tl; ty /= tl; tz /= tl; sx = ny * tz - nz * ty; syy = nz * tx - nx * tz; sz = nx * ty - ny * tx;   // avanti e a sinistra, lungo il terreno
      const Vx = vx * tx + vy * ty + vz * tz, Vy = vx * sx + vy * syy + vz * sz, wr = r.om * r.r, Vn = Math.max(Math.abs(Vx), Math.abs(wr)); r.vx = Vx; r.vy = Vy; r.gam = -Math.asin(clamp(na, -1, 1));
      if (pen > 0) {
        N = Math.max(0, T.kt * pen * (1 + pen * 6) - T.ct * (vx * nx + vy * ny + vz * nz + r.sv * su)); const ecc = N / r.W - 1, mu = T.mu * (1 - T.sens * clamp(ecc, -0.9, 3)) * r.presa * (this.presaK || 1), ap = T.ap * (1 + 0.16 * clamp(ecc, -0.7, 2)), kp = T.kp;
        // la gomma si deforma prima di strisciare (ux, uy: metri di strada che ci vogliono)
        r.ux = (r.ux + h * (wr - Vx)) / (1 + h * Vn / T.sx); r.uy = (r.uy - h * Vy) / (1 + h * Vn / T.sy); let a = r.ux / T.sx, b = r.uy / T.sy; const cam = T.cam * Math.tan(clamp(r.gam, -1.2, 1.2)) * ap; let X = a / kp, Y = (b + cam) / ap, ro = Math.sqrt(X * X + Y * Y); const mx = lerp(1.15, 12, clamp((Vn - 0.3) / 1.5, 0, 1)), r0 = Math.hypot(a / kp, b / ap); if (r0 > mx) { const k = mx / r0; r.ux *= k; r.uy *= k; a *= k; b *= k; X = a / kp; Y = (b + cam) / ap; ro = Math.sqrt(X * X + Y * Y); }
        if (ro > 1e-6) {
          const C = ro > 0 ? (T.cx * Math.abs(X) + T.cy * Math.abs(Y)) / (Math.abs(X) + Math.abs(Y)) : T.cy, rg = (T.rx * Math.abs(X) + T.ry * Math.abs(Y)) / (Math.abs(X) + Math.abs(Y)), f = mu * N * curva(ro, C, rg) * (1 - T.slit * clamp((Vn - 8) / 40, 0, 1) * clamp(ro - 1, 0, 1)); let dx = X / ro, dy = Y / ro;
          if (ro > 1.2) { const k = clamp((ro - 1.2) / 2, 0, 1), l = Math.hypot(a, b + cam) || 1; dx = lerp(dx, a / l, k); dy = lerp(dy, (b + cam) / l, k); const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; }
          Fx = f * dx * T.lun; Fy = f * dy;
        }
        if (Vn < 6) { const k = (1 - Vn / 6), c = T.smorza * k; Fx += clamp(c * (wr - Vx), -mu * N * 0.5 * k, mu * N * 0.5 * k); Fy += clamp(-c * Vy, -mu * N * 0.5 * k, mu * N * 0.5 * k); const l = Math.hypot(Fx, Fy), M = mu * N * 1.08; if (l > M) { Fx *= M / l; Fy *= M / l; } }
        r.ro = ro; r.mu = mu;
      } else { r.ux *= 1 - Math.min(1, 20 * h); r.uy *= 1 - Math.min(1, 20 * h); r.ro = 0; }
      r.N = N; r.Fx = Fx; r.Fy = Fy; r.kap = (wr - Vx) / Math.max(Math.abs(Vx), 1.5); r.alf = Math.atan2(-Vy, Math.max(Math.abs(Vx), 1)); fl += Fy; fu += N;
      // la ruota gira: motore, freno, asfalto
      const I = T.I + (r.Im || 0), rot = N * T.rol * r.r, om0 = r.om; r.Tt = -Fx * r.r; let w = r.om + h * (r.Tm + r.Tt) / I; const fre = h * (r.Tb + rot) / I; w = Math.abs(w) <= fre ? 0 : w - Math.sign(w) * fre; r.om = w; r.gi = (r.gi + w * h) % 62.83185; const dw = (w - om0) / h * T.I, H = T.I * w;
      this.Mx -= ax * dw + om[1] * H * az - om[2] * H * ay; this.My -= ay * dw + om[2] * H * ax - om[0] * H * az; this.Mz -= az * dw + om[0] * H * ay - om[1] * H * ax;   // il contraccolpo della ruota che accelera, e il giroscopio
      // la molla: la ruota sale e scende, la scocca riceve
      const Gx = nx * N + tx * Fx + sx * Fy, Gy = ny * N + ty * Fx + syy * Fy, Gz = nz * N + tz * Fx + sz * Fy, lungo = Gx * R[3] + Gy * R[4] + Gz * R[5], o = this.due ? null : V[i ^ 1]; let S = r.W + r.k * r.s + (r.sv > 0 ? r.cb : r.cr) * r.sv + (o ? T.barra * (r.s - o.s) : 0);
      if (r.s > T.su) S += T.fine * (r.s - T.su) + 3 * r.cb * Math.max(0, r.sv); else if (r.s < -T.giu) S += T.fine * (r.s + T.giu);
      if (S < 0 && r.s > -T.giu) S = 0; S += (r.lato ? -Fy * r.lato * T.rc / (Math.abs(r.x)) : 0) + (r.ant ? -T.anti : T.anti) * Fx;
      r.sv += h * (lungo - S) / T.m; r.sv = clamp(r.sv, -9, 9); r.s += h * r.sv; if (r.s > T.su + 0.09) { r.s = T.su + 0.09; if (r.sv > 0) { S += r.sv * T.m / h * 0.4; r.sv = 0; } } r.S = S;
      const ex = Gx - R[3] * lungo, ey = Gy - R[4] * lungo, ez = Gz - R[5] * lungo; this.forza(ex, ey, ez, cx, cy, cz); const bo = -rc * (nx * ax + ny * ay + nz * az); this.forza(R[3] * S, R[4] * S, R[5] * S, hx + ax * bo, hy + ay * bo, hz + az * bo);   // bo: una gomma tonda piegata tocca di fianco, non sotto il mozzo
    }
    this.FyT = fl; this.NT = fu;
    { const s = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), A = 0.61 * D.cda * (this.cdaK || 1) * s, u = v[0] * R[6] + v[1] * R[7] + v[2] * R[8], q = 0.61 * u * u; this.forza(-v[0] * A, -v[1] * A, -v[2] * A, p[0] + R[3] * D.hAria, p[1] + R[4] * D.hAria, p[2] + R[5] * D.hAria); if (D.clf || D.clr) for (const [c, z] of [[D.clf, this.a], [D.clr, -this.b]]) this.forza(-R[3] * q * c, -R[4] * q * c, -R[5] * q * c, p[0] + R[6] * z, p[1] + R[7] * z, p[2] + R[8] * z); }
    this.muri(h);
    this.Mx += this.aMz * R[6] + this.aMx * R[0] + this.aMy * R[3]; this.My += this.aMz * R[7] + this.aMx * R[1] + this.aMy * R[4]; this.Mz += this.aMz * R[8] + this.aMx * R[2] + this.aMy * R[5]; if (this.aFx) { this.Fx += this.aFx[0]; this.Fz += this.aFx[1]; }
    const im = h / this.m; this.fs[0] = this.Fx / this.m; this.fs[1] = this.Fy / this.m; this.fs[2] = this.Fz / this.m; for (let i = 0; i < 3; i++) this.acc[i] += (this.fs[i] - this.acc[i]) * Math.min(1, h * 25); v[0] += this.Fx * im; v[1] += this.Fy * im; v[2] += this.Fz * im;
    // giro: nel riferimento del veicolo, dove quanto fatica a girare non cambia
    const I = this.I, wx = om[0] * R[0] + om[1] * R[1] + om[2] * R[2], wy = om[0] * R[3] + om[1] * R[4] + om[2] * R[5], wz = om[0] * R[6] + om[1] * R[7] + om[2] * R[8], Tx = this.Mx * R[0] + this.My * R[1] + this.Mz * R[2], Ty = this.Mx * R[3] + this.My * R[4] + this.Mz * R[5], Tz = this.Mx * R[6] + this.My * R[7] + this.Mz * R[8];
    const bx = clamp(wx + h * (Tx - (I[2] - I[1]) * wy * wz) / I[0], -14, 14), by = clamp(wy + h * (Ty - (I[0] - I[2]) * wz * wx) / I[1], -14, 14), bz = clamp(wz + h * (Tz - (I[1] - I[0]) * wx * wy) / I[2], -14, 14);
    om[0] = R[0] * bx + R[3] * by + R[6] * bz; om[1] = R[1] * bx + R[4] * by + R[7] * bz; om[2] = R[2] * bx + R[5] * by + R[8] * bz;
    p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h; const Q = this.q, e = h / 2, [x, y, z, w] = Q; Q[0] = x + e * (om[0] * w + om[1] * z - om[2] * y); Q[1] = y + e * (om[1] * w + om[2] * x - om[0] * z); Q[2] = z + e * (om[2] * w + om[0] * y - om[1] * x); Q[3] = w - e * (om[0] * x + om[1] * y + om[2] * z); const l = 1 / Math.hypot(Q[0], Q[1], Q[2], Q[3]); Q[0] *= l; Q[1] *= l; Q[2] *= l; Q[3] *= l; this.matrice();
  }
  // motore, frizione, cambio, differenziale
  coppia(rpm) { const C = this.D.mot.C; if (rpm <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (rpm < C[i][0]) { const a = C[i - 1], b = C[i]; return a[1] + (b[1] - a[1]) * (rpm - a[0]) / (b[0] - a[0]); } return C[C.length - 1][1]; }
  trasmetti(h) {
    const D = this.D, M = D.mot, T = this.traente; for (const r of this.ruote) r.Tm = 0; if (!M) return; this.cambio = Math.max(0, this.cambio - h); const c = this.com || (this.com = { gas: 0 }); this.gas += (c.gas - this.gas) * Math.min(1, h / M.ritardo); const gas = this.gas * this.tc; let wm = 0; for (const r of T) wm += r.om; wm /= T.length;
    if (M.ev) { const rp = Math.abs(wm * this.rapporto()) * 30 / Math.PI, t = gas > 0.02 ? Math.min(M.T, M.P * 1000 / Math.max(1, rp * Math.PI / 30)) * gas * (rp > M.max ? 0 : 1) : -Math.min(M.T, M.rec) * clamp(Math.abs(wm) / 8, 0, 1) * (1 - clamp(c.gas / 0.1, 0, 1)) * Math.sign(wm * this.rapporto()); this.rpm = rp; this.spingi(t * this.rapporto() * D.resa, h); return; }
    if (D.cvt) { const k = Math.abs(wm) * D.fin * 30 / Math.PI, q = lerp(M.cvt * 0.72, M.cvt, gas); this.cvt = clamp(q / Math.max(1, k), D.cvt[1], D.cvt[0]); }
    const g = this.cambio > 0 ? 0 : this.rapporto(), we = this.rpm * Math.PI / 30, min = M.min, lim = this.rpm > M.lim; const su = clamp((min * 1.02 - this.rpm) / 250, 0, 0.35), q = Math.max(lim ? 0 : gas, su), nod = this.rpm / M.max; const Te = this.coppia(this.rpm) * q * (this.motK || 1) - (1 - q) * M.fre * (0.35 + 0.65 * nod) * (this.rpm > min * 0.9 ? 1 : 0.2);
    let Tc = 0; if (g) {
      let Iw = 0, Tt = 0; for (const r of T) { Iw += r.D.I; Tt += r.Tt; } const wg = wm * g, we1 = we + h * Te / M.I, wg1 = wg + h * g * Tt / Iw, kc = M.fk; const giu = Math.abs(wg) * 30 / Math.PI < min * 1.25, parte = min + 150 + c.gas * (M.parte - min - 150), cap = M.T * 2.2 * (giu ? clamp((this.rpm - min - 60) / Math.max(200, parte - min), 0, 1) ** 1.3 * 0.55 : 1);
      Tc = clamp(kc * (we1 - wg1) / (1 + kc * h * (1 / M.I + g * g / Iw)), -cap, cap); if (giu && Tc < 0) Tc = Math.max(Tc, -cap * 0.5); this.spingi(Tc * g * D.resa ** Math.sign(Tc), h);
    }
    this.rpm = clamp((we + h * (Te - Tc) / M.I) * 30 / Math.PI, min * 0.5, M.lim * 1.06); this.Tc = Tc;
  }
  spingi(T, h) {
    const D = this.D, t = this.traente; if (t.length === 1) { t[0].Tm = T; return; } const asse = (a, b, T) => { const L = D.blocco, f = L ? clamp(L.k * (a.om - b.om), -(L.pre + L.su * Math.abs(T) / 2), L.pre + L.su * Math.abs(T) / 2) : 0; a.Tm = T / 2 - f; b.Tm = T / 2 + f; };
    if (t.length === 2) asse(t[0], t[1], T); else { const s = D.metti, d = clamp(40 * ((t[0].om + t[1].om) - (t[2].om + t[3].om)), -350, 350); asse(t[0], t[1], T * s - d); asse(t[2], t[3], T * (1 - s) + d); }
  }
  // ---------------------------------------------------------------- urti. Da un punto della spina del veicolo a ognuno dei suoi punti: se in mezzo c'è un muro, lì si tocca
  muri(h) {
    const R = this.R, P = this.P, p = this.p, W = this.w, n = P.length, dd = this.d; this.toc.fill(0); const giu = this.due ? 4 : 12; let bot = 0, bx = 0, bz = 0, bn = [0, 0];
    for (let i = 0; i < n; i++) {
      const o = P[i], x = o.x - dd[0], y = o.y - dd[1], z = o.z - dd[2], X = p[0] + R[0] * x + R[3] * y + R[6] * z, Y = p[1] + R[1] * x + R[4] * y + R[7] * z, Z = p[2] + R[2] * x + R[5] * y + R[8] * z; o.X = X; o.Y = Y; o.Z = Z; const zs = z * 0.55; o.sx = p[0] + R[6] * zs; o.sz = p[2] + R[8] * zs;
      // per terra
      if (this.pG === undefined || this.n % 4 === 1 || o.g === undefined) o.g = W.suolo(X, Z, p[1] + 0.1); const k = o.g - Y; if (k > 0) { const a = X - p[0], b = Y - p[1], c = Z - p[2], vx = this.v[0] + this.om[1] * c - this.om[2] * b, vy = this.v[1] + this.om[2] * a - this.om[0] * c, vz = this.v[2] + this.om[0] * b - this.om[1] * a, K = Math.min(o.k, 2.4e5) * (this.due ? 1 : this.m / 1400), F = Math.max(0, K * k * (vy > 0 ? 0.45 : 1) - 0.06 * K * vy * Math.min(1, k * 40)), vt = Math.hypot(vx, vz), f = Math.min((this.due ? 0.5 : 0.48) * F, vt * this.m * 12) / (vt || 1); this.forza(-vx * f, F, -vz * f, X, Y, Z); this.toc[i] = 1; if (vy < -2.5 && -vy > bot) { bot = -vy; bx = X; bz = Z; } this.striscia = Math.min(1, F / (this.m * 4)) * Math.min(1, vt / 4); this.stX = [X, Y, Z]; }
    }
    this.pG = 1;
    for (const c of this.vic) {
      if (c.veh || c.morto || (c.b && c.b.dead) || (c.w && c.w.dead)) continue; let y0 = -1e9, y1 = 1e9;
      if (c.c) {   // un palo, un albero: lo cerco contro la sagoma
        y0 = c.y0 ?? -1e9; y1 = c.y1 ?? 1e9; if (p[1] + 0.3 < y0 || p[1] - this.h + 0.25 > y1) continue; const a = c.c[0] - p[0], b = c.c[1] - p[2], lz = a * R[6] + b * R[8] + dd[2], lx = a * R[0] + b * R[2] + dd[0], w = this.due ? 0.18 : this.D.W / 2, f = this.D.muso, r = this.D.coda, q = c.c[2]; if (Math.abs(lx) > w + q || lz > f + q || lz < -r - q || Math.abs(R[4]) < 0.3) continue;
        if (c.b && !c.b.dead) { if (c.b.car) { if (W.auto) W.auto(c.b, this); continue; } const vv = this.vel; if (W.abbatti && (vv > 2.5 || c.b.mass < 0.05)) { const mo = clamp((c.b.mass || 0.02) * 900, 4, 260), k = mo / (mo + this.m); W.abbatti(c, this); this.urto(c.c[0], p[1], c.c[1], -this.v[0] * k * this.m, 0, -this.v[2] * k * this.m); this.eventi.push({ t: 'oggetto', v: vv * k, x: c.c[0], z: c.c[1] }); continue; } }
        const df = f + q - lz, dr = lz + r + q, dl = w + q - Math.abs(lx), e = Math.min(df, dr, dl); let i, nx, nz; if (this.due) { i = df < dr ? 0 : 1; const l = Math.hypot(a, b) || 1; nx = -a / l; nz = -b / l; } else if (e === dl && e < 0.5) { const s = Math.sign(lx) || 1; i = 6 + (s > 0 ? 0 : 3) + (lz > f * 0.3 ? 0 : lz < -r * 0.3 ? 2 : 1); nx = -R[0] * s; nz = -R[2] * s; } else { const da = df < dr; i = (lx > w * 0.35 ? 0 : lx < -w * 0.35 ? 2 : 1) * 2 + (da ? 0 : 1); nx = da ? -R[6] : R[6]; nz = da ? -R[8] : R[8]; }
        const l = Math.hypot(nx, nz) || 1, F = this.cede(i, e, nx / l, nz / l, c.c[0], P[i].Y, c.c[1], h, 1.5); if (F > bot) { bot = F; bx = c.c[0]; bz = c.c[1]; bn = [nx / l, nz / l]; } continue;
      }
      const E = c.r || c.seg; if (!E) continue; const seg = !c.r; if (seg) { if (c.w && !c.w.dead) { if (!W.abbattiMuro) continue; } y0 = (c.y ?? 0) - 2.5; y1 = (c.y ?? 0) + 0.95; } else { y0 = c.y0 ?? -1e9; y1 = c.y1 ?? 1e9; }
      if (p[1] + this.D.H - this.h < y0 || p[1] - this.h + 0.2 > y1) continue; const N = seg ? 1 : E.length / 2; let tocca = false;
      const nc = this.due ? n : 20; for (let i = 0; i < nc; i++) {
        const o = P[i]; if (o.Y > y1 || o.Y < y0) continue; let best = 1e9, nx = 0, nz = 0;
        for (let j = 0; j < N; j++) {
          const q = (j + 1) % (seg ? 2 : N), ax = E[j * 2], az = E[j * 2 + 1], ex = E[q * 2] - ax, ez = E[q * 2 + 1] - az, L = Math.hypot(ex, ez); if (L < 1e-3) continue; let mx = ez / L, mz = -ex / L; const s0 = (o.sx - ax) * mx + (o.sz - az) * mz, s1 = (o.X - ax) * mx + (o.Z - az) * mz; if (s0 * s1 > 0) continue; const t = s0 / (s0 - s1 || 1e-9), u = ((o.sx + (o.X - o.sx) * t - ax) * ex + (o.sz + (o.Z - o.sz) * t - az) * ez) / (L * L); if (u < 0 || u > 1) continue;
          if (s0 < 0) { mx = -mx; mz = -mz; } const k = Math.abs(s1); if (k < best) { best = k; nx = mx; nz = mz; }
        }
        if (best > 2.2) continue; if (seg && c.w && !c.w.dead && this.vel > 3) { W.abbattiMuro(c, this); this.urto(o.X, o.Y, o.Z, -this.v[0] * 0.12 * this.m, 0, -this.v[2] * 0.12 * this.m); this.eventi.push({ t: 'oggetto', v: this.vel * 0.12, x: o.X, z: o.Z }); tocca = true; break; }
        const F = this.cede(i, best, nx, nz, o.X, o.Y, o.Z, h); tocca = true; if (F > bot) { bot = F; bx = o.X; bz = o.Z; bn = [nx, nz]; }
      }
      if (!tocca && !seg && !this.due) for (let j = 0; j < N; j++) {   // uno spigolo che entra fra un punto e l'altro
        const a = E[j * 2] - p[0], b = E[j * 2 + 1] - p[2], lz = a * R[6] + b * R[8] + dd[2], lx = a * R[0] + b * R[2] + dd[0], w = this.D.W / 2, f = this.D.muso, r = this.D.coda; if (Math.abs(lx) > w || lz > f || lz < -r || Math.abs(R[4]) < 0.5) continue; const df = f - lz, dr = lz + r, dl = w - Math.abs(lx), e = Math.min(df, dr, dl); let i, nx, nz; if (e === dl) { const s = Math.sign(lx) || 1; i = 6 + (s > 0 ? 0 : 3) + (lz > f * 0.3 ? 0 : lz < -r * 0.3 ? 2 : 1); nx = -R[0] * s; nz = -R[2] * s; } else { const da = df < dr; i = (lx > w * 0.35 ? 0 : lx < -w * 0.35 ? 2 : 1) * 2 + (da ? 0 : 1); nx = da ? -R[6] : R[6]; nz = da ? -R[8] : R[8]; } const l = Math.hypot(nx, nz) || 1; this.cede(i, e, nx / l, nz / l, E[j * 2], P[i].Y, E[j * 2 + 1], h, 1.3);
      }
    }
    // gli altri veicoli
    const A = W.vivi; if (A) for (const o of A) { if (o === this || o.id < this.id && !o.fermo) continue; const q = Math.hypot(o.p[0] - p[0], o.p[2] - p[2]); if (q > this.D.muso + o.D.muso + 0.6 || Math.abs(o.p[1] - p[1]) > 1.9) continue; this.contro(o, h); o.contro(this, h); }
    for (let i = 0; i < n; i++) if (!this.toc[i]) this.P[i].att = 0;
    this.botta(h);
  }
  // la lamiera: fin dove si è già schiacciata non spinge; oltre, spinge quanto una molla che si rompe. Resta quello che si è schiacciato
  cede(i, x, nx, nz, X, Y, Z, h, pun = 1, altro = null) {
    const o = this.P[i], K = o.k * (altro ? 0.6 : 1), ke = Math.min(30 * K, this.m * 9000), a = X - this.p[0], b = Y - this.p[1], c = Z - this.p[2]; let vx = this.v[0] + this.om[1] * c - this.om[2] * b, vz = this.v[2] + this.om[0] * b - this.om[1] * a; if (altro) { const a = X - altro.p[0], b = Y - altro.p[1], c = Z - altro.p[2]; vx -= altro.v[0] + altro.om[1] * c - altro.om[2] * b; vz -= altro.v[2] + altro.om[0] * b - altro.om[1] * a; }
    const el = x - this.perm[i], vn = vx * nx + vz * nz; this.toc[i] = 1; if (el <= 0) return 0; const du = x > 0.75 ? 1 + (x - 0.75) * 12 : 1, max = (this.m * 7 + K * x * du) / pun; let F = ke * el; if (F > max) { F = max; this.perm[i] = Math.min(1.5, x - F / ke); } if (vn > 0) F *= 0.1; else F -= vn * this.m * 6 * Math.min(1, el * 60) * clamp(1 + vn / 3, 0, 1);
    F = Math.min(F, this.m * 800); const tx = vx - vn * nx, tz = vz - vn * nz, vt = Math.hypot(tx, tz), f = Math.min((this.attr ?? 0.3) * F, vt * this.m * 14) / (vt || 1), yy = Math.min(Y, this.p[1] - this.h * 0.1); let Gx = nx * F - tx * f, Gz = nz * F - tz * f; this.forza(Gx, 0, Gz, X, yy, Z); if (altro) { altro.sveglia(); altro.forza2(-Gx, -Gz, X, yy, Z, h); }
    this.bF = (this.bF || 0) + F * h; if (F > (this.bM || 0)) { this.bM = F; this.bP = [X, Y, Z, nx, nz, vt]; } return F;
  }
  // una spinta all'altro veicolo: subito, perché il suo passo lo fa per conto suo
  forza2(x, z, X, Y, Z, h) { this.urto(X, Y, Z, x * h, 0, z * h); this.bF = (this.bF || 0) + Math.hypot(x, z) * h; this.bP = this.bP || [X, Y, Z, 0, 0, 0]; }
  urto(X, Y, Z, jx, jy, jz) {   // una botta istantanea (newton per secondo) in un punto
    const v = this.v, R = this.R, a = X - this.p[0], b = Y - this.p[1], c = Z - this.p[2], m = this.m, I = this.I, mx = b * jz - c * jy, my = c * jx - a * jz, mz = a * jy - b * jx; v[0] += jx / m; v[1] += jy / m; v[2] += jz / m; const x = (mx * R[0] + my * R[1] + mz * R[2]) / I[0], y = (mx * R[3] + my * R[4] + mz * R[5]) / I[1], z = (mx * R[6] + my * R[7] + mz * R[8]) / I[2]; for (let i = 0; i < 3; i++) this.om[i] += R[i] * x + R[3 + i] * y + R[6 + i] * z; this.sveglia();
  }
  contro(o, h) {   // i miei punti contro la sagoma dell'altro
    const R = o.R, D = o.D, w = o.due ? 0.2 : D.W / 2, f = D.muso, r = D.coda, A = (x, z) => [o.p[0] + R[0] * x + R[6] * z, o.p[2] + R[2] * x + R[8] * z], E = [A(w, f), A(-w, f), A(-w, -r), A(w, -r)], n = this.due ? 2 : 12; if (Math.abs(R[4]) < 0.25) return;
    for (let i = 0; i < n; i++) { const q = this.P[i]; if (q.X === undefined) continue; let best = 1e9, nx = 0, nz = 0; for (let j = 0; j < 4; j++) { const [ax, az] = E[j], [bx, bz] = E[(j + 1) % 4], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez), mx0 = ez / L, mz0 = -ex / L, s0 = (q.sx - ax) * mx0 + (q.sz - az) * mz0, s1 = (q.X - ax) * mx0 + (q.Z - az) * mz0; if (s0 * s1 > 0) continue; const t = s0 / (s0 - s1 || 1e-9), u = ((q.sx + (q.X - q.sx) * t - ax) * ex + (q.sz + (q.Z - q.sz) * t - az) * ez) / (L * L); if (u < 0 || u > 1) continue; const s = s0 < 0 ? -1 : 1; if (Math.abs(s1) < best) { best = Math.abs(s1); nx = mx0 * s; nz = mz0 * s; } } if (best < 2) this.cede(i, best, nx, nz, q.X, q.Y, q.Z, h, 1, o); }
  }
  // quanto è stata forte la botta, detta una volta sola: la velocità persa in un colpo
  botta(h) { if (this.bF > this.m * h * 5) {   // sotto mezzo g è già finita: ci si sta solo appoggiando
      this.bT = 0; this.bS = (this.bS || 0) + this.bF / this.m; this.bF = 0; if (this.bP) this.bQ = this.bP; } else { this.bF = 0; if (this.bS) { this.bT = (this.bT || 0) + h; if (this.bT > 0.03) { if (this.bS > 0.5 && this.bQ) this.eventi.push({ t: 'urto', v: this.bS, x: this.bQ[0], y: this.bQ[1], z: this.bQ[2], nx: this.bQ[3], nz: this.bQ[4], str: this.bQ[5] }); this.bS = 0; this.bQ = null; this.bM = 0; this.bP = null; } } } this.colpo = Math.max(this.colpo, this.bS || 0); }
}
export const per = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
