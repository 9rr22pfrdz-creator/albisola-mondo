// Biciclette (gt46): la pedalata e le bici in sosta.
// Pedalata: chi sta in sella (il giocatore e i ciclisti veri del traffico, js/occupants.js) ha la posa calcolata ogni fotogramma
// dalle misure della bici (js/bikes.js, biciDims): bacino sulla sella, piedi sui pedali (gambe a due ossa, legIK), mani sulle
// manopole (ik delle braccia). La pedivella gira con la ruota secondo un cambio "virtuale": in salita e in partenza si scala
// (gambe più svelte), in velocità si allunga; senza spingere i pedali restano in orizzontale (ruota libera). Nelle salite dure e
// negli scatti ci si alza sui pedali e la bici dondola; da fermi si scende dalla sella in avanti col piede destro a terra.
// Bici in sosta: regola generale, una vetrina su sette circa (scelta con un numero fisso dal posto, sempre la stessa) ha una o
// due bici appoggiate al muro accanto alla porta, con una rastrelliera se sono due; solo se il posto è libero (niente pali,
// panchine, spigoli) e piano. Si disegnano con un pugno di istanze; prenderne una la trasforma in un veicolo vero (main.js).
import * as THREE from 'three';
import { VEHICLES, VEH, vehHi } from './vehicles.js?v=gt102';
import { biciDims, legIK, pedalAt } from './bikes.js?v=gt102';
import { Walker } from './foot.js?v=gt102';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- pedalata
// stato: ph angolo della pedivella destra (lato -x; 0 in alto, π/2 avanti), up in piedi sui pedali (0..1), down fermo col piede a
// terra (0..1), rock dondolio della bici (rad), tilt piega da fermi
export const pedalState = () => ({ ph: Math.random() * TAU, up: 0, down: 0, rock: 0, tilt: 0 });
// un passo: v velocità (m/s), slope seno della pendenza (+ salita), push quanto si spinge (0..1)
export function pedalStep(st, D, dt, v, slope, push) {
  const sp = Math.abs(v), ratio = clamp(0.8 + sp * 0.27 - Math.max(0, slope) * 7, 0.72, 3.4);   // ruota / pedivella
  const effort = push * (clamp((slope - 0.025) * 12, 0, 1) + (sp < 2.6 && D.lean > 0.3 ? 0.75 : 0));   // in salita; in partenza solo sulle bici sportive
  st.up += ((effort > 0.55 && sp < 9 ? 1 : 0) - st.up) * Math.min(1, dt * 2.5);
  st.down += ((sp < 0.35 && push < 0.05 ? 1 : 0) - st.down) * Math.min(1, dt * (sp < 0.35 ? 3 : 6));
  if (push > 0.05 && v > 0.12) st.ph += v / D.wr / ratio * dt;
  else {   // ruota libera: pedivelle in orizzontale; fermi, quella di sinistra avanti in alto (pronta a ripartire)
    const want = st.down > 0.3 ? Math.PI + 0.6 : Math.round((st.ph - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
    let d = want - st.ph; if (st.down > 0.3) d = Math.atan2(Math.sin(d), Math.cos(d));
    st.ph += d * Math.min(1, dt * 3);
  }
  if (st.ph > 1e4) st.ph %= TAU;
  st.rock = st.up * 0.075 * Math.sin(st.ph); st.tilt = 0.1 * st.down * (1 - st.up);
}
// la posa (per la clip di js/foot.js): D misure della bici, st stato, ik braccia del modello, J scheletro (il bacino va avanti
// quando ci si alza o si scende dalla sella: canale hips.position.z, che pose() non scrive)
export function pedalPose(D, st, ik, J) {
  const up = st.up, dn = st.down * (1 - up);
  const lean = D.lean + 0.25 * up - 0.08 * dn * (D.lean > 0.3 ? 2 : 1), hy = D.hy + 0.09 * up - 0.085 * dn, dz = 0.13 * up + 0.16 * dn;
  if (J) J.hips.position.z = dz;
  const hipY = hy - 0.02, hipZ = D.seatZ + dz;
  const leg = (q) => { const p = pedalAt(D, q); return legIK(hipY, hipZ, p[0], p[1]); };
  let [tR, kR] = leg(st.ph); const [tL, kL] = leg(st.ph + Math.PI);
  if (dn > 0.01) { const [tg, kg] = legIK(hipY, hipZ, 0.07, hipZ + 0.1); tR = lerp(tR, tg, dn); kR = lerp(kR, kg, dn); }   // piede destro a terra
  const tw = up * 0.12 * Math.sin(st.ph);
  const T = { lean, hy, head: -lean * 0.85 + 0.06, chestZ: tw, ll: tR - lean, lk: kR, rl: tL - lean, rk: kL, az: 0.12, llz: -0.2 * dn, r: 40 };
  // mani alle manopole: dal sistema della bici a quello del busto (bacino piegato, busto girato)
  const G = D.grip, cl = Math.cos(lean), sl = Math.sin(lean), ct = Math.cos(tw), stw = Math.sin(tw);
  for (const s of [-1, 1]) {
    const dy = G[1] - hy, dzz = G[2] - hipZ, y = dy * cl + dzz * sl - 0.1, z = -dy * sl + dzz * cl, x = s * G[0];
    const r = ik(s * 0.255, [x * ct - z * stw, y, x * stw + z * ct]);
    if (s < 0) { T.la = r[0]; T.lz = r[1]; T.lf = r[2]; } else { T.ra = r[0]; T.rz = r[1]; T.rf = r[2]; }
  }
  return T;
}
// riga di RIDE (main.js) per una bici: la posa ferma a pedivelle in orizzontale (salire e scendere la usano come arrivo e partenza)
export function biciRide(P) {
  const D = biciDims(P), [th, kn] = legIK(D.hy - 0.02, D.seatZ, ...pedalAt(D, Math.PI / 2));
  return { seat: D.hy, lean: D.lean, arm: 0.9 + D.lean * 0.6, el: 0.35, thigh: -(th - D.lean), knee: kn, bici: true };
}

// la pedalata del giocatore: main.js la aggiorna in sella (poseRider) e la toglie scendendo
export class HeroPedal {
  constructor(hero, HM) { this.hero = hero; this.HM = HM; this.st = pedalState(); this.st.ph = 0.6; this.on = false; this.D = null; this.tilt = 0; this.clip = (w, dt, ik) => pedalPose(this.D, this.st, ik, this.HM.J); }
  ride(dt, car, inp, v) {
    this.D = biciDims(v.P); this.on = true;
    pedalStep(this.st, this.D, dt, car.u, Math.sin(car.pitch || 0), car.gear === -1 ? 0 : inp.thr);
    this.tilt = this.st.rock + this.st.tilt; this.hero.clip = this.clip;
  }
  off() {
    if (!this.on) return; this.on = false; this.tilt = 0; this.st.up = this.st.down = 0;
    if (this.hero.clip === this.clip) this.hero.clip = null;
    this.HM.J.hips.position.z = 0;
  }
}

// ---------------------------------------------------------------- bici in sosta
const hash = (x, z, k = 0) => { let h = (Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663) ^ (k * 83492791); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const COLS = ['#1d3d6b', '#7a1f1f', '#2d5a3c', '#e8e4d8', '#151617', '#c9a227', '#5d6066', '#8fb3c9', '#b5482f', '#f0efe9'];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
const CAP = 40;

export class BikeRacks {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.taken = new Set(); this.vis = []; this.t = 0; this.mesh = new Map();
    this.probe = Object.assign(Object.create(Walker.prototype), { w: world, boxes: [], x: 0, y: 0, z: 0 });
    // rastrelliera: un tubo a 35 cm da terra lungo il muro, due gambe; lunga 1 (si allunga con la scala z)
    const g = [new THREE.CylinderGeometry(0.018, 0.018, 1, 6).rotateX(Math.PI / 2).translate(0, 0.36, 0)];
    for (const z of [-0.5, 0.5]) g.push(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6).translate(0, 0.18, z), new THREE.BoxGeometry(0.06, 0.01, 0.06).translate(0, 0.005, z));
    const geo = mergeGeos(g); g.forEach((q) => q.dispose());
    this.rack = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#7d8287' }), 16); this.rack.count = 0; this.rack.castShadow = true; this.rack.matrixAutoUpdate = false; scene.add(this.rack);
  }
  // posti di un riquadro (una volta per riquadro caricato)
  spots(t) {
    if (t.bici) return t.bici;
    const L = t.bici = [], P = this.probe, W = this.world;
    for (const q of t.pois || []) {
      const [x, z, , ang] = q, h = hash(x, z); if (h > 0.15) continue;
      const ox = Math.sin(ang), oz = Math.cos(ang), tx = oz, tz = -ox, n = h < 0.045 ? 2 : 1, side = hash(x, z, 1) < 0.5 ? -1 : 1;
      const mid = side * (1.6 + hash(x, z, 2) * 1.2), y0 = W.surfaceAt(x, z, 1e9), row = [];
      for (let k = 0; k < n; k++) {
        const along = mid + side * k * 0.72, bx = x - ox * 0.92 + tx * along, bz = z - oz * 0.92 + tz * along;
        const by = W.surfaceAt(bx, bz, y0 + 1.5); if (Math.abs(by - y0) > 0.5) break;
        let ok = true; P.y = by;
        for (const f of [-0.85, -0.3, 0.3, 0.85]) {   // libero lungo tutta la bici (a 30 cm da muri e arredi) e piano
          const px = bx + tx * f, pz = bz + tz * f; P.x = px + ox * 0.6; P.z = pz + oz * 0.6;
          const [qx, qz] = P.pushOut(px, pz); if (Math.hypot(qx - px, qz - pz) > 0.03 || Math.abs(W.surfaceAt(px, pz, by + 1) - by) > 0.1) { ok = false; break; }
        }
        if (!ok) break;
        const u = hash(x, z, 3 + k), veh = u < 0.62 ? VEH.bici : u < 0.84 ? VEH.mtb : VEH.bici_corsa;
        const yaw = Math.atan2(tx, tz) + (hash(x, z, 9 + k) < 0.5 ? Math.PI : 0), lean = this.wallLean(ox, oz, yaw);
        row.push({ x: bx, y: by, z: bz, yaw, lean, veh, col: _c.set(COLS[Math.floor(hash(x, z, 5 + k) * COLS.length)]).getHex(), key: `${bx.toFixed(1)},${bz.toFixed(1)}` });
      }
      if (!row.length) continue;
      if (row.length > 1) { const a = row[0], b = row[row.length - 1]; row.rack = { x: (a.x + b.x) / 2 - ox * 0.2, y: Math.min(a.y, b.y), z: (a.z + b.z) / 2 - oz * 0.2, yaw: Math.atan2(tx, tz), len: Math.hypot(b.x - a.x, b.z - a.z) + 0.9 }; }
      for (const b of row) { b.rack = row.rack || null; L.push(b); }
    }
    return L;
  }
  // piega verso il muro (la bici ci si appoggia): segno dal lato del muro rispetto alla bici
  wallLean(ox, oz, yaw) { const s = -(ox * Math.cos(yaw) - oz * Math.sin(yaw)); return s > 0 ? -0.13 : 0.13; }   // muro dal lato +x della bici: piega verso +x (negativa)
  // un fotogramma: le bici entro 90 m dalla camera (ogni quarto di secondo)
  update(dt, cam) {
    if ((this.t -= dt) > 0) return; this.t = 0.25;
    const W = this.world, vis = this.vis; vis.length = 0;
    for (const t of W.tiles.values()) {
      if (!t.ready || t.ox > cam.x + 90 || t.oz > cam.z + 90 || t.ox + W.TILE < cam.x - 90 || t.oz + W.TILE < cam.z - 90) continue;
      for (const b of this.spots(t)) if (!this.taken.has(b.key) && Math.abs(b.x - cam.x) < 90 && Math.abs(b.z - cam.z) < 90) vis.push(b);
    }
    const n = new Map(); let nr = 0; const racks = new Set();
    for (const b of vis) {
      let M = this.mesh.get(b.veh);
      if (!M) { const part = vehHi(b.veh)[0]; M = new THREE.InstancedMesh(part.geo, part.mat, CAP); M.castShadow = true; M.receiveShadow = true; M.count = 0; M.matrixAutoUpdate = false; this.scene.add(M); this.mesh.set(b.veh, M); }
      const i = n.get(b.veh) || 0; if (i >= CAP) continue; n.set(b.veh, i + 1);
      _e.set(0, b.yaw, b.lean); _q.setFromEuler(_e); M.setMatrixAt(i, _m.compose(_p.set(b.x, b.y + 0.01, b.z), _q, _s.set(1, 1, 1)));
      _c.setHex(b.col); M.setColorAt(i, _c);
      if (b.rack && !racks.has(b.rack) && nr < 16) { racks.add(b.rack); const r = b.rack; _e.set(0, r.yaw, 0); _q.setFromEuler(_e); this.rack.setMatrixAt(nr++, _m.compose(_p.set(r.x, r.y, r.z), _q, _s.set(1, 1, r.len))); }
    }
    for (const [v, M] of this.mesh) { M.count = n.get(v) || 0; M.visible = M.count > 0; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; if (M.visible) M.computeBoundingSphere(); }   // la sfera di quelle che ci sono: fuori vista non si disegnano (gt74)
    this.rack.count = nr; this.rack.visible = nr > 0; this.rack.instanceMatrix.needsUpdate = true; if (nr) this.rack.computeBoundingSphere();
    _s.set(1, 1, 1);
  }
  // la bici in sosta più vicina entro r (per salirci), o null
  near(x, z, r) { let best = null, bd = r; for (const b of this.vis) { if (this.taken.has(b.key)) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } } return best; }
  // presa (o buttata giù): sparisce dalle istanze, da qui in poi è un veicolo vero (main.js)
  take(b) { this.taken.add(b.key); const i = this.vis.indexOf(b); if (i >= 0) this.vis.splice(i, 1); this.t = 0; }
  // ingombri per chi va a piedi (scatole come i veicoli)
  boxes(x, z, r, out) { for (const b of this.vis) if (Math.abs(b.x - x) < r && Math.abs(b.z - z) < r) { const v = VEHICLES[b.veh]; out.push({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, L: v.L, W: v.W * 0.7, vt: b.veh }); } return out; }
  // bici toccate da un veicolo (posizione, direzione, lunghezza, larghezza): l'elenco
  bump(x, z, yaw, L, W, y) {
    const out = [], s = Math.sin(yaw), c = Math.cos(yaw);
    for (const b of this.vis) {
      if (Math.abs(b.x - x) > 6 || Math.abs(b.z - z) > 6 || Math.abs(b.y - y) > 2) continue;
      const dx = b.x - x, dz = b.z - z, lf = dx * s + dz * c, ls = dx * c - dz * s;
      if (Math.abs(lf) < L / 2 + 0.45 && Math.abs(ls) < W / 2 + 0.3) out.push(b);
    }
    return out;
  }
}
function mergeGeos(list) {
  let n = 0; for (const g of list) n += (g.index ? g.index.count : g.attributes.position.count);
  const p = new Float32Array(n * 3), nr = new Float32Array(n * 3); let o = 0;
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; p.set(g.attributes.position.array, o); nr.set(g.attributes.normal.array, o); o += g.attributes.position.count * 3; if (g !== g0) g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return g;
}
