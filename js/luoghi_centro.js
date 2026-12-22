// Luoghi simbolo del centro di Savona (vedi js/luoghi.js): Duomo, torri del Brandale, teatro, Palazzo Civico, Palazzo Della Rovere,
// portici Liberty, stazione, Palazzo di Giustizia, monumento ai Caduti. Volumi originali disegnati con pochi poligoni colorati nei
// vertici; statue e fregi sono sagome generiche inventate, non copie delle opere vere.
// Ogni facciata ha il suo asse: s = metri lungo il muro da a verso b, t = metri verso fuori, y = quota assoluta.

const scuro = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// asse di una facciata fra a e b (punti [x, z]); fuori = un punto qualsiasi davanti alla facciata
export function asse(S, a, b, fuori) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, u = [dx / L, dz / L]; let n = [u[1], -u[0]];
  if ((fuori[0] - a[0]) * n[0] + (fuori[1] - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
  const { quad, tri } = S, P = (s, t, y) => [a[0] + u[0] * s + n[0] * t, y, a[1] + u[1] * s + n[1] * t];
  const F = { L, u, n, P, S,
    pan(s0, s1, y0, y1, t, c) { quad(P(s0, t, y0), P(s1, t, y0), P(s1, t, y1), P(s0, t, y1), c); },
    // scatola appoggiata al muro: davanti, fianchi, sopra; sotto (o.s) e dietro (o.d) solo se si vedono
    box(s0, s1, t0, t1, y0, y1, c, o) {
      quad(P(s0, t1, y0), P(s1, t1, y0), P(s1, t1, y1), P(s0, t1, y1), c);
      quad(P(s0, t0, y0), P(s0, t1, y0), P(s0, t1, y1), P(s0, t0, y1), c); quad(P(s1, t0, y0), P(s1, t1, y0), P(s1, t1, y1), P(s1, t0, y1), c);
      quad(P(s0, t0, y1), P(s1, t0, y1), P(s1, t1, y1), P(s0, t1, y1), c);
      if (o && o.s) quad(P(s0, t0, y0), P(s1, t0, y0), P(s1, t1, y0), P(s0, t1, y0), c);
      if (o && o.d) quad(P(s0, t0, y0), P(s1, t0, y0), P(s1, t0, y1), P(s0, t0, y1), c);
    },
    // cornicione: due listelli, il più alto più sporgente
    corn(s0, s1, t0, sp, y0, y1, c) { const m = y0 + (y1 - y0) * .55; F.box(s0 - sp * .4, s1 + sp * .4, t0, t0 + sp * .5, y0, m, c, { s: 1 }); F.box(s0 - sp, s1 + sp, t0, t0 + sp, m, y1, c, { s: 1 }); },
    poli(q, t, c) { for (let i = 1; i + 1 < q.length; i++) tri(P(q[0][0], t, q[0][1]), P(q[i][0], t, q[i][1]), P(q[i + 1][0], t, q[i + 1][1]), c); },
    // poligono convesso estruso da t0 a t1
    estr(q, t0, t1, c, dietro) { F.poli(q, t1, c); if (dietro) F.poli(q, t0, c); for (let i = 0; i < q.length; i++) { const e = q[i], f = q[(i + 1) % q.length]; quad(P(e[0], t0, e[1]), P(f[0], t0, f[1]), P(f[0], t1, f[1]), P(e[0], t1, e[1]), c); } },
    curva(s, w, y0, y1, N = 6) { const r = w / 2, h = Math.min(r, y1 - y0), q = [[s - r, y0]]; for (let i = 0; i <= N; i++) { const a = Math.PI * (1 - i / N); q.push([s + Math.cos(a) * r, y1 - h + Math.sin(a) * h]); } q.push([s + r, y0]); return q; },
    // vano ad arco (y1 = cima): fondo scuro e, con g, la cornice in rilievo tutt'attorno
    arco(s, w, y0, y1, t, c, g, cg, sp = .12, N = 6) {
      F.poli(F.curva(s, w, y0, y1, N), t, c); if (!g) return;
      const i = F.curva(s, w, y0, y1, N), e = F.curva(s, w + g * 2, y0, y1 + g, N), t1 = t + sp;
      for (let k = 0; k + 1 < i.length; k++) { quad(P(i[k][0], t1, i[k][1]), P(i[k + 1][0], t1, i[k + 1][1]), P(e[k + 1][0], t1, e[k + 1][1]), P(e[k][0], t1, e[k][1]), cg); quad(P(i[k][0], t, i[k][1]), P(i[k + 1][0], t, i[k + 1][1]), P(i[k + 1][0], t1, i[k + 1][1]), P(i[k][0], t1, i[k][1]), scuro(cg, .8)); quad(P(e[k][0], t - .1, e[k][1]), P(e[k + 1][0], t - .1, e[k + 1][1]), P(e[k + 1][0], t1, e[k + 1][1]), P(e[k][0], t1, e[k][1]), cg); }
    },
    // finestra o porta rettangolare con cornice e, volendo, timpanetto ('t') o architrave ('a')
    vano(s, w, y0, y1, t, c, cg, sopra, g = .2, sp = .1) {
      F.pan(s - w / 2, s + w / 2, y0, y1, t + .02, c);
      F.box(s - w / 2 - g, s - w / 2, t - .05, t + sp, y0, y1 + g, cg); F.box(s + w / 2, s + w / 2 + g, t - .05, t + sp, y0, y1 + g, cg); F.box(s - w / 2, s + w / 2, t - .05, t + sp, y1, y1 + g, cg, { s: 1 });
      const q = w / 2 + g * 2; if (sopra) F.box(s - q, s + q, t - .05, t + sp * 2.6, y1 + g, y1 + g * 2, cg, { s: 1 });
      if (sopra === 't') F.estr([[s - q, y1 + g * 2], [s + q, y1 + g * 2], [s, y1 + g * 2 + q * .42]], t - .05, t + sp * 2.6, cg);
    },
    // colonna: base, fusto rastremato a N facce, capitello (d = dorico, i = ionico, c = corinzio)
    colo(s, t, r, y0, y1, c, cap = 'c', N = 8) {
      const hb = r * .7, hc = cap === 'c' ? r * 2.1 : r * .9, a0 = y0 + hb, a1 = y1 - hc, k = (i, q, y) => { const an = (i + .5) / N * Math.PI * 2; return P(s + Math.cos(an) * q, t + Math.sin(an) * q, y); };
      F.box(s - r * 1.35, s + r * 1.35, t - r * 1.35, t + r * 1.35, y0, a0, c, { d: 1 });
      for (let i = 0; i < N; i++) quad(k(i, r, a0), k(i + 1, r, a0), k(i + 1, r * .85, a1), k(i, r * .85, a1), c);
      if (cap === 'c') for (let i = 0; i < N; i++) quad(k(i, r * .9, a1), k(i + 1, r * .9, a1), k(i + 1, r * 1.4, y1 - r * .4), k(i, r * 1.4, y1 - r * .4), c);
      if (cap === 'i') F.box(s - r * 1.55, s + r * 1.55, t - r * 1.05, t + r * 1.05, a1, y1 - r * .3, c, { s: 1, d: 1 });
      F.box(s - r * 1.4, s + r * 1.4, t - r * 1.4, t + r * 1.4, y1 - r * .4, y1, c, { s: 1, d: 1 });
    },
    // frontone triangolare: fondo rientrato e due spioventi in rilievo
    front(s0, s1, y, h, t0, t1, c, cc, g = .45) {
      const m = (s0 + s1) / 2; F.poli([[s0, y], [s1, y], [m, y + h]], t1 - .35, c);
      for (const [q, z] of [[s0, -1], [s1, 1]]) { const A = [q + z * .3, y], B = [m, y + h + .1], up = g * 1.15; F.estr([A, B, [m, y + h + up], [q + z * .3, y + g * .6]], t0, t1, cc); }
    },
    balau(s0, s1, t, y, h, c, passo = .42) {
      F.box(s0, s1, t - .14, t + .14, y, y + h * .18, c, { d: 1 }); F.box(s0, s1, t - .16, t + .16, y + h * .82, y + h, c, { s: 1, d: 1 });
      const n = Math.max(1, Math.round((s1 - s0) / passo)), w = Math.min(.09, passo * .22); for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * (i + .5) / n; F.pan(s - w, s + w, y + h * .18, y + h * .82, t, c); }
    },
    // statua generica: veste rastremata, spalle, testa, un braccio alzato
    statua(s, t, y, h, c, br = 1) {
      const K = (q, w, d, yy) => [P(s - w, q - d, yy), P(s + w, q - d, yy), P(s + w, q + d, yy), P(s - w, q + d, yy)], an = [K(t, .2 * h, .16 * h, y), K(t, .13 * h, .1 * h, y + h * .5), K(t, .17 * h, .1 * h, y + h * .8), K(t, .05 * h, .05 * h, y + h * .85), K(t, .075 * h, .08 * h, y + h * .9), K(t, .04 * h, .05 * h, y + h)];
      for (let i = 0; i + 1 < an.length; i++) for (let k = 0; k < 4; k++) quad(an[i][k], an[i][(k + 1) % 4], an[i + 1][(k + 1) % 4], an[i + 1][k], c);
      if (br) { const z = br * h; quad(P(s + .13 * z, t, y + h * .78), P(s + .15 * z, t, y + h * .68), P(s + .33 * z, t + .1 * h, y + h * .92), P(s + .29 * z, t + .1 * h, y + h * .96), c); }
    } };
  return F;
}
// asse sul lato q della pianta di b
const lato = (S, b, q) => { const l = S.lato(b, q); return asse(S, l.a, l.b, [l.a[0] + l.n[0], l.a[1] + l.n[1]]); };
// solido di rotazione a N spicchi attorno a (x, z): prof = [[raggio, quota], ...]
function tornio(S, x, z, prof, N, c, c2) {
  const V = (i, [r, y]) => { const a = (i + .5) / N * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < N; i++) { const k = c2 && i % 2 ? c2 : c; if (prof[j + 1][0] < .02) S.tri(V(i, prof[j]), V(i + 1, prof[j]), [x, prof[j + 1][1], z], k); else S.quad(V(i, prof[j]), V(i + 1, prof[j]), V(i + 1, prof[j + 1]), V(i, prof[j + 1]), k); }
}

// ------------------------------------------------------------------ Duomo dell'Assunta
// facciata neobarocca di marmo a tre campate e tre ordini sul fronte di piazza del Duomo: 31,8 m, navata centrale di 11,4
function duomo(b, S) {
  const { lin } = S, M = lin(0xe9e5da), M2 = lin(0xd3cec1), G = lin(0xb9b9b0), V = lin(0x1d2126), PO = lin(0x4a2f1d), OR = lin(0xb08d4c);
  const F = asse(S, [-2435.42, 3304.55], [-2420.4, 3332.55], [-2400, 3304]), L = F.L, g = S.ground(...[0, 2].map((i) => F.P(L / 2, 1.5, 0)[i])), Y = (h) => g + h;
  const c0 = 10.05, c1 = 21.75, m = (c0 + c1) / 2;   // campata centrale
  F.box(-.2, L + .2, -.1, 2.2, g - .6, Y(.18), G); F.box(.4, L - .4, -.1, 1.75, Y(.18), Y(.36), G);   // due gradini
  // muri di facciata: lastre di marmo davanti a quelli generici
  F.box(0, c0, -1.2, .35, Y(0), Y(13.4), M, { d: 1 }); F.box(c1, L, -1.2, .35, Y(0), Y(13.4), M, { d: 1 }); F.box(c0, c1, -1.2, .75, Y(0), Y(21.4), M, { d: 1 });
  F.box(-.1, c0, .3, .6, Y(0), Y(1.5), M2); F.box(c1, L + .1, .3, .6, Y(0), Y(1.5), M2); F.box(c0, c1, .7, 1.05, Y(0), Y(1.5), M2);
  // primo ordine: lesene ai capi, colonne binate attorno alla campata centrale
  const les = (s, t, y0, y1, w = .85) => { F.box(s - w / 2, s + w / 2, t - .05, t + .22, y0, y1 - .8, M); F.box(s - w * .62, s + w * .62, t - .05, t + .34, y1 - .8, y1, M2, { s: 1 }); };
  for (const s of [.7, 2.0, L - .7, L - 2.0, c0 - .9, c1 + .9]) les(s, .35, Y(1.5), Y(8.6));
  for (const s of [c0 + .55, c0 + 2.05, c1 - 2.05, c1 - .55]) { F.box(s - .72, s + .72, .7, 1.95, Y(0), Y(1.5), M2); F.colo(s, 1.3, .46, Y(1.5), Y(8.6), M, 'c', 10); }
  F.corn(0, c0, .3, .75, Y(8.6), Y(9.7), M); F.corn(c1, L, .3, .75, Y(8.6), Y(9.7), M); F.corn(c0 - .1, c1 + .1, .7, 1.35, Y(8.6), Y(9.8), M);
  // tre portali
  const porta = (s, w, h, t, gr) => { F.vano(s, w, Y(.36), Y(h), t, PO, M2, gr ? 0 : 't', .32, .22); F.pan(s - .03, s + .03, Y(.36), Y(h), t + .05, V); for (const q of [-1, 1]) for (const [a, d] of [[.12, .42], [.5, .88]]) F.pan(s + q * w * .25 - w * .17, s + q * w * .25 + w * .17, Y(.36) + (h - .36) * a, Y(.36) + (h - .36) * d, t + .045, scuro(PO, 1.5)); };
  porta(4.9 + .55, 1.9, 4.3, .36); porta(L - 5.45, 1.9, 4.3, .36); porta(m, 2.7, 5.4, .76, 1);
  for (const q of [-1, 1]) { F.colo(m + q * 2.05, 1.35, .24, Y(.36), Y(5.75), M2, 'c', 8); }
  F.corn(m - 2.4, m + 2.4, .75, .85, Y(5.75), Y(6.35), M2);
  for (const q of [-1, 1]) F.estr(q < 0 ? [[m - 2.9, Y(6.35)], [m - 1.0, Y(6.35)], [m - 1.0, Y(7.35)], [m - 1.6, Y(7.2)]] : [[m + 1.0, Y(6.35)], [m + 2.9, Y(6.35)], [m + 1.6, Y(7.2)], [m + 1.0, Y(7.35)]], .75, 1.5, M2);
  F.statua(m, 1.1, Y(6.4), 1.9, M, 1);
  // specchiature e finestre ovali sopra i portali minori
  for (const s of [5.45, L - 5.45]) { F.poli(Array.from({ length: 12 }, (_, i) => [s + Math.cos(i / 6 * Math.PI) * .95, Y(7) + Math.sin(i / 6 * Math.PI) * .7]), .44, M2); F.poli(Array.from({ length: 12 }, (_, i) => [s + Math.cos(i / 6 * Math.PI) * .7, Y(7) + Math.sin(i / 6 * Math.PI) * .48]), .47, V); }
  // secondo ordine delle navate: attico con specchi, balaustra e statue agli angoli
  for (const [a, d] of [[0, c0], [c1, L]]) {
    const w = d - a; for (let i = 0; i < 3; i++) F.pan(a + w * (i + .16) / 3, a + w * (i + .84) / 3, Y(10.5), Y(12.6), .39, M2);
    F.corn(a, d, .3, .5, Y(13.1), Y(13.7), M); F.balau(a + (a ? 1.2 : 1.1), d - 1.1, .55, Y(13.7), 1.1, M);
  }
  for (const s of [.6, L - .6]) { F.box(s - .55, s + .55, -.3, .85, Y(13.7), Y(15), M2, { d: 1 }); F.statua(s, .3, Y(15), 2.5, M, s < 5 ? -1 : 1); }
  // volute di raccordo fra navate e corpo centrale
  for (const [s, z] of [[c0, -1], [c1, 1]]) { const Q = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; Q.push([s + z * 5.2 * (1 - Math.sin(a)), Y(13.7) + 5.6 * (1 - Math.cos(a))]); } for (let i = 0; i < 8; i++) F.estr([[Q[i][0], Y(13.7)], [Q[i + 1][0], Y(13.7)], Q[i + 1], Q[i]], -.35, .25, M, 1); F.poli(Array.from({ length: 10 }, (_, i) => [s + z * 4.6 + Math.cos(i / 5 * Math.PI) * .75, Y(14.3) + Math.sin(i / 5 * Math.PI) * .75]), .3, M2); }
  // secondo ordine centrale: finestrone ad arco fra colonne binate
  F.pan(c0 + 1.3, c1 - 1.3, Y(10), Y(17.4), .8, M2);
  F.arco(m, 3.5, Y(11.2), Y(16.6), .84, V, .42, M, .3, 10); for (const s of [m - .6, m + .6]) F.box(s - .05, s + .05, .84, .95, Y(11.2), Y(16.1), M2); F.box(m - 1.75, m + 1.75, .84, .95, Y(14.6), Y(14.75), M2);
  F.balau(m - 2, m + 2, 1.35, Y(9.8), 1.15, M);
  for (const s of [c0 + .55, c0 + 1.95, c1 - 1.95, c1 - .55]) { F.box(s - .55, s + .55, .7, 1.7, Y(9.8), Y(10.9), M2); F.colo(s, 1.2, .37, Y(10.9), Y(17.3), M, 'c', 10); }
  F.corn(c0, c1, .7, 1.15, Y(17.3), Y(18.4), M);
  // terzo ordine: attico, frontone spezzato con croce
  for (const s of [c0 + 1.2, c1 - 1.2]) F.box(s - 1.1, s + 1.1, .7, 1.0, Y(18.4), Y(21.2), M2);
  F.pan(m - 2.6, m + 2.6, Y(19), Y(20.8), .8, M2); F.corn(c0, c1, .7, .8, Y(21), Y(21.6), M);
  F.front(c0, c1, Y(21.6), 3.2, -.6, 1.4, M2, M, .5); F.poli(Array.from({ length: 12 }, (_, i) => [m + Math.cos(i / 6 * Math.PI) * .8, Y(22.9) + Math.sin(i / 6 * Math.PI) * .8]), 1.12, OR);
  F.box(m - .5, m + .5, 0, 1.2, Y(24.9), Y(25.7), M2, { d: 1 }); F.box(m - .09, m + .09, .5, .68, Y(25.7), Y(27.9), OR, { d: 1 }); F.box(m - .65, m + .65, .5, .68, Y(26.9), Y(27.1), OR, { d: 1, s: 1 });
  for (const s of [c0 + .5, c1 - .5]) { F.box(s - .4, s + .4, .1, .9, Y(21.6), Y(22.8), M2, { d: 1 }); F.statua(s, .5, Y(22.8), 2.2, M, s < m ? -1 : 1); }
}
// fianchi della navata: finestroni ad arco sopra le navate minori e sui bracci del transetto
function duomoFianchi(b, S) {
  const V = S.lin(0x20262c), C = S.lin(0xe6dcc4), y = b.y0;
  for (const [q, y0, y1, n, w] of [[0, 15.6, 19, 5, 1.7], [2, 15.6, 19, 5, 1.7], [21, 9, 15.5, 1, 3], [7, 15.6, 19, 1, 1.7]]) { const F = lato(S, b, q); for (let i = 0; i < n; i++) F.arco(F.L * (i + .5) / n, w, y + y0, y + y1, .05, V, .22, C); F.corn(0, F.L, .02, .45, y + 19.9, y + 20.7, C); }
}
function duomoTamburo(b, S) {   // tamburo finestrato: finestre e lesene alternate, cornicione sotto la cupola
  const V = S.lin(0x20262c), C = S.lin(0xe9e0cb), n = b.r.length / 2;
  for (let q = 0; q < n; q++) { const F = lato(S, b, q); if (q % 2) F.arco(F.L / 2, 1.05, b.y1 - 7.2, b.y1 - 2.4, .05, V, .2, C, .14); else F.box(.25, F.L - .25, 0, .28, b.y0 + 20.6, b.y1 - 1.4, C); F.box(-.1, F.L + .1, 0, .55, b.y1 - 1.4, b.y1 - .5, C, { s: 1 }); F.box(-.1, F.L + .1, 0, .4, b.y1 - 8.9, b.y1 - 8.3, C); }
}
function duomoCampanile(b, S) {   // campanile: marcapiani, bifore della cella, terrazza con balaustra e lanterna ottagona (1929)
  const { lin } = S, V = lin(0x1d2126), C = lin(0xe6dcc4), T = lin(0xd8c8a6), CU = lin(0x6f8780), n = b.r.length / 2, y = b.y0, Y1 = b.y1; let cx = 0, cz = 0;
  for (let q = 0; q < n; q++) { cx += b.r[q * 2] / n; cz += b.r[q * 2 + 1] / n; }
  for (let q = 0; q < n; q++) {
    const F = lato(S, b, q), L = F.L; if (L < 1.5) { F.box(-.1, L + .1, 0, .3, y + 24, y + 24.6, C, { s: 1 }); continue; }
    F.box(-.05, .75, 0, .16, y, Y1 - 1.5, C); F.box(L - .75, L + .05, 0, .16, y, Y1 - 1.5, C);
    for (const h of [9, 17, 24]) F.box(-.2, L + .2, 0, .35, y + h, y + h + .55, C, { s: 1 });
    for (const h of [12, 20]) F.vano(L / 2, .7, y + h, y + h + 1.9, .03, V, C, 0, .16);
    F.arco(L / 2, 2.6, y + 26.2, y + 34, .05, V, .32, C, .24, 8); F.balau(L / 2 - 1.3, L / 2 + 1.3, .14, y + 26.2, 1.1, C); F.colo(L / 2, .12, .16, y + 26.2, y + 31.4, C, 'd', 6); F.corn(0, L, 0, .7, Y1 - 1.4, Y1, C);
    F.balau(-.3, L + .3, .3, Y1, 1.1, C);
  }
  const r = b.r; for (let q = 1; q + 1 < n; q++) S.tri([r[0], Y1 + .02, r[1]], [r[q * 2], Y1 + .02, r[q * 2 + 1]], [r[q * 2 + 2], Y1 + .02, r[q * 2 + 3]], T);
  tornio(S, cx, cz, [[2.3, Y1], [2.3, Y1 + .9], [1.95, Y1 + .9], [1.95, Y1 + 5], [2.5, Y1 + 5.1], [2.5, Y1 + 5.6], [2.0, Y1 + 5.6]], 8, C); tornio(S, cx, cz, [[2.1, Y1 + 5.6], [1.9, Y1 + 6.8], [1.3, Y1 + 7.9], [.3, Y1 + 8.6], [.18, Y1 + 9.6], [0, Y1 + 11]], 8, CU, scuro(CU, .9));
  for (let i = 0; i < 8; i++) { const a = (i + 1) / 4 * Math.PI, d = [Math.cos(a), Math.sin(a)], R = 1.95 * Math.cos(Math.PI / 8), F = asse(S, [cx + d[0] * R - d[1], cz + d[1] * R + d[0]], [cx + d[0] * R + d[1], cz + d[1] * R - d[0]], [cx + d[0] * 9, cz + d[1] * 9]); F.arco(1, .8, Y1 + 1.5, Y1 + 4.5, .04, V, .1, C, .06, 4); }
}

// i tetti generici ridisegnati con un altro colore (lastre d'ardesia o cemento al posto dei coppi)
function tetto(b, S, hex) { const v = b.rv, c = S.lin(hex); for (let q = 0; q + 14 < v.length + 1; q += 15) S.tri([v[q], v[q + 1] + .05, v[q + 2]], [v[q + 5], v[q + 6] + .05, v[q + 7]], [v[q + 10], v[q + 11] + .05, v[q + 12]], c); }

// ------------------------------------------------------------------ Teatro Chiabrera
// avancorpo su piazza Diaz: portico dorico, loggia ionica con balaustra, attico con quattro statue (il frontone sta in js/fonti.js)
function teatro(b, S) {
  if (S.t.teatro) return; S.t.teatro = 1;
  const { lin } = S, O = lin(0xe6cf9a), M = lin(0xeee8da), M2 = lin(0xd9cfba), V = lin(0x1b2126), PO = lin(0x5a3b22), P = lin(0xb9b3a6);
  const F = asse(S, [-2542.09, 3015.71], [-2523.82, 3027.38], [-2546, 3042]), L = F.L, g = S.ground(F.P(L / 2, 1, 0)[0], F.P(L / 2, 1, 0)[2]), Y = (h) => g + h, top = b.y1, n = 5, w = 1.5, pa = (L - w) / n, sc = (i) => w / 2 + pa * i;
  const D = -4.7;
  F.box(-.1, L + .1, -.5, 1.5, g - .8, Y(.17), P); F.box(.2, L - .2, -.5, 1.1, Y(.17), Y(.34), P); F.box(0, L, D, .7, g - .8, Y(.5), P);
  // muri: fianchi, fondo del portico e della loggia
  for (const s of [0, L]) { const q = (y0, y1, t0, t1) => S.quad(F.P(s, t0, y0), F.P(s, t1, y0), F.P(s, t1, y1), F.P(s, t0, y1), O); q(g - .4, top + .6, D, 0); }
  F.pan(0, L, Y(.5), Y(6), -4.2, O); F.pan(0, L, Y(6.9), Y(14.2), -1.7, O); F.pan(0, L, Y(14), top + .6, -.1, O); S.quad(F.P(0, D, Y(5.8)), F.P(L, D, Y(5.8)), F.P(L, 0, Y(5.8)), F.P(0, 0, Y(5.8)), M2); S.quad(F.P(0, -1.7, Y(14)), F.P(L, -1.7, Y(14)), F.P(L, 0, Y(14)), F.P(0, 0, Y(14)), M2);
  S.quad(F.P(0, D, top + .62), F.P(L, D, top + .62), F.P(L, 0, top + .62), F.P(0, 0, top + .62), P);
  for (let i = 0; i < n; i++) { const s = sc(i + .5); F.vano(s, 1.7, Y(.5), Y(4.1), -4.18, PO, M2, 'a', .22, .12); F.pan(s - .03, s + .03, Y(.5), Y(4.1), -4.12, V); }
  // portico: pilastri ai capi, colonne doriche, cancellata bassa fra una e l'altra
  for (let i = 0; i <= n; i++) if (i % n) F.colo(sc(i), -.55, .52, Y(.5), Y(5.8), M, 'd', 10); else F.box(sc(i) - w / 2, sc(i) + w / 2, -1.3, .02, Y(.5), Y(5.8), M, { d: 1 });
  F.box(0, L, -1.15, .05, Y(5.8), Y(6.5), M, { s: 1, d: 1 }); F.corn(0, L, 0, .55, Y(6.5), Y(7.05), M);
  for (let i = 0; i < n * 4; i++) { const s = w + (L - 2 * w) * (i + .5) / (n * 4); F.box(s - .2, s + .2, 0, .1, Y(5.92), Y(6.42), M2); }
  // loggia
  for (let i = 0; i <= n; i++) if (i % n) { F.box(sc(i) - .5, sc(i) + .5, -.9, .1, Y(7.05), Y(8.05), M, { d: 1 }); F.colo(sc(i), -.4, .4, Y(8.05), Y(13.4), M, 'i', 10); } else F.box(sc(i) - w / 2, sc(i) + w / 2, -1.6, .05, Y(7.05), Y(13.4), M);
  for (let i = 0; i < n; i++) { F.balau(sc(i) + (i ? .5 : w / 2), sc(i + 1) - (i < n - 1 ? .5 : w / 2), -.4, Y(7.05), 1, M, .36); const s = sc(i + .5); F.arco(s, 1.7, Y(7.1), Y(12.6), -1.66, V, .22, M, .1, 8); F.box(s - .04, s + .04, -1.66, -1.58, Y(7.1), Y(12.5), M2); F.box(s - .85, s + .85, -1.66, -1.58, Y(11.65), Y(11.78), M2); }
  F.box(0, L, -1, .05, Y(13.4), Y(14.3), M, { s: 1, d: 1 }); F.corn(0, L, 0, .7, Y(14.3), Y(15.1), M);
  // attico: lapide liscia al centro, statue sopra le colonne
  F.box(sc(1) + .8, sc(4) - .8, -.1, .06, Y(16.2), Y(18.9), M2); for (const i of [0, n]) F.box(sc(i) - w / 2, sc(i) + w / 2, -.1, .06, Y(15.1), Y(20), M);
  for (const i of [1, 2, 3, 4]) { F.box(sc(i) - .5, sc(i) + .5, -.1, .85, Y(15.1), Y(15.9), M); F.statua(sc(i), .4, Y(15.9), 2.9, M, i < 2.5 ? -1 : 1); }
  F.corn(0, L, -.1, .6, top - .1, top + .62, M);
}

// ------------------------------------------------------------------ Palazzo Civico (anni Trenta)
function civico(b, S) {
  const { lin } = S, M = lin(0xe6dfcf), M2 = lin(0xcfc6b2), V = lin(0x242b30), B = lin(0x5d4a34), G = lin(0xa8a294);
  const F = asse(S, [-2556.72, 3301.39], [-2538.77, 3295.84], [-2553, 3275]), L = F.L, g = S.ground(F.P(L / 2, 1.5, 0)[0], F.P(L / 2, 1.5, 0)[2]), Y = (h) => g + h, top = b.y1 + .75, H = top - g, n = 5, w = 1.0, pa = (L - 1.6) / n, sc = (i) => .8 + pa * i;
  F.box(-.3, L + .3, -3.9, .3, g - .5, top + .05, M); F.box(-.3, L + .3, .3, 2.6, g - .5, Y(.17), G); F.box(.2, L - .2, .3, 2.2, Y(.17), Y(.34), G); F.box(.6, L - .6, .3, 1.8, Y(.34), Y(.5), G);
  for (let i = 0; i < n; i++) { const s = sc(i + .5); F.vano(s, 1.9, Y(.5), Y(3.9), .3, i % 4 ? B : V, M2, 0, .18, .08); F.vano(s, 1.7, Y(5.6), Y(8.4), .3, V, M2, 0, .15, .08); F.vano(s, 1.7, Y(9.3), Y(11.4), .3, V, M2, 0, .15, .08); for (const [a, d] of [[5.6, 8.4], [9.3, 11.4]]) { F.box(s - .04, s + .04, .3, .38, Y(a), Y(d), M2); F.pan(s - .85, s + .85, Y(a) + (d - a) * .62, Y(a) + (d - a) * .62 + .07, .37, M2); } }
  F.box(-.3, L + .3, .3, 1.45, Y(4.5), Y(4.95), M, { s: 1 }); F.balau(.3, L - .3, 1.3, Y(4.95), .95, M, .5);
  for (let i = 0; i <= n; i++) F.box(sc(i) - w / 2, sc(i) + w / 2, .3, .95, Y(.5), Y(12.3), M);
  F.box(-.35, L + .35, .3, 1.1, Y(12.3), top - .5, M, { s: 1 }); for (let i = 0; i < n; i++) F.pan(sc(i + .06), sc(i + .94), Y(12.7), top - 1, 1.13, M2); F.box(-.7, L + .7, -3.9, 1.5, top - .5, top + .1, M, { s: 1 });
  // risvolti arretrati ai lati, sempre in marmo
  for (const q of [1, 5]) { const K = lato(S, b, q); if (K.L < 4) continue; K.box(0, K.L, 0, .18, g - .5, top + .02, M); const m = Math.round(K.L / 3); for (let i = 0; i < m; i++) for (const [a, d] of [[1.1, 3.6], [5.6, 8.4], [9.3, 11.4]]) K.vano(K.L * (i + .5) / m, 1.35, Y(a), Y(d), .18, V, M2, 0, .15, .07); K.corn(0, K.L, .15, .4, top - .5, top + .05, M); }
}

// ------------------------------------------------------------------ via Pia: Palazzo Della Rovere e portali d'ardesia
// due ordini di lesene di marmo su specchi scuri e un terzo solo dipinto, mai finito; le lesene stanno fra una finestra e l'altra
function rovere(b, S) {
  const { lin } = S, M = lin(0xe8e4da), SC = lin(0x8f8779);
  const F = lato(S, b, [...Array(b.r.length / 2).keys()].map((q) => [q, S.lato(b, q)]).filter(([, l]) => l.n[0] < -.4 && l.n[1] > .4).sort((x, y) => y[1].L - x[1].L)[0][0]), L = F.L, nb = Math.max(1, Math.round(L / 3.3)), y = b.y0, f = b.fh, pa = L / nb;
  const O = [[.5, 2 * f + 1.0], [2 * f + 1.9, 4 * f + 1.4], [4 * f + 2.2, 6 * f + 1.6]];
  for (let i = 0; i <= nb; i += 2) { const s = Math.max(.35, Math.min(L - .35, i * pa)); O.forEach(([a, c], k) => { F.box(s - .32, s + .32, -.05, .12, y + a, y + c, k < 2 ? M : SC); F.box(s - .42, s + .42, -.05, .2, y + c - .55, y + c, k < 2 ? M : SC, { s: 1 }); F.box(s - .42, s + .42, -.05, .2, y + a, y + a + .4, k < 2 ? M : SC); }); }
  O.forEach(([, c], k) => { F.box(0, L, -.05, .14, y + c, y + c + .35, k < 2 ? SC : M); F.corn(0, L, -.05, .3, y + c + .35, y + c + .8, k < 2 ? M : SC); });
  F.corn(0, L, -.05, .5, b.y1 - .5, b.y1 + .2, M);
}
// portale: stipiti e architrave scolpito, porta di legno a quadroni
function portale(F, S, s, y, w = 1.5, h = 3, arco = 0) {
  const A = S.lin(0x34383b), A2 = S.lin(0x4a4f52), PO = S.lin(0x4b301c), P2 = S.lin(0x643f24);
  F.pan(s - w / 2, s + w / 2, y, y + h, .1, PO); for (const q of [-1, 1]) for (const [a, d] of [[.08, .3], [.36, .64], [.7, .94]]) F.pan(s + q * w * .25 - w * .18, s + q * w * .25 + w * .18, y + h * a, y + h * d, .125, P2);
  for (const q of [-1, 1]) { F.box(s + q * (w / 2 + .15) - .15, s + q * (w / 2 + .15) + .15, -.05, .2, y, y + h, A); F.box(s + q * (w / 2 + .15) - .19, s + q * (w / 2 + .15) + .19, -.05, .24, y, y + .45, A2); }
  F.box(s - w / 2 - .34, s + w / 2 + .34, -.05, .24, y + h, y + h + .62, A, { s: 1 }); F.pan(s - w / 2 + .1, s + w / 2 - .1, y + h + .12, y + h + .5, .265, A2); F.pan(s - .22, s + .22, y + h + .08, y + h + .54, .28, S.lin(0x6a6f70)); F.box(s - w / 2 - .5, s + w / 2 + .5, -.05, .36, y + h + .62, y + h + .78, A2, { s: 1 });
}

// ------------------------------------------------------------------ torre del Brandale: laterizio, cella campanaria aperta, merli
function brandale(b, S) {
  if (S.t.brandale) return; S.t.brandale = 1;
  const { lin } = S, R = lin(0x9c5f42), R2 = lin(0x7f4a34), P = lin(0xbfae93), V = lin(0x17191b), BZ = lin(0x5b5f45), A = [[-2309.08, 3361.15], [-2315.3, 3366.26], [-2309.72, 3373.15], [-2303.41, 3367.93]], cx = -2309.4, cz = 3367.1, Y1 = b.y1, y0 = b.y0;
  for (let i = 0; i < 4; i++) {
    const a = A[i], c = A[(i + 1) % 4], F = asse(S, a, c, [(a[0] + c[0]) / 2 * 2 - cx, (a[1] + c[1]) / 2 * 2 - cz]), L = F.L;
    F.pan(-.06, L + .06, y0 + 26, Y1 + .1, .06, R); F.box(-.12, L + .12, 0, .16, y0 + 25.6, y0 + 26, P, { s: 1 });
    for (let k = 0; k < 9; k++) F.pan(-.06, L + .06, y0 + 27.2 + k * 1.3, y0 + 27.3 + k * 1.3, .075, R2);
    F.vano(L / 2, .8, y0 + 29, y0 + 31, .07, V, R2, 0, .15, .06);
    // cella: due archi per lato con la campana in ombra
    for (const s of [L * .29, L * .71]) F.arco(s, 2.1, Y1 - 8.6, Y1 - 3.4, .07, V, .22, P, .1, 8); F.box(L / 2 - .22, L / 2 + .22, 0, .2, Y1 - 8.6, Y1 - 3.2, P);
    F.poli([[L * .29 - .6, Y1 - 6.9], [L * .29 + .6, Y1 - 6.9], [L * .29 + .34, Y1 - 5.7], [L * .29 - .34, Y1 - 5.7]], .1, BZ); F.box(-.1, L + .1, 0, .25, Y1 - 9.1, Y1 - 8.6, P, { s: 1 });
    // archetti sotto il parapetto e merli
    const n = 7; for (let k = 0; k < n; k++) { const s = L * (k + .5) / n; F.box(s - .16, s + .16, 0, .5, Y1 - 1.9, Y1 - .9, R2, { s: 1 }); } F.box(-.5, L + .5, 0, .5, Y1 - .9, Y1 + .5, R, { s: 1 });
    for (let k = 0; k < 4; k++) { const s = -.5 + (L + 1) * (k + .14) / 3.72; F.box(s, s + (L + 1) * .145, -.1, .5, Y1 + .5, Y1 + 1.7, R, { d: 1 }); }
  }
}

// ------------------------------------------------------------------ stazione: copertura a pieghe di cemento sul fronte vetrato
function stazione(b, S) {
  const { lin } = S, C = lin(0xc2beb4), C2 = lin(0x9d9a92), V = lin(0x3c4c55), V2 = lin(0x55676f), K = lin(0x6d6f70);
  const F = asse(S, [-3337.18, 3348.15], [-3316.47, 3422.83], [-3290, 3376]), L = F.L, g = b.y0, Y1 = b.y1, n = 26, w = L / n;
  // vetrata sopra i negozi, divisa da montanti sottili
  const v0 = g + 4.7, v1 = Y1 - 1.9; F.box(0, L, -.1, .35, g + 4.1, v0, C, { s: 1 }); for (let i = 0; i < n; i++) F.pan(w * i, w * (i + 1), v0, v1, .1, i % 2 ? V : V2);
  for (let i = 0; i <= n; i++) F.box(w * i - .05, w * i + .05, .05, .24, v0, v1, K); F.box(0, L, .05, .22, (v0 + v1) / 2 - .06, (v0 + v1) / 2 + .06, K);
  // pieghe: creste e gole parallele, basse sul bordo a sbalzo, alte sul muro
  const T0 = -7.5, T1 = 3.6, A = [Y1 - 1.9, Y1 + .9], B = [Y1 - .75, Y1 - .1];
  for (let i = 0; i < n; i++) for (const [k, s, e] of [[0, w * i, w * (i + .5)], [1, w * (i + .5), w * (i + 1)]]) {
    const a = k ? 1 : 0, d = 1 - a; S.quad(F.P(s, 0, A[a]), F.P(e, 0, A[d]), F.P(e, T1, B[d]), F.P(s, T1, B[a]), k ? C : C2); S.quad(F.P(s, 0, A[a]), F.P(e, 0, A[d]), F.P(e, T0, Y1 + (d ? .75 : .06)), F.P(s, T0, Y1 + (a ? .75 : .06)), k ? C : C2);
  }
  // pilastri che si torcono: larghi di fianco alla base, di fronte in cima
  for (let i = 1; i < n; i += 4) {
    const s = w * (i + .5), q = (r, t, y) => [F.P(s - r, .75 - t, y), F.P(s + r, .75 - t, y), F.P(s + r, .75 + t, y), F.P(s - r, .75 + t, y)], a = q(.24, .6, g - .3), c = q(.75, .3, Y1 - 1.5); for (let k = 0; k < 4; k++) S.quad(a[k], a[(k + 1) % 4], c[(k + 1) % 4], c[k], C);
    S.coll.push({ c: [F.P(s, .75, 0)[0], F.P(s, .75, 0)[2], .5] });
  }
  for (const q of [0, 1, 2, 3, 7, 8]) { const H = lato(S, b, q); if (H.L > 2) H.box(0, H.L, 0, .3, Y1 - 1.1, Y1 + .72, C, { s: 1 }); }
}

// ------------------------------------------------------------------ Palazzo di Giustizia: grande vetrata inclinata con volumi che ne escono
function giustizia(b, S) {
  const { lin } = S, C = lin(0xd6d0c4), C2 = lin(0xb9b2a5), V = lin(0x3a4a50), V2 = lin(0x4a5c62), K = lin(0x868a8a);
  const F = asse(S, [-2860.08, 3461.05], [-2839.83, 3514.29], [-2885, 3500]), L = F.L, ya = b.y1 + 1.2, yb = 37.6, ta = -2, tb = -15.7, n = 6, m = 4, P = (s, r, h = 0) => F.P(s, ta + (tb - ta) * r + h * .85, ya + (yb - ya) * r + h * .53);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (let k = 0; k < 2; k++) S.quad(P(L * (i + k / 2) / n, j / m), P(L * (i + (k + 1) / 2) / n, j / m), P(L * (i + (k + 1) / 2) / n, (j + 1) / m), P(L * (i + k / 2) / n, (j + 1) / m), (i + j + k) % 2 ? V : V2);
  const costa = (s, r, h, c) => { S.quad(P(s - r, 0, h), P(s + r, 0, h), P(s + r, 1, h), P(s - r, 1, h), c); for (const q of [-r, r]) S.quad(P(s + q, 0, 0), P(s + q, 0, h), P(s + q, 1, h), P(s + q, 1, 0), c); };
  for (let i = 0; i <= n; i++) { costa(L * i / n, .4, .55, C2); if (i < n) costa(L * (i + .5) / n, .12, .25, K); } for (let j = 1; j < m; j++) { const r = j / m; S.quad(P(0, r - .006, .22), P(L, r - .006, .22), P(L, r + .006, .22), P(0, r + .006, .22), K); }
  F.box(0, L, -2.1, .25, b.y1 - .9, b.y1 + 1.3, C, { s: 1, d: 1 });
  for (const s of [0, L]) S.tri(F.P(s, ta, b.y1), F.P(s, tb - .1, b.y1), F.P(s, tb - .1, yb), C);
  for (const [i, w, r0, r1, sp] of [[1, 1, .22, .62, 3.4], [3, .5, .1, .4, 2.6], [4, 1, .45, .85, 4.2]]) { const s0 = L * i / n, s1 = L * (i + w) / n, y0 = ya + (yb - ya) * r0, y1 = ya + (yb - ya) * r1, t1 = ta + (tb - ta) * r0 + sp * .6; F.box(s0, s1, tb, t1, y0, y1, C, { s: 1 }); F.pan(s0 + .8, s1 - .8, y0 + (y1 - y0) * .45, y1 - 1, t1 + .04, V); }
}

// ------------------------------------------------------------------ portici Liberty di via Paleocapa
// fregio di fantasia sotto il cornicione: ventagli di coda di pavone alternati a girasoli
function fregio(F, S, y, h, n, t) {
  const V = S.lin(0x2c7d6c), B = S.lin(0x2f5d9c), O = S.lin(0xd9a63a), N = S.lin(0x5a3a1c), A = S.lin(0xe9dfc6), VE = S.lin(0x4f7f3f); F.box(0, F.L, 0, t, y, y + h, A);
  const pa = F.L / n; for (let i = 0; i < n; i++) {
    const s = pa * (i + .5), r = Math.min(h * .82, pa * .34), y0 = y + h * .08, q = (k, R) => { const a = Math.PI * k / 6; return [s + Math.cos(a) * R, y0 + Math.sin(a) * R]; };
    for (let k = 0; k < 6; k++) { F.poli([[s, y0], q(k, r), q(k + 1, r)], t + .02, k % 2 ? V : B); const e = q(k + .5, r * .78), d = r * .1; F.poli([[e[0] - d, e[1]], [e[0], e[1] - d], [e[0] + d, e[1]], [e[0], e[1] + d]], t + .035, O); }
    F.poli([[s - r * .13, y0], [s + r * .13, y0], [s + r * .07, y0 + r * .55], [s - r * .05, y0 + r * .6]], t + .05, B);
    const g = pa * i, R = h * .26, yc = y + h * .6; if (i) { F.poli(Array.from({ length: 8 }, (_, k) => [g + Math.cos(k * Math.PI / 4) * R, yc + Math.sin(k * Math.PI / 4) * R]), t + .02, O); F.poli(Array.from({ length: 6 }, (_, k) => [g + Math.cos(k * Math.PI / 3) * R * .45, yc + Math.sin(k * Math.PI / 3) * R * .45]), t + .035, N); F.box(g - .03, g + .03, t - .02, t + .02, y + h * .04, yc - R, VE); }
  }
}
// facciata sopra il portico: moduli divisi da lesene, balconate di pietra, cornicione con mensole
function liberty(F, S, b, o) {
  const { lin } = S, C = lin(o.c || 0xe6dcc6), C2 = scuro(C, .82), L = F.L, nb = Math.max(1, Math.round(L / 3.3)), pa = L / nb, y0 = b.y0, Y1 = b.y1, f = b.fh, ge = b.pz ? b.pz[1] : y0, pi = Math.round((Y1 - ge) / f), k0 = Math.ceil((y0 - ge) / f + .2), y = (k) => ge + k * f;
  const m = o.m || 4; for (let i = 0; i <= nb; i += m) { const s = Math.max(.3, Math.min(L - .3, i * pa)); F.box(s - .3, s + .3, 0, .2, y0 + .1, Y1 - .4, C); F.box(s - .42, s + .42, 0, .34, Y1 - 1.7, Y1 - .5, C2, { s: 1 }); }
  F.box(0, L, 0, .22, y0 + .05, y0 + .4, C, { s: 1 });
  for (const [k, da, a] of o.bal || []) if (k >= k0 && k < pi) for (let i = 0; i + m <= nb + .01; i += m) { const s0 = (i + da) * pa + .15, s1 = (i + a) * pa - .15, yy = y(k) - .02; F.box(s0, s1, 0, 1.0, yy - .22, yy, C, { s: 1 }); for (let s = s0 + .3; s < s1; s += pa) F.box(s - .1, s + .1, 0, .7, yy - .75, yy - .22, C2, { s: 1 }); F.balau(s0, s1, .9, yy, 1.0, C, .3); for (const s of [s0 + .06, s1 - .06]) F.box(s - .08, s + .08, 0, .98, yy, yy + 1.0, C); }
  if (o.fregio) fregio(F, S, Y1 - .42, 1.25, nb, .16); const yc = o.fregio ? Y1 + .83 : Y1 + .1; F.corn(0, L, -.6, 1.0, yc, yc + .62, C); for (let i = 0; i < nb * 2; i++) { const s = pa * (i + .5) / 2; F.box(s - .09, s + .09, .1, .75, yc - .32, yc, C2, { s: 1 }); }
}

// ------------------------------------------------------------------ piazza Mameli: monumento ai Caduti (sagoma generica con la campana)
function mameli(S, x, z) {
  const { lin } = S, P = lin(0xd9d3c6), P2 = lin(0xbdb6a8), B = lin(0x4a4a3c), B2 = lin(0x5d5b47), BZ = lin(0x7a6a3a), a = -15.5 * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], g = Math.max(S.ground(x, z), S.ground(x - 3, z), S.ground(x + 3, z));
  const F = asse(S, [x - u[0] * 5, z - u[1] * 5], [x + u[0] * 5, z + u[1] * 5], [x + u[1] * 9, z - u[0] * 9]), m = 5, Y = (h) => g + h;
  F.box(0, 10, -4, 4, g - .5, Y(.2), P2, { d: 1 }); F.box(.7, 9.3, -3.3, 3.3, Y(.2), Y(.45), P2, { d: 1 }); F.box(1.8, 8.2, -2.4, 2.4, Y(.45), Y(2.6), P, { d: 1 }); F.box(1.6, 8.4, -2.6, 2.6, Y(2.6), Y(2.95), P, { d: 1, s: 1 }); for (const t of [2.42]) F.pan(3, 7, Y(1), Y(2.1), t, P2);
  // quattro figure ai lati reggono la trave con la campana
  for (const [s, t, h, br] of [[2.7, -1.3, 3.1, 1], [2.7, 1.3, 3.2, 1], [7.3, -1.3, 3.1, -1], [7.3, 1.3, 3.2, -1], [3.9, 1.7, 2.4, 1], [6.2, 1.8, 2.3, -1], [4.8, -1.7, 2.4, 1]]) F.statua(s, t, Y(2.95), h, (s + t) % 2 > 1 ? B : B2, br);
  for (const s of [3, 7]) F.box(s - .18, s + .18, -.2, .2, Y(2.95), Y(6.9), B, { d: 1 }); F.box(2.5, 7.5, -.25, .25, Y(6.9), Y(7.3), B, { d: 1, s: 1 });
  const c = F.P(m, 0, 0); tornio(S, c[0], c[2], [[1.05, Y(4.6)], [.92, Y(4.9)], [.7, Y(5.8)], [.55, Y(6.3)], [.2, Y(6.55)], [.15, Y(6.9)]], 10, BZ); F.statua(m, 0, Y(7.3), 2.3, B2, 1);
  const q = [F.P(1.8, -2.4, 0), F.P(8.2, -2.4, 0), F.P(8.2, 2.4, 0), F.P(1.8, 2.4, 0)], r = q.flatMap((p) => [p[0], p[2]]), X = q.map((p) => p[0]), Z = q.map((p) => p[2]);
  S.coll.push({ r, bb: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], y0: g - 1, y1: Y(3), yr: Y(3) });
}
// oggetti senza palazzo: il riquadro che contiene il punto li disegna
export const CENTRO_PUNTI = [{ x: -2700, z: 3234.5, fai: mameli }];

const chiesa = (extra) => ({ senza: 'tetto', fai(b, S) { tetto(b, S, 0x9a958b); if (extra) extra(b, S); } });
const portici = (q, o) => ({ fai(b, S) { liberty(lato(S, b, q), S, b, o); } });
export const CENTRO = {
  '229062_14236': chiesa((b, S) => { duomo(b, S); duomoFianchi(b, S); }), '229062_14232': chiesa(), '229062_14233': chiesa(), '229062_14234': chiesa(), '229062_14235': chiesa(),
  '229062_12322': { fai: duomoTamburo },
  '229062_14294': { senza: 'tetto', fai: duomoCampanile },
  '229062_12323': chiesa(),   // Cappella Sistina
  '229062_14281': { fai: teatro }, '229062_14281_p0': { senza: 'tutto' }, '229062_14281_p1': { senza: 'tutto' },
  '229062_14031': { fai: civico },
  '229062_14302': { fai: rovere },
  '229062_12351': { fai: brandale }, '229062_12351_q0': { fai: brandale }, '229062_12351_k0': { fai: brandale },
  '229062_12053': { fai: stazione },
  '229062_12296': { fai: giustizia },
  // via Paleocapa: il palazzo dei pavoni (sei moduli) e i dirimpettai
  '229062_14158_k0': portici(1, { m: 4, c: 0xe9e2cf, fregio: 1, bal: [[3, 0, 4], [4, 1, 3], [5, 0, 4], [6, 1, 3]] }),
  '229062_14169_k0': portici(1, { m: 5, c: 0xe6d6b4, bal: [[3, 1, 4], [5, 1, 4]] }),
  '229062_13218_k0': portici(0, { m: 4, c: 0xe8e2d4, bal: [[3, 0, 4], [5, 1, 3]] }),
  '229062_13231_k0': portici(0, { m: 5, c: 0xead9b8, bal: [[3, 1, 4], [6, 0, 5]] }),
};
