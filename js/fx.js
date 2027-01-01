// Effetti: fumo, fiamme, scintille, lampi d'esplosione. Particelle sempre rivolte alla camera (billboard), tutte in due sole
// mesh istanziate (fumo con trasparenza normale, fuoco e scintille additivi), più una luce puntiforme che si sposta sul
// fuoco o sull'esplosione più vicini (sempre presente nella scena, così aggiungerla non ricompila i materiali).
import * as THREE from 'three';
import { DN } from './daynight.js?v=gt102';

function puffTexture() {   // sbuffo morbido e un po' irregolare
  const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  // qualche grumo per non avere dischi perfetti
  g.globalCompositeOperation = 'destination-out';
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 26; k++) { const a = rnd() * 6.28, r = n * (0.28 + rnd() * 0.22), x = n / 2 + Math.cos(a) * r, y = n / 2 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, n * 0.16);
    q.addColorStop(0, 'rgba(0,0,0,0.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; return t;
}

const VS = `attribute vec3 iPos; attribute vec4 iCol; attribute vec2 iSR;
varying vec2 vUv; varying vec4 vCol;
#include <fog_pars_vertex>
void main(){
  vUv = uv; vCol = iCol;
  vec4 mvPosition = viewMatrix * vec4(iPos, 1.0);
  float c = cos(iSR.y), s = sin(iSR.y);
  vec2 q = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * iSR.x;
  mvPosition.xy += q;
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const FS = `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;
#include <fog_pars_fragment>
void main(){
  float a = texture2D(map, vUv).a * vCol.a; if (a < 0.004) discard;
  gl_FragColor = vec4(vCol.rgb, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
const FSADD = `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;
void main(){
  float a = texture2D(map, vUv).a * vCol.a; if (a < 0.004) discard;
  gl_FragColor = vec4(vCol.rgb * a, 1.0);
#include <colorspace_fragment>
}`;

class Pool {
  constructor(scene, N, additive, tex) {
    this.N = N; this.n = 0; this.P = [];
    const g = new THREE.InstancedBufferGeometry(); const b = new THREE.PlaneGeometry(1, 1);
    g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); this.col = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.sr = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
    for (const a of [this.pos, this.col, this.sr]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.pos); g.setAttribute('iCol', this.col); g.setAttribute('iSR', this.sr); g.instanceCount = 0;
    const m = additive
      ? new THREE.ShaderMaterial({ uniforms: { map: { value: tex } }, vertexShader: VS.replace('#include <fog_pars_vertex>', '').replace('#include <fog_vertex>', ''), fragmentShader: FSADD, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
      : new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]), vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, fog: true });
    if (!additive) m.uniforms.map.value = tex;
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 6 : 5; scene.add(this.mesh); this.g = g;
  }
  // p: {x,y,z, vx,vy,vz, s0,s1 (taglia iniziale e finale), life, r,g,b (iniziali), r1,g1,b1 (finali), a (opacità), rise, drag, rot, spin}
  add(p) { if (this.P.length >= this.N) this.P.shift(); p.t = 0; this.P.push(p); }
  update(dt, light) {
    const P = this.P; let w = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.t += dt; if (p.t >= p.life) continue;
      const k = p.t / p.life, d = Math.max(0, 1 - (p.drag || 0) * dt);
      p.vx *= d; p.vz *= d; p.vy = p.vy * d + (p.rise || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += (p.spin || 0) * dt;
      if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; p.vy = Math.abs(p.vy) * 0.3; p.vx *= 0.6; p.vz *= 0.6; }
      const a = p.a * (k < 0.12 ? k / 0.12 : 1) * (1 - k) ** (p.fade || 1.2), L = p.lit ? light : 1;
      this.pos.setXYZ(w, p.x, p.y, p.z); this.sr.setXY(w, p.s0 + (p.s1 - p.s0) * Math.sqrt(k), p.rot);
      this.col.setXYZW(w, (p.r + ((p.r1 ?? p.r) - p.r) * k) * L, (p.g + ((p.g1 ?? p.g) - p.g) * k) * L, (p.b + ((p.b1 ?? p.b) - p.b) * k) * L, a);
      P[w++] = p;
    }
    P.length = w; this.g.instanceCount = w;
    if (w) { this.pos.needsUpdate = true; this.col.needsUpdate = true; this.sr.needsUpdate = true; }
    this.mesh.visible = w > 0;
  }
}

const rnd = (a) => (Math.random() * 2 - 1) * a;
export class FX {
  constructor(scene) {
    const tex = puffTexture();
    this.smokeP = new Pool(scene, 700, false, tex); this.fireP = new Pool(scene, 500, true, tex);
    this.light = new THREE.PointLight('#ff8a33', 0, 30, 1.6); this.light.position.set(0, -100, 0); scene.add(this.light);
    this.lights = [];   // fonti di luce del momento: {x,y,z,i}
  }
  // un filo di fumo (colore grigio 0 bianco … 1 nero), da un motore danneggiato
  // fumo dal motore; dark da 0 (filo grigio chiaro) a 1 (nero denso): più scuro è, più è fitto, grande e lungo
  smoke(x, y, z, dark, k = 1, vx = 0, vz = 0) {
    const d = +dark, c = (0.8 - 0.68 * d) ** 2.2;   // tono a schermo da 0.8 (grigio chiaro) a 0.12 (nero), in luce lineare
    this.smokeP.add({ x: x + rnd(0.15), y, z: z + rnd(0.15), vx: vx * 0.3 + rnd(0.3), vy: 0.9 + Math.random() * 0.6 + 0.5 * d, vz: vz * 0.3 + rnd(0.3), s0: (0.3 + 0.15 * d) * k, s1: (1.3 + 1.6 * d) * k, life: 1.8 + Math.random() * 1.2 + 1.6 * d,
      r: c, g: c, b: c * 1.02, a: 0.42 + 0.3 * d, rise: 0.6, drag: 0.6, rot: Math.random() * 6.28, spin: rnd(0.6), lit: true });
  }
  // fiamme (k = grandezza): lingue additive e fumo nero sopra
  flame(x, y, z, k = 1, vx = 0, vz = 0) {
    this.fireP.add({ x: x + rnd(0.3 * k), y: y + Math.random() * 0.2, z: z + rnd(0.3 * k), vx: vx * 0.2 + rnd(0.4), vy: 1.6 + Math.random() * 1.6, vz: vz * 0.2 + rnd(0.4), s0: 0.55 * k, s1: 0.15 * k, life: 0.45 + Math.random() * 0.35,
      r: 1.0, g: 0.62, b: 0.22, r1: 0.9, g1: 0.18, b1: 0.03, a: 0.9, rise: 1.5, drag: 1.2, rot: Math.random() * 6.28, spin: rnd(2) });
    if (Math.random() < 0.5) this.smokeP.add({ x: x + rnd(0.3), y: y + 0.9 * k, z: z + rnd(0.3), vx: vx * 0.2 + rnd(0.3), vy: 1.4 + Math.random(), vz: vz * 0.2 + rnd(0.3), s0: 0.5 * k, s1: 2.6 * k, life: 2.6 + Math.random(),
      r: 0.02, g: 0.018, b: 0.018, r1: 0.06, g1: 0.058, b1: 0.056, a: 0.65, rise: 0.8, drag: 0.5, rot: Math.random() * 6.28, spin: rnd(0.5), lit: true });
  }
  sparks(x, y, z, n = 8, vx = 0, vz = 0) {
    for (let i = 0; i < n; i++) this.fireP.add({ x, y, z, vx: vx * 0.3 + rnd(4), vy: 1 + Math.random() * 4, vz: vz * 0.3 + rnd(4), s0: 0.09, s1: 0.03, life: 0.35 + Math.random() * 0.4,
      r: 1, g: 0.8, b: 0.4, r1: 1, g1: 0.35, b1: 0.05, a: 1, rise: -9, drag: 0.5, rot: 0, floor: y - 0.6 });
  }
  // esplosione: palla di fuoco, lampo, scintille, colonna di fumo
  explode(x, y, z, k = 1) {   // k oltre 1: il serbatoio di un velivolo (gt71), palla larga e lenta e fumo che resta: si vede da lontano
    const n = Math.min(k, 1.7), f = Math.sqrt(Math.max(1, k)), lun = k > 1.5 ? 1.7 : 1;
    this.fireP.add({ x, y: y + 0.8, z, vx: 0, vy: 0, vz: 0, s0: 2 * k, s1: 9 * k, life: 0.35 * lun, r: 1, g: 0.85, b: 0.55, r1: 1, g1: 0.4, b1: 0.1, a: 1, rot: 0 });
    for (let i = 0; i < 34 * n; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.2, v = (3 + Math.random() * 7) * f;
      this.fireP.add({ x: x + rnd(0.6), y: y + 0.6 + Math.random() * 0.6, z: z + rnd(0.6), vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + 1.5, vz: Math.sin(a) * Math.cos(e) * v, s0: (1.4 + Math.random() * 1.6) * k, s1: 0.4 * k,
        life: (0.55 + Math.random() * 0.6) * lun, r: 1, g: 0.75, b: 0.3, r1: 0.7, g1: 0.12, b1: 0.02, a: 0.95, rise: 2.5, drag: 3.2, rot: Math.random() * 6.28, spin: rnd(2) }); }
    for (let i = 0; i < 26 * n; i++) { const a = Math.random() * 6.28, v = (1 + Math.random() * 4) * f;
      this.smokeP.add({ x: x + rnd(1), y: y + 0.8 + Math.random() * 1.5, z: z + rnd(1), vx: Math.cos(a) * v, vy: (2 + Math.random() * 3.5) * f, vz: Math.sin(a) * v, s0: 1.5 * k, s1: (4 + Math.random() * 3) * k, life: (3 + Math.random() * 2.5) * lun,
        r: 0.12, g: 0.11, b: 0.1, r1: 0.3, g1: 0.29, b1: 0.28, a: 0.75, rise: 0.6, drag: 1.2, rot: Math.random() * 6.28, spin: rnd(0.4), lit: true, fade: 1.6 }); }
    this.sparks(x, y + 0.8, z, 30);
    this.lights.push({ x, y: y + 2, z, i: 60 * f, t: 0, life: 0.8 * lun });
  }
  // scia: una fiammella e uno sbuffo di fumo chiaro (razzo); small: solo la fiammella (lo straccio acceso di una molotov)
  trail(x, y, z, k = 1, small = false) {
    this.fireP.add({ x: x + rnd(0.03), y: y + rnd(0.03), z: z + rnd(0.03), vx: rnd(0.3), vy: small ? 0.8 : rnd(0.3), vz: rnd(0.3), s0: 0.34 * k, s1: 0.08 * k, life: small ? 0.25 : 0.12,
      r: 1, g: 0.8, b: 0.4, r1: 1, g1: 0.3, b1: 0.05, a: 0.95, rot: Math.random() * 6.28, spin: rnd(3) });
    if (!small) this.smokeP.add({ x, y, z, vx: rnd(0.25), vy: 0.15 + Math.random() * 0.3, vz: rnd(0.25), s0: 0.22, s1: 1.2 + Math.random() * 0.6, life: 1.6 + Math.random() * 1.2,
      r: 0.62, g: 0.61, b: 0.6, a: 0.45, rise: 0.15, drag: 0.8, rot: Math.random() * 6.28, spin: rnd(0.5), lit: true, fade: 1.4 });
  }
  // vampata dietro un lanciarazzi: fumo chiaro che si allarga all'indietro
  backblast(x, y, z, dx, dz) {
    for (let i = 0; i < 10; i++) { const v = 2 + Math.random() * 4; this.smokeP.add({ x, y, z, vx: -dx * v + rnd(0.8), vy: rnd(0.6) + 0.3, vz: -dz * v + rnd(0.8), s0: 0.3, s1: 1.6 + Math.random(), life: 1.2 + Math.random(),
      r: 0.7, g: 0.69, b: 0.67, a: 0.5, rise: 0.2, drag: 2.5, rot: Math.random() * 6.28, spin: rnd(0.6), lit: true, fade: 1.4 }); }
    this.fireP.add({ x, y, z, vx: -dx * 3, vy: 0, vz: -dz * 3, s0: 0.7, s1: 0.2, life: 0.12, r: 1, g: 0.8, b: 0.45, r1: 1, g1: 0.35, b1: 0.05, a: 0.9, rot: 0, drag: 6 });
  }
  // colpi: lampo di luce alla canna; sbuffo di polvere (muri, terreno), schizzo rosso scuro (persone)
  muzzle(x, y, z, i = 1) { this.lights.push({ x, y, z, i: 14 * i, t: 0, life: 0.07 }); }
  dust(x, y, z, nx = 0, nz = 0, n = 3) {
    for (let k = 0; k < n; k++) this.smokeP.add({ x, y, z, vx: nx * (0.6 + Math.random()) + rnd(0.5), vy: 0.3 + Math.random() * 0.6, vz: nz * (0.6 + Math.random()) + rnd(0.5), s0: 0.08, s1: 0.45 + Math.random() * 0.3, life: 0.5 + Math.random() * 0.5,
      r: 0.5, g: 0.47, b: 0.42, a: 0.55, drag: 2.5, rise: 0.2, rot: Math.random() * 6.28, spin: rnd(1), lit: true });
  }
  // vetro in pezzi: una manciata di schegge chiare che cadono e un velo di polvere. k quanto è grande il vetro (0..1)
  shards(x, y, z, dx = 0, dz = 0, k = 0.5) {
    const w = 0.12 + 0.3 * k;
    for (let i = 0; i < 8 + 16 * k; i++) { const c = 0.62 + Math.random() * 0.38; this.smokeP.add({ x: x + rnd(w), y: y + rnd(w * 0.7), z: z + rnd(w), vx: dx * (0.4 + Math.random() * 1.6) + rnd(1.1), vy: rnd(1) + 0.5, vz: dz * (0.4 + Math.random() * 1.6) + rnd(1.1),
      s0: 0.02 + Math.random() * 0.035, s1: 0.015, life: 0.5 + Math.random() * 0.4, r: 0.8 * c, g: 0.92 * c, b: 0.95 * c, a: 0.9, rise: -9, drag: 0.3, rot: Math.random() * 6.28, spin: rnd(12), lit: true, fade: 3 }); }
    this.smokeP.add({ x, y, z, vx: dx * 0.4, vy: 0.1, vz: dz * 0.4, s0: 0.15, s1: 0.6, life: 0.35, r: 0.8, g: 0.86, b: 0.88, a: 0.25, drag: 2, rot: Math.random() * 6.28, lit: true });
  }
  // spruzzo d'acqua (gt59): gocce bianche che salgono e ricadono, più un velo che resta un attimo. k forza (0..1,5)
  spray(x, y, z, vx = 0, vz = 0, k = 1) {
    for (let i = 0; i < 2 + 2 * k; i++) this.smokeP.add({ x: x + rnd(0.25), y, z: z + rnd(0.25), vx: vx * (0.5 + Math.random() * 0.7) + rnd(0.7), vy: (1 + Math.random() * 1.8) * (0.5 + k * 0.6), vz: vz * (0.5 + Math.random() * 0.7) + rnd(0.7), s0: 0.09, s1: 0.3 + 0.4 * k * Math.random(), life: 0.4 + Math.random() * 0.4,
      r: 0.86, g: 0.92, b: 0.94, a: 0.6, rise: -7, drag: 0.8, rot: Math.random() * 6.28, spin: rnd(2), lit: true, fade: 1.6 });
  }
  // gomma che striscia (gt63): fumo bianco che si gonfia e resta basso; so: polvere (terra, erba, sabbia). k quanto striscia, g 1 nella sgommata da fermi (denso, si accumula attorno all'auto)
  gomma(x, y, z, vx, vz, k, so, g = 0) {
    this.smokeP.add({ x: x + rnd(0.1), y, z: z + rnd(0.1), vx: vx + rnd(0.5), vy: 0.25 + Math.random() * 0.4, vz: vz + rnd(0.5), s0: 0.3, s1: (1.3 + 1.5 * k + 0.9 * g) * (0.8 + Math.random() * 0.4), life: (so ? 0.8 : 1.1) + (Math.random() * 0.9 + 0.8 * g) * k,
      r: so ? 0.42 : 0.72, g: so ? 0.36 : 0.72, b: so ? 0.27 : 0.74, a: (so ? 0.36 : 0.5 + 0.12 * g) * k, rise: 0.35, drag: 1.7, rot: Math.random() * 6.28, spin: rnd(0.9), lit: true, fade: 1.5 });
  }
  blood(x, y, z, dx = 0, dz = 0) {
    for (let k = 0; k < 3; k++) this.smokeP.add({ x, y, z, vx: dx * (0.8 + Math.random()) + rnd(0.4), vy: rnd(0.5), vz: dz * (0.8 + Math.random()) + rnd(0.4), s0: 0.06, s1: 0.22 + Math.random() * 0.12, life: 0.35 + Math.random() * 0.2,
      r: 0.16, g: 0.01, b: 0.01, a: 0.8, drag: 4, rise: -3, rot: Math.random() * 6.28, spin: 0, lit: true, fade: 2 });
  }
  // luce di un fuoco acceso in questo fotogramma (la più vicina alla camera vince)
  fireLight(x, y, z, i = 1) { this.lights.push({ x, y: y + 1.2, z, i: 6 * i, t: 0, life: 0 }); }
  update(dt, cam) {
    const light = Math.min(1, 0.07 + 0.93 * DN.level);
    this.smokeP.update(dt, light); this.fireP.update(dt, 1);
    // luce: la fonte più forte vista dalla camera; le esplosioni restano accese un attimo, i fuochi vanno rimessi ogni fotogramma
    let best = null, bv = 0;
    for (const L of this.lights) { const fall = L.life ? Math.max(0, 1 - L.t / L.life) : 1, d = Math.hypot(L.x - cam.x, L.z - cam.z), v = L.i * fall * fall / (1 + d * 0.05); if (v > bv) { bv = v; best = L; } L.v = L.i * fall * fall; }
    if (best) { this.light.position.set(best.x, best.y, best.z); this.light.intensity = best.v * (best.life ? 1 : 0.8 + Math.random() * 0.4) * (0.35 + 0.65 * DN.night + 0.25); }
    else this.light.intensity = 0;
    this.lights = this.lights.filter((L) => L.life && (L.t += dt) < L.life);
  }
}

// ---- fiamme dagli scarichi (gt58): il NOS (del colore scelto) e gli scoppiettii in rilascio. Due piani incrociati con una sfumatura
// disegnata una volta, un nucleo bianco dentro: attaccate al modello, seguono ogni movimento. Spente non si disegnano
export class Flames {
  constructor() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'), D = g.createImageData(128, 32);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 128; i++) {   // a sinistra la bocca dello scarico, a destra la punta
      const u = (i + 0.5) / 128, v = Math.abs((j + 0.5) / 16 - 1), w = 0.34 + 0.66 * Math.sqrt(u) * (1 - u) * 2.2, d = v / Math.max(0.02, w * (1 - u ** 3)), a = Math.max(0, 1 - d * d) * (1 - u) ** 0.9 * Math.min(1, u * 14), o = (j * 128 + i) * 4;
      D.data[o] = D.data[o + 1] = D.data[o + 2] = Math.round(255 * a); D.data[o + 3] = 255;
    }
    g.putImageData(D, 0, 0); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    const plane = (r) => new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateY(Math.PI / 2).rotateZ(r), A = plane(0), B = plane(Math.PI / 2), n = A.attributes.position.count, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4);   // lunga 1 verso -z, larga 1
    pos.set(A.attributes.position.array); pos.set(B.attributes.position.array, n * 3); uv.set(A.attributes.uv.array); uv.set(B.attributes.uv.array, n * 2);
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setIndex([...A.index.array, ...[...B.index.array].map((q) => q + n)]);
    const mat = () => new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    this.out = mat(); this.core = mat(); this.jet = []; this.host = null; this.pop = 0; this.on = false;
    this.getto(); this.getto();
  }
  getto() { const o = new THREE.Group(), a = new THREE.Mesh(this.geo, this.out), b = new THREE.Mesh(this.geo, this.core); a.renderOrder = b.renderOrder = 7; for (const m of [o, a, b]) { m.userData.fx = true; m.frustumCulled = false; } o.add(a, b); o.visible = false; this.jet.push({ o, a, b }); if (this.host) this.host.add(o); }
  burst(k = 1) { this.pop = Math.max(this.pop, 0.09 * k); }
  // k: spinta del NOS (0..1), hex: colore, at: bocche degli scarichi [[x, y, z]], G: il modello, big: quanto è grosso il veicolo
  update(dt, k, hex, at, G, big = 1) {
    const p = this.pop > 0; if (p) this.pop -= dt;
    if (k < 0.02 && !p) { if (this.on) { this.on = false; for (const j of this.jet) j.o.visible = false; } return; }
    while (this.jet.length < Math.min(4, at.length)) this.getto();   // (gt66) le auto da sogno hanno anche quattro bocche
    this.on = true; if (this.host !== G) { this.host = G; for (const j of this.jet) G.add(j.o); }
    if (k >= 0.02) { this.out.color.set(hex); this.core.color.set('#dfeaff'); } else { this.out.color.set('#ff7a1e'); this.core.color.set('#ffe2a0'); }
    this.jet.forEach((j, i) => {
      const q = at[i]; j.o.visible = !!q; if (!q) return; const f = 0.78 + Math.random() * 0.44, len = (k >= 0.02 ? (0.35 + 0.75 * k) * f : 0.42 * f) * big, w = (k >= 0.02 ? 0.24 + 0.08 * k : 0.22) * (0.9 + Math.random() * 0.2) * big;
      j.o.position.set(q[0], q[1], q[2]); j.a.scale.set(w, w, len); j.b.scale.set(w * 0.42, w * 0.42, len * 0.55);
    });
  }
}
