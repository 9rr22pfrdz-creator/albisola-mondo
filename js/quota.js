// Il mondo visto dall'alto e a grande velocità (gt59). Regole generali, non casi speciali:
//  - i riquadri veri servono entro una sfera attorno a chi guarda, non un cerchio per terra: salendo il cerchio si stringe (Pitagora)
//    e oltre una certa quota restano il terreno e i palazzi lontani, che si disegnano sempre in due sole mesh
//  - la velocità sposta il centro in avanti, lungo la rotta; quando si corre più di quanto si riesca a costruire non si chiedono
//    riquadri nuovi (arriverebbero alle spalle) e si tengono quelli che ci sono
//  - dall'alto si vede lontano: la nebbia si apre fin quasi al bordo di quello che si disegna
//  - traffico e pedoni si fermano, i dettagli minuti si nascondono, le ombre non si rifanno: a quella distanza sono sotto il pixel
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const QUOTA = { traffico: 150, pedoni: 70, corsa: 62, piccoli: 130, ombre: 160, costruiti: 1.5 };   // metri sul suolo; corsa: m/s oltre cui niente traffico; costruiti: riquadri al secondo che si riescono a fare
export class Quota {
  // Q: { near, far } di main (QUAL); sun: la luce con l'ombra
  constructor(world, scene, camera, sun, Q) { this.w = world; this.scene = scene; this.cam = camera; this.sun = sun; this.Q = Q; this.k = 0; this.near0 = camera.near; this.on = false; this.alto = false; this.muti = false; this.small = false; this.h = 0; this.v = 0; this.edi = null; }
  // ogni fotogramma: C { on: si sta volando (o scendendo col paracadute), x, y, z, vx, vz, interno: camera dentro l'abitacolo }
  update(dt, C) {
    const W = this.w, Q = this.Q, h = C.on ? Math.max(0, C.y - W.groundAt(C.x, C.z)) : 0, v = C.on ? Math.hypot(C.vx, C.vz) : 0; this.h = h; this.v = v; this.on = C.on;
    // isteresi: chi vola attorno alla soglia non accende e spegne di continuo
    const oltre = (st, a, hi, lo) => (st ? a > lo : a > hi); this.alto = oltre(this.alto, Math.max(h / QUOTA.traffico, h > 25 ? v / QUOTA.corsa : 0), 1, 0.82); this.muti = oltre(this.muti, Math.max(h / QUOTA.pedoni, h > 12 ? v / QUOTA.corsa : 0), 1, 0.8);
    const kt = sst(35, 300, h); this.k += (kt - this.k) * Math.min(1, dt * 1.2); if (!C.on && this.k < 0.002) this.k = 0;
    const F = this.scene.fog, k = this.k; if (F) { F.near = mix(250, 1100, k); F.far = mix(Q.far * 0.9, (Q.far + 2000) * 0.96, k); }
    const nr = C.on && !C.interno && h > 30 ? 1 : this.near0; if (Math.abs(this.cam.near - nr) > 0.01 && this.cam.near > 0.1) { this.cam.near = nr; this.cam.updateProjectionMatrix(); }
    const so = oltre(this.fermo, h, QUOTA.ombre, QUOTA.ombre * 0.8); if (so !== this.fermo) { this.fermo = so; if (this.sun && this.sun.castShadow) { this.sun.shadow.autoUpdate = !so; if (!so) this.sun.shadow.needsUpdate = true; } }
    const sm = oltre(this.small, h, QUOTA.piccoli, QUOTA.piccoli * 0.8); if (sm !== this.small || sm) { this.small = sm; this.dettagli(sm); }
  }
  // i riquadri: al posto di world.update(x, z, 5) mentre si vola
  riquadri(x, z, vx, vz) {
    const W = this.w, R0 = this.Q.near, T = W.TILE, v = this.v, h = this.h, sfera = Math.sqrt(Math.max(0, R0 * R0 - (h * 0.85) ** 2));
    // quanti riquadri al secondo entrerebbero nel cerchio: se sono più di quelli che si costruiscono, il cerchio si stringe
    const cap = v > 25 ? QUOTA.costruiti * T * T / (2 * v) + 60 : R0; let R = Math.min(sfera, Math.max(cap, h < 90 ? 230 : 0)); if (R < 150) R = 0;
    const lead = R ? Math.min(v * 1.7, R * 0.62) : 0, l = v || 1; W.nearR = R || 1; W.keepR = Math.max(R0 * (h > R0 ? 0.9 : 1) + 160, R + 160); W.update(x + vx / l * lead, z + vz / l * lead, v > 40 ? 6 : 5);
  }
  terra() { const W = this.w; W.nearR = this.Q.near; W.keepR = 0; }
  // di ogni riquadro, le istanze di cose piccole (arredi, segnali, panchine, auto in sosta): sotto i 2,6 m non si vedono da lassù
  dettagli(off) {
    for (const t of this.w.tiles.values()) {
      if (!t.ready) continue;
      if (!t.fini) { t.fini = []; t.group.traverse((o) => { if (o.isInstancedMesh && o.geometry) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius < 2.7) t.fini.push(o); } else if (o.isMesh && o.userData.fine) t.fini.push(o); }); }
      if (t.finiOff === off) continue; t.finiOff = off;
      for (const o of t.fini) { if (off) { if (o._pv === undefined) { o._pv = o.visible; o.visible = false; } } else if (o._pv !== undefined) { o.visible = o._pv; o._pv = undefined; } }
    }
  }
  lontani() {   // i palazzi lontani per celle di 80 m, la prima volta che servono
    const W = this.w; if (!this.edi) { this.edi = new Map(); for (const b of W.far.b) { const r = b[0]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); } const o = [x0, z0, x1, z1, b[2], r]; for (let i = Math.floor(x0 / 80); i <= Math.floor(x1 / 80); i++) for (let j = Math.floor(z0 / 80); j <= Math.floor(z1 / 80); j++) { const k = i * 4096 + j; let L = this.edi.get(k); if (!L) this.edi.set(k, (L = [])); L.push(o); } } }
  }
  // quanto è alto il più alto entro r da (x, z), o -99: per chi guarda avanti (js/scampo.js)
  cimaLontana(x, z, r) {
    this.lontani(); let y = -99; for (let i = Math.floor((x - r) / 80); i <= Math.floor((x + r) / 80); i++) for (let j = Math.floor((z - r) / 80); j <= Math.floor((z + r) / 80); j++) { const L = this.edi.get(i * 4096 + j); if (L) for (const o of L) if (o[4] > y && x + r > o[0] && x - r < o[2] && z + r > o[1] && z - r < o[3]) y = o[4]; } return y;
  }
  // un palazzo lontano (riquadro non caricato) nel punto dato: chi vola basso e veloce ci sbatte lo stesso
  farHit(x, y, z) {
    const W = this.w; if (W.tileAt(x, z)) return false; this.lontani();
    const L = this.edi.get(Math.floor(x / 80) * 4096 + Math.floor(z / 80)); if (!L) return false;
    for (const o of L) if (x > o[0] && x < o[2] && z > o[1] && z < o[3] && y < o[4] && dentro(x, z, o[5])) return true; return false;
  }
}
const dentro = (x, z, r) => { let k = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const zi = r[i * 2 + 1], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (r[j * 2] - r[i * 2]) * (z - zi) / (zj - zi) + r[i * 2]) k = !k; } return k; };
