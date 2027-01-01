// Chi guida l'auto nella fisica nuova (js/telaio.js): dalla levetta al volante, pedali, cambio, e gli aiuti elettronici delle auto vere.
// Comandi: { gas 0..1, freno 0..1, sterzo -1..1 (positivo a destra, come la levetta), mano }
import { clamp, lerp, sst, vai, inversa, G } from './telaio.js';
// presa: quanto tengono le gomme (1 come le vere) · aiuti: ABS, antipattinamento e stabilità (0..1) · mani: quanto è svelto il volante · dolce: quanto è
// morbida la levetta vicino al centro · controsterzo: quanto l'auto raddrizza da sola le ruote verso dove sta andando
export const REG_AUTO = { presa: 1, aiuti: 0.7, mani: 1, dolce: 1.6, controsterzo: 0.6, motore: 1, freni: 1 };
export class GuidaAuto {
  constructor(reg = {}) { this.reg = { ...REG_AUTO, ...reg }; this.azzera(); }
  azzera() { this.st = 0; this.del = 0; this.fr = 0; this.tcg = 1; this.fermoT = 0; this.att = { abs: false, tc: false, esp: false }; this.cb = 0; this.retroM = false; this.sale = 0; }
  passo(t, h, inp) {
    const D = t.D, Q = this.reg, V = t.ruote, u = t.u, vl = t.vl, r = t.om[1], v = Math.abs(u), c = t.com || (t.com = { gas: 0 }), L = D.wb; t.presaK = Q.presa; t.motK = Q.motore; let gas = 0, freno = 0, mano = 0, s = 0;
    if (inp) { gas = clamp(inp.gas || 0, 0, 1); freno = clamp(inp.freno || 0, 0, 1); mano = inp.mano ? 1 : 0; s = -clamp(inp.sterzo || 0, -1, 1); } else { mano = 1; }
    // avanti o indietro: da fermi il freno diventa retromarcia
    if (this.retroM ? gas > 0.05 && u > -0.6 : freno > 0.05 && u < 0.5 && gas < 0.05) { this.fermoT += h; if (this.fermoT > (this.retroM ? 0.02 : 0.12)) { this.retroM = !this.retroM; this.fermoT = 0; t.marcia = this.retroM ? -1 : 1; } } else this.fermoT = 0;
    if (this.retroM) { const g = freno; freno = gas; gas = g * clamp(1 - (v - 9) / 3, 0, 1); }
    this.cambia(t, h, gas, v);
    // volante. A levetta piena le ruote davanti stanno dove la gomma dà il massimo, a ogni velocità: di più non servirebbe a niente
    const f = V[0].D, ay = f.mu * Q.presa * G * 0.97, dM = D.volante * Math.PI / 180, kM = Math.min(Math.tan(dM) / L, ay / Math.max(1, u * u)), dolce = lerp(1, Q.dolce, sst(3, 20, v)), x = Math.sign(s) * Math.abs(s) ** dolce, max = Math.min(dM, Math.atan(L * kM) + f.ap * 1.02 * sst(2, 14, v));
    // le mani: svelte ma non istantanee; tornando al centro il volante va da sé più in fretta
    const ve = (Math.abs(x) < Math.abs(this.st) || x * this.st < 0 ? 6.5 : 3.6) * Q.mani; this.st = vai(this.st, x, ve * h); let del = this.st * max;
    // controsterzo: se il dietro scappa, le ruote davanti guardano dove va l'auto
    if (u > 4) { const be = Math.atan2(vl, u), sc = clamp(Math.abs(be) - 0.06, 0, 0.7) * Math.sign(be); this.cb += (sc * Q.controsterzo * 1.15 - this.cb) * Math.min(1, h * 14); del += this.cb; } else this.cb *= 1 - Math.min(1, h * 6);
    this.del = vai(this.del, clamp(del, -dM, dM), 9 * h); const k = Math.tan(this.del) / L; V[0].del = Math.atan(k * L / (1 - k * D.tf / 2)); V[1].del = Math.atan(k * L / (1 + k * D.tf / 2));
    // pedali
    this.fr += (freno - this.fr) * Math.min(1, h * 16); c.gas = gas; const A = this.att; A.abs = A.tc = A.esp = false; let tcg = 1;
    const kF = Q.freni * (D.ant.mu * Q.presa > 1.3 ? Q.presa : Math.max(1, Q.presa)); for (let i = 0; i < 4; i++) { const w = V[i]; let T = this.fr * D.fre[w.ant ? 0 : 1] * kF;
      if (!w.ant && !Q.aiuti) T *= 0.9; else if (!w.ant) T *= clamp(w.N / w.W, 0.25, 1);   // ripartitore: il dietro scarico frena meno
      w.Te = T; if (Q.aiuti > 0.05 && v > 1.6 && T > 0) { const lim = w.D.kp * (1.15 + 0.5 * (1 - Q.aiuti)) * (Math.abs(this.del) > 0.05 && w.ant ? 0.85 : 1), sl = -w.kap * Math.sign(w.vx || 1); w.abs = sl > lim ? Math.max(0.05, w.abs - h * 34 * clamp(sl / lim - 0.6, 0.3, 2.5)) : Math.min(1, w.abs + h * 9); if (w.abs < 0.97) A.abs = true; } else w.abs = 1;
      w.Tb = T * w.abs + (mano && !w.ant ? D.mano : 0); }
    if (Q.aiuti > 0.05 && gas > 0) { let p = 0; for (const w of t.traente) { const l = w.D.kp * (1.3 + 1.2 * (1 - Q.aiuti)) + 0.35 / Math.max(1, v); p = Math.max(p, w.kap * Math.sign(t.rapporto() || 1) / l); } this.tcg = p > 1 ? Math.max(0.05, this.tcg - h * 7 * (p - 0.8)) : Math.min(1, this.tcg + h * 2.2); tcg = this.tcg; if (tcg < 0.96) A.tc = true;
      if (D.traz !== 'int') { const [a, b] = t.traente, d = (a.om - b.om) * a.r, l = 1.2 + 0.06 * v, K = clamp((Math.abs(d) - l) * 500, 0, 900) * Q.aiuti; if (K > 0) (d * Math.sign(t.rapporto()) > 0 ? a : b).Tb += K; } } else this.tcg = Math.min(1, this.tcg + h * 4);   // il differenziale frenato: chi gira a vuoto viene frenato e la spinta va all'altra
    // stabilità: se l'auto gira più o meno di quanto chiede il volante, frena una ruota sola
    if (Q.aiuti > 0.05 && u > 7 && !mano) {
      const kus = 0.0022, rif = clamp(u * Math.tan(this.del - this.cb) / (L + kus * u * u), -ay / u, ay / u), e = r - rif, be = Math.atan2(vl, u), lim = 0.07 + 0.22 * (1 - Q.aiuti), troppo = e * Math.sign(r) > lim || Math.abs(be) > 0.1 + 0.25 * (1 - Q.aiuti) && be * r < 0;
      if (troppo) { const k = clamp((Math.abs(e) - lim) * 5 + (Math.abs(be) - 0.1) * 3, 0, 1) * Q.aiuti, i = r > 0 ? 1 : 0; V[i].Tb += k * 2600; tcg = Math.min(tcg, 1 - 0.9 * k); if (k > 0.05) A.esp = true; }   // gira troppo: la ruota davanti di fuori
      // rischio di ribaltarsi: una ruota che si alza, e si toglie velocità davanti di fuori
      const q = V[0].lato; const su = (V[0].aria && V[2].aria) || (V[1].aria && V[3].aria); if (su && Math.abs(this.acc || 0) > 4) { V[r > 0 ? 1 : 0].Tb += 2500 * Q.aiuti; tcg = Math.min(tcg, 0.2); A.esp = true; } this.acc = u * r; void q;
    }
    t.tc = tcg; if (!inp || (v < 0.35 && gas < 0.03 && freno < 0.03)) for (const w of V) w.Tb = Math.max(w.Tb, 400);   // fermi: l'auto resta dov'è
  }
  // cambio automatico: sale quando il motore ha dato, scala quando serve
  cambia(t, h, gas, v) {
    const D = t.D, M = D.mot; this.sale = Math.max(0, this.sale - h); if (this.retroM || D.cvt || M.ev || t.marcia < 1 || t.cambio > 0) return; const n = D.marce.length, rpm = t.rpm, su = Math.max(lerp(M.max * 0.4, M.max * 0.985, sst(0.15, 0.85, gas)), M.C[1][0] * 1.1), giri = (m) => v / D[D.traz === 'ant' ? 'ant' : 'post'].r * D.marce[m - 1] * D.fin * 30 / Math.PI, pat = t.traente.some((w) => Math.abs(w.kap) > 0.25);
    if (t.marcia < n && rpm > su && !pat && this.sale <= 0 && (giri(t.marcia) > su * 0.93)) { t.marcia++; t.cambio = 0.18; this.sale = 0.7; }
    else if (t.marcia > 1 && this.sale <= 0) { const g = giri(t.marcia - 1), sotto = lerp(M.min * 1.45, M.max * 0.62, sst(0.3, 1, gas)), lim = lerp(M.max * 0.38, M.max * 0.86, sst(0.3, 1, Math.max(gas, this.fr * 0.9))); if (giri(t.marcia) < sotto && g < lim || giri(t.marcia) < M.min * 1.2) { t.marcia--; t.cambio = 0.14; this.sale = 0.3; } }
  }
}
void inversa;
