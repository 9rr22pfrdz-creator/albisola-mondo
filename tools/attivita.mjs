// Attività (gt49): gare a checkpoint, ceramiche nascoste, rampe dei salti unici e il cortile del ricettatore (auto su commissione).
// Tutto viene dai riquadri (data/t), dalla rete stradale (data/net.json) e dalle zone (data/zones.json) con regole generali:
//  - salti unici: rampe accanto a una strada, puntate fuori strada di 10-30°, dove davanti ci sono 70 m liberi (niente palazzi,
//    alberi, pali, muri, auto in sosta, mare) e il terreno non sale; vince chi ha più dislivello sotto il volo; 20 in tutto, lontane tra loro;
//  - ceramiche: 100 posti raggiungibili a piedi, a quote fisse per tipo di posto: spiagge, scogli sul mare, moli, accanto alle opere
//    d'arte (Albisola è la città della ceramica), carruggi (vicoli stretti tra le case lontani dalle strade), cime delle colline vicino
//    a un sentiero o a una strada; distanza minima tra due ceramiche;
//  - gare: da una frazione o un quartiere a un'altra zona a 2,5-4,5 km di strada (le più lontane in linea d'aria tra quelle a quella
//    distanza); le gare con tanta salita e tante curve sono per i due ruote, una gara su sterrato percorre più che può carrarecce e sentieri;
//  - ricettatore: un cortile libero di 18×18 m in una zona industriale, accanto a una strada, con più negozi attorno.
// Uso: node tools/attivita.mjs   (scrive data/attivita.json; va rifatto quando cambiano i riquadri o la rete)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { zoneAt } = await import(pathToFileURL(path.join(root, 'js/hud.js')).href);
const meta = JSON.parse(fs.readFileSync(path.join(root, 'data/meta.json')));
const net = JSON.parse(fs.readFileSync(path.join(root, 'data/net.json')));
const zones = JSON.parse(fs.readFileSync(path.join(root, 'data/zones.json')));
const T = meta.tile, GS = meta.gs, C = Math.round(T / GS), X0 = meta.x0, Z0 = meta.z0, NX = meta.ntx * C, NZ = meta.ntz * C;
const R1 = (v) => Math.round(v * 10) / 10;

// ---------- raster globale a 2,5 m: quota, copertura del suolo, ostacoli
const H = new Float32Array(NX * NZ).fill(-5), LC = new Uint8Array(NX * NZ).fill(9), OB = new Uint8Array(NX * NZ);   // OB: 1 ostacolo, 2 palazzo
const tiles = [], arts = [], piers = [], shops = [];
const cell = (x, z) => { const i = Math.floor((x - X0) / GS), j = Math.floor((z - Z0) / GS); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
function disc(x, z, r, v) {
  const i0 = Math.floor((x - r - X0) / GS), i1 = Math.floor((x + r - X0) / GS), j0 = Math.floor((z - r - Z0) / GS), j1 = Math.floor((z + r - Z0) / GS);
  for (let j = Math.max(0, j0); j <= Math.min(NZ - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(NX - 1, i1); i++) {
    const cx = X0 + (i + 0.5) * GS, cz = Z0 + (j + 0.5) * GS; if ((cx - x) ** 2 + (cz - z) ** 2 <= (r + 0.6) ** 2) OB[j * NX + i] = Math.max(OB[j * NX + i], v);
  }
}
function poly(r, v) {   // anello [x, z, ...] riempito (scansione per righe di celle)
  let zmin = 1e9, zmax = -1e9; for (let k = 1; k < r.length; k += 2) { zmin = Math.min(zmin, r[k]); zmax = Math.max(zmax, r[k]); }
  const n = r.length / 2;
  for (let j = Math.max(0, Math.floor((zmin - Z0) / GS)); j <= Math.min(NZ - 1, Math.floor((zmax - Z0) / GS)); j++) {
    const z = Z0 + (j + 0.5) * GS, xs = [];
    for (let a = 0, b = n - 1; a < n; b = a++) { const za = r[a * 2 + 1], zb = r[b * 2 + 1]; if ((za > z) !== (zb > z)) xs.push(r[a * 2] + (z - za) / (zb - za) * (r[b * 2] - r[a * 2])); }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.floor((xs[k] - X0) / GS)); i <= Math.min(NX - 1, Math.floor((xs[k + 1] - X0) / GS)); i++) OB[j * NX + i] = Math.max(OB[j * NX + i], v);
  }
}
function line(p, w, v) { for (let k = 0; k + 3 < p.length; k += 2) { const L = Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]), n = Math.max(1, Math.ceil(L / 1.2)); for (let s = 0; s <= n; s++) disc(p[k] + (p[k + 2] - p[k]) * s / n, p[k + 1] + (p[k + 3] - p[k + 1]) * s / n, w, v); } }
for (const f of fs.readdirSync(path.join(root, 'data/t')).sort()) {
  if (!f.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(root, 'data/t', f))), n = C + 1;
  const ti = Math.round((d.ox - X0) / T), tj = Math.round((d.oz - Z0) / T);
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const q = (tj * C + j) * NX + ti * C + i, h = d.h;
    H[q] = (h[j * n + i] + h[j * n + i + 1] + h[(j + 1) * n + i] + h[(j + 1) * n + i + 1]) / 80;
    LC[q] = d.lc.charCodeAt(j * n + i) - 48;
  }
  for (const b of d.b || []) {
    poly(b.r, 3);
    for (let q = 0; q < (b.ed || []).length; q++) for (const sh of (b.ed[q] && b.ed[q][3]) || []) { const r = b.r, m = r.length / 2, t = +sh[1] || 0.5; shops.push([r[q * 2] + (r[((q + 1) % m) * 2] - r[q * 2]) * t, r[q * 2 + 1] + (r[((q + 1) % m) * 2 + 1] - r[q * 2 + 1]) * t]); }
  }
  for (const t of d.trees || []) disc(t[0], t[1], 1.0, 1);
  for (const p of d.props || []) disc(p[0], p[1], 0.9, 1);
  for (const c of d.cars || []) disc(c[0], c[1], 2.4, 1);
  for (const u of d.umb || []) disc(u[0], u[1], 1.4, 1);
  for (const w of d.wl || []) line(w[2], 0.5, 2);
  for (const u of d.fu || []) disc(u[0], u[1], Math.max(u[3], u[4]) / 2 + 2, 3);
  for (const a of d.ar || []) arts.push([a[0], a[1]]);   // le opere d'arte (pannelli, statue) non contano come ostacolo: sono piccole e spesso in fila
  for (const p of d.pi || []) piers.push({ k: p[0], r: p[1], top: p[0] === 'pier' ? 1.3 : 0.9 });
  tiles.push(f);
}
const hAt = (x, z) => { const q = cell(x, z); return q < 0 ? -5 : H[q]; };
const obAt = (x, z) => { const q = cell(x, z); return q < 0 ? 3 : OB[q]; };   // 0 libero, 1 abbattibile (alberi, pali, panchine, ombrelloni, auto in sosta), 2 muro, 3 palazzo
const lcAt = (x, z) => { const q = cell(x, z); return q < 0 ? 9 : LC[q]; };
const wet = (x, z) => hAt(x, z) < 0.2;
console.log(tiles.length + ' riquadri, ' + arts.length + ' opere d\'arte, ' + piers.length + ' moli, ' + shops.length + ' negozi');

// ---------- strade: segmenti in una griglia (distanza dalla strada più vicina, con rango)
const SEG = new Map(), SC = 40;
const drivable = (e) => e[3] >= 2 && e[3] <= 9 && !(e[7] & (2 | 8 | 64));
for (const e of net.edges) {
  const P = e[9];
  for (let i = 3; i < P.length; i += 3) {
    const s = [P[i - 3], P[i - 2], P[i], P[i + 1], e[3], e[4], e[7]];
    for (let gi = Math.floor(Math.min(s[0], s[2]) / SC); gi <= Math.floor(Math.max(s[0], s[2]) / SC); gi++)
      for (let gj = Math.floor(Math.min(s[1], s[3]) / SC); gj <= Math.floor(Math.max(s[1], s[3]) / SC); gj++) { const k = gi + ',' + gj; if (!SEG.has(k)) SEG.set(k, []); SEG.get(k).push(s); }
  }
}
function roadDist(x, z, ok = () => true, R = 1) {
  let best = 1e9; const gi = Math.floor(x / SC), gj = Math.floor(z / SC);
  for (let i = gi - R; i <= gi + R; i++) for (let j = gj - R; j <= gj + R; j++) for (const s of SEG.get(i + ',' + j) || []) {
    if (!ok(s)) continue;
    const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1e-9, u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
    best = Math.min(best, Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u) - (s[5] || 0));
  }
  return best;
}
const anyRoad = (s) => s[4] >= 2 && !(s[6] & 2);

// ---------- ricettatore
let fence = null;
for (let z = Z0 + 10; z < Z0 + NZ * GS; z += 5) for (let x = X0 + 10; x < X0 + NX * GS; x += 5) {
  if (lcAt(x, z) !== 6 || hAt(x, z) < 0.5) continue;
  let ok = true, hmin = 1e9, hmax = -1e9; for (let a = -9; a <= 9 && ok; a += 2.5) for (let b = -9; b <= 9; b += 2.5) { if (obAt(x + a, z + b) >= 2 || wet(x + a, z + b)) { ok = false; break; } const h = hAt(x + a, z + b); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); }
  if (!ok || hmax - hmin > 1.2) continue;
  const rd = roadDist(x, z, (s) => s[4] >= 4 && s[4] <= 7 && !(s[6] & 2)); if (rd > 16 || rd < 6) continue;
  const sc = shops.reduce((k, p) => k + (Math.hypot(p[0] - x, p[1] - z) < 700 ? 1 : 0), 0);
  if (!fence || sc > fence.sc) fence = { x, z, sc };
}
if (fence) {   // guarda verso la strada più vicina
  let ba = 0, bd = 1e9; for (let a = 0; a < 32; a++) { const t = a / 32 * Math.PI * 2, d = roadDist(fence.x + Math.sin(t) * 12, fence.z + Math.cos(t) * 12, (s) => s[4] >= 4); if (d < bd) { bd = d; ba = t; } }
  fence = { x: R1(fence.x), z: R1(fence.z), y: R1(hAt(fence.x, fence.z)), a: +ba.toFixed(3), n: 'Il Ricettatore', zone: (zoneAt(zones, fence.x, fence.z) || {}).name || '' };
}
console.log('ricettatore', fence);

// ---------- salti unici
const RL = 6.5, RW = 4.6, RH = 2.0;
const TOWNS = zones.filter((q) => q.r <= 1), town = (x, z) => Math.exp(-Math.min(...TOWNS.map((q) => Math.hypot(q.x - x, q.z - z))) / 1200);   // vicino a un paese o a un quartiere vale di più   // rampa: lunga, larga, alta (circa 17°)
const REJ = {};
const rej = (k) => { REJ[k] = (REJ[k] || 0) + 1; return null; };
const onRoad = (s) => s[4] >= 2 && s[4] <= 8 && !(s[6] & (2 | 4 | 8));
const traffic = (s) => s[4] >= 4 && !(s[6] & (8 | 64));   // dove passa il traffico (js/traffic.js): lì niente rampe
// rampa col piede in (sx, sz) puntata verso (dx, dz): rincorsa libera che parte da una strada, piede piano, 70 m di volo liberi
function jumpAt(sx, sz, dx, dz) {
  const rx = -dz, rz = dx;
  let hb = -1e9; for (const b of [-RW / 2, 0, RW / 2]) hb = Math.max(hb, hAt(sx + rx * b, sz + rz * b));   // il piede poggia sul lato più alto
  if (hAt(sx, sz) < 0.5) return rej('basso');
  // la rampa è un cuneo pieno: il terreno sotto può scendere (resta sotto il cuneo) ma non salire sopra la sua superficie
  for (let a = 0; a <= RL; a += 1.25) for (let b = -RW / 2; b <= RW / 2; b += 1.15) {
    const x = sx + dx * a + rx * b, z = sz + dz * a + rz * b; if (obAt(x, z) || wet(x, z)) return rej('piede');
    const h = hAt(x, z), y = hb + RH * a / RL; if (h > y + 0.15 - (a > RL - 2 ? 0.6 : 0) || h < y - RH - 1.2) return rej('storto');
  }
  // rincorsa: indietro in linea retta, larga 4 m, sgombra e senza scalini, finché si arriva su una strada (al massimo 45 m)
  let back = -1, hp = hb;
  for (let a = 1.25; a <= 45; a += 1.25) {
    const x = sx - dx * a, z = sz - dz * a;
    for (const b of [-1.8, 0, 1.8]) if (obAt(x + rx * b, z + rz * b) > (b ? 1 : 0) || wet(x + rx * b, z + rz * b)) return rej('rincorsa');   // in mezzo sgombra, ai lati un palo si abbatte
    const h = hAt(x, z); if (Math.abs(h - hp) > 0.9) return rej('scalino'); hp = h;
    if (a >= 12 && roadDist(x, z, onRoad) < 0) { back = a; break; }
    if (a > 0 && a < 12 && roadDist(x, z, traffic) < 0.5) return rej('traffico');
  }
  if (back < 0) return rej('lontano');
  // il volo: la traiettoria vera (17° dal labbro) a 20 e a 32 m/s deve passare sopra a ciò che c'è e atterrare all'asciutto,
  // su un terreno non troppo ripido, ad almeno 20 m; i primi 15 m davanti al labbro sgombri e senza terreno che sale
  const lx = sx + dx * RL, lz = sz + dz * RL, hl = hb + RH, th = Math.atan(RH / RL);
  for (let a = 0; a <= 15; a += 1.25) for (let b = -3; b <= 3; b += 1.5) {
    const x = lx + dx * a + rx * b, z = lz + dz * a + rz * b; if (obAt(x, z) >= 2) return rej('volo'); if (hAt(x, z) > hl - 1.0) return rej('sale');
  }
  let land = 0, drop = 0;
  for (const v of [20, 32]) {
    let hit = -1;
    for (let a = 0; a <= 220; a += 1.25) {
      const yt = hl + a * Math.tan(th) - 9.81 * a * a / (2 * v * v * Math.cos(th) ** 2);
      for (const b of [-1.5, 0, 1.5]) {
        const x = lx + dx * a + rx * b, z = lz + dz * a + rz * b, cl = yt - hAt(x, z), o = obAt(x, z);
        if ((o === 3 && cl < 16) || (o === 2 && cl < 2.5) || (o === 1 && cl < 7 && a > 8)) return rej('volo');
      }
      const x = lx + dx * a, z = lz + dz * a; if (yt <= hAt(x, z)) { hit = a; break; }
    }
    if (hit < 20) return rej(hit < 0 ? 'lungo' : 'corto');
    const x = lx + dx * hit, z = lz + dz * hit; if (wet(x, z) || wet(x + dx * 12, z + dz * 12)) return rej('mare');
    if (Math.abs(hAt(x + dx * 8, z + dz * 8) - hAt(x - dx * 8, z - dz * 8)) / 16 > 0.6) return rej('ripido');
    for (let a = hit; a < hit + 25; a += 2.5) for (const b of [-2, 0, 2]) { const o = obAt(x + dx * (a - hit) + rx * b, z + dz * (a - hit) + rz * b); if (o >= 2) return rej('dopo'); }   // dove si scivola dopo l'atterraggio
    if (v === 20) { land = hit; drop = hl - hAt(x, z); }
  }
  const lc = lcAt(lx + dx * land, lz + dz * land);
  return { x: R1(sx), z: R1(sz), a: +Math.atan2(dx, dz).toFixed(3), y: R1(hb), score: Math.min(8, drop / 2) + Math.min(4, land / 15) + (lc === 4 ? 3 : 0) + (back < 25 ? 1 : 0) + town(sx, sz) * 8 - (lc === 1 ? 2 : 0) };
}
const jc = [];
for (let z = Z0 + 2.5; z < Z0 + NZ * GS; z += 5) for (let x = X0 + 2.5; x < X0 + NX * GS; x += 5) {
  if (hAt(x, z) < 0.5 || obAt(x, z)) continue;
  if (roadDist(x, z, traffic) < 1.5) continue;   // fuori dalle carreggiate col traffico (sterrati e parcheggi vanno bene)
  const rd = roadDist(x, z, onRoad); if (rd > 40) continue;   // non lontano da una strada
  let best = null;
  for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2, j = jumpAt(x, z, Math.sin(t), Math.cos(t)); if (j && (!best || j.score > best.score)) best = j; }
  if (best) jc.push(best);
}
jc.sort((a, b) => b.score - a.score);
const jumps = [];
if (fence) for (let k = jc.length - 1; k >= 0; k--) if (Math.hypot(jc[k].x - fence.x, jc[k].z - fence.z) < 120) jc.splice(k, 1);   // non nel cortile del ricettatore
for (const sp of [800, 500, 300, 180]) for (const j of jc) { if (jumps.length >= 20) break; if (jumps.every((q) => Math.hypot(q.x - j.x, q.z - j.z) >= sp)) jumps.push(j); }
console.log(jc.length + ' rampe possibili; ' + jumps.length + ' salti unici, punteggio medio ' + (jumps.reduce((k, j) => k + j.score, 0) / jumps.length).toFixed(1));

// ---------- ceramiche nascoste
const inPoly = (x, z, r) => { let ins = false; const n = r.length / 2; for (let a = 0, b = n - 1; a < n; b = a++) { const xa = r[a * 2], za = r[a * 2 + 1], xb = r[b * 2], zb = r[b * 2 + 1]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) ins = !ins; } return ins; };
const near = (x, z, r, test) => { for (let a = -r; a <= r; a += GS * 2) for (let b = -r; b <= r; b += GS * 2) if (a * a + b * b <= r * r && test(x + a, z + b)) return true; return false; };
const slope = (x, z) => Math.hypot(hAt(x + 2.5, z) - hAt(x - 2.5, z), hAt(x, z + 2.5) - hAt(x, z - 2.5)) / 5;
const free = (x, z) => obAt(x, z) < 3 && obAt(x + 1.5, z) < 3 && obAt(x - 1.5, z) < 3 && obAt(x, z + 1.5) < 3 && obAt(x, z - 1.5) < 3;   // una ceramica sospesa può stare sopra una panchina o accanto a un palo, non dentro un palazzo
const cand = { spiaggia: [], scogli: [], molo: [], arte: [], carruggio: [], collina: [] };
const STEP = 5;
for (let z = Z0 + 2.5; z < Z0 + NZ * GS; z += STEP) for (let x = X0 + 2.5; x < X0 + NX * GS; x += STEP) {
  const h = hAt(x, z), lc = lcAt(x, z); if (h < 0.3 || !free(x, z)) continue;
  if (lc === 4 && h < 3.5 && near(x, z, 25, wet)) cand.spiaggia.push([x, z, h]);
  else if (lc === 5 && h < 14 && slope(x, z) < 0.7 && near(x, z, 30, wet)) cand.scogli.push([x, z, h]);
  else if (lc === 0 && roadDist(x, z, anyRoad) > 9 && near(x, z, 5, (a, b) => obAt(a, b) === 3)) {
    // carruggio: palazzi da due lati opposti entro 6 m
    let k = 0; for (const [a, b] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]]) { let p = false, m = false; for (let s = 2.5; s <= 6; s += 1.25) { if (obAt(x + a * s, z + b * s) === 3) p = true; if (obAt(x - a * s, z - b * s) === 3) m = true; } if (p && m) k++; }
    if (k) cand.carruggio.push([x, z, h]);
  } else if (lc !== 0 && lc !== 6 && h > 60 && slope(x, z) < 0.35) {
    let top = true; for (const [a, b] of [[15, 0], [-15, 0], [0, 15], [0, -15], [11, 11], [-11, 11], [11, -11], [-11, -11]]) if (hAt(x + a, z + b) > h) { top = false; break; }
    if (top && roadDist(x, z, anyRoad, 2) < 45) cand.collina.push([x, z, h]);
  }
}
for (const p of piers) {   // la punta del molo: il vertice più lontano da terra (più acqua attorno)
  let best = null, bw = -1; const n = p.r.length / 2;
  for (let q = 0; q < n; q++) {
    const vx = p.r[q * 2], vz = p.r[q * 2 + 1]; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += p.r[k * 2]; cz += p.r[k * 2 + 1]; } cx /= n; cz /= n;
    const x = vx + (cx - vx) * 0.25, z = vz + (cz - vz) * 0.25; if (!inPoly(x, z, p.r)) continue;
    let w = 0; for (let a = 0; a < 16; a++) if (wet(x + Math.cos(a / 16 * 6.283) * 20, z + Math.sin(a / 16 * 6.283) * 20)) w++;
    if (w > bw) { bw = w; best = [x, z, Math.max(p.top, hAt(x, z))]; }
  }
  if (best && bw >= 6) cand.molo.push(best);
}
const AR = {};
for (const [ax, az] of arts) {
  let ok = false;
  for (const r of [2.6, 4, 6]) { for (let a = 0; a < 12 && !ok; a++) { const x = ax + Math.cos(a / 12 * 6.283) * r, z = az + Math.sin(a / 12 * 6.283) * r; if (free(x, z) && hAt(x, z) > 0.3) { cand.arte.push([x, z, hAt(x, z)]); ok = true; } else AR[obAt(x, z) + '/' + (hAt(x, z) > 0.3)] = (AR[obAt(x, z) + '/' + (hAt(x, z) > 0.3)] || 0) + 1; } if (ok) break; }
}
const QUOTA = { spiaggia: 20, scogli: 14, molo: 10, arte: 12, carruggio: 26, collina: 18 };
const SPACE = 110, pieces = [];
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
for (const k in cand) cand[k].sort((a, b) => hash(a[0], a[1]) - hash(b[0], b[1]));   // ordine fisso ma sparso
for (const sp of [SPACE, 70, 40]) for (const k in QUOTA) {
  for (const p of cand[k]) {
    if (pieces.filter((q) => q.k === k).length >= QUOTA[k] || pieces.length >= 100) break;
    if (pieces.every((q) => Math.hypot(q.x - p[0], q.z - p[1]) >= sp)) pieces.push({ k, x: R1(p[0]), z: R1(p[1]), y: R1(p[2]) });
  }
}
for (const sp of [SPACE, 70, 40]) for (const k in cand) for (const p of cand[k]) {   // se un tipo non basta, si riempie con gli altri
  if (pieces.length >= 100) break;
  if (pieces.every((q) => Math.hypot(q.x - p[0], q.z - p[1]) >= sp)) pieces.push({ k, x: R1(p[0]), z: R1(p[1]), y: R1(p[2]) });
}
console.log('ceramiche: ' + Object.entries(cand).map(([k, v]) => k + ' ' + pieces.filter((q) => q.k === k).length + '/' + v.length).join(', ') + ' = ' + pieces.length);

// ---------- gare
const N = net.nodes.length, adj = Array.from({ length: N }, () => []);
const segLen = (P) => { let L = 0; for (let i = 3; i < P.length; i += 3) L += Math.hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2]); return L; };
net.edges.forEach((e, i) => { if (!drivable(e) || e[3] >= 10) return; const L = segLen(e[9]); adj[e[0]].push([e[1], i, L, 0]); adj[e[1]].push([e[0], i, L, 1]); });
function dijkstra(src, cost) {
  const D = new Float64Array(N).fill(Infinity), PR = new Int32Array(N).fill(-1), PE = new Int32Array(N).fill(-1), RL_ = new Float64Array(N);
  D[src] = 0; const heap = [[0, src]];
  const push = (it) => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [d, u] = pop(); if (d > D[u]) continue;
    for (const [v, ei, L] of adj[u]) { const c = cost(net.edges[ei], L); if (d + c < D[v]) { D[v] = d + c; PR[v] = u; PE[v] = ei; RL_[v] = RL_[u] + L; push([D[v], v]); } }
  }
  return { D, PR, PE, RL: RL_ };
}
function route(dj, t) {   // polilinea [x, z, y...] dal nodo di partenza a t
  const E = []; for (let v = t; dj.PR[v] >= 0; v = dj.PR[v]) E.push([dj.PE[v], dj.PR[v], v]);
  E.reverse(); const out = [];
  for (const [ei, a] of E) {
    const e = net.edges[ei], P = e[9], pts = []; for (let i = 0; i < P.length; i += 3) pts.push([P[i], P[i + 1], P[i + 2]]);
    if (e[0] !== a) pts.reverse();
    for (const p of pts) { const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.5) out.push(p); }
  }
  return { pts: out, E };
}
function gates(pts, step = 190) {   // checkpoint lungo il percorso, più fitti nelle curve strette
  const g = []; let acc = 0, lastTurn = 0;
  for (let i = 1; i < pts.length; i++) {
    const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc += L; lastTurn += L;
    let turn = 0; if (i + 1 < pts.length) { const a1 = Math.atan2(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), a2 = Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); turn = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))); }
    if (acc >= step || (turn > 1.0 && lastTurn > 70 && acc > 60)) { g.push([R1(pts[i][0]), R1(pts[i][1])]); acc = 0; if (turn > 1.0) lastTurn = 0; }
  }
  const e = pts[pts.length - 1]; const l = g[g.length - 1]; if (l && Math.hypot(l[0] - e[0], l[1] - e[1]) < 70) g.pop(); g.push([R1(e[0]), R1(e[1])]);
  return g;
}
function nearestNode(x, z, ok) { let b = -1, bd = 1e9; for (let i = 0; i < N; i++) { if (!adj[i].some(([, ei]) => ok(net.edges[ei]))) continue; const d = Math.hypot(net.nodes[i][0] - x, net.nodes[i][1] - z); if (d < bd) { bd = d; b = i; } } return [b, bd]; }
const isRoad = (e) => e[3] >= 4 && e[3] <= 8;
function mkRace(kind, src, dj, t) {
  const { pts, E } = route(dj, t); const L = dj.RL[t];
  let climb = 0, turn = 0, secs = 0, track = 0;
  for (let i = 1; i < pts.length; i++) { climb += Math.max(0, pts[i][2] - pts[i - 1][2]); if (i + 1 < pts.length) { const a1 = Math.atan2(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), a2 = Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); turn += Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))); } }
  for (const [ei] of E) { const e = net.edges[ei], l = segLen(e[9]), kmh = e[3] <= 3 ? 34 : Math.min(e[6], e[3] >= 8 ? 80 : 60); secs += l / (kmh / 3.6 * (e[3] <= 3 ? 0.95 : 1.15)); if (e[3] <= 3) track += l; }
  const p0 = pts[0], p1 = pts[Math.min(pts.length - 1, 3)];
  const z0 = zoneAt(zones, p0[0], p0[1]), z1 = zoneAt(zones, pts[pts.length - 1][0], pts[pts.length - 1][1]);
  return { kind, from: z0 ? z0.name : '', to: z1 ? z1.name : '', len: Math.round(L), climb: Math.round(climb), twist: +(turn / L * 1000).toFixed(2), track: Math.round(track),
    x: R1(p0[0]), z: R1(p0[1]), a: +Math.atan2(p1[0] - p0[0], p1[1] - p0[1]).toFixed(3), cp: gates(pts), time: Math.round(secs * 1.1 + 15), prize: Math.round((150 + L * 0.22 + climb * 0.8) / 50) * 50 };
}
const starts = zones.filter((q) => q.r >= 1).map((q) => [q, ...nearestNode(q.x, q.z, isRoad)]).filter(([, n, d]) => n >= 0 && d < 250);
const roadRaces = [];
for (const [q, n] of starts) {
  const dj = dijkstra(n, (e, L) => isRoad(e) ? L * (e[3] >= 8 ? 0.9 : 1) : Infinity);
  let best = -1, bd = -1;
  for (let v = 0; v < N; v++) { const L = dj.RL[v]; if (dj.D[v] === Infinity || L < 2000 || L > 3300) continue; const d = Math.hypot(net.nodes[v][0] - net.nodes[n][0], net.nodes[v][1] - net.nodes[n][1]); if (d > bd) { bd = d; best = v; } }
  if (best < 0 || bd < 1000) continue;
  const r = mkRace('strada', q, dj, best); r.score = r.twist * 2 + r.climb / 60; roadRaces.push(r);
}
roadRaces.sort((a, b) => b.score - a.score);
const races = [];
const overlaps = (a, b) => { let k = 0; for (const p of a.cp) if (b.cp.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 60)) k++; return k / a.cp.length; };
// due ruote: le più tortuose e in salita; auto: le altre (più scorrevoli)
for (const r of roadRaces) { if (races.filter((q) => q.kind === 'moto').length >= 3) break; if (r.climb < 70) continue; if (races.every((q) => Math.hypot(q.x - r.x, q.z - r.z) > 1200 && overlaps(r, q) < 0.3)) { r.kind = 'moto'; races.push(r); } }
for (const r of [...roadRaces].reverse()) { if (races.filter((q) => q.kind === 'strada').length >= 5) break; if (races.includes(r)) continue; if (races.every((q) => Math.hypot(q.x - r.x, q.z - r.z) > 1200 && overlaps(r, q) < 0.3)) races.push(r); }
// sterrato: da una carrareccia, il percorso che resta più a lungo sulle carrarecce
{
  const tn = new Set(); net.edges.forEach((e) => { if (e[3] === 2 && !(e[7] & 8)) { tn.add(e[0]); tn.add(e[1]); } });
  let best = null;
  for (const n of tn) {
    const dj = dijkstra(n, (e, L) => e[3] === 2 ? L : e[3] === 3 || e[3] === 5 ? L * 4 : Infinity);
    for (let v = 0; v < N; v++) { const L = dj.RL[v]; if (dj.D[v] === Infinity || L < 1500 || L > 3200) continue; const k = (dj.D[v] - L) / 3; if (!best || L - k > best.s) best = { s: L - k, n, v, dj }; }
  }
  if (best) { const r = mkRace('sterrato', null, best.dj, best.v); races.push(r); }
}
const KN = { strada: 'Gara', moto: 'Gara in moto', sterrato: 'Gara su sterrato' };
races.forEach((r, i) => { r.id = 'g' + (i + 1); r.n = KN[r.kind] + ' ' + (r.from && r.to && r.from !== r.to ? r.from + ' – ' + r.to : r.from || r.to); delete r.score; });
for (const r of races) console.log(' ', r.n.padEnd(50), r.kind.padEnd(8), r.len + ' m', 'salita ' + r.climb, 'curve ' + r.twist, 'sterrato ' + r.track, r.cp.length + ' cp', r.time + ' s', r.prize + ' €');


const out = { v: 1, races, jumps: jumps.map(({ x, z, a, y }) => ({ x, z, a, y })), ramp: [RL, RW, RH], pieces: pieces.map(({ k, x, z, y }) => [x, z, y, Object.keys(QUOTA).indexOf(k)]), kinds: Object.keys(QUOTA), fence };
fs.writeFileSync(path.join(root, 'data/attivita.json'), JSON.stringify(out));
console.log('scritto data/attivita.json (' + JSON.stringify(out).length + ' byte)');
