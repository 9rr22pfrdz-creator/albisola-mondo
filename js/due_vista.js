// Paginetta di prova per la moto snodata e chi la guida (due_vista.html): js/due_modello.js, js/due_pilota.js, js/due_camera.js. Muove tutto con una fisica di
// cartone (qui sotto) che ha gli stessi valori di quella vera, oppure con quella vera (js/telaio_due.js) quando c'è. Serve a guardare, non a guidare.
import * as THREE from 'three';
import { playerCar } from './models.js?v=gt100';
import { ariaTono } from './aria.js?v=gt100';
import { lampSetup, telaOmbra, bordoOmbra } from './daynight.js?v=gt100';
import { fariSetup, fariFine } from './fari.js?v=gt100';
import { luceSetup } from './luce.js?v=gt100';
import { lontanaSetup } from './ombralontana.js?v=gt100';
import { risparmi, facce, ordine } from './risparmi.js?v=gt100';
import { makeHero } from './foot.js?v=gt100';
import { loadPersona } from './persona.js?v=gt100';
import { moto, MISURE } from './due_modello.js';
import { PilotaDue, PIL } from './due_pilota.js';
import { camera as inquadra, nuovaCamera, CAMERA } from './due_camera.js';

fariSetup(1, 2); luceSetup(false); lampSetup(6); fariFine(); lontanaSetup(false); bordoOmbra(false);
const Q = new URLSearchParams(location.search), { sin, cos, tan, min, max, PI } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); risparmi(); facce(renderer); ordine(renderer); renderer.setPixelRatio(min(devicePixelRatio || 1, 2)); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; ariaTono(renderer); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#aebcc6'); scene.fog = new THREE.Fog('#aebcc6', 60, 260); scene.add(new THREE.HemisphereLight('#dfeeff', '#8a7f6a', 1.5)); const sole = new THREE.DirectionalLight('#fff1dc', 2.8); sole.castShadow = true; telaOmbra(sole, 1536); sole.shadow.bias = -0.0003; sole.shadow.normalBias = 0.02; Object.assign(sole.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 1, far: 30 }); scene.add(sole, sole.target);
// asfalto con una griglia da un metro: si vede se la ruota affonda e quanto si sposta di lato
const tela = document.createElement('canvas'); tela.width = tela.height = 256; { const g = tela.getContext('2d'); g.fillStyle = '#7b7f82'; g.fillRect(0, 0, 256, 256); let s = 7; for (let i = 0; i < 5200; i++) { s = (s * 16807) % 2147483647; const x = s % 256, y = (s >> 8) % 256, c = 95 + (s >> 16) % 60; g.fillStyle = `rgba(${c},${c + 2},${c + 4},.5)`; g.fillRect(x, y, 1.5, 1.5); } g.strokeStyle = '#8f9497'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); }
const trama = new THREE.CanvasTexture(tela); trama.wrapS = trama.wrapT = THREE.RepeatWrapping; trama.repeat.set(300, 300); trama.colorSpace = THREE.SRGBColorSpace; const terra = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: trama })); terra.receiveShadow = true; scene.add(terra);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 600); playerCar('#0b0c0f', renderer);
await loadPersona('?v=gt100'); const CHI = makeHero({ look: { top: 'pelle', topC: '#3a4048', top2C: '#1d1f22', bottom: 'jeans', shoes: 'stivali', shoesC: '#1c1c1e', shoes2C: '#2a2a2c' } }); scene.add(CHI.group); CHI.persona(true); const pilota = new PilotaDue(CHI), cam = nuovaCamera();

// ---------------------------------------------------------------- la fisica di cartone: piega, sterzo, molle e corsa coerenti fra loro, niente forze
// la fisica vera si prende se c'è: stesso terreno piano per tutte le prove
let DUE = null, PIANO = null; if (Q.get('fisica') !== 'finta') try { const [a, b] = await Promise.all([import('./telaio_due.js'), import('./telaio.js')]); DUE = a; PIANO = b; } catch (e) { console.warn('fisica vera assente, uso quella di cartone', e); }
const COL = { falco: 0xc22f1e, saetta: 0x1f4fb0, stambecco: 0xd8dade, zanzara: 0xe8b62a, gabbiano: 0x5d6a72 };
class Finta {
  constructor(k) { const m = MISURE[k]; this.D = { wb: m.wb, davanti: 0.48, ant: { r: m.Ra }, post: { r: m.Rp } }; this.h = 0.6; this.d = [0, 0, 0]; this.due = true; this.R = new Float64Array(9); this.p = [0, 0.6, 0]; this.v = [0, 0, 0]; this.om = [0, 0, 0]; this.ruote = [{ r: m.Ra, s: 0, gi: 0, del: 0, aria: false }, { r: m.Rp, s: 0, gi: 0, del: 0, aria: false }]; this.vis = {}; this.e = m.eps * PI / 180; this.lb = m.braccio[1]; this.zero(0); }
  zero(v) { Object.assign(this, { yaw: 0, lean: 0, lv: 0, becco: 0, bv: 0, u: v, ax: 0, xs: 0, zs: 0, fa: 0, fv: 0, ba: 0, bav: 0, la: 0, alz: 0, rr: 0, t: 0 }); this.scrivi(); return this; }
  passo(dt, I) {
    const n = Math.ceil(dt * 240), h = dt / n; for (let i = 0; i < n; i++) {
      this.t += h; const s = -(I.sterzo || 0), v = this.u, g = 9.81, pm = 0.85 * s * sst(0.5, 6, v) + (I.fermo || 0), w = 5.6 - 1.3 * sst(8, 40, v); const la = w * w * (pm - this.lean) - 2 * 0.82 * w * this.lv; this.la += (la - this.la) * min(1, h * 40); this.lv += la * h; this.lean += this.lv * h;   // la piega, morbida
      const A = (I.gas || 0) * 7 * (1 - v / 70) - (I.freno || 0) * 9.2 * sst(0, 1.5, v) - 0.3 * (v > 0.1); this.ax += (A - this.ax) * min(1, h * 9); this.u = max(0, v + this.ax * h); const r = this.u > 0.5 ? g * tan(this.lean) * (1 - 0.0) / max(this.u, 3) : 0; this.rr = r; this.yaw += r * h;
      // le ruote scappano di sotto: il punto fermo della moto che rotola sta sopra il baricentro
      const lat = -(this.h + 0.13) * this.lv * sst(2, 9, this.u) * 0.55 / (1 + 0); this.xs += (this.u * sin(this.yaw) + lat * cos(this.yaw)) * h; this.zs += (this.u * cos(this.yaw) - lat * sin(this.yaw)) * h;
      const peso = 1 / max(0.5, cos(this.lean)) - 1, buca = I.buca ? I.buca(this.t, this.u) : [0, 0], F = -0.0062 * this.ax + 0.035 * peso, B = 0.0038 * this.ax + 0.03 * peso; this.fv += h * (170 * (clamp(F, -0.05, 0.085) + buca[0] - this.fa) - 15 * this.fv); this.fa += this.fv * h; this.bav += h * (190 * (clamp(B, -0.04, 0.06) + buca[1] - this.ba) - 15 * this.bav); this.ba += this.bav * h;
      const im = I.impenna || 0, bb = (im - this.becco) * 30 - 8 * this.bv; this.bv += bb * h; this.becco += this.bv * h; for (const q of this.ruote) q.gi = (q.gi + this.u / q.r * h) % 62.8318; }
    const del = this.D.wb * this.rr / max(this.u, 2) * cos(this.lean) * 0.9 - 0.012 * clamp(this.la, -12, 12) * sst(4, 10, this.u) + (I.manubrio || 0), a = this.ruote[0], b = this.ruote[1]; a.del = del; a.s = this.fa * cos(this.e); b.s = this.ba; a.aria = this.becco > 0.05; Object.assign(this.vis, { del, forca: this.fa, forcellone: Math.asin(this.ba / this.lb) }); this.scrivi();
  }
  scrivi() {
    const m4 = new THREE.Matrix4().makeRotationY(this.yaw).multiply(new THREE.Matrix4().makeRotationX(-this.becco - (this.fa - this.ba) / this.D.wb * -1)).multiply(new THREE.Matrix4().makeRotationZ(-this.lean)), e = m4.elements; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) this.R[c * 3 + r] = e[c * 4 + r];
    // quota: le gomme tonde appoggiano, la scocca scende di quanto si schiacciano le molle
    const t = 0.07, giu = (this.fa + this.ba) / 2, rp = this.D.post.r, su = this.becco > 0 ? sin(this.becco) * this.D.wb / 2 - (this.h - rp) * (1 - cos(this.becco)) : 0, y = (this.h - t) * cos(this.lean) + t - giu * cos(this.lean) + su, k = (this.h - t) * sin(this.lean); this.p = [this.xs + k * cos(this.yaw), y, this.zs - k * sin(this.yaw) - 0]; this.v = [this.u * sin(this.yaw), (y - (this.y1 ?? y)) * 60, this.u * cos(this.yaw)]; this.y1 = y; this.om = [0, this.rr, 0]; this.vel = this.u;
  }
}
// le prove: comandi secondo il tempo. v in km/h; vuole: la piega da tenere, in gradi a sinistra, cercata con la levetta come farebbe chi gioca
const onda = (t, T) => clamp(1.25 * sin(t / T * 2 * PI), -1, 1), PROVE = {
  ferma: { n: 'Ferma', v: 0, f: () => ({ fermo: 0.05 }) }, dritta: { n: 'Dritta', v: 60, f: () => ({ gas: 0.04 }) },
  piega20: { n: 'Piega 20', v: 50, vuole: 20, f: () => ({ gas: 0.1 }) }, piega45: { n: 'Piega 45', v: 80, vuole: 45, f: () => ({ gas: 0.16 }) }, lenta: { n: 'Piano, piega 30', v: 30, vuole: 30, f: () => ({ gas: 0.1 }) }, forte: { n: 'Forte, piega 45', v: 150, vuole: 45, f: () => ({ gas: 0.3 }) },
  frenata: { n: 'Frenata', v: 110, f: (t) => ({ freno: t > 0.6 ? 0.9 : 0 }) }, gas: { n: 'Gas', v: 30, f: (t) => ({ gas: t > 0.6 ? 1 : 0.05 }) }, slalom: { n: 'Slalom', v: 60, f: (t) => ({ gas: 0.05, sterzo: t > 0.5 ? onda(t - 0.5, 2.1) * 0.8 : 0 }) }, slalomForte: { n: 'Slalom forte', v: 140, f: (t) => ({ gas: 0.06, sterzo: t > 0.5 ? onda(t - 0.5, 2.8) : 0 }) },
  buche: { n: 'Buche', v: 50, f: () => ({ gas: 0.05, buca: (t, u) => { const q = (x) => (x % 9 < 0.5 ? 0.05 * sin((x % 9) / 0.5 * PI) : 0); return [q(t * u), q(t * u - 1.4)]; } }) }, impennata: { n: 'Impennata', v: 50, f: (t) => ({ gas: 0.6, peso: t > 0.5 ? -0.8 : 0, impenna: t > 0.7 ? 0.6 : 0 }) }, impennaVera: { n: 'Gas e peso dietro', v: 25, f: (t) => ({ gas: 1, peso: t > 0.3 ? -1 : 0 }) }, retro: { n: 'Indietro a piedi', v: 0, f: (t) => ({ freno: t > 0.5 ? 1 : 0, sterzo: t > 3 ? 0.5 : 0 }) }, tocco: { n: 'Levetta di scatto', v: 40, f: (t) => ({ gas: 0.1, sterzo: t > 0.6 && t < 2.4 ? 0.75 : 0 }) }, stoppie: { n: 'Freno e peso avanti', v: 90, f: (t) => ({ freno: t > 0.3 ? 1 : 0, peso: t > 0.3 ? 1 : 0 }) }, sterzo: { n: 'Sterzo da fermi', v: 0, f: (t) => ({ fermo: 0.05, manubrio: 0.5 * sin(t * 1.5) }) },
};
// la fisica vera, messa nella stessa forma: terreno piano, con i dossi solo nella prova Buche. Sterzo da fermi e impennata restano di cartone
let dossi = false; const MONDO = { suolo: (x, z) => { if (!dossi) return 0; const q = ((z % 9) + 9) % 9; return q < 0.5 ? 0.05 * sin(q / 0.5 * PI) : 0; }, vicini: () => 0, vivi: [] }, FINTE = new Set(['sterzo', 'impennata']);
class Vera extends (DUE ? DUE.Due : Object) { constructor(k) { super(MONDO, DUE.DATI_DUE[k]); } zero(v) { this.metti(0, 0, 0, null, v); this.t = 0; return this; } passo(dt, I) { const t = this.t; super.passo(dt, I); this.t = t + dt; } }
let M = null, T = null, TV = null, TF = null, prova = 'slalom', veicolo = 'falco', vista = 'dietro', I = {}, ferma = false; const giro = { a: 0.9, h: 1.1, d: 4.2 };
function metti(k, colore) { if (M) scene.remove(M.group); veicolo = k; M = moto(k, colore ?? COL[k]); scene.add(M.group); TF = new Finta(k); TV = DUE && DUE.DATI_DUE[k] ? new Vera(k) : null; pilota.sali(M); parti(prova); return M; }
function parti(p) { prova = p; dossi = p === 'buche'; T = TV && !FINTE.has(p) && Q.get('fisica') !== 'finta' ? TV : TF; T.zero(PROVE[p].v / 3.6); I = PROVE[p].f(0); pilota.azzera(); cam.nuova = true; if (PROVE[p].v === 0) pilota.giu = 1; aggiorna(1e-4); }
let cerca = 0; function aggiorna(dt) { I = PROVE[prova].f(T.t); const vg = PROVE[prova].vuole; if (vg && T.t > 0.6) { cerca = clamp(cerca + (vg / 57.3 - T.lean) * dt * 1.2, 0, 1); I.sterzo = -clamp(vg / 55 * 0.75 + cerca, 0, 1); } else cerca = 0; T.passo(dt, I); M.pone(T); M.aggiorna(T); M.lamps(I.freno > 0.05 && !(T.guida && T.guida.retroM));   // all'indietro il freno spinge: niente stop
  pilota.dentro = vista === 'casco'; pilota.aggiorna(dt, T, I); inquadra(cam, T, dt, { ...CAMERA, vista: vista === 'casco' ? 'casco' : 'dietro', sterzo: I.sterzo || 0, casco: vista === 'casco' ? pilota.occhi() : null }); }
// punti di vista attorno alla moto, nel verso della marcia: angolo (0 dietro, 90 da sinistra), altezza, distanza
function guarda(a, h, d, q = 0.72, fov = 30, segue = true) { const y = (segue ? T.yaw : 0) + PI + a, x = T.p[0], z = T.p[2]; camera.fov = fov; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); camera.position.set(x + sin(y) * d, h, z + cos(y) * d); camera.lookAt(x, q, z); }
function disegna() { if (vista === 'dietro' || vista === 'casco') { cam.applica(camera);  } else { guarda(giro.a, giro.h, giro.d); } sole.target.position.set(T.p[0], 0.5, T.p[2]); sole.position.set(T.p[0] + 4, 9, T.p[2] + 5); terra.position.set(Math.round(T.p[0]), 0, Math.round(T.p[2])); renderer.render(scene, camera); }
metti(Q.get('k') || 'falco');

// ---------------------------------------------------------------- comandi della pagina
const barra = document.querySelector('#barra'), dati = document.querySelector('#dati'), gruppo = (voci, f, attivo) => { const d = []; for (const [k, n] of voci) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { f(k); for (const q of d) q.setAttribute('aria-pressed', q === b); }; b.setAttribute('aria-pressed', k === attivo); barra.append(b); d.push(b); } };
gruppo([['falco', 'Naked'], ['saetta', 'Sportiva'], ['stambecco', 'Enduro'], ['zanzara', 'Scooter 50'], ['gabbiano', 'Maxi']], (k) => metti(k), veicolo); gruppo(Object.entries(PROVE).map(([k, p]) => [k, p.n]), parti, prova); gruppo([['dietro', 'Camera dietro'], ['casco', 'Dal casco'], ['giro', 'Attorno']], (v) => { vista = v; cam.nuova = true; }, vista);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }); renderer.domElement.addEventListener('pointermove', (e) => { if (e.buttons) { giro.a -= e.movementX * 0.008; giro.h = clamp(giro.h + e.movementY * 0.01, 0.15, 4); } });
let tp = performance.now(); function ciclo(t) { requestAnimationFrame(ciclo); const dt = min(0.05, (t - tp) / 1000); tp = t; if (ferma || dt <= 0) return; if (T.t > 9 && prova !== 'ferma') parti(prova); aggiorna(dt); disegna(); dati.textContent = `${T === TV ? 'fisica vera' : 'fisica di cartone'}   ${Math.round(T.u * 3.6)} km/h   piega ${Math.round(T.lean * 57.3)}°`; } if (!Q.has('fermo')) requestAnimationFrame(ciclo); else ferma = true;
// per le foto automatiche: fino(t) porta la prova al secondo t
self.VISTA = { THREE, sole, scene, camera, renderer, MISURE, PIL, CAMERA, CHI, pilota, cam, PROVE, COL, metti, parti, aggiorna, disegna, guarda, render: () => renderer.render(scene, camera), set vista(v) { vista = v; cam.nuova = true; }, get M() { return M; }, get T() { return T; }, get vera() { return T === TV; }, get I() { return I; }, fino(t) { while (T.t < t - 1e-6) aggiorna(1 / 60); disegna(); } };
