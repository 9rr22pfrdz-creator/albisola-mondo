// Danni dei veicoli: salute (1000 = nuovo), ammaccature sulla scocca, pezzi che si allentano e poi si staccano
// (cofano, portiere, baule o portellone, paraurti), vetri incrinati e fari rotti, prestazioni che calano.
// Vale per qualunque modello guidabile (la Maestrale GT e i veicoli del catalogo): la scocca viene divisa in pezzi in base
// alla forma del veicolo (dove stanno parabrezza, portiere, fari), ognuno con il suo cardine.
import * as THREE from 'three';
import { VEHICLES, driveGeo } from './vehicles.js?v=gt100';
import { autoDi, quandoAuto, cieloAuto } from './auto.js?v=gt100';
import { LENTE_ROTTA } from './models.js?v=gt100';
import { Corpo } from './corpo.js?v=gt100';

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
function* cutGeo(geo, L) {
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
    if (t % 1024 === 1023) yield;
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
  if (!cut) return g; yield;
  // geometria nuova, triangoli in ordine di materiale (i gruppi restano contigui)
  const mOf = (e) => (typeof e === 'number' ? mat[e] : e[0]), order = out.map((e, i) => i).sort((p, q) => mOf(out[p]) - mOf(out[q]) || p - q), n = order.length, ng = new THREE.BufferGeometry();
  for (let q = 0; q < A.length; q++) {
    const s = S[q], src = A[q], dst = new src.constructor(n * 3 * s);
    order.forEach((i, k) => { const e = out[i];
      if (typeof e === 'number') dst.set(src.subarray(e * 3 * s, e * 3 * s + 3 * s), k * 3 * s);
      else for (let j = 0; j < 3; j++) for (let c = 0; c < s; c++) dst[(k * 3 + j) * s + c] = e[j + 1][off[q] + c]; });
    ng.setAttribute(names[q], new THREE.BufferAttribute(dst, s)); yield;
  }
  if (g.groups.length) { let s = 0; while (s < n) { let e = s; const m0 = mOf(out[order[s]]); while (e < n && mOf(out[order[e]]) === m0) e++; ng.addGroup(s * 3, (e - s) * 3, m0); s = e; } }
  if (g !== geo) g.dispose();
  return ng;
}
// divide una mesh (anche con più materiali) in pezzi: elenco [id, geometria] (posizioni a riposo, nel sistema del gruppo), a triangoli sciolti.
// le forme disegnate (js/auto.js) dicono già di ogni triangolo a che pezzo appartiene (userData.pz)
// (gt67) a tappe (yield): ogni pezzo si copia dritto dagli indici in vettori già della misura giusta
const pesca = (src, V, dst, z, k0, k1) => { if (z === 1) for (let k = k0; k < k1; k++) dst[k] = src[V[k]]; else if (z === 3) for (let k = k0, o = k0 * 3; k < k1; k++, o += 3) { const q = V[k] * 3; dst[o] = src[q]; dst[o + 1] = src[q + 1]; dst[o + 2] = src[q + 2]; } else for (let k = k0, o = k0 * z; k < k1; k++) for (let q = V[k] * z, e = q + z; q < e; q++) dst[o++] = src[q]; };
function* splitGeo(geo, L) {
  const I = geo.index && geo.index.array, PZ = geo.userData.pz, pos = geo.attributes.position.array, nT = (I ? I.length : pos.length / 3) / 3, at = I ? (k) => I[k] : (k) => k;
  const mat = new Uint8Array(nT); for (const gr of geo.groups) for (let t = gr.start / 3; t < (gr.start + gr.count) / 3; t++) mat[t] = gr.materialIndex;
  const PM = geo.attributes.pm && geo.attributes.pm.array, pid = PZ || new Uint8Array(nT);
  if (!PZ) for (let t = 0; t < nT; t++) {
    if (t % 4096 === 4095) yield; const i = at(t * 3); if (PM && PM[i] > 7) continue;
    const a = i * 3, b = at(t * 3 + 1) * 3, c = at(t * 3 + 2) * 3, ax = pos[a], ay = pos[a + 1], az = pos[a + 2], ux = pos[b] - ax, uy = pos[b + 1] - ay, uz = pos[b + 2] - az, wx = pos[c] - ax, wy = pos[c + 1] - ay, wz = pos[c + 2] - az;
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, cy = ay + (uy + wy) / 3;
    pid[t] = partOf(L, ax + (ux + wx) / 3, cy, az + (uz + wz) / 3, nx / l, ny / l, nz / l);
    if (pid[t] > 1 && pid[t] < 6 && PM && !isGlass(PM[i]) && cy > L.hb + 0.04) pid[t] = 0;   // i montanti e la cornice del tetto restano alla scocca: con la portiera va solo il vetro
  }
  const conta = new Uint32Array(256 * 8), visti = new Set(); for (let t = 0; t < nT; t++) { conta[pid[t] * 8 + mat[t]]++; visti.add(pid[t]); }
  const out = []; for (const id of visti) {
    yield; let n = 0; const da = [], ng = new THREE.BufferGeometry(); for (let m = 0; m < 8; m++) { da[m] = n; const q = conta[id * 8 + m]; if (q && geo.groups.length) ng.addGroup(n * 3, q * 3, m); n += q; }
    const V = new Uint32Array(n * 3); for (let t = 0; t < nT; t++) if (pid[t] === id) { const k = da[mat[t]]++ * 3, q = t * 3; V[k] = at(q); V[k + 1] = at(q + 1); V[k + 2] = at(q + 2); }
    for (const name in geo.attributes) {
      const A = geo.attributes[name], z = A.itemSize, dst = new A.array.constructor(V.length * z); for (let k = 0; k < V.length; k += 12000) { pesca(A.array, V, dst, z, k, Math.min(V.length, k + 12000)); if (V.length > 6000) yield; }
      ng.setAttribute(name, new THREE.BufferAttribute(dst, z));
    }
    if (I) ng.userData.v = geo.attributes.position.count > 65535 ? V : Uint16Array.from(V);   // (gt74) di che vertice era: chi riunisce i pezzi (js/corpo.js) non li ripete
    out.push([id, ng]);
  }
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

function numera(p, n, id, T, A, B, C, v0, v1, N) {
  const R = Math.round;
  for (let v = v0, i = v0 * 3; v < v1; v++, i += 3) {   // a: x e y in passi di mezzo millimetro (entro 32 m), b: z e la normale in dodicesimi
    const a = (R(p[i] * 2e3) + 65536) * 131072 + R(p[i + 1] * 2e3) + 65536, b = ((R(p[i + 2] * 2e3) + 65536) * 32768 + (R(n[i] * 12) + 12) * 1024 + (R(n[i + 1] * 12) + 12) * 32 + R(n[i + 2] * 12) + 12) | 0;
    let h = Math.imul(a % 4294967296 | 0, 0x9E3779B1) ^ Math.imul((a / 4294967296) | 0, 0x85EBCA6B) ^ Math.imul(b, 0xC2B2AE35); h = (h ^ h >>> 15) & (C - 1);
    for (;;) { const q = T[h]; if (q < 0) { T[h] = N; A[N] = a; B[N] = b; id[v] = N++; break; } if (A[q] === a && B[q] === b) { id[v] = q; break; } h = (h + 1) & (C - 1); }
  }
  return N;
}
// vertici che a riposo stanno nello stesso punto (mezzo millimetro) con la stessa normale: { id per vertice, n gruppi, r normale media a riposo }.
// (gt67) tabella con chiavi numeriche: una stringa per ognuno dei 42.000 vertici costava da sola 20 millisecondi
// Va a tappe: cinquemila vertici per volta
function* gruppi(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, NV = p.length / 3, id = new Uint32Array(NV); let N = 0, C = 64; while (C < NV * 2) C <<= 1;
  const T = new Int32Array(C).fill(-1), A = new Float64Array(NV), B = new Int32Array(NV);
  for (let v0 = 0; v0 < NV; v0 += 5000) { N = numera(p, n, id, T, A, B, C, v0, Math.min(NV, v0 + 5000), N); yield; }
  const r = new Float32Array(N * 3); for (let o = 0; o < p.length; o += 9) { const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (let k = 0; k < 3; k++) { const i = id[o / 3 + k] * 3; r[i] += x; r[i + 1] += y; r[i + 2] += z; } }
  yield; for (let i = 0; i < r.length; i += 3) { const l = Math.sqrt(r[i] * r[i] + r[i + 1] * r[i + 1] + r[i + 2] * r[i + 2]) || 1; r[i] /= l; r[i + 1] /= l; r[i + 2] /= l; }
  return { id, n: N, r };
}
// i segni scuri della targa sono quadretti appoggiati sul fondo chiaro, che ha pochi vertici: a piegarsi per conto loro finirebbero sotto. Per
// ogni loro vertice, il triangolo del fondo su cui sta e dove: [vertice, triangolo, a, b, d]. I colori sono quelli di tools/auto.py (targa).
// (gt68) A tappe: ogni segno si confronta con tutti i triangoli chiari, e fra i pezzi c'è chi ne ha tanti
function* segni(g) {
  const out = []; if (!g.attributes.color || !g.attributes.pm) return out; const r = g.attributes.position.array, c = g.attributes.color.array, pm = g.attributes.pm.array, F = [], S = [], T = 12000;
  for (let a = 0; a < r.length; a += T * 3) { scegli(c, pm, a, Math.min(r.length, a + T * 3), F, S); yield; }
  if (F.length) for (let j = 0, n = Math.max(1, Math.ceil(4000 / F.length)); j < S.length; j += n) { posa(r, F, S, j, Math.min(S.length, j + n), out); yield; }
  return out;
}
const eDi = (c, i, k) => Math.abs(c[i] - k[0]) + Math.abs(c[i + 1] - k[1]) + Math.abs(c[i + 2] - k[2]) < 0.004;
// fra a e z (tre numeri per vertice): i triangoli del fondo in F, i vertici dei segni in S
function scegli(c, pm, a, z, F, S) { for (let i = a; i < z; i += 3) { if (pm[i / 3] !== 0) continue; if (i % 9 === 0 && eDi(c, i, FONDO)) F.push(i); for (let q = 0; q < SEGNI.length; q++) if (eDi(c, i, SEGNI[q])) { S.push(i); break; } } }
function posa(r, F, S, j0, j1, out) {
  for (let j = j0; j < j1; j++) {
    const i = S[j]; let m = 1e9, q = null;
    for (const t of F) {   // coordinate baricentriche viste di faccia (x, y)
      const x1 = r[t + 3] - r[t], y1 = r[t + 4] - r[t + 1], x2 = r[t + 6] - r[t], y2 = r[t + 7] - r[t + 1], D = x1 * y2 - x2 * y1; if (Math.abs(D) < 1e-7) continue;
      const x = r[i] - r[t], y = r[i + 1] - r[t + 1], u = (x * y2 - x2 * y) / D, v = (x1 * y - x * y1) / D, f = Math.max(-u, -v, u + v - 1); if (f < m) { m = f; q = [i, t, 1 - u - v, u, v]; }
    }
    if (q && m < 0.05) out.push(q);
  }
}
// (gt69) lo stesso per ogni strato sottile posato su una lamiera a facce grandi (fasce, serrande, cornici sul cassone di un camion): piegati ognuno per
// conto suo si passavano attraverso. Uno strato è un pezzo staccato dagli altri che per un quarto almeno sta da mezzo millimetro a 2 cm sopra una faccia
// larga, girato come lei: a un colpo la segue tutto intero. Con più strati uno sull'altro tutti seguono il più profondo. gia: i segni della targa
const LARGA = 0.3, CELLA = 0.25, cella = (x, y, z) => (Math.floor(x / CELLA) + 40) * 1e4 + (Math.floor(y / CELLA) + 40) * 100 + Math.floor(z / CELLA) + 40;
function* strati(g, grp, gia) {
  const p = g.attributes.position.array, pm = g.attributes.pm.array, N = p.length / 3, B = [], cel = new Map(), out = [];
  for (let o = 0; o < p.length; o += 9) { if (o % 27000 === 26991) yield; if (!isGlass(pm[o / 3])) larga(p, o, B, cel); }
  if (!B.length) return out; yield;
  // i punti (senza guardare la normale) e i pezzi staccati: chi è attaccato a chi
  let C = 64, M = 0; while (C < N * 2) C <<= 1; const ip = new Uint32Array(N), z0 = new Float32Array(p.length), T = new Int32Array(C).fill(-1), A = new Float64Array(N), Q = new Int32Array(N);
  for (let v = 0; v < N; v += 5000) { M = numera(p, z0, ip, T, A, Q, C, v, Math.min(N, v + 5000), M); yield; }
  const su = new Int32Array(M); for (let k = 0; k < M; k++) su[k] = k; const capo = (k) => { while (su[k] !== k) k = su[k] = su[su[k]]; return k; };
  for (let v = 0; v < N; v += 3) { const a = capo(ip[v]); su[capo(ip[v + 1])] = a; su[capo(ip[v + 2])] = capo(a); } yield;
  const F = new Array(M), conta = new Int32Array(M), visto = new Uint8Array(grp.n); let n = 0; for (let k = 0; k < M; k++) conta[capo(k)]++;
  const sopra = new Int32Array(M); for (let v = 0; v < N; v++) {
    const h = grp.id[v]; if (visto[h] || isGlass(pm[v]) || pm[v] === 8) continue; visto[h] = 1; if (++n % 1500 === 0) yield; const f = posato(p, v * 3, B, cel, grp.r, h * 3); if (!f) continue; const k = ip[v]; if (!F[k]) sopra[capo(k)]++; if (!F[k] || f[4] > F[k][4]) F[k] = f;
  }
  yield; const fermi = new Set(gia.map((q) => q[0])), prova = new Uint8Array(M);
  for (let v = 0; v < N; v++) { const k = ip[v], c = capo(k); if (sopra[c] * 4 < conta[c] || !sopra[c]) continue; if (!F[k] && !prova[k]) { prova[k] = 1; F[k] = posato(p, v * 3, B, cel); } if (F[k] && !fermi.has(v * 3)) out.push([v * 3, F[k][0], F[k][1], F[k][2], F[k][3]]); if (out.length % 3000 === 2999) yield; }
  return out;
}
// una faccia larga in B [vertice, normale] e nelle celle che tocca; le striscioline sotto i 60 cm2 non portano niente
function larga(p, o, B, cel) {
  const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], q = LARGA * LARGA; if (ax * ax + ay * ay + az * az < q && bx * bx + by * by + bz * bz < q && (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2 < q) return;
  const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.sqrt(x * x + y * y + z * z); if (l < 0.012) return; const j = B.length / 4, m = 0.03, lim = (c) => [Math.floor((Math.min(p[o + c], p[o + 3 + c], p[o + 6 + c]) - m) / CELLA), Math.floor((Math.max(p[o + c], p[o + 3 + c], p[o + 6 + c]) + m) / CELLA)], X = lim(0), Y = lim(1), Z = lim(2); B.push(o, x / l, y / l, z / l);
  for (let u = X[0]; u <= X[1]; u++) for (let v = Y[0]; v <= Y[1]; v++) for (let w = Z[0]; w <= Z[1]; w++) { const k = (u + 40) * 1e4 + (v + 40) * 100 + w + 40, q = cel.get(k); if (q) q.push(j); else cel.set(k, [j]); }
}
// il vertice i su quale faccia sta: [faccia, a, b, c, quanto sopra], o null. Con le normali R: girato come lei e sopra di poco; senza: basta che le stia accosto
function posato(p, i, B, cel, R, h) {
  const q = cel.get(cella(p[i], p[i + 1], p[i + 2])); if (!q) return null; let e = R ? 0.0005 : -0.03, f = null;
  for (const j of q) {
    const o = B[j * 4], a = B[j * 4 + 1], b = B[j * 4 + 2], c = B[j * 4 + 3]; if (R && a * R[h] + b * R[h + 1] + c * R[h + 2] < 0.95) continue;
    const x = p[i] - p[o], y = p[i + 1] - p[o + 1], z = p[i + 2] - p[o + 2], d = x * a + y * b + z * c; if (d <= e || d > (R ? 0.02 : 0.03)) continue;
    const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], aa = ax * ax + ay * ay + az * az, ab = ax * bx + ay * by + az * bz, bb = bx * bx + by * by + bz * bz, D = aa * bb - ab * ab, q1 = x * ax + y * ay + z * az, q2 = x * bx + y * by + z * bz, s = (q1 * bb - q2 * ab) / D, t = (q2 * aa - q1 * ab) / D;
    if (s < -0.02 || t < -0.02 || s + t > 1.02) continue; e = d; f = [o, 1 - s - t, s, t, d];
  }
  return f;
}
// quanto si può spostare la lamiera di ogni pezzo di una forma disegnata, in metri: le portiere hanno il pannello interno, cofano e portellone
// sono lastre rigide, che più che accartocciarsi si aprono; un paraurti è di plastica: cede di sette centimetri, poi si strappa e cade
const DURI = [0.28, 0.17, 0.11, 0.11, 0.11, 0.11, 0.07, 0.07, 0.10, 0.10];
const I4 = new THREE.Matrix4(), MAX = 0.32;
// (gt52) scocche già tagliate, per geometria di modello. (gt67) Il taglio va a tappe (taglia): js/main.js lo prepara nei momenti liberi, prima
// dell'urto (preparaDanni); chi arriva prima lo finisce di filato. I pezzi di tutte le auto uguali usano gli stessi vettori (COMUNI): un'auto
// urtata copia solo quelli che il colpo cambia (mio), e la scheda grafica riceve solo loro
const SPLIT = new WeakMap(), COMUNI = new WeakSet();
const uguale = (a, b) => { for (let i = 0; i < 16; i++) if (Math.abs(a.elements[i] - b.elements[i]) > 1e-6) return false; return true; };   // inversa(G) × G non è quasi mai l'identità esatta: balla l'ultima cifra
export const comune = (a) => { COMUNI.add(a); };   // un vettore che viaGeo non deve buttare
const daParte = (n) => { const e = n; for (const k in e.attributes) COMUNI.add(e.attributes[k]); return e; };
// la geometria di un pezzo coi vettori di tutti
function copia(pg) { const g = new THREE.BufferGeometry(); for (const k in pg.attributes) g.setAttribute(k, pg.attributes[k]); for (const q of pg.groups) g.addGroup(q.start, q.count, q.materialIndex); g.userData = pg.userData; g.boundingSphere = pg.boundingSphere.clone(); g.boundingBox = pg.boundingBox.clone(); return g; }
// l'attributo k di un'auto sola, da cambiare: la prima volta se ne fa una copia
function mio(g, k) { let a = g.attributes[k]; if (a && COMUNI.has(a)) g.setAttribute(k, a = new THREE.BufferAttribute(a.array.slice(), a.itemSize)); return a; }
// da rimandare alla scheda solo i numeri da lo a hi (tutti se non si dice)
function manda(a, lo = 0, hi = a.array.length) { a.addUpdateRange(lo, hi - lo); a.needsUpdate = true; }
// una geometria che la scheda grafica può dimenticare: i vettori di tutti restano alle altre auto. Alla geometria non si toglie niente (si nascondono
// solo per il tempo di dispose): un pezzo sparito da terra è ancora nei danni della sua auto, che può prendere altri colpi, e un paraurti
// per strada si vede ancora quando la sua auto non c'è più
export function viaGeo(g) { const A = g.attributes, M = {}; for (const k in A) if (!COMUNI.has(A[k])) M[k] = A[k]; g.attributes = M; g.dispose(); g.attributes = A; }
// blocchi di 32 triangoli di fila: [centro, raggio] ciascuno, già largo quanto può spostarsi la lamiera. Un colpo guarda solo quelli a portata
const BL = 288;
function blocchi(g, mx) {
  const p = g.attributes.position.array, n = Math.ceil(p.length / BL), B = new Float32Array(n * 4);
  for (let b = 0; b < n; b++) {
    const i0 = b * BL, i1 = Math.min(p.length, i0 + BL); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = i0; i < i1; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    B[b * 4] = (x0 + x1) / 2; B[b * 4 + 1] = (y0 + y1) / 2; B[b * 4 + 2] = (z0 + z1) / 2; B[b * 4 + 3] = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2 + (z1 - z0) ** 2) / 2 + mx * 1.15 + 0.01;
  }
  return B;
}
// i blocchi di un pezzo che un colpo in x, y, z può toccare fino a R metri, in V (restituisce quanti)
let V32 = new Uint32Array(1024);
function vicini(B, x, y, z, R) { const n = B.length / 4; if (V32.length < n) V32 = new Uint32Array(n * 2); let m = 0; for (let b = 0, k = 0; b < n; b++, k += 4) { const dx = B[k] - x, dy = B[k + 1] - y, dz = B[k + 2] - z, q = B[k + 3] + R; if (dx * dx + dy * dy + dz * dz < q * q) V32[m++] = b; } return m; }
// I conti di un colpo, in funzioni piccole che toccano solo vettori di numeri: il motore JavaScript le compila subito e non lasciano rifiuti (in un
// metodo solo, il primo colpo vero restava interpretato: 20 ms e 8 MB di numeri da buttare). E: matrice mesh → auto; TI: vertici toccati, TF: quanto
let TI = new Int32Array(8192), TF = new Float64Array(8192);
function tocca(p, i0, i1, E, x, y, z, ky, R2, n) {
  const a = E[0], b = E[4], c = E[8], d = E[12], e = E[1], f = E[5], g = E[9], h = E[13], k = E[2], l = E[6], m = E[10], o = E[14];
  for (let i = i0; i < i1; i += 3) { const u = p[i], v = p[i + 1], w = p[i + 2], ex = a * u + b * v + c * w + d - x, ey = (e * u + f * v + g * w + h - y) * ky, ez = k * u + l * v + m * w + o - z; if (ex * ex + ey * ey + ez * ez < R2) TI[n++] = i; }
  return n;
}
// spinta verso l'interno, un po' schiacciata in basso, con grinze morbide, non punte; mai oltre mx dalla forma originale (mv: vertice per vertice)
function piega(p, rest, n, E, M, x, y, z, ky, R2, dx, dz, depth, mx, mv, dis, dy = 0) {   // dy (gt72): -1 il tetto schiacciato, ribaltandosi
  for (let q = 0; q < n; q++) {
    const i = TI[q]; if (mv) mx = mv[i / 3]; const u = p[i], v = p[i + 1], w = p[i + 2], gx = E[0] * u + E[4] * v + E[8] * w + E[12], gy = E[1] * u + E[5] * v + E[9] * w + E[13], gz = E[2] * u + E[6] * v + E[10] * w + E[14];
    const ex = gx - x, ey = (gy - y) * ky, ez = gz - z, d2 = ex * ex + ey * ey + ez * ez, f = (1 - d2 / R2) * (1 - d2 / R2), s = 0.5 * Math.sin(gx * 6.1 + gz * 2.3) * Math.sin(gy * 7.3 + gz * 4.9 + gx * 1.7), k = depth * f * (1 + 0.7 * s);
    let nx = gx + dx * k, ny = gy + dy * k - k * 0.25 * (0.5 + s), nz = gz + dz * k;
    const r0 = rest[i], r1 = rest[i + 1], r2 = rest[i + 2], rx = E[0] * r0 + E[4] * r1 + E[8] * r2 + E[12], ry = E[1] * r0 + E[5] * r1 + E[9] * r2 + E[13], rz = E[2] * r0 + E[6] * r1 + E[10] * r2 + E[14];
    const ox = nx - rx, oy = ny - ry, oz = nz - rz, ol = Math.sqrt(ox * ox + oy * oy + oz * oz); if (ol > mx) { nx = rx + ox * mx / ol; ny = ry + oy * mx / ol; nz = rz + oz * mx / ol; }
    if (dis) { const t = (ry - 0.25) / 0.3, lim = ry - 0.05 * (t < 0 ? 0 : t > 1 ? 1 : t); if (ny < lim) ny = lim; }   // la lamiera rientra, non cola: il fondo e i bordi bassi non scendono verso la strada
    p[i] = M[0] * nx + M[4] * ny + M[8] * nz + M[12]; p[i + 1] = M[1] * nx + M[5] * ny + M[9] * nz + M[13]; p[i + 2] = M[2] * nx + M[6] * ny + M[10] * nz + M[14]; TF[q] = f;
  }
}
// normali piatte ai triangoli col primo vertice entro √D2 metri da x, y, z; restituisce quanti
function piatte(p, n, i0, i1, x, y, z, D2) {
  let m = 0; for (let o = i0; o < i1; o += 9) {
    const ax = p[o], ay = p[o + 1], az = p[o + 2], ex = ax - x, ey = ay - y, ez = az - z; if (ex * ex + ey * ey + ez * ez > D2) continue;
    const bx = p[o + 3], by = p[o + 4], bz = p[o + 5], ux = p[o + 6] - bx, uy = p[o + 7] - by, uz = p[o + 8] - bz, wx = ax - bx, wy = ay - by, wz = az - bz, X = uy * wz - uz * wy, Y = uz * wx - ux * wz, Z = ux * wy - uy * wx, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1);
    if (X !== X || X * l === Infinity) continue; n[o] = n[o + 3] = n[o + 6] = X * l; n[o + 1] = n[o + 4] = n[o + 7] = Y * l; n[o + 2] = n[o + 5] = n[o + 8] = Z * l; m++;
  }
  return m;
}
// (gt68) forme disegnate: fin dove può rientrare ogni vertice di un paraurti (pg), che è più duro della scocca (sc). Dove le due lamiere si
// toccano quanto lei, e in 8 cm si torna al suo limite: se no, attorno ai fari che restano sulla scocca, il paraurti si strappava in schegge nere
function* cuci(pg, sc, mx) {
  const a = pg.attributes.position.array, b = sc.attributes.position.array, N = a.length / 3, out = new Float32Array(N).fill(mx), K = (x, y, z) => Math.round(x * 500) * 4e8 + Math.round(y * 500) * 2e4 + Math.round(z * 500), k = new Float64Array(N), S = new Set(), B = [], fatti = new Map(), r = 0.08;
  let z0 = 1e9, z1 = -1e9, n = 0; for (let v = 0; v < N; v++) { const z = a[v * 3 + 2]; if (z < z0) z0 = z; if (z > z1) z1 = z; S.add(k[v] = K(a[v * 3], a[v * 3 + 1], z)); if (v % 3000 === 2999) yield; } yield;
  for (let i = 0; i < b.length; i += 3) { if (i % 15000 === 14997) yield; const z = b[i + 2]; if (z < z0 - 0.002 || z > z1 + 0.002) continue; const q = K(b[i], b[i + 1], z); if (S.has(q)) { S.delete(q); B.push(b[i], b[i + 1], b[i + 2]); } } yield;
  for (let v = 0; v < N; v++) {
    let l = fatti.get(k[v]); if (l === undefined) {
      const x = a[v * 3], y = a[v * 3 + 1], z = a[v * 3 + 2]; let m = r * r; for (let j = 0; j < B.length; j += 3) { const dx = B[j] - x, dy = B[j + 1] - y, dz = B[j + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
      const t = Math.sqrt(m) / r; fatti.set(k[v], l = DURI[0] + (mx - DURI[0]) * t * t * (3 - 2 * t)); if (++n % 400 === 0) yield;
    } out[v] = l;
  }
  return out;
}
// (gt69) forme disegnate: un pannello lungo coi vertici solo ai capi (il cassone di un camion, la fiancata di una corriera, la parete di dentro di un
// furgone) a un colpo in mezzo non si piega, e la lamiera attorno gli passa attraverso. Prima di tagliare, ogni lato più lungo di LATO si divide a metà
// finché basta: a riposo la forma è la stessa, e due facce vicine dividono il lato in comune negli stessi punti. I vetri no: si incrinano e cadono interi
const LATO = 0.8;
function* fitta(geo) {
  const I = geo.index.array, p = geo.attributes.position.array, PM = geo.attributes.pm.array, nT = I.length / 3, NV = p.length / 3, pz = geo.userData.pz, M2 = LATO * LATO, X = [], V = [], mezzi = new Map();   // V: vertici nuovi [a, b], a metà fra due che ci sono già; X: dove
  const x = (i) => i < NV ? p[i * 3] : X[(i - NV) * 3], y = (i) => i < NV ? p[i * 3 + 1] : X[(i - NV) * 3 + 1], z = (i) => i < NV ? p[i * 3 + 2] : X[(i - NV) * 3 + 2], d2 = (a, b) => (x(a) - x(b)) ** 2 + (y(a) - y(b)) ** 2 + (z(a) - z(b)) ** 2;
  const mezzo = (a, b) => { const k = Math.min(a, b) * 4e6 + Math.max(a, b); let m = mezzi.get(k); if (m === undefined) { m = NV + V.length; X.push((x(a) + x(b)) / 2, (y(a) + y(b)) / 2, (z(a) + z(b)) / 2); V.push([a, b]); mezzi.set(k, m); } return m; };
  const out = [], opz = [], G = [], S = []; let larghe = 0;   // facce in più sulla pelle: tante solo dove ci sono pareti grandi
  for (const g of geo.groups.length ? geo.groups : [{ start: 0, count: I.length, materialIndex: 0 }]) {
    const da = out.length; for (let t = g.start / 3, fine = (g.start + g.count) / 3; t < fine; t++) {
      if (t % 1500 === 1499) yield; S.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); const intero = isGlass(PM[I[t * 3]]), pelle = PM[I[t * 3]] < 2, prima = out.length;
      while (S.length) {
        const c = S.pop(), b = S.pop(), a = S.pop(), l0 = d2(a, b), l1 = d2(b, c), l2 = d2(c, a), l = Math.max(l0, l1, l2); if (intero || l <= M2) { out.push(a, b, c); if (pz) opz.push(pz[t]); continue; }
        if (l === l0) { const m = mezzo(a, b); S.push(a, m, c, m, b, c); } else if (l === l1) { const m = mezzo(b, c); S.push(a, b, m, a, m, c); } else { const m = mezzo(c, a); S.push(a, b, m, m, b, c); }
      } if (pelle) larghe += (out.length - prima) / 3 - 1;
    } G.push([da, out.length - da, g.materialIndex]);
  }
  if (!V.length) return geo; yield; const ng = new THREE.BufferGeometry(); for (const k in geo.attributes) {
    const A = geo.attributes[k], n = A.itemSize, dst = new A.array.constructor((NV + V.length) * n); dst.set(A.array);
    for (let i = 0; i < V.length; i++) { const a = V[i][0] * n, b = V[i][1] * n, o = (NV + i) * n; for (let c = 0; c < n; c++) dst[o + c] = k === 'pm' ? dst[a + c] : (dst[a + c] + dst[b + c]) / 2; if (k === 'normal') { const l = Math.sqrt(dst[o] ** 2 + dst[o + 1] ** 2 + dst[o + 2] ** 2) || 1; dst[o] /= l; dst[o + 1] /= l; dst[o + 2] /= l; } } ng.setAttribute(k, new THREE.BufferAttribute(dst, n)); yield;
  }
  ng.setIndex(new THREE.BufferAttribute(Uint32Array.from(out), 1)); if (geo.groups.length) for (const g of G) ng.addGroup(...g); ng.userData = { ...geo.userData, larghe }; if (pz) ng.userData.pz = Uint8Array.from(opz); return ng;
}
function* taglia(geo0, rel, L, dis) {
  let geo = geo0, mia = !uguale(rel, I4); if (mia) { geo = geo0.clone(); geo.applyMatrix4(rel); geo.userData = { pz: geo0.userData.pz }; }
  const cg = L.doors.length && !geo.userData.pz ? yield* cutGeo(geo, L) : dis && geo.index ? yield* fitta(geo) : geo, larghe = cg.userData.larghe || 0, parti = yield* splitGeo(cg, L); if (cg !== geo) cg.dispose(); if (mia) geo.dispose();
  const Q = new Map(parti); for (const [id, pg] of parti) { yield; let mx = dis ? DURI[id] : MAX; if (dis && KIND[id] === 'bump' && Q.has(0)) { pg.userData.mv = yield* cuci(pg, Q.get(0), mx); mx = DURI[0]; yield; } if (dis) { pg.userData.grp = yield* gruppi(pg); yield; const T = yield* segni(pg); pg.userData.tg = larghe > 400 ? [...yield* strati(pg, pg.userData.grp, T), ...T] : T; yield; }   // gli strati si cercano solo sui mezzi con le pareti grandi: sulle auto non ce ne sono, e il taglio durerebbe il doppio
    pg.computeBoundingBox(); const b = pg.boundingBox; pg.boundingSphere = new THREE.Sphere(b.getCenter(new THREE.Vector3()), b.getSize(new THREE.Vector3()).length() / 2 + mx + 0.01); pg.userData.bl = blocchi(pg, mx); daParte(pg); }   // la sfera è già larga quanto può spostarsi la lamiera: dopo un colpo non si rifà
  return parti;
}
// il taglio della geometria geo0, messa a rel nel sistema dell'auto: i pezzi, o null se era solo una tappa (ms: tempo a disposizione)
function pezziDi(geo0, rel, L, dis, ms = Infinity) {
  let q = SPLIT.get(geo0); if (!q || q.L !== L || !uguale(q.rel, rel)) SPLIT.set(geo0, q = { L, rel: rel.clone(), g: taglia(geo0, rel, L, dis), parti: null });
  const t0 = ms < 1e3 ? performance.now() : 0; while (!q.parti) { const r = q.g.next(); if (r.done) { q.parti = r.value; q.g = null; } else if (ms < 1e3 && performance.now() - t0 > ms) return null; } return q.parti;
}
// i pezzi piccoli (fari, targhe, alettoni di serie): sciolti in triangoli una volta per geometria
const SCIOLTI = new WeakMap();
function sciolto(g0) { let g = SCIOLTI.get(g0); if (!g) { g = g0.index ? g0.toNonIndexed() : g0.clone(); if (g0.index) g.userData.v = g0.index.array; g.computeBoundingBox(); const b = g.boundingBox; g.boundingSphere = new THREE.Sphere(b.getCenter(new THREE.Vector3()), b.getSize(new THREE.Vector3()).length() / 2 + MAX + 0.01); SCIOLTI.set(g0, daParte(g)); } return g; }
const scocca = (m) => (m.userData.scocca || m.geometry.attributes.position.count > 600) && m.userData.pezzo === undefined;   // scocca: lo dice chi ha fatto il modello (js/vehicles.js), anche quando è la lontana, che ha pochi vertici
// prepara i danni di un veicolo prima che servano, ms per volta: vero quando è pronto. Il modello M della Maestrale, o di un altro solo il numero
export function preparaDanni(veh, ms, M = null) {
  const L = layoutOf(veh); if (!M) { const v = VEHICLES[veh], g = driveGeo(veh); return !!pezziDi(g, I4, L, !!autoDi(v.P), ms); }
  const G = M.group, t0 = performance.now(), rel = new THREE.Matrix4(), W = new Set(); for (const w of M.wheels || []) w.steer.traverse((o) => W.add(o)); G.updateMatrixWorld(true); const inv = G.matrixWorld.clone().invert(); let ok = true;
  let fatto = false; G.traverse((m) => {   // almeno un pezzo di lavoro a chiamata, poi si guarda l'orologio
    if (!ok || !m.isMesh || W.has(m) || m.userData.fx || (M.dmg && M.dmg.ready)) return; const intera = scocca(m); if (!intera && SCIOLTI.has(m.geometry)) return;
    if (fatto && performance.now() - t0 > ms) { ok = false; return; }
    if (!intera) { fatto = true; sciolto(m.geometry); return; } rel.multiplyMatrices(inv, m.matrixWorld); const q = SPLIT.get(m.geometry); if (q && q.parti && q.L === L && uguale(q.rel, rel)) return; fatto = true; ok = !!pezziDi(m.geometry, rel, L, !!M.dis, ms);
  }); return ok;
}
// le geometrie che compaiono col primo urto di M (già preparato): [geometria, vettori] (vettori: contano solo quelli, di tutti; js/scalda.js)
export function geoDanni(M) {
  const out = [], W = new Set(); for (const w of M.wheels || []) w.steer.traverse((o) => { W.add(o); if (o.isMesh && !out.some((q) => q[0] === o.geometry)) out.push([o.geometry, false]); });
  M.group.traverse((m) => { if (!m.isMesh || W.has(m) || m.userData.fx) return; const q = scocca(m) && SPLIT.get(m.geometry); if (q && q.parti) for (const [, pg] of q.parti) out.push([pg, true]); else if (SCIOLTI.has(m.geometry)) out.push([SCIOLTI.get(m.geometry), true]); });
  return out;
}
export const danniPronti = (veh) => { const q = SPLIT.get(driveGeo(veh)); return !!(q && q.parti); };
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
    for (const e of D.def) { const g = e.m.geometry; if (g.index || !(e.m.visible || e.m.userData.unito) || !e.m.parent || !e.m.parent.visible) continue; e.m.updateMatrix(); const T = _m.copy(e.m.matrix); if (e.m.parent !== D.M.group) { e.m.parent.updateMatrix(); T.premultiply(e.m.parent.matrix); } scan(g.attributes.position.array, g.attributes.pm && g.attributes.pm.array, T.clone().invert(), e.toG.elements[12], e.toG.elements[14]); }
  } else if (!v.hero && !v.two && !v.boat && !v.plane) { const g = driveGeo(veh); scan(g.attributes.position.array, g.attributes.pm.array, null, 0, 0, g.index && g.index.array); }
  return out.sort((a, b) => a.t - b.t);
}

// (gt67) i colpi in corso: a ogni fotogramma se ne fa quanto ce ne sta in ms, una tappa almeno, prima l'auto colpita per prima
const URTI = [];
export function passoUrti(ms) { if (!URTI.length) return 0; const t = performance.now(); do URTI[0].tappa(); while (URTI.length && performance.now() - t < ms); return performance.now() - t; }
// stato dei danni di un modello guidabile (M: { group, wheels, veh, ... } come lo crea main.js o il traffico)
export class Dmg {
  constructor(M) {
    this.M = M; this.v = VEHICLES[M.veh]; this.L = layoutOf(M.veh); this.hp = HP.MAX; this.ready = false;
    this.dents = []; this.parts = []; this.fireT = -1; this.dead = false; this.t = 0; this.broken = new Set(); this.cracked = new Set(); this.shatter = []; this.fariR = [0, 0]; this.fariU = [0, 0]; this.lampR = false;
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
      if (scocca(m)) {   // scocca: divisa in pezzi
        for (const [id, pg] of pezziDi(m.geometry, rel, L, !!this.M.dis)) {
          const mm = new THREE.Mesh(copia(pg), m.material); mm.castShadow = m.castShadow; mm.renderOrder = m.renderOrder;
          if (id === 0) G.add(mm); else { const p = pivot(id); mm.position.copy(p.position).negate(); p.add(mm); }   // i vertici restano quelli del modello, nel sistema dell'auto: si sposta la mesh
          this.def.push({ m: mm, rest: pg.attributes.position.array, toG: I4, toM: I4, rn: pg.attributes.normal.array, grp: pg.userData.grp, tg: pg.userData.tg, bl: pg.userData.bl, max: this.M.dis ? DURI[id] : MAX, mv: pg.userData.mv || null, sf: pg.boundingSphere });
        }
        m.parent.remove(m);
      } else this.small(m, rel, inv, pivot);   // dettaglio (fari, specchietti, targhe della Maestrale): va col pezzo su cui sta
    }
    if (!G.corpo && !this.v.hero && !this.v.boat && !this.v.plane && !this.v.volo) new Corpo(G, this.M.mat);   // (gt74) auto del traffico col modello suo
    for (const p of this.parts) { const bb = new THREE.Box3().setFromObject(p.piv), inv2 = new THREE.Matrix4().copy(G.matrixWorld).invert(); p.c = bb.getCenter(new THREE.Vector3()).applyMatrix4(inv2); }
  }
  small(m, rel, inv, pivot) {
    const s0 = sciolto(m.geometry); m.geometry = copia(s0); const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(rel);
    const id = m.userData.pezzo ?? partOf(this.L, c.x, c.y, c.z, Math.sign(c.x), 0.2, 0), p = id && pivot(id);   // pezzo: chi lo monta dice dove sta
    if (p) p.attach(m);
    m.updateMatrixWorld(true);
    const toG = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    this.def.push({ m, rest: s0.attributes.position.array, toG, toM: toG.clone().invert(), small: true, c: c.clone(), sf: s0.boundingSphere.clone().applyMatrix4(toG) });
  }
  // un pezzo montato dopo (alettone, scarico: js/tunelook.js) su una scocca già divisa
  adopt(m) {
    this.pari(); const G = this.M.group; G.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.matrixWorld).invert();
    this.small(m, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), inv, (id) => { const p = this.parts.find((q) => q.id === id); return p && p.st !== 2 ? p.piv : null; });
  }
  // un colpo: (lx, lz) punto d'urto e (dx, dz) direzione verso l'interno, nel sistema del modello; amount = forza del colpo
  // (ammaccature e pezzi), loss = salute tolta (di solito amount / TOUGH)
  // (gt67) poi: in partita la salute si toglie subito, ma lamiera e pezzi si fanno a tappe nei fotogrammi dopo (passoUrti): due auto intere nel
  // fotogramma dell'urto erano dieci millisecondi. poi() si chiama a cose fatte. Il risultato è lo stesso, e chi ha bisogno dell'auto com'è
  // davvero (salvataggio, portiere, scoppio) chiama prima pari()
  hit(lx, lz, dx, dz, amount, ly, loss, poi = null) {
    if (this.dead || amount <= 0) return;
    this.hp = Math.max(0, this.hp - (loss ?? amount / TOUGH));
    if (this.v.bici) { this.hp = Math.max(this.hp, HP.SMOKE + 1); return; }   // una bicicletta non fuma, non brucia e non si ammacca: cade
    if (amount < 6) return;
    if (!poi) { this.pari(); for (const _ of this.botta(lx, lz, dx, dz, amount, ly)); return; }
    const C = this.corso || (this.corso = []); while (C.length > 2) this.tappa(true); C.push({ g: this.botta(lx, lz, dx, dz, amount, ly), poi }); if (!URTI.includes(this)) URTI.push(this);
  }
  // una tappa dei colpi in corso (tutto: il primo fino in fondo)
  tappa(tutto = false) {
    const C = this.corso, c = C && C[0]; if (!c || this.gira) return; this.gira = true;
    try { let q; do q = c.g.next(); while (tutto && !q.done); if (q.done) { C.shift(); c.poi(this); } } catch (e) { if (C[0] === c) C.shift(); console.warn('urto', e && e.message); }
    this.gira = false; if (!C.length) { const i = URTI.indexOf(this); if (i >= 0) URTI.splice(i, 1); }
  }
  pari() { while (!this.gira && this.corso && this.corso.length) this.tappa(true); }
  *botta(lx, lz, dx, dz, amount, ly) {
    this.prep(); yield;
    const L = this.L, depth = Math.min(0.26, 0.012 + amount * 0.00045), R = clamp(0.35 + amount * 0.0012, 0.35, 1.1);
    const giu = ly < 0, y = giu ? -ly : ly ?? clamp((L.y0 + L.hb) * 0.55, 0.35, 1.3);   // ly negativo (gt72): colpo dall'alto, sul tetto; l'ammaccatura si scrive con la profondità negativa
    yield* this.dentA(lx, y, lz, dx, dz, giu ? -depth : depth, R); this.dents.push([+lx.toFixed(2), +y.toFixed(2), +lz.toFixed(2), +dx.toFixed(2), +dz.toFixed(2), +(giu ? -depth : depth).toFixed(3), +R.toFixed(2)]);
    if (this.dents.length > 24) this.dents.shift();
    // pezzi vicini all'urto (gt47b): prima solo ammaccature, poi si allentano, poi si staccano. Conta quanto il pezzo è
    // vicino al punto d'urto (pieno sotto il colpo, poco ai bordi) e la forza: i colpetti (sotto 25) non lo allentano mai.
    // Un pezzo si stacca solo se era già allentato, salvo un colpo enorme proprio lì (uno scoppio, un frontale lanciati)
    for (const p of this.parts) {
      if (p.st === 2 || giu && p.kind === 'bump') continue;
      const d = Math.hypot(p.c.x - lx, p.c.z - lz) - (p.kind === 'door' ? 0.45 : p.kind === 'bump' ? 0.8 : 0.5), reach = R + 0.4;
      if (d > reach) continue;
      const w = d <= 0 ? 1 : (1 - d / reach) ** 1.5, add = Math.max(0, amount - 25) * w; p.hp += add;
      const [loose, off] = p.kind === 'bump' ? [160, this.M.dis ? 330 : 380] : p.kind === 'door' ? [220, 520] : [190, 450];
      if ((p.hp > off && p.st === 1) || add > off * 0.8) { yield* this.detachA(p, dx, dz, amount); yield; }
      else if (p.hp > loose && p.st === 0) { p.st = 1; p.av = (2 + Math.random() * 3) * (p.h.giu && p.h.giu < 0.1 ? 0.2 : 1); if (this.M.dis && p.kind === 'bump') { yield* this.underA(p); yield; } }
    }
    if (lz > L.F - 0.8 && amount > 120) for (const i of [0, 1]) { const k = 1 - Math.abs(lx - (i ? -1 : 1) * L.W * 0.7) / (L.W * 1.3); if (k > 0 && (this.fariU[i] += (amount - 120) * k) > 420) this.fariR[i] = 1; }   // (gt97) un faro per volta, e solo a forza di botte serie: ammaccati funzionano ancora (richiesta dell'utente). Prima un urto leggero li spegneva tutti e due
    if (lz < L.R + 0.8 && amount > 60) this.lampR = true;
  }
  dent(...a) { for (const _ of this.dentA(...a)); }
  *dentA(lx, ly, lz, dx, dz, depth, R, solo) {   // solo: su un pezzo nato dopo (la traversa dietro il paraurti). A tappe: pezzo per pezzo
    const giu = depth < 0; if (giu) { depth = -depth; dx = dz = 0; } const P = new THREE.Vector3(lx, ly, lz), Dg = new THREE.Vector3(dx, 0, dz).normalize(), R2 = R * R, RY = 0.7, hurt = new Map();
    for (const e of solo ? [solo] : this.def) {
      const g = e.m.geometry, rest = e.rest;
      if (e.small) { const dd = Math.hypot(e.c.x - lx, (e.c.y - ly) / RY * R, e.c.z - lz); if (dd < R * 0.8 && depth > 0.06) this.breakLamp(e.m); }
      if (e.sf) { const S = e.sf.center, m = Math.max(R, RY) + e.sf.radius; if ((S.x - P.x) ** 2 + (S.y - P.y) ** 2 + (S.z - P.z) ** 2 > m * m) continue; }   // (gt67) fuori portata: non si guarda vertice per vertice
      const toG = e.toG.elements, PM = g.attributes.pm; let a = g.attributes.position, col = g.attributes.color, graffi = false, lo = 1e9, hi = -1, n = 0;
      const mo = e.grp ? e.mo || (e.mo = new Uint8Array(rest.length / 9)) : null, bl = e.restMio ? null : e.bl;   // mo: triangoli mossi finora. restMio: i vetri rotti hanno altre posizioni di riposo, si guarda tutto
      if (TI.length < rest.length / 3) { TI = new Int32Array(rest.length / 3); TF = new Float64Array(rest.length / 3); }
      if (bl) { const nb = vicini(bl, P.x, P.y, P.z, Math.max(R, RY)); for (let b = 0; b < nb; b++) { const i0 = V32[b] * BL; n = tocca(a.array, i0, Math.min(rest.length, i0 + BL), toG, P.x, P.y, P.z, R / RY, R2, n); } } else n = tocca(a.array, 0, rest.length, toG, P.x, P.y, P.z, R / RY, R2, 0);
      if (!n) continue; a = mio(g, 'position');
      piega(a.array, rest, n, toG, e.toM.elements, P.x, P.y, P.z, R / RY, R2, Dg.x, Dg.z, depth, e.max || MAX, e.mv || null, !!this.M.dis && !giu, giu ? -1 : 0);
      for (let q = 0; q < n; q++) { const i = TI[q], f = TF[q]; if (i < lo) lo = i; if (i > hi) hi = i; if (mo) mo[(i / 9) | 0] = 1;
        // vernice graffiata e vetri incrinati
        if (!col || f <= 0.25) continue; if (!graffi) { graffi = true; col = mio(g, 'color'); } const c = col.array, pm = PM ? g.attributes.pm.array[i / 3] : 1;
        if (pm > 0.5 && pm < 1.5) { const s = 1 - 0.22 * f; c[i] *= s; c[i + 1] *= s; c[i + 2] *= s; }
        else if (isGlass(pm)) { if (f > 0.3) { const j = Math.floor(i / 9) * 9, k0 = paneOf(pm, (rest[j] + rest[j + 3] + rest[j + 6]) / 3 + toG[12], (rest[j + 2] + rest[j + 5] + rest[j + 8]) / 3 + toG[14]); hurt.set(k0, Math.max(hurt.get(k0) || 0, f)); } }
        else if (this.M.dis && pm >= 2 && pm <= 3) { if (f > 0.3) { const s = pm === 2 ? 0.62 : pm < 2.5 ? 0.15 : 0.5; c[i] *= s; c[i + 1] *= s; c[i + 2] *= s; } }   // luci disegnate: la parabola resta una parabola, ma spenta e sporca
        else if (pm >= 2 && pm <= 3 && f > 0.35) { c[i] = c[i + 1] = c[i + 2] = 0.03; const b = mio(g, 'pm'); b.array[i / 3] = 0; manda(b, i / 3, i / 3 + 1); }
      }
      if (graffi) manda(col, lo, hi + 3);
      manda(a, lo, hi + 3); if (!e.grp) this.creases(e, lx, ly, lz, R); else if (this.dopo) this.dopo.add(e); else { yield; this.targa(e); this.liscia(e); }
      yield;
    }
    for (const [k, f] of hurt) if (depth * f > 0.075 || (this.cracked.has(k) && depth * f > 0.03)) { this.smash(k, dx, dz); yield; } else if (depth * f > 0.02) { this.crack(k, [lx, ly, lz]); yield; }   // vetri: un colpo li incrina, uno forte li manda in pezzi
  }
  // normali piatte nei triangoli toccati: la lamiera accartocciata prende la luce a spigoli
  creases(e, lx, ly, lz, R) {
    if (e.m.userData.lente) return;   // il vetro del faro resta liscio: un triangolo piatto da solo specchia il cielo e pare una scheggia bianca (gt70)
    const g = e.m.geometry, toG = e.toG, N = mio(g, 'normal'), p = g.attributes.position.array, n = N.array, L = new THREE.Vector3(lx, ly, lz).applyMatrix4(new THREE.Matrix4().copy(toG).invert()), R2 = (R * 1.05) ** 2;
    const bl = e.restMio ? null : e.bl, nb = bl ? vicini(bl, L.x, L.y, L.z, R * 1.56) : 1; let lo = 1e9, hi = -1;
    if (!g.index) for (let b = 0; b < nb; b++) { const o = bl ? V32[b] * BL : 0; if (piatte(p, n, o, bl ? Math.min(p.length, o + BL) : p.length, L.x, L.y, L.z, R2 * 2.2)) { lo = Math.min(lo, o); hi = Math.max(hi, bl ? Math.min(p.length, o + BL) : p.length); } }
    if (hi >= 0) manda(N, lo, hi);
  }
  // forme disegnate: i segni della targa e gli strati sottili seguono il triangolo del fondo su cui stanno (segni, strati)
  targa(e) {
    const T = e.tg; if (!T.length) return; const p = e.m.geometry.attributes.position.array, r = e.rest; let lo = 1e9, hi = -1;
    for (const [i, t, a, b, d] of T) { if (!e.mo[t / 9] && !e.mo[(i / 9) | 0]) continue; e.mo[(i / 9) | 0] = 1; if (i < lo) lo = i; if (i > hi) hi = i; for (let k = 0; k < 3; k++) p[i + k] = r[i + k] + (p[t + k] - r[t + k]) * a + (p[t + 3 + k] - r[t + 3 + k]) * b + (p[t + 6 + k] - r[t + 6 + k]) * d; }
    if (hi >= 0) manda(e.m.geometry.attributes.position, lo, hi + 3);
  }
  // forme disegnate: la lamiera si piega morbida. La normale di ogni vertice gira quanto girano in media le facce attorno (nello stesso
  // gruppo a riposo, così gli spigoli veri restano spigoli), con un po' della faccia sola per far vedere le grinze
  // (gt67) solo i triangoli mossi e quelli che hanno un vertice in comune con loro, coi vettori di lavoro tenuti da parte per il pezzo
  liscia(e) {
    const g = e.m.geometry, A = mio(g, 'normal'), p = g.attributes.position.array, n = A.array, r = e.rest, G = e.grp.id, N = e.grp.n, nT = p.length / 9, mo = e.mo; let lo = 1e9, hi = -1;
    if (!e.S) { e.S = new Float32Array(N * 3); e.F = new Float32Array(nT * 3); e.gm = new Uint8Array(N); e.tm = new Uint8Array(nT); }
    const S = e.S, F = e.F, gm = e.gm, tm = e.tm;   // tm: triangoli spostati davvero; gm: i loro vertici
    for (let t = 0; t < nT; t++) { if (!mo[t] || tm[t]) continue; const o = t * 9; let m = 0; for (let k = 0; k < 9; k++) { const q = Math.abs(p[o + k] - r[o + k]); if (q > m) m = q; } if (m > 1e-4) { tm[t] = 1; gm[G[t * 3]] = gm[G[t * 3 + 1]] = gm[G[t * 3 + 2]] = 1; } }
    for (let i = 0; i < N; i++) if (gm[i]) S[i * 3] = S[i * 3 + 1] = S[i * 3 + 2] = 0;
    for (let t = 0; t < nT; t++) {
      const a = G[t * 3], b = G[t * 3 + 1], c = G[t * 3 + 2]; if (!gm[a] && !gm[b] && !gm[c]) continue;
      const o = t * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.sqrt(x * x + y * y + z * z) || 1;
      F[t * 3] = x / l; F[t * 3 + 1] = y / l; F[t * 3 + 2] = z / l;
      S[a * 3] += x; S[a * 3 + 1] += y; S[a * 3 + 2] += z; S[b * 3] += x; S[b * 3 + 1] += y; S[b * 3 + 2] += z; S[c * 3] += x; S[c * 3 + 1] += y; S[c * 3 + 2] += z;
    }
    for (let i = 0; i < N; i++) if (gm[i]) { const j = i * 3, l = Math.sqrt(S[j] * S[j] + S[j + 1] * S[j + 1] + S[j + 2] * S[j + 2]) || 1; S[j] /= l; S[j + 1] /= l; S[j + 2] /= l; }
    const R0 = e.grp.r, rn = e.rn, f = 0.22; for (let t = 0; t < nT; t++) if (tm[t]) for (let k = 0; k < 3; k++) {
      const v = t * 9 + k * 3, i = G[t * 3 + k] * 3, x = rn[v] + (S[i] - R0[i]) * 1.15 + F[t * 3] * f, y = rn[v + 1] + (S[i + 1] - R0[i + 1]) * 1.15 + F[t * 3 + 1] * f, z = rn[v + 2] + (S[i + 2] - R0[i + 2]) * 1.15 + F[t * 3 + 2] * f;
      const l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-3) continue; n[v] = x / l; n[v + 1] = y / l; n[v + 2] = z / l; if (v < lo) lo = v; hi = v;
    }
    if (hi >= 0) manda(A, lo, hi + 3);
  }
  breakLamp(m) {
    if (m.userData.lente) { m.material = LENTE_ROTTA; return; }   // il vetro di un faro disegnato si scheggia, dietro si vede ancora la parabola
    const name = m.material && m.material.color ? m.material.color.getHexString() : '';
    if (m.material && (m.material.isMeshBasicMaterial || /fffbe8|f4f8ff|7a0d0d|c77a1c/.test(name))) m.material = BROKEN_LAMP;
  }
  detach(...a) { for (const _ of this.detachA(...a)); }
  *detachA(p, dx, dz, amount) {
    if (p.st === 2) return; p.st = 2;
    (this.off || (this.off = [])).push({ p, dx, dz, k: Math.min(1.6, 0.6 + amount / 300) });
    if (p.kind !== 'door') yield* this.underA(p);   // da una portiera persa si vede l'abitacolo
  }
  // sotto il pezzo che manca (gt47b): una lamiera scura un po' più dentro, con la forma del pezzo a riposo, così dal buco
  // si vede il nero del vano e non la strada attraverso l'auto
  under(p) { for (const _ of this.underA(p)); }
  *underA(p) {
    if (p.under) return; p.under = true;
    const G = this.M.group;
    if (this.M.dis) { if (p.kind === 'bump') yield* this.sottoParaurti(p); return; }   // forme disegnate: sotto cofano e portellone c'è già il vano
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
  // faccia verrebbe un riccio) e, davanti a lei, la traversa di lamiera grigia con le due staffe (gt68: larga quanto il muso, che sui trabiccoli è stretto). Prendono i colpi già presi
  *sottoParaurti(p) {
    const G = this.M.group, L = this.L, av = p.id === 6, z0 = av ? L.F : L.R, s = Math.sign(z0), I = new THREE.Matrix4(), monta = function* (pos, mat, max) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += max; const m = new THREE.Mesh(g, mat); G.add(m); (this.unders || (this.unders = [])).push(m);
      const e = { m, rest: g.attributes.position.array.slice(), toG: I, toM: I, col: null, max, sotto: true }; yield; for (const d of this.dents) { yield* this.dentA(...d, e); yield; } this.def.push(e);
    }.bind(this);
    // (gt68) i vetri dei fari restano sulla scocca: lì attorno il guscio arretra di 3 cm e mezzo invece di 20, se no il faro resta sospeso
    const F = [], w = new THREE.Vector3(), gia = new Set(); let fx0 = 9, fx1 = -9, fy0 = 9, fy1 = -9; for (const c of G.children) { if (!c.userData.lente || !c.geometry.attributes.position) continue; const q = c.geometry.attributes.position, ix = c.geometry.index; c.updateMatrix(); for (let i = 0, n = ix ? ix.count : q.count; i < n; i++) { w.fromBufferAttribute(q, ix ? ix.getX(i) : i).applyMatrix4(c.matrix); if (w.z * s <= 0) continue; const h = Math.round(w.x * 500) * 1e4 + Math.round(w.y * 500); if (gia.has(h)) continue; gia.add(h); F.push(w.x, w.y); fx0 = Math.min(fx0, w.x); fx1 = Math.max(fx1, w.x); fy0 = Math.min(fy0, w.y); fy1 = Math.max(fy1, w.y); } }
    const vicino = (x, y) => { if (x < fx0 - 0.14 || x > fx1 + 0.14 || y < fy0 - 0.14 || y > fy1 + 0.14) return 1; let m = 0.0196; for (let i = 0; i < F.length; i += 2) { const h = (F[i] - x) ** 2 + (F[i + 1] - y) ** 2; if (h < m) m = h; } const t = clamp((Math.sqrt(m) - 0.02) / 0.12, 0, 1); return t * t * (3 - 2 * t); };
    yield; const bordo = new Map(), Q = [], QP = [];   // bordo: per fette di 10 cm di larghezza, quanto sporge il paraurti alla quota della traversa
    for (const e of this.def) { if (e.small || e.m.parent !== p.piv) continue; const pm = e.m.geometry.attributes.pm.array, T = e.toG.elements, r = e.rest; for (let i = 0; i < r.length; i += 3) { if (pm[i / 3] !== 1 || Math.abs(r[i + 1] + T[13] - 0.5) >= 0.16) continue; const b = Math.round(Math.abs(r[i] + T[12]) * 10), z = r[i + 2] + T[14]; if (!(bordo.get(b) * s > z * s)) bordo.set(b, z); } yield; }
    const Z = (x) => { const b = Math.round(Math.abs(x) * 10); for (let k = 0; k < 9; k++) for (const q of [b - k, b + k]) if (bordo.has(q)) return bordo.get(q); return z0; }, mezza = bordo.size ? Math.min(0.6, Math.max(...bordo.keys()) / 10 - 0.08) : 0.6, X = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((q) => q * mezza), pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const zt = (x) => (Z(x) + Z(0)) / 2 - s * (0.085 + 0.12 * x * x), m = autoDi(VEHICLES[this.M.veh].P);
    const yt = Math.min(0.5, ...(m ? X.map((x) => (cieloAuto(m, x, zt(x)) ?? 9) - 0.07) : []));   // a mezzo metro da terra, o più giù se il muso è così basso che sbucherebbe dal cofano
    // Q: la lamiera che resta alla quota della traversa; QP: la pelle del paraurti stesso, che allentato è ancora al suo posto. La traversa sta 2 cm dietro la prima (dove è molto più indietro, parafanghi dietro un muso stretto, non conta: gt68)
    // e 8 dietro la seconda, se no in un urto le passano davanti le punte grigie
    for (const e of this.def) { const suo = e.m.parent === p.piv; if (e.small || !e.grp) continue; const D = suo ? QP : Q, r = e.rest, T = e.toG.elements, pm = e.m.geometry.attributes.pm.array, y0 = yt - 0.05 - T[13], y1 = yt + 0.05 - T[13], zl = Math.abs(z0) - 0.9; for (let i = 0; i < r.length; i += 9) { if ((pm[i / 3] !== 1 && !suo) || (r[i + 2] + T[14]) * s < zl) continue; const a = r[i + 1], b = r[i + 4], d = r[i + 7]; if ((a < y0 && b < y0 && d < y0) || (a > y1 && b > y1 && d > y1)) continue; for (let k = 0; k < 9; k += 3) D.push(r[i + k] + T[12], r[i + k + 1] + T[13], (r[i + k + 2] + T[14]) * s); } }
    yield; const pelle = (Q, x) => { let g = 9; for (let j = -1; j <= 1; j++) { const y = yt + j * 0.045; let m = -9; for (let i = 0; i < Q.length; i += 9) { const ux = Q[i + 3] - Q[i], uy = Q[i + 4] - Q[i + 1], vx = Q[i + 6] - Q[i], vy = Q[i + 7] - Q[i + 1], D = ux * vy - vx * uy; if (Math.abs(D) < 1e-9) continue; const a = ((x - Q[i]) * vy - vx * (y - Q[i + 1])) / D, b = (ux * (y - Q[i + 1]) - (x - Q[i]) * uy) / D; if (a < 0 || b < 0 || a + b > 1) continue; const z = Q[i + 2] + (Q[i + 5] - Q[i + 2]) * a + (Q[i + 8] - Q[i + 2]) * b; if (z > m) m = z; } if (m > -9 && m < g) g = m; } return g; };
    // fin dove può stare in ogni punto. Punto per punto verrebbe una barra a zig-zag: è un arco solo, z = z0 - d0 - d1 (x / mezza)^2, il più avanti che ci sta (gt70)
    const RI = []; for (const x of X) { const a = s * zt(x), b = pelle(Q, x) - 0.02; let c = 9; for (const d of [-0.06, 0, 0.06]) c = Math.min(c, pelle(QP, x + d) - 0.08); RI.push(Math.min(a, c, a - b < 0.25 ? b : 9)); yield; }
    const zm = Math.max(...RI), tt = X.map((x) => (x / mezza) ** 2); let d0 = zm - Math.min(...RI), d1 = 0, meno = d0 * X.length; for (let i = 0; i < X.length; i++) for (let j = 0; j < i; j++) { if (Math.abs(tt[i] - tt[j]) < 1e-6) continue; const v = (RI[j] - RI[i]) / (tt[i] - tt[j]), u = zm - RI[i] - v * tt[i]; let q = v < 0 ? 1e9 : 0; for (let k = 0; k < X.length && q < 1e9; k++) q += u + v * tt[k] < zm - RI[k] - 1e-6 ? 1e9 : u + v * tt[k]; if (q < meno) { meno = q; d0 = u; d1 = v; } }
    const davanti = (x) => zm - d0 - d1 * Math.min(1, (x / mezza) ** 2), sez = (x) => { const z = s * davanti(x); return [[x, yt - 0.05, z], [x, yt + 0.05, z], [x, yt + 0.05, z - s * 0.05], [x, yt - 0.05, z - s * 0.05]]; };   // scatolato alto 10 cm
    // il guscio: tutto il paraurti, anche griglie e fasce nere (dove il muso è quasi solo bocca, dalla sola lamiera si vedeva la strada); dietro la traversa sta almeno 2 cm più in dentro, anche accanto ai fari
    for (const e of this.def.slice()) {
      if (e.small || e.m.parent !== p.piv) continue;
      const pm = e.m.geometry.attributes.pm.array, T = e.toG.elements, r = e.rest, pos = [];
      for (let i = 0; i < r.length; i += 9) { if (i % 2700 === 2691) yield; if (pm[i / 3] > 7) continue; for (let k = i; k < i + 9; k += 3) { const x = r[k] + T[12], y = r[k + 1] + T[13], z = r[k + 2] + T[14], k1 = F.length ? vicino(x, y) : 1, k0 = 1 - k1, gx = x * (0.93 * k1 + k0), gy = (0.42 + (y - 0.42) * 0.88) * k1 + y * k0; let gz = ((z + (z0 - z) * 0.10 - s * 0.20) * k1 + (z - s * 0.035) * k0) * s; gz = Math.min(gz, davanti(gx) - 0.07 + (Math.max(0, Math.abs(gy - yt) - 0.08) + Math.max(0, Math.abs(gx) - mezza - 0.03)) * 2); pos.push(gx, gy, gz * s); } }
      yield; if (pos.length) yield* monta(pos, GUSCIO, 0.24); yield;
    }
    for (let i = 0; i + 1 < X.length; i++) { const A = sez(X[i]), B = sez(X[i + 1]); for (let k = 0; k < 4; k++) quad(A[k], B[k], B[(k + 1) % 4], A[(k + 1) % 4]); } quad(...sez(-mezza)); quad(...sez(mezza));
    for (const x of [-0.7 * mezza, 0.7 * mezza]) { const [a, , , b] = sez(x), z = b[2], z1 = z - s * 0.32, S = (q) => [[x - 0.04, yt - 0.04, q], [x + 0.04, yt - 0.04, q], [x + 0.04, yt + 0.04, q], [x - 0.04, yt + 0.04, q]], A = S(z), B = S(z1); for (let k = 0; k < 4; k++) quad(A[k], B[k], B[(k + 1) % 4], A[(k + 1) % 4]); }
    yield; yield* monta(pos, TELAIO, 0.24);
  }
  // una portiera da aprire a mano (salire, scendere, tirare fuori chi guida): id 2 davanti lato guida (+x), 3 davanti dall'altro
  // lato. null se il veicolo non ne ha (bus, moto) o se è stata strappata. Dal vano si vede l'abitacolo (js/cabin.js)
  door(id) {
    if (!this.L.doors.length || this.dead) return null;
    this.pari(); this.prep(); const p = this.parts.find((q) => q.id === id); if (!p || p.st === 2) return null;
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
    this.pari(); if (this.cracked.has(key) || this.broken.has(key)) return; this.prep(); this.cracked.add(key); const L = this.pane(key); let c = null;
    if (qui) {
      let m = 1e9; for (const { e, tri } of L) { const r = e.rest, T = e.toG.elements; for (const t of tri) { let u = 0, v = 0; const at = (i, k) => r[(t + i) * 3 + k] + T[12 + k], d = () => Math.hypot(...[0, 1, 2].map((k) => at(0, k) * (1 - u - v) + at(1, k) * u + at(2, k) * v - qui[k]));
        for ([u, v] of [[1 / 3, 1 / 3], [0.5, 0], [0, 0.5], [0.5, 0.5], [0.15, 0.15], [0.7, 0.15], [0.15, 0.7]]) { const q = d(); if (q < m) { m = q; c = [0, 1, 2].map((k) => at(0, k) * (1 - u - v) + at(1, k) * u + at(2, k) * v); } } } }
      if (c) (this.dove || (this.dove = {}))[key] = c.map((x) => +x.toFixed(2));
    }
    for (const { e, tri } of L) {
      const g = e.m.geometry, P = mio(g, 'pm'), r = e.rest, T = e.toG.elements; let K = g.attributes.colpo; if (c && !K) { const a = new Float32Array(P.count * 4); g.setAttribute('colpo', K = new THREE.BufferAttribute(a, 4)); }
      for (const i of tri) for (let k = 0; k < 3; k++) { if (P.array[i + k] < 6.5) P.array[i + k] += 0.5; if (c) { const v = i + k; for (let q = 0; q < 3; q++) K.array[v * 4 + q] = r[v * 3 + q] + T[12 + q] - c[q]; K.array[v * 4 + 3] = 2; } }
      const lo = tri[0], hi = tri[tri.length - 1] + 3; manda(P, lo, hi); if (c) manda(K, lo * 4, hi * 4);
    }
  }
  // un vetro in pezzi: lungo la cornice restano schegge, il resto è un buco. (dx, dz): da che parte volano i frammenti
  smash(key, dx = 0, dz = 0) {
    this.pari(); if (this.broken.has(key)) return false; this.prep(); const L = this.pane(key); if (!L.length) return false; this.broken.add(key);
    let seed = key.length * 7 + key.charCodeAt(0); const rnd = () => { seed = (seed * 16807 + 11) % 2147483647; return (seed % 1000) / 1000; };
    for (const { e, tri } of L) {
      const g = e.m.geometry, A0 = mio(g, 'position'), pos = A0.array, r = e.restMio ? e.rest : (e.restMio = true, e.rest = e.rest.slice()), edges = new Map(), kv = (i) => `${Math.round(pos[i] * 500)},${Math.round(pos[i + 1] * 500)},${Math.round(pos[i + 2] * 500)}`;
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
      manda(A0, tri[0] * 3, tri[tri.length - 1] * 3 + 9);
      this.shatter.push({ m: e.m, c: ctr, k: Math.min(1, tri.length / 60), dx, dz });
    }
    return true;
  }
  // un proiettile su un vetro: i finestrini vanno in pezzi, il parabrezza (stratificato) prima si incrina
  shotGlass(key, dx, dz, qui = null) { this.pari(); this.prep(); if (key === 'W' && !this.cracked.has(key)) { this.crack(key, qui); return 'crack'; } return this.smash(key, dx, dz) ? 'smash' : null; }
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
    this.pari(); this.prep(); this.dead = true; this.hp = 0; this.smashAll();
    for (const e of this.def) {
      const m = e.m, mats = Array.isArray(m.material) ? m.material : [m.material];
      if (m.geometry.attributes.color && m.geometry.attributes.pm) { const C = mio(m.geometry, 'color'), P = mio(m.geometry, 'pm'), c = C.array, pm = P.array; for (let i = 0; i < c.length; i++) c[i] = c[i] * 0.12 + 0.035; for (let i = 0; i < pm.length; i++) if (pm[i] >= 2 && pm[i] < 5.5) pm[i] = 0; manda(C); manda(P); }
      else m.material = Array.isArray(m.material) ? mats.map(() => BURNT) : BURNT;
    }
    if (this.M.mat) this.M.mat.userData.u.uPaint.value.setRGB(0.05, 0.045, 0.04);
    for (const w of this.M.wheels || []) w.steer.traverse((o) => { if (o.isMesh) o.material = BURNT; });
    for (const p of this.parts) if (p.st === 1) { p.ang = p.h.max * 0.7; p.piv.rotation[p.h.ax] = p.ang * p.h.s; }
  }
  // per il salvataggio e per rifare gli stessi danni alla ripresa
  state() { this.pari(); return { hp: Math.round(this.hp), d: this.dents, p: this.parts.filter((p) => p.st).map((p) => (p.st === 1 ? [p.id, 1, +(p.ang * p.h.s).toFixed(3)] : [p.id, p.st])), lg: this.fariR[0] + this.fariR[1] * 2, lr: this.lampR ? 1 : 0, g: [...this.broken], c: [...this.cracked], cq: this.dove }; }
  restore(s) {
    if (!s) return; this.pari(); this.hp = s.hp ?? HP.MAX; if (!(s.d && s.d.length) && !(s.g && s.g.length) && !(s.c && s.c.length)) return;
    this.prep(); this.dopo = new Set(); for (const [x, y, z, dx, dz, dep, R] of s.d || []) this.dent(x, y, z, dx, dz, dep, R); { const Q = this.dopo; this.dopo = null; for (const e of Q) { this.targa(e); this.liscia(e); } }   // (gt67) targa e normali una volta sola, alla fine
    this.dents = (s.d || []).slice();
    for (const k of s.c || []) this.crack(k, s.cq && s.cq[k]); for (const k of s.g || []) this.smash(k); this.shatter = [];
    for (const [id, st, ang] of s.p || []) { const p = this.parts.find((q) => q.id === id); if (!p) continue; if (st === 2) { p.st = 2; p.piv.visible = false; if (p.kind !== 'door') this.under(p); } else { p.st = 1; p.ang = clamp(Math.abs(ang ?? p.h.giu ?? 0.12), 0, p.h.max); if (ang && p.kind === 'bump') p.h.s = Math.sign(ang); p.piv.rotation[p.h.ax] = p.ang * p.h.s; if (this.M.dis && p.kind === 'bump') this.under(p); } }   // allentato, aperto quanto lo era e, il paraurti, giù dallo stesso lato: un'auto ferma non lo muove più da sola (gt70; i salvataggi di prima non hanno l'angolo)
    this.fariR = [s.lg & 1, s.lg >> 1 & 1]; this.fariU = this.fariR.map((q) => q * 420); this.lampR = !!s.lr;
  }
  // quanto spinge ancora il motore
  power() { return this.hp > HP.FIRE ? this.v.volo && this.hp < HP.GREY ? (this.hp < HP.DARK ? 0.66 : 0.84) : 1 : 0.38; }   // il motore va come nuovo fino all'ultimo: solo quando prende fuoco crolla (i velivoli calano a gradi, gt59)
  // punto del motore nel mondo (per fumo e fiamme)
  engineAt(out) { const e = this.L.eng; return out.set(e[0], e[1], e[2]).applyMatrix4(this.M.group.matrixWorld); }
  dispose() {
    this.pari(); for (const e of this.def || []) viaGeo(e.m.geometry);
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
  drop(e) { this.scene.remove(e.o); e.o.traverse((m) => { if (m.isMesh && m.geometry) viaGeo(m.geometry); }); }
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
