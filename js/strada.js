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
import { GuidaAuto, REG_AUTO } from './telaio_auto.js';
import { GuidaMoto, REG_MOTO } from './telaio_moto.js';
import { Mondo, datiDi } from './telaio_mondo.js';
import { LUNGO, CORTO } from './strada_giri.js';
import { pilota } from './strada_via.js';
import { MEZZI, AUTO_R, MOTO_R, TIPI_AUTO, TIPI_MOTO, CONFRONTO, RIGHE } from './strada_voci.js';
import { barre, segna, voci } from './palestra_barre.js?v=gt100';

const V = 'gt100', $ = (s) => document.querySelector(s), Q = new URLSearchParams(location.search), tocco = matchMedia('(pointer: coarse)').matches, giusta = (v, d = 0) => v.toFixed(d).replace('.', ','), hyp = Math.hypot, PI = Math.PI;
const QN = Q.get('q') || (tocco ? 'mid' : 'high'), QUAL = { low: { dpr: 1, ombra: 0, near: 260, far: 2600 }, mid: { dpr: 1.5, ombra: 1024, near: 330, far: 3200 }, high: { dpr: 2, ombra: 1536, near: 420, far: 4000 } }[QN];
const dico = (t, p) => { $('#carica p').textContent = t; if (p !== undefined) $('#carica i').style.width = Math.round(p * 100) + '%'; };
const SALVA = 'strada.v1', MEM = (() => { try { return JSON.parse(localStorage.getItem(SALVA)) || {}; } catch { return {}; } })(), salva = () => { try { localStorage.setItem(SALVA, JSON.stringify(MEM)); } catch { /* senza memoria si parte sempre dai valori di serie */ } };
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
const MO = new Mondo(world), FX3 = new FX(scene), VETRI = new Glass(scene), NESSUNO = { cars: [] }, SGO = new Sgommate(scene, world, FX3, tocco), OMB = new Ombre(scene, world, !renderer.shadowMap.enabled), audio = new CarAudio(); audio.setVolume(0.7);
const omino = new Walker(world), CHI = makeHero({ look: { top: 'giacca', topC: '#2b3440', bottom: 'jeans', shoes: 'ginnastica' } }); scene.add(CHI.group); CHI.persona(true); if (CHI.helmet) CHI.helmet(true); const SELLA_ = new Pilota(omino, CHI);
const RIDE = { scooter: { seat: 0.86, lean: 0.08, arm: 0.95, el: 0.35, thigh: 1.45, knee: 1.35 }, maxi: { seat: 0.86, lean: 0.02, arm: 1.0, el: 0.3, thigh: 1.5, knee: 1.25 }, naked: { seat: 0.93, lean: 0.3, arm: 0.9, el: 0.4, thigh: 1.0, knee: 1.75 }, sport: { seat: 0.93, lean: 0.75, arm: 1.25, el: 0.2, thigh: 1.05, knee: 2.0 }, enduro: { seat: 0.99, lean: 0.25, arm: 0.85, el: 0.45, thigh: 0.95, knee: 1.6 } };   // le pose in sella di js/main.js
const TAR = { auto: { ...REG_AUTO, ...MEM.auto }, moto: { ...REG_MOTO, ...MEM.moto } }; let nuova = MEM.nuova !== false, mezzo = MEZZI[MEM.mezzo] ? MEM.mezzo : 'ponente', giro = MEM.giro === 'lungo' ? LUNGO : CORTO, io = null, caduta = null; const inp = { gas: 0, freno: 0, sterzo: 0, mano: 0, peso: 0, dietro: 0 }, SOSTE = new Map();

// il modello di un veicolo. Se la forma intera non è ancora arrivata si vede quella semplice, e si cambia appena c'è
const BOZZE = new Set(), modello = (i, col) => { const M = driveModel(i, col); M.lamps = (b, r) => { M.u.uLamp.value.y = b ? 1 : 0; void r; }; if (M.bozza) BOZZE.add(M); M.col = col; return M; };
function rifinisci() { for (const M of BOZZE) { if (provvisorio(VEHICLES[M.veh].P)) continue; BOZZE.delete(M); if (M.via) continue; const n = driveModel(M.veh, M.col); M.group.clear(); M.group.add(...[...n.group.children]); M.wheels = n.wheels; M.mat = n.mat; M.u = n.u; M.ala = n.ala; M.dis = n.dis; } }
// il mezzo che si guida. T: la fisica nuova, C: quella del gioco (una delle due). Camera, strumenti, suoni e chi guida leggono solo questi
class Mezzo {
  constructor(k, col) {
    const i = VEH[k], v = VEHICLES[i]; Object.assign(this, { k, i, v, P: v.P, due: !!v.two, S: specOf(i), M: modello(i, col), T: null, C: null, dmg: null, giuA: 0, giuD: 0, ax: 0, ay: 0, u0: 0, sm: 0, rpm: 800 }); this.M.veh = i; scene.add(this.M.group);
    const f = this.M.wheels.filter((w) => w.front), z = f.reduce((s, w) => s + w.steer.position.z, 0) / (f.length || 1); this.D = DATI[k] || datiDi(v, this.S); this.oz = this.D.wb * (1 - this.D.davanti) - z; this.sel = this.due ? RIDE[v.P.k] || RIDE.scooter : null; this.zs = /scooter|vintage|maxi/.test(v.P.k) ? -0.28 : -0.25;
  }
  metti(x, z, yaw, y) {
    if (nuova) { if (this.T) MO.togli(this.T); this.T = MO.aggiungi(new Telaio(MO, this.D, this.due ? new GuidaMoto(TAR.moto) : new GuidaAuto(TAR.auto))).metti(x, z, yaw, y ?? null); this.C = null; }
    else { if (this.T) MO.togli(this.T); this.T = null; const c = this.C = new Car(world, this.S); c.assist = TAR.auto.aiuti > 0.05; c.auto = true; c.drive = DRIVE.gt63; c.place(x, z, yaw, y); } this.v0 = [0, 0, 0]; this.leggi(0); this.fisso = true;
  }
  leggi(dt) {
    const t = this.T, c = this.C, u = this.u; if (t) { this.x = t.p[0]; this.z = t.p[2]; this.y = t.p[1] - t.h; this.vx = t.v[0]; this.vy = t.v[1]; this.vz = t.v[2]; this.yaw = t.yaw; this.u = t.u; this.vl = t.vl; this.r = t.om[1]; this.lean = this.due ? t.lean : t.lean; this.marcia = t.marcia; this.rpm = t.rpm; this.aria = t.ruote.every((w) => w.aria); this.att = (t.guida && t.guida.att) || {}; }
    else { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); this.x = c.x; this.z = c.z; this.y = c.y; this.vx = s * c.u + k * c.v; this.vz = k * c.u - s * c.v; this.vy = c.vy || 0; this.yaw = c.yaw; this.u = c.u; this.vl = c.v; this.r = c.r; this.lean = this.due ? c.lean : c.roll + c.bodyRoll; this.marcia = c.gear; this.rpm = c.rpm; this.aria = !!c.air; this.att = {}; }
    this.vel = hyp(this.vx, this.vz); if (dt > 0) { const k = Math.min(1, dt * 9); this.ax += ((this.u - u) / dt / 9.81 - this.ax) * k; this.ay += (this.r * this.u / 9.81 - this.ay) * k; }
  }
  passo(dt, I) {
    this.v1 = this.v0; this.v0 = [this.vx, this.vy, this.vz]; if (this.T) this.T.passo(dt, I);
    else { const c = this.C, o = this.I || (this.I = {}); Object.assign(o, { thr: I.gas, brk: I.freno, steer: I.sterzo, hand: I.mano, analog: !I.tasti, nos: 0, peso: I.peso, wh: 0 }); if (this.due && I.peso < -0.3 && I.gas > 0.2) o.brk = 0; c.update(dt, o); for (const e of c.events) if ((e.t === 'hit' || e.t === 'auto') && e.v > 1) colpo({ t: 'urto', v: e.v, x: e.x ?? c.x, z: e.z ?? c.z, nx: e.nx || 0, nz: e.nz || 0 }); c.events.length = 0; if (c.whLoop) { c.whLoop = false; this.giu = 'impennata'; } }
    this.leggi(dt);
  }
  danni() { return this.dmg || (this.dmg = new Dmg(this.M)); }
  via() { if (this.T) MO.togli(this.T); scene.remove(this.M.group); this.M.via = true; if (this.dmg) this.dmg.dispose(); }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion();
// il modello sul corpo della fisica nuova: l'origine del modello è a terra, sotto il baricentro
function disegna(t, M, oz, tilt = 0) {
  const R = t.R, g = M.group; M1.set(R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, 0, 0, 0, 1); g.quaternion.setFromRotationMatrix(M1); V1.set(-t.d[0], -t.h - t.d[1], oz - t.d[2]).applyQuaternion(g.quaternion); g.position.set(t.p[0] + V1.x, t.p[1] + V1.y, t.p[2] + V1.z); if (tilt) g.rotateZ(tilt);
  for (let i = 0; i < M.wheels.length; i++) { const w = M.wheels[i], r = t.ruote[t.due ? (w.front ? 0 : 1) : (w.front ? 0 : 2) + (w.steer.position.x > 0 ? 0 : 1)]; if (w.front) w.steer.rotation.y = r.del; w.spin.position.y = clamp(r.s, -0.12, 0.1); w.spin.rotation.x = r.gi % (2 * PI); }
}
function disegnaVecchia(m) {   // come in js/main.js
  const k = m.C, g = m.M.group; g.position.set(k.x, k.yS + 0.02, k.z); if (k.rib) { g.position.copy(k.rib.pos); g.quaternion.copy(k.rib.quat); } else { g.rotation.set(0, 0, 0); g.rotateY(k.yaw); g.rotateX(-k.pitch - k.bodyPitch); if (m.due) { const f = Math.sin(k.yaw), h = Math.cos(k.yaw), gira = (b, an) => { g.position.x -= f * b * (1 - Math.cos(an)); g.position.z -= h * b * (1 - Math.cos(an)); g.position.y += Math.abs(b * Math.sin(an)) + k.S.r * (1 - Math.cos(an)); g.rotateX(-an); }; if (k.wh > 0.001) gira(k.S.b, k.wh); else if (k.stp > 0.001) gira(-k.S.a, -k.stp); const l = clamp(k.lean, -1.3, 1.3); g.rotateZ(-l + SELLA_.tilt); g.position.y += 0.07 * (1 - Math.cos(l)) - 0.018; } else g.rotateZ(clamp(-k.roll, -0.3, 0.3) - k.bodyRoll); }
  const inR = m.due ? 0 : Math.sin(k.bodyRoll), inS = m.due ? 0 : Math.sin(k.pitch + k.bodyPitch); for (const w of m.M.wheels) { if (!m.due) w.spin.position.y = clamp((w.front ? k.hF : k.hB) - k.dS - inS * (w.front ? k.pw : -k.pw), -0.09, 0.07) + w.steer.position.x * inR; w.spin.rotation.x = (k.wheelRot + (w.front ? 0 : k.rotR || 0)) % (2 * PI); if (w.front) w.steer.rotation.y = k.steer; }
}

// ---------------------------------------------------------------- urti e cadute
let scossa = 0; const FI = new Fisica({ suolo: (x, z, y) => world.surfaceAt(x, z, y, 0.5), mu: SCHIANTO.strada });
function colpo(e, m = io) {
  const k = clamp(e.v / 14, 0, 1), mio = m === io; if (mio) { audio.thud(Math.min(5, 0.4 + e.v * 0.32)); scossa = Math.max(scossa, e.v * 0.04); } if (e.v > 3) FX3.sparks(e.x, (e.y ?? m.y + 0.5), e.z, Math.min(14, e.v | 0), m.vx * 0.3, m.vz * 0.3);
  if (e.t !== 'urto' || m.due) { if (m.due && mio && e.v > 5) m.giu = 'urto'; return; } if (e.v < 1.2) return;
  const s = Math.sin(m.yaw), c = Math.cos(m.yaw), dx = e.x - m.x, dz = e.z - m.z, lx = dx * c - dz * s, lz = dx * s + dz * c - (m.oz || 0), nx = e.nx * c - e.nz * s, nz = e.nx * s + e.nz * c; m.danni().hit(lx, lz, nx, nz, 12 + e.v * 16 * (0.5 + k), undefined, 0.01);
  if (m.T) { let a = 0, d = 0; const P = m.T.P, G = m.T.perm; for (let i = 0; i < P.length; i++) if (P[i].z > m.D.muso - 0.25) a = Math.max(a, G[i]); else if (P[i].z < -m.D.coda + 0.25) d = Math.max(d, G[i]); if (a > m.giuA + 0.04) { accartoccia(m.danni(), a - m.giuA, 1, m.T.t); m.giuA = a; } if (d > m.giuD + 0.04) { accartoccia(m.danni(), d - m.giuD, -1, m.T.t); m.giuD = d; } }
}
function cade(m, perche) {
  if (caduta) return; const B = CHI.body(), q = m.M.group.quaternion.toArray(), g = m.M.group; g.updateMatrixWorld(true); V1.set(0, 0, m.zs).applyMatrix4(g.matrixWorld); const V = (m.v1 || m.v0).slice(), dv = [m.vx - V[0], 0, m.vz - V[2]], su = perche === 'impennata' || perche === 'stoppie', om = m.T ? -(m.T.om[0] * Math.cos(m.yaw) - m.T.om[2] * Math.sin(m.yaw)) : 0;
  if (!m.T) { const t = m.T = MO.aggiungi(new Telaio(MO, m.D, new GuidaMoto(TAR.moto))).metti(m.x, m.z, m.yaw, m.y); t.v = V.slice(); m.C = null; t.om = [0, 0, -Math.sign(m.lean || 1)]; } m.T.guida.caduto = m.T.guida.caduto || perche; SELLA_.off(); Object.assign(omino, { x: V1.x, y: V1.y, z: V1.z, a: m.yaw, ride: null, clip: null, speed: 0 });
  audio.thud(3); FI.svuota(); const r = B && PERSONA.D && B.WQ ? disarciona(FI, PERSONA.D, B, omino, V, dv, { q, ...(su ? { su: 0.2, giro: -om } : {}) }) : null; caduta = { r, t: 0, fermo: 0 }; frase({ impennata: 'Ti sei ribaltato all’indietro', stoppie: 'Ti sei ribaltato in avanti', scivolata: 'Scivolata', urto: 'Sei caduto' }[perche] || 'Sei caduto');
}
function passoCaduta(dt) {
  const k = caduta, r = k.r; k.t += dt; if (r) { if ((k.o = (k.o || 0) - dt) <= 0) { k.o = 0.15; FI.ostacoli = dintorni(world, VEHICLES, [[omino.x, omino.y, omino.z, 9]]); } FI.passo(dt); for (const u of FI.urti) if (u.v > 3 && k.t > (k.s || 0)) { k.s = k.t + 0.25; audio.thud(Math.min(4, 0.6 + u.v * 0.25)); } r.segui(dt); CHI.pose(omino, dt); CHI.group.position.set(omino.x, omino.y, omino.z); CHI.group.rotation.set(0, omino.a, 0); if (r.velocita < 0.25) k.fermo += dt; else k.fermo = 0; }
  if (k.t > 8 || k.t > 1.6 && k.fermo > 1) riprendi();
}
function alzato() { if (!caduta) return; if (caduta.r) { caduta.r.via(); omino.lancio = null; } FI.svuota(); caduta = null; omino.fallen = omino.rise = -1; }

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
addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.code; if (/^(Arrow|Space)/.test(k)) e.preventDefault(); if (!e.repeat) { suona(); TA.add(k); if (k === 'KeyR') riprendi(); if (k === 'KeyC') cambiaVista(); if (k === 'KeyF') fisica(!nuova); if (k === 'KeyP') autopilota(!GI.auto); } });
addEventListener('keyup', (e) => TA.delete(e.code)); addEventListener('blur', () => TA.clear()); const giuT = (...k) => k.some((q) => TA.has(q));
const suona = () => { if (!audio.ctx) { try { audio.start(); } catch { /* senza suono si guida lo stesso */ } } };
function comandi(dt) {
  const due = io.due, a = inp; let g = giuT('KeyW', 'ArrowUp') ? 1 : 0, f = giuT('KeyS', 'ArrowDown') ? 1 : 0, s = (giuT('KeyD', 'ArrowRight') ? 1 : 0) - (giuT('KeyA', 'ArrowLeft') ? 1 : 0), m = giuT('Space') ? 1 : 0, p = (giuT('KeyE') ? 1 : 0) - (giuT('KeyQ', 'ShiftLeft') ? 1 : 0), d = 0, an = false;
  const P = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((q) => q && q.connected && q.buttons.length > 7); if (P) { const z = (v, k) => (Math.abs(v) < k ? 0 : (v - Math.sign(v) * k) / (1 - k)), x = z(P.axes[0] || 0, 0.07), y = z(P.axes[1] || 0, 0.35), b = (i) => P.buttons[i] && P.buttons[i].pressed, val = (i) => (P.buttons[i] ? P.buttons[i].value || (P.buttons[i].pressed ? 1 : 0) : 0), giu = (i) => { const q = b(i) && !PAD.b[i]; PAD.b[i] = b(i); return q; };
    if (Math.abs(x) > 0.01 || val(7) > 0.02 || val(6) > 0.02) PAD.on = true; if (PAD.on) { if (Math.abs(x) > 0) { s = x; an = true; } else if (!s) an = true; g = Math.max(g, val(7)); f = Math.max(f, val(6)); if (y) p = -y; m = Math.max(m, b(0) ? 1 : 0); d = b(2) ? 1 : 0; } if (giu(3)) riprendi(); if (giu(4)) cambiaVista(); if (giu(5)) fisica(!nuova); const rx = z(P.axes[2] || 0, 0.15), ry = z(P.axes[3] || 0, 0.15); if (rx || ry) { CAM.gx = -rx * 2.6; CAM.gy = ry * 0.5; CAM.gt = 0.1; } }
  const L = DITO.leva; if (L) { s = clamp(L.dx / 62, -1, 1); an = true; const y = clamp(L.dy / 70, -1, 1); if (due && Math.abs(y) > 0.55) p = -Math.sign(y) * (Math.abs(y) - 0.55) / 0.45; } else if (DITO.gas || DITO.freno) an = true; g = Math.max(g, DITO.gas); f = Math.max(f, DITO.freno); m = Math.max(m, DITO.mano);
  analogico = an; a.tasti = !an; if (an) a.sterzo = s; else { const v = due ? 2.6 : 3.2; a.sterzo = clamp(a.sterzo + clamp(s - a.sterzo, -(s && s * a.sterzo >= 0 ? v : v * 2.2) * dt, (s && s * a.sterzo >= 0 ? v : v * 2.2) * dt), -1, 1); }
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
function inquadra(dt, subito) {
  const m = io, v = m.vel, giu = caduta && caduta.r, dove = v > 2 && m.u > 0 ? Math.atan2(m.vx, m.vz) : m.yaw; let w = m.yaw + clamp(Math.atan2(Math.sin(dove - m.yaw), Math.cos(dove - m.yaw)), -0.8, 0.8) * sst(2, 8, v) * 0.75; if (giu) w = CAM.y; else w += clamp(m.r, -1.5, 1.5) * 0.12;
  const k = subito ? 1 : 1 - Math.exp(-dt * (m.due ? 5.5 : 4.5)); CAM.y += Math.atan2(Math.sin(w - CAM.y), Math.cos(w - CAM.y)) * k; if ((CAM.gt -= dt) < 0) { CAM.gx *= Math.exp(-dt * 5); CAM.gy *= Math.exp(-dt * 5); } const px = giu ? omino.x : m.x, pz = giu ? omino.z : m.z, py = giu ? omino.y - 0.1 : m.y; CAM.h = subito || Math.abs(py - CAM.h) > 4 ? py : CAM.h + (py - CAM.h) * Math.min(1, dt * 9);
  if (CAM.m === 2 && !giu) { const g = m.M.group; if (m.due) { V1.set(0, m.sel.seat + 0.72, m.zs + 0.28).applyMatrix4(g.matrixWorld); } else V1.set(0.33, m.v.H * 0.79, 0.12 * m.v.L).applyMatrix4(g.matrixWorld); camera.position.copy(V1); const a = m.yaw + CAM.gx + clamp(m.r, -1, 1) * 0.18, pitch = m.T ? m.T.becco * 0.6 : 0; camera.rotation.set(0, 0, 0); camera.rotation.order = 'YXZ'; camera.rotation.y = a + PI; camera.rotation.x = -0.06 - CAM.gy * 0.5 + pitch; camera.rotation.z = m.due ? m.lean * 0.55 : m.lean * 0.5; camera.fov = lerp(66, 76, sst(10, 50, v)); camera.updateProjectionMatrix(); return; }
  const L = m.v.L, D0 = (m.due ? 4.1 : 1.5 + L * 0.98) * (CAM.m === 1 ? 0.78 : 1) + (giu ? 1.2 : 0), d0 = D0 * (1 + 0.1 * sst(8, 40, v)), h = (m.due ? 1.55 : 0.6 + m.v.H * 0.82) * (CAM.m === 1 ? 0.86 : 1) + CAM.gy * 4, a = CAM.y + CAM.gx, bx = -Math.sin(a), bz = -Math.cos(a), ty = CAM.h + (m.due ? 1.05 : m.v.H * 0.72), cy0 = CAM.h + h + 0.45; COL.length = 0; world.nearColliders(px + bx * d0 / 2, pz + bz * d0 / 2, d0 / 2 + 1, COL); let d = d0; for (let q = 0.5; q <= d0; q += 0.35) if (coperto(px + bx * (q + 0.3), lerp(ty, cy0, q / d0), pz + bz * (q + 0.3))) { d = Math.max(giu ? 2.4 : 0.9, q - 0.2); break; } CAM.d = subito || d < CAM.d ? d : CAM.d + (d - CAM.d) * Math.min(1, dt * 3);
  const x = px + bx * CAM.d, z = pz + bz * CAM.d; let y = lerp(ty, cy0, CAM.d / d0) + 0.15; y = Math.max(y, world.surfaceAt(x, z, y + 1, 0.5) + 0.45); camera.position.set(x, y, z); if (scossa > 0.005) { camera.position.x += (Math.random() - 0.5) * scossa * 0.35; camera.position.y += (Math.random() - 0.5) * scossa * 0.35; scossa *= Math.exp(-dt * 7); }
  camera.up.set(0, 1, 0); camera.lookAt(px - bx * 4.5, ty + 0.12, pz - bz * 4.5); CAM.roll += ((m.due && !giu ? m.lean * 0.16 : 0) - CAM.roll) * Math.min(1, dt * 7); camera.rotateZ(CAM.roll); const fov = lerp(60, 72, sst(10, 55, v)); if (Math.abs(fov - camera.fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------------------------------------------------------------- strumenti e misure
const MIS = { a: null, f: null, pa: null, pf: null, g: 0, gT: 0 }, gx = $('#gpunto'), ga = $('#gtraccia');
function misura(dt) {
  const k = io.vel * 3.6, M = MIS; if (io.vel < 0.15) M.pa = { t: 0 }; else if (M.pa) { M.pa.t += dt; if (inp.gas < 0.5 || GI.auto) M.pa = null; else if (k >= 50 && !M.pa.c) { M.pa.c = M.pa.t; } if (M.pa && k >= 100) { M.a = M.pa.t; M.pa = null; frase('0–100 in ' + giusta(M.a, 1) + ' s'); } }
  if (M.pf) { M.pf.d += io.vel * dt; M.pf.t += dt; if (inp.freno < 0.5) M.pf = null; else if (k < 1.5) { M.f = [M.pf.v, M.pf.d]; frase(`Frenata da ${Math.round(M.pf.v)}: ${giusta(M.pf.d, 1)} m`); M.pf = null; } } else if (inp.freno > 0.8 && k > 29 && io.u > 0) M.pf = { v: k, d: 0, t: 0 };
  const g = Math.abs(io.ay); if (g > M.g) { M.g = g; M.gT = 4; } else if ((M.gT -= dt) < 0) M.g = Math.max(g, M.g - dt * 0.5);
}
let hT = 0; function strumenti(dt) {
  if ((hT -= dt) > 0) return; hT = 0.05; const k = Math.round(io.vel * 3.6), q = io.att || {}; $('#vel').textContent = k; $('#marcia').textContent = io.marcia === -1 || io.T && io.T.guida.retroM ? 'R' : io.D.cvt || io.S.ev ? 'D' : io.marcia || 'N'; $('#giri i').style.width = clamp(io.rpm / ((io.D.mot && io.D.mot.max) || io.S.redline || 6500), 0, 1) * 100 + '%';
  const R = 27; gx.setAttribute('cx', 36 - clamp(-io.ay, -1.3, 1.3) / 1.3 * -R); gx.setAttribute('cy', 36 + clamp(io.ax, -1.3, 1.3) / 1.3 * R); void ga; $('#glat').textContent = giusta(MIS.g, 2) + ' g'; for (const n of ['abs', 'tc', 'esp']) $('#' + n).classList.toggle('su', !!q[n]); $('#esp').hidden = io.due; $('#piega').hidden = !io.due; if (io.due) $('#piega').textContent = Math.round(Math.abs(io.lean) * 57.3) + '°';
  $('#giroT').textContent = GI.on ? tempo(GI.t) : '–:––'; const b = GI.meglio[(giro === LUNGO ? 'lungo' : 'corto') + '|' + mezzo + '|' + (nuova ? 'n' : 'v')]; $('#giroB').textContent = b ? 'migliore ' + tempo(b) : '';
}

// ---------------------------------------------------------------- scelte
function scegli(k) { const p = io && { x: io.x, z: io.z, yaw: io.yaw, y: io.y }; alzato(); if (io) io.via(); SELLA_.off(); mezzo = MEM.mezzo = k; salva(); io = new Mezzo(k, MEZZI[k][1]); CHI.group.visible = io.due; if (io.due) { omino.ride = io.sel; omino.speed = 0; omino.fallen = omino.rise = -1; CHI.snap(); } if (p) posaIn(...inStrada(p.x, p.z, p.yaw), p.y + 0.5); pannello(); }
function inStrada(x, z, yaw) { const [i, d] = doveSono(x, z), p = giro[i], q = giro[(i + 2) % giro.length]; if (d < 9) return [p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])]; const r = world.nearestRoad(x, z, 120); if (!r) return [giro[0][0], giro[0][1], 0]; return [r.x, r.z, Math.cos(r.a - yaw) < 0 ? r.a + PI : r.a]; }
function posaIn(x, z, yaw, y) { const g = world.surfaceAt(x, z, y ?? 60, 0.5); io.metti(x, z, yaw, g); io.giu = null; GI.i = doveSono(x, z)[0]; GI.iP = GI.i; GI.tot = 0; GI.on = false; GI.s = { i: GI.i, tot: 0, max: io.due ? 12 : 14 }; CAM.y = yaw; MIS.g = 0; MIS.pa = MIS.pf = null; inquadra(0.016, true); }
function riprendi() { const p = caduta && caduta.r ? { x: omino.x, z: omino.z } : io, y = io.y; alzato(); if (io.dmg || io.due) { const k = mezzo; io.via(); io = new Mezzo(k, MEZZI[k][1]); if (io.due) { omino.ride = io.sel; omino.speed = 0; CHI.snap(); } } posaIn(...inStrada(p.x, p.z, io.yaw || CAM.y), y + 1); }
function daCapo() { alzato(); const p = giro[0], q = giro[2]; posaIn(p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])); }
function fisica(n) { if (n === nuova) return; nuova = MEM.nuova = n; salva(); GI.auto = false; const p = { x: io.x, z: io.z, yaw: io.yaw, y: io.y, u: io.u }; alzato(); io.metti(p.x, p.z, p.yaw, p.y); if (p.u > 1) { if (io.T) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw); io.T.v = [s * p.u, 0, c * p.u]; for (const w of io.T.ruote) w.om = p.u / w.r; } else { io.C.u = p.u; let g = 1; const S = io.S; while (g < S.gears.length && p.u / S.r * S.gears[g - 1] * S.final * 9.55 > S.redline * 0.75) g++; io.C.gear = g; } } if (io.due) CHI.snap(); frase(n ? 'Fisica nuova' : 'Fisica del gioco'); pannello(); }
function autopilota(on) { if (on && !nuova) { fisica(true); } GI.auto = on; GI.s = { i: doveSono(io.x, io.z)[0], tot: 0, max: io.due ? 12 : 14 }; if (on && doveSono(io.x, io.z)[1] > 8) daCapo(); GI.auto = on; if (!on) GI.on = false; $('#pilota').setAttribute('aria-pressed', on); frase(on ? 'Guida da solo: tocca un comando per riprendere' : 'Guidi tu'); }
function valori() { const due = io.due, n = due ? 'moto' : 'auto'; MEM[n] = TAR[n]; salva(); if (io.T) Object.assign(io.T.guida.reg, TAR[n]); }
const premi = (b, on) => b.setAttribute('aria-pressed', on);
let fattoPer = ''; function pannello() {
  for (const b of document.querySelectorAll('#mezziA button,#mezziD button')) premi(b, b.dataset.k === mezzo); premi($('#fN'), nuova); premi($('#fV'), !nuova); premi($('#gC'), giro === CORTO); premi($('#gL'), giro === LUNGO); premi($('#frecce'), GI.mostra); const n = io.due ? 'moto' : 'auto'; $('#soloNuova').hidden = nuova; $('#regola').hidden = !nuova;
  if (fattoPer !== n) { fattoPer = n; const B = $('#barre'); B.textContent = ''; const di = n === 'moto' ? REG_MOTO : REG_AUTO; barre(B, n === 'moto' ? MOTO_R : AUTO_R, n, (k) => TAR[n][k], (k, v) => { TAR[n][k] = v; }, () => { valori(); tipi(); }, (k) => di[k]); } segna(n === 'moto' ? MOTO_R : AUTO_R, n, (k) => TAR[n][k]); tipi(); confronto();
}
function tipi() { const n = io.due ? 'moto' : 'auto', L = n === 'moto' ? TIPI_MOTO : TIPI_AUTO, D = $('#tipi'), base = n === 'moto' ? REG_MOTO : REG_AUTO; if (D.dataset.n !== n) { D.dataset.n = n; D.replaceChildren(...L.map(([t, , s]) => { const b = document.createElement('button'); b.textContent = t; b.title = s; b.onclick = () => { Object.assign(TAR[n], base, L.find((q) => q[0] === t)[1]); valori(); segna(n === 'moto' ? MOTO_R : AUTO_R, n, (k) => TAR[n][k]); tipi(); }; return b; })); } let q = null; [...D.children].forEach((b, i) => { const w = { ...base, ...L[i][1] }, on = Object.keys(base).every((k) => Math.abs(w[k] - TAR[n][k]) < 1e-6); premi(b, on); if (on) q = L[i]; }); $('#tipoN').textContent = q ? q[2] : 'Valori tuoi.'; segna(n === 'moto' ? MOTO_R : AUTO_R, n, (k) => TAR[n][k]); }
function confronto() { const c = CONFRONTO[mezzo]; $('#cNome').textContent = MEZZI[mezzo][0]; $('#cTab').replaceChildren(...RIGHE.filter((r) => c && c[r[0]]).map(([k, t, u, d, max]) => { const [vera, nu, ve] = c[k], r = document.createElement('div'), h = document.createElement('h4'); h.textContent = t; r.append(h); for (const [n, v, cl] of [['Vera', vera, 'v'], ['Nuova', nu, 'n'], ['Del gioco', ve, 'g']]) { const a = document.createElement('div'), e = document.createElement('span'), i = document.createElement('i'), o = document.createElement('b'), m = Array.isArray(v) ? (v[0] + v[1]) / 2 : v; a.className = 'c ' + cl; e.textContent = n; i.style.width = (v == null ? 0 : clamp(m / max, 0.02, 1) * 100) + '%'; o.textContent = v == null ? '–' : (Array.isArray(v) ? v.map((q) => giusta(q, d)).join('–') : giusta(v, d)) + ' ' + u; const z = document.createElement('div'); z.append(i); a.append(e, z, o); r.append(a); } return r; })); }
for (const k in MEZZI) { const b = document.createElement('button'); b.textContent = MEZZI[k][0]; b.dataset.k = k; b.onclick = () => scegli(k); $(VEHICLES[VEH[k]].two ? '#mezziD' : '#mezziA').append(b); }
$('#fN').onclick = () => fisica(true); $('#fV').onclick = () => fisica(false); $('#gC').onclick = () => { giro = CORTO; MEM.giro = 'corto'; salva(); daCapo(); pannello(); }; $('#gL').onclick = () => { giro = LUNGO; MEM.giro = 'lungo'; salva(); daCapo(); pannello(); }; $('#frecce').onclick = () => { GI.mostra = MEM.mostra = !GI.mostra; salva(); pannello(); }; $('#pilota').onclick = () => autopilota(!GI.auto); $('#capo').onclick = daCapo; $('#rip').onclick = riprendi; $('#rip2').onclick = riprendi; $('#vista').onclick = cambiaVista;
$('#copia').onclick = async () => { const n = io.due ? 'moto' : 'auto', t = `Valori ${n} (fisica nuova, ${MEZZI[mezzo][0]}): ` + voci(n === 'moto' ? MOTO_R : AUTO_R).map(([k, , , , , , d]) => `${k} ${TAR[n][k].toFixed(d)}`).join(', '); try { await navigator.clipboard.writeText(t); $('#nota').textContent = 'Copiati: incollali in chat.'; } catch { $('#nota').textContent = t; } };
const apri = (on) => { $('#pannello').classList.toggle('chiuso', !on); $('#apri').textContent = on ? 'Chiudi' : 'Regola'; $('#apri').setAttribute('aria-expanded', on); document.body.classList.toggle('aperto', on); centra(); }; $('#apri').onclick = () => apri($('#pannello').classList.contains('chiuso')); apri(innerWidth > 1000 && !tocco);
for (const b of document.querySelectorAll('button')) b.addEventListener('click', () => { b.blur(); suona(); });

// ---------------------------------------------------------------- un fotogramma
const SU = { S: null, drive: { nuova: true }, rpm: 0, speed: 0, u: 0, v: 0, r: 0, x: 0, y: 0, z: 0, yaw: 0, gear: 1, boost: 0, slipR: 0, slipF: 0, wheelSpin: 0, ws: 0, hand: 0, bo: 0, skF: 0, skR: 0, air: false, nosF: 0, reg: 0, throttle: 0, pitch: 0, roll: 0, rib: null, lean: 0, dem: 0, peso: 0, wh: 0, stp: 0, kb: 0, lastAx: 0 }, OC = { car: SU, veh: 0, via: false, yaw: 0, neon: 0, left: [], traffic: [], cam: null, giu: 0 };
function riassunto() {   // quello che suoni, segni di gomme, ombra e chi guida vogliono sapere del mezzo
  const m = io, t = m.T, s = SU; Object.assign(s, { S: m.S, rpm: m.rpm, speed: m.vel, u: m.u, v: m.vl, r: m.r, x: m.x, y: m.y, z: m.z, yaw: m.yaw, gear: m.marcia, air: m.aria, hand: inp.mano, lean: m.lean, dem: inp.sterzo, peso: inp.peso, kb: inp.freno, lastAx: m.ax * 9.81 });
  if (t) { const f = (a) => t.ruote.filter((w) => w.ant === a).reduce((q, w) => Math.max(q, w.aria ? 0 : w.ro), 0), sc = sst(4, 9, m.vel), F = f(true), R = f(false); s.slipF = F > 0.9 ? 0.09 + (F - 0.9) * 0.25 * sc : 0; s.slipR = R > 0.9 ? 0.09 + (R - 0.9) * 0.25 * sc : 0; s.skF = clamp((F - 1.25) / 1.6, 0, 1); s.skR = clamp((R - 1.25) / 1.6, 0, 1); s.wheelSpin = t.traente.some((w) => w.kap > 0.5) ? 0.6 : 0; s.ws = s.wheelSpin * 6; const b = t.becco; s.wh = m.due && t.ruote[0].aria && b > 0.02 ? b : 0; s.stp = m.due && t.ruote[1].aria && b < -0.02 ? -b : 0; s.pitch = m.due ? 0 : t.becco; s.roll = 0; }
  else { const c = m.C; Object.assign(s, { slipF: c.slipF, slipR: c.slipR, wheelSpin: c.wheelSpin, ws: c.ws, skF: m.due ? c.skF || 0 : clamp((c.slipF - 0.3) / 0.2, 0, 0.7), skR: m.due ? c.skR || 0 : Math.max(clamp((c.slipR - 0.26) / 0.2, 0, 1), c.hand ? 0.9 : 0), wh: c.wh, stp: c.stp || 0, pitch: c.pitch, roll: c.roll, dem: c.dem, rib: c.rib }); }
}
let ms = 0, lento = 0, nF = 0; function passo(dt) {
  comandi(dt); const t0 = performance.now(); if (caduta && caduta.r) passoCaduta(dt); else if (caduta) { caduta.t += dt; if (caduta.t > 2.5) riprendi(); } io.passo(dt, caduta ? null : inp); const t = io.T; for (const o of MO.vivi) if (o !== t && !o.fermo) o.passo(dt, null);
  MO.sosta((i) => datiDi(VEHICLES[i], specOf(i)), (o, c) => { const i = c._v, M = modello(i, c[3]), v = VEHICLES[i], f = M.wheels.filter((w) => w.front), z = f.reduce((s, w) => s + w.steer.position.z, 0) / (f.length || 1); scene.add(M.group); SOSTE.set(o, { M, T: o, D: o.D, v, due: !!v.two, oz: o.D.wb * (1 - o.D.davanti) - z, giuA: 0, giuD: 0, dmg: null, danni() { return this.dmg || (this.dmg = new Dmg(this.M)); } }); });
  ms += (performance.now() - t0 - ms) * 0.05; if (t) { for (const e of t.eventi) colpo(e); t.eventi.length = 0; if (t.guida.caduto && !caduta) cade(io, t.guida.caduto); } for (const [o, m] of SOSTE) { for (const e of o.eventi) { Object.assign(m, { x: o.p[0], y: o.p[1] - o.h, z: o.p[2], yaw: o.yaw, vx: o.v[0], vz: o.v[2] }); colpo(e, m); } o.eventi.length = 0; } if (io.giu && !caduta) cade(io, io.giu); io.giu = null; passoUrti(4); rifinisci(); riassunto();
  if (io.T) disegna(io.T, io.M, io.oz, io.due && !caduta ? SELLA_.tilt : 0); else disegnaVecchia(io); for (const [o, m] of SOSTE) if (!o.fermo || !m.posto) { disegna(o, m.M, m.oz); m.posto = o.fermo; } io.M.lamps(inp.freno > 0.05 || !!inp.mano, io.marcia === -1 || !!(io.T && io.T.guida.retroM));
  if (io.due && !caduta) { SELLA_.ride(dt, SU, inp.gas, io.sel, io.P, io.zs); omino.speed = 0; CHI.pose(omino, dt); const g = io.M.group; g.updateMatrixWorld(true); V1.set(0, 0, io.zs).applyMatrix4(g.matrixWorld); omino.x = V1.x; omino.y = V1.y; omino.z = V1.z; omino.a = io.yaw; CHI.group.position.copy(V1); CHI.group.quaternion.copy(g.quaternion); CHI.group.visible = CAM.m !== 2; } else if (io.due) CHI.group.visible = true;
  passoGiro(dt); misura(dt); strumenti(dt); audio.update(dt, SU, inp.gas, true); SGO.update(dt, SU, io.M.wheels, !caduta); inquadra(dt); FX3.update(dt, camera);
}
let ieri = 0, tm = 0; function quadro(now) {
  requestAnimationFrame(quadro); const d = Math.min(0.05, Math.max(0.001, (now - ieri) / 1000)); ieri = now; if (document.hidden) return; if (!self.FERMO) passo(d); tm += d; mostra(); if (fraseT > 0 && (fraseT -= d) <= 0) $('#frase').classList.remove('su');
  if (!self.FERMO && nF++ > 120) { lento += ((d > 0.026 ? 1 : 0) - lento) * 0.02; if (lento > 0.55 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.85); renderer.setPixelRatio(dpr); lento = 0; nF = 0; } }   // se non ce la fa, meno punti: la guida resta fluida
}
function mostra() {
  const x = io.x, z = io.z, l = Math.min(80, 2 * io.vel); world.update(x + Math.sin(io.yaw) * l, z + Math.cos(io.yaw) * l, 3); world.fac.passo(camera.position.x, camera.position.y, camera.position.z); world.arriva(1.5e6); VETRI.update(NESSUNO, world, camera.position); sky.position.copy(camera.position); MARE.follow(camera.position); MARE.update(tm, camera.position);
  const h = hyp(SOLE.x, SOLE.z) || 1, q = 140 / sun.shadow.mapSize.x, ax = V1.set(SOLE.z / h, 0, -SOLE.x / h), ay = V2.crossVectors(SOLE, ax), a = x * ax.x + z * ax.z, b = x * ay.x + io.y * ay.y + z * ay.z, da = Math.round(a / q) * q - a, db = Math.round(b / q) * q - b; sun.target.position.set(x, io.y, z).addScaledVector(ax, da).addScaledVector(ay, db); sun.position.copy(sun.target.position).addScaledVector(SOLE, 200);
  OC.veh = io.i; OC.yaw = io.yaw; OC.cam = camera.position; OC.giu = caduta && io.due ? 1.4 : 0; OMB.update(OC); renderer.render(scene, camera);
}
{ const P = VEHICLES[VEH[mezzo]].P, t0 = performance.now(); if (!VEHICLES[VEH[mezzo]].two) { chiediGuidata(P); while (provvisorio(P) && performance.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 50)); } }
scegli(mezzo); daCapo(); pannello(); for (let n = 0; n < 200 && world.arrivi.length; n++) world.arriva(5e6); mostra(); dico('', 1); $('#carica').hidden = true; frase(tocco ? 'Leva a sinistra, pedali a destra' : 'W S A D o le frecce. Segui le frecce blu'); self.STRADA = { get io() { return io; }, inp, CAM, GI, MO, world, scene, camera, renderer, passo, mostra, scegli, fisica, autopilota, daCapo, riprendi, TAR, valori, cade, get caduta() { return caduta; }, get ms() { return ms; }, SOSTE, posaIn, DN, giorno, omino, Q1, inquadra };
setTimeout(() => { for (const k in MEZZI) if (!VEHICLES[VEH[k]].two) chiediGuidata(VEHICLES[VEH[k]].P); }, 3000);
requestAnimationFrame((t) => { ieri = t; requestAnimationFrame(quadro); });
