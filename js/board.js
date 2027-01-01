// Salire e scendere dai veicoli, rubarli: clip animate del personaggio.
// Auto: va alla portiera (lato guida, +x del veicolo; dall'altro lato se è bloccato), si gira, allunga il braccio alla maniglia,
// apre, entra (una gamba dentro, si china con la schiena curva e la testa sotto il montante, si siede, tira dentro l'altra gamba e si
// raddrizza quanto il tetto permette), allunga il braccio e chiude con un colpo; poi si guida. Se al volante c'è
// qualcuno (auto del traffico) lo afferra, lo tira fuori di peso e lo butta a terra (un vero pedone, js/occupants.js), poi sale.
// Scendere: apre col braccio, una gamba fuori, si china in avanti, esce con la testa bassa, si raddrizza solo quando è fuori dal tetto, un
// passo indietro, si gira e la chiude con una spinta. Il tetto vero del veicolo (vehicles.js, headRoom) decide quanto chinarsi.
// Scooter e moto: in piedi di fianco, gamba alzata sopra la sella, giù sul sellino, mani al manubrio; per scendere il piede a terra
// e la gamba di nuovo sopra la sella. Se in sella c'è qualcuno: un pugno, il pilota vola giù dall'altra parte, il mezzo resta in piedi.
// Durante la clip il Walker è fermo e il personaggio è guidato da qui (posizione, direzione, posa: ramo clip di pose() in js/foot.js);
// la camera passa in terza persona e si porta di tre quarti dietro alla portiera. Muoversi annulla l'avvicinamento, non la clip.
// Le portiere sono quelle vere dei danni (js/damage.js, door): si aprono, vanno per inerzia, sbattono e rimbalzano un poco.
// (gt63) La portiera si apre di strattone: la mano la lancia e lei arriva da sola a fine corsa; salire e scendere sono più svelti.
// Col veicolo che va (js/incorsa.js decide lato e modo): 'passo', si scende al volo e si corre due passi con la sua velocità; 'lancio',
// si spalanca la portiera e ci si butta di lato (balzo: senza portiera, da moto, bici, corriera, barca), poi si cade e si rotola.
import * as THREE from 'three';
import { VEHICLES, headRoom } from './vehicles.js?v=gt100';
import { seatOf, ridePose, legTo, roofOver } from './occupants.js?v=gt100';
import { drivePose, ridePassenger, slumpPose } from './drivers.js?v=gt100';
import { manopole, biciDims } from './bikes.js?v=gt100';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ss = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => ss((t - a) / (b - a));
const bell = (t, a, b) => Math.sin(clamp((t - a) / (b - a), 0, 1) * Math.PI);   // 0 → 1 → 0
const ang = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
// traccia a chiavi [[t, v], …]: tra due chiavi una curva morbida
function trk(K, t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) { const k1 = K[i]; if (t <= k1[0]) { const k0 = K[i - 1]; return lerp(k0[1], k1[1], ss((t - k0[0]) / (k1[0] - k0[0] || 1))); } }
  return K[K.length - 1][1];
}
const STAND = () => ({ lean: 0.04, hy: 0.95, head: 0, chestZ: 0, la: 0.05, ra: 0.05, lf: -0.14, rf: -0.14, az: 0.08, ll: 0, rl: 0, lk: 0.06, rk: 0.06, r: 20 });
// in piedi, chinandosi in avanti: le gambe sono figlie del bacino e si piegherebbero all'indietro con lui (piedi sollevati,
// dietro): tornano verticali (w quanto si sta in piedi)
const plant = (T, w) => { const x = (T.lean - 0.04) * w; T.ll -= x; T.rl -= x; };
// lz, rz: braccio in fuori. Una posa che non li dice tiene le braccia aperte di az: arrivandoci ci si va (gt66), o chi si alza dal sedile resta in piedi
// con le mani ancora girate come sul volante, cioè dentro la pancia
const mix = (A, B, k) => { const o = {}; for (const q in A) o[q] = B[q] === undefined ? A[q] : lerp(A[q], B[q], k); for (const q in B) if (o[q] === undefined) o[q] = lerp(0, B[q], k); for (const [q, v] of [['lz', -1], ['rz', 1]]) if (A[q] !== undefined && B[q] === undefined) o[q] = lerp(A[q], v * (B.az || 0), k); return o; };
// (gt63) scendere da fermi, tempi di prima → tempi di adesso: maniglia e spallata in un attimo, il resto più svelto; la spinta che chiude com'era
const T_ESCE = [[0, 0], [0.3, 0.13], [0.48, 0.3], [0.92, 0.66], [1.3, 0.98], [1.56, 1.2], [1.8, 1.4], [1.94, 1.52], [2.17, 1.75], [2.32, 1.88], [2.47, 2.03]];
const svelto = (t) => { const K = T_ESCE; let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; const a = K[i - 1], b = K[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
const RACCOLTO = { lean: 0.75, cu: 0.5, head: 0.45, hy: 0.76, la: -1.35, ra: -1.55, lf: -1.6, rf: -1.35, az: 0.3, ll: -1.75, rl: -1.25, lk: 1.55, rk: 1.75, chestZ: 0 };   // buttandosi: raccolto, le braccia davanti al viso
const SBALZO = { lean: 0.95, cu: 0.25, head: -0.3, hy: 0.8, la: -2.2, ra: -2.45, lf: -0.5, rf: -0.35, az: 0.4, ll: -0.35, rl: 0.2, lk: 0.9, rk: 0.6, chestZ: 0.15 };   // sbalzato di sella: le mani avanti, le gambe dietro
const TUFFO = { lean: 1.75, cu: 0.1, head: -0.25, hy: 0.95, la: -2.95, ra: -2.95, lf: -0.1, rf: -0.1, az: 0.02, ll: 0.1, rl: 0.16, lk: 0.1, rk: 0.16, chestZ: 0 };
const _e2 = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _l = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const SLIDE = 0.5;   // per passare da un sedile all'altro
const DOOR_MAX = 1.12, APRE = 1.7, HERO_INV = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), UPV = new THREE.Vector3(0, 1, 0);

export class Board {
  // H: { hero (Walker), HM (modello), HERO, crowd, OCC, audio, ST, RIDE, world,
  //      frameOf(t) → { x, y, z, yaw } del veicolo (null se non c'è più), modelOf(t) → modello con le portiere (o null),
  //      dmgOf(M), vol(x, z), helmet(on) }
  constructor(H) {
    Object.assign(this, H);
    this.on = false; this.inp = null; this.lean = null; this.doors = []; this.T = STAND(); this.ph = '';
    this.clipFn = () => this.T;
  }
  // ---------------------------------------------------------------- inizio
  // salire: t come lo dà vehicleNearHero (own, left, traffic; le auto in sosta main.js le rende "left" prima). done(t) alla fine
  enter(t, done) {
    if (this.on) return false;
    const F = this.frameOf(t); if (!F) { done(t); return false; } this.modo = ''; this.GR = null;
    const veh = this.vehOf(t), v = VEHICLES[veh];
    this.t = t; this.done = done; this.veh = veh; this.v = v; this.out = false; this.ev = new Set(); this.time = 0; this.ped = null; this.D = null; this.goT = 0; this.best = 1e9; this.bestT = 0; this.path = null; this.planT = -9; this.sideSwap = false;
    const hl = this.local(F, this.hero.x, this.hero.z);
    if (v.two) {
      const c = t.kind === 'traffic' ? t.c : null, busy = c && !c.fled && !c.dead && this.OCC.ok();
      this.k = busy ? 'punch' : 'bike';
      this.s = this.pickSide(F, hl[0] >= 0 ? [1, -1] : [-1, 1], (s) => [s * (v.W / 2 + 0.34), this.seat().z + 0.1]);
      if (!this.s) { done(t); return false; }
      if (c) { this.traffic.freeze(c); c.stall = true; c.hold = true; }   // si ferma (chi guida frena vedendolo arrivare)
      if (busy) { this.traffic.promote(c, true); this.rider = this.OCC.riderOf(c); if (!this.rider) this.k = 'bike'; }
      if (c && c.fallen) c.fallen = 0;   // a terra: lo si tira su prima di salire
      if (t.kind === 'own' && this.NOW().fallen) this.NOW().fallen = 0;
      if (t.kind === 'left' && t.o.fallen) { t.o.fallen = 0; this.placeLeft(t.o); }
    } else {
      const S = seatOf(veh), noDoor = !S.door;
      this.k = noDoor ? 'bus' : 'car';
      const c = t.kind === 'traffic' ? t.c : null;
      if (c) { this.traffic.freeze(c); c.stall = true; c.hold = true; }   // l'auto si ferma (chi guida inchioda)
      if (!noDoor) {
        const steal = c && (!c.fled || (c.drv && c.drv.dead && !c.drvOut)) && this.OCC.ok();   // anche col morto al volante: va tirato fuori
        if (steal) this.k = 'steal';
        this.s = this.pickSide(F, [1, -1], (s) => [s * (S.W + 0.4), S.zb + 0.25]);
        if (!this.s) { this.release(); done(t); return false; }
        const M = this.modelOf(t); this.D = M ? this.door(M, this.s > 0 ? 2 : 3) : null;
      } else { this.s = this.pickSide(F, [1, -1], (s) => [s * (v.W / 2 + 0.45), v.L / 2 - 1.0]); if (!this.s) { this.release(); done(t); return false; } }
    }
    this.build();
    this.on = true; this.ph = 'go'; this.cam0 = 0;   // (gt89) in prima persona ci si resta: si vedono le proprie mani sulla portiera (js/prima.js)
    return true;
  }
  // scendere: (x, z) il posto libero trovato da main.js (exitSpot); il personaggio parte seduto
  // modo (gt63): '' da fermi, 'passo' o 'lancio' in corsa (e allora lato è già scelto)
  exit(x, z, modo = '', lato = 0) {
    if (this.on) return false; this.modo = modo; this.seg0 = 0;
    const t = { kind: 'own' }, F = this.frameOf(t); if (!F) return false;
    const veh = this.vehOf(t), v = VEHICLES[veh], hl = this.local(F, x, z);
    if (!modo && Math.abs(hl[0]) < v.W / 2) return false;   // davanti o dietro: si scende come prima, senza clip
    this.t = t; this.veh = veh; this.v = v; this.out = true; this.ev = new Set(); this.time = 0; this.ped = null; this.D = null; this.done = null; this.rider = null;
    this.s = lato || Math.sign(hl[0]); const pt = !v.two && !v.boat && !v.plane && seatOf(veh).door;
    if (modo === 'lancio') { this.k = pt ? 'lancio' : 'balzo'; if (pt) { const M = this.modelOf(t); this.D = M ? this.door(M, this.s > 0 ? 2 : 3) : null; } }
    else if (v.two) this.k = 'outBike';
    else {
      const S = seatOf(veh); this.k = !S.door ? 'outBus' : 'out';
      if (modo) { if (pt) { const M = this.modelOf(t); this.D = M ? this.door(M, this.s > 0 ? 2 : 3) : null; } }
      else if (this.k === 'out') {   // fuori dalla portiera e un passo indietro: tutto libero?
        const okP = (lx, lz) => { const W = this.toW(F, lx, 0, lz, _a), [px, pz] = this.hero.pushOut(W.x, W.z); return Math.hypot(px - W.x, pz - W.z) < 0.2; };
        if (!okP(this.s * (S.W + 0.25), S.zb + 0.5 * (S.zf - S.zb)) || !okP(this.s * (S.W + 0.72), S.zb - 0.05)) return false;
        const M = this.modelOf(t); this.D = M ? this.door(M, this.s > 0 ? 2 : 3) : null;
      }
    }
    const sella = this.hero.ride; if (v.two || modo) this.hero.ride = null;   // il casco lo toglie la clip, alla fine
    // parte dalla posa che aveva guidando (volante girato compreso); se deve uscire dal lato del passeggero prima ci scivola sopra i sedili
    this.P0 = this.hero.clip ? this.hero.clip(this.hero, 0, this.HM.ik) : modo && sella ? ridePose(sella) : null; this.AW = null; if (this.s < 0 && (this.k === 'out' || this.k === 'lancio')) this.time = -SLIDE * (modo === 'lancio' ? 0.6 : 1);
    if (modo === 'passo' && v.two) this.time = -Math.min(0.5, this.vel().v / 9);   // in sella: prima frena, poi mette giù il piede
    if (this.k === 'balzo') { const H = this.HERO.position, q = this.local(F, H.x, H.z); this.da = pt === false && !v.two && !v.boat && !v.plane ? [this.s * (v.W / 2 - 0.35), v.L / 2 - 1.0, 0.35] : [q[0], q[1], clamp(H.y - F.y, 0, 3)]; }
    this.build();
    this.on = true; this.ph = 'clip'; this.cam0 = 0;   // (gt89) in prima persona ci si resta: si vedono le proprie mani sulla portiera (js/prima.js)
    this.hero.clip = this.clipFn; this.hero.speed = 0; this.ARM.idle();
    if (!modo) { this.camPick(F, this.toW(F, this.end[0], 0, this.end[1], _l)); this.ST.fyaw = F.yaw - this.s * this.camQ; } else this.camQ = null;   // (in corsa la camera resta dietro) camera di tre quarti dietro alla portiera
    if (this.HM.snap) this.HM.snap();   // era seduto al volante, non in piedi: niente dissolvenza dalla posa di prima (i capelli uscivano dal tetto)
    this.pose(0, F);
    return true;
  }
  // lato da cui salire: il primo di L con il posto davanti alla portiera libero (niente muri né altre auto)
  pickSide(F, L, at) {
    for (const s of L) { const [lx, lz] = at(s), W = this.toW(F, lx, 0, lz, _a), [px, pz] = this.hero.pushOut(W.x, W.z); if (Math.hypot(px - W.x, pz - W.z) < 0.25 && Math.abs(this.world.surfaceAt(W.x, W.z, F.y + 0.5) - F.y) < 0.6) return s; }
    return 0;
  }
  vehOf(t) { return t.kind === 'own' ? this.NOW().veh : t.kind === 'left' ? t.o.M.veh : t.c.k; }
  seat() { return seatOf(this.veh); }
  local(F, x, z) { const dx = x - F.x, dz = z - F.z, c = Math.cos(F.yaw), s = Math.sin(F.yaw); return [dx * c - dz * s, dx * s + dz * c]; }
  toW(F, lx, ly, lz, out) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); return out.set(F.x + lx * c + lz * s, F.y + ly, F.z - lx * s + lz * c); }
  // ---------------------------------------------------------------- portiere
  door(M, id) {
    const Dm = this.dmgOf(M), p = Dm.door(id); if (!p) return null;
    let d = this.doors.find((q) => q.p === p);
    if (!d) { d = { p, M, ang: p.ang || 0, av: 0, hand: true, closing: false, big: VEHICLES[M.veh].m > 2600 }; this.doors.push(d); }
    d.hand = true; d.closing = false; p.hand = true; Dm.foglio(p);
    return d;
  }
  // qualcuno ha in mano una portiera di M, ci sta salendo o scendendo, o una sua portiera si muove ancora: il modello non si cambia adesso
  tiene(M) { const G = M.group; return this.doors.some((d) => d.M.group === G) || (!!this.on && ((this.D && this.D.M.group === G) || (this.t && this.vaVerso(this.t) === G))); }
  vaVerso(t) { const M = t.kind === 'own' ? this.NOW() : t.kind === 'left' ? t.o.M : t.kind === 'traffic' ? t.c.own : null; return M ? M.group : null; }
  // portiera che si apre da sola (chi scende di corsa da un'auto del traffico e la lascia aperta)
  ajar(M) { const d = this.door(M, 2); if (d) this.free(d, 3.4); }
  // la mano la lancia (av rad/s) e lei va da sola fino al fermo; riprendi(): la mano torna sulla portiera, ovunque sia
  lascia(av) { if (this.D && !this.ev.has('via')) { this.ev.add('via'); this.free(this.D, av); } }
  riprendi() { const d = this.D; if (!d || this.ev.has('presa')) return; this.ev.add('presa'); if (!this.doors.includes(d)) this.doors.push(d); d.hand = d.p.hand = true; d.closing = d.shut = false; d.av = 0; this.seg0 = d.ang; }
  setDoor(d, a) { if (!d) return; d.ang = clamp(a, 0, DOOR_MAX); d.av = 0; d.p.ang = d.ang; d.p.piv.rotation.y = d.ang * d.p.h.s; }
  // lasciata andare: av velocità (negativa: si chiude, con la spinta che accelera fino a sbattere)
  free(d, av) { if (!d) return; d.hand = false; d.av = av; d.closing = av < 0; }
  // portiere lasciate andare: inerzia, colpo, rimbalzo (un fotogramma, sempre)
  tick(dt) {
    if (this.casco && !this.on && !(this.hero.rot && this.hero.rot.on) && !(this.hero.down > 0)) { this.casco = false; this.helmet(false); }   // rotolando il casco resta in testa
    for (let i = this.doors.length - 1; i >= 0; i--) {
      const d = this.doors[i];
      if (!d.M.group.parent || (d.M.dmg && d.M.dmg.dead) || d.p.st === 2) { this.doors.splice(i, 1); continue; }
      if (d.hand) continue;
      if (d.vento > 0 && (d.vento -= dt) <= 0) d.closing = true;
      if (d.closing) d.av -= 6.5 * dt; else d.av *= Math.exp((d.av < 0 ? -9 : -3) * dt);
      d.ang += d.av * dt;
      if (d.ang > DOOR_MAX) { if (d.av > 1.5) { const G = d.M.group.position; this.audio.door('tap', 0.8 * this.vol(G.x, G.z), d.big); } d.ang = DOOR_MAX; d.av = -Math.abs(d.av) * 0.2; }
      if (d.ang <= 0) {
        const G = d.M.group.position, vol = this.vol(G.x, G.z);
        if (d.av < -1.0) { this.audio.door('shut', clamp(-d.av / 6, 0.35, 1) * vol, d.big); d.av = -d.av * 0.16; d.ang = 0; d.slams = (d.slams || 0) + 1; }
        else { if (d.av < -0.3) this.audio.door('tap', vol, d.big); d.ang = 0; d.av = 0; d.shut = true; }
      }
      d.p.ang = d.ang; d.p.piv.rotation.y = d.ang * d.p.h.s;
      if (d.shut || (!d.closing && Math.abs(d.av) < 0.01)) { d.p.hand = false; this.doors.splice(i, 1); }
    }
  }
  // punto della portiera (sistema del veicolo): u metri dietro al cardine, d in fuori dalla lamiera (negativo: in dentro dal pannello), all'angolo a.
  // (gt66) Lamiera e pannello sono quelli del modello a quell'altezza (js/damage.js, foglio): le auto basse rientrano di una spanna fra la soglia e il vetro
  doorPt(u, d, y, a = this.D ? this.D.ang : 0) {
    const S = this.G, fo = this.D && this.D.p.fo, x0 = fo ? (d < 0 ? fo.dentro : fo.fuori)(S.zf - u, y) - S.W * 0.98 : 0; if (x0) d += x0;   // NaN (lì la porta non c'è): resta la misura della scocca
    const x = S.W * 0.98 + u * Math.sin(a) + d * Math.cos(a), z = S.zf - u * Math.cos(a) + d * Math.sin(a);
    return [this.s * x, y, z];
  }
  // (gt66) la portiera vista dal personaggio, per w.porta (js/persona.js, scosta e busto): di quanto il punto p (spazio dell'eroe), con attorno m
  // metri di corpo, passa il pannello stando dalla parte dell'abitacolo; n: verso dove si torna di qua. k quanto conta: chi apre da fuori sta di là.
  // alto: conta anche sopra la porta, per chi ci si china dentro dall'alto. bordo: chi gira attorno alla portiera appena aperta non la passa da parte a parte, tira indietro il braccio oltre il suo spigolo
  pannello(k, bordo = false) {
    const D = this.D; if (!D || D.p.st === 2 || k <= 0 || !D.p.fo) return null; const fo = D.p.fo, s = this.s, [rx, ry, rz, b] = this.root, c = Math.cos(b), q = Math.sin(b), ca = Math.cos(D.ang), sa = Math.sin(D.ang), hx = Math.abs(D.p.piv.position.x), hz = D.p.piv.position.z, nx = s * (bordo ? sa : -ca), nz = bordo ? -ca : -sa;
    const O = this.PO || (this.PO = { n: [0, 0, 0] }); O.k = k; O.n[0] = nx * c - nz * q; O.n[2] = nx * q + nz * c;
    O.oltre = (p, m, alto) => { const x = s * (rx + p[0] * c + p[2] * q) - hx, z = rz - p[0] * q + p[2] * c - hz, zp = hz - x * sa + z * ca, y = ry + p[1]; let i = fo.dentro(zp, y); if (alto) for (let j = 1; j < 12 && !(i > 0) && y > fo.y0; j++) i = fo.dentro(zp, y - 0.05 * j); const e = i > 0 ? hx + x * ca + z * sa - i + m : -1; return bordo && e > 0 ? zp - fo.z0 + m : e; };
    return O;
  }
  // ---------------------------------------------------------------- la sequenza
  // tracce della radice (x, z nel sistema del veicolo, y sopra il suolo, b direzione: 0 avanti, +π/2 verso +x)
  build() {
    const s = this.s, k = this.k, v = this.v, S = this.G = v.boat || v.plane ? null : seatOf(this.veh), R = this.R = v.two ? this.RIDE[v.P.k] || this.RIDE.scooter : null;
    const F = this.frameOf(this.t), hl = this.local(F, this.hero.x, this.hero.z), hb = this.local(F, this.hero.x + Math.sin(this.hero.a), this.hero.z + Math.cos(this.hero.a));
    const b0 = Math.atan2(hb[0] - hl[0], hb[1] - hl[1]);
    const X = [], Z = [], Y = [], B = [];
    const key = (t, x, z, b, y = 0) => { X.push([t, x]); Z.push([t, z]); B.push([t, b]); Y.push([t, y]); };
    const face = -s * Math.PI / 2, out = s * Math.PI / 2;
    if (k === 'car' || k === 'steal') {
      const zH = S.zb + 0.25, Ld = S.zf - S.zb, ry = Math.max(0, S.h - 0.62);
      this.ry = ry; this.hip = S.h - ry;
      // dove fermarsi: davanti alla maniglia
      this.go = k === 'steal' ? [s * (S.W + 0.36), zH + 0.03] : [s * (S.W + 0.4), zH - 0.02];
      let t0;
      if (k === 'car') {
        key(0, this.go[0], this.go[1], face, 0); key(0.24, this.go[0], this.go[1], face); key(0.46, s * (S.W + 0.62), zH - 0.24, face + s * 0.3); key(0.56, s * (S.W + 0.58), zH - 0.24, face + s * 0.38);   // strattone: il peso va indietro sulla gamba dietro mentre la portiera gli passa davanti
        t0 = 0.56;   // da qui si entra
        this.tl = { reach: 0.03, grip: 0.23, pull: [0.25, 0.5], let: 0.46, yank: [0.24, 0.62] };
      } else {
        const Pg = [s * (S.W + 0.3), S.z + 0.12], Pb = [s * (S.W + 0.98), S.z - 0.8];
        key(0, this.go[0], this.go[1], face, 0); key(0.22, this.go[0], this.go[1], face); key(0.43, s * (S.W + 0.55), zH - 0.14, face + s * 0.25);
        key(0.62, Pg[0], Pg[1], face + s * 0.12); key(0.8, Pg[0], Pg[1], face + s * 0.1);
        key(1.27, Pb[0], Pb[1], -s * 0.3);                                               // indietro, tirandolo fuori
        key(1.56, Pb[0] + s * 0.06, Pb[1] + 0.02, s * 0.95);                              // lo fa girare e lo butta di lato, lontano dall'auto
        t0 = 1.56;
        this.tl = { reach: 0.02, grip: 0.2, pull: [0.22, 0.45], let: 0.41, yank: [0.21, 0.55], grab: [0.6, 0.8], drag: [0.8, 1.27], fling: 1.4 };
      }
      // entra: nel vano della portiera guardando avanti, la gamba di dentro passa la soglia, si china, si siede, tira dentro l'altra
      const lag = k === 'steal' ? 0.15 : 0, Q = (q) => t0 + 0.86 * q + (q > 0.1 ? lag : 0), zp = this.zp = this.sill();
      key(Q(0.34), s * (S.W + 0.3), zp, -s * 0.12, 0); key(Q(0.56), s * (S.W + 0.2), zp, -s * 0.16, 0); key(Q(0.72), s * (S.W + 0.08), zp, -s * 0.16, ry * 0.4); key(Q(1.08), s * (S.x + 0.1), S.z, s * 0.12, ry); key(Q(1.3), s * S.x, S.z, 0, ry); key(Q(1.8), s * S.x, S.z, 0, ry);
      const yF = S.h - 0.15, zF = S.z + Math.min(0.62, 0.7 * Ld + 0.06), i = -s, o = s;   // pavimento e piedi: di dentro e di fuori
      // piedi: quello davanti resta piantato, quello dietro fa un passo e regge lo strattone; rubando, i passi per prenderlo e tirarlo fuori
      const G0 = this.go, st = (t, sd) => this.stand(trk(X, t), trk(Z, t), trk(B, t), sd), PA = k === 'car' ? { [i]: [[0.26, 0.43, st(t0, i), 0.07]], [o]: [] }
        : { [i]: [[0.23, 0.39, st(0.43, i), 0.07], [0.52, 0.66, st(0.7, i), 0.06], [0.82, 1.0, st(1.06, i), 0.09], [1.18, 1.32, st(1.3, i), 0.07], [1.4, 1.54, st(t0, i), 0.05]], [o]: [[0.42, 0.56, st(0.7, o), 0.06], [1.0, 1.18, st(1.27, o), 0.09], [1.3, 1.42, st(t0, o), 0.06]] };
      this.F0 = { [i]: [[0, this.stand(G0[0], G0[1], face, i)], ...PA[i], [Q(0.02), Q(0.26), [s * (S.W + 0.24), 0.09, zp - 0.1], 0.08], [Q(0.36), Q(0.74), [s * S.x - s * 0.1, yF, zF], 0.34]],
        [o]: [[0, this.stand(G0[0], G0[1], face, o)], ...PA[o], [Q(0.2), Q(0.42), [s * (S.W + 0.34), 0.09, zp + 0.08], 0.08], [Q(0.78), Q(1.18), [s * S.x + s * 0.13, yF, zF - 0.05], 0.22]] };
      this.tl.step = [t0, Q(0.34)]; this.tl.bend = [Q(0.16), Q(0.6)]; this.tl.sit = [Q(0.46), Q(0.92)]; this.tl.legs = [Q(0.8), Q(1.3)]; const c0 = Q(1.24); this.tl.close = [c0, c0 + 0.3]; this.tl.slam = c0 + 0.3; this.tl.end = c0 + 0.46 + (s < 0 ? SLIDE : 0); this.tl.over = s < 0 ? [c0 + 0.36, c0 + 0.36 + SLIDE] : null;   // salito dal lato del passeggero: chiusa la portiera scivola al posto di guida
    } else if (k === 'out') {
      const Ld = S.zf - S.zb, ry = Math.max(0, S.h - 0.62), P5 = [s * (S.W + 0.72), S.zb - 0.05], zp = this.zp = this.sill(), q = svelto;
      this.ry = ry; this.hip = S.h - ry;
      key(0, s * S.x, S.z, 0, ry); key(q(0.5), s * S.x, S.z, 0, ry); key(q(0.84), s * (S.x + 0.14), S.z - 0.02, s * 0.95, ry); key(q(1.2), s * (S.W + 0.12), zp - 0.02, s * 1.25, 0); key(q(1.46), s * (S.W + 0.34), zp - 0.03, s * 1.05, 0);   // prima si gira verso l'esterno, poi si china: la testa esce dal vano e non finisce nella portiera
      key(q(1.76), P5[0], P5[1], out * 0.4, 0);
      const ex = this.doorPt(Ld * 0.78, -0.05, 0, DOOR_MAX), eb = Math.atan2(ex[0] - P5[0], ex[2] - P5[1]);
      key(q(1.94), P5[0], P5[1], eb); key(q(2.17), P5[0] + s * 0.06, P5[1] + 0.12, eb); key(q(2.47), P5[0] + s * 0.06, P5[1] + 0.1, eb + s * 0.6);
      const yF = S.h - 0.15, zF = S.z + Math.min(0.62, 0.7 * Ld + 0.06), i = -s, o = s, yS = Math.max(0.09, S.h - 0.6), alt = clamp((S.h - 0.75) / 0.6, 0, 1);   // yS: dai mezzi alti si passa dal predellino; alt: quanto è alto (il piede di dentro, che parte più su, scende subito senza alzarsi)
      this.F0 = { [i]: [[0, [s * S.x - s * 0.1, yF, zF]], [q(1.0 - 0.12 * alt), q(1.36), [s * (S.W + 0.22), 0.09, zp - 0.16], 0.26 - 0.24 * alt], [q(1.55), q(1.78), this.stand(P5[0], P5[1], out * 0.4, i), 0.08]],
        [o]: [[0, [s * S.x + s * 0.13, yF, zF - 0.05]], [q(0.5), q(0.86), [s * (S.W + (yS > 0.1 ? 0.12 : 0.34)), yS, zp + 0.14], 0.2], ...(yS > 0.1 ? [[q(0.94), q(1.2), [s * (S.W + 0.34), 0.09, zp + 0.14], 0.03]] : []), [q(1.42), q(1.64), this.stand(P5[0], P5[1], out * 0.4, o), 0.08]] };
      this.tl = { reach: [0.0, 0.12], grip: 0.13, push: [0.14, 0.36], bend: [q(0.48), q(0.92)], legs: [q(0.5), q(0.86)], up: [q(0.84), q(1.3)], rise: [q(1.14), q(1.56)], step: [q(1.5), q(1.8)], edge: [q(1.74), q(1.94)], shove: [q(1.94), q(2.17)], let: q(2.17), end: q(2.32) };
      this.end = P5;
      if (this.modo) {   // 'passo' (gt63): i piedi stanno sollevati finché non si salta giù; da lì corre lui, con la velocità che aveva
        const T1 = q(1.34); this.tl.end = T1; this.tl.passo = [q(0.95), T1]; X.length = Z.length = Y.length = B.length = 0;
        key(0, s * S.x, S.z, 0, ry); key(q(0.5), s * S.x, S.z, 0, ry); key(q(0.84), s * (S.x + 0.14), S.z - 0.02, s * 0.85, ry); key(q(1.16), s * (S.W + 0.16), zp - 0.02, s * 0.8, 0.1); key(T1, s * (S.W + 0.46), zp - 0.04, s * 0.3, 0);
        this.F0[o] = [[0, this.F0[o][0][1]], [q(0.5), q(0.88), [s * (S.W + 0.32), 0.24, zp + 0.24], 0.16], [q(1.0), T1, [s * (S.W + 0.5), 0.09, zp + 0.2], 0.02]];
        this.F0[i] = [[0, this.F0[i][0][1]], [q(0.94), T1, [s * (S.W + 0.34), 0.2, zp - 0.42], 0.24]];
        this.end = [s * (S.W + 0.46), zp - 0.04];
      } else {   // (gt63) girandosi verso la portiera i piedi si spostano a passetti, non scivolano
        const x1 = P5[0] + s * 0.06, z1 = P5[1] + 0.12; this.F0[o].push([1.39, 1.51, this.stand(P5[0], P5[1], eb, o), 0.05], [1.64, 1.76, this.stand(x1, z1, eb, o), 0.04]); this.F0[i].push([1.5, 1.63, this.stand(x1, z1, eb, i), 0.05]);
      }
    } else if (k === 'lancio') {   // spalanca la portiera con la spalla e si butta fuori di lato, raccolto (gt63)
      const ry = Math.max(0, S.h - 0.62), zp = this.zp = this.sill(); this.ry = ry; this.hip = S.h - ry;
      key(0, s * S.x, S.z, 0, ry); key(0.14, s * S.x, S.z, s * 0.25, ry); key(0.32, s * (S.x + 0.2), S.z - 0.02, s * 0.9, ry + 0.02); key(0.5, s * (S.W + 0.5), zp - 0.06, s * 1.1, 0.24);
      this.tl = { reach: [-0.05, 0.05], grip: 0.05, push: [0.06, 0.24], up: [0.2, 0.5], end: 0.5 }; this.end = [s * (S.W + 0.5), zp - 0.06];
    } else if (k === 'balzo') {   // da dov'è seduto (o dalla porta della corriera): si carica e salta di lato (gt63)
      const [x0, z0, y0] = this.da, W1 = v.W / 2 + (v.two ? 0.3 : 0.25), bd = v.boat || (v.plane && !v.air) ? 0.55 : 0.3;
      key(0, x0, z0, 0, y0); key(0.13, x0 + s * 0.06, z0, s * 0.35, y0); key(v.two ? 0.3 : 0.42, s * W1, z0 - 0.05, s * 0.9, Math.max(y0 * 0.7, bd));
      this.tl = { up: [0, v.two ? 0.3 : 0.42], end: v.two ? 0.3 : 0.42 }; this.end = [s * W1, z0 - 0.05];
    } else if (k === 'bike' || k === 'punch') {
      const zr = S.z, P0 = [s * (v.W / 2 + 0.34), zr + 0.1];
      this.go = k === 'punch' ? [s * (v.W / 2 + 0.44), zr + 0.28] : P0;
      let t0 = 0;
      if (k === 'punch') { this.pg = false;
        const fb = Math.atan2(-this.go[0], zr + 0.15 - this.go[1]);
        key(0, this.go[0], this.go[1], fb); key(0.55, this.go[0], this.go[1], fb); key(0.85, P0[0], P0[1], 0);
        t0 = 0.85; this.tl = { guard: [0, 0.2], jab: [0.2, 0.55], hit: 0.35 };
      } else { key(0, P0[0], P0[1], 0); this.tl = {}; }
      // (gt63) due passetti fino alla sella, il piede di fuori resta piantato mentre l'altra gamba passa sopra; poi regge il mezzo, da fermi
      const Q = (q) => t0 + q, i = -s, o = s, G0 = this.go, b1 = B[0][1], x1 = this.piedeGiu() ? s * 0.05 : 0;
      key(Q(0.24), s * (v.W / 2 + 0.12), zr + 0.06, 0); key(Q(0.55), s * 0.2, zr + 0.03, 0); key(Q(0.85), x1, zr, 0); key(Q(1.1), x1, zr, 0);
      const PP = k === 'punch' ? { [i]: [[0.52, 0.66, this.stand(P0[0], P0[1], 0, i), 0.06]], [o]: [[0.62, 0.78, this.stand(P0[0], P0[1], 0, o), 0.06]] } : { [i]: [], [o]: [] };
      this.F0 = { [i]: [[0, this.stand(G0[0], G0[1], b1, i)], ...PP[i], [Q(0.0), Q(0.14), [s * (v.W / 2 + 0.06), 0.09, zr - 0.02], 0.08]], [o]: [[0, this.stand(G0[0], G0[1], b1, o)], ...PP[o], [Q(0.08), Q(0.27), [s * 0.34, 0.1, zr + 0.14], 0.07]] };
      Object.assign(this.tl, { settle: [t0, Q(0.22)], over: [Q(0.2), Q(0.82)], ride: [Q(0.62), Q(1.02)], end: Q(1.1), helm: Q(0.8) });
    } else if (k === 'outBike') {
      const zr = S.z, ox = v.W / 2 + 0.34, i = -s, o = s, hx = this.HM.J.hips.position.x; this.HM.J.hips.position.x = 0;   // hx: le anche erano già spostate verso il piede a terra (js/sella.js)
      // (gt63) il piede di fuori a terra regge il peso finché l'altro non ha scavalcato e toccato; poi si scosta
      key(0, hx, zr, 0); key(0.24, s * 0.1, zr, 0); key(0.52, s * 0.3, zr + 0.03, 0); key(0.8, s * (ox - 0.08), zr + 0.06, s * 0.1); key(1.05, s * (ox + 0.02), zr + 0.06, s * 0.35);
      this.tl = { foot: [0, 0.22], over: [0.2, 0.74], stand: [0.74, 1.05], end: 1.05 };
      this.end = [s * (ox + 0.02), zr + 0.06];
      const E = this.end, W1 = this.stand(E[0], E[1], s * 0.35, i); W1[0] = s * Math.max(Math.abs(W1[0]), v.W / 2 + 0.1);
      this.F0 = { [i]: [[0, W1]], [o]: [[0, [s * 0.34, 0.1, zr + 0.14]], [0.72, 0.92, this.stand(E[0], E[1], s * 0.35, o), 0.07]] };
    } else if (k === 'bus') {
      const zd = v.L / 2 - 1.0; this.go = [s * (v.W / 2 + 0.45), zd];
      key(0, this.go[0], zd, face); key(0.16, this.go[0], zd, face); key(0.55, s * (v.W / 2 - 0.35), zd, face, 0.35);
      this.tl = { end: 0.55 };
    } else if (k === 'outBus') {
      const zd = v.L / 2 - 1.0;
      key(0, s * (v.W / 2 - 0.35), zd, out, 0.35); key(0.12, s * (v.W / 2 - 0.35), zd, out, 0.35); key(0.5, s * (v.W / 2 + 0.6), zd, out, 0); key(0.58, s * (v.W / 2 + 0.6), zd, out);
      this.tl = { end: 0.58 }; this.end = [s * (v.W / 2 + 0.6), zd];
    }
    this.X = X; this.Z = Z; this.Y = Y; this.B = B; this.b0 = b0;   // la prima chiave, all'inizio della clip, diventa il punto dove ci si è fermati (begin)
  }
  // ---------------------------------------------------------------- un fotogramma a piedi (da updateFoot): true se la clip
  // muove il personaggio (main.js salta il resto); false durante l'avvicinamento (main.js usa this.inp come comando)
  foot(dt, moving) {
    if (!this.on) return false;
    const F = this.frameOf(this.t);
    if (!F || this.lost()) { this.abort(); return false; }
    if (this.ph === 'volo') return this.volo(dt);
    if (this.ph === 'corre') return this.corre(dt, moving);
    if (this.ph === 'go') {
      if (moving) { this.abort(); return false; }
      return this.approach(dt, F);
    }
    this.ARM.idle();
    this.time += dt;
    this.pose(dt, F);
    if (this.camQ !== null) this.camera(dt, F);
    if (this.time >= this.tl.end && (!this.D || this.D.shut || this.D.ang < 0.02 || this.out || this.time > this.tl.end + 1.2)) this.finish(F);   // la portiera chiusa (o persa per strada)
    return true;
  }
  // il veicolo non c'è più (portato via, esploso, in fiamme) o il personaggio è stato buttato a terra
  lost() {
    const t = this.t, h = this.hero;
    if (h.down > 0) return true;
    if (t.kind === 'own') { const N = this.NOW(); if (this.modo) return N.veh !== this.veh; return N.dead || N.veh !== this.veh || (N.dmg && N.dmg.fireT >= 0 && !this.out); }
    if (t.kind === 'left') return !this.LEFT.includes(t.o) || t.o.wreck || t.o.M.dead || (t.o.M.dmg && t.o.M.dmg.fireT >= 0);
    const c = t.c; return c.dead || c.fly || c.burn || c.wreck || (c.two && c.fallen);
  }
  // avvicinamento (gt47): di corsa (scatto da lontano, corsa, poi passo per fermarsi giusto) fino al posto davanti alla
  // portiera. Se la linea dritta è ingombra (altre auto, muri, pali, il veicolo stesso) cerca un percorso su una griglia
  // di 40 cm attorno (A*), lo accorcia dove si vede dritto e lo ricalcola se resta fermo. Non rinuncia: lo ferma solo
  // chi gioca muovendosi (o se il veicolo non c'è più); se dal lato scelto non si arriva prova l'altro
  approach(dt, F) {
    const h = this.hero, [hx, hz] = this.local(F, h.x, h.z), [gx, gz] = this.go;
    const d = Math.hypot(gx - hx, gz - hz), G = this.toW(F, gx, 0, gz, _b);
    this.goT += dt; if (d < this.best - 0.05) { this.best = d; this.bestT = this.goT; }
    if (d < 0.14 || (this.goT - this.bestT > 0.8 && d < 0.9)) { this.begin(F); return this.foot(0, false); }
    if (this.goT > 40) { this.abort(); return false; }   // rete di sicurezza: in pratica non succede
    const stuck = this.goT - this.bestT > 0.7 && this.goT - (this.planT ?? -9) > 0.7;
    if (!this.path || stuck || (this.path.length && Math.hypot(this.path[this.path.length - 1][0] - G.x, this.path[this.path.length - 1][1] - G.z) > 0.5)) {
      this.planT = this.goT;
      this.path = this.clear(h.x, h.z, G.x, G.z) && !stuck ? [] : this.plan(h.x, h.z, G.x, G.z);
      if (!this.path) {   // da qui non si arriva: l'altro lato, se c'è posto
        const o = this.otherSide(F); this.path = o ? null : []; if (o) return false;
        if (Math.abs(hx) < this.v.W / 2 + 1 && Math.abs(hz) < this.v.L / 2 + 0.6 && this.goT > 0.9 && !this.muro(F.x, F.z, h.x, h.z, h.y)) { this.begin(F); return this.foot(0, false); }   // (gt72) stretto fra la fiancata e un muro, è già lì accanto: sale da dov'è
      }
      this.bestT = this.goT;
    }
    // il prossimo punto: salta quelli già raggiunti e quelli che si vedono dritti
    const P = this.path; while (P.length && (Math.hypot(P[0][0] - h.x, P[0][1] - h.z) < 0.45 || (P.length > 1 && this.clear(h.x, h.z, P[1][0], P[1][1])))) P.shift();
    const tx = P.length ? P[0][0] : G.x, tz = P.length ? P[0][1] : G.z, dx = tx - h.x, dz = tz - h.z, dl = Math.hypot(dx, dz) || 1;
    let rest = P.length ? dl : 0; for (let i = 1; i < P.length; i++) rest += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (P.length) rest += Math.hypot(G.x - P[P.length - 1][0], G.z - P[P.length - 1][1]); else rest = d;
    const m = rest > 0.9 ? 1 : clamp(0.25 + rest * 0.4, 0.25, 0.6);
    this.inp = { mx: dx / dl * m, mz: dz / dl * m, sprint: rest > 3, walk: false, jump: false, esatto: true };
    if (this.k === 'punch' && this.rider && !this.rider.gone) this.rider.clip = this.riderLook(0);
    return false;
  }
  // un punto dove il corpo sta (niente muri, auto, pali) e senza gradini alti rispetto a y
  freeAt(x, z, y) {
    const [px, pz] = this.hero.pushOut(x, z); if (Math.hypot(px - x, pz - z) > 0.12) return NaN;
    const g = this.world.surfaceAt(x, z, y + 0.6); return Math.abs(g - y) < 0.6 ? g : NaN;
  }
  // la linea dritta è percorribile? (a passi di 30 cm; l'ultimo tratto, sul posto della portiera, si accetta sempre)
  clear(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.3); let y = this.hero.y;
    for (let i = 1; i < n; i++) { const t = i / n; if (L * (1 - t) < 0.35) break; const g = this.freeAt(ax + (bx - ax) * t, az + (bz - az) * t, y); if (Number.isNaN(g)) return false; y = g; }
    return true;
  }
  // A* su una griglia di 40 cm attorno a partenza e arrivo (prima stretta, poi più larga): punti nel mondo, o null
  plan(sx, sz, gx, gz) {
    for (const M of [5, 11]) {
      const C = 0.4, x0 = Math.min(sx, gx) - M, z0 = Math.min(sz, gz) - M, nx = Math.ceil((Math.abs(sx - gx) + 2 * M) / C), nz = Math.ceil((Math.abs(sz - gz) + 2 * M) / C);
      if (nx * nz > 20000) return null;
      const N = nx * nz, st = new Int8Array(N), Y = new Float32Array(N), gs = new Float32Array(N).fill(1e9), par = new Int32Array(N).fill(-1), done = new Uint8Array(N);
      const id = (x, z) => clamp(Math.floor((z - z0) / C), 0, nz - 1) * nx + clamp(Math.floor((x - x0) / C), 0, nx - 1);
      const cx = (i) => x0 + (i % nx + 0.5) * C, cz = (i) => z0 + (Math.floor(i / nx) + 0.5) * C;
      const s0 = id(sx, sz), g0 = id(gx, gz); st[s0] = 1; Y[s0] = this.hero.y; st[g0] = 1; Y[g0] = this.world.surfaceAt(gx, gz, this.hero.y + 0.6);
      const ok = (i, from) => {   // libero e raggiungibile da 'from' (gradino basso)
        if (!st[i]) { const g = this.freeAt(cx(i), cz(i), Y[from]); st[i] = Number.isNaN(g) ? 2 : 1; Y[i] = Number.isNaN(g) ? 0 : g; }
        return st[i] === 1 && Math.abs(Y[i] - Y[from]) < 0.6;
      };
      const hh = (i) => { const ax = Math.abs(cx(i) - gx), az = Math.abs(cz(i) - gz); return Math.max(ax, az) + 0.414 * Math.min(ax, az); };
      const heap = [[hh(s0), s0]]; gs[s0] = 0; let found = false, it = 0;
      const push = (e) => { heap.push(e); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[k] = heap[p]; k = p; } heap[k] = e; };
      const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[k] = heap[c]; k = c; } heap[k] = e; } return top; };
      while (heap.length && it++ < 6000) {
        const [, i] = pop(); if (done[i]) continue; done[i] = 1;
        if (i === g0) { found = true; break; }
        const ix = i % nx, iz = Math.floor(i / nx);
        for (let ddz = -1; ddz <= 1; ddz++) for (let ddx = -1; ddx <= 1; ddx++) {
          if (!ddx && !ddz) continue; const jx = ix + ddx, jz = iz + ddz; if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
          const j = jz * nx + jx; if (done[j] || !ok(j, i)) continue;
          if (ddx && ddz && (!ok(iz * nx + jx, i) || !ok(jz * nx + ix, i))) continue;   // niente spigoli tagliati
          const ng = gs[i] + C * (ddx && ddz ? 1.414 : 1); if (ng < gs[j]) { gs[j] = ng; par[j] = i; push([ng + hh(j), j]); }
        }
      }
      if (!found) continue;
      const out = []; for (let i = par[g0]; i >= 0 && i !== s0; i = par[i]) out.unshift([cx(i), cz(i)]);
      out.push([gx, gz]);
      return out;
    }
    return null;
  }
  // l'altro lato del veicolo, se il suo posto davanti alla portiera è libero: rifà la clip da lì
  otherSide(F) {
    if (this.k === 'bus' || this.sideSwap) return false;
    const v = this.v, s = -this.s, S = v.two ? null : this.seat();
    const at = v.two ? [s * (v.W / 2 + 0.34), this.seat().z + 0.1] : [s * (S.W + 0.4), S.zb + 0.25];
    if (!this.pickSide(F, [s], () => at)) return false;
    this.s = s; this.sideSwap = true; this.path = null;
    if (this.D) { const M = this.modelOf(this.t); this.D = M ? this.door(M, s > 0 ? 2 : 3) : null; }
    this.build(); return true;
  }
  begin(F) {
    this.ph = 'clip'; this.inp = null; this.time = 0; this.AW = null; this.camPick(F, this.hero); this.hero.clip = this.clipFn; this.hero.speed = 0; this.ARM.idle();
    // la prima chiave: da dove si è fermato
    const [hx, hz] = this.local(F, this.hero.x, this.hero.z), hb = this.hero.a - F.yaw;
    this.X[0] = [0, hx]; this.Z[0] = [0, hz]; this.B[0] = [0, this.B[1] ? this.B[1][1] + ang(hb - this.B[1][1]) : hb];
    if (this.F0 && this.k !== 'bus') for (const sd of [-1, 1]) { const q = this.stand(hx, hz, hb, sd); this.F0[sd].splice(0, 1, [0, q], ...(this.k === 'bike' || this.k === 'punch' ? [] : [sd === 1 ? [0, 0.2, q, 0.06] : [0.05, 0.22, q, 0.05]])); }   // i piedi dove si è fermato davvero
    if (this.k === 'steal') {   // l'autista: un vero pedone, seduto al suo posto
      const c = this.t.c; this.ped = this.OCC.seat(c);
      if (this.ped) { this.ped.dead0 = this.ped.dead; this.ped.clip = () => this.PT; this.PT = this.pedSit(c); }
      else { this.k = 'car'; this.build(); this.X[0] = [0, hx]; this.Z[0] = [0, hz]; }
    }
  }
  // camera: terza persona, di tre quarti dietro alla portiera (o al mezzo), senza strappi
  // da dove guarda: di tre quarti dietro dal lato della clip (moto e scooter: davanti, se la camera è già lì: niente giri attorno
  // al mezzo); se in mezzo c'è un muro o un pilastro (auto in sosta contro il portico) l'angolazione libera più vicina
  camPick(F, P) {
    const s = this.s, two = this.v.two, o = two ? 1.0 : Math.PI / 4, ST = this.ST, L = two ? [o, Math.PI - o, Math.PI / 2, 0.35] : this.k === 'steal' ? [0.2, 0.4, o, Math.PI - o] : [o, 0.4, 0.05, Math.PI - o];   // furto: più da dietro, l'autista vola di lato e non contro la camera
    if (two && Math.abs(ang(F.yaw - s * L[1] - ST.fyaw)) < Math.abs(ang(F.yaw - s * L[0] - ST.fyaw))) L.unshift(L.splice(1, 1)[0]);
    let q0 = L[0], bk = -1;
    for (const q of L) {
      const a = F.yaw - s * q, bx = P.x - Math.sin(a) * 3.6, bz = P.z - Math.cos(a) * 3.6, k = Math.min(this.camK(P.x, P.z, bx, bz, P.y), this.poles(P.x, P.z, bx, bz));
      if (k > 0.92) { q0 = q; break; } if (k > bk) { bk = k; q0 = q; }
    }
    this.camQ = q0;
  }
  // pali, cartelli, lampioni, alberi tra il personaggio e la camera (camK vede solo i palazzi): 0.5 se uno copre la scena
  poles(ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    let k = 1;
    for (const c of this.world.nearColliders((ax + bx) / 2, (az + bz) / 2, Math.sqrt(L2) / 2 + 1)) {
      if (!c.c || (c.b && c.b.dead)) continue;
      const u = ((c.c[0] - ax) * dx + (c.c[1] - az) * dz) / L2; if (u < 0.2 || u > 1.05) continue;
      if (Math.hypot(ax + dx * u - c.c[0], az + dz * u - c.c[1]) < c.c[2] + 0.45) { if (c.veh || (c.b && c.b.car)) k = Math.min(k, 0.8); else return 0.5; }   // un veicolo: meglio un'altra angolazione, se c'è
    }
    return k;
  }
  camera(dt, F) {
    const ST = this.ST, want = F.yaw - this.s * this.camQ;
    ST.fyaw += ang(want - ST.fyaw) * Math.min(1, dt * 1.8); ST.lookT = 0;
  }
  // ---------------------------------------------------------------- posa del personaggio (e dell'autista, della portiera)
  pose(dt, F) {
    const t = this.time, s = this.s, k = this.k, h = this.hero, HERO = this.HERO;
    if (this.modo) { const P = this.NOW().group.position; P.x = F.x; P.z = F.z; h.swim = false; h.ground = true; }   // in corsa il modello è ancora dov'era un fotogramma fa
    this.sl = this.slide(t); const rx = trk(this.X, t) + this.sl, rz = trk(this.Z, t), ry = trk(this.Y, t), b = trk(this.B, t);
    const W = this.toW(F, rx, ry, rz, _b), a = F.yaw + b;
    h.x = W.x; h.z = W.z; h.y = W.y; h.a = a; h.speed = 0; h.vx = h.vz = 0;
    HERO.position.copy(W); HERO.rotation.set(0, a, 0); HERO.updateMatrixWorld(true);
    this.root = [rx, ry, rz, b]; h.roof = h.feet = h.dita = h.porta = null; this.AP = this.AW || {}; this.AW = {}; this.AN = {}; this.dt = dt;
    let T = STAND(); this.seated = 0;
    if (k === 'car' || k === 'steal') { T = this.carIn(t, F, T); const c = seg(t, this.tl.end - 0.3, this.tl.end - 0.12); if (c > 0) h.dita = { R: c, L: c }; }   // le mani si chiudono sul volante prima di guidare
    else if (k === 'out') T = this.carOut(t, F, T);
    else if (k === 'bike' || k === 'punch') T = this.bikeIn(t, F, T);
    else if (k === 'outBike') T = this.bikeOut(t, F, T);
    else if (k === 'lancio' || k === 'balzo') T = this.buttato(t, F, T);
    else if (k === 'bus' || k === 'outBus') {   // corriera: la porta soffia e si apre, due gradini svelti, si richiude
      const u = k === 'bus' ? seg(t, 0.16, 0.55) : 1 - seg(t, 0.12, 0.5), d = k === 'bus' ? 0.16 : 0.12; T.ll = -0.5 * bell(t, d, d + 0.22); T.lk = 0.06 + 0.9 * bell(t, d, d + 0.22); T.rl = -0.4 * bell(t, d + 0.14, d + 0.4); T.rk = 0.06 + 0.7 * bell(t, d + 0.14, d + 0.4); T.lean = 0.12 * u; T.la = -0.3 * u; T.ra = -0.2 * u;
      if (!this.ev.has('open')) { this.ev.add('open'); this.audio.door('open', this.vol(F.x, F.z), true); }
    }
    this.T = T;
    this.HM.pose(h, dt);
    HERO.position.copy(W); HERO.rotation.set(0, a, 0);
    const G = this.seated && this.modelOf(this.t);   // seduto: l'auto su una salita è inclinata, e lui con lei
    if (G) { G.group.updateMatrixWorld(true); HERO.position.lerp(_a.set(rx, ry, rz).applyMatrix4(G.group.matrixWorld), this.seated); G.group.getWorldQuaternion(_q); _q.multiply(_q2.setFromAxisAngle(UPV, b)); HERO.quaternion.slerp(_q, this.seated); }
  }
  // l'autista com'era seduto un attimo prima (js/drivers.js), vivo o accasciato
  pedSit(c) { const p = this.ped; return this.PS = { ...(p.dead ? slumpPose(this.veh, (c.guy && c.guy.side) || 1) : p.pose || drivePose(this.veh)) }; }
  // dal lato del passeggero: di quanto la radice è già passata verso il posto di guida (0 per chi sale e scende dal suo lato)
  slide(t) {
    const L = this.tl, S = this.G; if (this.s > 0 || !(this.k === 'car' || this.k === 'steal' || this.k === 'out' || this.k === 'lancio')) return 0;
    return 2 * S.x * (this.k === 'out' ? 1 - ss(t / SLIDE + 1) : this.k === 'lancio' ? 1 - ss(t / (SLIDE * 0.6) + 1) : L.over ? seg(t, L.over[0], L.over[1]) : 0);
  }
  // posa da seduto del protagonista: al volante o, scivolando fra i sedili (u 0 passeggero, 1 guida), a metà
  sitPose(u) {
    if (u >= 1) return drivePose(this.veh); const A = ridePassenger(this.veh); if (u <= 0) return A;
    const T = mix(A, drivePose(this.veh), u), e = Math.sin(Math.PI * u); T.hy += 0.05 * e; T.lk += 0.25 * e; T.rk += 0.25 * e; T.hz = (T.hz || 0) + 0.1 * e; return T;
  }
  // braccio verso un punto del mondo (cinematica inversa): side 'l' (J.la) o 'r' (J.ra), w quanto
  // v: quanto conta di lato, se non è uguale a w (gt66: un braccio che dal fianco attraversa il corpo prima va avanti e poi di lato, o passa nella pancia)
  armTo(T, side, P, w = 1, v = w) {
    const k = side + (this.AN[side] = (this.AN[side] || 0) + 1); if (w <= 0) return;   // (gt63) ogni presa ha il suo nome, anche quando le altre sono finite: se no quella dopo ereditava il braccio di quella prima e scattava
    const J = this.HM.J, B = this.HM.body && this.HM.body(); _l.copy(P);
    if (B && B.CU) { HERO_INV.copy(this.HERO.matrixWorld).invert(); const [c, q] = B.CU; _l.applyMatrix4(HERO_INV); _l.set(_l.x - c[0], _l.y - c[1], _l.z - c[2]).applyQuaternion(_q.set(-q[0], -q[1], -q[2], q[3])); }   // corpo nuovo: il petto com'è prima di chinarsi sotto il tetto
    else J.chest.worldToLocal(_l);
    const r = this.HM.ik(side === 'l' ? -0.255 : 0.255, [_l.x, _l.y, _l.z]);
    // la rotazione della spalla si legge a meno di un giro: quello più vicino al fotogramma di prima, se no il braccio fa il giro largo
    const P0 = this.AP[k], ref = P0 ? P0[0] : T[side + 'a']; r[0] = ref + ang(r[0] - ref);
    if (P0) { const m = 15 * this.dt; for (let i = 0; i < 3; i++) r[i] = P0[i] + clamp(r[i] - P0[i], -m, m); } this.AW[k] = r;   // e di lato, dove la spalla è indecisa, non scatta
    if (side === 'l') { T.la = lerp(T.la, r[0], w); T.lz = lerp(T.lz ?? -T.az, r[1], v); T.lf = lerp(T.lf, r[2], w); }
    else { T.ra = lerp(T.ra, r[0], w); T.rz = lerp(T.rz ?? T.az, r[1], v); T.rf = lerp(T.rf, r[2], w); }
  }
  // caviglia (side -1 destra, +1 sinistra) di chi sta in piedi con la radice in (x, z) girata di b, nel sistema del veicolo
  stand(x, z, b, side) { return [x + side * 0.1 * Math.cos(b), 0.09, z - side * 0.1 * Math.sin(b)]; }
  // punto del veicolo nello spazio dell'eroe
  hs(p) { const [rx, ry, rz, b] = this.root, x = p[0] - rx, z = p[2] - rz, c = Math.cos(b), s = Math.sin(b); return [x * c - z * s, p[1] - ry, x * s + z * c]; }
  // i piedi stanno dove poggiano (F0: posto di partenza, poi [da, a, posto nuovo, quanto si alza]) mentre il corpo si muove
  feet(T, t, w, W2 = null) {   // W2 (gt63): un peso per piede
    if (this.sl) w *= 1 - this.sl / (2 * this.G.x);   // scivolando di sedile i piedi vanno coi pedali della posa da seduto
    if (w > 0) for (const sd of [-1, 1]) { const K = this.F0[sd], dx = this.sl; let p = K[0][1]; for (let i = 1; i < K.length; i++) { const [a, b, q, h] = K[i]; if (t >= b) p = q; else { if (t > a) { const u = (t - a) / (b - a), e = ss(u); p = [lerp(p[0], q[0], e), lerp(p[1], q[1], e) + h * Math.sin(Math.PI * u), lerp(p[2], q[2], e)]; } break; } } const q = this.hs(dx ? [p[0] + dx, p[1], p[2]] : p); const ws = W2 ? W2[sd] : w; if (W2 && ws <= 0) continue; legTo(T, sd, q, ws); if (W2) q[3] = ws; (this.hero.feet || (this.hero.feet = {}))[sd] = q; this.hero.feet.w = w; }
  }
  // il soffitto sopra la testa (js/persona.js, duck): sit quanto è seduto
  roof(sit, gap = 0) { const [x, y, z, b] = this.root, D = this.D; if (!this.RF) this.RF = {}; this.RF.gap = gap - 0.012; return roofOver(this.veh, x, y, z, b, sit, !!D && D.ang < 0.2 && D.p.st !== 2, this.RF); }
  // dove si sta in piedi nel vano per entrare e uscire: abbastanza indietro perché la testa, chinandosi, stia dietro al montante del parabrezza
  sill() { const S = this.G, P = this.v.P, top = this.v.hero ? 0.3 : P.L / 2 - P.dB; return clamp(Math.min(S.zb + 0.25 * (S.zf - S.zb), top - 0.42), S.zb - 0.14, S.zf); }
  // quanto è basso il bordo del tetto rispetto a chi entra: 0.3 (furgoni e camion: appena un cenno) … 1 (sportive: piegato in due)
  low() { const S = this.G, z = this.zp; let e = 0; for (const q of [S.z, z]) e = Math.max(e, headRoom(this.veh, S.W * 0.66, q)); return clamp((1.95 + this.ry - e) / 0.62, 0.3, 1); }
  // maniglia interna: quanto dietro al cardine; nei camion la portiera è lunga e il sedile sta indietro, lei sta comunque a portata di braccio
  presaU() { const S = this.G; return clamp(S.zf - S.z - 0.4, 0.28 * (S.zf - S.zb), 0.62 * (S.zf - S.zb)); }
  // pugno di dentro sul volante
  wheel(F) { const S = this.G, Ld = S.zf - S.zb, yd = Math.min(S.hb - 0.04, S.hr - 0.3); return this.wp(F, [this.s * S.x - this.s * 0.1, Math.min(yd - 0.02, S.h + 0.42) + 0.02, S.z + Math.min(0.7 * Ld - 0.32, 0.5)]); }
  wp(F, p, out = _a) { return this.toW(F, p[0], p[1], p[2], out); }
  walk(T, t, a, b, k = 1) {   // passi mentre la radice si sposta
    if (t < a || t > b) return; const u = (t - a) / (b - a), q = Math.sin(u * Math.PI * 2) * k, e = Math.sin(u * Math.PI) * k;
    T.ll += -0.42 * q; T.rl += 0.42 * q; T.lk += 0.5 * Math.max(0, q) + 0.1 * e; T.rk += 0.5 * Math.max(0, -q) + 0.1 * e; T.la += 0.2 * q; T.ra -= 0.2 * q;
  }
  // ---- salire in auto (anche rubandola)
  carIn(t, F, T) {
    const s = this.s, S = this.G, L = this.tl, D = this.D, fr = s > 0 ? 'r' : 'l', Ld = S.zf - S.zb, uH = S.zf - (S.zb + 0.25), yH = S.hb - 0.09;
    // maniglia: allunga il braccio, apre tirando, la portiera va per inerzia fino in fondo
    // (gt63) strattone: tira col peso di tutto il corpo, sempre più in fretta, e la lancia; lei arriva da sola a fine corsa e rimbalza appena
    const reach = seg(t, L.reach, L.grip), held = t < L.let ? 1 : 1 - seg(t, L.let, L.let + 0.22), yk = bell(t, L.yank[0], L.yank[1]);
    if (D && !this.ev.has('open') && t >= L.grip) { this.ev.add('open'); this.audio.door('open', this.vol(F.x, F.z), D.big); if (this.ped && !this.ped.dead) this.crowd.scream(this.ped); }
    if (D && t < L.pull[1]) this.setDoor(D, Math.max(0.78 * clamp((t - L.pull[0]) / (L.pull[1] - L.pull[0]), 0, 1) ** APRE, t < L.pull[0] ? D.ang : 0));
    else if (D && t < L.step[0] + 0.1) this.lascia(0.78 * APRE / (L.pull[1] - L.pull[0]));
    T.lean = 0.04 + 0.24 * reach * held * (1 - seg(t, L.yank[0], L.yank[0] + 0.1)) - 0.34 * yk + (this.k === 'steal' ? 0.05 : 0); T.lk += 0.18 * reach * held; T.rk += 0.18 * reach * held; T.hy -= 0.03 * reach * held + 0.11 * yk;
    T.chestZ = s * (0.22 * reach * held * (1 - yk) - 0.5 * yk); T.hz = -s * 0.1 * yk; { const o = s > 0 ? 'l' : 'r'; T[o + 'a'] += 0.6 * yk; T[o + 'f'] -= 0.55 * yk; T.az += 0.2 * yk; }   // la spalla che tira va indietro, l'altro braccio bilancia
    this.armTo(T, fr, this.wp(F, this.doorPt(uH, 0.06, yH)), reach * held);
    // furto: dentro con le braccia, lo afferra, lo tira fuori, lo butta
    const p = this.ped;
    if (this.k === 'steal' && p) {
      if (!p.gone && p.held) {
        const g = L.grab, dg = L.drag, gr = seg(t, g[0], g[1]), pull = seg(t, dg[0], dg[1]), dead = p.dead0;
        // l'autista: seduto, poi strattonato fuori; si gira verso chi lo tira, le gambe vengono dietro
        const x0 = lerp(S.x, s * S.x, seg(t, L.grip, dg[0]));   // tirato giù dal lato del passeggero: prima scivola fra i sedili
        const px = lerp(x0, s * (S.W + 0.55), seg(t, dg[0], dg[0] + 0.3)) + s * 0.22 * seg(t, dg[0] + 0.27, dg[1]), pz = S.z - (0.34 + 0.8 * Math.max(0, 1 - Ld)) * seg(t, dg[0] + 0.1, dg[1] - 0.05);   // appena oltre la soglia va indietro, lontano dal pannello della portiera aperta
        const py = lerp(this.ry, 0, seg(t, dg[0] + 0.08, dg[0] + 0.34)), pb = s * (1.5 * seg(t, dg[0] - 0.1, dg[0] + 0.2) + 0.77 * seg(t, dg[0] + 0.16, dg[1]) + 1.1 * seg(t, dg[1], L.fling));   // prima si gira verso l'esterno, poi esce
        const W2 = this.toW(F, px, py, pz, _l); p.x = W2.x; p.y = W2.y; p.z = W2.z; p.a = F.yaw + pb;
        _e.set(0, F.yaw + pb, 0); p.held.q.setFromEuler(_e);
        const sit = this.PS || this.pedSit(this.t.c), up = { lean: dead ? 0.7 : 0.45, hy: dead ? 0.7 : 0.82, head: dead ? 0.6 : -0.2, chestZ: 0, la: dead ? 0.2 : -1.9, ra: dead ? 0.2 : -1.7, lf: dead ? -0.3 : -1.2, rf: dead ? -0.3 : -1.4, az: 0.5, ll: -0.7, rl: -0.2, lk: 1.1, rk: 0.7, r: 14 };
        const scare = dead ? 0 : seg(t, L.grip, L.grip + 0.3) * (1 - pull);
        this.PT = mix(sit, up, pull); { const m = seg(t, dg[0] - 0.12, dg[0] + 0.16); for (const q of ['la', 'ra', 'lf', 'rf', 'lz', 'rz']) this.PT[q] = lerp(sit[q] ?? (q === 'lz' ? -0.2 : q === 'rz' ? 0.2 : 0), up[q] ?? (q === 'lz' ? -0.35 : 0.35), m); }   // le braccia lasciano subito il volante e coprono il viso
        { const e = bell(t, dg[0] - 0.02, dg[0] + 0.52) * this.low(); this.PT.lean += 0.08 * e; this.PT.cu = (this.PT.cu || 0) + 0.5 * e; this.PT.head += 0.5 * e; }   // tirato fuori con la testa bassa, sotto il montante
        if (scare) { this.PT.hdy = s * 1.0 * scare; this.PT.la = lerp(this.PT.la, -1.8, scare * 0.7); this.PT.lf = lerp(this.PT.lf, -1.9, scare * 0.7); }
        // le mani del personaggio sulle spalle (sul colletto) dell'autista
        if (gr > 0) {
          const C = p.rig.J.chest, H = this.HERO; C.updateMatrixWorld(true); H.worldToLocal(C.localToWorld(_e2.set(0, 0.4, 0.04)));   // (gt63) una mano per spalla, sempre davanti a sé: girandosi insieme non incrocia più le braccia nel busto
          const cx = clamp(_e2.x, -0.3, 0.3), cz = Math.max(0.24, _e2.z - 0.04); this.armTo(T, 'l', H.localToWorld(_a.set(cx - 0.16, _e2.y, cz)), gr); this.armTo(T, 'r', H.localToWorld(_a.set(cx + 0.16, _e2.y, cz)), gr); this.GR = T;
          T.lean = lerp(T.lean, 0.42 - 0.3 * pull, gr); T.lk += 0.25 * gr; T.rk += 0.25 * gr; T.hy -= 0.05 * gr; T.chestZ = -s * 0.25 * pull;
        }
        // lo butta: le braccia vanno avanti, lui vola a terra
        if (t >= L.fling) {
          const dir = this.toW({ x: 0, y: 0, z: 0, yaw: F.yaw }, s * 0.86, 0, -0.5, _a), push = dead ? 1.6 : 2.4;   // in fuori e indietro, nel varco della portiera aperta (davanti c'è lei), lontano dalla camera che sta dietro
          p.held = null; p.clip = null; this.crowd.knock(p, dir.x * push, dir.z * push, dead ? 0.8 : 1.6, dead ? 0 : 6, dead ? 1.4 : 3.4, 'player', 'melee');
          p.foe = p.tough; this.audio.thud(1.4 * this.vol(F.x, F.z)); this.t.c.fled = this.t.c.drvOut = true; this.crowd.alarm(p.x, p.z, 12, 0.6);
        }
      }
      if (t > L.drag[1] - 0.05 && t < L.fling + 0.25) { const e = bell(t, L.drag[1] - 0.05, L.fling + 0.25); T.la = lerp(T.la, -1.5, e); T.ra = lerp(T.ra, -1.5, e); T.lf = lerp(T.lf, -0.3, e); T.rf = lerp(T.rf, -0.3, e); T.lean += 0.25 * e; T.chestZ = s * 0.5 * e; }
      if (t >= L.fling && this.GR && t < L.fling + 0.2) { const e = 1 - seg(t, L.fling, L.fling + 0.2); for (const q of ['la', 'ra', 'lf', 'rf', 'lz', 'rz']) { const d = q === 'lz' ? -T.az : T.az; T[q] = lerp(T[q] ?? d, this.GR[q] ?? d, e); } }
    }
    plant(T, 1); if (t < L.step[0]) this.feet(T, t, seg(t, 0, 0.1));
    const giro = L.grab ? L.grab[0] - 0.06 : L.step[0] + 0.06; if (t > L.let) this.hero.porta = this.pannello(t < giro ? seg(t, L.let, L.let + 0.06) : 1, t < giro);
    // dentro: nel vano della portiera, una gamba oltre la soglia, giù con la schiena curva e la testa sotto il montante, seduto, l'altra
    // gamba dentro, poi si raddrizza quanto il tetto permette
    const st = L.step, si = L.sit, lg = L.legs, cl = L.close, inn = s > 0 ? 'l' : 'r';
    if (t >= st[0]) {
      const low = this.low(), bd = seg(t, L.bend[0], L.bend[1]) * low, dn = seg(t, si[0], si[1]), se = seg(t, lg[0], lg[1]), Z = this.sitPose(s > 0 ? 1 : this.sl / (2 * S.x)); this.seated = dn;
      const E = { lean: 0.04 + 0.5 * bd, cu: 0.6 * bd, head: 0.4 * bd, hy: 0.95 - 0.1 * bd, chestZ: 0, la: -0.25, ra: -0.25, lf: -0.5, rf: -0.5, az: 0.14, hz: -s * 0.2 * bell(t, si[0] - 0.05, lg[1]) };
      E.hy = lerp(E.hy, this.hip, dn);
      T = mix(T, E, seg(t, st[0], st[0] + 0.2)); T = mix(T, { ...Z, ll: T.ll, rl: T.rl, lk: T.lk, rk: T.rk, llz: T.llz || 0, rlz: T.rlz || 0 }, se);
      this.feet(T, t, 1);
      this.armTo(T, inn, this.wheel(F), seg(t, L.bend[0] + 0.1, si[0] + 0.12) * (1 - se));          // la mano di dentro cerca il volante
      if (D) this.armTo(T, fr, this.wp(F, this.doorPt(Ld * 0.45, -0.16, S.hb + 0.02 - 0.3 * dn)), seg(t, L.bend[0], L.bend[1]) * (1 - se));   // quella di fuori si appoggia alla portiera
      this.hero.roof = this.roof(se, 1 - seg(t, st[0], L.bend[1] - 0.1));
    }
    // chiude: allunga il braccio di fuori sulla portiera aperta, la tira e la lascia andare
    if (t >= cl[0] && D) {
      const wR = seg(t, cl[0], cl[0] + 0.15) * (1 - seg(t, L.slam, L.slam + 0.2));
      this.riprendi();
      if (t < L.slam) this.setDoor(D, lerp(D.ang, lerp(this.seg0, 0.78, seg(t, cl[0] + 0.12, L.slam)), 0.5));
      else if (!this.ev.has('slam')) { this.ev.add('slam'); this.free(D, -4.6); }
      this.armTo(T, fr, this.wp(F, this.doorPt(Ld * 0.42, -0.08, S.hb - 0.2)), wR);
      T.hz = (T.hz || 0) - s * 0.14 * wR; T.lean += 0.06 * wR;
    }
    if (t >= cl[0] && !D && !this.ev.has('slam')) { this.ev.add('slam'); }
    T.r = t < st[0] ? 26 + 20 * seg(t, 0.08, 0.2) : 46 + 16 * seg(t, st[0], st[0] + 0.3);   // coi piedi appoggiati la posa segue il corpo senza ritardo
    return T;
  }
  // ---- scendere dall'auto
  carOut(t, F, T) {
    const s = this.s, S = this.G, L = this.tl, D = this.D, fr = s > 0 ? 'r' : 'l', Ld = S.zf - S.zb;
    // seduto; si china in avanti con la schiena curva, gamba di fuori a terra, fuori con la testa bassa; dritto solo quando il tetto è passato
    const Z = this.sitPose(s > 0 ? 1 : this.sl / (2 * S.x)), low = this.low(), bd = seg(t, L.bend[0], L.bend[1]), up = seg(t, L.up[0], L.up[1]), ri = seg(t, L.rise[0], L.rise[1]), inn = s > 0 ? 'l' : 'r';
    T = mix({ ...Z }, { lean: 0.02 + 0.5 * low, cu: 0.15 + 0.5 * low, head: 0.05 + 0.4 * low, hy: this.hip, la: -0.5, ra: -0.45, lf: -0.6, rf: -0.6, az: 0.16 }, bd);
    this.seated = 1 - bd; const p0 = seg(t, s > 0 ? 0 : -SLIDE, s > 0 ? 0.16 : 0.2 - SLIDE); if (this.P0 && p0 < 1) T = mix(this.P0, T, p0);
    if (up > 0) T.hy = lerp(this.hip, 0.95 - 0.12 * low, up); T = mix(T, STAND(), ri); T.cu = lerp(T.cu || 0, 0, ri); T.hz = -s * 0.12 * bell(t, L.bend[0], L.rise[1]);
    this.feet(T, t, 1);
    this.armTo(T, inn, this.wheel(F), seg(t, 0.2, 0.38) * (1 - seg(t, L.up[0] - 0.22, L.up[0] + 0.04)));   // si aiuta tenendo il volante
    if (t < L.rise[1]) this.hero.roof = this.roof(1 - bd); this.hero.porta = this.pannello(1 - seg(t, L.edge[0], L.edge[0] + 0.1));
    // chinato non lascia pendere le mani: quella di dentro si spinge sul sedile, quella di fuori sul bordo della portiera
    this.armTo(T, inn, this.wp(F, [s * (S.x + 0.1), S.h + 0.03, S.z + 0.12]), seg(t, L.up[0] - 0.2, L.up[0] + 0.02) * (1 - seg(t, L.up[1] - 0.16, L.up[1] + 0.1)));
    if (D) this.armTo(T, fr, this.wp(F, this.doorPt(Ld * 0.55, -0.2, S.hb - 0.12)), seg(t, L.push[1] + 0.1, L.push[1] + 0.32) * (1 - seg(t, L.up[0] + 0.14, L.up[0] + 0.36)));
    // apre: braccio di fuori alla maniglia interna, spinge
    const wA = seg(t, L.reach[0], L.reach[1]) * (1 - seg(t, L.push[1], L.push[1] + 0.2));
    if (D) {
      if (!this.ev.has('open') && t >= L.grip) { this.ev.add('open'); this.audio.door('open', this.vol(F.x, F.z), D.big); }
      if (t < L.push[1]) this.setDoor(D, 0.8 * clamp((t - L.push[0]) / (L.push[1] - L.push[0]), 0, 1) ** APRE); else if (t < L.edge[0]) this.lascia(0.8 * APRE / (L.push[1] - L.push[0]));
    }
    { const e = bell(t, L.push[0] - 0.04, L.push[1] + 0.14); T.hz = (T.hz || 0) - s * 0.2 * e; T.chestZ = (T.chestZ || 0) + s * 0.35 * e; }   // spallata
    this.armTo(T, fr, this.wp(F, this.doorPt(this.presaU(), -0.09, S.hb - 0.15)), wA);   // maniglia interna davanti alla spalla: il gomito resta dentro
    T.hz = (T.hz || 0) - s * 0.12 * wA;
    // si gira verso la portiera e la chiude con una spinta
    const wE = seg(t, L.edge[0], L.edge[1]) * (1 - seg(t, L.let, L.let + 0.2));
    if (D && t >= L.edge[0] && !L.passo) {
      this.riprendi(); if (t < L.let) this.setDoor(D, lerp(this.seg0, 0.55, seg(t, L.shove[0], L.let)));
      else if (!this.ev.has('slam')) { this.ev.add('slam'); this.free(D, -5.2); }
    }
    if (t >= L.edge[0] - 0.05 && !L.passo) {
      const a = D ? D.ang : 0.6, P = this.doorPt(Ld * 0.78, -0.05, S.hb - 0.3, a);
      this.armTo(T, fr, this.wp(F, P), wE, wE ** 3); T.lean += 0.12 * wE; T.chestZ = -s * 0.15 * wE;
      this.walk(T, t, L.shove[0], L.shove[1], 0.35);
    }
    T.r = 62;
    return T;
  }
  // ---- in sella (con il pugno, se c'è qualcuno)
  bikeIn(t, F, T) {
    const s = this.s, L = this.tl, R = this.R, ride = ridePose(R), inn = s > 0 ? 'l' : 'r';
    if (this.k === 'punch') {
      const p = this.rider, j = L.jab, u = clamp((t - j[0]) / (j[1] - j[0]), 0, 1), e = t < j[0] ? 0 : u < 0.42 ? Math.sin(u / 0.42 * Math.PI / 2) : Math.max(0, 1 - (u - 0.42) / 0.58);
      const gk = seg(t, 0, 0.15) * (1 - seg(t, j[1], j[1] + 0.25)), arm = s > 0 ? 'r' : 'l';
      T.la = lerp(T.la, -0.62, gk); T.ra = lerp(T.ra, -0.62, gk); T.lf = lerp(T.lf, -1.95, gk); T.rf = lerp(T.rf, -1.95, gk); T.az = lerp(T.az, 0.22, gk); T.lean = lerp(T.lean, 0.12, gk);
      if (p && !p.gone && p.held && !this.ev.has('hit')) { const Hd = p.rig.J.head; Hd.updateMatrixWorld(true); Hd.localToWorld((this.PG || (this.PG = new THREE.Vector3())).set(0, 0.16, 0.02)); this.pg = true; p.clip = this.riderLook(seg(t, 0, j[0] + 0.1)); }
      if (this.pg && e > 0) { this.armTo(T, arm, _a.copy(this.PG), e); T.chestZ = (arm === 'r' ? -0.45 : 0.42) * e; T.lean += 0.1 * e; }   // il pugno arriva alla testa del pilota e (gt63) torna indietro da lì anche se lui è già volato via
      if (p && !p.gone) {
        if (!this.ev.has('hit') && t >= L.hit) {
          this.ev.add('hit'); this.audio.punch(this.vol(F.x, F.z));
          const dir = this.toW({ x: 0, y: 0, z: 0, yaw: F.yaw }, -s, 0, 0, _a); this.OCC.punchOff(this.t.c, dir.x, dir.z); this.crowd.alarm(F.x, F.z, 14, 0.5);
        }
      }
    }
    if (t < L.settle[0]) plant(T, 1);
    const o = L.over, oo = (t - o[0]) / (o[1] - o[0]), lift = bell(t, o[0], o[1]), rd = seg(t, L.ride[0], L.ride[1]), W2 = { [s]: seg(t, 0, 0.1), [-s]: seg(t, 0, 0.1) * (1 - seg(t, o[0], o[0] + 0.12)) };
    if (t >= L.settle[0]) {
      // mani al manubrio, busto in avanti; la gamba di dentro passa sopra la sella (indietro, in fuori, ginocchio piegato)
      const hands = seg(t, L.settle[0], L.settle[1]), se = this.sellaPosa(s);
      T.lean = lerp(T.lean, 0.32, hands); T.la = lerp(T.la, -0.7, hands); T.ra = lerp(T.ra, -0.7, hands); T.lf = lerp(T.lf, -0.5, hands); T.rf = lerp(T.rf, -0.5, hands); T.head = -0.12 * hands;
      T.hy = lerp(0.95, 0.99, seg(t, o[0], o[0] + 0.2)); plant(T, 1);
      if (inn === 'l') { T.ll += 0.85 * lift; T.llz = -1.05 * lift; T.lk = 0.06 + 1.25 * lift; } else { T.rl += 0.85 * lift; T.rlz = 1.05 * lift; T.rk = 0.06 + 1.25 * lift; }
      T.hz = s * 0.12 * lift;
      T = mix(T, se, rd); if (oo > 0.5) T.hy = lerp(T.hy, se.hy, seg(oo, 0.5, 1));
      this.manubrio(T, F, s, hands * (1 - rd), hands); this.manubrio(T, F, -s, seg(oo, 0.45, 0.8) * (1 - rd), seg(oo, 0.45, 0.8));
      if (this.ownBike()) this.lean = lerp(0.18, this.tiltF(s), seg(t, o[0], o[0] + 0.5));
      if (t >= L.helm && !this.ev.has('helm')) { this.ev.add('helm'); if (!this.v.bici) this.helmet(true); }   // in bici niente casco
    }
    if (!this.piedeGiu()) W2[s] *= 1 - seg(t, L.ride[0], L.ride[1]);
    this.feet(T, t, 1, W2); T.r = 60;
    return T;
  }
  // in sella da fermi: moto e scooter come in js/sella.js (mani vere, piede s a terra); bici e guide di prima la posa di RIDE
  piedeGiu() { return !this.v.bici && this.car.drive.nuova && !!this.MOTO; }
  sellaPosa(s) { return this.piedeGiu() ? this.MOTO.ferma(this.R, this.v.P, this.G.z, s) : ridePose(this.R); }
  tiltF(s) { return this.piedeGiu() ? -0.07 * s : 0; }
  manubrio(T, F, sd, w, d = w) { const D = this.hero.dita || (this.hero.dita = { R: 0, L: 0 }); D[sd > 0 ? 'L' : 'R'] = seg(d, 0.6, 1); const g = this.v.bici ? biciDims(this.v.P).grip : manopole(this.v.P); this.armTo(T, sd > 0 ? 'r' : 'l', this.wp(F, [sd * g[0], g[1] - 0.03, g[2]]), w); }
  // ---- giù dalla sella
  bikeOut(t, F, T) {
    const s = this.s, L = this.tl, R = this.R, ride = ridePose(R), inn = s > 0 ? 'l' : 'r';
    const foot = seg(t, L.foot[0], L.foot[1]), lift = bell(t, L.over[0], L.over[1]), ov = seg(t, L.over[0], L.over[1]);
    const P0 = this.P0 ? { ...ride, ...this.P0 } : ride, S1 = STAND(); S1.lean = 0.3; S1.head = -0.1; S1.la = S1.ra = -0.7; S1.lf = S1.rf = -0.5; const su = seg(t, L.over[1] - 0.14, L.stand[1] - 0.05);
    T = mix(P0, S1, seg(t, L.foot[0] + 0.06, L.over[0] + 0.24)); T = mix(T, STAND(), su);
    T.hy = lerp(P0.hy, 0.99, seg(t, L.foot[0] + 0.04, L.over[0] + 0.2)) - 0.04 * su; plant(T, seg(t, L.foot[1] - 0.1, L.over[0] + 0.22));
    if (inn === 'l') { T.ll += 0.85 * lift; T.llz = (T.llz || 0) - 1.05 * lift; T.lk += 1.1 * lift; } else { T.rl += 0.85 * lift; T.rlz = (T.rlz || 0) + 1.05 * lift; T.rk += 1.1 * lift; }
    T.hz = (T.hz || 0) + s * 0.1 * lift;
    this.manubrio(T, F, s, seg(t, -0.1, 0.05) * (1 - seg(t, L.over[1] - 0.06, L.stand[1] - 0.1))); this.manubrio(T, F, -s, seg(t, -0.1, 0.05) * (1 - seg(ov, 0.1, 0.55)));
    this.feet(T, t, 1, { [s]: foot, [-s]: seg(t, L.over[1] - 0.2, L.over[1] + 0.02) });
    if (this.ownBike()) this.lean = lerp(this.tiltF(s) * foot, 0.18, seg(t, L.over[1] - 0.1, L.stand[1]));
    T.r = 60;
    return T;
  }
  ownBike() { return this.t.kind === 'own'; }
  // il pilota che vede arrivare chi lo vuole buttare giù: gira la testa, alza un braccio
  riderLook(k) {
    const R = this.R || this.RIDE[this.v.P.k] || this.RIDE.scooter, B = ridePose(R), s = this.s;
    return (w) => { if (w && w.rig) w.rig.J.hips.position.z = 0; const T = Object.assign({}, B); T.hdy = s * 0.9 * k; if (k > 0.5) { const q = (k - 0.5) * 2; if (s > 0) { T.ra = lerp(T.ra, -2.2, q); T.rf = lerp(T.rf, -1.9, q); } else { T.la = lerp(T.la, -2.2, q); T.lf = lerp(T.lf, -1.9, q); } } return T; };
  }
  // ---------------------------------------------------------------- fine e interruzioni
  finish(F) {
    const h = this.hero, out = this.out; if (this.modo && this.k !== 'outBike') return this.stacco(F);
    this.on = false; this.ph = ''; h.clip = null; h.roof = h.feet = h.dita = h.porta = null; this.inp = null; this.lean = null;
    if (this.cam0 === 3) { this.ST.fcam = 3; this.ST.fpitch = 0; }
    this.release(true);
    if (out) {
      const W = this.toW(F, trk(this.X, 99), 0, trk(this.Z, 99), _a);
      h.place(W.x, W.z, F.yaw + trk(this.B, 99), F.y); h.stamina = Math.max(h.stamina, 0.5);
      if (this.k === 'outBike') this.helmet(false);
      if (this.k === 'outBus') this.audio.door('shut', 0.7 * this.vol(F.x, F.z), true);
      return;
    }
    if (this.v.two && this.piedeGiu()) this.MOTO.salito(this.s);
    this.t.anim = true; this.done(this.t);
  }
  // ---- in corsa (gt63)
  vel() { const c = this.car, f = this._v || (this._v = { x: 0, z: 0, v: 0 }), s = Math.sin(c.yaw), q = Math.cos(c.yaw); f.x = s * c.u + q * c.v; f.z = q * c.u - s * c.v; f.v = Math.hypot(f.x, f.z); return f; }
  // posa di chi si butta: spallata alla portiera (o spinta sulla sella), poi raccolto; da una barca, teso a testa avanti
  buttato(t, F, T) {
    const s = this.s, L = this.tl, D = this.D, S = this.G, fr = s > 0 ? 'r' : 'l', e = seg(t, L.up[0], L.up[1]), mare = this.mare;
    T = mix(this.P0 || (S && S.door ? this.sitPose(1) : STAND()), mare ? { ...TUFFO, lean: 0.5, hy: 0.86, ll: -0.5, rl: -0.9, lk: 0.9, rk: 1.2, la: -1.9, ra: -1.9 } : RACCOLTO, e); T.hz = (T.hz || 0) - s * 0.25 * bell(t, L.up[0] - 0.1, L.end); T.chestZ = (T.chestZ || 0) + s * 0.4 * bell(t, 0, L.end);
    if (this.k === 'lancio') {
      const w = seg(t, L.reach[0], L.reach[1]) * (1 - seg(t, L.push[1] - 0.04, L.push[1] + 0.08)), Ld = S.zf - S.zb; this.seated = 1 - seg(t, L.push[0], L.up[0] + 0.12);
      if (D) {
        if (!this.ev.has('open') && t >= L.grip) { this.ev.add('open'); this.audio.door('open', 1, D.big); }
        if (t < L.push[1]) this.setDoor(D, 0.9 * clamp((t - L.push[0]) / (L.push[1] - L.push[0]), 0, 1) ** 1.5); else this.lascia(6);
      }
      this.armTo(T, fr, this.wp(F, this.doorPt(this.presaU(), -0.09, S.hb - 0.15)), w); this.hero.roof = t < L.up[1] - 0.06 ? this.roof(this.seated) : null; this.hero.porta = this.pannello(1 - seg(t, L.up[1] - 0.1, L.up[1]));
    }
    T.r = 50; return T;
  }
  // (gt63) sbalzato di sella da un urto (js/main.js, fallOff): vola con la velocità che aveva, dalla posa che aveva, e toccando terra rotola. dan: il danno della caduta
  sbalza(vx, vz, vy, lato, dan) {
    if (this.on) this.abort(); const h = this.hero, H = this.HERO.position, veh = this.NOW().veh, sella = h.ride;
    this.t = { kind: 'own' }; this.modo = 'sbalzo'; this.k = 'balzo'; this.veh = veh; this.v = VEHICLES[veh]; this.G = null; this.out = true; this.ev = new Set(); this.D = this.done = this.rider = this.ped = null; this.s = lato; this.mare = false; this.dan = dan; this.tl = { end: 0 };
    this.T0 = h.clip ? { ...h.clip(h, 0, this.HM.ik) } : sella ? ridePose(sella) : STAND(); h.ride = null; h.clip = this.clipFn; h.roof = h.feet = h.dita = h.porta = null; this.inp = this.lean = this.camQ = null;
    h.x = H.x; h.z = H.z; h.y = H.y + 0.12; h.vx = vx; h.vz = vz; h.vy = vy; h.ground = h.swim = false; h.stun = h.airT = 0; h.speed = 0; this.T = this.T0; this.V0 = Math.hypot(vx, vz); this.cam0 = 0;   // (gt89) in prima persona ci si resta: si vedono le proprie mani sulla portiera (js/prima.js)
    this.on = true; this.ph = 'volo'; this.time = 0;
  }
  // fuori dal veicolo: con la sua velocità, si corre (passo) o si è in aria (lancio)
  stacco(F) {
    const h = this.hero, s = this.s, V = this.vel(), ox = Math.cos(F.yaw) * s, oz = -Math.sin(F.yaw) * s, D = this.D, ry = trk(this.Y, 99), ax = trk(this.X, 99), az = trk(this.Z, 99); this.lean = null; h.roof = h.feet = h.dita = h.porta = null;
    if (D) { if (this.modo === 'passo') { if (!this.doors.includes(D)) this.doors.push(D); D.p.hand = true; D.shut = false; this.free(D, -2.4); } else if (!this.doors.includes(D)) { this.doors.push(D); D.p.hand = true; D.shut = false; } if (this.modo === 'lancio') { D.vento = 0.25; } }   // la portiera: gliela tira dietro, o la richiude il vento
    const W = this.toW(F, ax, 0, az, _a); const [x, z] = this.posto(W.x, W.z);
    const c = this.car; h.x = x; h.z = z; h.y = F.y; h.vx = V.x + ox * (this.modo === 'passo' ? 0.7 : 2.8); h.vz = V.z + oz * (this.modo === 'passo' ? 0.7 : 2.8); h.stun = 0; h.stamina = Math.max(h.stamina, 0.5); h.airT = 0; h.boxes.length = 0;
    if (this.modo === 'passo') { h.clip = null; h.ground = true; h.swim = false; h.speed = Math.hypot(h.vx, h.vz); h.ph = s > 0 ? 0 : Math.PI; this.ph = 'corre'; this.time = 0; this.audio.step(1.2); if (this.k === 'outBus') this.audio.door('shut', 0.7, true); return; }
    h.y = F.y + ry; h.vy = (c.air ? c.vy : 0) + (this.mare ? 3.4 : 1.5); h.ground = h.swim = false; this.ph = 'volo'; this.time = 0; this.T0 = this.T; this.V0 = V.v; this.audio.whoosh(0.6);
  }
  // in aria: cade con la velocità che aveva, girandosi verso dove va; toccando terra comincia a rotolare (js/rotola.js)
  volo(dt) {
    const h = this.hero, HERO = this.HERO; this.time += dt; h.events.length = 0; const n = Math.max(1, Math.ceil(Math.hypot(h.vx, h.vz) * dt / 0.2)); let vy = h.vy, m = 0; const x = h.x, z = h.z;
    for (let i = 0; i < n && !h.ground && !h.swim; i++) { vy = h.vy; h.step(dt / n); m++; }
    const tt = m * dt / n || 1, rx = (h.x - x) / tt, rz = (h.z - z) / tt, qx = h.vx - rx, qz = h.vz - rz, w = Math.hypot(qx, qz), v0 = Math.hypot(h.vx, h.vz);   // contro un muro, un palo o un veicolo in aria ci si ferma lì e si cade: non si arriva a terra con la velocità di prima
    if (w > 1.5 && w > v0 * 0.2 && !h.swim) { const g = Math.min(1, v0 / (Math.hypot(rx, rz) || 1)); h.vx = rx * g - qx * 0.12; h.vz = rz * g - qz * 0.12; this.urtato(Math.min(w, v0), this.modo === 'sbalzo'); }
    h.a += ang(Math.atan2(h.vx, h.vz) - h.a) * Math.min(1, dt * 7); const u = seg(this.time, 0, this.mare ? 0.45 : 0.3);
    this.T = mix(this.T0, this.mare ? { ...TUFFO, lean: 1.5 + 0.85 * seg(this.time, 0.35, 0.85) } : this.modo === 'sbalzo' ? { ...SBALZO, lean: 0.95 + 0.7 * seg(this.time, 0.1, 0.6) } : { ...RACCOLTO, lean: 1.15, hy: 0.7 }, u); this.T.r = 30; h.clip = this.clipFn; h.speed = 0;
    this.HM.pose(h, dt); HERO.position.set(h.x, h.y, h.z); HERO.rotation.set(0, h.a, 0);
    if (!h.ground && !h.swim && this.time < 12) return true;
    this.on = false; this.ph = ''; h.clip = null; h.roof = h.feet = h.dita = h.porta = null; if (this.cam0 === 3) { this.ST.fcam = 3; this.ST.fpitch = 0; }
    if (this.v.two && h.swim) this.helmet(false); else this.casco = this.v.two && !this.v.bici;
    this.toccato(h, Math.hypot(h.vx, h.vz), -vy, this.s, this.modo === 'sbalzo' ? this.dan : -1); HERO.position.set(h.x, h.y, h.z); HERO.rotation.set(0, h.a, 0); return true;   // cominciando a rotolare si gira: il modello con lui, o per un fotogramma il corpo stava di traverso
  }
  // sceso al volo: due passi di corsa con la velocità del veicolo, frenando sulle gambe; chi gioca riprende il comando appena si muove
  corre(dt, moving) {
    const h = this.hero, HERO = this.HERO; this.time += dt; h.events.length = 0; const v = Math.hypot(h.vx, h.vz), v1 = Math.max(0, v - (2.2 + 1.1 * this.time * v) * dt);
    if (v > 0) { h.vx *= v1 / v; h.vz *= v1 / v; }
    const n = Math.max(1, Math.ceil(v1 * dt / 0.2)); for (let i = 0; i < n; i++) h.step(dt / n);
    h.speed = v1; h.ph += v1 * dt * (v1 > 2.6 ? 2.05 : 3.3); h.a += ang(Math.atan2(h.vx, h.vz) - h.a) * Math.min(1, dt * 9);
    this.HM.pose(h, dt); HERO.position.set(h.x, h.y, h.z); HERO.rotation.set(0, h.a, 0);
    if (h.down > 0 || h.swim || !h.ground || v1 < 1.1 || (moving && this.time > 0.12) || this.time > 1.6) { this.on = false; this.ph = ''; this.finito(); }
    return true;
  }
  finito() { if (this.cam0 === 3) { this.ST.fcam = 3; this.ST.fpitch = 0; } }
  // via la clip a metà (teletrasporto, morte, richiamo del veicolo, reset, il veicolo scoppia o va a fuoco, il personaggio cade)
  abort() {
    if (!this.on) return;
    const h = this.hero, F = this.frameOf(this.t), wasClip = this.ph === 'clip';
    this.on = false; const via = this.ph === 'volo' || this.ph === 'corre'; this.ph = ''; this.inp = null; h.clip = null; h.roof = h.feet = h.dita = h.porta = null; this.lean = null;
    if (via) { this.finito(); this.helmet(false); return; }   // già fuori dal veicolo: resta dov'è
    if (this.cam0 === 3) { this.ST.fcam = 3; this.ST.fpitch = 0; this.HERO.visible = false; }
    // l'autista non ancora tirato fuori resta dov'era (via il pedone); quello a metà cade
    const p = this.ped; this.ped = null;
    if (p && !p.gone && p.held) { if (this.time < this.tl.drag[0] + 0.1) { if (!(this.OCC.cabs && this.OCC.cabs.back(this.t.c, p))) this.crowd.remove(p); } else { p.held = null; p.clip = null; this.crowd.knock(p, 0, 0, 0.5, 0, 1, 'player', 'melee'); this.t.c.fled = this.t.c.drvOut = true; } }
    if (this.k === 'punch' && this.rider && !this.rider.gone && this.rider.held) this.rider.clip = this.riderLook(0);
    this.release(false);
    for (const d of this.doors) if (d.hand) this.free(d, d.ang > 0.05 ? -1.6 : 0);
    if (wasClip && F) {   // non resta dentro al veicolo: fuori dal suo lato
      const v = this.v, Wp = this.toW(F, this.s * (v.two ? 0.7 : v.W / 2 + 0.5), 0, this.v.two ? this.seat().z : (this.G.zb || 0), _a);
      h.place(Wp.x, Wp.z, h.a, F.y);
    }
    if (this.k === 'outBike' || this.k === 'bike' || this.k === 'punch') this.helmet(false);
  }
  // il veicolo del traffico fermato per la clip: se non è stato preso riparte
  release(taken) {
    const t = this.t; if (!t || t.kind !== 'traffic') return; const c = t.c; c.hold = false;
    if (!taken && !c.dead && !c.fled && !c.burn) c.stall = false;
  }
}
// il segmento (ax, az)–(bx, bz) passa dentro il rettangolo |x| < hw, |z| < hl?
function cuts(ax, az, bx, bz, hw, hl) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [p, q] of [[-dx, ax + hw], [dx, hw - ax], [-dz, az + hl], [dz, hl - az]]) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
    const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t1 - t0 > 1e-3;
}
