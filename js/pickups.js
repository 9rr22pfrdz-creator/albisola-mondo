// Raccolte: oggetti che girano a mezz'aria e si prendono passandoci sopra a piedi (come nei giochi di una volta).
// Un cuore davanti a ogni farmacia (salute al massimo); un giubbotto antiproiettile e un'arma (mazza, pistola, mitraglietta,
// fucile a pompa, granate, molotov, lanciarazzi) in qualche posto nascosto: pavimentazione lontana dalle strade, ma raggiungibile (un tratto dritto e libero
// fino all'asfalto). Quale riquadro ne ha uno, e quale arma, lo decide un numero legato al riquadro: sempre gli stessi posti.
// Presi, tornano dopo un paio di minuti.
import * as THREE from 'three';
import { polyPush } from './car.js?v=gt102';
import { armMesh } from './weapons.js?v=gt102';
import { quota, speso } from './lavori.js?v=gt102';

const BACK = 150;      // secondi prima che una raccolta torni
const SEE = 90;        // si vedono entro questa distanza
const HIDDEN = 0.35;   // quota di riquadri con un giubbotto nascosto
const WEAPON = 0.5;    // quota di riquadri con un'arma nascosta
const WMIX = [['bat', 0.27], ['pistol', 0.32], ['smg', 0.14], ['shotgun', 0.09], ['grenade', 0.08], ['molotov', 0.07], ['rocket', 0.03]];   // quale arma

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function heartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.2, -0.32, -0.55, -0.12, -0.55, 0.15); s.bezierCurveTo(-0.55, 0.42, -0.32, 0.55, -0.15, 0.55); s.bezierCurveTo(-0.05, 0.55, 0, 0.47, 0, 0.38);
  s.bezierCurveTo(0, 0.47, 0.05, 0.55, 0.15, 0.55); s.bezierCurveTo(0.32, 0.55, 0.55, 0.42, 0.55, 0.15); s.bezierCurveTo(0.55, -0.12, 0.2, -0.32, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 });
  g.center(); g.scale(0.52, 0.52, 0.52); return g;
}
function vestGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.33, -0.5); s.lineTo(0.33, -0.5); s.lineTo(0.35, 0.1); s.quadraticCurveTo(0.22, 0.18, 0.21, 0.4); s.lineTo(0.13, 0.52); s.lineTo(0.07, 0.52);
  s.quadraticCurveTo(0, 0.26, -0.07, 0.52); s.lineTo(-0.13, 0.52); s.lineTo(-0.21, 0.4); s.quadraticCurveTo(-0.22, 0.18, -0.35, 0.1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 });
  g.center(); g.scale(0.74, 0.74, 0.74); return g;
}

export class Pickups {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.spots = new Map(); this.taken = new Map(); this.t = 0; this.events = []; this.pool = { health: [], armor: [] }; for (const [k] of WMIX) this.pool[k] = [];
    this.K = {
      health: { geo: heartGeo(), mat: new THREE.MeshLambertMaterial({ color: '#ff2a45', emissive: '#c0102a', emissiveIntensity: 0.55 }), glow: '#ff3050' },
      armor: { geo: vestGeo(), mat: new THREE.MeshLambertMaterial({ color: '#4a82d0', emissive: '#1d4fa3', emissiveIntensity: 0.55 }), glow: '#4a90ff' },
    };
    const SC = { pistol: 2.2, grenade: 3.4, molotov: 2.6, rocket: 1.1 }, OFF = { bat: -0.55, shotgun: -0.4, rocket: -0.08, grenade: 0, molotov: 0 };
    for (const [k] of WMIX) this.K[k] = { make: () => { const g = armMesh(k), o = new THREE.Group(); g.scale.setScalar(SC[k] || 1.5); g.rotation.z = -0.35; g.position.z = OFF[k] ?? -0.15; if (k === 'rocket') g.position.y = -0.2; if (k === 'molotov') g.position.y = -0.2; o.add(g); return o; }, glow: '#ffcc33' };
    this.glowGeo = new THREE.CircleGeometry(0.6, 20).rotateX(-Math.PI / 2);
    for (const k in this.K) this.K[k].gmat = new THREE.MeshBasicMaterial({ color: this.K[k].glow, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  // (gt67) un oggetto per tipo, per la prova degli shader (js/provini.js)
  scorte() { const G = new THREE.Group(); for (const k of ['health', 'armor']) { const K = this.K[k]; G.add(new THREE.Mesh(K.geo, K.mat), new THREE.Mesh(this.glowGeo, K.gmat)); G.children[G.children.length - 2].castShadow = true; } return G; }
  // ---- dove: per ogni riquadro caricato, una volta
  scan(t) {
    t._pk = true; const W = this.world, out = [];
    // farmacie (due vetrine della stessa farmacia contano una volta)
    for (const p of t.pois || []) {
      if (p[2] !== 'pharmacy' || out.some((q) => Math.hypot(q.x - p[0], q.z - p[1]) < 6)) continue;
      let x = p[0], z = p[1]; const ox = Math.sin(p[3]), oz = Math.cos(p[3]);
      for (let k = 0; k < 4 && this.blocked(x, z, W.surfaceAt(x, z)); k++) { x += ox * 0.5; z += oz * 0.5; }
      out.push({ kind: 'health', x, z });
    }
    const h = this.hidden(t, 0x5bd1e995, HIDDEN); if (h) out.push({ kind: 'armor', x: h[0], z: h[1] });
    const w = this.hidden(t, 0x27d4eb2f, WEAPON, h);
    if (w) { let u = w[2], kind = 'bat'; for (const [k, q] of WMIX) { if (u < q) { kind = k; break; } u -= q; } out.push({ kind, x: w[0], z: w[1] }); }
    out.forEach((o, n) => { o.k = t.k + ':' + n; o.t = t; o.y = W.surfaceAt(o.x, o.z); this.spots.set(o.k, o); });
  }
  blocked(x, z, y, r = 0.45) {
    for (const c of this.world.nearColliders(x, z, r + 1.2)) {
      if (c.veh) continue;
      if (c.r) { if ((c.y1 !== undefined && c.y1 < y + 0.3) || (c.y0 !== undefined && c.y0 > y + 2)) continue; if (polyPush(x, z, r, c.r)) return true; }
      else if (c.c) { if (c.y1 !== undefined && c.y1 < y + 0.3) continue; if (Math.hypot(x - c.c[0], z - c.c[1]) < r + Math.min(c.c[2], 1.2)) return true; }
      else if (c.seg) { const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / L2)); if (Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u) < r) return true; }
    }
    return false;
  }
  // un posto nascosto nel riquadro (o nessuno): pavimentazione ad almeno 9 m dalle strade, libera, da cui si arriva all'asfalto in linea retta
  hidden(t, salt, chance, not) {   // not: un posto già preso, da tenere lontano
    const W = this.world, T = W.TILE, rnd = mulberry((t.i * 73856093) ^ (t.j * 19349663) ^ salt);
    if (rnd() > chance) return null;
    const pick = rnd();
    for (let n = 0; n < 40; n++) {
      const x = t.ox + 6 + rnd() * (T - 12), z = t.oz + 6 + rnd() * (T - 12);
      if (not && Math.hypot(x - not[0], z - not[1]) < 15) continue;
      if (W.paveAt(x, z) < 0.75 || W.roadAt(x, z) > 0.05) continue;
      const y = W.surfaceAt(x, z); if (y < -0.3) continue;
      if (W.nearestRoad(x, z, 9) || this.blocked(x, z, y, 0.6) || !this.reach(x, z, y)) continue;
      return [x, z, pick];
    }
    return null;
  }
  reach(x, z, y) {
    const W = this.world;
    for (let d = 0; d < 8; d++) {
      const a = d * Math.PI / 4 + 0.2, sx = Math.sin(a), sz = Math.cos(a); let L = 0;
      for (let s = 2; s <= 32; s += 1) if (W.roadAt(x + sx * s, z + sz * s) > 0.6) { L = s; break; }
      if (L && this.clear(x, z, x + sx * L, z + sz * L, y)) return true;
    }
    return false;
  }
  clear(ax, az, bx, bz, y) {   // il segmento non attraversa palazzi né muri
    const hit = (x1, z1, x2, z2) => { const d = (bx - ax) * (z2 - z1) - (bz - az) * (x2 - x1); if (Math.abs(d) < 1e-9) return false; const t = ((x1 - ax) * (z2 - z1) - (z1 - az) * (x2 - x1)) / d, u = ((x1 - ax) * (bz - az) - (z1 - az) * (bx - ax)) / d; return t > 0 && t < 1 && u >= 0 && u <= 1; };
    for (const c of this.world.nearColliders((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2 + 1)) {
      if (c.r) { if ((c.y1 !== undefined && c.y1 < y + 0.3) || (c.y0 !== undefined && c.y0 > y + 2)) continue; const r = c.r, n = r.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) if (hit(r[j * 2], r[j * 2 + 1], r[i * 2], r[i * 2 + 1])) return false; }
      else if (c.seg && !c.w) { if (y > c.y + 2.5 || y < c.y - 2.3) continue; const s = c.seg; if (hit(s[0], s[1], s[2], s[3])) return false; }
    }
    return true;
  }
  // ---- un fotogramma. C: { hero (a piedi) o null, want(kind): se serve, x, z (giocatore) }
  update(dt, C) {
    this.t += dt; this.events.length = 0;
    if (quota(0.18, 1.5, 6) > 0.7) for (const t of this.world.tiles.values()) if (!t._pk && t.ready) { const t0 = performance.now(); this.scan(t); speso(performance.now() - t0); break; }   // un riquadro nuovo per volta, mai insieme a un altro lavoro lungo
    for (const [k, o] of this.spots) if (o.t.dead) this.spots.delete(k);
    const used = {}, h = C.hero; for (const k in this.pool) used[k] = 0;
    for (const o of this.spots.values()) {
      if (this.t - (this.taken.get(o.k) ?? -1e9) < BACK) continue;
      const d = Math.hypot(o.x - C.x, o.z - C.z); if (d > SEE) continue;
      if (h && Math.hypot(h.x - o.x, h.z - o.z) < 1.0 && Math.abs(h.y - o.y) < 1.6 && C.want(o.kind)) {
        this.taken.set(o.k, this.t); this.events.push({ t: 'take', kind: o.kind, x: o.x, z: o.z }); continue;
      }
      const K = this.K[o.kind], P = this.pool[o.kind]; let m = P[used[o.kind]++];
      if (!m) { m = { obj: K.make ? K.make() : new THREE.Mesh(K.geo, K.mat), glow: new THREE.Mesh(this.glowGeo, K.gmat) }; m.obj.traverse((q) => { if (q.isMesh) q.castShadow = true; }); m.glow.renderOrder = 1; this.scene.add(m.obj, m.glow); P.push(m); }
      m.obj.visible = m.glow.visible = true;
      const ph = this.t * 2.2 + o.x;
      m.obj.position.set(o.x, o.y + 0.8 + 0.07 * Math.sin(ph), o.z); m.obj.rotation.set(0, this.t * 1.9 + o.z, 0);
      m.glow.position.set(o.x, o.y + 0.04, o.z); m.glow.scale.setScalar(0.9 + 0.12 * Math.sin(ph * 1.3));
    }
    for (const k in this.pool) for (let i = used[k]; i < this.pool[k].length; i++) { const m = this.pool[k][i]; m.obj.visible = m.glow.visible = false; }
  }
  live(o) { return this.t - (this.taken.get(o.k) ?? -1e9) >= BACK; }
  // il più vicino di un tipo (per gli aiuti)
  nearest(kind, x, z) { let b = null, bd = 1e9; for (const o of this.spots.values()) if ((kind === 'weapon' ? !!this.K[o.kind].make : o.kind === kind) && this.t - (this.taken.get(o.k) ?? -1e9) >= BACK) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; b = o; } } return b; }
}
