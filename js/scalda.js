// Portare in anticipo alla scheda grafica quello che servirà fra poco (gt67): i pezzi in cui si divide un'auto quando la si urta, le ruote, i vetri. Un
// oggetto che non si disegna (materiale spento) basta perché three.js ne carichi i vettori: uno per fotogramma, invece di 145 buffer e 4 MB nel
// fotogramma del botto. Chi poi usa gli stessi vettori li trova già lì
import * as THREE from 'three';
import { viaGeo } from './damage.js?v=gt102';

export class Scalda {
  constructor(scene) {
    this.vuota = new THREE.BufferGeometry(); this.fila = []; this.m = new THREE.Mesh(this.vuota, new THREE.MeshBasicMaterial({ visible: false })); this.m.frustumCulled = false; this.m.visible = false; this.mia = false; scene.add(this.m);
  }
  // g: la geometria; vettori: contano solo i suoi vettori, che sono di tutti (si usa un involucro da buttare)
  metti(g, vettori = false) { this.fila.push([g, vettori]); }
  // una volta per fotogramma, prima di disegnare
  passo() {
    const m = this.m; if (!m.visible && !this.fila.length) return; if (this.mia) viaGeo(m.geometry); this.mia = false;
    const q = this.fila.shift(); if (!q) { m.geometry = this.vuota; m.visible = false; return; }
    let g = q[0]; if (q[1]) { g = new THREE.BufferGeometry(); for (const k in q[0].attributes) g.setAttribute(k, q[0].attributes[k]); this.mia = true; } m.geometry = g; m.visible = true;
  }
}
