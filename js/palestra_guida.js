// Palestra, la guida libera (palestra.html, scheda Guida): un piazzale con coni, scatoloni, bidoni, auto ferme, marciapiede, muro, muretto e rampa.
// Moto e scooter usano js/duerote.js, le auto la guida del gioco con gli urti di js/impatto.js. Chi cade dalla moto diventa un corpo (js/schianto.js).
import * as T from 'three';
import { corpo, scatola } from './fisica.js';
import { SCHIANTO, motoLibera, disarciona, travolto } from './schianto.js';
import { SELLA, X0 } from './palestra_urti.js';
import { PERSONA } from 'palestra:persona';
import { HeroMoto } from 'palestra:sella';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), qd = new T.Quaternion(), vd = new T.Vector3();
export const MEZZI = { 'Moto naked': ['falco', 0xc22f1e], 'Moto sportiva': ['saetta', 0x2456a6], 'Scooter 50': ['zanzara', 0xe8b62a], 'Berlina': ['ponente', 0x2f6fae], 'Fuoristrada': ['camoscio', 0x5b6b3a] };
const SEL = { scooter: { seat: 0.86, lean: 0.08, arm: 0.95, el: 0.35, thigh: 1.45, knee: 1.35 }, naked: SELLA.naked, sport: SELLA.sportm };   // le pose in sella di js/main.js (RIDE)
export const CADUTA = 4.5;   // m/s persi in un urto oltre cui si cade dalla moto: com'è nel gioco. Sfiorare non fa cadere
// oggetti con un peso: colore, chili, misure, sfere con cui toccano
const GIRO = (n, r, y, q) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * r, y, Math.sin(i / n * 6.283) * r, q]);
const OGG = {
  cono: { m: 2.5, d: [0.36, 0.7, 0.36], S: [...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.14, -0.21, b * 0.14, 0.04]), [0, 0.4, 0, 0.05], [0, 0.1, 0, 0.1]], g: () => { const a = new T.ConeGeometry(0.13, 0.68, 14); a.translate(0, 0.09, 0); return a; }, c: 0xe2582c },
  scatolone: { m: 9, d: [0.6, 0.6, 0.6], S: [...[1, -1].flatMap((a) => [1, -1].flatMap((b) => [1, -1].map((c) => [a * 0.25, b * 0.25, c * 0.25, 0.05]))), [0, 0, 0, 0.29]], g: () => new T.BoxGeometry(0.6, 0.6, 0.6), c: 0xb98a55 },
  bidone: { m: 22, d: [0.56, 0.9, 0.56], S: [...GIRO(6, 0.22, 0.39, 0.06), ...GIRO(6, 0.22, -0.39, 0.06), [0, 0.12, 0, 0.27], [0, -0.12, 0, 0.27]], g: () => new T.CylinderGeometry(0.28, 0.28, 0.9, 18), c: 0x2e7d5b },
};
export class Campo {
  // U: Urti; pedone: un secondo personaggio da mettere in strada (facoltativo)
  constructor(U, nome, pedone) {
    this.U = U; U.via(); U.on = true; U.V = this; U.nome = ''; U.t = 0; U.mis = { volo: 0, alto: 0, testa: 0, dietro: 0, forte: 0 }; U.F.muS = SCHIANTO.strada; this.nome = nome; this.pie = this.maxPie = 0; this.inp = { thr: 0, brk: 0, steer: 0, hand: 0, wh: 0, analog: false };
    this.g = new T.Group(); U.S.add(this.g); this.campo(); const [k, col] = MEZZI[nome]; this.a = U.macchina(k, 0, -86, 0, 0, col); this.prendi();
    for (const [q, z, c] of [['pulce', 6, 0xb8bcc0], ['ponente', 13, 0x8a2f2a], ['mulo', 21, 0xe9e9e6]]) { const a = U.macchina(q, 4.6, z, 0, 0, c); a.gas = 0; }
    this.ped = null; if (pedone) { this.ped = pedone; pedone.w.place(X0 - 1.5, 44, Math.PI / 2); pedone.h.snap(); pedone.h.group.visible = true; }
  }
  campo() {
    const U = this.U, C = X0; const piano = (x0, z0, x1, z1, h, c) => { U.mar.push([C + x0, z0, C + x1, z1, h]); U.solido(x1 - x0, h, z1 - z0, C + (x0 + x1) / 2, h / 2, (z0 + z1) / 2, c); };
    piano(-10, -70, -6.2, 70, 0.13, 0xa9a59b); U.muro(-10.5, 0, 1, 140, 3); U.muro(0, 84, 14, 0.4, 0.75); U.muro(20, 40, 0.5, 40, 1.1); U.rampa(12, -30, 3.4, 8, 1.3);
    for (const [x, z, w, d] of [[17, 104, 80, 1], [17, -104, 80, 1], [57, 0, 1, 208], [-23, 88, 1, 32], [-23, -88, 1, 32]]) U.muro(x, z, w, d, 1.6);
    for (let i = 0; i < 7; i++) this.metti('cono', i % 2 ? 1.1 : -1.1, -58 + i * 9); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) this.metti('cono', 30 + Math.cos(i * 0.7) * (14 + s * 3), -60 + Math.sin(i * 0.7) * (14 + s * 3));
    for (let i = 0; i < 3; i++) for (let y = 0; y < 3 - i; y++) this.metti('scatolone', -1.3 + y * 0.64 + i * 0.32, 60, i * 0.6); for (let i = 0; i < 4; i++) this.metti('bidone', -5.6, -20 + i * 14); this.metti('bidone', 2.4, 34);
  }
  metti(n, x, z, y = 0) {
    const O = OGG[n], b = corpo({ nome: n, m: O.m, I: scatola(O.m, ...O.d), p: [X0 + x, y + O.d[1] / 2, z], S: O.S, mu: 0.5, e: 0.3 }); if (n === 'cono') b.p[1] = 0.25; b.gruppo = 'o' + this.U.ogg.length; b.massaTot = 60; b.fermo = true;
    const m = new T.Mesh(O.geo || (O.geo = O.g()), O.mat || (O.mat = new T.MeshLambertMaterial({ color: O.c }))); m.castShadow = true; m.position.set(...b.p); this.g.add(m); if (n === 'cono') { const q = new T.Mesh(O.piede || (O.piede = new T.BoxGeometry(0.36, 0.04, 0.36)), O.mat); q.position.y = -0.23; q.castShadow = true; m.add(q); } this.U.F.corpi.push(b); this.U.ogg.push({ b, m });
  }
  via() { this.U.S.remove(this.g); if (this.moto) this.moto.off(); const c = this.U.chi[0]; c.h.group.visible = true; c.h.group.rotation.set(0, c.w.a, 0); if (this.ped) { this.ped.h.group.visible = false; this.ped.w.lancio = null; } }
  // salire sul mezzo: la moto nuova di zecca nel posto e nella direzione in cui sta
  prendi() {
    const U = this.U, a = this.a, c = U.chi[0]; a.inp = this.inp; a.v0 = 0; U.fuoco = a.car; U.pil = null; U.r = null; a.ob.m = a.car.S.m; a.ob.I = a.car.S.Iz; this.due = !!a.v.two; this.caduto = false; this.pie = 0;
    if (this.due) { this.Q = SEL[a.v.P.k] || SEL.scooter; c.w.ride = this.Q; c.w.speed = 0; c.w.fallen = c.w.rise = -1; this.moto = this.moto || new HeroMoto(c.w, c.h); c.h.snap(); } else c.h.group.visible = false;
  }
  risali() { const U = this.U, a = this.a, b = a.moto && a.moto.b; if (!b) return; const f = [2 * (b.q[0] * b.q[2] + b.q[3] * b.q[1]), 1 - 2 * (b.q[0] ** 2 + b.q[1] ** 2)], x = b.p[0], z = b.p[2]; U.F.corpi = U.F.corpi.filter((q) => q !== b); U.F.coppie = U.F.coppie.filter((q) => q[0] !== b && q[2] !== b); U.auto_ = U.auto_.filter((q) => q !== a); U.S.remove(a.M.group); if (a.dmg) a.dmg.dispose(); const [k, col] = MEZZI[this.nome]; this.a = U.macchina(k, x - X0, z, Math.atan2(f[0], f[1]), 0, col); this.prendi(); }
  // dopo il passo delle auto, prima dei corpi: chi si sveglia, chi viene investito
  prima(dt) {
    const U = this.U, k = this.a.car; for (const o of U.ogg) if (o.b.fermo) for (const a of U.auto_) { const q = a.car; if (q && (q.speed > 0.3 || q.rib) && Math.abs(q.x - o.b.p[0]) < 4.5 && Math.abs(q.z - o.b.p[2]) < 4.5) { o.b.fermo = false; o.b.quieto = 0; } }
    { const m = this.a.moto && this.a.moto.b, r = U.r, P = []; if (m && !m.fermo) P.push(m.p); if (r && !r.fermo) P.push(r.centro); if (P.length) for (const o of U.ogg) if (o.b.fermo && P.some((p) => Math.hypot(p[0] - o.b.p[0], p[2] - o.b.p[2]) < 1.6)) { o.b.fermo = false; o.b.quieto = 0; } }
    if (k) { this.v0 = [Math.sin(k.yaw) * k.u + Math.cos(k.yaw) * k.v, Math.cos(k.yaw) * k.u - Math.sin(k.yaw) * k.v]; if (this.due) this.maxPie = Math.max(this.maxPie * (1 - dt * 0.05), Math.abs(k.lean)); }
    if (this.due && k && k.whLoop) { k.whLoop = false; this.cade([0, 0]); }
    const p = this.ped; if (p && !p.w.lancio && k) { const dx = p.w.x - k.x, dz = p.w.z - k.z, s = Math.sin(k.yaw), c = Math.cos(k.yaw), av = dx * s + dz * c, la = dx * c - dz * s, vp = Math.hypot(k.u, k.v); if (Math.abs(av) < this.a.v.L / 2 + 0.25 && Math.abs(la) < this.a.v.W / (this.due ? 1 : 2) + 0.25 && vp > 2) { U.altri.push({ c: p, r: travolto(U.F, PERSONA.D, p.h.body(), p.w) }); U.urto(vp * 0.6); if (this.due && vp > 7) this.cade([-this.v0[0] * 0.3, -this.v0[1] * 0.3]); } }
  }
  // dopo i corpi: quello che si è colpito restituisce la spinta all'auto
  dopo() { const a = this.a, k = a.car, o = a.ob; if (!k || !o) return; const dx = o.vx - o.ix, dz = o.vz - o.iz, l = Math.hypot(dx, dz); if (l < 1e-4 || k.rib) return; const q = Math.min(1, 2 / l), s = Math.sin(k.yaw), c = Math.cos(k.yaw); const u = k.u + (dx * s + dz * c) * q; k.u = u * k.u < 0 ? 0 : u; k.v += clamp((dx * c - dz * s) * q, -0.5, 0.5); }   // un oggetto rallenta, non manda indietro
  evento(a, e) { if (a !== this.a || !this.due || this.caduto) return; if ((e.t === 'hit' || e.t === 'auto') && e.v > CADUTA) this.cade([(e.nx || 0) * e.v, (e.nz || 0) * e.v]); }
  // giù dalla moto: lei cade da sola, chi guidava continua dove stava andando
  cade(dv) {
    if (this.caduto) return; this.caduto = true; const U = this.U, a = this.a, k = a.car, c = U.chi[0], w = c.w, P = a.v.P, V = this.vp || [0, 0], l = -k.lean, q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), k.yaw).multiply(qd.setFromAxisAngle(vd.set(0, 0, 1), l));
    this.posa(0); a.moto = { b: motoLibera(U.F, { x: k.x, y: k.y, z: k.z, yaw: k.yaw, v: [V[0], Math.max(0, k.vy || 0), V[1]], piega: l, m: a.v.m - 75, L: P.L, W: P.W, r: P.wr }) }; a.car = null; U.F.ostacoli = U.F.ostacoli.filter((o) => o !== a.ob); a.ob = null;
    this.moto.off(); w.clip = null; w.a = k.yaw; const r = disarciona(U.F, PERSONA.D, c.h.body(), w, [V[0], Math.max(0, k.vy || 0), V[1]], [dv[0], 0, dv[1]], { moto: a.moto.b, q: q.toArray() }); for (const o of U.ogg) { const g = o.b.S.reduce((x, y) => (y.r > x.r ? y : x)); for (const t of a.moto.b.S) if (t.r > 0.09) U.F.coppie.push([a.moto.b, t, o.b, g, { v: false }]); for (const n of ['sp3', 'hips']) U.F.coppie.push([r.p[n], r.p[n].S[0], o.b, g, { v: false }]); }   // moto e pilota spostano gli oggetti che trovano
    U.pil = c; U.mis.volo = U.mis.alto = U.mis.testa = U.mis.indietro = 0; U.stacca(r); U.fuoco = null;
  }
  // il pilota sulla sella, piegato col mezzo
  posa(dt) {
    const a = this.a, k = a.car, c = this.U.chi[0]; if (!this.due || !k || this.caduto) return; const g = a.M.group, z = /scooter|vintage|maxi/.test(a.v.P.k) ? -0.28 : -0.25; if (dt) { this.moto.ride(dt, k, this.inp.thr, this.Q, a.v.P, z); c.w.speed = 0; c.h.pose(c.w, dt); }
    g.updateMatrixWorld(true); vd.set(0, 0, z).applyMatrix4(g.matrixWorld); c.w.x = vd.x; c.w.y = vd.y; c.w.z = vd.z; c.w.a = k.yaw; c.h.group.position.copy(vd); c.h.group.quaternion.copy(g.quaternion);
  }
  // chiamato da Urti.disegna: impennata e piega del due ruote
  piega(a, g) { const k = a.car, w = k.wh; if (w > 0.001) { const b = k.S.b; g.position.x -= Math.sin(k.yaw) * b * (1 - Math.cos(w)); g.position.z -= Math.cos(k.yaw) * b * (1 - Math.cos(w)); g.position.y += b * Math.sin(w) + k.S.r * (1 - Math.cos(w)); g.rotateX(-w); } g.rotateZ(clamp(-k.lean, -0.95, 0.95) + (this.moto ? this.moto.tilt : 0)); g.position.y += 0.07 * Math.abs(Math.sin(k.lean)); }
  fine(dt) { this.posa(dt); const k = this.a.car; if (k) this.vp = [Math.sin(k.yaw) * k.u + Math.cos(k.yaw) * k.v, Math.cos(k.yaw) * k.u - Math.sin(k.yaw) * k.v]; for (const o of this.U.ogg) if (!o.b.fermo) { o.m.position.set(...o.b.p); o.m.quaternion.set(...o.b.q); } if (this.ped) this.ped.posa(dt); }
}
