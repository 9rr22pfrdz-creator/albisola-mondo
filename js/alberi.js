// Alberi (gt62): diciassette specie in stile col gioco ma con volume vero. La chioma ricca è un nocciolo di ciuffi pieni, più scuri sotto e
// nelle pieghe, coperto di rametti: quadretti piantati di sbieco che l'ombreggiatore ritaglia a foglie con una soglia (niente
// trasparenze da ordinare). La forma leggera è lo stesso ingombro con pochi triangoli, senza ritagli: alberi lontani e ombre.
// Costo: tutte le specie hanno lo stesso numero di triangoli e i vertici stanno in una piccola texture, così gli alberi di un quarto di
// riquadro sono una sola InstancedMesh (una chiamata; prima una per specie). Cambia solo il tratto di vertici disegnato (alberiLod).
// Per la stessa ragione gli indici sono uguali per tutte le specie (gt74): i triangoli vanno a coppie col lato in comune, quattro vertici
// invece di sei, e di ogni gruppo si disegna solo fin dove arriva la specie che ne ha di più.
// Nei riquadri: trees = [x, z, specie, scala, (1 o 2: vedi tools/alberate.py)]. Raggi e altezze qui sotto valgono a scala 1 e sono gli
// stessi di tools/alberate.py (SP) e tools/lontano.py (CHIOMA): se cambiano qui, cambiano anche là.
import * as THREE from 'three';
import { DN } from './daynight.js?v=gt102';
import { gemella } from './uniti.js?v=gt102';

export const LATIFOGLIA = 0, PINO = 1, PALMA = 2, CIPRESSO = 3, LECCIO = 4, ARBUSTO = 5, OLIVO = 6, OLEANDRO = 7, PLATANO = 8, PERO = 9, CEDRO = 10, MAGNOLIA = 11, MARITTIMO = 12, NANA = 13, QUERCIA = 14, MACCHIA = 15, SIEPE = 16;   // la siepe squadrata non sta nei dati: la piantano i luoghi simbolo (piantaVerde)
//            nome, altezza, raggio della chioma, tronco (raggio dell'urto; 0 = si attraversa), massa quando lo si abbatte
export const SPECIE = [['latifoglia', 8.4, 2.6, 0.32, 0.1], ['pino domestico', 11, 4.1, 0.36, 0.12], ['palma', 9.6, 2.4, 0.3, 0.07], ['cipresso', 11, 1.7, 0.3, 0.07], ['leccio', 7.6, 3, 0.35, 0.12], ['arbusto', 1.5, 0.95, 0, 0], ['olivo', 4.8, 2, 0.32, 0.08], ['oleandro', 2.7, 1.3, 0, 0],
  ['platano', 14, 4.2, 0.42, 0.13], ['pero da fiore', 7.9, 1.6, 0.27, 0.07], ['cedro', 14, 4.3, 0.42, 0.13], ['magnolia', 9.5, 2.9, 0.34, 0.1], ['pino marittimo', 13, 2.8, 0.36, 0.12], ['palma nana', 1.9, 1.3, 0, 0], ['quercia', 9, 3.1, 0.34, 0.11], ['macchia', 3.1, 1.8, 0, 0], ['siepe', 1, 0.75, 0, 0]];
const NS = SPECIE.length, NV = 460, NL = 88, RIGA = 1024;   // triangoli della forma ricca e di quella leggera; larghezza della texture dei vertici

// ---------------------------------------------------------------- forme
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const cas = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
const ICO = [0, 1].map((d) => { const g = new THREE.IcosahedronGeometry(1, d), p = (g.index ? g.toNonIndexed() : g).attributes.position.array, T = []; for (let i = 0; i < p.length; i += 9) T.push([0, 3, 6].map((k) => nrm([p[i + k], p[i + k + 1], p[i + k + 2]]))); return T; });
// tipo di superficie: 0 corteccia, 1 foglie, 2 fronda (u lungo, v attraverso), 3 foglie con fiori, 4 … 4.9 piano di rami (dal tronco all'orlo)
class Forma {
  constructor(seme, scalaFoglie = 1, stira = 1) { this.T = []; this.r = cas(seme); this.sf = scalaFoglie; this.st = stira; }
  tri(P, N, C, U, k) { this.T.push({ P, N, C, U, k }); }
  // tronco o ramo: anelli [x, y, z, raggio], n lati
  tronco(A, col, n = 6, giu = 0.72) {
    const c = lin(col), G = A.map(([x, y, z, r], i) => { const o = []; for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2; o.push([[x + Math.cos(a) * r, y, z + Math.sin(a) * r], [Math.cos(a), 0, Math.sin(a)], q / n, y]); } return o; }), y0 = A[0][1], y1 = A[A.length - 1][1];
    for (let i = 0; i + 1 < G.length; i++) for (let q = 0; q < n; q++) { const a = G[i][q], b = G[i][(q + 1) % n], d = G[i + 1][q], e = G[i + 1][(q + 1) % n], u1 = b[2] || 1;
      const f = (v, u) => [v[0], v[1], c.map((k) => k * mix(1, giu, sst(y0 + (y1 - y0) * 0.45, y1, v[3]))), [u * 1.5, v[3] * 0.35]], t = (x, y, z) => this.tri([x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]], [x[3], y[3], z[3]], 0);
      if (A[i + 1][3] > 0.02) { t(f(a, a[2]), f(d, a[2]), f(e, u1)); t(f(a, a[2]), f(e, u1), f(b, u1)); } else t(f(a, a[2]), f(d, a[2]), f(b, u1)); }
  }
  // chioma: ciuffi [x, y, z, rx, ry, rz, (colore)] con ombra per vertice; i triangoli finiti dentro un altro ciuffo si buttano
  chioma(L, col, { det = 0, mosso = 0.16, scuro = 0.42, k = 1, piatto = 0, foglia = 0 } = {}) {
    const lo = Math.min(...L.map((c) => c[1] - c[4])), hi = Math.max(...L.map((c) => c[1] + c[4])), base = lin(col), off = L.map(() => [this.r() * 9, this.r() * 9, this.r() * 9]);
    const onda = (n, o) => (Math.sin(n[0] * 3.7 + o[0]) * Math.cos(n[2] * 4.1 + o[1]) + Math.sin(n[1] * 5.3 + o[2] + n[0] * 2.3)) * 0.5;
    const VV = L.map((c, i) => { const cc = c[6] ? lin(c[6]) : base; return (n) => {
        const m = 1 + mosso * onda(n, off[i]), p = [c[0] + n[0] * c[3] * m, c[1] + (n[1] < 0 && piatto ? n[1] * (1 - piatto) : n[1]) * c[4] * m, c[2] + n[2] * c[5] * m]; let e = 9; L.forEach((q, j) => { if (j !== i) e = Math.min(e, Math.hypot((p[0] - q[0]) / q[3], (p[1] - q[1]) / q[4], (p[2] - q[2]) / q[5])); });
        const no = nrm([n[0] / c[3], n[1] / c[4], n[2] / c[5]]), h = (p[1] - lo) / (hi - lo || 1), o = mix(scuro, 1.12, sst(-0.05, 0.95, h * 0.75 + 0.25 * (no[1] * 0.5 + 0.5))) * mix(0.62, 1, sst(0.92, 1.4, e)) * (0.93 + 0.14 * (onda(n, off[i]) * 0.5 + 0.5));
        return { p, no, e, c: [cc[0] * o * mix(0.96, 1.05, h), cc[1] * o, cc[2] * o * mix(1.1, 0.9, h)] }; }; });
    L.forEach((_c, i) => { const V = VV[i];
      for (const t of ICO[det]) {
        const v = t.map(V); if (v.every((q) => q.e < 0.94)) continue; const f = [0, 1, 2].map((q) => Math.abs(v.reduce((s, w) => s + w.no[q], 0))), ax = f[1] > f[0] && f[1] > f[2] ? 1 : f[0] > f[2] ? 0 : 2;
        const U = v.map(({ p }) => (ax === 1 ? [p[0] / this.sf, p[2] / this.sf] : [(ax ? p[0] : p[2]) / this.sf, p[1] / this.sf / this.st]).map((q, g) => q + off[i][g])); this.tri(v.map((q) => q.p), v.map((q) => q.no), v.map((q) => foglia ? q.c.map((w) => w * 0.8) : q.c), U, k);
      }
    });
    if (foglia) this.velo(() => { const i = Math.floor(this.r() * L.length), y = this.r() * 1.75 - 0.75, a = this.r() * 6.283, w = Math.sqrt(1 - y * y), v = VV[i]([Math.cos(a) * w, y, Math.sin(a) * w]); return v.e < 1.02 ? null : v; }, foglia, { k: k === 3 ? 6 : 5 });
  }
  // rametti sciolti: quadretti col contorno di foglie piantati di sbieco sulla chioma, finché ci sono triangoli
  velo(punto, g, { k = 5, su = 1, ripido = 1.1, n = 999 } = {}) {
    for (let t = 0; t < 3000 && n > 0 && this.T.length + 2 <= NV; t++) {
      const v = punto(); if (!v) continue; n--; const N = v.no, r3 = () => this.r() * 2 - 1, f = nrm([N[0] + r3() * ripido, N[1] + r3() * ripido * 0.8, N[2] + r3() * ripido]), a = nrm([f[1] * 0.3 - f[2], f[2] * 0.2 - f[0] * 0.3 + 0.01, f[0] - f[1] * 0.2]), d = a[0] * f[0] + a[1] * f[1] + a[2] * f[2], A = nrm(a.map((q, i) => q - f[i] * d)), B = [f[1] * A[2] - f[2] * A[1], f[2] * A[0] - f[0] * A[2], f[0] * A[1] - f[1] * A[0]];
      const s = g * (0.75 + this.r() * 0.5), kk = k + this.r() * 0.9, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const o = A.map((w, i) => (w * x + B[i] * y * su) * s), e = (o[0] * N[0] + o[1] * N[1] + o[2] * N[2]) / s; return { p: o.map((w, i) => w + v.p[i]), u: [x, y], c: v.c.map((w) => w * (0.98 + 0.24 * e)) }; });
      for (const w of [[0, 1, 2], [0, 2, 3]]) this.tri(w.map((i) => q[i].p), [N, N, N], w.map((i) => q[i].c), w.map((i) => q[i].u), kk);
    }
  }
  // solido di rotazione mosso: profilo [y, raggio], n lati (cipressi)
  fuso(Q, col, n, { mosso = 0.12, scuro = 0.55 } = {}) {
    const c = lin(col), y0 = Q[0][0], y1 = Q[Q.length - 1][0], o = this.r() * 9, G = Q.map(([y, r], i) => { const d = i ? (Q[Math.min(Q.length - 1, i + 1)][1] - Q[i - 1][1]) / (Q[Math.min(Q.length - 1, i + 1)][0] - Q[i - 1][0]) : -1; return Array.from({ length: n + 1 }, (_, q) => { const a = q / n * Math.PI * 2 + i * 0.35, m = 1 + mosso * Math.sin(a * 3 + i * 2.1 + o) * Math.cos(a * 2 - i * 1.3), h = (y - y0) / (y1 - y0), s = mix(scuro, 1.1, sst(0, 0.9, h)) * (0.9 + 0.2 * Math.sin(a * 3 + i * 2.1 + o)); return [[Math.cos(a) * r * m, y, Math.sin(a) * r * m], nrm([Math.cos(a), -d, Math.sin(a)]), c.map((k) => k * s), [q / n * 5 / this.sf, y / this.sf / this.st]]; }); });
    for (let i = 0; i + 1 < G.length; i++) for (let q = 0; q < n; q++) { const a = G[i][q], b = G[i][q + 1], d = G[i + 1][q], e = G[i + 1][q + 1], t = (...v) => this.tri(v.map((w) => w[0]), v.map((w) => w[1]), v.map((w) => w[2]), v.map((w) => w[3]), 1); if (Q[i + 1][1] > 0.02) t(a, d, e); if (Q[i][1] > 0.02) t(a, e, b); if (Q[i + 1][1] <= 0.02) t(a, d, b); }
  }
  // piano di rami (cedro): stella a n punte che pende al bordo
  piano(x, y, z, R, n, col, { alto = 0.5, pende = 0.35, giro = 0 } = {}) {
    const c = lin(col), P = [], cima = [x, y + alto, z], fondo = [x, y - 0.25, z]; for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2 + giro, r = R * (q % 2 ? 0.62 : 0.92 + this.r() * 0.2); P.push([x + Math.cos(a) * r, y - pende * (q % 2 ? 0.45 : 1) * (0.7 + this.r() * 0.5), z + Math.sin(a) * r]); }
    const uv = (p) => [p[0] / this.sf, p[2] / this.sf], N = (p) => nrm([(p[0] - x) / R * 0.5, 1, (p[2] - z) / R * 0.5]), G = (p) => nrm([(p[0] - x) / R, -0.55, (p[2] - z) / R]);
    for (let q = 0; q < n; q++) { const a = P[q], b = P[(q + 1) % n]; this.tri([cima, b, a], [[0, 1, 0], N(b), N(a)], [c.map((k) => k * 0.6), c.map((k) => k * 1.15), c.map((k) => k * 1.15)], [uv(cima), uv(b), uv(a)], [4, 4.9, 4.9]); this.tri([fondo, a, b], [[0, -1, 0], G(a), G(b)], [c.map((k) => k * 0.3), c.map((k) => k * 0.62), c.map((k) => k * 0.62)], [uv(fondo), uv(a), uv(b)], [4, 4.9, 4.9]); }
  }
  // fronda: esce da (x, y, z) verso l'azimut a, sale di e poi pende; si vede da sopra e da sotto
  fronda(x, y, z, a, L, e, pende, w, col, seg = 3) {
    const c = lin(col), ca = Math.cos(a), sa = Math.sin(a), S = []; let r = 0, h = 0, an = e; for (let i = 0; i <= seg; i++) { S.push([r, h, w * [0.35, 1, 0.8, 0.12][Math.round(i * 3 / seg)], an]); r += Math.cos(an) * L / seg; h += Math.sin(an) * L / seg; an -= pende / seg; }
    for (let i = 0; i < seg; i++) { const q = [S[i], S[i + 1]].flatMap(([r0, h0, w0, g], k) => [-1, 1].map((s) => ({ p: [x + ca * r0 - sa * w0 * s, y + h0 - w0 * 0.25, z + sa * r0 + ca * w0 * s], n: nrm([-Math.sin(g) * ca - sa * s * 0.4, Math.cos(g), -Math.sin(g) * sa + ca * s * 0.4]), u: [(i + k) / seg * L, s], c: c.map((v) => v * mix(0.62, 1.1, (i + k) / seg)) })));
      for (const [f, g, m] of [[0, 1, 2], [2, 1, 3]]) { const v = [q[f], q[g], q[m]], ver = (o, s) => this.tri(o.map((k) => k.p), o.map((k) => k.n.map((b, j) => j === 1 ? b * s : b)), o.map((k) => k.c.map((b) => b * (s < 0 ? 0.62 : 1))), o.map((k) => k.u), 2); ver([v[0], v[1], v[2]], 1); ver([v[0], v[2], v[1]], -0.2); } }
  }
}
// siepe squadrata: un blocco lungo, largo e alto 1, appena gonfio e mosso; i rametti (velo) ne rompono gli spigoli
const blocco = (f, col, nx, ny, nz) => {
  const c = lin(col), o = f.r() * 9, V = (x, y, z, n) => { const g = 0.045 * Math.sin(x * 5.3 + y * 7.1 + o) * Math.cos(z * 6.1 - y * 3.7 + o), k = mix(0.42, 1.12, sst(-0.1, 1, y * 0.75 + 0.25 * (n[1] * 0.5 + 0.5))) * (0.92 + g * 1.8), q = 1 - 0.09 * sst(0.7, 1, y); return { p: [x * q + n[0] * g, y * 0.98 + (n[1] > 0 ? g : 0), z * q + n[2] * g], no: nrm([n[0] + x * 0.5, n[1] + (y - 0.5) * 0.4, n[2] + z * 0.5]), c: c.map((w) => w * k), u: [(Math.abs(n[0]) > 0.5 ? z : x) / f.sf + o, (Math.abs(n[1]) > 0.5 ? z : y) / f.sf + o] }; };
  const lato = (P, n, a, b) => { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => V(...P(u / a, v / b), n)); for (const t of [[0, 1, 2], [0, 2, 3]]) f.tri(t.map((k) => q[k].p), t.map((k) => q[k].no), t.map((k) => q[k].c), t.map((k) => q[k].u), 1); } };
  lato((u, v) => [u - 0.5, v, 0.5], [0, 0, 1], nx, ny); lato((u, v) => [0.5 - u, v, -0.5], [0, 0, -1], nx, ny); lato((u, v) => [0.5, v, 0.5 - u], [1, 0, 0], nz, ny); lato((u, v) => [-0.5, v, u - 0.5], [-1, 0, 0], nz, ny); lato((u, v) => [u - 0.5, 1, 0.5 - v], [0, 1, 0], nx, nz); return V;
};
// n ciuffi sparsi sul guscio di una chioma (centro x y z, mezza larghezza R, mezza altezza H): punta = quanto si stringe in alto
const nuvola = (f, x, y, z, R, H, n, r0, T, { punta = 0, basso = -0.75 } = {}) => Array.from({ length: n }, (_, i) => {
  const v = mix(basso, 0.96, (i + 0.5) / n), a = i * 2.39996 + f.r() * 0.7, w = Math.sqrt(1 - v * v) * (1 - punta * (v * 0.5 + 0.5)), q = r0 * (0.86 + f.r() * 0.3) * (1 - punta * 0.45 * (v * 0.5 + 0.5)), k = R - q * 0.92;
  return [x + Math.cos(a) * w * k, y + v * (H - q * 0.8), z + Math.sin(a) * w * k, q, q * (0.8 + f.r() * 0.16), q, T[Math.floor(f.r() * T.length)]]; });
const giro = (n, f, s = 0) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2 + s, i));
// ogni specie: (ricca) => Forma. ricca = false: la stessa sagoma con pochi triangoli, appena più stretta (fa anche l'ombra)
const FARE = [
  (v) => { const f = new Forma(3, 1.9); f.tronco(v ? [[0, 0, 0, 0.21], [0.03, 1.4, 0, 0.15], [0.05, 3.4, 0.03, 0.12]] : [[0, 0, 0, 0.19], [0.05, 3.4, 0, 0.12]], '#6f6252', v ? 6 : 3); const c = '#5a7036';
    if (v) f.chioma(nuvola(f, 0, 5.5, 0, 2.6, 2.75, 8, 1.4, ['#5a7036', '#62783a', '#546a33', '#667c3c'], { punta: 0.25 }), c, { foglia: 0.72 }); else f.chioma([[0.4, 4.7, 0.5, 2.1, 1.6, 1.9], [-0.7, 5.1, -0.4, 1.75, 1.6, 1.9], [0.1, 6.6, 0, 1.6, 1.6, 1.55, '#667c3c']], c, { det: 0, mosso: 0.05 }); return f; },
  (v) => { const f = new Forma(5, 1.25), b = '#8a6249'; f.tronco(v ? [[0, 0, 0, 0.32], [0.12, 2.6, 0.02, 0.24], [0.05, 5.4, 0, 0.2], [0.0, 7.6, 0, 0.15]] : [[0, 0, 0, 0.3], [0.05, 8.2, 0, 0.16]], b, v ? 6 : 3); if (v) { f.tronco([[0.05, 5.4, 0, 0.13], [1.5, 7.9, 0.5, 0.07]], b, 4); f.tronco([[0.04, 5.9, 0, 0.12], [-1.4, 8.1, -0.6, 0.07]], b, 4); } const c = '#506a2d';
    if (v) f.chioma([[0, 9.2, 0, 2.6, 1.5, 2.5, '#5a7532'], [2.1, 8.6, 0.6, 1.9, 1.15, 1.9], [-1.9, 8.7, 1.1, 1.9, 1.15, 1.8, '#4a632b'], [-1.0, 8.6, -1.9, 2.0, 1.15, 1.9], [0.9, 8.5, -1.9, 1.9, 1.1, 1.7, '#567030'], [0.4, 8.5, 2.2, 1.9, 1.1, 1.7]], c, { scuro: 0.42, piatto: 0.35, foglia: 0.72 }); else f.chioma([[0, 9.0, 0, 2.9, 1.5, 2.9, '#5a7532'], [1.4, 8.4, 0.9, 2.4, 1.0, 2.4], [-1.4, 8.4, -0.9, 2.4, 1.0, 2.4]], c, { det: 0, mosso: 0.05, scuro: 0.42, piatto: 0.35 }); return f; },
  (v) => { const f = new Forma(7, 1); f.tronco(v ? [[0, 0, 0, 0.3], [0.03, 0.7, 0, 0.21], [0.06, 4.0, 0.02, 0.19], [0, 7.5, 0, 0.2]] : [[0, 0, 0, 0.26], [0, 8.2, 0, 0.2]], '#8d7e6a', v ? 7 : 3, 0.9);
    const go = '#8f7750', H = 8.2; if (v) { f.tronco([[0, 6.0, 0, 0.3], [0, 6.9, 0, 0.62], [0, 8.0, 0, 0.36], [0, H + 0.2, 0, 0.01]], go, 8, 1.15); giro(9, (a, i) => f.fronda(0, H - 0.3, 0, a, 1.7, -0.75, 0.9, 0.24, '#93815a', 2), 0.3); giro(9, (a, i) => f.fronda(0, H, 0, a, 2.6, 0.32 + (i % 2) * 0.12, 1.9, 0.36, i % 2 ? '#5a7034' : '#536a32')); giro(6, (a, i) => f.fronda(0, H + 0.08, 0, a, 2.3, 0.95, 1.5, 0.32, '#6a8040', 2), 0.35); }
    else { f.tronco([[0, 6.2, 0, 0.3], [0, 7.0, 0, 0.6], [0, H + 0.1, 0, 0.3]], go, 4, 1.15); giro(8, (a, i) => f.fronda(0, H, 0, a, 2.5, 0.35 + (i % 2) * 0.45, 1.9, 0.42, i % 2 ? '#6a8040' : '#566d33', 2)); } return f; },
  (v) => { const f = new Forma(9, 1.5, 2.2); f.tronco(v ? [[0, 0, 0, 0.2], [0, 1.4, 0, 0.17]] : [[0, 0, 0, 0.18], [0, 1.4, 0, 0.16]], '#6e5f50', v ? 6 : 3); const Q = [[0.55, 0.5], [1.5, 1.2], [3.2, 1.5], [5.2, 1.45], [7.2, 1.2], [8.9, 0.8], [10.2, 0.36], [10.9, 0.01]], V = lin('#38492e');
    if (v) { f.fuso(Q, '#334329', 9, { mosso: 0.1 }); f.velo(() => { const i = Math.floor(f.r() * 7), t = f.r(), a = f.r() * 6.283, y = mix(Q[i][0], Q[i + 1][0], t), r = mix(Q[i][1], Q[i + 1][1], t), h = y / 11; if (f.r() > r / 1.4 + 0.15) return null; const o = mix(0.6, 1.2, h) * (0.85 + f.r() * 0.3); return { p: [Math.cos(a) * r, y, Math.sin(a) * r], no: nrm([Math.cos(a), 0.25, Math.sin(a)]), c: V.map((q) => q * o) }; }, 0.42, { su: 1.7, ripido: 0.7 }); } else f.fuso([[0.6, 0.6], [2.4, 1.45], [5.4, 1.42], [8.8, 0.82], [10.9, 0.01]], '#38492e', 6, { mosso: 0.05 }); return f; },
  (v) => { const f = new Forma(11, 1.5); f.tronco(v ? [[0, 0, 0, 0.27], [0.05, 1.3, 0, 0.2], [0, 2.9, 0.05, 0.17]] : [[0, 0, 0, 0.25], [0, 2.9, 0, 0.17]], '#5a5046', v ? 6 : 3); const c = '#42522d';
    if (v) f.chioma(nuvola(f, 0, 4.95, 0, 3, 2.55, 9, 1.52, ['#42522d', '#485a31', '#3d4c2a', '#4a5c33'], { basso: -0.8 }), c, { scuro: 0.52, foglia: 0.7 }); else f.chioma([[0.5, 4.3, 0.4, 2.3, 1.7, 2.3], [-0.7, 4.4, -0.4, 2.1, 1.7, 2.2], [0.1, 5.7, 0, 1.95, 1.6, 1.9, '#4c5e34']], c, { det: 0, mosso: 0.05, scuro: 0.52 }); return f; },
  (v) => { const f = new Forma(13, 1.1), c = '#4c6030'; if (v) f.chioma([[0, 0.72, 0, 0.93, 0.78, 0.93, '#526833'], [0.3, 0.6, 0.25, 0.72, 0.62, 0.72], [-0.32, 0.62, -0.2, 0.7, 0.62, 0.72, '#475a2d']], c, { det: 1, mosso: 0.07, scuro: 0.42, foglia: 0.2 }); else f.chioma([[0, 0.72, 0, 0.92, 0.78, 0.92]], c, { det: 1, mosso: 0.04, scuro: 0.42 }); return f; },
  (v) => { const f = new Forma(15, 1.35), b = '#7b7162'; f.tronco(v ? [[0, 0, 0, 0.34], [0.1, 0.6, 0.05, 0.22], [0, 1.4, 0, 0.18]] : [[0, 0, 0, 0.28], [0, 2, 0, 0.15]], b, v ? 7 : 3); if (v) { f.tronco([[0, 1.3, 0, 0.14], [0.75, 2.5, 0.25, 0.07]], b, 4); f.tronco([[0, 1.25, 0, 0.14], [-0.7, 2.4, -0.3, 0.07]], b, 4); } const c = '#7c8767';
    if (v) f.chioma(nuvola(f, 0, 3.25, 0, 2, 1.45, 8, 0.92, ['#7c8767', '#87926f', '#737f5e', '#8c9775'], { basso: -0.6 }), c, { mosso: 0.22, scuro: 0.45, foglia: 0.52 }); else f.chioma([[0.5, 2.95, 0.4, 1.5, 0.95, 1.45], [-0.5, 2.95, -0.4, 1.5, 0.95, 1.45, '#737f5e'], [0, 3.65, 0, 1.25, 1.0, 1.2, '#8c9775']], c, { det: 0, mosso: 0.05, scuro: 0.45 }); return f; },
  (v) => { const f = new Forma(17, 0.95, 1.7), c = '#50693a'; if (v) f.chioma([[0, 1.15, 0, 0.95, 1.15, 0.95], [0.5, 1.45, 0.3, 0.72, 1.0, 0.7, '#5a7440'], [-0.5, 1.5, -0.1, 0.7, 1.05, 0.72, '#4a6235'], [0.05, 1.75, -0.4, 0.7, 0.95, 0.66, '#5a7440']], c, { k: 3, mosso: 0.12, foglia: 0.34 }); else f.chioma([[0.2, 1.3, 0.1, 1.05, 1.28, 1.0], [-0.35, 1.45, -0.15, 0.85, 1.2, 0.85]], c, { k: 3, det: 0, mosso: 0.05 }); return f; },
  (v) => { const f = new Forma(19, 2.2), b = '#b9b09b'; f.tronco(v ? [[0, 0, 0, 0.4], [0.03, 1.2, 0, 0.29], [0.08, 4.6, 0.04, 0.24]] : [[0, 0, 0, 0.36], [0, 7.5, 0, 0.18]], b, v ? 7 : 3, 0.85); if (v) for (const [x, y, z] of [[1.7, 8.2, 0.6], [-1.3, 8.6, 1.0], [-0.1, 9.6, -1.1]]) f.tronco([[0.08, 4.4, 0.04, 0.19], [x * 0.55, 6.3, z * 0.55, 0.13], [x, y, z, 0.06]], b, 4); const c = '#667a3e';
    if (v) f.chioma(nuvola(f, 0, 9.9, 0, 4.2, 3.9, 9, 2.05, ['#667a3e', '#5e733a', '#6e8243', '#748847'], { punta: 0.2, basso: -0.7 }), c, { mosso: 0.2, foglia: 1.05 }); else f.chioma([[1.1, 8.5, 0.8, 2.9, 2.1, 2.8], [-1.1, 8.6, -0.7, 2.9, 2.1, 2.8, '#5e733a'], [0.1, 11.1, 0, 2.6, 2.5, 2.5, '#748847']], c, { det: 0, mosso: 0.05 }); return f; },
  (v) => { const f = new Forma(21, 1.5), c = '#4c6636'; f.tronco(v ? [[0, 0, 0, 0.115], [0.02, 1.5, 0, 0.08], [0, 3.4, 0, 0.07]] : [[0, 0, 0, 0.1], [0, 3.4, 0, 0.07]], '#5f564c', v ? 6 : 3); if (v) for (const [x, z] of [[0.45, 0.2], [-0.35, 0.4], [-0.1, -0.45]]) f.tronco([[0, 1.9, 0, 0.05], [x, 3.4, z, 0.03]], '#5f564c', 3);
    if (v) f.chioma([[0.2, 3.5, 0.16, 0.98, 1.25, 0.98], [-0.3, 4.05, -0.12, 0.95, 1.4, 0.95, '#465f31'], [0.1, 5.25, -0.1, 0.96, 1.5, 0.96, '#526d39'], [-0.02, 6.65, 0.05, 0.68, 1.3, 0.68, '#58733a']], c, { mosso: 0.14, foglia: 0.38 }); else f.chioma([[0, 3.65, 0, 1.1, 1.4, 1.1], [0, 5.05, 0, 1.0, 1.55, 1.0, '#526d39'], [0, 6.55, 0, 0.68, 1.3, 0.68, '#58733a']], c, { det: 0, mosso: 0.05 }); return f; },
  (v) => { const f = new Forma(23, 1.3), b = '#5d5044', c = '#4b5f48'; f.tronco(v ? [[0, 0, 0, 0.4], [0, 2.2, 0, 0.29], [0.05, 8, 0, 0.18], [0, 13.2, 0, 0.03]] : [[0, 0, 0, 0.36], [0, 12, 0, 0.01]], b, v ? 6 : 3);
    const P = v ? [[2.7, 3.5], [3.7, 4.4], [4.9, 3.8], [6.0, 4.2], [7.2, 3.2], [8.3, 3.4], [9.5, 2.5], [10.6, 2.2], [11.7, 1.5]] : [[3.3, 4.1], [6.0, 3.6], [8.7, 2.7], [11, 1.5]];
    P.forEach(([y, r], i) => f.piano(Math.sin(i * 2.4) * 0.45, y, Math.cos(i * 2.4) * 0.45, r * (v ? 0.86 : 1), 8, ['#4b5f48', '#536850', '#465a42'][i % 3], { alto: v ? 0.8 : 2, pende: v ? 0.5 : 0.7, giro: i * 1.1 })); f.piano(0, 12.5, 0, 0.75, 6, '#5a7056', { alto: v ? 1.1 : 1.6, pende: 0.5 });
    if (v) f.velo(() => { const i = Math.floor(f.r() * 9), [y, r] = P[i]; if (f.r() > r / 4) return null; const a = f.r() * 6.283, q = 0.4 + 0.5 * Math.sqrt(f.r()), o = (0.62 + 0.5 * q) * mix(0.75, 1.15, i / 8), V = lin(['#4b5f48', '#566b52', '#465a42'][i % 3]); return { p: [Math.sin(i * 2.4) * 0.45 + Math.cos(a) * r * q, y + 0.62 - q * 0.75, Math.cos(i * 2.4) * 0.45 + Math.sin(a) * r * q], no: nrm([Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45]), c: V.map((w) => w * o) }; }, 0.74, { ripido: 0.32 }); return f; },
  (v) => { const f = new Forma(25, 2.6), c = '#3a4e2c'; f.tronco(v ? [[0, 0, 0, 0.25], [0, 2.6, 0, 0.18]] : [[0, 0, 0, 0.23], [0, 2.6, 0, 0.17]], '#6a6054', v ? 6 : 3);
    if (v) f.chioma(nuvola(f, 0, 5.6, 0, 2.95, 3.9, 10, 1.45, ['#3a4e2c', '#425732', '#354827', '#475d35'], { punta: 0.62, basso: -0.85 }), c, { mosso: 0.17, scuro: 0.5, foglia: 0.72 }); else f.chioma([[0, 3.9, 0, 2.65, 1.75, 2.6], [0, 5.9, 0, 2.1, 1.8, 2.05, '#40552f'], [0, 7.7, 0, 1.35, 1.65, 1.35, '#475d35']], c, { det: 0, mosso: 0.05, scuro: 0.5 }); return f; },
  (v) => { const f = new Forma(27, 1.3), b = '#7d5b47', c = '#4b6036'; f.tronco(v ? [[0, 0, 0, 0.3], [0.15, 3.2, 0, 0.23], [0, 7.4, 0.1, 0.17], [0.1, 11, 0, 0.09]] : [[0, 0, 0, 0.28], [0.05, 11, 0, 0.1]], b, v ? 6 : 3); if (v) { f.tronco([[0.03, 6.6, 0.05, 0.09], [1.3, 8.1, 0.4, 0.05]], b, 3); f.tronco([[0.03, 7.4, 0.05, 0.08], [-1.2, 9.0, -0.5, 0.05]], b, 3); }
    if (v) f.chioma([[1.2, 8.5, 0.4, 1.55, 1.05, 1.45], [-1.15, 9.4, -0.5, 1.5, 1.05, 1.5, '#435732'], [0.2, 9.7, 1.1, 1.35, 1.0, 1.3], [0.1, 11.4, 0, 1.75, 1.35, 1.7, '#566d3c']], c, { mosso: 0.2, scuro: 0.4, foglia: 0.62 }); else f.chioma([[0.8, 8.7, 0.4, 1.8, 1.05, 1.7], [-0.7, 9.6, -0.3, 1.75, 1.05, 1.7, '#435732'], [0.1, 11.3, 0, 1.75, 1.35, 1.7, '#566d3c']], c, { det: 0, mosso: 0.05, scuro: 0.4 }); return f; },
  (v) => { const f = new Forma(29, 1), n = v ? 13 : 9; f.tronco([[0, 0, 0, 0.2], [0, 0.6, 0, 0.16]], '#7a6a54', v ? 6 : 3); giro(n, (a, i) => f.fronda(0, 0.5, 0, a, 1.45, 0.3 + (i % 2) * 0.4, 1.3, 0.26, i % 2 ? '#667f42' : '#587036', v ? 3 : 1)); if (v) giro(7, (a) => f.fronda(0, 0.6, 0, a, 1.35, 1.15, 0.7, 0.22, '#728b49', 3), 0.4); return f; },
  (v) => { const f = new Forma(31, 1.9), c = '#56672f'; f.tronco(v ? [[0, 0, 0, 0.26], [0.08, 1.6, 0, 0.18], [0, 3.6, 0, 0.14]] : [[0, 0, 0, 0.24], [0, 3.6, 0, 0.14]], '#5f5447', v ? 5 : 3);
    if (v) f.chioma(nuvola(f, 0, 5.8, 0, 3.1, 3.2, 9, 1.55, ['#56672f', '#4e5e2c', '#5e6f34', '#66743a'], { punta: 0.2, basso: -0.8 }), c, { mosso: 0.2, foglia: 0.78 }); else f.chioma([[0.8, 4.7, 0.5, 2.25, 1.9, 2.2], [-0.8, 4.8, -0.4, 2.2, 1.9, 2.25, '#4e5e2c'], [0.1, 6.8, 0, 2.0, 2.0, 1.95, '#647638']], c, { det: 0, mosso: 0.05 }); return f; },
  (v) => { const f = new Forma(33, 1.5), c = '#4b5b33'; if (v) f.chioma([[0.4, 1.15, 0.3, 1.3, 1.2, 1.25], [-0.6, 1.2, -0.3, 1.15, 1.25, 1.2, '#53643a'], [0.05, 1.95, 0, 1.15, 1.15, 1.1, '#5a6b3d']], c, { mosso: 0.22, scuro: 0.4, foglia: 0.46 }); else f.chioma([[0.15, 1.15, 0.1, 1.6, 1.2, 1.55], [0, 1.95, 0, 1.15, 1.1, 1.1, '#5a6b3d']], c, { det: 0, mosso: 0.05, scuro: 0.4 }); return f; },
  (v) => { const f = new Forma(35, 1.1), c = '#485c30', V = blocco(f, c, v ? 4 : 2, v ? 3 : 1, v ? 3 : 1); if (v) f.velo(() => { const s = f.r(), a = f.r() - 0.5, y = 0.06 + f.r() * 0.92; const q = s < 0.36 ? V(a, y, 0.5, [0, 0, 1]) : s < 0.72 ? V(a, y, -0.5, [0, 0, -1]) : V(a, 1, f.r() - 0.5, [0, 1, 0]); return { p: q.p, no: q.no, c: q.c }; }, 0.13, { ripido: 0.8 }); return f; },
];

// i triangoli a coppie: due che hanno un lato in comune (vertici uguali in tutto, colore e foglie comprese) diventano un quadrilatero
// [v0, v1, v2, v3], cioè v0 v1 v2 e v2 v1 v3. Prima chi ha un vicino libero solo; chi resta spaiato ripete l'ultimo vertice
const _f = new Float32Array(12), _i = new Int32Array(_f.buffer);
function coppie(T) {
  const ID = new Map(), VV = [], n = T.length, V = T.map((t) => [0, 1, 2].map((q) => {
    const P = t.P[q], N = t.N[q], C = t.C[q]; _f[0] = P[0]; _f[1] = P[1]; _f[2] = P[2]; _f[3] = t.k.length ? t.k[q] : t.k; _f[4] = N[0]; _f[5] = N[1]; _f[6] = N[2]; _f[7] = t.U[q][0]; _f[8] = C[0]; _f[9] = C[1]; _f[10] = C[2]; _f[11] = t.U[q][1];
    let a = 7, b = 11; for (let i = 0; i < 12; i++) { a = Math.imul(a ^ _i[i], 0x01000193); a ^= a >>> 15; b = Math.imul(b + _i[i], 0x5bd1e995); b ^= b >>> 13; }   // impronta di 53 bit: due vertici diversi non ce l'hanno uguale
    const k = (a >>> 0) * 2097152 + (b >>> 11); let r = ID.get(k); if (r === undefined) { ID.set(k, r = VV.length); VV.push(_f.slice()); } return r; }));
  const L = new Map(), lato = (a, b) => a * 65536 + b, vic = V.map(() => []), libero = new Uint8Array(n).fill(1), Q = [], F = [];
  V.forEach((t, i) => { for (let q = 0; q < 3; q++) { const a = t[q], b = t[(q + 1) % 3]; for (const [j, g] of L.get(lato(b, a)) || []) { vic[i].push([j, q]); vic[j].push([i, g]); } const k = lato(a, b), l = L.get(k); if (l) l.push([i, q]); else L.set(k, [[i, q]]); } });
  const g = vic.map((l) => l.length), via = (i) => { libero[i] = 0; for (const [j] of vic[i]) if (--g[j] === 1 && libero[j]) F.push(j); }; g.forEach((q, i) => { if (q === 1) F.push(i); });
  for (let k = 0; k < n;) {
    const i = F.length ? F.pop() : k++; if (!libero[i]) continue; let c = null; for (const w of vic[i]) if (libero[w[0]] && w[0] !== i && (!c || g[w[0]] < g[c[0]])) c = w; const t = V[i]; via(i);
    if (!c) { Q.push([i, t[0], t[1], t[2], t[2]]); continue; } const [j, q] = c, a = t[q], b = t[(q + 1) % 3]; via(j); Q.push([Math.min(i, j), t[(q + 2) % 3], a, b, V[j].find((v) => v !== a && v !== b)]);
  }
  return Q.sort((a, b) => a[0] - b[0]).map((q) => q.slice(1).map((r) => VV[r]));
}

// ---------------------------------------------------------------- texture dei vertici e delle foglie
// v: quadrilateri della forma ricca (quanti al massimo), l: di quella leggera; n: quanti ne ha ogni specie, [ricca, leggera]
let _D = null;
function dati() {
  if (_D) return _D; const S = [], F = [], conta = [];
  for (let s = 0; s < NS; s++) { S.push([]); for (const v of [1, 0]) {
    const f = FARE[s](!!v); if (!v && s !== PALMA && s !== NANA && s !== CEDRO && s !== SIEPE) { let y0 = 1e9, y1 = -1e9; for (const t of f.T) if (t.k) for (const p of t.P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const cy = (y0 + y1) / 2; for (const t of f.T) if (t.k) t.P = t.P.map((p) => [p[0] * 1.15, cy + (p[1] - cy) * 1.07, p[2] * 1.15]); }   // la forma leggera non ha i rametti che sporgono: un po' più larga, per riempire lo stesso cielo
    const n = v ? NV : NL, T = f.T.slice(0, n); conta.push(f.T.length); if (f.T.length > n) console.warn('alberi: troppi triangoli', SPECIE[s][0], v, f.T.length); for (const t of f.T) if (t.k) for (const c of t.C) { const l = (c[0] * 0.35 + c[1] * 0.6 + c[2] * 0.05) * 0.92; for (let i = 0; i < 3; i++) c[i] = mix(l, c[i] * 0.92, 0.84); }   // verdi veri: un po' spenti
    if (!v) F.push(f.T);
    S[s].push(coppie(T));
  } }
  const n = S.map((q) => q.map((l) => l.length)), v = Math.max(...n.map((q) => q[0])), l = Math.max(...n.map((q) => q[1])), righe = Math.ceil(NS * (v + l) * 12 / RIGA), A = new Float32Array(RIGA * righe * 4);
  S.forEach((q, s) => q.forEach((L, g) => L.forEach((V, i) => V.forEach((w, k) => A.set(w, ((s * (v + l) + (g ? v : 0) + i) * 4 + k) * 12)))));
  const t = new THREE.DataTexture(A, RIGA, righe, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return (_D = { t, F, conta, n, v, l });
}
// foglie a ellissi sovrapposte, che si ripete: R chiaro/scuro, G altezza (uniforme: una soglia taglia proprio quella parte), B corteccia
function foglie() {
  const N = 256, r = cas(77), B = new Float32Array(N * N).fill(0.12), H = new Float32Array(N * N), D = new Uint8Array(N * N * 4), n = 1500;
  for (let i = 0; i < n; i++) {
    const x = r() * N, y = r() * N, a = r() * 6.28, L = 7 + r() * 8, W = L * (0.36 + r() * 0.16), b = 0.25 + 0.75 * (0.35 * i / n + 0.65 * r()), ca = Math.cos(a), sa = Math.sin(a);
    for (let v = -Math.ceil(L); v <= L; v++) for (let u = -Math.ceil(L); u <= L; u++) { const p = (u * ca + v * sa) / L, q = (v * ca - u * sa) / W, d = p * p + q * q * (1 + 0.8 * p); if (d > 1) continue; const k = ((Math.round(y + v) % N + N) % N) * N + (Math.round(x + u) % N + N) % N; B[k] = b * (Math.abs(q) < 0.14 ? 0.82 : 1) * (1 - 0.35 * d); H[k] = i / n + (1 - d) * 0.02; }
  }
  const ord = Array.from(H.keys()).sort((a, b) => H[a] - H[b]), R = new Float32Array(N * N); ord.forEach((k, i) => { R[k] = i / (N * N); }); let m = 0; for (const b of B) m += b; m /= N * N;
  const on = (x, y, a, b) => Math.sin(x * a * Math.PI * 2 / N + 1.7 * Math.sin(y * b * Math.PI * 2 / N));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; D[k * 4] = Math.min(255, B[k] / m * 127.5); D[k * 4 + 1] = R[k] * 255; D[k * 4 + 2] = 128 + 55 * (0.5 * on(x, y, 6, 2) + 0.35 * on(x, y, 13, 3) + 0.3 * on(y, x, 5, 4)) ; D[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
// (x, y, z del vertice vanno presi dalla texture: position.x è solo il suo numero; instanceColor = specie, chiaro/scuro, caldo/freddo)
// (gt101) gli abbattuti svaniscono: nella parte con la virgola della specie c'è quanto (0..0.49). Da vicino a grana, punto per punto; la forma leggera e
// l'ombra perdono un ciuffo per volta, così non serve scartare punti (sulle schede dei telefoni costa anche quando non scarta niente)
const leggi = ({ v, l }) => `uniform sampler2D tForma; vec4 foTx(int k) { int i = (int(instanceColor.x + 0.5) * ${(v + l) * 4} + int(position.x + 0.5)) * 3 + k; return texelFetch(tForma, ivec2(i % ${RIGA}, i / ${RIGA}), 0); }\nfloat svanito() { return max(0.0, (instanceColor.x - floor(instanceColor.x + 0.5)) / 0.49); }\nbool caduto() { return svanito() > fract(sin(floor(position.x / 4.0) * 12.9898) * 43758.5453) * 0.98 + 0.01; }\n`;
export function materialiAlberi(M) {
  const LEGGI = leggi(dati()), u = { tForma: { value: dati().t }, tFoglie: { value: foglie() }, uLevel: DN.u.uLevel }, cy = SPECIE.map((s, i) => (chiomaDi(i).cy).toFixed(2));
  const fai = (vicino) => {
    const m = new THREE.MeshLambertMaterial(vicino ? { side: THREE.DoubleSide } : {}); if (vicino) m.defines = { SFRANGIA: 1 };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + LEGGI + `varying vec3 vFo; varying float vSb;\n#ifdef SFRANGIA\nvarying vec4 vSv;\n#endif\nconst float FCY[${NS}] = float[${NS}](${cy.join(', ')});`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = fA.w > 0.5 && fA.w != 2.0 ? normalize(fN + 0.55 * normalize(fA.xyz - vec3(0.0, FCY[int(instanceColor.x + 0.5)], 0.0) + 1e-4)) : fN;')
        .replace('#include <color_vertex>', 'vec4 fA = foTx(0), fB = foTx(1), fC = foTx(2); vec3 fN = fB.xyz; vColor = fC.rgb * instanceColor.y; if (fA.w > 0.5) vColor *= mix(vec3(0.92, 1.0, 1.06), vec3(1.1, 1.0, 0.86), instanceColor.z); vFo = vec3(fB.w, fC.w, fA.w);')
        .replace('#include <begin_vertex>', 'vec3 transformed = fA.xyz;\n#ifdef SFRANGIA\nvSv = vec4(fA.xyz, svanito());\n#else\nif (caduto()) transformed = vec3(0.0);\n#endif')
        .replace('#include <project_vertex>', '#include <project_vertex>\n { vec3 sN = normalMatrix * mat3(instanceMatrix) * fN; vSb = dot(normalize(sN), normalize(-mvPosition.xyz)); }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tFoglie; uniform float uLevel; varying vec3 vFo; varying float vSb;\n#ifdef SFRANGIA\nvarying vec4 vSv;\n#endif')
        .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor;
          #ifdef SFRANGIA
          if (vSv.w > 0.0) { vec3 gr = floor(vSv.xyz * 26.0); float n = mix(fract(sin(dot(gr, vec3(12.9898, 78.233, 37.719))) * 43758.5453), fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), 0.35); if (n < vSv.w * 1.04 - 0.02) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75), 0.45 * vSv.w); }
          #endif
          { bool ra = vFo.z > 4.95; vec4 fo = texture2D(tFoglie, ra ? vFo.xy * (vFo.z > 5.95 ? 0.55 : 0.3) + fract(vFo.z) * vec2(3.7, 7.3) : vFo.xy);
          if (vFo.z < 0.5) {   // corteccia: scaglie e solchi in verticale; sui tronchi chiari (platani) le chiazze che si staccano
            vec4 co = texture2D(tFoglie, vec2(vFo.x * 0.62, vFo.y * 0.42)), cm = texture2D(tFoglie, vec2(vFo.x * 0.27, vFo.y * 0.55) + 0.31); float pl = smoothstep(0.26, 0.36, vColor.g);
            vec3 sc = vec3((0.42 + 0.62 * fo.b) * (0.62 + 0.72 * co.r)), pt = mix(mix(vec3(0.66, 0.68, 0.5), vec3(0.8, 0.74, 0.6), step(0.36, cm.g)), vec3(1.16, 1.13, 1.02), smoothstep(0.52, 0.56, cm.g)) * (0.84 + 0.3 * fo.b);
            diffuseColor.rgb *= mix(sc, pt, pl); }
          else if (vFo.z > 1.5 && vFo.z < 2.5) { float w = fwidth(vFo.x) * 11.0, f = fract(vFo.x * 11.0 + abs(vFo.y) * 1.6);
            #ifdef SFRANGIA
            if (w < 0.7 && f > mix(1.05, 0.5, abs(vFo.y))) discard;
            #endif
            diffuseColor.rgb *= mix(1.0, 0.72 + 0.5 * f, clamp(1.4 - 2.0 * w, 0.0, 1.0)); }
          else {
            #ifdef SFRANGIA
            if (1.0 / gl_FragCoord.w < 0.9 + 1.5 * fo.g) discard;   // addosso alla camera le foglie si aprono
            if (ra ? length(vFo.xy) + (0.5 - fo.g) * 0.8 > 0.74 : fo.g < (vFo.z > 3.5 ? 0.8 * smoothstep(4.45, 4.95, vFo.z) : 0.9 * (1.0 - smoothstep(0.0, 0.62, vSb)))) discard;
            #endif
            fo.r = mix(fo.r, texture2D(tFoglie, vFo.xy * 0.23 + 0.37).r, 0.4);   // foglie, e sopra le macchie dei rametti
            diffuseColor.rgb *= 0.36 + 1.28 * fo.r; if (vFo.z > 2.5 && vFo.z < 3.5 || vFo.z > 5.95) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.2, 0.29) * (0.4 + 0.8 * fo.r), smoothstep(0.87, 0.9, fo.g) * smoothstep(0.0, 0.05, vColor.g - 0.06)); } }`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')   // i rametti hanno la luce della chioma da tutte e due le parti
        // la luce che passa fra le foglie: segue quella che c'è in giro, così in ombra non diventano nere e di notte non brillano
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (vFo.z > 0.5 ? 0.5 : 0.18) * uLevel;');
    };
    m.customProgramCacheKey = () => 'alberi6' + (vicino ? 'v' : ''); return m;
  };
  M.tree = fai(false); M.treeV = fai(true);
  M.treeO = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });   // l'ombra: la forma leggera
  M.treeO.onBeforeCompile = (sh) => { sh.uniforms.tForma = u.tForma; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + LEGGI).replace('#include <begin_vertex>', 'vec3 transformed = caduto() ? vec3(0.0) : foTx(0).xyz;'); }; M.treeO.customProgramCacheKey = () => 'alberiO2';
}
let _g = null;
function geometria() {
  if (_g) return _g; const q = dati().v + dati().l, n = q * 4, p = new Float32Array(n * 3), I = new Uint16Array(q * 6); for (let i = 0; i < n; i++) p[i * 3] = i; for (let i = 0; i < q; i++) I.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
  _g = new THREE.BufferGeometry(); _g.setIndex(new THREE.BufferAttribute(I, 1)); _g.setAttribute('position', new THREE.BufferAttribute(p, 3)); _g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); _g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 7, 0), 8); _g.boundingBox = new THREE.Box3(new THREE.Vector3(-4.5, 0, -4.5), new THREE.Vector3(4.5, 14.5, 4.5)); return _g;
}

// ---------------------------------------------------------------- nel riquadro
const quota = (v) => ((v % 1) + 1) % 1;
export const chiaro = (x, z) => 0.86 + 0.28 * quota(x * 3.7 + z * 1.3), caldo = (x, z) => quota(x * 0.713 + z * 2.391), alto = (x) => 0.92 + 0.2 * quota(x * 7.3);
// forma di ogni albero: larghezze e altezza un po' diverse, e appena storto (chi ha il tronco); i peri grandi crescono più in alto che in largo ma non oltre i tetti
export function forma(o, x, z, ty, s) {
  const a = 0.93 + 0.14 * quota(x * 5.1 + z * 2.9), b = 0.93 + 0.14 * quota(z * 4.3 - x * 1.9), h = ty === PERO && s > 1.15 ? 1.15 + (s - 1.15) * 0.3 : s, k = SPECIE[ty] && SPECIE[ty][3] && ty !== CIPRESSO ? 0.05 : 0;
  o.scale.set(s * a, h * alto(x), s * b); o.rotation.set((quota(x * 9.7 + z) - 0.5) * k, (x * 13.1 + z) % 6.28, (quota(z * 8.3 - x) - 0.5) * k);
}
// che tratto di indici si disegna: la forma del momento, e la leggera nell'ombra, fin dove arriva la specie più ricca del gruppo (C: i colori, con le specie)
function tratti(m, C) {
  const D = dati(), u = m.userData; let a = 0, b = 0; for (let i = 0; i < C.length; i += 3) { a = Math.max(a, D.n[C[i]][0]); b = Math.max(b, D.n[C[i]][1]); }
  m.onBeforeShadow = (r, ob, c, sc, g) => g.setDrawRange(D.v * 6, b * 6); m.onBeforeRender = (r, s, c, g) => u.vicino ? g.setDrawRange(0, a * 6) : g.setDrawRange(D.v * 6, b * 6);
}
// una mesh per quarto di riquadro (o per tutto, se gli alberi sono pochi); urti col tronco e abbattimento come sempre (brk di js/world.js)
export function piantaAlberi(W, t, d, group, brk) {
  t.alb = []; if (!d.trees.length) return; const T = W.TILE, Q = d.trees.length > 120 ? [[], [], [], []] : [[]], o = new THREE.Object3D();
  for (const tr of d.trees) Q[Q.length > 1 ? (tr[0] > t.ox + T / 2 ? 1 : 0) + (tr[1] > t.oz + T / 2 ? 2 : 0) : 0].push(tr);
  for (const L of Q) {
    if (!L.length) continue; const m = new THREE.InstancedMesh(gemella(geometria()), W.M.tree, L.length), C = new Float32Array(L.length * 3), u = m.userData, R = u.r = [1e9, 1e9, -1e9, -1e9]; m.name = 'alberi'; u.vicino = false;
    L.forEach((tr, k) => {
      const [x, z, ty, s] = tr, S = SPECIE[ty] || SPECIE[0], g = W.groundAt(x, z); R[0] = Math.min(R[0], x); R[1] = Math.min(R[1], z); R[2] = Math.max(R[2], x); R[3] = Math.max(R[3], z);
      o.position.set(x, g - 0.1, z); forma(o, x, z, ty, s); o.updateMatrix(); m.setMatrixAt(k, o.matrix); C[k * 3] = SPECIE[ty] ? ty : 0; C[k * 3 + 1] = chiaro(x, z); C[k * 3 + 2] = caldo(x, z);
      if (S[3]) { const b = tr._b = brk(t, 'topple', S[4], 0, S[1] * 0.72 * s); t.coll.push(tr._c = { c: [x, z, S[3] * s], b, y0: g }); b.parts.push([m, k]); b.p0 = o.position.clone(); b.q0 = o.quaternion.clone(); b.s0 = o.scale.clone(); }
    });
    m.instanceColor = new THREE.InstancedBufferAttribute(C, 3); m.customDepthMaterial = W.M.treeO; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 15;   // gli alberi abbattuti possono scivolare fuori
    tratti(m, C); group.add(m); t.alb.push(m);
  }
}
// cespugli e siepi dei luoghi simbolo (js/luoghi.js, S.pianta): stessi modelli e stessa mesh degli alberi, una sola per riquadro
// voci [specie, x, z, quota del piede, larghezza, altezza, profondità (scale), giro, chiaro/scuro]
export function piantaVerde(W, t, V, group) {
  if (!V || !V.length) return; const o = new THREE.Object3D(), m = new THREE.InstancedMesh(gemella(geometria()), W.M.tree, V.length), C = new Float32Array(V.length * 3), u = m.userData, R = u.r = [1e9, 1e9, -1e9, -1e9]; m.name = 'alberi'; u.vicino = false;
  V.forEach(([ty, x, z, y, sx, sy, sz, a = (x * 13.1 + z) % 6.28, l = chiaro(x, z)], k) => { R[0] = Math.min(R[0], x); R[1] = Math.min(R[1], z); R[2] = Math.max(R[2], x); R[3] = Math.max(R[3], z); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, a, 0); o.updateMatrix(); m.setMatrixAt(k, o.matrix); C[k * 3] = ty; C[k * 3 + 1] = l; C[k * 3 + 2] = caldo(x, z); });
  m.instanceColor = new THREE.InstancedBufferAttribute(C, 3); m.customDepthMaterial = W.M.treeO; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere();
  tratti(m, C); group.add(m); (t.alb || (t.alb = [])).push(m);
}
// forma ricca nei gruppi entro R metri dalla camera, leggera negli altri
export function alberiLod(W, x, z) {
  for (const t of W.tiles.values()) for (const m of t.alb || []) { const u = m.userData, q = u.r, v = Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3])) < W.alberiR + (u.vicino ? 10 : 0); if (v !== u.vicino) { u.vicino = v; m.material = v ? W.M.treeV : W.M.tree; } }
}

// ---------------------------------------------------------------- per il mondo lontano (js/lontano.js): ingombro e tinte medie di ogni specie
const _C = [];
export function chiomaDi(s) {
  if (_C[s]) return _C[s]; const m = [1e9, -1e9, 0], c = [0, 0, 0, 0], k = [0, 0, 0, 0];
  for (const t of dati().F[s]) {
    const [a, b, d] = t.P, u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => d[i] - a[i]), ar = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]), S = t.k ? c : k;
    for (let q = 0; q < 3; q++) { for (let i = 0; i < 3; i++) S[i] += t.C[q][i] * ar; S[3] += ar; if (t.k) { m[0] = Math.min(m[0], t.P[q][1]); m[1] = Math.max(m[1], t.P[q][1]); m[2] = Math.max(m[2], Math.hypot(t.P[q][0], t.P[q][2])); } }
  }
  const M = (S) => S.slice(0, 3).map((q) => q / (S[3] || 1)); return (_C[s] = { r: m[2], y0: m[0], y1: m[1], cy: (m[0] + m[1]) / 2, tinta: M(c), tronco: M(k), rt: SPECIE[s][3] * 0.6 });
}
// (gt71) l'albero ricco com'è disegnato da vicino, a triangoli sciolti: ci si urta davvero (js/contatto.js). K: 0 legno, 1 foglie
const _T = [];
export function formaAlbero(s) {
  if (_T[s]) return _T[s]; const D = dati(), A = D.t.image.data, P = [], K = []; let r = 0, y1 = 0;
  for (let i = 0; i < D.n[s][0] * 2; i++) { const o = (s * (D.v + D.l) + (i >> 1)) * 48, q = (i % 2 ? [24, 12, 36] : [0, 12, 24]).map((e) => [A[o + e], A[o + e + 1], A[o + e + 2]]); if (q[0].join() === q[2].join()) continue; P.push(...q.flat()); K.push(A[o + 3] > 0.5 ? 1 : 0); for (const v of q) { r = Math.max(r, Math.hypot(v[0], v[2])); y1 = Math.max(y1, v[1]); } }
  return (_T[s] = { P: new Float32Array(P), K: new Uint8Array(K), n: K.length, r, y1 });
}
export const contaTriangoli = () => dati().conta;
