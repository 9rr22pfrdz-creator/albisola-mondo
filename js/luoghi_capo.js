// Luoghi simbolo di Albisola Capo (gt62, vedi js/luoghi.js): stazione, San Pietro e scavi romani, casa con le bifore, rotonda di piazza
// Dante, chiesa con la cupola verde, supermercato, cabina, sottopasso, lungomare, via Colombo. Piante e posti dal rilievo, misure e
// colori guardando dal vero; pannelli, ceramiche, statue e scritte sono originali e generici. Mattoni, pietre, coppi e vetri: js/trame.js.
// s = metri lungo il muro (da sinistra per chi lo guarda, dove si può), t = verso fuori, y = quota.
import * as THREE from 'three';
import { asse } from './luoghi_centro.js?v=gt61';
import { TR } from './trame.js?v=gt61';

const PI = Math.PI, sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const caso = (a, b = 0, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
// asse del lato q della pianta, da sinistra a destra per chi guarda da fuori
const lato = (S, b, q) => { const l = S.lato(b, q), f = [l.a[0] + l.n[0], l.a[1] + l.n[1]], d = l.u[0] * l.n[1] - l.u[1] * l.n[0] > 0; return d ? asse(S, l.a, l.b, f) : asse(S, l.b, l.a, f); };
const punti = (b) => Array.from({ length: b.r.length / 2 }, (_, i) => [b.r[i * 2], b.r[i * 2 + 1]]);
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
// pianta allargata di d metri (negativo: ristretta); d può essere un elenco, uno per lato
function allarga(p, d) {
  const n = p.length, k = area(p) > 0 ? 1 : -1, D = (i) => (Array.isArray(d) ? d[i] || 0 : d), l = p.map((a, i) => { const b = p[(i + 1) % n], x = b[0] - a[0], z = b[1] - a[1], L = Math.hypot(x, z) || 1; return { a, u: [x / L, z / L], n: [k * z / L, -k * x / L], d: D(i) }; });
  return p.map((q, i) => { const A = l[(i + n - 1) % n], B = l[i], c = A.u[0] * B.u[1] - A.u[1] * B.u[0], a = [q[0] + A.n[0] * A.d, q[1] + A.n[1] * A.d], b = [q[0] + B.n[0] * B.d, q[1] + B.n[1] * B.d]; if (Math.abs(c) < 0.05) return b; const s = ((b[0] - a[0]) * B.u[1] - (b[1] - a[1]) * B.u[0]) / c; return [a[0] + A.u[0] * s, a[1] + A.u[1] * s]; });
}
const piano = (S, p, y, c) => { for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.map((q) => new THREE.Vector2(q[0], q[1])), [])) { const v = (i) => [p[i][0], typeof y === 'function' ? y(p[i]) : y, p[i][1]]; S.tri(v(i), v(j), v(k), c); } };
const giro = (S, p, y0, y1, c, salta = []) => p.forEach((a, i) => { if (salta.includes(i)) return; const b = p[(i + 1) % p.length]; S.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c); });
// soletta (cornicione, tetto piano): bordo, sopra e sotto
const soletta = (S, p, y0, y1, c, cs = c) => { giro(S, p, y0, y1, c); piano(S, p, y1, cs); piano(S, p, y0, sc(c, 0.85)); };
function tornio(S, x, z, prof, n, c, c2) {
  const V = (i, [r, y]) => { const a = (i + 0.5) / n * PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) { const k = c2 && i % 2 ? c2 : c, p = prof[j], q = prof[j + 1]; if (q[0] < 0.02) S.tri(V(i, p), V(i + 1, p), [x, q[1], z], k); else if (p[0] < 0.02) S.tri(V(i, q), V(i + 1, q), [x, p[1], z], k); else S.quad(V(i, p), V(i + 1, p), V(i + 1, q), V(i, q), k); }
}
const urto = (S, F, s0, s1, t0, t1, y0, y1) => { const p = [F.P(s0, t0, 0), F.P(s1, t0, 0), F.P(s1, t1, 0), F.P(s0, t1, 0)], X = p.map((q) => q[0]), Z = p.map((q) => q[2]); S.coll.push({ r: p.flatMap((q) => [q[0], q[2]]), bb: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], y0, y1 }); };
const terra = (S, F, s, t) => { const p = F.P(s, t, 0); return S.ground(p[0], p[2]); };
const tondo = (s, y, rs, ry, n = 14) => Array.from({ length: n }, (_, i) => [s + Math.cos(i / n * 2 * PI) * rs, y + Math.sin(i / n * 2 * PI) * ry]);

// finestra: vetro che si accende la sera, telaio, davanzale, e secondo o: n ante, tr traversa (frazione), tap tapparella (quanto è
// scesa), per persiane (colore), aperte, inf inferriata, dav davanzale (colore), c telaio, g spessore cornice (colore cg)
function fin(F, s, w, y0, y1, t, o = {}) {
  const { S } = F, l = S.lin, c = l(o.c ?? 0xe8e6e0), h = y1 - y0, k = o.f ?? 0.07, e = t + 0.05;
  if (o.per && !o.aperte) { S.trama(TR.doghe); F.pan(s - w / 2, s + w / 2, y0, y1, t + 0.04, l(o.per)); S.trama(0); F.box(s - 0.02, s + 0.02, t, t + 0.06, y0, y1, sc(l(o.per), 0.6)); }
  else {
    const g = o.tap || 0; S.trama(TR.vetro + Math.min(0.97, caso(s, y0, F.P(s, 0, 0)[0]) * (o.buio ? 0.2 : 1) + (o.buio ? 0.78 : 0.02)));
    F.pan(s - w / 2, s + w / 2, y0, y1 - h * g, t + 0.03, l(o.v ?? 0x232c33)); S.trama(0);
    if (g) { S.trama(TR.doghe); F.pan(s - w / 2, s + w / 2, y1 - h * g, y1, t + 0.045, l(o.ct ?? 0xc9c5b6)); S.trama(0); }
    for (const q of [-1, 1]) F.pan(s + q * (w / 2 - k / 2) - k / 2, s + q * (w / 2 - k / 2) + k / 2, y0, y1, e, c); F.pan(s - w / 2, s + w / 2, y1 - k, y1, e, c); F.pan(s - w / 2, s + w / 2, y0, y0 + k, e, c);
    const n = o.n ?? 2; for (let i = 1; i < n; i++) F.pan(s - w / 2 + w * i / n - k * 0.6, s - w / 2 + w * i / n + k * 0.6, y0, y1, e + 0.005, c);
    if (o.tr) F.pan(s - w / 2, s + w / 2, y0 + h * o.tr - k * 0.6, y0 + h * o.tr + k * 0.6, e + 0.005, c);
    if (o.inf) for (let i = 1; i < 6; i++) F.box(s - w / 2 + w * i / 6 - 0.012, s - w / 2 + w * i / 6 + 0.012, t + 0.1, t + 0.125, y0, y1, l(0x2a2c2e));
    if (o.per) for (const q of [-1, 1]) { const a = s + q * (w / 2 + w * 0.25 + 0.03); S.trama(TR.doghe); F.box(a - w * 0.25, a + w * 0.25, t, t + 0.06, y0, y1, l(o.per)); S.trama(0); }
  }
  if (o.g) { const cg = l(o.cg ?? 0xe8e2d2), g = o.g; F.box(s - w / 2 - g, s - w / 2, t, t + 0.08, y0, y1 + g, cg); F.box(s + w / 2, s + w / 2 + g, t, t + 0.08, y0, y1 + g, cg); F.box(s - w / 2, s + w / 2, t, t + 0.08, y1, y1 + g, cg, { s: 1 }); }
  if (o.dav !== 0) F.box(s - w / 2 - 0.12, s + w / 2 + 0.12, t, t + 0.17, y0 - 0.08, y0, l(o.dav ?? 0xd6d0c2), { s: 1 });
}
// ringhiera a bacchette lungo un pezzo di muro, coi fianchi (da t0 a t1)
function ring(F, s0, s1, t0, t1, y, h, c, passo = 0.13) {
  const b = 0.012, f = (a, d) => { const n = Math.max(1, Math.round((d - a) / passo)); return Array.from({ length: n + 1 }, (_, i) => a + (d - a) * i / n); };
  for (const s of f(s0, s1)) F.pan(s - b, s + b, y + 0.07, y + h, t1, c); for (const q of [s0, s1]) if (t1 - t0 > 0.2) for (const t of f(t0, t1)) F.S.quad(F.P(q, t - b, y + 0.07), F.P(q, t + b, y + 0.07), F.P(q, t + b, y + h), F.P(q, t - b, y + h), c);
  for (const [a, d] of [[y + 0.05, y + 0.09], [y + h - 0.02, y + h + 0.03]]) { F.box(s0, s1, t1 - 0.025, t1 + 0.025, a, d, c, { s: 1, d: 1 }); if (t1 - t0 > 0.2) for (const q of [s0, s1]) F.box(q - 0.02, q + 0.02, t0, t1, a, d, c, { s: 1 }); }
}
// tenda da sole aperta: falda inclinata a righe e mantovana
function tenda(F, s0, s1, t, sp, y1, y0, c, c2) { const n = c2 ? Math.max(3, Math.round((s1 - s0) / 0.16)) : 1; for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, k = c2 && i % 2 ? c2 : c; F.S.quad(F.P(a, t, y1), F.P(b, t, y1), F.P(b, t + sp, y0), F.P(a, t + sp, y0), k); F.pan(a, b, y0 - 0.22, y0, t + sp, sc(k, 0.94)); } }
// scritte a stampatello geometrico, lettere piene in rilievo: solo parole neutre
const ABC = { S: '111100111001111', T: '111010010010010', A: '010101111101101', Z: '111001010100111', I: '1', O: '111101101101111', N: '1001110110111001', E: '111100110100111', B: '110101110101110', G: '111100101101111' };
function scritta(F, testo, s, t, y, h, c) { const p = h / 5; let x = s; for (const k of testo) { const m = ABC[k]; if (!m) { x += p * 2; continue; } const n = k === 'I' ? 1 : k === 'N' ? 4 : 3, R = k === 'I' ? 5 : m.length / n; for (let r = 0; r < 5; r++) for (let q = 0; q < n; q++) if (k === 'I' || m[Math.min(r, R - 1) * n + q] === '1') F.pan(x + q * p, x + (q + 1) * p, y + h - (r + 1) * p, y + h - r * p, t, c); x += (n + 1) * p; } return x; }

// ------------------------------------------------------------------ stazione: corpo dell'atrio col portico, ali in mattoni
const MATT = 0xb8623f, OCRA = 0xe3a436;
function atrio(b, S) {
  const { lin, trama } = S, M = lin(MATT), M2 = lin(0x93482c), G = lin(OCRA), W = lin(0xe9e6de), W2 = lin(0xcfccc3), V = lin(0x23272b), F = lato(S, b, 9), L = F.L, g = S.ground(...[0, 2].map((i) => F.P(L / 2, 1, 0)[i])), Y = (h) => g + h, p = punti(b), h1 = 9.35, RI = 1.1;
  // muri: fronte sopra il portico, giro sul retro e sulle ali
  trama(TR.mattoni); giro(S, p, g - 1, Y(h1), M, [0, 1, 2, 9]); F.pan(0, L, Y(4.7), Y(5.05), 0, M); F.pan(0, L, Y(8.95), Y(h1), 0, M);
  const N = 5, w = L / N; for (let i = 0; i <= N; i++) { const s = Math.min(L - 0.3, Math.max(0.3, i * w)); F.box(s - 0.3, s + 0.3, -RI, 0, g - 0.4, Y(4.2), M); F.box(s - 0.27, s + 0.27, -0.3, 0.02, Y(5.05), Y(8.95), M); }
  // portico: fondo, porte bianche a vetri, soffitto
  F.pan(0, L, g - 0.2, Y(4.2), -RI, sc(M, 0.75)); trama(0); S.quad(F.P(0, -RI, Y(4.15)), F.P(L, -RI, Y(4.15)), F.P(L, 0, Y(4.15)), F.P(0, 0, Y(4.15)), W2); S.quad(F.P(0, -RI, Y(0.05)), F.P(L, -RI, Y(0.05)), F.P(L, 0, Y(0.05)), F.P(0, 0, Y(0.05)), W2);
  for (let i = 0; i < N; i++) { const s = (i + 0.5) * w; fin(F, s, 2.9, Y(0.1), Y(2.65), 0.04 - RI, { n: i % 2 ? 3 : 4, tr: 0.36, c: 0xf0efea, dav: 0, f: 0.1 }); fin(F, s, 2.9, Y(2.8), Y(3.95), 0.04 - RI, { n: 3, c: 0x3a3d40, dav: 0, buio: 1 }); }
  // pensilina bianca, con la scritta
  F.box(-0.4, L + 0.05, -0.05, 1.5, Y(4.12), Y(4.72), W, { s: 1 }); F.box(-0.45, L + 0.05, 1.5, 1.56, Y(4.62), Y(4.76), W2, { s: 1 }); scritta(F, 'STAZIONE', L * 0.4, 1.53, Y(4.26), 0.34, lin(0x23406e));
  // primo piano: finestroni, balconcini gialli, tende
  for (let i = 0; i < N; i++) {
    const s = (i + 0.5) * w, a = w - 0.54;
    F.pan(s - a / 2, s + a / 2, Y(5.05), Y(8.95), -0.28, W2); fin(F, s, a, Y(5.1), Y(8.9), -0.25, { n: 4, tr: 0.7, c: 0xeeece6, dav: 0, f: 0.09 });
    F.box(s - a / 2 - 0.1, s + a / 2 + 0.1, -0.3, 0.42, Y(4.92), Y(5.12), G, { s: 1 }); ring(F, s - a / 2 - 0.05, s + a / 2 + 0.05, 0, 0.36, Y(5.12), 0.92, lin(0xb9b6ad), 0.14);
    if (i < 2) { F.pan(s - a / 2, s + a / 2, Y(7.7), Y(8.95), -0.1, lin(0x8d9094)); tenda(F, s - a / 2, s + a / 2, 0.02, 0.7, Y(8.9), Y(7.35), lin(0xd8d8d4), lin(0x6d7278)); }
  }
  // cornicione bianco e parapetto giallo
  F.box(-0.35, L + 0.3, -0.3, 1.0, Y(h1), Y(9.85), W, { s: 1 }); F.box(-0.3, L + 0.25, -0.35, 0.72, Y(9.85), Y(10.45), G); F.box(-0.35, L + 0.3, -0.4, 0.78, Y(10.45), Y(10.53), W2);
  giro(S, allarga(p, 0.03), Y(h1), Y(10.4), G, [0, 1, 2, 9]); piano(S, allarga(p, -0.05), Y(10.3), lin(0x8c8a84));
  // ala lunga verso il corso: finestra a nastro, porticine, finestrelle; testata e retro
  const A = lato(S, b, 6); for (let i = 0; i < 4; i++) fin(A, 1.7 + i * 3.27, 3.1, Y(7.75), Y(8.95), 0.02, { n: 3, c: 0xe2e0da, dav: 0xe6e3da });
  A.box(-0.2, A.L + 0.2, 0, 0.35, Y(9.35), Y(9.6), W, { s: 1 }); for (const s of [2.2, 6, 11.4]) fin(A, s, 1.2, Y(1.9), Y(2.8), 0.02, { n: 2, inf: 1, buio: 1 });
  A.pan(8.2, 9.3, g - 0.2, Y(2.25), 0.03, lin(0xe4e2dc)); A.pan(8.15, 8.2, g - 0.2, Y(2.3), 0.05, W2);
  for (const q of [4, 5, 7]) { const f = lato(S, b, q); f.box(0, f.L, 0, 0.3, Y(9.35), Y(9.6), W, { s: 1 }); if (f.L > 4) for (const y of [1.2, 5.6]) fin(f, f.L / 2, 1.5, Y(y), Y(y + 1.7), 0.02, { n: 2, tap: 0.3 }); }
  const R = lato(S, b, 3); for (let i = 0; i < 9; i++) for (const y of [7.1]) fin(R, 1.9 + i * 3.45, 1.8, Y(y), Y(y + 1.5), 0.02, { n: 2, tap: caso(i, y) > 0.6 ? 0.5 : 0 }); R.box(0, R.L, 0, 0.3, Y(9.35), Y(9.6), W, { s: 1 });
}
function torre(b, S) {
  const { lin, trama } = S, M = lin(MATT), G = lin(OCRA), W = lin(0xe9e6de), F = lato(S, b, 2), L = F.L, g = S.ground(...[0, 2].map((i) => F.P(L / 2, 1, 0)[i])), Y = (h) => g + h, p = punti(b), H = 10.6, zt = 3.9;
  // mattoni: torre-parete a tutta altezza e corpo di destra sopra i negozi
  trama(TR.mattoni); giro(S, p, Y(H - 0.1), Y(H), M, []); giro(S, p, g - 1, Y(H), M, [1, 2]); F.pan(zt, L, Y(3.95), Y(H), 0.03, M); F.box(-0.1, zt, -0.3, 0.95, g - 0.5, Y(H), M);
  trama(0); F.box(-0.12, zt + 0.03, -0.3, 0.99, Y(H), Y(H + 0.1), lin(0xb9b3a6)); F.box(zt, L + 0.1, -0.1, 0.14, Y(H), Y(H + 0.1), W); urto(S, F, -0.1, zt, 0, 0.95, g - 1, Y(H));
  // riquadro bianco con l'orologio e pannello di ceramica: disegno astratto a onde e sassi, originale
  const m = zt / 2, tt = 0.95; F.box(m - 0.62, m + 0.62, tt, tt + 0.16, Y(8.55), Y(9.8), W, { s: 1 }); const yo = Y(9.18); F.poli(tondo(m, yo, 0.5, 0.5, 20), tt + 0.18, lin(0x2a3036)); F.poli(tondo(m, yo, 0.44, 0.44, 20), tt + 0.19, lin(0xf4f2ec)); F.pan(m - 0.025, m + 0.025, yo - 0.05, yo + 0.36, tt + 0.21, lin(0x22262a)); F.poli([[m - 0.03, yo + 0.03], [m + 0.03, yo - 0.03], [m + 0.27, yo - 0.16]], tt + 0.21, lin(0x22262a));
  const x0 = m - 1.3, x1 = m + 1.3, y0 = Y(3.95), y1 = Y(7.85), q = []; const C = [0x20455c, 0x2f6b78, 0x3f7f63, 0x1c3348, 0x4f8d8a, 0x27564b].map(lin), K = [0xe7c79a, 0xd59f6c, 0xefdcbc, 0xc27f4e].map(lin);
  const bo = (i, n, d) => 0.13 * (caso(i, n, d) - 0.5); for (let i = 0; i <= 5; i++) q.push([x0 + (x1 - x0) * i / 5, y0 + bo(i, 1, 1)]); for (let i = 1; i <= 7; i++) q.push([x1 + bo(i, 2, 2), y0 + (y1 - y0) * i / 7]); for (let i = 4; i >= 0; i--) q.push([x0 + (x1 - x0) * i / 5, y1 + bo(i, 3, 3)]); for (let i = 6; i > 0; i--) q.push([x0 + bo(i, 4, 4), y0 + (y1 - y0) * i / 7]);
  { const c = [m, (y0 + y1) / 2]; for (let i = 0; i < q.length; i++) { const e = q[i], f = q[(i + 1) % q.length]; S.tri(F.P(c[0], tt + 0.1, c[1]), F.P(e[0], tt + 0.1, e[1]), F.P(f[0], tt + 0.1, f[1]), C[3]); S.quad(F.P(e[0], tt, e[1]), F.P(f[0], tt, f[1]), F.P(f[0], tt + 0.1, f[1]), F.P(e[0], tt + 0.1, e[1]), C[0]); } }
  // onde: fasce sinuose verdi e azzurre; sassi chiari come dune, senza figure
  const onda = (k, u) => y0 + 0.12 + (y1 - y0 - 0.34) * k / 9 + 0.2 * Math.sin(u * 5 + k * 1.3) * Math.sin(k * 0.8 + 1); for (let k = 0; k < 9; k++) for (let i = 0; i < 9; i++) { const u0 = i / 9, u1 = (i + 1) / 9, X = (u) => x0 + 0.12 + (x1 - x0 - 0.24) * u; S.quad(F.P(X(u0), tt + 0.115, onda(k, u0)), F.P(X(u1), tt + 0.115, onda(k, u1)), F.P(X(u1), tt + 0.115 + 0.02 * (k % 2), onda(k + 0.86, u1)), F.P(X(u0), tt + 0.115 + 0.02 * (k % 2), onda(k + 0.86, u0)), sc(C[(k * 2 + i) % 6], 0.8 + 0.5 * caso(k, i))); }
  [[-0.7, 5.0, 0.34, 0.62, 0.5], [0.15, 4.75, 0.3, 0.5, -0.4], [0.75, 5.3, 0.27, 0.8, 0.25], [-0.45, 6.45, 0.3, 0.72, -0.6], [0.4, 6.6, 0.28, 0.85, 0.35], [-0.85, 7.3, 0.2, 0.33, 0.2], [0.85, 7.2, 0.18, 0.36, -0.3]].forEach(([s, y, a, h, r], i) => { const e = tondo(0, 0, a, h, 9).map(([u, v], j) => { const z = 0.82 + 0.36 * caso(i, j, 5); return [m + s + (u * Math.cos(r) - v * Math.sin(r)) * z, Y(y) + (u * Math.sin(r) + v * Math.cos(r)) * z]; }); F.estr(e, tt + 0.1, tt + 0.2, K[i % 4]); F.poli(e.map(([u, v]) => [m + s + (u - m - s) * 0.5 - 0.04, Y(y) + (v - Y(y)) * 0.5 + 0.06]), tt + 0.215, K[(i + 2) % 4]); });
  // finestre del primo piano e tende chiare sopra i negozi
  fin(F, zt + 1.55, 1.5, Y(6.95), Y(8.2), 0.05, { n: 2, tap: 1 }); fin(F, zt + 5, 1.5, Y(6.95), Y(8.2), 0.05, { n: 3, inf: 1 }); const cr = lin(0xe6dcc0); tenda(F, zt + 0.35, zt + 3.35, 0.05, 1.25, Y(3.85), Y(3.0), cr); tenda(F, zt + 3.75, L - 0.15, 0.05, 1.25, Y(3.85), Y(3.0), cr); F.box(zt, L, 0, 0.12, Y(3.86), Y(4.0), lin(0xd9d3c4), { s: 1 });
  // attico giallo arretrato, tetto scuro basso e comignoli
  const a = allarga(p, [0, -1.1, -1.1, 0, 0, 0]), B = { r: a.flat() }, h0 = H, h9 = 13.75; giro(S, a, Y(h0), Y(h9), G); piano(S, p, Y(H - 0.02), lin(0x8c8a84)); soletta(S, allarga(a, 0.4), Y(h9), Y(h9 + 0.16), W, lin(0x3b3a3a));
  const co = allarga(a, 0.45), k2 = allarga(a, -2.2); co.forEach((e, i) => { const j = (i + 1) % co.length; S.quad([e[0], Y(h9 + 0.17), e[1]], [co[j][0], Y(h9 + 0.17), co[j][1]], [k2[j][0], Y(h9 + 0.75), k2[j][1]], [k2[i][0], Y(h9 + 0.75), k2[i][1]], lin(0x453f3c)); }); piano(S, k2, Y(h9 + 0.75), lin(0x453f3c));
  const D = lato(S, B, 2), E = lato(S, B, 1), Q = lato(S, B, 5); const at = (f, s, k) => fin(f, s, 1.55, Y(h0 + 1.1), Y(h0 + 2.75), 0.02, { n: 2, tap: k, dav: 0xe2ddd0 }); at(D, 2.4, 1); at(D, 7.4, 0.8); at(E, 2, 0.75); at(E, 6, 1); for (let i = 0; i < 5; i++) at(Q, 2 + i * 3.9, caso(i, 7)); for (const q of [0, 3]) at(lato(S, B, q), 3, 0.5);
  for (let i = 0; i < 5; i++) for (const y of [5.6, 8]) fin(lato(S, b, 5), 2 + i * 3.9, 1.5, Y(y), Y(y + 1.6), 0.02, { n: 2, tap: caso(i, y) > 0.5 ? 0.4 : 0 });
  for (const s of [2.5, 7, 12]) { const c = Q.P(s, -5, 0), f = asse(S, [c[0], c[2]], [c[0] + 1, c[2]], [c[0], c[2] + 1]); trama(TR.mattoni); f.box(-0.3, 0.3, -0.25, 0.25, Y(h9 + 0.6), Y(h9 + 1.5), M, { d: 1 }); trama(0); f.box(-0.38, 0.38, -0.33, 0.33, Y(h9 + 1.5), Y(h9 + 1.6), W, { s: 1, d: 1 }); }
}

// ------------------------------------------------------------------ San Pietro: romanica, a salienti, pietra a spacco e mattoni
const SPA = [-57.82, 393.69], SPB = [-70.1, 400.03];
const PIETRA = 0xcbc2b0, COTTO = 0xb4603c;
// archetti pensili in mattone lungo una linea (da q0 a q1), n archi larghi uguali
function archetti(F, q0, q1, n, t, c, r = 0.3) { for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, s = q0[0] + (q1[0] - q0[0]) * k, y = q0[1] + (q1[1] - q0[1]) * k, a = r * 0.68, N = 7; for (let j = 0; j < N; j++) { const e = PI * j / N, f = PI * (j + 1) / N, v = (R, w) => F.P(s + Math.cos(w) * R, t, y + Math.sin(w) * R); F.S.quad(v(a, e), v(a, f), v(r, f), v(r, e), j % 2 ? sc(c, 0.86) : c); } for (const q of [-1, 1]) F.pan(s + q * (r + a) / 2 - (r - a) / 2, s + q * (r + a) / 2 + (r - a) / 2, y - 0.16, y, t, c); } }
function sanPietro(b, S) {
  const { lin, trama } = S, P = lin(PIETRA), C = lin(COTTO), CO = lin(0xa9714f), W = lin(0xb9a78c), GR = lin(0x9a958a), LE = lin(0x3a2d24), LR = lin(0x5c2418), V = lin(0x14171a), F = asse(S, SPA, SPB, [-90, 380]), L = F.L, g = terra(S, F, 6.7, 0.6), Y = (h) => g + h, base = g - 1.5;
  const c0 = 3.7, c1 = 10.2, m = 6.85, Z = -12.6, hn = 10.1, hk = 12.6, ho = 6.0, hi = 8.35;
  // facciata: navata alta e navatelle a salienti
  trama(TR.pietra); F.pan(0, L, base, Y(ho), 0, P); F.poli([[0, Y(ho)], [c0, Y(ho)], [c0, Y(hi)]], 0, P); F.poli([[c1, Y(ho)], [L, Y(ho)], [c1, Y(hi)]], 0, P); F.pan(c0, c1, Y(ho), Y(hn), 0, P); F.poli([[c0, Y(hn)], [c1, Y(hn)], [m, Y(hk)]], 0, P);
  // fianchi, muri alti della navata, retro e abside
  const q = (s0, t0, s1, t1, y0, y1, c = P) => S.quad(F.P(s0, t0, y0), F.P(s1, t1, y0), F.P(s1, t1, y1), F.P(s0, t0, y1), c);
  q(0, 0, 0, Z, base - 1, Y(ho)); q(L, 0, L, Z, base - 1, Y(ho)); q(c0, 0, c0, Z, Y(ho), Y(hn)); q(c1, 0, c1, Z, Y(ho), Y(hn)); q(0, Z, L, Z, base - 1, Y(ho));
  F.poli([[0, Y(ho)], [c0, Y(ho)], [c0, Y(hi)]], Z, P); F.poli([[c1, Y(ho)], [L, Y(ho)], [c1, Y(hi)]], Z, P); F.pan(c0, c1, Y(ho), Y(hn), Z, P); F.poli([[c0, Y(hn)], [c1, Y(hn)], [m, Y(hk)]], Z, P);
  const ab = []; for (let i = 0; i <= 8; i++) { const a = PI * i / 8; ab.push([m + 0.9 - Math.cos(a) * 3, Z - Math.sin(a) * 4]); } for (let i = 0; i < 8; i++) q(...ab[i], ...ab[i + 1], base - 1, Y(7)); trama(TR.coppi); for (let i = 0; i < 8; i++) S.tri(F.P(m + 0.9 + (ab[i][0] - m - 0.9) * 1.07, Z + (ab[i][1] - Z) * 1.07, Y(6.95)), F.P(m + 0.9 + (ab[i + 1][0] - m - 0.9) * 1.07, Z + (ab[i + 1][1] - Z) * 1.07, Y(6.95)), F.P(m + 0.9, Z, Y(8.6)), CO);
  // tetti in coppi, con la gronda che sporge
  const falda = (s0, y0, s1, y1, t0, t1, e = 0.35) => { const k = e / Math.hypot(s1 - s0, y1 - y0), a = [s0 - (s1 - s0) * k, y0 - (y1 - y0) * k]; trama(TR.coppi); S.quad(F.P(a[0], t0, a[1] + 0.16), F.P(a[0], t1, a[1] + 0.16), F.P(s1, t1, y1 + 0.16), F.P(s1, t0, y1 + 0.16), CO); trama(0); S.quad(F.P(a[0], t0, a[1]), F.P(a[0], t1, a[1]), F.P(s1, t1, y1), F.P(s1, t0, y1), LE); for (const t of [t0, t1]) S.quad(F.P(a[0], t, a[1]), F.P(s1, t, y1), F.P(s1, t, y1 + 0.16), F.P(a[0], t, a[1] + 0.16), W); q(a[0], t0, a[0], t1, a[1], a[1] + 0.16, LE); };
  falda(c0, Y(hn), m, Y(hk), 0.22, Z - 0.2, 0.45); falda(c1, Y(hn), m, Y(hk), 0.22, Z - 0.2, 0.45); falda(0, Y(ho), c0, Y(hi), 0.16, Z - 0.2, 0.3); falda(L, Y(ho), c1, Y(hi), 0.16, Z - 0.2, 0.3);
  // sagrestia bassa di fianco all'abside, dentro la pianta del rilievo
  trama(TR.pietra); const sg = [[0, Z], [0, Z - 0.1], [4.4, Z - 0.6], [4.4, Z]]; giro(S, sg.map((e) => { const k = F.P(...e, 0); return [k[0], k[2]]; }), base - 1, Y(4), P);
  // archetti e lesene appena in rilievo
  trama(0); const AT = 0.035; archetti(F, [4.75, Y(10.35)], [5.75, Y(11.15)], 3, AT, C, 0.27); archetti(F, [6.05, Y(11.62)], [7.65, Y(11.62)], 3, AT, C, 0.26); archetti(F, [7.95, Y(11.15)], [9.1, Y(10.35)], 3, AT, C, 0.27); archetti(F, [0.6, Y(5.85)], [3.1, Y(7.4)], 5, AT, C, 0.27); archetti(F, [10.5, Y(7.55)], [13.1, Y(5.9)], 6, AT, C, 0.27);
  trama(TR.pietra); for (const [s, y1] of [[0.3, 5.7], [1.6, 6], [3.55, 9.9], [5.75, 11.2], [7.95, 11.2], [9.2, 10.1], [10.02, 9.9], [11.3, 7], [12.35, 6.3], [13.5, 5.7]]) F.box(s - 0.17, s + 0.17, 0, 0.09, Y(s > 3.4 && s < 10.1 ? 8 : s > 1 && s < 13 ? 4.7 : 0), Y(y1), sc(P, 1.08), { s: 1 }); trama(0);
  // finestrella a croce e bifora con colonnina
  F.pan(m - 0.12, m + 0.12, Y(10.2), Y(11), 0.04, V); F.pan(m - 0.32, m + 0.32, Y(10.55), Y(10.77), 0.04, V); for (const e of [-1, 1]) { F.poli(F.curva(m + e * 0.33, 0.44, Y(8.2), Y(9.15), 6), 0.04, V); archetti(F, [m + e * 0.33 - 0.01, Y(8.93)], [m + e * 0.33 + 0.01, Y(8.93)], 1, 0.06, C, 0.33); } F.colo(m, 0.06, 0.07, Y(8.2), Y(8.95), lin(0xd8d2c4), 'i', 6);
  // croce in ferro sul colmo
  const FE = lin(0x33312e); F.box(m - 0.04, m + 0.04, 0, 0.08, Y(hk + 0.1), Y(hk + 1.7), FE, { d: 1 }); F.box(m - 0.42, m + 0.42, 0, 0.08, Y(hk + 1.12), Y(hk + 1.2), FE, { d: 1, s: 1 });
  // avancorpo a capanna, poco sporgente
  const a0 = 3.35, a1 = 10.25, T = 0.55, he = 6.35, hc = 8.35; trama(TR.pietra); F.pan(a0, a1, base, Y(he), T, P); F.poli([[a0, Y(he)], [a1, Y(he)], [m, Y(hc)]], T, P); q(a0, 0, a0, T, base, Y(he)); q(a1, 0, a1, T, base, Y(he)); for (const s of [a0 + 0.2, a1 - 0.2, 4.3, 9.3]) F.box(s - 0.2, s + 0.2, T, T + 0.08, Y(0), Y(he - 0.1), sc(P, 1.06)); urto(S, F, a0, a1, 0, T, base, Y(he));
  falda(a0, Y(he), m, Y(hc), T + 0.2, 0, 0.3); falda(a1, Y(he), m, Y(hc), T + 0.2, 0, 0.3); archetti(F, [4.45, Y(6.35)], [6.45, Y(7.45)], 4, T + 0.095, C, 0.3); archetti(F, [6.6, Y(7.55)], [7.1, Y(7.55)], 1, T + 0.095, C, 0.33); archetti(F, [7.25, Y(7.45)], [9.2, Y(6.35)], 4, T + 0.095, C, 0.3);
  // portale: vano strombato, porta a vetri rossa
  const y5 = Y(0.32); F.poli(F.curva(m, 2.7, y5, Y(4.6), 10), T + 0.02, lin(0x5d5040)); F.arco(m, 2.2, y5, Y(4.15), T + 0.04, lin(0x4a3f33), 0.16, lin(0x8d7a60), 0.08, 10);
  F.box(m - 1.0, m + 1.0, T + 0.04, T + 0.12, y5, Y(3.1), lin(0x7d6c54)); F.pan(m - 0.78, m + 0.78, y5, Y(2.95), T + 0.14, LR); trama(TR.vetro + 0.9); for (const e of [-1, 1]) F.pan(m + e * 0.38 - 0.27, m + e * 0.38 + 0.27, Y(1.7), Y(2.75), T + 0.155, lin(0x2c2a26)); trama(0); for (const e of [-1, 1]) for (const [u, v] of [[0.5, 0.98], [1.06, 1.58]]) F.pan(m + e * 0.38 - 0.27, m + e * 0.38 + 0.27, Y(u), Y(v), T + 0.155, sc(LR, 1.5)); F.box(m - 0.02, m + 0.02, T + 0.14, T + 0.17, y5, Y(2.95), V);
  // porte laterali in legno scuro, architrave e lunetta con ghiera di mattoni alterni
  for (const [s, w, h] of [[1.75, 1.35, 2.75], [11.75, 1.65, 3.0]]) { F.pan(s - w / 2, s + w / 2, Y(-0.05), Y(h), 0.03, LE); for (let i = 1; i < 5; i++) F.pan(s - w / 2 + w * i / 5 - 0.012, s - w / 2 + w * i / 5 + 0.012, Y(0), Y(h), 0.04, sc(LE, 0.55)); F.box(s - w / 2 - 0.25, s + w / 2 + 0.25, 0, 0.12, Y(h), Y(h + 0.24), lin(0x4a4740), { s: 1 }); const r = w * 0.62; for (let j = 0; j < 11; j++) { const e = PI * j / 11, f = PI * (j + 1) / 11, v = (R, k) => F.P(s + Math.cos(k) * R, 0.06, Y(h + 0.24) + Math.sin(k) * R); S.quad(v(r * 0.76, e), v(r * 0.76, f), v(r * 1.04, f), v(r * 1.04, e), j % 2 ? C : lin(0xcbb795)); } F.poli(tondo(s, Y(h + 0.62), 0.22, 0.24, 8), 0.05, sc(C, 0.8)); F.box(s - w / 2 - 0.2, s + w / 2 + 0.2, 0, 0.35, base, Y(0.02), GR); }
  // protiro: due plinti di pietra, colonnine, arco intonacato con conci chiari, tettuccio a capanna
  const p0 = 4.75, p1 = 8.95, t0 = T, t1 = 3.0, gp = terra(S, F, m, 3), im = Y(3.55), rr = 1.4, ye = Y(5.35), yc = Y(6.6), N = 12; trama(TR.pietra);
  for (const [a, d] of [[p0 - 0.1, p0 + 0.62], [p1 - 0.62, p1 + 0.1]]) { F.box(a, d, t1 - 0.75, t1 + 0.05, gp - 0.5, Y(1.55), sc(P, 1.02), { d: 1 }); F.box(a + 0.06, d - 0.06, t1 - 0.68, t1 - 0.02, Y(1.55), Y(1.95), sc(P, 0.8), { d: 1 }); urto(S, F, a, d, t1 - 0.75, t1 + 0.05, gp - 1, Y(1.95)); } trama(0);
  for (const s of [p0 + 0.27, p1 - 0.27]) { F.colo(s, t1 - 0.35, 0.13, Y(1.95), im, lin(0xa99f86), 'd', 8); F.box(s - 0.34, s + 0.34, T, t1, im - 0.16, im, sc(W, 0.75), { s: 1 }); }
  const arc = (R, k) => [m + Math.cos(k) * R, im + Math.sin(k) * R]; for (const t of [t1 - 0.05, T + 0.04]) { const f = (s) => ye + (yc - ye) * (1 - Math.abs(s - m) / (m - p0 + 0.05)), X = [p0, m - rr]; F.pan(p0, m - rr, im, ye, t, W); F.pan(m + rr, p1, im, ye, t, W); for (let i = 0; i < N; i++) { const a = arc(rr, PI * i / N), d = arc(rr, PI * (i + 1) / N); S.quad(F.P(a[0], t, a[1]), F.P(d[0], t, d[1]), F.P(d[0], t, f(d[0])), F.P(a[0], t, f(a[0])), W); } S.tri(F.P(p0, t, ye), F.P(m - rr, t, ye), F.P(m - rr, t, f(m - rr)), W); S.tri(F.P(p1, t, ye), F.P(m + rr, t, ye), F.P(m + rr, t, f(m + rr)), W); }
  for (let i = 0; i < N; i++) { const a = arc(rr, PI * i / N), d = arc(rr, PI * (i + 1) / N); S.quad(F.P(a[0], T, a[1]), F.P(d[0], T, d[1]), F.P(d[0], t1 - 0.05, d[1]), F.P(a[0], t1 - 0.05, a[1]), sc(W, 0.72)); for (const [r0, r1, k, z] of [[rr, rr + 0.16, 0.86, 0.04]]) { const e = arc(r1, PI * i / N), f = arc(r1, PI * (i + 1) / N); S.quad(F.P(a[0], t1 - 0.05 + z, a[1]), F.P(d[0], t1 - 0.05 + z, d[1]), F.P(f[0], t1 - 0.05 + z, f[1]), F.P(e[0], t1 - 0.05 + z, e[1]), sc(W, k)); } }
  for (const k of [0.02, 0.25, 0.5, 0.75, 0.98]) { const a = PI * k; F.poli([arc(rr + 0.16, a - 0.09), arc(rr + 0.5, a - 0.08), arc(rr + 0.5, a + 0.08), arc(rr + 0.16, a + 0.09)], t1, lin(0xdcc27e)); }
  q(p0, T, p0, t1 - 0.05, im, ye, sc(W, 0.9)); q(p1, T, p1, t1 - 0.05, im, ye, sc(W, 0.9)); falda(p0, ye, m, yc, t1 + 0.12, T, 0.22); falda(p1, ye, m, yc, t1 + 0.12, T, 0.22);
  // due gradini, bacchetta di ferro fra le imposte
  F.box(m - 1.5, m + 1.5, T, t1 - 0.55, base, Y(0.16), GR); F.box(m - 1.5, m + 1.5, T, t1 - 0.95, base, Y(0.32), sc(GR, 0.92)); F.box(m - rr, m + rr, t1 - 0.4, t1 - 0.36, im + 0.1, im + 0.14, FE, { s: 1, d: 1 });
  // campaniletto a vela sulla navatella sinistra
  const X = [0.7, 3.1], ct = -5.2, yv = Y(6.4); for (const s of X) F.box(s - 0.33, s + 0.33, ct - 0.3, ct + 0.3, yv - 0.4, Y(8.75), lin(0xc9bda4), { d: 1 }); F.box(X[0] - 0.5, X[1] + 0.5, ct - 0.42, ct + 0.42, Y(8.75), Y(9), lin(0xb7ab92), { s: 1, d: 1 }); for (const s of X) tornio(S, ...[0, 2].map((i) => F.P(s, ct, 0)[i]), [[0.3, Y(9)], [0.16, Y(9.15)], [0.26, Y(9.35)], [0, Y(9.62)]], 7, lin(0xb7ab92)); { const c = F.P((X[0] + X[1]) / 2, ct, 0); tornio(S, c[0], c[2], [[0.42, Y(7.45)], [0.3, Y(7.75)], [0.2, Y(8.2)], [0, Y(8.32)]], 8, lin(0x4d6b58)); F.box((X[0] + X[1]) / 2 - 1, (X[0] + X[1]) / 2 + 1, ct - 0.04, ct + 0.04, Y(8.28), Y(8.38), LE, { s: 1, d: 1 }); }
  // finestrelle dei fianchi
  for (const [s, e] of [[c0, -1], [c1, 1]]) for (let i = 0; i < 4; i++) { const t = -2.2 - i * 2.8, z = s + e * 0.03; S.quad(F.P(z, t - 0.22, Y(8.75)), F.P(z, t + 0.22, Y(8.75)), F.P(z, t + 0.22, Y(9.7)), F.P(z, t - 0.22, Y(9.7)), V); } for (const [s, e] of [[0, -1], [L, 1]]) for (let i = 0; i < 3; i++) { const t = -2.8 - i * 3.6, z = s + e * 0.03; S.quad(F.P(z, t - 0.2, Y(3)), F.P(z, t + 0.2, Y(3)), F.P(z, t + 0.2, Y(4.3)), F.P(z, t - 0.2, Y(4.3)), V); }
  // fioriere bianche coi cespugli
  for (const [s, t, w] of [[0.35, 1.1, 1.05], [3.9, 1.9, 0.72], [9.75, 1.9, 0.8], [10.75, 1.0, 0.55], [13.1, 1.1, 1.15]]) { const y = terra(S, F, s, t); F.box(s - w / 2, s + w / 2, t - 0.28, t + 0.28, y - 0.1, y + 0.62, lin(0xcfc8b9), { d: 1 }); const c = F.P(s, t, 0); for (const [d, r] of w > 1 ? [[-0.28, 0.34], [0.26, 0.38]] : [[0, 0.4]]) tornio(S, c[0] + F.u[0] * d, c[2] + F.u[1] * d, [[r * 0.6, y + 0.58], [r, y + 0.62 + r * 0.5], [r * 0.85, y + 0.62 + r], [r * 0.4, y + 0.62 + r * 1.45], [0, y + 0.62 + r * 1.5]], 7, lin(0x47702c), lin(0x5b8836)); urto(S, F, s - w / 2, s + w / 2, t - 0.28, t + 0.28, y - 0.2, y + 0.9); }
}
// muro in pietra a tutta altezza lungo un tracciato, con la copertina irregolare
function muroPietra(S, p, h, hw, c, tr, base = 0.5) {
  for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.6)); if (L < 0.05) continue; const F = asse(S, a, b, [a[0] + 1e-3, a[1] + 1e3]);
    for (let k = 0; k < n; k++) { const s0 = L * k / n - (k ? 0 : hw), s1 = L * (k + 1) / n + (k === n - 1 ? hw : 0), y0 = terra(S, F, s0, 0), y1 = terra(S, F, s1, 0), q = (j) => h * (0.92 + 0.16 * caso(a[0] + a[1], i, j)), A = y0 + q(k), B = y1 + q(k + 1); S.trama(tr); for (const t of [-hw, hw]) S.quad(F.P(s0, t, y0 - base), F.P(s1, t, y1 - base), F.P(s1, t, B), F.P(s0, t, A), c); S.quad(F.P(s0, -hw, A), F.P(s1, -hw, B), F.P(s1, hw, B), F.P(s0, hw, A), sc(c, 1.1)); for (const [s, y, z] of [[s0, y0, A], [s1, y1, B]]) S.quad(F.P(s, -hw, y - base), F.P(s, hw, y - base), F.P(s, hw, z), F.P(s, -hw, z), c); }
    S.trama(0); const ga = S.ground(...a), gb = S.ground(...b); S.coll.push({ seg: [...a, ...b], y: Math.min(ga, gb) - 0.5, h: h + 0.5 + Math.abs(ga - gb), ya: ga + h, yb: gb + h, hw }); }
}
function cintaSanPietro(S) {
  const { lin } = S, F = asse(S, SPA, SPB, [-90, 380]), P = lin(PIETRA), K = (s, t) => { const p = F.P(s, t, 0); return [p[0], p[2]]; };
  // a destra il muro riprende dallo spigolo della chiesa; a sinistra cancello verde fra due pilastri e poi il muro fino al tracciato del rilievo
  muroPietra(S, [K(13.9, -0.35), K(17.2, -0.35)], 2.5, 0.22, P, TR.pietra); muroPietra(S, [K(-3.9, -0.35), [-46.1, 387.9], [-33.79, 381.5]], 2.3, 0.22, sc(P, 0.95), TR.pietra);
  for (const s of [-0.45, -3.75]) { const g = terra(S, F, s, -0.35); S.trama(TR.pietra); F.box(s - 0.24, s + 0.24, -0.6, -0.1, g - 0.5, g + 2.55, P, { d: 1 }); S.trama(0); F.box(s - 0.3, s + 0.3, -0.66, -0.04, g + 2.55, g + 2.68, lin(0xb9b1a0), { s: 1, d: 1 }); }
  const g = terra(S, F, -2.1, -0.35), c = lin(0x5d6a4b); for (let i = 0; i <= 22; i++) { const s = -3.5 + 2.8 * i / 22, u = Math.abs(i - 11) / 11; F.box(s - 0.012, s + 0.012, -0.36, -0.336, g + 0.08, g + 2.35 - 0.45 * u, c); F.poli([[s - 0.035, g + 2.33 - 0.45 * u], [s + 0.035, g + 2.33 - 0.45 * u], [s, g + 2.5 - 0.45 * u]], -0.348, c); } for (const y of [0.1, 1.05, 1.75]) F.box(-3.52, -0.7, -0.37, -0.33, g + y, g + y + 0.05, c, { s: 1, d: 1 }); urto(S, F, -3.6, -0.6, -0.42, -0.28, g - 0.5, g + 2.4);
}

// ------------------------------------------------------------------ scavi romani: muretti a griglia nel prato, recinzione in ferro
const inScavi = (x, z) => x > -134 && x < -63 && z > 384 && z < 432, trattiScavi = (w) => { const p = w[2]; for (let k = 0; k < p.length; k += 2) if (!inScavi(p[k], p[k + 1])) return false; return true; };
function scavi(S) {
  const { lin } = S, P = lin(0x9a9282), G = lin(0x5f8a35);
  // prato: segue le maglie del terreno (2,5 m) dentro il recinto
  const rec = [[-131.4, 400.1], [-100.1, 387.5], [-95.7, 386], [-89.2, 385.9], [-85.3, 386.2], [-65.8, 415.5], [-86, 427], [-100.6, 424.7], [-106.2, 420.6], [-121.9, 423.8]];
  const den = (x, z) => { let d = false; for (let i = 0, j = rec.length - 1; i < rec.length; j = i++) if ((rec[i][1] > z) !== (rec[j][1] > z) && x < (rec[j][0] - rec[i][0]) * (z - rec[i][1]) / (rec[j][1] - rec[i][1]) + rec[i][0]) d = !d; return d; };
  S.trama(TR.prato); const e = 1.25, h = (x, z) => [x, S.ground(x, z) + 0.035, z], z0 = Math.max(385, S.d.oz), z1 = Math.min(428, S.d.oz + 200); for (let x = -132.5; x < -63; x += e) for (let z = z0; z < z1; z += e) if (den(x + e / 2, z + e / 2)) S.quad(h(x, z), h(x, z + e), h(x + e, z + e), h(x + e, z), G); S.trama(0);
  // muretti: gli stessi tratti del rilievo, bassi e sbrecciati
  for (const w of S.d.wlx || []) if (w[0] === 0 && trattiScavi(w)) { const p = []; for (let k = 0; k < w[2].length; k += 2) p.push([w[2][k], w[2][k + 1]]); muroPietra(S, p, Math.max(0.35, w[1] * 0.75), 0.24, P, TR.pietra, 0.25); }
}
// recinzione: cordolo di mattoni a coltello e pannelli di sbarre nere
function recinto(S, p, h = 1.45) {
  const { lin } = S, FE = lin(0x212426), M = lin(0x9c5138);
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], F = asse(S, a, b, [a[0], a[1] - 1e3]), n = Math.max(1, Math.round(F.L / 2.5));
    for (let k = 0; k < n; k++) { const s0 = F.L * k / n, s1 = F.L * (k + 1) / n, y0 = terra(S, F, s0, 0), y1 = terra(S, F, s1, 0), Q = (t, s, d) => F.P(s, t, y0 + (y1 - y0) * (s - s0) / (s1 - s0) + d), st = (t0, t1, d0, d1, c) => { S.quad(Q(t0, s0, d0), Q(t0, s1, d0), Q(t0, s1, d1), Q(t0, s0, d1), c); S.quad(Q(t1, s0, d0), Q(t1, s1, d0), Q(t1, s1, d1), Q(t1, s0, d1), c); S.quad(Q(t0, s0, d1), Q(t0, s1, d1), Q(t1, s1, d1), Q(t1, s0, d1), c); };
      S.trama(TR.mattoni); st(-0.2, 0.2, -0.4, 0.3, M); S.trama(0); for (const d of [0.42, h + 0.12]) st(-0.02, 0.02, d, d + 0.045, FE);
      F.box(s0 - 0.035, s0 + 0.035, -0.035, 0.035, y0 + 0.25, y0 + h + 0.42, FE, { d: 1 }); const m = Math.round((s1 - s0) / 0.14); for (let j = 1; j < m; j++) { const s = s0 + (s1 - s0) * j / m, y = y0 + (y1 - y0) * j / m; F.pan(s - 0.011, s + 0.011, y + 0.44, y + h + 0.3, 0, FE); if (j % 2) S.quad(F.P(s, -0.011, y + 0.44), F.P(s, 0.011, y + 0.44), F.P(s, 0.011, y + h + 0.3), F.P(s, -0.011, y + h + 0.3), FE); } }
    const ga = S.ground(...a), gb = S.ground(...b); S.coll.push({ seg: [...a, ...b], y: Math.min(ga, gb) - 0.3, h: h + 0.6 + Math.abs(ga - gb), ya: ga + h + 0.35, yb: gb + h + 0.35, hw: 0.2 }); }
}

// ------------------------------------------------------------------ elenco
const zero = (b, ...q) => { for (const k of q) if (b.ed && b.ed[k]) b.ed[k] = [5, 0, 0]; };
export const CAPO = {
  '229074_16927': { senza: 'tutto', stile: (b) => { zero(b, 6, 9); b.y1 = 15.7; }, fai: atrio },
  '229074_16926': { senza: 3.95, stile: { c: MATT, g: 0xa04d2d, s: 0x4a4d50 }, fai: torre },
  '229074_16960': { senza: 'tutto' },
  // il protiro vero è mezzo metro sotto la navata, aperto: la pianta si chiude al filo della facciata e gli ingombri li mette il disegno
  '229074_16959': { senza: 'tutto', stile: (b) => { b.r[6] = -65.2; b.r[7] = 397.5; b.r[8] = -65.6; b.r[9] = 397.7; b.r[10] = -66.1; b.r[11] = 397.95; }, fai: sanPietro },
};
export const CAPO_PUNTI = [
  { x: -46.1, z: 387.9, muri: (w) => w[0] === 0 && w[2][0] === -46.1 && w[2][1] === 387.9, fai: cintaSanPietro },
  // gli scavi stanno a cavallo di due riquadri: ognuno disegna la sua metà
  { x: -105, z: 395, muri: (w) => w[0] < 4 && trattiScavi(w), fai(S) { scavi(S); recinto(S, [[-131.91, 399.88], [-100.15, 386.98], [-95.71, 385.45], [-89.27, 385.35], [-85.02, 385.52], [-75.4, 399.93]]); } },
  { x: -105, z: 405, fai(S) { scavi(S); recinto(S, [[-75.4, 400], [-64.9, 415.66], [-86.08, 427.82], [-100.74, 425.25], [-106.23, 421.05], [-122.13, 424.51], [-131.88, 400]]); } },
];
export const CAPO_LONTANI = [];
