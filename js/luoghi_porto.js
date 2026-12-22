// Luoghi simbolo (porto): vedi js/luoghi.js. Proporzioni, colori e forme ricavati guardando fotografie e l'ortofoto; le
// piante sono quelle del rilievo, le parti che la pianta non dice (telai, logge, terrazze, archetti) sono modellate qui.
const cl = (v) => [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => Math.pow(x / 255, 2.2));

// Banco da muratore su un lato: o = origine [x, z], u = lungo il lato, n = verso fuori. s corre lungo u, t lungo n (negativo =
// dentro il palazzo), y in quota assoluta. Ogni pezzo è fatto di pochi quadrilateri: le facce che non si vedono non si fanno.
function banco(S, o, u, n) {
  const P = (s, t, y) => [o[0] + u[0] * s + n[0] * t, y, o[1] + u[1] * s + n[1] * t], sc = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  const B = {
    P, xz: (s, t) => [o[0] + u[0] * s + n[0] * t, o[1] + u[1] * s + n[1] * t],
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

// ---------------------------------------------------------------- torre della darsena
// Due corpi affiancati sul lato lungo: a ponente quello alto, chiuso in un grande telaio di vetro opaco che ogni cinque piani fa una
// fascia attorno alle logge; a levante quello più basso e arretrato, con la fessura delle scale rivestita di legno, i
// frangisole di vetro satinato e le terrazze che escono a sbalzo verso il porto.
const TA = [-2123.9, 3151.5], TU = [0.9706, -0.2405], TN = [0.2405, 0.9706];
const TH = 65, TB = 57.1, TP = 4.6, TF = 3.5, TS = 14, TD = 17.85;   // altezze dei due corpi, piano terreno, interpiano, confine tra i corpi, profondità
const tP = (s, t) => [TA[0] + TU[0] * s + TN[0] * t, TA[1] + TU[1] * s + TN[1] * t];
const VERDE = 0x3f9593, VERDEC = 0x5fb0ac, VERDES = 0x2c6f72, PANNA = 0xe6e2d6, LEGNO = 0xb98a52, SATIN = 0xa9c0bb;
const FASCE = [14, 9, 4];   // sotto questi piani il telaio fa una fascia
const quotaP = (k) => TP + TF * k;

const TORRE = {
  senza: TP, stile: { u: 2, g: 0x9db3b0, fh: TP },
  corpi(b) {
    const g = b.y0, L = 1.7;   // le logge arretrano di 1,7 m: dietro c'è la vetrata, che di sera si accende stanza per stanza
    const w = (r, y0, y1, c, lati, seed) => ({ r, y0: g + y0, y1: g + y1, fh: TF, u: 8, c, lati, v0: 1, seed });
    return [
      w([tP(L, -L), tP(TS - 1, -L), tP(TS - 1, -TD), tP(L, -TD)], TP, quotaP(16), PANNA, [0, 3], 31),
      w([tP(0, 0), tP(TS, 0), tP(TS, -TD), tP(0, -TD)], TP, quotaP(16), VERDEC, [2], 47),
      w([tP(TS, -3.7), tP(27.5, -3.7), tP(27.5, -TD), tP(TS, -TD)], TP, TB, PANNA, [1], 58),
      w([tP(17.6, -3.75), tP(27.5, -3.75), tP(27.5, -TD), tP(17.6, -TD)], TP, TB, PANNA, [0], 72),
      w([tP(TS, 0), tP(27.5, 0), tP(27.5, -TD), tP(TS, -TD)], TP, TB, VERDEC, [2], 90),
    ];
  },
  fai(b, S) {
    const g = b.y0, c = (h) => cl(h), v = c(VERDE), vc = c(VERDEC), vs = c(VERDES), p = c(PANNA), le = c(LEGNO), sa = c(SATIN), tet = c(0xcfc6b8), y = (k) => g + quotaP(k);
    const F = banco(S, TA, TU, TN);                                               // fronte sud
    const O = banco(S, tP(0, -TD), [TN[0], TN[1]], [-TU[0], -TU[1]]);            // fianco di ponente, da nord a sud
    const E = banco(S, tP(27.5, 0), [-TN[0], -TN[1]], TU);                       // fianco di levante, da sud a nord
    const top = g + TH;
    // corpo alto: telaio
    for (const [B, W, a, z] of [[F, TS, 2.1, TS - 1.1], [O, TD, 2.6, TD - 1.0]]) {
      B.box(0, a, -1.7, 0, g + TP, top, v, 'fe'); B.box(z, W, -1.7, 0, g + TP, top, v, 'fs');
      B.box(a, z, -1.7, 0, y(16), top, v, 'fb');                                  // coronamento
      for (let k = 0; k < 16; k++) {
        const fascia = FASCE.includes(k), y0 = y(k), alta = B === O && k >= 5;
        B.box(a, z, -1.7, 0, y0 - 0.28, y0, p, 'fab');                            // soletta
        if (fascia) B.box(a, z, -0.25, 0.03, y0 - 0.55, y0 + 1.15, vc, 'fab');
        else if (alta) B.box(a, z, -0.18, 0.06, y0 - 0.34, y0 + 1.02, p, 'fab');  // parapetti pieni e chiari verso ponente
        else { B.fronte(a, z, -0.06, y0, y0 + 0.98, vs); B.box(a, z, -0.09, 0, y0 + 0.98, y0 + 1.05, vc, 'fa'); }
      }
      const m = B === F ? 3 : 4; for (let i = 1; i < m; i++) { const s = a + (z - a) * i / m; B.box(s - 0.07, s + 0.07, -1.7, -0.28, g + TP, y(16), p, 'fse'); }   // setti tra gli alloggi
    }
    for (const s of [0, TS]) F.box(s - 0.1, s + 0.12, -0.12, 0.09, g + TP, top + 0.05, p, 'fsea');   // spigoli chiari
    F.box(2.1, TS - 1.1, -0.1, 0.05, top - 0.14, top + 0.05, p, 'fa'); O.box(0, TD, -0.1, 0.05, top - 0.14, top + 0.05, p, 'fa');
    const Nn = banco(S, tP(TS, -TD), [-TU[0], -TU[1]], [-TN[0], -TN[1]]);        // fronte nord, da levante a ponente
    Nn.fronte(0, TS, 0, y(16), top, v); for (const k of FASCE) Nn.box(0, TS, 0, 0.12, y(k) - 0.3, y(k) + 1.0, v, 'fab');
    Nn.box(TS - 1.2, TS, 0, 0.1, g + TP, top, v, 'fs'); Nn.box(0, 1.2, 0, 0.1, g + TP, top, v, 'fe');
    const lv = banco(S, tP(TS, 0), [-TN[0], -TN[1]], TU);                         // fianco di levante del corpo alto: spunta sopra e davanti all'altro
    lv.fronte(0, 3.9, 0, g + TP, top, v); lv.fronte(3.9, TD, 0, g + TB, top, v);
    F.piano(0, TS, -TD, 0, top - 1.3, tet);
    for (const [s0, s1, t0, t1, h] of [[3, 5.4, -9, -6.5, 1.5], [9.5, 13.2, -14, -9.5, 2.2]]) F.box(s0, s1, t0, t1, top - 1.3, top - 1.3 + h, tet, 'frsea');
    // corpo basso: fessura delle scale rivestita di legno
    F.fronte(TS, 17.6, -6.2, g + TP, g + TB, le); F.fianco(17.6, -6.2, -3.7, g + TP, g + TB, p); F.fianco(TS + 0.02, -6.2, -3.7, g + TP, g + TB, le);
    for (let k = 0; k < 15; k++) {
      F.box(TS, 17.6, -6.2, -4.3, y(k) - 0.22, y(k), p, 'fab'); F.box(TS, 17.6, -4.42, -4.34, y(k) + 0.02, y(k) + 0.95, le, 'f');
      if (k < 14) S.quad(F.P(14.3, -5.4, y(k)), F.P(14.3, -6.1, y(k)), F.P(17.3, -6.1, y(k + 1) - 0.2), F.P(17.3, -5.4, y(k + 1) - 0.2), p);   // rampa
    }
    // frangisole satinati: a ogni piano qualcuno è aperto e si vede la vetrata scura
    for (let k = 0; k < 15; k++) {
      F.box(17.6, 27.5, -3.75, -3.35, y(k) - 0.2, y(k), p, 'fab');
      for (let i = 0; i < 9; i++) { if (i === 0 && k % 3 !== 1 || i === 2 && k % 4 !== 2 || (i * 7 + k * 5) % 11 === 0) continue; const s = 17.75 + i * 1.08; F.fronte(s, s + 0.92, -3.45, y(k) + 0.03, y(k + 1) - 0.25, (i + k) % 3 ? sa : c(0x8fada9)); }
    }
    // terrazze verso il porto, sfalsate piano per piano
    for (let k = 1; k < 15; k++) {
      const e = 3.1 + (k % 2 ? 0.55 : 0) + (k > 9 ? 0.25 : 0), a = 3.9, z = k % 2 ? 16.6 : 14.4;
      E.box(a, z, 0, e, y(k) - 0.24, y(k), p, 'fseab');
      E.fronte(a + 0.05, z - 0.05, e - 0.06, y(k), y(k) + 1.02, vc); E.fianco(a + 0.05, 0, e - 0.06, y(k), y(k) + 1.02, vc); E.fianco(z - 0.05, 0, e - 0.06, y(k), y(k) + 1.02, vc);
    }
    // terrazza in cima: soletta che copre anche gli sbalzi, parapetto alto di vetro
    const yb = g + TB; F.box(TS, 31.2, -TD, -3.3, yb - 0.3, yb, p, 'fseab'); F.fronte(TS, 31.15, -3.4, yb, yb + 2.2, vc); E.fronte(3.4, TD, 3.6, yb, yb + 2.2, vc); F.fronte(TS, 31.15, -TD + 0.1, yb, yb + 2.2, vc);
    F.box(TS, 31.2, -3.44, -3.34, yb + 2.2, yb + 2.3, p, 'fa');
    for (const s of [17.4, 20.8, 24.2, 27.6]) F.box(s, s + 0.08, -3.45, -3.36, yb, yb + 2.2, p, 'fse');
    F.box(18.5, 24, -14.5, -9, yb, yb + 2.6, tet, 'frsea');
    // atrio al piede: pensilina chiara tutt'attorno
    F.box(-0.4, 27.9, -TD - 0.4, 0.5, g + TP - 0.35, g + TP, p, 'fserab');
  },
};

export const PORTO = {
  osm203050553: TORRE,
};

// ---------------------------------------------------------------- da lontano: i volumi giusti al posto della scatola sulla pianta
const piatto = (L) => L.flatMap((q) => q);
export const LONTANI = [
  { p: [-2112, 3140], corpi: [
    [piatto([tP(0, 0), tP(TS, 0), tP(TS, -TD), tP(0, -TD)]), 1.9, 66.9, 0x5f9f9c, 0xcfc6b8],
    [piatto([tP(TS, -3.7), tP(30.8, -3.7), tP(30.8, -TD), tP(TS, -TD)]), 1.9, 59.2, 0xa4beb8, 0xcfc6b8],
  ] },
];
