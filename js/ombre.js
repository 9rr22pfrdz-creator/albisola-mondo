// Ombra di contatto (gt60): il buio che ogni veicolo ha sotto di sé, anche all'ombra dei palazzi, col cielo coperto, di notte e con le
// ombre del sole spente (dettaglio basso). Senza, l'auto sembra sospesa sull'asfalto. È una macchia scura sfumata, più fitta sotto la
// scocca e nei quattro punti dove appoggiano le gomme, stesa sulla pendenza della strada: un disegno solo per tutte le auto vicine
// (guidata, lasciate, traffico, in sosta). Se il veicolo si stacca da terra resta sull'asfalto, si allarga e svanisce.
// Fra le ruote è quasi nera (gt64): è la striscia scura che nelle foto stacca ogni auto dalla strada.
// La luce sotto la scocca (js/tunelook.js) si disegna dopo, sommata: dove è accesa l'ombra si fa più leggera e non la spegne.
import * as THREE from 'three';
import { VEHICLES } from './vehicles.js?v=gt102';
import { manda } from './risparmi.js?v=gt102';

const MAX = 110, RP = 50, RT = 75;            // quante insieme; fin dove quelle in sosta e quelle in marcia
const EX = 1.46, EZ = 1.2;                     // la macchia è un po' più grande della pianta
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

function disegno() {
  const W = 64, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), D = g.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = Math.abs((i + 0.5) / (W / 2) - 1) * EX, w = Math.abs((j + 0.5) / (H / 2) - 1) * EZ;   // 1 = bordo della pianta
    const du = Math.max(0, u - 0.78), dw = Math.max(0, w - 0.9) * 2.2, d = Math.hypot(du, dw);     // distanza dal cuore, in mezze larghezze. Il cuore arriva quasi al filo delle fiancate: di lato, da bassi, si vede solo quella striscia
    let a = 0.9 * (1 - sm(0, 0.64, d));
    // (gt64) sotto il pianale, fra le ruote, è quasi nero: la luce entra solo dai bordi, e cala subito appena si esce dalla pianta
    a = Math.max(a, 0.985 * (1 - sm(0.7, 1.04, u)) * (1 - sm(0.8, 1.06, w)));
    const gx = (u - 0.86) / 0.17, gz = (w - 0.62) / 0.13; a = Math.max(a, 0.97 * Math.exp(-(gx * gx + gz * gz)));   // gomme
    const o = (j * W + i) * 4; D.data[o] = D.data[o + 1] = D.data[o + 2] = 255; D.data[o + 3] = Math.round(255 * a);
  }
  g.putImageData(D, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

// pendenza del suolo sotto un veicolo fermo: [beccheggio, rollio] come in js/car.js (positivi: muso su, destra su)
export function pendenza(W, x, z, y, yaw, L, l, out = []) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), a = L * 0.3, b = l * 0.42, h = (u, v) => { const q = W.surfaceAt(x + fx * u - fz * v, z + fz * u + fx * v, y + 0.6); return Math.abs(q - y) < 0.9 ? q : y; };
  out[0] = clamp(Math.atan2(h(a, 0) - h(-a, 0), 2 * a), -0.32, 0.32); out[1] = clamp(Math.atan2(h(0, b) - h(0, -b), 2 * b), -0.2, 0.2); return out;
}

export class Ombre {
  // forte: senza ombre del sole (dettaglio basso) la macchia lavora da sola
  constructor(scene, world, forte) {
    this.world = world; this.f = forte ? 1 : 0.95; this.n = 0; this.near = []; this.at = null;
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.k = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); this.k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aK', this.k);
    const m = new THREE.MeshBasicMaterial({ color: 0x000000, map: disegno(), transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vK;');
    };
    m.customProgramCacheKey = () => 'ombre';
    this.m = new THREE.InstancedMesh(g, m, MAX); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.count = 0; this.m.frustumCulled = false; this.m.renderOrder = 1; this.m.name = 'ombre'; scene.add(this.m);
    this._m = new THREE.Matrix4(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._w = [0, 0];
  }
  // giu: due ruote a terra (+ o -, il verso in cui è caduto): la macchia si allarga e si sposta sotto il telaio
  put(veh, x, y, z, yaw, pitch, roll, h, k, giu, largo) {   // largo (gt72): quanto è larga vista dall'alto, se è rovesciata
    if (this.n >= MAX || y < -0.9) return; const v = VEHICLES[veh]; if (v.boat || v.plane || v.volo) return;
    const e = 1 + 0.35 * Math.min(2, h), a = this.f * k * (h > 0.02 ? Math.max(0, 1 - h / 2.6) ** 1.6 : 1); if (a < 0.02) return;
    this._q.setFromEuler(this._e.set(-pitch, yaw, -roll)); const H = giu ? v.H * 0.5 : 0; if (giu) { x -= Math.cos(yaw) * Math.sign(giu) * H; z += Math.sin(yaw) * Math.sign(giu) * H; } this._m.compose(this._p.set(x, y + 0.03, z), this._q, this._s.set((giu ? v.H * 0.72 : v.two ? v.W * 0.46 : largo || v.W) * EX * e, 1, v.L * (v.two ? 0.92 : 1) * EZ * e));
    this.m.setMatrixAt(this.n, this._m); this.k.array[this.n++] = v.two ? a * 0.8 : a;
  }
  // (gt72) chi si sta ribaltando: la macchia è larga quanto la sua sagoma e si perde salendo
  capo(veh, o) { const W = this.world, R = o.rib, g = W.surfaceAt(o.x, o.z, R.p[1]), P = pendenza(W, o.x, o.z, g, o.yaw, 3, 1.6, this._w); this.put(veh, o.x, g, o.z, o.yaw, P[0], P[1], Math.max(0, o.y - g), 1, 0, R.W); }
  // C: { car, veh, via: il mio veicolo non c'è più, yaw, neon: luce sotto la scocca (0..1), left: veicoli lasciati, traffic: auto del traffico, cam }
  update(C) {
    const W = this.world, c = C.car, cx = C.cam.x, cz = C.cam.z; this.n = 0;
    if (c.rib) { if (!C.via) this.capo(C.veh, c); } else { const g = c.air ? W.surfaceAt(c.x, c.z, c.y) : c.y; if (!C.via) { const P = c.air ? pendenza(W, c.x, c.z, g, C.yaw, 3, 1.6, this._w) : null; this.put(C.veh, c.x, g, c.z, C.yaw, P ? P[0] : c.pitch, P ? P[1] : c.roll, Math.max(0, c.y - g), 1 - 0.55 * C.neon, C.giu); } }   // in aria segue il suolo, non il muso
    for (const o of C.left) if (Math.abs(o.x - cx) < RT && Math.abs(o.z - cz) < RT) if (o.rib) this.capo(o.M.veh, o); else this.put(o.M.veh, o.x, o.y, o.z, o.yaw, o.pit || 0, o.rol || 0, 0, 1, o.fallen);
    for (const o of C.traffic) {
      if (Math.abs(o.x - cx) > RT || Math.abs(o.z - cz) > RT || o.dead) continue; if (o.rib) { this.capo(o.k, o); continue; }
      const F = o.fly, g = F ? W.surfaceAt(o.x, o.z, o.y) : o.y; let ya = o.yaw; if (F) { this._p.set(0, 0, 1).applyQuaternion(F.q); ya = Math.atan2(this._p.x, this._p.z); }   // sbalzata: il muso è dove lo porta il suo giro
      const P = F ? pendenza(W, o.x, o.z, g, ya, 3, 1.6, this._w) : null; this.put(o.k, o.x, g, o.z, ya, P ? P[0] : o.pitch || 0, P ? P[1] : 0, Math.max(0, o.y - g), 1, F ? 0 : o.fallen);
    }
    // in sosta: l'elenco delle vicine si rifà ogni 4 metri (o quando un riquadro finisce di costruirsi)
    if (!this.at || Math.hypot(cx - this.at[0], cz - this.at[1]) > 4 || (this.t = (this.t || 0) + 1) > 40) {
      this.at = [cx, cz]; this.t = 0; this.near.length = 0; const T = W.TILE;
      for (const t of W.tiles.values()) { if (!t.cars || cx < t.ox - RP || cz < t.oz - RP || cx > t.ox + T + RP || cz > t.oz + T + RP) continue; for (const S of t.cars) for (const q of S.items) if (Math.hypot(q[0] - cx, q[1] - cz) < RP) this.near.push(q); }
    }
    for (const q of this.near) if (!q._gone && !(q._b && q._b.dead) && q._y !== undefined) { const d = Math.hypot(q[0] - cx, q[1] - cz); this.put(q._v, q[0], q._y, q[1], q[2], q._p || 0, q._r || 0, 0, 1 - sm(RP - 12, RP, d)); }
    this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) { manda(this.m.instanceMatrix, this.n); manda(this.k, this.n); }
  }
}
