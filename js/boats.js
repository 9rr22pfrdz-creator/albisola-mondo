// Mare (gt50): barche e idrovolante. Modelli costruiti in codice nello stesso formato delle auto (posizione, normale, colore,
// pm: 1 vernice, 0 dettagli, 2 fari, 3 fanali), così valgono materiale, istanze, luci e danni. La linea di galleggiamento è y = 0,
// z verso prua, x verso sinistra. Poi: barche ormeggiate ai moli e gozzi in secca sulle spiagge (data/barche.json, da
// tools/barche.mjs), le barche che girano al largo lungo due rotte parallele alla costa, le scie bianche sull'acqua.
import * as THREE from 'three';
import { lin, carMaterial, freeCarMat } from './models.js?v=gt102';
import { seaWave } from './car.js?v=gt102';
import { manda } from './risparmi.js?v=gt102';
export { seaWave };

const WHITE = '#f1f0ea', DARK = '#17181a', GREY = '#4a4d52', METAL = '#b3b7bc', GLASS = '#26323a', TEAK = '#a8784a', WOOD = '#8a5a30', ANTI = '#6e2019', CUSH = '#e6e0d0';
const sst = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function collect() {
  const L = { p: [], n: [], c: [], m: [] };
  L.add = (g, hex, pm = 0) => {
    const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals();
    const p = q.attributes.position.array, n = q.attributes.normal.array, c = lin(hex);
    for (let i = 0; i < p.length; i += 3) { L.p.push(p[i], p[i + 1], p[i + 2]); L.n.push(n[i], n[i + 1], n[i + 2]); L.c.push(c.r, c.g, c.b); L.m.push(pm); }
    if (q !== g) q.dispose(); g.dispose();
  };
  L.tri = (a, b, c, hex, pm = 0) => {   // triangolo a mano (antiorario visto da fuori)
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = ab[1] * ac[2] - ab[2] * ac[1], ny = ab[2] * ac[0] - ab[0] * ac[2], nz = ab[0] * ac[1] - ab[1] * ac[0]; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const col = lin(hex); for (const v of [a, b, c]) { L.p.push(v[0], v[1], v[2]); L.n.push(nx, ny, nz); L.c.push(col.r, col.g, col.b); L.m.push(pm); }
  };
  L.quad = (a, b, c, d, hex, pm = 0) => { L.tri(a, b, c, hex, pm); L.tri(a, c, d, hex, pm); };
  L.geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); g.setAttribute('pm', new THREE.Float32BufferAttribute(L.m, 1)); g.computeBoundingSphere();
    return g;
  };
  return L;
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r1, r2, h, seg, x, y, z, rx = 0, rz = 0) => new THREE.CylinderGeometry(r1, r2, h, seg).rotateZ(rz).rotateX(rx).translate(x, y, z);
function rod(r, a, b, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g;
}

// ---- scafo a sezioni: per ogni stazione (s = 0 poppa .. 1 prua) mezza larghezza, altezza della murata, profondità della chiglia
// H: { L, B (mezza larghezza), fb (bordo libero), dk (pescaggio), b0 (larghezza a poppa, 0..1), rise (insellatura a prua),
//      floor (quota del pagliolo), deck (s da cui la prua è coperta), paint (bordo vernice), in (colore interno) }
function hull(L, H, hi) {
  const n = hi ? 18 : 9, st = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, z = -H.L / 2 + s * H.L;
    const b = H.B * (s < 0.45 ? H.b0 + (1 - H.b0) * sst(s / 0.45) : Math.sqrt(Math.max(0, 1 - ((s - 0.45) / 0.55) ** 2)));
    const sh = H.fb + H.rise * s * s, k = H.dk * (1 - sst((s - 0.55) / 0.45)) - H.fb * 0.35 * sst((s - 0.7) / 0.3);
    st.push({ s, z, b, sh, k });
  }
  // mezza sezione dalla chiglia alla falchetta: punti [x, y]
  const sec = (q) => [[0, -q.k], [q.b * 0.55, -q.k * 0.55], [q.b * 0.92, -q.k * 0.1 + 0.02], [q.b, q.sh]];
  const COL = [ANTI, ANTI, null];   // fondo antivegetativa, fianco verniciato
  for (let i = 0; i < n; i++) {
    const A = st[i], B = st[i + 1], sa = sec(A), sb = sec(B);
    for (const side of [1, -1]) for (let k = 0; k < 3; k++) {
      const a0 = [side * sa[k][0], sa[k][1], A.z], a1 = [side * sa[k + 1][0], sa[k + 1][1], A.z], b0 = [side * sb[k][0], sb[k][1], B.z], b1 = [side * sb[k + 1][0], sb[k + 1][1], B.z];
      const col = COL[k] || H.paint || WHITE, pm = COL[k] ? 0 : 1;
      if (side > 0) L.quad(a0, b0, b1, a1, col, pm); else L.quad(a0, a1, b1, b0, col, pm);
    }
    // interno: fiancata dentro e pagliolo (fino a dove la prua è coperta), poi coperta di prua
    const ia = A.b * 0.9 - 0.05, ib = B.b * 0.9 - 0.05;
    if (B.s <= H.deck + 1e-6) {
      for (const side of [1, -1]) {
        const p = [[side * (A.b - 0.05), A.sh, A.z], [side * ia, H.floor, A.z], [side * ib, H.floor, B.z], [side * (B.b - 0.05), B.sh, B.z]];
        if (side > 0) L.quad(p[0], p[3], p[2], p[1], H.in || WHITE); else L.quad(p[0], p[1], p[2], p[3], H.in || WHITE);
        // falchetta (orlo in cima alla murata)
        const q = [[side * A.b, A.sh, A.z], [side * (A.b - 0.06), A.sh + 0.005, A.z], [side * (B.b - 0.06), B.sh + 0.005, B.z], [side * B.b, B.sh, B.z]];
        if (side > 0) L.quad(q[0], q[3], q[2], q[1], H.rail || WHITE); else L.quad(q[0], q[1], q[2], q[3], H.rail || WHITE);
      }
      L.quad([ia, H.floor, A.z], [ib, H.floor, B.z], [-ib, H.floor, B.z], [-ia, H.floor, A.z], H.fl || TEAK);
    } else {
      L.quad([A.b, A.sh, A.z], [B.b, B.sh, B.z], [-B.b, B.sh, B.z], [-A.b, A.sh, A.z], H.dc || WHITE, H.dcp ?? 0);
    }
  }
  // poppa: specchio di poppa (o la ruota di poppa di un gozzo, quasi un punto)
  const T = st[0], ts = sec(T);
  for (let k = 0; k < 3; k++) {
    L.tri([0, (ts[k][1] + ts[k + 1][1]) / 2 * 0 + T.sh * 0.5 - T.k * 0.5, T.z], [ts[k][0], ts[k][1], T.z], [ts[k + 1][0], ts[k + 1][1], T.z], k < 2 ? ANTI : H.paint || WHITE, k < 2 ? 0 : 1);
    L.tri([0, T.sh * 0.5 - T.k * 0.5, T.z], [-ts[k + 1][0], ts[k + 1][1], T.z], [-ts[k][0], ts[k][1], T.z], k < 2 ? ANTI : H.paint || WHITE, k < 2 ? 0 : 1);
  }
  L.tri([0, T.sh * 0.5 - T.k * 0.5, T.z], [ts[3][0], ts[3][1], T.z], [-ts[3][0], ts[3][1], T.z], H.paint || WHITE, 1);
  // dentro lo specchio, sopra il pagliolo
  L.quad([T.b * 0.9, H.floor, T.z + 0.04], [-T.b * 0.9, H.floor, T.z + 0.04], [-T.b + 0.05, T.sh, T.z + 0.04], [T.b - 0.05, T.sh, T.z + 0.04], H.in || WHITE);
  return st;
}
const at = (st, s) => { const f = s * (st.length - 1), i = Math.min(st.length - 2, Math.floor(f)), t = f - i, A = st[i], B = st[i + 1]; return { z: A.z + (B.z - A.z) * t, b: A.b + (B.b - A.b) * t, sh: A.sh + (B.sh - A.sh) * t }; };

// motore fuoribordo appeso allo specchio di poppa
function outboard(L, z, y, big = 1, col = DARK) {
  L.add(box(0.42 * big, 0.5 * big, 0.55 * big, 0, y + 0.25 * big, z - 0.32 * big), col);
  L.add(box(0.44 * big, 0.06, 0.57 * big, 0, y + 0.02, z - 0.32 * big), GREY);
  L.add(box(0.14 * big, 0.8, 0.2 * big, 0, y - 0.38, z - 0.36 * big), GREY);
  L.add(box(0.16, 0.06, 0.4, 0, y - 0.72, z - 0.36 * big), GREY);
}
function seat(L, x, y, z, w, d = 0.5, h = 0.42, col = CUSH, back = 0.45) {
  L.add(box(w, h, d, x, y + h / 2, z), WHITE);
  L.add(box(w * 0.96, 0.1, d * 0.94, x, y + h + 0.05, z), col);
  if (back) L.add(box(w * 0.96, back, 0.1, x, y + h + back / 2, z - d / 2 + 0.05), col);
}
function console_(L, z, y, w = 0.7, h = 0.85) {
  L.add(box(w, h, 0.55, 0, y + h / 2, z), WHITE);
  L.add(box(w * 0.9, 0.04, 0.4, 0, y + h + 0.02, z + 0.02), DARK);
  L.add(new THREE.BoxGeometry(w * 0.95, 0.38, 0.03).rotateX(-0.45).translate(0, y + h + 0.17, z + 0.3), GLASS);
  L.add(cyl(0.16, 0.16, 0.03, 12, 0, y + h - 0.05, z - 0.3, -0.9), DARK);   // volante
  L.add(box(0.12, 0.03, 0.04, 0.18, y + h + 0.06, z + 0.36), '#d01818', 3);   // fanale di via
}

// ---- i tipi. Ognuno restituisce la geometria e, per chi guida, il posto (x, z) e l'altezza dell'anca (seat) con la posa
// (top: il punto più alto sopra il galleggiamento, antenna o testa di chi guida: decide sotto quali ponti si passa)
export const BOAT_SHAPES = {
  gozzo: { k: 'gozzo', L: 6.2, W: 1.1, hr: 1.3, top: 1.75, boat: true },
  gommone: { k: 'gommone', L: 5.8, W: 1.2, hr: 1.5, top: 1.9, boat: true },
  motoscafo: { k: 'motoscafo', L: 6.8, W: 1.2, hr: 1.4, top: 1.8, boat: true },
  cabinato: { k: 'cabinato', L: 9.6, W: 1.6, hr: 2.6, top: 3.3, boat: true },
  acquascooter: { k: 'acquascooter', L: 3.2, W: 0.6, hr: 1.1, top: 1.8, boat: true },
  idrovolante: { k: 'idrovolante', L: 8.6, W: 1.6, hr: 3.2, top: 3.8, plane: true, span: 11 },
};
// posto di guida: x (sinistra +), z, seat (anca sopra il galleggiamento), posa (RIDE: lean, arm, el, thigh, knee), occhio
export const HELM = {
  gozzo: { x: 0, z: -2.2, seat: 0.78, R: { lean: 0.05, arm: 0.5, el: 0.6, thigh: 1.45, knee: 1.4 } },
  gommone: { x: 0, z: -0.75, seat: 0.95, R: { lean: 0.05, arm: 0.95, el: 0.5, thigh: 1.1, knee: 1.2 } },
  motoscafo: { x: -0.42, z: -0.2, seat: 0.82, R: { lean: -0.05, arm: 0.95, el: 0.6, thigh: 1.45, knee: 1.4 } },
  cabinato: { x: -0.5, z: -1.6, seat: 1.25, R: { lean: 0, arm: 0.95, el: 0.6, thigh: 1.45, knee: 1.4 } },
  acquascooter: { x: 0, z: -0.35, seat: 0.82, R: { lean: 0.25, arm: 0.95, el: 0.4, thigh: 1.1, knee: 1.6 } },
  idrovolante: { x: 0.3, z: 1.45, seat: 2.0, R: { lean: -0.1, arm: 0.9, el: 0.7, thigh: 1.45, knee: 1.4 } },
};
const GEO = new Map();
export function boatGeo(k, hi = true) {
  const key = k + (hi ? '' : '_lo'); let g = GEO.get(key); if (g) return g;
  const L = collect(), P = BOAT_SHAPES[k];
  if (k === 'gozzo') {   // gozzo ligure: legno, appuntito ai due capi, ruota di prua alta, tambucio del motore in mezzo
    const st = hull(L, { L: P.L, B: P.W, fb: 0.62, dk: 0.42, b0: 0.12, rise: 0.22, floor: 0.12, deck: 0.82, in: '#9a6b3e', fl: TEAK, rail: WOOD, dc: '#9a6b3e' }, hi);
    L.add(box(0.1, 0.5, 0.14, 0, 0.75, P.L / 2 + 0.02), WOOD); L.add(box(0.1, 0.4, 0.12, 0, 0.62, -P.L / 2 - 0.02), WOOD);   // dritti di prua e di poppa
    L.add(box(0.85, 0.5, 1.0, 0, 0.37, 0.2), '#efe9dc'); L.add(box(0.9, 0.05, 1.05, 0, 0.64, 0.2), WOOD);   // tambucio
    for (const z of [-1.4, 1.3]) { const q = at(st, (z + P.L / 2) / P.L); L.add(box(q.b * 1.75, 0.05, 0.25, 0, 0.5, z), WOOD); }   // banchi
    L.add(box(0.05, 0.05, 0.9, 0, 0.62, -2.55), WOOD);   // barra del timone
    if (hi) for (const s of [0.15, 0.85]) { const q = at(st, s); L.add(cyl(0.05, 0.05, 0.2, 6, q.b - 0.05, q.sh + 0.08, q.z), WOOD); L.add(cyl(0.05, 0.05, 0.2, 6, -q.b + 0.05, q.sh + 0.08, q.z), WOOD); }   // scalmi
  } else if (k === 'gommone') {   // battello pneumatico: scafo a V basso, tubolari tutt'attorno, consolle in mezzo, fuoribordo
    const st = hull(L, { L: P.L, B: P.W * 0.92, fb: 0.42, dk: 0.32, b0: 0.88, rise: 0.12, floor: 0.12, deck: 1, in: '#d8d8d2', fl: '#cfcfc8', paint: '#e8e8e4' }, hi);
    const R = 0.26, pts = [];   // tubolari: a U da poppa a poppa passando per la prua (vernice: grigi, neri, arancio)
    const ns = hi ? 14 : 7;
    for (let i = 0; i <= ns; i++) { const s = 0.02 + 0.96 * i / ns, q = at(st, s); pts.push([q.b * 0.98 + 0.06, q.sh + 0.12 + 0.18 * s * s, q.z]); }
    const tube = (a, b) => L.add(rod(R, a, b, hi ? 10 : 6), '#ffffff', 1);
    for (let i = 0; i < ns; i++) { tube(pts[i], pts[i + 1]); tube([-pts[i][0], pts[i][1], pts[i][2]], [-pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]]); }
    tube(pts[ns], [-pts[ns][0], pts[ns][1], pts[ns][2]]);
    console_(L, 0.15, 0.12, 0.66, 0.8);
    seat(L, 0, 0.12, -0.75, 0.75, 0.5, 0.48, CUSH, 0.3);
    L.add(box(1.1, 0.35, 0.6, 0, 0.3, 1.5), CUSH);   // prendisole a prua
    outboard(L, -P.L / 2, 0.42, 1.1);
  } else if (k === 'motoscafo') {   // motoscafo da diporto: prua coperta, parabrezza avvolgente, due sedili, prendisole a poppa
    const st = hull(L, { L: P.L, B: P.W, fb: 0.72, dk: 0.4, b0: 0.86, rise: 0.18, floor: 0.2, deck: 0.62, in: CUSH, fl: TEAK, dc: WHITE }, hi);
    const q = at(st, 0.62), y = q.sh;
    L.add(new THREE.BoxGeometry(q.b * 1.9, 0.42, 0.04).rotateX(-0.6).translate(0, y + 0.18, q.z - 0.08), GLASS);   // parabrezza
    L.add(box(q.b * 1.9, 0.04, 0.06, 0, y + 0.36, q.z - 0.2), METAL);
    L.add(box(0.7, 0.38, 0.5, -0.42, 0.39, q.z - 0.4), WHITE); L.add(box(0.7, 0.38, 0.5, 0.42, 0.39, q.z - 0.4), WHITE);   // cruscotti
    L.add(cyl(0.17, 0.17, 0.03, 12, -0.42, 0.78, q.z - 0.62, -0.9), DARK);
    seat(L, -0.42, 0.2, -0.2, 0.62, 0.55, 0.36, CUSH, 0.5); seat(L, 0.42, 0.2, -0.2, 0.62, 0.55, 0.36, CUSH, 0.5);
    L.add(box(P.W * 1.7, 0.36, 1.2, 0, 0.5, -P.L / 2 + 0.75), CUSH);   // divano e prendisole a poppa
    if (hi) { for (const s of [1, -1]) L.add(rod(0.02, [s * q.b * 0.8, y + 0.03, q.z + 0.4], [s * 0.15, y + 0.4, P.L / 2 - 0.2]), METAL); }
    L.add(box(0.1, 0.03, 0.12, 0, at(st, 0.95).sh + 0.05, P.L / 2 - 0.4), '#e8f0ff', 2);
  } else if (k === 'cabinato') {   // cabinato: tuga con oblò, pozzetto a poppa con la timoneria, pulpito a prua
    const st = hull(L, { L: P.L, B: P.W, fb: 0.95, dk: 0.6, b0: 0.86, rise: 0.25, floor: 0.35, deck: 0.38, in: WHITE, fl: TEAK, dc: WHITE }, hi);
    const q0 = at(st, 0.38), q1 = at(st, 0.8), y = q0.sh;
    const tw = q0.b * 1.7, z0 = q0.z, z1 = q1.z;
    L.add(box(tw, 0.9, z1 - z0, 0, y + 0.45, (z0 + z1) / 2), WHITE, 1);
    L.add(new THREE.BoxGeometry(tw * 0.9, 0.06, 1.3).rotateX(0.5).translate(0, y + 0.72, z1 + 0.35), WHITE);
    L.add(box(tw + 0.02, 0.3, (z1 - z0) * 0.8, 0, y + 0.55, (z0 + z1) / 2 + 0.2), GLASS);   // finestrature
    L.add(new THREE.BoxGeometry(tw * 0.95, 0.5, 0.05).rotateX(-0.35).translate(0, y + 1.1, z0 + 0.1), GLASS);   // parabrezza sopra il pozzetto
    L.add(box(0.8, 0.75, 0.5, -0.5, 0.35 + 0.37, -1.1), WHITE); L.add(cyl(0.18, 0.18, 0.03, 12, -0.5, 1.18, -1.38, -0.9), DARK);
    seat(L, -0.5, 0.35, -1.65, 0.6, 0.5, 0.45, CUSH, 0.5);
    L.add(box(P.W * 1.8, 0.45, 0.8, 0, 0.57, -P.L / 2 + 0.6), CUSH);
    L.add(cyl(0.025, 0.025, 1.4, 6, 0, y + 1.6, z0 + 0.6), METAL);   // antenna
    if (hi) { const qa = at(st, 0.9), qb = at(st, 0.99); for (const s of [1, -1]) L.add(rod(0.02, [s * qa.b * 0.85, qa.sh + 0.5, qa.z], [s * 0.1, qb.sh + 0.5, qb.z]), METAL); for (const s of [1, -1]) L.add(rod(0.02, [s * qa.b * 0.85, qa.sh, qa.z], [s * qa.b * 0.85, qa.sh + 0.5, qa.z]), METAL); }
    L.add(box(0.1, 0.03, 0.12, q1.b * 0.9, y + 0.5, z1 - 0.3), '#18a43c', 3); L.add(box(0.1, 0.03, 0.12, -q1.b * 0.9, y + 0.5, z1 - 0.3), '#d01818', 3);
  } else if (k === 'acquascooter') {   // moto d'acqua: scafetto, carena di prua, sella lunga, manubrio
    hull(L, { L: P.L, B: P.W, fb: 0.4, dk: 0.25, b0: 0.8, rise: 0.15, floor: 0.32, deck: 0.0, in: WHITE, dc: WHITE, dcp: 1 }, hi);
    L.add(new THREE.SphereGeometry(1, hi ? 14 : 8, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.5, 0.42, 0.95).translate(0, 0.38, 0.75), '#ffffff', 1);   // carena
    L.add(box(0.36, 0.22, 1.3, 0, 0.6, -0.45), DARK); L.add(box(0.38, 0.06, 1.32, 0, 0.73, -0.45), '#2a2c30');   // sella
    L.add(box(0.7, 0.05, 0.08, 0, 0.98, 0.38), DARK); L.add(box(0.1, 0.3, 0.1, 0, 0.84, 0.34), DARK);   // manubrio
    L.add(box(0.55, 0.08, 1.4, 0.0, 0.42, -0.6), '#2a2c30');   // pedane
  } else if (k === 'idrovolante') {   // idrovolante monomotore ad ala alta su due galleggianti
    const fy = 1.55;   // pancia della fusoliera sopra l'acqua
    const sec = (z) => { const s = (z + P.L / 2) / P.L, w = 0.55 * (s < 0.25 ? 0.25 + 0.75 * sst(s / 0.25) : s > 0.7 ? 1 - 0.35 * sst((s - 0.7) / 0.3) : 1), h = s < 0.25 ? 0.35 + 0.95 * sst(s / 0.25) : s > 0.75 ? 1.3 - 0.5 * sst((s - 0.75) / 0.25) : 1.3; return { w, h, y0: fy + (s < 0.25 ? 0.45 * (1 - s / 0.25) : 0) }; };
    const n = hi ? 16 : 8;
    for (let i = 0; i < n; i++) {   // fusoliera: scatola smussata (otto lati)
      const za = -P.L / 2 + P.L * i / n, zb = -P.L / 2 + P.L * (i + 1) / n, A = sec(za), B = sec(zb);
      const ring = (S) => [[S.w * 0.7, S.y0], [S.w, S.y0 + S.h * 0.25], [S.w, S.y0 + S.h * 0.75], [S.w * 0.7, S.y0 + S.h], [-S.w * 0.7, S.y0 + S.h], [-S.w, S.y0 + S.h * 0.75], [-S.w, S.y0 + S.h * 0.25], [-S.w * 0.7, S.y0]];
      const ra = ring(A), rb = ring(B);
      for (let k = 0; k < 8; k++) { const k2 = (k + 1) % 8; L.quad([ra[k][0], ra[k][1], za], [ra[k2][0], ra[k2][1], za], [rb[k2][0], rb[k2][1], zb], [rb[k][0], rb[k][1], zb], '#ffffff', 1); }
      if (i === 0) for (let k = 1; k < 7; k++) L.tri([ra[0][0], ra[0][1], za], [ra[k + 1][0], ra[k + 1][1], za], [ra[k][0], ra[k][1], za], '#ffffff', 1);
      if (i === n - 1) for (let k = 1; k < 7; k++) L.tri([rb[0][0], rb[0][1], zb], [rb[k][0], rb[k][1], zb], [rb[k + 1][0], rb[k + 1][1], zb], '#ffffff', 1);
    }
    L.add(box(1.14, 0.5, 1.6, 0, fy + 1.0, 1.4), GLASS);   // vetri della cabina
    L.add(box(1.0, 0.05, 1.2, 0, fy + 1.32, 1.5), '#ffffff', 1);
    L.add(box(1.16, 0.12, P.L * 0.7, 0, fy + 0.55, 0.0), '#c42020');   // fascia colorata
    const wy = fy + 1.36;   // ala alta
    L.add(box(P.span, 0.14, 1.55, 0, wy + 0.07, 1.2), '#ffffff', 1);
    L.add(box(P.span * 0.98, 0.02, 0.3, 0, wy, 0.55), '#d8d8d2');   // alettoni
    for (const s of [1, -1]) { L.add(box(0.14, 0.04, 0.1, s * (P.span / 2 - 0.1), wy + 0.06, 1.95), s > 0 ? '#d01818' : '#18a43c', 3); L.add(rod(0.04, [s * 0.5, fy + 0.6, 1.3], [s * 2.6, wy, 1.2]), METAL); }
    // coda: stabilizzatore e deriva
    L.add(box(3.2, 0.08, 0.9, 0, fy + 1.0, -P.L / 2 + 0.45), '#ffffff', 1);
    L.add(new THREE.BoxGeometry(0.08, 1.3, 1.1).translate(0, fy + 1.55, -P.L / 2 + 0.5), '#ffffff', 1);
    L.add(new THREE.BoxGeometry(0.1, 0.5, 0.4).translate(0, fy + 2.0, -P.L / 2 + 0.25), '#c42020');
    // muso del motore e mozzo dell'elica
    L.add(cyl(0.12, 0.3, 0.45, 10, 0, fy + 0.85, P.L / 2 + 0.18, Math.PI / 2), METAL);
    // galleggianti con i montanti
    const fl = 6.4, fw = 0.3;
    for (const s of [1, -1]) {
      const x = s * 1.25, nn = hi ? 10 : 6;
      for (let i = 0; i < nn; i++) {
        const za = -fl / 2 + fl * i / nn + 0.6, zb = -fl / 2 + fl * (i + 1) / nn + 0.6, ta = i / nn, tb = (i + 1) / nn;
        const h = (t) => 0.42 * (t > 0.8 ? 1 - 0.6 * (t - 0.8) / 0.2 : t < 0.15 ? 0.55 + 0.45 * t / 0.15 : 1), w = (t) => fw * (t > 0.85 ? 1 - 0.7 * (t - 0.85) / 0.15 : 1), yb = (t) => -0.05 + (t > 0.85 ? 0.25 * (t - 0.85) / 0.15 : 0);
        const ra = [[w(ta), yb(ta)], [w(ta), yb(ta) + h(ta)], [-w(ta), yb(ta) + h(ta)], [-w(ta), yb(ta)]], rb = [[w(tb), yb(tb)], [w(tb), yb(tb) + h(tb)], [-w(tb), yb(tb) + h(tb)], [-w(tb), yb(tb)]];
        for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; L.quad([x + ra[k][0], ra[k][1], za], [x + rb[k][0], rb[k][1], zb], [x + rb[k2][0], rb[k2][1], zb], [x + ra[k2][0], ra[k2][1], za], k === 3 ? '#2a2c30' : '#e8e8e4'); }
        if (i === 0) L.quad([x + ra[0][0], ra[0][1], za], [x + ra[1][0], ra[1][1], za], [x + ra[2][0], ra[2][1], za], [x + ra[3][0], ra[3][1], za], '#e8e8e4');
      }
      for (const z of [-0.6, 1.6]) L.add(rod(0.04, [x, 0.36, z], [s * 0.45, fy + 0.05, z]), METAL);
    }
  }
  g = L.geo(); GEO.set(key, g); return g;
}
// elica dell'idrovolante: due pale attorno all'asse x (gira con rotation.x)
export function propGeo() {
  const L = collect(); L.add(box(0.06, 1.9, 0.14, 0, 0, 0), '#202124'); L.add(cyl(0.1, 0.1, 0.2, 8, 0, 0, 0, 0, Math.PI / 2), METAL);
  return L.geo();
}
export const PROP_AT = [0, 1.55 + 0.85, 8.6 / 2 + 0.42];

// colori: barche quasi sempre bianche, gozzi e gommoni con le loro tinte
const COLS = {
  gozzo: ['#f2f1ec', '#2a5d9a', '#2f7a4a', '#b8362c', '#f2f1ec', '#e3c84a', '#3a87b8', '#f2f1ec'],
  gommone: ['#4a4d52', '#2a2c30', '#e06a1a', '#4a4d52', '#ececec', '#2a2c30', '#2d4f8a', '#4a4d52'],
  motoscafo: ['#f4f4f0', '#f4f4f0', '#1d3557', '#f4f4f0', '#9b1b1b', '#f4f4f0', '#2b2d31', '#f4f4f0'],
  cabinato: ['#f4f4f0', '#f4f4f0', '#f4f4f0', '#eae6dc', '#f4f4f0', '#dfe6ea', '#f4f4f0', '#f4f4f0'],
  acquascooter: ['#e8c21a', '#1a56c4', '#c41616', '#f2f2f2', '#1f9a4a', '#141518', '#e86a12', '#1a56c4'],
  idrovolante: ['#f4f4f0'],
};
export const boatColor = (k, i) => { const c = COLS[k] || COLS.motoscafo; return parseInt(c[((i % c.length) + c.length) % c.length].slice(1), 16); };

// ---- barche ferme: ormeggiate ai moli e gozzi in secca, disegnate a istanze quelle vicine; una presa diventa un veicolo vero
const VIS = 420;
export class Marina {
  constructor(scene, data, types) {
    this.scene = scene; this.T = types; this.items = [];
    const K = (data && data.types) || [];
    for (const m of (data && data.moor) || []) this.items.push({ x: m[0], z: m[1], yaw: m[2], k: K[m[3]], c: m[4], y: 0, moor: true });
    for (const b of (data && data.beach) || []) this.items.push({ x: b[0], z: b[1], yaw: b[2], lx: b[3], lz: b[4], k: 'gozzo', c: b[5], y: null, beach: true });
    this.grid = new Map(); for (const it of this.items) { const k = Math.floor(it.x / 100) + ',' + Math.floor(it.z / 100); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(it); }
    this.mats = new Map(); this.inst = new Map(); this.scanT = 0; this.near = []; this.t = 0;
    for (const k of Object.keys(BOAT_SHAPES)) {
      if (k === 'idrovolante') continue;
      const mat = carMaterial(), im = new THREE.InstancedMesh(boatGeo(k, true), mat, 160); mat.side = THREE.DoubleSide; mat.needsUpdate = true; mat.userData.u.uShell.value = 0;
      im.count = 0; im.visible = false; im.castShadow = true; im.frustumCulled = im.matrixAutoUpdate = false; im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(160 * 3), 3); scene.add(im); this.inst.set(k, im);
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3(); this._c = new THREE.Color();
  }
  each(x, z, r, f) { for (let i = Math.floor((x - r) / 100); i <= Math.floor((x + r) / 100); i++) for (let j = Math.floor((z - r) / 100); j <= Math.floor((z + r) / 100); j++) { const L = this.grid.get(i + ',' + j); if (L) for (const it of L) f(it); } }
  // la barca ferma più vicina (per salirci): da un molo, dalla spiaggia o a nuoto
  nearest(x, z, r) { let best = null, bd = r; this.each(x, z, r + 6, (it) => { if (it.gone) return; const d = Math.hypot(it.x - x, it.z - z) - BOAT_SHAPES[it.k].L / 2; if (d < bd) { bd = d; best = it; } }); return best; }
  take(it) { it.gone = true; it.goneT = this.t; this.scanT = 0; }
  // le barche prese tornano al loro posto dopo due minuti, quando chi guarda è lontano e lì non c'è nessun'altra barca (busy)
  restore(cam, busy) {
    if ((this.resT = (this.resT || 0) - 1) > 0) return; this.resT = 120;
    for (const it of this.items) if (it.gone && this.t - it.goneT > 120 && Math.hypot(it.x - cam.x, it.z - cam.z) > VIS + 150 && !busy(it.x, it.z)) it.gone = false;
  }
  update(dt, cam, world) {
    this.t += dt; const nuove = (this.scanT -= dt) <= 0;   // i colori cambiano solo quando si rifà l'elenco
    if (nuove) {
      this.scanT = 0.6; for (const it of this.near) it.i = -1; this.near.length = 0;
      this.each(cam.x, cam.z, VIS, (it) => { if (!it.gone && Math.hypot(it.x - cam.x, it.z - cam.z) < VIS) this.near.push(it); });
      this.near.sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z));
      for (const it of this.near) if (it.beach && it.y === null && world.tileAt(it.x, it.z)) it.y = world.groundAt(it.x, it.z) + 0.38;
    }
    const n = new Map(); for (const k of this.inst.keys()) n.set(k, 0);
    for (const it of this.near) {
      const im = this.inst.get(it.k), i = n.get(it.k); if (i >= 160) continue;
      let y = 0, pitch = 0, roll = 0;
      if (it.beach) { if (it.y === null) continue; y = it.y; roll = 0.06; }
      else { const w = seaWave(it.x, it.z, this.t); y = w[0]; const fx = Math.sin(it.yaw), fz = Math.cos(it.yaw); pitch = (w[1] * fx + w[2] * fz) * 0.5; roll = (w[1] * -fz + w[2] * fx) * 0.5; }
      this._e.set(-pitch, it.yaw, roll, 'YXZ'); this._q.setFromEuler(this._e); this._p.set(it.x, y, it.z); this._m.compose(this._p, this._q, this._s);
      it.im = im; it.i = i; im.setMatrixAt(i, this._m); if (nuove) im.setColorAt(i, this._c.setHex(boatColor(it.k, it.c))); n.set(it.k, i + 1);
    }
    for (const [k, im] of this.inst) { const c = im.count = n.get(k); im.visible = c > 0; if (c) { manda(im.instanceMatrix, c); if (nuove) manda(im.instanceColor, c); } }
  }
  poi() { return []; }
  // quello che chi vola urta (gt71, js/contatto.js): le barche disegnate, ognuna dov'è adesso (im, i)
  corpi(x0, z0, x1, z1, f) { this.each((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 8, (it) => f(it)); }
}

// ---- scie: strisce bianche sull'acqua dietro a chi va (la mia barca e quelle che girano), che si allargano e sbiadiscono
const WMAX = 900, Q = new Float64Array(36), STRISCE = [0, 6, 24, 0, 24, 18, 6, 12, 30, 6, 30, 24];
export class Wakes {
  constructor(scene, mare) {
    this.mare = mare; this.pts = new Map(); this.g = new THREE.BufferGeometry();
    this.pos = new Float32Array(WMAX * 6 * 3); this.al = new Float32Array(WMAX * 6 * 3);
    this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.g.setAttribute('a', new THREE.BufferAttribute(this.al, 3));
    // la schiuma della scia usa il merletto della trama del mare (js/mare.js) e segue le onde disegnate; a: quanta ce n'è, posto di traverso (-1..1), quanto è fresca:
    // un ribollio al centro che sparisce presto e due baffi che si allargano e durano, sfumati ai bordi
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { lvl: { value: 1 }, tRip: { value: null }, uO: { value: new THREE.Vector2() } }]),
      vertexShader: 'attribute vec3 a; varying vec3 va; varying vec2 vp; uniform vec2 uO;\n#include <fog_pars_vertex>\nvoid main(){ va = a; vp = (position.xz - uO) / 5.0; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float lvl; uniform sampler2D tRip; varying vec3 va; varying vec2 vp;\n#include <fog_pars_fragment>\nvoid main(){ float l = texture2D(tRip, vp).a, q = abs(va.y), c = va.x * (0.85 * smoothstep(0.35, 0.8, q) * (1.0 - smoothstep(0.8, 1.0, q)) + va.z * (1.0 - smoothstep(0.1, 0.75, q))); gl_FragColor = vec4(vec3(0.93,0.96,0.97) * lvl, min(1.0, smoothstep(1.0 - c, 1.3 - c * 0.6, l) * min(1.0, 0.5 + c) + c * 0.14));\n#include <fog_fragment>\n}' });
    if (mare) this.mat.uniforms.tRip.value = mare.rip;
    this.mesh = new THREE.Mesh(this.g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
  }
  // un punto della scia di chi (id): posizione, direzione, larghezza (dalla barca) e forza (dalla velocità)
  add(id, x, z, yaw, w, k, t) {
    let L = this.pts.get(id); if (!L) { L = []; this.pts.set(id, L); }
const h = L.head || (L.head = {}); h.x = x; h.z = z; h.yaw = yaw; h.w = w; h.k = k; h.t = t;   // l'ultimo tratto arriva sempre fin sotto la poppa
    const last = L[L.length - 1]; if (last && Math.hypot(last.x - x, last.z - z) < 1.6) return;
    if (last && Math.hypot(last.x - x, last.z - z) > 30) L.length = 0;   // un salto (presa un'altra barca): scia nuova
    L.push({ x, z, yaw, w, k, t }); if (L.length > 90) L.shift();
  }
  manda(a, n) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 18); a.needsUpdate = true; }
  // i tre punti di traverso in A (bordo, centro, bordo), scritti in Q da o: x, y, z, quanta schiuma, posto di traverso, quanto è fresca
  taglio(A, t, o) {
    const M = this.mare, e = t - A.t, w = A.w * (1.1 + e * 1.1), c = Math.cos(A.yaw) * w, s = -Math.sin(A.yaw) * w;
    const q = A.k ** 0.6 * Math.min(1, 0.5 + e * 6) * Math.max(0, 1 - e / 9) ** 1.4, f = Math.max(0, 1 - e / 3.2);   // nasce sotto la poppa sfumando, non con un taglio dritto
    for (let u = -1; u < 2; u++, o += 6) { const x = A.x - c * u, z = A.z - s * u; Q[o] = x; Q[o + 1] = (M ? M.high(x, z) : 0) + 0.04; Q[o + 2] = z; Q[o + 3] = q; Q[o + 4] = u; Q[o + 5] = f; }
  }
  update(t, lvl = 1) {
    let n = 0; const M = this.mare, P = this.pos, al = this.al; this.mat.uniforms.lvl.value = lvl; if (M) this.mat.uniforms.uO.value.set(Math.round(M.eye.x / 50) * 50, Math.round(M.eye.z / 50) * 50);
    for (const [id, L] of this.pts) {   // (gt80) niente liste usa e getta: si riscrive sempre lo stesso taccuino, un punto ogni sei numeri
      while (L.length && t - L[0].t > 9) L.shift();
      if (!L.length) { this.pts.delete(id); continue; }
      for (let i = 0; i < L.length && n < WMAX; i++) {
        const A = L[i], B = L[i + 1] || (L.head && t - L.head.t < 0.4 ? L.head : null); if (!B || Math.hypot(A.x - B.x, A.z - B.z) > 12) continue;
        this.taglio(A, t, 0); this.taglio(B, t, 18);
        for (let s = 0; s < 2 && n < WMAX; s++, n++) for (let v = 0, w = n * 18; v < 6; v++, w += 3) {   // due strisce: bordo, centro, bordo
          const o = STRISCE[s * 6 + v]; P[w] = Q[o]; P[w + 1] = Q[o + 1]; P[w + 2] = Q[o + 2]; al[w] = Q[o + 3]; al[w + 1] = Q[o + 4]; al[w + 2] = Q[o + 5];
        }
      }
    }
    this.mesh.visible = n > 0; if (!n) return; this.g.setDrawRange(0, n * 6);
    this.manda(this.g.attributes.position, n); this.manda(this.g.attributes.a, n);   // alla scheda solo i tratti che ci sono: senza scie niente
  }
}

// ---- barche che girano al largo: seguono le rotte (avanti e indietro), ognuna un po' scostata; poche, solo attorno a chi guarda
export class SeaTraffic {
  constructor(scene, data, wakes) {
    this.scene = scene; this.lanes = ((data && data.lanes) || []).map((l) => { const P = []; for (let i = 0; i + 1 < l.length; i += 2) P.push([l[i], l[i + 1]]); return P; }).filter((P) => P.length > 3);
    this.wakes = wakes; this.boats = []; this.t = 0; this.spawnT = 0; this.id = 0;
    this.mats = new Map();
  }
  spawn(cam) {
    if (!this.lanes.length) return;
    const li = Math.floor(Math.random() * this.lanes.length), P = this.lanes[li];
    // il punto della rotta più vicino a chi guarda, poi un po' avanti o indietro (fuori vista se possibile)
    let bi = 0, bd = 1e18; for (let i = 0; i < P.length; i++) { const d = Math.hypot(P[i][0] - cam.x, P[i][1] - cam.z); if (d < bd) { bd = d; bi = i; } }
    if (bd > 1400) return;
    const i = clamp(bi + (Math.random() < 0.5 ? -2 : 2) + Math.floor(Math.random() * 3 - 1), 0, P.length - 2), dir = Math.random() < 0.5 ? 1 : -1;
    const k = ['motoscafo', 'cabinato', 'gommone', 'motoscafo', 'gozzo', 'acquascooter', 'cabinato'][Math.floor(Math.random() * 7)];
    const spd = { motoscafo: 15, cabinato: 9, gommone: 13, gozzo: 4.5, acquascooter: 14 }[k] * (0.8 + Math.random() * 0.35);
    const mat = carMaterial(); mat.side = THREE.DoubleSide; mat.needsUpdate = true; mat.userData.u.uShell.value = 0; mat.userData.u.uPaint.value.setHex(boatColor(k, Math.floor(Math.random() * 8)));
    const g = new THREE.Mesh(boatGeo(k, true), mat); g.castShadow = true; this.scene.add(g);
    const off = (Math.random() - 0.5) * 120, [x, z] = P[i];
    this.boats.push({ g, mat, k, lane: li, i: dir > 0 ? i + 1 : i, dir, off, x, z, yaw: 0, spd, u: spd, id: 'sea' + (this.id++), L: BOAT_SHAPES[k].L, W: BOAT_SHAPES[k].W * 2 });
  }
  update(dt, cam, world) {
    this.t += dt;
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 4; if (this.boats.length < 5) { this.spawn(cam); world.cambi++; } }
    for (let n = this.boats.length - 1; n >= 0; n--) {
      const b = this.boats[n], P = this.lanes[b.lane];
      const d = Math.hypot(b.x - cam.x, b.z - cam.z);
      if (d > 1700) { this.scene.remove(b.g); freeCarMat(b.mat); this.boats.splice(n, 1); world.cambi++; continue; }
      // bersaglio: il punto della rotta, scostato di lato
      const p = P[b.i], q = P[clamp(b.i - b.dir, 0, P.length - 1)], ex = p[0] - q[0], ez = p[1] - q[1], el = Math.hypot(ex, ez) || 1;
      const tx = p[0] + ez / el * b.off, tz = p[1] - ex / el * b.off;
      if (Math.hypot(tx - b.x, tz - b.z) < 40) { b.i += b.dir; if (b.i < 0 || b.i >= P.length) { b.dir = -b.dir; b.i = clamp(b.i + 2 * b.dir, 0, P.length - 1); } }
      let want = Math.atan2(tx - b.x, tz - b.z);
      // davanti c'è terra (o un molo)? si scansa
      if (world.tileAt(b.x, b.z)) { const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); if (world.groundAt(b.x + fx * 40, b.z + fz * 40) > -1.5) want = b.yaw + 0.8; }
      let da = want - b.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); const r = clamp(da, -0.35 * dt, 0.35 * dt); b.yaw += r;
      b.u += (b.spd * (1 - Math.min(0.6, Math.abs(da))) - b.u) * Math.min(1, dt * 0.5);
      b.x += Math.sin(b.yaw) * b.u * dt; b.z += Math.cos(b.yaw) * b.u * dt;
      const w = seaWave(b.x, b.z, this.t), fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), plane = b.k !== 'gozzo' && b.k !== 'cabinato' ? clamp((b.u - 5) / 6, 0, 1) : 0;
      b.g.position.set(b.x, w[0] + plane * 0.08, b.z); b.g.rotation.set(0, 0, 0); b.g.rotateY(b.yaw); b.g.rotateX(-((w[1] * fx + w[2] * fz) * 0.6 + plane * 0.06)); b.g.rotateZ((w[1] * -fz + w[2] * fx) * 0.6 + r / dt * 0.4);
      if (d < 600) this.wakes.add(b.id, b.x - fx * b.L * 0.45, b.z - fz * b.L * 0.45, b.yaw, b.W * 0.4, clamp(b.u / 12, 0.25, 1), this.t);
    }
  }
  corpi(x0, z0, x1, z1, f) { for (const b of this.boats) f(b); }   // chi vola urta anche queste (gt71): si muovono, quindi tutte, e a ogni passo si guarda dove sono
  // ingombri per gli urti con la mia barca: cerchi lungo l'asse
  colliders() { const out = []; for (const b of this.boats) { const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); for (const o of [-b.L * 0.3, 0, b.L * 0.3]) out.push({ x: b.x + fx * o, z: b.z + fz * o, r: b.W * 0.55, b }); } return out; }
}
