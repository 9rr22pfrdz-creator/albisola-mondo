// Paracadute (gt59): ci si lancia da un velivolo in volo e si scende planando. La vela (un'ala di stoffa a cassoni, con le funi) si apre
// da sola dopo un attimo. La levetta di lato gira, spinta avanti fa scendere e correre di più, tirata indietro frena: tirandola poco
// prima di toccare si arriva in punta di piedi. Si evitano i palazzi (il corpo resta fuori dai muri), sui tetti piani ci si posa.
import * as THREE from 'three';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PARA = { minH: 60, sink: 4.4, fwd: 8.5 };   // quota sul suolo sotto cui non ci si lancia; discesa e avanzamento a levetta ferma (m/s)
const lin = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => Math.pow(v / 255, 2.2));
// vela: 9 cassoni in un arco largo 8,4 m, profondi 2,7; faccia di sopra, di sotto, centine e il bordo d'attacco scuro (le bocche)
function velaGeo() {
  const Ps = [], C = [], W = 8.4, D = 2.7, N = 9, sub = 2, R = 6.1, tint = [lin(0xe8562a), lin(0xf4f1e8), lin(0x1f5f8f)], dark = lin(0x3a3f46);
  const prof = [[1.35, 0.1], [1.1, 0.34], [0.45, 0.42], [-0.5, 0.28], [-1.35, 0.02]], und = [[1.2, 0], [0.4, 0.02], [-0.5, 0.01], [-1.35, 0]];
  const at = (u, z, y) => { const a = u * W / R, r = R + y; return [Math.sin(a) * r, Math.cos(a) * r - R, z]; };
  const quad = (a, b, c, d, col) => { for (const p of [a, b, c, a, c, d]) { Ps.push(...p); C.push(...col); } };
  for (let i = 0; i < N * sub; i++) {
    const u0 = i / (N * sub) - 0.5, u1 = (i + 1) / (N * sub) - 0.5, gonf = (q) => 1 + 0.16 * Math.sin((q % 1) * Math.PI), h0 = gonf(i / sub), h1 = gonf((i + 1) / sub - 1e-6), ce = Math.floor(i / sub), col = tint[ce === 4 ? 2 : (ce + (ce > 4 ? 1 : 0)) % 2], sh = 0.86 + 0.14 * (i % sub ? 1 : 0.6), c1 = col.map((v) => v * sh), c2 = col.map((v) => v * 0.62);
    for (let k = 0; k + 1 < prof.length; k++) quad(at(u0, prof[k][0], prof[k][1] * h0), at(u1, prof[k][0], prof[k][1] * h1), at(u1, prof[k + 1][0], prof[k + 1][1] * h1), at(u0, prof[k + 1][0], prof[k + 1][1] * h0), c1);
    for (let k = 0; k + 1 < und.length; k++) quad(at(u0, und[k + 1][0], und[k + 1][1]), at(u1, und[k + 1][0], und[k + 1][1]), at(u1, und[k][0], und[k][1]), at(u0, und[k][0], und[k][1]), c2);
    quad(at(u0, 1.2, 0), at(u1, 1.2, 0), at(u1, 1.35, 0.1 * h1), at(u0, 1.35, 0.1 * h0), dark);
  }
  for (const u of [-0.5, 0.5]) for (let k = 0; k + 1 < prof.length; k++) quad(at(u, prof[k][0], 0), at(u, prof[k + 1][0], 0), at(u, prof[k + 1][0], prof[k + 1][1]), at(u, prof[k][0], prof[k][1]), tint[2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Ps, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
  // funi: quattro file per lato che si raccolgono sulle spalle (che stanno 5,4 m sotto)
  const Ls = []; for (let i = 0; i <= N; i += 1) for (const z of [0.95, 0.1, -0.8]) { const u = i / N - 0.5, s = u < 0 ? -1 : 1, a = at(u, z, 0); Ls.push(...a, s * 0.22, -5.4 + 0.45, z * 0.08); }
  for (const s of [-1, 1]) for (const z of [0.06, -0.06]) Ls.push(s * 0.22, -4.95, z, s * 0.17, -5.45, z);
  const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(Ls, 3)); l.computeBoundingSphere(); return [g, l];
}
export class Paracadute {
  constructor(scene) { this.scene = scene; this.g = null; this.on = false; this.t = 0; this.open = 0; this.roll = 0; this.pit = 0; this.giu = -1; this.k = 0; }
  // la vela in scena già dall'inizio, nascosta: così il suo materiale si compila col resto (progs) e lanciarsi non blocca
  prepara() {
    if (this.g) return; const [a, b] = velaGeo(); this.g = new THREE.Group(); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); const m = new THREE.Mesh(a, this.mat); m.castShadow = true;
    this.funi = new THREE.LineSegments(b, new THREE.LineBasicMaterial({ color: 0x2c2f33 })); this.vela = m; this.g.add(m, this.funi); this.g.visible = false; this.g.rotation.order = 'YXZ'; this.scene.add(this.g);
  }
  // via: h eroe (Walker), con la velocità del velivolo
  lancia(h, vx, vy, vz) { this.prepara(); this.on = true; this.t = 0; this.open = 0; this.roll = this.pit = 0; this.giu = -1; this.vx = vx; this.vy = Math.min(3, vy) + 2.5; this.vz = vz; this.ha = Math.atan2(vx, vz); h.a = this.ha; h.ground = false; h.swim = false; h.stun = 0; h.down = 0; this.br = 0; }
  // w: mondo; ix, iy levetta (iy + = avanti). Torna null, o { v: velocità d'arrivo, acqua } quando si tocca
  step(dt, h, w, ix, iy) {
    this.t += dt; const op = this.open = clamp((this.t - 0.9) / 1.1, 0, 1), e = op * op * (3 - 2 * op);
    this.k += (ix - this.k) * Math.min(1, dt * 3); this.br += (clamp(-iy, -1, 1) - this.br) * Math.min(1, dt * 3.2);
    // voluta: avanti lungo la rotta, giù piano; frenando si rallenta, spingendo si picchia un po'
    const br = this.br, fw = br > 0 ? PARA.fwd * (1 - 0.62 * br) : PARA.fwd * (1 - 0.5 * br), sk = br > 0 ? PARA.sink * (1 - 0.5 * br) : PARA.sink * (1 - 0.7 * br) + 0, tk = Math.abs(this.k); this.ha -= this.k * 1.15 * e * dt;
    const tx = Math.sin(this.ha) * fw, tz = Math.cos(this.ha) * fw, ty = -(sk + tk * 1.3), q = Math.min(1, dt * 1.7 * e * (this.t < 3.5 ? 1 : 1.2));
    this.vx += (tx - this.vx) * q; this.vz += (tz - this.vz) * q; this.vy += (ty - this.vy) * q - 9.81 * (1 - e) * dt; const dr = (1 - e) * 0.12 * dt; this.vx *= 1 - dr; this.vz *= 1 - dr; this.vy = Math.max(-46, this.vy);
    // piccoli passi vicino ai palazzi: il corpo resta fuori dai muri; su un tetto piano si posa, su uno a falde scivola giù
    const v = Math.hypot(this.vx, this.vz, this.vy), n = Math.max(1, Math.ceil(v * dt / 0.4)), d = dt / n; let fine = null;
    for (let i = 0; i < n && !fine; i++) {
      let nx = h.x + this.vx * d, nz = h.z + this.vz * d; const roof = tetto(w, nx, nz, h.y);
      if (!roof) { const [px, pz] = h.pushOut(nx, nz), l = Math.hypot(px - nx, pz - nz); if (l > 0.002) { const ux = (px - nx) / l, uz = (pz - nz) / l, vn = this.vx * ux + this.vz * uz; if (vn < 0) { this.vx -= ux * vn * 1.3; this.vz -= uz * vn * 1.3; } if (l < 2.5) { nx = px; nz = pz; } } }
      const x0 = h.x, z0 = h.z, y0 = h.y; h.x = nx; h.z = nz; h.y += this.vy * d; let g = w.surfaceAt(nx, nz, y0 + 1);
      if (roof && roof.y1 > g) {
        if ((roof.yr ?? roof.y1) - roof.y1 < 1.3) { g = roof.y1; if (h.y <= g) posaSuTetto(w, roof); }
        else if (h.y <= roof.y1 + 0.4) { const [ox, oz] = bordo(nx, nz, roof.r); h.x += ox * 3 * d; h.z += oz * 3 * d; h.y = Math.max(h.y, roof.y1 + 0.4); this.vy = Math.max(this.vy, -1); g = -99; }
      }
      if (g < -1.1) { if (h.y <= -1) fine = { v: -this.vy, acqua: true }; }
      else if (h.y <= g) { h.y = g; fine = { v: -this.vy, acqua: false }; }
      else if (g > y0 + 0.6) { h.x = x0; h.z = z0; this.vx *= -0.2; this.vz *= -0.2; }
    }
    h.a = this.ha; h.vx = this.vx; h.vz = this.vz; h.vy = this.vy; h.speed = 0; h.ground = false; h.airT = 0;
    this.roll += (this.k * 0.42 * e - this.roll) * Math.min(1, dt * 3); this.pit += ((br > 0 ? -br * 0.28 : -br * 0.2) * e - this.pit) * Math.min(1, dt * 3);
    this.posa(h, e);
    if (fine) { this.on = false; this.giu = 0; h.vx = clamp(this.vx, -4, 4) * 0.7; h.vz = clamp(this.vz, -4, 4) * 0.7; h.vy = 0; if (!fine.acqua) h.ground = true; else { h.swim = true; h.y = -1.28; } }
    return fine;
  }
  posa(h, e) {
    const g = this.g; g.visible = this.t > 0.75; this.funi.visible = true; const s = Math.max(0.05, e), osc = Math.sin(this.t * 1.9) * 0.035 * e; g.position.set(h.x, h.y + 1.35, h.z); g.rotation.set(this.pit + osc, this.ha, this.roll);
    this.vela.position.set(0, 5.4 * (0.35 + 0.65 * s), 0); this.vela.scale.set(0.12 + 0.88 * s, 0.4 + 0.6 * s, 0.3 + 0.7 * s); this.funi.position.copy(this.vela.position); this.funi.scale.set(this.vela.scale.x, 0.35 + 0.65 * s, this.vela.scale.z);
  }
  // a terra: la vela si sgonfia dietro e sparisce
  update(dt) {
    if (this.on || this.giu < 0 || !this.g) return; this.giu += dt; const k = clamp(this.giu / 1.3, 0, 1), g = this.g; if (this.giu > 5) { g.visible = false; this.giu = -1; return; }
    this.funi.visible = k < 0.5; this.vela.position.y = 5.4 * (1 - k) ** 1.5 + 0.12 - 1.25 * k; this.vela.position.z = -3.4 * k; this.vela.scale.set(1 - 0.35 * k, 1 - 0.86 * k, 1 - 0.1 * k); if (this.giu > 3.6) this.vela.scale.multiplyScalar(Math.max(0.02, (5 - this.giu) / 1.4));
    if (k >= 1) g.rotation.set(0, this.ha, 0); else g.rotation.set(this.pit * (1 - k), this.ha, this.roll * (1 - k));
  }
  via() { this.on = false; this.giu = -1; if (this.g) { this.g.visible = false; this.funi.visible = true; } }
}
const dentro = (x, z, r) => { let k = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const zi = r[i * 2 + 1], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (r[j * 2] - r[i * 2]) * (z - zi) / (zj - zi) + r[i * 2]) k = !k; } return k; };
export function tetto(w, x, z, y) { let b = null; for (const c of w.nearColliders(x, z, 1)) if (c.r && c.y1 !== undefined && c.y1 < y + 1 && (!b || c.y1 > b.y1) && dentro(x, z, c.r)) b = c; return b; }
function bordo(x, z, r) { let b = 1e9, o = [0, 0]; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const ax = r[j * 2], az = r[j * 2 + 1], dx = r[i * 2] - ax, dz = r[i * 2 + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = ax + dx * t - x, pz = az + dz * t - z, d = Math.hypot(px, pz); if (d < b) { b = d; o = [px / (d || 1), pz / (d || 1)]; } } return o; }
// un tetto su cui si è arrivati dall'alto diventa un piano calpestabile (world.tetti, letto da surfaceAt): gli ultimi quattro
export function posaSuTetto(w, c) { const L = w.tetti || (w.tetti = []); if (L.some((q) => q.r === c.r)) return; L.push({ r: c.r, top: c.y1, bb: c.bb || box(c.r) }); if (L.length > 4) L.shift(); }
const box = (r) => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); } return b; };
