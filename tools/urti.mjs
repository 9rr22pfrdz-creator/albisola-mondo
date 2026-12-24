// Urti tipo in piano (gt63), con la fisica vera (js/car.js, js/bodies.js) e senza mondo: muro a 30, 60 e 90 gradi, frontale, laterale,
// tamponamento fra veicoli di massa diversa.  node tools/urti.mjs [--radice DIR]     (--radice: un'altra versione, per il confronto)
import path from 'node:path'; import fs from 'node:fs'; import { registerHooks } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const A = process.argv.slice(2), i0 = A.indexOf('--radice'), RAD = path.resolve(i0 < 0 ? path.join(path.dirname(fileURLToPath(import.meta.url)), '..') : A[i0 + 1]);
registerHooks({ resolve: (s, c, n) => s === 'three' ? { url: pathToFileURL(path.join(RAD, 'vendor/three.module.min.js')).href, format: 'module', shortCircuit: true } : n(s, c), load: (u, c, n) => n(u, u.startsWith('file:') && /\/(js|vendor)\//.test(u) ? { ...c, format: 'module' } : c) });
const V = (fs.readFileSync(path.join(RAD, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], js = (f) => import(pathToFileURL(path.join(RAD, 'js', f)).href + V);
globalThis.window = globalThis; globalThis.document = { createElement: () => ({ getContext: () => null, style: {} }) }; globalThis.location = { search: '' }; globalThis.matchMedia = () => ({ matches: false });
const { Car } = await js('car.js'), B = await js('bodies.js'), { specOf, VEHICLES } = await js('vehicles.js');
const muri = [], W = { x0: 0, z0: 0, TILE: 200, tiles: new Map(), groundAt: () => 0, surfaceAt: () => 0, nearColliders: (x, z, r, L) => { if (L) { L.push(...muri); return L; } return muri; }, smash() { }, smashWall() { } };
const NO = { thr: 0, brk: 0, steer: 0, hand: 0 }, km = (v) => (v * 3.6).toFixed(0), gr = (a) => (Math.atan2(Math.sin(a), Math.cos(a)) * 57.3).toFixed(0), P = (s, n) => String(s).padEnd(n), DT = 1 / 60;
console.log('MURO: velocità prima → dopo 0,3 s (km/h) | rimbalzo | muso girato | giro massimo (gradi/s) | sussulto muso, fianco (gradi) | gas tenuto: velocità dopo 1,5 s | urti segnalati');
for (const k of [0, 1, 39]) for (const v of [30, 60, 110]) for (const a of [10, 30, 60, 90]) {
  const S = specOf(k), one = (thr) => {
    muri.length = 0; muri.push({ r: [-300, 0, 300, 0, 300, 20, -300, 20], bb: [-300, 0, 300, 20] }); const c = new Car(W, S), y = (90 - a) / 57.2958, d = S.L / 2 + 3; c.place(-Math.sin(y) * d - 0, -Math.cos(y) * d - 0.6, y); c.u = v / 3.6; c.gear = 3; let t0 = -1, w = 0, back = 0, ev = [], p = 0, r = 0, R = {};
    for (let t = 0; t < 150; t++) { c.update(DT, { ...NO, thr }); for (const e of c.events) if (e.t === 'hit') { ev.push(e.v.toFixed(0)); if (t0 < 0) t0 = t; } c.events.length = 0; if (t0 < 0) continue; w = Math.max(w, Math.abs(c.r)); const vz = Math.cos(c.yaw) * c.u - Math.sin(c.yaw) * c.v; back = Math.max(back, -vz); p = Math.max(p, Math.abs(c.pitch)); r = Math.max(r, Math.abs(c.roll)); if (t === t0 + 18) { R.v = c.speed; R.y = c.yaw; } if (t === t0 + 90) { R.v2 = c.speed; break; } }
    return { ...R, w, back, ev, p, r, y0: y };
  }, L = one(0), G = one(1);
  console.log(P(VEHICLES[k].n, 14), P(v + ' km/h ' + a + '°', 13), P(v + ' → ' + km(L.v), 11), '|', P(km(L.back), 3), '|', P(gr(L.y - L.y0), 4), '|', P((L.w * 57.3).toFixed(0), 4), '|', P((L.p * 57.3).toFixed(1), 4), P((L.r * 57.3).toFixed(1), 4), '|', P(km(G.v2), 4), '|', L.ev.join(' '));
}
console.log('\nFRA VEICOLI (il primo è il mio): velocità prima e dopo 0,25 s | cambio di velocità | giro massimo (gradi/s) | dove finiscono fermi (m, gradi)');
muri.length = 0; const corpo = (k, x, z, yaw, v) => { const q = VEHICLES[k]; return { x, z, y: 0, yaw, L: q.L, W: q.W, m: q.m, I: B.inertia(q.m, q.L, q.W), vx: Math.sin(yaw) * v / 3.6, vz: Math.cos(yaw) * v / 3.6, w: 0, prev: { x, z, yaw } }; };
for (const [n, k1, v1, k2, x2, dz, yaw2, v2] of [
  ['frontale 50+50', 0, 50, 0, 0, 14, Math.PI, 50], ['frontale di spigolo 50+50', 0, 50, 0, 1, 14, Math.PI, 50], ['camion 60 contro utilitaria ferma', 39, 60, 1, 0, 12, Math.PI, 0], ['utilitaria 60 contro camion fermo', 1, 60, 39, 0, 12, Math.PI, 0], ['utilitaria 60 contro camion 50', 1, 60, 39, 0, 16, Math.PI, 50],
  ['laterale al centro 60', 0, 60, 1, 0, 10, Math.PI / 2, 0], ['laterale sul retro 60', 0, 60, 1, -1.5, 10, -Math.PI / 2, 0], ['camion 50 sul fianco di utilitaria', 39, 50, 1, -1.1, 10, -Math.PI / 2, 0], ['tamponamento 70 su 30', 0, 70, 5, 0, 10, 0, 30], ['tamponamento spostato 90', 0, 90, 1, 0.8, 10, 0, 0], ['camion 70 tampona utilitaria', 39, 70, 1, 0.5, 11, 0, 20]]) {
  const c = new Car(W, specOf(k1)), q = corpo(k2, x2, dz, yaw2, v2); c.place(0, 0, 0); c.u = v1 / 3.6; c.gear = 3; let t0 = -1, r1 = 0, r2 = 0, PB = {}; const V0 = {}, D = {}; let ang1 = 0, ang2 = yaw2;
  for (let t = 0; t < 480; t++) {
    c.update(DT, t0 < 0 ? NO : { ...NO, brk: 0 }); c.events.length = 0; q.prev.x = q.x; q.prev.z = q.z; q.prev.yaw = q.yaw; if (t0 >= 0 || v2 === 0) B.slide(q, DT, t0 >= 0 ? 1 : 0); else { q.x += q.vx * DT; q.z += q.vz * DT; }
    B.carBody(c, PB); const C = B.contact(PB, q, c.prev, q.prev); if (C) { if (t0 < 0) { t0 = t; V0.a = [PB.vx, PB.vz]; V0.b = [q.vx, q.vz]; } B.separate(PB, q, C); B.impulse(PB, q, C, 0.12, 0.35); B.carWrite(c, PB); }
    if (t0 >= 0) { r1 = Math.max(r1, Math.abs(c.r)); r2 = Math.max(r2, Math.abs(q.w)); } if (t0 >= 0 && t === t0 + 15) { D.a = [Math.sin(c.yaw) * c.u + Math.cos(c.yaw) * c.v, Math.cos(c.yaw) * c.u - Math.sin(c.yaw) * c.v]; D.b = [q.vx, q.vz]; }
  }
  const h = Math.hypot, f = (o) => `${o.x.toFixed(1)},${o.z.toFixed(1)}`; console.log(P(n, 36), P(VEHICLES[k1].n + ' ' + km(h(...V0.a)) + ' → ' + km(h(...D.a)), 24), P(VEHICLES[k2].n + ' ' + km(h(...V0.b)) + ' → ' + km(h(...D.b)), 24), '| Δv', P(km(h(V0.a[0] - D.a[0], V0.a[1] - D.a[1])) + ' / ' + km(h(V0.b[0] - D.b[0], V0.b[1] - D.b[1])), 10), '| giro', P((r1 * 57.3).toFixed(0) + ' / ' + (r2 * 57.3).toFixed(0), 11), '|', f(c), gr(c.yaw - ang1) + '°', '/', f(q), gr(q.yaw - ang2) + '°');
}
