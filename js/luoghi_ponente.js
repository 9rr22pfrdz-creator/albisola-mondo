// Luoghi di Albisola Capo disegnati a mano dai video (gt85), parte di ponente e pezzi sparsi: la spalla di pietra del viadotto della ferrovia sopra via Casarino col parapetto
// ad archetti di mattoni, il canneto lungo il muro del Sansobbia, la torre dell'acqua, il lampione a bracci della rotonda di via De Rege, le palme di via al Mare.
import { asse } from './luoghi_centro.js?v=gt100';
import { TR } from './trame.js?v=gt100';

const PI = Math.PI, sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k], caso = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
// spalla fra la strada e il torrente: blocco di pietra sotto i binari, da s0 a s1 lungo la ferrovia, coi due parapetti ad archetti
function spalla(S) {
  const F = asse(S, [-497, 413.1], [-641, 448.4], [-490, 440]), l = S.lin, P = l(0xa08a72), P2 = l(0xb49c80), M = l(0x9c5f45), M2 = l(0x8a523c), s0 = 11.2, s1 = 32.4, t0 = -4.6, t1 = 4.6, Y = 12.1;
  const q = (s, t) => F.P(s, t, 0), y0 = Math.min(...[[s0, t0], [s0, t1], [s1, t0], [s1, t1]].map(([s, t]) => { const p = q(s, t); return S.ground(p[0], p[2]); })) - .8;
  S.trama(TR.incerta); for (const t of [t0, t1 - .35]) F.box(s0, s1, t, t + .35, y0, Y - .1, P, { d: 1 }); F.box(s0, s0 + .4, t0, t1, y0, 10.2, P); F.box(s1 - .4, s1, t0, t1, y0, 10.2, P); for (const t of [t0 - .12, t1]) F.box(s0 - .1, s1 + .1, t, t + .12, Y - .5, Y - .1, P2, { d: 1, s: 1 });
  // parapetti: archi ribassati di mattoni, luce 1,9, su piedritti bassi; da un arco all'altro si vede il cielo
  const passo = 2.35, n = Math.floor((s1 - s0) / passo), N = 7;
  for (const t of [t0 - .02, t1 - .3]) for (let i = 0; i < n; i++) {
    const m = s0 + passo * (i + .5), r = .93, g = .26, A = (k, R) => { const a = PI * (1 - k / N); return [m + Math.cos(a) * R, Y + .12 + Math.sin(a) * R * .92]; };
    S.trama(TR.mattoni); for (let k = 0; k < N; k++) { const a = A(k, r), b = A(k + 1, r), c = A(k + 1, r + g), d = A(k, r + g), col = k % 2 ? M : M2; for (const u of [t, t + .32]) S.quad(F.P(a[0], u, a[1]), F.P(b[0], u, b[1]), F.P(c[0], u, c[1]), F.P(d[0], u, d[1]), col); S.quad(F.P(d[0], t, d[1]), F.P(c[0], t, c[1]), F.P(c[0], t + .32, c[1]), F.P(d[0], t + .32, d[1]), col); S.quad(F.P(a[0], t, a[1]), F.P(b[0], t, b[1]), F.P(b[0], t + .32, b[1]), F.P(a[0], t + .32, a[1]), sc(col, .7)); }
    S.trama(TR.incerta); F.box(m - passo / 2, m - r, t, t + .32, Y - .1, Y + .5, P2, { d: 1 }); F.box(m + r, m + passo / 2, t, t + .32, Y - .1, Y + .5, P2, { d: 1 });
  }
  // dall'altra parte della strada la spalla continua: bugne in vista sul fianco e muro d'ala
  S.trama(0); const A = [q(s0, t0), q(s1, t0), q(s1, t1), q(s0, t1)]; for (let i = 0; i < 4; i++) { const a = A[i], b = A[(i + 1) % 4]; S.coll.push({ seg: [a[0], a[2], b[0], b[2]], y: y0, h: 0, ya: Y, yb: Y, hw: .2 }); }
}
// canne: ciuffi di lame alte 3-4,6 m, più fitte contro il muro, fino a dove comincia l'acqua. (nx, nz) verso il torrente
function canneto(S, a, b, seme) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]], V = [S.lin(0x8d9a55), S.lin(0x74853f), S.lin(0xa9a468), S.lin(0x5f7436)], PE = S.lin(0xc9b98c);
  for (let i = 0; i * 1.5 < L; i++) for (const d of [1.3, 3.6]) {   // la massa verde: cespugli stretti e alti, chiari
    const s = Math.min(L, i * 1.5 + caso(seme + i + d) * 1.2), o = d + caso(seme + i * 2.3) * 1.2, x = a[0] + u[0] * s + n[0] * o, z = a[1] + u[1] * s + n[1] * o; S.pianta(15, x, z, Math.max(S.ground(x, z), .1) - .4, .55 + caso(i + seme) * .2, (d < 2 ? 1.05 : 1.25) + caso(i * 3.7 + seme) * .35, .55 + caso(i * 1.9) * .2, i * 1.7 + d, 1.25);
  }
  S.trama(TR.foglie);
  for (let i = 0; i < L * 3.2; i++) {   // steli sottili che spuntano, qualcuno col pennacchio chiaro
    const s = caso(seme + i) * L, d = .6 + caso(seme + i * 1.7) * 4.6, x = a[0] + u[0] * s + n[0] * d, z = a[1] + u[1] * s + n[1] * d, g = Math.max(S.ground(x, z), .1) + 1.2, H = 2.6 + caso(i * 3.1 + seme) * 1.5, c = V[Math.floor(caso(i * 5.3 + seme) * 4)];
    for (let k = 0; k < 2; k++) {
      const f = caso(i * 7.7 + k) * 2 * PI, w = .035, p = .15 + caso(i * 2.3 + k) * .35, wx = -Math.sin(f) * w, wz = Math.cos(f) * w, px = x + Math.cos(f) * p, pz = z + Math.sin(f) * p, e = i % 5 === k;
      S.tri([x - wx, g, z - wz], [x + wx, g, z + wz], [px, g + H, pz], c); if (e) S.quad([px, g + H * .84, pz], [px + wx * 2.6, g + H * .93, pz + wz * 2.6], [px + Math.cos(f) * .12, g + H * 1.08, pz + Math.sin(f) * .12], [px - wx * 2.6, g + H * .93, pz - wz * 2.6], PE);
    }
  }
  S.trama(0);
}
function giro(S, x, z, r0, y0, r1, y1, c, n = 16) { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, P = (r, t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; if (r1 < .001) S.tri(P(r0, b, y0), P(r0, a, y0), P(0, 0, y1), c); else S.quad(P(r0, b, y0), P(r0, a, y0), P(r1, a, y1), P(r1, b, y1), c); } }
// torre dell'acqua: fusto di cemento, vasca più larga in cima, scaletta alla marinara
function torre(S, x, z) {
  const y = S.ground(x, z), C = S.lin(0xb3aa9a), D = S.lin(0x9b9384); S.trama(TR.consumato); giro(S, x, z, 2.05, y - .5, 2.0, y + 15.5, C, 18); giro(S, x, z, 2.0, y + 15.5, 2.75, y + 16.6, D, 18); giro(S, x, z, 2.75, y + 16.6, 2.75, y + 20.4, C, 18); giro(S, x, z, 2.9, y + 20.4, 2.9, y + 20.7, D, 18); giro(S, x, z, 2.9, y + 20.7, 0, y + 21.3, D, 18); for (const h of [5, 10]) giro(S, x, z, 2.07, y + h, 2.07, y + h + .25, D, 18);
  S.trama(TR.metallo); const F = asse(S, [x - .25, z + 2.12], [x + .25, z + 2.12], [x, z + 9]), G = S.lin(0x5d6265); for (const s of [0, .46]) F.box(s, s + .04, 0, .04, y + 2.5, y + 16.4, G); for (let h = 2.7; h < 16.3; h += .45) F.pan(.02, .48, y + h, y + h + .035, .03, G); S.trama(0); S.coll.push({ c: [x, z, 2.1] });
}
// lampione alto con sei bracci corti
function bracci(S, x, z, h, n) {
  const y = S.ground(x, z), c = S.lin(0x50595c), W = S.lin(0xe9e6da); S.trama(TR.metallo); giro(S, x, z, .13, y, .09, y + h, c, 8);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, F = asse(S, [x, z], [x + Math.cos(a), z + Math.sin(a)], [x + Math.sin(a), z - Math.cos(a)]); F.box(0, 1.15, -.03, .03, y + h - .12, y + h - .05, c, { s: 1, d: 1 }); F.box(.95, 1.6, -.13, .13, y + h - .2, y + h - .06, c, { d: 1 }); S.trama(0); S.quad(F.P(1, -.1, y + h - .205), F.P(1.55, -.1, y + h - .205), F.P(1.55, .1, y + h - .205), F.P(1, .1, y + h - .205), W); S.trama(TR.metallo); }
  S.trama(0);
}
const palma = (S, x, z, h, k) => S.pianta(2, x, z, S.ground(x, z), .8, h / 9.6, .8, k, 1);
const RIVA = [[-319, 911.1], [-351.6, 836.2], [-365.6, 805.8], [-423.1, 679.7], [-452.6, 614.9], [-481.1, 552.5], [-506.9, 495.4], [-525.8, 426.7]];
const CANNE = RIVA.slice(1).flatMap((b, i) => { const a = RIVA[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 34)); return Array.from({ length: n }, (_, k) => { const P = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], p = P(k / n), q = P((k + 1) / n), m = P((k + .5) / n); return { x: m[0], z: m[1], fai: (S) => canneto(S, p, q, i * 31 + k * 7 + 3) }; }); });
export const PONENTE_PUNTI = [
  { x: -515, z: 417, vuoti: [[-512, 416.5, 5.5], [-522, 419, 5.5]], fai: spalla }, ...CANNE,
  { x: 279, z: 566, vuoti: [[279, 566, 3.2]], fai: torre }, { x: 319.5, z: 535.9, fai: (S, x, z) => bracci(S, x, z, 9.5, 4) },
  { x: 593, z: 787.5, fai: (S) => { for (let i = 0; i < 6; i++) palma(S, 586.5 + i * 2.7, 787.4 + (i % 2) * .6, 10.5 + caso(i + 4) * 3, i * 1.3); } },
];
