// Prove della fisica nuova (js/telaio.js) contro i numeri dei veicoli veri. node tools/prova_telaio.mjs [veicolo...]
import { Telaio, G, clamp } from '../js/telaio.js';
import { DATI } from '../js/telaio_dati.js';
import { GuidaAuto } from '../js/telaio_auto.js';
const DT = 1 / 60, piano = (su = () => 0, coll = []) => ({ suolo: su, vicini: (x, z, r, o) => { for (const c of coll) o.push(c); } });
export const nuovo = (k, reg = {}, w = piano(), v = 0, yaw = 0) => new Telaio(w, DATI[k], new GuidaAuto(reg)).metti(0, 0, yaw, null, v);
const fai = (t, s, inp, f) => { for (let i = 0, n = Math.round(s / DT); i < n; i++) { const I = typeof inp === 'function' ? inp(i * DT, t) : inp; t.passo(DT, I); if (!Number.isFinite(t.p[0] + t.q[3] + t.v[1])) throw new Error('NaN ' + t.D.k + ' a ' + (i * DT).toFixed(2)); if (f && f(i * DT, t) === false) return i * DT; } return s; };
const T0 = { gas: 0, freno: 0, sterzo: 0 };
export function misure(k, reg = {}) {
  const o = { k }; let t = nuovo(k, reg); fai(t, 2, { ...T0 }); o.riposo = (t.p[1] - t.h).toFixed(3); o.deriva = Math.hypot(t.p[0], t.p[2]).toFixed(3);
  { let c60 = 0, c100 = 0, x400 = 0; fai(t, 60, { ...T0, gas: 1 }, (s) => { if (!c60 && t.u > 16.667) c60 = s; if (!c100 && t.u > 27.78) c100 = s; if (!x400 && Math.hypot(t.p[0], t.p[2]) > 400) x400 = s; }); o['0-60'] = c60.toFixed(1); o['0-100'] = c100.toFixed(1); o['400m'] = x400.toFixed(1); o.max = (t.u * 3.6).toFixed(0); o.storto = t.p[0].toFixed(2); }
  { t = nuovo(k, reg, piano(), 28); fai(t, 0.6, { ...T0, gas: 0.2 }); let p = null, a = 0, dive = 0; while (t.u > 27.78) t.passo(DT, { ...T0 }); p = [...t.p]; const v0 = t.u; fai(t, 8, { ...T0, freno: 1 }, (s) => { dive = Math.min(dive, t.becco); return t.u > 0.3; }); o['100-0'] = (Math.hypot(t.p[0] - p[0], t.p[2] - p[2]) * (27.78 / v0) ** 2).toFixed(1); o.tuffo = (dive * 57.3).toFixed(1); void a; }
  for (const km of [30, 60, 100]) { t = nuovo(k, reg, piano(), km / 3.6); let g = 0, n = 0, rol = 0, be = 0, R = 0; fai(t, 5, (s) => ({ ...T0, gas: clamp((km / 3.6 - t.vel) * 0.6 + 0.15, 0, 1), sterzo: Math.min(1, s * 3) }), (s) => { if (s > 2.5) { const a = t.vel * Math.abs(t.om[1]); g += a; R += t.vel / Math.abs(t.om[1]); rol += Math.abs(t.lean); be += Math.abs(Math.atan2(t.vl, t.u)); n++; } }); o['g' + km] = (g / n / G).toFixed(2); o['R' + km] = (R / n).toFixed(1); if (km === 60) { o.rollio = (rol / n * 57.3).toFixed(1); o.beta = (be / n * 57.3).toFixed(1); } }
  { t = nuovo(k, reg, piano(), 22.2); let mx = 0, t63 = 0, rr = []; fai(t, 2, { ...T0, sterzo: 0.35, gas: 0.15 }, (s) => { rr.push(Math.abs(t.om[1])); }); mx = rr[rr.length - 1]; t63 = rr.findIndex((r) => r > mx * 0.9) * DT; o.risposta = t63.toFixed(2); o.picco = (Math.max(...rr) / mx).toFixed(2); }
  return o;
}
if (process.argv[1].endsWith('prova_telaio.mjs')) { const K = process.argv.slice(2).filter((a) => !a.startsWith('-')); console.table((K.length ? K : Object.keys(DATI).filter((k) => !DATI[k].due)).map((k) => misure(k))); }
