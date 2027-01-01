// Luoghi di Albisola fra la ferrovia e il centro di Superiore disegnati a mano dai video (gt86): il muro di pietra con gli archetti di via Papa Sisto Quarto, le tre rotonde di corso Mazzini alto,
// la bocca del sottopasso pedonale, il passaggio voltato di via Spotorno, i tabelloni di via Saettone.
import { asse } from './luoghi_centro.js?v=gt101';
import { TR } from './trame.js?v=gt101';

const PI = Math.PI, caso = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
function giro(S, x, z, r0, y0, r1, y1, c, n = 16) { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, P = (r, t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; if (r1 < .001) S.tri(P(r0, b, y0), P(r0, a, y0), P(0, 0, y1), c); else S.quad(P(r0, b, y0), P(r0, a, y0), P(r1, a, y1), P(r1, b, y1), c); } }
const urto = (S, a, b, y, Y, hw = .22) => S.coll.push({ seg: [...a, ...b], y, h: 0, ya: Y, yb: Y, hw });

// ---- muro della ferrovia in via Papa Sisto Quarto: pietra a vista fino alla quota del piazzale, sopra il parapetto ad archi di mattoni da cui si vede il cielo
const MURO = [[178.6, 277.6], [177, 277.9], [140, 286.4], [129.8, 288.7], [112.2, 294.6], [97.9, 300.4], [86.3, 306.2], [61.7, 321.1], [31.5, 340.9], [16.4, 349.9]], CIMA = [6.95, 6.95, 8.1, 8.45, 8.8, 9.6, 10.15, 11, 12.4, 12.35];   // (gt88) quote della carta regionale, sale verso il centro
const MURO2 = [[186.5, 268.3], [156.5, 275.35], [126.5, 282.4], [107.1, 288.6], [90.7, 295.9], [67.3, 308.4]], CIMA2 = [12.6, 12.5, 12.45, 12.4, 12.4, 12.15];   // il muro alto della ferrovia, dietro la rampa: anche lui con gli archetti in cima (foto)
function archi(S, i, MU = MURO, CI = CIMA) {
  const a = MU[i], b = MU[i + 1], F = asse(S, a, b, [a[0] - 3, a[1] + 8]), L = F.L, l = S.lin, P = l(0xab9372), P2 = l(0x9a8264), M = l(0x9c5f45), M2 = l(0x84503b), y0 = CI[i], y1 = CI[i + 1], Y = (s) => y0 + (y1 - y0) * s / L;
  const g = Math.min(S.ground(...a), S.ground(...b), S.ground(a[0] - 1, a[1] + 3), S.ground(b[0] - 1, b[1] + 3)) - .6, q = (s0, s1, t, h0, h1, c) => S.quad(F.P(s0, t, h0(s0)), F.P(s1, t, h0(s1)), F.P(s1, t, h1(s1)), F.P(s0, t, h1(s0)), c), piano = () => g;
  S.trama(TR.incerta); q(0, L, .18, piano, Y, P); q(0, L, -.18, piano, Y, P); S.trama(TR.cemento); for (const [t0, t1] of [[-.26, .26]]) { q(0, L, t1, (s) => Y(s), (s) => Y(s) + .12, P2); q(0, L, t0, (s) => Y(s), (s) => Y(s) + .12, P2); S.quad(F.P(0, t0, Y(0) + .12), F.P(L, t0, Y(L) + .12), F.P(L, t1, Y(L) + .12), F.P(0, t1, Y(0) + .12), P2); }
  const n = Math.max(1, Math.round(L / 2.1)), w = L / n, r = .72, e = .2, N = 7, B = (s) => Y(s) + .12, H = 1.28;
  if (L > 3) for (let k = 0; k < n; k++) {
    const m = w * (k + .5), A = (j, R) => { const f = PI * (1 - j / N), s = m + Math.cos(f) * R; return [s, B(m) + .06 + Math.sin(f) * R]; };
    for (let j = 0; j < N; j++) { const p = A(j, r), u = A(j + 1, r), v = A(j + 1, r + e), z = A(j, r + e), c = j % 2 ? M : M2; S.trama(TR.mattoni); for (const t of [.2, -.2]) S.quad(F.P(p[0], t, p[1]), F.P(u[0], t, u[1]), F.P(v[0], t, v[1]), F.P(z[0], t, z[1]), c); S.quad(F.P(p[0], -.2, p[1]), F.P(u[0], -.2, u[1]), F.P(u[0], .2, u[1]), F.P(p[0], .2, p[1]), M2);
      S.trama(TR.incerta); for (const t of [.17, -.17]) S.quad(F.P(z[0], t, z[1]), F.P(v[0], t, v[1]), F.P(v[0], t, B(v[0]) + H), F.P(z[0], t, B(z[0]) + H), P); }   // pietra fra gli archi e la copertina
    for (const [s0, s1] of [[m - w / 2, m - r - e], [m + r + e, m + w / 2]]) for (const t of [.17, -.17]) q(s0, s1, t, B, (s) => B(s) + H, P);
    for (const s of [m - r, m + r]) S.quad(F.P(s, -.2, B(s)), F.P(s, .2, B(s)), F.P(s, .2, B(s) + .08), F.P(s, -.2, B(s) + .08), M2);
  } else q(0, L, .17, B, (s) => B(s) + H, P);
  S.trama(TR.cemento); for (const t of [.24, -.24]) q(0, L, t, (s) => B(s) + H, (s) => B(s) + H + .1, P2); S.quad(F.P(0, -.24, B(0) + H + .1), F.P(L, -.24, B(L) + H + .1), F.P(L, .24, B(L) + H + .1), F.P(0, .24, B(0) + H + .1), P2); S.trama(0); urto(S, a, b, g, Math.max(y0, y1) + 1.4);
}

// ---- rotonde: aiuola col muretto di pietra e la siepe rosso-bruna, porfido tutt'attorno (già nel suolo), lampione alto a quattro bracci
function palo(S, x, z, h, n = 4) {
  const y = S.ground(x, z), c = S.lin(0x6b7376); S.trama(TR.metallo); giro(S, x, z, .14, y, .08, y + h, c, 8);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + .4, F = asse(S, [x, z], [x + Math.cos(a), z + Math.sin(a)], [x + Math.sin(a), z - Math.cos(a)]); F.box(0, .5, -.03, .03, y + h - .1, y + h - .04, c, { s: 1, d: 1 }); S.quad(F.P(.4, -.16, y + h - .1), F.P(1.25, -.2, y + h + .28), F.P(1.25, .2, y + h + .28), F.P(.4, .16, y + h - .1), c); S.quad(F.P(.4, -.16, y + h - .16), F.P(1.25, -.2, y + h + .2), F.P(1.25, .2, y + h + .2), F.P(.4, .16, y + h - .16), S.lin(0xe4e1d4)); }
  S.trama(0); S.coll.push({ c: [x, z, .2] });
}
function siepe(S, x, z, r0, r1, y, h, c, c2) { S.trama(TR.foglie); const n = 22; giro(S, x, z, r1, y, r1 + .06, y + h * .7, c, n); giro(S, x, z, r1 + .06, y + h * .7, r1 - .14, y + h, c2, n); giro(S, x, z, r1 - .14, y + h, r0 + .12, y + h, c2, n); giro(S, x, z, r0 + .12, y + h, r0, y + .1, c, n); S.trama(0); }
function rotonda(S, x, z, cipressi) {
  const l = S.lin, y = S.ground(x, z) + .1, R = 3.8; S.trama(TR.pietra); giro(S, x, z, R, y - .4, R, y + .32, l(0xb3a994), 24); giro(S, x, z, R, y + .32, R - .3, y + .32, l(0xc4bba8), 24); S.trama(TR.prato); giro(S, x, z, R - .3, y + .3, 0, y + .5, l(0x5a6b3a), 24);
  siepe(S, x, z, R - 1.05, R - .25, y + .28, .85, l(0x4a2d2c), l(0x5f3a36));
  for (let i = 0; i < 9; i++) { const a = caso(i + x) * 2 * PI, r = .9 + caso(i * 3 + z) * 1.3; S.pianta(5, x + Math.cos(a) * r, z + Math.sin(a) * r, y + .3, .55, .55 + caso(i) * .3, .55, i, 1); }
  if (cipressi) for (const [dx, dz, h] of [[.9, .6, .56], [-.2, 1.2, .5], [1.0, -.8, .44]]) S.pianta(3, x + dx, z + dz, y + .3, .42, h, .42, dx * 7, 1);
  palo(S, x, z, 11.5); S.coll.push({ c: [x, z, R] });
}
function rotondaMassa(S, x, z) {
  const l = S.lin, y = S.ground(x, z) + .16, R = 2.55; palo(S, x, z, 10.5);
  for (const [dx, dz] of [[1.25, .5], [-1.2, -.55]]) { S.trama(TR.cemento); giro(S, x + dx, z + dz, .55, y, .78, y + .75, l(0xb9b0a0), 14); giro(S, x + dx, z + dz, .78, y + .75, 0, y + .7, l(0x5b4636), 14); S.trama(0); S.pianta(2, x + dx, z + dz, y - .5, .55, .27, .55, dx * 3, 1); S.coll.push({ c: [x + dx, z + dz, .8] }); }
}

// ---- bocche del sottopasso pedonale fra via Papa Paolo Sesto e via Papa Sisto Quarto (il tubo: js/pedonale.js). A monte frontale di intonaco grigio con la bocca quadrata
// e due ali che scendono a terra; a valle arco di mattoni nel muro di pietra
const SP = [[-46.75, 254.45], [-23.1, 361.35]];
function bocca(S) {
  const u = Math.hypot(23.65, 106.9), dx = 23.65 / u, dz = 106.9 / u, c = SP[0], F = asse(S, [c[0] - dz * 5, c[1] + dx * 5], [c[0] + dz * 5, c[1] - dx * 5], [c[0] - dx * 9, c[1] - dz * 9]), l = S.lin, m = 5, g = 5.7, a = m - 1.4, b = m + 1.4, T = g + 3.55, W = l(0xb7ad9b), O = l(0xc6beae), Z = l(0x8f8778); S.trama(TR.consumato);
  for (const [s0, s1] of [[a - 0.75, a], [b, b + 0.75]]) F.box(s0, s1, -0.5, 0.02, g - 0.6, T, W, { d: 1 }); S.quad(F.P(a, 0.02, g + 2.45), F.P(b, 0.02, g + 2.38), F.P(b, 0.02, T), F.P(a, 0.02, T), W); F.box(a, b, -0.5, 0.0, g + 2.45, T, W, { s: 1, d: 1 }); F.box(a - 0.8, b + 0.8, -0.55, 0.12, T, T + 0.14, O, { s: 1, d: 1 });
  // ali aperte in avanti: la cima scende fino a mezzo metro da terra
  for (const [s, e, L] of [[a - 0.7, -1, 4.6], [b + 0.7, 1, 3.4]]) { const n = 6, Q = (k) => [s + e * L * 0.86 * k / n, 0.02 + L * 0.42 * k / n, T - (T - g - 0.55) * (k / n) ** 1.15]; for (let k = 0; k < n; k++) { const p = Q(k), q = Q(k + 1); S.quad(F.P(p[0], p[1], g - 0.6), F.P(q[0], q[1], g - 0.6), F.P(q[0], q[1], q[2]), F.P(p[0], p[1], p[2]), W); S.quad(F.P(p[0], p[1] - 0.3, g - 0.6), F.P(q[0], q[1] - 0.3, g - 0.6), F.P(q[0], q[1] - 0.3, q[2]), F.P(p[0], p[1] - 0.3, p[2]), W); S.quad(F.P(p[0], p[1], p[2]), F.P(q[0], q[1], q[2]), F.P(q[0], q[1] - 0.3, q[2]), F.P(p[0], p[1] - 0.3, p[2]), O); S.quad(F.P(p[0], p[1] + 0.01, g - 0.2), F.P(q[0], q[1] + 0.01, g - 0.2), F.P(q[0], q[1] + 0.01, g + 0.3), F.P(p[0], p[1] + 0.01, g + 0.3), Z); }
    const p = Q(0), q = Q(n), A = F.P(p[0], p[1] - 0.15, 0), B = F.P(q[0], q[1] - 0.15, 0); urto(S, [A[0], A[2]], [B[0], B[2]], g - 0.5, T, 0.16); const E = F.P(q[0], q[1], 0), G = F.P(q[0], q[1] - 0.3, 0); S.quad([E[0], g - 0.6, E[2]], [G[0], g - 0.6, G[2]], [G[0], q[2], G[2]], [E[0], q[2], E[2]], W); }
  for (const [s0, s1] of [[a - 0.75, a], [b, b + 0.75]]) { const A = F.P(s0, -0.2, 0), B = F.P(s1, -0.2, 0); urto(S, [A[0], A[2]], [B[0], B[2]], g - 0.5, T, 0.22); } S.trama(0);
  // rete metallica in cima alla scarpata, segnale di attraversamento sull'ala corta
  const R = l(0x7d8583); for (let s = -1; s <= 11.5; s += 2.5) F.box(s - 0.025, s + 0.025, -1.0, -0.95, T - 0.6, T + 1.25, R, { d: 1 }); for (const y of [0.3, 0.75, 1.2]) F.box(-1, 11.5, -0.99, -0.96, T + y, T + y + 0.02, R, { s: 1, d: 1 });
}
function boccaSud(S) {
  const u = Math.hypot(23.65, 106.9), dx = 23.65 / u, dz = 106.9 / u, c = SP[1], F = asse(S, [c[0] - dz * 3, c[1] + dx * 3], [c[0] + dz * 3, c[1] - dx * 3], [c[0] + dx * 9, c[1] + dz * 9]), l = S.lin, m = 3, g = 3.74, T = 12, P = l(0xa8977c), C = l(0x9a5f45), O = l(0xc6beae), N = 10, A = (i, r) => { const a = PI * (1 - i / N); return [m + Math.cos(a) * (1.4 + r), g + 1.5 + Math.sin(a) * (1.02 + r)]; };
  S.trama(TR.incerta); for (const [s0, s1] of [[m - 2.5, m - 1.4], [m + 1.4, m + 2.5]]) { F.box(s0, s1, -0.6, 0.02, g - 0.6, T, P, { d: 1 }); const a = F.P(s0, -0.2, 0), b = F.P(s1, -0.2, 0); urto(S, [a[0], a[2]], [b[0], b[2]], g - 0.5, T, 0.22); }
  for (let i = 0; i < N; i++) { const a = A(i, 0), b = A(i + 1, 0); for (const t of [0.02, -0.6]) S.quad(F.P(a[0], t, a[1]), F.P(b[0], t, b[1]), F.P(b[0], t, T), F.P(a[0], t, T), P); S.quad(F.P(a[0], 0.02, a[1]), F.P(b[0], 0.02, b[1]), F.P(b[0], -0.6, b[1]), F.P(a[0], -0.6, a[1]), C); }
  S.trama(TR.mattoni); for (let i = 0; i < N; i++) { const a = A(i, 0), b = A(i + 1, 0), e = A(i, 0.3), f = A(i + 1, 0.3); S.quad(F.P(a[0], 0.06, a[1]), F.P(b[0], 0.06, b[1]), F.P(f[0], 0.06, f[1]), F.P(e[0], 0.06, e[1]), C); } for (const e of [-1, 1]) F.box(Math.min(m + e * 1.4, m + e * 1.7), Math.max(m + e * 1.4, m + e * 1.7), 0, 0.06, g - 0.3, g + 1.5, C);
  S.trama(TR.cemento); F.box(m - 2.6, m + 2.6, -0.65, 0.1, T, T + 0.16, O, { s: 1, d: 1 }); S.trama(0);
}
// ---- passaggio voltato giallo sopra via Spotorno: la volta attraversa la strada, sotto resta vuoto
function volta(S) {
  const F = asse(S, [4, -33.6], [-1.7, -44.5], [14, -48]), l = S.lin, L = F.L, D = -5.4, O = l(0xd9a03f), O2 = l(0xc98e35), W = l(0xe9ddc0), g = Math.min(S.ground(4, -33.6), S.ground(-5.9, -42.5)) - .1, T = 13.2, c0 = 1.2, c1 = L - 3.2, N = 10, r = (c1 - c0) / 2, m = (c0 + c1) / 2, yi = g + 2.55, f = 1.75;
  const A = (i) => { const a = PI * (1 - i / N); return [m + Math.cos(a) * r, yi + Math.sin(a) * f]; };
  S.trama(TR.consumato); for (const t of [0, D]) { F.pan(0, c0, g, T, t, O); F.pan(c1, L, g, T, t, O); for (let i = 0; i < N; i++) { const a = A(i), b = A(i + 1); S.quad(F.P(a[0], t, a[1]), F.P(b[0], t, b[1]), F.P(b[0], t, T), F.P(a[0], t, T), O); } }
  for (let i = 0; i < N; i++) { const a = A(i), b = A(i + 1); S.quad(F.P(a[0], 0, a[1]), F.P(b[0], 0, b[1]), F.P(b[0], D, b[1]), F.P(a[0], D, a[1]), O2); }
  for (const s of [c0, c1]) S.quad(F.P(s, 0, g), F.P(s, D, g), F.P(s, D, yi), F.P(s, 0, yi), O2); for (const s of [0, L]) S.quad(F.P(s, 0, g), F.P(s, D, g), F.P(s, D, T), F.P(s, 0, T), O);
  F.arco(L - 1.6, 1.5, g, g + 2.5, .03, l(0x2b2119), .16, W, .08, 8); S.trama(0); F.box(-.1, L + .1, D - .12, .12, T, T + .16, W, { s: 1, d: 1 }); S.trama(TR.coppi); const q = l(0xa35a45); S.quad(F.P(-.2, .3, T + .16), F.P(L + .2, .3, T + .16), F.P(L + .2, D / 2, T + 1.1), F.P(-.2, D / 2, T + 1.1), q); S.quad(F.P(-.2, D - .3, T + .16), F.P(L + .2, D - .3, T + .16), F.P(L + .2, D / 2, T + 1.1), F.P(-.2, D / 2, T + 1.1), q); S.trama(0);
  for (const [a, b] of [[0, c0], [c1, L]]) for (const s of [a + .2, b - .2]) { const p = F.P(s, -.2, 0), u = F.P(s, D + .2, 0); urto(S, [p[0], p[2]], [u[0], u[2]], g - .5, T, .2); }
}
// ---- tabelloni per la pubblicità sul muro all'angolo con via Grana: pannelli coi manifesti inventati, solo macchie di colore
function tabelloni(S) {
  const K = [[-703.2, -439.5], [-702.3, -444.2], [-702.8, -449.6], [-705, -455.5], [-709.8, -461.8], [-715.3, -468.8]], l = S.lin, V = [0x3f7fb0, 0xd9b23a, 0xb8493d, 0x5a8f58, 0xe2ded2, 0x7b5a8c]; for (let i = 0; i + 1 < K.length; i++) {
    const F = asse(S, K[i], K[i + 1], [-730, -445]), L = F.L, g = Math.max(S.ground(...K[i]), S.ground(...K[i + 1])) + 1.5; S.trama(TR.metallo); for (const s of [.3, L - .3]) F.box(s - .05, s + .05, -.35, -.25, g - 1.5, g + 3.2, l(0x6a6f71), { d: 1 }); S.trama(0); F.box(.12, L - .12, -.24, -.16, g + .3, g + 3.2, l(0xe6e4dc), { s: 1, d: 1 });
    const c = V[(i * 2 + 1) % 6], e = V[(i * 3 + 4) % 6]; F.pan(.35, L - .35, g + .5, g + 3.0, -.15, l(c)); F.pan(.35, L * .55, g + .5, g + 1.5, -.14, l(e)); F.pan(L * .3, L - .7, g + 2.2, g + 2.6, -.14, l(0xf4f2ea)); }
}
// ---- cerchio di ciottoli bianchi e neri a filo del marciapiede, e pozzo di pietra dello slargo
function ciottoli(S, x, z) { const y = S.ground(x, z) + .19, l = S.lin, B = l(0xd8d4c8), N = l(0x4a4b4c), r = [3, 2.6, 2.2, 1.7, 1.3, .8, .0]; S.trama(TR.ghiaia); for (let i = 0; i + 1 < r.length; i++) for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * PI, b = (k + 1) / 24 * 2 * PI, P = (R, t) => [x + Math.cos(t) * R, y, z + Math.sin(t) * R], c = i === 2 || i === 4 ? (k % 4 < 2 ? B : N) : i % 2 ? N : B; if (r[i + 1] < .01) S.tri(P(r[i], b), P(r[i], a), [x, y, z], c); else S.quad(P(r[i], b), P(r[i], a), P(r[i + 1], a), P(r[i + 1], b), c); } S.trama(0); }
function pozzo(S, x, z) { const y = S.ground(x, z), l = S.lin; S.trama(TR.pietra); giro(S, x, z, .75, y - .2, .72, y + .85, l(0xa79c8a), 12); giro(S, x, z, .84, y + .85, .84, y + 1, l(0xbfb5a2), 12); giro(S, x, z, .84, y + 1, 0, y + .98, l(0x2c2f30), 12); S.trama(0); S.coll.push({ c: [x, z, .85] }); }
export const NORD_PUNTI = [
  ...MURO.slice(1).map((b, i) => ({ x: (b[0] + MURO[i][0]) / 2, z: (b[1] + MURO[i][1]) / 2, fai: (S) => archi(S, i) })), ...MURO2.slice(1).map((b, i) => ({ x: (b[0] + MURO2[i][0]) / 2, z: (b[1] + MURO2[i][1]) / 2, fai: (S) => archi(S, i, MURO2, CIMA2) })),
  { x: -283.6, z: 27.8, vuoti: [[-283.6, 27.8, 5.6]], fai: (S, x, z) => rotonda(S, x, z, 1) }, { x: -223.4, z: -151.7, vuoti: [[-223.4, -151.7, 5.6]], fai: (S, x, z) => rotonda(S, x, z, 0) }, { x: -185.7, z: 29.7, vuoti: [[-185.7, 29.7, 2.6]], fai: rotondaMassa },
  { x: -47, z: 254, vuoti: [[-46.6, 252, 3.4]], fai: bocca }, { x: -23.1, z: 361, vuoti: [[-22.7, 363.5, 2.4]], fai: boccaSud }, { x: -.5, z: -38, vuoti: [[-.5, -38, 4]], fai: volta }, { x: -706, z: -456, fai: tabelloni }, { x: -237, z: -139, fai: ciottoli }, { x: -243, z: -167, fai: pozzo },
];
