// Oggetti dalle fonti aperte (gt56): arredo minuto di OpenStreetMap (idranti, fontanelle, specchi, cippi, edicole...),
// tralicci, pali e funi di elettrodotti e funivia del carbone, cupole, cuspidi e frontoni dei luoghi simbolo.
// I dati li prepara tools/fonti_extra.py. L'arredo è a istanze come il resto; le strutture finiscono nella stessa mesh dei
// muri del riquadro: nessuna chiamata di disegno e nessuno shader in più.
import * as THREE from 'three';

export const TIPO0 = 43;   // primo tipo nuovo dell'arredo: in coda a PROP_T, stesso ordine di TIPI in tools/fonti_extra.py
const at = (g, x, y, z) => g.translate(x, y, z);
const cyl = (r0, r1, h, x, y, z, n = 8) => at(new THREE.CylinderGeometry(r0, r1, h, n), x, y + h / 2, z);
const bx = (w, h, d, x, y, z) => at(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z);

// merge() di js/models.js converte i colori in lineare due volte (THREE.Color lo fa già da sé): i toni medi escono quasi neri.
// Qui si parte da un colore schiarito quanto basta perché in scena torni quello scritto.
const hx = (h) => '#' + [1, 3, 5].map((i) => Math.round(255 * Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 1 / 2.2)).toString(16).padStart(2, '0')).join('');
export function fontiProps(G, merge) {
  const L = [
    [[cyl(.11, .13, .75, 0, 0, 0), '#b3261e'], [cyl(.05, .13, .12, 0, .75, 0), '#b3261e'], [bx(.38, .1, .1, 0, .48, 0), '#d8d4c8']],                                             // idrante a colonna
    [[bx(.34, 1.05, .3, 0, 0, 0), '#3f5a45'], [bx(.4, .1, .36, 0, 1.05, 0), '#34493a'], [bx(.05, .05, .16, 0, .78, .2), '#b08d3c'], [bx(.44, .12, .4, 0, 0, .34), '#8d8a82']],      // fontanella in ghisa
    [[cyl(.035, .035, 2.7, 0, 0, 0, 5), '#9a9da1'], [at(new THREE.CylinderGeometry(.42, .42, .06, 16).rotateX(Math.PI / 2), 0, 2.5, .05), '#c8431e'], [at(new THREE.CylinderGeometry(.36, .36, .02, 16).rotateX(Math.PI / 2), 0, 2.5, .09), '#aebfc9']],   // specchio stradale
    [[bx(.9, 1.2, .35, 0, 0, 0), '#9aa39c'], [bx(.94, .06, .4, 0, 1.2, 0), '#868f88'], [bx(.02, 1.0, .01, 0, .1, .18), '#6f7772']],                                                 // armadio di rete
    [[bx(.34, .62, .22, 0, 0, 0), '#e9e6dc'], [at(new THREE.CylinderGeometry(.17, .17, .22, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), 0, .62, 0), '#e9e6dc'], [bx(.24, .2, .01, 0, .32, .112), '#2b2b2b']],   // cippo chilometrico
    [[bx(.95, .1, .95, 0, 0, 0), '#77797b'], [bx(.06, 2.2, .06, -.42, 0, -.42), '#b3261e'], [bx(.06, 2.2, .06, .42, 0, -.42), '#b3261e'], [bx(.95, .14, .95, 0, 2.2, 0), '#b3261e'], [bx(.8, 2.0, .03, 0, .15, -.42), '#a9c3cf'], [bx(.35, .55, .2, 0, 1.0, -.3), '#8d9094']],   // telefono pubblico
    [[bx(.42, .7, .3, 0, .75, 0), '#b3261e'], [cyl(.05, .05, .75, 0, 0, 0, 6), '#55585c'], [bx(.3, .03, .02, 0, 1.28, .15), '#1c1c1c']],                                              // buca delle lettere
    [[bx(.08, 2.0, .08, -.62, 0, 0), '#6b4d33'], [bx(.08, 2.0, .08, .62, 0, 0), '#6b4d33'], [bx(1.2, .85, .05, 0, 1.0, 0), '#e4dcc4'], [bx(1.5, .08, .4, 0, 2.0, 0), '#6b4d33']],     // pannello informativo
    [[bx(.95, 1.1, .6, 0, 0, 0), '#d9cdb6'], [bx(.8, .9, .12, 0, 1.1, -.2), '#d9cdb6'], [bx(.14, .9, .45, -.36, 1.1, 0), '#d9cdb6'], [bx(.14, .9, .45, .36, 1.1, 0), '#d9cdb6'], [bx(1.1, .12, .75, 0, 2.0, 0), '#a85a40'], [cyl(.09, .13, .5, 0, 1.15, .02, 8), '#7fa3c4']],   // edicola votiva
    [[bx(1.1, .25, .7, 0, 0, 0), '#a7a297'], [bx(.8, 1.5, .28, 0, .25, 0), '#d3cec2'], [bx(.55, .7, .01, 0, .85, .146), '#8d8779']],                                                  // lapide
    [[bx(1.8, .06, .75, 0, .72, 0), '#7a5532'], [bx(1.8, .05, .28, 0, .42, .68), '#7a5532'], [bx(1.8, .05, .28, 0, .42, -.68), '#7a5532'], [bx(.08, .72, 1.4, -.65, 0, 0), '#5d4026'], [bx(.08, .72, 1.4, .65, 0, 0), '#5d4026']],   // tavolo da picnic
    [[bx(.9, 1.85, .8, 0, 0, 0), '#2f4f7d'], [bx(.6, 1.1, .02, -.08, .6, .405), '#c7d6df'], [bx(.14, .4, .02, .33, .8, .405), '#1c1c1c']],                                              // distributore automatico
    [[bx(.42, 1.55, .28, 0, 0, 0), '#e9ebec'], [bx(.3, .3, .01, 0, 1.1, .146), '#1f6f8a'], [bx(.42, .12, .29, 0, 0, 0), '#3f7f4a']],                                                 // colonnina di ricarica
    [[cyl(.9, 1.1, .8, 0, 0, 0, 10), '#a7a297'], [cyl(.42, .55, 4.6, 0, .8, 0, 10), '#c22a20'], [cyl(.62, .62, .1, 0, 5.4, 0, 10), '#c22a20'], [cyl(.25, .25, .6, 0, 5.5, 0, 8), '#ff5a48'], [cyl(.05, .34, .3, 0, 6.1, 0, 8), '#c22a20']],   // fanale rosso
    null,
    [[bx(.7, .4, .7, 0, 0, 0), '#a7a297'], [bx(.14, 2.2, .14, 0, .4, 0), '#6b5a48'], [bx(.95, .14, .13, 0, 1.75, 0), '#6b5a48']],                                                     // croce
    [[cyl(.04, .04, 2.6, 0, 0, 0, 6), '#55585c'], [bx(.45, .6, .04, 0, 2.0, 0), '#e8b020'], [bx(.36, .5, .05, 0, 1.2, 0), '#e9ebec']],                                                // palina della fermata
  ];
  L[14] = [[cyl(.9, 1.1, .8, 0, 0, 0, 10), '#a7a297'], [cyl(.42, .55, 4.6, 0, .8, 0, 10), '#1f7a45'], [cyl(.62, .62, .1, 0, 5.4, 0, 10), '#1f7a45'], [cyl(.25, .25, .6, 0, 5.5, 0, 8), '#7dffb0'], [cyl(.05, .34, .3, 0, 6.1, 0, 8), '#1f7a45']];   // fanale verde
  L.forEach((l, i) => { G[TIPO0 + i] = [{ geo: merge(l.map(([g, c]) => [g, hx(c)])), colored: false }]; });
}
// abbattibili: [modo, raggio urto, rallentamento, metà altezza, lunghezza]; edicole, lapidi, croci e fanali invece fermano l'auto
export function fontiUrti(B) {
  const T = TIPO0; B[T] = ['fly', .2, .03, .4, 0]; B[T + 1] = ['fly', .28, .05, .5, 0]; B[T + 2] = ['topple', .12, .02, 0, 2.7]; B[T + 3] = ['fly', .5, .05, .6, 0]; B[T + 4] = ['fly', .22, .02, .35, 0];
  B[T + 5] = ['topple', .5, .05, 0, 2.3]; B[T + 6] = ['fly', .25, .02, .7, 0]; B[T + 7] = ['topple', .6, .03, 0, 2]; B[T + 10] = ['fly', .8, .04, .4, 0]; B[T + 11] = ['topple', .5, .06, 0, 1.8]; B[T + 12] = ['topple', .25, .03, 0, 1.5]; B[T + 16] = ['topple', .12, .02, 0, 2.6];
}
export const FERMI = { 8: .6, 9: .6, 13: 1.05, 14: 1.05, 15: .35 };   // tipo - TIPO0 -> raggio

// strutture del riquadro (d.ft) dentro la mesh dei muri. quad/prism/post sono quelli di buildWalls
export function buildFonti(t, d, { quad, prism, post, tri, ground, lin }) {
  const ZN = [.50, .53, .55], CA = [.13, .14, .15];
  const asta = (a, b, s, col) => {   // trave tra due punti qualsiasi: due facce in croce, viste da ogni lato
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz);
    const u = h > .01 ? [-dz / h * s, 0, dx / h * s] : [s, 0, 0], l = Math.hypot(dx, dy, dz) || 1;
    const v = [(dy * u[2]) / l, (dz * u[0] - dx * u[2]) / l, (-dy * u[0]) / l];
    for (const w of [u, v]) quad([a[0] - w[0], a[1] - w[1], a[2] - w[2]], [b[0] - w[0], b[1] - w[1], b[2] - w[2]], [b[0] + w[0], b[1] + w[1], b[2] + w[2]], [a[0] + w[0], a[1] + w[1], a[2] + w[2]], col);
  };
  for (const f of d.ft || []) {
    const k = f[0];
    if (k === 'T' || k === 'F') {   // traliccio: quattro montanti rastremati, controventi, mensole di traverso alla linea
      const [, x, z, g, top, a] = f, H = top - g, w0 = k === 'T' ? Math.min(3.2, 1.2 + H * .06) : 1.6, w1 = k === 'T' ? .45 : .7, sx = Math.cos(a), sz = -Math.sin(a), fx = Math.sin(a), fz = Math.cos(a);
      const P = (i, r) => { const w = w0 + (w1 - w0) * r, p = i === 0 || i === 3 ? -1 : 1, q = i < 2 ? -1 : 1; return [x + sx * p * w + fx * q * w, g + H * r - (r === 0 ? .6 : 0), z + sz * p * w + fz * q * w]; };
      const n = Math.max(3, Math.round(H / 5));
      for (let i = 0; i < 4; i++) { asta(P(i, 0), P(i, 1), .09, ZN); for (let q = 0; q < n; q++) asta(P(i, q / n), P((i + 1) % 4, (q + 1) / n), .045, ZN); }
      for (const [yy, r] of k === 'T' ? [[top - 3, 3.6], [top - 6, 3.6]] : [[top - .6, 3.0]]) asta([x - sx * r, yy, z - sz * r], [x + sx * r, yy, z + sz * r], .14, ZN);
      t.coll.push({ c: [x, z, w0 * 1.25] });
    } else if (k === 'P') {
      const [, x, z, g, top, a] = f, sx = Math.cos(a), sz = -Math.sin(a);
      post(x, z, .16, g - .4, top, [.60, .59, .56]); asta([x - sx * 1.6, top - .5, z - sz * 1.6], [x + sx * 1.6, top - .5, z + sz * 1.6], .08, ZN); t.coll.push({ c: [x, z, .25] });
    } else if (k === 'C') {         // tratto di funi parallele
      const [, xa, za, ya, xb, zb, yb, n, nx, nz] = f;
      for (let i = 0; i < n; i++) { const o = n > 1 ? i / (n - 1) * 2 - 1 : 0; asta([xa + nx * o, ya, za + nz * o], [xb + nx * o, yb, zb + nz * o], .035, CA); }
    } else if (k === 'O') {         // cupola: tamburo basso, calotta e lanternino
      const [, x, z, y, r, h, c] = f, col = lin(c), N = 16, M = 5, wall = [.80, .76, .68];
      const R = (i, j) => { const e = j / M * Math.PI / 2, q = i / N * Math.PI * 2; return [x + Math.cos(q) * Math.cos(e) * r, y + .6 + Math.sin(e) * h, z + Math.sin(q) * Math.cos(e) * r]; };
      for (let i = 0; i < N; i++) {
        const a = R(i, 0), b = R(i + 1, 0); quad([a[0], y - .2, a[2]], [b[0], y - .2, b[2]], b, a, wall);
        for (let j = 0; j < M; j++) { const s = i % 2 ? 1 : .93, cc = col.map((v) => v * s); if (j < M - 1) quad(R(i, j), R(i + 1, j), R(i + 1, j + 1), R(i, j + 1), cc); else tri(R(i, j), R(i + 1, j), R(i, M), cc); }
      }
      const l = Math.max(.25, r * .16); post(x, z, l, y + .5 + h, y + .6 + h + l * 3, wall); post(x, z, l * .4, y + .6 + h + l * 3, y + .6 + h + l * 5, col);
    } else if (k === 'A') {         // cuspide a otto spicchi
      const [, x, z, y, r, h, c] = f, col = lin(c), N = 8, V = (i) => [x + Math.cos((i + .5) * Math.PI / 4) * r * 1.08, y, z + Math.sin((i + .5) * Math.PI / 4) * r * 1.08];
      for (let i = 0; i < N; i++) tri(V(i), V(i + 1), [x, y + h, z], col.map((v) => v * (i % 2 ? 1 : .9)));
    } else if (k === 'M') {         // frontone: triangolo davanti, falde dietro
      const [, xa, za, xb, zb, y, h, ix, iz, c] = f, col = lin(c), lite = col.map((v) => Math.min(1, v * 1.15)), mx = (xa + xb) / 2, mz = (za + zb) / 2, o = -.2;
      const A = [xa + ix * o, y, za + iz * o], B = [xb + ix * o, y, zb + iz * o], T = [mx + ix * o, y + h, mz + iz * o], A1 = [xa + ix, y, za + iz], B1 = [xb + ix, y, zb + iz], T1 = [mx + ix, y + h, mz + iz];
      tri(A, B, T, col); tri(A1, B1, T1, col); quad(A, T, T1, A1, lite); quad(B, T, T1, B1, lite);
    }
  }
}
