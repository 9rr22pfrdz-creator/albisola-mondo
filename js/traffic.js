// Traffico sporadico: auto che girano per le strade attorno al giocatore, a distanze irregolari
// (in media una ogni 25-30 m di strada), tenendo la destra, rallentando dietro ad altre auto o al giocatore.
// Se le urti volano via come le auto in sosta e poi spariscono; nuove auto compaiono lontano, fuori vista.
import * as THREE from 'three';
import { VEHICLES, vehHi, trafficVehicle, vehicleColor } from './vehicles.js?v=gt27';

const COLORS = ['#c9c9c9', '#f2f2f2', '#1d1f22', '#2d4f8a', '#8a1d1d', '#6b6f73', '#2f5d3a', '#b8a47a', '#e0e0d8', '#3a3a40', '#7a2b55', '#c46a1a'];
const CAP = 40;                 // auto al massimo
const PER = 14;                 // al massimo per tipo di veicolo
const R_SPAWN0 = 70, R_SPAWN1 = 210, R_DROP = 260;
const SPACING = 27;             // metri di strada per auto (in media)

export class Traffic {
  constructor(scene, world) {
    this.world = world; this.cars = []; this.pieces = []; this.ends = new Map(); this.tileKey = ''; this.idxT = 0; this.spawnT = 0;
    this.scene = scene; this.shapes = []; this.made = [];   // un gruppo di istanze per veicolo del catalogo, creato quando serve
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3(); this._c = new THREE.Color();
  }

  shape(k) {
    let sh = this.shapes[k]; if (sh) return sh;
    const meshes = vehHi(k).map(({ geo, colored, mat }) => {
      const m = new THREE.InstancedMesh(geo, mat, PER);
      m.count = 0; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PER * 3), 3);
      this.scene.add(m); return { m, colored };
    });
    sh = this.shapes[k] = { meshes, free: Array.from({ length: PER }, (_, i) => PER - 1 - i), L: VEHICLES[k].L, W: VEHICLES[k].W };
    this.made.push(sh); return sh;
  }

  // pezzi di strada dei riquadri caricati, con indice degli estremi per passare da un pezzo all'altro
  reindex() {
    const keys = [...this.world.tiles.keys()].sort().join(',');
    if (keys === this.tileKey) return; this.tileKey = keys;
    const P = [], E = new Map(), key = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
    for (const t of this.world.tiles.values()) for (const [name, rank, hw, oneway, pts, priv] of (t.roads || [])) {
      if (rank < 4 || pts.length < 4 || priv) continue;   // niente traffico nelle strade private (sbarre)
      const n = pts.length / 2, cum = [0];
      for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
      if (cum[n - 1] < 3) continue;
      const pc = { name, rank, hw, oneway, pts, cum, L: cum[n - 1], id: P.length };
      P.push(pc);
      for (const [end, x, z] of [[0, pts[0], pts[1]], [1, pts[n * 2 - 2], pts[n * 2 - 1]]]) { const k = key(x, z); if (!E.has(k)) E.set(k, []); E.get(k).push([pc, end]); }
    }
    this.pieces = P; this.ends = E; this._key = key;
    // le auto su pezzi non più caricati spariscono
    const live = new Set(P.map(p => p.pts));
    for (const c of this.cars) if (!c.fly && !live.has(c.pc.pts)) c.dead = true;
  }

  at(pc, s) {   // punto e direzione a distanza s lungo il pezzo
    const { pts, cum } = pc; let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const f = Math.max(0, Math.min(1, (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)));
    const ax = pts[i * 2 - 2], az = pts[i * 2 - 1], bx = pts[i * 2], bz = pts[i * 2 + 1], L = Math.hypot(bx - ax, bz - az) || 1;
    return [ax + (bx - ax) * f, az + (bz - az) * f, (bx - ax) / L, (bz - az) / L];
  }

  spawn(px, pz, fx, fz, anywhere = false) {
    if (!this.pieces.length) return;
    // pezzo a caso pesato per lunghezza, punto a caso lungo il pezzo, lontano dal giocatore e preferibilmente non davanti
    let tot = 0; for (const p of this.pieces) tot += p.L;
    for (let tries = 0; tries < 12; tries++) {
      let r = Math.random() * tot, pc = this.pieces[0];
      for (const p of this.pieces) { r -= p.L; if (r <= 0) { pc = p; break; } }
      const s = Math.random() * pc.L, [x, z] = this.at(pc, s), d = Math.hypot(x - px, z - pz);
      if (d < (anywhere ? 25 : R_SPAWN0) || d > R_SPAWN1) continue;
      if (!anywhere && d < 120 && ((x - px) * fx + (z - pz) * fz) / d > 0.3) continue;   // non comparire sotto gli occhi
      if (this.cars.some(c => Math.hypot(c.x - x, c.z - z) < 14)) continue;
      const k = trafficVehicle(Math.random(), pc.rank < 7 || pc.hw < 3), sh = this.shape(k); if (!sh.free.length) continue;
      const dir = pc.oneway ? 1 : (Math.random() < 0.5 ? 1 : -1);
      const vmax = pc.rank >= 9 ? 22 + Math.random() * 6 : pc.rank >= 7 ? 12 + Math.random() * 4 : 8 + Math.random() * 4;
      const c = { k, slot: sh.free.pop(), pc, s, dir, v: vmax * 0.8, vmax, x, z, y: this.world.surfaceAt(x, z), yaw: 0, fly: null, dead: false, col: vehicleColor(k, this._c.set(COLORS[Math.floor(Math.random() * COLORS.length)]).getHex(), Math.floor(Math.random() * 1e6)), L: sh.L, W: sh.W };
      this.cars.push(c); this.paint(c); return;
    }
  }
  paint(c) { const m = this.shapes[c.k].meshes.find(o => o.colored).m; this._c.set(c.col).convertSRGBToLinear(); m.instanceColor.setXYZ(c.slot, this._c.r, this._c.g, this._c.b); m.instanceColor.needsUpdate = true; }

  next(c) {   // fine del pezzo: prosegue su un pezzo collegato (preferisce la stessa via e le curve dolci)
    const pc = c.pc, n = pc.pts.length / 2, endIdx = c.dir > 0 ? n - 1 : 0;
    const ex = pc.pts[endIdx * 2], ez = pc.pts[endIdx * 2 + 1], [, , dx, dz] = this.at(pc, c.dir > 0 ? pc.L - 0.01 : 0.01);
    const hx = dx * c.dir, hz = dz * c.dir;
    const cand = (this.ends.get(this._key(ex, ez)) || []).filter(([p, end]) => !(p === pc && end === (c.dir > 0 ? 1 : 0)) && !(p.oneway && end === 1));
    if (!cand.length) return false;
    let best = null, bw = -1e9;
    for (const [p, end] of cand) {
      const [, , ddx, ddz] = this.at(p, end === 0 ? 0.01 : p.L - 0.01), ox = end === 0 ? ddx : -ddx, oz = end === 0 ? ddz : -ddz;
      const cos = hx * ox + hz * oz; if (cos < -0.3) continue;   // niente inversioni a U
      const w = cos * 2 + (p.name && p.name === pc.name ? 1.2 : 0) + Math.random() * 1.6 + (p.rank >= pc.rank ? 0.3 : 0);
      if (w > bw) { bw = w; best = [p, end]; }
    }
    if (!best) return false;
    c.pc = best[0]; c.dir = best[1] === 0 ? 1 : -1; c.s = best[1] === 0 ? 0 : best[0].L;
    return true;
  }

  // urto col giocatore: l'auto vola via (come quelle in sosta) e il giocatore rallenta un poco
  hit(c, car) {
    const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), vx = fx * car.u + fz * car.v, vz = fz * car.u - fx * car.v;
    const sp = Math.max(3, Math.hypot(vx, vz)), dx = vx / sp, dz = vz / sp, rnd = (a) => (Math.random() * 2 - 1) * a;
    const lat = Math.sign((c.x - car.x) * -dz + (c.z - car.z) * dx) || 1;
    c.fly = { vel: new THREE.Vector3(dx * sp * 0.4 - dz * lat * (2 + sp * 0.1) + rnd(1), Math.min(13, 5 + sp * 0.2) + rnd(1), dz * sp * 0.4 + dx * lat * (2 + sp * 0.1) + rnd(1)),
      w: new THREE.Vector3(dx * lat * Math.min(6, 1.5 + sp * 0.15) + rnd(1.5), rnd(2), dz * lat * Math.min(6, 1.5 + sp * 0.15) + rnd(1.5)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, c.yaw, 0)), t: 0 };
    c.y += 0.2; car.u *= 0.84; car.v *= 0.84;
    car.events.push({ t: 'smash', v: sp, m: 0.16 });
  }

  update(dt, car, active = true, walker = null) {
    if (dt <= 0) return;
    const pc0 = car; if (walker) car = { x: walker.x, z: walker.z, y: walker.y, yaw: walker.a };
    this.idxT -= dt; if (this.idxT <= 0) { this.idxT = 1; this.reindex(); }
    const px = car.x, pz = car.z, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    if (this.lx !== undefined && Math.hypot(px - this.lx, pz - this.lz) > 150) { for (const c of this.cars) c.dead = true; this.filled = false; this.tileKey = ''; this.idxT = 0; }
    this.lx = px; this.lz = pz;
    // quante auto: in proporzione ai metri di strada vicini (una ogni ~27 m), mai più di CAP
    if (active) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = 0.25; let near = 0;
        for (const p of this.pieces) { const [x, z] = this.at(p, p.L / 2); if (Math.hypot(x - px, z - pz) < R_SPAWN1) near += p.L; }
        const want = Math.min(CAP, Math.round(near / SPACING / 2));   // metà nei due sensi: in media una ogni ~27 m per corsia percorsa
        const first = !this.filled && this.pieces.length > 0;   // all'inizio (o dopo un teletrasporto) le strade sono già popolate
        for (let k = 0; k < (first ? want * 3 : 4) && this.cars.filter(c => !c.fly).length < want; k++) this.spawn(px, pz, fx, fz, first);
        if (first && this.cars.length >= want * 0.6) this.filled = true;
      }
    }
    const pcx = [px + fx * 1.45, px, px - fx * 1.45], pcz = [pz + fz * 1.45, pz, pz - fz * 1.45];
    for (const c of this.cars) {
      if (c.dead) continue;
      if (c.fly) {   // in volo dopo l'urto
        const F = c.fly; F.t += dt; F.vel.y -= 9.8 * dt;
        c.x += F.vel.x * dt; c.y += F.vel.y * dt; c.z += F.vel.z * dt;
        const g = this.world.surfaceAt(c.x, c.z, c.y + 1);
        if (c.y < g) { c.y = g; if (F.vel.y < -2) F.vel.y *= -0.3; else F.vel.y = 0; F.vel.x *= 0.55; F.vel.z *= 0.55; F.w.multiplyScalar(0.5); }
        const ang = F.w.length(); if (ang > 1e-3) { this._q.setFromAxisAngle(this._p.copy(F.w).divideScalar(ang), ang * dt); F.q.premultiply(this._q); }
        if (F.t > 9) c.dead = true;
        continue;
      }
      const d0 = Math.hypot(c.x - px, c.z - pz);
      if (d0 > R_DROP) { c.dead = true; continue; }
      // distanza libera davanti: altre auto nella stessa direzione e il giocatore
      const [, , tdx, tdz] = this.at(c.pc, c.s), hx = tdx * c.dir, hz = tdz * c.dir;
      let gap = 1e9;
      const look = (ox, oz, len, sm = 2.6) => { const ax = ox - c.x, az = oz - c.z, along = ax * hx + az * hz, side = Math.abs(ax * -hz + az * hx); if (along > 0 && along < 30 && side < sm) gap = Math.min(gap, along - len); };
      for (const o of this.cars) if (o !== c && !o.dead && !o.fly) look(o.x, o.z, (o.L + c.L) / 2);
      if (this.obst) for (const o of this.obst) look(o.x, o.z, (o.L + c.L) / 2);
      if (active) { if (walker) { look(px, pz, (0.9 + c.L) / 2, 1.5); look(pc0.x, pc0.z, (4.2 + c.L) / 2); } else look(px, pz, (4.2 + c.L) / 2); }
      const vt = gap < 3 ? 0 : gap < 16 ? c.vmax * (gap - 3) / 13 : c.vmax;
      c.v += Math.max(-7 * dt, Math.min(2.2 * dt, vt - c.v)); if (c.v < 0) c.v = 0;
      c.s += c.v * dt * c.dir;
      if (c.s > c.pc.L || c.s < 0) {
        const over = c.s > c.pc.L ? c.s - c.pc.L : -c.s;
        if (!this.next(c)) { c.dead = true; continue; }
        c.s += over * c.dir;
        c.s = Math.max(0, Math.min(c.pc.L, c.s));
      }
      const [x, z, dx, dz] = this.at(c.pc, c.s), ddx = dx * c.dir, ddz = dz * c.dir;
      const lane = c.pc.oneway ? 0 : Math.min(c.pc.hw * 0.5, 1.9);   // tiene la destra
      const nx = x - ddz * lane, nz = z + ddx * lane;
      const yaw = Math.atan2(ddx, ddz); let dy = yaw - c.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
      c.yaw += dy * Math.min(1, dt * 8); c.x = nx; c.z = nz;
      c.y += (this.world.surfaceAt(c.x, c.z, c.y + 1) - c.y) * Math.min(1, dt * 12);
      // urto col giocatore (auto: tre cerchi; traffico: due cerchi)
      if (active && !walker) {
        const sx = Math.sin(c.yaw), sz = Math.cos(c.yaw), r2 = c.W / 2 + 0.95;
        for (const o of [c.L * 0.25, -c.L * 0.25]) for (let k = 0; k < 3; k++) {
          if (!c.fly && Math.abs(car.y - c.y) < 2.5 && Math.hypot(c.x + sx * o - pcx[k], c.z + sz * o - pcz[k]) < r2) this.hit(c, car);
        }
      }
    }
    // pulizia e matrici
    for (const c of this.cars) if (c.dead) this.shapes[c.k].free.push(c.slot);
    this.cars = this.cars.filter(c => !c.dead);
    for (const sh of this.made) for (const o of sh.meshes) o.m.count = 0;
    const counts = this.shapes.map(() => 0);
    for (const c of this.cars) {
      if (c.fly) this._q.copy(c.fly.q); else { this._e.set(0, c.yaw, 0); this._q.setFromEuler(this._e); }
      this._m.compose(this._p.set(c.x, c.y, c.z), this._q, this._s);
      for (const o of this.shapes[c.k].meshes) { o.m.setMatrixAt(c.slot, this._m); o.m.count = Math.max(o.m.count, c.slot + 1); }
    }
    for (const sh of this.made) for (const o of sh.meshes) { o.m.instanceMatrix.needsUpdate = true; o.m.visible = o.m.count > 0; }
    // slot liberi in mezzo: matrice a zero (invisibili)
    for (const sh of this.made) for (const slot of sh.free) for (const o of sh.meshes) if (slot < o.m.count) { o.m.setMatrixAt(slot, this._m.makeScale(0, 0, 0)); }
  }
}
