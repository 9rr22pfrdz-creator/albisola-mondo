// Ceramiche nascoste (gt49): 100 piatti di ceramica dipinti a mano, sospesi e che girano piano, in posti da scoprire a piedi
// (spiagge, scogli, punte dei moli, accanto alle opere d'arte, carruggi, cime delle colline; data/attivita.json da
// tools/attivita.mjs). Non sono sulle mappe e non danno premi: si contano, e quando le hai tutte la collezione è completa.
import * as THREE from 'three';

const SEE = 80;   // si vedono entro questa distanza
const KN = { 0: 'sulla spiaggia', 1: 'sugli scogli', 2: 'in punta al molo', 3: 'accanto a un\'opera d\'arte', 4: 'in un carruggio', 5: 'in cima alla collina' };

// piatti nello stile della ceramica di Savona e Albisola: fondo bianco, decori blu (il «bianco e blu» antico), qualcuno a più colori
function plateTex(seed) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const poly = rnd() < 0.3, pal = poly ? ['#2a4f9e', '#d98a1c', '#3a8a4a', '#c0392b'] : ['#24439a', '#3c63c4', '#1b3170'];
  c.fillStyle = '#f6f1e4'; c.fillRect(0, 0, 128, 128);
  c.strokeStyle = pal[0]; c.lineWidth = 5; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.stroke();
  const n = 6 + Math.floor(rnd() * 5);
  for (let i = 0; i < n; i++) {   // tesa: foglie o volute ripetute
    const a = i / n * Math.PI * 2; c.save(); c.translate(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); c.rotate(a + Math.PI / 2);
    c.fillStyle = pal[i % pal.length]; c.beginPath(); c.ellipse(0, 0, 4, 9, 0, 0, 7); c.fill(); c.restore();
  }
  const k = Math.floor(rnd() * 3);   // centro: fiore, stella o uccellino stilizzato
  c.fillStyle = pal[1 % pal.length]; c.strokeStyle = pal[0]; c.lineWidth = 2.5;
  if (k === 0) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.beginPath(); c.ellipse(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12, 5, 10, a + Math.PI / 2, 0, 7); c.fill(); } c.fillStyle = poly ? pal[1] : '#f6f1e4'; c.beginPath(); c.arc(64, 64, 6, 0, 7); c.fill(); c.stroke(); }
  else if (k === 1) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 9 : 24; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); }
  else { c.beginPath(); c.ellipse(64, 66, 16, 9, -0.2, 0, 7); c.fill(); c.beginPath(); c.arc(80, 56, 6, 0, 7); c.fill(); c.beginPath(); c.moveTo(48, 64); c.lineTo(36, 56); c.lineTo(40, 70); c.closePath(); c.fill(); c.beginPath(); c.moveTo(85, 56); c.lineTo(92, 58); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Ceramics {
  constructor(scene, world, data, H) {
    this.scene = scene; this.world = world; this.H = H; const G = H.G;
    G.act = G.act || {}; this.A = G.act; if (typeof this.A.cer !== 'string') this.A.cer = '';
    this.P = (data && data.pieces) || [];
    this.got = new Set(this.A.cer ? this.A.cer.split(',').map(Number) : []);
    this.geo = new THREE.CylinderGeometry(0.42, 0.34, 0.07, 28); this.geo.rotateX(Math.PI / 2);
    this.rim = new THREE.MeshLambertMaterial({ color: '#efe6d2', emissive: '#3b3424', emissiveIntensity: 0.4 });
    this.mats = []; for (let i = 0; i < 6; i++) this.mats.push(new THREE.MeshLambertMaterial({ map: plateTex(i + 1), emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0.12 }));
    this.live = new Map(); this.t = 0;
    const gl = document.createElement('canvas'); gl.width = gl.height = 64; const c = gl.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,240,190,.85)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    this.glow = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gl), transparent: true, depthWrite: false, opacity: 0.7 });
  }
  campione() { const g = new THREE.Group(); g.add(new THREE.Sprite(this.glow)); for (const m of [this.rim, this.mats[0]]) { const q = new THREE.Mesh(this.geo, m); q.castShadow = true; g.add(q); } return g; }   // (gt93) per la prova d'inizio: la prima ceramica vicina faceva uno scatto
  get n() { return this.got.size; }
  get total() { return this.P.length; }
  make(i) {
    const p = this.P[i], g = new THREE.Group(), m = new THREE.Mesh(this.geo, [this.rim, this.mats[i % 6], this.mats[i % 6]]); m.castShadow = true; g.add(m);
    const s = new THREE.Sprite(this.glow); s.scale.setScalar(1.8); g.add(s);
    const y = this.world.tileAt(p[0], p[1]) ? Math.max(p[2], this.world.surfaceAt(p[0], p[1], p[2] + 3)) : p[2];
    let x = p[0], z = p[1]; for (const c of this.world.nearColliders(x, z, 0.3)) if (c.c && !c.b && c.c[2] > 0.5) { const dx = x - c.c[0], dz = z - c.c[1], l = Math.hypot(dx, dz), k = c.c[2] + 0.9; if (l < k) { const a = l > 0.05 ? Math.atan2(dx, dz) : i; x = c.c[0] + Math.sin(a) * k; z = c.c[1] + Math.cos(a) * k; } }   // (gt62) mai chiusa dentro un piede di traliccio o una fioriera: si sposta accanto
    g.position.set(x, y + 1.0, z); g.userData = { i, y: y + 1.0, m }; this.scene.add(g); return g;
  }
  update(dt, S) {
    // S: { x, z, y, mode, can }
    this.t += dt;
    if ((this.scanT = (this.scanT || 0) - dt) <= 0) {   // quali sono vicine (due volte al secondo)
      this.scanT = 0.5;
      for (const [i, g] of this.live) if (this.got.has(i) || Math.hypot(this.P[i][0] - S.x, this.P[i][1] - S.z) > SEE + 20) { this.scene.remove(g); this.live.delete(i); }
      for (let i = 0; i < this.P.length; i++) { if (this.got.has(i) || this.live.has(i)) continue; const p = this.P[i]; if (Math.abs(p[0] - S.x) < SEE && Math.abs(p[1] - S.z) < SEE && Math.hypot(p[0] - S.x, p[1] - S.z) < SEE) this.live.set(i, this.make(i)); }
    }
    for (const [i, g] of this.live) {
      const u = g.userData; u.m.rotation.y = this.t * 1.6 + i; g.position.y = u.y + Math.sin(this.t * 2 + i) * 0.12;
      if (!S.can) continue;
      const d = Math.hypot(g.position.x - S.x, g.position.z - S.z), r = S.mode === 'car' ? 2.6 : 1.4;
      if (d < r && Math.abs(u.y - 1 - S.y) < 2.6) this.take(i);
    }
  }
  take(i) {
    this.got.add(i); this.A.cer = [...this.got].join(','); const g = this.live.get(i); if (g) { this.scene.remove(g); this.live.delete(i); }
    this.H.audio.pickup('health');
    const n = this.got.size, T = this.P.length;
    if (n >= T) this.H.banner('COLLEZIONE COMPLETA', `Tutte le ${T} ceramiche nascoste!`, 6);
    else this.H.banner('Ceramica nascosta', `${n} su ${T} · ${KN[this.P[i][3]] || ''}`, 4);
    this.H.help.tip('ceramiche', `Ceramiche nascoste: ${T} in giro, e non sono sulla mappa.`, 8);
  }
}
