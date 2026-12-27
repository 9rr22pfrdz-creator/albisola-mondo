// Navigatore nel mondo (gt45): una striscia blu traslucida stesa sulla strada lungo il percorso, per qualche centinaio
// di metri davanti, con frecce che scorrono nel verso di marcia; sopra ogni svolta vicina un gruppo di frecce azzurre
// sospese a mezz'aria, girate verso chi arriva e puntate dalla parte in cui si gira (alle rotonde anche sull'uscita);
// sopra la destinazione una freccia che scende. Il percorso viene da js/nav.js (punti x,z, distanze, quote).
import * as THREE from 'three';

const MAXS = 340;          // punti della striscia al massimo
const ARC = '#46d2ff';     // azzurro delle frecce sospese
const EDGE = '#0b2f63';    // bordo scuro delle frecce: si leggono sul cielo e sull'asfalto

// trama della striscia: bordi più chiari che sfumano, frecce "^" nel verso di marcia (v cresce lungo il percorso)
function stripTex() {
  const W = 64, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(70,170,255,0)'); g.addColorStop(0.08, 'rgba(120,205,255,.95)'); g.addColorStop(0.17, 'rgba(47,141,255,.6)');
  g.addColorStop(0.5, 'rgba(47,141,255,.48)'); g.addColorStop(0.83, 'rgba(47,141,255,.6)'); g.addColorStop(0.92, 'rgba(120,205,255,.95)'); g.addColorStop(1, 'rgba(70,170,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(200,236,255,.95)'; c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(13, 96); c.lineTo(32, 58); c.lineTo(51, 96); c.stroke();
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// freccia ">" (punta verso +x), alta 2, larga 1.1
function chevGeo(k) {
  const s = new THREE.Shape(), w = 0.42 * k;
  s.moveTo(-0.55 - (k - 1) * 0.3, 1 * k); s.lineTo(-0.55 + w, 1 * k); s.lineTo(0.55 + (k - 1) * 0.3, 0); s.lineTo(-0.55 + w, -1 * k); s.lineTo(-0.55 - (k - 1) * 0.3, -1 * k); s.lineTo(0.05, 0); s.closePath();
  return new THREE.ShapeGeometry(s);
}

export class NavFX {
  constructor(scene, world) {
    this.w = world; this.t = 0;
    // ---- striscia
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAXS * 2 * 3); this.uv = new Float32Array(MAXS * 2 * 2); this.col = new Float32Array(MAXS * 2 * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    const idx = new Uint16Array((MAXS - 1) * 6);
    for (let i = 0; i < MAXS - 1; i++) { const a = i * 2; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6); }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
    this.tex = stripTex();
    this.mat = new THREE.MeshBasicMaterial({ color: '#ffffff', map: this.tex, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, toneMapped: false });
    this.strip = new THREE.Mesh(g, this.mat); this.strip.frustumCulled = false; this.strip.renderOrder = 3; this.strip.visible = false;
    scene.add(this.strip);
    this.built = { R: null, s: -1e9, t: 0, mode: '' };
    // ---- frecce sospese: tre ">" ciascuna, con bordo scuro dietro
    const gIn = chevGeo(1), gOut = chevGeo(1.22);
    this.arrows = [];
    for (let k = 0; k < 4; k++) {
      const grp = new THREE.Group(), rows = []; grp.visible = false;
      for (let j = 0; j < 3; j++) {
        const mi = new THREE.MeshBasicMaterial({ color: ARC, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
        const mo = new THREE.MeshBasicMaterial({ color: EDGE, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
        const a = new THREE.Mesh(gOut, mo), b = new THREE.Mesh(gIn, mi);
        a.position.set((j - 1) * 1.05, 0, -0.01); b.position.set((j - 1) * 1.05, 0, 0.01); a.renderOrder = 4; b.renderOrder = 5;
        grp.add(a, b); rows.push([mi, mo]);
      }
      scene.add(grp); this.arrows.push({ grp, rows, key: null, fade: 0 });
    }
  }
  // punto del percorso alla distanza s (x, z, quota o NaN) a partire dall'indice k
  at(R, s, k) {
    const C = R.C, P = R.P, Y = R.Y; while (k < C.length - 2 && C[k + 1] < s) k++;
    const u = Math.max(0, Math.min(1, (s - C[k]) / ((C[k + 1] - C[k]) || 1)));
    const y0 = Y ? Y[k] : NaN, y1 = Y ? Y[k + 1] : NaN;
    return [P[k * 2] + (P[k * 2 + 2] - P[k * 2]) * u, P[k * 2 + 1] + (P[k * 2 + 3] - P[k * 2 + 1]) * u, y0 + (y1 - y0) * u, k];
  }
  // quota della strada sotto (x, z): con la quota del percorso si sceglie fra ponte, galleria e terreno, come per il traffico
  yAt(x, z, hy) { return this.w.surfaceAt(x, z, Number.isFinite(hy) ? hy + 1.2 : 1e9); }
  build(R, s0, foot) {
    const ahead = foot ? 260 : 480, ds = foot ? 1.5 : 2.2, half = foot ? 0.55 : 1.15, lift = foot ? 0.1 : 0.13;
    const s1 = Math.min(R.len, s0 + ahead), P = this.pos, U = this.uv, Cc = this.col, w = this.w;
    let n = 0, k = 0, kb = 0, kf = 0;
    for (let s = Math.max(0, s0); n < MAXS; s += ds) {
      const last = s >= s1; if (last) s = s1;
      const p = this.at(R, s, k); k = p[3];
      const b = this.at(R, Math.max(0, s - 3), kb), f = this.at(R, Math.min(R.len, s + 3), kf); kb = b[3]; kf = f[3];
      let tx = f[0] - b[0], tz = f[1] - b[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const nx = -tz * half, nz = tx * half;
      const yc = this.yAt(p[0], p[1], p[2]), gc = w.groundAt(p[0], p[1]), flat = Math.abs(yc - gc) > 0.5;   // ponte o galleria: in piano
      const yl = flat ? yc : w.groundAt(p[0] + nx, p[1] + nz) + yc - gc, yr = flat ? yc : w.groundAt(p[0] - nx, p[1] - nz) + yc - gc;
      const o = n * 6; P[o] = p[0] + nx; P[o + 1] = yl + lift; P[o + 2] = p[1] + nz; P[o + 3] = p[0] - nx; P[o + 4] = yr + lift; P[o + 5] = p[1] - nz;
      const v = s / 7; U.set([0, v, 1, v], n * 4);
      const a = Math.min(1, (s - s0) / 4, (s1 - s) / 60 + (s1 >= R.len - 0.5 ? 1 : 0.15));   // sfuma all'inizio e in fondo (non all'arrivo)
      Cc.set([1, 1, 1, a, 1, 1, 1, a], n * 8); n++;
      if (last) break;
    }
    const g = this.strip.geometry;
    g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = g.attributes.color.needsUpdate = true;
    g.setDrawRange(0, Math.max(0, n - 1) * 6);
  }
  hide() { this.strip.visible = false; for (const A of this.arrows) { A.grp.visible = false; A.key = null; A.fade = 0; } this.built.R = null; }
  // NAV: stato del navigatore di main.js (R percorso, pos distanza percorsa); eye: dove sta la telecamera
  update(dt, NAV, foot, eye) {
    this.t += dt;
    const R = NAV && NAV.R; if (!R || !NAV.dest || R.P.length < 4) { if (this.strip.visible || this.built.R) this.hide(); return; }
    const B = this.built, mode = foot ? 'foot' : 'car';
    B.t -= dt;
    if (R.diritta) B.R = null; else if (B.R !== R || B.mode !== mode || Math.abs(NAV.pos - B.s) > 3 || B.t <= 0) { this.build(R, NAV.pos - 2, foot); B.R = R; B.s = NAV.pos; B.t = 1.2; B.mode = mode; }
    this.strip.visible = !R.diritta;   // in barca e in volo niente striscia: solo la freccia sull'arrivo
    this.tex.offset.y = -this.t * 0.35;
    // ---- frecce sulle prossime svolte (fino a tre) e sulla destinazione
    const range = foot ? 160 : 380, want = [];
    for (const m of R.man) {
      if (m.s < NAV.pos - 12 || m.s > NAV.pos + range) continue;
      if (m.type === 'straight') continue;
      if (m.type === 'rb') { want.push([m, m.i, true, 'a']); if (Number.isFinite(m.io) && R.C[m.io] < NAV.pos + range) want.push([m, m.io, true, 'b']); }
      else if (m.type === 'arrive') want.push([m, R.P.length / 2 - 1, false, 'd']);
      else want.push([m, m.i, m.type === 'uturn' ? false : m.right, 'a']);
      if (want.length >= 4) break;
    }
    const used = new Set();
    for (const [m, i, right, tag] of want.slice(0, 4)) {
      const key = m.s.toFixed(1) + tag; let A = this.arrows.find((q) => q.key === key);
      if (!A) A = this.arrows.find((q) => !q.key || !want.some((w) => w[0].s.toFixed(1) + w[3] === q.key));
      if (!A || used.has(A)) continue; used.add(A);
      if (A.key !== key) { A.key = key; A.fade = 0; this.place(A, R, m, i, right, foot); }
      const sI = R.C[Math.min(i, R.C.length - 1)], past = NAV.pos - sI;   // passata la svolta, svanisce
      const target = past > 3 ? 0 : 1; A.fade += (target - A.fade) * Math.min(1, dt * (target ? 2.5 : 4));
      this.anim(A, eye);
    }
    for (const A of this.arrows) if (!used.has(A)) { A.fade -= dt * 4; if (A.fade <= 0) { A.grp.visible = false; A.key = null; A.fade = 0; } else this.anim(A, eye); }
  }
  // mette la freccia sopra il punto i del percorso: oltre l'incrocio, girata verso chi arriva
  place(A, R, m, i, right, foot) {
    const P = R.P, n = P.length / 2; let j = i;
    while (j > 0 && Math.hypot(P[i * 2] - P[(j - 1) * 2], P[i * 2 + 1] - P[(j - 1) * 2 + 1]) < 14) j--;
    if (j === i) j = Math.max(0, i - 1);
    let dx = P[i * 2] - P[j * 2], dz = P[i * 2 + 1] - P[j * 2 + 1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const dest = m.type === 'arrive', off = dest ? 0 : foot ? 2.5 : 6;
    const x = P[i * 2] + dx * off, z = P[i * 2 + 1] + dz * off, hy = R.Y ? R.Y[Math.min(i, n - 1)] : NaN;
    A.base = Math.max(0, this.yAt(x, z, hy)) + (dest ? (foot ? 3.4 : 7) : foot ? 3 : 6.2);
    A.x = x; A.z = z; A.size = foot ? 0.7 : 1.8; A.dest = dest;
    const g = A.grp; g.position.set(x, A.base, z); g.rotation.set(0, Math.atan2(dx, dz) + Math.PI, 0);   // +x locale = destra di chi arriva
    if (dest) g.rotation.z = -Math.PI / 2;   // destinazione: freccia che punta in basso
    g.scale.set(right || dest ? A.size : -A.size, A.size, A.size);
    g.visible = true;
  }
  // pulsano in sequenza nel verso della svolta, ondeggiano piano; da lontano un po' più grandi
  anim(A, eye) {
    const g = A.grp, t = this.t, d = eye ? Math.hypot(eye.x - A.x, eye.z - A.z) : 50, k = Math.min(2.6, Math.max(1, d / 60));
    const sx = Math.sign(g.scale.x) || 1; g.scale.set(sx * A.size * k, A.size * k, A.size * k);
    g.position.y = A.base + Math.sin(t * 2.2 + A.x * 0.01) * 0.22 * A.size + (k - 1) * A.size;
    if (eye && A.dest) g.rotation.y = Math.atan2(eye.x - A.x, eye.z - A.z);   // la destinazione guarda sempre chi arriva
    for (let j = 0; j < 3; j++) {
      const ph = (t * 1.6 - j * 0.28) % 1, pulse = 0.55 + 0.45 * Math.max(0, Math.cos(ph * Math.PI * 2));
      A.rows[j][0].opacity = A.fade * (0.45 + 0.55 * pulse); A.rows[j][1].opacity = A.fade * 0.6;
    }
    g.visible = A.fade > 0.01;
  }
}
