// Luoghi simbolo (porto): vedi js/luoghi.js. Proporzioni, colori e forme ricavati guardando fotografie e l'ortofoto; le
// piante sono quelle del rilievo, le parti che la pianta non dice (telai, logge, terrazze, archetti) sono modellate qui.
const cl = (v) => [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => Math.pow(x / 255, 2.2));

// Banco da muratore su un lato: o = origine [x, z], u = lungo il lato, n = verso fuori. s corre lungo u, t lungo n (negativo =
// dentro il palazzo), y in quota assoluta. Ogni pezzo è fatto di pochi quadrilateri: le facce che non si vedono non si fanno.
function banco(S, o, u, n) {
  const P = (s, t, y) => [o[0] + u[0] * s + n[0] * t, y, o[1] + u[1] * s + n[1] * t], sc = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  const B = {
    S, P, xz: (s, t) => [o[0] + u[0] * s + n[0] * t, o[1] + u[1] * s + n[1] * t],
    fronte: (s0, s1, t, y0, y1, c) => S.quad(P(s0, t, y0), P(s1, t, y0), P(s1, t, y1), P(s0, t, y1), c),
    fianco: (s, t0, t1, y0, y1, c) => S.quad(P(s, t0, y0), P(s, t1, y0), P(s, t1, y1), P(s, t0, y1), c),
    piano: (s0, s1, t0, t1, y, c) => S.quad(P(s0, t0, y), P(s0, t1, y), P(s1, t1, y), P(s1, t0, y), c),
    // scatola con le sole facce chieste: f fronte, r retro, s inizio, e fine, a alto, b basso
    box: (s0, s1, t0, t1, y0, y1, c, f = 'fsea') => {
      if (f.includes('f')) B.fronte(s0, s1, t1, y0, y1, c); if (f.includes('r')) B.fronte(s0, s1, t0, y0, y1, c);
      if (f.includes('s')) B.fianco(s0, t0, t1, y0, y1, c); if (f.includes('e')) B.fianco(s1, t0, t1, y0, y1, c);
      if (f.includes('a')) B.piano(s0, s1, t0, t1, y1, c); if (f.includes('b')) B.piano(s0, s1, t0, t1, y0, sc(c, 0.75));
    },
  };
  return B;
}
const lungo = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return { L, u: [dx / L, dz / L] }; };

// piano terreno moderno: dove il palazzo generico metteva portoni e finestrelle di casa vanno le vetrine
const vetrine = (st) => (b) => { Object.assign(b, st); b.ed = b.ed.map((e) => (e[0] === 0 || e[0] === 2 ? [1, 0x3f6f73, ...e.slice(2)] : e)); };

// ---------------------------------------------------------------- torre della darsena
// Due corpi affiancati sul lato lungo: a ponente quello alto, chiuso in un grande telaio di vetro opaco che ogni cinque piani fa una
// fascia attorno alle logge; a levante quello più basso e arretrato, con la fessura delle scale rivestita di legno, i
// frangisole di vetro satinato e le terrazze che escono a sbalzo verso il porto.
const TA = [-2123.9, 3151.5], TU = [0.9706, -0.2405], TN = [0.2405, 0.9706];
const TH = 65, TB = 57.1, TP = 4.6, TF = 3.5, TS = 14, TD = 17.85;   // altezze dei due corpi, piano terreno, interpiano, confine tra i corpi, profondità
const tP = (s, t) => [TA[0] + TU[0] * s + TN[0] * t, TA[1] + TU[1] * s + TN[1] * t];
const VERDE = 0x3fada9, VERDEC = 0x66c6c0, VERDES = 0x6f9698, PANNA = 0xe9ebe6, SATIN = 0xa9c6cc, FUGA = 0xb5e2de;
const FASCE = [4, 9, 14];   // sotto questi piani il telaio fa una fascia
const quotaP = (k) => TP + TF * k;

const TORRE = {
  senza: TP, stile: vetrine({ u: 2, g: 0x9db3b0, fh: TP }),
  corpi(b) {
    const g = b.y0, L = 1.7;   // le logge arretrano di 1,7 m: dietro c'è la vetrata, che di sera si accende stanza per stanza
    const w = (r, y0, y1, c, lati, seed, nb) => ({ r, y0: g + y0, y1: g + y1, fh: TF, u: 8, c, lati, v0: 1, seed, nb });
    return [
      w([tP(L, -L), tP(TS - 1, -L), tP(TS - 1, -TD), tP(L, -TD)], TP, quotaP(16), 0x9fb0b0, [0, 3], 31),
      w([tP(0, 0), tP(TS, 0), tP(TS, -TD), tP(0, -TD)], TP, quotaP(16), VERDEC, [2], 47),
      { ...w([tP(TS, -5.6), tP(17.6, -5.6), tP(17.6, -TD), tP(TS, -TD)], TP, TB, PANNA, [0], 63, 2.4), fh: TF / 2 },   // scale dietro una griglia di vetri
      w([tP(17.6, -3.75), tP(27.5, -3.75), tP(27.5, -TD), tP(17.6, -TD)], TP, TB, PANNA, [0], 72),
      w([tP(TS, -3.7), tP(27.5, -3.7), tP(27.5, -TD), tP(TS, -TD)], TP, TB, PANNA, [1], 58, 4.2),
      w([tP(TS, 0), tP(27.5, 0), tP(27.5, -TD), tP(TS, -TD)], TP, TB, VERDEC, [2], 90),
    ];
  },
  fai(b, S) {
    const g = b.y0, c = cl, v = c(VERDE), vc = c(VERDEC), vs = c(VERDES), p = c(PANNA), sa = c(SATIN), fu = c(FUGA), tet = c(0xcfc6b8), mo = c(0x9db4b8), y = (k) => g + quotaP(k);
    const F = banco(S, TA, TU, TN);                                               // fronte sud
    const O = banco(S, tP(0, -TD), TN, [-TU[0], -TU[1]]);                        // fianco di ponente, da nord a sud
    const E = banco(S, tP(27.5, 0), [-TN[0], -TN[1]], TU);                       // fianco di levante, da sud a nord
    const top = g + TH, cor = y(16);
    // corpo alto: il telaio di vetro opaco attorno alle logge
    for (const [B, W, a, z] of [[F, TS, 2.1, TS - 1.1], [O, TD, 2.6, TD - 1.0]]) {
      B.box(0, a, -1.7, 0, g + TP, top, v, 'fe'); B.box(z, W, -1.7, 0, g + TP, top, v, 'fs');
      B.box(a, z, -1.7, 0, cor, top, vc, 'fb');                                   // coronamento
      const nf = Math.round(W / 1.75); for (let i = 1; i < nf; i++) B.box(W * i / nf - 0.04, W * i / nf + 0.04, 0, 0.05, cor + 0.1, top, fu, 'f');
      for (let k = 0; k < 16; k += 2) for (const [s0, s1] of [[0, a], [z, W]]) B.box(s0, s1, 0, 0.05, y(k) + 1.1, y(k) + 1.18, fu, 'f');   // fughe tra le lastre
      for (let k = 0; k < 16; k++) {
        const fascia = FASCE.includes(k), y0 = y(k), punta = k % 5 === 4 ? 0.9 : 0;
        B.box(a, z, -1.7, 0.06, y0 - 0.3, y0, p, 'fab');                          // soletta
        if (punta && B === F) B.box(-punta, TS - 1.1, 0.05, 0.4, y0 - 0.36, y0 - 0.24, p, 'fsab');   // ogni cinque piani una lama più lunga
        if (fascia) B.box(a, z, -0.25, 0.03, y0 - 0.5, y0 + 1.25, vc, 'fab');
        else B.box(a, z, -0.12, -0.04, y0, y0 + 1.02, vs, 'fa');
      }
      const m = B === F ? 3 : 2, se = c(0xb4c0be); for (let i = 1; i < m; i++) { const s = a + (z - a) * i / m; B.box(s - 0.07, s + 0.07, -1.7, B === F ? -0.28 : -0.9, g + TP, cor, se, 'fse'); }   // setti tra gli alloggi
    }
    for (const s of [0, TS]) F.box(s - 0.1, s + 0.12, -0.12, 0.09, g + TP, top + 0.05, p, 'fsea');   // spigoli chiari
    for (const [B, W] of [[F, TS], [O, TD]]) { B.box(0, W, -0.1, 0.07, top - 0.16, top + 0.05, p, 'fa'); B.box(0, W, 0, 0.06, cor - 0.06, cor + 0.08, p, 'f'); }
    const Nn = banco(S, tP(TS, -TD), [-TU[0], -TU[1]], [-TN[0], -TN[1]]);        // fronte nord, da levante a ponente
    Nn.fronte(0, TS, 0, cor, top, vc); for (const k of FASCE) Nn.box(0, TS, 0, 0.12, y(k) - 0.3, y(k) + 1.0, vc, 'fab');
    Nn.box(TS - 1.2, TS, 0, 0.1, g + TP, top, v, 'fs'); Nn.box(0, 1.2, 0, 0.1, g + TP, top, v, 'fe'); for (let i = 1; i < 8; i++) Nn.box(i * 1.75 - 0.04, i * 1.75 + 0.04, 0, 0.05, cor + 0.1, top, fu, 'f');
    const lv = banco(S, tP(TS, 0), [-TN[0], -TN[1]], TU);                         // fianco di levante del corpo alto: spunta sopra e davanti all'altro
    lv.fronte(0, 5.6, 0, g + TP, top, v); lv.fronte(5.6, TD, 0, g + TB, top, v);
    for (let k = 0; k < 18; k += 2) lv.box(0, k > 14 ? TD : 5.6, 0, 0.05, y(k) + 1.1, y(k) + 1.18, fu, 'f');
    for (const s of [2.1, 5.6, 9.6, 13.7]) lv.box(s - 0.04, s + 0.04, 0, 0.05, s < 5 ? g + TP : g + TB, top, fu, 'f');
    F.piano(0, TS, -TD, 0, top - 1.3, tet);
    for (const [s0, s1, t0, t1, h] of [[3, 5.4, -9, -6.5, 1.5], [9.5, 13.2, -14, -9.5, 2.2]]) F.box(s0, s1, t0, t1, top - 1.3, top - 1.3 + h, tet, 'frsea');
    // corpo basso: lame dei piani, montanti fitti e pannelli satinati che scorrono (a ogni piano qualcuno è aperto)
    F.fianco(17.6, -5.6, -3.7, g + TP, g + TB, p);
    for (let k = 0; k < 15; k++) {
      F.box(17.3, 27.5, -3.75, -2.95, y(k) - 0.3, y(k) - 0.02, p, 'fsab');
      for (let i = 0; i < 11; i++) {
        const s = 17.75 + i * 0.88; F.box(s - 0.04, s + 0.04, -3.74, -3.4, y(k), y(k + 1) - 0.3, mo, 'fse');
        if ((i * 7 + k * 5) % 11 < 8 && !(i > 3 && i < 7 && (k + i) % 3 === 0)) F.fronte(s + 0.05, s + 0.8, -3.6, y(k), y(k + 1) - 0.3, i < 3 ? ((i + k) % 2 ? c(0x8fc4c4) : sa) : (i + k) % 4 ? sa : c(0xa3c4ca));
      }
    }
    // terrazze verso il porto: lame a cuneo, più sporgenti dalla parte del mare, sfalsate piano per piano
    for (let k = 1; k < 15; k++) {
      const e = 3.2 + (k % 2 ? 0.45 : 0), a = 3.0, z = k % 2 ? TD : 15.4, y0 = y(k), Q = E.P;
      E.piano(a, z, 0, e, y0, p); S.quad(Q(a, 0, y0 - 0.45), Q(z, 0, y0 - 0.45), Q(z, e, y0 - 0.12), Q(a, e, y0 - 0.12), c(0xc9cbc6));
      E.fronte(a, z, e, y0 - 0.12, y0 + 0.02, p); S.quad(Q(a, 0, y0 - 0.45), Q(a, e, y0 - 0.12), Q(a, e, y0), Q(a, 0, y0), p); S.quad(Q(z, 0, y0 - 0.45), Q(z, e, y0 - 0.12), Q(z, e, y0), Q(z, 0, y0), p);
      E.fronte(a + 0.05, z - 0.05, e - 0.06, y0, y0 + 1.02, vs); E.fianco(a + 0.05, 0, e - 0.06, y0, y0 + 1.02, k % 2 ? p : vs); E.fianco(z - 0.05, 0, e - 0.06, y0, y0 + 1.02, vs);
      E.box(a, z, e - 0.09, e - 0.02, y0 + 1.02, y0 + 1.08, p, 'fa');
    }
    // terrazza in cima: soletta che copre anche gli sbalzi, parapetto alto di lastre di vetro coi montanti chiari
    const yb = g + TB, R = [[F, TS, 31.4, -2.9], [E, 2.9, TD, 3.9]];
    F.box(TS, 31.4, -TD, -2.9, yb - 0.45, yb, p, 'fseab'); F.fronte(TS, 31.4, -TD + 0.05, yb, yb + 2.4, vc);
    for (const [B, s0, s1, t] of R) {
      B.fronte(s0, s1, t - 0.05, yb, yb + 0.75, v); B.fronte(s0, s1, t - 0.05, yb + 0.75, yb + 2.4, vc); B.box(s0, s1, t - 0.1, t, yb + 2.4, yb + 2.48, p, 'fa');
      const m = Math.round((s1 - s0) / 1.9); for (let i = 0; i <= m; i++) { const s = s0 + (s1 - s0) * i / m; B.box(s - 0.04, s + 0.04, t - 0.05, t, yb, yb + 2.4, p, 'f'); }
    }
    F.box(18.5, 24, -14.5, -9, yb, yb + 2.6, tet, 'frsea');
    F.box(-0.4, 27.9, -TD - 0.4, 0.5, g + TP - 0.35, g + TP, p, 'fserab');        // pensilina chiara tutt'attorno al piede
  },
};

// ---------------------------------------------------------------- corte ai piedi della torre
// Piano terreno di negozi sotto una lama chiara, sopra quattro piani di vetrata a grandi riquadri bianchi; qua e là schermi di
// listelli di legno, colonne tonde bianche lungo la strada, tetto piano con la visiera inclinata.
const giro = (b) => { const r = []; for (let i = 0; i < b.r.length; i += 2) r.push([b.r[i], b.r[i + 1]]); return r; };
const LEGNO = 0xa67c52;
const vetrata = (H, seme, lati = null) => ({
  senza: 4.4, stile: vetrine({ u: 2, g: 0xaebfbc, c: 0xe9ebe6, fh: 4.4 }),
  corpi: (b) => [{ r: giro(b), y0: b.y0 + 4.4, y1: b.y0 + H, fh: 3.8, u: 8, c: PANNA, v0: 1, seed: seme, nb: 7.5 }],
  fai(b, S) {
    const n = b.r.length / 2, p = cl(PANNA), w = cl(LEGNO), w2 = cl(0x8f6641), ve = cl(VERDEC), yt = b.y0 + H, tet = cl(0xc9beb0);
    for (let q = 0; q < n; q++) {
      const l = S.lato(b, q); if (l.L < 1) continue;
      const B = banco(S, l.a, l.u, l.n), nc = Math.max(1, Math.round(l.L / 6.6));
      B.box(-0.7, l.L + 0.7, 0, 0.75, b.y0 + 4.15, b.y0 + 4.5, p, 'fseab');                      // lama sopra i negozi
      S.quad(B.P(-1, 0, yt - 0.2), B.P(l.L + 1, 0, yt - 0.2), B.P(l.L + 1, 1.05, yt + 0.35), B.P(-1, 1.05, yt + 0.35), p);   // visiera inclinata in cima
      S.quad(B.P(-1, 0, yt + 0.6), B.P(l.L + 1, 0, yt + 0.6), B.P(l.L + 1, 1.05, yt + 0.45), B.P(-1, 1.05, yt + 0.45), p); B.fronte(-1, l.L + 1, 1.05, yt + 0.35, yt + 0.45, p);
      for (let i = 0; i <= nc; i++) { const s = l.L * i / nc, x = B.xz(Math.max(0.3, Math.min(l.L - 0.3, s)), 0.3); if (i === 0 || i === nc || !(b.ed[q][3] || []).some((e) => Math.abs(e[1] * l.L - s) < 1.6)) S.post(x[0], x[1], 0.2, b.y0 - 0.3, b.y0 + 4.2, p); }
      for (let i = 0; i <= nc * 2; i++) { const s = l.L * i / (nc * 2); B.box(s - 0.06, s + 0.06, 0, 0.12, b.y0 + 4.5, yt, p, 'fse'); }              // montanti e traversi della vetrata
      for (let k = 1; k < 4; k++) B.box(0, l.L, 0, 0.1, b.y0 + 4.4 + 3.8 * k - 0.2, b.y0 + 4.4 + 3.8 * k + 0.12, p, 'fab');
      if (lati && !lati.includes(q)) continue;
      for (let i = 0; i < nc * 2; i++) for (let k = 0; k < 4; k++) {   // schermi di listelli e pannelli di vetro opaco
        const h = (i * 5 + k * 3 + q * 7) % 9, s0 = l.L * i / (nc * 2) + 0.12, s1 = l.L * (i + 1) / (nc * 2) - 0.12, y0 = b.y0 + 4.4 + 3.8 * k + 0.2;
        if (h === 0 || h === 4) for (let j = 0; j < 7; j++) B.fronte(s0, s1, 0.1, y0 + j * 0.49, y0 + j * 0.49 + 0.3, j % 2 ? w : w2);
        else if (h === 2 || h === 7) B.fronte(s0, s1, 0.05, y0 - 0.05, y0 + 1.05, ve);
      }
    }
    tetto(S, giro(b), yt + 0.4, tet);
  },
});
// tetto piano su una pianta qualsiasi (triangolazione a ventaglio dai vertici convessi: "orecchie")
function tetto(S, r, y, c) {
  let A = 0; const P = r.slice(), cr = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) P.reverse();
  for (let giri = 0; P.length > 3 && giri < 400; giri++) {
    const n = P.length, i = giri % n, a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n];
    if (cr(a, b, d) <= 0 || P.some((q) => q !== a && q !== b && q !== d && cr(a, b, q) >= 0 && cr(b, d, q) >= 0 && cr(d, a, q) >= 0)) continue;
    S.tri([a[0], y, a[1]], [b[0], y, b[1]], [d[0], y, d[1]], c); P.splice(i, 1);
  }
  S.tri([P[0][0], y, P[0][1]], [P[1][0], y, P[1][1]], [P[2][0], y, P[2][1]], c);
}
// corpo di cinque piani davanti alla torre: ossatura chiara a vista, dentro le logge vetrate
const TELAIO = {
  senza: 'tutto',
  corpi: (b) => { const g = b.y0, r = giro(b), cx = r.reduce((a, q) => a + q[0], 0) / r.length, cz = r.reduce((a, q) => a + q[1], 0) / r.length;
    return [{ r: r.map((q) => [cx + (q[0] - cx) * 0.76, cz + (q[1] - cz) * 0.8]), y0: g, y1: g + 18.3, fh: 3.66, u: 8, c: 0xcfcabd, v0: 1, seed: 17, nb: 4.5 }]; },
  fai(b, S) {
    const g = b.y0, p = cl(PANNA), ve = cl(VERDES), w = cl(LEGNO), r = giro(b), H = 18.3;
    for (let q = 0; q < r.length; q++) {
      const l = S.lato(b, q), B = banco(S, l.a, l.u, l.n), m = Math.round(l.L / 4.4);
      for (let i = 0; i <= m; i++) { const s = i === 0 ? 0.14 : i === m ? l.L - 0.14 : l.L * i / m; B.box(s - 0.14, s + 0.14, -0.3, 0, g - 0.4, g + H, p, 'frse'); }
      for (let k = 1; k <= 5; k++) B.box(0, l.L, -1.9, 0, g + 3.66 * k - 0.26, g + 3.66 * k, p, 'fab');
      for (let k = 1; k < 5; k++) for (let i = 0; i < m; i++) {
        const s0 = l.L * i / m + 0.16, s1 = l.L * (i + 1) / m - 0.16, y0 = g + 3.66 * k; B.fronte(s0, s1, -0.12, y0, y0 + 1.0, ve);
        if ((i + k + q) % 3 === 0) for (let j = 0; j < 5; j++) B.fronte(s0 + (s1 - s0) * 0.5, s1, -0.1, y0 + 1.05 + j * 0.45, y0 + 1.33 + j * 0.45, w);
      }
    }
    tetto(S, r, g + H + 0.02, cl(0xc9beb0));
  },
};
// piastra di un piano tra i due corpi della corte (a levante resta il passaggio con le porte): negozi sotto, terrazza col parapetto di vetro sopra (è un ingombro in più)
function piastra(S, g) {
  const r = [[-2093.6, 3140.6], [-2059.4, 3135.5], [-2056.4, 3156.2], [-2090.9, 3161.4]], p = cl(PANNA), ve = cl(VERDEC), vs = cl(0x5f8f90), scu = cl(0x3a4a4c), b = { r: r.flat() }, H = 4.4;
  for (let q = 0; q < 4; q++) {
    const l = S.lato(b, q), B = banco(S, l.a, l.u, l.n), m = Math.round(l.L / 5);
    B.box(-0.6, l.L + 0.6, -0.5, 0.6, g + H - 0.45, g + H, p, 'fseb'); B.fronte(0, l.L, 0.4, g + H, g + H + 1.05, ve); B.box(0, l.L, 0.36, 0.44, g + H + 1.05, g + H + 1.12, p, 'fa');
    for (let i = 0; i < m; i++) { const s = l.L * i / m, e = l.L * (i + 1) / m; B.fronte(s, e, 0, g - 0.3, g + H - 0.4, (i + q) % 4 === 1 ? scu : vs); B.box(e - 0.05, e + 0.05, 0, 0.06, g, g + H - 0.4, p, 'fse'); B.box(s, e, 0, 0.05, g + 2.7, g + 2.78, p, 'f'); }
    for (let i = 0; i <= m; i += 1) { const x = B.xz(Math.max(0.2, Math.min(l.L - 0.2, l.L * i / m)), 0.3); S.post(x[0], x[1], 0.18, g - 0.3, g + H - 0.4, p); }
  }
  tetto(S, r, g + H, cl(0xb9b2a6));
  const C = banco(S, [-2081, 3146.5], TU, TN); C.box(0, 5.5, 0, 5, g + H, g + H + 3.2, ve, 'frsea');
  const xs = r.map((q) => q[0]), zs = r.map((q) => q[1]); S.coll.push({ r: r.flat(), bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], y0: g, y1: g + H, yr: g + H });
}
const CORTE_N = vetrata(19.6, 21), CORTE_S = vetrata(19.6, 44), corteFai = CORTE_N.fai;
CORTE_N.fai = (b, S) => { corteFai(b, S); piastra(S, b.y0); };

// ---------------------------------------------------------------- Crescent
// Mezzaluna di cinque piani: verso la darsena (lato concavo) logge profonde dietro una griglia di pilastri e lame chiare, con la
// pergola in cima e l'ultimo piano arretrato; verso la strada muro di pietra chiara con le finestre. Pianta fissa: nei dati il
// palazzo può essere diviso in più pezzi dai passaggi.
const CR = [[-2154.8, 3431.8], [-2163.5, 3431.1], [-2167.7, 3431.1], [-2165.8, 3413.3], [-2148.7, 3414.7], [-2132.9, 3414], [-2122.6, 3413], [-2113.7, 3410.7], [-2106.5, 3408.7], [-2095.6, 3404.2], [-2089.7, 3400.5], [-2081.2, 3394.6], [-2074.7, 3389.5], [-2067.3, 3382.3], [-2061.1, 3376.3], [-2056.3, 3370], [-2049.6, 3361.3], [-2045.5, 3353.1], [-2026.1, 3361.4], [-2031.4, 3371.5], [-2041.5, 3385.4], [-2053.1, 3398.4], [-2071.7, 3412.4], [-2086.7, 3420.8], [-2106.3, 3427.6], [-2120.7, 3431], [-2137.6, 3432.4]];
const OCRA = 0xdabd84, CG = 3, CP = 4.3, CI = 3.5, CONCAVI = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];   // terreno, piano terreno, interpiano
// linea concava spostata verso dentro di t metri, coi giunti a spigolo vivo
const arco = (t) => { const C = CR.slice(3, 18), n = C.length, N = []; for (let i = 0; i + 1 < n; i++) { const { u } = lungo(C[i], C[i + 1]); N.push([-u[1], u[0]]); }
  return C.map((q, i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(n - 2, i)], k = 1 + a[0] * b[0] + a[1] * b[1]; return [q[0] + (a[0] + b[0]) * t / k, q[1] + (a[1] + b[1]) * t / k]; }); };
const CRESCENT = {
  senza: CP, stile: vetrine({ u: 2, g: 0xc9c0b0, c: OCRA, fh: CP }),
  corpi() {
    const conv = [18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2], In = arco(3.2), Su = arco(5.6), y = CG + CP, chiudi = (A) => [...A, ...CR.slice(18), ...CR.slice(0, 3)];
    return [
      { r: CR, y0: y, y1: y + CI * 4 + 0.9, fh: CI, u: 2, c: OCRA, s: 0x5c6e70, lati: [...conv, 17], v0: 1, seed: 12, nb: 3.6 },
      { r: chiudi(In), y0: y, y1: y + CI * 3, fh: CI, u: 8, c: 0xcfcabd, lati: CONCAVI.map((q) => q - 3), v0: 1, seed: 33, nb: 5 },
      { r: chiudi(Su), y0: y + CI * 3, y1: y + CI * 4 + 0.9, fh: CI + 0.9, u: 8, c: 0xe9ebe6, lati: CONCAVI.map((q) => q - 3), v0: 1, seed: 35, nb: 5 },
    ];
  },
  fai(b, S) {
    const p = cl(OCRA), pa = cl(PANNA), so = cl(0xb79a68), ve = cl(0x5f8f90), me = cl(0x8d9698), w = cl(LEGNO), y = (k) => CG + CP + CI * k, Q = (a, h) => [a[0], h, a[1]];
    const A0 = arco(0), Af = arco(-0.35), A3 = arco(3.2), A5 = arco(5.6), n = A0.length, top = y(4) + 0.9;
    for (let i = 0; i + 1 < n; i++) {
      const j = i + 1, { L, u } = lungo(A0[i], A0[j]), B = banco(S, A0[i], u, [u[1], -u[0]]), m = Math.max(1, Math.round(L / 4.2));
      for (let k = 0; k < 4; k++) {   // lame dei piani: sporgono un poco, sotto e davanti si vedono
        S.quad(Q(Af[i], y(k) - 0.35), Q(Af[j], y(k) - 0.35), Q(Af[j], y(k)), Q(Af[i], y(k)), k === 3 ? pa : p); S.quad(Q(Af[i], y(k) - 0.35), Q(Af[j], y(k) - 0.35), Q(A3[j], y(k) - 0.35), Q(A3[i], y(k) - 0.35), so);
        const W = k === 3 ? A5 : A3; S.quad(Q(Af[i], y(k)), Q(Af[j], y(k)), Q(W[j], y(k)), Q(W[i], y(k)), so);
        S.quad(Q(A0[i], y(k)), Q(A0[j], y(k)), Q(A0[j], y(k) + 1), Q(A0[i], y(k) + 1), k === 3 ? cl(VERDEC) : ve);
      }
      for (let e = 0; e < m; e++) {
        const s = L * e / m; B.box(s - 0.42, s + 0.42, -0.34, 0.12, CG + CP, y(3), p, 'fsre'); B.box(s - 0.12, s + 0.12, -0.34, 0.05, y(3), y(4) + 0.1, pa, 'fsre');   // pilastri della griglia, sottili all'ultimo piano
        const x = B.xz(s + 0.4, 0.15); if (e % 2 === 0) S.post(x[0], x[1], 0.2, CG - 0.3, CG + CP - 0.3, p);
        B.box(s + L / m / 2 - 0.16, s + L / m / 2 + 0.16, -0.34, 0, CG + CP, y(3), p, 'fs');
        for (let k = 0; k < 3; k++) if ((i * 3 + e * 5 + k * 7) % 9 === 0) for (let h = 0; h < 6; h++) B.fronte(s + 0.2, s + L / m / 2, -0.15, y(k) + 1.05 + h * 0.36, y(k) + 1.27 + h * 0.36, w);
      }
      // pergola sull'ultimo piano: due correnti e i listelli di traverso
      for (const T of [arcoC(-0.35), arcoC(2.6)]) S.quad(Q(T[i], y(4) + 0.1), Q(T[j], y(4) + 0.1), Q(T[j], y(4) + 0.38), Q(T[i], y(4) + 0.38), me);
      const nl = Math.round(L / 1.1); for (let e = 0; e < nl; e++) { const f = e / nl, f2 = f + 0.32 / nl * 1.1, mix = (P, t) => [P[i][0] + (P[j][0] - P[i][0]) * t, P[i][1] + (P[j][1] - P[i][1]) * t]; S.quad(Q(mix(Af, f), y(4) + 0.38), Q(mix(Af, f2), y(4) + 0.38), Q(mix(A5, f2), y(4) + 0.38), Q(mix(A5, f), y(4) + 0.38), me); }
      S.quad(Q(A5[i], top), Q(A5[j], top), Q(A5[j], top + 0.35), Q(A5[i], top + 0.35), p);
    }
    for (const q of [17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2]) { const a = CR[q], c = CR[(q + 1) % 27], { L, u } = lungo(a, c), B = banco(S, a, u, [u[1], -u[0]]), t = q === 17 ? 5.6 : 0;
      B.box(t, L, -0.3, 0.3, top - 0.2, top + 0.3, p, 'frab'); B.box(0, L, 0, 0.35, CG + CP - 0.3, CG + CP, p, 'fab'); }
    tetto(S, [...A5, ...CR.slice(18), ...CR.slice(0, 3)], top - 0.05, cl(0xc9a793));                                    // terrazza di copertura rosata
    for (const i of [2, 5, 8, 11]) { const a = A5[i], { u } = lungo(A5[i], A5[i + 1]), B = banco(S, a, u, [-u[1], u[0]]); B.box(0, 4, 3, 6.5, top - 0.05, top + 1.9, p, 'frsea'); }
  },
};
const ARCHI = new Map(), arcoC = (t) => { let a = ARCHI.get(t); if (!a) ARCHI.set(t, a = arco(t)); return a; };

// ---------------------------------------------------------------- Torretta (torre Leon Pancaldo)
// Torre quadrata di pietra: scarpa al piede, a due terzi tre file di archetti che allargano il coronamento, nicchia con la
// statua della Madonna verso la darsena, quadrante verso la città, torrino in cima con l'asta.
const TORRETTA = {
  senza: 'tutto', stile: { k: 'luogo' },
  fai(b, S) {
    const V = [[-2232.1, 3077.8], [-2224.9, 3080.8], [-2228.1, 3088], [-2235, 3085.1]], cx = -2230, cz = 3082.9, q0 = { r: V.flat() };
    const g = Math.max(1, S.ground(cx - 7, cz)), pi = cl(0xb3a78f), pc = cl(0xc3b9a4), ps = cl(0x9b917f), mt = cl(0x94705a), scu = cl(0x2c2a28), ma = cl(0xf0ede4), H = 24, h1 = 14.6;
    for (let q = 0; q < 4; q++) {
      const l = S.lato(q0, q), B = banco(S, l.a, l.u, l.n), L = l.L, P = B.P;
      S.quad(P(-0.9, 0.9, g - 5), P(L + 0.9, 0.9, g - 5), P(L, 0, g + 3), P(0, 0, g + 3), ps);          // scarpa
      B.fronte(0, L, 0, g + 3, g + h1, pi); B.box(-0.06, L + 0.06, 0, 0.07, g + 2.9, g + 3.1, pc, 'fab');
      for (let k = 0; k < 6; k++) for (const s of [k % 2 ? 0 : -0.02, L - (k % 2 ? 0.7 : 1.05)]) B.fronte(s, s + (k % 2 ? 0.7 : 1.05), 0.03, g + 5 + k * 1.6, g + 5.8 + k * 1.6, pc);   // cantonali
      for (let k = 0; k < 3; k++) {   // file di archetti pensili, ognuna un poco più in fuori
        const o = 0.17 * (k + 1), y0 = g + h1 + k * 0.95; B.box(-o, L + o, 0, o, y0 + 0.42, y0 + 0.95, pc, 'fab');
        const m = 11; for (let i = 0; i <= m; i++) { const s = -o + 0.17 + (L + 2 * o - 0.34) * i / m; B.box(s - 0.13, s + 0.13, 0, o, y0, y0 + 0.44, pc, 'fseb'); }
        B.fronte(-o + 0.1, L + o - 0.1, o - 0.16, y0 - 0.05, y0 + 0.42, mt);
      }
      const o = 0.51, y1 = g + h1 + 2.85; B.fronte(-o, L + o, o, y1, g + H, ps); B.box(-o - 0.12, L + o + 0.12, o - 0.45, o + 0.12, g + H, g + H + 0.28, pc, 'frab');
      for (let i = 0; i < 9; i++) if (i % 4 < 3) { const s = -o + (L + 2 * o) * (i + 0.2) / 9; B.box(s, s + 0.62, o - 0.4, o, g + H + 0.28, g + H + 0.95, ps, 'frsea'); }   // merli a gruppi di tre
      const m = L / 2;
      if (q === 1) {   // verso la darsena: nicchia della Madonna tra due lesene, finestra ad arco, scudo dipinto, oculo
        const lesene = [-o + 0.1, m - 1.75, m + 1.25, L + o - 0.6]; for (const s of lesene) B.box(s, s + 0.5, o, o + 0.14, y1 + 0.1, g + H - 0.6, pc, 'fse');
        for (const s of [lesene[0] + 0.75, lesene[2] + 0.75]) B.box(s, s + (lesene[1] - lesene[0] - 1), o, o + 0.05, y1 + 1, g + H - 1.6, pc, 'fseab');
        B.box(-o - 0.05, L + o + 0.05, o, o + 0.22, g + H - 1, g + H - 0.55, pc, 'fseab');
        arcoCieco(B, m - 1.05, m + 1.05, o + 0.05, y1 + 0.6, y1 + 5, pc); arcoCieco(B, m - 0.8, m + 0.8, o + 0.08, y1 + 0.8, y1 + 4.75, cl(0x6a6257));
        B.box(m - 1.1, m + 1.1, o, o + 0.42, y1 + 0.45, y1 + 0.72, pc); B.box(m - 0.42, m + 0.42, o + 0.1, o + 0.4, y1 + 0.72, y1 + 1.9, ma, 'fse'); B.box(m - 0.3, m + 0.3, o + 0.1, o + 0.38, y1 + 1.9, y1 + 3, ma, 'fsea'); disco(B, m, o + 0.36, y1 + 3.25, 0.26, ma);
        ventaglio(B, m, o + 0.1, g + H + 0.28, 1.7, pc, 0, Math.PI, 10); ventaglio(B, m, o + 0.14, g + H + 0.3, 1.2, ps, 0, Math.PI, 10);   // frontoncino curvo in cima
        arcoCieco(B, m - 1.15, m + 1.15, 0.03, g + 9.6, g + 13, pc); arcoCieco(B, m - 0.72, m + 0.72, 0.06, g + 9.9, g + 12.6, scu);
        const ro = cl(0xb58a6c), ys = g + 7.4; disco(B, m, 0.03, ys, 1.95, ro); disco(B, m, 0.05, ys, 1.4, cl(0xd4c3a4));
        S.quad(P(m - 0.8, 0.07, ys - 0.1), P(m + 0.8, 0.07, ys - 0.1), P(m + 0.8, 0.07, ys + 1), P(m - 0.8, 0.07, ys + 1), ma); S.tri(P(m - 0.8, 0.07, ys - 0.1), P(m + 0.8, 0.07, ys - 0.1), P(m, 0.07, ys - 1.15), ma);
        const cr = cl(0xa8463a); B.fronte(m - 0.14, m + 0.14, 0.1, ys - 0.95, ys + 1, cr); B.fronte(m - 0.8, m + 0.8, 0.1, ys + 0.3, ys + 0.57, cr);
        disco(B, m, 0.05, g + 4.75, 0.62, pc); disco(B, m, 0.08, g + 4.75, 0.42, scu);
      } else if (q !== 3) {   // fianchi: quadrante e finestrella
        disco(B, m, 0.05, g + 11.6, 1.3, scu); disco(B, m, 0.08, g + 11.6, 1.12, cl(0xd9d2c2)); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = m + Math.cos(a) * 0.9, y = g + 11.6 + Math.sin(a) * 0.9; B.fronte(x - 0.07, x + 0.07, 0.11, y - 0.07, y + 0.07, scu); }
        B.fronte(m - 0.05, m + 0.05, 0.11, g + 11.6, g + 12.4, scu); B.fronte(m, m + 0.55, 0.11, g + 11.55, g + 11.65, scu);
        B.fronte(m - 0.4, m + 0.4, o + 0.03, y1 + 2, y1 + 3.2, scu); for (const y of [4.8, 8]) B.fronte(m - 0.22, m + 0.22, 0.03, g + y, g + y + 0.8, scu);
      } else { arcoCieco(B, m - 0.55, m + 0.55, 0.78, g - 0.2, g + 2.1, cl(0x4e3a28)); arcoCieco(B, m - 0.6, m + 0.6, 0.04, g + 10, g + 12.2, scu); B.fronte(m - 0.4, m + 0.4, o + 0.03, y1 + 2, y1 + 3.2, scu); }
    }
    const v = (k, y) => V.map((c) => [cx + (c[0] - cx) * k, y, cz + (c[1] - cz) * k]), T0 = v(1.1, g + H - 0.1), T1 = v(0.46, g + H - 0.1), T2 = v(0.46, g + H + 2.5), T3 = v(0.54, g + H + 2.5);
    S.quad(...T0, ps); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; S.quad(T1[i], T1[j], T2[j], T2[i], pi); S.tri(T3[i], T3[j], [cx, g + H + 3.7, cz], cl(0x8a5a48)); }
    S.post(cx, cz, 0.12, g + H + 0.5, g + H + 7.4, cl(0xd8d8d4)); S.quad([cx, g + H + 6.2, cz], [cx + 1.6, g + H + 6.1, cz + 0.5], [cx + 1.6, g + H + 7.1, cz + 0.5], [cx, g + H + 7.2, cz], cl(0xe9e6de)); S.quad([cx, g + H + 6.53, cz + 0.02], [cx + 1.62, g + H + 6.43, cz + 0.53], [cx + 1.62, g + H + 6.76, cz + 0.53], [cx, g + H + 6.86, cz + 0.02], cl(0xb03a3a));
  },
};
function arcoCieco(B, s0, s1, t, y0, y1, c) {   // apertura ad arco piena, di colore unico
  const r = (s1 - s0) / 2, m = (s0 + s1) / 2, ya = y1 - r; B.fronte(s0, s1, t, y0, ya, c); ventaglio(B, m, t, ya, r, c, 0, Math.PI, 8);
}
const disco = (B, s, t, y, r, c) => ventaglio(B, s, t, y, r, c, 0, Math.PI * 2, 16);
function ventaglio(B, s, t, y, r, c, a0, a1, n) { const S = B.S; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; S.tri(B.P(s, t, y), B.P(s + Math.cos(a) * r, t, y + Math.sin(a) * r), B.P(s + Math.cos(b) * r, t, y + Math.sin(b) * r), c); } }

// ---------------------------------------------------------------- grattacielo di piazza Leon Pancaldo
// Blocco razionalista color sabbia: basamento di quattro piani chiuso da una cornice, fronte a cinque campate con le lesene in
// cima, ali più basse con le balconate curve impilate.
const SABBIA = 0xab9c86, SABBIAC = 0xc9bea9, SERPE = 0x566361, GF = 3.65;
const sabbia = { u: 2, c: SABBIA, g: SERPE, s: 0x6e4a3a, fh: GF, rc: 0xb5ab9a };
const GRATTACIELO = {
  stile: sabbia,
  fai(b, S) {
    const n = b.r.length / 2, p = cl(SABBIAC), g = b.y0 + 0.9, top = b.y1 + 0.7;
    for (let q = 0; q < n; q++) {
      const l = S.lato(b, q); if (l.L < 2) continue; const B = banco(S, l.a, l.u, l.n);
      B.box(-0.35, l.L + 0.35, 0, 0.35, g + GF * 5 - 0.35, g + GF * 5, p, 'fsab'); B.box(-0.1, l.L + 0.1, 0, 0.18, g + GF * 2 - 0.25, g + GF * 2, p, 'fab');
      B.box(-0.4, l.L + 0.4, 0, 0.4, top - 0.35, top + 0.1, p, 'fseab');
      // tra un marcapiano e l'altro i vani centrali sono legati a due a due da cornici e lastre chiare
      if (l.L < 20 || l.L > 27) continue;
      const nb = Math.max(1, Math.round(l.L / 3.3)), pa = l.L / nb, ma = cl(0xdcdad2), c0 = Math.floor(nb / 2) - 1;
      B.box(-0.1, l.L + 0.1, 0, 0.2, top - 8.4, top - 8.1, p, 'fab'); for (let i = 0; i <= nb; i++) { const s = Math.min(l.L - 0.7, Math.max(0, pa * i - 0.35)); B.box(s, s + 0.7, 0, 0.3, top - 8.1, top - 0.35, p, 'fse'); }
      for (const k of [5, 8, 11]) B.box(-0.05, l.L + 0.05, 0, 0.12, g + GF * k - 0.12, g + GF * k + 0.06, p, 'fab');
      for (const k of [2, 6, 9, 11.99]) { const y0 = b.y0 + GF * Math.floor(k); if (y0 + GF * 2 > top - 8.4) continue;
        for (let i = 0; i <= 3; i++) B.box(pa * (c0 + i) - 0.12, pa * (c0 + i) + 0.12, 0, 0.16, y0 + 0.7, y0 + GF * 2 - 0.5, ma, 'fse');
        for (let i = 0; i < 3; i++) B.fronte(pa * (c0 + i) + 0.12, pa * (c0 + i + 1) - 0.12, 0.05, y0 + GF * 0.86, y0 + GF * 1.2, ma);
        B.box(pa * c0 - 0.12, pa * (c0 + 3) + 0.12, 0, 0.2, y0 + GF * 2 - 0.55, y0 + GF * 2 - 0.35, ma, 'fseab'); }
    }
  },
};
const ALA = {
  stile: sabbia,
  fai(b, S) {
    const n = b.r.length / 2, p = cl(SABBIAC), g = b.y0, top = b.y1 + 0.7;
    for (let q = 0; q < n; q++) {
      const l = S.lato(b, q); if (l.L < 2) continue; const B = banco(S, l.a, l.u, l.n); B.box(-0.3, l.L + 0.3, 0, 0.35, top - 0.35, top + 0.1, p, 'fseab');
      if (l.n[0] < 0.6 || l.n[1] < 0) continue;                                    // balconate sul fronte verso la darsena
      const m = 6; for (let k = 5; k < 14; k++) { const y0 = g + GF * k; for (let i = 0; i < m; i++) { const f = (e) => [l.L * e / m, 0.25 + 1.15 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * e / m - 1, 4)))], [s0, t0] = f(i), [s1, t1] = f(i + 1);
        S.quad(B.P(s0, t0, y0 - 0.2), B.P(s1, t1, y0 - 0.2), B.P(s1, t1, y0 + 1), B.P(s0, t0, y0 + 1), p); S.quad(B.P(s0, 0, y0 - 0.2), B.P(s1, 0, y0 - 0.2), B.P(s1, t1, y0 - 0.2), B.P(s0, t0, y0 - 0.2), cl(0x9c8b70)); } }
    }
  },
};
// ---------------------------------------------------------------- stazione marittima
// Sala di vetro sotto due falde sottili che salgono verso l'esterno come ali di gabbiano, col lucernario nella gronda centrale.
const PALACROCIERE = {
  senza: 11.6, stile: { u: 8, c: 0xe6e8e4, g: 0xe6e8e4, fh: 5.2 },
  fai(b, S) {
    const l = S.lato(b, 0), D = S.lato(b, 1).L, B = banco(S, l.a, l.u, [-l.n[0], -l.n[1]]), g = b.y0, p = cl(0xeeefeb), so = cl(0xc2c6c4), v = cl(0x86aeb4), L = l.L, y0 = g + 11.6;
    // sezione della falda: t dalla gronda centrale (0) al bordo (1) → quota
    const Z = [[0.5, 12.2], [0.36, 13], [0.18, 14.6], [0, 16.6], [-0.1, 17.7]], sez = [...Z.map(([t, h]) => [t, h]), ...Z.slice(1).map(([t, h]) => [1 - t, h])];
    for (const lato of [Z, Z.map(([t, h]) => [1 - t, h])]) for (let i = 0; i < 4; i++) {
      const [t0, h0] = lato[i], [t1, h1] = lato[i + 1], q = (s, t, h) => B.P(s, t * D, g + h);
      S.quad(q(-3.5, t0, h0 + 0.35), q(L + 3.5, t0, h0 + 0.35), q(L + 3.5, t1, h1 + 0.35 * (i === 3 ? 0.3 : 1)), q(-3.5, t1, h1 + 0.35 * (i === 3 ? 0.3 : 1)), p); S.quad(q(-3.5, t0, h0), q(L + 3.5, t0, h0), q(L + 3.5, t1, h1), q(-3.5, t1, h1), so);
      for (const s of [-3.5, L + 3.5]) S.quad(q(s, t0, h0), q(s, t1, h1), q(s, t1, h1 + 0.35 * (i === 3 ? 0.3 : 1)), q(s, t0, h0 + 0.35), p);
      if (i < 3) for (const s of [0, L]) S.quad(q(s, t0, 11.55), q(s, t1, 11.55), q(s, t1, h1 + 0.02), q(s, t0, h0 + 0.02), v);   // timpani di vetro sotto le ali
    }
    for (const t of [0, D]) { B.fronte(0, L, t, y0 - 0.05, g + 16.65, v); const m = Math.round(L / 6); for (let i = 0; i <= m; i++) { const s = L * i / m; B.box(s - 0.12, s + 0.12, t - 0.35, t + 0.35, g, g + 16.6, p, 'frse'); } B.box(0, L, t - 0.2, t + 0.2, y0 - 0.2, y0 + 0.1, p, 'fr'); }
    for (const t of [-0.16, D + 0.16]) { B.fronte(0, L, t, g + 14, g + 14.24, p); const m = Math.round(L / 3); for (let i = 0; i < m; i++) B.fronte(L * i / m - 0.1, L * i / m + 0.1, t, g + 11.6, g + 16.6, p); }
    const fv = cl(0x2d3a55), qf = (s, t, h) => B.P(s, t * D, g + h), f0 = l.n[1] < 0 ? 1 : 0; for (let i = 0; i < 4; i++) { const s0 = L * (0.12 + i * 0.17), s1 = s0 + L * 0.15; S.quad(qf(s0, f0 ? 0.68 : 0.32, 13.76), qf(s1, f0 ? 0.68 : 0.32, 13.76), qf(s1, f0 ? 0.82 : 0.18, 15), qf(s0, f0 ? 0.82 : 0.18, 15), fv); }   // pannelli scuri
    const q = (s, t, h) => B.P(s, D / 2 + t, g + h); S.quad(q(0, -2.6, 12.9), q(L, -2.6, 12.9), q(L, 0, 14.1), q(0, 0, 14.1), v); S.quad(q(0, 2.6, 12.9), q(L, 2.6, 12.9), q(L, 0, 14.1), q(0, 0, 14.1), v);   // lucernario
    for (const s of [0, L]) S.tri(q(s, -2.6, 12.9), q(s, 2.6, 12.9), q(s, 0, 14.1), p); for (let i = 0; i <= 12; i++) { const s = L * i / 12; for (const e of [-1, 1]) S.quad(q(s - 0.12, e * 2.62, 12.95), q(s + 0.12, e * 2.62, 12.95), q(s + 0.12, 0, 14.16), q(s - 0.12, 0, 14.16), p); }
  },
};
const TERMINAL2 = {
  senza: 'tetto', stile: { u: 8, c: 0xe2e6e6, g: 0xe2e6e6 },
  fai(b, S) {
    const l = S.lato(b, 0), D = S.lato(b, 1).L, B = banco(S, l.a, l.u, [-l.n[0], -l.n[1]]), y = b.y1 + 0.7, p = cl(0xeeefeb);
    B.box(-2.5, l.L + 2.5, -4, D + 2.5, y, y + 0.45, p, 'frseab'); for (let i = 0; i <= 8; i++) { const x = B.xz(0.5 + (l.L - 1) * i / 8, -3.4); S.post(x[0], x[1], 0.16, S.ground(x[0], x[1]) - 0.2, y + 0.1, p); }
  },
};

// ---------------------------------------------------------------- fortezza del Priamar
// Pietra dorata e mattoni slavati; palazzo a quattro file di finestre sul lato della città, tetti veri sopra i corpi alti, garitte.
const PIETRA = 0xaaa090, PIETRAC = 0xbdb4a4;
const rocca = (c = PIETRA) => ({ c, g: c, rc: 0xa89a7e });
// colore della muraglia e delle merlature (muri di tipo 7 e 8 nei riquadri): pietra come i palazzi; 0 = non farla. I corpi alti
// della fortezza hanno il coronamento liscio
export const murata = (w) => { const x = w[2][0], z = w[2][1]; if (Math.hypot(x + 2310, z - 3660) > 230) return w[5]; return w[0] === 7 && w[3] > 30 ? 0 : PIETRA; };
const falda = (S, r, i, y, h, c, muro) => {   // tetto a capanna su un rettangolo r (lato lungo da r[i]), muri di timpano compresi
  const a = r[i], b = r[(i + 1) % 4], d = r[(i + 2) % 4], e = r[(i + 3) % 4], Q = (p, k) => [p[0], y + k, p[1]], m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], M = m(b, d), N = m(a, e);
  S.quad(Q(a, 0), Q(b, 0), Q(M, h), Q(N, h), c); S.quad(Q(e, 0), Q(d, 0), Q(M, h), Q(N, h), c); S.tri(Q(b, 0), Q(d, 0), Q(M, h), muro); S.tri(Q(a, 0), Q(e, 0), Q(N, h), muro);
};
function garitta(S, x, z, y) {   // garitta tonda sullo spigolo di un baluardo
  const c = cl(PIETRAC), n = 8, a = (i) => i / n * Math.PI * 2, P = (i, r, h) => [x + Math.cos(a(i)) * r, y + h, z + Math.sin(a(i)) * r], sc = cl(0x3a322a);
  for (let i = 0; i < n; i++) { S.tri([x, y - 2.2, z], P(i, 1, -0.6), P(i + 1, 1, -0.6), c); S.quad(P(i, 1, -0.6), P(i + 1, 1, -0.6), P(i + 1, 1, 2.2), P(i, 1, 2.2), c); S.tri(P(i, 1.15, 2.2), P(i + 1, 1.15, 2.2), [x, y + 3.5, z], cl(0xa4835f)); if (i % 2) S.quad(P(i + 0.4, 1.02, 0.9), P(i + 0.6, 1.02, 0.9), P(i + 0.6, 1.02, 1.6), P(i + 0.4, 1.02, 1.6), sc); }
}
const ROCCA = {
  osm1575495459: { stile: rocca() },
  '229062_12410': { stile: rocca() }, '229062_12410_q0': { stile: rocca() }, '229062_12410_k0': { stile: rocca() },
  '229062_12408': {   // palazzo degli Ufficiali col torrione ovale
    stile: rocca(0xb5a995),
    fai(b, S) {
      const n = b.r.length / 2, c = cl(PIETRAC), sc = cl(0x3b342c), y1 = b.y1;
      for (let q = 0; q < n; q++) {
        const l = S.lato(b, q); if (l.L < 2) continue; const B = banco(S, l.a, l.u, l.n); B.box(0, l.L, 0, 0.3, y1 - 0.1, y1 + 0.75, c, 'fab'); B.box(0, l.L, 0, 0.18, y1 - 5.2, y1 - 4.9, c, 'fab');
        if (l.n[0] < 0 && l.L > 25 && l.L < 32 || l.L > 38 && l.n[0] < 0 && l.n[1] > 0) { const m = Math.round(l.L / 3.1); for (let i = 0; i < m; i++) for (let k = 0; k < 4; k++) { const s = l.L * (i + 0.5) / m, y = y1 - 7.4 - k * 3.5; if (l.L > 38 && (i * 3 + k) % 3) continue; B.box(s - 0.62, s + 0.62, 0, 0.07, y - 0.15, y + 1.75, c, 'f'); B.fronte(s - 0.42, s + 0.42, 0.1, y, y + 1.55, sc); } }   // quattro file di finestre
      }
      for (const [x, z, a] of [[-2282.1, 3595.7, 0], [-2276.8, 3584.4, 0], [-2264.2, 3583.7, 0]]) S.post(x, z, 0.5, y1, y1 + 1.4 + a, c);
      garitta(S, -2299.2, 3624.7, y1 - 3); garitta(S, -2244, 3676, y1 - 3);
    },
  },
  '229062_12409': {   // salone col tetto a falda di lamiera chiara
    senza: 'tetto', stile: rocca(),
    fai(b, S) { const y = b.y1 - 3.2, c = cl(0x9aa9ae), m = cl(0x8b8d88), Q = (x, z, h) => [x, y + h, z], a = [-2264.8, 3610.2], d = [-2222, 3617.6], e = [-2220.4, 3605], f = [-2259.5, 3598.5];
      S.quad(Q(...a, 3.4), Q(...d, 3.4), Q(...e, 6.6), Q(...f, 6.6), c); S.quad(Q(...e, 0), Q(...f, 0), Q(...f, 6.6), Q(...e, 6.6), m); S.quad(Q(...a, 0), Q(...f, 0), Q(...f, 6.6), Q(...a, 3.4), m); S.quad(Q(...d, 0), Q(...e, 0), Q(...e, 6.6), Q(...d, 3.4), m); },
  },
  '229062_12411': {   // palazzo della Sibilla: capanna con l'occhio a lunetta sul timpano
    senza: 'tetto', stile: rocca(0xc9b086),
    fai(b, S) {
      const r = [[-2288.3, 3655.8], [-2249.1, 3684.9], [-2254.8, 3693.5], [-2295.1, 3664.1]], y = b.y1 + 0.7, c = cl(PIETRAC), sc = cl(0x3b342c); falda(S, r, 0, y, 3.8, cl(0x9c978c), c);
      const u = lungo(r[3], r[0]), B = banco(S, r[3], u.u, [u.u[1], -u.u[0]]), W = u.L; for (const t of [0.06]) { ventaglio(B, W / 2, t, y - 0.2, 1.7, c, 0, Math.PI, 8); ventaglio(B, W / 2, t + 0.04, y - 0.1, 1.35, sc, 0, Math.PI, 8); for (const s of [W * 0.25, W * 0.75]) B.fronte(s - 0.45, s + 0.45, t, y - 4.6, y - 3, sc); }
      for (let q = 0; q < b.r.length / 2; q++) { const l = S.lato(b, q); if (l.L < 20) continue; const D = banco(S, l.a, l.u, l.n), m = Math.round(l.L / 5); for (let i = 0; i < m; i++) { const s = l.L * (i + 0.5) / m; D.box(s - 0.85, s + 0.85, 0, 0.07, y - 5.4, y - 2.7, c, 'f'); D.fronte(s - 0.6, s + 0.6, 0.1, y - 5.2, y - 2.9, sc); } }
    },
  },
};

// ---------------------------------------------------------------- case della Calata e della darsena vecchia: tinte vere
const tinta = (c, rc, altro) => ({ stile: { c, g: c, ...(rc ? { rc } : null), ...altro } });
// casa lunga della darsena: intonaco giallo chiaro a levante e bianco rosato a ponente, persiane verdi, tetto rosso a padiglione
const LUNGA = {
  senza: 'tetto', stile: { c: 0xead9ae, g: 0xe0cfa8, s: 0x3f6b4f, u: 0 },
  fai(b, S) {
    const r = giro(b), y = b.y1 + 0.55, c = cl(0xa9503a), cx = r.reduce((a, q) => a + q[0], 0) / r.length, cz = r.reduce((a, q) => a + q[1], 0) / r.length; let best = null;
    for (let q = 0; q < r.length; q++) { const l = S.lato(b, q); if (!best || l.L > best.L) best = l; }
    const B = banco(S, best.a, best.u, best.n); let s0 = 1e9, s1 = -1e9, t0 = 1e9; for (const p of r) { const dx = p[0] - best.a[0], dz = p[1] - best.a[1], s = dx * best.u[0] + dz * best.u[1], t = dx * best.n[0] + dz * best.n[1]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); }
    void cx; void cz; const o = 0.5, h = 3.3, tm = t0 / 2, k = -t0 / 2, P = (s, t, e) => B.P(s, t, y + e), A = P(s0 - o, o, 0), C = P(s1 + o, o, 0), D = P(s1 + o, t0 - o, 0), E = P(s0 - o, t0 - o, 0), M = P(s0 + k, tm, h), N = P(s1 - k, tm, h);
    S.quad(A, C, N, M, c); S.quad(E, D, N, M, c); S.tri(A, E, M, c); S.tri(C, D, N, c); B.box(s0 - o, s1 + o, t0 - o, o, y - 0.3, y, cl(0xe9e0c8), 'frseb');
  },
};
const LILLA = {   // condominio verso la passeggiata: fronti bianchi con le logge lilla e le balconate grigio azzurre
  stile: { c: 0xe9e7e2, g: 0xd9d4c8, s: 0x3f7a62, rc: 0x8b9298 },
  fai(b, S) {
    const li = cl(0xc6a3bf), ba = cl(0x7d9aa3), g = b.y0, n = b.r.length / 2;
    for (let q = 0; q < n; q++) {
      const l = S.lato(b, q); if (l.L < 9) continue; const B = banco(S, l.a, l.u, l.n), nb = Math.max(1, Math.round(l.L / 3.3)), pa = l.L / nb;
      for (let i = 1; i + 1 < nb; i += 4) for (let y = g + b.fh * 2; y < b.y1 - 2; y += b.fh) {
        const s0 = pa * i, s1 = pa * Math.min(nb, i + 2.0); B.box(s0, s1, 0, 1.05, y - 0.16, y, ba, 'fseab'); B.box(s0, s1, 0.95, 1.05, y, y + 0.95, ba, 'fr'); for (const s of [s0, s1]) B.fianco(s, 0, 1.05, y, y + 0.95, ba);
        for (const s of [s0 + 0.02, s0 + pa - 0.45, s0 + pa, s1 - 0.47]) B.fronte(s, s + 0.45, 0.04, y, y + b.fh - 0.2, li);
      }
    }
  },
};

// ---------------------------------------------------------------- gru del porto (posizioni OSM): oggetti senza palazzo
// Portale su quattro gambe, sala macchine, braccio a traliccio. a = direzione del braccio, h = altezza del portale
// casa-torre della Calata: intonaco beige verso la darsena, fianchi di mattoni a vista, merli e cupolino di piombo sulla parte alta
const CASATORRE = {
  senza: 'tetto', stile: { c: 0xc9b48e, g: 0xb7a688, s: 0x6b5a48, u: 2 },
  fai(b, S) {
    const n = b.r.length / 2, y1 = b.y1, c = cl(0xc4b08c), mt = cl(0x8c5f4c), sc = cl(0x3a332c), alta = y1 - b.y0 > 33;
    for (let q = 0; q < n; q++) {
      const l = S.lato(b, q); if (l.L < 2) continue; const B = banco(S, l.a, l.u, l.n), fianco = l.n[1] < -0.6, k = fianco ? mt : c;
      if (fianco) B.fronte(0, l.L, 0.05, b.y0 + 4, y1, mt);
      B.box(-0.12, l.L + 0.12, 0, 0.2, y1 - 0.2, y1 + 0.2, k, 'fseab'); B.box(-0.05, l.L + 0.05, -0.35, 0.05, y1 + 0.2, y1 + 0.75, k, 'fra');
      const m = Math.max(2, Math.round(l.L / 1.7)); for (let i = 0; i <= m; i++) { const s = (l.L - 0.8) * i / m; B.box(s, s + 0.8, -0.35, fianco ? 0.08 : 0.05, y1 + 0.75, y1 + 1.6, k, 'frsea'); }
      if (alta) for (let i = 0; i < 2; i++) { const s = l.L * (0.32 + 0.36 * i); arcoCieco(B, s - 0.7, s + 0.7, 0.07, y1 - 4.2, y1 - 1.3, c); arcoCieco(B, s - 0.45, s + 0.45, 0.1, y1 - 3.9, y1 - 1.55, sc); }
    }
    tetto(S, giro(b), y1 + 0.2, cl(0xb0a595));
    if (!alta) return;
    const P = giro(b), x = P.reduce((a, p) => a + p[0], 0) / n, z = P.reduce((a, p) => a + p[1], 0) / n, pb = cl(0x6f7274), N = 10, r = 2.1, y = y1 + 2.3;
    const V = (i, k) => { const a = i / N * Math.PI * 2, e = k / 4 * Math.PI / 2; return [x + Math.cos(a) * Math.cos(e) * r, y + Math.sin(e) * r * 1.1, z + Math.sin(a) * Math.cos(e) * r]; };
    S.post(x, z, r - 0.15, y1 + 0.2, y, c); for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) S.quad(V(i, k), V(i + 1, k), V(i + 1, k + 1), V(i, k + 1), pb);
    S.post(x, z, 0.1, y + 2.2, y + 4, pb);
  },
};
function gru(S, x, z, y, a, h, L, col) {
  const u = [Math.sin(a), Math.cos(a)], n = [u[1], -u[0]], B = banco(S, [x, z], u, n), c = cl(col), gr = cl(0x6d7276), W = 5;
  const asta = (p, q, w, k = c) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = [-(q[1] - p[1]) / d * w / 2, (q[0] - p[0]) / d * w / 2]; for (const t of [p[2] - w / 2, p[2] + w / 2]) S.quad(B.P(p[0] - e[0], t, p[1] - e[1]), B.P(q[0] - e[0], t + q[2] - p[2], q[1] - e[1]), B.P(q[0] + e[0], t + q[2] - p[2], q[1] + e[1]), B.P(p[0] + e[0], t, p[1] + e[1]), k);
    for (const f of [-1, 1]) S.quad(B.P(p[0] + e[0] * f, p[2] - w / 2, p[1] + e[1] * f), B.P(q[0] + e[0] * f, q[2] - w / 2, q[1] + e[1] * f), B.P(q[0] + e[0] * f, q[2] + w / 2, q[1] + e[1] * f), B.P(p[0] + e[0] * f, p[2] + w / 2, p[1] + e[1] * f), k); };
  for (const s of [-W, W]) for (const t of [-W, W]) { asta([s, y - 1.5, t], [s * 0.55, y + h, t * 0.7], 0.7); B.box(s - 1, s + 1, t - 0.6, t + 0.6, y - 0.4, y + 0.7, gr, 'frsea'); }
  for (const t of [-W, W]) { asta([-W * 0.8, y + h * 0.45, t * 0.86], [W * 0.8, y + h * 0.45, t * 0.86], 0.45); asta([-W, y + 1, t], [W * 0.78, y + h * 0.45, t * 0.86], 0.3); }
  B.box(-4, 3, -4, 4, y + h, y + h + 0.8, c, 'frseab'); B.box(-6.5, 1.5, -2.4, 2.4, y + h + 0.8, y + h + 5, cl(0xd9d6cc), 'frsea'); B.box(1.5, 3.6, 0.6, 2.4, y + h + 1.2, y + h + 3.6, cl(0x4e6b78), 'frsea');
  const p0 = [2, y + h + 2, 0], tip = [2 + L * 0.8, y + h + 2 + L * 0.6, 0], apice = [-1, y + h + 11, 0]; asta([-3, y + h + 5, 0], apice, 0.8); asta([1, y + h + 5, 0], apice, 0.8);
  for (const e of [0, 1]) asta([p0[0] - e * 1.2, p0[1] + e * 1.6, 0], [tip[0], tip[1], 0], 0.45);
  const m = 9, V = (i, e) => { const f = i / m; return [p0[0] + (tip[0] - p0[0]) * f - e * 1.2 * (1 - f), p0[1] + (tip[1] - p0[1]) * f + e * 1.6 * (1 - f), 0]; }; for (let i = 0; i < m; i++) asta(V(i, i % 2), V(i + 1, 1 - i % 2), 0.22);
  asta(apice, tip, 0.14, gr); asta(tip, [tip[0], y + h * 0.7, 0], 0.1, gr); B.box(tip[0] - 0.7, tip[0] + 0.7, -0.7, 0.7, y + h * 0.7 - 1.8, y + h * 0.7, gr, 'frseab');
}
export const OGGETTI = [   // { x, z, fai(S) }: disegnati nel riquadro in cui cade il punto
  ...[[-1873, 2700], [-1883, 2710], [-1894, 2720], [-1905, 2730]].map(([x, z], i) => ({ x, z, fai: (S) => gru(S, x, z, Math.max(1.6, S.ground(x, z)), -2.38, 11, 15, i % 2 ? 0xd9a03a : 0xcf9430) })),
  ...[[-1628, 2754], [-1429, 2620], [-1317, 2538], [-1233, 2482], [-1166, 2434], [-1077, 2372]].map(([x, z], i) => ({ x, z, fai: (S) => gru(S, x, z, Math.max(1.6, S.ground(x, z)), -2.52 + (i % 3) * 0.35, 15, 30, [0xc98a2f, 0x4d7ea6, 0xc98a2f][i % 3]) })),
];

// ---------------------------------------------------------------- da lontano: i volumi giusti al posto della scatola sulla pianta
const piatto = (L) => L.flatMap((q) => q);
export const LONTANI = [
  { p: [-2112, 3140], corpi: [
    [piatto([tP(0, 0), tP(TS, 0), tP(TS, -TD), tP(0, -TD)]), 1.9, 66.9, 0x4fb0ab, 0xcfc6b8],
    [piatto([tP(TS, -3.7), tP(30.8, -3.7), tP(30.8, -TD), tP(TS, -TD)]), 1.9, 59.2, 0x93bfc2, 0xcfc6b8],
  ] },
  { p: [-2272, 3051], c: SABBIA, rc: 0xb5ab9a }, { p: [-2256, 3043], c: SABBIA }, { p: [-2270, 3068], c: SABBIA }, { p: [-2270, 3034], c: SABBIA }, { p: [-2285, 3061], c: SABBIA },
  { p: [-2230, 3083], corpi: [[[-2232.1, 3077.8, -2224.9, 3080.8, -2228.1, 3088, -2235, 3085.1], 0, 25.5, 0xb8a98c, 0x9d917b]] },
  { p: [-2070, 3150], y1: 21.6, c: 0xa9bfc0 }, { p: [-2070, 3130], y1: 21.6, c: 0xa9bfc0 }, { p: [-2070, 3195], y1: 21.6, c: 0xa9bfc0 }, { p: [-2106, 3158], y1: 20.9, c: 0xb9c4c0 },
  { p: [-2106, 3416], y1: 22.2, c: OCRA, rc: 0xc9a793 }, { p: [-2050, 3375], y1: 22.2, c: OCRA, rc: 0xc9a793 }, { p: [-2145, 3423], y1: 22.2, c: OCRA, rc: 0xc9a793 },
  { p: [-2020, 3056], c: 0xb9cdd0, rc: 0xeeefeb }, { p: [-1912, 3031], c: 0xb9cdd0, rc: 0xeeefeb },
  ...[[-2272, 3679], [-2290, 3630], [-2240, 3606], [-2306, 3680], [-2236, 3728]].map((p) => ({ p, c: PIETRA, rc: 0xa89a7e })),
  { p: [-2310, 3214], c: 0xb89a78 }, { p: [-2302.5, 3214.5], c: 0xb89a78 }, { p: [-2309, 3230], c: 0xb04c40 }, { p: [-2268, 3140], c: 0xe6dab9, rc: 0x9d9a93 },
  { p: [-2145, 3190], c: 0xead9ae, rc: 0xa9503a },
];

export const PORTO = {
  osm203050553: TORRE, osm203050293: CORTE_N, osm203050722: CORTE_S, osm203049827: TELAIO,
  osm203049874: CRESCENT, osm203049874_q0: { senza: CP, stile: CRESCENT.stile }, osm203049874_k0: { senza: 'tutto' },
  osm91675869: TORRETTA,
  '229062_13219': GRATTACIELO, '229062_13220': ALA, '229062_13221': ALA, '229062_13222': ALA, '229062_13223': ALA,
  '229062_13284': PALACROCIERE, osm368946124: TERMINAL2, ...ROCCA,
  '229062_13264': LUNGA, '229062_14259': LILLA, '229062_14259_k0': LILLA,
  '229062_13293': tinta(0xf4f1ec, 0xb5523a, { s: 0x5b5f63 }), '229062_13270': tinta(0xecc873, 0xb98a62, { s: 0x3b6a50 }), '229062_13271': tinta(0xeba868, 0xb5523a, { s: 0x3b6a50 }), '229062_13263': tinta(0xe9dfc9), '229062_14223': tinta(0xe8c597), '229062_14223_q0': tinta(0xe8c597), '229062_14223_k0': tinta(0xe8c597),
  '229062_14160': tinta(0xd98f52), '229062_14220': tinta(0xe6dab9, 0x9d9a93, { s: 0x3b6a50 }), '229062_13120': tinta(0xb04c40, 0xa8a196, { s: 0x4a3a36 }),
  '229062_13121': CASATORRE, '229062_13122': CASATORRE, '229062_14222': tinta(0xc9a0b4), '229062_14159': tinta(0xe9c58e),
};
