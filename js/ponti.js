// Ponti rifatti dal vero (gt85): il ponte dell'Aurelia fra Albisola Capo e Albissola Marina, con le ringhiere di ferro lavorato color ruggine, i marciapiedi, le coppie di
// pilastrini di pietra sopra le pile; accanto, più alto, il ponte celeste della passeggiata (la vecchia ferrovia) e il suo tratto di lungomare. Misure dalla carta regionale e
// dalle foto; quota, larghezza e cordoli stanno nei riquadri (tools/ponti.py: br.mano dice al disegno generico di stare fermo, br.mr dove si alza il marciapiede).
// Assi: s metri lungo il ponte, t verso il mare, y quota assoluta. La ringhiera pesa una sessantina di triangoli al metro: è disegnata solo coi ferri che si vedono.
import { asse } from './luoghi_centro.js?v=gt102';
import { TR } from './trame.js?v=gt102';

const sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k], impalcato = (S, id) => S.d.br.find((b) => b.id === id);
// quota lungo l'impalcato (stessi punti del piano di guida)
function quota(br) { const p = br.p, s = [0]; for (let k = 3; k < p.length; k += 3) s.push(s[s.length - 1] + Math.hypot(p[k] - p[k - 3], p[k + 2] - p[k - 1])); return (q) => { let i = 0; while (i < s.length - 2 && s[i + 1] < q) i++; const f = Math.max(0, Math.min(1, (q - s[i]) / (s[i + 1] - s[i] || 1))); return p[i * 3 + 1] * (1 - f) + p[i * 3 + 4] * f; }; }
const capi = (br) => { const p = br.p, n = p.length; return [[p[0], p[2]], [p[n - 3], p[n - 1]]]; };
// trave a sezione rettangolare che segue la quota: passo in metri
function trave(F, y, s0, s1, t0, t1, a, b, c, o = { s: 1, d: 1 }, passo = 8) {
  const n = Math.max(1, Math.ceil((s1 - s0) / passo)), { S, P } = F, q = S.quad;
  for (let i = 0; i < n; i++) {
    const u = s0 + (s1 - s0) * i / n, v = s0 + (s1 - s0) * (i + 1) / n, yu = y(u), yv = y(v);
    q(P(u, t1, yu + a), P(v, t1, yv + a), P(v, t1, yv + b), P(u, t1, yu + b), c); q(P(u, t0, yu + b), P(v, t0, yv + b), P(v, t1, yv + b), P(u, t1, yu + b), c);
    if (o.d) q(P(u, t0, yu + a), P(v, t0, yv + a), P(v, t0, yv + b), P(u, t0, yu + b), c); if (o.s) q(P(u, t0, yu + a), P(v, t0, yv + a), P(v, t1, yv + a), P(u, t1, yu + a), sc(c, .75));
  }
}
const urtoLungo = (S, F, y, s0, s1, t, h, hw = .12) => { const n = Math.max(1, Math.ceil((s1 - s0) / 12)); for (let i = 0; i < n; i++) { const u = s0 + (s1 - s0) * i / n, v = s0 + (s1 - s0) * (i + 1) / n, a = F.P(u, t, 0), b = F.P(v, t, 0), ya = y(u) + h, yb = y(v) + h; S.coll.push({ seg: [a[0], a[2], b[0], b[2]], y: Math.min(ya, yb) - h - .3, h: h + .3, ya, yb, hw }); } };
// ringhiera di ferro battuto: montanti quadri ogni metro abbondante, due correnti in alto e uno in basso, e in ogni campo un'asta di mezzo con quattro volute che si aprono
// dal centro verso gli angoli e due bacchette
function ferroBattuto(F, y, s0, s1, t, c, c2) {
  const { S, P } = F, n = Math.max(1, Math.round((s1 - s0) / 1.12)), L = (s1 - s0) / n, W = .013;
  S.trama(TR.metallo);
  trave(F, y, s0, s1, t - .03, t + .03, 1.0, 1.04, c); trave(F, y, s0, s1, t - .014, t + .014, .85, .875, c2, { d: 1 }); trave(F, y, s0, s1, t - .02, t + .02, .1, .135, c2, { d: 1 });
  const filo = (q, k) => { for (let i = 0; i + 1 < q.length; i++) { const [a, b] = q[i], [d, e] = q[i + 1], l = Math.hypot(d - a, e - b) || 1, x = -(e - b) / l * W, z = (d - a) / l * W; S.quad(P(a - x, t, b - z), P(d - x, t, e - z), P(d + x, t, e + z), P(a + x, t, b + z), k); } };
  // voluta dal centro del campo verso l'angolo: braccio curvo e ricciolo (u = -1/1 da che parte, v = -1/1 su o giù)
  const voluta = (m, y0, u, v) => { const q = [[m, y0], [m + u * .07, y0 + v * .1], [m + u * .16, y0 + v * .19], [m + u * .27, y0 + v * .3]]; for (let i = 0; i < 7; i++) { const a = Math.PI * (.62 - i * .3), r = .075 * (1 - i * .09); q.push([m + u * (.345 + Math.cos(a) * r), y0 + v * (.255 + Math.sin(a) * r)]); } return q; };
  for (let i = 0; i <= n; i++) {
    const s = s0 + L * i, yy = y(s); F.box(s - .022, s + .022, t - .022, t + .022, yy, yy + 1.0, c, { d: 1 }); if (i === n) break; const m = s + L / 2, ym = y(m), k = i % 3 ? c2 : sc(c2, .9);
    F.pan(m - .013, m + .013, ym + .1, ym + 1.0, t, k); for (const q of [.24, .76]) F.pan(s + L * q - .008, s + L * q + .008, ym + .1, ym + .87, t, k);
    for (const u of [-1, 1]) for (const v of [-1, 1]) filo(voluta(m, ym + .485, u, v), k);
  }
  S.trama(0); urtoLungo(S, F, y, s0, s1, t, 1.05);
}
// pilastrino di pietra: zoccolo, fusto, cappello a piramide bassa
function pilastrino(F, y, s, t, c, w = .21) {
  const { S, P } = F; S.trama(TR.consumato); F.box(s - w - .03, s + w + .03, t - w - .03, t + w + .03, y - .2, y + .2, c, { d: 1 }); F.box(s - w, s + w, t - w, t + w, y + .2, y + 1.06, c, { d: 1 }); F.box(s - w - .07, s + w + .07, t - w - .07, t + w + .07, y + 1.06, y + 1.18, sc(c, 1.06), { s: 1, d: 1 });
  const k = w + .07, q = [[s - k, t - k], [s + k, t - k], [s + k, t + k], [s - k, t + k]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; S.tri(P(a[0], a[1], y + 1.18), P(b[0], b[1], y + 1.18), P(s, t, y + 1.3), c); } S.trama(0);
  const a = F.P(s, t, 0); S.coll.push({ c: [a[0], a[2], w + .06], y0: y - .3, y1: y + 1.3 });
}
function lampione(F, y, s, t, verso, h = 8.6) { const { S } = F, c = S.lin(0x9aa3a8); S.trama(TR.metallo); F.box(s - .07, s + .07, t - .07, t + .07, y, y + 2.2, c, { d: 1 }); F.box(s - .05, s + .05, t - .05, t + .05, y + 2.2, y + h, c, { d: 1 }); const a = Math.min(t, t + verso * 1.1), b = Math.max(t, t + verso * 1.1); F.box(s - .03, s + .03, a, b, y + h - .06, y + h, c, { s: 1, d: 1 }); F.box(s - .14, s + .14, Math.min(t + verso * .7, t + verso * 1.4), Math.max(t + verso * .7, t + verso * 1.4), y + h - .02, y + h + .1, c, { s: 1, d: 1 }); S.trama(0); const p = F.P(s, t, 0); S.coll.push({ c: [p[0], p[2], .1] }); }
// pila in acqua: corpo di muratura coi rostri tondi, cappello
function pila(F, s, t0, t1, w, y1, c, S = F.S) {
  const m = F.P(s, (t0 + t1) / 2, 0), g = Math.min(S.ground(m[0], m[2]), 0) - 2, giro = (r, a) => { const q = []; for (let i = 0; i <= 6; i++) { const f = Math.PI * i / 6; q.push([s + Math.cos(f) * r, t1 + Math.sin(f) * r]); } for (let i = 0; i <= 6; i++) { const f = Math.PI * (1 + i / 6); q.push([s + Math.cos(f) * r, t0 + Math.sin(f) * r]); } return q; }, A = giro(w), B = giro(w * 1.14);
  const lati = (q, a, b) => q.forEach((e, i) => { const f = q[(i + 1) % q.length]; S.quad(F.P(...e, a), F.P(...f, a), F.P(...f, b), F.P(...e, b), c); }), sopra = (q, y) => { for (let i = 1; i + 1 < q.length; i++) S.tri(F.P(...q[0], y), F.P(...q[i], y), F.P(...q[i + 1], y), c); };
  S.trama(TR.pietra); lati(A, g, y1 - .35); lati(B, y1 - .35, y1); sopra(B, y1); S.trama(0); S.coll.push({ r: A.flatMap((e) => { const p = F.P(...e, 0); return [p[0], p[2]]; }), bb: (() => { const p = A.map((e) => F.P(...e, 0)), X = p.map((q) => q[0]), Z = p.map((q) => q[2]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; })(), y0: g, y1 });
}
// ------------------------------------------------------------------ ponte dell'Aurelia
function aurelia(S) {
  const br = impalcato(S, 62021659); if (!br) return; const [a, b] = capi(br), F = asse(S, a, b, [a[0] + 30, a[1] + 80]), y = quota(br), L = F.L, l = S.lin, hw = br.w / 2;
  const CEM = l(0x8f8b83), PAV = l(0x77746f), COR = l(0x9a968d), PIE = l(0xb0a998), RU = l(0x9a5a3c), RU2 = l(0x7f4a33), MA = l(0x6d5243), MA2 = l(0x5d483d), BI = l(0xe4e3dc), c0 = br.mr[0], h = br.mr[2], S0 = 1.6, S1 = 79.4;
  // soletta, travi di bordo, travi sotto
  S.trama(TR.consumato); trave(F, y, 0, L, -hw - .15, hw + .15, -.95, -.02, CEM); for (const t of [-4.6, -1.6, 1.6, 4.6]) trave(F, y, 0, L, t - .3, t + .3, -1.7, -.95, sc(CEM, .8)); for (const t of [-hw - .22, hw]) trave(F, y, 0, L, t, t + .22, -.3, h + .02, CEM);
  // marciapiedi di asfalto col cordolo di pietra consumato, righe
  for (const k of [-1, 1]) { const [p, q] = k > 0 ? [c0 + .16, hw] : [-hw, -c0 - .16]; S.trama(TR.asfalto); trave(F, y, 0, L, p, q, 0, h + .015, PAV, {}); S.trama(TR.lastre); trave(F, y, 0, L, Math.min(k * c0, k * (c0 + .16)), Math.max(k * c0, k * (c0 + .16)), 0, h + .02, COR, { d: 1 }); }
  S.trama(0); const riga = (t, w) => { for (let s = 0; s < L; s += 4) { const e = Math.min(L, s + 4); S.quad(F.P(s, t - w, y(s) + .05), F.P(e, t - w, y(e) + .05), F.P(e, t + w, y(e) + .05), F.P(s, t + w, y(s) + .05), BI); } }; for (const [t, w] of [[-3.6, .07], [3.6, .07], [0, .06]]) riga(t, w);
  // ringhiere fra i pilastrini a coppie, uno per parte del giunto; blocchi di pietra alle testate
  const G = [27, 53.2];
  for (const [t, c, c2] of [[-hw + .14, RU, RU2], [hw - .14, MA, MA2]]) {
    let da = S0; for (const g of [...G, null]) { ferroBattuto(F, y, da, g === null ? S1 : g - .75, t, c, c2); if (g !== null) for (const q of [-.5, .5]) pilastrino(F, y(g) + h, g + q, t, PIE); da = (g || 0) + .75; }
    for (const s of [S0 - 1.15, S1 + 1.15]) { S.trama(TR.consumato); const yy = y(s) + h; F.box(s - 1.1, s + 1.1, t - .34, t + .34, yy - .6, yy + .86, sc(PIE, .82), { d: 1 }); F.box(s - 1.18, s + 1.18, t - .42, t + .42, yy + .86, yy + 1.0, sc(PIE, .9), { s: 1, d: 1 }); S.trama(0); urtoLungo(S, F, () => yy, s - 1.1, s + 1.1, t, 1, .34); }
  }
  for (const g of G) pila(F, g, -4.6, 4.6, .8, y(g) - 1.7, l(0x8d877b));
  lampione(F, y(5.5) + h, 5.5, -hw + .42, 1); lampione(F, y(28.8) + h, 28.8, hw - .42, -1); lampione(F, y(73) + h, 73, hw - .42, -1);
  // limite di peso: cartello su due pali
  { const s = 54.6, t = hw - .4, yy = y(s) + h, G1 = l(0x9aa0a4); for (const q of [-.28, .28]) F.box(s + q - .025, s + q + .025, t - .025, t + .025, yy, yy + 3.2, G1, { d: 1 }); F.box(s - .02, s + .02, t - .42, t + .42, yy + 1.9, yy + 3.15, l(0xeeeeea), { s: 1, d: 1 }); const cc = (r, x, k) => { for (const v of [-1, 1]) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, e = (i + 1) / 14 * Math.PI * 2; S.tri(F.P(s + v * x, t, yy + 2.7), F.P(s + v * x, t + Math.cos(a) * r, yy + 2.7 + Math.sin(a) * r), F.P(s + v * x, t + Math.cos(e) * r, yy + 2.7 + Math.sin(e) * r), k); } }; cc(.33, .024, l(0xb8262a)); cc(.24, .028, l(0xf2f2ee)); for (const v of [-1, 1]) { F.S.quad(F.P(s + v * .03, t - .1, yy + 2.8), F.P(s + v * .03, t + .1, yy + 2.8), F.P(s + v * .03, t + .1, yy + 2.84), F.P(s + v * .03, t - .1, yy + 2.84), l(0x222222)); F.S.quad(F.P(s + v * .03, t - .02, yy + 2.56), F.P(s + v * .03, t + .02, yy + 2.56), F.P(s + v * .03, t + .07, yy + 2.8), F.P(s + v * .03, t + .03, yy + 2.8), l(0x222222)); } }
}
// ------------------------------------------------------------------ ponte celeste della passeggiata
// parapetto: montanti chiari inclinati in fuori appena, tre tubi, corrimano azzurro
function parapetto(F, y, s0, s1, t, c, cm, passo = 1.9) {
  const { S } = F, n = Math.max(1, Math.round((s1 - s0) / passo)); S.trama(TR.metallo); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, yy = y(s); F.box(s - .03, s + .03, t - .03, t + .03, yy - .35, yy + 1.08, c, { d: 1 }); }
  for (const h of [.2, .48, .76]) trave(F, y, s0, s1, t - .018, t + .018, h, h + .036, c, { d: 1 }); trave(F, y, s0, s1, t - .035, t + .035, 1.06, 1.12, cm); S.trama(0); urtoLungo(S, F, y, s0, s1, t, 1.1);
}
function celeste(S) {
  const br = impalcato(S, 66825022); if (!br) return; const [a, b] = capi(br), F = asse(S, a, b, [a[0] + 30, a[1] + 80]), y = quota(br), L = F.L, l = S.lin, hw = br.w / 2, AZ = l(0x9dc0cd), AZ2 = l(0x86aebf), GR = l(0xb9bcb8), BL = l(0x3f78a8), PAV = l(0xa39f97), PI = l(0x8a8478), G0 = 3.4, G1 = L - 4.6;
  // spalle di muratura: quella di levante coi due archi ciechi del sottopasso
  for (const [s0, s1] of [[-3.6, G0], [G1, L + 2.6]]) { S.trama(TR.pietra); F.box(s0, s1, -hw - .5, hw + .5, -1.5, y(s0) - .12, PI, { d: 1 }); S.trama(TR.lastre); trave(F, y, s0, s1, -hw - .6, hw + .6, -.12, .02, sc(PI, 1.15)); S.trama(0); const q = [[s0, -hw - .5], [s1, -hw - .5], [s1, hw + .5], [s0, hw + .5]].map((e) => F.P(...e, 0)), X = q.map((p) => p[0]), Z = q.map((p) => p[2]); S.coll.push({ r: q.flatMap((p) => [p[0], p[2]]), bb: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], y0: -2, y1: y(s0) - .3 }); }
  for (const t of [-hw - .52, hw + .52]) F.poli(F.curva(.4, 2.6, 2.4, 4.9), t, l(0x25221f));
  // piano di lastre, soletta chiara, due travi a parete piena con le nervature, traverse a sbalzo
  S.trama(TR.lastre); trave(F, y, -3.6, L + 2.6, -hw, hw, -.02, .03, PAV, {}, 8); S.trama(TR.metallo); trave(F, y, G0, G1, -hw - .1, hw + .1, -.22, -.02, GR);
  for (const t of [-2.05, 2.05]) { trave(F, y, G0, G1, t - .03, t + .03, -1.75, -.22, AZ); for (const h of [-1.8, -.32]) trave(F, y, G0, G1, t - .24, t + .24, h, h + .06, AZ2); }
  for (let s = G0 + .6; s < G1; s += 1.9) for (const k of [-1, 1]) { const yy = y(s), P = (t, h) => F.P(s, k * t, yy + h); F.box(s - .04, s + .04, Math.min(k * 2.08, k * 2.2), Math.max(k * 2.08, k * 2.2), yy - 1.75, yy - .3, AZ2, { d: 1 }); S.quad(P(2.08, -.95), P(2.08, -.25), P(hw + .1, -.25), P(hw + .1, -.36), GR); }
  // il tubo grosso appeso sul fianco verso il ponte dell'Aurelia
  { const t = -hw + .1, r = .22, c = l(0x4f5a60); let p = null; for (let i = 0; i <= 8; i++) { const f = i / 8 * Math.PI * 2, q = [t - .25 + Math.cos(f) * r, -2.0 + Math.sin(f) * r]; if (p) for (let s = G0; s < G1; s += 12) { const e = Math.min(G1, s + 12); S.quad(F.P(s, p[0], y(s) + p[1]), F.P(e, p[0], y(e) + p[1]), F.P(e, q[0], y(e) + q[1]), F.P(s, q[0], y(s) + q[1]), c); } p = q; } } S.trama(0);
  for (const g of [G0 + 25.4, G0 + 48.6]) pila(F, g, -2.4, 2.4, 1.25, y(g) - 1.8, PI);
  parapetto(F, y, -3.4, L + 2.4, -hw + .08, GR, BL);
  // verso il mare il parapetto gira attorno a due balconcini
  let da = -3.4; for (const m of [30, 52]) { parapetto(F, y, da, m - 2.2, hw - .08, GR, BL); const q = 1.7; S.trama(TR.lastre); trave(F, y, m - 2.2, m + 2.2, hw - .1, hw + q, -.2, .02, PAV); S.trama(0); parapetto(F, y, m - 2.2, m + 2.2, hw + q - .08, GR, BL); for (const s of [m - 2.2, m + 2.2]) { const A = F.P(s, hw - .08, 0), B = F.P(s, hw + q - .08, 0), H = asse(S, [A[0], A[2]], [B[0], B[2]], [A[0] + F.u[0], A[2] + F.u[1]]); parapetto(H, () => y(s), 0, H.L, 0, GR, BL, .9); } da = m + 2.2; } parapetto(F, y, da, L + 2.4, hw - .08, GR, BL);
}
// ------------------------------------------------------------------ passeggiata sulla vecchia ferrovia: piano di lastre sul muro verso la spiaggia, parapetto
function passeggiata(S) {
  const br = impalcato(S, 66825023); if (!br) return; const p = br.p, l = S.lin, hw = br.w / 2, PAV = l(0x9b978e), CEM = l(0xa49d90), GR = l(0xb9bcb8), BL = l(0x3f78a8), Q = []; for (let k = 0; k < p.length; k += 3) Q.push([p[k], p[k + 1], p[k + 2]]);
  const n = Q.map((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], x = b[0] - a[0], z = b[2] - a[2], L = Math.hypot(x, z); return [z / L, -x / L]; }), s = n[0][1] < 0 ? -1 : 1, V = (i, t, d = 0) => [Q[i][0] + n[i][0] * s * t, Q[i][1] + d, Q[i][2] + n[i][1] * s * t];
  for (let i = 0; i + 1 < Q.length; i++) {
    S.trama(TR.lastre); S.quad(V(i, -hw, .03), V(i + 1, -hw, .03), V(i + 1, hw, .03), V(i, hw, .03), PAV); S.quad(V(i, -hw, -.3), V(i + 1, -hw, -.3), V(i + 1, -hw, .03), V(i, -hw, .03), PAV);
    const f = (j) => { const q = V(j, hw + .02); return S.ground(q[0], q[2]) - 1.2 - q[1]; }, a = V(i, hw), b = V(i + 1, hw), F = asse(S, [a[0], a[2]], [b[0], b[2]], [a[0], a[2] + 50]), y = (q) => a[1] + (b[1] - a[1]) * q / F.L;
    S.trama(TR.consumato); S.quad(V(i, hw, f(i)), V(i + 1, hw, f(i + 1)), V(i + 1, hw, .16), V(i, hw, .16), CEM); S.trama(0); let da = 0; const T = []; for (const g of (S.d.tz && S.d.tz.g || []).map((g) => [(g.c[0] - a[0]) * F.u[0] + (g.c[1] - a[2]) * F.u[1], g.w / 2 + .1]).filter((g) => g[0] > 0 && g[0] < F.L).sort((x, z) => x[0] - z[0])) { T.push([da, g[0] - g[1]]); da = g[0] + g[1]; } T.push([da, F.L]);   // aperto dove scende una scala
    for (const [u, v] of T) { trave(F, y, u, v, -.26, .06, .0, .2, sc(CEM, 1.08)); parapetto(F, (q) => y(q) + .18, u + .05, v - .05, -.1, GR, BL); if (v - u > .3) { const A = F.P(u, 0, 0), B = F.P(v, 0, 0); S.coll.push({ seg: [A[0], A[2], B[0], B[2]], y: 0, h: Math.min(a[1], b[1]) - .2, hw: .15 }); } }
  }
}
// scalinata di mattoni dal marciapiede della strada, fra le due scarpate d'erba
function scalinata(S) {
  const F = asse(S, [-301.2, 922.4], [-298.4, 928.2], [-290, 920]), g = S.ground(-301.4, 921.8), n = 12, H = 6.32 - g, T = F.L / n, MAT = S.lin(0x8a4b3c), BI = S.lin(0xe8e9e6); S.trama(TR.mattoni);
  for (let i = 0; i < n; i++) F.box(i * T, F.L, -1.05, 1.05, g + H * i / n - .3, g + H * (i + 1) / n, MAT, { d: 1 }); S.trama(TR.metallo);
  const y = (s) => g + H * Math.min(1, s / F.L + .06); for (const t of [-1.0, 1.0]) { for (let i = 0; i <= 4; i++) { const s = F.L * i / 4; F.box(s - .025, s + .025, t - .025, t + .025, y(s) - .1, y(s) + .98, BI, { d: 1 }); } for (const h of [.35, .65, .95]) trave(F, y, 0, F.L, t - .02, t + .02, h, h + .045, BI, { d: 1, s: 1 }, 2); const a = F.P(0, t, 0), b = F.P(F.L, t, 0); S.coll.push({ seg: [a[0], a[2], b[0], b[2]], y: g - .5, h: 1.5, ya: g + 1, yb: 7.3 }); } S.trama(0);
}
export const PONTI_PUNTI = [
  { x: -350, z: 935, muri: [[-311, 942, 3], [-303, 943, 6], [-296, 942, 4], [-274, 938, 13], [-250, 935, 13], [-234, 933, 9]], vuoti: [[-306.5, 940, 5.5], [-298, 940.5, 3], [-290, 937.5, 3], [-282, 935, 3], [-300, 925, 2.6], [-316, 917, 2.4], [-321, 912, 2.2]], fai(S) { aurelia(S); celeste(S); passeggiata(S); scalinata(S); } },
];
