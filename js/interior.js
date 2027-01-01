// Interni dei negozi (gt46): si entra a piedi dalla porta a vetri e, dopo uno stacco nero («Caricamento…»), si è in una stanza
// tutta sua, in una scena separata (js/rooms.js per i pezzi comuni, un costruttore per categoria). Qui: le porte fuori (vetri,
// stipiti, luce la sera; vicino, l'icona che galleggia e la macchia di luce sul marciapiede), l'ingresso e l'uscita, lo stato
// della stanza, l'adattatore degli ingombri per il Walker, la camera dentro, il punto del bancone che apre il menu, le persone.
// Fuori intanto il mondo è fermo (main.js): resta solo il tempo che passa. Stati (st):
//   ''       fuori                       'out'   nero che scende (l'eroe è ancora fuori)
//   'load'   nero pieno: stanza costruita, eroe dentro (almeno MINBLACK)       'in'  il nero si alza
//   'inside' dentro                      'exit'  nero che scende; poi si smonta tutto e l'eroe è sul marciapiede
import * as THREE from 'three';
import { DN } from './daynight.js?v=gt100';
import { DOORH } from './garages.js?v=gt100';
import { Geo } from './workshop.js?v=gt100';
import { rng } from './rooms.js?v=gt100';
import { buildArmi } from './gunshop.js?v=gt100';
import { buildFood } from './bars.js?v=gt100';
import { buildAuto } from './dealer.js?v=gt100';
import { buildModa } from './clothes.js?v=gt100';
import { buildCura } from './salon.js?v=gt100';
import { buildCasa } from './home.js?v=gt100';

// i costruttori per categoria: aggiungere una categoria = un costruttore qui e un menu in js/menus.js
// (js/rooms.js buildBasic è la stanza semplice per chi non ce l'ha ancora)
export const ROOMS = { armi: buildArmi, bar: buildFood, cibo: buildFood, auto: buildAuto, moda: buildModa, cura: buildCura, casa: buildCasa };
// icona (main.js poiIcon) e colore del segno per categoria; k: icona diversa per qualche tipo (kind OSM) della categoria
export const CAT = { armi: { icon: 'armeria', col: '#ff4438' }, bar: { icon: 'bar', col: '#ffc93c' }, cibo: { icon: 'cibo', col: '#ff8a3d' }, moda: { icon: 'moda', col: '#d36bff' }, cura: { icon: 'cura', col: '#ff7ac8' }, auto: { icon: 'conc', k: { motorcycle: 'concm' }, col: '#3cc8c0' },
  casa: { icon: 'vendesi', k: { mia: 'casa' }, col: '#5ad07a' } };   // case (gt53, js/home.js): d.k 'mia' quando è tua (main.js)
const ICONY = DOORH - 0.35, FADE = 0.36, MINBLACK = 0.4, NEAR = 60, MARK = 10, DRIVE = 48, REARM = 2.5;   // DRIVE: in auto l'icona si vede da qui   // NEAR: porte disegnate attorno al giocatore (a piedi o in auto)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- pezzi condivisi delle porte fuori
const FRAME = new THREE.MeshLambertMaterial({ vertexColors: true });
const DGLASS = new THREE.MeshBasicMaterial({ color: '#22303a' });              // vetro: di giorno scuro col riflesso del cielo, la sera acceso
let DOORGEO = null, GLASSGEO = null, POOLTEX = null, GATEGEO = null, SIGNM = null;
// portone delle case (gt53): due ante di legno a riquadri, cornice di pietra, pomolo d'ottone, pulsantiera dei campanelli;
// il cartello «VENDESI» sta accanto finché la casa non è tua
function gateGeo() {
  if (GATEGEO) return;
  const B = new Geo(), w = 0.65, H = DOORH, W0 = '#5a3a22', W1 = '#6e4a2c', ST = '#cfc6b4';
  B.box(-w - 0.2, -w, 0, H + 0.2, -0.1, 0, ST); B.box(w, w + 0.2, 0, H + 0.2, -0.1, 0, ST); B.box(-w - 0.2, w + 0.2, H, H + 0.22, -0.12, 0, ST);
  B.box(-w, w, 0, H, -0.05, 0, W0, '-y'); B.box(-0.012, 0.012, 0, H, -0.065, -0.05, '#3a2414');
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.18, 1.0], [1.15, H - 0.15]]) { const x0 = s < 0 ? -w + 0.1 : 0.1, x1 = s < 0 ? -0.1 : w - 0.1; B.box(x0, x1, y0, y1, -0.075, -0.05, W1); }
  B.box(-0.09, -0.04, 1.02, 1.07, -0.12, -0.05, '#c9a84a'); B.box(0.04, 0.09, 1.02, 1.07, -0.12, -0.05, '#c9a84a');
  B.box(-w, w, 0, 0.03, -0.35, -0.05, '#9c958a', '-y');   // gradino
  const px = w + 0.42; B.box(px - 0.1, px + 0.1, 1.1, 1.5, -0.03, 0, '#b8a878'); for (let i = 0; i < 6; i++) B.box(px - 0.025, px + 0.025, 1.17 + i * 0.05, 1.2 + i * 0.05, -0.045, -0.03, '#3a3a3a');
  GATEGEO = B.mesh(FRAME).geometry;
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#c8261e'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#fff'; g.fillRect(10, 10, 236, 140); g.fillStyle = '#c8261e';
  g.font = '900 54px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VENDESI', 128, 66);
  g.font = '700 24px system-ui,sans-serif'; g.fillStyle = '#333'; g.fillText('chiedi all\'agente', 128, 116);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; SIGNM = new THREE.MeshLambertMaterial({ map: t });
}
function doorGeo() {   // larghezza 1.3 (si scala per le altre): stipiti, traversa, zoccolo, maniglione; tutto fuori dalla facciata (z < 0)
  if (DOORGEO) return;
  const B = new Geo(), w = 0.65, F = '#33363a', z0 = -0.06, z1 = 0;
  B.box(-w - 0.05, -w + 0.07, 0, DOORH + 0.05, z0, z1, F); B.box(w - 0.07, w + 0.05, 0, DOORH + 0.05, z0, z1, F);
  B.box(-w, w, DOORH - 0.08, DOORH + 0.05, z0, z1, F); B.box(-w, w, 0, 0.16, z0, z1, F);
  B.box(-0.02, 0.02, 0.16, DOORH - 0.08, z0 + 0.01, z1, F);   // due ante
  for (const x of [-0.12, 0.12]) { B.box(x - 0.016, x + 0.016, 0.85, 1.4, z0 - 0.06, z0 - 0.03, '#c9ccd0'); for (const y of [0.9, 1.35]) B.box(x - 0.01, x + 0.01, y - 0.01, y + 0.01, z0 - 0.04, z0, '#c9ccd0'); }
  B.box(-w - 0.05, w + 0.05, 0, 0.02, z0 - 0.3, z1, '#8d8f92', '-y');   // soglia
  DOORGEO = B.mesh(FRAME).geometry;
  GLASSGEO = new THREE.PlaneGeometry(2 * w - 0.14, DOORH - 0.24).translate(0, 0.16 + (DOORH - 0.24) / 2, -0.03).rotateY(Math.PI);   // guarda fuori (-z)
  // macchia del segno sul marciapiede: luce morbida con un anello più acceso, come i punti d'ingresso dei giochi
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.62, 'rgba(255,255,255,.32)'); gr.addColorStop(0.74, 'rgba(255,255,255,.95)'); gr.addColorStop(0.84, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  POOLTEX = new THREE.CanvasTexture(c); POOLTEX.colorSpace = THREE.SRGBColorSpace;
}

// l'adattatore del Walker: pavimento piano a quota 0, gli ingombri sono tutti quelli della stanza (pochi)
// (per i colpi, js/weapons.js, che chiede di riempire out: banconi e tavoli alti quanto sono, sopra ci passano; sedie e piante basse)
function adapter(coll) {
  const shot = coll.map((c) => (c.r && c.top !== undefined ? Object.assign({}, c, { y1: c.top }) : c.c && c.y1 === undefined ? Object.assign({}, c, { y0: 0, y1: 1.0 }) : c));
  return { surfaceAt: () => 0, groundAt: () => 0, nearColliders: (x, z, R, out) => { if (!out) return coll; for (const c of shot) out.push(c); return out; } };
}

export class Interior {
  // o: { scene, camera, renderer, world, hero, HERO, doors, icon(ctx, k, x, y, s), menu(def, onClose), menuOpen(), menuClose(), eating() (gesto al bancone), swap(inside), snap(a) }
  constructor(o) {
    this.o = o; this.S = o.scene; this.world = o.world; this.hero = o.hero; this.HERO = o.HERO;
    this.doors = (o.doors || []).filter((d) => ROOMS[d.c]);
    this.st = ''; this.t = 0; this.def = null; this.scene = null; this.W = null; this.lamps = []; this.npc = []; this.spots = null; this.size = null;
    this.shut = false; this.lock = null; this.menuArm = true; this.talkT = 0; this.camSnap = false; this.cam = { p: new THREE.Vector3(), l: new THREE.Vector3() }; this.shot = null;
    this.near = []; this.nearT = 0; this.pool = []; this.icons = {}; this.ph = 0;
    this.napT = 0; this.napF = null; this.vk = -1; this.vf = 6;   // sonno (nap) e vista dalle finestre (case: vk la luce, vf la faccia da ridisegnare)
    this.hold = 0;   // comandi fermi ancora per un po' (una stanza che anima l'eroe, per esempio chi si alza da una poltrona)
    this.fade = document.getElementById('ifade'); this.fadeN = document.getElementById('ifadeN');
    this.group = new THREE.Group(); this.group.name = 'porte'; this.S.add(this.group);
  }
  get shown() { return this.st === 'load' || this.st === 'in' || this.st === 'inside' || this.st === 'exit'; }   // si disegna la stanza
  get busy() { return (!!this.st && this.st !== 'inside') || this.hold > 0 || this.napT > 0; }   // stacco in corso (o la stanza tiene fermo l'eroe): niente comandi
  // dove "sta" l'eroe per il resto del gioco mentre è dentro: il marciapiede davanti alla porta, girato verso la strada
  get pos() { const d = this.def; return d ? [d.x, d.z, d.a + Math.PI, d.y ?? 0] : null; }

  // can: a piedi e libero (si entra); drive: alla guida (si vedono solo le icone, più grandi e da più lontano)
  update(dt, can, px, pz, drive = false) {
    this.ph += dt; if (this.hold > 0) this.hold -= dt;
    if (!this.st) { this.doorsNear(dt, px, pz); this.marks(can, drive, px, pz); if (can) this.tryEnter(); return; }
    this.t += dt;
    if (this.st === 'out') { if (this.t >= FADE) this.load(); }
    else if (this.st === 'load') { if (this.t >= MINBLACK) { this.st = 'in'; this.t = 0; this.fade.classList.remove('on'); } }
    else if (this.st === 'in') { if (this.t >= FADE) { this.st = 'inside'; this.t = 0; } }
    else if (this.st === 'exit') { if (this.t >= FADE) { this.unload(); this.fade.classList.remove('on'); return; } }
    if (this.napT > 0) {   // a letto: nero, a metà passa il tempo (napF), poi ci si sveglia
      this.napT -= dt; if (this.napF && this.napT < 1.1) { const f = this.napF; this.napF = null; f(); }
      if (this.napT <= 0) { this.napT = 0; this.fade.classList.remove('on', 'nap'); }
    }
    if (this.shown) this.room(dt);
  }
  // dormire (case): nero col testo t, f a metà (l'ora cambia, la partita si salva)
  nap(t, f) { if (this.st !== 'inside') return; this.napT = 2.4; this.napF = () => { f(); this.viewAll(); }; this.fadeN.textContent = t; this.fade.classList.add('on', 'nap'); }
  // la vista dalle finestre: tutto il panorama subito (nel nero), o una faccia per fotogramma quando la luce cambia
  viewAll() { if (this.B && this.B.windows && this.o.windowView) { this.scene.background = this.o.windowView(this.def, -1); this.vf = 6; this.vk = viewKey(); } }

  // ---- fuori: porte entro NEAR m (nei riquadri caricati), coi pezzi del pool
  doorsNear(dt, px, pz) {
    if ((this.nearT -= dt) > 0) return; this.nearT = 0.4;
    const W = this.world; this.near.length = 0;
    for (const d of this.doors) {
      if (Math.abs(d.x - px) > NEAR || Math.abs(d.z - pz) > NEAR || Math.hypot(d.x - px, d.z - pz) > NEAR || !W.tileAt(d.x, d.z)) continue;
      if (d.y === undefined) { const s = Math.sin(d.a), c = Math.cos(d.a), x = d.x + s * 1.2, z = d.z + c * 1.2; d.y = W.surfaceAt(x, z, W.groundAt(x, z) + 1.2); }   // marciapiede davanti (non il tetto di un portico)
      this.near.push(d);
    }
    doorGeo();
    for (let i = this.pool.length; i < this.near.length; i++) {
      const g = new THREE.Group(), fr = new THREE.Mesh(DOORGEO, FRAME), gl = new THREE.Mesh(GLASSGEO, DGLASS);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); sp.scale.set(0.62, 0.62, 1); sp.position.set(0, ICONY, -0.5);
      const pm = new THREE.MeshBasicMaterial({ map: POOLTEX, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), pm); pl.position.set(0, 0.04, -1.0); pl.renderOrder = 3;
      gateGeo(); const po = new THREE.Mesh(GATEGEO, FRAME), sg = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.39).rotateY(Math.PI), SIGNM); sg.position.set(-1.25, 1.7, -0.03);
      g.add(fr, gl, sp, pl, po, sg); this.group.add(g); this.pool.push({ g, sp, pl, fr, gl, po, sg, d: null });
    }
    this.pool.forEach((q, i) => {
      const d = this.near[i]; q.d = d || null; q.g.visible = !!d; if (!d) return;
      const s = Math.sin(d.a), c = Math.cos(d.a); q.g.position.set(d.x + s * 1.5, d.y, d.z + c * 1.5); q.g.rotation.y = d.a; q.g.scale.set(d.w / 1.3, 1, 1);
      const C = CAT[d.c], home = d.c === 'casa'; q.sp.material.map = this.icon(d.c, d.k); q.pl.material.color.set(C.col);
      q.fr.visible = q.gl.visible = !home; q.po.visible = home; q.sg.visible = home && !d.own;    // l'icona (marks) non si allarga con la porta; sta di fianco allo stipite (sopra c'è l'insegna)
    });
  }
  // icona della categoria (disegnata da main.js come sulle mappe), una tela per categoria
  icon(c, k) {
    const ic = (CAT[c].k && CAT[c].k[k]) || CAT[c].icon;
    if (this.icons[ic]) return this.icons[ic];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
    if (this.o.icon) this.o.icon(g, ic, 64, 64, 5);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return (this.icons[ic] = t);
  }
  // il vetro segue l'ora (la sera è acceso: la luce sul marciapiede la mette main.js cityLights). Icona e macchia: a piedi
  // da vicino; alla guida (gt47) l'icona è grande e alta sopra il marciapiede, si vede da DRIVE m, così chi passa in auto
  // sa che lì si entra
  marks(can, drive, px, pz) {
    const n = DN.lamps, lv = DN.level;
    DGLASS.color.setRGB(0.025 + 0.05 * lv, 0.035 + 0.07 * lv, 0.045 + 0.09 * lv).lerp(_warm, n * 0.85);
    const h = this.hero, pulse = 0.75 + 0.25 * Math.sin(this.ph * 3.2), car = drive && !can;
    for (const q of this.pool) {
      const d = q.d; if (!d) continue;
      const dd = car ? Math.hypot(px - d.x, pz - d.z) : Math.hypot(h.x - d.x, h.z - d.z);
      const k = d === this.lock ? 0 : can ? clamp((MARK - dd) / 3, 0, 1) : car ? clamp((DRIVE - dd) / 10, 0, 1) : 0;
      q.sp.visible = q.pl.visible = k > 0.01; if (k <= 0.01) continue;
      const m = car ? clamp(1.4 + dd / 14, 1.4, 4) : 1, sw = 1.3 / d.w;   // in auto cresce con la distanza: da lontano si legge ancora   // il gruppo è allargato con la porta: l'icona no
      q.sp.scale.set(0.62 * m * sw, 0.62 * m, 1); q.sp.position.x = (d.w / 2 + 0.5 * m) * sw;
      q.sp.material.opacity = k; q.sp.position.y = ICONY + (car ? 0.3 * m : 0) + Math.sin(this.ph * 2.2) * 0.06 * m;
      q.pl.material.opacity = k * pulse * (car ? 0.65 : 0.8);
    }
  }
  // si entra camminando contro la porta: vicino alla facciata, davanti alla porta, e andando verso dentro
  tryEnter() {
    const h = this.hero;
    if (this.lock && Math.hypot(h.x - this.lock.x, h.z - this.lock.z) > REARM) this.lock = null;
    const wl = Math.hypot(h.wx || 0, h.wz || 0); if (wl < 0.2 || !h.ground || h.swim) return;
    for (const d of this.near) {
      if (d === this.lock) continue;
      const s = Math.sin(d.a), c = Math.cos(d.a), dx = h.x - (d.x + s * 1.5), dz = h.z - (d.z + c * 1.5), along = dx * s + dz * c, lat = dx * c - dz * s;
      if (along < -1.0 || along > 0.3 || Math.abs(lat) > d.w / 2 + 0.3 || Math.abs(h.y - d.y) > 1.2) continue;
      if ((h.wx * s + h.wz * c) / wl < 0.35) continue;
      this.enter(d); return;
    }
  }
  enter(d) {
    this.def = d; this.st = 'out'; this.t = 0; this.shut = false; this.robbed = false; this.why = '';   // dentro di nuovo: tutto com'era (js/heist.js)
    this.fadeN.textContent = d.n || ''; this.fade.classList.add('on');
  }
  // nel nero: si costruisce la stanza, la si prepara per la scheda grafica e ci si mette dentro l'eroe
  load() {
    const d = this.def, B = ROOMS[d.c](d, rng(d.id)), S = new THREE.Scene();
    S.background = new THREE.Color('#0b0d10');
    // luce di fondo: dall'alto calda, dal basso il riflesso del pavimento e dei muri (così il soffitto non resta buio);
    // B.amb: locali più scuri (pub) o più chiari
    S.add(new THREE.HemisphereLight('#fff3e0', '#a08c74', 1.05 * (B.amb ?? 1)), B.group);
    for (const p of B.npc) S.add(p.group);
    const C = CAT[d.c], ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.col, transparent: true, opacity: 0.5, depthWrite: false }));
    ring.position.set(B.counter.buy[0], 0.012, B.counter.buy[1]); S.add(ring);
    Object.assign(this, { scene: S, B, ring, lamps: B.lamps, npc: B.npc, W: adapter(B.coll), size: B.size, solids: B.coll.filter((c) => c.box), spots: { buy: B.counter.buy, clerk: B.counter.clerk, door: B.door } });
    this.menuArm = true; this.camSnap = true; this.talkT = 0; this.shot = null;
    const h = this.hero; S.add(this.HERO); h.w = this.W; h.place(B.door.x, 0.95, 0); h.boxes = [];
    this.o.swap(true);
    if (B.windows) this.viewAll();   // case: dalle finestre il mondo vero, disegnato dal piano giusto (main.js windowView)
    this.o.renderer.compile(S, this.o.camera);
    this.st = 'load'; this.t = 0;
  }
  unload() {
    const d = this.def, h = this.hero; this.st = 'gone';
    if (this.o.menuOpen()) this.o.menuClose();
    this.S.add(this.HERO); h.w = this.world; h.place(d.x, d.z, d.a + Math.PI, d.y); this.lock = d;
    this.o.swap(false);
    // via la stanza: geometrie (non quelle condivise dell'eroe: le persone pensano alle loro), materiali propri, tele
    const skip = new Set(); for (const p of this.npc.concat(this.B.keep || [])) p.group.traverse((m) => skip.add(m));   // keep: altri modelli coi pezzi condivisi (manichini)
    this.scene.traverse((m) => { if (m.isMesh && !skip.has(m) && m.geometry && !m.userData.keep) m.geometry.dispose(); });   // keep: geometria condivisa (i veicoli esposti)
    this.ring.material.dispose(); for (const p of this.npc) p.dispose(); for (const q of this.B.own) q.dispose();
    Object.assign(this, { st: '', t: 0, def: null, scene: null, B: null, ring: null, W: null, lamps: [], npc: [], spots: null, size: null, shot: null, hold: 0, napT: 0, napF: null }); this.fade.classList.remove('nap');
    this.nearT = 0;
  }
  // esce subito, senza stacco (morte, teletrasporto, richiamo, reset); col nero che scendeva fuori, annulla
  leave() {
    if (!this.st) return;
    if (this.st === 'out') { this.st = ''; this.def = null; }
    else this.unload();
    this.fade.classList.remove('on');
  }
  exit() { if (this.st !== 'inside') return; this.st = 'exit'; this.t = 0; this.fadeN.textContent = ''; this.fade.classList.add('on'); }

  // ---- dentro: persone, punto del bancone, porta
  room(dt) {
    const h = this.hero, B = this.B; this.talkT -= dt;
    if (B.ext) B.ext.update();
    if (B.windows && this.o.windowView && this.st === 'inside') {   // la luce di fuori è cambiata (alba, tramonto): si ridisegna una faccia alla volta
      const k = viewKey(); if (k !== this.vk && this.vf >= 6) { this.vk = k; this.vf = 0; }
      if (this.vf < 6) this.o.windowView(this.def, this.vf++);
    }
    for (const p of this.npc) if (!p.dead) p.update(dt, h, p.staff && this.talkT > 0);   // chi è a terra resta com'è (js/heist.js)
    if (B.update) B.update(dt, this);   // quello che si muove da sé nella stanza (la pedana dei concessionari, il parrucchiere)
    for (const l of this.lamps) if (l.fl) { l.I0 ??= l.I; l.I = l.I0 * (0.82 + 0.1 * Math.sin(this.ph * 7.3 + l.fl) + 0.08 * Math.sin(this.ph * 17.9)); }   // fuoco: la luce trema
    const open = this.o.menuOpen();
    this.ring.visible = !open && !this.shut; this.ring.material.opacity = 0.3 + 0.2 * Math.sin(this.ph * 3);
    if (this.st !== 'inside' || open) return;
    const [bx, bz] = this.spots.buy, db = Math.hypot(h.x - bx, h.z - bz);
    if (db > 1.2) this.menuArm = true;
    if (this.menuArm && db < 0.55 && h.ground && !this.shut) { this.openMenu(); return; }
    const wl = Math.hypot(h.wx || 0, h.wz || 0), dw = B.door.w / 2;
    if (h.z < 0.85 && Math.abs(h.x - B.door.x) <= dw + 0.4 && wl > 0.2 && -h.wz / wl > 0.35) this.exit();
  }
  // al bancone: l'eroe si mette davanti al commesso, il menu si apre; chiuso, fa un passo indietro e si gira verso la porta
  // counter.face: dove guarda l'eroe al bancone (se no verso il commesso); counter.view: la camera inquadra lui (prove davanti
  // allo specchio) e ci gira attorno, si parte di tre quarti (view.a)
  openMenu() {
    const [bx, bz] = this.spots.buy, [cx, cz] = this.spots.clerk, C = this.B.counter, a = C.face ?? Math.atan2(cx - bx, cz - bz);
    this.hero.place(bx, bz, a); this.menuArm = false; this.camSnap = true; this.talkT = 1.4;
    if (C.view) this.o.snap(a + (C.view.a ?? 0.5));
    this.o.menu(this.def, () => this.menuClosed());
    if (this.B.menuOpen) this.B.menuOpen(this);
  }
  menuClosed() {
    const keep = this.keep; this.keep = false; this.shot = null;   // keep: chiuso per puntare l'arma (main.js), si resta lì
    if (this.B && this.B.menuClosed && this.B.menuClosed(this)) return;   // la stanza ci pensa da sé (true)
    if (this.st !== 'inside') return;
    if (keep) { this.camSnap = true; this.o.snap(this.hero.a); return; }
    const [bx, bz] = this.spots.buy, [cx, cz] = this.spots.clerk, L = Math.hypot(cx - bx, cz - bz) || 1, x = bx - (cx - bx) / L * 0.5, z = bz - (cz - bz) / L * 0.5;   // un passo indietro dal bancone
    const D = this.spots.door, a = Math.atan2(D.x - x, D.z - z); this.hero.place(x, z, a); this.camSnap = true; this.o.snap(a);
  }
  talk(t = 1.2) { this.talkT = Math.max(this.talkT, t); }
  // inquadratura chiesta dal menu mentre è aperto (l'anteprima di quello che si sceglie: un veicolo esposto…), null = il bancone.
  // f: { c: [x, y, z] cosa si guarda, r distanza, y quota della camera, a angolo attorno a c (0 = dalla parte di +z), sw
  // oscillazione lenta (rad), dx spostamento del punto guardato verso destra: la cosa sta a sinistra del pannello del menu }
  frame(f) { this.shot = f || null; }

  // ---- camera dentro: dietro all'eroe col braccio corto, dentro la scatola della stanza; al bancone un'inquadratura fissa
  // che tiene bancone, commesso ed eroe a sinistra del pannello. Restituisce se l'eroe va mostrato.
  view(dt, ST, camPos, camLook) {
    const h = this.hero, { w, d, h: H } = this.size, hw = w / 2, m = 0.22;
    let tx, ty, tz, lx, ly, lz, rate = 10, fp = false;
    // inquadrature del menu, dalla più particolare: quella della stanza (B.view: la poltrona del parrucchiere), quella chiesta
    // dal menu (frame: un veicolo esposto), l'eroe davanti allo specchio (counter.view), il gesto del mangiare, il bancone
    const own = this.o.menuOpen() && this.B.view ? this.B.view(dt, ST, this) : null;   // la stanza ha la sua inquadratura per il menu
    if (own) { [tx, ty, tz] = own.p; [lx, ly, lz] = own.l; rate = own.rate || 6; }
    else if (this.o.menuOpen() && this.shot) {
      const f = this.shot, a = f.a + Math.sin(this.ph * 0.32) * (f.sw || 0), sx = Math.sin(a), sz = Math.cos(a), dx = f.dx || 0;
      tx = f.c[0] + sx * f.r; tz = f.c[2] + sz * f.r; ty = f.y; lx = f.c[0] + sz * dx; ly = f.c[1]; lz = f.c[2] - sx * dx; rate = 3.2;
    } else if (this.o.menuOpen() && this.B.counter.view) {
      // sull'eroe: la camera gli gira attorno (trascinando, come fuori), entro un arco davanti a lui; il menu dice quanto vicino
      // e a che altezza guardare (o.menuView: { d, y, up }); l'eroe sta a sinistra del pannello
      const V = this.B.counter.view, m = (this.o.menuView && this.o.menuView()) || {}, D = m.d ?? V.d ?? 2.6, y = m.y ?? V.y ?? 1.0, a0 = this.B.counter.face ?? 0, arc = V.arc ?? 1.9;
      let off = ST.fyaw - a0; while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI; off = clamp(off, -arc, arc); ST.fyaw = a0 + off;
      const a = a0 + off, sx = Math.sin(a), sz = Math.cos(a), cam = this.o.camera, P = document.getElementById('svPanel');
      const side = P && P.offsetWidth ? Math.min(0.5, (P.offsetWidth + 16) / innerWidth) : 0, sh = side * Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
      ty = clamp(y + (m.up ?? 0.25), 0.3, H - 0.25);
      let k = D;   // contro i mobili alti la camera si avvicina
      for (let i = 1; i <= 20; i++) { const t = i / 20 * D, x = h.x + sx * t, z = h.z + sz * t; if (this.solids.some((c) => c.top > ty - 0.25 && x > c.box[0] - 0.2 && x < c.box[2] + 0.2 && z > c.box[1] - 0.2 && z < c.box[3] + 0.2)) { k = Math.max(0.9, (i - 1) / 20 * D); break; } }
      tx = h.x + sx * k; tz = h.z + sz * k; lx = h.x + sz * sh * k; lz = h.z - sx * sh * k; ly = y; rate = 5;
    } else if (this.o.menuOpen() && this.o.eating && this.o.eating()) {
      // mentre mangia o beve: di tre quarti davanti, dalla parte del braccio che porta alla bocca (il sinistro, -r), se c'è posto;
      // l'eroe a sinistra del pannello, il commesso dietro
      const [bx, bz] = this.spots.buy, [cx, cz] = this.spots.clerk, L = Math.hypot(cx - bx, cz - bz) || 1, ux = (cx - bx) / L, uz = (cz - bz) / L;
      const room = (x, z) => Math.min(x + hw, hw - x, z, d - z), s = room(h.x + ux * 0.5 + uz * 2.0, h.z + uz * 0.5 - ux * 2.0) > 0.35 ? 1 : -1;
      tx = h.x + ux * 0.5 + uz * s * 1.95; tz = h.z + uz * 0.5 - ux * s * 1.95; ty = 1.62;
      const fx = h.x - tx, fz = h.z - tz, fl = Math.hypot(fx, fz) || 1;
      lx = h.x - fz / fl * 0.7; lz = h.z + fx / fl * 0.7; ly = 1.22; rate = 4;
    } else if (this.o.menuOpen()) {   // dietro l'eroe, un po' di lato verso il centro della stanza; bancone ed eroe a sinistra del pannello
      const [bx, bz] = this.spots.buy, [cx, cz] = this.spots.clerk, L = Math.hypot(cx - bx, cz - bz) || 1, ux = (cx - bx) / L, uz = (cz - bz) / L, rx = -uz, rz = ux;
      const s = rx * (0 - bx) + rz * (d / 2 - bz) > 0 ? 1 : -1;
      tx = bx - ux * 2.5 + rx * s * 1.5; tz = bz - uz * 2.5 + rz * s * 1.5; ty = 1.9; lx = (bx + cx) / 2 - ux * 0.2 + rx * 0.75; ly = 1.2; lz = (bz + cz) / 2 - uz * 0.2 + rz * 0.75; rate = 6;
    } else if (ST.fcam === 3) {
      const cp = Math.cos(ST.fpitch), sx = Math.sin(ST.fyaw), sz = Math.cos(ST.fyaw); fp = true;
      tx = h.x + sx * 0.16; tz = h.z + sz * 0.16; ty = h.y + 1.68; lx = tx + sx * cp * 10; lz = tz + sz * cp * 10; ly = ty - Math.sin(ST.fpitch) * 10;
    } else {
      if (ST.lookT <= 0 && h.speed > 0.6 && !ST.look) {   // camminando torna piano alle spalle
        let da = h.a - ST.fyaw; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        if (Math.abs(da) < 2.5) ST.fyaw += da * Math.min(1, dt * (0.9 + h.speed * 0.2));
      }
      const a = ST.fyaw + (ST.look === 1 ? Math.PI : 0), sx = Math.sin(a), sz = Math.cos(a);
      const D = ST.fcam === 0 ? 2.75 : ST.fcam === 1 ? 3.4 : 4.4, p = ST.fcam === 2 ? 0.95 : clamp(ST.fpitch + 0.12, 0.05, 1.1), cp = Math.cos(p);
      lx = h.x; ly = h.y + 1.45; lz = h.z;
      tx = lx - sx * D * cp; tz = lz - sz * D * cp;
      const sh = (ST.aimK || 0) * 0.5; if (sh > 0.01) { const rx = -sz, rz = sx; tx += rx * sh; tz += rz * sh; lx += rx * sh * 0.7; lz += rz * sh * 0.7; }   // mirando: sopra la spalla destra
      // il braccio si accorcia contro i muri e i mobili (banconi, scaffali): allora la camera sale un poco e guarda più avanti,
      // oltre la testa, dentro la stanza
      let k = 1; const cx = clamp(tx, -hw + m, hw - m), cz = clamp(tz, m, d - m), L0 = Math.hypot(tx - lx, tz - lz) || 1;
      k = Math.min(k, Math.hypot(cx - lx, cz - lz) / L0);
      for (let i = 1; i <= 16; i++) {
        const t = i / 16 * k, x = lx + (tx - lx) * t, z = lz + (tz - lz) * t;
        if (this.solids.some((c) => c.top > 1.6 && x > c.box[0] - 0.15 && x < c.box[2] + 0.15 && z > c.box[1] - 0.15 && z < c.box[3] + 0.15)) { k = (i - 1) / 16 * k; break; }
      }
      // (molto corto, appena entrati con la porta alle spalle: sale di più e guarda oltre, la testa non copre la stanza)
      tx = lx + (tx - lx) * k; tz = lz + (tz - lz) * k; ty = ly + 0.15 + D * k * Math.sin(p) + (1 - k) * 0.85;
      lx += sx * (1 - k) * 2.2; lz += sz * (1 - k) * 2.2; ly -= (1 - k) * 0.45;
      // di fianco a un mobile alto (un camerino, uno scaffale) la camera se ne scosta: non riempie mezza vista
      for (const c of this.solids) {
        if (!(c.top > 1.6)) continue; const g = 0.45, [x0, z0, x1, z1] = c.box;
        if (tx < x0 - g || tx > x1 + g || tz < z0 - g || tz > z1 + g) continue;
        const e = [[x0 - g - tx, 0], [x1 + g - tx, 0], [0, z0 - g - tz], [0, z1 + g - tz]].sort((A, B) => Math.abs(A[0] + A[1]) - Math.abs(B[0] + B[1]))[0];
        tx += e[0]; tz += e[1];
      }
    }
    tx = clamp(tx, -hw + m, hw - m); tz = clamp(tz, m, d - m); ty = clamp(ty, 0.3, H - 0.18);
    if (fp || this.camSnap) { camPos.set(tx, ty, tz); camLook.set(lx, ly, lz); this.camSnap = false; }
    else { const s = 1 - Math.exp(-rate * dt); camPos.x += (tx - camPos.x) * s; camPos.y += (ty - camPos.y) * s; camPos.z += (tz - camPos.z) * s; camLook.x += (lx - camLook.x) * Math.min(1, s * 2); camLook.y += (ly - camLook.y) * Math.min(1, s * 2); camLook.z += (lz - camLook.z) * Math.min(1, s * 2); }
    this.fp = fp && !own; return !!own || fp || (!fp && Math.hypot(camPos.x - h.x, camPos.z - h.z) > 0.5);
  }
  // agganci per la stanza: posa dell'eroe dopo quella di makeHero (seduto, per esempio), disegni da fare prima della stanza
  // (uno specchio)
  pose(HM, HERO, dt) { if (this.shown && this.B && this.B.pose) this.B.pose(HM, HERO, dt, this); }
}
const _warm = new THREE.Color('#ffcf8a');
const viewKey = () => Math.round(DN.level * 10) + Math.round(DN.lamps * 5) * 16;
