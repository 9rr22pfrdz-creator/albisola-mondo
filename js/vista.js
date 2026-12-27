// Non si disegna quello che non si può vedere (gt74). Vale solo dentro disegna(), cioè per la camera del gioco: finestre di casa, specchi, mappa,
// foto e miniature restano come le fa three.js, che chiede lo stesso Frustum.intersectsObject per tutti.
//  - scatole: three.js guarda la sfera attorno all'oggetto; un riquadro è largo e basso, e la sua scatola esce di vista molto prima
//  - ombre: chi la fa cadere fuori vista non entra nella mappa delle ombre
import * as THREE from 'three';
const LARGO = 0.3, ALONE = 6, BASTA = 60000, POCHE = 64;   // agio attorno alle scatole, e attorno ai punti (gli aloni sono più larghi); vertici da misurare per fotogramma; fin quante istanze si guardano una per una
const B = new THREE.Box3(), B2 = new THREE.Box3(), M = new THREE.Matrix4(), S = new THREE.Sphere(), V = new THREE.Vector3(), Lu = new THREE.Vector3();
const intero = THREE.Frustum.prototype.intersectsObject;

export class Vista {
  constructor(renderer, scene, camera, world, sun) {
    Object.assign(this, { r: renderer, s: scene, c: camera, w: world, sun }); this.on = false; this.F = new THREE.Frustum(); this.FS = sun.shadow.getFrustum(); this.via = { vista: 0, ombre: 0, ms: 0 };
    this.qui = [1e9, 0]; this.suolo = 0;
    const io = this; THREE.Frustum.prototype.intersectsObject = function (o) { return intero.call(this, o) && (!io.on || (this === io.FS ? io.ombra(o) : io.vede(o))); };
  }
  // al posto di renderer.render(scene, camera); si: false per disegnare tutto (foto)
  disegna(si = true) {
    const o = this.sun.shadow; if (!si) return this.r.render(this.s, this.c);
    // in quota la mappa delle ombre resta com'è (js/quota.js): l'ultima si fa intera, che poi la camera gira
    this.ombre = this.sun.castShadow && o.autoUpdate; if (!this.ombre && this.primaO) o.needsUpdate = true; this.primaO = this.ombre;
    this.on = true; try { this.prepara(); this.r.render(this.s, this.c); } finally { this.on = false; if (this.traffico) this.traffico.semafori(null); this.w.fac.tutti(); }
  }
  prepara() {
    const c = this.c, v = this.via, t0 = performance.now(); v.vista = v.ombre = 0; this.resta = BASTA; c.updateMatrixWorld(); this.F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    if (this.ombre) { const q = this.sun.target.position, S0 = this.sun.position; Lu.copy(q).sub(S0).normalize(); if (Math.hypot(q.x - this.qui[0], q.z - this.qui[1]) > 30) this.basso(q); }
    if (this.traffico) this.traffico.semafori(this, this.ombre ? this.sun.target.position : null); v.ms = performance.now() - t0;
  }
  // il terreno più basso dove possono cadere le ombre: la loro mappa arriva a 200 m dal centro lungo la luce (js/main.js)
  basso(q) { this.qui = [q.x, q.z]; let m = Math.min(q.y, this.c.position.y) - 8; for (let x = -230; x <= 230; x += 23) for (let z = -230; z <= 230; z += 23) { const y = this.w.groundAt(q.x + x, q.z + z); if (y < m) m = y; } this.suolo = m - 6; }

  // ---- le scatole, nel mondo: si ricordano sull'oggetto (_vis) e si rifanno se cambia. null: non si sa, o si muove da sé (persone, pezzi d'auto): decide la
  // sfera di three.js
  scatola(o) {
    let q = o._vis; if (q === null) return null; const g = o.geometry, im = o.instanceMatrix;
    if (q === undefined) {   // le cose dei riquadri, il mondo lontano, e le istanze riscritte a ogni passo (traffico, bici)
      let p = o; while (p.parent && p.parent !== this.s) p = p.parent; if (!p.parent) return null;
      q = o._vis = !o.isSkinnedMesh && !o.isBatchedMesh && (p.name.startsWith('tile') || p === o && !o.matrixAutoUpdate && (im || o.name.includes('lontan'))) ? { b: null } : null; if (!q) return null;
    }
    const v = im ? im.version : g.attributes.position.version; if (q.b && q.v === v && q.n === o.count && q.g === g && q.s === g.boundingSphere) return q.b;
    if (this.resta < 0) return null; this.resta -= 500 + (im ? o.count * 4 : g.attributes.position.count); this.misura(o, q, g, im); q.v = v; q.n = o.count; q.g = g; q.s = g.boundingSphere; return q.b;
  }
  misura(o, q, g, im) {
    if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, L = o.isPoints ? ALONE : LARGO; B.makeEmpty();
    if (im) {
      const I = q.i = o.count > POCHE ? null : q.i || []; if (I) I.length = 0;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); S.copy(s).applyMatrix4(M).applyMatrix4(o.matrixWorld); if (S.radius > 0) { if (I) I.push(S.center.x, S.center.y, S.center.z, S.radius + L); B.union(S.getBoundingBox(B2)); } }
    } else {   // vale la scatola dei vertici solo se la sfera dichiarata è proprio la loro: chi li sposta nello shader ne dà una più grande
      if (!g.boundingBox) g.computeBoundingBox(); B.copy(g.boundingBox); const h = B.getSize(V).length() / 2; if (!(B.getCenter(V).distanceTo(s.center) < 0.1 && s.radius < h + 0.1)) s.getBoundingBox(B); B.applyMatrix4(o.matrixWorld);
    }
    const a = B.min, z = B.max; q.b = Float32Array.of(a.x - L, a.y - L, a.z - L, z.x + L, z.y + L, z.z + L);
  }
  static fuori(p, b, dx = 0, dy = 0, dz = 0) { const n = p.normal; return n.x * ((n.x > 0 ? b[3] : b[0]) + dx) + n.y * ((n.y > 0 ? b[4] : b[1]) + dy) + n.z * ((n.z > 0 ? b[5] : b[2]) + dz) + p.constant < 0; }
  // una scatola qualunque: sta nella vista? può farci ombra?
  inVista(b) { const P = this.F.planes; for (let i = 0; i < 6; i++) if (Vista.fuori(P[i], b)) return false; return true; }
  // la scatola e la stessa scatola scesa lungo la luce fino al terreno più basso: se stanno tutte e due fuori da un lato della vista, anche l'ombra
  faOmbra(b) {
    const P = this.F.planes, t = Math.min(400, Math.max(0, b[4] - this.suolo) / Math.max(1e-3, -Lu.y)), x = Lu.x * t, y = Lu.y * t, z = Lu.z * t;
    for (let i = 0; i < 6; i++) if (Vista.fuori(P[i], b) && Vista.fuori(P[i], b, x, y, z)) return false; return true;
  }
  // chi ha pezzi suoi da scegliere (balconi, js/facciate.js) lo fa da sé
  vede(o) {
    if (o.scegli) return o.scegli(this, false); const b = this.scatola(o); if (!b) return true; if (!this.inVista(b)) { this.via.vista++; return false; } const P = this.F.planes;
    const I = o._vis.i; if (!I) return true;   // poche cose sparse in un riquadro (auto in sosta, panchine, traffico): basta che se ne veda una
    for (let k = 0; k < I.length; k += 4) { const x = I[k], y = I[k + 1], z = I[k + 2], r = I[k + 3]; let i = 0; while (i < 6 && P[i].normal.x * x + P[i].normal.y * y + P[i].normal.z * z + P[i].constant > -r) i++; if (i === 6) return true; }
    this.via.vista++; return false;
  }
  ombra(o) {
    if (!this.ombre) return true; if (o.scegli) return o.scegli(this, true); const b = this.scatola(o); if (!b) return true; if (!this.faOmbra(b)) { this.via.ombre++; return false; } const P = this.F.planes;
    const I = o._vis.i; if (!I) return true;
    for (let k = 0; k < I.length; k += 4) { const r = I[k + 3], t = Math.min(400, Math.max(0, I[k + 1] + r - this.suolo) / Math.max(1e-3, -Lu.y)); let i = 0; for (; i < 6; i++) { const n = P[i].normal, d = n.x * I[k] + n.y * I[k + 1] + n.z * I[k + 2] + P[i].constant; if (d <= -r && d + t * (n.x * Lu.x + n.y * Lu.y + n.z * Lu.z) <= -r) break; } if (i === 6) return true; }
    this.via.ombre++; return false;
  }
}
