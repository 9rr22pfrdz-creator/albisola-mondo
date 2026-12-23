// Luoghi simbolo di Albisola Superiore dalle foto fatte sul posto (vedi js/luoghi.js): San Nicolò col sagrato, la casa dipinta,
// piazza della Libertà, l'ingresso del borgo, via Turati, corso Mazzini al casello (gt62). Piante dal rilievo e dall'ortofoto;
// statue, pannelli, meridiana e pitture sono disegni originali e generici, non copie. s = metri lungo il muro, t = verso fuori, y = quota.
import { asse } from './luoghi_centro.js?v=gt61';
import { lato, sc, tondo, tornio, vaso, ingombro, suolo } from './luoghi_paesi.js?v=gt61';

const PI = Math.PI, caso = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const BIANCO = 0xf1e8d6, MARMO = 0xc9c7c1, SALMONE = 0xdca182, FERRO = 0x2f3133;
// muro che ferma (auto e persone), dalla quota y0 alla y1
const ferma = (S, a, b, y0, y1, hw = 0.2) => S.coll.push({ seg: [a[0], a[1], b[0], b[1]], y: y0, h: y1 - y0, ya: y0, yb: y0, hw });
// sagoma simmetrica attorno a s: prof = [[semilarghezza, quota], …] dal basso in su; con g la cornice in rilievo larga g
function sagoma(F, s, prof, t, c, g, cg, sp = 0.16) {
  for (let i = 0; i + 1 < prof.length; i++) { const [a, y0] = prof[i], [b, y1] = prof[i + 1]; F.poli([[s - a, y0], [s + a, y0], [s + b, y1], [s - b, y1]], t, c); }
  if (!g) return;
  const q = prof.map(([a, y], i) => { const p = prof[Math.max(0, i - 1)], n = prof[Math.min(prof.length - 1, i + 1)], dx = n[1] - p[1], dy = -(n[0] - p[0]), l = Math.hypot(dx, dy) || 1; return [a + dx / l * g, y + dy / l * g]; }), t1 = t + sp, P = F.P, qd = F.S.quad;
  for (const z of [-1, 1]) for (let i = 0; i + 1 < prof.length; i++) {
    const [a, y0] = prof[i], [b, y1] = prof[i + 1], [e, f0] = q[i], [h, f1] = q[i + 1];
    qd(P(s + z * a, t1, y0), P(s + z * b, t1, y1), P(s + z * h, t1, f1), P(s + z * e, t1, f0), cg); qd(P(s + z * a, t, y0), P(s + z * b, t, y1), P(s + z * b, t1, y1), P(s + z * a, t1, y0), sc(cg, 0.78)); qd(P(s + z * e, t - 0.05, f0), P(s + z * h, t - 0.05, f1), P(s + z * h, t1, f1), P(s + z * e, t1, f0), sc(cg, 0.9));
  }
}
// inferriata: tondini verticali e due correnti
const grata = (F, s0, s1, y0, y1, t, c, passo = 0.2) => { const n = Math.max(1, Math.round((s1 - s0) / passo)); for (let i = 1; i < n; i++) { const s = s0 + (s1 - s0) * i / n; F.pan(s - 0.014, s + 0.014, y0, y1, t, c); } for (const k of [0.22, 0.78]) F.pan(s0, s1, y0 + (y1 - y0) * k - 0.02, y0 + (y1 - y0) * k + 0.02, t + 0.01, c); };
// persiane: due ante di stecche (aperte = accostate al muro ai lati del vano)
function persiane(F, s, w, y0, y1, t, c, aperte) {
  const S2 = sc(c, 0.72); for (const z of [-1, 1]) { const a = aperte ? s + z * (w / 2 + 0.03) : s, b = aperte ? s + z * w : s + z * w / 2, l = Math.min(a, b) + 0.02, r = Math.max(a, b) - 0.02; F.box(l, r, t, t + 0.06, y0, y1, c); const n = Math.round((y1 - y0) / 0.24); for (let i = 1; i < n; i++) if (i !== n >> 1) F.pan(l + 0.07, r - 0.07, y0 + (y1 - y0) * i / n - 0.05, y0 + (y1 - y0) * i / n + 0.03, t + 0.067, S2); }
}
// intonaco finto marmo: fondo e venature spezzate, chiare e scure
function marmo(F, s0, s1, y0, y1, t, c, seme) {
  const L = s1 - s0, H = y1 - y0; if (L < 0.15 || H < 0.15) return; F.pan(s0, s1, y0, y1, t, c); const S2 = sc(c, 0.58), S3 = [Math.min(1, c[0] * 1.12), c[1] * 1.28, c[2] * 1.7];
  const n = Math.min(40, Math.round(L * H * 2.8)); for (let i = 0; i < n; i++) {
    let s = s0 + caso(seme, i) * L, y = y0 + caso(seme + 7, i) * H, a = 0.9 + caso(seme + 3, i) * 1.3; const k = i % 3 ? S2 : S3, w = 0.016 + caso(seme + 5, i) * 0.03;
    for (let j = 0; j < 3; j++) { a += (caso(seme + j, i * 3 + j) - 0.5) * 1.5; const l = 0.16 + caso(i, j + seme) * 0.28, e = Math.max(s0 + 0.02, Math.min(s1 - 0.02, s + Math.cos(a) * l)), f = Math.max(y0 + 0.02, Math.min(y1 - 0.02, y + Math.sin(a) * l)); F.poli([[s, y - w], [e, f - w], [e, f + w], [s, y + w]], t + 0.006, k); s = e; y = f; }
  }
}
// capitello a foglie: campana svasata, due giri di foglie, abaco
function capitello(F, s, w, t, y0, y1, c) {
  const h = y1 - y0, D = sc(c, 0.84); F.box(s - w / 2, s + w / 2, t - 0.05, t + 0.05, y0, y1, c); F.box(s - w * 0.55, s + w * 0.55, t - 0.05, t + 0.1, y0, y0 + h * 0.08, c, { s: 1 });
  for (const [k, a, b, n] of [[0, 0.1, 0.46, 4], [1, 0.42, 0.78, 3]]) for (let i = 0; i < n; i++) { const u = s + w * ((i + 0.5) / n - 0.5) * (1 + k * 0.12), r = w / n * 0.42; F.estr([[u - r * 0.7, y0 + h * a], [u + r * 0.7, y0 + h * a], [u + r, y0 + h * b * 0.8], [u, y0 + h * b], [u - r, y0 + h * b * 0.8]], t, t + 0.09 + k * 0.05, i % 2 ? c : D); }
  for (const z of [-1, 1]) F.estr(tondo(s + z * w * 0.5, y0 + h * 0.82, w * 0.14, h * 0.13, 7), t, t + 0.2, c);
  F.box(s - w * 0.68, s + w * 0.68, t - 0.05, t + 0.24, y0 + h * 0.92, y1, c, { s: 1 });
}
// lesena con zoccolo, base e capitello
function lesena(F, s, w, t, y0, y1, c, cap = 0.85) { F.box(s - w / 2, s + w / 2, t - 0.05, t + 0.16, y0, y1 - cap, c); F.box(s - w * 0.6, s + w * 0.6, t - 0.05, t + 0.22, y0, y0 + 0.16, c); F.pan(s - w * 0.3, s + w * 0.3, y0 + 0.5, y1 - cap - 0.3, t + 0.166, sc(c, 0.95)); capitello(F, s, w * 1.04, t + 0.14, y1 - cap, y1, c); }
// porta a due battenti con specchi
function portone(F, s, w, y0, y1, t, c, rig = 3) {
  F.pan(s - w / 2, s + w / 2, y0, y1, t, c); F.pan(s - 0.02, s + 0.02, y0, y1, t + 0.02, sc(c, 0.45)); const H = y1 - y0, C2 = sc(c, 1.22), C3 = sc(c, 0.78);
  for (const z of [-1, 1]) for (let i = 0; i < rig; i++) { const a = y0 + H * (0.04 + i * 0.96 / rig), b = y0 + H * ((i + 1) * 0.96 / rig), m = s + z * w * 0.25, r = w * 0.18; F.pan(m - r, m + r, a, b, t + 0.012, C3); F.pan(m - r + 0.05, m + r - 0.05, a + 0.06, b - 0.06, t + 0.024, C2); }
}
// putto seduto e figura velata: sagome generiche
const putto = (F, s, t, y, c, z) => { const p = F.P(s, t, 0); tornio(F.S, p[0], p[2], [[0.2, y], [0.26, y + 0.18], [0.17, y + 0.42], [0.2, y + 0.58], [0.07, y + 0.66], [0.13, y + 0.76], [0.13, y + 0.88], [0, y + 0.97]], 7, c); F.box(s + (z > 0 ? 0.08 : -0.5), s + (z > 0 ? 0.5 : -0.08), t - 0.1, t + 0.12, y + 0.02, y + 0.2, c); F.estr([[s - z * 0.12, y + 0.38], [s - z * 0.42, y + 0.72], [s - z * 0.34, y + 0.78], [s - z * 0.06, y + 0.52]], t - 0.05, t + 0.06, c); };
// vaso con la fiamma in cima
const fiaccola = (S, x, z, y, c, k = 1, fuoco = 0xc7774a) => { tornio(S, x, z, [[0.2 * k, y], [0.13 * k, y + 0.14 * k], [0.14 * k, y + 0.24 * k], [0.34 * k, y + 0.58 * k], [0.36 * k, y + 0.74 * k], [0.24 * k, y + 0.84 * k], [0.3 * k, y + 0.94 * k], [0.12 * k, y + 1.0 * k]], 8, c, sc(c, 0.92)); tornio(S, x, z, [[0.16 * k, y + 1.0 * k], [0.24 * k, y + 1.14 * k], [0.1 * k, y + 1.4 * k], [0, y + 1.62 * k]], 6, S.lin(fuoco)); };
// pianta in vaso di cotto
function vasoCotto(S, x, z, y, k = 1, verde = 0x46592c) {
  const C = S.lin(0xb0613f), V = S.lin(verde); tornio(S, x, z, [[0.2 * k, y], [0.32 * k, y + 0.42 * k], [0.36 * k, y + 0.42 * k], [0.36 * k, y + 0.52 * k], [0.26 * k, y + 0.52 * k]], 9, C, sc(C, 0.93));
  for (let i = 0; i < 13; i++) { const a = i * 2.4, r = (0.4 + caso(i, x) * 0.3) * k, h = (0.95 + caso(i, z) * 0.55) * k, u = [Math.cos(a), Math.sin(a)], v = [-u[1] * 0.07 * k, u[0] * 0.07 * k], b = [x, y + 0.5 * k, z], m = [x + u[0] * r * 0.6, y + h, z + u[1] * r * 0.6], e = [x + u[0] * r * 1.25, y + h * 0.82, z + u[1] * r * 1.25]; S.quad(b, [m[0] - v[0], m[1], m[2] - v[1]], e, [m[0] + v[0], m[1], m[2] + v[1]], sc(V, 0.75 + caso(i, 5) * 0.5)); }
}

// ------------------------------------------------------------------ San Nicolò: due ordini, riquadri ocra a finto marmo, volute, tre portoni
const NIC = { a: [-343.95, -292.14], b: [-343.47, -272.03], g: 21.25, piazza: 20.35 };
function nicolo(b, S) {
  const { lin } = S, F = asse(S, NIC.a, NIC.b, [-360, -282]), g = NIC.g, Y = (h) => g + h, L = F.L, m = 10, T = 0.34, base = 19;
  const B = lin(BIANCO), B2 = sc(B, 0.88), O = lin(0xdf9340), O2 = lin(0xe2a55a), Z = lin(MARMO), SA = lin(SALMONE), V = lin(0x24282b), PO = lin(0x848d82), COT = lin(0xa8502f), H1 = 8.45;
  const le = [m - 6.9, m - 3.3, m + 3.3, m + 6.9], W = 0.98;
  // corpo, ali salmone a bugne piatte
  F.box(0, L, -0.5, 0.1, base, Y(7.2), SA); F.box(le[0] - 0.75, le[3] + 0.75, 0, T, base, Y(H1), SA);
  for (const [a, d, z] of [[0, le[0] - 0.75, -1], [le[3] + 0.75, L, 1]]) {
    F.box(a - (z < 0 ? 0.06 : 0), d + (z > 0 ? 0.06 : 0), 0.08, 0.2, base, Y(0.95), sc(SA, 0.82)); for (let y = 1.6; y < 7.6; y += 0.74) F.pan(a, d, Y(y), Y(y + 0.055), 0.108, sc(SA, 0.66));
    const e = z < 0 ? a : d, i = z < 0 ? d : a; F.estr([[e, Y(7.2)], [i, Y(7.2)], [i, Y(9.0)], [e, Y(7.75)]], -0.5, 0.1, SA, 1); F.estr([[e + z * 0.25, Y(7.66)], [i, Y(9.0)], [i, Y(9.22)], [e + z * 0.25, Y(7.92)]], -0.6, 0.34, sc(B, 0.8), 1);
  }
  // zoccolo di marmo e primo ordine
  for (const s of le) { F.box(s - W * 0.68, s + W * 0.68, T, T + 0.3, base, Y(1.12), Z); F.box(s - W * 0.72, s + W * 0.72, T, T + 0.34, Y(1.12), Y(1.24), sc(Z, 1.08)); lesena(F, s, W, T, Y(1.24), Y(6.85), B, 0.95); }
  const q3 = [[le[0], le[1]], [le[1], le[2]], [le[2], le[3]]]; q3.forEach(([a, d], i) => { { const c = (a + d) / 2, w = i === 1 ? 0.95 : 0.63; F.box(a + W * 0.6, c - w, T - 0.05, T + 0.1, base, Y(1.12), Z); F.box(c + w, d - W * 0.6, T - 0.05, T + 0.1, base, Y(1.12), Z); } marmo(F, a + W / 2, d - W / 2, Y(1.12), Y(6.85), T + 0.02, O, i * 5 + 1); });
  // trabeazione: architrave, fregio a girali, cornice; risalti sopra le lesene, al centro s'inarca sulla nicchia
  const c0 = m - 1.55, c1 = m + 1.55, tr = (a, d, t, k) => { F.box(a, d, T, t + 0.1, Y(6.85), Y(7.08), B); F.box(a, d, T, t + 0.05, Y(7.08), Y(7.75), k ? O2 : B2); F.corn(a, d, t, 0.42, Y(7.75), Y(8.45), B); };
  for (const [a, d] of [[le[0] - 0.7, c0], [c1, le[3] + 0.7]]) { tr(a, d, T + 0.12); }
  for (const s of le) { F.box(s - W * 0.62, s + W * 0.62, T, T + 0.36, Y(6.85), Y(7.75), B, { s: 1 }); F.corn(s - W * 0.62, s + W * 0.62, T + 0.3, 0.34, Y(7.75), Y(8.45), B); F.estr(tondo(s, Y(7.42), 0.17, 0.2, 8), T + 0.36, T + 0.5, COT); for (const z of [-1, 1]) F.poli([[s + z * 0.12, Y(7.4)], [s + z * 0.44, Y(7.56)], [s + z * 0.4, Y(7.28)]], T + 0.4, COT); }
  for (const [a, d] of [[le[0] + 0.7, le[1] - 0.7], [le[1] + 0.7, c0], [c1, le[2] - 0.7], [le[2] + 0.7, le[3] - 0.7]]) { const n = Math.max(2, Math.round((d - a) / 0.36)); for (let i = 0; i < n; i++) { const s = a + (d - a) * (i + 0.5) / n, r = (d - a) / n * 0.4; F.estr(tondo(s, Y(7.4 + (i % 2 ? 0.07 : -0.07)), r, 0.16, 7), T + 0.15, T + 0.24, B); } }
  { const N = 8, P = (u, y) => [m - 1.62 + 3.24 * u, Y(y + 0.95 * Math.sin(PI * u))]; for (let i = 0; i < N; i++) { const a = i / N, d = (i + 1) / N; F.estr([P(a, 6.95), P(d, 6.95), P(d, 7.72), P(a, 7.72)], T, T + 0.2, B2); F.estr([P(a, 7.72), P(d, 7.72), P(d, 8.05), P(a, 8.05)], T, T + 0.42, B); F.estr([P(a, 8.05), P(d, 8.05), P(d, 8.42), P(a, 8.42)], T, T + 0.62, B); } }
  // portali laterali: stipiti di marmo, mensole, architrave e finestra a campana
  for (const s of [(le[0] + le[1]) / 2, (le[2] + le[3]) / 2]) {
    const w = 1.3, h = 3.35; portone(F, s, w, Y(0), Y(h), T + 0.06, PO); for (const z of [-1, 1]) { F.box(s + z * (w / 2 + 0.12) - 0.12, s + z * (w / 2 + 0.12) + 0.12, T, T + 0.2, Y(0), Y(h + 0.2), Z); F.box(s + z * (w / 2 + 0.36) - 0.14, s + z * (w / 2 + 0.36) + 0.14, T, T + 0.12, Y(0), Y(h - 0.35), Z); F.box(s + z * (w / 2 + 0.36) - 0.17, s + z * (w / 2 + 0.36) + 0.17, T, T + 0.36, Y(h - 0.35), Y(h + 0.2), B, { s: 1 }); }
    F.box(s - w / 2, s + w / 2, T, T + 0.2, Y(h), Y(h + 0.2), Z, { s: 1 }); F.box(s - w / 2 - 0.44, s + w / 2 + 0.44, T, T + 0.22, Y(h + 0.2), Y(h + 0.72), B); F.pan(s - 0.42, s + 0.42, Y(h + 0.34), Y(h + 0.6), T + 0.235, B2); F.corn(s - w / 2 - 0.44, s + w / 2 + 0.44, T + 0.15, 0.36, Y(h + 0.72), Y(h + 1.02), B);
    const y = 4.62; sagoma(F, s, [[0.84, Y(y)], [0.8, Y(y + 0.3)], [0.62, Y(y + 0.62)], [0.54, Y(y + 0.85)], [0.53, Y(y + 1.15)], [0.42, Y(y + 1.5)], [0.22, Y(y + 1.7)], [0.02, Y(y + 1.76)]], T + 0.05, V, 0.2, B, 0.18); F.box(s - 0.98, s + 0.98, T, T + 0.2, Y(y - 0.14), Y(y + 0.02), B); grata(F, s - 0.6, s + 0.6, Y(y + 0.05), Y(y + 1.35), T + 0.09, lin(0x4b5054), 0.17);
  }
  // portale maggiore: timpano spezzato coi putti, nicchia con la figura
  { const w = 1.95, h = 4.0; portone(F, m, w, Y(0), Y(h), T + 0.08, PO, 3);
    for (const z of [-1, 1]) { F.box(m + z * (w / 2 + 0.15) - 0.15, m + z * (w / 2 + 0.15) + 0.15, T, T + 0.28, Y(0), Y(h + 0.24), Z); const p = m + z * (w / 2 + 0.62); F.box(p - 0.24, p + 0.24, T, T + 0.42, base, Y(1.12), Z); F.box(p - 0.19, p + 0.19, T, T + 0.34, Y(1.12), Y(h - 0.3), B); capitello(F, p, 0.42, T + 0.3, Y(h - 0.3), Y(h + 0.24), B);
      F.estr([[p - z * 0.62, Y(5.42)], [p + z * 0.42, Y(5.42)], [p + z * 0.42, Y(5.62)], [p - z * 0.6, Y(6.2)]], T, T + 0.62, B); putto(F, p - z * 0.02, T + 0.36, Y(5.92), B, -z); }
    F.box(m - w / 2, m + w / 2, T, T + 0.28, Y(h), Y(h + 0.24), Z, { s: 1 }); F.box(m - w / 2 - 0.9, m + w / 2 + 0.9, T, T + 0.44, Y(h + 0.24), Y(h + 0.86), B); F.pan(m - 0.62, m + 0.62, Y(h + 0.4), Y(h + 0.72), T + 0.455, B2); for (const z of [-1, 1]) F.estr(tondo(m + z * 0.8, Y(h + 0.56), 0.13, 0.16, 7), T + 0.44, T + 0.56, B); F.corn(m - w / 2 - 0.9, m + w / 2 + 0.9, T + 0.3, 0.42, Y(h + 0.86), Y(h + 1.3), B);
    F.box(m - 0.62, m + 0.62, T, T + 0.4, Y(5.3), Y(5.6), B); F.arco(m, 0.98, Y(5.6), Y(7.5), T + 0.05, sc(O2, 0.62), 0.2, B, 0.26, 8); F.statua(m, T + 0.24, Y(5.6), 1.55, B, 1); }
  // secondo ordine: finestrone mistilineo, lesene, frontone a onda, cartiglio
  const h2 = Y(H1), lu = [m - 2.95, m + 2.95], cop = (u) => 12.5 + 2.05 * Math.pow(0.5 - 0.5 * Math.cos(2 * PI * u), 0.85), a2 = lu[0] - 0.5, w2 = lu[1] - lu[0] + 1;
  F.box(a2, a2 + w2, -0.55, T, h2 - 0.4, Y(12.5), O2); F.box(a2 - 0.05, a2 + w2 + 0.05, T, T + 0.14, h2, Y(8.95), B); marmo(F, lu[0] + 0.45, lu[1] - 0.45, Y(8.95), Y(12.5), T + 0.02, O, 41);
  for (let i = 0; i < 14; i++) { const u = i / 14, v = (i + 1) / 14, A = [a2 + w2 * u, Y(cop(u))], D = [a2 + w2 * v, Y(cop(v))]; F.estr([[A[0], Y(12.45)], [D[0], Y(12.45)], D, A], -0.55, T + 0.02, O, 1); F.estr([[A[0], A[1] - 0.05], [D[0], D[1] - 0.05], [D[0], D[1] + 0.2], [A[0], A[1] + 0.2]], -0.6, T + 0.34, B, 1); F.estr([[A[0], A[1] + 0.2], [D[0], D[1] + 0.2], [D[0], D[1] + 0.42], [A[0], A[1] + 0.42]], -0.65, T + 0.6, B, 1); }
  for (const s of lu) { lesena(F, s, 0.82, T, Y(8.95), Y(12.05), B, 0.72); F.box(s - 0.56, s + 0.56, T, T + 0.3, Y(12.05), Y(12.4), B, { s: 1 }); F.corn(s - 0.54, s + 0.54, T + 0.1, 0.44, Y(12.4), Y(12.95), B); F.box(s - 0.36, s + 0.36, -0.3, 0.44, Y(12.95), Y(13.2), B2, { d: 1 }); const p = F.P(s, 0.08, 0); fiaccola(S, p[0], p[2], Y(13.2), B, 1.15); }
  sagoma(F, m, [[1.6, Y(9.12)], [1.68, Y(9.45)], [1.5, Y(9.95)], [1.12, Y(10.4)], [1.0, Y(10.62)], [1.12, Y(10.64)], [1.1, Y(11.05)], [0.88, Y(11.45)], [0.5, Y(11.76)], [0.02, Y(11.86)]], T + 0.05, V, 0.26, B, 0.26); grata(F, m - 1.05, m + 1.05, Y(9.2), Y(11.35), T + 0.11, lin(0x4b5054), 0.19);
  F.estr([[m - 0.78, Y(12.35)], [m + 0.78, Y(12.35)], [m + 0.88, Y(12.75)], [m + 0.7, Y(13.35)], [m, Y(13.6)], [m - 0.7, Y(13.35)], [m - 0.88, Y(12.75)]], T, T + 0.1, lin(0xe2c3ad)); for (let i = 0; i < 4; i++) F.pan(m - 0.5 + (i % 2) * 0.08, m + 0.5 - (i % 2) * 0.08, Y(12.62 + i * 0.18), Y(12.65 + i * 0.18), T + 0.108, sc(O, 0.7));
  for (let i = 0; i < 12; i++) { const e = i / 12 * 2 * PI; F.estr(tondo(m + Math.cos(e) * 0.95, Y(12.95 + Math.sin(e) * 0.72), 0.16, 0.13, 6), T + 0.02, T + 0.15, B); }
  { const p = F.P(m, -0.1, 0); F.box(m - 0.42, m + 0.42, -0.45, 0.3, Y(14.85), Y(15.2), B, { d: 1 }); fiaccola(S, p[0], p[2], Y(15.2), B, 1.25); }
  // volute: fondo ocra, fascia bianca concava, ricciolo e fiaccola sull'ultima lesena
  for (const z of [-1, 1]) {
    const o = m + z * 3.4, K = 9, q = []; for (let i = 0; i <= K; i++) { const u = i / K; q.push([o + z * 3.1 * u, Y(9.15 + 2.75 * Math.pow(1 - u, 2.1))]); }
    for (let i = 0; i < K; i++) { const A = q[i], D = q[i + 1]; F.estr([[A[0], h2], [D[0], h2], D, A], -0.35, T, O, 1); F.estr([[A[0], A[1] - 0.12], [D[0], D[1] - 0.12], [D[0], D[1] + 0.22], [A[0], A[1] + 0.22]], -0.42, T + 0.3, B, 1); }
    F.box(Math.min(o, o + z * 3.9), Math.max(o, o + z * 3.9), T, T + 0.16, h2, Y(8.8), B); const r = [o + z * 3.12, Y(9.42)]; F.estr(tondo(r[0], r[1], 0.62, 0.62, 14), -0.42, T + 0.34, B, 1); F.poli(tondo(r[0], r[1], 0.44, 0.44, 12), T + 0.345, sc(B, 0.62)); F.estr(tondo(r[0] - z * 0.05, r[1] - 0.03, 0.31, 0.31, 12), T, T + 0.38, B); F.poli(tondo(r[0] - z * 0.05, r[1] - 0.03, 0.17, 0.17, 9), T + 0.385, sc(B, 0.62));
    const s = le[z < 0 ? 0 : 3]; F.box(s - 0.42, s + 0.42, -0.3, 0.55, h2, Y(9.95), B, { d: 1 }); F.box(s - 0.5, s + 0.5, -0.38, 0.62, Y(9.95), Y(10.1), B, { d: 1, s: 1 }); const p = F.P(s, 0.12, 0); fiaccola(S, p[0], p[2], Y(10.1), B, 1.1);
  }
  // pianerottolo a scacchi e cinque gradini di marmo: seguono il terreno, che sale sotto di loro (tools/piani.json)
  const a = 0.35, d = L - 0.35, t0 = 1.95; F.box(a, d, T - 0.1, t0, base, g, sc(Z, 0.98)); for (let i = 0; i < 24; i++) { const w = (d - a - 0.3) / 24, s = a + 0.15 + i * w; for (let j = 0; j < 2; j++) { const t = 0.5 + j * 0.46; S.quad(F.P(s, t, g + 0.012), F.P(s + w, t, g + 0.012), F.P(s + w, t + 0.46, g + 0.012), F.P(s, t + 0.46, g + 0.012), (i + j) % 2 ? lin(0x8f9294) : lin(0xdcdad3)); } }
  for (let k = 1; k <= 5; k++) { const y = g - 0.15 * k; F.box(a - 0.06 * k, d + 0.06 * k, 0.4, t0 + 0.417 * k, base, y, sc(Z, 0.84)); S.quad(F.P(a - 0.06 * k, t0 + 0.417 * (k - 1), y + 0.008), F.P(d + 0.06 * k, t0 + 0.417 * (k - 1), y + 0.008), F.P(d + 0.06 * k, t0 + 0.417 * k, y + 0.008), F.P(a - 0.06 * k, t0 + 0.417 * k, y + 0.008), sc(Z, 1.04)); }
  for (const s of [a + 1.0, d - 2.0]) { const p = F.P(s, 1.15, 0); vasoCotto(S, p[0], p[2], g, 1.1); S.coll.push({ c: [p[0], p[2], 0.35], y0: g, y1: g + 0.6 }); }
  sagratoNicolo(S);
}
// fianco sud: salmone, nicchia ovale, medaglione dipinto, lesene chiare
function fianco(b, S) {
  const { lin } = S, B = lin(BIANCO), SA = lin(SALMONE); let F = null; for (let q = 0; q < b.r.length / 2; q++) { const l = lato(S, b, q); if (l.L > 10 && l.n[1] > 0.8) F = l; } if (!F) return;
  const y0 = 17, y1 = b.y1; F.box(0, F.L, 0, 0.1, y0, y0 + 2.6, sc(SA, 0.82)); F.corn(0, F.L, 0, 0.4, y1 - 0.45, y1, B); const n = 3, w = F.L / n;
  for (let i = 0; i < n; i++) { const s = w * (i + 0.5), M = [0x8fa9b8, 0xc98f6a, 0x9fb08a][i]; for (const e of [w * i + 0.25, w * (i + 1) - 0.25]) F.box(e - 0.25, e + 0.25, 0, 0.12, y0, y1 - 0.45, B); F.estr(tondo(s, y1 - 3.4, 1.05, 1.5, 16), 0, 0.08, B); F.poli(tondo(s, y1 - 3.4, 0.86, 1.3, 16), 0.09, lin(0xe0a24e)); F.poli(tondo(s, y1 - 3.3, 0.5, 0.72, 12), 0.1, lin(M)); F.poli([[s - 0.2, y1 - 3.9], [s + 0.2, y1 - 3.9], [s + 0.12, y1 - 3.1], [s, y1 - 2.85], [s - 0.12, y1 - 3.1]], 0.11, B); }
}
// campanile: canna rosa e crema a specchi, orologio, cella ad archi, cornicione coi vasi, lanterna ottagona e cupolino scuro
function campanile(b, S) {
  const { lin } = S, B = lin(0xf0e3c8), R = lin(0xdb9f86), V = lin(0x1c2024), CU = lin(0x4a3f3a), n = b.r.length / 2, Y1 = 45.6, y0 = b.y0 - 0.4; let x = 0, z = 0; for (let q = 0; q < n; q++) { x += b.r[q * 2] / n; z += b.r[q * 2 + 1] / n; }
  const P = [[-318.0, -290.75], [-322.6, -290.45], [-322.35, -284.75], [-317.8, -284.85]]; x = P.reduce((a, p) => a + p[0], 0) / 4; z = P.reduce((a, p) => a + p[1], 0) / 4;
  for (let q = 0; q < 4; q++) {
    const a = P[q], c = P[(q + 1) % 4], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, F = asse(S, a, c, [mx * 2 - x, mz * 2 - z]), L = F.L, m = L / 2;
    F.pan(0, L, y0, Y1, 0, B); const corn = (y, h, sp) => F.corn(0, L, 0, sp, y, y + h, B);
    for (const e of [0.3, L - 0.3]) F.box(e - 0.34, e + 0.34, 0, 0.12, y0, Y1 - 0.7, B);
    for (const [u, v] of [[y0 + 0.4, 29.8], [30.6, 34.9]]) { F.pan(0.85, L - 0.85, u, v, 0.03, R); F.pan(1.15, L - 1.15, u + 0.3, v - 0.3, 0.05, B); F.pan(1.35, L - 1.35, u + 0.5, v - 0.5, 0.07, sc(R, 1.08)); }
    corn(29.95, 0.45, 0.24); corn(35.1, 0.5, 0.3); corn(38.7, 0.45, 0.28);
    F.pan(0.8, L - 0.8, 35.8, 38.55, 0.03, R); F.estr(tondo(m, 37.15, 1.28, 1.28, 18), 0, 0.12, B); F.poli(tondo(m, 37.15, 1.04, 1.04, 18), 0.13, lin(0xf3f0e6)); for (let i = 0; i < 12; i++) { const e = i / 12 * 2 * PI; F.poli(tondo(m + Math.sin(e) * 0.86, 37.15 + Math.cos(e) * 0.86, 0.055, 0.055, 4), 0.14, V); } F.poli([[m - 0.05, 37.1], [m + 0.05, 37.1], [m + 0.02, 37.88], [m - 0.02, 37.88]], 0.145, V); F.poli([[m, 37.09], [m + 0.55, 36.85], [m + 0.56, 36.92], [m, 37.2]], 0.145, V);
    // cella: arco fra lesene, coi riquadri rosa ai lati e la campana dentro
    F.arco(m, Math.min(1.9, L * 0.4), 39.5, 43.3, 0.05, V, 0.26, B, 0.2, 10); F.balau(m - 0.95, m + 0.95, 0.1, 39.5, 0.8, B, 0.32); for (const e of [-1, 1]) { F.box(m + e * L * 0.335 - 0.2, m + e * L * 0.335 + 0.2, 0, 0.2, 39.2, 43.9, B); F.pan(m + e * L * 0.335 - 0.11, m + e * L * 0.335 + 0.11, 39.7, 43.4, 0.21, R); } F.pan(m - 0.8, m + 0.8, 43.6, 44.15, 0.04, R); { const p = F.P(m, -0.05, 0); F.estr([[m - 0.42, 41.0], [m + 0.42, 41.0], [m + 0.3, 41.5], [m + 0.2, 42.0], [m - 0.2, 42.0], [m - 0.3, 41.5]], 0.06, 0.1, lin(0x6a5a34)); }
    F.corn(0, L, 0, 0.55, 44.5, Y1, B); F.box(0, L, -0.3, 0.1, Y1, Y1 + 0.75, B, { d: 1 }); F.pan(0.5, L - 0.5, Y1 + 0.15, Y1 + 0.6, 0.11, R); F.box(-0.05, L + 0.05, -0.35, 0.18, Y1 + 0.75, Y1 + 0.9, B, { s: 1, d: 1 });
  }
  S.quad(...P.map((p) => [p[0], Y1 + 0.3, p[1]]), sc(B, 0.8)); for (const p of P) fiaccola(S, p[0] + (x - p[0]) * 0.08, p[1] + (z - p[1]) * 0.08, Y1 + 0.9, B, 1.0);
  const r = 1.75, yl = Y1 + 0.3, yt = yl + 3.1; tornio(S, x, z, [[r, yl], [r, yt]], 8, B, sc(R, 1.1)); tornio(S, x, z, [[r, yt - 0.3], [r * 1.16, yt - 0.1], [r * 1.2, yt + 0.12]], 8, B);
  for (let i = 0; i < 8; i++) { const e = (i + 1) / 8 * 2 * PI, u = [Math.cos(e), Math.sin(e)], R1 = r * Math.cos(PI / 8) + 0.03, v = [-u[1] * 0.3, u[0] * 0.3], o = [x + u[0] * R1, z + u[1] * R1], Q = (k, y) => [o[0] + v[0] * k, y, o[1] + v[1] * k]; S.quad(Q(-1, yl + 0.7), Q(1, yl + 0.7), Q(1, yl + 2.1), Q(-1, yl + 2.1), V); S.tri(Q(-1, yl + 2.1), Q(1, yl + 2.1), Q(0, yl + 2.5), V); }
  tornio(S, x, z, [[r * 1.3, yt + 0.1], [r * 1.26, yt + 0.24], [r * 0.95, yt + 0.62], [r * 0.5, yt + 1.2], [r * 0.14, yt + 1.75], [0, yt + 2.0]], 8, CU, sc(CU, 1.25)); S.post(x, z, 0.04, yt + 1.9, yt + 3.2, lin(FERRO)); S.quad([x - 0.34, yt + 2.75, z], [x + 0.34, yt + 2.75, z], [x + 0.34, yt + 2.84, z], [x - 0.34, yt + 2.84, z], lin(FERRO));
}
// ------------------------------------------------------------------ sagrato: paracarri, cancello coi pomi rossi, muro con la meridiana, muro ocra coi riquadri
const tegola = (F, s0, s1, y0, y1, t, tipo, S) => {   // riquadro di piastrelle dipinte: cornice e figure astratte
  const { lin } = S, AZ = lin(0x5f8fb8), BI = lin(0xe9ebe6), GI = lin(0xdab04e), BR = lin(0x7a4a34), w = s1 - s0, h = y1 - y0, X = (u) => s0 + w * u, Q = (v) => y0 + h * v; F.box(s0 - 0.05, s1 + 0.05, 0, t, y0 - 0.05, y1 + 0.05, tipo ? BR : GI); F.pan(s0, s1, y0, y1, t + 0.01, tipo ? AZ : BI);
  if (tipo) { F.poli([[X(0), Q(0)], [X(1), Q(0)], [X(1), Q(0.24)], [X(0.4), Q(0.32)], [X(0), Q(0.2)]], t + 0.02, lin(0x7f9a58)); F.poli(tondo(X(0.62), Q(0.66), w * 0.22, h * 0.17, 9), t + 0.02, BI); F.poli([[X(0.3), Q(0.18)], [X(0.52), Q(0.18)], [X(0.46), Q(0.56)], [X(0.36), Q(0.56)]], t + 0.03, lin(0xb4583c)); F.poli(tondo(X(0.41), Q(0.62), w * 0.06, h * 0.05, 7), t + 0.03, lin(0xe2bd96)); }
  else for (let i = 0; i < 5; i++) { const u = 0.18 + 0.16 * i; F.poli([[X(u - 0.05), Q(0.1)], [X(u + 0.05), Q(0.1)], [X(u + 0.1 * (i % 2 ? 1 : -1)), Q(0.62 + 0.08 * (i % 3))], [X(u - 0.02), Q(0.88)]], t + 0.02, i % 2 ? AZ : sc(AZ, 1.35)); F.poli(tondo(X(u), Q(0.5 + 0.12 * (i % 3)), w * 0.05, h * 0.05, 6), t + 0.03, GI); }
};
function paracarro(S, x, z, k = 1) { const g = S.ground(x, z), C = S.lin(0xcfcdc7); tornio(S, x, z, [[0.17 * k, g - 0.1], [0.17 * k, g + 0.78 * k], [0.15 * k, g + 0.8 * k], [0.155 * k, g + 0.84 * k], [0.13 * k, g + 0.94 * k], [0.07 * k, g + 1.0 * k], [0, g + 1.02 * k]], 9, C, sc(C, 0.95)); S.coll.push({ c: [x, z, 0.19 * k], y0: g, y1: g + 1 }); }
function sagratoNicolo(S) {
  const { lin } = S, OC = lin(0xd8a45e), GR = lin(0x948f84), SA = lin(0xdb9d7f), B = lin(BIANCO), FE = lin(0x53585a), ROSA = lin(0xe6c0a6), COT = lin(0xc2553a);
  // paracarri sul bordo della strada e sul lato del piazzale, sopra il cordolo di marmo
  const x0 = -354.85, zs = -272.3, M = sc(lin(MARMO), 1.02); for (let i = 0; i <= 9; i++) paracarro(S, x0, -291.2 + (zs + 291.2) * i / 9); for (let i = 1; i <= 4; i++) paracarro(S, x0 + i * 1.75, zs);
  for (const [a, b, n] of [[[x0, -292.6], [x0, zs], 8], [[x0, zs], [x0 + 7.4, zs], 3]]) for (let i = 0; i < n; i++) { const p = (k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], u = p(i), v = p(i + 1), gu = S.ground(...u), gv = S.ground(...v); S.prism(u[0], u[1], v[0], v[1], 0.2, gu - 0.3, gu + 0.07, gv - 0.3, gv + 0.07, sc(M, 0.9), M, true, true); }
  // muro ocra dei riquadri: dal cancello allo spigolo della chiesa, la cima sale verso la chiesa
  const F = asse(S, [-355.75, -292.8], [-343.8, -292.8], [-350, -280]), L = F.L, y0 = 19.6, T1 = 23.5, T2 = 25.35, K = 6;
  for (let i = 0; i < K; i++) { const s0 = L * i / K, s1 = L * (i + 1) / K, a = T1 + (T2 - T1) * i / K, b = T1 + (T2 - T1) * (i + 1) / K; F.estr([[s0, y0], [s1, y0], [s1, b], [s0, a]], -0.3, 0, OC, 1); F.estr([[s0, a], [s1, b], [s1, b + 0.12], [s0, a + 0.12]], -0.36, 0.06, sc(OC, 1.12), 1); }
  for (const [s, y, w, h, k] of [[0.6, 20.5, 2.6, 1.5, 0.72], [3.4, 20.4, 3.4, 1.9, 0.8], [7.6, 20.45, 2.4, 1.3, 0.76], [9.6, 21.2, 2, 2.3, 0.85], [5.2, 22.6, 3, 0.8, 0.88]]) F.poli(tondo(s + w / 2, y + h / 2, w / 2, h / 2, 9), 0.008, sc(OC, k));   // intonaco macchiato
  tegola(F, 4.55, 5.75, 22.35, 24.0, 0.05, 0, S); tegola(F, 7.9, 8.95, 22.2, 23.75, 0.05, 1, S);
  for (const [s, y] of [[2.9, 22.0], [6.8, 22.0]]) { F.box(s - 0.24, s + 0.24, 0, 0.05, y, y + 0.55, B); F.estr(F.curva(s, 0.48, y + 0.55, y + 0.8, 5), 0, 0.05, B); F.box(s - 0.32, s + 0.32, 0, 0.14, y - 0.1, y, B); }
  { const s = 2.0; F.box(s - 0.3, s + 0.3, 0.05, 0.65, 19.9, 21.35, sc(B, 0.86)); F.box(s - 0.06, s + 0.06, 0.28, 0.4, 21.35, 24.15, FE); F.box(s - 0.8, s + 0.8, 0.28, 0.4, 23.3, 23.42, FE, { s: 1 }); }   // croce sul suo piede
  { const a = 6.1, d = L - 0.3; for (const y of [21.35, 20.62]) F.box(a, d, 0.95, 1.0, y, y + 0.05, FE); for (let s = a; s <= d; s += 0.24) F.pan(s, s + 0.025, 20.4, 21.38, 0.98, FE); }
  ferma(S, [-355.75, -292.95], [-343.8, -292.95], y0, 24.5);
  // muraglione grigio con la meridiana dipinta, ringhiera in cima; a destra il riquadro rosa
  const W = asse(S, [-363.4, -300], [-334.1, -300], [-350, -290]), yw = 31.3; W.box(0, W.L, -0.55, 0, 20, yw, GR); W.box(-0.05, W.L, -0.6, 0.06, yw, yw + 0.16, sc(GR, 1.18));
  for (let i = 0; i < 16; i++) { const s = 0.6 + i * 1.8, y = 21.5 + caso(i, 4) * 5; W.poli([[s, y], [s + 0.8 + caso(i, 5), y + 0.4], [s + 1.1, y + 3 + caso(i, 6) * 3], [s + 0.2, y + 2.6]], 0.01, sc(GR, 0.78 + caso(i, 7) * 0.5)); } for (const y of [23.6, 26.2, 28.7]) W.pan(0, W.L, y, y + 0.05, 0.015, sc(GR, 0.72));
  for (let s = 0.3; s < W.L; s += 1.9) W.box(s - 0.04, s + 0.04, -0.3, -0.22, yw + 0.1, yw + 1.05, FE); for (const y of [0.5, 1.0]) W.box(0, W.L, -0.28, -0.24, yw + y, yw + y + 0.05, FE);
  { const s = 13.4, a = 2.0, b = 24.9, c = 29.1, OR = lin(0xe7d2a2), SC = lin(0x6b5236); W.box(s - a - 0.14, s + a + 0.14, 0, 0.06, b - 0.14, c, B); W.estr([[s - a - 0.22, c], [s + a + 0.22, c], [s, c + 0.95]], 0, 0.06, B); W.pan(s - a, s + a, b, c, 0.07, OR); W.poli([[s - a, c], [s + a, c], [s, c + 0.78]], 0.07, lin(0xd9e0dc));
    for (let i = 0; i <= 12; i++) { const e = PI * (1.04 + 0.92 * i / 12), u = [Math.cos(e), Math.sin(e)], q = Math.min((a - 0.2) / Math.max(0.01, Math.abs(u[0])), 3.5 / Math.max(0.01, -u[1])), v = [-u[1] * 0.015, u[0] * 0.015], o = [s, c - 0.25]; W.poli([[o[0] + u[0] * 0.5 - v[0], o[1] + u[1] * 0.5 - v[1]], [o[0] + u[0] * q - v[0], o[1] + u[1] * q - v[1]], [o[0] + u[0] * q + v[0], o[1] + u[1] * q + v[1]], [o[0] + u[0] * 0.5 + v[0], o[1] + u[1] * 0.5 + v[1]]], 0.08, i === 6 ? COT : SC); }
    for (const r of [1.5, 2.6]) for (let i = 0; i < 14; i++) { const e0 = PI * (1.12 + 0.76 * i / 14), e1 = PI * (1.12 + 0.76 * (i + 1) / 14), p = (e, q) => [s + Math.cos(e) * q, c - 0.25 + Math.sin(e) * q]; if (Math.abs(Math.cos(e0) * r) < a - 0.1 && Math.abs(Math.cos(e1) * r) < a - 0.1) W.poli([p(e0, r), p(e1, r), p(e1, r + 0.03), p(e0, r + 0.03)], 0.081, SC); }
    { const p = W.P(s, 0.08, c - 0.25), q = W.P(s + 0.05, 1.0, c - 1.05); S.quad(p, q, [q[0], q[1] + 0.05, q[2]], [p[0], p[1] + 0.05, p[2]], FE); } W.box(s + 2.7, s + 3.6, 0, 0.05, 25.0, 25.45, B); }
  { const a = 21.3, d = 26.2; W.box(a, d, 0, 0.18, 21, 30.3, lin(0xcf9579)); W.box(a - 0.1, d + 0.1, 0, 0.24, 30.3, 30.5, sc(GR, 1.2)); tegola(W, 23.0, 23.9, 26.2, 27.5, 0.24, 0, S); }
  ferma(S, [-363.4, -300.2], [-334.1, -300.2], 20, yw, 0.3);
  // cancello: pilastri a bugne salmone, cappello bianco, pomo rosso
  const G = asse(S, [-361.95, -295.7], [-355.95, -295.7], [-358, -285]), gy = 21.45; for (const s of [0.55, 5.45]) {
    G.box(s - 0.56, s + 0.56, -0.56, 0.56, gy - 1.2, gy + 4.1, SA, { d: 1 }); for (let y = 0.7; y < 4; y += 0.55) for (const f of [G, asse(S, [G.P(s, 0, 0)[0] - 0.56, -295.14], [G.P(s, 0, 0)[0] - 0.56, -296.26], [-370, -295]), asse(S, [G.P(s, 0, 0)[0] + 0.56, -295.14], [G.P(s, 0, 0)[0] + 0.56, -296.26], [-340, -295])]) { if (f === G) f.pan(s - 0.56, s + 0.56, gy + y, gy + y + 0.05, 0.568, sc(SA, 0.62)); else f.pan(0, 1.12, gy + y, gy + y + 0.05, 0.008, sc(SA, 0.62)); }
    for (const [k, a, d] of [[0.64, 4.1, 4.28], [0.74, 4.28, 4.42], [0.86, 4.42, 4.62]]) G.box(s - k, s + k, -k, k, gy + a, gy + d, B, { s: 1, d: 1 }); const p = G.P(s, 0, 0); tornio(S, p[0], p[2], [[0.32, gy + 4.62], [0.24, gy + 4.74], [0.44, gy + 5.0], [0.46, gy + 5.2], [0.3, gy + 5.5], [0.12, gy + 5.85], [0.05, gy + 6.15], [0, gy + 6.2]], 10, COT, sc(COT, 1.1)); tornio(S, p[0], p[2], [[0, gy + 6.12], [0.09, gy + 6.2], [0, gy + 6.32]], 6, B);
    const g0 = p[0]; S.coll.push({ r: [g0 - 0.56, -296.26, g0 + 0.56, -296.26, g0 + 0.56, -295.14, g0 - 0.56, -295.14], bb: [g0 - 0.56, -296.26, g0 + 0.56, -295.14], y0: gy - 1, y1: gy + 4.6 });
  }
  { const a = 1.11, d = 4.89, m = 3, n = 22, FG = lin(0x4d5a58); for (let i = 0; i <= n; i++) { const s = a + (d - a) * i / n, h = 2.55 + 0.75 * Math.sin(PI * i / n); G.pan(s - 0.016, s + 0.016, gy + 0.08, gy + h, 0, FG); if (i % 2) G.poli(tondo(s, gy + h + 0.06, 0.07, 0.09, 6), 0.005, FG); } for (const y of [0.1, 1.25, 2.35]) G.box(a, d, -0.025, 0.025, gy + y, gy + y + 0.06, FG); G.box(m - 0.045, m + 0.045, -0.04, 0.04, gy, gy + 3.35, FG);
    for (let i = 0; i < 9; i++) { const s = a + 0.24 + i * 0.42, r = 0.15; G.estr(tondo(s, gy + 1.72, r, r, 9), 0.012, 0.02, FG); G.poli(tondo(s, gy + 1.72, r * 0.72, r * 0.72, 9), 0.024, sc(FG, 0.55)); } G.estr(tondo(m, gy + 3.55, 0.32, 0.24, 9), -0.02, 0.03, sc(B, 0.8)); ferma(S, [-360.8, -295.7], [-357.1, -295.7], gy, gy + 3.2, 0.06); }
  // casa bassa rosa accanto alla rampa: muro lungo la strada con la finestra a inferriata, la croce di legno e la fioriera in cima
  const R = asse(S, [-362.45, -282.6], [-362.45, -296.2], [-350, -290]); R.box(0, R.L, -0.45, 0, 19.4, 24.6, ROSA, { d: 1 }); R.box(-0.05, R.L, -0.52, 0.08, 24.6, 24.75, sc(ROSA, 0.72), { d: 1 }); R.box(0, R.L, 0, 0.05, 19.4, 20.95, sc(ROSA, 0.86)); R.box(9.2, R.L, -0.45, 0, 24.7, 26.6, lin(0xa99f8d), { d: 1 }); R.box(9.1, R.L, -0.5, 0.06, 26.6, 26.75, sc(GR, 1.1), { d: 1 });
  R.arco(3.3, 1.5, 21.9, 24.15, 0.01, lin(0x23272a), 0.14, lin(0xa8593f), 0.04, 6); grata(R, 2.6, 4.0, 21.95, 23.8, 0.08, FE, 0.2); { const s = 7.8, LE = lin(0x4a3322); R.box(s - 0.06, s + 0.06, 0.02, 0.12, 22.2, 24.3, LE); R.box(s - 0.5, s + 0.5, 0.02, 0.12, 23.6, 23.72, LE); R.box(s - 0.22, s + 0.22, 0, 0.06, 21.4, 21.95, B); }
  for (let i = 0; i < 3; i++) { const p = R.P(5.4 + i * 0.7, -0.2, 0); tornio(S, p[0], p[2], [[0.16, 24.75], [0.22, 25.05], [0, 25.05]], 6, lin(0xb0613f)); tornio(S, p[0], p[2], [[0.26, 25.05], [0.34, 25.25], [0, 25.5]], 6, lin(i % 2 ? 0x5c7a35 : 0xb84a45)); }
  ferma(S, [-362.65, -282.6], [-362.65, -300], 19.4, 24.7);
  for (const s of [0, 1]) paracarro(S, -361.2 + s * 3.7, -290.2, 0.95);
}

// ------------------------------------------------------------------ casa dipinta di fronte al sagrato: fascia arancio, piano giallo a finte architetture
function casaDipinta(b, S) {
  const { lin } = S, F = lato(S, b, 6), L = F.L, g = 20.2, Y = (h) => g + h, OR = lin(0xd08040), GI = lin(0xe9be6a), CH = lin(0xd9cdb0), GR = lin(0xb9b6a4), BR = lin(0x5a2c1c), V = lin(0x22282c), P = lin(0xa89d88), MA = lin(0xd9d2c4), H = b.y1 - g;
  F.pan(0, L, Y(-2.5), Y(4.45), 0.02, OR); F.pan(0, L, Y(4.45), Y(H), 0.02, GI); F.box(-0.05, L + 0.05, 0, 0.12, Y(-2.5), Y(0.82), P); for (let i = 1; i < 14; i++) F.pan(L * i / 14 - 0.012, L * i / 14 + 0.012, Y(-0.3), Y(0.82), 0.125, sc(P, 0.7));
  for (const [s, y, w, h] of [[10.4, 0.85, 2.6, 0.45], [13.1, 0.85, 0.75, 0.8], [5.0, 0.85, 0.9, 0.35], [8.3, 0.85, 0.7, 0.25]]) F.poli([[s, Y(y)], [s + w, Y(y)], [s + w * 0.8, Y(y + h * 0.7)], [s + w * 0.45, Y(y + h)], [s + w * 0.1, Y(y + h * 0.5)]], 0.028, sc(OR, 1.45));   // intonaco scrostato dall'umido
  // finte lesene e finti specchi
  for (const s of [0.45, 3.3, 5.75, 8.2, 10.65, L - 0.45]) { F.pan(s - 0.42, s - 0.18, Y(5.55), Y(7.55), 0.026, GR); F.pan(s + 0.18, s + 0.42, Y(5.55), Y(7.55), 0.026, GR); F.box(s - 0.16, s + 0.16, 0, 0.05, Y(7.25), Y(7.6), lin(0xe3a653)); F.pan(s - 0.13, s + 0.13, Y(5.5), Y(7.25), 0.03, lin(0xefcc82)); }
  // nicchie dipinte con le figure (sagome generiche a monocromo)
  for (const [s, z] of [[1.38, -1], [12.55, 1]]) {
    F.arco(s, 1.02, Y(5.5), Y(7.5), 0.03, lin(0xb06f38), 0.16, lin(0xf0d08a), 0.012, 8); F.poli([[s - 0.44 * z, Y(5.55)], [s - 0.12 * z, Y(5.55)], [s - 0.12 * z, Y(7.1)], [s - 0.4 * z, Y(6.8)]], 0.036, lin(0x8f5528)); const C1 = CH, C2 = lin(0xb8a67f), Q = (u, y) => [s + u * z, Y(y)];
    F.poli([Q(-0.24, 5.6), Q(0.26, 5.6), Q(0.18, 6.35), Q(0.2, 6.72), Q(-0.16, 6.72), Q(-0.17, 6.3)], 0.042, C1); F.poli([Q(-0.02, 5.62), Q(0.1, 5.62), Q(0.05, 6.5), Q(-0.03, 6.5)], 0.047, C2); F.poli([Q(0.14, 5.62), Q(0.22, 5.62), Q(0.13, 6.4)], 0.047, C2); F.poli([Q(-0.22, 6.4), Q(-0.08, 6.72), Q(0.2, 6.72), Q(0.3, 6.45), Q(0.08, 6.3)], 0.049, sc(C1, 0.92)); F.poli([Q(0.2, 6.62), Q(0.36, 6.3), Q(0.2, 6.18), Q(0.16, 6.28), Q(0.26, 6.34), Q(0.14, 6.55)], 0.052, C1); F.poli(tondo(s + 0.02 * z, Y(6.92), 0.1, 0.14, 9), 0.05, C1); F.poli(tondo(s - 0.02 * z, Y(6.98), 0.12, 0.1, 8), 0.046, C2); F.poli(tondo(s + 0.38 * z, Y(6.38), 0.09, 0.1, 7), 0.053, lin(0xe7bd62));
    for (let i = 0; i < 7; i++) for (const e of [-1, 1]) F.pan(s + e * 0.86 - 0.12 - (i % 2) * 0.05, s + e * 0.86 + 0.12 + (i % 2) * 0.05, Y(5.45 + i * 0.31), Y(5.45 + i * 0.31 + 0.27), 0.024, lin(i % 2 ? 0xcfb87f : 0xdcc489));
  }
  // finestre: persiane marroni chiuse di sopra, inferriate di sotto; balaustrini dipinti
  for (const s of [4.55, 7.0, 9.45]) { F.box(s - 0.56, s + 0.56, 0, 0.06, Y(5.5), Y(7.62), MA); persiane(F, s, 0.98, Y(5.55), Y(7.56), 0.06, BR); F.box(s - 0.62, s + 0.62, 0, 0.14, Y(5.4), Y(5.5), MA); for (let i = 0; i < 5; i++) { const u = s - 0.44 + i * 0.22; F.poli([[u - 0.03, Y(4.62)], [u + 0.03, Y(4.62)], [u + 0.065, Y(4.8)], [u + 0.025, Y(5.0)], [u - 0.025, Y(5.0)], [u - 0.065, Y(4.8)]], 0.028, lin(0xcaa662)); } F.pan(s - 0.55, s + 0.55, Y(5.0), Y(5.06), 0.028, lin(0xcaa662)); F.pan(s - 0.55, s + 0.55, Y(4.55), Y(4.61), 0.028, lin(0xcaa662)); }
  for (const s of [4.5, 9.5]) { F.box(s - 0.54, s + 0.54, 0, 0.05, Y(1.95), Y(4.12), MA); F.pan(s - 0.46, s + 0.46, Y(2.02), Y(4.05), 0.06, V); for (const u of [-0.44, 0.02]) for (let i = 0; i < 4; i++) F.pan(s + u + 0.05, s + u + 0.38, Y(2.1 + i * 0.49), Y(2.52 + i * 0.49), 0.066, lin(0x6d7a80)); F.box(s - 0.6, s + 0.6, 0, 0.14, Y(1.85), Y(1.95), MA); grata(F, s - 0.5, s + 0.5, Y(1.98), Y(4.15), 0.16, lin(0x7a4a3c), 0.13); }
  // portone rosso scuro nella cornice gialla, tre gradini tondi
  { const s = 7.0; F.box(s - 1.22, s - 0.86, 0, 0.05, Y(0.8), Y(4.1), GI); F.box(s + 0.86, s + 1.22, 0, 0.05, Y(0.8), Y(4.1), GI); F.box(s - 1.32, s + 1.32, 0, 0.06, Y(3.85), Y(4.5), GI); F.box(s - 0.7, s + 0.7, 0, 0.1, Y(0.8), Y(3.5), MA); portone(F, s, 1.2, Y(0.82), Y(3.4), 0.11, lin(0x6e2019), 2); const g0 = Math.min(g, S.ground(...[0, 2].map((k) => F.P(s, 1.4, 0)[k])));
    for (let i = 0; i < 3; i++) { const r = 1.05 + i * 0.34, y = g0 + 0.72 - i * 0.24, a = 0.55 + i * 0.32, N = 10, q = Array.from({ length: N + 1 }, (_, j) => { const e = PI * j / N; return F.P(s + Math.cos(e) * (r + 0.35), Math.pow(Math.sin(e), 0.7) * a, y); }); for (let j = 0; j < N; j++) { const p = q[j], n = q[j + 1]; S.quad([p[0], g0 - 0.6, p[2]], [n[0], g0 - 0.6, n[2]], n, p, sc(MA, 0.8)); S.tri(F.P(s, 0, y), p, n, MA); } } }
  // cornicione a mensoline, gronda, parapetto e timpanetto sagomato
  F.box(-0.1, L + 0.1, 0, 0.3, Y(H - 0.42), Y(H - 0.2), lin(0xe0b468)); for (let i = 0; i < 38; i++) { const s = L * (i + 0.5) / 38; F.box(s - 0.07, s + 0.07, 0.3, 0.55, Y(H - 0.36), Y(H - 0.18), lin(0xf0d08a), { s: 1 }); } F.box(-0.55, L + 0.55, 0, 0.78, Y(H - 0.18), Y(H + 0.02), lin(0x4a3a30), { s: 1 }); F.box(0.05, L - 0.05, -0.4, -0.12, Y(H), Y(H + 0.55), sc(GI, 0.85), { d: 1 }); F.box(0, L, -0.45, -0.06, Y(H + 0.55), Y(H + 0.64), lin(0x6b5a48), { d: 1 });
  { const m = L / 2; for (const [w, a, d] of [[1.45, 0, 0.95], [0.66, 0.95, 1.35]]) F.box(m - w, m + w, -0.42, -0.08, Y(H + a), Y(H + d), sc(GI, 0.85), { d: 1 }); for (const z of [-1, 1]) F.estr(tondo(m + z * 1.02, Y(H + 0.95), 0.43, 0.26, 10), -0.42, -0.08, sc(GI, 0.85), 1); F.estr(tondo(m, Y(H + 1.35), 0.42, 0.4, 12), -0.42, -0.08, sc(GI, 0.85), 1); for (let i = 0; i < 5; i++) F.poli(tondo(m + (i - 2) * 0.2, Y(H + 0.95 + (i % 2) * 0.18), 0.12, 0.2, 7), -0.07, lin(0xd9a95e)); }
}
const lastre = (S, r, y, c) => { for (let i = 1; i + 1 < r.length; i++) S.tri([r[0][0], y, r[0][1]], [r[i][0], y, r[i][1]], [r[i + 1][0], y, r[i + 1][1]], c); };
const anello = (b) => { const o = []; for (let q = 0; q < b.r.length; q += 2) o.push([b.r[q], b.r[q + 1]]); return o; };

// tetto del palazzo com'è nei dati (chi ha senza: 'tutto' lo rimette da sé); alza = metri in più
const falde = (b, S, c = b.rc, alza = 0) => { const C = S.lin(c), v = b.rv; for (let q = 0; q + 14 < v.length; q += 15) S.tri([v[q], v[q + 1] + alza, v[q + 2]], [v[q + 5], v[q + 6] + alza, v[q + 7]], [v[q + 10], v[q + 11] + alza, v[q + 12]], C); };

// siepe viva: sezione a cuscino mossa, foglie a macchie di tono; y(x, z) = quota del piede
function siepe(S, p, w, h, y, c = 0x3f5230, seme = 1) {
  const C = S.lin(c); let R = null, k = 0; for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], m = Math.max(1, Math.round(L / 0.8));
    for (let j = i ? 1 : 0; j <= m; j++, k++) {
      const x = a[0] + u[0] * L * j / m, z = a[1] + u[1] * L * j / m, g = y(x, z), q = [[-0.5, 0], [-0.56, 0.5], [-0.42, 0.95], [0, 1.02], [0.42, 0.95], [0.56, 0.5], [0.5, 0]].map(([t, v], e) => { const d = v ? (caso(k, e + seme) - 0.5) * 0.28 : 0; return [x + n[0] * (t * w + d) + u[0] * d, g + v * h + d * 0.7 - (v ? 0 : 0.4), z + n[1] * (t * w + d) + u[1] * d]; });
      if (R) for (let e = 0; e < 6; e++) { const f = sc(C, 0.72 + caso(k * 7 + e, seme) * 0.55); S.tri(R[e], q[e], q[e + 1], f); S.tri(R[e], q[e + 1], R[e + 1], sc(f, 0.9 + caso(k, e) * 0.2)); } if (!R || (i === p.length - 2 && j === m)) for (let e = 1; e < 6; e++) S.tri(q[0], q[e], q[e + 1], sc(C, 0.8 + 0.06 * e)); R = q;
    }
    ferma(S, a, b, y(a[0], a[1]), y(a[0], a[1]) + h, w / 2);
  }
}
const cespuglio = (S, x, z, y, r, h, c, seme = 1) => { const C = S.lin(c), N = 8, V = (i, j) => { const a = (i % N) / N * 2 * PI + j * 0.35, k = [0.35, 1, 0.95, 0.5, 0][j] * r * (0.8 + caso(i % N + j * 9, seme) * 0.4); return [x + Math.cos(a) * k, y + h * [0, 0.3, 0.66, 0.92, 1][j] + (j < 4 ? (caso(i % N, seme + j) - 0.5) * 0.2 * h : 0), z + Math.sin(a) * k]; }; for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const f = sc(C, 0.68 + caso(i + j * 8, seme + 3) * 0.6); S.tri(V(i, j), V(i + 1, j), V(i + 1, j + 1), f); if (j < 3) S.tri(V(i, j), V(i + 1, j + 1), V(i, j + 1), sc(f, 0.88)); } };
// muro di pietre a vista: conci irregolari su un fondo scuro, copertina di lastre; quote ai due capi (piede e cima)
function muroPietre(S, a, b, y0, y1, z0, z1, c = 0x7d7468, coperta = 0x9b968c, hw = 0.2) {
  const C = S.lin(c), F = asse(S, a, b, [a[0] - (b[1] - a[1]), a[1] + (b[0] - a[0])]), L = F.L, B = (s) => y0 + (z0 - y0) * s / L, T = (s) => y1 + (z1 - y1) * s / L;
  S.prism(a[0], a[1], b[0], b[1], hw, y0 - 0.5, y1, z0 - 0.5, z1, sc(C, 0.42), C, true, true); if (coperta) S.prism(a[0], a[1], b[0], b[1], hw + 0.08, y1, y1 + 0.09, z1, z1 + 0.09, S.lin(coperta), S.lin(coperta), true, true);
  for (const f of [1, -1]) { const H = Math.max(y1 - y0, z1 - z0), nr = Math.max(1, Math.round(H / 0.27)); for (let r = 0; r < nr; r++) { let s = 0.03, k = 0; while (s < L - 0.12) { const w = Math.min(L - s - 0.02, 0.28 + caso(k++, r + a[0]) * 0.34), e = Math.min(L, s + w), y = (q, v) => B(q) + (T(q) - B(q)) * v, d = () => (caso(s * 3.1 + r, k) - 0.5) * 0.05, v0 = r / nr + 0.02, v1 = (r + 1) / nr - 0.02; const q = [[s + 0.02 + d(), y(s, v0)], [e - 0.02, y(e, v0) + d()], [e - 0.03 + d(), y(e, v1)], [s + 0.03, y(s, v1) + d()]]; F.poli(q, f * (hw + 0.012), sc(C, 0.72 + caso(k * 3 + r, b[1]) * 0.62)); s = e; } } }
  ferma(S, a, b, Math.min(y0, z0), Math.max(y1, z1), hw);
}

// ------------------------------------------------------------------ ingresso del borgo: la casa rosa a capanna attraversata dall'arco, il vialetto di lastre, siepi e muri di pietra
const BOR = { a: [-1008.95, -329.55], b: [-999.46, -337.54], g: 16.3 }, borY = (x, z) => 15.9 + 0.4 * Math.max(0, Math.min(1.1, ((-989.3 - x) * 0.673 + (-311.6 - z) * 0.741) / 26.3));
function borgo(b, S) {
  const { lin } = S, F = asse(S, BOR.a, BOR.b, [-985, -305]), g = BOR.g, Y = (h) => g + h, RO = lin(0xeca68a), BI = lin(0xf0e6cf), AR = lin(0x5d5a56), VE = lin(0x2d5b45), V = lin(0x20262a), LE = lin(0x6b4a35), W = 9.2, D = 10.1, HE = 8.1, HC = 10.7, a0 = 0.95, a1 = 3.55, am = (a0 + a1) / 2, ah = 3.65;
  const R = asse(S, [F.P(0, -D, 0)[0], F.P(0, -D, 0)[2]], [F.P(W, -D, 0)[0], F.P(W, -D, 0)[2]], [F.P(4, -20, 0)[0], F.P(4, -20, 0)[2]]);   // la facciata dietro, vista dal borgo
  for (const [f, e] of [[F, 0], [R, 1]]) {
    f.pan(0, a0, Y(-2.4), Y(HE), 0, RO); f.pan(a1, W, Y(-2.4), Y(HE), 0, RO); const q = F.curva(am, a1 - a0, Y(0), Y(ah), 10); for (let i = 1; i + 2 < q.length; i++) f.poli([q[i], q[i + 1], [q[i + 1][0], Y(HE)], [q[i][0], Y(HE)]], 0, RO); f.poli([[0, Y(HE)], [W, Y(HE)], [W / 2, Y(HC)]], 0, RO);
    for (let i = 0; i + 1 < q.length; i++) S.quad(f.P(q[i][0], 0, q[i][1]), f.P(q[i + 1][0], 0, q[i + 1][1]), f.P(q[i + 1][0], -0.55, q[i + 1][1]), f.P(q[i][0], -0.55, q[i][1]), sc(RO, 0.85));
    f.box(-0.02, a0 + 0.02, 0, 0.05, Y(-1), Y(0.5), sc(AR, 1.2)); f.box(a1 - 0.02, W, 0, 0.05, Y(-1), Y(0.5), sc(AR, 1.2)); f.estr(tondo(W / 2, Y(9.0), 0.62, 0.62, 14), 0, 0.07, BI); f.poli(tondo(W / 2, Y(9.0), 0.43, 0.43, 14), 0.08, lin(0x8fa3ad));
    const win = (s, w, y0, y1, chi) => { f.box(s - w / 2 - 0.13, s + w / 2 + 0.13, 0, 0.05, Y(y0 - 0.12), Y(y1 + 0.13), BI); f.pan(s - w / 2, s + w / 2, Y(y0), Y(y1), 0.06, chi ? VE : lin(0xc9d2d4)); if (chi) persiane(f, s, w, Y(y0), Y(y1), 0.06, VE); else { f.box(s - 0.03, s + 0.03, 0.05, 0.08, Y(y0), Y(y1), BI); persiane(f, s, w * 1.25, Y(y0), Y(y1), 0.04, VE, 1); } };
    win(2.0, 0.95, 5.55, 6.5, 0); win(6.7, 1.6, e ? 5.0 : 5.4, 7.1, 1); if (e) win(6.7, 1.3, 1.0, 2.6, 1); else win(6.4, 1.1, 1.2, 2.6, 1);
    f.box(0.06, 0.14, 0.02, 0.11, Y(0), Y(HE), lin(0x8a5a48));
  }
  // fianchi, tetto a due falde con la gronda, pancia dell'arco
  for (const s of [0, W]) S.quad(F.P(s, 0, Y(-2.4)), F.P(s, -D, Y(-2.4)), F.P(s, -D, Y(HE)), F.P(s, 0, Y(HE)), sc(RO, 0.95)); for (const s of [a0, a1]) S.quad(F.P(s, 0, Y(-1)), F.P(s, -D, Y(-1)), F.P(s, -D, Y(ah)), F.P(s, 0, Y(ah)), sc(RO, 0.92)); S.quad(F.P(a0, -0.5, Y(ah)), F.P(a1, -0.5, Y(ah)), F.P(a1, -D + 0.5, Y(ah)), F.P(a0, -D + 0.5, Y(ah)), BI);
  const k = (HC - HE) / (W / 2); for (const z of [-1, 1]) { const e = z < 0 ? -0.5 : W + 0.5, y = Y(HE - 0.5 * k) + 0.06; S.quad(F.P(e, 0.35, y + 0.12), F.P(W / 2, 0.35, Y(HC) + 0.18), F.P(W / 2, -D - 0.35, Y(HC) + 0.18), F.P(e, -D - 0.35, y + 0.12), AR); S.quad(F.P(e, 0.35, y), F.P(W / 2, 0.35, Y(HC) + 0.04), F.P(W / 2, -D - 0.35, Y(HC) + 0.04), F.P(e, -D - 0.35, y), sc(BI, 0.7)); for (const t of [0.35, -D - 0.35]) S.quad(F.P(e, t, y), F.P(W / 2, t, Y(HC) + 0.04), F.P(W / 2, t, Y(HC) + 0.2), F.P(e, t, y + 0.14), sc(AR, 0.7)); S.quad(F.P(e, 0.35, y - 0.05), F.P(e, -D - 0.35, y - 0.05), F.P(e, -D - 0.35, y + 0.13), F.P(e, 0.35, y + 0.13), sc(AR, 0.7)); }
  F.box(5.9, 6.5, -4.6, -4.0, Y(8.8), Y(10.9), RO, { d: 1 }); F.box(5.8, 6.6, -4.7, -3.9, Y(10.9), Y(11.02), AR, { d: 1, s: 1 });
  // corpo basso a destra con la terrazza e il pergolato; a sinistra il corpo di un piano col suo arco
  const perg = (s0, s1, t0, t1, y) => { for (const s of [s0 + 0.1, s1 - 0.1]) for (const t of [t0 - 0.1, t1 + 0.1]) F.box(s - 0.06, s + 0.06, t - 0.06, t + 0.06, Y(y), Y(y + 2.6), LE, { d: 1 }); for (const t of [t0 - 0.1, t1 + 0.1]) F.box(s0 - 0.3, s1 + 0.2, t - 0.05, t + 0.05, Y(y + 2.5), Y(y + 2.65), LE, { d: 1, s: 1 }); const n = Math.round((t0 - t1) / 0.4); for (let i = 0; i <= n; i++) { const t = t1 + (t0 - t1) * i / n; F.box(s0 - 0.4, s1 + 0.3, t - 0.03, t + 0.03, Y(y + 2.65), Y(y + 2.74), LE, { d: 1, s: 1 }); } };
  const T = 12.41, PT = 3.8; F.pan(W, T, Y(-2.4), Y(PT + 0.95), 0, RO); S.quad(F.P(T, 0, Y(-2.4)), F.P(T, -D, Y(-2.4)), F.P(T, -D, Y(PT + 0.95)), F.P(T, 0, Y(PT + 0.95)), sc(RO, 0.95)); R.pan(W, T, Y(-2.4), Y(PT + 0.95), 0, RO); S.quad(F.P(W, 0, Y(PT)), F.P(T, 0, Y(PT)), F.P(T, -D, Y(PT)), F.P(W, -D, Y(PT)), lin(0xa86f55)); F.box(W, T, -0.25, 0.06, Y(PT + 0.95), Y(PT + 1.05), BI, { d: 1 }); F.box(T - 0.25, T + 0.06, -D, 0, Y(PT + 0.95), Y(PT + 1.05), BI, { d: 1 }); F.arco(10.9, 1.5, Y(0.9), Y(2.8), 0.02, V, 0.14, BI, 0.05, 8); perg(W + 0.2, T - 0.2, -0.5, -6.5, PT);
  { const s0 = -2.2, t0 = -1.2, t1 = -7.6; F.pan(s0, 0, Y(-1), Y(4.9), t0, RO); S.quad(F.P(s0, t0, Y(-1)), F.P(s0, t1, Y(-1)), F.P(s0, t1, Y(4.9)), F.P(s0, t0, Y(4.9)), sc(RO, 0.95)); F.pan(s0, 0, Y(-1), Y(4.9), t1, RO); S.quad(F.P(s0, t0, Y(PT)), F.P(0, t0, Y(PT)), F.P(0, t1, Y(PT)), F.P(s0, t1, Y(PT)), lin(0xa86f55)); F.box(s0 - 0.05, 0, t0 - 0.2, t0 + 0.05, Y(4.9), Y(5.0), BI, { d: 1 }); F.arco(-1.1, 1.3, Y(0.6), Y(3.1), t0 + 0.02, V, 0.12, BI, 0.05, 8); perg(s0 + 0.2, -0.2, t0 - 0.4, t1 + 0.4, PT); ingombro(S, [F.P(s0, t0, 0), F.P(0, t0, 0), F.P(0, t1, 0), F.P(s0, t1, 0)].map((p) => [p[0], p[2]]), Y(-2), Y(4.9)); }
  ingombro(S, [F.P(0, 0, 0), F.P(a0, 0, 0), F.P(a0, -D, 0), F.P(0, -D, 0)].map((p) => [p[0], p[2]]), Y(-2), Y(HE));
}
// vialetto: lastre a correre fra la siepe alta (verso la strada) e il muro di pietre col cancelletto
const BSX = [[-991.0, -309.8], [-999.6, -318.7], [-1005.4, -324.8], [-1008.2, -329.5]], BDX = [[-987.9, -313.4], [-1000.6, -325.7], [-1003.5, -329.2], [-1006.4, -331.5]];
const lungo = (p, f) => { let L = 0; const l = p.slice(1).map((q, i) => { const d = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); L += d; return d; }); f *= L; for (let i = 0; i < l.length; i++) { if (f <= l[i] || i === l.length - 1) { const k = Math.min(1, f / l[i]); return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k]; } f -= l[i]; } };
function vialetto(S, meta) {
  const { lin } = S, C = lin(0x7f7a70), RO = lin(0x9a7a66), N = 46;
  const riga = (A, B, A1, B1, i) => { if ((A[0] + B[0]) / 2 > -1000 === meta > 0) return; const m = 6; for (let j = 0; j < m; j++) { const o = i % 2 ? 0.09 : -0.02, u = j ? (j + o) / m : 0, v = j < m - 1 ? (j + 1 + o) / m : 1, P = (a, b, k) => { const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; return [x, S.ground(x, z) + 0.05, z]; }; S.quad(P(A, B, u), P(A, B, v), P(A1, B1, v), P(A1, B1, u), sc(caso(i, j) > 0.8 ? RO : C, 0.78 + caso(i * 3, j) * 0.4)); } };
  for (let i = 0; i < N; i++) riga(lungo(BSX, i / N), lungo(BDX, i / N), lungo(BSX, (i + 1) / N), lungo(BDX, (i + 1) / N), i);
  { const a = BSX[3], b = BDX[3], e = [-1014.9, -338.0], f = [-1012.9, -339.7], q = (p, r, k) => [p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k]; for (let i = 0; i < 18; i++) riga(q(a, e, i / 18), q(b, f, i / 18), q(a, e, (i + 1) / 18), q(b, f, (i + 1) / 18), i + N); }
  if (meta) return;
  // siepe alta con il cordolo
  const sp = [[-992.0, -308.9], [-1000.6, -317.7], [-1006.2, -323.8], [-1008.6, -327.2]]; siepe(S, sp, 2.0, 2.7, borY, 0x44542f, 3); for (let i = 0; i < 3; i++) { const a = BSX[i], b = BSX[i + 1]; S.prism(a[0] - 0.05, a[1] + 0.05, b[0] - 0.05, b[1] + 0.05, 0.1, borY(...a) - 0.3, borY(...a) + 0.22, borY(...b) - 0.3, borY(...b) + 0.22, lin(0x9c968a), lin(0xaaa498), true, true); }
  // muro di pietre, cancelletto di ferro, olivi bassi e cespugli nel giardino
  const D = (f, o = 0.3) => { const p = lungo(BDX, f); return [p[0] + 0.73 * o, p[1] - 0.68 * o]; }, M = (f0, f1, h0, h1) => { const a = D(f0), b = D(f1); muroPietre(S, a, b, borY(...a) - 0.1, borY(...a) + h0, borY(...b) - 0.1, borY(...b) + h1); };
  M(0, 0.22, 1.35, 1.35); M(0.22, 0.4, 1.35, 1.35); M(0.445, 0.68, 1.3, 1.25); M(0.68, 0.93, 1.25, 1.2);
  { const a = D(0.4), b = D(0.445), F = asse(S, a, b, [a[0] - 3, a[1] + 3]), y = borY(...a), K = lin(0x33363a); for (let i = 0; i <= 9; i++) F.pan(F.L * i / 9 - 0.012, F.L * i / 9 + 0.012, y + 0.08, y + 1.25, 0, K); for (const h of [0.12, 1.15]) F.box(0, F.L, -0.02, 0.02, y + h, y + h + 0.04, K); ferma(S, a, b, y, y + 1.2, 0.05); }
  for (const [f, o, r, h, c] of [[0.02, 1.4, 1.25, 2.4, 0x3d5a2c], [0.1, 1.3, 1.0, 1.9, 0x46602f], [0.5, 1.3, 1.1, 2.5, 0x6f7a5c], [0.6, 1.5, 1.35, 2.9, 0x76805f], [0.7, 1.4, 1.2, 2.6, 0x6c775a], [0.8, 1.0, 0.8, 1.3, 0x8a5a38], [0.36, 1.1, 0.7, 1.2, 0x8f6a3c]]) { const p = D(f, o); cespuglio(S, p[0], p[1], borY(...p) + 0.3, r, h, c, f * 100); }
  // dissuasore: la colonnina gialla col cartello di divieto e due paletti di ferro, le auto non passano
  { const x = -990.9, z = -309.1, y = borY(x, z), F = asse(S, [x - 0.1, z - 0.12], [x + 0.3, z - 0.42], [x + 5, z + 5]); F.box(0.02, 0.48, -0.12, 0.12, y - 0.2, y + 0.42, lin(0xd9ab2e), { d: 1 }); F.box(-0.08, 0.58, -0.05, 0.05, y + 0.42, y + 1.5, lin(0xb9bcba), { d: 1 }); F.poli(tondo(0.25, y + 1.18, 0.24, 0.24, 16), 0.056, lin(0xb5282c)); F.poli(tondo(0.25, y + 1.18, 0.165, 0.165, 16), 0.06, lin(0xf0efea)); F.pan(0.02, 0.48, y + 0.58, y + 0.64, 0.056, lin(0x5b5e60)); F.pan(0.02, 0.4, y + 0.72, y + 0.77, 0.056, lin(0x5b5e60)); S.coll.push({ c: [x + 0.1, z - 0.25, 0.32], y0: y, y1: y + 1.5 }); }
  for (const f of [0.3, 0.7]) { const a = BSX[0], b = BDX[0], x = a[0] + (b[0] - a[0]) * f - 0.5, z = a[1] + (b[1] - a[1]) * f - 0.5, y = borY(x, z); tornio(S, x, z, [[0.07, y], [0.07, y + 0.88], [0.1, y + 0.92], [0.06, y + 1.02], [0, y + 1.04]], 8, lin(0x2d4a3c)); S.coll.push({ c: [x, z, 0.12], y0: y, y1: y + 1 }); }
}

const PIETRA = 0xa89d86;
export const SUPERIORE = {
  // San Nicolò: navata, navatelle, campanile; dietro l'oratorio e la canonica in pietra
  '229074_17420': { stile: { c: 0xe9c9a4, g: SALMONE, rc: 0x7d7266 }, fai: nicolo }, '229074_17421': { stile: { c: SALMONE, g: SALMONE, rc: 0x7d7266 }, fai: fianco }, '229074_17422': { stile: { c: SALMONE, g: SALMONE, rc: 0x7d7266 } },
  '229074_17423': { senza: 'tutto', stile: { c: 0xf0e3c8, g: 0xf0e3c8, rc: 0x4a3f3a }, fai: campanile },
  '229074_17419': { stile: { c: PIETRA, g: 0x9c917b, rc: 0x857a6c } }, '229074_17418': { stile: { c: PIETRA, g: 0x9c917b, s: 0x4c463c, rc: 0x857a6c } },
  '229074_17430': { senza: 'tutto', stile: { c: 0xe9be6a, g: 0xcb7436, s: 0x5a2c1c, rc: 0x6e655c }, corpi: (b) => [{ r: anello(b), y0: 16.2, y1: b.y1, fh: 4.1, u: 0, c: 0xe9be6a, g: 0xcb7436, s: 0x5a2c1c, lati: [0, 1, 2, 3, 4, 5, 7], v0: -1 }], fai(b, S) { falde(b, S); casaDipinta(b, S); } },
  // borgo pedonale: la casa con l'arco (corpo pieno, spalla e soletta del passaggio) e la casa crema col tetto d'ardesia
  '229074_18501': { senza: 'tutto', stile: { c: 0xeca68a, g: 0xeca68a, rc: 0x5d5a56 }, fai: borgo }, '229074_18501_q0': { senza: 'tutto', stile: { c: 0xeca68a, g: 0xeca68a } }, '229074_18501_k0': { senza: 'tutto', stile(b) { b.c = b.g = 0xeca68a; b.y0 = 19.95; b.y1 = 24.4; b.pz = [3, 16.3, [5, 2, 5, 2], b.pz[3], b.pz[4], b.pz[5]]; } },
  '229074_18502': { stile: { c: 0xe8dcae, g: 0xe0d2a2, s: 0x2d5b45, rc: 0x69645d } },
};
export const SUPERIORE_PUNTI = [
  { x: -350, z: -282, fai() {}, vuoti: [[-350, -288, 6.5], [-350, -278, 6.5], [-359.5, -293, 5], [-359.5, -298, 4], [-346, -297, 5], [-352, -297, 5], [-339, -297, 5], [-355, -273, 1.5], [-364.5, -290, 2.2], [-364.5, -295, 2.5]] },
  { x: -994, z: -314, fai: (S) => vialetto(S, 0), vuoti: [[-989, -311.5, 3.4], [-994, -315, 3.6], [-998, -320, 4], [-1003, -324.5, 4], [-1007, -328.5, 3.5], [-1011, -334, 3], [-1015, -339.5, 3.2]], muri: [[-993, -319.2, 11], [-1014, -334, 4]] },
  { x: -1003, z: -324, fai: (S) => vialetto(S, 1) },
];
const LONTANO = (c, rc, ...P) => P.map((p) => ({ p, c, rc }));
export const SUPERIORE_LONTANI = [
  { p: [-1004, -338], c: 0xeca68a, rc: 0x5d5a56, y1: 25.5 }, ...LONTANO(0xe8dcae, 0x69645d, [-989, -325]),
  ...LONTANO(0xe4c09c, 0x7d7266, [-318, -283], [-335, -275], [-338, -289]), ...LONTANO(PIETRA, 0x857a6c, [-315, -297], [-303, -297]), { p: [-320.2, -288], c: 0xe9d3b4, rc: 0x4a3f3a, y1: 49 },
];
