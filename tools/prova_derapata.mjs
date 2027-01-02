// La derapata tenuta col gas: in curva, freno dietro (o a mano) con il gas già aperto, poi si molla il freno e si tiene il gas. Ogni mezzo secondo: quanti gradi è di traverso, a che velocità, quanto slitta la ruota.
//   node tools/prova_derapata.mjs [valori json] [mezzo,…]     moto e auto; poi si chiude il gas di colpo e si lascia la levetta: non si deve cadere
import { Due, DATI_DUE, GuidaDue } from '../js/telaio_due.js'; import { SUOI } from './prova_curva.mjs';
import { Telaio } from '../js/telaio.js'; import { DATI } from '../js/telaio_dati.js'; import { GuidaAuto, TIPI_AUTO } from '../js/telaio_auto.js';
const P = { suolo: () => 0, vicini: (x, z, r, o) => o }, DT = 1 / 60;
export function derapa(reg, k, km, { st = 1, freno = 0.4, gas = 1, fine = 'chiude', dura = 3.5, pr = 1 } = {}, vedi) {
  const t = new Due({ ...P, presa: () => pr }, DATI_DUE[k], new GuidaDue(reg)); t.metti(0, 0, 0, 0, km / 3.6); const L = []; let giu = null, rpm = 0;
  for (let i = 0; i < 60 * (1 + freno + dura + 2.5); i++) { const x = i * DT - 1, f = x > 0 && x < freno, d = x - freno, tiene = d < dura, I = { gas: x < 0 ? Math.max(0, Math.min(1, (km / 3.6 - t.u) * 0.6 + 0.12)) : tiene ? gas : 0, freno: 0, sterzo: tiene ? st : fine === 'contro' && d < dura + 1 ? -st : 0, peso: 0, dietro: f ? 1 : 0 };
    t.passo(DT, I); t.guida.figura(t, DT); if (f) rpm = t.rpm; if (vedi) vedi(x, t, I); if (t.guida.caduto) { giu = t.guida.caduto + '@' + d.toFixed(1); break; } if (d >= 0 && Math.abs(d * 2 - Math.round(d * 2)) < DT * 0.99 && d < dura + 1.2) { const v = Math.hypot(t.v[0], t.v[2]); L.push([-Math.atan2(t.vl, Math.max(1, t.u)) * 57.3, v * 3.6, t.ruote[1].k, v / Math.abs(t.om[1]), t.lean * 57.3]); } }
  return { L, giu, rpm };
}
export function derapaAuto(reg, k, km, { st = 1, freno = 0.5, gas = 1, fine = 'chiude', dura = 3.5, pr = 1 } = {}) {
  const t = new Telaio({ ...P, presa: () => pr }, DATI[k], new GuidaAuto(reg)); t.metti(0, 0, 0, 0, km / 3.6); const L = []; let giu = null, rpm = 0;
  for (let i = 0; i < 60 * (1 + freno + dura + 2.5); i++) { const x = i * DT - 1, f = x > 0 && x < freno, d = x - freno, tiene = d < dura; t.passo(DT, { gas: x < 0 ? Math.max(0, Math.min(1, (km / 3.6 - t.u) * 0.6 + 0.12)) : tiene ? gas : 0, freno: 0, sterzo: tiene ? st : fine === 'contro' && d < dura + 1 ? -st : 0, mano: f ? 1 : 0 }); if (f) rpm = t.rpm; const b = Math.atan2(t.vl, t.u) * 57.3;
    if (t.R[4] < 0.5) { giu = 'ribalta@' + d.toFixed(1); break; } if (Math.abs(b) > 100 && t.vel > 2) { giu = 'testacoda@' + d.toFixed(1); break; } if (d >= 0 && Math.abs(d * 2 - Math.round(d * 2)) < DT * 0.99 && d < dura + 1.2) { const v = Math.hypot(t.v[0], t.v[2]); L.push([b, v * 3.6, t.ruote[2].kap, v / Math.abs(t.om[1]), 0]); } }
  return { L, giu, rpm };
}
if (process.argv[1].endsWith('prova_derapata.mjs')) { const ex = process.argv[2] ? JSON.parse(process.argv[2]) : {}; for (const k of (process.argv[3] || 'falco,stambecco,ponente,falesia').split(',')) for (const km of [35, 50, 70]) for (const gas of [1, 0.5]) { const r = DATI_DUE[k] ? derapa({ ...SUOI, ...ex }, k, km, { gas }) : derapaAuto({ ...TIPI_AUTO[0][1], ...ex }, k, km, { gas }); console.log(k, km, 'gas', gas, 'giri', r.rpm | 0, r.giu || '', r.L.map((q) => `${Math.abs(q[0]).toFixed(0)}° ${q[1].toFixed(0)} s${q[2].toFixed(2)} R${q[3].toFixed(0)}`).join(' | ')); } }
