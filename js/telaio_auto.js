// Chi guida l'auto nella fisica nuova (js/telaio.js): dalla levetta al volante, pedali, cambio, e gli aiuti elettronici delle auto vere.
// Comandi: { gas 0..1, freno 0..1, sterzo -1..1 (positivo a destra, come la levetta), mano }
// Nessuna spinta finta: gli aiuti lavorano come quelli veri, togliendo gas o frenando una ruota sola. Con aiuti = 0 non c'è più niente.
import { clamp, lerp, sst, vai, G } from './telaio.js';
// presa: quanto tengono le gomme (1 come le vere) · aiuti: ABS, antipattinamento, stabilità e antiribaltamento (0..1) · mani: quanto è svelto il volante
// dolce: quanto è morbida la levetta vicino al centro · controsterzo: quanto chi guida raddrizza da sé quando scappa il dietro (il volante lasciato libero lo fa
// un po' comunque, come nelle auto vere)
export const REG_AUTO = { presa: 1, aiuti: 0.7, mani: 1, dolce: 1.35, controsterzo: 0.6, motore: 1, freni: 1 };
const GR = Math.PI / 180;
export class GuidaAuto {
  constructor(reg = {}) { this.reg = { ...REG_AUTO, ...reg }; this.att = { abs: false, tc: false, esp: false }; this.azzera(); }
  azzera() { this.st = 0; this.del = 0; this.fr = 0; this.hm = 0; this.tcg = 1; this.fermoT = 0; this.att.abs = this.att.tc = this.att.esp = false; this.cb = 0; this.retroM = false; this.sale = 0; this.rif = 0; this.rib = 0; this.alz = 0; this.be = 0; this.kS = 0; this.kG = 0; this.strada = 1; this.volante = 0; this.sforzo = 0; this.limite = 0; }
  passo(t, h, inp) {
    const D = t.D, Q = this.reg, V = t.ruote, A0 = V[0], A1 = V[1], P0 = V[2], P1 = V[3], u = t.u, vl = t.vl, r = t.om[1], v = Math.abs(u), c = t.com || (t.com = { gas: 0 }), L = D.wb, aiu = Q.aiuti > 0.05 ? Q.aiuti : 0, blando = 1 - aiu, A = this.att; t.presaK = Q.presa; t.motK = Q.motore; let gas = 0, freno = 0, mano = 0, s = 0;
    if (inp) { gas = clamp(inp.gas || 0, 0, 1); freno = clamp(inp.freno || 0, 0, 1); mano = inp.mano ? 1 : 0; s = -clamp(inp.sterzo || 0, -1, 1); } else mano = 1;
    // avanti o indietro: da fermi il freno diventa retromarcia
    if (this.retroM ? gas > 0.05 && u > -0.6 : freno > 0.05 && u < 0.5 && gas < 0.05) { this.fermoT += h; if (this.fermoT > (this.retroM ? 0.02 : 0.12)) { this.retroM = !this.retroM; this.fermoT = 0; t.marcia = this.retroM ? -1 : 1; } } else this.fermoT = 0;
    if (this.retroM) { const g = freno; freno = gas; gas = g * clamp(1 - (v - 9) / 3, 0, 1); }
    this.cambia(t, h, gas, v);
    // ---- il volante. La levetta chiede quanta curva, da 0 a tutta quella che le gomme possono dare a questa velocità; da lì viene l'angolo: quello della strada, più
    // quello che si mangiano sterzo e gomme, più (solo in fondo alla corsa) quello che porta le ruote davanti al massimo. Oltre non servirebbe: striscerebbero
    this.strada += (clamp(Math.min(A0.presa, A1.presa), 0.3, 1.1) - this.strada) * Math.min(1, h * 6); const mu = D.ant.mu * Q.presa * this.strada, ay = mu * G * 0.86, dM = D.volante * GR, ve = sst(2, 13, v);
    const a0 = Math.abs(s), f = a0 ** lerp(1, Q.dolce, sst(3, 18, v)), kM = Math.min(Math.tan(dM) / L, ay / Math.max(1, u * u)), pieno = Math.atan(L * kM * f) + ve * (D.kus * GR * f * ay / G + 0.25 * (A0.ap + A1.ap) * f * f * f), x = Math.sign(s) * Math.min(dM, pieno);
    // le mani: partono e arrivano morbide, e più si va piano più c'è volante da girare. A levetta lasciata tengono appena: torna da solo, tirato dalle gomme, e se scappa il dietro
    // scorre fra le dita e si mette da sé dalla parte giusta
    const gomme = (A0.mz + A1.mz - (A0.Fy + A1.Fy) * 0.035) * (u < 0 ? -0.3 : 1), lib = 1 - clamp(a0 / 0.12, 0, 1), via = Math.abs(x) < Math.abs(this.st) || x * this.st < 0;
    const fo = sst(14, 42, v), vel = (via ? 1.5 : 1) * lerp(1.25, 0.45, fo), gira = clamp((x - this.st) * lerp(via ? 20 : 17, via ? 13 : 10, fo), -vel, vel) * Q.mani, scappa = sst(0.75, 1.15, Math.max(P0.ro * P0.N, P1.ro * P1.N) / Math.max(1, P0.N, P1.N)) * sst(4, 9, u), molla = clamp(-this.st * lerp(lerp(5.5, 3, sst(18, 42, v)), 0.5, scappa) + gomme / (D.m * lerp(lerp(1.6, 7, sst(15, 32, v)), 0.14, scappa)), -3, 3); this.st = clamp(this.st + lerp(gira, molla, lib) * h, -dM, dM);
    // su due ruote (un cordolo preso di traverso): si sente alzare un fianco, e le mani aprono lo sterzo
    { const sx = A0.N + P0.N, dx = A1.N + P1.N, tot = D.m * G, al = v > 4 ? clamp((Math.max(sx, dx) - 0.3 * tot) / (0.2 * tot), 0, 1) * clamp(1.5 - Math.min(sx, dx) / (0.05 * tot), 0, 1) * (sx > dx ? -1 : 1) : 0; this.alz += (al - this.alz) * Math.min(1, h * (al * this.alz >= 0 && Math.abs(al) > Math.abs(this.alz) ? 12 : 6)); }
    // controsterzo: se il dietro striscia più di quanto tiene, chi guida gira le ruote verso dove sta andando l'auto, e si muove prima se vede che continua a girare. Forte, smorza anche il dondolio dell'auto al limite
    const be = v > 3 ? Math.atan2(vl, v) : 0, dbe = clamp(v > 3 ? (t.FyT || 0) / t.m / v - r : 0, -2, 2), ar = v > 3 ? Math.atan2(vl - t.b * r, v) : 0, apr = (P0.ap + P1.ap) / 2; this.be = be;
    { let sc = u > 4 ? clamp(dbe, -0.5, 0.5) * 0.2 * Q.controsterzo * sst(8, 30, v) * sst(0.3, 0.9, this.limite) : 0; if (u > 4) { const e = Math.abs(ar) - 0.85 * apr; if (e > 0) sc += clamp(e + 0.12 * Math.max(0, dbe * Math.sign(ar)), 0, 0.7) * Math.sign(ar) * Q.controsterzo * 1.25 * (1 - lib * 0.25); } sc -= this.alz * 0.16 * Q.controsterzo; this.cb += (sc - this.cb) * Math.min(1, h * 11); }
    this.del = vai(this.del, clamp(this.st + this.cb, -dM, dM), 7 * h); const k = Math.tan(this.del) / L; A0.del = Math.atan(k * L / (1 - k * D.tf / 2)); A1.del = Math.atan(k * L / (1 + k * D.tf / 2));
    // per chi disegna e per chi fa sentire: gradi del volante (sinistra +), quanto tira (-1..1), quanto sono vicine al limite le gomme davanti (1 = al massimo)
    this.volante = this.del / GR * D.scatola; this.sforzo += (clamp(gomme / (D.m * 0.25), -1, 1) - this.sforzo) * Math.min(1, h * 20); this.limite += (Math.max(A0.ro * A0.N, A1.ro * A1.N) / Math.max(1, A0.N, A1.N) - this.limite) * Math.min(1, h * 15);
    // ---- pedali. Il freno a mano si tira in tre decimi: un tocco allarga appena il dietro, tirato a fondo lo blocca
    this.fr += (freno - this.fr) * Math.min(1, h * 20); this.hm = vai(this.hm, mano, h * (mano ? 3.2 : 9)); c.gas = gas; A.abs = A.tc = A.esp = false; let tcg = 1; const fF = D.fre[0] * Q.freni * Math.max(1, Q.presa), fP = D.fre[1] * Q.freni * Math.max(1, Q.presa); let e0 = 0, e1 = 0, e2 = 0, e3 = 0;   // e0..e3: quanto freno chiedono gli aiuti a ogni ruota
    if (aiu && u > 6 && !mano) {
      // stabilità: quanto girerebbe l'auto se seguisse il volante, e quanto gira davvero
      const lim = 0.95 * ay / u, vuole = clamp(u * Math.tan(this.st) / (L + D.kus * GR / G * u * u), -lim, lim); this.rif += (vuole - this.rif) * Math.min(1, h * 10); const banda = (0.04 + 0.0012 * u) * (1 + blando), e = r - this.rif, sg = Math.sign(Math.abs(r) > 0.05 ? r : this.rif), deriva = Math.max(0, -ar * sg - apr * (0.72 + 0.8 * blando));
      const troppo = Math.max(0, e * sg - banda) + (-dbe * sg > -0.05 ? deriva * 4 : 0), poco = Math.max(0, -e * sg - banda * 1.6) * (this.limite > 1.05 ? 1 : 0), kS = clamp(troppo * 2.2, 0, 1) * aiu, kG = clamp(poco * 1.6, 0, 0.6) * aiu; this.kS += (kS - this.kS) * Math.min(1, h * (kS > this.kS ? 45 : 14)); this.kG += (kG - this.kG) * Math.min(1, h * (kG > this.kG ? 30 : 12));
      if (this.kS > 0.02) { if (sg > 0) e1 += this.kS * fF * 0.8; else e0 += this.kS * fF * 0.8; tcg = Math.min(tcg, 1 - 0.95 * this.kS); A.esp = this.kS > 0.06; }   // gira troppo: davanti, di fuori
      if (this.kG > 0.02) { if (sg > 0) e2 += this.kG * fP * 0.6; else e3 += this.kG * fP * 0.6; tcg = Math.min(tcg, 1 - 0.8 * this.kG); A.esp = A.esp || this.kG > 0.08; }   // gira poco: dietro, di dentro, e meno gas
    } else { this.rif = r; this.kS = this.kG = 0; }
    if (aiu && u > 6) {
      // antiribaltamento. Nelle auto alte interviene prima, quando la spinta di lato e la velocità con cui si coricano si avvicinano a quello che reggono; nelle altre solo quando
      // un fianco si è già alzato. Frena di fuori: la curva si allarga e la spinta cala
      const T2 = (D.tf + D.tr) / 4, q = (t.FyT || 0) / t.m / G, al = clamp(Math.abs(this.alz) * 2 - 0.5, 0, 1); let k = al; if (T2 / D.h < 1.2) { const ssf = T2 / Math.min(D.h, Q.presa > 1 ? 0.8 * T2 / (D.ant.mu * Q.presa) : 9), pd = (t.om[0] * t.R[6] + t.om[2] * t.R[8]) * (t.lean < 0 ? 1 : -1); k = Math.max(k, clamp((Math.abs(q) / ssf + 0.25 * Math.max(0, pd) - 0.68) / 0.12, 0, 1)); }
      k *= Math.min(1, aiu * 1.4); this.rib += (k - this.rib) * Math.min(1, h / (k > this.rib ? 0.03 : 0.25)); if (this.rib > 0.03) { if (this.alz ? this.alz > 0 : q > 0) { e1 += this.rib * fF * 0.9; e3 += this.rib * fP * 0.4; } else { e0 += this.rib * fF * 0.9; e2 += this.rib * fP * 0.4; } tcg = Math.min(tcg, 1 - 0.7 * this.rib); A.esp = A.esp || this.rib > 0.1; }
    } else this.rib = 0;
    for (let i = 0; i < 4; i++) { const w = V[i]; let T = this.fr * (w.ant ? fF : fP); if (!w.ant) T *= aiu ? clamp(w.N / w.W, 0.2, 1) : 0.85; T += i === 0 ? e0 : i === 1 ? e1 : i === 2 ? e2 : e3;   // ripartitore: il dietro scarico frena meno
      // ABS: dalla frenata della ruota la centralina capisce quanto spinge la gomma, e dà solo il freno che la tiene attorno allo strisciamento migliore. Batte nove volte al secondo
      if (aiu && v > 1.6 && T > 1) { const q = Math.min(1, Math.abs(w.Fy) / Math.max(1, w.mu * w.N)), lim = w.kp * (0.92 + 0.5 * blando) * (1 - 0.35 * q) * (1 + 0.2 * Math.sin(t.t * 56 + i * 1.7)) + 0.12 / Math.max(2, v), vx = Math.abs(w.vx), sl = -w.kap * Math.sign(w.vx || 1), vuoi = clamp((Math.abs(w.Fx) * w.r + w.D.I * vx / w.r * (lim - sl) * 45) / T, 0.03, 1); w.abs += clamp(vuoi - w.abs, -h * 30, h * 14); if (w.abs < 0.95) A.abs = true; } else w.abs = 1;
      w.Te = T; }
    if (aiu) P0.abs = P1.abs = Math.min(P0.abs, P1.abs);   // dietro comanda la ruota che tiene meno: l'auto resta dritta
    for (let i = 0; i < 4; i++) { const w = V[i]; w.Tb = w.Te * w.abs + (w.ant ? 0 : D.mano * this.hm); }
    // antipattinamento: meno gas finché la ruota che slitta non torna a spingere
    if (aiu && gas > 0) { let p = 0; const T = t.traente, sm = Math.sign(t.rapporto() || 1); for (let i = 0; i < T.length; i++) { const w = T[i], l = w.kp * (1.05 + 1.3 * blando) * (1 - 0.4 * Math.min(1, Math.abs(w.Fy) / Math.max(1, w.mu * w.N)) * aiu) + 0.35 / Math.max(1, v); p = Math.max(p, w.kap * sm / l); }
      this.tcg = p > 1 ? Math.max(0.05, this.tcg - h * 7 * (p - 0.8)) : Math.min(1, this.tcg + h * 3.5); tcg = Math.min(tcg, this.tcg); if (this.tcg < 0.96) A.tc = true;
      if (D.traz !== 'int') { const a = T[0], b = T[1], d = (a.om - b.om) * a.r, K = clamp((Math.abs(d) - 1.2 - 0.06 * v) * 500, 0, 900) * aiu; if (K > 0) (d * sm > 0 ? a : b).Tb += K; } } else this.tcg = Math.min(1, this.tcg + h * 4);   // il differenziale frenato: chi gira a vuoto viene frenato e la spinta va all'altra
    t.tc = tcg; if (!inp || (v < 0.35 && gas < 0.03 && freno < 0.03)) for (let i = 0; i < 4; i++) V[i].Tb = Math.max(V[i].Tb, 400);   // fermi: l'auto resta dov'è
  }
  // cambio automatico: sale quando il motore ha dato, scala quando serve
  cambia(t, h, gas, v) {
    const D = t.D, M = D.mot; this.sale = Math.max(0, this.sale - h); if (this.retroM || D.cvt || M.ev || t.marcia < 1 || t.cambio > 0) return; const n = D.marce.length, su = Math.max(lerp(M.max * 0.4, M.max * 0.985, sst(0.15, 0.85, gas)), M.C[1][0] * 1.1), g = v / D[D.traz === 'ant' ? 'ant' : 'post'].r * D.fin * 30 / Math.PI, ora = g * D.marce[t.marcia - 1]; let pat = false; for (let i = 0; i < t.traente.length; i++) if (Math.abs(t.traente[i].kap) > 0.25) pat = true;
    if (t.marcia < n && t.rpm > su && !pat && this.sale <= 0 && ora > su * 0.93) { t.marcia++; t.cambio = 0.18; this.sale = 0.7; }
    else if (t.marcia > 1 && this.sale <= 0) { const giu = g * D.marce[t.marcia - 2], sotto = lerp(M.min * 1.45, M.max * 0.62, sst(0.3, 1, gas)), lim = lerp(M.max * 0.38, M.max * 0.86, sst(0.3, 1, Math.max(gas, this.fr * 0.9))); if (ora < sotto && giu < lim || ora < M.min * 1.2) { t.marcia--; t.cambio = 0.14; this.sale = 0.3; } }
  }
}
