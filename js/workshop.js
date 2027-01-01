// Officine (gt42): la stanza dentro il palazzo (ponte sollevatore a due colonne, banco, cassettiera, gomme, neon),
// il meccanico che aspetta, l'inquadratura da dentro e il menu dei servizi. Dove stanno le stanze lo decide js/garages.js.
import * as THREE from 'three';
import { makeHero } from './foot.js?v=gt101';
import { figura } from './figura.js?v=gt101';
import { baseLook, wear, shoes } from './gente.js?v=gt101';
import { WT } from './garages.js?v=gt101';

const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const NEON = new THREE.MeshBasicMaterial({ color: '#f6f9ff' });
const _c = new THREE.Color(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
const UCYL = new Map();   // cilindri unitari già fatti, per numero di lati e asse (Geo.cyl)

// geometria a colori per vertice, in coordinate della stanza: x di traverso, y in su dal pavimento, z verso l'interno
export class Geo {
  constructor() { this.P = []; this.N = []; this.C = []; }
  quad(p, n, hex) {   // quattro spigoli in giro; il verso si sistema da sé guardando la normale
    _a.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]); _b.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
    const o = _n.crossVectors(_a, _b).dot({ x: n[0], y: n[1], z: n[2] }) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    _c.set(hex);
    for (const i of o) { this.P.push(...p[i]); this.N.push(...n); this.C.push(_c.r, _c.g, _c.b); }
  }
  // scatola allineata agli assi; skip: facce da non fare ('-y' sotto, '+x' …)
  box(x0, x1, y0, y1, z0, z1, hex, skip = '') {
    const f = (k, p, n) => { if (!skip.includes(k)) this.quad(p, n, hex); };
    f('+x', [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0]); f('-x', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
    f('+y', [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]); f('-y', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
    f('+z', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]); f('-z', [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
  }
  // barra da a a b (sezione w × h), per i bracci del ponte
  bar(a, b, w, h, hex) {
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz * w / 2, pz = ux * w / 2, y0 = a[1], y1 = a[1] + h;
    const A = [a[0] + px, a[2] + pz], B = [b[0] + px, b[2] + pz], C = [b[0] - px, b[2] - pz], D = [a[0] - px, a[2] - pz];
    this.quad([[A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], [D[0], y1, D[1]]], [0, 1, 0], hex);
    const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2;   // le facce di lato guardano via dal centro della barra
    for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) { const nx = (p[0] + q[0]) / 2 - mx, nz = (p[1] + q[1]) / 2 - mz, l = Math.hypot(nx, nz) || 1; this.quad([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [nx / l, 0, nz / l], hex); }
  }
  // cilindro (gomme, fusto): asse verticale, o lungo z con side = true (lungo x con side = 'x'); r2: raggio in cima (tronco di cono)
  cyl(x, y, z, r, h, hex, side = false, seg = 14, r2 = r) {
    if (r2 === r) {   // cilindro dritto: quello di raggio e altezza 1, fatto una volta e scalato (le normali restano quelle); molto più svelto
      const k = seg + ':' + side; let u = UCYL.get(k);
      if (!u) { const g = new THREE.CylinderGeometry(1, 1, 1, seg, 1).toNonIndexed(); if (side === 'x') g.rotateZ(Math.PI / 2); else if (side) g.rotateX(Math.PI / 2); u = [g.attributes.position.array.slice(), g.attributes.normal.array.slice()]; g.dispose(); UCYL.set(k, u); }
      const [p, n] = u, sx = side === 'x' ? h : r, sy = side ? r : h, sz = side === true ? h : r; _c.set(hex);
      for (let i = 0; i < p.length; i += 3) { this.P.push(p[i] * sx + x, p[i + 1] * sy + y, p[i + 2] * sz + z); this.N.push(n[i], n[i + 1], n[i + 2]); this.C.push(_c.r, _c.g, _c.b); }
      return;
    }
    const g = new THREE.CylinderGeometry(r2, r, h, seg, 1).toNonIndexed(); if (side === 'x') g.rotateZ(Math.PI / 2); else if (side) g.rotateX(Math.PI / 2); g.translate(x, y, z);
    const p = g.attributes.position.array, n = g.attributes.normal.array; _c.set(hex);
    for (let i = 0; i < p.length; i += 3) { this.P.push(p[i], p[i + 1], p[i + 2]); this.N.push(n[i], n[i + 1], n[i + 2]); this.C.push(_c.r, _c.g, _c.b); }
    g.dispose();
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    if (this.C.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}

// misure della stanza che servono anche fuori di qui (ponte, posto del meccanico, camera)
export function roomPlan(g) {
  const hw = g.RW / 2, zc = WT + 2.9, ceil = g.yC - g.fl;   // il ponte nella metà verso il portone: dietro c'è l'officina
  return { hw, dw: g.DW / 2, zc, ceil, top: g.yTop - g.fl, px: hw - 0.42, tyres: g.kind === 'tyres' };
}
// da coordinate della stanza al mondo
export function roomToWorld(g, lx, ly, lz, out = new THREE.Vector3()) {
  const c = Math.cos(g.a), s = Math.sin(g.a);
  return out.set(g.x + c * lx + s * lz, g.fl + ly, g.z - s * lx + c * lz);
}

export function garageRoom(g) {
  const R = roomPlan(g), { hw, dw, zc, ceil, top, px } = R, RD = g.RD, ramp = g.out - g.fl, low = Math.min(0, ramp) - 0.35, B = new Geo(), L = new Geo();
  const WALL = '#d9d5cb', BAND = '#5f6b73', JAMB = '#9a968e', FLOOR = '#8c8a84';
  // pavimento: soglia di lamiera in rampa, poi cemento in piano
  const yr = (z) => (z < 1.2 ? ramp * (1 - z / 1.2) : 0) + 0.004;
  B.quad([[-dw, yr(0), 0], [dw, yr(0), 0], [dw, yr(WT), WT], [-dw, yr(WT), WT]], [0, 1, 0], '#6d6f72');
  B.quad([[-hw, yr(WT), WT], [hw, yr(WT), WT], [hw, yr(1.2), 1.2], [-hw, yr(1.2), 1.2]], [0, 1, 0], FLOOR);
  B.quad([[-hw, 0.004, 1.2], [hw, 0.004, 1.2], [hw, 0.004, RD], [-hw, 0.004, RD]], [0, 1, 0], FLOOR);
  B.quad([[-0.7, 0.008, zc - 0.9], [0.7, 0.008, zc - 0.9], [0.7, 0.008, zc + 0.9], [-0.7, 0.008, zc + 0.9]], [0, 1, 0], '#6b6964');   // macchia d'olio sotto il ponte
  for (const s of [-1, 1]) B.quad([[s * 1.3 - 0.05, 0.011, 1.5], [s * 1.3 + 0.05, 0.011, 1.5], [s * 1.3 + 0.05, 0.011, RD - 0.7], [s * 1.3 - 0.05, 0.011, RD - 0.7]], [0, 1, 0], '#d9b322');   // righe gialle
  // muri: zoccolo scuro, sopra chiari
  const wall = (x0, z0, x1, z1, n, y0 = low, y1 = ceil) => {
    const band = Math.max(y0, Math.min(1.1, y1));
    if (band > y0) B.quad([[x0, y0, z0], [x1, y0, z1], [x1, band, z1], [x0, band, z0]], n, BAND);
    if (y1 > band) B.quad([[x0, band, z0], [x1, band, z1], [x1, y1, z1], [x0, y1, z0]], n, WALL);
  };
  wall(-hw, WT, -hw, RD, [1, 0, 0]); wall(hw, WT, hw, RD, [-1, 0, 0]); wall(-hw, RD, hw, RD, [0, 0, -1]);
  wall(-hw, WT, -dw, WT, [0, 0, 1]); wall(dw, WT, hw, WT, [0, 0, 1]); wall(-dw, WT, dw, WT, [0, 0, 1], top, ceil);
  // portone: spalle e cielino nello spessore del muro, cassonetto della serranda e guide
  B.quad([[-dw, low, 0], [-dw, low, WT], [-dw, top, WT], [-dw, top, 0]], [1, 0, 0], JAMB);
  B.quad([[dw, low, 0], [dw, low, WT], [dw, top, WT], [dw, top, 0]], [-1, 0, 0], JAMB);
  B.quad([[-dw, top, 0], [dw, top, 0], [dw, top, WT], [-dw, top, WT]], [0, -1, 0], JAMB);
  B.box(-dw - 0.12, dw + 0.12, top, Math.min(top + 0.38, ceil), WT, WT + 0.32, '#3e4247', '+y');
  for (const s of [-1, 1]) B.box(s * (dw + 0.02) - 0.04, s * (dw + 0.02) + 0.04, 0, top, WT, WT + 0.08, '#55595e', '-y+y');
  B.quad([[-hw, ceil, WT], [hw, ceil, WT], [hw, ceil, RD], [-hw, ceil, RD]], [0, -1, 0], '#c9c6bf');
  // ponte sollevatore a due colonne: basi, colonne, carrelli, bracci bassi con i tamponi, traversa in alto se c'è posto
  const ph = Math.min(2.95, ceil - 0.12), BLUE = '#2e5fae';
  for (const s of [-1, 1]) {
    const x = s * px;
    B.box(x - 0.32, x + 0.32, 0, 0.03, zc - 0.3, zc + 0.3, '#3a3c40', '-y');
    B.box(x - 0.16, x + 0.16, 0.03, ph, zc - 0.16, zc + 0.16, BLUE, '-y');
    B.box(x - s * 0.16 - 0.06, x - s * 0.16 + 0.06, 0.05, 0.55, zc - 0.13, zc + 0.13, '#cfc8b6', '-y');
    for (const t of [-1, 1]) {
      const a = [x - s * 0.2, 0.06, zc], b = [s * 0.72, 0.06, zc + t * 1.25];
      B.bar(a, b, 0.11, 0.07, '#d8d2c0'); B.box(b[0] - 0.09, b[0] + 0.09, 0.13, 0.17, b[2] - 0.09, b[2] + 0.09, '#202124', '-y');
    }
  }
  B.box(px + 0.16, px + 0.3, 1.05, 1.45, zc - 0.11, zc + 0.11, '#e8e3d6', '-y');   // pulsantiera
  B.box(px + 0.3, px + 0.32, 1.28, 1.36, zc - 0.03, zc + 0.03, '#c62828', '');
  if (ph > 2.5) B.box(-px, px, ph - 0.14, ph, zc - 0.08, zc + 0.08, BLUE);
  // banco da lavoro sul fianco sinistro, in fondo, col pannello degli attrezzi
  const bz0 = Math.max(zc + 0.5, RD - 2.8), bz1 = RD - 0.45, bx0 = -hw, bx1 = -hw + 0.62;
  if (bz1 - bz0 > 1.1) {
    B.box(bx0 + 0.02, bx1 - 0.02, 0, 0.84, bz0, bz1, '#5d6268', '-y-x');
    for (const y of [0.3, 0.58]) B.box(bx1 - 0.03, bx1 - 0.01, y, y + 0.02, bz0 + 0.05, bz1 - 0.05, '#3a3d41', '-x');
    B.box(bx0, bx1, 0.84, 0.9, bz0 - 0.03, bz1 + 0.03, '#8b6a45', '-x');
    B.box(bx1 - 0.3, bx1 - 0.1, 0.9, 1.08, bz1 - 0.5, bz1 - 0.3, '#2f4a6a', '-y');   // morsa
    B.box(bx0 + 0.1, bx0 + 0.42, 0.9, 1.08, bz0 + 0.3, bz0 + 0.8, '#b8312a', '-y');   // cassetta
    B.quad([[-hw + 0.012, 1.15, bz0], [-hw + 0.012, 1.15, bz1], [-hw + 0.012, 2.05, bz1], [-hw + 0.012, 2.05, bz0]], [1, 0, 0], '#a88b5f');
    const TOOL = ['#5a5e63', '#2a2c30', '#b8312a', '#5a5e63', '#c9a227', '#2a2c30'];
    for (let i = 0, z = bz0 + 0.15; z < bz1 - 0.15; i++, z += 0.19) { const h = 0.18 + ((i * 37) % 5) * 0.035, y = 1.95 - h; B.box(-hw + 0.012, -hw + 0.04, y, y + h, z - 0.025, z + 0.025, TOOL[i % TOOL.length], '-x'); }
  }
  // cassettiera rossa sul fianco destro (dal gommista al suo posto c'è la rastrelliera delle gomme)
  const cz0 = Math.max(zc + 0.45, RD - 2.0), cz1 = cz0 + 0.75;
  if (cz1 < RD - 0.1 && !R.tyres) {
    B.box(hw - 0.58, hw - 0.04, 0.08, 1.02, cz0, cz1, '#b52a22', '+x');
    B.box(hw - 0.6, hw - 0.04, 1.02, 1.05, cz0 - 0.01, cz1 + 0.01, '#2a2b2e', '+x');
    for (const y of [0.3, 0.5, 0.66, 0.8, 0.93]) B.box(hw - 0.6, hw - 0.58, y, y + 0.012, cz0 + 0.05, cz1 - 0.05, '#5a1410', '+x');
    for (const z of [cz0 + 0.1, cz1 - 0.1]) B.cyl(hw - 0.3, 0.04, z, 0.04, 0.08, '#1c1c1e', false, 6);
  }
  // gomme: una pila davanti a sinistra; dal gommista altre pile e una rastrelliera
  const TY = '#1f2022', stack = (x, z, n) => { for (let i = 0; i < n; i++) { B.cyl(x, 0.11 + i * 0.22, z, 0.33, 0.21, TY); B.cyl(x, 0.11 + i * 0.22 + 0.105, z, 0.17, 0.004, '#8e9196', false, 10); } };
  stack(-hw + 0.45, WT + 0.6, 4);
  if (R.tyres) {
    stack(hw - 0.45, WT + 0.6, 3); stack(hw - 0.45, RD - 0.5, 4);
    const rz0 = zc + 0.9, rz1 = RD - 1.0;
    for (let z = rz0; z + 0.22 < rz1; z += 0.26) { B.cyl(hw - 0.36, 0.42, z + 0.11, 0.32, 0.2, TY, true); B.cyl(hw - 0.36, 1.12, z + 0.11, 0.32, 0.2, TY, true); }
    if (rz1 - rz0 > 0.5) for (const y of [0.08, 0.76]) B.box(hw - 0.66, hw - 0.04, y, y + 0.04, rz0 - 0.05, rz1, '#6f7377');
  } else {
    B.cyl(hw - 0.4, 0.44, WT + 0.45, 0.29, 0.88, '#2f6db5'); B.cyl(hw - 0.4, 0.885, WT + 0.45, 0.27, 0.01, '#3c3f44');   // fusto dell'olio
    if (RD - zc > 4) stack(hw - 0.45, zc + 1.35, 3);
  }
  // plafoniere al neon
  const NZ = [zc, Math.min(RD - 1.0, zc + 3.2)];
  for (const z of NZ) { B.box(-0.78, 0.78, ceil - 0.07, ceil, z - 0.08, z + 0.08, '#e4e4e2', '+y'); L.box(-0.72, 0.72, ceil - 0.095, ceil - 0.07, z - 0.035, z + 0.035, '#ffffff', '+y'); }
  const grp = new THREE.Group(), m = B.mesh(MAT), n = L.mesh(NEON);
  m.castShadow = true; m.receiveShadow = true; grp.add(m, n);
  grp.position.set(g.x, g.fl, g.z); grp.rotation.y = g.a; grp.name = 'officina';
  g.lights = NZ.map((z) => roomToWorld(g, 0, ceil - 0.25, z));
  return grp;
}

// ---- il meccanico: uno solo, nell'officina più vicina; aspetta in piedi accanto al ponte, si china quando lavora
export class Mechanic {
  constructor(scene) {
    this.HM = makeHero({ shirt: '#2d4f7c', pants: '#2d4f7c', shoe: '#1d1d1f', hair: '#2b211b', skin: '#d4a27e' });
    this.w = { speed: 0, ground: true, ph: 0, stun: 0, y: 0, stoop: 0, talk: false };
    this.g = null; this.HM.group.visible = false; scene.add(this.HM.group);
    figura(this.HM, () => { const L = baseLook('m', { skin: '#d4a27e', hairC: '#2b211b', b: 2, beard: true, hair: 'corti' }, () => 0.4); wear(L, ['salopette', 'tutamaglia'], { 1: '#3a3f46', 2: '#3a3f46', 4: '#2d4f7c' }); return shoes(L, 'scarpe', '#1d1d1f'); });   // tuta da lavoro
  }
  // posto nella stanza: davanti all'angolo del muso, dal lato del banco; guarda verso il veicolo e la camera
  spot(g, out) { const R = roomPlan(g); return roomToWorld(g, -Math.min(1.7, R.hw - 0.8), 0, Math.min(g.RD - 1.0, R.zc + 2.9), out); }
  update(dt, g, work) {
    if (g !== this.g) { this.g = g; this.HM.group.visible = !!g; if (g) { const p = this.spot(g, _a); this.HM.group.position.copy(p); this.HM.group.rotation.y = g.a + Math.PI / 2 - 0.25; } }
    if (!g) return;
    this.w.stoop = work ? 0.55 : 0; this.w.talk = !!work;
    this.HM.pose(this.w, dt);
  }
}

// inquadratura del servizio: dall'angolo in fondo, alta, dal lato opposto al meccanico; guarda il davanti del veicolo
// (che sta sul ponte col muso verso il fondo) di tre quarti
export function serviceView(g, car, L, outPos, outLook) {
  const R = roomPlan(g), fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  roomToWorld(g, R.hw - 0.4, Math.min(R.ceil - 0.3, 2.5), g.RD - 0.4, outPos);
  outLook.set(car.x + fx * L * 0.12, g.fl + 0.7, car.z + fz * L * 0.12);
}
