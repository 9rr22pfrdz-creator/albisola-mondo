// Armi dentro i negozi (gt46): chi c'è nella stanza (IN.npc, js/rooms.js Person) diventa un bersaglio extra (contratto C1 di main.js)
// e reagisce. Puntare un'arma da fuoco a chi lavora nel negozio: mani in alto, svuota la cassa e lancia le mazzette di banconote
// verso l'eroe (si raccolgono passandoci sopra, come i soldi a terra). Picchiato o colpito: si abbassa e si ripara (o, se muore,
// si accascia dietro il bancone). I clienti si spaventano: chi è in piedi si rannicchia, chi è seduto si mette le mani in testa;
// nessuno esce dalla stanza. Da quel momento il negozio è chiuso (IN.shut, e IN.why dice perché) finché non si esce e non si
// rientra dopo essersi allontanati dalla porta (js/interior.js: la porta si riarma lontano), quando c'è di nuovo tutto com'era.
// Qui niente ambulanze: chi muore in un negozio non è in strada.
import * as THREE from 'three';

// quanto c'è in cassa, per categoria del negozio (euro, da min a max)
export const LOOT = { bar: [40, 120], cibo: [60, 200], moda: [120, 350], cura: [50, 150], auto: [400, 1200], armi: [300, 900] };
const RANGE = 12, AIM_T = 0.4, GIVE_T = 1.0, THROW_T = 1.35, FLY = 0.75, PICK_R = 0.8, GRAV = 9.8;
const CASHG = new THREE.BoxGeometry(0.2, 0.05, 0.11), CASHM = new THREE.MeshLambertMaterial({ color: '#43a047', emissive: '#1b5e20' });
const rr = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Heist {
  // o: { IN, hero, cash(v) soldi raccolti, scare() (un urlo, un suono), tip() il primo colpo }
  constructor(o) { this.o = o; this.IN = o.IN; this.B = null; this.T = new Map(); this.cash = []; this.nag = true; }
  // chi lavora: il personale della stanza (staff) o, se non c'è, chi sta più vicino al posto del commesso
  get cashier() {
    const IN = this.IN, [cx, cz] = IN.spots ? IN.spots.clerk : [0, 0]; let best = null, bd = 1e9;
    for (const p of IN.npc) { const d = Math.hypot(p.x - cx, p.z - cz) + (p.staff ? 0 : 3); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  // stanza nuova (o nessuna): si ricomincia da capo
  sync() {
    const IN = this.IN; if (this.B === IN.B) return;
    for (const c of this.cash) c.m.removeFromParent(); this.cash.length = 0;
    this.B = IN.B; this.T.clear(); this.nag = true; IN.why = '';
    if (!IN.B) return;
    for (const p of IN.npc) {
      const t = { p, st: '', t: 0, give: 0, paid: false, fall: 0, side: 1, y0: 0, hp: p.hp,
        get x() { return p.x; }, get z() { return p.z; }, get y() { return this.st === 'dead' ? 0 : p.G.position.y; }, get h() { return p.G.scale.y; },
        get a() { return this.st === 'dead' ? p.yaw + Math.PI / 2 : p.yaw; }, get dead() { return this.st === 'dead'; }, get rag() { return this.st === 'dead'; },
        get mode() { return this.st === 'dead' ? 'dead' : 'shop'; }, gone: false, inCar: false, by: 0.2, kind: p.staff ? 'clerk' : 'client', staff: p.staff };
      t.hit = (dmg, nx, nz, how) => this.hit(t, dmg, nx, nz, how);
      t.menace = (hero, aimT) => this.menace(t, hero, aimT);
      this.T.set(p, t);
    }
  }
  // fornitore di bersagli extra (C1): solo dentro, solo chi è nella stanza
  targets(list) { if (this.IN.st !== 'inside') return; this.sync(); for (const t of this.T.values()) list.push(t); }

  // ---- reazioni
  hit(t, dmg, nx, nz, how) {
    if (t.st === 'dead') return { dead: true, was: true };
    t.hp -= dmg; const p = t.p;
    if (t.hp <= 0) this.die(t, nx, nz);
    else { this.duck(t); p.w.flinch = 1; }
    this.panic(); this.close();
    return { dead: t.st === 'dead', was: false };
  }
  // tenuto sotto mira con un'arma da fuoco: chi lavora alza le mani e, la prima volta, svuota la cassa; i clienti si spaventano
  menace(t, hero, aimT) {
    if (t.st === 'dead' || aimT < AIM_T || Math.hypot(t.x - hero.x, t.z - hero.z) > RANGE) return;
    this.panic();
    if (!t.staff) { this.duck(t); return; }
    if (t.st !== 'hands' && t.st !== 'cower') { this.stop(t); t.st = 'hands'; t.t = 0; t.give = 0; }
    // la cassa la svuota chi può alzarsi: chi è seduto (la manicure) lascia fare a chi sta alla cassa
    let q = t; if (t.p.w.ride) { const c = this.T.get(this.cashier); if (c && c.st !== 'dead' && !c.p.w.ride) { q = c; if (q.st !== 'hands') { this.stop(q); q.st = 'hands'; q.t = 0; } } }
    if (!this.IN.robbed && !q.paid) { q.paid = true; q.pay = true; q.t = Math.min(q.t, 0.2); this.IN.robbed = true; this.close(); }
  }
  // tutti i clienti, e chi lavora ma non è minacciato, si spaventano: col personale con le mani in alto il negozio chiude
  panic() {
    if (!this.IN.B) return;
    for (const t of this.T.values()) if (!t.st) { if (t.staff) { this.stop(t); t.st = 'hands'; t.t = 0; } else this.duck(t); }
    if (this.T.size) this.close();
  }
  duck(t) { if (t.st === 'dead' || t.st === 'cower') return; this.stop(t); t.st = 'cower'; t.t = 0; }
  stop(t) {   // niente più gesti, giri, passeggiate (js/salon.js Worker)
    const p = t.p; p.acts = []; p.act = ''; p.rest = null; p.turn = Math.min(p.turn ?? 1, 1.2);
    if (p.path) { p.path.length = 0; p.loop = null; p.sway = null; p.dest = null; p.g = 'idle'; if (p.T) for (const k in p.T) if (p.T[k].visible !== undefined) p.T[k].visible = false; }
    if (p.cup) p.cup.visible = false;
  }
  die(t, nx, nz) {
    const p = t.p; this.stop(t); t.st = 'dead'; t.fall = 0; t.y0 = p.G.position.y; p.dead = true; p.hp = 0;
    // cade di fianco, dalla parte verso cui lo spinge il colpo (destra o sinistra del suo sguardo)
    const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw); t.side = (nx * rx + nz * rz) >= 0 ? -1 : 1;
    Object.assign(p.w, { hands: 0, give: 0, cower: false, ride: null, talk: false, speed: 0, flinch: 0 });
  }
  // chiuso: il perché lo dice il menu quando ci si avvicina al bancone
  close() {
    const IN = this.IN, c = this.cashier, ct = c && this.T.get(c);
    IN.shut = true; IN.why = !ct || ct.st === 'dead' ? 'Non c\'è nessuno alla cassa' : 'Il commesso è terrorizzato';
    if (this.o.menuClose) this.o.menuClose();
  }

  // ---- a ogni fotogramma, dopo che la stanza ha mosso le persone (js/interior.js room)
  update(dt) {
    const IN = this.IN; this.sync(); if (!IN.B) return;
    for (const t of this.T.values()) {
      const p = t.p, w = p.w, J = p.HM.J; t.t += dt;
      if (t.st === 'dead') {   // si accascia: le ginocchia cedono, poi di fianco a terra
        if (t.fall >= 1) continue;
        if (p.fig) {   // corpo nuovo: cade davvero, lungo il bancone (si gira di lato, così non finisce nel muro)
          t.fall = Math.min(1, t.fall + dt / 1.5); w.die = Math.max(0.01, t.fall); const k = Math.min(1, t.fall * 2.2), e = k * k * (3 - 2 * k); p.G.rotation.set(0, p.yaw + t.side * e * Math.PI / 2, 0); p.G.position.set(p.x, t.y0 * (1 - e), p.z); p.HM.pose(w, dt); continue;
        }
        t.fall = Math.min(1, t.fall + dt / 0.65); const k = t.fall * t.fall;
        p.HM.pose(w, dt); J.lk.rotation.x = J.rk.rotation.x = 0.5 * (1 - k) + 0.25; J.la.rotation.x = -0.5; J.ra.rotation.x = 0.25; J.head.rotation.x = 0.25;
        p.G.rotation.set(0, p.yaw, 0); p.G.rotateZ(t.side * k * Math.PI / 2); p.G.position.set(p.x, t.y0 + (0.17 - t.y0) * k, p.z);
        continue;
      }
      const sit = !!w.ride;
      if (t.st === 'hands' && !sit) {
        w.hands = 1; w.cower = false;
        if (t.pay) {   // la mano scende alla cassa, poi lancia le mazzette verso chi punta l'arma
          w.give = clamp((t.t - GIVE_T) / 0.3, 0, 1) * (1 - clamp((t.t - THROW_T - 0.25) / 0.3, 0, 1));
          if (t.t > THROW_T) { t.pay = false; this.throwCash(t); }
        } else w.give = 0;
      } else if (t.st === 'cower' || (t.st === 'hands' && sit)) {
        if (sit) { J.la.rotation.x = J.ra.rotation.x = -2.55; J.lf.rotation.x = J.rf.rotation.x = -1.9; J.la.rotation.z = -0.35; J.ra.rotation.z = 0.35; J.head.rotation.x = 0.45; w.cover = true; }   // mani in testa
        else { w.cower = true; w.hands = 0; }
      }
    }
    // le mazzette: volano, poi girano a mezz'aria finché l'eroe non ci passa sopra
    const h = this.o.hero;
    for (let i = this.cash.length - 1; i >= 0; i--) {
      const c = this.cash[i]; c.t += dt; const m = c.m; m.visible = c.t >= 0; if (c.t < 0) continue;   // una dopo l'altra
      if (c.t < FLY) { m.position.set(c.x0 + c.vx * c.t, c.y0 + c.vy * c.t - GRAV * c.t * c.t / 2, c.z0 + c.vz * c.t); m.rotation.y += dt * 9; m.rotation.x += dt * 7; continue; }
      m.position.set(c.x, 0.3 + 0.06 * Math.sin(c.t * 3), c.z); m.rotation.set(0, c.t * 2.4, 0);
      if (c.t > FLY + 0.35 && Math.hypot(h.x - c.x, h.z - c.z) < PICK_R) { m.removeFromParent(); this.cash.splice(i, 1); this.o.cash(c.v); }
    }
    // al bancone di un negozio chiuso: il perché, una volta per ogni avvicinamento
    if (IN.shut && IN.spots && IN.st === 'inside') {
      const [bx, bz] = IN.spots.buy, d = Math.hypot(h.x - bx, h.z - bz);
      if (d > 1.2) this.nag = true; else if (d < 0.6 && this.nag) { this.nag = false; if (this.o.flash) this.o.flash(IN.why || 'Chiuso'); }
    }
  }
  // la cassa: 3-4 mazzette che atterrano davanti e ai lati dell'eroe (dentro la stanza, fuori dai mobili)
  throwCash(t) {
    const IN = this.IN, h = this.o.hero, L = LOOT[IN.def.c] || [50, 150], tot = Math.round(rr(L[0], L[1]) / 5) * 5, n = tot > 300 ? 4 : 3;
    const dx = t.x - h.x, dz = t.z - h.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl, px = -uz, pz = ux;
    const { w, d } = IN.size, hw = w / 2, offs = [[0.2, -0.55], [0.2, 0.55], [-0.15, -1.0], [-0.15, 1.0]];
    let left = tot;
    for (let i = 0; i < n; i++) {
      const v = i === n - 1 ? left : Math.round(tot / n / 5) * 5; left -= v;
      let x = h.x + ux * offs[i][0] + px * offs[i][1], z = h.z + uz * offs[i][0] + pz * offs[i][1];
      for (let k = 0; k < 8 && IN.solids.some((c) => x > c.box[0] - 0.15 && x < c.box[2] + 0.15 && z > c.box[1] - 0.15 && z < c.box[3] + 0.15); k++) { x += (h.x - x) * 0.3; z += (h.z - z) * 0.3; }
      x = clamp(x, -hw + 0.3, hw - 0.3); z = clamp(z, 0.3, d - 0.3);
      const m = new THREE.Mesh(CASHG, CASHM), x0 = t.x + Math.sin(t.p.yaw) * 0.3, z0 = t.z + Math.cos(t.p.yaw) * 0.3, y0 = 1.35 * t.h, T = FLY;
      m.position.set(x0, y0, z0); m.visible = false; IN.scene.add(m);
      this.cash.push({ m, v, x, z, x0, y0, z0, t: -i * 0.12, vx: (x - x0) / T, vz: (z - z0) / T, vy: (0.3 - y0 + GRAV * T * T / 2) / T });
    }
    if (this.o.robbed) this.o.robbed(tot);
  }
}
