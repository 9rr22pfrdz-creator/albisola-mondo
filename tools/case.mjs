// Case (gt53): appartamenti in vendita e un rifugio per città, scelti dal gioco tra i portoni dei palazzi veri.
// Regola del portone: un palazzo d'abitazione (condominio o centro storico) di almeno tre piani, sul lato con il piano terra
// d'abitazione (famiglia 0: portone e finestre con le inferriate) che dà su una via di città; il portone (1,4 m) sta in mezzo
// alla campata più vicina al centro del lato, con il passaggio fino al marciapiede libero (come le porte dei negozi,
// tools/negozi.mjs) e lontano almeno 4 m dalle porte dei negozi. Città: la più vicina tra Savona, Albisola (Marina e
// Superiore) e Celle, e solo dove attorno ci sono negozi (non le case sparse dell'entroterra).
// Taglia e piano: monolocale al primo o al secondo piano, bilocale a metà, attico all'ultimo piano (palazzi da quattro piani in su).
// Prezzo: base per taglia, di più sul lungomare (entro 120 m dal mare) e in centro (vicino al centro del paese o con tanti
// negozi attorno), un poco diverso da casa a casa. Il rifugio (uno per città) è un monolocale che si ha già, gratis.
// Case già pubblicate (gt56): chi gioca le ha comprate, e il salvataggio le ricorda con l'id. Lo strumento legge il data/case.json
// che trova e, dove il portone esiste ancora (stesso palazzo, o quello che ora sta nello stesso punto), tiene id, ordine, taglia,
// nome e prezzo, aggiornando solo lato, punto e quota; le case nuove, se ne mancano, vanno in fondo. Quelle sparite finiscono in
// data/vecchi.json (js/vecchi.js: rimborso o casa vicina). L'id quindi è solo un nome: lato e posizione veri sono q e f.
// Uso: node tools/case.mjs   (scrive data/case.json; va rifatto quando cambiano i riquadri o i negozi)
// Voce: { id 'palazzo:lato:f', t riquadro, b palazzo, q lato, f posizione del portone (0..1), c 'casa', n nome, x z punto
//   d'ingresso fuori, a direzione verso l'interno, w portone, sz 'mono'|'bilo'|'attico', fl piano, fy quota del pavimento,
//   p prezzo (0 per il rifugio), free 1 rifugio, town, sea 1 lungomare, cen 1 centro, st via }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(fs.readFileSync(path.join(root, 'data/meta.json')));
const net = JSON.parse(fs.readFileSync(path.join(root, 'data/net.json')));
const zones = JSON.parse(fs.readFileSync(path.join(root, 'data/zones.json')));
const shopsDoors = JSON.parse(fs.readFileSync(path.join(root, 'data/negozi.json')));
const OUT = 1.5, DW = 1.4, JAMB = 0.5, MINL = 4, SPACE = 120, CELL = 20;
const TOWN = { Savona: 'Savona', 'Albissola Marina': 'Albisola', 'Albisola Superiore': 'Albisola', 'Celle Ligure': 'Celle' };
// quante per città e per taglia (in vendita; più il rifugio)
const WANT = { Savona: { mono: 3, bilo: 4, attico: 3 }, Albisola: { mono: 2, bilo: 3, attico: 2 }, Celle: { mono: 2, bilo: 2, attico: 2 } };
const BASE = { mono: 12000, bilo: 28000, attico: 75000 }, LABEL = { mono: 'Monolocale', bilo: 'Bilocale', attico: 'Attico' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
function inPoly(x, z, r) {
  let ins = false; const n = r.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) { const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; }
  return ins;
}

// vie di città (come le armerie): segmenti in una griglia da 50 m
const segs = new Map(), SC = 50;
for (const e of net.edges) {
  const rank = e[3], f = e[7], P = e[9]; if (rank < 4 || rank > 8 || (f & 2) || !(f & 128)) continue;
  for (let i = 3; i < P.length; i += 3) {
    const s = [P[i - 3], P[i - 2], P[i], P[i + 1]];
    for (let gi = Math.floor(Math.min(s[0], s[2]) / SC); gi <= Math.floor(Math.max(s[0], s[2]) / SC); gi++)
      for (let gj = Math.floor(Math.min(s[1], s[3]) / SC); gj <= Math.floor(Math.max(s[1], s[3]) / SC); gj++) { const k = gi + ',' + gj; if (!segs.has(k)) segs.set(k, []); segs.get(k).push(s); }
  }
}
function roadDist(x, z) {
  let best = 1e9; const gi = Math.floor(x / SC), gj = Math.floor(z / SC);
  for (let i = gi - 1; i <= gi + 1; i++) for (let j = gj - 1; j <= gj + 1; j++) for (const s of segs.get(i + ',' + j) || []) {
    const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1e-9, u = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / l2, 0, 1);
    best = Math.min(best, Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u));
  }
  return best;
}

// riquadri: palazzi (griglia per la prova dei punti), negozi (per il centro), mare (punti a 10 m sotto lo zero)
const tiles = new Map(), grid = new Map(), gk = (i, j) => i + ',' + j, shops = [], sea = new Map(), SEA = 40;
for (const f of fs.readdirSync(path.join(root, 'data/t')).sort()) {
  if (!f.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(root, 'data/t', f))), t = f.replace('.json', '');
  tiles.set(t, d.b || []);
  const n = Math.round(Math.sqrt(d.h.length)), gs = meta.gs || 2.5;
  for (let j = 0; j < n; j += 4) for (let i = 0; i < n; i += 4) if (d.h[j * n + i] < -10) { const x = d.ox + i * gs, z = d.oz + j * gs, k = gk(Math.floor(x / SEA), Math.floor(z / SEA)); if (!sea.has(k)) sea.set(k, []); sea.get(k).push([x, z]); }
  for (const b of d.b || []) {
    const r = b.r, nn = r.length / 2;
    for (let q = 0; q < (b.ed || []).length; q++) for (const sh of (b.ed[q] && b.ed[q][3]) || []) { const tt = +sh[1] || 0.5; shops.push([r[q * 2] + (r[((q + 1) % nn) * 2] - r[q * 2]) * tt, r[q * 2 + 1] + (r[((q + 1) % nn) * 2 + 1] - r[q * 2 + 1]) * tt]); }
    if (b.pz || b.lf || r.length < 6) continue;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
    const it = { b, bb: [x0, z0, x1, z1] };
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = gk(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(it); }
  }
}
const inside = (x, z) => (grid.get(gk(Math.floor(x / CELL), Math.floor(z / CELL))) || []).find((it) => x >= it.bb[0] && x <= it.bb[2] && z >= it.bb[1] && z <= it.bb[3] && inPoly(x, z, it.b.r));
const free = (x, z, ux, uz, ox, oz, w, r) => [0, -w / 2, w / 2].every((s) => inPoly(x + ux * s - ox * 0.5, z + uz * s - oz * 0.5, r) &&
  [0.3, 0.9, OUT, 2.5].every((dd) => !inside(x + ux * s + ox * dd, z + uz * s + oz * dd)));
function seaDist(x, z) {
  let best = 1e9; const gi = Math.floor(x / SEA), gj = Math.floor(z / SEA);
  for (let i = gi - 5; i <= gi + 5; i++) for (let j = gj - 5; j <= gj + 5; j++) for (const [sx, sz] of sea.get(gk(i, j)) || []) best = Math.min(best, Math.hypot(sx - x, sz - z));
  return best;
}
const shopNear = (x, z, R) => shops.reduce((k, p) => k + (Math.abs(p[0] - x) < R && Math.abs(p[1] - z) < R && Math.hypot(p[0] - x, p[1] - z) < R ? 1 : 0), 0);
const { zoneAt } = await import(pathToFileURL(path.join(root, 'js/hud.js')).href);   // (gt63) il comune dai confini veri
const centers = Object.keys(TOWN).map((n) => zones.find((q) => q.n === n));

// i portoni possibili di un palazzo d'abitazione: uno per lato d'abitazione su strada, nella campata libera più vicina al centro.
// all: tutte le campate libere, non solo la più centrale (serve a ritrovare il portone di una casa già pubblicata)
const floorsOf = (b) => Math.round((b.y1 - b.y0) / b.fh);
function doorsOf(b, all = false) {
  const D = [];
  if (b.pz || b.lf || !b.ed || (b.k !== 'condo' && b.k !== 'storico')) return D;
  const r = b.r, n = r.length / 2; if (n < 3 || floorsOf(b) < 3) return D;
  let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
  for (let q = 0; q < n; q++) {
    const e = b.ed[q]; if (!e || (e[0] | 0) !== 0 || !e[2] || (e[3] && e[3].length)) continue;
    const xa = r[q * 2], za = r[q * 2 + 1], dx = r[((q + 1) % n) * 2] - xa, dz = r[((q + 1) % n) * 2 + 1] - za, L = Math.hypot(dx, dz); if (L < MINL) continue;
    const ux = dx / L, uz = dz / L; let ox = area > 0 ? uz : -uz, oz = area > 0 ? -ux : ux;
    if (inPoly(xa + ux * L / 2 + ox * 0.5, za + uz * L / 2 + oz * 0.5, r)) { ox = -ox; oz = -oz; }
    const nb = Math.max(1, Math.round(L / 3.3)), bw = L / nb;
    // campate dal centro del lato verso i capi
    const bays = [...Array(nb).keys()].sort((p, s) => Math.abs(p + 0.5 - nb / 2) - Math.abs(s + 0.5 - nb / 2));
    for (const k of bays) {
      const c = clamp((k + 0.5) * bw, DW / 2 + JAMB, L - DW / 2 - JAMB), px = xa + ux * c, pz = za + uz * c;
      if (!free(px, pz, ux, uz, ox, oz, DW, r)) continue;
      const x = px + ox * OUT, z = pz + oz * OUT;
      if (roadDist(px + ox * 3, pz + oz * 3) > 14) continue;
      if (shopsDoors.some((o) => Math.abs(o.x - x) < 6 && Math.abs(o.z - z) < 6 && Math.hypot(o.x - x, o.z - z) < 4)) continue;
      D.push({ q, f: c / L, x, z, a: Math.atan2(-ox, -oz), L });
      if (!all) break;
    }
  }
  return D;
}
// candidati per le case nuove: un portone per palazzo, sul lato più lungo
const cand = [];
for (const [t, B] of tiles) for (const b of B) {
  let best = null; for (const d of doorsOf(b)) if (!best || d.L > best.L) best = d;
  if (!best) continue;
  const floors = floorsOf(b);
  const zn = zoneAt(zones, best.x, best.z), town = zn && { n: zn.town || zn.name };
  if (!town || !TOWN[town.n]) continue;
  const sn = shopNear(best.x, best.z, 150); if (sn < 6) continue;
  const cd = Math.min(...centers.filter((q) => TOWN[q.n] === TOWN[town.n]).map((q) => Math.hypot(q.x - best.x, q.z - best.z)));
  cand.push({ t, b, floors, ...best, town: TOWN[town.n], sea: seaDist(best.x, best.z) < 120, cen: cd < 350 || sn >= 30, sn });
}

// scelta: per città, prima il rifugio (monolocale in una via con negozi, non sul lungomare né in pieno centro: casa modesta),
// poi per ogni taglia alternando lungomare, centro e il resto; sempre ad almeno SPACE m dalle case già prese
const pick = [];
// prima le case già pubblicate: lo stesso palazzo (o, se è stato rinumerato, quello che ora ha un portone lì accanto)
const SAME = 60, RENUM = 12;   // m: quanto può essersi spostato il portone nello stesso palazzo, e in un altro
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(root, f))); } catch (e) { return d; } };
const oldHomes = readJ('data/case.json', []), gone = [];
for (const o of oldHomes) {
  let best = null, bd = 1e9;
  for (const [t, B] of tiles) for (const b of B) {
    const same = b.id === o.b, m = same ? SAME : RENUM; if (!same && !(Math.abs(b.r[0] - o.x) < 150 && Math.abs(b.r[1] - o.z) < 150)) continue;
    if (floorsOf(b) < (o.sz === 'attico' ? 4 : 3)) continue;
    for (const d of doorsOf(b, true)) { const dd = Math.hypot(d.x - o.x, d.z - o.z) + (same ? 0 : 1); if (dd < m && dd < bd) { bd = dd; best = { t, b, floors: floorsOf(b), ...d }; } }
  }
  if (best) pick.push({ ...best, town: o.town, sz: o.sz, free: o.free, sea: o.sea, cen: o.cen, old: o, moved: bd }); else gone.push(o);
}
const kept = pick.length;
const far = (c) => pick.every((p) => Math.hypot(p.x - c.x, p.z - c.z) >= SPACE);
const sizeOk = (c, sz) => (sz === 'attico' ? c.floors >= 4 : sz === 'bilo' ? c.floors >= 3 : true);
for (const town of Object.keys(WANT)) {
  const C = cand.filter((c) => c.town === town).sort((p, q) => q.sn - p.sn || (p.b.id < q.b.id ? -1 : 1));
  const ref = !pick.some((p) => p.town === town && p.free) && (C.find((c) => !c.sea && !c.cen && far(c)) || C.find((c) => far(c)));
  if (ref) pick.push({ ...ref, sz: 'mono', free: 1 });
  for (const sz of ['attico', 'bilo', 'mono']) {
    const prefs = [(c) => c.sea, (c) => c.cen && !c.sea, (c) => !c.sea && !c.cen];
    for (let k = 0, got = pick.filter((p) => p.old && p.town === town && p.sz === sz && !p.free).length, miss = 0; got < WANT[town][sz] && miss < 3; k++) {
      const pr = prefs[k % 3], c = C.find((q) => pr(q) && sizeOk(q, sz) && far(q));
      if (c) { pick.push({ ...c, sz }); got++; miss = 0; } else miss++;
    }
  }
}
const ord = (n) => (n === 1 ? 'primo' : n === 2 ? 'secondo' : n === 3 ? 'terzo' : n === 4 ? 'quarto' : n === 5 ? 'quinto' : n === 6 ? 'sesto' : n === 7 ? 'settimo' : n === 8 ? 'ottavo' : n + '°');
const VP = 'data/vecchi.json', VE = readJ(VP, { v: 1, case: {} });
const used = new Set([...Object.keys(VE.case || {}), ...oldHomes.map((o) => o.id)]);
const out = pick.map((c) => {
  if (c.old) {   // già pubblicata: resta quella che è, con lato, punto e quota di adesso
    const o = c.old, fl = c.sz === 'attico' ? c.floors - 1 : Math.min(o.fl, c.floors - 1);
    return { ...o, t: c.t, b: c.b.id, q: c.q, f: +c.f.toFixed(3), x: +c.x.toFixed(1), z: +c.z.toFixed(1), a: +c.a.toFixed(3), fl, fo: ord(fl), fy: +(c.b.y0 + fl * c.b.fh).toFixed(2), fh: +c.b.fh.toFixed(3) };
  }
  const fl = c.sz === 'attico' ? c.floors - 1 : c.sz === 'bilo' ? clamp(Math.round(c.floors / 2), 2, c.floors - 1) : 1 + Math.floor(hash(c.b.id) * 2) % Math.max(1, c.floors - 1);
  const k = (c.sea ? 1.6 : 1) * (c.cen ? 1.3 : 1) * (1 + fl * 0.03) * (0.9 + hash(c.b.id + 'p') * 0.2);
  const p = c.free ? 0 : Math.round(BASE[c.sz] * k / 500) * 500;
  const st = String(c.b.st || '');
  let id = c.b.id + ':' + c.q + ':' + c.f.toFixed(3); while (used.has(id)) id += 'b'; used.add(id);   // mai l'id di un'altra casa, nemmeno di una che non c'è più
  return { id, t: c.t, b: c.b.id, q: c.q, f: +c.f.toFixed(3), c: 'casa', n: c.free ? 'Il tuo rifugio' : LABEL[c.sz] + (st ? ' in ' + st : ''),
    x: +c.x.toFixed(1), z: +c.z.toFixed(1), a: +c.a.toFixed(3), w: DW, sz: c.sz, fl, fo: ord(fl), fy: +(c.b.y0 + fl * c.b.fh).toFixed(2), fh: +c.b.fh.toFixed(3), p,
    ...(c.free ? { free: 1 } : {}), town: c.town, ...(c.sea ? { sea: 1 } : {}), ...(c.cen ? { cen: 1 } : {}), st };
});
fs.writeFileSync(path.join(root, 'data/case.json'), '[\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n');
if (gone.length) {   // le case che non ci sono più: posto, prezzo, taglia, città (e se era un rifugio)
  VE.case = VE.case || {}; for (const o of gone) VE.case[o.id] = [o.x, o.z, o.p, o.sz, o.town, o.free || 0];
  fs.writeFileSync(path.join(root, VP), JSON.stringify(VE) + '\n');
}
console.log(cand.length + ' portoni possibili; ' + out.length + ' case in data/case.json: ' + kept + ' già pubblicate, ' + (out.length - kept) + ' nuove, ' + gone.length + ' sparite');
for (const p of pick) if (p.old && p.moved > 0.2) console.log('  spostata di ' + p.moved.toFixed(1) + ' m:', p.old.id, p.old.b === p.b.id ? '' : '→ ' + p.b.id);
for (const o of gone) console.log('  sparita:', o.id, o.n, o.x, o.z);
for (const o of out) console.log(' ', o.town.padEnd(9), (o.free ? 'rifugio' : o.sz).padEnd(8), String(o.fl).padStart(2) + '°', (o.sea ? 'mare ' : '     ') + (o.cen ? 'centro' : '      '), String(o.p).padStart(7), '€ ', o.n, o.x, o.z);
