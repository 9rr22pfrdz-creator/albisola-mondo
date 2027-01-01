// Le ali di stoffa della tuta (gt71): tre membrane, una per lato fra braccio e fianco, una fra le gambe. Seguono le ossa vere del corpo a ogni disegno (dopo la posa),
// si gonfiano col carico, tremano al bordo d'uscita e sbattono quando stallano; chiuse stanno arrotolate sui fianchi. Il materiale è quello della vela: nessun
// programma grafico in più. Finché dura il lancio il corpo porta la tuta e il casco; poi resta la tuta finché si è a piedi all'aperto. Il volo è in js/tuta.js.
import * as THREE from 'three';
import { BI, PERSONA, buildLook } from './persona.js?v=gt100';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// nome, stoffa, bordo, riga, calzoni
export const TINTE = [
  ['blu e arancio', '#1550a8', '#f4631e', '#f6f1e4', '#14233f'],
  ['rossa e crema', '#c3202b', '#f3ead6', '#1b1c20', '#26272c'],
  ['verde acqua e viola', '#0fa59b', '#5a2b8c', '#ffd23f', '#2b1b45'],
  ['gialla e nera', '#f5b90f', '#191a1e', '#f6f1e4', '#1c1d21'],
];
export const tutaLook = (L, i) => { const t = TINTE[i] || TINTE[0]; return { ...L, top: 'felpa', topC: t[1], top2C: t[2], bottom: 'tuta', bottomC: t[4], bottom2C: t[2] }; };   // com'è il corpo con la tuta addosso
const SCURO = '#101216', lin = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => Math.pow(v / 255, 2.2)); };
// griglia di un'ala: colonne dal fianco alla mano, righe dal braccio al bordo; ogni riquadro ha il suo colore (0 stoffa, 1 bordo, 2 riga, 3 cuciture scure)
const UB = [0, 0.1, 0.2, 0.315, 0.335, 0.44, 0.54, 0.645, 0.665, 0.78, 0.89, 1], WB = [0, 0.12, 0.27, 0.42, 0.56, 0.66, 0.80, 0.94, 1], UG = [0, 0.09, 0.2, 0.32, 0.34, 0.5, 0.66, 0.68, 0.8, 0.91, 1];
const tinB = (i, j) => (j === 7 || i === 3 || i === 7 ? 3 : j === 5 ? 2 : j > 5 ? 1 : 0), tinG = (i, j) => (j === 7 || i === 3 || i === 6 ? 3 : j === 5 ? 2 : j > 5 ? 1 : 0);
class Pezzo {   // una membrana: posizioni calcolate sulla griglia, poi copiate nei quattro vertici di ogni riquadro
  constructor(U, W, tin, o) {
    this.U = U; this.W = W; this.n = U.length; this.m = W.length; this.tin = tin; this.o = o; this.p = new Float32Array(this.n * this.m * 3); this.q = new Float32Array(this.n * this.m * 3); this.v = (this.n - 1) * (this.m - 1) * 4;
  }
  colora(C, col) { let k = this.o * 3; for (let j = 0; j + 1 < this.m; j++) for (let i = 0; i + 1 < this.n; i++) { const c = C[this.tin(i, j)]; for (let a = 0; a < 4; a++) { col[k++] = c[0]; col[k++] = c[1]; col[k++] = c[2]; } } }
  indici(I) { for (let k = 0; k < this.v; k += 4) I.push(this.o + k, this.o + k + 1, this.o + k + 2, this.o + k, this.o + k + 2, this.o + k + 3); }
  scrivi(P, N) {   // normali dalle differenze fra i vicini, poi i riquadri
    const { n, m, p, q } = this; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const a = (j * n + Math.max(0, i - 1)) * 3, b = (j * n + Math.min(n - 1, i + 1)) * 3, c = (Math.max(0, j - 1) * n + i) * 3, d = (Math.min(m - 1, j + 1) * n + i) * 3, k = (j * n + i) * 3;
      const ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[d] - p[c], by = p[d + 1] - p[c + 1], bz = p[d + 2] - p[c + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = 1 / (Math.hypot(x, y, z) || 1); q[k] = x * l; q[k + 1] = y * l; q[k + 2] = z * l;
    }
    let k = this.o * 3; for (let j = 0; j + 1 < m; j++) for (let i = 0; i + 1 < n; i++) for (let a = 0; a < 4; a++) { const g = ((j + (a > 1 ? 1 : 0)) * n + i + (a === 1 || a === 2 ? 1 : 0)) * 3; P[k] = p[g]; N[k++] = q[g]; P[k] = p[g + 1]; N[k++] = q[g + 1]; P[k] = p[g + 2]; N[k++] = q[g + 2]; }
  }
}
// punto di un osso con uno scarto nel suo sistema, scritto in o
const punto = (o, m, x, y, z) => { const e = m.elements; o[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; return o; };
const tra = (o, a, b, t) => { o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; return o; };
const spezza = (o, L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1].t) i++; const a = L[i], b = L[i + 1]; return tra(o, a.p, b.p, clamp((t - a.t) / (b.t - a.t), 0, 1)); };   // lungo una spezzata [{ t, p }]
const nodi = (...t) => t.map((q) => ({ t: q, p: [0, 0, 0] }));
export class Stoffa {
  constructor(H, T) {
    this.H = H; this.T = T; this.t = 0; this.fatta = -1; this.mia = null; this.miaK = ''; this.prima = null; const F = this.F = [new Pezzo(UB, WB, tinB, 0)]; F.push(new Pezzo(UB, WB, tinB, F[0].v)); F.push(new Pezzo(UG, WB, tinG, F[0].v * 2)); const n = F[2].o + F[2].v, I = [];
    for (const f of F) f.indici(I); const g = this.geo = new THREE.BufferGeometry(), at = (k, d) => { const a = new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3); if (d) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.aP = at('position', 1); this.aN = at('normal', 1); this.aC = at('color'); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.4);
    // spezzate: braccio (spalla, gomito, polso), fianco (ascella, fianco, anca, coscia); gambe
    this.br = nodi(0, 0.5, 1); this.fi = nodi(0, 0.3, 0.62, 1); this.gL = nodi(0, 0.46, 0.9, 1); this.gR = nodi(0, 0.46, 0.9, 1); this.a = [0, 0, 0]; this.b = [0, 0, 0]; this.c = [0, 0, 0]; this.d = [0, 0, 0]; this.pl = [0, 0, 0]; const P = H.VOL && H.VOL.para; if (P && P.mat) this.crea(P.mat);
  }
  // nel gruppo dell'eroe col materiale della vela (js/para.js): dall'avvio, nascoste
  crea(mat) {
    const m = this.mesh = new THREE.Mesh(this.geo, mat); m.castShadow = true; m.visible = false; m.matrixAutoUpdate = false; this.H.HERO.add(m); const su = THREE.Mesh.prototype.updateMatrixWorld;
    m.updateMatrixWorld = (f) => { if (m.visible && this.sporco) { const B = this.H.HM.body(); this.sporco = false; if (B) this.cuci(B.bm); } su.call(m, f); };   // il corpo si è appena messo in posa (js/foot.js): le ossa sono quelle di questo disegno
  }
  tinta(i) { if (i === this.fatta) return; this.fatta = i; const t = TINTE[i] || TINTE[0], C = [lin(t[1]), lin(t[2]), lin(t[3]), lin(SCURO)]; for (const f of this.F) f.colora(C, this.aC.array); this.aC.needsUpdate = true; }
  cuci(M) {
    const T = this.T, k = sst(0, 1, T.vis), v = T.v, t = this.t, aer = Math.min(1.7, (v / 44) ** 2), st = T.st, gonf = (0.55 + 0.45 * clamp(T.car, 0, 2.4)) * (1 - 0.7 * st), tr = (0.10 + 0.9 * k) * aer, mo = st * 0.055 + T.fre * 0.03 + (1 - k) * 0.012;
    const e = M[BI.sp3].elements, nx = -e[8], ny = -e[9], nz = -e[10], { a, b, c, d, br, fi, pl } = this, w1 = 34 + v * 0.45;   // n: verso la schiena, dove l'aria spinge la stoffa
    for (let s = 0; s < 2; s++) {
      const x = s ? -1 : 1, q = s ? 'R' : 'L', f = this.F[s], U = f.U, W = f.W, p = f.p; let o = 0;
      punto(br[0].p, M[BI['uarm' + q]], 0, -0.02, 0); punto(br[1].p, M[BI['fore' + q]], 0, 0, 0); punto(br[2].p, M[BI['hand' + q]], 0, 0, 0);
      punto(fi[0].p, M[BI['uarm' + q]], -x * 0.02, -0.05, 0); punto(fi[1].p, M[BI.sp3], x * 0.115, -0.03, 0.01); punto(fi[2].p, M[BI.hips], x * 0.125, 0.02, 0); punto(fi[3].p, M[BI['thigh' + q]], x * 0.02, -0.36, 0);
      const A = br[0].p, P = br[2].p, K = fi[3].p, g = M[BI['thigh' + q]].elements, dx = -g[4], dy = -g[5], dz = -g[6], tx = P[0] + dx * 0.27, ty = P[1] + dy * 0.27, tz = P[2] + dz * 0.27;   // la punta: dal polso verso i piedi
      const ex = e[0] * x, ey = e[1] * x, ez = e[2] * x;
      for (let j = 0; j < f.m; j++) {
        const w = W[j]; spezza(d, fi, w); const hx = P[0] + (tx - P[0]) * w, hy = P[1] + (ty - P[1]) * w, hz = P[2] + (tz - P[2]) * w;
        for (let i = 0; i < f.n; i++, o += 3) {
          const u = U[i], u1 = 1 - u, w0 = 1 - w; spezza(c, br, u); const cv = 0.15 * u * u1;   // il bordo d'uscita rientra ad arco verso la spalla
          const bx = K[0] + (tx - K[0]) * u + (A[0] - K[0]) * cv, by = K[1] + (ty - K[1]) * u + (A[1] - K[1]) * cv, bz = K[2] + (tz - K[2]) * u + (A[2] - K[2]) * cv;
          let X = c[0] * w0 + bx * w + d[0] * u1 + hx * u - (A[0] * u1 * w0 + P[0] * u * w0 + K[0] * u1 * w + tx * u * w), Y = c[1] * w0 + by * w + d[1] * u1 + hy * u - (A[1] * u1 * w0 + P[1] * u * w0 + K[1] * u1 * w + ty * u * w), Z = c[2] * w0 + bz * w + d[2] * u1 + hz * u - (A[2] * u1 * w0 + P[2] * u * w0 + K[2] * u1 * w + tz * u * w);
          const lib = Math.min(1, u * 5) * Math.min(1, u1 * 6 + 0.25 * w), on = (0.0035 + 0.017 * w * w) * tr * (Math.sin(t * w1 - w * 8 + u * 6 + s) + 0.6 * Math.sin(t * w1 * 1.63 + u * 13 - w * 5 + s * 2)) + mo * w * Math.sin(t * 21 - w * 5 + u * 4 + s * 1.3), h = lib * (0.085 * gonf * Math.sin(Math.PI * (0.04 + 0.92 * u)) * Math.sin(Math.PI * Math.min(1, 0.1 + w * 0.72)) + on);
          X += nx * h; Y += ny * h; Z += nz * h;
          if (k < 1) { const r = 0.045 + 0.05 * Math.sin(Math.PI * u) * Math.sin(Math.PI * clamp(w, 0.05, 0.95)) * (1 + 0.5 * tr * Math.sin(t * 37 + w * 9 + s)), z = (u - 0.5) * 0.05; X += (d[0] + ex * r + nx * z - X) * (1 - k); Y += (d[1] + ey * r + ny * z - Y) * (1 - k); Z += (d[2] + ez * r + nz * z - Z) * (1 - k); }   // chiusa: un rotolo lungo il fianco
          p[o] = X; p[o + 1] = Y; p[o + 2] = Z;
        }
      }
    }
    { // fra le gambe: dall'inguine alle caviglie, col bordo teso fra i piedi
      const f = this.F[2], p = f.p, { gL, gR } = this; let o = 0; for (const [L, q, x] of [[gL, 'L', 1], [gR, 'R', -1]]) { punto(L[0].p, M[BI.hips], x * 0.05, -0.05, 0); punto(L[1].p, M[BI['shin' + q]], 0, 0, 0); punto(L[2].p, M[BI['foot' + q]], 0, 0, 0); punto(L[3].p, M[BI['shin' + q]], 0, -0.52, 0); }
      tra(pl, gL[0].p, gR[0].p, 0.5);
      for (let j = 0; j < f.m; j++) {
        const w = f.W[j] * (0.05 + 0.95 * k); spezza(a, gL, w); spezza(b, gR, w);   // chiusa si arrotola verso l'inguine
        for (let i = 0; i < f.n; i++, o += 3) {
          const u = f.U[i], z = 4 * u * (1 - u), cv = 0.20 * z * w * w; tra(c, a, b, u); tra(c, c, pl, cv);
          const h = z * Math.min(1, w * 2.4) * (0.10 * gonf * Math.sin(Math.PI * Math.min(1, 0.12 + w * 0.7)) * k + (0.004 + 0.020 * w * w) * tr * (Math.sin(t * w1 * 0.93 - w * 9 + u * 5) + 0.6 * Math.sin(t * w1 * 1.5 + u * 11 - w * 4)) + mo * w * Math.sin(t * 19 - w * 5 + u * 3)), X = c[0] + nx * h, Y = c[1] + ny * h, Z = c[2] + nz * h;
          p[o] = X; p[o + 1] = Y; p[o + 2] = Z;
        }
      }
    }
    for (const f of this.F) f.scrivi(this.aP.array, this.aN.array); this.aP.needsUpdate = this.aN.needsUpdate = true;
  }
  // ---------- il corpo con la tuta addosso: la forma è quella di js/persona.js coi colori della tuta. Si prepara in volo, un pezzo alla volta non serve: pochi millisecondi
  prepara() {
    const B = this.H.HM.body(), G = this.H.G; if (!B || !PERSONA.ready) return false; const i = this.T.R.tinta | 0, k = B.lookK + i; if (k === this.miaK) return true; if (this.mia && this.mia !== B.mesh.geometry) this.mia.dispose();
    this.mia = buildLook(tutaLook(G.look, i)); this.miaK = k; return true;
  }
  veste() { const B = this.H.HM.body(); if (!B || !this.prepara() || B.mesh.geometry === this.mia) return; this.prima = B.mesh.geometry; B.mesh.geometry = this.mia; B.helmet(B.helm); }
  spoglia() { const B = this.H.HM.body(), p = this.prima; this.prima = null; if (!B || !p) return; if (B.mesh.geometry === this.mia) { B.mesh.geometry = p; B.helmet(B.helm); } else p.dispose(); }   // se intanto si è cambiato vestito vale quello nuovo
}
