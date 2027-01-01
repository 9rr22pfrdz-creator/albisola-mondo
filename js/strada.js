// Prova su strada (strada.html, FISICA.md): le vie vere attorno a piazza dei Mille con la fisica nuova dei veicoli (js/telaio*.js), accanto a quella del gioco.
// Usa il mondo, i modelli e chi guida del gioco senza cambiarli. Qui: scena, comandi, camere, strumenti, cadute, regolazioni, confronto.
import * as THREE from 'three';
import { immagine } from './leggera.js?v=gt100';
import { World, makeTextures, makeMaterials } from './world.js?v=gt100';
import { Car, DRIVE } from './car.js?v=gt100';
import { CarAudio } from './audio.js?v=gt100';
import { VEHICLES, VEH, specOf, driveModel } from './vehicles.js?v=gt100';
import { caricaAuto, provvisorio, chiediGuidata } from './auto.js?v=gt100';
import { setCarLevel, playerCar } from './models.js?v=gt100';
import { Sgommate } from './sgommate.js?v=gt100';
import { Mare } from './mare.js?v=gt100';
import { Dmg, passoUrti } from './damage.js?v=gt100';
import { accartoccia } from './impatto.js?v=gt100';
import { Glass } from './glass.js?v=gt100';
import { FX } from './fx.js?v=gt100';
import { Ombre } from './ombre.js?v=gt100';
import { Walker, makeHero } from './foot.js?v=gt100';
import { loadPersona, PERSONA } from './persona.js?v=gt100';
import { Pilota } from './pilota.js?v=gt100';
import { montaDue } from './duerote.js?v=gt100';
import { Fisica, SCHIANTO, disarciona, dintorni } from './schianto.js?v=gt100';
import { loadSignFonts } from './signs.js?v=gt100';
import { DN, dnUpdate, dnMaterials, lampSetup, telaOmbra, bordoOmbra } from './daynight.js?v=gt100';
import { fariSetup, fariFine } from './fari.js?v=gt100';
import { luceSetup } from './luce.js?v=gt100';
import { ARIA, ARIA_GLSL, ariaNebbia, ariaTono } from './aria.js?v=gt100';
import { leggiLontano } from './lontano.js?v=gt100';
import { lontanaSetup } from './ombralontana.js?v=gt100';
import { keepPrograms } from './progs.js?v=gt100';
import { filtroTrame } from './filtro.js?v=gt100';
import { risparmi, facce, ordine } from './risparmi.js?v=gt100';
import { CIELO } from './bagliori.js?v=gt100';
import { Telaio, clamp, lerp, sst } from './telaio.js';
import { DATI } from './telaio_dati.js';
import { GuidaAuto, REG_AUTO, TIPI_AUTO } from './telaio_auto.js';
import { Due, GuidaDue, DATI_DUE, REG_DUE, TIPI_DUE, DUE_R } from './telaio_due.js';
import { REG_URTI } from './telaio_urti.js';
import { Mondo, datiDi } from './telaio_mondo.js';
import { moto } from './due_modello.js';
import { PilotaDue, PIL } from './due_pilota.js';
import { camera as segueDue, nuovaCamera, CAMERA, liscia } from './due_camera.js';
import { LUNGO, CORTO } from './strada_giri.js';
import { pilota } from './strada_via.js';
import { MEZZI, AIUTI, AUTO_R, CONFRONTO, RIGHE, CARATTERE, COM0, COM_A, COM_M, VERI, interi } from './strada_voci.js';
import { barre, segna, voci } from './palestra_barre.js?v=gt100';

const V = 'gt100', $ = (s) => document.querySelector(s), Q = new URLSearchParams(location.search), tocco = matchMedia('(pointer: coarse)').matches, giusta = (v, d = 0) => v.toFixed(d).replace('.', ','), hyp = Math.hypot, PI = Math.PI;
const QN = Q.get('q') || (tocco ? 'mid' : 'high'), QUAL = { low: { dpr: 1, ombra: 0, near: 260, far: 2600 }, mid: { dpr: 1.5, ombra: 1024, near: 330, far: 3200 }, high: { dpr: 2, ombra: 1536, near: 420, far: 4000 } }[QN];
const dico = (t, p) => { $('#carica p').textContent = t; if (p !== undefined) $('#carica i').style.width = Math.round(p * 100) + '%'; };
const SALVA = 'strada.v2', MEM = (() => { try { return JSON.parse(localStorage.getItem(SALVA)) || {}; } catch { return {}; } })(), salva = () => { try { localStorage.setItem(SALVA, JSON.stringify(MEM)); } catch { /* senza memoria si parte sempre dai valori di serie */ } };
if (tocco) document.body.classList.add('tocco');

// ---------------------------------------------------------------- la scena, come in js/main.js
fariSetup(1, 2); luceSetup(false); lampSetup(6); fariFine(); lontanaSetup(false); bordoOmbra(QN === 'high' && !tocco);
const PERSONA_OK = loadPersona('?v=' + V); caricaAuto('?v=' + V); const json = (f, s) => fetch(f + '?v=' + V).then((r) => (r.ok ? r.json() : s)).catch(() => s);
dico('Carico la mappa…', 0.05);
const [meta, GARS, DOORS, HOMES, SCALE] = await Promise.all([json('data/meta.json'), json('data/garages.json', []), json('data/negozi.json', []), json('data/case.json', []), json('data/scale.json', null)]); DOORS.push(...HOMES);
dico('Carico il paesaggio…', 0.15); const far = await leggiLontano('data/lontano.bin?v=' + V);
const renderer = new THREE.WebGLRenderer({ antialias: QN !== 'low', powerPreference: 'high-performance' }); risparmi(); facce(renderer); ordine(renderer); keepPrograms(renderer); filtroTrame(renderer); renderer.debug.checkShaderErrors = Q.has('shader');
let dpr = Math.min(devicePixelRatio || 1, QUAL.dpr); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight); renderer.outputColorSpace = THREE.SRGBColorSpace; ariaTono(renderer); renderer.shadowMap.enabled = QUAL.ombra > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.matrixAutoUpdate = false; scene.fog = ariaNebbia(new THREE.Fog(0, 250, QUAL.far * 0.9)); const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, QUAL.far + 2000);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; centra(); });
function centra() { const p = $('#pannello'), w = p.classList.contains('chiuso') || innerWidth < 900 ? 0 : p.offsetWidth; if (w) camera.setViewOffset(innerWidth, innerHeight, w / 2, 0, innerWidth, innerHeight); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }   // a pannello aperto il mezzo sta in mezzo a quel che si vede
const hemi = new THREE.HemisphereLight('#dfeeff', '#8a7f6a', 1.25), sun = new THREE.DirectionalLight('#fff1dc', 2.6); scene.add(hemi, sun, sun.target); sun.castShadow = renderer.shadowMap.enabled;
if (sun.castShadow) { Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.06; sun.shadow.radius = QN === 'high' && !tocco ? 2 : 1; telaOmbra(sun, QUAL.ombra); }
const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uAria: { value: ARIA }, uVuoto: CIELO, sunDir: { value: DN.sunDir } },
  vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }',
  fragmentShader: `${ARIA_GLSL}uniform vec3 sunDir; uniform float uVuoto; varying vec3 vd; void main(){ vec3 d = normalize(vd); vec3 c = ariaCielo(d); float s = dot(d, sunDir); if (s > 0.97) c += vec3(1.0, 0.86, 0.62) * pow(s, 600.0) * 3.0 * clamp(1.0 + d.y * 16.0, 0.0, 1.0); gl_FragColor = vec4(c, uVuoto);\n#include <colorspace_fragment>\n}` })); sky.renderOrder = 50; scene.add(sky);
const MARE = new Mare(scene, { q: QN, far: QUAL.far + 2000 }); MARE.load('?v=' + V); dico('Carico i palazzi…', 0.25);
const TX = makeTextures(), [atlas, tinta, muri, muriM] = await Promise.all([immagine('data/atlas.webp?v=' + V, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }), immagine('data/atlas_tint.png?v=' + V, { format: THREE.RedFormat }), immagine('data/atlas_muri.webp?v=' + V, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }), immagine('data/atlas_muri_m.png?v=' + V, { format: THREE.RGFormat, anisotropy: 4 })]);
const MT = makeMaterials(TX, atlas, tinta, muri, muriM); MARE.wet(MT.river, 3.3, 0.42, 1); MARE.wet(MT.water); MARE.wet(MT.pool, 4.2); await Promise.race([loadSignFonts(), new Promise((r) => setTimeout(r, 4000))]);
const world = new World(scene, meta, far, MT, { nearR: QUAL.near, doors: DOORS, scale: SCALE, gars: GARS, bassa: QN === 'low', q: QN, renderer, vetrine: [] });
if (self.RIQUADRI) for (const k of [...world.exists.keys()]) if (!self.RIQUADRI.has(k)) world.exists.delete(k);   // nella pagina pubblicata ci sono solo i riquadri attorno al giro: oltre resta il paesaggio lontano
DN.mode = 'auto'; DN.hour = +Q.get('ora') || 10.4; DN.speed = 0; dnUpdate(0); const SOLE = new THREE.Vector3();
const giorno = () => { dnUpdate(0); dnMaterials(); SOLE.copy(DN.dir); sun.color.copy(DN.light); sun.intensity = DN.lightI; hemi.color.copy(DN.hemiSky); hemi.groundColor.copy(DN.hemiGround); hemi.intensity = DN.hemiI; MARE.light(SOLE); setCarLevel(0.12 + 0.88 * DN.level); sun.shadow.intensity = 1; }; giorno();
{ const p = CORTO[0]; let n = 0; world.update(p[0], p[1], 60); while ((world.pending() > 0 || world.tiles.size < 4) && n++ < 900) { await new Promise((r) => setTimeout(r, 30)); world.update(p[0], p[1], 60); dico('Costruisco le vie attorno a piazza dei Mille…', 0.35 + 0.55 * Math.min(1, world.tiles.size / 14)); if (world.tiles.size >= 12 && world.pending() === 0) break; } }
dico('Preparo i mezzi…', 0.93); await PERSONA_OK; montaDue(Car); playerCar('#0b0c0f', renderer);   // playerCar: prepara i riflessi delle carrozzerie

// ---------------------------------------------------------------- il mondo per la fisica, chi guida, suoni e fumo
const MO = new Mondo(world), FX3 = new FX(scene), VETRI = new Glass(scene), NESSUNO = { cars: [] }, SGO = new Sgommate(scene, world, FX3, tocco, (x, z) => !!(io && io.T) && io.T.ruote.some((r) => r.fondo >= 3 && hyp(r.cx - x, r.cz - z) < 0.8)), OMB = new Ombre(scene, world, !renderer.shadowMap.enabled), audio = new CarAudio(); audio.setVolume(0.7);
const omino = new Walker(world), CHI = makeHero({ look: { top: 'giacca', topC: '#2b3440', bottom: 'jeans', shoes: 'ginnastica' } }); scene.add(CHI.group); CHI.persona(true); if (CHI.helmet) CHI.helmet(true); const SELLA_ = new Pilota(omino, CHI), PIL_ = new PilotaDue(CHI), CAD = nuovaCamera();   // PIL_: chi guida le moto con la fisica nuova. SELLA_: quello di prima, per il confronto
const RIDE = { scooter: { seat: 0.86, lean: 0.08, arm: 0.95, el: 0.35, thigh: 1.45, knee: 1.35 }, maxi: { seat: 0.86, lean: 0.02, arm: 1.0, el: 0.3, thigh: 1.5, knee: 1.25 }, naked: { seat: 0.93, lean: 0.3, arm: 0.9, el: 0.4, thigh: 1.0, knee: 1.75 }, sport: { seat: 0.93, lean: 0.75, arm: 1.25, el: 0.2, thigh: 1.05, knee: 2.0 }, enduro: { seat: 0.99, lean: 0.25, arm: 0.85, el: 0.45, thigh: 0.95, knee: 1.6 } };   // le pose in sella di js/main.js
// i caratteri. In memoria resta il nome di quello scelto, oppure i valori a mano: così se un giorno cambiano i numeri di serie, chi ha scelto «Realistica» ha quelli nuovi
const TIPI = { auto: TIPI_AUTO, moto: TIPI_DUE }, BASE = { auto: { ...REG_AUTO, ...VERI, svolte: 1 }, moto: { ...REG_DUE, ...VERI, svolte: 1.6, finoA: 60, corpo: 0.45, torna: 1.25, mani: 1.15 } }, VOCI = { auto: AUTO_R, moto: DUE_R }, tipoDi = (n, t) => { const q = TIPI[n].find((q) => q[0] === t); return q && interi(BASE[n], q[1]); };
// i controlli elettronici spenti stanno per conto loro in memoria (MEM.spenti), perché valgono per qualunque carattere. Solo «Senza aiuti» li spegne tutti, e intanto tiene da parte com'erano
// (MEM.prima), per rimetterli così quando si sceglie un altro carattere. Chi aveva salvato i valori quando c'era una manopola sola, e l'aveva a zero, se li ritrova spenti
const SENZA = 'Senza aiuti', CHI_A = { auto: AIUTI.auto.map((q) => q[0]), moto: AIUTI.moto.map((q) => q[0]) }, spenti = (n) => CHI_A[n].filter((k) => !TAR[n][k]);
// chi aveva già mosso un cursore ha salvati tutti i valori di prima: quelli cambiati di serie (e solo quelli rimasti com'erano) si lasciano andare, una volta sola
if (!MEM.v3) { const m = MEM.moto && MEM.moto.val; if (m) for (const [k, v] of [['svolte', 1], ['corpo', 0.25], ['torna', 1], ['mani', 1]]) if (m[k] === v) delete m[k]; MEM.v3 = 1; salva(); }
const parti = (n) => { const m = MEM[n] || {}, b = BASE[n], o = { ...b, ...tipoDi(n, m.tipo || (m.val ? '' : TIPI[n][0][0])) }; if (m.val) for (const k in b) if (Number.isFinite(m.val[k])) o[k] = m.val[k]; const s = MEM.spenti && MEM.spenti[n], zero = m.tipo === SENZA || o.aiuti < 0.05; for (const k of CHI_A[n]) o[k] = (Array.isArray(s) ? s.includes(k) : zero) ? 0 : 1; o.aiuti = o.aiuti < 0.05 ? b.aiuti : Math.max(0.3, o.aiuti); return o; }, TAR = { auto: parti('auto'), moto: parti('moto'), com: { ...COM0, ...MEM.com } };
const qualTipo = (n) => TIPI[n].find((q) => { const w = interi(BASE[n], q[1]); return Object.keys(BASE[n]).every((k) => CHI_A[n].includes(k) || Math.abs(w[k] - TAR[n][k]) < 1e-6); });
let nuova = MEM.nuova !== false, mezzo = MEZZI[MEM.mezzo] ? MEM.mezzo : 'ponente', giro = MEM.giro === 'lungo' ? LUNGO : CORTO, io = null, caduta = null; const inp = { gas: 0, freno: 0, sterzo: 0, mano: 0, peso: 0, dietro: 0 }, SOSTE = new Map();

// il modello di un veicolo. Se la forma intera non è ancora arrivata si vede quella semplice, e si cambia appena c'è
const BOZZE = new Set(), modello = (i, col) => { const M = driveModel(i, col); M.lamps = (b, r) => { M.u.uLamp.value.y = b ? 1 : 0; void r; }; if (M.bozza) BOZZE.add(M); M.col = col; return M; };
function rifinisci() { for (const M of BOZZE) { if (provvisorio(VEHICLES[M.veh].P)) continue; BOZZE.delete(M); if (M.via) continue; const n = driveModel(M.veh, M.col); M.group.clear(); M.group.add(...[...n.group.children]); M.wheels = n.wheels; M.mat = n.mat; M.u = n.u; M.ala = n.ala; M.dis = n.dis; } }
// il mezzo che si guida. T: la fisica nuova, C: quella del gioco (una delle due). snod: la moto snodata col pilota vivo, che va solo con la fisica nuova. Camera, strumenti, suoni e chi guida leggono solo questi
class Mezzo {
  constructor(k, col) {
    const i = VEH[k], v = VEHICLES[i], due = !!v.two, snod = due && nuova; Object.assign(this, { k, i, v, P: v.P, due, snod, S: specOf(i), D: due ? DATI_DUE[k] : DATI[k] || datiDi(v, specOf(i)), T: null, C: null, dmg: null, giuA: 0, giuD: 0, giuS: 0, giuX: 0, ax: 0, ay: 0, u0: 0, sm: 0, rpm: 800 }); this.M = snod ? moto(k, col, this.D) : modello(i, col); this.M.veh = i; scene.add(this.M.group);
    const f = this.M.wheels.filter((w) => w.front), z = f.reduce((s, w) => s + w.steer.position.z, 0) / (f.length || 1); this.oz = this.D.wb * (1 - this.D.davanti) - z; this.sel = due ? RIDE[v.P.k] || RIDE.scooter : null; this.zs = /scooter|vintage|maxi/.test(v.P.k) ? -0.28 : -0.25; this.va = [0, 0, 0]; this.tv = 0;
  }
  metti(x, z, yaw, y) {
    if (this.T) MO.togli(this.T); this.T = this.C = null; if (nuova) this.T = MO.aggiungi(this.due ? new Due(MO, this.D, new GuidaDue(TAR.moto)) : new Telaio(MO, this.D, new GuidaAuto(TAR.auto))).metti(x, z, yaw, y ?? null);
    else { const c = this.C = new Car(world, this.S); c.assist = spenti('auto').length < CHI_A.auto.length; c.auto = true; c.drive = DRIVE.gt63; c.place(x, z, yaw, y); } this.v0 = [0, 0, 0]; this.va = [0, 0, 0]; this.leggi(0); this.fisso = true;
  }
  leggi(dt) {
    const t = this.T, c = this.C, u = this.u; if (t) { this.x = t.p[0]; this.z = t.p[2]; this.y = t.p[1] - t.h; this.vx = t.v[0]; this.vy = t.v[1]; this.vz = t.v[2]; this.yaw = t.yaw; this.u = t.u; this.vl = t.vl; this.r = t.om[1]; this.lean = t.lean; this.marcia = t.marcia; this.rpm = t.rpm; this.aria = t.ruote.every((w) => w.aria); this.att = (t.guida && t.guida.att) || {}; }
    else { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); this.x = c.x; this.z = c.z; this.y = c.y; this.vx = s * c.u + k * c.v; this.vz = k * c.u - s * c.v; this.vy = c.vy || 0; this.yaw = c.yaw; this.u = c.u; this.vl = c.v; this.r = c.r; this.lean = this.due ? c.lean : c.roll + c.bodyRoll; this.marcia = c.gear; this.rpm = c.rpm; this.aria = !!c.air; this.att = {}; }
    this.vel = hyp(this.vx, this.vz); if (dt > 0) { const k = Math.min(1, dt * 9); this.ax += ((this.u - u) / dt / 9.81 - this.ax) * k; this.ay += (this.r * this.u / 9.81 - this.ay) * k; }
  }
  passo(dt, I) {   // tutti i veicoli insieme: è così che si toccano fra loro, con spinte uguali e contrarie
    this.v1 = this.v0; this.v0 = [this.vx, this.vy, this.vz]; if (this.vel > hyp(this.va[0], this.va[2])) { this.va = this.v0; this.vt = 0; } else if ((this.vt += dt) > 0.25) { this.va = this.v1; this.vt = 0; }   // va: la velocità di un attimo fa, che è quella con cui parte chi viene sbalzato
    MO.passo(dt, (t) => (t === this.T ? I : null)); if (!this.T) { const c = this.C, o = this.I || (this.I = {}); Object.assign(o, { thr: I.gas, brk: I.freno, steer: I.sterzo, hand: I.mano, analog: !I.tasti, nos: 0, peso: I.peso, wh: 0 }); if (this.due && I.peso < -0.3 && I.gas > 0.2) o.brk = 0; c.update(dt, o); for (const e of c.events) if ((e.t === 'hit' || e.t === 'auto') && e.v > 1) colpo({ t: 'urto', v: e.v, x: e.x ?? c.x, z: e.z ?? c.z, nx: e.nx || 0, nz: e.nz || 0 }); c.events.length = 0; if (c.whLoop) { c.whLoop = false; this.giu = 'impennata'; } }
    this.leggi(dt);
  }
  danni() { return this.dmg || (this.dmg = new Dmg(this.M)); }
  via() { if (this.T) MO.togli(this.T); scene.remove(this.M.group); this.M.via = true; if (this.dmg) this.dmg.dispose(); }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion();
// un'auto, o una due ruote in sosta, sul corpo della fisica nuova: l'origine del modello è a terra, sotto il baricentro
function disegna(t, M, oz) {
  const R = t.R, g = M.group; M1.set(R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, 0, 0, 0, 1); g.quaternion.setFromRotationMatrix(M1); V1.set(-t.d[0], -t.h - t.d[1], oz - t.d[2]).applyQuaternion(g.quaternion); g.position.set(t.p[0] + V1.x, t.p[1] + V1.y, t.p[2] + V1.z);
  for (let i = 0; i < M.wheels.length; i++) { const w = M.wheels[i], r = t.ruote[t.due ? (w.front ? 0 : 1) : (w.front ? 0 : 2) + (w.steer.position.x > 0 ? 0 : 1)]; if (w.front) w.steer.rotation.y = r.del; w.spin.position.y = clamp(r.s, -0.12, 0.1); w.spin.rotation.x = r.gi % (2 * PI); }
}
function disegnaVecchia(m) {   // come in js/main.js
  const k = m.C, g = m.M.group; g.position.set(k.x, k.yS + 0.02, k.z); if (k.rib) { g.position.copy(k.rib.pos); g.quaternion.copy(k.rib.quat); } else { g.rotation.set(0, 0, 0); g.rotateY(k.yaw); g.rotateX(-k.pitch - k.bodyPitch); if (m.due) { const f = Math.sin(k.yaw), h = Math.cos(k.yaw), gira = (b, an) => { g.position.x -= f * b * (1 - Math.cos(an)); g.position.z -= h * b * (1 - Math.cos(an)); g.position.y += Math.abs(b * Math.sin(an)) + k.S.r * (1 - Math.cos(an)); g.rotateX(-an); }; if (k.wh > 0.001) gira(k.S.b, k.wh); else if (k.stp > 0.001) gira(-k.S.a, -k.stp); const l = clamp(k.lean, -1.3, 1.3); g.rotateZ(-l + SELLA_.tilt); g.position.y += 0.07 * (1 - Math.cos(l)) - 0.018; } else g.rotateZ(clamp(-k.roll, -0.3, 0.3) - k.bodyRoll); }
  const inR = m.due ? 0 : Math.sin(k.bodyRoll), inS = m.due ? 0 : Math.sin(k.pitch + k.bodyPitch); for (const w of m.M.wheels) { if (!m.due) w.spin.position.y = clamp((w.front ? k.hF : k.hB) - k.dS - inS * (w.front ? k.pw : -k.pw), -0.09, 0.07) + w.steer.position.x * inR; w.spin.rotation.x = (k.wheelRot + (w.front ? 0 : k.rotR || 0)) % (2 * PI); if (w.front) w.steer.rotation.y = k.steer; }
}

// ---------------------------------------------------------------- urti e cadute
let scossa = 0; // Il suolo per chi è stato sbalzato. Dietro un muro di sostegno il terreno è più alto: una gamba che entra nel muro non deve trovarselo sopra la testa, ci resterebbe appesa
const FI = new Fisica({ suolo: (x, z, y) => { const g = world.surfaceAt(x, z, y, 0.5); return g > y + 0.25 ? Math.min(g, io.y) : g; }, mu: SCHIANTO.strada });
// i muri di sostegno per chi ci sbatte: la mappa ne dà solo il filo, spesso pochi centimetri, e qui diventano pieni dalla parte della terra
function sostegni(x, y, z, O) {
  VIC.length = 0; world.nearColliders(x, z, 9, VIC); for (const c of VIC) {
    const s = c.seg; if (!s || c.r || c.w && c.w.dead) continue; const ex = s[2] - s[0], ez = s[3] - s[1], l = hyp(ex, ez); if (l < 0.05) continue; const nx = ez / l, nz = -ex / l, t = clamp(((x - s[0]) * ex + (z - s[1]) * ez) / (l * l), 0.02, 0.98), mx = s[0] + ex * t, mz = s[1] + ez * t, a = world.surfaceAt(mx + nx * 0.5, mz + nz * 0.5, y + 1, 0.5), b = world.surfaceAt(mx - nx * 0.5, mz - nz * 0.5, y + 1, 0.5); if (Math.abs(a - b) < 0.6) continue;
    const q = a > b ? 2 : -2; O.push({ r: [s[0], s[1], s[2], s[3], s[2] + nx * q, s[3] + nz * q, s[0] + nx * q, s[1] + nz * q], y0: Math.min(a, b) - 2, y1: Math.max(a, b) });
  } return O;
}
const VIC = [];
function colpo(e, m = io) {
  const k = clamp(e.v / 14, 0, 1), mio = m === io, y = e.y ?? m.y + 0.5; if (e.t === 'terra') { if (mio) { audio.thud(Math.min(3, 0.3 + e.v * 0.3)); scossa = Math.max(scossa, e.v * 0.03); } if (m.vel > 3 && !m.due) FX3.sparks(e.x, y + 0.05, e.z, Math.min(8, 2 + e.v | 0), m.vx * 0.5, m.vz * 0.5); return; }   // la scocca che batte per terra
  if (mio) { audio.thud(Math.min(5, 0.4 + e.v * 0.32)); scossa = Math.max(scossa, e.v * 0.04); } if (e.v > 3) FX3.sparks(e.x, y, e.z, Math.min(14, e.v | 0), m.vx * 0.3, m.vz * 0.3);
  if (e.t !== 'urto' || m.due) { if (m.due && mio && !m.T && e.v > 5) m.giu = 'urto'; return; } if (e.v < 1.2) return;
  const s = Math.sin(m.yaw), c = Math.cos(m.yaw), dx = e.x - m.x, dz = e.z - m.z, lx = dx * c - dz * s, lz = dx * s + dz * c - (m.oz || 0), nx = e.nx * c - e.nz * s, nz = e.nx * s + e.nz * c; m.danni().hit(lx, lz, nx, nz, 12 + e.v * 16 * (0.5 + k), undefined, 0.01); ammacca(m);
}
// quanto è rientrata la lamiera lo dice la fisica, in metri (muso, coda, fianchi): si vede lo stesso schiacciamento che ha assorbito la botta
function ammacca(m) {
  const q = m.T && m.T.schiaccio; if (!q || m.due) return; const { W } = m.D; if (q.a > m.giuA + 0.04) { accartoccia(m.danni(), q.a - m.giuA, 1, m.T.t); m.giuA = q.a; } if (q.d > m.giuD + 0.04) { accartoccia(m.danni(), q.d - m.giuD, -1, m.T.t); m.giuD = q.d; }
  for (const [k, g, x] of [['s', 'giuS', 1], ['dx', 'giuX', -1]]) if (q[k] > m[g] + 0.05) { const b = m.T.bP, lz = b ? (b[0] - m.x) * Math.sin(m.yaw) + (b[2] - m.z) * Math.cos(m.yaw) - m.oz : 0; m.danni().hit(x * W / 2, clamp(lz, -m.D.coda, m.D.muso), -x, 0, 20 + 240 * (q[k] - m[g]), undefined, 0.01); m[g] = q[k]; }
}
// lamiera contro un muro o un'altra auto, e scocca sull'asfalto: scintille e raschio finché dura
const RAS = { g: null, f: null, k: 0, hz: 1500, n: 0 }; function striscia(dt, m, mio) {
  const t = m.T, v = t.strV || 0, b = t.bP, muro = b && v > 1.5 && t.toc[0] ? clamp(v / 16, 0.1, 1) : 0, terra = m.vel > 1.5 ? t.striscia || 0 : 0, k = Math.max(muro, terra); if (mio) { RAS.k = k; RAS.hz = muro > terra ? 1500 + 60 * v : 950 + 30 * m.vel; } t.bM = 0;   // bM a zero: al prossimo fotogramma il punto è quello che tocca adesso
  if (k > 0.12 && Math.random() < dt * 40 * k) { const p = muro > terra ? b : t.stX; FX3.sparks(p[0], p[1] + 0.06, p[2], 1 + 3 * k | 0, m.vx * 1.6, m.vz * 1.6); }
}
function raschia(dt) {
  const c = audio.ctx; if (!c || !audio.noiseBuf) return; if (!RAS.g) { const s = c.createBufferSource(), f = RAS.f = c.createBiquadFilter(), g = RAS.g = c.createGain(); s.buffer = audio.noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.2; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(audio.master); s.start(); }
  RAS.n += dt * 23; RAS.g.gain.setTargetAtTime(RAS.k * 0.3 * (0.75 + 0.25 * Math.sin(RAS.n) * Math.sin(RAS.n * 2.7)), c.currentTime, 0.04); RAS.f.frequency.setTargetAtTime(RAS.hz * (1 + 0.12 * Math.sin(RAS.n * 1.7)), c.currentTime, 0.05); RAS.u = RAS.k; RAS.k = 0;
}
// che cosa c'è sotto le gomme (r.fondo, da FONDI in js/telaio_mondo.js): su terra, erba e sabbia si alza la polvere, il porfido brontola e lo sterrato raschia
const ROMBO = [null, [0.013, 260, 9], null, [0.02, 420, 16], [0.011, 240, 6], [0.016, 520, 10]]; let polv = 0; function fondo(dt) {   // quanto forte per ogni m/s, hertz da piano, hertz in più per ogni m/s
  const t = io.T; if (!t || caduta) return; let f = 0, w = null; for (const r of t.ruote) if (!r.aria && r.fondo > f) { f = r.fondo; w = r; } const v = io.vel, c = audio.ctx, R = ROMBO[f]; if (!w || v < 1) return;
  if (R && c && audio.roadG) { audio.roadG.gain.setTargetAtTime(Math.min(0.34, v * R[0]), c.currentTime, 0.08); audio.roadF.frequency.setTargetAtTime(R[1] + R[2] * v, c.currentTime, 0.08); }
  if (f < 3 || v < 3) return; polv += dt * Math.min(14, v * 0.9) * (tocco ? 0.5 : 1) * (f === 4 ? 0.3 : 1); if (polv < 1) return; polv = 0; const L = t.ruote.filter((r) => !r.ant && !r.aria && r.fondo >= 3), r = L[Math.random() * L.length | 0]; if (r) FX3.gomma(r.cx, world.surfaceAt(r.cx, r.cz, io.y + 0.6) + 0.1, r.cz, io.vx * 0.3, io.vz * 0.3, clamp(v / 10, 0.7, 1.3), 1);
}
// chi sta in sella: PilotaDue sulla moto snodata, quello di prima su quella del gioco, nessuno in auto
function inSella() {
  CHI.group.visible = io.due; if (io.snod) { SELLA_.off(); PIL_.sali(io.M); return; } if (PIL_.su) PIL_.scendi(); SELLA_.off(); if (io.due) { omino.ride = io.sel; omino.speed = 0; omino.fallen = omino.rise = -1; CHI.snap(); }
}
function cade(m, perche) {
  if (caduta) return; const B = CHI.body(), g = m.M.group, G = CHI.group; g.updateMatrixWorld(true); const V = (perche === 'urto' || perche === 'sbalzato' ? m.va : m.v1 || m.v0).slice(), dv = [m.vx - V[0], 0, m.vz - V[2]], su = perche === 'impennata' || perche === 'stoppie', om = m.T ? -(m.T.om[0] * Math.cos(m.yaw) - m.T.om[2] * Math.sin(m.yaw)) : 0;
  if (m.snod) { PIL_.dentro = false; PIL_.casco.visible = true; } else { V1.set(0, 0, m.zs).applyMatrix4(g.matrixWorld); G.position.copy(V1); G.quaternion.copy(g.quaternion); } const q = G.quaternion.toArray();
  if (!m.T) { const t = m.T = MO.aggiungi(new Due(MO, m.D, new GuidaDue(TAR.moto))).metti(m.x, m.z, m.yaw, m.y); t.v = V.slice(); m.C = null; t.om = [0, 0, -Math.sign(m.lean || 1)]; } m.T.guida.caduto = m.T.guida.caduto || perche; SELLA_.off(); Object.assign(omino, { x: G.position.x, y: G.position.y, z: G.position.z, a: m.yaw, ride: null, clip: null, speed: 0 });
  audio.thud(3); FI.svuota(); const r = B && PERSONA.D && B.WQ ? disarciona(FI, PERSONA.D, B, omino, V, dv, { q, ...(su ? { su: 0.2, giro: -om } : {}) }) : null; const l = hyp(V[0], V[2]); caduta = { r, t: 0, fermo: 0, va: l > 3 ? [V[0] / l, V[2] / l] : null }; frase({ impennata: 'Ti sei ribaltato all’indietro', stoppie: 'Ti sei ribaltato in avanti', scivolata: 'Scivolata', sbalzato: 'Sbalzato di sella', urto: 'Sei caduto' }[perche] || 'Sei caduto');
}
// chi sbatte si ferma lì o va avanti, non torna indietro: la fisica dei corpi, quando tira fuori da un muro una gamba che ci è finita dentro, si porta dietro tutto il resto
function indietro(r, va) { for (const n in r.p) { const v = r.p[n].v, q = v[0] * va[0] + v[2] * va[1] + 1; if (q < 0) { v[0] -= q * va[0]; v[2] -= q * va[1]; } } }
function passoCaduta(dt) {
  const k = caduta, r = k.r; k.t += dt; if (r) { if ((k.o = (k.o || 0) - dt) <= 0) { k.o = 0.15; FI.ostacoli = sostegni(omino.x, omino.y, omino.z, dintorni(world, VEHICLES, [[omino.x, omino.y, omino.z, 9]])); } FI.passo(dt); if (k.va) indietro(r, k.va); if (k.t > 0.2 && r.p.hips.v[1] < -0.8) r.suMax = Math.min(r.suMax, 0.8);   // quando ricade non rimbalza: una persona non è una palla
    for (const u of FI.urti) if (u.v > 3 && k.t > (k.s || 0)) { k.s = k.t + 0.25; audio.thud(Math.min(4, 0.6 + u.v * 0.25)); } r.segui(dt); CHI.pose(omino, dt); CHI.group.position.set(omino.x, omino.y, omino.z); CHI.group.rotation.set(0, omino.a, 0); if (r.velocita < 0.25) k.fermo += dt; else k.fermo = 0; }
  if (k.t > 8 || k.t > 1.6 && k.fermo > 1) riprendi();
}
function alzato() { if (!caduta) return; if (caduta.r) { caduta.r.via(); omino.lancio = null; CHI.group.updateMatrixWorld(true); } FI.svuota();   // updateMatrixWorld: la posa di chi è a terra si scrive lì, e deve finire prima di risalire in sella
  caduta = null; omino.fallen = omino.rise = -1; }

// ---------------------------------------------------------------- il giro: frecce a terra, tempi, pilota automatico
const GI = { i: 0, tot: 0, t: 0, on: false, meglio: MEM.meglio || {}, mostra: MEM.mostra !== false, auto: false, s: { i: 0, tot: 0, max: 14 } }, FRE = new THREE.InstancedMesh(freccia(), new THREE.MeshBasicMaterial({ color: '#1763c6', transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide }), 9); FRE.frustumCulled = false; FRE.renderOrder = 2; scene.add(FRE); const DF = new THREE.Object3D();
function freccia() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.9, 0.75, 0, 0.1, 0.75, 0, -0.45, 0, 0, 0.35, -0.75, 0, -0.45, -0.75, 0, 0.1], 3)); g.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 5, 3, 4, 5]); g.computeVertexNormals(); g.index.array.reverse(); return g; }
function doveSono(x, z) { let b = 0, d = 1e9; giro.forEach((p, i) => { const e = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (e < d) { d = e; b = i; } }); return [b, Math.sqrt(d)]; }
function passoGiro(dt) {
  const n = giro.length, x = io.x, z = io.z; let bi = GI.i, bd = 1e9; for (let k = -4; k < 24; k++) { const p = giro[(GI.i + k + n) % n], d = hyp(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = GI.i + k; } } if (bd > 30) { const [b, d] = doveSono(x, z); if (d < 12) { GI.i = b; GI.tot = -1e9; GI.on = false; } } else { GI.tot += bi - GI.i; GI.i = (bi + n) % n; if (!GI.on && io.vel > 1 && GI.tot < -1e8) { GI.tot = GI.i - n; } }
  const passa = GI.i < 6 && GI.iP > n - 30; if (passa) { const nome = giro === LUNGO ? 'lungo' : 'corto', k = nome + '|' + mezzo + '|' + (nuova ? 'n' : 'v'); if (GI.on && GI.tot >= n - 12) { GI.ult = GI.t; if (!GI.auto && (!GI.meglio[k] || GI.t < GI.meglio[k])) { GI.meglio[k] = +GI.t.toFixed(1); MEM.meglio = GI.meglio; salva(); frase('Giro migliore: ' + tempo(GI.t)); } else frase('Giro: ' + tempo(GI.t)); } GI.on = true; GI.t = 0; GI.tot = GI.i; } GI.iP = GI.i; if (!GI.on && io.vel > 0.8 && GI.tot > -50 && GI.i < 8) { GI.on = true; GI.t = 0; } if (GI.on) GI.t += dt;
  FRE.visible = GI.mostra && !GI.auto; if (!FRE.visible) return; const a0 = Math.ceil((GI.i + 3) / 5); for (let j = 0; j < 9; j++) { const i = ((a0 + j) * 5) % n, p = giro[i], q = giro[(i + 1) % n], y = world.surfaceAt(p[0], p[1], io.y + 1.5, 0.5), yq = world.surfaceAt(q[0], q[1], io.y + 1.5, 0.5); DF.position.set(p[0], y + 0.11, p[1]); DF.rotation.set(0, Math.atan2(q[0] - p[0], q[1] - p[1]), 0); DF.rotateX(-Math.atan2(clamp(yq - y, -0.5, 0.5), 2)); DF.scale.set(1.1, 1, 2.1); DF.updateMatrix(); FRE.setMatrixAt(j, DF.matrix); } FRE.instanceMatrix.needsUpdate = true;
}
const tempo = (t) => `${Math.floor(t / 60)}:${giusta(t % 60, 1).padStart(4, '0')}`;
let fraseT = 0; const frase = (t) => { $('#frase').textContent = t; $('#frase').classList.add('su'); fraseT = 2.4; };

// ---------------------------------------------------------------- comandi: tastiera, controller, tocco
const TA = new Set(), DITO = { leva: null, gas: 0, freno: 0, mano: 0 }, PAD = { on: false, b: [] }; let analogico = false;
addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.code; if (/^(Arrow|Space)/.test(k)) e.preventDefault(); if (!e.repeat) { suona(); TA.add(k); if (e.ctrlKey || e.metaKey || e.altKey) return; if (k === 'KeyR') riprendi(); if (k === 'KeyC') cambiaVista(); if (k === 'KeyF') fisica(!nuova); if (k === 'KeyP') autopilota(!GI.auto); const c = /^(Digit|Numpad)[1-4]$/.test(k) && nuova && AIUTI[nome()][k.slice(-1) - 1]; if (c) scatta(c[0]); } });
addEventListener('keyup', (e) => TA.delete(e.code)); addEventListener('blur', () => TA.clear()); const giuT = (...k) => k.some((q) => TA.has(q));
// la levetta, uguale per il dito e per il controller: ferma finché il pollice trema attorno al centro, poi da zero a tutto senza gradini. La curva (piano al centro, decisa in fondo) la fa
// già chi guida nella fisica (dolce, subito): qui non si ripete
const leva = (v, z = TAR.com.zona) => { const a = Math.abs(v); return a <= z ? 0 : Math.sign(v) * Math.min(1, (a - z) / (1 - z)); };
// i tasti sono tutto o niente: la levetta ci arriva come la spingerebbe un pollice, parte e arriva morbida, e più si va forte più piano si muove. A lasciare torna più svelta
function tasti(dt, s) { const a = inp.sterzo, torna = !s || s * a < 0, vm = lerp(3.6, 2.4, sst(8, 35, io.vel)) * (torna ? 1.7 : 1), v = clamp((s - a) * 16, -vm, vm); io.tv += clamp(v - io.tv, -34 * dt, 34 * dt); const n = a + io.tv * dt; if ((s - a) * (s - n) <= 0) { io.tv = 0; return s; } return clamp(n, -1, 1); }
const suona = () => { if (!audio.ctx) { try { audio.start(); } catch { /* senza suono si guida lo stesso */ } } };
function comandi(dt) {
  const due = io.due, a = inp; let g = giuT('KeyW', 'ArrowUp') ? 1 : 0, f = giuT('KeyS', 'ArrowDown') ? 1 : 0, s = (giuT('KeyD', 'ArrowRight') ? 1 : 0) - (giuT('KeyA', 'ArrowLeft') ? 1 : 0), m = giuT('Space') ? 1 : 0, p = (giuT('KeyE') ? 1 : 0) - (giuT('KeyQ', 'ShiftLeft') ? 1 : 0), d = 0, an = false;
  const P = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((q) => q && q.connected && q.buttons.length > 7); if (P) { const z = (v, k) => (Math.abs(v) < k ? 0 : (v - Math.sign(v) * k) / (1 - k)), x = leva(P.axes[0] || 0), y = z(P.axes[1] || 0, 0.4), b = (i) => P.buttons[i] && P.buttons[i].pressed, val = (i) => (P.buttons[i] ? P.buttons[i].value || (P.buttons[i].pressed ? 1 : 0) : 0), giu = (i) => { const q = b(i) && !PAD.b[i]; PAD.b[i] = b(i); return q; };
    if (Math.abs(x) > 0.01 || val(7) > 0.02 || val(6) > 0.02) PAD.on = true; if (PAD.on) { if (Math.abs(x) > 0) { s = x; an = true; } else if (!s) an = true; g = Math.max(g, val(7)); f = Math.max(f, val(6)); if (y) p = -y; m = Math.max(m, b(0) ? 1 : 0); d = b(2) ? 1 : 0; } if (giu(3)) riprendi(); if (giu(4)) cambiaVista(); if (giu(5)) fisica(!nuova); const rx = z(P.axes[2] || 0, 0.15), ry = z(P.axes[3] || 0, 0.15); if (rx || ry) { CAM.gx = -rx * 2.6; CAM.gy = ry * 0.5; CAM.gt = 0.1; } }
  const L = DITO.leva; if (L) { s = leva(clamp(L.dx / 62, -1, 1)); an = true; const y = clamp(L.dy / 70, -1, 1); if (due && Math.abs(y) > 0.55) p = -Math.sign(y) * (Math.abs(y) - 0.55) / 0.45; } else if (DITO.gas || DITO.freno) an = true; g = Math.max(g, DITO.gas); f = Math.max(f, DITO.freno); m = Math.max(m, DITO.mano);
  analogico = an; a.tasti = !an; if (an) { a.sterzo = s; io.tv = 0; io.an = true; } else if (io.an && !s && a.sterzo) a.sterzo -= clamp(a.sterzo, -14 * dt, 14 * dt); else { io.an = false; a.sterzo = tasti(dt, s); }   // la levetta mollata torna a molla, più svelta dei tasti
  a.gas = g >= 1 && !an ? Math.min(1, a.gas + dt * 5) : g; a.freno = f >= 1 && !an ? Math.min(1, a.freno + dt * 6) : f; a.mano = m; a.peso = due ? p : 0; a.dietro = Math.max(d, due ? m : 0); if (due && nuova) a.mano = 0;
  if (self.FORZA) Object.assign(a, { gas: 0, freno: 0, sterzo: 0, mano: 0, peso: 0, dietro: 0, tasti: false }, self.FORZA);   // solo nelle prove automatiche
  if (GI.auto) { if (g > 0.3 || f > 0.3 || Math.abs(s) > 0.3) autopilota(false); else if (nuova && io.T) Object.assign(a, pilota(giro, io.T, GI.s, due ? 0.24 : 0.35), { mano: 0, dietro: 0, tasti: false }); }
}
{ const L = $('#leva'), C = renderer.domElement; let vista = null; const fine = (e) => { if (DITO.leva && e.pointerId === DITO.leva.id) { DITO.leva = null; L.hidden = true; } if (vista && e.pointerId === vista.id) vista = null; };
  C.addEventListener('pointerdown', (e) => { suona(); if (document.activeElement) document.activeElement.blur(); if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.5 && !DITO.leva) { DITO.leva = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; L.hidden = false; L.style.left = e.clientX - 70 + 'px'; L.style.top = e.clientY - 70 + 'px'; L.firstElementChild.style.transform = ''; } else vista = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { C.setPointerCapture(e.pointerId); } catch { /* dito già alzato */ } });
  C.addEventListener('pointermove', (e) => { const l = DITO.leva; if (l && e.pointerId === l.id) { l.dx = e.clientX - l.x; l.dy = e.clientY - l.y; const k = Math.min(1, 62 / (hyp(l.dx, l.dy) || 1)); L.firstElementChild.style.transform = `translate(${l.dx * k}px,${l.dy * k}px)`; } else if (vista && e.pointerId === vista.id) { CAM.gx -= (e.clientX - vista.x) * 0.006; CAM.gy = clamp(CAM.gy + (e.clientY - vista.y) * 0.004, -0.25, 1); CAM.gt = 1.2; vista.x = e.clientX; vista.y = e.clientY; } });
  C.addEventListener('pointerup', fine); C.addEventListener('pointercancel', fine);
  // pedali: quanto in alto sta il dito è quanto si preme
  for (const k of ['gas', 'freno', 'mano']) { const b = $('#' + k); const q = (e) => { e.preventDefault(); suona(); const r = b.getBoundingClientRect(); DITO[k] = k === 'mano' ? 1 : clamp(0.25 + 1.05 * (1 - (e.clientY - r.top) / r.height), 0.2, 1); b.style.setProperty('--p', DITO[k]); }, via = () => { DITO[k] = 0; b.style.setProperty('--p', 0); }; b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); q(e); }); b.addEventListener('pointermove', (e) => { if (DITO[k]) q(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, via); }
}

// ---------------------------------------------------------------- la camera segue dove si va davvero, non dove punta il muso
const CAM = { m: MEM.vista | 0, y: 0, h: 0, gx: 0, gy: 0, gt: 0, d: 6, roll: 0, x: 0, yy: 0, z: 0 }, VISTE = ['Dietro', 'Vicina', 'Dal cofano']; const cambiaVista = () => { CAM.m = (CAM.m + 1) % 3; MEM.vista = CAM.m; salva(); frase('Camera: ' + (CAM.m === 2 && io.due ? 'dal casco' : VISTE[CAM.m].toLowerCase())); };
const COL = []; function coperto(x, y, z) { for (const c of COL) { const r = c.r, s = c.seg; if (s && !r && !(c.w && c.w.dead)) { if (y > Math.max(c.ya ?? c.y, c.yb ?? c.y) + (c.h ?? (c.w && c.w.h) ?? 1)) continue; const ex = s[2] - s[0], ez = s[3] - s[1], t = clamp(((x - s[0]) * ex + (z - s[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (hyp(x - s[0] - ex * t, z - s[1] - ez * t) < 0.3) return true; continue; } if (!r || y > (c.y1 ?? 1e9) || y < (c.y0 ?? -1e9)) continue; let d = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const zi = r[i * 2 + 1], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (r[j * 2] - r[i * 2]) * (z - zi) / (zj - zi) + r[i * 2]) d = !d; } if (d) return true; } return false; }
// quanto spazio c'è dietro prima di un muro: la camera si avvicina di colpo e si riallontana piano
function libera(px, ty, pz, bx, bz, d0, ay, minimo = 0.9) { COL.length = 0; world.nearColliders(px + bx * d0 / 2, pz + bz * d0 / 2, d0 / 2 + 1, COL); let d = d0; for (let q = 0.5; q <= d0; q += 0.35) if (coperto(px + bx * (q + 0.3), lerp(ty, ay, q / d0), pz + bz * (q + 0.3))) { d = Math.max(minimo, q - 0.2); break; } return CAM.d = CAM.subito || d < CAM.d ? d : CAM.d + (d - CAM.d) * Math.min(1, CAM.dt * 3); }
const LIS = { va: false, y: 0, v: 0, q: 0, a: 0, b: 0 }, CFG = { ...CAMERA, libera, giuCasco: 0.36, indietro: 0.14 }; function inquadraDue(dt) {   // le moto snodate hanno la loro (js/due_camera.js): cede di lato, si inclina in ritardo, guarda dentro la curva
  const Q = TAR.com, casco = CAM.m === 2, c = CFG; Object.assign(c, { vista: casco ? 'casco' : 'dietro', sterzo: inp.sterzo, gx: CAM.gx, gy: CAM.gy, casco: casco ? PIL_.occhi() : null, rollio: Q.rollio, rollioCasco: Q.rollioCasco, cede: Q.cede, resta: Q.resta, trema: Q.trema, liscio: MEM.ferma ? 1 : Math.min(1, io.T.guida.reg.assorbe * 1.6), ferma: !!MEM.ferma, stretta: Q.dist * (CAM.m === 1 ? 0.8 : 1) }); if (CAM.subito) CAD.nuova = true;
  segueDue(CAD, io.T, dt, c); const p = CAD.pos; if (!casco) { p[1] = Math.max(p[1], world.surfaceAt(p[0], p[2], p[1] + 1, 0.5) + 0.45); CAM.y = CAD.y; CAM.h = CAD.h; } CAD.applica(camera); if (scossa > 0.005) { const k = MEM.ferma ? 0 : casco ? 0.12 : 0.35; camera.position.x += (Math.random() - 0.5) * scossa * k; camera.position.y += (Math.random() - 0.5) * scossa * k; scossa *= Math.exp(-dt * 7); }
}
function inquadra(dt, subito) {
  CAM.subito = subito; CAM.dt = dt; if ((CAM.gt -= dt) < 0) { CAM.gx *= Math.exp(-dt * 5); CAM.gy *= Math.exp(-dt * 5); } const vicino = CAM.m === 2 && !caduta ? 0.12 : 0.3; if (camera.near !== vicino) { camera.near = vicino; camera.updateProjectionMatrix(); } if (io.snod && !caduta) return inquadraDue(dt);
  const m = io, v = m.vel, giu = caduta && caduta.r, dove = v > 2 && m.u > 0 ? Math.atan2(m.vx, m.vz) : m.yaw; let w = m.yaw + clamp(Math.atan2(Math.sin(dove - m.yaw), Math.cos(dove - m.yaw)), -0.8, 0.8) * sst(2, 8, v) * 0.75; if (giu) w = CAM.y; else w += clamp(m.r, -1.5, 1.5) * 0.12;
  const k = subito ? 1 : 1 - Math.exp(-dt * (m.due ? 5.5 : 4.5)); CAM.y += Math.atan2(Math.sin(w - CAM.y), Math.cos(w - CAM.y)) * k; const px = giu ? omino.x : m.x, pz = giu ? omino.z : m.z, py = giu ? omino.y - 0.1 : m.y; CAM.h = subito || Math.abs(py - CAM.h) > 4 ? py : CAM.h + (py - CAM.h) * Math.min(1, dt * 9);
  if (CAM.m === 2 && !giu) { const g = m.M.group; g.updateMatrix(); if (m.due) { V1.set(0, m.sel.seat + 0.72, m.zs + 0.28).applyMatrix4(g.matrix); } else V1.set(0, m.v.H * (m.v.H > 2 ? 0.7 : 0.78), lerp(m.D.tetto[0], m.D.muso, m.v.H > 2 ? 0.86 : 0.62) + m.oz).applyMatrix4(g.matrix); if (subito) LIS.va = false; const li = m.T ? liscia(LIS, V1.y, m.T.becco, dt, MEM.ferma ? 1 : Math.min(1, (m.T.assorbe || 0) * 1.6)) : null; if (li) V1.y = li.a; camera.position.copy(V1); const a = m.yaw + CAM.gx + clamp(m.r, -1, 1) * 0.18, pitch = li ? li.b * 0.6 : 0; camera.rotation.set(0, 0, 0); camera.rotation.order = 'YXZ'; camera.rotation.y = a + PI; camera.rotation.x = -0.06 - CAM.gy * 0.5 + pitch; camera.rotation.z = MEM.ferma ? 0 : m.due ? m.lean * 0.55 : m.lean * 0.5; camera.fov = lerp(66, 76, sst(10, 50, v)); camera.updateProjectionMatrix(); return; }
  const L = m.v.L, D0 = (m.due ? 4.1 : 1.5 + L * 0.98) * (CAM.m === 1 ? 0.78 : 1) * TAR.com.dist + (giu ? 1.2 : 0), d0 = D0 * (1 + 0.1 * sst(8, 40, v)), h = (m.due ? 1.55 : 0.6 + m.v.H * 0.82) * (CAM.m === 1 ? 0.86 : 1) + CAM.gy * 4, a = CAM.y + CAM.gx, bx = -Math.sin(a), bz = -Math.cos(a), ty = CAM.h + (m.due ? 1.05 : m.v.H * 0.72), cy0 = CAM.h + h + 0.45; libera(px, ty, pz, bx, bz, d0, cy0, giu ? 2.4 : 0.9);
  const x = px + bx * CAM.d, z = pz + bz * CAM.d; let y = lerp(ty, cy0, CAM.d / d0) + 0.15; y = Math.max(y, world.surfaceAt(x, z, y + 1, 0.5) + 0.45); camera.position.set(x, y, z); if (scossa > 0.005) { const k = MEM.ferma ? 0 : 0.35; camera.position.x += (Math.random() - 0.5) * scossa * k; camera.position.y += (Math.random() - 0.5) * scossa * k; scossa *= Math.exp(-dt * 7); }
  camera.up.set(0, 1, 0); camera.lookAt(px - bx * 4.5, ty + 0.12, pz - bz * 4.5); CAM.roll += ((m.due && !giu && !MEM.ferma ? m.lean * 0.16 : 0) - CAM.roll) * Math.min(1, dt * 7); camera.rotateZ(CAM.roll); const fov = lerp(60, 64, sst(4, 14, v)) + 8 * sst(12, 55, v); if (Math.abs(fov - camera.fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------------------------------------------------------------- strumenti e misure
const MIS = { a: null, f: null, pa: null, pf: null, g: 0, gT: 0 }, gx = $('#gpunto'), ga = $('#gtraccia');
function misura(dt) {
  const k = io.vel * 3.6, M = MIS; if (io.vel < 0.15) M.pa = { t: 0 }; else if (M.pa) { M.pa.t += dt; if (inp.gas < 0.5 || GI.auto) M.pa = null; else if (k >= 50 && !M.pa.c) { M.pa.c = M.pa.t; } if (M.pa && k >= 100) { M.a = M.pa.t; M.pa = null; frase('0–100 in ' + giusta(M.a, 1) + ' s'); } }
  if (M.pf) { M.pf.d += io.vel * dt; M.pf.t += dt; if (inp.freno < 0.5) M.pf = null; else if (k < 1.5) { M.f = [M.pf.v, M.pf.d]; frase(`Frenata da ${Math.round(M.pf.v)}: ${giusta(M.pf.d, 1)} m`); M.pf = null; } } else if (inp.freno > 0.8 && k > 29 && io.u > 0) M.pf = { v: k, d: 0, t: 0 };
  const g = Math.abs(io.ay); if (g > M.g) { M.g = g; M.gT = 4; } else if ((M.gT -= dt) < 0) M.g = Math.max(g, M.g - dt * 0.5);
}
let hT = 0, volante = 0; const SPIE = [...document.querySelectorAll('#spie button')], SPIA = [0, 0, 0], VOL = $('#vol'); function strumenti(dt) {
  if (!io.due) { const g = io.T ? io.T.guida.volante || 0 : io.C ? io.C.steer * 57.3 * 15 : 0; if (Math.abs(g - volante) > 0.5) { volante = g; VOL.style.transform = `rotate(${(-g).toFixed(0)}deg)`; } }   // il volante gira quanto quello vero
  if ((hT -= dt) > 0) return; hT = 0.05; const k = Math.round(io.vel * 3.6), q = io.att || {}; $('#vel').textContent = k; $('#marcia').textContent = io.marcia === -1 || io.T && io.T.guida.retroM ? 'R' : io.D.cvt || io.S.ev ? 'D' : io.marcia || 'N'; $('#giri i').style.width = clamp(io.rpm / ((io.D.mot && io.D.mot.max) || io.S.redline || 6500), 0, 1) * 100 + '%';
  const R = 27; gx.setAttribute('cx', 36 - clamp(-io.ay, -1.3, 1.3) / 1.3 * -R); gx.setAttribute('cy', 36 + clamp(io.ax, -1.3, 1.3) / 1.3 * R); void ga; $('#glat').textContent = caduta ? '' : giusta(MIS.g, 2) + ' g'; for (let i = 0; i < 3; i++) { const k = SPIE[i].dataset.k; SPIA[i] = (q[k] && (k !== 'abs' || io.T.inp && io.T.inp.freno > 0.05) || k === 'esp' && q.rib) && TAR[nome()][k] ? 0.25 : SPIA[i] - 0.05; SPIE[i].classList.toggle('su', SPIA[i] > 0); } $('#piega').hidden = !io.due; $('#volC').hidden = io.due; if (io.due) $('#piega').textContent = caduta ? '' : Math.round(Math.abs(io.lean) * 57.3) + '°';
  $('#giroT').textContent = GI.on ? tempo(GI.t) : '–:––'; const b = GI.meglio[(giro === LUNGO ? 'lungo' : 'corto') + '|' + mezzo + '|' + (nuova ? 'n' : 'v')]; $('#giroB').textContent = b ? 'migliore ' + tempo(b) : '';
}

// ---------------------------------------------------------------- scelte
function scegli(k) { const p = io && { x: io.x, z: io.z, yaw: io.yaw, y: io.y }; alzato(); if (io) io.via(); mezzo = MEM.mezzo = k; salva(); io = new Mezzo(k, MEZZI[k][1]); inSella(); if (p) posaIn(...inStrada(p.x, p.z, p.yaw), p.y + 0.5); pannello(); }
// c'è posto per il mezzo, e qualche metro davanti per ripartire? In certe vie strette la linea di mezzo passa fra le auto parcheggiate
function libero(x, z, yaw, y0) {
  const s = Math.sin(yaw), c = Math.cos(yaw), { muso, coda, W } = io.D, w = W / 2 + 0.3, n = Math.ceil((muso + coda + 6.3) / 0.7); COL.length = 0; world.nearColliders(x + s * 2, z + c * 2, Math.max(muso, coda) + 5, COL); let yp = world.surfaceAt(x, z, y0, 0.5);
  for (let k = 0; k <= n; k++) { const a = lerp(-coda - 0.3, muso + 6, k / n); for (const b of [0, -w, w]) { const X = x + s * a + c * b, Z = z + c * a - s * b; if (!b) { const g = world.surfaceAt(X, Z, yp + 1, 0.5); if (k && Math.abs(g - yp) > 0.3) return false; yp = g; } if (coperto(X, yp + 0.4, Z)) return false; for (const q of COL) if (q.c && !(q.b && q.b.dead) && hyp(q.c[0] - X, q.c[1] - Z) < q.c[2] + 0.1) return false; } } return true;
}
function inStrada(x, z, yaw) {   // il posto libero più vicino sulla strada, nel verso in cui si andava
  riparcheggia((o) => hyp(o.p[0] - x, o.p[2] - z) < 30); const [i, d] = doveSono(x, z), n = giro.length, lungo = (k) => { const p = giro[(i + k + n) % n], q = giro[(i + k + 2 + n) % n]; return [p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])]; }, y = io.y + 1.5; if (d < 9) { for (let k = 0; k < 30; k++) { const p = lungo(k); if (libero(...p, y)) return p; } return lungo(0); }
  const r = world.nearestRoad(x, z, 120); if (r) { const a = Math.cos(r.a - yaw) < 0 ? r.a + PI : r.a, s = Math.sin(a), c = Math.cos(a), L = []; for (let k = -24; k <= 24; k += 3) for (const b of [0, -1.3, 1.3, -2.6, 2.6, -3.9, 3.9]) L.push([Math.abs(k) + 2 * Math.abs(b), k, b]); L.sort((p, q) => p[0] - q[0]); for (const [, k, b] of L) { const X = r.x + s * k + c * b, Z = r.z + c * k - s * b; if (libero(X, Z, a, y)) return [X, Z, a]; } }
  for (let k = 0; k < n; k++) { const p = lungo(k); if (libero(...p, y)) return p; } return lungo(0);
}
// le auto urtate tornano dov'erano parcheggiate: tutte quelle per cui vale(auto), e con loro quelle che ne occupano il posto
function riparcheggia(vale) {
  const L = [...SOSTE].filter(([o, m]) => vale(o, m)); for (let k = 0; k < L.length; k++) { const [o, m] = L[k], c = m.posto0; if (!SOSTE.delete(o)) continue; MO.togli(o); scene.remove(m.M.group); m.M.via = true; if (m.dmg) m.dmg.dispose();
    world.taken.delete(c._k); if (c._b) { c._b.dead = c._b.preso = false; c._b.car = 1; } c._gone = false; const t = c._t, P = world._lodP; if (t.cars && !t.dead) world.carLod(t, t.carNear && P ? P[0] : 1e9, t.carNear && P ? P[1] : 1e9);   // se il riquadro intanto è stato buttato, la rifà lui quando torna
    for (const e of SOSTE) if (!L.includes(e) && hyp(e[0].p[0] - c[0], e[0].p[2] - c[1]) < 5) L.push(e); }
}
function posaIn(x, z, yaw, y) { riparcheggia((o) => hyp(o.p[0] - x, o.p[2] - z) < 9); const g = world.surfaceAt(x, z, y ?? 60, 0.5); io.metti(x, z, yaw, g); io.giu = null; inp.sterzo = 0; io.tv = 0; if (io.snod) { PIL_.azzera(); PIL_.giu = 1; figura(0.001); } GI.i = doveSono(x, z)[0]; GI.iP = GI.i; GI.tot = 0; GI.on = false; GI.s = { i: GI.i, tot: 0, max: io.due ? 12 : 14 }; CAM.y = yaw; MIS.g = 0; MIS.pa = MIS.pf = null; inquadra(0.016, true); }
function riprendi() { const p = caduta && caduta.r ? { x: omino.x, z: omino.z } : io, y = io.y; alzato(); if (io.dmg) { io.via(); io = new Mezzo(mezzo, MEZZI[mezzo][1]); } inSella(); posaIn(...inStrada(p.x, p.z, io.yaw || CAM.y), y + 1); }
function daCapo() { riparcheggia(() => true); if (caduta) { alzato(); inSella(); } const p = giro[0], q = giro[2]; posaIn(p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])); }
function fisica(n) { if (n === nuova) return; nuova = MEM.nuova = n; salva(); GI.auto = false; const p = { x: io.x, z: io.z, yaw: io.yaw, y: io.y, u: io.u }; alzato(); if (io.due) { io.via(); io = new Mezzo(mezzo, MEZZI[mezzo][1]); inSella(); } io.metti(p.x, p.z, p.yaw, p.y); if (io.snod && p.u > 1) io.T.metti(p.x, p.z, p.yaw, p.y, p.u); else if (p.u > 1) { if (io.T) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw); io.T.v = [s * p.u, 0, c * p.u]; for (const w of io.T.ruote) w.om = p.u / w.r; } else { io.C.u = p.u; let g = 1; const S = io.S; while (g < S.gears.length && p.u / S.r * S.gears[g - 1] * S.final * 9.55 > S.redline * 0.75) g++; io.C.gear = g; } } io.leggi(0); if (io.snod) { PIL_.azzera(); figura(0.001); CAD.nuova = true; } else if (io.due) CHI.snap(); frase(n ? 'Fisica nuova' : 'Com’è nel gioco'); pannello(); }
function autopilota(on) { if (on && !nuova) { fisica(true); } GI.auto = on; GI.s = { i: doveSono(io.x, io.z)[0], tot: 0, max: io.due ? 12 : 14 }; if (on && doveSono(io.x, io.z)[1] > 8) daCapo(); GI.auto = on; if (!on) GI.on = false; $('#pilota').setAttribute('aria-pressed', on); frase(on ? 'Guida da solo: tocca un comando per riprendere' : 'Guidi tu'); }
const nome = () => (io.due ? 'moto' : 'auto'); function valori() {
  const n = nome(), t = qualTipo(n); MEM.spenti = { ...MEM.spenti, [n]: spenti(n) }; MEM[n] = t ? { tipo: t[0] } : { val: TAR[n] }; MEM.com = TAR.com; salva(); applica();
}
function applica() { const n = nome(), T = TAR[n]; REG_URTI.raddrizza = T.raddrizza; REG_URTI.inciampo = T.inciampo; REG_URTI.peso = TAR.com.peso; REG_URTI.gomme = Math.max(1, T.presa || 1); if (io.T) for (const k in io.T.guida.reg) if (k in T) io.T.guida.reg[k] = T[k]; Object.assign(PIL, { testa: TAR.com.testa, sguardo: TAR.com.sguardo, sobbalzi: TAR.com.sobbalzi, chino: TAR.com.chino }); }
const premi = (b, on) => b.setAttribute('aria-pressed', on); function usa(t) {
  const n = nome(), K = CHI_A[n], P = MEM.prima || (MEM.prima = {}), da = MEM[n] && MEM[n].tipo === SENZA, esce = t !== SENZA && (da || Array.isArray(P[n])), era = spenti(n), s = t === SENZA ? K : esce ? P[n] || [] : era; if (t === SENZA) P[n] = P[n] || era; else delete P[n];
  Object.assign(TAR[n], tipoDi(n, t)); for (const k of K) TAR[n][k] = s.includes(k) ? 0 : 1; valori(); tipi(); if (t === SENZA) frase('Controlli tutti spenti'); else if (s.length) frase(`${t}: ${esce ? 'come prima, ' : ''}${s.length > 1 ? 'restano' : 'resta'} ${concorda('spent', s)} ${quali(n, s)}`); else if (esce) frase(t + ': controlli riaccesi');
}
// un controllo solo, acceso o spento al volo: dalla spia, dal pannello o dalla tastiera
const sigle = (n, L) => AIUTI[n].filter((q) => L.includes(q[0])).map((q) => (q[1] && q[1] !== 'IMP' ? q[1] : q[2].toLowerCase())).join(', ').replace(/, ([^,]*)$/, ' e $1').replace(' e E', ' ed E'), quali = (n, L) => (L.length === CHI_A[n].length ? 'tutti' : sigle(n, L)), concorda = (v, L) => v + (L.length > 1 ? 'i' : L[0] === 'imp' ? 'a' : 'o');
function scatta(k) { const n = nome(), T = TAR[n], [, s, t, , dice] = AIUTI[n].find((q) => q[0] === k); T[k] = T[k] ? 0 : 1; valori(); tipi(); frase(`${s && k !== 'imp' ? s : t} ${T[k] ? concorda('acces', [k]) : `${concorda('spent', [k])}: ${dice(io.D, T)}`}`); }
function riaccendi() { const n = nome(), P = MEM.prima; for (const k of CHI_A[n]) TAR[n][k] = 1; if (P && P[n]) P[n] = []; valori(); tipi(); frase('Controlli tutti accesi'); }
function controlli() {   // le spie e gli interruttori del pannello, com'è adesso
  const n = nome(), T = TAR[n], L = AIUTI[n], C = $('#contr'); if (C.dataset.n !== n) { C.dataset.n = n; C.replaceChildren(...L.map(([k, s, t]) => { const r = document.createElement('div'), a = document.createElement('div'), b = document.createElement('button'), p = document.createElement('small'), h = document.createElement('b'); h.textContent = s && s !== t ? `${t} (${s})` : t; h.id = 'c_' + k; a.append(h, p); b.setAttribute('aria-labelledby', h.id); b.onclick = () => { scatta(k); b.blur(); suona(); }; r.append(a, b); return r; })); }
  L.forEach(([k, s, t, f], i) => { const r = C.children[i], b = r.lastChild; r.querySelector('small').textContent = f(io.D); b.textContent = T[k] ? 'Acceso' : 'Spento'; premi(b, !!T[k]); if (i < 3) { const q = SPIE[i]; q.dataset.k = k; q.firstChild.textContent = s; premi(q, !!T[k]); q.setAttribute('aria-label', t); q.title = T[k] ? t + ': tocca per spegnere' : `${k === 'imp' ? t : s} ${concorda('spent', [k])}: tocca per riaccendere`; } }); $('#spie').hidden = !nuova; $('#tutti').hidden = !spenti(n).length;
}
let fattoPer = ''; function pannello() {
  for (const b of document.querySelectorAll('#mezziA button,#mezziD button')) premi(b, b.dataset.k === mezzo); premi($('#gC'), giro === CORTO); premi($('#gL'), giro === LUNGO); premi($('#frecce'), GI.mostra); premi($('#ferma'), !!MEM.ferma); $('#mano').textContent = io.due ? 'Dietro' : 'A mano'; const n = nome(); $('#soloNuova').hidden = nuova; $('#regola').hidden = !nuova;
  if (fattoPer !== n) { fattoPer = n; const B = $('#barre'), C = $('#barreC'); B.textContent = C.textContent = ''; barre(B, VOCI[n], n, (k) => TAR[n][k], (k, v) => { TAR[n][k] = v; }, () => { valori(); tipi(); }, (k) => BASE[n][k]); barre(C, n === 'moto' ? COM_M : COM_A, 'com', (k) => TAR.com[k], (k, v) => { TAR.com[k] = v; }, () => { valori(); segna(n === 'moto' ? COM_M : COM_A, 'com', (k) => TAR.com[k]); }, (k) => COM0[k]); } segna(n === 'moto' ? COM_M : COM_A, 'com', (k) => TAR.com[k]); applica(); tipi(); confronto(); hT = 0; strumenti(0);
}
// la scelta del carattere: tre pulsanti in alto (com'è di serie, generosa, com'è nel gioco), tutti gli altri nel pannello
let rigaT = 0; function tipi() {
  const n = nome(), L = TIPI[n], D = $('#tipi'), q = qualTipo(n); if (D.dataset.n !== n) { D.dataset.n = n; D.replaceChildren(...L.map(([t, , s]) => { const b = document.createElement('button'); b.textContent = t; b.title = s; b.onclick = () => usa(t); return b; })); $('#cS').textContent = L[0][0]; } [...D.children].forEach((b, i) => premi(b, L[i] === q)); segna(VOCI[n], n, (k) => TAR[n][k]); controlli(); const sp = spenti(n), on = CHI_A[n].filter((k) => !sp.includes(k)), senza = !!q && q[0] === SENZA;
  // le due righe che dicono com'è adesso: nel pannello la descrizione intera, in alto una corta (sul telefono ci stanno due righe), che se qualcosa è spento dice solo quello
  const mezza = `Senza aiuti, ma con ${sp.length ? sigle(n, on) : 'i controlli tutti'} ${concorda('acces', on)}.`; $('#tipoN').textContent = senza && on.length ? mezza : (q ? q[2] : CARATTERE.tuoi) + (sp.length && !senza ? ` ${concorda('Spent', sp)} adesso: ${quali(n, sp)}.` : '');
  premi($('#cS'), nuova && q === L[0]); premi($('#cG'), nuova && !!q && q[0] === 'Generosa'); premi($('#cV'), !nuova); const t = !nuova ? CARATTERE.gioco : senza && on.length ? mezza : sp.length && !senza ? `${q ? '' : 'Valori tuoi. '}${on.length ? 'S' : 'Controlli s'}${concorda('pent', sp)}: ${quali(n, sp)}.` : !q ? CARATTERE.tuoi : q === L[0] ? CARATTERE[n] : CARATTERE[q[0]] || q[2]; if ($('#cN').textContent !== t) { $('#cN').textContent = t; rigaT = 7; $('#fis').classList.remove('breve'); }
}
function confronto() { const c = CONFRONTO[mezzo]; $('#cNome').textContent = MEZZI[mezzo][0]; $('#cTab').replaceChildren(...RIGHE.filter((r) => c && c[r[0]]).map(([k, t, u, d, max]) => { const [vera, nu, ve] = c[k], r = document.createElement('div'), h = document.createElement('h4'); h.textContent = t; r.append(h); for (const [n, v, cl] of [['Vera', vera, 'v'], ['Nuova', nu, 'n'], ['Del gioco', ve, 'g']]) { const a = document.createElement('div'), e = document.createElement('span'), i = document.createElement('i'), o = document.createElement('b'), m = Array.isArray(v) ? (v[0] + v[1]) / 2 : v; a.className = 'c ' + cl; e.textContent = n; i.style.width = (v == null ? 0 : clamp(m / max, 0.02, 1) * 100) + '%'; o.textContent = v == null ? '–' : (Array.isArray(v) ? v.map((q) => giusta(q, d)).join('–') : giusta(v, d)) + (u === '°' ? '' : ' ') + u; const z = document.createElement('div'); z.append(i); a.append(e, z, o); r.append(a); } return r; })); }
for (const k in MEZZI) { const b = document.createElement('button'); b.textContent = MEZZI[k][0]; b.dataset.k = k; b.onclick = () => scegli(k); $(VEHICLES[VEH[k]].two ? '#mezziD' : '#mezziA').append(b); }
$('#cS').onclick = () => { fisica(true); usa(TIPI[nome()][0][0]); }; $('#cG').onclick = () => { fisica(true); usa('Generosa'); }; $('#cV').onclick = () => fisica(false); $('#ferma').onclick = () => { MEM.ferma = !MEM.ferma; salva(); pannello(); }; $('#gC').onclick = () => { giro = CORTO; MEM.giro = 'corto'; salva(); daCapo(); pannello(); }; $('#gL').onclick = () => { giro = LUNGO; MEM.giro = 'lungo'; salva(); daCapo(); pannello(); }; $('#frecce').onclick = () => { GI.mostra = MEM.mostra = !GI.mostra; salva(); pannello(); }; $('#pilota').onclick = () => autopilota(!GI.auto); $('#capo').onclick = daCapo; $('#tutti').onclick = () => { riaccendi(); suona(); }; $('#rip').onclick = riprendi; $('#rip2').onclick = riprendi; $('#vista').onclick = cambiaVista;
// le spie si toccano mentre l'altro dito tiene gas o levetta: il clic del secondo dito il telefono non lo manda, quindi col dito vale quando lo si alza
for (const b of SPIE) { let t = -9999; b.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') return; const r = b.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { t = performance.now(); suona(); scatta(b.dataset.k); } }); b.onclick = () => { if (performance.now() - t > 700) scatta(b.dataset.k); }; }
$('#copia').onclick = async () => { const n = nome(), q = qualTipo(n), t = `Valori ${n} (fisica nuova, ${MEZZI[mezzo][0]}${q ? ', ' + q[0] : ''}): ` + [...voci(VOCI[n]).map(([k, , , , , , d]) => `${k} ${TAR[n][k].toFixed(d)}`), `zona morta ${TAR.com.zona.toFixed(2)}`, `controlli spenti: ${sigle(n, spenti(n)) || 'nessuno'}`, `peso delle auto urtate ${TAR.com.peso.toFixed(2)}`].join(', '); try { await navigator.clipboard.writeText(t); $('#nota').textContent = 'Copiati: incollali in chat.'; } catch { $('#nota').textContent = t; } };
const apri = (on) => { $('#pannello').classList.toggle('chiuso', !on); $('#apri').textContent = on ? 'Chiudi' : 'Regola'; $('#apri').setAttribute('aria-expanded', on); document.body.classList.toggle('aperto', on); centra(); }; $('#apri').onclick = () => apri($('#pannello').classList.contains('chiuso')); apri(innerWidth > 1000 && !tocco);
for (const b of document.querySelectorAll('button')) b.addEventListener('click', () => { b.blur(); suona(); });

// le gomme bloccate delle auto urtate: stridono, fumano e lasciano il segno. Senza, sembrano pattinare leggere. I segni li fa quella che striscia più vicino
const SGS = new Sgommate(scene, world, FX3, tocco, null), SV = { S: null, drive: { nuova: true }, u: 0, v: 0, r: 0, x: 0, y: 0, z: 0, yaw: 0, skF: 0, skR: 0, air: false, bo: 0, chi: null }; function striscianti(dt) {
  let B = null, b = 0, n = 0; for (const [o, m] of SOSTE) { if (o.fermo || m.due || o.vel < 0.8) continue; let q = 0; for (const r of o.ruote) if (!r.aria && r.ro > 1.2) q += 0.25; const k = q * sst(0.8, 5, o.vel) / (1 + hyp(o.p[0] - camera.position.x, o.p[2] - camera.position.z) / 14); if (k > b) { b = k; B = m; n = o.vel; } }
  if (B !== SV.chi) { SV.chi = B; for (const A of SGS.F) A.on = false; } if (!B) { SV.skF = SV.skR = 0; if (SV.S) SGS.update(dt, SV, B, false); return; }
  const t = B.T, s = Math.sin(t.yaw), c = Math.cos(t.yaw), k = (i) => clamp((Math.max(t.ruote[i].ro, t.ruote[i + 1].ro) - 1.2) / 1.2, 0, 1) * clamp(n / 3, 0, 1); Object.assign(SV, { S: B.D, x: t.p[0] + s * B.oz, y: t.p[1] - t.h, z: t.p[2] + c * B.oz, yaw: t.yaw, u: t.u, v: t.vl, r: t.om[1], skF: k(0), skR: k(2), air: t.R[4] < 0.6 }); SGS.update(dt, SV, B.M.wheels, true); SU.wheelSpin = Math.max(SU.wheelSpin, Math.min(0.7, b * 1.6));
}
// ---------------------------------------------------------------- un fotogramma
const SU = { S: null, drive: { nuova: true }, rpm: 0, speed: 0, u: 0, v: 0, r: 0, x: 0, y: 0, z: 0, yaw: 0, gear: 1, boost: 0, slipR: 0, slipF: 0, wheelSpin: 0, ws: 0, hand: 0, bo: 0, skF: 0, skR: 0, air: false, nosF: 0, reg: 0, throttle: 0, pitch: 0, roll: 0, rib: null, lean: 0, dem: 0, peso: 0, wh: 0, stp: 0, kb: 0, lastAx: 0 }, OC = { car: SU, veh: 0, via: false, yaw: 0, neon: 0, left: [], traffic: [], cam: null, giu: 0 };
function riassunto() {   // quello che suoni, segni di gomme, ombra e chi guida vogliono sapere del mezzo
  const m = io, t = m.T, s = SU; Object.assign(s, { S: m.S, rpm: m.rpm, speed: m.vel, u: m.u, v: m.vl, r: m.r, x: m.x, y: m.y, z: m.z, yaw: m.yaw, gear: m.marcia, air: m.aria, hand: inp.mano, lean: m.lean, dem: inp.sterzo, peso: inp.peso, kb: inp.freno, lastAx: m.ax * 9.81 });
  if (t) { const f = (a) => t.ruote.filter((w) => w.ant === a).reduce((q, w) => Math.max(q, w.aria ? 0 : w.ro), 0), sc = sst(4, 9, m.vel), F = f(true), R = f(false), G = m.due ? F : Math.max(F > 1.25 ? F : 0, t.guida.limite || 0);   // davanti fischiano poco prima del limite, e avvisano; dietro quando la coda scappa
    s.slipF = G > 0.9 ? 0.09 + (G - 0.9) * (G > 1.1 ? 0.3 : 0.2) * sc : 0; s.slipR = R > 0.92 ? 0.09 + (R - 0.92) * 0.3 * sc : 0; s.skF = clamp((F - 1.25) / 1.6, 0, 1); s.skR = clamp((R - 1.25) / 1.6, 0, 1); s.wheelSpin = t.traente.some((w) => w.kap > 0.5) ? 0.6 : 0; s.ws = s.wheelSpin * 6; const b = t.becco; s.wh = m.due && t.ruote[0].aria && b > 0.02 ? b : 0; s.stp = m.due && t.ruote[1].aria && b < -0.02 ? -b : 0; s.pitch = m.due ? 0 : t.becco; s.roll = 0; }
  else { const c = m.C; Object.assign(s, { slipF: c.slipF, slipR: c.slipR, wheelSpin: c.wheelSpin, ws: c.ws, skF: m.due ? c.skF || 0 : clamp((c.slipF - 0.3) / 0.2, 0, 0.7), skR: m.due ? c.skR || 0 : Math.max(clamp((c.slipR - 0.26) / 0.2, 0, 1), c.hand ? 0.9 : 0), wh: c.wh, stp: c.stp || 0, pitch: c.pitch, roll: c.roll, dem: c.dem, rib: c.rib }); }
}
// quel che si vede della moto snodata e di chi la guida, in quest'ordine: telaio, pezzi, corpo
function figura(dt) { const t = io.T, M = io.M; M.pone(t); M.aggiorna(t); const g = M.group.position; SU.x = g.x; SU.z = g.z; if (!io.aria || caduta) SU.y = world.surfaceAt(g.x, g.z, io.y + 0.8, 0.5);   // ombra e segni stanno sotto le gomme, non sotto il baricentro, che in piega va di lato
  if (caduta) return; PIL_.dentro = CAM.m === 2; PIL_.aggiorna(dt, t, inp); omino.x = CHI.group.position.x; omino.y = CHI.group.position.y; omino.z = CHI.group.position.z; omino.a = io.yaw; }
let ms = 0, lento = 0, nF = 0, pulT = 1; function passo(dt) {
  comandi(dt); const t0 = performance.now(); if (caduta && caduta.r) passoCaduta(dt); else if (caduta) { caduta.t += dt; if (caduta.t > 2.5) riprendi(); } io.passo(dt, caduta ? null : inp); const t = io.T;
  MO.sosta((i) => datiDi(VEHICLES[i], specOf(i)), (o, c) => { const i = c._v, M = modello(i, c[3]), v = VEHICLES[i], f = M.wheels.filter((w) => w.front), z = f.reduce((s, w) => s + w.steer.position.z, 0) / (f.length || 1); scene.add(M.group); SOSTE.set(o, { posto0: c, M, T: o, D: o.D, v, due: !!v.two, oz: o.D.wb * (1 - o.D.davanti) - z, giuA: 0, giuD: 0, giuS: 0, giuX: 0, vel: 0, dmg: null, danni() { return this.dmg || (this.dmg = new Dmg(this.M)); } }); });
  ms += (performance.now() - t0 - ms) * 0.05; if ((pulT -= dt) < 0) { pulT = 1; camera.getWorldDirection(V2); riparcheggia((o) => { const x = o.p[0] - camera.position.x, z = o.p[2] - camera.position.z, d = hyp(x, z); return o.fermo && d > 80 && (d > 150 || x * V2.x + z * V2.z < 0.4 * d); }); }   // quelle lasciate lontano, quando nessuno le guarda, tornano a posto: non si accumulano
  if (t) { for (const e of t.eventi) colpo(e); t.eventi.length = 0; if (t.guida.caduto && !caduta) cade(io, t.guida.caduto); } if (t) striscia(dt, io, true); for (const [o, m] of SOSTE) { if (o.fermo && !o.eventi.length) continue; Object.assign(m, { x: o.p[0], y: o.p[1] - o.h, z: o.p[2], yaw: o.yaw, vx: o.v[0], vz: o.v[2], vel: o.vel }); for (const e of o.eventi) colpo(e, m); o.eventi.length = 0; if (o.toc[0]) ammacca(m); striscia(dt, m, false); } if (t) ammacca(io); raschia(dt); if (!io.due && Math.abs(io.lean) > 1.1 && io.vel < 0.5) { if ((io.capo = (io.capo || 0) + dt) > 1 && io.capo - dt <= 1) frase('Ribaltato: tocca Rimetti in strada'); } else io.capo = 0; if (io.giu && !caduta) cade(io, io.giu); io.giu = null; passoUrti(4); rifinisci(); riassunto(); striscianti(dt);
  if (io.snod) figura(dt); else if (io.T) disegna(io.T, io.M, io.oz); else disegnaVecchia(io); for (const [o, m] of SOSTE) if (!o.fermo || !m.posto) { disegna(o, m.M, m.oz); m.posto = o.fermo; } io.M.lamps((inp.freno > 0.05 || !!inp.mano) && !(io.due && io.T && io.T.guida.retroM), io.marcia === -1 || !!(io.T && io.T.guida.retroM));
  if (io.snod) { /* ci ha pensato figura() */ } else if (io.due && !caduta) { SELLA_.ride(dt, SU, inp.gas, io.sel, io.P, io.zs); omino.speed = 0; CHI.pose(omino, dt); const g = io.M.group; g.updateMatrixWorld(true); V1.set(0, 0, io.zs).applyMatrix4(g.matrixWorld); omino.x = V1.x; omino.y = V1.y; omino.z = V1.z; omino.a = io.yaw; CHI.group.position.copy(V1); CHI.group.quaternion.copy(g.quaternion); CHI.group.visible = CAM.m !== 2; } else if (io.due) CHI.group.visible = true;
  passoGiro(dt); misura(dt); strumenti(dt); audio.update(dt, SU, inp.gas, true); fondo(dt); SGO.update(dt, SU, io.M.wheels, !caduta); inquadra(dt); FX3.update(dt, camera);
}
let ieri = 0, tm = 0; function quadro(now) {
  requestAnimationFrame(quadro); const d = Math.min(0.05, Math.max(0.001, (now - ieri) / 1000)); ieri = now; if (document.hidden) return; if (!self.FERMO) passo(d); tm += d; mostra(); if (fraseT > 0 && (fraseT -= d) <= 0) $('#frase').classList.remove('su'); if (rigaT > 0 && (rigaT -= d) <= 0) $('#fis').classList.add('breve');
  if (!self.FERMO && nF++ > 120) { lento += ((d > 0.026 ? 1 : 0) - lento) * 0.02; if (lento > 0.55 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.85); renderer.setPixelRatio(dpr); lento = 0; nF = 0; } }   // se non ce la fa, meno punti: la guida resta fluida
}
function mostra() {
  const giu = caduta && caduta.r, x = giu ? omino.x : io.x, z = giu ? omino.z : io.z, sy = giu ? omino.y : io.y, l = Math.min(80, 2 * io.vel); world.update(x + Math.sin(io.yaw) * l, z + Math.cos(io.yaw) * l, 3); world.fac.passo(camera.position.x, camera.position.y, camera.position.z); world.arriva(1.5e6); VETRI.update(NESSUNO, world, camera.position); sky.position.copy(camera.position); MARE.follow(camera.position); MARE.update(tm, camera.position);
  const h = hyp(SOLE.x, SOLE.z) || 1, q = 140 / sun.shadow.mapSize.x, ax = V1.set(SOLE.z / h, 0, -SOLE.x / h), ay = V2.crossVectors(SOLE, ax), a = x * ax.x + z * ax.z, b = x * ay.x + sy * ay.y + z * ay.z, da = Math.round(a / q) * q - a, db = Math.round(b / q) * q - b; sun.target.position.set(x, sy, z).addScaledVector(ax, da).addScaledVector(ay, db); sun.position.copy(sun.target.position).addScaledVector(SOLE, 200);
  OC.left.length = 0; for (const [o, m] of SOSTE) if (o.R[4] > 0.8 && m.posto !== undefined) OC.left.push(m); OC.veh = io.i; OC.yaw = io.yaw; OC.cam = camera.position; OC.giu = caduta && io.due && Math.abs(io.lean) > 0.7 ? -1.4 * Math.sign(io.lean) : 0; OMB.update(OC); renderer.render(scene, camera);
}
{ const P = VEHICLES[VEH[mezzo]].P, t0 = performance.now(); if (!VEHICLES[VEH[mezzo]].two) { chiediGuidata(P); while (provvisorio(P) && performance.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 50)); } }
scegli(mezzo); daCapo(); pannello(); for (let n = 0; n < 200 && world.arrivi.length; n++) world.arriva(5e6); mostra(); dico('', 1); $('#carica').hidden = true; frase(tocco ? 'Leva a sinistra, pedali a destra' : 'W S A D o le frecce. Segui le frecce blu'); self.STRADA = { get io() { return io; }, get nuova() { return nuova; }, usa, TIPI, REG_URTI, RAS, audio, PIL_, CHI, inp, CAM, GI, MO, world, scene, camera, renderer, passo, mostra, scegli, fisica, autopilota, daCapo, riprendi, TAR, valori, cade, get caduta() { return caduta; }, FI, FX3, get ms() { return ms; }, SOSTE, posaIn, DN, giorno, omino, Q1, inquadra };
setTimeout(() => { for (const k in MEZZI) if (!VEHICLES[VEH[k]].two) chiediGuidata(VEHICLES[VEH[k]].P); }, 3000);
requestAnimationFrame((t) => { ieri = t; requestAnimationFrame(quadro); });
