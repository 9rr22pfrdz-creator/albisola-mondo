// Mare (gt50): dove stanno le barche e l'idrovolante, e le rotte delle barche che girano al largo. Tutto dai riquadri (data/t)
// con regole generali:
//  - ormeggi: lungo i lati dei moli (OSM man_made=pier) le barche stanno di poppa alla banchina, all'uso mediterraneo, una
//    accanto all'altra con un po' di spazio; un posto vale se sotto tutta la barca e per qualche metro davanti c'è acqua
//    abbastanza fonda, nessun altro molo e nessun'altra barca; il tipo di barca (e qualche posto vuoto) a caso ma sempre uguale;
//  - gozzi in secca: sulle spiagge, a pochi metri dall'acqua, con la prua verso il mare, a gruppetti lontani tra loro; per
//    ognuno anche il punto dove lo si vara (il primo davanti alla prua con tutta la barca in acqua);
//  - idrovolante: in un ormeggio del porto di Savona (o del porto più grande) che abbia davanti la pista d'acqua libera più lunga;
//  - rotte: due linee parallele alla costa, a 300 e a 650 m da terra, da Savona a oltre Celle (le barche che girano le seguono).
// Uso: node tools/barche.mjs   (scrive data/barche.json; va rifatto quando cambiano i riquadri)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { zoneAt } = await import(pathToFileURL(path.join(root, 'js/hud.js')).href);
const meta = JSON.parse(fs.readFileSync(path.join(root, 'data/meta.json')));
const zones = JSON.parse(fs.readFileSync(path.join(root, 'data/zones.json')));
const T = meta.tile, GS = meta.gs, C = Math.round(T / GS), X0 = meta.x0, Z0 = meta.z0, NX = meta.ntx * C, NZ = meta.ntz * C;
const R1 = (v) => Math.round(v * 10) / 10, R2 = (v) => Math.round(v * 100) / 100;
// tipi di barca: lunghezza, larghezza, peso nella scelta degli ormeggi
export const TYPES = [
  { k: 'gozzo', L: 6.2, W: 2.2, w: 2 },
  { k: 'gommone', L: 5.8, W: 2.4, w: 3 },
  { k: 'motoscafo', L: 6.8, W: 2.4, w: 3 },
  { k: 'cabinato', L: 9.6, W: 3.2, w: 2 },
  { k: 'acquascooter', L: 3.2, W: 1.2, w: 1 },
];
const hash = (a, b) => { let h = Math.imul((a * 73856093) ^ (b * 19349663), 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// ---------- raster a 2,5 m: quota (-50 dove il riquadro non c'è), spiaggia, ostacoli, moli
const H = new Float32Array(NX * NZ).fill(-50), LC = new Uint8Array(NX * NZ).fill(9), OB = new Uint8Array(NX * NZ), PI = new Uint8Array(NX * NZ);
const cell = (x, z) => { const i = Math.floor((x - X0) / GS), j = Math.floor((z - Z0) / GS); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
function disc(A, x, z, r, v) {
  for (let j = Math.max(0, Math.floor((z - r - Z0) / GS)); j <= Math.min(NZ - 1, Math.floor((z + r - Z0) / GS)); j++)
    for (let i = Math.max(0, Math.floor((x - r - X0) / GS)); i <= Math.min(NX - 1, Math.floor((x + r - X0) / GS)); i++) {
      const cx = X0 + (i + 0.5) * GS, cz = Z0 + (j + 0.5) * GS; if ((cx - x) ** 2 + (cz - z) ** 2 <= (r + 0.6) ** 2) A[j * NX + i] = Math.max(A[j * NX + i], v);
    }
}
function poly(A, r, v) {
  let zmin = 1e9, zmax = -1e9; for (let k = 1; k < r.length; k += 2) { zmin = Math.min(zmin, r[k]); zmax = Math.max(zmax, r[k]); }
  const n = r.length / 2;
  for (let j = Math.max(0, Math.floor((zmin - Z0) / GS)); j <= Math.min(NZ - 1, Math.floor((zmax - Z0) / GS)); j++) {
    const z = Z0 + (j + 0.5) * GS, xs = [];
    for (let a = 0, b = n - 1; a < n; b = a++) { const za = r[a * 2 + 1], zb = r[b * 2 + 1]; if ((za > z) !== (zb > z)) xs.push(r[a * 2] + (z - za) / (zb - za) * (r[b * 2] - r[a * 2])); }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.floor((xs[k] - X0) / GS)); i <= Math.min(NX - 1, Math.floor((xs[k + 1] - X0) / GS)); i++) A[j * NX + i] = Math.max(A[j * NX + i], v);
  }
}
const piers = [];
for (const f of fs.readdirSync(path.join(root, 'data/t')).sort()) {
  if (!f.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(root, 'data/t', f))), n = C + 1;
  const ti = Math.round((d.ox - X0) / T), tj = Math.round((d.oz - Z0) / T);
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const q = (tj * C + j) * NX + ti * C + i, h = d.h;
    H[q] = (h[j * n + i] + h[j * n + i + 1] + h[(j + 1) * n + i] + h[(j + 1) * n + i + 1]) / 80;
    LC[q] = d.lc.charCodeAt(j * n + i) - 48;
  }
  for (const b of d.b || []) poly(OB, b.r, 3);
  for (const t of d.trees || []) disc(OB, t[0], t[1], 1.0, 1);
  for (const p of d.props || []) disc(OB, p[0], p[1], 0.9, 1);
  for (const c of [...(d.cars || []), ...((d.su && d.su.cars) || [])]) disc(OB, c[0], c[1], 2.4, 1);
  for (const u of d.umb || []) disc(OB, u[0], u[1], 1.4, 1);
  for (const p of d.pi || []) { piers.push({ k: p[0], r: p[1] }); poly(PI, p[1], 1); }
}
// i riquadri che mancano sono mare aperto solo se si arriva dal mare (quelli sui monti ai bordi della mappa no)
{
  const seen = new Uint8Array(NX * NZ), Q = new Int32Array(NX * NZ); let qh = 0, qt = 0;
  for (let q = 0; q < NX * NZ; q++) if (H[q] > -49 && H[q] < -3) { seen[q] = 1; Q[qt++] = q; }
  while (qh < qt) {
    const q = Q[qh++], i = q % NX, j = (q - i) / NX;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const p = b * NX + a;
      if (seen[p] || H[p] > -49) continue; seen[p] = 1; H[p] = -20; Q[qt++] = p;
    }
  }
  for (let q = 0; q < NX * NZ; q++) if (H[q] <= -49) H[q] = 50;
}
const hAt = (x, z) => { const q = cell(x, z); return q < 0 ? 50 : H[q]; };
// dentro un molo: test esatto sui contorni (le celle a cavallo del bordo non contano), moli in una griglia di 50 m
const PG = new Map();
const decks = [];   // impalcati dei ponti: sotto non si ormeggia e la pista dell'idrovolante non ci passa
for (const f of fs.readdirSync(path.join(root, 'data/t'))) {
  if (!f.endsWith('.json')) continue;
  for (const b of JSON.parse(fs.readFileSync(path.join(root, 'data/t', f))).br || []) for (let k = 0; k + 5 < b.p.length; k += 3) {
    const [ax, , az, bx, , bz] = b.p.slice(k, k + 6), L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue; const w = b.w / 2 + 1.5, nx = -(bz - az) / L * w, nz = (bx - ax) / L * w;
    decks.push({ r: [ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz] });
  }
}
for (const p of [...piers, ...decks]) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < p.r.length; k += 2) { x0 = Math.min(x0, p.r[k]); x1 = Math.max(x1, p.r[k]); z0 = Math.min(z0, p.r[k + 1]); z1 = Math.max(z1, p.r[k + 1]); }
  for (let i = Math.floor(x0 / 50); i <= Math.floor(x1 / 50); i++) for (let j = Math.floor(z0 / 50); j <= Math.floor(z1 / 50); j++) { const k = i + ',' + j; if (!PG.has(k)) PG.set(k, []); PG.get(k).push(p.r); } }
const inRing = (r, x, z) => { let c = false; const n = r.length / 2; for (let a = 0, b = n - 1; a < n; b = a++) { const xa = r[a * 2], za = r[a * 2 + 1], xb = r[b * 2], zb = r[b * 2 + 1]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c; } return c; };
const piAt = (x, z) => { const L = PG.get(Math.floor(x / 50) + ',' + Math.floor(z / 50)); return L ? L.some((r) => inRing(r, x, z)) : false; };
console.log(piers.length + ' moli');

// impronta di una barca (x, z) verso a, lunga L e larga W: chiama f per i punti ogni metro
function foot(x, z, a, L, W, f, m = 0) {
  const fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx;
  for (let s = -L / 2 - m; s <= L / 2 + m + 0.01; s += 1) for (let t = -W / 2 - m; t <= W / 2 + m + 0.01; t += 1) if (f(x + fx * s + rx * t, z + fz * s + rz * t) === false) return false;
  return true;
}
// barche già messe: rettangoli orientati (con un po' di margine), confronto a separazione d'assi
const BOX = [];
function boxOverlap(A, B) {
  for (const R of [A, B]) for (const [ax, az] of [[Math.sin(R.a), Math.cos(R.a)], [-Math.cos(R.a), Math.sin(R.a)]]) {
    const pr = (Q) => { const fx = Math.sin(Q.a), fz = Math.cos(Q.a), c = (Q.x * ax + Q.z * az); const e = Math.abs(fx * ax + fz * az) * Q.L / 2 + Math.abs(-fz * ax + fx * az) * Q.W / 2; return [c - e, c + e]; };
    const [a0, a1] = pr(A), [b0, b1] = pr(B); if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
}
const ok1 = (Bx) => !BOX.some((Q) => Math.abs(Q.x - Bx.x) < 20 && Math.abs(Q.z - Bx.z) < 20 && boxOverlap(Q, Bx));
const mark = (x, z, a, L, W) => BOX.push({ x, z, a, L: L + 0.3, W: W + 0.3 });
const WHY = {}; const why = (k) => { WHY[k] = (WHY[k] || 0) + 1; return false; };
const wetOK = (L, W, deep, stern = 0) => (x, z, a) => {   // stern: metri di poppa che non contano per il fondale (a ridosso del molo la cella è mezza molo)
  const fx = Math.sin(a), fz = Math.cos(a);
  if (!foot(x + fx * stern / 2, z + fz * stern / 2, a, L - stern, W, (px, pz) => hAt(px, pz) < deep, 0.3)) return why('basso');
  if (!foot(x, z, a, L, W, (px, pz) => !piAt(px, pz), 0.3)) return why('molo');
  if (!ok1({ x, z, a, L: L + 0.3, W: W + 0.3 })) return why('barca');
  return true;
};
// ---------- ormeggi lungo i moli
function pickType(x, z) {
  const u = hash(Math.round(x * 3), Math.round(z * 3)); let s = 0; const tot = TYPES.reduce((k, t) => k + t.w, 0);
  for (let i = 0; i < TYPES.length; i++) { s += TYPES[i].w / tot; if (u < s) return i; }
  return 0;
}
const inside = (r, x, z) => { let c = false; const n = r.length / 2; for (let a = 0, b = n - 1; a < n; b = a++) { const xa = r[a * 2], za = r[a * 2 + 1], xb = r[b * 2], zb = r[b * 2 + 1]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c; } return c; };
const slots = [];   // ogni posto possibile lungo i moli: { x, z, a (prua verso il largo), px, pz (punto sul molo), pier }
for (const [pi, p] of piers.entries()) {
  if (p.k !== 'pier') continue;
  const r = p.r, n = r.length / 2;
  for (let q = 0; q < n; q++) {
    const xa = r[q * 2], za = r[q * 2 + 1], xb = r[((q + 1) % n) * 2], zb = r[((q + 1) % n) * 2 + 1], L = Math.hypot(xb - xa, zb - za);
    if (L < 6) continue;
    const ex = (xb - xa) / L, ez = (zb - za) / L; let nx = ez, nz = -ex;   // normale: verso fuori dal molo
    const mx = (xa + xb) / 2, mz = (za + zb) / 2; if (inside(r, mx + nx * 1.5, mz + nz * 1.5)) { nx = -nx; nz = -nz; }
    for (let t = 2; t < L - 2;) {
      const ty = pickType(xa + ex * t, za + ez * t), B = TYPES[ty], w = B.W + 0.9;
      if (t + w > L - 1.5) break;
      const c = t + w / 2, px = xa + ex * c, pz = za + ez * c;
      slots.push({ px, pz, nx, nz, ty, pier: pi, x: px + nx * (B.L / 2 + 0.7), z: pz + nz * (B.L / 2 + 0.7), a: Math.atan2(nx, nz), empty: hash(Math.round(px * 7), Math.round(pz * 7)) < 0.2 });
      t += w;
    }
  }
}
// l'idrovolante prima di tutto: dove c'è la pista d'acqua più lunga davanti (verso il largo, larga 34 m)
const PL = { L: 11, W: 12 };
function runway(x, z, a) {
  const fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx; let d = 0;
  for (; d < 900; d += 5) { let ok = true; for (let t = -17; t <= 17; t += 4) { const px = x + fx * d + rx * t, pz = z + fz * d + rz * t; if (hAt(px, pz) > -0.6 || piAt(px, pz)) { ok = false; break; } } if (!ok) break; }
  return d;
}
let plane = null;
{
  const wet = wetOK(PL.L, PL.W, -0.6, 2.5);
  let best = null;
  for (const s of slots) {
    const x = s.px + s.nx * (PL.L / 2 + 1), z = s.pz + s.nz * (PL.L / 2 + 1);
    if (!wet(x, z, s.a)) continue;
    const zn = zoneAt(zones, x, z), sav = zn && /Savona/.test(zn.name + ' ' + zn.town) ? 1 : 0, rw = runway(x, z, s.a);
    if (rw < 300) continue;
    const sc = Math.min(rw, 700) + sav * 1000;
    if (!best || sc > best.sc) best = { x, z, a: s.a, sc, rw, zone: zn && zn.name };
  }
  if (best) { plane = { x: R1(best.x), z: R1(best.z), a: R2(best.a), rw: best.rw, zone: best.zone }; mark(best.x, best.z, best.a, PL.L, PL.W); }
  console.log('idrovolante', plane);
}
const moor = [];
for (const s of slots) {
  const B = TYPES[s.ty]; if (s.empty) continue;
  if (!wetOK(B.L, B.W, -0.45, 2.5)(s.x, s.z, s.a)) continue;
  // davanti alla prua 8 m d'acqua libera per uscire
  if (!foot(s.x + Math.sin(s.a) * (B.L / 2 + 4), s.z + Math.cos(s.a) * (B.L / 2 + 4), s.a, 6, B.W, (px, pz) => hAt(px, pz) < -0.4 && !piAt(px, pz))) continue;
  mark(s.x, s.z, s.a, B.L, B.W);
  moor.push([R1(s.x), R1(s.z), R2(s.a), s.ty, Math.floor(hash(Math.round(s.x), Math.round(s.z * 2)) * 8)]);
}
console.log(slots.length + ' posti lungo i moli, ' + moor.length + ' barche ormeggiate', WHY);

// ---------- gozzi in secca sulle spiagge
const G = TYPES[0], beach = [];
{
  const cand = [];
  for (let j = 2; j < NZ - 2; j += 2) for (let i = 2; i < NX - 2; i += 2) {
    const q = j * NX + i; if (LC[q] !== 4 || H[q] < 0.25 || H[q] > 1.6 || OB[q] || PI[q]) continue;
    const x = X0 + (i + 0.5) * GS, z = Z0 + (j + 0.5) * GS;
    let bd = 1e9, ba = 0;   // verso il mare: la direzione con l'acqua più vicina
    for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16, fx = Math.sin(a), fz = Math.cos(a); for (let d = 2; d < 24; d += 1) if (hAt(x + fx * d, z + fz * d) < -0.6) { if (d < bd) { bd = d; ba = a; } break; } }
    if (bd > 16 || bd < 6) continue;
    if (!foot(x, z, ba, G.L, G.W, (px, pz) => { const h = hAt(px, pz), qq = cell(px, pz); return h > -0.3 && h < 2.6 && qq >= 0 && !OB[qq] && !PI[qq]; }, 0.4)) continue;
    // varo: il primo punto davanti alla prua con tutta la barca in acqua
    let lx = null, lz = null;
    for (let d = 4; d < 45; d += 1) { const px = x + Math.sin(ba) * d, pz = z + Math.cos(ba) * d; if (wetOK(G.L, G.W, -0.5)(px, pz, ba)) { lx = px; lz = pz; break; } }
    if (lx === null) continue;
    cand.push({ x, z, a: ba, lx, lz, h: hash(i, j) });
  }
  cand.sort((a, b) => a.h - b.h);
  const seeds = [];
  for (const c of cand) {
    if (seeds.some((s) => Math.hypot(s.x - c.x, s.z - c.z) < 260)) continue;
    seeds.push(c); const grp = [c];
    for (const d of cand) {   // il gruppetto: altri gozzi lì accanto, quasi paralleli
      if (grp.length >= 5) break;
      if (Math.hypot(d.x - c.x, d.z - c.z) > 28 || Math.cos(d.a - c.a) < 0.85 || grp.some((g) => Math.hypot(g.x - d.x, g.z - d.z) < 3.4)) continue;
      grp.push(d);
    }
    for (const g of grp) beach.push([R1(g.x), R1(g.z), R2(g.a), R1(g.lx), R1(g.lz), Math.floor(g.h * 97) % 8]);
  }
  console.log(cand.length + ' punti possibili sulle spiagge, ' + beach.length + ' gozzi in ' + seeds.length + ' gruppi');
}

// ---------- rotte al largo: distanza da terra su una griglia di 10 m, poi due linee lungo la costa
const lanes = [];
{
  const K = 4, cx = Math.floor(NX / K), cz = Math.floor(NZ / K), D = new Float32Array(cx * cz).fill(1e9);
  for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) {
    let land = false; for (let b = 0; b < K && !land; b++) for (let a = 0; a < K; a++) { const q = (j * K + b) * NX + i * K + a; if (H[q] > -0.6 || PI[q]) { land = true; break; } }
    if (land) D[j * cx + i] = 0;
  }
  // due passate (chamfer 3-4) per la distanza
  const s = GS * K, d1 = s, d2 = s * Math.SQRT2;
  for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) { const q = j * cx + i; let v = D[q]; if (i > 0) v = Math.min(v, D[q - 1] + d1); if (j > 0) { v = Math.min(v, D[q - cx] + d1); if (i > 0) v = Math.min(v, D[q - cx - 1] + d2); if (i < cx - 1) v = Math.min(v, D[q - cx + 1] + d2); } D[q] = v; }
  for (let j = cz - 1; j >= 0; j--) for (let i = cx - 1; i >= 0; i--) { const q = j * cx + i; let v = D[q]; if (i < cx - 1) v = Math.min(v, D[q + 1] + d1); if (j < cz - 1) { v = Math.min(v, D[q + cx] + d1); if (i < cx - 1) v = Math.min(v, D[q + cx + 1] + d2); if (i > 0) v = Math.min(v, D[q + cx - 1] + d2); } D[q] = v; }
  const sav = zones.find((z) => z.n === 'Savona'), cel = zones.find((z) => z.n === 'Celle Ligure');
  const ax = cel.x - sav.x, az = cel.z - sav.z, AL = Math.hypot(ax, az), ux = ax / AL, uz = az / AL;
  const margin = 150, xmax = X0 + NX * GS - margin, zmax = Z0 + NZ * GS - margin;
  for (const want of [300, 650]) {
    const pts = new Map();   // per ogni tratto lungo la costa, il punto alla distanza giusta più vicino alla costa
    for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) {
      const dd = D[j * cx + i]; if (Math.abs(dd - want) > 12) continue;
      const x = X0 + (i + 0.5) * s, z = Z0 + (j + 0.5) * s; if (x < X0 + margin || z < Z0 + margin || x > xmax || z > zmax) continue;
      const along = (x - sav.x) * ux + (z - sav.z) * uz, across = (x - sav.x) * -uz + (z - sav.z) * ux, k = Math.round(along / 200);
      const o = pts.get(k); if (!o || across < o.across) pts.set(k, { x, z, across });
    }
    const ks = [...pts.keys()].sort((a, b) => a - b); let line = [];
    const flush = () => { if (line.length >= 6) lanes.push(line.flatMap((p) => [Math.round(p.x), Math.round(p.z)])); line = []; };
    for (const k of ks) {
      const p = pts.get(k), q = line[line.length - 1];
      if (q) {   // il tratto tra i due punti deve stare tutto in acqua fonda
        const L = Math.hypot(p.x - q.x, p.z - q.z); let ok = L < 450;
        for (let t = 0; ok && t <= L; t += 10) if (hAt(q.x + (p.x - q.x) * t / L, q.z + (p.z - q.z) * t / L) > -3) ok = false;
        if (!ok) flush();
      }
      line.push(p);
    }
    flush();
  }
  console.log('rotte: ' + lanes.map((l) => l.length / 2 + ' punti').join(', '));
}

// ---------- porti per le mappe: gruppi di almeno 8 barche ormeggiate
const ports = [];
{
  const used = new Set();
  for (let i = 0; i < moor.length; i++) {
    if (used.has(i)) continue; const grp = [i]; used.add(i);
    for (let k = 0; k < grp.length; k++) for (let j = 0; j < moor.length; j++) if (!used.has(j) && Math.hypot(moor[j][0] - moor[grp[k]][0], moor[j][1] - moor[grp[k]][1]) < 60) { used.add(j); grp.push(j); }
    if (grp.length < 8) continue;
    let x = 0, z = 0; for (const j of grp) { x += moor[j][0]; z += moor[j][1]; } x /= grp.length; z /= grp.length;
    const zn = zoneAt(zones, x, z); ports.push({ x: Math.round(x), z: Math.round(z), n: grp.length, zone: zn ? (zn.town || zn.name) : '' });
  }
  console.log('porti: ' + ports.map((p) => `${p.zone} ${p.n}`).join(', '));
}
fs.writeFileSync(path.join(root, 'data/barche.json'), JSON.stringify({ v: 1, types: TYPES.map((t) => t.k), moor, beach, plane, lanes, ports }));
console.log('scritto data/barche.json');
