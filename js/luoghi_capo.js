// Luoghi simbolo di Albisola Capo (gt62, vedi js/luoghi.js): stazione, San Pietro e scavi romani, casa con le bifore, rotonda di piazza
// Dante, chiesa con la cupola verde, supermercato, cabina, sottopasso, lungomare, via Colombo. Piante e posti dal rilievo, misure e
// colori guardando dal vero; pannelli, ceramiche, statue e scritte sono originali e generici. Mattoni, pietre, coppi e vetri: js/trame.js.
// s = metri lungo il muro (da sinistra per chi lo guarda, dove si può), t = verso fuori, y = quota.
import { lunaPark, VUOTI_LUNA } from './giostre.js?v=gt101';
import * as THREE from 'three';
import { asse } from './luoghi_centro.js?v=gt101';
import { TR } from './trame.js?v=gt101';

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
function ring(F, s0, s1, t0, t1, y, h, c, passo = 0.17) {
  const b = 0.012, f = (a, d) => { const n = Math.max(1, Math.round((d - a) / passo)); return Array.from({ length: n + 1 }, (_, i) => a + (d - a) * i / n); };
  F.S.trama(TR.metallo); for (const s of f(s0, s1)) F.pan(s - b, s + b, y + 0.07, y + h, t1, c); for (const q of [s0, s1]) if (t1 - t0 > 0.2) for (const t of f(t0, t1)) F.S.quad(F.P(q, t - b, y + 0.07), F.P(q, t + b, y + 0.07), F.P(q, t + b, y + h), F.P(q, t - b, y + h), c);
  for (const [a, d] of [[y + 0.05, y + 0.09], [y + h - 0.02, y + h + 0.03]]) { F.box(s0, s1, t1 - 0.025, t1 + 0.025, a, d, c, { s: 1, d: 1 }); if (t1 - t0 > 0.2) for (const q of [s0, s1]) F.box(q - 0.02, q + 0.02, t0, t1, a, d, c, { s: 1 }); } F.S.trama(0);
}
// tenda da sole aperta: falda inclinata a righe e mantovana
function tenda(F, s0, s1, t, sp, y1, y0, c, c2) { const n = c2 ? Math.max(3, Math.round((s1 - s0) / 0.16)) : 1; for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, k = c2 && i % 2 ? c2 : c; F.S.quad(F.P(a, t, y1), F.P(b, t, y1), F.P(b, t + sp, y0), F.P(a, t + sp, y0), k); F.pan(a, b, y0 - 0.22, y0, t + sp, sc(k, 0.94)); } }
// scritte a stampatello geometrico, lettere piene in rilievo: solo parole neutre
const ABC = { S: '111100111001111', T: '111010010010010', A: '010101111101101', Z: '111001010100111', I: '1', O: '111101101101111', N: '1001110110111001', E: '111100110100111', B: '110101110101110', G: '111100101101111', C: '111100100100111', R: '110101110101101', D: '110101101101110', P: '111101111100100', L: '100100100100111', U: '101101101101111' };
export function scritta(F, testo, s, t, y, h, c) { const p = h / 5; let x = s; for (const k of testo) { const m = ABC[k]; if (!m) { x += p * 2; continue; } const n = k === 'I' ? 1 : k === 'N' ? 4 : 3, R = k === 'I' ? 5 : m.length / n; for (let r = 0; r < 5; r++) for (let q = 0; q < n; q++) if (k === 'I' || m[Math.min(r, R - 1) * n + q] === '1') F.pan(x + q * p, x + (q + 1) * p, y + h - (r + 1) * p, y + h - r * p, t, c); x += (n + 1) * p; } return x; }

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
    F.box(s - a / 2 - 0.1, s + a / 2 + 0.1, -0.3, 0.42, Y(4.92), Y(5.12), G, { s: 1 }); ring(F, s - a / 2 - 0.05, s + a / 2 + 0.05, 0, 0.36, Y(5.12), 0.92, lin(0xb9b6ad), 0.18);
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
  const { lin } = S, P = lin(0x9a9282), G = lin(0x62754a);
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

// ------------------------------------------------------------------ rotonda e piazza Dante
// drappo steso sul terreno: poligono convesso, a corone, dal centro al bordo; bo = bordo rialzato (cordolo)
function manto(S, p, c, dy, tr = 0, k = 3, gobba = 0, bo = 0, cb) {
  const m = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]), v = (q, f) => { const x = m[0] + (q[0] - m[0]) * f, z = m[1] + (q[1] - m[1]) * f; return [x, S.ground(x, z) + dy + gobba * (1 - f * f), z]; };
  S.trama(tr); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; S.tri(v(a, 0), v(a, 1 / k), v(b, 1 / k), c); for (let j = 1; j < k; j++) S.quad(v(a, j / k), v(a, (j + 1) / k), v(b, (j + 1) / k), v(b, j / k), c); } S.trama(0);
  if (bo) for (let i = 0; i < p.length; i++) { const a = v(p[i], 1), b = v(p[(i + 1) % p.length], 1), e = v(p[i], 1 + 0.14 / Math.hypot(p[i][0] - m[0], p[i][1] - m[1])), f = v(p[(i + 1) % p.length], 1 + 0.14 / Math.hypot(p[(i + 1) % p.length][0] - m[0], p[(i + 1) % p.length][1] - m[1])), h = (q, y) => [q[0], q[1] + y, q[2]]; S.quad(h(a, bo), h(b, bo), h(f, bo), h(e, bo), cb); S.quad(h(e, -0.4), h(f, -0.4), h(f, bo), h(e, bo), cb); S.quad(h(a, -0.1), h(b, -0.1), h(b, bo), h(a, bo), cb); }
}
const ellisse = (x, z, a, b, r = 0, n = 20) => Array.from({ length: n }, (_, i) => { const e = i / n * 2 * PI, u = Math.cos(e) * a, v = Math.sin(e) * b; return [x + u * Math.cos(r) - v * Math.sin(r), z + u * Math.sin(r) + v * Math.cos(r)]; });
// cespuglio tondo di raggio r: foglie vere come gli alberi (specie 5, js/alberi.js); la tinta chiara o scura viene da c
const palla = (S, x, z, r, c, c2, y = S.ground(x, z)) => S.pianta(r > 0.95 ? 7 : 5, x, z, y - 0.06 * r, r / (r > 0.95 ? 1.12 : 0.93), r * 1.8 / (r > 0.95 ? 2.6 : 1.5), r / (r > 0.95 ? 1.12 : 0.93), undefined, 0.8 + Math.min(0.35, c[1] * 2.2));
// panchina a doghe rivolta verso (tx, tz)
function panca(S, x, z, tx, tz, L = 1.9) { const d = Math.hypot(tx - x, tz - z) || 1, n = [(tx - x) / d, (tz - z) / d], u = [n[1], -n[0]], F = asse(S, [x, z], [x + u[0], z + u[1]], [tx, tz]), y = S.ground(x, z), W = S.lin(0x7a5a41), G = S.lin(0x55595c); S.trama(TR.metallo); for (const s of [-L / 2 + 0.1, L / 2 - 0.1]) { F.box(s - 0.03, s + 0.03, -0.25, 0.25, y, y + 0.44, G, { d: 1 }); F.box(s - 0.03, s + 0.03, -0.3, -0.24, y + 0.44, y + 0.88, G, { d: 1 }); F.box(s - 0.03, s + 0.03, -0.25, 0.22, y + 0.6, y + 0.65, G, { s: 1 }); } S.trama(TR.legno); for (let i = 0; i < 4; i++) F.box(-L / 2, L / 2, -0.2 + i * 0.115, -0.11 + i * 0.115, y + 0.42, y + 0.46, W, { s: 1, d: 1 }); for (let i = 0; i < 3; i++) F.box(-L / 2, L / 2, -0.3, -0.26, y + 0.54 + i * 0.12, y + 0.63 + i * 0.12, W, { s: 1, d: 1 }); S.trama(0); urto(S, F, -L / 2, L / 2, -0.3, 0.27, y - 0.2, y + 0.85); }

// fronte del condominio: colonne di finestre su pannelli di tessere e colonne di balconi col bordo rosso; tp = quota sopra le finestre
const ROS = 0xa67a6c;
function condominio(F, y0, y1, tp, col, muro, scuro) {
  const { S } = F, { lin, trama } = S, M = lin(muro), D = lin(scuro), T = lin(0xc8a898), R = lin(ROS), CH = lin(0xeceadd); F.pan(0, F.L, y0, y1, 0, M);
  for (const [k, s, w] of col) {
    if (k === 'f') { trama(TR.tessere); F.pan(s - w / 2, s + w / 2, y0 + 0.05, y1 - 0.3, 0.025, T); trama(0); for (const e of [-1, 1]) F.box(s + e * (w / 2 + 0.14) - 0.13, s + e * (w / 2 + 0.14) + 0.13, 0, 0.16, y0, y1 - 0.05, CH); for (const y of tp) fin(F, s, w - 0.06, y - 1.5, y, 0.04, { n: 2, tap: [0, 1, 0.45, 0, 1, 0.7][Math.floor(caso(s, y) * 6)], ct: 0xd8cdbd, dav: 0xd9d3c6 }); continue; }
    F.pan(s - w / 2, s + w / 2, y0 + 0.05, y1, 0.02, D);
    for (const y of tp) { const b = y - 2.45, c = caso(s, y, 2); if (b > y0 - 0.3) { F.box(s - w / 2 - 0.1, s + w / 2 + 0.1, 0, 1.15, b - 0.2, b, R, { s: 1 }); F.box(s - w / 2 - 0.02, s + w / 2 + 0.02, 0, 1.05, b - 0.215, b - 0.2, lin(0xc9c4b4), { s: 1 }); ring(F, s - w / 2, s + w / 2, 0, 1.08, b, 1.0, lin(0x8d8f8a), 0.2); F.box(s - w / 2 - 0.03, s + w / 2 + 0.03, 1.04, 1.12, b + 0.98, b + 1.05, R, { s: 1, d: 1 }); }
      fin(F, s - w * 0.12, 1.75, b + 0.02, y, 0.03, { n: 2, tap: c > 0.6 ? 1 : c > 0.35 ? 0.4 : 0, ct: c > 0.85 ? 0xd07a35 : 0xcfc0ae, dav: 0 }); if (caso(s, y, 9) > 0.72) tenda(F, s - w / 2 + 0.1, s + w / 2 - 0.1, 0.05, 0.95, y + 0.3, y - 0.05, lin(0xd9d0b8), lin(0x7d6b52)); }
  }
}
const colonne = (L, s0, passo, wf, wb, dopo) => { const o = []; for (let s = s0; s < L + 3; s += passo) { if (s - wf / 2 > 0.1 && s + wf / 2 < L - 0.1) o.push(['f', s, wf]); const b = s + dopo; if (b - wb / 2 > 0.15 && b + wb / 2 < L - 0.15) o.push(['b', b, wb]); } return o; };
const TPV = [9.5, 12.65, 16.1, 19.25], VERDE = 0xd9dec6, VSC = 0xc6d1b0, ACQ = 0xc6e2dd, ASC = 0xbfdccb, SAL = 0xe6cdc2;   // verde acqua pallido: anche il fondo dei balconi; SAL: la testata rosa sul corso
// bordo del tetto a terrazza: soletta, ringhiera
function terrazza(S, p, y, spo, c, cr, salta = [], h = 1) { const o = allarga(p, spo); soletta(S, o, y - 0.28, y, c, S.lin(0x9b8f82)); const e = allarga(p, spo - 0.12); e.forEach((a, i) => { if (salta.includes(i)) return; const b = e[(i + 1) % e.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.4) return; const F = asse(S, a, b, [a[0] + 1e3, a[1]]); ring(F, 0, F.L, 0, 0, y, h, cr, 0.4); F.box(0, F.L, -0.03, 0.03, y + h * 0.5, y + h * 0.5 + 0.03, cr, { d: 1 }); }); }
function verde(b, S) {
  const { lin } = S, p = punti(b), y1 = 20.35, f = (q, s0, d = 3.7) => { const F = lato(S, b, q); condominio(F, 5.7, y1, TPV, colonne(F.L, s0, 7.35, 1.4, 3.4, d), VERDE, VSC); };
  f(6, 2.6); f(5, -2.2); f(7, 3); f(2, -1.6); f(16, 3); giro(S, p, 5.7, y1, lin(VERDE), [2, 3, 4, 5, 6, 7, 16]);
  { const F = lato(S, b, 3); condominio(F, 12.7, y1, TPV.slice(2), [['b', 2, 3.2]], VERDE, VSC); F.pan(0, F.L, 5.7, 12.7, 0, lin(VERDE)); }
  for (const q of [0, 1, 8, 11, 15]) { const F = lato(S, b, q), n = Math.floor(F.L / 3.4); for (let i = 0; i < n; i++) for (const y of TPV) fin(F, F.L * (i + 0.5) / n, 1.3, y - 1.5, y, 0.02, { n: 2, tap: caso(q, i, y) > 0.5 ? 0.6 : 0 }); }
  terrazza(S, p, y1, 0.45, lin(0xb9b19d), lin(0x8a4a42), [3, 4]); for (const [x, z] of [[-16, 740], [-24, 768]]) { const F = asse(S, [x, z], [x + 0.93, z - 0.38], [x, z + 1]); F.box(-2.4, 2.4, -2, 2, y1, y1 + 2.5, lin(0xcfc6ae), { d: 1 }); F.box(-2.6, 2.6, -2.2, 2.2, y1 + 2.5, y1 + 2.65, lin(0x9b8f82), { s: 1, d: 1 }); }
}
function verdeFronte(b, S) { const p = punti(b), F = lato(S, b, 0), l = S.lin; condominio(F, b.y0, 20.35, TPV, [...colonne(F.L, 2.25, 7.35, 1.4, 3.6, 4.05), ['f', 24.05, 1.3]], VERDE, VSC); const G = lato(S, b, 1); condominio(G, b.y0, 20.35, TPV, [['f', 1.65, 1.3]], VERDE, VSC); F.box(0, F.L, 0, 0.1, b.y0 - 0.25, b.y0 + 0.12, l(0xd8d6cc), { s: 1 }); condominio(lato(S, b, 4), 12.4, 20.35, TPV.slice(2), [['b', 2.6, 3.4]], VERDE, VSC); terrazza(S, p, 20.35, 0.6, l(0xb9b19d), l(0x8a4a42), [2, 3, 4]); }
function verdeBasso(b, S) { const p = punti(b), l = S.lin, y1 = 12.45, tp = [9.05, 11.95]; for (const q of [0, 1, 5, 6]) { const F = lato(S, b, q); condominio(F, 5.45, y1, tp, F.L > 10 ? colonne(F.L, 2.2, 7.35, 1.4, 3.4, 3.7) : F.L > 2.6 ? [['f', F.L / 2, 1.3]] : [], q < 2 ? SAL : ACQ, q < 2 ? SAL : ASC); } for (const q of [2, 3, 4]) { const F = lato(S, b, q); F.pan(0, F.L, 5.45, y1, 0, l(ACQ)); } terrazza(S, p, y1, 0.3, l(0xc9c7bb), l(0x5a5a44), [2, 3, 4]); }
function verdeAla(b, S) {
  const p = punti(b), l = S.lin, y1 = 12.45, tp = [9.05, 11.95], F = lato(S, b, 3); condominio(F, b.y0, y1, tp, [['b', 2.35, 4.0], ['f', 5.55, 1.45], ['b', 9.7, 3.8], ['f', 13.05, 1.45], ['f', 15.7, 1.2]], ACQ, ASC);
  condominio(lato(S, b, 0), b.y0, y1, tp, [['f', 2.1, 1.4]], SAL, SAL); for (const q of [1, 2, 4]) { const G = lato(S, b, q); G.pan(0, G.L, b.y0, y1, 0, l(q < 4 ? SAL : ACQ)); } F.box(0, F.L, 0, 0.12, b.y0 - 0.3, b.y0 + 0.12, l(0xcfcabb), { s: 1 });
  // terrazza con lo steccato scuro
  const o = allarga(p, [0.6, 0.6, 0.6, 0.6, 0, 0]); soletta(S, o, y1 - 0.28, y1, l(0xc9c7bb), l(0x9b8f82)); for (const q of [0, 1, 2, 3]) { const a = o[q], c = o[(q + 1) % o.length], G = asse(S, a, c, [a[0] + 1e3, a[1] + 1]); if (G.L < 0.3) continue; for (const y of [0.25, 0.55, 0.85]) G.box(0, G.L, -0.1, -0.05, y1 + y, y1 + y + 0.14, l(0x55573a), { s: 1, d: 1 }); const n = Math.max(1, Math.round(G.L / 1.8)); for (let i = 0; i <= n; i++) G.box(G.L * i / n - 0.04, G.L * i / n + 0.04, -0.14, -0.1, y1, y1 + 1.05, l(0x55573a), { d: 1 }); }
}

// palazzo ocra: balconi in pietra (balaustra, traforo, ferro), bow-window sull'angolo smussato, mansarda con abbaini a timpano
const PV = 0x2a5543, F1 = 7.1, F2 = 11.6, F3 = 15.45, CO1 = 19.2;   // (gt81) quote rilevate dai video
function fronteDante(F, col, balc, muro) {
  const { S } = F, l = S.lin, M = l(muro), P = l(0xe3b28a), W = l(0xdcd8d0), FE = l(0x6a6e66), L = F.L; F.pan(0, L, 6.4, CO1, 0, M); const suoi = (i) => (Array.isArray(balc[0][0]) ? balc[i] : balc);   // i balconi possono cambiare da un piano all'altro F.box(-0.05, L + 0.05, 0, 0.14, 6.55, 6.85, P, { s: 1 }); F.pan(0, L, F2 - 0.35, F2 - 0.15, 0.03, sc(P, 0.95));
  const inB = (s, i) => suoi(i).some(([a, b]) => s > a && s < b);
  for (const s of col) { [[F1, 3.3], [F2, 3.0], [F3, 2.75]].forEach(([y, h], i) => { const b = inB(s, i), y0 = b ? y + 0.05 : y + h - 2.25, ap = caso(s, y, 3) > 0.66 || (i === 1 && b); fin(F, s, 1.2, y0, y + h, 0.02, { per: PV, aperte: ap, n: 2, tr: 0.75, g: 0.16, cg: 0xe0bb94, dav: b ? 0 : 0xe0bb94 }); if (i < 2) F.box(s - 0.95, s + 0.95, 0, 0.16, y + h + 0.24, y + h + 0.36, P, { s: 1 }); }); }
  for (const [y, k] of [[F1, 0], [F2, 1], [F3, 2]]) for (const [a, b] of suoi(k)) {
    const n = Math.max(2, Math.round((b - a) / 2.1)); F.box(a, b, 0, 1.0, y - 0.16, y, P, { s: 1 }); F.box(a + 0.05, b - 0.05, 0, 0.9, y - 0.26, y - 0.16, sc(P, 0.9), { s: 1 });
    for (let i = 0; i <= n; i++) { const s = a + 0.3 + (b - a - 0.6) * i / n, q = [[0, y - 0.26], [0.85, y - 0.26], [0.8, y - 0.42], [0.3, y - 0.62], [0, y - 0.95]]; for (const e of [-0.11, 0.11]) for (let j = 1; j + 1 < q.length; j++) S.tri(F.P(s + e, ...q[0]), F.P(s + e, ...q[j]), F.P(s + e, ...q[j + 1]), P); for (let j = 1; j + 1 < q.length; j++) S.quad(F.P(s - 0.11, ...q[j]), F.P(s + 0.11, ...q[j]), F.P(s + 0.11, ...q[j + 1]), F.P(s - 0.11, ...q[j + 1]), sc(P, 0.85)); }
    if (k === 2) { ring(F, a + 0.03, b - 0.03, 0, 0.92, y, 1, FE, 0.19); continue; }
    const c = k ? W : P; if (!k) F.balau(a, b, 0.86, y, 1.02, c, 0.27); else { F.box(a, b, 0.8, 0.94, y, y + 0.16, c, { d: 1 }); F.box(a, b, 0.78, 0.96, y + 0.86, y + 1, c, { s: 1, d: 1 }); const m = Math.max(2, Math.round((b - a) / 0.62)); for (let i = 0; i < m; i++) { const s = a + (b - a) * (i + 0.5) / m, w = (b - a) / m / 2; for (let j = 0; j < 8; j++) { const e = j / 8 * 2 * PI, f = (j + 1) / 8 * 2 * PI, V = (r, g) => F.P(s + Math.cos(g) * r * w, 0.87, y + 0.51 + Math.sin(g) * r * 0.35); S.quad(V(0.72, e), V(0.72, f), V(1, f), V(1, e), c); } F.pan(s - 0.04, s + 0.04, y + 0.16, y + 0.86, 0.865, c); } }
    for (const s of [a, b]) { F.box(s - 0.1, s + 0.1, 0.76, 0.98, y, y + 1.04, c, { d: 1 }); const g = asse(S, F.P(s, 0, 0).filter((_, i) => i !== 1), F.P(s, 0.8, 0).filter((_, i) => i !== 1), [F.P(s + 1, 0, 0)[0], F.P(s + 1, 0, 0)[2]]); if (k) { g.box(0, 0.8, -0.06, 0.06, y + 0.86, y + 1, c, { s: 1, d: 1 }); g.box(0, 0.8, -0.05, 0.05, y, y + 0.16, c, { d: 1 }); g.pan(0.35, 0.45, y, y + 0.9, 0, c); } else g.balau(0, 0.78, 0, y, 1.02, c, 0.27); }
  }
}
function mansarda(S, p, lati, muro, abb) {
  const l = S.lin, W = l(0xeeeae0), GR = l(muro), G = l(0xe9dc97), FE = l(0x4c5a4a), h = 22.6, a = allarga(p, lati.map((q) => (q ? -0.95 : 0))), c = allarga(p, lati.map((q) => (q ? -1.35 : 0)));
  const e = allarga(p, lati.map((q) => (q ? 0.75 : 0))), e1 = allarga(p, lati.map((q) => (q ? 0.35 : 0))); soletta(S, e1, CO1 - 0.35, CO1 + 0.02, l(0xe3c790)); soletta(S, e, CO1, CO1 + 0.38, W, l(0xa59a8c));
  a.forEach((q, i) => { const j = (i + 1) % a.length; S.quad([q[0], CO1 + 0.38, q[1]], [a[j][0], CO1 + 0.38, a[j][1]], [c[j][0], h, c[j][1]], [c[i][0], h, c[i][1]], GR); }); soletta(S, allarga(c, 0.18), h, h + 0.18, W, l(0x9b8f82));
  // ringhiere del ballatoio e della terrazza, coi pilastrini bianchi
  const r1 = allarga(e, -0.12), r2 = allarga(c, 0.05); lati.forEach((q, i) => { if (!q) return; const j = (i + 1) % p.length, F = asse(S, r1[i], r1[j], [r1[i][0] + 1e3, r1[i][1]]); ring(F, 0, F.L, 0, 0, CO1 + 0.38, 1, FE, 0.21); const T = asse(S, r2[i], r2[j], [r2[i][0] + 1e3, r2[i][1]]), n = Math.max(1, Math.round(T.L / 3.4)); ring(T, 0, T.L, 0, 0, h + 0.18, 0.95, FE, 0.4); for (let k = 0; k <= n; k++) T.box(T.L * k / n - 0.14, T.L * k / n + 0.14, -0.14, 0.14, h + 0.18, h + 1.4, W, { d: 1 }); });
  for (const [F, ss] of abb) for (const s of ss) { const y = CO1 + 0.38, t = -0.95; F.box(s - 0.85, s + 0.85, t - 0.6, t + 0.28, y, y + 2.35, G); F.box(s - 1.02, s + 1.02, t - 0.6, t + 0.42, y + 2.35, y + 2.5, G, { s: 1 }); F.estr([[s - 1.02, y + 2.5], [s + 1.02, y + 2.5], [s, y + 3.05]], t - 0.7, t + 0.42, G); F.poli([[s - 0.68, y + 2.56], [s + 0.68, y + 2.56], [s, y + 2.9]], t + 0.43, sc(G, 0.8)); fin(F, s, 1.1, y + 0.08, y + 2.2, t + 0.3, { per: PV, aperte: 0, n: 2, dav: 0 }); }
}
const OCD = 0xd8a981;
function dante(b, S) {
  const l = S.lin, p = punti(b), F = lato(S, b, 5), Q = lato(S, b, 7), A = lato(S, b, 6), P = l(0xe3b690), M = l(OCD); fronteDante(F, [2.05, 4.55, 7.6, 11.1, 14.6, 17.8, 20.4], [[0.25, 5.45], [9.5, 13.05], [16.8, 21.6]], OCD); { const pari = [[3.1, 6.8], [9.9, 13.2]]; fronteDante(Q, [1.8, 5.1, 8.5, 11.4, 13.9], [pari, [[0.2, 3], [6.9, 10.5], [12.5, 15.6]], pari], OCD); }
  A.pan(0, A.L, 6.4, CO1, 0, M); giro(S, p, 6.4, CO1, M, [5, 6, 7, 4]); for (const q of [0, 1, 2, 3]) { const f = lato(S, b, q), n = Math.floor(f.L / 3.2); for (let i = 0; i < n; i++) for (const y of [8, 12.4, 16.2]) fin(f, f.L * (i + 0.5) / n, 1.15, y, y + 2, 0.02, { per: PV, aperte: caso(q, i, y) > 0.5, n: 2 }); }
  // bow-window di pietra: mensola a imbuto, due piani di finestre, loggetta aperta con la balaustra
  const m = A.L / 2, B = [[m - 1.62, 0], [m - 0.95, 1.05], [m + 0.95, 1.05], [m + 1.62, 0]], K = (q, k, y) => A.P(m + (q[0] - m) * k, q[1] * k, y), fa = (k0, y0, k1, y1, c) => { for (let i = 0; i < 3; i++) S.quad(K(B[i], k0, y0), K(B[i + 1], k0, y0), K(B[i + 1], k1, y1), K(B[i], k1, y1), c); };
  fa(0.12, 5.7, 0.7, 6.3, sc(P, 0.8)); fa(0.7, 6.3, 1.08, 6.75, sc(P, 0.9)); fa(1.08, 6.75, 1.08, 6.95, P); fa(1, 6.95, 1, F3 + 0.1, P); for (const y of [8.2, 10.6, F2 - 0.05, 12.55, 14.85, F3]) fa(1.06, y - 0.12, 1.06, y + 0.12, sc(P, 1.05)); fa(1, F3, 0, F3 + 0.02, P);
  for (let i = 0; i < 3; i++) { const a = K(B[i], 1, 0), d = K(B[i + 1], 1, 0), f = asse(S, [a[0], a[2]], [d[0], d[2]], [A.P(m, 6, 0)[0], A.P(m, 6, 0)[2]]), w = f.L * (i === 1 ? 0.62 : 0.58); fin(f, f.L / 2, w, 8.35, 10.45, 0.02, { per: i === 1 ? 0x8fb39a : PV, dav: 0 }); fin(f, f.L / 2, w, 12.7, 14.7, 0.02, i === 2 ? { n: 2, dav: 0 } : { per: PV, dav: 0 }); if (f.L > 1) { f.balau(0.05, f.L - 0.05, -0.12, F3 + 0.12, 0.95, P, 0.26); } f.box(0, f.L, -0.3, 0, CO1 - 0.75, CO1 - 0.3, P, { s: 1 }); for (const s of [0, f.L]) f.box(s - 0.13, s + 0.13, -0.24, 0.02, F3 + 0.1, CO1 - 0.7, P, { d: 1 }); }
  fin(A, m, 1.3, F3 + 0.12, F3 + 2.7, 0.02, { per: PV, dav: 0 });
  mansarda(S, p, [0, 0, 0, 0, 0, 1, 1, 1], 0xb3a69c, [[F, [2.05, 4.55, 7.6, 11.1, 14.6, 17.8, 20.4]], [A, [m]], [Q, [1.8, 5.1, 8.5, 11.4, 13.9]]]);
}
function dante2(b, S) { const p = punti(b), F = lato(S, b, 6), w = [2.6, 6.2, 10.2, 13.8, 18, 22.8]; fronteDante(F, w, [[1.4, 7.4], [12.4, 15.2], [21.2, 24.4]], 0xe5c98c); giro(S, p, 6.6, CO1, S.lin(0xdfc084), [6, 0]); for (const q of [2, 5]) { const f = lato(S, b, q), n = Math.floor(f.L / 3.2); for (let i = 0; i < n; i++) for (const y of [8.4, 13, 17.2]) fin(f, f.L * (i + 0.5) / n, 1.15, y, y + 2, 0.02, { per: PV, aperte: caso(q, i, y) > 0.5, n: 2 }); } mansarda(S, p, [0, 0, 0, 0, 0, 1, 1], 0xb3a69c, [[F, w]]); }

// giardinetto: ghiaia bianca, vasca di ceramica a tronco di piramide rovescio con lo zampillo, siepi a palla, panchine, prato sul bordo
function giardinetto(S, fx, fz) {
  const l = S.lin, g = S.ground(fx, fz), C = [0xf0c93a, 0x2f8f7f, 0xf3ead2, 0x1f5f74, 0x8fbf4a, 0xd9762f].map(l), V1 = l(0x4a5f38), V2 = l(0x586b40), V3 = l(0x748058), LE = l(0xbdb7ab);
  manto(S, ellisse(-25.8, 782.4, 3.3, 6.6, 0.16), l(0xd9d5ca), 0.05, TR.ghiaia, 4, 0, 0.12, LE); manto(S, ellisse(fx, fz, 1.9, 1.9, 0, 14), l(0xc6ddd3), 0.09, 0, 2, 0, 0.18, l(0xcfe0d6));
  // vasca: quattro facce a disegni geometrici originali (triangoli e onde)
  const y0 = g + 0.1, H = 1.75, r0 = 0.62, r1 = 1.0, c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], rot = 0.35, pt = (i, r, y) => { const [a, b] = c4[i % 4]; return [fx + (a * Math.cos(rot) - b * Math.sin(rot)) * r, y, fz + (a * Math.sin(rot) + b * Math.cos(rot)) * r]; }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  S.trama(TR.smalto); for (let i = 0; i < 4; i++) { const a = pt(i, r0, y0), b = pt(i + 1, r0, y0), c = pt(i + 1, r1, y0 + H), d = pt(i, r1, y0 + H), Q = (u, v) => mix(mix(a, b, u), mix(d, c, u), v); for (let u = 0; u < 4; u++) for (let v = 0; v < 6; v++) { const k = (u + v * 2 + i * 3) % 6, w = i % 2 ? 0.12 * Math.sin(v * 2.1 + i) : 0, A = Q(Math.min(1, Math.max(0, u / 4 + (u ? w : 0))), v / 6), B = Q(u === 3 ? 1 : Math.min(1, (u + 1) / 4 + w), v / 6), D = Q(u ? Math.min(1, u / 4 + (u ? w : 0)) : 0, (v + 1) / 6), E = Q(u === 3 ? 1 : Math.min(1, (u + 1) / 4 + w), (v + 1) / 6); S.tri(A, B, E, C[k]); S.tri(A, E, D, C[(k + (v % 2 ? 1 : 3)) % 6]); } S.trama(TR.lastre); const e = pt(i, r1 * 1.08, y0 + H), f = pt(i + 1, r1 * 1.08, y0 + H), up = (q, h) => [q[0], q[1] + h, q[2]]; S.quad(e, f, up(f, 0.12), up(e, 0.12), l(0xd9b7a0)); S.quad(e, f, c, d, l(0xc9a590)); S.tri(up(e, 0.12), up(f, 0.12), [fx, y0 + H + 0.1, fz], l(0xa9cfd2)); S.trama(TR.smalto); }
  const AC = l(0xeef6f8); tornio(S, fx, fz, [[0.1, y0 + H + 0.1], [0.07, y0 + H + 0.5], [0.12, y0 + H + 0.62], [0, y0 + H + 0.72]], 6, AC); for (let i = 0; i < 4; i++) for (const u of [0.3, 0.7]) { const a = mix(pt(i, r1 * 1.08, 0), pt(i + 1, r1 * 1.08, 0), u), d = [(a[0] - fx) * 0.12, (a[2] - fz) * 0.12]; S.quad([a[0] - 0.02, y0 + H + 0.12, a[2] - 0.02], [a[0] + 0.02, y0 + H + 0.12, a[2] + 0.02], [a[0] + d[0] + 0.03, g + 0.1, a[2] + d[1] + 0.03], [a[0] + d[0] - 0.03, g + 0.1, a[2] + d[1] - 0.03], AC); }
  S.trama(0); S.coll.push({ c: [fx, fz, 1.15] });
  for (const [x, z, r, k] of [[-28.4, 786.6, 0.95, 0], [-27.2, 788.2, 0.75, 1], [-28.6, 778.6, 0.6, 1], [-27.7, 776.9, 0.55, 0], [-22.3, 777.8, 0.75, 2], [-21.4, 779.3, 0.72, 0], [-15.6, 781.2, 0.85, 0]]) { palla(S, x, z, r, k === 2 ? V3 : k ? V2 : V1, k === 2 ? l(0x7e8a62) : k ? V1 : V2); S.coll.push({ c: [x, z, r * 0.8] }); }
  // fascia di prato lungo il cordolo della strada e panchine: file verso la vasca e verso la via
  const bordo = [[-36.6, 797], [-31.6, 795.4], [-27.2, 793.6], [-23.8, 791.4], [-20.6, 788.6], [-18.3, 785.4], [-16.2, 781.6], [-14.2, 778], [-12.8, 774.4]], lar = 1.9; S.trama(TR.prato); for (let i = 0; i + 1 < bordo.length; i++) { const N = (k) => { const a = bordo[Math.max(0, k - 1)], b = bordo[Math.min(bordo.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }, h = (q, n, d) => { const x = q[0] - n[0] * d, z = q[1] - n[1] * d; return [x, S.ground(x, z) + 0.05, z]; }, a = bordo[i], b = bordo[i + 1], n = N(i), m = N(i + 1); for (let k = 0; k < 2; k++) S.quad(h(a, n, lar * k / 2), h(b, m, lar * k / 2), h(b, m, lar * (k + 1) / 2), h(a, n, lar * (k + 1) / 2), l(0x68774a)); } S.trama(0);
  for (const [x, z] of [[-24.2, 789.3], [-22.5, 787.6], [-21.4, 785.5], [-20.9, 783.2], [-21.2, 781.2]]) panca(S, x, z, fx, fz); for (const [x, z, a, b] of [[-30.4, 792.2, -29, 798], [-26.9, 790.9, -24, 796], [-18.9, 783.4, -13, 787]]) panca(S, x, z, a, b);
}
// isola della rotonda: corona di porfido, prato a gobba, banchetto con vasi di terracotta e margherite
function isola(S, x, z) {
  const q = S.d.pv && (S.d.pv.ro || []).find((e) => Math.hypot(e[0] - x, e[1] - z) < 6); if (q) [x, z] = q;   // rotonda rilevata (gt81): corone e prato li disegna js/pianta.js, qui solo la gobba d'erba e l'arredo
  const l = S.lin; if (q) manto(S, ellisse(x, z, 3.8, 3.8, 0, 24), l(0x6a7a4c), 0.17, TR.prato, 4, 0.38); else manto(S, ellisse(x, z, 5.45, 5.45, 0, 28), l(0x8b7469), 0.06, TR.pietra, 3, 0.05, 0.1, l(0xbcb7ad)); if (!q) manto(S, ellisse(x, z, 4.3, 4.3, 0, 24), l(0x6a7a4c), 0.13, TR.prato, 4, 0.42, 0.06, l(0xb0aa9e));
  const T = l(0xc0683f), T2 = l(0xd07d50), g = S.ground(x, z) + 0.5, F = asse(S, [x, z], [x + 0.86, z + 0.5], [x - 0.5, z + 1]), W = l(0x6d5038); S.trama(TR.legno); F.box(-1.3, 1.3, -0.3, 0.3, g + 0.78, g + 0.88, W, { s: 1, d: 1 }); for (const s of [-1.2, 0, 1.2]) for (const t of [-0.24, 0.24]) F.box(s - 0.05, s + 0.05, t - 0.05, t + 0.05, g - 0.3, g + 0.78, W, { d: 1 }); F.box(-1.25, 1.25, -0.26, 0.26, g + 0.22, g + 0.28, W, { s: 1, d: 1 }); S.trama(TR.smalto);
  const vaso = (s, t, y, k, h) => { const c = F.P(s, t, 0); tornio(S, c[0], c[2], h ? [[0.14 * k, y], [0.3 * k, y + 0.35 * k], [0.32 * k, y + 0.62 * k], [0.14 * k, y + 0.95 * k], [0.12 * k, y + 1.08 * k], [0.2 * k, y + 1.18 * k], [0, y + 1.1 * k]] : [[0.26 * k, y], [0.42 * k, y + 0.2 * k], [0.45 * k, y + 0.42 * k], [0.36 * k, y + 0.5 * k], [0.42 * k, y + 0.56 * k], [0, y + 0.5 * k]], 10, T, T2); };
  vaso(-0.75, 0, g + 0.88, 0.95, 1); vaso(0.4, 0, g + 0.88, 0.9, 0); vaso(1.75, 0.55, g - 0.2, 1.25, 1); S.trama(0); S.coll.push({ c: [x, z, 1.4] });
  const M = l(0xf0d13c), B = l(0xf3efe2); for (let i = 0; i < 46; i++) { const a = caso(i, 1) * 2 * PI, r = 1.7 + caso(i, 2) * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, y = S.ground(X, Z) + 0.15 + 0.42 * (1 - r * r / 18.5); S.post(X, Z, 0.045, y, y + 0.13, i % 3 ? M : B); }
}

// ------------------------------------------------------------------ chiesa con la cupola verde e la statua in cima, campanile moderno
const CUP = [88.66, 797];
function cupola(b, S) {
  const { lin } = S, [x, z] = CUP, M = lin(0xd6cba9), M2 = lin(0xc2b590), C = lin(0x9cc79c), C2 = lin(0xa8d0a4), V = lin(0x23282b), W = lin(0xcfc9b8), N = 32, y0 = b.y1 - 1.2, r = 7.35, yb = 29.6;
  tornio(S, x, z, [[r + 0.5, y0], [r + 0.5, 20.1], [r + 0.15, 20.4], [r, 20.5], [r, 23.1], [r + 0.22, 23.15], [r + 0.22, 23.5], [r, 23.55], [r, 28.3], [r + 0.2, 28.4], [r + 0.55, 28.75], [r + 0.55, 29.1], [r + 0.15, 29.15], [r + 0.15, yb]], N, M);
  // sedici archetti nel tamburo, uno sì e uno no col vetro, e lesene
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * 2 * PI, n = [Math.cos(a), Math.sin(a)], u = [-n[1], n[0]], o = [x + n[0] * (r + 0.02), z + n[1] * (r + 0.02)], F = asse(S, o, [o[0] + u[0], o[1] + u[1]], [o[0] + n[0], o[1] + n[1]]); F.arco(0, 1.15, 24.4, 27, 0.02, i % 2 ? sc(M2, 0.9) : V, 0.2, W, 0.14, 8); if (!(i % 2)) { F.pan(-0.03, 0.03, 24.4, 26.9, 0.06, W); F.pan(-0.55, 0.55, 25.6, 25.67, 0.06, W); } const a2 = i / 16 * 2 * PI, m = [Math.cos(a2), Math.sin(a2)], q = [x + m[0] * r, z + m[1] * r], G = asse(S, q, [q[0] - m[1], q[1] + m[0]], [q[0] + m[0], q[1] + m[1]]); G.box(-0.22, 0.22, -0.2, 0.14, 23.5, 28.35, M2); }
  // calotta di rame a costoloni, piedistallo, statua velata generica
  const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI / 2 * 0.955; p.push([Math.cos(a) * (r + 0.1), yb + Math.sin(a) * 7.7]); } tornio(S, x, z, p, N, C, C2); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; for (let j = 0; j < 9; j++) { const e = p[j], f = p[j + 1], w = 0.09, P = (q, d, h) => [x + Math.cos(a) * (q[0] + h) - Math.sin(a) * d, q[1] + h * 0.6, z + Math.sin(a) * (q[0] + h) + Math.cos(a) * d]; S.quad(P(e, -w, 0.09), P(e, w, 0.09), P(f, w, 0.09), P(f, -w, 0.09), sc(C, 0.86)); } }
  const t = yb + 7.55; tornio(S, x, z, [[0.95, t - 0.2], [1.05, t + 0.15], [0.7, t + 0.3], [0.55, t + 1.1], [0.75, t + 1.25], [0.75, t + 1.4], [0, t + 1.41]], 10, W); const F = asse(S, [x, z], [x + 0.4, z + 0.92], [x - 1, z]); F.statua(0, 0, t + 1.4, 3.1, lin(0xc7bfae), 1);
}
function campanile(b, S) {
  const { lin } = S, p = punti(b), M = lin(0xd9c7a2), M2 = lin(0xc7b48d), V = lin(0x2c2b29), h0 = b.y0 + 3.4, q = [p[0], p[1], p[2], [79.2, 766.6]], y1 = 27.4; giro(S, q, h0 - 0.2, 21.6, M); piano(S, q, 21.6, M2); piano(S, p, h0 + 0.1, M2); giro(S, p, h0 - 0.4, h0 + 0.1, M2);
  // cella aperta: quattro spalle, architrave, campane, copertina piana
  for (let i = 0; i < 4; i++) { const a = q[i], c = q[(i + 1) % 4], F = asse(S, a, c, [82.4 + ((a[0] + c[0]) / 2 - 82.4) * 3, 768 + ((a[1] + c[1]) / 2 - 768) * 3]); for (const [s0, s1] of [[0, 0.85], [F.L - 0.85, F.L]]) F.box(s0, s1, -0.85, 0, 21.6, 25.6, M, { d: 1 }); F.box(0, F.L, -0.85, 0, 25.6, y1, M, { s: 1, d: 1 }); F.box(0.85, F.L - 0.85, -0.3, -0.1, 23.1, 23.4, M2, { s: 1, d: 1 }); for (const s of [F.L * 0.35, F.L * 0.65]) F.pan(s - 0.06, s + 0.06, 4 + h0, 20, 0.03, M2); }
  soletta(S, allarga(q, 0.3), y1, y1 + 0.22, lin(0xe4dcc8)); const c = [82.4, 768]; for (const d of [-1, 1]) tornio(S, c[0] + d, c[1] + d * 0.3, [[0.62, 22.9], [0.42, 23.4], [0.3, 24.1], [0, 24.3]], 9, lin(0x5d6f58)); asse(S, [c[0] - 2.4, c[1] - 0.72], [c[0] + 2.4, c[1] + 0.72], [c[0], c[1] + 5]).box(0, 5, -0.06, 0.06, 24.25, 24.4, V, { s: 1, d: 1 });
}

// ------------------------------------------------------------------ lungomare: piazzale sul mare, padiglione, bagni, palazzi colorati
function scatolaMuro(S, a, b, h, hw, c, cc, giu = 0.6) { const F = asse(S, a, b, [a[0], a[1] - 1e3]), y = Math.min(S.ground(...a), S.ground(...b)); F.box(0, F.L, -hw, hw, y - giu, y + h, c, { d: 1 }); if (cc) F.box(-0.04, F.L + 0.04, -hw - 0.05, hw + 0.05, y + h, y + h + 0.1, cc, { s: 1, d: 1 }); S.coll.push({ seg: [...a, ...b], y: y - giu, h: h + giu + 0.1, ya: y + h, yb: y + h, hw }); return F; }
function lungomare(S) {
  const l = S.lin, AS = l(0x66676a), g = (x, z) => S.ground(x, z);
  // asfalto fino al muro verso la spiaggia (il muro e la ringhiera li fa js/salti.js)
  { const M = [[-199, 926.8], [-193, 926.5], [-181, 925.4], [-161, 923.5], [-150, 922.4], [-146.6, 920], [-81.5, 920]], fine = (x) => { for (let i = 1; i < M.length; i++) if (x <= M[i][0]) { const [a, b] = M[i - 1], [c, d] = M[i]; return b + (d - b) * (x - a) / (c - a); } return 920; }, h = (x, z) => [x, g(x, z) + 0.03, z], X = []; for (let x = -199; x < -81.6; x += 2.5) X.push(x); X.push(-81.5); S.trama(TR.asfalto);
    for (let i = 0; i + 1 < X.length; i++) { const a = X[i], b = X[i + 1], z0 = a < -122.5 ? 905 : 902.5, n = 7, A = (k) => h(a, z0 + (fine(a) - z0) * k / n), B = (k) => h(b, z0 + (fine(b) - z0) * k / n); for (let k = 0; k < n; k++) { S.tri(A(k), A(k + 1), B(k), AS); S.tri(B(k), A(k + 1), B(k + 1), AS); } } S.trama(0); }
  // aiuola tonda: corona di mattoni rosati, terra, cespugli (le palme sono fra gli alberi della mappa)
  { const x = -85.5, z = 914.6, y = g(x, z), M = l(0xd39a80); S.trama(TR.mattoni); tornio(S, x, z, [[2.45, y - 0.3], [2.45, y + 0.5], [2.1, y + 0.5], [2.1, y + 0.42]], 20, M); S.trama(TR.prato); tornio(S, x, z, [[2.12, y + 0.42], [0, y + 0.55]], 16, l(0x6f7a45)); S.trama(0); S.coll.push({ c: [x, z, 2.45] }); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.45 + 0.25 * caso(i, 4); palla(S, x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5, r, l(0x465a38), l(0x566844), y + 0.45); } }
  // pennoni bianchi, due con la bandiera (tinte unite)
  [[-111.4, 918.9, 0], [-108.9, 918.9, 0], [-106.3, 918.9, 0x33475f], [-103.7, 918.9, 0x3f9fc4]].forEach(([x, z, c], i) => { const y = g(x, z); tornio(S, x, z, [[0.07, y], [0.045, y + 8]], 6, l(0xeeeeea)); tornio(S, x, z, [[0, y + 8], [0.08, y + 8.06], [0, y + 8.16]], 6, l(0xd8d8d2)); S.coll.push({ c: [x, z, 0.12] }); if (c) { const F = asse(S, [x, z], [x + 0.9, z + 0.4], [x, z + 1]); for (let k = 0; k < 5; k++) { const t = (q) => 0.13 * Math.sin(q * 1.7 + i), a = 0.06 + k * 0.17, b = a + 0.17; S.quad(F.P(a, t(k), y + 5.4 - k * 0.12), F.P(b, t(k + 1), y + 5.4 - (k + 1) * 0.12), F.P(b, t(k + 1), y + 7.7 - (k + 1) * 0.3), F.P(a, t(k), y + 7.7 - k * 0.3), sc(l(c), 1 - 0.12 * (k % 2))); } } });
  // portale giallo arancio con la scritta neutra, cancello a sbarre, muro bianco verso i bagni
  { const F = asse(S, [-112.6, 918.5], [-114.6, 918.6], [-114, 900]), y = g(-113.6, 917.6), O = l(0xe9a12c), O2 = l(0xd98a26), D = l(0x6e5a3a), I = l(0xc9cbc9); for (const s of [-0.62, 1.98]) { F.box(s, s + 0.66, -0.3, 0.3, y - 1, y + 2.35, O, { d: 1 }); for (const h of [0.75, 1.25, 1.75]) { F.box(s + 0.17, s + 0.49, 0.3, 0.33, y + h, y + h + 0.36, l(0xb98a3c)); F.pan(s + 0.22, s + 0.44, y + h + 0.05, y + h + 0.31, 0.336, O2); } urto(S, F, s, s + 0.66, -0.3, 0.3, y - 1, y + 3); } F.box(-0.66, 2.68, -0.32, 0.32, y + 2.35, y + 3.05, O, { s: 1, d: 1 }); scritta(F, 'BAGNI', 0.12, 0.335, y + 2.5, 0.4, D); for (const q of [0.07, 1.95]) { for (let i = 0; i <= 6; i++) F.box(q - 0.012, q + 0.012, -0.36 - i * 0.145, -0.336 - i * 0.145, y + 0.1, y + 2.1, I); for (const h of [0.1, 1.1, 2.08]) F.box(q - 0.02, q + 0.02, -1.25, -0.32, y + h, y + h + 0.05, I, { s: 1, d: 1 }); } }   // (gt87) ante aperte verso la scala dei bagni
  scatolaMuro(S, [-121.6, 918.9], [-115.2, 918.65], 1.35, 0.16, l(0xefece6), l(0xdba494), 1.5);
  // lungo i posteggi: panchine verso il mare, dissuasori di graniglia, vasche coi cespugli
  for (const x of [-114, -108.6, -101.5, -95]) panca(S, x, 905.6, x + 0.3, 915); const GR = l(0xcfc4ae); for (const x of [-116, -110.9, -104, -98, -92]) { const y = g(x, 905.7); tornio(S, x, 905.7, [[0.3, y - 0.1], [0.28, y + 0.12], [0.2, y + 0.16], [0.19, y + 0.62], [0.12, y + 0.74], [0, y + 0.78]], 10, GR); S.coll.push({ c: [x, 905.7, 0.28] }); }
  for (const x of [-111.9, -106.2, -99.8]) { const y = g(x, 905.6), F = asse(S, [x - 0.8, 905.6], [x + 0.8, 905.6], [x, 920]); F.box(0, 1.6, -0.32, 0.32, y - 0.1, y + 0.55, GR, { d: 1 }); F.box(-0.05, 1.65, -0.37, 0.37, y + 0.42, y + 0.55, sc(GR, 1.06), { s: 1, d: 1 }); urto(S, F, 0, 1.6, -0.35, 0.35, y - 0.2, y + 0.7); for (const s of [0.35, 0.85, 1.3]) { const p = F.P(s, 0, 0); palla(S, p[0], p[2], 0.33, l(0x5b6a33), l(0x7c7a45), y + 0.5); } }
}
// tetto a padiglione su pianta rettangolare in un asse: gronda da s0 a s1 e da t0 a t1, colmo lungo s
function padiglione(F, s0, s1, t0, t1, y0, y1, c, cg, rientro) { const { S } = F, m = (t0 + t1) / 2, r = rientro ?? Math.min((t1 - t0) / 2, (s1 - s0) / 2 - 0.01), a = [s0, t0], b = [s1, t0], d = [s1, t1], e = [s0, t1], P = (q, y) => F.P(q[0], q[1], y), A = [s0 + r, m], B = [s1 - r, m]; S.trama(TR.coppi); S.quad(P(e, y0), P(d, y0), P(B, y1), P(A, y1), c); S.quad(P(b, y0), P(a, y0), P(A, y1), P(B, y1), c); S.tri(P(a, y0), P(e, y0), P(A, y1), c); S.tri(P(d, y0), P(b, y0), P(B, y1), c); S.trama(0); F.box(s0, s1, t0, t1, y0 - 0.3, y0, cg, { s: 1, d: 1 }); }
// casetta in mezzo al parcheggio, misurata su otto scatti (gt84): muri gialli bordati di rosa, archi rientrati col davanzale basso su cui ci si siede, tetto a
// capanna che sporge più di tre metri retto da saette di legno, terrazzino a ponente coi gradini e rampa lungo il lato mare. La pianta della carta tiene
// insieme muri e terrazzino. Asse sul muro nord: s da ponente a levante, t verso monte (negativo: dentro e verso mare), quote dal piazzale.
const CAS = { P: 5.9, colmo: 8.4, gronda: 4.9, falda: 6.3, capo: 0.9, sp: 0.3, terr: 1.8, lung: 1.7, h: 0.9 };
const casAsse = (S, r) => asse(S, [r[0], r[1]], [r[6], r[7]], [r[0] + (r[0] - r[2]), r[1] + (r[1] - r[3])]);
function casettaPianta(b) {   // agli ingombri i muri veri, e sopra il tetto vero
  if (b.r0) return; const r = b.r0 = b.r, F = casAsse({}, r), g = b.y0, P = (s, t, y) => F.P(s, t, g + y), q = (s, t) => { const p = F.P(s, t, 0); return [p[0], p[2]]; }, m = -CAS.P / 2, a = -CAS.capo, e = F.L + CAS.capo;
  b.r = [...q(0, 0), ...q(0, -CAS.P), ...q(F.L, -CAS.P), ...q(F.L, 0)]; b.y1 = g + 6.4;
  const V = (s, t, y) => [...P(s, t, y), s, t]; b.rv = [1, -1].flatMap((k) => { const A = V(a, m, CAS.colmo), B = V(e, m, CAS.colmo), C = V(e, m + k * CAS.falda, CAS.gronda), D = V(a, m + k * CAS.falda, CAS.gronda); return [...A, ...B, ...C, ...A, ...C, ...D]; });
}
function casettaMare(b, S) {
  const l = S.lin, r = b.r0, g = b.y0, F = casAsse(S, r), L = F.L, { P: W, colmo: K, gronda: E, falda: B, capo: O, sp: Q, terr: TE, lung: TL, h: H } = CAS, m = -W / 2, pend = (K - E) / B, su = (t) => g + K - Math.abs(t - m) * pend, sotto = (t) => su(t) - Q;
  const G = sc(l(0xecd193), 1.5), R = sc(l(0xdc9096), 1.35), R2 = sc(R, 0.86), LE = l(0x3b2d25), TA = l(0x2f2620), ME = l(0xa3a5a6), PI_ = l(0x9b9a94), NE = l(0x23282a), VE = l(0x232c33), SO = l(0x55524e);
  const c = (s, t) => { const p = F.P(s, t, 0); return [p[0], p[2]]; }, fuori = (s, t) => c(s, t);
  const Nd = asse(S, c(0, 0), c(L, 0), fuori(0, 9)), Sd = asse(S, c(0, -W), c(L, -W), fuori(0, -99)), O_ = asse(S, c(0, 0), c(0, -W), fuori(-9, 0)), Es = asse(S, c(L, 0), c(L, -W), fuori(L + 9, 0));   // i quattro muri visti da fuori
  const N = 12, SPA = 0.55;
  // muro col vano vero: vani = { s, w, y0, y1, d } (arco in cima, d = quanto rientra), cima = quota di sopra lungo s
  const muro = (f, len, v, cima, cr = R2) => {
    const { s, w, y0, y1, d } = v, q = f.curva(s, w, g + y0, g + y1, N), a = s - w / 2, e = s + w / 2, col = (s0, s1, y) => S.quad(f.P(s0, 0, y), f.P(s1, 0, y), f.P(s1, 0, cima(s1)), f.P(s0, 0, cima(s0)), G);
    col(0, a, g - 1); col(e, len, g - 1); f.pan(a, e, g - 1, g + y0, 0, R);
    for (let k = 1; k + 2 < q.length; k++) S.quad(f.P(q[k][0], 0, q[k][1]), f.P(q[k + 1][0], 0, q[k + 1][1]), f.P(q[k + 1][0], 0, cima(q[k + 1][0])), f.P(q[k][0], 0, cima(q[k][0])), G);
    for (let k = 0; k + 1 < q.length; k++) S.quad(f.P(q[k][0], 0, q[k][1]), f.P(q[k + 1][0], 0, q[k + 1][1]), f.P(q[k + 1][0], -d, q[k + 1][1]), f.P(q[k][0], -d, q[k][1]), cr);   // mazzetta
  };
  // cornice rosa in rilievo attorno al vano, piedritti fino a terra
  const cornice = (f, s, w, y0, y1, k = SPA, sp = 0.07) => { const i = f.curva(s, w, g + y0, g + y1, N), e = f.curva(s, w + k * 2, g + y0, g + y1 + k, N); for (let q = 0; q + 1 < i.length; q++) { S.quad(f.P(i[q][0], sp, i[q][1]), f.P(i[q + 1][0], sp, i[q + 1][1]), f.P(e[q + 1][0], sp, e[q + 1][1]), f.P(e[q][0], sp, e[q][1]), R); S.quad(f.P(e[q][0], 0, e[q][1]), f.P(e[q + 1][0], 0, e[q + 1][1]), f.P(e[q + 1][0], sp, e[q + 1][1]), f.P(e[q][0], sp, e[q][1]), R); S.quad(f.P(i[q][0], 0, i[q][1]), f.P(i[q + 1][0], 0, i[q + 1][1]), f.P(i[q + 1][0], sp, i[q + 1][1]), f.P(i[q][0], sp, i[q][1]), R2); } };
  const vetro = (f, s, w, y0, y1, t, k = 0.3) => { S.trama(TR.vetro + k); f.pan(s - w / 2, s + w / 2, g + y0, g + y1, t, VE); S.trama(0); };
  // un lato lungo: arco grande rientrato, davanzale basso di pietra, vetrata con le tende o porta a vetri, lunetta scura
  const lungo = (f, y0, porta) => {
    const s = L / 2, w = 2.15, d = 0.5, y1 = 5.1, i = -d, yv = 3.65; muro(f, L, { s, w, y0, y1, d }, () => sotto(0));
    cornice(f, s, w, y0, y1); f.box(s - w / 2 - SPA, s + w / 2 + SPA, 0, 0.07, g - 1, g + y0, R);
    f.poli(f.curva(s, w, g + yv, g + y1, N), i + 0.01, l(0x1d2022)); S.trama(TR.vetro + 0.86); f.poli(f.curva(s, w - 0.3, g + yv + 0.2, g + y1 - 0.15, N), i + 0.03, VE); S.trama(0); for (const e of [-0.36, 0.36]) f.box(s + e - 0.025, s + e + 0.025, i, i + 0.06, g + yv + 0.1, g + y1 - 0.25, NE);
    vetro(f, s, w, y0, yv, i, 0.35); for (const e of [-w / 2 + 0.04, porta ? 0 : -w / 6, porta ? 0 : w / 6, w / 2 - 0.04]) f.box(s + e - 0.035, s + e + 0.035, i, i + 0.07, g + y0, g + yv, NE); f.box(s - w / 2, s + w / 2, i, i + 0.08, g + yv - 0.05, g + yv + 0.06, NE, { s: 1 }); f.box(s - w / 2, s + w / 2, i, i + 0.07, g + y0, g + y0 + 0.09, NE);
    if (porta) { f.box(s - w / 2, s + w / 2, i, i + 0.07, g + y0 + 0.95, g + y0 + 1.03, NE); for (const e of [-0.14, 0.14]) f.box(s + e - 0.02, s + e + 0.02, i + 0.07, i + 0.12, g + y0 + 0.8, g + y0 + 1.25, ME); }
    else { const T = l(0xc9cbc4); for (const [a, e] of [[-0.32, 0.12], [0.2, 0.62], [0.68, 1.0]]) for (let x = a, k = 0; x < e - 0.01; x += 0.09, k++) f.pan(s + x, s + Math.min(e, x + 0.09), g + y0 + 0.12, g + yv - 0.06, i + 0.02 + (k % 2) * 0.012, sc(T, k % 2 ? 0.82 : 1)); f.box(s - w / 2 - 0.12, s + w / 2 + 0.12, -d, 0.13, g + y0 - 0.07, g + y0 + 0.005, SO, { s: 1 }); }   // il davanzale su cui ci si siede
    // fascia a mezza altezza e sotto il tetto, zoccolo
    for (const [a, e] of [[0, s - w / 2 - SPA], [s + w / 2 + SPA, L]]) { f.box(a, e, 0, 0.05, g + 3.95, g + 4.2, R, { s: 1 }); f.box(a, e, 0, 0.05, g - 1, g + 0.85, R); } f.box(0, L, 0, 0.04, sotto(0) - 0.3, sotto(0), R, { s: 1 });
    // saette di legno
    for (const q of [0.15, 3.3, L - 3.3, L - 0.15]) { const h = 0.09, a = [0.02, g + 4.2], z = [1.8, sotto(1.8)], k = 0.24; for (const e of [-h, h]) S.quad(f.P(q + e, a[0], a[1]), f.P(q + e, z[0], z[1] - k * 0.5), f.P(q + e, z[0], z[1] + 0.05), f.P(q + e, a[0], a[1] + k), LE); S.quad(f.P(q - h, a[0], a[1]), f.P(q + h, a[0], a[1]), f.P(q + h, z[0], z[1] - k * 0.5), f.P(q - h, z[0], z[1] - k * 0.5), sc(LE, 0.8)); S.quad(f.P(q - h, a[0], a[1] + k), f.P(q + h, a[0], a[1] + k), f.P(q + h, z[0], z[1] + 0.05), f.P(q - h, z[0], z[1] + 0.05), sc(LE, 1.15)); }
  };
  lungo(Nd, 0.95, 0); lungo(Sd, 0.52, 1);
  // un frontone: porta al centro sotto la fascia, lunetta sopra, bordo rosa che segue le falde
  const corto = (f, y0, levante) => {
    const s = W / 2, w = 1.0, cima = (q) => sotto(-q), rr = 0.5; f.pan(0, s - w / 2, g - 1, g + 3.95, 0, G); f.pan(s + w / 2, W, g - 1, g + 3.95, 0, G); f.pan(s - w / 2, s + w / 2, g - 1, g + y0, 0, R); f.pan(s - w / 2, s + w / 2, g + 3.55, g + 3.95, 0, R);
    for (const [a, e] of [[0, s], [s, W]]) { S.quad(f.P(a, 0, g + 3.95), f.P(e, 0, g + 3.95), f.P(e, 0, cima(e)), f.P(a, 0, cima(a)), G); S.quad(f.P(a, 0.05, cima(a) - 0.42), f.P(e, 0.05, cima(e) - 0.42), f.P(e, 0.05, cima(e)), f.P(a, 0.05, cima(a)), R); S.quad(f.P(a, 0, cima(a) - 0.42), f.P(e, 0, cima(e) - 0.42), f.P(e, 0.05, cima(e) - 0.42), f.P(a, 0.05, cima(a) - 0.42), R2); }
    for (const e of [-w / 2, w / 2]) S.quad(f.P(s + e, 0, g + y0), f.P(s + e, -0.3, g + y0), f.P(s + e, -0.3, g + 3.55), f.P(s + e, 0, g + 3.55), R2); S.quad(f.P(s - w / 2, 0, g + 3.55), f.P(s + w / 2, 0, g + 3.55), f.P(s + w / 2, -0.3, g + 3.55), f.P(s - w / 2, -0.3, g + 3.55), R2);
    vetro(f, s, w, y0, 3.55, -0.3, levante ? 0.9 : 0.4); const T = levante ? l(0xd8d8d2) : NE; for (const e of [-w / 2 + 0.05, w / 2 - 0.05]) f.box(s + e - 0.05, s + e + 0.05, -0.3, -0.23, g + y0, g + 3.55, T); for (const y of [y0, y0 + 0.95, 3.45]) f.box(s - w / 2, s + w / 2, -0.3, -0.23, g + y, g + y + 0.1, T, { s: 1 }); if (levante) f.box(s - 0.03, s + 0.03, -0.3, -0.23, g + y0, g + 3.5, T);
    for (const e of [-1, 1]) { const a = s + e * (w / 2), z = a + e * 0.42; f.box(Math.min(a, z), Math.max(a, z), 0, 0.07, g + (levante ? -1 : 0.6), g + 3.95, R); } f.box(s - w / 2, s + w / 2, 0, 0.07, g + 3.55, g + 3.95, R, { s: 1 });
    f.box(0, W, 0, 0.055, g + 3.95, g + 4.22, R, { s: 1 }); f.box(0, W, 0, 0.05, g - 1, g + 0.85, R);
    const L0 = f.curva(s, rr * 2, g + 4.22, g + 4.22 + rr, 10), L1 = f.curva(s, rr * 2 + 0.62, g + 4.22, g + 4.22 + rr + 0.31, 10); f.poli(L0, 0.015, l(0x1b1e20)); S.trama(TR.vetro + 0.8); f.poli(f.curva(s, 0.84, g + 4.27, g + 4.66, 10), 0.02, VE); S.trama(0); f.box(s - 0.02, s + 0.02, 0.015, 0.05, g + 4.22, g + 4.7, NE);
    for (let q = 1; q + 2 < L0.length; q++) { S.quad(f.P(L0[q][0], 0.07, L0[q][1]), f.P(L0[q + 1][0], 0.07, L0[q + 1][1]), f.P(L1[q + 1][0], 0.07, L1[q + 1][1]), f.P(L1[q][0], 0.07, L1[q][1]), R); S.quad(f.P(L1[q][0], 0, L1[q][1]), f.P(L1[q + 1][0], 0, L1[q + 1][1]), f.P(L1[q + 1][0], 0.07, L1[q + 1][1]), f.P(L1[q][0], 0.07, L1[q][1]), R); S.quad(f.P(L0[q][0], 0.015, L0[q][1]), f.P(L0[q + 1][0], 0.015, L0[q + 1][1]), f.P(L0[q + 1][0], 0.07, L0[q + 1][1]), f.P(L0[q][0], 0.07, L0[q][1]), R2); }
    // faretto, targhetta della via e, a ponente, il pannello di ceramica (disegno a tasselli, generico)
    f.box(s - 0.02, s + 0.02, 0.01, 0.03, g + 5.06, g + 6.1, NE); f.box(s - 0.16, s + 0.16, 0.06, 0.32, g + 6.05, g + 6.26, NE, { s: 1 }); f.pan(s - 0.13, s + 0.13, g + 6.08, g + 6.23, 0.325, l(0xd9dcd8)); const st = levante ? s - 1.75 : s - 2.2; f.box(st - 0.2, st + 0.2, 0, 0.03, g + 3.2, g + 3.42, l(0xf0efe8));
    if (!levante) { const a = s + 1.15, z = s + 2.5, y2 = 2.6, y3 = 3.36, C = [0x3f6fa8, 0xd9b23c, 0x4d8a57, 0xc9573f, 0xe8dcc0]; f.box(a, z, 0, 0.05, g + y2, g + y3, l(0xe9e6da)); for (let i = 0; i < 12; i++) for (const y of [y2 + 0.05, y3 - 0.05]) f.pan(a + 0.03 + i * 0.108, a + 0.13 + i * 0.108, g + y - 0.045, g + y + 0.045, 0.055, l(C[Math.floor(caso(i, y) * 5)])); for (let i = 0; i < 6; i++) for (const x of [a + 0.06, z - 0.06]) f.pan(x - 0.05, x + 0.05, g + y2 + 0.11 + i * 0.09, g + y2 + 0.19 + i * 0.09, 0.055, l(C[Math.floor(caso(x, i) * 5)])); for (let i = 0; i < 5; i++) f.pan(a + 0.2, z - 0.2 - caso(i) * 0.25, g + y3 - 0.21 - i * 0.09, g + y3 - 0.18 - i * 0.09, 0.055, l(0x7d8798)); }
    else { for (const y of [y0 + 0.08, y0 + 0.98]) f.box(s - w / 2, s + w / 2, 0.1, 0.13, g + y, g + y + 0.04, NE, { s: 1, d: 1 }); for (let i = 0; i <= 8; i++) f.box(s - w / 2 + i * w / 8 - 0.01, s - w / 2 + i * w / 8 + 0.01, 0.1, 0.13, g + y0 + 0.08, g + y0 + 1, NE, { d: 1 }); }
  };
  corto(O_, H, 0); corto(Es, 0.85, 1);
  // tetto: manto di coppi, fascia di lamiera grigia tutt'attorno, sotto il tavolato scuro con gli arcarecci
  const a = -O, e = L + O, Z = c; for (const k of [1, -1]) {
    const t1 = m + k * B, n = 6; S.trama(TR.coppi); S.quad(F.P(a, m, su(m)), F.P(e, m, su(m)), F.P(e, t1, su(t1)), F.P(a, t1, su(t1)), l(0xb9694c)); S.trama(TR.doghe); S.quad(F.P(a, m, sotto(m)), F.P(e, m, sotto(m)), F.P(e, t1, sotto(t1)), F.P(a, t1, sotto(t1)), TA); S.trama(0);
    S.quad(F.P(a, t1, sotto(t1)), F.P(e, t1, sotto(t1)), F.P(e, t1, su(t1) + 0.03), F.P(a, t1, su(t1) + 0.03), ME); for (const s of [a, e]) S.quad(F.P(s, m, sotto(m)), F.P(s, t1, sotto(t1)), F.P(s, t1, su(t1) + 0.03), F.P(s, m, su(m) + 0.03), ME);
    F.box(a, e, Math.min(t1, t1 + k * 0.13), Math.max(t1, t1 + k * 0.13), su(t1) - 0.14, su(t1) - 0.02, sc(ME, 0.92), { s: 1, d: 1 });   // canale di gronda
    for (let i = 0; i < 9; i++) { const t = m + k * (0.35 + i * (B - 0.6) / 8), y = sotto(t), dentro = Math.abs(t - m) < W / 2 - 0.05, h = 0.17; for (const [p, q] of dentro ? [[a + 0.04, 0.02], [L - 0.02, e - 0.04]] : [[a + 0.04, e - 0.04]]) F.box(p, q, t - 0.055, t + 0.055, y - h, y + 0.03, LE, { s: 1, d: 1 }); }
  }
  F.box(a, e, m - 0.12, m + 0.12, su(m) - 0.03, su(m) + 0.07, l(0xa85a41), { d: 1 });   // colmo
  // pluviali: dalla gronda al muro e giù
  const tubo = (p, q, k = 0.045) => { const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], o = Math.abs(v[1]) > 2 ? [[k, 0, 0], [0, 0, k]] : [[k, 0, 0], [0, k, 0]], A = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [0, 1, 2].map((x) => o[0][x] * i + o[1][x] * j)); for (let i = 0; i < 4; i++) { const u = A[i], w = A[(i + 1) % 4], f = (z, d) => [z[0] + d[0], z[1] + d[1], z[2] + d[2]]; S.quad(f(p, u), f(p, w), f(q, w), f(q, u), ME); } };
  for (const [f, s] of [[Nd, 0.32], [Sd, L - 0.3]]) { tubo(f.P(s, B - W / 2, g + E - 0.15), f.P(s, 0.1, g + 4.05)); tubo(f.P(s, 0.1, g + 4.1), f.P(s, 0.1, g - 0.2)); }
  // cose appese e appoggiate: condizionatore, distributore, faretti e cassetta del defibrillatore
  Nd.box(1.15, 2.05, 0.08, 0.42, g + 4.45, g + 5.05, l(0xd6d6d0), { s: 1 }); Nd.pan(1.22, 1.75, g + 4.5, g + 5.0, 0.425, l(0x4a4d4f)); Nd.box(2.05, 2.8, 0.12, 0.82, g - 0.1, g + 1.85, l(0x26282b)); Nd.pan(2.09, 2.76, g + 0.05, g + 1.8, 0.83, l(0xe8ecee)); Nd.pan(2.09, 2.76, g + 0.05, g + 0.45, 0.835, l(0x2b6fb8)); Nd.pan(2.09, 2.76, g + 1.5, g + 1.8, 0.835, l(0x2b6fb8)); Nd.pan(2.2, 2.42, g + 0.7, g + 1.35, 0.835, l(0x4b93cf)); urto(S, Nd, 2.05, 2.8, 0, 0.82, g - 0.5, g + 1.85);
  for (const s of [L / 2 + 0.55, L / 2 + 1.9]) { Sd.box(s - 0.13, s + 0.13, 1.5, 1.72, sotto(1.6) - 0.34, sotto(1.6) - 0.12, l(0x9ea1a2), { s: 1, d: 1 }); } Sd.box(L / 2 - 2.1, L / 2 - 1.86, 0, 0.12, g + 2.0, g + 2.32, l(0x3f9a5c), { s: 1 });
  // terrazzino e rampa: muro rosa, piano di pietra grigia, copertina, ringhiera scura a croci col cerchio
  const q0 = -W - TL, ra0 = 0.6, ra1 = L + 0.25, piano = (s) => g + 0.06 + (H - 0.06) * Math.min(1, Math.max(0, (ra1 - s) / (ra1 - ra0))), GR = 1.5, y9 = g + H;
  S.trama(TR.lastre); S.quad(F.P(-TE, -GR, y9), F.P(0, -GR, y9), F.P(0, q0, y9), F.P(-TE, q0, y9), PI_); S.quad(F.P(0, -W, y9), F.P(ra0, -W, y9), F.P(ra0, q0, y9), F.P(0, q0, y9), PI_); S.quad(F.P(ra0, -W, y9), F.P(ra1, -W, piano(ra1)), F.P(ra1, q0, piano(ra1)), F.P(ra0, q0, y9), PI_); S.trama(0);
  F.box(-TE, -TE + 0.12, q0, 0.02, g - 1, y9 + 0.02, R, { d: 1 }); S.quad(F.P(-TE, q0, g - 1), F.P(ra1, q0, g - 1), F.P(ra1, q0, piano(ra1) + 0.02), F.P(ra0, q0, y9 + 0.02), R); S.tri(F.P(-TE, q0, g - 1), F.P(ra0, q0, y9 + 0.02), F.P(-TE, q0, y9 + 0.02), R);
  for (let i = 0; i < 5; i++) { const t0 = 0.05 - i * GR / 5, y = g + H * (i + 1) / 6; F.box(-TE + 0.12, 0, t0 - GR / 5 - (i > 3 ? 0.05 : 0), t0, g - 0.6, y, sc(PI_, i % 2 ? 0.96 : 1.04)); } F.pan(-TE + 0.12, 0, g + H * 5 / 6, y9, -GR, sc(PI_, 0.9));
  { const O1 = l(0xb0936a), O2 = l(0x786a60); S.trama(TR.lastre); for (let i = 0; i < 27; i++) { const s0 = -TE + i * 0.52, s1 = s0 + 0.52, P = (s, t) => { const q = F.P(s, t, 0); return [q[0], S.ground(q[0], q[2]) + 0.03, q[2]]; }; S.quad(P(s0, q0 - 1.25), P(s1, q0 - 1.25), P(s1, q0), P(s0, q0), i % 2 ? O1 : O2); } S.trama(0); }   // passatoia a fasce ocra e brune ai piedi della rampa
  // ringhiera: montanti, correnti, croce e cerchio in ogni campo; p = [s, t] dei vertici, y(s) il piano
  const ferro = (f, len, y, passo) => { const n = Math.max(1, Math.round(len / passo)), k = len / n, b = 0.014, asta = (s0, y0, s1, y1) => { const x = s1 - s0, h = y1 - y0, d = Math.hypot(x, h), u = -h / d * b, v = x / d * b; S.quad(f.P(s0 + u, 0, y0 + v), f.P(s1 + u, 0, y1 + v), f.P(s1 - u, 0, y1 - v), f.P(s0 - u, 0, y0 - v), NE); };
    S.trama(TR.metallo); for (let i = 0; i <= n; i++) { const s = i * k; f.box(s - 0.022, s + 0.022, -0.022, 0.022, y(s) - 0.02, y(s) + 1.02, NE, { d: 1 }); if (i === n) break; const z = s + k, h = (s + z) / 2, c0 = y(h) + 0.53; for (const j of [0.08, 0.98]) { S.quad(f.P(s, -0.02, y(s) + j - 0.02), f.P(z, -0.02, y(z) + j - 0.02), f.P(z, -0.02, y(z) + j + 0.025), f.P(s, -0.02, y(s) + j + 0.025), NE); S.quad(f.P(s, 0.02, y(s) + j - 0.02), f.P(z, 0.02, y(z) + j - 0.02), f.P(z, 0.02, y(z) + j + 0.025), f.P(s, 0.02, y(s) + j + 0.025), NE); S.quad(f.P(s, -0.02, y(s) + j + 0.025), f.P(z, -0.02, y(z) + j + 0.025), f.P(z, 0.02, y(z) + j + 0.025), f.P(s, 0.02, y(s) + j + 0.025), NE); }
      const rc = 0.14; for (const [xa, ya] of [[s, y(s) + 0.1], [s, y(s) + 0.96], [z, y(z) + 0.1], [z, y(z) + 0.96]]) { const x = h - xa, v = c0 - ya, d = Math.hypot(x, v), t = (d - rc) / d; asta(xa, ya, xa + x * t, ya + v * t); } for (let j = 0; j < 10; j++) { const A = j * PI / 5, C = (j + 1) * PI / 5; asta(h + Math.cos(A) * rc, c0 + Math.sin(A) * rc, h + Math.cos(C) * rc, c0 + Math.sin(C) * rc); } } S.trama(0); };
  const fO = asse(S, c(-TE + 0.06, -GR), c(-TE + 0.06, q0 + 0.06), c(-9, -GR)), fS = asse(S, c(-TE + 0.06, q0 + 0.06), c(ra1 - 0.1, q0 + 0.06), c(0, -99)), fG = asse(S, c(-TE + 0.06, 0.05), c(-TE + 0.06, -GR), c(-9, 0)), xs = (s) => s - TE + 0.06;
  ferro(fO, fO.L, () => y9, 0.92); ferro(fS, fS.L, (s) => piano(xs(s)), 0.92); { const n = (s) => g + 0.1 + (H - 0.1) * s / GR; ferro(fG, GR, n, GR); }
  urto(S, F, -TE, -TE + 0.12, q0, 0, g - 1, y9 + 1); for (let i = 0; i < 4; i++) { const s0 = -TE + (ra1 + TE) * i / 4, s1 = -TE + (ra1 + TE) * (i + 1) / 4; urto(S, F, s0, s1, q0, q0 + 0.12, g - 1, piano(s0) + 1); }
  // ci si sale: i gradini a ponente, la rampa a levante e il piano fra i due (le quote restano al mondo, una volta sola)
  const M = S.mondo; if (M && !M.casetta) { M.casetta = 1; const dir = (s0, t0, s1, t1) => { const p = c(s0, t0), q = c(s1, t1); return [p, Math.atan2(q[0] - p[0], q[1] - p[1]), Math.hypot(q[0] - p[0], q[1] - p[1])]; }, ra = (s0, t0, s1, t1, larga, y, h) => { const [p, a, l] = dir(s0, t0, s1, t1); M.addRamp({ x: p[0], z: p[1], a, L: l, W: larga, y, H: h }); };
    ra(-TE / 2, 0.1, -TE / 2, -GR, TE, g, H); ra(-TE / 2, -GR + 0.02, -TE / 2, q0, TE, y9, 0.001); ra(0, q0 + TL / 2, ra0, q0 + TL / 2, TL, y9, 0.001); ra(ra1, q0 + TL / 2, ra0 - 0.02, q0 + TL / 2, TL, g + 0.06, H - 0.06); }
}
// stabilimenti balneari: corpi bassi bianchi sotto il piano della passeggiata, terrazza con parapetto e tende a punta
const bagni = (tende) => (b, S) => { const l = S.lin, p = punti(b), W = l(0xeeece6), y1 = b.y1; giro(S, p, b.y0 - 1, y1 - 0.2, W); soletta(S, allarga(p, 0.12), y1 - 0.2, y1, l(0xdfdcd2), l(0xc9c0ae)); for (let q = 0; q < p.length; q++) { const F = lato(S, b, q); if (F.L < 1) continue; F.box(0, F.L, -0.1, -0.06, y1 + 0.95, y1 + 1, W, { s: 1, d: 1 }); F.box(0, F.L, -0.1, -0.06, y1 + 0.5, y1 + 0.54, W, { s: 1, d: 1 }); const n = Math.max(1, Math.round(F.L / 1.5)); for (let i = 0; i <= n; i++) F.box(F.L * i / n - 0.02, F.L * i / n + 0.02, -0.1, -0.06, y1, y1 + 1, W, { d: 1 }); const m = Math.floor(F.L / 1.9); if (y1 - b.y0 > 2.4) for (let i = 0; i < m; i++) F.pan(F.L * (i + 0.5) / m - 0.38, F.L * (i + 0.5) / m + 0.38, b.y0 - 0.5, b.y0 + 1.85, 0.03, l(i % 2 ? 0x4f8fb0 : 0xe6b14a)); } for (const [x, z] of tende) { const e = [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]; for (let i = 0; i < 4; i++) { const a = e[i], c = e[(i + 1) % 4]; S.tri([x + a[0], y1 + 2.2, z + a[1]], [x + c[0], y1 + 2.2, z + c[1]], [x, y1 + 3.3, z], l(0xf4f3ee)); S.post(x + a[0], z + a[1], 0.03, y1, y1 + 2.2, W); } } };
// palazzo giallo a fasce chiare, fianco cieco e terrazzi sul mare
function gialloFasce(b, S) {
  const l = S.lin, p = punti(b), G = l(0xf7c760), C = l(0xf8ecca), W = l(0xece9e0), g = b.y0 + 1, y0 = 6.1, y1 = 19.35, pi = [6.35, 9.55, 12.75, 15.95]; for (let q = 0; q < p.length; q++) { const F = lato(S, b, q); F.pan(0, F.L, y0, y1, 0, G); const sud = q === 3 || q === 4 || q === 5; for (const y of pi) F.pan(0, F.L, y - (sud ? 0.35 : 0.75), y + (sud ? 0 : 0.35), 0.015, C);
    if (!sud) { if (F.L > 6) for (const y of pi) fin(F, F.L * 0.55, 0.6, y + 1.6, y + 2.2, 0.03, { n: 1, dav: 0, buio: 1 }); continue; }
    const n = Math.max(2, Math.round(F.L / 4.8)), w = F.L / n; for (let i = 0; i < n; i++) for (const y of pi) { const s = (i + 0.5) * w; for (const e of [-1.05, 1.05]) fin(F, s + e, 1.15, y + 0.04, y + 2.35, 0.02, { n: 2, tap: caso(i, e, y) > 0.6 ? 0.7 : 0, per: caso(i, y, e) > 0.82 ? 0x3d7a52 : 0, dav: 0, ct: 0xe6e2d6 }); F.box(s - w / 2 + 0.12, s + w / 2 - 0.12, 0, 1.3, y - 0.16, y, W, { s: 1 }); ring(F, s - w / 2 + 0.16, s + w / 2 - 0.16, 0, 1.24, y, 1, l(0xd9b354), 0.21); } for (let i = 0; i <= n; i++) F.box(Math.min(F.L - 0.24, Math.max(0, i * w - 0.12)), Math.min(F.L, Math.max(0.24, i * w + 0.12)), 0, 1.32, y0, y1, G); }
  soletta(S, allarga(p, 0.75), y1, y1 + 0.28, W, l(0xa59a8c)); const o = allarga(p, -2.6); giro(S, o, y1 + 0.28, y1 + 2.9, G); soletta(S, allarga(o, 0.3), y1 + 2.9, y1 + 3.1, W, l(0xa59a8c));
}
// palazzo rosa coi cantonali chiari e il tetto a padiglione con l'abbaino
function rosaMare(b, S) { const l = S.lin, F = lato(S, b, 0), D = lato(S, b, 1).L, y = b.y1 + 0.3; const C = l(0xf3dcc4); for (let q = 0; q < 4; q++) { const f = lato(S, b, q); for (const s of [0.3, f.L - 0.3]) f.box(s - 0.3, s + 0.3, 0, 0.05, b.y0, b.y1, C); for (const h of [6.1, 9.1]) f.box(0, f.L, 0, 0.06, h, h + 0.22, C, { s: 1 }); } padiglione(F, -0.7, F.L + 0.7, -D - 0.7, 0.7, y, y + 2.6, l(0xa87a5a), l(0xe6d6bf)); const m = F.L / 2; F.box(m - 0.9, m + 0.9, -3.2, -0.9, y + 0.4, y + 2, l(0xf0c49a)); fin(F, m, 0.9, y + 0.95, y + 1.7, -0.89, { n: 2, dav: 0 }); F.estr([[m - 1.2, y + 2], [m + 1.2, y + 2], [m, y + 2.7]], -3.4, -0.6, l(0xa87a5a)); }

// ------------------------------------------------------------------ casa in mattoni con le bifore sul corso
const BIF = 0xa9604a, MAR = 0xe4dfd6;
// finestra ad arco incorniciata di mattoni: n luci divise da colonnine, lunetta intonacata, denti attorno; per = persiane aperte
function bifora(F, s, w, y0, y1, n, o = {}) {
  const { S } = F, l = S.lin, M = l(o.m ?? BIF), W = l(0xeae5da), h = Math.min(w / 2, y1 - y0), g = 0.26, yi = y1 - h + w * 0.12;
  F.poli(F.curva(s, w, y0, y1, 10), 0.02, n > 1 || o.lun ? W : M); S.trama(o.m ? 0 : TR.mattoni); const a = F.curva(s, w, y0, y1, 10), b = F.curva(s, w + g * 2, y0, y1 + g, 10), t = 0.07;
  for (let k = o.pied ? 0 : 1; k + 1 < a.length - (o.pied ? 0 : 1); k++) { S.quad(F.P(a[k][0], t, a[k][1]), F.P(a[k + 1][0], t, a[k + 1][1]), F.P(b[k + 1][0], t, b[k + 1][1]), F.P(b[k][0], t, b[k][1]), sc(M, 0.88)); S.quad(F.P(a[k][0], 0, a[k][1]), F.P(a[k + 1][0], 0, a[k + 1][1]), F.P(a[k + 1][0], t, a[k + 1][1]), F.P(a[k][0], t, a[k][1]), sc(M, 0.6)); }
  S.trama(0); const R = w / 2 + g + 0.05, D = sc(M, 0.55); if (!o.m) for (let i = 0; i <= 14; i++) { const e = PI * i / 14, c = Math.cos(e), q = Math.sin(e), x = s + c * R, y = y1 - h + q * (h + g + 0.05), d = 0.045; F.poli([[x - q * d, y + c * d], [x + q * d, y - c * d], [x + q * d + c * 0.13, y - c * d + q * 0.13], [x - q * d + c * 0.13, y + c * d + q * 0.13]], 0.012, D); }
  if (o.denti) for (let y = y1 - h - 0.24; y > y0; y -= 0.24) for (const e of [-1, 1]) F.pan(s + e * (R + 0.065) - 0.065, s + e * (R + 0.065) + 0.065, y, y + 0.09, 0.012, D);
  const luci = n === 3 ? [[-0.36, 0.2], [0, 0.44], [0.36, 0.2]] : n === 2 ? [[-0.245, 0.4], [0.245, 0.4]] : [[0, 0.94]], x0 = y0 + 0.03;
  for (const [q, k] of luci) { const c = s + q * w, r = k * w, u = n === 1 ? y1 - 0.03 : yi + r * 0.5; F.arco(c, r, x0, u, 0.045, n === 1 ? W : l(0xe9e7e0), n > 1 ? 0.07 : 0, sc(M, 0.8), 0.05, 6); fin(F, c, r * 0.92, x0, u - r * 0.48, 0.05, { n: r > 0.7 ? 2 : 1, dav: 0, tap: o.tap && caso(c, y0) > 0.5 ? 0.6 : 0, ct: 0xc7b79c }); }
  for (const q of n === 3 ? [-0.24, 0.24] : n === 2 ? [0] : []) { F.box(s + q * w - 0.11, s + q * w + 0.11, 0.03, 0.24, yi - 0.17, yi - 0.02, l(MAR), { s: 1 }); F.colo(s + q * w, 0.13, 0.075, x0, yi - 0.16, l(MAR), 'd', 6); }
  if (o.dav !== 0) F.box(s - w / 2 - 0.22, s + w / 2 + 0.22, 0, 0.2, y0 - 0.12, y0, l(0xd2c8b6), { s: 1 }); if (o.fer) F.box(s - w / 2, s + w / 2, 0.16, 0.19, y0 + 0.36, y0 + 0.39, l(0x4a3029), { s: 1, d: 1 });
  if (o.per) for (const e of [-1, 1]) { const c = s + e * (w * 0.75 + 0.02), k = w * 0.24; S.trama(TR.doghe); F.box(c - k, c + k, 0.08, 0.14, y0, y1 - h * 0.75, l(0x4b3a32)); F.poli([[c - k, y1 - h * 0.75], [c + k, y1 - h * 0.75], [c - e * k, y1 - h * 0.2]], 0.14, l(0x4b3a32)); S.trama(0); }
}
function casaBifore(b, S) {
  const l = S.lin, p = punti(b), M = l(BIF), F = lato(S, b, 1), A = lato(S, b, 9), W = l(MAR), LE = l(0x3b2b23), T = l(0xb0694a), R = l(0x9a2f35), g = 3.2, Y = 12, K = A.P(3.62, 0, 0), k = [K[0], K[2]];
  // corpo in mattoni (senza l'aletta) e aletta bassa: mattoni sotto, intonaco rosso sopra, tetto piano
  S.trama(TR.mattoni); giro(S, [...p.slice(0, 8), k], g, Y, M); giro(S, [p[9], k, p[7], p[8]], g, 8, sc(M, 1.04), [1]); S.trama(0); giro(S, [p[9], k, p[7], p[8]], 8, 10.2, R, [1]); soletta(S, allarga([p[9], k, p[7], p[8]], 0.16), 10.2, 10.38, l(0xcfccc4), l(0x8f857b));
  F.box(-0.02, F.L + 0.02, 0, 0.05, 7.2, 7.28, sc(M, 0.7), { s: 1 }); S.trama(TR.mattoni); A.box(-0.03, 3.62, 0, 0.09, 7.95, 8.12, sc(M, 0.9), { s: 1 }); S.trama(0);
  for (const [s, y] of [[1.35, 11.0], [1.15, 10.85], [5, 9.35], [8.6, 10.75], [11.9, 10.4], [0.25, 6.6], [0.4, 6.45], [15.3, 9], [15.2, 8.85]]) F.pan(s - 0.24, s + 0.24, y, y + 0.14, 0.01, l(0xd8c9ab)); for (const y of [10.6, 10.35]) A.pan(3.64, 4.15, y, y + 0.13, 0.01, l(0xd8c9ab));
  // fronte: bifore, loggetta col balcone di marmo, arco cieco, bifore
  for (const s of [2.6, 10, 13.5]) { bifora(F, s, 1.35, 8.15, 10.35, 2, { denti: 1, fer: 1, tap: 1 }); bifora(F, s, 1.35, 4.5, 6.85, 2, { per: 1 }); } bifora(F, 6.75, 1.75, 7.5, 10.45, 3, { denti: 1, dav: 0 });
  F.poli(F.curva(8.65, 0.95, 4.5, 6.6, 10), 0.03, l(0xf0ede6)); { S.trama(TR.mattoni); const a = F.curva(8.65, 0.95, 4.5, 6.6, 10), e = F.curva(8.65, 1.25, 4.5, 6.75, 10); for (let i = 1; i + 2 < a.length; i++) S.quad(F.P(a[i][0], 0.05, a[i][1]), F.P(a[i + 1][0], 0.05, a[i + 1][1]), F.P(e[i + 1][0], 0.05, e[i + 1][1]), F.P(e[i][0], 0.05, e[i][1]), sc(M, 0.85)); S.trama(0); }
  { const s0 = 5.65, s1 = 7.85, m = 6.75, t = 1.4, yb = 4.35, yc = 5.95, yt = 6.95, r = 0.82; F.box(s0 - 0.12, s1 + 0.12, 0, t + 0.1, g, yb, l(0xb9b5ac)); F.box(s0 - 0.16, s1 + 0.16, 0, t + 0.14, yb - 0.08, yb, W, { s: 1 });
    for (const s of [s0 + 0.13, s1 - 0.13]) F.colo(s, t - 0.13, 0.095, yb, yc, W, 'i', 8); // archivolto: due pieni e i fianchi, con la volta intonacata dentro
    const arc = (P, q0, q1, r, t0, t1) => { const c = (q0 + q1) / 2, N = 10, y = (a) => yc + Math.sin(a) * r * 0.98, x = (a) => c - Math.cos(a) * r; S.trama(TR.mattoni); for (let i = 0; i < N; i++) { const a = PI * i / N, d = PI * (i + 1) / N; for (const e of [t0, t1]) S.quad(P(x(a), e, y(a)), P(x(d), e, y(d)), P(x(d), e, yt), P(x(a), e, yt), M); S.trama(0); S.quad(P(x(a), t0, y(a)), P(x(d), t0, y(d)), P(x(d), t1, y(d)), P(x(a), t1, y(a)), l(0xe6ded2)); S.trama(TR.mattoni); } for (const [a, d] of [[q0, c - r], [c + r, q1]]) for (const e of [t0, t1]) S.quad(P(a, e, yc), P(d, e, yc), P(d, e, yt), P(a, e, yt), M); S.trama(0); };
    arc(F.P, s0, s1, r, t - 0.26, t); for (const [a, d] of [[s0, s0 + 0.24], [s1 - 0.24, s1]]) arc((q, e, y) => F.P(e, q, y), 0, t, 0.42, a, d); F.box(s0, s1, 0, t, yt - 0.03, yt, l(0xe6ded2), { s: 1 });
    F.box(s0 - 0.12, s1 + 0.12, 0, t + 0.14, yt, yt + 0.12, W, { s: 1 }); F.box(s0 - 0.04, s1 + 0.04, t - 0.02, t + 0.07, yt + 0.12, 7.85, l(0xe2d2c0), { d: 1 }); for (const s of [s0 - 0.04, s1 - 0.05]) F.box(s, s + 0.09, 0, t, yt + 0.12, 7.85, l(0xe2d2c0), { d: 1 }); for (const s of [s0, s1]) F.box(s - 0.02, s + 0.02, 0, t + 0.02, 8.06, 8.1, l(0x4a3029), { s: 1 }); F.box(s0, s1, t, t + 0.04, 8.06, 8.1, l(0x4a3029), { s: 1, d: 1 }); for (const s of [s0, m, s1]) F.box(s - 0.015, s + 0.015, t, t + 0.03, 7.85, 8.08, l(0x4a3029), { d: 1 });
    // portoncino con la rosta di ferro, persiane, gradini sul fianco destro
    bifora(F, m, 1.15, yb, 6.55, 1, { dav: 0, lun: 1, per: 1 }); F.poli(F.curva(m, 1.05, 6, 6.5, 10), 0.075, l(0x3a3a3c)); for (let i = 1; i < 8; i++) { const a = PI * i / 8; F.poli([[m - 0.012, 6], [m + 0.012, 6], [m - Math.cos(a) * 0.52, 6 + Math.sin(a) * 0.49]], 0.082, l(0xd6cfc2)); }
    for (let i = 0; i < 4; i++) F.box(s1 + 0.12 + i * 0.32, s1 + 0.44 + i * 0.32, 0.1, 1.2, g, yb - 0.02 - (i + 1) * 0.16, l(0xc4bfb4)); urto(S, F, s0 - 0.12, s1 + 1.3, 0, t + 0.12, g - 0.5, yb + 0.1); for (const s of [s0 + 0.13, s1 - 0.13]) { const q = F.P(s, t - 0.13, 0); S.coll.push({ c: [q[0], q[2], 0.12] }); } }
  // striscia arretrata e aletta
  bifora(A, 4.72, 0.72, 8.15, 9.8, 1, { lun: 1, fer: 1 }); bifora(A, 4.72, 0.72, 4.5, 6.4, 1, { lun: 1, per: 1 }); A.poli(A.curva(1.84, 0.95, 9.3, 10.02, 8), 0.02, l(0xe9e4da)); fin(A, 1.84, 0.95, 8.2, 9.6, 0.03, { tap: 0.55, ct: 0xbdb19c, per: 0x4b3a32, aperte: 1, dav: 0 });
  bifora(A, 1.85, 2.35, 4.2, 7.0, 1, { dav: 0 }); A.poli(A.curva(1.85, 2.25, 5.8, 6.95, 12), 0.055, l(0x2d3338)); for (let i = 1; i < 14; i++) { const a = PI * i / 14; A.poli([[1.83, 5.8], [1.87, 5.8], [1.85 - Math.cos(a) * 1.1, 5.8 + Math.sin(a) * 1.12]], 0.07, l(0x8a7f74)); } A.pan(0.72, 2.98, 3.6, 5.72, 0.05, R); A.box(0.55, 3.15, 0, 0.12, 5.7, 5.86, l(0x5d3a30), { s: 1 }); fin(A, 1.85, 0.85, 4.55, 5.65, 0.055, { per: 0x4b3a32, aperte: 1, dav: 0 });
  // fianchi e retro: finestre ad arco semplici
  for (const [q, u] of [[2, [2, 4.8]], [4, [2, 5.6]], [5, [2.4, 6.6, 10.6, 14.6, 18]], [8, [3, 8]]]) { const f = lato(S, b, q); for (const s of u) for (const [a, d] of [[8.15, 9.8], [4.5, 6.3]]) if (q === 8 && a > 5) fin(f, s, 0.95, 8.2, 9.6, 0.02, { tap: 0.4 }); else bifora(f, s, 0.85, a, d, 1, { lun: 1, per: caso(s, a) > 0.5 ? 1 : 0 }); }
  // fregio sotto gronda: finestrelle del sottotetto e riquadri di piastrelle fra mensole di pietra; gronda larga in legno e coppi
  for (let i = 0; i < 9; i++) { const s = 0.35 + i * 1.86, c = s + 0.93; if (s < F.L) { F.box(s - 0.11, s + 0.11, 0, 0.32, 11.25, 11.55, l(0xbfb4a0), { s: 1 }); F.box(s - 0.11, s + 0.11, 0, 0.6, 11.55, 11.75, l(0xbfb4a0), { s: 1 }); F.box(s - 0.08, s + 0.08, 0, 1.2, 11.75, 11.95, LE, { s: 1 }); } if (i < 8) { S.trama(TR.mattoni); F.box(c - 0.62, c + 0.62, 0, 0.05, 11.2, 11.27, sc(M, 0.8), { s: 1 }); S.trama(0); if (i === 4 || i === 1) { S.trama(TR.tessere); F.pan(c - 0.56, c + 0.56, 11.3, 11.66, 0.02, l(0xcdb68c)); S.trama(0); F.poli(tondo(c, 11.48, 0.13, 0.13, 8), 0.03, l(0x3f5f8a)); } else for (const e of i % 2 ? [0] : [-0.32, 0.32]) F.pan(c + e - (i % 2 ? 0.5 : 0.24), c + e + (i % 2 ? 0.5 : 0.24), 11.32, 11.64, 0.02, l(0x23211f)); } }
  F.pan(-0.05, F.L, 11.75, 12, 0.03, LE); for (const q of [2, 4, 5, 9]) { const f = lato(S, b, q); for (let s = q === 9 ? 3.9 : 0.4; s < f.L; s += 1.86) f.box(s - 0.08, s + 0.08, 0, 0.9, 11.65, 11.9, LE, { s: 1 }); }
  padiglione(F, -0.95, 18.1 + 1.1, -14.8 - 1.2, 1.35, 12.28, 15.1, T, LE, 5.6); padiglione(F, -3.3, 3, -14.6, 0.15, 11.95, 13.6, T, LE, 3); for (const [s0, s1, t, y] of [[-0.95, 19.2, 1.35, 12.28], [-3.3, -0.95, 0.15, 11.95]]) F.box(s0, s1, t, t + 0.13, y - 0.14, y + 0.02, l(0x6b5a4e), { s: 1 });
  F.box(3.6, 4.5, -5.4, -4.7, 13, 15.5, l(0xb58068), { d: 1 }); F.box(3.5, 4.6, -5.5, -4.6, 15.5, 15.65, T, { s: 1, d: 1 });
  // muretto con la ringhiera color ruggine davanti alla casa
  { const s0 = -5.7, s1 = 5.45, t = 1.5, RU = l(0x6e4436), n = 7; for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, d = s0 + (s1 - s0) * (i + 1) / n, y = Math.min(terra(S, F, a, t), terra(S, F, d, t)), h = 0.55; F.box(a, d, t - 0.12, t + 0.12, y - 0.4, y + h, l(0xa7a097), { d: 1 }); F.box(a, d, t - 0.16, t + 0.16, y + h, y + h + 0.07, l(0x8b4a3a), { s: 1, d: 1 }); for (const e of [0.2, 1.2]) F.box(a, d, t - 0.02, t + 0.02, y + h + e, y + h + e + 0.05, RU, { s: 1, d: 1 }); for (let s = a + 0.13; s < d; s += 0.17) F.pan(s - 0.01, s + 0.01, y + h + 0.07, y + h + 1.24, t, RU); F.box(a - 0.035, a + 0.035, t - 0.035, t + 0.035, y + h, y + h + 1.42, RU, { d: 1 }); }
    const u = -3.2, y = terra(S, F, u, t); S.trama(TR.mattoni); F.box(u - 0.27, u + 0.27, t - 0.27, t + 0.27, y - 0.3, y + 2.35, M, { d: 1 }); F.box(u - 0.34, u + 0.34, t - 0.34, t + 0.34, y + 2.35, y + 2.5, sc(M, 0.85), { s: 1, d: 1 }); F.box(u - 0.2, u + 0.2, t - 0.2, t + 0.2, y + 2.5, y + 2.68, sc(M, 0.85), { d: 1 }); S.trama(0); urto(S, F, s0, s1, t - 0.2, t + 0.2, y - 1, y + 1.8); }
}

// ------------------------------------------------------------------ sottopasso della ferrovia: muri di sostegno in pietra, spalle e travi di cemento
const INC = 0xdcc49c, CEM = 0xc9c0a8;
// muro di sostegno in pietra a opera incerta fino a y1, con la fila d'archetti e il cordolo in cima (chi guarda sta dalla parte di fuori)
function sostegno(S, p, y1, fuori, arch = 1) {
  const l = S.lin, P = l(INC), K = l(0xd9cfb8), H = l(0x5a5246); for (let i = 0; i + 1 < p.length; i++) { const F = asse(S, p[i], p[i + 1], fuori), g = Math.min(terra(S, F, 0, 0.3), terra(S, F, F.L, 0.3)), ya = arch ? y1 - 0.95 : y1 - 0.2; S.trama(TR.incerta); F.pan(0, F.L, g - 0.8, ya, 0, P); S.trama(0);
    F.box(-0.04, F.L + 0.04, -0.5, 0.1, y1 - 0.2, y1, K, { s: 1, d: 1 }); if (arch) { F.pan(0, F.L, ya, y1 - 0.2, 0.04, K); F.S.quad(F.P(0, 0, ya), F.P(F.L, 0, ya), F.P(F.L, 0.04, ya), F.P(0, 0.04, ya), H); F.pan(0, F.L, y1 - 1.4, y1, -0.5, K); S.trama(TR.ghiaia); S.quad(F.P(-0.3, -0.5, y1 - 0.95), F.P(F.L + 0.3, -0.5, y1 - 0.95), F.P(F.L + 0.3, -5.4, y1 - 0.98), F.P(-0.3, -5.4, y1 - 0.98), l(0x8f8a78)); S.trama(0); const n = Math.max(1, Math.round(F.L / 0.95)), k = F.L / n; for (let j = 0; j < n; j++) F.poli(F.curva((j + 0.5) * k, k * 0.62, ya + 0.02, y1 - 0.32, 6), 0.05, H); }
    S.coll.push({ seg: [...p[i], ...p[i + 1]], y: g - 0.8, h: y1 - g + 0.8, ya: y1, yb: y1, hw: 0.12 }); urto(S, F, 0, F.L, -5.2, -0.1, g - 0.8, arch ? y1 - 0.95 : y1); }
}
// tracciati dei muri (punti, da che parte si guarda): il terreno, che nei dati sale a scarpata, si ferma dietro la pietra. (gt87) Il fronte verso il paese sta dove lo
// mette la carta regionale, 14 m più a sud di prima: la strada passa sotto una copertura sola, binari e piazzale della stazione insieme
const SOT = { E: [[[-162.7, 314.4], [-149.45, 349.4]], [-170, 330]], W: [[[-169.8, 354.6], [-184.1, 319]], [-168, 330]], s1: [[[-149.45, 349.4], [-148.1, 348.9], [-141.6, 347], [-127.1, 342.9], [-124.8, 342.2]], [-130, 380]], s3: [[[-124.8, 342.2], [-125.4, 333.7]], [-100, 338]], s4: [[[-125.4, 333.7], [-120.8, 333], [-116, 330.6], [-98, 328.2]], [-130, 380]], s2: [[[-169.8, 354.6], [-184, 357.8], [-207.2, 363.1]], [-185, 390]], n1: [[[-165.7, 306.8], [-162.7, 314.4]], [-172, 308]], n2: [[[-184.1, 319], [-195, 321.6]], [-185, 300]],
  p: [[[16.4, 349.9], [7.8, 353.5], [1.5, 355.4], [-19, 360.4], [-38, 364.8], [-48.4, 370.8]], [-15, 390]],
  o: [[[-207.2, 363.1], [-208.4, 354.2], [-213, 353.6], [-216.5, 355.8], [-226, 356.2], [-231.5, 358.8], [-241, 359.4]], [-215, 390]] };
function spianaSotto(d) {
  const h0 = d.h.slice(), al = (x, z) => h0[Math.max(0, Math.min(80, Math.round((z - d.oz) / 2.5))) * 81 + Math.max(0, Math.min(80, Math.round((x - d.ox) / 2.5)))];
  for (const [p, f] of Object.values(SOT)) for (let i = 0; i + 1 < p.length; i++) { const F = asse({}, p[i], p[i + 1], f); for (let j = 0; j <= 80; j++) for (let k = 0; k <= 80; k++) { const x = d.ox + k * 2.5, z = d.oz + j * 2.5, dx = x - p[i][0], dz = z - p[i][1], s = dx * F.u[0] + dz * F.u[1], t = dx * F.n[0] + dz * F.n[1]; if (s < -1.3 || s > F.L + 1.3 || t < -2.6 || t > 4.5) continue; const b = al(x + F.n[0] * (6 - t), z + F.n[1] * (6 - t)), q = j * 81 + k; if (d.h[q] - b > 8) d.h[q] = b; } }
}
const LETTERE = { A: '01110 10001 10001 11111 10001 10001 10001', L: '10000 10000 10000 10000 10000 10000 11111', B: '11110 10001 10001 11110 10001 10001 11110', I: '01110 00100 00100 00100 00100 00100 01110', S: '01111 10000 10000 01110 00001 00001 11110', O: '01110 10001 10001 10001 10001 10001 01110' };
function sottopasso(S) {
  const l = S.lin, C = l(CEM), C2 = sc(C, 1.06), D = l(0x6d685d), T = l(0x8f8a78), PI_ = l(0xb9ad95), [E0, E1] = SOT.E[0], [W1, W0] = SOT.W[0], SOF = 9.75, CIM = 11.84, xz = (q) => [q[0], q[2]];
  // pareti di blocchi squadrati sotto la copertura, con le lettere azzurre a tessere: si leggono da sinistra a destra guardando il muro
  for (const [a, b, f] of [[E0, E1, SOT.E[1]], [W1, W0, SOT.W[1]]]) {
    const F = asse(S, a, b, f), g = Math.min(terra(S, F, 1, 1), terra(S, F, F.L - 1, 1)); S.trama(TR.pietra); F.pan(0, F.L, g - 0.8, SOF, 0, PI_); F.box(-0.02, F.L + 0.02, 0, 0.12, g - 0.8, g + 0.55, sc(PI_, 0.8)); S.trama(0); S.coll.push({ seg: [...a, ...b], y: g - 0.8, h: 0, ya: SOF, yb: SOF, hw: 0.15 });
    const AZ = [l(0x5f9fc4), l(0x4b8db6), l(0x79b3d1)], p = 0.3, k = (F.L - 5) / 8; S.trama(TR.tessere); [...'ALBISOLA'].forEach((c, i) => { const s = 2.5 + (i + 0.5) * k - 2.5 * p, y = terra(S, F, s, 1.2) + 1.45; LETTERE[c].split(' ').forEach((r, v) => [...r].forEach((o, u) => { if (o === '1') F.pan(s + u * p, s + (u + 1) * p, y + (6 - v) * p, y + (7 - v) * p, 0.03, AZ[(u + v + i) % 3]); })); }); S.trama(0);
  }
  // soffitto a travetti di traverso, trave lunga in mezzo sulla fila dei pilastri, piano di sopra
  const m = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], G = (s) => asse(S, m(W0, W1, s), m(E0, E1, s), [-160, 400]), v = (q, y) => [q[0], y, q[1]];
  S.quad(v(W0, SOF), v(E0, SOF), v(E1, SOF), v(W1, SOF), D); S.trama(TR.ghiaia); S.quad(v(W0, CIM), v(E0, CIM), v(E1, CIM), v(W1, CIM), T); S.trama(0);
  const n = 25; for (let i = 1; i < n; i++) { const F = G(i / n); F.box(0, F.L, -0.14, 0.14, SOF - 0.36, SOF, sc(D, 1.15), { s: 1, d: 1 }); }
  { const F = asse(S, [-270.33, 74], [-156.92, 358], [-150, 74]), s0 = 262.6, s1 = 298.2, K = l(0x9a948a), y = Math.min(terra(S, F, s0, 0), terra(S, F, s1, 0)); S.trama(TR.consumato); F.box(s0, s1, -0.55, 0.55, SOF - 0.75, SOF, K, { s: 1, d: 1 }); F.box(s0 + 0.5, s1 - 0.5, -0.2, 0.2, y - 0.3, y + 1.15, K, { d: 1 });
    const q = 14, d = (s1 - s0) / q; for (let i = 1; i < q; i++) F.box(s0 + i * d - 0.2, s0 + i * d + 0.2, -0.3, 0.3, y + 1.0, SOF - 0.75, K, { d: 1 });
    for (const s of [s0 + 0.1, s1 - 0.1]) { S.trama(TR.pietra); F.box(s - 0.62, s + 0.62, -0.42, 0.42, y - 0.3, SOF - 1.35, PI_, { d: 1 }); F.box(s - 0.72, s + 0.72, -0.5, 0.5, y - 0.3, y + 0.7, sc(PI_, 0.82), { d: 1 }); S.trama(TR.cemento); const Q = (t, o, y) => F.P(s + o * 0.62, t, y); for (const o of [-1, 1]) S.quad(Q(-0.42, o, SOF - 1.35), Q(0.42, o, SOF - 1.35), Q(0.8, o, SOF - 0.7), Q(-0.8, o, SOF - 0.7), C); for (const e of [-1, 1]) S.quad(Q(e * 0.42, -1, SOF - 1.35), Q(e * 0.42, 1, SOF - 1.35), Q(e * 0.8, 1, SOF - 0.7), Q(e * 0.8, -1, SOF - 0.7), C); F.box(s - 0.62, s + 0.62, -0.8, 0.8, SOF - 0.7, SOF, C, { d: 1 }); S.trama(0); }
    S.trama(0); urto(S, F, s0 - 0.5, s1 + 0.5, -0.4, 0.4, y - 0.5, SOF); }
  // travi di bordo a due fasce, ringhiera e, verso il paese, il telo pubblicitario inventato
  for (const [a, b, f, sud] of [[W1, E1, [-160, 400], 1], [W0, E0, [-175, 290], 0]]) {
    const F = asse(S, a, b, f), L = F.L, R = l(0x4b5358); S.trama(TR.cemento); F.box(0, L, -0.5, -0.06, 9.3, 10.75, C, { s: 1, d: 1 }); F.box(0, L, -0.5, 0.12, 10.75, 11.95, C2, { s: 1, d: 1 }); F.box(0, L, -0.55, 0.2, 11.95, 12.07, C2, { s: 1, d: 1 }); S.trama(0);
    F.box(0, L, -0.1, -0.06, 13.0, 13.05, R, { s: 1, d: 1 }); F.box(0, L, -0.1, -0.06, 12.17, 12.21, R, { s: 1, d: 1 }); for (let s = 0.1; s < L; s += 0.2) F.pan(s - 0.011, s + 0.011, 12.07, 13.0, -0.08, R);
    if (!sud) continue; const e = 2.6, y = 11.95; F.box(e, e + 15, 0.22, 0.3, y, y + 1.15, l(0xe6d84a), { s: 1, d: 1 }); F.pan(e + 7.7, e + 14.9, y + 0.1, y + 1.05, 0.31, l(0x5d7d52)); for (let i = 0; i < 5; i++) F.poli(tondo(e + 8.5 + i * 1.4, y + 0.57, 0.36, 0.36, 10), 0.32, l([0xe6d84a, 0xefe9d6, 0xd9813f][i % 3])); F.estr([[e + 1.2, y + 0.2], [e + 7, y + 0.2], [e + 6.2, y + 0.9], [e + 2, y + 0.9]], 0.3, 0.32, l(0xb3c24a));
    for (const [s, t, h] of [[5, -3.4, 0.5], [12.4, -2.6, 0.62], [17.6, -3.1, 0.55]]) { const q = F.P(s, t, 0); S.pianta(5, q[0], q[2], CIM - 0.1, h * 1.5, h * 2, h * 1.5, s, 1); }
  }
  // fronte verso il paese: torrioni di pietra ai lati, a ponente il parapetto ad archetti, a levante la ringhiera; dietro il piazzale
  sostegno(S, SOT.s2[0], 12.9, SOT.s2[1]); sostegno(S, SOT.s1[0], 12.05, SOT.s1[1], 0); sostegno(S, SOT.s3[0], 12.05, SOT.s3[1], 0); sostegno(S, SOT.s4[0], 12.9, SOT.s4[1]); sostegno(S, SOT.n2[0], 11.2, SOT.n2[1], 0);
  for (let i = 0; i + 1 < SOT.s1[0].length; i++) { const F = asse(S, SOT.s1[0][i], SOT.s1[0][i + 1], SOT.s1[1]), R = l(0x4b5358); for (const y of [12.2, 13.0]) F.box(0, F.L, -0.2, -0.16, y, y + 0.05, R, { s: 1, d: 1 }); for (let s = 0.1; s < F.L; s += 0.2) F.pan(s - 0.011, s + 0.011, 12.05, 13.0, -0.18, R); }
  for (const [a, b, f] of [[SOT.s1[0][0], SOT.s1[0][2], SOT.s1[1]], [SOT.s2[0][0], SOT.s2[0][1], SOT.s2[1]]]) { const F = asse(S, a, b, f), g = terra(S, F, 1.8, 0.6); S.trama(TR.incerta); F.box(-0.02, 3.6, -1.1, 0.32, g - 0.8, 13.0, l(INC), { d: 1 }); S.trama(TR.pietra); for (let y = g, k = 0; y < 12.6; y += 0.42, k++) F.box(-0.05, k % 2 ? 0.62 : 0.38, -0.2, 0.36, y, y + 0.36, PI_); S.trama(0); F.box(-0.08, 3.68, -1.16, 0.4, 13.0, 13.16, l(0xd9cfb8), { s: 1, d: 1 }); }
  // muro grigio liscio fra la copertura e l'autostrada
  { const F = asse(S, ...SOT.n1[0], SOT.n1[1]), g = terra(S, F, 3, 1), y1 = 10.4, G_ = l(0xa9aba8); S.trama(TR.cemento); F.pan(0, F.L, g - 0.8, y1, 0, G_); F.box(0, F.L, -0.3, 0.06, y1, y1 + 0.35, l(0xd9d3c2), { s: 1, d: 1 }); S.trama(0); S.coll.push({ seg: [...SOT.n1[0][0], ...SOT.n1[0][1]], y: g - 0.8, h: 0, ya: y1 + 0.35, yb: y1 + 0.35, hw: 0.15 }); }
}
// (gt87) muro di sostegno di via Papa Sisto Quarto fin dove comincia quello ad archetti (carta regionale), aperto dove esce il sottopasso pedonale (js/luoghi_nord.js)
function muroSisto(S) {
  const [q, f] = SOT.p, l = S.lin, P = l(0xb3a184), K = l(0xc9c0ae), T = l(0x8f8a78), CI = [12.35, 12.35, 12.3, 12.1, 11.85, 11.75], B = [-23.1, 361.35], M = 2.45; for (let i = 0; i + 1 < q.length; i++) {
    const F = asse(S, q[i], q[i + 1], f), L = F.L, Y = (s) => CI[i] + (CI[i + 1] - CI[i]) * s / L, c = (B[0] - q[i][0]) * F.u[0] + (B[1] - q[i][1]) * F.u[1], buco = i === 3, V = (s, t, y) => F.P(s, t, y);
    for (const [a, b] of buco ? [[0, c - M], [c + M, L]] : [[0, L]]) { const n = Math.ceil((b - a) / 5); for (let k = 0; k < n; k++) { const s = a + (b - a) * k / n, e = a + (b - a) * (k + 1) / n, g = Math.min(terra(S, F, s, 0.6), terra(S, F, e, 0.6)) - 0.7; S.trama(TR.incerta); S.quad(V(s, 0, g), V(e, 0, g), V(e, 0, Y(e)), V(s, 0, Y(s)), P); S.trama(TR.cemento); S.quad(V(s, 0.08, Y(s) - 0.02), V(e, 0.08, Y(e) - 0.02), V(e, 0.08, Y(e) + 0.14), V(s, 0.08, Y(s) + 0.14), K); S.quad(V(s, 0.08, Y(s) + 0.14), V(e, 0.08, Y(e) + 0.14), V(e, -0.42, Y(e) + 0.14), V(s, -0.42, Y(s) + 0.14), K); S.quad(V(s, -0.42, Y(s) - 0.6), V(e, -0.42, Y(e) - 0.6), V(e, -0.42, Y(e) + 0.14), V(s, -0.42, Y(s) + 0.14), K); S.trama(0); }
      const g = Math.min(terra(S, F, a, 0.6), terra(S, F, b, 0.6)); S.coll.push({ seg: [...[V(a, -0.1, 0), V(b, -0.1, 0)].flatMap((v) => [v[0], v[2]])], y: g - 0.7, h: 0, ya: Y(a) + 0.14, yb: Y(b) + 0.14, hw: 0.2 }); urto(S, F, a, b, -5.2, -0.4, g - 0.7, Math.min(Y(a), Y(b)) - 0.3); }
    if (buco) urto(S, F, c - M, c + M, -5.2, -0.6, 6.3, Y(c) - 0.3);
    S.trama(TR.ghiaia); S.quad(V(-0.3, -0.42, Y(0) - 0.3), V(L + 0.3, -0.42, Y(L) - 0.3), V(L + 0.3, -5.4, Y(L) - 0.32), V(-0.3, -5.4, Y(0) - 0.32), T); S.trama(0); }
}
const sottopassoO = (S) => sostegno(S, SOT.o[0], 12.9, SOT.o[1]);

// ------------------------------------------------------------------ supermercato basso, palazzo dirimpetto, torretta della cabina elettrica
function mercato(b, S) {
  const l = S.lin, p = punti(b), O = l(0xebc98c), W = l(0xe3e1dc), D = l(0xc6c7c8), g = b.y0 - 0.2, y1 = b.y1; for (let q = 0; q < p.length; q++) { const F = lato(S, b, q), neg = q === 8; F.pan(0, F.L, neg ? 5.5 : g + 3.6, y1 - 0.75, 0.04, O); if (neg) continue; const L = F.L, n = L > 40 ? 9 : L > 16 ? 3 : L > 9 ? 2 : 0, k = L / Math.max(1, n);
    F.box(0, L, 0, 0.1, g, g + 1.15, W); for (let s = 1.5; s < L; s += 1.5) F.pan(s - 0.012, s + 0.012, g + 0.2, g + 1.15, 0.106, l(0x9b9a96)); S.trama(TR.doghe); F.pan(0, L, g + 1.15, g + 3.55, 0.075, D); S.trama(0); F.box(0, L, 0, 0.1, g + 3.55, g + 3.65, W, { s: 1 });
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * k, a = g + 0.95, d = g + 4.05; for (const e of [-1, 1]) F.box(s + e * 0.92 - 0.12, s + e * 0.92 + 0.12, 0, 0.26, a, d, W); F.box(s - 1.04, s + 1.04, 0, 0.26, d, d + 0.22, W, { s: 1 }); F.box(s - 1.04, s + 1.04, 0, 0.26, a - 0.12, a, W, { s: 1 }); F.pan(s - 0.8, s + 0.8, a, d, 0.1, l(0x8b8f92)); fin(F, s, 1.6, a, d, 0.1, { n: 1, tr: 0.62, dav: 0, c: 0xd2d3d4 }); F.box(s - 0.35, s + 0.35, 0.04, 0.34, d + 0.42, d + 0.47, l(0x4a4845), { s: 1 }); } }
  // fascia alta inclinata tutt'attorno
  const a = allarga(p, 0.12), c = allarga(p, 0.62); for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length, P = (r, k, y) => [r[k][0], y, r[k][1]]; S.quad(P(a, i, y1 - 0.8), P(a, j, y1 - 0.8), P(c, j, y1 - 0.12), P(c, i, y1 - 0.12), l(0xd9d7d2)); } giro(S, c, y1 - 0.12, y1 + 0.1, l(0xefeeea)); piano(S, c, y1 + 0.1, l(0xa8a39a));
}
const DIR = 0xd8bea6, PDIR = 0x2a5f4b;
function dirimpetto(b, S) {
  const l = S.lin, p = punti(b), C = l(DIR), V = l(PDIR), y1 = b.y1; giro(S, p, b.y0, y1, C); soletta(S, allarga(p, 0.7), y1, y1 + 0.22, l(0x6a5145), l(0x8f7a6c));
  const ott = (F, s, y0, y1) => { const w = 0.46, k = 0.2, q = [[s - w, y0 + k], [s - w + k, y0], [s + w - k, y0], [s + w, y0 + k], [s + w, y1 - k], [s + w - k, y1], [s - w + k, y1], [s - w, y1 - k]]; F.poli(q.map(([a, d]) => [s + (a - s) * 1.12, (y0 + y1) / 2 + (d - (y0 + y1) / 2) * 1.07]), 0.015, sc(C, 0.78)); S.trama(TR.doghe); F.estr(q, 0, 0.05, V); S.trama(0); F.box(s - 0.015, s + 0.015, 0.04, 0.065, y0, y1, sc(V, 0.55)); F.box(s - 0.3, s + 0.3, 0, 0.1, y0 - 0.05, y0, l(0xe2d8c8), { s: 1 }); F.pan(s - 0.43, s + 0.43, y1 + 0.18, y1 + 0.45, 0.012, sc(C, 0.92)); };
  const quad4 = (F, s) => { F.pan(s - 0.8, s + 0.8, 9.2, 9.5, 0.012, sc(C, 0.92)); fin(F, s, 1.35, 7.45, 9.0, 0.02, { per: PDIR }); for (const e of [-0.34, 0.34]) F.box(s + e - 0.012, s + e + 0.012, 0.03, 0.075, 7.45, 9, sc(V, 0.55)); };
  const coppia = (F, s) => { F.poli([[s - 1.25, 12.38], [s + 1.25, 12.38], ...Array.from({ length: 9 }, (_, i) => { const a = PI * i / 8; return [s + Math.cos(a) * 1.25, 12.38 + Math.sin(a) * 0.3]; })], 0.012, sc(C, 0.88)); fin(F, s - 0.68, 0.7, 10.02, 12.3, 0.02, { per: PDIR, aperte: 1, dav: 0 }); fin(F, s + 0.68, 0.7, 10.85, 12.3, 0.02, { per: PDIR, aperte: 1 }); F.box(s - 1.32, s, 0, 0.75, 9.85, 10.0, l(0xe2dccf), { s: 1 }); ring(F, s - 1.28, s - 0.04, 0, 0.72, 10, 1, l(0x24302c), 0.15); };
  const loggia = (F, s) => { for (const y of [6.85, 10]) { F.pan(s - 1.35, s + 1.35, y, y + 2.45, 0.012, sc(C, 0.55)); fin(F, s, 1.7, y + 0.05, y + 2.15, 0.02, { n: 2, dav: 0 }); F.box(s - 1.45, s + 1.45, 0, 1.1, y - 0.15, y, l(0xe2dccf), { s: 1 }); ring(F, s - 1.4, s + 1.4, 0, 1.06, y, 1, l(0x24302c), 0.17); } };
  for (const q of [8, 4, 9, 6]) { const F = lato(S, b, q), n = Math.max(1, Math.round(F.L / 7.2)), k = F.L / n; for (let i = 0; i < n; i++) { const s = i * k; if (i % 2) { for (const e of [0.95, 2.35]) { ott(F, s + e, 7.4, 8.9); ott(F, s + e, 10.8, 12.25); } loggia(F, s + 5); } else { coppia(F, s + 1.75); quad4(F, s + 2.4); ott(F, s + 5.75, 7.4, 8.9); ott(F, s + 5.75, 10.8, 12.25); } } F.box(0.06, 0.18, 0.02, 0.14, b.y0, y1, l(0x5b4a40)); }
  for (const q of [0, 3]) { const F = lato(S, b, q); for (const s of [F.L * 0.3, F.L * 0.75]) { ott(F, s, 7.4, 8.9); ott(F, s, 10.8, 12.25); } }
}
// palazzina bruna sul corso: due corpi dei dati disegnati come uno solo; parapetti bianchi pieni che girano l'angolo a ogni piano,
// logge a sinistra, tetto a lastra con l'attico arretrato. Pianta: angolo a sinistra, angolo sulla via laterale, fondo
const BRU = 0xc2a985, BRP = [[-77.12, 535.26], [-72.5, 545.7], [-59.82, 540.81], [-61.25, 536.26], [-63.25, 529.59], [-64.6, 526.7], [-66.2, 527.59], [-71.86, 530.04], [-71.14, 532.81]];
function bruna(b, S) {
  const l = S.lin, M = l(BRU), W = l(0xeceae2), VE = l(0x9c9488), F = asse(S, BRP[0], BRP[1], [-90, 548]), G = asse(S, BRP[1], BRP[2], [-60, 560]), g = 2.95, P1 = g + 3.3, P2 = g + 6.2, T = g + 9.1, LO = 4.2, TA = 0x7a5f52;
  const muro = (f, a, c, y0, y1, t = 0) => f.pan(a, c, y0, y1, t, M), xz = (f, s, t) => { const q = f.P(s, t, 0); return [q[0], q[2]]; };
  giro(S, BRP, P1 - 0.3, T, M, [0]); muro(F, LO, F.L, P1 - 0.3, T); muro(F, 0, LO, P1 - 0.3, P1);
  // logge: rientro di 2,4 m con la portafinestra in fondo; sopra, la terrazza sotto il pergolato
  for (const y of [P1, P2]) { muro(F, 0, LO, y, y + 2.9, -2.4); S.quad(F.P(LO, 0, y), F.P(LO, -2.4, y), F.P(LO, -2.4, y + 2.9), F.P(LO, 0, y + 2.9), sc(M, 0.86)); S.quad(F.P(0.02, 0, y), F.P(0.02, -2.4, y), F.P(0.02, -2.4, y + 2.9), F.P(0.02, 0, y + 2.9), sc(M, 0.8)); S.quad(F.P(0, 0, y), F.P(LO, 0, y), F.P(LO, -2.4, y), F.P(0, -2.4, y), l(0xa8998a)); S.quad(F.P(0, 0, y + 2.75), F.P(LO, 0, y + 2.75), F.P(LO, -2.4, y + 2.75), F.P(0, -2.4, y + 2.75), sc(M, 0.7)); fin(F, 2.1, 2.2, y + 0.05, y + 2.25, -2.38, { n: 2, dav: 0 }); F.box(0, 0.28, -0.28, 0, y, y + 2.9, M, { d: 1 }); F.box(0, LO, -0.2, 0, y + 2.62, y + 2.9, M, { d: 1 }); }
  // parapetto pieno con la fascia di vetro fumé e i pilastrini, lungo una spezzata [x, z]
  const para = (q, y) => { for (let i = 0; i + 1 < q.length; i++) { const a = q[i], c = q[i + 1], f = asse(S, a, c, [a[0] + 7 * (c[1] - a[1]), a[1] - 7 * (c[0] - a[0])]), n = Math.max(1, Math.round(f.L / 1.75)); f.box(0, f.L, -0.07, 0.07, y - 0.24, y + 0.62, W, { s: 1, d: 1 }); f.box(0, f.L, -0.02, 0.02, y + 0.62, y + 1.0, VE, { d: 1 }); f.box(0, f.L, -0.035, 0.035, y + 1.0, y + 1.05, l(0xd4d4d0), { s: 1, d: 1 }); for (let k = 0; k <= n; k++) { const m = Math.min(f.L - 0.08, Math.max(0.08, f.L * k / n)); f.box(m - 0.08, m + 0.08, -0.09, 0.09, y + 0.6, y + 1.1, W, { d: 1, s: 1 }); } } };
  const sporto = (s0, y, t, e) => { const v = [xz(F, s0, t), [xz(F, F.L, t)[0] + G.n[0] * t, xz(F, F.L, t)[1] + G.n[1] * t], xz(G, e, t)], fondo = [xz(F, s0, 0), ...v, xz(G, e, 0), BRP[1]]; soletta(S, fondo, y - 0.2, y, W, l(0xb8b0a2)); para([fondo[0], ...v, fondo[4]], y); };
  sporto(3.3, P1, 1.2, 8.5); sporto(7.2, P2, 1.2, 5.5); for (const [y, t] of [[P1, 0.85], [P2, 0.75]]) { const d = y === P1 ? 3.28 : LO, q = [xz(F, 0.05, 0), xz(F, 0.05, t), xz(F, d, t), xz(F, d, 0)]; soletta(S, q, y - 0.2, y, W, l(0xb8b0a2)); para(q, y); }
  for (const y of [P1, P2]) { fin(F, 6.3, 1.25, y + 0.85, y + 2.3, 0.02, { tap: 1, ct: TA, g: 0.07, cg: 0xb4b0a6 }); fin(F, 9.5, 1.35, y + 0.05, y + 2.3, 0.02, { tap: 1, ct: TA, g: 0.07, cg: 0xb4b0a6, dav: 0 }); [[2.2, 1], [5, 1], [7.6, y === P1], [10.8, 0]].forEach(([s, p]) => fin(G, s, 1.25, p ? y + 0.05 : y + 0.85, y + 2.3, 0.02, { tap: caso(s, y) > 0.5 ? 1 : 0.45, ct: TA, dav: p ? 0 : 0xc9c4b8 })); for (const q of [4, 6]) { const f = lato(S, b.muro, q); for (let s = 1.6; s < f.L - 1; s += 3) fin(f, s, 1.15, y + 0.85, y + 2.3, 0.02, { tap: 0.5, ct: TA }); } }
  tenda(F, 7.9, 10.6, 0.03, 0.7, P2 + 2.62, P2 + 2.45, l(0x8d857a), l(0x5c564e));
  // tetto a lastra, attico arretrato con la sua lastra, camino
  soletta(S, allarga(BRP, 0.85), T, T + 0.26, W, l(0xa49c90)); const y1 = 14.67; F.box(LO + 0.4, F.L - 1.5, -8.6, -1.7, T + 0.26, y1 - 0.26, M, { d: 1 }); F.box(LO - 0.5, F.L - 0.6, -9.5, -0.8, y1 - 0.26, y1, W, { s: 1, d: 1 }); ring(F, LO + 0.2, F.L + 0.3, 0.55, 0.55, T + 0.26, 0.5, l(0x6e6a64), 1.6); F.box(6.4, 7, -6, -5.4, y1, y1 + 0.9, M, { d: 1, s: 1 });
}
const BRUNA = { c: BRU, g: BRU, s: 0x7a5f52, y1: 14.67 };
function cabina(b, S) {
  const l = S.lin, O = l(0xd9b26a), G = l(0xb9ab90), g = b.y0 - 0.5, y1 = 11.9, p = [[-19.62, 669.96], [-23.23, 671.44], [-21.82, 674.94], [-18.16, 673.46]]; giro(S, p, g, y1, O); giro(S, allarga(p, 0.05), g, b.y0 + 0.95, l(0x9a917f)); soletta(S, allarga(p, 0.42), y1, y1 + 0.32, G, l(0x8f8778)); soletta(S, allarga(p, 0.3), y1 + 0.32, y1 + 0.42, G, l(0x8f8778));
  for (let q = 0; q < 4; q++) { const a = p[q], d = p[(q + 1) % 4], F = asse(S, q === 1 ? a : a, d, [a[0] + (a[0] + 20.7) * 9, a[1] + (a[1] - 672.4) * 9]); const n = Math.round(F.L / 0.52); for (let i = 0; i < n; i++) { const s = (i + 0.5) * F.L / n; F.box(s - 0.11, s + 0.11, 0, 0.32, y1 - 0.24, y1, G, { s: 1 }); }
    if (q === 1) { const m = 2.15; F.box(m - 0.78, m - 0.62, 0, 0.14, 6.4, 10.75, G); F.box(m + 0.62, m + 0.78, 0, 0.14, 6.4, 10.75, G); F.box(m - 0.9, m + 0.9, 0, 0.2, 10.75, 10.93, G, { s: 1 }); F.box(m - 0.78, m + 0.78, 0, 0.2, 6.25, 6.4, G, { s: 1 }); F.pan(m - 0.62, m + 0.62, 6.4, 10.75, 0.02, l(0xc9c4b6)); S.trama(TR.vetro + 0.7); for (let i = 0; i < 5; i++) for (let j = 0; j < 17; j++) if (caso(i, j) > 0.06) F.pan(m - 0.6 + i * 0.244, m - 0.6 + i * 0.244 + 0.19, 6.46 + j * 0.252, 6.46 + j * 0.252 + 0.195, 0.03, l(caso(j, i) > 0.7 ? 0x7f8f96 : 0x3b474d)); S.trama(0);
      const t = b.y0 + 0.1; F.box(m - 0.72, m - 0.6, 0, 0.08, t, t + 2.5, G); F.box(m + 0.6, m + 0.72, 0, 0.08, t, t + 2.5, G); F.pan(m - 0.6, m + 0.6, t, t + 2.4, 0.06, l(0x5d6b33)); F.box(m - 0.015, m + 0.015, 0.05, 0.08, t, t + 2.4, l(0x33401f)); for (const e of [-0.3, 0.3]) { S.trama(TR.doghe); F.pan(m + e - 0.2, m + e + 0.2, t + 0.15, t + 0.55, 0.07, l(0x47542a)); S.trama(0); } F.poli([[m + 0.2, t + 1.5], [m + 0.42, t + 1.5], [m + 0.31, t + 1.7]], 0.075, l(0xe8c53a)); F.box(m - 0.62, m + 0.62, 0, 0.1, t + 2.4, t + 2.5, G, { s: 1 }); }
    else for (const y of [8.6]) { F.pan(F.L / 2 - 0.3, F.L / 2 + 0.3, y, y + 0.6, 0.02, l(0x2c2a27)); F.box(F.L / 2 - 0.38, F.L / 2 + 0.38, 0, 0.1, y - 0.08, y, G, { s: 1 }); } }
}
// palazzo rosa coi fregi bianchi e le persiane grigio azzurre
function rosaFregi(b, S) {
  const l = S.lin, R = l(0xf0bcaa), B = l(0xf6ece2), g = b.y0 + 3.5, ZO = 6.1, y1 = b.y1, ps = 0x93a3b3; for (let q = 0; q < b.r.length / 2; q++) { const F = lato(S, b, q), L = F.L; F.pan(0, L, g, ZO, 0, l(0xaeb1b6)); F.pan(0, L, ZO, y1, 0, R); if (q === 0 || q === 5 || q === 6) continue; for (let y = g + 0.3; y < ZO - 0.3; y += 0.45) F.pan(0, L, y, y + 0.06, 0.012, B); F.box(0, L, 0, 0.12, ZO - 0.15, ZO + 0.1, B, { s: 1 }); F.box(0, L, 0, 0.06, 7.0, 7.1, B, { s: 1 }); F.box(-0.1, L + 0.1, 0, 0.5, y1 - 0.25, y1, B, { s: 1 });
    const n = Math.max(1, Math.round(L / 3)), k = L / n; for (let i = 0; i < n; i++) { const s = (i + 0.5) * k; [[7.3, 9.15], [10.55, 12.4], [13.85, 15.6]].forEach(([a, d], j) => { fin(F, s, 1.05, a, d, 0.02, caso(q, i, j) > 0.75 ? { per: ps, aperte: 1, g: 0.12, cg: 0xf6ece2 } : { per: ps, g: 0.12, cg: 0xf6ece2 }); if (j === 1) F.poli([[s - 0.75, d + 0.25], [s + 0.75, d + 0.25], [s + 0.45, d + 0.5], [s, d + 0.6], [s - 0.45, d + 0.5]], 0.03, B); if (j === 0) F.pan(s - 0.5, s + 0.5, d + 0.3, d + 0.6, 0.02, B); if (q > 2 && j < 3) { F.box(s - 0.95, s + 0.95, 0, 0.85, a - 0.25, a - 0.1, l(0xd9845c), { s: 1 }); ring(F, s - 0.9, s + 0.9, 0, 0.8, a - 0.1, 0.95, l(0x39433f), 0.18); } }); if (i) { F.poli(tondo(i * k, 16.6, 0.3, 0.42, 12), 0.018, B); F.poli(tondo(i * k, 16.6, 0.17, 0.28, 10), 0.028, R); } }
    for (const s of [0.18, L - 0.18]) F.box(s - 0.18, s + 0.18, 0, 0.05, ZO, y1, B); }
}

// ------------------------------------------------------------------ via Colombo: muro di mattoni, casa con la loggia, casetta bianca, arco fra le case
// parete traforata da archi (centro, luce) su un piano solo: spalle, archivolti e intradosso; tutto a sbalzo dietro il filo del muro
function muroArchi(F, s0, s1, A, yb, ys, yt, c, th = 0.3) { const { S } = F; let p = s0; for (const [m, w] of A) { if (m - w / 2 > p + 0.01) F.box(p, m - w / 2, -th, 0, yb, yt, c, { s: 1, d: 1 }); const r = w / 2, N = 10; for (let i = 0; i < N; i++) { const a = PI * i / N, d = PI * (i + 1) / N, x = (a) => m - Math.cos(a) * r, y = (a) => ys + Math.sin(a) * r; for (const t of [0, -th]) S.quad(F.P(x(a), t, y(a)), F.P(x(d), t, y(d)), F.P(x(d), t, yt), F.P(x(a), t, yt), c); S.quad(F.P(x(a), 0, y(a)), F.P(x(d), 0, y(d)), F.P(x(d), -th, y(d)), F.P(x(a), -th, y(a)), sc(c, 0.85)); } p = m + w / 2; } if (s1 > p + 0.01) F.box(p, s1, -th, 0, yb, yt, c, { s: 1, d: 1 }); }
const LOG = 0xebd09c;
function casaLoggia(b, S) {
  const l = S.lin, p = punti(b), C = l(LOG), B = l(0xefe0bd), y0 = b.y0 + 3.3, F = lato(S, b, 7), Y = 11, y1 = b.y1; giro(S, p, y0, Y, C, [7]); F.pan(0, F.L, y0, 7.2, 0, C); const A = [[0.95, 0.84], [1.95, 0.84], [2.95, 0.84]]; muroArchi(F, 0, F.L, A, 7.2, 9.72, Y, C, 0.28);
  // dentro la loggia: pavimento, fondo caldo con una portafinestra, soffitto
  const Z = F.L - 0.25; F.box(0.02, Z, -2, -0.01, 7.1, 7.2, B); F.pan(0, Z, 7.2, Y, -2, l(0xd99a4a)); for (const s of [0.02, Z]) S.quad(F.P(s, -2, 7.2), F.P(s, -0.02, 7.2), F.P(s, -0.02, Y), F.P(s, -2, Y), l(0xd9a45a)); F.S.quad(F.P(0, -2, 10.7), F.P(Z, -2, 10.7), F.P(Z, 0, 10.7), F.P(0, 0, 10.7), l(0xe3b873)); fin(F, 1.9, 1.1, 7.25, 9.4, -1.98, { n: 2, dav: 0, per: 0x3f5a44, aperte: 1 });
  F.balau(0.5, 3.4, -0.14, 7.22, 0.95, B, 0.24); for (const s of [1.45, 2.45]) F.colo(s, -0.14, 0.075, 8.18, 9.72, B, 'c', 8); for (const s of [0.55, 3.35]) F.box(s - 0.12, s + 0.12, 0, 0.05, 9.55, 9.72, B, { s: 1 }); for (const s of [1.45, 2.45]) { F.poli(tondo(s, 10.5, 0.13, 0.13, 10), 0.02, l(0xb9ad92)); F.poli(tondo(s, 10.5, 0.08, 0.08, 8), 0.03, C); }
  for (const [q, u] of [[9, [1.1, 3.1, 5.1, 7]], [6, [2.5, 5.6, 8.7]]]) { const f = lato(S, b, q); for (const s of u) if (q === 9) { bifora(f, s, 1.25, 7.9, 10.35, 2, { m: 0xefe0bd }); } else fin(f, s, 1, 7.6, 9.6, 0.02, { per: 0x5d7d4a }); f.box(0, f.L, 0, 0.06, 7.15, 7.25, B, { s: 1 }); }
  const o = allarga(p, 0.3); soletta(S, o, Y, Y + 0.16, B); soletta(S, allarga(p, 0.16), Y + 0.16, Y + 0.3, B, l(0xb98f6c)); for (const q of [7, 8, 9]) { const f = lato(S, b, q); f.box(0, f.L, -0.16, 0.02, Y + 0.3, y1, C, { d: 1 }); f.box(-0.04, f.L + 0.04, -0.2, 0.07, y1, y1 + 0.09, B, { s: 1, d: 1 }); }
  // piante in vaso sul terrazzo
  for (const [s, r] of [[1.2, 0.45], [3.3, 0.6]]) { const k = F.P(s, -0.7, 0); tornio(S, k[0], k[2], [[0.2, Y + 0.3], [0.3, Y + 0.75], [0, Y + 0.75]], 8, l(0xb5633f)); palla(S, k[0], k[2], r, l(0x4f6b3a), l(0x7a8f58), Y + 0.8); }
}
function casetta(b, S) { const l = S.lin, G = l(0xb9bfc4); for (const q of [0, 5, 6, 25]) { const F = lato(S, b, q); if (q !== 0) F.box(0, F.L, 0, 0.035, b.y0 - 0.5, b.y0 + 0.85, G); if (q === 5) for (const s of [2.6, 7.5]) { const y = b.y0 + 1.5; fin(F, s, 0.8, y, y + 1.6, 0.02, { n: 1 }); for (let i = -5; i <= 5; i++) for (const e of [-1, 1]) { const x = s + i * 0.16, x1 = x + e * 0.4, k = (v) => Math.max(s - 0.42, Math.min(s + 0.42, v)); if (k(x) !== k(x1)) F.poli([[k(x) - 0.01, y], [k(x) + 0.01, y], [k(x1) + 0.01, y + 1.6], [k(x1) - 0.01, y + 1.6]], 0.13, l(0xf2f3f4)); } } } }
function viaColombo(S) {
  const l = S.lin, M = l(0x9c4a38), CO = l(0xa9a294), V = l(0x24483d), p = [[47.6, 849.47], [45.39, 849.78], [32.64, 851.52], [16.92, 853.67], [9.73, 854.64]], H = 1.95;
  for (let i = 0; i + 1 < p.length; i++) { const F = asse(S, p[i], p[i + 1], [30, 900]), n = Math.max(1, Math.round(F.L / 3.2)); for (let k = 0; k < n; k++) { const a = F.L * k / n, d = F.L * (k + 1) / n, y = Math.min(terra(S, F, a, 0), terra(S, F, d, 0)); F.box(a, d, -0.2, 0.2, y - 0.5, y + 0.42, CO, { d: 1 }); F.box(a, d, 0.14, 0.27, y + 0.42, y + 0.49, sc(CO, 1.1), { s: 1 }); S.trama(TR.mattoni); F.box(a, d, -0.14, 0.14, y + 0.42, y + H, M, { d: 1 }); F.box(a, a + 0.36, -0.19, 0.19, y + 0.42, y + H + 0.03, sc(M, 1.06), { d: 1 }); S.trama(0); S.coll.push({ seg: [...[F.P(a, 0, 0), F.P(d, 0, 0)].flatMap((q) => [q[0], q[2]])], y: y - 0.5, h: H + 0.5, ya: y + H, yb: y + H, hw: 0.2 }); }
    if (i === 1) { const y = terra(S, F, 6, 0.3); for (const [s, w, h0, h1] of [[4, 0.5, 0.62, 1.35], [4.75, 0.55, 0.62, 1.35], [5.75, 0.75, 0.62, 1.35], [6.7, 0.7, 0.55, 1.6]]) { F.box(s - w / 2 - 0.08, s + w / 2 + 0.08, 0.1, 0.16, y + h0 - 0.06, y + h1 + 0.1, l(0xb9b2a4)); F.pan(s - w / 2, s + w / 2, y + h0, y + h1, 0.17, V); } F.box(2.4, 3.1, 0.1, 0.3, y, y + H, V); } }
  // cancelletto fra due pilastri coi vasi blu traforati
  { const F = asse(S, [47.75, 849.45], [50.75, 849.25], [49, 900]), P = l(0xd9c3ab), BL = l(0x4a63b8); for (const s of [0.3, 2.35]) { const y = terra(S, F, s, 0); F.box(s - 0.3, s + 0.3, -0.3, 0.3, y - 0.4, y + 0.5, CO, { d: 1 }); F.box(s - 0.27, s + 0.27, -0.27, 0.27, y + 0.5, y + 2.45, P, { d: 1 }); F.box(s - 0.4, s + 0.4, -0.4, 0.4, y + 2.45, y + 2.62, sc(P, 1.05), { s: 1, d: 1 }); const k = F.P(s, 0, 0); tornio(S, k[0], k[2], [[0.14, y + 2.62], [0.16, y + 2.68], [0.06, y + 2.8], [0.2, y + 2.98], [0.25, y + 3.12], [0.21, y + 3.24], [0.28, y + 3.3], [0.12, y + 3.42], [0.04, y + 3.5], [0, y + 3.56]], 10, BL, sc(BL, 1.2)); urto(S, F, s - 0.3, s + 0.3, -0.3, 0.3, y - 0.5, y + 2.6); } const y = terra(S, F, 1.3, 0); F.box(0.57, 2.08, -0.05, 0.03, y - 0.1, y + 1.95, V, { d: 1 }); for (const s of [0.95, 1.32, 1.7]) F.box(s - 0.02, s + 0.02, 0.03, 0.05, y, y + 1.95, sc(V, 1.3)); urto(S, F, 0.5, 2.1, -0.08, 0.06, y - 0.4, y + 1.95); }
  // oleandri dietro il muro
  for (let i = 0; i < 15; i++) { const x = 46 - i * 1.55, z = 849.66 - (x - 46.3) * 0.137 - 1.5 - 0.7 * caso(i, 2), r = 1.05 + 0.45 * caso(i, 7), y = S.ground(x, z); palla(S, x, z, r, l(0x243d22), l(0x44603a), y + 0.4); palla(S, x + 0.4, z - 0.5, r * 0.75, l(0x2c4828), l(0x506f42), y + 1.5 + 0.7 * caso(i, 5)); }
}
// arco rosso che lega le due case in fondo alla via: poggia sui muri, sotto si passa
function arcoRosso(S) { const F = asse(S, [107.2, 845.95], [107.2, 849.5], [0, 848]), R = S.lin(0xcf6440); muroArchi(F, 0, F.L, [[F.L / 2, F.L - 0.5]], 6.4, 6.9, 9.6, R, 1.1); F.box(-0.05, F.L + 0.05, -1.2, 0.1, 9.6, 9.72, S.lin(0xe0a084), { s: 1, d: 1 }); F.box(0, F.L, 0, 0.05, 8.9, 9.0, S.lin(0xb0503a), { s: 1 }); }

// ------------------------------------------------------------------ elenco
const zero = (b, ...q) => { for (const k of q) if (b.ed && b.ed[k]) b.ed[k] = [5, 0, 0]; };
export const CAPO = {
  '229074_16927': { senza: 'tutto', stile: (b) => { zero(b, 6, 9); b.y1 = 15.7; }, fai: atrio },
  '229074_16926': { senza: 3.95, stile: { c: MATT, g: 0xa04d2d, s: 0x4a4d50 }, fai: torre },
  '229074_16960': { senza: 'tutto' },
  // il protiro vero è mezzo metro sotto la navata, aperto: la pianta si chiude al filo della facciata e gli ingombri li mette il disegno
  '229074_16959': { senza: 'tutto', stile: (b) => { b.r[6] = -65.2; b.r[7] = 397.5; b.r[8] = -65.6; b.r[9] = 397.7; b.r[10] = -66.1; b.r[11] = 397.95; }, fai: sanPietro },
  '229074_16844': { senza: 3.55, stile: { c: 0xb9a893, g: 0x8a7a72 }, fai: verde }, '229074_16844_k0': { senza: 'tutto', stile: { g: 0x776660 }, fai: verdeFronte },
  '229074_16845': { senza: 3.3, stile: { c: 0xb9a893, g: 0x8a7a72, y1: 12.5 }, fai: verdeBasso }, '229074_16845_k0': { senza: 'tutto', stile: (b) => { b.y1 = 12.5; b.g = 0x776660; if (b.pz) b.pz = [2, ...b.pz.slice(1)]; }, fai: verdeAla },
  '229074_16978': { senza: 4, stile: { c: 0xc9a27e, g: 0x9a9284, y1: 19.6 }, fai: dante }, '229074_16979': { senza: 4, stile: { c: 0xc9b28a, y1: 20.75 }, fai: dante2 },
  '229074_17781': { senza: 'tetto', fai: cupola }, '229074_17919': { senza: 3.4, fai: campanile },
  '229074_16961': { senza: 'tutto', stile: (b) => { zero(b, 9); b.y1 = 12.1; }, fai: casaBifore },
  '229074_16838': { senza: 'tutto', stile: casettaPianta, fai: casettaMare }, '229074_18582': { senza: 3.4, stile: { c: 0xf4d28a, g: 0xe6cf9c, y1: 19.6 }, fai: gialloFasce },
  // dal vero gli stabilimenti stanno sotto la passeggiata: nei dati avevano l'altezza di un palazzo
  'osm161391604': { senza: 'tutto', stile: { y1: 4.7 }, fai: bagni([[-65.5, 913], [-61.8, 916.8], [-52, 912.6]]) }, 'osm161391618': { senza: 'tutto', stile: { y1: 4.3 }, fai: bagni([]) }, 'osm161391620': { senza: 'tutto', stile: { y1: 4.6 }, fai: bagni([[-40.4, 913]]) },
  // un corpo disegna tutt'e due; il piano terra coi negozi resta quello dei dati
  '229074_16944': { senza: 3, stile: (b) => { Object.assign(b, BRUNA); b.muro = { r: BRP.flat() }; }, fai: bruna }, '229074_16943': { senza: 3, stile: BRUNA },
  // palazzo lungo color crema: il lato sulla via dei garage è tutto a vetri (famiglia 8), gli altri coi balconi gialli
  '229074_18586': { stile: (b) => { Object.assign(b, { c: 0xf2d29a, g: 0xb09a80, s: 0xa8ad98, u: 3, gm: 1, sd: 110 }); if (b.ed[0]) b.ed[0].u = 8; } },
  '229074_16843': { senza: 3.4, stile: { c: 0xebc98c, g: 0xdadada }, fai: mercato }, '229074_18584': { stile: { c: 0xb7a08a, g: 0xb7a893, y1: 6.4 } }, '229074_18584_k0': { senza: 'tutto', stile: { c: DIR, g: 0xb7a893 }, fai: dirimpetto }, '229074_18583': { stile: { c: 0xdcc6b0, g: 0xc4ae98, s: PDIR } },
  'osm398156808': { senza: 'tutto', stile: { y1: 11.9 }, fai: cabina },
  '229074_17913': { senza: 3.3, stile: { c: LOG, g: 0xdcbd84 }, fai: casaLoggia }, '229074_17915': { stile: { c: 0xe4bd84, g: 0xd6ae78, s: 0x5d7d4a } }, '229074_17912': { stile: { c: 0xeef1f4, g: 0xeef1f4 }, fai: casetta }, '229074_17897': { stile: { c: 0xcf6b4a, g: 0xc5603f } }, '229074_17900': { stile: { c: 0xd68a66, g: 0xc87a58 } }, '229074_17908': { stile: { c: 0xd98a68, g: 0xc97a5a } }, '229074_17909': { stile: { c: 0xecd8b6, g: 0xdcc6a4 } }, '229074_18730': { stile: { c: 0xdccfae, g: 0xcdbf9d } },
  '229074_17272': { senza: 'tetto', stile: { c: 0xee9c80, g: 0xe9947a, s: 0x2c6a4b }, fai: rosaMare }, '229074_16849': { senza: 3.5, stile: { c: 0xb4b7bc, g: 0xa8acb3 }, fai: rosaFregi }, '229074_16847': { stile: { c: 0xd0503e, g: 0xc4493a, s: 0x2c6a4b } }, '229074_16848': { stile: { c: 0xe9bb74, g: 0xdeae68, s: 0x2c6a4b } }, '229074_17911': { stile: { c: 0xf0cda0, g: 0xe8c294, s: 0x5d7f6a } },
};
export const CAPO_PUNTI = [
  { x: -46.1, z: 387.9, muri: (w) => w[0] === 0 && w[2][0] === -46.1 && w[2][1] === 387.9, vuoti: [[-62.25, 394.58, 1]], fai: cintaSanPietro },
  // gli scavi stanno a cavallo di due riquadri: ognuno disegna la sua metà
  { x: -105, z: 395, muri: (w) => w[0] < 4 && trattiScavi(w), fai(S) { scavi(S); recinto(S, [[-131.91, 399.88], [-100.15, 386.98], [-95.71, 385.45], [-89.27, 385.35], [-85.02, 385.52], [-75.4, 399.93]]); } },
  { x: -105, z: 405, fai(S) { scavi(S); recinto(S, [[-75.4, 400], [-64.9, 415.66], [-86.08, 427.82], [-100.74, 425.25], [-106.23, 421.05], [-122.13, 424.31], [-131.88, 400]]); } },
  { x: -25.3, z: 781, libero: 3, vuoti: [[-28, 787.5, 1.6], [-21.8, 778.5, 1.6]], muri: (w) => w[0] === 3 && w[2][0] === -21.76, fai: giardinetto },
  { x: 1.75, z: 779.55, libero: 5.6, arte: 5, fai: isola },
  { x: -100, z: 912, vuoti: [[-238, 933, 3.6], [-205, 931, 3.4], [-166, 927.5, 3.4], [-113.9, 923.5, 3.4], [-74.3, 911, 3.4], [-108.3, 920.9, 3.6], [-114, 917, 3.4], [-113, 905.6, 4], [-104, 905.6, 5], [-95, 905.6, 4]], fai: lungomare },
  { x: 40, z: 850, vuoti: [[33, 849, 1.6], [35.8, 851, 1.6], [42.6, 849.4, 1.6], [29, 850.6, 1.6], [24.6, 850.2, 1.8]], muri: (w) => w[0] === 4 && w[2][0] === 48.17, fai: viaColombo }, { x: 107, z: 847.7, fai: arcoRosso },
  { x: -215, z: 917, vuoti: VUOTI_LUNA, fai: lunaPark },   // (gt81) giostre, non edifici
  { x: -165, z: 332, vuoti: [[-160.11, 349.47, .6], [-167.53, 330.9, .6]], spiana: spianaSotto, fai: sottopasso }, { x: -205, z: 352, spiana: spianaSotto, fai: sottopassoO }, { x: -20, z: 361, spiana: spianaSotto, fai: muroSisto, muri: [[-45, 368.6, 2], [-31.9, 363.4, 2], [-10.3, 358.2, 2]] },
];
// la cupola vista da lontano: dischi via via più stretti sopra il tamburo
const giroTondo = (r) => ellisse(CUP[0], CUP[1], r, r, 0, 12).flat();
export const CAPO_LONTANI = [{ p: CUP, c: 0xe3d3ab, rc: 0x9cc79c, y1: 41.8, corpi: [[giroTondo(7.3), 17, 29.6, 0xe3d3ab, 0xe3d3ab, 7], ...[[7.35, 29.6, 31.6], [6.7, 31.6, 33.4], [5.5, 33.4, 35], [3.9, 35, 36.3], [2, 36.3, 37.3], [0.6, 37.3, 41.6]].map(([r, a, d]) => [giroTondo(r), a, d, d > 40 ? 0xb9b09a : 0x9cc79c, d > 40 ? 0xb9b09a : 0x9cc79c, 7])] }];
