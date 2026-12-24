// Scarpate accanto alla strada (gt63): il mondo vero (tools/mondo_nodo.mjs) e la fisica vera (js/car.js). Cerca in tutta la mappa le
// pareti di terreno ripide vicino alle carreggiate, anche raccordate, ne sceglie qualche centinaio ben distribuite e ci lancia contro
// veicoli diversi a 10-90 gradi e a 40-200 km/h. Guarda quanto si sale sopra la strada, i voli, la velocità verticale, chi resta incastrato.
//   node tools/pendii.mjs [--radice DIR] [--parte 1/3] [--n 320] [--json f] [--top 20] [--uno x,z]
//   --strade   invece dei lanci: percorre tutte le corsie delle strade (non gallerie né ponti ferroviari) e conta dove la regola delle pareti
//              fermerebbe chi guida al centro della corsia · --rampe  i salti unici, presi dritti a 60, 90, 120 e 160 km/h
//   --unisci a.json,b.json   somma i risultati delle parti
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true; };
const log = console.log, RAD = path.resolve(opt('radice', path.join(path.dirname(fileURLToPath(import.meta.url)), '..'))), pc = (L, p) => L.length ? [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(L.length * p))] : 0;
const riassunto = (R) => {
  log('lanci', R.length, '| pareti', new Set(R.map((r) => r.i)).size);
  for (const [n, f] of [['tutti', () => true], ['40 km/h', (r) => r.k === 40], ['80', (r) => r.k === 80], ['120', (r) => r.k === 120], ['200', (r) => r.k === 200], ['10-25 gradi', (r) => r.a <= 25], ['45-90', (r) => r.a >= 45], ['parete 35-45', (r) => r.g < 45], ['45-60', (r) => r.g >= 45 && r.g < 60], ['oltre 60', (r) => r.g >= 60]]) {
    const S = R.filter(f), h = S.map((r) => r.h), v = S.map((r) => r.su), y = S.map((r) => r.vy), sw = (L, q) => L.filter((x) => x > q).length;
    log(n.padEnd(13), String(S.length).padStart(5), '| sopra la strada: metà', pc(h, 0.5).toFixed(1), '95%', pc(h, 0.95).toFixed(1), 'max', pc(h, 1).toFixed(1), '| slancio in volo (sopra il punto di stacco): 95%', pc(v, 0.95).toFixed(1), 'max', pc(v, 1).toFixed(1), 'oltre 2 m', sw(v, 2), 'oltre 10 m', sw(v, 10), '| vy max', pc(y, 1).toFixed(1), '| incastrati', S.filter((r) => r.st).length);
  }
  for (const r of [...R].sort((a, b) => b.su - a.su).slice(0, +opt('top', 12))) log('  slancio', r.su.toFixed(1), 'dal suolo', r.volo.toFixed(1), 'sopra la strada', r.h.toFixed(1), 'vy', r.vy.toFixed(1), 'vel', r.k, 'ang', r.a, 'parete', r.g, r.v, r.x, r.z, r.via, r.r ? 'rampa del terreno ' + r.r : '');
  for (const r of R.filter((q) => q.st).slice(0, +opt('top', 12))) log('  incastrato', r.x, r.z, 'vel', r.k, 'ang', r.a, 'parete', r.g, r.v, r.via, 'fermo a', r.fx, r.fz);
};
if (opt('unisci')) { riassunto(opt('unisci').split(',').flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')))); process.exit(); }
console.log = () => {}; console.warn = () => {};
const { apri, Car, specOf, VEHICLES } = await import(pathToFileURL(path.join(RAD, 'tools/mondo_nodo.mjs')).href), M = apri(path.join(RAD, 'data')), W = M.world, net = M.J('net.json'); console.log = log;
W.smash = (b) => { b.dead = true; }; W.smashWall = (c) => { c.w.dead = true; };
const [PA, PN] = String(opt('parte', '1/1')).split('/').map(Number), carico = (x, z, r = 2) => M.attorno(x, z, r), S0 = JSON.parse(fs.readFileSync(path.join(RAD, 'data/meta.json')));
// quote di tutti i riquadri (solo quelle) per cercare le pareti senza costruire il mondo
const HT = new Map(), quota = (x, z) => { const i = Math.floor((x - S0.x0) / S0.tile), j = Math.floor((z - S0.z0) / S0.tile), t = HT.get(i + '_' + j); if (!t) return NaN; const C = Math.round(S0.tile / S0.gs), n = C + 1, a = (x - t.ox) / S0.gs, b = (z - t.oz) / S0.gs, i0 = Math.min(C - 1, Math.floor(a)), j0 = Math.min(C - 1, Math.floor(b)), f = a - i0, g = b - j0, h = t.h, p = h[j0 * n + i0], q = h[j0 * n + i0 + 1], r = h[(j0 + 1) * n + i0], s = h[(j0 + 1) * n + i0 + 1]; return (f + g <= 1 ? p + (q - p) * f + (r - p) * g : s + (r - s) * (1 - f) + (q - s) * (1 - g)) / 20; };
const leggi = () => { for (const [i, j] of S0.tiles) { const d = JSON.parse(fs.readFileSync(path.join(RAD, 'data/t', i + '_' + j + '.json'), 'utf8')); HT.set(i + '_' + j, { ox: d.ox, oz: d.oz, h: d.h }); } };
const GR = 180 / Math.PI;
function pareti(N) {
  leggi(); const C = new Map();
  for (const e of net.edges) {
    if (e[7] & 6) continue; const p = e[9], hw = e[4];   // né gallerie né ponti
    for (let k = 0, resto = 0; k + 5 < p.length; k += 3) {
      const ax = p[k], az = p[k + 1], dx = p[k + 3] - ax, dz = p[k + 4] - az, L = Math.hypot(dx, dz); if (L < 0.1) continue; const tx = dx / L, tz = dz / L;
      let s = resto; for (; s < L; s += 8) for (const lato of [1, -1]) {
        const x = ax + tx * s, z = az + tz * s, nx = -tz * lato, nz = tx * lato, y0 = quota(x, z); if (y0 < 0.3 || y0 !== y0 || Math.abs(y0 - p[k + 2]) > 2) continue;
        let piede = 0, gm = 0, prima = y0; for (let o = 0.5; o < hw + 9; o += 0.5) { const y = quota(x + nx * o, z + nz * o), g = Math.atan((y - prima) / 0.5) * GR; prima = y; if (!piede) { if (g < -20) break; if (g > 35) piede = o; } if (piede && g > gm) gm = g; if (piede && o > piede + 4) break; }
        if (!piede || piede < 1.6) continue; const su = quota(x + nx * (piede + 4), z + nz * (piede + 4)) - y0; if (!(su > 1.8)) continue;
        const pr = quota(x + nx * (piede - 1.2), z + nz * (piede - 1.2)), cl = Math.floor(x / 45) + '_' + Math.floor(z / 45), g = Math.round(gm), q = { x: +(x + nx * piede).toFixed(1), z: +(z + nz * piede).toFixed(1), nx, nz, tx, tz, y0, lat: Math.min(piede, 5), g, su, tondo: pr - y0 > 0.1, via: net.names[e[2]] || '' }, K = cl + (g < 45 ? 'a' : g < 60 ? 'b' : 'c'); if (!C.has(K) || C.get(K).su < su) C.set(K, q);
      }
      resto = s - L;
    }
  }
  const V = [...C.values()], B = [V.filter((q) => q.g < 45), V.filter((q) => q.g >= 45 && q.g < 60), V.filter((q) => q.g >= 60)], O = []; log('scarpate oltre 35 gradi a fianco della strada (una per cella di 45 m)', V.length, '| 35-45', B[0].length, '| 45-60', B[1].length, '| oltre 60', B[2].length, '| raccordate', V.filter((q) => q.tondo).length);
  for (const L of B) { L.sort((a, b) => a.x - b.x || a.z - b.z); const n = Math.min(L.length, Math.round(N / 3)); for (let i = 0; i < n; i++) O.push(L[Math.floor(i * L.length / n)]); }
  O.sort((a, b) => a.x - b.x || a.z - b.z); O.forEach((q, i) => { q.i = i; }); return O;
}
const PROVA = [0, 1, 38, 12, 17, 28, 23, 46, 16, 25, 39, 3, 29, 33], spec = (k) => specOf(k), NIENTE = { thr: 0, brk: 0, steer: 0, hand: 0 };
const mondoAttorno = (x, z) => carico(x, z);   // i riquadri restano: tutta la mappa sono 2,5 GB
const MANOVRA = []; for (const s of [1, -1]) for (let i = 0; i < 8; i++) MANOVRA.push([1, 0, s], [0, 1, -s]);   // stretti fra una scarpata e un muro si esce in più manovre
function lancio(P, ang, kmh, vk) {
  // si parte sulla strada, a 'lat' metri dalla parete, e la si raggiunge con l'angolo voluto (90 = di fronte)
  const s = Math.sin(ang / GR), c = Math.cos(ang / GR), sg = P.i % 2 ? 1 : -1, dx = P.nx * s + P.tx * c * sg, dz = P.nz * s + P.tz * c * sg, S = spec(vk), d = Math.max(P.lat, S.L / 2 + 0.6) / s, car = new Car(W, S);
  car.place(P.x - dx * d, P.z - dz * d, Math.atan2(dx, dz), P.y0 + 0.6); const y0 = car.y; car.u = kmh / 3.6; car.gear = Math.min(3, S.gears ? S.gears.length : 3); let h = 0, volo = 0, vy = 0, colpo = 0, pr = car.y, su = 0, y1 = null;
  for (let t = 0; t < 7 * 60; t++) {
    car.update(1 / 60, t < 80 ? { ...NIENTE, thr: 1 } : { ...NIENTE, brk: car.u > 1 ? 0.6 : 0 }); for (const e of car.events) if (e.t === 'hit') colpo = Math.max(colpo, e.v); car.events.length = 0;
    h = Math.max(h, car.y - y0); vy = Math.max(vy, car.vy); pr = car.y; if (car.air) { if (y1 === null) y1 = pr; su = Math.max(su, car.y - y1); volo = Math.max(volo, car.y - W.surfaceAt(car.x, car.z, car.y)); } else y1 = null; if (car.air) ; else if (t > 100 && car.speed < 0.3 && car.vy > -0.1) break;
    if (!W.tileAt(car.x, car.z)) break;
  }
  // si muove ancora? marcia avanti e indietro, sterzando
  const fx = car.x, fz = car.z; let mosso = 0; if (W.tileAt(fx, fz) && !car.inWater && !S.pedal) for (const [thr, brk, st] of [[1, 0, 0], [0, 1, 0], [1, 0, 1], [0, 1, 1], [1, 0, -1], [0, 1, -1], ...MANOVRA]) { for (let t = 0; t < 110 && mosso < 2.5; t++) { car.update(1 / 60, { thr, brk, steer: st, hand: 0 }); car.events.length = 0; mosso = Math.max(mosso, Math.hypot(car.x - fx, car.z - fz)); } if (mosso >= 2.5) break; } else mosso = 9;
  return { P, i: P.i, x: P.x, z: P.z, g: P.g, via: P.via, a: ang, k: kmh, v: VEHICLES[vk].n, h: +h.toFixed(2), volo: +volo.toFixed(2), su: +su.toFixed(2), vy: +vy.toFixed(1), colpo: +colpo.toFixed(1), st: mosso < 2.5, fx: +fx.toFixed(1), fz: +fz.toFixed(1) };
}
if (opt('uno')) { const [x, z] = opt('uno').split(',').map(Number), L = pareti(1e6).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; log(L); mondoAttorno(L.x, L.z); const R = []; for (const a of [10, 25, 45, 70, 90]) for (const k of [40, 80, 120, 200]) for (const v of [0, 1, 17, 39, 28]) R.push(lancio(L, a, k, v)); riassunto(R); }
else if (opt('strade')) strade(); else if (opt('rampe')) rampe();
else {
  const P = pareti(+opt('n', 320)), m = P.slice(Math.floor(P.length * (PA - 1) / PN), Math.floor(P.length * PA / PN)), R = [], T = Date.now(); let nv = 0;
  for (const q of m) { mondoAttorno(q.x, q.z); nv = q.i; for (const a of [10, 25, 45, 70, 90]) for (const k of [40, 80, 120, 200]) R.push(lancio(q, a, k, PROVA[nv++ % PROVA.length])); }
  log('scelte', P.length, 'parte', PA + '/' + PN, m.length, 'in', ((Date.now() - T) / 1000).toFixed(0), 's'); riassunto(R); if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(R));
}
// tutte le corsie: l'auto è portata sul binario al centro della corsia; dove la parete la toccherebbe, si segna
function strade() {
  const E = net.edges.map((e, i) => [i, e]).filter(([, e]) => !(e[7] & 2)).sort((a, b) => a[1][9][0] - b[1][9][0]), m = E.slice(Math.floor(E.length * (PA - 1) / PN), Math.floor(E.length * PA / PN)); let km = 0, n = 0, volte = 0; const D = new Map(), G = {};
  for (const [, e] of m) {
    const p = e[9], hw = e[4]; for (const vs of e[5] ? [1] : [1, -1]) {
      const off = e[5] ? 0 : Math.min(hw * 0.5, 1.7, Math.max(0, hw - 1)); let car = null;
      for (let q = 0; q + 5 < p.length; q += 3) {
        const k = vs > 0 ? q : p.length - 6 - q, ax = vs > 0 ? p[k] : p[k + 3], az = vs > 0 ? p[k + 1] : p[k + 4], ay = vs > 0 ? p[k + 2] : p[k + 5], bx = vs > 0 ? p[k + 3] : p[k], bz = vs > 0 ? p[k + 4] : p[k + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.2) continue;
        const tx = (bx - ax) / L, tz = (bz - az) / L; if (q % 60 === 0) mondoAttorno(ax, az);
        for (let s = 0; s < L; s += 0.7) {
          const x = ax + tx * s - tz * off, z = az + tz * s + tx * off; if (!car) { car = new Car(W, spec(0)); car.place(x, z, 0, ay + 0.8); }
          car.x = x; car.z = z; car.yaw = Math.atan2(tx, tz); car.y = W.surfaceAt(x, z, car.y, 0.7); if (Math.abs(car.y - (ay + ((vs > 0 ? p[k + 5] : p[k + 2]) - ay) * s / L)) > 1) car.y = W.surfaceAt(x, z, ay + 0.8); car.air = false; car.u = 10; car.v = car.r = 0; km += 0.7; n++;
          const f = W.surfaceAt(x + tx * 1.3, z + tz * 1.3, car.y, 0.7), b = W.surfaceAt(x - tx * 1.3, z - tz * 1.3, car.y, 0.7), g = Math.floor(Math.abs(Math.atan((f - b) / 2.6)) * GR / 5) * 5; G[g] = (G[g] || 0) + 1;
          if (car.pareti && car.pareti(1 / 120)) { volte++; const c = Math.floor(x / 12) + '_' + Math.floor(z / 12), v = +car.events.reduce((m, e) => Math.max(m, e.t === 'hit' ? e.v : 0), 0).toFixed(1); if (!D.has(c) || D.get(c)[3] < v) D.set(c, [+x.toFixed(1), +z.toFixed(1), net.names[e[2]] || '', v, e[3], hw, e[7], car.y - ay, e[0], +off.toFixed(2)].concat(car.par ? [car.par.P.nx * tx + car.par.P.nz * tz, car.par.P.nx * -tz + car.par.P.nz * tx, car.par.P.g, car.par.P.pen, car.par.P.su].map((q) => +(q || 0).toFixed(2)) : [])); } car.events.length = 0;
        }
      }
    }
  }
  log('corsie', (km / 1000).toFixed(0), 'km | sfiorate', D.size, '| fermerebbero chi va a 36 km/h (urto oltre 1,5 m/s)', [...D.values()].filter((q) => q[3] > 1.5).length, '|', volte, 'passi su', n, '| pendenza lungo la corsia (gradi)', JSON.stringify(G)); for (const q of [...D.values()].sort((a, b) => b[3] - a[3]).slice(0, +opt('top', 40))) log('  ', JSON.stringify(q)); if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify([...D.values()]));
}
function rampe() {
  const J = M.J('attivita.json'), [L, w, H] = J.ramp || [6.5, 4.6, 2], O = [];
  for (const [i, j] of J.jumps.entries()) {
    mondoAttorno(j.x, j.z); const r = W.addRamp({ x: j.x, z: j.z, a: j.a, L, W: w, H, y: null, i }); let y = -1e9; for (const b of [-w / 2, 0, w / 2]) y = Math.max(y, W.groundAt(j.x + r.dz * b, j.z - r.dx * b)); r.y = y + 0.02;
    for (const vk of [0, 28]) for (const k of [60, 90, 120, 160]) { const car = new Car(W, spec(vk)); car.place(j.x - r.dx * 14, j.z - r.dz * 14, j.a, y + 1); car.u = k / 3.6; car.gear = 3; let d = 0, x0 = 0, z0 = 0, su = 0, col = 0, was = false, t = 0; for (; t < 360; t++) { car.update(1 / 60, { ...NIENTE, thr: car.air ? 0 : 0.6 }); for (const e of car.events) if (e.t === 'hit' && !d) col = Math.max(col, e.v); car.events.length = 0; if (car.air && !was) { x0 = car.x; z0 = car.z; } if (car.air) su = Math.max(su, car.y - y); if (!car.air && was) { d = Math.hypot(car.x - x0, car.z - z0); if (d > 3) break; } was = car.air; } O.push([i, vk, k, +d.toFixed(1), +su.toFixed(1), +col.toFixed(1)]); }
  }
  for (const k of [60, 90, 120, 160]) { const S = O.filter((o) => o[2] === k); log(k, 'km/h: lunghezza media', (S.reduce((a, o) => a + o[3], 0) / S.length).toFixed(1), 'max', pc(S.map((o) => o[3]), 1), '| altezza max', pc(S.map((o) => o[4]), 1), '| urti prima del salto', S.filter((o) => o[5] > 1.5).length); }
  if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(O));
}
