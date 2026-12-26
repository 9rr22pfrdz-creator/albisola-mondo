// I velivoli nel gioco (gt59): dove stanno, come ci si sale e si scende, cosa succede quando si vola, ci si schianta o ci si lancia.
// main.js passa quello che serve (C) e chiama pochi agganci; il volo è in js/volo.js, i modelli in js/aerei.js, la camera in
// js/volocam.js, i suoni in js/voloaudio.js, il paracadute in js/para.js, il mondo dall'alto in js/quota.js.
import * as THREE from 'three';
import { VEHICLES, VEH, AIR_VEH, vehLo } from './vehicles.js?v=gt70';
import { formaAlbero } from './alberi.js?v=gt70';
import { airGeo, airDiscMats, aloni, POSTI } from './aerei.js?v=gt70';
import { carMaterial, freeCarMat, GLASS_AEREI as GLASS } from './models.js?v=gt70';
import { Car } from './car.js?v=gt70';
import { VOLO, abbandona, startAir } from './volo.js?v=gt70';
import { CameraVolo } from './volocam.js?v=gt70';
import { VoloAudio } from './voloaudio.js?v=gt70';
import { Paracadute, PARA, tetto, posaSuTetto, viaTetti } from './para.js?v=gt70';
import { Altimetro } from './lancio.js?v=gt70';
import { Quota } from './quota.js?v=gt70';
import { comandiVolo, azzeraVolo } from './volocmd.js?v=gt70';
import { dannoCaduta } from './rotola.js?v=gt70';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;
export const isAir = (veh) => !!VEHICLES[veh].volo;            // vola (con l'idrovolante)
export const isTerra = (veh) => !!VEHICLES[veh].air;           // vola e sta a terra, su ruote o pattini

// posti provvisori finché manca data/piste.json: lo spiazzo di Luceto, prima del ponte, e la piazzola accanto
const FINTI = { campi: [{ id: 'prova', nome: 'Campo di volo', pista: [], posti: [['rondine', -650, -150], ['saetta', -650, -168], ['gabbiano', -648, -190], ['falco', -648, -214]].map(([k, x, z]) => ({ k, x, z, yaw: 0 })), eliporti: [{ x: -628, z: -150, r: 7, k: 'libellula' }, { x: -628, z: -175, r: 8, k: 'calabrone' }] }] };
const VISTA = 1500, VICINO = 150, FINO = 42;   // metri: si vede il modello semplice, c'è quello vero (solido, ci si sale), si vede quello vero

// (gt71) la forma semplice di un veicolo, triangoli sciolti: chi vola urta quella (js/contatto.js)
const FORME = new Map();
export function formaVeicolo(k) {
  let f = FORME.get(k); if (f) return f; const g = vehLo(k)[0].geo, p = g.attributes.position, I = g.index, n = I ? I.count : p.count, P = new Float32Array(n * 3); let r = 0;
  for (let i = 0; i < n; i++) { const v = I ? I.getX(i) : i; P[i * 3] = p.getX(v); P[i * 3 + 1] = p.getY(v); P[i * 3 + 2] = p.getZ(v); r = Math.max(r, Math.hypot(P[i * 3], P[i * 3 + 2])); }
  FORME.set(k, f = { P, n: n / 3, r }); return f;
}
const CR = new THREE.Raycaster(), CM = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));   // per camPiedi
CM.matrixAutoUpdate = CM.matrixWorldAutoUpdate = false;   // la posa è quella del velivolo in esame
const SOLO = { thr: 0, brk: 0, steer: 0, hand: 1 };
export class Velivoli {
  // C: { scene, world, car, hero, camera, camPos, camLook, sun, QUAL, ST, G, K, touch, OPT, LEFT, isTouch, help, flash, audio, now(), vehModel, parkAt, dropLeft, placeLeft, dmgOf, hurtHero, explode, camBlocked, piste }
  constructor(C) {
    this.C = C; const w = C.world; this.cam = new CameraVolo(w, C.camera, C.camBlocked); this.son = new VoloAudio(C.audio); this.para = new Paracadute(C.scene); this.alt = new Altimetro(); this.morbida = 12; this.q = new Quota(w, C.scene, C.camera, C.sun, C.QUAL);
    w.bounds = [w.x0, w.z0, w.x0 + w.ntx * w.TILE, w.z0 + w.ntz * w.TILE]; w.sodo = (x, z) => this.sodo(x, z); w.formaVeicolo = formaVeicolo; w.formaAlbero = formaAlbero;
    w.caviNear = (x, z, r) => { const L = []; for (const o of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const t = w.tileAt(x + o[0], z + o[1]); if (t && t.cavi && !L.includes(t.cavi)) L.push(t.cavi); } return L.length ? L.flat() : null; };
    this.campi = (C.piste && C.piste.campi) || FINTI.campi; w.piste = this.campi.flatMap((c) => c.pista || []); this.posti = []; this.sparsi = new Map(); this.t = 0; this.lt = 0; this.sali_ = null; this.sg = { x: 1e9, z: 1e9, v: 0 }; this.avv = 0; this.hMax = 0; this.durata = 0; this.voloT = 0; this.wasFly = false; this.persi = []; this.vaganti = [];   // vaganti: velivoli che volano ancora da soli mentre il giocatore è già su un altro mezzo (gt71)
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
  sodo(x, z) {   // 0 asfalto e lastricato (piste, strade, piazze, piazzali, moli), 1 erba di pista, 2 prati, campi, spiaggia; si ricorda per qualche metro (lo chiede la fisica a ogni passo)
    const s = this.sg; if (Math.abs(x - s.x) + Math.abs(z - s.z) < 3) return s.v; s.x = x; s.z = z;
    for (const c of this.campi) { for (const p of c.pista || []) { const dx = p.bx - p.ax, dz = p.bz - p.az, L = Math.hypot(dx, dz) || 1, t = ((x - p.ax) * dx + (z - p.az) * dz) / L, d = Math.abs((x - p.ax) * dz - (z - p.az) * dx) / L; if (t > -12 && t < L + 12 && d < p.w / 2 + 2) return (s.v = p.tipo === 'erba' ? 1 : 0); }
      for (const p of [...(c.posti || []), ...(c.eliporti || [])]) if (Math.hypot(x - p.x, z - p.z) < 26) return (s.v = 0); }
    const w = this.C.world, q = w.tileAt(x, z); if (!q) s.x = 1e9;   // riquadro non ancora arrivato: la prossima volta si richiede
    if (q && q.im && Math.max(w.roadAt(x, z), w.paveAt(x, z)) > 0.45) return (s.v = 0);
    const r = w.nearestRoad(x, z, 14); return (s.v = r && Math.hypot(r.x - x, r.z - z) < (r.hw || 3) + 1.5 ? 0 : 2);
  }
  // ---------- velivoli fermi ai loro posti: da lontano un modello semplice (due disegni), da vicino quello vero, che è un veicolo lasciato (LEFT)
  libero(p) {   // nessuno sopra (il mio, uno lasciato)
    const { car, LEFT } = this.C, N = this.C.now(); if (!N.gone && Math.hypot(car.x - p.x, car.z - p.z) < 11) return false; return !LEFT.some((o) => o !== p.o && Math.hypot(o.x - p.x, o.z - p.z) < 9);
  }
  vivo(M) { const N = this.C.now(); return M && (this.vaganti.some((g) => g.M === M && !M.dead) || (N === M && !N.dead && !N.gone) || this.C.LEFT.some((o) => o.M === M && !o.wreck)); }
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
  smetti(morto) { this.para.via(this.C.hero, morto); this.via_ = null; if (this.sali_) { this.sali_.M.aperto = 0; this.sali_ = null; } }   // morte, teletrasporto: niente vela e niente salita o discesa a metà
  // ---------- comandi, camera, giornale di bordo
  vola() { const N = this.C.now(); return this.C.ST.mode === 'car' && !!this.C.car.S.volo && !N.dead; }
  input(dt, inp, pad) {
    const { car, K, touch, OPT } = this.C; if (car.A) car.A.free = OPT.volo === 'libero'; comandiVolo(dt, inp, { K, touch, pad, car, inverti: OPT.volY === 'inv', tilt: null });
    if (this.sali_) { inp.thr = inp.brk = inp.pitch = inp.roll = inp.yaw = 0; }
  }
  camera(dt) {   // true: la camera di questo fotogramma l'ha fatta il volo
    const { car, ST, camPos, camLook, hero } = this.C, st = { cam: ST.cam, look: ST.look, yaw: ST.camYaw, pitch: ST.camPitch };
    if (this.para.vuole && this.para.t >= PARA.attesa) { this.para.vuole = false; if (this.para.suolo < 150) this.apri(); }   // la seconda F premuta subito: da bassi non si può perdere
    if (this.para.on) {   // (gt63) si guarda dove si vuole, e lo sguardo resta lì: torna piano dietro alla rotta solo se si vira e da un po' non lo si è girato
      const P = this.para; if (this.camK !== 'para') { this.camK = 'para'; this.cam.lancia(camPos, hero, this.C.camera); } if (ST.lookT > 0) ST.lookT -= dt; else if (!ST.look) { const d = Math.atan2(Math.sin(P.ha - ST.fyaw), Math.cos(P.ha - ST.fyaw)), al = P.ali && P.ali.aperte ? P.ali.vis : 0; if (al > 0) { const k = Math.min(1, dt * 3.4 * al); ST.fyaw += d * k; if (ST.fcam !== 3 || P.ali.tv < 1.5) ST.fpitch += (clamp(P.ali.gam * 0.72 + 0.02 + Math.max(0, P.ali.gam - 0.5) * 0.45, -0.25, 1.15) - ST.fpitch) * Math.min(1, dt * 2.6 * al); else ST.fpitch += (P.ali.gam - ST.fpitch) * Math.min(1, dt * 2.6); } else ST.fyaw += d * Math.min(1, dt * 1.3 * Math.min(1, Math.abs(P.k) * 1.6)); if (P.t < 2.2 && !P.fase && ST.fcam !== 3) ST.fpitch += (0.62 - ST.fpitch) * Math.min(1, dt * 1.8); }
      P.guarda = Math.atan2(Math.sin(ST.fyaw - P.ha), Math.cos(ST.fyaw - P.ha)); P.alzo = ST.fpitch - 0.4; st.cam = ST.fcam; st.yaw = ST.fyaw; st.pitch = ST.fpitch; this.cam.para(dt, hero, P, st, camPos, camLook, this.C.calmo); return true;
    }
    if (!this.vola()) { if (this.camK) { if (this.camK === 'para') this.morbida = 2.2; this.camK = null; this.cam.reset(); } return false; }
    if (this.camK !== 'volo') { this.camK = 'volo'; this.cam.reset(); }
    // la visuale girata col dito torna da sola dietro; toccando i comandi, subito
    if (ST.lookT > 0) ST.lookT -= dt; else { const k = Math.max(0, 1 - dt * 2.6); ST.camYaw *= k; ST.camPitch = 0.18 + (ST.camPitch - 0.18) * k; }
    this.cam.update(dt, car, st, camPos, camLook, this.C.now().occhio || { x: 0, y: 1.8, z: 0.3 }); return true;
  }
  // ogni fotogramma, dopo la fisica: parti mobili, posti, statistiche, mondo dall'alto, suoni
  update(dt) {
    const S = this.C, { car, ST, G, world, LEFT, hero, camPos } = S, N = S.now(), v = car.S.volo, here = this.vola(); this.t += dt; if (this.morbida < 12) this.morbida = Math.min(12, this.morbida + dt * (this.morbida < 5 ? 3 : 9));
    if (this.warm && this.t > 6) { S.scene.remove(this.warm); this.warm = null; }
    if ((this.lt -= dt) <= 0) { this.lt = 0.5; this.aiPosti(); if (S.tilt) S.tilt(here); }   // in volo servono due assi: chi in auto sterza inclinando il telefono qui ha la levetta come tutti
    if (this.vaganti.length) this.passaVaganti(dt);
    if (this.sali_) { const q = this.sali_; q.t += dt; if (hero && ST.mode === 'foot') hero.stun = Math.max(hero.stun, 0.12); if (q.t > 0.75) { this.sali_ = null; q.M.aperto = 0; q.fatto(); } }
    // le parti mobili: il mio e quelli lasciati da poco (l'elica si ferma, il tettuccio si chiude)
    if (N.rig) { const A = car.A, P = VOLO[VEHICLES[N.veh].volo], r = A ? (P.heli ? A.spool : clamp((car.rpm - car.S.idle * 0.2) / (car.S.redline - car.S.idle * 0.2), 0, 1)) : 0; N.rpm = N.dead ? 0 : r; N.rig.update(dt, { rpm: N.rpm, A, open: N.aperto || 0, fly: car.fly }); N.rig.lights(N.nt > 0.3 && !N.dead, r > 0.05 && !N.dead); if (N.dead) this.spegni(N); }
    for (const o of LEFT) { const M = o.M; if (!M.rig || o.home) continue; if (o.wreck) { this.spegni(M); continue; } if ((M.rpm || 0) > 0.004 || M.aperto || M.rig.open > 0.02) { M.rpm = Math.max(0, (M.rpm || 0) - dt * 0.16); M.rig.update(dt, { rpm: M.rpm, A: null, open: M.aperto || 0 }); M.rig.lights(false, M.rpm > 0.05); } }
    // in volo: quota, durata, consigli
    if (here && car.fly) {
      const A = car.A, d = Math.hypot(...A.V) * dt; this.voloT += dt; if (A.flying > 1) { G.st.flyKm = (G.st.flyKm || 0) + d / 1000; G.st.flyT = (G.st.flyT || 0) + dt; G.st.flyH = Math.max(G.st.flyH || 0, car.y); G.st.flyV = Math.max(G.st.flyV || 0, car.kmh); }
      if (this.voloT > 4) this.dritte(v, A); if (this.voloT > 22 && car.y - world.groundAt(car.x, car.z) > 150) S.help.tip('lancio', S.isTouch ? 'Ti puoi buttare quando vuoi: LANCIO. Si cade liberi, e il paracadute lo apri tu con APRI.' : 'Ti puoi buttare quando vuoi: F. Si cade liberi, e il paracadute lo apri tu, di nuovo con F o con Spazio.', 9, { ok: () => this.vola() && car.fly });
    } else if (!car.fly) this.voloT = 0;
    // affonda: dopo un attimo si è fuori a nuotare, e il velivolo sparisce sul fondo
    if (N.dead && !N.gone && v && v.float && !car.fly && !car.sink && car.y < 1 && world.groundAt(car.x, car.z) < -0.35) car.sink = 0.01;   // l'idrovolante scoppiato in volo e caduto in mare
    if (car.S.volo && car.sink) { if (ST.mode === 'car' && car.sink > 3.2 && !N.dead) S.fuori(); if (car.sink > 10 && !N.gone && ST.mode === 'foot') { N.gone = true; N.dead = true; S.scene.remove(N.group); car.u = car.v = car.r = 0; } }
    // il mondo: da lassù e in corsa
    const p = this.para.on, on = (here && (car.fly || Math.abs(car.u) > 30)) || p, V = here ? car.A.V : [this.para.vx || 0, 0, this.para.vz || 0]; this.q.update(dt, on ? { on, x: p ? hero.x : car.x, y: p ? hero.y : car.y, z: p ? hero.z : car.z, vx: V[0], vy: p ? this.para.vy : 0, vz: V[2], interno: p ? ST.fcam === 3 : here && ST.cam === 2 } : { on: false });
    this.para.dopo(dt, hero, world, this.C.morto()); this.para.update(dt); this.strumenti(dt); if (!p && ST.mode === 'foot' && world.tetti && world.tetti.length && !world.tetti.some((r) => hero.x > r.bb[0] - 60 && hero.x < r.bb[2] + 60 && hero.z > r.bb[1] - 60 && hero.z < r.bb[3] + 60)) viaTetti(world);
    // un elicottero posato su un tetto: il tetto diventa un piano su cui si cammina
    if (here && car.A.roof && !car.fly) posaSuTetto(world, car.A.roof, car.A.tettoY);
    let ode = 0; if (v && !N.gone && !N.dead) { const dx = Math.hypot(camPos.x - car.x, camPos.y - car.y, camPos.z - car.z); ode = here ? 1 : car.fly || (N.rpm || 0) > 0.05 ? clamp(1 - dx / 700, 0, 1) ** 2 : 0; } this.son.update(dt, car, ST.paused ? 0 : ode, ST.cam === 2 && here);
  }
  spegni(M) { if (M.spento) return; M.spento = true; const L = M.rig; if (L.fl) L.fl.visible = false; if (L.al) L.al.visible = false; for (const q of Object.values(L.M)) if (q.userData.disc) { q.userData.disc.visible = false; q.visible = true; } }
  dritte(v, A) {   // consigli la prima volta, uno per volta
    const { help, isTouch, OPT } = this.C, q = { ok: () => this.vola() && this.C.car.fly };
    const dove = v.float ? 'il mare aperto' : 'una pista, una strada o un prato abbastanza lungo';
    if (A.stall > 0.6 && !v.heli) help.tip('stallo', 'Stallo: vai troppo piano e le ali non reggono. Abbassa il muso e dai manetta, poi richiama piano.', 8, { ...q, first: true });
    if (v.jet) help.tip('volo3', 'Caccia: a manetta tutta avanti si accende il postbruciatore. Per atterrare togli manetta per tempo, il carrello esce da solo sotto i 400 all\'ora; toccata terra, ' + (isTouch ? 'FRENO' : 'Spazio') + ' apre il paracadute freno.', 10, q);
    else if (v.heli) help.tip('volo2', isTouch ? 'Lascia SU e GIÙ e l\'elicottero resta alla sua quota. Avanti con la levetta corre' + (OPT.volo === 'libero' ? '' : ', di lato gira') + '; si posa quasi ovunque, anche sui tetti piani.' : 'Lascia Maiusc e Spazio e l\'elicottero resta alla sua quota. W corre avanti, ' + (OPT.volo === 'libero' ? 'A e D spostano di lato, Q ed E girano' : 'A e D girano, Q ed E spostano di lato') + '; si posa quasi ovunque, anche sui tetti piani.', 10, q);
    else help.tip('volo1', isTouch ? 'Per atterrare: togli manetta col FRENO, punta ' + dove + ' e scendi piano. Poco prima di toccare lascia la levetta o tirala appena; con le ruote a terra tieni FRENO.' : 'Per atterrare: togli manetta con Spazio, punta ' + dove + ' e scendi piano. Poco prima di toccare lascia i tasti o tira appena il muso; con le ruote a terra tieni Spazio per frenare.', 10, q);
  }
  benvenuto(veh) {   // appena saliti
    const v = VEHICLES[veh], { help, isTouch, car, OPT } = this.C; azzeraVolo(); if (this.C.tilt) this.C.tilt(true); const subito = { first: true, ok: () => this.vola() && !!car.S.volo.heli === !!v.heli };   // prima degli altri consigli in coda, e solo finché si è a bordo
    if (car.A) car.A.solo = false;   // uno lasciato in volo e atterrato da sé: di nuovo ai comandi
    if (v.heli) help.tip('eli', isTouch ? 'Elicottero: tieni SU, il rotore va a regime e si sale; GIÙ scende. La levetta sinistra lo porta avanti e indietro' + (OPT.volo === 'libero' ? ' e di lato; i due pulsanti TIMONE lo girano.' : ' e lo gira; i due pulsanti DI LATO lo spostano di fianco.') : 'Elicottero: tieni Maiusc (o W), il rotore va a regime e si sale; Spazio scende. W e S avanti e indietro, ' + (OPT.volo === 'libero' ? 'A e D di lato, Q ed E girano.' : 'A e D girano, Q ed E di lato.'), 11, subito);
    else help.tip(v.air ? 'aereo2' : 'idro2', isTouch ? (v.air ? 'Aereo' : 'Idrovolante') + ': GAS alza la manetta e resta dov\'è, FRENO la abbassa. Levetta sinistra: di lato inclina, ' + (OPT.volY === 'inv' ? 'spinta in su' : 'tirata giù') + ' alza il muso. Tutta manetta su una pista, una strada o un prato lungo' + (v.air ? '' : ' (o in mare aperto)') + ' e, presa velocità, alza il muso.' : (v.air ? 'Aereo' : 'Idrovolante') + ': Maiusc (o W a terra) alza la manetta, Spazio la abbassa. ' + (OPT.volY === 'inv' ? 'Freccia su (W) alza il muso, giù (S) lo abbassa,' : 'Freccia giù (S) alza il muso, su (W) lo abbassa,') + ' A e D inclinano, Q ed E timone. Tutta manetta' + (v.air ? ' su una pista, una strada o un prato lungo' : ' in mare aperto') + ' e, presa velocità, alza il muso.', 12, subito);
  }
  // ---------- eventi del volo (car.events): true se è tutto fatto qui
  evento(e, g) {   // g: un vagante, se non è il velivolo del giocatore
    const S = this.C, { flash, audio, G, ST, camPos } = S, car = g ? g.car : S.car, N = g ? g.M : S.now(), mio = !g && ST.mode === 'car', sente = mio ? 1 : clamp(1.1 - Math.hypot(car.x - camPos.x, car.y - camPos.y, car.z - camPos.z) / 90, 0, 1);
    if (!car.S.volo) return false;
    if (e.t === 'takeoff') { if (!e.fall && mio) { flash('Decollo!'); G.st.flights = (G.st.flights || 0) + 1; } return true; }
    if (e.t === 'splashdown') { if (mio) { flash('Ammarato'); G.st.lands = (G.st.lands || 0) + 1; } if (sente) audio.thud(1.6 * sente); return true; }
    if (e.t === 'land') { if (sente) audio.thud(Math.min(2.5, 0.5 + e.v * 0.5) * sente); if (mio && !e.soft && this.voloT > 3) { G.st.lands = (G.st.lands || 0) + 1; flash(e.v < 0.9 ? 'Atterraggio perfetto' : e.v < 2.2 ? 'Buon atterraggio' : 'Atterrato'); } return true; }
    if (e.t === 'duro') { if (sente) audio.thud(3 * sente); if (!N.dead) S.dmgOf(N).hp -= 45 * Math.max(0.5, e.v - 3) ** 1.35; if (mio && this.t - this.avv > 2) { this.avv = this.t; flash('Atterraggio duro'); } return true; }
    if (e.t === 'bordo') { if (mio) flash('Confine della zona: si torna indietro'); return true; }
    if (e.t === 'paracadute') { if (mio) flash('Paracadute freno'); audio.whoosh && audio.whoosh(0.8); return true; }
    if (e.t === 'sgancio') return true;
    if (e.t === 'crash') {
      if (N.dead) return true; const soft = e.soft;
      if (soft && mio && e.how === 'mare') { audio.splash ? audio.splash(8) : audio.thud(3); if (mio) flash('In acqua! Il velivolo affonda'); return true; }
      if (e.v < 13 && e.how !== 'cavi' && mio && e.how !== 'mare') { { const D = S.dmgOf(N); D.hp = Math.min(D.hp - 420, D.hp * 0.45); } S.hurtHero(18 + e.v * 1.5, 'fall'); audio.smash(9, 0.2); ST.shake = 0.8; flash('Che botta!'); return true; }
      if (mio) flash('Schianto!'); S.dmgOf(N); S.explode({ M: N, x: car.x, y: car.y, z: car.z, me: !g, g }); if (e.how === 'mare') { car.sink = 0.01; car.A.off = true; } return true;
    }
    return false;
  }
  // ---------- senza pilota (gt71). Chi si è lanciato può salire su altro mentre il velivolo è ancora in aria: quello continua con un corpo suo, si
  // schianta, scoppia e lascia il relitto come se ci si fosse rimasti accanto. Al più tre insieme: il più vecchio, il più lontano da tutto, sparisce
  continua() {
    const S = this.C, { car } = S, A = car.A, M = S.now(); if (!car.S.volo || !A || !car.fly || !A.solo || M.gone) return false;
    const c = Object.assign(Object.create(Car.prototype), car); c.events = []; c.prev = null; car.A = null; car.fly = car.air = false; this.vaganti.push({ M, car: c, t: 0, fermo: 0 }); if (this.vaganti.length > 3) this.togli(this.vaganti[0]); return true;
  }
  togli(g) { const i = this.vaganti.indexOf(g); if (i >= 0) this.vaganti.splice(i, 1); this.C.scene.remove(g.M.group); freeCarMat(g.M.mat); if (g.M.dmg) g.M.dmg.dispose(); g.M.gone = true; }
  passaVaganti(dt) {
    const S = this.C;
    for (let i = this.vaganti.length - 1; i >= 0; i--) {
      const g = this.vaganti[i], c = g.car, M = g.M, A = c.A; g.t += dt; if (M.dead) c.power = 0; c.update(dt, SOLO); for (const e of c.events.splice(0)) this.evento(e, g);
      const G = M.group; G.position.set(c.x, c.yS + 0.02, c.z); G.rotation.set(0, 0, 0); G.rotateY(c.yaw); G.rotateX(-c.pitch - (c.bodyPitch || 0)); G.rotateZ(-c.bodyRoll);
      if (M.dead) this.spegni(M); else { const P = c.S.volo; M.rpm = P.heli ? A.spool : clamp((c.rpm - c.S.idle * 0.2) / (c.S.redline - c.S.idle * 0.2), 0, 1); M.rig.update(dt, { rpm: M.rpm, A, open: 0, fly: c.fly }); M.rig.lights(M.nt > 0.3, M.rpm > 0.05); if (M.dmg) M.dmg.update(dt, c.speed, 0, 0); }
      if (M.dead && !c.sink && !c.fly && c.S.volo.float && c.y < 1 && S.world.groundAt(c.x, c.z) < -0.35) c.sink = 0.01;
      if (c.sink > 10 || g.t > 420) { this.togli(g); continue; }
      g.fermo = c.fly || c.sink || Math.abs(c.vy) > 0.3 || Math.abs(c.u) > 0.2 ? 0 : g.fermo + dt; if (g.fermo < 0.6) continue;
      // fermo a terra: da qui è un veicolo lasciato lì come gli altri, o il suo relitto
      this.vaganti.splice(i, 1); if (A.roof) posaSuTetto(S.world, A.roof, A.tettoY); const o = S.parkAt(M, c.x, c.y, c.z, c.yaw); S.world.dyn.push(...o.coll); S.LEFT.push(o); if (M.dead) { o.wreck = true; o.mine = false; G.rotation.set(-c.pitch, c.yaw, -c.bodyRoll, 'YXZ'); } else S.placeLeft(o);
    }
  }
  scoppiato(car = this.C.car) { if (car.A) { car.A.off = true; if (car.fly) abbandona(car, true); } }   // esploso in volo: il relitto va giù da sé
  // ---------- lancio (gt63): F una volta e si è fuori, in caduta libera; il paracadute si apre solo con apri(). Mai da solo
  sopra() { const { car, world } = this.C, t = tetto(world, car.x, car.z, car.y + 1); return car.y - Math.max(0, world.surfaceAt(car.x, car.z, car.y + 1), t ? t.y1 : 0); }
  lancio(scendi) {   // scendi(): main mette il personaggio fuori, a piedi
    const S = this.C, { car, flash, hero, G, help, isTouch, ST } = S, A = car.A, V = A.V.slice(), v = car.S.volo, h = this.sopra(), vel = Math.hypot(...V), sx = A.F[2], sz = -A.F[0], lato = v.heli ? 2 : v.jet ? 0 : 1.5, su = v.heli ? 0.1 : v.jet ? 2.4 : 0.7;
    // a pochi metri non c'è spazio per lanciarsi: da un elicottero fermo si salta giù, chi rulla o sfiora la pista resta a bordo
    if (h < PARA.minH) { if (vel > (v.heli ? 4.5 : 2.5)) { flash('Troppo in basso e veloce: rallenta per scendere'); return; } scendi(); hero.x = car.x + sx * 2; hero.z = car.z + sz * 2; hero.y = car.y + 0.1; hero.ground = false; hero.swim = false; hero.vy = 0.6; hero.vx = sx * 1.5; hero.vz = sz * 1.5; hero.airT = 0; abbandona(car); return; }
    const a0 = car.yaw; scendi(); hero.x = car.x - A.F[0] * (v.heli ? 0 : 0.8) + sx * lato; hero.y = car.y + su; hero.z = car.z - A.F[2] * (v.heli ? 0 : 0.8) + sz * lato; hero.a = a0; const sp = v.jet ? 0 : 2.2;
    this.para.lancia(hero, V[0] + sx * sp, V[1] + (v.jet ? 13 : 1.2), V[2] + sz * sp); this.camK = null; ST.lookT = 0; abbandona(car); G.st.paraN = (G.st.paraN || 0) + 1; S.audio.whoosh && S.audio.whoosh(1); this.tuono = false;
    help.tip('caduta', isTouch ? 'Caduta libera: la levetta di lato vira, avanti è picchiata, indietro frena; con un dito sullo schermo ti guardi intorno. APRI apre il paracadute: da solo non si apre!' : 'Caduta libera: A e D virano, W picchiata, S frena; col mouse ti guardi intorno. F o Spazio aprono il paracadute: da solo non si apre!', 9, { first: true, ok: () => this.para.on && !this.para.fase && !(this.para.ali && this.para.ali.aperte) });
  }
  apri() {
    const S = this.C, P = this.para; if (!P.apri()) return false; S.audio.whoosh && S.audio.whoosh(0.7); this.tuono = true;
    S.help.tip('para', S.isTouch ? 'Paracadute: di lato giri, avanti scendi più in fretta, indietro freni. Tira indietro poco prima di toccare.' : 'Paracadute: A e D girano, W scende più in fretta, S frena. Tieni S poco prima di toccare.', 8, { first: true, ok: () => P.on }); return true;
  }
  // altimetro, avviso «APRI» e vento
  strumenti(dt) {
    const P = this.para, S = this.C, on = P.on, v = on ? Math.hypot(P.vx, P.vy, P.vz) : 0, s = on && !P.fase ? P.serve() : 0, al = P.ali && P.ali.aperte, g = al ? Math.max(3, -P.vy) : v, a = !s || P.t < 0.4 ? 0 : al ? (P.suolo > 0.85 * s && P.suolo < s + g * 1.5 ? 1 : 0) : P.suolo < s + g * 0.45 ? 2 : P.suolo < s + g * 1.7 + 8 ? 1 : 0;   // (gt71) in planata conta quanto si scende; troppo bassi per aprire l'avviso tace: chi rade i tetti lo sa
    this.alt.mostra(dt, on && !S.ST.paused, P.suolo, v, a, on && S.CMD ? S.CMD().tasto('apri') : ''); this.avviso = a; this.son.cade = v; this.son.ali = P.ali ? P.ali.vis : 0; this.son.vicino = P.ali ? P.ali.vic : 0; this.son.vela = P.fase ? P.e : 0; this.son.sbatte = P.fase ? Math.max(0, 1 - P.u) * (P.ta > 0.2 ? 1 : 0) : 0;
  }
  // ogni fotogramma mentre si scende, al posto di updateFoot. ix, iy levetta (iy + avanti). Torna null, o com'è andata quando si tocca
  scende(dt, ix, iy) {
    const { hero, world, audio, flash, G, hurtHero, ST } = this.C, P = this.para, f = P.step(dt, hero, world, clamp(ix, -1, 1), clamp(iy, -1, 1)); if (this.tuono && P.u > 0.12) { this.tuono = false; audio.whoosh && audio.whoosh(1.3); audio.thud(1.4); if (!this.C.calmo) this.cam.botta = 1; }
    if (P.botta) {   // (gt71) con la tuta contro un palazzo, una parete o un albero (tra le fronde solo graffi): chi resta vivo cade ad ali chiuse, e può ancora aprire il paracadute
      const b = P.botta, d = 0.9 * Math.max(0, b - 9.8) ** 2; P.botta = 0; if (!this.C.morto() && !f) { if (d > 20) { audio.thud(3); audio.smash(6, 0.3); } else audio.thud(1.3); if (!this.C.calmo) ST.shake = clamp(d / 120, 0.12, 0.9); if (hero.hp <= d) flash(P.albero ? 'Contro un albero' : 'Contro il muro'); hurtHero(d, 'fall'); } P.albero = false;
    }
    if (!f) return null; ST.fpitch = clamp(ST.fpitch, -0.3, 1.2); G.st.cadH = Math.max(G.st.cadH || 0, P.cad || 0);
    // quanto si batte: soprattutto la discesa, e quello che si striscia oltre una corsa. In acqua, da molto in alto, è come il cemento
    // chi arriva di striscio (lanciato basso da un mezzo che corre) rotola con la velocità che ha, col danno di chi si butta da un'auto (js/rotola.js)
    const rade = !f.acqua && hero.rotola && f.vo > (f.vela ? 11 : 8) && f.vo > 0.5 * f.v, vv = f.v + 0.35 * Math.max(0, f.vo - 11), d = rade && !(f.vela && f.vo < 14) ? 0.9 * Math.max(0, f.v - 9.8) ** 2 + dannoCaduta(f.vo) : f.acqua ? (vv > 17 ? 0.32 * (vv - 17) ** 2 : 0) : vv > 9.8 ? 0.9 * (vv - 9.8) ** 2 + (f.vela ? 6 : 0) : vv > 6.5 && f.vela ? 4 * (vv - 6) : 0;
    if (f.acqua) audio.splash(Math.min(9, 2.5 + f.v * 0.25)); else audio.step(Math.min(2.5, 1.2 + f.v * 0.08));
    if (f.vela && d < 100) { G.st.paraOk = (G.st.paraOk || 0) + (f.v < 7 ? 1 : 0); flash(f.acqua ? 'In acqua' : f.v < 2.8 ? 'In punta di piedi' : d > 0 ? 'Atterraggio duro' : 'A terra'); }
    if (rade && !this.C.morto()) { audio.thud(Math.min(5, 1.5 + f.vo * 0.12)); if (!this.C.calmo) ST.shake = Math.min(0.7, d / 160); hero.rotola(P.vx, P.vz, 0); hurtHero(d, 'fall'); if (!f.vela) flash('Il paracadute non era aperto'); return f; }
    if (d > 45 && !this.C.morto()) { audio.thud(3); if (!f.acqua) { audio.smash(6, 0.4); if (!this.C.calmo) ST.shake = Math.min(0.9, d / 160); } hero.down = hero.downT = 2.4; hero.stun = 2.4; P.schianto(hero, world, f); hurtHero(d, 'fall'); if (!f.vela) flash(f.acqua ? 'Da quell\'altezza l\'acqua è cemento' : 'Il paracadute non era aperto'); return f; }
    if (d > 0) hurtHero(d, 'fall'); if (f.acqua || hero.down > 0) return f;
    // giù coi piedi: piano si corre via la velocità che resta, più forte capriola
    // (a piombo non si rotola: ci si accoscia, e se la botta è forte si resta giù un momento)
    const l = f.vo || 1, mx = P.vx / l, mz = P.vz / l; if (hero.pk && f.vo > 4 && (f.v > 6.2 || f.vo > 9.6)) hero.pk.atterra(clamp(f.v, 7.3, 9.4), { mx, mz }); else { hero.tocco = f.v; if (f.v > 7) hero.stun = clamp((f.v - 6) * 0.11, 0.1, 0.8); else this.via_ = { t: 0, T: clamp((f.vo - 1.5) * 0.16, 0, 1), mx, mz }; if (hero.pk) hero.molle = clamp(f.v / 6, 0.15, 1); } return f;
  }
  // i passi di corsa dopo l'atterraggio, finché non si tocca un comando: al posto della levetta (BOARD.inp in main)
  corsa(dt, L) { const c = this.via_; if (!c) return null; c.t += dt; if (c.t >= c.T || L > 0.2 || this.C.hero.swim) { this.via_ = null; return null; } const h = this.C.hero, v = Math.hypot(h.vx, h.vz), q = 0.5 + v * 0.22; if (h.ground && this.C.world.surfaceAt(h.x + c.mx * q, h.z + c.mz * q, h.y + 0.5) < h.y - 1.3) { this.via_ = null; h.vx *= 0.15; h.vz *= 0.15; return null; }   // sul ciglio di un tetto ci si pianta: la rincorsa non butta di sotto
    const k = 1 - 0.75 * c.t / c.T; return { mx: c.mx * k, mz: c.mz * k, sprint: false, walk: false, jump: false, pk: 0 }; }
  // ---------- rimesso a posto: il campo (o l'eliporto) più vicino; gli aerei in testa pista, pronti a partire. [x, z, yaw, y] o null
  casa(veh, x, z) {
    const v = VEHICLES[veh], R = []; if (v.heli) { for (const c of this.campi) for (const p of c.eliporti || []) if (this.libero({ x: p.x, z: p.z, o: null })) R.push([p.x, p.z, p.yaw || 0, p.y, p.tetto]); }
    else for (const c of this.campi) for (const p of c.pista || []) { const L = Math.hypot(p.bx - p.ax, p.bz - p.az), ux = (p.bx - p.ax) / L, uz = (p.bz - p.az) / L, y = Math.atan2(ux, uz); R.push([p.ax + ux * 22, p.az + uz * 22, y, p.ay], [p.bx - ux * 22, p.bz - uz * 22, y + PI, p.by]); }
    if (!R.length) for (const p of this.posti) if (VEHICLES[p.veh].heli === v.heli) R.push([p.x + 14, p.z, p.yaw, p.y]);
    const N = R.filter((q) => !q[4]); return (N.length ? N : R).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0] || null;
  }
}
export { startAir, abbandona, tetto };
