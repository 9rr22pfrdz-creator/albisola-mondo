// Dettagli uniti (gt67). La Maestrale ha un'ottantina di pezzetti (fari, fregi, targhe, linee delle portiere), ognuno una mesh: disegnati
// uno per uno, e un'altra volta per l'ombra, erano quasi metà di tutto quello che si disegnava in un fotogramma. Qui quelli che stanno
// sullo stesso pezzo di carrozzeria e hanno lo stesso materiale diventano una mesh sola. I pezzetti veri restano al loro posto, nascosti:
// i danni (js/damage.js) e le elaborazioni (js/tunelook.js) continuano a lavorare su di loro senza saperne niente. A ogni fotogramma si
// guarda chi è cambiato (ammaccato, rotto, staccato, dipinto): esce dal gruppo e si disegna da sé, e quando tutto è fermo si riuniscono.
import * as THREE from 'three';
import { metti } from './lavori.js?v=gt101';

const _n = new THREE.Matrix3(), _v = new THREE.Vector3();
// più geometrie in una, ognuna con la sua matrice: solo posizioni e normali. Dà anche dove comincia e quanti indici ha ogni pezzo
export function fondi(L) {
  let nv = 0, ni = 0; for (const [g] of L) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), dove = []; let v = 0, i = 0;
  for (const [g, m] of L) {
    const p = g.attributes.position, n = g.attributes.normal, c = p.count, k0 = i; if (m) _n.getNormalMatrix(m);
    for (let q = 0; q < c; q++) {
      _v.fromBufferAttribute(p, q); if (m) _v.applyMatrix4(m); P[(v + q) * 3] = _v.x; P[(v + q) * 3 + 1] = _v.y; P[(v + q) * 3 + 2] = _v.z;
      _v.fromBufferAttribute(n, q); if (m) _v.applyMatrix3(_n).normalize(); N[(v + q) * 3] = _v.x; N[(v + q) * 3 + 1] = _v.y; N[(v + q) * 3 + 2] = _v.z;
    }
    if (g.index) for (let q = 0, A = g.index.array; q < A.length; q++) I[i++] = A[q] + v; else for (let q = 0; q < c; q++) I[i++] = v + q;
    dove.push([k0, i - k0]); v += c;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return { g, dove };
}

// Stessa forma in più mesh a istanze (auto in sosta, alberi, arredo): three.js ricorda i collegamenti dei dati per geometria, e con mesh che
// si danno il cambio sulla stessa li rifaceva tutti a ogni disegno, un migliaio di chiamate a fotogramma. Ognuna prende un guscio suo, con
// dentro gli stessi dati (una copia sola in memoria e nella scheda grafica). Un guscio si butta solo con viaGemella: dispose porterebbe via i dati a tutti
export function gemella(g) { const e = new THREE.BufferGeometry(); e.name = g.name; e.attributes = g.attributes; e.index = g.index; e.groups = g.groups; e.boundingSphere = g.boundingSphere; e.boundingBox = g.boundingBox; e.drawRange = { ...g.drawRange }; e.userData.gemella = true; return e; }
export function viaGemella(g) { if (!g.userData.gemella) return; g.attributes = {}; g.index = null; g.dispose(); }

// (gt90) l'ombra di un'auto viene dal suo modello semplice, che ha la stessa sagoma: col modello intero un parcheggio pieno erano quattrocentomila triangoli
// in più solo per le ombre. Stesse matrici della mesh m; nel disegno vero non c'è (nessun triangolo, e js/vista.js la salta)
export function ombraDi(m, geo) {
  const o = new THREE.InstancedMesh(gemella(geo), m.material, 1); let quanti = geo.drawRange.count; o.instanceMatrix = m.instanceMatrix; o.count = 0; o.boundingSphere = m.boundingSphere; o.matrixAutoUpdate = false; o.castShadow = o.soloOmbra = true; m.castShadow = false;
  o.geometry.setDrawRange(0, 0); o.onBeforeShadow = () => o.geometry.setDrawRange(0, quanti); o.onAfterShadow = () => o.geometry.setDrawRange(0, 0);
  o.forma = (q) => { const v = o.geometry; quanti = q.drawRange.count; o.geometry = gemella(q); o.geometry.setDrawRange(0, 0); viaGemella(v); }; return o;
}

const VIVE = new Set();   // chi ha dettagli uniti (riferimenti deboli: un'auto buttata via se ne va da sola)
const FERMA = 40;         // fotogrammi senza cambiamenti prima di riunire
export class Uniti {
  constructor(G, wheels, escluse = []) { this.G = G; this.no = new Set(escluse); for (const w of wheels) w.steer.traverse((o) => this.no.add(o)); this.L = []; this.fermo = 0; G.uniti = this; VIVE.add(new WeakRef(this)); this.unisci(); }
  // va bene: un pezzetto semplice, in vista, con un materiale suo soltanto di forma e luce
  buono(m) {
    if (!m.isMesh || m.isInstancedMesh || !m.visible || this.no.has(m) || m.userData.fx || Array.isArray(m.material) || m.renderOrder || m.children.length || m.material.transparent || m.material.map) return false;
    const A = m.geometry.attributes; if (A.position.count > 600 || !A.normal) return false; for (const k in A) if (k !== 'position' && k !== 'normal' && k !== 'uv') return false; return true;
  }
  unisci() {
    this.sciogli(); const M = new Map(); this.G.traverse((m) => { if (!this.buono(m)) return; const k = m.parent.id + '|' + m.material.id + '|' + m.castShadow; let q = M.get(k); if (!q) M.set(k, q = []); q.push(m); });
    for (const L of M.values()) {
      if (L.length < 2) continue; const { g, dove } = fondi(L.map((m) => { m.updateMatrix(); return [m.geometry, m.matrix]; }));
      const o = new THREE.Mesh(g, L[0].material); o.castShadow = L[0].castShadow; o.receiveShadow = L[0].receiveShadow; o.userData.fx = true; o.name = 'dettagli'; L[0].parent.add(o);
      this.L.push({ o, par: L[0].parent, p: L.map((m, i) => { m.visible = false; m.userData.unito = true; return { m, g: m.geometry, v: m.geometry.attributes.position.version, i: dove[i][0], n: dove[i][1] }; }) });
    }
  }
  sciogli() { for (const q of this.L) { for (const e of q.p) if (e.m) { e.m.visible = true; e.m.userData.unito = false; } if (q.o.parent) q.o.parent.remove(q.o); q.o.geometry.dispose(); } this.L.length = 0; }
  passo() {
    let mossi = 0;
    for (const q of this.L) { const o = q.o; for (const e of q.p) {
      const m = e.m; if (!m || (m.parent === q.par && m.material === o.material && m.geometry === e.g && e.g.attributes.position.version === e.v && !m.visible && m.castShadow === o.castShadow)) continue;
      m.visible = true; m.userData.unito = false; e.m = null; mossi++; const I = o.geometry.index; I.array.fill(0, e.i, e.i + e.n); I.addUpdateRange(e.i, e.n); I.needsUpdate = true;
    } }
    if (mossi) { this.fermo = 1; for (let i = 0; i < this.L.length; i++) if (this.L[i].p.every((e) => !e.m)) { const [q] = this.L.splice(i--, 1); if (q.o.parent) q.o.parent.remove(q.o); q.o.geometry.dispose(); } }
    else if (this.fermo && ++this.fermo > FERMA) { this.fermo = 0; metti(() => this.unisci(), 2, 'uniti' + this.G.id); }
  }
}
// una volta per fotogramma, prima di disegnare
export function passoUniti() { for (const r of VIVE) { const u = r.deref(); if (!u) VIVE.delete(r); else if (u.G.parent) u.passo(); } }
