// Incidenti (palestra; PALESTRA.md): chi viene sbalzato da una moto, chi viene investito, la moto che cade, i veicoli come sagome solide.
// Usa js/fisica.js (corpi rigidi) e js/anatomia.js (il corpo umano). Solo numeri: chi disegna legge posizione e rotazione dai corpi.
import { Fisica, corpo, scatola, profilo, qasse, ruota } from './fisica.js?v=gt100';
import { Abbandono } from './anatomia.js?v=gt100';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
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
  return { P: [...giu.P, ...su.P], R: giu.R, H: hr, L, W: 2 * W, muso: hh, due: !!v.two };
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
// un veicolo per chi ci sbatte: le due ruote sono strette e basse (giu: coricate)
export const forma = (v, giu) => (v.two ? { L: v.L, W: v.W, H: giu ? 0.55 : 1.05, m: v.m, two: true } : v);
// il mondo intorno a uno o più punti [x, y, z, raggio] come ostacoli per la fisica: palazzi, muri, muretti, pali, auto in sosta
export function dintorni(W, VEHICLES, punti) {
  const O = [], visti = new Set(); for (const [x, y, z, r] of punti) for (const c of W.nearColliders(x, z, r, [], true)) {
    if (visti.has(c) || c.veh) continue; visti.add(c); const q = c.b; if (q && (q.dead || !c.c && !c.seg)) continue;
    if (q && q.car) { const it = q.item; if (!it || visti.has(it)) continue; visti.add(it); const v = VEHICLES[it._v]; if (v) O.push({ ...veicolo(forma(v), { x: it[0], y: it._y || y, z: it[1], yaw: it[2] }), m: 0 }); continue; }   // in sosta
    if (c.r) { const y1 = Math.max(c.y1 ?? 1e4, c.yr ?? -1e4), y0 = c.y0 ?? -1e4; if (y1 < y - 0.3 || y0 > y + 6) continue; O.push({ r: c.r, y0, y1 }); }
    else if (c.c) { const y0 = c.y0 ?? W.groundAt(c.c[0], c.c[1]); if (y0 > y + 5) continue; O.push({ c: [c.c[0], c.c[1], Math.min(c.c[2], 1.2)], y0: y0 - 0.5, y1: Math.max(y0, c.y1 ?? y0 + (q ? 1.6 : 4)), b: q }); }
    else if (c.seg) {
      if (c.w && c.w.dead) continue; const s = c.seg, a = c.ya ?? c.y, e = c.yb ?? c.y, H = c.h !== undefined ? c.h : (c.w && c.w.h) || 1, y0 = Math.min(a, e); if (H < 0.1 || y0 > y + 5 || y0 + H < y - 1) continue; const ex = s[2] - s[0], ez = s[3] - s[1], l = hyp(ex, ez) || 1, w = clamp(c.hw || 0.08, 0.06, 0.6), nx = -ez / l * w, nz = ex / l * w;
      O.push({ r: [s[0] + nx, s[1] + nz, s[2] + nx, s[3] + nz, s[2] - nx, s[3] - nz, s[0] - nx, s[1] - nz], y0: y0 - 1, y1: Math.max(a, e) + H });
    }
  }
  return O;
}
// chi viene investito, dopo l'urto (gt96): non viene mai sparato avanti. Preso col muso: le gambe se ne vanno con il paraurti, il corpo si carica sul cofano, passa su vetro e
// tetto e cade dietro. Preso di spigolo, piano, da una moto o da un muso alto e piatto (furgoni, autobus): scivola lungo il fianco e resta indietro. Preso dalla coda o
// dal fianco di un'auto che derapa: lì sì, va dove lo manda la carrozzeria. Dopo ogni F.passo: S.passo(dt). o: il veicolo (veicolo(...)), n: la faccia che l'ha preso
export const INVESTE = { avanti: 0.2, sopra: 0.32, alza: 34, lato: 26, piano: 6.5, spigolo: 0.74 };   // quota della velocità del veicolo che gli resta, metri sopra il tetto, spinte (m/s²), sotto quanti m/s non si vola, da che punto del muso è di spigolo
export class Investe {
  constructor(r, o, muso) {
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), h = r.p.hips.p, dx = h[0] - o.x, dz = h[2] - o.z, ls = dx * c - dz * s; Object.assign(this, { r, o, t: 0, v0: Math.max(0, (o.vx || 0) * s + (o.vz || 0) * c) }); const K = INVESTE;
    this.tipo = !muso ? 'fianco' : this.v0 < K.piano || o.due || o.muso > 1.25 || o.H > 1.78 || Math.abs(ls) > o.W / 2 * K.spigolo ? 'spigolo' : 'cofano'; this.lato = Math.sign(ls) || (Math.random() < 0.5 ? 1 : -1); this.su = K.sopra + 0.1 * Math.random();
    if (this.tipo === 'spigolo') r.suMax = 2.6;
    if (this.tipo === 'cofano') r.suMax = Math.max(r.suMax, Math.sqrt(2 * 9.81 * Math.max(0.3, o.H + this.su - 0.9)) + 0.4);
  }
  passo(dt) {
    if (this.fine || this.r.fermo) return; const { r, o, tipo } = this, K = INVESTE, s = Math.sin(o.yaw), c = Math.cos(o.yaw), P = r.p; this.t += dt; let x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0, M = 0; for (const n in P) { const b = P[n], m = b.m; M += m; x += m * b.p[0]; y += m * b.p[1]; z += m * b.p[2]; vx += m * b.v[0]; vy += m * b.v[1]; vz += m * b.v[2]; }
    x = x / M - o.x; y = y / M - o.y; z = z / M - o.z; vx /= M; vy /= M; vz /= M; const lf = x * s + z * c, ls = x * c - z * s, vf = vx * s + vz * c, vs = vx * c - vz * s, V = (o.vx || 0) * s + (o.vz || 0) * c, F = o.L / 2, W = o.W / 2, dentro = lf > -F - 0.2 && lf < F + 0.7 && Math.abs(ls) < W + 0.35; let af = 0, as = 0, ay = 0;
    if (this.t > 5 || lf < -F - 1.2) { this.fine = true; return; } if (tipo === 'fianco') return;
    if (y < 0.5 && dentro && this.t > 0.25 && V > 2) { o.no = r.gruppo; this.fine = true; for (const n in P) { P[n].v[0] += c * this.lato * 1.8 - s * vf * 0.8; P[n].v[2] += -s * this.lato * 1.8 - c * vf * 0.8; P[n].v[1] += 0.8; } return; }   // finito sotto: il veicolo ci passa sopra, non se lo porta davanti
    const tetto = K.avanti * Math.max(V, 0); if (vf > tetto && this.t > 0.03) af = -(vf - tetto) * Math.min(1, dt / 0.045); else if (dentro && y > 1 && V < 5 && vf > -1.6) af = -3 * dt;   // il veicolo gli passa sotto o di fianco; se intanto si ferma, scivola giù da dietro
    if (tipo === 'cofano') { const manca = o.H + this.su - y, serve = manca > 0 ? Math.sqrt(2 * 9.81 * manca) : 0; if (this.t < 0.32 && lf > -o.L * 0.2 && dentro && vy < serve) ay = Math.min(serve - vy, K.alza * dt); if (this.t > 0.6 && lf > F - 0.5) as = this.lato * K.lato * 0.5 * dt; }
    else { const vuole = this.lato * Math.min(5, Math.max(1.2, (W + 0.4 - this.lato * ls) / 0.22)); if (dentro && this.lato * vs < this.lato * vuole) as = this.lato * Math.min(Math.abs(vuole - vs), K.lato * dt); if (this.t < 0.15) ay = 5 * dt; }
    if (af || as || ay) for (const n in P) { const v = P[n].v; v[0] += s * af + c * as; v[1] += ay; v[2] += c * af - s * as; }
  }
}
export { Fisica };
