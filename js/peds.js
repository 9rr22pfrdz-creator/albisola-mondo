// Pedoni: la gente sui marciapiedi e nelle piazze.
// Dove si cammina lo dice la griglia di js/passi.js (marciapiedi, piazze, strisce; mai isole delle rotonde, spartitraffico, autostrade).
// Ognuno ha una meta (una vetrina, la fermata, una panchina, un punto più avanti) e il percorso per arrivarci: guarda e aspetta un varco
// prima di attraversare, si scansa dagli altri, chiacchiera in gruppo, si butta di lato se un veicolo gli punta addosso.
// Spari, scoppi, botte e investimenti spaventano chi vede o sente: un sussulto, uno sguardo, poi quasi tutti scappano verso un riparo
// (il campo di fuga di js/passi.js), qualcuno si rannicchia o resta impietrito; chi vede scappare si allontana. Poi ci si calma.
// Preso a pugni scappa, oppure (chi ha carattere) si mette in guardia e risponde a pugni e calci.
// Il tipo di persone dipende dalla zona (centro, mare, periferia, collina) e dall'ora; quante dai metri di marciapiede davvero attorno,
// dalla zona e dall'ora, a blocchi di 25 m (così si distribuiscono). Nascono e spariscono solo dove nessuno guarda.
// I corpi li disegna js/gente.js: una mesh sola per tutta la folla, con ossa e mosse vere. Finché i suoi file non arrivano (o se non
// arrivano) restano quelli a blocchi, in un pugno di mesh a istanze: un segnaposto per pezzo (js/foot.js, makeHero con rig).
import * as THREE from 'three';
import { quota, speso } from './lavori.js?v=gt100';
import { makeHero } from './foot.js?v=gt100';
import { polyPush } from './car.js?v=gt100';
import { GENTE, genteReady, Folla, Anima, lookPed, lookOutfit, placeScale } from './gente.js?v=gt100';
import { manda } from './risparmi.js?v=gt100';
import { Passi, PAV, BORDO, STR, ASF, CARR, TERRA, PRATO, SAB, VIET, CHIUSO, MURO, STRETTO } from './passi.js?v=gt100';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const rr = (a, b) => a + Math.random() * (b - a);
const wpick = (o) => { let s = 0; for (const k in o) s += o[k]; let r = Math.random() * s; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; };
const ang = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------------------------------------------------------------- tipi di persone
const SKIN = { '#f2d0b1': 2, '#e8b996': 3, '#d9a37c': 3, '#c08560': 2, '#a06a45': 1.2, '#7d4f32': 0.8, '#5a3826': 0.6 };
const HAIR = { '#1b1512': 3, '#2e1f16': 3, '#4a2f1d': 2.5, '#6b4527': 1.5, '#9a7044': 1, '#c7a66a': 0.8, '#7a3b1c': 0.4 };
const GREY = ['#8e8a84', '#b3aea6', '#d6d2ca', '#e6e3dd', '#6d6964'];
const TOPS = ['#c0392b', '#2e86c1', '#27ae60', '#f1c40f', '#e67e22', '#8e44ad', '#ecf0f1', '#34495e', '#d35400', '#16a085', '#7f8c8d', '#f5f0e6', '#2c3e50', '#c2185b', '#5d8aa8', '#9b7653', '#e8d8c0', '#b0c4de'];
const JEANS = ['#2b3a55', '#3b4c6b', '#1f2a3d', '#4a5a78', '#222226', '#5a5248', '#6e6650', '#3d3d3d', '#8a7d62'];
const ELEG = ['#1e2230', '#2a2a2e', '#3a3f4a', '#232a3a', '#4a3f38', '#5a5a60', '#3b2e2a'];
const OLD = ['#8a7b66', '#6e6a62', '#9c8f7a', '#4f5a6a', '#7a5c4a', '#a89f8c', '#5a4e44', '#c8bfae', '#5f6b5a'];
const SHOES = ['#eeeeea', '#1c1c1e', '#5a3d28', '#8a8580', '#2b3140', '#c9b89a'];
const SPORT = ['#ff3b30', '#ffcc00', '#34c759', '#00a3ff', '#ff2d92', '#ff9500', '#ffffff', '#5856d6'];
const SWIM = ['#d7263d', '#1b998b', '#2e294e', '#f46036', '#c5d86d', '#0f4c81', '#ff8fab', '#111111'];
const DARK = ['#1c1c1e', '#2a2a2e', '#3b2f4a', '#1f2a3d', '#4a1f2a', '#2e3b2e', '#3a3a3a'];
const BAGS = ['#5a3d28', '#1c1c1e', '#8a2a2a', '#c9b89a', '#2b3140', '#6b5a8a', '#d8cfc0'];

// ogni tipo: colori dei pezzi, accessori, passo, corporatura
function person(type, sex) {
  const f = sex === 'f', skin = wpick(SKIN), P = { skin, hair: wpick(HAIR), shoe: rnd(SHOES), bagC: rnd(BAGS), capC: rnd(TOPS) }, X = {};
  let v = rr(1.15, 1.45), stoop = 0, old = false;
  const top = (c) => { P.shirt = c; P.sleeve = c; P.fore = Math.random() < 0.55 ? skin : c; };
  const legs = (c) => { P.pants = c; P.thigh = c; P.shin = c; };
  const skirt = (c, tights) => { X.skirt = 1; P.skirtC = c; P.pants = c; P.thigh = tights || skin; P.shin = tights || skin; };
  switch (type) {
    case 'elegant': top(rnd(ELEG)); P.fore = P.shirt; legs(f && Math.random() < 0.3 ? rnd(ELEG) : P.shirt); P.shoe = rnd(['#1c1c1e', '#3b2618', '#1c1c1e']);
      if (f && Math.random() < 0.5) skirt(P.shirt, Math.random() < 0.6 ? '#2a2426' : null); if (Math.random() < (f ? 0.6 : 0.25)) X.bag = 1; P.bagC = rnd(['#1c1c1e', '#3b2618', '#5a3d28']); break;
    case 'elderly': old = true; P.hair = rnd(GREY); top(rnd(OLD)); P.fore = P.shirt; legs(rnd(OLD.concat(['#4a4a4e', '#2b3140']))); P.shoe = rnd(['#3b2618', '#1c1c1e', '#6e6a62']);
      v = rr(0.75, 1.05); stoop = rr(0.06, 0.2); if (f && Math.random() < 0.55) skirt(rnd(OLD.concat(ELEG)), '#c8b0a0'); if (Math.random() < 0.45) X.bag = 1; if (!f && Math.random() < 0.3) { X.cap = 1; P.capC = rnd(['#4a4a4e', '#5a4e44', '#3a3f4a']); } break;
    case 'student': top(rnd(TOPS)); legs(rnd(JEANS)); P.shoe = rnd(['#eeeeea', '#1c1c1e', '#eeeeea']); if (Math.random() < 0.75) X.pack = 1; P.bagC = rnd(TOPS.concat(BAGS)); v = rr(1.3, 1.6);
      if (f && Math.random() < 0.25) skirt(rnd(JEANS.concat(DARK))); break;
    case 'tourist': top(rnd(['#ffffff', '#f5f0e6', '#b0c4de', '#ffd8b0', '#c8e6c9', '#f8bbd0', '#e8d8c0', '#87ceeb'])); P.fore = skin;
      P.pants = rnd(['#c9b89a', '#8a7d62', '#ffffff', '#3b4c6b', '#6b7b5a']); P.thigh = P.pants; P.shin = skin; P.shoe = rnd(['#eeeeea', '#c9b89a', '#5a3d28']);
      if (Math.random() < 0.45) X.cap = 1; P.capC = rnd(['#ffffff', '#f5e6c8', '#c0392b', '#2e86c1', '#e8d8c0']); if (Math.random() < 0.35) X.pack = 1; else if (Math.random() < 0.3) X.bag = 1; v = rr(0.95, 1.25); break;
    case 'jogger': top(rnd(SPORT)); P.sleeve = Math.random() < 0.5 ? skin : P.shirt; P.fore = skin; P.pants = rnd(['#1c1c1e', '#2a2a2e', '#2b3a55', P.shirt]); P.thigh = P.pants; P.shin = skin;
      P.shoe = rnd(['#ffffff', '#eeeeea'].concat(SPORT)); if (Math.random() < 0.2) X.cap = 1; P.capC = rnd(SPORT); v = rr(2.6, 3.3); break;
    case 'beach': P.fore = skin; P.sleeve = skin; P.thigh = skin; P.shin = skin; P.pants = rnd(SWIM); P.shoe = rnd(SWIM.concat(['#222222', '#eeeeea']));
      P.shirt = f ? rnd(SWIM) : Math.random() < 0.7 ? skin : rnd(TOPS); if (f && Math.random() < 0.4) { P.shirt = rnd(['#ffffff', '#f8bbd0', '#87ceeb', '#ffd8b0']); P.sleeve = P.shirt; }
      if (Math.random() < 0.35) X.bag = 1; P.bagC = rnd(SWIM.concat(['#f5e6c8'])); if (Math.random() < 0.25) X.cap = 1; P.capC = rnd(['#ffffff', '#f5e6c8', '#ffcc00']); v = rr(0.9, 1.2); break;
    case 'worker': top(rnd(['#e87722', '#f2c200', '#2f4f7f', '#3a4a3a', '#2f4f7f', '#6e6a62'])); legs(rnd(['#2f4f7f', '#3a3a3a', '#4a4a3a', '#2b3140'])); P.shoe = rnd(['#3a2a1e', '#2a2a2a']);
      if (Math.random() < 0.3) { X.cap = 1; P.capC = rnd(['#2f4f7f', '#e87722', '#3a3a3a']); } v = rr(1.15, 1.4); break;
    case 'night': top(Math.random() < 0.7 ? rnd(DARK) : rnd(TOPS)); legs(rnd(JEANS.slice(0, 5).concat(DARK))); P.shoe = rnd(['#eeeeea', '#1c1c1e', '#eeeeea', '#5a3d28']);
      if (f && Math.random() < 0.35) skirt(rnd(DARK), Math.random() < 0.5 ? '#2a2426' : null); if (Math.random() < 0.2) X.bag = 1; v = rr(1.1, 1.45); break;
    case 'hiker': top(rnd(['#6b8e23', '#8b4513', '#556b2f', '#cd853f', '#2e86c1', '#c0392b'])); legs(rnd(['#8a7d62', '#556b2f', '#5a5248', '#3d3d3d'])); P.shoe = rnd(['#5a3d28', '#3b2618']);
      if (Math.random() < 0.8) X.pack = 1; P.bagC = rnd(['#c0392b', '#2e86c1', '#556b2f', '#e67e22']); if (Math.random() < 0.4) { X.cap = 1; P.capC = rnd(['#c9b89a', '#556b2f', '#e8d8c0']); } v = rr(1.1, 1.3); break;
    case 'lucciola': top(rnd(['#d81b60', '#8e24aa', '#c62828', '#f5f5f5', '#1c1c1e', '#ec407a', '#ffb300'])); P.fore = skin; P.sleeve = Math.random() < 0.6 ? skin : P.shirt;
      skirt(rnd(['#1c1c1e', '#c62828', '#4a148c', '#d81b60', '#f5f5f5']), Math.random() < 0.6 ? '#1c1416' : null); P.shoe = rnd(['#1c1c1e', '#c62828', '#f5f5f5']);
      if (Math.random() < 0.7) X.bag = 1; P.bagC = rnd(['#1c1c1e', '#d81b60', '#f5f5f5', '#ffb300']); v = rr(0.95, 1.15); break;
    case 'medic': top(rnd(['#ff8a24', '#ff8f2a', '#fd8420'])); P.fore = P.shirt; legs(rnd(['#f2741e', '#ee6f1c'])); P.shoe = '#1c1c1e'; P.hair = rnd(['#1b1512', '#2e1f16', '#4a2f1d', '#6b4527']); v = rr(1.3, 1.45); break;   // soccorritori (js/rescue.js), solo su chiamata
    default: top(rnd(TOPS)); legs(rnd(JEANS)); if (f && Math.random() < 0.3) skirt(rnd(JEANS.concat(TOPS)), Math.random() < 0.3 ? '#2a2426' : null); if (Math.random() < (f ? 0.4 : 0.1)) X.bag = 1; if (!f && Math.random() < 0.15) X.cap = 1;
  }
  if (f && !old && Math.random() < (type === 'medic' ? 0.2 : 0.65)) X.hairL = 1; else if (f && old && Math.random() < 0.15) X.hairL = 1;
  if (!f && Math.random() < (old ? 0.35 : 0.08)) P.hair = skin;   // calvo
  if (X.cap) X.brim = 1;
  const h = f ? rr(0.91, 1.0) : rr(0.97, 1.07);
  return { P, X, v, stoop, h, wd: f ? rr(0.86, 0.95) : rr(0.98, 1.12), belly: f ? rr(0.95, 1.1) : old ? rr(1.05, 1.4) : rr(0.95, 1.3), hipW: f ? rr(1.04, 1.15) : 1 };
}

// chi c'è in giro: zona e fascia oraria
const MIX = {
  centro: { day: { casual: 4, elegant: 2, elderly: 2.5, student: 1.5, tourist: 1 }, eve: { casual: 4, elegant: 1.5, elderly: 0.8, student: 1.5, night: 2 }, night: { night: 4, casual: 1.5, worker: 0.5 } },
  mare: { day: { casual: 2.5, tourist: 2, elderly: 2, jogger: 1.2, beach: 2.5 }, eve: { casual: 3, tourist: 1.5, elderly: 1, jogger: 1.5, night: 1.5 }, night: { night: 3, casual: 1, jogger: 0.3 } },
  periferia: { day: { casual: 4, worker: 2, elderly: 2, student: 1 }, eve: { casual: 3, worker: 1, elderly: 0.8, night: 1.5 }, night: { night: 2.5, casual: 1, worker: 1 } },
  collina: { day: { casual: 2, elderly: 2, hiker: 2, worker: 1 }, eve: { casual: 2, elderly: 1, hiker: 0.5 }, night: { casual: 1, night: 0.5 } },
};
const DENS = { centro: 0.013, mare: 0.012, periferia: 0.0075, collina: 0.005 };   // persone per m² di pavimentazione
const band = (h) => (h >= 7 && h < 20.5 ? 'day' : h >= 20.5 && h < 23.5 ? 'eve' : 'night');
const timeK = (h) => (h < 1 ? 0.3 : h < 5.5 ? 0.1 : h < 7 ? 0.35 : h < 8.5 ? 0.7 : h < 21 ? 1 : h < 22.5 ? 0.75 : 0.5);

// ---------------------------------------------------------------- la folla
// soldi in tasca (lasciati a terra da chi resta steso)
const CASH = { elegant: [20, 80], tourist: [10, 60], elderly: [5, 40], beach: [0, 12], jogger: [0, 8], student: [2, 20], hiker: [5, 25] };
const UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const R = 0.3, DIRS = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6, Math.PI];
const SCANSI = [0, -0.3, 0.3, -0.65, 0.65, -1.1, 1.1, -1.7, 1.7];   // scarti provati per scansare la gente: prima a destra
const PENA = []; PENA[CHIUSO] = PENA[MURO] = 6; PENA[PAV] = 0; PENA[BORDO] = 0.15; PENA[STR] = 0.3; PENA[ASF] = 0.7; PENA[SAB] = 0.4; PENA[TERRA] = 1; PENA[PRATO] = 1.6; PENA[CARR] = 3; PENA[VIET] = 4;
const _d = { x: 0, z: 0, f: 0 }, _L = [], _B = [], VIEW = 85;   // VIEW: oltre questa distanza nascere o sparire in piena vista non si nota
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class Crowd {
  constructor(scene, world, q = 'mid') {
    this.scene = scene; this.world = world;
    this.MAX = this.MAX0 = q === 'low' ? 18 : q === 'high' ? 60 : 40; this.SEATS = q === 'low' ? 4 : q === 'high' ? 12 : 8; const ALL = this.MAX + this.SEATS;   // SEATS: posti in più per chi guida le auto vicine (js/drivers.js)
    this.peds = []; this.slots = new Array(ALL).fill(null); this.boxes = []; this.fill = true; this.fillT = 0; this.spawnT = 0; this.n = 0; this.now = 0;
    this.passi = new Passi(world); this.blo = []; this.bloT = 0; this.vuole = 0; this.target = 0; this.vx = this.vz = 0; this.aimT = 0; this.nf = 0;   // quanta gente ci sta attorno, a blocchi (censo)
    this.lx = undefined; this.lz = undefined; this.frame = 0; this.grid = new Map(); this.onRoad = []; this.crossers = [];
    // mesh a istanze: una per pezzo del corpo
    const tpl = makeHero({}, true); this.tpl = tpl;
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' }), mat2 = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    this.meshes = tpl.parts.map((p) => {
      const m = new THREE.InstancedMesh(p.userData.g, p.userData.s === 'skirtC' ? mat2 : mat, ALL);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = m.matrixAutoUpdate = false; m.count = 0;
      for (let i = 0; i < ALL; i++) m.setMatrixAt(i, ZERO);
      m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m); return m;
    });
    const X = tpl.J.x; this.opt = {}; for (const k in X) this.opt[k] = tpl.parts.indexOf(X[k]);
    this._c = new THREE.Color(); this.used = 0; this.rigs = [];
    // eventi per il gioco (urti, urla, soldi raccolti, spintoni), soldi a terra, macchie di sangue
    this.events = []; this.urla = []; this.cash = []; this.blood = []; this.scrCD = 0; this.alive = 0;
    this.MAXL = q === 'low' ? 1 : q === 'high' ? 3 : 2; this.postT = 0; this.rider = null;   // lucciole: quante al massimo, chi è in auto col giocatore
    this.cashM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.06, 0.15), new THREE.MeshLambertMaterial({ color: '#43a047', emissive: '#1b5e20' }), 24);
    this.bloodM = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: '#4a0707', transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 32);
    for (const m of [this.cashM, this.bloodM]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = m.matrixAutoUpdate = m.visible = false; m.count = 0; scene.add(m); }
    this.bloodM.renderOrder = 1; this.cashM.castShadow = true;
    this.fo = null; this.salti = this.nudi = 0; genteReady(() => this.modern());
  }
  // arrivano i corpi nuovi: una mesh sola al posto di quelle a blocchi, anche per chi è già in strada
  modern() {
    this.fo = new Folla(this.slots.length, { lod: this.MAX < 20 ? [8, 22] : this.MAX < 50 ? [11, 28] : [14, 34] }); this.an = this.slots.map(() => new Anima()); this.scene.add(this.fo);
    for (const m of this.meshes) { m.visible = false; m.count = 0; }
    this.wait = []; for (const p of this.peds) this.body(p, true);
  }
  // il corpo di chi nasce si veste un po' per volta (drawNew): chi nasce lontano non pesa tutto su un fotogramma
  body(p, now = false) {
    const S = this.fo.slot[p.i]; if (!now) { S.on = false; p.look = null; if (!this.wait.includes(p)) this.wait.push(p); return; }
    const k = this.wait.indexOf(p); if (k >= 0) this.wait.splice(k, 1);
    const L = p.look || (p.look = p.out ? lookOutfit(p.look0 = lookPed(p.type, p.sex, p.dress.P, p.dress.X), ...p.out) : lookPed(p.type, p.sex, p.dress.P, p.dress.X)), A = p.an = this.an[p.i]; this.fo.dress(p.i, L);
    A.reset(GENTE.D.S[L.s].B[L.b], placeScale(p.sex, p.h), L.s, L.b === 3); A.tel = !!L.phone; p.anT = 0;
  }
  // ---- nascita
  spawnGroup(x, z, zone, hour, fill, C = null) {
    const W = this.world, mix = MIX[zone][band(hour)];
    const type = wpick(mix), n = type === 'jogger' ? 1 : Math.random() < 0.55 ? 1 : Math.random() < 0.7 ? 2 : 3;
    const talk = n > 1 && Math.random() < 0.22, a0 = Math.random() * Math.PI * 2, pref = Math.random() * Math.PI * 2;
    let lead = null; const made = [];
    for (let k = 0; k < n; k++) {
      let px = x, pz = z;
      if (k) { const aa = a0 + k * 2.1; px = x + Math.sin(aa) * 0.75; pz = z + Math.cos(aa) * 0.75; if (this.passi.classe(px, pz) !== PAV || (C && !fill && this.visto(C, px, pz))) continue; }   // neanche il compagno spunta da dietro l'angolo (gt60)
      const p = this.add(px, pz, k && Math.random() < 0.75 ? type : wpick(mix), Math.random() < (type === 'worker' ? 0.15 : 0.5) ? 'f' : 'm');
      if (!p) break;
      p.pref = pref; made.push(p);
      if (talk) { p.mode = 'talk'; p.t = rr(8, 30); p.talk = true; }
      if (k && lead) { p.lead = lead; p.side = k === 1 ? 0.62 : -0.62; p.back = k === 2 ? 0.25 : 0; p.vt = lead.vt; p.v0 = lead.v0; }
      else lead = p;
    }
    if (talk && made.length > 1) { let cx = 0, cz = 0; for (const p of made) { cx += p.x; cz += p.z; } cx /= made.length; cz /= made.length; for (const p of made) p.a = p.ta = Math.atan2(cx - p.x, cz - p.z); }
    return made.length;
  }
  // quanta gente ci sta: blocchi di 25 m entro una settantina di metri (alla guida un po' più avanti), con i metri di marciapiede e la zona
  censo(C, sp) {
    const W = this.world, T = W.TILE, k = Math.min(45, sp * 2.5) / (sp || 1), cx = C.x + this.vx * k, cz = C.z + this.vz * k, R0 = 74, L = this.blo, hk = timeK(C.hour); L.length = 0; let tot = 0; this.bcx = cx; this.bcz = cz;
    for (let i = Math.floor((cx - R0 - W.x0) / 25); i <= Math.floor((cx + R0 - W.x0) / 25); i++) for (let j = Math.floor((cz - R0 - W.z0) / 25); j <= Math.floor((cz + R0 - W.z0) / 25); j++) {
      const t = W.tiles.get((i >> 3) + '_' + (j >> 3)); if (!t || !t.pg) continue; const q = (j & 7) * 8 + (i & 7), a = t.pa[q]; if (a < 4) continue;
      const x = W.x0 + (i + 0.5) * 25, z = W.z0 + (j + 0.5) * 25, d = Math.hypot(x - cx, z - cz); if (d > R0 + 6) continue;
      let zn = t.pz[q]; if (!zn) { zn = W.zoneAt(x, z); if (t.zk !== undefined || zn === 'mare') t.pz[q] = zn; }
      const w = Math.min(a, 330) * DENS[zn] * hk * clamp((R0 + 12 - d) / 24, 0.25, 1) * (d < 45 ? 1.35 : 0.9); L.push({ x: x - 12.5, z: z - 12.5, w, n: 0, zn }); tot += w;   // oltre 330 m² è una piazza: non serve riempirla; vicino al giocatore un po' di più, è lì che si vede
    }
    this.vuole = tot; const F = tot > 0 ? Math.min(1, this.target / tot) : 0;
    for (const b of L) { b.w *= F; b.n = 0; } for (const p of this.peds) if (!p.held && !p.dead) for (const b of L) if (p.x >= b.x && p.x < b.x + 25 && p.z >= b.z && p.z < b.z + 25) { b.n++; break; }
  }
  // uno (o un gruppetto) nel blocco a cui manca più gente, dove nessuno vede
  nasci(C, B) {
    const L = this.blo, PS = this.passi, W = this.world; let s = 0; for (const b of L) s += Math.max(0.02, b.w - b.n); let r = Math.random() * s, b = L[0]; for (const q of L) { r -= Math.max(0.02, q.w - q.n); if (r <= 0) { b = q; break; } }
    for (let k = 0; k < 6; k++) {
      const x = b.x + Math.random() * 25, z = b.z + Math.random() * 25; if (PS.cella(PS.gx(x), PS.gz(z)) !== PAV) continue;
      const d = (x - C.x) ** 2 + (z - C.z) ** 2; if (d < (this.fill ? 64 : 324) || (!this.svelto && d > 80 * 80) || (!this.fill && this.visto(C, x, z)) || Math.abs(W.suolo(x, z) - C.y) > 30) continue;
      if (this.near(x, z, 1.2, null)) continue; let busy = false; for (const q of B) if ((q.x - x) ** 2 + (q.z - z) ** 2 < 9) { busy = true; break; } if (busy) continue;
      const n = this.spawnGroup(x, z, b.zn, C.hour, this.fill, C); this.alive += n; b.n += n; return;
    }
  }
  add(x, z, type, sex) {
    const i = this.slots.indexOf(null); if (i < 0) return null;
    const W = this.world, y = W.suolo(x, z);
    const D = person(type, sex);
    const p = { i, type, sex, x, z, y, a: Math.random() * Math.PI * 2, ta: 0, speed: 0, ph: Math.random() * 6, ground: true, swim: false, vy: 0, stun: 0, idleT: Math.random() * 9,
      stoop: D.stoop, talk: false, v0: D.v, vt: D.v, mode: 'walk', t: 0, steerT: Math.random() * 0.3, cache: [], cx: 1e9, cz: 1e9, ct: 0, pref: Math.random() * 6.28,
      stuck: 0, via: null, vk: 1, chiesto: false, aT: 0, ko: 0, meta: null, lato: rr(-0.45, 0.45), dp: 1e9, dT: 0, ansia: 0, gen: 0, corsa: 0, dopo: '', solo: false, hop: 0, hv: 0, lead: null, side: 0, back: 0, rig: null, h: D.h, gone: false, tb: null,
      hp: type === 'elderly' ? 70 : type === 'jogger' ? 115 : 100, rag: false, dead: false, limp: false, cower: false, hitCD: 0, hitP: false, rx: 0, by: 0, vx: 0, vz: 0, wr: 0, fx: 0, fz: 0, fv: 4,
      tough: sex === 'm' && Math.random() < (type === 'worker' || type === 'night' ? 0.55 : type === 'casual' ? 0.15 : 0), cash: Math.round(rr(...(CASH[type] || [5, 35]))),
      atk: null, atkCD: 0, atkN: 0, guard: 0, flinch: 0, foe: false };
    p.ta = p.a;
    p.rig = this.rigs[i] || (this.rigs[i] = makeHero({}, true));   // ogni posto ha il suo scheletro, riusato
    const J = p.rig.J; J.chestM.scale.set(D.wd, 1, D.belly); J.hipM.scale.set(D.hipW, 1, 1); p.rig.group.scale.setScalar(D.h);
    // colori e accessori
    p.mask = new Uint8Array(this.meshes.length).fill(1);
    for (const k in this.opt) p.mask[this.opt[k]] = D.X[k] ? 1 : 0;
    const parts = this.tpl.parts;
    for (let q = 0; q < parts.length; q++) {
      const s = parts[q].userData.s, c = D.P[s] || D.P.shirt || '#888888';
      this._c.set(c); this.meshes[q].setColorAt(i, this._c); this.meshes[q].instanceColor.needsUpdate = true;
    }
    this.slots[i] = p; this.peds.push(p); this.used = Math.max(this.used, i + 1);
    p.dress = D; if (this.fo) this.body(p);
    return p;
  }
  // altri vestiti per chi c'è già: P colori per pezzo (come person: shirt, sleeve, fore, pants, thigh, shin, shoe, hair, helmC…),
  // X accessori (1 c'è, 0 no; quelli non nominati restano come sono). Il motociclista che cade dalla moto, per esempio
  outfit(p, P, X = {}) {
    const parts = this.tpl.parts; p.out = [P, X];   // (se i corpi nuovi arrivano dopo, si rivestono così: body)
    for (let q = 0; q < parts.length; q++) { const c = P[parts[q].userData.s]; if (!c) continue; this._c.set(c); this.meshes[q].setColorAt(p.i, this._c); this.meshes[q].instanceColor.needsUpdate = true; }
    for (const k in X) if (this.opt[k] !== undefined) p.mask[this.opt[k]] = X[k] ? 1 : 0;
    if (X.hair !== undefined) p.mask[parts.indexOf(this.tpl.J.hair)] = X.hair ? 1 : 0;
    if (GENTE.ready) { p.look = lookOutfit(p.look0 = p.look0 || p.look || lookPed(p.type, p.sex, p.dress.P, p.dress.X), P, X); if (this.fo) this.body(p, true); }
  }
  // come add, ma se i posti sono pieni libera quello del vivo più lontano (mai chi è tenuto, p.keep)
  addForced(x, z, type, sex, C) {
    let p = this.add(x, z, type, sex); if (p) return p;
    let far = null, fd = -1; for (const q of this.peds) { if (q.keep || q.inCar) continue; const d = (q.x - x) ** 2 + (q.z - z) ** 2 + (q.dead ? 1e6 : 0) + (C && C.cam && !this.inView(C.cam, q.x, q.z) ? 1e5 : 0); if (d > fd) { fd = d; far = q; } }
    if (!far) return null; this.remove(far); return this.add(x, z, type, sex);
  }
  remove(p) {
    if (p.fis) this.corpi.via(p);
    p.gone = true; this.slots[p.i] = null; if (this.fo) this.fo.slot[p.i].on = false; for (const m of this.meshes) { m.setMatrixAt(p.i, ZERO); m.instanceMatrix.needsUpdate = true; }
    const k = this.peds.indexOf(p); if (k >= 0) this.peds.splice(k, 1);
    for (const q of this.peds) if (q.lead === p) { q.lead = null; q.mode = q.mode === 'talk' ? 'talk' : 'walk'; }
  }
  clear() { for (const p of this.peds.slice()) if (!p.inCar) this.remove(p); this.fill = true; this.fillT = 0; this.bloT = 0; this.cash.length = 0; this.blood.length = 0; }

  // ---- dove si può stare
  // quanto è buono un punto: 1 marciapiede … -3 chiuso; senza griglia (appena arrivati) si legge la mappa
  pv(x, z) { const k = this.passi.classe(x, z); if (k >= 0) return 1 - PENA[k] * 0.7; const g = this.world.paveAt(x, z); return g < 0 ? -3 : g < 0.42 ? -2.5 : clamp((g - 0.5) * 4, -1, 1); }
  colliders(p) {
    if (Math.abs(p.x - p.cx) + Math.abs(p.z - p.cz) < 1.5 && p.ct > 0) return p.cache;
    p.cx = p.x; p.cz = p.z; p.ct = 2;
    const L = this.world.nearColliders(p.x, p.z, 3.5, []), out = p.cache; out.length = 0;
    for (const c of L) {
      if (c.veh) continue;
      if (c.r) { if (c.y1 !== undefined && c.y1 < p.y + 0.3) continue; if (c.y0 !== undefined && c.y0 > p.y + 2.0) continue; }
      else if (c.c) { if (c.b && c.b.dead) continue; if (c.y1 !== undefined && c.y1 < p.y + 0.3) continue; }
      else if (c.seg) { if (p.y > c.y + 2.5 || p.y < c.y - 2.3) continue; if (c.w && c.w.dead) continue; }
      out.push(c);
    }
    return out;
  }
  blocked(p, x, z) {
    for (const c of p.cache) {
      if (c.c) { const dx = x - c.c[0], dz = z - c.c[1], m = R + Math.min(c.c[2], 1.2) + 0.1; if (dx * dx + dz * dz < m * m) return true; }
      else if (c.r) { if (polyPush(x, z, 0.05, c.r)) return true; }
      else if (c.seg) { const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / L2, 0, 1); if ((x - s[0] - dx * t) ** 2 + (z - s[1] - dz * t) ** 2 < 0.2) return true; }
    }
    return false;
  }
  pushOut(p, nx, nz) {
    for (const c of p.cache) {
      if (c.r) { const r = polyPush(nx, nz, R, c.r); if (r) { nx += r[0] * r[2]; nz += r[1] * r[2]; } }
      else if (c.c) { const dx = nx - c.c[0], dz = nz - c.c[1], d = Math.hypot(dx, dz) || 1e-3, m = R + Math.min(c.c[2], 1.2); if (d < m) { nx += dx / d * (m - d); nz += dz / d * (m - d); } }
      else if (c.seg) {
        const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, t = clamp(((nx - s[0]) * dx + (nz - s[1]) * dz) / L2, 0, 1);
        const px = s[0] + dx * t, pz = s[1] + dz * t, ex = nx - px, ez = nz - pz, d = Math.hypot(ex, ez) || 1e-3, m = R + 0.08;
        if (d < m) { const side = (p.x - px) * ex + (p.z - pz) * ez; if (side >= 0) { nx += ex / d * (m - d); nz += ez / d * (m - d); } else { nx -= ex / d * (m + d); nz -= ez / d * (m + d); } }
      }
    }
    return [nx, nz];
  }
  // ---- senza un percorso (la griglia manca, o da qui non si arriva da nessuna parte): la direzione più buona davanti, senza svolte brusche
  steer(p) {
    let best = -1e9, ba = p.a;
    for (const d of DIRS) {
      const a = p.a + d, sx = Math.sin(a), sz = Math.cos(a);
      let s = 1.6 * this.pv(p.x + sx * 1.2, p.z + sz * 1.2) + 1.2 * this.pv(p.x + sx * 2.6, p.z + sz * 2.6) + 0.7 * this.pv(p.x + sx * 4.5, p.z + sz * 4.5) + 1.1 * Math.cos(d);
      if (this.blocked(p, p.x + sx * 0.9, p.z + sz * 0.9)) s -= 2.2;
      const q = this.near(p.x + sx * 1.1, p.z + sz * 1.1, 0.7, p); if (q && q !== p.lead) s -= 1.2;
      if (s > best) { best = s; ba = a; }
    }
    p.ta = ba;
  }
  // verso ta, scansando gente, pali, auto ferme e quello che non si calpesta; p.frena: quanto rallentare se non c'è posto
  evita(p, ta, corre = false) {
    const PS = this.passi, v = Math.max(p.speed, 0.8), L = _L, B = _B, G = this.grid, ci = Math.floor(p.x / 4), cj = Math.floor(p.z / 4), far = corre ? 16 : 7, r = corre ? 1.5 : 1; L.length = B.length = 0;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const M = G.get(i * 100003 + j); if (M) for (const q of M) if (q !== p && q.lead !== p && p.lead !== q && L.length < 7 && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < far) L.push(q); }
    for (const b of this.boxes) if (b.sp < 1.2 && Math.abs(b.x - p.x) < 7 && Math.abs(b.z - p.z) < 7 && Math.abs(b.y - p.y) < 2.5) B.push(b);
    const str = PS.cella(PS.gx(p.x), PS.gz(p.z)) & STRETTO; let best = 1e9, ba = ta;
    for (const o of SCANSI) {
      const a = ta + o, sx = Math.sin(a), sz = Math.cos(a), k = PS.cella(PS.gx(p.x + sx * r), PS.gz(p.z + sz * r)); let s = Math.abs(o) * 1.1 + 0.3 * Math.abs(ang(a - p.a));
      if (k >= 0) { const c = k & 15; s += c === CHIUSO || c === MURO ? 6 : PENA[c] * (corre ? 0.3 : 1); } if (s > best) continue;
      if ((str || k & STRETTO) && (this.blocked(p, p.x + sx * 0.7, p.z + sz * 0.7) || (corre && this.blocked(p, p.x + sx * 1.3, p.z + sz * 1.3)))) s += 5;
      for (const q of L) {
        const rx = q.x - p.x, rz = q.z - p.z, qa = q.a || 0, qs = q.speed || 0, wx = sx * v - Math.sin(qa) * qs, wz = sz * v - Math.cos(qa) * qs, t = clamp((rx * wx + rz * wz) / (wx * wx + wz * wz || 1), 0, 1.6), d = Math.hypot(rx - wx * t, rz - wz * t);
        if (d < 0.72) s += (0.72 - d) * 5 * (1 - t / 2.4);
      }
      for (const b of B) { const c = Math.cos(b.yaw), e = Math.sin(b.yaw); for (const m of [r * 0.6, r * 1.4]) { const dx = p.x + sx * m - b.x, dz = p.z + sz * m - b.z; if (Math.abs(dx * e + dz * c) < b.L / 2 + 0.42 && Math.abs(dx * c - dz * e) < b.W / 2 + 0.42) { s += 4; break; } } }
      if (s < best) { best = s; ba = a; if (s < 0.08) break; }
    }
    p.frena = best > 3.4 ? 0.35 : 1; return ba;
  }
  // ---- una meta: una vetrina, una fermata, una panchina o un punto più avanti lungo la strada che si sta facendo; mai tornare subito indietro
  scegli(p, C) {
    const PS = this.passi, qui = PS.classe(p.x, p.z);
    if (qui === CARR || qui === VIET || qui === PRATO || qui === STR) {   // finito dove non si sta: prima cosa, tornare sul marciapiede
      const r = PS.riva(p.x, p.z); if (r) { p.meta = { x: r.x, z: r.z, k: 'riva' }; p.via = [{ x: p.x, z: p.z, att: null }, { x: r.x, z: r.z, att: null }]; p.vk = 1; p.dp = 1e9; p.dT = 0; p.steerT = 0; return; }
    }
    const T = this.world.tileAt(p.x, p.z), P = T && T.pm, jog = p.type === 'jogger', dir = p.pref; let best = null, bs = -1e9;
    for (let n = 0; n < 10; n++) {
      let m = null;
      if (!jog && P && P.length && n < 5 && Math.random() < 0.55) {
        const q = P[Math.floor(Math.random() * P.length)], d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < 9 || d > 80 || q[4] > this.now) continue;
        if (q[3] === 'vetrina') { if (PS.classe(q[0], q[1]) === PAV) m = { x: q[0], z: q[1], a: q[2], k: q[3], q }; }
        else for (let e = 0; e < 5 && !m; e++) { const a = Math.random() * 6.28, x = q[0] + Math.sin(a) * 1.4, z = q[1] + Math.cos(a) * 1.4; if (PS.classe(x, z) === PAV) m = { x, z, a: q[2], k: q[3], q }; }
      } else {
        const a = dir + (Math.random() - 0.5) * (n < 6 ? 2 : 5), r = jog ? rr(45, 95) : rr(24, 75), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, k = PS.cella(PS.gx(x), PS.gz(z));
        if (k === PAV || (k === SAB && p.type === 'beach') || ((k === ASF || k === BORDO) && n > 7)) m = { x, z, a, k: 'punto', sosta: !jog && Math.random() < 0.22 };
      }
      if (!m || (p.ansia > 0.3 && p.ko < 2 && Math.hypot(m.x - p.fx, m.z - p.fz) < Math.hypot(p.x - p.fx, p.z - p.fz) - 4)) continue; const to = Math.atan2(m.x - p.x, m.z - p.z), D = Math.hypot(m.x - C.x, m.z - C.z);
      let s = 1.5 * Math.cos(to - dir) + Math.random() * 0.7 - Math.max(0, D - 70) * 0.05; if (p.ansia > 0.2) s += 1.6 * p.ansia * Math.cos(to - Math.atan2(p.x - p.fx, p.z - p.fz));
      if (s + 0.4 < bs) continue; const rt = PS.retta(p.x, p.z, m.x, m.z); m.rt = rt; if (rt > 1e6 && (p.ko || this.svelto) && best) continue; s -= rt < 1e6 ? clamp((rt / Math.hypot(m.x - p.x, m.z - p.z) - 1.3) * 0.5, 0, 1.2) * (this.svelto ? 3 : 1) : 1.3;   // meglio dove si va dritti: dietro i palazzi e oltre la strada ogni tanto
      if (s > bs) { bs = s; best = m; }
    }
    if (!best) { p.ko++; p.pref += rr(1, 2.4); p.aT = rr(0.3, 0.8); return; }
    p.chiesto = true; const d = Math.hypot(best.x - p.x, best.z - p.z), d2C = (p.x - C.x) ** 2 + (p.z - C.z) ** 2;
    const fatto = (v) => {
      p.chiesto = false; if (p.mode !== 'walk' && p.mode !== 'idle' && p.mode !== 'talk') return;
      if (v && p.ansia > 0.3 && p.ko < 3) { const d0 = Math.min(28, Math.hypot(p.x - p.fx, p.z - p.fz) - 2); for (let k = 1; v && k < v.length; k++) { const a = v[k - 1], b = v[k], ex = b.x - a.x, ez = b.z - a.z, u = clamp(((p.fx - a.x) * ex + (p.fz - a.z) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (Math.hypot(a.x + ex * u - p.fx, a.z + ez * u - p.fz) < d0) v = null; } }   // non si ripassa davanti a chi sparava
      if (!v) { if (best.q) best.q[4] = this.now + 40; p.ko++; p.aT = rr(0.1, 0.4); p.pref += rr(0.8, 2.2); return; }   // non ci si arriva, o è un giro assurdo: un'altra
      p.ko = 0; p.meta = best; p.via = v; p.vk = 1; p.dp = 1e9; p.dT = 0; p.steerT = 0;
    };
    if (best.rt < 1.3 * d + 1) fatto([{ x: p.x, z: p.z, att: null }, { x: best.x, z: best.z, att: null }]); else if (this.svelto && p.ko < 2 && d2C > 900) { p.chiesto = false; p.ko++; p.aT = rr(0.4, 1); p.pref += rr(1, 2.4); } else PS.chiedi(p, best, fatto);   // la via è dritta e libera: niente ricerca; alla guida la gente si vede per pochi secondi e si accontenta di mete dritte
  }
  // un passo lungo il percorso; torna la velocità voluta
  spasso(p, dt, C) {
    const V = p.via, vt = p.v0 * (p.ansia > 0.3 ? 1.25 : 1);
    if (!V) {
      if (!p.chiesto && (p.aT -= dt) <= 0) this.scegli(p, C);
      if ((p.steerT -= dt) <= 0) { p.steerT = rr(0.22, 0.38); p.fermo = p.ko < 4 && this.pv(p.x, p.z) > 0.6; if (!p.fermo) this.steer(p); } return p.fermo ? 0 : vt * 0.8;   // si pensa da fermi solo sul marciapiede
    }
    if ((p.steerT -= dt) <= 0) {
      const tick = (p.steerT = rr(0.16, 0.26)); let w, d = 0;
      for (;; p.vk++, p.dp = 1e9, p.dT = 0) {
        if (p.vk >= V.length) { this.arriva(p, C); return 0; }
        w = V[p.vk]; if (w.att) break; const o = V[p.vk - 1], ex = w.x - o.x, ez = w.z - o.z, el = Math.hypot(ex, ez) || 1, dx = w.x - p.x, dz = w.z - p.z; d = Math.hypot(dx, dz);
        if (!(d < 0.5 || ((dx * ex + dz * ez) / el < 0.25 && d < 1.8))) break;
      }
      const o = V[p.vk - 1];
      if (w.att) { const l = Math.hypot(w.x - o.x, w.z - o.z) || 1; p.mode = 'cross'; p.Z = { sx: o.x, sz: o.z, ex: w.x, ez: w.z, ux: (w.x - o.x) / l, uz: (w.z - o.z) / l, x: (o.x + w.x) / 2, z: (o.z + w.z) / 2, w: l, zeb: w.att.zeb, ph: 0, wt: 0 }; return vt; }
      const last = p.vk === V.length - 1; let tx = w.x, tz = w.z;
      if (!last && !V[p.vk + 1].att && d > 1.5) { const ex = w.x - o.x, ez = w.z - o.z, el = Math.hypot(ex, ez) || 1, x = w.x - ez / el * p.lato, z = w.z + ex / el * p.lato, k = this.passi.cella(this.passi.gx(x), this.passi.gz(z)); if (k === PAV) { tx = x; tz = z; } }   // ognuno tiene la sua fila
      if (d > p.dp + 5 && p.dp < 1e8) { p.via = null; p.aT = 0; return 0; }   // portato lontano (schivata, spinta, fuga): percorso nuovo
      if (d < p.dp - 0.12) { p.dp = d; p.dT = 0; } else if ((p.dT += tick) > 3) { this.incastrato(p); return 0; }
      p.ta = this.evita(p, Math.atan2(tx - p.x, tz - p.z));
      if (last && d < 6 && !p.chiesto && p.meta.k === 'punto' && !p.meta.sosta) { p.pref = Math.atan2(w.x - V[0].x, w.z - V[0].z); this.scegli(p, C); }   // la meta dopo si pensa prima di arrivare: non ci si ferma
    }
    return vt * (p.frena || 1);
  }
  arriva(p, C) {
    const m = p.meta, V = p.via, n = V.length - 1; p.pref = Math.atan2(V[n].x - V[0].x, V[n].z - V[0].z); p.via = null; p.aT = 0; if (p.chiesto) return;
    if (m.k === 'riva' || (m.k === 'punto' && !m.sosta)) return;
    if (m.k === 'vetrina' && !this.peds.some((q) => q.lead === p) && Math.random() < 0.3 && !this.visto(C, p.x, p.z)) { p.via = null; p.perso = true; return; }   // è entrato (nessuno lo guarda)
    p.mode = 'idle'; p.ta = m.k === 'punto' ? p.a + rr(-1, 1) : m.a; p.t = m.k === 'vetrina' ? rr(4, 11) : m.k === 'fermata' ? rr(12, 45) : m.k === 'panchina' ? rr(8, 30) : rr(1.5, 5);
  }
  // non si passa: chi passeggia cambia strada, chi scappa gira al largo, chi attraversa rinuncia
  incastrato(p) {
    p.stuck = 0; p.dT = 0; p.dp = 1e9; const g = Math.random() < 0.5 ? 1 : -1;
    if (p.mode === 'flee') { p.giraT = 0.5; p.ta = p.a + g * rr(1.3, 2.4); }
    else if (p.mode === 'cross') { p.mode = 'walk'; p.Z = null; p.via = null; p.aT = 0; p.gaze = undefined; p.pref = p.a + Math.PI; }
    else if (p.mode === 'walk' && !p.lead) { p.via = null; p.ko += 0.5; p.pref = p.a + Math.PI + rr(-1, 1); p.ta = p.a + g * rr(1.2, 2.2); p.aT = rr(0.1, 0.4); p.steerT = 0.5; }
    else if (p.lead) { p.back = 0.95; if ((p.gk = (p.gk || 0) + 1) > 2) { p.gk = 0; p.lead = null; p.via = null; p.aT = 0; p.pref = p.a; } }   // non riesce a stare accanto: dietro, poi per conto suo
  }
  near(x, z, r, me) {
    const G = this.grid, ci = Math.floor(x / 4), cj = Math.floor(z / 4);
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const L = G.get(i * 100003 + j); if (!L) continue;
      for (const q of L) if (q !== me && (q.x - x) ** 2 + (q.z - z) ** 2 < r * r) return q;
    }
    return null;
  }
  // ---- attraversare: Z va da un ciglio all'altro. Sulle strisce basta che le auto del traffico facciano in tempo a fermarsi; fuori dalle
  // strisce serve un varco vero, perché nessuno si ferma. L'auto del giocatore non si ferma mai
  safe(Z) {
    const tempo = Z.w / 1.8 + 1.2;
    for (const b of this.boxes) {
      const dx = Z.x - b.x, dz = Z.z - b.z; if (dx * dx + dz * dz > 3600) continue;
      const hx = Math.sin(b.yaw), hz = Math.cos(b.yaw), along = dx * hx + dz * hz, lat = Math.abs(dx * hz - dz * hx);
      const v = b.sp * Math.max(0, (b.vx * hx + b.vz * hz) / (b.sp || 1));
      if (v < 0.6) {
        if (b.player && along < 6 && along > -2 && lat < Z.w / 2 + 2) return false;
        if (Z.wt < 9) for (const t of [0.15, 0.35, 0.5, 0.65, 0.85]) { const x = Z.sx + (Z.ex - Z.sx) * t - b.x, z = Z.sz + (Z.ez - Z.sz) * t - b.z; if (Math.abs(x * hx + z * hz) < b.L / 2 + 0.4 && Math.abs(x * hz - z * hx) < b.W / 2 + 0.4) return false; }   // una ferma proprio lì: si aspetta che si sposti
        continue;
      }
      if (lat > Z.w / 2 + 1.5 && Math.abs(along) > 3 && lat > 7) continue;
      if (along < -3) continue;
      if (b.player || !Z.zeb) { if (along / v < (b.player ? Math.max(5, tempo) : tempo)) return false; continue; }
      if (along < v * v / 9 + 4 + v * 0.6) return false;
    }
    return true;
  }
  // un'auto sta per passare dove andrei fra un attimo? (chi scappa guarda, prima di buttarsi in strada)
  arrivano(p, sx, sz, v) {
    for (const b of this.boxes) {
      if (b.sp < 3) continue; const dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > 1600) continue; const hx = Math.sin(b.yaw), hz = Math.cos(b.yaw);
      for (let t = 0.3; t <= 1.8; t += 0.3) { const x = dx + (sx * v - b.vx) * t, z = dz + (sz * v - b.vz) * t; if (Math.abs(x * hx + z * hz) < b.L / 2 + 1.2 && Math.abs(x * hz - z * hx) < b.W / 2 + 0.7) return true; }
    }
    return false;
  }

  // ---- un fotogramma
  // C: { x, z, y (giocatore), cam: {x, z, dx, dz}, hour, car: {x,z,y,yaw,L,W,vx,vz}, driving, hero (a piedi) o null, traffic, left }
  update(dt, C) {
    this.frame++; this.events.length = 0; if (this.urla.length) { this.events.push(...this.urla); this.urla.length = 0; } this.scrCD -= dt;
    const W = this.world;
    if (this.lx !== undefined && Math.hypot(C.x - this.lx, C.z - this.lz) > 60) { this.clear(); this.vx = this.vz = 0; }   // teletrasporto
    else if (this.lx !== undefined && dt > 0) { const k = Math.min(1, dt * 2); this.vx += ((C.x - this.lx) / dt - this.vx) * k; this.vz += ((C.z - this.lz) / dt - this.vz) * k; }
    this.lx = C.x; this.lz = C.z; this.now += dt; 
    // (gt67) i percorsi si fanno nei fotogrammi in cui nessun altro lavora di grosso (js/lavori.js); dopo cinque saltati tocca a loro comunque
    if (this.fill || quota(0.18, 1.5, 6) > 0.8 || ++this.salti > 5) { this.salti = 0; const t0 = performance.now(); this.passi.lavora(C.x, C.z, this.fill ? Math.max(1, quota(0.3, 2, 6)) : 0.45); speso(performance.now() - t0); }
    // veicoli: scatole orientate con la loro velocità
    const B = this.boxes; B.length = 0;
    const G0 = this.giri || (this.giri = new Map()); if (G0.size > 300) G0.clear(); const box = (k, vt, x, z, y, yaw, L, W2, vx, vz, player, by) => { if ((x - C.x) ** 2 + (z - C.z) ** 2 < 120 * 120) { const q = G0.get(k), w = q && dt > 0 && q.n === this.frame - 1 ? clamp(ang(yaw - q.yaw) / dt, -6, 6) : 0; if (q) { q.yaw = yaw; q.n = this.frame; } else G0.set(k, { yaw, n: this.frame }); B.push({ x, z, y, yaw, L, W: W2, vx, vz, w, k, vt, sp: Math.hypot(vx, vz), player, by: by || (player ? 'player' : '') }); } };   // w: quanto gira, k: chi è, vt: che modello (gt96)
    const K = C.car; if (K) box('io', K.vt, K.x, K.z, K.y, K.yaw, K.L, K.W, K.vx, K.vz, C.driving || C.sola);
    if (C.traffic) for (const c of C.traffic.cars) { if (c.dead) continue; const vx = c.free ? c.vx : c.hx * c.v, vz = c.free ? c.vz : c.hz * c.v; box(c, c.k, c.x, c.z, c.y, c.yaw, c.L, c.W, vx || 0, vz || 0, false, c.free && c.freeBy === 'player' ? 'player' : 'traffic'); }   // un'auto che scivola dopo un urto: la colpa è di chi l'ha urtata (Traffic.freeze)
    if (C.left) for (const o of C.left) box(o, o.M && o.M.veh, o.x, o.z, o.y, o.yaw, o.L, o.W, o.vx || 0, o.vz || 0, false);
    if (this.corpi) this.corpi.cam = C.cam;
    // griglia per chi sta vicino a chi
    const G = this.grid; G.clear();
    const put = (q) => { const k = Math.floor(q.x / 4) * 100003 + Math.floor(q.z / 4); let L = G.get(k); if (!L) G.set(k, (L = [])); L.push(q); };
    for (const p of this.peds) if (!p.inCar && !p.held) put(p);
    if (C.hero) put(C.hero);

    // quanti e dove: i metri di marciapiede davvero attorno, a blocchi di 25 m; il numero cambia piano, senza salti
    const PS = this.passi, sp = Math.hypot(this.vx, this.vz); this.svelto = sp > 6;
    if ((this.bloT -= dt) <= 0) { this.bloT = this.fill ? 0.1 : 0.5; this.censo(C, sp); }
    const want = Math.min(this.MAX, this.vuole * this.MAX / this.MAX0); this.target = this.fill ? want : this.target + clamp(want - this.target, -dt * 1.5, dt * 2.5);
    this.spawnT -= dt; if (this.fill) this.fillT += dt;
    if (this.spawnT <= 0 && this.blo.length) {
      this.spawnT = 0.12; const n = this.fill ? 14 : this.alive < this.target * 0.7 ? 2 : 1;
      for (let k = 0; k < n && this.alive < Math.round(this.target); k++) this.nasci(C, B);
      if (this.fill && (this.alive >= Math.round(this.target) || this.fillT > 2.5) && PS.classe(C.x, C.z) >= 0) this.fill = false;
      if (!this.fill && this.alive > this.target + Math.min(2.5, want)) { let far = null, fd = want ? 900 : 0; for (const p of this.peds) { if (p.keep || p.held || p.inCar || p.dead || p.post || p.lead) continue; const d = (p.x - C.x) ** 2 + (p.z - C.z) ** 2; if (d > fd && !this.visto(C, p.x, p.z)) { fd = d; far = p; } } if (far) this.remove(far); }   // troppi (è cambiata l'ora o la zona): via uno di quelli che nessuno vede
    }

    this.posts(C, dt);
    this.nf = (this.nf + 1) & 1023; this.onRoad.length = 0; this.crossers.length = 0; this.alive = 0; if (C.aim && C.hero && (this.aimT -= dt) <= 0) { this.aimT = 0.25; this.spianata(C.hero); }
    const dietro = (p) => this.svelto && (p.x - C.x) * this.vx + (p.z - C.z) * this.vz < 0 ? 48 * 48 : this.svelto ? 100 * 100 : 84 * 84;   // chi resta indietro, fuori vista, lascia il posto a chi sta davanti
    for (let k = this.peds.length - 1; k >= 0; k--) {
      const p = this.peds[k], d2 = (p.x - C.x) ** 2 + (p.z - C.z) ** 2;
      if (p.inCar) { const K = C.car; p.x = K.x; p.z = K.z; p.y = K.y; this.alive++; continue; }   // in auto col giocatore
      if (p.held && p.held.cab) { if (p.dead && !p.told && p.held.still) { p.told = true; if (p.held.c && p.held.c.drv) p.held.c.drv.told = true; this.events.push({ t: 'dead', p, x: p.x, z: p.z, sunk: false, killer: p.killer || '', how: p.how || '' }); } continue; }   // al volante (js/drivers.js): non conta fra chi è in giro
      if (p.held) { if (!p.rag) { if (!p.dead) this.alive++; continue; } p.held = null; p.clip = null; }   // tenuto da altri (in sella, al volante, tirato fuori: js/occupants.js, js/board.js); se cade è di nuovo suo
      if (p.dead) {   // i corpi restano a terra per un po', poi spariscono quando nessuno guarda
        if (!p.told) { p.told = true; this.events.push({ t: 'dead', p, x: p.x, z: p.z, sunk: !!p.sunk, killer: p.killer || '', how: p.how || '' }); }   // evento di morte: uno solo, qualunque la causa
        p.dT = (p.dT || 0) + dt;
        if (!p.keep && (d2 > 100 * 100 || p.dT > 120 || p.by < -30 || (p.dT > 20 && d2 > 40 * 40 && !this.visto(C, p.x, p.z)) || (p.sunk && p.dT > 4))) { this.remove(p); continue; }
      } else if (!p.keep && d2 > dietro(p) && (d2 > 125 * 125 || ((this.nf + p.i) & 7) === 0 && !this.visto(C, p.x, p.z))) { this.remove(p); continue; }
      this.step(p, dt, C);
      if (p.perso || (p.ko > 6 && p.mode === 'walk')) { if (!p.keep && !p.post && !p.dead && !this.visto(C, p.x, p.z)) { this.remove(p); continue; } p.perso = false; }   // entrato in un portone, o bloccato in un posto senza uscita
      if (!p.dead) this.alive++;
      else if (p.rag && !p.carried && W.roadAt(p.x, p.z) > 0.55 && W.paveAt(p.x, p.z) < 0.5) {   // un corpo in mezzo alla strada: il traffico lo aggira
        const b = p.tb || (p.tb = { v: 0, L: 0.6, W: 0.6, r: 0.35, offs: [0], stat: true, walker: true, ped: p });
        b.corpse = true; b.r = 0.45; b.offs = [-0.6, 0, 0.6]; b.x = p.x; b.y = p.y; b.z = p.z; b.hx = Math.sin(p.a); b.hz = Math.cos(p.a); this.onRoad.push(b);
      }
    }
    // nessuno dentro l'altro
    for (const p of this.peds) {
      if (p.rag || p.inCar || p.held) continue;
      const ci = Math.floor(p.x / 4), cj = Math.floor(p.z / 4);
      for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
        const L = G.get(i * 100003 + j); if (!L) continue;
        for (const q of L) {
          if (q === p || q.rag) continue; const dx = p.x - q.x, dz = p.z - q.z, d2 = dx * dx + dz * dz; if (d2 > 0.36 || d2 < 1e-6) continue;
          const d = Math.sqrt(d2), k = (0.6 - d) * (q.i === undefined ? 1 : 0.5); p.x += dx / d * k; p.z += dz / d * k;
          if (q.i === undefined && q.sprinting && p.stun <= 0 && p.mode !== 'cross' && p.mode !== 'angry' && p.mode !== 'flee' && p.mode !== 'cower' && p.mode !== 'startle') this.barged(p, q, dx, dz);   // urtato da chi corre
        }
      }
    }
    this.updCash(dt, C);
    this.draw(dt, C);
    this.drawBlood(dt);
  }
  // lo si vede dalla camera? dentro l'inquadratura (larga), entro VIEW, senza palazzi davanti; dall'alto i palazzi non coprono
  visto(C, x, z) { const c = C.cam, d2 = (x - c.x) ** 2 + (z - c.z) ** 2; return d2 < VIEW * VIEW && this.inView(c, x, z) && ((c.y !== undefined && c.y > C.y + 9) || this.passi.vede(c.x, c.z, x, z, 1.5)); }
  inView(cam, x, z) { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz) || 1; return (dx * cam.dx + dz * cam.dz) / d > 0.42; }

  // ---- veicoli: dentro una scatola si viene spinti fuori dal lato da cui si è entrati, o investiti se il veicolo arriva forte;
  // uno che arriva dritto addosso fa scansare (se c'è tempo). Chi è a terra viene scavalcato.
  cars(p, dt) {
    if (p.hitCD > 0) p.hitCD -= dt; if (p.oltre > 0) { p.oltre -= dt; return; }   // sta passando sopra o di fianco a chi l'ha investito
    const lying = p.mode === 'down' || p.mode === 'dead' || (p.mode === 'fly' && p.by - p.y < 0.45 && p.vy <= 0);   // già a terra (o quasi)
    for (const b of this.boxes) {
      const dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > 400) continue;
      if (p.rag ? p.by - 0.25 > b.y + 1.5 || p.by < b.y - 2.5 : Math.abs(b.y - p.y) > 2.5) continue;
      const s = Math.sin(b.yaw), c = Math.cos(b.yaw), lf = dx * s + dz * c, ls = dx * c - dz * s, hl = b.L / 2 + R, hw = b.W / 2 + R;
      const bx = b.vx + b.w * dz, bz = b.vz - b.w * dx, vf = bx * s + bz * c, vs = bx * c - bz * s;   // (gt96) la velocità della carrozzeria lì dov'è lui: la coda di un'auto che derapa va più forte del resto
        // velocità del veicolo nel suo riferimento
      if (Math.abs(lf) < hl && Math.abs(ls) < hw) {
        // da che lato è entrato: dov'era un attimo prima rispetto al veicolo (anche se in un fotogramma il veicolo fa più strada)
        const f0 = lf + vf * dt, s0 = ls + vs * dt;
        const tf = Math.abs(f0) >= hl ? (Math.abs(f0) - hl) / (Math.abs(vf * dt) || 1e-6) : -1, ts = Math.abs(s0) >= hw ? (Math.abs(s0) - hw) / (Math.abs(vs * dt) || 1e-6) : -1;
        let front, g;
        if (tf < 0 && ts < 0) { front = hl - Math.abs(lf) < hw - Math.abs(ls); g = Math.sign((front ? lf : ls) || 1); }
        else { front = tf >= ts; g = Math.sign((front ? f0 : s0) || 1); }
        const ex = front ? s : c, ez = front ? c : -s, nx = ex * g, nz = ez * g, vn = bx * nx + bz * nz, out = g * (front ? hl : hw) - (front ? lf : ls);
        p.x += ex * out; p.z += ez * out;
        if (p.hitCD <= 0 && (lying ? b.sp > 3 : vn > 2.2)) { this.hitBy(p, b, lying ? c * Math.sign(ls || 1) : nx, lying ? -s * Math.sign(ls || 1) : nz, vn, lying, front && g > 0 && vf > 0, bx, bz); if (lying) continue; return; }
      }
      if (!p.rag && b.sp > 2.5) {
        for (let t = 0.15; t <= 1.3; t += 0.15) {
          const ef = lf - vf * t, es = ls - vs * t;
          if (Math.abs(ef) < b.L / 2 + 0.7 && Math.abs(es) < b.W / 2 + 0.7) {
            p.rischio = 0.4; if (p.mode === 'dodge' || p.stun > 0) break;   // chi guida lo vede e frena, dovunque sia (il corpo va in onRoad)
            // si scansa se fa in tempo (gli anziani meno); altrimenti resta impietrito
            if (Math.random() < (t < 0.32 ? 0.2 : 0.75) * (p.type === 'elderly' ? 0.6 : 1)) {
              // si scansa, ma con i tempi di una persona: prima se ne accorge (di spalle più tardi), poi accelera di lato
              // partendo da come stava camminando; niente scatti da fermo a corsa piena
              const sd = Math.sign(ls || (Math.random() - 0.5)), old = p.type === 'elderly', behind = Math.sin(p.a) * dx + Math.cos(p.a) * dz > 0;
              p.dopo = p.mode === 'flee' || p.mode === 'startle' ? 'flee' : ''; p.mode = 'dodge'; p.t = 1.4; p.dx = c * sd; p.dz = -s * sd; p.lead = null; p.Z = null; p.cower = false; p.talk = false;
              p.react = (old ? rr(0.45, 0.8) : rr(0.25, 0.5)) + (behind ? rr(0.12, 0.28) : 0);
              p.dvm = old ? rr(1.5, 2) : p.type === 'jogger' ? rr(3.6, 4.2) : rr(2.6, 3.4); p.dacc = old ? 3 : rr(4.5, 6);
              p.vx = Math.sin(p.a) * p.speed; p.vz = Math.cos(p.a) * p.speed;
            }
            else p.stun = 0.5;
            break;
          }
        }
      }
    }
  }
  step(p, dt, C) {
    const W = this.world;
    if (p.ct > 0) p.ct -= dt; p.idleT += dt;
    if (p.hands && p.mode !== 'hands') { p.hands = 0; p.give = 0; }   // spaventato, colpito o investito mentre aveva le mani in alto
    if (p.burn > 0) { this.burning(p, dt); if (p.dead && !p.rag) return; }
    if (p.rag) { this.ragStep(p, dt); return; }
    if (p.flinch > 0) p.flinch = Math.max(0, p.flinch - dt * 3.5);
    if (p.atk) this.swing(p, dt, C);
    if (p.ansia > 0) p.ansia = Math.max(0, p.ansia - dt / 40);
    this.colliders(p);
    let vt = p.v0, seek = null;
    this.cars(p, dt); if (p.rag) return;   // investito
    // comportamento
    if (p.mode === 'job') {   // guidato da fuori (i soccorritori, js/rescue.js): p.job = { x, z, v velocità, a verso a fine corsa, r tolleranza,
      // vx, vz: se il punto si muove (la maniglia della barella), a che velocità: lo si insegue e poi gli si cammina accanto }
      const J = p.job, d = J ? Math.hypot(J.x - p.x, J.z - p.z) : 0, u = J ? Math.hypot(J.vx || 0, J.vz || 0) : 0;
      if (!J) { p.mode = 'walk'; p.steerT = 0; }
      else if (d > (J.r || 0.25)) { seek = [J.x + (J.vx || 0) * 0.4, J.z + (J.vz || 0) * 0.4]; vt = Math.min(Math.max(J.v || 1.4, u + 0.4), u + 0.45 + d * 1.5); }
      else if (u > 0.08) { seek = [p.x + J.vx, p.z + J.vz]; vt = u; const k = Math.min(1, dt * 4); p.x += (J.x - p.x) * k; p.z += (J.z - p.z) * k; }
      else { vt = 0; p.speed *= Math.max(0, 1 - dt * 8); const k = Math.min(1, dt * 3); p.x += (J.x - p.x) * k; p.z += (J.z - p.z) * k; if (J.a !== undefined) p.ta = J.a; }
    } else if (p.mode === 'dodge') {
      p.t -= dt;
      if ((p.react -= dt) > 0) { const k = Math.max(0, 1 - dt * 2); p.vx *= k; p.vz *= k; }   // un attimo per accorgersene (e si rallenta)
      else { let ex = p.dx * p.dvm - p.vx, ez = p.dz * p.dvm - p.vz; const e = Math.hypot(ex, ez), m = p.dacc * dt; if (e > m) { ex *= m / e; ez *= m / e; } p.vx += ex; p.vz += ez; }
      p.speed = Math.hypot(p.vx, p.vz);
      if (p.speed > 0.3) p.a = ang(p.a + ang(Math.atan2(p.vx, p.vz) - p.a) * Math.min(1, dt * 6));
      const [nx, nz] = this.pushOut(p, p.x + p.vx * dt, p.z + p.vz * dt), ny = W.surfaceAt(nx, nz, p.y + 0.6);
      if (Math.abs(ny - p.y) < 0.7) { p.x = nx; p.z = nz; p.y += (ny - p.y) * Math.min(1, dt * 14); } else { p.vx *= 0.3; p.vz *= 0.3; }
      if (p.t <= 0) { p.via = null; if (p.dopo === 'flee' && !p.job) { p.mode = 'flee'; p.t = rr(4, 7); p.steerT = 0; } else if (p.job || this.pv(p.x, p.z) > 0) { p.mode = p.job ? 'job' : 'idle'; p.t = rr(0.8, 2); p.ta = p.a; } else { p.mode = 'walk'; p.aT = 0; p.steerT = 0; } }
    } else if (p.mode === 'fight') {   // fa a botte col giocatore: gli va incontro, si mette in guardia e colpisce quando è a tiro
      const h = C.hero, d = h ? Math.hypot(h.x - p.x, h.z - p.z) : 99; p.t -= dt; p.guard = 1;
      if (!h || p.t <= 0 || d > 24) { p.mode = 'walk'; p.guard = 0; p.atk = null; p.steerT = 0; p.pref = p.a; }
      else {
        p.ta = Math.atan2(h.x - p.x, h.z - p.z);
        if (d > 1.05) { seek = [h.x, h.z]; vt = d > 3 ? p.fv : 1.6; } else vt = 0;
        if (p.atk) vt *= 0.3;
        if ((p.atkCD -= dt) <= 0 && !p.atk && d < 1.3 && !C.heroDown && Math.abs(ang(p.ta - p.a)) < 0.5) { p.atk = { n: Math.random() < 0.18 ? 2 : (p.atkN = 1 - p.atkN), u: 0 }; p.atkCD = rr(0.55, 1.2); }
      }
    } else if (p.mode === 'talk' || p.mode === 'idle') {
      vt = 0; p.t -= dt;
      if (p.t <= 0) { p.mode = p.post ? 'post' : 'walk'; p.talk = false; p.steerT = 0; p.aT = 0; p.gaze = undefined; }
    } else if (p.mode === 'hands') {   // mani in alto: si gira verso chi punta l'arma, lascia cadere i soldi davanti a sé, poi scappa
      vt = 0; p.t -= dt; const h = C.hero, d = h ? Math.hypot(h.x - p.x, h.z - p.z) : 99;
      if (h) p.ta = Math.atan2(h.x - p.x, h.z - p.z);
      if (!h || C.heroDown || d > 20) { this.runAway(p, h ? h.x : p.x - Math.sin(p.a), h ? h.z : p.z - Math.cos(p.a)); }   // non c'è più chi minacciava: via
      else if (!p.paid) {
        if (p.t < 0.4) p.give = Math.min(1, (p.give || 0) + dt * 4.5);   // la mano scende alla tasca
        if (p.t <= 0) {
          const v = p.cash > 0 ? p.cash : Math.round(rr(10, 60)), k = 0.55;
          this.dropCash(p.x + Math.sin(p.a) * k, p.y, p.z + Math.cos(p.a) * k, v); p.cash = 0; p.paid = true; p.t = rr(0.5, 0.85);
          this.events.push({ t: 'robbed', v, x: p.x, z: p.z });
        }
      } else { p.give = Math.max(0, p.give - dt * 3); if (p.t <= 0) this.runAway(p, h.x, h.z); }
    } else if (p.mode === 'startle') {   // sussulto: si ferma, guarda da dove viene, poi decide (p.poi)
      vt = 0; p.t -= dt; const da = ang(Math.atan2(p.fx - p.x, p.fz - p.z) - p.a); p.gaze = clamp(da, -1.3, 1.3); if (Math.abs(da) > 1.1) p.ta = p.a + clamp(da, -0.9, 0.9);
      if (p.t <= 0) { if (p.urlo) { p.urlo = false; this.scream(p); } this.decidi(p); }
    } else if (p.mode === 'watch') {   // impietrito (da vicino) o fermo a guardare (da lontano)
      vt = 0; p.t -= dt; p.ta = Math.atan2(p.fx - p.x, p.fz - p.z); p.gaze = 0;
      if (p.t <= 0) { p.gaze = undefined; if (p.poi === 'flee') { p.mode = 'flee'; p.t = rr(6, 10); p.steerT = 0; } else { p.mode = 'walk'; p.via = null; p.aT = 0; p.steerT = 0; p.pref = p.ta + Math.PI; p.ansia = 1; } }
    } else if (p.mode === 'cower') {   // rannicchiato, poi scappa
      vt = 0; p.t -= dt; if (p.t <= 0) { p.cower = false; p.mode = 'flee'; p.t = rr(5, 9); p.steerT = 0; }
    } else if (p.mode === 'flee') {   // via di corsa verso un riparo; dopo una decina di secondi il fiato cala
      p.t -= dt; p.corsa += dt; vt = p.fv * (p.corsa > 8 && !(p.burn > 0) ? 0.72 : 1);
      if (p.giraT > 0) p.giraT -= dt; else if ((p.steerT -= dt) <= 0) { p.steerT = rr(0.14, 0.22); this.fleeSteer(p); }
      if (p.alt > 0) { p.alt -= dt; vt = 0; } else vt *= p.frena || 1;
      if (p.t <= 0) this.calma(p);
    } else if (p.mode === 'angry') {   // chi non le manda a dire: si gira, spinge, e resta lì a gesticolare
      vt = 0; p.t -= dt; const h = C.hero;
      if (h) p.ta = Math.atan2(h.x - p.x, h.z - p.z);
      if (p.t <= 0) {
        const d = h ? Math.hypot(h.x - p.x, h.z - p.z) : 99;
        if (!p.shoved && d < 1.6) { p.shoved = true; p.talk = true; p.t = rr(2.5, 4); this.events.push({ t: 'shove', x: p.x, z: p.z, dx: (h.x - p.x) / (d || 1), dz: (h.z - p.z) / (d || 1) }); }
        else { p.mode = 'walk'; p.talk = false; p.shoved = false; p.steerT = 0; }
      }
    } else if (p.mode === 'post') {   // aspetta sul bordo del marciapiede guardando la strada, ogni tanto due passi
      const P = p.post; vt = 0;
      if ((p.x - P.x) ** 2 + (p.z - P.z) ** 2 > 0.3) { seek = [P.x, P.z]; vt = 0.9; } else p.ta = P.a + Math.sin(p.idleT * 0.25) * 0.6;
      if ((P.mt -= dt) <= 0) { P.mt = rr(8, 18); const k = rr(-2.2, 2.2), x = P.x0 + Math.cos(P.a) * k, z = P.z0 - Math.sin(P.a) * k; if (W.paveAt(x, z) > 0.55) { P.x = x; P.z = z; } }
      if (p.refT > 0) p.refT -= dt;
      else if (C.hire && Math.hypot(C.car.x - p.x, C.car.z - p.z) < 7) { p.mode = 'hire'; this.events.push({ t: 'approach', x: p.x, z: p.z }); }
    } else if (p.mode === 'hire') {   // va alla portiera dal suo lato
      const K = C.car, s = Math.sin(K.yaw), c = Math.cos(K.yaw), sd = Math.sign((p.x - K.x) * c - (p.z - K.z) * s || 1);
      const dx = K.x + c * sd * (K.W / 2 + 0.4) + s * 0.1, dz = K.z - s * sd * (K.W / 2 + 0.4) + c * 0.1;
      seek = [dx, dz]; vt = 1.15;
      if (!C.hire || Math.hypot(K.x - p.x, K.z - p.z) > 10) p.mode = 'post';
      else if ((p.x - dx) ** 2 + (p.z - dz) ** 2 < 0.5) { p.mode = 'wait'; p.side0 = sd; vt = 0; this.events.push({ t: 'hire', p, x: p.x, z: p.z }); }
    } else if (p.mode === 'wait') {   // il gioco risponde subito (sale o torna al suo posto)
      vt = 0; p.mode = p.post ? 'post' : 'walk';
    } else if (p.mode === 'cross') {   // sul ciglio guarda da una parte e dall'altra; col varco passa dritto e svelto
      const Z = p.Z;
      if (Z.ph === 0) { seek = [Z.sx, Z.sz]; if ((p.x - Z.sx) ** 2 + (p.z - Z.sz) ** 2 < 0.4 || (p.x - Z.sx) * Z.ux + (p.z - Z.sz) * Z.uz > 0) { Z.ph = this.safe(Z) ? 2 : 1; } }
      if (Z.ph === 1) {
        vt = 0; p.ta = Math.atan2(Z.ux, Z.uz); Z.wt += dt; p.gaze = Math.sin(Z.wt * 1.7 + p.i) > 0 ? 1.1 : -1.1;
        if ((Z.gt = (Z.gt || 0) - dt) <= 0) { Z.gt = 0.2; if (Z.wt > 0.5 && this.safe(Z)) Z.ph = 2; }
        if (Z.ph === 1 && Z.wt > 25) { p.mode = 'walk'; p.Z = null; p.via = null; p.aT = 0; p.gaze = undefined; p.pref = p.a + Math.PI; }
      }
      if (Z.ph === 2) {
        const f = (p.x - Z.sx) * Z.ux + (p.z - Z.sz) * Z.uz; seek = [Z.sx + Z.ux * Math.min(Z.w, f + 2.5), Z.sz + Z.uz * Math.min(Z.w, f + 2.5)]; vt = Z.zeb ? Math.max(p.v0, 1.4) : Math.max(p.v0 * 1.2, p.type === 'elderly' ? 1.3 : 1.8); p.gaze = f < Z.w * 0.5 ? 0.7 : -0.7; if (Z.zeb) this.crossers.push(p);
        if (f > Z.w - 0.25) { p.mode = 'walk'; p.Z = null; p.gaze = undefined; p.vk++; p.dp = 1e9; p.dT = 0; p.steerT = 0; if (!p.via) p.aT = 0; }
      }
    } else if (p.lead) {   // in compagnia: accanto a chi guida il gruppo, dietro dove il marciapiede si stringe
      const L = p.lead, PS = this.passi; if (L.gone || L.dead) { p.lead = null; p.via = null; } else {
        const lx = Math.cos(L.a), lz = -Math.sin(L.a), fx = Math.sin(L.a), fz = Math.cos(L.a); let tx = L.x + lx * p.side - fx * p.back, tz = L.z + lz * p.side - fz * p.back;
        if (L.mode !== 'cross' && (p.stT = (p.stT || 0) - dt) <= 0) { p.stT = 0.3; const k = PS.classe(tx, tz), k0 = PS.classe(L.x, L.z); p.dietro = k >= 0 && (PENA[k] > PENA[k0] + 0.3 || k === CHIUSO || k === MURO); }
        if (p.dietro && L.mode !== 'cross') { const b = Math.abs(p.side) * 1.5 + p.back; tx = L.x - fx * b; tz = L.z - fz * b; }
        const d = Math.hypot(tx - p.x, tz - p.z), att = L.mode === 'cross' && L.Z && L.Z.ph === 1;
        if (L.mode === 'talk' || L.mode === 'idle' || att) { const lon = d > (p.speed > 0.2 ? 0.45 : 1); vt = lon ? 0.8 : 0; if (lon) seek = [tx, tz]; else if (att) p.ta = L.ta; else p.ta = L.mode === 'talk' ? p.ta : L.a; if (L.mode === 'talk' && !p.talk) { p.mode = 'talk'; p.t = L.t; p.talk = true; p.ta = Math.atan2(L.x - p.x, L.z - p.z); } }
        else {
          if (d < 2.5) {   // (gt62) già accanto: si mira più avanti nel verso di chi guida e si regola solo il passo; mirando al posto stesso, appena lo si superava ci si girava indietro
            if (L.speed > 0.35) { const lon = (tx - p.x) * fx + (tz - p.z) * fz; seek = [tx + fx * 1.8, tz + fz * 1.8]; vt = clamp(L.speed + lon * 0.9, 0, L.v0 * 1.7); } else if (d > 0.9) { seek = [tx, tz]; vt = 0.7; } else { p.ta = L.a; vt = 0; }
          } else { seek = [tx, tz]; vt = clamp(L.speed + (d - 0.2) * 0.9, 0, L.v0 * 1.7); }
          if (L.mode === 'cross' && L.Z && L.Z.zeb) this.crossers.push(p); }
        if (d > 9) { p.lead = null; p.via = null; p.pref = p.a; p.aT = 0; }
        else if (seek && d > 0.5 && (p.steerT -= dt) <= 0) { p.steerT = 0.2; p.scarto = ang(this.evita(p, Math.atan2(seek[0] - p.x, seek[1] - p.z)) - Math.atan2(seek[0] - p.x, seek[1] - p.z)); }
        if (seek && d > 0.5 && p.scarto) { p.ta = Math.atan2(seek[0] - p.x, seek[1] - p.z) + p.scarto; seek = null; }
      }
    } else vt = this.spasso(p, dt, C);   // a spasso
    if (p.mode === 'walk' || p.mode === 'cross') { const k = this.passi.classe(p.x, p.z); if (k === CARR || k === VIET) vt = Math.max(vt, vt > 0 ? 1.8 : 0); }   // in mezzo alla strada non ci si attarda
    if (seek) { p.ta = Math.atan2(seek[0] - p.x, seek[1] - p.z); }
    if (p.stun > 0) { p.stun -= dt; vt = 0; }
    // passo
    if (p.mode !== 'dodge') {
      const da = ang(p.ta - p.a), turn = Math.min(1, dt * (p.speed > 2 ? 5 : 3.5)); p.a = ang(p.a + da * turn);
      const want = vt * (Math.abs(da) > 1.2 ? 0.45 : 1);
      p.speed += (want - p.speed) * Math.min(1, dt * (want > p.speed ? 2.5 : 5));
      if (p.speed > 0.02) {
        const nx0 = p.x + Math.sin(p.a) * p.speed * dt, nz0 = p.z + Math.cos(p.a) * p.speed * dt;
        const [nx, nz] = this.pushOut(p, nx0, nz0), ny = W.surfaceAt(nx, nz, p.y + 0.6);
        if (Math.abs(ny - p.y) > 0.7) { p.speed *= 0.3; if ((p.stuck += dt * 4) > 0.6) this.incastrato(p); }   // un gradino troppo alto
        else {
          const moved = Math.hypot(nx - p.x, nz - p.z) / dt; p.x = nx; p.z = nz; p.y += (ny - p.y) * Math.min(1, dt * 14);
          if (vt > 0.3 && p.speed > 0.15 && moved < p.speed * 0.45) { p.speed *= Math.max(0.2, 1 - dt * 4); if ((p.stuck += dt) > 0.6) this.incastrato(p); } else if (p.stuck > 0) p.stuck = Math.max(0, p.stuck - dt * 2);
        }
      }
    }
    // saltello (quando ci si scansa)
    if (p.hv || p.hop > 0) { p.hv -= 13.5 * dt; p.hop = Math.max(0, p.hop + p.hv * dt); if (p.hop <= 0) p.hv = 0; }
    p.ground = p.hop <= 0.02;
    p.ph += p.speed * dt * (p.speed > 5.2 ? 1.75 : p.speed > 2.6 ? 2.05 : 3.3);
    // dove passano le auto: il traffico lo deve vedere
    const kl = this.passi.classe(p.x, p.z);
    if (p.rischio > 0) p.rischio -= dt;
    if (p.rischio > 0 || (kl < 0 ? W.roadAt(p.x, p.z) > 0.55 && W.paveAt(p.x, p.z) < 0.5 : kl === CARR || kl === STR || kl === VIET || (kl === ASF && p.mode !== 'idle'))) {
      const b = p.tb || (p.tb = { v: 0, L: 0.6, W: 0.6, r: 0.35, offs: [0], stat: true, walker: true, ped: p });
      b.x = p.x; b.y = p.y; b.z = p.z; b.hx = Math.sin(p.a); b.hz = Math.cos(p.a); this.onRoad.push(b);
    }
  }

  // ---- lucciole (come nei giochi di una volta: si capisce, non si vede niente)
  // di notte, sul bordo del marciapiede lungo le strade, una per volta e lontane tra loro: più in periferia, meno in centro e al mare, mai in collina
  posts(C, dt) {
    const h = C.hour; if (!(h >= 22 || h < 5) || (this.postT -= dt) > 0) return;
    this.postT = 2;
    const W = this.world, k = { periferia: 1, centro: 0.5, mare: 0.4, collina: 0 }[W.zoneAt(C.x, C.z)] || 0;
    let n = 0; for (const p of this.peds) if (p.type === 'lucciola' && !p.dead) n++;
    if (n >= this.MAXL || Math.random() > k * 0.5) return;
    for (let t = 0; t < 12; t++) {
      const a = Math.random() * Math.PI * 2, r = rr(30, 64), x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r;
      if (W.paveAt(x, z) < 0.6 || (r < 52 && this.inView(C.cam, x, z)) || Math.abs(W.suolo(x, z) - C.y) > 30) continue;
      let fa = null;   // verso la strada: asfalto a due passi
      for (let j = 0; j < 8 && fa === null; j++) { const b = j * Math.PI / 4, qx = x + Math.sin(b) * 2.2, qz = z + Math.cos(b) * 2.2; if (W.roadAt(qx, qz) > 0.75 && W.paveAt(qx, qz) < 0.4) fa = b; }
      if (fa === null || this.peds.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 144)) continue;
      const vi = W.nearestRoad(x, z, 14); if (!vi || vi.d < vi.hw || vi.d > vi.hw + 4.5) continue;   // accanto a una via vera, dove ci si accosta: non nei cortili né in mezzo alla corsia (gt60)
      const tmp = { x, z, y: W.suolo(x, z), cache: [], cx: 1e9, cz: 1e9, ct: 0 }; this.colliders(tmp); if (this.blocked(tmp, x, z)) continue;
      const p = this.add(x, z, 'lucciola', 'f'); if (!p) return;
      p.mode = 'post'; p.post = { x, z, x0: x, z0: z, a: fa, mt: rr(8, 18) }; p.a = p.ta = fa; p.refT = 0;
      return;
    }
  }
  board(p) { p.inCar = true; p.mode = 'car'; p.speed = 0; this.rider = p; }
  refuse(p) { p.mode = 'post'; p.refT = 20; }
  // scende dal suo lato (o dall'altro, se lì c'è un muro) e se ne va; spaventata scappa
  unboard(p, K, scared) {
    p.inCar = false; this.rider = null; p.held = null; p.clip = null;
    const s = Math.sin(K.yaw), c = Math.cos(K.yaw), W = this.world, s0 = p.side0 || 1;
    let sd = s0, x = 0, z = 0;
    for (const q of [s0, -s0]) {
      sd = q; x = K.x + c * q * (K.W / 2 + 0.5); z = K.z - s * q * (K.W / 2 + 0.5);
      const tmp = { x, z, y: W.surfaceAt(x, z, K.y + 1), cache: [], cx: 1e9, cz: 1e9, ct: 0 }; this.colliders(tmp); if (!this.blocked(tmp, x, z)) break;
    }
    p.x = x; p.z = z; p.y = W.surfaceAt(x, z, K.y + 1); p.cx = 1e9; p.a = p.ta = Math.atan2(c * sd, -s * sd);
    p.speed = 0; p.post = null; p.lead = null; p.Z = null; p.stun = 0; p.talk = false;
    if (scared) this.scare(p, K.x, K.z); else { p.mode = 'walk'; p.pref = p.a; p.steerT = 0; }
  }
  // nessuno intorno (vivo e a piedi) entro r metri
  quiet(x, z, r) { for (const p of this.peds) if (!p.dead && !p.inCar && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return false; return true; }
  // ---- investimenti
  // b: il veicolo (scatola), n: verso il pedone, vn: velocità con cui gli arriva addosso
  hitBy(p, b, nx, nz, vn, lying, muso, bx, bz) {
    p.hitCD = 0.35;
    const first = b.player && !p.hitP; if (b.player) p.hitP = true;
    if (lying) {   // a terra: il veicolo ci passa sopra, il corpo sobbalza e finisce di lato (n qui è il lato del veicolo)
      const k = Math.min(1, b.sp / 15);
      this.knock(p, b.vx * 0.12 + nx * 2.6, b.vz * 0.12 + nz * 2.6, 1.2 + 1.6 * k, 6 + 0.6 * b.sp * b.sp, 2 + 3 * k, b.by, 'car', { b, passa: true });
      this.events.push({ t: 'bump', x: p.x, z: p.z, v: b.sp, player: b.player, first });
      return;
    }
    // in piedi (gt96): col muso passa sopra il cofano e il vetro, o scivola lungo il fianco, e resta dietro; mai sparato avanti. Se lo prende la coda di un'auto che derapa va dove lo
    // manda lei. Il corpo vero lo fa js/investiti.js; se i corpi veri sono già troppi, un volo semplice con la stessa regola
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), ls = (p.x - b.x) * c - (p.z - b.z) * s, sd = Math.sign(ls) || 1, sopra = muso && b.W > 1.2 && vn > 6.5 && Math.abs(ls) < b.W * 0.37, spin = clamp(0.55 * vn, 2.5, 15), dmg = 1.4 * vn * vn * rr(0.85, 1.15), o = { b, muso, v: [Math.sin(p.a) * (p.speed || 0), 0.2, Math.cos(p.a) * (p.speed || 0)] };
    if (!muso) this.knock(p, bx * 0.9 + nx * 1.2, bz * 0.9 + nz * 1.2, clamp(0.1 * vn + 0.6, 0.9, 3.5), dmg, spin, b.by, 'car', { b });
    else if (sopra) this.knock(p, b.vx * 0.2, b.vz * 0.2, rr(4.4, 5), dmg, spin, b.by, 'car', o); else this.knock(p, b.vx * 0.2 + c * sd * 4, b.vz * 0.2 - s * sd * 4, 1.6, dmg, spin * 0.6, b.by, 'car', o);
    if (muso && !p.fis) p.oltre = 0.9;
    if (vn > 9) this.pool(p.x, p.y, p.z, rr(0.25, 0.4), 0.3);
    this.events.push({ t: 'hit', x: p.x, z: p.z, v: vn, nx, nz, player: b.player, first, dead: p.dead });
    this.alarm(p.x, p.z, 24, 0.85);
  }
  // spinta su chiunque (veicolo, scoppio): velocità, salto, danno, quanto gira su se stesso; by, how: di chi è la colpa e come (vedi hurt)
  knock(p, vx, vz, vy, dmg, spin, by, how, o) {
    if (p.held && p.held.cab) { this.hurt(p, dmg, by, how); return; }   // seduto in auto: ferito, ma non vola via
    const was = p.rag, hs = Math.hypot(vx, vz) || 1, fis = !!this.corpi && !p.carried && this.corpi.parti(p, { v: [vx, vy, vz], spin, ...o }); if (!fis && p.lancio) p.lancio = null;   // (gt96) o: { b, muso, passa, v } se l'ha preso un veicolo
    if (!was) { p.by = p.y + 0.95 * p.h; p.rx = 0; p.rag = true; if (!fis) p.a = (Math.sin(p.a) * vx + Math.cos(p.a) * vz >= 0) ? Math.atan2(vx, vz) : Math.atan2(-vx, -vz); }
    // colpito alle spalle cade all'indietro (gambe spazzate in avanti), di fronte cade in avanti
    p.wr = ((Math.sin(p.a) * vx + Math.cos(p.a) * vz) / hs >= 0 ? -1 : 1) * spin * rr(0.8, 1.2);
    p.atk = null; p.guard = 0; p.flinch = 0;
    p.vx = vx; p.vz = vz; p.vy = vy; p.mode = 'fly'; p.t = 0; p.limp = true; p.cower = false; p.hands = 0; p.give = 0; p.talk = false; p.speed = 0; p.hop = 0; p.hv = 0; p.stun = 0; p.lead = null; p.Z = null;
    p.fx = p.x; p.fz = p.z;
    for (const q of this.peds) if (q.lead === p) q.lead = null;
    this.hurt(p, dmg, by === 'traffic' && was && p.blame === 'player' ? 'player' : by, how);   // già a terra per mano del giocatore e poi travolto: resta colpa sua
    if (!p.dead && Math.random() < 0.75) this.scream(p);
  }
  // salute tolta. by: di chi è la colpa ('player' il giocatore, 'traffic' un'auto del traffico), how: come ('melee', 'shot', 'blast',
  // 'fire', 'car'); senza by resta quella del colpo che l'ha messo in volo (una caduta dopo uno spintone è di chi ha spinto).
  // Chi muore ha p.killer, e la folla manda un solo evento 'dead' (update)
  hurt(p, dmg, by, how) { if (p.dead) return; if (by && !(by === 'traffic' && p.burn > 0 && p.blame === 'player')) { p.blame = by; p.how = how || ''; }   // in fiamme per mano del giocatore e travolto: colpa sua
    if (!(dmg > 0)) return; p.hp -= dmg; if (p.hp <= 0) { p.dead = true; p.dT = 0; p.killer = p.blame || ''; } }
  // corpo in volo, a terra, che si rialza
  ragStep(p, dt) {
    if (p.carried) { if (p.lancio) this.corpi.via(p); return; } if (p.fis) { this.corpi.passo(p, dt); return; }   // sollevato e portato via (js/rescue.js decide dove sta)
    const W = this.world; p.t += dt;
    this.colliders(p); this.cars(p, dt);
    if (p.mode === 'fly') {
      p.vy -= 9.8 * dt;
      const x0 = p.x + p.vx * dt, z0 = p.z + p.vz * dt, [nx, nz] = this.pushOut(p, x0, z0), ex = nx - x0, ez = nz - z0, e = Math.hypot(ex, ez);
      if (e > 1e-4) {   // contro un muro o un palo: rimbalza
        const ux = ex / e, uz = ez / e, vd = p.vx * ux + p.vz * uz;
        if (vd < 0) { p.vx -= 1.35 * vd * ux; p.vz -= 1.35 * vd * uz; if (vd < -5) { this.hurt(p, 0.9 * vd * vd); this.events.push({ t: 'land', x: p.x, z: p.z, v: -vd }); } }
        p.vx *= 0.7; p.vz *= 0.7; p.wr *= 0.6;
      }
      p.x = nx; p.z = nz; p.by += p.vy * dt; p.rx += p.wr * dt;
      const g = W.surfaceAt(p.x, p.z, p.by + 0.4), c = Math.cos(p.rx), min = g + Math.max(0.12, (c > 0 ? 0.95 : 0.85) * p.h * Math.abs(c));
      p.y = g;
      if (p.by <= min) {
        p.by = min; p.rx = ang(p.rx);
        if (p.vy < -2.5) {   // rimbalzo
          if (p.vy < -8) this.hurt(p, 2 * (p.vy + 8) ** 2);
          this.events.push({ t: 'land', x: p.x, z: p.z, v: -p.vy }); p.vy *= -0.28; p.vx *= 0.7; p.vz *= 0.7; p.wr *= 0.5;
        } else {   // striscia, rallenta e si adagia sulla schiena o a pancia in giù
          p.vy = 0;
          const hs = Math.hypot(p.vx, p.vz), k = hs > 0 ? Math.max(0, hs - 8 * dt) / hs : 0; p.vx *= k; p.vz *= k;
          const tgt = p.rx >= 0 ? Math.PI / 2 : -Math.PI / 2;
          p.wr *= Math.max(0, 1 - dt * 8); p.rx += (tgt - p.rx) * Math.min(1, dt * 6);
          if (hs < 0.3 && Math.abs(tgt - p.rx) < 0.06) this.rest(p, tgt);
        }
      }
      if (p.y < -0.6 && p.by < 0) { p.sunk = true; if (!p.dead) { p.dead = true; p.dT = 0; p.killer = p.blame || ''; } }   // finito in mare
    } else if (p.mode === 'down') {
      if (p.t > p.downT) { p.mode = 'getup'; p.t = 0; p.limp = false; p.lancio = null; }
    } else if (p.mode === 'getup') {   // si rialza un po' alla volta, poi scappa
      p.rx = Math.sign(p.rx) * Math.max(0, Math.abs(p.rx) - dt * (this.fo ? 1.4 : 2.2));
      p.by = p.y + Math.max(0.12, 0.95 * p.h * Math.cos(p.rx));
      if (p.rx === 0) {
        p.rag = false; p.steerT = 0; p.speed = 0;
        if (p.foe && p.hp > 40) { p.mode = 'fight'; p.t = rr(10, 20); p.atkCD = 0.7; }   // chi faceva a botte, se se la sente, ricomincia
        else { p.mode = 'flee'; p.solo = false; p.corsa = 0; p.steerT = 0; p.t = rr(6, 10); p.fv = p.type === 'elderly' ? rr(1.6, 2.2) : rr(3.4, 4.6); }
      }
    }
  }
  rest(p, tgt) {
    p.rx = tgt; p.vx = p.vz = p.vy = p.wr = 0; p.t = 0;
    if (!p.dead) { p.mode = 'down'; p.downT = rr(1.4, 3) * (p.type === 'elderly' ? 1.8 : 1); return; }
    p.mode = 'dead';
    if (p.sunk || p.pooled) return;
    p.pooled = true;
    const k = Math.sin(p.rx) * 0.3 * p.h;   // la pozza sotto il busto
    this.pool(p.x + Math.sin(p.a) * k, p.y, p.z + Math.cos(p.a) * k, rr(0.6, 0.9), 5);
    if (p.cash > 0) { const sd = Math.random() < 0.5 ? 0.6 : -0.6; this.dropCash(p.x + Math.cos(p.a) * sd, p.y, p.z - Math.sin(p.a) * sd, p.cash); }
  }
  // ---- paura: x, z da dove viene il pericolo, r fin dove arriva, k quanto è grave (1 spari e scoppi, 0,3 una scazzottata). Chi lo vede e
  // chi è a pochi metri quasi certamente; chi lo sente da dietro un angolo la metà. La folla poi si contagia (contagio)
  alarm(x, z, r, k = 1, all = false) {   // all: anche chi fa a botte (spari)
    for (const p of this.peds) {
      if (p.rag || p.dead || p.inCar || p.held || p.keep || (p.mode === 'fight' && !all) || (p.mode === 'hands' && !all)) continue;   // chi ha le mani in alto non si muove (a meno di spari); p.keep: chi ha un compito (i soccorritori) non si fa distrarre
      if (p.mode === 'fight') { p.foe = false; this.scare(p, x, z); continue; }
      const d = Math.hypot(p.x - x, p.z - z); if (d > r) continue;
      if (p.mode === 'flee' || p.mode === 'cower') { if (d < 45) { p.fx = x; p.fz = z; p.solo = false; } p.t = Math.max(p.t, p.mode === 'cower' ? 2 : 5); continue; }
      if (p.mode === 'startle' || (p.mode === 'watch' && p.poi === 'flee')) continue;
      const vede = d < 5 || this.passi.vede(x, z, p.x, p.z), g = d < 9 && vede && k > 0.35 ? Math.max(k, 0.97) : k * (1 - 0.5 * d / r) * (vede ? 1 : 0.55);
      if (Math.random() < g) this.spavento(p, x, z, g, d, vede);
      else if (vede && k > 0.35) { this.spavento(p, x, z, g, d, true); p.poi = 'watch'; }   // almeno si gira a guardare
    }
  }
  // il sussulto, con i tempi di una persona: prima chi è vicino, poi via via gli altri. g: quanto è grave per lui (0-1)
  spavento(p, x, z, g, d, vede, gen = 0) {
    for (const q of this.peds) if (q.lead === p) { q.lead = null; q.via = null; q.pref = q.a; q.aT = 0; }
    const old = p.type === 'elderly', u = Math.random(); p.lead = null; p.Z = null; p.via = null; p.talk = false; p.fx = x; p.fz = z; p.solo = false; p.gen = gen; p.ansia = 1; p.vede = vede;
    p.fv = (old ? rr(1.7, 2.3) : p.type === 'jogger' ? rr(5, 6) : rr(3.6, 5.2)) * (gen ? 0.8 : 1);
    p.poi = gen ? 'flee' : !vede ? (u < 0.7 ? 'flee' : 'walk') : d > 22 && u < 0.22 ? 'watch' : u < (old ? 0.4 : 0.15) ? 'cower' : u < (old ? 0.5 : 0.22) && d < 22 ? 'gelo' : 'flee';
    p.mode = 'startle'; p.t = rr(0.12, 0.4) + d / 110 + (old ? 0.2 : 0) + (gen ? rr(0.2, 0.7) : 0); if (!gen && vede && d < 25) p.flinch = Math.max(p.flinch, 0.55); if (!gen) this.passi.fuga(x, z, this.now);
    p.urlo = d < 25 && Math.random() < 0.4 * g;
  }
  decidi(p) {
    p.gaze = undefined; p.corsa = 0; p.steerT = 0; const o = p.poi;
    if (o === 'cower') { p.mode = 'cower'; p.cower = true; p.t = rr(2.5, 6); }
    else if (o === 'gelo') { p.mode = 'watch'; p.poi = 'flee'; p.t = p.lungo ? rr(3.5, 6) : rr(1.2, 3.5); p.lungo = false; }
    else if (o === 'watch') { p.mode = 'watch'; p.t = rr(2, 6); }
    else if (o === 'walk') { p.mode = 'walk'; p.aT = 0; p.pref = Math.atan2(p.x - p.fx, p.z - p.fz); }
    else { p.mode = 'flee'; p.t = p.gen ? rr(4, 7) : rr(9, 15); }
  }
  // al riparo o senza più fiato: si torna a camminare, svelti e lontano da lì; qualcuno prima si volta a guardare
  calma(p) {
    p.giu = false; p.frena = 1; p.alt = 0; p.via = null; p.aT = 0; p.pref = p.a; p.solo = false; if (p.post) { p.mode = 'post'; return; }
    p.steerT = 0; if (p.gen === 0 && p.ansia > 0.5 && Math.random() < 0.3) { p.mode = 'watch'; p.poi = 'walk'; p.t = rr(1.5, 4); } else p.mode = 'walk';
  }
  // chi vede gente che scappa si allontana anche lui (due passaggi al massimo, sennò scappa tutta la città)
  contagio(p) { if (p.gen > 1 || p.solo) return; const G = this.grid, ci = Math.floor(p.x / 4), cj = Math.floor(p.z / 4); for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) { const L = G.get(i * 100003 + j); if (L) for (const q of L) if (q.i !== undefined && (q.mode === 'walk' || q.mode === 'idle' || q.mode === 'talk' || q.mode === 'cross') && !q.keep && q.ansia < 0.6 && Math.random() < 0.3 && this.passi.vede(p.x, p.z, q.x, q.z)) this.spavento(q, p.fx, p.fz, 0.4, Math.hypot(q.x - p.fx, q.z - p.fz), false, p.gen + 1); } }
  // l'arma spianata spaventa anche prima dello sparo: chi se la vede puntare verso di sé, o a pochi passi e in faccia
  spianata(h) {
    const s = Math.sin(h.a), c = Math.cos(h.a);
    for (const p of this.peds) {
      if (p.rag || p.dead || p.inCar || p.held || p.keep || !(p.mode === 'walk' || p.mode === 'idle' || p.mode === 'talk' || p.mode === 'cross' || p.mode === 'post')) continue;
      const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz); if (d > 18) continue; const mira = (dx * s + dz * c) / (d || 1), guarda = -(dx * Math.sin(p.a) + dz * Math.cos(p.a)) / (d || 1);
      if (!(mira > 0.85 && guarda > -0.3) && !(d < 6 && guarda > -0.2) && !(guarda > 0.6 && d < 12)) continue; if (Math.random() > 0.4 || !this.passi.vede(h.x, h.z, p.x, p.z)) continue;
      this.spavento(p, h.x, h.z, 0.7, d, true); if (mira > 0.96 && Math.random() < 0.8) { p.poi = 'gelo'; p.t = 0.15; p.lungo = true; }   // chi è proprio nel mirino di solito resta impietrito (così lo si può rapinare)
    }
  }
  // subito, senza sussulto: chi viene colpito, tirato giù dall'auto, picchiato (la chiamano anche js/occupants.js e js/rescue.js)
  scare(p, x, z) {
    p.lead = null; p.Z = null; p.via = null; p.talk = false; p.fx = x; p.fz = z; p.stun = 0; p.steerT = 0; p.hv = 0; p.gaze = undefined; p.solo = false; p.gen = 0; p.corsa = 0; p.ansia = 1; p.alt = 0;
    const old = p.type === 'elderly';
    p.fv = old ? rr(1.7, 2.3) : p.type === 'jogger' ? rr(5, 6) : rr(3.8, 5.4); this.passi.fuga(x, z, this.now);
    if (Math.random() < (old ? 0.35 : 0.12)) { p.mode = 'cower'; p.cower = true; p.t = rr(1.5, 4); } else { p.mode = 'flee'; p.t = rr(8, 13); }
    if (Math.random() < 0.5) this.scream(p);
  }
  // via di corsa da (x, z), senza rannicchiarsi
  runAway(p, x, z) { p.hands = 0; p.give = 0; this.scare(p, x, z); p.mode = 'flee'; p.cower = false; p.t = Math.max(p.t, rr(6, 10)); }
  // ---- rapina: il giocatore tiene il pedone sotto mira con un'arma da fuoco (agganciato, da vicino). Alza le mani, si gira, dopo un
  // secondo lascia cadere i soldi (quelli che ha in tasca, o qualcosa) e scappa. I duri a volte reagiscono a pugni o scappano senza
  // pagare; chi è già stato rapinato scappa e basta; chi sta già scappando non si ferma. Chi è vicino e vede l'arma si spaventa.
  // Si può chiamare a ogni fotogramma: decide una volta sola. Restituisce true se ha alzato le mani adesso.
  rob(p, h) {
    if (p.rag || p.dead || p.inCar || p.held || p.gone || p.mode === 'hands' || p.mode === 'flee' || p.mode === 'dodge' || p.burn > 0) return false;
    if (p.mode === 'fight') { if (!p.dared) { p.dared = true; if (Math.random() < 0.5) { p.foe = false; p.guard = 0; p.atk = null; this.runAway(p, h.x, h.z); } } return false; }   // chi fa a botte: metà se la dà a gambe
    p.lead = null; p.Z = null; p.talk = false; p.atk = null; p.guard = 0; p.stun = 0; for (const q of this.peds) if (q.lead === p) q.lead = null;
    if (p.robbed) { this.runAway(p, h.x, h.z); return false; }
    p.robbed = true;
    if (p.tough && Math.random() < 0.6) {
      if (Math.random() < 0.5) { p.mode = 'fight'; p.foe = true; p.dared = true; p.cower = false; p.post = null; p.t = rr(12, 22); p.atkCD = rr(0.3, 0.6); p.fv = rr(4, 4.8); }   // reagisce
      else this.runAway(p, h.x, h.z);   // scappa senza pagare
      this.alarm(h.x, h.z, 10, 0.4); return false;
    }
    p.mode = 'hands'; p.hands = 1; p.give = 0; p.paid = false; p.cower = false; p.t = rr(0.9, 1.3);
    if (Math.random() < 0.6) this.scream(p);
    this.alarm(h.x, h.z, 10, 0.45);
    this.events.push({ t: 'hands', x: p.x, z: p.z });
    return true;
  }
  scream(p) { if (this.scrCD > 0) return; this.scrCD = 0.45; this.urla.push({ t: 'scream', x: p.x, z: p.z, f: p.sex === 'f' }); }   // urla: partono col fotogramma dopo (gli spari arrivano fuori da update, che svuota events)
  // si scappa lungo la discesa del campo di fuga (verso il riparo più vicino, per vie libere); finché non è pronto, o per chi scappa da
  // solo (in fiamme, urtato), via dal pericolo scegliendo il lato libero. In strada ci si butta, ma non davanti a un'auto
  fleeSteer(p) {
    const PS = this.passi; let ta = null;
    if (!p.solo && !(p.burn > 0)) {
      const c = PS.fuga(p.fx, p.fz, this.now);
      if (c && c.ok) {
        const o = PS.discesa(c, p.x, p.z, _d); if (o) { ta = Math.atan2(o.x - p.x, o.z - p.z); p.rip = 0; if (o.f > 60 && PS.valore(c, p.x, p.z) > 95 && Math.hypot(p.x - p.fx, p.z - p.fz) < 12 && !p.giu && Math.random() < 0.05) { p.giu = true; p.mode = 'cower'; p.cower = true; p.t = rr(3, 6); return; } }   // l'unica uscita è dalla parte di chi spara: ci si butta giù, una volta sola
        else if ((p.rip = (p.rip || 0) + 1) === 1) p.t = Math.min(p.t, rr(2.5, 5.5));   // al riparo: ancora qualche passo di corsa
      }
      if (p.corsa > 0.2 && p.corsa < 2.5 && Math.random() < 0.5) this.contagio(p);
    }
    if (ta === null) {
      const away = Math.atan2(p.x - p.fx, p.z - p.fz); let best = -1e9; ta = away;
      for (const d of DIRS) { const a = p.a + d, sx = Math.sin(a), sz = Math.cos(a), k = PS.classe(p.x + sx * 1.5, p.z + sz * 1.5); let s = 2.2 * Math.cos(a - away) + 0.5 * Math.cos(d) + 0.45 * Math.max(-2, this.pv(p.x + sx * 1.5, p.z + sz * 1.5)) + 0.35 * Math.max(-2, this.pv(p.x + sx * 3.5, p.z + sz * 3.5)); if (k === CHIUSO || k === MURO || this.blocked(p, p.x + sx * 0.9, p.z + sz * 0.9)) s -= 5; if (s > best) { best = s; ta = a; } }
    }
    const a = p.ta = this.evita(p, ta, true), sx = Math.sin(a), sz = Math.cos(a), qui = PS.classe(p.x, p.z);
    if (qui !== CARR && qui !== STR && !(p.burn > 0)) { const k = PS.classe(p.x + sx * 1.6, p.z + sz * 1.6); if ((k === CARR || k === STR) && this.arrivano(p, sx, sz, p.fv) && (p.altN = (p.altN || 0) + 1) < 8) { p.alt = 0.25; return; } } p.altN = 0;
  }
  // ---- botte
  // colpo in corso di un pedone: a metà del movimento, se il giocatore è davanti e a tiro, lo prende
  swing(p, dt, C) {
    const a = p.atk, u0 = a.u; a.u += dt / (a.n === 2 ? 0.6 : 0.42);
    if (u0 < 0.42 && a.u >= 0.42) {
      const h = C.hero, dx = h ? h.x - p.x : 0, dz = h ? h.z - p.z : 0, d = Math.hypot(dx, dz) || 1;
      if (h && !C.heroDown && d < (a.n === 2 ? 1.45 : 1.25) && Math.abs(h.y - p.y) < 1.2 && (Math.sin(p.a) * dx + Math.cos(p.a) * dz) / d > 0.5)
        this.events.push({ t: 'punch', dmg: a.n === 2 ? rr(7, 10) : rr(3, 6), kick: a.n === 2, dx: dx / d, dz: dz / d, x: p.x, z: p.z });
      else this.events.push({ t: 'swing', x: p.x, z: p.z });
    }
    if (a.u >= 1) p.atk = null;
  }
  // colpito dal giocatore: dmg salute tolta, (dx, dz) direzione del colpo. In piedi sussulta e arretra (un calcio o un colpo
  // quando è allo stremo lo butta giù); chi ha carattere si mette in guardia e risponde, gli altri scappano. A terra, i colpi lo finiscono.
  punch(p, h, dmg, kick, dx, dz, v = 0) {   // v: la velocità di chi colpisce di corsa (gt63): spinge di più, e da 4 m/s anche un pugno può buttare giù
    if (p.inCar || p.gone) return null;
    const was = p.dead;
    if (p.rag) {
      if (p.dead) return { dead: true, was };
      this.hurt(p, dmg, 'player', 'melee');
      if (p.mode === 'getup') this.knock(p, dx * 1.5, dz * 1.5, 1, 0, 2);       // si stava rialzando: ricade
      else if (p.mode === 'down') { if (p.dead) this.rest(p, p.rx); else p.downT = Math.max(p.downT, p.t + 1.5); }
      return { dead: p.dead, was };
    }
    this.hurt(p, dmg, 'player', 'melee');
    p.lead = null; p.Z = null; p.talk = false; p.cower = false; for (const q of this.peds) if (q.lead === p) q.lead = null;
    if (p.dead || kick || p.hp < 20 || (v > 4 && Math.random() < 0.35)) { const q = (kick ? 3.2 : 2.2) + v * 0.4; this.knock(p, dx * q, dz * q, kick ? 2 : 1.4, 0, kick ? 4 : 3); }
    else {
      p.flinch = 1; p.stun = 0.4; p.atk = null;
      const [nx, nz] = this.pushOut(p, p.x + dx * (0.3 + v * 0.05), p.z + dz * (0.3 + v * 0.05)); p.x = nx; p.z = nz;
      if (p.mode === 'fight') p.t = Math.max(p.t, 10);
      else if (p.tough || (p.sex === 'm' && p.type !== 'elderly' && p.type !== 'lucciola' && Math.random() < 0.3)) {
        p.mode = 'fight'; p.foe = true; p.t = rr(15, 30); p.atkCD = rr(0.4, 0.8); p.fv = rr(3.8, 4.6); p.post = null;
      } else this.scare(p, h.x, h.z);
      if (Math.random() < 0.5) this.scream(p);
    }
    this.alarm(h.x, h.z, 12, 0.3);
    return { dead: p.dead, was };
  }
  // colpito da un'arma da fuoco: dmg salute tolta, (dx, dz) direzione del colpo, k quanto sbalza (0.2 pistola … 1 fucile a pompa).
  // Chi muore o prende un colpo forte cade; gli altri sussultano e scappano (anche chi faceva a botte: davanti a un'arma si scappa)
  shot(p, h, dmg, dx, dz, k = 0.3) {
    if (p.inCar || p.gone) return null;
    const was = p.dead;
    if (p.rag) {
      if (!p.dead) this.hurt(p, dmg, 'player', 'shot');
      if (p.mode === 'down' || p.mode === 'dead') { if (p.dead && p.mode === 'down') this.rest(p, p.rx); else if (!p.dead) p.downT = Math.max(p.downT, p.t + 2); }
      else if (p.mode === 'getup') this.knock(p, dx * (1 + 3 * k), dz * (1 + 3 * k), 0.8, 0, 2);
      return { dead: p.dead, was };
    }
    this.hurt(p, dmg, 'player', 'shot'); if (p.held && p.held.cab) return { dead: p.dead, was };   // al volante: ci pensa js/drivers.js
    p.lead = null; p.Z = null; p.talk = false; p.cower = false; p.foe = false; for (const q of this.peds) if (q.lead === p) q.lead = null;
    if (p.dead || dmg >= 40 || p.hp < 25 || Math.random() < 0.35 * k) this.knock(p, dx * (1.2 + 4 * k), dz * (1.2 + 4 * k), 0.7 + 1.6 * k, 0, 1.5 + 5 * k);
    else { p.flinch = 1; p.atk = null; p.guard = 0; this.scare(p, h.x, h.z); p.stun = 0.25; p.mode = 'flee'; p.cower = false; p.t = Math.max(p.t, 6); this.scream(p); }
    return { dead: p.dead, was };
  }
  // urtato da chi corre: chi è un tipo deciso si gira e spinge, gli altri si fermano o si allontanano
  barged(p, h, dx, dz) {
    if (p.keep) { p.stun = 0.3; return; }
    p.lead = null; p.Z = null; p.talk = false;
    if (p.tough && Math.random() < 0.6) { p.mode = 'angry'; p.t = 0.45; p.shoved = false; p.stun = 0; p.ta = Math.atan2(h.x - p.x, h.z - p.z); return; }
    p.stun = 0.7; p.ta = Math.atan2(dx, dz);
    if (Math.random() < 0.3) { p.mode = 'flee'; p.solo = true; p.corsa = 0; p.t = rr(1.2, 2.2); p.fx = h.x; p.fz = h.z; p.fv = rr(2.5, 3.5); }
  }
  // esplosione: chi è vicino vola via, chi è più in là scappa. Restituisce quanti ne sono morti
  blast(x, y, z, R0 = 8, by = 'player') {
    let n = 0;
    for (const p of this.peds) {
      if (p.inCar || (p.held && p.held.cab) || Math.abs(p.y - y) > 5) continue;   // chi è in auto è riparato dalla lamiera
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 0.1;
      if (d < R0) { const k = 1 - d / R0, v = 4 + 10 * k, was = p.dead; this.knock(p, dx / d * v, dz / d * v, 3 + 5 * k, 30 + 170 * k, 4 + 8 * k, by, 'blast'); if (p.dead && !was) n++; }
    }
    this.alarm(x, z, 35, 1);
    return n;
  }
  // preso dal fuoco (una molotov): corre a caso urlando e perde salute finché non cade; in mare si spegne
  ignite(p, by = 'player') {
    if (p.inCar || p.gone || p.burn > 0 || p.sunk || (p.held && p.held.cab)) return false;
    p.burn = rr(5, 7); if (!p.dead) { p.blame = by; p.how = 'fire'; }
    if (!p.rag) {
      p.lead = null; p.Z = null; p.talk = false; p.cower = false; p.atk = null; p.guard = 0; p.foe = false; p.stun = 0;
      p.mode = 'flee'; p.t = p.burn + 2; p.fv = rr(4.4, 5.6); p.fx = p.x + rr(-2, 2); p.fz = p.z + rr(-2, 2); p.steerT = 0; p.zig = rr(0.4, 0.9);
      for (const q of this.peds) if (q.lead === p) q.lead = null;
    }
    this.scrCD = 0; this.scream(p); this.alarm(p.x, p.z, 16, 0.8);
    return true;
  }
  burning(p, dt) {
    p.burn -= dt;
    if (p.y < -0.6 || p.sunk) { p.burn = 0; return; }
    const was = p.dead; this.hurt(p, 15 * dt);
    if (p.dead && !was) this.events.push({ t: 'burnt', x: p.x, z: p.z });
    if (p.rag) return;
    if (p.dead) { this.knock(p, Math.sin(p.a) * 1.2, Math.cos(p.a) * 1.2, 0.5, 0, 2.5); return; }   // non ce la fa più: cade in avanti
    if (p.mode !== 'flee') { p.mode = 'flee'; p.cower = false; p.atk = null; p.fv = rr(4.4, 5.6); }
    p.t = Math.max(p.t, p.burn + 1.5);
    if ((p.zig -= dt) <= 0) { p.zig = rr(0.5, 1.1); p.fx = p.x + rr(-3, 3); p.fz = p.z + rr(-3, 3); p.steerT = 0; if (Math.random() < 0.5) this.scream(p); }   // a zig zag
  }
  // ---- sangue: macchie piatte sul terreno (inclinate come lui) che si allargano; g = quanto ci mettono
  pool(x, y, z, rm, g) {
    const W = this.world, B = this.blood, o = B.length < 32 ? {} : B.shift(), e = 0.4, h = W.surfaceAt(x, z, y + 0.5);
    const gx = (W.surfaceAt(x + e, z, y + 0.5) - W.surfaceAt(x - e, z, y + 0.5)) / (2 * e), gz = (W.surfaceAt(x, z + e, y + 0.5) - W.surfaceAt(x, z - e, y + 0.5)) / (2 * e);
    _p.set(-clamp(gx, -0.6, 0.6), 1, -clamp(gz, -0.6, 0.6)).normalize();
    o.q = new THREE.Quaternion().setFromUnitVectors(UP, _p).multiply(_q.setFromAxisAngle(UP, Math.random() * 6.28));
    Object.assign(o, { x, y: h + 0.035, z, rm, g, t: 0, life: g > 2 ? 150 : 60, sx: rr(0.75, 1.25) });
    B.push(o);
  }
  drawBlood(dt) {
    const B = this.blood, M = this.bloodM;
    for (let k = B.length - 1; k >= 0; k--) if ((B[k].t += dt) > B[k].life + 4) B.splice(k, 1);
    for (let k = 0; k < B.length; k++) {
      const o = B[k]; let r = o.rm * (1 - Math.exp(-o.t / o.g)); if (o.t > o.life) r *= Math.max(0, 1 - (o.t - o.life) / 4);
      M.setMatrixAt(k, _m.compose(_p.set(o.x, o.y, o.z), o.q, _s.set(r * o.sx, 1, r / o.sx)));
    }
    M.count = B.length; M.visible = B.length > 0; if (M.visible) manda(M.instanceMatrix, B.length);
  }
  // ---- soldi a terra: girano a mezz'aria finché qualcuno non ci passa sopra (a piedi o col veicolo)
  dropCash(x, y, z, v) { if (this.cash.length >= 24) this.cash.shift(); this.cash.push({ x, y: this.world.surfaceAt(x, z, y + 0.5), z, v, t: 0, a: Math.random() * 6.28 }); }
  updCash(dt, C) {
    const L = this.cash, M = this.cashM, h = C.hero, K = C.car;
    for (let k = L.length - 1; k >= 0; k--) {
      const o = L[k]; o.t += dt;
      let take = false;
      if (h) take = (h.x - o.x) ** 2 + (h.z - o.z) ** 2 < 1.2 * 1.2 && Math.abs(h.y - o.y) < 1.6;
      else if (C.driving && K && Math.abs(K.y - o.y) < 2) { const dx = o.x - K.x, dz = o.z - K.z, s = Math.sin(K.yaw), c = Math.cos(K.yaw); take = Math.abs(dx * s + dz * c) < K.L / 2 + 0.5 && Math.abs(dx * c - dz * s) < K.W / 2 + 0.5; }
      if (take) { this.events.push({ t: 'cash', v: o.v, x: o.x, z: o.z }); L.splice(k, 1); continue; }
      if (o.t > 90 || (o.x - C.x) ** 2 + (o.z - C.z) ** 2 > 130 * 130) L.splice(k, 1);
    }
    for (let k = 0; k < L.length; k++) {
      const o = L[k]; _q.setFromAxisAngle(UP, o.a + o.t * 2.4);
      M.setMatrixAt(k, _m.compose(_p.set(o.x, o.y + 0.3 + 0.06 * Math.sin(o.t * 3), o.z), _q, _s.set(1, 1, 1)));
    }
    M.count = L.length; M.visible = L.length > 0; if (M.visible) manda(M.instanceMatrix, L.length);
  }

  // ---- disegno: posa di ogni corpo e matrici dei pezzi
  // i corpi nuovi: la radice (dove sta e com'è girato) ogni fotogramma; le ossa ogni fotogramma solo da vicino, poi ogni 2, 3, 4, e quasi
  // mai per chi è fuori campo. Il burattino a blocchi si muove solo per le pose che decide lui (mani in alto, sella, ginocchio…)
  drawNew(dt, C) {
    const F = this.fo, cam = C.cam, ox = Math.round(cam.x / 64) * 64, oz = Math.round(cam.z / 64) * 64; F.position.set(ox, 0, oz);
    // vestizione: subito chi è tenuto, poi chi è vicino, poi gli altri uno per fotogramma (più in fretta se sono tanti, dopo un salto altrove); (gt67) due o tre millisecondi a testa: mai tutti insieme
    if (this.wait.length) {
      const t0 = performance.now(), W = this.wait, ms = this.fill || W.length > 14 ? Math.max(1, quota(0.3, 2, 6)) : quota(0.18, 1.5, 6), dopo = () => performance.now() - t0 > ms; let n = 0;
      for (let i = W.length - 1; i >= 0; i--) { const p = W[i]; if (p.gone) W.splice(i, 1); else if (p.held) { this.body(p, true); n++; } }
      for (let i = W.length - 1; i >= 0 && !(n && dopo()); i--) { const p = W[i]; if (p && (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 < 900) { this.body(p, true); n++; } }
      if (ms > 0.5 || ++this.nudi > 5) while (W.length && !(n && (W.length <= 6 || dopo()))) { this.body(W[0], true); n++; this.nudi = 0; }
      speso(performance.now() - t0);
    }
    for (const p of this.peds) {
      const S = F.slot[p.i]; S.hide = !S.on || (p.inCar && !p.held); if (S.hide) continue;
      const A = p.an, dx = p.x - cam.x, dz = p.z - cam.z, d2 = dx * dx + dz * dz, s = (A.s = placeScale(p.sex, p.h)); p.anT += dt;
      const seen = d2 < 16 || dx * cam.dx + dz * cam.dz > 0.3 * Math.sqrt(d2), n = (d2 < 196 ? 1 : d2 < 784 ? 2 : d2 < 2025 ? 3 : 4) * (seen ? 1 : 4);
      if (A.first || (p.held && !p.held.cab) || (p.mode === 'fly' && seen) || (this.frame + p.i) % n === 0) {
        const q = p.clip || p.cower || p.hands || p.kneel || p.ride || p.push || (p.atk && p.atk.n === 2) || p.held, B = A.B; let k = B.leg / 0.866;
        if (q && !p.rag) {
          const r = p.rig, g = r.group; r.pose(p, p.anT);
          if (p.held) { k = g.scale.x / s; g.position.set(p.x, p.y, p.z); if (p.held.q) g.quaternion.copy(p.held.q); else g.rotation.set(0, p.a, 0); g.updateMatrixWorld(true); }   // chi lo tira giù legge le sue ossa (js/board.js)
        }
        A.step(p, p.anT, p.rig.J, k); A.write(F.T, p.i); p.anT = 0;
      }
      if (p.held && p.held.q && !p.rag) { const e = p.held.q; F.root(p.i, p.x - ox, p.y, p.z - oz, e.x, e.y, e.z, e.w, s); }
      else F.root(p.i, p.x - ox, p.y + (p.rag ? 0 : p.hop), p.z - oz, 0, Math.sin(p.a / 2), 0, Math.cos(p.a / 2), s);
      if (p.rag) S.y = p.by;   // in volo il corpo è lì, non al suolo sotto
    }
    F.touch();
  }
  draw(dt, C) {
    if (this.fo) return this.drawNew(dt, C);
    const meshes = this.meshes;
    for (const p of this.peds) {
      if (p.inCar && !p.held) { for (const m of meshes) m.setMatrixAt(p.i, ZERO); continue; }
      const far = (p.x - C.cam.x) ** 2 + (p.z - C.cam.z) ** 2 > 45 * 45;
      if (far && p.mode !== 'fly' && (this.frame + p.i) % 2) continue;   // lontano: posa a fotogrammi alterni
      const r = p.rig, g = r.group;
      r.pose(p, far ? dt * 2 : dt);
      if (p.rag) {   // ruota attorno al bacino (che sta a 0,95 dell'altezza)
        const sn = Math.sin(p.rx), cs = Math.cos(p.rx), hh = 0.95 * p.h;
        g.rotation.set(0, p.a, 0); g.rotateX(p.rx); if (p.roll) g.rotateY(p.roll);   // roll: girato attorno alla schiena (da prono a supino)
        g.position.set(p.x - Math.sin(p.a) * sn * hh, p.by - cs * hh, p.z - Math.cos(p.a) * sn * hh);
      } else if (p.held && p.held.q) { g.position.set(p.x, p.y, p.z); g.quaternion.copy(p.held.q); }   // in sella si piega col mezzo
      else { g.position.set(p.x, p.y + p.hop, p.z); g.rotation.set(0, p.a, 0); }
      g.updateMatrixWorld(true);
      const parts = r.parts;
      for (let q = 0; q < parts.length; q++) meshes[q].setMatrixAt(p.i, p.mask[q] ? parts[q].matrixWorld : ZERO);
    }
    for (const m of meshes) { m.count = this.used; m.instanceMatrix.needsUpdate = true; }
  }
}
