// Luci della riva allungate sull'acqua (gt91): i lampioni attorno alla camera, direzione per direzione, in una trama piccola che mare e torrenti leggono una volta sola
import * as THREE from 'three';
const TAU = Math.PI * 2, H = THREE.DataUtils.toHalfFloat;
// per ogni direzione attorno alla camera: forza, forza * quanto è bianca, distanza, quota della lampada. Riga 0 il mare, riga 1 i torrenti
export class Orizzonte {
  constructor(n) {
    this.n = n; this.D = new Uint16Array(n * 8); this.C = new Float32Array(n * 2); this.G = new Float32Array(n); this.K = new Float32Array(n); this.Y = new Float32Array(n);
    this.L = [[], []]; this.p = [[1e9, 1e9], [1e9, 1e9]];
    const t = this.tex = new THREE.DataTexture(this.D, n, 2, THREE.RGBAFormat, THREE.HalfFloatType);
    t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  }
  static bianca(x, z) { return Math.abs(Math.floor(x * 7.3 + z * 3.1)) % 10 > 7 ? 1 : 0; }   // due su dieci
  // a tappe (LAV.metti): 7344 lampioni per 96 punti in un colpo solo sarebbero uno scatto. più lontana dalla riva, più debole: davanti ha qualcosa
  *riva(lam, mare, dentro) {
    const O = []; let n = 0;
    for (let q = 0; q < lam.length; q += 4) {
      const x = lam[q], z = lam[q + 2]; if (!dentro(x, z)) continue; if (!(++n % 60)) yield; let k = 0;
      for (let r = 15; r <= 100 && !k; r += 17) for (let a = 0; a < 16 && !k; a++) if (mare(x + Math.cos(a / 16 * TAU) * r, z + Math.sin(a / 16 * TAU) * r) > 1) k = r < 50 ? 1 : 0.55;
      if (k) O.push([x, z, lam[q + 1], Orizzonte.bianca(x, z), k]);
    }
    this.L[0] = O; this.p[0][0] = 1e9;
  }
  passo(x, z, r, max) {
    const p = this.p[r]; if (Math.abs(x - p[0]) + Math.abs(z - p[1]) < 0.05) return; p[0] = x; p[1] = z;
    const n = this.n, C = this.C.fill(0), G = this.G.fill(0), K = this.K.fill(4000), Y = this.Y.fill(8);
    for (const [lx, lz, ly, w, k] of this.L[r]) {
      const dx = lx - x, dz = lz - z, d = Math.hypot(dx, dz); if (d > max || d < 3) continue;
      const q = dx / (Math.abs(dx) + Math.abs(dz)), u = (dz >= 0 ? 1 - q : 3 + q) / 4 * n, s = Math.max(0.75, n / TAU * 1.2 / d), I = k * Math.min(1.6, (60 / d) ** 0.6) * Math.min(1, (max - d) / (0.25 * max)), m = Math.ceil(3 * s) + 1;
      for (let i = Math.floor(u) - m; i <= u + m; i++) { const e = (i + 0.5 - u) / s, g = Math.exp(-0.5 * e * e) * I, j = ((i % n) + n) % n, v = g + 1e-6 / (1 + Math.abs(i - u)); C[j * 2] += g; C[j * 2 + 1] += g * w; if (v > G[j]) { G[j] = v; K[j] = d; Y[j] = ly; } }
    }
    for (let i = 0, o = r * n * 4; i < n; i++, o += 4) { this.D[o] = H(C[i * 2]); this.D[o + 1] = H(C[i * 2 + 1]); this.D[o + 2] = H(K[i]); this.D[o + 3] = H(Y[i]); }
    this.tex.needsUpdate = true;
  }
}
