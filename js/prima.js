// La prima persona (gt89): alla guida di qualunque mezzo e a piedi. Si vede il proprio corpo com'è mosso dalle sue animazioni (mani sul volante, cambio,
// pugni, portiere): la testa non si disegna, e l'occhio sta dove starebbe lei.
//  - Il disegno. Quello che si ha addosso (corpo, abitacolo, manubrio, scafo) è a pochi centimetri dall'occhio, il mondo a chilometri: con una camera sola o si
//    taglia il primo o trema il secondo. Quindi prima si disegna il vicino con una camera sua, nella ventesima parte più avanti della profondità; poi il mondo, come sempre,
//    e i pixel già coperti dall'abitacolo non si calcolano nemmeno. Nel secondo passaggio gli stessi pezzi fanno solo ombra (js/vista.js).
//  - Lo specchio. Con la qualità alta sul computer riflette per davvero, un fotogramma sì e due no; altrove è un riflesso finto finché non si tiene premuto «guarda
//    dietro»: la vista si stringe sullo specchio e l'immagine vera compare in dissolvenza. Chi non ha specchi (barche, velivoli, bici) si volta.
// L'interno dei veicoli è in js/abitacolo.js, le mani in js/drivers.js.
import * as THREE from 'three';
import { VEHICLES } from './vehicles.js?v=gt102';
import { VETRO_MIO } from './models.js?v=gt102';
import { Abitacolo, SPECCHI, NOTTE } from './abitacolo.js?v=gt102';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, giro = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V3 = THREE.Vector3, F = new V3(), U = new V3(), L = new V3(), T = new V3(), E = new V3(), Y = new V3(0, 1, 0), M4 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QF = new THREE.Quaternion();
const VICINO = 0.03, LONTANO = 60, FETTA = 0.05;   // la camera del vicino e la sua parte di profondità
export class Prima {
  // o: { renderer, scene, camera, ST, car, hero, HERO, HM, SEATED, NOW(), luci: [quelle della scena], sole, cielo, scoppi(), DN, OPT, isTouch, VISTA(), cityLights(cam), INT, BOARD, FOTO(), VOL, calmo(), preso() }
  constructor(o) {
    Object.assign(this, o); this.cv = new THREE.PerspectiveCamera(60, 1, VICINO, LONTANO); this.cs = new THREE.PerspectiveCamera(20, 4, 0.3, 190);
    const S = this.S = new THREE.Scene(); S.matrixAutoUpdate = S.matrixWorldAutoUpdate = false; S.fog = this.scene.fog;
    this.yaw = this.pitch = this.lato = this.kz = this.kr = 0; this.e = new V3(); this.fresca = true; this.A = null; this.n = 0; this.era = ''; this.occhio = new V3(); this.fov = 64;
  }
  // in che prima persona si è: 'guida', 'piedi', 'stanza' (dentro un negozio: disegna js/interior.js, qui si nasconde solo la testa) o ''
  modo() {
    const { ST, INT } = this; if (this.FOTO().on || !ST.started) return ''; if (ST.mode === 'car') return ST.cam === 2 && !this.NOW().dead ? 'guida' : '';
    if (ST.fcam !== 3 || this.VOL.para.on) return ''; return INT.shown ? (INT.fp ? 'stanza' : '') : 'piedi';
  }
  // lo sguardo girato col dito, col mouse o con la levetta (dx, dy in radianti)
  gira(dx, dy) { this.yaw = clamp(this.yaw - dx, -this.lim[0], this.lim[1]); this.pitch = clamp(this.pitch + dy, -1.0, 1.15); this.ST.lookT = 2.2; }
  get lim() { const v = VEHICLES[this.NOW().veh]; return v.boat || v.plane || v.two ? [2.5, 2.5] : [2.35, 2.05]; }   // [a destra fin dietro al poggiatesta del passeggero, a sinistra fin accanto al proprio]
  // da un modo all'altro: chi entra guardando coi propri occhi continua così, e chi scende pure
  entra() { const { ST } = this; if (ST.fcam === 3) ST.cam = 2; else if (ST.cam === 2) ST.cam = 0; const v = VEHICLES[this.NOW().veh]; if (ST.cam === 4 && (v.two || v.boat || v.plane)) ST.cam = 0; this.azzera(); }
  // la camera è di qualcun altro (officina, foto, camera libera, salto al rallentatore): qui non resta niente di acceso
  sospendi() { if (!this.era) return; if (this.era === 'guida') this.lascia(); this.era = ''; VETRO_MIO.value = 0; this.fresca = true; }
  // un abitacolo da far compilare prima che serva (js/provini.js)
  campione(N) { const A = new Abitacolo(N); if (A.chiuso) A.cerca(); return A.G; }
  esce() { const { ST } = this; if (ST.cam === 2) { ST.fcam = 3; ST.fpitch = 0.05; } else if (ST.fcam === 3) ST.fcam = 0; this.azzera(); }
  azzera() { this.yaw = this.pitch = this.lato = this.kz = 0; this.fresca = true; }

  // ---- la camera. true: questo fotogramma l'ha fatta lei
  camera1(dt, pos, look) {
    const m = this.modo(); if (m !== this.era) { if (this.era === 'guida') this.lascia(); this.era = m; this.fresca = true; this.VOL.cam.reset(); VETRO_MIO.value = m === 'guida' ? 1 : 0; }
    if (m === 'piedi' && this.camera.near !== 0.12) { this.camera.near = 0.12; this.camera.updateProjectionMatrix(); this.vic = true; } else if (m === '' && this.vic) { this.vic = false; if (!this.INT.shown && this.camera.near === 0.12) { this.camera.near = 0.3; this.camera.updateProjectionMatrix(); } }   // a piedi coi muri a due spanne; altrove il piano vicino è di js/quota.js
    if (m === 'guida') this.guida(dt); else if (m === 'piedi') this.piedi(dt); else return false;
    const c = this.camera; pos.copy(c.position); look.set(0, 0, -10).applyQuaternion(c.quaternion).add(pos); return true;
  }
  // il centro della testa, nel sistema R (veicolo o personaggio): com'è in questa posa
  testa(R, out) { this.HERO.updateMatrixWorld(true); const J = this.HM.J.head; return out.set(0, 0.185, 0.005).applyMatrix4(J.matrixWorld).applyMatrix4(M4.copy(R).invert()); }
  lente(dt, f, r = 6) { const c = this.camera; this.fov += (f - this.fov) * Math.min(1, dt * r); if (this.fresca) this.fov = f; if (Math.abs(c.fov - this.fov) > 0.02) { c.fov = this.fov; c.updateProjectionMatrix(); } }
  guida(dt) {
    const { ST, car } = this, N = this.NOW(), v = VEHICLES[N.veh], G = N.group, A = this.ab(N), nudo = !A.chiuso;
    this.testa(G.matrixWorld, T); const r = this.fresca ? 1 : 1 - Math.exp(-(v.two ? 11 : 5) * dt); this.e.lerp(T, r); 
    // lo sguardo torna avanti da solo mentre si guida, non se lo si sta tenendo girato
    if (this.preso()) ST.lookT = Math.max(ST.lookT, 0.6); if (ST.lookT > 0) ST.lookT -= dt; else if (car.speed > 1.5) { const k = Math.exp(-3 * dt); this.yaw *= k; this.pitch *= k; }
    const mira = A.mira, dietro = ST.look === 1, lt = ST.look === 2 ? 1.3 : ST.look === 3 ? -1.45 : dietro && !mira ? 2.45 : 0; this.lato += (lt - this.lato) * Math.min(1, dt * 11); this.kz += ((dietro && mira ? 1 : 0) - this.kz) * Math.min(1, dt * 9); if (this.kz < 0.004) this.kz = 0;
    let y = clamp(this.yaw + this.lato, -2.6, 2.6), p = this.pitch + (nudo ? (v.two ? (/scooter|vintage|maxi/.test(v.P.k || '') ? 0.24 : 0.36) : v.boat ? 0.18 : 0.1) : A.giu(this.e));
    // voltandosi ci si sporge: a destra verso il mezzo, a sinistra verso il finestrino, sempre un po' avanti
    const O = this.occhio.copy(this.e); O.y += 0.02; O.z += nudo ? (v.two ? 0.03 : 0.085) : -0.08; const d = sst(1.0, 2.2, -y), s = sst(1.0, 2.0, y); O.x += -0.15 * d + 0.05 * s; O.z += 0.1 * d + 0.12 * s;
    if (this.kz > 0) { L.copy(mira.position).sub(O); const q = L.length(); y += giro(Math.atan2(L.x, L.z) - y) * this.kz; p += (-Math.asin(L.y / q) - p) * this.kz; this.zoom = clamp(2 * Math.atan((mira === A.centro ? 0.12 : v.two ? 0.17 : 0.22) / q) * 57.3, 9, 40); }
    // la camera è legata al veicolo; in piega e nei sobbalzi la testa si raddrizza un po'
    const R = G.matrixWorld.elements; F.set(R[8], R[9], R[10]).normalize(); U.set(R[4], R[5], R[6]).normalize(); const kr = v.plane ? 0 : v.two ? 0.5 : v.boat ? 0.35 : 0.2; if (kr) { E.copy(Y).addScaledVector(F, -F.y).normalize(); U.lerp(E, kr).normalize(); }
    L.crossVectors(U, F).normalize(); U.crossVectors(F, L); Q1.setFromRotationMatrix(M4.makeBasis(L.negate(), U, F.negate())); Q1.multiply(Q2.setFromAxisAngle(Y, y)).multiply(Q2.setFromAxisAngle(T.set(1, 0, 0), -p));
    const c = this.camera; c.position.copy(O).applyMatrix4(G.matrixWorld); c.quaternion.copy(Q1);
    const f0 = (v.two ? 74 : 67) + (this.calmo() ? 0 : Math.min(car.speed, 60) * 0.1 + 6 * (car.nosF || 0)); this.f0 = f0; this.lente(dt, f0 + ((this.zoom || 30) - f0) * this.kz, 14); this.fresca = false;
  }
  piedi(dt) {
    const { ST, HERO, hero, BOARD } = this, H = HERO.matrixWorld; this.testa(H, T); const k = this.fresca ? 1 : 1 - Math.exp(-13 * dt); this.e.lerp(T, k);
    if (BOARD.on) {   // salendo e scendendo lo sguardo segue il corpo e scende un po' su quello che fanno le mani
      const a = HERO.rotation.y; if (!this.preso() && ST.lookT <= 0) { ST.fyaw += giro(a - ST.fyaw) * Math.min(1, dt * 6); ST.fpitch += (0.34 - ST.fpitch) * Math.min(1, dt * 4); } }
    if (ST.lookT > 0) ST.lookT -= dt;
    const lt = ST.look === 1 ? Math.PI : ST.look === 2 ? Math.PI / 2 : ST.look === 3 ? -Math.PI / 2 : 0, a = ST.fyaw + lt, p = ST.fpitch, c = this.camera;
    c.position.copy(this.e); c.position.applyMatrix4(H); const su = (this.ARM().aiming || hero.atk || hero.guard) && !BOARD.on ? 1 : 0; this.mani = (this.mani || 0) + (su - (this.mani || 0)) * Math.min(1, dt * 10); const av = 0.11 - 0.05 * Math.max(0, Math.sin(p));   // guardando giù l'occhio arretra: si vede il petto, non attraverso
     c.position.x += Math.sin(a) * av; c.position.z += Math.cos(a) * av; c.position.y += 0.03;
    if (BOARD.on) { const R = this.HM.J.head.matrixWorld.elements; c.position.x += R[8] * 0.07; c.position.y += 0.05 + R[9] * 0.04; c.position.z += R[10] * 0.07; }   // chinandosi si guarda da davanti al viso, non da dentro la spalla
    c.quaternion.setFromEuler(EU.set(-p, a + Math.PI, 0, 'YXZ')); this.lente(dt, 66 - 14 * ST.aimK + (this.calmo() ? 0 : 6 * clamp((hero.speed - 6) / 3, 0, 1)), 5); this.fresca = false;
  }

  // ---- l'abitacolo di quello che si guida
  ab(N) {
    if (this.A && this.A.M === N && this.A.g0 === N.group && this.A.m0 === N.mat) return this.A; this.lascia(); const A = this.A = new Abitacolo(N); A.m0 = N.mat; this.cotto(A, 3); return A;
  }
  lascia() { const A = this.A; if (!A) return; this.A = null; this.cotto(A, 1); A.butta(); }
  // l'abitacolo cotto nella scocca (col volante fermo) si ritira finché c'è quello vero
  cotto(A, k) { if (!A.chiuso) return; const M = A.M, m = k < 2 ? A.m0 : M.mat, u = m && m.userData.u; if (u && u.uShell) u.uShell.value = k; const c = M.group.getObjectByName('abitacolo'); if (c) c.visible = k < 2; }

  // ---- il disegno
  capo(si) {   // la testa del personaggio: via (false) solo mentre si disegna dai suoi occhi, che lo specchio di un negozio e l'ombra la vogliono
    const J = this.HM.J; J.head.visible = si; if (si) { const v = this.via; if (v) { v.m.geometry = v.g; this.via = null; } return; }
    const B = this.HM.body(); if (!B || this.via) return; const m = B.mesh, g = m.geometry, u = g.userData; if (g.groups.length < 2) return;
    // un'altra geometria con gli stessi vertici e senza i triangoli legati all'osso della testa: viso, occhi, capelli. Si fa una volta per aspetto
    if (!u.senza) {
      const I = g.index.array, si_ = g.attributes.skinIndex, sw = g.attributes.skinWeight, h = B.ossoTesta, w = new Uint8Array(si_.count), n = u.f + u.body, R = [], T = u.senza = new THREE.BufferGeometry();
      for (let i = 0; i < w.length; i++) { let k = 0; for (let j = 0; j < 4; j++) if (si_.array[i * 4 + j] === h) k += sw.array[i * 4 + j]; w[i] = k > 90 ? 1 : 0; }
      for (let i = u.f; i < n; i += 3) if (!(w[I[i]] || w[I[i + 1]] || w[I[i + 2]])) R.push(I[i], I[i + 1], I[i + 2]);
      for (const k in g.attributes) T.setAttribute(k, g.attributes[k]); T.setIndex(new THREE.BufferAttribute(I instanceof Uint32Array ? new Uint32Array(R) : new Uint16Array(R), 1)); T.addGroup(0, R.length, g.groups[1].materialIndex); T.boundingSphere = g.boundingSphere; T.boundingBox = g.boundingBox; g.addEventListener('dispose', () => T.dispose());
    }
    this.via = { m, g }; m.geometry = u.senza;
  }
  // prima del mondo. true: il vicino è già sullo schermo, il mondo va disegnato senza pulire
  disegna(dt) {
    const m = this.era, v = this.VISTA(); v.prima = -1; if (m !== 'guida' && m !== 'piedi' || !this.HERO.parent) return false;
    const R = this.renderer, c = this.camera, cv = this.cv, S = this.S, N = this.NOW(), A = m === 'guida' ? this.A : null, au = R.shadowMap.autoUpdate, K = [this.HERO];
    if (A) { this.HERO.visible = true; { const l = A.chiuso && !!this.HIRE().p; if (l !== !!A.leggero) { A.leggero = l; this.cotto(A, l ? 1 : 3); } }   // col passeggero si usa l'interno cotto nella scocca: lui si disegna col mondo, e questo lo coprirebbe
      A.passo(dt, this.car, this.SEATED, this.occhio); K.push(A.G); if (!A.chiuso) K.push(N.group); }
    cv.position.copy(c.position); cv.quaternion.copy(c.quaternion); cv.fov = c.fov; if (m === 'piedi' && this.mani > 0.01) {   // pugni e armi: le braccia si inquadrano da un filo più in basso e più larghe, il mondo resta com'è
      cv.fov += 12 * this.mani; cv.position.y -= 0.09 * this.mani; cv.position.add(F.set(0, 0, 0.05 * this.mani).applyQuaternion(c.quaternion)); }
    cv.aspect = c.aspect; cv.updateProjectionMatrix(); cv.updateMatrixWorld();
    const sole = this.sole, cielo = this.cielo, s0 = sole.intensity, h0 = cielo.intensity, dentro = A && A.chiuso && !A.P.aperta; if (dentro) { sole.intensity *= 0.42; } NOTTE.value = dentro ? 0.05 + 0.1 * this.DN.lamps : 0.03;
    S.children = [...this.luci, this.scoppi(), ...K]; R.shadowMap.autoUpdate = false; this.capo(false); const gl = R.getContext(); gl.depthRange(0, FETTA);
    try { R.render(S, cv); } finally { gl.depthRange(0, 1); this.capo(true); R.shadowMap.autoUpdate = au; sole.intensity = s0; cielo.intensity = h0; S.children = []; }
    // nel mondo questi pezzi non si ridisegnano (js/vista.js)
    v.prima = ++this.n; const segna = (o) => { o._prima = this.n; for (const q of o.children) segna(q); }; segna(this.HERO); if (A && !A.chiuso) N.group.traverse((o) => { if (o.isMesh && !(o.material.transparent)) o._prima = this.n; });
    if (A && A.chiuso) N.group.traverse((o) => { const w = o.material; if (o.isMesh && w && !Array.isArray(w) && w.transparent && w.metalness !== undefined) o._prima = this.n; });
    R.autoClear = false; return true;
  }
  finito() { this.renderer.autoClear = true; }

  // lo specchio sempre vivo costa un terzo di disegno in più: solo se il gioco va già sopra i 50 fotogrammi, se no per un minuto torna finto
  fluido() {
    const t = performance.now(), d = t - (this.tf || 0); this.tf = t; if (d < 250) this.fm = (this.fm ?? 16) + (d - (this.fm ?? 16)) * 0.03; if (this.fm > 21) { this.lento = t + 60000; this.fm = 16; } return !(t < this.lento);
  }
  // ---- lo specchio vero, prima di tutto il resto
  specchio() {
    const A = this.A; if (this.era !== 'guida' || !A || !A.mira) { SPECCHI.uK.value = 0; return; }
    const R = this.renderer, c = this.camera, N = this.NOW(), viva = this.OPT.q === 'high' && !this.isTouch && this.fluido(), chiede = this.kz > 0.02; let si = chiede;
    if (viva && !si) { F.set(0, 0, -1).applyQuaternion(c.quaternion); const w = Math.tan(c.fov * Math.PI / 360) * c.aspect; for (const q of A.sp) { T.setFromMatrixPosition(q.matrixWorld).sub(c.position).normalize(); if (T.dot(F) > Math.cos(Math.atan(w) + 0.1)) si = true; } }
    this.kr = viva ? 1 : clamp(this.kr + (chiede ? 1 : -1) * 0.075, 0, 1); SPECCHI.uK.value = viva ? 1 : sst(0, 1, this.kr) * (this.rt ? 1 : 0); SPECCHI.uS.value.copy(this.DN.top); SPECCHI.uO.value.copy(this.DN.hor);
    if (!si || (this.ng = (this.ng || 0) + 1) % (chiede ? 2 : 3) && this.rt && this.di === A) return;
    const lato = A.solo === 'lato', w = lato ? 288 : 576, h = lato ? 256 : 144; if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); SPECCHI.tMap.value = this.rt.texture; } else if (this.rt.width !== w) this.rt.setSize(w, h); this.di = A;
    const v = VEHICLES[N.veh], P = v.P, W = P.W || 0.9, H = P.hr || 1.4, D = (P.L || 4) / 2, k = this.cs, G = N.group, o = this.scene; k.position.set(lato ? W + 0.1 : 0, lato ? H * 0.8 : H * 0.72, lato && !v.two ? 0.3 : -D + 0.1).applyMatrix4(G.matrixWorld); F.setFromMatrixColumn(G.matrixWorld, 2).negate(); k.up.set(0, 1, 0); T.copy(k.position).add(F); k.lookAt(T);
    k.aspect = w / h; k.fov = lato ? 32 : 17; k.updateProjectionMatrix(); k.updateMatrixWorld();
    const au = R.shadowMap.autoUpdate, vG = G.visible, vH = this.HERO.visible, f = o.fog, n0 = f.near, f0 = f.far, vi = this.VISTA(), pr = vi.prima; vi.prima = -1; G.visible = this.HERO.visible = false; R.shadowMap.autoUpdate = false; const lon = chiede ? 185 : 100; f.near = Math.min(n0, lon * 0.35); f.far = Math.min(f0, lon); if (k.far !== lon + 5) { k.far = lon + 5; k.updateProjectionMatrix(); }   // dietro si vede fin dove la nebbia chiude: il resto non si disegna
    this.cityLights(k); R.setRenderTarget(this.rt); try { vi.specchio(k); } finally { R.setRenderTarget(null); G.visible = vG; this.HERO.visible = vH; R.shadowMap.autoUpdate = au; f.near = n0; f.far = f0; vi.prima = pr; }
    this.calls = R.info.render.calls;
  }
}
const EU = new THREE.Euler();
