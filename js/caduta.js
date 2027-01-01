// Cadere dalla moto (gt96): chi guida e il mezzo diventano corpi veri. Lui va avanti con la velocità che aveva, sbatte, rotola e si ferma dove si ferma,
// poi si rialza; il mezzo cade, striscia e gira per conto suo. La fisica è in js/fisica.js, il corpo umano in js/anatomia.js, le regole in js/schianto.js:
// qui ci sono il mondo intorno (suolo, muri, arredi, veicoli), i danni e il passaggio da e verso il gioco. Le biciclette cadono come prima (js/board.js).
//   const CADE = new Caduta({ ... });      cosa serve è scritto in js/main.js, dove si crea
//   CADE.parti({ V, urto, lato, dan, scendi })   si è caduti: V [x, y, z] velocità di un attimo prima (m/s), urto m/s persi dal mezzo, dan il danno della
//                                          caduta (uno solo, quando tocca terra), scendi() mette il gioco a piedi
//   CADE.passo(dt)                         a ogni passo, a piedi, prima di muovere il mezzo; CADE.b: il mezzo lo muove lei, js/car.js sta fermo
//   CADE.r                                 il corpo che cade: finché c'è, CADE.posa(dt) al posto della camminata
//   CADE.disegna(gruppo, dt)               il mezzo mentre cade, e quando si posa la giuntura con la posa «a terra» del gioco
import { Quaternion, Vector3 } from 'three';
import { Fisica, SCHIANTO, veicolo, motoLibera, disarciona, travolto, Investe, forma, dintorni } from './schianto.js?v=gt101';
import { PERSONA } from './persona.js?v=gt101';
import { FOOT } from './foot.js?v=gt101';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot, q1 = new Quaternion(), v1 = new Vector3(), v2 = new Vector3(), CORPO = new Set(['hips', 'sp3', 'head']);
const danno = (v) => (v < 4.17 ? 0 : 0.11 * v * v);   // come rotolando (js/rotola.js)
export class Caduta {
  constructor(H) {
    Object.assign(this, H); this.F = new Fisica({ suolo: (x, z, y) => this.world.surfaceAt(x, z, y, 0.5), mu: SCHIANTO.strada }); this.r = this.b = this.M = this.mov = null; this.fissi = []; this.sag = new Map(); this.t = 0; this.morbido = 0;
    const h = this.hero, C = this, place = h.place; h.place = function (...a) { if (C.r && !C.mio) C.lascia(); return place.apply(this, a); };   // portato altrove (pronto soccorso, rimesso in strada): il corpo torna suo
  }
  get pronta() { const B = this.HM.body(); return !!(B && PERSONA.D && B.WQ); }
  // disX, disY, disZ: dov'era il mezzo all'ultimo disegno (il gruppo è rimasto lì, il mezzo è andato avanti di un passo)
  parti({ V, urto = 0, lato = 1, dan = 0, dis, scendi }) {
    this.lascia(); this.mollaMoto(false); this.mov = null; this.sag.clear(); { const c = this.car, G = this.now().group.position, H = this.HERO.position; if (hyp(G.x - dis[0], G.z - dis[2]) > 3 || hyp(H.x - dis[0], H.z - dis[2]) > 3) { G.set(c.x, c.y, c.z); H.set(c.x, c.y, c.z); dis = [c.x, c.y, c.z]; } }   // mai disegnato qui
    const c = this.car, h = this.hero, N = this.now(), v = this.VEHICLES[N.veh], P = v.P, G = N.group, F = this.F, dx = c.x - dis[0], dy = c.y - dis[1], dz = c.z - dis[2], s = Math.sin(c.yaw), k = Math.cos(c.yaw), y = c.y;
    G.updateMatrixWorld(true); const q = G.quaternion.toArray(), sx = this.HERO.position.x + dx, sy = this.HERO.position.y + dy, sz = this.HERO.position.z + dz;
    // ribaltandosi, mezzo e pilota continuano a girare attorno alla ruota che era a terra, partendo da come stanno
    const wh = c.wh || 0, stp = c.stp || 0, om = (stp > 0 ? c.stpV : 0) - (wh > 0 ? c.whV : 0), su = wh > 0.1 || stp > 0.1, br = wh > 0.1 ? -c.S.b : c.S.a, vel = (x, yy, z) => { const rx = x - c.x - s * br, ry = yy - y, rz = z - c.z - k * br, av = rx * s + rz * k; return [V[0] + om * ry * s, V[1] - om * av, V[2] + om * ry * k]; };
    const b = this.b = motoLibera(F, { x: c.x, y, z: c.z, yaw: c.yaw, v: V, piega: 0, m: Math.max(70, v.m - 75), L: P.L, W: P.W, r: P.wr }); b.q = q.slice(); v1.set(0, b.c, 0).applyQuaternion(G.quaternion); b.p = [G.position.x + dx + v1.x, G.position.y + dy + v1.y, G.position.z + dz + v1.z];
    let giu = 0; for (const o of b.S) { v2.set(...o.o).applyQuaternion(G.quaternion); const x = b.p[0] + v2.x, z = b.p[2] + v2.z, e = b.p[1] + v2.y - o.r, g = F.suolo(x, z, e + 0.3); if (g - e < 0.4) giu = Math.max(giu, g - e); } b.p[1] += giu;   // le gomme appoggiate, non dentro l'asfalto: verrebbero sparate fuori
    b.mu0 = b.mu; this.rotola = 0; if (su) { b.v = vel(...b.p); b.w = [b.w[0] * 0.5 + k * om, b.w[1], b.w[2] * 0.5 - s * om]; if (wh > 0.1) { b.mu = 0.03; this.rotola = 0.5; } }   // all'indietro: la ruota dietro rotola ancora, non frena il mezzo
    const vc = su ? vel(sx, sy + 0.75 * Math.cos(wh + stp), sz) : V.slice();
    this.mio = true; scendi(); this.mio = false; this.MOTO.off(); Object.assign(h, { x: sx, y: sy, z: sz, a: c.yaw, ride: null, clip: null, atk: null, roof: null, feet: null, dita: null, porta: null, arm: null, guard: 0, flinch: 0, strafe: 0, speed: 0, swim: false });
    this.r = disarciona(F, PERSONA.D, this.HM.body(), h, vc, [urto, 0, 0], { moto: b, q, ...(su ? { su: 0.2, giro: om } : {}) });
    this.inv = null; this.M = N; this.lato = lato; this.dan = dan; this.fatto = false; this.t = this.fermoT = this.cd = this.cdM = 0; this.ruote = hyp(V[0], V[2]) / P.wr; this.tOst = 0; this.scrivi(); this.giuPer(); this.posa(0);
  }
  // a piedi: investito da un veicolo (b: la sua scatola, muso: col davanti) o sbalzato da uno scoppio. v: m/s con cui parte; falso se il corpo nuovo non c'è
  cadi({ v, w = [0, 0, 0], b = null, muso = false }) {
    if (!this.pronta || this.r || this.ST.mode !== 'foot') return false; const h = this.hero; Object.assign(h, { clip: null, atk: null, roof: null, feet: null, dita: null, porta: null, arm: null, guard: 0, flinch: 0, strafe: 0, speed: 0 }); this.mov = null; if (!this.b) { this.sag.clear(); this.M = this.now(); }
    this.r = travolto(this.F, PERSONA.D, this.HM.body(), h, { massa: 78, moto: { v, w } }); this.dan = 0; this.fatto = true; this.t = this.fermoT = this.cd = this.cdM = 0; this.tOst = 0; this.inv = null;
    if (b) { let o = null, d = 1; for (const q of this.mezzi(0)) { const e = hyp(q.x - b.x, q.z - b.z); if (e < d) { d = e; o = q; } } if (o) { o.vx = b.vx || 0; o.vz = b.vz || 0; this.inv = new Investe(this.r, o, muso); } } this.giuPer(); this.posa(0); return true;
  }
  giuPer() { const h = this.hero; if (!this.morto()) { h.down = h.downT = 2; } h.stun = 0.3; h.ground = true; }   // per il resto del gioco è a terra: niente armi, porte, veicoli
  // ---- il mondo intorno: muri, palazzi, pali, muretti, veicoli
  intorno() {
    const h = this.hero, b = this.b, L = []; if (this.r) L.push([h.x, h.y, h.z, 7 + 0.25 * hyp(h.vx, h.vz)]); if (b) L.push([b.p[0], b.p[1] - 0.5, b.p[2], 7 + 0.25 * hyp(b.v[0], b.v[2])]); this.fissi = dintorni(this.world, this.VEHICLES, L);
  }
  mezzi(dt) {
    const p = this.r ? this.r.centro : this.b.p, vivi = new Set(), O = []; this.veicoli(p[0], p[2], 16, (k, v, o) => { vivi.add(k); let e = this.sag.get(k); if (!e) this.sag.set(k, e = veicolo(forma(v, o.giu), o)); Object.assign(e, { x: o.x, y: o.y, z: o.z, yaw: o.yaw, vx: o.vx || 0, vz: o.vz || 0, w: 0, jx: 0, jz: 0, jr: 0 }); O.push(e); }); for (const k of this.sag.keys()) if (!vivi.has(k)) this.sag.delete(k); return O;
  }
  // ---- un passo
  passo(dt) {
    if (!(dt > 0) || !this.r && !this.b) return; const F = this.F, c = this.car, h = this.hero; this.t += dt;
    if (this.b) {   // il traffico l'ha spostato: la spinta va al corpo. Se invece è stato portato altrove, o è cambiato veicolo, non è più affar suo
      const mx = c.x - this.px, mz = c.z - this.pz, s = Math.sin(c.yaw), k = Math.cos(c.yaw), b = this.b; if (this.now() !== this.M || this.M.gone || this.ST.mode === 'car' || hyp(mx, mz) > 1.5) this.mollaMoto(false);
      else { const ux = s * c.u + k * c.v - this.vx, uz = k * c.u - s * c.v - this.vz; if (mx || mz || ux || uz) { b.p[0] += mx; b.p[2] += mz; const f = Math.min(1, 12 / (hyp(ux, uz) || 1)); b.v[0] += ux * f; b.v[2] += uz * f; b.fermo = false; b.quieto = 0; } if (this.rotola > 0 && (this.rotola -= dt) <= 0) b.mu = b.mu0; }
      if (!this.r && !this.b) return;
    }
    if (this.r && (h.lancio !== this.r || this.ST.mode === 'car')) this.lascia(); if (!this.r && !this.b) return;
    if ((this.tOst -= dt) <= 0) { this.tOst = 0.12; this.intorno(); } F.ostacoli = this.fissi.concat(this.mezzi(dt)); F.passo(dt); if (this.r && this.inv) this.inv.passo(dt); this.urti();
    if (this.r) { const r = this.r, p = r.p; r.segui(dt); this.giuPer(); if (!Number.isFinite(h.x + h.y + h.z)) { this.lascia(); h.place(c.x, c.z, c.yaw, c.y); return; }
      if (p.hips.p[1] < -0.15 && this.world.surfaceAt(h.x, h.z, h.y, 0.5) < FOOT.WATER) this.acqua(); else { this.fermoT = r.velocita < 0.25 ? this.fermoT + dt : 0; if (!this.morto() && this.t > 1 && (r.fermo || this.fermoT > 0.7 || this.t > 11)) this.rialza(); } }
    if (this.b) { const b = this.b, T = this.world.TILE, q = this.world.tiles.get(Math.floor((b.p[0] - this.world.x0) / T) + '_' + Math.floor((b.p[2] - this.world.z0) / T)); this.ruote *= Math.exp(-0.7 * dt); c.wheelRot += this.ruote * dt; this.scrivi(); if (b.fermo || this.t > 14 || !q || !q.ready || b.p.some((n) => !Number.isFinite(n)) || b.p[1] < 0.1 && this.world.surfaceAt(b.p[0], b.p[2], b.p[1], 0.5) < -0.6) this.mollaMoto(true); }
  }
  // botte: il danno della caduta quando tocca terra, qualcosa in più se poi sbatte forte contro un muro o cade dall'alto
  urti() {
    const r = this.r, b = this.b; for (const u of this.F.urti) {
      const o = u.o, su = u.ny > 0.6; if (o && o.b && !o.b.dead && u.v > (u.b === b ? 3.5 : 7)) { this.world.smash(o.b, u.b.v[0] - u.nx * u.v, u.b.v[2] - u.nz * u.v, u.x, u.z); this.fissi = this.fissi.filter((q) => q !== o); this.audio.smash(u.v, 0.1); }   // cartelli, cestini, vasi: volano via
      if (u.b === b) { if (u.v > 2.5 && this.t > this.cdM) { this.cdM = this.t + 0.12; this.audio.thud(Math.min(5, 0.5 + u.v * 0.35)); if (u.v > 5) this.FX.sparks(u.x, u.y + 0.05, u.z, Math.min(12, Math.round(u.v)), b.v[0] * 0.3, b.v[2] * 0.3); } continue; }
      if (!r || u.b.gruppo !== r.gruppo) continue; if (o && o.P && !this.inv && this.t > 0.3 && u.v > 4 && hyp(o.vx || 0, o.vz || 0) > 4) this.inv = new Investe(r, o, (u.nx * Math.sin(o.yaw) + u.nz * Math.cos(o.yaw)) > 0.5);   // a terra, arriva un'auto
      if (!CORPO.has(u.b.nome)) continue;
      if (!this.fatto) { this.fatto = true; this.audio.thud(Math.min(5, 1.2 + hyp(...u.b.v) * 0.12)); this.FX.dust(u.x, u.y + 0.1, u.z, 0, 0, 4); this.cd = this.t + 0.3; if (this.dan > 0) this.hurt(this.dan, 'bike'); if (u.v > 9.8 && su) this.hurt(0.9 * (u.v - 9.8) ** 2, 'fall'); continue; }
      if (u.v > 3 && this.t > this.cd) { this.cd = this.t + 0.3; this.audio.thud(Math.min(4, 0.6 + u.v * 0.25)); if (su) { if (u.v > 9.8) this.hurt(0.9 * (u.v - 9.8) ** 2, 'fall'); } else if (u.v > 5) this.hurt(danno(u.v * 0.8) * 0.35, 'bike'); }
    }
  }
  posa(dt) { const h = this.hero, G = this.HERO; this.HM.pose(h, dt); G.position.set(h.x, h.y, h.z); G.rotation.set(0, h.a, 0); }
  // ---- finito
  lascia() { const r = this.r; if (!r) return; this.r = null; r.via(); this.hero.lancio = null; if (!this.morto()) this.hero.down = 0; }
  // dalla posa in cui è finito alla mossa di chi si rialza: la testa resta dov'è
  rialza() {
    const r = this.r, h = this.hero, B = this.HM.body(), p = r.p, H = p.hips.p, T = p.head.p, y = h.y; let [x, z] = [H[0], H[2]]; { const q = h.pushOut(x, z); if (hyp(q[0] - x, q[1] - z) < 0.7) [x, z] = q; }
    this.mio = true; h.place(x, z, Math.atan2(H[0] - T[0], H[2] - T[2]), y); this.mio = false; if (h.swim) { this.lascia(); return; }
    r.corpo(B, B.V, 0); this.lascia(); h.downT = 4; h.down = 1.04; h.stun = 0.2; this.morbido = 0.55;   // js/main.js: da 1,05 in giù è la mossa per alzarsi
  }
  dopoPosa() { if (!this.morbido) return; const B = this.HM.body(); if (B) B.fl = B.fade = this.morbido; this.morbido = 0; }
  acqua() { const h = this.hero, V = this.r.p.hips.v.slice(), dan = this.fatto ? 0 : this.dan, x = h.x, z = h.z, y = h.y; this.lascia(); this.mio = true; h.place(x, z, h.a, y); this.mio = false; h.vx = V[0]; h.vz = V[2]; this.toccato(h, hyp(V[0], V[2]), -V[1], this.lato, dan); }
  // il mezzo del gioco segue il corpo: chi lo guarda (traffico, passanti, mappa, luci) lo trova dov'è
  scrivi() {
    const b = this.b, c = this.car; q1.set(...b.q); v1.set(0, -b.c, 0).applyQuaternion(q1); const x = c.x = b.p[0] + v1.x, z = c.z = b.p[2] + v1.z; v1.set(0, 0, 1).applyQuaternion(q1); if (hyp(v1.x, v1.z) > 0.3) c.yaw = Math.atan2(v1.x, v1.z);
    const s = Math.sin(c.yaw), k = Math.cos(c.yaw), y = b.p[1]; c.u = b.v[0] * s + b.v[2] * k; c.v = b.v[0] * k - b.v[2] * s; c.r = clamp(b.w[1], -3, 3); c.y = Math.min(Math.max(this.F.suolo(x, z, y + 0.3), y - 0.9), y); c.vy = 0; c.dS = c.dC = 0; c.air = false; c.wh = c.whV = c.stp = c.stpV = c.lean = c.leanV = c.dem = c.peso = c.bodyPitch = c.pbV = c.steer = 0; c.bpD = 0; c.whLoop = false; c.kP = null; c.el = null; c.y1 = 0;
    this.px = x; this.pz = z; this.vx = b.v[0]; this.vz = b.v[2];
  }
  // il mezzo torna al gioco, coricato su un fianco. scrivi: resta dov'è finito (se no l'ha già spostato qualcun altro)
  mollaMoto(scrivi) {
    const b = this.b; if (!b) return; const F = this.F; this.b = null; F.corpi = F.corpi.filter((q) => q !== b); F.coppie = F.coppie.filter((q) => q[0] !== b && q[2] !== b); if (!scrivi) return;
    const c = this.car; q1.set(...b.q); v1.set(0, 1, 0).applyQuaternion(q1); const roll = Math.atan2(-(v1.x * Math.cos(c.yaw) - v1.z * Math.sin(c.yaw)), v1.y); if (b.p[1] < 0.1) c.y = b.p[1] - 0.3;
    this.mov = { p: this.M.group.position.clone(), q: this.M.group.quaternion.clone(), t: 0 }; this.aTerra(this.M, roll);
  }
  disegna(G, dt) {
    const b = this.b; if (b) { q1.set(...b.q); v1.set(0, -b.c, 0).applyQuaternion(q1); G.position.set(b.p[0] + v1.x, b.p[1] + v1.y, b.p[2] + v1.z); G.quaternion.copy(q1); return; }
    const m = this.mov; if (!m) return; if (this.now() !== this.M || this.ST.mode === 'car' || (m.t += dt) > 0.4 || m.p.distanceTo(G.position) > 2) { this.mov = null; return; } const k = m.t / 0.4, s = k * k * (3 - 2 * k); G.position.lerpVectors(m.p, v1.copy(G.position), s); G.quaternion.copy(q1.copy(m.q).slerp(G.quaternion, s));
  }
}
