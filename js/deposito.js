// Deposito dei veicoli rimossi (gt101), alla Pace, sulla destra salendo, dove finisce la mappa: piazzale di cemento scavato nel pendio, recinto di
// lamiera, due cancelli sempre aperti (si entra da sotto, si esce da sopra), otto posti in fila, il casotto e due lampioni.
// Riferimento del posto: a = metri lungo la strada (in salita), c = metri verso destra dalla mezzeria. Chi ci porta i veicoli è js/rimozione.js.
import { asse } from './luoghi_centro.js?v=gt100';
import { scritta } from './luoghi_capo.js?v=gt100';
import { TR } from './trame.js?v=gt100';

const OX = -591.9, OZ = -2435.7, AX = -0.5, AZ = -0.866, CX = 0.866, CZ = -0.5;
export const qua = (a, c) => [OX + AX * a + CX * c, OZ + AZ * a + CZ * c];
export const DEP = {
  x: OX + CX * 22, z: OZ + CZ * 22, yaw: Math.atan2(AX, AZ), ingresso: qua(-16, 5), R: 190,   // R: entro quanti metri i veicoli in deposito sono veri
  posti: Array.from({ length: 8 }, (_, i) => 11 + 3.5 * i),                                    // c di ogni posto; il centro sta ad a = 0
  strada: -27, uscita: 31,                                                                     // dove il carro lascia la corsia e dove la riprende (a)
};
const A0 = -22, A1 = 24, C0 = 7, C1 = 42, GI = [-20, -11], GU = [14, 23];   // piazzale e cancelli (ingresso, uscita)
const piano = (a, c) => 43.93 + 0.025 * a + 0.05 * (c - 6);

// i muretti della strada si aprono davanti ai due cancelli, quelli del terreno spariscono dal piazzale: restano i pezzi fuori (i tipi 9-13, coi punti a terne, sono guard-rail dall'altra parte)
const dentro = (x, z) => { const u = x - OX, v = z - OZ, a = u * AX + v * AZ, c = u * CX + v * CZ; return (a > A0 - 1.5 && a < A1 + 1.5 && c > C0 - 0.6 && c < C1 + 1.5) || (c > 2.5 && c < C0 + 1 && [GI, GU].some((g) => a > g[0] - 1.3 && a < g[1] + 1.3)); };
function muri(w) {
  const p = w[2], out = []; let run = [], via = 0;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.max(1, Math.ceil(L / 0.3)); let o = -1;   // -1: fuori dal tratto tenuto
    for (let k = 0; k <= n; k++) { const t = k / n, x = p[i] + (p[i + 2] - p[i]) * t, z = p[i + 1] + (p[i + 3] - p[i + 1]) * t; if (dentro(x, z)) { via = 1; if (o >= 0) run.push(x, z); if (run.length > 3) out.push([w[0], w[1], run, ...w.slice(3)]); run = []; o = -1; } else { if (!run.length || k === n) run.push(x, z); o = k; } }
  }
  if (run.length > 3) out.push([w[0], w[1], run, ...w.slice(3)]); return via ? out : false;
}
// il terreno diventa il piano inclinato del piazzale, con due metri e mezzo in più attorno: la scarpata comincia fuori dal recinto
function spiana(d) {
  for (let j = 0; j <= 80; j++) for (let k = 0; k <= 80; k++) {
    const x = d.ox + k * 2.5 - OX, z = d.oz + j * 2.5 - OZ, a = x * AX + z * AZ, c = x * CX + z * CZ;
    if (a > A0 - 3.4 && a < A1 + 3.4 && c > 5.6 && c < C1 + 3.4) d.h[j * 81 + k] = Math.round(piano(a, c) * 20);
  }
  for (const q of [d, d.pv]) if (q && q.wl) q.wl = q.wl.flatMap((w) => ((w[0] < 9 || w[0] > 13) && Array.isArray(w[2]) && typeof w[2][0] === 'number' && muri(w)) || [w]);
}
function fai(S) {
  const l = S.lin, sc = (q, k) => q.map((v) => v * k), P = (a, c, y) => { const [x, z] = qua(a, c); return [x, y, z]; }, Y = piano;
  const CEM = l(0x9c978c), CEM2 = l(0x8b867c), LAM = l(0x5f7f73), LAM2 = l(0x557367), PALO = l(0x6e7378), GIA = l(0xe2a61e), BIA = l(0xe4e2da), SCU = l(0x23282c), BLU = l(0x2c4c6e);
  // pavimento a lastre, e i due raccordi con la strada
  S.trama(TR.cemento);
  for (let a = A0; a < A1; a += 5.75) for (let c = C0, i = 0; c < C1 - 0.1; c += 5, i++) { const b = a + 5.75, e = c + 5; S.quad(P(a, c, Y(a, c) + 0.025), P(b, c, Y(b, c) + 0.025), P(b, e, Y(b, e) + 0.025), P(a, e, Y(a, e) + 0.025), sc(CEM, 0.96 + 0.05 * ((i * 7 + Math.round(a)) % 3))); }
  S.trama(TR.asfalto);
  for (const [g0, g1] of [GI, GU]) for (let c = 3.6; c < C0 - 0.01; c += 0.85) for (let a = g0 - 1; a < g1 + 0.9; a += 1) { const h = (u, v) => { const [x, z] = qua(u, v); return v > C0 - 0.05 ? Y(u, v) + 0.025 : S.ground(x, z) + 0.03; }, b = a + 1, e = c + 0.85; S.quad(P(a, c, h(a, c)), P(b, c, h(b, c)), P(b, e, h(b, e)), P(a, e, h(a, e)), l(0x5b5a57)); }
  S.trama(0);
  // righe degli otto posti
  for (let i = 0; i <= 8; i++) { const c = 9.25 + 3.5 * i, w = 0.06; S.quad(P(-2.9, c - w, Y(-2.9, c - w) + 0.04), P(2.9, c - w, Y(2.9, c - w) + 0.04), P(2.9, c + w, Y(2.9, c + w) + 0.04), P(-2.9, c + w, Y(-2.9, c + w) + 0.04), GIA); }
  // recinto: cordolo di cemento, lamiera grecata, pali; (a0, c0) → (a1, c1), si guarda da dentro e da fuori
  const recinto = (a0, c0, a1, c1) => {
    const p = qua(a0, c0), q = qua(a1, c1), L = Math.hypot(a1 - a0, c1 - c0), n = Math.max(1, Math.round(L / 2.5)), at = (t, y, s = 0) => { const a = a0 + (a1 - a0) * t - (c1 - c0) / L * s, c = c0 + (c1 - c0) * t + (a1 - a0) / L * s; return P(a, c, Y(a0 + (a1 - a0) * t, c0 + (c1 - c0) * t) + y); };
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n; S.trama(TR.cemento); for (const s of [-0.12, 0.12]) S.quad(at(t0, -0.6, s), at(t1, -0.6, s), at(t1, 0.45, s), at(t0, 0.45, s), CEM2); S.quad(at(t0, 0.45, -0.12), at(t1, 0.45, -0.12), at(t1, 0.45, 0.12), at(t0, 0.45, 0.12), CEM);
      S.trama(TR.metallo); const m = 10; for (let k = 0; k < m; k++) { const u0 = t0 + (t1 - t0) * k / m, u1 = t0 + (t1 - t0) * (k + 1) / m, s0 = k % 2 ? 0.035 : -0.035, s1 = -s0; S.quad(at(u0, 0.5, s0), at(u1, 0.5, s1), at(u1, 2.3, s1), at(u0, 2.3, s0), k % 2 ? LAM : LAM2); }
    }
    for (let i = 0; i <= n; i++) { const o = at(i / n, 0); S.post(o[0], o[2], 0.05, o[1], o[1] + 2.42, PALO); }
    S.trama(0); S.coll.push({ seg: [...p, ...q], y: Math.min(Y(a0, c0), Y(a1, c1)) - 0.5, h: 2.8, ya: Y(a0, c0) + 2.3, yb: Y(a1, c1) + 2.3, hw: 0.12 });
  };
  recinto(A0, C0, GI[0], C0); recinto(GI[1], C0, GU[0], C0); recinto(GU[1], C0, A1, C0); recinto(A0, C1, A0, C0); recinto(A1, C0, A1, C1); recinto(A1, C1, A0, C1);
  // ante dei cancelli, scorrevoli, tirate da parte dietro il recinto
  S.trama(TR.metallo);
  for (const [g0, g1] of [[GI[1], GI[1] + 8.6], [GU[0] - 8.6, GU[0]]]) { const c = C0 + 0.3, y = (a) => Y(a, c); for (const h of [0.15, 1.1, 2.0]) S.quad(P(g0, c, y(g0) + h), P(g1, c, y(g1) + h), P(g1, c, y(g1) + h + 0.08), P(g0, c, y(g0) + h + 0.08), GIA); for (let a = g0; a < g1 + 0.01; a += 0.43) S.quad(P(a - 0.02, c, y(a) + 0.15), P(a + 0.02, c, y(a) + 0.15), P(a + 0.02, c, y(a) + 2.08), P(a - 0.02, c, y(a) + 2.08), PALO); }
  S.trama(0);
  // casotto: un prefabbricato bianco contro il fondo, porta e finestra verso il piazzale
  { const a0 = -9, a1 = -3, F = asse(S, qua(a1, C1 - 0.5), qua(a0, C1 - 0.5), qua(-6, 20)), y = Y(-6, C1) - 0.15, B = sc(BIA, 1);
    F.box(0, F.L, 0, 2.5, y - 0.3, y + 2.65, B); S.trama(TR.metallo); F.box(-0.08, F.L + 0.08, -0.05, 2.6, y + 2.65, y + 2.8, LAM2, { s: 1, d: 1 }); S.trama(0);
    F.vano(1.2, 0.9, y + 0.05, y + 2.1, 2.5, BLU, PALO, null, 0.06, 0.04); F.vano(3.9, 2.2, y + 0.95, y + 2.05, 2.5, SCU, PALO, null, 0.06, 0.04); F.box(0.6, 1.8, 2.5, 3.1, y - 0.3, y + 0.04, CEM2);
    const q = [F.P(0, 0, 0), F.P(F.L, 0, 0), F.P(F.L, 2.5, 0), F.P(0, 2.5, 0)].flatMap((v) => [v[0], v[2]]), xs = q.filter((_, i) => !(i & 1)), zs = q.filter((_, i) => i & 1); S.coll.push({ r: q, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], y0: y - 0.3, y1: y + 2.8 }); }
  // insegna sul recinto, verso la strada
  { const F = asse(S, qua(11.5, C0 - 0.16), qua(-8.5, C0 - 0.16), qua(0, 0)), y = Y(1.5, C0) + 2.5, t0 = 0;
    for (const s of [3.2, 16.8]) F.box(s - 0.05, s + 0.05, t0 - 0.1, t0, y - 2.4, y + 1.05, PALO); F.box(2.6, 17.4, t0, t0 + 0.06, y, y + 1.15, GIA, { s: 1, d: 1 });
    scritta(F, 'DEPOSITO', 3.0, t0 + 0.07, y + 0.5, 0.5, SCU); scritta(F, 'SOCCORSO STRADALE', 3.0, t0 + 0.07, y + 0.12, 0.26, SCU); }
}
const vuoti = []; for (const a of [-17, -5, 7, 19]) for (const c of [12, 24, 36]) { const [x, z] = qua(a, c); vuoti.push([x, z, 9.5]); }
export const DEPOSITO_PUNTI = [{ x: DEP.x, z: DEP.z, vuoti, spiana, fai, arredi: [[...qua(-21.3, 26), Math.atan2(AX, AZ), 62], [...qua(8, 41.3), Math.atan2(-CX, -CZ), 62]] }];
// il piazzale sta a cavallo di due riquadri: ognuno spiana la sua parte
{ const [x, z] = qua(0, 8); if (Math.floor((x + 600) / 200) !== Math.floor((DEP.x + 600) / 200)) DEPOSITO_PUNTI.push({ x, z, spiana, fai() { } }); }
