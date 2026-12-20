// Pedoni: la gente sui marciapiedi e nelle piazze.
// Dove si cammina lo dice la mappa delle superfici di ogni riquadro (pavimentazione e asfalto, con la distanza dal bordo):
// ognuno tiene la pavimentazione, gira agli incroci, si ferma davanti alle vetrine, chiacchiera in gruppo, attraversa
// alle strisce quando le auto possono fermarsi (e il traffico si ferma), si scansa se un veicolo gli punta addosso.
// Il tipo di persone dipende dalla zona (centro, mare, periferia, collina) e dall'ora; quante dipende dalla pavimentazione
// intorno, dalla zona e dall'ora. Nascono lontano o fuori vista e spariscono quando nessuno le guarda.
// Tutti i corpi stanno in un pugno di mesh a istanze: un segnaposto per pezzo (js/foot.js, makeHero con rig).
import * as THREE from 'three';
import { makeHero } from './foot.js?v=gt33';
import { polyPush } from './car.js?v=gt33';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const rr = (a, b) => a + Math.random() * (b - a);
const wpick = (o) => { let s = 0; for (const k in o) s += o[k]; let r = Math.random() * s; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; };
const ang = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------------------------------------------------------------- tipi di persone
const SKIN = { '#f2d0b1': 2, '#e8b996': 3, '#d9a37c': 3, '#c08560': 2, '#a06a45': 1.2, '#7d4f32': 0.8, '#5a3826': 0.6 };
const HAIR = { '#1b1512': 3, '#2e1f16': 3, '#4a2f1d': 2.5, '#6b4527': 1.5, '#9a7044': 1, '#c7a66a': 0.8, '#7a3b1c': 0.4 };
const GREY = ['#8e8a84', '#b3aea6', '#d6d2ca', '#e6e3dd', '#6d6964'];
const TOPS = ['#c0392b', '#2e86c1', '#27ae60', '#f1c40f', '#e67e22', '#8e44ad', '#ecf0f1', '#34495e', '#d35400', '#16a085', '#7f8c8d', '#f5f0e6', '#2c3e50', '#c2185b', '#5d8aa8', '#9b7653', '#e8d8c0', '#b0c4de'];
const JEANS = ['#2b3a55', '#3b4c6b', '#1f2a3d', '#4a5a78', '#222226', '#5a5248', '#6e6650', '#3d3d3d', '#8a7d62'];
const ELEG = ['#1e2230', '#2a2a2e', '#3a3f4a', '#232a3a', '#4a3f38', '#5a5a60', '#3b2e2a'];
const OLD = ['#8a7b66', '#6e6a62', '#9c8f7a', '#4f5a6a', '#7a5c4a', '#a89f8c', '#5a4e44', '#c8bfae', '#5f6b5a'];
const SHOES = ['#eeeeea', '#1c1c1e', '#5a3d28', '#8a8580', '#2b3140', '#c9b89a'];
const SPORT = ['#ff3b30', '#ffcc00', '#34c759', '#00a3ff', '#ff2d92', '#ff9500', '#ffffff', '#5856d6'];
const SWIM = ['#d7263d', '#1b998b', '#2e294e', '#f46036', '#c5d86d', '#0f4c81', '#ff8fab', '#111111'];
const DARK = ['#1c1c1e', '#2a2a2e', '#3b2f4a', '#1f2a3d', '#4a1f2a', '#2e3b2e', '#3a3a3a'];
const BAGS = ['#5a3d28', '#1c1c1e', '#8a2a2a', '#c9b89a', '#2b3140', '#6b5a8a', '#d8cfc0'];

// ogni tipo: colori dei pezzi, accessori, passo, corporatura
function person(type, sex) {
  const f = sex === 'f', skin = wpick(SKIN), P = { skin, hair: wpick(HAIR), shoe: rnd(SHOES), bagC: rnd(BAGS), capC: rnd(TOPS) }, X = {};
  let v = rr(1.15, 1.45), stoop = 0, old = false;
  const top = (c) => { P.shirt = c; P.sleeve = c; P.fore = Math.random() < 0.55 ? skin : c; };
  const legs = (c) => { P.pants = c; P.thigh = c; P.shin = c; };
  const skirt = (c, tights) => { X.skirt = 1; P.skirtC = c; P.pants = c; P.thigh = tights || skin; P.shin = tights || skin; };
  switch (type) {
    case 'elegant': top(rnd(ELEG)); P.fore = P.shirt; legs(f && Math.random() < 0.3 ? rnd(ELEG) : P.shirt); P.shoe = rnd(['#1c1c1e', '#3b2618', '#1c1c1e']);
      if (f && Math.random() < 0.5) skirt(P.shirt, Math.random() < 0.6 ? '#2a2426' : null); if (Math.random() < (f ? 0.6 : 0.25)) X.bag = 1; P.bagC = rnd(['#1c1c1e', '#3b2618', '#5a3d28']); break;
    case 'elderly': old = true; P.hair = rnd(GREY); top(rnd(OLD)); P.fore = P.shirt; legs(rnd(OLD.concat(['#4a4a4e', '#2b3140']))); P.shoe = rnd(['#3b2618', '#1c1c1e', '#6e6a62']);
      v = rr(0.75, 1.05); stoop = rr(0.06, 0.2); if (f && Math.random() < 0.55) skirt(rnd(OLD.concat(ELEG)), '#c8b0a0'); if (Math.random() < 0.45) X.bag = 1; if (!f && Math.random() < 0.3) { X.cap = 1; P.capC = rnd(['#4a4a4e', '#5a4e44', '#3a3f4a']); } break;
    case 'student': top(rnd(TOPS)); legs(rnd(JEANS)); P.shoe = rnd(['#eeeeea', '#1c1c1e', '#eeeeea']); if (Math.random() < 0.75) X.pack = 1; P.bagC = rnd(TOPS.concat(BAGS)); v = rr(1.3, 1.6);
      if (f && Math.random() < 0.25) skirt(rnd(JEANS.concat(DARK))); break;
    case 'tourist': top(rnd(['#ffffff', '#f5f0e6', '#b0c4de', '#ffd8b0', '#c8e6c9', '#f8bbd0', '#e8d8c0', '#87ceeb'])); P.fore = skin;
      P.pants = rnd(['#c9b89a', '#8a7d62', '#ffffff', '#3b4c6b', '#6b7b5a']); P.thigh = P.pants; P.shin = skin; P.shoe = rnd(['#eeeeea', '#c9b89a', '#5a3d28']);
      if (Math.random() < 0.45) X.cap = 1; P.capC = rnd(['#ffffff', '#f5e6c8', '#c0392b', '#2e86c1', '#e8d8c0']); if (Math.random() < 0.35) X.pack = 1; else if (Math.random() < 0.3) X.bag = 1; v = rr(0.95, 1.25); break;
    case 'jogger': top(rnd(SPORT)); P.sleeve = Math.random() < 0.5 ? skin : P.shirt; P.fore = skin; P.pants = rnd(['#1c1c1e', '#2a2a2e', '#2b3a55', P.shirt]); P.thigh = P.pants; P.shin = skin;
      P.shoe = rnd(['#ffffff', '#eeeeea'].concat(SPORT)); if (Math.random() < 0.2) X.cap = 1; P.capC = rnd(SPORT); v = rr(2.6, 3.3); break;
    case 'beach': P.fore = skin; P.sleeve = skin; P.thigh = skin; P.shin = skin; P.pants = rnd(SWIM); P.shoe = rnd(SWIM.concat(['#222222', '#eeeeea']));
      P.shirt = f ? rnd(SWIM) : Math.random() < 0.7 ? skin : rnd(TOPS); if (f && Math.random() < 0.4) { P.shirt = rnd(['#ffffff', '#f8bbd0', '#87ceeb', '#ffd8b0']); P.sleeve = P.shirt; }
      if (Math.random() < 0.35) X.bag = 1; P.bagC = rnd(SWIM.concat(['#f5e6c8'])); if (Math.random() < 0.25) X.cap = 1; P.capC = rnd(['#ffffff', '#f5e6c8', '#ffcc00']); v = rr(0.9, 1.2); break;
    case 'worker': top(rnd(['#e87722', '#f2c200', '#2f4f7f', '#3a4a3a', '#2f4f7f', '#6e6a62'])); legs(rnd(['#2f4f7f', '#3a3a3a', '#4a4a3a', '#2b3140'])); P.shoe = rnd(['#3a2a1e', '#2a2a2a']);
      if (Math.random() < 0.3) { X.cap = 1; P.capC = rnd(['#2f4f7f', '#e87722', '#3a3a3a']); } v = rr(1.15, 1.4); break;
    case 'night': top(Math.random() < 0.7 ? rnd(DARK) : rnd(TOPS)); legs(rnd(JEANS.slice(0, 5).concat(DARK))); P.shoe = rnd(['#eeeeea', '#1c1c1e', '#eeeeea', '#5a3d28']);
      if (f && Math.random() < 0.35) skirt(rnd(DARK), Math.random() < 0.5 ? '#2a2426' : null); if (Math.random() < 0.2) X.bag = 1; v = rr(1.1, 1.45); break;
    case 'hiker': top(rnd(['#6b8e23', '#8b4513', '#556b2f', '#cd853f', '#2e86c1', '#c0392b'])); legs(rnd(['#8a7d62', '#556b2f', '#5a5248', '#3d3d3d'])); P.shoe = rnd(['#5a3d28', '#3b2618']);
      if (Math.random() < 0.8) X.pack = 1; P.bagC = rnd(['#c0392b', '#2e86c1', '#556b2f', '#e67e22']); if (Math.random() < 0.4) { X.cap = 1; P.capC = rnd(['#c9b89a', '#556b2f', '#e8d8c0']); } v = rr(1.1, 1.3); break;
    default: top(rnd(TOPS)); legs(rnd(JEANS)); if (f && Math.random() < 0.3) skirt(rnd(JEANS.concat(TOPS)), Math.random() < 0.3 ? '#2a2426' : null); if (Math.random() < (f ? 0.4 : 0.1)) X.bag = 1; if (!f && Math.random() < 0.15) X.cap = 1;
  }
  if (f && !old && Math.random() < 0.65) X.hairL = 1; else if (f && old && Math.random() < 0.15) X.hairL = 1;
  if (!f && Math.random() < (old ? 0.35 : 0.08)) P.hair = skin;   // calvo
  if (X.cap) X.brim = 1;
  const h = f ? rr(0.91, 1.0) : rr(0.97, 1.07);
  return { P, X, v, stoop, h, wd: f ? rr(0.86, 0.95) : rr(0.98, 1.12), belly: f ? rr(0.95, 1.1) : old ? rr(1.05, 1.4) : rr(0.95, 1.3), hipW: f ? rr(1.04, 1.15) : 1 };
}

// chi c'è in giro: zona e fascia oraria
const MIX = {
  centro: { day: { casual: 4, elegant: 2, elderly: 2.5, student: 1.5, tourist: 1 }, eve: { casual: 4, elegant: 1.5, elderly: 0.8, student: 1.5, night: 2 }, night: { night: 4, casual: 1.5, worker: 0.5 } },
  mare: { day: { casual: 2.5, tourist: 2, elderly: 2, jogger: 1.2, beach: 2.5 }, eve: { casual: 3, tourist: 1.5, elderly: 1, jogger: 1.5, night: 1.5 }, night: { night: 3, casual: 1, jogger: 0.3 } },
  periferia: { day: { casual: 4, worker: 2, elderly: 2, student: 1 }, eve: { casual: 3, worker: 1, elderly: 0.8, night: 1.5 }, night: { night: 2.5, casual: 1, worker: 1 } },
  collina: { day: { casual: 2, elderly: 2, hiker: 2, worker: 1 }, eve: { casual: 2, elderly: 1, hiker: 0.5 }, night: { casual: 1, night: 0.5 } },
};
const DENS = { centro: 0.013, mare: 0.012, periferia: 0.0075, collina: 0.005 };   // persone per m² di pavimentazione
const band = (h) => (h >= 7 && h < 19.5 ? 'day' : h >= 19.5 && h < 23.5 ? 'eve' : 'night');
const timeK = (h) => (h < 1 ? 0.3 : h < 5.5 ? 0.1 : h < 7 ? 0.35 : h < 8.5 ? 0.7 : h < 20 ? 1 : h < 22 ? 0.75 : 0.5);

// ---------------------------------------------------------------- la folla
const R = 0.3, DIRS = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6, Math.PI];
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class Crowd {
  constructor(scene, world, q = 'mid') {
    this.scene = scene; this.world = world;
    this.MAX = q === 'low' ? 18 : q === 'high' ? 60 : 40;
    this.peds = []; this.slots = new Array(this.MAX).fill(null); this.boxes = []; this.fill = true; this.pf = 0.15; this.spawnT = 0; this.n = 0;
    this.lx = undefined; this.lz = undefined; this.frame = 0; this.grid = new Map(); this.onRoad = []; this.crossers = [];
    // mesh a istanze: una per pezzo del corpo
    const tpl = makeHero({}, true); this.tpl = tpl;
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' }), mat2 = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    this.meshes = tpl.parts.map((p) => {
      const m = new THREE.InstancedMesh(p.userData.g, p.userData.s === 'skirtC' ? mat2 : mat, this.MAX);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; m.count = 0;
      for (let i = 0; i < this.MAX; i++) m.setMatrixAt(i, ZERO);
      m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m); return m;
    });
    const X = tpl.J.x; this.opt = {}; for (const k in X) this.opt[k] = tpl.parts.indexOf(X[k]);
    this._c = new THREE.Color(); this.used = 0; this.rigs = [];
  }
  // ---- nascita
  spawnGroup(x, z, zone, hour, fill) {
    const W = this.world, mix = MIX[zone][band(hour)];
    const type = wpick(mix), n = type === 'jogger' ? 1 : Math.random() < 0.55 ? 1 : Math.random() < 0.7 ? 2 : 3;
    const talk = n > 1 && Math.random() < 0.22, a0 = Math.random() * Math.PI * 2, pref = Math.random() * Math.PI * 2;
    let lead = null; const made = [];
    for (let k = 0; k < n; k++) {
      let px = x, pz = z;
      if (k) { const aa = a0 + k * 2.1; px = x + Math.sin(aa) * 0.75; pz = z + Math.cos(aa) * 0.75; if (W.paveAt(px, pz) < 0.62) continue; }
      const p = this.add(px, pz, k && Math.random() < 0.75 ? type : wpick(mix), Math.random() < (type === 'worker' ? 0.15 : 0.5) ? 'f' : 'm');
      if (!p) break;
      p.pref = pref; made.push(p);
      if (talk) { p.mode = 'talk'; p.t = rr(8, 30); p.talk = true; }
      if (k && lead) { p.lead = lead; p.side = k === 1 ? 0.62 : -0.62; p.back = k === 2 ? 0.25 : 0; p.vt = lead.vt; p.v0 = lead.v0; }
      else lead = p;
    }
    if (talk && made.length > 1) { let cx = 0, cz = 0; for (const p of made) { cx += p.x; cz += p.z; } cx /= made.length; cz /= made.length; for (const p of made) p.a = p.ta = Math.atan2(cx - p.x, cz - p.z); }
    return made.length;
  }
  add(x, z, type, sex) {
    const i = this.slots.indexOf(null); if (i < 0) return null;
    const W = this.world, y = W.surfaceAt(x, z);
    const D = person(type, sex);
    const p = { i, type, sex, x, z, y, a: Math.random() * Math.PI * 2, ta: 0, speed: 0, ph: Math.random() * 6, ground: true, swim: false, vy: 0, stun: 0, idleT: Math.random() * 9,
      stoop: D.stoop, talk: false, v0: D.v, vt: D.v, mode: 'walk', t: 0, steerT: Math.random() * 0.3, cache: [], cx: 1e9, cz: 1e9, ct: 0, pref: 0, prefT: rr(15, 40), zcd: rr(2, 8), scd: rr(3, 10),
      stuck: 0, hop: 0, hv: 0, lead: null, side: 0, back: 0, rig: null, h: D.h, gone: false, tb: null };
    p.ta = p.a;
    p.rig = this.rigs[i] || (this.rigs[i] = makeHero({}, true));   // ogni posto ha il suo scheletro, riusato
    const J = p.rig.J; J.chestM.scale.set(D.wd, 1, D.belly); J.hipM.scale.set(D.hipW, 1, 1); p.rig.group.scale.setScalar(D.h);
    // colori e accessori
    p.mask = new Uint8Array(this.meshes.length).fill(1);
    for (const k in this.opt) p.mask[this.opt[k]] = D.X[k] ? 1 : 0;
    const parts = this.tpl.parts;
    for (let q = 0; q < parts.length; q++) {
      const s = parts[q].userData.s, c = D.P[s] || D.P.shirt || '#888888';
      this._c.set(c).convertSRGBToLinear(); this.meshes[q].setColorAt(i, this._c); this.meshes[q].instanceColor.needsUpdate = true;
    }
    this.slots[i] = p; this.peds.push(p); this.used = Math.max(this.used, i + 1);
    return p;
  }
  remove(p) {
    p.gone = true; this.slots[p.i] = null; for (const m of this.meshes) { m.setMatrixAt(p.i, ZERO); m.instanceMatrix.needsUpdate = true; }
    const k = this.peds.indexOf(p); if (k >= 0) this.peds.splice(k, 1);
    for (const q of this.peds) if (q.lead === p) { q.lead = null; q.mode = q.mode === 'talk' ? 'talk' : 'walk'; }
  }
  clear() { for (const p of this.peds.slice()) this.remove(p); this.fill = true; }

  // ---- dove si può stare
  pv(x, z) { const g = this.world.paveAt(x, z); return g < 0 ? -3 : g < 0.42 ? -2.5 : clamp((g - 0.5) * 4, -1, 1); }
  colliders(p) {
    if (Math.abs(p.x - p.cx) + Math.abs(p.z - p.cz) < 1.5 && p.ct > 0) return p.cache;
    p.cx = p.x; p.cz = p.z; p.ct = 2;
    const L = this.world.nearColliders(p.x, p.z, 3.5, []), out = p.cache; out.length = 0;
    for (const c of L) {
      if (c.veh) continue;
      if (c.r) { if (c.y1 !== undefined && c.y1 < p.y + 0.3) continue; if (c.y0 !== undefined && c.y0 > p.y + 2.0) continue; }
      else if (c.c) { if (c.b && c.b.dead) continue; if (c.y1 !== undefined && c.y1 < p.y + 0.3) continue; }
      else if (c.seg) { if (p.y > c.y + 2.5 || p.y < c.y - 2.3) continue; if (c.w && c.w.dead) continue; }
      out.push(c);
    }
    return out;
  }
  blocked(p, x, z) {
    for (const c of p.cache) {
      if (c.c) { const dx = x - c.c[0], dz = z - c.c[1], m = R + Math.min(c.c[2], 1.2) + 0.1; if (dx * dx + dz * dz < m * m) return true; }
      else if (c.r) { if (polyPush(x, z, 0.05, c.r)) return true; }
      else if (c.seg) { const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / L2, 0, 1); if ((x - s[0] - dx * t) ** 2 + (z - s[1] - dz * t) ** 2 < 0.2) return true; }
    }
    return false;
  }
  pushOut(p, nx, nz) {
    for (const c of p.cache) {
      if (c.r) { const r = polyPush(nx, nz, R, c.r); if (r) { nx += r[0] * r[2]; nz += r[1] * r[2]; } }
      else if (c.c) { const dx = nx - c.c[0], dz = nz - c.c[1], d = Math.hypot(dx, dz) || 1e-3, m = R + Math.min(c.c[2], 1.2); if (d < m) { nx += dx / d * (m - d); nz += dz / d * (m - d); } }
      else if (c.seg) {
        const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, t = clamp(((nx - s[0]) * dx + (nz - s[1]) * dz) / L2, 0, 1);
        const px = s[0] + dx * t, pz = s[1] + dz * t, ex = nx - px, ez = nz - pz, d = Math.hypot(ex, ez) || 1e-3, m = R + 0.08;
        if (d < m) { const side = (p.x - px) * ex + (p.z - pz) * ez; if (side >= 0) { nx += ex / d * (m - d); nz += ez / d * (m - d); } else { nx -= ex / d * (m + d); nz -= ez / d * (m + d); } }
      }
    }
    return [nx, nz];
  }
  // ---- dove andare: la direzione con più pavimentazione davanti, senza svolte brusche, lontano dagli altri
  steer(p) {
    let best = -1e9, ba = p.a;
    for (const d of DIRS) {
      const a = p.a + d, sx = Math.sin(a), sz = Math.cos(a);
      let s = 1.6 * this.pv(p.x + sx * 1.2, p.z + sz * 1.2) + 1.2 * this.pv(p.x + sx * 2.6, p.z + sz * 2.6) + 0.7 * this.pv(p.x + sx * 4.5, p.z + sz * 4.5);
      s += 1.1 * Math.cos(d) + 0.45 * Math.cos(a - p.pref);
      if (this.blocked(p, p.x + sx * 0.9, p.z + sz * 0.9)) s -= 2.2;
      const q = this.near(p.x + sx * 1.1, p.z + sz * 1.1, 0.7, p); if (q && q !== p.lead) s -= 1.2;
      if (s > best) { best = s; ba = a; }
    }
    p.ta = ba;
    // in mezzo al marciapiede: un po' verso il lato con più pavimentazione
    const g = this.world.paveAt(p.x, p.z);
    if (g > 0 && g < 0.85) { const sx = Math.cos(p.a), sz = -Math.sin(p.a), gl = this.world.paveAt(p.x - sx * 0.6, p.z - sz * 0.6), gr = this.world.paveAt(p.x + sx * 0.6, p.z + sz * 0.6); p.ta += clamp((gr - gl) * 0.8, -0.25, 0.25) * (Math.cos(ba - p.a) > 0.7 ? 1 : 0); }
  }
  near(x, z, r, me) {
    const G = this.grid, ci = Math.floor(x / 4), cj = Math.floor(z / 4);
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const L = G.get(i * 100003 + j); if (!L) continue;
      for (const q of L) if (q !== me && (q.x - x) ** 2 + (q.z - z) ** 2 < r * r) return q;
    }
    return null;
  }
  // ---- strisce: un capo vicino, l'altro capo su un marciapiede
  findZebra(p) {
    const t = this.world.tileAt(p.x, p.z); if (!t) return null;
    for (const zb of t.zeb) {
      const [x, z, a, w] = zb; if (Math.abs(x - p.x) + Math.abs(z - p.z) > w / 2 + 6) continue;
      const ax = -Math.cos(a), az = Math.sin(a), h = w / 2 + 0.9;   // attraverso la strada (le strisce sono parallele alla via)
      for (const s of [1, -1]) {
        const sx = x + ax * h * s, sz = z + az * h * s; if ((sx - p.x) ** 2 + (sz - p.z) ** 2 > 2.2 * 2.2) continue;
        let ex = x - ax * h * s, ez = z - az * h * s; if (this.world.paveAt(ex, ez) < 0.55) { ex -= ax * s; ez -= az * s; if (this.world.paveAt(ex, ez) < 0.55) continue; }
        return { sx, sz, ex, ez, ux: -ax * s, uz: -az * s, x, z, w, ph: 0, wt: 0 };
      }
    }
    return null;
  }
  // si può attraversare? le auto del traffico lontane abbastanza da fermarsi; quella del giocatore non si ferma
  safe(Z) {
    for (const b of this.boxes) {
      const dx = Z.x - b.x, dz = Z.z - b.z; if (dx * dx + dz * dz > 2500) continue;
      const hx = Math.sin(b.yaw), hz = Math.cos(b.yaw), along = dx * hx + dz * hz, lat = Math.abs(dx * hz - dz * hx);
      if (lat > Z.w / 2 + 1.5 && Math.abs(along) > 3) { /* non passa di qui */ if (lat > 7) continue; }
      if (along < -3) continue;
      const v = b.sp * Math.max(0, (b.vx * hx + b.vz * hz) / (b.sp || 1));
      if (v < 0.6) { if (b.player && along < 6 && along > -2 && lat < Z.w / 2 + 2) return false; continue; }
      if (b.player) { if (along / v < 5) return false; continue; }
      if (along < v * v / 9 + 4 + v * 0.6) return false;
    }
    return true;
  }

  // ---- un fotogramma
  // C: { x, z, y (giocatore), cam: {x, z, dx, dz}, hour, car: {x,z,y,yaw,L,W,vx,vz}, driving, hero (a piedi) o null, traffic, left }
  update(dt, C) {
    this.frame++;
    const W = this.world;
    if (this.lx !== undefined && Math.hypot(C.x - this.lx, C.z - this.lz) > 60) this.clear();   // teletrasporto
    this.lx = C.x; this.lz = C.z;
    // veicoli: scatole orientate con la loro velocità
    const B = this.boxes; B.length = 0;
    const box = (x, z, y, yaw, L, W2, vx, vz, player) => { if ((x - C.x) ** 2 + (z - C.z) ** 2 < 120 * 120) B.push({ x, z, y, yaw, L, W: W2, vx, vz, sp: Math.hypot(vx, vz), player }); };
    const K = C.car; if (K) box(K.x, K.z, K.y, K.yaw, K.L, K.W, K.vx, K.vz, C.driving);
    if (C.traffic) for (const c of C.traffic.cars) { if (c.dead) continue; const vx = c.free ? c.vx : c.hx * c.v, vz = c.free ? c.vz : c.hz * c.v; box(c.x, c.z, c.y, c.yaw, c.L, c.W, vx || 0, vz || 0, false); }
    if (C.left) for (const o of C.left) box(o.x, o.z, o.y, o.yaw, o.L, o.W, o.vx || 0, o.vz || 0, false);
    // griglia per chi sta vicino a chi
    const G = this.grid; G.clear();
    const put = (q) => { const k = Math.floor(q.x / 4) * 100003 + Math.floor(q.z / 4); let L = G.get(k); if (!L) G.set(k, (L = [])); L.push(q); };
    for (const p of this.peds) put(p);
    if (C.hero) put(C.hero);

    // quanti: pavimentazione intorno (stimata dai tentativi), zona e ora
    const zone = W.zoneAt(C.x, C.z), Rmin = this.fill ? 9 : 28, Rmax = 64;
    this.target = Math.min(this.MAX, Math.round(this.pf * Math.PI * (Rmax * Rmax - 20 * 20) * DENS[zone] * timeK(C.hour)));
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 0.12;
      const tries = this.fill ? 40 : this.peds.length < this.target * 0.6 ? 6 : 2;
      for (let k = 0; k < tries && this.peds.length < this.target; k++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(rr(Rmin * Rmin, Rmax * Rmax)), x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r;
        const g = W.paveAt(x, z); if (g < 0) continue;
        this.pf += ((g > 0.5 ? 1 : 0) - this.pf) * 0.01; if (g < 0.64) continue;
        if (!this.fill && r < 52 && this.inView(C.cam, x, z)) continue;
        if (Math.abs(W.surfaceAt(x, z) - C.y) > 30) continue;
        if (C.hero && (x - C.hero.x) ** 2 + (z - C.hero.z) ** 2 < 36) continue;
        let busy = false; for (const b of B) if ((b.x - x) ** 2 + (b.z - z) ** 2 < 9) { busy = true; break; } if (busy) continue;
        const tmp = { x, z, y: W.surfaceAt(x, z), cache: [], cx: 1e9, cz: 1e9, ct: 0 }; this.colliders(tmp); if (this.blocked(tmp, x, z)) continue;
        this.spawnGroup(x, z, W.zoneAt(x, z), C.hour, this.fill);
      }
      if (this.fill && (this.peds.length >= this.target * 0.8 || (this.fillN = (this.fillN || 0) + 1) > 12)) { this.fill = false; this.fillN = 0; }
    }

    this.onRoad.length = 0; this.crossers.length = 0;
    for (let k = this.peds.length - 1; k >= 0; k--) {
      const p = this.peds[k], d2 = (p.x - C.x) ** 2 + (p.z - C.z) ** 2;
      if (d2 > 100 * 100 || (d2 > 74 * 74 && !this.inView(C.cam, p.x, p.z))) { this.remove(p); continue; }
      this.step(p, dt, C);
    }
    // nessuno dentro l'altro
    for (const p of this.peds) {
      const ci = Math.floor(p.x / 4), cj = Math.floor(p.z / 4);
      for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
        const L = G.get(i * 100003 + j); if (!L) continue;
        for (const q of L) {
          if (q === p) continue; const dx = p.x - q.x, dz = p.z - q.z, d2 = dx * dx + dz * dz; if (d2 > 0.36 || d2 < 1e-6) continue;
          const d = Math.sqrt(d2), k = (0.6 - d) * (q.i === undefined ? 1 : 0.5); p.x += dx / d * k; p.z += dz / d * k;
          if (q.i === undefined && q.sprinting && p.stun <= 0 && p.mode !== 'cross') { p.stun = 0.7; p.ta = Math.atan2(dx, dz); }   // urtato da chi corre
        }
      }
    }
    this.draw(dt, C);
  }
  inView(cam, x, z) { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz) || 1; return (dx * cam.dx + dz * cam.dz) / d > 0.42; }

  step(p, dt, C) {
    const W = this.world;
    if (p.ct > 0) p.ct -= dt; p.zcd -= dt; p.scd -= dt; p.idleT += dt;
    if ((p.prefT -= dt) <= 0) { p.prefT = rr(15, 40); p.pref = Math.random() * Math.PI * 2; }
    this.colliders(p);
    let vt = p.v0, seek = null;
    // veicoli: dentro una scatola si viene spinti fuori; uno che arriva dritto addosso fa scansare
    for (const b of this.boxes) {
      const dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > 400 || Math.abs(b.y - p.y) > 2.5) continue;
      const s = Math.sin(b.yaw), c = Math.cos(b.yaw), lf = dx * s + dz * c, ls = dx * c - dz * s, hl = b.L / 2 + R, hw = b.W / 2 + R;
      if (Math.abs(lf) < hl && Math.abs(ls) < hw) { const pf = hl - Math.abs(lf), ps = hw - Math.abs(ls); if (pf < ps) { const k = Math.sign(lf || 1) * pf; p.x += s * k; p.z += c * k; } else { const k = Math.sign(ls || 1) * ps; p.x += c * k; p.z -= s * k; } }
      if (b.sp > 2.5 && p.mode !== 'dodge' && p.stun <= 0) {
        const vf = (b.vx * s + b.vz * c), vs = (b.vx * c - b.vz * s);   // velocità nel riferimento del veicolo
        for (let t = 0.15; t <= 1.3; t += 0.15) {
          const ef = lf - vf * t, es = ls - vs * t;
          if (Math.abs(ef) < b.L / 2 + 0.7 && Math.abs(es) < b.W / 2 + 0.7) {
            if (Math.random() < 0.85) { const sd = Math.sign(ls || (Math.random() - 0.5)); p.mode = 'dodge'; p.t = 0.65; p.dx = c * sd; p.dz = -s * sd; p.hv = 2.6; p.lead = null; p.Z = null; }
            else p.stun = 0.5;   // impietrito
            break;
          }
        }
      }
    }
    // comportamento
    if (p.mode === 'dodge') {
      p.t -= dt; const v = 5.2; p.x += p.dx * v * dt; p.z += p.dz * v * dt; p.a = ang(p.a + ang(Math.atan2(p.dx, p.dz) - p.a) * Math.min(1, dt * 10)); p.speed = v;
      if (p.t <= 0) { p.mode = 'idle'; p.t = rr(1, 2.5); p.ta = p.a; }
    } else if (p.mode === 'talk' || p.mode === 'idle') {
      vt = 0; p.t -= dt;
      if (p.t <= 0) { p.mode = 'walk'; p.talk = false; p.steerT = 0; }
    } else if (p.mode === 'cross') {
      const Z = p.Z;
      if (Z.ph === 0) { seek = [Z.sx, Z.sz]; if ((p.x - Z.sx) ** 2 + (p.z - Z.sz) ** 2 < 0.25) Z.ph = 1; }
      if (Z.ph === 1) { vt = 0; p.ta = Math.atan2(Z.ux, Z.uz); Z.wt += dt; if (Z.wt > 0.6 && this.safe(Z)) Z.ph = 2; else if (Z.wt > 25) { p.mode = 'walk'; p.Z = null; p.zcd = 30; p.ta = p.a + Math.PI; } }
      if (Z.ph === 2) { seek = [Z.ex, Z.ez]; vt = Math.max(p.v0, 1.35); this.crossers.push(p); if ((p.x - Z.ex) ** 2 + (p.z - Z.ez) ** 2 < 0.36 || (p.x - Z.sx) * Z.ux + (p.z - Z.sz) * Z.uz > Math.hypot(Z.ex - Z.sx, Z.ez - Z.sz)) { p.mode = 'walk'; p.a = p.ta = Math.atan2(Z.ux, Z.uz); p.pref = p.a; p.Z = null; p.zcd = rr(20, 40); } }
    } else if (p.lead) {   // in compagnia: accanto a chi guida il gruppo
      const L = p.lead; if (L.gone) { p.lead = null; } else {
        const lx = Math.cos(L.a), lz = -Math.sin(L.a), fx = Math.sin(L.a), fz = Math.cos(L.a);
        const tx = L.x + lx * p.side - fx * p.back, tz = L.z + lz * p.side - fz * p.back, d = Math.hypot(tx - p.x, tz - p.z);
        if (L.mode === 'talk' || L.mode === 'idle' || (L.mode === 'cross' && L.Z && L.Z.ph === 1)) { vt = d > 0.5 ? 0.8 : 0; if (d > 0.5) seek = [tx, tz]; else p.ta = L.mode === 'talk' ? p.ta : L.a; if (L.mode === 'talk' && !p.talk) { p.mode = 'talk'; p.t = L.t; p.talk = true; p.ta = Math.atan2(L.x - p.x, L.z - p.z); } }
        else { seek = [tx, tz]; vt = clamp(L.speed + (d - 0.2) * 0.8, 0, L.v0 * 1.6); if (L.mode === 'cross') this.crossers.push(p); }
        if (d > 6) p.lead = null;
      }
    } else {   // a spasso
      if ((p.steerT -= dt) <= 0) {
        p.steerT = rr(0.22, 0.38); this.steer(p);
        // strisce
        if (p.zcd <= 0) { p.zcd = 1.2; if (Math.random() < 0.6) { const Z = this.findZebra(p); if (Z) { p.mode = 'cross'; p.Z = Z; } } }
        // vetrine; ogni tanto ci si ferma a guardarsi intorno
        if (p.mode === 'walk' && p.scd <= 0 && p.type !== 'jogger') {
          p.scd = 1;
          const t = W.tileAt(p.x, p.z);
          if (t && t.shops && Math.random() < 0.22) for (const s of t.shops) if ((s[0] - p.x) ** 2 + (s[1] - p.z) ** 2 < 1.3 * 1.3) { p.mode = 'idle'; p.t = rr(2.5, 7); p.ta = s[2]; p.scd = rr(15, 30); break; }
          if (p.mode === 'walk' && Math.random() < 0.012) { p.mode = 'idle'; p.t = rr(1.5, 4); p.scd = rr(10, 20); }
        }
      }
    }
    if (seek) { p.ta = Math.atan2(seek[0] - p.x, seek[1] - p.z); }
    if (p.stun > 0) { p.stun -= dt; vt = 0; }
    // passo
    if (p.mode !== 'dodge') {
      const da = ang(p.ta - p.a), turn = Math.min(1, dt * (p.speed > 2 ? 5 : 3.5)); p.a = ang(p.a + da * turn);
      const want = vt * (Math.abs(da) > 1.2 ? 0.45 : 1);
      p.speed += (want - p.speed) * Math.min(1, dt * (want > p.speed ? 2.5 : 5));
      if (p.speed > 0.02) {
        const nx0 = p.x + Math.sin(p.a) * p.speed * dt, nz0 = p.z + Math.cos(p.a) * p.speed * dt;
        const [nx, nz] = this.pushOut(p, nx0, nz0), ny = W.surfaceAt(nx, nz, p.y + 0.6);
        if (Math.abs(ny - p.y) > 0.7) { p.steerT = 0; p.ta = p.a + (Math.random() < 0.5 ? 1.6 : -1.6); p.speed *= 0.3; }
        else {
          const moved = Math.hypot(nx - p.x, nz - p.z) / dt; p.x = nx; p.z = nz; p.y += (ny - p.y) * Math.min(1, dt * 14);
          if (vt > 0.3 && moved < p.speed * 0.3) { if ((p.stuck += dt) > 1.2) { p.stuck = 0; p.ta = p.a + Math.PI + rr(-0.6, 0.6); p.pref = p.ta; p.steerT = 0.6; if (p.mode === 'cross') { p.mode = 'walk'; p.Z = null; p.zcd = 20; } } } else p.stuck = 0;
        }
      }
    } else { const [nx, nz] = this.pushOut(p, p.x, p.z), ny = W.surfaceAt(nx, nz, p.y + 0.6); if (Math.abs(ny - p.y) < 0.9) { p.x = nx; p.z = nz; p.y = ny; } }
    // saltello (quando ci si scansa)
    if (p.hv || p.hop > 0) { p.hv -= 13.5 * dt; p.hop = Math.max(0, p.hop + p.hv * dt); if (p.hop <= 0) p.hv = 0; }
    p.ground = p.hop <= 0.02;
    p.ph += p.speed * dt * (p.speed > 5.2 ? 1.75 : p.speed > 2.6 ? 2.05 : 3.3);
    // in strada: il traffico lo deve vedere
    if (W.roadAt(p.x, p.z) > 0.55 && W.paveAt(p.x, p.z) < 0.5) {
      const b = p.tb || (p.tb = { v: 0, L: 0.6, W: 0.6, r: 0.35, offs: [0], stat: true, walker: true, ped: p });
      b.x = p.x; b.y = p.y; b.z = p.z; b.hx = Math.sin(p.a); b.hz = Math.cos(p.a); this.onRoad.push(b);
    }
  }

  // ---- disegno: posa di ogni corpo e matrici dei pezzi
  draw(dt, C) {
    const meshes = this.meshes;
    for (const p of this.peds) {
      const far = (p.x - C.cam.x) ** 2 + (p.z - C.cam.z) ** 2 > 45 * 45;
      if (far && (this.frame + p.i) % 2) continue;   // lontano: posa a fotogrammi alterni
      const r = p.rig, g = r.group;
      r.pose(p, far ? dt * 2 : dt);
      g.position.set(p.x, p.y + p.hop, p.z); g.rotation.set(0, p.a, 0);
      g.updateMatrixWorld(true);
      const parts = r.parts;
      for (let q = 0; q < parts.length; q++) meshes[q].setMatrixAt(p.i, p.mask[q] ? parts[q].matrixWorld : ZERO);
    }
    for (const m of meshes) { m.count = this.used; m.instanceMatrix.needsUpdate = true; }
  }
}
