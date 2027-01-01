// Chi guida la moto snodata (js/due_modello.js). Il corpo è quello del protagonista (js/persona.js), ma la posa si scrive direttamente sulle sue ossa: le mani
// stringono davvero le manopole dove sono adesso, sterzo compreso, i piedi stanno sulle pedane, le ginocchia al serbatoio. Nessuna mossa registrata: solo molle,
// così un comando cambiato a metà non fa scatti. In curva le parti partono una dopo l'altra, come fa una persona: sguardo, spalle, bacino, moto, ginocchio.
//   · piano è la moto ad andare giù e lui resta quasi dritto; a velocità medie piega con lei; forte esce col bacino dalla parte della curva (gusto dell'utente)
//   · il busto ha il suo peso: arriva in ritardo quando la moto rotola, va avanti in frenata e indietro col gas, sobbalza sulle buche
//   · la testa tende a restare dritta rispetto al terreno e guarda dove si va
//   const p = new PilotaDue(CHI); p.sali(M); ogni fotogramma, dopo M.pone(t) e M.aggiorna(t): p.aggiorna(dt, t, comandi); p.scendi() lascia il corpo agli altri
// Da t.vis usa lat (bacino), busto, bustoAv, su; se mancano li fanno le molle di qui. Non cambia la strada della moto.
import * as THREE from 'three';
import { PERSONA, BI, qmul, qax, qnl, qrot, qinv } from './persona.js?v=gt100';
import { lin, carMaterial } from './models.js?v=gt100';
// dritto, piano (km/h), sporge, forte (km/h): i valori scelti dall'utente il 31-12-2026 per js/pilota.js. testa: quanta piega toglie la testa
export const PIL = { dritto: 0.85, piano: 75, sporge: 0.55, forte: 125, testa: 0.75, sguardo: 1, inerzia: 1, sobbalzi: 1, vivo: 1 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, { hypot, sin, cos, sqrt, abs, atan2, acos, sign, max, min, PI } = Math;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ff = (o, a, b) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; }, nrm = (o) => { const l = hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; }, via = (o, d) => { const k = dot(o, d); o[0] -= d[0] * k; o[1] -= d[1] * k; o[2] -= d[2] * k; return o; }, piu = (o, a, b, k = 1) => { o[0] = a[0] + b[0] * k; o[1] = a[1] + b[1] * k; o[2] = a[2] + b[2] * k; return o; };
const QM = new THREE.Matrix4(), QQ = new THREE.Quaternion(), XX = new THREE.Vector3(), YY = new THREE.Vector3(), ZZ = new THREE.Vector3(), base = (o, x, y, z) => { QQ.setFromRotationMatrix(QM.makeBasis(XX.set(x[0], x[1], x[2]), YY.set(y[0], y[1], y[2]), ZZ.set(z[0], z[1], z[2]))); o[0] = QQ.x; o[1] = QQ.y; o[2] = QQ.z; o[3] = QQ.w; return o; };
const NE = [0, 0, 0], _x = [0, 0, 0], _y = [0, 0, 0], _z = [0, 0, 0], _d = [0, 0, 0], _e = [0, 0, 0], _f = [0, 0, 0], _o = [0, 0, 0];
// molla smorzata che non scappa a nessun passo: w rad/s, z smorzamento, a spinta in più (m/s² o rad/s²)
class Molla { constructor(w, z) { this.w = w; this.z = z; this.x = 0; this.v = 0; } va(c, dt, a = 0, w = this.w) { const f = 1 + 2 * dt * this.z * w, d = f + dt * dt * w * w; this.v = (this.v + dt * (w * w * (c - this.x) + a)) / d; this.x += dt * this.v; return this.x; } }
// osso con l'asse -y lungo d e la cerniera (asse x) lungo h
const osso = (o, d, h) => { piu(_x, h, NE); nrm(via(_x, d)); _y[0] = -d[0]; _y[1] = -d[1]; _y[2] = -d[2]; ff(_z, _x, _y); return base(o, _x, _y, _z); };

// ---------------------------------------------------------------- casco integrale: calotta, mentoniera, visiera
let CASCO = null;
function casco() {
  if (CASCO) return CASCO; const AZ = [-180, -150, -125, -100, -82, -70, -52, -34, -17, 0, 17, 34, 52, 70, 82, 100, 125, 150, 180], EL = [90, 72, 55, 40, 27, 22, 9, -4, -13, -17, -28, -40, -52], P = [], N = [], C = [], M = [], pt = [];
  for (const e of EL) for (const a of AZ) { const E = e * PI / 180, A = a * PI / 180, f = max(0, cos(A)), g = e < -4 ? sst(-4, -30, e) : 0, vis = abs(a) < 70 && e < 24 && e > -18 ? 1 : 0; let r = 1 - 0.018 * vis; const x = 0.121 * cos(E) * sin(A) * (1 - 0.10 * g) * r, z = 0.143 * cos(E) * cos(A) * r + g * f * f * 0.034 - (1 - f) * 0.006 * g, y = 0.130 * sin(E) * (e > 0 ? 1.03 : 1.42 - 0.14 * f); pt.push([x, 0.073 + y, 0.014 + z]); }
  const n = AZ.length, G = new THREE.BufferGeometry(), I = []; for (let i = 0; i + 1 < EL.length; i++) for (let j = 0; j + 1 < n; j++) { const a = i * n + j; I.push([a, a + n, a + 1, a + 1, a + n, a + n + 1]); }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pt.flat(), 3)); t.setIndex(I.flat()); t.computeVertexNormals(); const no = t.attributes.normal; for (let i = 0; i < EL.length; i++) { const a = i * n, b = a + n - 1; for (const k of ['X', 'Y', 'Z']) { const v = (no['get' + k](a) + no['get' + k](b)) / 2; no['set' + k](a, v); no['set' + k](b, v); } }
  for (const q of I) { const k = q[0], i = Math.floor(k / n), j = k % n, a = (AZ[j] + AZ[j + 1]) / 2, e = (EL[i] + EL[i + 1]) / 2, v = abs(a) < 70 && e < 22 && e > -13, bordo = !v && abs(a) < 82 && e < 27 && e > -17, c = lin(v ? '#0b1016' : bordo ? '#141517' : e < -46 ? '#141517' : abs(a) < 20 && e < -28 && e > -40 ? '#1b1c1e' : '#ffffff'), m = v ? 6 : bordo || e < -46 || abs(a) < 20 && e < -28 && e > -40 ? 0 : 1; for (const p of q) { P.push(...pt[p]); N.push(no.getX(p), no.getY(p), no.getZ(p)); C.push(c.r, c.g, c.b); M.push(m); } } t.dispose();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('pm', new THREE.Float32BufferAttribute(M, 1)); return (CASCO = G);
}
// guanti: i vertici che seguono mani e dita si tingono di scuro
function guanti(g) { const s = g.attributes.skinIndex, w = g.attributes.skinWeight, c = g.attributes.color, M = new Set(['hand', 'fing', 'tip', 'thumb'].flatMap((k) => [BI[k + 'L'], BI[k + 'R']])); for (let i = 0; i < s.count; i++) { let q = 0; for (let j = 0; j < 4; j++) if (M.has(s.array[i * 4 + j])) q += w.array[i * 4 + j]; if (q > 120) c.setXYZ(i, 0.005, 0.013, 0.022); } c.needsUpdate = true; }

export class PilotaDue {
  constructor(chi, colCasco = 0xe6e7e4) {
    this.chi = chi; this.B = null; this.M = null; this.su = false; this.mat = carMaterial(); this.mat.userData.u.uPaint.value.setHex(colCasco); this.casco = new THREE.Mesh(casco(), this.mat); this.casco.castShadow = true; this.casco.matrixAutoUpdate = false; this.casco.visible = false; chi.group.add(this.casco);
    const C = this.casco, io = this; C.updateMatrixWorld = function (f) { if (io.B) { C.matrix.copy(io.B.bm[BI.head]); C.matrixWorldNeedsUpdate = true; } THREE.Mesh.prototype.updateMatrixWorld.call(C, f); };   // segue la testa anche quando il corpo lo muove una caduta
    this.q = { H: [0, 0, 0, 1], C: [0, 0, 0, 1], T: [0, 0, 0, 1] }; this.man = { p: [0, 0, 0], g: [0, 0, 0] }; this.azzera();
  }
  azzera() { this.m = { sg: new Molla(24, 0.92), sp: new Molla(16, 0.8), ba: new Molla(6, 0.85), lat: new Molla(9, 0.9), bu: new Molla(7.5, 0.38), su: new Molla(22, 0.35), av: new Molla(8, 0.5), g1: new Molla(7, 0.75), g2: new Molla(7, 0.75), ch: new Molla(3, 1), pz: new Molla(7, 0.9), an: new Molla(6, 1) }; Object.assign(this, { giu: 0, lato: 1, u0: null, l0: null, p0: 0, vy0: null, ax: 0, pp: 0, az: 0, tt: 0, fer: 0, retro: 0, passi: 0 }); }
  sali(M) { this.M = M; this.B = this.chi.body(); this.azzera(); this.su = true; this.casco.visible = true; this.chi.helmet(false); if (this.chi.group.children) { const h = this.chi.J.hair; if (h) h.visible = false; } this.B.helmet(true); if (this.gg !== this.B.mesh.geometry) { this.gg = this.B.mesh.geometry; guanti(this.gg); } }
  scendi() { this.su = false; this.casco.visible = false; this.dentro = false; this.chi.helmet(true); this.chi.snap(); }
  // stato: quello che serve della moto, ricavato dal corpo della fisica
  aggiorna(dt, t, inp) {
    const M = this.M; if (!this.su || !M || !this.B) return; const m = this.m, K = PIL, v = t.vis || {}, I = inp || NIENTE; dt = clamp(dt, 1e-4, 0.05); this.tt += dt;
    const phi = clamp(t.lean, -1.3, 1.3), u = t.u, km = abs(u) * 3.6, r = t.om[1], beccheggio = clamp(t.becco, -1.5, 1.5), vy = t.v[1]; if (this.u0 === null || abs(u - this.u0) > 8) { this.u0 = u; this.l0 = phi; this.p0 = 0; this.vy0 = vy; }
    // accelerazioni sentite in sella (m/s², rad/s²), ripulite
    const a1 = clamp((u - this.u0) / dt, -14, 14), p = clamp((phi - this.l0) / dt, -6, 6), pp = clamp((p - this.p0) / dt, -60, 60), av = clamp((vy - this.vy0) / dt, -40, 40); this.u0 = u; this.l0 = phi; this.p0 = p; this.vy0 = vy; this.ax += (a1 - this.ax) * min(1, dt * 14); this.pp += (pp - this.pp) * min(1, dt * 16); this.az += (av - this.az) * min(1, dt * 40);
    const s = -clamp(I.sterzo || 0, -1, 1), peso = clamp(I.peso || 0, -1, 1), piano = 1 - sst(K.piano * 0.45, K.piano, km), forte = sst(K.forte, K.forte + 55, km) * K.sporge, medio = sst(25, 70, km), curva = clamp(r * u / 9.81, -1.2, 1.2), att = M.appigli, sport = M.misure.tipo === 'sport' ? 1 : 0, scoot = att.piatta ? 1 : 0;
    // ---- le molle, in ordine di partenza
    // lo sguardo va dove si vuole andare, non dove la moto sta già girando: arriva prima di lei, e all’uscita si raddrizza prima
    const sg = m.sg.va(clamp(0.5 * s * (1 - 0.4 * sst(15, 45, abs(u))) * sst(1, 4, abs(u)) + 0.42 * (0.3 * curva + 0.6 * s * sst(1, 4, u)) + (abs(u) < 3 ? 0.9 * t.ruote[0].del : 0), -0.75, 0.75) * K.sguardo, dt), sp = m.sp.va(s * sst(3, 10, abs(u)), dt), misto = clamp(0.55 * s + 0.65 * phi, -1, 1);
    const fuori = m.ba.va(misto * (forte * 0.26 + medio * (sport ? 0.045 : 0.025)) * (scoot ? 0.5 : 1), dt), hx = m.lat.va(v.lat !== undefined ? clamp(v.lat, -0.2, 0.2) : fuori, dt);
    const dritto = K.dritto * piano, bFis = v.busto !== undefined ? clamp(v.busto, -0.9, 0.9) : null, bu = bFis !== null ? m.bu.va(bFis, dt, 0, 22) : m.bu.va(-dritto * phi + 0.10 * s * medio, dt, -0.35 * this.pp * K.inerzia);
    const avF = v.bustoAv !== undefined ? clamp(v.bustoAv, -0.5, 0.6) : 0, av1 = m.av.va(avF - (v.bustoAv !== undefined ? 0 : 0.011 * this.ax) * K.inerzia, dt), su = m.su.va(v.su !== undefined ? clamp(v.su, -0.07, 0.09) : 0, dt, v.su !== undefined ? 0 : -0.45 * this.az * K.sobbalzi), chino = m.ch.va(sst(26, 48, abs(u)) * (sport ? 1 : scoot ? 0.25 : 0.6) * clamp((I.gas || 0) * 1.5, 0.35, 1), dt), pz = m.pz.va(peso, dt);
    const kg = (i) => clamp((i * phi - 0.44) / 0.40, 0, 1) * sst(10, 22, abs(u)) * (scoot ? 0.15 : 1) + clamp(i * hx / 0.14, 0, 1) * 0.35, kL = clamp(m.g1.va(kg(1), dt), 0, 1.15), kR = clamp(m.g2.va(kg(-1), dt), 0, 1.15);
    // piede a terra da fermi: dalla parte dove la moto pende
    // indietro si spinge a piedi: tutti e due a terra, a turno, e fanno la strada che fa la moto (un giro ogni mezzo metro)
    const ind = t.guida && t.guida.retroM || u < -0.2 && u > -2 ? 1 : 0; this.retro += clamp(ind - this.retro, -dt * 4, dt * 4); this.passi = ind ? (this.passi - u * dt / 0.52) % 1 : this.passi;
    const fermo = (abs(u) < 0.7 || ind) && abs(beccheggio) < 0.3 && !(t.ruote[0].aria && t.ruote[1].aria) ? 1 : 0; this.fer = fermo ? this.fer + dt : 0; if (this.giu < 0.05) this.lato = phi < -0.03 ? -1 : 1; this.giu += clamp((fermo && (I.gas || 0) < 0.25 ? 1 : 0) - this.giu, -dt * 3.2, dt * 2.8);
    const vivo = K.vivo, n1 = (sin(this.tt * 1.31) + sin(this.tt * 2.17 + 1.1) + sin(this.tt * 3.7 + 2.3)) / 3, n2 = (sin(this.tt * 0.93 + 0.7) + sin(this.tt * 1.71)) / 2, fia = sin(this.tt * 1.55);   // non sta mai fermo del tutto; il respiro
    this.posa({ t, phi, hx, bu: bu + 0.006 * n1 * vivo, av: av1, su, sg: sg + 0.03 * n2 * vivo, sp, chino, pz, kL, kR, sport, scoot, piano, forte, medio, beccheggio, fren: clamp((I.freno || 0) * sst(2, 6, u), 0, 1), fia: 0.006 * fia * vivo, h: M.misure });
  }
  posa(a) {
    const B = this.B, O = PERSONA.D.bones, W = B.WQ, P = B.WP, M = this.M, mi = a.h, ap = M.appigli, { H: qH, C: qC, T: qT } = this.q, g = this.giu * this.giu * (3 - 2 * this.giu), lt = this.lato, phi = a.phi, fk = (n) => { const i = BI[n], b = O[i], o = qrot(W[b.p], b.o); P[i][0] = P[b.p][0] + o[0]; P[i][1] = P[b.p][1] + o[1]; P[i][2] = P[b.p][2] + o[2]; return P[i]; };
    if (!this.fatto) { for (let i = 0; i < B.n; i++) { P[i] = [0, 0, 0]; W[i] = [0, 0, 0, 1]; } this.fatto = true; }
    // ---- bacino e busto. L: quanto si sta chini; il bacino ne prende metà, la schiena si incurva per il resto
    const alz = clamp(a.su, -0.06, 0.09), ahx = abs(a.hx); let hx = a.hx + 0.055 * lt * g - 0.05 * clamp(phi, -0.9, 0.9) * a.piano * 1.1, hy = ap.sella[1] + 0.098 + alz - 0.13 * ahx * (1 - ahx), hz = ap.sella[2] - 0.05 * a.chino * (a.sport ? 1 : 0.6) + (a.pz < 0 ? 0.10 : 0.06) * a.pz - 0.015 * a.av; if (a.fren > 0) hz += 0.012 * a.fren; hy += 0.03 * max(0, a.pz) + 0.02 * max(0, alz);
    let L = mi.busto + 1.5 * a.av + (a.sport ? 0.34 : 0.30) * a.chino + (a.pz > 0 ? 0.22 : 0.12) * a.pz + 0.10 * ahx / 0.15, R = a.bu; const beck = clamp(a.beccheggio, -0.6, 0.8); L += 0.45 * max(0, beck) + 0.35 * min(0, beck);
    const giro = 0.10 * a.sp + 1.3 * a.hx * (1 - a.piano), cu = 0.10 + 0.22 * L + 0.10 * a.chino + 0.04 * a.fia; const mL = this.mL || (this.mL = { p: [0, 0, 0], g: [0, 0, 0] }), mR = this.mR || (this.mR = { p: [0, 0, 0], g: [0, 0, 0] }); M.mano(1, mL); M.mano(-1, mR);
    const mette = () => {
      verso(qH, 0.62 * L - 0.10, 0.5 * giro, 0.40 * R + 0.5 * a.hx); verso(qC, L + cu * 0.55, giro + 0.05 * (mL.p[2] - mR.p[2]) * -3, R + 0.9 * a.hx); cp(W[BI.hips], qH); qnl(W[BI.sp1], qH, qC, 0.33); qnl(W[BI.sp2], qH, qC, 0.68); cp(W[BI.sp3], qC); P[BI.hips][0] = hx; P[BI.hips][1] = hy; P[BI.hips][2] = hz; fk('sp1'); fk('sp2'); fk('sp3');
      let d = 0; for (const [s, i] of LATI) { const m = i > 0 ? mL : mR; qmul(W[BI['clav' + s]], qC, qmul(_q1, qax(0, 1, 0, -i * (0.10 + 0.16 * clamp(L, 0, 1))), qax(0, 0, 1, i * 0.03))); fk('clav' + s); const u = fk('uarm' + s); d = max(d, hypot(m.p[0] - u[0], m.p[1] + 0.03 - u[1], m.p[2] - 0.07 - u[2])); } return d; };
    let d = mette(); if (d > 0.498) { const L0 = L, h0 = hz, R0 = R, va = (k) => { L = L0 + 0.022 * k; hz = h0 + 0.002 * k; R = R0 * (k > 8 ? max(0, 1 - 0.06 * (k - 8)) : 1); return mette(); }; let a0 = 0, d0 = d, a1 = 4; while (a1 < 24 && (d = va(a1)) > 0.498) { a0 = a1; d0 = d; a1 += 4; } for (let i = 0; i < 2 && d <= 0.498; i++) { const k = a0 + (a1 - a0) * (d0 - 0.498) / max(1e-6, d0 - d); d = va(k); if (abs(d - 0.498) < 4e-4) break; if (d > 0.498) { a0 = k; d0 = d; d = 0.4979; } else a1 = k; } } this.L = L;   // se non ci arriva si china: quanto basta, senza gradini
    // ---- la testa: si decide rispetto al terreno, poi si riporta nello spazio della moto; il collo arriva fino a un certo punto
    { const roll = phi * (1 - PIL.testa) + 0.04 * a.sp, pi = 0.10 + 0.10 * a.chino - 0.25 * a.av; verso(qT, pi, a.sg, roll); qmul(_q1, qax(1, 0, 0, -a.beccheggio), qax(0, 0, 1, -phi)); qmul(qT, qinv(_q1), qT); qmul(_q1, qinv(qC), qT); const an = 2 * acos(min(1, abs(_q1[3]))); if (an > 1.15) qnl(qT, qC, qT, 1.15 / an); qnl(W[BI.neck], qC, qT, 0.42); cp(W[BI.head], qT); fk('neck'); fk('head'); }
    // ---- braccia: il pugno attorno alla manopola, gomiti larghi e bassi; da piano in piega quello esterno sale
    for (const [s, i] of LATI) {
      const m = i > 0 ? mL : mR, A = P[BI['uarm' + s]], L1 = -O[BI['fore' + s]].o[1], L2 = -O[BI['hand' + s]].o[1]; piu(_d, m.p, A, -1); nrm(_d); const gA = m.g, pit = clamp(0.42 * atan2(_d[1], hypot(_d[0], _d[2])), -0.5, 0.15) - 0.06; _f[0] = 0.10 * -i; _f[1] = sin(pit); _f[2] = cos(pit); nrm(via(_f, gA));
      _y[0] = -_f[0]; _y[1] = -_f[1]; _y[2] = -_f[2]; _z[0] = -gA[0]; _z[1] = -gA[1]; _z[2] = -gA[2]; ff(_x, _y, _z); nrm(_x); const qM = base(W[BI['hand' + s]], _x, _y, _z), T = P[BI['hand' + s]]; for (let k = 0; k < 3; k++) T[k] = m.p[k] - _f[k] * 0.083 + i * _x[k] * 0.030 + gA[k] * 0.020;   // il palmo sta sopra e dietro la manopola
      piu(_d, T, A, -1); const l = clamp(hypot(_d[0], _d[1], _d[2]), 0.16, L1 + L2 - 0.004); nrm(_d); const c = (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), est = clamp(-i * phi * a.piano * 1.5, 0, 1), int = clamp(i * phi * a.piano * 1.5, 0, 1); _o[0] = i * (0.62 + 0.30 * a.chino + 0.55 * est + 0.25 * a.sport - 0.2 * int); _o[1] = -0.78 + 0.45 * est + 0.2 * a.sport; _o[2] = -0.35; nrm(via(_o, _d));
      const sn = sqrt(max(0, 1 - c * c)); piu(_e, piu(_e, NE, _d, c), _o, sn); const E = P[BI['fore' + s]]; piu(E, A, _e, L1); ff(_f, _d, _o); osso(W[BI['uarm' + s]], _e, _f); piu(_e, T, E, -1); nrm(_e); const qF = osso(W[BI['fore' + s]], _e, _f);
      // il polso gira un po' per volta lungo l'avambraccio
      const hx1 = qrot(qM, [1, 0, 0]), fx = qrot(qF, [1, 0, 0]); via(hx1, _e); nrm(hx1); ff(_o, fx, hx1); const tw = atan2(dot(_o, _e), dot(fx, hx1)); cp(_q1, qF); qmul(qF, qax(_e[0], _e[1], _e[2], tw * 0.55), _q1);
      const S = s === 'R' ? 1 : -1, k = i < 0 && a.fren > 0.05 ? 0.84 : 1.0, D = PERSONA.D.thumb[s]; qmul(W[BI['fing' + s]], qM, qax(0, 0, S, 0.22 + 1.3 * k)); qmul(W[BI['tip' + s]], W[BI['fing' + s]], qax(0, 0, S, 0.3 + 1.35 * k)); qmul(W[BI['thumb' + s]], qM, arco(D, [S * 0.52, -0.72, 0.30])); fk('fing' + s); fk('tip' + s); fk('thumb' + s);
    }
    // ---- gambe
    for (const [s, i] of LATI) {
      const A = fk('thigh' + s), L1 = -O[BI['shin' + s]].o[1], L2 = -O[BI['foot' + s]].o[1], pe = ap.pedane[i > 0 ? 0 : 1], w = i === lt ? g : g * this.retro, kn = i > 0 ? a.kL : a.kR, T = P[BI['foot' + s]], qP = W[BI['foot' + s]], punta = a.scoot ? 0.0 : (a.sport ? 0.20 : 0.10) + 0.12 * kn + (i < 0 ? 0.10 * a.fren : 0), fu = (a.scoot ? 0.10 : 0.10) + 0.42 * kn * (1 - w) + 0.15 * w, arc = a.scoot ? 0.055 : a.sport ? 0.105 : 0.085;
      verso(qP, mix(punta, 0.02 + clamp((ap.sella[1] - 0.84) * 6, 0, 0.5), w), i * fu, mix(0, phi * -1, w)); const c = qrot(qP, [0, -0.082, arc * (1 - w) + 0.05 * w]), tx = i * 0.345, ty = tx * Math.tan(phi), fp = (this.passi + (i > 0 ? 0 : 0.5)) % 1, rt = this.retro * w, zp = rt * 0.13 * (fp < 0.5 ? 4 * fp - 1 : cos((fp - 0.5) * 2 * PI)), al = sin(PI * w) * 0.10 + rt * 0.055 * (fp < 0.5 ? 0 : sin((fp - 0.5) * 2 * PI)); T[0] = mix(pe[0] + i * 0.012 * kn, tx, w) - c[0]; T[1] = mix(pe[1] + (a.scoot ? 0.01 : 0.013), ty, w) + al - c[1]; T[2] = mix(pe[2], ap.sella[2] + 0.16 - 0.06 * this.retro, w) + zp - c[2];
      piu(_d, T, A, -1); let l = hypot(_d[0], _d[1], _d[2]); nrm(_d); const mx = L1 + L2 - 0.006; if (l > mx) { const q = l - mx; T[0] -= _d[0] * q; T[1] -= _d[1] * q; T[2] -= _d[2] * q; l = mx; } l = max(l, 0.2); const ca = (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), sa = sqrt(max(0, 1 - ca * ca)) * L1;
      // il ginocchio sta su un cerchio attorno alla linea anca-caviglia: si sceglie il punto che lo porta contro il serbatoio, o aperto verso l'asfalto
      _f[0] = 0; _f[1] = 0.35; _f[2] = 1; nrm(via(_f, _d)); _o[0] = i; _o[1] = 0; _o[2] = 0; via(_o, _d); via(_o, _f); nrm(_o); const gi = ap.ginocchia, vuole = mix(gi[0] + 0.062 + 0.02 * g, a.scoot ? 0.23 : 0.20, a.scoot ? 1 : w) + 0.24 * kn * (1 - w), fa = sa * abs(_f[0]) * sign(_f[0] * i || 1), fb = sa * abs(_o[0]), X = vuole - i * (A[0] + _d[0] * ca * L1), h = hypot(fa, fb) || 1, ph = clamp(atan2(fb, fa) - acos(clamp(X / h, -1, 1)), -0.5, 1.25);
      piu(_e, piu(_e, piu(_e, NE, _d, ca * L1), _f, sa * cos(ph)), _o, sa * sin(ph)); const E = P[BI['shin' + s]]; piu(E, A, _e); const pol = [_f[0] * cos(ph) + _o[0] * sin(ph), _f[1] * cos(ph) + _o[1] * sin(ph), _f[2] * cos(ph) + _o[2] * sin(ph)]; nrm(_e); _x[0] = -_d[0]; _x[1] = -_d[1]; _x[2] = -_d[2]; ff(_f, _x, pol); cp(_h, _f); osso(W[BI['thigh' + s]], _e, _h); piu(_e, T, E, -1); nrm(_e); osso(W[BI['shin' + s]], _e, _h); fk('toe' + s); cp(W[BI['toe' + s]], qP);
    }
    for (let i = 0; i < B.n; i++) { const p = P[i], q = W[i]; QQ.set(q[0], q[1], q[2], q[3]); B.bm[i].makeRotationFromQuaternion(QQ).setPosition(p[0], p[1], p[2]); } this.casco.visible = !this.dentro; if (this.dentro) { const e = B.bm[BI.head].elements, n = P[BI.neck]; for (let k = 0; k < 12; k++) e[k] *= 0.001; e[12] = n[0]; e[13] = n[1] + 0.02; e[14] = n[2]; }   // visto da dentro: via la testa, restano braccia e gambe
    const G = this.chi.group; G.position.copy(M.group.position); G.quaternion.copy(M.group.quaternion); G.visible = true;
  }
  // dove sono gli occhi, nel mondo: serve alla vista dal casco (js/due_camera.js, cfg.casco). dentro = true toglie la testa dalla vista
  occhi() { const B = this.B, h = BI.head, o = qrot(B.WQ[h], [0, 0.085, 0.075]), G = this.chi.group; XX.set(B.WP[h][0] + o[0], B.WP[h][1] + o[1], B.WP[h][2] + o[2]).applyQuaternion(G.quaternion); const e = this.occ || (this.occ = [0, 0, 0]); e[0] = XX.x + G.position.x; e[1] = XX.y + G.position.y; e[2] = XX.z + G.position.z; return e; }
}
const NIENTE = {}, LATI = [['L', 1], ['R', -1]], _q1 = [0, 0, 0, 1], _h = [0, 0, 0], cp = (o, a) => { for (let i = 0; i < a.length; i++) o[i] = a[i]; return o; };
// rotazione: chino avanti di p, girato di y verso sinistra, inclinato di r a sinistra
const _a1 = [0, 0, 0, 1], _a2 = [0, 0, 0, 1], verso = (o, p, y, r) => { qmul(_a1, qax(0, 0, 1, -r), qax(0, 1, 0, y)); qmul(_a2, _a1, qax(1, 0, 0, p)); return cp(o, _a2); };
// dalla direzione a alla b
const arco = (a, b) => { const l = hypot(...a), m = hypot(...b), x = a[0] / l, y = a[1] / l, z = a[2] / l, u = b[0] / m, v = b[1] / m, w = b[2] / m, q = [y * w - z * v, z * u - x * w, x * v - y * u, 1 + x * u + y * v + z * w], n = hypot(...q) || 1; return q.map((e) => e / n); };
