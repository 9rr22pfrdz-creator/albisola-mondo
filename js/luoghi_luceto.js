// Luceto disegnata a mano dal vero (gt87): il ponte grande sul Sansobbia con la doppia ringhiera e il passaggio pedonale verso il mare, il ponte strallato per Grana col pilone
// ad A, la chiesa moderna col sagrato e la scalinata, il casale dalle lunette, la villa con la loggia, il capannone mai finito, gli oggetti lungo la via.
// Misure dalla carta regionale e dalle foto. Assi: s metri lungo il pezzo, t di traverso, y quota assoluta. Impalcati, prati e scalinata percorribile stanno nei riquadri (tools/ponti.py).
import { asse } from './luoghi_centro.js?v=gt101';
import { TR } from './trame.js?v=gt101';

const PI = Math.PI, sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k], impalcato = (S, id) => (S.d.br || []).find((b) => b.id === id);
function quota(br) { const p = br.p, s = [0]; for (let k = 3; k < p.length; k += 3) s.push(s[s.length - 1] + Math.hypot(p[k] - p[k - 3], p[k + 2] - p[k - 1])); return (q) => { let i = 0; while (i < s.length - 2 && s[i + 1] < q) i++; const f = Math.max(0, Math.min(1, (q - s[i]) / (s[i + 1] - s[i] || 1))); return p[i * 3 + 1] * (1 - f) + p[i * 3 + 4] * f; }; }
const capi = (br) => { const p = br.p, n = p.length; return [[p[0], p[2]], [p[n - 3], p[n - 1]]]; };
// trave a sezione rettangolare che segue la quota; o.s = si vede il sotto, o.d = il dietro
function trave(F, y, s0, s1, t0, t1, a, b, c, o = { s: 1, d: 1 }, passo = 10) {
  const n = Math.max(1, Math.ceil((s1 - s0) / passo)), { S, P } = F, q = S.quad;
  for (let i = 0; i < n; i++) {
    const u = s0 + (s1 - s0) * i / n, v = s0 + (s1 - s0) * (i + 1) / n, yu = y(u), yv = y(v);
    if (!o.piatto) q(P(u, t1, yu + a), P(v, t1, yv + a), P(v, t1, yv + b), P(u, t1, yu + b), c); q(P(u, t0, yu + b), P(v, t0, yv + b), P(v, t1, yv + b), P(u, t1, yu + b), c);
    if (o.d) q(P(u, t0, yu + a), P(v, t0, yv + a), P(v, t0, yv + b), P(u, t0, yu + b), c); if (o.s) q(P(u, t0, yu + a), P(v, t0, yv + a), P(v, t1, yv + a), P(u, t1, yu + a), sc(c, .75));
  }
}
const urtoLungo = (S, F, y, s0, s1, t, h, hw = .1) => { const n = Math.max(1, Math.ceil((s1 - s0) / 12)); for (let i = 0; i < n; i++) { const u = s0 + (s1 - s0) * i / n, v = s0 + (s1 - s0) * (i + 1) / n, a = F.P(u, t, 0), b = F.P(v, t, 0), ya = y(u) + h, yb = y(v) + h; S.coll.push({ seg: [a[0], a[2], b[0], b[2]], y: Math.min(ya, yb) - h - .3, h: h + .3, ya, yb, hw }); } };
const paloUrto = (S, x, z, r) => S.coll.push({ c: [x, z, r] });
// blocco pieno: pianta [x, z, …]
const blocco = (S, r, y0, y1) => { const X = r.filter((_, i) => !(i % 2)), Z = r.filter((_, i) => i % 2); S.coll.push({ r, bb: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], y0, y1 }); };
const inPianta = (F, s0, s1, t0, t1) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].flatMap(([s, t]) => { const p = F.P(s, t, 0); return [p[0], p[2]]; });
// tubo fra due punti nello spazio, n facce
function tubo(S, a, b, r0, r1, c, n = 6) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, w = d.map((v) => v / L), e = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0], X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let u = X(e, w); const lu = Math.hypot(...u); u = u.map((v) => v / lu); const v = X(w, u), P = (o, r, i) => { const f = (i + .5) / n * 2 * PI, k = Math.cos(f) * r, m = Math.sin(f) * r; return [0, 1, 2].map((j) => o[j] + u[j] * k + v[j] * m); };
  for (let i = 0; i < n; i++) S.quad(P(a, r0, i), P(a, r0, i + 1), P(b, r1, i + 1), P(b, r1, i), c);
}
function giro(S, x, z, r0, y0, r1, y1, c, n = 12) { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, P = (r, t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; if (r1 < .001) S.tri(P(r0, b, y0), P(r0, a, y0), P(0, 0, y1), c); else S.quad(P(r0, b, y0), P(r0, a, y0), P(r1, a, y1), P(r1, b, y1), c); } }
// cartello su palo, faccia lungo s (v = -1/1: verso da cui si legge): 'q' quadrato blu delle strisce, 't' triangolo di pericolo, 'l' limite tondo
function cartello(F, s, t, y, v, tipo, h = 2.7) {
  const { S } = F, l = S.lin, G = l(0x9aa0a4), P = (a, b, e) => F.P(s + v * e, t + a, y + h + b), piatto = (q, e, c) => { for (let i = 1; i + 1 < q.length; i++) S.tri(P(q[0][0], q[0][1], e), P(q[i][0], q[i][1], e), P(q[i + 1][0], q[i + 1][1], e), c); }, tondo = (r, n = 12) => [...Array(n)].map((_, i) => [Math.cos(i / n * 2 * PI) * r, Math.sin(i / n * 2 * PI) * r]);
  S.trama(TR.metallo); F.box(s - .03, s + .03, t - .03, t + .03, y, y + h + .3, G, { d: 1 }); S.trama(0);
  const omino = (e, k, c) => { piatto(tondo(.05 * k, 6).map(([a, b]) => [a, b + .17 * k]), e, c); piatto([[-.05 * k, .1 * k], [.05 * k, .1 * k], [.13 * k, -.2 * k], [.05 * k, -.2 * k], [0, -.05 * k], [-.07 * k, -.2 * k], [-.14 * k, -.2 * k]], e, c); };
  if (tipo === 'q') { const q = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]]; piatto(q(.32), .04, l(0xf0f0ec)); piatto(q(.3), .045, l(0x1f58a8)); piatto(q(.32), -.04, l(0x8d9296)); piatto([[-.23, -.2], [.23, -.2], [0, .22]], .05, l(0xf0f0ec)); omino(.055, .75, l(0x1c1c1c)); }
  else if (tipo === 't') { const q = (r) => [[-r, -r * .58], [r, -r * .58], [0, r * 1.15]]; piatto(q(.42), .04, l(0xb8262a)); piatto(q(.42), -.04, l(0x8d9296)); piatto(q(.29), .045, l(0xf0f0ec)); omino(.05, .8, l(0x1c1c1c)); }
  else { piatto(tondo(.3), .04, l(0xb8262a)); piatto(tondo(.3), -.04, l(0x8d9296)); piatto(tondo(.22), .045, l(0xf0f0ec)); const N = l(0x1c1c1c), b = (x0, x1, y0, y1) => piatto([[x0 * v, y0], [x1 * v, y0], [x1 * v, y1], [x0 * v, y1]], .05, N); for (const k of [-.11, -.005, .095]) b(-.12, -.02, k, k + .025); b(-.045, -.02, -.11, .12); b(.02, .12, -.11, -.085); b(.02, .12, .095, .12); b(.02, .045, -.11, .12); b(.095, .12, -.11, .12); }   // 30
  const p = F.P(s, t, 0); paloUrto(S, p[0], p[2], .06);
}

// ------------------------------------------------------------------ ponte grande sul Sansobbia
// La strada non sta in mezzo: dalla parte del mare il cordolo, una ringhiera, il passaggio pedonale di due metri e la ringhiera di fuori; a monte un marciapiedino di cemento e una
// ringhiera sola. t = 0 e' il mezzo dell'impalcato, la mezzeria della strada sta a RM. Le righe nelle foto erano gialle per un cantiere: qui sono bianche, come di norma
const RM = -.4, RIGA = 0xe6e6e0;
// ringhiera di ferro verniciato: montanti quadri ogni due metri, corrimano e un secondo corrente subito sotto, corrente basso, bacchette fitte messe di spigolo
function ringhiera(F, y, s0, s1, t, c, bac, passo = 2) {
  const { S, P } = F, n = Math.max(1, Math.round((s1 - s0) / passo)), L = (s1 - s0) / n, m = Math.max(1, Math.round(L / bac)), c2 = sc(c, .86), W = .014;
  S.trama(TR.metallo);
  trave(F, y, s0, s1, t - .035, t + .035, 1.03, 1.09, c); trave(F, y, s0, s1, t - .02, t + .02, .86, .9, c, { d: 1 }); trave(F, y, s0, s1, t - .02, t + .02, .1, .14, c, { d: 1 });
  for (let i = 0; i <= n; i++) {
    const s = s0 + L * i, yy = y(s); for (const k of [-.045, .045]) { F.pan(s - .045, s + .045, yy - .02, yy + 1.03, t + k, c); S.quad(P(s + k, t - .045, yy - .02), P(s + k, t + .045, yy - .02), P(s + k, t + .045, yy + 1.03), P(s + k, t - .045, yy + 1.03), c); } if (i === n) break;
    for (let k = 1; k < m; k++) { const q = s + L * k / m, yq = y(q), v = k % 2 ? W : -W; S.quad(P(q - W, t - v, yq + .13), P(q + W, t + v, yq + .13), P(q + W, t + v, yq + .87), P(q - W, t - v, yq + .87), c2); }
  }
  S.trama(0); urtoLungo(S, F, y, s0, s1, t, 1.08);
}
function guardrail(F, y, s0, s1, t, v) {
  const { S } = F, c = S.lin(0xa9adac), q = (a, b, ta, tb) => S.quad(F.P(s0, t + v * ta, y(s0) + a), F.P(s1, t + v * ta, y(s1) + a), F.P(s1, t + v * tb, y(s1) + b), F.P(s0, t + v * tb, y(s0) + b), c); S.trama(TR.metallo);
  q(.45, .52, 0, .08); q(.52, .59, .08, .02); q(.59, .66, .02, .08); q(.66, .74, .08, 0); const n = Math.max(1, Math.round((s1 - s0) / 2)); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; F.box(s - .05, s + .05, t - v * .02 - .04, t - v * .02 + .04, y(s) - .5, y(s) + .7, sc(c, .85), { d: 1 }); } S.trama(0); urtoLungo(S, F, y, s0, s1, t, .74);
}
function pertini(S) {
  const br = impalcato(S, 28306424); if (!br || !br.mr) return; const [a, b] = capi(br), F = asse(S, a, b, [a[0] + 30, a[1] + 80]), y = quota(br), L = F.L, l = S.lin;
  const CEM = l(0x9a958b), CE2 = l(0x857f75), PAV = l(0x726f6a), CO = l(0xb3aa9b), FE = l(0xbdb6a7), GI = l(RIGA), M = 5, N = -5, h = br.mr[2], cM = br.mr[0], cN = -br.mr[1], G0 = 7.2, G1 = 125.4;   // M bordo a mare, N a monte
  const terra = (s, t) => { const p = F.P(s, t, 0); return S.ground(p[0], p[2]); };
  // soletta, travi di bordo, travi sotto
  S.trama(TR.consumato); trave(F, y, G0, G1, N, M, -.5, -.02, CEM); trave(F, y, G0, G1, M - .02, M + .2, -.62, h + .02, CEM); trave(F, y, G0, G1, N - .2, N + .02, -.62, h + .02, CEM); for (const t of [-3.6, -1.2, 1.2, 3.6]) trave(F, y, G0, G1, t - .28, t + .28, -1.55, -.5, CE2, { s: 1, d: 1 }, 30);
  // pile a lama coi rostri tondi e il pulvino
  for (const e of [[-790, -366.9], [-808.1, -355.8], [-826.2, -344.7], [-844.3, -333.5]]) {
    const s = (e[0] - a[0]) * F.u[0] + (e[1] - a[1]) * F.u[1], g = Math.min(terra(s, -3), terra(s, 0), terra(s, 3)) - 1, Y = y(s) - 1.55, q = []; for (const [k, t] of [[1, 3.2], [-1, -3.2]]) for (let i = 0; i <= 4; i++) { const f = PI * i / 4; q.push([s + Math.cos(f) * .5 * k, t + Math.sin(f) * .5 * k]); }
    S.trama(TR.cemento); q.forEach((p, i) => { const r = q[(i + 1) % q.length]; S.quad(F.P(...p, g), F.P(...r, g), F.P(...r, Y - .7), F.P(...p, Y - .7), CE2); }); F.box(s - .7, s + .7, -4.3, 4.3, Y - .7, Y, CEM, { s: 1, d: 1 }); blocco(S, q.flatMap((p) => { const r = F.P(...p, 0); return [r[0], r[2]]; }), g, Y);
  }
  // spalle: piene fino a terra da una parte e dall'altra, coi fianchi
  for (const [s0, s1, s2] of [[0, G0 + .3, G0 + .3], [G1 - .3, L, G1 - .3]]) { S.trama(TR.cemento); const n = 3; for (const t of [N - .2, M + .2]) for (let i = 0; i < n; i++) { const u = s0 + (s1 - s0) * i / n, v = s0 + (s1 - s0) * (i + 1) / n, gu = Math.min(terra(u, t), terra(u, t * 1.3)) - .6, gv = Math.min(terra(v, t), terra(v, t * 1.3)) - .6; S.quad(F.P(u, t, gu), F.P(v, t, gv), F.P(v, t, y(v) + .02), F.P(u, t, y(u) + .02), CE2); }
    const g = Math.min(terra(s2, N), terra(s2, 0), terra(s2, M)) - 1.2; S.quad(F.P(s2, N - .2, g), F.P(s2, M + .2, g), F.P(s2, M + .2, y(s2)), F.P(s2, N - .2, y(s2)), CEM); blocco(S, inPianta(F, s0 + .2, s1, N, M), g, Math.min(y(s0), y(s1)) - .35); }
  // cordolo e passaggio pedonale a mare, cordolo e marciapiedino di cemento a monte
  S.trama(TR.cemento); trave(F, y, G0, G1, cM, cM + .22, 0, h + .03, CO, { d: 1 }); trave(F, y, G0, G1, N, cN, 0, h + .02, CO, {}); trave(F, y, G0, G1, cN - .02, cN, 0, h + .02, CO, { d: 1 }); for (const s of [G0, G1]) { S.quad(F.P(s, cM, y(s)), F.P(s, M, y(s)), F.P(s, M, y(s) + h), F.P(s, cM, y(s) + h), CO); S.quad(F.P(s, N, y(s)), F.P(s, cN, y(s)), F.P(s, cN, y(s) + h), F.P(s, N, y(s) + h), CO); }
  S.trama(TR.asfalto); trave(F, y, G0, G1, cM + .22, M, 0, h + .015, PAV, { piatto: 1 });
  // righe: mezzeria doppia continua, margini, attraversamento a cinque strisce, giunto
  S.trama(0); const riga = (s0, s1, t, w) => { const K = [s0, ...[4.6, 7.2, 14.6, 32, 64.6, 91, 116.6, 123.6].filter((q) => q > s0 + .2 && q < s1 - .2), s1]; for (let i = 0; i + 1 < K.length; i++) { const u = K[i], v = K[i + 1]; S.quad(F.P(u, t - w, y(u) + .045), F.P(v, t - w, y(v) + .045), F.P(v, t + w, y(v) + .045), F.P(u, t + w, y(u) + .045), GI); } };
  const sA = (-830 - a[0]) * F.u[0] + (-342.5 - a[1]) * F.u[1];
  for (const [u, v] of [[.5, sA - 2.1], [sA + 2.1, L - .5]]) for (const t of [RM - .13, RM + .13]) riga(u, v, t, .055); riga(G0, G1, RM + 2.72, .05); riga(G0, G1, RM - 3.12, .05); for (let i = 0; i < 5; i++) riga(sA - 1.6, sA + 1.6, RM - .2 + (i - 2) * 1.08, .26);
  S.quad(F.P(G0 - .14, cN, y(G0) + .042), F.P(G0 + .14, cN, y(G0) + .042), F.P(G0 + .14, cM, y(G0) + .042), F.P(G0 - .14, cM, y(G0) + .042), l(0x2f2d2b));
  // ringhiere: dentro (col varco alle strisce), fuori, a monte
  const yh = (s) => y(s) + h, tI = RM + 3.3, tE = M - .06, tN = RM - 4.42;
  ringhiera(F, yh, G0 + .1, sA - 1.3, tI, FE, .17); ringhiera(F, yh, sA + 1.3, G1 - .1, tI, FE, .17); ringhiera(F, yh, G0 + .1, G1 - .1, tE, FE, .3); ringhiera(F, yh, G0 + .1, G1 - .1, tN, FE, .17);
  guardrail(F, y, .6, G0 - .2, RM + 3.05, -1); guardrail(F, y, .6, G0 - .2, RM - 3.75, 1);
  // pali della luce fra le due ringhiere, braccio corto verso la strada
  for (const e of [[-784.7, -365.3], [-804.5, -352.7], [-824.5, -340.5], [-844.5, -328.5], [-864, -316]]) { const s = (e[0] - a[0]) * F.u[0] + (e[1] - a[1]) * F.u[1], t = tI + .24, Y = yh(s), g = l(0x9da2a2), p = F.P(s, t, 0); S.trama(TR.metallo); tubo(S, F.P(s, t, Y), F.P(s, t, Y + 8.6), .08, .05, g, 6); F.box(s - .1, s + .1, t - .1, t + .1, Y, Y + .5, sc(g, .8), { d: 1 }); tubo(S, F.P(s, t, Y + 8.55), F.P(s, t - .8, Y + 8.8), .035, .035, g, 4); F.box(s - .15, s + .15, t - 1.35, t - .7, Y + 8.76, Y + 8.88, g, { s: 1, d: 1 }); S.trama(0); paloUrto(S, p[0], p[2], .09); }
  cartello(F, sA - 2.6, tI + .2, yh(sA), -1, 'q'); cartello(F, sA - 2.6, tN + .16, yh(sA), -1, 'q'); cartello(F, sA + 2.8, tI + .2, yh(sA), 1, 'q'); cartello(F, 19, tI + .2, yh(19), -1, 'l'); cartello(F, G0 + .6, tN + .16, yh(G0), -1, 't', 2.4); cartello(F, G1 - 3, tI + .2, yh(G1), 1, 't', 2.4);
}

// ------------------------------------------------------------------ ponte strallato per Grana: s dalla testa di via Poggi, t verso levante
function strallato(S) {
  const br = impalcato(S, 114407014); if (!br || !br.mano) return; const [a, b] = capi(br), F = asse(S, a, b, [a[0] + 30, a[1] - 10]), y = quota(br), l = S.lin, O = 7.3, E = O + 56, hw = 3.2;   // O = testata, E = fine dell'impalcato
  const CEM = l(0x9b968c), CE2 = l(0x827d73), BI = l(0xd5d8d4), GR = l(0xb9aa94), RU = l(0x9a6a4a), FE = l(0x8d9490), terra = (s, t) => { const p = F.P(s, t, 0); return S.ground(p[0], p[2]); };
  // impalcato d'acciaio e soletta, muretti di bordo con la ringhiera a tre tubi
  S.trama(TR.consumato); trave(F, y, O, E, -hw - .1, hw + .1, -.35, -.02, CEM); S.trama(TR.metallo); for (const t of [-2.6, 2.6]) trave(F, y, O, E, t - .16, t + .16, -1.15, -.35, sc(GR, .7), { s: 1, d: 1 }, 28); for (let s = O + 4; s < E - 2; s += 8) F.box(s - .12, s + .12, -2.44, 2.44, y(s) - .95, y(s) - .4, sc(GR, .6), { s: 1, d: 1 });
  for (const k of [-1, 1]) {
    const t = k * (hw - .02); S.trama(TR.cemento); trave(F, y, O - 1.5, E + 1.5, t - .14, t + .14, -.45, .38, CEM); S.trama(TR.metallo); for (const h of [.62, .84]) trave(F, y, O - 1.5, E + 1.5, t - .02, t + .02, h, h + .04, FE, { d: 1 }); trave(F, y, O - 1.5, E + 1.5, t - .035, t + .035, 1.05, 1.11, FE);
    const n = 30; for (let i = 0; i <= n; i++) { const s = O - 1.45 + (E - O + 2.9) * i / n; F.box(s - .03, s + .03, t - .03, t + .03, y(s) + .38, y(s) + 1.05, FE, { d: 1 }); } S.trama(0); urtoLungo(S, F, y, O - 1.5, E + 1.5, t, 1.1, .16);
  }
  // spalle di cemento
  for (const [s0, s1, s2] of [[O - 2.5, O + .5, O + .5], [E - .5, E + 2.5, E - .5]]) { const g = Math.min(terra(s2, -4), terra(s2, 0), terra(s2, 4), terra(s2 + (s2 < 30 ? 2.5 : -2.5), 0)) - 1.5; S.trama(TR.cemento); F.box(s0, s1, -hw - .35, hw + .35, g, Math.min(y(s0), y(s1)) - .4, CE2, { d: 1 }); blocco(S, inPianta(F, s0, s1, -hw - .35, hw + .35), g, Math.min(y(s0), y(s1)) - .5); }
  // pilone ad A: due gambe tonde coi piedi fuori dalla strada, cappello d'acciaio in cima
  const s0 = O - 2.4, cima = y(O) + 13.5; S.trama(TR.smalto);
  for (const k of [-1, 1]) { const g = terra(s0, k * 7.05), p = F.P(s0, k * 7.05, 0); tubo(S, F.P(s0, k * 7.05, g - .3), F.P(s0, k * .42, cima - .2), .38, .34, BI, 10); S.trama(TR.cemento); F.box(s0 - .75, s0 + .75, k * 7.05 - .75, k * 7.05 + .75, g - .8, g + .35, CEM, { d: 1 }); S.trama(TR.smalto); blocco(S, inPianta(F, s0 - .75, s0 + .75, k * 7.05 - .75, k * 7.05 + .75), g - .8, g + 3); }
  S.trama(TR.metallo); F.box(s0 - .75, s0 + .75, -.85, .85, cima - .55, cima - .05, RU, { s: 1, d: 1 }); F.box(s0 - .5, s0 + .5, -.6, .6, cima - .05, cima + .3, sc(RU, .85), { d: 1 });
  // strallo a traliccio: quattro correnti che si stringono alle punte, crociere sulle quattro facce, giunto a meta', scarpa arrugginita in basso
  const strallo = (A, B, w = .4) => {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d), u = d.map((v) => v / L), h = Math.hypot(u[0], u[2]), X = [u[2] / h, 0, -u[0] / h], Z = [u[1] * X[2], u[2] * X[0] - u[0] * X[2], -u[1] * X[0]], n = Math.round(L / 1.9);
    const R = (i) => { const f = i / n, k = w * Math.min(1, .25 + Math.min(f, 1 - f) * n * .4); return [[-k, -k], [k, -k], [k, k], [-k, k]].map(([p, q]) => [0, 1, 2].map((j) => A[j] + d[j] * f + X[j] * p + Z[j] * q)); }, lama = (p, q, r, c) => { S.quad([p[0] - X[0] * r, p[1], p[2] - X[2] * r], [q[0] - X[0] * r, q[1], q[2] - X[2] * r], [q[0] + X[0] * r, q[1], q[2] + X[2] * r], [p[0] + X[0] * r, p[1], p[2] + X[2] * r], c); S.quad([p[0], p[1] - r, p[2]], [q[0], q[1] - r, q[2]], [q[0], q[1] + r, q[2]], [p[0], p[1] + r, p[2]], c); };
    S.trama(TR.metallo); for (let i = 0; i < n; i++) { const p = R(i), q = R(i + 1), c = i > n - 2 ? RU : GR; for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; lama(p[k], q[k], .065, c); if ((i + k) % 2) lama(p[k], q[m], .026, c); else lama(p[m], q[k], .026, c); } if (i === n >> 1) for (let k = 0; k < 4; k++) lama(p[k], p[(k + 1) % 4], .09, RU); }
  };
  for (const k of [-1, 1]) {
    const T = F.P(s0, k * .5, cima - .3), sA = O - 13.7, g = terra(sA, k * 9.25), q = F.P(sA, k * 9.25, 0); strallo([T[0] - F.u[0] * .6, T[1], T[2] - F.u[1] * .6], F.P(sA, k * 9.25, g + .7)); S.trama(TR.cemento); F.box(sA - 1, sA + 1, k * 9.25 - .8, k * 9.25 + .8, g - .5, g + .55, CEM, { d: 1 }); blocco(S, inPianta(F, sA - 1, sA + 1, k * 9.25 - .8, k * 9.25 + .8), g - .5, g + 1.6);
    const sB = O + 27.5; strallo([T[0] + F.u[0] * .6, T[1], T[2] + F.u[1] * .6], F.P(sB, k * (hw + .28), y(sB) - .1)); S.trama(TR.metallo); F.box(sB - .6, sB + .5, Math.min(k * hw, k * (hw + .55)), Math.max(k * hw, k * (hw + .55)), y(sB) - .9, y(sB) + .1, RU, { s: 1, d: 1 });
  }
  // muretto curvo di sasso con la palma, nell'aiuola di ponente
  const c0 = [-1585.4, -1018.6], y0 = S.ground(...c0); S.trama(TR.incerta); const arc = [...Array(8)].map((_, i) => { const f = -PI * .98 + i / 7 * PI * 1.12; return [c0[0] + Math.cos(f) * 4.6, c0[1] + Math.sin(f) * 3.2]; });
  for (let i = 0; i < 7; i++) { const G = asse(S, arc[i], arc[i + 1], [2 * arc[i][0] - c0[0], 2 * arc[i][1] - c0[1]]), g = Math.min(S.ground(...arc[i]), S.ground(...arc[i + 1])) - .3; G.box(0, G.L, -.3, 0, g, y0 + .75, l(0xa79c8a), { d: 1 }); S.coll.push({ seg: [...arc[i], ...arc[i + 1]], y: g, h: 0, ya: y0 + .75, yb: y0 + .75, hw: .16 }); }
  S.trama(0); S.pianta(2, c0[0] - 2.2, c0[1] + 2.2, S.ground(c0[0] - 2.2, c0[1] + 2.2), .5, .42, .5, 1, 1); for (const [x, z, k] of [[-2.6, -1, 1.1], [-.6, -1.4, 1.3], [1.4, -.8, 1.1]]) S.pianta(5, c0[0] + x, c0[1] + z, S.ground(c0[0] + x, c0[1] + z), k, .75, k, x, .9);
}

// ------------------------------------------------------------------ attrezzi per le case
// tetto o piano su una pianta qualunque (ritaglio a orecchie), q = [[x, z], …]
function piano(S, q, y, c) {
  let A = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; A += p[0] * r[1] - r[0] * p[1]; }); const v = A > 0 ? [...q] : [...q].reverse(), X = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  for (let giri = 0; v.length > 2 && giri < 200; giri++) for (let i = 0; i < v.length; i++) { const a = v[(i + v.length - 1) % v.length], b = v[i], d = v[(i + 1) % v.length]; if (X(a, b, d) < -1e-6 || v.some((p) => p !== a && p !== b && p !== d && X(a, b, p) >= 0 && X(b, d, p) >= 0 && X(d, a, p) >= 0)) continue; S.tri([a[0], y, a[1]], [b[0], y, b[1]], [d[0], y, d[1]], c); v.splice(i, 1); break; }
}
const vert = (b) => [...Array(b.r.length / 2)].map((_, i) => [b.r[i * 2], b.r[i * 2 + 1]]);
const assi = (S, b) => (q) => { const l = S.lato(b, q); return asse(S, l.a, l.b, [l.a[0] + l.n[0], l.a[1] + l.n[1]]); };   // asse del lato q, t verso fuori
// parete con un vano ad arco passante: v = { s, w, y0, y1, r } (r = altezza della curva)
function pareteArco(F, s0, s1, y0, y1, t, v, c, sp = .3, N = 8) {
  const { S } = F, a = v.s - v.w / 2, b = v.s + v.w / 2, h = v.r ?? v.w / 2; F.pan(s0, a, y0, y1, t, c); F.pan(b, s1, y0, y1, t, c); if (v.y0 > y0) F.pan(a, b, y0, v.y0, t, c);
  const q = [...Array(N + 1)].map((_, i) => [v.s - Math.cos(PI * i / N) * v.w / 2, v.y1 - h + Math.sin(PI * i / N) * h]), k = sc(c, .82); for (let i = 0; i < N; i++) { const p = q[i], r = q[i + 1]; S.quad(F.P(p[0], t, p[1]), F.P(r[0], t, r[1]), F.P(r[0], t, y1), F.P(p[0], t, y1), c); S.quad(F.P(p[0], t, p[1]), F.P(r[0], t, r[1]), F.P(r[0], t - sp, r[1]), F.P(p[0], t - sp, p[1]), k); }
  for (const s of [a, b]) S.quad(F.P(s, t, v.y0), F.P(s, t - sp, v.y0), F.P(s, t - sp, v.y1 - h), F.P(s, t, v.y1 - h), k);
}
// finestra: vetro, telaio; scuri = 'c' chiusi, 'a' aperti ai lati, 'r' a ribalta mezza alzata
function finestra(F, s, w, y0, y1, o = {}) {
  const { S } = F, l = S.lin, t = .03, C = o.c || l(0x6b4431); S.trama(TR.vetro + (o.sera ?? .5)); if (o.scuri !== 'c') F.pan(s - w / 2, s + w / 2, y0, y1, t, l(0x2c3238));
  S.trama(TR.doghe); if (o.scuri === 'c') F.box(s - w / 2, s + w / 2, 0, .07, y0, y1, C); if (o.scuri === 'a') for (const k of [-1, 1]) F.box(k < 0 ? s - w : s + w / 2, k < 0 ? s - w / 2 : s + w, 0, .07, y0, y1, C);
  if (o.scuri === 'r') { const m = y0 + (y1 - y0) * .5; F.box(s - w / 2, s + w / 2, 0, .07, m, y1, C); S.quad(F.P(s - w / 2, .07, m), F.P(s + w / 2, .07, m), F.P(s + w / 2, .55, y0 + .22), F.P(s - w / 2, .55, y0 + .22), C); }
  S.trama(TR.liscio); if (o.scuri !== 'c' && o.tel !== 0) { const T = o.tel || l(0xd8d6cf); F.pan(s - .03, s + .03, y0, y1, t + .015, T); F.pan(s - w / 2, s + w / 2, y0 + (y1 - y0) * .5 - .025, y0 + (y1 - y0) * .5 + .025, t + .015, T); } if (o.dav) F.box(s - w / 2 - .08, s + w / 2 + .08, 0, .12, y0 - .07, y0, o.dav, { s: 1 });
}
function ringhieraBassa(F, y, s0, s1, t, h, c, urta = 1) { const { S } = F, n = Math.max(1, Math.round((s1 - s0) / 1.8)), y0 = () => y; S.trama(TR.metallo); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; F.box(s - .02, s + .02, t - .02, t + .02, y, y + h, c, { d: 1 }); } for (const k of [.35, .68, 1]) trave(F, y0, s0, s1, t - .018, t + .018, h * k - .04, h * k, c, { d: 1 }, 99); S.trama(0); if (urta) urtoLungo(S, F, y0, s0, s1, t, h); }

// ------------------------------------------------------------------ chiesa: aula di cemento a vista con due tetti stretti di lastre in croce, ala parrocchiale rosa, campanile a due lame
const SAG = 16.67;
function chiesa(b, S) {
  const l = S.lin, V = vert(b), L = assi(S, b), CEM = l(0xa19b8f), CE2 = l(0xb3ac9f), SCU = l(0x87817a), LAS = l(0x5d6164), BI = l(0xd9d8d2), RO = l(0xffd8c4), RO2 = l(0xe0b49e), g = 11.4, Y = 20.3, YR = 19.93;
  // ala rosa: lati 17-20, 0, 1
  S.trama(TR.consumato); for (const q of [18, 19, 20, 0, 1]) { const F = L(q); F.pan(0, F.L, g, YR, 0, RO); S.trama(TR.cemento); F.box(-.12, F.L + .12, -.2, .12, YR - .05, YR + .12, sc(RO, .7), { s: 1 }); S.trama(TR.consumato); }
  piano(S, [V[0], V[1], V[2], V[17], V[18], V[19], V[20]], YR, l(0x9b968c));
  { const F = L(17); S.trama(TR.consumato); F.pan(0, F.L, SAG - .4, YR, 0, RO); S.trama(TR.cemento); }
  { const F = L(18); S.trama(TR.consumato); F.box(.2, 4.6, 0, 1.1, 17.6, YR, RO, { s: 1 }); finestra(F, 2.6, 1.3, 14.9, 16.4, { tel: BI, sera: .3 }); finestra(F, 6, .8, 15.2, 16.3, { tel: BI, sera: .7 }); }
  { const F = L(20); for (const [s, k] of [[2.2, 1], [5.2, 0], [9, 1], [13, 0], [17.4, 1]]) { finestra(F, s, .95, 17.1, 18.5, { tel: BI, sera: s / 20 }); if (k) { S.trama(TR.metallo); S.quad(F.P(s - .6, .02, 18.75), F.P(s + .6, .02, 18.75), F.P(s + .6, .55, 18.45), F.P(s - .6, .55, 18.45), BI); } finestra(F, s, .95, 13.6, 14.9, { scuri: 'c', c: BI }); } }
  for (const q of [0, 1]) { const F = L(q); for (const s of q ? [3, 8, 13] : [3.4, 8.4]) { finestra(F, s, 1.1, 17.1, 18.5, { tel: BI, sera: s / 14 }); finestra(F, s, 1.1, 13.6, 14.9, { scuri: 'c', c: BI }); } }
  for (const [x, z] of [[-1201, -904.4], [-1201.8, -900.2], [-1186.6, -906.5]]) { const F = asse(S, [x, z], [x + .94, z - .34], [x + 1, z + 3]); S.trama(TR.consumato); F.box(-.45, .45, -.4, .4, YR, YR + 1.15, RO2, { d: 1 }); F.box(-.6, .6, -.55, .55, YR + 1.15, YR + 1.4, l(0xb3a08c), { s: 1, d: 1 }); }
  // aula: muri di cemento coi segni delle casseforme, tetto piano
  S.trama(TR.cemento); for (const q of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) { const F = L(q); F.pan(0, F.L, g, Y, 0, CEM); }
  { const F = L(16); F.pan(0, F.L, SAG - .4, Y, 0, SCU); }
  piano(S, V.slice(2, 18), Y, l(0xa8a397)); for (const q of [2, 6, 7, 8, 9, 12, 13, 14, 15, 16]) { const F = L(q); F.box(0, F.L, -.22, .05, Y, Y + .22, CE2, { d: 1 }); }
  for (const [q, s] of [[6, 2], [6, 4.5], [6, 7], [9, 2.4], [9, 5.2]]) finestra(L(q), s, 1.3, 14.2, 15.8, { tel: BI, sera: s / 8 });
  // fronte: portico aperto allo spigolo di levante col pilastro, muro di cemento rientrato e, davanti, la parete bassa che sale verso il tetto alto
  const F5 = L(15), F3 = L(13), A = F5.P(3.4, 0, 0), B = F3.P(F3.L - 3.6, 0, 0), D = asse(S, [B[0], B[2]], [A[0], A[2]], V[14]); S.trama(TR.cemento);
  F3.pan(0, F3.L - 3.6, SAG - .4, Y, 0, CEM); D.pan(0, D.L, SAG - .4, Y - 1, 0, SCU); F5.pan(3.4, F5.L, SAG - .4, Y, 0, CE2); piano(S, [[A[0], A[2]], [B[0], B[2]], V[14], V[15]], Y - 1.05, SCU); F5.pan(0, 3.4, Y - 1.05, Y, 0, CE2); F3.pan(F3.L - 3.6, F3.L, Y - 1.05, Y, 0, CE2); { const F = L(14); F.pan(0, F.L, Y - 1.05, Y, 0, CE2); }
  { const F = asse(S, V[14], V[15], [V[14][0] + 3, V[14][1] - 1]); F.box(.35, F.L - .35, -.75, -.1, SAG - .3, Y - 1, CEM, { d: 1 }); }
  F5.estr([[3.1, SAG - .3], [F5.L - 1.9, SAG - .3], [F5.L - 1.9, Y - .55], [3.1, Y - 1.35]], .02, .42, CEM); S.trama(TR.legno); D.box(1.4, 3.2, 0, .06, SAG, SAG + 2.5, l(0x4a3a30)); { const F = F3; finestra(F, 3, 1.1, 17.3, 19, { tel: BI, sera: .4 }); finestra(F, 6.4, 1.1, 17.3, 19, { tel: BI, sera: .8 }); }
  // tetti stretti: muretti di cemento, fascia chiara sotto la falda, lastre grigie; il colmo sale verso le testate
  const falda = (a, c, w, yE, y0, y1, vetri) => {
    const F = asse(S, a, c, [a[0] + 9, a[1] + 40]), m = F.L / 2, R = (s) => y0 + (y1 - y0) * Math.abs(s - m) / m, W = w / 2 + .38;
    for (const k of [-1, 1]) { S.trama(TR.cemento); F.pan(0, F.L, Y, yE, k * w / 2, CE2); S.trama(TR.liscio); F.pan(-.3, F.L + .3, yE - .22, yE + .02, k * W, BI); S.quad(F.P(-.3, k * W, yE - .22), F.P(F.L + .3, k * W, yE - .22), F.P(F.L + .3, k * w / 2, yE - .22), F.P(-.3, k * w / 2, yE - .22), sc(BI, .7)); S.trama(TR.coppi); for (const [u, v] of [[-.3, m], [m, F.L + .3]]) S.quad(F.P(u, k * W, yE), F.P(v, k * W, yE), F.P(v, 0, R(v)), F.P(u, 0, R(u)), LAS); }
    for (const [s, f, giu] of [[0, -1, vetri[0]], [F.L, 1, vetri[1]]]) {   // testate: timpano a vetri coi listelli bianchi e sotto le finestre a griglia
      const E = F.P(s, 0, 0), G = asse(S, [E[0] - F.n[0] * w / 2, E[2] - F.n[1] * w / 2], [E[0] + F.n[0] * w / 2, E[2] + F.n[1] * w / 2], [E[0] + F.u[0] * f * 3, E[2] + F.u[1] * f * 3]), y = R(s), h = w / 2; S.trama(TR.cemento); G.pan(0, w, giu ? SAG - .4 : Y - .3, yE, 0, CE2); S.trama(giu ? TR.vetro + .45 : TR.cemento); G.poli([[0, yE], [w, yE], [h, y]], .0, giu ? l(0x4a555c) : CE2); S.trama(0);
      for (const k of [-1, 1]) { S.quad(G.P(h + k * W, .32, yE - .2), G.P(h, .32, R(s) - .2), G.P(h, .32, R(s) + .03), G.P(h + k * W, .32, yE + .03), BI); if (giu) { G.poli([[h - .04, yE], [h + .04, yE], [h + k * h * .5 + .03, yE + (y - yE) * .5], [h + k * h * .5 - .05, yE + (y - yE) * .5]], .03, BI); } }
      if (giu) { G.pan(0, w, yE - .12, yE + .06, .04, BI); G.pan(h - .035, h + .035, yE, y, .03, BI); for (const [u, v] of [[yE - 2.5, yE - .2], [SAG + .5, yE - 2.9]]) if (v - u > .5) { S.trama(TR.vetro + .45); G.pan(.45, w - .45, u, v, .03, l(0x3a444b)); S.trama(0); for (let i = 0; i <= 3; i++) { const q = .45 + (w - .9) * i / 3; G.pan(q - .03, q + .03, u, v, .05, BI); } const n = Math.max(2, Math.round((v - u) / .55)); for (let i = 0; i <= n; i++) G.pan(.45, w - .45, u + (v - u) * i / n - .025, u + (v - u) * i / n + .025, .055, BI); } }
    }
  };
  falda([-1182.4, -894.4], [-1161.6, -901.6], 3, 21.35, 22.1, 22.7, [0, 0]); falda([-1175.6, -907.4], [-1169.3, -888.2], 3.2, 21.7, 22.4, 23.4, [1, 1]);
  { const F = asse(S, [-1175.6, -907.4], [-1169.3, -888.2], [-1160, -905]); S.trama(TR.cemento); for (const t of [-1.6, 1.6]) F.pan(0, 3, SAG - .4, 21.7, t, CE2); F.box(-.35, .75, 1.6, 2.7, SAG - .4, 21.5, CEM, { d: 1 }); blocco(S, inPianta(F, -.3, 2, -1.6, 2.7), SAG - 1, 21); const G = asse(S, [-1178.8, -906], [-1177.4, -906.5], [-1179, -910]); G.box(-1, 1, -1.5, .1, SAG - .4, Y, CEM); finestra({ ...G, S, pan: (a, c, d, e, t, k) => G.pan(a, c, d, e, t + .1, k), box: G.box }, 0, 1.3, 17.4, 19.6, { tel: BI, sera: .6 }); }
  // campanile: due lame affiancate, quella verso la chiesa piu' alta e tagliata di sbieco, in mezzo la fessura con la scaletta; croce
  { const F = asse(S, V[3], [V[3][0] + .285, V[3][1] + .958], [V[3][0] - 3, V[3][1]]), lama = (s0, s1, t0, t1, y, d, c) => { S.trama(TR.consumato); const q = [[s0, g], [s1, g], [s1, y - d], [s0, y]]; F.estr(q, t0, t1, c, 1); };
    lama(-.1, 2.4, -1.25, -.45, 33, .55, l(0xb0a99c)); lama(.15, 2.25, .1, .85, 31.3, .4, l(0xc2bbae)); S.trama(TR.cemento); F.box(.7, 1.7, -.45, .1, g, 29.6, sc(SCU, .7), { d: 1 }); S.trama(TR.metallo); for (let y = 21; y < 30; y += .9) F.box(.5, 1.9, -.4, .05, y, y + .06, l(0x77736b), { s: 1, d: 1 });
    const f = l(0x8f9190); F.box(.35, .42, -.88, -.82, 32.8, 34.6, f, { d: 1 }); F.box(.36, .41, -1.25, -.45, 33.9, 33.97, f, { s: 1, d: 1 }); blocco(S, inPianta(F, -.1, 2.4, -1.25, .85), g, 31); }
  S.trama(0);
}
// arbusto fiorito: cupola bassa di foglie gialle
function fiorito(S, x, z, y, r, h, k = 0) { const l = S.lin, c = [l(0xe8b91e), l(0xcfa526), l(0x7f8432)]; S.trama(TR.foglie); giro(S, x, z, r * .8, y - .3, r, y + h * .4, c[2], 8); giro(S, x, z, r, y + h * .4, r * .72, y + h * .8, c[k % 2], 8); giro(S, x, z, r * .72, y + h * .8, 0, y + h, c[0], 8); S.trama(0); }
function lampioneGlobi(S, x, z, y) { const l = S.lin, c = l(0x3c3f3e), F = asse(S, [x, z], [x + .94, z - .34], [x, z - 3]); S.trama(TR.metallo); tubo(S, [x, y, z], [x, y + 3.1, z], .055, .045, c, 6); F.box(-.42, .42, -.025, .025, y + 3.05, y + 3.1, c, { s: 1, d: 1 }); S.trama(TR.smalto); for (const s of [-.4, .4]) { const p = F.P(s, 0, 0); for (const [a, e, f, h] of [[.05, 3.1, .17, 3.18], [.17, 3.18, .22, 3.32], [.22, 3.32, .17, 3.46], [.17, 3.46, .001, 3.54]]) giro(S, p[0], p[2], a, y + e, Math.max(f, .02), y + h, l(0xf0e6c8), 8); } S.trama(0); paloUrto(S, x, z, .08); }
// olivi potati del prato davanti al sagrato
// erba stesa sul terreno dentro un poligono convesso, cella per cella
function erba(S, q, c) {
  const { ox, oz } = S.d, P = 2.5, X = q.map((p) => p[0]), Z = q.map((p) => p[1]); let A = 0; q.forEach((p, i) => { const e = q[(i + 1) % q.length]; A += p[0] * e[1] - e[0] * p[1]; }); const v = A > 0 ? q : [...q].reverse();
  const taglia = (t) => { for (let i = 0; i < v.length && t.length; i++) { const a = v[i], b = v[(i + 1) % v.length], f = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), o = []; t.forEach((p, k) => { const e = t[(k + 1) % t.length], g = f(p), h = f(e); if (g >= 0) o.push(p); if (g * h < 0) o.push([p[0] + (e[0] - p[0]) * g / (g - h), p[1] + (e[1] - p[1]) * g / (g - h)]); }); t = o; } return t; }, Y = (p) => [p[0], S.ground(p[0], p[1]) + .07, p[1]];
  S.trama(TR.prato); for (let x = ox + Math.floor((Math.min(...X) - ox) / P) * P; x < Math.max(...X); x += P) for (let z = oz + Math.floor((Math.min(...Z) - oz) / P) * P; z < Math.max(...Z); z += P) for (const t of [[[x, z], [x + P, z], [x, z + P]], [[x + P, z], [x + P, z + P], [x, z + P]]]) { const o = taglia(t); for (let i = 1; i + 1 < o.length; i++) S.tri(Y(o[0]), Y(o[i]), Y(o[i + 1]), c); } S.trama(0);
}
function prato(S) { const v = S.lin(0x7d8a4c); erba(S, [[-1141, -914], [-1158, -921], [-1158, -907], [-1150.3, -906.9]], v); erba(S, [[-1158, -921], [-1175, -926.2], [-1178.6, -918.5], [-1172, -911.5], [-1158, -907]], v);
  for (const [x, z, k] of [[-1176.6, -920.6, .62], [-1171, -919, .7], [-1163, -917, .62], [-1156, -914, .72], [-1167, -914.8, .6], [-1142.6, -896.5, .8], [-1145.6, -893.4, .7]]) { S.pianta(6, x, z, S.ground(x, z), k, k, k, x, 1); paloUrto(S, x, z, .18); } }
function sagrato(b, S) {
  const l = S.lin, V = vert(b), L = assi(S, b), CEM = l(0x979186), LA = l(0xa39c8e), CO = l(0xb0a999); S.trama(TR.lastre); piano(S, V, SAG, LA);
  for (const q of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 18]) { const F = L(q), g = 11.2; S.trama(TR.cemento); F.pan(0, F.L, g, SAG, 0, CEM); if (q === 1) continue; const alto = q > 5 && q < 10 ? (q === 7 ? 0 : .9) : .3; if (alto) { F.box(0, F.L, -.25, .03, SAG - .1, SAG + alto, q > 5 && q < 10 ? CEM : CO, { d: 1 }); if (alto > .5) urtoLungo(S, F, () => SAG, 0, F.L, -.12, alto, .14); } if (q < 6 || q === 18) ringhieraBassa(F, SAG + .3, .1, F.L - .1, -.12, .8, l(0x4c504e)); }
  // scalinata di pietra: diciassette alzate larghe
  const F = asse(S, [-1136.9, -908.5], [-1149.45, -903.85], [-1140, -890]), n = 17, y0 = 14.36, w = 2.42; for (let i = 0; i < n; i++) { const s = F.L * i / n, e = F.L * (i + 1) / n, y = y0 + (SAG - y0) * (i + 1) / n, p = y0 + (SAG - y0) * i / n; S.trama(TR.lastre); S.quad(F.P(s, -w, p), F.P(s, w, p), F.P(s, w, y), F.P(s, -w, y), l(0x6f695f)); S.quad(F.P(s - .03, -w, y), F.P(s - .03, w, y), F.P(e, w, y), F.P(e, -w, y), i % 2 ? CO : LA); }
  S.trama(TR.cemento); for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const s = F.L * i / 4, e = F.L * (i + 1) / 4, y = (q) => y0 + (SAG - y0) * q / F.L, t0 = k * w, t1 = k * (w + .25); S.quad(F.P(s, t1, y(s) - 1.4), F.P(e, t1, y(e) - 1.4), F.P(e, t1, y(e) + .4), F.P(s, t1, y(s) + .4), CEM); S.quad(F.P(s, t0, y(s) - .3), F.P(e, t0, y(e) - .3), F.P(e, t0, y(e) + .4), F.P(s, t0, y(s) + .4), CEM); S.quad(F.P(s, t0, y(s) + .4), F.P(e, t0, y(e) + .4), F.P(e, t1, y(e) + .4), F.P(s, t1, y(s) + .4), CO); } for (const k of [-1, 1]) urtoLungo(S, F, (s) => y0 + (SAG - y0) * s / F.L, 0, F.L, k * (w + .13), .5, .14);
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const s = 1.6 + i * 2.05, p = F.P(s, k * (w + 1.15 + (i % 2) * .25), 0); fiorito(S, p[0], p[2], S.ground(p[0], p[2]) + .1, 1 + (i % 3) * .14, 1.35 + (i % 2) * .3 + Math.max(0, i - 3) * .15, i); }
  // scaletta del vialetto, lampioni a due globi, cicas e vasi lungo il bordo
  { const G = asse(S, [-1180.6, -918], [-1178.3, -911.9], [-1170, -915]); for (let i = 0; i < 9; i++) { const s = G.L * i / 9, y = 14.95 + (SAG - 14.95) * (i + 1) / 9; S.trama(TR.lastre); G.box(s, G.L * (i + 1) / 9 + .02, -.75, .75, y - .6, y, LA, { d: 1 }); } }
  for (const [x, z] of [[-1166.5, -907.6], [-1155.6, -905.4], [-1152.4, -893.2]]) lampioneGlobi(S, x, z, SAG); for (const [x, z] of [[-1155.4, -908.7], [-1151.9, -907.2]]) S.pianta(13, x, z, SAG, .8, .8, .8, x, .8); { const G = L(5); S.trama(TR.liscio); for (const s of [2.6, 4.2, 6, 7.7, 9.3]) { const p = G.P(s, -.6, 0); giro(S, p[0], p[2], .16, SAG, .23, SAG + .4, l(0xa65a3a), 7); S.pianta(5, p[0], p[2], SAG + .35, .4, .4, .4, s, 1); } }
  S.trama(0);
}

// ------------------------------------------------------------------ casale giallo a capanna, tre finestroni con la lunetta, portone ad arco, nicchia
function casale(b, S) {
  const l = S.lin, V = vert(b), y = b.y0, F = asse(S, V[1], V[3], [2 * V[1][0] - V[0][0], 2 * V[1][1] - V[0][1]]), P = Math.hypot(V[1][0] - V[0][0], V[1][1] - V[0][1]), W = 15.4, T = F.L + 3.8, g = y - 1.6, GI = l(0xd9b581), GI2 = l(0xcca873), VE = l(0x2f4640), CO = l(0xe0bd8a), RO = l(0xb5694c), TE = l(0xa0543c), GE = y + 10, CM = y + 12.3, SC = l(0xd0bd9c);
  // muri: capanna davanti e dietro, fianchi, coda rosa piu' bassa dietro la casa accanto
  for (const t of [0, -P]) { S.trama(t ? TR.consumato : TR.liscio); F.poli([[0, g], [W, g], [W, GE], [W / 2, CM], [0, GE]], t, t ? l(0xf0d3a4) : GI); F.pan(W, F.L + 3.75, g, y + 8.2, t, l(0xc98f78)); } S.trama(TR.liscio); S.quad(F.P(0, 0, y + 2.9), F.P(0, -P, y + 2.9), F.P(0, -P, GE), F.P(0, 0, GE), GI); S.quad(F.P(W, 0, y + 7.6), F.P(W, -P, y + 7.6), F.P(W, -P, GE), F.P(W, 0, GE), GI2); { const e = F.L + 3.75; S.quad(F.P(e, 0, g), F.P(e, -P, g), F.P(e, -P, y + 8.2), F.P(e, 0, y + 8.2), l(0xc98f78)); }
  S.trama(TR.consumato); F.box(-.55, 0, -P, 0, g, y + 2.8, SC, { d: 1 }); S.trama(TR.cemento); F.box(-.68, .02, -P - .1, .1, y + 2.8, y + 2.95, l(0x7c766a), { s: 1, d: 1 });   // zoccolo scrostato del fianco
  // falde sottili
  for (const [u, v, a, d] of [[-.4, W / 2, GE - .1, CM + .08], [W / 2, W + .4, CM + .08, GE - .1]]) { S.trama(TR.coppi); S.quad(F.P(u, .4, a), F.P(v, .4, d), F.P(v, -P - .4, d), F.P(u, -P - .4, a), TE); S.trama(TR.liscio); S.quad(F.P(u, .4, a - .16), F.P(v, .4, d - .16), F.P(v, .4, d), F.P(u, .4, a), l(0x6a5f52)); S.quad(F.P(u, .4, a - .16), F.P(v, .4, d - .16), F.P(v, 0, d - .16), F.P(u, 0, a - .16), l(0x6a5f52)); }
  { const e = F.L + 4.1; S.trama(TR.coppi); S.quad(F.P(W, .4, y + 8.05), F.P(e, .4, y + 8.05), F.P(e, -P / 2, y + 9.6), F.P(W, -P / 2, y + 9.6), l(0xa84a3a)); S.quad(F.P(W, -P - .4, y + 8.05), F.P(e, -P - .4, y + 8.05), F.P(e, -P / 2, y + 9.6), F.P(W, -P / 2, y + 9.6), l(0xa84a3a)); S.trama(TR.liscio); F.S.tri(F.P(F.L + 3.75, 0, y + 8.2), F.P(F.L + 3.75, -P, y + 8.2), F.P(F.L + 3.75, -P / 2, y + 9.5), l(0xc98f78)); }
  // finestroni: vetrata con gli scuri aperti, lunetta, cornice in rilievo ad arco, balaustrini dipinti
  for (const [s, k] of [[3.05, 1], [7.7, .6], [12.55, .3]]) {
    S.trama(TR.liscio); F.arco(s, 2.05, y + 6, y + 9.1, .02, CO, .1, sc(GI, .86), .05, 10); S.trama(TR.vetro + k * .8); F.pan(s - .55, s + .55, y + 6.05, y + 7.95, .05, l(0x39424a)); F.arco(s, 1.25, y + 8.15, y + 8.8, .05, l(0x2b3a3c)); S.trama(TR.liscio); F.pan(s - .03, s + .03, y + 6.05, y + 7.95, .07, l(0xc9cbc6)); F.pan(s - .55, s + .55, y + 6.95, y + 7.0, .07, l(0xc9cbc6)); for (const a of [-1, 1]) F.poli([[s - .02, y + 8.15], [s + .02, y + 8.15], [s + a * .4 + .03, y + 8.62], [s + a * .4 - .03, y + 8.62]], .07, l(0xc9cbc6)); F.box(s - 1.02, s + 1.02, .02, .13, y + 5.93, y + 6.02, l(0x8b7a62), { s: 1 }); F.box(s - 1.0, s + 1.0, .02, .1, y + 7.95, y + 8.05, CO, { s: 1 });
    S.trama(TR.doghe); for (const a of [-1, 1]) F.box(s + (a < 0 ? -.98 : .56), s + (a < 0 ? -.56 : .98), .02, .1, y + 6.05, y + 7.95, VE); S.trama(TR.liscio); F.pan(s - 1.05, s + 1.05, y + 5, y + 5.9, .012, CO); for (let i = 0; i < 7; i++) if (k === 1 || i < 2 || i > 4) { const q = s - .84 + i * .28; F.poli([[q - .05, y + 5.2], [q + .05, y + 5.2], [q + .09, y + 5.36], [q + .04, y + 5.56], [q + .08, y + 5.76], [q - .08, y + 5.76], [q - .04, y + 5.56], [q - .09, y + 5.36]], .02, sc(RO, .7 + k * .35)); }
  }
  // portone ad arco, portoncino, nicchia vetrata col santo, finestre di destra
  S.trama(TR.doghe); F.arco(3.05, 2.95, y - .6, y + 3.6, .03, l(0x3f5058), 0, 0, 0, 10); F.box(1.58, 4.52, .02, .08, y + 2.05, y + 2.15, l(0x2a363c)); F.pan(3.03, 3.07, y - .6, y + 2.1, .045, l(0x222c31)); F.box(6.95, 8.4, 0, .05, y - 1.1, y + 2.05, l(0x3d4c3e));
  S.trama(TR.liscio); F.arco(7.7, 1.15, y + 3, y + 5.05, .02, l(0x8a7a64), .12, CO, .1, 8); F.box(6.95, 8.45, 0, .22, y + 2.88, y + 3, CO, { s: 1 }); { const p = l(0xb9a88c); F.estr([[7.45, y + 3], [7.95, y + 3], [7.88, y + 4.05], [7.52, y + 4.05]], .02, .1, p); F.arco(7.7, .26, y + 4.05, y + 4.4, .09, p); } S.trama(TR.metallo); for (const s of [7.13, 7.7, 8.27]) F.pan(s - .015, s + .015, y + 3, y + (s === 7.7 ? 5.05 : 4.5), .14, l(0x8d8a80));
  finestra(F, 12.75, 1.15, y + 2.7, y + 4.1, { scuri: 'c', c: VE, dav: CO }); finestra(F, 12.75, 1.1, y + .1, y + 1.1, { tel: l(0xcfcfc9), sera: .2 }); { const L0 = asse(S, V[0], V[1], [V[0][0] - 3, V[0][1] + 3]); finestra(L0, 5.2, .95, y + 6, y + 6.95, { scuri: 'r', c: VE, sera: .6 }); const M = { ...L0, S, pan: (a, c, d, e, t, k) => L0.pan(a, c, d, e, t + .55, k), box: L0.box }; finestra(M, 5.2, .9, y + 1.1, y + 2.2, { tel: l(0x4a4a44), sera: .9 }); }
  { const B = asse(S, F.P(F.L, -P, 0).filter((_, i) => i !== 1), F.P(0, -P, 0).filter((_, i) => i !== 1), [V[1][0] - F.n[0] * 40, V[1][1] - F.n[1] * 40]); for (const s of [3, 7.5, 12]) for (const h of [1.2, 4.2, 7.1]) finestra(B, s, 1, y + h, y + h + 1.4, { scuri: (s + h) % 2 > 1 ? 'c' : 'a', c: VE, sera: (s * h) % 1 }); }
  S.trama(0);
}

// ------------------------------------------------------------------ villa bianca con la loggia d'angolo ad archi su due piani
function villa(b, S) {
  const l = S.lin, V = vert(b), L = assi(S, b), y = b.y0, g = y - 1.4, BI = l(0xdedcd4), BE = l(0xc9b99c), PE = l(0x6f4630), NE = l(0x23262a), TE = l(0xc4603f), Y = y + 7.8, z1 = y + 1.6, z2 = y + 4.7, p1 = 1.7;
  for (const q of [0, 1, 2, 5]) { const F = L(q); S.trama(TR.liscio); F.pan(0, F.L, g, z1, 0, BE); F.pan(0, F.L, z1, Y, 0, BI); }
  const F = L(3), G = L(4), cs = F.L - 2.75, cg = 4.35;   // loggia: ultimi metri del lato 3, primi del lato 4
  S.trama(TR.liscio); F.pan(0, F.L, g, z1, 0, BE); G.pan(0, G.L, g, z1, 0, BE); F.pan(0, cs, z1, Y, 0, BI); G.pan(cg, G.L, z1, Y, 0, BI);
  for (const z of [z1, z2]) { const top = z === z1 ? z2 : Y; pareteArco(F, cs, F.L, z, top, 0, { s: F.L - 1.5, w: 1.5, y0: z, y1: z + 2.5 }, BI); pareteArco(G, 0, cg, z, top, 0, { s: 2.35, w: 3.3, y0: z, y1: z + 2.5, r: .95 }, BI, .3, 10);
    // dentro: pavimento, soffitto, pareti di fondo, porta-finestra
    const a = G.P(cg, 0, 0), q = [V[4], [a[0], a[2]], (() => { const e = G.P(cg, -p1, 0); return [e[0], e[2]]; })(), (() => { const e = G.P(0, -p1, 0); return [e[0], e[2]]; })()]; S.trama(TR.tessere); piano(S, q, z + .02, l(0xa8835f)); S.trama(TR.liscio); piano(S, q, top - .12, sc(BI, .85)); G.pan(0, cg, z, top, -p1, sc(BI, .85)); for (const s of [cg - .02]) S.quad(G.P(s, 0, z), G.P(s, -p1, z), G.P(s, -p1, top), G.P(s, 0, top), sc(BI, .85));
    S.trama(TR.doghe); G.pan(.9, 2, z + .02, z + 2.15, -p1 + .03, PE); ringhieraRicci(F, F.L - 2.25, F.L - .75, z, -.12, NE); ringhieraRicci(G, .7, 4, z, -.12, NE); }
  for (const [s, w, r] of [[1.9, 1.4, 'r'], [4.9, .85, 'r'], [7.7, 1.6, 'r']]) { finestra(F, s, w, z1 + 1, z1 + 2.35, { scuri: 'c', c: PE, dav: BI }); finestra(F, s, w, z2 + .95, z2 + 2.3, { scuri: r, c: PE, dav: BI, sera: s / 9 }); }
  for (const [s, w] of [[5.7, .95], [8.7, 1.7]]) { finestra(G, s, w, z1 + .9, z1 + 2.35, { scuri: 'c', c: PE, dav: BI }); finestra(G, s, w, z2 + .9, z2 + 2.3, { scuri: w > 1 ? 'r' : 'c', c: PE, dav: BI, sera: .4 }); finestra(G, s, 1.3, y + .55, y + 1.3, { sera: .8 }); }
  { const H = L(0); S.trama(TR.vetro + .35); H.arco(3.3, 1.7, z2 + .1, z2 + 2.5, .03, l(0x343c40)); H.pan(2.45, 4.15, z1, z1 + 2.2, .03, l(0x343c40)); S.trama(TR.metallo); for (const s of [2.45, 3.3, 4.15]) H.pan(s - .03, s + .03, z1, z2 + 1.65, .05, NE); for (const h of [z1 + 1, z1 + 2.2, z2 + .1, z2 + 1.1, z2 + 1.65]) H.pan(2.45, 4.15, h - .03, h + .03, .05, NE); }
  { const H = L(1); S.trama(TR.vetro + .6); for (const z of [z1, z2]) H.arco(H.L / 2, .85, z + .1, z + 2.35, .03, l(0x2e3438), .0); } { const H = L(5); for (const s of [2.5, 6, 9.5, 12.5]) for (const z of [z1, z2]) finestra(H, s, 1.1, z + .95, z + 2.3, { scuri: (s + z) % 3 > 1.4 ? 'c' : 'r', c: PE, dav: BI, sera: s / 14 }); }
  // soletta bianca sporgente e tetto a padiglione arancio
  const A = [V[4], V[5], [V[5][0] + (V[3][0] - V[4][0]), V[5][1] + (V[3][1] - V[4][1])], V[3]], c = [(A[0][0] + A[2][0]) / 2, (A[0][1] + A[2][1]) / 2], K = (p, d) => { const e = [p[0] - c[0], p[1] - c[1]], m = Math.hypot(...e); return [p[0] + e[0] / m * d, p[1] + e[1] / m * d]; }, gron = (q, d, col) => q.forEach((p, i) => { const a = K(p, d), e = K(q[(i + 1) % q.length], d), i0 = p, i1 = q[(i + 1) % q.length]; S.quad([a[0], Y, a[1]], [e[0], Y, e[1]], [e[0], Y + .28, e[1]], [a[0], Y + .28, a[1]], col); S.quad([a[0], Y, a[1]], [e[0], Y, e[1]], [i1[0], Y, i1[1]], [i0[0], Y, i0[1]], sc(col, .8)); });
  const V0 = V[0]; for (const R of [A, [V0, V[1], V[2], [V[5][0] + (V[3][0] - V[4][0]), V[5][1] + (V[3][1] - V[4][1])]]]) { S.trama(TR.liscio); gron(R, 1.2, BI); S.trama(TR.coppi); const E = R.map((p) => K(p, 1.25)), m = (i, j, f) => { const a = [(E[i][0] + E[j][0]) / 2, (E[i][1] + E[j][1]) / 2], o = [(E[(i + 2) % 4][0] + E[(j + 2) % 4][0]) / 2, (E[(i + 2) % 4][1] + E[(j + 2) % 4][1]) / 2]; return [a[0] + (o[0] - a[0]) * f, Y + (R === A ? 2.5 : 2.1), a[1] + (o[1] - a[1]) * f]; }, W = Math.hypot(E[0][0] - E[1][0], E[0][1] - E[1][1]), D = Math.hypot(E[1][0] - E[2][0], E[1][1] - E[2][1]), P = (p) => [p[0], Y + .28, p[1]];
    const [i0, f] = W < D ? [0, W / 2 / D] : [1, D / 2 / W], i = (n) => (i0 + n) % 4, M = m(i(0), i(1), f), N = m(i(0), i(1), 1 - f); S.tri(P(E[i(0)]), P(E[i(1)]), M, TE); S.tri(P(E[i(2)]), P(E[i(3)]), N, TE); S.quad(P(E[i(1)]), P(E[i(2)]), N, M, TE); S.quad(P(E[i(3)]), P(E[i(0)]), M, N, TE); }
  { const p = F.P(4, -3.4, 0), Q = asse(S, [p[0], p[2]], [p[0] + F.u[0], p[2] + F.u[1]], [p[0] + F.n[0], p[2] + F.n[1]]); S.trama(TR.mattoni); Q.box(-.35, .35, -.3, .3, Y + .6, Y + 2.3, l(0x7c6a5c), { d: 1 }); Q.box(-.45, .45, -.4, .4, Y + 2.3, Y + 2.42, l(0x5d534b), { s: 1, d: 1 }); } S.trama(0);
}
function ringhieraRicci(F, s0, s1, y, t, c) { const { S } = F, n = Math.round((s1 - s0) / .16); S.trama(TR.metallo); F.box(s0, s1, t - .02, t + .02, y + .95, y + 1, c, { s: 1, d: 1 }); F.box(s0, s1, t - .012, t + .012, y + .1, y + .13, c, { d: 1 }); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; S.quad(F.P(s - .01, t, y + .5), F.P(s + .01, t, y + .5), F.P(s + .01, t, y + .95), F.P(s - .01, t, y + .95), c); S.quad(F.P(s - .01, t + .02, y + .1), F.P(s + .01, t + .02, y + .1), F.P(s + .01, t + .14, y + .32), F.P(s - .01, t + .14, y + .32), c); S.quad(F.P(s - .01, t + .14, y + .32), F.P(s + .01, t + .14, y + .32), F.P(s + .01, t, y + .5), F.P(s - .01, t, y + .5), c); } S.trama(0); }

// ------------------------------------------------------------------ edificio basso con la capanna larghissima e la falda bianca
function basso(b, S) {
  const l = S.lin, V = vert(b), L = assi(S, b), y = b.y0, g = y - 1, GR = l(0xaaa498), BI = l(0xdcdad2), Y = y + 4.3, C = y + 6.3, F = asse(S, V[5], V[0], [V[2][0], V[2][1]]), W = F.L, P = 20.6, m = W / 2, su = (s) => Y + (C - Y) * (1 - Math.abs(s - m) / m);
  for (const q of [5, 6, 7]) { const G = L(q); S.trama(TR.mattoni); G.pan(0, G.L, g, Y, 0, GR); } S.trama(TR.mattoni); for (const t of [-.6, -P]) F.poli([[0, g], [W, g], [W, Y], [m, C], [0, Y]], t, GR);
  S.trama(TR.liscio); for (const s of [.5, 2.6, 4.7, W - 4.7, W - 2.6, W - .5]) F.box(s - .22, s + .22, -.6, -.35, g, su(s) - .1, BI); for (const s of [3.65, W - 3.65]) finestra({ ...F, S, pan: (a, c, d, e, t, k) => F.pan(a, c, d, e, t - .6, k), box: F.box }, s, .9, y + 2.2, y + 3.4, { tel: BI, sera: s / 16 });
  // avancorpo con la trave bianca
  F.box(m - 2.75, m + 2.75, -.6, 2.7, g, y + 3.1, GR); F.box(m - 3.1, m + 3.1, -.6, 3.1, y + 3.1, y + 3.7, BI, { s: 1 }); { const Q = { ...F, S, pan: (a, c, d, e, t, k) => F.pan(a, c, d, e, t + 2.7, k), box: F.box }; finestra(Q, m - 1.3, 1.6, y + .3, y + 2.4, { tel: BI, sera: .3 }); finestra(Q, m + 1.3, 1.6, y + .3, y + 2.4, { tel: BI, sera: .3 }); }
  for (const [u, v] of [[-1, m], [m, W + 1]]) { const k = (C - Y) / m, h = (s) => C - Math.abs(s - m) * k; S.trama(TR.liscio); S.quad(F.P(u, .5, h(u) - .1), F.P(v, .5, h(v) - .1), F.P(v, .5, h(v) + .4), F.P(u, .5, h(u) + .4), BI); S.quad(F.P(u, .5, h(u) - .1), F.P(v, .5, h(v) - .1), F.P(v, -.6, h(v) - .1), F.P(u, -.6, h(u) - .1), sc(BI, .75)); S.trama(TR.coppi); S.quad(F.P(u, .5, h(u) + .4), F.P(v, .5, h(v) + .4), F.P(v, -P - .8, h(v) + .4), F.P(u, -P - .8, h(u) + .4), l(0x9a6650)); }
  S.trama(TR.liscio); for (const s of [-1, W + 1]) { const h = C - (m + 1) * (C - Y) / m; S.quad(F.P(s, .5, h - .1), F.P(s, -P - .8, h - .1), F.P(s, -P - .8, h + .4), F.P(s, .5, h + .4), BI); const e = s < 0 ? 0 : W; S.quad(F.P(s, .5, h - .1), F.P(s, -P - .8, h - .1), F.P(e, -P - .8, h - .1), F.P(e, .5, h - .1), sc(BI, .75)); } for (const [q, n] of [[5, 5], [7, 5]]) { const G = L(q); for (let i = 0; i < n; i++) finestra(G, G.L * (i + .5) / n, 1.2, y + 1.5, y + 3, { tel: BI, sera: i / n }); } S.trama(0);
}

// ------------------------------------------------------------------ capannone mai finito: telaio di cemento, mattoni a meta', vani vuoti, lamiera bianca
function capannone(b, S) {
  const l = S.lin, V = vert(b), y = b.y0, g = y - .8, F = asse(S, V[3], V[4], [V[3][0] * 2 - V[2][0], V[3][1] * 2 - V[2][1]]), CE = l(0x9b958a), MA = l(0xb4705a), NE = l(0x1e1c1b), LA = l(0xd5d4cd), Y = y + 6.6, C = y + 9;
  // fila di pilastri con la tamponatura: s da/a, t fermo (o viceversa con tr)
  const parete = (G, L, alt, seme) => { const n = Math.max(1, Math.round(L / 5.8)), p = L / n; S.trama(TR.cemento); G.pan(0, L, Y - .5, Y, .02, CE); for (let i = 0; i <= n; i++) { const s = Math.min(L - .22, Math.max(.22, i * p)); G.box(s - .22, s + .22, -.2, .14, g, Y - .5, CE); } for (let i = 0; i < n; i++) { const pieno = (i * 7 + seme) % 5, h = pieno < 1 ? Y - .5 : g + .8 + (alt ? 4.1 : 3.2); S.trama(TR.mattoni); G.pan(i * p + .2, (i + 1) * p - .2, g, h, -.05, MA); if (h < Y - .6) { S.trama(TR.liscio); G.pan(i * p + .2, (i + 1) * p - .2, h, Y - .5, -.35, NE); S.trama(TR.cemento); G.box((i + .5) * p - .12, (i + .5) * p + .12, -.2, 0, h, Y - .5, CE); } } };
  const lato = (s0, t0, s1, t1, fs, ft, alt, seme) => { const a = F.P(s0, t0, 0), c = F.P(s1, t1, 0), o = F.P(fs, ft, 0), G = asse(S, [a[0], a[2]], [c[0], c[2]], [o[0], o[2]]); parete(G, G.L, alt, seme); return G; };
  lato(0, 0, 59, 0, 30, 9, 1, 1); lato(20.9, -42, 59, -42, 40, -50, 0, 2); lato(0, 0, 0, -21, -9, -10, 1, 0); lato(59, 0, 59, -42, 70, -20, 0, 3); lato(20.9, -28.6, 20.9, -42, 10, -35, 0, 4); lato(0, -21, 0, -28.6, -9, -25, 0, 1); lato(0, -28.6, 20.9, -28.6, 10, -40, 0, 2);
  // due capanne affiancate col colmo lungo la strada, piu' la tettoia bassa dietro
  for (const [s0, s1, t0, t1] of [[-1, 60, 1.2, -21], [19.9, 60, -21, -43]]) { const m = (t0 + t1) / 2; for (const [a, c, h, k] of [[t0, m, Y, C], [m, t1, C, Y]]) { S.trama(TR.metallo); S.quad(F.P(s0, a, h + .05), F.P(s1, a, h + .05), F.P(s1, c, k + .05), F.P(s0, c, k + .05), LA); S.trama(TR.liscio); for (const s of [s0, s1]) S.quad(F.P(s, a, h - .12), F.P(s, c, k - .12), F.P(s, c, k + .06), F.P(s, a, h + .06), CE); } for (const s of [s0 + 1, s1 - 1]) S.tri(F.P(s, t0 - .4, Y - .1), F.P(s, t1 + .4, Y - .1), F.P(s, m, C - .1), NE); S.quad(F.P(s0, t0, Y - .1), F.P(s1, t0, Y - .1), F.P(s1, t0, Y + .06), F.P(s0, t0, Y + .06), CE); }
  S.trama(TR.doghe); S.quad(F.P(-1, -21, Y), F.P(20.9, -21, Y), F.P(20.9, -29.4, Y - .9), F.P(-1, -29.4, Y - .9), LA); S.trama(0);
}

// ------------------------------------------------------------------ oggetti lungo la via
// torre-faro del campo sportivo: palo con la scaletta e la gabbia di fari in cima
function torreFaro(S, x, z, h, dir, scala = 1) {
  const l = S.lin, y = S.ground(x, z), c = l(0xa4a9aa), F = asse(S, [x, z], [x + Math.cos(dir), z + Math.sin(dir)], [x - Math.sin(dir), z + Math.cos(dir)]); S.trama(TR.metallo); tubo(S, [x, y - .3, z], [x, y + h, z], .24, .14, c, 8); S.trama(TR.cemento); F.box(-.7, .7, -.7, .7, y - .4, y + .3, l(0x8f8a80), { d: 1 }); S.trama(TR.metallo);
  if (scala) { for (const s of [-.22, .22]) F.box(s - .02, s + .02, -.62, -.58, y + 2, y + h - .6, c, { d: 1 }); for (let q = y + 2.3; q < y + h - 1; q += .7) F.pan(-.22, .22, q, q + .04, -.6, c); }
  F.box(-1.3, 1.3, -.7, .7, y + h - .75, y + h - .68, c, { s: 1, d: 1 }); for (const t of [-.7, .7]) for (const q of [-.2, .3]) F.box(-1.3, 1.3, t - .02, t + .02, y + h + q, y + h + q + .05, c, { d: 1 }); for (const s of [-1.3, 0, 1.3]) for (const t of [-.7, .7]) F.box(s - .025, s + .025, t - .025, t + .025, y + h - .7, y + h + 1.2, c, { d: 1 });
  for (const q of [.35, 1.05]) for (const s of [-1.05, -.35, .35, 1.05]) { const a = y + h + q; S.quad(F.P(s - .28, .8, a), F.P(s + .28, .8, a), F.P(s + .28, 1, a + .5), F.P(s - .28, 1, a + .5), l(0xe9e6d8)); S.quad(F.P(s - .28, .8, a), F.P(s + .28, .8, a), F.P(s + .2, .55, a + .3), F.P(s - .2, .55, a + .3), c); S.quad(F.P(s - .28, 1, a + .5), F.P(s + .28, 1, a + .5), F.P(s + .2, .55, a + .3), F.P(s - .2, .55, a + .3), c); }
  S.trama(0); paloUrto(S, x, z, .5);
}
function rotonda(S, x, z) {
  const l = S.lin, y = S.ground(x, z), c = l(0x8f979a); S.trama(TR.metallo); tubo(S, [x, y - .2, z], [x, y + 11, z], .12, .07, c, 8);
  for (let i = 0; i < 3; i++) { const a = .5 + i * 2 * PI / 3, F = asse(S, [x, z], [x + Math.cos(a), z + Math.sin(a)], [x - Math.sin(a), z + Math.cos(a)]); tubo(S, F.P(0, 0, y + 10.9), F.P(1, 0, y + 11.35), .035, .03, c, 5); F.S.quad(F.P(.9, -.18, y + 11.42), F.P(1.75, -.2, y + 11.6), F.P(1.75, .2, y + 11.6), F.P(.9, .18, y + 11.42), l(0x4a4f52)); S.quad(F.P(.9, -.18, y + 11.3), F.P(1.75, -.2, y + 11.5), F.P(1.75, .2, y + 11.5), F.P(.9, .18, y + 11.3), l(0xe6e2d2)); for (const t of [-.19, .19]) S.quad(F.P(.9, t, y + 11.3), F.P(1.75, t, y + 11.5), F.P(1.75, t, y + 11.6), F.P(.9, t, y + 11.42), l(0x4a4f52)); }
  S.trama(TR.liscio); giro(S, x, z, .16, y + 7.6, .16, y + 8.3, l(0xd5d6d2), 8); S.trama(0); paloUrto(S, x, z, .16); S.pianta(6, x - 2.3, z - 1.9, S.ground(x - 2.3, z - 1.9), .95, .92, .95, 1.3, 1);
}
// pensilina verde: quattro montanti, volta chiara, vetri sui fianchi, panchina
function pensilina(S, x, z) {
  const l = S.lin, F = asse(S, [x + 1.3, z + 1.45], [x - 1.2, z - 1.3], [x + 7, z - 6]), y = S.ground(x, z), V = l(0x2f5a49), W = F.L, w = .85, N = 8; S.trama(TR.metallo);
  for (const s of [0, W]) for (const t of [-w, w]) { F.box(s - .045, s + .045, t - .045, t + .045, y - .2, y + 2.35, V, { d: 1 }); const p = F.P(s, t, 0); paloUrto(S, p[0], p[2], .07); } for (const s of [W / 3, W * 2 / 3]) F.box(s - .03, s + .03, -w - .03, -w + .03, y, y + 2.35, V, { d: 1 });
  for (const t of [-w, w]) F.box(-.1, W + .1, t - .04, t + .04, y + 2.3, y + 2.4, V, { s: 1, d: 1 }); const q = [...Array(N + 1)].map((_, i) => { const f = i / N; return [-.2 + (W + .4) * f, y + 2.4 + Math.sin(PI * f) * .5]; }); for (let i = 0; i < N; i++) { const [a, b] = q[i], [c, d] = q[i + 1]; S.quad(F.P(a, -w - .15, b), F.P(c, -w - .15, d), F.P(c, w + .15, d), F.P(a, w + .15, b), l(0xc9c7ae)); for (const t of [-w - .16, w + .16]) S.quad(F.P(a, t, b - .06), F.P(c, t, d - .06), F.P(c, t, d + .02), F.P(a, t, b + .02), V); }
  for (const h of [.35, 1.15]) { F.box(0, W, -w - .02, -w + .02, y + h, y + h + .05, l(0xd8d8cc), { d: 1 }); for (const s of [0, W]) S.quad(F.P(s, -w, y + h), F.P(s, w, y + h), F.P(s, w, y + h + .05), F.P(s, -w, y + h + .05), l(0xd8d8cc)); }
  S.trama(TR.legno); for (const k of [0, 1, 2]) F.box(W / 2 - .85, W / 2 + .85, -w + .28 + k * .13, -w + .38 + k * .13, y + .44, y + .48, l(0x7b5a3d), { s: 1, d: 1 }); for (const k of [0, 1]) F.box(W / 2 - .85, W / 2 + .85, -w + .2, -w + .24, y + .62 + k * .16, y + .72 + k * .16, l(0x7b5a3d), { d: 1 }); S.trama(TR.metallo); for (const s of [W / 2 - .7, W / 2 + .7]) F.box(s - .03, s + .03, -w + .2, -w + .62, y, y + .44, l(0x3a3d3c), { d: 1 }); F.box(W - .55, W - .2, -w + .2, -w + .5, y, y + .75, l(0xcfcfc6), { d: 1 });
  S.trama(0); urtoLungo(S, F, () => y, 0, W, -w, 2, .06);
}
// edicola votiva: pilastro intonacato, nicchia vetrata, cimasa a gradini con la cuspide
function edicola(S, x, z) {
  const l = S.lin, F = asse(S, [x, z], [x + .64, z + .77], [x - .77, z + .64]), y = S.ground(x, z), c = l(0xc9c0ae), d = l(0xb3a993); S.trama(TR.consumato); F.box(-.5, .5, -.42, .42, y - .3, y + .55, d, { d: 1 }); F.box(-.38, .38, -.33, .33, y + .55, y + 1.75, c, { d: 1 }); F.box(-.5, .5, -.43, .43, y + 1.75, y + 1.88, d, { s: 1, d: 1 }); F.box(-.4, .4, -.34, .3, y + 1.88, y + 2.85, c, { d: 1 }); F.box(-.5, .5, -.42, .42, y + 2.85, y + 2.98, d, { s: 1, d: 1 }); F.estr([[-.42, y + 2.98], [.42, y + 2.98], [.18, y + 3.25], [.1, y + 3.5], [-.1, y + 3.5], [-.18, y + 3.25]], -.2, .3, c, 1);
  S.trama(TR.liscio); F.arco(0, .5, y + 1.98, y + 2.75, .31, l(0x77705f), .07, d, .06, 8); F.estr([[-.1, y + 1.98], [.1, y + 1.98], [.07, y + 2.42], [-.07, y + 2.42]], .3, .34, l(0xd9d6cc)); F.arco(0, .11, y + 2.42, y + 2.54, .335, l(0xcaa68c)); S.trama(0); blocco(S, inPianta(F, -.45, .45, -.4, .4), y - .3, y + 3.2);
}
// ponticello sul rio: parapetti di tubo bianco sul cordolo
function ponticello(S) {
  const l = S.lin, BI = l(0xd9dad5); for (const [a, b, o] of [[[-897.4, -671.5], [-903.9, -678], [-890, -685]], [[-910.4, -669.1], [-905, -663.4], [-915, -655]]]) {
    const F = asse(S, a, b, o), ga = S.ground(...F.P(0, -.9, 0).filter((_, i) => i !== 1)), gb = S.ground(...F.P(F.L, -.9, 0).filter((_, i) => i !== 1)), k = Math.max(ga, 13.75), m = Math.max(gb, 13.75), y = (s) => k + (m - k) * s / F.L, n = Math.round(F.L / 1.75); S.trama(TR.cemento); trave(F, y, 0, F.L, -.16, .16, -1.1, .16, l(0x979186), { d: 1 }); S.trama(TR.metallo); for (let i = 0; i <= n; i++) { const s = F.L * i / n; F.box(s - .035, s + .035, -.035, .035, y(s) + .1, y(s) + 1.02, BI, { d: 1 }); } for (const h of [.52, .98]) trave(F, y, 0, F.L, -.03, .03, h, h + .06, BI); S.trama(0); urtoLungo(S, F, y, 0, F.L, 0, 1.05); }
}

// il muretto e la siepe del giardino accanto finivano dentro il passaggio pedonale del ponte: l'ultimo punto si ferma al bordo
function accorcia(w) { const p = w[2], n = p.length; for (const [x, z, X, Z] of [[-779.4, -367.81, -778.85, -366.55], [-775.53, -370.22, -775.2, -369.65]]) if (Math.abs(p[n - 2] - x) < .05 && Math.abs(p[n - 1] - z) < .05) { p[n - 2] = X; p[n - 1] = Z; } return false; }

// i cordoletti delle vie lungo l'asse vecchio del ponte per Grana: qui ci sono i parapetti veri
const suPonte = (w) => { if (w[0] !== 3) return false; const p = w[2]; for (let i = 0; i < p.length; i += 2) if (Math.abs((p[i] + 1575.15) * .955 - (p[i + 1] + 1011.4) * .295) > 6.5 || p[i + 1] < -1009 || p[i + 1] > -944) return false; return true; };

export const LUCETO = {
  '229061_10614': { senza: 'tutto', fai: chiesa },
  '229061_10615': { senza: 'tutto', fai: sagrato },
  '229061_10579': { senza: 'tutto', stile: (b) => { if (b.ed) b.ed = b.ed.map(() => [0, 0, 0]); }, fai: casale },
  '229074_16467': { senza: 'tutto', fai: villa },
  '229074_16465': { senza: 'tutto', fai: basso },
  '229074_18505': { senza: 'tutto', fai: capannone },
};
export const LUCETO_PUNTI = [
  { x: -820, z: -349, fai: pertini, muri: accorcia, vuoti: [[-786, -369, 7], [-800, -360, 7], [-814, -352, 7], [-828, -343, 7], [-842, -335, 7], [-856, -326, 7], [-870, -318, 7]] },
  { x: -1567, z: -985, fai: strallato, muri: suPonte, vuoti: [[-1573, -1007, 9], [-1569, -1022, 3], [-1586, -1017, 6]] },
  { x: -1143, z: -906.2, fai: prato, muri: [[-1146.6, -914.5, 2], [-1143, -903.9, 3.6], [-1136.7, -906.3, 1], [-1144, -908.55, .6]], vuoti: [[-1138.5, -908, 4.2], [-1144, -906, 4.6], [-1149, -904, 4], [-1156, -898, 7], [-1152, -909, 3], [-1160, -914, 5.5], [-1168, -917, 5.5], [-1176, -920, 5], [-1143, -897, 5.5], [-1146, -911, 5], [-1181, -912, 4]] },
  { x: -965.6, z: -764.6, fai: rotonda, libero: 4 },
  { x: -1026, z: -820, fai: (S, x, z) => torreFaro(S, x, z, 19, .6), libero: 2 },
  { x: -898.6, z: -638.8, fai: (S, x, z) => torreFaro(S, x, z, 13.5, 2.3), libero: 2 },
  { x: -1212.4, z: -952.2, fai: () => {}, libero: .8, muri: [[-1202.9, -949.75, .8], [-1209.6, -950.4, .8], [-1215.35, -949.7, .8]] },   // davanti al casale: via l'edicola generica (la nicchia e' sulla facciata) e il muro che la foto non ha
  { x: -885.1, z: -639.9, fai: pensilina, libero: 3 },
  { x: -904.8, z: -679, fai: edicola, libero: 1.2, muri: [[-904.07, -678.2, .6]], vuoti: [[-897.15, -675.88, .8]] },
  { x: -904, z: -670, fai: ponticello, muri: [[-900.65, -674.75, .6], [-907.7, -666.25, .6]] },
];
