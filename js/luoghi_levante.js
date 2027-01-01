// Luoghi di Albisola Capo a levante disegnati a mano dai video (gt85): la sfera azzurra della rotonda, il pilone con l'edicola fra i due corsi, la scalinata in fondo a via al Mare.
// Quote sopra il terreno (S.ground); misure lette dalle foto, le più piccole a occhio.
import { asse } from './luoghi_centro.js?v=gt101';
import { TR } from './trame.js?v=gt101';

const PI = Math.PI;
// anello o cono attorno a (x, z): raggi e quote in basso e in alto
function giro(S, x, z, r0, y0, r1, y1, c, n = 16) {
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, P = (r, t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; if (r1 < .001) S.tri(P(r0, b, y0), P(r0, a, y0), P(0, 0, y1), c); else S.quad(P(r0, b, y0), P(r0, a, y0), P(r1, a, y1), P(r1, b, y1), c); }
}
// asta fra due punti [x, y, z], a sezione quadrata
function asta(S, p, q, w, c) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, h = Math.hypot(d[0], d[2]), a = h > .01 ? [-d[2] / h * w, 0, d[0] / h * w] : [w, 0, 0], u = [d[0] / l, d[1] / l, d[2] / l], b = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  const K = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => [a[0] * s + b[0] * t, a[1] * s + b[1] * t, a[2] * s + b[2] * t]), A = (o, k) => [o[0] + k[0], o[1] + k[1], o[2] + k[2]];
  for (let i = 0; i < 4; i++) S.quad(A(p, K[i]), A(p, K[(i + 1) % 4]), A(q, K[(i + 1) % 4]), A(q, K[i]), c);
}
// cartello tondo blu di direzione obbligatoria sulla colonnina gialla, rivolto verso (dx, dz)
function obbligo(S, x, z, dx, dz) {
  const y = S.ground(x, z), l = S.lin, G = l(0xf0a81e), B = l(0x1f62b5), W = l(0xf4f4f0), h = Math.hypot(dx, dz), F = asse(S, [x - dz / h, z + dx / h], [x + dz / h, z - dx / h], [x + dx, z + dz]), m = 1;
  S.trama(0); F.box(m - .11, m + .11, -.11, .11, y, y + 1.0, G, { d: 1 }); const q = (r, t, c) => { const o = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; o.push([m + Math.cos(a) * r, y + 1.36 + Math.sin(a) * r]); } F.poli(o, t, c); };
  q(.34, .05, W); q(.31, .06, B); q(.34, .03, l(0x8a8d90)); F.poli([[m + .16, y + 1.6], [m + .22, y + 1.54], [m - .06, y + 1.26], [m - .12, y + 1.32]], .07, W); F.poli([[m - .19, y + 1.17], [m - .19, y + 1.38], [m + .02, y + 1.17]], .07, W);
}
function sfera(S, x, z) {
  const l = S.lin, y0 = S.ground(x, z), R = 1.75, yb = y0 + .55, yc = yb + 1.15 + R, C = l(0xb5674a), O = l(0xd9932a), A = [l(0x4f8fc4), l(0x3f7fb8), l(0x5e9ccd), l(0x4687bd)];
  S.trama(TR.mattoni); giro(S, x, z, 1.55, y0 - .3, 1.5, yb, C); S.trama(0); giro(S, x, z, 1.58, yb, 1.4, yb + .06, l(0xc98a6a)); giro(S, x, z, 1.4, yb + .06, 0, yb + .06, l(0x7a5a44));
  S.trama(TR.metallo); for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const a = i / 9 * 2 * PI, b = a + s * 1.05; asta(S, [x + Math.cos(a) * 1.25, yb, z + Math.sin(a) * 1.25], [x + Math.cos(b) * .85, yb + 1.45, z + Math.sin(b) * .85], .035, O); }
  S.trama(TR.tessere); const N = 20, M = 12, P = (i, j) => { const t = i / N * 2 * PI, f = j / M * PI - PI / 2, r = Math.cos(f) * R; return [x + Math.cos(t) * r, yc + Math.sin(f) * R, z + Math.sin(t) * r]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const c = A[(i * 7 + j * 5 + (i * j) % 3) % 4]; if (!j) S.tri(P(i, 0), P(i, 1), P(i + 1, 1), c); else if (j === M - 1) S.tri(P(i + 1, j), P(i, j), P(i, M), c); else S.quad(P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1), c); }
  S.trama(TR.metallo); for (const k of [-2, 0, 2]) { const f = k / M * PI, r = Math.cos(f) * R + .015, y = yc + Math.sin(f) * R; giro(S, x, z, r, y - .018, r, y + .018, l(0x9fc6e2), 20); }
  S.trama(0); S.coll.push({ c: [x, z, 1.6] }); for (const a of [.35, 2.5, 4.4]) obbligo(S, x + Math.cos(a) * 5.7, z + Math.sin(a) * 5.7, Math.cos(a), Math.sin(a));
}
// pilone di pietra con la nicchia e la targa dipinta, nella punta fra i due corsi
function edicola(S, x, z) {
  const l = S.lin, y = S.ground(x, z), F = asse(S, [x + .3, z - .75], [x - .3, z + .75], [x - 10, z - 4]), L = F.L, P = l(0x9b8f7e), W = l(0xe9e2d2);
  S.trama(TR.pietra); F.box(0, L, -.7, 0, y - .3, y + 1.0, P, { d: 1 }); S.trama(0); F.box(.05, L - .05, -.6, -.06, y + 1.0, y + 2.75, W, { d: 1 }); F.box(-.08, L + .08, -.75, .06, y + 1.0, y + 1.12, l(0xc9bfae), { s: 1, d: 1 });
  S.trama(TR.coppi); F.estr([[-.12, y + 2.75], [L + .12, y + 2.75], [L / 2, y + 3.25]], -.72, .06, l(0xa8593f), 1); S.trama(TR.tessere); F.pan(.32, L - .32, y + 1.45, y + 2.45, -.04, l(0x7fa6c9)); S.trama(0); F.pan(.55, L - .55, y + 1.6, y + 2.3, -.03, l(0xe6c98a)); F.pan(.68, L - .68, y + 1.66, y + 2.1, -.02, l(0x3f5f9a));
}
// gradini che salgono da a verso il mare: larghi w, n alzate
function scalinata(S, x, z, w, n) {
  const l = S.lin, y = S.ground(x, z), F = asse(S, [x - w / 2, z], [x + w / 2, z], [x, z - 5]), R = l(0xd59a86), G = l(0xb9b0a4);
  S.trama(TR.cemento); for (let i = 0; i < n; i++) F.box(0, w, -(i + 1) * .34 - .02, -i * .34, y - .3, y + (i + 1) * .155, G);
  S.trama(0); for (const s of [-.3, w]) F.box(s, s + .3, -n * .34 - 1.2, .1, y - .3, y + n * .155 + .85, R, { d: 1 }); 
}
export const LEVANTE_PUNTI = [
  { x: 555.8, z: 564.1, arte: 14, vuoti: [[555.8, 564.1, 4.6]], fai: sfera },
  { x: 580.5, z: 576, vuoti: [[580.5, 576, 1.4]], fai: edicola },
  { x: 579.5, z: 787.2, vuoti: [[579.5, 788.5, 3.6]], fai: (S, x, z) => scalinata(S, x, z, 7, 8) },
];
