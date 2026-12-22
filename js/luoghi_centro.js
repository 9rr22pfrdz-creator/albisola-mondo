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
    // statua generica: veste a pieghe, spalle, testa, un braccio raccolto e uno scostato (br = da che parte, 0 = nessuno)
    statua(s, t, y, h, c, br = 1) {
      const N = 6, K = ([r, d, k]) => Array.from({ length: N }, (_, i) => { const a = (i + .5) / N * Math.PI * 2; return P(s + Math.cos(a) * r * h, t + Math.sin(a) * d * h, y + k * h); });
      const an = [[.17, .14, 0], [.14, .11, .3], [.115, .085, .58], [.155, .095, .74], [.15, .085, .8], [.05, .05, .84], [.065, .07, .9], [.055, .06, .97], [.02, .02, 1]].map(K);
      for (let i = 0; i + 1 < an.length; i++) for (let k = 0; k < N; k++) quad(an[i][k], an[i][(k + 1) % N], an[i + 1][(k + 1) % N], an[i + 1][k], k % 2 && i < 3 ? scuro(c, .9) : c);
      if (br) for (const [z, a, b] of [[br, [.13, .02, .78], [.17, .04, .6]], [br, [.17, .03, .62], [.03, .11, .66]], [-br, [.13, .02, .78], [.18, .02, .56]], [-br, [.18, .01, .58], [.16, .05, .42]]]) { const q = ([u, v, w], e, f) => P(s + (u * z + f) * h, t + (v + e) * h, y + w * h); const o = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((v) => v.map((k) => k * .036)); for (let k = 0; k < 4; k++) { const [e, f] = o[k], [e1, f1] = o[(k + 1) % 4]; quad(q(a, e, f), q(a, e1, f1), q(b, e1, f1), q(b, e, f), k % 2 ? c : scuro(c, .9)); } }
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
  const { lin } = S, M = lin(0xe9e5da), M2 = lin(0xd3cec1), G = lin(0xb9b9b0), V = lin(0x1d2126), PO = lin(0x4a2f1d), OR = lin(0xb08d4c), MU = lin(0xcdc6b7);
  const F = asse(S, [-2435.42, 3304.55], [-2420.4, 3332.55], [-2400, 3304]), L = F.L, g = S.ground(...[0, 2].map((i) => F.P(L / 2, 1.5, 0)[i])), Y = (h) => g + h;
  const c0 = 10.05, c1 = 21.75, m = (c0 + c1) / 2;   // campata centrale
  F.box(-.2, L + .2, -.1, 2.2, g - .6, Y(.18), G); F.box(.4, L - .4, -.1, 1.75, Y(.18), Y(.36), G);   // due gradini
  // muri di facciata: lastre di marmo davanti a quelli generici
  F.box(0, c0, -1.2, .35, Y(0), Y(13.4), MU, { d: 1 }); F.box(c1, L, -1.2, .35, Y(0), Y(13.4), MU, { d: 1 }); F.box(c0, c1, -1.2, .75, Y(0), Y(21.4), MU, { d: 1 });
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
  F.pan(c0 + 2.6, c1 - 2.6, Y(10), Y(17.4), .8, M2);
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
// il lato q è libero (nessun altro corpo del riquadro subito fuori)?
function libero(S, b, q) {
  const l = S.lato(b, q), x = (l.a[0] + l.b[0]) / 2 + l.n[0] * .6, z = (l.a[1] + l.b[1]) / 2 + l.n[1] * .6;
  return !S.d.b.some((o) => { if (o === b || o.y1 < b.y0 + 5) return false; let d = false; const r = o.r, n = r.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) d = !d; return d; });
}
// navate minori: lesene, finestre a lunetta e cornicione sui lati liberi
function navata(b, S) {
  const V = S.lin(0x20262c), C = S.lin(0xe6dcc4), y = b.y0, h = b.y1 - y;
  for (let q = 0; q < b.r.length / 2; q++) { const F = lato(S, b, q); if (F.L < 4 || !libero(S, b, q)) continue; const n = Math.max(1, Math.round(F.L / 5.5)), w = F.L / n; for (let i = 0; i <= n; i++) F.box(Math.max(0, i * w - .35), Math.min(F.L, i * w + .35), 0, .18, y, b.y1 - .8, C); for (let i = 0; i < n; i++) F.arco((i + .5) * w, 2, y + h * .55, y + h * .8, .05, V, .22, C); F.corn(0, F.L, 0, .4, b.y1 - .8, b.y1 - .05, C); }
}
// fianchi della navata: finestroni ad arco sopra le navate minori e sui bracci del transetto
function duomoFianchi(b, S) {
  const V = S.lin(0x20262c), C = S.lin(0xd5cdbe), G = S.lin(0xa39a8b), y = b.y0;
  for (const [q, y0, y1, n, w] of [[0, 15.6, 19, 5, 1.7], [2, 15.6, 19, 5, 1.7], [7, 15.6, 19, 1, 1.7]]) { const F = lato(S, b, q); for (let i = 0; i < n; i++) F.arco(F.L * (i + .5) / n, w, y + y0, y + y1, .05, V, .22, C); F.corn(0, F.L, .02, .45, y + 19.9, y + 20.7, C); }
  // testata del transetto accanto al campanile: muro nudo, tre finestrelle strette in alto (quella di mezzo più alta)
  const F = lato(S, b, 21), m = F.L / 2; for (const d of [-1.7, 0, 1.7]) F.arco(m + d, .85, y + 16.6, y + (d ? 18.7 : 19.4), .05, V, .14, G, .08, 4); F.box(0, F.L, 0, .22, y + 20.2, y + 20.7, G, { s: 1 });
}
// cappelle basse fra campanile e transetto: gronda su mensoline e due finestre con l'inferriata
function duomoCappelle(b, S) {
  const V = S.lin(0x24282b), G = S.lin(0x9b9284), FE = S.lin(0x55483a), F = lato(S, b, 7), y = b.y0;
  F.box(0, F.L, 0, .4, b.y1 - .5, b.y1 - .15, G, { s: 1 }); for (let i = 0; i < 12; i++) { const s = F.L * (i + .5) / 12; F.box(s - .09, s + .09, 0, .3, b.y1 - .8, b.y1 - .5, G, { s: 1 }); }
  // frontino bianco d'un piano fra il campanile e il palazzo accanto: due archi, nessuna insegna
  const B = lato(S, b, 3), M = S.lin(0xe4ded0); B.box(0, B.L, 0, .3, y - .3, y + 4.6, M); B.box(-.05, B.L, 0, .45, y + 4.6, y + 4.85, M, { s: 1 }); for (const e of [.27, .73]) B.arco(B.L * e, 1.25, y + .35, y + 3.1, .31, V, .14, G, .05);
  for (const s of [1.7, 4.7]) { F.vano(s, 1.2, y + 5.2, y + 8.6, .02, V, G, 0, .14, .06); for (let k = 1; k < 5; k++) F.pan(s - .6 + k * .24 - .02, s - .6 + k * .24 + .02, y + 5.2, y + 8.6, .06, FE); for (let k = 1; k < 5; k++) F.pan(s - .6, s + .6, y + 5.2 + k * .68, y + 5.24 + k * .68, .065, FE); }
}
function duomoTamburo(b, S) {   // tamburo finestrato: finestre e lesene alternate, cornicione sotto la cupola
  const V = S.lin(0x20262c), C = S.lin(0xe9e0cb), n = b.r.length / 2;
  for (let q = 0; q < n; q++) { const F = lato(S, b, q); if (q % 2) F.arco(F.L / 2, 1.05, b.y1 - 7.2, b.y1 - 2.4, .05, V, .2, C, .14); else F.box(.25, F.L - .25, 0, .28, b.y0 + 20.6, b.y1 - 1.4, C); F.box(-.1, F.L + .1, 0, .55, b.y1 - 1.4, b.y1 - .5, C, { s: 1 }); F.box(-.1, F.L + .1, 0, .4, b.y1 - 8.9, b.y1 - 8.3, C); }
}
// campanile: torre liscia d'intonaco grigio-beige, specchio appena rientrato fra le lesene d'angolo, marcapiani sempre più fitti
// verso l'alto, finestre centinate una per piano, cella con le aperture ad arco ribassato e tetto quasi piatto
function duomoCampanile(b, S) {
  const { lin } = S, W = lin(0xb5ac9e), W2 = lin(0xa9a092), C = lin(0x958c7e), V = lin(0x23282d), FE = lin(0x55483a), T = lin(0x8a8478), n = b.r.length / 2, y = b.y0, H = b.y1 - y, Y = (k) => y + H * k; let cx = 0, cz = 0;
  const r = b.r, P = [0, 1, 2, 3].map((i) => (i < 3 ? [r[i * 2], r[i * 2 + 1]] : null)); P[3] = [P[0][0] + P[2][0] - P[1][0], P[0][1] + P[2][1] - P[1][1]];   // il quarto spigolo è smussato nei dati: si chiude il quadrato
  for (const p of P) { cx += p[0] / 4; cz += p[1] / 4; }
  for (let q = 0; q < 4; q++) {
    const A = P[q], B = P[(q + 1) % 4], F = asse(S, A, B, [(A[0] + B[0]) - cx, (A[1] + B[1]) - cz]), L = F.L, m = L / 2, l = 1.05;
    F.pan(-.1, L + .1, y - .5, b.y1, .1, W2); for (const [s0, s1] of [[-.2, l], [L - l, L + .2]]) F.box(s0, s1, 0, .2, y - .5, b.y1, W); F.box(-.3, L + .3, 0, .3, y - .5, Y(.035), W);
    for (const [k, h, t] of [[.5, .5, .42], [.645, .5, .42], [.752, .28, .34], [.8, .5, .42], [.872, .28, .34], [.982, .7, .62]]) F.box(-t, L + t, 0, t, Y(k), Y(k) + h, C, { s: 1 });
    for (let i = 0; i < 12; i++) { const s = L * (i + .5) / 12; F.box(s - .1, s + .1, .2, .48, Y(.982) - .25, Y(.982), C, { s: 1 }); }   // dentelli sotto la gronda
    const X = (w, k0, k1, g = .12) => F.arco(m, w, Y(k0), Y(k1), .12, V, g, C, .06, 5);
    F.vano(m, 1.35, Y(.11), Y(.18), .11, V, C, 0, .12, .05); for (let k = 1; k < 5; k++) F.pan(m - .675 + k * .27 - .02, m - .675 + k * .27 + .02, Y(.11), Y(.18), .16, FE);
    X(1.1, .325, .39); X(1.1, .545, .6); X(1.9, .685, .742, .16); X(1.5, .825, .862);
    // cella: arco ribassato largo, col buio della cella dentro e il parapetto davanti
    const a = [[m - 1.35, Y(.905)]]; for (let i = 0; i <= 6; i++) { const e = -1 + i / 3; a.push([m + e * 1.35, Y(.945) + (1 - e * e) * .75]); } a.push([m + 1.35, Y(.905)]); F.poli(a, .13, V); F.box(m - 1.5, m + 1.5, .1, .3, Y(.9), Y(.905), C);
    S.tri(F.P(-.62, .62, b.y1), F.P(L + .62, .62, b.y1), [cx, b.y1 + 1.1, cz], T);
  }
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
  F.corn(0, L, -.1, .95, top - .1, top + .62, M); F.front(-.4, L + .4, top + .55, 3.3, -.3, 1.2, O, M, .5);
  // rilievo del timpano: tre figure abbozzate attorno a uno scudo
  F.poli(Array.from({ length: 8 }, (_, k) => [L / 2 + Math.cos(k * Math.PI / 4) * .75, top + 1.95 + Math.sin(k * Math.PI / 4) * .85]), .95, M);
  for (const [ds, h] of [[-1.7, 1.7], [1.7, 1.7], [-3.4, 1.15], [3.4, 1.15]]) F.statua(L / 2 + ds, .87, top + .62, h, M2, 0);
  // cancellata bassa fra le colonne: il portico è chiuso quando non c'è spettacolo
  for (let i = 0; i < n; i++) { const s0 = sc(i) + (i ? .7 : w / 2), s1 = sc(i + 1) - (i < n - 1 ? .7 : w / 2); for (const y of [.62, 1.62]) F.box(s0, s1, -.28, -.22, Y(y), Y(y + .06), V, { d: 1, s: 1 }); const k = Math.round((s1 - s0) / .16); for (let j = 1; j < k; j++) { const s = s0 + (s1 - s0) * j / k; F.pan(s - .015, s + .015, Y(.5), Y(1.75), -.25, V); } }
}

// ------------------------------------------------------------------ Palazzo Civico (anni Trenta)
function civico(b, S) {
  const { lin } = S, M = lin(0xe6dfcf), M2 = lin(0xcfc6b2), V = lin(0x242b30), B = lin(0x5d4a34), G = lin(0xa8a294), MU = lin(0xc9c0ae);
  const F = asse(S, [-2556.72, 3301.39], [-2538.77, 3295.84], [-2553, 3275]), L = F.L, g = S.ground(F.P(L / 2, 1.5, 0)[0], F.P(L / 2, 1.5, 0)[2]), Y = (h) => g + h, top = b.y1 + .75, H = top - g, n = 5, w = 1.0, pa = (L - 1.6) / n, sc = (i) => .8 + pa * i;
  F.box(-.3, L + .3, -3.9, .3, g - .5, top + .05, MU); F.box(-.3, L + .3, .3, 2.6, g - .5, Y(.17), G); F.box(.2, L - .2, .3, 2.2, Y(.17), Y(.34), G); F.box(.6, L - .6, .3, 1.8, Y(.34), Y(.5), G);
  for (let i = 0; i < n; i++) { const s = sc(i + .5); F.vano(s, 1.9, Y(.5), Y(3.9), .3, i % 4 ? B : V, M2, 0, .18, .08); F.vano(s, 1.7, Y(5.6), Y(8.4), .3, V, M2, 0, .15, .08); F.vano(s, 1.7, Y(9.3), Y(11.4), .3, V, M2, 0, .15, .08); for (const [a, d] of [[5.6, 8.4], [9.3, 11.4]]) { F.box(s - .04, s + .04, .3, .38, Y(a), Y(d), M2); F.pan(s - .85, s + .85, Y(a) + (d - a) * .62, Y(a) + (d - a) * .62 + .07, .37, M2); } }
  F.box(-.3, L + .3, .3, 1.45, Y(4.5), Y(4.95), M, { s: 1 }); F.balau(.3, L - .3, 1.3, Y(4.95), .95, M, .5);
  for (let i = 0; i <= n; i++) F.box(sc(i) - w / 2, sc(i) + w / 2, .3, .95, Y(.5), Y(12.3), M);
  F.box(-.35, L + .35, .3, 1.1, Y(12.3), top - .5, M, { s: 1 }); for (let i = 0; i < n; i++) F.pan(sc(i + .06), sc(i + .94), Y(12.7), top - 1, 1.13, M2); F.box(-.7, L + .7, -3.9, 1.5, top - .5, top + .1, M, { s: 1 });
  // risvolti arretrati ai lati, in marmo dal primo piano in su: il piano terra resta quello dei dati, con le sue porte
  const p1 = b.y0 + (b.fh || 3) + .5;   // sopra le insegne
  for (const q of [1, 5]) { const K = lato(S, b, q); if (K.L < 4) continue; K.box(0, K.L, 0, .18, p1, top + .02, MU); const m = Math.round(K.L / 3); for (let i = 0; i < m; i++) for (const [a, d] of [[5.6, 8.4], [9.3, 11.4]]) K.vano(K.L * (i + .5) / m, 1.35, Y(a), Y(d), .18, V, M2, 0, .15, .07); K.corn(0, K.L, .15, .4, top - .5, top + .05, M); }
}

// ------------------------------------------------------------------ via Pia: Palazzo Della Rovere e portali d'ardesia
// nove campate su quattro tratti di muro: due ordini di lesene di marmo su specchi d'ardesia, il terzo soltanto dipinto (mai finito)
function rovere(b, S) {
  if (S.t.rovere) return; S.t.rovere = 1;
  const { lin } = S, M = lin(0xe9e5da), M2 = lin(0xcfc8b8), AR = lin(0x5c5f60), I = lin(0xc6baa6), DP = lin(0xaea18c), V = lin(0x20262b), Y1 = b.y1;
  const R = [[-2345.75, 3288.47], [-2342.95, 3295.16], [-2339.13, 3304.59], [-2336.74, 3310.36], [-2332.6, 3317.81]], NB = [2, 3, 2, 2]; let g = 1e9; for (const r of R) g = Math.min(g, S.ground(...r)); const y0 = g + .3, H = Y1 - .9 - y0, O = [[0, .335], [.335, .68], [.68, 1]].map((o) => o.map((k) => y0 + H * k));
  for (let k = 0; k < 4; k++) {
    const F = asse(S, R[k], R[k + 1], [-2320, 3296]), L = F.L, n = NB[k], w = L / n, vuoto = k === 1;   // il secondo tratto sta sopra l'androne: a terra resta il passaggio
    for (let o = 0; o < 3; o++) {
      const [ya, yb] = O[o], h = yb - ya, yt = yb - 1.15, basso = vuoto && !o, c = o < 2 ? M : DP; if (basso) { F.box(0, L, 0, .16, yt, yb, M, { s: 1 }); continue; }
      F.pan(0, L, vuoto && o === 1 ? Math.max(ya, b.y0) : ya, yb, .04, I);
      for (let i = 0; i < n; i++) {
        const s = w * (i + .5);
        if (o < 2) { for (const q of [-1, 1]) F.pan(s + q * (w * .5 - .62) - .22, s + q * (w * .5 - .62) + .22, ya + 1.1, yt - .35, .06, AR); F.pan(s - .8, s + .8, yt - .95, yt - .35, .06, AR); }
        if (!o) { F.vano(s, 1.3, ya + 1.9, ya + 4.4, .05, V, M2, 'a', .18, .1); F.vano(s, .9, yt - 2, yt - 1.2, .05, V, M2, 0, .14, .08); for (let j = 1; j < 5; j++) F.pan(s - .65 + j * .26 - .02, s - .65 + j * .26 + .02, ya + 1.9, ya + 4.4, .1, AR); }
        else { const e = ya + 1.6; F.vano(s, 1.35, e, e + 2.9, .05, V, o < 2 ? M : M2, o < 2 ? 't' : 'a', .18, .1); F.box(s - .05, s + .05, .05, .13, e, e + 2.9, M2); F.box(s - .67, s + .67, .05, .13, e + 1.85, e + 1.97, M2); if (o < 2) F.box(s - 1, s + 1, .04, .2, e - .22, e, M, { s: 1 }); if (yt - e > 5) F.vano(s, .9, yt - 1.55, yt - .9, .05, V, M2, 0, .12, .06); }
      }
      for (let i = 0; i <= n; i++) { const s = w * i, e = i && i < n ? .34 : .3, t = o < 2 ? .2 : .06; F.box(Math.max(-.02, s - e), Math.min(L + .02, s + e), 0, t, ya + .9, yt - .5, c); F.box(Math.max(-.02, s - e - .1), Math.min(L + .02, s + e + .1), 0, t + .08, yt - .5, yt, c, { s: 1 }); F.box(Math.max(-.02, s - e - .08), Math.min(L + .02, s + e + .08), 0, t + .06, ya, ya + .9, c); }
      F.box(0, L, 0, .16, yt, yb - .4, o < 2 ? M : I, { s: 1 }); F.pan(0, L, yt + .2, yb - .55, .18, o < 2 ? AR : DP); F.box(0, L, 0, o < 2 ? .34 : .2, yb - .4, yb, c, { s: 1 });
    }
    F.box(0, L, 0, .55, Y1 - .9, Y1 - .45, M2, { s: 1 }); F.box(0, L, 0, .75, Y1 - .45, Y1 + .1, M, { s: 1 }); F.box(0, L, 0, .22, g - .6, y0 + .02, AR);
  }
}
// portali dei palazzi di via Pia, ai numeri civici veri: il lato di palazzo più vicino al punto
const PORTALI = [[-2432.6, 3177.1], [-2439.1, 3176.6], [-2409.8, 3195.4], [-2404.7, 3203.8], [-2398.5, 3204.8], [-2398.3, 3209.1], [-2392.6, 3209.7], [-2392.6, 3213.9], [-2380, 3220.2], [-2368.5, 3252.4], [-2352.9, 3255.3], [-2329.6, 3314.2], [-2352.2, 3270.1], [-2325.3, 3322], [-2321.4, 3329.3], [-2347.6, 3283.9], [-2315.3, 3338.7], [-2309.6, 3355.2], [-2330, 3322.4]];
function portaleQui(S, x, z) {
  const fatti = S.t.portali || (S.t.portali = {}); if (fatti[x + z * 1e4]) return; fatti[x + z * 1e4] = 1;
  let m = 1.2, t = null; const g = S.ground(x, z);
  for (const b of S.d.b) { if (b.pz || b.y0 > g + 1.5) continue; const r = b.r, n = r.length; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], L = Math.hypot(dx, dz); if (L < 2.6) continue; const s = Math.max(1.3, Math.min(L - 1.3, ((x - r[i]) * dx + (z - r[i + 1]) * dz) / L)), d = Math.hypot(r[i] + dx * s / L - x, r[i + 1] + dz * s / L - z); if (d < m) { m = d; t = [b, i / 2, s]; } } }
  if (!t) return;
  // il portale si scosta (fino a 3 m) dalle insegne, dalle tende e dalle porte dei negozi veri; se non ci sta non si mette.
  // Le voci inventate che ci finiscono sotto spariscono
  const rr = t[0].r, L = Math.hypot(rr[(t[1] * 2 + 2) % rr.length] - rr[t[1] * 2], rr[(t[1] * 2 + 3) % rr.length] - rr[t[1] * 2 + 1]);
  const E = (S.t.shopEdges || []).find((e) => Math.abs(e.G.xa - rr[t[1] * 2]) + Math.abs(e.G.za - rr[t[1] * 2 + 1]) < .05 && Math.abs(e.G.L - L) < .1);
  if (E) {
    const largo = (it) => it.t === 'flag' ? [it.s - .1, it.s + .1] : [it.s0 ?? it.s - (it.maxW || .9) / 2, it.s1 ?? it.s + (it.maxW || .9) / 2];
    const tocca = (it, s) => { const [a, c] = largo(it); return c > s - 1.12 && a < s + 1.12; };
    let ok = null; for (let k = 0; k <= 12 && ok === null; k++) for (const v of k ? [-1, 1] : [1]) { const s = t[2] + v * k * .25; if (s < 1.3 || s > L - 1.3) continue; if (E.porte.some((c) => Math.abs(c - s) < 1.9) || E.plan.items.some((it) => it.vero && tocca(it, s))) continue; ok = s; break; }
    if (ok === null) return;
    t[2] = ok; E.plan.items = E.plan.items.filter((it) => !tocca(it, ok));
  }
  { const F = lato(S, t[0], t[1]), p = F.P(t[2], .6, 0); portale(F, S, t[2], S.ground(p[0], p[2]) + .02, 1.5, 2.7 + (Math.round(x * 3 + z) % 3 + 3) % 3 * .2); }
}
// portale: stipiti e architrave scolpito, porta di legno a quadroni
function portale(F, S, s, y, w = 1.5, h = 3, arco = 0) {
  const A = S.lin(0x34383b), A2 = S.lin(0x4a4f52), PO = S.lin(0x4b301c), P2 = S.lin(0x643f24);
  F.pan(s - w / 2, s + w / 2, y, y + h, .1, PO); for (const q of [-1, 1]) for (const [a, d] of [[.08, .3], [.36, .64], [.7, .94]]) F.pan(s + q * w * .25 - w * .18, s + q * w * .25 + w * .18, y + h * a, y + h * d, .125, P2);
  for (const q of [-1, 1]) { F.box(s + q * (w / 2 + .15) - .15, s + q * (w / 2 + .15) + .15, -.05, .2, y, y + h, A); F.box(s + q * (w / 2 + .15) - .19, s + q * (w / 2 + .15) + .19, -.05, .24, y, y + .45, A2); }
  F.box(s - w / 2 - .34, s + w / 2 + .34, -.05, .24, y + h, y + h + .62, A, { s: 1 }); F.pan(s - w / 2 + .1, s + w / 2 - .1, y + h + .12, y + h + .5, .265, A2); F.pan(s - .22, s + .22, y + h + .08, y + h + .54, .28, S.lin(0x6a6f70)); F.box(s - w / 2 - .5, s + w / 2 + .5, -.05, .36, y + h + .62, y + h + .78, A2, { s: 1 });
}

// facciata a bugnato dipinto (via Pia 5): riquadri a finto rilievo nei maschi fra le aperture, fasce e strisce rosse alle finestre
function dipinta(b, S, q = 2) {
  const { lin } = S, O = lin(0x8d6f54), L1 = lin(0xd9bd9b), R = lin(0x9a4f41), F = lato(S, b, q), L = F.L, f = b.fh, n = Math.max(1, Math.round(L / 3.3)), w = L / n, y = Math.max(b.y0, Math.min(S.ground(...F.P(0, .4, 0).filter((_, i) => i !== 1)), S.ground(...F.P(L, .4, 0).filter((_, i) => i !== 1)))), t = .035;   // piani contati dal suolo, come le finestre
  const bugna = (s0, s1, y0, y1) => { const e = .07; F.pan(s0, s1, y0, y0 + e * 1.6, t, O); F.pan(s1 - e, s1, y0, y1, t, O); F.pan(s0, s1 - e, y1 - e * .6, y1, t, L1); F.pan(s0, s0 + e * .6, y0 + e * 1.6, y1, t, L1); };
  for (let i = 0; i <= n; i++) { const s0 = Math.max(.08, w * i - .72), s1 = Math.min(L - .08, w * i + .72); for (let k = 0; k < 3; k++) if (i > 0 || s1 > 2.4) { const o = k % 2 ? .72 : 0; if (o) { bugna(s0, (s0 + s1) / 2 - .04, y + .75 + k * .78, y + 1.45 + k * .78); bugna((s0 + s1) / 2 + .04, s1, y + .75 + k * .78, y + 1.45 + k * .78); } else bugna(s0, s1, y + .75 + k * .78, y + 1.45 + k * .78); } }
  for (const [h, d, c] of [[f + .06, .1, O], [f + .2, .05, L1], [f + .34, .06, O]]) F.pan(0, L, y + h, y + h + d, t, c);
  const m = Math.round((b.y1 - y) / f); for (let i = 0; i < n; i++) for (let k = 1; k < m; k++) for (const e of [-1, 1]) { const s = w * (i + .5) + e * 1.38; F.pan(s - .06, s + .06, y + k * f + .68, y + (k + 1) * f - .12, t, R); F.pan(s + .12 * e - .02, s + .12 * e + .02, y + k * f + .68, y + (k + 1) * f - .12, t, O); }
}

// ------------------------------------------------------------------ torre del Brandale: fusto liscio, orologi, cella a pilastrini, tetto basso
function brandale(b, S) {
  if (S.t.brandale) return; S.t.brandale = 1;
  const { lin } = S, R = lin(0xb7a294), R2 = lin(0xa18c7e), P = lin(0xcfc1b2), V = lin(0x17191b), W = lin(0xe9e6de), TG = lin(0xb39a72), BZ = lin(0x5b5f45), A = [[-2309.08, 3361.15], [-2315.3, 3366.26], [-2309.72, 3373.15], [-2303.41, 3367.93]], cx = -2309.4, cz = 3367.1, Y1 = b.y1, y0 = b.y0;
  for (let i = 0; i < 4; i++) {
    const a = A[i], c = A[(i + 1) % 4], F = asse(S, a, c, [a[0] + c[0] - cx, a[1] + c[1] - cz]), L = F.L, yc = Y1 - 3.9;
    F.pan(-.05, L + .05, y0 + 9, yc, .05, R); for (const h of [28, 34, 39]) F.vano(L / 2 + (i % 2 ? 1 : -1), .5, y0 + h, y0 + h + 1.1, .05, V, R2, 0, .1, .04);
    F.box(-.18, L + .18, 0, .18, yc - .3, yc, P, { s: 1 });
    // cella: buio dietro, pilastrini davanti, campana appena visibile
    F.pan(0, L, yc, Y1, .04, V); F.poli([[L / 2 - .8, yc + .7], [L / 2 + .8, yc + .7], [L / 2 + .45, yc + 2.3], [L / 2 - .45, yc + 2.3]], .08, BZ);
    for (let k = 0; k <= 5; k++) { const s = k * L / 5; F.box(Math.max(-.05, s - .3), Math.min(L + .05, s + .3), 0, .2, yc, Y1 - .5, R); } F.box(-.05, L + .05, 0, .16, yc, yc + .75, R); F.box(-.2, L + .2, 0, .28, Y1 - .7, Y1 + .1, P, { s: 1 });
    // quadrante dell'orologio
    const oy = yc - 2.6, r = 1.5, q = (e, n) => Array.from({ length: n }, (_, k) => [L / 2 + Math.cos(k / n * 2 * Math.PI) * e, oy + Math.sin(k / n * 2 * Math.PI) * e]); F.poli(q(r + .14, 16), .1, R2); F.poli(q(r, 16), .13, W);
    for (let k = 0; k < 12; k++) { const h = k * Math.PI / 6, u = [Math.cos(h), Math.sin(h)], e = r * .72, f = r * .92, w = k % 3 ? .035 : .07; F.poli([[L / 2 + u[0] * e - u[1] * w, oy + u[1] * e + u[0] * w], [L / 2 + u[0] * f - u[1] * w, oy + u[1] * f + u[0] * w], [L / 2 + u[0] * f + u[1] * w, oy + u[1] * f - u[0] * w], [L / 2 + u[0] * e + u[1] * w, oy + u[1] * e - u[0] * w]], .15, V); }
    for (const [h, l, w] of [[2.5, .8, .08], [1.2, 1.15, .05]]) { const u = [Math.cos(h), Math.sin(h)]; F.poli([[L / 2 - u[1] * w, oy + u[0] * w], [L / 2 + u[1] * w, oy - u[0] * w], [L / 2 + u[0] * l, oy + u[1] * l]], .17, V); }
    // falda del tetto con gronda
    const T = [cx, Y1 + 4, cz], e0 = F.P(-.75, .75, Y1), e1 = F.P(L + .75, .75, Y1); S.tri(e0, e1, T, i % 2 ? TG : scuro(TG, .92)); S.quad(F.P(0, 0, Y1), F.P(L, 0, Y1), e1, e0, R2);
  }
  S.post(cx, cz, .06, Y1 + 3.8, Y1 + 6, V);
}
// torri medievali vicine: fusto intero di mattoni o di pietra, buche pontaie, tetto a padiglione o cima piatta (niente merli)
const torreAntica = (hex, falde) => ({ senza: 'tutto', fai(b, S) {
  const { lin } = S, c = lin(hex), c1 = scuro(c, .86), V = lin(0x1a1816), n = b.r.length / 2; let cx = 0, cz = 0, g = 1e9;
  for (let q = 0; q < n; q++) { cx += b.r[q * 2] / n; cz += b.r[q * 2 + 1] / n; g = Math.min(g, S.ground(b.r[q * 2], b.r[q * 2 + 1])); }
  const Y1 = b.y1, H = Y1 - g;
  for (let q = 0; q < n; q++) {
    const F = lato(S, b, q), L = F.L; for (let k = 0; k < 8; k++) F.pan(0, L, g - .5 + (H + .5) * k / 8, g - .5 + (H + .5) * (k + 1) / 8, 0, (k * 5 + q) % 3 ? c : scuro(c, .94));
    for (let k = 1; k < 5; k++) for (const e of [.22, .78]) F.pan(L * e - .1, L * e + .1, g + H * k / 5, g + H * k / 5 + .2, .02, V);
    F.vano(L / 2, .55, g + H * .62, g + H * .62 + 1.3, .02, V, c1, 0, .12, .05); F.vano(L / 2, .55, g + H * .86, g + H * .86 + 1.2, .02, V, c1, 0, .12, .05);
    if (falde) { F.box(-.1, L + .1, 0, .15, Y1 - .5, Y1, c1, { s: 1 }); S.tri(F.P(-.45, .45, Y1), F.P(L + .45, .45, Y1), [cx, Y1 + 1.5, cz], lin(0xa8886a)); S.quad(F.P(0, 0, Y1), F.P(L, 0, Y1), F.P(L + .45, .45, Y1), F.P(-.45, .45, Y1), c1); }
    else { F.box(0, L, -.6, 0, Y1 - .4, Y1 + (q % 2 ? .7 : .35), c1, { d: 1 }); S.tri(F.P(0, 0, Y1), F.P(L, 0, Y1), [cx, Y1, cz], c1); }
  }
} });
// Palazzo degli Anziani: muro quasi cieco con poche finestrelle
function anziani(b, S) {
  const V = S.lin(0x22282c), C = S.lin(0xd9c8b8); for (let q = 0; q < b.r.length / 2; q++) { const F = lato(S, b, q); if (F.L < 3 || !libero(S, b, q)) continue; const n = Math.max(1, Math.round(F.L / 5)); for (let i = 0; i < n; i++) for (const h of [9.5, 13.5, 17.5]) F.vano(F.L * (i + .5) / n, .9, b.y0 + h, b.y0 + h + 1.4, .02, V, C, 0, .12, .05); }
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

// ------------------------------------------------------------------ Palazzo di Giustizia: sei campate di vetro inclinate fra costole di cemento,
// a nord una rampa di cemento più alta con il cilindro e il fianco triangolare
function giustizia(b, S) {
  const { lin } = S, C = lin(0xd9cdb4), C2 = lin(0xb8ad98), C3 = lin(0x8d877b), V = lin(0x35444c), V2 = lin(0x46575f), K = lin(0x6a5a50);
  const F = asse(S, [-2860.08, 3461.05], [-2839.83, 3514.29], [-2885, 3500]), L = F.L, g = b.y0, ya = b.y1 + .3, yb = 37.6, ta = -1, tb = -15.7, n = 6, s0 = -6, pa = (L - s0) / n, dy = yb - ya, dt = tb - ta, l = Math.hypot(dy, dt), P = (s, r, h = 0) => F.P(s, ta + dt * r + h * dy / l, ya + dy * r - h * dt / l);
  const fascia = (sa, sb, r0, r1, h, c) => { S.quad(P(sa, r0, h), P(sb, r0, h), P(sb, r1, h), P(sa, r1, h), c); S.quad(P(sa, r0, 0), P(sb, r0, 0), P(sb, r0, h), P(sa, r0, h), scuro(c, .8)); S.quad(P(sa, r1, 0), P(sb, r1, 0), P(sb, r1, h), P(sa, r1, h), c); };
  const costa = (s, w, r0, r1, h, c) => { S.quad(P(s - w, r0, h), P(s + w, r0, h), P(s + w, r1, h), P(s - w, r1, h), c); for (const q of [-w, w]) S.quad(P(s + q, r0, -.8), P(s + q, r0, h), P(s + q, r1, h), P(s + q, r1, -.8), scuro(c, .85)); S.quad(P(s - w, r1, -.8), P(s + w, r1, -.8), P(s + w, r1, h), P(s - w, r1, h), c); };
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 4; k++) S.quad(P(s0 + pa * (i + k / 4), j / 6), P(s0 + pa * (i + (k + 1) / 4), j / 6), P(s0 + pa * (i + (k + 1) / 4), (j + 1) / 6), P(s0 + pa * (i + k / 4), (j + 1) / 6), (i + j + k) % 2 ? V : V2);
  for (let i = 0; i < n; i++) { for (let k = 1; k < 4; k++) fascia(s0 + pa * (i + k / 4) - .05, s0 + pa * (i + k / 4) + .05, 0, 1, .1, C3); for (let j = 1; j < 6; j++) if (j !== 3) fascia(s0 + pa * i, s0 + pa * (i + 1), j / 6 - .003, j / 6 + .003, .1, C3); }
  fascia(s0, L, .47, .53, .35, K); fascia(s0, L, .95, 1.03, .7, C); fascia(s0, L, -.03, .03, .8, C2); F.box(s0 - 1, L + 1, .1, 1.1, g + 6.5, g + 7.6, C2, { s: 1 });
  for (let i = 0; i <= n; i++) costa(s0 + pa * i, .42, -.5, 1.12, 1.05, C);
  // cassone sporgente fra le campate
  F.box(s0 + pa * 1.35, s0 + pa * 2.05, ta - 6, ta + .6, ya + dy * .16, ya + dy * .3, C3, { s: 1 });
  // rampa nord: piano di cemento fra due costole, più alta del resto; fianco triangolare
  const na = -21, nb = -13.5, R1 = 1.36; S.quad(P(na, -.5, .1), P(nb, -.5, .1), P(nb, R1 - .04, .1), P(na, R1 - .04, .1), C2); for (const s of [na, nb]) costa(s, .5, -.55, R1, 1.1, C);
  for (const s of [na, nb]) { const q = (r, t) => { const p = P(s, r, -.3); return [p[0] + F.n[0] * t, p[1], p[2] + F.n[1] * t]; }, top = q(R1 - .03, 0), y1 = top[1]; S.tri(q(-.5, 0), F.P(s, tb - 9, g), F.P(s, tb - 9, y1 - 14), C); S.tri(q(-.5, 0), F.P(s, tb - 9, y1 - 14), top, C); }
  S.quad(P(na, R1 - .03, -.3), P(nb, R1 - .03, -.3), F.P(nb, tb - 9, P(0, R1 - .03, -.3)[1] - 14), F.P(na, tb - 9, P(0, R1 - .03, -.3)[1] - 14), C2);
  // cilindro tagliato in cima, fra la rampa e la prima campata
  const c0 = F.P(-9.8, -9.5, 0), N = 14; for (let i = 0; i < N; i++) { const A = [i, i + 1].map((k) => { const h = k / N * 2 * Math.PI, d = [Math.cos(h), Math.sin(h)], e = d[0] * F.n[0] + d[1] * F.n[1]; return [c0[0] + d[0] * 3.6, c0[2] + d[1] * 3.6, 33.5 - e * 1.5]; }); S.quad([A[0][0], g, A[0][1]], [A[1][0], g, A[1][1]], [A[1][0], A[1][2], A[1][1]], [A[0][0], A[0][2], A[0][1]], i % 2 ? C : scuro(C, .95)); S.tri([A[0][0], A[0][2], A[0][1]], [A[1][0], A[1][2], A[1][1]], [c0[0], 33.4, c0[2]], C2); }
  for (const s of [s0, L]) S.tri(F.P(s, ta, b.y1), F.P(s, tb - .1, b.y1), F.P(s, tb - .1, yb), C);
}

// corpo basso di cemento davanti alla rampa: muri lisci, fascia di vetro sotto il tetto piano
function giustiziaBasso(b, S) {
  const C = S.lin(0xc9bfa9), C2 = S.lin(0xa89f8d), V = S.lin(0x2f3c43), n = b.r.length / 2, T = []; for (let q = 0; q < n; q++) { const F = lato(S, b, q); F.pan(0, F.L, b.y0 - 1, b.y1, 0, C); if (F.L > 2) F.pan(.6, F.L - .6, b.y1 - 2.2, b.y1 - 1.1, .03, V); F.box(-.2, F.L + .2, -.3, .5, b.y1 - .7, b.y1 + .4, C2, { s: 1, d: 1 }); T.push(F.P(0, 0, b.y1)); }
  for (let q = 1; q + 1 < n; q++) S.tri(T[0], T[q], T[q + 1], C2);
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
  for (const [k, da, a] of o.bal || []) if (k >= k0 && k < pi) for (let i = 0; i + m <= nb + .01; i += m) { const s0 = (i + da) * pa + .15, s1 = (i + a) * pa - .15, yy = y(k) - .02; F.box(s0, s1, 0, 1.0, yy - .22, yy, C, { s: 1 }); for (let s = s0 + .3; s < s1; s += pa) F.box(s - .1, s + .1, 0, .7, yy - .75, yy - .22, C2, { s: 1 }); F.balau(s0, s1, .9, yy, 1.0, C, .5); for (const s of [s0 + .06, s1 - .06]) F.box(s - .08, s + .08, 0, .98, yy, yy + 1.0, C); }
  if (o.fregio) fregio(F, S, Y1 - .42, 1.25, nb, .16); const yc = o.fregio ? Y1 + .83 : Y1 + .1; F.corn(0, L, -.6, 1.0, yc, yc + .62, C); for (let i = 0; i < nb * 2; i++) { const s = pa * (i + .5) / 2; F.box(s - .09, s + .09, .1, .75, yc - .32, yc, C2, { s: 1 }); }
}

// palazzo d'angolo sulla darsena: intonaco ocra, bugnato chiaro agli spigoli, balconate, mensole sotto la gronda; sullo spigolo
// tre bovindi uno sull'altro, altana ad archetti all'altezza dell'ultimo piano e cupolino verde
function torrettaLiberty(b, S) {
  if (S.t.torrettaLiberty) return; S.t.torrettaLiberty = 1;
  const { lin } = S, C = lin(0xe2cf9f), C2 = lin(0xc4ae80), B = lin(0xcdbb98), V = lin(0x2a3036), RO = lin(0x7c4436), VE = lin(0x7fc4ae), FE = lin(0x2b2724), x = -2252, z = 3108.4, Y1 = b.y1, R = 2.35, N = 8, f = b.fh, ya = Y1 - 4.4, y0 = ya - 3 * f, r = R * Math.cos(Math.PI / N);
  tornio(S, x, z, [[.35, y0 - 2.4], [.8, y0 - 1.5], [R - .35, y0 - .5], [R, y0]], N, C2);
  tornio(S, x, z, [[R, y0], [R, ya - .5], [R + .35, ya - .35], [R + .35, ya], [R - .5, ya + .02]], N, C, scuro(C, .95)); tornio(S, x, z, [[R - .5, ya], [R - .5, Y1 + .1]], N, lin(0x4a4338)); tornio(S, x, z, [[R - .5, Y1 + .1], [R + .1, Y1 + .1], [R + .1, Y1 + .6], [R + .4, Y1 + .75], [R + .4, Y1 + 1], [R - .1, Y1 + 1.05]], N, C, scuro(C, .95));
  tornio(S, x, z, [[R, Y1 + 1], [R - .1, Y1 + 2], [R * .72, Y1 + 3.1], [R * .36, Y1 + 3.75], [.16, Y1 + 4], [.1, Y1 + 5], [0, Y1 + 5.6]], N * 2, VE, scuro(VE, .92));
  for (let i = 0; i < N; i++) {
    const a = (i + 1) / N * 2 * Math.PI, d = [Math.cos(a), Math.sin(a)], w = R * Math.sin(Math.PI / N), F = asse(S, [x + d[0] * r - d[1] * w, z + d[1] * r + d[0] * w], [x + d[0] * r + d[1] * w, z + d[1] * r - d[0] * w], [x + d[0] * 9, z + d[1] * 9]), L = F.L;
    for (let k = 0; k < 3; k++) { const y = y0 + k * f; F.vano(L / 2, 1.25, y + .95, y + 2.75, .02, V, RO, 0, .1, .07); F.box(L / 2 - .045, L / 2 + .045, 0, .07, y + .95, y + 2.75, RO); F.pan(L / 2 - .62, L / 2 + .62, y + 2.1, y + 2.18, .075, RO); F.pan(.2, L - .2, y + .25, y + .75, .03, C2); F.box(-.05, L + .05, 0, .14, y - .12, y + .1, C2, { s: 1 }); }
    // altana: archetto aperto fra due colonnine
    const o = [], n = 6, h0 = ya + 1, h1 = Y1 + .1, ra = L / 2 - .14; for (let k = 0; k <= n; k++) { const q = Math.PI * (1 - k / n); o.push([L / 2 + Math.cos(q) * ra, h1 - 1.2 + Math.sin(q) * ra]); }
    for (let k = 0; k < n; k++) S.quad(F.P(o[k][0], 0, o[k][1]), F.P(o[k + 1][0], 0, o[k + 1][1]), F.P(o[k + 1][0], 0, h1), F.P(o[k][0], 0, h1), C); for (const [s0, s1] of [[0, .14], [L - .14, L]]) F.pan(s0, s1, h1 - 1.2, h1, 0, C);
    F.box(-.1, .1, -.1, .1, ya, h1 - 1.2, C2); F.pan(0, L, ya, ya + .25, 0, C); F.pan(0, L, ya + .72, ya + .9, 0, C); for (let k = 0; k < 5; k++) F.pan(L * (k + .5) / 5 - .07, L * (k + .5) / 5 + .07, ya + .25, ya + .72, 0, C); S.tri(F.P(0, 0, h1 - .02), F.P(L, 0, h1 - .02), [x, h1 - .02, z], C2);
  }
  // facciate libere del palazzo
  for (const o of S.d.b) if (o.id.startsWith('229062_14221') && !o.pz) for (let q = 0; q < o.r.length / 2; q++) {
    const F = lato(S, o, q), L = F.L, y = o.y0, T = o.y1; if (L < 5 || F.n[0] < -.75 || !libero(S, o, q)) continue; const nb = Math.max(1, Math.round(L / 3.3)), w = L / nb;
    for (const e of [0, L]) for (let k = 0; y + f + k * .8 < T - .8; k++) { const l = k % 2 ? .5 : .75; F.pan(e ? L - l : 0, e ? L : l, y + f + k * .8 + .04, y + f + k * .8 + .76, .05, B); }
    F.box(0, L, 0, .16, y + f * 1 - .15, y + f + .12, B, { s: 1 }); F.box(0, L, 0, .75, T - .3, T + .05, B, { s: 1 }); for (let k = 0; k < nb * 2; k++) { const s = w * (k + .5) / 2; F.box(s - .1, s + .1, 0, .6, T - .75, T - .3, C2, { s: 1 }); }
    if (nb > 2) for (const k of [3, 5]) { const c0 = w * Math.floor((nb - 2) / 2) + .3, c1 = c0 + 2 * w - .6, yy = y + k * f; if (yy + 2 > T) continue; F.box(c0, c1, 0, .95, yy - .16, yy, B, { s: 1 }); F.box(c0, c1, .9, .94, yy + .92, yy + .97, FE, { d: 1 }); const m = Math.round((c1 - c0) / .22); for (let j = 0; j <= m; j++) { const s = c0 + (c1 - c0) * j / m; F.pan(s - .012, s + .012, yy, yy + .95, .92, FE); } }
  }
}
const ocra = { c: 0xdcb988, g: 0xd9c9a4, s: 0x5a2f25, u: 0, rc: 0x8f8c84 };

// ------------------------------------------------------------------ piazza Mameli: monumento ai Caduti (sagoma generica con la campana)
// zoccolo scuro a gradoni su un piede chiaro; sopra, due file di figure generiche salgono dai lati e si chinano sulla campana
function mameli(S, x, z) {
  const { lin } = S, P = lin(0xc9c3b6), K = lin(0x86847b), K2 = lin(0x757369), B = lin(0x5a5d50), B2 = lin(0x6b6e5f), BZ = lin(0x85805f), a = -15.5 * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], g = Math.max(S.ground(x, z), S.ground(x - 3, z), S.ground(x + 3, z));
  const F = asse(S, [x - u[0] * 5, z - u[1] * 5], [x + u[0] * 5, z + u[1] * 5], [x + u[1] * 9, z - u[0] * 9]), m = 5, Y = (h) => g + h;
  F.box(0, 10, -4, 4, g - .5, Y(.2), P, { d: 1 }); F.box(.6, 9.4, -3.4, 3.4, Y(.2), Y(.42), P, { d: 1 });
  F.box(1.4, 8.6, -2.7, 2.7, Y(.42), Y(2), K, { d: 1 }); F.box(1.9, 8.1, -2.3, 2.3, Y(2), Y(2.5), K2, { d: 1 }); F.box(3.1, 6.9, -1.6, 1.6, Y(2.5), Y(3.5), K, { d: 1 }); F.box(3.5, 6.5, -1.3, 1.3, Y(3.5), Y(3.75), K2, { d: 1 });
  for (const [s, t, y, h, br] of [[2.5, -.9, 2.5, 2.7, 1], [2.45, .8, 2.5, 2.6, 1], [3.25, -.75, 3.45, 3, 1], [3.3, .75, 3.45, 3.1, 1], [7.5, -.8, 2.5, 2.6, -1], [7.55, .9, 2.5, 2.7, -1], [6.75, -.75, 3.45, 3.1, -1], [6.7, .75, 3.45, 3, -1], [4.3, 1.85, 2.5, 2.1, -1], [5.9, -1.9, 2.5, 2.1, 1]]) F.statua(s, t, Y(y), h, (s * 10 | 0) % 2 ? B : B2, br);
  // blocchi scabri ai piedi del gruppo e trave corta sulle spalle delle quattro figure alte
  for (const [s, t, w, h] of [[2.9, 0, .75, 1.5], [7.1, 0, .75, 1.5], [2.2, .1, .6, .7], [7.8, 0, .6, .8]]) F.estr([[s - w, Y(2.5)], [s + w, Y(2.5)], [s + w * .55, Y(2.5 + h)], [s - w * .4, Y(2.5 + h * .85)]], t - .7, t + .7, B, 1);
  for (const t of [-.75, .75]) F.box(3.1, 6.9, t - .14, t + .14, Y(6.1), Y(6.36), B2, { d: 1, s: 1 }); F.box(4.7, 5.3, -.9, .9, Y(6.3), Y(6.6), B, { d: 1, s: 1 });
  const c = F.P(m, 0, 0); tornio(S, c[0], c[2], [[1.12, Y(4)], [1, Y(4.25)], [.78, Y(5)], [.66, Y(5.6)], [.3, Y(5.95)], [.12, Y(6)], [.12, Y(6.35)]], 12, BZ, scuro(BZ, .92));
  const q = [F.P(1.4, -2.7, 0), F.P(8.6, -2.7, 0), F.P(8.6, 2.7, 0), F.P(1.4, 2.7, 0)], r = q.flatMap((p) => [p[0], p[2]]), X = q.map((p) => p[0]), Z = q.map((p) => p[2]);
  S.coll.push({ r, bb: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], y0: g - 1, y1: Y(2.5), yr: Y(2.5) });
}
// lampione di ghisa a più bracci: zoccolo a balaustro, fusto, quattro bracci a ricciolo coi globi e uno in cima
function lampione(S, x, z) {
  const N = S.lin(0x2b3230), G = S.lin(0xe9e6d8), g = S.ground(x, z);
  tornio(S, x, z, [[.42, g - .2], [.42, g + .35], [.3, g + .5], [.34, g + .95], [.17, g + 1.25], [.11, g + 2.2], [.08, g + 7.1], [.16, g + 7.2], [.05, g + 7.4], [.04, g + 8.3], [0, g + 8.35]], 6, N);
  const globo = (a, y, c, r) => tornio(S, a, c, [[.02, y - r], [r * .8, y - r * .5], [r, y], [r * .7, y + r * .7], [0, y + r]], 6, G); globo(x, g + 8.6, z, .24);
  for (let k = 0; k < 4; k++) {
    const F = asse(S, [x, z], [x + Math.cos(k * Math.PI / 2 + .5), z + Math.sin(k * Math.PI / 2 + .5)], [x + Math.cos(k * Math.PI / 2 + 2), z + Math.sin(k * Math.PI / 2 + 2)]), a = [[.05, 6.5], [.35, 6.9], [.7, 7.35], [1.05, 7.4], [1.2, 7.1]];
    for (let i = 0; i + 1 < a.length; i++) { const [s0, y0] = a[i], [s1, y1] = a[i + 1]; F.estr([[s0, g + y0], [s1, g + y1], [s1, g + y1 + .08], [s0, g + y0 + .08]], -.03, .03, N, 1); }
    const p = F.P(1.2, 0, 0); globo(p[0], g + 6.85, p[2], .22);
  }
  S.coll.push({ c: [x, z, .42] });
}
// palazzo di pietra sul fondo della piazza: sette campate, lesene chiare, specchi grigioverdi, tende ocra, attico rialzato al centro
function palazzoMameli(b, S) {
  const { lin } = S, M = lin(0xd6d0bf), M2 = lin(0xbfb8a6), G = lin(0xa5ad9b), O = lin(0xcf9c5f), F = lato(S, b, 1), L = F.L, y = b.y0, T = b.y1, n = 7, w = L / n, Y = (k) => y + (T - y) * k;
  F.box(0, L, -.2, .12, y + .1, T, M); F.box(0, L, 0, .3, y + .05, Y(.05), M, { s: 1 }); F.box(0, L, 0, .3, Y(.635), Y(.665), M, { s: 1 });
  for (let i = 0; i < n; i++) {
    const s = w * (i + .5), cen = i > 1 && i < 5; F.pan(s - w / 2 + .65, s + w / 2 - .65, Y(.05), Y(.61), .14, G); F.pan(s - w / 2 + .85, s + w / 2 - .85, Y(.69), Y(.89), .14, G);
    F.vano(s, 1.5, Y(.07), Y(.255), .16, O, M, cen ? 't' : 'a', .2, .1); F.vano(s, 1.35, Y(.385), Y(.535), .16, O, M, 0, .16, .08); F.vano(s, 1.5, Y(.7), Y(.865), .16, O, M, 0, .16, .08);
    if (!cen) F.balau(s - .95, s + .95, .3, Y(.05), .9, M, .4);
  }
  for (let i = 0; i <= n; i++) { const s = Math.max(.5, Math.min(L - .5, w * i)); F.box(s - .5, s + .5, .1, .3, Y(.05), Y(.635), M2); F.box(s - .4, s + .4, .1, .24, Y(.67), Y(.9), M); }
  F.box(w * 2, w * 5, 0, 1.15, Y(.03), Y(.05), M, { s: 1 }); F.balau(w * 2, w * 5, 1, Y(.05), .95, M, .45);
  F.corn(0, L, 0, 1.15, Y(.91), Y(.985), M); for (let i = 0; i < n * 3; i++) { const s = L * (i + .5) / (n * 3); F.box(s - .14, s + .14, .1, .85, Y(.88), Y(.915), M2, { s: 1 }); }
  F.box(0, L, -.7, .05, T - .1, T + 1.2, M, { d: 1 }); F.box(w * 2, w * 5, -.8, .2, T - .1, T + 1.9, M, { d: 1 }); F.pan(w * 2 + .4, w * 5 - .4, T + .3, T + 1.55, .22, M2);   // lapide liscia, senza scritte
}
// palazzo delle loggette: bovindi bianchi ai capi, balconcini di pietra a campate alterne, terrazzino continuo all'ultimo piano
function loggette(b, S) {
  const { lin } = S, M = lin(0xf0ece2), M2 = lin(0xd5cfc2), V = lin(0x3d6456), g = b.pz[1], f = b.fh, k0 = Math.ceil((b.y0 - g) / f + .05), k1 = Math.round((b.y1 - g) / f) - 1;
  for (const q of [1, 2]) {
    const F = lato(S, b, q), L = F.L, nb = Math.max(1, Math.round(L / 3.3)), w = L / nb, y = (k) => g + k * f; F.box(0, L, 0, .25, b.y0 + .05, b.y0 + .4, M, { s: 1 });
    for (const s of [w / 2 + .1, L - w / 2 - .1]) {
      const a = s - 1.5, c = s + 1.5; F.box(a, c, 0, .85, b.y0 + .3, y(k1) - .1, M, { s: 1 }); F.box(a - .15, c + .15, 0, 1.05, y(k1) - .25, y(k1), M, { s: 1 }); F.balau(a, c, .9, y(k1), .95, M, .8);
      for (let k = k0; k < k1; k++) { F.box(a - .06, c + .06, 0, .95, y(k) - .1, y(k) + .1, M2, { s: 1 }); for (const [s0, s1] of [[a + .25, a + .62], [a + .95, c - .95], [c - .62, c - .25]]) F.pan(s0, s1, y(k) + 1, y(k) + 2.45, .87, V); F.pan(a + .2, c - .2, y(k) + .3, y(k) + .8, .87, M2); for (const [e, z] of [[a, -1], [c, 1]]) S.quad(F.P(e + z * .02, .22, y(k) + 1), F.P(e + z * .02, .65, y(k) + 1), F.P(e + z * .02, .65, y(k) + 2.45), F.P(e + z * .02, .22, y(k) + 2.45), V); }
    }
    for (let i = 1; i < nb - 1; i++) { const s = w * (i + .5); for (let k = k0; k < k1; k++) if (i % 2 === 0) { const yy = y(k) - .04; F.box(s - 1.15, s + 1.15, 0, .9, yy - .2, yy, M, { s: 1 }); F.balau(s - 1.15, s + 1.15, .8, yy, .95, M, .8); if (L < 40) for (const e of [-.85, .85]) F.box(s + e - .1, s + e + .1, 0, .6, yy - .6, yy - .2, M2, { s: 1 }); for (const e of [-1.1, 1.1]) S.quad(F.P(s + e, 0, yy), F.P(s + e, .8, yy), F.P(s + e, .8, yy + .95), F.P(s + e, 0, yy + .95), M); } else F.estr([[s - .95, y(k) + 2.72], [s + .95, y(k) + 2.72], [s, y(k) + 3]], 0, .2, M); }
    const z0 = w + .3, z1 = L - w - .3, yy = y(k1) - .04; F.box(z0, z1, 0, .75, yy - .25, yy, M, { s: 1 }); F.balau(z0, z1, .65, yy, .9, M, .9);
  }
}
// oggetti senza palazzo: il riquadro che contiene il punto li disegna
// (i portali si provano anche dai riquadri vicini: il palazzo sta nell'elenco di uno solo)
export const CENTRO_PUNTI = [{ x: -2700, z: 3234.5, libero: 6.3, fai: mameli }, ...[[-2712.6, 3229.6], [-2690.6, 3223.6], [-2709.4, 3245.4], [-2687.6, 3239.4]].map(([x, z]) => ({ x, z, fai: lampione })), ...PORTALI.flatMap(([x, z]) => [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]].map(([a, c]) => ({ x: x + a, z: z + c, fai: (S) => portaleQui(S, x, z) })))];

const chiesa = (extra, c) => ({ senza: 'tetto', ...(c ? { stile: { c, g: c } } : null), fai(b, S) { tetto(b, S, 0x9a958b); if (extra) extra(b, S); } });
// via Paleocapa: pilastri di pietra grigia bugnata, archi di conci chiari, volte avorio orlate d'arancio, lastre di pietra per terra
const PALEO = { p: 0xaca79c, a: 0xd2ccbe, f: 0xe0954f, v: 0xf3ecd9, pav: 5 };
const portici = (q, o) => ({ stile: { po: PALEO }, fai(b, S) { liberty(lato(S, b, q), S, b, o); } });
export const CENTRO = {
  '229062_14236': chiesa((b, S) => { duomo(b, S); duomoFianchi(b, S); }, 0xcac1b1), '229062_14232': chiesa(navata, 0xc6bdad), '229062_14233': chiesa(navata, 0xc6bdad), '229062_14234': chiesa(null, 0xaaa193), '229062_14235': { senza: 'tetto', stile: (b) => { b.c = b.g = 0xb7aea1; for (const q of [3, 7]) if (b.ed && b.ed[q]) b.ed[q] = [5, 0, 0]; }, fai(b, S) { tetto(b, S, 0x9a958b); duomoCappelle(b, S); } },
  '229062_12322': chiesa(duomoTamburo, 0xd8d3c6),
  '229062_14294': { senza: 'tetto', stile: { c: 0xa9a092, g: 0xa9a092 }, fai: duomoCampanile },
  '229062_14306': { stile: { c: 0xe9dfdb, g: 0xe4dcd4, s: 0x2f6a50 } }, '229062_12324': { stile: { c: 0xd8ad5e, g: 0xd8ad5e } },   // vicini di via dei Vacciuoli: rosa chiaro e ocra
  '229062_12323': chiesa(),   // Cappella Sistina
  '229062_14281': { fai: teatro }, '229062_14281_p0': { senza: 'tutto' }, '229062_14281_p1': { senza: 'tutto' },
  '229062_14031': { fai: civico },
  // sul fronte (lato 7) niente vetrina dei dati: dalle lesene ne sporgeva la tenda
  '229062_14186': { stile: (b) => { b.c = 0xc6baa6; b.g = 0xd9d2c2; if (b.ed) b.ed[7] = [0, 0, 0]; }, fai: rovere }, '229062_14186_q0': { stile: { c: 0xc6baa6, g: 0xd9d2c2 }, fai: rovere }, '229062_14186_k0': { stile: { c: 0xc6baa6, g: 0xd9d2c2 }, fai: rovere },
  '229062_14302': { stile: (b) => { b.c = 0xcfb08e; b.g = 0xcfb08e; b.s = 0x5e4a38; b.u = 0; if (b.ed && b.ed[2] && b.ed[2][0] === 2) b.ed[2] = [0, 0, 0]; }, fai: (b, S) => dipinta(b, S) },   // via Pia 5
  '229062_12351': { senza: 'tetto', fai: brandale }, '229062_12351_q0': { senza: 'tetto', fai: brandale }, '229062_12351_k0': { senza: 'tetto', fai: brandale },
  'osm1390233148': torreAntica(0xa0694a, 1), 'osm766143508': torreAntica(0x85796a, 0),   // torri dei Corsi e dei Riario
  '229062_12352': { fai: anziani },
  '229062_14221': { stile: ocra, fai: torrettaLiberty }, '229062_14221_q0': { stile: ocra, fai: torrettaLiberty }, '229062_14221_k0': { stile: ocra, fai: torrettaLiberty }, '229062_14221_k1': { stile: ocra },
  '229062_14220': { stile: { c: 0xdedbc2, g: 0xe6cf9c, s: 0x2f5a45, rc: 0x98958c } },   // il vicino: crema chiaro con persiane verdi
  // piazza Mameli: palazzo di pietra a sud coi suoi due cavalcavia, palazzo delle loggette a nord-ovest e i vicini
  '229062_12287': { stile: { c: 0xcfc9b8, g: 0xcdc6b4, s: 0xb98a55 } }, '229062_12287_k0': { stile: { c: 0xcfc9b8, g: 0xd0c9b8, s: 0xb98a55, nc: 7 }, fai: palazzoMameli },
  ...Object.fromEntries(['osm374780946', 'osm374780947', 'osm374780953', 'osm374780954', 'osm374781047', 'osm374781048', '229062_14301_k0', '229062_14028_k0'].map((k) => [k, { stile: { c: 0xd3ccb9, g: 0xcfc7b3, rc: 0x98948a } }])),
  ...Object.fromEntries(['229062_14022', '229062_14022_q0', '229062_14022_k0', '229062_14022_k1', '229062_14022_k2'].map((k) => [k, { stile: { c: 0xeee0bd, g: 0xd9d0bb, s: 0x24483c, u: 0 }, ...(k.endsWith('k0') ? { fai: loggette } : null) }])),
  ...Object.fromEntries(['229062_14021', '229062_14021_q0', '229062_14021_k0'].map((k) => [k, { stile: { c: 0xb58a62, g: 0xb09a7c, s: 0x4a3a2c, rc: 0x9a5a44 } }])),
  '229062_12053': { fai: stazione },
  '229062_12296': { fai: giustizia }, '229062_12295': { senza: 'tutto', fai: giustiziaBasso },
  // via Paleocapa: il palazzo dei pavoni (sei moduli) e i dirimpettai
  '229062_14158_k0': portici(1, { m: 4, c: 0xe9e2cf, fregio: 1, bal: [[3, 0, 4], [5, 1, 3]] }),
  '229062_14169_k0': portici(1, { m: 5, c: 0xe6d6b4, bal: [[3, 1, 4], [5, 1, 4]] }),
  '229062_13218_k0': portici(0, { m: 4, c: 0xe8e2d4, bal: [[3, 0, 4], [5, 1, 3]] }),
  '229062_13231_k0': portici(0, { m: 5, c: 0xead9b8, bal: [[3, 1, 4], [6, 0, 5]] }),
};
