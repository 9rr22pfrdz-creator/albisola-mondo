// Modalità foto (gt71): il mondo si ferma e la camera si stacca. main.js, finché on è true, le dà tasti, camera e fine del disegno.
// Spenta non costa niente. ora0: l'ora vera della partita, che qui si può cambiare solo per la foto (writeSave salva quella).
// Qui stanno camera, regolazioni ed entrata e uscita; js/fotolab.js sviluppa (sfocato vero, toni, scatto a pezzi), js/fotocornici.js incornicia,
// js/fotopannello.js disegna i comandi. La camera gira attorno al punto che ha davanti (P, D metri più in là): un dito gira, spostandosi lo si porta con sé.
import * as THREE from 'three';
import { Laboratorio, FILTRI, LISCIO, punti } from './fotolab.js?v=gt71';
import { CORNICI, posto, incornicia } from './fotocornici.js?v=gt71';
import { Pannello } from './fotopannello.js?v=gt71';
import { SEGNI } from './segni.js?v=gt71';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), giro = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const RAGGIO = 60, R = 0.32;            // quanto ci si può allontanare dal soggetto; quanto si sta lontani da muri e suolo
const MM = [13, 220], FMAX = 400;       // obiettivo, in millimetri di una macchina classica; oltre FMAX metri è infinito
const ORO = (mm) => 2 * Math.atan(12 / mm), GRADI = 180 / Math.PI;
const NEUTRO = { filtro: 0, forza: 1, sfoca: 0, ev: 0, contrasto: 0, vig: 0, cornice: 0, scritta: true, eroe: true, segni: false };
const _d = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _c = new THREE.Vector3(), _w = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), VIC = [];

export class Foto {
  static pronta = true;
  constructor(H) {
    this.H = H; this.on = false; this.ora0 = 0; this.pronta = Foto.pronta; this.T = { ...NEUTRO }; this.n = 0; this.kd = {}; this.v = [0, 0, 0]; this.gv = [0, 0]; this.numero = 1; this.tetto = 1;
    this.C = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, mm: 24, D: 5 }; this.lente = { pos: new THREE.Vector3(), fuoco: 5, raggio: 0 }; this.lab = new Laboratorio(H.renderer); this.rc = new THREE.Raycaster();
    this.voci = this.regolazioni(); this.voce = 0;
    const via = () => { if (this.on) { this.kd = {}; this.sporco = true; } }; addEventListener('blur', via); document.addEventListener('visibilitychange', via);   // tornando dalla condivisione o da un'altra finestra: nessun tasto rimasto giù, e l'immagine si ridà allo schermo
  }
  // il personaggio si vede? (main.js lo chiede per chi guida)
  get eroe() { return this.T.eroe; }
  // l'immagine è finita e niente è cambiato, o si sta scattando: main.js non ridisegna
  get ferma() { return this.on && (this.pieno || !!this.lavoro); }

  // ---------- si entra e si esce
  apri() {
    const { H } = this, { ST, DN, camera: c, renderer: r } = H; this.ora0 = DN.hour; const h = DN.mode === 'day' ? 13 : DN.mode === 'night' ? 23.5 : DN.hour;
    this.prima = { ora: DN.hour, pos: c.position.clone(), q: c.quaternion.clone(), fov: c.fov, near: c.near, eroe: H.HERO.visible, vela: H.VOL.para.g.visible, ombre: [r.shadowMap.autoUpdate, r.shadowMap.needsUpdate] };
    DN.hour = this.ora = this.oraEra = h; this.on = true; ST.paused = true; document.body.classList.add('foto'); if (document.pointerLockElement) document.exitPointerLock(); H.audio.foto(true); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    // si parte da dove si stava guardando, attorno al soggetto; dalla prima persona, da dietro
    const C = this.C, s = this.soggetto(), f = c.getWorldDirection(_d), v = _w.set(s.x - c.position.x, s.y - c.position.y, s.z - c.position.z), d = v.length(), avanti = v.dot(f); C.mm = clamp(12 / Math.tan(c.fov / 2 / GRADI), ...MM); C.roll = 0; this.fuoco = { k: 'auto' }; this.t = performance.now(); this.v.fill(0); this.gv.fill(0); this.kd = {};
    if (d < s.r + 0.6) { const a = s.yaw + 0.45; C.yaw = giro(a); C.pitch = -0.12; C.D = s.r * 1.5 + 2.4; C.x = s.x - Math.sin(a) * C.D; C.z = s.z - Math.cos(a) * C.D; C.y = s.y + C.D * 0.12 + 0.3; this.riparti(s); }
    else { C.x = c.position.x; C.y = c.position.y; C.z = c.position.z; C.yaw = Math.atan2(f.x, f.z); C.pitch = Math.asin(clamp(f.y, -1, 1)); C.D = avanti > d * 0.8 ? clamp(avanti, 1.2, 45) : 6; if (this.pieno_(C.x, C.y, C.z)) this.riparti(s); }
    this.base = { ...C, ora: h }; c.near = 0.12; this.spegni(); this.lab.misura(); this.n = 0; this.pieno = false; this.fermoT = 0; this.sporco = true; this.pan = this.pan || new Pannello(this); this.pan.apri(); return true;
  }
  chiudi() {   // stampa: il file sta nascendo, è questione di un attimo
    if (!this.on || this.stampa) return; this.rifa = false; if (this.lavoro) { this.lavoro = null; this.lab.deciso = false; this.pan.progresso(0); } const { H, prima: p } = this, c = H.camera, r = H.renderer; this.on = false; H.DN.hour = this.ora0; this.intera(); c.view = null; c.position.copy(p.pos); c.quaternion.copy(p.q); c.fov = p.fov; c.near = p.near; c.updateProjectionMatrix(); c.updateMatrixWorld();
    H.HERO.visible = p.eroe; H.VOL.para.g.visible = p.vela; this.riaccendi(); r.shadowMap.autoUpdate = p.ombre[0]; r.shadowMap.needsUpdate = true; this.lab.via(); this.pan.chiudi(); document.body.classList.remove('foto'); H.audio.foto(false); H.luci(this.ora0); H.ST.paused = false;
  }
  // lo scatto a pezzi lascia alla camera la forma della foto: finito, interrotto o fallito, torna quella dello schermo
  intera() { const c = this.H.camera; if (c.view && c.view.enabled) c.clearViewOffset(); c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }
  soggetto() {
    const { H } = this, s = this.S || (this.S = {}); if (H.ST.mode === 'foot') { const h = H.hero; s.x = h.x; s.y = h.y + 1.15; s.z = h.z; s.yaw = h.a; s.r = 0.9; s.f = 0; }
    else { const v = H.veicolo(); s.x = H.car.x; s.y = H.car.y + v.H * 0.5; s.z = H.car.z; s.yaw = H.car.yaw; s.r = v.L * 0.55; s.f = (Math.abs(Math.cos(s.yaw - this.C.yaw)) * v.L + Math.abs(Math.sin(s.yaw - this.C.yaw)) * v.W) * 0.42; } return s;
  }
  // segni del gioco (colonne, anelli, frecce del navigatore, icone delle porte): in foto non ci sono, a meno di volerli
  spegni() { if (this.via) this.riaccendi(); if (this.T.segni) return; this.via = []; const L = [...SEGNI, ...this.H.segniVari()]; for (const o of L) if (o.visible) { o.visible = false; this.via.push(o); } }
  riaccendi() { if (this.via) for (const o of this.via) o.visible = true; this.via = null; }

  // ---------- dove la camera non può stare: sotto terra e in acqua, nei muri, nel corpo del soggetto, nel monte attorno a una galleria
  pieno_(x, y, z) {
    const { world: w, car, hero, ST } = this.H, g = w.surfaceAt(x, z, y); if (y < g + R || y < 0.35) return true; if (y > g + 4.2 && w.tunnelAt(x, z, g)) return true;
    VIC.length = 0; for (const c of w.nearColliders(x, z, R, VIC)) {
      if (c.r) {
        if (c.lin || (c.y0 !== undefined && y + R < c.y0) || y - R > (c.y1 === undefined ? g + 12 : c.y1 + Math.max(0, c.par || 0))) continue; const r = c.r, n = r.length / 2; let dentro = false;
        for (let i = 0, j = n - 1; i < n; j = i++) { const ax = r[j * 2], az = r[j * 2 + 1], bx = r[i * 2], bz = r[i * 2 + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < R) return true; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) dentro = !dentro; }
        if (dentro) return true;
      } else if (c.seg) { const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), su = c.ya !== undefined ? c.ya + (c.yb - c.ya) * t : c.y + (c.h ?? (c.tun ? 5 : 2)); if (y - R < su && y + R > c.y - 0.5 && Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) < R + (c.hw || 0.1)) return true; }
      else if (c.c && (c.c[2] > 0.5 || c.veh) && y - R < (c.y1 ?? g + 6) && y + R > (c.y0 ?? -50) && Math.hypot(x - c.c[0], z - c.c[1]) < R + c.c[2]) return true;
    }
    if (ST.mode === 'foot') return Math.abs(y - hero.y - 0.9) < 1.05 && Math.hypot(x - hero.x, z - hero.z) < R + 0.12;
    const v = this.H.veicolo(), dx = x - car.x, dz = z - car.z, s = Math.sin(car.yaw), c = Math.cos(car.yaw), a = Math.abs(dx * s + dz * c), b = Math.abs(dx * c - dz * s); return !v.plane && y > car.y - 1 && y < car.y + v.H + 0.22 && a < v.L / 2 + 0.25 && b < v.W / 2 + 0.25;
  }
  // il velivolo guidato non ha un ingombro semplice (ali, coda, pale): si guarda la sua forma vera lungo il passo
  urtaAla(x, y, z, X, Y, Z) { if (this.H.ST.mode === 'foot' || !this.H.veicolo().plane) return false; const d = Math.hypot(X - x, Y - y, Z - z); if (d < 1e-4) return false; this.rc.set(_c.set(x, y, z), _w.set((X - x) / d, (Y - y) / d, (Z - z) / d)); this.rc.near = 0; this.rc.far = d + R; return this.rc.intersectObject(this.H.NOW().group, true).length > 0; }
  // un passo: a pezzetti, scivolando lungo quello che si incontra; mai oltre RAGGIO dal soggetto
  vai(dx, dy, dz) {
    const C = this.C, s = this.soggetto(), q = Math.hypot(dx, dy, dz); if (q < 1e-6) return false; const n = Math.min(60, Math.ceil(q / 0.24)); dx /= n; dy /= n; dz /= n; let mosso = false; const era = this.pieno_(C.x, C.y, C.z);
    const prova = (a, b, c) => { const X = C.x + a, Y = C.y + b, Z = C.z + c, d = Math.hypot(X - s.x, Y - s.y, Z - s.z); if (d > RAGGIO && d > Math.hypot(C.x - s.x, C.y - s.y, C.z - s.z)) return false; if ((this.pieno_(X, Y, Z) && !era) || this.urtaAla(C.x, C.y, C.z, X, Y, Z)) return false; C.x = X; C.y = Y; C.z = Z; return true; };
    for (let i = 0; i < n; i++) { if (prova(dx, dy, dz)) { mosso = true; continue; } const a = Math.abs(dx) > 1e-6 && prova(dx, 0, 0), b = Math.abs(dz) > 1e-6 && prova(0, 0, dz), c = Math.abs(dy) > 1e-6 && prova(0, dy, 0); if (!a && !b && !c) break; mosso = true; }
    return mosso;
  }
  assi() { const C = this.C, cp = Math.cos(C.pitch); _d.set(Math.sin(C.yaw) * cp, Math.sin(C.pitch), Math.cos(C.yaw) * cp); _r.set(-Math.cos(C.yaw), 0, Math.sin(C.yaw)); _u.crossVectors(_r, _d); }
  // quanto si può stare lontani da un punto in una direzione: ci si allontana finché è libero
  libero(px, py, pz, D) { let d = 0, ok = 0; const s = this.soggetto(); while (d < D) { d = Math.min(D, d + 0.22); const x = px - _d.x * d, y = py - _d.y * d, z = pz - _d.z * d; if (d > 0.5 && (this.pieno_(x, y, z) || Math.hypot(x - s.x, y - s.y, z - s.z) > RAGGIO)) { if (ok) return ok; } else if (d > 0.5) ok = d; } return ok; }
  riparti(s) { this.assi(); const C = this.C, k = this.libero(s.x, s.y, s.z, C.D); if (k) { C.D = k; C.x = s.x - _d.x * k; C.y = s.y - _d.y * k; C.z = s.z - _d.z * k; } }

  // ---------- gesti: gira attorno al punto davanti, sposta l'inquadratura, avvicina, inclina, zoom
  gira(a, b) {
    const C = this.C; this.assi(); const D = this.Dv || C.D, D0 = C.D, px = C.x + _d.x * D0, py = C.y + _d.y * D0, pz = C.z + _d.z * D0; C.yaw = giro(C.yaw + a); C.pitch = clamp(C.pitch + b, -1.48, 1.48); this.assi();
    const x = px - _d.x * D, y = py - _d.y * D, z = pz - _d.z * D, s = this.soggetto(); if (!this.pieno_(x, y, z) && !this.urtaAla(C.x, C.y, C.z, x, y, z) && Math.hypot(x - s.x, y - s.y, z - s.z) <= RAGGIO) { C.x = x; C.y = y; C.z = z; C.D = D; return; }
    const k = this.pieno_(px, py, pz) && Math.hypot(px - s.x, py - s.y, pz - s.z) > s.r + 0.4 ? 0 : this.libero(px, py, pz, D); if (k > 0.5 && k > D * 0.12) { this.Dv = D; C.D = k; C.x = px - _d.x * k; C.y = py - _d.y * k; C.z = pz - _d.z * k; }   // un muro: ci si accosta, e passato il muro si torna larghi. Se nemmeno così, si gira solo lo sguardo
  }
  sposta(a, b) { this.assi(); this.Dv = 0; this.vai(_r.x * a + _u.x * b, _u.y * b, _r.z * a + _u.z * b); }
  avanti(q) { const C = this.C; this.assi(); this.Dv = 0; const x = C.x, y = C.y, z = C.z; if (this.vai(_d.x * q, _d.y * q, _d.z * q)) { this.assi(); C.D = clamp(C.D - ((C.x - x) * _d.x + (C.y - y) * _d.y + (C.z - z) * _d.z), 0.9, 60); } }
  alza(q) { this.Dv = 0; this.vai(0, q, 0); }
  inclina(a) { this.C.roll = clamp(this.C.roll + a, -Math.PI / 4, Math.PI / 4); }
  dritta() { if (Math.abs(this.C.roll) < 0.022) this.C.roll = 0; }
  zoom(k) { this.C.mm = clamp(this.C.mm * k, ...MM); }
  // si tocca un punto della foto: il fuoco va lì (e se non c'era sfocato, un po' ne arriva)
  mettiAFuoco(nx, ny) {
    const c = this.H.camera; this.lab.punta(c, { ...this.lente, raggio: 0 }, 0, 1); this.rc.setFromCamera(_c.set(nx, ny, 0), c); const P = this.rc.ray.origin, V = this.rc.ray.direction; let t = FMAX, L = [];
    if (V.y < -1e-4) t = Math.min(t, -P.y / V.y); this.rc.near = 0.15; this.rc.far = t; const guarda = (o) => { if (!o.visible) return; if ((o.isMesh || o.isBatchedMesh) && o.geometry && o.geometry.attributes.position && !o.userData.provino && !Array.isArray(o.material) && o.material.visible && o.material.colorWrite && (o.material.depthWrite || o.isBatchedMesh)) { L.length = 0; try { o.raycast(this.rc, L); } catch (e) { L.length = 0; } for (const h of L) if (h.distance < t && h.distance > 0.15) { t = h.distance; this.rc.far = t; } } for (const q of o.children) guarda(q); };
    guarda(this.H.scene); this.fuoco = t >= FMAX - 1 ? { k: 'mano', d: FMAX } : { k: 'punto', x: P.x + V.x * t, y: P.y + V.y * t, z: P.z + V.z * t }; if (!this.T.sfoca) this.T.sfoca = 0.45; this.cambia(); return t;
  }
  // distanza del piano di fuoco lungo l'obiettivo
  fuocoD() {
    const f = this.fuoco, C = this.C; if (f.k === 'mano') return f.d; const s = f.k === 'punto' ? f : this.soggetto(), d = (s.x - C.x) * _d.x + (s.y - C.y) * _d.y + (s.z - C.z) * _d.z; if (f.k === 'auto' && (d < 0.4 || (d > 0 && Math.hypot(s.x - C.x, s.y - C.y, s.z - C.z) > d * 2))) return C.D; return clamp(d - (f.k === 'auto' ? Math.min(s.f || 0, d * 0.45) : 0), 0.35, FMAX);
  }

  // ---------- regolazioni: una per pastiglia, in ordine di quanto si usano
  regolazioni() {
    const C = this.C, num = (k, o) => ({ tipo: 'corsa', get: () => this.T[k], set: (v) => { this.T[k] = v; }, ...o }), pc = (v) => Math.round(v * 100) + '', seg = (v, k = 100) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v * k));
    return [
      { id: 'filtro', t: 'Filtro', tipo: 'scelte', L: FILTRI, foto: true, get: () => this.T.filtro, set: (v) => { this.T.filtro = v; } },
      num('forza', { id: 'forza', t: 'Intensità', min: 0, max: 1, base: 1, fmt: pc, se: () => this.T.filtro > 0 }),
      { id: 'ora', t: 'Ora', tipo: 'corsa', min: 0, max: 24, passo: 1 / 60, gira: true, cielo: true, get: () => this.ora, set: (v) => { this.ora = (v + 24) % 24; this.cambia(true); }, torna: () => { this.ora = this.base.ora; this.cambia(true); }, fmt: (v) => { const m = Math.round(v * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); } },
      ...(this.lab && !this.lab.f ? [] : [num('sfoca', { id: 'sfoca', t: 'Sfocato', min: 0, max: 1, base: 0, fmt: pc, dopo: () => this.cambia() }),
        { id: 'fuoco', t: 'Fuoco', tipo: 'corsa', min: 0, max: 1, get: () => Math.log(this.fuocoD() / 0.4) / Math.log(FMAX / 0.4), set: (v) => { this.fuoco = { k: 'mano', d: 0.4 * (FMAX / 0.4) ** clamp(v, 0, 1) }; this.cambia(); }, torna: () => { this.fuoco = { k: 'auto' }; this.cambia(); }, fmt: () => { const d = this.fuocoD(); return (this.fuoco.k === 'auto' ? 'auto ' : '') + (d >= FMAX - 2 ? '∞' : d < 10 ? d.toFixed(1).replace('.', ',') + ' m' : Math.round(d) + ' m'); }, se: () => this.T.sfoca > 0 }]),
      num('ev', { id: 'ev', t: 'Luce', min: -2, max: 2, base: 0, fmt: (v) => seg(v, 50) }), num('contrasto', { id: 'contrasto', t: 'Contrasto', min: -1, max: 1, base: 0, fmt: (v) => seg(v) }), num('vig', { id: 'vig', t: 'Vignetta', min: 0, max: 1, base: 0, fmt: pc }),
      { id: 'cornice', t: 'Cornice', tipo: 'scelte', L: CORNICI, forme: true, get: () => this.T.cornice, set: (v) => { this.T.cornice = v; this.pan.incornicia(); } },
      { id: 'zoom', t: 'Zoom', tipo: 'corsa', min: 0, max: 1, get: () => Math.log(C.mm / MM[0]) / Math.log(MM[1] / MM[0]), set: (v) => { C.mm = MM[0] * (MM[1] / MM[0]) ** clamp(v, 0, 1); }, torna: () => { C.mm = this.base.mm; }, fmt: () => Math.round(C.mm) + ' mm' },
      { id: 'inclina', t: 'Inclina', tipo: 'corsa', min: -Math.PI / 4, max: Math.PI / 4, base: 0, get: () => C.roll, set: (v) => { C.roll = Math.abs(v) < 0.015 ? 0 : v; }, fmt: (v) => Math.round(v * GRADI) + '°' },
      { id: 'eroe', t: 'Personaggio', tipo: 'scelte', L: [{ t: 'In scena' }, { t: 'Nascosto' }], get: () => (this.T.eroe ? 0 : 1), set: (v) => { this.T.eroe = !v; this.cambia(true); } },
      { id: 'segni', t: 'Segni', tipo: 'scelte', L: [{ t: 'Nascosti' }, { t: 'In vista' }], get: () => (this.T.segni ? 1 : 0), set: (v) => { this.T.segni = !!v; this.spegni(); this.cambia(true); } },
      { id: 'scritta', t: 'Scritta', tipo: 'scelte', L: [{ t: 'Sì' }, { t: 'No' }], get: () => (this.T.scritta ? 0 : 1), set: (v) => { this.T.scritta = !v; this.pan.incornicia(); }, se: () => !!CORNICI[this.T.cornice].testo },
    ];
  }
  tono() { return { filtro: FILTRI[this.T.filtro], k: this.T.forza, ev: this.T.ev, c: this.T.contrasto, vig: this.T.vig }; }
  info() {   // dove: il paese per la cartolina, quartiere e paese per le altre cornici e per il nome del file
    const q = this.H.luogo() || { name: 'Riviera', town: '' }, l = q.name.replace(/ \(.*\)$/, ''), c = (q.town || q.name).replace(/ \(.*\)$/, '');
    return { luogo: l.includes(c) ? l : l + ', ' + c, citta: c, quando: this.voci.find((v) => v.id === 'ora').fmt(this.ora), scritta: this.T.scritta, numero: this.numero };
  }
  // qualcosa nella scena è cambiato a camera ferma: la media riparte senza buttare quella di prima; tutto: anche ombre e luci
  cambia(tutto) { this.n = tutto ? 0 : Math.min(this.n, 7); this.pieno = false; this.fermoT = 0; if (tutto) this.H.renderer.shadowMap.needsUpdate = true; }
  rimetti() { const b = this.base; if (this.lavoro) return; Object.assign(this.T, NEUTRO); const { ora, ...c } = b; Object.assign(this.C, c); this.Dv = 0; this.ora = ora; this.fuoco = { k: 'auto' }; this.spegni(); this.cambia(true); this.sporco = true; this.pan.tutto(); }

  // ---------- comandi
  tasto(e, giu) {
    const c = e.code, k = this.kd; if (!giu) { k[c] = false; return; } if (/^Arrow|^Space$|^Enter$|^Tab$/.test(c)) e.preventDefault(); if (e.metaKey || e.ctrlKey) return; if (this.pan.usaMezzo) this.pan.usaMezzo('tasti');
    if (this.pan.scheda) { if (!e.repeat && /^(Escape|Enter|Space|KeyP|Backspace)$/.test(c)) this.pan.posa(); return; }
    if (/^Key[WASDEQZX]$|^Shift|^Arrow(Left|Right)$/.test(c)) { if (!k[c]) this.pressi = 0; k[c] = true; if (c.startsWith('Arrow') && !e.repeat) this.pan.passo(c === 'ArrowLeft' ? -1 : 1); return; } if (e.key === '+' || c === 'NumpadAdd') { k.piu = performance.now(); return; } if (e.key === '-' || c === 'NumpadSubtract') { k.meno = performance.now(); return; }
    if (c === 'ArrowUp' || c === 'ArrowDown') { this.pan.scorri(c === 'ArrowUp' ? -1 : 1); return; } if (e.repeat) return;
    if (c === 'Escape' || c === 'KeyP') this.chiudi(); else if (c === 'Space' || c === 'Enter') this.scatta(); else if (c === 'KeyH' || c === 'Tab') this.pan.nudo(!this.pan.spoglio); else if (c === 'KeyR' || c === 'Backspace') this.rimetti(); else if (c === 'KeyC') this.C.roll = 0; else if (c === 'KeyF') { this.fuoco = { k: 'auto' }; this.cambia(); this.pan.valori(); }
  }
  joypad(J, dt) {
    const p = this.pan, T = (a) => J.premuto(a); p.usaMezzo('pad'); if (p.scheda) { if (T('scatta') || T('indietro') || T('chiudi') || T('nascondi')) p.posa(); return; }
    if (T('indietro') || T('chiudi')) { this.chiudi(); return; } if (T('scatta')) this.scatta(); if (T('nascondi')) p.nudo(!p.spoglio); if (T('rimetti')) this.rimetti(); if (T('dritta')) this.C.roll = 0; if (T('vocePrec')) p.scorri(-1); if (T('voceSucc')) p.scorri(1); if (T('meno')) p.passo(-1); if (T('piu')) p.passo(1);
    this.pad = [J.lx, J.ly, J.gx, J.gy, J.forza('alza') - J.forza('abbassa'), J.forza('zoomPiu') - J.forza('zoomMeno'), (J.tenuto('piu') ? 1 : 0) - (J.tenuto('meno') ? 1 : 0)];
  }
  muovi(dt) {
    const k = this.kd, p = this.pad || [0, 0, 0, 0, 0, 0, 0], C = this.C, s = 1 - Math.exp(-9 * dt); this.pad = null; const ora = performance.now(), q = p[6] + (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0);
    if (q) { if ((this.pressi = (this.pressi || 0) + dt) > 0.32) this.pan.tieni(q, dt, Math.min(1, (this.pressi - 0.3) * 0.9)); } else this.pressi = 0;
    // la velocità cresce con la distanza: vicino si lavora di fino
    const vel = clamp(0.9 + C.D * 0.55, 1.2, 14) * (k.ShiftLeft || k.ShiftRight ? 2.6 : 1), m = [(k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + p[0], (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0) + p[4], (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) - p[1]];
    for (let i = 0; i < 3; i++) { this.v[i] += (m[i] * vel - this.v[i]) * s; if (Math.abs(this.v[i]) < 0.004) this.v[i] = 0; } const z = clamp(24 / C.mm, 0.12, 1.2); for (let i = 0; i < 2; i++) { this.gv[i] += (p[2 + i] * [-2.3, -1.6][i] * z - this.gv[i]) * (1 - Math.exp(-14 * dt)); if (Math.abs(this.gv[i]) < 0.0006) this.gv[i] = 0; }
    if (this.v[0]) this.sposta(this.v[0] * dt, 0); if (this.v[1]) this.alza(this.v[1] * dt); if (this.v[2]) this.avanti(this.v[2] * dt); if (this.gv[0] || this.gv[1]) this.gira(this.gv[0] * dt, this.gv[1] * dt);
    const zm = p[5] + (ora - (k.piu || -1e4) < 120 ? 1 : 0) - (ora - (k.meno || -1e4) < 120 ? 1 : 0); if (zm) this.zoom(Math.exp(zm * dt * 1.1)); const inc = (k.KeyX ? 1 : 0) - (k.KeyZ ? 1 : 0); if (inc) { this.inclina(inc * dt * 0.7); this.incl = true; } else if (this.incl) { this.incl = false; this.dritta(); }
  }

  // ---------- il fotogramma: camera prima del disegno, sviluppo dopo
  camera() {
    const t = performance.now(), dt = Math.min(0.05, (t - this.t) / 1000), vero = t - this.t; this.t = t; const { H, C, lente: L } = this, c = H.camera; if (!this.lavoro) { this.muovi(dt); this.pan.tempo(dt); }
    if (this.lab.misura()) { this.n = 0; this.pieno = false; this.pan.incornicia(); if (this.lavoro) { this.lavoro = null; this.lab.deciso = false; this.intera(); this.rifa = true; } }   // schermo girato a metà dello scatto: si rifà da capo
    if (!this.lavoro) this.lab.uE.value = 0.5 + 0.38 * H.DN.lamps;
    if (H.DN.hour !== this.ora) { H.DN.hour = this.ora; } if (this.dopoOra > 0) { this.dopoOra--; this.n = 0; } if (this.ora !== this.oraEra) { this.oraEra = this.ora; this.n = 0; this.pieno = false; this.fermoT = 0; this.dopoOra = 2; H.luci(this.ora); H.renderer.shadowMap.needsUpdate = true; }
    H.VOL.para.g.visible = this.prima.vela && this.T.eroe; if (H.ST.mode === 'foot') H.HERO.visible = this.T.eroe; else if (H.veicolo().two || H.veicolo().boat || H.veicolo().plane) H.HERO.visible = this.T.eroe && (this.prima.eroe || H.ST.cam === 2);
    this.assi(); const F = this.fuocoD(), fv = ORO(C.mm), r = this.T.sfoca ? Math.min(1.6, this.T.sfoca ** 1.5 * 0.034 * 2 * F * Math.tan(fv / 2)) : 0, sg = this.sg || (this.sg = new Float64Array(8)), ora = [C.x, C.y, C.z, C.yaw, C.pitch, C.roll, C.mm, c.aspect]; let mosso = false; for (let i = 0; i < 8; i++) if (Math.abs(ora[i] - sg[i]) > 1e-6) { mosso = true; sg[i] = ora[i]; }
    if (mosso) { this.n = 0; this.pieno = false; this.fermoT = 0; this.miniature = false; } else if (!this.lavoro) this.fermoT += dt; this.mosso = mosso;
    L.pos.set(C.x, C.y, C.z); L.fuoco = F; if (r !== L.raggio0) { L.raggio0 = r; L.raggio = this.stringi(r); }
    c.fov = fv * GRADI; c.up.set(0, 1, 0); c.position.copy(L.pos); c.lookAt(_c.copy(L.pos).add(_d)); if (C.roll) c.rotateZ(C.roll); if (mosso && L.raggio0) L.raggio = this.stringi(r); this.cerchi = L.raggio > 0.0008 ? L.raggio / (2 * F * Math.tan(fv / 2)) : 0; this.punti = this.cerchi ? punti(this.cerchi * this.lab.h, 144) : LISCIO;
    if (!this.lavoro) { this.lab.punta(c, L, mosso ? 0 : this.quale(this.n), this.punti); if (mosso) c.position.copy(L.pos); }
    // quanti disegni per fotogramma reggono i 60 al secondo
    if (vero < 18.5) this.agio = Math.min(1, (this.agio || 0) + 0.05); else if (vero > 24) this.agio = Math.max(0, (this.agio || 0) - 0.4);
  }
  // la lente non buca i muri: se il suo bordo ci finirebbe dentro si chiude un po'
  stringi(r) { const C = this.C; for (let k = 0; k < 4 && r > 0.03; k++) { let ok = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.pieno_(C.x + (_r.x * a + _u.x * b) * r, C.y + _u.y * b * r, C.z + (_r.z * a + _u.z * b) * r)) { ok = false; break; } if (ok) break; r *= 0.55; } return r; }
  quale(n) { return n < this.punti ? n : (n * 29) % this.punti; }   // finito il primo giro si continua a salti: chi cambia lo sfocato non vede l'immagine tornare nitida
  dopo() {
    const { lab, H } = this, r = H.renderer, c = H.camera; if (this.rifa) { this.rifa = false; if (!this.lavoro) this.scatta(true); } if (this.lavoro) { this.svolgi(); return; }
    if (!this.pieno) {
      lab.prendi(1 / Math.min(++this.n, this.punti)); if (!this.mosso) for (let k = Math.floor((this.agio || 0) * 3); k-- > 0 && this.n < this.punti;) { lab.punta(c, this.lente, this.quale(this.n), this.punti); r.shadowMap.needsUpdate = false; r.render(H.scene, c); lab.prendi(1 / ++this.n); }
      if (this.fermoT > 0.5 && !this.ombreT) { this.ombreT = 1; r.shadowMap.needsUpdate = true; } else if (this.mosso) this.ombreT = 0;   // il mondo attorno arriva a riquadri
      if (this.fermoT > 1.4 && this.n >= this.punti * 2) this.pieno = true; else if (this.n >= this.punti && this.fermoT > 1.4 && this.punti === LISCIO) this.pieno = true; this.sporco = true;
    }
    if (this.sporco || this.pan.vuoleMini(this)) { this.pan.miniature(lab, this); this.sporco = false; lab.sviluppa(this.tono(), null, lab.media, undefined, this.taglio01(), this.lati()); }
  }
  // il ritaglio della cornice in parti dello schermo (y dal basso), come lo vuole lo sviluppo
  taglio01() { const q = this.pan.foto, W = innerWidth, h = innerHeight, t = this._t || (this._t = {}); t.x = q.x / W; t.w = q.w / W; t.h = q.h / h; t.y = 1 - (q.y + q.h) / h; return t; }
  lati() { const q = this.pan.foto; return [q.w, q.h]; }

  // ---------- scatto
  scatta(ancora) {   // ancora: la stessa, più piccola, senza altri lampi
    if (this.lavoro || this.stampa) return; const { H, pan } = this, q = pan.foto, ar = q.w / q.h, C = CORNICI[this.T.cornice], P = this.prove || {}, lato = (P.lato || (H.isTouch ? ((navigator.deviceMemory || 4) < 4 ? 2560 : 3072) : 3840)) * this.tetto, area = H.isTouch ? 8.6e6 : 16e6;
    let W = ar >= 1 ? lato : lato * ar, h = W / ar; const k = Math.min(1, Math.sqrt(area / (W * h * (C.m ? 1.35 : 1)))); W = Math.round(W * k / 2) * 2; h = Math.round(h * k / 2) * 2; { const a = this.lab.adatta(W, h); W = Math.round(W * a); h = Math.round(h * a); }
    if (!ancora) { H.audio.scatto(); pan.lampo(); } pan.progresso(0.01); this.assi(); const t = { x: q.x / innerWidth, y: q.y / innerHeight, w: q.w / innerWidth, h: q.h / innerHeight };
    this.lavoro = { g: this.lab.scatta({ cam: H.camera, scena: H.scene, lente: { ...this.lente, pos: this.lente.pos.clone() }, W, H: h, taglio: t, tono: { ...this.tono() }, sfoca: this.cerchi, secondi: this.cerchi ? 6 : 2.5, punti: P.punti }), C, info: this.info(), W, h, t0: performance.now() };
  }
  svolgi() {
    const L = this.lavoro, { pan, lab } = this, gl = this.H.renderer.getContext(), sm = this.H.renderer.shadowMap; let s; sm.needsUpdate = false;
    try { if (gl.isContextLost()) throw new Error('contesto'); s = L.g.next(); } catch (e) {
      const pieno = gl.isContextLost() || e instanceof RangeError || e.message === 'tela'; this.lavoro = null; if (lab.lastra) { lab.lastra.dispose(); lab.lastra = null; } lab.deciso = false; this.intera(); pan.progresso(0); if (pieno) this.tetto *= 0.6; else console.warn('foto', e);
      pan.nota(pieno ? 'Questa era troppo grande: riprova, la faccio più piccola' : 'Questa non è riuscita: riprova'); return;
    }
    if (!s.done) pan.progresso(s.value);
    else if (s.value.piu) { this.tetto *= s.value.piu; this.lavoro = null; this.intera(); this.scatta(true); }
    else { this.lavoro = null; this.intera(); this.tetto = Math.min(1, this.tetto * 1.12); this.ultima = { ...s.value, W: L.W, H: L.h, s: (performance.now() - L.t0) / 1000 }; this.consegna(incornicia(L.C, s.value.tela, L.info), L.info); }
    this.n = 0; this.pieno = false; this.fermoT = 0; if (this.on) lab.sviluppa(this.tono(), null, lab.media, undefined, this.taglio01(), this.lati());
  }
  consegna(tela, I) {
    const nome = 'albisola-' + (I.luogo + '-' + I.quando).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + String(this.numero++).padStart(2, '0') + '.jpg';
    this.stampa = true; tela.toBlob((b) => { this.stampa = false; if (!b) { this.tetto *= 0.6; this.pan.progresso(0); this.pan.nota('Non c\'è abbastanza memoria: riprova, la faccio più piccola'); return; } this.ultima.blob = b; this.ultima.nome = nome; this.pan.progresso(0); this.pan.mostra(b, nome, tela.width, tela.height); tela.width = tela.height = 1; }, 'image/jpeg', 0.94);
  }
}
