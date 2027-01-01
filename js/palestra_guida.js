// Palestra, la guida libera (palestra.html, scheda Guida): un piazzale con coni, scatoloni, bidoni, auto ferme, marciapiede, muro, muretto e rampa.
// Moto e scooter usano js/duerote.js, le auto la guida del gioco con gli urti di js/impatto.js. Chi cade dalla moto diventa un corpo (js/schianto.js).
import * as T from 'three';
import { corpo, scatola } from './fisica.js?v=gt100';
import { SCHIANTO, motoLibera, disarciona, travolto } from './schianto.js?v=gt100';
import { SELLA, X0 } from './palestra_urti.js?v=gt100';
import { PERSONA } from 'palestra:persona';
import { Pilota } from './pilota.js?v=gt100';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), qd = new T.Quaternion(), vd = new T.Vector3();
export const MEZZI = { 'Moto naked': ['falco', 0xc22f1e], 'Moto sportiva': ['saetta', 0x2456a6], 'Moto da enduro': ['stambecco', 0xf0a020], 'Scooter 50': ['zanzara', 0xe8b62a], 'Scooterone': ['gabbiano', 0x9aa3a8], 'Berlina': ['ponente', 0x2f6fae], 'Citycar': ['pulce', 0xe8b62a], 'Coupé': ['falesia', 0xb3261e], 'Supersportiva': ['squalo', 0xf0c419], 'Fuoristrada': ['camoscio', 0x5b6b3a], 'Furgone': ['mulo', 0xe9e9e6] };
export const LUOGHI = ['Piazzale', 'Autostrada'];
const CORSIE = [[-4, 88], [0, 108], [4, 126]], TRAFFICO = [['ponente', 0x6d7a86], ['pulce', 0xd9d4c8], ['mulo', 0xe9e9e6], ['camoscio', 0x3f4a35], ['ponente', 0x7a1f1c], ['pulce', 0x2f6fae], ['ponente', 0xb8bcc0]];   // x della corsia (la lenta è a destra), km/h
const SEL = { scooter: { seat: 0.86, lean: 0.08, arm: 0.95, el: 0.35, thigh: 1.45, knee: 1.35 }, naked: SELLA.naked, sport: SELLA.sportm, enduro: { seat: 0.98, lean: 0.22, arm: 0.85, el: 0.45, thigh: 0.95, knee: 1.6 }, maxi: { seat: 0.88, lean: 0.1, arm: 0.95, el: 0.35, thigh: 1.35, knee: 1.25 } };   // le pose in sella di js/main.js (RIDE)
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
  constructor(U, nome, pedone, luogo = 'Piazzale') {
    this.U = U; U.via(); U.on = true; U.V = this; U.nome = ''; U.t = 0; U.mis = { volo: 0, alto: 0, testa: 0, dietro: 0, forte: 0 }; U.F.muS = SCHIANTO.strada; this.nome = nome; this.pie = this.maxPie = 0; this.inp = { thr: 0, brk: 0, steer: 0, hand: 0, wh: 0, peso: 0, analog: false };
    this.luogo = luogo; this.auts = luogo === 'Autostrada'; this.g = new T.Group(); U.S.add(this.g); const [k, col] = MEZZI[nome]; if (this.auts) this.autostrada(); else this.campo(); this.a = U.macchina(k, 0, -86, 0, this.auts ? 90 : 0, col); this.prendi(); if (this.auts) { this.inp.thr = 0.3; this.tr = []; for (let i = 0; i < 15; i++) this.altra(-86 + 30 + i * 27); return; }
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
  // tre corsie nello stesso verso, guard rail ai lati, dodici chilometri: il disegno della strada segue chi guida
  autostrada() {
    const U = this.U, c = document.createElement('canvas'), W = 512, k = (c.width = W, c.height = 512, c.getContext('2d')), X = (m) => (m + 8) / 16 * W; k.fillStyle = '#515356'; k.fillRect(0, 0, W, 512); for (let i = 0; i < 9000; i++) { k.fillStyle = `rgba(${i & 1 ? '255,255,255' : '0,0,0'},.05)`; k.fillRect(Math.random() * W, Math.random() * 512, 2, 2); } k.fillStyle = '#ecebe5'; k.fillRect(X(-6.1), 0, 6, 512); k.fillRect(X(6), 0, 6, 512); for (const x of [-2, 2]) k.fillRect(X(x) - 2, 0, 5, 192);
    const t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.repeat.set(1, 100); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; const st = this.strada = new T.Group(), p = (w, l, y, m) => { const q = new T.Mesh(new T.PlaneGeometry(w, l), m); q.rotation.x = -Math.PI / 2; q.position.y = y; q.receiveShadow = true; st.add(q); return q; };
    p(16, 1200, 0.012, new T.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); p(900, 1200, -0.02, new T.MeshLambertMaterial({ color: 0x93a56c })); const palo = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.8, 0.12), new T.MeshLambertMaterial({ color: 0x8d9499 }), 400), m = new T.Matrix4(); for (let i = 0; i < 400; i++) palo.setMatrixAt(i, m.makeTranslation(i & 1 ? 7.62 : -7.62, 0.4, ((i >> 1) - 60) * 4)); palo.frustumCulled = false; st.add(palo);
    const alb = new T.InstancedMesh(new T.ConeGeometry(1.7, 6, 7), new T.MeshLambertMaterial({ color: 0x4c6b3f }), 120); for (let i = 0; i < 120; i++) alb.setMatrixAt(i, m.makeTranslation((i & 1 ? 1 : -1) * (14 + (i * 37 % 17)), 3, ((i >> 1) - 15) * 12)); alb.frustumCulled = false; st.add(alb); this.g.add(st);
    for (const x of [-7.6, 7.6]) { const o = { r: [X0 + x - 0.1, -400, X0 + x + 0.1, -400, X0 + x + 0.1, 12000, X0 + x - 0.1, 12000], bb: [X0 + x - 0.1, -400, X0 + x + 0.1, 12000], y0: -1, y1: 0.8 }; U.muri.push(o); U.F.ostacoli.push(o); const q = new T.Mesh(new T.BoxGeometry(0.08, 0.32, 1200), new T.MeshLambertMaterial({ color: 0xb4babd })); q.position.set(x, 0.62, 0); st.add(q); }
    if (U.terra) U.terra.visible = false; U.G.visible = false; st.position.set(X0, 0, 0);
  }
  altra(z, dietro) { const U = this.U, i = this.nt = (this.nt || 0) + 1, [k, col] = TRAFFICO[i % TRAFFICO.length]; let c = i * 7 % 3; for (let n = 0; n < 3 && this.tr.some((q) => q.c === c && q.a.car && Math.abs(q.a.car.z - z) < 24); n++) c = (c + 1) % 3; const v = CORSIE[c][1] * (0.94 + (i * 13 % 9) * 0.013), a = U.macchina(k, CORSIE[c][0], z, 0, v, col); a.inp = { thr: 0.3, brk: 0, steer: 0, hand: 0, analog: true }; this.tr.push({ a, c, v: v / 3.6 }); U.fuoco = this.a.car; }
  // il traffico tiene corsia e distanza; chi prende una botta frena e si ferma. Chi resta lontano ricompare più avanti
  traffico(dt) {
    const U = this.U, z0 = U.centro[2]; this.strada.position.z = Math.floor(z0 / 12) * 12 + 300;
    for (const q of [...this.tr]) {
      const k = q.a.car, I = q.a.inp; if (!k) continue; const d = k.z - z0; if (d < -130 || d > 460) { this.tr.splice(this.tr.indexOf(q), 1); U.auto_ = U.auto_.filter((a) => a !== q.a); U.F.ostacoli = U.F.ostacoli.filter((o) => o !== q.a.ob); U.S.remove(q.a.M.group); if (q.a.dmg) q.a.dmg.dispose(); k.rib = null; const mia = this.a.car; this.altra(z0 + (d < 0 || (mia && mia.u > 26) ? 330 + (this.nt * 17 % 60) : -100)); continue; }
      if (q.giu) { I.thr = 0; I.brk = 0.7; I.hand = k.u < 1 ? 1 : 0; if (k.u < 0.3) I.brk = 0; continue; } let v = q.v; for (const p of [...this.tr, { a: this.a }]) { const o = p.a.car; if (o && o !== k && Math.abs(o.x - k.x) < 2 && o.z > k.z && o.z - k.z < 14 + k.u) v = Math.min(v, o.u * clamp((o.z - k.z - 5) / 14, 0.3, 1.05)); }
      I.thr = clamp((v - k.u) * 0.4 + 0.25, 0, 1); I.brk = clamp((k.u - v - 1.5) * 0.15, 0, 1); I.steer = clamp((k.x - X0 - CORSIE[q.c][0]) * -0.05 + (k.yaw - 2 * Math.PI * Math.round(k.yaw / 2 / Math.PI)) * 1.2, -0.5, 0.5);
    }
  }
  metti(n, x, z, y = 0) {
    const O = OGG[n], b = corpo({ nome: n, m: O.m, I: scatola(O.m, ...O.d), p: [X0 + x, y + O.d[1] / 2, z], S: O.S, mu: 0.5, e: 0.3 }); if (n === 'cono') b.p[1] = 0.25; b.gruppo = 'o' + this.U.ogg.length; b.massaTot = 60; b.fermo = true;
    const m = new T.Mesh(O.geo || (O.geo = O.g()), O.mat || (O.mat = new T.MeshLambertMaterial({ color: O.c }))); m.castShadow = true; m.position.set(...b.p); this.g.add(m); if (n === 'cono') { const q = new T.Mesh(O.piede || (O.piede = new T.BoxGeometry(0.36, 0.04, 0.36)), O.mat); q.position.y = -0.23; q.castShadow = true; m.add(q); } this.U.F.corpi.push(b); this.U.ogg.push({ b, m });
  }
  via() { this.U.S.remove(this.g); this.U.G.visible = true; if (this.U.terra) this.U.terra.visible = true; if (this.moto) this.moto.off(); const c = this.U.chi[0]; c.h.group.visible = true; c.h.group.rotation.set(0, c.w.a, 0); if (this.ped) { this.ped.h.group.visible = false; this.ped.w.lancio = null; } }
  // salire sul mezzo: la moto nuova di zecca nel posto e nella direzione in cui sta
  prendi() {
    const U = this.U, a = this.a, c = U.chi[0]; a.inp = this.inp; a.v0 = 0; U.fuoco = a.car; U.pil = null; U.r = null; a.ob.m = a.car.S.m; a.ob.I = a.car.S.Iz; a.car.regolata = true; this.due = !!a.v.two; this.caduto = false; this.pie = 0;
    if (this.due) { this.Q = SEL[a.v.P.k] || SEL.scooter; c.w.ride = this.Q; c.w.speed = 0; c.w.fallen = c.w.rise = -1; this.moto = this.moto || new Pilota(c.w, c.h); c.h.snap(); } else c.h.group.visible = false;
  }
  risali() { const U = this.U, a = this.a, b = a.moto && a.moto.b; if (!b) return; const f = [2 * (b.q[0] * b.q[2] + b.q[3] * b.q[1]), 1 - 2 * (b.q[0] ** 2 + b.q[1] ** 2)], x = b.p[0], z = b.p[2]; U.F.corpi = U.F.corpi.filter((q) => q !== b); U.F.coppie = U.F.coppie.filter((q) => q[0] !== b && q[2] !== b); U.auto_ = U.auto_.filter((q) => q !== a); U.S.remove(a.M.group); if (a.dmg) a.dmg.dispose(); const [k, col] = MEZZI[this.nome]; this.a = U.macchina(k, x - X0, z, Math.atan2(f[0], f[1]), 0, col); this.prendi(); }
  // dopo il passo delle auto, prima dei corpi: chi si sveglia, chi viene investito
  prima(dt) {
    const U = this.U, k = this.a.car; if (this.rotola > 0 && (this.rotola -= dt) <= 0 && this.a.moto) this.a.moto.b.mu = this.a.moto.b.mu0; if (this.auts) this.traffico(dt); for (const o of U.ogg) if (o.b.fermo) for (const a of U.auto_) { const q = a.car; if (q && (q.speed > 0.3 || q.rib) && Math.abs(q.x - o.b.p[0]) < 4.5 && Math.abs(q.z - o.b.p[2]) < 4.5) { o.b.fermo = false; o.b.quieto = 0; } }
    { const m = this.a.moto && this.a.moto.b, r = U.r, P = []; if (m && !m.fermo) P.push(m.p); if (r && !r.fermo) P.push(r.centro); if (P.length) for (const o of U.ogg) if (o.b.fermo && P.some((p) => Math.hypot(p[0] - o.b.p[0], p[2] - o.b.p[2]) < 1.6)) { o.b.fermo = false; o.b.quieto = 0; } }
    if (k) { this.v0 = [Math.sin(k.yaw) * k.u + Math.cos(k.yaw) * k.v, Math.cos(k.yaw) * k.u - Math.sin(k.yaw) * k.v]; if (this.due) this.maxPie = Math.max(this.maxPie * (1 - dt * 0.05), Math.abs(k.lean)); }
    if (this.due && k && k.whLoop) { k.whLoop = false; this.cade([0, 0]); }
    const p = this.ped; if (p && !p.w.lancio && k) { const dx = p.w.x - k.x, dz = p.w.z - k.z, s = Math.sin(k.yaw), c = Math.cos(k.yaw), av = dx * s + dz * c, la = dx * c - dz * s, vp = Math.hypot(k.u, k.v); if (Math.abs(av) < this.a.v.L / 2 + 0.25 && Math.abs(la) < this.a.v.W / (this.due ? 1 : 2) + 0.25 && vp > 2) { U.altri.push({ c: p, r: travolto(U.F, PERSONA.D, p.h.body(), p.w) }); U.urto(vp * 0.6); if (this.due && vp > 7) this.cade([-this.v0[0] * 0.3, -this.v0[1] * 0.3]); } }
  }
  // dopo i corpi: quello che si è colpito restituisce la spinta all'auto
  dopo() { const a = this.a, k = a.car, o = a.ob; if (!k || !o) return; const dx = o.vx - o.ix, dz = o.vz - o.iz, l = Math.hypot(dx, dz); if (l < 1e-4 || k.rib) return; const q = Math.min(1, 2 / l), s = Math.sin(k.yaw), c = Math.cos(k.yaw); const u = k.u + (dx * s + dz * c) * q; k.u = u * k.u < 0 ? 0 : u; k.v += clamp((dx * c - dz * s) * q, -0.5, 0.5); }   // un oggetto rallenta, non manda indietro
  evento(a, e) { if (this.auts && e.v > 1.5) { const q = this.tr.find((t) => t.a === a); if (q) q.giu = 1; } if (a !== this.a || !this.due || this.caduto) return; if ((e.t === 'hit' || e.t === 'auto') && e.v > CADUTA) this.cade([(e.nx || 0) * e.v, (e.nz || 0) * e.v]); }
  // giù dalla moto: lei cade da sola, chi guidava continua dove stava andando
  cade(dv) {
    if (this.caduto) return; this.caduto = true; const U = this.U, a = this.a, k = a.car, c = U.chi[0], w = c.w, P = a.v.P, V = this.vp || [0, 0], l = -k.lean, q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), k.yaw).multiply(qd.setFromAxisAngle(vd.set(1, 0, 0), (k.stp || 0) - k.wh)).multiply(qd.setFromAxisAngle(vd.set(0, 0, 1), l));
    this.posa(0); a.moto = { b: motoLibera(U.F, { x: k.x, y: k.y, z: k.z, yaw: k.yaw, v: [V[0], Math.max(0, k.vy || 0), V[1]], piega: l, m: a.v.m - 75, L: P.L, W: P.W, r: P.wr }) }; a.car = null; U.F.ostacoli = U.F.ostacoli.filter((o) => o !== a.ob); a.ob = null;
    // ribaltandosi, moto e pilota continuano a girare attorno alla ruota che era a terra, partendo da come stanno
    const b = a.moto.b, om = (k.stp > 0 ? k.stpV : 0) - (k.wh > 0 ? k.whV : 0), su = k.wh > 0.1 || k.stp > 0.1, s = Math.sin(k.yaw), h = Math.cos(k.yaw), br = k.wh > 0.1 ? -k.S.b : k.S.a, vel = (x, y, z) => { const rx = x - k.x - s * br, ry = y - k.y, rz = z - k.z - h * br, av = rx * s + rz * h; return [V[0] + om * ry * s, -om * av, V[1] + om * ry * h]; };
    if (su) { const g = a.M.group; b.q = g.quaternion.toArray(); vd.set(0, b.c, 0).applyQuaternion(g.quaternion).add(g.position); b.p = vd.toArray(); let giu = 0; for (const o of b.S) giu = Math.min(giu, b.p[1] - k.y + vd.set(...o.o).applyQuaternion(g.quaternion).y - o.r); b.p[1] -= giu;   /* le gomme appoggiate, non dentro l'asfalto: verrebbero sparate fuori */ b.v = vel(...b.p); b.w = [b.w[0] * 0.5 + h * om, b.w[1], b.w[2] * 0.5 - s * om]; if (k.wh > 0.1) { b.mu0 = b.mu; b.mu = 0.03; this.rotola = 0.5; } }   // all'indietro: la ruota dietro rotola ancora, non frena la moto
    const vc = su ? vel(w.x, w.y + 0.75 * Math.cos(k.wh + (k.stp || 0)), w.z) : [V[0], Math.max(0, k.vy || 0), V[1]];
    this.moto.off(); w.clip = null; w.a = k.yaw; const r = disarciona(U.F, PERSONA.D, c.h.body(), w, vc, [dv[0], 0, dv[1]], { moto: b, q: q.toArray(), ...(su ? { su: 0.2, giro: om } : {}) }); for (const o of U.ogg) { const g = o.b.S.reduce((x, y) => (y.r > x.r ? y : x)); for (const t of a.moto.b.S) if (t.r > 0.09) U.F.coppie.push([a.moto.b, t, o.b, g, { v: false }]); for (const n of ['sp3', 'hips']) U.F.coppie.push([r.p[n], r.p[n].S[0], o.b, g, { v: false }]); }   // moto e pilota spostano gli oggetti che trovano
    c.h.group.rotation.set(0, k.yaw, 0);   // l'inclinazione della moto adesso è nel corpo: tenerla anche qui la raddoppierebbe
    U.pil = c; U.mis.volo = U.mis.alto = U.mis.testa = U.mis.indietro = 0; U.stacca(r); U.fuoco = null;
  }
  // il pilota sulla sella, piegato col mezzo
  posa(dt) {
    const a = this.a, k = a.car, c = this.U.chi[0]; if (!this.due || !k || this.caduto) return; const g = a.M.group, z = /scooter|vintage|maxi/.test(a.v.P.k) ? -0.28 : -0.25; if (dt) { this.moto.ride(dt, k, this.inp.thr, this.Q, a.v.P, z); c.w.speed = 0; c.h.pose(c.w, dt); }
    g.updateMatrixWorld(true); vd.set(0, 0, z).applyMatrix4(g.matrixWorld); c.w.x = vd.x; c.w.y = vd.y; c.w.z = vd.z; c.w.a = k.yaw; c.h.group.position.copy(vd); c.h.group.quaternion.copy(g.quaternion);
  }
  // chiamato da Urti.disegna: impennata e piega del due ruote
  piega(a, g) {
    const k = a.car, w = k.wh, q = k.stp || 0, f = Math.sin(k.yaw), h = Math.cos(k.yaw), gira = (b, an) => { g.position.x += f * b * (1 - Math.cos(an)) * -1; g.position.z += h * b * (1 - Math.cos(an)) * -1; g.position.y += Math.abs(b * Math.sin(an)) + k.S.r * (1 - Math.cos(an)); g.rotateX(-an); };
    if (w > 0.001) gira(k.S.b, w); else if (q > 0.001) gira(-k.S.a, -q);   // perno sulla ruota dietro, o su quella davanti
    // la gomma è tonda: piegata si appoggia sul fianco, e il punto d'appoggio resta a terra
    const l = clamp(k.lean, -1.3, 1.3), t = a.gomma || (a.gomma = this.gomma(a.M)); g.rotateZ(-l + (this.moto && a === this.a ? this.moto.tilt : 0)); g.position.y += t * (1 - Math.cos(l)) - 0.018;
  }
  gomma(M) { let t = 0.05; for (const w of M.wheels) { const G = w.spin.geometry; if (!G) continue; G.computeBoundingBox(); const p = G.attributes.position, R = G.boundingBox.max.y; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getY(i), p.getZ(i)) > R * 0.86) t = Math.max(t, Math.abs(p.getX(i))); } return Math.min(t, 0.12); }
  fine(dt) { this.posa(dt); const k = this.a.car; if (k) this.vp = [Math.sin(k.yaw) * k.u + Math.cos(k.yaw) * k.v, Math.cos(k.yaw) * k.u - Math.sin(k.yaw) * k.v]; for (const o of this.U.ogg) if (!o.b.fermo) { o.m.position.set(...o.b.p); o.m.quaternion.set(...o.b.q); } if (this.ped) this.ped.posa(dt); }
}
