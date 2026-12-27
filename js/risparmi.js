// Lavoro inutile tolto a three.js (gt74): regole generali, valgono per tutto quello che si disegna. L'immagine resta la stessa.
import * as THREE from 'three';

// Ombre: three.js usa un materiale solo per tutti, e ogni volta che si passa da una mesh semplice a una a istanze, o da istanze tinte a non
// tinte, sceglie da capo il programma. Qui le istanze hanno i loro due. Chi ne vuole uno proprio lo assegna come sempre (alberi)
function ombre() {
  // l'immagine serve solo a chi è ritagliato, che resta a three.js: qui non si guarda, così il programma di ognuno è uno solo
  const fai = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); for (const k of ['map', 'alphaMap']) Object.defineProperty(m, k, { get: () => null, set() {} }); return m; };
  const semplici = fai(), tinte = fai();
  Object.defineProperty(THREE.InstancedMesh.prototype, 'customDepthMaterial', {
    configurable: true,
    get() { const m = this.material; return this._ombra || (Array.isArray(m) || m.alphaTest > 0 ? undefined : this.instanceColor ? tinte : semplici); },
    set(m) { this._ombra = m; }
  });
}

export function risparmi() { ombre(); }
