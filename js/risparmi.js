// Lavoro inutile tolto a three.js (gt74): regole generali, valgono per tutto quello che si disegna. L'immagine resta la stessa.
import * as THREE from 'three';

// Ombre: three.js usa un materiale solo per tutti, e ogni volta che si passa da una mesh semplice a una a istanze, o da istanze tinte a non
// tinte, sceglie da capo il programma. Qui le istanze hanno i loro due. Chi ne vuole uno proprio lo assegna come sempre (alberi)
function ombre() {
  // l'immagine serve solo a chi è ritagliato, che resta a three.js: qui non si guarda, così il programma di ognuno è uno solo
  const fai = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); for (const k of ['map', 'alphaMap']) Object.defineProperty(m, k, { get: () => null, set() {} }); return m; };
  const semplici = fai(), tinte = fai(), sole = fai(), intera = (m) => !(m && m.alphaTest > 0);
  // (gt80) anche le mesh semplici hanno il loro, così quello di tutti resta a chi ha le ossa
  Object.defineProperty(THREE.Mesh.prototype, 'customDepthMaterial', {
    configurable: true,
    get() { const m = this.material; return this._ombra || (this.isSkinnedMesh || this.isBatchedMesh || !(Array.isArray(m) ? m.every(intera) : intera(m)) ? undefined : sole); },
    set(m) { this._ombra = m; }
  });
  Object.defineProperty(THREE.InstancedMesh.prototype, 'customDepthMaterial', {
    configurable: true,
    get() { const m = this.material; return this._ombra || (Array.isArray(m) || m.alphaTest > 0 ? undefined : this.instanceColor ? tinte : semplici); },
    set(m) { this._ombra = m; }
  });
}

// Matrici: due nodi su tre sono dentro gruppi nascosti (armi, porte, pezzi di riserva). Di un gruppo nascosto si aggiorna solo la sua, che
// qualcuno legge; quelle dei figli quando torna in vista o quando le si chiede (updateWorldMatrix, updateMatrixWorld). Chi ha un
// aggiornamento suo (la posa del protagonista, i riquadri) lo fa sempre
function matrici() {
  const base = THREE.Object3D.prototype.updateMatrixWorld;
  const giu = (o, forza) => {
    if (o.matrixAutoUpdate) o.updateMatrix();
    if (o.matrixWorldNeedsUpdate || forza) {
      if (o.matrixWorldAutoUpdate) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); }
      o.matrixWorldNeedsUpdate = false; forza = true;
    }
    if (!o.visible) { o.matrixWorldNeedsUpdate = true; return; }   // tornando in vista rifà i figli
    const C = o.children; for (let i = 0, n = C.length; i < n; i++) { const c = C[i]; if (c.updateMatrixWorld === base) giu(c, forza); else c.updateMatrixWorld(forza); }
  };
  THREE.Scene.prototype.updateMatrixWorld = function (forza) { giu(this, forza); };
}

// Trasparenti a due facce (gt80): three.js li disegna due volte, prima il rovescio e poi il diritto, e ogni volta rimette mano al materiale e ne rifà
// tutti i conti. Chi ha già i due materiali pronti (m.facce = [rovescio, diritto]) si disegna con quelli: stesso ordine, stessa immagine
export function facce(renderer) {
  const base = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (camera, scena, geo, mat, ogg, gruppo) { base.call(this, camera, scena, geo, mat.facce && mat.side !== THREE.DoubleSide ? mat.facce[mat.side === THREE.BackSide ? 0 : 1] : mat, ogg, gruppo); };
}

// (gt90) Ordine: prima chi è pieno, poi chi è bucato (foglie, ringhiere, scritte ritagliate, il terreno lontano che si dissolve). La scheda dei telefoni e dei
// tablet salta da sola i punti coperti di chi è pieno; chi buca glielo impedisce, e disegnato per primo faceva colorare anche quello che gli sta dietro
const bucato = (m) => m._bucato ?? (m._bucato = m.alphaTest > 0 || m.userData.bucato || m.defines && (m.defines.SFUMA || m.defines.SFRANGIA) ? 1 : 0);
export function ordine(renderer) {
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || bucato(a.material) - bucato(b.material) || a.material.id - b.material.id || a.z - b.z || a.id - b.id);
}

export function risparmi() { ombre(); matrici(); }

// alla scheda grafica solo i primi n, quelli usati
export function manda(a, n) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
