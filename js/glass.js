// Vetri dei veicoli vicini (gt56). Le auto in sosta e quelle del traffico sono istanze (js/world.js, js/traffic.js): i loro vetri
// trasparenti stanno tutti in una mesh sola (BatchedMesh), qualunque sia il modello: una chiamata per tutta la strada, ordinata da
// dietro in avanti. I modelli interi vicini in sosta non disegnano il vetro (js/vehicles.js, vehHi), le istanze del traffico lo ritirano
// quando sono segnate vicine (attributo iLamp, + 4). Fra 22 e 36 m il vetro diventa opaco da sé (js/models.js, GLASS): oltre, il traffico
// torna al vetro opaco della sua geometria senza che si noti. I veicoli col modello proprio (guidati, ammaccati, lasciati) hanno i vetri
// nel loro modello, perché si incrinano e si rompono (js/damage.js).
import * as THREE from 'three';
import { VEHICLES, vehHi, vicinaPronta } from './vehicles.js?v=gt101';
import { GLASS_B } from './models.js?v=gt101';

const IN = 40, OUT = 44;   // traffico: da qui in qua vetri trasparenti (il vetro è già opaco dai 36 m)
const MAX = 420, VERTS = 60000;
export class Glass {
  constructor(scene) {
    const m = this.mesh = new THREE.BatchedMesh(MAX, VERTS, 0, GLASS_B); m.frustumCulled = false; m.renderOrder = 4; m.castShadow = false; m.receiveShadow = true; m.name = 'vetri';
    scene.add(m); this.geo = new Map(); this.free = []; this.n = 0; this.on = new Map(); this.t = 0; this._m = new THREE.Matrix4(); m.visible = false;
  }
  // la parte vetrata di un modello, copiata una volta sola nella mesh comune (o -1: niente vetri o posto finito)
  geoId(i) {
    let id = this.geo.get(i); if (id !== undefined) return id; id = -1;
    const v = VEHICLES[i]; if (!vicinaPronta(i)) return -1;   // (gt67) finché c'è la lontana il vetro è opaco, nella sua geometria
    const src = v.hero || v.two || v.boat || v.plane ? null : vehHi(i)[0].geo, s = src ? src.userData.gStart : undefined;
    const I = src && src.index;   // (gt64) forme disegnate: indicizzate, i vetri sono gli ultimi indici; la mesh comune non ha indici e si aprono
    if (s !== undefined && (I ? I.count : src.attributes.position.count) > s) {
      const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['pm', 1]]) {
        const A = src.attributes[k].array; let a; if (!I) a = A.slice(s * n); else { a = new Float32Array((I.count - s) * n); for (let q = s, o = 0; q < I.count; q++) for (let c = 0; c < n; c++) a[o++] = A[I.array[q] * n + c]; }
        g.setAttribute(k, new THREE.BufferAttribute(a, n));
      }
      try { id = this.mesh.addGeometry(g); } catch (e) { console.warn('vetri: mesh piena', v.k); }
      g.dispose();
    }
    this.geo.set(i, id); return id;
  }
  // le forme di questi veicoli sono cambiate (js/auto.js): via i vetri vecchi, quelli in vista si riprendono al prossimo fotogramma
  rifai(veh) { for (const i of veh) { const id = this.geo.get(i); if (id >= 0) { for (const [k, e] of this.on) { for (const q of e.ids) this.drop(q); this.on.delete(k); } } this.geo.delete(i); } }
  take(gid) {
    let id = this.free.pop(); if (id === undefined) { if (this.n >= MAX) return -1; id = this.mesh.addInstance(gid); this.n++; } else { this.mesh.setGeometryIdAt(id, gid); this.mesh.setVisibleAt(id, true); }
    return id;
  }
  drop(id) { if (id < 0) return; this.mesh.setVisibleAt(id, false); this.free.push(id); }
  // un fotogramma, dopo traffico e mondo: cam posizione della camera
  update(traffic, world, cam) {
    const t = ++this.t, on = this.on, B = this.mesh;
    // in sosta: una lista di posti per ogni mesh di istanze; si riscrivono solo se la mesh è cambiata (riordino o auto abbattuta)
    for (const T of world.tiles.values()) if (T.cars) for (const S of T.cars) if (S.hi.size) for (const i of S.hi.keys()) {
      const m = S.hi.get(i)[0]; const nT = S.hi.get(i).auto ? S.hi.get(i).auto.length : 0; if (!nT) continue;   // (gt95) tutte, anche quelle che adesso non si disegnano (js/sosta.js)
      const gid = this.geoId(i); if (gid < 0) continue;
      let e = on.get(m); if (!e) on.set(m, e = { ids: [], v: -1, t });
      e.t = t; const v = m.instanceMatrix.version - (m.riordini || 0); if (e.v === v && e.ids.length === nT) continue; e.v = v;
      while (e.ids.length < nT) e.ids.push(this.take(gid)); while (e.ids.length > nT) this.drop(e.ids.pop());
      for (let k = 0; k < nT; k++) if (e.ids[k] >= 0) { m.getMatrixAt(k, this._m); B.setMatrixAt(e.ids[k], this._m); }
    }
    for (const c of traffic.cars) {
      if (c.two || c.own || c.dead) continue;
      let e = on.get(c); const d = Math.hypot(c.x - cam.x, c.z - cam.z); if (d > (e ? OUT : IN)) continue;
      const gid = this.geoId(c.k); if (gid < 0) continue;
      if (!e) { const id = this.take(gid); if (id < 0) continue; on.set(c, e = { ids: [id], t }); }
      e.t = t; const q = traffic.shapes[c.k].meshes[0], a = q.lamp.array; q.m.getMatrixAt(c.slot, this._m); B.setMatrixAt(e.ids[0], this._m);
      const i = c.slot * 3; if (a[i] < 4) { a[i] += 4; q.lamp.needsUpdate = true; }
    }
    let n = 0; for (const [k, e] of on) { if (e.t === t) { n += e.ids.length; continue; } for (const id of e.ids) this.drop(id); on.delete(k); }
    B.visible = n > 0;
  }
}
