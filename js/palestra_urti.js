// Palestra, parte degli incidenti: le scene (palestra.html). Moto e auto sono i modelli veri del gioco; l'auto è la Car vera (js/car.js) con gli
// urti nuovi di js/impatto.js, il ribaltamento è quello del gioco (js/ribalta.js); corpi e moto che cadono sono js/schianto.js.
import * as T from 'three';
import { Fisica, SCHIANTO, veicolo, motoLibera, disarciona, travolto, Investe } from './schianto.js?v=gt101';
import { IMPATTO, monta, accartoccia } from './impatto.js?v=gt101';
import { PERSONA } from 'palestra:persona';
import { Car } from 'palestra:car';
import { VEHICLES, VEH, specOf, driveModel } from 'palestra:vehicles';
import { Dmg } from 'palestra:damage';
import { caricaAuto, haGuidata, chiediGuidata } from 'palestra:auto';
import { playerCar } from 'palestra:models';
import { contact, impulse, separate, carBody, carWrite } from 'palestra:bodies';
import { RIB } from 'palestra:ribalta';
import { montaDue, DUE } from './duerote.js?v=gt101';
import { montaAuto, AUTO } from './quattroruote.js?v=gt101';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), X0 = 60;   // la strada delle prove: lunga 200 m, al centro x = 60
const SELLA = { naked: { seat: 0.93, lean: 0.3, arm: 0.9, el: 0.4, thigh: 1.0, knee: 1.75 }, sportm: { seat: 0.93, lean: 0.75, arm: 1.25, el: 0.2, thigh: 1.05, knee: 2.0 } };   // le pose in sella di js/main.js (RIDE)
export { SCHIANTO, IMPATTO, DUE, AUTO, SELLA, X0 };
export const SCENE = {
  'Moto contro la fiancata': { g: 'moto', v: 70, f: (U, v) => { U.auto('ponente', 0, 0, Math.PI / 2, 0, 0x2f6fae); U.moto(v, -0.86); } },
  'Moto contro il muso': { g: 'moto', v: 70, f: (U, v) => { U.auto('ponente', 0, 2.3, Math.PI, 0, 0xb8bcc0); U.moto(v, 0); } },
  'Frontale con auto che arriva': { g: 'moto', v: 70, f: (U, v) => { U.auto('pulce', 0.25, 1.9, Math.PI, 50, 0xe8b62a); U.moto(v, 0); } },
  'Moto contro il muro': { g: 'moto', v: 60, f: (U, v) => { U.muro(0, 0.5, 10, 1, 3.4); U.moto(v, 0); } },
  'Moto contro il muretto': { g: 'moto', v: 70, f: (U, v) => { U.muro(0, 0.2, 12, 0.4, 0.75); U.moto(v, 0); } },
  'Scivolata in curva': { g: 'moto', v: 80, f: (U, v) => { U.scivola(v); } },
  'Pedone investito': { g: 'pedoni', v: 45, f: (U, v) => { U.macchina('ponente', 0, -v / 3.6 * 1.1 - 3, 0, v, 0x9c2b24, 0); U.pedone(0.25, 0, Math.PI / 2); } },
  'Pedone preso di spigolo': { g: 'pedoni', v: 45, f: (U, v) => { U.macchina('ponente', 0, -v / 3.6 * 1.1 - 3, 0, v, 0x9c2b24, 0); U.pedone(0.85, 0, -Math.PI / 2); } },
  'Caduta da tre piani': { g: 'pedoni', v: 0, f: (U) => { U.cade(9); } },
  'Auto contro il muro': { g: 'auto', v: 80, f: (U, v) => { U.muro(0, 0.5, 14, 1, 3.4); U.macchina('ponente', 0, -v / 3.6 * 0.9 - 2.2, 0, v, 0x2f6fae); } },
  'Auto di sbieco (45°)': { g: 'auto', v: 80, f: (U, v) => { const a = Math.PI / 4, d = v / 3.6 * 0.9 + 2.2; U.muro(0, 0.5, 60, 1, 3.4); U.macchina('ponente', -Math.sin(a) * d, -Math.cos(a) * d, a, v, 0x2f6fae); } },
  'Auto che striscia (12°)': { g: 'auto', v: 90, f: (U, v) => { const a = 78 / 57.3, d = v / 3.6 * 0.9 + 3; U.muro(20, 0.5, 100, 1, 3.4); U.macchina('ponente', -Math.sin(a) * d, -Math.cos(a) * d - 1, a, v, 0x2f6fae, 0.35); } },
  'Auto contro auto': { g: 'auto', v: 60, f: (U, v) => { const d = v / 3.6 * 0.9; U.macchina('ponente', 0.35, -d - 2.3, 0, v, 0x2f6fae); U.macchina('pulce', -0.35, d + 2, Math.PI, v, 0xe8b62a); } },
  'Ribaltamento: rampa': { g: 'auto', v: 75, f: (U, v) => { U.rampa(-1.05, 0, 1.3, 7, 1.15); U.macchina('ponente', 0, -v / 3.6 * 0.9 - 4, 0, v, 0x2f6fae, 0.3); } },
  'Ribaltamento: colpo di fianco': { g: 'auto', v: 95, f: (U, v) => { U.macchina('camoscio', 0, 0, Math.PI / 2, 0, 0x5b6b3a); U.macchina('mulo', 0.3, -v / 3.6 * 0.9 - 3, 0, v, 0xe9e9e6, 0.2); } },
};
export class Urti {
  // S: scena three.js, R: renderer, mondo: il campo; chi: i personaggi { w: Walker, h: makeHero } da usare (il primo è quello che si guida)
  constructor({ S, R, mondo, chi, urto }) {
    this.S = S; this.chi = chi; this.urto = urto || (() => {}); this.pro = []; this.muri = []; this.F = new Fisica({ mu: SCHIANTO.strada }); this.auto_ = []; this.P = []; this.t = 0; this.on = false; this.vel = {}; this.mar = []; this.ogg = []; this.altri = []; this.V = null; monta(Car); montaDue(Car); montaAuto(Car);
    const self = this, L = (l, q) => { if (l) { l.push(...q); return l; } return q; }; this.mondo = { ...mondo, x0: 0, z0: 0, TILE: 200, tiles: new Map(), smash() {}, smashWall() {}, surfaceAt: (x, z, y) => { let g = x > 30 ? 0 : mondo.surfaceAt(x, z, y); const r = self.ra; if (r && Math.abs(x - r.x) < r.w / 2 && z > r.z && z < r.z + r.l) g = Math.max(g, (z - r.z) / r.l * r.h); for (const m of self.mar) if (x > m[0] && z > m[1] && x < m[2] && z < m[3] && m[4] > g && m[4] <= y + 1.25) g = m[4]; return g; }, groundAt: () => 0, nearColliders: (x, z, r, l) => L(l, x > 30 ? self.muri : mondo.nearColliders(x, z, r)) }; this.F.suolo = (x, z, y) => this.mondo.surfaceAt(x, z, y - 1.1);
    Object.assign(RIB, { spec: specOf, veicoli: VEHICLES, vicini: (r, l) => { for (const a of this.auto_) if (a.car && a.car.rib !== r) l.push({ x: a.car.x, y: a.car.y, z: a.car.z, yaw: a.car.yaw, L: a.v.L, W: a.v.W, H: a.v.H || 1.5, m: a.car.S.m, vx: 0, vz: 0 }); return l; }, colpo: (r, e) => { const a = this.auto_.find((q) => q.car && q.car.rib === r); if (a && e.v > 2) { this.dmg(a).hit(e.lx, e.lz, e.dx, e.dz, 11 * (e.v - 1.5) ** 1.3, e.ly); this.urto(e.v); } } });
    playerCar('#0b0c0f', R); /* playerCar: prepara i riflessi delle carrozzerie */ const g = this.G = new T.Group(); S.add(g); const c = document.createElement('canvas'); c.width = 256; c.height = 512; const k = c.getContext('2d'); k.fillStyle = '#56585b'; k.fillRect(0, 0, 256, 512); for (let i = 0; i < 5000; i++) { k.fillStyle = `rgba(${i & 1 ? '255,255,255' : '0,0,0'},.05)`; k.fillRect(Math.random() * 256, Math.random() * 512, 2, 2); } k.fillStyle = '#e8e6de'; k.fillRect(10, 0, 5, 512); k.fillRect(241, 0, 5, 512); k.fillRect(125, 0, 6, 256);
    const t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.repeat.set(1, 24); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(12, 220), new T.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); m.rotation.x = -Math.PI / 2; m.position.set(X0, 0.012, 0); m.receiveShadow = true; g.add(m);
  }
  async carica() { await caricaAuto(''); for (const k of ['ponente', 'pulce', 'camoscio', 'mulo']) chiediGuidata(VEHICLES[VEH[k]].P); await new Promise((ok) => { const t0 = performance.now(), f = () => (['ponente', 'pulce', 'camoscio', 'mulo'].every((k) => haGuidata(VEHICLES[VEH[k]].P)) || performance.now() - t0 > 15e3 ? ok() : setTimeout(f, 60)); f(); }); this.pronto = true; for (const k of ['falesia', 'squalo']) chiediGuidata(VEHICLES[VEH[k]].P); }
  via() { if (this.V) this.V.via(); for (const q of this.altri) q.r.via(); this.V = null; this.altri = []; this.ogg = []; this.mar = []; this.auto_.forEach((a) => { if (a.car) a.car.rib = null; this.S.remove(a.M.group); if (a.dmg) a.dmg.dispose(); }); RIB.attivi.length = 0; for (const m of this.pro) { this.S.remove(m); m.geometry.dispose(); } for (const c of this.chi) { if (c.w.lancio) c.w.lancio.via(); c.w.ride = null; c.w.lancio = null; c.w.fallen = -1; c.h.group.rotation.set(0, c.w.a, 0); } this.F.svuota(); this.auto_ = []; this.pro = []; this.muri = []; this.ra = this.mo = this.pil = this.su = this.r = this.ped = this.cadi = this.fuoco = null; this.P = []; this.on = false; }
  parti(nome, v) { this.via(); const s = SCENE[nome]; this.nome = nome; this.F.muS = SCHIANTO.strada; this.t = 0; this.mis = { volo: 0, alto: 0, testa: 0, dietro: 0, forte: 0 }; this.on = true; if (s.g === 'auto') { this.chi[0].w.place(X0 - 9, 6, Math.PI / 2); this.chi[0].h.snap(); } s.f(this, v ?? s.v); this.passo(1 / 240); return this; }
  // ---- pezzi delle scene; le coordinate sono rispetto al centro della strada
  solido(w, h, d, x, y, z, c = 0xb9b2a4, rx = 0) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; this.S.add(m); this.pro.push(m); return m; }
  muro(x, z, w, d, h) { x += X0; this.solido(w, h, d, x, h / 2, z); const o = { r: [x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2], bb: [x - w / 2, z - d / 2, x + w / 2, z + d / 2], y0: -1, y1: h }; this.muri.push(o); this.F.ostacoli.push(o); }
  rampa(x, z, w, l, h) { x += X0; this.ra = { x, z, w, l, h }; const g = new T.BoxGeometry(w, 1, l), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) > 0 ? Math.max(0.01, (a.getZ(i) / l + 0.5) * h) : 0); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0xe2582c })); m.position.set(x, 0, z + l / 2); m.castShadow = m.receiveShadow = true; this.S.add(m); this.pro.push(m); }
  modello(k, col) { const i = VEH[k], M = driveModel(i, col); M.veh = i; this.S.add(M.group); return { i, v: VEHICLES[i], M, k }; }
  dmg(a) { return a.dmg || (a.dmg = new Dmg(a.M)); }
  auto(k, x, z, yaw, kmh, col) { const a = this.modello(k, col), v = kmh / 3.6; a.ob = veicolo(a.v, { x: x + X0, z, yaw, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v, m: a.v.m }); a.x1 = a.ob.x; a.z1 = z; this.auto_.push(a); this.F.ostacoli.push(a.ob); return a; }
  // l'auto vera del gioco. gas: quanto accelera ancora; pedoni: quando prende qualcuno frena
  macchina(k, x, z, yaw, kmh, col, gas = 0) { const a = this.modello(k, col), c = a.car = new Car(this.mondo, specOf(a.i)); c.veh = a.i; c.M = a.M; c.place(x + X0, z, yaw); c.u = kmh / 3.6; if (kmh) { let g = 1; while (g < c.S.gears.length && c.u / c.S.r * c.S.gears[g - 1] * c.S.final * 9.55 > c.S.redline * 0.75) g++; c.gear = g; } a.gas = gas; a.v0 = c.u; a.ob = veicolo(a.v, { x: c.x, z, yaw }); a.ob.m = 0; this.auto_.push(a); this.F.ostacoli.push(a.ob); if (!this.fuoco) this.fuoco = c; return a; }
  moto(kmh, z) { const a = this.modello('falco', 0xc22f1e), v = kmh / 3.6, P = a.v.P, c = this.chi[0], arr = this.auto_[0] && this.auto_[0].ob; this.mo = { ...a, vz: v, zi: z - P.L / 2, z: z - P.L / 2 - v * 0.9, t: -0.9, P }; if (arr && arr.vz) arr.z -= arr.vz * 0.9; this.pil = c; c.w.place(X0, this.mo.z, 0); c.w.y = 0; c.w.ride = SELLA.naked; c.h.snap(); this.auto_.push({ ...a, moto: this.mo }); }
  scivola(kmh) { this.moto(kmh, 0); this.mo.curva = true; }
  pedone(x, z, a) { const c = this.chi[0]; c.w.place(X0 + x, z, a); c.h.snap(); this.pil = c; this.ped = { x: X0 + x, z }; this.P = [c]; }
  cade(h) { const c = this.chi[0]; c.w.place(X0, 0, 0); c.h.snap(); this.pil = c; this.solido(6, h, 5, X0, h / 2, -2.9, 0xd9c7a0); this.muri.push({ r: [X0 - 3, -5.4, X0 + 3, -5.4, X0 + 3, -0.4, X0 - 3, -0.4], y0: -1, y1: h }); this.F.ostacoli.push(this.muri[0]); c.w.y = h; this.cadi = { h }; }
  // il personaggio che si guida si lascia andare (tasto R)
  lascia(c) { this.via(); this.on = true; this.nome = ''; this.mis = { volo: 0, alto: 0, testa: 0, dietro: 0, forte: 0 }; this.t = 0; this.F.muS = SCHIANTO.strada; const w = c.w; for (const o of this.mondo.nearColliders(w.x, w.z, 25)) this.F.ostacoli.push({ r: o.r, y0: o.y0, y1: o.y1 }); this.pil = c; this.stacca(travolto(this.F, PERSONA.D, c.h.body(), w, { tono: 0.35 })); }
  // le gambe non reggono: si va giù in avanti con la velocità che si aveva
  facciata(c, v, vx, vz) { const w = c.w, s = Math.hypot(vx, vz), a = s > 1 ? Math.atan2(vx, vz) : w.a, g = Math.max(1.6, s * 0.8), S = Math.sin(a), C = Math.cos(a); this.lascia(c); this.r.via(); this.stacca(travolto(this.F, PERSONA.D, c.h.body(), w, { tono: 0.5, moto: { v: [S * g, -Math.min(3.5, v * 0.3), C * g], w: [C * 3.2, 0, -S * 3.2] } })); this.urto(v * 0.5); }
  stacca(r) { this.r = r; const p = r.centro; this.da = [p[0], p[2]]; const v = r.p.sp3.v, l = Math.hypot(v[0], v[2]); this.dir = l > 1 ? [v[0] / l, v[2] / l] : null; this.tr = 0; this.volo = true; }
  passo(dt) {
    if (!this.on) return; if (this.su) { this.alzati(dt); if (!this.V) { this.disegna(); return; } } this.t += dt; const F = this.F, D = PERSONA.D, M = this.mo, c = this.pil, w = c && c.w;
    // ---- la moto arriva, poi l'urto
    if (M && !M.b) {
      M.t += dt; if (M.t < 0) { M.z = M.zi + M.vz * M.t; if (M.curva) M.pi = clamp((M.t + 0.75) * 1.0, 0, 0.62) + 0.5 * clamp((M.t + 0.22) / 0.22, 0, 1) ** 2; }
      else if (M.curva) { const q = M.pi, V = [2.2, 0, M.vz * 0.98]; M.b = motoLibera(F, { sdraiata: true, x: X0, z: M.zi, yaw: 0, v: V, w: [0, 0.5, 1.6], piega: q, m: M.v.m - 75, L: M.P.L, W: M.P.W, r: M.P.wr }); this.stacca(disarciona(F, D, c.h.body(), w, V, [0, 0, 0], { moto: M.b, su: 0.2, q: [0, 0, Math.sin(q / 2), Math.cos(q / 2)] })); this.urto(4); }
      else { const o = this.auto_[0] && this.auto_[0].ob, V = [0, 0, M.vz], dv = M.vz - (o ? o.vz : 0); M.b = motoLibera(F, { x: X0, z: M.zi, yaw: 0, v: V, m: M.v.m - 75, L: M.P.L, W: M.P.W, r: M.P.wr }); this.stacca(disarciona(F, D, c.h.body(), w, V, [0, 0, -Math.min(dv, 34)], { moto: M.b })); this.urto(dv); }
      if (!M.b) { w.x = X0; w.z = M.z; w.y = 0; M.M.group.position.set(X0, 0.02, M.z); M.M.group.rotation.set(0, 0, M.pi || 0); for (const r of M.M.wheels) r.spin.rotation.x = M.z / M.P.wr; }
    }
    if (this.ped && this.P.length) { const a = this.auto_[0], o = a.ob, dz = this.ped.z - a.car.z; if (dz < a.v.L / 2 + 0.28) { this.P = []; a.frena = 1; this.stacca(travolto(F, D, c.h.body(), w)); this.inv = new Investe(this.r, a.ob, true); this.urto(a.car.u * 0.6); } }
    if (this.cadi && this.t > 0.5 && !this.cadi.via) { this.cadi.via = 1; this.stacca(travolto(F, D, c.h.body(), w, { moto: { v: [0, 0.6, 2.4], w: [1.1, 0, 0.2] } })); }
    // ---- auto vere
    for (const a of this.auto_) {
      const k = a.car, o = a.ob; if (k) { const ax = k.u; if (a.colpita && a.v0 && (a.dopoU = (a.dopoU || 0) + dt) > 0.35) a.frena = 1; k.update(dt, a.inp || { thr: a.frena || a.colpita ? 0 : a.gas, brk: a.frena && k.u > 0.3 ? 1 : 0, steer: 0, hand: a.frena && k.u <= 0.3 ? 1 : 0 }); for (const e of k.events) if (e.t === 'hit') { if (a.gas < 0.32) a.colpita = 1; this.botta(a, e); if (this.V) this.V.evento(a, e); } k.events.length = 0; if (k.rib) { a.colpita = 1; a.gas = 0; } this.mis.dietro = Math.max(this.mis.dietro, k.rib ? 0 : -k.u * (a.colpita ? 1 : 0)); if (a.dmg) a.dmg.update(dt, k.speed || 0, (k.u - ax) / dt, -k.u * k.r); }
      else if (o && !a.moto && !this.V) { const q = Math.hypot(o.vx, o.vz), f = this.r || !q ? Math.max(0, q - 7.5 * dt) / (q || 1) : 1; o.vx *= f; o.vz *= f; o.w *= 1 - Math.min(1, 3 * dt); if (!this.r) { o.x += o.vx * dt; o.z += o.vz * dt; } if (a.dmg) a.dmg.update(dt, 0, 0, 0); }
    }
    if (this.V) this.V.prima(dt); this.traAuto();
    for (const a of this.auto_) if (a.car) { const k = a.car, o = a.ob, s = Math.sin(k.yaw), q = Math.cos(k.yaw); o.x = k.x; o.z = k.z; o.y = k.y; o.yaw = k.yaw; o.vx = s * k.u + q * k.v; o.vz = q * k.u - s * k.v; o.w = k.r; o.ix = o.vx; o.iz = o.vz; const x = o.x, z = o.z, y = o.yaw; o.x -= o.vx * dt; o.z -= o.vz * dt; o.yaw -= o.w * dt; a.dopo = [x, z, y]; }
    // ---- corpi
    if (!this.r && this.V && F.corpi.length) { F.passo(dt); this.V.dopo(dt); }
    if (this.r) { this.tr += dt; F.passo(dt); if (this.inv && this.inv.r === this.r) this.inv.passo(dt); if (this.V) this.V.dopo(dt); this.r.segui(dt); const r = this.r, p = r.centro, m = this.mis; for (const u of F.urti) { if (u.b.gruppo === r.gruppo) { m.forte = Math.max(m.forte, u.v); if (u.v > 3) this.urto(u.v * 0.5); if (u.b.nome === 'head') m.testa = Math.max(m.testa, u.v); } const a = u.o && this.auto_.find((q) => q.ob === u.o); if (a && u.v > 2.5) this.tocca(a, u, u.b.nome === 'moto' ? 1 : 0.35); } m.alto = Math.max(m.alto, Math.min(...Object.values(r.p).map((b) => b.p[1])) - 0.1); const dx = p[0] - this.da[0], dz = p[2] - this.da[1], q = this.dir ? dx * this.dir[0] + dz * this.dir[1] : Math.hypot(dx, dz); m.volo = Math.max(m.volo, q); m.indietro = Math.max(m.indietro || 0, -q); }
    for (const q of this.altri) q.r.segui(dt);
    for (const a of this.auto_) if (a.dopo) { [a.ob.x, a.ob.z, a.ob.yaw] = a.dopo; a.dopo = null; } this.disegna();
  }
  // due auto vere fra loro: gli urti fra veicoli del gioco così come sono (js/bodies.js)
  traAuto() {
    const A = this.auto_.filter((a) => a.car); if (A.length < 2) return; const mossa = (k) => k.speed > 0.05 || k.rib;
    for (let i = 0; i < A.length; i++) for (let l = i + 1; l < A.length; l++) {
      const a = A[i], b = A[l]; if (!a.car || !b.car || !mossa(a.car) && !mossa(b.car) || Math.hypot(a.car.x - b.car.x, a.car.z - b.car.z) > 9) continue;
      const p = carBody(a.car, {}), q = carBody(b.car, {}), c = contact(p, q, a.pr, b.pr); if (!c) continue;
      separate(p, q, c); const j = impulse(p, q, c, 0.12, 0.35), da = carWrite(a.car, p), db = carWrite(b.car, q); if (!j) continue;
      for (const [z, s, d] of [[a, -1, da], [b, 1, db]]) if (d > 2.2) { if (!z.inp) { z.colpita = 1; z.gas = 0; } this.colpisci(z, c.px, c.pz, s * c.nx, s * c.nz, 11 * (d - 2.2) ** 1.3); this.urto(d); const k = z.car, l = s * (c.nx * Math.sin(k.yaw) + c.nz * Math.cos(k.yaw)); if (d > 6 && Math.abs(l) > 0.75 && !k.S.two) k.schiacciato = { giu: Math.min(0.32, d * d / 700), verso: l < 0 ? 1 : -1 }; if (this.V) this.V.evento(z, { t: 'auto', v: d, nx: s * c.nx, nz: s * c.nz }); }
    }
    for (const a of A) if (a.car) a.pr = { x: a.car.x, z: a.car.z, yaw: a.car.yaw };
  }
  botta(a, e) { const k = a.car, s = Math.sin(k.yaw), q = Math.cos(k.yaw), X = e.nx * q - e.nz * s, Z = e.nx * s + e.nz * q; if (e.v > 2.2) this.dmg(a).hit(-e.rad * X, e.o - e.rad * Z, X, Z, 11 * (e.v - 2.2) ** 1.3); this.urto(e.v); }
  colpisci(a, px, pz, nx, nz, n, y) { const o = a.car || a.ob, s = Math.sin(o.yaw), q = Math.cos(o.yaw), dx = px - o.x, dz = pz - o.z; this.dmg(a).hit(dx * q - dz * s, dx * s + dz * q, nx * q - nz * s, nx * s + nz * q, n, y); }
  tocca(a, u, k) { const t = this.t; if (t - (a.ut ?? -9) < 0.05) return; a.ut = t; this.colpisci(a, u.x, u.z, -u.nx, -u.nz, Math.min(260, 11 * (u.v - 1.5) ** 1.3 * k), u.y); }
  disegna() {
    for (const a of this.auto_) { const g = a.M.group, k = a.car; if (a.moto) { const b = a.moto.b; if (b) { const o = V3.set(0, -b.c, 0).applyQuaternion(Q4.set(...b.q)); g.position.set(b.p[0] + o.x, b.p[1] + o.y, b.p[2] + o.z); g.quaternion.copy(Q4); } } else if (k) { if (k.rib) { g.position.copy(k.rib.pos); g.quaternion.copy(k.rib.quat); } else { g.position.set(k.x, k.yS + 0.02, k.z); g.rotation.set(0, 0, 0); g.rotateY(k.yaw); g.rotateX(-k.pitch - k.bodyPitch); if (k.S.two) this.V.piega(a, g); else g.rotateZ(clamp(-k.roll, -0.3, 0.3) - k.bodyRoll); } for (const w of a.M.wheels) { w.spin.rotation.x = k.wheelRot; if (w.front && w.steer) w.steer.rotation.y = k.S.two && a.car.wh > 0.05 ? k.steer * 0.4 : k.steer; } } else { g.position.set(a.ob.x, 0.02, a.ob.z); g.rotation.set(0, a.ob.yaw, 0); if (!this.r) for (const w of a.M.wheels) w.spin.rotation.x += Math.hypot(a.ob.vx, a.ob.vz) * 0.05; } if (a.dmg && a.dmg.tappa) a.dmg.tappa(); if (k && k.schiacciato && !(a.dmg && a.dmg.corso && a.dmg.corso.length)) { accartoccia(this.dmg(a), k.schiacciato.giu, k.schiacciato.verso, this.t); k.schiacciato = null; } }
    const c = this.pil; if (c && this.mo && this.mo.pi) c.h.group.rotation.z = c.w.lancio ? 0 : this.mo.pi;   // appena cade, la piega è già nel corpo
  }
  // dove guardare: il corpo, o l'auto
  get centro() { if (this.r) { const p = this.r.centro; return [p[0], p[1], p[2]]; } if (this.pil && (!this.fuoco || this.su)) return [this.pil.w.x, this.pil.w.y + 1, this.pil.w.z]; const k = this.fuoco; return k ? [k.x, k.y + 0.7, k.z] : [X0, 1, 0]; }
  get finito() { return this.r ? this.r.fermo && this.tr > 1 : false; }
  // si rialza: dalla posa in cui è finito alla mossa di chi si alza da terra
  rialza() { const r = this.r, c = this.pil; if (!r || this.su) return; const p = r.p, h = p.hips.p, t = p.head.p, w = c.w, x = h[0], z = h[2], y = h[1], a = Math.atan2(h[0] - t[0], h[2] - t[2]); r.via(); this.r = null; w.lancio = null; w.place(x, z, a); w.y = this.mondo.surfaceAt(x, z, y + 0.3); w.ride = null; w.fallen = 1; w.rise = 0; this.su = { t: 0 }; const B = c.h.body(); B.first = false; this.morbido = 0.55; }
  alzati(dt) { const s = this.su, w = this.pil.w; s.t += dt; w.rise = clamp(s.t - 0.35, 0, 1) * 1.45; if (s.t > 1.5) { w.fallen = w.rise = -1; this.su = null; if (this.V) this.V.risali(); else this.on = false; } }
}
const V3 = new T.Vector3(), Q4 = new T.Quaternion();
