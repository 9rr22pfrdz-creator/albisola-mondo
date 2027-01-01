// Fari accesi visti da davanti (gt98). La lente si accende nel materiale dell'auto (js/models.js); qui c'è l'abbaglio, quello che fa sembrare acceso un faro vero:
//  - posizione: niente alone, solo il filo di luce della lente
//  - anabbagliante: un nucleo bianco e un alone piccolo; sta basso, quindi chi guarda dall'alto o di lato ne prende poco
//  - abbagliante: quasi uguale di lato, ma chi ci sta davanti ne prende dieci volte tanto
// Un quadrato per faro, girato verso chi guarda, tutti in un disegno solo; quelli girati dall'altra parte non costano nemmeno un punto. Da lontano restano larghi
// qualche pixel: una fila d'auto di notte si legge dai fari. I muri li coprono
import * as THREE from 'three';
import { ARIA, ARIA_VELO } from './aria.js?v=gt100';
const TANTI = 160, _v = new THREE.Vector3(), FORME = new WeakMap();

// dove sono i fari di un modello già in scena (una geometria o un gruppo): [x (0 = uno solo in mezzo), y, z]. Le lenti dei proiettori (2.1-2.4) contano più delle
// parabole; il fondo scuro niente. Se non ce ne sono (modello non ancora arrivato) si riguarda ogni tanto
let giro = 0;
export function fariDi(chi) {
  const v = FORME.get(chi); if (v && (v.r || giro < v.g)) return v.r; let sx = 0, sy = 0, sz = 0, w = 0, zm = -1e9, lx = 0;
  const guarda = (geo, M, tutta) => {
    const p = geo.attributes.position, m = geo.attributes.pm, c = geo.attributes.color; if (!p || (!tutta && (!m || !c))) return;
    for (let i = 0; i < p.count; i++) {
      const k = tutta ? 2 : m.getX(i); if (k < 1.95 || k > 2.55) continue; _v.fromBufferAttribute(p, i); if (M) _v.applyMatrix4(M); if (!(_v.z > 0.2)) continue; const x = Math.abs(_v.x), l = tutta ? 1 : Math.max(c.getX(i), c.getY(i), c.getZ(i));
      const q = k > 2.05 && k < 2.395 ? 4 * (l > 0.05) : k >= 2.395 ? 1 / (0.02 + Math.abs(x - (k - 2.4) * 10)) * 0.05 : l > 0.6 ? 1 : 0.03; sx += x * q; sy += _v.y * q; sz += _v.z * q; w += q; if (_v.z > zm) zm = _v.z; if (x > lx) lx = x;
    }
  };
  if (chi.isBufferGeometry) guarda(chi, null); else { chi.updateMatrixWorld(true); const I = chi.matrixWorld.clone().invert(); chi.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; const f = o.material.userData && o.material.userData.faro; if (f || o.geometry.attributes.pm) guarda(o.geometry, I.clone().multiply(o.matrixWorld), f); }); }
  const r = w > 0 ? [lx < 0.2 ? 0 : sx / w, sy / w, Math.max(sz / w, zm - 0.25) + 0.03] : null; FORME.set(chi, { r, g: giro + 40 }); return r;
}

export class Fanali {
  constructor(scene) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; this.n = 0;
    for (const k of ['faro', 'verso']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(TANTI * 4), 4).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'fanali', uniforms: { uAria: { value: ARIA } }, transparent: true, depthWrite: false, toneMapped: false, fog: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `uniform vec4 uAria[ 6 ];${ARIA_VELO}attribute vec4 faro, verso; varying vec2 vU; varying vec2 vF;   // faro: centro, quanto è acceso; verso: dove guarda, abbagliante 0…1
        void main() { vec3 w = cameraPosition - faro.xyz; float d = max(length(w), 0.01), c = max(dot(w / d, verso.xyz), 0.0), su = w.y / d;
          float bassa = 0.55 * smoothstep(0.02, 0.6, c) + 0.55 * pow(c, 10.0) * (1.0 - 0.5 * smoothstep(0.05, 0.25, su)), alta = 0.9 * smoothstep(0.02, 0.6, c) + 1.7 * pow(c, 8.0) + 1.8 * pow(c, 50.0);
          float A = mix(bassa, alta, verso.w) * faro.w * sqrt(ariaPassa(-w, d)) * (1.0 + 0.7 * smoothstep(18.0, 60.0, d)); vU = position.xy; float r = max(0.45 + 0.38 * A, d * (0.014 + 0.018 * A));   // larghezza dell'alone: almeno qualche pixel
          vF = vec2(A, 0.095 / r * max(1.0, d * 0.035)); vec4 mv = viewMatrix * vec4(faro.xyz, 1.0); mv.xy += position.xy * r; mv.xyz *= 1.0 - min(0.3, 0.5 / d);
          gl_Position = A > 0.02 && d < 420.0 && d > 0.8 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `varying vec2 vU; varying vec2 vF;   // forza, raggio del nucleo
        void main() { float q = length(vU), b = max(0.0, 1.0 - q), n = smoothstep(vF.y * 1.5, vF.y * 0.4, q), a = b * b * (0.20 + 0.8 / (1.0 + 28.0 * q * q));
          vec3 l = vec3(1.0, 0.98, 0.93) * (n * min(1.0, 0.35 + vF.x)) + vec3(1.0, 0.93, 0.80) * (a * min(1.1, 0.9 * vF.x));
          gl_FragColor = vec4(min(l, 1.0), 1.0); }` }));
    this.m.name = 'fanali'; this.m.frustumCulled = this.m.matrixAutoUpdate = false; this.m.renderOrder = 4; this.m.visible = false; scene.add(this.m);
  }
  apri() { this.n = 0; giro++; }
  // un veicolo: la sua geometria o il suo gruppo, posizione, giro, quanto sono accesi (sotto metà: posizione, niente alone), abbagliante, fari rotti [sinistro, destro]
  metti(geo, p, q, I, abb, rotti) {
    if (I <= 0.5) return; I = Math.min(1, I * 2 - 1); const f = fariDi(geo); if (!f) return; const F = this.g.attributes.faro.array, D = this.g.attributes.verso.array;
    for (let l = 0; l < (f[0] ? 2 : 1); l++) {
      if (this.n >= TANTI || (rotti && rotti[l])) continue; const o = this.n++ * 4; _v.set(l ? -f[0] : f[0], f[1], f[2]).applyQuaternion(q); F[o] = p.x + _v.x; F[o + 1] = p.y + _v.y; F[o + 2] = p.z + _v.z; F[o + 3] = I * (f[0] ? 1 : 0.85);
      _v.set(0, 0, 1).applyQuaternion(q); D[o] = _v.x; D[o + 1] = _v.y; D[o + 2] = _v.z; D[o + 3] = abb;
    }
  }
  chiudi() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const k of ['faro', 'verso']) { const a = this.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
}
