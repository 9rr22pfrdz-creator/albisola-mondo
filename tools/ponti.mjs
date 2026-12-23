// Controllo dei livelli (gt60): ogni incrocio a quote diverse fra strade, autostrada, ferrovia e percorsi pedonali di tutta la
// mappa, i passaggi carrabili sotto i palazzi, i percorsi coperti a piedi e le linee ferroviarie, sul mondo già generato in data/ con le collisioni e la
// fisica vere del gioco (tools/mondo_nodo.mjs). Gli incroci vengono da OSM (data-src/osm): due vie che si tagliano in pianta
// senza nodo in comune stanno a livelli diversi, e dicono da sole chi sta sopra (layer, bridge, tunnel).
//   node tools/ponti.mjs [--giu esito.json] [--prima vecchio.json] [--data cartella] [--punto x,z,r] [--tutto]
// Per ognuno: la via di sotto ha il suolo alla sua quota, almeno 4,5 m liberi (3 m nei passaggi sotto i palazzi) e la
// carreggiata sgombra; quella di sopra è continua e senza niente di traverso; e un'auto vera ci passa nei due sensi.
import fs from 'node:fs';
import path from 'node:path';
import { apri, Car, specOf, VEH, root } from './mondo_nodo.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, ha = (n) => process.argv.includes('--' + n);
const DATI = arg('data', path.join(root, 'data')), PUNTO = arg('punto') ? arg('punto').split(',').map(Number) : null;
const { world, meta, J, dec, tutto, attorno } = apri(DATI);
const D2R = Math.PI / 180, R1 = (v, n = 1) => +v.toFixed(n), hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
if (PUNTO) attorno(PUNTO[0], PUNTO[1], 1); else tutto();
const qui = (x, z) => !PUNTO || hyp(x - PUNTO[0], z - PUNTO[1]) < (PUNTO[2] || 100);

// ---------- OSM: vie con nodi, in coordinate del mondo (stesso Mercatore trasverso di tools/geo.py)
const LL2 = (() => {
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), ep = e2 / (1 - e2), la0 = meta.origin.lat * D2R, lo0 = meta.origin.lng * D2R;
  const M = (p) => a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p)), M0 = M(la0);
  return (lon, lat) => { const p = lat * D2R, s = Math.sin(p), c = Math.cos(p), N = a / Math.sqrt(1 - e2 * s * s), T = (s / c) ** 2, C = ep * c * c, A = c * (lon * D2R - lo0); return [N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120), -(M(p) - M0 + N * s / c * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24))]; };
})();
const GUIDA = new Set('motorway motorway_link trunk trunk_link primary primary_link secondary secondary_link tertiary tertiary_link unclassified residential living_street service track road'.split(' '));
const PIEDI = new Set('footway path steps pedestrian cycleway bridleway'.split(' '));
const VIE = [], CASE = [], NT = new Map();
{
  const NP = new Map(), visti = new Set(), dir = path.join(root, 'data-src/osm'), att = (s) => Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.xml')).sort() : [];
  if (!files.length) { console.error('Manca data-src/osm: lanciare prima tools/fetch_base.py'); process.exit(2); }
  for (const f of files) {
    const S = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of S.matchAll(/<node ([^>]*?)(\/>|>([\s\S]*?)<\/node>)/g)) { const a = att(m[1]); if (NP.has(a.id)) continue; NP.set(a.id, LL2(+a.lon, +a.lat)); if (m[3]) { const t = {}; for (const q of m[3].matchAll(/<tag k="([^"]*)" v="([^"]*)"/g)) t[q[1]] = q[2]; if (Object.keys(t).length) NT.set(a.id, t); } }
    for (const m of S.matchAll(/<way ([^>]*?)>([\s\S]*?)<\/way>/g)) {
      const id = m[1].match(/id="(\d+)"/)[1]; if (visti.has(id)) continue; visti.add(id);
      const t = {}; for (const q of m[2].matchAll(/<tag k="([^"]*)" v="([^"]*)"/g)) t[q[1]] = q[2];
      const nd = [...m[2].matchAll(/<nd ref="(\d+)"/g)].map((q) => q[1]).filter((n) => NP.has(n)); if (nd.length < 2) continue;
      const hw = t.highway, tun = t.tunnel === 'yes' || t.tunnel === 'culvert', br = !!t.bridge && t.bridge !== 'no'; let k = null;
      if (t.building && t.building !== 'no') { CASE.push({ id, t, p: nd.map((n) => NP.get(n)) }); }
      if (t.railway && ['rail', 'light_rail', 'narrow_gauge'].includes(t.railway)) k = 'ferrovia';
      else if (hw && t.area !== 'yes' && GUIDA.has(hw) && !(t.access === 'no' && (hw === 'track' || tun))) k = 'strada'; else if (hw && t.area !== 'yes' && PIEDI.has(hw) && t.indoor !== 'yes') k = 'piedi';
      if (!k) continue;
      const W = { id, k, t, hw: hw || 'rail', tun, br, n: nd, p: nd.map((n) => NP.get(n)), lv: t.layer !== undefined && t.layer !== '' && !isNaN(+t.layer) ? +t.layer : br ? 1 : tun ? -1 : 0, nome: t.name || t.ref || '' };
      W.bb = [Math.min(...W.p.map((q) => q[0])), Math.min(...W.p.map((q) => q[1])), Math.max(...W.p.map((q) => q[0])), Math.max(...W.p.map((q) => q[1]))];
      VIE.push(W);
    }
  }
}
{ // vie aggiunte a mano (tools/vie_aggiunte.json), come le legge build_world.py
  const f = path.join(root, 'tools/vie_aggiunte.json'); if (fs.existsSync(f)) for (const a of JSON.parse(fs.readFileSync(f, 'utf8')).vie) { const p = a.xz; VIE.push({ id: String(a.id), k: GUIDA.has(a.tags.highway) ? 'strada' : 'piedi', t: a.tags, hw: a.tags.highway, tun: false, br: false, n: p.map((q) => 'a' + q), p, lv: 0, nome: a.tags.name || '', bb: [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))] }); }
}
const inMondo = (x, z, m = 12) => x > meta.x0 + m && z > meta.z0 + m && x < meta.x0 + meta.ntx * meta.tile - m && z < meta.z0 + meta.ntz * meta.tile - m;

// ---------- rete del gioco: assi con la quota di progetto
const net = J('net.json'), ARCHI = net.edges.map((e, i) => { const P = []; for (let k = 0; k < e[9].length; k += 3) P.push([e[9][k], e[9][k + 1], e[9][k + 2]]); return { i, a: e[0], b: e[1], nome: net.names[e[2]] || '', rank: e[3], hw: e[4], uno: e[5], f: e[7], P }; });
const CEL = 40, GA = new Map(), uscite = new Map();
for (const A of ARCHI) {
  for (const n of [A.a, A.b]) { if (!uscite.has(n)) uscite.set(n, []); uscite.get(n).push(A); }
  const s = new Set(); for (let k = 0; k + 1 < A.P.length; k++) { const [x0, z0] = A.P[k], [x1, z1] = A.P[k + 1], n = Math.ceil(hyp(x1 - x0, z1 - z0) / 20) + 1; for (let q = 0; q <= n; q++) for (const dx of [-8, 8]) for (const dz of [-8, 8]) s.add(Math.floor((x0 + (x1 - x0) * q / n + dx) / CEL) + ',' + Math.floor((z0 + (z1 - z0) * q / n + dz) / CEL)); }
  for (const c of s) { if (!GA.has(c)) GA.set(c, []); GA.get(c).push(A); }
}
/** arco del gioco che passa da (x, z) con la direzione (tx, tz): {A, s, y, d}; pref: +1 il più alto, -1 il più basso a pari posto */
function arcoIn(x, z, tx, tz, maxd = 5, pref = 0, extra = null) {
  let best = null;
  for (const A of GA.get(Math.floor(x / CEL) + ',' + Math.floor(z / CEL)) || []) {
    if (extra && !extra(A)) continue; let s = 0;
    for (let k = 0; k + 1 < A.P.length; k++) {
      const [x0, z0, y0] = A.P[k], [x1, z1, y1] = A.P[k + 1], dx = x1 - x0, dz = z1 - z0, L = hyp(dx, dz) || 1e-6, u = clamp(((x - x0) * dx + (z - z0) * dz) / (L * L), 0, 1), d = hyp(x - x0 - dx * u, z - z0 - dz * u);
      if (d < maxd && Math.abs(dx * tx + dz * tz) / L > 0.8) { const y = y0 + (y1 - y0) * u, v = d - pref * y * 0.4; if (!best || v < best.v) best = { A, s: s + L * u, y, d, v }; }
      s += L;
    }
  }
  return best;
}
const lung = (P) => { let s = 0; for (let k = 0; k + 1 < P.length; k++) s += hyp(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); return s; };
/** percorso di guida: l'arco A attorno all'ascissa s, prolungato sugli archi che proseguono più dritti, r metri per parte; punti ogni 0,5 m [x, z, y, semilarghezza, tx, tz, tunnel] */
function percorso(A, s, r) {
  const giro = (A0, fine) => {   // dal capo in poi: punti successivi
    const out = []; let tot = fine ? lung(A0.P) - s : s, cur = A0, nodo = fine ? A0.b : A0.a, q = fine ? A0.P.at(-1) : A0.P[0], p = fine ? A0.P.at(-2) : A0.P[1];
    const usati = new Set([A0.i]);
    while (tot < r + 5) {
      const hx = q[0] - p[0], hz = q[1] - p[1], hl = hyp(hx, hz) || 1; let b = null;
      for (const B of uscite.get(nodo) || []) { if (usati.has(B.i)) continue; for (const e of [0, 1]) { if ((e ? B.b : B.a) !== nodo) continue; const Q = e ? B.P.slice().reverse() : B.P, l = hyp(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) || 1, c = ((Q[1][0] - Q[0][0]) * hx + (Q[1][1] - Q[0][1]) * hz) / l / hl - (B.uno && B.uno !== cur.uno ? 0.2 : 0); if (c > 0.6 && (!b || c > b.c)) b = { c, B, Q, fin: e ? B.a : B.b }; } }
      if (!b) break; usati.add(b.B.i); for (const v of b.Q.slice(1)) out.push([...v, b.B.hw, b.B.f]); tot += lung(b.Q); cur = b.B; nodo = b.fin; q = b.Q.at(-1); p = b.Q.at(-2);
    }
    return out;
  };
  const P = [...giro(A, false).reverse(), ...A.P.map((q) => [...q, A.hw, A.f]), ...giro(A, true)], D = []; let c0 = 0;
  const C = [A.P[0], ...A.P.slice(1)]; { let t = 0; for (let k = 0; k + 1 < C.length; k++) { const L = hyp(C[k + 1][0] - C[k][0], C[k + 1][1] - C[k][1]); if (t + L >= s || k + 2 === C.length) { const u = clamp((s - t) / (L || 1), 0, 1); c0 = [C[k][0] + (C[k + 1][0] - C[k][0]) * u, C[k][1] + (C[k + 1][1] - C[k][1]) * u]; break; } t += L; } }
  for (let k = 0; k + 1 < P.length; k++) { const L = hyp(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); if (L < 0.01) continue; const n = Math.max(1, Math.round(L / 0.5)), tx = (P[k + 1][0] - P[k][0]) / L, tz = (P[k + 1][1] - P[k][1]) / L; for (let q = 0; q < n; q++) { const u = q / n; D.push([P[k][0] + (P[k + 1][0] - P[k][0]) * u, P[k][1] + (P[k + 1][1] - P[k][1]) * u, P[k][2] + (P[k + 1][2] - P[k][2]) * u, Math.min(P[k][3], P[k + 1][3]), tx, tz, P[k][4]]); } }
  let c = 0, bd = 1e9; D.forEach((q, i) => { const d = hyp(q[0] - c0[0], q[1] - c0[1]); if (d < bd) { bd = d; c = i; } });
  const i0 = Math.max(0, c - r * 2), i1 = Math.min(D.length, c + r * 2 + 1); return { D: D.slice(i0, i1), c: c - i0 };
}

// ---------- ostacoli: le stesse regole di urto di js/car.js per un'auto alla quota y (raggio r)
const inR = (x, z, r) => { let c = false; for (let a = 0, n = r.length / 2, b = n - 1; a < n; b = a++) { const xa = r[a * 2], za = r[a * 2 + 1], xb = r[b * 2], zb = r[b * 2 + 1]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c; } return c; };
const dSeg = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hyp(x - a - dx * t, z - b - dz * t); };
const MURI = ['muro', 'recinzione', 'siepe', 'muretto', 'cordolo', 'muro', 'siepe'];
function urto(near, x, z, y, r, morbidi = true) {
  for (const c of near) {
    if (c.r) { if (c.y1 !== undefined && c.y1 < y + 0.3 || c.y0 !== undefined && c.y0 > y + (c.lin ? 1.5 : 2.5)) continue; let h = inR(x, z, c.r); if (!h) for (let k = 0, n = c.r.length; k < n && !h; k += 2) h = dSeg(x, z, c.r[k], c.r[k + 1], c.r[(k + 2) % n], c.r[(k + 3) % n]) < r; if (h) return c.lin ? 'architrave' : 'palazzo'; }
    else if (c.c) { if (c.veh || c.b && (c.b.dead || !morbidi)) continue; if (c.y1 !== undefined && c.y1 < y + 0.3) continue; const y0 = c.y0 ?? world.groundAt(c.c[0], c.c[1]); if (y0 > y + 2.5 || y0 < y - 4) continue; if (hyp(x - c.c[0], z - c.c[1]) < r + c.c[2]) return c.b ? c.b.car ? 'auto ferma' : 'arredo' : 'palo'; }
    else if (c.seg) { if (y > c.y + 2.5 || y < c.y - 2.3 || c.w && !morbidi) continue; if (dSeg(x, z, ...c.seg) < (c.w ? r : r * 0.6)) return c.w ? MURI[c.w.k] || 'muretto ' + c.w.k : c.tun ? 'galleria' : 'muro duro'; }
  }
  return null;
}
/** impalcati sopra (x, z): quota dell'intradosso più bassa fra quelle sopra y + 1 */
function soffitto(x, z, y) {
  const t = world.tileAt(x, z); let m = 1e9, id = null; if (!t) return [m, id];
  for (const br of t.bridges) { const p = br.p, hw = br.w / 2 + (br.hw === 'rail' ? 0.6 : 0.8); for (let k = 0; k + 5 < p.length; k += 3) { const dx = p[k + 3] - p[k], dz = p[k + 5] - p[k + 2], L2 = dx * dx + dz * dz || 1, u = ((x - p[k]) * dx + (z - p[k + 2]) * dz) / L2; if (u < 0 || u > 1) continue; if (hyp(x - p[k] - dx * u, z - p[k + 2] - dz * u) > hw) continue; const b = p[k + 1] + (p[k + 4] - p[k + 1]) * u - (br.sl || br.sp || 0.9); if (b > y + 1 && b < m) { m = b; id = 'ponte ' + br.id; } } }
  for (const b of t.b || []) if (b.y0 > y + 1.5 && b.y0 < m && b.r && inR(x, z, b.r)) { m = b.y0; id = 'palazzo ' + b.id; }
  return [m, id];
}
const suolo = (x, z, y) => world.surfaceAt(x, z, y - 0.2);   // da y - 0,2: un impalcato fino a 1,4 m sopra tira su l'auto, come nel gioco

const LATO = new Set(['muro duro', 'galleria', 'muro', 'recinzione', 'siepe', 'muretto', 'arredo', 'auto ferma']);   // sul ciglio, nell'ultimo quarto della corsia: guardrail e muretti ci stanno di diritto
/** prova ferma: lungo il percorso, da -m a +m attorno al centro */
function ferma(Pc, m, sopra, basso = 4.5) {
  const { D, c } = Pc, es = {}; const seg = (k, v, q) => { if (v < 0.25 && LATO.has(k)) return; if (!es[k] || v > es[k].v) es[k] = { v: R1(v, 2), x: R1(q[0]), z: R1(q[1]) }; };
  let py = null;
  for (let i = Math.max(0, c - m * 2); i <= Math.min(D.length - 1, c + m * 2); i++) {
    const q = D[i], [x, z, y, hw, tx, tz] = q, near = world.nearColliders(x, z, hw + 2), W = Math.max(0.2, hw - 0.9), N = Math.max(1, Math.round(W / 0.5)); let lib = 0, tot = 0;
    for (let o = -N; o <= N; o++) {
      const f = o / N * W, X = x - tz * f, Z = z + tx * f, g = suolo(X, Z, y); tot++;
      const dy = g - y; if (dy > 0.35) seg('suolo alto', dy, [X, Z]); else if (dy < -0.35) seg('suolo basso', -dy, [X, Z]);
      const h = urto(near, X, Z, y, 0.75); if (h) seg(h, 1 - Math.abs(f) / (hw + 0.01), [X, Z]); else lib++;
      if (!sopra) { const [s, id] = soffitto(X, Z, y); const lm = id && id[1] === 'a' ? 3 : basso; if (s < y + lm - 0.05) { seg('luce', lm - s + y, [X, Z]); es.luce.id = id; es.luce.h = Math.min(es.luce.h ?? 99, R1(s - y, 2)); } }
    }
    const l = lib / tot; if (es.larg === undefined || l < es.larg.v) es.larg = { v: R1(l, 2), x: R1(x), z: R1(z) };
    const g = suolo(x, z, y); if (py !== null && Math.abs(g - py) > 0.25) seg('gradino', Math.abs(g - py), q); py = g;
  }
  if (es.larg && es.larg.v >= 0.999) delete es.larg;
  return es;
}
/** prova di guida vera lungo il percorso, corsia di destra; verso = 1 o -1. Restituisce il guaio peggiore o null */
function guida(Pc, verso, v = 12) {
  let D = Pc.D; if (verso < 0) D = D.slice().reverse().map((q) => [q[0], q[1], q[2], q[3], -q[4], -q[5], q[6]]);
  const due = Pc.uno ? 0 : 1, T = D.map((q) => { const o = due && q[3] >= 2.3 ? Math.min(q[3] - 1.2, q[3] / 2) : 0; return [q[0] - q[5] * o, q[1] + q[4] * o, q[2]]; });
  const car = new Car(world, specOf(VEH.maestrale)); car.place(T[0][0], T[0][1], Math.atan2(D[0][4], D[0][5])); car.y = suolo(T[0][0], T[0][1], T[0][2]); car.u = Math.min(v, 6);
  if (Math.abs(car.y - T[0][2]) > 2) return { t: 'partenza fuori quota', v: R1(car.y - T[0][2]), x: R1(T[0][0]), z: R1(T[0][1]) };
  let k = 0, fuori = null, urti = 0, um = 0, ux = 0, uz = 0, fermo = 0, n = 0; const lim = 60 * (T.length * 0.5 / 5 + 12);
  for (; n < lim; n++) {
    while (k < T.length - 1 && hyp(T[k][0] - car.x, T[k][1] - car.z) < 4.5) k++; if (k >= T.length - 1) break;
    let j = k, bd = 1e9; for (let q = Math.max(0, k - 24); q <= k; q++) { const d = hyp(T[q][0] - car.x, T[q][1] - car.z); if (d < bd) { bd = d; j = q; } }
    let da = Math.atan2(T[k][0] - car.x, T[k][1] - car.z) - car.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
    const f = D[Math.min(D.length - 1, k + 14)], cur = 1 - (f[4] * D[j][4] + f[5] * D[j][5]), vm = clamp(v / (1 + 9 * cur), 3.5, v);
    car.update(1 / 60, { thr: car.u < vm ? 0.6 : 0, brk: car.u > vm + 1 ? 0.5 : 0, steer: clamp(-da * 2.2, -1, 1), hand: 0 });
    for (const E of car.events) if (E.t === 'hit') { urti++; if (E.v > um) { um = E.v; ux = car.x; uz = car.z; } } car.events.length = 0;
    const e = car.y - T[j][2]; if (Math.abs(e) > 1.4 && (!fuori || Math.abs(e) > Math.abs(fuori.v))) fuori = { t: e > 0 ? 'salita di livello' : 'caduta', v: R1(e), x: R1(car.x), z: R1(car.z) };
    fermo = Math.abs(car.u) < 0.4 ? fermo + 1 : 0; if (fermo > 240) return { t: 'bloccata', v: R1(um), x: R1(car.x), z: R1(car.z) };
  }
  if (n >= lim) return { t: 'non arriva', v: k, x: R1(car.x), z: R1(car.z) };
  return fuori || (um > 2.5 ? { t: 'urto', v: R1(um), x: R1(ux), z: R1(uz) } : null);
}

// ---------- incroci a livelli diversi
const G2 = new Map(), C2 = 60; VIE.forEach((W, i) => { const s = new Set(); for (let k = 0; k + 1 < W.p.length; k++) { const [a, b] = [W.p[k], W.p[k + 1]]; for (let x = Math.floor(Math.min(a[0], b[0]) / C2); x <= Math.floor(Math.max(a[0], b[0]) / C2); x++) for (let z = Math.floor(Math.min(a[1], b[1]) / C2); z <= Math.floor(Math.max(a[1], b[1]) / C2); z++) { const c = x + ',' + z; if (!G2.has(c)) G2.set(c, []); G2.get(c).push([i, k]); } } });
const INC = [], fatti = new Set();
for (const L of G2.values()) for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
  const [i, k] = L[a], [j, l] = L[b]; if (i === j) continue; const U = VIE[i], V = VIE[j]; if (U.k !== 'strada' && V.k !== 'strada' && U.k !== 'ferrovia' && V.k !== 'ferrovia') continue;
  const K = i < j ? `${i},${k},${j},${l}` : `${j},${l},${i},${k}`; if (fatti.has(K)) continue; fatti.add(K);
  const p = U.p[k], p2 = U.p[k + 1], q = V.p[l], q2 = V.p[l + 1], rx = p2[0] - p[0], rz = p2[1] - p[1], sx = q2[0] - q[0], sz = q2[1] - q[1], den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue;
  const u = ((q[0] - p[0]) * sz - (q[1] - p[1]) * sx) / den, w = ((q[0] - p[0]) * rz - (q[1] - p[1]) * rx) / den; if (u < 0 || u > 1 || w < 0 || w > 1) continue;
  if (U.n[k] === V.n[l] || U.n[k] === V.n[l + 1] || U.n[k + 1] === V.n[l] || U.n[k + 1] === V.n[l + 1]) continue;
  const x = p[0] + rx * u, z = p[1] + rz * u; if (!inMondo(x, z) || !qui(x, z)) continue; const lu = hyp(rx, rz), lv = hyp(sx, sz);
  const A = { W: U, tx: rx / lu, tz: rz / lu }, B = { W: V, tx: sx / lv, tz: sz / lv }, su = U.lv === V.lv ? null : U.lv > V.lv ? A : B; INC.push({ x, z, A: su || A, B: su === B ? A : B, pari: !su });
}
const tipo = (W) => W.k === 'ferrovia' ? 'ferrovia' : W.hw.startsWith('motorway') ? 'autostrada' : W.k;
const nomeV = (W) => (W.nome || W.hw) + ' ' + W.id;
const LS = VEH.maestrale, ESITI = []; let provate = 0;
const semi = (S) => S.W.k === 'ferrovia' ? 2.6 : S.W.k === 'piedi' ? 1.5 : 4;
for (const I of INC) {
  const { A: S, B: G, x, z } = I, sn = Math.max(0.3, Math.abs(S.tx * G.tz - S.tz * G.tx)), r = { x: R1(x), z: R1(z), sopra: tipo(S.W) + ' ' + nomeV(S.W), sotto: tipo(G.W) + ' ' + nomeV(G.W), pari: I.pari || undefined, guai: [] };
  const aS = S.W.k === 'strada' ? arcoIn(x, z, S.tx, S.tz, 6, 0.6) : null, aG = G.W.k === 'strada' ? arcoIn(x, z, G.tx, G.tz, 6, -0.6) : null;
  const inTubo = (a) => a && (a.A.f & 2);
  if (S.W.tun && S.W.k !== 'strada' || G.W.tun && G.W.k !== 'strada') { ESITI.push({ ...r, salta: 'galleria di ferrovia o pedonale' }); continue; }
  // quota di chi sta sopra e di chi sta sotto, per il dislivello; il limite d'altezza segnato in OSM vale più della regola dei 4,5 m
  const mh = [G.W, S.W].map((W) => W.t.maxheight === 'below_default' ? 3.9 : parseFloat(W.t.maxheight)).filter((v) => v > 1.5), basso = mh.length ? Math.min(4.5, ...mh) : 4.5;
  if (aG) {
    const P = percorso(aG.A, aG.s, 45); P.uno = aG.A.uno; const m = Math.ceil((aS ? aS.A.hw + 1 : semi(S)) / sn + 5), e = ferma(P, m, false, basso); r.ySotto = R1(aG.y);
    r.fs = e; if (aS) { r.ySopra = R1(aS.y); if (aS.y - aG.y < (inTubo(aG) ? 6 : 4)) r.guai.push(`dislivello ${R1(aS.y - aG.y)}`); }
    for (const k of ['suolo alto', 'suolo basso', 'luce', 'palazzo', 'architrave', 'palo', 'muro duro', 'galleria', 'muro', 'recinzione', 'siepe', 'muretto', 'cordolo', 'auto ferma', 'arredo', 'gradino']) if (e[k]) r.guai.push(`sotto: ${k} ${k === 'luce' ? e.luce.h + ' m ' + e.luce.id : e[k].v} a ${e[k].x},${e[k].z}`);
    for (const v of aG.A.uno ? [1] : [1, -1]) { provate++; const g = guida(P, v); if (g) r.guai.push(`guida sotto ${v > 0 ? 'avanti' : 'indietro'}: ${g.t} ${g.v} a ${g.x},${g.z}`); }
  } else if (G.W.k === 'strada') r.manca = 'sotto';
  if (aS) {
    const P = percorso(aS.A, aS.s, 45); P.uno = aS.A.uno; const m = Math.ceil((aG ? aG.A.hw + 1 : semi(G)) / sn + 8), e = ferma(P, m, true); r.ySopra = R1(aS.y); r.fa = e;
    for (const k of ['suolo alto', 'suolo basso', 'palazzo', 'architrave', 'palo', 'muro duro', 'galleria', 'muro', 'recinzione', 'siepe', 'muretto', 'cordolo', 'auto ferma', 'arredo', 'gradino']) if (e[k]) r.guai.push(`sopra: ${k} ${e[k].v} a ${e[k].x},${e[k].z}`);
    for (const v of aS.A.uno ? [1] : [1, -1]) { provate++; const g = guida(P, v); if (g) r.guai.push(`guida sopra ${v > 0 ? 'avanti' : 'indietro'}: ${g.t} ${g.v} a ${g.x},${g.z}`); }
  } else if (S.W.k === 'strada') r.manca = (r.manca || '') + ' sopra';
  ESITI.push(r);
}

// ---------- passaggi carrabili sotto i palazzi: gli assi della rete che stanno sotto un corpo sospeso o dentro la sua pianta
const PASS = []; {
  for (const A of ARCHI) {
    if (A.f & 6) continue; let s = 0, on = null;
    for (let k = 0; k + 1 < A.P.length; k++) {
      const [x0, z0, y0] = A.P[k], [x1, z1, y1] = A.P[k + 1], L = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L));
      for (let q = 0; q < n; q++) {
        const u = q / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, y = y0 + (y1 - y0) * u; if (!inMondo(x, z) || !qui(x, z)) continue; const t = world.tileAt(x, z); let h = null;
        if (t) for (const b of t.b || []) if (b.y1 > y + 1 && b.r && inR(x, z, b.r)) { h = b; break; }
        if (h && !on) on = { A, s0: s + L * u, b: h.id, x, z }; else if (!h && on) { on.s1 = s + L * u; PASS.push(on); on = null; }
      }
      s += L;
    }
    if (on) { on.s1 = s; PASS.push(on); }
  }
}
for (const Q of PASS) {
  const P = percorso(Q.A, (Q.s0 + Q.s1) / 2, 30); P.uno = Q.A.uno; const e = ferma(P, Math.ceil((Q.s1 - Q.s0) / 2 + 3), false), r = { x: R1(Q.x), z: R1(Q.z), passaggio: Q.b, sotto: 'strada ' + (Q.A.nome || 'rango ' + Q.A.rank), lungo: R1(Q.s1 - Q.s0), largo: R1(Q.A.hw * 2), guai: [] };
  for (const k of ['suolo alto', 'suolo basso', 'luce', 'palazzo', 'architrave', 'palo', 'muro duro', 'muro', 'recinzione', 'siepe', 'muretto', 'auto ferma', 'arredo', 'gradino']) if (e[k]) r.guai.push(`${k} ${k === 'luce' ? e.luce.h + ' m' : e[k].v} a ${e[k].x},${e[k].z}`);
  for (const v of Q.A.uno ? [1] : [1, -1]) { provate++; const g = guida(P, v, 6); if (g) r.guai.push(`guida ${v > 0 ? 'avanti' : 'indietro'}: ${g.t} ${g.v} a ${g.x},${g.z}`); }
  ESITI.push(r);
}

// ---------- percorsi coperti a piedi (portici, passaggi sotto i palazzi): c'è sempre un varco largo almeno 1,6 m sul percorso, senza muri né colonne
for (const W of VIE) {
  if (W.k !== 'piedi' || W.lv < 0 || W.t.level && W.t.level !== '0' || !(W.t.tunnel === 'building_passage' || ['yes', 'arcade', 'colonnade'].includes(W.t.covered)) || W.hw === 'steps') continue;
  const r = { x: R1(W.p[0][0]), z: R1(W.p[0][1]), coperto: W.id, sotto: 'piedi ' + nomeV(W), guai: [] }, es = {}; let prova = 0;
  for (let k = 0; k + 1 < W.p.length; k++) {
    const [x0, z0] = W.p[k], [x1, z1] = W.p[k + 1], L = hyp(x1 - x0, z1 - z0), tx = (x1 - x0) / (L || 1), tz = (z1 - z0) / (L || 1);
    for (let s = 0; s <= L; s += 0.5) { const x = x0 + tx * s, z = z0 + tz * s; if (!inMondo(x, z) || !qui(x, z)) continue; prova++; const y = world.groundAt(x, z), near = world.nearColliders(x, z, 3.2), L2 = []; for (let i = -9; i <= 9; i++) L2.push(urto(near, x - tz * i * 0.25, z + tx * i * 0.25, y, 0.3, false));
      let ok = false; for (let i = 0; i + 4 < L2.length && !ok; i++) ok = !L2.slice(i, i + 5).some(Boolean); if (ok) continue;   // un varco largo 1,6 m entro 1,5 m dall'asse
      const h = L2[9] || L2.find(Boolean); es[h] = es[h] || { n: 0, x: R1(x), z: R1(z) }; es[h].n++; }
  }
  if (!prova) continue; for (const k in es) r.guai.push(`${k} chiude il passaggio per ${R1(es[k].n / 2)} m a ${es[k].x},${es[k].z}`); ESITI.push(r);
}

// ---------- ferrovie: binari disegnati (dec colore 4), quota lungo la linea, attraversamenti
const FERRO = []; for (const [k, L] of dec) for (const d of L) if (d[0] === 4) { const P = []; for (let q = 0; q < d[5].length; q += 2) P.push([d[5][q], d[5][q + 1]]); FERRO.push({ P, dk: d[6], L: lung(P) }); }
const quotaF = (x, z, dk) => { if (!dk) return world.groundAt(x, z); const t = world.tileAt(x, z); let b = null, bd = 6; for (const br of t ? t.bridges : []) { if (br.hw !== 'rail') continue; const p = br.p; for (let k = 0; k + 5 < p.length; k += 3) { const dx = p[k + 3] - p[k], dz = p[k + 5] - p[k + 2], u = clamp(((x - p[k]) * dx + (z - p[k + 2]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = hyp(x - p[k] - dx * u, z - p[k + 2] - dz * u); if (d < bd) { bd = d; b = p[k + 1] + (p[k + 4] - p[k + 1]) * u; } } } return b; };
const FG = { gradini: [], pendenze: [], palazzi: [], raso: [], giunti: [], senzaPonte: [] }; let kmF = 0;
const PL = new Set(); for (const W of VIE) if (W.k === 'ferrovia') for (const n of W.n) if (NT.get(n) && /crossing/.test(NT.get(n).railway || '')) PL.add(n);
const capi = [];
for (const F of FERRO) {
  if (F.L < 2) continue; kmF += F.L / 1000; let py = null, s = 0, ult = {}; const Y = [];
  const dir0 = [F.P[1][0] - F.P[0][0], F.P[1][1] - F.P[0][1]];
  for (let k = 0; k + 1 < F.P.length; k++) {
    const [x0, z0] = F.P[k], [x1, z1] = F.P[k + 1], L = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L)), tx = (x1 - x0) / (L || 1), tz = (z1 - z0) / (L || 1);
    for (let q = 0; q < n + (k + 2 === F.P.length ? 1 : 0); q++) {
      const u = q / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; if (!inMondo(x, z, 6) || !qui(x, z)) { py = null; continue; } const y = quotaF(x, z, F.dk), S = s + L * u; Y.push([S, y, x, z]);
      if (y === null) { if (!(S - ult.p < 20)) { ult.p = S; FG.senzaPonte.push([R1(x), R1(z)]); } continue; }
      if (py !== null && Math.abs(y - py) > 0.35) { if (!(S - ult.g < 8)) FG.gradini.push([R1(x), R1(z), R1(y - py, 2), F.dk]); ult.g = S; }
      py = y; const t = world.tileAt(x, z); if (t) for (const b of t.b || []) if (b.y1 > y + 1.5 && b.y0 < y + 4 && b.r && inR(x, z, b.r)) { if (ult.b !== b.id) FG.palazzi.push([R1(x), R1(z), b.id]); ult.b = b.id; }
      const a = arcoIn(x, z, -tz, tx, 0.7, 0, (A) => A.rank >= 2 && !(A.f & 2)); if (a && Math.abs(a.y - y) < 2.5) { if (!(S - ult.r < 12)) FG.raso.push([R1(x), R1(z), a.A.nome || 'rango ' + a.A.rank, R1(a.y - y, 2)]); ult.r = S; }
    }
    s += L;
  }
  for (let i = 0; i + 20 < Y.length; i += 10) { const a = Y[i], b = Y[i + 20]; if (a[1] === null || b[1] === null || b[0] - a[0] > 30) continue; const g = Math.abs(b[1] - a[1]) / (b[0] - a[0]); if (g > 0.045) { FG.pendenze.push([R1(a[2]), R1(a[3]), R1(g * 100), F.dk]); i += 40; } }
  if (Y.length) capi.push([Y[0], F], [Y.at(-1), F]);
}
for (let i = 0; i < capi.length; i++) for (let j = i + 1; j < capi.length; j++) { const [a, F] = capi[i], [b, H] = capi[j]; if (F === H || hyp(a[2] - b[2], a[3] - b[3]) > 1 || a[1] === null || b[1] === null) continue; if (Math.abs(a[1] - b[1]) > 0.35) FG.giunti.push([R1(a[2]), R1(a[3]), R1(Math.abs(a[1] - b[1]), 2), F.dk, H.dk]); }
// binari a raso che tagliano una strada: devono essere passaggi a livello (nodo in comune) anche in OSM
{ const nodiS = new Map(); for (const W of VIE) if (W.k === 'strada') W.n.forEach((n, i) => nodiS.set(n, W.p[i])); const veri = []; for (const W of VIE) if (W.k === 'ferrovia') W.n.forEach((n, i) => { if (nodiS.has(n) || PL.has(n)) veri.push(W.p[i]); }); FG.raso = FG.raso.map((q) => [...q, veri.some((v) => hyp(v[0] - q[0], v[1] - q[1]) < 14) ? 'in OSM' : 'NON in OSM']); }

// ---------- esito
const conta = (L) => L.filter((r) => r.guai && r.guai.length).length, inc = ESITI.filter((r) => r.sopra), pas = ESITI.filter((r) => r.passaggio), cop = ESITI.filter((r) => r.coperto);
const RIS = { incroci: inc.length, incrociGuai: conta(inc), incrociGuida: inc.filter((r) => r.guai.some((g) => g.startsWith('guida'))).length, passaggi: pas.length, passaggiGuai: conta(pas), passaggiGuida: pas.filter((r) => r.guai.some((g) => g.startsWith('guida'))).length, coperti: cop.length, copertiGuai: conta(cop), guidate: provate, kmBinari: R1(kmF), ferrovia: Object.fromEntries(Object.entries(FG).map(([k, v]) => [k, v.length])) };
if (arg('prima')) {   // confronto con un esito vecchio (--giu): i numeri fianco a fianco e i guai di guida nuovi
  const V = JSON.parse(fs.readFileSync(arg('prima'), 'utf8')), ch = (r) => [r.sopra, r.sotto, r.passaggio || r.coperto || ''].join('|'), g = (r) => r.guai.filter((q) => q.startsWith('guida')), M = new Map(V.ESITI.filter((r) => r.guai).map((r) => [ch(r) + (r.sopra ? '' : r.x), r]));
  for (const k in RIS) if (typeof RIS[k] !== 'object') console.log(`${k}: ${V.RIS[k]} -> ${RIS[k]}`); for (const k in RIS.ferrovia) console.log(`ferrovia, ${k}: ${V.RIS.ferrovia[k]} -> ${RIS.ferrovia[k]}`);
  for (const r of ESITI) if (r.guai && g(r).length) { const o = M.get(ch(r) + (r.sopra ? '' : r.x)); if (!o || !g(o).length) console.log(`NUOVO ${r.x},${r.z} ${r.sopra || ''} / ${r.sotto}: ${g(r).join('; ')}`); }
} else console.log(JSON.stringify(RIS, null, 1));
const PESO = (r) => r.guai.reduce((s, g) => s + (g.startsWith('guida') ? 20 : /palazzo|muro duro|palo|luce|dislivello/.test(g) ? 5 : 1), 0);
if (ha('tutto') || PUNTO || !arg('giu')) { for (const r of ESITI.filter((q) => q.guai.length).sort((a, b) => PESO(b) - PESO(a)).slice(0, ha('tutto') ? 1e9 : 60)) console.log(`${r.x},${r.z}  ${r.sopra ? r.sopra + ' SOPRA ' + r.sotto : r.coperto ? 'percorso coperto ' + r.sotto : 'passaggio sotto il palazzo ' + r.passaggio + ' ' + r.sotto}${r.pari ? ' (stesso livello in OSM)' : ''} [${r.ySotto ?? ''} / ${r.ySopra ?? ''}]\n    ${r.guai.join('\n    ')}`); console.log(JSON.stringify(FG)); }
if (arg('giu')) fs.writeFileSync(arg('giu'), JSON.stringify({ RIS, ESITI, FG }));
