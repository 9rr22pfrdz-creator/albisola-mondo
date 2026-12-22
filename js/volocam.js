// Camera di volo (gt59). La camera sta dietro al velivolo in una terna sua (guarda, su) che insegue quella del velivolo con ritardo
// morbido: girando si vede il velivolo che si inclina e la camera che lo segue. L'orizzonte accompagna la virata solo in parte;
// un looping lo si segue tutto, senza strappi, in un tonneau gira il velivolo e la camera resta (cielo()).
// Viste, le stesse dell'auto: 0 vicina, 1 larga, 2 dal posto del pilota, 3 da terra (la camera aspetta il velivolo che passa).
import * as THREE from 'three';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V3 = THREE.Vector3, Y = new V3(0, 1, 0), F = new V3(), U = new V3(), L = new V3(), T = new V3(), P = new V3(), M = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), O = new V3(), YP = new V3();

export class CameraVolo {
  // w: mondo; ostacolo(ax, az, bx, bz, y) 0..1: quanto si può andare indietro prima di un muro (camBlocked di main)
  constructor(world, camera, ostacolo) { this.w = world; this.cam = camera; this.ost = ostacolo; this.q = new THREE.Quaternion(); this.cu = new V3(0, 1, 0); this.fov = 60; this.reset(); }
  reset() { this.fresh = true; this.k = 1; this.fl = null; this.oy = 0; this.op = 0; this.look = 0; this.sh = 0; this.pt = 0; }
  // terna → quaternione della camera (guarda verso F, su U)
  terna(q, f, u) { L.crossVectors(u, f).normalize(); T.crossVectors(f, L); M.makeBasis(L.negate(), T, O.copy(f).negate()); return q.setFromRotationMatrix(M); }
  // il «su» della camera in volo. Segue il muso senza rollare con lui (in un looping si capovolge insieme al velivolo, in un tonneau
  // resta dov'è e si vede il velivolo che gira), e intanto torna piano verso il cielo vero, inclinato di un terzo quanto le ali.
  // Col velivolo e la camera capovolti insieme, o col muso in verticale, non torna: niente ribaltamenti in cima a un looping. Scrive u
  cielo(dt, f, u) {
    const c = this.cu, lat = Math.abs(f.y); YP.copy(Y).addScaledVector(f, -f.y); const a = sst(-0.1, 0.4, u.y);
    if (this.fresh || !this.f0 || dt <= 0) { this.f0 = (this.f0 || new V3()).copy(f); if (lat > 0.95) c.copy(u); else c.copy(YP.normalize()).lerp(u, 0.32 * a); }
    else { c.applyQuaternion(Q2.setFromUnitVectors(this.f0, f)); this.f0.copy(f); }
    c.addScaledVector(f, -c.dot(f)).normalize();
    if (lat < 0.97) {
      T.copy(YP.normalize()).lerp(u, 0.32 * a).normalize(); const an = Math.atan2(P.crossVectors(c, T).dot(f), c.dot(T)), s = Math.max(a, sst(0.1, 0.4, c.y)) * sst(0.97, 0.8, lat);
      c.applyQuaternion(Q2.setFromAxisAngle(f, clamp(an * (1 - Math.exp(-8 * s * dt)), -2.6 * s * dt, 2.6 * s * dt)));
    }
    u.copy(c);
  }
  // st: { cam 0..3, look 0..3, yaw e pitch della visuale girata col dito (pitch a riposo 0,18) }; car col suo stato car.A; pos e lookAt: camPos e camLook di main, riscritti
  update(dt, car, st, pos, lookAt, occhio) {
    const A = car.A, S = car.S.volo, fly = car.fly, v = Math.hypot(...A.V), cam = this.cam, len = Math.max(S.len, S.span * 0.72);
    F.fromArray(A.F); U.fromArray(A.U);
    const fov0 = 58 + 7 * clamp(v / 70, 0, 1) + 9 * sst(110, 270, v) + 3 * (A.ab || 0);
    // visuale girata col dito o coi tasti: angoli attorno al velivolo, che tornano da soli (li riporta main)
    const lk = st.look === 1 ? Math.PI : st.look === 2 ? Math.PI / 2 : st.look === 3 ? -Math.PI / 2 : 0, cut = st.look !== this.look || st.cam !== this.vista; this.look = st.look; this.vista = st.cam; if (cut || !fly) this.f0 = null;
    const oy = st.yaw + lk, op = clamp(st.pitch - 0.18, -0.6, 1.3);
    if (st.cam === 2) {   // dal posto del pilota: la testa è legata al velivolo, con un filo di elasticità
      L.fromArray(leftOf(A)); P.set(car.x, car.y + 0.02, car.z).addScaledVector(L, occhio.x).addScaledVector(U, occhio.y).addScaledVector(F, occhio.z);
      this.terna(Q1, F, U); if (this.fresh || cut) this.q.copy(Q1); else this.q.slerp(Q1, 1 - Math.exp(-22 * dt)); this.fresh = false;
      cam.position.copy(P); cam.quaternion.copy(this.q); Q2.setFromAxisAngle(Y, oy); cam.quaternion.multiply(Q2); Q2.setFromAxisAngle(T.set(1, 0, 0), -op * 0.8 - 0.05); cam.quaternion.multiply(Q2);
      this.lens(dt, 66 + 6 * sst(110, 270, v)); this.scossa(dt, A, v, 0.5); return this.fine(pos, lookAt);
    }
    if (st.cam === 3) {   // da terra: ferma, col velivolo che arriva, passa e si allontana; poi si sposta più avanti
      if (!this.fl || cut || this.fl.distanceTo(P.set(car.x, car.y, car.z)) > this.fr) {
        const s = Math.random() < 0.5 ? -1 : 1, go = Math.max(14, v * 2.6), side = 9 + len * 0.8 + v * 0.12, hx = v > 4 ? A.V[0] / v : F.x, hz = v > 4 ? A.V[2] / v : F.z;
        this.fl = new V3(car.x + hx * go - hz * side * s, 0, car.z + hz * go + hx * side * s); const g = Math.max(0, this.w.surfaceAt(this.fl.x, this.fl.z, car.y + 4)); this.fl.y = Math.max(g + 2.2, car.y + A.V[1] * 2 + (Math.random() - 0.6) * 10); this.fr = go * 1.5 + 60; this.fresh = true;
      }
      cam.position.copy(this.fl); P.set(car.x, car.y + S.up * 0.4, car.z); cam.up.copy(Y); cam.lookAt(P); this.q.copy(cam.quaternion);
      const d = this.fl.distanceTo(P); this.lens(dt, clamp(2 * Math.atan(len * 1.5 / d) * 57.3, 9, 60), 6); return this.fine(pos, lookAt);
    }
    // dietro: dove guarda la camera. A terra (e in elicottero) la rotta in piano; in volo il muso, tirato un po' verso dove si va davvero
    if (!fly || S.heli) { F.set(Math.sin(car.yaw), fly ? clamp(A.V[1] / Math.max(20, v * 1.2), -0.35, 0.3) : Math.sin(car.pitch - A.nose) * 0.8, Math.cos(car.yaw)).normalize(); U.copy(Y).lerp(T.fromArray(A.U), fly ? 0.12 : 0.08).normalize(); }
    else {
      if (v > 10) F.lerp(T.fromArray(A.V).multiplyScalar(1 / v), 0.3).normalize();
      this.cielo(dt, F, U);
    }
    this.terna(Q1, F, U);
    const rate = (S.heli ? 3.4 : fly ? 3.8 + 1.4 * sst(60, 200, v) : 5) + (cut ? 999 : 0); if (this.fresh) { this.q.copy(Q1); this.fresh = false; } else this.q.slerp(Q1, 1 - Math.exp(-rate * dt));
    this.oy = cut ? oy : this.oy + (oy - this.oy) * Math.min(1, dt * 14); this.op = cut ? op : this.op + (op - this.op) * Math.min(1, dt * 14);
    // la posizione è quella del velivolo, senza ritardo: la distanza non si allunga con la velocità, resta solo l'elastico degli angoli
    const near = st.cam === 0, d = (near ? 3.4 + len * 1.02 : 5 + len * 1.75) * (1 + 0.1 * clamp(v / 100, 0, 1)), up = (near ? 0.2 : 0.27) * d;
    Q2.copy(this.q); cam.quaternion.setFromAxisAngle(Y, this.oy); Q2.multiply(cam.quaternion); cam.quaternion.setFromAxisAngle(T.set(1, 0, 0), -this.op); Q2.multiply(cam.quaternion);
    const c0 = P.set(car.x, car.y + S.up * 0.45, car.z); T.set(0, up, d).applyQuaternion(Q2);
    if (car.y - this.w.groundAt(car.x, car.z) < 45 && this.ost) { const k = this.ost(c0.x, c0.z, c0.x + T.x, c0.z + T.z, car.y); this.k = k < this.k ? k : Math.min(k, this.k + dt * 0.8); if (this.k < 1) T.multiplyScalar(Math.max(0.35, this.k - 0.05)); } else this.k = Math.min(1, this.k + dt);
    cam.position.copy(c0).add(T); const g = Math.max(this.w.surfaceAt(cam.position.x, cam.position.z, car.y + 3) + 1, 0.8); if (cam.position.y < g) cam.position.y = g;
    // guarda poco sopra il velivolo, più avanti: il velivolo sta sotto il centro e davanti resta lo spazio per vedere dove si va
    T.set(0, 0.35 + len * 0.1, -len * 1.4).applyQuaternion(Q2).add(c0); O.set(0, 1, 0).applyQuaternion(Q2); cam.up.copy(O); cam.lookAt(T); cam.up.copy(Y);
    this.lens(dt, fov0 + (near ? 0 : 3)); this.scossa(dt, A, v, 1); this.fine(pos, lookAt);
  }
  // appeso al paracadute: larga e alta, dietro a chi scende; h: eroe { x, y, z, a }, st come sopra
  para(dt, h, open, st, pos, lookAt) {
    const c = this.cam, a = h.a + st.yaw + (st.look === 1 ? Math.PI : 0), p = clamp(0.32 + (st.pitch - 0.18), -0.5, 1.2), d = 4 + 7.5 * open; F.set(-Math.sin(a) * Math.cos(p), Math.sin(p), -Math.cos(a) * Math.cos(p));
    P.set(h.x, h.y + 1.2 + open * 2.2, h.z).addScaledVector(F, d); if (this.fresh) { this.off = new V3(); this.off.copy(P).sub(T.set(h.x, h.y, h.z)); this.fresh = false; } else this.off.lerp(P.sub(T.set(h.x, h.y, h.z)), 1 - Math.exp(-3.5 * dt));
    c.position.set(h.x, h.y, h.z).add(this.off); const g = Math.max(this.w.surfaceAt(c.position.x, c.position.z, h.y + 3) + 0.8, 0.8); if (c.position.y < g) c.position.y = g;
    c.up.copy(Y); c.lookAt(T.set(h.x, h.y + 1.2 + open * 2, h.z)); this.lens(dt, 64); this.fine(pos, lookAt);
  }
  lens(dt, f, k = 2.5) { this.fov = this.fresh ? f : this.fov + (f - this.fov) * Math.min(1, dt * k); if (Math.abs(this.cam.fov - this.fov) > 0.03) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } }
  // vibrazioni: stallo che si annuncia, postbruciatore, corsa sul terreno. Pochi centesimi di grado, mai fastidiose
  scossa(dt, A, v, k) {
    this.pt += dt; const s = k * (0.006 * (A.buf || 0) + 0.0018 * (A.ab || 0) + (A.flying ? 0 : 0.0016 * clamp(v / 40, 0, 1) * (1 + A.rgh))); this.sh += (s - this.sh) * Math.min(1, dt * 6); if (this.sh < 1e-4) return;
    const t = this.pt; Q2.setFromEuler(E.set(Math.sin(t * 71) * this.sh, Math.sin(t * 53 + 2) * this.sh, Math.sin(t * 61 + 4) * this.sh * 0.7)); this.cam.quaternion.multiply(Q2);
  }
  fine(pos, lookAt) { pos.copy(this.cam.position); lookAt.set(0, 0, -20).applyQuaternion(this.cam.quaternion).add(pos); }
}
const E = new THREE.Euler();
const leftOf = (A) => [A.U[1] * A.F[2] - A.U[2] * A.F[1], A.U[2] * A.F[0] - A.U[0] * A.F[2], A.U[0] * A.F[1] - A.U[1] * A.F[0]];
