// I velivoli nel gioco (gt59): dove stanno, come ci si sale e si scende, cosa succede quando si vola, ci si schianta o ci si lancia.
// main.js passa quello che serve (C) e chiama pochi agganci; il volo è in js/volo.js, i modelli in js/aerei.js, la camera in
// js/volocam.js, i suoni in js/voloaudio.js, il paracadute in js/para.js, il mondo dall'alto in js/quota.js.
import * as THREE from 'three';
import { VEHICLES, VEH, AIR_VEH } from './vehicles.js?v=gt59';
import { airGeo, airDiscMats, aloni, POSTI } from './aerei.js?v=gt59';
import { carMaterial, freeCarMat, GLASS } from './models.js?v=gt59';
import { VOLO, abbandona, startAir } from './volo.js?v=gt59';
import { CameraVolo } from './volocam.js?v=gt59';
import { VoloAudio } from './voloaudio.js?v=gt59';
import { Paracadute, PARA, tetto, posaSuTetto } from './para.js?v=gt59';
import { Quota } from './quota.js?v=gt59';
import { comandiVolo, azzeraVolo } from './volocmd.js?v=gt59';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;
export const isAir = (veh) => !!VEHICLES[veh].volo;            // vola (con l'idrovolante)
export const isTerra = (veh) => !!VEHICLES[veh].air;           // vola e sta a terra, su ruote o pattini

// posti provvisori finché manca data/piste.json: lo spiazzo di Luceto, prima del ponte, e la piazzola accanto
const FINTI = { campi: [{ id: 'prova', nome: 'Campo di volo', pista: [], posti: [['rondine', -650, -150], ['saetta', -650, -168], ['gabbiano', -648, -190], ['falco', -648, -214]].map(([k, x, z]) => ({ k, x, z, yaw: 0 })), eliporti: [{ x: -628, z: -150, r: 7, k: 'libellula' }, { x: -628, z: -175, r: 8, k: 'calabrone' }] }] };
const VISTA = 1500, VICINO = 150, FINO = 42;   // metri: si vede il modello semplice, c'è quello vero (solido, ci si sale), si vede quello vero

const CR = new THREE.Raycaster(), CM = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));   // per camPiedi
CM.matrixAutoUpdate = CM.matrixWorldAutoUpdate = false;   // la posa è quella del velivolo in esame
export class Velivoli {
  // C: { scene, world, car, hero, camera, camPos, camLook, sun, QUAL, ST, G, K, touch, OPT, LEFT, isTouch, help, flash, audio, now(), vehModel, parkAt, dropLeft, placeLeft, dmgOf, hurtHero, explode, camBlocked, piste }
  constructor(C) {
    this.C = C; const w = C.world; this.cam = new CameraVolo(w, C.camera, C.camBlocked); this.son = new VoloAudio(C.audio); this.para = new Paracadute(C.scene); this.q = new Quota(w, C.scene, C.camera, C.sun, C.QUAL);
    w.bounds = [w.x0, w.z0, w.x0 + w.ntx * w.TILE, w.z0 + w.ntz * w.TILE]; w.sodo = (x, z) => this.sodo(x, z); w.farHit = (x, y, z) => this.q.farHit(x, y, z); w.altoLontano = (x, z, r) => this.q.cimaLontana(x, z, r);
    w.caviNear = (x, z, r) => { const L = []; for (const o of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const t = w.tileAt(x + o[0], z + o[1]); if (t && t.cavi && !L.includes(t.cavi)) L.push(t.cavi); } return L.length ? L.flat() : null; };
    this.campi = (C.piste && C.piste.campi) || FINTI.campi; w.piste = this.campi.flatMap((c) => c.pista || []); this.posti = []; this.sparsi = new Map(); this.t = 0; this.lt = 0; this.sali_ = null; this.sg = { x: 1e9, z: 1e9, v: 0 }; this.avv = 0; this.hMax = 0; this.durata = 0; this.voloT = 0; this.wasFly = false; this.persi = [];
    for (const c of this.campi) for (const p of [...(c.posti || []), ...(c.eliporti || [])]) { const k = p.k && AIR_VEH[p.k]; if (k === undefined || VEH[k] === undefined) continue; this.posti.push({ x: p.x, z: p.z, y: p.y, yaw: p.yaw || 0, veh: VEH[k], c, M: null, o: null, lo: null, taken: false }); }
    // stessa macchina in più posti: tinte diverse, sempre le stesse
    const TINTE = [null, 0x2c7a4b, 0xd9822b, 0x7a3b8c], n = {}; for (const p of this.posti) { const v = VEHICLES[p.veh], i = (n[p.veh] = (n[p.veh] ?? -1) + 1); p.col = (i && TINTE[i % 4]) || v.col0; }
    // materiali che si vedono solo volando (dischi delle eliche, fiamma, vela): in scena da subito, piccoli e trasparenti di fatto, così gli shader sono pronti
    this.para.prepara(); this.warm = new THREE.Group(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(9).fill(0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(0), 4)); for (const m of airDiscMats()) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; this.warm.add(q); } { const q = aloni([[0, -99, 0, '#fff']], 'prova'); q.visible = true; q.frustumCulled = false; this.warm.add(q); } C.scene.add(this.warm);
  }
  // ---------- modello guidabile: quello di main (vehModel) con le luci e le parti mobili del velivolo
  static vesti(M, D) {
    const H = POSTI[VEHICLES[M.veh].P.k]; return Object.assign(M, { rig: D.rig, eye: [H.z + 0.15, H.seat + 0.72], occhio: { x: H.x, y: H.seat + (H.occ || 0.72), z: H.z + 0.16 }, siren: () => {}, lamps: () => {}, nt: 0, night: (k) => { M.nt = k; } });
  }
  sodo(x, z) {   // 0 asfalto, 1 erba di pista, 2 campo; si ricorda per qualche metro (lo chiede la fisica a ogni passo)
    const s = this.sg; if (Math.abs(x - s.x) + Math.abs(z - s.z) < 3) return s.v; s.x = x; s.z = z;
    for (const c of this.campi) { for (const p of c.pista || []) { const dx = p.bx - p.ax, dz = p.bz - p.az, L = Math.hypot(dx, dz) || 1, t = ((x - p.ax) * dx + (z - p.az) * dz) / L, d = Math.abs((x - p.ax) * dz - (z - p.az) * dx) / L; if (t > -12 && t < L + 12 && d < p.w / 2 + 2) return (s.v = p.tipo === 'erba' ? 1 : 0); }
      for (const p of [...(c.posti || []), ...(c.eliporti || [])]) if (Math.hypot(x - p.x, z - p.z) < 26) return (s.v = 0); }
    const r = this.C.world.nearestRoad(x, z, 14); return (s.v = r && Math.hypot(r.x - x, r.z - z) < (r.hw || 3) + 1.5 ? 0 : 2);
  }
  // ---------- velivoli fermi ai loro posti: da lontano un modello semplice (due disegni), da vicino quello vero, che è un veicolo lasciato (LEFT)
  libero(p) {   // nessuno sopra (il mio, uno lasciato)
    const { car, LEFT } = this.C, N = this.C.now(); if (!N.gone && Math.hypot(car.x - p.x, car.z - p.z) < 11) return false; return !LEFT.some((o) => o !== p.o && Math.hypot(o.x - p.x, o.z - p.z) < 9);
  }
  vivo(M) { const N = this.C.now(); return M && ((N === M && !N.dead && !N.gone) || this.C.LEFT.some((o) => o.M === M && !o.wreck)); }
  semplice(p, on) {
    if (on && !p.lo) { const g = airGeo(VEHICLES[p.veh].P.k, false), m = carMaterial(); m.userData.u.uPaint.value.setHex(p.col); m.userData.u.uShell.value = 1; p.lo = new THREE.Mesh(g, g.groups.length ? [m, GLASS] : m); p.lo.castShadow = false; p.lo.userData.m = m; this.C.scene.add(p.lo); }
    if (!on && p.lo) { this.C.scene.remove(p.lo); freeCarMat(p.lo.userData.m); p.lo = null; }
    if (p.lo) { const V = VOLO[VEHICLES[p.veh].volo]; p.lo.position.set(p.x, p.gy + 0.02, p.z); p.lo.rotation.set(-(V.ta || 0), p.yaw, 0, 'YXZ'); }
  }
  aiPosti() {
    const { camPos, world, LEFT, C = this.C } = this.C, S = this.C, vista = world.keepR || camPos.y > 80 ? VISTA : 600;   // keepR: si vola. Da terra, dietro case e alberi, bastano i vicini
    for (const p of this.posti) {
      const d = Math.hypot(camPos.x - p.x, camPos.z - p.z), dv = Math.hypot(d, camPos.y - (p.y || 0));
      if (p.taken) {   // preso: ne torna uno quando quello non c'è più, o è lontano da tutto e abbandonato; mai sotto gli occhi
        const o = LEFT.find((q) => q.M === p.M); if (o && !o.wreck && Math.hypot(o.x - camPos.x, o.z - camPos.z) > 1400 && !o.casa) S.dropLeft(o);
        if (this.vivo(p.M) || d < 450 || !this.libero(p)) continue; p.taken = false; p.M = null;
      }
      if (p.o && !LEFT.includes(p.o)) { p.o = null; if (p.M && !this.vivo(p.M)) p.M = null; }
      if (p.o && (p.o.wreck || Math.hypot(p.o.x - p.x, p.o.z - p.z) > 3)) { p.o.home = false; p.o.posto = null; p.o.M.group.visible = true; p.o = null; p.taken = true; this.semplice(p, false); continue; }   // scoppiato o spinto via
      const near = d < VICINO && !!world.tileAt(p.x, p.z); p.gy = near || p.y === undefined ? world.surfaceAt(p.x, p.z, (p.y ?? 1e9 - 2) + 1.5) : p.y;
      if (near && !p.o && this.libero(p)) {
        const M = S.vehModel(p.veh, p.col); M.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); S.scene.add(M.group); const o = S.parkAt(M, p.x, p.gy, p.z, p.yaw); o.mine = false; o.home = true; o.posto = p; world.dyn.push(...o.coll); LEFT.push(o); S.placeLeft(o); p.o = o; p.M = M; this.fermo(M);
        // chi era a piedi proprio lì (una partita salvata sul posto, un teletrasporto) si ritrova di fianco, non dentro la fusoliera
        const h = S.hero; if (S.ST.mode === 'foot' && Math.abs(h.y - p.gy) < 3) for (const c of o.coll) if (Math.hypot(h.x - c.c[0], h.z - c.c[1]) < c.c[2] + 0.4) { const cx = Math.cos(p.yaw), sx = -Math.sin(p.yaw), q = (h.x - p.x) * cx + (h.z - p.z) * sx, k = (q < 0 ? -1 : 1) * (Math.max(...o.coll.map((e) => e.c[2])) + 0.7) - q; h.x += cx * k; h.z += sx * k; break; }
      } else if (!near && d > VICINO + 40 && p.o) { S.dropLeft(p.o); p.o = null; p.M = null; }
      const fine = p.o && dv < (p.fine ? FINO + 12 : FINO); p.fine = !!fine; if (p.o) { p.o.M.group.visible = fine; }
      this.semplice(p, !fine && dv < vista && (p.o || this.libero(p)));
    }
    // fuori dai posti (l'Albatro all'ormeggio, uno lasciato in giro) lo stesso scambio: quello vero sono dodici disegni, e si facevano anche a due chilometri
    for (const o of LEFT) {
      if (!o.M.rig || o.posto || o.wreck) continue; let p = this.sparsi.get(o); if (!p) this.sparsi.set(o, p = { veh: o.M.veh, col: o.M.color, x: 0, gy: 0, z: 0, yaw: 0 });
      const q = o.M.group, dv = Math.hypot(camPos.x - o.x, camPos.y - o.y, camPos.z - o.z); q.visible = p.fine = dv < (p.fine === false ? 80 : 95); this.semplice(p, !p.fine && dv < VISTA); if (p.lo) { p.lo.position.copy(q.position); p.lo.quaternion.copy(q.quaternion); }
    }
    for (const [o, p] of this.sparsi) if (o.posto || o.wreck || !LEFT.includes(o)) { this.semplice(p, false); o.M.group.visible = true; this.sparsi.delete(o); }
  }
  // la camera a piedi non attraversa i velivoli fermi: di serie sta due metri e mezzo più su dei piedi, cioè dentro l'ala o la fusoliera di chi si ha
  // accanto. Raggio dalla testa alla camera sul modello semplice (poco più di mille triangoli): la parte di strada libera, 0..1 (gt59)
  camPiedi(ax, ay, az, bx, by, bz) {
    const D = Math.hypot(bx - ax, by - ay, bz - az), N = this.C.now(); if (D < 0.05) return 1; let b = D + 0.3;
    const prova = (M, x, z) => {
      const v = VEHICLES[M.veh]; if (!v.volo || !M.group || Math.hypot(x - ax, z - az) > 10 + D) return;
      const g = airGeo(v.P.k, false), H = []; if (!g.boundingBox) g.computeBoundingBox(); CM.geometry = g; CM.matrixWorld.copy(M.group.matrixWorld);
      CR.ray.origin.set(ax, ay, az); const tocca = (x, y, z, far) => { H.length = 0; CR.ray.direction.set(x, y, z); CR.far = far; CM.raycast(CR, H); return H.length; };
      if (!tocca((bx - ax) / D, (by - ay) / D, (bz - az) / D, b)) return; let t = b;
      for (const h of H) if (h.distance < t && !(v.heli && CM.worldToLocal(h.point).y > g.boundingBox.max.y - 0.25)) t = h.distance;   // le pale del rotore no: sono sottili e la camera ci salterebbe attorno
      if (t < b && tocca(0, 1, 0, 3) && tocca(0, -1, 0, 2)) this.immerso = true; b = t;   // testa dentro un'ala bassa o un motore (non sono solidi)
    };
    if (!N.gone) prova(N, this.C.car.x, this.C.car.z); for (const o of this.C.LEFT) prova(o.M, o.x, o.z);
    return b > D + 0.29 ? 1 : Math.max(0.1, (b - 0.3) / D);
  }
  // sposta la camera a piedi: se all'altezza solita c'è di mezzo un'ala si abbassa alle spalle, se no si accosta. p = { x, y, z } da correggere
  camLibera(ax, ay, az, p) {
    this.immerso = false; let k = this.camPiedi(ax, ay, az, p.x, p.y, p.z); if (k === 1) return;
    if (this.immerso) { ay -= 0.75; p.y = ay; k = Math.max(0.3, this.camPiedi(ax, ay, az, p.x, p.y, p.z)); }   // si guarda da sotto l'ala, all'altezza della vita
    else { const y = Math.min(p.y, ay - 0.25), q = k < 0.85 ? this.camPiedi(ax, ay, az, p.x, y, p.z) : 0; if (q > k + 0.05) { k = q; p.y = y; } }
    p.x = ax + (p.x - ax) * k; p.y = ay + (p.y - ay) * k; p.z = az + (p.z - az) * k;
  }
  fermo(M) { if (M.rig) { M.rig.update(0.001, { rpm: 0, A: null, open: 0 }); M.rig.lights(false, false); } }
  preso(o) { const p = o.posto; if (!p) return; o.home = false; o.posto = null; p.o = null; p.taken = true; p.M = o.M; o.M.group.visible = true; p.fine = false; this.semplice(p, false); const G = this.C.G; G.st.planes = (G.st.planes || 0) + 1; }
  // modello fermo a terra: il pendio e, per chi ha il ruotino di coda, il muso alto. Lo chiama placeLeft
  posa(o) {
    const w = this.C.world, P = VOLO[VEHICLES[o.M.veh].volo], fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), h = (a, b) => w.surfaceAt(o.x + fx * a + fz * b, o.z + fz * a - fx * b, o.y + 0.8), a = P.wb / 2, b = P.tr / 2, F = h(a, 0), B = h(-a, 0), L = h(0, b), R = h(0, -b);
    o.y = (F + B + L + R) / 4; o.M.group.position.set(o.x, o.y + 0.02, o.z); o.M.group.rotation.set(-Math.atan2(F - B, 2 * a) - (P.ta || 0), o.yaw, Math.atan2(L - R, 2 * b), 'YXZ'); for (const c of o.coll) { c.c[0] = o.x + fx * c.q; c.c[1] = o.z + fz * c.q; c.y0 = o.y; }
  }
  // ---------- salire e scendere: si apre il tettuccio (o la porta), un attimo, e si è dentro. fatto(): quando è ora
  passa(M, h, fatto) { if (this.sali_) return; this.sali_ = { M, t: 0, fatto, h }; if (M.rig) M.aperto = 1; this.C.audio.thud(0.5); }
  get occupato() { return !!this.sali_; }
  smetti() { this.para.via(); if (this.sali_) { this.sali_.M.aperto = 0; this.sali_ = null; } }   // morte, teletrasporto: niente vela e niente salita o discesa a metà
  // ---------- comandi, camera, giornale di bordo
  vola() { const N = this.C.now(); return this.C.ST.mode === 'car' && !!this.C.car.S.volo && !N.dead; }
  input(dt, inp, pad) {
    const { car, K, touch, OPT } = this.C; if (car.A) car.A.free = OPT.volo === 'libero'; comandiVolo(dt, inp, { K, touch, pad, car, inverti: OPT.volY === 'inv', tilt: null });
    if (this.sali_) { inp.thr = inp.brk = inp.pitch = inp.roll = inp.yaw = 0; }
  }
  camera(dt) {   // true: la camera di questo fotogramma l'ha fatta il volo
    const { car, ST, camPos, camLook, hero } = this.C, st = { cam: ST.cam, look: ST.look, yaw: ST.camYaw, pitch: ST.camPitch };
    if (this.para.on) { if (this.camK !== 'para') { this.camK = 'para'; this.cam.fresh = true; } st.yaw = this.gira || 0; st.pitch = 0.18 + (this.alza || 0); this.cam.para(dt, hero, this.para.open, st, camPos, camLook); return true; }
    if (!this.vola()) { if (this.camK) { this.camK = null; this.cam.reset(); } return false; }
    if (this.camK !== 'volo') { this.camK = 'volo'; this.cam.reset(); }
    // la visuale girata col dito torna da sola dietro; toccando i comandi, subito
    if (ST.lookT > 0) ST.lookT -= dt; else { const k = Math.max(0, 1 - dt * 2.6); ST.camYaw *= k; ST.camPitch = 0.18 + (ST.camPitch - 0.18) * k; }
    this.cam.update(dt, car, st, camPos, camLook, this.C.now().occhio || { x: 0, y: 1.8, z: 0.3 }); return true;
  }
  // ogni fotogramma, dopo la fisica: parti mobili, posti, statistiche, mondo dall'alto, suoni
  update(dt) {
    const S = this.C, { car, ST, G, world, LEFT, hero, camPos } = S, N = S.now(), v = car.S.volo, here = this.vola(); this.t += dt;
    if (this.warm && this.t > 6) { S.scene.remove(this.warm); this.warm = null; }
    if ((this.lt -= dt) <= 0) { this.lt = 0.5; this.aiPosti(); if (S.tilt) S.tilt(here); }   // in volo servono due assi: chi in auto sterza inclinando il telefono qui ha la levetta come tutti
    if (this.sali_) { const q = this.sali_; q.t += dt; if (hero && ST.mode === 'foot') hero.stun = Math.max(hero.stun, 0.12); if (q.t > 0.75) { this.sali_ = null; q.M.aperto = 0; q.fatto(); } }
    // le parti mobili: il mio e quelli lasciati da poco (l'elica si ferma, il tettuccio si chiude)
    if (N.rig) { const A = car.A, P = VOLO[VEHICLES[N.veh].volo], r = A ? (P.heli ? A.spool : clamp((car.rpm - car.S.idle * 0.2) / (car.S.redline - car.S.idle * 0.2), 0, 1)) : 0; N.rpm = N.dead ? 0 : r; N.rig.update(dt, { rpm: N.rpm, A, open: N.aperto || 0, fly: car.fly }); N.rig.lights(N.nt > 0.3 && !N.dead, r > 0.05 && !N.dead); if (N.dead) this.spegni(N); }
    for (const o of LEFT) { const M = o.M; if (!M.rig || o.home) continue; if (o.wreck) { this.spegni(M); continue; } if ((M.rpm || 0) > 0.004 || M.aperto || M.rig.open > 0.02) { M.rpm = Math.max(0, (M.rpm || 0) - dt * 0.16); M.rig.update(dt, { rpm: M.rpm, A: null, open: M.aperto || 0 }); M.rig.lights(false, M.rpm > 0.05); } }
    // in volo: quota, durata, consigli
    if (here && car.fly) {
      const A = car.A, d = Math.hypot(...A.V) * dt; this.voloT += dt; if (A.flying > 1) { G.st.flyKm = (G.st.flyKm || 0) + d / 1000; G.st.flyT = (G.st.flyT || 0) + dt; G.st.flyH = Math.max(G.st.flyH || 0, car.y); G.st.flyV = Math.max(G.st.flyV || 0, car.kmh); }
      if (A.ik > 0.6) { if (!this.inAsse) { this.inAsse = true; S.flash('In asse con la pista'); } } else if (!A.inv) this.inAsse = false;
      if (this.voloT > 4) this.dritte(v, A); if (this.voloT > 22 && car.y - world.groundAt(car.x, car.z) > PARA.minH) S.help.tip('paraV', S.isTouch ? 'Sopra i ' + PARA.minH + ' metri ti puoi lanciare col paracadute: tocca due volte LANCIO.' : 'Sopra i ' + PARA.minH + ' metri ti puoi lanciare col paracadute: premi F due volte.', 9, { ok: () => this.vola() && car.fly });
    } else if (!car.fly) this.voloT = 0;
    // affonda: dopo un attimo si è fuori a nuotare, e il velivolo sparisce sul fondo
    if (N.dead && !N.gone && v && v.float && !car.fly && !car.sink && car.y < 1 && world.groundAt(car.x, car.z) < -0.35) car.sink = 0.01;   // l'idrovolante scoppiato in volo e caduto in mare
    if (car.S.volo && car.sink) { if (ST.mode === 'car' && car.sink > 3.2 && !N.dead) S.fuori(); if (car.sink > 10 && !N.gone && ST.mode === 'foot') { N.gone = true; N.dead = true; S.scene.remove(N.group); car.u = car.v = car.r = 0; } }
    // il mondo: da lassù e in corsa
    const p = this.para.on, on = (here && (car.fly || Math.abs(car.u) > 30)) || p, V = here ? car.A.V : [this.para.vx || 0, 0, this.para.vz || 0]; this.q.update(dt, on ? { on, x: p ? hero.x : car.x, y: p ? hero.y : car.y, z: p ? hero.z : car.z, vx: V[0], vz: V[2], interno: here && ST.cam === 2 } : { on: false });
    this.para.update(dt); if (!p && ST.mode === 'foot' && world.tetti && world.tetti.length && !world.tetti.some((r) => hero.x > r.bb[0] - 60 && hero.x < r.bb[2] + 60 && hero.z > r.bb[1] - 60 && hero.z < r.bb[3] + 60)) world.tetti.length = 0;
    // un elicottero posato su un tetto: il tetto diventa un piano su cui si cammina
    if (here && car.A.roof && !car.fly) posaSuTetto(world, car.A.roof);
    let ode = 0; if (v && !N.gone && !N.dead) { const dx = Math.hypot(camPos.x - car.x, camPos.y - car.y, camPos.z - car.z); ode = here ? 1 : car.fly || (N.rpm || 0) > 0.05 ? clamp(1 - dx / 700, 0, 1) ** 2 : 0; } this.son.update(dt, car, ST.paused ? 0 : ode, ST.cam === 2 && here);
  }
  spegni(M) { if (M.spento) return; M.spento = true; const L = M.rig; if (L.fl) L.fl.visible = false; if (L.al) L.al.visible = false; for (const q of Object.values(L.M)) if (q.userData.disc) { q.userData.disc.visible = false; q.visible = true; } }
  dritte(v, A) {   // consigli la prima volta, uno per volta
    const { help, isTouch, OPT } = this.C, q = { ok: () => this.vola() && this.C.car.fly };
    const dove = v.float ? 'mare aperto' : 'l\'inizio della pista', asse = OPT.volo === 'libero' || v.float ? '' : ' Se tieni ferma la levetta, davanti alla pista si mette in asse da sé.';
    if (A.stall > 0.6 && !v.heli) help.tip('stallo', 'Stallo: vai troppo piano e le ali non reggono. Abbassa il muso e dai manetta, poi richiama piano.', 8, { ...q, first: true });
    if (v.jet) help.tip('volo3', 'Caccia: a manetta tutta avanti si accende il postbruciatore. Per atterrare togli manetta per tempo, il carrello esce da solo sotto i 400 all\'ora; toccata terra, ' + (isTouch ? 'FRENO' : 'Spazio') + ' apre il paracadute freno.', 10, q);
    else if (v.heli) help.tip('volo2', isTouch ? 'Lascia SU e GIÙ e l\'elicottero resta alla sua quota. Avanti con la levetta corre' + (OPT.volo === 'libero' ? '' : ', di lato gira') + '; si posa quasi ovunque, anche sui tetti piani.' : 'Lascia Maiusc e Spazio e l\'elicottero resta alla sua quota. W corre avanti, ' + (OPT.volo === 'libero' ? 'A e D spostano di lato, Q ed E girano' : 'A e D girano, Q ed E spostano di lato') + '; si posa quasi ovunque, anche sui tetti piani.', 10, q);
    else help.tip('volo1', isTouch ? 'Per atterrare: FRENO fin quasi al minimo, muso verso ' + dove + ', e lascia che scenda. In fondo si raddrizza da solo; toccato, FRENO.' + asse : 'Per atterrare: Spazio fin quasi al minimo, muso verso ' + dove + ', e lascia che scenda. In fondo si raddrizza da solo; toccato, Spazio frena.' + asse, 10, q);
  }
  benvenuto(veh) {   // appena saliti
    const v = VEHICLES[veh], { help, isTouch, car, OPT } = this.C; azzeraVolo(); this.q.lontani(); if (this.C.tilt) this.C.tilt(true); const subito = { first: true, ok: () => this.vola() && !!car.S.volo.heli === !!v.heli };   // prima degli altri consigli in coda, e solo finché si è a bordo
    if (car.A) car.A.solo = false;   // uno lasciato in volo e atterrato da sé: di nuovo ai comandi
    if (v.heli) help.tip('eli', isTouch ? 'Elicottero: tieni SU, il rotore va a regime e si sale; GIÙ scende. La levetta sinistra lo porta avanti e indietro' + (OPT.volo === 'libero' ? ' e di lato; i due pulsanti TIMONE lo girano.' : ' e lo gira; i due pulsanti DI LATO lo spostano di fianco.') : 'Elicottero: tieni Maiusc (o W), il rotore va a regime e si sale; Spazio scende. W e S avanti e indietro, ' + (OPT.volo === 'libero' ? 'A e D di lato, Q ed E girano.' : 'A e D girano, Q ed E di lato.'), 11, subito);
    else help.tip(v.air ? 'aereo2' : 'idro2', isTouch ? (v.air ? 'Aereo' : 'Idrovolante') + ': GAS alza la manetta e resta dov\'è, FRENO la abbassa. Levetta sinistra: di lato inclina, ' + (OPT.volY === 'inv' ? 'spinta in su' : 'tirata giù') + ' alza il muso. Dai tutta manetta sulla pista' + (v.air ? '' : ' o in mare aperto') + ' e si stacca da solo.' : (v.air ? 'Aereo' : 'Idrovolante') + ': Maiusc (o W a terra) alza la manetta, Spazio la abbassa. ' + (OPT.volY === 'inv' ? 'Freccia su (W) alza il muso, giù (S) lo abbassa,' : 'Freccia giù (S) alza il muso, su (W) lo abbassa,') + ' A e D inclinano, Q ed E timone. Tutta manetta' + (v.air ? ' sulla pista' : ' in mare aperto') + ' e si stacca da solo.', 12, subito);
  }
  // ---------- eventi del volo (car.events): true se è tutto fatto qui
  evento(e) {
    const S = this.C, { car, flash, audio, G, ST, hero, world } = S, N = S.now(), mio = ST.mode === 'car';
    if (!car.S.volo) return false;
    if (e.t === 'takeoff') { if (!e.fall && mio) { flash('Decollo!'); G.st.flights = (G.st.flights || 0) + 1; } return true; }
    if (e.t === 'splashdown') { if (mio) { flash('Ammarato'); G.st.lands = (G.st.lands || 0) + 1; } audio.thud(1.6); return true; }
    if (e.t === 'land') { audio.thud(Math.min(2.5, 0.5 + e.v * 0.5)); if (mio && !e.soft && this.voloT > 3) { G.st.lands = (G.st.lands || 0) + 1; flash(e.v < 0.9 ? 'Atterraggio perfetto' : e.v < 2.2 ? 'Buon atterraggio' : 'Atterrato'); } return true; }
    if (e.t === 'duro') { audio.thud(3); if (!N.dead) S.dmgOf(N).hp -= (e.r ? 22 : 45) * Math.max(0.5, e.v - 3) ** 1.35; if (mio && this.t - this.avv > 2) { this.avv = this.t; flash(e.r ? 'Terreno troppo molle per questo aereo' : 'Atterraggio duro'); } return true; }
    if (e.t === 'bordo') { if (mio) flash('Confine della zona: si torna indietro'); return true; }
    if (e.t === 'paracadute') { if (mio) flash('Paracadute freno'); audio.whoosh && audio.whoosh(0.8); return true; }
    if (e.t === 'sgancio') return true;
    if (e.t === 'passo') { if (mio) flash(e.corta ? 'Pista troppo corta da qui: arriva in fondo e girati' : 'Mettiti in asse sulla pista: poi parte a tutta'); return true; }
    if (e.t === 'crash') {
      if (N.dead) return true; const soft = e.soft;
      if (soft && e.how === 'mare') { audio.splash ? audio.splash(8) : audio.thud(3); if (mio) flash('In acqua! Il velivolo affonda'); return true; }
      if (e.v < 13 && e.how !== 'cavi' && mio && e.how !== 'mare') { { const D = S.dmgOf(N); D.hp = Math.min(D.hp - 420, D.hp * 0.45); } S.hurtHero(18 + e.v * 1.5, 'fall'); audio.smash(9, 0.2); ST.shake = 0.8; flash('Che botta!'); return true; }
      if (mio) flash('Schianto!'); S.dmgOf(N); S.explode({ M: N, x: car.x, y: car.y, z: car.z, me: true }); if (e.how === 'mare') { car.sink = 0.01; car.A.off = true; } return true;
    }
    return false;
  }
  scoppiato() { const { car } = this.C; if (car.A) { car.A.off = true; if (car.fly) abbandona(car); } }   // esploso in volo: il relitto va giù da sé
  // ---------- lancio
  puoLanciarsi() { const { car, world } = this.C; return car.fly && car.y - Math.max(0, world.groundAt(car.x, car.z)) > PARA.minH; }
  lancio(scendi) {   // scendi(): main mette il personaggio fuori, a piedi
    const S = this.C, { car, flash, hero, G, help, isTouch } = S;
    if (!this.puoLanciarsi()) { flash(car.S.volo.heli ? 'Troppo in basso per lanciarsi: posati' : 'Troppo in basso per lanciarsi: atterra'); return; }
    if (!(this.t - (this.vuole ?? -9) < 2.5)) { this.vuole = this.t; flash(isTouch ? 'Ancora una volta per lanciarti' : 'Premi ancora per lanciarti'); return; }
    this.vuole = -9; const A = car.A, V = A.V.slice(), v = car.S.volo; scendi();
    hero.x = car.x - A.F[0] * 1.5 + (v.heli ? A.F[2] * 2 : 0); hero.y = car.y + (v.heli ? 0 : 2.2); hero.z = car.z - A.F[2] * 1.5 - (v.heli ? A.F[0] * 2 : 0); this.gira = this.alza = 0;
    this.para.lancia(hero, V[0] * 0.85, V[1] + (v.jet ? 9 : 2), V[2] * 0.85); abbandona(car); flash('Lancio!'); G.st.paraN = (G.st.paraN || 0) + 1; S.audio.whoosh && S.audio.whoosh(1);
    help.tip('para', isTouch ? 'Paracadute: di lato giri, avanti scendi più in fretta, indietro freni. Tira indietro poco prima di toccare.' : 'Paracadute: A e D girano, W scende più in fretta, S frena. Tieni S poco prima di toccare.', 8, { first: true, ok: () => this.para.on });
  }
  // ogni fotogramma mentre si scende, al posto di updateFoot. ix, iy levetta (iy + avanti)
  scende(dt, ix, iy, lx, ly) {
    const { hero, world, audio, flash, G } = this.C; this.gira = (this.gira || 0) * (1 - Math.min(1, dt * 0.8)) + lx; this.alza = clamp((this.alza || 0) * (1 - Math.min(1, dt * 0.8)) + ly, -0.6, 0.9);
    const w = this.para.t; const f = this.para.step(dt, hero, world, clamp(ix, -1, 1), clamp(iy, -1, 1)); if (w < 0.95 && this.para.t >= 0.95) audio.whoosh && audio.whoosh(1.2);
    if (!f) return null; if (f.acqua) audio.splash(3); else { audio.step(1.6); if (f.v > 6.5) this.C.hurtHero(4 * (f.v - 6), 'fall'); } G.st.paraOk = (G.st.paraOk || 0) + (f.v < 7 ? 1 : 0); flash(f.acqua ? 'In acqua' : f.v < 2.8 ? 'In punta di piedi' : 'A terra'); this.C.ST.fyaw = hero.a; return f;
  }
  // ---------- rimesso a posto: il campo (o l'eliporto) più vicino; gli aerei in testa pista, pronti a partire. [x, z, yaw, y] o null
  casa(veh, x, z) {
    const v = VEHICLES[veh], R = []; if (v.heli) { for (const c of this.campi) for (const p of c.eliporti || []) if (this.libero({ x: p.x, z: p.z, o: null })) R.push([p.x, p.z, p.yaw || 0, p.y, p.tetto]); }
    else for (const c of this.campi) for (const p of c.pista || []) { const L = Math.hypot(p.bx - p.ax, p.bz - p.az), ux = (p.bx - p.ax) / L, uz = (p.bz - p.az) / L, y = Math.atan2(ux, uz); R.push([p.ax + ux * 22, p.az + uz * 22, y, p.ay], [p.bx - ux * 22, p.bz - uz * 22, y + PI, p.by]); }
    if (!R.length) for (const p of this.posti) if (VEHICLES[p.veh].heli === v.heli) R.push([p.x + 14, p.z, p.yaw, p.y]);
    const N = R.filter((q) => !q[4]); return (N.length ? N : R).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0] || null;
  }
}
export { startAir, abbandona, tetto };
