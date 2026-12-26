// Quanto è liscia la strada (gt60). Percorre TUTTA la rete (data/net.json, nei due sensi) con la superficie vera del gioco
// (js/world.js: terreno, marciapiedi, gallerie, ponti dei riquadri veri) e la fisica vera (js/car.js), su binari: a ogni passo
// l'auto è rimessa sulla sua corsia alla velocità tipica (limite della via, 4 m/s² in curva) e si guarda solo il moto verticale.
// Per tipo di fondo (terreno, incrocio, marciapiede, ponte, giunto, galleria, imbocco) dice:
//   acc   accelerazione verticale della scocca (g, a 60 fotogrammi al secondo): 50°, 95°, 99° percentile, massimo
//   becc  accelerazione di beccheggio (rad/s²) · cam  accelerazione verticale della camera (g) · mira  accelerazione dello sguardo (rad/s²)
//   grad  gradini oltre 3 cm sotto l'asse e le due ruote (scarto dalla pendenza media in 10 cm di strada) · stacchi  car.air
// Uso: node tools/liscio.mjs [--radice DIR] [--dati DIR] [--H prefisso_H.npy] [--vel 1.0] [--solo galleria] [--top 25] [--json f] [--guida] [--passo x,z,raggio]
//   --radice  cartella con js/ e vendor/ da provare (per il confronto con una versione vecchia); --dati  cartella con net.json, meta.json e t/
//   --H       griglia delle quote di GT_DUMP al posto di quelle dei riquadri (prima di rigenerare il mondo)
//   --vie     altri impalcati (json: [{ id, w, p: [x, y, z...] }]) in aggiunta a quelli dei riquadri
//   --muri N ogni metro prova anche gli urti: elenca parapetti e pareti di ponti e gallerie rimasti in corsia
//   --auto k  con le molle di quel veicolo (chiave del catalogo; k+ elaborato al massimo) invece dell'auto base (gt72)
//   --guida   in galleria, invece che sui binari, guida davvero (sterzo che insegue la corsia) a 130, 160 e 200 km/h, con gli urti
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs'; import path from 'node:path';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true; };
const QUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), RAD = path.resolve(opt('radice', QUI)), DATI = path.resolve(opt('dati', path.join(QUI, 'data')));
registerHooks({ resolve(s, c, n) { return s === 'three' ? { url: pathToFileURL(path.join(RAD, 'vendor/three.module.min.js')).href, shortCircuit: true } : n(s, c); } });
const finto = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? [][Symbol.iterator] : finto(), apply: () => finto(), construct: () => finto(), set: () => true });
for (const k of ['document', 'window', 'Image', 'localStorage', 'matchMedia', 'location']) if (!(k in globalThis)) globalThis[k] = finto();
const imp = (f) => import(pathToFileURL(path.join(RAD, 'js', f)).href + '?v=' + (fs.readFileSync(path.join(RAD, 'js/world.js'), 'utf8').match(/const V = '(\w+)'/) || [])[1]);
const { World } = await imp('world.js'), { Car } = await imp('car.js'), { solai } = await imp('complesso.js').catch(() => ({})), { unisci } = await imp('suoli.js').catch(() => ({}));   // solai: i piani dei complessi (una versione vecchia non li ha)
const AUTO = opt('auto') ? await (async () => { const [k, t] = opt('auto').split('+'), { specOf, VEH, VEHICLES } = await imp('vehicles.js'), T = await imp('tuning.js'), i = VEH[k]; return t === undefined ? specOf(i) : T.applyTune(specOf(i), T.tutto(VEHICLES[i]), VEHICLES[i]); })() : undefined;   // (gt72)
const J2 = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), J = (f) => JSON.parse(fs.readFileSync(path.join(DATI, f), 'utf8'));

// ---------- mondo: solo quello che serve a surfaceAt e agli urti con gallerie e ponti
const meta = J('meta.json'), net = J('net.json'), w = Object.create(World.prototype);
Object.assign(w, { TILE: meta.tile, GS: meta.gs, CPT: Math.round(meta.tile / meta.gs), x0: meta.x0, z0: meta.z0, ntx: meta.ntx, ntz: meta.ntz, tiles: new Map(), spC: new Map(), spR: new Map(), dyn: [], dynT: [], _q: 0, opts: { gars: [] }, M: new Proxy({}, { get: () => null }), far: null });
w.farHeight = () => 0;
let HG = null;
if (opt('H')) {   // .npy float32 a righe
  const b = fs.readFileSync(opt('H')), hl = b.readUInt16LE(8), hd = b.toString('latin1', 10, 10 + hl), [nz, nx] = hd.match(/\((\d+), (\d+)\)/).slice(1).map(Number);
  HG = { nx, nz, h: new Float32Array(b.buffer.slice(b.byteOffset + 10 + hl, b.byteOffset + 10 + hl + nx * nz * 4)) };
}
const gruppo = { add() {} }, nTile = w.CPT + 1, t0 = Date.now(); let BR = [];
for (const [i, j] of meta.tiles) {
  const f = path.join(DATI, 't', i + '_' + j + '.json'); if (!fs.existsSync(f)) continue; const d = JSON.parse(fs.readFileSync(f, 'utf8')); if (unisci) unisci(d);
  const h = new Float32Array(nTile * nTile); if (HG) for (let b = 0; b < nTile; b++) for (let a = 0; a < nTile; a++) h[b * nTile + a] = HG.h[Math.min(HG.nz - 1, j * w.CPT + b) * HG.nx + Math.min(HG.nx - 1, i * w.CPT + a)]; else for (let q = 0; q < h.length; q++) h[q] = d.h[q] / 20;
  const t = { k: i + '_' + j, i, j, ox: d.ox, oz: d.oz, h, bridges: d.br, tunnels: d.tu || [], coll: [], roads: d.rd, ready: true, ho: d.ho ? new Set(d.ho) : null, gs: w.GS, cpt: w.CPT }; if (d.cx && solai) t.piani = solai(t, d.cx); w.tiles.set(t.k, t);
  t.d = { sw: d.sw, tu: d.tu, br: d.br, rv: null, wa: [], pi: d.pi || [], vg: d.vg, ho: d.ho };
}
if (opt('vie')) {   // { tutte: true, vie: [...] }: al posto di quelli dei riquadri; [...]: in aggiunta
  const F = J2(opt('vie')), VV = F.vie || F, vec = new Map(); for (const t of w.tiles.values()) for (const u of t.tunnels) vec.set(u.id, u); if (F.tutte) for (const t of w.tiles.values()) { t.bridges = []; t.tunnels = []; t.d.br = t.bridges; t.d.tu = t.tunnels; }
  for (const v of VV) { const K = new Set(); for (let k = 0; k < v.p.length; k += 3) K.add(Math.floor((v.p[k] - w.x0) / w.TILE) + '_' + Math.floor((v.p[k + 2] - w.z0) / w.TILE)); for (const k of K) { const t = w.tiles.get(k); if (t) (v.tu ? t.tunnels : t.bridges).push({ pl: [], pa: [], wl: [], wr: [], st: [0, 0], ...(v.tu && vec.get(v.id)), ...v }); } }
}
for (const t of w.tiles.values()) { w.M = new Proxy({}, { get: () => undefined, set: () => true }); if (w.impalca) w.impalca(t); w.buildSidewalks(t, t.d, gruppo); w.buildWater(t, t.d, gruppo); w.buildBridges(t, t.d, gruppo); if (t.d.tu) w.buildTunnels(t, t.d, gruppo); for (const b of t.bridges) BR.push(b); delete t.d; }
console.log('riquadri', w.tiles.size, 'in', ((Date.now() - t0) / 1000).toFixed(1), 's');

// ---------- percorsi: i tratti della rete messi in fila attraverso gli incroci, ognuno nel verso o nei versi in cui si percorre
const E = net.edges.map((e, i) => { const p = []; for (let k = 0; k < e[9].length; k += 3) p.push([e[9][k], e[9][k + 1], e[9][k + 2]]); return { i, a: e[0], b: e[1], name: net.names[e[2]] || '', rank: e[3], hw: e[4], one: e[5], v: e[6], fl: e[7], p }; });
const at = new Map(); const metti = (n, q) => { if (!at.has(n)) at.set(n, []); at.get(n).push(q); };
const dir = (e, end) => { const p = end ? e.p[e.p.length - 1] : e.p[0], q = end ? e.p[e.p.length - 2] : e.p[1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
for (const e of E) { metti(e.a, [e, 0]); metti(e.b, [e, 1]); }
const link = new Map(), K = (e, end) => e.i * 2 + end;
for (const L of at.values()) {
  const c = []; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { if (L[a][0] === L[b][0]) continue; const d = dir(...L[a]), q = dir(...L[b]), dot = d[0] * q[0] + d[1] * q[1]; if (dot > -0.6) continue; if (L[a][0].one && L[b][0].one && L[a][1] === L[b][1]) continue; c.push([Math.abs(L[a][0].rank - L[b][0].rank) * 0.3 + dot, L[a], L[b]]); }
  c.sort((a, b) => a[0] - b[0]); const us = new Set(); for (const [, a, b] of c) { if (us.has(K(...a)) || us.has(K(...b))) continue; us.add(K(...a)); us.add(K(...b)); link.set(K(...a), b); link.set(K(...b), a); }
}
const FILE = [], visti = new Set();
for (const e0 of E) {
  if (visti.has(e0.i)) continue; let e = e0, end = 0, g = 0; while (link.has(K(e, end)) && g++ < 5000) { const [f, q] = link.get(K(e, end)); e = f; end = 1 - q; if (e === e0) break; }
  const fila = []; let one = 0; for (;;) { if (visti.has(e.i)) break; visti.add(e.i); fila.push([e, end]); if (e.one) one = end ? -1 : 1; const nx = link.get(K(e, 1 - end)); if (!nx) break; e = nx[0]; end = nx[1]; }
  FILE.push({ fila, one });
}
// corsia percorsa: ricampionata ogni 0,5 m, spostata a destra dell'asse, addolcita (chi guida non fa spigoli)
function corsia(F, verso) {
  let P = []; for (const [e, end] of F.fila) { const q = end ? [...e.p].reverse() : e.p; for (let k = P.length ? 1 : 0; k < q.length; k++) P.push([...q[k], e]); } if (verso < 0) { P.reverse(); for (let k = P.length - 1; k > 0; k--) P[k][3] = P[k - 1][3]; }
  const O = []; for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; const n = Math.max(1, Math.round(L / 0.5)); for (let s = O.length ? 1 : 0; s <= n; s++) O.push([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n, a[2] + (b[2] - a[2]) * s / n, b[3], L / n]); }
  const n = O.length; if (n < 6) return null; const X = new Float64Array(n), Z = new Float64Array(n);
  const giro = (r) => { const x = Float64Array.from(X), z = Float64Array.from(Z); for (let k = 0; k < n; k++) { const m = Math.min(r, k, n - 1 - k); let sx = 0, sz = 0; for (let q = -m; q <= m; q++) { sx += x[k + q]; sz += z[k + q]; } X[k] = sx / (2 * m + 1); Z[k] = sz / (2 * m + 1); } };
  for (let k = 0; k < n; k++) { X[k] = O[k][0]; Z[k] = O[k][1]; } giro(3); giro(3);
  const x = Float64Array.from(X), z = Float64Array.from(Z); let off = null;
  for (let k = 0; k < n; k++) { const e = O[k][3], a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), tx = x[b] - x[a], tz = z[b] - z[a], L = Math.hypot(tx, tz) || 1, want = e.one || e.fl & 1 ? 0 : Math.min(e.hw * 0.5, 1.7, Math.max(0, e.hw - 1)); off = off === null ? want : off + Math.max(-0.06, Math.min(0.06, want - off)); X[k] -= tz / L * off; Z[k] += tx / L * off; }
  giro(4); giro(4); return { X, Z, O, n };
}
// ---------- classi
const CAPI = [], CGR = new Map(), ck = (x, z) => Math.floor(x / 20) * 100003 + Math.floor(z / 20);
const capo = (x, y, z, k) => { const c = [x, y, z, k]; CAPI.push(c); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = ck(x + i * 20, z + j * 20); if (!CGR.has(q)) CGR.set(q, []); CGR.get(q).push(c); } };
{ const s = new Set(); for (const t of w.tiles.values()) { for (const u of t.tunnels) if (!s.has(u)) { const p = u.p, n = p.length; if (!u.cp || !u.cp[0]) capo(p[0], p[1], p[2], 'i'); if (!u.cp || !u.cp[1]) capo(p[n - 3], p[n - 2], p[n - 1], 'i'); } for (const b of t.bridges) if (b.hw !== 'rail') { const p = b.p, n = p.length; capo(p[0], p[1], p[2], 'g'); capo(p[n - 3], p[n - 2], p[n - 1], 'g'); } } }
for (const [n, L] of at) if (L.length > 2) { const q = net.nodes[n]; capo(q[0], q[2], q[1], 'n'); }
const KL = ['terreno', 'incrocio', 'marciapiede', 'ponte', 'giunto', 'galleria', 'imbocco'];
function classe(x, z, y, lift) {
  let g = 0; for (const c of CGR.get(ck(x, z)) || []) { if (Math.abs(c[1] - y) > 3) continue; const d = Math.hypot(c[0] - x, c[2] - z); if (c[3] === 'i' && d < 15) return 6; if (c[3] === 'g' && d < 6) g = 4; else if (c[3] === 'n' && d < 9 && !g) g = 1; }
  if (w.tunnelAt(x, z, y)) return 5; if (g === 4) return 4; if (lift) return 2; if (y - w.groundAt(x, z) > 0.12) return 3; return g;
}
const NB = 20000, st = KL.map(() => ({ n: 0, acc: new Float64Array(NB), becc: new Float64Array(NB), cam: new Float64Array(NB), mira: new Float64Array(NB), grad: 0, air: 0, m: 0, max: [0, 0, 0, 0] })), RIS = { acc: 0.002, becc: 0.01, cam: 0.002, mira: 0.01 };
const segna = (c, k, v, i) => { v = Math.abs(v); st[c][k][Math.min(NB - 1, Math.floor(v / RIS[k]))]++; if (v > st[c].max[i]) st[c].max[i] = v; };
const perc = (H, p, r) => { let s = 0; for (const v of H) s += v; let a = 0; for (let k = 0; k < NB; k++) { a += H[k]; if (a >= s * p) return (k + 1) * r; } return 0; };
const CELLE = new Map(); const peggio = (x, z, v, c, nome, tipo) => { const k = Math.floor(x / 30) + '_' + Math.floor(z / 30); let q = CELLE.get(k); if (!q) CELLE.set(k, q = { v: 0, s: 0, n: 0, x, z, c, nome, t: {} }); q.s += v; q.n++; q.t[tipo] = (q.t[tipo] || 0) + 1; if (v > q.v) { q.v = v; q.x = x; q.z = z; q.c = c; q.nome = nome; } };
const VK = +opt('vel', 1), SOLO = opt('solo'), PASSO = opt('passo') && opt('passo').split(',').map(Number), FERMO = { thr: 0, brk: 0, steer: 0, hand: 0 };
let km = 0, passi = 0, tFis = 0;
function percorri(c) {
  const { X, Z, O, n } = c, car = new Car(w, AUTO), DT = 1 / 120; car.collide = () => {};
  const V = new Float64Array(n); for (let k = 0; k < n; k++) { const e = O[k][3]; let r = 1e4; if (k > 5 && k < n - 6) { const a = Math.atan2(X[k] - X[k - 5], Z[k] - Z[k - 5]), b = Math.atan2(X[k + 5] - X[k], Z[k + 5] - Z[k]); let d = Math.abs(b - a); if (d > Math.PI) d = 2 * Math.PI - d; r = 2.5 / Math.max(1e-4, d); } V[k] = Math.min(e.v / 3.6 * VK * (e.rank <= 1 ? 0.8 : 1), Math.sqrt(4 * r)); }
  for (let k = 1; k < n; k++) V[k] = Math.min(V[k], Math.sqrt(V[k - 1] ** 2 + 3)); for (let k = n - 2; k >= 0; k--) V[k] = Math.min(V[k], Math.sqrt(V[k + 1] ** 2 + 4)); 
  if (SOLO && !O.some((o) => SOLO === 'galleria' ? o[3].fl & 2 : SOLO === 'ponte' ? o[3].fl & 4 : true)) return;
  if (PASSO && !O.some((o) => Math.hypot(o[0] - PASSO[0], o[1] - PASSO[1]) < PASSO[2])) return;
  let k = 0, f = 0; const pos = () => { const j = Math.min(n - 2, k); return [X[j] + (X[j + 1] - X[j]) * f, Z[j] + (Z[j + 1] - Z[j]) * f, Math.atan2(X[j + 1] - X[Math.max(0, j - 1)], Z[j + 1] - Z[Math.max(0, j - 1)]), O[j][2] + (O[j + 1][2] - O[j][2]) * f]; };
  let [x, z, yaw, y] = pos(); car.place(x, z, yaw); car.y = w.surfaceAt(x, z, y + 1.5); if (car.sosta) car.sosta();
  const yS = () => car.yS ?? car.y, yC = () => car.yC ?? yS();   /* scocca e camera hanno ognuna le sue molle (gt72) */ let cy = car.y + 2.44, y1 = car.y, y2 = car.y, p1 = 0, p2 = 0, c1 = cy, c2 = cy, m1 = 0, m2 = 0, fr = 0, was = false, cx = x - Math.sin(yaw) * 5, cz = z - Math.cos(yaw) * 5; const tr = [null, null, null]; let quad = 0;
  while (k < n - 2) {
    const v = V[Math.min(n - 1, k)] || 3; let adv = Math.max(2, v) * DT; km += adv / 1000;
    for (;;) { const j = Math.min(n - 2, k), L = Math.hypot(X[j + 1] - X[j], Z[j + 1] - Z[j]) || 1e-6; if (f + adv / L < 1 || k >= n - 2) { f += adv / L; break; } adv -= (1 - f) * L; f = 0; k++; }
    [x, z, yaw, y] = pos(); const v2 = Math.max(2, v), x0 = x - Math.sin(yaw) * v2 * DT, z0 = z - Math.cos(yaw) * v2 * DT;
    car.x = x0; car.z = z0; car.yaw = yaw; car.u = v2; car.v = car.r = 0; car.lastAx = 0; car.gear = 3; const T = performance.now(); car.step(DT, FERMO); tFis += performance.now() - T; passi++; car.x = x; car.z = z; car.yaw = yaw; for (const e of car.events) if (e.t === 'hit') { const c = (x / 12 | 0) + '_' + (z / 12 | 0); if (!PAR.has(c) || PAR.get(c)[3] < e.v) PAR.set(c, [x, z, O[Math.min(n - 1, k)][3].name, e.v]); } car.events.length = 0;
    if (Math.abs(car.y - y) > 4 || !w.tileAt(x, z)) { car.y = w.surfaceAt(x, z, y + 1.5); if (car.sosta) car.sosta(); cy = car.y + 2.44; cx = x - Math.sin(yaw) * 5; cz = z - Math.cos(yaw) * 5; quad = 0; if (!w.tileAt(x, z)) continue; }   // fuori dal mondo, o rete e mondo a quote diverse: si riparte
    if (MURI && (km * 1000 | 0) !== metro) { metro = km * 1000 | 0; const { u, v: vl, r, y: yy } = car; Car.prototype.collide.call(car); const h = car.events.find((e) => e.t === 'hit'); if (h || Math.hypot(car.x - x, car.z - z) > 0.05) { const c = (x / 12 | 0) + '_' + (z / 12 | 0), nm = O[Math.min(n - 1, k)][3].name; if (!MUR.has(c)) MUR.set(c, [x, z, nm, h ? h.v : 0]); else if (h && h.v > MUR.get(c)[3]) MUR.get(c)[3] = h.v; } car.x = x; car.z = z; car.yaw = yaw; car.u = u; car.v = vl; car.r = r; car.y = yy; car.events.length = 0; }
    // gradini sulle tre tracce: scarto dalla pendenza media, in 10 cm
    const rx = -Math.cos(yaw), rz = Math.sin(yaw), tt = 0.75; let lift = 0;
    const nome = O[Math.min(n - 1, k)][3].name;
    for (let q = 0; q < 3; q++) {
      const o = (q - 1) * tt, sx = x + rx * o, sz = z + rz * o; const T = tr[q], h = w.surfaceAt(sx, sz, car.y, 0.7); const tl = w.tiles.get(Math.floor((sx - w.x0) / w.TILE) + '_' + Math.floor((sz - w.z0) / w.TILE)); if (tl && w.sidewalkLift(tl, sx, sz)) lift = 1;
      if (T) { T.s += v2 * DT; T.b.push([T.s, h]); while (T.b.length > 2 && T.s - T.b[0][0] > 2) T.b.shift(); const B = T.b, a = B[0], z1 = B[B.length - 1]; let i = B.length - 2; while (i > 0 && z1[0] - B[i][0] < 0.1) i--; const ds = z1[0] - B[i][0], sl = i > 2 ? (B[i][1] - a[1]) / Math.max(0.3, B[i][0] - a[0]) : 0, e = z1[1] - B[i][1] - sl * ds; if (i > 2 && Math.abs(e) - 0.12 * Math.max(0, ds - 0.1) > 0.03 && z1[0] > T.no) { T.no = z1[0] + 0.6; const c = classe(x, z, car.y, lift); st[c].grad++; peggio(x, z, Math.abs(e) * 20, KL[c], nome, 'gradino'); if (PASSO && Math.hypot(x - PASSO[0], z - PASSO[1]) < PASSO[2]) console.log('  gradino', e.toFixed(3), 'traccia', q - 1, 'a', x.toFixed(1), z.toFixed(1), KL[c], nome); } } else tr[q] = { s: 0, b: [[0, h]], no: 3 };
    }
    if (car.air && !was) { const c = classe(x, z, car.y, lift); st[c].air++; peggio(x, z, 10, KL[c], nome, 'stacco'); } was = car.air;
    if (++fr % 2) continue; const D = 1 / 60, fx = Math.sin(yaw), fz = Math.cos(yaw), s = 1 - Math.exp(-7 * D), ty = yC() + 2.44, dd = 4.75 + 0.7 * Math.min(1, v / 55);
    cy += (ty - cy) * Math.min(1, s * 1.5); const ox = cx - car.x, oz = cz - car.z; cx = car.x + ox + (-fx * dd - ox) * s; cz = car.z + oz + (-fz * dd - oz) * s; const gm = w.surfaceAt(cx, cz, Math.min(cy, car.y + 1), 1.61) + 0.6; if (cy < gm) cy = gm;
    const mira = Math.atan2(yC() + 0.8 - cy, dd + 4), pt = car.pitch; if (++quad < 4) { y2 = y1; y1 = yS(); p2 = p1; p1 = pt; c2 = c1; c1 = cy; m2 = m1; m1 = mira; continue; }
    const c = classe(x, z, car.y, lift), q = 1 / (D * D), aY = (yS() - 2 * y1 + y2) * q / 9.81, aP = (pt - 2 * p1 + p2) * q, aC = (cy - 2 * c1 + c2) * q / 9.81, aM = (mira - 2 * m1 + m2) * q; y2 = y1; y1 = yS(); p2 = p1; p1 = pt; c2 = c1; c1 = cy; m2 = m1; m1 = mira;
    st[c].n++; st[c].m += v2 * D; segna(c, 'acc', aY, 0); segna(c, 'becc', aP, 1); segna(c, 'cam', aC, 2); segna(c, 'mira', aM, 3); if (Math.abs(aY) > 0.3) peggio(x, z, Math.min(3, Math.abs(aY)), KL[c], nome, 'scossone');
    if (PASSO && Math.hypot(x - PASSO[0], z - PASSO[1]) < PASSO[2]) console.log(KL[c].padEnd(9), x.toFixed(1), z.toFixed(1), 'v', v.toFixed(1), 'y', car.y.toFixed(3), 'scocca', (yS() - car.y).toFixed(3), 'rete', y.toFixed(1), 'suolo', w.groundAt(x, z).toFixed(3), 'sup', w.surfaceAt(x, z, car.y).toFixed(3), 'a', aY.toFixed(2), 'becc', pt.toFixed(3), car.air ? 'ARIA' : '', lift ? 'marc' : '');
  }
}
const PAR = new Map(), MURI = opt('muri'), MUR = new Map();   // PAR (gt63): scarpate che fermano chi sta in corsia (js/pareti.js) let metro = -1; if (MURI) { w.smash = w.smashWall = () => null; }
if (opt('guida')) await guida(); else {
  const T = Date.now(); for (const F of FILE) for (const vs of F.one ? [F.one] : [1, -1]) { const c = corsia(F, vs); if (c) percorri(c); }
  console.log('percorsi', km.toFixed(0), 'km in', ((Date.now() - T) / 1000).toFixed(0), 's; fisica', (tFis / passi * 1000).toFixed(2), 'µs a passo');
  const R = []; const riga = (nm, s) => { const r = { classe: nm, km: +(s.m / 1000).toFixed(1) }; for (const [k, i] of [['acc', 0], ['becc', 1], ['cam', 2], ['mira', 3]]) r[k] = [0.5, 0.95, 0.99].map((p) => +perc(s[k], p, RIS[k]).toFixed(3)).concat(+s.max[i].toFixed(2)); r.gradini = s.grad; r.stacchi = s.air; R.push(r); console.log(nm.padEnd(12), String(r.km).padStart(6), 'km | acc g', r.acc.join(' / ').padEnd(30), '| becc', r.becc.join(' / ').padEnd(28), '| cam g', r.cam.join(' / ').padEnd(28), '| mira', r.mira.join(' / ').padEnd(26), '| gradini', r.gradini, '| stacchi', r.stacchi); };
  console.log('(50° / 95° / 99° percentile / massimo)'); KL.forEach((k, i) => riga(k, st[i]));
  const S = { m: 0, grad: 0, air: 0, max: [0, 0, 0, 0], acc: new Float64Array(NB), becc: new Float64Array(NB), cam: new Float64Array(NB), mira: new Float64Array(NB) }; for (const s of st) { S.m += s.m; S.grad += s.grad; S.air += s.air; for (let i = 0; i < 4; i++) S.max[i] = Math.max(S.max[i], s.max[i]); for (const k in RIS) for (let q = 0; q < NB; q++) S[k][q] += s[k][q]; } riga('TUTTO', S);
  console.log('punti peggiori (celle di 30 m: gravità, x z, fondo, via, cosa):'); const P = [...CELLE.values()].sort((a, b) => b.s - a.s); for (const q of P.slice(0, +opt('top', 25))) console.log(' ', q.s.toFixed(1).padStart(7), q.x.toFixed(1), q.z.toFixed(1), q.c, q.nome, JSON.stringify(q.t));
  console.log('scarpate che toccano chi va in corsia', PAR.size); for (const [mx, mz, nm, hv] of [...PAR.values()].sort((a, b) => b[3] - a[3]).slice(0, 40)) console.log('  parete', hv.toFixed(1), 'm/s', mx.toFixed(1), mz.toFixed(1), nm);
  if (MURI) { console.log('parapetti e pareti in corsia (celle di 12 m)', MUR.size); for (const [mx, mz, nm, hv] of [...MUR.values()].sort((a, b) => b[3] - a[3]).slice(0, +MURI > 1 ? +MURI : 40)) console.log('  muro', hv.toFixed(1), mx.toFixed(1), mz.toFixed(1), nm); }
  if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ R, P: P.slice(0, 400) }));
}
// ---------- gallerie guidate davvero, con gli urti: si entra 120 m prima e si esce 120 m dopo
async function guida() {
  const FONDI = []; for (const t of w.tiles.values()) for (const u of t.tunnels) { const m = u.p.length; if (u.cp && u.cp[0]) FONDI.push([u.p[0], u.p[2]]); if (u.cp && u.cp[1]) FONDI.push([u.p[m - 3], u.p[m - 1]]); }
  let tot = 0, ko = 0; const viste = new Set();
  for (const F of FILE) for (const vs of F.one ? [F.one] : [1, -1]) {
    const c = corsia(F, vs); if (!c) continue; const { X, Z, O, n } = c;
    for (let a = 0; a < n; a++) {
      if (!(O[a][3].fl & 2)) continue; let b = a; while (b + 1 < n && (O[b + 1][3].fl & 2)) b++;
      const e = O[a][3]; let ia = Math.max(0, a - 240), ib = Math.min(n - 4, b + 240); const chiuso = (k) => FONDI.some((q) => Math.hypot(q[0] - X[k], q[1] - Z[k]) < 14); for (let k = ia; k < a + 60 && k < b; k++) if (chiuso(k)) ia = k + 1; for (let k = ib; k > b - 60 && k > a; k--) if (chiuso(k)) ib = k - 1;   // il tubo che esce dal mondo ha un muro di fondo
      let r0 = 1e9; for (let k = Math.max(6, ia); k < Math.min(n - 7, ib); k++) { let d = Math.atan2(X[k + 6] - X[k], Z[k + 6] - Z[k]) - Math.atan2(X[k] - X[k - 6], Z[k] - Z[k - 6]); d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); r0 = Math.min(r0, 3 / Math.max(1e-5, d)); }
      const vm = Math.sqrt(7 * r0); const vv = new Set([130, 160, 200].map((q) => Math.min(q / 3.6, Math.max(8, vm))));
      for (const v of vv) {
        const car = new Car(w), yaw = Math.atan2(X[ia + 1] - X[ia], Z[ia + 1] - Z[ia]); car.place(X[ia], Z[ia], yaw); car.y = w.surfaceAt(X[ia], Z[ia], O[ia][2] + 1.5); if (car.sosta) car.sosta(); car.u = v; car.gear = 5;
        let k = ia, urti = 0, dove = '', aria = 0, dev = 0, amax = 0, y1 = car.y, y2 = car.y, fr = 0; const lim = (ib - ia) * 0.5 / v * 2.2 + 4;
        for (let t = 0; t < lim && k < ib; t += 1 / 60) {
          let bd = 1e9; for (let q = k; q < Math.min(n, k + 30); q++) { const d = Math.hypot(X[q] - car.x, Z[q] - car.z); if (d < bd) { bd = d; k = q; } }
          const la = Math.min(n - 1, k + Math.round((4 + Math.abs(car.u) * 0.35) / 0.5)); let da = Math.atan2(X[la] - car.x, Z[la] - car.z) - car.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
          const sp = Math.abs(car.u), mx = Math.max(0.1, Math.min(0.58, 0.58 - sp * 0.0105)); const st_ = Math.atan(2 * 2.6 * Math.sin(da) / Math.max(4, Math.hypot(X[la] - car.x, Z[la] - car.z))); car.update(1 / 60, { thr: car.u < v ? 1 : 0, brk: car.u > v + 1 ? 0.3 : 0, steer: Math.max(-1, Math.min(1, -st_ / mx)), hand: 0, analog: 1 });
          if (car.air) aria++; for (const ev of car.events) if (ev.t === 'hit') { urti++; if (!dove) dove = 'urto ' + ev.v.toFixed(1) + ' a ' + car.x.toFixed(0) + ',' + car.z.toFixed(0); } car.events.length = 0; if (fr++ > 3) amax = Math.max(amax, Math.abs((car.yS ?? car.y) - 2 * y1 + y2) * 3600 / 9.81); y2 = y1; y1 = car.yS ?? car.y; dev = Math.max(dev, bd);
        }
        tot++; const fine = k >= ib - 1, male = urti || aria || dev > 2 || !fine; if (male) ko++; if (male || opt('tutte')) console.log(male ? 'KO' : 'ok', (e.name || 'galleria').padEnd(28), 'da', X[a].toFixed(0), Z[a].toFixed(0), 'a', (v * 3.6).toFixed(0), 'km/h | urti', urti, '| fotogrammi in aria', aria, '| fuori corsia max', dev.toFixed(1), 'm | acc max', amax.toFixed(2), 'g', fine ? '' : '| NON ARRIVA (x ' + car.x.toFixed(0) + ' z ' + car.z.toFixed(0) + ')', dove);
        viste.add(e.i);
      }
      a = b;
    }
  }
  console.log('passaggi in galleria', tot, 'con problemi', ko, '| tratti di rete', viste.size);
}
