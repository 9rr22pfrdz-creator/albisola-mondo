// Portici veri e torri.
// Il costruttore del mondo (tools/build_world.py) divide i palazzi con un portico in un corpo pieno e in un corpo sospeso
// (b.pz = [stile, quota del piede, classe di ogni lato, piani d'altezza, profondità]). Qui il corpo sospeso riceve quello
// che lo regge e lo chiude da sotto: pilastri e archi lungo i lati aperti, volte a crociera o travi, il soffitto, il
// pavimento a disegni posato sul terreno, gli urti dei pilastri. Stili: 0 monumentale (archi a tutto sesto su pilastri
// grossi, volte, due piani d'altezza), 1 archi ribassati, 2 pilastri e travi, 3 passaggio pedonale sotto un palazzo.
// Le torri (b.k === 'torre') ricevono la scarpa, il coronamento sporgente su beccatelli e i merli.
import * as THREE from 'three';
import { solidaA } from './solida.js?v=gt100';
import { glowPortico } from './daynight.js?v=gt100';

const s2l = (x) => Math.pow(x, 2.2);
function lin(c) { if (typeof c === 'string') c = parseInt(c.replace('#', ''), 16); return [s2l(((c >> 16) & 255) / 255), s2l(((c >> 8) & 255) / 255), s2l((c & 255) / 255)]; }
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
function hsh(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }

const STYLE = [
  { w: .95, d: .85, top: .55, arch: 2, minOpen: 2.2 },   // monumentale
  { w: .62, d: .55, top: .32, arch: 1, minOpen: 1.9 },   // archi ribassati
  { w: .5, d: .5, top: .42, arch: 0, minOpen: 1.9 },     // pilastri e travi
  { w: .28, d: .4, top: .3, arch: 1, minOpen: 1.2 },     // passaggio pedonale
];
const STONE = lin('#8d877c'), LIGHT = lin('#e6dfcd'), PLASTER = lin('#efe8d6'), DARK = lin('#3a3531');
// Le superfici viste da sotto ricevono solo la luce riflessa dal suolo, bruna e debole: volte e soffitti si schiariscono
// e si riportano verso il colore dell'intonaco (w = quanto la faccia guarda in basso).
const UF = [1.95, 2.2, 2.85];
const und = (a, k = 1, w = 1) => [a[0] * k * (1 + (UF[0] - 1) * w), a[1] * k * (1 + (UF[1] - 1) * w), a[2] * k * (1 + (UF[2] - 1) * w)];

// ---------------------------------------------------------------- pavimenti
// Disegni a ripetizione, come le cementine e le graniglie dei portici liguri; 5 = lastre di pietra.
const FLOOR_SIZE = [1.2, 1.0, 1.3, 1.6, 2.0, 1.8, 1.2];   // 6 = mattonelle di cotto (gt62)
function floorCanvas(kind) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  let seed = 977 + kind * 131; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const speck = (n, a) => { for (let i = 0; i < n; i++) { const v = rnd(); g.fillStyle = v > .5 ? `rgba(255,255,255,${a * rnd()})` : `rgba(0,0,0,${a * rnd()})`; g.fillRect(rnd() * N, rnd() * N, 1 + rnd() * 2, 1 + rnd() * 2); } };
  const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
  if (kind === 0) {          // scacchi in diagonale con tozzetti rossi
    g.fillStyle = '#d9d2bf'; g.fillRect(0, 0, N, N); const q = N / 4;
    for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { if ((i + j) & 1) continue; const x = i * q + q / 2, y = j * q + q / 2; poly([[x, y - q], [x + q, y], [x, y + q], [x - q, y]], '#7f8690'); }
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const x = i * q, y = j * q + ((i & 1) ? 0 : 0), r = 9; if (((i + j) & 1) === 0) continue; poly([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], '#8c3b2c'); }
  } else if (kind === 1) {   // ottagoni chiari e tozzetti scuri
    g.fillStyle = '#5b2d26'; g.fillRect(0, 0, N, N); const q = N / 4, k = q * .29;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * q, y = j * q; poly([[x + k, y + 1], [x + q - k, y + 1], [x + q - 1, y + k], [x + q - 1, y + q - k], [x + q - k, y + q - 1], [x + k, y + q - 1], [x + 1, y + q - k], [x + 1, y + k]], (i + j) & 1 ? '#e2d9c2' : '#d6cbb0'); }
  } else if (kind === 2) {   // cubi in prospettiva, tre toni
    g.fillStyle = '#cfc7b3'; g.fillRect(0, 0, N, N); const w = N / 4, h = N / 2, hx = w / 2, hy = h / 4;
    for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) {
      const x = i * w + ((j & 1) ? hx : 0), y = j * (h * .75) * (2 / 3) * 1.0;
      poly([[x, y], [x + hx, y - hy], [x + w, y], [x + hx, y + hy]], '#e6dfcc');
      poly([[x, y], [x + hx, y + hy], [x + hx, y + hy * 3], [x, y + hy * 2]], '#8a8d8c');
      poly([[x + w, y], [x + hx, y + hy], [x + hx, y + hy * 3], [x + w, y + hy * 2]], '#4c4a4a');
    }
  } else if (kind === 3) {   // stelle a otto punte su fondo ocra
    g.fillStyle = '#c9a66b'; g.fillRect(0, 0, N, N); const q = N / 2;
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) {
      const x = i * q, y = j * q, pts = []; for (let a = 0; a < 16; a++) { const r = a & 1 ? q * .2 : q * .46, t = a * Math.PI / 8; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); }
      poly(pts, '#ece4cf'); const p2 = []; for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4 + Math.PI / 8; p2.push([x + Math.cos(t) * q * .17, y + Math.sin(t) * q * .17]); } poly(p2, '#6f4a3a');
    }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * q + q / 2, y = j * q + q / 2, r = q * .2; poly([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], '#7d8a8c'); }
  } else if (kind === 4) {   // graniglia a riquadri con cornice scura
    g.fillStyle = '#cdbfa6'; g.fillRect(0, 0, N, N); const q = N / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) & 1 ? '#d8ccb6' : '#bfb098'; g.fillRect(i * q + 7, j * q + 7, q - 14, q - 14); }
    g.fillStyle = '#5e4a3f'; for (let i = 0; i <= 2; i++) { g.fillRect(i * q - 3, 0, 6, N); g.fillRect(0, i * q - 3, N, 6); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = ['#7a2f25', '#2f2f2f', '#f1ebdd', '#8b8f92'][Math.floor(rnd() * 4)]; g.globalAlpha = .55; g.fillRect(rnd() * N, rnd() * N, 2 + rnd() * 2, 2 + rnd() * 2); } g.globalAlpha = 1;
  } else if (kind === 6) {   // mattonelle di cotto 15 × 30, a correre
    g.fillStyle = '#7c4b3b'; g.fillRect(0, 0, N, N); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const v = Math.floor(rnd() * 26) - 13; g.fillStyle = `rgb(${158 + v},${84 + v * .7},${62 + v * .6})`; g.fillRect(i * N / 4 + ((j & 1) ? N / 8 : 0) + 1, j * N / 8 + 1, N / 4 - 2, N / 8 - 2); }
  } else {                    // lastre di pietra grigia, a correre
    g.fillStyle = '#a9a69d'; g.fillRect(0, 0, N, N); const hgt = N / 4;
    for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * N / 2 + ((j & 1) ? N / 4 : 0), v = Math.floor(rnd() * 22) - 11; g.fillStyle = `rgb(${169 + v},${166 + v},${157 + v})`; g.fillRect(x + 1.5, j * hgt + 1.5, N / 2 - 3, hgt - 3); }
  }
  if (kind < 4) { g.strokeStyle = 'rgba(40,30,25,.13)'; g.lineWidth = 1; for (let i = 0; i < N; i += 4) { g.beginPath(); g.moveTo(i + .5, 0); g.lineTo(i + .5, N); g.stroke(); g.beginPath(); g.moveTo(0, i + .5); g.lineTo(N, i + .5); g.stroke(); } }   // tessere
  speck(2600, .16);
  return c;
}
export function porticoMaterials(M) {
  if (M.porWall) return;
  M.porWall = glowPortico(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.55);   // sotto i portici di sera c'è luce
  M.porFloor = [];
  for (let k = 0; k < FLOOR_SIZE.length; k++) {
    const t = new THREE.CanvasTexture(floorCanvas(k)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    M.porFloor.push(glowPortico(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 }), 0.48, FLOOR_SIZE[k]));
  }
}

// ---------------------------------------------------------------- geometria
function clipHalf(poly, ax, az, bx, bz) {   // tiene la parte a sinistra di a->b (Sutherland–Hodgman)
  const out = [], n = poly.length; if (!n) return out;
  const side = (p) => (bx - ax) * (p[1] - az) - (bz - az) * (p[0] - ax);
  let p = poly[n - 1], sp = side(p);
  for (let i = 0; i < n; i++) {
    const q = poly[i], sq = side(q);
    if (sq >= 0) { if (sp < 0) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } out.push(q); }
    else if (sp >= 0) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    p = q; sp = sq;
  }
  return out;
}
function inRing(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
// distanza dal punto, lungo la direzione, al primo lato dell'anello
function rayDepth(px, pz, dx, dz, pts) {
  let best = 1e9;
  for (let i = 0, n = pts.length; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - px) * ez - (a[1] - pz) * ex) / den, u = ((a[0] - px) * dz - (a[1] - pz) * dx) / den;
    if (t > 0.12 && u >= -0.001 && u <= 1.001 && t < best) best = t;
  }
  return best;
}

export class PorticoBuilder {
  // lu: quanta luce del portico prende la faccia che si scrive
  // ground(x, z) = quota del terreno; grid = { x0, z0, gs } della griglia del terreno (per posare i pavimenti)
  constructor(ground, grid) { this.ground = ground; this.grid = grid; this.P = []; this.N = []; this.C = []; this.L = []; this.lu = 1; this.forte = 1; this.F = new Map(); this.coll = []; }
  tri(a, b, c, n, ca, cb = ca, cc = ca) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * n[0] + gy * n[1] + gz * n[2] < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; }
    this.P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.N.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    this.C.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]); const l = this.lu * this.forte; this.L.push(l, l, l);
  }
  quad(a, b, c, d, n, col, colTop) { this.tri(a, b, c, n, col, col, colTop || col); this.tri(a, c, d, n, col, colTop || col, colTop || col); }
  // scatola in un riferimento locale: F(s, t, y) -> punto; s0..s1 lungo, t0..t1 in profondità, y0..y1; faces = quali facce
  box(F, U, T, s0, s1, t0, t1, y0, y1, col, faces = 'fblrud', shade = true) {
    const k = shade ? [1, .84, .93, .93, .8, 1] : [1, 1, 1, 1, 1, 1], up = [0, 1, 0], dn = [0, -1, 0], nT = [-T[0], 0, -T[2]], nU = [-U[0], 0, -U[2]];
    this.lu = .12; if (faces.includes('f')) this.quad(F(s0, t0, y0), F(s1, t0, y0), F(s1, t0, y1), F(s0, t0, y1), nT, mul(col, k[0]));
    this.lu = 1; if (faces.includes('b')) this.quad(F(s0, t1, y0), F(s1, t1, y0), F(s1, t1, y1), F(s0, t1, y1), T, mul(col, k[1]));
    this.lu = .75; if (faces.includes('l')) this.quad(F(s0, t0, y0), F(s0, t1, y0), F(s0, t1, y1), F(s0, t0, y1), nU, mul(col, k[2]));
    this.lu = .75; if (faces.includes('r')) this.quad(F(s1, t0, y0), F(s1, t1, y0), F(s1, t1, y1), F(s1, t0, y1), U, mul(col, k[3]));
    this.lu = 1; if (faces.includes('d')) this.quad(F(s0, t0, y0), F(s1, t0, y0), F(s1, t1, y0), F(s0, t1, y0), dn, mul(col, k[4]));
    this.lu = .3; if (faces.includes('u')) this.quad(F(s0, t0, y1), F(s1, t0, y1), F(s1, t1, y1), F(s0, t1, y1), up, mul(col, k[5])); this.lu = 1;
  }

  vaVicino(va, r, x, z) {   // distanza dal varco più vicino
    const n = r.length / 2; let m = 1e9;
    for (const [q, s] of va) { const ax = r[q * 2], az = r[q * 2 + 1], j = (q + 1) % n, L = Math.hypot(r[j * 2] - ax, r[j * 2 + 1] - az) || 1; m = Math.min(m, Math.hypot(x - ax - (r[j * 2] - ax) * s / L, z - az - (r[j * 2 + 1] - az) * s / L)); }
    return m;
  }
  // un lato corto è libero se un varco del lato accanto cade a meno di 70 cm (bocca con lo spigolo in mezzo)
  nearVa(va, r, xa, za, xb, zb) {
    const n = r.length / 2;
    return va.some(([q, s]) => { const ax = r[q * 2], az = r[q * 2 + 1], j = (q + 1) % n, L = Math.hypot(r[j * 2] - ax, r[j * 2 + 1] - az) || 1, x = ax + (r[j * 2] - ax) * s / L, z = az + (r[j * 2 + 1] - az) * s / L;
      const dx = xb - xa, dz = zb - za, t = Math.max(0, Math.min(1, ((x - xa) * dx + (z - za) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - xa - dx * t, z - za - dz * t) < 0.7; });
  }
  // ------------------------------------------------------------ un corpo sospeso sopra un portico
  *add(b) {   // (gt74) a tappe, poche campate per volta
    const r = b.r, n = r.length / 2, [sty, g0, ecl, , depth, va = []] = b.pz, S = STYLE[sty] || STYLE[1], yTop = b.y0, ground = this.ground;
    const pts = []; for (let q = 0; q < n; q++) pts.push([r[q * 2], r[q * 2 + 1]]);
    let area = 0; for (let q = 0; q < n; q++) { const a = pts[q], c = pts[(q + 1) % n]; area += a[0] * c[1] - c[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1, key = String(b.pp || b.id);
    const wallC = lin(b.g ?? b.c), mason = sty === 0 ? mix(wallC, LIGHT, .35) : wallC, plaster = mix(wallC, PLASTER, sty === 2 ? .45 : .7);
    // b.po (dai luoghi veri, js/luoghi_centro.js): { p: pietra dei pilastri a bugne, a: conci degli archi, f: fascia dipinta sul bordo delle volte, v: volte, pav }
    const po = b.po, pil = po ? lin(po.p) : mason, con = po ? lin(po.a) : mason, fas = po ? lin(po.f) : null, vol = po ? lin(po.v) : plaster;
    const pd = Math.min(S.d, Math.max(.25, depth * .28));
    const edges = [];
    for (let q = 0; q < n; q++) {
      const [xa, za] = pts[q], [xb, zb] = pts[(q + 1) % n], dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz); if (L < .05) continue;
      const ux = dx / L, uz = dz / L, ox = sgn > 0 ? uz : -uz, oz = sgn > 0 ? -ux : ux;
      let cls = ecl[q] ?? 1;
      if (cls === 3 && !(ox + oz * 1e-3 > 0)) cls = 4;            // giunzione col portico accanto: l'arco lo fa uno solo dei due
      const vs = va.filter((o) => o[0] === q).map((o) => [o[1], o[2] || .75]);   // varchi: dove ci passa una via (metri lungo il lato)
      if (sty === 3) {   // vicolo coperto diviso per il lungo tra due palazzi: niente fila di pilastri in mezzo, e la bocca è una sola
        if (cls === 3 && (L >= 4 || !vs.length)) cls = 4;
        else if (cls === 1 && L < 4 && (ecl[(q + 1) % n] === 3 || ecl[(q + n - 1) % n] === 3)) cls = 5;
      }
      if ((cls === 1 || cls === 3) && L < S.w + 1.0) cls = vs.length || this.nearVa(va, r, xa, za, xb, zb) ? 5 : 0;     // troppo corto per un'apertura: muro, o vano libero se ci passa la via
      // la via passa accosto allo spigolo della bocca: il pilastro d'angolo la chiuderebbe, la bocca resta libera da filo a filo
      else if ((cls === 1 || cls === 3) && L < 9 && (this.vaVicino(va, r, xa + ux * S.w / 2, za + uz * S.w / 2) < S.w / 2 + .5 || this.vaVicino(va, r, xb - ux * S.w / 2, zb - uz * S.w / 2) < S.w / 2 + .5)) cls = 5;
      edges.push({ q, xa, za, xb, zb, L, ux, uz, ox, oz, cls, vs });
    }
    const cells = [];   // campate di volta già posate (per non sovrapporle agli angoli)
    // bocca libera da filo a filo (nessun pilastro): lì la volta non avrebbe dove posarsi, resta il soffitto piano (gt60)
    const boccaLibera = (p) => edges.some((o) => { if (o.cls !== 5) return false; const s = Math.max(0, Math.min(o.L, (p[0] - o.xa) * o.ux + (p[2] - o.za) * o.uz)); return Math.hypot(o.xa + o.ux * s - p[0], o.za + o.uz * s - p[2]) < .6; });
    const open = edges.filter(e => e.cls === 1 || e.cls === 3).sort((a, c) => c.L - a.L);
    for (const e of edges) if (e.cls === 0) this.coll.push({ seg: [e.xa, e.za, e.xb, e.zb], y: Math.min(ground(e.xa, e.za), ground(e.xb, e.zb)) });
    for (const e of open) {
      yield;
      const { xa, za, L, ux, uz, ox, oz } = e, U = [ux, 0, uz], T = [-ox, 0, -oz];
      const F = (s, t, y) => [xa + ux * s - ox * t, y, za + uz * s - oz * t];
      const gAt = (s, t) => ground(xa + ux * s - ox * t, za + uz * s - oz * t);
      let nb = Math.max(1, Math.min(Math.round(L / 3.3), Math.floor((L - S.w) / (S.minOpen + S.w)))); if (b.nc && L > 20) nb = b.nc;   // campate contate sul posto
      // nessun pilastro in mezzo a una via che passa sotto: si prova con una campata in meno, poi il pilastro si salta
      const near = (c) => e.vs.some(([s, l]) => Math.abs(s - c) < S.w / 2 + l), row = (m) => { const p = (L - S.w) / m, a = []; for (let k = 0; k <= m; k++) a.push(S.w / 2 + k * p); return a; };
      if (e.vs.length) for (const m of [nb, nb - 1, nb + 1, nb - 2]) if (m >= 1 && (L - S.w) / m > S.w + 1.2 && !row(m).slice(1, -1).some(near)) { nb = m; break; }
      let cen = row(nb); if (e.vs.length) { cen = cen.filter((c, k) => k === 0 || k === nb || !near(c)); nb = cen.length - 1; }
      let gmax = -1e9; for (let k = 0; k <= nb; k++) gmax = Math.max(gmax, gAt(cen[k], pd / 2));
      // pilastri
      const vano = (k) => { const ow = cen[k + 1] - cen[k] - S.w, cr = yTop - S.top; return ow < .3 ? 1e9 : S.arch === 0 ? cr : cr - (S.arch === 2 ? Math.max(.3, Math.min(ow / 2, cr - (gmax + 2.1))) : Math.max(.25, Math.min(ow / 2, ow * .3, cr - (gmax + 2.0)))); };   // dove comincia l'arco (o la trave)
      for (let k = 0; k <= nb; k++) {
        if (k % 8 === 7) yield; const c = cen[k], s0 = c - S.w / 2, s1 = c + S.w / 2, [cx, , cz] = F(c, pd / 2, 0);
        if (this.coll.some((o) => o.pil && Math.hypot(o.c[0] - cx, o.c[1] - cz) > .02 && Math.hypot(o.c[0] - cx, o.c[1] - cz) < S.w + .75)) continue;   // due portici che si toccano: un pilastro solo nell'angolo, non un gruppo (gt60)
        const yg = Math.min(gAt(s0, 0), gAt(s1, 0), gAt(s0, pd), gAt(s1, pd)) - .25;
        const ys = Math.min(k ? vano(k - 1) : 1e9, k < nb ? vano(k) : 1e9), due = ys < yTop - .05 && ys > yg + .5; this.box(F, U, T, s0, s1, 0, pd, yg, due ? ys : yTop, con, 'fblr'); if (due) this.box(F, U, T, s0, s1, 0, pd, ys, yTop, con, 'fb' + (k ? '' : 'l') + (k < nb ? '' : 'r'), false);   // (gt95) in due pezzi: da lì in su il muro continua dritto e lo spigolo non c'è
        if (po) for (let y = yg + .9, h = (yTop - S.top - 1.75 - yg - .9) / 4, i = 0; i < 4 && h > .4; i++) { if (!i) this.box(F, U, T, s0 - .02, s1 + .02, -.02, pd + .02, yg, y + h * 4, mul(pil, .7), 'fblr'); this.box(F, U, T, s0 - .045, s1 + .045, -.045, pd + .045, y + i * h + .05, y + (i + 1) * h - .05, mul(pil, i % 2 ? 1.06 : .96), 'fblrud'); }   // bugne
        if (b.zoc) this.box(F, U, T, s0 - .03, s1 + .03, -.03, pd + .03, yg, yg + 1.45, lin(b.zoc), 'fblru');   // piede di pietra del pilastro (luoghi dal vero, gt62)
        if (sty <= 1) this.box(F, U, T, s0 - .05, s1 + .05, -.05, pd + .05, yg, yg + .25 + (sty === 0 ? .6 : .45), STONE, 'fblru');
        this.coll.push({ c: [cx, cz, Math.max(S.w, pd) * .5], pil: 1 });
      }
      // aperture: arco o trave
      const crown = yTop - S.top;
      for (let k = 0; k < nb; k++) {
        if (k % 8 === 0) yield; const s0 = cen[k] + S.w / 2, s1 = cen[k + 1] - S.w / 2, ow = s1 - s0; if (ow < .3) continue;
        if (S.arch === 0) { this.box(F, U, T, s0, s1, 0, pd, crown, yTop, mason, 'fb'); this.box(F, U, T, s0, s1, 0, pd, crown, yTop, und(mason), 'd'); continue; }
        const ySpr = vano(k), rise = crown - ySpr, m = S.arch === 2 ? 12 : 8, nOut = [ox, 0, oz], nIn = [-ox, 0, -oz];
        const hw = ow / 2, Rc = (hw * hw + rise * rise) / (2 * rise);   // raggio dell'arco di cerchio che passa per le imposte e la chiave
        let ps = s0, py = ySpr;
        for (let i = 1; i <= m; i++) {
          const a = i / m, s = s0 + ow * a, xx = (2 * a - 1) * hw, y = ySpr + Math.max(0, Math.sqrt(Math.max(0, Rc * Rc - xx * xx)) - (Rc - rise));
          this.lu = .12; this.quad(F(ps, 0, py), F(s, 0, y), F(s, 0, yTop), F(ps, 0, yTop), nOut, con); this.lu = 1;
          this.quad(F(ps, pd, py), F(s, pd, y), F(s, pd, yTop), F(ps, pd, yTop), nIn, mul(con, .84));
          const ds = s - ps, dy = y - py, ln = Math.hypot(ds, dy) || 1, nn = [ux * dy / ln, -ds / ln, uz * dy / ln];
          this.quad(F(ps, 0, py), F(s, 0, y), F(s, pd, y), F(ps, pd, py), nn, und(con, .78, Math.min(1, -nn[1] * 1.2)));
          ps = s; py = y;
        }
        if (sty === 0) for (const c of [cen[k], cen[k + 1]]) this.box(F, U, T, c - S.w / 2 - .06, c + S.w / 2 + .06, -.06, pd + .06, ySpr - .2, ySpr, LIGHT, 'fblrud');   // imposta dell'arco
      }
      if (sty <= 1) this.box(F, U, T, 0, L, -.1, 0, yTop - .2, yTop + .07, LIGHT, 'fdu' + 'lr');   // marcapiano
      if (L < 3.5 || sty === 3) continue;
      // soffitto: volte a crociera (stile 0) o travi sui pilastri (1, 2)
      const depthAt = (s) => { const [px, , pz] = F(s, 0.05, 0); return rayDepth(px, pz, -ox, -oz, pts); };
      if (sty === 0) {
        for (let k = 0; k < nb; k++) {
          if (k % 4 === 0) yield; const a = k === 0 ? 0 : cen[k], c = k === nb - 1 ? L : cen[k + 1], D = Math.min(depthAt(a + .15), depthAt((a + c) / 2), depthAt(c - .15)) + .05;
          if (!(D < 9.5) || D - pd < 1.3) continue;
          const probe = [[.5, .5], [.2, .2], [.8, .2], [.2, .8], [.8, .8]].map(([u, v]) => F(a + (c - a) * u, pd + (D - pd) * v, 0));
          if (!inRing(probe[0][0], probe[0][2], pts)) continue;
          if (probe.some(p => cells.some(cl => { const s = (p[0] - cl.xa) * cl.ux + (p[2] - cl.za) * cl.uz, t = (p[0] - cl.xa) * cl.tx + (p[2] - cl.za) * cl.tz; return s > cl.s0 && s < cl.s1 && t > cl.t0 && t < cl.t1; }))) continue;
          if ([[a, 0], [c, 0], [a, pd], [c, pd], [a, D], [c, D]].some(([s, t]) => boccaLibera(F(s, t, 0)))) continue;
          cells.push({ xa, za, ux, uz, tx: -ox, tz: -oz, s0: a, s1: c, t0: pd, t1: D });
          this.vault(F, U, T, a, c, pd, D, yTop - .1, Math.min(1.5, (c - a) / 2), vol, k === nb - 1, S.w * .5, fas, po ? con : vol);
          if (k % 2 === 0 && D - pd > 2.2) this.lamp(F, U, T, (a + c) / 2, (pd + D) / 2, yTop - .1);
        }
      } else {
        const bw = sty === 2 ? .3 : .26, bh = sty === 2 ? .3 : .22;
        for (let k = 0; k <= nb; k++) {
          const c = Math.max(bw / 2, Math.min(L - bw / 2, cen[k])), D = depthAt(c);
          if (!(D < 9.5) || D - pd < 1.0) continue;
          this.box(F, U, T, c - bw / 2, c + bw / 2, pd, D, yTop - bh, yTop, mul(plaster, .92), 'lr'); this.box(F, U, T, c - bw / 2, c + bw / 2, pd, D, yTop - bh, yTop, und(plaster), 'd');
        }
      }
    }
    // soffitto piano (dove non c'è la volta) e pavimento
    const ctr = pts.map(p => new THREE.Vector2(p[0], p[1])), sof = und(plaster, .86), dn = [0, -1, 0];
    for (const [a, bq, c] of THREE.ShapeUtils.triangulateShape(ctr, [])) this.tri([ctr[a].x, yTop - .02, ctr[a].y], [ctr[bq].x, yTop - .02, ctr[bq].y], [ctr[c].x, yTop - .02, ctr[c].y], dn, sof);
    const fe = open[0] || edges.slice().sort((a, c) => c.L - a.L)[0];
    const pat = b.pav !== undefined ? b.pav : po && po.pav !== undefined ? po.pav : sty === 0 ? [0, 1, 2, 3, 4][Math.floor(hsh(key + 'pav') * 5)] : sty === 1 ? [1, 4, 5, 0][Math.floor(hsh(key + 'pav') * 4)] : sty === 2 ? [5, 4][Math.floor(hsh(key + 'pav') * 2)] : 5;
    if (fe) this.floor(pts, fe, pat);
  }

  // volta a crociera su una campata: s in a..c lungo la facciata, t in t0..t1 in profondità; crown = quota in chiave
  vault(F, U, T, a, c, t0, t1, crown, rise, col, last, rw, fas, con = col) {
    const m = 8, ySpr = crown - rise, E = (x) => Math.sqrt(Math.max(0, 1 - (2 * x - 1) ** 2)), dE = (x) => -2 * (2 * x - 1) / Math.max(.14, E(x));
    const P = (u, v) => F(a + (c - a) * u, t0 + (t1 - t0) * v, ySpr + rise * Math.max(E(u), E(v)));
    const nrm = (u, v, alongU) => {
      const f = alongU ? rise * dE(u) / (c - a) : rise * dE(v) / (t1 - t0), D = alongU ? U : T, l = Math.hypot(f, 1);
      return [D[0] * f / l, -1 / l, D[2] * f / l];
    };
    const shade = (u, v) => und(col, .74 + .26 * Math.max(E(u), E(v)));
    const put = (p, q, r3, uv) => {
      const cu = (uv[0][0] + uv[1][0] + uv[2][0]) / 3, cv = (uv[0][1] + uv[1][1] + uv[2][1]) / 3, alongU = E(cu) >= E(cv);
      const orlo = fas && Math.min(cu, 1 - cu, cv, 1 - cv) < 1 / m;
      const n = uv.map(([u, v]) => nrm(u, v, alongU)), cc = uv.map(([u, v]) => (orlo ? und(fas, .8) : shade(u, v)));
      // facce rivolte in basso
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r3[0] - p[0], vy = r3[1] - p[1], vz = r3[2] - p[2];
      const flip = (uz * vx - ux * vz) > 0;
      const A = [p, q, r3], I = flip ? [0, 2, 1] : [0, 1, 2];
      for (const i of I) { this.P.push(A[i][0], A[i][1], A[i][2]); this.N.push(n[i][0], n[i][1], n[i][2]); this.L.push(this.lu * this.forte); this.C.push(cc[i][0], cc[i][1], cc[i][2]); }
    };
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
      const u0 = i / m, u1 = (i + 1) / m, v0 = j / m, v1 = (j + 1) / m;
      // la diagonale segue lo spigolo della crociera
      if ((i < m / 2) === (j < m / 2)) { put(P(u0, v0), P(u1, v0), P(u1, v1), [[u0, v0], [u1, v0], [u1, v1]]); put(P(u0, v0), P(u1, v1), P(u0, v1), [[u0, v0], [u1, v1], [u0, v1]]); }
      else { put(P(u0, v0), P(u1, v0), P(u0, v1), [[u0, v0], [u1, v0], [u0, v1]]); put(P(u1, v0), P(u1, v1), P(u0, v1), [[u1, v0], [u1, v1], [u0, v1]]); }
    }
    // archi trasversali tra pilastro e muro di fondo
    const rib = (s0, s1) => {
      const rc = mul(con, .9), dn = [0, -1, 0], ru = und(rc);
      let pv = 0, py = ySpr - .09;
      for (let j = 1; j <= m; j++) {
        const v = j / m, y = ySpr + rise * E(v) - .09, ta = t0 + (t1 - t0) * pv, tb = t0 + (t1 - t0) * v;
        this.quad(F(s0, ta, py), F(s1, ta, py), F(s1, tb, y), F(s0, tb, y), dn, mul(ru, .8 + .2 * E((pv + v) / 2)));
        this.quad(F(s0, ta, py), F(s0, tb, y), F(s0, tb, y + .1), F(s0, ta, py + .1), [-U[0], 0, -U[2]], rc);
        this.quad(F(s1, ta, py), F(s1, tb, y), F(s1, tb, y + .1), F(s1, ta, py + .1), U, rc);
        pv = v; py = y;
      }
    };
    rib(Math.max(a - rw / 2, a === 0 ? 0 : -1e9), a + rw / 2);
    if (last) rib(c - rw / 2, c);
  }
  // lanterna appesa in chiave di volta
  lamp(F, U, T, s, t, y) {
    this.box(F, U, T, s - .015, s + .015, t - .015, t + .015, y - .75, y, DARK, 'fblr', false);
    this.forte = 6; this.box(F, U, T, s - .13, s + .13, t - .13, t + .13, y - 1.12, y - .75, lin('#f3e6b4'), 'fblrd', false); this.forte = 1;
    this.box(F, U, T, s - .16, s + .16, t - .16, t + .16, y - .77, y - .72, DARK, 'fblrud', false);
  }

  // pavimento: il poligono del portico ritagliato sui triangoli del terreno, così sta ovunque a 4 cm dal suolo
  floor(pts, fe, pat) {
    const { x0, z0, gs } = this.grid, ground = this.ground, T = FLOOR_SIZE[pat];
    let minx = 1e9, minz = 1e9, maxx = -1e9, maxz = -1e9; for (const p of pts) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); minz = Math.min(minz, p[1]); maxz = Math.max(maxz, p[1]); }
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; ar += a[0] * c[1] - c[0] * a[1]; }
    const sub = ar > 0 ? pts : pts.slice().reverse();   // antiorario in (x, z)
    let o = this.F.get(pat); if (!o) this.F.set(pat, o = { P: [], U: [] });
    const emit = (p) => { o.P.push(p[0], ground(p[0], p[1]) + .04, p[1]); const dx = p[0] - fe.xa, dz = p[1] - fe.za; o.U.push((dx * fe.ux + dz * fe.uz) / T, -(dx * fe.ox + dz * fe.oz) / T); };
    for (let j = Math.floor((minz - z0) / gs); j <= Math.floor((maxz - z0) / gs); j++) for (let i = Math.floor((minx - x0) / gs); i <= Math.floor((maxx - x0) / gs); i++) {
      const x = x0 + i * gs, z = z0 + j * gs;
      for (const tr of [[[x, z], [x + gs, z], [x, z + gs]], [[x + gs, z + gs], [x, z + gs], [x + gs, z]]]) {
        // triangolo del terreno: l'orientamento si prende dal segno dell'area, così "dentro" è sempre a sinistra dei lati
        const s = (tr[1][0] - tr[0][0]) * (tr[2][1] - tr[0][1]) - (tr[1][1] - tr[0][1]) * (tr[2][0] - tr[0][0]), t3 = s > 0 ? tr : [tr[0], tr[2], tr[1]];
        let poly = sub;
        for (let k = 0; k < 3 && poly.length; k++) poly = clipHalf(poly, t3[k][0], t3[k][1], t3[(k + 1) % 3][0], t3[(k + 1) % 3][1]);
        if (poly.length < 3) continue;
        let convex = true, a2 = 0;
        for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], c = poly[(k + 2) % poly.length]; a2 += a[0] * b[1] - b[0] * a[1]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-7) convex = false; }
        if (Math.abs(a2) < 2e-4) continue;
        if (convex) { for (let k = 1; k + 1 < poly.length; k++) { emit(poly[0]); emit(poly[k + 1]); emit(poly[k]); } }
        else { const v = poly.map(p => new THREE.Vector2(p[0], p[1])); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v, [])) { emit(poly[a]); emit(poly[c]); emit(poly[b]); } }
      }
    }
  }

  // ------------------------------------------------------------ torre: scarpa, beccatelli, camminamento, merli
  addTower(b) { this.forte = 0; try { this.torre(b); } finally { this.forte = 1; } }
  torre(b) {
    const r = b.r, n = r.length / 2, ground = this.ground, T = b.y1, col = lin(b.c), dark = mul(col, .72), lite = mul(col, 1.12);
    const pts = []; for (let q = 0; q < n; q++) pts.push([r[q * 2], r[q * 2 + 1]]);
    let area = 0, cx = 0, cz = 0; for (let q = 0; q < n; q++) { const a = pts[q], c = pts[(q + 1) % n]; area += a[0] * c[1] - c[0] * a[1]; cx += a[0]; cz += a[1]; }
    cx /= n; cz /= n; const sgn = area > 0 ? 1 : -1;
    const E = []; for (let q = 0; q < n; q++) { const [xa, za] = pts[q], [xb, zb] = pts[(q + 1) % n], dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; E.push({ xa, za, L, ux, uz, ox: sgn > 0 ? uz : -uz, oz: sgn > 0 ? -ux : ux }); }
    // anello spostato in fuori di o metri (giunto a spigolo vivo)
    const off = (o) => pts.map((p, q) => { const e0 = E[(q + n - 1) % n], e1 = E[q], k = 1 + e0.ox * e1.ox + e0.oz * e1.oz; return [p[0] + (e0.ox + e1.ox) * o / Math.max(.3, k), p[1] + (e0.oz + e1.oz) * o / Math.max(.3, k)]; });
    const ring = (o0, y0, o1, y1, c, nUp) => {   // fascia tra due anelli
      const A = off(o0), B = off(o1);
      for (let q = 0; q < n; q++) { const e = E[q], q1 = (q + 1) % n, nn = nUp !== undefined ? [0, nUp, 0] : [e.ox, 0, e.oz]; this.quad([A[q][0], y0, A[q][1]], [A[q1][0], y0, A[q1][1]], [B[q1][0], y1, B[q1][1]], [B[q][0], y1, B[q][1]], nn, c); }
    };
    let gmin = 1e9; for (const p of pts) gmin = Math.min(gmin, ground(p[0], p[1]));
    ring(.4, gmin - .3, 0, gmin + 2.8, mul(col, .84));        // scarpa alla base
    const PO = .55, yg = T - .45, yp = T + .95;               // sporto del camminamento, suo piano, cima del parapetto
    for (const e of E) {                                       // beccatelli
      const F = (s, t, y) => [e.xa + e.ux * s - e.ox * t, y, e.za + e.uz * s - e.oz * t], U = [e.ux, 0, e.uz], Tn = [-e.ox, 0, -e.oz];
      const nk = Math.max(2, Math.round(e.L / .95));
      for (let k = 0; k <= nk; k++) { const s = e.L * k / nk; this.box(F, U, Tn, s - .17, s + .17, -PO * .5, 0, yg - 1.0, yg - .5, dark, 'flrd'); this.box(F, U, Tn, s - .17, s + .17, -PO, 0, yg - .5, yg, dark, 'flrd'); }
    }
    ring(0, yg, PO, yg, mul(dark, 1.3), -1);                   // sotto del camminamento
    ring(PO, yg, PO, yp, col);                                 // parapetto, fuori
    ring(PO - .3, T + .05, PO - .3, yp, mul(col, .85));        // parapetto, dentro
    ring(PO - .3, yp, PO, yp, lite, 1);                        // cima del parapetto
    ring(0, T + .05, PO - .3, T + .05, mul(col, .8), 1);       // piano del camminamento
    const merl = (rg, y, w, gap, h, th) => {                   // merli lungo un anello (th = spessore verso dentro)
      const m = rg.length;
      for (let q = 0; q < m; q++) {
        const a = rg[q], c = rg[(q + 1) % m], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, ox = sgn > 0 ? uz : -uz, oz = sgn > 0 ? -ux : ux;
        const F = (s, t, yy) => [a[0] + ux * s - ox * t, yy, a[1] + uz * s - oz * t], nm = Math.max(2, Math.round((L + gap) / (w + gap))), st = (L - w) / (nm - 1);
        for (let k = 0; k < nm; k++) this.box(F, [ux, 0, uz], [-ox, 0, -oz], k * st, k * st + w, 0, th, y, y + h, col, 'fblru');
      }
    };
    merl(off(PO), yp, .75, .62, .85, .3);
    // feritoie sul fusto
    const H = T - gmin;
    E.forEach((e, q) => {
      if (e.L < 2.5) return;
      const F = (s, t, y) => [e.xa + e.ux * s - e.ox * t, y, e.za + e.uz * s - e.oz * t], nn = [e.ox, 0, e.oz];
      for (const [fs, fy] of [[.5, .42], [q & 1 ? .3 : .7, .68]]) { const s = e.L * fs, y = gmin + H * fy; this.quad(F(s - .14, -.03, y), F(s + .14, -.03, y), F(s + .14, -.03, y + 1.15), F(s - .14, -.03, y + 1.15), nn, DARK); }
    });
    if (b.tw !== 2) return;
    // Torretta di Savona: torrino merlato in cima, asta, e le due edicole mariane su lati opposti
    const tp = pts.map(p => [cx + (p[0] - cx) * .5, cz + (p[1] - cz) * .5]), yt = T + 2.9;
    for (let q = 0; q < n; q++) { const e = E[q], a = tp[q], c = tp[(q + 1) % n]; this.quad([a[0], T, a[1]], [c[0], T, c[1]], [c[0], yt, c[1]], [a[0], yt, a[1]], [e.ox, 0, e.oz], col); }
    const tv = tp.map(p => new THREE.Vector2(p[0], p[1])); for (const [a, c, d] of THREE.ShapeUtils.triangulateShape(tv, [])) this.tri([tv[a].x, yt, tv[a].y], [tv[c].x, yt, tv[c].y], [tv[d].x, yt, tv[d].y], [0, 1, 0], mul(col, .8));
    merl(tp, yt, .5, .42, .62, .25);
    const FP = (s, t, y) => [cx + s, y, cz + t]; this.box(FP, [1, 0, 0], [0, 0, 1], -.04, .04, -.04, .04, yt, yt + 3.6, lin('#d8d8d4'), 'fblr', false);
    const best = E.map((e, q) => [Math.abs(e.ox) * e.L, q]).sort((a, c) => c[0] - a[0]).slice(0, 2);
    for (const [, q] of best) {
      const e = E[q], F = (s, t, y) => [e.xa + e.ux * s - e.ox * t, y, e.za + e.uz * s - e.oz * t], U = [e.ux, 0, e.uz], Tn = [-e.ox, 0, -e.oz], s = e.L / 2, y = gmin + H * .34, marble = lin('#e4e0d6');
      this.box(F, U, Tn, s - .85, s + .85, -.2, 0, y, y + 2.7, marble, 'flrud');                                   // edicola di marmo
      this.tri(F(s - 1.0, -.2, y + 2.7), F(s + 1.0, -.2, y + 2.7), F(s, -.2, y + 3.35), [e.ox, 0, e.oz], marble);  // timpano
      this.quad(F(s - .5, -.22, y + .35), F(s + .5, -.22, y + .35), F(s + .5, -.22, y + 2.35), F(s - .5, -.22, y + 2.35), [e.ox, 0, e.oz], lin('#4a4f5a'));   // nicchia
      this.box(F, U, Tn, s - .16, s + .16, -.34, -.23, y + .5, y + 1.75, lin('#f4f2ec'), 'flru', false);          // statua
      this.box(F, U, Tn, s - .6, s + .6, -.3, 0, y - .22, y, marble, 'flrud');                                     // mensola
    }
  }

  *finish(group, M) {
    porticoMaterials(M);
    if (this.P.length) {
      const g = yield* solidaA({ position: [this.P, 3], normal: [this.N, 3], color: [this.C, 3], luce: [this.L, 1] }, false, true);
      const m = new THREE.Mesh(g, M.porWall); m.castShadow = true; m.receiveShadow = true; m.name = 'portici'; group.add(m);
    }
    for (const [pat, o] of this.F) {
      if (!o.P.length) continue; yield;
      const g = yield* solidaA({ position: [o.P, 3], uv: [o.U, 2] });
      const m = new THREE.Mesh(g, M.porFloor[pat]); m.receiveShadow = true; m.name = 'pavimento'; group.add(m);
    }
  }
}
