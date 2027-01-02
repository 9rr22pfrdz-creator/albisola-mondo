// Prova su strada (strada.html, FISICA.md): le vie vere attorno a piazza dei Mille con la fisica nuova dei veicoli (js/telaio*.js).
// Usa il mondo, i modelli e chi guida del gioco senza cambiarli. Qui: scena, comandi, camere, strumenti, cadute, regolazioni.
import * as THREE from 'three';
import { immagine } from './leggera.js?v=gt100';
import { World, makeTextures, makeMaterials } from './world.js?v=gt100';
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
import { Fisica, SCHIANTO, disarciona, dintorni, veicolo, forma } from './schianto.js?v=gt100';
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
import { Mondo, datiDi, FONDI, TERRA, ERBA } from './telaio_mondo.js';
import { moto } from './due_modello.js';
import { PilotaDue, PIL } from './due_pilota.js';
import { camera as segueDue, nuovaCamera, CAMERA, liscia } from './due_camera.js';
import { LUNGO, CORTO } from './strada_giri.js';
import { pilota } from './strada_via.js';
import { STERRATO, quota, dentro, inPista, disegnaCampo } from './strada_sterrato.js';
import { A10, META, VIE, Traffico, QUANTE, DESTRA, punto, dove } from './strada_traffico.js';
import { MEZZI, AIUTI, AUTO_R, URTATE, COM0, COM_A, COM_M, COM_L, VERI, interi } from './strada_voci.js';
import { barre, voci } from './strada_barre.js';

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
const GIRI = { corto: CORTO, lungo: LUNGO, a10: A10, sterrato: STERRATO }; let giro = GIRI[MEM.giro] || CORTO;
// aspetta che ci siano le vie attorno a un punto
async function vie(p, testo) { let n = 0; world.update(p[0], p[1], 60); while ((world.pending() > 0 || world.tiles.size < 4) && n++ < 4000) { await new Promise((r) => setTimeout(r, 30)); world.update(p[0], p[1], 60); const q = [...world.tiles.values()].filter((t) => hyp(t.ox + 100 - p[0], t.oz + 100 - p[1]) < 450).length; dico(testo, 0.35 + 0.55 * Math.min(1, q / 14)); if (q >= 12 && world.pending() === 0) break; } }
// lo sterrato è un posto finto al largo, dove la mappa è vuota: il suo terreno si aggiunge a quello del mondo solo lì (js/strada_sterrato.js)
const STO = () => giro === STERRATO, dove_ = () => giro === A10 ? 'a10' : STO() ? 'sterrato' : 'vie'; let CAMPO = null; { const sa = world.surfaceAt.bind(world), ga = world.groundAt.bind(world); world.surfaceAt = (x, z, y, su, veri) => CAMPO && dentro(x, z) ? quota(x, z) : sa(x, z, y, su, veri); world.groundAt = (x, z) => CAMPO && dentro(x, z) ? quota(x, z) : ga(x, z); }
async function prepara() { if (STO() && !CAMPO) { dico('Preparo lo sterrato…', 0.7); await new Promise((r) => setTimeout(r, 30)); CAMPO = disegnaCampo(THREE); scene.add(CAMPO); } if (CAMPO) CAMPO.visible = STO(); if (STO()) { world.update(giro[15][0], giro[15][1], 60); return; } await vie(giro[15], giro === A10 ? 'Costruisco l’autostrada…' : 'Costruisco le vie attorno a piazza dei Mille…'); }
await prepara();
dico('Preparo i mezzi…', 0.93); await PERSONA_OK; playerCar('#0b0c0f', renderer);   // playerCar: prepara i riflessi delle carrozzerie

// ---------------------------------------------------------------- il mondo per la fisica, chi guida, suoni e fumo
const MO = new Mondo(world); { const pr = MO.presa; MO.presa = function (x, z, y) { if (!CAMPO || !dentro(x, z)) return pr.call(this, x, z, y); const f = this.fondo = inPista(x, z) ? TERRA : ERBA; this.rotola = FONDI[f][1]; return FONDI[f][0]; }; }
const FX3 = new FX(scene), VETRI = new Glass(scene), NESSUNO = { cars: [] }, SGO = new Sgommate(scene, world, FX3, tocco, (x, z) => !!(io && io.T) && io.T.ruote.some((r) => r.fondo >= 3 && hyp(r.cx - x, r.cz - z) < 0.8)), OMB = new Ombre(scene, world, !renderer.shadowMap.enabled), audio = new CarAudio(); audio.setVolume(0.7);
const omino = new Walker(world), CHI = makeHero({ look: { top: 'giacca', topC: '#2b3440', bottom: 'jeans', shoes: 'ginnastica' } }); scene.add(CHI.group); CHI.persona(true); if (CHI.helmet) CHI.helmet(true); const PIL_ = new PilotaDue(CHI), CAD = nuovaCamera();   // PIL_: chi guida le moto
// I valori. Un carattere decide tutto; i cursori della pagina (VOCI) ne cambiano alcuni sopra. In memoria restano il nome del carattere e solo i cursori mossi: così se un giorno cambiano i numeri di
// serie, chi non li ha toccati ha quelli nuovi. I controlli elettronici spenti stanno per conto loro (MEM.spenti), perché valgono con qualunque carattere
const SENZA = 'Senza aiuti', TIPI = { auto: TIPI_AUTO.filter((q) => q[0] !== SENZA), moto: TIPI_DUE.filter((q) => q[0] !== SENZA) }, BASE = { auto: { ...REG_AUTO, ...VERI }, moto: { ...REG_DUE, ...VERI } }, VOCI = { auto: [...AUTO_R, URTATE], moto: [...DUE_R, URTATE] }, MIE = { auto: voci(AUTO_R).map((q) => q[0]), moto: voci(DUE_R).map((q) => q[0]) };
const tipoDi = (n, t) => interi(BASE[n], (TIPI[n].find((q) => q[0] === t) || TIPI[n][0])[1]), CHI_A = { auto: AIUTI.auto.map((q) => q[0]), moto: AIUTI.moto.map((q) => q[0]) }, spenti = (n) => CHI_A[n].filter((k) => !TAR[n][k]);
// chi aveva salvato i valori con il pannello di prima (tutti in fila, anche quelli che adesso non hanno più un cursore): si tiene il carattere più vicino e i cursori che ci sono ancora. Una volta sola
if (!MEM.v4) {
  for (const n of ['auto', 'moto']) { const m = MEM[n]; if (!m) continue; if (m.tipo === SENZA) { const q = MEM.spenti && MEM.spenti[n]; MEM.spenti = { ...MEM.spenti, [n]: Array.isArray(q) ? q : CHI_A[n] }; delete MEM[n]; } else if (m.val && !m.tipo) { const v = m.val; if (!MEM.v3 && n === 'moto' && v.svolte === 1) { delete v.svolte; delete v.finoA; } const pari = (q) => { const w = tipoDi(n, q[0]); return Object.keys(w).filter((k) => Math.abs(w[k] - v[k]) < 1e-6).length; }, t = TIPI[n].reduce((a, b) => (pari(b) > pari(a) ? b : a)); const w = tipoDi(n, t[0]); MEM[n] = { tipo: t[0], val: Object.fromEntries(MIE[n].filter((k) => Number.isFinite(v[k]) && Math.abs(v[k] - w[k]) > 1e-6).map((k) => [k, v[k]])) }; } }
  if (MEM.com) { if (MEM.com.peso !== undefined) MEM.com.urtate = MEM.com.peso; } delete MEM.prima; delete MEM.nuova; MEM.v3 = MEM.v4 = 1; salva();
}
// dal 2-1-2027 gas e freno in curva hanno tre cursori invece di uno: chi aveva mosso i suoi ritrova la stessa guida, e chi aveva proprio i valori di «Personale» se lo ritrova scelto
if (!MEM.v5) { const m = MEM.moto; if (m && m.tipo === 'Equilibrata' && m.val && Object.keys(m.val).length) { const a = Number.isFinite(m.val.apre) ? m.val.apre : 1, v = { chiude: 0, dritta: -a, ...m.val }, w = tipoDi('moto', 'Personale'), q = { ...tipoDi('moto', 'Equilibrata'), ...v }; MEM.moto = MIE.moto.every((k) => Math.abs(q[k] - w[k]) < 1e-6) ? { tipo: 'Personale', val: {} } : { tipo: m.tipo, val: v }; } MEM.v5 = 1; salva(); }
const CUR_C = [...voci(COM_M), ...COM_L, URTATE].map((q) => q[0]), soli = (L, v) => Object.fromEntries(L.filter((k) => v && Number.isFinite(v[k])).map((k) => [k, v[k]])), SCELTO = Object.fromEntries(['auto', 'moto'].map((n) => { const t = MEM[n] && MEM[n].tipo; return [n, TIPI[n].some((q) => q[0] === t) ? t : TIPI[n][0][0]]; }));
const parti = (n) => { const o = { ...tipoDi(n, SCELTO[n]), ...soli(MIE[n], MEM[n] && MEM[n].val) }, s = MEM.spenti && MEM.spenti[n]; for (const [k, , a, b] of voci(VOCI[n])) if (k in o) o[k] = clamp(o[k], a, b); for (const k of CHI_A[n]) o[k] = Array.isArray(s) && s.includes(k) ? 0 : 1; return o; }, TAR = { auto: parti('auto'), moto: parti('moto'), com: { ...COM0, ...soli(CUR_C, MEM.com) } };
const mossi = (n) => { const w = tipoDi(n, SCELTO[n]); return MIE[n].filter((k) => Math.abs(w[k] - TAR[n][k]) > 1e-6); };
let mezzo = MEZZI[MEM.mezzo] ? MEM.mezzo : 'ponente', io = null, caduta = null; const inp = { gas: 0, freno: 0, sterzo: 0, mano: 0, peso: 0, dietro: 0 }, SOSTE = new Map();

// il modello di un veicolo. Se la forma intera non è ancora arrivata si vede quella semplice, e si cambia appena c'è
const BOZZE = new Set(), modello = (i, col) => { const M = driveModel(i, col); M.lamps = (b, r) => { M.u.uLamp.value.y = b ? 1 : 0; void r; }; if (M.bozza) BOZZE.add(M); M.col = col; return M; };
function rifinisci() { for (const M of BOZZE) { if (provvisorio(VEHICLES[M.veh].P)) continue; BOZZE.delete(M); if (M.via) continue; const n = driveModel(M.veh, M.col); M.group.clear(); M.group.add(...[...n.group.children]); M.wheels = n.wheels; M.mat = n.mat; M.u = n.u; M.ala = n.ala; M.dis = n.dis; } }
// il mezzo che si guida. T: la sua fisica. Camera, strumenti, suoni e chi guida leggono solo questi
class Mezzo {
  constructor(k, col) {
    const i = VEH[k], v = VEHICLES[i], due = !!v.two; Object.assign(this, { k, i, v, P: v.P, due, S: specOf(i), D: due ? DATI_DUE[k] : DATI[k] || datiDi(v, specOf(i)), T: null, dmg: null, giuA: 0, giuD: 0, giuS: 0, giuX: 0, ax: 0, ay: 0, u0: 0, sm: 0, rpm: 800 }); this.M = due ? moto(k, col, this.D) : modello(i, col); this.M.veh = i; scene.add(this.M.group);
    const f = this.M.wheels.filter((w) => w.front), z = f.reduce((s, w) => s + w.steer.position.z, 0) / (f.length || 1); this.oz = this.D.wb * (1 - this.D.davanti) - z; this.va = [0, 0, 0]; this.tv = 0;
  }
  metti(x, z, yaw, y, v = 0) {
    if (this.T) MO.togli(this.T); this.T = MO.aggiungi(this.due ? new Due(MO, this.D, new GuidaDue(TAR.moto)) : new Telaio(MO, this.D, new GuidaAuto(TAR.auto))).metti(x, z, yaw, y ?? null, v); this.v0 = [0, 0, 0]; this.va = [0, 0, 0]; this.leggi(0); this.fisso = true;
  }
  leggi(dt) {
    const t = this.T, u = this.u; this.x = t.p[0]; this.z = t.p[2]; this.y = t.p[1] - t.h; this.vx = t.v[0]; this.vy = t.v[1]; this.vz = t.v[2]; this.yaw = t.yaw; this.u = t.u; this.vl = t.vl; this.r = t.om[1]; this.lean = t.lean; this.marcia = t.marcia; this.rpm = t.rpm; this.aria = t.ruote.every((w) => w.aria); this.att = (t.guida && t.guida.att) || {};
    this.vel = hyp(this.vx, this.vz); if (dt > 0) { const k = Math.min(1, dt * 9); this.ax += ((this.u - u) / dt / 9.81 - this.ax) * k; this.ay += (this.r * this.u / 9.81 - this.ay) * k; }
  }
  passo(dt, I) {   // tutti i veicoli insieme: è così che si toccano fra loro, con spinte uguali e contrarie
    this.v1 = this.v0; this.v0 = [this.vx, this.vy, this.vz]; if (this.vel > hyp(this.va[0], this.va[2])) { this.va = this.v0; this.vt = 0; } else if ((this.vt += dt) > 0.25) { this.va = this.v1; this.vt = 0; }   // va: la velocità di un attimo fa, che è quella con cui parte chi viene sbalzato
    MO.passo(dt, (t) => (t === this.T ? I : TRA.on ? TRA.comandi(t) : null));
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

// ---------------------------------------------------------------- l'autostrada: le auto in marcia (js/strada_traffico.js). IOA: dove si è sulla carreggiata
const TRA = new Traffico(MO, (k, col) => {
  const i = VEH[k], v = VEHICLES[i], M = modello(i, col), f = M.wheels.filter((w) => w.front), D = datiDi(v, specOf(i)); scene.add(M.group);
  return { k, M, D, v, oz: D.wb * (1 - D.davanti) - f.reduce((s, w) => s + w.steer.position.z, 0) / (f.length || 1), giuA: 0, giuD: 0, giuS: 0, giuX: 0, vel: 0, dmg: null, posto: false, danni() { return this.dmg || (this.dmg = new Dmg(this.M)); } };
}, (a) => { scene.remove(a.M.group); a.M.via = true; BOZZE.delete(a.M); if (a.dmg) a.dmg.dispose(); }); TRA.quante = QUANTE[MEM.traffico] ?? QUANTE.Normale;
const IOA = { v: 0, s: 0, o: 0, via: 0, l: 1, w: 0.4 }, A10on = () => giro === A10, marcia90 = () => (mezzo === 'zanzara' ? 45 : 90) / 3.6; let punta = 0;
function doveA() { const q = dove(GI.i, io.x, io.z), a = punto(q.v, q.s)[3]; IOA.via = q.v; IOA.s = q.s; IOA.o = q.o; IOA.v = io.vx * Math.sin(a) + io.vz * Math.cos(a); IOA.l = (io.D.muso + io.D.coda) / 2; IOA.w = io.D.W / 2; }
// si parte già in marcia, a 90 all'ora nella corsia di destra, con il pilota automatico finché non si tocca un comando
function lancia(via, s, v = marcia90(), auto = true) { const p = punto(via, s, DESTRA); GI.i = (via ? META : 0) + Math.round(s / 2); posaIn(p[0], p[1], p[3], p[2] + 1, v); GI.i = GI.iP = GI.s.i = (via ? META : 0) + Math.round(s / 2); GI.auto = auto; $('#pilota').setAttribute('aria-pressed', auto); doveA(); }
// in fondo al tratto si passa sull'altra carreggiata, con la stessa velocità
function altraCarreggiata() { const v = 1 - IOA.via; lancia(v, 40, io.vel, GI.auto); TRA.accendi(v, 40); frase('Fine del tratto: ora torni indietro'); }
function autostrada(dt) {
  doveA(); if (TRA.v !== IOA.via || !TRA.on) TRA.accendi(IOA.via, IOA.s); punta = Math.max(punta, io.vel * 3.6); const giu = []; if (caduta && caduta.r) { const q = dove(GI.i, omino.x, omino.z); giu.push({ s: q.s, o: q.o, v: 0 }); } TRA.passo(dt, IOA, giu); if (!caduta && IOA.s > VIE[IOA.via].L - 60 && IOA.v > 0) altraCarreggiata();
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
// chi sta in sella (nessuno in auto)
function inSella() {
  CHI.group.visible = io.due; if (io.due) PIL_.sali(io.M); else if (PIL_.su) PIL_.scendi();
}
function cade(m, perche) {
  if (caduta) return; const B = CHI.body(), g = m.M.group, G = CHI.group; g.updateMatrixWorld(true); const V = (perche === 'urto' || perche === 'sbalzato' ? m.va : m.v1 || m.v0).slice(), dv = [m.vx - V[0], 0, m.vz - V[2]], su = perche === 'impennata' || perche === 'stoppie', om = -(m.T.om[0] * Math.cos(m.yaw) - m.T.om[2] * Math.sin(m.yaw));
  PIL_.dentro = false; PIL_.casco.visible = true; const q = G.quaternion.toArray();
  m.T.guida.caduto = m.T.guida.caduto || perche; Object.assign(omino, { x: G.position.x, y: G.position.y, z: G.position.z, a: m.yaw, ride: null, clip: null, speed: 0 });
  audio.thud(3); FI.svuota(); const r = B && PERSONA.D && B.WQ ? disarciona(FI, PERSONA.D, B, omino, V, dv, { q, ...(su ? { su: 0.2, giro: -om } : {}) }) : null; const l = hyp(V[0], V[2]); caduta = { r, t: 0, fermo: 0, va: l > 3 ? [V[0] / l, V[2] / l] : null }; frase({ impennata: 'Ti sei ribaltato all’indietro', stoppie: 'Ti sei ribaltato in avanti', scivolata: 'Scivolata', sbalzato: 'Sbalzato di sella', urto: 'Sei caduto' }[perche] || 'Sei caduto');
}
// chi sbatte si ferma lì o va avanti, non torna indietro: la fisica dei corpi, quando tira fuori da un muro una gamba che ci è finita dentro, si porta dietro tutto il resto
function indietro(r, va) { for (const n in r.p) { const v = r.p[n].v, q = v[0] * va[0] + v[2] * va[1] + 1; if (q < 0) { v[0] -= q * va[0]; v[2] -= q * va[1]; } } }
// le auto che si muovono, per il corpo di chi è caduto: ci sbatte contro come contro quelle in sosta
const SAGOME = new WeakMap(), alto = (v) => (v.H > 2.3 && !v.two ? { L: v.L, W: v.W, m: v.m, P: { L: v.L, W: v.W / 2, y0: 0.45, hr: v.H, hh: v.H - 0.3, hb: v.H - 0.2, yD: v.H - 0.1, dA: 0.2, dB: 0.4, eC: 0.2, eD: 0.1, nose: 0.15 } } : forma(v));   // camion e autobus: cassoni dritti
function* inMoto() { for (const a of TRA.L) yield a; for (const [o, m] of SOSTE) if (!o.fermo) yield m; }
function mobili(x, z) { const O = []; for (const a of inMoto()) { const T = a.T, g = a.M.group.position; if (!a.v || a.due || hyp(T.p[0] - x, T.p[2] - z) > 14) continue; let o = SAGOME.get(a); if (!o) SAGOME.set(a, o = { ...veicolo(alto(a.v), { x: 0, z: 0 }), m: 0 }); o.x = g.x; o.z = g.z; o.y = T.p[1] - T.h; o.yaw = T.yaw; o.vx = T.v[0]; o.vz = T.v[2]; O.push(o); } return O; }
function passoCaduta(dt) {
  const k = caduta, r = k.r; k.t += dt; if (r) { if ((k.o = (k.o || 0) - dt) <= 0) { k.o = 0.15; k.fissi = sostegni(omino.x, omino.y, omino.z, dintorni(world, VEHICLES, [[omino.x, omino.y, omino.z, 9]])); } FI.ostacoli = k.fissi.concat(mobili(omino.x, omino.z)); FI.passo(dt); if (k.va) indietro(r, k.va); if (k.t > 0.2 && r.p.hips.v[1] < -0.8) r.suMax = Math.min(r.suMax, 0.8);   // quando ricade non rimbalza: una persona non è una palla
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
  if (A10on()) { FRE.visible = false; return; } const passa = GI.i < 6 && GI.iP > n - 30; if (passa) { const nome = STO() ? 'sterrato' : giro === LUNGO ? 'lungo' : 'corto', k = nome + '|' + mezzo + '|n'; if (GI.on && GI.tot >= n - 12) { GI.ult = GI.t; if (!GI.auto && (!GI.meglio[k] || GI.t < GI.meglio[k])) { GI.meglio[k] = +GI.t.toFixed(1); MEM.meglio = GI.meglio; salva(); frase('Giro migliore: ' + tempo(GI.t)); } else frase('Giro: ' + tempo(GI.t)); } GI.on = true; GI.t = 0; GI.tot = GI.i; } GI.iP = GI.i; if (!GI.on && io.vel > 0.8 && GI.tot > -50 && GI.i < 8) { GI.on = true; GI.t = 0; } if (GI.on) GI.t += dt;
  FRE.visible = GI.mostra && !GI.auto; if (!FRE.visible) return; const a0 = Math.ceil((GI.i + 3) / 5); for (let j = 0; j < 9; j++) { const i = ((a0 + j) * 5) % n, p = giro[i], q = giro[(i + 1) % n], y = world.surfaceAt(p[0], p[1], io.y + 1.5, 0.5), yq = world.surfaceAt(q[0], q[1], io.y + 1.5, 0.5); DF.position.set(p[0], y + 0.11, p[1]); DF.rotation.set(0, Math.atan2(q[0] - p[0], q[1] - p[1]), 0); DF.rotateX(-Math.atan2(clamp(yq - y, -0.5, 0.5), 2)); DF.scale.set(1.1, 1, 2.1); DF.updateMatrix(); FRE.setMatrixAt(j, DF.matrix); } FRE.instanceMatrix.needsUpdate = true;
}
const tempo = (t) => `${Math.floor(t / 60)}:${giusta(t % 60, 1).padStart(4, '0')}`;
let fraseT = 0; const frase = (t) => { $('#frase').textContent = t; $('#frase').classList.add('su'); fraseT = 2.4; };

// ---------------------------------------------------------------- comandi: tastiera, controller, tocco
const TASTI = ['A o ✕', 'B o ○', 'X o □', 'Y o △', 'LB o L1', 'RB o R1', 'LT o L2', 'RT o R2', 'Select', 'Start', 'levetta sinistra', 'levetta destra', 'su', 'giù', 'sinistra', 'destra'], TA = new Set(), DITO = { leva: null, gas: 0, freno: 0, mano: 0 }, PAD = { on: false, b: [] }; let analogico = false;
addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.code; if (/^(Arrow|Space)/.test(k)) e.preventDefault(); if (!e.repeat) { suona(); TA.add(k); if (e.ctrlKey || e.metaKey || e.altKey) return; if (k === 'KeyR') riprendi(); if (k === 'KeyC') cambiaVista(); if (k === 'KeyP') autopilota(!GI.auto); const c = /^(Digit|Numpad)[1-4]$/.test(k) && AIUTI[nome()][k.slice(-1) - 1]; if (c) scatta(c[0]); } });
addEventListener('keyup', (e) => TA.delete(e.code)); addEventListener('blur', () => TA.clear()); const giuT = (...k) => k.some((q) => TA.has(q));
// la levetta, uguale per il dito e per il controller: ferma finché il pollice trema attorno al centro, poi da zero a tutto senza gradini. La curva (piano al centro, decisa in fondo) la fa
// già chi guida nella fisica (dolce, subito): qui non si ripete
const leva = (v, z = TAR.com.zona) => { const a = Math.abs(v); return a <= z ? 0 : Math.sign(v) * Math.min(1, (a - z) / (1 - z)); };
// i tasti sono tutto o niente: la levetta ci arriva come la spingerebbe un pollice, parte e arriva morbida, e più si va forte più piano si muove. A lasciare torna più svelta
function tasti(dt, s) { const a = inp.sterzo, torna = !s || s * a < 0, vm = lerp(3.6, 2.4, sst(8, 35, io.vel)) * (torna ? 1.7 : 1), v = clamp((s - a) * 16, -vm, vm); io.tv += clamp(v - io.tv, -34 * dt, 34 * dt); const n = a + io.tv * dt; if ((s - a) * (s - n) <= 0) { io.tv = 0; return s; } return clamp(n, -1, 1); }
const suona = () => { if (!audio.ctx) { try { audio.start(); } catch { /* senza suono si guida lo stesso */ } } };
function comandi(dt) {
  const due = io.due, a = inp; let g = giuT('KeyW', 'ArrowUp') ? 1 : 0, f = giuT('KeyS', 'ArrowDown') ? 1 : 0, s = (giuT('KeyD', 'ArrowRight') ? 1 : 0) - (giuT('KeyA', 'ArrowLeft') ? 1 : 0), m = giuT('Space') ? 1 : 0, p = (giuT('KeyE') ? 1 : 0) - (giuT('KeyQ', 'ShiftLeft') ? 1 : 0), an = false;
  const P = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((q) => q && q.connected && q.buttons.length > 7); if (P) { const z = (v, k) => (Math.abs(v) < k ? 0 : (v - Math.sign(v) * k) / (1 - k)), x = leva(P.axes[0] || 0), y = z(P.axes[1] || 0, 0.4), b = (i) => P.buttons[i] && P.buttons[i].pressed, val = (i) => (P.buttons[i] ? P.buttons[i].value || (P.buttons[i].pressed ? 1 : 0) : 0), giu = (i) => { const q = b(i) && !PAD.b[i]; PAD.b[i] = b(i); return q; };
    if (Math.abs(x) > 0.01 || val(7) > 0.02 || val(6) > 0.02 || b(0) || b(2)) PAD.on = true; if (PAD.on) { if (Math.abs(x) > 0) { s = x; an = true; } else if (!s) an = true; g = Math.max(g, val(7)); f = Math.max(f, val(6)); if (y) p = -y; if (b(0) || b(2)) m = 1; } if (giu(3)) riprendi(); if (giu(4)) cambiaVista(); const rx = z(P.axes[2] || 0, 0.15), ry = z(P.axes[3] || 0, 0.15); if (rx || ry) { CAM.gx = -rx * 2.6; CAM.gy = ry * 0.5; CAM.gt = 0.1; } }
  if (P && (PAD.vT = (PAD.vT || 0) - dt) < 0 && !$('#s_comandi').hidden) { PAD.vT = 0.1; const g = P.buttons.map((q, i) => (q.pressed ? TASTI[i] || 'tasto ' + i : '')).filter(Boolean).join(', '); $('#pad').textContent = `Controller collegato. ${g ? 'Stai premendo: ' + g : 'Premi un tasto per vedere se lo sento.'}${P.mapping === 'standard' ? '' : ' Il browser non lo riconosce del tutto: i tasti possono essere spostati.'}`; }
  const L = DITO.leva; if (L) { s = leva(clamp(L.dx / 62, -1, 1)); an = true; const y = clamp(L.dy / 70, -1, 1); if (due && Math.abs(y) > 0.55) p = -Math.sign(y) * (Math.abs(y) - 0.55) / 0.45; } else if (DITO.gas || DITO.freno) an = true; g = Math.max(g, DITO.gas); f = Math.max(f, DITO.freno); m = Math.max(m, DITO.mano);
  analogico = an; a.tasti = !an; if (an) { a.sterzo = s; io.tv = 0; io.an = true; } else if (io.an && !s && a.sterzo) a.sterzo -= clamp(a.sterzo, -14 * dt, 14 * dt); else { io.an = false; a.sterzo = tasti(dt, s); }   // la levetta mollata torna a molla, più svelta dei tasti
  a.gas = g >= 1 && !an ? Math.min(1, a.gas + dt * 5) : g; a.freno = f >= 1 && !an ? Math.min(1, a.freno + dt * 6) : f; a.mano = due ? 0 : m; a.peso = due ? p : 0; a.dietro = due ? m : 0;   // lo stesso tasto: a mano in auto, dietro in moto
  if (self.FORZA) Object.assign(a, { gas: 0, freno: 0, sterzo: 0, mano: 0, peso: 0, dietro: 0, tasti: false }, self.FORZA);   // solo nelle prove automatiche
  if (GI.auto) { const z = A10on() ? 0.12 : 0.3; if (g > z || f > z || Math.abs(s) > z || m) autopilota(false); else Object.assign(a, (A10on() && (GI.s.max = TRA.passoDi(IOA, marcia90() + 3)), pilota(giro, io.T, GI.s, due ? 0.24 : 0.35)), { mano: 0, dietro: 0, tasti: false }); }
}
{ const L = $('#leva'), C = renderer.domElement; let vista = null; const fine = (e) => { if (DITO.leva && e.pointerId === DITO.leva.id) { DITO.leva = null; L.hidden = true; } if (vista && e.pointerId === vista.id) vista = null; };
  C.addEventListener('pointerdown', (e) => { suona(); if (document.activeElement) document.activeElement.blur(); if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.5 && !DITO.leva) { DITO.leva = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; L.hidden = false; L.style.left = e.clientX - 70 + 'px'; L.style.top = e.clientY - 70 + 'px'; L.firstElementChild.style.transform = ''; } else vista = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { C.setPointerCapture(e.pointerId); } catch { /* dito già alzato */ } });
  C.addEventListener('pointermove', (e) => { const l = DITO.leva; if (l && e.pointerId === l.id) { l.dx = e.clientX - l.x; l.dy = e.clientY - l.y; const k = Math.min(1, 62 / (hyp(l.dx, l.dy) || 1)); L.firstElementChild.style.transform = `translate(${l.dx * k}px,${l.dy * k}px)`; } else if (vista && e.pointerId === vista.id) { CAM.gx -= (e.clientX - vista.x) * 0.006; CAM.gy = clamp(CAM.gy + (e.clientY - vista.y) * 0.004, -0.25, 1); CAM.gt = 1.2; vista.x = e.clientX; vista.y = e.clientY; } });
  C.addEventListener('pointerup', fine); C.addEventListener('pointercancel', fine);
  // pedali: quanto in alto sta il dito è quanto si preme
  for (const k of ['gas', 'freno', 'mano']) { const b = $('#' + k); const q = (e) => { e.preventDefault(); suona(); const r = b.getBoundingClientRect(); DITO[k] = k === 'mano' ? 1 : clamp(0.25 + 1.05 * (1 - (e.clientY - r.top) / r.height), 0.2, 1); b.style.setProperty('--p', DITO[k]); }, via = () => { DITO[k] = 0; b.style.setProperty('--p', 0); }; b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); q(e); }); b.addEventListener('pointermove', (e) => { if (DITO[k]) q(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, via); }
}

// ---------------------------------------------------------------- la camera segue dove si va davvero, non dove punta il muso
const CAM = { m: MEM.vista | 0, y: 0, h: 0, gx: 0, gy: 0, gt: 0, d: 6, roll: 0, x: 0, yy: 0, z: 0 }, VISTE = ['Dietro', 'Vicina', 'Dal cofano']; const vistaDa = (i) => { CAM.m = i; MEM.vista = i; salva(); frase('Camera: ' + (i === 2 && io.due ? 'dal casco' : VISTE[i].toLowerCase())); pannello(); }, cambiaVista = () => vistaDa((CAM.m + 1) % 3);
const COL = []; function coperto(x, y, z) { for (const c of COL) { const r = c.r, s = c.seg; if (s && !r && !(c.w && c.w.dead)) { if (y > Math.max(c.ya ?? c.y, c.yb ?? c.y) + (c.h ?? (c.w && c.w.h) ?? 1)) continue; const ex = s[2] - s[0], ez = s[3] - s[1], t = clamp(((x - s[0]) * ex + (z - s[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (hyp(x - s[0] - ex * t, z - s[1] - ez * t) < 0.3) return true; continue; } if (!r || y > (c.y1 ?? 1e9) || y < (c.y0 ?? -1e9)) continue; let d = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const zi = r[i * 2 + 1], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (r[j * 2] - r[i * 2]) * (z - zi) / (zj - zi) + r[i * 2]) d = !d; } if (d) return true; } return false; }
// quanto spazio c'è dietro prima di un muro: la camera si avvicina di colpo e si riallontana piano
// la camera non entra nelle auto in marcia: avvicinandosi a una ci passa sopra
function sopra(x, y, z) { let u = y; for (const { T, D, v } of TRA.L) { const dx = x - T.p[0], dz = z - T.p[2]; if (Math.abs(dx) + Math.abs(dz) > 20) continue; const s = Math.sin(T.yaw), c = Math.cos(T.yaw), a = Math.abs(dx * c - dz * s) - D.W / 2, l = dx * s + dz * c, b = Math.max(l - D.muso, -l - D.coda), k = 1 - sst(0.3, 1.5, Math.max(a, b)), h = T.p[1] - T.h + v.H + 0.6; if (k > 0 && h > u) u = lerp(u, h, k); } return u; }
function libera(px, ty, pz, bx, bz, d0, ay, minimo = 0.9) { COL.length = 0; world.nearColliders(px + bx * d0 / 2, pz + bz * d0 / 2, d0 / 2 + 1, COL); let d = d0; for (let q = 0.5; q <= d0; q += 0.35) if (coperto(px + bx * (q + 0.3), lerp(ty, ay, q / d0), pz + bz * (q + 0.3))) { d = Math.max(minimo, q - 0.2); break; } return CAM.d = CAM.subito || d < CAM.d ? d : CAM.d + (d - CAM.d) * Math.min(1, CAM.dt * 3); }
const LIS = { va: false, y: 0, v: 0, q: 0, a: 0, b: 0 }, CFG = { ...CAMERA, libera, giuCasco: 0.36, indietro: 0.14 }; function inquadraDue(dt) {   // le moto snodate hanno la loro (js/due_camera.js): cede di lato, si inclina in ritardo, guarda dentro la curva
  const Q = TAR.com, casco = CAM.m === 2, c = CFG; Object.assign(c, { vista: casco ? 'casco' : 'dietro', sterzo: inp.sterzo, gx: CAM.gx, gy: CAM.gy, casco: casco ? PIL_.occhi() : null, rollio: Q.rollio, rollioCasco: Math.min(1, Q.rollio * 1.43), cede: Q.cede, resta: Q.resta, trema: Q.trema, liscio: MEM.ferma ? 1 : Math.min(1, io.T.guida.reg.assorbe * 1.6), ferma: !!MEM.ferma, stretta: Q.dist * (CAM.m === 1 ? 0.8 : 1) }); if (CAM.subito) CAD.nuova = true;
  segueDue(CAD, io.T, dt, c); const p = CAD.pos; if (!casco) { p[1] = sopra(p[0], Math.max(p[1], world.surfaceAt(p[0], p[2], p[1] + 1, 0.5) + 0.45), p[2]); CAM.y = CAD.y; CAM.h = CAD.h; } CAD.applica(camera); if (scossa > 0.005) { const k = MEM.ferma ? 0 : casco ? 0.12 : 0.35; camera.position.x += (Math.random() - 0.5) * scossa * k; camera.position.y += (Math.random() - 0.5) * scossa * k; scossa *= Math.exp(-dt * 7); }
}
function inquadra(dt, subito) {
  CAM.subito = subito; CAM.dt = dt; if ((CAM.gt -= dt) < 0) { CAM.gx *= Math.exp(-dt * 5); CAM.gy *= Math.exp(-dt * 5); } const vicino = CAM.m === 2 && !caduta ? 0.12 : 0.3; if (camera.near !== vicino) { camera.near = vicino; camera.updateProjectionMatrix(); } if (io.due && !caduta) return inquadraDue(dt);
  const m = io, v = m.vel, giu = caduta && caduta.r, dove = v > 2 && m.u > 0 ? Math.atan2(m.vx, m.vz) : m.yaw; let w = m.yaw + clamp(Math.atan2(Math.sin(dove - m.yaw), Math.cos(dove - m.yaw)), -0.8, 0.8) * sst(2, 8, v) * 0.75; if (giu) w = CAM.y; else w += clamp(m.r, -1.5, 1.5) * 0.12;
  const k = subito ? 1 : 1 - Math.exp(-dt * (m.due ? 5.5 : 4.5)); CAM.y += Math.atan2(Math.sin(w - CAM.y), Math.cos(w - CAM.y)) * k; const px = giu ? omino.x : m.x, pz = giu ? omino.z : m.z, py = giu ? omino.y - 0.1 : m.y; CAM.h = subito || Math.abs(py - CAM.h) > 4 ? py : CAM.h + (py - CAM.h) * Math.min(1, dt * 9);
  if (CAM.m === 2 && !giu) { const g = m.M.group; g.updateMatrix(); if (m.due) { V1.set(0, m.sel.seat + 0.72, m.zs + 0.28).applyMatrix4(g.matrix); } else V1.set(0, m.v.H * (m.v.H > 2 ? 0.7 : 0.78), lerp(m.D.tetto[0], m.D.muso, m.v.H > 2 ? 0.86 : 0.62) + m.oz).applyMatrix4(g.matrix); if (subito) LIS.va = false; const li = m.T ? liscia(LIS, V1.y, m.T.becco, dt, MEM.ferma ? 1 : Math.min(1, (m.T.assorbe || 0) * 1.6)) : null; if (li) V1.y = li.a; camera.position.copy(V1); const a = m.yaw + CAM.gx + clamp(m.r, -1, 1) * 0.18, pitch = li ? li.b * 0.6 : 0; camera.rotation.set(0, 0, 0); camera.rotation.order = 'YXZ'; camera.rotation.y = a + PI; camera.rotation.x = -0.06 - CAM.gy * 0.5 + pitch; camera.rotation.z = MEM.ferma ? 0 : m.due ? m.lean * 0.55 : m.lean * 0.5; camera.fov = lerp(66, 76, sst(10, 50, v)); camera.updateProjectionMatrix(); return; }
  const L = m.v.L, D0 = (m.due ? 4.1 : 1.5 + L * 0.98) * (CAM.m === 1 ? 0.78 : 1) * TAR.com.dist + (giu ? 1.2 : 0), d0 = D0 * (1 + 0.1 * sst(8, 40, v)), h = (m.due ? 1.55 : 0.6 + m.v.H * 0.82) * (CAM.m === 1 ? 0.86 : 1) + CAM.gy * 4, a = CAM.y + CAM.gx, bx = -Math.sin(a), bz = -Math.cos(a), ty = CAM.h + (m.due ? 1.05 : m.v.H * 0.72), cy0 = CAM.h + h + 0.45; libera(px, ty, pz, bx, bz, d0, cy0, giu ? 2.4 : 0.9);
  const x = px + bx * CAM.d, z = pz + bz * CAM.d; let y = lerp(ty, cy0, CAM.d / d0) + 0.15; y = sopra(x, Math.max(y, world.surfaceAt(x, z, y + 1, 0.5) + 0.45), z); camera.position.set(x, y, z); if (scossa > 0.005) { const k = MEM.ferma ? 0 : 0.35; camera.position.x += (Math.random() - 0.5) * scossa * k; camera.position.y += (Math.random() - 0.5) * scossa * k; scossa *= Math.exp(-dt * 7); }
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
  if (!io.due) { const g = io.T.guida.volante || 0; if (Math.abs(g - volante) > 0.5) { volante = g; VOL.style.transform = `rotate(${(-g).toFixed(0)}deg)`; } }   // il volante gira quanto quello vero
  if ((hT -= dt) > 0) return; hT = 0.05; const k = Math.round(io.vel * 3.6), q = io.att || {}; $('#vel').textContent = k; $('#marcia').textContent = io.marcia === -1 || io.T.guida.retroM ? 'R' : io.D.cvt || io.S.ev ? 'D' : io.marcia || 'N'; $('#giri i').style.width = clamp(io.rpm / ((io.D.mot && io.D.mot.max) || io.S.redline || 6500), 0, 1) * 100 + '%';
  const R = 27; gx.setAttribute('cx', 36 - clamp(-io.ay, -1.3, 1.3) / 1.3 * -R); gx.setAttribute('cy', 36 + clamp(io.ax, -1.3, 1.3) / 1.3 * R); void ga; $('#glat').textContent = caduta ? '' : giusta(MIS.g, 2) + ' g'; for (let i = 0; i < 3; i++) { const k = SPIE[i].dataset.k; SPIA[i] = (q[k] && (k !== 'abs' || io.T.inp && io.T.inp.freno > 0.05) || k === 'esp' && q.rib) && TAR[nome()][k] ? 0.25 : SPIA[i] - 0.05; SPIE[i].classList.toggle('su', SPIA[i] > 0); } $('#piega').hidden = !io.due; $('#volC').hidden = io.due; if (io.due) $('#piega').textContent = caduta ? '' : Math.round(Math.abs(io.lean) * 57.3) + '°';
  if (A10on()) { $('#giroT').textContent = TRA.sor + (TRA.sor === 1 ? ' sorpasso' : ' sorpassi'); $('#giroB').textContent = punta > 1 ? `punta ${Math.round(punta)} km/h` : ''; return; }
  $('#giroT').textContent = GI.on ? tempo(GI.t) : '–:––'; const b = GI.meglio[(STO() ? 'sterrato' : giro === LUNGO ? 'lungo' : 'corto') + '|' + mezzo + '|n']; $('#giroB').textContent = b ? 'migliore ' + tempo(b) : '';
}

// ---------------------------------------------------------------- scelte
function scegli(k) { const p = io && { x: io.x, z: io.z, yaw: io.yaw, y: io.y }; alzato(); if (io) io.via(); mezzo = MEM.mezzo = k; salva(); io = new Mezzo(k, MEZZI[k][1]); inSella(); if (p && A10on()) { const { via, s } = IOA; lancia(via, s); TRA.sgombra(s); } else if (p && STO()) rimonta(doveSono(p.x, p.z)[0]); else if (p) posaIn(...inStrada(p.x, p.z, p.yaw), p.y + 0.5); pannello(); }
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
function posaIn(x, z, yaw, y, v = 0) { riparcheggia((o) => hyp(o.p[0] - x, o.p[2] - z) < 9); const g = world.surfaceAt(x, z, y ?? 60, 0.5); io.metti(x, z, yaw, g, v); io.giu = null; inp.sterzo = 0; io.tv = 0; if (io.due) { PIL_.azzera(); PIL_.giu = v > 3 ? 0 : 1; figura(0.001); } if (!A10on()) GI.i = doveSono(x, z)[0]; GI.iP = GI.i; GI.tot = 0; GI.on = false; GI.s = { i: GI.i, tot: 0, max: io.due ? 12 : 14, lungo: A10on() ? 44 : 0 }; CAM.y = yaw; MIS.g = 0; MIS.pa = MIS.pf = null; inquadra(0.016, true); }
function riprendi() { const p = caduta && caduta.r ? { x: omino.x, z: omino.z } : io, y = io.y; alzato(); if (io.dmg) { io.via(); io = new Mezzo(mezzo, MEZZI[mezzo][1]); } inSella(); if (A10on()) { const { via, s } = IOA; lancia(via, Math.max(20, s)); TRA.sgombra(s); frase('Tocca un comando e guidi tu'); return; } if (STO()) { const i = doveSono(p.x, p.z)[0]; rimonta(i - 3); return; } posaIn(...inStrada(p.x, p.z, io.yaw || CAM.y), y + 1); }
// sullo sterrato si riparte sulla pista, poco prima di dove si era
function rimonta(i) { const n = giro.length, p = giro[(i + n) % n], q = giro[(i + 1 + n) % n]; posaIn(p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])); }
function daCapo() { riparcheggia(() => true); if (caduta) { alzato(); inSella(); } if (A10on()) { punta = 0; TRA.sor = 0; lancia(0, 30); TRA.accendi(0, 30); return; } TRA.spegni(); const p = giro[0], q = giro[2]; posaIn(p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])); }
// cambiare posto: se è lontano si aspetta che le vie nuove siano pronte
let attesa = false; async function vai(k) {
  if (attesa) return; const era = giro, da = dove_(); giro = GIRI[k]; MEM.giro = k; salva(); pannello(); if (da !== dove_()) { attesa = true; TRA.spegni(); $('#carica h1').textContent = A10on() ? 'In autostrada' : STO() ? 'Sterrato' : 'Giro di piazza dei Mille'; $('#carica').hidden = false; dico('Carico la strada…', 0.1); await new Promise((r) => setTimeout(r, 60)); try { await prepara(); } finally { attesa = false; $('#carica').hidden = true; } }
  if (!A10on() && era === A10) { GI.auto = false; $('#pilota').setAttribute('aria-pressed', false); }
  daCapo(); for (let n = 0; n < 200 && world.arrivi.length; n++) world.arriva(5e6); pannello(); frase(A10on() ? 'Tocca un comando e guidi tu' : 'Segui le frecce blu');
}
function autopilota(on) { if (A10on()) { GI.auto = on; GI.s = { i: GI.i, tot: 0, max: 20, lungo: 44 }; $('#pilota').setAttribute('aria-pressed', on); frase(on ? 'Guida da solo: tocca un comando per riprendere' : 'Guidi tu'); return; } GI.auto = on; GI.s = { i: doveSono(io.x, io.z)[0], tot: 0, max: io.due ? 12 : 14 }; if (on && doveSono(io.x, io.z)[1] > 8) daCapo(); GI.auto = on; if (!on) GI.on = false; $('#pilota').setAttribute('aria-pressed', on); frase(on ? 'Guida da solo: tocca un comando per riprendere' : 'Guidi tu'); }
const nome = () => (io.due ? 'moto' : 'auto'), TUTTI = { auto: 'Valgono per tutte le auto.', moto: 'Valgono per tutte le moto e gli scooter.' };
function valori() { for (const n of ['auto', 'moto']) MEM[n] = { tipo: SCELTO[n], val: soli(mossi(n), TAR[n]) }; const n = nome(); MEM.spenti = { ...MEM.spenti, [n]: spenti(n) }; MEM.com = Object.fromEntries(CUR_C.filter((k) => TAR.com[k] !== COM0[k]).map((k) => [k, TAR.com[k]])); salva(); applica(); tipi(); }
// il gas mollato in piega (RILASCIO in js/telaio_due_guida.js): «Nuovo» o «Come prima» del 2-1-2027. Sta per conto suo, come i controlli elettronici: vale con qualunque carattere
function molla_(v) { MEM.molla = v; salva(); pannello(); frase(v ? 'Gas mollato in piega: come prima' : 'Gas mollato in piega: nuovo'); }
function applica() { const T = TAR[nome()], C = TAR.com; if ('rilascio' in T) T.rilascio = MEM.molla ? 0 : 1; REG_URTI.raddrizza = T.raddrizza; REG_URTI.inciampo = T.inciampo; REG_URTI.peso = C.urtate; REG_URTI.gomme = Math.max(1, T.presa || 1); if (io.T) for (const k in io.T.guida.reg) if (k in T) io.T.guida.reg[k] = T[k]; Object.assign(PIL, { testa: C.testa, sguardo: C.sguardo, sobbalzi: C.sobbalzi, chino: C.chino }); }
const premi = (b, on) => b.setAttribute('aria-pressed', on);
function usa(t) { const n = nome(); SCELTO[n] = t; Object.assign(TAR[n], soli(Object.keys(TAR[n]).filter((k) => !CHI_A[n].includes(k)), tipoDi(n, t))); if (t.startsWith('Personale')) { Object.assign(TAR.com, soli(CUR_C, COM0)); for (const k of CHI_A[n]) TAR[n][k] = 1; } valori(); pannello(); frase(t); }   // i controlli elettronici restano come sono; con «Personale» tornano accesi, e tornano anche la camera e la levetta, che erano così quando l'utente ha mandato i suoi valori
// un controllo solo, acceso o spento al volo: dalla spia, dal pannello o dalla tastiera
const concorda = (v, k) => v + (k === 'imp' ? 'a' : 'o');
function scatta(k) { const n = nome(), T = TAR[n], [, s, t, , dice] = AIUTI[n].find((q) => q[0] === k); T[k] = T[k] ? 0 : 1; valori(); frase(`${s && k !== 'imp' ? s : t} ${T[k] ? concorda('acces', k) : `${concorda('spent', k)}: ${dice(io.D, T)}`}`); }
function controlli() {   // le spie e gli interruttori del pannello, com'è adesso
  const n = nome(), T = TAR[n], L = AIUTI[n], C = $('#contr'); if (C.dataset.n !== n) { C.dataset.n = n; C.replaceChildren(...L.map(([k, s, t]) => { const r = document.createElement('div'), a = document.createElement('div'), b = document.createElement('button'), p = document.createElement('small'), h = document.createElement('b'); h.textContent = s && s !== t ? `${t} (${s})` : t; h.id = 'c_' + k; a.append(h, p); b.setAttribute('aria-labelledby', h.id); b.onclick = () => { scatta(k); b.blur(); suona(); }; r.append(a, b); return r; })); }
  L.forEach(([k, s, t, f], i) => { const r = C.children[i], b = r.lastChild; r.querySelector('small').textContent = f(io.D); b.textContent = T[k] ? 'Acceso' : 'Spento'; premi(b, !!T[k]); if (i < 3) { const q = SPIE[i]; q.dataset.k = k; q.firstChild.textContent = s; premi(q, !!T[k]); q.setAttribute('aria-label', t); q.title = T[k] ? t + ': tocca per spegnere' : `${k === 'imp' ? t : s} ${concorda('spent', k)}: tocca per riaccendere`; } });
}
let fattoPer = '', segnaG = () => {}, segnaC = () => {}, segnaL = () => {}; const daCom = { leggi: (k) => TAR.com[k], scrivi: (k, v) => { TAR.com[k] = v; }, dopo: () => { valori(); segnaC(); segnaL(); }, partenza: (k) => COM0[k] };
function pannello() {
  for (const b of document.querySelectorAll('#mezziA button,#mezziD button')) premi(b, b.dataset.k === mezzo); premi($('#gC'), giro === CORTO); premi($('#gL'), giro === LUNGO); premi($('#gA'), A10on()); premi($('#gS'), STO()); $('#soloSte').hidden = !STO(); $('#soloA10').hidden = !A10on(); $('#soloVie').hidden = A10on() || STO(); $('#frecce').hidden = A10on(); for (const b of $('#quante').children) premi(b, QUANTE[b.textContent] === TRA.quante); premi($('#frecce'), GI.mostra); premi($('#ferma'), !!MEM.ferma); [...$('#viste').children].forEach((b, i) => { premi(b, CAM.m === i); if (i === 2) b.textContent = io.due ? 'Dal casco' : 'Dal cofano'; }); $('#mano').textContent = io.due ? 'Dietro' : 'A mano';
  $('#soloMolla').hidden = !io.due; premi($('#mollaN'), !MEM.molla); premi($('#mollaP'), !!MEM.molla); $('#mollaT').textContent = MEM.molla ? 'Com’era: la moto frena da sola e si rialza di colpo.' : 'La moto rallenta piano e si rialza in un movimento solo.';
  const n = nome(); if (fattoPer !== n) { fattoPer = n; const c = (k) => k === 'urtate'; $('#perChi').textContent = TUTTI[n]; segnaG = barre($('#barre'), VOCI[n], n, { leggi: (k) => (c(k) ? TAR.com : TAR[n])[k], scrivi: (k, v) => { (c(k) ? TAR.com : TAR[n])[k] = v; }, dopo: valori, partenza: (k) => (c(k) ? COM0 : tipoDi(n, SCELTO[n]))[k] }); segnaC = barre($('#barreC'), n === 'moto' ? COM_M : COM_A, 'com', daCom); } applica(); tipi(); if (io.T) { hT = 0; strumenti(0); }
}
function tipi() {   // il carattere da cui si parte, e quanti cursori si sono mossi
  const n = nome(), L = TIPI[n], D = $('#tipi'), m = mossi(n).length; if (D.dataset.n !== n) { D.dataset.n = n; D.replaceChildren(...L.map(([t]) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { usa(t); b.blur(); }; return b; })); } [...D.children].forEach((b, i) => premi(b, L[i][0] === SCELTO[n])); segnaG(); controlli();
  $('#tipoN').textContent = L.find((q) => q[0] === SCELTO[n])[2]; $('#rimetti').disabled = !m; $('#rimetti').textContent = m ? `Rimetti ${m === 1 ? 'il cursore mosso' : `i ${m} cursori mossi`}` : 'Nessun cursore mosso';
}
const scheda = (k) => { for (const b of $('#schede').children) { const on = b.dataset.s === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#s_' + b.dataset.s).hidden = !on; } $('#pannello').scrollTop = 0; MEM.scheda = k; salva(); }; for (const b of $('#schede').children) b.onclick = () => scheda(b.dataset.s); $('#schede').onkeydown = (e) => { const L = [...$('#schede').children], i = L.indexOf(document.activeElement), d = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0; if (i < 0 || !d) return; e.stopPropagation(); const b = L[(i + d + L.length) % L.length]; scheda(b.dataset.s); b.focus(); }; scheda(['mezzo', 'guida', 'camera', 'comandi'].includes(MEM.scheda) ? MEM.scheda : 'guida');
segnaL = barre($('#barreL'), COM_L, 'lev', daCom); ['Dietro', 'Vicina', 'Dal casco'].forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => vistaDa(i); $('#viste').append(b); });
for (const k in MEZZI) { const b = document.createElement('button'); b.textContent = MEZZI[k][0]; b.dataset.k = k; b.onclick = () => scegli(k); $(VEHICLES[VEH[k]].two ? '#mezziD' : '#mezziA').append(b); }
$('#mollaN').onclick = () => molla_(0); $('#mollaP').onclick = () => molla_(1); $('#rimetti').onclick = () => { usa(SCELTO[nome()]); frase('Valori di partenza'); }; $('#ferma').onclick = () => { MEM.ferma = !MEM.ferma; salva(); pannello(); }; $('#gC').onclick = () => vai('corto'); $('#gL').onclick = () => vai('lungo'); $('#gA').onclick = () => vai('a10'); $('#gS').onclick = () => vai('sterrato'); for (const k in QUANTE) { const b = document.createElement('button'); b.textContent = k; b.onclick = () => { MEM.traffico = k; salva(); TRA.quante = QUANTE[k]; if (A10on()) TRA.accendi(IOA.via, IOA.s); pannello(); }; $('#quante').append(b); } $('#frecce').onclick = () => { GI.mostra = MEM.mostra = !GI.mostra; salva(); pannello(); }; $('#pilota').onclick = () => autopilota(!GI.auto); $('#capo').onclick = daCapo; $('#rip').onclick = riprendi; $('#rip2').onclick = riprendi; $('#vista').onclick = cambiaVista;
// le spie si toccano mentre l'altro dito tiene gas o levetta: il clic del secondo dito il telefono non lo manda, quindi col dito vale quando lo si alza
for (const b of SPIE) { let t = -9999; b.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') return; const r = b.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { t = performance.now(); suona(); scatta(b.dataset.k); } }); b.onclick = () => { if (performance.now() - t > 700) scatta(b.dataset.k); }; }
$('#copia').onclick = async () => { const n = nome(), L = spenti(n), t = `Valori ${n} (${MEZZI[mezzo][0]}, da ${SCELTO[n]}): ` + [...voci(VOCI[n]).map(([k, , , , , , d]) => `${k} ${(k === 'urtate' ? TAR.com : TAR[n])[k].toFixed(d)}`), ...voci(n === 'moto' ? COM_M : COM_A).map(([k, , , , , , d]) => `camera ${k} ${TAR.com[k].toFixed(d)}`), `zona morta ${TAR.com.zona.toFixed(2)}`, `spenti: ${L.join(' ') || 'nessuno'}`, ...(n === 'moto' ? [`gas mollato in piega: ${MEM.molla ? 'come prima' : 'nuovo'}`] : [])].join(', '); try { await navigator.clipboard.writeText(t); $('#nota').textContent = 'Copiati: incollali in chat.'; } catch { $('#nota').textContent = t; } };
const apri = (on) => { $('#pannello').classList.toggle('chiuso', !on); $('#apri').textContent = on ? 'Chiudi' : 'Regola'; $('#apri').blur(); $('#apri').setAttribute('aria-expanded', on); document.body.classList.toggle('aperto', on); centra(); }; $('#apri').onclick = () => apri($('#pannello').classList.contains('chiuso')); apri(innerWidth > 1000 && !tocco);
for (const b of document.querySelectorAll('button')) b.addEventListener('click', () => { b.blur(); suona(); });

// le gomme bloccate delle auto urtate: stridono, fumano e lasciano il segno. Senza, sembrano pattinare leggere. I segni li fa quella che striscia più vicino
const SGS = new Sgommate(scene, world, FX3, tocco, null), SV = { S: null, drive: { nuova: true }, u: 0, v: 0, r: 0, x: 0, y: 0, z: 0, yaw: 0, skF: 0, skR: 0, air: false, bo: 0, chi: null }; function* altre() { yield* SOSTE; for (const a of TRA.L) if (a.urtata) yield [a.T, a]; }   // tutte quelle che possono muoversi per una botta
function striscianti(dt) {
  let B = null, b = 0, n = 0; for (const [o, m] of altre()) { if (o.fermo || m.due || o.vel < 0.8) continue; let q = 0; for (const r of o.ruote) if (!r.aria && r.ro > 1.2) q += 0.25; const k = q * sst(0.8, 5, o.vel) / (1 + hyp(o.p[0] - camera.position.x, o.p[2] - camera.position.z) / 14); if (k > b) { b = k; B = m; n = o.vel; } }
  if (B !== SV.chi) { SV.chi = B; for (const A of SGS.F) A.on = false; } if (!B) { SV.skF = SV.skR = 0; if (SV.S) SGS.update(dt, SV, B, false); return; }
  const t = B.T, s = Math.sin(t.yaw), c = Math.cos(t.yaw), k = (i) => clamp((Math.max(t.ruote[i].ro, t.ruote[i + 1].ro) - 1.2) / 1.2, 0, 1) * clamp(n / 3, 0, 1); Object.assign(SV, { S: B.D, x: t.p[0] + s * B.oz, y: t.p[1] - t.h, z: t.p[2] + c * B.oz, yaw: t.yaw, u: t.u, v: t.vl, r: t.om[1], skF: k(0), skR: k(2), air: t.R[4] < 0.6 }); SGS.update(dt, SV, B.M.wheels, true); SU.wheelSpin = Math.max(SU.wheelSpin, Math.min(0.7, b * 1.6));
}
// ---------------------------------------------------------------- un fotogramma
const SU = { S: null, drive: { nuova: true }, rpm: 0, speed: 0, u: 0, v: 0, r: 0, x: 0, y: 0, z: 0, yaw: 0, gear: 1, boost: 0, slipR: 0, slipF: 0, wheelSpin: 0, ws: 0, hand: 0, bo: 0, skF: 0, skR: 0, air: false, nosF: 0, reg: 0, throttle: 0, pitch: 0, roll: 0, rib: null, lean: 0, dem: 0, peso: 0, wh: 0, stp: 0, kb: 0, lastAx: 0 }, OC = { car: SU, veh: 0, via: false, yaw: 0, neon: 0, left: [], traffic: [], cam: null, giu: 0 };
function riassunto() {   // quello che suoni, segni di gomme, ombra e chi guida vogliono sapere del mezzo
  const m = io, t = m.T, s = SU; Object.assign(s, { S: m.S, rpm: m.rpm, speed: m.vel, u: m.u, v: m.vl, r: m.r, x: m.x, y: m.y, z: m.z, yaw: m.yaw, gear: m.marcia, air: m.aria, hand: inp.mano || (m.due && t.ruote[1].k < -0.5 ? 1 : 0), lean: m.lean, dem: inp.sterzo, peso: inp.peso, kb: inp.freno, lastAx: m.ax * 9.81 });
  const f = (a) => t.ruote.filter((w) => w.ant === a).reduce((q, w) => Math.max(q, w.aria ? 0 : w.ro), 0), sc = sst(4, 9, m.vel), F = f(true), R = f(false), G = m.due ? F : Math.max(F > 1.25 ? F : 0, t.guida.limite || 0);   // davanti fischiano poco prima del limite, e avvisano; dietro quando la coda scappa
    s.slipF = G > 0.9 ? 0.09 + (G - 0.9) * (G > 1.1 ? 0.3 : 0.2) * sc : 0; s.slipR = R > 0.92 ? 0.09 + (R - 0.92) * 0.3 * sc : 0; s.skF = clamp((F - 1.25) / 1.6, 0, 1); s.skR = clamp((R - 1.25) / 1.6, 0, 1); s.wheelSpin = t.traente.some((w) => w.kap > 0.5) ? 0.6 : 0; s.ws = s.wheelSpin * 6; const b = t.becco; s.wh = m.due && t.ruote[0].aria && b > 0.02 ? b : 0; s.stp = m.due && t.ruote[1].aria && b < -0.02 ? -b : 0; s.pitch = m.due ? 0 : t.becco; s.roll = 0;
}
// quel che si vede della moto snodata e di chi la guida, in quest'ordine: telaio, pezzi, corpo
function figura(dt) { const t = io.T, M = io.M; M.pone(t); M.aggiorna(t); const g = M.group.position; SU.x = g.x; SU.z = g.z; if (!io.aria || caduta) SU.y = world.surfaceAt(g.x, g.z, io.y + 0.8, 0.5);   // ombra e segni stanno sotto le gomme, non sotto il baricentro, che in piega va di lato
  if (caduta) return; PIL_.dentro = CAM.m === 2; PIL_.aggiorna(dt, t, inp); omino.x = CHI.group.position.x; omino.y = CHI.group.position.y; omino.z = CHI.group.position.z; omino.a = io.yaw; }
let ms = 0, lento = 0, nF = 0, pulT = 1; function passo(dt) {
  comandi(dt); const t0 = performance.now(); if (caduta && caduta.r) passoCaduta(dt); else if (caduta) { caduta.t += dt; if (caduta.t > 2.5) riprendi(); } if (A10on()) autostrada(dt); if (STO() && !caduta && !dentro(io.x, io.z)) rimonta(GI.i); io.passo(dt, caduta ? null : inp); const t = io.T;
  MO.sosta((i) => datiDi(VEHICLES[i], specOf(i)), (o, c) => { const i = c._v, M = modello(i, c[3]), v = VEHICLES[i], f = M.wheels.filter((w) => w.front), z = f.reduce((s, w) => s + w.steer.position.z, 0) / (f.length || 1); scene.add(M.group); SOSTE.set(o, { posto0: c, M, T: o, D: o.D, v, due: !!v.two, oz: o.D.wb * (1 - o.D.davanti) - z, giuA: 0, giuD: 0, giuS: 0, giuX: 0, vel: 0, dmg: null, danni() { return this.dmg || (this.dmg = new Dmg(this.M)); } }); });
  ms += (performance.now() - t0 - ms) * 0.05; if ((pulT -= dt) < 0) { pulT = 1; camera.getWorldDirection(V2); riparcheggia((o) => { const x = o.p[0] - camera.position.x, z = o.p[2] - camera.position.z, d = hyp(x, z); return o.fermo && d > 80 && (d > 150 || x * V2.x + z * V2.z < 0.4 * d); }); }   // quelle lasciate lontano, quando nessuno le guarda, tornano a posto: non si accumulano
  if (t) { for (const e of t.eventi) colpo(e); t.eventi.length = 0; if (t.guida.caduto && !caduta) cade(io, t.guida.caduto); } if (t) striscia(dt, io, true); for (const [o, m] of altre()) { if (o.fermo && !o.eventi.length) continue; Object.assign(m, { x: o.p[0], y: o.p[1] - o.h, z: o.p[2], yaw: o.yaw, vx: o.v[0], vz: o.v[2], vel: o.vel }); for (const e of o.eventi) colpo(e, m); o.eventi.length = 0; if (o.toc[0]) ammacca(m); striscia(dt, m, false); } if (t) ammacca(io); raschia(dt); if (!io.due && Math.abs(io.lean) > 1.1 && io.vel < 0.5) { if ((io.capo = (io.capo || 0) + dt) > 1 && io.capo - dt <= 1) frase('Ribaltato: tocca Rimetti in strada'); } else io.capo = 0; if (io.giu && !caduta) cade(io, io.giu); io.giu = null; passoUrti(4); rifinisci(); riassunto(); striscianti(dt);
  if (io.due) figura(dt); else disegna(io.T, io.M, io.oz); for (const [o, m] of SOSTE) if (!o.fermo || !m.posto) { disegna(o, m.M, m.oz); m.posto = o.fermo; } for (const a of TRA.L) { a.M.group.visible = a.T.p[1] > -400; disegna(a.T, a.M, a.oz); a.M.lamps(a.frena); } io.M.lamps((inp.freno > 0.05 || !!inp.mano || !!inp.dietro) && !(io.due && io.T.guida.retroM), io.marcia === -1 || !!io.T.guida.retroM);
  passoGiro(dt); misura(dt); strumenti(dt); audio.update(dt, SU, inp.gas, true); fondo(dt); SGO.update(dt, SU, io.M.wheels, !caduta); inquadra(dt); FX3.update(dt, camera);
}
let ieri = 0, tm = 0; function quadro(now) {
  requestAnimationFrame(quadro); const d = Math.min(0.05, Math.max(0.001, (now - ieri) / 1000)); ieri = now; if (document.hidden) return; if (attesa) return; if (!self.FERMO) passo(d); tm += d; mostra(); if (fraseT > 0 && (fraseT -= d) <= 0) $('#frase').classList.remove('su');
  if (!self.FERMO && nF++ > 120) { lento += ((d > 0.026 ? 1 : 0) - lento) * 0.02; if (lento > 0.55 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.85); renderer.setPixelRatio(dpr); lento = 0; nF = 0; } }   // se non ce la fa, meno punti: la guida resta fluida
}
function mostra() {
  const giu = caduta && caduta.r, x = giu ? omino.x : io.x, z = giu ? omino.z : io.z, sy = giu ? omino.y : io.y, l = A10on() ? Math.min(200, 4 * io.vel) : Math.min(80, 2 * io.vel); world.update(x + Math.sin(io.yaw) * l, z + Math.cos(io.yaw) * l, A10on() ? 4 : 3); world.fac.passo(camera.position.x, camera.position.y, camera.position.z); world.arriva(1.5e6); VETRI.update(NESSUNO, world, camera.position); sky.position.copy(camera.position); MARE.follow(camera.position); MARE.update(tm, camera.position);
  const h = hyp(SOLE.x, SOLE.z) || 1, q = 140 / sun.shadow.mapSize.x, ax = V1.set(SOLE.z / h, 0, -SOLE.x / h), ay = V2.crossVectors(SOLE, ax), a = x * ax.x + z * ax.z, b = x * ay.x + sy * ay.y + z * ay.z, da = Math.round(a / q) * q - a, db = Math.round(b / q) * q - b; sun.target.position.set(x, sy, z).addScaledVector(ax, da).addScaledVector(ay, db); sun.position.copy(sun.target.position).addScaledVector(SOLE, 200);
  OC.left.length = 0; for (const [o, m] of SOSTE) if (o.R[4] > 0.8 && m.posto !== undefined) OC.left.push(m); for (const a of TRA.L) if (Math.abs(a.s - IOA.s) < 120 && a.T.R[4] > 0.8) { const T = a.T, g = a.M.group.position; a.x = g.x; a.z = g.z; a.y = T.p[1] - T.h; a.yaw = T.yaw; OC.left.push(a); } OC.veh = io.i; OC.yaw = io.yaw; OC.cam = camera.position; OC.giu = caduta && io.due && Math.abs(io.lean) > 0.7 ? -1.4 * Math.sign(io.lean) : 0; OMB.update(OC); renderer.render(scene, camera);
}
{ const P = VEHICLES[VEH[mezzo]].P, t0 = performance.now(); if (!VEHICLES[VEH[mezzo]].two) { chiediGuidata(P); while (provvisorio(P) && performance.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 50)); } }
scegli(mezzo); daCapo(); for (let n = 0; n < 200 && world.arrivi.length; n++) world.arriva(5e6); mostra(); dico('', 1); $('#carica').hidden = true; frase(A10on() ? 'Tocca un comando e guidi tu' : tocco ? 'Leva a sinistra, pedali a destra' : 'W S A D o le frecce. Segui le frecce blu'); self.STRADA = { vai, async salta(via, s, v, auto) { attesa = true; try { await vie(punto(via, s), ''); } finally { attesa = false; } lancia(via, s, v, auto); TRA.accendi(via, s); }, TRA, IOA, lancia, get giro() { return giro; }, figura, get attesa() { return attesa; }, get io() { return io; }, usa, TIPI, SCELTO, scheda, vistaDa, REG_URTI, RAS, audio, PIL_, CHI, inp, CAM, GI, MO, world, scene, camera, renderer, passo, mostra, scegli, autopilota, daCapo, riprendi, TAR, valori, cade, get caduta() { return caduta; }, FI, FX3, get ms() { return ms; }, SOSTE, posaIn, DN, giorno, omino, Q1, inquadra };
setTimeout(() => { for (const k in MEZZI) if (!VEHICLES[VEH[k]].two) chiediGuidata(VEHICLES[VEH[k]].P); }, 3000);
requestAnimationFrame((t) => { ieri = t; requestAnimationFrame(quadro); });
