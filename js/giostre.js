// Luna park sulla spianata del mare di Albisola Capo (gt81): giostra coi cavalli che gira davvero, tiro alle lattine, pesca delle rane,
// zucchero filato, cassa e gonfiabili. Posti e misure dall'ortofoto, colori e forme dai video dove si vedono. Le parti ferme vanno nella
// maglia dei muri del riquadro; in più ci sono due sole maglie: la parte che gira e i cartelli con le lampadine.
import * as THREE from 'three';
import { DN } from './daynight.js?v=gt102';

const cl = (h) => new THREE.Color(h).toArray(), BI = cl(0xf3efe6), RO = cl(0xc8322f), GI = cl(0xf0b92c), BL = cl(0x2f7fb8), VE = cl(0x3f9a4c), RS = cl(0xf09ab8), LE = cl(0x9a6a3c), AC = cl(0xb4b8bc), SC = cl(0x2b2a2c), OR = cl(0xd8a23a);
const VIVI = [RO, GI, BL, VE, RS, cl(0xe8782a), cl(0x7d55a8)], per = (c, k) => c.map((v) => Math.min(1, v * k)), TAU = Math.PI * 2;

// penna su due liste: gli stessi attrezzi per le parti ferme (in coordinate del mondo) e per quella che gira (attorno al suo asse)
function penna(quad, tri) {
  const O = { quad, tri };
  // anello di rotazione: profilo [[raggio, quota], …] attorno a (x, z); colori(i, k) = tinta dello spicchio i, tratto k
  O.tondo = (x, z, pr, n, col, a0 = 0) => { for (let k = 0; k < pr.length - 1; k++) for (let i = 0; i < n; i++) { const a = a0 + TAU * i / n, b = a0 + TAU * (i + 1) / n, P = (q, t) => [x + Math.cos(t) * pr[q][0], pr[q][1], z + Math.sin(t) * pr[q][0]], c = typeof col === 'function' ? col(i, k) : col; if (pr[k + 1][0] < 0.01) tri(P(k, a), P(k + 1, a), P(k, b), c); else if (pr[k][0] < 0.01) tri(P(k, a), P(k + 1, a), P(k + 1, b), c); else quad(P(k, a), P(k + 1, a), P(k + 1, b), P(k, b), c); } };
  O.palla = (x, y, z, rx, ry, rz, col, n = 7) => { const m = 5, P = (i, j) => { const a = TAU * i / n, b = Math.PI * j / m; return [x + Math.cos(a) * Math.sin(b) * rx, y + Math.cos(b) * ry, z + Math.sin(a) * Math.sin(b) * rz]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const c = per(col, 1.04 - 0.05 * j); if (!j) tri(P(0, 0), P(i + 1, 1), P(i, 1), c); else if (j === m - 1) tri(P(i, j), P(i + 1, j), P(0, m), c); else quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), c); } };
  // scatola girata: centro, mezza lunghezza lungo a, mezza larghezza, quote
  O.cubo = (x, z, a, L, W, y0, y1, col, sx = 1, sz = 1) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v, y, k) => { const p = k ? sx : 1, q = k ? sz : 1; return [x + c * u * L * p - s * v * W * q, y, z + s * u * L * p + c * v * W * q]; }; for (const [u0, v0, u1, v1, k] of [[-1, 1, 1, 1, 1], [1, 1, 1, -1, 0.94], [1, -1, -1, -1, 0.9], [-1, -1, -1, 1, 0.94]]) quad(P(u0, v0, y0, 0), P(u1, v1, y0, 0), P(u1, v1, y1, 1), P(u0, v0, y1, 1), per(col, k)); quad(P(-1, 1, y1, 1), P(1, 1, y1, 1), P(1, -1, y1, 1), P(-1, -1, y1, 1), col); quad(P(-1, -1, y0, 0), P(1, -1, y0, 0), P(1, 1, y0, 0), P(-1, 1, y0, 0), per(col, 0.7)); };
  O.palo = (x, z, r, y0, y1, col) => O.tondo(x, z, [[r, y0], [r, y1]], 6, col);
  // tubo fra due punti (gonfiabili, stecche)
  O.tubo = (a, b, r, col, n = 7) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0); u.cross(d).normalize(); const w = new THREE.Vector3().crossVectors(d, u), P = (p, i) => { const t = TAU * i / n, c = Math.cos(t) * r, s = Math.sin(t) * r; return [p[0] + u.x * c + w.x * s, p[1] + u.y * c + w.y * s, p[2] + u.z * c + w.z * s]; }; for (let i = 0; i < n; i++) { quad(P(a, i), P(a, i + 1), P(b, i + 1), P(b, i), per(col, 0.95 + 0.05 * (i & 1))); tri(a, P(a, i + 1), P(a, i), col); tri(b, P(b, i), P(b, i + 1), col); } };
  return O;
}

// ---- cartelli e lampadine: un'immagine sola disegnata qui, una maglia sola per tutto il luna park ----
let INS = null;
const RIGHE = [['TIRO ALLE LATTINE', '#b3211f', '#ffd75a'], ['PESCA DELLE RANE', '#c5531c', '#ffffff'], ['ZUCCHERO FILATO', '#1d86bf', '#ffffff'], ['CASSA', '#20568a', '#ffd75a'], ['GIOSTRA', '#b3211f', '#ffffff'], ['SALTA SALTA', '#e0a51c', '#a01d1b'], null];
function insegne() {
  if (INS) return INS;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const c = cv.getContext('2d'), H = 128; c.textAlign = 'center'; c.textBaseline = 'middle';
  RIGHE.forEach((r, i) => { const y = i * H; if (!r) { c.fillStyle = '#ffe9a8'; c.fillRect(0, y, 1024, H * 2); return; } c.fillStyle = r[1]; c.fillRect(0, y, 1024, H); c.strokeStyle = r[2]; c.lineWidth = 6; c.strokeRect(9, y + 9, 1006, H - 18); c.fillStyle = r[2]; c.font = '900 76px "Arial Black", Impact, sans-serif'; c.fillText(r[0], 512, y + H / 2 + 4, 940); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (INS = new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1, side: THREE.DoubleSide }));
}
const maglia = (P, A, k, dim, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(A), dim)); g.computeVertexNormals(); return new THREE.Mesh(g, mat); };

// ---- la parte che gira ----
function rotante() {
  const P = [], C = [], tri = (a, b, c, k) => { P.push(...a, ...b, ...c); C.push(...k, ...k, ...k); }, O = penna((a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); }, tri), N = 16;
  O.tondo(0, 0, [[4.05, 0.3], [4.05, 0.42], [0, 0.42]], 24, (i, k) => (k ? (i & 1 ? LE : per(LE, 1.18)) : OR));   // pedana di legno
  O.tondo(0, 0, [[0.85, 0.42], [0.85, 1.1], [0.7, 1.25], [0.7, 3], [0.95, 3.35]], 8, (i, k) => (k === 2 ? (i & 1 ? per(AC, 1.25) : BI) : k & 1 ? OR : i & 1 ? RO : BI));   // colonna a specchi
  O.tondo(0, 0, [[4.35, 3.55], [2.2, 4.35], [0.35, 5.15], [0.12, 5.55], [0, 5.75]], N, (i, k) => (k > 1 ? OR : i & 1 ? RO : BI));   // tetto a spicchi
  O.tondo(0, 0, [[4.35, 3.55], [0.9, 3.35]], N, per(BI, 0.82));
  O.tondo(0, 0, [[4.42, 3.12], [4.38, 3.58]], N, (i) => (i & 1 ? BI : RO)); for (let i = 0; i < N; i++) { const a = TAU * i / N, b = TAU * (i + 1) / N, m = (a + b) / 2, Q = (t, y) => [Math.cos(t) * 4.42, y, Math.sin(t) * 4.42]; tri(Q(a, 3.12), Q(m, 2.88), Q(b, 3.12), i & 1 ? BI : RO); }   // mantovana a punte
  const cavallo = (x, z, a, y, c, sella) => {
    const u = [Math.cos(a), Math.sin(a)], w = [-u[1], u[0]], T = (s, t, h) => [x + u[0] * s + w[0] * t, y + h, z + u[1] * s + w[1] * t]; O.palo(x, z, 0.03, 0.42, 3.4, OR);
    O.tubo(T(-0.42, 0, 0), T(0.4, 0, 0.03), 0.19, c); O.tubo(T(0.34, 0, 0.08), T(0.62, 0, 0.52), 0.11, c, 6); O.tubo(T(0.58, 0, 0.52), T(0.88, 0, 0.36), 0.085, c, 6); O.tubo(T(0.3, 0, 0.26), T(0.54, 0, 0.62), 0.05, sella, 5);
    O.tubo(T(-0.45, 0, 0.08), T(-0.72, 0, -0.28), 0.05, sella, 5); for (const [s, t, d] of [[0.32, 0.11, 0.34], [0.32, -0.11, 0.2], [-0.34, 0.11, -0.3], [-0.34, -0.11, -0.16]]) { O.tubo(T(s, t, -0.08), T(s + d * 0.6, t, -0.38), 0.05, c, 5); O.tubo(T(s + d * 0.6, t, -0.38), T(s + d * 0.25, t, -0.66), 0.038, c, 5); }
    O.cubo(...((p) => [p[0], p[2]])(T(-0.02, 0, 0)), a, 0.2, 0.2, y + 0.12, y + 0.25, sella, 0.8, 0.7);
  };
  const auto = (x, z, a, c) => { const u = [Math.cos(a), Math.sin(a)], w = [-u[1], u[0]]; O.cubo(x, z, a, 0.62, 0.32, 0.55, 0.88, c, 0.97, 0.94); O.cubo(x - u[0] * 0.12, z - u[1] * 0.12, a, 0.3, 0.27, 0.88, 1.12, per(c, 0.8), 0.7, 0.85); for (const s of [-0.38, 0.38]) for (const t of [-0.32, 0.32]) O.cubo(x + u[0] * s + w[0] * t, z + u[1] * s + w[1] * t, a, 0.13, 0.05, 0.44, 0.7, SC); O.cubo(x + u[0] * 0.63, z + u[1] * 0.63, a, 0.03, 0.3, 0.57, 0.66, AC); };
  for (let i = 0; i < 12; i++) { const a = TAU * i / 12, x = Math.cos(a) * 3.35, z = Math.sin(a) * 3.35; if (i % 4 === 3) auto(x, z, a + Math.PI / 2, VIVI[(i * 2) % 7]); else cavallo(x, z, a + Math.PI / 2, 1.2 + 0.22 * Math.sin(i * 2.4), [BI, cl(0x8a5a3a), cl(0xd9c7a2), cl(0x3a3230)][i % 4], VIVI[i % 7]); }
  for (let i = 0; i < 6; i++) { const a = TAU * (i + 0.5) / 6; cavallo(Math.cos(a) * 2.05, Math.sin(a) * 2.05, a + Math.PI / 2, 1.22 - 0.2 * Math.sin(i * 2.4), [BI, cl(0xd9c7a2), cl(0x8a5a3a)][i % 3], VIVI[(i + 3) % 7]); }
  return [P, C];
}

const POSTI = { giostra: [-224, 919.2], castello: [-217.4, 912.7], tiro: [-204.6, 911.4], scivolo: [-204.4, 904], rane: [-215, 919.4], cassa: [-211, 919.6], zucchero: [-205.6, 918.2], salta: [-194, 913.6] };
export function lunaPark(S) {
  let g0 = [0, 0, 1, 0]; const Z = (p) => [g0[0] + g0[2] * p[0] - g0[3] * p[2], p[1], g0[1] + g0[3] * p[0] + g0[2] * p[2]], gira0 = (x, z, a) => { g0 = [x, z, Math.cos(a), Math.sin(a)]; };   // posto e giro del pezzo che si sta disegnando
  const quad = (a, b, c, d, k) => S.quad(Z(a), Z(b), Z(c), Z(d), k), tri = (a, b, c, k) => S.tri(Z(a), Z(b), Z(c), k), O = penna(quad, tri), T = [], UV = [], coll = S.coll, base = (x, z, L, W) => { const q = [[-L, -W], [L, -W], [L, W], [-L, W], [0, 0]].map(([a, b]) => { const p = Z([x + a, 0, z + b]); return S.ground(p[0], p[2]); }); return [Math.min(...q) - 0.1, Math.max(...q)]; };
  S.trama(0);
  const lastra = (a, b, c, d, r) => { const v0 = 1 - (r + 1) / 8, v1 = 1 - r / 8; [a, b, c, a, c, d].forEach((p) => T.push(...Z(p))); UV.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1); };
  const cartello = (x, z, y, L, h, r) => lastra([x - L, y, z], [x + L, y, z], [x + L, y + h, z], [x - L, y + h, z], r);
  const luce = (x, y, z, r = 0.055) => { const p = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]]; for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4]; for (const s of [r, -r]) { T.push(...Z([x + a[0], y, z + a[2]]), ...Z([x + b[0], y, z + b[2]]), ...Z([x, y + s, z])); UV.push(0.5, 0.12, 0.52, 0.12, 0.51, 0.14); } } };
  const fila = (a, b, y, n) => { for (let i = 0; i <= n; i++) luce(a[0] + (b[0] - a[0]) * i / n, y, a[1] + (b[1] - a[1]) * i / n); };
  const muro = (x, z, L, W) => { const q = [[-L, -W], [L, -W], [L, W], [-L, W]].map(([a, b]) => Z([x + a, 0, z + b])), X = q.map((p) => p[0]), Y = q.map((p) => p[2]); coll.push({ r: q.flatMap((p) => [p[0], p[2]]), bb: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }); };
  const orsetto = (x, y, z, k, c) => { O.palla(x, y, z, 0.15 * k, 0.18 * k, 0.13 * k, c, 6); O.palla(x, y + 0.26 * k, z + 0.02, 0.12 * k, 0.12 * k, 0.11 * k, c, 6); for (const s of [-1, 1]) O.palla(x + s * 0.09 * k, y + 0.36 * k, z, 0.045 * k, 0.05 * k, 0.03 * k, per(c, 0.8), 4); O.palla(x, y + 0.23 * k, z + 0.11 * k, 0.05 * k, 0.04 * k, 0.04 * k, per(c, 1.35), 4); };
  const mantovana = (x0, x1, z, y, h, c1, c2, n) => { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, c = i & 1 ? c1 : c2; quad([a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], c); tri([a, y, z], [(a + b) / 2, y - h * 0.5, z], [b, y, z], c); } };

  { // giostra: basamento fermo, gradino e transenna aperta davanti
    const [x, z] = POSTI.giostra, [y0, y1] = base(x, z, 4.4, 4.4); O.tondo(x, z, [[4.5, y0 - 0.1], [4.5, y1 + 0.16], [4.2, y1 + 0.16], [4.2, y1 + 0.3], [0, y1 + 0.3]], 24, (i, k) => (k < 2 ? per(AC, 0.8) : i & 1 ? RO : GI));
    coll.push({ c: [x, z, 4.3] }); const [P, C] = rotante(), m = maglia(P, C, 'color', 3, S.mat); m.position.set(x, y1, z); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    const gira = (o) => { o.rotation.y = (performance.now() * 0.00055) % TAU; o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); };
    m.onBeforeRender = () => gira(m); m.onBeforeShadow = () => gira(m); S.gruppo.add(m); for (let i = 0; i < 32; i++) { const a = TAU * i / 32; luce(x + Math.cos(a) * 4.5, y1 + 0.22, z + Math.sin(a) * 4.5); }
    // totem col nome davanti alla giostra
    O.palo(x + 2.9, z + 5.1, 0.05, y0, y1 + 2.5, OR); O.palo(x + 4.9, z + 5.1, 0.05, y0, y1 + 2.5, OR); cartello(x + 3.9, z + 5.12, y1 + 2, 1.05, 0.42, 4); fila([x + 2.9, z + 5.12], [x + 4.9, z + 5.12], y1 + 2.48, 8); coll.push({ c: [x + 2.9, z + 5.1, 0.12] }, { c: [x + 4.9, z + 5.1, 0.12] });
  }
  { // tiro alle lattine: banco lungo 9 m aperto sul davanti, mensole con le piramidi, premi appesi, fucili ad aria sul banco
    gira0(...POSTI.tiro, Math.PI / 2); const x = 0, z = 0, L = 4, W = 1.35, GC = cl(0xf0bb1e), [y0, yt] = base(x, z, L, W), y = yt + 0.36; O.cubo(x, z, 0, L, W * 0.94, y, y + 0.22, SC); O.cubo(x, z - W + 0.05, 0, L, 0.05, y + 0.2, y + 2.75, GC); for (const s of [-1, 1]) O.cubo(x + s * (L - 0.05), z, 0, 0.05, W, y + 0.2, y + 2.75, GC);
    for (const s of [-0.45, 0.45]) for (const t of [-1, 1]) O.tubo([x + s, yt + 0.3, z + t * (W - 0.24)], [x + s, yt + 0.3, z + t * (W - 0.06)], 0.32, SC, 10); for (const s of [-1, 1]) for (const t of [-0.8, 0.8]) O.palo(x + s * (L - 0.4), z + t, 0.05, y0, y + 0.05, SC); O.cubo(x + L + 0.5, z, 0, 0.55, 0.05, y - 0.02, y + 0.08, GC);   // ruote, piedini e timone
    for (const s of [-1, 1]) { const fx = x + s * 2.35, zf = z - W - 0.012; O.cubo(fx, zf, 0, 0.92, 0.02, y + 1.2, y + 2.25, per(BI, 0.92)); O.cubo(fx, zf - 0.015, 0, 0.82, 0.02, y + 1.29, y + 2.16, cl(0x5d5450)); for (let i = 0; i < 9; i++) O.cubo(fx - 0.76 + i * 0.19, zf - 0.03, 0, 0.012, 0.012, y + 1.29, y + 2.16, AC); for (let i = 0; i < 3; i++) O.cubo(fx, zf - 0.03, 0, 0.82, 0.012, y + 1.48 + i * 0.24, y + 1.5 + i * 0.24, AC); }   // finestre a grata sul retro
    O.cubo(x, z + W - 0.3, 0, L, 0.3, y + 0.22, y + 1.05, RO); O.cubo(x, z + W - 0.32, 0, L, 0.4, y + 1.05, y + 1.11, LE); for (let i = 0; i < 8; i++) O.cubo(x - L + 0.5 + i, z + W + 0.01, 0, 0.22, 0.012, y + 0.35, y + 0.95, i & 1 ? BI : GI);
    const ya = y + 2.75, yb = y + 2.98; quad([x - L - 0.1, ya + 0.05, z + W + 1.1], [x + L + 0.1, ya + 0.05, z + W + 1.1], [x + L + 0.1, yb, z - W - 0.05], [x - L - 0.1, yb, z - W - 0.05], GC); quad([x - L, ya, z - W], [x + L, ya, z - W], [x + L, ya, z + W + 1.05], [x - L, ya, z + W + 1.05], per(BI, 0.7)); for (const s of [-1, 1]) tri([x + s * (L + 0.1), ya, z + W + 1.1], [x + s * (L + 0.1), ya, z - W - 0.05], [x + s * (L + 0.1), yb, z - W - 0.05], BI);
    mantovana(x - L - 0.1, x + L + 0.1, z + W + 1.11, ya - 0.22, 0.28, RO, BI, 18); cartello(x, z + W + 1.14, ya + 0.1, 2.6, 0.6, 0); fila([x - L, z + W + 1.16], [x + L, z + W + 1.16], ya + 0.06, 24);
    for (const [h, t] of [[1.15, 0.45], [1.75, 0.3]]) { O.cubo(x, z - W + t, 0, L - 0.15, 0.17, y + h - 0.05, y + h, LE); for (let i = 0; i < 6; i++) { const cx = x - L + 0.75 + i * 1.24 + (h > 1.5 ? 0.3 : 0); for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) O.tondo(cx + (k - (2 - r) / 2) * 0.15, z - W + t, [[0.062, y + h + r * 0.17], [0.062, y + h + r * 0.17 + 0.16], [0, y + h + r * 0.17 + 0.165]], 7, (q, j) => (j ? AC : VIVI[(i + r + k) % 6])); } }
    for (let i = 0; i < 10; i++) orsetto(x - L + 0.45 + i * 0.78, y + 2.28 - (i & 1) * 0.12, z + W - 0.55, 0.95, VIVI[(i * 3) % 7]);
    for (let i = 0; i < 4; i++) { const gx = x - 2.7 + i * 1.8; O.tubo([gx - 0.1, y + 1.17, z + W - 0.2], [gx + 0.08, y + 1.2, z + W - 0.75], 0.018, SC, 5); O.tubo([gx - 0.16, y + 1.14, z + W + 0.02], [gx - 0.1, y + 1.17, z + W - 0.2], 0.04, LE, 5); }
    O.cubo(x, z + W + 0.45, 0, L * 0.9, 0.4, yt - 0.1, yt + 0.2, LE); muro(x, z + 0.2, L, W + 0.2); gira0(0, 0, 0);   // pedana davanti
  }
  { // castello viola: muri lisci con le finestre a rete, cordone rosso in cima, merli gialli e punte bianche, telo chiaro sopra; si entra davanti
    const [x, z] = POSTI.castello, L = 4.4, W = 2.45, [y0, y] = base(x, z, L, W), VI = cl(0x4d3f9e), V2 = cl(0x5d4eb4), K = (a, b, h) => [x + a, y + h, z + b]; O.cubo(x, z, 0, L, W, y0, y + 0.15, VI); for (let i = 0; i < 10; i++) O.tubo(K(-L + 0.45 + i * 0.88, -W + 0.3, 0.3), K(-L + 0.45 + i * 0.88, W - 0.1, 0.3), 0.42, i & 1 ? GI : RO, 7);
    O.cubo(x, z - W + 0.25, 0, L - 0.2, 0.25, y + 0.3, y + 3.1, VI); for (const s of [-1, 1]) { O.cubo(x + s * (L - 0.25), z, 0, 0.25, W - 0.2, y + 0.3, y + 3.1, V2); O.cubo(x + s * (L - 0.95), z + W - 0.25, 0, 0.75, 0.25, y + 0.3, y + 3.1, V2); }
    const rete = (a, b, u, c) => { const F = (q, h, d) => K(a + (u ? d : q), b + (u ? q : d), h), e = u ? Math.sign(a) : Math.sign(b); for (const [m, d, col] of [[1, 0.012, GI], [0.88, 0.025, cl(0x2c2a3a)]]) quad(F(-c * m, 1.95 - 0.6 * m, e * d), F(c * m, 1.95 - 0.6 * m, e * d), F(c * m, 1.95 + 0.6 * m, e * d), F(-c * m, 1.95 + 0.6 * m, e * d), col); for (let i = -3; i <= 3; i++) { quad(F(i * c / 4 - 0.012, 1.42, e * 0.035), F(i * c / 4 + 0.012, 1.42, e * 0.035), F(i * c / 4 + 0.012, 2.48, e * 0.035), F(i * c / 4 - 0.012, 2.48, e * 0.035), AC); if (i > -3 && i < 3) quad(F(-c * 0.88, 1.95 + i * 0.2 - 0.012, e * 0.035), F(c * 0.88, 1.95 + i * 0.2 - 0.012, e * 0.035), F(c * 0.88, 1.95 + i * 0.2 + 0.012, e * 0.035), F(-c * 0.88, 1.95 + i * 0.2 + 0.012, e * 0.035), AC); } };
    for (const a of [-2.4, 0, 2.4]) rete(a, -W, 0, 0.8); for (const s of [-1, 1]) rete(s * L, 0, 1, 1.1);
    for (const b of [-W + 0.25, W - 0.25]) O.tubo(K(-L + 0.1, b, 3.2), K(L - 0.1, b, 3.2), 0.24, RO, 8); for (const s of [-1, 1]) O.tubo(K(s * (L - 0.25), -W + 0.2, 3.2), K(s * (L - 0.25), W - 0.2, 3.2), 0.24, RO, 8);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { O.tondo(x + a * (L - 0.3), z + b * (W - 0.3), [[0.42, y], [0.47, y + 1.2], [0.42, y + 2.4], [0.47, y + 3.5]], 9, GI); O.tondo(x + a * (L - 0.3), z + b * (W - 0.3), [[0.5, y + 3.5], [0.28, y + 4], [0, y + 4.7]], 9, BI); }
    for (let i = 0; i < 6; i++) for (const b of [-W + 0.25, W - 0.25]) O.tondo(x - 2.9 + i * 1.16, z + b, [[0.2, y + 3.36], [0.2, y + 3.62], [0, y + 4.05]], 7, i & 1 ? GI : BI);
    const A = [K(-L + 0.4, -W + 0.4, 3.25), K(L - 0.4, -W + 0.4, 3.25), K(L - 0.4, W - 0.4, 3.25), K(-L + 0.4, W - 0.4, 3.25)], C = K(0, 0, 3.75); for (let i = 0; i < 4; i++) tri(A[i], A[(i + 1) % 4], C, per(BI, 0.97 - 0.02 * i)); cartello(x, z + W + 0.02, y + 2.5, 1.9, 0.5, 5);
    O.cubo(x, z + W + 0.55, 0, 1.4, 0.55, y - 0.1, y + 0.32, RO); O.cubo(x - 2.6, z - W - 0.5, 0, 0.35, 0.3, y - 0.1, y + 0.6, GI); muro(x, z, L - 0.1, W - 0.1);
  }
  { // scivolo gonfiabile verde e arancione, dietro al banco: scala da una parte, discesa dall'altra, arco verde acqua in cima
    gira0(...POSTI.scivolo, Math.PI); const L = 3.1, W = 1.75, V = cl(0x39a845), AR = cl(0xee7a22), VA = cl(0x1f8f86), [y0, y] = base(0, 0, L, W), K = (a, b, h) => [a, y + h, b]; O.cubo(0, 0, 0, L, W, y0, y + 0.25, V);
    O.cubo(1.55, 0, 0, 0.7, W - 0.3, y + 0.2, y + 2.6, AR); quad(K(0.9, -W + 0.4, 2.6), K(0.9, W - 0.4, 2.6), K(-L + 0.2, W - 0.4, 0.4), K(-L + 0.2, -W + 0.4, 0.4), GI); for (const s of [-1, 1]) { tri(K(0.9, s * (W - 0.4), 2.6), K(0.9, s * (W - 0.4), 0.2), K(-L + 0.2, s * (W - 0.4), 0.3), AR); O.tubo(K(1, s * (W - 0.3), 2.95), K(-L + 0.2, s * (W - 0.3), 0.7), 0.32, V, 8); O.tubo(K(-L + 0.2, s * (W - 0.3), 0.42), K(1.4, s * (W - 0.3), 0.42), 0.34, s > 0 ? V : AR, 8); O.tondo(1.6, s * (W - 0.3), [[0.4, y + 0.2], [0.45, y + 2], [0.4, y + 4]], 9, AR); }
    O.tubo(K(1.6, -W, 4.2), K(1.6, W, 4.2), 0.42, VA, 9); for (let i = 0; i < 5; i++) O.tubo(K(2.45 + (4 - i) * 0.13, -W + 0.5, 0.45 + i * 0.45), K(2.45 + (4 - i) * 0.13, W - 0.5, 0.45 + i * 0.45), 0.24, i & 1 ? V : GI, 7); O.tubo(K(-L + 0.1, -W + 0.1, 0.35), K(-L + 0.1, W - 0.1, 0.35), 0.3, RO, 8); muro(0, 0, L - 0.1, W - 0.1); gira0(0, 0, 0);
  }
  { // pesca delle rane: gazebo quadrato, vasca azzurra bassa con le rane che galleggiano, premi appesi tutt'intorno
    const [x, z] = POSTI.rane, L = 2.2, [y0, y] = base(x, z, L, L); O.cubo(x, z, 0, L, L, y0, y + 0.1, per(AC, 0.75)); for (const a of [-1, 1]) for (const b of [-1, 1]) O.palo(x + a * (L - 0.08), z + b * (L - 0.08), 0.05, y + 0.1, y + 2.5, BI);
    O.tondo(x, z, [[1.55, y + 0.1], [1.55, y + 0.8], [1.3, y + 0.8], [1.3, y + 0.68]], 16, (i, k) => (k ? BI : i & 1 ? VE : GI)); O.tondo(x, z, [[1.3, y + 0.7], [0.45, y + 0.7]], 16, cl(0x49b4d6)); O.tondo(x, z, [[0.45, y + 0.6], [0.45, y + 1], [0.3, y + 1.15], [0, y + 1.2]], 10, (i) => (i & 1 ? BI : BL));
    for (let i = 0; i < 14; i++) { const a = i * 2.39, r = 0.65 + 0.5 * ((i * 0.618) % 1), fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r, c = [VE, cl(0x7cc23c), GI][i % 3]; O.palla(fx, y + 0.74, fz, 0.09, 0.06, 0.09, c, 6); for (const s of [-0.04, 0.04]) O.palla(fx + s, y + 0.81, fz + 0.03, 0.025, 0.025, 0.025, BI, 4); }
    for (let i = 0; i < 5; i++) { const a = 0.5 + i * 1.3; O.tubo([x + Math.cos(a) * 1.5, y + 0.84, z + Math.sin(a) * 1.5], [x + Math.cos(a + 0.5) * 1.15, y + 1.1, z + Math.sin(a + 0.5) * 1.15], 0.012, LE, 4); }
    const Q = (s, y2) => [[-s, -s], [s, -s], [s, s], [-s, s]].map(([a, b]) => [x + a, y2, z + b]), A = Q(L + 0.12, y + 2.5), B = Q(L * 0.5, y + 3.05); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(A[i], A[j], B[j], B[i], i & 1 ? BI : RO); tri(B[i], B[j], [x, y + 3.75, z], i & 1 ? BI : RO); const a = A[i], b = A[j], P = (t, h) => [a[0] + (b[0] - a[0]) * t, y + h, a[2] + (b[2] - a[2]) * t]; for (let k = 0; k < 10; k++) { const c = k & 1 ? RO : BI; quad(P(k / 10, 2.28), P((k + 1) / 10, 2.28), P((k + 1) / 10, 2.52), P(k / 10, 2.52), c); tri(P(k / 10, 2.28), P((k + 0.5) / 10, 2.16), P((k + 1) / 10, 2.28), c); } for (let k = 0; k < 4; k++) { const p = P((k + 0.75) / 4.5, 1.83); orsetto(x + (p[0] - x) * 0.88, p[1], z + (p[2] - z) * 0.88, 0.8, VIVI[(k * 2 + i) % 7]); } fila([a[0], a[2]], [b[0], b[2]], y + 2.55, 10); }
    cartello(x, z + L + 0.16, y + 2.6, 1.9, 0.46, 1); cartello(x, z - L - 0.16, y + 2.6, 1.9, 0.46, 1); muro(x, z, 1.75, 1.75);
  }
  { // cassa: gabbiotto con lo sportello e il tettuccio
    const [x, z] = POSTI.cassa, [y0, y] = base(x, z, 0.7, 0.7); O.cubo(x, z, 0, 0.7, 0.7, y0, y + 1, BL); O.cubo(x, z, 0, 0.62, 0.62, y + 1, y + 1.85, cl(0x26323c)); for (const a of [-1, 1]) for (const b of [-1, 1]) O.cubo(x + a * 0.65, z + b * 0.65, 0, 0.05, 0.05, y + 1, y + 1.85, BI); O.cubo(x, z, 0, 0.8, 0.8, y + 1, y + 1.05, BI); O.cubo(x, z, 0, 0.7, 0.7, y + 1.85, y + 2.3, BI);
    O.tondo(x, z, [[1.12, y + 2.3], [0, y + 2.95]], 4, (i) => (i & 1 ? RO : BI), Math.PI / 4); for (const s of [-1, 1]) cartello(x, z + s * 0.72, y + 1.9, 0.66, 0.34, 3); muro(x, z, 0.75, 0.75);
  }
  { // zucchero filato: gabbiotto arancione e azzurro, sacchetti appesi, una nuvola sullo stecco sopra il tetto
    const [x, z] = POSTI.zucchero, L = 1.35, W = 1.15, AR = cl(0xef7d1f), AZ = cl(0x35a8df), [y0, y] = base(x, z, L, W); O.cubo(x, z, 0, L, W, y0, y + 1.02, AR); for (const s of [-1, 1]) { const e = s * (L + 0.012), P = (b, h) => [x + e, y + h, z + b]; quad(P(-W, 0.02), P(-W * 0.1, 0.02), P(W, 1), P(W * 0.1, 1), AZ); quad(P(-W, 1.1), P(-W * 0.1, 1.1), P(W * 0.35, 2.35), P(-W * 0.5, 2.35), AZ); } O.cubo(x, z, 0, L + 0.12, W + 0.12, y + 1.02, y + 1.08, BI); O.cubo(x, z - W + 0.05, 0, L, 0.05, y + 1.08, y + 2.4, AR); for (const s of [-1, 1]) O.cubo(x + s * (L - 0.05), z - W * 0.4, 0, 0.05, W * 0.6, y + 1.08, y + 2.4, AR); { const zr = z - W - 0.012; quad([x - L, y + 0.05, zr], [x - L * 0.2, y + 0.05, zr], [x + L, y + 2.35, zr], [x + L * 0.2, y + 2.35, zr], AZ); } for (const s of [-1, 1]) O.palo(x + s * (L - 0.06), z + W - 0.06, 0.05, y + 1.08, y + 2.4, BI);
    for (let i = 0; i < 6; i++) O.cubo(x - L + 0.23 + i * 0.45, z + W + 0.008, 0, 0.11, 0.01, y + 0.05, y + 0.98, AZ);
    O.tondo(x - 0.75, z + 0.4, [[0.34, y + 1.08], [0.38, y + 1.32], [0.12, y + 1.26], [0.1, y + 1.42], [0, y + 1.44]], 12, AC); for (let i = 0; i < 5; i++) { const px = x - 0.15 + i * 0.32; O.palo(px, z + 0.7, 0.012, y + 1.08, y + 1.42, LE); O.palla(px, y + 1.6, z + 0.7, 0.15, 0.22, 0.15, [RS, cl(0xf7c4d6), cl(0xa9d8ef)][i % 3], 7); }
    for (let i = 0; i < 5; i++) O.palla(x - L + 0.35 + i * 0.5, y + 2.05, z + W - 0.2, 0.15, 0.24, 0.12, [RS, cl(0xa9d8ef), cl(0xf5e08a)][i % 3], 6);
    const K = (a, b, h) => [x + a, y + h, z + b]; O.cubo(x, z, 0, L + 0.25, W + 0.3, y + 2.4, y + 2.62, BI); quad(K(-L - 0.25, W + 0.3, 2.62), K(L + 0.25, W + 0.3, 2.62), K(L * 0.8, 0, 3), K(-L * 0.8, 0, 3), per(BI, 0.98)); quad(K(L + 0.25, -W - 0.3, 2.62), K(-L - 0.25, -W - 0.3, 2.62), K(-L * 0.8, 0, 3), K(L * 0.8, 0, 3), per(BI, 0.95)); for (const s of [-1, 1]) tri(K(s * (L + 0.25), W + 0.3, 2.62), K(s * (L + 0.25), -W - 0.3, 2.62), K(s * L * 0.8, 0, 3), per(BI, 0.96));
    mantovana(x - L - 0.25, x + L + 0.25, z + W + 0.32, y + 2.2, 0.24, AR, BI, 8); cartello(x, z + W + 0.34, y + 2.42, 1.4, 0.4, 2); fila([x - L - 0.2, z + W + 0.34], [x + L + 0.2, z + W + 0.34], y + 2.9, 10);
    O.tubo(K(0, 0, 2.8), K(0, 0, 3.7), 0.07, LE); for (const [a, h, b, r] of [[0, 4.05, 0, 0.55], [-0.38, 3.9, 0.1, 0.36], [0.38, 3.95, -0.1, 0.38], [0.05, 4.4, 0.05, 0.36], [0, 3.85, 0.35, 0.33], [0, 3.85, -0.35, 0.33]]) O.palla(x + a, y + h, z + b, r, r * 0.9, r, RS, 9); muro(x, z, L, W);
  }
  { // castello gonfiabile: tappeto a salsicciotti, torri agli angoli, pareti di tubi, scivolo di fianco, soffiatore dietro
    const [x, z] = POSTI.salta, L = 6, W = 2.6, [y0, y] = base(x, z, L, W), R1 = cl(0xd8443f), R2 = cl(0xf0b0a8), K = (a, b, h) => [x + a, y + h, z + b]; O.cubo(x, z, 0, L, W, y0, y + 0.1, R1);
    for (let i = 0; i < 9; i++) O.tubo(K(-L + 0.3 + i * 0.9, -W + 0.25, 0.32), K(-L + 0.3 + i * 0.9, W - 0.05, 0.32), 0.44, i & 1 ? R2 : R1, 8);
    const torre = (a, b, c) => { O.tondo(x + a, z + b, [[0.44, y - 0.05], [0.5, y + 0.6], [0.44, y + 1.2], [0.5, y + 1.8], [0.44, y + 2.4], [0.54, y + 2.55]], 9, (i, k) => (k & 1 ? c : per(c, 0.93))); O.tondo(x + a, z + b, [[0.62, y + 2.55], [0.34, y + 3.15], [0, y + 3.85]], 9, GI); };
    for (const [a, b] of [[-L + 0.5, -W + 0.5], [2, -W + 0.5], [-L + 0.5, W - 0.5], [2, W - 0.5]]) torre(a, b, b > 0 ? R1 : BL);
    for (let i = 0; i < 4; i++) O.tubo(K(-L + 0.8, -W + 0.4, 0.95 + i * 0.42), K(1.8, -W + 0.4, 0.95 + i * 0.42), 0.24, i & 1 ? BI : R1); for (let i = 0; i < 3; i++) O.tubo(K(-L + 0.4, -W + 0.8, 0.95 + i * 0.42), K(-L + 0.4, W - 0.8, 0.95 + i * 0.42), 0.24, i & 1 ? BI : R1);
    O.tubo(K(-L + 0.9, W - 0.5, 2.75), K(1.6, W - 0.5, 2.75), 0.26, GI); 
    // scivolo: piano inclinato fra due sponde, scaletta e pianerottolo
    O.cubo(x + 3, z - W + 1.1, 0, 0.7, 1, y, y + 1.75, BL); for (const s of [0, 1]) { const b = -W + 0.4 + s * 1.55; O.tubo(K(3.4, b, 2.05), K(5.8, b, 0.5), 0.22, s ? GI : R1); O.tubo(K(2.4, b, 2.1), K(3.5, b, 2.1), 0.22, s ? GI : R1); } quad(K(3.6, -W + 0.45, 1.75), K(3.6, -W + 1.9, 1.75), K(5.9, -W + 1.9, 0.25), K(5.9, -W + 0.45, 0.25), cl(0x6fb7dd)); quad(K(3.6, -W + 1.9, 1.75), K(3.6, -W + 1.9, 0), K(5.9, -W + 1.9, 0), K(5.9, -W + 1.9, 0.25), BL); quad(K(3.6, -W + 0.45, 0), K(3.6, -W + 0.45, 1.75), K(5.9, -W + 0.45, 0.25), K(5.9, -W + 0.45, 0), BL);
    O.cubo(x + 4.6, z + 1, 0, 0.35, 0.3, y - 0.1, y + 0.6, GI); O.tubo(K(4.3, 1, 0.25), K(2.4, 1.2, 0.25), 0.16, R1); muro(x, z - 0.2, L - 0.1, W - 0.3);
  }
  { // fila di lampadine fra i pali, da un'attrazione all'altra
    const F = [[-229.6, 914.4], [-219.6, 924.6], [-209, 923.2], [-201.5, 921.6]], h = F.map(([x, z]) => { const y = S.ground(x, z); O.palo(x, z, 0.055, y - 0.2, y + 4.4, BI); coll.push({ c: [x, z, 0.13] }); return y + 4.35; });
    for (let i = 0; i < 3; i++) for (let k = 0, n = 14, prima = null; k <= n; k++) { const t = k / n, p = [F[i][0] + (F[i + 1][0] - F[i][0]) * t, h[i] + (h[i + 1] - h[i]) * t - 0.7 * 4 * t * (1 - t), F[i][1] + (F[i + 1][1] - F[i][1]) * t]; if (prima) O.tubo(prima, p, 0.012, SC, 3); prima = p; luce(p[0], p[1] - 0.07, p[2], 0.05); }
  }
  const m = maglia(T, UV, 'uv', 2, insegne()); m.onBeforeRender = () => { m.material.emissiveIntensity = 0.12 + 0.75 * DN.u.uLampK.value; }; S.gruppo.add(m);
}
// posti da tenere liberi da alberi, arredi e auto ferme
export const VUOTI_LUNA = [[-224, 919.2, 5.6], [-217.4, 912.7, 5.6], [-204.6, 911.4, 5], [-204.4, 904, 4], [-215, 919.4, 3.4], [-211, 919.6, 1.8], [-205.6, 918.2, 3.2], [-198, 913, 5], [-193, 913, 5.6], [-189.5, 913.4, 5.2]];
