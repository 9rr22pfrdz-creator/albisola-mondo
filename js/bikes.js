// Veicoli a due ruote: scooter e moto, costruiti con pezzi semplici (scudo, pedana, sella, serbatoio, carena, forcella,
// manubrio, ruote) secondo il tipo e le misure del catalogo. Stesso formato dei modelli delle auto: posizione, normale,
// colore e attributo pm (1 vernice, 0 dettagli, 2 faro, 3 fanale), così valgono materiale, istanze, luci e danni.
// Il pilota (casco, giubbotto, braccia sul manubrio) c'è solo nei mezzi del traffico.
import * as THREE from 'three';
import { lin } from './models.js?v=gt44';

const PAINT = '#ffffff', DARK = '#17181a', GREY = '#4a4d52', METAL = '#a9adb2', GLASS = '#2a343c', SEAT = '#151515', LAMP = '#fffbe8', TAIL = '#c01414';
const JACKETS = ['#202327', '#3a4250', '#6b2a24', '#2f4a32', '#c9c4b8', '#1d3557'], HELMETS = ['#e8e8e4', '#151618', '#b81d1d', '#1f4fa0', '#d8b21c'];

// un pezzo: geometria già posizionata, colore, tipo di superficie
function collect() {
  const L = { p: [], n: [], c: [], m: [] };
  L.add = (g, hex, pm = 0) => {
    const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals();
    const p = q.attributes.position.array, n = q.attributes.normal.array, c = lin(hex);
    for (let i = 0; i < p.length; i += 3) { L.p.push(p[i], p[i + 1], p[i + 2]); L.n.push(n[i], n[i + 1], n[i + 2]); L.c.push(c.r, c.g, c.b); L.m.push(pm); }
    if (q !== g) q.dispose(); g.dispose();
  };
  L.raw = (g, dz, dy) => {   // geometria già colorata (le ruote): si copia così com'è
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, m = g.attributes.pm.array;
    for (let i = 0; i < p.length; i += 3) { L.p.push(p[i], p[i + 1] + dy, p[i + 2] + dz); L.n.push(n[i], n[i + 1], n[i + 2]); L.c.push(c[i], c[i + 1], c[i + 2]); L.m.push(m[i / 3]); }
    g.dispose();
  };
  L.geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); g.setAttribute('pm', new THREE.Float32BufferAttribute(L.m, 1)); g.computeBoundingSphere();
    return g;
  };
  return L;
}
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const cyl = (r1, r2, h, seg, x, y, z, rx = 0, rz = 0) => new THREE.CylinderGeometry(r1, r2, h, seg).rotateZ(rz).rotateX(rx).translate(x, y, z);
const blob = (sx, sy, sz, x, y, z, seg = 10) => new THREE.SphereGeometry(1, seg, Math.max(6, seg - 2)).scale(sx, sy, sz).translate(x, y, z);
// asta fra due punti (forcella, telaio, scarico)
function rod(r, a, b, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g;
}

// una ruota centrata nell'origine, asse x
export function bikeWheelGeo(P, hi) {
  const L = collect(), WR = P.wr, tw = P.k === 'naked' || P.k === 'sport' ? 0.17 : P.k === 'maxi' ? 0.14 : 0.11, seg = hi ? 16 : 8;
  L.add(cyl(WR, WR, tw, seg, 0, 0, 0, 0, Math.PI / 2), '#121212');
  if (hi) {
    L.add(cyl(WR * 0.72, WR * 0.72, tw + 0.01, seg, 0, 0, 0, 0, Math.PI / 2), P.k === 'scooter' || P.k === 'vintage' ? METAL : '#2a2c30');
    L.add(cyl(WR * 0.22, WR * 0.22, tw + 0.04, 8, 0, 0, 0, 0, Math.PI / 2), METAL);
    if (P.k !== 'scooter' && P.k !== 'vintage') for (let k = 0; k < 5; k++) L.add(box(0.025, WR * 0.55, 0.03, 0, WR * 0.36, 0).rotateX(k / 5 * Math.PI * 2), '#2a2c30');
    if (P.k === 'naked' || P.k === 'sport' || P.k === 'enduro') L.add(cyl(WR * 0.6, WR * 0.6, 0.012, seg, tw / 2 + 0.01, 0, 0, 0, Math.PI / 2), '#8b8f95');   // disco del freno
  }
  return L.geo();
}

// il veicolo: telaio e carrozzeria; wheels = ruote comprese (modelli fermi e traffico); rider = pilota (traffico)
export function bikeModelGeo(P, hi, wheels = true, rider = null) {
  const L = collect(), F = P.L / 2, zF = F - P.fa, zR = -F + P.ra, WR = P.wr, k = P.k, s = hi ? 12 : 6;
  const A = (g, hex, pm) => L.add(g, hex, pm);
  if (wheels) for (const z of [zF, zR]) L.raw(bikeWheelGeo(P, hi), z, WR);
  if (k === 'scooter' || k === 'vintage' || k === 'maxi') {
    const maxi = k === 'maxi', vin = k === 'vintage', bw = maxi ? 0.46 : 0.36;
    // pedana, scudo, sterzo
    const sh = zF - WR * 0.75, zm = 0.05 + (maxi ? 0.05 : 0), zb = -F + 0.06;   // scudo, inizio della scocca, coda
    A(box(bw * 0.9, 0.07, sh - zm, 0, 0.3, (sh + zm) / 2), maxi ? PAINT : DARK, maxi ? 1 : 0);      // pedana
    A(box(bw, maxi ? 0.62 : 0.56, 0.07, 0, 0.62, sh, -0.22), PAINT, 1);                        // scudo
    A(blob(bw * 0.42, 0.2, 0.12, 0, 0.84, sh + 0.05, s), PAINT, 1);                                // muso
    A(blob(WR * 0.75, 0.09, WR * 1.05, 0, WR * 2 + 0.05, zF, s), PAINT, 1);                          // parafango
    A(rod(0.03, [0, WR, zF], [0, 1.0, sh + 0.1]), GREY);
    A(box(maxi ? 0.7 : 0.62, 0.05, 0.06, 0, 1.06, sh + 0.02), DARK);                                  // manubrio
    A(box(0.18, 0.12, 0.1, 0, 1.04, sh + 0.08), PAINT, 1);                                            // coprimanubrio
    A(blob(0.07, 0.055, 0.03, 0, 1.03, sh + 0.14, 8), LAMP, 2);                                       // faro
    if (maxi) A(box(0.42, 0.34, 0.025, 0, 1.28, sh - 0.02, -0.45), GLASS);                            // parabrezza
    // scocca dietro, sella, fanale, scarico
    const len = zm - zb, zc = (zm + zb) / 2;
    A(blob(bw * (vin ? 0.66 : 0.52), vin ? 0.25 : 0.2, len * 0.55, 0, vin ? 0.52 : 0.58, zc, s), PAINT, 1);   // fianchi e motore
    A(box(bw * 0.8, 0.16, len * 0.92, 0, 0.66, zc - 0.02), PAINT, 1);
    A(box(bw * 0.72, 0.1, len * 0.74, 0, 0.79, zc + 0.02), SEAT);
    if (maxi) A(box(bw * 0.7, 0.14, 0.12, 0, 0.88, zb + 0.15), SEAT);                               // schienalino
    A(box(0.16, 0.06, 0.03, 0, 0.66, zR - 0.08), TAIL, 3);
    A(rod(0.035, [0.13, 0.25, zR + 0.15], [0.16, 0.32, zR - 0.18]), METAL);
    if (!maxi && !vin) A(box(0.36, 0.05, 0.3, 0, 0.88, zR - 0.02), DARK);                           // portapacchi
  } else {
    const sp = k === 'sport', en = k === 'enduro';
    const hy = en ? 1.12 : sp ? 0.96 : 1.04, top = en ? 0.98 : 0.92;
    // forcella e manubrio
    const hz = zF - 0.22;
    L.add(rod(0.03, [0.08, WR, zF], [0.08, hy, hz]), METAL); L.add(rod(0.03, [-0.08, WR, zF], [-0.08, hy, hz]), METAL);
    A(box(sp ? 0.56 : 0.72, 0.04, 0.05, 0, hy + (sp ? -0.04 : 0.06), hz - 0.04), DARK);
    A(blob(WR * 0.55, 0.05, WR * 0.9, 0, WR * 2 + (en ? 0.18 : 0.04), zF, s), en ? PAINT : DARK, en ? 1 : 0);   // parafango
    // motore, telaio, serbatoio, sella, coda
    A(box(0.32, 0.38, 0.46, 0, 0.52, 0.12), GREY);
    A(box(0.26, 0.1, 0.3, 0, 0.36, 0.14), '#2a2c30');
    A(rod(0.035, [0, top - 0.06, zF - 0.3], [0, 0.62, zR + 0.15], 6), '#2a2c30');
    A(rod(0.03, [0.12, WR, zR], [0.12, 0.45, 0.0]), '#2a2c30'); A(rod(0.03, [-0.12, WR, zR], [-0.12, 0.45, 0.0]), '#2a2c30');   // forcellone
    A(blob(0.17, 0.15, 0.32, 0, top - 0.01, 0.2, s), PAINT, 1); A(box(0.26, 0.14, 0.42, 0, top - 0.08, 0.2), PAINT, 1);   // serbatoio
    A(box(0.26, 0.08, 0.5, 0, top - 0.05, -0.3), SEAT);                                                // sella
    A(box(0.2, 0.1, 0.36, 0, top + 0.01, zR + 0.1, -0.12), PAINT, 1);                                  // codino
    A(box(0.12, 0.04, 0.03, 0, top + 0.02, zR - 0.13), TAIL, 3);
    A(rod(0.05, [0.17, 0.4, 0.05], [0.19, sp ? 0.75 : 0.5, zR - 0.05], 8), METAL);                    // scarico
    if (sp) {   // carena e cupolino
      A(blob(0.24, 0.3, 0.42, 0, 0.72, zF - 0.42, s), PAINT, 1);
      A(box(0.28, 0.2, 0.02, 0, 1.02, zF - 0.32, -0.8), GLASS);
      A(blob(0.09, 0.04, 0.03, 0.07, 0.84, zF - 0.05, 8), LAMP, 2); A(blob(0.09, 0.04, 0.03, -0.07, 0.84, zF - 0.05, 8), LAMP, 2);
    } else {
      A(cyl(0.085, 0.085, 0.09, s, 0, hy - 0.08, hz + 0.1, Math.PI / 2), DARK);
      A(cyl(0.075, 0.075, 0.02, s, 0, hy - 0.08, hz + 0.155, Math.PI / 2), LAMP, 2);
      if (en) A(box(0.18, 0.22, 0.04, 0, hy - 0.05, hz + 0.16, -0.25), PAINT, 1);                      // tabella
    }
    if (en) A(box(0.16, 0.03, 0.42, 0, 0.98, zR - 0.02, -0.1), PAINT, 1);
  }
  if (rider) addRider(L, P, rider);
  return L.geo();
}

// il pilota seduto, con casco; colori scelti da un numero (sempre gli stessi per lo stesso veicolo)
function addRider(L, P, h) {
  const k = P.k, sp = k === 'sport', scoot = k === 'scooter' || k === 'vintage' || k === 'maxi', F = P.L / 2;
  const jacket = JACKETS[h % JACKETS.length], helmet = HELMETS[(h >> 3) % HELMETS.length], pants = '#2b3140';
  const seatY = scoot ? 0.86 : P.k === 'enduro' ? 0.98 : 0.92, seatZ = scoot ? -0.25 : -0.22, lean = sp ? 0.75 : scoot ? 0.08 : 0.3;
  const hip = new THREE.Vector3(0, seatY + 0.08, seatZ), up = new THREE.Vector3(0, Math.cos(lean), Math.sin(lean));
  const at = (d) => hip.clone().addScaledVector(up, d);
  const c = at(0.28), sh = at(0.5), hd = at(0.72);
  L.add(box(0.36, 0.2, 0.22, hip.x, hip.y, hip.z), pants);
  L.add(box(0.4, 0.44, 0.24, c.x, c.y, c.z, lean), jacket);
  L.add(blob(0.15, 0.16, 0.17, hd.x, hd.y, hd.z + 0.02, 10), helmet);
  L.add(box(0.22, 0.07, 0.02, hd.x, hd.y + 0.01, hd.z + 0.17), '#101215');                           // visiera
  // braccia verso il manubrio
  const bar = new THREE.Vector3(0, scoot ? 1.06 : sp ? 0.92 : 1.1, scoot ? F - P.fa - P.wr * 0.75 + 0.02 : F - P.fa - 0.26);
  for (const sx of [-1, 1]) {
    L.add(rod(0.05, [sx * 0.22, sh.y, sh.z], [sx * (sp ? 0.25 : 0.3), bar.y, bar.z], 6), jacket);
    // gambe: coscia avanti, polpaccio giù verso la pedana
    const knee = [sx * 0.17, seatY - (scoot ? 0.02 : 0.12), seatZ + (scoot ? 0.42 : 0.36)], foot = [sx * 0.15, scoot ? 0.36 : 0.42, seatZ + (scoot ? 0.5 : 0.16)];
    L.add(rod(0.07, [sx * 0.1, hip.y - 0.04, hip.z], knee, 6), pants); L.add(rod(0.06, knee, foot, 6), pants);
    L.add(box(0.1, 0.08, 0.22, foot[0], foot[1] - 0.02, foot[2] + 0.05), '#1a1a1a');
  }
}
