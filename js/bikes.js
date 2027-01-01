// Veicoli a due ruote: scooter e moto, costruiti con pezzi semplici (scudo, pedana, sella, serbatoio, carena, forcella,
// manubrio, ruote) secondo il tipo e le misure del catalogo. Stesso formato dei modelli delle auto: posizione, normale,
// colore e attributo pm (1 vernice, 0 dettagli, 2 faro, 3 fanale), così valgono materiale, istanze, luci e danni.
// Il pilota (casco, giubbotto, braccia sul manubrio) c'è solo nei mezzi del traffico.
import * as THREE from 'three';
import { lin } from './models.js?v=gt101';
import { segnaRuota } from './ruote.js?v=gt101';

const PAINT = '#ffffff', DARK = '#17181a', GREY = '#4a4d52', METAL = '#a9adb2', GLASS = '#2a343c', SEAT = '#151515', LAMP = '#fffbe8', TAIL = '#c01414';
const JACKETS = ['#202327', '#3a4250', '#6b2a24', '#2f4a32', '#c9c4b8', '#1d3557'], HELMETS = ['#e8e8e4', '#151618', '#b81d1d', '#1f4fa0', '#d8b21c'];

// un pezzo: geometria già posizionata, colore, tipo di superficie
function collect() {
  const L = { p: [], n: [], c: [], m: [], giri: [] };
  L.add = (g, hex, pm = 0) => {
    if (!g.attributes.normal) g.computeVertexNormals(); const q = g.index ? g.toNonIndexed() : g;   // (gt62) i tondi restano lisci, gli spigoli dei box vivi
    const p = q.attributes.position.array, n = q.attributes.normal.array, c = lin(hex);
    for (let i = 0; i < p.length; i += 3) { L.p.push(p[i], p[i + 1], p[i + 2]); L.n.push(n[i], n[i + 1], n[i + 2]); L.c.push(c.r, c.g, c.b); L.m.push(pm); }
    if (q !== g) q.dispose(); g.dispose();
  };
  L.ruota = (g, dz, dy) => { const a = L.m.length; L.raw(g, dz, dy); L.giri.push([a, L.m.length, 0, dy, dz]); };   // gira attorno al suo centro (js/ruote.js)
  L.raw = (g, dz, dy) => {   // geometria già colorata (ruote, pedivelle): si copia così com'è
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, m = g.attributes.pm.array;
    for (let i = 0; i < p.length; i += 3) { L.p.push(p[i], p[i + 1] + dy, p[i + 2] + dz); L.n.push(n[i], n[i + 1], n[i + 2]); L.c.push(c[i], c[i + 1], c[i + 2]); L.m.push(m[i / 3]); }
    g.dispose();
  };
  L.geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); g.setAttribute('pm', new THREE.Float32BufferAttribute(L.m, 1)); g.computeBoundingSphere();
    if (L.giri.length) { g.userData.ruota = new Int16Array(L.m.length * 4); for (const q of L.giri) segnaRuota(g.userData.ruota, ...q); }
    return g;
  };
  return L;
}
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const cyl = (r1, r2, h, seg, x, y, z, rx = 0, rz = 0) => new THREE.CylinderGeometry(r1, r2, h, seg).rotateZ(rz).rotateX(rx).translate(x, y, z);
const blob = (sx, sy, sz, x, y, z, seg = 10) => new THREE.SphereGeometry(1, seg, Math.max(6, seg - 2)).scale(sx, sy, sz).translate(x, y, z);
// guscio (gt62): sezioni [z, quota, mezza larghezza, mezza altezza, (squadrata: 2 = ellisse, 4 = quasi un rettangolo)] da dietro in avanti,
// lisce fra l'una e l'altra; h = quanto si stringe sopra. Serbatoi, selle, code e scocche
function guscio(S, n = 10, h = 0) {
  const P = [], I = [], m = S.length;
  for (const [z, y, a, b, e = 2.6] of S) for (let q = 0; q < n; q++) { const t = (q + 0.5) / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), v = Math.sign(s) * Math.abs(s) ** (2 / e); P.push(a * Math.sign(c) * Math.abs(c) ** (2 / e) * (1 - h * Math.max(0, v)), y + b * v, z); }
  for (let i = 0; i + 1 < m; i++) for (let q = 0; q < n; q++) { const a = i * n + q, b = i * n + (q + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
  for (const [i, v] of [[0, 0], [m - 1, 1]]) { const c = P.length / 3; P.push(0, S[i][1], S[i][0]); for (let q = 0; q < n; q++) { const a = i * n + q, b = i * n + (q + 1) % n; v ? I.push(c, a, b) : I.push(c, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// asta fra due punti (forcella, telaio, scarico)
function rod(r, a, b, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g;
}

// larghezza del battistrada
export const largoGomma = (P) => (P.bici ? 0.04 : P.k === 'naked' || P.k === 'sport' ? 0.17 : P.k === 'maxi' ? 0.14 : 0.11);
// centro delle manopole nello spazio del mezzo (lato +x), le stesse misure del manubrio qui sotto
export function manopole(P) {
  const zF = P.L / 2 - P.fa, k = P.k, sp = k === 'sport'; if (k === 'scooter' || k === 'vintage' || k === 'maxi') return [k === 'maxi' ? 0.3 : 0.26, 1.06, zF - P.wr * 0.75 - 0.05];
  return [sp ? 0.235 : 0.315, k === 'enduro' ? 1.18 : sp ? 0.92 : 1.1, zF - 0.22 - (sp ? 0.043 : 0.088)];
}
// una ruota centrata nell'origine, asse x
export function bikeWheelGeo(P, hi) {
  if (P.bici) return biciWheelGeo(P, hi);
  const L = collect(), WR = P.wr, tw = largoGomma(P), seg = hi ? 16 : 8;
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
  if (P.bici) return biciGeo(P, hi, wheels, rider);
  const L = collect(), F = P.L / 2, zF = F - P.fa, zR = -F + P.ra, WR = P.wr, k = P.k, s = hi ? 12 : 6;
  const A = (g, hex, pm) => L.add(g, hex, pm);
  if (wheels) for (const z of [zF, zR]) L.ruota(bikeWheelGeo(P, hi), z, WR);
  const n = hi ? 10 : 6;
  if (k === 'scooter' || k === 'vintage' || k === 'maxi') {
    const maxi = k === 'maxi', vin = k === 'vintage', bw = maxi ? 0.23 : 0.18;
    const sh = zF - WR * 0.75, zm = 0.05 + (maxi ? 0.05 : 0), zb = -F + 0.06;   // scudo, inizio della scocca, coda
    A(guscio([[zm - 0.06, 0.3, bw * 0.85, 0.05, 5], [sh - 0.06, 0.3, bw * 0.95, 0.05, 5], [sh + 0.02, 0.36, bw * 0.7, 0.06, 4]], n), maxi ? PAINT : DARK, maxi ? 1 : 0);   // pedana
    // scudo: una lama curva che sale verso il manubrio, col muso davanti
    A(guscio([[-0.4, 0, bw * 0.62, 0.05, 3], [-0.2, 0.012, bw * 1.02, 0.055, 3], [0.08, 0.02, bw * 1.05, 0.06, 3], [0.26, 0, bw * 0.6, 0.05, 3]], n).rotateX(-Math.PI / 2 - 0.2).translate(0, maxi ? 0.72 : 0.69, sh), PAINT, 1);
    A(guscio([[sh - 0.02, 0.8, bw * 0.75, 0.2, 2.4], [sh + 0.09, 0.76, bw * 0.6, 0.17, 2.4], [sh + (maxi ? 0.2 : 0.14), 0.7, bw * 0.3, 0.08, 2]], n), PAINT, 1);   // muso
    A(guscio([[zF - WR * 1.05, WR * 1.72, 0.05, 0.03, 2], [zF - WR * 0.55, WR * 2.06, 0.085, 0.045, 2], [zF + WR * 0.2, WR * 2.2, 0.085, 0.045, 2], [zF + WR * 0.95, WR * 1.8, 0.05, 0.03, 2]], hi ? 8 : 5), PAINT, 1);   // parafango
    for (const x of [-0.075, 0.075]) A(rod(0.02, [x, WR, zF], [x * 0.7, 0.62, sh + 0.04]), GREY);
    A(rod(0.016, [-(maxi ? 0.35 : 0.31), 1.05, sh - 0.05], [maxi ? 0.35 : 0.31, 1.05, sh - 0.05], hi ? 6 : 4), DARK);   // manubrio e manopole
    A(guscio([[sh - 0.1, 1.03, 0.07, 0.04], [sh + 0.02, 1.03, 0.13, 0.075], [sh + 0.13, 1.02, 0.08, 0.055, 2]], n), PAINT, 1);   // coprimanubrio
    A(blob(0.065, 0.05, 0.03, 0, 1.025, sh + 0.13, 8), LAMP, 2);                                       // faro
    if (maxi || !vin) A(guscio([[-0.17, 0, 0.13, 0.008, 5], [0.05, 0.012, 0.19, 0.008, 5], [0.17, 0.01, 0.12, 0.008, 3]], n).rotateX(-Math.PI / 2 + 0.42).translate(0, maxi ? 1.27 : 1.18, sh - 0.01), GLASS);   // parabrezza
    if (hi) for (const x of [-1, 1]) { A(rod(0.007, [x * 0.24, 1.05, sh - 0.04], [x * 0.3, 1.24, sh - 0.02], 4), DARK); A(blob(0.055, 0.035, 0.012, x * 0.31, 1.26, sh - 0.02, 8), DARK); }   // specchietti
    // scocca dietro: una goccia sola, coi fianchi larghi; sella a due posti, fanale, scarico
    const len = zm - zb, Z = (t) => zb + len * t, hs = vin ? 0.02 : 0;
    A(guscio([[Z(-0.02), 0.72, bw * 0.3, 0.05, 2.2], [Z(0.14), 0.66, bw * 0.74, 0.14, 2.4], [Z(0.42), 0.58, bw * (vin ? 1.12 : 0.98), 0.2 + hs, 2.5], [Z(0.74), 0.55, bw * (vin ? 1.0 : 0.88), 0.21 + hs, 2.7], [Z(1.02), 0.5, bw * 0.6, 0.18, 3]], n, 0.14), PAINT, 1);
    A(guscio([[Z(0.02), 0.81, bw * 0.42, 0.035, 2.4], [Z(0.16), 0.83, bw * 0.74, 0.055], [Z(0.42), 0.82, bw * 0.8, 0.055], [Z(0.62), 0.785, bw * 0.74, 0.05], [Z(0.98), 0.775, bw * 0.42, 0.04, 2.3]], n, 0.12), SEAT);
    A(guscio([[zR - 0.14, WR + 0.02, 0.06, 0.07], [zR + 0.12, WR + 0.04, 0.08, 0.1], [zR + 0.36, WR + 0.1, 0.07, 0.09]], hi ? 8 : 5).translate(-0.1, 0, 0), GREY);   // motore e trasmissione
    if (maxi) A(guscio([[zb + 0.02, 0.96, 0.05, 0.02], [zb + 0.1, 0.94, 0.13, 0.06], [zb + 0.16, 0.92, 0.1, 0.03]], n), SEAT);   // schienalino
    A(guscio([[Z(-0.04), 0.7, 0.05, 0.025], [Z(0.03), 0.7, 0.09, 0.035]], n), TAIL, 3);
    A(rod(0.045, [0.13, 0.27, zR + 0.2], [0.16, 0.34, zR - 0.18], hi ? 8 : 5), METAL);
    if (!maxi && !vin) A(guscio([[zb - 0.06, 0.92, 0.12, 0.09, 3.2], [zb + 0.1, 0.94, 0.17, 0.13, 3.2], [zb + 0.24, 0.93, 0.13, 0.1, 3]], n), DARK);   // bauletto
    if (vin && hi) A(cyl(WR, WR, 0.07, 14, 0, 0.62, sh - 0.12, 0, Math.PI / 2).rotateY(0), '#141414');   // ruota di scorta dietro lo scudo
  } else {
    const sp = k === 'sport', en = k === 'enduro';
    const hy = en ? 1.12 : sp ? 0.96 : 1.04, top = en ? 0.98 : 0.92;
    // forcella e manubrio
    const hz = zF - 0.22, by = hy + (sp ? -0.04 : 0.06);
    for (const x of [0.08, -0.08]) { A(rod(0.027, [x, WR, zF], [x, hy, hz], hi ? 8 : 5), METAL); if (hi) A(rod(0.036, [x, WR - 0.02, zF], [x, WR + (hy - WR) * 0.42, zF - 0.092], 8), sp ? '#b08a3a' : DARK); }
    for (const x of [-1, 1]) { A(rod(0.014, [0, by - 0.02, hz], [x * (sp ? 0.28 : 0.36), by, hz - (sp ? 0.05 : 0.1)], 5), DARK); if (hi) { A(rod(0.02, [x * (sp ? 0.18 : 0.26), by, hz - (sp ? 0.035 : 0.07)], [x * (sp ? 0.29 : 0.37), by, hz - (sp ? 0.055 : 0.105)], 6), '#0e0e0f'); if (!en) { A(rod(0.006, [x * 0.24, by, hz - 0.06], [x * 0.3, by + 0.17, hz - 0.04], 4), DARK); A(blob(0.055, 0.032, 0.012, x * 0.31, by + 0.19, hz - 0.04, 8), DARK); } } }
    const pf = en ? 0.16 : 0.03; A(guscio([[zF - WR * 0.85, WR * 1.72 + pf, 0.05, 0.02, 2], [zF - WR * 0.3, WR * 2.02 + pf, 0.085, 0.03, 2], [zF + WR * 0.4, WR * 1.98 + pf, 0.08, 0.03, 2], [zF + WR * 0.95, WR * 1.7 + pf * 1.6, 0.04, 0.02, 2]], hi ? 8 : 5), en ? PAINT : DARK, en ? 1 : 0);   // parafango
    // motore: carter basso, cilindri inclinati con le alette, radiatore
    A(guscio([[-0.18, 0.44, 0.12, 0.11, 3], [0, 0.43, 0.17, 0.14, 3], [0.24, 0.42, 0.16, 0.13, 3], [0.38, 0.45, 0.1, 0.08, 3]], n), '#3a3d42');
    if (hi) { for (let q = 0; q < 5; q++) A(box(0.25 - q * 0.008, 0.028, 0.24, 0, 0.57 + q * 0.045, 0.17 + q * 0.018, 0.35), q % 2 ? METAL : '#6d7177'); A(cyl(0.1, 0.1, 0.05, 12, 0.16, 0.43, -0.02, 0, Math.PI / 2), METAL); A(cyl(0.1, 0.1, 0.05, 12, -0.16, 0.43, -0.02, 0, Math.PI / 2), '#55595f'); }
    else A(box(0.25, 0.24, 0.24, 0, 0.66, 0.2, 0.35), GREY);
    for (const x of [-1, 1]) { A(rod(0.022, [x * 0.05, hy - 0.12, hz - 0.02], [x * 0.13, 0.66, -0.1], 5), '#2a2c30'); A(rod(0.026, [x * 0.11, WR, zR], [x * 0.12, 0.46, -0.12], 6), '#2a2c30'); A(rod(0.016, [x * 0.12, 0.62, -0.12], [x * 0.09, top - 0.05, zR + 0.1], 5), '#2a2c30'); }   // telaio, forcellone, telaietto
    if (hi) A(rod(0.03, [0, 0.46, zR + 0.22], [0, top - 0.14, zR + 0.36], 8), '#b03a2a');                 // ammortizzatore
    // serbatoio a goccia, con l'incavo per le ginocchia; sella lunga, codino che sale
    A(guscio([[-0.12, top - 0.05, 0.075, 0.06, 2.4], [0.02, top - 0.01, 0.12, 0.1, 2.5], [0.18, top + 0.03, 0.175, 0.135, 2.6], [0.34, top + 0.03, 0.185, 0.13, 2.6], [0.48, top - 0.01, 0.1, 0.075, 2.3]], n, 0.3), PAINT, 1);
    if (hi) A(cyl(0.035, 0.035, 0.012, 10, 0, top + 0.168, 0.24), METAL);
    A(guscio([[zR + 0.04, top + 0.05, 0.075, 0.03, 2.4], [zR + 0.2, top + 0.03, 0.115, 0.045], [zR + 0.42, top - 0.02, 0.14, 0.05], [-0.06, top - 0.02, 0.09, 0.045, 2.3]], n, 0.15), SEAT);
    A(guscio([[zR - 0.17, top + 0.05, 0.03, 0.02, 2.2], [zR - 0.02, top + 0.005, 0.08, 0.05], [zR + 0.24, top - 0.07, 0.11, 0.06], [0.0, top - 0.12, 0.1, 0.05]], n), PAINT, 1);   // codino e fianchetti
    A(guscio([[zR - 0.185, top + 0.045, 0.03, 0.014], [zR - 0.13, top + 0.04, 0.055, 0.022]], hi ? 8 : 5), TAIL, 3);
    A(guscio([[zR - 0.3, top - 0.2, 0.06, 0.012], [zR - 0.06, top - 0.06, 0.05, 0.02]], 5), DARK);       // portatarga
    if (hi) for (const x of [-0.06, 0.06]) A(rod(0.02, [x, 0.6, 0.32], [x * 1.6, 0.32, 0.24], 6), METAL);   // collettori
    A(rod(0.026, [0.1, 0.32, 0.2], [0.17, 0.36, -0.2], 6), METAL); A(rod(sp ? 0.05 : 0.056, [0.17, 0.38, -0.18], [0.2, sp ? 0.72 : 0.55, zR - 0.08], hi ? 10 : 6), en ? METAL : '#54585e');   // scarico
    if (sp) {   // carena e cupolino
      for (const x of [-1, 1]) A(guscio([[-0.1, 0.52, 0.02, 0.16, 3], [0.16, 0.6, 0.035, 0.27, 3], [0.42, 0.7, 0.035, 0.24, 3], [zF - 0.2, 0.84, 0.02, 0.1, 2.4]], n).translate(x * 0.18, 0, 0), PAINT, 1);
      A(guscio([[zF - 0.46, 0.9, 0.2, 0.11, 2.6], [zF - 0.2, 0.86, 0.17, 0.12, 2.4], [zF - 0.02, 0.79, 0.07, 0.05, 2]], n), PAINT, 1);
      A(guscio([[-0.16, 0, 0.13, 0.01, 4], [0.02, 0.02, 0.12, 0.01, 4], [0.14, 0, 0.06, 0.008, 3]], n).rotateX(-0.75).translate(0, 1.03, zF - 0.33), GLASS);
      A(blob(0.05, 0.026, 0.02, 0.075, 0.845, zF - 0.09, 8), LAMP, 2); A(blob(0.05, 0.026, 0.02, -0.075, 0.845, zF - 0.09, 8), LAMP, 2);
    } else {
      A(guscio([[hz + 0.0, hy - 0.08, 0.05, 0.05, 2], [hz + 0.08, hy - 0.08, 0.09, 0.09, 2], [hz + 0.14, hy - 0.08, 0.092, 0.092, 2]], n), en ? PAINT : DARK, en ? 1 : 0);
      A(cyl(0.078, 0.078, 0.016, hi ? 12 : 6, 0, hy - 0.08, hz + 0.145, Math.PI / 2), LAMP, 2);
      if (en) A(guscio([[-0.12, 0, 0.09, 0.012, 3], [0.12, 0, 0.07, 0.012, 3]], n).rotateX(-Math.PI / 2 + 0.25).translate(0, hy + 0.05, hz + 0.11), PAINT, 1);   // mascherina
      else if (hi) A(blob(0.05, 0.04, 0.05, 0, hy + 0.04, hz + 0.03, 8), DARK);                         // strumenti
    }
  }
  if (rider) addRider(L, P, rider);
  return L.geo();
}

// colori del pilota cotto nei mezzi del traffico (vehTraffic usa h = i * 7 + 3, i = veicolo del catalogo): chi prende il suo
// posto in carne e ossa (js/occupants.js) si veste uguale
export function riderLook(i, P) { const h = i * 7 + 3; if (P && P.bici) return cyclistLook(P, h); return { jacket: JACKETS[h % JACKETS.length], helmet: HELMETS[(h >> 3) % HELMETS.length], pants: '#2b3140' }; }
// PILOTI.cotto(P, C, h) → { n, pos, nor, col } (js/figura.js, pilota): i corpi nuovi, quando ci sono; senza, quelli a blocchi qui sotto
export const PILOTI = { cotto: null };
function cotto(L, P, h) {
  const G = PILOTI.cotto && PILOTI.cotto(P, riderLook((h - 3) / 7, P), h); if (!G) return false;
  for (let i = 0; i < G.n * 3; i++) { L.p.push(G.pos[i]); L.n.push(G.nor[i]); L.c.push(G.col[i]); } for (let i = 0; i < G.n; i++) L.m.push(0); return true;
}
// il pilota seduto, con casco; colori scelti da un numero (sempre gli stessi per lo stesso veicolo)
function addRider(L, P, h) {
  if (cotto(L, P, h)) return;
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

// ---------------------------------------------------------------- biciclette (gt46)
// Bici da città (telaio basso, manubrio all'indietro, parafanghi, portapacchi, cestino), da corsa (telaio sottile, manubrio
// a corna, ruote strette) e mountain bike (gomme grosse, forcella ammortizzata, manubrio dritto). Telaio a tubi, ruote a raggi,
// pedivelle a parte (girano con la pedalata). Le misure (biciDims) servono anche a chi pedala: anca, pedali, manopole.
// Per tipo: movimento centrale (bb quota, cs distanza dall'asse dietro), sella (sa angolo del tubo, ls lunghezza dal movimento),
// sterzo (ha angolo, off avanzamento della forcella, ht quota in cima, hl lunghezza), lean busto, r raggio dei tubi, tire sezione
const BK = {
  city: { bb: 0.28, cs: 0.45, sa: 1.22, ls: 0.62, ha: 1.2, off: 0.05, ht: 0.98, hl: 0.24, lean: 0.18, r: 0.019, tire: 0.021 },
  road: { bb: 0.27, cs: 0.41, sa: 1.27, ls: 0.64, ha: 1.27, off: 0.045, ht: 0.9, hl: 0.15, lean: 0.7, r: 0.016, tire: 0.013 },
  mtb: { bb: 0.31, cs: 0.43, sa: 1.27, ls: 0.62, ha: 1.19, off: 0.044, ht: 0.98, hl: 0.13, lean: 0.6, r: 0.022, tire: 0.031 },
};
export const CRANK = 0.17;   // lunghezza delle pedivelle
export function biciDims(P) {
  if (P._bd) return P._bd;
  const T = BK[P.k] || BK.city, F = P.L / 2, zF = F - P.fa, zR = -F + P.ra, wr = P.wr;
  const yB = T.bb, zB = zR + T.cs, sy = yB + T.ls * Math.sin(T.sa), sz = zB - T.ls * Math.cos(T.sa);
  const hz = zF - T.off - (T.ht - wr) / Math.tan(T.ha), hb = [T.ht - T.hl * Math.sin(T.ha), hz + T.hl * Math.cos(T.ha)];
  // manubrio: centro (attacco) e manopole
  const bar = P.k === 'road' ? [T.ht + 0.02, hz + 0.1] : P.k === 'city' ? [T.ht + 0.06, hz + 0.03] : [T.ht + 0.01, hz + 0.07];
  const grip = P.k === 'road' ? [0.2, bar[0] + 0.02, bar[1] + 0.05] : P.k === 'city' ? [0.27, bar[0] + 0.02, bar[1] - 0.17] : [0.3, bar[0], bar[1] - 0.01];
  return (P._bd = { T, k: P.k, wr, zF, zR, yB, zB, saddle: [sy, sz], seatZ: sz, hy: sy + 0.095, lean: T.lean, head: [T.ht, hz], hb, bar, grip });
}
// gamba di chi pedala, nel piano del fianco: anca (hy, hz) e piede (py, pz) → [coscia dalla verticale (negativa: avanti), ginocchio]
export function legIK(hy, hz, py, pz) {
  const a = 0.44, b = 0.46, dy = py - hy, dz = pz - hz, D = Math.max(0.2, Math.min(a + b - 0.012, Math.hypot(dy, dz)));
  const f = Math.atan2(-dz, -dy), al = Math.acos(Math.max(-1, Math.min(1, (a * a + D * D - b * b) / (2 * a * D))));
  return [f - al, Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - D * D) / (2 * a * b))))];
}
// punto del pedale (y, z) con la pedivella all'angolo q (0 in alto, π/2 avanti); il piede poggia 3 cm sopra l'asse del pedale
export const pedalAt = (D, q) => [D.yB + CRANK * Math.cos(q) + 0.03, D.zB + CRANK * Math.sin(q)];

function biciWheelGeo(P, hi) {
  const L = collect(), D = biciDims(P), wr = P.wr, tr = D.T.tire, mtb = P.k === 'mtb';
  L.add(new THREE.TorusGeometry(wr - tr, tr, hi ? 6 : 4, hi ? 36 : 16).rotateY(Math.PI / 2), '#1b1b1c');                      // copertone
  if (P.k === 'city') L.add(new THREE.TorusGeometry(wr - tr * 1.25, tr * 0.55, 3, hi ? 36 : 16).rotateY(Math.PI / 2).scale(1.06, 1, 1), '#c9c2b0');   // fianco chiaro
  const rr = wr - tr * 2 - 0.006;
  L.add(new THREE.TorusGeometry(rr, P.k === 'road' ? 0.014 : 0.01, 4, hi ? 36 : 16).rotateY(Math.PI / 2).scale(P.k === 'road' ? 0.9 : 1, 1, 1), mtb ? '#26282b' : P.k === 'road' ? '#1e1f22' : '#b9bdc2');   // cerchio
  L.add(cyl(0.022, 0.022, 0.1, 8, 0, 0, 0, 0, Math.PI / 2), '#8d9197');                                                         // mozzo
  if (hi) {   // raggi: dal mozzo (le due flange) al cerchio, incrociati
    const n = P.k === 'road' ? 18 : 24, hub = 0.026;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, s = k % 2 ? 1 : -1, b = a + s * 0.35;
      L.add(rod(0.0018, [s * 0.034, Math.sin(a) * hub, Math.cos(a) * hub], [0, Math.sin(b) * (rr - 0.008), Math.cos(b) * (rr - 0.008)], 3), '#c3c6cb');
    }
    if (mtb) L.add(cyl(0.075, 0.075, 0.006, 12, -0.05, 0, 0, 0, Math.PI / 2), '#9a9ea4');                                       // disco del freno
  }
  return L.geo();
}
// pedivelle e pedali, centrati sul movimento centrale; ruotano attorno all'asse x (rotation.x = angolo della pedivella di destra, -x)
export function biciCrankGeo(P, hi) {
  const L = collect(), c = P.k === 'mtb' ? '#2a2c30' : '#c6c9ce', pd = '#1a1a1b';
  L.add(cyl(0.016, 0.016, 0.17, 8, 0, 0, 0, 0, Math.PI / 2), c);
  L.add(box(0.014, CRANK + 0.03, 0.034, -0.085, CRANK / 2, 0), c); L.add(box(0.014, CRANK + 0.03, 0.034, 0.085, -CRANK / 2, 0), c);
  L.add(box(0.085, 0.022, 0.07, -0.135, CRANK, 0), pd); L.add(box(0.085, 0.022, 0.07, 0.135, -CRANK, 0), pd);
  if (hi) { L.add(cyl(0.007, 0.007, 0.05, 6, -0.1, CRANK, 0, 0, Math.PI / 2), c); L.add(cyl(0.007, 0.007, 0.05, 6, 0.1, -CRANK, 0, 0, Math.PI / 2), c); }
  return L.geo();
}
export const PH0 = 0.55;   // pedivelle dei modelli fermi e del traffico lontano (il ciclista cotto ha i piedi lì)
function biciGeo(P, hi, wheels, rider) {
  const L = collect(), D = biciDims(P), T = D.T, k = P.k, s = hi ? 10 : 5, wr = P.wr, A = (g, hex, pm = 0) => L.add(g, hex, pm);
  const city = k === 'city', road = k === 'road', mtb = k === 'mtb', r = T.r;
  if (wheels) for (const z of [D.zF, D.zR]) L.ruota(biciWheelGeo(P, hi), z, wr);
  const BB = [0, D.yB, D.zB], H = [0, D.head[0], D.head[1]], HB = [0, D.hb[0], D.hb[1]];
  const along = (q) => [0, D.yB + q * (D.saddle[0] - D.yB), D.zB + q * (D.saddle[1] - D.zB)];   // lungo il tubo della sella
  const ST = along(city ? 0.74 : road ? 0.83 : 0.7), Hs = [0, H[1] - 0.035, H[2] + 0.012], RA = (x) => [x, wr, D.zR];
  const tube = (a, b, rr = r, c = PAINT, pm = 1) => A(rod(rr, a, b, s), c, pm);
  // telaio
  tube(Hs, HB, r * 1.35);                                                                               // sterzo
  tube(HB, [0, D.yB + 0.03, D.zB + 0.03], mtb ? r * 1.35 : r * 1.15);                                  // obliquo
  tube(BB, along(city ? 0.86 : road ? 0.86 : 0.78), r * 1.1);                                           // piantone
  if (city) { const M = [0, D.yB + 0.2, D.zB + 0.2]; tube([0, HB[1] + 0.08, HB[2] - 0.02], M, r); tube(M, [0, D.yB + 0.05, D.zB - 0.02], r); }   // secondo tubo basso (telaio da donna)
  else tube(Hs, ST, r);                                                                                 // orizzontale
  for (const x of [-1, 1]) { tube([x * 0.035, D.yB, D.zB - 0.02], RA(x * 0.065), r * 0.7); tube([x * 0.028, ST[1] - 0.01, ST[2] - 0.01], RA(x * 0.065), r * 0.6); }   // foderi
  // forcella
  if (mtb) for (const x of [-1, 1]) { A(rod(0.019, [x * 0.055, HB[1] - 0.02, HB[2] + 0.01], [x * 0.055, wr + 0.2, D.zF - 0.035], s), METAL); A(rod(0.026, [x * 0.055, wr + 0.24, D.zF - 0.04], [x * 0.055, wr, D.zF], s), '#1d1e21'); }
  else for (const x of [-1, 1]) tube([x * 0.03, HB[1] + 0.01, HB[2]], [x * 0.052, wr, D.zF], r * 0.8);
  if (mtb) A(box(0.13, 0.03, 0.05, 0, HB[1] - 0.02, HB[2] + 0.01), '#1d1e21');
  // reggisella e sella
  A(rod(0.013, along(0.8), [0, D.saddle[0] - 0.02, D.saddle[1]], 6), road ? '#1e1f22' : METAL);
  if (city) A(blob(0.105, 0.04, 0.14, 0, D.saddle[0] - 0.015, D.saddle[1] - 0.01, s), '#5a3a24');
  else { A(blob(0.07, 0.025, 0.15, 0, D.saddle[0] - 0.012, D.saddle[1] + 0.02, s), '#141415'); A(blob(0.045, 0.02, 0.06, 0, D.saddle[0] - 0.01, D.saddle[1] + 0.13, 8), '#141415'); }
  // attacco e manubrio
  const B = D.bar, G = D.grip, by = B[0], bz = B[1];
  A(rod(0.016, Hs, [0, by, bz], 6), road ? '#1e1f22' : '#2c2e31');
  if (road) {   // a corna: parte dritta, leve dei freni, curva in giù e indietro (nastro nero)
    A(rod(0.013, [-0.2, by, bz], [0.2, by, bz], 8), '#1a1a1b');
    for (const x of [-1, 1]) {
      const p0 = [x * 0.2, by, bz], p1 = [x * 0.2, by + 0.005, bz + 0.07], p2 = [x * 0.205, by - 0.07, bz + 0.09], p3 = [x * 0.21, by - 0.14, bz + 0.04], p4 = [x * 0.21, by - 0.13, bz - 0.03];
      for (const [a, b] of [[p0, p1], [p1, p2], [p2, p3], [p3, p4]]) A(rod(0.013, a, b, 6), '#1a1a1b');
      A(box(0.03, 0.05, 0.05, x * 0.2, by + 0.03, bz + 0.07), '#2a2b2e'); A(box(0.018, 0.1, 0.02, x * 0.2, by - 0.03, bz + 0.1, 0.25), '#9a9ea4');   // leva
    }
  } else if (city) {   // all'indietro, manopole di cuoio, campanello
    for (const x of [-1, 1]) { const m = [x * 0.13, by + 0.01, bz + 0.03]; A(rod(0.011, [0, by, bz], m, 6), METAL); A(rod(0.011, m, [x * (G[0] - 0.05), G[1], G[2] + 0.04], 6), METAL); A(rod(0.017, [x * (G[0] - 0.06), G[1], G[2] + 0.05], [x * (G[0] + 0.04), G[1], G[2] - 0.01], 6), '#6b4a2e'); }
    A(cyl(0.025, 0.025, 0.02, 10, 0.1, by + 0.035, bz + 0.03), METAL);
  } else {   // dritto, manopole nere, leve
    A(rod(0.014, [-G[0] - 0.05, by, bz], [G[0] + 0.05, by, bz], 8), '#2a2c30');
    for (const x of [-1, 1]) { A(rod(0.02, [x * (G[0] - 0.05), by, bz], [x * (G[0] + 0.06), by, bz], 8), '#111112'); A(box(0.09, 0.01, 0.02, x * (G[0] - 0.1), by + 0.005, bz + 0.05, 0), '#3a3c40'); }
  }
  // trasmissione: corona, pignoni, catena (dal lato destro, -x)
  A(cyl(0.1, 0.1, 0.008, s + 6, -0.075, D.yB, D.zB, 0, Math.PI / 2), mtb ? '#3a3c40' : '#b4b8bd');
  A(cyl(0.045, 0.045, 0.02, 10, -0.065, wr, D.zR, 0, Math.PI / 2), '#8d9197');
  const dz = D.zB - D.zR;
  A(box(0.012, 0.012, dz, -0.072, (D.yB + 0.1 + wr + 0.045) / 2, (D.zB + D.zR) / 2, Math.atan2(D.yB + 0.1 - wr - 0.045, dz) * -1), '#2b2b2c');
  A(box(0.012, 0.012, dz, -0.072, (D.yB - 0.1 + wr - 0.045) / 2, (D.zB + D.zR) / 2, Math.atan2(D.yB - 0.1 - wr + 0.045, dz) * -1), '#2b2b2c');
  if (wheels) L.raw(biciCrankGeo(P, hi).rotateX(PH0), D.zB, D.yB);
  // il resto per tipo
  if (city) {
    for (const z of [D.zF, D.zR]) A(new THREE.TorusGeometry(wr + 0.03, 0.022, 3, hi ? 18 : 8, Math.PI * 0.62).scale(1, 1, 1).rotateZ(Math.PI * 0.19).rotateY(Math.PI / 2).translate(0, wr, z), PAINT, 1);   // parafanghi
    A(box(0.08, 0.1, 0.5, -0.07, D.yB + 0.06, (D.zB + D.zR) / 2 + 0.02), PAINT, 1);                                                 // copricatena
    const ry = wr + 0.26; A(box(0.15, 0.012, 0.36, 0, ry, D.zR + 0.02), METAL);                                                     // portapacchi
    for (const x of [-1, 1]) { A(rod(0.007, [x * 0.07, ry, D.zR - 0.1], [x * 0.065, wr, D.zR], 4), METAL); A(rod(0.007, [x * 0.07, ry, D.zR + 0.18], [x * 0.03, ST[1] - 0.04, ST[2] - 0.02], 4), METAL); }
    A(box(0.06, 0.035, 0.015, 0, ry - 0.02, D.zR - 0.17), TAIL, 3);
    // cestino di vimini davanti al manubrio, faro sotto
    A(box(0.32, 0.2, 0.24, 0, by - 0.1, bz + 0.2), '#9a7444'); A(box(0.3, 0.02, 0.22, 0, by + 0.005, bz + 0.2), '#7a5a32');
    A(blob(0.045, 0.04, 0.035, 0, by - 0.25, bz + 0.12, 8), LAMP, 2);
    A(rod(0.008, [0.06, D.yB + 0.02, D.zB - 0.04], [0.16, 0.02, D.zB - 0.2], 4), METAL);                                          // cavalletto
  } else if (road) {   // borraccia sul tubo obliquo
    const q = 0.45, p = [0, HB[1] + (D.yB - HB[1]) * q + 0.06, HB[2] + (D.zB - HB[2]) * q - 0.01], a = Math.atan2(HB[2] - D.zB, HB[1] - D.yB);
    A(cyl(0.034, 0.034, 0.19, 8, 0, 0, 0).rotateX(a).translate(p[0], p[1], p[2]), '#e9ebee');
  } else {
    A(box(0.05, 0.03, 0.015, 0, D.saddle[0] - 0.12, D.saddle[1] - 0.08), TAIL, 3);
  }
  if (rider) addCyclist(L, P, rider);
  return L.geo();
}
// chi pedala nel traffico: colori da un numero (sempre gli stessi per lo stesso tipo di bici)
const CY = {
  city: { shirt: ['#e8e4da', '#3a5f8f', '#9b2f2f', '#2f5d46', '#d9a441', '#6d6f73'], pants: ['#2b3140', '#3e4a5c', '#5a4b3a', '#24262a'], helmet: null },
  road: { shirt: ['#c62828', '#1565c0', '#f2c21b', '#2e7d32', '#f2f2f2', '#212121'], pants: ['#151515'], helmet: ['#f2f2f2', '#1d1d1f', '#c62828'] },
  mtb: { shirt: ['#e0661a', '#37474f', '#00838f', '#5e2c86'], pants: ['#2b2b2b', '#3a3d33'], helmet: ['#303236', '#e0e0e0', '#2b6b3a'] },
};
function cyclistLook(P, h) {
  const C = CY[P.k] || CY.city;
  return { jacket: C.shirt[h % C.shirt.length], pants: C.pants[(h >> 2) % C.pants.length], helmet: C.helmet ? C.helmet[(h >> 3) % C.helmet.length] : null, hair: ['#2a1d15', '#4a3426', '#151210', '#7a6a58'][(h >> 1) % 4], skin: '#c99b7b', shoe: P.k === 'road' ? '#f0f0f0' : '#1a1a1a', bici: true };
}
// il ciclista cotto: stesse misure e stessa posa del ciclista vivo (js/bicycles.js) con le pedivelle ferme a PH0
function addCyclist(L, P, h) {
  if (cotto(L, P, h)) return;
  const D = biciDims(P), C = cyclistLook(P, h), lean = D.lean, hy = D.hy, hz = D.seatZ, cl = Math.cos(lean), sl = Math.sin(lean);
  const up = (d, x = 0) => [x, hy + d * cl, hz + d * sl];   // lungo il busto
  L.add(box(0.34, 0.19, 0.21, 0, hy, hz).rotateX(0), C.pants);
  L.add(box(0.4, 0.44, 0.23, 0, 0, 0).translate(0, 0.24, 0).rotateX(lean).translate(0, hy + 0.1 * cl, hz + 0.1 * sl), C.jacket);
  const hd = up(0.6); hd[1] += 0.17; hd[2] += 0.04;
  L.add(blob(0.11, 0.125, 0.12, hd[0], hd[1], hd[2], 10), C.skin);
  if (C.helmet) L.add(blob(0.13, 0.09, 0.16, hd[0], hd[1] + 0.07, hd[2] - 0.01, 10), C.helmet);
  else L.add(blob(0.118, 0.08, 0.125, hd[0], hd[1] + 0.06, hd[2] - 0.02, 10), C.hair);
  // gambe: anca, ginocchio, piede sul pedale (destra -x a PH0, sinistra +x mezzo giro dopo)
  for (const [sx, q] of [[-1, PH0], [1, PH0 + Math.PI]]) {
    const [py, pz] = pedalAt(D, q), [th, kn] = legIK(hy - 0.02, hz, py, pz);
    const hip = [sx * 0.1, hy - 0.02, hz], knee = [sx * 0.11, hip[1] - 0.44 * Math.cos(th), hz - 0.44 * Math.sin(th)], foot = [sx * 0.12, py, pz];
    L.add(rod(0.068, hip, knee, 6), C.pants); L.add(rod(0.055, knee, foot, 6), P.k === 'city' ? C.pants : C.pants);
    L.add(box(0.09, 0.07, 0.2, foot[0], foot[1] - 0.005, foot[2] + 0.04), C.shoe);
  }
  // braccia alle manopole (gomito un po' in fuori)
  const G = D.grip;
  for (const sx of [-1, 1]) {
    const sh = up(0.53, sx * 0.22), gr = [sx * G[0], G[1], G[2]], el = [(sh[0] + gr[0]) / 2 + sx * 0.06, (sh[1] + gr[1]) / 2 - 0.05, (sh[2] + gr[2]) / 2 - 0.02];
    L.add(rod(0.05, sh, el, 6), C.jacket); L.add(rod(0.042, el, gr, 6), P.k === 'road' ? C.skin : C.jacket);
  }
}
