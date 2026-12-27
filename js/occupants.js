// Chi guida i veicoli del traffico, in carne e ossa.
// Chi guida le auto e i furgoni sta in js/drivers.js (si vede dai vetri); scooter e moto hanno il pilota cotto nella geometria (js/bikes.js).
// Quando serve una persona vera — chi scende e scappa, il pilota che cade, l'autista tirato giù da chi ruba l'auto, il pilota di
// uno scooter ammaccato (che prende il suo modello e perde quello cotto) — nasce un pedone della folla (js/peds.js) vestito come si
// deve (lo stesso giubbotto e lo stesso casco del pilota cotto), che da lì in poi si colpisce, cade, si rialza e scappa come gli altri.
// Chi sta in sella o al volante è "tenuto" (p.held): la folla non lo muove, lo mette qui il mezzo su cui sta.
// riderTargets (contratto C2 con le armi): un bersaglio per ogni pilota di scooter e moto vicino, con hit() che lo butta giù.
import * as THREE from 'three';
import { VEHICLES, headRoom, aperta } from './vehicles.js?v=gt74b';
import { layoutOf } from './damage.js?v=gt74b';
import { HERO_P, seatFit } from './cabin.js?v=gt74b';
import { riderLook, biciDims } from './bikes.js?v=gt74b';
import { pedalState, pedalStep, pedalPose } from './bicycles.js?v=gt74b';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rr = (a, b) => a + Math.random() * (b - a);
const pick = (o) => { let s = 0; for (const k in o) s += o[k]; let r = Math.random() * s; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; };
const _v = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
// chi guida: un po' di tutto, niente bagnanti né lucciole
const DRIVERS = { casual: 5, elegant: 2.5, worker: 2, elderly: 1.2, student: 0.6, night: 0.8 };
// sedile di chi guida, nel sistema del veicolo (x di lato, +x lato guida; z avanti): altezza dell'anca da terra, posizione
export function seatOf(veh) {
  const v = VEHICLES[veh], L = layoutOf(veh);
  if (v.bici) return { x: 0, z: biciDims(v.P).seatZ, two: true, bici: true };
  if (v.two) { const scoot = v.P.k === 'scooter' || v.P.k === 'vintage' || v.P.k === 'maxi'; return { x: 0, z: scoot ? -0.28 : -0.25, two: true }; }
  const d = L.doors[0], zb = d ? d[0] : (L.F || v.L / 2) - v.L * 0.42, zf = d ? d[1] : zb + 1;
  const S = seatFit(v.hero ? HERO_P : v.P);   // il sedile che si vede (js/cabin.js)
  return { x: S.x, z: S.z, h: S.h, zb, zf, piedi: S.piedi, W: L.W, hb: L.hb, hr: L.hr, y0: (v.hero ? HERO_P : v.P).y0 || 0, door: !!d };
}
// due ossa lunghe A e B da (ox, oy, 0) al punto t, nel sistema del gruppo che le regge (braccia: sg -1, gambe: sg +1):
// [rotazione x, rotazione z, gomito o ginocchio] dei gruppi del burattino (js/foot.js)
export function reach(ox, oy, A, B, t, sg) {
  let x = t[0] - ox, y = t[1] - oy, z = t[2]; const L0 = Math.hypot(x, y, z) || 1e-3, d = clamp(L0, 0.12, A + B - 0.003); x *= d / L0; y *= d / L0; z *= d / L0;
  const be = sg * (Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1))), qy = -A - B * Math.cos(be), qz = -B * Math.sin(be), ph = Math.asin(clamp(-x / qy, -1, 1)), y1 = qy * Math.cos(ph);
  return [ang(Math.atan2(z, y) - Math.atan2(qz, y1)), ph, be];
}
const ang = (a) => { while (a > 1.7) a -= 2 * Math.PI; while (a < 1.7 - 2 * Math.PI) a += 2 * Math.PI; return a; };   // braccia e cosce ruotano in avanti (angoli negativi): il salto di giro sta dietro, dove non arrivano
const unrot = (v, rx, rz) => { let [x, y, z] = v; const c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c + z * s, -y * s + z * c]; const d = Math.cos(rz), e = Math.sin(rz); return [x * d + y * e, -x * e + y * d, z]; };
// caviglia (side -1 destra J.ll, +1 sinistra J.rl) nel punto p dello spazio dell'eroe, col bacino della posa T
export function legTo(T, side, p, w = 1) {
  if (w <= 0) return; const r = reach(side * 0.1, -0.02, 0.44, 0.4, unrot([p[0], p[1] - T.hy, p[2]], T.lean, T.hz || 0), 1), m = (k, v) => { T[k] = (T[k] || 0) + (v - (T[k] || 0)) * w; };
  if (side < 0) { m('ll', r[0]); m('llz', r[1]); m('lk', r[2]); } else { m('rl', r[0]); m('rlz', r[1]); m('rk', r[2]); }
}
// pugno nel punto p dello spazio dell'eroe, col busto della posa T (bacino, poi schiena curva T.cu)
export function handTo(T, side, p) {
  const h = unrot([p[0], p[1] - T.hy, p[2]], T.lean, T.hz || 0), r = reach(side * 0.255, 0.43, 0.29, 0.3, unrot([h[0], h[1] - 0.1, h[2]], T.cu || 0, 0), -1);
  if (side < 0) { T.la = r[0]; T.lz = r[1]; T.lf = r[2]; } else { T.ra = r[0]; T.rz = r[1]; T.rf = r[2]; }
}
// pose da seduto: al volante e in sella (R: riga di RIDE in main.js). hip: altezza dell'anca sopra la radice del personaggio.
// Alla guida nessuno sta dritto: bacino reclinato sullo schienale, schiena curva in avanti (cu), testa che guarda la strada, ginocchia
// alte coi piedi sul pavimento, mani sul volante (veh: le misure dell'abitacolo, le stesse di js/damage.js). Se il tetto è basso ci
// pensa il corpo (js/persona.js, duck) a reclinarsi e infossarsi di più: basta dargli w.roof (roofOver)
const SIT = new Map();
export function seatedPose(hip, dead = false, veh = -1) {
  const key = `${veh}|${hip.toFixed(3)}|${dead ? 1 : 0}`; let T = SIT.get(key);
  if (!T) {
    const S = veh >= 0 && !VEHICLES[veh].two ? seatOf(veh) : null, Ld = S ? S.zf - S.zb : 1.05;
    T = dead ? { lean: -0.12, cu: 0.62, hy: hip, head: 0.55, chestZ: 0.1, la: -0.25, ra: -0.15, lf: -0.4, rf: -0.5, az: 0.2, ll: -1.4, rl: -1.35, lk: 1.3, rk: 1.25, hz: 0.12, hdy: 0.3, r: 12 }
      : { lean: -0.34, cu: 0.3, hy: hip, head: 0.1, chestZ: 0, la: -0.95, ra: -0.95, lf: -0.85, rf: -0.85, az: 0.18, ll: -1.45, rl: -1.45, lk: 1.4, rk: 1.4, r: 12 };
    const fz = Math.min(0.62, 0.7 * Ld + 0.06, S ? S.piedi : 9); const pv = S ? Math.min(0.14, S.h - S.y0 - 0.21) : 0.14; legTo(T, -1, [-0.11, hip - pv, fz]); legTo(T, 1, [0.13, hip - pv, fz - 0.05]);   // pv: nelle auto basse i piedi stanno sul pavimento, non sotto (gt60)
    if (!dead) { const yd = S ? Math.min(S.hb - 0.04, S.hr - 0.3) - S.h : 0.4, wy = hip + Math.min(yd - 0.02, 0.42) + 0.05, wz = Math.min(0.7 * Ld - 0.32, 0.5) - 0.03; handTo(T, -1, [-0.16, wy, wz]); handTo(T, 1, [0.16, wy, wz]); }
    SIT.set(key, T);
  }
  return { ...T };
}
// il soffitto del veicolo visto dal personaggio, per w.roof: la radice sta in (x, y, z) girata di b nel sistema del veicolo; sit 0..1 quanto è
// seduto (in piedi si china in avanti, seduto si reclina e si infossa); glass: portiera chiusa
// o.gap: metri in più, per farlo scendere piano su chi si avvicina
export function roofOver(veh, x, y, z, b = 0, sit = 1, glass = true, o = {}) {
  const c = Math.cos(b), s = Math.sin(b); o.sit = sit; o.at = aperta(veh) ? () => Infinity : (px, pz) => headRoom(veh, x + px * c + pz * s, z - px * s + pz * c, glass) - y + (o.gap || 0); return o;
}
export const ridePose = (R) => ({ lean: R.lean, hy: R.seat, head: -R.lean * 0.8, chestZ: 0, la: -R.arm, ra: -R.arm, lf: -R.el, rf: -R.el, az: 0.12, ll: -R.thigh, rl: -R.thigh, lk: R.knee, rk: R.knee, r: 14 });

export class Occupants {
  // o: { crowd, traffic, world, RIDE, peds: () => la folla è attiva, bikeDown: (c, hit) => scooter o moto a terra (main.js),
  //      hero: () => il personaggio a piedi o null, cam: () => posizione della camera }
  constructor(o) {
    Object.assign(this, o);
    this.riders = new Map();   // mezzo del traffico (scooter, moto) → pedone in sella al posto del pilota cotto
    this.tgts = new WeakMap(); // mezzo → bersaglio C2
  }
  ok() { return !!this.peds(); }
  // un pedone nuovo; se la folla è piena se ne va chi è più lontano (e non tenuto, non a terra)
  spawn(x, z, type, sex) {
    const C = this.crowd; let p = C.add(x, z, type, sex);
    if (!p) {
      let best = null, bd = -1;
      for (const q of C.peds) { if (q.held || q.inCar || q.rag || q.keep) continue; const d = (q.x - x) ** 2 + (q.z - z) ** 2 + (q.dead ? 1e6 : 0); if (d > bd) { bd = d; best = q; } }
      if (!best) return null; C.remove(best); p = C.add(x, z, type, sex);
    }
    if (p) { p.mode = 'idle'; p.t = 1; p.lead = null; p.talk = false; }
    return p;
  }
  // l'autista di un'auto (vestiti a caso, come i passanti)
  driver(c, x, z, type = null, sex = null) {
    const p = this.spawn(x, z, type || pick(DRIVERS), sex || (Math.random() < 0.38 ? 'f' : 'm')); if (!p) return null;
    if (c.drv) { p.blame = 'player'; p.how = 'shot'; if (c.drv.dead) { p.dead = true; p.hp = 0; p.dT = 0; p.killer = 'player'; } else p.hp = Math.min(p.hp, c.drv.hp); }   // colpito dai vetri: colpa del giocatore (l'ambulanza)
    return p;
  }
  // il pilota di uno scooter o di una moto del traffico: giubbotto, pantaloni e casco come quello cotto nel mezzo
  rider(c, x, z) {
    const f = Math.random() < 0.2, p = this.spawn(x, z, 'casual', f ? 'f' : 'm'); if (!p) return null;
    const L = riderLook(c.k, VEHICLES[c.k].P), J = L.jacket, P = { shirt: J, sleeve: J, fore: J, pants: L.pants, thigh: L.pants, shin: L.pants, shoe: L.shoe || '#1a1a1a', helmC: L.helmet, visorC: '#101215' };
    if (L.bici) { P.fore = L.helmet ? L.skin : undefined; P.helmC = undefined; P.capC = L.helmet || undefined; }   // ciclisti: braccia scoperte e caschetto (la calotta del berretto) se sportivi
    this.crowd.outfit(p, P, L.bici ? { helm: 0, visor: 0, hair: 1, hairL: 0, cap: L.helmet ? 1 : 0, brim: 0, bag: 0, pack: 0, skirt: 0 } : { helm: 1, visor: 1, hair: 0, hairL: 0, cap: 0, brim: 0, bag: 0, pack: 0, skirt: 0 });
    p.h = 1; p.rig.group.scale.setScalar(1);   // stessa taglia del pilota cotto: in sella combacia
    return p;
  }
  // in sella a un mezzo promosso (ha il suo modello): lo crea se non c'è
  riderOf(c) {
    let p = this.riders.get(c);
    if (p && !p.gone && p.held) return p;
    if (!this.ok() || !c.own || c.fled || c.dead) return null;
    p = this.rider(c, c.x, c.z); if (!p) return null;
    p.held = { q: new THREE.Quaternion(), c }; p.hp0 = p.hp; const R = this.RIDE[VEHICLES[c.k].P.k] || this.RIDE.scooter, T = ridePose(R);
    p.clip = () => T; this.riders.set(c, p); this.place(c, p);
    if (c.bici) { const D = biciDims(VEHICLES[c.k].P), st = c.ped || (c.ped = pedalState()), J = p.rig.J; p.clip = (w, dt, ik) => pedalPose(D, st, ik, J); }   // in bici: pedala (js/bicycles.js)
    return p;
  }
  place(c, p) {   // come il traffico mette il mezzo (piega e beccheggio compresi)
    const S = seatOf(c.k); _e.set(-(c.pitch || 0), c.yaw, c.roll || 0); p.held.q.setFromEuler(_e);
    _v.set(0, 0, S.z).applyQuaternion(p.held.q); p.x = c.x + _v.x; p.y = c.y + (c.fy || 0) + _v.y; p.z = c.z + _v.z; p.a = c.yaw;
  }
  // ---- un fotogramma (dopo il traffico, prima della folla): chi è in sella segue il suo mezzo; chi viene colpito cade
  update() {
    this.settle(); const T = this.traffic, cam = this.cam(), dt = T.dt || 1 / 60;
    if (this.cabs) this.cabs.update(dt); if (!this.ok()) return;
    this.nearBici();
    for (const c of T.cars) if (c.two && c.own && !c.fled && !c.dead && !c.fly && !this.riders.has(c)) this.riderOf(c);
    for (const [c, p] of this.riders) {
      if (p.gone) { this.riders.delete(c); continue; }
      if (p.held && p.held.c === c && !c.dead && c.own && !c.fly) {
        if (p.hp < p.hp0 || p.flinch > 0 || p.rag) { this.bikeDown(c); this.riders.delete(c); continue; }   // colpito in sella (pugno, sparo): giù lui e il mezzo
        if (c.fled) { this.riders.delete(c); this.off(c, p, null); continue; }   // il mezzo è a terra per altre vie: giù anche lui
        this.place(c, p);
        if (c.bici) this.pedal(c, dt);
        if (Math.hypot(p.x - cam.x, p.z - cam.z) > 120) { this.riders.delete(c); this.crowd.remove(p); }
        continue;
      }
      this.riders.delete(c);
      if (p.held && p.held.c === c) { if (c.dead && !c.fly) this.crowd.remove(p); else this.off(c, p, null); }   // il mezzo sparisce: via anche lui (o vola giù, se il mezzo vola)
    }
  }
  // giù dalla sella: spinta (vx, vz), danno; keep: il mezzo resta in piedi (lo tiene chi lo ruba)
  off(c, p, hit, keep = false) {
    p.held = null; p.clip = null; c.fled = true; c.riderPed = p; p.rig.J.hips.position.z = 0; c.foot = 0;
    const yaw = c.yaw, rx = Math.cos(yaw), rz = -Math.sin(yaw);   // +x del mezzo nel mondo
    let side = c.fallen ? -Math.sign(c.fallen) : Math.random() < 0.5 ? 1 : -1, vx = (c.vx || Math.sin(yaw) * (c.v || 0)) * 0.8, vz = (c.vz || Math.cos(yaw) * (c.v || 0)) * 0.8, dmg = 4 + 0.25 * (vx * vx + vz * vz), push = 1.6;
    if (hit) {   // colpito: cade dalla parte opposta al colpo, il mezzo pure
      const lx = hit.nx * rx + hit.nz * rz; side = Math.sign(lx || side); dmg = hit.dmg || 0;
      push = hit.how === 'shot' ? 1.2 + 3 * (hit.push || 0.3) : hit.how === 'kick' ? 3.2 : hit.how === 'bat' ? 3 : 2.4;
      if (!keep && c.fallen) c.fallen = -side * Math.abs(c.fallen);
    }
    const o = c.W / 2 + (hit ? 0.75 : 0.3); p.x += rx * side * o; p.z += rz * side * o;   // parte già fuori dall'ingombro del mezzo, se no ci sbatte contro (colpito: gira su se stesso cadendo, ci vuole più posto)
    // di chi è la colpa (js/peds.js, hurt): i mezzi cadono solo per mano del giocatore (colpi, urti con la sua auto, scoppi)
    this.crowd.knock(p, vx + rx * side * push, vz + rz * side * push, 1.3, dmg, rr(2.5, 4.5), 'player', hit ? (hit.how === 'shot' ? 'shot' : 'melee') : 'car');
    p.foe = p.tough;   // chi ha carattere, rialzato, se la prende con chi l'ha buttato giù
    return p;
  }
  // ---- biciclette del traffico vicine alla camera (al massimo 4, entro 32 m): modello proprio e ciclista vero che pedala;
  // allontanandosi (oltre 44 m) tornano istanze col ciclista cotto, se nel frattempo non è successo niente
  nearBici() {
    const T = this.traffic, cam = this.cam(), cand = []; let n = 0;
    for (const c of T.cars) {
      if (!c.bici || c.dead || c.fly) continue;
      const d = Math.hypot(c.x - cam.x, c.z - cam.z);
      if (c.nearOwn) {
        if (d > 44 && c.own && !c.fled && !c.fallen && !c.hold && !c.dmg) { const p = this.riders.get(c); if (p) { this.riders.delete(c); this.crowd.remove(p); } T.unpromote(c); c.nearOwn = false; c.foot = 0; }
        else n++;
        continue;
      }
      if (!c.own && !c.fled && d < 32) cand.push([d, c]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, c] of cand) { if (n >= 4) break; T.promote(c, true); c.nearOwn = true; n++; }
  }
  // la pedalata di un ciclista del traffico: spinge accelerando e in crociera, smette frenando; pedivelle del modello
  pedal(c, dt) {
    const st = c.ped || (c.ped = pedalState()), D = biciDims(VEHICLES[c.k].P), acc = (c.v - (c.pv ?? c.v)) / Math.max(dt, 1e-3); c.pv = c.v;
    pedalStep(st, D, dt, c.v, Math.sin(c.pitch || 0), c.brk || c.v < 0.2 ? 0 : acc > 0.25 ? 1 : 0.6);
    c.foot = st.tilt; if (c.own && c.own.crank) c.own.crank.rotation.x = st.ph;
  }
  // main.js, bikeDown: il mezzo cade, il pilota pure (pedone vero). null se la folla non c'è
  fall(c, hit) {
    if (!this.ok()) return null;
    const p = this.riders.get(c) || (c.own ? this.riderOf(c) : null); if (!p) return null;
    this.riders.delete(c); return this.off(c, p, hit);
  }
  // un pugno di chi ruba il mezzo (js/board.js): il pilota vola giù dall'altra parte, il mezzo resta in piedi
  punchOff(c, dx, dz) {
    const p = this.riders.get(c); if (!p || !p.held) return null;
    this.riders.delete(c); const r = this.off(c, p, { nx: dx, nz: dz, dmg: rr(8, 14), how: 'punch' }, true);
    this.crowd.scream(p); return r;
  }
  // chi guidava un'auto scende dal suo lato e scappa (o, se ha carattere e il giocatore è a piedi e vicino, se la prende con lui).
  // null: la folla non c'è (main.js usa la vecchia figura che corre); false: nessuno scende (l'autista è morto)
  flee(c, open = null) {
    if (!this.ok()) return null;
    if (c.drv && c.drv.dead) return false;
    const q0 = this.cabs && this.cabs.set.get(c); if (q0 && q0.dead) { c.drv = Object.assign(c.drv || {}, { hp: 0, dead: true }); return false; }   // appena ucciso, in questo stesso fotogramma: resta lui, non ne nasce un altro
    if (this.cabs) { const p = this.cabs.leave(c, open); if (p) return p; }   // c'è già, al volante: scende lui
    const s = Math.sin(c.yaw), q = Math.cos(c.yaw), x = c.x + q * (c.W / 2 + 0.55), z = c.z - s * (c.W / 2 + 0.55);
    const p = this.driver(c, x, z); if (!p) return null;
    p.y = this.world.surfaceAt(x, z, c.y + 0.6); p.a = p.ta = Math.atan2(q, -s);
    this.scatter(c, p); if (open) open(c);
    return p;
  }
  // appena sceso: scappa, o se la prende col giocatore
  scatter(c, p) {
    const x = p.x, z = p.z, s = Math.sin(c.yaw), q = Math.cos(c.yaw); p.ta = p.a; const h = this.hero(); if (h && p.tough && Math.hypot(h.x - x, h.z - z) < 8 && Math.random() < 0.5) { p.mode = 'fight'; p.foe = true; p.t = rr(10, 20); p.atkCD = 0.8; }
    else { const f = c.fearAt; this.crowd.runAway(p, f ? f[0] : h ? h.x : c.x - s * 3, f ? f[1] : h ? h.z : c.z - q * 3); }   // via dal pericolo che l'ha fatto scendere (gt60)
  }
  // il pedone seduto al posto di guida di un'auto del traffico, per chi la ruba (js/board.js lo muove)
  seat(c) {
    if (!this.ok() || c.two) return null;
    const w = this.cabs && this.cabs.take(c); if (w) return w;
    const p = this.driver(c, c.x, c.z); if (!p) return null;
    p.held = { q: new THREE.Quaternion(), c }; p.h = 1; p.rig.group.scale.setScalar(1);
    return p;
  }
  // ---- colpi d'arma da fuoco su un'auto del traffico: (x, y, z) punto colpito sulla scatola del veicolo, dmg danno a una persona.
  // Attraverso il finestrino dal lato guida quasi sempre, il parabrezza spesso, il finestrino dall'altro lato a volte.
  // Restituisce 'hit', 'dead' o null (vetri mancati o carrozzeria)
  cabinShot(c, x, y, z, dmg) {
    if (c.two || c.dead || c.fled || (c.drv && c.drv.dead) || (this.cabs && this.cabs.set.has(c))) return null;   // l'autista c'è davvero (js/drivers.js): lo si colpisce o lo si manca
    const S = seatOf(c.k), yaw = c.yaw, dx = x - c.x, dz = z - c.z, lx = dx * Math.cos(yaw) - dz * Math.sin(yaw), lz = dx * Math.sin(yaw) + dz * Math.cos(yaw), ly = y - c.y;
    if (ly < S.hb - 0.1 || ly > S.hr + 0.1) return null;
    let k = 0;
    if (lz > c.L / 2 - 0.25) k = lx > -0.3 ? 0.7 : 0.35;                                   // da davanti, sopra il cofano: parabrezza
    else if (lz > S.zb - 0.15 && lz < S.zf + 0.35) k = lx > 0 ? 0.9 : 0.45;                // finestrini davanti
    if (!k || Math.random() > k) return null;
    const D = c.drv || (c.drv = { hp: 100, dead: false }); D.hp -= dmg;
    if (D.hp > 0) return 'hit';
    D.dead = true; c.fled = true; c.vf = 0; c.dying = true;   // senza nessuno al volante: rallenta e si ferma
    return 'dead';
  }
  // auto col morto al volante: ferma, resta lì
  settle() {
    for (const c of this.traffic.cars) if (c.dying && !c.dead && (c.free || Math.abs(c.v) < 0.6)) { c.dying = false; this.traffic.freeze(c); c.stall = true; }
  }
  // ---- contratto C2: un bersaglio per ogni pilota visibile di scooter e moto del traffico entro 35 m
  riderTargets(list, hero) {
    if (!hero) return;
    for (const c of this.traffic.cars) {
      if (!c.two || c.dead || c.fled || c.fallen || c.fly || Math.abs(c.x - hero.x) > 35 || Math.abs(c.z - hero.z) > 35) continue;
      if (this.riders.has(c)) continue;   // in sella c'è già un pedone vero della folla: si colpisce come gli altri
      if (Math.hypot(c.x - hero.x, c.z - hero.z) > 35) continue;
      let t = this.tgts.get(c);
      if (!t) { t = { kind: 'rider', c, h: 1, hp: 100, dead: false, gone: false, rag: false, mode: 'ride', inCar: false, hit: (dmg, nx, nz, how, push) => this.hitRider(c, t, dmg, nx, nz, how, push) }; this.tgts.set(c, t); }
      const S = seatOf(c.k), p = this.riders.get(c);
      t.x = c.x + Math.sin(c.yaw) * S.z; t.z = c.z + Math.cos(c.yaw) * S.z; t.y = c.y; t.a = c.yaw; t.by = c.y + 1.3; t.vx = c.free ? c.vx : Math.sin(c.yaw) * c.v; t.vz = c.free ? c.vz : Math.cos(c.yaw) * c.v;
      if (p) t.hp = p.hp;
      list.push(t);
    }
  }
  hitRider(c, t, dmg, nx, nz, how = 'shot', push = 0.3) {
    if (c.fled || c.dead) return { dead: !!(c.riderPed && c.riderPed.dead), was: true };
    const hl = Math.hypot(nx, nz) || 1;
    this.bikeDown(c, { dmg, nx: nx / hl, nz: nz / hl, how, push });
    t.gone = true; const p = c.riderPed;
    if (p) { t.hp = p.hp; t.dead = p.dead; t.rag = true; t.ped = p; }
    return { dead: !!(p && p.dead), was: false };
  }
}
