// Dove il veicolo (js/telaio.js) tocca il mondo: il terreno sotto le ruote, i cordoli, i muri, i pali, gli altri veicoli. Sono metodi del Telaio, messi
// qui per tenerli insieme. Non usa three.js.
import { PASSI, clamp } from './telaio.js';
export const URTI = {
  // sotto ogni ruota: quota e pendenza, guardando dove la gomma rotonda tocca davvero (un gradino la alza a poco a poco)
  terreno() {
    const R = this.R, p = this.p; for (const r of this.ruote) {
      const hx = p[0] + R[0] * r.x + R[3] * r.y0 + R[6] * (r.z - this.d[2]), hy = p[1] + R[1] * r.x + R[4] * r.y0 + R[7] * (r.z - this.d[2]), hz = p[2] + R[2] * r.x + R[5] * r.y0 + R[8] * (r.z - this.d[2]); let fx = R[6] * Math.cos(r.del) + R[0] * Math.sin(r.del), fz = R[8] * Math.cos(r.del) + R[2] * Math.sin(r.del); const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
      const lim = hy - r.r + 0.42, H = (a, b) => this.w.suolo(hx + fx * a + fz * b, hz + fz * a - fx * b, lim), q = r.r, h0 = H(0, 0), a1 = H(0.45 * q, 0), a2 = H(0.8 * q, 0), b1 = H(-0.45 * q, 0), b2 = H(-0.8 * q, 0), L = this.due ? 0.05 : 0.09, c1 = H(0, L), c2 = H(0, -L);
      const e1 = q * 0.107, e2 = q * 0.4, su = Math.max(h0, a1 - e1, a2 - e2, b1 - e1, b2 - e2, (c1 + c2) / 2), da = Math.max(a1, a2 - (e2 - e1)) - Math.max(b1, b2 - (e2 - e1)); let gx = clamp(da / (0.9 * q), -0.9, 0.9), gy = clamp((c1 - c2) / (2 * L), -0.6, 0.6); if (Math.abs(a1 + b1 - 2 * h0) > 0.05) gy *= 0.3;
      const sal = (this.due ? 2.4 : 5) * 4 / PASSI; r.g0 = this.n < 2 || Math.abs(su - r.g0) > 0.6 || su < r.g0 + sal ? su : r.g0 + sal; r.gX = hx;   // la gomma si deforma sullo spigolo: il gradino la alza svelto, ma non di colpo
      r.gZ = hz; r.gx = gx * fx + gy * fz; r.gz = gx * fz - gy * fx; r.presa = this.w.presa ? this.w.presa(hx, hz, h0) : 1;
    }
  },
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
  },
  // la lamiera: fin dove si è già schiacciata non spinge; oltre, spinge quanto una molla che si rompe. Resta quello che si è schiacciato
  cede(i, x, nx, nz, X, Y, Z, h, pun = 1, altro = null) {
    const o = this.P[i], K = o.k * (altro ? 0.6 : 1), ke = Math.min(30 * K, this.m * 9000), a = X - this.p[0], b = Y - this.p[1], c = Z - this.p[2]; let vx = this.v[0] + this.om[1] * c - this.om[2] * b, vz = this.v[2] + this.om[0] * b - this.om[1] * a; if (altro) { const a = X - altro.p[0], b = Y - altro.p[1], c = Z - altro.p[2]; vx -= altro.v[0] + altro.om[1] * c - altro.om[2] * b; vz -= altro.v[2] + altro.om[0] * b - altro.om[1] * a; }
    const el = x - this.perm[i], vn = vx * nx + vz * nz; this.toc[i] = 1; if (el <= 0) return 0; const du = x > 0.75 ? 1 + (x - 0.75) * 12 : 1, max = (this.m * 7 + K * x * du) / pun; let F = ke * el; if (F > max) { F = max; this.perm[i] = Math.min(1.5, x - F / ke); } if (vn > 0) F *= 0.1; else F -= vn * this.m * 6 * Math.min(1, el * 60) * clamp(1 + vn / 3, 0, 1);
    F = Math.min(F, this.m * 800); const tx = vx - vn * nx, tz = vz - vn * nz, vt = Math.hypot(tx, tz), f = Math.min((this.attr ?? 0.3) * F, vt * this.m * 14) / (vt || 1), yy = Math.min(Y, this.p[1] - this.h * 0.1); let Gx = nx * F - tx * f, Gz = nz * F - tz * f; this.forza(Gx, 0, Gz, X, yy, Z); if (altro) { altro.sveglia(); altro.forza2(-Gx, -Gz, X, yy, Z, h); }
    this.bF = (this.bF || 0) + F * h; if (F > (this.bM || 0)) { this.bM = F; this.bP = [X, Y, Z, nx, nz, vt]; } return F;
  },
  // una spinta all'altro veicolo: subito, perché il suo passo lo fa per conto suo
  forza2(x, z, X, Y, Z, h) { this.urto(X, Y, Z, x * h, 0, z * h); this.bF = (this.bF || 0) + Math.hypot(x, z) * h; this.bP = this.bP || [X, Y, Z, 0, 0, 0]; },
  urto(X, Y, Z, jx, jy, jz) {   // una botta istantanea (newton per secondo) in un punto
    const v = this.v, R = this.R, a = X - this.p[0], b = Y - this.p[1], c = Z - this.p[2], m = this.m, I = this.I, mx = b * jz - c * jy, my = c * jx - a * jz, mz = a * jy - b * jx; v[0] += jx / m; v[1] += jy / m; v[2] += jz / m; const x = (mx * R[0] + my * R[1] + mz * R[2]) / I[0], y = (mx * R[3] + my * R[4] + mz * R[5]) / I[1], z = (mx * R[6] + my * R[7] + mz * R[8]) / I[2]; for (let i = 0; i < 3; i++) this.om[i] += R[i] * x + R[3 + i] * y + R[6 + i] * z; this.sveglia();
  },
  contro(o, h) {   // i miei punti contro la sagoma dell'altro
    const R = o.R, D = o.D, w = o.due ? 0.2 : D.W / 2, f = D.muso, r = D.coda, A = (x, z) => [o.p[0] + R[0] * x + R[6] * z, o.p[2] + R[2] * x + R[8] * z], E = [A(w, f), A(-w, f), A(-w, -r), A(w, -r)], n = this.due ? 2 : 12; if (Math.abs(R[4]) < 0.25) return;
    for (let i = 0; i < n; i++) { const q = this.P[i]; if (q.X === undefined) continue; let best = 1e9, nx = 0, nz = 0; for (let j = 0; j < 4; j++) { const [ax, az] = E[j], [bx, bz] = E[(j + 1) % 4], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez), mx0 = ez / L, mz0 = -ex / L, s0 = (q.sx - ax) * mx0 + (q.sz - az) * mz0, s1 = (q.X - ax) * mx0 + (q.Z - az) * mz0; if (s0 * s1 > 0) continue; const t = s0 / (s0 - s1 || 1e-9), u = ((q.sx + (q.X - q.sx) * t - ax) * ex + (q.sz + (q.Z - q.sz) * t - az) * ez) / (L * L); if (u < 0 || u > 1) continue; const s = s0 < 0 ? -1 : 1; if (Math.abs(s1) < best) { best = Math.abs(s1); nx = mx0 * s; nz = mz0 * s; } } if (best < 2) this.cede(i, best, nx, nz, q.X, q.Y, q.Z, h, 1, o); }
  },
  // quanto è stata forte la botta, detta una volta sola: la velocità persa in un colpo
  botta(h) { if (this.bF > this.m * h * 5) {   // sotto mezzo g è già finita: ci si sta solo appoggiando
      this.bT = 0; this.bS = (this.bS || 0) + this.bF / this.m; this.bF = 0; if (this.bP) this.bQ = this.bP; } else { this.bF = 0; if (this.bS) { this.bT = (this.bT || 0) + h; if (this.bT > 0.03) { if (this.bS > 0.5 && this.bQ) this.eventi.push({ t: 'urto', v: this.bS, x: this.bQ[0], y: this.bQ[1], z: this.bQ[2], nx: this.bQ[3], nz: this.bQ[4], str: this.bQ[5] }); this.bS = 0; this.bQ = null; this.bM = 0; this.bP = null; } } } this.colpo = Math.max(this.colpo, this.bS || 0); }
};
