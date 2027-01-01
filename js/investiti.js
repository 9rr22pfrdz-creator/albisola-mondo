// I corpi della folla quando prendono un colpo (gt96): investiti, sbalzati da uno scoppio, buttati giù dalla moto. Per qualche secondo sono corpi veri (js/fisica.js,
// js/anatomia.js) che sbattono, si riparano il viso, si rannicchiano e rotolano; poi restano dove si sono fermati e la folla (js/peds.js) li riprende: si rialzano o no.
// Chi è investito non viene sparato avanti: passa sopra o di lato e resta dietro il veicolo (js/schianto.js, Investe).
//   crowd.corpi = new Corpi(crowd, { VEHICLES, max });   max: quanti corpi veri insieme; oltre quel numero, o lontano, resta il volo semplice di prima
//   corpi.parti(p, { v, spin, b, muso, passa })   v [x, y, z] m/s; b: il veicolo (scatola di crowd.boxes) che l'ha preso; muso: col davanti; passa: il veicolo gli passa sopra
//   corpi.passo(p, dt)   finché p.fis c'è;   p.lancio: la posa in cui è rimasto, la legge js/gente.js
import { Fisica, SCHIANTO, Investe, veicolo, forma, dintorni } from './schianto.js?v=gt102';
import { Abbandono } from './anatomia.js?v=gt102';
import { ruota } from './fisica.js?v=gt102';
const hyp = Math.hypot, TRONCO = new Set(['hips', 'sp3', 'head']), LONTANO = 60;
export class Corpi {
  constructor(crowd, o) { this.C = crowd; this.W = crowd.world; this.V = o.VEHICLES; this.max = o.max || 4; this.vivi = new Set(); this.cam = null; }
  parti(p, { v, spin = 0, b = null, muso = false, passa = false }) {
    const C = this.C, A = p.an; if (!C.fo || !A || !A.B || A.first) return false; const c = this.cam; if (c && hyp(p.x - c.x, p.z - c.z) > LONTANO) return false;
    if (p.fis) this.vivi.delete(p); else if (this.vivi.size >= this.max) return false;
    const W = this.W, B = A.corpo(), F = new Fisica({ suolo: (x, z, y) => W.surfaceAt(x, z, y, 0.5), mu: SCHIANTO.strada }), hv = hyp(v[0], v[2]), g = hv > 0.5 ? spin * 0.3 / hv : 0;
    const r = p.lancio = new Abbandono(F, B, p, { D: B.D, v, w: [v[2] * g, 0, -v[0] * g], tono: SCHIANTO.tono * (p.dead ? 0.12 : 1), pronto: v[1] > 2 ? 0.05 : 0, massa: p.sex === 'f' ? 61 : 75 });
    const f = p.fis = { F, r, t: 0, tOst: 0, fermo: 0, cd: 0, sag: new Map(), fissi: [], inv: null }; this.vivi.add(p); this.mezzi(p, f, 0);
    if (b) { const o = f.sag.get(b.k); if (o) { if (passa) o.no = r.gruppo; else f.inv = new Investe(r, o, muso); } }
    return true;
  }
  via(p) { this.vivi.delete(p); p.fis = p.lancio = null; }
  // i veicoli attorno, dov'erano all'inizio del passo. Chi è a terra non viene trascinato: gli passano sopra
  mezzi(p, f, dt) {
    const L = f.F.ostacoli = f.fissi.slice(), basso = f.t > 0.3 && p.by - p.y < 0.75; for (const b of this.C.boxes) {
      if (Math.abs(b.x - p.x) > 14 || Math.abs(b.z - p.z) > 14 || b.vt === undefined || !this.V[b.vt]) continue; let o = f.sag.get(b.k); if (!o) f.sag.set(b.k, o = veicolo(forma(this.V[b.vt]), { x: b.x, z: b.z }));
      Object.assign(o, { m: 0, x: b.x - b.vx * dt, y: b.y, z: b.z - b.vz * dt, yaw: b.yaw - b.w * dt, vx: b.vx, vz: b.vz, w: b.w, jx: 0, jz: 0, jr: 0 }); L.push(o);
      if (basso && b.sp > 2.5) { o.no = f.r.gruppo; if (p.hitCD <= 0) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = p.x - b.x, dz = p.z - b.z, lf = dx * s + dz * c, ls = dx * c - dz * s; if (Math.abs(lf) < b.L / 2 && Math.abs(ls) < b.W / 2) this.sopra(p, f, b, c * Math.sign(ls || 1), -s * Math.sign(ls || 1)); } }
    }
  }
  sopra(p, f, b, nx, nz) { p.hitCD = 0.5; const k = Math.min(1, b.sp / 15); for (const n in f.r.p) { const v = f.r.p[n].v; v[0] += nx * 1.8 + b.vx * 0.08; v[2] += nz * 1.8 + b.vz * 0.08; v[1] += 0.7 + k; } this.C.hurt(p, 6 + 0.6 * b.sp * b.sp, b.by, 'car'); this.C.events.push({ t: 'bump', x: p.x, z: p.z, v: b.sp, player: b.player, first: false }); }
  passo(p, dt) {
    const f = p.fis, { F, r } = f, C = this.C; if (!(dt > 0)) return; f.t += dt; if (p.hitCD > 0) p.hitCD -= dt;
    if ((f.tOst -= dt) <= 0) { f.tOst = 0.15; f.fissi = dintorni(this.W, this.V, [[p.x, p.y, p.z, 5 + 0.2 * hyp(p.vx, p.vz)]]); } this.mezzi(p, f, dt); F.passo(dt); if (f.inv) f.inv.passo(dt);
    if (p.dead && f.t > 1.1) r.tono = Math.max(0.1, r.tono - dt * 1.2);   // chi non ce l'ha fatta si lascia andare
    for (const u of F.urti) {
      if (!TRONCO.has(u.b.nome) || u.v < 2.5) continue; const o = u.o; if (o && o.P) continue; if (o && o.b && !o.b.dead && u.v > 7) { this.W.smash(o.b, u.b.v[0] - u.nx * u.v, u.b.v[2] - u.nz * u.v, u.x, u.z); f.fissi = f.fissi.filter((q) => q !== o); }
      if (f.t < f.cd) continue; f.cd = f.t + 0.25; C.events.push({ t: 'land', x: p.x, z: p.z, v: u.v }); if (u.ny > 0.6) { if (u.v > 8.5) C.hurt(p, 2 * (u.v - 8.5) ** 2); } else if (u.v > 5) C.hurt(p, 0.6 * u.v * u.v);
    }
    r.segui(dt); p.by = r.p.hips.p[1]; p.y = Math.min(p.by, this.W.surfaceAt(p.x, p.z, p.by + 0.3, 0.5)); if (!Number.isFinite(p.x + p.z + p.by)) { p.x = p.fx; p.z = p.fz; p.y = this.W.surfaceAt(p.x, p.z, 1e3); p.by = p.y + 0.12; p.vx = p.vz = p.vy = 0; this.via(p); C.rest(p, -Math.PI / 2); return; }
    if (p.y < -0.6 && p.by < 0) { p.sunk = true; if (!p.dead) { p.dead = true; p.dT = 0; p.killer = p.blame || ''; } }   // finito in mare
    f.fermo = r.velocita < 0.3 ? f.fermo + dt : 0; if (r.fermo || (f.t > 0.8 && f.fermo > 0.6) || f.t > 9) this.ferma(p);
  }
  // si è fermato: resta nella posa in cui è. a, rx: da che parte ha la testa e se è supino, come le vuole la folla (e chi lo soccorre)
  ferma(p) {
    const r = p.lancio, P = r.p, H = P.hips.p, T = P.sp3.p, su = ruota([0, 0, 0], P.sp3.q, [0, 0, 1])[1] >= 0, k = su ? -1 : 1; this.vivi.delete(p); p.fis = null; p.a = Math.atan2(k * (T[0] - H[0]), k * (T[2] - H[2])); p.roll = 0; p.an.first = true; this.C.rest(p, k * Math.PI / 2);
  }
}
