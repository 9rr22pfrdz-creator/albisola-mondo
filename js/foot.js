// A piedi: il personaggio (modello e animazione) e la sua fisica.
// Cammina, corre, scatta finché ha fiato, salta, nuota; urta palazzi, pilastri, muri, alberi, arredi e veicoli; passa sotto
// i portici e i corpi sospesi; sale i gradini bassi (cordoli, marciapiedi) e non le pareti; cade dai bordi alti.
import * as THREE from 'three';
import { polyPush } from './car.js?v=gt45';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = 0.3;                     // raggio del corpo
// armi a due mani: g = impugnatura puntata, c = abbassata (nel busto, senza torsione), s = mano d'appoggio rispetto all'impugnatura, tw = torsione del busto
const LONG = {
  smg: { g: [-0.25, 0.3, 0.28], c: [-0.08, -0.02, 0.2], s: [0, -0.01, 0.2], tw: -0.7 },
  shotgun: { g: [-0.24, 0.28, 0.24], c: [-0.08, -0.02, 0.17], s: [0, 0.04, 0.3], tw: -0.85 },
  rocket: { g: [-0.2, 0.34, 0.2], c: [-0.1, -0.02, 0.18], s: [0, -0.02, 0.26], tw: -0.55 },   // in spalla: il tubo poggia sulla spalla destra
};
export const FOOT = { WALK: 1.7, RUN: 4.3, SPRINT: 7.0, SWIM: 1.5, SWIMF: 2.4, JUMP: 5.0, GRAV: 13.5, STEP: 0.55, WATER: -1.15, FLOAT: -1.28 };

export class Walker {
  constructor(world) {
    this.w = world; this.x = this.y = this.z = 0; this.vx = this.vz = this.vy = 0; this.a = 0;
    this.ground = true; this.swim = false; this.stamina = 1; this.tired = false; this.rest = 0; this.stun = 0;
    this.speed = 0; this.ph = 0; this.airT = 0; this.sprinting = false; this.events = []; this.boxes = []; this.jumpCD = 0;
  }
  surf(x, z) { return this.w.surfaceAt(x, z, this.y - 0.6); }
  place(x, z, a, yHint) {
    this.x = x; this.z = z; this.a = a; this.vx = this.vz = this.vy = 0; this.speed = 0; this.ground = true; this.swim = false; this.stun = 0;
    this.y = this.w.surfaceAt(x, z, yHint === undefined ? 1e9 : yHint + 0.4);
    if (this.y < FOOT.WATER) { this.swim = true; this.ground = false; this.y = FOOT.FLOAT; }
  }
  // dove il corpo (cerchio di raggio R) può stare: lo spinge fuori da tutto ciò che è solido
  pushOut(nx, nz) {
    const y = this.y, near = this.w.nearColliders(nx, nz, 1.6);
    for (let it = 0; it < 2; it++) {
      for (const c of near) {
        if (c.r) {
          if (c.y1 !== undefined && c.y1 < y + 0.3) continue;
          if (c.y0 !== undefined && c.y0 > y + 2.0) continue;            // corpo sospeso: portico, passaggio, palazzo sopra una galleria
          const r = polyPush(nx, nz, R, c.r); if (r) { nx += r[0] * r[2]; nz += r[1] * r[2]; }
        } else if (c.c) {
          if (c.veh || (c.b && c.b.dead)) continue;   // i veicoli lasciati in giro sono già tra gli ingombri (boxes)
          if (c.y1 !== undefined && c.y1 < y + 0.3) continue;            // pilone sotto l'impalcato su cui cammino
          if (c.y0 === undefined) c.y0 = this.w.groundAt(c.c[0], c.c[1]);
          if (c.y0 > y + 2.5 || (c.b && y > c.y0 + 1.6)) continue;
          const dx = nx - c.c[0], dz = nz - c.c[1], d = Math.hypot(dx, dz) || 1e-3, m = R + Math.min(c.c[2], 1.2);
          if (d < m) { nx += dx / d * (m - d); nz += dz / d * (m - d); }
        } else if (c.seg) {
          if (y > c.y + 2.5 || y < c.y - 2.3) continue;
          if (c.w) { if (c.w.dead) continue; if (y > c.y + (c.w.h || 1) - 0.12) continue; }   // muretto saltato
          const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, t = clamp(((nx - s[0]) * dx + (nz - s[1]) * dz) / L2, 0, 1);
          const px = s[0] + dx * t, pz = s[1] + dz * t, ex = nx - px, ez = nz - pz, d = Math.hypot(ex, ez) || 1e-3, m = R + 0.08;
          if (d < m) {
            // resto dal lato da cui arrivo (il muro non si attraversa nemmeno a scatti)
            const side = (this.x - px) * ex + (this.z - pz) * ez;
            if (side >= 0) { nx += ex / d * (m - d); nz += ez / d * (m - d); } else { nx -= ex / d * (m + d); nz -= ez / d * (m + d); }
          }
        }
      }
      for (const b of this.boxes) {                                       // veicoli: scatole orientate
        if (Math.abs(b.y - y) > 2.2) continue;
        const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = nx - b.x, dz = nz - b.z, lf = dx * s + dz * c, ls = dx * c - dz * s;
        const hl = b.L / 2 + R, hw = b.W / 2 + R; if (Math.abs(lf) >= hl || Math.abs(ls) >= hw) continue;
        const pf = hl - Math.abs(lf), ps = hw - Math.abs(ls);
        if (pf < ps) { const k = Math.sign(lf || 1) * pf; nx += s * k; nz += c * k; } else { const k = Math.sign(ls || 1) * ps; nx += c * k; nz -= s * k; }
      }
    }
    return [nx, nz];
  }
  // prova a spostarsi in (nx, nz): restituisce la quota del suolo lì, o NaN se è una parete o un gradino troppo alto
  tryMove(nx, nz, lim) {
    const g = this.surf(nx, nz); if (g - this.y > lim) return NaN;
    const dx = nx - this.x, dz = nz - this.z, d = Math.hypot(dx, dz);
    if (this.ground && d > 1e-4) { const k = 0.45 / d, g2 = this.surf(this.x + dx * k, this.z + dz * k); if (g2 - this.y > 0.62 && g2 > g) return NaN; }   // pendio troppo ripido
    return g;
  }
  // inp = { mx, mz: direzione voluta nel mondo (lunghezza 0..1), sprint, walk, jump }
  update(dt, inp) {
    this.events.length = 0;
    let mx = inp.mx || 0, mz = inp.mz || 0, L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; L = 1; }
    if (this.stun > 0) { this.stun -= dt; L = 0; }
    if (this.jumpCD > 0) this.jumpCD -= dt;
    // andatura
    let vmax = 0; this.sprinting = false;
    if (L > 0.08) {
      const wantSprint = inp.sprint && !this.tired && L > 0.6;
      if (this.swim) { vmax = wantSprint ? FOOT.SWIMF : FOOT.SWIM; this.sprinting = wantSprint; }
      else if (wantSprint) { vmax = FOOT.SPRINT; this.sprinting = true; }
      else vmax = (L < 0.62 || inp.walk) ? FOOT.WALK * Math.min(1, L / 0.6) : FOOT.RUN;
      if (!this.swim && this.ground) {
        if (this.y < -0.2) { const k = clamp((-this.y - 0.2) / 0.9, 0, 1); vmax *= 1 - 0.55 * k; if (k > 0.4) this.sprinting = false; }   // nell'acqua bassa si arranca
        const ux = mx / L, uz = mz / L, sl = (this.surf(this.x + ux * 0.45, this.z + uz * 0.45) - this.y) / 0.45;
        if (sl > 0.3) vmax *= clamp(1.18 - sl * 0.6, 0.4, 1);            // in salita si rallenta
      }
    }
    // fiato
    if (this.sprinting && (this.speed > 2 || this.swim)) {
      this.stamina -= dt / (this.swim ? 21 : 15); this.rest = 0.7;   // fiato (gt45): 15 s di corsa, 21 di nuoto veloce
      if (this.stamina <= 0) { this.stamina = 0; this.tired = true; this.events.push({ t: 'tired' }); }
    } else { this.rest -= dt; if (this.rest <= 0) this.stamina = Math.min(1, this.stamina + dt / 5.5); if (this.tired && this.stamina > 0.25) this.tired = false; }   // si riprende in 5 s e mezzo
    // velocità orizzontale
    const tvx = L > 0.08 ? mx / L * vmax : 0, tvz = L > 0.08 ? mz / L * vmax : 0;
    const acc = (this.ground ? (L > 0.08 ? 24 : 32) : this.swim ? 5 : 3) * dt;
    let dvx = tvx - this.vx, dvz = tvz - this.vz; const dl = Math.hypot(dvx, dvz); if (dl > acc) { dvx *= acc / dl; dvz *= acc / dl; }
    this.vx += dvx; this.vz += dvz;
    // salto
    if (inp.jump && this.ground && !this.swim && this.jumpCD <= 0 && this.y > -0.7) { this.vy = FOOT.JUMP; this.ground = false; this.airT = 0; this.jumpCD = 0.35; this.events.push({ t: 'jump' }); }
    // spostamento a piccoli passi (mai più di 20 cm per volta: niente muri attraversati)
    const dist = Math.hypot(this.vx, this.vz) * dt, ns = Math.max(1, Math.ceil(dist / 0.2)), h = dt / ns, x0 = this.x, z0 = this.z;
    for (let k = 0; k < ns; k++) this.step(h);
    const real = Math.hypot(this.x - x0, this.z - z0) / dt;
    this.speed += (real - this.speed) * Math.min(1, dt * 14);
    const want = Math.hypot(this.vx, this.vz);
    if (want > 0.6 && real < want * 0.5) { const kk = Math.max(0.3, real / want); this.vx *= kk; this.vz *= kk; }   // contro un muro non si accumula velocità
    // orientamento: verso dove va
    if (L > 0.08) { let da = Math.atan2(mx, mz) - this.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; this.a += da * Math.min(1, dt * (this.swim ? 4 : 11)); }
    // passo dell'animazione: avanza con la strada fatta
    this.ph += this.speed * dt * (this.swim ? 2.6 : this.speed > 5.2 ? 1.75 : this.speed > 2.6 ? 2.05 : 3.3);
  }
  step(h) {
    const F = FOOT;
    let nx = this.x + this.vx * h, nz = this.z + this.vz * h;
    [nx, nz] = this.pushOut(nx, nz);
    if (this.swim) {
      const g = this.surf(nx, nz);
      if (g > F.WATER + 0.07) {                                          // tocco il fondo: esco dall'acqua camminando
        if (g - this.y > 2.2) { nx = this.x; nz = this.z; this.events.push({ t: 'quay' }); }   // scogliera o banchina alta: non si sale
        else {                                                           // spiaggia, oppure un bordo basso (fino a un metro sull'acqua) su cui ci si issa
          const climb = g - this.y > 1.35; this.swim = false; this.ground = true; this.y = g; this.vy = 0;
          if (climb) { this.stun = 0.7; this.vx = this.vz = 0; }
          this.events.push({ t: 'out', climb });
        }
      } else this.y += (F.FLOAT - this.y) * Math.min(1, h * 6);
      this.x = nx; this.z = nz; return;
    }
    if (this.ground) {
      let g = this.tryMove(nx, nz, F.STEP);
      if (Number.isNaN(g)) {                                             // bloccato: scivolo lungo l'ostacolo, un asse alla volta
        const gx = this.tryMove(nx, this.z, F.STEP), gz = this.tryMove(this.x, nz, F.STEP);
        if (!Number.isNaN(gx) && (Number.isNaN(gz) || Math.abs(nx - this.x) >= Math.abs(nz - this.z))) { nz = this.z; g = gx; this.vz *= 0.5; }
        else if (!Number.isNaN(gz)) { nx = this.x; g = gz; this.vx *= 0.5; }
        else { nx = this.x; nz = this.z; g = this.surf(nx, nz); this.vx *= 0.3; this.vz *= 0.3; }
      }
      this.x = nx; this.z = nz;
      if (g < this.y - 0.6) { this.ground = false; this.vy = 0; this.airT = 0; }   // oltre il bordo: si cade
      else this.y = Math.max(this.y - 9 * h, g);                          // i piccoli dislivelli in discesa si seguono senza scatti
      if (this.ground && this.y < F.WATER && g < F.WATER) { this.ground = false; this.swim = true; this.events.push({ t: 'splash', v: 1 }); }
      return;
    }
    // in aria
    this.airT += h; this.vy -= F.GRAV * h; const ny = this.y + this.vy * h;
    let g = this.surf(nx, nz);
    if (g - Math.max(ny, this.y) > 0.3) { nx = this.x; nz = this.z; g = this.surf(nx, nz); this.vx *= 0.4; this.vz *= 0.4; }   // contro un bordo più alto dei piedi
    this.x = nx; this.z = nz;
    if (ny <= g) {
      if (g < F.WATER) {                                                  // in acqua
        if (ny <= F.FLOAT) { this.swim = true; this.y = F.FLOAT - Math.min(0.5, -this.vy * 0.05); this.events.push({ t: 'splash', v: -this.vy }); this.vy = 0; this.vx *= 0.4; this.vz *= 0.4; }
        else this.y = ny;
        return;
      }
      this.y = g; this.ground = true; const v = -this.vy; this.vy = 0;
      if (this.airT > 0.12) this.events.push({ t: 'land', v });
      if (v > 9.5) { this.stun = Math.min(1.1, (v - 9.5) * 0.12 + 0.35); this.vx *= 0.2; this.vz *= 0.2; }    // caduta lunga: ci si ferma un attimo
    } else {
      this.y = ny;
      if (g < F.WATER && ny <= F.FLOAT) { this.swim = true; this.y = F.FLOAT - Math.min(0.5, -this.vy * 0.05); this.events.push({ t: 'splash', v: -this.vy }); this.vy = 0; this.vx *= 0.4; this.vz *= 0.4; }
    }
  }
}

// ---------------------------------------------------------------- modello
// Figura a blocchi con gomiti e ginocchia; guarda verso +z. pose() la anima da uno stato del Walker.
// Con rig = true non crea mesh: ogni pezzo è un segnaposto (userData.g geometria condivisa, userData.s colore: pelle,
// maglia, maniche, avambracci, pantaloni, cosce, polpacci, scarpe, capelli…) che la folla (js/peds.js) disegna a istanze.
const GC = new Map(), gc = (k, f) => { let g = GC.get(k); if (!g) GC.set(k, (g = f())); return g; };
const bx = (w, h, d) => gc(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
export function makeHero(colors = {}, rig = false) {
  const C = Object.assign({ skin: '#dcb18e', shirt: '#2f6db5', pants: '#2b3140', shoe: '#eeeeea', hair: '#3a2a20' }, colors);
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const M = rig ? null : { skin: mat(C.skin), shirt: mat(C.shirt), pants: mat(C.pants), shoe: mat(C.shoe), hair: mat(C.hair) };
  if (M) Object.assign(M, { sleeve: M.shirt, fore: M.skin, thigh: M.pants, shin: M.pants });
  const parts = [];
  const part = (geo, m, x, y, z) => {
    if (rig) { const o = new THREE.Object3D(); o.position.set(x, y, z); o.userData.g = geo; o.userData.s = m; parts.push(o); return o; }
    const o = new THREE.Mesh(geo, typeof m === 'string' ? M[m] : m); o.position.set(x, y, z); o.castShadow = true; return o;
  };
  const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  const chest = new THREE.Group(); chest.position.y = 0.1; hips.add(chest);
  const hipM = part(bx(0.36, 0.2, 0.21), 'pants', 0, 0.02, 0); hips.add(hipM);
  const chestM = part(bx(0.42, 0.44, 0.23), 'shirt', 0, 0.24, 0); chest.add(chestM);
  const head = new THREE.Group(); head.position.set(0, 0.5, 0); chest.add(head);
  head.add(part(gc('neck', () => new THREE.CylinderGeometry(0.05, 0.055, 0.08, 8)), 'skin', 0, 0.02, 0));
  const skull = part(gc('skull', () => new THREE.SphereGeometry(0.118, 12, 10)), 'skin', 0, 0.17, 0.005); skull.scale.set(0.95, 1.12, 1); head.add(skull);
  const hair = part(gc('hair', () => new THREE.SphereGeometry(0.124, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)), 'hair', 0, 0.185, -0.012); hair.scale.set(0.97, 1.1, 1.03); head.add(hair);
  const limb = (parent, x, y, w1, l1, m1, w2, l2, m2, end) => {
    const a = new THREE.Group(); a.position.set(x, y, 0); parent.add(a); a.add(part(bx(w1, l1, w1), m1, 0, -l1 / 2, 0));
    const b = new THREE.Group(); b.position.y = -l1; a.add(b); b.add(part(bx(w2, l2, w2), m2, 0, -l2 / 2, 0)); end(b, l2);
    return [a, b];
  };
  const hand = (b, l) => b.add(part(bx(0.075, 0.1, 0.09), 'skin', 0, -l - 0.04, 0));
  const shoe = (b, l) => b.add(part(bx(0.115, 0.09, 0.27), 'shoe', 0, -l - 0.035, 0.055));
  const J = { root, hips, chest, head, hipM, chestM, hair };
  J.gun = new THREE.Object3D(); chest.add(J.gun);   // armi lunghe (a due mani): la posa le mette davanti al fianco
  // casco (solo in sella)
  const helmet = new THREE.Group(); head.add(helmet); helmet.visible = false;
  if (!rig) {
    helmet.add(part(new THREE.SphereGeometry(0.15, 12, 10), mat(C.helmet || '#e8e8e4'), 0, 0.17, 0.0));
    helmet.add(part(new THREE.BoxGeometry(0.2, 0.07, 0.03), mat('#101215'), 0, 0.17, 0.14));
  }
  [J.la, J.lf] = limb(chest, -0.255, 0.43, 0.1, 0.29, 'sleeve', 0.085, 0.26, 'fore', hand);
  [J.ra, J.rf] = limb(chest, 0.255, 0.43, 0.1, 0.29, 'sleeve', 0.085, 0.26, 'fore', hand);
  J.hand = new THREE.Object3D(); J.hand.position.y = -0.3; J.lf.add(J.hand);   // pistola e mazza: nel pugno del braccio armato
  [J.ll, J.lk] = limb(hips, -0.1, -0.02, 0.15, 0.44, 'thigh', 0.125, 0.4, 'shin', shoe);
  [J.rl, J.rk] = limb(hips, 0.1, -0.02, 0.15, 0.44, 'thigh', 0.125, 0.4, 'shin', shoe);
  if (rig) {   // pezzi che solo alcuni pedoni hanno (la folla nasconde quelli che non servono)
    J.x = {
      hairL: part(bx(0.25, 0.3, 0.09), 'hair', 0, 0.1, -0.1),                                                    // capelli lunghi dietro
      skirt: part(gc('skirt', () => new THREE.CylinderGeometry(0.2, 0.29, 0.4, 10, 1, true)), 'skirtC', 0, -0.17, 0),   // gonna
      cap: part(gc('cap', () => new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)), 'capC', 0, 0.2, 0),
      brim: part(bx(0.2, 0.02, 0.12), 'capC', 0, 0.21, 0.13),
      bag: part(bx(0.07, 0.24, 0.3), 'bagC', 0.27, -0.12, 0),                                                    // borsa a tracolla
      pack: part(bx(0.3, 0.36, 0.14), 'bagC', 0, 0.26, -0.18),                                                   // zaino
    };
    head.add(J.x.hairL, J.x.cap, J.x.brim); hips.add(J.x.skirt, J.x.bag); chest.add(J.x.pack);
  }
  // ---- arma in mano. w.arm = { k: tipo, aim: 0 abbassata … 1 puntata, p: alzo della mira (rad), kick: rinculo 0..1 }
  // Pistola, mazza, granata e molotov nel pugno del braccio armato (J.la); mitraglietta, fucile a pompa e lanciarazzi a due mani,
  // il busto girato di traverso: J.gun li regge e le braccia ci arrivano da sole (cinematica inversa a due ossa).
  // A.th: lancio in corso (0..1): carica dietro la testa, poi il braccio va avanti e l'oggetto parte a metà.
  function armPose(T, A, w) {
    const k = clamp(A.aim, 0, 1), kick = A.kick || 0, p = A.p || 0;
    if (A.k === 'bat') {
      if (w.atk && w.atk.n === 3) {   // colpo di mazza: carica dietro la spalla, poi giù di traverso
        const u = w.atk.u, back = u < 0.38 ? Math.sin(u / 0.38 * Math.PI / 2) : Math.max(0, 1 - (u - 0.38) / 0.14), hit = u < 0.38 ? 0 : u < 0.6 ? (u - 0.38) / 0.22 : Math.max(0, 1 - (u - 0.6) / 0.4);
        T.la = -0.4 - 2.3 * back - 1.0 * hit; T.lf = -1.6 * back - 0.25 * hit; T.lz = -0.3 * back + 0.35 * hit; T.chestZ = -0.75 * back + 0.7 * hit; T.lean = 0.05 + 0.25 * hit;
        T.ra = -0.5 * hit; T.rf = -0.6; T.head = 0.05;
      } else { T.la = -0.35 + T.la * 0.3; T.lf = -1.05; T.lz = -0.12; }
      return;
    }
    if (A.k === 'grenade' || A.k === 'molotov') {
      const u = A.th || 0;
      if (!u) { T.la = -0.28 + T.la * 0.3; T.lf = -0.75; T.lz = -0.1; return; }
      const back = u < 0.4 ? Math.sin(u / 0.4 * Math.PI / 2) : Math.max(0, 1 - (u - 0.4) / 0.14), fw = u < 0.4 ? 0 : u < 0.62 ? (u - 0.4) / 0.22 : Math.max(0, 1 - (u - 0.62) / 0.38);
      T.la = -0.3 - 3.0 * back - 1.25 * fw; T.lf = -1.75 * back - 0.15 * fw; T.lz = -0.3 * back - 0.1 * fw; T.chestZ = -0.55 * back + 0.5 * fw;
      T.lean += 0.2 * fw - 0.08 * back; T.ra = -0.7 * back - 0.25 * fw; T.rf = -0.5; T.head = 0.05 - 0.1 * back;
      return;
    }
    if (A.k === 'pistol') {   // un braccio: lungo il lato quando è giù, teso verso il bersaglio quando spara
      const ca = -0.22 + T.la * 0.3, cf = -0.55;
      T.la = ca + (-(Math.PI / 2) - p - T.lean - ca - 0.35 * kick) * k; T.lf = cf + (-0.05 - 0.3 * kick - cf) * k;
      T.chestZ = T.chestZ * (1 - k) + 0.18 * k; T.lz = -0.08 * (1 - k) - 0.2 * k; T.head = T.head * (1 - k) + 0.04 * k;
      return;
    }
    const L = LONG[A.k]; if (!L) return;
    const tw = L.tw, ct = Math.cos(-tw), st = Math.sin(-tw);
    // posizione e orientamento dell'arma nel busto (senza torsione), poi riportati nel busto girato
    const gx = L.c[0] + (L.g[0] - L.c[0]) * k, gy = L.c[1] + (L.g[1] - L.c[1]) * k, gz = L.c[2] + (L.g[2] - L.c[2]) * k - 0.05 * kick;
    const pitch = 0.6 * (1 - k) - (p + T.lean) * k - 0.12 * kick, yaw = 0.42 * (1 - k);
    const sp = Math.sin(pitch), cp = Math.cos(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
    const fwd = (x, y, z) => { const y1 = y * cp - z * sp, z1 = y * sp + z * cp; return [gx + x * cy + z1 * sy, gy + y1, gz - x * sy + z1 * cy]; };   // punto dell'arma nel busto
    const loc = (v) => [v[0] * ct + v[2] * st, v[1], -v[0] * st + v[2] * ct];
    const g = loc([gx, gy, gz]); J.gun.position.set(g[0], g[1], g[2]); J.gun.rotation.set(pitch, yaw - tw, 0, 'YXZ');
    T.chestZ = tw; T.head = T.head * 0.5 - 0.06 * k;
    const a = ik(-0.255, loc(fwd(0, -0.02, 0))), b = ik(0.255, loc(fwd(L.s[0], L.s[1], L.s[2])));
    T.la = a[0]; T.lz = a[1]; T.lf = a[2]; T.ra = b[0]; T.rz = b[1]; T.rf = b[2];
  }
  // due ossa (braccio 0.29, avambraccio fino al pugno 0.30) dalla spalla (sx, 0.43, 0) al punto t del busto:
  // [rotazione x della spalla, rotazione z della spalla, gomito]
  function ik(sx, t) {
    const A1 = 0.29, B1 = 0.3; let vx = t[0] - sx, vy = t[1] - 0.43, vz = t[2];
    const L0 = Math.hypot(vx, vy, vz) || 1e-3, d = clamp(L0, 0.1, A1 + B1 - 0.003); vx *= d / L0; vy *= d / L0; vz *= d / L0;
    const be = -(Math.PI - Math.acos(clamp((A1 * A1 + B1 * B1 - d * d) / (2 * A1 * B1), -1, 1)));
    const qy = -A1 - B1 * Math.cos(be), qz = -B1 * Math.sin(be);
    const ph = Math.asin(clamp(-vx / qy, -1, 1)), y1 = qy * Math.cos(ph);
    return [Math.atan2(vz, vy) - Math.atan2(qz, y1), ph, be];
  }
  const cur = {};   // angoli correnti (si avvicinano a quelli voluti: niente scatti tra un movimento e l'altro)
  const set = (k, v, r) => { cur[k] = cur[k] === undefined ? v : cur[k] + (v - cur[k]) * r; return cur[k]; };
  function pose(w, dt) {
    const arm = w.arm && w.arm.k !== 'fist' ? w.arm : null, r = Math.min(1, dt * (w.atk || (arm && arm.k !== 'bat') ? 30 : 13)), sp = w.speed, mv = Math.min(1, sp / 1.3), run = clamp((sp - 1.9) / 2.2, 0, 1), spr = clamp((sp - 4.7) / 2, 0, 1), p = w.ph;
    let T;
    if (w.limp) {   // a terra, molle: gambe distese, braccia aperte
      T = { lean: 0, hy: 0.95, head: 0.1, chestZ: 0, la: 0.25, ra: -0.15, lf: -0.3, rf: -0.5, az: 0.7, ll: 0.08, rl: -0.12, lk: 0.15, rk: 0.35 };
    } else if (w.cower) {   // rannicchiato con le mani sulla testa
      T = { lean: 0.75, hy: 0.62, head: 0.5, chestZ: 0, la: -2.5, ra: -2.5, lf: -1.9, rf: -1.9, az: 0.35, ll: -1.3, rl: -1.1, lk: 1.9, rk: 1.7 };
    } else if (w.ride) {   // in sella: R = { seat: altezza dell'anca, lean: busto in avanti, arm: braccia verso il manubrio, thigh, knee }
      const R = w.ride; T = { lean: R.lean, hy: R.seat, head: -R.lean * 0.8, chestZ: 0, la: -R.arm, ra: -R.arm, lf: -R.el, rf: -R.el, az: 0.12, ll: -R.thigh, rl: -R.thigh, lk: R.knee, rk: R.knee };
    } else if (w.swim) {
      const k = Math.min(1, sp / 1.2), q = sp > 0.25 ? p : (w.idleT = (w.idleT || 0) + dt * 1.6);
      T = { lean: 1.22 - 0.5 * (1 - k), hy: 0.95 + (-0.2 - w.y - 0.95) * 1 + 0.03 * Math.sin(q * 2), head: -0.95 + 0.45 * (1 - k), chestZ: 0.12 * Math.sin(q) * k,
        la: -1.6 + (-1.55 * Math.cos(q)) * k - 0.2 * Math.sin(q) * (1 - k), ra: -1.6 + (1.55 * Math.cos(q)) * k + 0.2 * Math.sin(q) * (1 - k), lf: -0.35 - 0.35 * Math.max(0, Math.sin(q)) * k, rf: -0.35 - 0.35 * Math.max(0, -Math.sin(q)) * k, az: 0.25 * (1 - k),
        ll: 0.28 * Math.sin(q * 2.4) * (0.4 + 0.6 * k) + 0.5 * (1 - k), rl: -0.28 * Math.sin(q * 2.4) * (0.4 + 0.6 * k) + 0.5 * (1 - k), lk: 0.25 + 0.5 * (1 - k), rk: 0.25 + 0.5 * (1 - k) };
    } else if (!w.ground) {
      const up = w.vy > 0 ? 1 : 0;
      T = { lean: 0.1, hy: 0.95, head: 0, chestZ: 0, la: -0.6 - 0.9 * up, ra: 0.5 - 1.6 * up, lf: -0.7, rf: -0.5, az: 0.35, ll: -0.75, rl: 0.25, lk: 1.0, rk: 0.7 };
    } else {
      const A = (0.36 + 0.4 * run + 0.22 * spr) * mv, s = Math.sin(p), c = Math.cos(p), K = (0.5 + 0.75 * run + 0.3 * spr) * mv, aa = (0.3 + 0.55 * run + 0.25 * spr) * mv, el = -(0.12 + 1.15 * run + 0.25 * spr) * mv - 0.06;
      const idle = (1 - mv) * Math.sin((w.idleT = (w.idleT || 0) + dt * 1.7)) * 0.015;
      const st = w.stoop || 0, tk = w.talk ? (1 - mv) : 0, tq = (w.idleT || 0) * 2.3;
      T = { lean: 0.02 + st + 0.1 * run + 0.13 * spr + (w.stun > 0 ? 0.5 : 0), hy: 0.95 - (0.012 + 0.03 * run) * Math.abs(c) * mv - (w.stun > 0 ? 0.18 : 0) + idle, head: w.stun > 0 ? 0.3 : -0.05 * run, chestZ: 0.07 * s * mv * (0.4 + run),
        ll: -A * s, rl: A * s, lk: 0.06 + K * Math.max(0, c) + (w.stun > 0 ? 0.6 : 0), rk: 0.06 + K * Math.max(0, -c) + (w.stun > 0 ? 0.6 : 0),
        la: aa * s, ra: -aa * s, lf: el - 0.25 * Math.max(0, -s) * run, rf: el - 0.25 * Math.max(0, s) * run, az: 0.06 + 0.05 * run };
      if (st) T.head -= st * 0.9;
      if (tk) { T.ra -= tk * (0.45 + 0.35 * Math.sin(tq)); T.rf -= tk * (1.2 + 0.4 * Math.sin(tq * 1.7)); T.lf -= tk * 0.5 * Math.max(0, Math.sin(tq * 0.6)); T.head += 0.06 * Math.sin(tq * 0.8) * tk; }   // chi chiacchiera gesticola
      // in guardia (pugni chiusi davanti al mento) e colpi: w.guard 0..1, w.atk = { n: 0 e 1 i due pugni, 2 il calcio, u: 0..1 }
      const gk = w.atk ? 1 : clamp(w.guard || 0, 0, 1);
      if (gk > 0) { const m = (a, b) => a + (b - a) * gk; T.la = m(T.la, -0.62); T.ra = m(T.ra, -0.62); T.lf = m(T.lf, -1.95); T.rf = m(T.rf, -1.95); T.az = m(T.az, 0.22); T.lean = m(T.lean, 0.1); T.head = m(T.head, 0.08); }
      if (w.atk) {
        const u = w.atk.u, e = u < 0.42 ? Math.sin(u / 0.42 * Math.PI / 2) : Math.max(0, 1 - (u - 0.42) / 0.58);   // allungo, poi si torna in guardia
        if (w.atk.n === 0) { T.la = -0.62 - 0.95 * e; T.lf = -1.95 + 1.8 * e; T.chestZ = 0.42 * e; }
        else if (w.atk.n === 1) { T.ra = -0.62 - 0.95 * e; T.rf = -1.95 + 1.8 * e; T.chestZ = -0.48 * e; }
        else if (w.atk.n === 2) { const c0 = Math.min(1, u * 5); T.rl = -1.45 * e - 0.3 * c0 * (1 - e); T.rk = 0.12 + 1.3 * c0 * (1 - e); T.ll = 0.12 * e; T.lk = 0.08; T.lean = 0.1 - 0.32 * e; T.hy -= 0.03 * e; }
      }
      if (arm) armPose(T, arm, w);
    }
    if (w.flinch > 0) { const f = Math.min(1, w.flinch); T.lean -= 0.4 * f; T.head += 0.35 * f; T.la -= 0.5 * f; T.ra -= 0.5 * f; T.lf -= 0.8 * f; T.rf -= 0.8 * f; }   // colpito: busto e testa indietro
    hips.rotation.x = set('lean', T.lean, r); hips.position.y = set('hy', T.hy, r); head.rotation.x = set('head', T.head, r); chest.rotation.y = set('cz', T.chestZ, r);
    J.la.rotation.x = set('la', T.la, r); J.ra.rotation.x = set('ra', T.ra, r); J.lf.rotation.x = set('lf', T.lf, r); J.rf.rotation.x = set('rf', T.rf, r);
    set('az', T.az, r); J.la.rotation.z = set('lz', T.lz ?? -T.az, r); J.ra.rotation.z = set('rz', T.rz ?? T.az, r);
    J.ll.rotation.x = set('ll', T.ll, r); J.rl.rotation.x = set('rl', T.rl, r); J.lk.rotation.x = set('lk', T.lk, r); J.rk.rotation.x = set('rk', T.rk, r);
  }
  return { group: root, pose, J, parts, helmet: (on) => { helmet.visible = on; hair.visible = !on; } };
}
