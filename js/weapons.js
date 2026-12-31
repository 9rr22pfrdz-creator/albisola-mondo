// Armi: mazza, pistola, mitraglietta, fucile a pompa, granate, molotov, lanciarazzi (nomi generici, nessun modello vero).
// Si trovano nascoste in giro (js/pickups.js). Stanno nella fondina (invisibili) finché non si usano: si estraggono mirando,
// sparando, ricaricando o lanciando e tornano via un secondo e mezzo dopo l'ultimo uso. Due comandi separati:
// MIRA (tenuto) alza l'arma e aggancia da solo il bersaglio migliore davanti (prima chi ti sta picchiando; senza nessuno, si
// mira dove guarda la camera, col mirino); mirando si cambia bersaglio verso destra o sinistra. SPARA: un colpo a ogni
// pressione (una pressione durante la cadenza resta in attesa), tenuto premuto colpi alla cadenza massima dell'arma (la
// mitraglietta a raffica); senza mirare aggancia da solo, come nei giochi di una volta. In prima persona si spara dove si guarda.
// Granate e molotov: una pressione, un lancio. Chi resta sotto mira agganciata lo decide main.js (rapine, js/peds.js).
// Oltre alla folla si mirano e si colpiscono i bersagli extra (C.extra: piloti, commessi…) che hanno i loro metodi hit/menace.
// I colpi sono istantanei (raggi): li fermano persone, veicoli, palazzi, muri, alberi, pali e il terreno. Granate e molotov si
// lanciano a parabola verso il bersaglio (o una quindicina di metri avanti), i razzi partono dritti: li muove js/explosives.js.
// Questo modulo tiene l'inventario, la mira, i caricatori, i lanci, i traccianti e il lampo; cosa succede a chi viene colpito
// lo decide main.js.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ang = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const same = (P, Q) => P === Q || (!!P && !!Q && P.veh && Q.veh && P.ref === Q.ref);   // lo stesso bersaglio (i veicoli sono rifatti a ogni scelta)
// clip: colpi nel caricatore; give: colpi presi con l'arma; max: colpi che si possono portare; rate: secondi tra due colpi;
// reload: secondi per ricaricare; dmg: salute tolta a una persona (per pallino col fucile); range: portata (m);
// spread: dispersione (rad); push: quanto sbalza; car: salute tolta a un veicolo; loud: fin dove si sente (m);
// throw: si lancia (ne porti tanti quanti ne hai, niente caricatore); rocket: spara un razzo; veh: la mira prende anche i veicoli;
// out: cosa dice quando sono finiti
export const ARMS = {
  fist: { n: 'Pugni' },
  bat: { n: 'Mazza', melee: true },
  pistol: { n: 'Pistola', clip: 12, give: 48, max: 240, rate: 0.32, reload: 1.1, dmg: 26, range: 48, spread: 0.014, pellets: 1, push: 0.25, car: 35, loud: 42 },
  smg: { n: 'Mitraglietta', clip: 30, give: 120, max: 600, rate: 0.09, reload: 1.5, dmg: 15, range: 42, spread: 0.035, pellets: 1, push: 0.2, car: 18, loud: 46, auto: true, long: true },
  shotgun: { n: 'Fucile a pompa', clip: 6, give: 18, max: 90, rate: 1.0, reload: 2.2, dmg: 15, range: 26, spread: 0.07, pellets: 8, push: 0.9, car: 14, loud: 55, long: true },
  grenade: { n: 'Granate', one: 'Granata', give: 6, max: 30, rate: 1.0, range: 28, throw: true, veh: true, out: 'Granate finite' },
  molotov: { n: 'Molotov', one: 'Molotov', give: 6, max: 30, rate: 1.0, range: 28, throw: true, veh: true, out: 'Molotov finite' },
  rocket: { n: 'Lanciarazzi', clip: 1, give: 4, max: 20, rate: 1.0, reload: 1.9, range: 120, spread: 0, pellets: 0, loud: 70, long: true, rocket: true, veh: true, out: 'Razzi finiti' },
};
export const ORDER = ['fist', 'bat', 'pistol', 'smg', 'shotgun', 'grenade', 'molotov', 'rocket'];
export const GRAV = 12;   // gravità dei lanci (un po' più forte del vero: parabole più leggibili)
const REL = 0.5, THROW = 0.62;   // lancio: a metà del movimento l'oggetto parte; durata del movimento (s)
const HOLD = 1.5, BUF = 0.25;
const PULL = 0.2, AUTO = 0.22;   // mira assistita: quanto tirare (rad) per sganciare un bersaglio; SPARA tenuto: dopo quanto parte la raffica    // secondi in mano dopo l'ultimo uso (poi in fondina); attesa di una pressione fatta durante la cadenza

// icone per l'interfaccia (sagome bianche); il pugno sta in js/icone.js
const svg = (vb, d) => `<svg viewBox="${vb}" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
export const ICON = {
  bat: svg('0 0 64 24', 'M3 13.5h7l46-5.2c3.5-.4 5.5 1.2 5.5 3.7s-2 4.1-5.5 3.7L10 10.5H3z'),
  pistol: svg('0 0 64 40', 'M8 7h50v4h-2v5H30l-2 3h-3l-3 15H10l5-18H8z M24 19h4l-1 5h-4z'),
  smg: svg('0 0 64 40', 'M2 12h10v-2h40v3h10v4H52v4H38l-2 15h-6l1-15h-7l-2 9h-6l2-9h-4v-4H6v3H2z'),
  shotgun: svg('0 0 64 28', 'M1 15l13-4h10v-2h39v4H50v4H36v-3h-9l-3 5h-8L5 22H1z'),
  grenade: svg('0 0 40 40', 'M17 3h8v5h-8z M26 5h7v3l-7 2z M21 9c8 0 13 6 13 14s-5 15-13 15S8 31 8 23 13 9 21 9z'),
  molotov: svg('0 0 40 40', 'M18 1c3 2 4 4 2 6 3 0 3 3 1 4h-3c-3-1-2-5 0-10z M17 11h6v7c5 2 7 6 7 10v10H10V28c0-4 2-8 7-10z'),
  rocket: svg('0 0 64 28', 'M1 10h6l3 2h36l10-4 7 4v4l-7 4-10-4H34v3h-5l-1 6h-6l1-6h-3v-3H10l-3 2H1z'),
};

// ---- modelli: canna lungo +Z, sopra +Y, origine nell'impugnatura
const MATS = {};
const mat = (c) => MATS[c] || (MATS[c] = new THREE.MeshLambertMaterial({ color: c }));
const box = (w, h, d, c, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; return m; };
const tube = (r0, r1, l, c, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, 10).rotateX(Math.PI / 2), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const STEEL = '#2b2d31', BLACK = '#17181a', WOOD = '#6e4526', LIGHT = '#b98a56', OLIVE = '#4a5530', GLASS = '#3d7a46', RAG = '#d9cfb2', WARHEAD = '#3a4228';
export function armMesh(k) {
  const g = new THREE.Group(); let mz;
  if (k === 'bat') {
    g.add(tube(0.034, 0.015, 0.8, LIGHT, 0, 0, 0.36), tube(0.022, 0.022, 0.025, LIGHT, 0, 0, -0.05));
    mz = [0, 0, 0.74];
  } else if (k === 'pistol') {
    g.add(box(0.03, 0.036, 0.19, STEEL, 0, 0.05, 0.06), box(0.028, 0.1, 0.044, BLACK, 0, 0.0, -0.005, -0.22), box(0.006, 0.03, 0.04, BLACK, 0, 0.02, 0.04));
    mz = [0, 0.05, 0.16];
  } else if (k === 'smg') {
    g.add(box(0.044, 0.07, 0.29, STEEL, 0, 0.05, 0.07), tube(0.012, 0.012, 0.09, BLACK, 0, 0.055, 0.26), box(0.03, 0.17, 0.042, BLACK, 0, -0.06, 0.13),
      box(0.034, 0.1, 0.044, BLACK, 0, -0.02, -0.02, -0.2), box(0.016, 0.016, 0.22, BLACK, 0, 0.06, -0.17), box(0.016, 0.07, 0.016, BLACK, 0, 0.03, -0.28));
    mz = [0, 0.055, 0.31];
  } else if (k === 'shotgun') {
    g.add(box(0.05, 0.075, 0.2, STEEL, 0, 0.05, 0.03), tube(0.017, 0.017, 0.6, STEEL, 0, 0.075, 0.43), tube(0.014, 0.014, 0.46, BLACK, 0, 0.04, 0.36),
      box(0.05, 0.05, 0.17, WOOD, 0, 0.04, 0.31), box(0.044, 0.085, 0.3, WOOD, 0, 0.0, -0.2, 0.14), box(0.036, 0.09, 0.045, WOOD, 0, -0.03, -0.03, -0.25));
    mz = [0, 0.075, 0.74];
  } else if (k === 'grenade') {   // origine al centro, nel pugno
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(OLIVE)); b.scale.set(1, 1.25, 1); b.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.03, 8), mat(STEEL)); cap.position.y = 0.065; cap.castShadow = true;
    g.add(b, cap, box(0.012, 0.075, 0.016, STEEL, 0.03, 0.03, 0)); mz = [0, 0, 0];
  } else if (k === 'molotov') {   // bottiglia con lo straccio
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 10), mat(GLASS)), n = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.08, 8), mat(GLASS));
    n.position.y = 0.11; const r = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.03), mat(RAG)); r.position.y = 0.17; r.rotation.z = 0.25;
    for (const q of [b, n, r]) { q.castShadow = true; g.add(q); }
    mz = [0, 0.19, 0];
  } else if (k === 'rocket') {   // tubo in spalla: l'asse 0.16 sopra l'impugnatura, dalla bocca (davanti) allo scarico (dietro)
    g.add(tube(0.065, 0.065, 1.1, OLIVE, 0, 0.16, 0.05), tube(0.085, 0.07, 0.14, OLIVE, 0, 0.16, 0.62), tube(0.07, 0.085, 0.1, BLACK, 0, 0.16, -0.52),
      box(0.035, 0.12, 0.05, BLACK, 0, 0.05, 0, -0.15), box(0.035, 0.11, 0.045, BLACK, 0, 0.06, 0.28), box(0.03, 0.06, 0.09, BLACK, -0.075, 0.2, 0.12));
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 10).rotateX(Math.PI / 2), mat(WARHEAD)); w.position.set(0, 0.16, 0.78); w.castShadow = true; g.add(w); g.userData.war = w;
    g.userData.bk = new THREE.Vector3(0, 0.16, -0.6);
    mz = [0, 0.16, 0.7];
  }
  g.userData.mz = new THREE.Vector3(...mz);
  return g;
}

// ---- un lampo a stella (sprite additivo)
function flashTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.25, 'rgba(255,200,90,.85)'); g.addColorStop(1, 'rgba(255,120,20,0)');
  x.fillStyle = g; x.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 9 : 31; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
  x.closePath(); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const NT = 40;   // traccianti contemporanei
const _v = new THREE.Vector3();
export class Arms {
  constructor(scene, world, HM) {
    this.scene = scene; this.W = world; this.HM = HM;
    this.inv = {}; this.clip = {}; for (const k of ORDER) { this.inv[k] = k === 'fist' ? 1 : 0; if (ARMS[k].clip) this.clip[k] = 0; }
    this.thru = []; this.ray = null; this.C = null;   // ray: le facce vere dei veicoli (js/main.js)
    this.cur = 'fist'; this.cd = 0; this.rl = 0; this.pump = 0; this.q = 0; this.lock = null; this.lockT = 0; this.losT = 0; this.held = 0; this.aim = 0; this.kick = 0; this.lastShot = -9; this.t = 0; this.th = 0;
    this.yaw = 0; this.pitch = 0; this.events = []; this.cols = [];
    // fondina e mira: drawn = arma in mano (visibile); useT = ultimo uso; aiming = MIRA tenuta con un'arma da tiro; free = mira
    // libera (nessuno agganciato, si mira dove guarda la camera); aimT = da quanto il bersaglio agganciato è sotto mira con l'arma alzata
    this.drawn = false; this.useT = -9; this.meleeT = -9; this.aimHeld = false; this.aiming = false; this.free = false; this.aimT = 0; this.relock = 0; this.pickT = -9; this.shots = 0; this.pullY = this.pullP = 0; this.ign = null; this.ignT = 0;
    this.pointed = null; this.ptT = 0;   // in prima persona: chi sta nel mirino (non agganciato)
    this.rq = 0; this.rlEnd = -9;         // ricarica chiesta a mano (resta in attesa un attimo, es. a metà salto); quando è finita l'ultima
    this.mesh = {};
    for (const k of ORDER) {
      if (k === 'fist') continue;
      const m = armMesh(k); m.visible = false; this.mesh[k] = m;
      if (k !== 'bat') m.scale.setScalar(1.2);   // un po' più grandi del vero: si leggono meglio da dietro
      if (ARMS[k].long) HM.J.gun.add(m);
      else { HM.J.hand.add(m); if (ARMS[k].throw) m.position.set(0, -0.02, 0.03); else m.rotation.x = k === 'pistol' ? Math.PI / 2 : -0.3; }
    }
    // traccianti: segmenti additivi che si spengono in un attimo
    const g = new THREE.BufferGeometry(); this.tp = new Float32Array(NT * 6); this.tc = new Float32Array(NT * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.tp, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.tc, 3).setUsage(THREE.DynamicDrawUsage));
    this.tr = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.tr.frustumCulled = false; this.tr.renderOrder = 7; scene.add(this.tr); this.tl = []; this.tg = g;
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.flash.visible = false; this.flashT = 0; scene.add(this.flash);
    // segno sopra chi è agganciato: una piramide rovesciata che gira, verde → rossa con la sua salute
    this.mark = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#4cd964', depthTest: false, transparent: true, opacity: 0.9 }));
    this.mark.renderOrder = 8; this.mark.visible = false; scene.add(this.mark);
  }
  // ---- inventario
  has(k) { return this.inv[k] > 0; }
  gun() { const A = ARMS[this.cur]; return !!(A.clip || A.throw); }   // arma a distanza: si mira e si spara (o si lancia)
  firearm() { return !!ARMS[this.cur].clip; }                          // arma da fuoco (col caricatore): fa alzare le mani, si ricarica
  get target() { return this.lock || this.pointed; }                   // chi è sotto mira: agganciato o, in prima persona, nel mirino
  // R ricarica solo se c'è da ricaricare (altrimenti rimette in strada): arma da fuoco, fuori dall'acqua, caricatore non pieno e
  // colpi di riserva; mentre ricarica e subito dopo il tasto si ignora (chi lo preme due volte non si ritrova spostato)
  reloadable(h) {
    const k = this.cur, A = ARMS[k]; if (!A.clip || h.swim) return false;
    return this.rl > 0 || this.rq > 0 || this.t - this.rlEnd < 1 || (this.clip[k] < A.clip && this.inv[k] > this.clip[k]);
  }
  wants(k) { return k === 'bat' ? !this.inv.bat : this.inv[k] < ARMS[k].max; }
  give(k, n) {
    if (!this.wants(k)) return false;
    const fresh = !this.inv[k];
    if (k === 'bat') this.inv.bat = 1;
    else { this.inv[k] = Math.min(ARMS[k].max, this.inv[k] + (n ?? ARMS[k].give)); if (ARMS[k].clip && !this.clip[k]) this.clip[k] = Math.min(ARMS[k].clip, this.inv[k]); }
    if (fresh || this.cur === 'fist') this.select(k);
    return true;
  }
  select(k) { if (!this.has(k) || k === this.cur || this.th > 0) return; this.cur = k; this.rl = 0; this.cd = Math.max(this.cd, 0.25); this.pump = 0; this.lock = null; this.aim = 0; this.aimT = 0; this.q = 0; this.aimHeld = false; this.pointed = null; this.ptT = 0; this.rq = 0; }   // cambiando arma mirando: si riaggancia
  next(dir = 1) {
    const i0 = ORDER.indexOf(this.cur);
    for (let s = 1; s <= ORDER.length; s++) { const k = ORDER[(i0 + dir * s + ORDER.length * 9) % ORDER.length]; if (this.has(k)) { this.select(k); return k; } }
    return this.cur;
  }
  clear() { for (const k of ORDER) if (k !== 'fist') this.inv[k] = 0; for (const k in this.clip) this.clip[k] = 0; this.cur = 'fist'; this.lock = null; this.rl = 0; this.aim = 0; this.th = 0; this.q = 0; this.aimT = 0; this.useT = -9; this.drawn = false; this.aiming = false; this.free = false; this.pointed = null; this.rq = 0; }
  save() { return { inv: { ...this.inv }, clip: { ...this.clip }, cur: this.cur }; }
  load(o) {
    if (!o || !o.inv) return;
    for (const k of ORDER) if (k !== 'fist') this.inv[k] = clamp(Math.round(+o.inv[k] || 0), 0, ARMS[k].max || 1);
    for (const k in this.clip) this.clip[k] = clamp(Math.round(+(o.clip || {})[k] || 0), 0, Math.min(ARMS[k].clip, this.inv[k]));
    this.cur = this.has(o.cur) ? o.cur : 'fist';
  }
  // testo per l'interfaccia: colpi nel caricatore e di riserva
  ammo() { const k = this.cur, A = ARMS[k]; if (A.throw) return String(this.inv[k]); if (!A.clip) return ''; return this.rl > 0 ? '…' : this.clip[k] + ' · ' + (this.inv[k] - this.clip[k]); }

  // ---- mira (prima della posa). C: { hero, aim (MIRA tenuta), fire (SPARA tenuto), firePress (SPARA premuto in questo fotogramma),
  // next (±1: bersaglio successivo a destra o a sinistra, mirando), melee (pugno o colpo di mazza in corso), can (si può sparare),
  // first (prima persona), free (camera alle spalle: senza bersaglio si mira dove guarda), cy, cp (direzione della camera), cam
  // (posizione della camera), peds, extra (bersagli extra, contratto C1), boxes (veicoli), show, speed }.
  // Estrae o rimette l'arma nella fondina, aggancia il bersaglio, gira il personaggio e prepara hero.arm per la posa.
  aimStep(dt, C) {
    this.C = C;
    this.t += dt; this.kick = Math.max(0, this.kick - dt * 8); if (this.flashT > 0 && (this.flashT -= dt) <= 0) this.flash.visible = false;
    const A = ARMS[this.cur], h = C.hero, far = !!(A.clip || A.throw);
    this.q = Math.max(0, this.q - dt); if (C.firePress && C.can) this.q = BUF;   // pressione durante la cadenza: il colpo parte appena si può
    const aimPress = !!C.aim && !this.aimHeld; this.aimHeld = !!C.aim;
    if ((C.can && (C.aim || C.fire || this.q > 0)) || this.rl > 0 || this.th > 0) this.useT = this.t;   // si usa: in mano
    const war = this.mesh.rocket.userData.war; war.visible = this.clip.rocket > 0 && !(this.cur === 'rocket' && this.rl > 0);
    if (!far || !C.can) {   // pugni, mazza, o un'arma quando non si può sparare (in aria, a terra, nuotando)
      this.lock = null; this.pointed = null; this.held = 0; this.aimT = 0; this.free = false; this.aiming = false; this.relock = 0; this.mark.visible = false;
      this.aimHeld = false;   // tornando a poter sparare con MIRA ancora tenuta si riaggancia come a una pressione nuova
      let up = false;
      if (this.cur === 'bat') { if (C.melee || (C.aim && C.can)) this.meleeT = this.t; up = !!C.aim && C.can; }   // la mazza: solo mentre si colpisce o si mira
      this.aim = clamp(this.aim + (up ? dt * 8 : -dt * 6), 0, 1);
      this.drawn = !h.swim && (this.cur === 'bat' ? this.t - this.meleeT < 0.45 : far && this.t - this.useT < HOLD);
      this.showMesh(C, A);
      h.arm = this.drawn ? { k: this.cur, aim: this.aim, p: 0, kick: 0, th: this.th } : null;
      return;
    }
    this.drawn = this.t - this.useT < HOLD; this.aiming = !!C.aim;
    this.showMesh(C, A);
    const press = C.fire && this.held === 0; this.held = C.fire ? this.held + dt : 0;
    const up = C.aim || C.fire || this.q > 0 || this.t - this.lastShot < 0.9 || this.rl > 0 || this.th > 0; this.aim = clamp(this.aim + (up ? dt * 11 : -dt * 4), 0, 1);
    const L0 = this.target; this.free = false;
    if (C.first) {   // in prima persona non si aggancia: si spara dove si guarda, e sotto mira c'è chi sta nel mirino (entro 14 m)
      this.lock = null; this.yaw = C.cy; this.pitch = C.cp;
      if (!C.aim || !C.cam) this.pointed = null;
      else if ((this.ptT -= dt) <= 0) {
        this.ptT = 0.1; const e = C.cam, R = 14, cp = Math.cos(C.cp), dx = Math.sin(C.cy) * cp, dy = Math.sin(C.cp), dz = Math.cos(C.cy) * cp;
        this.cols.length = 0; this.W.nearColliders(e.x + dx * R / 2, e.z + dz * R / 2, R / 2 + 1.5, this.cols);
        const H = this.cast(e.x, e.y, e.z, dx, dy, dz, R, C); this.pointed = H.kind === 'ped' && !H.ref.dead ? H.ref : null;
      }
    }
    else {
      this.pointed = null; this.ptT = 0;   // il mirino della prima persona non conta più (si è appena cambiata camera)
      const assist = C.aim && C.free && C.cam;   // mira assistita (gt47b): la camera è il mirino, si sposta col dito, la levetta o il mouse
      const relock = assist ? 0 : 0.35;          // con la mira assistita un bersaglio perso non ne aggancia un altro da solo
      if (this.lock && !this.valid(this.lock, h, A, C)) { this.lock = null; if (C.aim) this.relock = relock; }   // caduto, morto, troppo lontano o sparito
      if (this.lock && (this.losT -= dt) <= 0) { this.losT = 0.25; if (!this.sees(h, this.lock)) { this.lock = null; if (C.aim) this.relock = relock; } }
      const ly = (C.look && C.look.y) || 0, lp = (C.look && C.look.p) || 0;
      if (this.ignT > 0) this.ignT -= dt;
      if (this.th > 0) { /* durante il lancio il bersaglio non cambia */ }
      else if (aimPress) { this.lock = this.pick(h, A, C); this.relock = 0; this.pullY = this.pullP = 0; this.ign = null; }
      else if (C.aim && C.next) { this.lock = this.cycle(h, A, C, C.next); this.pullY = this.pullP = 0; }
      else if (C.aim && !this.lock && this.relock > 0) { if ((this.relock -= dt) <= 0) this.lock = this.pick(h, A, C); }   // perso il bersaglio mirando: il prossimo
      else if (assist && this.lock) {
        // agganciato: spostare la mira tira via dal bersaglio, che resiste (il mirino scivola un poco); oltre PULL si sgancia
        // e quel bersaglio non riaggancia finché il mirino non gli si è allontanato
        const k = Math.exp(-dt * 1.6); this.pullY = this.pullY * k + ly; this.pullP = this.pullP * k + lp;
        if (Math.hypot(this.pullY, this.pullP * 1.4) > PULL) { this.ign = this.lock; this.ignT = 2.5; this.lock = null; this.unY = this.pullY; this.unP = this.pullP; this.pullY = this.pullP = 0; }
      } else if (assist) {
        // libera: il mirino al centro; passandoci vicino un bersaglio si aggancia (calamita), più largo da vicino
        this.pullY = this.pullP = 0;
        if (this.ign && (this.ignT <= 0 || this.offAim(this.ign, C) > this.snapOf(this.ign, C) * 2)) this.ign = null;
        let best = null, bs = 1e9;
        this.cands(h, A, C, (P) => { if (this.ign && same(P, this.ign)) return; const o = this.offAim(P, C), sn = this.snapOf(P, C); if (o < sn && o / sn < bs && this.sees(h, P)) { bs = o / sn; best = P; } });
        if (best) this.lock = best;
      }
      else if (!C.aim && !this.lock && (press || C.firePress || ((C.fire || this.q > 0) && this.t - this.pickT > 0.25))) { this.lock = this.pick(h, A, C); this.pickT = this.t; }   // spara senza mirare: aggancio rapido
      if (!C.aim) this.relock = 0;
      if (this.lock && !C.aim && !C.fire && this.q <= 0 && this.t - this.lastShot > 0.9 && !(this.th > 0)) this.lock = null;
      if (this.lock) {
        const S = this.spot(this.lock), ty = S[1], dx = S[0] - h.x, dz = S[2] - h.z;
        this.yaw = Math.atan2(dx, dz); this.pitch = Math.atan2(ty - (h.y + 1.4), Math.hypot(dx, dz));
      } else if (C.aim && C.free && C.cam) {   // mira libera: verso il punto che la camera ha al centro (lontano 30 m), il mirino è lì
        const e = C.cam, cp = Math.cos(C.cp), dx = Math.sin(C.cy) * cp, dy = Math.sin(C.cp), dz = Math.cos(C.cy) * cp;
        const t0 = Math.max(0, (h.x - e.x) * dx + (h.y + 1.4 - e.y) * dy + (h.z - e.z) * dz) + 30, px = e.x + dx * t0 - h.x, pz = e.z + dz * t0 - h.z;
        this.yaw = Math.atan2(px, pz); this.pitch = Math.atan2(e.y + dy * t0 - (h.y + 1.4), Math.hypot(px, pz)); this.free = true;
      } else { this.yaw = h.a; this.pitch = -Math.atan2(1.4, A.range * 0.8); }   // senza bersaglio: dritto davanti, scendendo fino a terra all'80% della gittata
      if (this.aim > 0.05 && (this.lock || this.free)) { h.fisso = 2; h.a += ang(this.yaw - h.a) * Math.min(1, dt * 16); }   // ci si gira verso il bersaglio (in un attimo)
    }
    // da quanto il bersaglio (agganciato o nel mirino) è sotto mira con l'arma alzata (MIRA tenuta): serve alle rapine
    const T = this.target; if (!same(T, L0)) this.aimT = 0;
    this.aimT = T && !T.veh && C.aim && this.aim > 0.7 ? this.aimT + dt : 0;
    h.arm = this.drawn ? { k: this.cur, aim: this.aim, p: this.pitch, kick: this.kick, th: this.th } : null;
    // segno sul bersaglio
    const P = this.lock; this.mark.visible = !!P;
    if (P) {
      const hp = clamp(this.hpOf(P), 0, 1); this.mark.material.color.setRGB(hp < 0.5 ? 1 : 2 * (1 - hp), hp < 0.5 ? 2 * hp : 1, 0.25);
      this.mark.position.set(P.x, (P.veh ? P.y + P.H + 0.5 : P.rag ? (P.by ?? P.y) + 0.7 : P.at ? P.at[1] + 0.75 : P.y + 1.95 * (P.h || 1)) + 0.05 * Math.sin(this.t * 5), P.z); this.mark.rotation.y = this.t * 3;
    }
  }
  // l'arma in mano si vede solo fuori dalla fondina (lanciata: la mano resta vuota fino alla prossima)
  showMesh(C, A) { for (const k in this.mesh) this.mesh[k].visible = C.show && this.drawn && k === this.cur && !(A.throw && (this.th >= REL || !this.inv[k])); }
  // in auto o a bordo: armi nascoste, niente mira
  idle() { for (const k in this.mesh) this.mesh[k].visible = false; this.mark.visible = false; this.lock = null; this.aim = 0; this.held = 0; this.q = 0; this.th = 0; this.drawn = false; this.useT = -9; this.aiming = false; this.free = false; this.aimT = 0; this.aimHeld = false; this.relock = 0; this.pointed = null; this.rq = 0; }
  // bersagli: persone (oggetti della folla) o veicoli ({ veh, ref: veicolo lasciato, del traffico o in sosta, H: altezza }; la posizione è quella del veicolo)
  vlock(b) { const r = b.ref; if (b.kind === 'parked') return { veh: true, ref: r, kind: 'parked', H: b.H, x: b.x, y: b.y, z: b.z }; return { veh: true, ref: r, kind: b.kind, H: b.H, get x() { return r.x; }, get y() { return r.y; }, get z() { return r.z; } }; }
  hpOf(P) { if (!P.veh) return P.hp / 100; const D = P.ref.M ? P.ref.M.dmg : P.ref.dmg; return D ? D.hp / 1000 : 1; }
  // quanto il bersaglio è lontano dal centro del mirino (angolo dalla camera) e quanto vicino deve passarci per agganciarsi
  offAim(P, C) {   // in verticale conta la metà: i bersagli stanno quasi tutti a terra e la camera alle spalle guarda un po' giù
    const e = C.cam, S = this.spot(P), dx = S[0] - e.x, dy = S[1] - e.y, dz = S[2] - e.z;
    return Math.hypot(ang(Math.atan2(dx, dz) - C.cy), (Math.atan2(dy, Math.hypot(dx, dz)) - C.cp) * 0.5);
  }
  snapOf(P, C) { const d = Math.hypot(P.x - C.cam.x, P.z - C.cam.z) || 1; return clamp(0.045 + (P.veh ? 1.2 : 0.45) / d, 0.05, 0.2); }
  aimY(P) { return P.veh ? P.y + P.H * 0.5 : P.rag ? (P.by ?? P.y + 0.3) : P.y + 1.2 * (P.h || 1); }
  // dove si mira: al collo di chi sta al volante (p.at, js/drivers.js), al petto degli altri
  spot(P) { return P.at || [P.x, this.aimY(P), P.z]; }
  valid(P, h, A, C) {
    if (P.veh) { const r = P.ref; if (r.dead || r.wreck || (r.M && r.M.dead) || r.gone || r._gone) return false; }
    else if (P.gone || P.inCar || P.dead) return false;
    else if (C && C.peds && !C.peds.includes(P) && !(C.extra && C.extra.includes(P))) return false;   // non è più fra i mirabili (un bersaglio extra che il fornitore non dà più)
    return Math.hypot(P.x - h.x, P.z - h.z) < (P.at ? Math.min(A.range, P.view + 3) : A.range) && Math.abs(P.y - h.y) < 8;
  }
  sees(h, P) {
    if (P.at && this.t - (P.seeT ?? -9) < 0.12) return P.seen;   // al volante: si ricontrolla ogni tanto (i vetri costano di più)
    const S = this.spot(P), ox = h.x, oy = h.y + 1.4, oz = h.z, dx = S[0] - ox, dy = S[1] - oy, dz = S[2] - oz, L = Math.hypot(dx, dy, dz) || 1, end = L - (P.veh ? 2.2 : P.at ? 0.1 : 0.4);
    this.cols.length = 0; this.W.nearColliders((ox + S[0]) / 2, (oz + S[2]) / 2, L / 2 + 1.5, this.cols);
    const ok = this.wall(ox, oy, oz, dx / L, dy / L, dz / L, end).t >= end; if (!P.at) return ok;
    P.seeT = this.t; return (P.seen = ok && this.cars(ox, oy, oz, dx / L, dy / L, dz / L, end) >= end);   // in mezzo solo vetri: niente lamiera
  }
  // il bersaglio: chi è a tiro davanti (o dove guarda la camera), si vede, ed è vicino; chi fa a botte con te prima di tutti.
  // Con le armi che servono contro i veicoli anche quelli (il lanciarazzi li preferisce). Persone: la folla e i bersagli extra
  pick(h, A, C) {
    let best = null, bs = 1e9;
    this.cands(h, A, C, (P, d, c, kind) => {
      const s = kind === 'veh' ? d * (1.7 - c) * (A.rocket ? 0.5 : 1.3) : d * (1.7 - c) * (P.mode === 'fight' ? 0.35 : 1) * (P.rag ? 1.6 : 1) * (P.at ? 1.8 : 1);
      if (s < bs && this.sees(h, P)) { bs = s; best = P; }
    });
    return best;
  }
  // il bersaglio successivo verso destra (dir 1) o sinistra (-1) rispetto a quello agganciato, girando; senza nessuno agganciato il migliore
  cycle(h, A, C, dir) {
    const P0 = this.lock; if (!P0) return this.pick(h, A, C);
    const a0 = Math.atan2(P0.x - h.x, P0.z - h.z); let best = P0, bs = 1e9;
    this.cands(h, A, C, (P) => {
      if (same(P, P0)) return;
      let r = -dir * ang(Math.atan2(P.x - h.x, P.z - h.z) - a0); if (r <= 1e-3) r += 2 * Math.PI;   // a destra l'angolo cala
      if (r < bs && this.sees(h, P)) { bs = r; best = P; }
    });
    return best;
  }
  // chi può essere agganciato: f(P, distanza, quanto è davanti 0..1, 'ped' | 'veh')
  cands(h, A, C, f) {
    const fa = [h.a, C.cy], R = Math.min(A.range * 0.92, 60);
    const cone = (dx, dz, d) => { let c = -1; for (const a of fa) c = Math.max(c, (Math.sin(a) * dx + Math.cos(a) * dz) / d); return c; };
    for (const L of [C.peds, C.extra]) if (L) for (const p of L) {
      if (p.gone || p.inCar || p.dead || (p.held && p.held.cab && !p.at)) continue;
      const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz); if (d > (p.at ? Math.min(R, p.view) : R) || d < 0.3 || Math.abs(p.y - h.y) > 6) continue;
      const c = cone(dx, dz, d); if (c < (p.at ? 0.8 : 0.45)) continue;   // chi è in auto solo se ci si guarda davanti
      f(p, d, c, 'ped');
    }
    if (A.veh) for (const b of C.boxes || []) {
      if (b.kind === 'mine' || !b.ref) continue; const r = b.ref; if (r.dead || r.wreck || (r.M && r.M.dead) || r._gone) continue;
      const dx = b.x - h.x, dz = b.z - h.z, d = Math.hypot(dx, dz); if (d > R || d < 2 || Math.abs(b.y - h.y) > 6) continue;
      const c = cone(dx, dz, d); if (c < (b.kind === 'parked' ? 0.8 : 0.45)) continue;   // le auto in sosta solo se ci si guarda davanti
      f(this.vlock(b), d, c, 'veh');
    }
  }
  // dove guarda la camera: il primo ostacolo lungo lo sguardo (entro R). e: l'occhio (in prima persona) o la camera alle spalle;
  // in terza persona il raggio parte all'altezza del personaggio (niente di quello che sta tra la camera e lui)
  aimPoint(C, R, e = C.eye) {
    const dx = Math.sin(C.cy) * Math.cos(C.cp), dy = Math.sin(C.cp), dz = Math.cos(C.cy) * Math.cos(C.cp); let ox = e.x, oy = e.y, oz = e.z;
    if (!C.first && C.hero) { const h = C.hero, t0 = Math.max(0, (h.x - ox) * dx + (h.y + 1.4 - oy) * dy + (h.z - oz) * dz); ox += dx * t0; oy += dy * t0; oz += dz * t0; }
    this.cols.length = 0; this.W.nearColliders(ox + dx * R / 2, oz + dz * R / 2, R / 2 + 1.5, this.cols);
    const t = Math.min(R, this.cast(ox, oy, oz, dx, dy, dz, R, C).t); return [ox + dx * t, oy + dy * t, oz + dz * t];
  }

  // ---- spari e lanci (dopo la posa: serve l'arma al suo posto). C: come sopra, più eye (in prima persona).
  fireStep(dt, C) {
    this.events.length = 0; this.cd -= dt;
    const k = this.cur, A = ARMS[k], h = C.hero;
    if (this.pump > 0 && (this.pump -= dt) <= 0) this.events.push({ t: 'pump' });
    if (A.throw) return this.throwStep(dt, C, k, A, h);
    if (!A.clip) return this.events;
    // la ricarica chiesta (se c'è da ricaricare) aspetta un attimo che si possa, es. a metà salto; mai una ricarica dopo un colpo per un R premuto prima
    this.rq = C.reload && this.rl <= 0 && this.clip[k] < A.clip && this.inv[k] > this.clip[k] ? 0.6 : Math.max(0, this.rq - dt);
    if (this.rl > 0) { if ((this.rl -= dt) <= 0) { this.rl = 0; this.rq = 0; this.rlEnd = this.t; this.clip[k] = Math.min(A.clip, this.inv[k]); this.events.push({ t: 'loaded', k }); } return this.events; }
    if (!C.can) return this.events;
    if (this.rq > 0 && this.clip[k] < A.clip && this.inv[k] > this.clip[k]) { this.rl = A.reload; this.rq = 0; this.useT = this.t; this.q = 0; this.events.push({ t: 'reload', k }); return this.events; }   // ricarica a mano
    // spara se il tasto è tenuto (alla cadenza dell'arma) o se c'è una pressione in attesa; l'arma dev'essere su e il corpo girato verso il bersaglio
    // tenuto premuto spara alla cadenza solo dopo AUTO s: un tocco è un colpo solo, anche con la mitraglietta
    if (!((C.fire && this.held > AUTO) || this.q > 0) || this.cd > 0 || this.aim < 0.7) return this.events;
    if (!C.first && (this.lock || this.free) && Math.abs(ang(this.yaw - h.a)) > 0.45) return this.events;
    if (this.clip[k] <= 0) {
      if (this.inv[k] > 0) { this.rl = A.reload; this.q = 0; this.events.push({ t: 'reload', k }); }
      else { this.cd = 0.4; this.q = 0; this.events.push({ t: 'dry' }); this.inv[k] = 0; const was = k; this.next(-1); this.events.push({ t: 'out', k: was }); }
      return this.events;
    }
    // la cadenza: tenendo premuto si recupera il pezzetto di fotogramma in più (in media un colpo ogni A.rate esatti)
    this.cd = (this.cd > -dt * 1.5 ? this.cd : 0) + A.rate; this.clip[k]--; this.inv[k]--; this.lastShot = this.t; this.kick = 1; this.q = 0; this.shots++;
    if (k === 'shotgun') this.pump = 0.32;
    // da dove parte: la canna (per il tracciante e il lampo) e il petto (per i colpi: la canna può sporgere oltre un muro)
    const M = this.mesh[k]; M.updateWorldMatrix(true, false); const mz = M.localToWorld(_v.copy(M.userData.mz)), mx = mz.x, my = mz.y, mzz = mz.z;
    const ox = C.eye ? C.eye.x : h.x, oy = C.eye ? C.eye.y : h.y + 1.4, oz = C.eye ? C.eye.z : h.z;   // in prima persona dall'occhio
    let bx, by, bz;
    let fp = null;   // mira libera: il punto al centro della camera (il mirino)
    if (C.first) { bx = Math.sin(C.cy) * Math.cos(C.cp); by = Math.sin(C.cp); bz = Math.cos(C.cy) * Math.cos(C.cp); }
    else if (this.lock) { const S = this.spot(this.lock), dx = S[0] - ox, dy = S[1] - oy, dz = S[2] - oz, L = Math.hypot(dx, dy, dz) || 1; bx = dx / L; by = dy / L; bz = dz / L; }
    else if (this.free && C.cam) { fp = this.aimPoint(C, A.range + 8, C.cam); const dx = fp[0] - ox, dy = fp[1] - oy, dz = fp[2] - oz, L = Math.hypot(dx, dy, dz) || 1; bx = dx / L; by = dy / L; bz = dz / L; }
    else { const cp = Math.cos(this.pitch); bx = Math.sin(h.a) * cp; by = Math.sin(this.pitch); bz = Math.cos(h.a) * cp; }
    if (A.rocket) {   // il razzo parte dalla bocca verso il punto mirato; dietro, la vampata dello scarico
      let tx = ox + bx * A.range, ty = oy + by * A.range, tz = oz + bz * A.range;
      if (C.first) [tx, ty, tz] = this.aimPoint(C, A.range);
      else if (fp) [tx, ty, tz] = fp;
      else if (this.lock) { tx = this.lock.x; ty = this.aimY(this.lock); tz = this.lock.z; }
      const dx = tx - mx, dy = ty - my, dz = tz - mzz, L = Math.hypot(dx, dy, dz) || 1, bk = M.localToWorld(_v.copy(M.userData.bk));
      this.events.push({ t: 'rocket', k, x: mx, y: my, z: mzz, dx: dx / L, dy: dy / L, dz: dz / L, sx: h.x, sy: h.y + 1.45, sz: h.z, bx: bk.x, by: bk.y, bz: bk.z });
      this.flash.position.set(mx, my, mzz); this.flash.scale.setScalar(0.8); this.flash.material.rotation = Math.random() * 6.28; this.flash.visible = true; this.flashT = 0.06;
      if (!this.clip[k] && this.inv[k] > 0) { this.rl = A.reload; this.events.push({ t: 'reload', k }); }
      return this.events;
    }
    this.cols.length = 0; this.W.nearColliders(ox + bx * A.range / 2, oz + bz * A.range / 2, A.range / 2 + 1.5, this.cols);
    const spread = A.spread * (1 + Math.min(2, (C.speed || 0) * 0.35)), hits = [];
    for (let n = 0; n < A.pellets; n++) {
      // un po' di dispersione attorno alla direzione voluta
      const ux = -bz, uz = bx, r1 = (Math.random() + Math.random() - 1) * spread, r2 = (Math.random() + Math.random() - 1) * spread;
      let dx = bx + ux * r1, dy = by + r2 * 0.8, dz = bz + uz * r1; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
      const H = this.cast(ox, oy, oz, dx, dy, dz, A.range, C);
      const d = H.t, x = ox + dx * d, y = oy + dy * d, z = oz + dz * d;
      const fall = k === 'shotgun' ? clamp(1.25 - d / A.range, 0.3, 1) : d > A.range * 0.7 ? 0.8 : 1;
      hits.push({ ...H, x, y, z, dx, dy, dz, dmg: A.dmg * fall, d, thru: this.thru.length ? this.thru.map((q) => ({ b: q.b, pane: q.pane })) : null });
      this.tracer(mx, my, mzz, x, y, z, k === 'shotgun' ? 0.5 : 1);
    }
    this.flash.position.set(mx, my, mzz); this.flash.scale.setScalar(k === 'shotgun' ? 0.55 : k === 'smg' ? 0.38 : 0.32); this.flash.material.rotation = Math.random() * 6.28; this.flash.visible = true; this.flashT = 0.045;
    this.events.push({ t: 'shot', k, x: mx, y: my, z: mzz, hits });
    if (!this.clip[k] && this.inv[k] > 0) { this.rl = A.reload; this.events.push({ t: 'reload', k }); }
    return this.events;
  }
  // lancio di granate e molotov: si carica dietro la testa e a metà movimento l'oggetto parte verso il bersaglio (o 14 m avanti;
  // in prima persona dove guardi, mirando senza bersaglio dove sta il mirino), a parabola: arriva là dopo un tempo che cresce con la distanza
  throwStep(dt, C, k, A, h) {
    if (this.th > 0) {
      const t0 = this.th; this.th += dt / THROW;
      if (t0 < REL && this.th >= REL) {
        const M = this.mesh[k]; M.updateWorldMatrix(true, false); const o = M.localToWorld(_v.set(0, 0, 0)), ox = o.x, oy = o.y, oz = o.z;
        let tx, ty, tz;
        if (C.first && C.eye) [tx, ty, tz] = this.aimPoint(C, A.range);
        else if (this.lock) { const P = this.lock; tx = P.x; tz = P.z; ty = P.veh ? P.y + P.H * 0.8 : P.y + 0.15; }
        else if (this.free && C.cam) [tx, ty, tz] = this.aimPoint(C, A.range, C.cam);
        else { tx = h.x + Math.sin(h.a) * 14; tz = h.z + Math.cos(h.a) * 14; ty = h.y; }
        let dx = tx - ox, dz = tz - oz, d = Math.hypot(dx, dz); if (d > A.range) { dx *= A.range / d; dz *= A.range / d; d = A.range; }
        const T = clamp(0.3 + d / 16, 0.35, 1.5);
        this.inv[k]--; this.lastShot = this.t;
        this.events.push({ t: 'throw', k, x: ox, y: oy, z: oz, vx: dx / T + (h.vx || 0) * 0.5, vy: (ty - oy) / T + 0.5 * GRAV * T, vz: dz / T + (h.vz || 0) * 0.5 });
      }
      if (this.th >= 1) { this.th = 0; if (!this.inv[k]) { this.next(-1); this.events.push({ t: 'out', k }); } }
      return this.events;
    }
    if (!C.can || !(this.q > 0) || this.cd > 0 || !this.inv[k]) return this.events;   // una pressione, un lancio (tenere premuto non ne fa partire altri)
    this.th = 1e-4; this.cd = A.rate; this.q = 0; this.useT = this.t; this.events.push({ t: 'windup', k });
    return this.events;
  }
  // il primo ostacolo lungo il raggio (direzione unitaria) entro R: { t, kind: 'ped' | 'veh' | 'parked' | 'wall' | 'ground' | null, ref }
  // I vetri dei veicoli non fermano i colpi: quelli attraversati prima del primo ostacolo stanno in this.thru ({ t, b: veicolo, pane })
  cast(ox, oy, oz, dx, dy, dz, R, C) {
    const thru = this.thru; thru.length = 0; let best = this.wall(ox, oy, oz, dx, dy, dz, R, thru);
    // persone (la folla e i bersagli extra): in piedi un cilindro, a terra due sfere lungo il corpo
    for (const L of [C.peds, C.extra]) if (L) for (const p of L) {
      if (p.gone || p.inCar) continue;
      if (Math.abs(p.x - ox) > R + 1 || Math.abs(p.z - oz) > R + 1) continue;
      let t;
      if (p.vol) t = Math.min(...p.vol.map((q) => sph(ox, oy, oz, dx, dy, dz, q[0], q[1], q[2], q[3])));   // seduto al volante
      else if (p.held && p.held.cab) continue;
      else if (!p.rag) t = cyl(ox, oy, oz, dx, dy, dz, p.x, p.z, 0.27, p.y + 0.1, p.y + 1.75 * (p.h || 1));
      else { const s = Math.sin(p.a), c = Math.cos(p.a), cy = p.by ?? p.y + 0.3; t = Math.min(sph(ox, oy, oz, dx, dy, dz, p.x + s * 0.4, cy, p.z + c * 0.4, 0.34), sph(ox, oy, oz, dx, dy, dz, p.x - s * 0.4, cy, p.z - c * 0.4, 0.34)); }
      if (t < best.t) best = { t, kind: 'ped', ref: p };
    }
    // veicoli: scatole orientate
    for (const b of C.boxes) {
      if (b.kind === 'parked') continue;   // le auto in sosta sono già fra gli ingombri del mondo
      if (Math.abs(b.x - ox) > R + 6 || Math.abs(b.z - oz) > R + 6) continue;
      const t = this.body(b, ox, oy, oz, dx, dy, dz, best.t, thru); if (t < best.t) best = { t, kind: 'veh', ref: b };
    }
    if (thru.length) { let n = 0; for (const q of thru) if (q.t < best.t) thru[n++] = q; thru.length = n; }
    return best;
  }
  // dove il raggio incontra la lamiera di un veicolo (Infinity: non la incontra). ray(b, ox, oy, oz, dx, dy, dz, R): le facce vere del
  // modello (js/damage.js, rayCar), in ordine; null per chi non ha vetri: la scatola. I vetri attraversati vanno in thru
  body(b, ox, oy, oz, dx, dy, dz, R, thru) {
    const L = this.ray && this.ray(b, ox, oy, oz, dx, dy, dz, R); if (!L) return obb(ox, oy, oz, dx, dy, dz, b);
    for (const q of L) { if (!q.glass) return q.t; if (thru) thru.push({ t: q.t, b, pane: q.pane }); }
    return Infinity;
  }
  // la lamiera più vicina fra i veicoli di C.boxes, auto in sosta comprese
  cars(ox, oy, oz, dx, dy, dz, R) {
    let t = R; for (const b of (this.C && this.C.boxes) || []) if (Math.abs(b.x - ox) < R + 6 && Math.abs(b.z - oz) < R + 6) t = Math.min(t, this.body(b, ox, oy, oz, dx, dy, dz, t, null));
    return t;
  }
  // palazzi, muri, alberi, pali, auto in sosta, terreno
  wall(ox, oy, oz, dx, dy, dz, R, thru = null) {
    let bt = R, kind = null, ref = null, nx = 0, nz = 0; const W = this.W;   // n: normale orizzontale della superficie colpita
    seen.clear(); const x0 = Math.min(ox, ox + dx * R) - 0.5, x1 = Math.max(ox, ox + dx * R) + 0.5, z0 = Math.min(oz, oz + dz * R) - 0.5, z1 = Math.max(oz, oz + dz * R) + 0.5;
    for (const c of this.cols) {
      if (c.r) {
        if (c.bb && (c.bb[2] < x0 || c.bb[0] > x1 || c.bb[3] < z0 || c.bb[1] > z1)) continue;
        const r = c.r, n = r.length / 2;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const t = seg(ox, oz, dx, dz, r[j * 2], r[j * 2 + 1], r[i * 2], r[i * 2 + 1]); if (t >= bt) continue;
          const y = oy + dy * t; if ((c.y1 !== undefined && y > c.y1) || (c.y0 !== undefined && y < c.y0)) continue;
          bt = t; kind = 'wall'; ref = c; nx = r[j * 2 + 1] - r[i * 2 + 1]; nz = r[i * 2] - r[j * 2];
        }
      } else if (c.c) {
        if (c.veh) continue;   // i veicoli sono scatole, a parte
        const q = c.c; if (q[0] + q[2] < x0 || q[0] - q[2] > x1 || q[1] + q[2] < z0 || q[1] - q[2] > z1) continue;
        const g = c.y0 ?? W.groundAt(q[0], q[1]), it = c.b && c.b.car && c.b.item;
        let t, cx = q[0], cz = q[1];
        if (it) {   // auto in sosta: i due cerchi dell'ingombro lasciano un varco nel mezzo, per i colpi una scatola lunga quanto loro
          const hl = Math.hypot(q[0] - it[0], q[1] - it[1]); cx = it[0]; cz = it[1];
          PB.x = cx; PB.z = cz; PB.y = it._y ?? g; PB.yaw = it[2]; PB.L = 2 * (hl + q[2]); PB.W = 2 * q[2]; PB.H = 1.45; PB.kind = 'parked'; PB.ref = it; PB.col = c;
          if (this.ray && thru) { if (seen.has(it)) continue; const n0 = thru.length; t = this.body(PB, ox, oy, oz, dx, dy, dz, bt, thru); if (t < Infinity || thru.length > n0) seen.add(it); for (let q = n0; q < thru.length; q++) thru[q].b = { kind: 'parked', ref: it, col: c }; }
          else t = obb(ox, oy, oz, dx, dy, dz, PB);
        } else t = cyl(ox, oy, oz, dx, dy, dz, q[0], q[1], Math.min(q[2], 1.2), g - 0.2, c.y1 ?? g + 3.2);
        if (t < bt) { bt = t; kind = it ? 'parked' : 'wall'; ref = c; nx = ox + dx * t - cx; nz = oz + dz * t - cz; }
      } else if (c.seg) {
        if (c.w && c.w.dead) continue;
        const s = c.seg, t = seg(ox, oz, dx, dz, s[0], s[1], s[2], s[3]); if (t >= bt) continue;
        const y = oy + dy * t, lo = c.w ? c.y - 0.5 : c.y - 2.3, hi = c.w ? c.y + (c.w.h || 1) : c.y + 2.5;
        if (y < lo || y > hi) continue;
        bt = t; kind = 'wall'; ref = c; nx = s[1] - s[3]; nz = s[2] - s[0];
      }
    }
    // terreno: a passi lungo il raggio (prima si guarda dove scende sotto il suolo, poi si stringe)
    const step = 0.7; let prev = 0;
    for (let t = step; t < bt + step; t += step) {
      const tt = Math.min(t, bt), x = ox + dx * tt, y = oy + dy * tt, z = oz + dz * tt;
      if (y < W.surfaceAt(x, z, y + 0.6)) {
        let a = prev, b = tt; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (oy + dy * m < W.surfaceAt(ox + dx * m, oz + dz * m, oy + dy * m + 0.6)) b = m; else a = m; }
        if (b < bt) { bt = b; kind = 'ground'; ref = null; nx = nz = 0; }
        break;
      }
      prev = tt; if (tt >= bt) break;
    }
    const nl = Math.hypot(nx, nz); if (nl > 1e-6) { nx /= nl; nz /= nl; if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz; } }   // verso chi arriva
    return { t: bt, kind, ref, nx, nz };
  }
  tracer(ax, ay, az, bx, by, bz, k) {   // un trattino che corre lungo il colpo, non tutta la linea
    const T = this.tl; if (T.length >= NT) T.shift();
    const L = Math.hypot(bx - ax, by - ay, bz - az) || 1, f0 = L > 3 ? Math.random() * 0.35 : 0, f1 = Math.min(1, f0 + Math.max(0.25, 3 / L));
    const P = (f) => [ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f];
    T.push({ a: P(f0), b: P(f1), t: 0, k });
  }
  draw(dt) {
    const T = this.tl; let w = 0;
    for (const q of T) { q.t += dt; if (q.t < 0.07) T[w++] = q; } T.length = w;
    for (let i = 0; i < w; i++) {
      const q = T[i], f = (1 - q.t / 0.07) * q.k;
      this.tp.set(q.a, i * 6); this.tp.set(q.b, i * 6 + 3);
      this.tc[i * 6] = 0.25 * f; this.tc[i * 6 + 1] = 0.2 * f; this.tc[i * 6 + 2] = 0.1 * f; this.tc[i * 6 + 3] = 1 * f; this.tc[i * 6 + 4] = 0.85 * f; this.tc[i * 6 + 5] = 0.5 * f;
    }
    this.tg.setDrawRange(0, w * 2); this.tr.visible = w > 0;
    if (w) { this.tg.attributes.position.needsUpdate = true; this.tg.attributes.color.needsUpdate = true; }
  }
}

// ---- intersezioni (raggio con direzione unitaria; restituiscono la distanza o Infinity)
function seg(ox, oz, dx, dz, x1, z1, x2, z2) {
  const ex = x2 - x1, ez = z2 - z1, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return Infinity;
  const t = ((x1 - ox) * ez - (z1 - oz) * ex) / den, u = ((x1 - ox) * dz - (z1 - oz) * dx) / den;
  return t > 0.05 && u >= 0 && u <= 1 ? t : Infinity;
}
function cyl(ox, oy, oz, dx, dy, dz, cx, cz, r, y0, y1) {   // cilindro verticale
  const fx = ox - cx, fz = oz - cz, a = dx * dx + dz * dz; if (a < 1e-9) return Infinity;
  const b = fx * dx + fz * dz, c = fx * fx + fz * fz - r * r, D = b * b - a * c; if (D < 0) return Infinity;
  const s = Math.sqrt(D); let t = (-b - s) / a; if (t < 0.05) t = (-b + s) / a; if (t < 0.05) return Infinity;
  const y = oy + dy * t; return y >= y0 && y <= y1 ? t : Infinity;
}
function sph(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
  const fx = ox - cx, fy = oy - cy, fz = oz - cz, b = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - r * r, D = b * b - c; if (D < 0) return Infinity;
  const t = -b - Math.sqrt(D); return t > 0.05 ? t : Infinity;
}
const PB = { x: 0, z: 0, y: 0, yaw: 0, L: 0, W: 0, H: 0 }, seen = new Set();
function obb(ox, oy, oz, dx, dy, dz, b) {   // scatola orientata di un veicolo (lunga L, larga W, alta H dal suolo)
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), px = ox - b.x, pz = oz - b.z;
  const o = [px * s + pz * c, oy - b.y, px * c - pz * s], d = [dx * s + dz * c, dy, dx * c - dz * s], lo = [-b.L / 2, 0.15, -b.W / 2], hi = [b.L / 2, b.H, b.W / 2];
  let t0 = 0.05, t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return Infinity; continue; }
    let a = (lo[i] - o[i]) / d[i], e = (hi[i] - o[i]) / d[i]; if (a > e) [a, e] = [e, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, e); if (t0 > t1) return Infinity;
  }
  return t0;
}
