// Via della Pace e santuario, disegnati a mano dai video (gt87): chiesa col timpano, cupola bassa d'ardesia, campanile, facciata dipinta sul piazzale, portico curvo ad archi con
// la strada che ci passa sotto; i ponti della via coi guard-rail, il ponticello delle staccionate, le due pareti di roccia, la passerella privata, le pensiline, il segnale
// a sbraccio delle strisce, il portale della villa, il traliccio, la tettoia del distributore. Quote assolute dalla carta; nessuna scritta e nessun marchio.
// Terreno abbassato sotto il portico e impalcati allargati: tools/ponti.py. s = metri lungo il muro, t = verso fuori, y = quota.
import { asse } from './luoghi_centro.js?v=gt101';
import { sc, tondo, tornio, ingombro } from './luoghi_paesi.js?v=gt101';
import { TR } from './trame.js?v=gt101';

const PI = Math.PI, caso = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
const CREMA = 0xf4e0c6, ROSA = 0xe9b9a6, ARD = 0x979189, ARD2 = 0x88827b, MARMO = 0xe6e1d8, SCURO = 0x2b2725;
const murata = (S, x, z, m = 0) => S.ground(x, z) - m;
// falda con spessore: a-b gronda, c-d colmo (c sopra b)
function falda(S, a, b, c, d, col, sp = .16) {
  const g = (p) => [p[0], p[1] - sp, p[2]], k = sc(col, .85); S.quad(a, b, c, d, col); S.quad(g(a), g(b), g(c), g(d), k); for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) S.quad(g(p), g(q), q, p, sc(col, .85));
}
// muro (a, b = [x, z]) da y0 a ya, yb in cima
const muro = (S, a, b, y0, ya, yb, col) => S.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]], col);
const seg = (S, a, b, y, h, hw = .12) => S.coll.push({ seg: [a[0], a[1], b[0], b[1]], y: y - .3, h: h + .3, ya: y + h, yb: y + h, hw });
const croce = (S, x, z, y, h, dx, dz, col) => { S.trama(TR.metallo); S.post(x, z, .04, y, y + h, col); S.prism(x - dx * h * .26, z - dz * h * .26, x + dx * h * .26, z + dz * h * .26, .035, y + h * .66, y + h * .73, y + h * .66, y + h * .73, col, col, true, true); S.trama(0); };

// ------------------------------------------------------------------ chiesa
const G0 = 24.75, YG = 33.55, YC = 36.4;   // sagrato, gronda, colmo
function chiesa(b, S) {
  const l = S.lin, C = l(CREMA), R = l(ROSA), R2 = sc(R, .92), R3 = sc(R, 1.09), Z = l(0xcdbdab), V = l(SCURO), M = l(MARMO), AR = l(ARD), AR2 = l(ARD2), n = b.r.length / 2;
  // muri della navata e dell'abside, zoccolo grigio, cornice sotto la gronda, finestre basse ad arco ribassato
  for (let q = 0; q < n; q++) {
    if (q === 13) continue; const k = S.lato(b, q), F = asse(S, k.a, k.b, [k.a[0] + k.n[0], k.a[1] + k.n[1]]); F.pan(0, F.L, 24, YG, 0, C); S.trama(0);
    if (F.L > 3) { F.box(0, F.L, 0, .16, YG - .75, YG - .45, sc(C, .97), { s: 1 }); F.box(0, F.L, 0, .34, YG - .45, YG - .05, R, { s: 1 }); } if (q === 12 || q === 14) F.box(0, F.L, 0, .04, 24, G0 + 1.05, Z);
    const W = { 0: [2.6, 7.1, 11.6], 11: [3.2, 8.2, 13.2], 12: [1.9], 14: [1.6] }[q]; for (const s of W || []) { const w = q > 11 ? 1.3 : 1.7, y = YG - 1.6, a = (g, h) => [[s - w / 2 - g, y - g], [s + w / 2 + g, y - g], [s + w / 2 + g, y + .5], [s + w * .25, y + .7 + h], [s - w * .25, y + .7 + h], [s - w / 2 - g, y + .5]]; F.poli(a(.12, .12), .02, sc(R, 1.05)); F.poli(a(0, 0), .04, V); F.pan(s - .03, s + .03, y, y + .68, .06, sc(V, 2.2)); }
  }
  // tetto d'ardesia a due falde, chiuso dietro da un frontone; il presbiterio ha una falda per lato che sale al tamburo
  S.trama(TR.consumato); const y = YG + .02; falda(S, [-82.95, y, -1777.1], [-81.45, y, -1757.1], [-85.83, YC, -1757.35], [-87.84, YC, -1776.75], AR); falda(S, [-90.25, y, -1757.75], [-92.6, y, -1776.0], [-87.84, YC, -1776.75], [-85.83, YC, -1757.35], sc(AR, 1.06));
  S.tri([-81.96, YG, -1757.2], [-89.69, YG, -1757.7], [-85.83, YC - .2, -1757.45], C);
  const Q = [[-90, -1757.6], [-81.6, -1756.9], [-80.8, -1745.7], [-88.3, -1744.9]], c = [-85.2, -1752.2], T = Q.map((p) => [c[0] + (p[0] - c[0]) * .62, c[1] + (p[1] - c[1]) * .5]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; S.quad([Q[i][0], YG - .05, Q[i][1]], [Q[j][0], YG - .05, Q[j][1]], [T[j][0], 35.05, T[j][1]], [T[i][0], 35.05, T[i][1]], i % 2 ? AR : AR2); S.quad([Q[i][0], YG - .22, Q[i][1]], [Q[j][0], YG - .22, Q[j][1]], [Q[j][0], YG - .05, Q[j][1]], [Q[i][0], YG - .05, Q[i][1]], AR2); }
  S.quad(...T.map((p) => [p[0], 35.05, p[1]]), AR); S.trama(0);
  // tamburo tondo con due cornici, cupola bassa a gradoni, palla in cima
  const r = 3.2; tornio(S, ...c, [[r, 34.2], [r, 36.6]], 20, C); tornio(S, ...c, [[r + .12, 35.75], [r + .12, 35.95], [r, 35.95]], 20, R); tornio(S, ...c, [[r, 36.5], [r + .2, 36.6], [r + .2, 36.75], [r + .42, 36.8], [r + .42, 37.0]], 20, R3); S.trama(TR.consumato);
  { const g = []; for (let i = 0; i < 6; i++) { const a = i / 6 * PI / 2, e = (i + 1) / 6 * PI / 2, k = (q) => (r + .38) * Math.cos(q), h = (q) => 37 + 2.35 * Math.sin(q); g.push([k(a), h(a) + .04], [k(e) + .1, h(e) - .06], ...(i < 5 ? [[k(e) + .1, h(e) + .04]] : [])); } g.push([0, 39.45]); tornio(S, ...c, g, 20, AR, sc(AR, .95)); } S.trama(0); tornio(S, ...c, [[.28, 39.3], [.28, 39.55], [.1, 39.7], [.2, 39.85], [0, 40.05]], 8, AR2);
  facciata(S, C, R, R2, R3, Z, V, M, AR);
}
function facciata(S, C, R, R2, R3, Z, V, M, AR) {
  const l = S.lin, F = asse(S, [-83.56, -1776.35], [-91.93, -1775.35], [-89, -1790]), L = F.L, m = L / 2, Y = (h) => G0 + h, B = 24;
  F.pan(0, L, B, Y(8.8), 0, C); S.trama(TR.consumato); F.box(0, L, 0, .05, B, Y(.95), Z); S.trama(0); F.box(-.02, .1, -.3, .02, B, Y(8.8), R); F.box(L - .1, L + .02, -.3, .02, B, Y(8.8), R);
  // quattro lesene a coppie: base, fusto, capitello a foglie
  for (const s of [.55, 1.68, L - 1.68, L - .55]) {
    const w = .42; F.box(s - w - .08, s + w + .08, 0, .22, B, Y(.95), sc(Z, 1.04)); F.box(s - w - .05, s + w + .05, 0, .2, Y(.95), Y(1.2), R3); F.box(s - w, s + w, 0, .14, Y(1.2), Y(6.45), R); F.box(s - w - .03, s + w + .03, 0, .18, Y(6.45), Y(6.55), R3);
    F.box(s - w, s + w, 0, .16, Y(6.55), Y(7.2), R2); for (let i = 0; i < 2; i++) for (let k = 0; k < 3 + i; k++) { const x = s - w + .84 * (k + .5) / (3 + i), h = Y(6.58 + i * .28); F.estr([[x - .13, h], [x + .13, h], [x + .1, h + .26], [x, h + .33], [x - .1, h + .26]], .16, .24 + i * .05, R3); }
    for (const e of [-1, 1]) F.estr(tondo(s + e * (w - .02), Y(7.12), .13, .11, 7), .1, .3, R3); F.box(s - w - .1, s + w + .1, 0, .32, Y(7.2), Y(7.3), R3, { s: 1 });
  }
  // trabeazione: architrave a fasce, fregio liscio coi due finestrini, dentelli, cornice, timpano con la stella
  F.box(-.05, L + .05, 0, .2, Y(7.3), Y(7.62), R, { s: 1 }); F.box(-.12, L + .12, 0, .3, Y(7.62), Y(7.78), R3, { s: 1 }); F.box(0, L, 0, .08, Y(7.78), Y(8.5), sc(C, 1.02)); for (const s of [.45, L - .45]) F.pan(s - .11, s + .11, Y(8.02), Y(8.3), .1, V);
  F.box(-.1, L + .1, 0, .2, Y(8.5), Y(8.62), R3, { s: 1 }); for (let i = 0; i < 26; i++) { const s = L * (i + .5) / 26; F.box(s - .09, s + .09, .1, .32, Y(8.62), Y(8.78), R3, { s: 1 }); } F.box(-.25, L + .25, -.3, .38, Y(8.78), Y(8.95), R, { s: 1 }); F.box(-.6, L + .6, -.3, .68, Y(8.95), Y(9.18), R3, { s: 1 });
  const y0 = Y(9.18), y1 = Y(11.62), k = (y1 - y0) / (m + .6); F.poli([[-.1, y0], [L + .1, y0], [m, y1 - .1]], .1, C); F.poli([[.9, y0 + .12], [L - .9, y0 + .12], [m, y1 - .75]], .13, sc(C, 1.04));
  for (const e of [-1, 1]) {
    const x = (u) => m + e * (m + .6 - u), h = (u) => y0 + u * k, U = m + .6; F.estr([[x(0), h(0)], [x(U), h(U)], [x(U), h(U) - .34], [x(.9), y0]], -.3, .68, R3, 1); F.estr([[x(.9), y0], [x(U), h(U) - .34], [x(U), h(U) - .52], [x(1.4), y0]], 0, .4, R);
    for (let i = 0; i < 11; i++) { const u = 1.7 + (U - 1.9) * i / 10.5; F.estr([[x(u) - .08, h(u) - .52], [x(u) + .08, h(u) - .52], [x(u) + .08, h(u) - .66], [x(u) - .08, h(u) - .66]], .1, .3, R3); }
  }
  { const h = Y(10.0); F.estr(tondo(m, h, .46, .46, 14), .1, .19, R); F.poli(tondo(m, h, .36, .36, 14), .2, sc(C, .97)); const q = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, r = i % 2 ? .1 : .32; q.push([m + Math.sin(a) * r, h + Math.cos(a) * r]); } for (let i = 0; i < 16; i++) F.poli([[m, h], q[i], q[(i + 1) % 16]], .22, R2); }
  { const p = F.P(m, .2, 0); croce(S, p[0], p[2], y1 - .1, 1.35, F.u[0], F.u[1], l(0x55504c)); }
  // portone scuro con la cornice di marmo, finestrella a tre luci, mensola; gradino, bacheca, due paletti a fasce
  F.vano(m, 1.62, B, Y(3.0), .02, l(0x5a2a26), M, 0, .24, .12); F.pan(m + .02, m + .8, Y(.12), Y(2.98), .06, l(0x241b19)); for (let i = 0; i < 4; i++) F.box(m - .72, m - .1, .04, .09, Y(.3 + i * .68), Y(.82 + i * .68), l(0x6b332d)); F.vano(m, 1.5, Y(3.42), Y(3.95), .02, V, M, 0, .12, .08); for (const s of [-.25, .25]) F.pan(m + s - .03, m + s + .03, Y(3.42), Y(3.95), .06, l(0x6b4636));
  for (const s of [-1, 1]) F.box(m + s * 1.2 - .08, m + s * 1.2 + .08, 0, .28, Y(3.95), Y(4.32), M, { s: 1 }); F.box(m - 1.5, m + 1.5, 0, .4, Y(4.32), Y(4.46), M, { s: 1 }); F.box(m - 1.65, m + 1.65, 0, .52, Y(4.46), Y(4.56), sc(M, 1.03), { s: 1 }); S.trama(TR.lastre); F.box(m - 1.35, m + 1.35, 0, .95, B, Y(.1), sc(Z, .95)); S.trama(0);
  F.box(1.9, 2.6, 0, .05, Y(1.0), Y(1.9), l(0xb9cfe0)); for (let i = 0; i < 4; i++) F.pan(1.97 + (i % 2) * .32, 2.22 + (i % 2) * .32, Y(1.08 + (i >> 1) * .4), Y(1.4 + (i >> 1) * .4), .06, l(i % 3 ? 0xf0efe8 : 0x5d8fc0));
  for (const s of [m - 1.55, m + 1.55]) { const p = F.P(s, 1.2, 0), g = S.ground(p[0], p[2]); for (let i = 0; i < 6; i++) tornio(S, p[0], p[2], [[.075, g + i * .16], [.075, g + (i + 1) * .16]], 7, l(i % 2 ? 0x26282a : 0xe9e8e2)); tornio(S, p[0], p[2], [[.075, g + .96], [0, g + 1.02]], 7, l(0xe9e8e2)); S.coll.push({ c: [p[0], p[2], .1], y0: g, y1: g + 1 }); }
}
// campanile: canna rosata liscia con le lesene agli spigoli, orologio su due lati, cella con un arco per lato, cupolino d'ardesia a gradoni
function campanile(b, S) {
  const l = S.lin, C = l(0xf2d8bd), R = l(ROSA), R3 = sc(R, 1.05), V = l(SCURO), AR = l(ARD), r = b.r, P = [0, 1, 2, 3].map((q) => [r[q * 2], r[q * 2 + 1]]), x = P.reduce((a, p) => a + p[0], 0) / 4, z = P.reduce((a, p) => a + p[1], 0) / 4, A = 41.2, B = 45.6;
  for (let q = 0; q < 4; q++) {
    const a = P[q], c = P[(q + 1) % 4], F = asse(S, a, c, [a[0] + c[0] - x, a[1] + c[1] - z]), L = F.L, m = L / 2, w = 1.5, yi = A + 2.4;
    F.pan(0, L, 25, A, 0, C); for (const s of [.3, L - .3]) F.box(s - .32, s + .32, 0, .1, 25, A - .3, sc(C, 1.05)); F.corn(0, L, 0, .3, A - .35, A, R3); F.corn(0, L, 0, .18, 37.6, 37.85, R3); F.box(.62, L - .62, 0, .03, 38.2, A - .6, R);
    if (Math.abs(F.n[1]) > .8 && F.n[1] < 0 || F.n[0] < -.8) { F.estr(tondo(m, 39.45, .92, .92, 18), .02, .1, sc(C, 1.1)); F.poli(tondo(m, 39.45, .78, .78, 18), .11, l(0xeef0ec)); for (let i = 0; i < 12; i++) { const e = i / 6 * PI; F.poli(tondo(m + Math.sin(e) * .63, 39.45 + Math.cos(e) * .63, .05, .05, 4), .12, V); } F.poli([[m - .04, 39.4], [m + .04, 39.4], [m + .02, 39.98], [m - .02, 39.98]], .125, l(0x2f4f78)); F.poli([[m, 39.41], [m + .42, 39.2], [m + .43, 39.27], [m, 39.49]], .125, l(0x2f4f78)); }
    // cella: l'arco passa da parte a parte, dentro si vede la campana
    const T = .45, N = 8, X = (i) => m - Math.cos(PI * i / N) * w / 2, H = (i) => yi + Math.sin(PI * i / N) * w / 2; for (const t of [0, -T]) { F.pan(0, m - w / 2, A, B - .5, t, C); F.pan(m + w / 2, L, A, B - .5, t, C); for (let i = 0; i < N; i++) S.quad(F.P(X(i), t, H(i)), F.P(X(i + 1), t, H(i + 1)), F.P(X(i + 1), t, B - .5), F.P(X(i), t, B - .5), C); }
    for (let i = 0; i < N; i++) S.quad(F.P(X(i), 0, H(i)), F.P(X(i + 1), 0, H(i + 1)), F.P(X(i + 1), -T, H(i + 1)), F.P(X(i), -T, H(i)), sc(C, .8)); for (const s of [m - w / 2, m + w / 2]) S.quad(F.P(s, 0, A), F.P(s, -T, A), F.P(s, -T, yi), F.P(s, 0, yi), sc(C, .85));
    F.box(m - w / 2, m + w / 2, -T, 0, A, A + .75, sc(C, 1.03), { d: 1 }); for (const s of [.36, L - .36]) F.box(s - .3, s + .3, 0, .12, A, B - .5, R); for (const s of [m - w / 2 - .12, m + w / 2 + .12]) F.box(s - .12, s + .12, 0, .1, yi - .12, yi + .04, R3, { s: 1 }); F.corn(0, L, 0, .42, B - .5, B, R3);
  }
  S.quad(...P.map((p) => [p[0], A + .02, p[1]]), sc(C, .5)); S.quad(...P.map((p) => [p[0], B - .02, p[1]]), R); tornio(S, x, z, [[.48, A + 2.0], [.42, A + 2.2], [.3, A + 2.7], [.12, A + 2.95]], 9, l(0x6a5a34)); S.post(x, z, .05, A + 2.9, B - .4, V);
  const r0 = 1.72; tornio(S, x, z, [[r0, B - .1], [r0, B + .55], [r0 + .16, B + .6], [r0 + .16, B + .75]], 8, C, sc(C, .96)); S.trama(TR.consumato); { const g = []; for (let i = 0; i < 6; i++) { const e = (i + 1) / 6 * PI / 2, a = i / 6 * PI / 2; g.push([(r0 + .12) * Math.cos(a), B + .75 + 2.1 * Math.sin(a) + .05], [(r0 + .12) * Math.cos(e) + .09, B + .75 + 2.1 * Math.sin(e) - .05]); } g.push([0, B + 2.95]); tornio(S, x, z, g, 12, AR, sc(AR, .94)); } S.trama(0);
  tornio(S, x, z, [[.3, B + 2.8], [.24, B + 3.2], [.36, B + 3.28], [.1, B + 3.55], [.17, B + 3.75], [0, B + 3.95]], 8, l(0x8f8a80)); croce(S, x, z, B + 3.9, 1.3, 1, 0, l(0x4a4846));
}
// navata laterale di ponente, a una falda, e corpo basso verso le arcate
function navatella(b, S) {
  const l = S.lin, C = l(0xe6cfb6), C2 = l(0xe8cba8), Z = l(0xcbbdac), AR = l(ARD), r = b.r, P = (q) => [r[q * 2], r[q * 2 + 1]], B = 24.6, I = 32.0, O = 30.75, h = 30.2, H = 31.45; S.trama(TR.consumato);
  muro(S, P(0), P(1), B, I, O, C); muro(S, P(1), P(2), B, O, O, C); muro(S, P(2), [-94.8, -1761.57], h, O, O, C); muro(S, P(6), P(7), B, O, O, C); muro(S, P(7), P(8), B, O, I, C); muro(S, P(2), P(3), B, h, h, C2); muro(S, P(5), P(6), B, h, h, C2);
  const m = [-98.35, -1763.85], n = [-94.95, -1763.85]; muro(S, P(3), m, B, h, H, C2); muro(S, m, P(5), B, H, h, C2);
  falda(S, [-95.95, O, -1771.95], [-94.6, O, -1757.0], [-89.55, I + .08, -1757.4], [-91.35, I + .08, -1772.3], AR); falda(S, [-94.9, h, -1766.5], [-98.95, h, -1766.5], [-98.7, H + .1, -1763.85], [-94.9, H + .1, -1763.85], sc(AR, 1.05)); falda(S, [-98.4, h, -1761.2], [-94.6, h, -1761.2], [-94.9, H + .1, -1763.85], [-98.7, H + .1, -1763.85], AR); S.trama(0);
  for (const [a, c] of [[0, 1], [1, 2], [2, 3]]) { const F = asse(S, P(a), P(c), a === 1 ? [-110, -1769] : [-94, -1790]); F.box(0, F.L, 0, .05, B, 25.5, Z); } S.trama(TR.metallo); for (const [x, z, y] of [[-91.6, -1772.05, 31.9], [-95.55, -1771.75, 30.7], [-98.5, -1766.25, 30.1]]) S.post(x, z, .055, 25, y, l(0x6b4a3a)); S.trama(0);
}
// facciata dipinta sul piazzale (guarda a levante) e casa rosata in angolo col convento. Nel vero la facciata sta sul filo di dietro: la pianta la corregge PIAZZALE.spiana
const FA = [-77.63, -1762.34], FB = [-78.93, -1773.46];
function dipinta(b, S) {
  const l = S.lin, C = l(0xf6e2c6), R = l(ROSA), R3 = sc(R, 1.08), R2 = sc(R, .9), M = l(MARMO), V = l(SCURO), AR = l(ARD), Z = l(0xb5b2ab), F = asse(S, FA, FB, [-60, -1768]), L = F.L, m = L / 2, g = 24.62, Y = (h) => g + h, B = 23.6, H = 7.0, w = 2.42;
  // muro: campate laterali fino alla cornice, quella centrale col colmo curvo
  F.pan(0, L, B, Y(H), 0, C); const N = 12, X = (i, r) => m - Math.cos(PI * i / N) * r, U = (i, r) => Y(H) + Math.sin(PI * i / N) * r * .7;
  for (const t of [0, -.35]) for (let i = 0; i < N; i++) S.quad(F.P(X(i, w), t, Y(H)), F.P(X(i + 1, w), t, Y(H)), F.P(X(i + 1, w), t, U(i + 1, w)), F.P(X(i, w), t, U(i, w)), C);
  for (let i = 0; i < N; i++) { F.estr([[X(i, w), U(i, w)], [X(i + 1, w), U(i + 1, w)], [X(i + 1, w + .42), U(i + 1, w + .42)], [X(i, w + .42), U(i, w + .42)]], -.4, .22, R3, 1); F.estr([[X(i, w + .42), U(i, w + .42)], [X(i + 1, w + .42), U(i + 1, w + .42)], [X(i + 1, w + .5), U(i + 1, w + .5)], [X(i, w + .5), U(i, w + .5)]], -.45, .34, AR); }
  F.poli(tondo(m - w - .32, Y(H) + .5, .3, .3, 10), .12, R3); F.poli(tondo(m + w + .32, Y(H) + .5, .3, .3, 10), .12, R3);
  for (const s of [.33, 2.75, L - 2.75, L - .33]) { F.box(s - .4, s + .4, 0, .16, B, Y(.9), R3); F.box(s - .32, s + .32, 0, .1, Y(.9), Y(H - .4), R); F.box(s - .2, s + .2, .1, .12, Y(1.2), Y(H - .7), R3); F.box(s - .4, s + .4, 0, .18, Y(H - .4), Y(H), R3, { s: 1 }); }
  for (const [a, c] of [[-.1, 3.1], [L - 3.1, L + .1]]) { F.box(a, c, -.3, .28, Y(H), Y(H + .14), R, { s: 1 }); F.box(a - .1, c + .1, -.35, .42, Y(H + .14), Y(H + .24), AR, { s: 1 }); }
  // campate laterali: corsi segnati, medaglione, porta di marmo col fregio rosa
  for (const s of [1.54, L - 1.54]) {
    for (let h = 3.75; h < 6; h += .5) F.pan(s - .85, s + .85, Y(h), Y(h + .025), .015, R2); F.estr(tondo(s, Y(6.15), .4, .5, 14), 0, .06, R); F.poli(tondo(s, Y(6.15), .3, .39, 14), .07, l(0xe9d9c2)); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; F.poli(tondo(s + Math.sin(a) * .13, Y(6.15) + Math.cos(a) * .17, .06, .07, 6), .08, R2); }
    F.vano(s, 1.12, B, Y(2.5), .01, l(0x2a211d), M, 0, .16, .08); F.estr([[s - .85, Y(2.7)], [s + .85, Y(2.7)], [s + .8, Y(2.86)], [s + .45, Y(2.98)], [s + .2, Y(3.2)], [s, Y(3.28)], [s - .2, Y(3.2)], [s - .45, Y(2.98)], [s - .8, Y(2.86)]], 0, .1, R); F.estr(tondo(s, Y(3.3), .2, .26, 8), 0, .12, R3); F.pan(s - .5, s + .5, Y(2.76), Y(2.8), .11, R2);
  }
  // dipinto: sole a raggi, nuvole rosate in un ovale, figura col manto azzurro, angioletti ai piedi (macchie di colore)
  { const h = Y(7.5), O = l(0xe9d8a6), O2 = l(0xdcc48a); for (let i = 0; i < 12; i++) { const a = i / 6 * PI, r = i % 2 ? .4 : .62; F.poli([[m + Math.sin(a - .16) * .16, h + Math.cos(a - .16) * .16], [m + Math.sin(a) * r, h + Math.cos(a) * r], [m + Math.sin(a + .16) * .16, h + Math.cos(a + .16) * .16]], .012, O2); } F.poli(tondo(m, h, .2, .2, 10), .02, O); }
  const nu = [0xc39a87, 0xd3ab97, 0xb48673, 0xdcb9a5]; for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI; F.poli(tondo(m + Math.sin(a) * .74, Y(4.6) + Math.cos(a) * 1.5, .4, .38, 9), .012 + (i % 4) * .002, l(nu[i % 4])); } F.poli(tondo(m, Y(4.65), .82, 1.55, 16), .022, l(0xcfa48d)); for (let i = 0; i < 7; i++) F.poli(tondo(m + (caso(i + 2) - .5) * 1.1, Y(3.5 + caso(i + 9) * .5), .27, .22, 8), .026 + i * .001, l(nu[(i + 1) % 4]));
  { const O = (q, c, t) => F.poli(q.map(([x, y]) => [m + x, Y(y)]), .034 + t * .002, l(c)); O(tondo(-.05, 5.72, .3, .3, 12), 0xecd9ae, 0); O([[-.3, 4.0], [.12, 3.75], [.42, 3.95], [.3, 4.9], [.16, 5.4], [-.22, 5.4], [-.32, 4.9]], 0xa9695a, 1); O([[-.36, 5.35], [.0, 5.28], [.34, 5.0], [.46, 4.3], [.7, 3.72], [.4, 3.66], [.16, 4.1], [-.12, 4.72], [-.42, 4.95]], 0x5b9fd2, 2); O([[-.02, 5.05], [.24, 4.9], [.4, 4.2], [.52, 3.8], [.36, 3.95], [.12, 4.5]], 0x86bfe4, 3); O(tondo(-.05, 5.68, .13, .17, 9), 0xe3b595, 3); O([[-.2, 5.62], [-.18, 5.88], [-.02, 5.93], [.1, 5.84], [.12, 5.6], [.05, 5.76], [-.12, 5.77]], 0x7a4e36, 4); O(tondo(.26, 5.2, .12, .17, 8), 0xe0b090, 4); O(tondo(.28, 5.42, .08, .09, 7), 0xe6bd9c, 5);
    for (const [x, y] of [[-.55, 4.2], [-.6, 3.72], [.62, 4.62], [.2, 3.42], [-.18, 3.4]]) { O(tondo(x, y, .13, .17, 7), 0xdba98d, 1); O(tondo(x + .02, y + .23, .08, .08, 7), 0xe4b999, 2); } }
  // nicchia con la vasca, cornice rosa a punta, due fioriere
  F.arco(m, 1.5, Y(.55), Y(1.95), .02, l(0x3a332e), .16, R3, .14, 8); F.estr([[m - .45, Y(2.12)], [m + .45, Y(2.12)], [m + .14, Y(2.36)], [m, Y(2.62)], [m - .14, Y(2.36)]], 0, .12, R); F.box(m - 1.05, m + 1.05, 0, .42, Y(.36), Y(.55), M, { s: 1 }); F.box(m - .85, m + .85, 0, .3, B, Y(.36), sc(M, .9)); F.box(0, L, 0, .55, B, Y(.09), sc(Z, 1.02));
  for (const s of [m - 1.6, m + 1.6]) { const p = F.P(s, .5, 0); tornio(S, p[0], p[2], [[.24, g], [.33, g + .6], [.36, g + .6], [.36, g + .68], [.3, g + .68]], 8, l(0xc9c9c4)); S.pianta(5, p[0], p[2], g + .6, .42, .48, .42, s, 1.05); S.coll.push({ c: [p[0], p[2], .34], y0: g, y1: g + 1.2 }); }
  // dietro: falda d'ardesia fino alla navata, fianco verso la chiesa
  S.trama(TR.consumato); const y = Y(H) + .1; falda(S, [FA[0] - .3, y - .1, FA[1]], [FB[0] - .2, y - .1, FB[1] - .1], [-83.2, 32.15, -1773], [-82.3, 32.15, -1761.8], AR); muro(S, FB, [-83.16, -1772.9], B, Y(H), Y(H + .3), sc(C, .97)); S.trama(0); { const G = asse(S, FB, [-83.16, -1772.9], [-81, -1790]); G.box(0, G.L, 0, .04, B, Y(1.55), Z); F.box(L, L + .02, -.4, 0, B, Y(H), R); }
  casa(S, C, M, V, Z);
}
function casa(S, C, M, V, Z) {
  const l = S.lin, CA = l(0xf2dabd), TE = l(0xb0705a), VE = l(0x2f6a5a), GR = l(0xcfcac0), g = 24.6, Y = (h) => g + h, E = 31.65, A = [-73.43, -1757.24], D = [-73.79, -1761.75], K = [-77.63, -1762.2];
  muro(S, A, D, 23.6, E, E, CA); muro(S, D, K, 23.6, E, E, CA); muro(S, K, [-82.4, -1762.5], 31, E, E, CA); S.trama(TR.coppi);
  const a = [-72.8, E - .1, -1756.7], d = [-73.2, E - .1, -1762.35], w = [-82.3, E - .1, -1762.9], v = [-82, E - .1, -1756.1], c1 = [-76.2, E + 1.15, -1759.5], c2 = [-82.1, E + 1.15, -1759.4]; S.tri(a, d, c1, TE); S.quad(d, w, c2, c1, TE); S.quad(v, a, c1, c2, TE); S.trama(0); for (const [p, q] of [[a, d], [d, w]]) S.quad([p[0], p[1] - .16, p[2]], [q[0], q[1] - .16, q[2]], q, p, sc(TE, .8));
  const F = asse(S, A, D, [-60, -1760]), H = asse(S, D, K, [-76, -1780]); for (const [k, L] of [[F, F.L], [H, H.L]]) { k.box(0, L, 0, .04, 23.6, Y(1.35), Z); k.box(0, L, 0, .28, E - .42, E - .14, sc(CA, 1.04), { s: 1 }); }
  F.pan(.15, 1.0, 23.6, Y(2.6), .05, l(0x3a2a26)); F.box(.05, .15, 0, .1, 23.6, Y(2.7), M); F.box(1.0, 1.1, 0, .1, 23.6, Y(2.7), M); F.box(1.25, 2.35, 0, .05, Y(1.25), Y(2.35), l(0xb9cfe0)); F.pan(1.32, 2.28, Y(1.32), Y(2.28), .06, l(0xe7ecec));
  const grata = (k, s, y0, y1, r) => { k.vano(s, r, y0, y1, .01, V, M, 0, .08, .05); for (let i = 1; i < 6; i++) k.pan(s - r / 2 + r * i / 6 - .015, s - r / 2 + r * i / 6 + .015, y0, y1, .08, GR); for (const f of [.2, .5, .8]) k.pan(s - r / 2, s + r / 2, y0 + (y1 - y0) * f - .015, y0 + (y1 - y0) * f + .015, .085, GR); };
  grata(F, 3.0, Y(1.7), Y(3.4), .8); grata(H, 1.1, Y(1.7), Y(3.4), .8); F.arco(1.3, .95, Y(4.5), Y(6.0), .02, V, .14, sc(CA, 1.08), .06, 7); H.vano(1.7, 1.0, Y(4.1), Y(6.0), .02, VE, M, 0, .1, .05); H.box(.3, 3.5, 0, .75, Y(3.85), Y(4.0), M, { s: 1 }); H.balau(.35, 3.45, .62, Y(4.0), .85, M, .26); H.box(.3, .42, 0, .7, Y(4.0), Y(4.85), M); H.box(3.38, 3.5, 0, .7, Y(4.0), Y(4.85), M);
}

// ------------------------------------------------------------------ portico curvo: otto arcate e la testata; la prima campata, contro la chiesa, e' il passaggio della strada
const CURVA = [[-98.62, -1766.13], [-104.93, -1766.78], [-106.44, -1767.24], [-109.31, -1769.13], [-111.46, -1771.13], [-113.37, -1773.9], [-114.17, -1776.68], [-114.89, -1780.24], [-114.81, -1783.24], [-113.53, -1786.46]];
const YP = 25.5, NB = 8, PIL = (() => {   // spigoli dei piloni sul filo interno (c) e sul muro di fondo (d), a passo uguale
  const s = [0]; for (let i = 1; i < CURVA.length; i++) s.push(s[i - 1] + Math.hypot(CURVA[i][0] - CURVA[i - 1][0], CURVA[i][1] - CURVA[i - 1][1])); const T = s[s.length - 1], c = [], d = [];
  for (let k = 0; k <= NB; k++) { const q = T * k / NB; let i = 0; while (i < s.length - 2 && s[i + 1] < q) i++; const f = (q - s[i]) / (s[i + 1] - s[i]); c.push([CURVA[i][0] + (CURVA[i + 1][0] - CURVA[i][0]) * f, CURVA[i][1] + (CURVA[i + 1][1] - CURVA[i][1]) * f]); }
  for (let k = 0; k <= NB; k++) { const a = c[Math.max(0, k - 1)], b = c[Math.min(NB, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = k ? k === NB ? [-3.44, -1.55] : [(b[1] - a[1]) / L * 4.4, -(b[0] - a[0]) / L * 4.4] : [.55, 4.5]; d.push([c[k][0] + n[0], c[k][1] + n[1]]); }
  return { c, d };
})();
// muro con un arco a tutto sesto: piedritti grigi in basso, intonaco crema sopra
function arcata(F, w, y0, yi, y1, t0, t1, c, c2, m = F.L / 2) {
  const { S, P, L } = F, r = w / 2, N = 10, X = (i) => m - Math.cos(PI * i / N) * r, H = (i) => yi + Math.sin(PI * i / N) * r;
  for (const t of [t0, t1]) { for (const [a, b] of [[0, m - r], [m + r, L]]) { F.pan(a, b, y0, yi - .05, t, c2); F.pan(a, b, yi - .05, y1, t, c); } for (let i = 0; i < N; i++) S.quad(P(X(i), t, H(i)), P(X(i + 1), t, H(i + 1)), P(X(i + 1), t, y1), P(X(i), t, y1), c); }
  for (const s of [m - r, m + r]) { S.quad(P(s, t0, y0), P(s, t1, y0), P(s, t1, yi), P(s, t0, yi), sc(c, 1.05)); } for (let i = 0; i < N; i++) S.quad(P(X(i), t0, H(i)), P(X(i + 1), t0, H(i + 1)), P(X(i + 1), t1, H(i + 1)), P(X(i), t1, H(i)), sc(c, .92));
}
// cancello di ferro nero a bacchette, da s0 a s1
function cancello(F, s0, s1, y0, h, t, c, passo = .17) { const n = Math.max(2, Math.round((s1 - s0) / passo)); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; F.pan(s - .014, s + .014, y0 + .06, y0 + h + (i % 2 ? .08 : 0), t, c); } for (const f of [.08, .5, .96]) F.box(s0, s1, t - .02, t + .02, y0 + h * f - .025, y0 + h * f + .025, c, { d: 1 }); }
function portico(b, S) {
  const l = S.lin, C = l(0xeadbbd), G = l(0xa3a6a7), F1 = l(0x9a846c), F2 = l(0x6b655e), GR = l(0x938c82), TE = l(0xb27355), FE = l(0x222426), { c, d } = PIL, yi = YP + 2.3, y1 = YP + 4.9, W = 3.05, piazza = [-104, -1779], B = (p) => Math.min(YP, S.ground(p[0], p[1])) - .5;
  const sp = (p, q, k = .55) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / L * k, p[1] + (q[1] - p[1]) / L * k]; };
  for (let i = 0; i < NB; i++) {
    const F = asse(S, c[i], c[i + 1], piazza), y0 = Math.min(B(c[i]), B(c[i + 1])), R = asse(S, d[i], d[i + 1], piazza), Lr = R.L; arcata(F, Math.min(W, F.L - .6), y0, yi, y1, -.5, 0, C, G); S.trama(TR.consumato);
    if (i < 2) arcata(R, Math.min(W, Lr - .6), y0, yi, YP + 4.6, -.4, 0, F1, F2); else { R.pan(0, Lr, y0, yi, 0, F2); R.pan(0, Lr, yi, YP + 4.3, 0, F1); R.pan(0, Lr, YP - .5, YP + 4.75, -.4, GR); }
    S.quad([c[i][0], YP + 4.2, c[i][1]], [c[i + 1][0], YP + 4.2, c[i + 1][1]], [d[i + 1][0], YP + 4.2, d[i + 1][1]], [d[i][0], YP + 4.2, d[i][1]], sc(F1, .85));
    // copertina di tegole sul muro e tetto basso di coppi verso il fondo
    const a = F.P(-.05, .16, 0), e = F.P(F.L + .05, .16, 0), p = R.P(-.05, -.6, 0), q = R.P(Lr + .05, -.6, 0); S.trama(TR.coppi); S.quad([a[0], y1 + .16, a[2]], [e[0], y1 + .16, e[2]], [q[0], y1 - .1, q[2]], [p[0], y1 - .1, p[2]], TE); F.pan(-.05, F.L + .05, y1 - .04, y1 + .16, .16, sc(TE, .82)); S.quad(F.P(0, 0, y1 - .04), F.P(F.L, 0, y1 - .04), F.P(F.L, .16, y1 - .04), F.P(0, .16, y1 - .04), sc(TE, .6)); S.trama(0);
    for (const [s, k] of [[0, 1], [F.L, -1]]) { const u = (F.L - Math.min(W, F.L - .6)) / 2, Q = [[s, 0], [s + k * u, 0], [s + k * u, -.5], [s, -.5]].map((o) => { const z = F.P(o[0], o[1], 0); return [z[0], z[2]]; }); ingombro(S, Q, y0, y1); if (i < 2) { const v = (Lr - Math.min(W, Lr - .6)) / 2, s2 = k > 0 ? 0 : Lr, Q2 = [[s2, 0], [s2 + k * v, 0], [s2 + k * v, -.4], [s2, -.4]].map((o) => { const z = R.P(o[0], o[1], 0); return [z[0], z[2]]; }); ingombro(S, Q2, y0, y1); } }
    if (i === 4 || i === 7) { const m = i === 4 ? 0 : 0; F.estr(tondo(m, yi + .95, .2, .2, 9), 0, .06, l(0xbdb39d)); }
    if (i === 1) { S.trama(TR.metallo); const w = Math.min(W, Lr - .6) / 2, m = Lr / 2; cancello(R, m - w, m + w, YP + .05, 2.3, -.2, FE); S.trama(0); const A = R.P(m - w, -.2, 0), D = R.P(m + w, -.2, 0); seg(S, [A[0], A[2]], [D[0], D[2]], YP, 2.3, .08); }
    if (i === 0) { S.trama(TR.metallo); const w = Math.min(W, Lr - .6) / 2, m = Lr / 2; for (const k of [-1, 1]) { const o = R.P(m + k * w, -.42, 0), o2 = R.P(m + k * (w + .1), -1.9, 0), K = asse(S, [o[0], o[2]], [o2[0], o2[2]], [o[0] + 9, o[2]]); cancello(K, 0, K.L, S.ground(o[0], o[2]) + .05, 2.3, 0, FE); seg(S, [o[0], o[2]], [o2[0], o2[2]], S.ground(o[0], o[2]), 2.3, .06); } S.trama(0); }   // ante aperte verso il bosco: la strada passa
  }
  // pavimento sotto le arcate (non nel passaggio) e testata con l'arco
  S.trama(TR.asfalto); for (let i = 1; i < NB; i++) S.quad([c[i][0], YP + .05, c[i][1]], [c[i + 1][0], YP + .05, c[i + 1][1]], [d[i + 1][0], YP + .05, d[i + 1][1]], [d[i][0], YP + .05, d[i][1]], l(0x86827a));
  const T = asse(S, c[NB], d[NB], [-117, -1800]), y0 = Math.min(B(c[NB]), B(d[NB])), w = 2.45; arcata(T, w, y0, yi + .15, y1, -.55, 0, C, G); for (const s of [0, T.L]) S.quad(T.P(s, 0, y0), T.P(s, -.55, y0), T.P(s, -.55, y1), T.P(s, 0, y1), s ? GR : C); S.trama(TR.coppi); T.box(-.15, T.L + .2, -.6, .16, y1 - .04, y1 + .16, TE, { s: 1 }); S.trama(0);
  for (const [a, e] of [[0, (T.L - w) / 2], [(T.L + w) / 2, T.L]]) ingombro(S, [[a, 0], [e, 0], [e, -.55], [a, -.55]].map((o) => { const z = T.P(o[0], o[1], 0); return [z[0], z[2]]; }), y0, y1);
}
// correzioni prima di costruire il riquadro: il portico e' vuoto sotto (ingombro solo sul muro di fondo), la facciata dipinta sta 4 m piu' indietro della pianta
const PIAZZALE = {
  x: -76, z: -1768, vuoti: [[-104, -1778, 8], [-109, -1779, 5], [-102, -1769, 4], [-116.5, -1779, 4], [-113, -1770.5, 4], [-107, -1766, 4], [-75.5, -1766, 4.2], [-74.5, -1772, 3], [-81, -1775, 2.6], [-94.5, -1775, 3.4], [-88, -1778.5, 3], [-116, -1785.5, 3.4]],
  spiana(d) {
    if (d.rv) { const R = []; for (let i = 0; i + 8 < d.rv.length; i += 9) { const q = d.rv.slice(i, i + 9), x = (q[0] + q[3] + q[6]) / 3, z = (q[2] + q[5] + q[8]) / 3; if (!(q[1] > 24.9 && x > -126 && x < -93 && z > -1791 && z < -1754)) R.push(...q); } d.rv = R; }   // il rio passa interrato sotto la piazza
    const p = d.b && d.b.find((b) => b.id === '229033_5324'), f = d.b && d.b.find((b) => b.id === '229033_6186'); if (p) { const D = PIL.d.slice(2), c = [-104, -1779], E = D.map((q) => { const u = [q[0] - c[0], q[1] - c[1]], L = Math.hypot(...u); return [q[0] + u[0] / L * .4, q[1] + u[1] / L * .4]; }); p.r = [...D, ...E.reverse()].flat().map((v) => Math.round(v * 100) / 100); p.rv = []; p.ed = []; if (p.fa) delete p.fa.P; }
    if (f) { f.r = [...FB, -83.16, -1772.9, -81.96, -1756.57, -73.43, -1757.24, -73.79, -1761.75, ...FA]; f.rv = []; f.ed = []; }
  },
  fai(S) {   // selciato fra la facciata dipinta e il prato
    const P = [[FA, [-73.9, -1761.8]], [[-78.1, -1766.2], [-73.2, -1766.2]], [[-78.5, -1769.8], [-73.6, -1770.4]], [FB, [-75.2, -1774]]], c = S.lin(0x8f8b82); S.trama(TR.asfalto);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const q = (r, f) => { const a = P[r], x = a[0][0] + (a[1][0] - a[0][0]) * f, z = a[0][1] + (a[1][1] - a[0][1]) * f; return [x, S.ground(x, z) + .04, z]; }; S.quad(q(i, k / 3), q(i, (k + 1) / 3), q(i + 1, (k + 1) / 3), q(i + 1, k / 3), sc(c, .95 + caso(i * 3 + k) * .1)); } S.trama(0);
  },
};

// ------------------------------------------------------------------ ponti della via: soletta, cordolo chiaro di cemento, guard-rail a tre onde; dove serve il corrimano
const filo = (br) => {   // punti dell'impalcato con la normale verso destra
  const p = br.p, Q = []; for (let k = 0; k < p.length; k += 3) Q.push([p[k], p[k + 1], p[k + 2]]); const n = Q.map((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], x = b[0] - a[0], z = b[2] - a[2], L = Math.hypot(x, z) || 1; return [-z / L, x / L]; }); return { Q, V: (i, t, h) => [Q[i][0] + n[i][0] * t, Q[i][1] + h, Q[i][2] + n[i][1] * t], n: Q.length };
};
function fascia(S, G, t0, t1, a, b, c, o = {}) { const q = S.quad; for (let i = 0; i + 1 < G.n; i++) { const j = i + 1; q(G.V(i, t1, a), G.V(j, t1, a), G.V(j, t1, b), G.V(i, t1, b), c); q(G.V(i, t0, a), G.V(j, t0, a), G.V(j, t0, b), G.V(i, t0, b), c); if (!o.sotto) q(G.V(i, t0, b), G.V(j, t0, b), G.V(j, t1, b), G.V(i, t1, b), c); if (o.s) q(G.V(i, t0, a), G.V(j, t0, a), G.V(j, t1, a), G.V(i, t1, a), sc(c, .75)); } }
// nastro a onde: profilo [quanto sporge, altezza]; verso = da che parte sta la strada
function nastro(S, V, n, verso, onde, y0, c) { const pr = []; for (let k = 0; k < onde; k++) pr.push([0, y0 + k * .19], [.07, y0 + k * .19 + .05], [.07, y0 + k * .19 + .12]); pr.push([0, y0 + onde * .19 - .02]); const K = [.8, 1.12, .95]; for (let i = 0; i + 1 < n; i++) for (let k = 0; k + 1 < pr.length; k++) S.quad(V(i, verso * pr[k][0], pr[k][1]), V(i + 1, verso * pr[k][0], pr[k][1]), V(i + 1, verso * pr[k + 1][0], pr[k + 1][1]), V(i, verso * pr[k + 1][0], pr[k + 1][1]), sc(c, K[k % 3])); }
function ponte(S, id, o = {}) {
  const br = (S.d.br || []).find((b) => b.id === id); if (!br || !br.mano) return; const G = filo(br), hw = br.w / 2, l = S.lin, CEM = l(0x99948a), COR = l(0xc6b594), ZN = l(0x9aa1a4), PA = l(0x767c7f), n = G.n;
  S.trama(TR.consumato); fascia(S, G, -hw - .3, hw + .3, -.9, -.03, CEM, { s: 1 }); for (const t of [-hw + .9, -hw * .33, hw * .33, hw - .9]) fascia(S, G, t - .22, t + .22, -1.75, -.9, sc(CEM, .8), { sotto: 1, s: 1 }); for (const k of [-1, 1]) fascia(S, G, Math.min(k * (hw - .42), k * (hw + .32)), Math.max(k * (hw - .42), k * (hw + .32)), -.12, .16, COR);
  for (const e of [0, n - 1]) { const a = G.V(e, -hw - .3, -.9), b = G.V(e, hw + .3, -.9), u = Math.min(S.ground(a[0], a[2]), S.ground(b[0], b[2]), a[1]) - 1.5; S.quad([a[0], u, a[2]], [b[0], u, b[2]], b, a, sc(CEM, .9)); }   // spalle
  S.trama(TR.metallo); for (const k of [-1, 1]) {
    const t = k * (hw + .02), alto = o.alto === k || o.alto === 2, V = (i, q, y) => G.V(i, t + q, y); nastro(S, V, n, -k, 3, .36, ZN); if (alto) { fascia(S, { n, V: G.V }, t - .06, t + .06, 1.16, 1.26, sc(ZN, 1.05), { s: 1 }); }
    let acc = 0; for (let i = 0; i + 1 < n; i++) { const a = G.V(i, t + k * .1, 0), b = G.V(i + 1, t + k * .1, 0), L = Math.hypot(b[0] - a[0], b[2] - a[2]); for (let s = (1.9 - acc % 1.9) % 1.9; s < L; s += 1.9) { const f = s / L, x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, y = a[1] + (b[1] - a[1]) * f; S.post(x, z, .055, y + .1, y + (alto ? 1.2 : .92), PA); } acc += L; S.coll.push({ seg: [G.V(i, t, 0)[0], G.V(i, t, 0)[2], G.V(i + 1, t, 0)[0], G.V(i + 1, t, 0)[2]], y: Math.min(a[1], b[1]) - .3, h: 1.25, ya: a[1] + (alto ? 1.25 : .95), yb: b[1] + (alto ? 1.25 : .95), hw: .14 }); }
  }
  S.trama(0);
}
// le righe rilevate che passano sul ponte si posano sull'impalcato (campo dk), se no restano sul letto del torrente
const righeSu = (...id) => (d) => { for (const b of d.br || []) if (id.includes(b.id)) for (const L of [d.dec, d.su && d.su.dec, d.pv && d.pv.dec]) for (const e of L || []) { const p = e[5]; if (!p || e[6]) continue; giro: for (let i = 0; i + 3 < p.length; i += 2) { const m = Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / 3) || 1; for (let u = 0; u <= m; u++) { const x = p[i] + (p[i + 2] - p[i]) * u / m, z = p[i + 1] + (p[i + 3] - p[i + 1]) * u / m; for (let k = 0; k + 2 < b.p.length; k += 3) if (Math.hypot(b.p[k] - x, b.p[k + 2] - z) < 6) { e[6] = 1; break giro; } } } } };
// corrimano sopra il guard-rail della scarpata prima del ponte (il nastro basso lo mette la via), e la terza onda
function corrimano(S) { const P = [[-316.05, -1964.19], [-311.32, -1961.69], [-306.8, -1959.55], [-302.09, -1957.43], [-297.49, -1955.44], [-292.9, -1953.46], [-288.4, -1951.5]], c = S.lin(0x9aa1a4), k = S.lin(0x767c7f); S.trama(TR.metallo); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], ga = S.ground(...a), gb = S.ground(...b); S.prism(a[0], a[1], b[0], b[1], .06, ga + 1.16, ga + 1.26, gb + 1.16, gb + 1.26, c, sc(c, 1.1), true, true); S.prism(a[0], a[1], b[0], b[1], .055, ga + .72, ga + .9, gb + .72, gb + .9, sc(c, .9), c, true, true); for (const f of [.02, .35, .68]) { const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, g = S.ground(x, z); S.post(x, z, .05, g, g + 1.2, k); } } S.trama(0); }
// ponticello di servizio verso la valle: soletta di cemento, cordoli, ringhiera semplice
function ponticello(S) {
  const br = (S.d.br || []).find((b) => b.id === 312921570); if (!br || !br.mano) return; const G = filo(br), hw = br.w / 2, l = S.lin, CEM = l(0x9d978b), FE = l(0x6f777a), n = G.n; S.trama(TR.consumato); fascia(S, G, -hw - .3, hw + .3, -.7, -.03, CEM, { s: 1 }); for (const t of [-1.6, 1.6]) fascia(S, G, t - .25, t + .25, -1.4, -.7, sc(CEM, .8), { sotto: 1, s: 1 }); for (const k of [-1, 1]) fascia(S, G, Math.min(k * hw, k * (hw + .32)), Math.max(k * hw, k * (hw + .32)), -.1, .22, sc(CEM, 1.08));
  for (const e of [0, n - 1]) { const a = G.V(e, -hw - .3, -.7), b = G.V(e, hw + .3, -.7), u = Math.min(S.ground(a[0], a[2]), S.ground(b[0], b[2]), a[1]) - 1.5; S.quad([a[0], u, a[2]], [b[0], u, b[2]], b, a, sc(CEM, .9)); } S.trama(TR.metallo);
  for (const k of [-1, 1]) { const t = k * (hw + .16); for (const h of [.6, 1.0]) fascia(S, G, t - .025, t + .025, h, h + .05, FE, { s: 1 }); for (let i = 0; i + 1 < n; i++) { const a = G.V(i, t, 0), b = G.V(i + 1, t, 0); for (const f of [0, .5]) S.post(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f, .03, a[1] + .2, a[1] + 1.04, FE); seg(S, [a[0], a[2]], [b[0], b[2]], a[1], 1.05); } } S.trama(0);
}
// ponticello davanti alla chiesa: vialetto di cemento fra due staccionate di legno intrecciato, che all'imbocco si aprono a ventaglio
function staccionate(S) {
  const br = (S.d.br || []).find((b) => b.id === 561821884); if (!br || !br.mano) return; const G = filo(br), hw = br.w / 2, l = S.lin, CEM = l(0xa39d90), LE = l(0x6e543f), LE2 = l(0x59432f), n = G.n; S.trama(TR.consumato); fascia(S, G, -hw - .15, hw + .15, -.6, .02, CEM, { s: 1 }); S.trama(TR.legno);
  const steccato = (a, b, ya, yb) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i <= m; i++) { const f = i / m, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y = ya + (yb - ya) * f; S.post(x, z, .05, y - .4, y + 1.08, LE2); } for (let k = 0; k < 6; k++) S.prism(a[0], a[1], b[0], b[1], k % 2 ? .035 : .055, ya + .1 + k * .155, ya + .22 + k * .155, yb + .1 + k * .155, yb + .22 + k * .155, k % 2 ? LE : sc(LE, 1.14), LE, false, false); seg(S, a, b, Math.min(ya, yb), 1.05, .08); };
  for (const k of [-1, 1]) { for (let i = 0; i + 1 < n; i++) { const a = G.V(i, k * (hw + .05), 0), b = G.V(i + 1, k * (hw + .05), 0); steccato([a[0], a[2]], [b[0], b[2]], a[1], b[1]); } const a = G.V(0, k * (hw + .05), 0), e = k > 0 ? [-91.2, -1791.6] : [-99.4, -1794.5]; steccato([a[0], a[2]], e, a[1], S.ground(...e)); } S.trama(0);
}

// ------------------------------------------------------------------ roccia: parete mossa lungo una riga P (piede verso la strada), righe = [distanza verso monte, altezza]; monte = da che parte sale
function roccia(S, P, monte, righe, passo, tinte, seme, o = {}) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L[L.length - 1], n = Math.round(T / passo), G = []; const a = (s) => { let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++; const f = (s - L[i]) / (L[i + 1] - L[i]), u = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]], d = Math.hypot(...u); return [P[i][0] + u[0] * f, P[i][1] + u[1] * f, -u[1] / d * monte, u[0] / d * monte]; };
  for (let i = 0; i <= n; i++) { const p = a(T * i / n), fine = Math.min(1, Math.min(i, n - i) / 2 + .25), g0 = S.ground(p[0], p[1]); G.push(righe.map(([t, h, u], k) => { const r = (caso(seme + i * 3.1 + k * 17.7) - .5) * (o.mosso ?? .7), q = t + (k && k < righe.length - 1 ? r : 0), x = p[0] + p[2] * q, z = p[1] + p[3] * q, gg = S.ground(x, z); return [x, k === righe.length - 1 ? gg - .15 : Math.max(gg + (k ? .06 : -.4), g0 + h * (k ? fine : 1) + (k ? r * .85 : 0)), z]; })); }
  S.trama(TR.cemento); for (let i = 0; i < n; i++) for (let k = 0; k + 1 < righe.length; k++) { const c = S.lin(tinte[Math.floor(caso(seme + i * 7.3 + k * 3.9) * tinte.length)]); const o1 = sc(c, .95), o2 = sc(c, .88 + caso(i + k * 5.1) * .18); if ((i + k) % 2) { S.tri(G[i][k], G[i + 1][k], G[i + 1][k + 1], o1); S.tri(G[i][k], G[i + 1][k + 1], G[i][k + 1], o2); } else { S.tri(G[i][k], G[i + 1][k], G[i][k + 1], o1); S.tri(G[i + 1][k], G[i + 1][k + 1], G[i][k + 1], o2); } }
  // funi della rete paramassi: una in alto e una in basso, e ogni tanto una che scende
  S.trama(TR.metallo); const FE = S.lin(0x4c4a47), su = (p, h = .07) => [p[0] - (a(0)[2]) * h, p[1] + .05, p[2] - (a(0)[3]) * h], cavo = (p, q) => S.quad(su(p), su(q), [su(q)[0], su(q)[1] + .05, su(q)[2]], [su(p)[0], su(p)[1] + .05, su(p)[2]], FE); const alta = o.alta ?? righe.length - 3; for (let i = 0; i < n; i++) { cavo(G[i][1], G[i + 1][1]); cavo(G[i][alta], G[i + 1][alta]); if (i % 3 === 1) for (let k = 1; k < alta; k++) { const p = su(G[i][k]), q = su(G[i][k + 1]); S.quad(p, [p[0] + .05, p[1], p[2] + .05], [q[0] + .05, q[1], q[2] + .05], q, FE); } } S.trama(0);
  for (let i = 0; i < n; i++) if (caso(seme + i * 1.7) < (o.verde ?? .8)) { const k = alta + (i % 2), p = G[i][Math.min(k, righe.length - 2)]; S.pianta(i % 3 ? 15 : 5, p[0], p[2], p[1] - .3, .8 + caso(i) * .5, .55 + caso(i + 3) * .5, .8 + caso(i + 7) * .4, i, .8); }
  for (let i = 0; i < n; i++) seg(S, [G[i][1][0], G[i][1][2]], [G[i + 1][1][0], G[i + 1][1][2]], Math.min(G[i][0][1], G[i + 1][0][1]) + .4, 5, .25);
}
const ROCCIA_N = [[-256.4, -1935.4], [-249.9, -1932.2], [-243.4, -1928.6], [-237.4, -1924.6], [-231.5, -1920], [-226, -1915], [-221.4, -1909.7], [-217.1, -1903.4], [-213.8, -1897], [-210.5, -1889.9], [-207.4, -1882.7], [-204.4, -1875.3], [-201.4, -1867.9], [-198.4, -1860.5], [-195, -1852.8], [-191.8, -1846.6]];
const ROCCIA_S = [[-220.6, -717.2], [-221.32, -708.19], [-221.82, -703.89], [-222.14, -700.57], [-221.75, -695.35], [-221.45, -692.6], [-219.46, -690.68], [-218.44, -686.79], [-216.68, -680.47]];

// ------------------------------------------------------------------ passerella privata sul torrente: due travi di ferro arrugginito, tavole, cancello chiuso
function passerella(S) {
  const br = (S.d.br || []).find((b) => b.id === 1487105664); if (!br || !br.mano) return; const G = filo(br), hw = br.w / 2, n = G.n, l = S.lin, RU = l(0x7a4a33), RU2 = l(0x64402f), LE = l(0x7d7468); S.trama(TR.legno); fascia(S, G, -hw, hw, -.1, .02, LE); S.trama(TR.metallo);
  for (const k of [-1, 1]) {
    const t = k * (hw + .06); fascia(S, G, t - .08, t + .08, -.55, .05, RU, { s: 1 }); fascia(S, G, t - .035, t + .035, 1.0, 1.07, RU, { s: 1 });
    for (let i = 0; i + 1 < n; i++) { const a = G.V(i, t, 0), b = G.V(i + 1, t, 0), L = Math.hypot(b[0] - a[0], b[2] - a[2]), m = Math.max(1, Math.round(L / 2)), q = (f, h) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + h, a[2] + (b[2] - a[2]) * f]; for (let e = 0; e < m; e++) { const p = q(e / m, 0), u = (i + e) % 2 ? [1, .06] : [.06, 1]; S.post(p[0], p[2], .035, p[1], p[1] + 1.03, RU2); S.quad(q(e / m, u[0] - .03), q((e + 1) / m, u[1] - .03), q((e + 1) / m, u[1] + .03), q(e / m, u[0] + .03), RU); } seg(S, [a[0], a[2]], [b[0], b[2]], Math.min(a[1], b[1]), 1.1); }
  }
  S.trama(TR.consumato); for (const e of [1, n - 2]) { const c = G.V(e, 0, 0), g = S.ground(c[0], c[2]); if (c[1] - g > 1) { const a = G.V(e, -hw - .2, 0), b = G.V(e, hw + .2, 0); S.prism(a[0], a[2], b[0], b[2], .4, g - .6, c[1] - .55, g - .6, c[1] - .55, l(0x8f887a), l(0x8f887a), true, true); } }
  // cancello chiuso all'attacco verso la via
  const a = G.V(1, -hw - .1, 0), b = G.V(1, hw + .1, 0), F = asse(S, [a[0], a[2]], [b[0], b[2]], [a[0] - 9, a[2]]), y = a[1]; S.trama(TR.metallo); for (const s of [0, F.L]) F.box(s - .08, s + .08, -.08, .08, y - .5, y + 2.25, RU2, { d: 1 }); F.box(0, F.L, -.06, .06, y + 2.1, y + 2.22, RU, { s: 1, d: 1 }); cancello(F, .1, F.L - .1, y, 2.05, 0, RU, .2); S.trama(0); seg(S, [a[0], a[2]], [b[0], b[2]], y, 2.2, .1);
}
// il cancello generico (muro 15) della via lascia il posto a quello disegnato qui
const senzaCancello = (x, z) => (d) => { const f = (L) => L.filter((w) => !(w[0] === 15 && Math.hypot((w[2][0] + w[2][2]) / 2 - x, (w[2][1] + w[2][3]) / 2 - z) < 2.5)); if (d.wl) d.wl = f(d.wl); if (d.pv && d.pv.wl) d.pv.wl = f(d.pv.wl); };
// pensilina: vetri su tre lati, tetto curvo opalino, panca; palina gialla accanto. u = lungo la via, n = verso la strada
function pensilina(S, x, z, u, n) {
  const F = asse(S, [x - u[0] * 2, z - u[1] * 2], [x + u[0] * 2, z + u[1] * 2], [x + n[0] * 9, z + n[1] * 9]), l = S.lin, g = S.ground(x, z), Y = (h) => g + h, GR = l(0x5c6266), VT = l(0xaab8ba), OP = l(0xb8b3a6), L = F.L; S.trama(TR.metallo);
  for (const s of [.05, L - .05]) for (const t of [-.65, .55]) F.box(s - .04, s + .04, t - .04, t + .04, Y(-.2), Y(t < 0 ? 2.3 : 2.2), GR, { d: 1 }); for (const s of [L / 3, L * 2 / 3]) F.box(s - .03, s + .03, -.68, -.62, Y(0), Y(2.3), GR, { d: 1 });
  const q = [[-.85, 2.15], [-.6, 2.42], [-.1, 2.56], [.4, 2.5], [.8, 2.3]]; for (let i = 0; i < 4; i++) { const [a, b] = [q[i], q[i + 1]]; S.quad(F.P(-.1, a[0], Y(a[1])), F.P(L + .1, a[0], Y(a[1])), F.P(L + .1, b[0], Y(b[1])), F.P(-.1, b[0], Y(b[1])), OP); for (const s of [-.1, L + .1]) S.quad(F.P(s, a[0], Y(a[1])), F.P(s, b[0], Y(b[1])), F.P(s, b[0], Y(b[1] - .08)), F.P(s, a[0], Y(a[1] - .08)), GR); }
  for (const h of [.3, 1.2, 2.05]) F.box(0, L, -.67, -.63, Y(h), Y(h + .04), GR, { d: 1, s: 1 }); F.pan(0, L, Y(.34), Y(1.2), -.65, sc(VT, .8)); for (const s of [.05, L - .05]) { S.quad(F.P(s, -.62, Y(.34)), F.P(s, .1, Y(.34)), F.P(s, .1, Y(2.05)), F.P(s, -.62, Y(2.05)), sc(VT, .9)); F.box(s - .02, s + .02, -.62, .1, Y(.3), Y(.34), GR, { s: 1 }); } S.trama(TR.legno); F.box(.6, L - .6, -.5, -.15, Y(.42), Y(.47), l(0x8a7a66), { s: 1 }); S.trama(0); for (const s of [.9, L - .9]) F.box(s - .03, s + .03, -.45, -.2, Y(0), Y(.42), GR);
  { const p = F.P(L + 1.2, .5, 0), k = S.ground(p[0], p[2]), GI = l(0xe2ad12); S.post(p[0], p[2], .035, k, k + 3, GI); F.box(L + 1.0, L + 1.4, .47, .53, k + 2.5, k + 2.95, l(0x2f6fb5), { s: 1, d: 1 }); F.box(L + 1.02, L + 1.38, .56, .6, k + 1.1, k + 1.7, l(0xe9e6da), { d: 1 }); S.coll.push({ c: [p[0], p[2], .09] }); }
  const a = F.P(0, -.65, 0), b = F.P(L, -.65, 0); seg(S, [a[0], a[2]], [b[0], b[2]], g, 2.3); for (const s of [.05, L - .05]) { const c = F.P(s, -.6, 0), d = F.P(s, .1, 0); seg(S, [c[0], c[2]], [d[0], d[2]], g, 2.2, .06); }
}
// segnale delle strisce appeso a un braccio curvo sopra la corsia
function sbraccio(S, x, z, u) {
  const F = asse(S, [x, z], [x + u[0], z + u[1]], [x + u[1], z - u[0]]), g = S.ground(x, z), l = S.lin, GR = l(0x8d9599), P = [[0, 4.4], [.12, 4.95], [.5, 5.4], [1.1, 5.6], [5, 5.68]]; S.trama(TR.metallo); F.box(-.08, .08, -.08, .08, g - .3, g + 4.45, GR, { d: 1 });
  for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d * .06, ny = (b[0] - a[0]) / d * .06; F.estr([[a[0] - nx, g + a[1] - ny], [b[0] - nx, g + b[1] - ny], [b[0] + nx, g + b[1] + ny], [a[0] + nx, g + a[1] + ny]], -.06, .06, GR, 1); }
  S.trama(0); const m = 4.3, y = g + 4.55; for (const s of [m - .3, m + .3]) F.box(s - .015, s + .015, -.02, .02, y + .9, g + 5.66, GR, { d: 1 }); F.box(m - .5, m + .5, -.09, .09, y - .05, y + .95, l(0x2f4f70), { s: 1, d: 1 });
  for (const t of [-.1, .1]) { F.pan(m - .45, m + .45, y, y + .9, t, l(0x1f6fbf)); F.poli([[m - .36, y + .12], [m + .36, y + .12], [m, y + .78]], t * 1.05, l(0xf2f4f2)); F.poli([[m - .1, y + .2], [m - .03, y + .2], [m + .03, y + .42], [m + .12, y + .2], [m + .18, y + .2], [m + .05, y + .55], [m - .04, y + .55]], t * 1.1, l(0x1c2024)); F.poli(tondo(m + .01, y + .6, .045, .045, 6), t * 1.1, l(0x1c2024)); } S.coll.push({ c: [x, z, .14] });
}
// portale della villa: due pilastri salmone con lo zoccolo grigio, tettuccio di tegole, cancello di ferro; piu' in la' il cancelletto
function portale(S) {
  const F = asse(S, [-147.25, -1381.2], [-148.68, -1376.6], [-130, -1374]), l = S.lin, L = F.L, SA = l(0xe2b3a0), Z = l(0xaaa39a), TE = l(0xb27a68), FE = l(0x26282a), g = Math.max(S.ground(-147.4, -1381.1), S.ground(-148.7, -1376.8)), Y = (h) => g + h, y0 = g - .6;
  for (const s of [.3, L - .3]) { S.trama(TR.consumato); F.box(s - .33, s + .33, -.33, .33, y0, Y(.75), Z, { d: 1 }); F.box(s - .3, s + .3, -.3, .3, Y(.75), Y(2.6), SA, { d: 1 }); S.trama(0); F.box(s - .37, s + .37, -.37, .37, Y(2.6), Y(2.75), sc(Z, 1.15), { s: 1, d: 1 }); const p = F.P(s, 0, 0); S.coll.push({ c: [p[0], p[2], .36] }); }
  F.box(0, L, -.14, .14, Y(2.75), Y(2.95), l(0x6d4f3a), { s: 1, d: 1 }); S.trama(TR.coppi); const q = (s, t, h) => F.P(s, t, Y(h)), a = [q(-.35, .85, 2.88), q(L + .35, .85, 2.88), q(L + .35, -.85, 2.88), q(-.35, -.85, 2.88)], c = [q(.6, 0, 3.45), q(L - .6, 0, 3.45)]; S.quad(a[0], a[1], c[1], c[0], TE); S.quad(a[2], a[3], c[0], c[1], TE); S.tri(a[1], a[2], c[1], TE); S.tri(a[3], a[0], c[0], TE); S.trama(0); S.quad(...a, sc(l(0x8a6a50), .8)); for (let i = 0; i < 4; i++) { const p = a[i], e = a[(i + 1) % 4]; S.quad(p, e, [e[0], e[1] + .09, e[2]], [p[0], p[1] + .09, p[2]], sc(TE, .8)); }
  S.trama(TR.metallo); for (const [s, e] of [[.66, L / 2 - .03], [L / 2 + .03, L - .66]]) cancello(F, s, e, g, 2.2, -.05, FE, .15); { const a = F.P(0, 0, 0), b = F.P(L, 0, 0); seg(S, [a[0], a[2]], [b[0], b[2]], g, 2.3, .1); }
  const K = asse(S, [-152.16, -1364.4], [-152.44, -1363.5], [-140, -1360]), k = S.ground(-152.2, -1364), AZ = l(0x9fb4bb); K.box(-.06, 1.0, .16, .22, k + .05, k + .75, AZ); for (let i = 0; i <= 6; i++) K.box(i * .155 - .02, i * .155 + .02, .17, .21, k + .75, k + 2.05, AZ); K.box(-.06, 1.0, .16, .22, k + 2.05, k + 2.13, AZ, { s: 1 }); S.trama(0);
}
// traliccio della corrente: quattro montanti che si stringono, croci, tre mensole con gli isolatori
function traliccio(S, x, z, H) {
  const g = S.ground(x, z), c = S.lin(0x8b9094), c2 = S.lin(0x747a7e), a = .75, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], R = (h) => .85 - .55 * Math.min(1, h / (H - 3)), P = (i, h) => { const r = R(h), p = i === 0 || i === 3 ? -r : r, q = i < 2 ? -r : r; return [x + u[0] * p + v[0] * q, g + h, z + u[1] * p + v[1] * q]; };
  const asta = (p, q, w, k) => { S.quad([p[0] - w * u[0], p[1], p[2] - w * u[1]], [p[0] + w * u[0], p[1], p[2] + w * u[1]], [q[0] + w * u[0], q[1], q[2] + w * u[1]], [q[0] - w * u[0], q[1], q[2] - w * u[1]], k); S.quad([p[0] - w * v[0], p[1], p[2] - w * v[1]], [p[0] + w * v[0], p[1], p[2] + w * v[1]], [q[0] + w * v[0], q[1], q[2] + w * v[1]], [q[0] - w * v[0], q[1], q[2] - w * v[1]], k); }; S.trama(TR.metallo);
  const Q = [0]; while (Q[Q.length - 1] < H) Q.push(Math.min(H, Q[Q.length - 1] + 1.9 - Q[Q.length - 1] * .045)); for (let i = 0; i < 4; i++) { asta(P(i, -.3), P(i, H - 3), .055, c); asta(P(i, H - 3), P(i, H), .05, c); const j = (i + 1) % 4; for (let k = 0; k + 1 < Q.length; k++) { asta(P(k % 2 ? i : j, Q[k]), P(k % 2 ? j : i, Q[k + 1]), .028, c2); if (k % 2) asta(P(i, Q[k]), P(j, Q[k]), .025, c2); } }
  for (const [h, w] of [[12.7, 1.7], [H - 1.7, 1.45], [H - .2, 1.2]]) for (const k of [-1, 1]) { const e = [x + v[0] * k * w, g + h, z + v[1] * k * w]; asta([x + v[0] * k * .3, g + h, z + v[1] * k * .3], e, .04, c); asta([x + v[0] * k * .3, g + h + .5, z + v[1] * k * .3], e, .03, c2); S.post(e[0], e[2], .07, e[1] - .6, e[1], S.lin(0x6b4a3a)); }
  S.trama(0); const q = [0, 1, 2, 3].map((i) => { const p = P(i, 0); return [p[0], p[2]]; }); ingombro(S, q, g - 1, g + 4);
}
// distributore: tettoia bianca con la fascia, due colonne, un'isola con due colonnine, tabellone dei prezzi senza scritte, tre pennoni
function distributore(S) {
  const F = asse(S, [-181.4, -469.1], [-180.1, -463.7], [-170, -468]), l = S.lin, L = F.L, W = 6.9, BI = l(0xe4e5e2), VE = l(0x2f7f8a), GR = l(0x8f959a), SC = l(0x3a3f43), g = S.ground(-177.3, -467.2), Y = (h) => g + h; S.trama(TR.metallo);
  F.box(0, L, 0, W, Y(4.3), Y(4.95), BI, { s: 1, d: 1 }); F.box(-.03, L + .03, -.03, W + .03, Y(4.42), Y(4.62), VE, { d: 1 }); for (const s of [.9, L - .9]) for (const t of [2.2, 4.7]) F.box(s - .45, s + .45, t - .16, t + .16, Y(4.27), Y(4.3), l(0xf6f4e6), { s: 1 });
  S.trama(TR.cemento); F.box(.5, L - .5, W / 2 - .55, W / 2 + .55, g - .2, Y(.16), l(0xb3afa6)); S.trama(TR.metallo); for (const s of [.95, L - .95]) { F.box(s - .13, s + .13, W / 2 - .13, W / 2 + .13, g, Y(4.3), GR, { d: 1 }); const p = F.P(s, W / 2, 0); S.coll.push({ c: [p[0], p[2], .3] }); }
  for (const s of [1.95, L - 1.95]) { F.box(s - .42, s + .42, W / 2 - .28, W / 2 + .28, Y(.16), Y(1.75), BI, { d: 1 }); F.box(s - .44, s + .44, W / 2 - .3, W / 2 + .3, Y(1.45), Y(1.8), VE, { d: 1, s: 1 }); for (const t of [-.29, .29]) { F.pan(s - .28, s + .28, Y(1.05), Y(1.38), W / 2 + t, SC); for (const q of [-.2, .2]) F.box(s + q - .05, s + q + .05, W / 2 + Math.min(t, t * 1.35), W / 2 + Math.max(t, t * 1.35), Y(.7), Y(1.0), SC, { d: 1, s: 1 }); } const p = F.P(s, W / 2, 0); S.coll.push({ c: [p[0], p[2], .5] }); }
  { const x = -171.94, z = -460.03, k = S.ground(x, z), T = asse(S, [x - .2, z - .9], [x + .2, z + .9], [x + 9, z]); for (const s of [.25, T.L - .25]) T.box(s - .07, s + .07, -.07, .07, k - .3, k + 6.6, GR, { d: 1 }); T.box(0, T.L, -.14, .14, k + 4.2, k + 6.6, BI, { s: 1, d: 1 }); for (const t of [-.15, .15]) { T.pan(.1, T.L - .1, k + 5.7, k + 6.45, t, VE); for (let i = 0; i < 3; i++) T.pan(.2, T.L - .2, k + 4.35 + i * .43, k + 4.68 + i * .43, t, SC); } S.coll.push({ c: [x, z, .9] }); }
  for (const [x, z] of [[-188.3, -484], [-189.0, -478.5], [-189.8, -473]]) { const k = S.ground(x, z); tornio(S, x, z, [[.075, k - .2], [.045, k + 8.2], [.09, k + 8.25], [0, k + 8.4]], 6, l(0xd5d6d2)); S.coll.push({ c: [x, z, .1] }); } S.trama(0);
}
const POMPA = { x: -177.3, z: -467.2, spiana(d) { if (d.fu) d.fu = d.fu.filter((f) => Math.hypot(f[0] + 179.67, f[1] + 468.19) > 5); if (d.cn) d.cn = d.cn.filter((c) => Math.hypot(c[1][0] + 181.43, c[1][1] + 469.17) > 3); }, fai: distributore };
// ringhiera azzurra in cima al muraglione di pietra con l'edera (il muro, 4,5 m, lo mette la via)
function azzurra(S) { const P = [[-466.59, -2227.53], [-463.1, -2221.47], [-460.11, -2216.27], [-457.31, -2211.41], [-449.77, -2212.29]], c = S.lin(0x7fa9bd); S.trama(TR.metallo); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], ga = S.ground(...a) + 4.5, gb = S.ground(...b) + 4.5, n = 5; for (const h of [.1, .5, .95]) S.prism(a[0], a[1], b[0], b[1], .022, ga + h, ga + h + .045, gb + h, gb + h + .045, c, c, false, false); for (let k = 0; k < n; k++) { const f = k / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y = ga + (gb - ga) * f; S.post(x, z, .025, y - .05, y + 1, c); } } S.trama(0); }

// ------------------------------------------------------------------ palazzetto dipinto: rosso mattone, fasce e volute ocra, fascia bianca a figure sotto la gronda, balconi solo al centro
function palazzetto(b, S) {
  const l = S.lin, RO = l(0xba7a70), OC = l(0xd3ad7c), OC2 = l(0xbd9566), BI = l(0xded3bd), FI = l(0xb3a690), VE = l(0x35574f), VE2 = l(0x40665c), TE = l(0xad7268), FE = l(0x3b3d3f), V = l(SCURO), CE = l(0xb5aea2), r = b.r, n = r.length / 2, y0 = b.y0, E = y0 + 12.5;
  for (let q = 0; q < n; q++) { const k = S.lato(b, q), F = asse(S, k.a, k.b, [k.a[0] + k.n[0], k.a[1] + k.n[1]]); F.pan(0, F.L, y0 - .6, E, 0, RO); }
  // facciata sulla via: lati 5 e 6, una campata per finestra e quella dei balconi in mezzo
  const p = (q) => [r[(q % n) * 2], r[(q % n) * 2 + 1]], k5 = S.lato(b, 5), k6 = S.lato(b, 6), A = p(5), M = p(6), B = p(7), fuori = [M[0] + (k5.n[0] + k6.n[0]) * 5, M[1] + (k5.n[1] + k6.n[1]) * 5]; const H = [3.5, 6.6, 9.8];   // piedi dei tre piani alti
  const F5 = asse(S, A, M, fuori), F6 = asse(S, M, B, fuori);
  for (const F of [F5, F6]) {
    const L = F.L; F.box(0, L, 0, .05, y0 + 3.0, y0 + 3.3, OC); F.box(0, L, 0, .07, y0 + 3.3, y0 + 3.45, OC2); F.box(0, L, 0, .05, y0 + 9.6, y0 + 9.95, OC); F.pan(0, L, y0 + 9.95, y0 + 11.35, .03, BI); F.box(0, L, 0, .05, y0 + 11.35, y0 + 12.1, OC); F.box(0, L, 0, .2, E - .4, E - .2, OC2, { s: 1 });
    for (let i = 0; i < Math.round(L / .5); i++) { const s = .28 + i * .5; F.poli(tondo(s, y0 + 10.4 + (i % 2) * .45, .17, .26, 7), .036, FI); F.poli(tondo(s + .12, y0 + 11.0 - (i % 2) * .45, .1, .1, 6), .038, i % 3 ? sc(FI, .85) : OC2); }
  }
  const voluta = (F, s, y, v) => { F.poli([[s - .78, y], [s - .5, y + v * .3], [s - .2, y + v * .42], [s + .2, y + v * .42], [s + .5, y + v * .3], [s + .78, y]].slice(0, 6), .05, OC); F.poli([[s - .42, y + v * .06], [s, y + v * .3], [s + .42, y + v * .06]], .06, OC2); for (const e of [-1, 1]) F.poli(tondo(s + e * .68, y + v * .05, .14, .14, 8), .07, OC); };
  const fin = (F, s, i) => { const y = y0 + H[i] + .85, h = i === 2 ? 1.45 : 1.5; F.box(s - .68, s + .68, 0, .06, y - .14, y + h + .14, OC); F.box(s - .74, s + .74, 0, .14, y - .2, y - .1, OC2, { s: 1 }); if (i === 1) { F.pan(s - .5, s + .5, y, y + h, .07, V); F.pan(s - .03, s + .03, y, y + h, .08, BI); for (const e of [-1, 1]) F.box(s + e * .76 - .25, s + e * .76 + .25, .05, .1, y - .02, y + h, VE); voluta(F, s, y + h + .2, 1); voluta(F, s, y - .3, -1); } else for (const e of [-1, 1]) F.box(s + e * .25 - .24, s + e * .25 + .24, .05, .1, y, y + h, e > 0 ? VE : VE2); };
  const L5 = F5.L, porta = (F, s, i) => { const y = y0 + H[i] + .12, h = 2.25; F.box(s - .7, s + .7, 0, .06, y, y + h + .15, OC); for (const e of [-1, 1]) F.box(s + e * .27 - .26, s + e * .27 + .26, .05, .1, y, y + h, e > 0 ? VE : VE2); };
  for (let i = 0; i < 3; i++) { fin(F5, 1.35, i); fin(F6, F6.L - 1.45, i); porta(F6, .75, i);
    // balcone: lastra di marmo, mensole, ringhiera nera; gira sullo spigolo appena piegato
    const y = y0 + H[i]; for (const [F, a, c] of [[F5, L5 - .75, L5], [F6, 0, 2.1]]) { F.box(a, c, 0, .85, y, y + .12, CE, { s: 1 }); for (const h of [.2, .55, 1.0]) F.box(a, c, .79, .82, y + h, y + h + .035, FE, { s: 1, d: 1 }); for (let s = a; s <= c + .01; s += .15) F.pan(s - .008, s + .008, y + .12, y + 1.02, .805, FE); } for (const [F, s] of [[F5, L5 - .75], [F6, 2.1]]) { const P = (t, h) => F.P(s, t, h); for (const h of [.2, .55, 1.0]) S.quad(P(0, y + h), P(.8, y + h), P(.8, y + h + .035), P(0, y + h + .035), FE); for (let t = .13; t < .8; t += .15) S.quad(P(t - .008, y + .12), P(t + .008, y + .12), P(t + .008, y + 1.02), P(t - .008, y + 1.02), FE); } }
  F5.pan(.7, 2.1, y0 - .3, y0 + 2.5, .04, l(0x4a4038)); F6.pan(.4, 1.4, y0 - .3, y0 + 2.4, .04, l(0x35302c)); F6.pan(F6.L - 2.1, F6.L - .9, y0 + .9, y0 + 2.3, .04, V); S.trama(TR.metallo); for (const [F, s] of [[F5, L5 - 1.0], [F6, 2.35]]) F.box(s - .05, s + .05, 0, .1, y0, E - .3, l(0x4a4440)); S.trama(TR.coppi);
  // tetto a due falde col colmo parallelo alla via: timpani ciechi sui fianchi
  const G = [A, M, B], prof = 8.6, V3 = (q, t, h) => [q[0] - (k5.n[0] + k6.n[0]) / 2 * t, h, q[1] - (k5.n[1] + k6.n[1]) / 2 * t], C = E + 2.5; 
  for (const [a, c] of [[A, M], [M, B]]) { S.quad(V3(a, -.5, E - .12), V3(c, -.5, E - .12), V3(c, prof / 2, C), V3(a, prof / 2, C), TE); S.quad(V3(a, prof + .4, E - .12), V3(c, prof + .4, E - .12), V3(c, prof / 2, C), V3(a, prof / 2, C), sc(TE, .94)); S.quad(V3(a, -.5, E - .26), V3(c, -.5, E - .26), V3(c, -.5, E - .12), V3(a, -.5, E - .12), sc(TE, .7)); } S.trama(0); for (const q of [G[0], G[2]]) S.tri(V3(q, 0, E - .05), V3(q, prof, E - .05), V3(q, prof / 2, C - .1), RO); S.trama(0);
}

export const PACE = {
  '229033_6185': { senza: 'tutto', stile: { c: CREMA, g: CREMA, rc: ARD }, fai: chiesa }, '229033_6183': { senza: 'tutto', stile: { c: 0xe9c9a8, g: 0xe9c9a8, rc: ARD }, fai: campanile },
  '229033_6184': { senza: 'tutto', stile: { c: 0xd3b195, g: 0xd3b195, rc: ARD }, fai: navatella }, '229033_6186': { senza: 'tutto', stile: { c: 0xf0d6b4, g: 0xf0d6b4, rc: ARD }, fai: dipinta },
  '229033_5324': { senza: 'tutto', stile: { c: 0xdbc9a7, g: 0xdbc9a7, rc: 0xb27355 }, fai: portico }, '229074_17395': { senza: 'tutto', stile: { c: 0xba7a70, g: 0xba7a70, rc: 0xa85e4e }, fai: palazzetto },
};
export const PACE_PUNTI = [
  PIAZZALE, POMPA,
  { x: -393.8, z: -2091.9, spiana: righeSu(299925606, 114406922), fai: (S) => ponte(S, 299925606) }, { x: -401, z: -2104, spiana: righeSu(299925606), fai() { } }, { x: -344, z: -2005, fai: (S) => ponte(S, 114406922) }, { x: -269.5, z: -1948, spiana: righeSu(114407000, 114406922), fai: (S) => { ponte(S, 114407000); corrimano(S); } },
  { x: 41.5, z: -1699, fai: ponticello }, { x: -93.5, z: -1797.5, vuoti: [[-93.5, -1797.5, 3]], fai: staccionate },
  { x: -217, z: -1903.4, vuoti: ROCCIA_N.map(([x, z]) => [x - 2, z + 2, 3.6]), fai: (S) => roccia(S, ROCCIA_N, 1, [[0, -.4], [.35, 1.1], [.8, 2.2], [1.3, 3.4], [2.1, 4.8], [4.2, 6.2], [8.5, 8.6], [12.5, 12]], 2.4, [0xa69d8c, 0xafa48f, 0x9d9484, 0xb3a68c, 0xa29b89, 0xaba395], 5, { mosso: .95, verde: .75, alta: 5 }) },
  { x: -221, z: -700, vuoti: [[-221, -714, 3], [-222, -707, 4], [-223, -699, 4], [-222, -691, 3.4], [-219, -684, 3]], fai: (S) => roccia(S, ROCCIA_S, 1, [[-.75, -.4], [-.68, .8], [-.6, 1.9], [-.5, 3.1], [-.3, 4.55], [.9, 5.2], [4.5, 5.0], [9, 5]], 1.8, [0xa5a29b, 0x9a968f, 0xb0aba1, 0x9d968c, 0xa8a29a], 9, { mosso: .34, verde: .6, alta: 4 }) },
  { x: -92, z: -959.5, spiana: senzaCancello(-105.6, -959.4), fai: passerella },
  { x: -129.5, z: -982, vuoti: [[-129.5, -982, 3.2], [-127.69, -991.95, 1.2]], fai: (S, x, z) => pensilina(S, x, z, [.208, .978], [.978, -.208]) },
  { x: -188, z: -545, vuoti: [[-188, -545, 3.2]], fai: (S, x, z) => pensilina(S, x, z, [.206, .979], [.979, -.206]) },
  { x: -190.5, z: -550.6, vuoti: [[-190.5, -550.6, 1.2], [-180.12, -548.82, .8]], fai: (S, x, z) => sbraccio(S, x, z, [.979, -.206]) },
  { x: -148, z: -1379, vuoti: [[-148, -1379, 2.6]], spiana: senzaCancello(-148, -1378.9), fai: portale }, { x: -161.9, z: -1033.6, vuoti: [[-161.9, -1033.6, 3.4]], spiana(d) { if (d.ft) d.ft = d.ft.filter((f) => !(f[0] === 'P' && Math.hypot(f[1] + 161.9, f[2] + 1033.65) < 1)); }, fai: (S, x, z) => traliccio(S, x, z, 17.5) }, { x: -461, z: -2218, fai: azzurra },
];
