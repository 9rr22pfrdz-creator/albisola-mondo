// Geometrie compatte (gt62): i costruttori del riquadro scrivono triangoli sciolti in liste di numeri; qui diventano una geometria con gli
// indici (i due triangoli di un riquadro hanno in comune due vertici: 4 invece di 6) e coi colori e le normali in un byte per componente.
// Stesso disegno con meno di metà della memoria e dei dati da mandare alla scheda grafica quando il riquadro entra in scena.
import * as THREE from 'three';
import { orli, attributoOrlo } from './spigoli.js?v=gt102';

const BYTE = new Set(['color', 'cwall', 'cgf', 'csh', 'csign']);   // colori lineari fra 0 e 1 (chi sale sopra, come i lampadari dei portici, resta com'è)
// tre componenti con passo di quattro byte (Metal vuole passi multipli di quattro); itemSize resta 3, così i programmi non cambiano
const strette = (A) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(A, 4), 3, 0, true);
// A: { nome: [lista, componenti] }, «position» per prima; senza «normal» le normali si calcolano. Torna la geometria; in g.userData.dove (con
// dove = true) il numero nuovo di ogni vertice vecchio, più uno in fondo (per chi si segna da quale vertice a quale va un suo pezzo)
export function solida(A, dove = false) { const g = solidaA(A, dove); for (;;) { const r = g.next(); if (r.done) return r.value; } }
// (gt67) la stessa a tappe: qualche migliaio di vertici per volta (js/world.js, costruzione dei riquadri)
export function* solidaA(A, dove = false, spigoli = false) {   // spigoli: cerca quali lati dei riquadri si arrotondano (js/spigoli.js)
  const P = A.position[0], N = P.length / 3, L = Object.values(A).slice(1), S = new Uint32Array(N), I = new Uint32Array(N), QU = spigoli ? new Uint32Array(N / 6 | 0) : null, D = dove ? new Uint32Array(N + 1) : null, m = [0, 1, 2, 0, 0, 0]; let v = 0, nq = 0;
  const pari = (a, b) => { if (P[a * 3] !== P[b * 3] || P[a * 3 + 1] !== P[b * 3 + 1] || P[a * 3 + 2] !== P[b * 3 + 2]) return false; for (const [l, s] of L) for (let e = 0; e < s; e++) if (l[a * s + e] !== l[b * s + e]) return false; return true; };
  const nor = (a, o) => { const x = P[a * 3], y = P[a * 3 + 1], z = P[a * 3 + 2], ax = P[a * 3 + 3] - x, ay = P[a * 3 + 4] - y, az = P[a * 3 + 5] - z, bx = P[a * 3 + 6] - x, by = P[a * 3 + 7] - y, bz = P[a * 3 + 8] - z; o[0] = ay * bz - az * by; o[1] = az * bx - ax * bz; o[2] = ax * by - ay * bx; };
  const n0 = [0, 0, 0], n1 = [0, 0, 0], piani = (i) => { nor(i, n0); nor(i + 3, n1); const d = n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]; return d > 0 && d * d > 0.96 * (n0[0] ** 2 + n0[1] ** 2 + n0[2] ** 2) * (n1[0] ** 2 + n1[1] ** 2 + n1[2] ** 2); };   // sullo spigolo fra due falde i vertici restano separati
  let pros = 6000; for (let i = 0; i < N;) {
    if (i > pros) { pros = i + 6000; yield; }
    const k = i + 6 <= N ? 6 : 3; let nuovi = 3;
    for (let q = 3; q < k; q++) { m[q] = pari(i + q, i) ? 0 : pari(i + q, i + 1) ? 1 : pari(i + q, i + 2) ? 2 : nuovi++; }
    const n = k === 6 && nuovi <= 4 && (A.normal || piani(i)) ? 6 : 3;   // due triangoli che non sono un riquadro: si va avanti di uno solo
    for (let q = 0; q < n; q++) { I[i + q] = v + m[q]; if (D) D[i + q] = v + m[q]; if (q < 3 || m[q] > 2) S[v + m[q]] = i + q; }
    if (QU && n === 6 && m[3] === 0 && m[4] === 2 && m[5] === 3) QU[nq++] = i;
    v += n === 6 ? nuovi : 3; i += n;
  }
  if (D) D[N] = v; if (N > 3000) yield;
  const X = v < 65536 ? new Uint16Array(I) : I, F = new Float32Array(v * 3), M = new Int8Array(v * 4), g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(X, 1));
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, r = 0;
  for (let i = 0; i < v; i++) { const o = S[i] * 3, x = P[o], y = P[o + 1], z = P[o + 2]; F[i * 3] = x; F[i * 3 + 1] = y; F[i * 3 + 2] = z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < v; i++) { const d = (F[i * 3] - cx) ** 2 + (F[i * 3 + 1] - cy) ** 2 + (F[i * 3 + 2] - cz) ** 2; if (d > r) r = d; }
  if (N > 3000) yield; g.setAttribute('position', new THREE.BufferAttribute(F, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.sqrt(r) + 0.01);
  if (A.normal) { const l = A.normal[0]; for (let i = 0; i < v; i++) { const o = S[i] * 3; M[i * 4] = Math.round(l[o] * 127); M[i * 4 + 1] = Math.round(l[o + 1] * 127); M[i * 4 + 2] = Math.round(l[o + 2] * 127); } }
  else {   // pesate con l'area, come computeVertexNormals
    const n = new Float32Array(v * 3);
    for (let i = 0; i < N; i += 3) { if (i % 24000 === 23997) yield; const a = X[i] * 3, b = X[i + 1] * 3, c = X[i + 2] * 3; nor(i, n0); n[a] += n0[0]; n[a + 1] += n0[1]; n[a + 2] += n0[2]; n[b] += n0[0]; n[b + 1] += n0[1]; n[b + 2] += n0[2]; n[c] += n0[0]; n[c + 1] += n0[1]; n[c + 2] += n0[2]; }
    for (let i = 0; i < v; i++) { const a = n[i * 3], b = n[i * 3 + 1], c = n[i * 3 + 2], k = 127 / (Math.sqrt(a * a + b * b + c * c) || 1); M[i * 4] = Math.round(a * k); M[i * 4 + 1] = Math.round(b * k); M[i * 4 + 2] = Math.round(c * k); }
  }
  if (QU) yield* orli(QU, nq, P, I, M);
  g.setAttribute('normal', strette(M)); if (QU) g.setAttribute('orlo', attributoOrlo(g.attributes.normal.data));
  for (const k in A) {
    if (k === 'position' || k === 'normal') continue; if (N > 3000) yield; const [l, s] = A[k];
    let alto = 0; if (BYTE.has(k)) for (let i = 0; i < l.length; i++) if (l[i] > alto) alto = l[i];
    if (BYTE.has(k) && alto < 1.03) { const o = new Uint8ClampedArray(v * 4); for (let i = 0; i < v; i++) { const a = S[i] * 3; o[i * 4] = l[a] * 255; o[i * 4 + 1] = l[a + 1] * 255; o[i * 4 + 2] = l[a + 2] * 255; } g.setAttribute(k, strette(new Uint8Array(o.buffer))); }   // la lista arrotonda e ferma fra 0 e 255 da sé
    else { const o = new Float32Array(v * s); for (let i = 0; i < v; i++) for (let e = 0, a = S[i] * s; e < s; e++) o[i * s + e] = l[a + e]; g.setAttribute(k, new THREE.BufferAttribute(o, s)); }
  }
  if (D) g.userData.dove = D; return g;
}
