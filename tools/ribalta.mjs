// Ribaltamento (gt72) in Node, con la fisica vera (js/ribalta.js, js/car.js, js/bodies.js) su mondi finti fatti apposta: urti di fianco, spigolate,
// cordoli di traverso, rampe con due ruote, atterraggi storti, cigli, scarpate, scoppi, auto addosso ad altre auto e a muri. Per ogni caso: quante volte si
// ribalta, come finisce, in quanto tempo si ferma, dove; mai un numero che non è un numero, mai sotto terra, mai che schizzi via.
//   node tools/ribalta.mjs [--v maestrale,mulo] [--caso urto] [--guida ORE] [--verboso]      esce con 1 se qualcosa non va
import { specOf, VEH, VEHICLES, root } from './mondo_nodo.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], js = (f) => import(pathToFileURL(path.join(root, 'js', f)).href + VER);
const { Car, DRIVE } = await js('car.js'), B = await js('bodies.js'), Q = await js('ribalta.js'), { RIB } = Q, { applyTune } = await js('tuning.js');
const A = process.argv.slice(2), arg = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, ha = (n) => A.includes('--' + n), DT = 1 / 60, GR = 180 / Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
RIB.spec = specOf; RIB.veicoli = VEHICLES; let seme = 7; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647; Math.random = rnd;
const CHI = arg('v', 'maestrale,pulce,ranocchia,ponente,squalo,bugiarda,beigua,camoscio,pulce_4,mulattiera,mulo,mulo_l,autocarro,corriera').split(','), K = CHI.map((k) => VEH[k]); if (K.some((k) => k === undefined)) throw new Error('veicolo sconosciuto');
const mondo = (f = () => 0, coll = []) => ({ x0: 0, z0: 0, TILE: 240, tiles: new Map(), f, surfaceAt: (x, z, y) => f(x, z, y), groundAt: (x, z) => f(x, z, 1e9), nearColliders: (x, z, r, L = []) => { for (const c of coll) if (!(c.b && c.b.dead)) L.push(c); return L; }, smash: (b) => { b.dead = true; }, smashWall: (c) => { c.w.dead = true; } });
const NO = { thr: 0, brk: 0, steer: 0, hand: 0 };
const libero = (k, x, z, yaw, v = 0, y = 0) => { const q = VEHICLES[k]; return { k, x, z, y, yaw, L: q.L, W: q.W, m: q.m, I: B.inertia(q.m, q.L, q.W) * 1.1, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v, w: 0, pitch: 0, roll: 0, prev: { x, z, yaw } }; };
const auto = (W, k, x, z, yaw, v, tune) => { const S = tune ? applyTune(specOf(k), tune, VEHICLES[k]) : specOf(k), c = new Car(W, S); c.veh = k; c.place(x, z, yaw, 60); c.u = v; let g = 1; while (g < S.gears.length && v / S.r * S.gears[g - 1] * S.final * 9.55 > S.redline * 0.75) g++; c.gear = g; return c; };
let male = 0; const guasti = []; const guasto = (t) => { male++; if (guasti.length < 40) guasti.push(t); };
// segue un veicolo (Car o libero) finché si ferma. Restituisce com'è andata
function segui(W, o, nome, altri = [], T = 20) {
  const car = o.step !== undefined, r = { rib: false, min: 1, t: 0, fine: 'mai', vmax: 0, hmax: 0, dist: 0, nato: '' }; const x0 = o.x, z0 = o.z, y0 = o.y; let v0 = car ? o.speed : Math.hypot(o.vx, o.vz), px = o.x, py = o.y, pz = o.z, pq = null, salto = 0;
  RIB.vicini = (R, L) => { for (const q of altri) if (q !== R.o && Math.hypot(q.x - R.p[0], q.z - R.p[2]) < 9) L.push(q); };
  for (let i = 0; i < T * 60; i++) {
    r.t = i * DT; const R0 = o.rib; if (R0) { r.rib = true; r.nato = R0.perche; }
    if (car) { o.update(DT, { ...NO, brk: o.rib || Math.abs(o.u) < 0.5 ? 0 : 0.8 }); for (const e of o.events) ; o.events.length = 0; } else { o.prev.x = o.x; o.prev.z = o.z; o.prev.yaw = o.yaw; if (o.rib) Q.passo(o.rib, W, DT); else if (!Q.causa(o, W)) { B.slide(o, DT, 1); B.pushOut(o, W); const g = W.surfaceAt(o.x, o.z, o.y + 0.5); o.y += (g - o.y) * Math.min(1, DT * 12); } }
    for (const q of altri) { if (q.fisso) continue; const P = car ? B.carBody(o, {}) : o, C = Math.abs(q.y - o.y) < 1.8 && B.contact(P, q, o.prev, q.prev); if (C) { B.separate(P, q, C); B.impulse(P, q, C, 0.12, 0.35); if (car) B.carWrite(o, P); } q.prev.x = q.x; q.prev.z = q.z; q.prev.yaw = q.yaw; if (q.rib) Q.passo(q.rib, W, DT); else if (!Q.causa(q, W)) B.slide(q, DT, 1); }
    const R = o.rib; if (R) { r.min = Math.min(r.min, R.su); const v = Math.hypot(R.v[0], R.v[1], R.v[2]); r.vmax = Math.max(r.vmax, v); r.hmax = Math.max(r.hmax, R.p[1] - W.groundAt(R.p[0], R.p[2])); r.wmax = Math.max(r.wmax || 0, Math.hypot(R.w[0], R.w[1], R.w[2])); }
    if (![o.x, o.y, o.z, o.yaw].every(Number.isFinite)) { guasto(nome + ': numeri rotti'); r.fine = 'rotto'; break; }
    const yb = o.rib ? o.rib.p[1] - 0.5 : o.y, g = W.surfaceAt(o.x, o.z, yb + 1.2); if (yb < g - 0.55 && Math.abs(W.f(o.x + 0.6, o.z, o.y + 1) - W.f(o.x - 0.6, o.z, o.y + 1)) + Math.abs(W.f(o.x, o.z + 0.6, o.y + 1) - W.f(o.x, o.z - 0.6, o.y + 1)) < 0.4) { r.sotto = (r.sotto || 0) + 1; if (r.sotto === 20) guasto(`${nome}: sotto terra di ${(g - yb).toFixed(2)} m`); }
    const d = Math.hypot(o.x - px, o.z - pz), vq = car ? o.speed : Math.hypot(o.vx, o.vz); if (d > Math.max(vq, v0) * DT + 0.45) { salto = Math.max(salto, d - vq * DT); if (ha('traccia')) console.log(nome, 'fotogramma', i, 'scatto', num(d, 2), 'v', num(v0), num(vq), 'corpo', !!R0, !!o.rib, R0 && num(R0.su, 2), 'n', R0 && R0.n); } px = o.x; pz = o.z; v0 = vq;
    if (R0 && !o.rib) r.ruote = i * DT; if ((o.rib ? o.rib.fermo : vq < 0.25) && i > 20 && !(car && o.air)) { if (++r.fermi > 25 || !r.fermi) { if (!r.fermi) r.fermi = 1; else break; } } else r.fermi = 0;
  }
  if (salto > 0.6) guasto(`${nome}: scatto di ${salto.toFixed(2)} m`); r.dist = Math.hypot(o.x - x0, o.z - z0); if (r.hmax > 9 + Math.abs(y0)) guasto(`${nome}: schizzata a ${r.hmax.toFixed(1)} m`); if (r.fine !== 'rotto') r.fine = o.rib ? (!o.rib.fermo ? 'mai ferma' : o.rib.su < -0.6 ? 'tetto' : o.rib.su < 0.55 ? 'fianco' : 'ruote') : 'ruote'; if (r.fine === 'mai ferma') guasto(`${nome}: non si ferma (su ${o.rib.su.toFixed(2)}, v ${Math.hypot(...o.rib.v).toFixed(2)}, w ${Math.hypot(...o.rib.w).toFixed(2)})`);
  r.giro = o.rib ? o.rib.su : 1; if (o.rib) Q.muore(o.rib); for (const q of altri) if (q.rib) { r.altro = q.rib.su; Q.muore(q.rib); } return r;
}
const num = (v, n = 1) => (Number.isFinite(v) ? v.toFixed(n) : '--'), sg = (r) => (!r.rib ? '  .  ' : r.min > 0.55 ? ' alza' : ({ tetto: 'TETTO', fianco: 'FIANC', ruote: ' GIRA', 'mai ferma': '?????', rotto: 'ROTTO' })[r.fine]);
// casi: [nome, valori, titolo dei valori, (k, valore) → [mondo, veicolo, altri]]
const CASI = {
  urto: ['urto di fianco a metà, da ferma, da una berlina che va a … km/h', [40, 60, 80, 100, 130, 160, 200], (k, v) => { const W = mondo(), q = libero(k, 0, 0, 0), a = libero(VEH.ponente, -9, 0.2, Math.PI / 2, v / 3.6); return [W, q, [a]]; }],
  camion: ['lo stesso da un camion (6 t)', [40, 60, 80, 100, 130], (k, v) => { const W = mondo(), q = libero(k, 0, 0, 0), a = libero(VEH.autocarro, -11, 0.2, Math.PI / 2, v / 3.6); return [W, q, [a]]; }],
  spigolo: ['urto sul retro della fiancata, in corsa a 50, da una berlina a …', [60, 80, 100, 130, 160, 200], (k, v) => { const W = mondo(), q = libero(k, 0, 0, 0, 14), a = libero(VEH.ponente, -9, 9 * 14 / (v / 3.6) - 1.6, Math.PI / 2, v / 3.6); return [W, q, [a]]; }],
  cordolo: ['cordolo di 14 cm preso scivolando di traverso a …', [20, 30, 40, 50, 70, 90, 120], (k, v) => { const W = mondo((x) => (x > 6 ? 0.14 : 0)), c = auto(W, k, 0, 0, 0, 0); c.v = v / 3.6; c.botta = 0.9; return [W, c, []]; }],
  erba: ['di traverso sull\'erba a …', [40, 60, 80, 100, 130, 160], (k, v) => { const W = mondo(), c = auto(W, k, 0, 0, 0, 0); c.v = v / 3.6; c.botta = 0.9; W.erba = true; return [W, c, []]; }],
  rampa: ['rampa di 2 m con le sole ruote di un lato a …', [30, 40, 60, 80, 110, 140, 180], (k, v) => { const W = mondo((x, z, y) => { const h = x > 0 && x < 4.6 && z > 12 && z < 18.5 ? (z - 12) / 6.5 * 2 : 0; return h < (y ?? 1e9) + 0.7 ? h : 0; }), c = auto(W, k, 0.1, 0, 0, v / 3.6); return [W, c, []]; }],
  salto: ['atterraggio storto: volo di 3 m verso un prato inclinato di lato di … gradi, a 80 km/h', [10, 20, 30, 40, 50], (k, v) => { const t = Math.tan(v / GR), W = mondo((x) => clamp((x + 6) * t, 0, 12)), c = auto(W, k, 0, 0, 0, 22); c.y = W.f(0) + 3; c.air = true; return [W, c, []]; }],
  dritto: ['caduta da 4 m atterrando dritta, in piano, a …', [30, 80, 140, 200], (k, v) => { const W = mondo(), c = auto(W, k, 0, 0, 0, v / 3.6); c.y = 4; c.air = true; return [W, c, []]; }],
  ciglio: ['giù da un muro di 3 m, ad angolo, a …', [8, 15, 25, 40, 60, 90], (k, v) => { const W = mondo((x) => (x < 5 ? 3 : 0)), c = auto(W, k, 0, 0, Math.PI / 4, v / 3.6); return [W, c, []]; }],
  scarpata: ['giù per una scarpata di 45 gradi alta 8 m, presa di traverso (25 gradi), a …', [20, 40, 60, 90, 120], (k, v) => { const W = mondo((x) => (x < 5 ? 8 : x > 13 ? 0 : 8 - (x - 5))), c = auto(W, k, 0, 0, 25 / GR, v / 3.6); return [W, c, []]; }],
  scoppio: ['scoppio vicino, spinta (m/s verso l\'alto) …', [3, 5, 7], (k, v) => { const W = mondo(), c = libero(k, 0, 0, 0.3); Q.scoppio(c, 4, v, 1, 4); return [W, c, []]; }],
  muro: ['ruzzolando contro un muro e un palo, scoppio da …', [5, 7], (k, v) => { const W = mondo(undefined, [{ r: [6, -20, 8, -20, 8, 20, 6, 20], bb: [6, -20, 8, 20], y1: 6 }, { c: [3.4, 2.4, 0.2], y0: 0, y1: 7 }]), c = libero(k, 0, 0, 0.3); Q.scoppio(c, 12, v, 5, 4); return [W, c, []]; }],
  addosso: ['ruzzolando addosso a due auto ferme, scoppio da …', [5, 7], (k, v) => { const W = mondo(), c = libero(k, 0, 0, 0.3), a = libero(VEH.ponente, 6, 1, 0.1), b = libero(VEH.beigua, 9.5, -1, 1.2); Q.scoppio(c, 11, v, 2, 5); return [W, c, [a, b]]; }],
};
if (ha('forme')) { for (const k of K) { const F = Q.forma(k, VEHICLES[k], specOf(k)); console.log(VEHICLES[k].n.padEnd(18), 'm', F.m, 'h', num(F.h, 2), 't/h', num(F.ssf, 2), 'giro che la rovescia', num(F.wr, 2), 'velocità critica', num(F.vc, 1), 'punti', F.n); } }
const TOT = { n: 0, rib: 0, rov: 0, t: [], q: { tetto: 0, fianco: 0, ruote: 0 } }, uno = arg('caso', '');
for (const [n, [tit, V, fa]] of Object.entries(CASI)) {
  if (uno && !uno.split(',').includes(n)) continue; console.log('\n' + n.toUpperCase() + ': ' + tit + '\n' + ''.padEnd(20) + V.map((v) => String(v).padStart(7)).join('')); 
  for (const k of K) {
    const R = V.map((v) => { const [W, o, al] = fa(k, v); RIB.molle = W.erba ? () => true : null; const r = segui(W, o, `${n} ${VEHICLES[k].n} ${v}`, al); TOT.n++; if (r.rib) TOT.rib++; if (r.min < 0.4) { TOT.rov++; TOT.t.push(r.t); TOT.q[r.fine === 'mai ferma' ? 'fianco' : r.fine]++; } return r; });
    console.log(VEHICLES[k].n.slice(0, 19).padEnd(20) + R.map((r) => sg(r).padStart(7)).join('') + (ha('verboso') ? '   ' + R.map((r) => (r.rib ? `${num(r.t)}s ${num(r.dist, 0)}m h${num(r.hmax)} w${num(r.wmax)}` : '')).join(' | ') : ''));
  }
}
TOT.t.sort((a, b) => a - b); if (TOT.n) console.log(`\n${TOT.n} casi: ${TOT.rib} con le ruote che si alzano, ${TOT.rov} ribaltamenti (sul tetto ${TOT.q.tetto}, su un fianco ${TOT.q.fianco}, tornate sulle ruote ${TOT.q.ruote}); fermi in ${num(TOT.t[TOT.t.length >> 1])} s di mediana, ${num(TOT.t[TOT.t.length - 1])} al massimo`);
if (ha('dondolo')) {   // dal tetto e dal fianco: tenendo da una parte, a ritmo, senza far niente
  console.log('\nDONDOLO: secondi per tornare sulle ruote (- = non ci riesce in 25 s). Dal tetto: fermo, tenendo da una parte, a ritmo | dal fianco: idem | spinta a mano');
  for (const k of K) { const O = []; for (const a of [Math.PI, Math.PI / 2, -1]) for (const m of a < 0 ? ['mano', 'manof'] : ['niente', 'tieni', 'ritmo']) {
    const W = mondo(), c = auto(W, k, 0, 0, 0.4, 0); Q.nasce(c, 'prova'); const R = c.rib, ang = a < 0 ? (m === 'mano' ? Math.PI : -Math.PI / 2) : a; R.q.setFromAxisAngle({ x: Math.sin(0.4), y: 0, z: Math.cos(0.4) }, ang); R.q.multiply(R.q0); R.p[1] = 1.4; R.p0.set(R.p); R.q0.copy(R.q); let t = 0, st = 1, tt = 0, pw = 0, fr = 0;
    for (; t < 25 && c.rib; t += DT) { const M = R.R, w = R.w[0] * M[6] + R.w[1] * M[7] + R.w[2] * M[8]; if (t > 2.5) { if (m === 'mano' || m === 'manof') { if (!R.spinta && R.su < 0.6) Q.spingi(R, c.x + 2, c.z + 1); } if (m === 'ritmo') { tt += DT; if (tt > 0.25 && w * pw < 0 && Math.sign(w) !== st) { st = -st; tt = 0; } else if (tt > 1) { st = -st; tt = 0; } pw = w; } } c.update(DT, { ...NO, steer: t < 2.5 || m === 'niente' || a < 0 ? 0 : m === 'tieni' ? 1 : st }); c.events.length = 0; }
    O.push((c.rib ? '-' : num(t - 2.5)).padStart(6)); if (c.rib) Q.muore(c.rib); if (a < 0 && O[O.length - 1].trim() === '-') guasto('spinta a mano ' + VEHICLES[k].n); } console.log(VEHICLES[k].n.slice(0, 19).padEnd(20) + O.join('')); }
}
const ORE = +arg('guida', 0); if (ORE) {   // guida cattiva su asfalto piano: mai una ruota in aria, e gli stessi numeri con il ribaltamento spento
  let nati = 0, dif = 0, n = 0; const T = ORE * 3600; for (let i = 0; n * 60 < T; i++, n++) { const k = K[i % K.length], S = specOf(k), tune = i % 3 === 2 && !VEHICLES[k].big ? { tur: 2, nos: 1, dri: 2, ste: 1, gom: 2, fre: 2 } : null, W = mondo(), D = Object.keys(DRIVE), cc = [0, 1].map(() => { const c = auto(W, k, 0, 0, 0, 0, tune); c.drive = DRIVE[D[i % D.length]] || c.drive; c.assist = i % 2 === 0; return c; }), I = { ...NO }; const s0 = seme;
    for (let q = 0; q < 2; q++) { seme = s0; RIB.acceso = q === 0; const c = cc[q], n0 = RIB.nati; for (let t = 0; t < 3600; t++) { if (t % 19 === 0) { const a = rnd(); I.thr = a < 0.75 ? 1 : 0; I.brk = a > 0.85 ? 1 : 0; I.steer = rnd() < 0.25 ? 0 : rnd() < 0.8 ? Math.sign(rnd() - 0.5) : rnd() * 2 - 1; I.hand = rnd() < 0.15 ? 1 : 0; I.nos = rnd() < 0.4 ? 1 : 0; } c.update(DT, I); c.events.length = 0; } nati += RIB.nati - n0; if (c.rib) Q.muore(c.rib); } const [a, b] = cc; if (a.x !== b.x || a.z !== b.z || a.yaw !== b.yaw || a.u !== b.u || a.bodyRoll !== b.bodyRoll) dif++; }
  RIB.acceso = true; console.log(`\nGUIDA CATTIVA su asfalto piano: ${n} minuti (${(n / 60).toFixed(1)} ore) con ${K.length} veicoli, di serie ed elaborati: ribaltamenti ${nati}, percorsi diversi da quelli senza ribaltamento ${dif}`); if (nati || dif) guasto('guida su asfalto piano');
}
console.log(male ? `\n${male} cose non vanno:\n  ` + guasti.join('\n  ') : '\nTutto a posto'); process.exit(male ? 1 : 0);
