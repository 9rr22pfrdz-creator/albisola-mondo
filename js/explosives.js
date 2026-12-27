// Esplosivi in volo e fuoco a terra. Granate: rimbalzano su terreno, muri e veicoli, rotolano e scoppiano 2,5 secondi dopo il
// lancio. Molotov: si rompono contro la prima cosa che toccano e lasciano una pozza di fiamme per qualche secondo. Razzi: volano
// dritti con la scia di fumo e scoppiano contro la prima cosa che toccano (o in fondo alla gittata).
// Questo modulo li muove, li disegna e dice dove è scoppiato o si è rotto qualcosa (events); i danni li decide main.js, che
// chiede anche chi sta nel fuoco (fires).
import * as THREE from 'three';
import { armMesh, GRAV } from './weapons.js?v=gt74b';

const FUSE = 2.5;        // secondi dal lancio allo scoppio di una granata
const ROCKET = 42;       // velocità del razzo (m/s)
const RANGE = 120;       // poi scoppia da solo
const FIRE = { R: 2.6, life: 7.5 };   // pozza di una molotov: raggio pieno e durata (s)
const WATER = -1.1;      // sotto questa quota è mare: niente fuoco
const rr = (a, b) => a + Math.random() * (b - a);

function rocketMesh() {
  const g = new THREE.Group(), m = (c) => new THREE.MeshLambertMaterial({ color: c });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8).rotateX(Math.PI / 2), m('#4a5530'));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 8).rotateX(Math.PI / 2), m('#3a4228')); tip.position.z = 0.3;
  g.add(body, tip);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.1, 0.1), m('#2b2d31')); f.position.z = -0.17; f.rotation.z = i * Math.PI / 4; g.add(f); }
  return g;
}

export class Explosives {
  constructor(scene, world, arms, fx) {
    this.scene = scene; this.W = world; this.A = arms; this.FX = fx;
    this.P = []; this.fires = []; this.events = []; this.pool = {}; this.t = 0;
  }
  mesh(k) {
    const P = this.pool[k] || (this.pool[k] = []); let m = P.find((q) => !q.visible);
    if (!m) { m = k === 'rocket' ? rocketMesh() : armMesh(k); if (k !== 'rocket') m.scale.setScalar(1.2); m.traverse((q) => { if (q.isMesh) q.castShadow = true; }); this.scene.add(m); P.push(m); }
    m.visible = true; return m;
  }
  // ---- partenze
  throwIt(k, x, y, z, vx, vy, vz) { this.P.push({ k, x, y, z, vx, vy, vz, t: 0, m: this.mesh(k), sx: rr(-9, 9), sz: rr(6, 12), em: 0 }); }
  rocket(x, y, z, dx, dy, dz, sx, sy, sz) {
    // dal petto alla bocca prima di tutto: contro un muro a bruciapelo scoppia lì
    const p = { k: 'rocket', x: sx, y: sy, z: sz, vx: dx * ROCKET, vy: dy * ROCKET, vz: dz * ROCKET, t: 0, d: 0, m: this.mesh('rocket'), em: 0 };
    const L = Math.hypot(x - sx, y - sy, z - sz);
    if (L > 0.05) { const H = this.hit(sx, sy, sz, (x - sx) / L, (y - sy) / L, (z - sz) / L, L, this.C0 || { peds: [], boxes: [] }); if (H.t < L) { this.events.push({ t: 'boom', k: 'rocket', x: sx + (x - sx) * H.t / L, y: sy + (y - sy) * H.t / L, z: sz + (z - sz) * H.t / L, hit: H }); p.m.visible = false; return; } }
    p.x = x; p.y = y; p.z = z; this.P.push(p);
  }
  // il primo ostacolo lungo un tratto (lo stesso test dei colpi d'arma da fuoco: persone, veicoli, palazzi, muri, terreno)
  hit(x, y, z, dx, dy, dz, L, C) {
    const A = this.A; A.cols.length = 0; this.W.nearColliders(x + dx * L / 2, z + dz * L / 2, L / 2 + 1.5, A.cols);
    return A.cast(x, y, z, dx, dy, dz, L, C);
  }
  // ---- un fotogramma. C: { peds, boxes (veicoli vicini), cam }
  update(dt, C) {
    this.events.length = 0; this.t += dt; this.C0 = C;
    for (let i = this.P.length - 1; i >= 0; i--) {
      const p = this.P[i]; p.t += dt;
      if (this.step(p, dt, C)) { p.m.visible = false; this.P.splice(i, 1); continue; }
      this.draw(p, dt);
    }
    this.burn(dt, C);
  }
  step(p, dt, C) {
    if (p.k === 'grenade' && p.t >= FUSE) { this.events.push({ t: 'boom', k: 'grenade', x: p.x, y: p.y, z: p.z }); return true; }
    if (p.k === 'rocket' && p.d > RANGE) { this.events.push({ t: 'boom', k: 'rocket', x: p.x, y: p.y, z: p.z }); return true; }
    const sp = Math.hypot(p.vx, p.vy, p.vz), n = Math.max(1, Math.min(12, Math.ceil(sp * dt / 0.45))), h = dt / n;   // tratti corti: niente muri saltati
    for (let s = 0; s < n; s++) if (this.move(p, h, C)) return true;
    return false;
  }
  move(p, h, C) {
    const W = this.W;
    if (p.rest) {   // a terra: rotola e rallenta; se il terreno sotto manca, ricade
      const g = W.surfaceAt(p.x, p.z, p.y + 0.3);
      if (p.y - g > 0.12) p.rest = false;
      else { p.y = g + 0.05; p.vy = 0; const f = Math.max(0, 1 - 3.5 * h); p.vx *= f; p.vz *= f; }
    }
    if (p.k !== 'rocket' && !p.rest) p.vy -= GRAV * h;
    const L = Math.hypot(p.vx, p.vy, p.vz) * h; if (L < 1e-4) return false;
    const dx = p.vx * h / L, dy = p.vy * h / L, dz = p.vz * h / L;
    const H = this.hit(p.x, p.y, p.z, dx, dy, dz, L + 0.04, C);
    if (H.kind && H.t <= L + 0.04) {
      const x = p.x + dx * H.t, y = p.y + dy * H.t, z = p.z + dz * H.t;
      if (p.k === 'rocket') { this.events.push({ t: 'boom', k: 'rocket', x: x - dx * 0.2, y: y - dy * 0.2, z: z - dz * 0.2, hit: H }); return true; }
      if (p.k === 'molotov') { this.events.push({ t: 'break', k: 'molotov', x: x - dx * 0.1, y: y - dy * 0.1, z: z - dz * 0.1, dx, dz, hit: H }); return true; }
      // granata: rimbalza (sul terreno perde quasi tutto il salto, contro muri e veicoli torna indietro), poi rotola
      p.x = x - dx * 0.05; p.y = y - dy * 0.05; p.z = z - dz * 0.05; const v0 = Math.hypot(p.vx, p.vy, p.vz);
      if (H.kind === 'ground') {
        if (p.rest) { p.vx *= -0.2; p.vz *= -0.2; }   // un gradino: si ferma contro
        else { p.vy = Math.abs(p.vy) * 0.3; p.vx *= 0.6; p.vz *= 0.6; if (p.vy < 1.2) { p.rest = true; p.vy = 0; } }
      } else if (H.nx || H.nz) { const vn = p.vx * H.nx + p.vz * H.nz; if (vn < 0) { p.vx -= 1.4 * vn * H.nx; p.vz -= 1.4 * vn * H.nz; } p.vx *= 0.6; p.vz *= 0.6; p.vy *= 0.7; }
      else { p.vx *= -0.35; p.vz *= -0.35; p.vy *= 0.6; }
      if (v0 > 2.5) this.events.push({ t: 'bounce', x: p.x, y: p.y, z: p.z, v: v0 });
      p.sx *= 0.6; p.sz *= 0.6;
      return false;
    }
    p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; if (p.k === 'rocket') p.d += L;
    if (p.y < -30) return true;
    return false;
  }
  draw(p, dt) {
    const m = p.m, FX = this.FX; m.position.set(p.x, p.y, p.z);
    if (p.k === 'rocket') {
      m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
      const s = Math.hypot(p.vx, p.vy, p.vz) || 1, bx = p.x - p.vx / s * 0.35, by = p.y - p.vy / s * 0.35, bz = p.z - p.vz / s * 0.35;
      p.em += dt; while (p.em > 0.012) { p.em -= 0.012; const f = Math.random() * 0.5; FX.trail(bx - p.vx * dt * f, by - p.vy * dt * f, bz - p.vz * dt * f, 1); }
      FX.fireLight(bx, by - 1.2, bz, 0.9);
    } else {
      if (!p.rest) { m.rotation.x += p.sx * dt; m.rotation.z += p.sz * dt; }
      else { const s = Math.hypot(p.vx, p.vz); m.rotation.x += s * dt * 8; }
      if (p.k === 'molotov') { p.em += dt; while (p.em > 0.03) { p.em -= 0.03; _v.set(0, 0.19, 0); m.localToWorld(_v); FX.trail(_v.x, _v.y, _v.z, 0.45, true); } }
    }
  }
  // ---- fuoco a terra (molotov). Le fiamme si allargano in un attimo, bruciano qualche secondo, poi si spengono
  fireAt(x, y, z) {
    const g = this.W.surfaceAt(x, z, y + 0.8);
    if (g < WATER) { for (let i = 0; i < 6; i++) this.FX.smoke(x + rr(-0.5, 0.5), WATER + 0.1, z + rr(-0.5, 0.5), 0, 0.8); return null; }   // in mare: uno sbuffo e basta
    const f = { x, y: g, z, r: 0.4, t: 0, life: FIRE.life * rr(0.9, 1.1), em: 0 }; this.fires.push(f);
    if (this.fires.length > 10) this.fires.shift();
    return f;
  }
  burn(dt, C) {
    const W = this.W, FX = this.FX;
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i]; f.t += dt;
      if (f.t > f.life) { this.fires.splice(i, 1); continue; }
      const end = f.life - f.t; f.r = FIRE.R * Math.min(1, 0.25 + f.t / 0.45) * Math.min(1, end / 1.8 + 0.15);
      if (C.cam && Math.hypot(f.x - C.cam.x, f.z - C.cam.z) > 140) continue;
      const rate = 24 + 15 * f.r * f.r; f.em += dt;   // un tappeto di fiamme, non qualche scintilla
      while (f.em > 1 / rate) {
        f.em -= 1 / rate; const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * f.r, x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q, y = W.surfaceAt(x, z, f.y + 0.7);
        if (Math.abs(y - f.y) > 1.2) continue;
        FX.flame(x, y + 0.03, z, rr(0.8, 1.35) * (1 - 0.35 * q / (f.r + 0.01)) * Math.min(1, end / 1.5 + 0.4));   // più alte nel mezzo
      }
      FX.fireLight(f.x, f.y, f.z, 0.9);
    }
  }
  // fuochi accesi che toccano il cerchio (x, z, r) a quella quota: il primo, o null
  fireAt3(x, y, z, r = 0) { for (const f of this.fires) if (Math.hypot(x - f.x, z - f.z) < f.r + r && Math.abs(y - f.y) < 1.6) return f; return null; }
  // quanto è vicino il fuoco più vicino (0 lontano … 1 accanto), per il crepitio
  near(x, z) { let k = 0; for (const f of this.fires) k = Math.max(k, 1 - Math.hypot(x - f.x, z - f.z) / 40); for (const p of this.P) if (p.k === 'rocket') k = Math.max(k, 0.35 * (1 - Math.hypot(x - p.x, z - p.z) / 30)); return k; }
  clear() { for (const p of this.P) p.m.visible = false; this.P.length = 0; this.fires.length = 0; }
}
const _v = new THREE.Vector3();
