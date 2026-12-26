// Segni luminosi (gt71): colonna di luce, anello, sfera, bersaglio a terra. Li usano gare e sfide.
// Si creano solo all'avvio, nascosti: così i loro materiali li prova js/provini.js e in partita non nasce nessun programma grafico.
// Nessuna luce, nessuna ombra, niente profondità scritta. Nascosti non costano niente.
import * as THREE from 'three';

export const SEGNI = new Set();   // tutti i segni che ci sono: la modalità foto li toglie dall'inquadratura
// colonna di luce che sale dal suolo con un anello a terra (segni di partenza e checkpoint)
export function beam(col, r = 2.2, h = 26, op = 0.32) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true), m); c.position.y = h / 2; g.add(c);
  const rm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: Math.min(1, op * 2.4), depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.82, r * 1.12, 32), rm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);
  g.userData = { m, rm, c, ring }; g.renderOrder = 2; SEGNI.add(g); return g;
}

// un segno: un gruppo in scena coi suoi materiali. forza(k) da 0 a 1 moltiplica l'opacità di ognuno
class Segno {
  constructor(scene, col) { this.g = new THREE.Group(); this.g.visible = false; this.g.renderOrder = 2; this.g.rotation.order = 'YXZ'; this.L = []; this.x = this.y = this.z = 0; this.col = col; scene.add(this.g); SEGNI.add(this.g); }
  mat(op, col = this.col, fisso) { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }); this.L.push([m, op, fisso]); return m; }
  get visibile() { return this.g.visible; }
  // yaw: verso dove si guarda passandoci (come car.yaw); su: quanto l'asse punta in alto
  metti(x, y, z, yaw = 0, su = 0) { this.x = x; this.y = y; this.z = z; this.g.position.set(x, y, z); this.g.rotation.set(-su, yaw, 0); this.g.visible = true; return this; }
  via() { this.g.visible = false; return this; }
  tinta(col) { for (const [m, , fisso] of this.L) if (!fisso) m.color.set(col); return this; }
  forza(k) { for (const [m, op] of this.L) m.opacity = op * k; return this; }
}

// bersaglio a terra: cerchi larghi che seguono il terreno. Dove il suolo scappa via (il ciglio di un tetto) restano alla quota del centro
const N = 56;
class Bersaglio extends Segno {
  constructor(scene, world, { r = [3, 8, 18, 35], col = '#ff4b32', altro = '#ffffff', h = 90 } = {}) {
    super(scene, col); this.w = world; this.f = [];
    r.forEach((R, i) => {
      const s = Math.max(0.5, R * 0.075), a = i ? R - s : 0, p = new Float32Array((N + 1) * 6), ix = []; for (let k = 0; k < N; k++) { const q = k * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setIndex(ix); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R + 8);
      const m = new THREE.Mesh(G, this.mat(i ? 0.85 : 0.95, i % 2 ? altro : col, i % 2)); this.g.add(m); this.f.push([G, a, R]);
    });
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r[0] * 0.5, r[0] * 0.5, h, 20, 1, true), this.mat(0.2)); c.position.y = h / 2; this.g.add(c); this.r = r; this.luce = this.L[this.L.length - 1];
  }
  // (gt71 aria) la colonna sola, da 0 a 1: chi ci arriva dentro deve vedere il centro
  colonna(k) { this.luce[0].opacity = this.luce[1] * k; }
  metti(x, y, z) { super.metti(x, y, z); this.stendi(); return this; }
  // si ristende quando il terreno sotto è arrivato (di lontano i riquadri non ci sono ancora): poche volte, non a ogni fotogramma
  stendi() {
    const { x, y, z, w } = this; for (const [G, a, R] of this.f) {
      const A = G.attributes.position, p = A.array; for (let k = 0; k <= N; k++) { const t = k / N * Math.PI * 2, s = Math.sin(t), c = Math.cos(t); for (let j = 0; j < 2; j++) { const q = j ? R : a, i = (k * 2 + j) * 3, X = s * q, Z = c * q; let h = y; if (w.tileAt(x + X, z + Z)) { const g = Math.max(0, w.surfaceAt(x + X, z + Z, y + 4)); if (Math.abs(g - y) < 5) h = g; } p[i] = X; p[i + 1] = h - y + 0.14; p[i + 2] = Z; } }
      A.needsUpdate = true;
    }
  }
}

export class Segni {
  constructor(scene, world) { this.scene = scene; this.world = world; }
  // anello da attraversare: un tubo sottile e un velo appena visibile. alone (gt71 aria): fin dove arriva il chiarore attorno al tubo, in raggi (0 niente)
  anello({ col = '#ffd23a', r = 13, spesso = 0.045, velo = 0.07, alone = 0 } = {}) {
    const S = new Segno(this.scene, col); S.r = r; S.tubo = new THREE.Mesh(new THREE.TorusGeometry(r, r * spesso, 8, 56), S.mat(0.9)); S.velo = new THREE.Mesh(new THREE.CircleGeometry(r * (1 - spesso), 40), S.mat(velo)); S.g.add(S.velo, S.tubo);
    if (alone) { S.g.add(new THREE.Mesh(new THREE.RingGeometry(r * (1 - alone), r * (1 + alone), 56), S.mat(0.3)), new THREE.Mesh(new THREE.TorusGeometry(r, r * spesso * 0.4, 6, 56), S.mat(0.95, '#fff6d8', true))); } return S;
  }
  // sfera luminosa da prendere in volo: un nocciolo e un alone
  sfera({ col = '#59d2ff', r = 9 } = {}) {
    const S = new Segno(this.scene, col); S.r = r; S.nocciolo = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.42, 2), S.mat(0.8)); S.alone = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), S.mat(0.16)); S.g.add(S.alone, S.nocciolo); return S;
  }
  bersaglio(o) { return new Bersaglio(this.scene, this.world, o); }
  colonna({ col = '#ffd23a', r = 2.2, h = 26, op = 0.32 } = {}) { const S = new Segno(this.scene, col), b = beam(col, r, h, op); S.L.push([b.userData.m, b.userData.m.opacity], [b.userData.rm, b.userData.rm.opacity]); S.g.add(b); return S; }
}
