// Chi sta dentro i veicoli chiusi, adesso che dai vetri si vede (gt56): gli autisti del traffico vicino, il protagonista mentre guida
// e chi gli siede accanto. Sono persone vere: gli autisti pedoni della folla (js/peds.js) "tenuti" al loro posto (p.held, come i piloti di
// js/occupants.js), quindi si mirano, si feriscono e muoiono come gli altri; il protagonista è il suo personaggio.
// Un autista nasce quando la sua auto arriva a 37 m (il vetro lì è ancora opaco: non lo si vede comparire) e sparisce oltre i 41.
// Colpito a morte si accascia, l'auto scarta un poco, rallenta e resta ferma con lui dentro: lo tira giù chi la prende (js/board.js) o
// l'ambulanza (js/rescue.js). p.held di chi è qui: { q, c, cab: true, still: l'auto col morto si è fermata }.
import * as THREE from 'three';
import { VEHICLES, aperta } from './vehicles.js?v=gt101';
import { HERO_P, seatFit, wheelAt, levaAt } from './cabin.js?v=gt101';
import { seatOf, seatedPose, roofOver } from './occupants.js?v=gt101';
import { placeScale } from './gente.js?v=gt101';
import { autoDi } from './auto.js?v=gt101';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ss = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const NEAR = 37, FAR = 41, VIEW = 34;   // si siede, sparisce; fin dove lo si può mirare (dove il vetro lascia ancora vedere)
const vista = (c) => (aperta(c.k) ? 1.8 : 1);   // senza tetto chi guida si vede anche da dove i vetri degli altri sono già opachi
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
export const formOf = (veh) => { const v = VEHICLES[veh]; return v.hero ? HERO_P : v.two || v.boat || v.plane ? null : v.P; };
// la radice del personaggio sta sul fondo dell'abitacolo (ry sopra terra), l'anca hip più su: come in js/board.js
export const seatRoot = (S) => { const ry = Math.max(0, S.h - 0.62); return { ry, hip: S.h - ry }; };

// ---------------------------------------------------------------- posa: due ossa verso un punto
const unrot = (y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [y * c + z * s, -y * s + z * c]; };
// ossa lunghe A e B da (ox, oy, 0) al punto (x, y, z) del gruppo che le regge (sg -1 braccia, +1 gambe): [rotazione x, rotazione z, gomito o ginocchio]
function bend(ox, oy, A, B, x, y, z, sg) {
  x -= ox; y -= oy; const L0 = Math.hypot(x, y, z) || 1e-3, d = clamp(L0, 0.12, A + B - 0.004); x *= d / L0; y *= d / L0; z *= d / L0;
  const be = sg * (Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1))), qy = -A - B * Math.cos(be), qz = -B * Math.sin(be), ph = Math.asin(clamp(-x / qy, -1, 1));
  const r = Math.atan2(z, y) - Math.atan2(qz, qy * Math.cos(ph)); return [Math.atan2(Math.sin(r), Math.cos(r)), ph, be];
}
// pugno (side -1 J.la, +1 J.ra) e caviglia nel punto (x, y, z) dello spazio del personaggio, con la schiena della posa T
function hand(T, side, x, y, z) {
  let [a, b] = unrot(y - T.hy, z, T.lean); [a, b] = unrot(a - 0.1, b, T.cu || 0); const cz = T.chestZ || 0, c = Math.cos(cz), s = Math.sin(cz), r = bend(side * 0.255, 0.43, 0.29, 0.3, x * c - b * s, a, x * s + b * c, -1);
  if (side < 0) { T.la = r[0]; T.lz = r[1]; T.lf = r[2]; } else { T.ra = r[0]; T.rz = r[1]; T.rf = r[2]; }
}
function foot(T, side, x, y, z) {
  if (z < 0.2) x *= 0.6;   // coi piedi sotto il sedile le ginocchia salgono: verso il centro, se no escono dalla portiera (gt68)
  const [a, b] = unrot(y - T.hy, z, T.lean), r = bend(side * 0.1, -0.02, 0.44, 0.4, x, a, b, 1);
  if (side < 0) { T.ll = r[0]; T.llz = r[1]; T.lk = r[2]; } else { T.rl = r[0]; T.rlz = r[1]; T.rk = r[2]; }
}
// (gt68) le caviglie: [quanto sotto l'anca, quanto avanti, quanto verso il mezzo]. La suola sta sul pavimento anche nelle auto basse, e le punte dietro al
// passaruota, che nelle auto corte arriva fin lì: ci si tira un po' indietro e, dove non basta, la pedaliera si sposta verso il mezzo, come dal vero
function pedali(P, S, giu, fz) {
  const m = P.sola ? null : autoDi(P), R = m && m.att.ruote.ant; giu = Math.min(giu, S.h - P.y0 - 0.12); if (!R) return [giu, fz, 0];
  const lim = R.z - R.arco - 0.19 - S.z, z = Math.min(fz, Math.max(lim, 0.48)); return [giu, z, clamp((z - lim) / 0.06, 0, 1) * Math.max(0, S.x + 0.19 - P.W + 0.405)];
}
// al volante del veicolo veh, partendo dalla posa da seduto di js/occupants.js: schiena sullo schienale (nelle auto basse più sdraiata, la
// testa resta sotto il tetto), piedi sui pedali, mani sulla corona del volante girato di st (positivo: a sinistra, come car.steer e l'imbardata), testa verso la strada (look: di quanto si gira)
// leva (gt89): { k quanto la destra è sul pomello (0..1), x, y, z spostamento del pomello }; palette: { su, giu } quanto le dita tirano la paletta di là e di qua
export function drivePose(veh, st = 0, look = 0, leva = null, pal = null) {
  const P = formOf(veh), S = seatFit(P), { ry, hip } = seatRoot(S), T = seatedPose(hip, false, veh), W = wheelAt(P);
  if (T.cu === undefined) { T.lean = -S.rec; T.head = S.rec * 0.85; }
  const [giu, fz, dx] = pedali(P, S, 0.15, Math.min(0.62, 0.7 * (S.zf - S.zb) + 0.06, S.piedi)); foot(T, -1, -0.1 - dx, hip - giu, fz); foot(T, 1, 0.13 - dx, hip - giu, fz - 0.05);
  const c = Math.cos(W.tilt), s = Math.sin(W.tilt), k = clamp(st, -1.1, 1.1);
  for (const side of [-1, 1]) { const a = (side < 0 ? Math.PI - 0.25 : 0.25) - k, u = W.r * Math.cos(a), v = W.r * Math.sin(a) + 0.01; let x = W.x - S.x + u, y = W.y - ry + v * c + 0.035 * s, z = W.z - S.z + v * s - 0.035 * c;
    if (pal) { const q = side < 0 ? pal.su : pal.giu; y += 0.012 * q; z += 0.02 * q; }
    if (leva && side < 0 && leva.k > 0) { const Q = levaAt(P), q = ss(leva.k), a = 0.05 * Math.sin(Math.PI * q); x = lerp(x, Q.x - S.x + leva.x, q); y = lerp(y, Q.y - ry + leva.y + 0.05, q) + a; z = lerp(z, Q.z - S.z + leva.z - 0.03, q) - a; }   // la mano passa sopra le ginocchia
    hand(T, side, x, y, z); }
  T.hdy = look; T.r = 14; return T;
}
// passeggero: mani in grembo
export function ridePassenger(veh) {
  const P = formOf(veh), S = seatFit(P), { hip } = seatRoot(S), T = seatedPose(hip, false, veh); if (T.cu === undefined) { T.lean = -S.rec; T.head = S.rec * 0.85; }
  const [giu, fz, dx] = pedali(P, S, 0.16, Math.min(0.6, 0.7 * (S.zf - S.zb) + 0.04, S.piedi)); foot(T, -1, -0.1 + dx, hip - giu, fz); foot(T, 1, 0.1 + dx, hip - giu, fz); hand(T, -1, -0.1, hip + 0.1, 0.24); hand(T, 1, 0.1, hip + 0.1, 0.24); T.r = 14; return T;
}
// morto al volante: accasciato in avanti e di lato, la testa giù, le braccia molli
export function slumpPose(veh, side = 1) {
  const P = formOf(veh), S = seatFit(P), { ry, hip } = seatRoot(S), T = seatedPose(hip, true, veh), W = wheelAt(P), room = W.z - S.z - 0.2;   // il petto finisce contro il volante
  // quanto può piegarsi senza battere sul parabrezza (la quota del vetro alla z della testa)
  const F = S.F, zt = F - P.dB, zc = F - P.dA, yc = P.hc ?? P.hb, top = (z) => (z <= zt ? P.hr : lerp(P.hr, yc, clamp((z - zt) / (zc - zt), 0, 1))) - 0.05;
  let L = clamp(Math.asin(clamp(room / 0.42, -0.2, 0.7)), 0.05, 0.6); while (L > -S.rec && S.h + 0.74 * Math.cos(L) + 0.13 > top(S.z + 0.74 * Math.sin(L) + 0.2)) L -= 0.05;
  T.lean = L; T.cu = 0; T.head = 0.7; T.hz = 0.16 * side; T.hdy = 0.35 * side; T.chestZ = 0.12 * side;
  const [giu, fz, dx] = pedali(P, S, 0.16, Math.min(0.6, 0.7 * (S.zf - S.zb) + 0.04, S.piedi)); foot(T, -1, -0.12 - dx, hip - giu, fz); foot(T, 1, 0.14 - dx, hip - giu, fz - 0.06);
  hand(T, -1, -0.24, hip + 0.02, 0.2); hand(T, 1, 0.24, hip + 0.02, 0.24); T.r = 6; return T;
}
const NOPE = {}, UNI = { shirt: '#22345c', sleeve: '#22345c', fore: '#22345c', pants: '#6b7078', thigh: '#6b7078', shin: '#6b7078', capC: '#1b2540', brimC: '#111624' }, FIRE = { shirt: '#5a4a2a', sleeve: '#5a4a2a', fore: '#5a4a2a', pants: '#2b2c30', thigh: '#2b2c30', shin: '#2b2c30' }, BUS = { shirt: '#a9c4de', sleeve: '#a9c4de', fore: '#a9c4de', pants: '#25304a', thigh: '#25304a', shin: '#25304a' };
// chi guida cosa: divise sui mezzi di servizio, chi lavora sui furgoni
const CREW = { volante: ['worker', UNI], pattuglia: ['worker', UNI], autopompa: ['worker', FIRE], ambulanza: ['medic', null], corriera: ['worker', BUS], mulo: ['worker', null], mulo_l: ['worker', null], facchino: ['worker', null], virgola_f: ['worker', null], bottega: ['worker', null], autocarro: ['worker', null], carroattrezzi: ['worker', null], formica: ['worker', null], bombo: ['worker', null], mulattiera_l: ['worker', null] };

// (gt72) attorno a un'auto rovesciata, il primo posto (di fianco, avanti) dove si sta in piedi: suolo alla stessa quota e niente muri o pali
function fuori(W, c, L, s, q) {
  for (const [l, f] of L) { const x = c.x + q * l + s * f, z = c.z - s * l + q * f; if (Math.abs(W.surfaceAt(x, z, c.y + 0.8) - c.y) > 1) continue; if (!W.nearColliders(x, z, 0.4).some((k) => !k.veh && !(k.b && k.b.dead) && (k.c ? Math.hypot(k.c[0] - x, k.c[1] - z) < k.c[2] + 0.3 : k.r ? k.bb && x > k.bb[0] - 0.2 && x < k.bb[2] + 0.2 && z > k.bb[1] - 0.2 && z < k.bb[3] + 0.2 : false))) return [x, z]; }
  return [c.x + q * L[0][0], c.z - s * L[0][0]];
}
export class Drivers {
  // o: { crowd, traffic, world, OCC, cam: () => posizione della camera, empty: (c) => nell'auto non c'è nessuno (soccorritori scesi) }
  constructor(o) { Object.assign(this, o); this.set = new Map(); this.out = []; this.mate = null; }
  // dove sta il veicolo adesso, piega e beccheggio compresi: il suo modello, o la sua istanza
  mat(c) { if (c.own) { const g = c.own.group; g.updateMatrix(); return _m.copy(g.matrix); } this.traffic.shapes[c.k].meshes[0].m.getMatrixAt(c.slot, _m); return _m; }
  closed(c) { return !c.two && !c.bici && !!formOf(c.k); }
  // c'è qualcuno al volante di quest'auto?
  manned(c) { return this.closed(c) && !c.dead && !c.wreck && !c.fly && !c.preso && !(c.fled && !(c.drv && c.drv.dead)) && !c.drvOut && !(this.empty && this.empty(c)); }
  // un fotogramma, dopo il traffico
  update(dt) {
    const T = this.traffic, set = this.set, C = this.crowd, cam = this.cam(), t = this.t = (this.t || 0) + 1; for (const c of T.cars) c.cabT = t;
    for (const [c, p] of set) {
      if (p.gone || !p.held || !p.held.cab || p.held.c !== c) { set.delete(c); continue; }
      const d = Math.hypot(c.x - cam.x, c.z - cam.z);
      if (!this.OCC.ok() || c.cabT !== t || !this.manned(c) || (d > FAR * vista(c) && !p.keep && !(p.dead && !p.told))) { set.delete(c); if (p.keep) this.free(c, p, true); else C.remove(p); }   // sparisce col suo veicolo (scoppiato, preso, lontano)
    }
    this.leaving(dt);
    if (!this.OCC.ok()) return;
    const L = this._l || (this._l = []); L.length = 0;
    for (const c of T.cars) { const N = NEAR * vista(c); if (Math.abs(c.x - cam.x) > N || Math.abs(c.z - cam.z) > N || set.has(c) || !this.manned(c)) continue; const d = Math.hypot(c.x - cam.x, c.z - cam.z); if (d < N) L.push([d / vista(c), c]); }
    if (L.length) {
      L.sort((a, b) => a[0] - b[0]); let n = 0;
      for (const [d, c] of L) {
        if (n >= 2) break;
        if (set.size >= C.SEATS) {   // posti finiti: lascia il posto il più lontano, se è molto più lontano
          let far = null, fd = d + 6; for (const [q, p] of set) { const e = Math.hypot(q.x - cam.x, q.z - cam.z) / vista(q); if (e > fd && !p.dead && !p.keep) { fd = e; far = q; } }
          if (!far) break; C.remove(set.get(far)); set.delete(far);
        }
        if (!this.sit(c)) break; n++;
      }
    }
    for (const [c, p] of set) this.drive(c, p, dt);
  }
  sit(c) {
    const V = VEHICLES[c.k], W = CREW[V.k], w = c.guy || (c.guy = { type: W ? W[0] : null, sex: Math.random() < (W ? 0.2 : 0.38) ? 'f' : 'm', side: Math.random() < 0.5 ? 1 : -1, st: 0, look: 0, lt: Math.random() * 4 });
    const p = this.OCC.driver(c, c.x, c.z, w.type, w.sex); if (!p) return null; w.type = p.type;
    if (W && W[1]) this.crowd.outfit(p, W[1], W[1] === UNI ? { cap: 1, brim: 1 } : NOPE);
    p.h = 1; p.rig.group.scale.setScalar(1); p.tough = p.tough && !W; p.told = !!(p.dead && c.drv && c.drv.told);   // morto già annunciato: niente rumore due volte (ucciso da lontano, prima che ci fosse lui: si annuncia adesso)
    p.held = { q: new THREE.Quaternion(), c, cab: true, still: false }; p.hp0 = p.hp; p.lean = -seatFit(formOf(c.k)).rec; p.hurtT = 0;
    if (p.dead) { const T = slumpPose(c.k, w.side); p.clip = () => T; p.lean = T.lean; } else p.clip = () => p.pose;
    this.set.set(c, p); this.drive(c, p, 0); return p;
  }
  drive(c, p, dt) {
    const w = c.guy, D = c.drv;
    if (p.hp < p.hp0) { const dead = p.dead; p.hp0 = p.hp; c.drv = { hp: p.hp, dead }; p.hurtT = 0.7; if (dead) this.killed(c, p); else this.wounded(c, p); if (this.set.get(c) !== p) return; }
    else if (D && D.dead && !p.dead) { p.dead = true; p.hp = 0; }
    if (!p.dead) {
      // il volante segue la strada, la testa la guarda (e ogni tanto gli specchietti)
      const yr = dt > 0 ? clamp(Math.atan2(Math.sin(c.yaw - (w.yaw ?? c.yaw)), Math.cos(c.yaw - (w.yaw ?? c.yaw))) / dt, -2, 2) : 0; w.yaw = c.yaw;
      w.st += (clamp(yr * 7 / Math.max(3, c.v || 0), -0.9, 0.9) - w.st) * Math.min(1, dt * 5); if ((w.lt -= dt) < 0) { w.lt = 1.2 + Math.random() * 4; w.lk = Math.random() < 0.45 ? (Math.random() - 0.5) * 1.3 : 0; }
      w.look += ((w.lk || 0) + w.st * 0.4 - w.look) * Math.min(1, dt * 4);
      const T = p.pose = drivePose(c.k, w.st, w.look);
      if (p.hurtT > 0) { p.hurtT -= dt; const k = ss(p.hurtT / 0.5); T.lean += 0.22 * k; T.head += 0.35 * k; T.hz = 0.14 * k * w.side; hand(T, 1, 0.08, T.hy + 0.36, 0.14); T.r = 20; }   // si piega e si porta una mano al petto
      p.lean += (T.lean - p.lean) * Math.min(1, dt * 14);
    } else {
      const T = p.slump || (p.slump = slumpPose(c.k, w.side)); p.clip = () => T; p.lean += (T.lean - p.lean) * Math.min(1, dt * 6);
      if (!c.dying && !p.held.still && (c.free ? Math.hypot(c.vx, c.vz) : Math.abs(c.v)) < 0.5) p.held.still = true;   // fermo: adesso il soccorso sa dov'è (la folla manda l'evento)
      if (p.keep && p.held.still && this.medics(c, p)) return;   // tirato fuori: non sta più qui
    }
    this.place(c, p);
  }
  // al suo posto nel veicolo, e le sfere (testa, petto, bacino) che i colpi trovano
  place(c, p, x = null) {
    const S = seatFit(formOf(c.k)), { ry, hip } = seatRoot(S); this.mat(c).decompose(_p, _q, _s); p.held.q.copy(_q);
    const R = (lx, ly, lz) => { _s.set(lx, ly, lz).applyQuaternion(_q); return [_p.x + _s.x, _p.y + _s.y, _p.z + _s.z]; };
    const o = R(S.x, ry, S.z); p.x = o[0]; p.y = o[1]; p.z = o[2]; p.a = c.yaw; p.by = o[1] + hip;
    const s = Math.sin(p.lean), k = Math.cos(p.lean), at = (d) => R(S.x, S.h + d * k, S.z + d * s), V = p.vol || (p.vol = [0, 0, 0]);
    V[0] = at(0.76); V[0][3] = 0.15; V[1] = at(0.4); V[1][3] = 0.21; V[2] = at(0.12); V[2][3] = 0.2; p.at = at(p.dead ? 0.5 : 0.68); p.view = VIEW;   // si mira al collo: sopra la portiera, comunque sia messo
  }
  // morto al volante: nessuno guida più. L'auto scarta un poco, rallenta (js/traffic.js) e si ferma; il clacson sotto il petto
  killed(c, p) {
    c.fled = true; c.dying = true; c.vf = 0; c.veer = (Math.random() < 0.5 ? -1 : 1) * (0.5 + 0.7 * Math.random()); p.lead = null; if (c.stall) c.stall = false;
    this.traffic.honk(c, true);
  }
  // ferito: se è quasi fermo può mollare l'auto e scappare, se no schiaccia
  wounded(c, p) {
    this.crowd.scream(p); if (c.fled || c.call || c.dest) return;
    const h = this.OCC.hero(), x = h ? h.x : c.x - c.hx * 5, z = h ? h.z : c.z - c.hz * 5;
    if (Math.abs(c.v || 0) < 5 && Math.random() < 0.15) { this.traffic.freeze(c); c.stall = true; c.fled = true; c.fearAt = [x, z]; this.bail(c); }
    else this.traffic.spavento(c, x, z, true);   // (gt60) la maggior parte scappa con l'auto
  }
  // ---- chi scende di corsa dal suo lato (fiamme, spari, l'auto presa): in mezzo secondo è fuori, poi è un pedone come gli altri
  leave(c, open) {
    if (c.rib) { const p = this.set.get(c); if (!p || p.dead || !p.held) return null; this.set.delete(c); this.free(c, p); const w = c.W / 2 + 0.6, s = Math.sin(c.yaw), q = Math.cos(c.yaw), [x, z] = fuori(this.world, c, [[w, 0], [-w, 0], [0, -c.L / 2 - 0.7], [0, c.L / 2 + 0.7]], s, q); p.x = x; p.z = z; p.y = this.world.surfaceAt(x, z, c.y + 0.6); this.crowd.knock(p, 0, 0, 0, 0, 0); p.a = Math.atan2(x - c.x, z - c.z) + Math.PI / 2; p.rx = 1.35; p.by = p.y + 0.2; return p; }   // (gt72) da un'auto rovesciata si striscia fuori dal lato libero, a terra; ci si rialza e si scappa (js/peds.js, ragStep)
    const p = this.set.get(c); if (!p || p.dead || !p.held) return null;
    this.set.delete(c); p.vol = null; p.at = null; const V = VEHICLES[c.k], S = seatFit(formOf(c.k)), { ry } = seatRoot(S);
    if (open) open(c);
    this.out.push({ c, p, t: 0, T0: p.pose, ry, S, W: V.W / 2 + 0.55, y: this.world.surfaceAt(c.x + Math.cos(c.yaw) * (V.W / 2 + 0.55), c.z - Math.sin(c.yaw) * (V.W / 2 + 0.55), c.y + 0.6) });
    p.held = { q: p.held.q, c, cab: true, still: false }; return p;
  }
  leaving(dt) {
    for (let i = this.out.length - 1; i >= 0; i--) {
      const e = this.out[i], { c, p, S } = e; e.t += dt; const u = ss((e.t - 0.12) / 0.5), y = lerp(c.y + e.ry, e.y, ss((e.t - 0.25) / 0.35));
      if (p.gone) { this.out.splice(i, 1); continue; }
      if (p.dead) { this.out.splice(i, 1); const s = Math.sin(c.yaw), q = Math.cos(c.yaw), x = p.x, z = p.z; this.free(c, p); p.x = x; p.z = z; this.crowd.knock(p, q * 1.2, -s * 1.2, 0.3, 0, 1.2); continue; }   // colpito mentre scendeva: cade lì
      const lx = lerp(S.x, e.W, u), sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); p.x = c.x + cs * lx + sn * S.z; p.z = c.z - sn * lx + cs * S.z; p.y = y; p.a = c.yaw + Math.PI / 2 * ss(e.t / 0.4); _e.set(0, p.a, 0); p.held.q.setFromEuler(_e);
      const st = { lean: 0.55, hy: 0.86, head: -0.2, la: -0.7, ra: -0.5, lf: -0.9, rf: -0.9, az: 0.3, ll: -0.9, rl: -0.2, lk: 0.9, rk: 0.7, llz: 0, rlz: 0, chestZ: 0, hdy: 0, hz: 0, lz: -0.3, rz: 0.3 }, T = {}; for (const k in st) T[k] = lerp((e.T0 && e.T0[k]) ?? st[k], st[k], u); T.r = 20; p.clip = () => T;
      if (e.t > 0.62) { this.out.splice(i, 1); this.free(c, p); this.OCC.scatter(c, p); }
    }
  }
  bail(c) { return this.OCC.flee(c, this.OCC.ajar); }
  // l'auto salta in aria con lui dentro: non è più al riparo, l'onda d'urto lo prende e lo sbalza fuori (js/main.js, explodeVehicle)
  eject(c) { const p = this.set.get(c); if (!p || !p.held) return; this.set.delete(c); this.free(c, p); c.fled = c.drvOut = true; c.dying = false; }
  // non è più al suo posto: pedone qualunque, in piedi accanto alla portiera (o a terra, se down)
  free(c, p, down = false) {
    p.held = null; p.clip = null; p.vol = null; p.at = null; p.slump = null; p.steerT = 0; p.cx = 1e9;
    if (down) { const w = VEHICLES[c.k].W / 2 + 0.75, s = Math.sin(c.yaw), q = Math.cos(c.yaw), z = seatFit(formOf(c.k)).z; p.x = c.x + q * w + s * z; p.z = c.z - s * w + q * z; p.y = this.world.surfaceAt(p.x, p.z, c.y + 0.6); p.a = Math.atan2(q, -s); this.crowd.knock(p, q * 0.8, -s * 0.8, 0.2, 0, -1.2); }   // disteso con la testa verso la strada: i soccorritori gli stanno attorno
  }
  // il soccorritore alla portiera (p.pull, js/rescue.js: tend) la apre e lo stende a terra lì accanto: da lì in poi fanno come sempre
  medics(c, p) {
    const w = VEHICLES[c.k].W / 2 + 0.62, s = Math.sin(c.yaw), q = Math.cos(c.yaw), z = seatFit(formOf(c.k)).z - 0.5; p.cabCar = c; p.door = [c.x + q * w + s * z, c.z - s * w + q * z];
    if (!p.pull) return false;
    p.pull = false; this.set.delete(c); c.drvOut = true; if (this.OCC.ajar) this.OCC.ajar(c); this.free(c, p, true); return true;
  }
  // chi ruba l'auto (js/board.js) prende l'autista che c'è già; null se non c'è
  // (c.preso: finché l'auto è sua nessun altro autista nasce a quel posto)
  take(c) { c.preso = true; const p = this.set.get(c); if (!p || p.gone) return null; this.set.delete(c); p.vol = null; p.at = null; p.slump = null; p.held = { q: p.held.q, c }; return p; }
  // furto lasciato a metà prima di tirarlo giù: torna al suo posto
  back(c, p) { c.preso = false; if (!this.manned(c) || !c.guy) return false; p.held = { q: p.held.q, c, cab: true, still: false }; p.hp0 = p.hp; p.lean = 0; if (!p.dead) p.clip = () => p.pose; this.set.set(c, p); this.drive(c, p, 0); return true; }
  // ---- chi siede accanto al protagonista (js/peds.js, inCar)
  passenger(p, M) {
    const q = this.mate; if (q && q !== p) { if (q.inCar) { q.held = null; q.clip = null; } this.mate = null; }
    if (!p || p.gone || !p.inCar) return; const P = formOf(M.veh); if (!P) return;
    const S = seatFit(P), { ry } = seatRoot(S); if (this.mate !== p) { this.mate = p; p.held = { q: new THREE.Quaternion(), cab: true }; p.h = 1; p.rig.group.scale.setScalar(1); const T = ridePassenger(M.veh); p.clip = () => T; }
    M.group.updateMatrix(); M.group.matrix.decompose(_p, p.held.q, _s); _s.set(-S.x, ry, S.z).applyQuaternion(p.held.q); p.x = _p.x + _s.x; p.y = _p.y + _s.y; p.z = _p.z + _s.z; p.a = M.group.rotation.y;
    const F = this.crowd.fo; if (F) { const e = p.held.q; F.root(p.i, p.x - F.position.x, p.y, p.z - F.position.z, e.x, e.y, e.z, e.w, placeScale(p.sex, p.h)); F.touch(); }   // la folla è già stata disegnata col posto di prima: si corregge la radice
  }
  clear() { this.set.clear(); this.out.length = 0; }
}
// ---------------------------------------------------------------- il protagonista al volante di un veicolo chiuso: si vede dai vetri
// H: { hero, HM, HERO }; M il suo veicolo; st quanto è girato il volante; show falso nella camera interna
const GRIP = { seat: 0.6, lean: 0, arm: 1, el: 0.4, thigh: 1.4, knee: 1.4 };   // pugni chiusi sul volante (js/persona.js); la posa la dà la clip
const _da = [0, 0], _db = [0, 0];
export class HeroSeat {
  constructor(o) { Object.assign(this, o); this.on = false; this.st = 0; this.T = null; this.clip = () => this.T; this.leva = { k: 0, x: 0, y: 0, z: 0 }; this.pal = { su: 0, giu: 0 }; this.c = null; this.m = 1; }
  // (gt89) una cambiata. come: 'leva' la destra scende al pomello, sposta la leva e torna sul volante; 'palette' le mani restano lì e tirano la paletta (destra su,
  // sinistra giù); altro: cambia da sola e le mani non si muovono. Un'altra cambiata mentre la mano è già sul pomello non la fa ripartire dal volante
  cambio(m, su, come) { if (come === 'leva') { this.c = { t: this.c ? Math.min(this.c.t, 0.17) : 0, da: this.c ? this.c.a : this.m, a: m }; this.m = m; } else if (come === 'palette') { this.pal[su ? 'su' : 'giu'] = 1; } }
  // dove sta il pomello con la marcia m: prima in alto a sinistra, seconda sotto, terza… retromarcia in fondo a destra
  posto(m, o) { const c = m < 0 ? 3 : m < 1 ? 1 : (m - 1) >> 1; o[0] = 0.032 - 0.032 * c; o[1] = m === 0 ? 0 : m < 0 || !(m & 1) ? -0.045 : 0.045; return o; }
  passoCambio(dt) {
    const L = this.leva, c = this.c; this.pal.su = Math.max(0, this.pal.su - dt * 5); this.pal.giu = Math.max(0, this.pal.giu - dt * 5); if (!c) { L.k = 0; return; }
    c.t += dt; const q = ss((c.t - 0.17) / 0.17), a = this.posto(c.da, _da), b = this.posto(c.a, _db); L.x = lerp(a[0], b[0], q); L.z = lerp(a[1], b[1], q); L.k = c.t < 0.17 ? c.t / 0.17 : c.t < 0.38 ? 1 : 1 - (c.t - 0.38) / 0.24; if (c.t > 0.62) this.c = null;
  }
  off() { if (!this.on) return; this.on = false; if (this.hero.ride === GRIP) this.hero.ride = null; if (this.hero.roof === this.RF) this.hero.roof = null; if (this.hero.clip === this.clip) this.hero.clip = null; }
  ride(dt, M, st, show) {
    const S = seatFit(formOf(M.veh)), { ry } = seatRoot(S), H = this.HERO, G = M.group;
    this.st += (st - this.st) * Math.min(1, dt * 9); this.passoCambio(dt); this.T = drivePose(M.veh, this.st, this.st * 0.35, this.leva, this.pal);
    if (!this.on) { this.on = true; this.st = 0; this.T = drivePose(M.veh); if (this.HM.snap) this.HM.snap(); } this.hero.clip = this.clip; this.hero.ride = GRIP; this.hero.speed = 0; H.visible = show;
    this.hero.roof = this.RF = roofOver(M.veh, S.x, ry, S.z, 0, 1, true, this.RF || {});   // capelli e cappello sempre sotto il tetto
    if (show) this.HM.pose(this.hero, dt);
    G.updateMatrixWorld(true); H.position.copy(_p.set(S.x, ry, S.z).applyMatrix4(G.matrixWorld)); H.quaternion.copy(G.quaternion);
  }
}
