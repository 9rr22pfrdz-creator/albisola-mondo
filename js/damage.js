// Danni dei veicoli: salute (1000 = nuovo), ammaccature sulla scocca, pezzi che si allentano e poi si staccano
// (cofano, portiere, baule o portellone, paraurti), vetri incrinati e fari rotti, prestazioni che calano.
// Vale per qualunque modello guidabile (la Maestrale GT e i veicoli del catalogo): la scocca viene divisa in pezzi in base
// alla forma del veicolo (dove stanno parabrezza, portiere, fari), ognuno con il suo cardine.
import * as THREE from 'three';
import { VEHICLES, driveGeo } from './vehicles.js?v=gt67';
import { autoDi, quandoAuto, cieloAuto } from './auto.js?v=gt67';
import { LENTE_ROTTA } from './models.js?v=gt67';

export const HP = { MAX: 1000, SMOKE: 720, GREY: 540, DARK: 380, FIRE: 250 };   // fumo grigio chiaro, grigio scuro, nero, fuoco
// resistenza: un colpo ammacca e stacca pezzi in base alla sua forza, ma toglie TOUGH volte meno salute.
// Così i veicoli si accartocciano come prima e reggono molti più urti prima di fumare, bruciare ed esplodere.
export const TOUGH = 12;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const _lin = (r, g, b) => new THREE.Color(r / 255, g / 255, b / 255).convertSRGBToLinear().toArray(), FONDO = _lin(222, 223, 219);   // targa: fondo e segni (tools/auto.py, TARGA e SEGNI)
const SEGNI = [[62, 64, 68], [122, 124, 126], [78, 80, 84], [164, 165, 165], [66, 68, 72], [100, 102, 106], [70, 72, 76], [126, 128, 131]].map((c) => _lin(...c));
// quanto "regge" un veicolo: i mezzi pesanti incassano di più, le utilitarie leggere meno
export const robust = (v) => clamp(Math.sqrt(1300 / Math.max(300, v.m || 1300)), 0.38, 1.25);

// ---- dove stanno i pezzi di ogni veicolo (coordinate del modello: z avanti, x di lato, y in alto)
const HERO_LAYOUT = { F: 2.115, R: -2.105, W: 0.89, y0: 0.18, hb: 1.0, hr: 1.44, eng: [0, 0.92, 1.45],
  hood: { z0: 0.97, z1: 2.04, y: 0.78 }, doors: [[-0.13, 0.9], [-1.07, -0.13]], dy: [0.3, 1.36], bf: { z: 1.86, y: 0.64 }, br: { z: -1.86, y: 0.64 },
  hatch: { z: -1.47, y: 0.66, hy: 1.4 } };
export function layoutOf(i) {
  const v = VEHICLES[i]; if (v.hero) return HERO_LAYOUT;
  if (v.boat || v.plane) { const P = v.P; return (v.layout = v.layout || { F: P.L / 2, R: -P.L / 2, W: P.W, y0: 0, hb: 0.8, hr: P.hr, eng: P.eng ? P.eng : v.plane ? [0, 2.4, P.L / 2 - 0.6] : [0, 0.6, -P.L / 2 + 0.6], hood: null, doors: [], dy: [0, 0], bf: null, br: null, trunk: null }); }
  if (v.two) { const P = v.P; return (v.layout = v.layout || { F: P.L / 2, R: -P.L / 2, W: P.W, y0: 0.3, hb: 0.9, hr: P.hr, eng: [0, 0.55, 0.1], hood: null, doors: [], dy: [0, 0], bf: null, br: null, trunk: null }); }
  if (v.layout) return v.layout;
  const P = v.P, F = P.L / 2, R = -F, W = P.W, hf = P.hh - P.nose * 0.55, tt = P.yD - P.tail * 0.5 - (P.bed ? 0.1 : 0);
  const bz = P.bz ?? F - (P.dB + (P.L - P.eC - P.dB) * (P.van ? (P.bus ? 0.06 : 0.2) : P.bed ? 0.9 : 0.42)), d1 = P.zf ?? F - P.dA - 0.12, d3 = P.zd ?? R + P.eC + 0.2;
  const doors = P.two ? [] : P.van || P.bed && !P.doppia || P.p3 ? [[bz, d1]] : [[bz, d1], [Math.min(d3, bz - 0.9), bz]];
  const L = { F, R, W, y0: P.y0, hb: P.hb, hr: P.hr, eng: [0, Math.max(P.hh, P.hb) * 0.95, P.dA > 0.5 ? F - Math.min(1.0, P.dA * 0.55) : F - 0.5],
    hood: P.dA > 0.45 && !P.two ? { z0: F - P.dA + 0.04, z1: F - 0.06, y: P.hh - 0.14 } : null,
    doors: doors.filter(([a, b]) => b - a > 0.4), dy: [P.y0 + (P.clad ? 0.21 : 0.14), P.hr - 0.08],   // sotto la portiera resta il sottoporta (js/vehicles.js)
   
    bf: P.two ? null : { z: F - 0.3, y: hf - 0.05 }, br: P.two ? null : { z: R + 0.3, y: Math.min(tt - 0.16, P.y0 + 0.5) },
    trunk: !P.two && !P.bed && !P.van && P.eD > 0.3 ? { z0: R + 0.08, z1: R + P.eD - 0.03, y: P.yD - 0.12 } : null };
  const m = autoDi(P), q = m && m.att.pezzi;   // (gt64) forma disegnata: i pezzi sono già divisi nel file, qui servono cerniere e misure
  if (q) {
    if (q.porte && q.porte[0]) L.dy = q.porte[0].y; if (q.cofano) L.hood = { z0: q.cofano.z0, z1: q.cofano.z1, y: q.cofano.y };
    if (q.baule) { L.trunk = null; L.hatch = { z: q.baule.z1, y: q.baule.y, hy: q.baule.alto, lato: q.baule.lato, battenti: q.baule.battenti, sponda: q.baule.sponda && q.baule.z0 }; }
    if (m.att.motore) L.eng = m.att.motore;
  }
  return (v.layout = L);
}
quandoAuto(() => { for (const v of VEHICLES) if (!v.hero && !v.two && !v.boat && !v.plane && autoDi(v.P)) v.layout = null; });
// a quale pezzo appartiene un triangolo (centro c, normale n): 0 scocca, 1 cofano, 2-5 portiere, 6 paraurti davanti, 7 dietro, 8 baule
function partOf(L, cx, cy, cz, nx, ny, nz) {
  if (L.bf && cz > L.bf.z && cy < L.bf.y) return 6;
  if (L.br && cz < L.br.z && cy < L.br.y) return 7;
  if (L.hood && cz > L.hood.z0 && cz < L.hood.z1 && cy > L.hood.y && ny > 0.35 && Math.abs(cx) < L.W * 0.93) return 1;
  if (L.trunk && cz > L.trunk.z0 && cz < L.trunk.z1 && cy > L.trunk.y && ny > 0.3 && Math.abs(cx) < L.W * 0.93) return 8;
  if (L.hatch && cz < L.hatch.z && cy > L.hatch.y && cy < L.hatch.hy && Math.abs(cx) < L.W * 0.95) return 8;
  if (Math.abs(cx) > L.W * 0.5 && Math.abs(nx) > 0.3 && cy > L.dy[0] && cy < L.dy[1])
    for (let k = 0; k < L.doors.length; k++) { const [a, b] = L.doors[k]; if (cz > a + 0.01 && cz < b - 0.01) return 2 + k * 2 + (cx > 0 ? 0 : 1); }
  return 0;
}
const KIND = [null, 'hood', 'door', 'door', 'door', 'door', 'bump', 'bump', 'trunk', 'trunk'];   // 9: il battente destro, dove dietro ce ne sono due

// tagli netti lungo i bordi delle portiere: i triangoli delle fiancate che stanno a cavallo di un bordo (davanti, dietro, sotto,
// sopra) vengono tagliati in due lungo quel piano, con tutti gli attributi interpolati. Senza, ogni triangolo va per intero da
// una parte o dall'altra e la portiera aperta (e il vano che lascia) ha i bordi a dente di sega
function cutGeo(geo, L) {
  const g = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(g.attributes), A = names.map((n) => g.attributes[n].array), S = names.map((n) => g.attributes[n].itemSize);
  const st = S.reduce((a, b) => a + b, 0), pos = g.attributes.position.array, nT = pos.length / 9, pi = names.indexOf('position'), ni = names.indexOf('normal');
  const off = []; { let o = 0; for (const s of S) { off.push(o); o += s; } }
  const groups = g.groups.length ? g.groups : [{ start: 0, count: nT * 3, materialIndex: 0 }];
  const mat = new Uint8Array(nT); for (const gr of groups) for (let t = gr.start / 3; t < (gr.start + gr.count) / 3; t++) mat[t] = gr.materialIndex;
  const PM = g.attributes.pm && g.attributes.pm.array;   // l'abitacolo (tipo 8) non si taglia e resta con la scocca
  const z0 = Math.min(...L.doors.map((d) => d[0])), z1 = Math.max(...L.doors.map((d) => d[1]));
  const planes = [...new Set(L.doors.flat())].map((v) => [2, v]).concat([[1, L.dy[0]], [1, L.dy[1]]]);
  const vert = (i) => { const v = new Float32Array(st); for (let q = 0; q < A.length; q++) for (let c = 0; c < S[q]; c++) v[off[q] + c] = A[q][i * S[q] + c]; return v; };
  const P = (v, ax) => v[off[pi] + ax];
  const lerpV = (a, b, u) => { const v = new Float32Array(st); for (let c = 0; c < st; c++) v[c] = a[c] + (b[c] - a[c]) * u; if (ni >= 0) { const o = off[ni], l = Math.hypot(v[o], v[o + 1], v[o + 2]) || 1; v[o] /= l; v[o + 1] /= l; v[o + 2] /= l; } return v; };
  // un poligono convesso tagliato da un piano: la parte dal lato sgn (Sutherland-Hodgman)
  const clip = (poly, ax, val, sgn) => {
    const out = []; for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = (P(a, ax) - val) * sgn, db = (P(b, ax) - val) * sgn;
      if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) out.push(lerpV(a, b, da / (da - db)));
    }
    return out.length >= 3 ? out : null;
  };
  const out = [];   // [triangolo originale] oppure [materiale, v0, v1, v2] per i pezzi tagliati
  let cut = 0;
  for (let t = 0; t < nT; t++) {
    const o = t * 9, x0 = pos[o], y0 = pos[o + 1], q0 = pos[o + 2], ax = pos[o + 3] - x0, ay = pos[o + 4] - y0, az = pos[o + 5] - q0, bx = pos[o + 6] - x0, by = pos[o + 7] - y0, bz = pos[o + 8] - q0;
    const nx = ay * bz - az * by, nl = Math.hypot(nx, az * bx - ax * bz, ax * by - ay * bx) || 1;
    const xm = Math.max(Math.abs(x0), Math.abs(pos[o + 3]), Math.abs(pos[o + 6])), zl = Math.min(q0, pos[o + 5], pos[o + 8]), zh = Math.max(q0, pos[o + 5], pos[o + 8]), yl = Math.min(y0, pos[o + 4], pos[o + 7]), yh = Math.max(y0, pos[o + 4], pos[o + 7]);
    const side = !(PM && PM[t * 3] > 7) && xm > L.W * 0.45 && Math.abs(nx / nl) > 0.25 && zh > z0 - 0.05 && zl < z1 + 0.05 && yh > L.dy[0] - 0.05 && yl < L.dy[1] + 0.05;
    if (!side || !planes.some(([a, v]) => (a === 2 ? zl : yl) < v - 1e-4 && (a === 2 ? zh : yh) > v + 1e-4)) { out.push(t); continue; }
    let polys = [[vert(t * 3), vert(t * 3 + 1), vert(t * 3 + 2)]];
    for (const [a, val] of planes) {
      const nxt = []; for (const q of polys) {
        let lo = 1e9, hi = -1e9; for (const v of q) { const c = P(v, a); if (c < lo) lo = c; if (c > hi) hi = c; }
        if (lo > val - 1e-4 || hi < val + 1e-4) { nxt.push(q); continue; }
        const qa = clip(q, a, val, 1), qb = clip(q, a, val, -1); if (qa) nxt.push(qa); if (qb) nxt.push(qb);
      }
      polys = nxt;
    }
    for (const q of polys) for (let i = 1; i + 1 < q.length; i++) out.push([mat[t], q[0], q[i], q[i + 1]]);
    cut++;
  }
  if (!cut) return g;
  // geometria nuova, triangoli in ordine di materiale (i gruppi restano contigui)
  const mOf = (e) => (typeof e === 'number' ? mat[e] : e[0]), order = out.map((e, i) => i).sort((p, q) => mOf(out[p]) - mOf(out[q]) || p - q), n = order.length, ng = new THREE.BufferGeometry();
  for (let q = 0; q < A.length; q++) {
    const s = S[q], src = A[q], dst = new src.constructor(n * 3 * s);
    order.forEach((i, k) => { const e = out[i];
      if (typeof e === 'number') dst.set(src.subarray(e * 3 * s, e * 3 * s + 3 * s), k * 3 * s);
      else for (let j = 0; j < 3; j++) for (let c = 0; c < s; c++) dst[(k * 3 + j) * s + c] = e[j + 1][off[q] + c]; });
    ng.setAttribute(names[q], new THREE.BufferAttribute(dst, s));
  }
  if (g.groups.length) { let s = 0; while (s < n) { let e = s; const m0 = mOf(out[order[s]]); while (e < n && mOf(out[order[e]]) === m0) e++; ng.addGroup(s * 3, (e - s) * 3, m0); s = e; } }
  if (g !== geo) g.dispose();
  return ng;
}
// divide una mesh (anche con più materiali) in pezzi: restituisce Map id → geometria (posizioni a riposo, nel sistema del gruppo)
// le forme disegnate (js/auto.js) dicono già di ogni triangolo a che pezzo appartiene (userData.pz)
function splitGeo(geo, L) {
  const g = geo.index ? geo.toNonIndexed() : geo, PZ = geo.userData.pz;
  const pos = g.attributes.position.array, nT = pos.length / 9;
  const groups = g.groups.length ? g.groups : [{ start: 0, count: nT * 3, materialIndex: 0 }];
  const mat = new Uint8Array(nT); for (const gr of groups) for (let t = gr.start / 3; t < (gr.start + gr.count) / 3; t++) mat[t] = gr.materialIndex;
  const PM = g.attributes.pm && g.attributes.pm.array, pid = new Uint8Array(nT), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  if (PZ) pid.set(PZ); else for (let t = 0; t < nT; t++) {
    if (PM && PM[t * 3] > 7) continue;
    const o = t * 9; a.set(pos[o], pos[o + 1], pos[o + 2]); b.set(pos[o + 3], pos[o + 4], pos[o + 5]); c.set(pos[o + 6], pos[o + 7], pos[o + 8]);
    const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
    b.sub(a); c.sub(a); b.cross(c); const l = b.length() || 1;
    pid[t] = partOf(L, cx, cy, cz, b.x / l, b.y / l, b.z / l);
    if (pid[t] > 1 && pid[t] < 6 && PM && !isGlass(PM[t * 3]) && cy > L.hb + 0.04) pid[t] = 0;   // i montanti e la cornice del tetto restano alla scocca: con la portiera va solo il vetro
  }
  const out = new Map();
  for (const id of new Set(pid)) {
    const tris = []; for (let t = 0; t < nT; t++) if (pid[t] === id) tris.push(t);
    tris.sort((p, q) => mat[p] - mat[q]);
    const ng = new THREE.BufferGeometry();
    for (const name in g.attributes) {
      const A = g.attributes[name], s = A.itemSize, src = A.array, dst = new src.constructor(tris.length * 3 * s);
      tris.forEach((t, k) => dst.set(src.subarray(t * 3 * s, t * 3 * s + 3 * s), k * 3 * s));
      ng.setAttribute(name, new THREE.BufferAttribute(dst, s));
    }
    if (geo.groups.length) { let st = 0; while (st < tris.length) { let e = st; while (e < tris.length && mat[tris[e]] === mat[tris[st]]) e++; ng.addGroup(st * 3, (e - st) * 3, mat[tris[st]]); st = e; } }
    ng.computeBoundingSphere(); out.set(id, ng);
  }
  if (g !== geo) g.dispose();
  return out;
}
// cardine di ogni pezzo (dove ruota quando è allentato) e verso di apertura
function hingeOf(L, id, side, dis) {
  if (id === 1) return { p: new THREE.Vector3(0, L.hood.y + 0.12, L.hood.z0), ax: 'x', s: -1, max: 1.1 };
  if (id === 8 && L.hatch && L.hatch.lato) { const [x, z] = L.hatch.lato; return { p: new THREE.Vector3(x, 0, z), ax: 'y', s: x > 0 ? -1 : 1, max: 1.5 }; }   // porta di dietro che si apre di lato, con la ruota di scorta (cardine, tools/auto.py)
  if (id >= 8 && L.hatch && L.hatch.battenti) { const [x, z] = L.hatch.battenti, k = id === 8 ? 1 : -1; return { p: new THREE.Vector3(x * k, 0, z), ax: 'y', s: -k, max: 1.9 }; }   // due battenti: ognuno gira attorno al suo spigolo
  if (id === 8 && L.hatch && L.hatch.sponda) return { p: new THREE.Vector3(0, L.hatch.y, L.hatch.sponda), ax: 'x', s: -1, max: 1.5, cade: 1 };   // la sponda dei pick-up: cardine in basso e in fuori, si apre in giù fino a stare in piano sopra il paraurti (tools/auto_letto.py)
  if (id === 8) return L.hatch ? { p: new THREE.Vector3(0, L.hatch.hy, L.hatch.z), ax: 'x', s: 1, max: 1.2 } : { p: new THREE.Vector3(0, L.trunk.y + 0.1, L.trunk.z1), ax: 'x', s: 1, max: 1.0 };
  if (id >= 2 && id <= 5) { const [, z1] = L.doors[(id - 2) >> 1], x = id % 2 === 0 ? L.W : -L.W; return { p: new THREE.Vector3(x * 0.98, 0, z1), ax: 'y', s: x > 0 ? -1 : 1, max: 1.25 }; }
  const x = side * L.W; return { p: new THREE.Vector3(x, L.y0 + 0.25, id === 6 ? L.F - 0.1 : L.R + 0.1), ax: 'z', s: x > 0 ? 1 : -1, max: dis ? 0.05 : 0.5, giu: dis ? 0.04 : 0.2 };   // allentato pende da un lato: quello di una forma disegnata resta agganciato di qua e di là scende di sei o sette centimetri, senza scoprire la ruota
}

const BROKEN_LAMP = new THREE.MeshLambertMaterial({ color: '#202020' });
const BURNT = new THREE.MeshLambertMaterial({ color: '#2e2a27' });
const UNDER = new THREE.MeshLambertMaterial({ color: '#141416', side: THREE.DoubleSide });   // il vano sotto un pezzo staccato
const TELAIO = new THREE.MeshLambertMaterial({ color: '#6c7074', side: THREE.DoubleSide }), GUSCIO = new THREE.MeshLambertMaterial({ color: '#36373a', side: THREE.DoubleSide });   // forme disegnate: traversa e staffe dietro il paraurti, e la plastica del passaruota
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4();

// vertici che a riposo stanno nello stesso punto con la stessa normale: { id per vertice, n gruppi, r normale media a riposo }
function gruppi(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, id = new Uint32Array(p.length / 3), M = new Map();
  for (let i = 0; i < p.length; i += 3) { const k = Math.round(p[i] * 2e3) + ',' + Math.round(p[i + 1] * 2e3) + ',' + Math.round(p[i + 2] * 2e3) + ',' + Math.round(n[i] * 12) + ',' + Math.round(n[i + 1] * 12) + ',' + Math.round(n[i + 2] * 12); let q = M.get(k); if (q === undefined) M.set(k, q = M.size); id[i / 3] = q; }
  const r = new Float32Array(M.size * 3); for (let o = 0; o < p.length; o += 9) { const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (let k = 0; k < 3; k++) { const i = id[o / 3 + k] * 3; r[i] += x; r[i + 1] += y; r[i + 2] += z; } }
  for (let i = 0; i < r.length; i += 3) { const l = Math.hypot(r[i], r[i + 1], r[i + 2]) || 1; r[i] /= l; r[i + 1] /= l; r[i + 2] /= l; }
  return { id, n: M.size, r };
}
// quanto si può spostare la lamiera di ogni pezzo di una forma disegnata, in metri: le portiere hanno il pannello interno, cofano e portellone
// sono lastre rigide, che più che accartocciarsi si aprono; un paraurti è di plastica: cede di sette centimetri, poi si strappa e cade
const DURI = [0.28, 0.17, 0.11, 0.11, 0.11, 0.11, 0.07, 0.07, 0.10, 0.10];
const SPLIT = new WeakMap(), I4 = new THREE.Matrix4();   // scocche già tagliate, per geometria di modello (gt52)
// materiali che compaiono solo coi danni: main.js ne prepara gli shader all'avvio (gt52), così il primo urto non si blocca
export const DMG_MATS = [BROKEN_LAMP, BURNT, UNDER, TELAIO, GUSCIO, LENTE_ROTTA];

// ---- vetri (gt56): ogni triangolo di vetro (attributo pm da 6 a 6.98, js/models.js) appartiene a una lastra: W parabrezza, R lunotto,
// S finestrino davanti, Q finestrini dietro, T tetto di vetro, V quelli di pulmini e corriere (uno ogni metro e mezzo), + lato guida, - l'altro
const isGlass = (pm) => pm > 5.5 && pm < 7;
export function paneOf(pm, x, z) {
  let t = (pm - 6) * 2; if (t >= 1) t -= 1;
  const k = t < 0.3 ? 'W' : t < 0.41 ? 'S' : t < 0.48 ? 'V' : t < 0.53 ? 'Q' : t < 0.6 ? 'R' : 'T'; if (k === 'W' || k === 'R' || k === 'T') return k;
  return k + (x > 0 ? '+' : '-') + (k === 'V' ? Math.floor(z / 1.5 + 0.5) : '');
}
// cosa incontra un raggio dentro la sagoma di un veicolo: (o, d) nel sistema del modello, D i suoi danni (o null: è come nuovo).
// Elenco [{ t, glass, pane }] in ordine di distanza: solo le facce verso chi spara (il vetro si passa, la lamiera ferma il colpo)
export function rayCar(veh, D, ox, oy, oz, dx, dy, dz, max = 14) {
  const out = [], v = VEHICLES[veh];
  const scan = (pos, pm, T, X0 = 0, Z0 = 0, I = null) => {   // I: indici (le forme disegnate); senza, triangoli di fila
    let x0 = ox, y0 = oy, z0 = oz, ex = dx, ey = dy, ez = dz;
    if (T) { _v.set(ox, oy, oz).applyMatrix4(T); _w.set(dx, dy, dz).transformDirection(T); x0 = _v.x; y0 = _v.y; z0 = _v.z; ex = _w.x; ey = _w.y; ez = _w.z; }
    for (let k = 0, n = I ? I.length : pos.length / 3; k < n; k += 3) {
      const i = (I ? I[k] : k) * 3, j = (I ? I[k + 1] : k + 1) * 3, l = (I ? I[k + 2] : k + 2) * 3, q = pm ? pm[i / 3] : 1; if (q > 7) continue;
      const ax = pos[i], ay = pos[i + 1], az = pos[i + 2], ux = pos[j] - ax, uy = pos[j + 1] - ay, uz = pos[j + 2] - az, wx = pos[l] - ax, wy = pos[l + 1] - ay, wz = pos[l + 2] - az;
      const px = ey * wz - ez * wy, py = ez * wx - ex * wz, pz = ex * wy - ey * wx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue;
      const tx = x0 - ax, ty = y0 - ay, tz = z0 - az, a = (tx * px + ty * py + tz * pz) / det; if (a < 0 || a > 1) continue;
      const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, b = (ex * qx + ey * qy + ez * qz) / det; if (b < 0 || a + b > 1) continue;
      const t = (wx * qx + wy * qy + wz * qz) / det; if (t < 0 || t > max) continue;
      const g = isGlass(q); out.push({ t, glass: g, back: det < 0, pane: g ? paneOf(q, ax + (ux + wx) / 3 + X0, az + (uz + wz) / 3 + Z0) : null, qui: g ? [ox + dx * t, oy + dy * t, oz + dz * t] : null });
    }
  };
  if (D && D.ready) {
    for (const e of D.def) { const g = e.m.geometry; if (g.index || !e.m.visible || !e.m.parent || !e.m.parent.visible) continue; e.m.updateMatrix(); const T = _m.copy(e.m.matrix); if (e.m.parent !== D.M.group) { e.m.parent.updateMatrix(); T.premultiply(e.m.parent.matrix); } scan(g.attributes.position.array, g.attributes.pm && g.attributes.pm.array, T.clone().invert(), e.toG.elements[12], e.toG.elements[14]); }
  } else if (!v.hero && !v.two && !v.boat && !v.plane) { const g = driveGeo(veh); scan(g.attributes.position.array, g.attributes.pm.array, null, 0, 0, g.index && g.index.array); }
  return out.sort((a, b) => a.t - b.t);
}

// stato dei danni di un modello guidabile (M: { group, wheels, veh, ... } come lo crea main.js o il traffico)
export class Dmg {
  constructor(M) {
    this.M = M; this.v = VEHICLES[M.veh]; this.L = layoutOf(M.veh); this.hp = HP.MAX; this.ready = false;
    this.dents = []; this.parts = []; this.fireT = -1; this.dead = false; this.t = 0; this.broken = new Set(); this.cracked = new Set(); this.shatter = []; this.lampF = false; this.lampR = false;
  }
  // la prima volta che serve: geometrie proprie, pezzi separati sui loro cardini
  prep() {
    if (this.ready) return; this.ready = true;
    const G = this.M.group, L = this.L, wheelSet = new Set(); for (const w of this.M.wheels || []) w.steer.traverse((o) => wheelSet.add(o));
    G.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.matrixWorld).invert();
    const meshes = []; G.traverse((o) => { if (o.isMesh && !wheelSet.has(o) && !o.userData.fx) meshes.push(o); });   // userData.fx: luci sotto la scocca (js/tunelook.js), non sono lamiera
    const pivots = new Map(), side = Math.random() < 0.5 ? 1 : -1;
    const pivot = (id) => { let p = pivots.get(id); if (!p) { const h = hingeOf(L, id, side, this.M.dis); p = new THREE.Group(); p.position.copy(h.p); G.add(p); p.updateMatrixWorld(true);
      pivots.set(id, p); this.parts.push({ id, kind: KIND[id], piv: p, h, st: 0, hp: 0, ang: 0, av: 0, rest: h.p.clone() }); } return p; };
    this.def = [];   // mesh deformabili: { m, rest (posizioni a riposo), toG (matrice a riposo mesh → gruppo), toM (inversa) }
    for (const m of meshes) {
      const rel = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
      const big = (m.userData.scocca || m.geometry.attributes.position.count > 600) && m.userData.pezzo === undefined;   // scocca: lo dice chi ha fatto il modello (js/vehicles.js), anche quando è la lontana, che ha pochi vertici
      if (big) {   // scocca: divisa in pezzi (gt52: il taglio di una scocca al suo posto si fa una volta per modello e poi si copia)
        const same = rel.equals(I4), memo = same && SPLIT.get(m.geometry);
        let parts;
        if (memo) parts = memo.map(([id, pg]) => [id, pg.clone()]);   // (memo è un elenco [id, geometria])
        else {
          const geo = m.geometry.clone(); geo.applyMatrix4(rel);
          geo.userData.pz = m.geometry.userData.pz; const cg = L.doors.length && !geo.userData.pz ? cutGeo(geo, L) : geo; parts = splitGeo(cg, L); geo.dispose(); if (cg !== geo) cg.dispose();
          if (this.M.dis) for (const pg of parts.values()) pg.userData.grp = gruppi(pg);
          if (same && !this.M.ownGeo) SPLIT.set(m.geometry, [...parts].map(([id, pg]) => [id, pg.clone()]));
        }
        for (const [id, pg] of parts) {
          const mm = new THREE.Mesh(pg, m.material); mm.castShadow = m.castShadow; mm.renderOrder = m.renderOrder;
          if (id === 0) { G.add(mm); } else { const p = pivot(id); pg.translate(-p.position.x, -p.position.y, -p.position.z); p.add(mm); }
          mm.updateMatrixWorld(true);
          const toG = new THREE.Matrix4().multiplyMatrices(inv, mm.matrixWorld);
          this.def.push({ m: mm, rest: pg.attributes.position.array.slice(), toG, toM: toG.clone().invert(), col: pg.attributes.color ? pg.attributes.color.array.slice() : null, grp: pg.userData.grp, max: this.M.dis ? DURI[id] : 0.32 });
        }
        m.parent.remove(m); if (this.M.ownGeo) m.geometry.dispose();
      } else this.small(m, rel, inv, pivot);   // dettaglio (fari, specchietti, targhe della Maestrale): va col pezzo su cui sta
    }
    this.M.ownGeo = true;
    for (const p of this.parts) { const bb = new THREE.Box3().setFromObject(p.piv), inv2 = new THREE.Matrix4().copy(G.matrixWorld).invert(); p.c = bb.getCenter(new THREE.Vector3()).applyMatrix4(inv2); }
  }
  small(m, rel, inv, pivot) {
    m.geometry = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); m.geometry.computeBoundingBox(); const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(rel);
    const id = m.userData.pezzo ?? partOf(this.L, c.x, c.y, c.z, Math.sign(c.x), 0.2, 0), p = id && pivot(id);   // pezzo: chi lo monta dice dove sta
    if (p) p.attach(m);
    m.updateMatrixWorld(true);
    const toG = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    this.def.push({ m, rest: m.geometry.attributes.position.array.slice(), toG, toM: toG.clone().invert(), small: true, c: c.clone() });
  }
  // un pezzo montato dopo (alettone, scarico: js/tunelook.js) su una scocca già divisa
  adopt(m) {
    const G = this.M.group; G.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.matrixWorld).invert();
    this.small(m, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), inv, (id) => { const p = this.parts.find((q) => q.id === id); return p && p.st !== 2 ? p.piv : null; });
  }
  // un colpo: (lx, lz) punto d'urto e (dx, dz) direzione verso l'interno, nel sistema del modello; amount = forza del colpo
  // (ammaccature e pezzi), loss = salute tolta (di solito amount / TOUGH)
  hit(lx, lz, dx, dz, amount, ly, loss) {
    if (this.dead || amount <= 0) return;
    this.hp = Math.max(0, this.hp - (loss ?? amount / TOUGH));
    if (this.v.bici) { this.hp = Math.max(this.hp, HP.SMOKE + 1); return; }   // una bicicletta non fuma, non brucia e non si ammacca: cade
    if (amount < 6) return;
    this.prep();
    const L = this.L, depth = Math.min(0.26, 0.012 + amount * 0.00045), R = clamp(0.35 + amount * 0.0012, 0.35, 1.1);
    const y = ly ?? clamp((L.y0 + L.hb) * 0.55, 0.35, 1.3);
    this.dent(lx, y, lz, dx, dz, depth, R); this.dents.push([+lx.toFixed(2), +y.toFixed(2), +lz.toFixed(2), +dx.toFixed(2), +dz.toFixed(2), +depth.toFixed(3), +R.toFixed(2)]);
    if (this.dents.length > 24) this.dents.shift();
    // pezzi vicini all'urto (gt47b): prima solo ammaccature, poi si allentano, poi si staccano. Conta quanto il pezzo è
    // vicino al punto d'urto (pieno sotto il colpo, poco ai bordi) e la forza: i colpetti (sotto 25) non lo allentano mai.
    // Un pezzo si stacca solo se era già allentato, salvo un colpo enorme proprio lì (uno scoppio, un frontale lanciati)
    for (const p of this.parts) {
      if (p.st === 2) continue;
      const d = Math.hypot(p.c.x - lx, p.c.z - lz) - (p.kind === 'door' ? 0.45 : p.kind === 'bump' ? 0.8 : 0.5), reach = R + 0.4;
      if (d > reach) continue;
      const w = d <= 0 ? 1 : (1 - d / reach) ** 1.5, add = Math.max(0, amount - 25) * w; p.hp += add;
      const [loose, off] = p.kind === 'bump' ? [160, this.M.dis ? 330 : 380] : p.kind === 'door' ? [220, 520] : [190, 450];
      if ((p.hp > off && p.st === 1) || add > off * 0.8) this.detach(p, dx, dz, amount);
      else if (p.hp > loose && p.st === 0) { p.st = 1; p.av = (2 + Math.random() * 3) * (p.h.giu && p.h.giu < 0.1 ? 0.2 : 1); if (this.M.dis && p.kind === 'bump') this.under(p); }
    }
    if (lz > L.F - 0.8 && amount > 60) this.lampF = true;
    if (lz < L.R + 0.8 && amount > 60) this.lampR = true;
  }
  dent(lx, ly, lz, dx, dz, depth, R, solo) {   // solo: su un pezzo nato dopo (la traversa dietro il paraurti)
    const P = _v.set(lx, ly, lz), Dg = _w.set(dx, 0, dz).normalize(), R2 = R * R, RY = 0.7, hurt = new Map();
    for (const e of solo ? [solo] : this.def) {
      const a = e.m.geometry.attributes.position, arr = a.array, rest = e.rest; let touched = false;
      if (e.small) { const dd = Math.hypot(e.c.x - lx, (e.c.y - ly) / RY * R, e.c.z - lz); if (dd < R * 0.8 && depth > 0.06) this.breakLamp(e.m); }
      const mx = e.max || 0.32, toM = e.toM, toG = e.toG, col = e.m.geometry.attributes.color;
      for (let i = 0; i < arr.length; i += 3) {
        const gx = toG.elements[0] * arr[i] + toG.elements[4] * arr[i + 1] + toG.elements[8] * arr[i + 2] + toG.elements[12];
        const gy = toG.elements[1] * arr[i] + toG.elements[5] * arr[i + 1] + toG.elements[9] * arr[i + 2] + toG.elements[13];
        const gz = toG.elements[2] * arr[i] + toG.elements[6] * arr[i + 1] + toG.elements[10] * arr[i + 2] + toG.elements[14];
        const ex = gx - P.x, ey = (gy - P.y) * (R / RY), ez = gz - P.z, d2 = ex * ex + ey * ey + ez * ez; if (d2 >= R2) continue;
        const f = (1 - d2 / R2) ** 2, n = 0.5 * Math.sin(gx * 6.1 + gz * 2.3) * Math.sin(gy * 7.3 + gz * 4.9 + gx * 1.7), k = depth * f * (1 + 0.7 * n);   // grinze morbide, non punte
        // spinta verso l'interno, un po' schiacciata in basso, con grinze; mai oltre 32 cm dalla forma originale
        let nx = gx + Dg.x * k, ny = gy - k * 0.25 * (0.5 + n), nz = gz + Dg.z * k;
        const r0x = toG.elements[0] * rest[i] + toG.elements[4] * rest[i + 1] + toG.elements[8] * rest[i + 2] + toG.elements[12], r0y = toG.elements[1] * rest[i] + toG.elements[5] * rest[i + 1] + toG.elements[9] * rest[i + 2] + toG.elements[13], r0z = toG.elements[2] * rest[i] + toG.elements[6] * rest[i + 1] + toG.elements[10] * rest[i + 2] + toG.elements[14];
        const ox = nx - r0x, oy = ny - r0y, oz = nz - r0z, ol = Math.hypot(ox, oy, oz); if (ol > mx) { nx = r0x + ox * mx / ol; ny = r0y + oy * mx / ol; nz = r0z + oz * mx / ol; }
        if (this.M.dis) ny = Math.max(ny, r0y - 0.05 * clamp((r0y - 0.25) / 0.3, 0, 1));   // la lamiera rientra, non cola: il fondo e i bordi bassi non scendono verso la strada
        arr[i] = toM.elements[0] * nx + toM.elements[4] * ny + toM.elements[8] * nz + toM.elements[12];
        arr[i + 1] = toM.elements[1] * nx + toM.elements[5] * ny + toM.elements[9] * nz + toM.elements[13];
        arr[i + 2] = toM.elements[2] * nx + toM.elements[6] * ny + toM.elements[10] * nz + toM.elements[14];
        // vernice graffiata e vetri incrinati
        if (col && f > 0.25) { const c = col.array, pm = e.m.geometry.attributes.pm ? e.m.geometry.attributes.pm.array[i / 3] : 1;
          if (pm > 0.5 && pm < 1.5) { const s = 1 - 0.22 * f; c[i] *= s; c[i + 1] *= s; c[i + 2] *= s; }
          else if (isGlass(pm)) { if (f > 0.3) { const j = Math.floor(i / 9) * 9, k0 = paneOf(pm, (rest[j] + rest[j + 3] + rest[j + 6]) / 3 + toG.elements[12], (rest[j + 2] + rest[j + 5] + rest[j + 8]) / 3 + toG.elements[14]); hurt.set(k0, Math.max(hurt.get(k0) || 0, f)); } }
          else if (this.M.dis && pm >= 2 && pm <= 3) { if (f > 0.3) { const s = pm === 2 ? 0.62 : pm < 2.5 ? 0.15 : 0.5; c[i] *= s; c[i + 1] *= s; c[i + 2] *= s; } }   // luci disegnate: la parabola resta una parabola, ma spenta e sporca
          else if (pm >= 2 && pm <= 3 && f > 0.35) { c[i] = c[i + 1] = c[i + 2] = 0.03; e.m.geometry.attributes.pm.array[i / 3] = 0; e.m.geometry.attributes.pm.needsUpdate = true; } }
        touched = true;
      }
      if (touched) { a.needsUpdate = true; if (col) col.needsUpdate = true; if (e.grp) { this.targa(e); this.liscia(e); } else this.creases(e.m.geometry, lx, ly, lz, R, e.toG); e.m.geometry.computeBoundingSphere(); }
    }
    for (const [k, f] of hurt) if (depth * f > 0.075 || (this.cracked.has(k) && depth * f > 0.03)) this.smash(k, dx, dz); else if (depth * f > 0.02) this.crack(k, [lx, ly, lz]);   // vetri: un colpo li incrina, uno forte li manda in pezzi
  }
  // normali piatte nei triangoli toccati: la lamiera accartocciata prende la luce a spigoli
  creases(g, lx, ly, lz, R, toG) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
    const L = new THREE.Vector3(lx, ly, lz).applyMatrix4(new THREE.Matrix4().copy(toG).invert()), R2 = (R * 1.05) ** 2;
    if (!g.index) for (let o = 0; o < p.length; o += 9) {
      a.set(p[o], p[o + 1], p[o + 2]); if (a.distanceToSquared(L) > R2 * 2.2) continue;
      b.set(p[o + 3], p[o + 4], p[o + 5]); c.set(p[o + 6], p[o + 7], p[o + 8]); q.subVectors(c, b).cross(a.clone().sub(b)).normalize();
      if (!Number.isFinite(q.x)) continue; for (let k = 0; k < 3; k++) { n[o + k * 3] = q.x; n[o + k * 3 + 1] = q.y; n[o + k * 3 + 2] = q.z; }
    }
    g.attributes.normal.needsUpdate = true;
  }
  // forme disegnate: i segni scuri della targa sono quadretti appoggiati sul fondo chiaro, che ha pochi vertici: a piegarsi per conto loro
  // finirebbero sotto. Seguono il triangolo del fondo su cui stanno. I due colori sono quelli di tools/auto.py (targa)
  targa(e) {
    const p = e.m.geometry.attributes.position.array, r = e.rest;
    if (!e.tg) {
      const c = e.m.geometry.attributes.color.array, pm = e.m.geometry.attributes.pm.array, di = (i, k) => pm[i / 3] === 0 && Math.abs(c[i] - k[0]) + Math.abs(c[i + 1] - k[1]) + Math.abs(c[i + 2] - k[2]) < 0.004, F = []; e.tg = [];
      for (let t = 0; t < r.length; t += 9) if (di(t, FONDO)) F.push(t);
      if (F.length) for (let i = 0; i < r.length; i += 3) if (SEGNI.some((k) => di(i, k))) {
        let m = 1e9, q = null;
        for (const t of F) {   // coordinate baricentriche viste di faccia (x, y)
          const x1 = r[t + 3] - r[t], y1 = r[t + 4] - r[t + 1], x2 = r[t + 6] - r[t], y2 = r[t + 7] - r[t + 1], D = x1 * y2 - x2 * y1; if (Math.abs(D) < 1e-7) continue;
          const x = r[i] - r[t], y = r[i + 1] - r[t + 1], u = (x * y2 - x2 * y) / D, v = (x1 * y - x * y1) / D, f = Math.max(-u, -v, u + v - 1); if (f < m) { m = f; q = [i, t, 1 - u - v, u, v]; }
        }
        if (q && m < 0.05) e.tg.push(q);
      }
    }
    for (const [i, t, a, b, d] of e.tg) for (let k = 0; k < 3; k++) p[i + k] = r[i + k] + (p[t + k] - r[t + k]) * a + (p[t + 3 + k] - r[t + 3 + k]) * b + (p[t + 6 + k] - r[t + 6 + k]) * d;
  }
  // forme disegnate: la lamiera si piega morbida. La normale di ogni vertice gira quanto girano in media le facce attorno (nello stesso
  // gruppo a riposo, così gli spigoli veri restano spigoli), con un po' della faccia sola per far vedere le grinze
  liscia(e) {
    const g = e.m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, r = e.rest, G = e.grp.id, N = e.grp.n, S = new Float32Array(N * 3), mosso = new Uint8Array(N), nT = p.length / 9, F = new Float32Array(nT * 3), tocca = [];
    if (!e.rn) e.rn = n.slice();
    for (let t = 0; t < nT; t++) {
      const o = t * 9; let m = 0; for (let k = 0; k < 9; k++) m = Math.max(m, Math.abs(p[o + k] - r[o + k]));
      const q = (a) => { const ax = a[o + 3] - a[o], ay = a[o + 4] - a[o + 1], az = a[o + 5] - a[o + 2], bx = a[o + 6] - a[o], by = a[o + 7] - a[o + 1], bz = a[o + 8] - a[o + 2]; return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]; };
      const d = q(p); let dx = d[0], dy = d[1], dz = d[2]; const l = Math.hypot(dx, dy, dz) || 1; F[t * 3] = dx / l; F[t * 3 + 1] = dy / l; F[t * 3 + 2] = dz / l;
      if (m > 1e-4) { tocca.push(t); for (let k = 0; k < 3; k++) mosso[G[t * 3 + k]] = 1; }
      for (let k = 0; k < 3; k++) { const i = G[t * 3 + k] * 3; S[i] += dx; S[i + 1] += dy; S[i + 2] += dz; }
    }
    for (let i = 0; i < N * 3; i += 3) { const l = Math.hypot(S[i], S[i + 1], S[i + 2]) || 1; S[i] /= l; S[i + 1] /= l; S[i + 2] /= l; }
    const R0 = e.grp.r; for (const t of tocca) for (let k = 0; k < 3; k++) {
      const v = t * 9 + k * 3, i = G[t * 3 + k] * 3; let x = e.rn[v] + (S[i] - R0[i]) * 1.15, y = e.rn[v + 1] + (S[i + 1] - R0[i + 1]) * 1.15, z = e.rn[v + 2] + (S[i + 2] - R0[i + 2]) * 1.15; const f = 0.22; x += F[t * 3] * f; y += F[t * 3 + 1] * f; z += F[t * 3 + 2] * f;
      const l = Math.hypot(x, y, z); if (l < 1e-3) continue; n[v] = x / l; n[v + 1] = y / l; n[v + 2] = z / l;
    }
    g.attributes.normal.needsUpdate = true;
  }
  breakLamp(m) {
    if (m.userData.lente) { m.material = LENTE_ROTTA; return; }   // il vetro di un faro disegnato si scheggia, dietro si vede ancora la parabola
    const name = m.material && m.material.color ? m.material.color.getHexString() : '';
    if (m.material && (m.material.isMeshBasicMaterial || /fffbe8|f4f8ff|7a0d0d|c77a1c/.test(name))) m.material = BROKEN_LAMP;
  }
  detach(p, dx, dz, amount) {
    if (p.st === 2) return; p.st = 2;
    (this.off || (this.off = [])).push({ p, dx, dz, k: Math.min(1.6, 0.6 + amount / 300) });
    if (p.kind !== 'door') this.under(p);   // da una portiera persa si vede l'abitacolo
  }
  // sotto il pezzo che manca (gt47b): una lamiera scura un po' più dentro, con la forma del pezzo a riposo, così dal buco
  // si vede il nero del vano e non la strada attraverso l'auto
  under(p) {
    if (p.under) return; p.under = true;
    const G = this.M.group;
    if (this.M.dis) { if (p.kind === 'bump') this.sottoParaurti(p); return; }   // forme disegnate: sotto cofano e portellone c'è già il vano
    for (const e of this.def) {
      if (e.small || e.m.parent !== p.piv) continue;
      const g = new THREE.BufferGeometry(), pos = new Float32Array(e.rest.length), nrm = e.m.geometry.attributes.normal;
      const T = e.toG.elements, ins = p.kind === 'bump' ? 0.09 : 0.05;
      for (let i = 0; i < pos.length; i += 3) {
        const x = e.rest[i], y = e.rest[i + 1], z = e.rest[i + 2];
        let gx = T[0] * x + T[4] * y + T[8] * z + T[12], gy = T[1] * x + T[5] * y + T[9] * z + T[13], gz = T[2] * x + T[6] * y + T[10] * z + T[14];
        if (nrm) { const nx = nrm.array[i], ny = nrm.array[i + 1], nz = nrm.array[i + 2], wx = T[0] * nx + T[4] * ny + T[8] * nz, wy = T[1] * nx + T[5] * ny + T[9] * nz, wz = T[2] * nx + T[6] * ny + T[10] * nz, l = Math.hypot(wx, wy, wz) || 1; gx -= wx / l * ins; gy -= wy / l * ins; gz -= wz / l * ins; }
        pos[i] = gx; pos[i + 1] = gy; pos[i + 2] = gz;
      }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, UNDER); G.add(m); (this.unders || (this.unders = [])).push(m);
    }
  }
  // forme disegnate: dietro il paraurti la plastica scura dei passaruota (la sua stessa pelle a riposo, tirata dentro tutta insieme: faccia per
  // faccia verrebbe un riccio) e, davanti a lei, la traversa di lamiera grigia con le due staffe. Prendono i colpi già presi
  sottoParaurti(p) {
    const G = this.M.group, L = this.L, av = p.id === 6, z0 = av ? L.F : L.R, s = Math.sign(z0), I = new THREE.Matrix4(), monta = (pos, mat, max) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); G.add(m); (this.unders || (this.unders = [])).push(m);
      const e = { m, rest: g.attributes.position.array.slice(), toG: I, toM: I, col: null, max, sotto: true }; for (const d of this.dents) this.dent(...d, e); this.def.push(e);
    };
    const bordo = new Map();   // per fette di 10 cm di larghezza, quanto sporge il paraurti alla quota della traversa
    for (const e of this.def.slice()) {
      if (e.small || e.m.parent !== p.piv) continue;
      const pm = e.m.geometry.attributes.pm.array, T = e.toG.elements, r = e.rest, pos = [];
      for (let i = 0; i < r.length; i += 9) if (pm[i / 3] === 1) for (let k = i; k < i + 9; k += 3) { const x = r[k] + T[12], y = r[k + 1] + T[13], z = r[k + 2] + T[14]; if (Math.abs(y - 0.5) < 0.16) { const b = Math.round(Math.abs(x) * 10); if (!(bordo.get(b) * s > z * s)) bordo.set(b, z); } pos.push(x * 0.93, 0.42 + (y - 0.42) * 0.88, z + (z0 - z) * 0.10 - s * 0.20); }
      if (pos.length) monta(pos, GUSCIO, 0.24);
    }
    const Z = (x) => { const b = Math.round(Math.abs(x) * 10); for (let k = 0; k < 9; k++) for (const q of [b - k, b + k]) if (bordo.has(q)) return bordo.get(q); return z0; }, X = [-0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6], pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const zt = (x) => (Z(x) + Z(0)) / 2 - s * (0.085 + 0.12 * x * x), m = autoDi(VEHICLES[this.M.veh].P);
    const yt = Math.min(0.5, ...(m ? X.map((x) => (cieloAuto(m, x, zt(x)) ?? 9) - 0.07) : []));   // a mezzo metro da terra, o più giù se il muso è così basso che sbucherebbe dal cofano
    const sez = (x) => { const z = zt(x); return [[x, yt - 0.05, z], [x, yt + 0.05, z], [x, yt + 0.05, z - s * 0.05], [x, yt - 0.05, z - s * 0.05]]; };   // scatolato alto 10 cm
    for (let i = 0; i + 1 < X.length; i++) { const A = sez(X[i]), B = sez(X[i + 1]); for (let k = 0; k < 4; k++) quad(A[k], B[k], B[(k + 1) % 4], A[(k + 1) % 4]); } quad(...sez(-0.6)); quad(...sez(0.6));
    for (const x of [-0.42, 0.42]) { const [a, , , b] = sez(x), z = b[2], z1 = z - s * 0.32, S = (q) => [[x - 0.04, yt - 0.04, q], [x + 0.04, yt - 0.04, q], [x + 0.04, yt + 0.04, q], [x - 0.04, yt + 0.04, q]], A = S(z), B = S(z1); for (let k = 0; k < 4; k++) quad(A[k], B[k], B[(k + 1) % 4], A[(k + 1) % 4]); }
    monta(pos, TELAIO, 0.24);
  }
  // una portiera da aprire a mano (salire, scendere, tirare fuori chi guida): id 2 davanti lato guida (+x), 3 davanti dall'altro
  // lato. null se il veicolo non ne ha (bus, moto) o se è stata strappata. Dal vano si vede l'abitacolo (js/cabin.js)
  door(id) {
    if (!this.L.doors.length || this.dead) return null;
    this.prep(); const p = this.parts.find((q) => q.id === id); if (!p || p.st === 2) return null;
    return p;
  }
  // (gt66) il pannello di una portiera p com'è davvero, chiusa: per caselle di 4 cm in z e y la faccia di dentro (la |x| più piccola fra lamiera, vetro
  // e pannello) e quella di fuori. Le auto basse hanno le porte che rientrano verso il tetto e pannelli spessi: chi ci appoggia una mano
  // (js/board.js) deve sapere dove sono, non bastano le misure della scocca. dentro(z, y) e fuori(z, y): x, o NaN dove la porta non c'è
  foglio(p) {
    if (p.fo) return p.fo; const C = 0.04, T = [], a = new THREE.Vector3(); let z0 = 9, z1 = -9, y0 = 9, y1 = -9;
    for (const e of this.def) { if (e.m.parent !== p.piv || e.small) continue; const r = e.rest; for (let i = 0; i < r.length; i += 3) { a.set(r[i], r[i + 1], r[i + 2]).applyMatrix4(e.toG); T.push(Math.abs(a.x), a.y, a.z); z0 = Math.min(z0, a.z); z1 = Math.max(z1, a.z); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y); } }
    const nz = Math.max(0, Math.ceil((z1 - z0) / C) + 1), ny = Math.max(0, Math.ceil((y1 - y0) / C) + 1), I = new Float32Array(nz * ny).fill(9), O = new Float32Array(nz * ny).fill(-9), metti = (i, j, x) => { const k = j * nz + i; if (x < I[k]) I[k] = x; if (x > O[k]) O[k] = x; };
    for (let q = 0; q < T.length; q += 9) {
      const Z = [T[q + 2], T[q + 5], T[q + 8]].map((v) => (v - z0) / C), Y = [T[q + 1], T[q + 4], T[q + 7]].map((v) => (v - y0) / C), X = [T[q], T[q + 3], T[q + 6]];
      for (let k = 0; k < 3; k++) metti(Math.round(Z[k]), Math.round(Y[k]), X[k]);
      const D = (Z[1] - Z[0]) * (Y[2] - Y[0]) - (Z[2] - Z[0]) * (Y[1] - Y[0]); if (Math.abs(D) < 1e-6) continue;
      for (let j = Math.ceil(Math.min(...Y)); j <= Math.max(...Y); j++) for (let i = Math.ceil(Math.min(...Z)); i <= Math.max(...Z); i++) { const u = ((i - Z[0]) * (Y[2] - Y[0]) - (Z[2] - Z[0]) * (j - Y[0])) / D, w = ((Z[1] - Z[0]) * (j - Y[0]) - (i - Z[0]) * (Y[1] - Y[0])) / D; if (u > -0.01 && w > -0.01 && u + w < 1.01) metti(i, j, X[0] + (X[1] - X[0]) * u + (X[2] - X[0]) * w); }
    }
    const leggi = (A) => (z, y) => { const f = (z - z0) / C, g = (y - y0) / C, i = Math.floor(f), j = Math.floor(g); let s = 0, n = 0; for (const [q, w, k] of [[i, j, (1 - f + i) * (1 - g + j)], [i + 1, j, (f - i) * (1 - g + j)], [i, j + 1, (1 - f + i) * (g - j)], [i + 1, j + 1, (f - i) * (g - j)]]) if (q >= 0 && w >= 0 && q < nz && w < ny && Math.abs(A[w * nz + q]) < 8) { s += A[w * nz + q] * k; n += k; } return n > 0.02 ? s / n : NaN; };
    return (p.fo = { dentro: leggi(I), fuori: leggi(O), z0, z1, y0, y1 });
  }
  // ---- vetri: triangoli di una lastra [{ e (mesh), tri: [indici] }]
  pane(key) {
    const out = [];
    for (const e of this.def || []) {
      const g = e.m.geometry, P = g.attributes.pm; if (!P || g.index) continue; const pm = P.array, r = e.rest, tx = e.toG.elements[12], tz = e.toG.elements[14], tri = [];
      for (let i = 0; i < pm.length; i += 3) if (isGlass(pm[i]) && paneOf(pm[i], (r[i * 3] + r[i * 3 + 3] + r[i * 3 + 6]) / 3 + tx, (r[i * 3 + 2] + r[i * 3 + 5] + r[i * 3 + 8]) / 3 + tz) === key) tri.push(i);
      if (tri.length) out.push({ e, tri });
    }
    return out;
  }
  // incrinato. Le crepe partono a ragnatela dal punto della lastra più vicino al colpo (qui, nel sistema del modello): a ogni vertice
  // si scrive quanto dista da lì (attributo colpo, js/models.js). Senza punto, crepe sparse
  crack(key, qui = null) {
    if (this.cracked.has(key) || this.broken.has(key)) return; this.prep(); this.cracked.add(key); const L = this.pane(key); let c = null;
    if (qui) {
      let m = 1e9; for (const { e, tri } of L) { const r = e.rest, T = e.toG.elements; for (const t of tri) { let u = 0, v = 0; const at = (i, k) => r[(t + i) * 3 + k] + T[12 + k], d = () => Math.hypot(...[0, 1, 2].map((k) => at(0, k) * (1 - u - v) + at(1, k) * u + at(2, k) * v - qui[k]));
        for ([u, v] of [[1 / 3, 1 / 3], [0.5, 0], [0, 0.5], [0.5, 0.5], [0.15, 0.15], [0.7, 0.15], [0.15, 0.7]]) { const q = d(); if (q < m) { m = q; c = [0, 1, 2].map((k) => at(0, k) * (1 - u - v) + at(1, k) * u + at(2, k) * v); } } } }
      if (c) (this.dove || (this.dove = {}))[key] = c.map((x) => +x.toFixed(2));
    }
    for (const { e, tri } of L) {
      const g = e.m.geometry, P = g.attributes.pm, r = e.rest, T = e.toG.elements; let K = g.attributes.colpo; if (c && !K) { const a = new Float32Array(P.count * 4); g.setAttribute('colpo', K = new THREE.BufferAttribute(a, 4)); }
      for (const i of tri) for (let k = 0; k < 3; k++) { if (P.array[i + k] < 6.5) P.array[i + k] += 0.5; if (c) { const v = i + k; for (let q = 0; q < 3; q++) K.array[v * 4 + q] = r[v * 3 + q] + T[12 + q] - c[q]; K.array[v * 4 + 3] = 2; } }
      P.needsUpdate = true; if (c) K.needsUpdate = true;
    }
  }
  // un vetro in pezzi: lungo la cornice restano schegge, il resto è un buco. (dx, dz): da che parte volano i frammenti
  smash(key, dx = 0, dz = 0) {
    if (this.broken.has(key)) return false; this.prep(); const L = this.pane(key); if (!L.length) return false; this.broken.add(key);
    let seed = key.length * 7 + key.charCodeAt(0); const rnd = () => { seed = (seed * 16807 + 11) % 2147483647; return (seed % 1000) / 1000; };
    for (const { e, tri } of L) {
      const g = e.m.geometry, pos = g.attributes.position.array, r = e.rest, edges = new Map(), kv = (i) => `${Math.round(pos[i] * 500)},${Math.round(pos[i + 1] * 500)},${Math.round(pos[i + 2] * 500)}`;
      let cx = 0, cy = 0, cz = 0;
      for (const t of tri) for (let k = 0; k < 3; k++) { const a = (t + k) * 3, b = (t + (k + 1) % 3) * 3, c = (t + (k + 2) % 3) * 3, A = kv(a), B = kv(b), id = A < B ? A + '|' + B : B + '|' + A; cx += pos[a]; cy += pos[a + 1]; cz += pos[a + 2]; if (edges.has(id)) edges.set(id, null); else edges.set(id, [a, b, c].map((q) => [pos[q], pos[q + 1], pos[q + 2]])); }
      const n = tri.length * 3, ctr = [cx / n, cy / n, cz / n], sh = [];
      // sulle portiere solo dal bordo di sotto: aperte, sopra il vetro non c'è cornice. Schegge strette anche sui lati lunghi
      const door = e.m.parent !== this.M.group;
      for (const E of edges.values()) if (E) {
        const [A, B] = E, D = [0, 1, 2].map((q) => B[q] - A[q]), el = Math.hypot(...D) || 1; if (door && Math.abs(D[1]) > el * 0.8) continue;
        for (let h = Math.min(4, Math.ceil(el / 0.3)), i = 0; i < h && sh.length < tri.length; i++) {
          const u = (i + 0.25 + 0.5 * rnd()) / h, m = D.map((d, q) => A[q] + d * u), dl = Math.hypot(ctr[0] - m[0], ctr[1] - m[1], ctr[2] - m[2]) || 1, w = Math.min(0.5 / h, (0.05 + 0.05 * rnd()) / el), len = Math.min(dl * 0.35, 0.02 + 0.11 * rnd() * rnd());
          if (door && m[1] > ctr[1]) continue;
          sh.push([D.map((d, q) => A[q] + d * Math.max(0, u - w)), D.map((d, q) => A[q] + d * Math.min(1, u + w)), m.map((v, q) => v + (ctr[q] - v) / dl * len)]);
        }
      }
      tri.forEach((t, k) => { const T = sh[k]; for (let q = 0; q < 3; q++) for (let c = 0; c < 3; c++) { const v = T ? T[q][c] : ctr[c]; pos[(t + q) * 3 + c] = v; r[(t + q) * 3 + c] = v; } });
      g.attributes.position.needsUpdate = true;
      this.shatter.push({ m: e.m, c: ctr, k: Math.min(1, tri.length / 60), dx, dz });
    }
    return true;
  }
  // un proiettile su un vetro: i finestrini vanno in pezzi, il parabrezza (stratificato) prima si incrina
  shotGlass(key, dx, dz, qui = null) { this.prep(); if (key === 'W' && !this.cracked.has(key)) { this.crack(key, qui); return 'crack'; } return this.smash(key, dx, dz) ? 'smash' : null; }
  // vetri andati in pezzi da poco, per chi fa schegge e rumore
  takeShatter() { if (!this.shatter.length) return null; const o = this.shatter; this.shatter = []; return o; }
  // pezzi staccati da questo fotogramma (li prende chi li fa volare)
  takeOff() { const o = this.off; this.off = null; return o; }
  // pezzi allentati che sbattono: portiere che si aprono in frenata e con le curve, cofano sollevato dal vento, paraurti penzoloni
  update(dt, sp, ax, lat) {
    if (!this.ready) return; this.t += dt;
    for (const p of this.parts) {
      if (p.st !== 1 || p.hand) continue;   // p.hand: la tiene qualcuno (js/board.js)
      let acc;
      if (p.kind === 'door') { const sideK = p.id % 2 === 0 ? 1 : -1; acc = -ax * 1.4 + lat * sideK * 1.1 - sp * sp * 0.012 * Math.sign(p.ang + 0.05) * (p.ang > 0.05 ? 1 : 0) - p.av * 2.2; }
      else if (p.kind === 'hood') { const tgt = Math.min(0.95, 0.12 + sp * 0.03) + Math.sin(this.t * 14) * 0.04 * Math.min(1, sp / 15); acc = (tgt - p.ang) * 40 - p.av * 6; }
      else if (p.kind === 'trunk' && p.h.ax === 'y') acc = ax * 1.4 - lat * p.h.s * 1.1 + (0.7 - p.ang) * 3 - p.av * 2.2;   // in piedi su un cardine: resta socchiusa, si spalanca quando si parte e sbatte in frenata
      else if (p.kind === 'trunk' && p.h.cade) acc = 5 * (Math.sin(p.ang) + 0.25) + ax * 1.2 - p.av * 2.4;   // la sponda sganciata cade giù col suo peso e sbatte
      else if (p.kind === 'trunk') { acc = (0.55 - p.ang) * 25 - ax * 2 - p.av * 4; }
      else { acc = (p.h.giu * (1 + Math.sin(this.t * 9) * 0.15 * Math.min(1, sp / 10)) - p.ang) * 30 - p.av * 5; }
      p.av += acc * dt; p.ang += p.av * dt;
      if (p.ang < 0) { p.ang = 0; p.av = Math.abs(p.av) * 0.3; } if (p.ang > p.h.max) { p.ang = p.h.max; p.av = -Math.abs(p.av) * 0.35; }
      p.piv.rotation[p.h.ax] = p.ang * p.h.s;
      if (p.kind === 'door' && sp > 22 && p.ang > 0.9) this.detach(p, 0, -1, 120);   // portiera spalancata a tutta velocità: la strappa il vento
    }
  }
  smashAll() { const K = new Set(); for (const e of this.def || []) { const P = e.m.geometry.attributes.pm; if (!P || e.m.geometry.index) continue; for (let i = 0; i < P.array.length; i += 3) if (isGlass(P.array[i])) K.add(paneOf(P.array[i], (e.rest[i * 3] + e.rest[i * 3 + 3] + e.rest[i * 3 + 6]) / 3 + e.toG.elements[12], (e.rest[i * 3 + 2] + e.rest[i * 3 + 5] + e.rest[i * 3 + 8]) / 3 + e.toG.elements[14])); } for (const k of K) this.smash(k); }
  // fiamme e scoppio: tutto annerito, gomme bruciate
  char() {
    this.prep(); this.dead = true; this.hp = 0; this.smashAll();
    for (const e of this.def) {
      const m = e.m, mats = Array.isArray(m.material) ? m.material : [m.material];
      if (m.geometry.attributes.color && m.geometry.attributes.pm) { const c = m.geometry.attributes.color.array, pm = m.geometry.attributes.pm.array; for (let i = 0; i < c.length; i++) c[i] = c[i] * 0.12 + 0.035; for (let i = 0; i < pm.length; i++) if (pm[i] >= 2 && pm[i] < 5.5) pm[i] = 0; m.geometry.attributes.color.needsUpdate = true; m.geometry.attributes.pm.needsUpdate = true; }
      else m.material = Array.isArray(m.material) ? mats.map(() => BURNT) : BURNT;
    }
    if (this.M.mat) this.M.mat.userData.u.uPaint.value.setRGB(0.05, 0.045, 0.04);
    for (const w of this.M.wheels || []) w.steer.traverse((o) => { if (o.isMesh) o.material = BURNT; });
    for (const p of this.parts) if (p.st === 1) { p.ang = p.h.max * 0.7; p.piv.rotation[p.h.ax] = p.ang * p.h.s; }
  }
  // per il salvataggio e per rifare gli stessi danni alla ripresa
  state() { return { hp: Math.round(this.hp), d: this.dents, p: this.parts.filter((p) => p.st).map((p) => [p.id, p.st]), lf: this.lampF ? 1 : 0, lr: this.lampR ? 1 : 0, g: [...this.broken], c: [...this.cracked], cq: this.dove }; }
  restore(s) {
    if (!s) return; this.hp = s.hp ?? HP.MAX; if (!(s.d && s.d.length) && !(s.g && s.g.length) && !(s.c && s.c.length)) return;
    this.prep(); for (const [x, y, z, dx, dz, dep, R] of s.d || []) this.dent(x, y, z, dx, dz, dep, R); this.dents = (s.d || []).slice();
    for (const k of s.c || []) this.crack(k, s.cq && s.cq[k]); for (const k of s.g || []) this.smash(k); this.shatter = [];
    for (const [id, st] of s.p || []) { const p = this.parts.find((q) => q.id === id); if (!p) continue; if (st === 2) { p.st = 2; p.piv.visible = false; if (p.kind !== 'door') this.under(p); } else { p.st = 1; if (this.M.dis && p.kind === 'bump') this.under(p); } }
    this.lampF = !!s.lf; this.lampR = !!s.lr;
  }
  // quanto spinge ancora il motore
  power() { return this.hp > HP.FIRE ? this.v.volo && this.hp < HP.GREY ? (this.hp < HP.DARK ? 0.66 : 0.84) : 1 : 0.38; }   // il motore va come nuovo fino all'ultimo: solo quando prende fuoco crolla (i velivoli calano a gradi, gt59)
  // punto del motore nel mondo (per fumo e fiamme)
  engineAt(out) { const e = this.L.eng; return out.set(e[0], e[1], e[2]).applyMatrix4(this.M.group.matrixWorld); }
  dispose() {
    for (const e of this.def || []) e.m.geometry.dispose();
    for (const m of this.unders || []) m.geometry.dispose();
  }
}

// ---- pezzi staccati: volano, rimbalzano, restano a terra un po' e poi spariscono (quando nessuno guarda)
export class Parts {
  constructor(scene, world) { this.scene = scene; this.world = world; this.list = []; }
  // d: Dmg; vel: velocità del veicolo nel mondo
  launch(d, vx, vz, yaw) {
    const offs = d.takeOff(); if (!offs) return;
    const G = d.M.group; G.updateMatrixWorld(true);
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (const { p, dx, dz, k } of offs) {
      const piv = p.piv; piv.updateMatrixWorld(true);
      const pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); piv.matrixWorld.decompose(pos, q, s);
      piv.parent.remove(piv); piv.position.copy(pos); piv.quaternion.copy(q); this.scene.add(piv);
      // verso fuori dal lato dell'urto (opposto a d) e un po' all'indietro rispetto alla corsa
      const ox = -(dx * fz + dz * fx), oz = -(-dx * fx + dz * fz);
      const vel = new THREE.Vector3(vx * 0.7 + ox * 2.5 * k + (Math.random() - 0.5) * 2, 2 + Math.random() * 3 * k, vz * 0.7 + oz * 2.5 * k + (Math.random() - 0.5) * 2);
      const w = new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8);
      this.list.push({ o: piv, vel, w, t: 0, rest: 0, r: p.kind === 'bump' ? 0.12 : 0.06 });
      while (this.list.length > 16) { const old = this.list.shift(); this.drop(old); }
    }
  }
  // (gt67) il veicolo prende un modello migliore, con la sua vernice (js/main.js, rifaiModello): i pezzi già volati via tengono il loro colore
  vernice(vecchia, nuova) { const di = (m) => (m === vecchia ? nuova : m); for (const e of this.list) e.o.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(di) : di(o.material); }); }
  drop(e) { this.scene.remove(e.o); e.o.traverse((m) => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); }
  update(dt, cam) {
    const dq = new THREE.Quaternion(), ax = new THREE.Vector3();
    this.list = this.list.filter((e) => {
      e.t += dt;
      if (e.rest < 1) {
        e.vel.y -= 9.81 * dt; e.o.position.addScaledVector(e.vel, dt);
        const wl = e.w.length(); if (wl > 1e-3) e.o.quaternion.premultiply(dq.setFromAxisAngle(ax.copy(e.w).multiplyScalar(1 / wl), wl * dt));
        const g = this.world.surfaceAt(e.o.position.x, e.o.position.z, e.o.position.y + 0.5) + e.r;
        if (e.o.position.y < g) { e.o.position.y = g; e.vel.y = Math.abs(e.vel.y) * 0.25; e.vel.x *= 0.5; e.vel.z *= 0.5; e.w.multiplyScalar(0.45);
          if (e.vel.length() < 0.8) { e.rest += dt * 4; e.w.multiplyScalar(0.2);
            // si adagia: tende a stare piatto
            const up = ax.set(0, 1, 0).applyQuaternion(e.o.quaternion); if (Math.abs(up.y) < 0.85) { const tq = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, Math.sign(up.y) || 1, 0)); e.o.quaternion.premultiply(new THREE.Quaternion().slerp(tq, Math.min(1, dt * 6))); } } }
      }
      const far = Math.hypot(e.o.position.x - cam.x, e.o.position.z - cam.z) > 120;
      if (e.t > 90 || (e.t > 25 && far)) { this.drop(e); return false; }
      return true;
    });
  }
}
