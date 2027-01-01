// Le moto fuoristrada e chi fa lo scemo: terreni finti ma cattivi, zigzag, gas e freno a caso. Quante volte si cade, e quanto balla chi guida.
//   node tools/prova_sterrato.mjs [terreno,…|tutti] [moto,…] [semi, 6] [valori json]      terreni: TERRENI qui sotto
import { Due, DATI_DUE, GuidaDue, TIPI_DUE, REG_DUE } from '../js/telaio_due.js'; import { quota, inPista, posto, lungo, GIRO_M } from '../js/strada_sterrato.js';
const onda = (x, z, s) => { let y = 0; for (let i = 1; i <= 5; i++) y += Math.sin(x * Math.sin(i * 2.4 + s) * 1.7 ** i * 0.35 + z * Math.cos(i * 2.4 + s) * 1.7 ** i * 0.35 + i * s * 1.9) / 1.55 ** i; return y * 0.5; }, sst = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const caso2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
const sassi = (x, z) => { let y = 0; const i = Math.floor(x / 1.2), j = Math.floor(z / 1.2); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { if (caso2(a, b) < 0.72) continue; const r = 0.18 + 0.25 * caso2(b, a), d = Math.hypot(x - (a + caso2(a + 7, b)) * 1.2, z - (b + caso2(a, b + 7)) * 1.2) / r; if (d < 1) y = Math.max(y, (0.04 + 0.1 * caso2(a + 3, b + 5)) * (1 - d * d)); } return y; };
// un salto ogni 60 m: rampa lunga l e alta a, poi il vuoto; atterra: lunghezza della discesa
const salto = (z, a, l, giu) => { const q = ((z % 60) + 60) % 60 - 20; return q < 0 || q > l + giu ? 0 : q < l ? a * (q / l) ** 1.35 : giu ? a * (1 - sst(l, l + giu, q)) * 0.9 : 0; };
// [quota, presa, km/h a cui si va]
export const TERRENI = {
  asfalto: [() => 0, 1, [70, 110, 150]],
  sterrato: [(x, z) => onda(x, z, 1) * 0.16 + onda(x * 0.2, z * 0.2, 3) * 0.9, 0.65, [40, 70, 100]],
  buche: [(x, z) => onda(x * 2.2, z * 2.2, 2) * 0.14, 0.65, [35, 60, 90]],
  sassi: [(x, z) => sassi(x, z) + onda(x, z, 5) * 0.06, 0.65, [25, 45, 70]],
  dossi: [(x, z) => 0.22 * (1 - Math.cos(z * 2 * Math.PI / 5.5)), 0.65, [30, 50, 75]],
  salti: [(x, z) => salto(z, 1.1, 7, 9) + onda(x, z, 1) * 0.05, 0.65, [45, 65, 90]],
  gradoni: [(x, z) => salto(z, 1.3, 8, 0) + onda(x, z, 1) * 0.05, 0.65, [40, 60, 85]],
  pendio: [(x, z) => x * 0.3 + onda(x, z, 4) * 0.16, 0.55, [30, 50, 75]],
  colline: [(x, z) => onda(x * 0.12, z * 0.12, 6) * 5 + onda(x, z, 1) * 0.12, 0.55, [40, 65, 90]] };
const caso = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, DT = 1 / 60;
export function gira(reg, k, T, km, seme, quanto = 1, vedi) {
  const [Y, pr] = TERRENI[T], r = caso(seme * 7919 + km), t = new Due({ suolo: (x, z) => Y(x, z), presa: () => pr, vicini: (x, z, q, o) => o }, DATI_DUE[k], new GuidaDue(reg)); t.metti(0, 0, 0, Y(0, 0), km / 3.6);
  let s = 0, mS = 0, tS = 1, g = 0.5, fr = 0, tG = 0.6, pe = 0, mP = 0, balla = 0, n = 0, b0 = 0, aria = 0; const sv = r() < 0.5 ? 30 : 8;
  for (let i = 0; i < 60 * 12; i++) { const x = i * DT; if (x > tS) { mS = (r() < 0.5 ? -1 : 1) * (r() < 0.5 ? 1 : r()) * quanto; if (r() < 0.25) mS = 0; mP = (r() - 0.5) * 2 * (r() < 0.5 ? 0.5 : 1) * quanto; tS = x + 0.25 + r() * 1.1; } if (x > tG) { const q = r(); g = q < 0.5 ? 1 : q < 0.7 ? 0.4 : 0; fr = q > 0.82 ? (r() < 0.5 ? 1 : 0.4) : 0; tG = x + 0.3 + r() * 1.5; }
    s += (mS - s) * Math.min(1, DT * sv); pe += (mP - pe) * Math.min(1, DT * sv); const l = Math.max(1, Math.hypot(s, pe)); if (t.u < km / 3.6 * 0.6) { g = 1; fr = 0; } if (t.u > km / 3.6 * 1.15) g = 0; const I = { gas: g, freno: fr, sterzo: s / l, peso: pe / l, dietro: 0 }; t.passo(DT, I); if (t.ruote[0].aria && t.ruote[1].aria) aria += DT; const b = t.vis.busto || 0; t.guida.figura(t, DT); if (i) { balla += Math.abs((t.vis.busto - b0) / DT); n++; } b0 = t.vis.busto; if (vedi) vedi(x, t, I); if (t.guida.caduto) return { c: t.guida.caduto, x, v: t.u * 3.6, balla: balla / n, aria }; }
  return { c: null, x: 12, v: t.u * 3.6, balla: balla / n, aria };
}
// due giri del campo della prova su strada, seguendo la pista a una certa andatura e sbandando un po': quante cadute
export function pista(reg, k, km, seme, vedi) {
  const r = caso(seme * 131 + km), t = new Due({ suolo: quota, presa: (x, z) => inPista(x, z) ? 0.65 : 0.55, vicini: (x, z, q, o) => o }, DATI_DUE[k], new GuidaDue(reg)), p = posto(4), o = { s: 0, d: 0 }; t.metti(p[0], p[1], p[2], quota(p[0], p[1]), 5); let m = 0, s0 = 4, s = 0, lat = 0, tL = 1, aria = 0; const C = [];
  for (let i = 0; i < 60 * 300 && m < GIRO_M * 2; i++) { const x = i * DT; if (x > tL) { lat = (r() - 0.5) * 6; tL = x + 0.5 + r() * 2; } lungo(t.p[0], t.p[2], o); let ds = o.s - s0; if (ds > GIRO_M / 2) ds -= GIRO_M; if (ds < -GIRO_M / 2) ds += GIRO_M; m += ds; s0 = o.s; const q = posto(o.s + 5 + t.u * 0.75), X = q[0] - Math.cos(q[2]) * lat, Z = q[1] + Math.sin(q[2]) * lat, e = Math.atan2(Math.sin(t.yaw - Math.atan2(X - t.p[0], Z - t.p[2])), Math.cos(t.yaw - Math.atan2(X - t.p[0], Z - t.p[2]))), inC = (o.s + t.u * 1.2) % (GIRO_M / 2) > 212 || o.s % (GIRO_M / 2) < 6, vm = Math.min(km, inC ? 48 : 999) / 3.6; s += (Math.max(-1, Math.min(1, e * 2.2)) - s) * 0.2;
    t.passo(DT, { gas: t.u < vm ? 0.9 : 0, freno: t.u > vm + 2 ? 0.5 : 0, sterzo: s, peso: 0, dietro: 0 }); if (t.ruote[0].aria && t.ruote[1].aria) aria += DT; if (vedi) vedi(x, t, o); if (t.guida.caduto) { C.push([t.guida.caduto, o.s | 0]); const a = posto(o.s - 6); t.metti(a[0], a[1], a[2], quota(a[0], a[1]), 5); t.guida.azzera(); } }
  return { C, m, aria };
}
if (process.argv[1].endsWith('prova_sterrato.mjs') && process.argv[2] === 'campo') {
  const [, , , mo = 'stambecco,falco,saetta,zanzara,gabbiano', N = 3, ex] = process.argv, EQ = { ...REG_DUE, ...TIPI_DUE[0][1], ...(ex ? JSON.parse(ex) : {}) };
  for (const k of mo.split(',')) for (const km of k === 'zanzara' ? [30, 45] : [40, 60, 80]) { const C = []; let m = 0, ar = 0; for (let s = 1; s <= +N; s++) { const R = pista(EQ, k, km, s); C.push(...R.C); m += R.m; ar += R.aria; } console.log('campo', k.padEnd(10), String(km).padStart(3), 'km/h  cadute', C.length, 'in', (m / 1000).toFixed(1), 'km  in aria', ar.toFixed(0), 's ', C.slice(0, 6).join(' | ')); }
} else if (process.argv[1].endsWith('prova_sterrato.mjs')) {
  const [, , te = 'tutti', mo = 'stambecco,falco,saetta', N = 6, ex] = process.argv, EQ = { ...REG_DUE, ...TIPI_DUE[0][1], ...(ex ? JSON.parse(ex) : {}) }; let tot = 0, cad = 0;
  for (const T of te === 'tutti' ? Object.keys(TERRENI) : te.split(',')) for (const k of mo.split(',')) { const R = []; for (const q of [0.5, 1]) for (const km of TERRENI[T][2]) for (let s = 1; s <= +N; s++) R.push({ ...gira(EQ, k, T, km, s, q), km, s, q }); const C = R.filter((r) => r.c), m = (f) => R.reduce((a, r) => a + f(r), 0) / R.length, pe = {}; for (const r of C) pe[r.c] = (pe[r.c] || 0) + 1; tot += R.length; cad += C.length;
    console.log(T.padEnd(9), k.padEnd(10), 'cadute', String(C.length).padStart(2), '/', R.length, ' piano/medio/forte', TERRENI[T][2].map((v) => C.filter((r) => r.km === v).length).join('/'), ' mezza levetta', C.filter((r) => r.q < 1).length, ' busto', m((r) => r.balla).toFixed(2), 'rad/s  in aria', m((r) => r.aria).toFixed(1), 's ', JSON.stringify(pe), C.slice(0, 3).map((r) => [r.km, r.s, r.q, r.x.toFixed(1)].join()).join(' ')); }
  console.log('cadute in tutto', cad, 'su', tot);
}
