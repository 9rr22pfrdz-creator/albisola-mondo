// Armerie (gt44): in Italia non sono sulle mappe, quindi si inventano. Regola: tra le vetrine senza negozio mappato in cui
// sta una stanza di negozio (js/garages.js, gunSpots) e che danno su una via di città, si prende la più frequentata
// (più negozi veri nel raggio di 150 m), poi la più frequentata ad almeno un chilometro da quelle già prese, e così via,
// finché restano posti con un po' di negozi attorno (i paesini isolati dell'entroterra no).
// I nomi sono inventati. Uso: node tools/armerie.mjs   (scrive data/armerie.json; va rifatto quando cambiano i riquadri)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { gunSpots } = await import(pathToFileURL(path.join(root, 'js/garages.js')).href);
const meta = JSON.parse(fs.readFileSync(path.join(root, 'data/meta.json')));
const net = JSON.parse(fs.readFileSync(path.join(root, 'data/net.json')));
const NAMES = ['Armeria Il Mirino', 'Armeria Bersaglio', 'Caccia e Tiro Il Falco', 'Armeria La Cartuccia', 'Armeria Sparviero', 'Armeria Il Bossolo',
  'Tiro e Caccia La Lepre', 'Armeria Grilletto', 'Armeria Il Cinghiale', 'Armeria Polvere Nera', 'Armeria Il Segugio', 'Armeria Fondina'];
const SPACE = 1000, MAX = 10, MIN = 14;   // distanza minima tra due armerie; al massimo dieci; solo dove ci sono almeno una dozzina di negozi attorno

// vie di città (residenziali fino alle principali, niente gallerie né autostrade), a segmenti in una griglia da 50 m
const segs = new Map(), CELL = 50;
for (const e of net.edges) {
  const rank = e[3], f = e[7], P = e[9]; if (rank < 4 || rank > 8 || (f & 2) || !(f & 128)) continue;
  for (let i = 3; i < P.length; i += 3) {
    const s = [P[i - 3], P[i - 2], P[i], P[i + 1]];   // P: x, z, y
    for (let gi = Math.floor(Math.min(s[0], s[2]) / CELL); gi <= Math.floor(Math.max(s[0], s[2]) / CELL); gi++)
      for (let gj = Math.floor(Math.min(s[1], s[3]) / CELL); gj <= Math.floor(Math.max(s[1], s[3]) / CELL); gj++) { const k = gi + ',' + gj; if (!segs.has(k)) segs.set(k, []); segs.get(k).push(s); }
  }
}
function roadDist(x, z) {
  let best = 1e9; const gi = Math.floor(x / CELL), gj = Math.floor(z / CELL);
  for (let i = gi - 1; i <= gi + 1; i++) for (let j = gj - 1; j <= gj + 1; j++) for (const s of segs.get(i + ',' + j) || []) {
    const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1e-9, u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
    best = Math.min(best, Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u));
  }
  return best;
}

const spots = [], shops = [];
for (const f of fs.readdirSync(path.join(root, 'data/t')).sort()) {
  if (!f.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(root, 'data/t', f)));
  for (const b of d.b || []) for (let q = 0; q < (b.ed || []).length; q++) for (const sh of (b.ed[q] && b.ed[q][3]) || []) {
    const r = b.r, n = r.length / 2, t = +sh[1] || 0.5; shops.push([r[q * 2] + (r[((q + 1) % n) * 2] - r[q * 2]) * t, r[q * 2 + 1] + (r[((q + 1) % n) * 2 + 1] - r[q * 2 + 1]) * t]);
  }
  for (const g of gunSpots(d, meta.gs)) {
    const x = g.x + g.ox * 1.5, z = g.z + g.oz * 1.5;
    if (roadDist(g.x + g.ox * 3, g.z + g.oz * 3) > 14) continue;   // deve dare su una via
    spots.push({ t: f.replace('.json', ''), b: g.id, q: g.q, f: +(g.c / g.L).toFixed(4), x: +x.toFixed(1), z: +z.toFixed(1), a: +g.a.toFixed(3), area: g.RW * g.RD });
  }
}
for (const s of spots) s.score = shops.reduce((k, p) => k + (Math.hypot(p[0] - s.x, p[1] - s.z) < 150 ? 1 : 0), 0) + s.area * 0.05;
spots.sort((a, b) => b.score - a.score);
const pick = [];
for (const s of spots) { if (pick.length >= MAX || s.score < MIN) break; if (pick.every((p) => Math.hypot(p.x - s.x, p.z - s.z) >= SPACE)) pick.push(s); }
const out = pick.map((s, i) => ({ t: s.t, b: s.b, q: s.q, f: s.f, n: NAMES[i], x: s.x, z: s.z, a: s.a }));
fs.writeFileSync(path.join(root, 'data/armerie.json'), JSON.stringify(out));
console.log(spots.length + ' vetrine libere su una via; ' + out.length + ' armerie in data/armerie.json');
for (const [i, s] of pick.entries()) console.log(' ', NAMES[i].padEnd(24), s.x, s.z, 'negozi vicini', Math.round(s.score));
