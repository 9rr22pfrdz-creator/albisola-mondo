// Movimento con inerzia e registrazioni di persone vere (palestra; istruzioni in PALESTRA.md). Prende il posto di js/andatura.js con le
// stesse uscite (spingi, gira, stima, CARICA, Andatura): js/foot.js e js/persona.js non si accorgono di niente. Due parti:
// - la fisica: chi parte sposta prima il peso, poi fa il passo, poi accelera; frena in modo uniforme; chi inverte la marcia rallenta,
//   si gira e riparte piano; in curva stretta si perde velocità. I numeri sono in MOTO, da regolare con i cursori della palestra;
// - il corpo: ogni decimo di secondo si cerca, fra tutti i fotogrammi di data/mosse_vere.bin (tools/mosse_vere.py) e i loro specchi,
//   quello che continua meglio la posa di adesso e va dove la fisica porterà il corpo nei prossimi sette decimi. Il passaggio da un
//   pezzo all'altro si scioglie con l'inerzia di ogni osso; i piedi che appoggiano restano inchiodati (piedi, da js/andatura.js).
// Armi puntate, guardia, colpi, nuoto, aria e atterraggi restano quelli di js/andatura.js. Con MOTO.nuovo = false torna tutto com'era.
import * as V from './andatura.js?v=base';
import { PERSONA } from './persona.js?v=gt93';
import { scomprimi } from './comprimi.js?v=gt93';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, PI = Math.PI, PI2 = PI * 2, wrap = (a) => a - PI2 * Math.round(a / PI2), lerp = (a, b, t) => a + (b - a) * t;
export const CARICA = V.CARICA, stima = V.stima;
// peso: secondi di solo spostamento del peso prima del passo; spinta, frena, curva: m/s²; giro: prontezza con cui si volta il corpo;
// ondeggio: metri di cui il bacino si sposta sulla gamba; morbido: secondi in cui si scioglie il passaggio fra due pezzi
export const MOTO = { nuovo: true, peso: 0.14, spinta: 6.5, frena: 7.5, curva: 13, giro: 9, ondeggio: 0.09, morbido: 0.11, D: null };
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
  const spinta = M.spinta * lerp(0.42, 1, w.ram) * clamp(0.3 + (I.v - v) / 1.2, 0.3, 1);
  if (v < 0.55) {   // quasi fermi: si riparte dalla parte voluta, piano finché il corpo non è girato
    w.inv = 0; const da = Math.abs(wrap(Math.atan2(ux, uz) - w.a)), a = spinta * lerp(1, 0.22, sst(0.7, 2.2, da)) * dt, dx = ux * I.v - w.vx, dz = uz * I.v - w.vz, d = Math.hypot(dx, dz), k = d > a ? a / d : 1; w.vx += dx * k; w.vz += dz * k; return;
  }
  let fx = w.vx / v, fz = w.vz / v; const da = wrap(Math.atan2(ux, uz) - Math.atan2(fx, fz)), q = Math.abs(da);
  if (w.inv ? q > 1.2 : q > 2.15 && v > 1.4) {   // inversione: prima si finisce di frenare dritti
    if (!w.inv) { w.inv = v; } w.ram = 0; const a = Math.max(M.frena * 1.1, bordo ? bordo(w, v, fx, fz) : 0) * dt, k = Math.max(0, v - a) / v; w.vx *= k; w.vz *= k; return;
  }
  w.inv = 0; const g = Math.sign(da) * Math.min(q, M.curva / Math.max(v, 1.3) * dt), s = Math.sin(g), c = Math.cos(g), nx = fx * c + fz * s, nz = fz * c - fx * s;
  const vt = I.v * lerp(1, 0.3, sst(0.5, 1.9, q - Math.abs(g)));   // più la curva è stretta, più si rallenta per farla
  v = vt > v ? Math.min(vt, v + spinta * dt) : Math.max(vt, v - M.frena * dt); w.vx = nx * v; w.vz = nz * v;
}
// chi frena non scivola oltre un ciglio: la frenata che basta a fermarsi prima (come in js/andatura.js)
function bordo(w, v, fx, fz) {
  const D = v * v / (2 * MOTO.frena) + 0.35; for (let d = 0.35; d < D + 0.3; d += 0.35) if (w.surf(w.x + fx * d, w.z + fz * d) < w.y - 0.85) return Math.min(90, v * v / (2 * Math.max(0.05, d - 0.5)));
  return 0;
}
export function gira(w, dt, L, mx, mz) {
  if (vecchio(w, null)) return V.gira(w, dt, L, mx, mz);
  volta(w, dt, w.mI);
}
function volta(w, dt, I) {
  const v = Math.hypot(w.vx, w.vz), o = MOTO.giro;
  if (!(I.L > 0.08) || (w.tP || 0) < MOTO.peso) { w.va *= Math.exp(-9 * dt); w.a += w.va * dt; return; }
  const k = sst(0.6, 2.2, v), t = Math.atan2(I.x * (1 - k) + (v > 0 ? w.vx / v : 0) * k, I.z * (1 - k) + (v > 0 ? w.vz / v : 0) * k); let da = wrap((w.inv ? Math.atan2(I.x, I.z) : t) - w.a), r = 1;
  if (w.inv) r = sst(0.75, 0.2, v / w.inv) * 0.9 + 0.02; if (Math.abs(da) > 2.5 && w.va * da < 0) da -= Math.sign(da) * PI2;   // mentre frena guarda ancora avanti, poi si volta
  const O = o * Math.sqrt(r), m = 6.5; w.va = clamp((w.va + O * O * da * dt) / (1 + 2 * o * dt + O * O * dt * dt), -m, m); w.a += w.va * dt;
}

// ---------------------------------------------------------------- registrazioni
// Per ogni fotogramma 27 numeri: dove sarà la radice fra 7, 14 e 21 fotogrammi (6) e come sarà girata (6), piedi (6) e loro velocità (6),
// velocità del bacino (3). Gli stessi numeri si calcolano per il gioco e si prende il fotogramma più vicino.
const NF = 27, TT = [7, 14, 21], PESI = [1, 1, 1, 1, 1, 1, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1, 1, 1, 1, 1, 1.2, 0.6, 1.2];
let carico = null;
export function caricaMoto(url = 'data/mosse_vere.bin') {
  return carico || (carico = fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }).then(scomprimi).then((b) => new Promise((ok) => { const f = () => (PERSONA.ready ? ok(prepara(b)) : setTimeout(f, 60)); f(); })));
}
function prepara(b) {
  const nj = new DataView(b).getUint32(4, true), T = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, nj))), D = PERSONA.D, no = T.ossa.length, nb = D.bones.length; let o = 8 + nj; const N0 = T.tot;
  const R0 = new Float32Array(b, o, N0 * 3); o += N0 * 12; const Q0 = new Int16Array(b, o, N0 * no * 4); o += N0 * no * 8; const H0 = new Int16Array(b, o, N0 * 3); o += N0 * 6; const C0 = new Uint8Array(b, o, N0);
  const prese = T.prese.map((p) => ({ ...p })), mossa = D.clips.scatta, ns = Math.round(mossa.d * 60), extra = { n: 'ciclo_scatto', o: N0, m: ns + 1, l: 1 }; prese.push(extra);   // lo scatto non è fra le registrazioni: due falcate di quello di data/mosse.bin
  const N = N0 + ns + 1, Q = new Int16Array(N * no * 4), H = new Int16Array(N * 3), R = new Float32Array(N * 3), C = new Uint8Array(N); Q.set(Q0); H.set(H0); R.set(R0); C.set(C0);
  const ix = T.ossa.map((n) => D.bones.findIndex((x) => x.n === n)), dove = D.bones.map((x) => T.ossa.indexOf(x.n));
  for (let i = 0; i <= ns; i++) { const f = (i / ns * 2 % 1) * (mossa.n - 1), a = Math.min(mossa.n - 2, Math.floor(f)), e = f - a, n = N0 + i; for (let k = 0; k < no; k++) { const p = (a * nb + ix[k]) * 4, r = p + nb * 4, q = (n * no + k) * 4; let s = 0; for (let c = 0; c < 4; c++) s += mossa.q[p + c] * mossa.q[r + c]; s = s < 0 ? -1 : 1; const v = [0, 1, 2, 3].map((c) => mossa.q[p + c] * (1 - e) + s * mossa.q[r + c] * e), l = 32767 / Math.hypot(...v); for (let c = 0; c < 4; c++) Q[q + c] = v[c] * l; } for (let c = 0; c < 3; c++) H[n * 3 + c] = mossa.h[a * 3 + c] * (1 - e) + mossa.h[a * 3 + 3 + c] * e; const g = i / ns * 2 % 1, l = (g + 0.5) % 1; C[n] = (g < mossa.to ? 1 : 0) | (l < mossa.to ? 2 : 0); R[n * 3 + 1] = i / ns * 2 * mossa.D; }
  const sp = T.ossa.map((n) => T.ossa.indexOf(/[RL]$/.test(n) ? n.slice(0, -1) + (n.endsWith('R') ? 'L' : 'R') : n)), DB = { N, no, nb, Q, H, R, C, prese, dove, sp, di: new Int16Array(N) }; prese.forEach((p, i) => DB.di.fill(i, p.o, p.o + p.m));
  // velocità lungo il pezzo e secondi al prossimo appoggio di ogni piede
  DB.vel = new Float32Array(N); DB.tc = [new Float32Array(N), new Float32Array(N)];
  for (const p of prese) for (let i = 0; i < p.m; i++) {
    const n = p.o + i, a = p.l ? n : Math.max(p.o, n - 1), c = Math.min(p.o + p.m - 1, n + 1), b0 = p.l && c === n ? n - 1 : a, d = Math.max(1, c - b0); DB.vel[n] = Math.hypot(R[c * 3] - R[b0 * 3], R[c * 3 + 1] - R[b0 * 3 + 1]) / d * 30;
    for (let j = 0; j < 2; j++) { let t = 0; while (t < 30) { let m = i + t; if (m >= p.m) { if (!p.l) break; m = m % (p.m - 1); } if (C[p.o + m] >> j & 1) break; t++; } DB.tc[j][n] = t / 30; }
  }
  // piedi (caviglia) e bacino nello spazio della radice, per ogni fotogramma
  const KQ = (n, k) => { const q = (n * no + k) * 4; return [Q[q] / 32767, Q[q + 1] / 32767, Q[q + 2] / 32767, Q[q + 3] / 32767]; }, off = T.ossa.map((n, k) => D.bones[ix[k]].o), par = T.ossa.map((n, k) => { const p = D.bones[ix[k]].p; return p < 0 ? -1 : T.ossa.indexOf(D.bones[p].n); }), LG = -(off[T.ossa.indexOf('shinR')][1] + off[T.ossa.indexOf('footR')][1]);
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qv = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  const FP = [new Float32Array(N * 3), new Float32Array(N * 3)], BP = new Float32Array(N * 3);
  for (let n = 0; n < N; n++) { const h = [0, 1, 2].map((c) => H[n * 3 + c] / 8191 * LG); BP.set(h, n * 3); const hq = KQ(n, 0); for (let j = 0; j < 2; j++) { const s = j ? 'L' : 'R'; let q = hq, p = h; for (const k of ['thigh', 'shin', 'foot']) { const i = T.ossa.indexOf(k + s), d = qv(q, off[i]); p = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; q = qm(q, KQ(n, i)); } FP[j].set(p, n * 3); } }
  // traiettoria e caratteristiche, dritte e allo specchio
  const F = DB.F = new Float32Array(2 * N * NF), rad = (p, i) => {   // radice al fotogramma i della presa p, anche oltre la fine
    if (p.l) { const m = p.m - 1, g = Math.floor(i / m), n = p.o + i - g * m, e = p.o + m; return [R[n * 3], R[n * 3 + 1] + g * R[e * 3 + 1], 0]; }
    if (i < p.m) { const n = p.o + i; return [R[n * 3], R[n * 3 + 1], R[n * 3 + 2]]; } const e = p.o + p.m - 1, k = i - p.m + 1, q = e - 3; return [R[e * 3] + (R[e * 3] - R[q * 3]) / 3 * k, R[e * 3 + 1] + (R[e * 3 + 1] - R[q * 3 + 1]) / 3 * k, R[e * 3 + 2]];
  };
  for (const p of prese) for (let i = 0; i < p.m; i++) {
    const n = p.o + i, f = n * NF, r = rad(p, i), s = Math.sin(r[2]), c = Math.cos(r[2]), loc = (x, z) => [x * c - z * s, x * s + z * c];
    TT.forEach((t, k) => { const u = rad(p, i + t), d = loc(u[0] - r[0], u[1] - r[1]); F[f + k * 2] = d[0]; F[f + k * 2 + 1] = d[1]; F[f + 6 + k * 2] = Math.sin(u[2] - r[2]); F[f + 7 + k * 2] = Math.cos(u[2] - r[2]); });
    const a = p.l ? (i ? n - 1 : p.o + p.m - 2) : Math.max(p.o, n - 1), b1 = p.l && i === p.m - 1 ? p.o + 1 : Math.min(p.o + p.m - 1, n + 1), dt = (p.l ? 2 : Math.max(1, b1 - a)) / 30, r0 = rad(p, i - (p.l || i ? 1 : 0)), r1 = rad(p, i + 1), vr = loc((r1[0] - r0[0]) * 15, (r1[1] - r0[1]) * 15);
    for (let j = 0; j < 2; j++) for (let e = 0; e < 3; e++) { F[f + 12 + j * 3 + e] = FP[j][n * 3 + e]; F[f + 18 + j * 3 + e] = (FP[j][b1 * 3 + e] - FP[j][a * 3 + e]) / dt + (e === 0 ? vr[0] : e === 2 ? vr[1] : 0); }
    for (let e = 0; e < 3; e++) F[f + 24 + e] = (BP[b1 * 3 + e] - BP[a * 3 + e]) / dt + (e === 0 ? vr[0] : e === 2 ? vr[1] : 0);
    const g = (n + N) * NF; for (let e = 0; e < NF; e++) F[g + e] = F[f + e]; for (const e of [0, 2, 4, 6, 8, 10, 24]) F[g + e] = -F[f + e]; for (const b0 of [12, 18]) for (let e = 0; e < 3; e++) { const z = e ? 1 : -1; F[g + b0 + e] = z * F[f + b0 + 3 + e]; F[g + b0 + 3 + e] = z * F[f + b0 + e]; }
  }
  // ogni gruppo di numeri pesa quanto varia
  const W = DB.W = new Float32Array(NF); for (const [a, b1] of [[0, 2], [2, 4], [4, 6], [6, 8], [8, 10], [10, 12], [12, 18], [18, 24], [24, 27]]) { let m = 0; for (let e = a; e < b1; e++) { let s = 0, s2 = 0; for (let n = 0; n < 2 * N; n++) { const x = F[n * NF + e]; s += x; s2 += x * x; } s /= 2 * N; m += s2 / (2 * N) - s * s; } const d = Math.sqrt(m / (b1 - a)) || 1; for (let e = a; e < b1; e++) W[e] = PESI[e] / d; }
  for (let n = 0; n < 2 * N; n++) for (let e = 0; e < NF; e++) F[n * NF + e] *= W[e];
  // da dove non si può entrare: gli ultimi fotogrammi di una presa che finisce
  DB.ok = new Uint8Array(N); for (const p of prese) for (let i = 0; i < p.m; i++) DB.ok[p.o + i] = p.l ? (i < p.m - 1 ? 1 : 0) : i < p.m - 9 ? 1 : 0;
  return (MOTO.D = DB);
}

// ---------------------------------------------------------------- corpo
const _t = { x: 0, z: 0, a: 0, vx: 0, vz: 0, va: 0, tP: 0, ram: 0, inv: 0 };
export class Andatura extends V.Andatura {
  constructor(b, K) { super(b, K); this.kv = 0; this.n = -1; this.spec = 0; this.tn = 0; this.cn = [1, 1]; this.tc = [0, 0]; this.vc = 0; this.q = new Float32Array(NF); this.px = this.pz = this.ux = this.uz = 0; this.fq = 0; this.ult = null; this.uL = 0; this.ud = 0; }
  azzera() { super.azzera(); this.kv = 0; this.n = -1; this.px = this.pz = this.ux = this.uz = 0; this.ult = null; }
  prepara() { const n = this.b.n; const p = () => ({ Q: Array.from({ length: n }, () => [0, 0, 0, 1]), H: [0, 0, 0] }); this.M = p(); this.ult = p(); this.pre = p(); this.off = Array.from({ length: n }, () => [0, 0, 0]); this.ofv = Array.from({ length: n }, () => [0, 0, 0]); this.oh = [0, 0, 0]; this.ohv = [0, 0, 0]; this.nuovi = 0; }
  // le registrazioni si mescolano alla posa di sempre appena prima del fiato e dello sguardo
  vivo(w, dt, A, still, L, sp, pn, aria) {
    const D = MOTO.D, vuole = D && MOTO.nuovo && !w.vecchio && !aria && w.x !== undefined && !w.swim && !(w.arm && w.arm.k !== 'bat' && w.arm.aim > 0.05) && !(w.guard > 0.05) && !w.atk && !w.push && !(Math.abs(w.strafe || 0) > 0.1) && !(w.carica > 0) && !(w.stun > 0.15) && !(w.fisso > 0) && w.mI ? 1 : 0;
    this.kv = clamp(this.kv + (vuole ? dt / 0.16 : -dt / 0.12), 0, 1);
    if (this.kv > 0 && D) { if (!this.ult) this.prepara(); this.registra(w, dt, D, sp); this.K.mixp(A, A, this.M, sst(0, 1, this.kv) * (1 - Math.max(this.rm, this.rs, this.rc, this.rv))); } else this.n = -1;
    super.vivo(w, dt, A, still, L, sp, pn, aria);
  }
  piega(w, dt, on) { super.piega(w, dt, on); if (this.kv > 0) { const k = 1 - 0.8 * this.kv; this.th *= k; this.tr *= k; } }   // chi è registrato si inclina già da sé
  registra(w, dt, D, sp) {
    const I = w.mI, fermo = sp < 0.25 && Math.hypot(w.vx, w.vz) < 0.25, attesa = fermo && I.L > 0.08 && (w.tP || 0) < MOTO.peso;
    // la strada dei prossimi sette decimi, con la stessa fisica
    if (dt > 0) {
      const u = _t; u.x = u.z = 0; u.a = w.a; u.vx = w.vx; u.vz = w.vz; u.va = w.va || 0; u.tP = w.tP; u.ram = w.ram; u.inv = w.inv; const s = Math.sin(w.a), c = Math.cos(w.a), q = this.q, W = D.W;
      for (let i = 1, k = 0; i <= 21; i++) { muovi(u, 1 / 30, I, null); u.x += u.vx / 30; u.z += u.vz / 30; volta(u, 1 / 30, I); if (i === TT[k]) { q[k * 2] = (u.x * c - u.z * s) * W[k * 2]; q[k * 2 + 1] = (u.x * s + u.z * c) * W[k * 2 + 1]; q[6 + k * 2] = Math.sin(u.a - w.a) * W[6 + k * 2]; q[7 + k * 2] = Math.cos(u.a - w.a) * W[7 + k * 2]; k++; } }
      const cambia = (I.L > 0.08 ? 1 : 0) !== this.ud || I.L > 0.08 && Math.abs(wrap(Math.atan2(I.x, I.z) - this.uL)) > 0.5; if (cambia) { this.ud = I.L > 0.08 ? 1 : 0; this.uL = Math.atan2(I.x, I.z); if (!attesa) this.fq = 0; }
      // avanti nel pezzo di adesso, un po' più svelto o più lento per andare a tempo con la strada vera
      let P = this.n >= 0 ? D.prese[D.di[this.n]] : null, fine = false;
      if (P) { const vc = D.vel[this.n], r = vc > 0.45 && sp > 0.35 ? sp / vc : 1, z = clamp(Math.sqrt(r) * (r > 1 ? 1.06 : 1), 0.72, P.l ? 1.45 : 1.3); this.rit = z; this.tn += dt * 30 * z; const m = P.m - 1; if (this.tn >= m) { if (P.l) this.tn -= m; else { this.tn = m - 1e-3; fine = true; } } this.n = P.o + Math.floor(this.tn); this.ks += (clamp(vc > 0.45 && sp > 0.35 ? r / z : 1, 0.78, 1.3) - this.ks) * Math.min(1, dt * 14); if (!P.l && this.tn > m - 8 && D.vel[P.o + m] > 0.2) fine = true; }
      this.fq -= dt; if (!P || fine || (this.fq <= 0 && !attesa)) { this.cerca(D, P, fine, fermo && !(I.L > 0.08)); this.fq = 0.1; }
    }
    this.posa(D, dt);
    // il peso: da fermi il bacino va sulla gamba dalla parte della levetta e torna; partendo e fermandosi segue la spinta
    if (attesa) { if (!(this.pt > 0) || I.x * this.pdx + I.z * this.pdz < 0.5) this.pt = 0.3; this.pdx = I.x; this.pdz = I.z; } this.pt = fermo || this.pt > 0.22 ? (this.pt || 0) - dt : 0; const k = this.pt > 0 ? 1 : 0, tx = k * this.pdx * MOTO.ondeggio || 0, tz = k * this.pdz * MOTO.ondeggio || 0, o = k ? 12 : 7;   // anche un colpetto porta il peso fino in fondo, poi si torna
     for (const [p, v, t] of [['px', 'ux', tx], ['pz', 'uz', tz]]) { this[v] = (this[v] + o * o * (t - this[p]) * dt) / (1 + 1.5 * o * dt + o * o * dt * dt); this[p] += this[v] * dt; }
    const s = Math.sin(w.a), c = Math.cos(w.a), lx = this.px * c - this.pz * s, lz = this.px * s + this.pz * c, M = this.M, g = this.b.legL; if (Math.abs(lx) + Math.abs(lz) > 1e-4) { M.H[0] += lx / g; M.H[2] += lz / g; M.H[1] -= (Math.abs(lx) + Math.abs(lz)) * 0.12 / g; this.gira(M, 'hips', 0, 0, 1, -lx * 0.9); this.gira(M, 'sp1', 0, 0, 1, lx * 0.5); this.gira(M, 'sp3', 0, 0, 1, lx * 0.9); this.gira(M, 'sp1', 1, 0, 0, lz * 0.8); this.gira(M, 'head', 0, 0, 1, -lx * 0.6); }
    const n = this.spec ? D.C[this.n] : 0, b = D.C[this.n]; this.cn[0] = this.spec ? n >> 1 & 1 : b & 1; this.cn[1] = this.spec ? n & 1 : b >> 1 & 1; this.tc[0] = D.tc[this.spec ? 1 : 0][this.n]; this.tc[1] = D.tc[this.spec ? 0 : 1][this.n]; this.vc = D.vel[this.n];
  }
  // il fotogramma che continua meglio: il posto dov'è già ha un piccolo vantaggio, così non si salta per niente
  cerca(D, P, fine, fermo) {
    const { F, N, ok } = D, q = this.q, t0 = performance.now(); let best = Infinity, dove = -1;
    if (this.n >= 0) { const f = (this.n + (this.spec ? N : 0)) * NF; for (let e = 12; e < NF; e++) q[e] = F[f + e]; if (!fine) { let c = 0; for (let e = 0; e < NF; e++) { const d = F[f + e] - q[e]; c += d * d; } best = c * 0.82 - 0.12; dove = -2; if (fermo && this.vc < 0.12 && c < 0.6) return; } }
    else { const f = 40 * NF; for (let e = 12; e < NF; e++) q[e] = F[f + e]; }
    for (let m = 0; m < 2; m++) for (let n = 0, f = m * N * NF; n < N; n++, f += NF) {
      if (!ok[n]) continue; let c = 0; for (let e = 0; e < 12; e++) { const d = F[f + e] - q[e]; c += d * d; } if (c >= best) continue; for (let e = 12; e < NF; e++) { const d = F[f + e] - q[e]; c += d * d; } if (c < best) { best = c; dove = n + m * N; }
    }
    this.ms = performance.now() - t0; if (dove < 0) return; const n = dove % N, sp = dove >= N ? 1 : 0; if (this.n >= 0 && sp === this.spec && Math.abs(n - this.n) < 4 && !fine) return;
    this.n = n; this.spec = sp; this.tn = n - D.prese[D.di[n]].o; this.nuovi = 1; this.salti = (this.salti || 0) + 1;
  }
  campione(D, M) {   // la posa del pezzo, fra un fotogramma e il seguente, eventualmente allo specchio
    const { Q, H, no, dove, sp } = D, a = this.n, P = D.prese[D.di[a]], b = Math.min(P.o + P.m - 1, a + 1), e = clamp(this.tn - (a - P.o), 0, 1), s = this.spec;
    for (let i = 0; i < dove.length; i++) { const o = M.Q[i]; let k = dove[i]; if (k < 0) { o[0] = o[1] = o[2] = 0; o[3] = 1; continue; } if (s) k = sp[k]; const p = (a * no + k) * 4, r = (b * no + k) * 4; let x = Q[p] * (1 - e) + Q[r] * e, y = Q[p + 1] * (1 - e) + Q[r + 1] * e, z = Q[p + 2] * (1 - e) + Q[r + 2] * e, w = Q[p + 3] * (1 - e) + Q[r + 3] * e; const l = 1 / (Math.hypot(x, y, z, w) || 1); if (s) { y = -y; z = -z; } o[0] = x * l; o[1] = y * l; o[2] = z * l; o[3] = w * l; }
    for (let c = 0; c < 3; c++) M.H[c] = (H[a * 3 + c] * (1 - e) + H[b * 3 + c] * e) / 8191; if (s) M.H[0] = -M.H[0];
  }
  // al cambio di pezzo resta lo scarto dalla posa di prima, osso per osso, con la sua velocità, e si scioglie da solo
  posa(D, dt) {
    const M = this.M, U = this.ult, Z = this.pre, n = M.Q.length, y = 2.77 / Math.max(0.03, MOTO.morbido) / 2, ed = Math.exp(-y * dt); this.campione(D, M);
    const log = (a, b, o) => { let x = -a[3] * b[0] + a[0] * b[3] - a[1] * b[2] + a[2] * b[1], q = -a[3] * b[1] + a[1] * b[3] - a[2] * b[0] + a[0] * b[2], z = -a[3] * b[2] + a[2] * b[3] - a[0] * b[1] + a[1] * b[0], w = a[3] * b[3] + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (w < 0) { x = -x; q = -q; z = -z; w = -w; } const s = Math.hypot(x, q, z), k = s < 1e-6 ? 2 : 2 * Math.atan2(s, w) / s; o[0] = x * k; o[1] = q * k; o[2] = z * k; };   // a · b⁻¹ come asse per angolo
    if (this.nuovi) { this.nuovi = 0; const h = this.udt || 1 / 60, v = [0, 0, 0]; if (this.uso > 1) { for (let i = 0; i < n; i++) { log(U.Q[i], M.Q[i], this.off[i]); log(U.Q[i], Z.Q[i], v); for (let c = 0; c < 3; c++) this.ofv[i][c] = clamp(v[c] / h, -12, 12) * 0.6; } for (let c = 0; c < 3; c++) { this.oh[c] = U.H[c] - M.H[c]; this.ohv[c] = clamp((U.H[c] - Z.H[c]) / h, -2, 2) * 0.5; } } }
    const molla = (x, v, c) => { const j = v[c] + x[c] * y; x[c] = ed * (x[c] + j * dt); v[c] = ed * (v[c] - j * y * dt); };
    for (let i = 0; i < n; i++) { const f = this.off[i], v = this.ofv[i]; for (let c = 0; c < 3; c++) molla(f, v, c); const a = Math.hypot(f[0], f[1], f[2]); if (a > 1e-4) { const s = Math.sin(a / 2) / a, q = M.Q[i], x = f[0] * s, r = f[1] * s, z = f[2] * s, w = Math.cos(a / 2), X = q[0], Y = q[1], K = q[2], W = q[3]; q[0] = w * X + x * W + r * K - z * Y; q[1] = w * Y - x * K + r * W + z * X; q[2] = w * K + x * Y - r * X + z * W; q[3] = w * W - x * X - r * Y - z * K; } }
    for (let c = 0; c < 3; c++) { molla(this.oh, this.ohv, c); M.H[c] += this.oh[c]; }
    if (dt > 0) { this.uso = (this.uso || 0) + 1; this.udt = dt; for (let i = 0; i < n; i++) { const p = Z.Q[i], u = U.Q[i], m = M.Q[i]; for (let c = 0; c < 4; c++) { p[c] = u[c]; u[c] = m[c]; } } for (let c = 0; c < 3; c++) { Z.H[c] = U.H[c]; U.H[c] = M.H[c]; } }
  }

  // ---------------------------------------------------------------- piedi: come in js/andatura.js, ma gli appoggi li dicono le registrazioni
  piedi(w, dt, H, gd, legs, on, til) {
    if (!(this.kv > 0.5) || !on || this.aria) return super.piedi(w, dt, H, gd, legs, on, til);
    const { BI, WQ, WP, O, rest, ik2, qrot, qmul, L1, L2 } = this.O, P = this.P, s = Math.sin(w.a || 0), c = Math.cos(w.a || 0), W = w.x !== undefined && on, aria = this.aria, libero = this.b.fl > 0 || legs < 0.5 || w.stun > 0.4 && this.lt > 1, gait = this.sp > 0.3 || this.vc > 0.45, LM = (L1 + L2) * 0.993;
    const va = w.va || 0, V = this.v2, F0 = this.f0, B0 = this.b0, Q0 = this.q0;
    if (!on && !(aria && this.at < (this.salto ? 0.13 : 0.24))) { for (const p of P) { p.on = 0; p.s = -1; p.g = p.dx = NaN; const k = Math.exp(-14 * dt); p.ox *= k; p.oz *= k; p.or *= k; } this.drop *= Math.exp(-14 * dt); this.hd *= Math.exp(-14 * dt); this.yl = NaN; return; }
    if (aria) { if (this.salto) this.stacco(w, H, dt); else this.lascia(w, H, dt); return; }
    // i gradini: la quota del corpo salta, il bacino no
    if (this.yl === this.yl) { const d = w.y - this.yl; if (Math.abs(d) > 0.045 && Math.abs(d) < 0.7) this.hd -= d - Math.sign(d) * 0.045; } this.yl = w.y;
    const ti = [-til[0], -til[1], -til[2], til[3]]; for (let j = 0; j < 2; j++) { const f = BI[j ? 'footL' : 'footR']; F0[j] = qrot(ti, WP[f]); B0[j] = qrot(ti, WP[BI[j ? 'toeL' : 'toeR']]); qmul(Q0[j], ti, WQ[f]); }   // i piedi vanno dove li mette la mossa diritta: a piegarsi è il corpo sopra
    const mu = Math.hypot(this.vx, this.vz), mx = mu > 0.3 ? this.vx / mu : 0, mz = mu > 0.3 ? this.vz / mu : 0, lx = mx * c - mz * s, lz = mx * s + mz * c;   // verso del moto, nel mondo e nello spazio dell'eroe
    if (gd && W && mu > 0.3) { if ((this.pn ^= 1)) { const a = gd(w.x + mx * 0.6, w.z + mz * 0.6) - w.y, d = gd(w.x - mx * 0.6, w.z - mz * 0.6) - w.y, q = clamp(((Math.abs(a) < 0.62 ? a : 0) - (Math.abs(d) < 0.62 ? d : 0)) / 1.2, -1, 1); if (q === q) this.pe += (q - this.pe) * Math.min(1, dt * 16); } } else this.pe *= Math.exp(-6 * dt);
    if (Math.abs(this.ks - 1) > 0.005 && gait) for (let j = 0; j < 2; j++) { const m = (B0[j][0] * lx + B0[j][2] * lz) * (this.ks - 1), h = m * lx, k = m * lz; F0[j][0] += h; F0[j][2] += k; B0[j][0] += h; B0[j][2] += k; }
    const scende = sst(0.1, 0.45, -this.pe) * (1 - 0.6 * sst(2.4, 5, this.sp));   // in discesa il piede dietro è già in alto: si alza appena
    if (scende > 0.02 && gait) for (let j = 0; j < 2; j++) { const q = Q0[j], F = F0[j], B = B0[j], a = 2 * Math.atan2(q[0], q[3]); if (a < 0.1 || a > 2.6) continue; const d = -a * 0.6 * scende, cd = Math.cos(d), sd = Math.sin(d), y = F[1] - B[1], z = F[2] - B[2]; F[1] = B[1] + y * cd - z * sd; F[2] = B[2] + y * sd + z * cd; const e = this.q1; e[0] = Math.sin(d / 2); e[1] = e[2] = 0; e[3] = Math.cos(d / 2); qmul(q, e, q.slice()); }   // e il piede resta più piatto
    this.quieto = this.sp < 0.15 && Math.abs(va) < 0.3 ? this.quieto + dt : 0; let need = 0;
    for (let j = 0; j < 2; j++) {
      const p = P[j], o = P[1 - j], b = B0[j], X = w.x + b[0] * c + b[2] * s, Z = w.z - b[0] * s + b[2] * c, B = V[j], q = Q0[j], yw = (w.a || 0) + Math.atan2(-2 * (q[0] * q[2] - q[3] * q[1]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])); let alza = 0; if (this.salda && W && p.dx === p.dx) { p.ox = p.dx - X; p.oz = p.dz - Z; p.or = clamp(wrap(p.dr - yw), -1, 1); }   // la fase è ripartita: il piede resta dov'era
      if (!W || libero) { p.on = 0; p.s = -1; p.ox = p.oz = p.or = 0; }
      else if (gait) {
        if (!this.cn[j]) p.via = 0; const st = this.cn[j] && !p.via; p.s = -1; if (p.via) alza = 0.02;   // via: la gamba non ci arrivava più, il piede si è staccato prima del tempo
        
        if (st && !(p.on && o.on && p.e > 0.6 && !w.pn)) { if (!p.on && p.e0 < 0.3) { p.on = 1; p.x = X + p.ox; p.z = Z + p.oz; p.r = yw + p.or + (w.pn && this.pf === j ? w.pnS * 0.45 : 0); } }
        else { p.on = 0; const k = 1 - Math.min(1, dt * 1.9 / Math.max(0.07, this.tc[j] - 0.05)); p.ox *= k; p.oz *= k; p.or *= k; }
      } else {
        if (!p.on && p.s < 0) { p.s = 0; p.ax = p.ox; p.az = p.oz; p.ar = p.or; p.d = 0.22; }   // era a mezz'aria: si posa
        if (p.on) {
          const dx = p.x - X, dz = p.z - Z, dr = wrap(p.r - yw), e = Math.hypot(dx, dz), er = Math.abs(dr), voglia = e * 3 + er + (va * (j ? 1 : -1) > 0 ? 0.12 : 0);
          if ((e > 0.13 || er > 0.5 || (this.quieto > 0.12 && (e > 0.045 || er > 0.2))) && o.on && !need) { const O2 = P[1 - j]; if (j === 1 || !(O2.v > voglia)) { need = 1; p.on = 0; p.s = 0; p.ax = dx; p.az = dz; p.ar = dr; p.d = clamp(0.31 - 0.02 * Math.abs(va) - 0.15 * e, 0.17, 0.3); } } p.v = voglia;
        }
        if (p.s >= 0) { p.s += dt / p.d; const u = Math.min(1, p.s), k = 1 - u * u * (3 - 2 * u), l = clamp(va * 0.1, -0.4, 0.4); p.ox = p.ax * k; p.oz = p.az * k; p.or = p.ar * k + l * (1 - k); alza = Math.sin(PI * u) * (0.025 + 0.03 * Math.min(1, Math.hypot(p.ax, p.az) * 4 + Math.abs(p.ar))); if (u >= 1) { p.s = -1; p.on = 1; p.x = X + p.ox; p.z = Z + p.oz; p.r = yw + p.or; } }
      }
      if (p.on) { p.ox = p.x - X; p.oz = p.z - Z; p.or = wrap(p.r - yw); const m = w.pn ? 1.05 : 0.85; if (Math.abs(p.or) > m) { p.or = clamp(p.or, -m, m); p.r = yw + p.or; } }
      // (sotto 0,62 m è il vuoto oltre un ciglio, non un gradino: il piede non ci si allunga e il bacino non scende)
      // punta nel mondo e quota del suolo lì (i piedi che appoggiano la tengono); salendo, il piede che avanza passa sopra il gradino che viene
      const bx = p.dx = X + p.ox, bz = p.dz = Z + p.oz; p.dr = yw + p.or; let g = 0; if (gd) { g = gd(bx, bz) - w.y; g = g > -0.62 ? clamp(g, -0.42, 0.42) : 0; if (gait && !p.on && this.pe > 0.1) { const q = clamp(gd(bx + mx * 0.26, bz + mz * 0.26) - w.y, -0.42, 0.42); if (q > g) g = q; } } g += w.y || 0; p.g = p.g === p.g ? p.g + (g - p.g) * Math.min(1, dt * (p.on ? 26 : g > p.g ? 20 : 13)) : g; p.g = clamp(p.g, (w.y || 0) - 0.45, (w.y || 0) + 0.45);
      const dx = bx - (w.x || 0), dz = bz - (w.z || 0); B[0] = W ? dx * c - dz * s : b[0]; B[2] = W ? dx * s + dz * c : b[2]; const r0 = rest()[BI[j ? 'toeL' : 'toeR']][1]; B[1] = alza < 0 ? Math.max(b[1] - Math.max(0, b[1] - r0) * 0.75 * scende, r0 - alza) : b[1] + alza; p.e0 = p.e * Math.exp(-dt * (p.on ? 15 : 9)); if (p.e0 < 0.003) p.e0 = 0;
    }
    this.salda = 0;
    // il bacino scende quanto serve: al piede più basso (non a quello rimasto indietro che si sta già alzando: salendo si starebbe in ginocchio), e perché le gambe arrivino ai chiodi
    const y0 = (P[0].g - (w.y || 0)) * legs, y1 = (P[1].g - (w.y || 0)) * legs, dz = (V[1][2] - V[0][2]), giu = P[0].on || P[1].on ? Math.min(P[0].on ? y0 : lerp(y0, Math.max(y0, y1 - 0.04), sst(-0.12, 0.15, dz)), P[1].on ? y1 : lerp(y1, Math.max(y1, y0 - 0.04), sst(-0.12, 0.15, -dz))) : (y0 + y1) / 2; this.hd += (giu - this.hd) * Math.min(1, dt * 13); let nd = 0; const base = (this.hd + this.iy - (Math.min(0.065, Math.hypot(this.ax, this.az) * 0.0035) * 0) * this.mv) * legs;
    for (let j = 0; j < 2; j++) { const p = P[j]; if (!p.on) continue; this.caviglia(j, y0, y1, legs); const T = V[2 + j], a = WP[BI[j ? 'thighL' : 'thighR']], dx = T[0] - a[0], dz = T[2] - a[2], r2 = LM * LM - dx * dx - dz * dz; nd = Math.max(nd, a[1] + base - T[1] - Math.sqrt(Math.max(0.36, r2))); }
    nd = clamp(nd, 0, 0.2); this.drop += (nd - this.drop) * Math.min(1, dt * (nd > this.drop ? 30 : 10)); const hy = this.hs = base - this.drop * legs; H[1] += hy; for (let i = 0; i < WP.length; i++) if (WP[i] !== H) WP[i][1] += hy;
    for (let j = 0; j < 2; j++) {
      const p = P[j]; this.caviglia(j, y0, y1, legs); const T = V[2 + j], n = j ? 'L' : 'R', ia = BI['thigh' + n], ik = BI['shin' + n], fi = BI['foot' + n], ti = BI['toe' + n], x = qrot(WQ[ia], [1, 0, 0]), h = p.or * 0.5, sh = Math.sin(h), ch = Math.cos(h), hx = [x[0] * ch + x[2] * sh, x[1], x[2] * ch - x[0] * sh];
      const ti0 = [-til[0], -til[1], -til[2], til[3]], r = ik2(WP[ia], T, L1, L2, hx, 1), qa = this.q1, qb = this.q2; qa[0] = 0; qa[1] = Math.sin(p.or / 2); qa[2] = 0; qa[3] = Math.cos(p.or / 2); if (p.e) { qb[0] = Math.sin(p.e / 2); qb[1] = qb[2] = 0; qb[3] = Math.cos(p.e / 2); }
      const fq = qmul([0, 0, 0, 1], qa, Q0[j]), tq = qmul([0, 0, 0, 1], qa, qmul([0, 0, 0, 1], ti0, WQ[ti])); if (p.e) { const c0 = fq.slice(); qmul(fq, c0, qb); }
      WQ[ia] = r[0]; WQ[ik] = r[1]; const pos = (i, a, q) => { const u = qrot(q, O[i]), w1 = WP[i], w0 = WP[a]; w1[0] = w0[0] + u[0]; w1[1] = w0[1] + u[1]; w1[2] = w0[2] + u[2]; }; pos(ik, ia, r[0]); pos(fi, ik, r[1]); WQ[fi] = fq; WQ[ti] = tq; pos(ti, fi, fq); p.sx = WP[fi][0]; p.sy = WP[fi][1]; p.sz = WP[fi][2];
      if (p.on && W) { const b = WP[ti], X = w.x + b[0] * c + b[2] * s, Z = w.z - b[0] * s + b[2] * c, d = Math.hypot(X - p.x, Z - p.z); if (d > 0.03 && gait && !(p.via)) { p.via = 1; p.on = 0; p.ox = X - (p.dx - p.ox); p.oz = Z - (p.dz - p.oz); } else if (d > 0.03) { const k = (d - 0.03) / d; p.x += (X - p.x) * k; p.z += (Z - p.z) * k; } }   // la gamba non ci arriva: il piede si trascina
    }
  }
}
