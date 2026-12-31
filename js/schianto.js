// Incidenti (palestra; PALESTRA.md): chi viene sbalzato da una moto, chi viene investito, la moto che cade, i veicoli come sagome solide.
// Usa js/fisica.js (corpi rigidi) e js/anatomia.js (il corpo umano). Solo numeri: chi disegna legge posizione e rotazione dai corpi.
import { Fisica, corpo, scatola, profilo, qasse, ruota } from './fisica.js';
import { Abbandono } from './anatomia.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const SCHIANTO = {
  alza: 1.2, alzaV: 0.13, alzaMax: 5,   // quanto il pilota si alza dalla sella: m/s fissi, per ogni m/s perso dalla moto, al massimo (la ruota dietro si solleva e lo lancia)
  avanti: 0.96,                         // quanta della velocità della moto gli resta: continua dritto dov'era diretto
  tono: 1,                              // quanto si irrigidisce e si ripara chi è cosciente (0: corpo molle da subito)
  scavalca: 0.95,                       // quanto è inclinato, per chi ci sbatte, il fianco sopra i finestrini (radianti): il busto ci si piega sopra e lo scavalca invece di fermarsi lì
  strada: 0.62 };                        // quanto frena l'asfalto chi striscia (più alto: scivola meno)
// la sagoma di un veicolo dalle misure del catalogo (VEHICLES[i].P): cofano, parabrezza, tetto e coda con la loro pendenza. Chi arriva basso
// si ferma sulla fiancata, chi è più alto del cofano ci passa sopra: prima ogni veicolo era un muro alto due metri e venti
export function sagoma(v) {
  const P = v.P || {}, L = P.L || v.L || 4.3, F = L / 2, W = P.W || (v.W || 1.8) / 2, y0 = P.y0 || 0.18, hr = P.hr || v.H || 1.45, hh = P.hh || hr * 0.54, hb = P.hb || hr * 0.68, dA = P.dA ?? L * 0.27, dB = P.dB ?? L * 0.45, eC = P.eC ?? L * 0.2, eD = P.eD ?? L * 0.08, yD = Math.min(P.yD || hb, hr - 0.05);
  const giu = profilo([[F, y0], [F, hh - (P.nose || 0.15)], [F - 0.35, hh], [F - dA, Math.max(hb, hh)], [-F, yD], [-F, y0]], W), su = profilo([[F - dA, hb - 0.1], [F - dB, hr], [-F + eC, hr], [-F + eD, yD - 0.1]], W, { y: hb - 0.12, a: SCHIANTO.scavalca });
  return { P: [...giu.P, ...su.P], R: giu.R, H: hr };
}
export const veicolo = (v, o) => ({ ...sagoma(v), m: o.m || v.m || 1200, I: (o.m || v.m || 1200) * 1.9, x: o.x, y: o.y || 0, z: o.z, yaw: o.yaw || 0, vx: o.vx || 0, vz: o.vz || 0, w: 0, mu: 0.35, e: 1 });
// la moto senza nessuno sopra: un corpo solo, che cade, striscia e gira. L, W: misure del catalogo; ruote di raggio r
export function motoLibera(F, { x, y = 0, z, yaw, v: [vx, vy, vz], w = [0, 0, 0], m = 190, L = 2.1, W = 0.38, r = 0.32, piega = 0, sdraiata = false }) {
  const a = L / 2 - r, c = 0.52, q = qasse(0, 1, 0, yaw), p = qasse(0, 0, 1, piega), Q = [0, 0, 0, 1]; Q[0] = q[1] * p[2]; Q[1] = q[1] * p[3]; Q[2] = q[3] * p[2]; Q[3] = q[3] * p[3];
  const S = []; for (const s of [1, -1]) for (let i = 0; i < 8; i++) S.push([0, r - c + Math.cos(i * Math.PI / 4) * (r - 0.075), s * a + Math.sin(i * Math.PI / 4) * (r - 0.075), 0.075]);   /* ruote: un giro di sfere piccole, così sdraiata la moto sta bassa */ S.push([W, 1.0 - c, a - 0.32, 0.05], [-W, 1.0 - c, a - 0.32, 0.05], [0.24, 0.36 - c, -0.05, 0.06], [-0.24, 0.36 - c, -0.05, 0.06], [0, 0.86 - c, 0.15, 0.16], [0, 0.8 - c, -0.5, 0.13], [0.15, 0.55 - c, 0.15, 0.1], [-0.15, 0.55 - c, 0.15, 0.1]);
  const b = corpo({ nome: 'moto', m, I: scatola(m, 0.55, 0.95, L * 0.8), S, mu: 0.42, e: 0.08 }); b.q = Q; const o = ruota([0, 0, 0], Q, [0, c, 0]); b.p = [x + o[0], y + o[1], z + o[2]]; { let g = 0; for (const k of b.S) g = Math.min(g, b.p[1] - y + ruota([0, 0, 0], Q, k.o)[1] - k.r); b.p[1] -= g; }   /* mai sotto l'asfalto in partenza */ b.v = [vx, vy, vz]; b.w = [w[0], w[1] + (Math.random() - 0.5) * 0.8, w[2]]; const d = sdraiata ? 0 : (Math.random() < 0.5 ? -1 : 1) * 1.3; b.w[0] += Math.sin(yaw) * d; b.w[2] += Math.cos(yaw) * d;   /* nessuna moto resta in piedi da sola */ b.c = c; b.giroMax = sdraiata ? 2.6 : 5.5; if (sdraiata) b.mu = 0.24;   /* sdraiata: le gomme hanno già perso presa, scivola sul fianco e non si rialza */ b.gruppo = -(++motoLibera.n); F.corpi.push(b); return b;
}
motoLibera.n = 0;
// il pilota si stacca dalla moto. V: velocità della moto un attimo prima dell'urto; dv: quanta ne ha persa la moto (vettore); corpo in sella
// (hero.body()), D: PERSONA.D. Va avanti per inerzia, si alza dalla sella e comincia a girare in avanti; se la moto cade di lato scivola via con lei
export function disarciona(F, D, B, w, V, dv = [0, 0, 0], o = {}) {
  const K = SCHIANTO, p = Math.hypot(dv[0], dv[2]), v = Math.hypot(V[0], V[2]) || 1, nx = V[0] / v, nz = V[2] / v, su = o.su ?? (p > 2 ? Math.min(K.alzaMax, K.alza + K.alzaV * p) : 0.3), g = o.giro ?? Math.min(4.5, 0.12 * p);   // gira attorno all'asse di traverso: la testa va avanti
  const r = new Abbandono(F, B, w, { D, v: [V[0] * K.avanti, (V[1] || 0) + su, V[2] * K.avanti], w: [nz * g, o.vite || 0, -nx * g], tono: K.tono, massa: o.massa || 78, q: o.q }); w.lancio = r; if (o.moto) r.scontra(o.moto); return r;
}
// una persona a piedi (o in caduta) che perde il controllo del corpo: investita, travolta, caduta da un tetto. Gli ostacoli in F fanno il resto
export function travolto(F, D, B, w, o = {}) { const r = new Abbandono(F, B, w, { D, v: [w.vx || 0, w.vy || 0, w.vz || 0], tono: SCHIANTO.tono * (o.tono ?? 1), massa: o.massa || 74, ...o.moto }); w.lancio = r; return r; }
export { Fisica };
