// Segni e fumo delle gomme (gt63): quando una ruota pattina o striscia (sgommata da fermi, freno a mano, derapata, frenata a fondo) lascia
// sull'asfalto una striscia scura che svanisce in un minuto, e fuma. Sull'erba, sulla terra e sulla sabbia niente segni, solo polvere.
// Tutte le strisce sono un disegno solo, un anello di MAX tratti: i più vecchi lasciano il posto ai nuovi. Quanto striscia ogni asse lo
// dice la fisica (car.skF, car.skR di js/guida.js; con le guide di prima si ricava dalla deriva)
import * as THREE from 'three';
const MAX = 900, DURA = 60, PASSO = 0.28, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Sgommate {
  // fx: js/fx.js per il fumo; poco: meno fumo (telefoni); molle(x, z): 1 dove il fondo è terra, erba o sabbia
  constructor(scene, world, fx, poco, molle) {
    this.w = world; this.fx = fx; this.k = poco ? 0.55 : 1; this.molle = molle; this.n = 0; this.t = 0; this.F = []; for (let i = 0; i < 4; i++) this.F.push({ on: false, x: 0, z: 0, L: [0, 0, 0], R: [0, 0, 0], a: 0, f: Math.random(), so: 0, soT: 0 });
    const g = new THREE.BufferGeometry(), ix = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) { const a = i * 4, o = i * 6; ix[o] = a; ix[o + 1] = a + 1; ix[o + 2] = a + 2; ix[o + 3] = a + 2; ix[o + 4] = a + 1; ix[o + 5] = a + 3; }
    this.p = new THREE.BufferAttribute(new Float32Array(MAX * 12), 3); this.q = new THREE.BufferAttribute(new Float32Array(MAX * 12), 3);   // q: di traverso (−1..1), scurezza, ora in cui è nata
    for (const a of [this.p, this.q]) a.setUsage(THREE.DynamicDrawUsage); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setAttribute('position', this.p); g.setAttribute('q', this.q); g.setDrawRange(0, 0);
    this.u = { uT: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
      vertexShader: 'attribute vec3 q; varying vec3 vQ;\n#include <fog_pars_vertex>\nvoid main(){ vQ = q; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `uniform float uT; varying vec3 vQ;\n#include <fog_pars_fragment>\nvoid main(){ float e = abs(vQ.x), a = vQ.y * (1.0 - smoothstep(0.62, 1.0, e)) * (0.82 + 0.18 * cos(vQ.x * 12.0)) * (1.0 - smoothstep(0.35, 1.0, (uT - vQ.z) / ${DURA.toFixed(1)}));\nif (a < 0.01) discard; gl_FragColor = vec4(vec3(0.006), a);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
    m.uniforms.uT = this.u.uT; this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 1; this.m.name = 'sgommate'; this.m.visible = false; scene.add(this.m); this.g = g; this.fino = 0; this.nati = 0;
  }
  tratto(A, L, R, a0, a1) {   // dal bordo di prima (A.L, A.R) a quello nuovo
    const i = this.n, P = this.p.array, Q = this.q.array, o = i * 12, T = this.t; P.set(A.L, o); P.set(A.R, o + 3); P.set(L, o + 6); P.set(R, o + 9);
    Q[o] = -1; Q[o + 1] = a0; Q[o + 2] = T; Q[o + 3] = 1; Q[o + 4] = a0; Q[o + 5] = T; Q[o + 6] = -1; Q[o + 7] = a1; Q[o + 8] = T; Q[o + 9] = 1; Q[o + 10] = a1; Q[o + 11] = T;
    for (const at of [this.p, this.q]) { if (at.updateRanges.length > 24) at.clearUpdateRanges(), at.addUpdateRange(0, MAX * 12); else at.addUpdateRange(o, 12); at.needsUpdate = true; }
    this.n = (i + 1) % MAX; this.fino = Math.max(this.fino, i + 1); this.g.setDrawRange(0, this.fino * 6); this.nati = T;
  }
  // ruote: NOW.wheels del veicolo guidato ({ front, steer.position }); on: lo si sta guidando
  update(dt, car, ruote, on, yaw = car.yaw) {
    this.t += dt; this.u.uT.value = this.t; this.m.visible = this.fino > 0 && this.t - this.nati < DURA;
    if (!this.m.visible && this.fino) { this.fino = this.n = 0; this.g.setDrawRange(0, 0); }
    const S = car.S; let kF = 0, kR = 0;
    if (on && !car.air && !(car.inWater > 0) && !S.boat && !S.volo && !S.pedal) {
      if (car.drive.nuova) { kF = car.skF || 0; kR = car.skR || 0; } else if (Math.abs(car.u) > 4) { kF = clamp((car.slipF - 0.3) / 0.2, 0, 0.7); kR = Math.max(clamp((car.slipR - 0.26) / 0.2, 0, 1), car.hand ? 0.9 : 0); }
    }
    if (kF < 0.05 && kR < 0.05) { for (const A of this.F) A.on = false; return; }
    const c = Math.cos(yaw), s = Math.sin(yaw), vx = s * car.u + c * car.v, vz = c * car.u - s * car.v; let nr = 0, nf = 0;
    for (const w of ruote) {
      const i = w.front ? nf++ : 2 + nr++; if (i > 3 || (w.front && i > 1)) continue; const A = this.F[i], k = w.front ? kF : kR; if (k < 0.05) { A.on = false; continue; }
      const lx = w.steer.position.x, lz = w.steer.position.z, x = car.x + lx * c + lz * s, z = car.z - lx * s + lz * c;
      if ((A.soT -= dt) <= 0) { A.soT = 0.2; A.so = this.molle && this.molle(x, z) ? 1 : 0; }
      const wx = vx + car.r * (lz * c - lx * s), wz = vz - car.r * (lz * s + lx * c), y = car.y;   // velocità della ruota sul terreno
      // fumo o polvere
      A.f += dt * this.k * (A.so ? 12 : car.bo > 0.1 ? 34 : 24) * k * (w.front ? 0.5 : 1); if (A.f >= 1) { A.f -= 1; if (k > 0.3) { const g = car.bo > 0.1 && !w.front ? 1 : 0, q = lx > 0 || !lx && (A.f * 97) % 1 < 0.5 ? 1 : -1; this.fx.gomma(x, this.w.surfaceAt(x, z, y + 0.6) + 0.12, z, wx * 0.35 - s * 1.5 * g + q * c * 0.9 * g, wz * 0.35 - c * 1.5 * g + -q * s * 0.9 * g, k, A.so, g); } }
      if (A.so) { A.on = false; continue; }
      const dx = x - A.x, dz = z - A.z, d = Math.hypot(dx, dz); if (A.on && d < PASSO) continue;
      const v = Math.hypot(wx, wz), ux = d > 0.05 && A.on ? dx / d : v > 0.2 ? wx / v : s, uz = d > 0.05 && A.on ? dz / d : v > 0.2 ? wz / v : c, h = (S.W < 1 ? 0.06 : 0.1) * (1 + 0.6 * Math.abs(ux * c - uz * s));   // mezza larghezza: di traverso la gomma ne copre di più
      const X1 = x + uz * h, Z1 = z - ux * h, X2 = x - uz * h, Z2 = z + ux * h, L = this._l || (this._l = [0, 0, 0]), R = this._r || (this._r = [0, 0, 0]); L[0] = X1; L[1] = this.w.surfaceAt(X1, Z1, y + 0.6) + 0.025; L[2] = Z1; R[0] = X2; R[1] = this.w.surfaceAt(X2, Z2, y + 0.6) + 0.025; R[2] = Z2;
      const a = Math.min(0.85, 0.15 + 0.7 * k); if (A.on && d < 4) this.tratto(A, L, R, A.a, a); A.on = true; A.x = x; A.z = z; A.a = a; for (let j = 0; j < 3; j++) { A.L[j] = L[j]; A.R[j] = R[j]; }
    }
  }
}
