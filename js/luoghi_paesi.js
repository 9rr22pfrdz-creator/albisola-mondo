// Luoghi simbolo di Albissola Marina, Albisola Superiore, Celle Ligure, del Santuario e di Legino (vedi js/luoghi.js).
// Piante e posizioni dal rilievo, da OSM e guardando l'ortofoto; volumi, stucchi, statue e disegni a terra sono originali e
// generici (nessuna copia dei mosaici, delle sculture o degli affreschi veri). s = metri lungo il muro, t = verso fuori, y = quota.
import { asse } from './luoghi_centro.js?v=gt59';

const PI = Math.PI, sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const lato = (S, b, q) => { const l = S.lato(b, q); return asse(S, l.a, l.b, [l.a[0] + l.n[0], l.a[1] + l.n[1]]); };
const cima = (b) => { let y = b.y1; for (let i = 1; i < (b.rv || []).length; i += 5) if (b.rv[i] > y) y = b.rv[i]; return y; };   // colmo del tetto generico
const tondo = (s, y, rs, ry, n = 14) => Array.from({ length: n }, (_, i) => [s + Math.cos(i / n * 2 * PI) * rs, y + Math.sin(i / n * 2 * PI) * ry]);
// solido di rotazione a n spicchi attorno a (x, z): prof = [[raggio, quota], …]
function tornio(S, x, z, prof, n, c, c2) {
  const V = (i, [r, y]) => { const a = (i + 0.5) / n * PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) { const k = c2 && i % 2 ? c2 : c, p = prof[j], q = prof[j + 1]; if (q[0] < 0.02) S.tri(V(i, p), V(i + 1, p), [x, q[1], z], k); else if (p[0] < 0.02) S.tri(V(i, q), V(i + 1, q), [x, p[1], z], k); else S.quad(V(i, p), V(i + 1, p), V(i + 1, q), V(i, q), k); }
}
const vaso = (S, x, z, y, c, k = 1) => tornio(S, x, z, [[0.22 * k, y], [0.13 * k, y + 0.12 * k], [0.12 * k, y + 0.25 * k], [0.36 * k, y + 0.62 * k], [0.3 * k, y + 0.78 * k], [0.42 * k, y + 0.9 * k], [0.05 * k, y + 1.02 * k], [0, y + 1.25 * k]], 7, c);
// ingombri: poligono [[x, z], …] pieno dalla quota y0 a y1, o cerchio
const ingombro = (S, p, y0, y1) => { const r = p.flatMap((q) => q), X = p.map((q) => q[0]), Z = p.map((q) => q[1]); S.coll.push({ r, bb: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], y0, y1 }); };
const piedi = (F, S, s, t) => { const p = F.P(s, t, 0); return S.ground(p[0], p[2]); };
// punto più basso del terreno lungo la facciata (il basamento scende fin lì)
const suolo = (F, S, t = 0.6) => { let g = 1e9; for (let i = 0; i <= 6; i++) g = Math.min(g, piedi(F, S, F.L * i / 6, t)); return g; };
// quota del sagrato: davanti al portale, a s metri lungo il muro
const sagrato = (F, S, s) => Math.max(piedi(F, S, s - 1.2, 1.2), piedi(F, S, s + 1.2, 1.2), piedi(F, S, s, 1.8)) + 0.12;
// muro a filo della carreggiata? Allora lesene e bugne partono sopra l'altezza dei furgoni
const suStrada = (F, S) => { for (let i = 0; i <= 8; i++) { const p = F.P(F.L * i / 8, 0.2, 0); for (const r of S.d.rd || []) { const w = r[1] / 2, a = r[4]; for (let k = 0; k + 3 < a.length; k += 2) { const u = a[k + 2] - a[k], v = a[k + 3] - a[k + 1], t = Math.max(0, Math.min(1, ((p[0] - a[k]) * u + (p[2] - a[k + 1]) * v) / (u * u + v * v || 1))); if (Math.hypot(p[0] - a[k] - u * t, p[2] - a[k + 1] - v * t) < w) return true; } } } return false; };
const sopraVia = (F, S) => { let g = -1e9; for (let i = 0; i <= 6; i++) g = Math.max(g, piedi(F, S, F.L * i / 6, 0.4)); return g + 4.6; };
// il punto cade dentro un palazzo del riquadro?
const dentro = (r, x, z) => { let d = false; const n = r.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) d = !d; return d; };
const pieno = (S, x, z, b0) => S.d.b.some((o) => o !== b0 && dentro(o.r, x, z));

// ------------------------------------------------------------------ facciate di chiesa a tre campate
// F = asse della facciata, g = quota del sagrato, c0-c1 = navata, ha/hc = altezze di ali e centro, h1 = primo ordine
function facciata(S, F, o) {
  const { lin } = S, { g, c0, c1, ha, hc, h1, base } = o, L = F.L, m = (c0 + c1) / 2, w = c1 - c0, Y = (h) => g + h;
  const M = lin(o.muro), P = lin(o.les), Z = lin(o.zocc), V = lin(0x20262b), PO = lin(0x4a3020), P2 = sc(P, 0.86), T = 0.42;
  // muri, zoccolo, specchi chiari
  F.box(0, c0, -0.5, 0.14, base, Y(ha[0]), M); F.box(c1, L, -0.5, 0.14, base, Y(ha[1]), M); F.box(c0, c1, -0.6, T, base, Y(hc), M);
  if (o.fasce) for (const [a, d, t, h] of [[0, c0, 0.14, ha[0]], [c0, c1, T, hc], [c1, L, 0.14, ha[1]]]) for (let y = 1.6, i = 0; y < h - 0.3; y += 0.62, i++) if (i % 2) F.pan(a, d, Y(y), Y(Math.min(h, y + 0.62)), t + 0.015, lin(o.fasce));
  F.box(-0.1, c0, 0.1, 0.3, base, Y(1.25), Z); F.box(c1, L + 0.1, 0.1, 0.3, base, Y(1.25), Z); F.box(c0 - 0.1, c1 + 0.1, T - 0.05, T + 0.2, base, Y(1.25), Z);
  // lesene con capitello
  const les = (s, t, y0, y1, k = 0.72) => { F.box(s - k / 2, s + k / 2, t - 0.04, t + 0.17, y0, y1 - 0.65, P); F.box(s - k * 0.62, s + k * 0.62, t - 0.04, t + 0.3, y1 - 0.65, y1, P2, { s: 1 }); F.box(s - k * 0.6, s + k * 0.6, t - 0.04, t + 0.24, y0, y0 + 0.4, P2); };
  const ali = [[0, c0, ha[0]], [c1, L, ha[1]]].filter(([a, d]) => d - a > 2.5);
  for (const [a, d] of ali) for (const s of [a + 0.55, d - 0.65]) les(s, 0.14, Y(1.25), Y(h1));
  for (const s of w > 7.5 ? [c0 + 0.5, c0 + 1.65, c1 - 1.65, c1 - 0.5] : [c0 + 0.5, c1 - 0.5]) { les(s, T, Y(1.25), Y(h1)); les(s, T, Y(h1 + 1), Y(hc - 0.9)); }
  // trabeazione, attici delle ali, cornice alta
  for (const [a, d] of ali) F.corn(a, d, 0.1, 0.42, Y(h1), Y(h1 + 0.95), P); F.corn(c0, c1, T - 0.05, 0.5, Y(h1), Y(h1 + 0.95), P); F.corn(c0, c1, T - 0.05, 0.6, Y(hc - 0.9), Y(hc), P);
  // portali: stipiti, architrave, timpano (curvo al centro), rosta o lunetta dipinta
  const porta = (s, l, h, t, gr) => {
    F.vano(s, l, base, Y(h), t, PO, P, gr ? 'a' : 't', gr ? 0.34 : 0.24, 0.2); F.pan(s - 0.03, s + 0.03, Y(0), Y(h), t + 0.05, V); for (const q of [-1, 1]) for (const [a, d] of [[0.1, 0.45], [0.52, 0.92]]) F.pan(s + q * l * 0.25 - l * 0.17, s + q * l * 0.25 + l * 0.17, Y(h * a), Y(h * d), t + 0.045, sc(PO, 1.6));
    if (gr) { for (const q of [-1, 1]) F.colo(s + q * (l / 2 + 0.95), t + 0.55, 0.24, Y(0.1), Y(h + 0.45), P, 'c', 8); F.corn(s - l / 2 - 1.35, s + l / 2 + 1.35, t, 0.75, Y(h + 0.45), Y(h + 1.0), P); F.estr(F.curva(s, l + 1.7, Y(h + 1.0), Y(h + 1.0) + (l + 1.7) * 0.42, 8), t - 0.05, t + 0.5, P); F.poli(F.curva(s, l + 0.9, Y(h + 1.1), Y(h + 1.0) + (l + 0.9) * 0.4, 8), t + 0.53, lin(o.lunetta || 0x6f8fa6)); }
  };
  porta(m, o.pw || 2.3, o.ph || 4.1, T, 1); for (const [a, d] of ali) porta((a + d) / 2, 1.45, 3.1, 0.14);
  for (const [a, d] of ali) { const s = (a + d) / 2, y = (4.6 + h1) / 2 + 0.1; if (o.rosoni) { F.poli(tondo(s, Y(y), 0.95, 0.95), 0.2, P); F.poli(tondo(s, Y(y), 0.68, 0.68), 0.23, V); for (let i = 0; i < 4; i++) { const e = i * PI / 4, u = [Math.cos(e) * 0.68, Math.sin(e) * 0.68], v = [-Math.sin(e) * 0.045, Math.cos(e) * 0.045]; F.poli([[s - u[0] - v[0], Y(y) - u[1] - v[1]], [s + u[0] - v[0], Y(y) + u[1] - v[1]], [s + u[0] + v[0], Y(y) + u[1] + v[1]], [s - u[0] + v[0], Y(y) - u[1] + v[1]]], 0.245, P2); } } else if (h1 > 6.4) F.vano(s, 1.1, Y(y - 0.7), Y(y + 0.7), 0.14, V, P, 0, 0.18); }
  // secondo ordine: finestrone e, ai lati, nicchie con statue
  const y0 = h1 + 1.7, y1 = Math.min(hc - 1.5, y0 + 3.4), fw = o.fin || 2.1;
  if (o.occhio) { const y = (h1 + 0.95 + hc - 0.9) / 2, r = Math.min(1.55, (hc - h1 - 1.9) / 2 - 0.35); F.poli(tondo(m, Y(y), r + 0.32, r + 0.32, 18), T + 0.1, P); F.poli(tondo(m, Y(y), r, r, 18), T + 0.13, V); for (let i = 0; i < 6; i++) { const e = i * PI / 6, u = [Math.cos(e) * r, Math.sin(e) * r], v = [-Math.sin(e) * 0.05, Math.cos(e) * 0.05]; F.poli([[m - u[0] - v[0], Y(y) - u[1] - v[1]], [m + u[0] - v[0], Y(y) + u[1] - v[1]], [m + u[0] + v[0], Y(y) + u[1] + v[1]], [m - u[0] + v[0], Y(y) - u[1] + v[1]]], T + 0.15, P2); } }
  else { F.arco(m, fw, Y(y0), Y(y1), T + 0.03, V, 0.28, P, 0.2, 8); F.box(m - 0.05, m + 0.05, T, T + 0.1, Y(y0), Y(y1 - 0.2), P2); F.box(m - fw / 2, m + fw / 2, T, T + 0.1, Y((y0 + y1) / 2), Y((y0 + y1) / 2 + 0.1), P2); }
  if (o.nicchie) for (const [s, t, y, h] of o.nicchie) { F.arco(s, h * 0.62, Y(y), Y(y + h * 1.35), t + 0.02, sc(M, 0.45), 0.16, P, 0.14, 6); F.box(s - h * 0.3, s + h * 0.3, t, t + 0.42, Y(y - 0.18), Y(y), P2, { s: 1 }); F.statua(s, t + 0.2, Y(y), h, lin(0xe9e6de), s < m ? -1 : 1); }
  // raccordi fra ali e centro: volute, o falda piena quando l'ala è alta
  for (const [a, z, h, l] of [[c0, -1, ha[0], c0], [c1, 1, ha[1], L - c1]]) if (l > 2.5 && hc - h > 1.6) {
    const e = Math.min(l - 0.6, 3.8), k = Math.min(hc - h - 0.9, 4.2), q = []; for (let i = 0; i <= 6; i++) { const u = i / 6 * PI / 2; q.push([a + z * e * (1 - Math.sin(u)), Y(h) + k * (1 - Math.cos(u))]); }
    for (let i = 0; i < 6; i++) F.estr([[q[i][0], Y(h)], [q[i + 1][0], Y(h)], q[i + 1], q[i]], -0.3, 0.2, P, 1); F.poli(tondo(a + z * (e - 0.55), Y(h) + 0.5, 0.5, 0.5, 10), 0.24, P2);
  }
  for (const [a, d, h] of ali) { F.corn(a, d, 0.1, 0.36, Y(h - 0.1), Y(h + 0.35), P); if (o.vasi) { const s = a ? L - 0.6 : 0.6, p = F.P(s, 0, 0); F.box(s - 0.35, s + 0.35, -0.35, 0.35, Y(h + 0.35), Y(h + 0.9), P2, { d: 1 }); vaso(S, p[0], p[2], Y(h + 0.9), P, 1.1); } }
  // coronamento
  const ht = Math.max(o.ht || 0, w * 0.24);
  if (o.curvo) { const q = []; for (let i = 0; i <= 10; i++) { const u = i / 10; q.push([c0 - 0.2 + (w + 0.4) * u, Y(hc) + ht * Math.pow(Math.sin(PI * u), 0.8)]); } for (let i = 0; i < 10; i++) { F.estr([[q[i][0], Y(hc)], [q[i + 1][0], Y(hc)], q[i + 1], q[i]], -0.4, T + 0.05, M, 1); F.estr([q[i], q[i + 1], [q[i + 1][0], q[i + 1][1] + 0.35], [q[i][0], q[i][1] + 0.35]], -0.45, T + 0.5, P, 1); } }
  else { F.front(c0, c1, Y(hc), ht, -0.4, T + 0.6, M, P, 0.42); F.poli([[c0, Y(hc)], [c1, Y(hc)], [m, Y(hc) + ht]], -0.4, M); }
  F.poli(tondo(m, Y(hc) + ht * 0.42, 0.6, 0.6, 12), T + 0.28, P); F.poli(tondo(m, Y(hc) + ht * 0.42, 0.42, 0.42, 12), T + 0.31, V);
  const yc = Y(hc) + ht + 0.35, F2 = lin(0x4a4d50); F.box(m - 0.35, m + 0.35, -0.25, 0.45, yc - 0.15, yc + 0.6, P2, { d: 1 }); F.box(m - 0.05, m + 0.05, 0.05, 0.15, yc + 0.6, yc + 2.3, F2, { d: 1 }); F.box(m - 0.45, m + 0.45, 0.05, 0.15, yc + 1.5, yc + 1.6, F2, { d: 1, s: 1 });
  // gradinata del portale: tanti gradini quanti ne chiede il terreno (che spesso scende di lato)
  let gm = 1e9; for (let i = 0; i <= 4; i++) for (const t of [1.2, 2.6]) gm = Math.min(gm, piedi(F, S, c0 + w * i / 4, t)); const N = Math.max(1, Math.min(12, Math.round((g - gm) / 0.17)));
  for (let i = 0; i < N; i++) F.box(m - w * 0.36 - (i + 1) * 0.3, m + w * 0.36 + (i + 1) * 0.3, T, T + 1.3 + (i + 1) * 0.3, base - 1, g - 0.17 * i - 0.02, sc(P, 0.93 - (i % 2) * 0.06));
  if (N > 3) { const a = m - w * 0.36 - N * 0.3, d = m + w * 0.36 + N * 0.3; ingombro(S, [F.P(a, 0, 0), F.P(d, 0, 0), F.P(d, T + 1 + N * 0.3, 0), F.P(a, T + 1 + N * 0.3, 0)].map((p) => [p[0], p[2]]), base - 1, g - 0.3); }
}
// fianchi: lesene e finestre a lunetta sui lati lunghi liberi
function fianchi(b, S, c, salta = []) {
  const V = S.lin(0x20262c), C = S.lin(c); for (let q = 0; q < b.r.length / 2; q++) { if (salta.includes(q)) continue; const F = lato(S, b, q); if (F.L < 6) continue; const e = F.P(F.L / 2, 0.8, 0); if (S.d.b.some((o) => o !== b && o.y1 > b.y1 - 3 && dentro(o.r, e[0], e[2]))) continue; const n = Math.max(1, Math.round(F.L / 6)), w = F.L / n; for (let i = 0; i <= n; i++) F.box(Math.max(0, i * w - 0.3), Math.min(F.L, i * w + 0.3), 0, 0.14, b.y0 - 0.3, b.y1 - 0.6, C); for (let i = 0; i < n; i++) F.arco((i + 0.5) * w, 1.7, b.y1 - 3.3, b.y1 - 1.6, 0.04, V, 0.2, C); F.corn(0, F.L, 0, 0.35, b.y1 - 0.65, b.y1 - 0.02, C); }
}
// campanile: marcapiani, cella con bifore, coronamento: 'cupola' ribassata a spicchi, 'cuspide', 'lanterna'
const campanile = (o) => ({ senza: o.tetto ? undefined : 'tetto', stile: { c: o.c, g: o.c, u: 7 }, fai(b, S) {
  const { lin } = S, C = lin(o.les), K = lin(o.c), V = lin(0x1c2024), n = b.r.length / 2, Y1 = b.y1, H = Y1 - b.y0; let x = 0, z = 0, A = 0; for (let q = 0; q < n; q++) { x += b.r[q * 2] / n; z += b.r[q * 2 + 1] / n; }
  for (let q = 0; q < n; q++) { const i = q * 2, j = (q + 1) % n * 2; A += (b.r[i] * b.r[j + 1] - b.r[j] * b.r[i + 1]) / 2; }
  const r = Math.sqrt(Math.abs(A)) / 2, h = o.cella || 5.4;
  for (let q = 0; q < n; q++) {
    const F = lato(S, b, q), L = F.L; if (L < 1.6) continue;
    const y0 = suStrada(F, S) ? sopraVia(F, S) : b.y0 - 0.3; F.box(-0.04, 0.55, 0, 0.13, y0, Y1 - 0.8, C); F.box(L - 0.55, L + 0.04, 0, 0.13, y0, Y1 - 0.8, C); for (const e of [0.36, 0.62, 1 - (h + 0.7) / H]) F.box(-0.15, L + 0.15, 0, 0.28, b.y0 + H * e, b.y0 + H * e + 0.42, C, { s: 1 });
    F.vano(L / 2, 0.55, b.y0 + H * 0.48, b.y0 + H * 0.48 + 1.3, 0.05, V, C, 0, 0.14, 0.06);
    F.arco(L / 2, Math.min(2.2, L * 0.42), Y1 - h + 0.4, Y1 - 1.3, 0.04, V, 0.24, C, 0.18, 8); F.balau(L / 2 - Math.min(1.1, L * 0.21), L / 2 + Math.min(1.1, L * 0.21), 0.14, Y1 - h + 0.4, 0.85, C); F.corn(0, L, 0, 0.5, Y1 - 0.8, Y1 + 0.02, C);
    if (o.orologio) { F.poli(tondo(L / 2, Y1 - h - 1.7, 1.05, 1.05, 14), 0.06, C); F.poli(tondo(L / 2, Y1 - h - 1.7, 0.9, 0.9, 14), 0.09, lin(0xf0ede4)); F.pan(L / 2 - 0.05, L / 2 + 0.05, Y1 - h - 1.7, Y1 - h - 1.0, 0.11, V); F.pan(L / 2, L / 2 + 0.5, Y1 - h - 1.75, Y1 - h - 1.65, 0.11, V); }
  }
  S.quad(...(() => { const F = [0, 1, 2, 3].map((i) => { const e = (i + 0.5) / 4 * n | 0; return [b.r[e * 2], Y1 + 0.01, b.r[e * 2 + 1]]; }); return F; })(), K);
  if ((S.d.ft || []).some((f) => (f[0] === 'O' || f[0] === 'A') && Math.hypot(f[1] - x, f[2] - z) < 3)) return;   // cupola o cuspide già nei dati (js/fonti.js)
  const F2 = lin(0x4a4d50); let top;
  if (o.cima === 'cupola') { const a = Y1 + 1.5; tornio(S, x, z, [[r * 0.95, Y1], [r * 0.95, a], [r * 1.06, a], [r * 1.06, a + 0.25]], 8, C, sc(C, 0.94)); const p = []; for (let i = 0; i <= 6; i++) { const u = i / 6 * PI / 2; p.push([Math.cos(u) * r, a + 0.25 + Math.sin(u) * r * 0.72]); } tornio(S, x, z, p, 16, lin(o.tetti[0]), lin(o.tetti[1])); top = a + 0.25 + r * 0.72; tornio(S, x, z, [[0.4, top - 0.2], [0.4, top + 0.7], [0, top + 1.2]], 8, C); top += 1.1; }
  else if (o.cima === 'cuspide') { top = Y1 + r * (o.kh || 3.2); tornio(S, x, z, [[r * 1.02, Y1], [r * 1.02, Y1 + 0.5], [r * 0.98, Y1 + 0.5], [0, top]], 8, lin(o.tetti[0]), lin(o.tetti[1])); }
  else { tornio(S, x, z, [[r * 0.72, Y1], [r * 0.72, Y1 + 2.4], [r * 0.86, Y1 + 2.4], [r * 0.86, Y1 + 2.8]], 8, C, sc(C, 0.92)); for (let i = 0; i < 8; i++) { const e = (i + 1) / 8 * 2 * PI, u = [Math.cos(e), Math.sin(e)], R = r * 0.72 * Math.cos(PI / 8) + 0.03, p = [x + u[0] * R, z + u[1] * R], v = [-u[1] * r * 0.15, u[0] * r * 0.15]; S.quad([p[0] - v[0], Y1 + 0.4, p[1] - v[1]], [p[0] + v[0], Y1 + 0.4, p[1] + v[1]], [p[0] + v[0], Y1 + 2, p[1] + v[1]], [p[0] - v[0], Y1 + 2, p[1] - v[1]], V); } top = Y1 + 2.8 + r * 0.9; const p = []; for (let i = 0; i <= 5; i++) { const u = i / 5 * PI / 2; p.push([Math.cos(u) * r * 0.8, Y1 + 2.8 + Math.sin(u) * r * 0.9]); } tornio(S, x, z, p, 12, lin(o.tetti[0]), lin(o.tetti[1])); }
  S.post(x, z, 0.05, top - 0.1, top + 1.9, F2); S.quad([x - 0.45, top + 1.2, z], [x + 0.45, top + 1.2, z], [x + 0.45, top + 1.32, z], [x - 0.45, top + 1.32, z], F2);
} });

// ------------------------------------------------------------------ Villa Faraggiana: rosso cupo, stucchi chiari, tetto dietro un parapetto
const ROSSO = 0x9c5549, STUCCO = 0xe6dcc6, PERS = 0x6f7a68;
const parapetto = (S, b, c, lati, h = 0.9, vasi = 0) => { const C = S.lin(c), n = b.r.length / 2; for (let q = 0; q < n; q++) { if (lati && !lati.includes(q)) continue; const F = lato(S, b, q); if (F.L < 1) continue; F.corn(0, F.L, 0, 0.45, b.y1 - 0.75, b.y1 + 0.05, C); F.box(-0.1, F.L + 0.1, -0.3, 0.12, b.y1, b.y1 + h, C, { d: 1 }); F.box(-0.2, F.L + 0.2, -0.4, 0.22, b.y1 + h, b.y1 + h + 0.14, sc(C, 0.93), { d: 1, s: 1 }); if (vasi && F.L > 6) for (const s of [0, F.L]) { const p = F.P(s, -0.1, 0); vaso(S, p[0], p[2], b.y1 + h + 0.14, C, vasi); } } };
// finestre di palazzo: cornici e cimase attorno alle finestre disegnate dallo shader (campate da L / n, piani da fh)
function cornici(F, S, g, fh, n, piani, C, w = 0.95) {
  const L = F.L, p = L / n; for (let i = 0; i < n; i++) for (const [k, tipo] of piani) {
    const s = p * (i + 0.5), a = g + fh * (k + 0.17), d = g + fh * (k + 0.86), q = w + 0.22;
    F.box(s - q, s - w, 0, 0.12, a, d, C); F.box(s + w, s + q, 0, 0.12, a, d, C); F.box(s - q - 0.1, s + q + 0.1, 0, 0.26, a - 0.16, a, C, { s: 1 }); F.box(s - q, s + q, 0, 0.14, d, d + 0.2, C, { s: 1 });
    if (tipo === 't') F.estr([[s - q - 0.12, d + 0.2], [s + q + 0.12, d + 0.2], [s, d + 0.75]], 0, 0.3, C); else if (tipo === 'c') F.estr(F.curva(s, q * 2 + 0.24, d + 0.2, d + 0.8, 6), 0, 0.3, C); else if (tipo === 'r') { F.estr([[s - q, d + 0.2], [s - q * 0.35, d + 0.62], [s, d + 0.78], [s + q * 0.35, d + 0.62], [s + q, d + 0.2]], 0, 0.22, C); F.poli(tondo(s, d + 0.48, 0.2, 0.24, 8), 0.24, sc(C, 0.8)); }
  }
}
const FAR = { u: [0.921, -0.389], n: [0.389, 0.921], c: [-857.05, 636.65] };   // assi del giardino: lungo la facciata, verso il cancello; centro della facciata
const farP = (s, t) => [FAR.c[0] + FAR.u[0] * s + FAR.n[0] * t, FAR.c[1] + FAR.u[1] * s + FAR.n[1] * t];
const FARAGGIANA = {
  senza: 'tutto', stile: { c: ROSSO, g: ROSSO, s: PERS, u: 0, fh: 5.35, rc: 0x9a8f7e },
  corpi(b) { const r = []; for (let i = 0; i < b.r.length; i += 2) r.push([b.r[i], b.r[i + 1]]); return [{ r, y0: b.y0 + 0.02, y1: b.y1, fh: (b.y1 - b.y0) / 3, u: 0, c: ROSSO, g: ROSSO, s: PERS, nb: 2.95 }]; },
  fai(b, S) {
    const { lin } = S, C = lin(STUCCO), C2 = sc(C, 0.86), V = lin(0x23292c), PO = lin(0x4b3222), n = b.r.length / 2, fh = (b.y1 - b.y0) / 3, y = b.y0;
    parapetto(S, b, STUCCO, null, 0.85);
    // tetto basso a padiglione dietro il parapetto (la pianta a T in due corpi)
    const tetto = (s0, s1, t0, t1, h, m) => { const c = lin(0x9d8f7a), P = (s, t, e) => { const p = farP(s, t); return [p[0], b.y1 + 0.15 + e, p[1]]; }, k = Math.min(s1 - s0, t1 - t0) / 2; if (s1 - s0 > t1 - t0) { const tm = (t0 + t1) / 2, A = P(s0 + k, tm, h), B = P(s1 - k, tm, h); S.quad(P(s0, t0, 0), P(s1, t0, 0), B, A, c); S.quad(P(s0, t1, 0), P(s1, t1, 0), B, A, sc(c, 1.06)); S.tri(P(s0, t0, 0), P(s0, t1, 0), A, sc(c, 0.94)); S.tri(P(s1, t0, 0), P(s1, t1, 0), B, c); } else { const sm = (s0 + s1) / 2, A = P(sm, t0 + (m ? 0 : k), h), B = P(sm, t1 - k, h); S.quad(P(s0, t0, 0), P(s0, t1, 0), B, A, sc(c, 0.94)); S.quad(P(s1, t0, 0), P(s1, t1, 0), B, A, c); S.tri(P(s0, t1, 0), P(s1, t1, 0), B, sc(c, 1.06)); } };
    tetto(-21.8, 21.2, -20.6, -11.8, 2.1); tetto(-10, 10, -16, -0.4, 2.3, 1);
    for (let q = 0; q < n; q++) {
      const F = lato(S, b, q), L = F.L; if (L < 3) continue; const nb = Math.max(1, Math.round(L / 2.95)), g = suolo(F, S), davanti = F.n[0] * FAR.n[0] + F.n[1] * FAR.n[1] > 0.9, centro = davanti && L > 15;
      for (const s of centro ? [0.35, L * 2 / 7, L * 5 / 7, L - 0.35] : [0.35, L - 0.35]) { F.box(s - 0.38, s + 0.38, 0, 0.16, y + fh, b.y1 - 0.75, C); F.box(s - 0.5, s + 0.5, 0, 0.3, b.y1 - 1.45, b.y1 - 0.75, C2, { s: 1 }); F.box(s - 0.5, s + 0.5, 0, 0.24, y + fh + 0.3, y + fh + 0.75, C2); for (let k = 0; k < 6; k++) F.box(s - 0.45, s + 0.45, 0, 0.18, y + k * 0.86 + 0.06, y + k * 0.86 + 0.78, C); }
      F.box(-0.1, L + 0.1, 0, 0.3, y + fh - 0.12, y + fh + 0.3, C, { s: 1 }); F.box(-0.05, L + 0.05, 0, 0.2, y + fh * 2 - 0.05, y + fh * 2 + 0.12, C, { s: 1 }); F.box(-0.06, L + 0.06, 0, 0.14, Math.min(g, y) - 0.4, y + 0.75, lin(0xb9b0a0));
      cornici(F, S, y, fh, nb, [[1, centro ? 'r' : 'c'], [2, 0]], C, 0.86);
      if (!centro) continue;
      // tre archi al piano terreno, balcone sul portale, attico mistilineo con lo stemma
      const m = L / 2, p = L / 7; for (const i of [-1, 0, 1]) { F.pan(m + p * i - 1.46, m + p * i + 1.46, y - 0.3, y + fh - 0.12, 0.03, lin(ROSSO)); F.arco(m + p * i, 1.85, y - 0.3, y + 4.1, 0.06, i ? V : PO, 0.3, C, 0.22, 8); if (i) { F.pan(m + p * i - 0.04, m + p * i + 0.04, y, y + 4, 0.1, C2); F.pan(m + p * i - 0.92, m + p * i + 0.92, y + 2.95, y + 3.05, 0.1, C2); } else for (const e of [-1, 1]) for (const [u, v] of [[0.3, 1.5], [1.7, 2.9]]) F.pan(m + e * 0.46 - 0.33, m + e * 0.46 + 0.33, y + u, y + v, 0.09, sc(PO, 1.6)); }
      for (const e of [-1, 1]) { F.box(m + e * (p * 1.5) - 0.3, m + e * (p * 1.5) + 0.3, 0, 0.5, y - 0.3, y + fh - 0.35, C2); }
      F.box(m - p * 1.7, m + p * 1.7, 0, 1.25, y + fh - 0.3, y + fh + 0.02, C, { s: 1 }); F.balau(m - p * 1.65, m + p * 1.65, 1.1, y + fh + 0.02, 0.95, C, 0.4); for (const e of [-1, 1]) F.box(m + e * p * 1.66 - 0.12, m + e * p * 1.66 + 0.12, 0, 1.25, y + fh, y + fh + 1.0, C);
      const Y = b.y1 + 0.98, q0 = [[-4.6, 0], [4.6, 0], [4.1, 0.7], [2.9, 1.0], [2.3, 1.9], [1.2, 2.6], [-1.2, 2.6], [-2.3, 1.9], [-2.9, 1.0], [-4.1, 0.7]].map(([a, d]) => [m + a, Y + d]);
      F.estr(q0, -0.35, 0.1, lin(ROSSO), 1); for (let i = 1; i < q0.length; i++) { const A = q0[i], B = q0[(i + 1) % q0.length]; if (i < q0.length) F.estr([A, B, [B[0], B[1] + 0.24], [A[0], A[1] + 0.24]], -0.45, 0.3, C, 1); }
      F.estr(tondo(m, Y + 1.25, 0.75, 0.95, 12), 0.1, 0.3, C); F.poli(tondo(m, Y + 1.25, 0.5, 0.68, 12), 0.32, lin(0x9c7f45)); F.estr([[m - 0.6, Y + 2.25], [m + 0.6, Y + 2.25], [m + 0.75, Y + 2.6], [m + 0.3, Y + 2.45], [m, Y + 2.75], [m - 0.3, Y + 2.45], [m - 0.75, Y + 2.6]], 0.1, 0.35, C);
      for (const s of [0.2, L * 0.24, L * 0.76, L - 0.2]) { const e = F.P(s, -0.1, 0); vaso(S, e[0], e[2], Y, C, 1.15); }
      F.box(m - 3.6, m + 3.6, 0, 1.6, g - 0.4, y - 0.02, lin(0xc9c2b2)); F.box(m - 4, m + 4, 0, 2.05, g - 0.4, (g + y) / 2 - 0.02, lin(0xbdb5a5));
    }
  },
};
// ali basse della villa: terrazze con la balaustra
const farAla = (lati) => ({ senza: 'tetto', stile: { c: ROSSO, g: ROSSO, s: PERS, u: 0 }, fai(b, S) {
  const C = S.lin(STUCCO), n = b.r.length / 2, T = []; for (let q = 0; q < n; q++) { T.push([b.r[q * 2], b.r[q * 2 + 1]]); const F = lato(S, b, q); if (F.L < 3) continue; F.corn(0, F.L, 0, 0.4, b.y1 + 0.2, b.y1 + 0.72, C); F.box(-0.05, F.L + 0.05, 0, 0.12, Math.min(suolo(F, S), b.y0) - 0.3, b.y0 + 0.6, S.lin(0xb9b0a0)); const m = Math.max(1, Math.round(F.L / 5)); if (!lati || lati.includes(q)) for (let i = 0; i < m; i++) { const s0 = F.L * i / m, s1 = F.L * (i + 1) / m; F.box(s0 - 0.25, s0 + 0.25, -0.25, 0.25, b.y1 + 0.72, b.y1 + 1.8, C, { d: 1 }); F.balau(s0 + 0.25, s1 - 0.25, 0, b.y1 + 0.72, 0.95, C, 0.5); const p = F.P(s0, 0, 0); if (i % 2 === 0) vaso(S, p[0], p[2], b.y1 + 1.8, C, 0.9); } for (let i = 0; i <= m; i++) { const s = F.L * i / m; F.box(Math.max(0, s - 0.3), Math.min(F.L, s + 0.3), 0, 0.12, b.y0, b.y1 + 0.2, C); } }
  tappo(S, T, b.y1 + 0.66, S.lin(0xb9ab97));
} });
// solaio su una pianta qualsiasi (ritaglio delle orecchie)
function tappo(S, P, y, c) {
  const R = P.slice(); let A = 0; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) R.reverse();
  const cr = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); let k = 0;
  while (R.length > 2 && k++ < 200) { let ok = false; for (let i = 0; i < R.length; i++) { const a = R[(i + R.length - 1) % R.length], b = R[i], d = R[(i + 1) % R.length]; if (cr(a, b, d) <= 1e-6 && R.length > 3) { if (Math.abs(cr(a, b, d)) < 1e-6) { R.splice(i, 1); ok = true; break; } continue; } if (R.some((p) => p !== a && p !== b && p !== d && cr(a, b, p) >= 0 && cr(b, d, p) >= 0 && cr(d, a, p) >= 0)) continue; S.tri([a[0], y, a[1]], [b[0], y, b[1]], [d[0], y, d[1]], c); R.splice(i, 1); ok = true; break; } if (!ok) break; }
}
// peschiera: vasca mistilinea di pietra con l'acqua, tritone generico su uno scoglio, balaustra e urne sul fondo
function peschiera(S, x, z, u, n, o = {}) {
  const { lin } = S, w = o.w || 6.2, d = o.d || 3, C = lin(0xd9d2c2), C2 = sc(C, 0.84), A = lin(0x3f6d68), SCO = lin(0x9a917f), P = (s, t) => [x + u[0] * s + n[0] * t, z + u[1] * s + n[1] * t];
  const q = [[-w, -d], [w, -d], [w, d * 0.35]]; for (let i = 0; i <= 8; i++) { const e = i / 8 * PI; q.push([Math.cos(e) * w * 0.55, d * 0.35 + Math.sin(e) * d * 0.95]); } q.push([-w, d * 0.35]);
  let g = -1e9, g0 = 1e9; for (const [s, t] of q) { const p = P(s, t), y = S.ground(p[0], p[1]); g = Math.max(g, y); g0 = Math.min(g0, y); } if (g - g0 > 1.4) g = g0 + 1.4;
  const R = q.map(([s, t]) => P(s, t)), I = q.map(([s, t]) => P(s * (1 - 0.42 / w), t - Math.sign(t) * 0.4)), Q = (p, y) => [p[0], y, p[1]], y1 = g + 0.62;
  for (let i = 0; i < R.length; i++) { const j = (i + 1) % R.length; S.quad(Q(R[i], g0 - 0.4), Q(R[j], g0 - 0.4), Q(R[j], y1), Q(R[i], y1), i % 2 ? C2 : sc(C, 0.92)); S.quad(Q(R[i], y1), Q(R[j], y1), Q(I[j], y1), Q(I[i], y1), C); S.quad(Q(I[i], y1), Q(I[j], y1), Q(I[j], y1 - 0.5), Q(I[i], y1 - 0.5), C2); }
  tappo(S, I, y1 - 0.22, A); ingombro(S, R, g0 - 1, y1);
  // scoglio e figura
  const c = P(0, 0.2), yw = y1 - 0.25; tornio(S, c[0], c[1], [[1.35, yw], [1.0, yw + 0.55], [0.7, yw + 1.0], [0.35, yw + 1.25], [0, yw + 1.3]], 7, SCO, sc(SCO, 0.8));
  const F = asse(S, P(-1, 0.2), P(1, 0.2), P(0, 9)), M = lin(0xe4dfd2); F.statua(1, 0, yw + 1.15, o.h || 1.9, M, 1);
  for (const e of [-1, 1]) { const N = 7, V = (i) => { const k = i / N; return [1 + e * (0.25 + k * 1.1), 0.35 - k * 0.2, yw + 1.1 - Math.sin(k * PI * 0.9) * 0.55 + k * 0.55, 0.2 * (1 - k) + 0.05]; }; for (let i = 0; i < N; i++) { const a = V(i), b = V(i + 1); for (const [f, h] of [[[0, 1], [1, 0]], [[1, 0], [0, -1]], [[0, -1], [-1, 0]], [[-1, 0], [0, 1]]]) S.quad(F.P(a[0], a[1] + f[0] * a[3], a[2] + f[1] * a[3]), F.P(a[0], a[1] + h[0] * a[3], a[2] + h[1] * a[3]), F.P(b[0], b[1] + h[0] * b[3], b[2] + h[1] * b[3]), F.P(b[0], b[1] + f[0] * b[3], b[2] + f[1] * b[3]), M); } }   // due code di pesce arricciate
  if (o.fondo !== 0) { const G = asse(S, P(-w, -d), P(w, -d), P(0, 9)); G.box(0, w * 2, -0.55, -0.02, g0 - 0.3, y1 + 1.5, C2, { d: 1 }); G.box(-0.15, w * 2 + 0.15, -0.7, 0.1, y1 + 1.5, y1 + 1.7, C, { d: 1, s: 1 }); for (const s of [w * 0.4, w, w * 1.6]) G.arco(s, 1.5, y1 - 0.1, y1 + 1.35, 0, lin(0x5b6a5c), 0.16, C, 0.1, 6); for (const s of [0.3, w * 0.7, w * 1.3, w * 2 - 0.3]) { const p = G.P(s, -0.3, 0); vaso(S, p[0], p[2], y1 + 1.7, C, 0.9); } ingombro(S, [P(-w, -d), P(w, -d), P(w, -d - 0.6), P(-w, -d - 0.6)], g0 - 1, y1 + 1.7); }
}
const fontanella = (S, x, z, r = 1.7, c = 0xd2cab9) => { const C = S.lin(c), g = S.ground(x, z); tornio(S, x, z, [[r, g - 0.4], [r, g + 0.5], [r - 0.22, g + 0.5], [r - 0.22, g + 0.3], [0, g + 0.3]], 12, C); tornio(S, x, z, [[r - 0.24, g + 0.36], [0, g + 0.36]], 12, S.lin(0x4a7a78)); tornio(S, x, z, [[0.3, g + 0.3], [0.16, g + 0.6], [0.16, g + 1.1], [0.72, g + 1.4], [0.6, g + 1.42], [0.12, g + 1.4], [0.1, g + 1.8], [0, g + 2]], 8, C); S.coll.push({ c: [x, z, r] }); };
// aiuola tonda di bosso con le vie a raggiera (parterre)
function parterre(S, x, z, k = 1) {
  const V = S.lin(0x3f5f2f), V2 = S.lin(0x4d7038), R = S.lin(0xa8534f), g = (a, b) => S.ground(a, b), T = Math.atan2(FAR.n[1], FAR.n[0]);
  const siepe = (r0, r1, a0, a1, h) => { const N = 3; for (let i = 0; i < N; i++) { const e = a0 + (a1 - a0) * i / N, f = a0 + (a1 - a0) * (i + 1) / N, p = (r, w) => [x + Math.cos(w) * r * k, z + Math.sin(w) * r * k], A = p(r0, e), B = p(r1, e), C = p(r1, f), D = p(r0, f), q = (m, y) => [m[0], g(...m) + y, m[1]]; S.quad(q(B, -0.1), q(C, -0.1), q(C, h), q(B, h), V); S.quad(q(A, -0.1), q(D, -0.1), q(D, h), q(A, h), V); S.quad(q(A, h), q(B, h), q(C, h), q(D, h), V2); if (!i) S.quad(q(A, -0.1), q(B, -0.1), q(B, h), q(A, h), V); if (i === N - 1) S.quad(q(D, -0.1), q(C, -0.1), q(C, h), q(D, h), V); } };
  for (let i = 0; i < 4; i++) { const a = T + i * PI / 2 + 0.16; siepe(7.8, 8.6, a, a + PI / 2 - 0.32, 0.6); siepe(11.4, 12.2, a, a + PI / 2 - 0.32, 0.6); }
  const y = g(x, z); tornio(S, x, z, [[3.4 * k, y - 0.2], [3.4 * k, y + 0.5], [2.9 * k, y + 0.5], [2.6 * k, y + 0.4]], 12, V, V2); tornio(S, x, z, [[2.7 * k, y + 0.42], [1.2 * k, y + 0.62], [0, y + 0.7]], 10, R, V2);
}
const pilone = (S, x, z, y, h, c) => { const C = S.lin(c); tornio(S, x, z, [[0.75, y - 0.5], [0.75, y + 0.5], [0.6, y + 0.55], [0.6, y + h - 0.5], [0.82, y + h - 0.35], [0.82, y + h], [0, y + h]], 4, C, sc(C, 0.94)); vaso(S, x, z, y + h, C, 1.1); S.coll.push({ c: [x, z, 0.7] }); };
function giardinoFar(S) {
  for (const e of [-1, 1]) { const p = farP(e * 36.2, 14.4); peschiera(S, p[0], p[1], FAR.u, FAR.n); }
  fontanella(S, -855, 644.6, 2.2); parterre(S, -875, 699.2); parterre(S, -802.5, 670.8);
  for (const e of [-1, 1]) { const p = farP(e * 3.4, 86.6); pilone(S, p[0], p[1], S.ground(p[0], p[1]), 3.6, 0xd6ccb8); }
}

// ------------------------------------------------------------------ N.S. della Concordia: marmo rosa, travertino, pietra del Finale; sagrato di ciottoli bianchi e neri
const CONC = { tetto: 0x9b9486, lato: 0xe2cdb6 };
function concordia(b, S) {
  const F = asse(S, [-859.3, 1080.7], [-835.6, 1076.1], [-846, 1095]), g = sagrato(F, S, 13.5), H = (y) => y - g;
  facciata(S, F, { g, base: suolo(F, S) - 0.5, c0: 8.9, c1: 18.05, ha: [H(16.35) + 1.0, H(16.52) + 1.0], hc: H(b.y1) + 0.6, h1: 7.4, ht: cima(b) - b.y1 + 0.3, muro: 0xd8a795, les: 0xeadfca, zocc: 0xc4b49b, vasi: 1, lunetta: 0x8aa3b0, ph: 4.4, pw: 2.5 });
}
// disegno steso sul terreno: campo(s, t) è una funzione continua e ogni intervallo fra due interi è una fascia di colore; i
// triangoli della griglia si tagliano lungo i confini, così le curve sono lisce con poche maglie. P(s, t) -> [x, z]
function fasce(S, P, W, H, m, n, campo, tinta, dy = 0.05) {
  const V = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const s = i / m, t = j / n, p = P((s - 0.5) * W, (t - 0.5) * H); V.push([p[0], S.ground(p[0], p[1]) + dy, p[1], campo(s, t)]); }
  const taglia = (q, k, e) => { const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], da = (a[3] - k) * e, db = (b[3] - k) * e; if (da >= 0) o.push(a); if (da * db < 0) { const f = da / (da - db); o.push(a.map((v, h) => v + (b[h] - v) * f)); } } return o; };
  const tri = (...q) => { const v = q.map((a) => a[3]), k1 = Math.floor(Math.max(...v) - 1e-9); for (let k = Math.floor(Math.min(...v)); k <= k1; k++) { const o = taglia(taglia(q, k, 1), k + 1, -1); for (let i = 1; i + 1 < o.length; i++) S.tri(o[0].slice(0, 3), o[i].slice(0, 3), o[i + 1].slice(0, 3), tinta(k)); } };
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i; tri(V[a], V[a + 1], V[a + m + 2]); tri(V[a], V[a + m + 2], V[a + m + 1]); }
}
function risseu(S, x, z, u, W, H) {   // rosone a stella con cornici concentriche, d'invenzione
  const n = [-u[1], u[0]], B = S.lin(0xd9d6cc), N = S.lin(0x45474a), G = S.lin(0x8d8a82), P = (s, t) => [x + u[0] * s + n[0] * t, z + u[1] * s + n[1] * t], R = Math.min(W, H) / 2 * 0.86, q = 32, Q = (r, i) => { const a = i / q * 2 * PI, p = P(Math.cos(a) * r, Math.sin(a) * r); return [p[0], S.ground(p[0], p[1]) + 0.05, p[1]]; };
  const rr = [0, 0.16, 0.34, 0.52, 0.7, 0.8, 0.9, 1], t = (k, i) => (k === 0 ? N : k === 1 ? (i % 4 < 2 ? B : N) : k === 2 ? (i % 4 < 2 ? N : B) : k === 3 ? (i % 8 < 4 ? B : G) : k === 4 ? N : k === 5 ? (i % 2 ? N : B) : N);
  for (let k = 0; k < rr.length - 1; k++) for (let i = 0; i < q; i++) { const a = Q(rr[k] * R, i), b = Q(rr[k] * R, i + 1), c = Q(rr[k + 1] * R, i + 1), d = Q(rr[k + 1] * R, i); if (!k) S.tri(a, c, d, t(k, i)); else S.quad(a, b, c, d, t(k, i)); }
  // quattro angoli e la cornice quadrata attorno
  const bord = (r, e) => { const a = e / q * 2 * PI, c = Math.cos(a), s = Math.sin(a), k = Math.min(W / 2 / Math.max(Math.abs(c), 1e-6), H / 2 / Math.max(Math.abs(s), 1e-6)); const l = R + (k - R) * r, p = P(c * l, s * l); return [p[0], S.ground(p[0], p[1]) + 0.05, p[1]]; };
  for (let i = 0; i < q; i++) for (const [a, b, c] of [[0, 0.45, B], [0.45, 0.62, G], [0.62, 1, i % 2 ? B : N]]) S.quad(bord(a, i), bord(a, i + 1), bord(b, i + 1), bord(b, i), c);
}

// ------------------------------------------------------------------ S. Nicolò, Albisola Superiore: facciata barocca crema e bianca su un sagrato alto
function nicolo(b, S) {
  const F = asse(S, [-343.9, -292.1], [-343.5, -272], [-360, -282]), g = sagrato(F, S, 10.65), H = (y) => y - g, hc = H(b.y1) + 1.2;
  facciata(S, F, { g, base: suolo(F, S) - 0.5, c0: 6.7, c1: 14.6, ha: [Math.max(6.2, H(29.02) + 0.5), Math.max(6.2, H(28.04) + 0.9)], hc: Math.max(hc, 12.4), h1: Math.min(6.6, hc * 0.52), ht: cima(b) - b.y1, muro: 0xead9ad, les: 0xf0ebdf, zocc: 0xaaa396, vasi: 1, curvo: 1, lunetta: 0x7fa0b4 });
}
// ------------------------------------------------------------------ S. Michele, Celle: intonaco bianco avorio, tre portali di marmo coi rosoni
function michele(b, S) {
  const F = asse(S, [2447.4, -976.4], [2468.1, -976.8], [2457, -960]), g = sagrato(F, S, 10.1), H = (y) => y - g;
  facciata(S, F, { g, base: suolo(F, S) - 0.6, c0: 4.75, c1: 15.45, ha: [H(26.06) + 0.7, H(25.28) + 0.9], hc: H(b.y1) + 0.9, h1: 7.6, ht: cima(b) - b.y1 + 0.2, muro: 0xe9dfc6, les: 0xf6f3ea, zocc: 0xb5aea0, vasi: 1, rosoni: 1, lunetta: 0x6c93b8, pw: 2.5, ph: 4.3 });
}
// ------------------------------------------------------------------ N.S. della Consolazione, Celle: facciata a fasce di due colori
function consolazione(b, S) {
  let F = null; for (let q = 0; q < b.r.length / 2; q++) { const l = lato(S, b, q); if (l.L > 6 && l.n[0] < -0.7) { if (!F || l.L > F.L) F = l; } } if (!F) return;
  const g = sagrato(F, S, F.L / 2), H = (y) => y - g, L = F.L; facciata(S, F, { g, base: suolo(F, S) - 0.5, c0: 0, c1: L, ha: [1, 1], hc: H(b.y1) + 0.6, h1: Math.max(4.9, H(b.y1) * 0.52), ht: cima(b) - b.y1 + 0.3, muro: 0xe8dcc4, fasce: 0xc79a86, les: 0xefe8d8, zocc: 0x9d978b, occhio: 1, ph: 3, pw: 1.9, lunetta: 0x7f9cb0 });
}

// ------------------------------------------------------------------ Santuario della Misericordia: pietra rosata del Finale e marmo bianco, tre porte e tre nicchie
function santuario(b, S) {
  const F = asse(S, [-6299.9, -835.4], [-6280.1, -843.7], [-6284, -820]), g = sagrato(F, S, 10.5), H = (y) => y - g, hc = H(b.y1) + 1.6;
  facciata(S, F, { g, base: suolo(F, S) - 0.5, c0: 6.35, c1: 14.7, ha: [H(104.9) + 1.3, H(105.2) + 1.1], hc: Math.max(hc, 13.6), h1: 7.4, ht: cima(b) - b.y1 + 0.2, muro: 0xd9b7a0, les: 0xefeae0, zocc: 0xb7a898, vasi: 1, lunetta: 0xcfc4b4, nicchie: [[3.2, 0.14, 5.35, 1.5], [17.4, 0.14, 5.35, 1.5]], pw: 2.4, ph: 4.2, fin: 2.3 });
}
function fontanaSantuario(S, x, z) {   // vasca di marmo della piazza: ottagono mistilineo, coppa e pinnacolo
  const C = S.lin(0xdcd6c9), A = S.lin(0x4a7a78), g = S.ground(x, z); tornio(S, x, z, [[3.9, g - 0.4], [3.9, g + 0.16], [3.3, g + 0.16]], 8, sc(C, 0.82)); tornio(S, x, z, [[2.9, g + 0.1], [3.0, g + 0.35], [2.8, g + 0.45], [2.95, g + 0.95], [2.6, g + 0.95], [2.6, g + 0.5]], 8, C, sc(C, 0.93)); tornio(S, x, z, [[2.62, g + 0.78], [0, g + 0.78]], 8, A);
  tornio(S, x, z, [[0.75, g + 0.5], [0.75, g + 1.1], [0.35, g + 1.3], [0.3, g + 2.1], [1.45, g + 2.5], [1.35, g + 2.62], [0.25, g + 2.5], [0.2, g + 3.3], [0.55, g + 3.5], [0.15, g + 3.7], [0, g + 4.4]], 10, C, sc(C, 0.94)); S.coll.push({ c: [x, z, 3.1] });
}
const intonaco = (c, g, s, altro) => ({ stile: { c, g: g ?? c, ...(s ? { s } : null), ...altro } });
// ospizi del Santuario: intonaco chiaro, marcapiani e cornice
const ospizio = (c, altro = {}) => ({ stile: { c, g: sc3(c, 0.93), s: 0x5d6d5e, u: 0, ...altro }, fai(b, S) { const C = S.lin(0xe9e1cf); for (let q = 0; q < b.r.length / 2; q++) { const F = lato(S, b, q); if (F.L < 7) continue; const y0 = suStrada(F, S) ? sopraVia(F, S) : b.y0; if (y0 > b.y1 - 1.2) continue; F.corn(0, F.L, 0, 0.45, b.y1 - 0.6, b.y1, C); const k = Math.ceil((y0 - b.y0 + 0.1) / b.fh); F.box(0, F.L, 0, 0.12, b.y0 + b.fh * k, b.y0 + b.fh * k + 0.25, C, { s: 1 }); F.box(0, 0.6, 0, 0.1, y0, b.y1 - 0.6, C); F.box(F.L - 0.6, F.L, 0, 0.1, y0, b.y1 - 0.6, C); } } });
const sc3 = (v, k) => (Math.min(255, ((v >> 16) & 255) * k) << 16) | (Math.min(255, ((v >> 8) & 255) * k) << 8) | Math.min(255, (v & 255) * k);

// ------------------------------------------------------------------ Villa Gavotti: corpo alto, due bracci bassi a terrazza attorno al giardino, scalinate verso la peschiera
const GAV = 0xe7cf9f, GAVL = 0xf0e6cf;
const GAVOTTI = {
  stile: { c: GAV, g: 0xdcc392, s: 0x4f6f57, u: 0, fh: 4.4, rc: 0xa89a83 },
  fai(b, S) {
    const C = S.lin(GAVL), n = b.r.length / 2; for (let q = 0; q < n; q++) { const F = lato(S, b, q), L = F.L; if (L < 4) continue; F.corn(0, L, 0, 0.7, b.y1 - 0.95, b.y1, C); F.box(-0.06, L + 0.06, 0, 0.2, b.y0 + b.fh, b.y0 + b.fh + 0.35, C, { s: 1 }); const via = suStrada(F, S); for (const s of [0.45, L - 0.45]) { F.box(s - 0.45, s + 0.45, 0, 0.13, via ? sopraVia(F, S) : b.y0, b.y1 - 0.95, C); if (!via) for (let y = b.y0 + 0.3; y < b.y0 + b.fh - 0.6; y += 0.8) F.box(s - 0.52, s + 0.52, 0, 0.18, y, y + 0.66, C); }
      if (L > 14) { const m = Math.max(1, Math.round(L / 3.3)); cornici(F, S, b.y0, b.fh, m, [[1, 'r'], [2, 'c']], C, 0.9); if (F.n[1] > 0.6) { const s = L / 2; F.pan(s - 1.6, s + 1.6, b.y0 - 0.3, b.y0 + b.fh - 0.1, 0.03, S.lin(0xdcc392)); F.arco(s, 2.3, b.y0 - 0.3, b.y0 + 3.6, 0.06, S.lin(0x4a3422), 0.34, C, 0.25, 8); F.box(s - 2.2, s + 2.2, 0, 1.1, b.y0 + b.fh, b.y0 + b.fh + 0.3, C, { s: 1 }); F.balau(s - 2.1, s + 2.1, 1.0, b.y0 + b.fh + 0.3, 0.95, C, 0.36); } } }
  },
};
const gavAla = (fronte) => ({ senza: 'tetto', stile: { c: GAV, g: 0xdcc392, s: 0x4f6f57, u: 7 }, fai(b, S) {
  const C = S.lin(GAVL), V = S.lin(0x2a2f30), T = [], n = b.r.length / 2, y1 = b.y1 + 0.7; for (let q = 0; q < n; q++) { T.push([b.r[q * 2], b.r[q * 2 + 1]]); const F = lato(S, b, q), L = F.L; if (L < 2) continue; const m = Math.max(1, Math.round(L / 4.2)), w = L / m, e = F.P(L / 2, 0.9, 0); F.corn(0, L, 0, 0.35, y1 - 0.5, y1, C); if (S.d.b.some((o) => o !== b && dentro(o.r, e[0], e[2]) && o.y1 > b.y1 - 1)) continue;
    F.balau(0.2, L - 0.2, -0.1, y1, 0.95, C, 0.5); for (let i = 0; i <= m; i++) { const s = Math.min(L - 0.25, Math.max(0.25, i * w)); F.box(s - 0.28, s + 0.28, 0, 0.14, b.y0 - 0.3, y1 - 0.5, C); F.box(s - 0.25, s + 0.25, -0.32, 0.14, y1, y1 + 1.1, C, { d: 1 }); if (i % 2 === 0) { const p = F.P(s, -0.1, 0); vaso(S, p[0], p[2], y1 + 1.1, C, 0.9); } }
    if (fronte(F)) { const h = Math.min(4.2, b.y1 - b.y0 - 0.9); for (let i = 0; i < m; i++) F.arco((i + 0.5) * w, Math.min(2.4, w * 0.62), b.y0 - 0.3, b.y0 + h, 0.05, i % 3 === 1 ? S.lin(0x5a4632) : V, 0.24, C, 0.16, 8); } }
  tappo(S, T, y1 - 0.04, S.lin(0xb7a88f));
} });
const GAVC = [-338, 84];   // centro del giardino
const versoGav = (F) => { const p = F.P(F.L / 2, 0, 0); return (GAVC[0] - p[0]) * F.n[0] + (GAVC[1] - p[2]) * F.n[1] > 0 && F.L > 4; };
function giardinoGav(S) {
  const u = [0.52, 0.854], n = [-0.854, 0.52];   // il bacino guarda verso ponente, fra le due scalinate
  peschiera(S, -314, 94.2, u, n, { w: 6, d: 4.6, h: 2.6 });
  for (const [x, z] of [[-368.3, 78.5], [-351.3, 87.7], [-336.6, 62.3], [-354, 51.5]]) fontanella(S, x, z, 2.35);
  // scalinate curve: due rampe che scendono dalle terrazze dei bracci verso la vasca
  const C = S.lin(0xd8d0bf), C2 = S.lin(GAVL); for (const [x0, z0, x1, z1, y1] of [[-314.6, 71.2, -319.8, 79.2, 4.2], [-326.4, 113.6, -323.4, 103.6, 4.2]]) { const N = 9, dx = (x1 - x0), dz = z1 - z0, L = Math.hypot(dx, dz), U = [dx / L, dz / L], W = 1.7; if (pieno(S, x1, z1)) continue; let g = 1e9; for (const k of [0, 1]) g = Math.min(g, S.ground(x0 + dx * k, z0 + dz * k)); const F = asse(S, [x0 - U[1] * -W, z0 + U[0] * -W], [x1 - U[1] * -W, z1 + U[0] * -W], [x0 - U[1] * -W * 3, z0 + U[0] * -W * 3]); for (let i = 0; i < N; i++) F.box(L * i / N, L * (i + 1) / N, -W * 2, 0, g - 0.4, g + y1 * (1 - i / N), i % 2 ? C : sc(C, 0.95), { d: 1 }); for (const t of [-W * 2, 0]) F.estr([[0, g + y1], [L, g + 0.45], [L, g + 1.3], [0, g + y1 + 0.95]], t - 0.12, t + 0.12, C2, 1); ingombro(S, [F.P(0, 0.1, 0), F.P(L * 0.85, 0.1, 0), F.P(L * 0.85, -W * 2 - 0.1, 0), F.P(0, -W * 2 - 0.1, 0)].map((p) => [p[0], p[2]]), g - 1, g + y1 * 0.6); }
}

// ------------------------------------------------------------------ Palazzo di Vetro: lama di vetro fra due testate cieche, solette e montanti sottili
const VETRO = {
  senza: 'tetto', stile: { c: 0xdfe3e2, g: 0xc9cfcf, u: 8, fh: 2.93 },
  fai(b, S) {
    const { lin } = S, C = lin(0xe9e7e0), K = lin(0x3d474c), AZ = lin(0x5d8790), n = b.r.length / 2, y1 = b.y1 + 0.7, N = Math.round((b.y1 - b.y0) / b.fh), T = [];
    for (let q = 0; q < n; q++) {
      const F = lato(S, b, q), L = F.L; T.push([b.r[q * 2], b.r[q * 2 + 1]]); if (L < 1) continue;
      F.box(-0.15, L + 0.15, -0.35, 0.35, y1 - 0.35, y1 + 0.35, C, { s: 1, d: 1 });
      if (L > 20) { const m = Math.round(L / 1.65); for (let i = 0; i <= m; i++) { const s = L * i / m; F.box(s - 0.045, s + 0.045, 0, 0.22, b.y0 + b.fh, y1 - 0.35, i % 4 ? K : C); } for (let k = 1; k < N; k++) { F.box(0, L, 0, 0.3, b.y0 + b.fh * k - 0.16, b.y0 + b.fh * k + 0.12, C, { s: 1 }); F.pan(0, L, b.y0 + b.fh * k + 0.12, b.y0 + b.fh * k + 0.85, 0.05, AZ); } const p = Math.round(L / 5.5); for (let i = 0; i <= p; i++) F.box(L * i / p - 0.2, L * i / p + 0.2, 0, 0.4, b.y0 - 0.3, b.y0 + b.fh, C); }
      else { F.box(0, L, 0, 0.1, b.y0 - 0.3, y1 - 0.35, C); if (L > 7.5) for (let k = 1; k < N; k++) F.pan(L / 2 - 0.6, L / 2 + 0.6, b.y0 + b.fh * k + 0.5, b.y0 + b.fh * k + 2.4, 0.13, K); }
    }
    tappo(S, T, y1 + 0.02, lin(0x9b9d98)); const F = lato(S, b, 1); F.box(F.L * 0.25, F.L * 0.85, -5.6, -3.2, y1, y1 + 2.3, lin(0xc4c5bf), { d: 1 }); F.box(F.L * 0.27, F.L * 0.83, -5.5, -3.3, y1 + 2.3, y1 + 2.45, C, { d: 1, s: 1 });
  },
};

// ------------------------------------------------------------------ serbatoi di Legino: cilindri bianchi, tetto a cono ribassato, scala a chiocciola e ringhiera
const altezzaSerb = (b) => { let a = 1e9, c = -1e9; for (let i = 0; i < b.r.length; i += 2) { a = Math.min(a, b.r[i]); c = Math.max(c, b.r[i]); } return c - a > 13 ? 11 : 8.4; };
const SERB = { senza: 'tutto', stile: (b) => { b.y1 = Math.max(b.y1, b.y0 + altezzaSerb(b)); b.u = 7; }, fai(b, S) {
  const { lin } = S, n = 24, C = lin(0xdedcd3), C2 = lin(0xd8d6cd), K = lin(0x8d9294), R = lin(0xa9754f); let x = 0, z = 0; const m = b.r.length / 2; for (let i = 0; i < m; i++) { x += b.r[i * 2] / m; z += b.r[i * 2 + 1] / m; }
  let r = 0; for (let i = 0; i < m; i++) r += Math.hypot(b.r[i * 2] - x, b.r[i * 2 + 1] - z) / m; const g = Math.min(b.y0, S.ground(x, z)) - 0.4, Y = b.y1, H = Y - b.y0, V = (i, q, y) => { const a = i / n * 2 * PI; return [x + Math.cos(a) * q, y, z + Math.sin(a) * q]; };
  const fa = 5, ys = [g, ...Array.from({ length: fa }, (_, i) => b.y0 + H * (i + 1) / fa)]; for (let k = 0; k < fa; k++) for (let i = 0; i < n; i++) S.quad(V(i, r, ys[k]), V(i + 1, r, ys[k]), V(i + 1, r, ys[k + 1]), V(i, r, ys[k + 1]), k === 0 && (i * 5) % 7 < 2 ? sc(C2, 0.93) : k % 2 ? C2 : C);
  for (const [y, h] of [[b.y0 + 0.02, 0.22], [Y - 0.3, 0.3]]) for (let i = 0; i < n; i++) { S.quad(V(i, r + 0.12, y), V(i + 1, r + 0.12, y), V(i + 1, r + 0.12, y + h), V(i, r + 0.12, y + h), K); S.quad(V(i, r, y + h), V(i + 1, r, y + h), V(i + 1, r + 0.12, y + h), V(i, r + 0.12, y + h), K); }
  if (r > 14) { for (let i = 0; i < n; i++) { S.quad(V(i, r, Y), V(i + 1, r, Y), V(i + 1, r - 0.1, Y - 2.2), V(i, r - 0.1, Y - 2.2), sc(C2, 0.8)); S.tri(V(i, r - 0.1, Y - 2.2), V(i + 1, r - 0.1, Y - 2.2), [x, Y - 2.1, z], i % 2 ? lin(0xc9bda6) : lin(0xc2b59d)); } }   // tetto galleggiante, più basso dell'orlo
  else for (let i = 0; i < n; i++) { S.quad(V(i, r, Y), V(i + 1, r, Y), V(i + 1, r * 0.3, Y + r * 0.09), V(i, r * 0.3, Y + r * 0.09), i % 2 ? C : sc(C, 0.97)); S.tri(V(i, r * 0.3, Y + r * 0.09), V(i + 1, r * 0.3, Y + r * 0.09), [x, Y + r * 0.115, z], C); }
  // ringhiera e scala
  for (let i = 0; i < n; i++) { for (const h of [0.55, 1.05]) S.quad(V(i, r, Y + h), V(i + 1, r, Y + h), V(i + 1, r, Y + h + 0.05), V(i, r, Y + h + 0.05), K); const a = V(i, r, Y); S.post(a[0], a[2], 0.03, Y, Y + 1.1, K); }
  const p0 = m % 7, N = 14, arc = Math.min(1.6, H * 1.25 / r); for (let i = 0; i < N; i++) { const a0 = p0 + arc * i / N, a1 = p0 + arc * (i + 1) / N, h = b.y0 + H * (i + 0.6) / N, q = (a, d, y) => [x + Math.cos(a) * (r + d), y, z + Math.sin(a) * (r + d)]; S.quad(q(a0, 0, h), q(a1, 0, h), q(a1, 0.8, h), q(a0, 0.8, h), K); S.quad(q(a0, 0.8, h), q(a1, 0.8, h + H / N), q(a1, 0.8, h + H / N + 0.95), q(a0, 0.8, h + 0.95), i % 2 ? R : K); }
} };

// ------------------------------------------------------------------ Lungomare degli Artisti: diciannove disegni astratti d'invenzione, uno ogni 40 m
const LUNGO = [[-1040.7, 1369], [-1016.2, 1325.9], [-1005.9, 1311.8], [-989.3, 1290.3], [-974.6, 1274.2], [-964.5, 1264.5], [-946.7, 1248.3], [-922.2, 1229.2], [-913.3, 1223.4], [-905.1, 1218.3], [-883.7, 1206.3], [-865.7, 1197.4], [-809.7, 1174.5], [-794.3, 1165.9], [-733.3, 1132.9], [-699.1, 1111.6], [-657.2, 1088.5], [-633.3, 1075.2], [-624.2, 1070.6], [-616.4, 1067.7], [-609.5, 1065.9], [-578, 1057.9], [-539.6, 1047], [-514.5, 1037.2], [-445.7, 1010.8], [-414.7, 998.9]];
const TINTE = [[0xe8e2d2, 0x24506e, 0xc8452f, 0xe0a92e, 0x2b2d30], [0xe9e4d8, 0x2f7d74, 0xd9763a, 0x33373b, 0x9fc0c4], [0xddd6c6, 0x8f2f2b, 0x2d3f66, 0xd8b45a, 0x6f8f5a], [0xece8de, 0x33373b, 0x4f8fb3, 0xc9563c, 0xd9cfa8], [0xe3dccb, 0x5a3f6b, 0xd99a2f, 0x3c7f8c, 0x2b2d30]];
function disegno(S, x, z, u, k) {
  const n = [-u[1], u[0]], T = TINTE[k % TINTE.length].map(S.lin), W = 7, H = 3, P = (s, t) => [x + u[0] * s + n[0] * t, z + u[1] * s + n[1] * t], f = k * 1.7, R = (a) => (i) => T[a[((i % a.length) + a.length) % a.length]];
  const tipi = [
    [(s, t) => 20 + (t + 0.2 * Math.sin(s * 7 + f)) * 5, R([0, 1, 2, 3, 0, 4])],                                                              // onde
    [(s, t) => Math.min(Math.hypot((s - 0.3) * 2.33, t - 0.5), Math.hypot((s - 0.76) * 2.33, t - 0.42) * 1.25) * 9, R([2, 3, 0, 1, 0, 4, 0])],   // due soli
    [(s, t) => 20 + (Math.atan2(t - 1.2, (s - 0.5) * 2.33) + 3.2) * 6, R([0, 1, 0, 3, 0, 2])],                                                  // ventaglio
    [(s, t) => 20 + (Math.sin(s * 8 + f) + Math.sin(t * 7 - f) + Math.sin((s + t) * 6)) / 0.7, R([0, 3, 2, 1, 4])],                              // macchie
    [(s, t) => 20 + (s * 2.33 + t * (k % 2 ? 1 : -1)) * 3.4 + 0.35 * Math.sin(t * 6 + f), R([0, 0, 2, 0, 4, 1, 0, 3])],                          // diagonali
  ];
  const [campo, tinta] = tipi[(k * 3 + Math.floor(k / 5)) % tipi.length]; fasce(S, P, W, H, 20, 8, campo, tinta);
  // cornice scura attorno, sullo stesso piano (non si sovrappone al disegno)
  const A = W / 2, B = H / 2, e = 0.22, Q = (s, t) => { const p = P(s, t); return [p[0], S.ground(p[0], p[1]) + 0.05, p[1]]; }, N = 7;
  for (const g of [-1, 1]) { for (let i = 0; i < N; i++) { const a = -A + W * i / N, b = -A + W * (i + 1) / N; S.quad(Q(a, g * B), Q(b, g * B), Q(b, g * (B + e)), Q(a, g * (B + e)), T[4]); } for (let i = 0; i < 3; i++) { const a = -B - e + (H + 2 * e) * i / 3, b = -B - e + (H + 2 * e) * (i + 1) / 3; S.quad(Q(g * A, a), Q(g * A, b), Q(g * (A + e), b), Q(g * (A + e), a), T[4]); } }
}
const DISEGNI = (() => { const o = []; let d = 18, k = 0; for (let i = 0; i + 1 < LUNGO.length; i++) { const a = LUNGO[i], b = LUNGO[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d < L) { const f = d / L, q = k++; o.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, fai: (S, x, z) => disegno(S, x, z, [(b[0] - a[0]) / L, (b[1] - a[1]) / L], q), vuoti: [-2.4, 0, 2.4].map((e) => [a[0] + (b[0] - a[0]) * (d + e) / L, a[1] + (b[1] - a[1]) * (d + e) / L, 2.1]) }); d += 40; } d -= L; } return o; })();

// ------------------------------------------------------------------ stabilimenti: file di cabine con le porte colorate lungo il bordo alto della spiaggia
// voce: [xa, za, xb, zb, tinta della porta, tinta delle pareti]: la fila va da a verso b, le porte guardano il mare (a destra di a→b se lato = 1)
function cabine(S, a, b, porta, muro, lato) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), u = [dx / L, dz / L], n = [-u[1] * lato, u[0] * lato], N = Math.floor(L / 1.35), M = S.lin(muro), M2 = sc(M, 0.88), D = S.lin(porta), D2 = sc(D, 0.8), R = S.lin(0xf0eee6);
  
  const F = asse(S, a, b, [a[0] + n[0], a[1] + n[1]]); let s0 = null; const chiudi = (s1) => { if (s0 === null) return; const y = quota(s0, s1); F.box(s0, s1, -1.5, 0, y - 1.2, y + 0.14, S.lin(0xa58c66)); F.box(s0 - 0.12, s1 + 0.12, -1.65, 0.3, y + 2.42, y + 2.56, R, { d: 1, s: 1 }); F.box(s0, s1, -1.5, -0.02, y + 0.14, y + 2.42, M2, { d: 1 }); ingombro(S, [F.P(s0, 0, 0), F.P(s1, 0, 0), F.P(s1, -1.5, 0), F.P(s0, -1.5, 0)].map((p) => [p[0], p[2]]), y - 1.5, y + 2.5); for (let s = s0, i = 0; s < s1 - 0.5; s += 1.35, i++) { F.pan(s + 0.02, s + 1.33, y + 0.14, y + 2.42, 0.0, M); F.pan(s + 0.28, s + 1.07, y + 0.18, y + 2.08, 0.03, i % 2 ? D : D2); F.pan(s + 0.4, s + 0.95, y + 1.55, y + 1.9, 0.045, M); } s0 = null; };
  const quota = (p, q) => { let y = -1e9; for (let i = 0; i <= 4; i++) { const e = F.P(p + (q - p) * i / 4, 0, 0); y = Math.max(y, S.ground(e[0], e[2])); } return y; };
  for (let i = 0; i < N; i++) { const s = i * 1.35, libero = [[0, 0.4], [1.35, 0.4], [0, -1.9], [1.35, -1.9]].every(([e, t]) => { const p = F.P(s + e, t, 0); return !pieno(S, p[0], p[2]); }); if (!libero) chiudi(s); else if (s0 === null) s0 = s; if (s0 !== null && s + 1.35 - s0 > 13.4) chiudi(s + 1.35); } chiudi(N * 1.35);
}
const BIANCO = 0xece7da, CABINE = [   // tinte delle file viste dall'alto: celeste, verde, blu, rosso, bianco
  [2472.4, -330.4, 2495.2, -350, 0x4fa9c9, BIANCO, 1], [2500.2, -353.6, 2517.8, -367.4, 0x3f9a63, BIANCO, 1], [2536.4, -381.8, 2553.6, -395, 0x2f62a8, 0xdfe6ea, 1], [2555, -398.8, 2568.2, -410, 0xb23c3a, BIANCO, 1], [2571.6, -412.8, 2588, -425, 0x8fa3ad, BIANCO, 1],
  [2637, -465.8, 2668, -486.2, 0xc9a24a, BIANCO, 1], [2676, -488, 2688.6, -497.4, 0xc9a24a, BIANCO, 1], [2714, -508, 2736, -519, 0x3c4f8f, BIANCO, 1],
  [-959, 1281.5, -926, 1254.5, 0x2f6fb0, BIANCO, 1], [-875, 1219, -853, 1206.5, 0x5a8fb5, BIANCO, 1], [-820.5, 1196, -805.5, 1187, 0x5a8fb5, BIANCO, 1], [-775, 1172, -759.5, 1163.5, 0xc55f4a, BIANCO, 1],
  [-661, 1100.5, -634, 1088, 0x4f9ac2, 0xdfeaee, 1], [-596, 1069, -559, 1058, 0x4f9ac2, 0xdfeaee, 1], [-536, 1056, -497, 1043, 0xd9a93e, BIANCO, 1],
  [-206, 932, -195, 932.4, 0xc55f4a, BIANCO, 1], [-181, 929, -169, 929, 0x3f8f7f, BIANCO, 1], [-108, 925, -80, 922, 0x2f6fb0, BIANCO, 1],
];

// monumenti e oggetti senza palazzo di questa zona; vuoti = cerchi [x, z, r] da tenere liberi da alberi, arredi e ombrelloni
export const PAESI_PUNTI = [
  { x: -862, z: 648, fai: (S) => giardinoFar(S), vuoti: [[-855, 644.6, 3], ...[-1, 1].flatMap((e) => [-4.5, 0, 4.5].map((s) => [...farP(e * 36.2 + s, 14.6), 4])), [-875, 699.2, 3.8], [-802.5, 670.8, 3.8]] },
  { x: -848, z: 1088, fai: (S) => risseu(S, -847.4, 1085.2, [0.982, -0.19], 12, 7.6), vuoti: [[-851, 1086, 4], [-847.4, 1085.2, 4.5], [-844, 1084.5, 4]] },
  { x: -6282, z: -820.6, fai: fontanaSantuario, vuoti: [[-6282, -820.6, 4.6]] },
  { x: -338, z: 84, fai: (S) => giardinoGav(S), vuoti: [[-314, 94.2, 7.5], [-368.3, 78.5, 2.8], [-351.3, 87.7, 2.8], [-336.6, 62.3, 2.8], [-354, 51.5, 2.8], [-317.2, 75.2, 4.5], [-324.9, 108.6, 4.5]] },
  ...DISEGNI,
  ...CABINE.map(([xa, za, xb, zb, p, m, l]) => ({ x: (xa + xb) / 2, z: (za + zb) / 2, fai: (S) => cabine(S, [xa, za], [xb, zb], p, m, l), vuoti: Array.from({ length: Math.ceil(Math.hypot(xb - xa, zb - za) / 2) + 1 }, (_, i, n = Math.ceil(Math.hypot(xb - xa, zb - za) / 2)) => [xa + (xb - xa) * i / n, za + (zb - za) * i / n, 2]) })),
];

const SERBATOI = ['157424984', '157424991', '157424993', '157424997', '157424978', '157424980', '157424981', '157424988', '157425000', '157425002', '157425004', '157425010', '157425011', '157425014', '157425020', '157425021', '157425022', '157425026', '157425027', '419930768', '478639034', '157425017'];
export const PAESI = {
  '229074_16653': FARAGGIANA, '229074_16651': farAla(), '229074_16652': { stile: { c: ROSSO, g: ROSSO, s: PERS, u: 0, rc: 0x9a8f7e } },
  '229074_16774': { stile: { c: CONC.lato, g: CONC.lato, rc: CONC.tetto }, fai: concordia }, '229074_16775': { stile: { c: CONC.lato, g: CONC.lato, rc: CONC.tetto }, fai: (b, S) => fianchi(b, S, 0xeadfca, [4]) }, '229074_16776': { stile: { c: CONC.lato, g: CONC.lato, rc: CONC.tetto }, fai: (b, S) => fianchi(b, S, 0xeadfca, [0]) },
  '229074_16773': campanile({ c: 0xe3cdb4, les: 0xefe6d6, cima: 'lanterna', tetti: [0x7f8b86, 0x74807b] }),
  '229074_17420': { stile: { c: 0xe6d6ae, g: 0xe6d6ae, rc: 0xa39a88 }, fai: nicolo }, '229074_17421': { stile: { c: 0xe6d6ae, g: 0xe6d6ae, rc: 0xa39a88 }, fai: (b, S) => fianchi(b, S, 0xf0ebdf, [0]) }, '229074_17422': { stile: { c: 0xe6d6ae, g: 0xe6d6ae, rc: 0xa39a88 } },
  '229074_17423': campanile({ c: 0xe6d6ae, les: 0xf0ebdf, cima: 'cupola', tetti: [0x3f7f78, 0xd9b04a], orologio: 1 }),
  '229071_16306': { stile: { c: 0xe9dfc6, g: 0xe9dfc6, rc: 0xa09a8d }, fai: michele }, '229071_16305': { stile: { c: 0xe9dfc6, g: 0xe9dfc6, rc: 0xa09a8d }, fai: (b, S) => fianchi(b, S, 0xf6f3ea) }, '229071_16307': { stile: { c: 0xe9dfc6, g: 0xe9dfc6, rc: 0xa09a8d } },
  '229071_16308': campanile({ c: 0xd8c5a2, les: 0xe9e1cf, cima: 'cuspide', tetti: [0x8f7d6b, 0x83715f], kh: 3.4 }),
  '229071_15549': { stile: { c: 0xe2d3b8, g: 0xe2d3b8, rc: 0x9a9488 }, fai: consolazione }, '229071_15550': { stile: { c: 0xe2d3b8, g: 0xe2d3b8, rc: 0x9a9488 } }, '229071_15551': { stile: { c: 0xe2d3b8, g: 0xe2d3b8, rc: 0x9a9488 } },
  '229071_15552': campanile({ c: 0xe2d3b8, les: 0xefe8d8, cima: 'cupola', tetti: [0x8a5a48, 0xc9a07a] }),
  '229064_15090': { stile: { c: 0xe4d6be, g: 0xe4d6be, rc: 0x9a9488 }, fai: santuario }, '229064_15092': { stile: { c: 0xe4d6be, g: 0xe4d6be, rc: 0x9a9488 } }, '229064_15091': { stile: { c: 0xe4d6be, g: 0xe4d6be, rc: 0x9a9488 } },
  '229064_15089': campanile({ c: 0xe4d6be, les: 0xefe8da, cima: 'cupola', tetti: [0x77857e, 0x6b7871] }),
  '229064_14729': ospizio(0xe8cf9c, { fh: 3.78 }), '229064_14731': ospizio(0xe6c3a0), '229064_14728': ospizio(0xe9d8b4), '229064_15088': ospizio(0xe3c7a2), '229064_15081': ospizio(0xe7d3ab),
  '229074_17099': GAVOTTI, '229074_17100': gavAla(versoGav), '229074_17101': gavAla(versoGav), '229074_17149': gavAla(versoGav), '229074_17150': gavAla(versoGav), '229074_17147': intonaco(GAV, 0xdcc392, 0x4f6f57, { rc: 0xa89a83 }), '229074_17096': intonaco(GAV, 0xdcc392, 0x4f6f57, { rc: 0xa89a83 }),
  '229074_16648': VETRO,
  ...Object.fromEntries(SERBATOI.map((i) => ['osm' + i, SERB])),
};

// modello lontano: colori giusti anche da un paese all'altro (vedi lontani in js/luoghi.js)
const LONTANO = (c, rc, ...P) => P.map((p) => ({ p, c, rc }));
export const PAESI_LONTANI = [
  ...LONTANO(ROSSO, 0x9d8f7a, [-861, 626], [-900, 637], [-819, 597]), ...LONTANO(GAV, 0xa89a83, [-343, 22]), ...LONTANO(0xb9c9c9, 0x9b9d98, [-685, 851]),
  ...LONTANO(0xd8a795, CONC.tetto, [-850, 1058]), ...LONTANO(0xe6d6ae, 0xa39a88, [-318, -283]), ...LONTANO(0xe9dfc6, 0xa09a8d, [2456.5, -999]), ...LONTANO(0xd9b7a0, 0x9a9488, [-6304, -872]),
  ...LONTANO(0xdedcd3, 0xe6e4db, [-4401, 4370], [-4401, 4382], [-4400, 4393], [-4401, 4356], [-4332, 4337], [-4281, 4287], [-4359, 4354], [-4370, 4263], [-4340, 4243], [-4260, 4294], [-4388, 4353], [-4309, 4233], [-4399, 4341], [-4383, 4364], [-4377, 4374], [-4246, 4262], [-4388, 4375], [-4307, 4321], [-4221, 4269], [-4277, 4224], [-4279, 4309], [-4199, 4255]),
];
