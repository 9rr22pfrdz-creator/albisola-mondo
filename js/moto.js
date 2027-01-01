// Movimento a piedi rifatto (palestra; istruzioni in PALESTRA.md). Prende il posto di js/andatura.js con le stesse uscite (spingi, gira, stima,
// CARICA, Andatura): js/foot.js e js/persona.js non si accorgono di niente. Tre parti:
// - la fisica: chi parte sposta prima il peso, poi fa il passo, poi accelera; frena in modo uniforme; chi inverte la marcia rallenta, si gira e
//   riparte piano; in curva stretta si perde velocità, e il corpo non gira più in fretta di quanto i passi possano seguirlo;
// - i passi: ogni piede o è piantato (la punta non si muove di un millimetro, al più ci si gira sopra) o è in volo verso il punto dove servirà,
//   calcolato con la strada che la fisica farà nei prossimi decimi. Se la gamba non ci arriva si fa un passo: non si trascina mai. Il ritmo lo dà
//   la velocità; da fermi e girandosi i passi partono quando servono;
// - il corpo: camminata e corsa di una persona vera (data/mosse_vere.bin, tools/mosse_vere.py), rese uguali a destra e a sinistra e portate a
//   tempo coi passi, lo scatto di data/mosse.bin. Il bacino sta sopra ai piedi: il peso va sulla gamba che lo porta, mai oltre la caviglia.
// Armi puntate, guardia, colpi, nuoto, aria e atterraggi restano quelli di js/andatura.js. Con MOTO.nuovo = false torna tutto com'era.
import * as V from './andatura.js?v=base';
import { PERSONA } from './persona.js?v=gt101';
import { scomprimi } from './comprimi.js?v=gt101';
import { SALTO } from './salto.js?v=gt101';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, PI = Math.PI, PI2 = PI * 2, wrap = (a) => a - PI2 * Math.round(a / PI2), lerp = (a, b, t) => a + (b - a) * t, fraz = (x) => x - Math.floor(x), wrapU = (x) => x - Math.round(x);
export const CARICA = V.CARICA, stima = V.stima;
// peso: secondi di solo spostamento del peso prima del passo; spinta, frena, curva: m/s²; giro: prontezza con cui si volta il corpo;
// carico: quanto peso passa sulla gamba (1 fino sopra la caviglia); falcata: lunghezza dei passi; busto: quanto ci si inclina accelerando
export const MOTO = { nuovo: true, peso: 0.12, spinta: 6.5, frena: 7.5, curva: 11, giro: 9, carico: 0.8, falcata: 1, busto: 1, D: null };
export const DI_PARTENZA = { ...MOTO };

// ---------------------------------------------------------------- fisica (solo a terra)
const vecchio = (w, inp) => !MOTO.nuovo || w.vecchio || w.fisso > 0 || (inp && inp.esatto);
export function spingi(w, dt, L, mx, mz, vmax, inp) {
  const I = w.mI || (w.mI = { L: 0, x: 0, z: 0, v: 0 }); I.L = L; I.x = L > 0 ? mx / L : 0; I.z = L > 0 ? mz / L : 0; I.v = vmax;
  if (vecchio(w, inp)) { w.inv = 0; w.tP = 9; w.ram = 1; return V.spingi(w, dt, L, mx, mz, vmax, inp); }
  w.pn = 0; muovi(w, dt, I, w.pk ? bordo : null);
}
function muovi(w, dt, I, bordo) {
  const M = MOTO; let v = Math.hypot(w.vx, w.vz); const ux = I.x, uz = I.z;
  if (!(I.L > 0.08)) {   // si lascia la levetta: frenata uniforme, morbida solo nell'ultimo passo
    w.inv = 0; if (v < 0.3) w.tP = 0; w.ram = Math.max(0, (w.ram || 0) - dt * 4); if (v > 0) { const a = Math.max(M.frena * lerp(0.45, 1, sst(0, 1.1, v)), bordo && v > 1 ? bordo(w, v, w.vx / v, w.vz / v) : 0) * dt, k = Math.max(0, v - a) / v; w.vx *= k; w.vz *= k; } return;
  }
  if (v < 0.3 && (w.tP || 0) < M.peso) { w.tP = (w.tP || 0) + dt; w.ram = 0; const k = Math.exp(-12 * dt); w.vx *= k; w.vz *= k; return; }   // il peso passa sulla gamba, il piede non si stacca ancora
  w.tP = 9; w.ram = Math.min(1, (w.ram || 0) + dt * 2.6);
  const spinta = (w.gv ? 0.55 : 1) * M.spinta * lerp(0.42, 1, w.ram) * clamp(0.3 + (I.v - v) / 1.2, 0.3, 1);
  if (v < 0.55) {   // quasi fermi: si riparte dalla parte voluta, piano finché il corpo non è girato
    w.inv = 0; const da = Math.abs(wrap(Math.atan2(ux, uz) - w.a)), a = (w.vx * ux + w.vz * uz < -0.02 ? M.frena * 0.55 : spinta * lerp(1, 0.06, sst(0.6, 1.9, da))) * dt, dx = ux * I.v - w.vx, dz = uz * I.v - w.vz, d = Math.hypot(dx, dz), k = d > a ? a / d : 1; w.vx += dx * k; w.vz += dz * k; return;
  }
  let fx = w.vx / v, fz = w.vz / v; const da = wrap(Math.atan2(ux, uz) - Math.atan2(fx, fz)), q = Math.abs(da);
  if (w.inv ? q > 1.2 : q > 2.15 && v > 0.9) {   // inversione: prima si finisce di frenare dritti; chi cammina frena più piano di chi corre
    if (!w.inv) { w.inv = v; } w.ram = 0; const a = Math.max(M.frena * lerp(0.6, w.gv ? 1.45 : 1.15, sst(1.6, 3.5, w.inv)), bordo ? bordo(w, v, fx, fz) : 0) * dt, k = Math.max(0, v - a) / v; w.vx *= k; w.vz *= k; return;
  }
  w.inv = 0; const g = Math.sign(da) * Math.min(q, M.curva * lerp(0.34, 1, sst(1.6, 4, v)) / Math.max(v, 1.3) * dt), s = Math.sin(g), c = Math.cos(g), nx = fx * c + fz * s, nz = fz * c - fx * s;
  const vt = I.v * lerp(1, 0.3, sst(0.5, 1.9, q - Math.abs(g)));   // più la curva è stretta, più si rallenta per farla
  v = vt > v ? Math.min(vt, v + spinta * dt) : Math.max(vt, v - M.frena * lerp(0.4, 1, sst(1.6, 4, v)) * dt); w.vx = nx * v; w.vz = nz * v;
}
// chi frena non scivola oltre un ciglio: la frenata che basta a fermarsi prima (come in js/andatura.js)
function bordo(w, v, fx, fz) {
  const D = v * v / (2 * MOTO.frena) + 0.35; for (let d = 0.35; d < D + 0.3; d += 0.35) if (w.surf(w.x + fx * d, w.z + fz * d) < w.y - 0.85) return Math.min(90, v * v / (2 * Math.max(0.05, d - 0.5)));
  return 0;
}
export function gira(w, dt, L, mx, mz) {
  if (vecchio(w, null)) return V.gira(w, dt, L, mx, mz);
  volta(w, dt, w.mI || (w.mI = { L, x: L > 0 ? mx / L : 0, z: L > 0 ? mz / L : 0, v: 0 }));   // appena nato in aria tocca terra: nessuno ha ancora letto la levetta
}
// Voltarsi (misurato su una persona vera che cammina e cambia strada: 120-200 gradi al secondo, mai di scatto): camminando ci si gira più piano che di
// corsa. w.gv: da che parte ci si volta nel dietrofront, quella che apre le gambe invece di incrociarle (la decide il piede che frena, class Andatura)
function volta(w, dt, I) {
  const v = Math.hypot(w.vx, w.vz), k0 = sst(1.8, 4, v), o = MOTO.giro * lerp(0.56, 1, k0);
  if (!(I.L > 0.08) || (w.tP || 0) < MOTO.peso) { w.va *= Math.exp(-9 * dt); w.a += w.va * dt; return; }
  const k = sst(0.9, 3, v), t = Math.atan2(I.x * (1 - k) + (v > 0 ? w.vx / v : 0) * k, I.z * (1 - k) + (v > 0 ? w.vz / v : 0) * k); let da = wrap((w.inv ? Math.atan2(I.x, I.z) : t) - w.a), r = 1;
  if (w.inv) r = w.gv ? sst(0.95, 0.4, v / Math.min(w.inv, 2.7)) * 0.95 + 0.02 : 0.02; const verso = w.gv || (Math.abs(da) > 2.5 ? w.va : 0); if (Math.abs(da) > (w.gv ? 2.2 : 2.5) && verso * da < 0) da -= Math.sign(da) * PI2;   // mentre frena guarda ancora avanti, poi si volta
  const O = o * Math.sqrt(r), m = MOTO.giro * lerp(0.35, 0.46, k0); w.va = clamp((w.va + O * O * da * dt) / (1 + 2 * o * dt + O * O * dt * dt), -m, m); w.a += w.va * dt;
}

// ---------------------------------------------------------------- registrazioni
// Ogni ciclo (due passi) è diviso in NS istanti: a 0 tocca terra la punta destra, a mezzo la sinistra. Ogni posa è la media fra la registrazione e
// il suo specchio mezzo ciclo dopo. to: parte del ciclo in cui la punta sta a terra; D: metri per ciclo; u: come la punta va dallo stacco all'appoggio
const NS = 64, CICLI = ['ciclo_passo', 'ciclo_corsa', 'ciclo_scatto']; let carico = null;
export function caricaMoto(url = 'data/mosse_vere.bin') {
  return carico || (carico = fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }).then(scomprimi).then((b) => new Promise((ok) => { const f = () => (PERSONA.ready ? ok(prepara(b)) : setTimeout(f, 60)); f(); })));
}
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qv = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const mis = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t, o = a.map((x, i) => x * (1 - t) + b[i] * s), l = Math.hypot(...o) || 1; return o.map((x) => x / l); };
function prepara(b) {
  const nj = new DataView(b).getUint32(4, true), T = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, nj))), D = PERSONA.D, no = T.ossa.length, nb = D.bones.length, N = T.tot; let o = 8 + nj;
  const R = new Float32Array(b, o, N * 3); o += N * 12; const Q = new Int16Array(b, o, N * no * 4); o += N * no * 8; const H = new Int16Array(b, o, N * 3); o += N * 6; const C = new Uint8Array(b, o, N);
  const ix = T.ossa.map((n) => D.bones.findIndex((x) => x.n === n)), dove = D.bones.map((x) => T.ossa.indexOf(x.n)), sp = T.ossa.map((n) => T.ossa.indexOf(/[RL]$/.test(n) ? n.slice(0, -1) + (n.endsWith('R') ? 'L' : 'R') : n)), off = T.ossa.map((n, k) => D.bones[ix[k]].o), LG = -(off[T.ossa.indexOf('shinR')][1] + off[T.ossa.indexOf('footR')][1]), sc = D.clips.scatta;
  const lato = D.bones.map((x) => (/^(thigh|shin|foot|toe)R$/.test(x.n) ? 0 : /^(thigh|shin|foot|toe)L$/.test(x.n) ? 1 : -1));   // le ossa della gamba seguono il tempo del loro piede
  // sorgenti: posa all'istante f (0..1) del ciclo, e se la punta appoggia
  const pr = (n) => T.prese.find((p) => p.n === n), daPresa = (p) => { const m = p.m - (p.l ? 1 : 0); return { m, D: R[(p.o + p.m - 1) * 3 + 1], c: (i, j) => C[p.o + ((i % m) + m) % m] >> j & 1, posa: (f) => { const x = fraz(f) * m, a = Math.floor(x), e = x - a, n0 = p.o + a, n1 = p.o + Math.min(p.m - 1, a + 1), q = (n, k) => [0, 1, 2, 3].map((c) => Q[(n * no + k) * 4 + c] / 32767); return { q: T.ossa.map((_, k) => mis(q(n0, k), q(n1, k), e)), h: [0, 1, 2].map((c) => (H[n0 * 3 + c] * (1 - e) + H[n1 * 3 + c] * e) / 8191) }; } }; };
  const daMossa = () => { const n = sc.n - 1; return { m: 60, D: sc.D, c: (i, j) => (fraz(i / 60 - (j ? 0.5 : 0)) < sc.to ? 1 : 0), posa: (f) => { const x = fraz(f) * n, a = Math.min(n - 1, Math.floor(x)), e = x - a, q = (g, k) => { const p = (g * nb + ix[k]) * 4, l = Math.hypot(sc.q[p], sc.q[p + 1], sc.q[p + 2], sc.q[p + 3]) || 1; return [0, 1, 2, 3].map((c) => sc.q[p + c] / l); }; return { q: T.ossa.map((_, k) => mis(q(a, k), q(a + 1, k), e)), h: [0, 1, 2].map((c) => (sc.h[a * 3 + c] * (1 - e) + sc.h[a * 3 + 3 + c] * e) / 8191) }; } }; };
  const punta = (P, j) => { let q = P.q[0], p = P.h.map((x) => x * LG); for (const k of ['thigh', 'shin', 'foot', 'toe']) { const i = T.ossa.indexOf(k + (j ? 'L' : 'R')), d = qv(q, off[i]); p = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; q = qm(q, P.q[i]); } return p; };
  const DB = { no, dove, lato, C: [] };
  for (const n of CICLI) {
    const S = n === 'ciclo_scatto' ? daMossa() : daPresa(pr(n)), td = [0, 1].map((j) => { for (let i = 0; i < S.m; i++) if (S.c(i, j) && !S.c(i - 1, j)) return (i - 0.5) / S.m; return 0; }), du = [0, 1].map((j) => { let k = 0; for (let i = 0; i < S.m; i++) k += S.c(i, j); return k / S.m; }), f0 = td[0] + wrapU(td[1] - td[0] - 0.5) / 2, to = (du[0] + du[1]) / 2;
    const q = new Float32Array(NS * no * 4), h = new Float32Array(NS * 3), pz = [], px = [];
    for (let i = 0; i < NS; i++) { const A = S.posa(f0 + i / NS), B = S.posa(f0 + i / NS + 0.5), P = { q: A.q.map((x, k) => { const y = B.q[sp[k]]; return mis(x, [y[0], -y[1], -y[2], y[3]], 0.5); }), h: [(A.h[0] - B.h[0]) / 2, (A.h[1] + B.h[1]) / 2, (A.h[2] + B.h[2]) / 2] }; P.q.forEach((x, k) => q.set(x, (i * no + k) * 4)); h.set(P.h, i * 3); const t = punta(P, 0); px.push(t[0]); pz.push(t[2]); }
    // la strada della punta destra in volo, nel mondo
    const zt = (g) => { const x = fraz(g) * NS, a = Math.floor(x), e = x - a; return pz[a] * (1 - e) + pz[(a + 1) % NS] * e; }, z0 = zt(to) + to * S.D, z1 = zt(0) + S.D, u = new Float32Array(33); for (let i = 0; i <= 32; i++) { const g = to + (1 - to) * i / 32; u[i] = clamp(((i === 32 ? zt(0) : zt(g)) + g * S.D - z0) / (z1 - z0), 0, 1); if (i) u[i] = Math.max(u[i], u[i - 1]); } u[0] = 0; u[32] = 1;
    DB.C.push({ n, q, h, to, D: S.D, v: n === 'ciclo_scatto' ? sc.v : n === 'ciclo_corsa' ? S.D * 30 / S.m : S.D * 30 / S.m, b: zt(0) - S.D * to / 2, x: Math.abs(px[0]), u });
  }
  // in piedi: la persona ferma, e dove tiene le punte
  const p = pr('A1_Stand'), F = (DB.fermo = { m: p.m - 1, q: new Float32Array(p.m * no * 4), h: new Float32Array(p.m * 3), x: 0, z: 0 }); for (let i = 0; i < p.m; i++) { for (let k = 0; k < no * 4; k++) F.q[i * no * 4 + k] = Q[(p.o + i) * no * 4 + k] / 32767; for (let c = 0; c < 3; c++) F.h[i * 3 + c] = H[(p.o + i) * 3 + c] / 8191; }
  const P0 = { q: T.ossa.map((_, k) => [0, 1, 2, 3].map((c) => F.q[(40 * no + k) * 4 + c])), h: [0, 1, 2].map((c) => F.h[120 + c]) }, a = punta(P0, 0), c = punta(P0, 1); F.x = Math.max(0.085, (c[0] - a[0]) / 2); F.z = (a[2] + c[2]) / 2;
  return (MOTO.D = DB);
}

// ---------------------------------------------------------------- corpo
const _t = { x: 0, z: 0, a: 0, vx: 0, vz: 0, va: 0, tP: 0, ram: 0, inv: 0, gv: 0 }, SN = 28, PH = [0, 0.5];
export class Andatura extends V.Andatura {
  constructor(b, K) { super(b, K); this.kv = 0; this.va = 0; this.mm = 0; this.S = { x: new Float32Array(SN + 1), z: new Float32Array(SN + 1), a: new Float32Array(SN + 1) }; this.bx = this.bz = this.ux = this.uz = 0; this.cr = this.cv = 0; this.pt = 0; this.rit = 0; this.tf = 0; this.pas = 0; this.ez = 0; this.ci = [1, 0, 0]; this.ay = this.av = this.pz2 = this.ma = 0; this.na = null; this.az2 = null; }
  azzera() { super.azzera(); this.kv = 0; this.va = 0; this.mm = 0; this.bx = this.bz = this.ux = this.uz = this.cr = this.cv = this.pt = 0; this.ay = this.av = this.pz2 = this.ma = 0; this.az2 = null; for (const p of this.P) { p.s = -1; p.v0 = 0; p.k = 0; } }
  puo(w, aria) { return !!(MOTO.D && MOTO.nuovo && !w.vecchio && !aria && w.x !== undefined && !w.swim && !(w.arm && w.arm.k !== 'bat' && w.arm.aim > 0.05) && !(w.guard > 0.05) && !w.atk && !w.push && !(Math.abs(w.strafe || 0) > 0.1) && !(w.carica > 0) && !(w.stun > 0.15) && !(w.fisso > 0) && w.mI); }
  // ---- il ritmo. this.f: 0 tocca il destro, 0,5 il sinistro (come in js/andatura.js, che lo usa per i suoni e per il volo)
  passo(w, dt, sp, back, pn) {
    const si = this.puo(w, false); if (!si) { this.va = 0; for (const p of this.P) if (!p.on) p.s = -1; return super.passo(w, dt, sp, back, pn); }
    const I = w.mI, v = Math.hypot(w.vx, w.vz), vuole = I.L > 0.08, attesa = (this.attesa = vuole && v < 0.3 && (w.tP || 0) < MOTO.peso); this.tappe(v); this.inverti(w, I, v, dt); this.strada(w, I, v);
    if (w.sl && w.sl.on && !this.va) { this.rit = this.pr = 0; this.f = fraz(this.f); return; }   // si sta caricando un salto da fermo: i piedi non si muovono
    if (!this.va) { if (this.kv <= 0 && v > 0.6) { this.va = 1; this.pas = 9; } else if (vuole && !attesa || v > 0.5) this.parti(w, I); }   // chi atterra o riprende correndo continua il passo che aveva
    else if (v < 0.3 && !vuole) this.va = 0;
    if (!this.va) { this.rit = 0; this.pr = 0; this.f = fraz(this.f); return; }
    // quanto è svelto: la velocità divisa per la falcata; partendo, o girandosi quasi fermi, i passi non aspettano la velocità
    this.pas += dt; const da = vuole ? Math.abs(wrap(Math.atan2(I.x, I.z) - w.a)) : 0; let r = Math.max(v / this.Dv, vuole && (I.v - v > 0.35 || da > 0.35) ? 1.12 : 0.62, Math.min(2, Math.abs(w.va || 0) / 2.4));   // girando svelti i passi si fanno corti e fitti
    if (this.fren) r *= 1.25; for (const p of this.P) if (p.on) { const d = Math.hypot(p.x - w.x, p.z - w.z); r *= 1 + 2.2 * clamp((d - lerp(0.44, 0.61, sst(1.6, 4, v))) / 0.2, 0, 1); }   // un piede troppo lontano: il prossimo passo arriva prima
    if (w.sl && w.sl.on && w.sl.corsa > 0.5) r = Math.max(r, this.rit * 0.999) * 1; this.rit = this.pas < 0.1 ? r : this.rit + (r - this.rit) * (1 - Math.exp(-dt * 22)); this.pr = this.rit; const fr = w.sl && w.sl.on && w.sl.corsa > 0.5 ? w.sl.fr : 1; this.f += this.rit * (fr - 1) * dt; let df = this.rit * dt; const G = this.gir; if (G && G.fermo) { const g = fraz(this.f - PH[G.j]); if (g < this.tA) df = Math.max(0, Math.min(df, this.tA - 0.015 - g)); } this.f += df;
  }
  // quale ciclo per la velocità v: pesi, falcata, appoggio
  tappe(v) {
    const C = MOTO.D.C, i = v > C[1].v ? 1 : 0, t = clamp((v - C[i].v) / (C[i + 1].v - C[i].v), 0, 1), q = this.ci; q[0] = q[1] = q[2] = 0; q[i] = 1 - t; q[i + 1] = t; const m = (k) => C[0][k] * q[0] + C[1][k] * q[1] + C[2][k] * q[2];
    this.Dv = m('D') * (v < C[0].v ? Math.max(0.25, v / C[0].v) ** 0.55 : 1) * MOTO.falcata; const e = sst(0.14, 0.55, Math.abs(this.pe)); this.Dv *= 1 - e * lerp(0.36, 0.2, sst(2.4, 5, v)); this.tA = m('to'); this.bA = m('b'); this.xA = m('x');
  }
  // il dietrofront, coi piedi di chi lo fa davvero: uno frena davanti, l'altro si riappoggia dietro di lui già girato, poi il primo spinge e passa.
  // gir: j il piede che frena, st 0 deve ancora posarsi, 1 è giù e tocca all'altro, 2 l'altro è giù e il corpo finisce di voltarsi
  inverti(w, I, v, dt) {
    let G = this.gir; this.fren = 0; { const m = G && G.st ? 0.62 : 0; this.tg = m ? Math.max(this.tg || 0, Math.min(this.tA, 0.62)) + 1.6 * dt : (this.tg || 0) - 1.6 * dt; this.tg = clamp(this.tg, 0, 0.62); if (this.tg > this.tA) this.tA = this.tg; }   // nel dietrofront si sta a terra più a lungo: ci si arriva per gradi
    if (!(I.L > 0.08) || !this.va) { this.gir = null; w.gv = 0; return; } const P = this.P;
    if (!G && w.inv) {   // di corsa si frena per qualche passo, e ci si gira su quello che tocca terra quando si è già piano
      let j = -1, st = 1; for (const q of [0, 1]) if (P[q].on && (P[q].nuovo > 0 && v < 2.7 || v < 1.6 && fraz(this.f - PH[q]) < 0.16)) j = q; if (j < 0 && v < 1.7) { j = P[0].on && P[1].on ? (fraz(this.f) < 0.5 ? 1 : 0) : P[0].on ? 1 : 0; st = 0; }
      if (j >= 0) { const da = wrap(Math.atan2(I.x, I.z) - w.a); G = this.gir = { j, st, x: w.vx / v, z: w.vz / v, a: w.a, t: 0 }; G.s = w.gv = Math.abs(da) > 2.6 ? (j ? -1 : 1) : Math.sign(da); } else { this.fren = 1; return; }
    }
    if (!G) return; const F = P[G.j], O = P[1 - G.j], resta = Math.abs(wrap(Math.atan2(I.x, I.z) - w.a)); G.t += dt; if (I.x * G.x + I.z * G.z > -0.3 || G.t > 2) { this.gir = null; w.gv = 0; return; }
    if (G.st === 0 && F.on && F.nuovo > 0) G.st = 1; if (G.st === 1 && O.on && O.nuovo > 0) G.st = 2; if (G.st && !F.on) { this.gir = null; w.gv = 0; return; }
    this.fren = G.st === 0 ? 1 : 0; G.fermo = G.st === 1 || G.st === 2 && resta > 1.45;   // il piede che frena non si stacca finché l'altro non è giù e il corpo non è voltato a metà
  }
  // la strada dei prossimi nove decimi, con la stessa fisica
  strada(w, I, v) {
    const u = _t, S = this.S; u.x = S.x[0] = w.x; u.z = S.z[0] = w.z; u.a = S.a[0] = w.a; u.vx = w.vx; u.vz = w.vz; u.va = w.va || 0; u.tP = w.tP; u.ram = w.ram; u.inv = w.inv; u.gv = w.gv || 0;
    for (let i = 1; i <= SN; i++) { muovi(u, 1 / 30, I, null); volta(u, 1 / 30, I); u.x += u.vx / 30; u.z += u.vz / 30; S.x[i] = u.x; S.z[i] = u.z; S.a[i] = u.a; }
  }
  fra(t, k) { const S = this.S[k], x = clamp(t * 30, 0, SN), a = Math.min(SN - 1, Math.floor(x)); return S[a] + (S[a + 1] - S[a]) * (x - a); }
  // si parte: quale piede si stacca
  parti(w, I) {
    this.va = 1; this.pas = 0; const P = this.P, s = Math.sin(w.a), c = Math.cos(w.a), ux = I.L > 0.08 ? I.x : w.vx, uz = I.L > 0.08 ? I.z : w.vz, lx = ux * c - uz * s; let j = P[0].on && !P[1].on ? 1 : P[1].on && !P[0].on ? 0 : Math.abs(lx) > 0.45 ? (lx > 0 ? 1 : 0) : (P[1].x - P[0].x) * ux + (P[1].z - P[0].z) * uz < -0.03 ? 1 : 0;
    const p = P[j]; this.f = PH[j] + (p.on || !(p.s >= 0) ? this.tA + 0.001 : lerp(this.tA, 1, Math.min(0.5, p.s))); this.sta = 1 - j;
  }
  // il ritmo c'è: posa del corpo, appena prima del fiato e dello sguardo (js/andatura.js)
  vivo(w, dt, A, still, L, sp, pn, aria) {
    const si = this.puo(w, aria), D = MOTO.D, nuovoA = si && w.att && w.att !== this.na && SALTO.nuovo; this.na = w.att; if (nuovoA) this.atterra(w.att); this.kv = clamp(this.kv + (si ? dt / 0.14 : -dt / 0.12), 0, 1);
    if (this.kv > 0 && D && !aria && si) { if (!this.M) this.M = { Q: A.Q.map(() => [0, 0, 0, 1]), H: [0, 0, 0] }; this.corpo(w, dt, D); w.gf = fraz(this.f); if (this.va) { w.ph = Math.abs(this.f) * PI2; w.cad = this.rit; } }
    if (this.kv > 0 && this.M) this.K.mixp(A, A, this.M, sst(0, 1, this.kv) * (1 - Math.max(this.az2 ? 0 : this.rm, this.rs, this.rc, this.rv)));
    if (si) this.sguardo(w, dt, A, this.attesa ? 0 : L); super.vivo(w, dt, A, still, si ? 0 : L, sp, pn, aria); this.molle(w, dt, A, si, aria);
  }
  // occhi e spalle vanno per primi verso la curva, senza scatti
  sguardo(w, dt, A, L) {
    let d = L > 0.1 ? wrap(Math.atan2(w.wx, w.wz) - w.a) : 0; if (Math.abs(d) > 2.2 && d * (this.lk || 0) < 0) d = Math.sign(this.lk) * 1.1; d = clamp(d, -1.1, 1.1); const o = 9; this.lv = ((this.lv || 0) + o * o * (d - (this.lk || 0)) * dt) / (1 + 2 * o * dt + o * o * dt * dt); const l = (this.lk = (this.lk || 0) + this.lv * dt) * sst(0, 1, this.kv);
    if (Math.abs(l) > 0.004) for (const [n, k] of [['sp2', 0.12], ['sp3', 0.16], ['neck', 0.24], ['head', 0.34]]) this.gira(A, n, 0, 1, 0, l * k);
  }
  // si tocca terra: il bacino continua a scendere con la velocità che aveva e le gambe lo fermano; più si arriva forte, più giù si va e più tardi si torna su
  atterra(a) {
    const g = clamp((a.vo - 1.5) / 3, 0, 1), D = clamp((a.k === 'molle' ? 0.07 + 0.17 * Math.max(0, a.h) ** 0.75 * lerp(1, 0.7, g) : a.k === 'rotola' ? 0.46 : 0.6) * SALTO.molle, 0.03, 0.62); if (a.vo < 1) this.va = 0;
    this.kv = this.M ? 1 : this.kv; this.iy = this.iv = 0; this.rm = 0; this.ay = Math.min(0, this.ay); this.av = -Math.min(a.v, 9); this.az2 = { D, o: this.av / -(D * Math.E), t: 0, su: 0, hold: a.k === 'mani' ? 0.16 + 0.22 * clamp((a.h - SALTO.mani) / 3, 0, 1) : 0, mani: a.k === 'mani' ? 1 : 0, ritorno: a.k === 'mani' ? 4.6 : lerp(6.5, 9, g) };
  }
  molle(w, dt, A, si, aria) {
    const J = w.sl, g = this.b.legL, Z = this.az2;
    // il caricamento: da fermi la posa raccolta (mossa «salto»), di corsa ci si abbassa in un passo con le braccia indietro
    const p = J && J.on && si ? sst(0, 1, J.pre) : 0; if (J && J.on && si && J.corsa < 0.5) { this.rs = p; this.u = 0.1; } const c = J && J.on ? p * J.corsa : 0; this.pz2 = c > this.pz2 ? c : Math.max(0, this.pz2 - dt * 8);
    if (this.pz2 > 0.01) { const q = this.pz2, C = this.CJ || (this.CJ = { Q: A.Q.map(() => [0, 0, 0, 1]), H: [0, 0, 0] }); this.K.sample(this.b.clip('salto'), 0.1, C.Q, C.H); this.b.upper(A, C, 0.55 * q); A.H[1] -= 0.075 * q / g; this.gira(A, 'sp1', 1, 0, 0, -0.1 * q); }
    // l'atterraggio
    if (Z) {
      Z.t += dt; if (aria) { this.ay *= Math.exp(-14 * dt); this.av = 0; if (Math.abs(this.ay) < 0.004) this.az2 = null; }
      else if (Z.giu) { if ((Z.hold -= dt) <= 0) Z.su = 1; if (Z.su) Z.giu = 0; }
      else if (!Z.su) { this.av = (this.av - Z.o * Z.o * this.ay * dt) / (1 + 2 * Z.o * dt + Z.o * Z.o * dt * dt); this.ay += this.av * dt; if (this.av > -0.02 || this.ay < -0.6) { this.av = 0; if (Z.hold > 0) Z.giu = 1; else Z.su = 1; } }
      else { const o = Z.ritorno; this.av = (this.av - o * o * this.ay * dt) / (1 + 2 * o * dt + o * o * dt * dt); this.ay += this.av * dt; if (Math.abs(this.ay) < 0.002) { this.ay = this.av = 0; this.az2 = null; } }
    }
    const q = clamp(-this.ay / 0.5, 0, 1.15); this.ma = Z && Z.mani ? sst(0.55, 0.9, q) : 0; this.acc = q; if (q < 0.004) return;
    A.H[1] += this.ay / g; A.H[2] -= 0.17 * q / g; const t = q * (Z && Z.mani ? 1.24 : 1.2); this.gira(A, 'hips', 1, 0, 0, t * 0.45); this.gira(A, 'sp1', 1, 0, 0, t * 0.22); this.gira(A, 'sp2', 1, 0, 0, t * 0.18); this.gira(A, 'sp3', 1, 0, 0, t * 0.1); this.gira(A, 'neck', 1, 0, 0, -t * 0.28); this.gira(A, 'head', 1, 0, 0, -t * 0.25);
    for (const [n, z] of [['R', -1], ['L', 1]]) { this.gira(A, 'uarm' + n, 1, 0, 0, -t * 0.5); this.gira(A, 'uarm' + n, 0, 0, 1, z * 0.3 * Math.min(1, q * 2.5)); this.gira(A, 'fore' + n, 1, 0, 0, -0.35 * Math.min(1, q * 2)); }   // le braccia restano avanti e larghe, per l'equilibrio
  }
  // le mani vanno a terra davanti ai piedi
  mani(til) {
    const k = this.ma, { BI, WQ, WP, O, ik2, qrot, qmul } = this.O, P = this.P, n0 = this.b.D_(); const zt = Math.max(this.v2[0][2], this.v2[1][2]), y = Math.max(P[0].g, P[1].g) - (this.yl || 0);
    for (const [n, x] of [['R', -0.2], ['L', 0.2]]) {
      const ia = BI['uarm' + n], fo = BI['fore' + n], ha = BI['hand' + n], h = WP[ha], T = [lerp(h[0], x, k), lerp(h[1], Math.max(0.075, y + 0.075), k), lerp(h[2], zt + 0.17, k)], l = (i) => Math.hypot(...O[i]), r = ik2(WP[ia], T, l(fo), l(ha), qrot(WQ[ia], [1, 0, 0]), -1); WQ[ia] = r[0]; WQ[fo] = r[1];
      const pos = (i, a) => { const u = qrot(WQ[a], O[i]), b = WP[a]; WP[i][0] = b[0] + u[0]; WP[i][1] = b[1] + u[1]; WP[i][2] = b[2] + u[2]; }; pos(fo, ia); pos(ha, fo);
      // palmo piatto, dita avanti: l'osso della mano (verso il basso a riposo) va in avanti, il palmo (che guarda la coscia) va giù
      const m = Math.SQRT1_2, d = n === 'R' ? -1 : 1, a = qmul([0, 0, 0, 1], [-m, 0, 0, m], [0, d * -m, 0, m]), old = WQ[ha].slice(), s = old[0] * a[0] + old[1] * a[1] + old[2] * a[2] + old[3] * a[3] < 0 ? -k : k, q = old.map((v, i) => v * (1 - k) + a[i] * s), e = Math.hypot(...q) || 1, inv = [-old[0], -old[1], -old[2], old[3]]; for (let i = 0; i < 4; i++) q[i] /= e; const dq = qmul([0, 0, 0, 1], q, inv); WQ[ha] = q;
      for (let i = ha + 1; i < n0.length; i++) { let b = i; while (b >= 0 && b !== ha) b = n0[b].p; if (b !== ha) continue; qmul(WQ[i], dq, WQ[i].slice()); pos(i, n0[i].p); }
    }
  }
  corpo(w, dt, D) {
    const M = this.M, { no, dove, lato, C, fermo } = D, v = Math.hypot(w.vx, w.vz), to = this.tA, I = w.mI, vuole = I.L > 0.08;
    const m = this.va ? clamp(v / 1.05, vuole ? 0.35 : 0.12, 1) : 0; this.mm += clamp(m - this.mm, -dt * 4.5, dt * 5); const mm = sst(0, 1, this.mm);
    this.tf += dt * 0.7; const x = Math.abs(fraz(this.tf * 30 / fermo.m / 2) * 2 - 1) * (fermo.m - 1), fa = Math.floor(x), fe = x - fa, T = this.tt || (this.tt = [0, 0, 0]); T[2] = fraz(this.f);
    // il tempo di ogni gamba: appoggio e volo di ogni ciclo combaciano anche se durano diversi
    const W = this.ci, ist = (c, l) => { if (l < 0) return T[2]; const g = fraz(this.f - PH[l]), t = c.to; return fraz((g < to ? g / to * t : t + (g - to) / (1 - to) * (1 - t)) + PH[l]); };
    for (let i = 0; i < dove.length; i++) {
      const o = M.Q[i], k = dove[i]; if (k < 0) { o[0] = o[1] = o[2] = 0; o[3] = 1; continue; } let a0 = 0, a1 = 0, a2 = 0, a3 = 0; const agg = (q, p, z) => { const s = a0 * q[p] + a1 * q[p + 1] + a2 * q[p + 2] + a3 * q[p + 3] < 0 ? -z : z; a0 += q[p] * s; a1 += q[p + 1] * s; a2 += q[p + 2] * s; a3 += q[p + 3] * s; };
      if (mm < 1) { agg(fermo.q, (fa * no + k) * 4, (1 - mm) * (1 - fe)); agg(fermo.q, ((fa + 1) * no + k) * 4, (1 - mm) * fe); }
      if (mm > 0) for (let n = 0; n < 3; n++) if (W[n] > 0.001) { const y = ist(C[n], lato[i]) * NS, b = Math.floor(y) % NS, e = y - Math.floor(y); agg(C[n].q, (b * no + k) * 4, mm * W[n] * (1 - e)); agg(C[n].q, ((b + 1) % NS * no + k) * 4, mm * W[n] * e); }
      const l = 1 / (Math.hypot(a0, a1, a2, a3) || 1); o[0] = a0 * l; o[1] = a1 * l; o[2] = a2 * l; o[3] = a3 * l;
    }
    const y = T[2] * NS, b = Math.floor(y) % NS, e = y - Math.floor(y); for (let c = 0; c < 3; c++) { let h = 0; for (let n = 0; n < 3; n++) if (W[n] > 0) h += W[n] * (C[n].h[b * 3 + c] * (1 - e) + C[n].h[(b + 1) % NS * 3 + c] * e); M.H[c] = h * mm + (1 - mm) * (fermo.h[fa * 3 + c] * (1 - fe) + fermo.h[fa * 3 + 3 + c] * fe); }
    this.baricentro(w, dt, D, v, vuole, mm);
  }
  // Il peso. Da fermi il bacino sta a metà fra i piedi; un colpo di levetta lo porta sopra la gamba da quella parte (fino alla caviglia, non oltre): quella
  // gamba si tende, l'altra si scarica col ginocchio morbido e il tallone che si stacca, le spalle restano in piano. Alla partenza va sulla gamba che resta a terra
  baricentro(w, dt, D, v, vuole, mm) {
    const P = this.P, I = w.mI, s = Math.sin(w.a), c = Math.cos(w.a), F = D.fermo, M = this.M, g = this.b.legL; let mx = 0, mz = 0, tc = 0, tz = 0; const loc = (p) => [(p.x - w.x) * c - (p.z - w.z) * s, (p.x - w.x) * s + (p.z - w.z) * c];
    if (this.attesa) { const lx = I.x * c - I.z * s, lz = I.x * s + I.z * c; if (!(this.pt > 0)) this.pt = 0.34; this.pc = Math.abs(lx) > 0.35 ? Math.sign(lx) * Math.min(1, Math.abs(lx) * 1.2) : 0; this.pz = lz * 0.045; }
    this.pt = this.va ? 0 : Math.max(0, this.pt - dt); this.ez = this.va || this.pt > 0 || v > 0.1 ? 0 : this.ez + dt;
    if (this.pt > 0) { tc = this.pc; tz = this.pz; } else if (this.va && this.pas < 0.3 && this.sta !== undefined) tc = (this.sta ? 0.45 : -0.45) * (1 - this.pas / 0.3); else if (this.ez > 3) { const q = Math.sin((this.ez - 3) * 0.42 + (this.t0 || 0)); tc = 0.55 * Math.sign(q) * sst(0.15, 0.5, Math.abs(q)) * sst(3, 4.5, this.ez); }   // chi aspetta riposa ora su una gamba ora sull'altra
    const o = this.pt > 0 ? 15 : this.ez > 3 ? 3.2 : 9; this.cv = (this.cv + o * o * (tc - this.cr) * dt) / (1 + 1.8 * o * dt + o * o * dt * dt); this.cr += this.cv * dt; const cr = this.cr * MOTO.carico;
    if (P[0].on || P[1].on) { const a = loc(P[0]), b = loc(P[1]), k = P[0].on && P[1].on ? 0.5 + 0.5 * cr : P[1].on ? 0.85 : 0.15, q = P[0].on && P[1].on ? 1 : 0.95; mx = (a[0] * (1 - k) + b[0] * k) * q; mz = ((a[2 - 1] * (1 - k) + b[1] * k) - F.z) * q; }
    const f = 1 - sst(0.5, 1.7, v); mx = clamp(mx * f + cr * 0.06 * mm, -0.2, 0.2); mz = clamp(mz * f + tz * MOTO.carico, -0.2, 0.2); const w2 = 13 + 9 * Math.min(1, Math.abs(w.va || 0) / 3); for (const [p, u, t] of [['bx', 'ux', mx], ['bz', 'uz', mz]]) { this[u] = (this[u] + w2 * w2 * (t - this[p]) * dt) / (1 + 1.9 * w2 * dt + w2 * w2 * dt * dt); this[p] += this[u] * dt; }
    M.H[0] += this.bx / g; M.H[2] += this.bz / g; M.H[1] -= 0.006 / g * f + Math.abs(this.bz) * 0.05; const r = clamp(cr, -1, 1) * (1 - 0.6 * mm); if (Math.abs(r) > 0.004) { this.gira(M, 'hips', 0, 0, 1, r * 0.075); this.gira(M, 'sp1', 0, 0, 1, -r * 0.055); this.gira(M, 'sp3', 0, 0, 1, -r * 0.03); this.gira(M, 'hips', 0, 1, 0, -r * 0.05); this.gira(M, 'sp2', 0, 1, 0, r * 0.05); }
    this.sc = r;
  }
  // nella rotolata (mossa «roll») mani, testa e schiena stanno sopra il terreno
  sopra() {
    const b = this.b, A = b.A, D = b.D_(), { qrot, qmul } = this.K.ossa(b), Q = this.sQ || (this.sQ = D.map(() => [0, 0, 0, 1])), P = this.sP || (this.sP = D.map(() => [0, 0, 0])); let lo = 9;
    for (let i = 0; i < D.length; i++) { const o = D[i], p = o.p; if (p < 0) { P[i] = [A.H[0] * b.legL, b.hipY + A.H[1] * b.legL, A.H[2] * b.legL]; Q[i] = A.Q[i].slice(); } else { const v = qrot(Q[p], o.o); P[i] = [P[p][0] + v[0], P[p][1] + v[1], P[p][2] + v[2]]; qmul(Q[i], Q[p], A.Q[i]); } const r = /^(hips|sp|head)/.test(o.n) ? 0.1 : /^(thigh|neck|uarm|clav)/.test(o.n) ? 0.065 : /^(shin|foot|fore)/.test(o.n) ? 0.05 : 0.02; lo = Math.min(lo, P[i][1] - r); }
    if (lo < 0) A.H[1] -= lo / b.legL;
  }
  // il corpo si inclina verso dove accelera davvero: petto avanti partendo, indietro frenando, dentro la curva
  piega(w, dt, on) {
    if (w.capriola >= 0 && SALTO.nuovo && w.sl && !w.vecchio) { this.sopra(); this.az2 = null; this.ay = this.av = this.acc = 0; this.na = w.att; }
    if (!(this.kv > 0)) return super.piega(w, dt, on); const n = sst(0, 1, this.kv), k = on ? lerp(0.0145, lerp(0.034, 0.022, sst(1.6, 4, Math.hypot(w.vx, w.vz))) * MOTO.busto, n) : 0, m = 0.26, a = Math.hypot(this.ax, this.az), q = a > 1e-3 ? Math.min(a * k, m) / a : 0, tx = this.ax * q, tz = this.az * q, o = 11;
    this.wx = (this.wx + o * o * (tx - this.lx) * dt) / (1 + 2 * o * dt + o * o * dt * dt); this.wz = (this.wz + o * o * (tz - this.lz) * dt) / (1 + 2 * o * dt + o * o * dt * dt); this.lx += this.wx * dt; this.lz += this.wz * dt; const s = Math.sin(w.a || 0), c = Math.cos(w.a || 0); this.th = this.lx * s + this.lz * c; this.tr = -(this.lx * c - this.lz * s);
  }

  // ---------------------------------------------------------------- piedi
  // dove dovrà posarsi il piede j fra T secondi: sotto al corpo a metà dell'appoggio che verrà, un po' più avanti se si frena, più indietro se si spinge
  meta(w, p, j, T) {
    const vT = Math.hypot(this.fra(T + 0.034, 'x') - this.fra(T, 'x'), this.fra(T + 0.034, 'z') - this.fra(T, 'z')) / 0.034, h = Math.min(0.34, this.tA * 0.5 / Math.max(0.5, this.rit), 0.38 / Math.max(0.5, vT)), t = Math.min(T + h, SN / 30 - 0.04), x = this.fra(t, 'x'), z = this.fra(t, 'z'), a = this.fra(Math.min(t, T + h * 0.7), 'a'), dv = [(this.fra(t + 0.034, 'x') - x) / 0.034, (this.fra(t + 0.034, 'z') - z) / 0.034], n = Math.max(0.1, t), F = MOTO.D.fermo, v1 = Math.hypot(dv[0], dv[1]), k = sst(0.1, 1.1, v1), G = this.gir, lx = (j ? 1 : -1) * lerp(F.x, this.xA, k), lz = lerp(F.z, this.bA, k), s = Math.sin(a), c = Math.cos(a);
    // la spinta che quell'appoggio dovrà dare: il piede si mette dalla parte opposta. Frenando finisce più avanti, in curva più in fuori
    const t2 = Math.min(T + 2 * h, SN / 30 - 0.04), dn = Math.max(0.12, t2 - T), V = (q, i) => (this.fra(q + 0.034, i) - this.fra(q, i)) / 0.034, X0 = V(T, 'x'), Z0 = V(T, 'z'), v0 = Math.hypot(X0, Z0); let ax = clamp((dv[0] - w.vx) / n, -8, 8) * 0.011 * k, az = clamp((dv[1] - w.vz) / n, -8, 8) * 0.011 * k;
    if (w.mI.L > 0.08 && v0 > 0.4) { const fx = X0 / v0, fz = Z0 / v0, bx = (V(t2, 'x') - X0) / dn, bz = (V(t2, 'z') - Z0) / dn, al = bx * fx + bz * fz, at = bx * fz - bz * fx, g = lerp(0.062, 0.036, sst(2, 4.5, v0)), l1 = al < 0 ? al * g : al * 0.011 * k, l2 = clamp(at * g, -0.26, 0.26), q = Math.max(l1, -0.3); ax = fx * q + fz * l2; az = fz * q - fx * l2; }
    p.mx = x + lx * c + lz * s - ax; p.mz = z - lx * s + lz * c - az; p.mr = a - this.fra(T, 'a');
    if (G && G.st === 1 && j !== G.j) { const F = this.P[G.j], y = G.a + G.s * 1.75; let m = -9; for (let i = 0; i <= SN; i += 2) m = Math.max(m, (this.S.x[i] - F.x) * G.x + (this.S.z[i] - F.z) * G.z);   // m: fin dove arriva il corpo, oltre il piede che frena
      // se ci si volta dalla parte del piede davanti, l'altro gli gira attorno all'esterno
      const q = clamp(m - 0.24, -0.42, 0.3); if (G.s === (G.j ? -1 : 1)) { p.mx = F.x + G.x * q; p.mz = F.z + G.z * q; }
      else { const b = (j ? 1 : -1) * 0.2; p.mx = F.x + G.x * 0.06 + G.z * b; p.mz = F.z + G.z * 0.06 - G.x * b; } p.mr = clamp(wrap(y - this.fra(T, 'a')), -0.8, 0.8); }
    if (this.gd && this.pe < -0.08) for (let i = 0; i < 5; i++) { const e = this.gd(p.mx - s * 0.2, p.mz - c * 0.2) - this.gd(p.mx, p.mz); if (!(e > 0.05 && e < 0.45)) break; p.mx += s * 0.05; p.mz += c * 0.05; }   // scendendo le scale il tallone non finisce dentro il gradino
    const X = this.fra(T, 'x'), Z = this.fra(T, 'z'), dx = p.mx - X, dz = p.mz - Z, d = Math.hypot(dx, dz), l = lerp(0.6, 0.5, sst(0.5, 3, v0 - Math.hypot(V(t2, 'x'), V(t2, 'z')))); if (d > l) { p.mx = X + dx / d * l; p.mz = Z + dz / d * l; }
  }
  stacca(p, yw, g) { p.on = 0; p.fx = p.x; p.fz = p.z; p.fr = clamp(wrap(p.r - yw), -1.1, 1.1); p.gl = g; p.g0 = g; p.tx = NaN; p.s = 0; p.k = 0; p.ho = NaN; p.qx = p.qz = 0; }
  slancio(p) { p.qx = p.qx1 || 0; p.qz = p.qz1 || 0; p.qt = 0; p.ho = NaN; }   // un piede già in aria cambia meta senza fermarsi
  piedi(w, dt, H, gd, legs, on, til) {
    if (!(this.kv > 0.5) || !on || this.aria || !this.M) { for (const p of this.P) p.mio = 0; return super.piedi(w, dt, H, gd, legs, on, til); }
    const { BI, WQ, WP, O, rest, ik2, qrot, qmul, L1, L2 } = this.O, P = this.P, s = Math.sin(w.a || 0), c = Math.cos(w.a || 0), libero = this.b.fl > 0 && this.b.fade > 0.3 || legs < 0.5, LM = (L1 + L2) * 0.993, Vv = this.v2, F0 = this.f0, B0 = this.b0, Q0 = this.q0, va = w.va || 0, v = Math.hypot(w.vx, w.vz), F = MOTO.D.fermo, C = MOTO.D.C, W = this.ci;
    // i gradini: la quota del corpo salta, il bacino no
    if (this.yl === this.yl) { const d = w.y - this.yl; if (Math.abs(d) > 0.045 && Math.abs(d) < 0.7) this.hd -= d - Math.sign(d) * 0.045; } this.yl = w.y;
    const ti = [-til[0], -til[1], -til[2], til[3]]; for (let j = 0; j < 2; j++) { const f = BI[j ? 'footL' : 'footR']; F0[j] = qrot(ti, WP[f]); B0[j] = qrot(ti, WP[BI[j ? 'toeL' : 'toeR']]); qmul(Q0[j], ti, WQ[f]); }
    this.gd = gd; const mx = v > 0.3 ? w.vx / v : 0, mz = v > 0.3 ? w.vz / v : 0;
    if (gd && v > 0.3) { if ((this.pn ^= 1)) { const a = gd(w.x + mx * 0.6, w.z + mz * 0.6) - w.y, d = gd(w.x - mx * 0.6, w.z - mz * 0.6) - w.y, q = clamp(((Math.abs(a) < 0.62 ? a : 0) - (Math.abs(d) < 0.62 ? d : 0)) / 1.2, -1, 1); if (q === q) this.pe += (q - this.pe) * Math.min(1, dt * 16); } } else this.pe *= Math.exp(-6 * dt);
    this.quieto = v < 0.15 && Math.abs(va) < 0.3 ? this.quieto + dt : 0; const R = rest(), to = this.tA;
    for (let j = 0; j < 2; j++) {
      const p = P[j], o = P[1 - j], b = B0[j], q = Q0[j], B = Vv[j], yw = (w.a || 0) + Math.atan2(-2 * (q[0] * q[2] - q[3] * q[1]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])), piu = j ? 1 : -1, X = w.x + b[0] * c + b[2] * s, Z = w.z - b[0] * s + b[2] * c; let alza = 0, tallone = 0;
      if (!p.mio || p.dx !== p.dx) { p.mio = 1; const dx = p.dx === p.dx && Math.hypot(p.dx - w.x, p.dz - w.z) < 0.9; if (!p.on || !dx) { p.x = dx ? p.dx : X; p.z = dx ? p.dz : Z; p.r = dx ? p.dr : yw; if (!this.va && b[1] < R[BI[j ? 'toeL' : 'toeR']][1] + (this.az2 ? 0.24 : 0.07)) { p.on = 1; p.s = -1; p.d = 0; p.gl = undefined; p.h = Math.max(0, b[1] - R[BI[j ? 'toeL' : 'toeR']][1]); } else if (this.va || !dx) p.on = dx ? 0 : 1; if (!p.on) { this.stacca(p, yw, clamp(fraz(this.f - PH[j]), to, 0.9)); if (!this.va) p.d = 0.22; } } }   // si prende il posto di js/andatura.js: il piede resta dov'è
      if (libero) { p.on = 1; p.s = -1; p.x = X; p.z = Z; p.r = yw; }
      else if (this.va) {   // in cammino: il ritmo dice chi sta a terra
        const g = fraz(this.f - PH[j]); if (p.on) { if (g >= to && g < 0.97 && !(p.nuovo > 0)) this.stacca(p, yw, g); }
        else if (p.gl === undefined) { p.fx = p.dx; p.fz = p.dz; p.fr = clamp(wrap(p.dr - yw), -1.1, 1.1); p.gl = Math.min(g, 0.94); p.g0 = g; p.tx = NaN; this.slancio(p); }   // stava già facendo un passetto: lo continua
        if (!p.on) { const n = g < p.gl - 0.02 || g < p.g0 - 0.5 ? 1 : clamp((g - p.gl) / (1 - p.gl), 0, 1), T = (1 - n) * (1 - p.gl) / Math.max(0.5, this.rit); p.g0 = g; this.meta(w, p, j, T); this.vola(w, p, o, n, dt, yw, piu, c, s, W, C); alza = Math.sin(PI * Math.min(1, n)) * (0.05 * (1 - this.mm) + 0.012); if (n >= 1) { p.on = 1; p.s = -1; p.gl = undefined; p.x = p.tx; p.z = p.tz; p.r = yw + p.tr; p.nuovo = 0.08; } else p.s = n; }
      } else {   // da fermi: un passo solo quando serve, uno alla volta
        const at = w.a + clamp(va * 0.16, -0.5, 0.5), sa = Math.sin(at), ca = Math.cos(at), fx = w.x + w.vx * 0.12, fz = w.z + w.vz * 0.12, tx = fx + piu * F.x * ca + F.z * sa, tz = fz - piu * F.x * sa + F.z * ca;
        if (p.on && o.on && !libero && this.ay > -0.2) { const e = Math.hypot(p.x - tx, p.z - tz), er = Math.abs(wrap(p.r - yw + w.a - at)), voglia = e * 3 + er, O2 = o.voglia || 0; p.voglia = voglia; if ((e > 0.2 || er > 0.6 || this.quieto > 0.25 && (e > 0.13 || er > 0.4)) && (voglia >= O2 || j)) { this.stacca(p, yw, undefined); p.d = clamp(0.27 + 0.18 * e, 0.27, 0.36); } }
        if (!p.on) { if (p.gl !== undefined || !p.d) { p.fx = p.dx; p.fz = p.dz; p.fr = clamp(wrap(p.dr - yw), -1.1, 1.1); p.d = Math.max(0.14, 0.3 * (1 - Math.max(0, p.s))); p.gl = undefined; p.s = 0; p.tx = NaN; p.v0 = 1; this.slancio(p); } p.s += dt / p.d; const n = Math.min(1, p.s); p.mx = tx; p.mz = tz; p.mr = at - w.a; this.vola(w, p, o, n, dt, yw, piu, c, s, null, C); alza = Math.sin(PI * (p.v0 ? 0.5 + n / 2 : n)) * (0.045 + 0.05 * Math.min(0.5, Math.hypot(p.tx - p.fx, p.tz - p.fz))); tallone = 0.5 * Math.sin(PI * Math.min(1, n * 1.6)) * (p.v0 ? 0 : 1); if (n >= 1) { p.on = 1; p.s = -1; p.x = p.tx; p.z = p.tz; p.r = yw + p.tr; p.d = 0; p.v0 = 0; } }
        if (p.on) tallone = 0.34 * clamp(-piu * this.sc, 0, 1);   // la gamba scarica
      }
      p.nuovo = Math.max(0, (p.nuovo || 0) - dt);
      // piantato: la punta non si muove; se il corpo gira troppo il piede ci ruota sopra, col tallone che si alza
      if (p.on) { p.wx = p.x; p.wz = p.z; const d = wrap(p.r - yw), m = 0.62; if (Math.abs(d) > m) { p.r = yw + Math.sign(d) * m; p.k = 1; } else p.k = Math.max(0, (p.k || 0) - dt * 5); tallone = Math.max(tallone, 0.22 * p.k); p.wr = p.r; }
      if (dt > 0) { p.qx1 = p.on ? 0 : clamp((p.wx - p.dx) / dt, -9, 9) || 0; p.qz1 = p.on ? 0 : clamp((p.wz - p.dz) / dt, -9, 9) || 0; }
      p.or = wrap(p.wr - yw); const bx = (p.dx = p.wx), bz = (p.dz = p.wz); p.dr = p.wr; let g = 0;
      if (gd) { g = gd(bx, bz) - w.y; g = g > -0.62 ? clamp(g, -0.42, 0.42) : 0; if (this.va && !p.on && this.pe > 0.1) { const q2 = clamp(gd(bx + mx * 0.26, bz + mz * 0.26) - w.y, -0.42, 0.42); if (q2 > g) g = q2; } } g += w.y || 0; p.g = p.g === p.g ? p.g + (g - p.g) * Math.min(1, dt * (p.on ? 26 : g > p.g ? 20 : 13)) : g; p.g = clamp(p.g, (w.y || 0) - 0.45, (w.y || 0) + 0.45);
      const dx = bx - w.x, dz = bz - w.z, r0 = R[BI[j ? 'toeL' : 'toeR']][1]; B[0] = dx * c - dz * s; B[2] = dx * s + dz * c; if (p.on) p.h = (p.h || 0) * Math.exp(-dt * 22); else { const h = Math.max(0, b[1] - r0) * (p.gl === undefined ? 0.3 : 1) + alza; if (p.ho !== p.ho) { p.ho = h - (p.h || 0); p.ht = 0; } p.ht += dt * 42; p.h = Math.max(0, h - p.ho * (1 + p.ht) * Math.exp(-p.ht)); }   // si alza da dov'è, senza salti
      B[1] = r0 + p.h; p.e0 = Math.max(p.e * Math.exp(-dt * (p.on ? 15 : 9)), tallone); if (p.e0 < 0.003) p.e0 = 0; p.em = p.on ? p.e + dt * 9 : 0;
    }
    this.salda = 0;
    // il bacino scende quanto serve: al piede più basso, e perché le gambe arrivino ai piedi piantati
    const y0 = (P[0].g - (w.y || 0)) * legs, y1 = (P[1].g - (w.y || 0)) * legs, dz = Vv[1][2] - Vv[0][2], giu = P[0].on || P[1].on ? Math.min(P[0].on ? y0 : lerp(y0, Math.max(y0, y1 - 0.04), sst(-0.12, 0.15, dz)), P[1].on ? y1 : lerp(y1, Math.max(y1, y0 - 0.04), sst(-0.12, 0.15, -dz))) : (y0 + y1) / 2; this.hd += (giu - this.hd) * Math.min(1, dt * 13); let nd = 0; const base = (this.hd + this.iy) * legs;
    for (let j = 0; j < 2; j++) { const p = P[j]; if (!p.on) continue; this.caviglia(j, y0, y1, legs); const T = Vv[2 + j], a = WP[BI[j ? 'thighL' : 'thighR']], dx = T[0] - a[0], dz = T[2] - a[2], r2 = LM * LM - dx * dx - dz * dz; nd = Math.max(nd, a[1] + base - T[1] - Math.sqrt(Math.max(0.36, r2))); }
    nd = clamp(nd, 0, 0.2); this.drop += (nd - this.drop) * Math.min(1, dt * (nd > this.drop ? 50 : 9)); const hy = this.hs = base - this.drop * legs; H[1] += hy; for (let i = 0; i < WP.length; i++) if (WP[i] !== H) WP[i][1] += hy;
    for (let j = 0; j < 2; j++) {
      const p = P[j]; this.caviglia(j, y0, y1, legs); const T = Vv[2 + j], n = j ? 'L' : 'R', ia = BI['thigh' + n], ik = BI['shin' + n], fi = BI['foot' + n], ti = BI['toe' + n], x = qrot(WQ[ia], [1, 0, 0]), h = p.or * 0.5 + (j ? 0.6 : -0.6) * sst(0.25, 0.9, this.acc || 0), sh = Math.sin(h), ch = Math.cos(h), hx = [x[0] * ch + x[2] * sh, x[1], x[2] * ch - x[0] * sh];
      const ti0 = [-til[0], -til[1], -til[2], til[3]], r = ik2(WP[ia], T, L1, L2, hx, 1), qa = this.q1, qb = this.q2; qa[0] = 0; qa[1] = Math.sin(p.or / 2); qa[2] = 0; qa[3] = Math.cos(p.or / 2); if (p.e) { qb[0] = Math.sin(p.e / 2); qb[1] = qb[2] = 0; qb[3] = Math.cos(p.e / 2); }
      const fq = qmul([0, 0, 0, 1], qa, Q0[j]), tq = qmul([0, 0, 0, 1], qa, qmul([0, 0, 0, 1], ti0, WQ[ti])); if (p.e) { const c0 = fq.slice(); qmul(fq, c0, qb); }
      WQ[ia] = r[0]; WQ[ik] = r[1]; const pos = (i, a, q) => { const u = qrot(q, O[i]), w1 = WP[i], w0 = WP[a]; w1[0] = w0[0] + u[0]; w1[1] = w0[1] + u[1]; w1[2] = w0[2] + u[2]; }; pos(ik, ia, r[0]); pos(fi, ik, r[1]); WQ[fi] = fq; WQ[ti] = tq; pos(ti, fi, fq); p.sx = WP[fi][0]; p.sy = WP[fi][1]; p.sz = WP[fi][2];
      // la gamba non ci arriva più: il piede si stacca e fa un passo, non si trascina
      if (p.on && dt > 0) { const b = WP[ti], X = w.x + b[0] * c + b[2] * s, Z = w.z - b[0] * s + b[2] * c; if (Math.hypot(X - p.x, Z - p.z) > 0.006) { p.x = p.dx = X; p.z = p.dz = Z; this.stacca(p, wrap(p.r - p.or), this.va ? Math.min(0.9, fraz(this.f - PH[j])) : undefined); if (!this.va) p.d = 0.24; this.persi = (this.persi || 0) + 1; } }
    }
    if (this.ma > 0.01) this.mani(til); this.gw = [w.x, w.y || 0, w.z, w.a || 0];
  }
  // lo stacco: chi spinge resta col piede a terra finché la gamba è tesa; l'altra gamba passa alla posa di volo da dov'era, senza salti
  stacco(w, H, dt) {
    if (!(SALTO.nuovo && w.sl && !w.vecchio && this.gw && this.salto)) return super.stacco(w, H, dt); const { BI, WQ, WP, O, ik2, qrot, qmul, L1, L2 } = this.O, nuovo = this.at <= dt + 1e-6; this.drop *= Math.exp(-14 * dt); this.hd *= Math.exp(-14 * dt); const hy = this.hd - this.drop; H[1] += hy; for (let i = 0; i < WP.length; i++) if (WP[i] !== H) WP[i][1] += hy;
    const s = Math.sin(w.a || 0), c = Math.cos(w.a || 0), LM = (L1 + L2) * 0.993;
    for (let j = 0; j < 2; j++) {
      const p = this.P[j], n = j ? 'L' : 'R', ia = BI['thigh' + n], ik = BI['shin' + n], fi = BI['foot' + n], f = WP[fi], a = WP[ia]; if (nuovo) { const g = this.gw, S = Math.sin(g[3]), C = Math.cos(g[3]); p.sp = p.on || this.kc < 0.5; p.wx0 = g[0] + p.sx * C + p.sz * S; p.wz0 = g[2] - p.sx * S + p.sz * C; p.wy0 = g[1] + p.sy; p.le = p.e; p.lx = p.sx - f[0]; p.ly = p.sy - f[1]; p.lz = p.sz - f[2]; p.ok = Math.abs(p.lx) + Math.abs(p.ly) + Math.abs(p.lz) < 1.6; }
      p.on = 0; p.s = -1; p.g = p.dx = NaN; p.mio = 0; const e = Math.exp(-14 * dt); p.ox *= e; p.oz *= e; p.or *= e; const u = 1 - sst(0, p.sp ? 0.17 : 0.2, this.at); if (!p.ok || u <= 0) { p.e = p.e0 = 0; continue; }
      let T = [f[0] + p.lx * u, f[1] + p.ly * u, f[2] + p.lz * u]; if (p.sp) { const k = 1 - sst(0.03, 0.11, this.at), dx = p.wx0 - w.x, dz = p.wz0 - w.z, t = [dx * c - dz * s, p.wy0 - w.y, dx * s + dz * c], d = [t[0] - a[0], t[1] - a[1], t[2] - a[2]], l = Math.hypot(...d), q = l > LM ? LM / l : 1; T = T.map((v, i) => lerp(v, a[i] + d[i] * q, k)); p.le = Math.min(0.9, p.le + dt * 7 * k); }
      const r = ik2(a, T, L1, L2, qrot(WQ[ia], [1, 0, 0]), 1); p.e = p.e0 = 0; if (p.le * u > 0.01) { const b = this.q2; b[0] = Math.sin(p.le * u / 2); b[1] = b[2] = 0; b[3] = Math.cos(p.le * u / 2); qmul(WQ[fi], WQ[fi].slice(), b); }
      WQ[ia] = r[0]; WQ[ik] = r[1]; const pos = (i, q, o) => { const v = qrot(q, O[i]); WP[i][0] = WP[o][0] + v[0]; WP[i][1] = WP[o][1] + v[1]; WP[i][2] = WP[o][2] + v[2]; }; pos(ik, r[0], ia); pos(fi, r[1], ik); pos(BI['toe' + n], WQ[fi], fi);
    }
  }
  // dove va la caviglia (come in js/andatura.js): il tallone si alza se la gamba non basta, ma mai di scatto
  caviglia(j, y0, y1, legs) {
    const { BI, WP, rest, L1, L2 } = this.O, p = this.P[j]; if (!p.mio) return super.caviglia(j, y0, y1, legs); const n = j ? 'L' : 'R', f = this.f0[j], b = this.b0[j], B = this.v2[j], T = this.v2[2 + j], c = Math.cos(p.or), s = Math.sin(p.or), a = WP[BI['thigh' + n]], g = j ? y1 : y0, R = rest(), LM = (L1 + L2) * 0.993, y = B[1] + g, dx = f[0] - b[0], dz = f[2] - b[2], dy = f[1] - b[1], rx = dx * c + dz * s, rz = dz * c - dx * s, l = Math.hypot(rx, rz) || 1, m = Math.max(p.e0, Math.min(0.8, p.em || 0));
    let e = Math.min(p.e0, m); for (let k = 0; k < 24; k++) { const ce = Math.cos(e), se = Math.sin(e), h = l * ce - dy * se, u = dy * ce + l * se; T[0] = B[0] + rx / l * h; T[2] = B[2] + rz / l * h; T[1] = y + u; const X = T[0] - a[0], Y = T[1] - a[1], Z = T[2] - a[2]; if (!p.on || e >= m || X * X + Y * Y + Z * Z < LM * LM) break; e = Math.min(m, e + 0.04); }
    p.e = e; T[1] = Math.max(T[1], g + R[BI['foot' + n]][1] - 0.012);
  }
  // il piede in volo: dallo stacco alla meta, senza passare attraverso l'altra gamba
  vola(w, p, o, n, dt, yw, piu, c, s, W, C) {
    if (p.tx !== p.tx) { p.tx = p.mx; p.tz = p.mz; p.tr = p.mr; } else { const k = 1 - Math.exp(-dt * lerp(26, 7, sst(0.55, 1, n))); p.tx += (p.mx - p.tx) * k; p.tz += (p.mz - p.tz) * k; p.tr += clamp((p.mr - p.tr) * k, -8 * dt, 8 * dt); }
    let u = n * n * n * (n * (6 * n - 15) + 10); if (W) { const x = Math.min(31.999, n * 32), a = Math.floor(x), e = x - a; let y = 0; for (let i = 0; i < 3; i++) if (W[i]) y += W[i] * (C[i].u[a] * (1 - e) + C[i].u[a + 1] * e); u = lerp(u, y, clamp(this.mm * 1.4 - 0.4, 0, 1)); }
    let x = lerp(p.fx, p.tx, u), z = lerp(p.fz, p.tz, u); const ax = x - o.dx, az = z - o.dz, lx = (ax * c - az * s) * piu, lz = ax * s + az * c, m = 0.12 * (1 - (lz / 0.3) ** 2) * Math.sin(PI * n) - lx * Math.min(1, Math.sin(PI * n) * 4); if (Math.abs(lz) < 0.3 && lx > -0.12 && m > 0) { const q = Math.min(m, 0.12) * piu; x += q * c; z -= q * s; }
    if (p.qx || p.qz) { p.qt += dt; const k = p.qt * (1 - n) ** 3 * Math.exp(-p.qt * 6); x += p.qx * k; z += p.qz * k; }
    const rx = x - w.x, rz = z - w.z, d = Math.hypot(rx, rz), l = 0.6 + 0.035 * Math.hypot(w.vx, w.vz); if (d > l) { const q = (l + 0.12 * (1 - Math.exp((l - d) / 0.12))) / d; x = w.x + rx * q; z = w.z + rz * q; }   // non resta mai più indietro di quanto la gamba arrivi
    p.wx = x; p.wz = z; p.wr = yw + lerp(p.fr, p.tr, sst(0, 0.92, n));
  }
}
