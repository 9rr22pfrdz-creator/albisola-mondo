// Negozi in cui si entra (gt46): per ogni bar, ristorante, negozio di vestiti, parrucchiere e concessionario mappato su
// OpenStreetMap una porta sulla facciata, e le armerie inventate di data/armerie.json (tools/armerie.mjs, restano la fonte).
// Regola della porta: sul lato del palazzo dove sta il negozio, alla sua posizione (0,1..0,9 del lato, come world.js e
// mappa.py), larga 1,3 m, tutta sul lato (35 cm di muro per parte) e dentro la campata della vetrina del negozio (signs.js,
// planEdge), senza toccare la porta di un altro negozio; il punto d'ingresso è 1,5 m fuori, sul marciapiede, e non deve
// cadere in un altro palazzo (i corpi sospesi su portici e pilotis non contano: sotto si passa). Se lì non va, la porta
// scorre lungo la campata a passi di 25 cm; se tutto il lato è chiuso (negozio agganciato a un muro in comune) va sul
// lato libero dello stesso palazzo più vicino, entro 30 m; altrimenti il negozio resta senza porta. Lati sotto i 2,5 m: niente.
// Uso: node tools/negozi.mjs   (scrive data/negozi.json; va rifatto quando cambiano i riquadri o le armerie)
// Voce: { id 'palazzo:lato:f', t riquadro del file, b palazzo, q lato, f posizione della porta sul lato (0..1), k tipo OSM,
//   c categoria, n nome (o la parola del mestiere), x z punto d'ingresso fuori, a direzione verso l'interno (atan2), w porta,
//   y quota della porta nei complessi su più livelli (tools/complessi.py), s 1 se sul lato della porta l'insegna del negozio non c'è (armerie inventate, porte spostate su un altro lato): va aggiunta }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { GUN, findGarages } = await import(pathToFileURL(path.join(root, 'js/garages.js')).href);
const GS = JSON.parse(fs.readFileSync(path.join(root, 'data/meta.json'))).gs;
const guns = JSON.parse(fs.readFileSync(path.join(root, 'data/armerie.json')));
// la parola del mestiere per i negozi senza nome: la stessa delle insegne (js/signs.js importa three, quindi si legge il testo)
const LABEL = Function('return ' + fs.readFileSync(path.join(root, 'js/signs.js'), 'utf8').match(/const LABEL = (\{[\s\S]*?\});/)[1])();
LABEL.armeria = LABEL.armeria || 'Armeria';
// categorie (bar come la famiglia 'bar' delle insegne); armi = le armerie inventate
const CATS = { bar: 'cafe bar pub coffee pastry tea', cibo: 'restaurant pizzeria fast_food ice_cream', moda: 'clothes shoes boutique bag leather outdoor sports',
  cura: 'hairdresser beauty', auto: 'car motorcycle' };
const KC = {}; for (const [c, l] of Object.entries(CATS)) for (const k of l.split(' ')) KC[k] = c;
const OUT = 1.5, DW = GUN.DW, JAMB = 0.35, MINL = 2.5, STEP = 0.25, BAYM = 0.15, NEAR = 30;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function inPoly(x, z, r) {
  let ins = false; const n = r.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) { const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; }
  return ins;
}

// tutti i riquadri: i palazzi, e quelli che toccano terra in una griglia da 20 m per la prova dei punti
const porte = new Map();   // portoni delle officine per lato di palazzo: lì niente porte di negozi
const TS = 200, alt = new Map();   // riquadri con le quote del terreno
const tiles = new Map(), grid = new Map(), CELL = 20, gk = (i, j) => i + ',' + j;
for (const f of fs.readdirSync(path.join(root, 'data/t')).sort()) {
  if (!f.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(root, 'data/t', f))), t = f.replace('.json', '');
  tiles.set(t, d.b || []); alt.set(Math.floor(d.ox / TS) + ',' + Math.floor(d.oz / TS), d);
  for (const g of findGarages(d, GS)) { const b = d.b[g.bi], k = b.id + ':' + g.q; if (!porte.has(k)) porte.set(k, []); porte.get(k).push([g.s0 - 0.3, g.s1 + 0.3]); }
  for (const b of d.b || []) {
    if (b.pz || b.lf || b.r.length < 6) continue;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < b.r.length; i += 2) { x0 = Math.min(x0, b.r[i]); x1 = Math.max(x1, b.r[i]); z0 = Math.min(z0, b.r[i + 1]); z1 = Math.max(z1, b.r[i + 1]); }
    const it = { b, bb: [x0, z0, x1, z1] };
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = gk(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(it); }
  }
}
// (gt60) b è il palazzo del negozio: chi sta tutto sotto o tutto sopra la sua porta (complessi su più livelli) non la chiude
const inside = (x, z, b) => (grid.get(gk(Math.floor(x / CELL), Math.floor(z / CELL))) || []).find((it) => x >= it.bb[0] && x <= it.bb[2] && z >= it.bb[1] && z <= it.bb[3] && inPoly(x, z, it.b.r) && !(b && it.b !== b && b.k === 'centro' && (it.b.y1 <= b.y0 + 0.5 || it.b.y0 >= b.y0 + 2.5)));
// il passaggio dalla porta al marciapiede è libero (punti a 0,3, 0,9 e 1,5 m fuori, al centro e ai due stipiti) e dietro
// la porta c'è il palazzo (mezzo metro dentro; scarta gli anelli che si incrociano su se stessi)
const free = (x, z, ux, uz, ox, oz, w, r, b) => [0, -w / 2, w / 2].every((s) => inPoly(x + ux * s - ox * 0.5, z + uz * s - oz * 0.5, r) &&
  [0.3, 0.9, OUT].every((dd) => !inside(x + ux * s + ox * dd, z + uz * s + oz * dd, b)));

// un lato del palazzo: estremo, direzione, normale esterna (girata se l'anello è al contrario: prova a 0,5 m fuori), campate
function side(b, q, at) {
  const r = b.r, n = r.length / 2, e = b.ed[q] || [0, 0, 0];
  let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
  const xa = r[q * 2], za = r[q * 2 + 1], dx = r[((q + 1) % n) * 2] - xa, dz = r[((q + 1) % n) * 2 + 1] - za, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  let ox = area > 0 ? uz : -uz, oz = area > 0 ? -ux : ux; const c = (at ?? 0.5) * L;
  if (inPoly(xa + ux * c + ox * 0.5, za + uz * c + oz * 0.5, r)) { ox = -ox; oz = -oz; }
  const gf = e[0] | 0, nb = Math.max(1, Math.round(L / 3.3));
  return { b, q, e, xa, za, ux, uz, ox, oz, L, gf, nb, bw: L / nb, front: gf === 0 || gf === 1 || gf === 2 || gf === 4, road: !!e[2] };
}
// (gt60) davanti a questa porta c'è il mare? Se il palazzo ha un lato all'asciutto la porta va lì; sui moli, tutti in acqua, resta dov'è
const bagnata = (S, cc) => { const x = S.xa + S.ux * cc + S.ox * OUT, z = S.za + S.uz * cc + S.oz * OUT, d = alt.get(Math.floor(x / TS) + ',' + Math.floor(z / TS)); if (!d) return false; const n = Math.round(Math.sqrt(d.h.length)); return d.h[Math.min(n - 1, Math.round((z - d.oz) / GS)) * n + Math.min(n - 1, Math.round((x - d.ox) / GS))] / 20 < -0.4; };
const doors = new Map(), mine = (S) => doors.get(S.b.id + ':' + S.q) || [];
// la porta più vicina a c0 tra lo e hi, a passi di 25 cm, lontana dalle altre porte del lato e col passaggio libero
function slide(S, c0, lo, hi, w, avoid = []) {
  const mx = Math.max(c0 - lo, hi - c0), M = mine(S);
  avoid = [...avoid, ...(porte.get(S.b.id + ':' + S.q) || []).map(([a, b]) => [a - w / 2, b + w / 2])];
  for (let s = 0; s <= mx + 1e-6; s += STEP) for (const sg of s ? [1, -1] : [1]) {
    const cv = c0 + s * sg; if (cv < lo - 1e-6 || cv > hi + 1e-6) continue;
    if (M.some((o) => Math.abs(o - cv) < w + 0.3) || avoid.some(([a, b]) => cv > a && cv < b)) continue;
    if (free(S.xa + S.ux * cv, S.za + S.uz * cv, S.ux, S.uz, S.ox, S.oz, w, S.b.r, S.b)) return cv;
  }
  return null;
}
const out = [], stat = { corti: 0, spostati: 0, girati: 0 }, drop = [], shut = [];
function emit(t, S, cc, sh, k, w, moved) {
  const M = mine(S); M.push(cc); doors.set(S.b.id + ':' + S.q, M);
  const f = +(cc / S.L).toFixed(3), x = S.xa + S.ux * cc + S.ox * OUT, z = S.za + S.uz * cc + S.oz * OUT, name = String(sh[0] || '');
  out.push({ id: S.b.id + ':' + S.q + ':' + f, t, b: S.b.id, q: S.q, f, k, c: KC[k], n: name || LABEL[k] || k, x: +x.toFixed(1), z: +z.toFixed(1), a: +Math.atan2(-S.ox, -S.oz).toFixed(3), w: +w.toFixed(2),
    ...(moved ? { s: 1 } : {}), ...(S.b.k === 'centro' ? { y: S.b.y0 } : {}) });   // y: quota della porta, se non è quella della strada
}
// 1) ogni negozio sul suo lato, nella sua campata
for (const [t, B] of tiles) for (const b of B) {
  const n = b.r.length / 2; if (n < 3 || !b.ed || b.pz) continue;
  for (let q = 0; q < n; q++) {
    const e = b.ed[q]; if (!e || !e[3] || !e[3].length) continue;
    for (const sh of e[3]) {
      const k = String(sh[3] || ''); if (!KC[k]) continue;   // i tipi col '!' (solo insegna) non hanno porta
      const raw = +sh[1] || 0.5, S = side(b, q, clamp(raw, 0.1, 0.9));
      if (S.L < MINL) { stat.corti++; drop.push(['lato corto', k, sh[0] || LABEL[k], t, b.id, q]); continue; }
      const w = Math.min(DW, S.L - 0.7);
      let lo = w / 2 + JAMB, hi = S.L - w / 2 - JAMB;
      if (S.front) { const kb = clamp(Math.floor(raw * S.nb), 0, S.nb - 1), blo = kb * S.bw + w / 2 + BAYM, bhi = (kb + 1) * S.bw - w / 2 - BAYM; if (blo <= bhi) { lo = Math.max(lo, blo); hi = Math.min(hi, bhi); } }
      const c0 = clamp(clamp(raw, 0.1, 0.9) * S.L, lo, hi), cc = slide(S, c0, lo, hi, w);
      if (cc === null || bagnata(S, cc)) { shut.push({ t, S, sh, k, w, c0, cc }); continue; }
      if (Math.abs(cc - c0) > 1e-6) stat.spostati++;
      emit(t, S, cc, sh, k, w, 0);
    }
  }
}
// 2) lato chiuso da un altro palazzo (il negozio è stato agganciato a un muro in comune): la porta va sul lato libero
// dello stesso palazzo più vicino al negozio, entro 30 m, meglio se dà su una via, mai sulla vetrina di un altro negozio
for (const { t, S, sh, k, w, c0, cc: c1 } of shut) {
  const b = S.b, n = b.r.length / 2, px = S.xa + S.ux * c0, pz = S.za + S.uz * c0; let best = null;
  for (let q = 0; q < n; q++) {
    if (q === S.q) continue;
    const R = side(b, q); if (R.L < MINL) continue;
    const ww = Math.min(DW, R.L - 0.7), lo = ww / 2 + JAMB, hi = R.L - ww / 2 - JAMB; if (lo > hi) continue;
    const avoid = R.front ? (R.e[3] || []).map((s) => { const kb = clamp(Math.floor((+s[1] || 0.5) * R.nb), 0, R.nb - 1); return [kb * R.bw - ww / 2, (kb + 1) * R.bw + ww / 2]; }) : [];
    const cp = clamp((px - R.xa) * R.ux + (pz - R.za) * R.uz, lo, hi), cc = slide(R, cp, lo, hi, ww, avoid); if (cc === null) continue;
    const d = Math.hypot(R.xa + R.ux * cc - px, R.za + R.uz * cc - pz), sc = d + (R.road ? 0 : 10) + (bagnata(R, cc) ? 1000 : 0);
    if (d <= NEAR && (!best || sc < best.sc)) best = { R, cc, ww, sc };
  }
  if (c1 !== null && (!best || best.sc > 999)) { emit(t, S, c1, sh, k, w, 0); continue; }
  if (!best) { drop.push(['chiuso', k, sh[0] || LABEL[k], t, b.id, S.q]); continue; }
  stat.girati++; emit(t, best.R, best.cc, sh, k, best.ww, 1);
}
// stesso negozio mappato due volte (nodo e area): vale la prima porta
const seen = []; let doppi = 0;
for (const o of out.splice(0)) { if (o.n !== (LABEL[o.k] || o.k) && seen.some((p) => p.k === o.k && p.n === o.n && Math.hypot(p.x - o.x, p.z - o.z) < NEAR)) doppi++; else { seen.push(o); out.push(o); } }
// armerie: la porta e il punto d'ingresso già scelti da tools/armerie.mjs
for (const g of guns) out.push({ id: g.b + ':' + g.q + ':' + g.f, t: g.t, b: g.b, q: g.q, f: g.f, k: 'armeria', c: 'armi', n: g.n, x: g.x, z: g.z, a: g.a, w: DW, s: 1 });

const ORD = Object.keys(CATS).concat('armi');
out.sort((p, q) => ORD.indexOf(p.c) - ORD.indexOf(q.c) || (p.k < q.k ? -1 : p.k > q.k ? 1 : 0) || (p.id < q.id ? -1 : 1));
fs.writeFileSync(path.join(root, 'data/negozi.json'), '[\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n');
// resoconto: quanti per categoria e per tipo, e quelli rimasti senza porta
console.log(out.length + ' negozi con la porta in data/negozi.json');
for (const c of ORD) {
  const L = out.filter((o) => o.c === c), K = {}; for (const o of L) K[o.k] = (K[o.k] || 0) + 1;
  console.log(' ', c.padEnd(5), String(L.length).padStart(4), ' ', Object.entries(K).sort((p, q) => q[1] - p[1]).map(([k, v]) => k + ' ' + v).join(', '));
}
console.log('  porte spostate nella campata: ' + stat.spostati + '; sul lato libero vicino (il loro è chiuso da un altro palazzo): ' + stat.girati + '; doppi tolti: ' + doppi + '; senza porta: ' + drop.length);
for (const d of drop) console.log('   -', ...d);
