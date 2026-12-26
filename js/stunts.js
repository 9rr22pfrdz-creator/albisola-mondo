// Salti e acrobazie (gt49).
//  - Salti unici: 20 rampe sparse per la mappa (data/attivita.json, tools/attivita.mjs). Si prendono forte e dritti: in volo il
//    tempo rallenta e la camera si mette di lato; se atterri lontano e sulle ruote, la prima volta paga ed entra nel conto.
//  - Acrobazie pagate: ogni volo lungo (distanza, altezza, giri su sé stessi), le impennate in moto (js/car.js, car.wh) e le
//    derapate in auto. Sotto una certa misura non si paga niente; i record vanno nelle statistiche.
import * as THREE from 'three';

const SEE = 600;                 // da quanto lontano si vede una rampa
const UNIQUE_PAY = 500;          // prima volta di un salto unico (più un tanto al metro)
const SLOW = 0.3;                // tempo rallentato in volo dopo una rampa
const euro = (v) => Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' }) + ' €';
const n1 = (v) => v.toFixed(1).replace('.', ',');
const $ = (s) => document.querySelector(s);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function rampTex() {   // tavole di legno con la striscia gialla e nera in cima
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#a98454'; c.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 16) { c.fillStyle = y % 32 ? '#9b774a' : '#b38d5c'; c.fillRect(0, y, 128, 15); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y + 15, 128, 1); }
  for (let x = -32; x < 160; x += 32) { c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 16, 0); c.lineTo(x + 32, 22); c.lineTo(x + 16, 22); c.closePath(); c.fill(); }
  c.fillStyle = '#1b1b1b'; for (let x = -16; x < 160; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 16, 0); c.lineTo(x + 32, 22); c.lineTo(x + 16, 22); c.closePath(); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// cuneo pieno: piano inclinato in cima (dal piede, quota 0, al labbro, quota H), fianchi e retro fino a 1.5 m sotto il piede
function rampGeo(L, W, H) {
  const d = -1.5, w = W / 2, P = [], U = [];
  const q = (a, b, c, e, uv) => { P.push(...a, ...b, ...c, ...a, ...c, ...e); U.push(...(uv || [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1])); };
  q([-w, 0, 0], [w, 0, 0], [w, H, L], [-w, H, L], [0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]);   // piano (la striscia in cima, al labbro)
  q([w, d, L], [-w, d, L], [-w, H, L], [w, H, L]);   // retro
  q([-w, d, 0], [-w, d, L], [-w, H, L], [-w, 0, 0]); q([w, d, L], [w, d, 0], [w, 0, 0], [w, H, L]);   // fianchi
  q([w, d, 0], [-w, d, 0], [-w, 0, 0], [w, 0, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}

export class Stunts {
  constructor(scene, world, data, H) {
    this.world = world; this.H = H; const G = H.G;
    G.act = G.act || {}; this.A = G.act; if (!Array.isArray(this.A.jumps)) this.A.jumps = [];
    const st = G.st; for (const k of ['jumpD', 'jumpH', 'airT', 'whT', 'whD', 'drift', 'stunts', 'stuntMoney', 'flips']) if (st[k] === undefined) st[k] = 0;
    const [L, W, Hh] = (data && data.ramp) || [6.5, 4.6, 2];
    this.R = []; const geo = rampGeo(L, W, Hh), mat = new THREE.MeshLambertMaterial({ map: rampTex(), side: THREE.DoubleSide });
    for (const [i, j] of ((data && data.jumps) || []).entries()) {
      const r = world.addRamp({ x: j.x, z: j.z, a: j.a, L, W, H: Hh, y: null, i, yd: j.y });
      const m = new THREE.Mesh(geo, mat); m.rotation.y = j.a; m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); r.m = m; this.R.push(r);
    }
    this.on = null; this.onT = 9; this.air = null; this.slow = 1; this.camT = 0; this.wh = null; this.dr = null; this.txtT = 0;
    this._cp = new THREE.Vector3(); this._cl = new THREE.Vector3();
  }
  count() { return this.A.jumps.length; }
  timeK() { return this.slow; }
  blips(x, z, r) { return this.R.filter((q) => q.y !== null && Math.hypot(q.x - x, q.z - z) < r).map((q) => ({ x: q.x, z: q.z, done: this.A.jumps.includes(q.i) })); }
  text(big, small, secs = 3, cls = '') { const el = $('#stunt'); el.innerHTML = ''; const b = document.createElement('b'); b.textContent = big; el.appendChild(b); if (small) { const s = document.createElement('span'); s.textContent = small; el.appendChild(s); } el.className = 'show ' + cls; this.txtT = secs; }
  update(dt, S, car) {
    // S: { mode, veh: { two, bici, dead, fallen }, dead }
    if (this.txtT > 0 && (this.txtT -= dt) <= 0) $('#stunt').className = '';
    const W = this.world, px = S.x, pz = S.z;
    for (const r of this.R) {   // quota del piede quando il riquadro c'è (il lato più alto, come lo strumento), visibile da vicino
      const d = Math.hypot(r.x - px, r.z - pz); r.m.visible = d < SEE && r.y !== null;
      if (r.y === null && d < SEE + 200 && W.tileAt(r.x, r.z)) {
        let y = -1e9; for (const b of [-r.W / 2, 0, r.W / 2]) y = Math.max(y, W.groundAt(r.x + r.dz * b, r.z - r.dx * b)); r.y = y + 0.02;
        r.m.position.set(r.x, r.y, r.z); r.m.visible = d < SEE;
      } else if (r.y !== null && d > SEE + 400 && !W.tileAt(r.x, r.z)) { r.y = null; r.m.visible = false; }
    }
    const inCar = S.mode === 'car' && !S.veh.dead && !S.dead && !S.veh.sea;   // in barca o in idrovolante niente salti né derapate
    if (!inCar) { this.endAir(car, S, true); this.wh = null; this.dr = null; this.slow = 1; return; }
    // sulla rampa?
    this.onT += dt;
    for (const r of this.R) {
      if (r.y === null || Math.abs(r.x - car.x) > 20 || Math.abs(r.z - car.z) > 20) continue;
      const ex = car.x - r.x, ez = car.z - r.z, a = ex * r.dx + ez * r.dz, b = ex * r.dz - ez * r.dx;
      if (a > r.L * 0.4 && a < r.L + 1 && Math.abs(b) < r.W / 2 + 0.3 && Math.abs(car.y - (r.y + r.H * Math.min(a, r.L) / r.L)) < 0.7) { this.on = r; this.onT = 0; }
    }
    // volo
    if (car.air && !this.air) {
      const sp = car.speed, ok = this.on && this.onT < 0.35 && sp > 11 && Math.cos(wrap(car.yaw - this.on.a)) > 0.85;
      this.air = { x: car.x, z: car.z, y: car.y, top: car.y, t: 0, yaw: car.yaw, rot: 0, uni: ok ? this.on : null };
      if (ok) { this.slow = SLOW; this.camT = 0; this.H.audio.whoosh(0.8); }
    }
    if (this.air && Math.hypot(car.x - (this.lx ?? car.x), car.z - (this.lz ?? car.z)) > 40) this.endAir(car, S, true);   // spostato di colpo (teletrasporto, riprova): il volo non conta
    this.lx = car.x; this.lz = car.z;
    if (this.air) {
      const A = this.air; A.t += dt; A.top = Math.max(A.top, car.y); A.rot += Math.abs(wrap(car.yaw - A.yaw)); A.yaw = car.yaw;
      if (A.uni) this.camT += dt;
      if (A.uni && A.t > 2.6) this.slow = 1;   // un volo lunghissimo non resta al rallentatore
      if (!car.air) this.endAir(car, S, false);
    }
    this.wheelie(dt, S, car);
    this.drift(dt, S, car);
  }
  endAir(car, S, lost) {
    const A = this.air; if (!A) return; this.air = null; this.slow = 1;
    if (lost) return;
    const st = this.H.G.st, d = Math.hypot(car.x - A.x, car.z - A.z), h = A.top - A.y, wet = car.inWater > 0 || this.world.groundAt(car.x, car.z) < -0.6;
    const fell = S.veh.fallen;
    if (d > st.jumpD && !wet) st.jumpD = +d.toFixed(1); if (h > st.jumpH && !wet) st.jumpH = +h.toFixed(1);
    const turns = Math.floor((A.rot + 0.5) / (Math.PI * 2));
    if (A.uni) {
      const r = A.uni, done = this.A.jumps.includes(r.i);
      if (d >= 18 && !wet && !fell && !S.veh.dead) {
        if (!done) {
          this.A.jumps.push(r.i); const pay = Math.round((UNIQUE_PAY + d * 5) / 10) * 10; this.H.money(pay, 'salto unico'); st.stuntMoney += pay; this.H.audio.cash();
          this.text('SALTO UNICO!', `${n1(d)} m · ${this.A.jumps.length} su ${this.R.length} · ${euro(pay)}`, 4.5, 'gold');
        } else this.text('Salto unico già fatto', `${n1(d)} m · ${this.A.jumps.length} su ${this.R.length}`, 3);
        st.stunts++; return;
      }
      this.text('SALTO UNICO FALLITO', wet ? 'In acqua…' : fell ? (S.veh.two ? 'Sei caduto' : 'Ribaltato') : `${n1(d)} m: ci vuole più velocità`, 3, 'ko'); return;
    }
    // volo qualsiasi: si paga da un secondo in aria e dieci metri in su
    if (A.t < 0.9 || d < 10 || wet || fell || S.veh.dead) return;
    const pay = Math.round(d * 1.2 + h * 5 + turns * 60 + (A.t - 0.9) * 15);
    st.stunts++; st.stuntMoney += pay; if (turns) st.flips += turns; this.H.money(pay, 'acrobazia'); this.H.audio.cash();
    this.text(turns ? (turns > 1 ? turns + ' GIRI IN VOLO!' : 'GIRO IN VOLO!') : 'SALTO!', `${n1(d)} m · ${n1(h)} m in alto · ${n1(A.t)} s · ${euro(pay)}`, 3.5);
  }
  wheelie(dt, S, car) {
    if (!S.veh.two) { this.wh = null; return; }
    const up = car.wh > 0.14 && !car.air;
    if (up) {
      if (!this.wh) this.wh = { t: 0, d: 0 };
      this.wh.t += dt; this.wh.d += Math.abs(car.u) * dt; this.wh.down = 0;
      if (this.wh.t > 0.6) { const el = $('#stunt'); this.txtT = 0.4; el.className = 'show live'; el.innerHTML = `<b>IMPENNATA</b><span>${n1(this.wh.t)} s · ${Math.round(this.wh.d)} m</span>`; }
      return;
    }
    if (!this.wh) return;
    if (car.air) return;   // un saltino in impennata non la chiude
    if ((this.wh.down += dt) < 0.2 && !S.veh.fallen) return;
    const W = this.wh; this.wh = null; const st = this.H.G.st;
    if (S.veh.fallen || car.whLoop) { car.whLoop = false; this.text('IMPENNATA FINITA MALE', 'Troppo gas: sei andato giù', 2.5, 'ko'); return; }
    if (W.t > st.whT) st.whT = +W.t.toFixed(1); if (W.d > st.whD) st.whD = Math.round(W.d);
    if (W.t < 1.5) return;
    const pay = Math.round(W.t * 8 + W.d * 0.5); st.stunts++; st.stuntMoney += pay; this.H.money(pay, 'impennata'); this.H.audio.cash();
    this.text('IMPENNATA!', `${n1(W.t)} s · ${Math.round(W.d)} m · ${euro(pay)}`, 3);
  }
  drift(dt, S, car) {
    if (S.veh.two || S.veh.fallen || car.air) { if (car.air) return; this.dr = null; return; }
    const sp = car.speed, beta = Math.abs(Math.atan2(car.v, Math.abs(car.u)));
    if (sp > 9 && beta > 0.28 && car.u > 0) { if (!this.dr) this.dr = { t: 0, low: 0, d: 0 }; this.dr.t += dt; this.dr.d += sp * dt; this.dr.low = 0; if (this.dr.t > 0.8) { const el = $('#stunt'); this.txtT = 0.4; el.className = 'show live'; el.innerHTML = `<b>DERAPATA</b><span>${n1(this.dr.t)} s</span>`; } return; }
    if (!this.dr) return;
    if ((this.dr.low += dt) < 0.35 && sp > 5) return;
    const D = this.dr; this.dr = null; const st = this.H.G.st;
    if (D.t > st.drift) st.drift = +D.t.toFixed(1);
    if (D.t < 1.5 || S.hitT < 0.5) return;   // finita contro un muro: niente
    const pay = Math.round(D.t * 12); st.stunts++; st.stuntMoney += pay; this.H.money(pay, 'derapata'); this.H.audio.cash();
    this.text('DERAPATA!', `${n1(D.t)} s · ${Math.round(D.d)} m · ${euro(pay)}`, 2.5);
  }
  // camera di lato durante un salto unico: ferma a metà del volo, guarda il veicolo
  cam(dt, car, camPos, camLook) {
    const A = this.air; if (!A || !A.uni) return false;
    const r = A.uni, side = -r.dz, sz = r.dx;   // a destra della rampa
    if (this.camT <= dt + 1e-6) { const mx = r.x + r.dx * (r.L + 16), mz = r.z + r.dz * (r.L + 16); this._cp.set(mx + side * 16, r.y + r.H + 4, mz + sz * 16); const g = this.world.surfaceAt(this._cp.x, this._cp.z) + 1.5; if (this._cp.y < g) this._cp.y = g; }
    camPos.copy(this._cp); this._cl.set(car.x, car.y + 0.8, car.z); camLook.copy(this._cl); return true;
  }
}
