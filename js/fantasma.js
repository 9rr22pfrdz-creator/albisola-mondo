// Fantasma (gt71): nelle gare a tempo corre con te la tua prova migliore, traslucida, senza urti, ombra né rumore; ai passaggi si legge il distacco.
// Le gare le guarda da ACT.osserva (js/activities.js) senza cambiarle. Le tracce stanno in chiavi loro, albgt.fant.<gara>, mai nella partita: chi
// cancella i dati cancella anche quelle (clearGame, js/hud.js). Una traccia rovinata, o di una gara che ha cambiato percorso, si ignora.
//
// La traccia: dieci pose al secondo (posizione, assetto, sterzo) in numeri interi, di cui si scrive solo quanto cambia il passo da una all'altra, con
// pochi bit ciascuno: 30-40 byte al secondo. Oltre il tetto se ne tiene una su due.
import * as THREE from 'three';
import { VEHICLES, VEH, vehTraffic, vicinaA } from './vehicles.js?v=gt71';
import { haVicina, chiediVicina } from './auto.js?v=gt71';
import { metti } from './lavori.js?v=gt71';
const CH = 'albgt.fant.', CAN = 7, HZ = 10, MAX = 6200, TETTO = 24 * 1024, TUTTE = 200 * 1024;   // canali; pose al secondo; pose al massimo; caratteri per gara e in tutto
const Q = [50, 100, 50, 1000, 250, 250, 60];   // finezza di ogni canale: x, y, z (2 cm e 1 cm), imbardata, beccheggio, rollio, sterzo
const VEDI = 330, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), GIRO = Math.PI * 2, tempo = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ','); };
const firma = (r) => Math.round(r.len) + '/' + r.cp.length;

// ---------------- scrivere e leggere una traccia
// Ogni canale per conto suo: differenza delle differenze, segno in coda (zigzag), codice di Rice con il numero di bit che segue la grandezza vista fin lì
class Bit {
  constructor(b) { this.b = b; this.i = 0; }
  metti(v, n) { for (let k = n - 1; k >= 0; k--, this.i++) if (v >>> k & 1) this.b[this.i >> 3] |= 128 >> (this.i & 7); }
  prendi(n) { let v = 0; for (; n > 0; n--, this.i++) v = v << 1 | (this.b[this.i >> 3] >> (7 - (this.i & 7)) & 1); return v >>> 0; }
}
const ORLO = 18;   // tante unità di fila vogliono dire: segue il numero intero (un salto)
const bitDi = (m) => { let k = 0; while (k < 15 && (1 << k) * 1.4 < m) k++; return k; };
export function comprimi(P, n, passo = 1) {   // P: pose, CAN interi l'una
  const N = Math.floor((n - 1) / passo) + 1, buf = new Uint8Array(N * CAN * 7 + 64), w = new Bit(buf);
  for (let c = 0; c < CAN; c++) { let a = 0, d = 0, m = 8; for (let i = 0; i < N; i++) {
    const v = P[i * passo * CAN + c], q = v - a, e = q - d; a = v; d = i ? q : 0; const z = e < 0 ? -2 * e - 1 : 2 * e, k = bitDi(m), u = Math.floor(z / (1 << k));
    if (u >= ORLO) { w.metti(0x3ffff, ORLO); w.metti(z, 32); } else { w.metti((1 << u) - 1, u); w.metti(0, 1); w.metti(z & (1 << k) - 1, k); } if (i) m += (Math.min(z, 4e3) - m) * 0.12;
  } }
  const L = w.i + 7 >> 3; let s = ''; for (let i = 0; i < L; i += 8190) s += btoa(String.fromCharCode.apply(null, buf.subarray(i, Math.min(L, i + 8190)))); return [s, N];
}
export function estrai(s, N) {
  const b = atob(s), buf = new Uint8Array(b.length + 8), P = new Int32Array(N * CAN), r = new Bit(buf); for (let i = 0; i < b.length; i++) buf[i] = b.charCodeAt(i);
  for (let c = 0; c < CAN; c++) { let a = 0, d = 0, m = 8; for (let i = 0; i < N; i++) {
    const k = bitDi(m); let u = 0, z; while (u < ORLO && r.prendi(1)) u++; z = u >= ORLO ? r.prendi(32) : u * (1 << k) + r.prendi(k); if (i) m += (Math.min(z, 4e3) - m) * 0.12;
    const e = z & 1 ? -(z + 1) / 2 : z / 2, q = d + e; a += q; d = i ? q : 0; P[i * CAN + c] = a;
  } if (r.i > b.length * 8) throw new Error('traccia corta'); }
  return P;
}
// versione | gara | tempo (centesimi) | pose al secondo | pose | passaggi (centesimi) | veicoli: posa:chiave:colore | dati
const scrivi = (T, passo) => { const [s, N] = comprimi(T.P, T.n, passo); return ['1', T.f, Math.round(T.t * 100), HZ / passo, N, T.pass.map((t) => Math.round(t * 100)).join(), T.veh.map(([i, k, c]) => [Math.ceil(i / passo), k, c.toString(36)].join(':')).join(), s].join('|'); };
function leggi(s, f) {
  const [ver, g, t, hz, n, pass, veh, d] = String(s).split('|'); if (ver !== '1' || g !== f) return null; const N = +n; if (!(N > 1 && N <= MAX) || !(+hz > 0)) return null;
  const V = veh.split(',').map((q) => q.split(':')).map(([i, k, c]) => [+i, k, parseInt(c, 36) || 0]); if (!V.length || V.some(([, k]) => VEH[k] === undefined)) return null;
  return { t: +t / 100, hz: +hz, n: N, pass: pass.split(',').map((q) => +q / 100), veh: V, P: estrai(d, N) };
}
const tempoDi = (s) => { const q = String(s || '').split('|', 4); return q[0] === '1' ? { t: +q[2] / 100, f: q[1] } : null; };
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, via: (k) => { try { localStorage.removeItem(k); } catch (e) { /* niente */ } },
  pesi: () => { const o = {}; try { for (const k of Object.keys(localStorage)) if (k.startsWith(CH)) o[k] = localStorage.getItem(k).length; } catch (e) { /* niente */ } return o; } };

// ---------------- la forma: quella del veicolo, in tre soli attributi (sempre gli stessi: la scheda grafica non ha niente da imparare in gara)
// ruota: centro della ruota in mm (x, y, z) e 1; tono: quanto è chiara quella parte, la vernice 1
const CHIARO = (r, g, b) => 0.18 + 0.75 * Math.sqrt(Math.min(1, 0.3 * r + 0.6 * g + 0.1 * b));
function forma(p, n, R, t, I) { const g = new THREE.BufferGeometry(), A = (a, k) => new THREE.BufferAttribute(a, k); g.setAttribute('position', A(p, 3)); g.setAttribute('normal', A(n, 3)); g.setAttribute('ruota', A(R, 4)); g.setAttribute('tono', A(t, 1)); if (I) g.setIndex(A(I, 1)); return g; }
function* daCatalogo(i) {
  yield* vicinaA(i); yield;
  const g = vehTraffic(i)[0].geo, A = g.attributes, N = A.position.count, t = new Float32Array(N), c = A.color, pm = A.pm; yield;
  for (let q = 0; q < N; q++) { t[q] = pm && Math.abs(pm.getX(q) - 1) < 0.01 ? 1 : CHIARO(c.getX(q), c.getY(q), c.getZ(q)); if (q % 12000 === 11999) yield; }
  const V = g.userData.ruota, R = V && V.length === N * 4 ? V : new Int16Array(N * 4); let I = g.index ? g.index.array : null; const f = g.drawRange.count; if (I && f < I.length) I = I.slice(0, f);
  const G = forma(A.position.array, A.normal.array, R, t, I || new Uint32Array(Array.from({ length: Math.min(f, N) }, (_, q) => q))); return G;
}
// la Maestrale è fatta di tanti pezzi veri: si uniscono quelli in vista
function* daPezzi(H) {
  const G = H.group, inv = new THREE.Matrix4(), L = [], di = new Map(), M = new THREE.Matrix4(), v = new THREE.Vector3(), n3 = new THREE.Matrix3(), qui = (o) => { for (; o && o !== G; o = o.parent) if (!o.visible) return false; return true; };
  G.updateMatrixWorld(true); inv.copy(G.matrixWorld).invert(); for (const w of H.wheels) w.spin.traverse((o) => di.set(o, w));
  G.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !qui(o) || !o.geometry.attributes.normal || [].concat(o.material)[0].isShaderMaterial || o.material.blending === THREE.AdditiveBlending) return; const w = di.get(o); if (w) { M.identity(); for (let q = o; q !== w.spin; q = q.parent) { q.updateMatrix(); M.premultiply(q.matrix); } M.premultiply(new THREE.Matrix4().makeTranslation(w.steer.position.x, w.steer.position.y, w.steer.position.z)); } else M.multiplyMatrices(inv, o.matrixWorld); L.push([o, M.clone(), w]); }); yield;
  let nv = 0, ni = 0; for (const [o] of L) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), R = new Int16Array(nv * 4), t = new Float32Array(nv), I = new Uint32Array(ni); let a = 0, b = 0, z = 0;
  for (const [o, m, w] of L) {
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, ma = [].concat(o.material), tono = (q) => (q === H.paint ? 1 : q && q.color ? CHIARO(q.color.r, q.color.g, q.color.b) : 0.5), k = tono(ma[0]), I0 = g.index && g.index.array; n3.getNormalMatrix(m);
    for (let q = 0; q < P.count; q++) { v.fromBufferAttribute(P, q).applyMatrix4(m).toArray(p, (a + q) * 3); v.fromBufferAttribute(N, q).applyMatrix3(n3).normalize().toArray(n, (a + q) * 3); t[a + q] = k; if (w) { const S = w.steer.position, e = (a + q) * 4; R[e] = S.x * 1000; R[e + 1] = S.y * 1000; R[e + 2] = S.z * 1000; R[e + 3] = 1; } }
    if (ma.length > 1) for (const z of g.groups) { const k = tono(ma[z.materialIndex]); for (let q = z.start; q < Math.min(z.start + z.count, I0 ? I0.length : P.count); q++) t[a + (I0 ? I0[q] : q)] = k; }   // la scocca: più materiali su una forma sola
    if (g.index) for (let q = 0; q < g.index.count; q++) I[b++] = g.index.array[q] + a; else for (let q = 0; q < P.count; q++) I[b++] = a + q; a += P.count; if (a - z > 9000) { z = a; yield; }
  }
  return forma(p, n, R, t, I);
}
const VS = `attribute vec4 ruota; attribute float tono; uniform vec2 uGiro; varying vec3 vN, vV; varying float vT;
vec3 gira( vec3 v ) { float c = cos( uGiro.x ), s = sin( uGiro.x ); v.yz = vec2( c * v.y - s * v.z, s * v.y + c * v.z ); if ( ruota.z > 0.0 ) { c = cos( uGiro.y ); s = sin( uGiro.y ); v.xz = vec2( c * v.x + s * v.z, c * v.z - s * v.x ); } return v; }
void main() { vec3 p = position, n = normal; if ( ruota.w > 0.5 ) { vec3 o = ruota.xyz * 0.001; p = gira( p - o ) + o; n = gira( n ); } vec4 m = modelViewMatrix * vec4( p, 1.0 ); vN = normalMatrix * n; vV = - m.xyz; vT = tono; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 uCol; uniform float uA; varying vec3 vN, vV; varying float vT;
void main() { vec3 n = normalize( vN ), v = normalize( vV ); float f = 1.0 - abs( dot( n, v ) ), o = f * f * f; gl_FragColor = vec4( uCol * ( 0.25 + 0.75 * vT ) * ( 0.75 + 0.35 * n.y ) + uCol * o * 0.9, uA * ( 0.5 + 0.24 * vT + 0.4 * o ) );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), GHIACCIO = new THREE.Color('#f4ecff');
export class Fantasma {
  static ramo = 'tempi'; static base = {}; static pronta = true;
  constructor(H, D) {
    this.H = H; this.D = D || {}; this.r = null; this.T = null; this.forme = new Map(); this.vuole = -1; this.asp = 0; this.coda = 0;
    // registrazione: tutto il posto che serve, una volta sola, alla prima gara
    this.P = null; this.n = 0; this.pass = []; this.veh = []; this.a = new Float64Array(CAN); this.b = new Float64Array(CAN); this.ta = 0; this.tb = 0;
    this.pos = new Float64Array(CAN); this.giro = 0; this.quale = -1;
    this.u = { uCol: { value: new THREE.Color(1, 1, 1) }, uA: { value: 0 }, uGiro: { value: new THREE.Vector2() } };
    const M = (o) => new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, ...o });
    const g0 = forma(new Float32Array(9), new Float32Array(9), new Int16Array(12), new Float32Array(3), new Uint32Array(3));
    // prima solo la profondità, poi il colore sulla pelle più vicina: si vede una forma sola, non quello che c'è dentro
    this.G = new THREE.Group(); this.G.visible = false; this.L = [M({ colorWrite: false }), M({ depthWrite: false, depthFunc: THREE.LessEqualDepth })].map((m, i) => { const o = new THREE.Mesh(g0, m); o.renderOrder = 20 + i; o.frustumCulled = false; o.matrixAutoUpdate = true; this.G.add(o); return o; }); this.g0 = g0;
    H.scene.add(this.G);
  }
  get modo() { const m = this.H.OPT.fantOff; return m === true || m === 1 ? 1 : m === 2 ? 2 : 0; }   // 0 si vede, 1 spento, 2 solo il distacco
  aggancia() { const A = this.H.ACT(); if (A && A.osserva !== this) A.osserva = this; }
  // ---------- quello che dicono le gare
  inizio(r) {
    this.r = r; this.n = 0; this.pass.length = 0; this.veh.length = 0; this.tb = this.ta = -1; this.quale = -1; this.giro = 0; this.coda = 0; if (!this.P) this.P = new Int32Array(MAX * CAN);
    this.T = null; if (this.modo !== 1) { const s = LS.get(CH + r.id); if (s) try { this.T = leggi(s, firma(r)); } catch (e) { this.T = null; } }
    this.G.visible = false; if (this.T && !this.modo) { this.vesti(0); this.H.help.tip('fantasma', 'Il fantasma è la tua prova migliore su questa gara: ai checkpoint leggi di quanto sei avanti (verde) o indietro (rosso). Si spegne dal menu, in Sfide.', 9); }
  }
  via() { this.campiona(0); this.registra(0); if (this.T && !this.modo) this.mostra(0); }
  passo(dt, S, t) { this.campiona(t - dt); if (this.tb > this.ta && this.n * (1 / HZ) <= this.tb) this.registra(this.tb); if (this.T && !this.modo) this.mostra(t, dt); }
  passaggio(i, t) { this.pass.push(t); const T = this.T; if (T && T.pass[i] > 0) this.H.ACT().distacco(t - T.pass[i]); }
  fine({ ok, t }) {
    const r = this.r; if (ok && r) this.salva(r, t); this.r = null; this.coda = this.G.visible ? 1.2 : 0; if (!this.coda) this.nascondi();
  }
  // ---------- registrare: la posa disegnata, portata su un passo fisso di un decimo
  campiona(t) {
    const M = this.H.NOW(), g = M.group, a = this.a, b = this.b; for (let c = 0; c < CAN; c++) a[c] = b[c]; this.ta = this.tb; this.tb = t;
    _e.setFromQuaternion(g.quaternion, 'YXZ'); b[0] = g.position.x; b[1] = g.position.y; b[2] = g.position.z; let y = _e.y; if (this.ta >= 0) y += GIRO * Math.round((a[3] - y) / GIRO); b[3] = y; b[4] = _e.x; b[5] = _e.z; b[6] = 0; for (const w of M.wheels) if (w.front) { b[6] = w.steer.rotation.y; break; }
    if (this.ta >= 0 && Math.hypot(b[0] - a[0], b[2] - a[2]) > 25) for (let c = 0; c < CAN; c++) a[c] = b[c];   // rimesso in strada altrove: niente vie di mezzo
    const k = VEHICLES[M.veh].k, U = this.veh[this.veh.length - 1]; if (!U || U[1] !== k || U[2] !== (M.color >>> 0)) { if (this.veh.length < 40) this.veh.push([U ? this.n : 0, k, M.color >>> 0]); }
  }
  registra(t) { const P = this.P, a = this.a, b = this.b, d = this.tb - this.ta; while (this.n < MAX && this.n / HZ <= t + 1e-9) { const f = this.ta < 0 || d <= 0 ? 1 : clamp((this.n / HZ - this.ta) / d, 0, 1), o = this.n * CAN; for (let c = 0; c < CAN; c++) P[o + c] = Math.round((a[c] + (b[c] - a[c]) * f) * Q[c]); this.n++; } }
  // si tiene la più veloce. Chi ha un record di prima, senza traccia, comincia da questa: il suo record resta quello che è
  salva(r, t) {
    const k = CH + r.id, v = tempoDi(LS.get(k)); if (this.n < 20 || this.n >= MAX || (v && v.f === firma(r) && v.t <= t)) return;
    const T = { f: firma(r), t, P: this.P, n: this.n, pass: this.pass, veh: this.veh }, pesi = LS.pesi(); delete pesi[k]; const altri = Object.values(pesi).reduce((a, b) => a + b, 0);
    for (const passo of [1, 2, 5]) { const s = scrivi(T, passo); if (s.length > TETTO || s.length + altri > TUTTE) continue; if (LS.set(k, s)) return; }   // memoria piena: resta quella di prima
  }
  // ---------- farlo vedere
  vesti(i) {   // prepara la forma del veicolo i dell'elenco, a pezzetti; finché non c'è non si vede
    this.quale = i; const [, k, col] = this.T.veh[i], v = VEH[k]; this.u.uCol.value.setHex(col).lerp(GHIACCIO, 0.58); this.col = this.u.uCol.value.clone(); this.mette(v);
    if (!this.forme.has(k)) { this.vuole = v; this.asp = 0; if (!VEHICLES[v].hero && !VEHICLES[v].two && !haVicina(VEHICLES[v].P)) chiediVicina(VEHICLES[v].P, 0); }
  }
  mette(v) { const g = this.forme.get(VEHICLES[v].k) || this.g0; for (const o of this.L) o.geometry = g; this.raggio = VEHICLES[v].P.wr || 0.3; this.v = v; }
  prepara(dt) {
    const i = this.vuole, V = VEHICLES[i]; if (!V.hero && !V.two && !haVicina(V.P) && (this.asp += dt) < 4) return; this.vuole = -1; const F = this;
    metti(function* () { const M = V.hero ? F.H.vehModel(i).H : null, g = M ? yield* daPezzi(M) : yield* daCatalogo(i); for (const [k, q] of F.forme) if (F.forme.size > 2 && F.L[0].geometry !== q) { F.forme.delete(k); q.dispose(); } F.forme.set(V.k, g); if (F.v === i) F.mette(i); }, 1, 'fantasma');
  }
  mostra(t, dt = 0) {
    const T = this.T, f = clamp(t * T.hz, 0, T.n - 1), i = Math.min(T.n - 2, Math.floor(f)), k = f - i, P = T.P, X = this.pos, i0 = Math.max(0, i - 1), i3 = Math.min(T.n - 1, i + 2);
    let j = this.quale; while (j + 1 < T.veh.length && T.veh[j + 1][0] <= f) j++; if (j !== this.quale) this.vesti(j);
    const px = X[0], pz = X[2], salto = Math.hypot(P[(i + 1) * CAN] - P[i * CAN], P[(i + 1) * CAN + 2] - P[i * CAN + 2]) > 30 * 50 / T.hz * 5;
    for (let c = 0; c < CAN; c++) { const a = P[i0 * CAN + c], b = P[i * CAN + c], d = P[(i + 1) * CAN + c], e = P[i3 * CAN + c]; X[c] = (salto ? (k < 0.5 ? b : d) : b + 0.5 * k * (d - a + k * (2 * a - 5 * b + 4 * d - e + k * (3 * (b - d) + e - a)))) / Q[c]; }
    const ds = (X[0] - px) * Math.sin(X[3]) + (X[2] - pz) * Math.cos(X[3]); if (dt && Math.abs(ds) < 8) this.giro = (this.giro + ds / this.raggio) % GIRO; this.u.uGiro.value.set(this.giro, X[6]);
    this.G.position.set(X[0], X[1], X[2]); this.G.quaternion.setFromEuler(_e.set(X[4], X[3], X[5], 'YXZ')); this.sfuma(t >= T.t ? Math.max(0, 1 - (t - T.t) / 1.2) : 1);
  }
  // quasi niente quando ci sei dentro o ce l'hai addosso alla camera, pieno da qualche metro in là; di notte più scuro. Le due ruote sono sottili: un po' più piene
  sfuma(k) {
    const S = this.H.car, c = this.H.camera.position, g = this.G.position, d = Math.hypot(g.x - S.x, g.y - S.y, g.z - S.z), q = Math.hypot(g.x - c.x, g.y + 0.7 - c.y, g.z - c.z);
    const a = k * (0.1 + 0.9 * clamp((d - 2.5) / 6, 0, 1)) * clamp((d - 0.6) / 1.5, 0, 1) * clamp((q - 3) / 5, 0, 1) * clamp((VEDI - q) / 80, 0, 1); this.u.uA.value = a * (VEHICLES[this.v] && VEHICLES[this.v].two ? 1.4 : 1); this.d = d; const si = a > 0.01 && this.L[0].geometry !== this.g0; if (this.G.visible !== si) this.G.visible = si;
    if (si && this.col) this.u.uCol.value.copy(this.col).multiplyScalar(0.35 + 0.65 * this.H.DN.level);
  }
  nascondi() { this.G.visible = false; this.T = null; this.quale = -1; }
  update(dt) {
    this.aggancia(); if (this.vuole >= 0) this.prepara(dt);
    if (this.coda > 0) { this.coda -= dt; if (this.coda <= 0 || !this.T) this.nascondi(); else this.sfuma(this.coda / 1.2); }
  }
  punto() { return this.r && this.T && !this.modo && this.H.ACT().st === 'run' ? this.G.position : null; }   // per la minimappa
  // ---------- menu
  pagina() {
    const A = this.H.ACT(), R = A.D.races, pesi = LS.pesi(), righe = []; let n = 0, kb = 0;
    for (const r of R) { const s = pesi[CH + r.id] ? tempoDi(LS.get(CH + r.id)) : null, ok = !!s && s.f === firma(r); if (ok) { n++; kb += pesi[CH + r.id]; } righe.push([r.n.replace(/^Gara (in )?/, '').replace(/^./, (c) => c.toUpperCase()), ok ? tempo(s.t) : A.A.best[r.id] ? 'Rifai la gara e nasce' : 'Vinci la gara e nasce', ok]); }
    const via = { t: 'Cancella i fantasmi', conf: { t: 'Cancellare i fantasmi?', d: 'Le tracce registrate si perdono, i record restano.', si: 'Cancella' }, off: !n, act: () => { for (const k of Object.keys(LS.pesi())) LS.via(k); } };
    return { t: 'Fantasma', ico: 'fantasma', n, tot: R.length, cosa: 'Registrati', d: `Nelle gare a tempo corre con te la tua prova migliore.${n ? ` Occupa ${Math.max(1, Math.round(kb / 1024))} KB.` : ''}`, righe,
      extra: [{ t: 'Fantasma in gara', opt: { l: [[0, 'Si vede'], [2, 'Solo il distacco'], [1, 'Spento']], get: () => this.modo, set: (v) => { this.H.OPT.fantOff = v; this.H.saveOpt(); } }, d: 'La tua prova migliore, traslucida, e il distacco ai checkpoint. Vale dalla prossima partenza.' }, via] };
  }
}
