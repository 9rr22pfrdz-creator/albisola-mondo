// Auto in sosta lontane (gt74): una mesh a istanze per forma, comune a tutti i riquadri. Prima ogni riquadro aveva le sue, una per forma, e in un
// parcheggio erano duecento disegni per trecento auto. I riquadri dicono soltanto chi è lontano (js/world.js, carLod). In testa a ogni mesh stanno
// le auto che la camera può vedere, e solo quelle si disegnano; le altre seguono, per chi guarda da un altro posto (specchi, finestre di casa).
// Chi è in vista si ricalcola quando la camera si è spostata o girata un po': le auto entrano con un margine largo quanto quel poco
import * as THREE from 'three';
import { VEHICLES, vehLo, loKey } from './vehicles.js?v=gt101';
import { tintaIstanza } from './tinte.js?v=gt101';
import { gemella, viaGemella, ombraDi } from './uniti.js?v=gt101';
import { mediaDi } from './medie.js?v=gt101';

const PASSO = 3, GIRO = 0.07;   // metri e radianti prima di rifare il conto
const _p = new THREE.Vector3(), _d = new THREE.Quaternion(), _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _c = new THREE.Color(), _o = new THREE.Object3D();
// una forma: L le auto (prima le nv in vista), W quelle già scritte nella mesh, posto per posto. Per i riquadri è come una mesh a istanze (c._b.parts), e il posto è l'auto
class Forma {
  constructor(sosta, v, media = false) { this.sosta = sosta; this.v = v; this.media = media; this.k = loKey(v);   // media: a mezza distanza (js/medie.js), una per veicolo e con la sua ombra
    this.L = []; this.W = []; this.nv = 0; this.m = null; this.instanceMatrix = {}; }
  getMatrixAt(c, m) { m.copy(c._m); }
  setMatrixAt(c, m) { if (!c._m) c._m = new THREE.Matrix4(); c._m.copy(m); c._volata = true; this.sosta.giro = -1; const i = c._i; if (this.W[i] === c) { this.m.setMatrixAt(i, c._m); this.manda(this.m.instanceMatrix, i, i); } }   // abbattuta: vola via
  manda(q, a, b) { q.addUpdateRange(a * q.itemSize, (b - a + 1) * q.itemSize); q.needsUpdate = true; }
  via() { if (this.om) { this.sosta.scene.remove(this.om); viaGemella(this.om.geometry); this.om.dispose(); this.om = null; } if (this.m) { this.sosta.scene.remove(this.m); viaGemella(this.m.geometry); this.m.dispose(); this.m = null; } this.W.length = 0; }
  scrivi() {
    const { L, W } = this, n = L.length; if (!n) { W.length = 0; return; }
    if (!this.m || this.m.instanceMatrix.count < n) { this.via(); const p = vehLo(this.v)[0], gg = this.media ? mediaDi(this.v) : p.geo, m = this.m = new THREE.InstancedMesh(gemella(gg), p.mat, Math.ceil(n * 1.5) + 4); m.name = 'sosta'; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.setColorAt(0, _c); this.sosta.scene.add(m); if (this.media) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.om = ombraDi(m, p.geo); this.om.frustumCulled = false; this.sosta.scene.add(this.om); } }
    if (this.om) this.om.count = n; W.length = n; this.riga(0, n);
  }
  // riscrive nella mesh i posti da i0 a n che hanno cambiato auto
  riga(i0, n) {
    const { L, W, m } = this; let a = n, b = -1; for (let i = i0; i < n; i++) { const c = L[i]; if (W[i] === c) continue; W[i] = c; c._i = i; if (i < a) a = i; b = i; m.setMatrixAt(i, c._m); m.setColorAt(i, tintaIstanza(_c, c[3], VEHICLES[c._v])); }
    if (b >= 0) { this.manda(m.instanceMatrix, a, b); this.manda(m.instanceColor, a, b); }
  }
}
export class Sosta {
  constructor(scene, tiles) {
    this.scene = scene; this.tiles = tiles; this.F = new Map(); this.vecchia = true; this.tutte = false; this.giro = -1; this.n = 0; this.q = new THREE.Vector3(1e9, 0, 0); this.dq = new THREE.Quaternion(); this.e = new Float64Array(16);
    scene.onBeforeRender = (r, s, cam, tela) => this.guarda(cam, !tela); scene.onAfterRender = () => { if (this.tutte) { this.giro = -1; this.conta(false); this.contaVicine(false); } };   // un disegno dentro un altro (specchi) lascia i conti come li ha trovati
  }
  forma(v, media = false) { const k = media ? 'm' + v : loKey(v); let f = this.F.get(k); if (!f) this.F.set(k, f = new Forma(this, v, media)); return f; }
  conta(tutte) { const V = !tutte && this.vista && this.vista.on ? this.vista : null, g = V ? V.giro : -1; if (V && g === this.giro) return; this.giro = g; this.tutte = tutte; for (const f of this.F.values()) if (f.m) { const n = tutte ? f.L.length : V ? this.quante(f, f.nv, V) : f.nv; f.m.count = n; f.m.visible = n > 0; } }
  // il margine di scegli non sa dei palazzi (js/vista.js, l'orizzonte): quelle coperte passano in coda e non si disegnano, auto per auto (gt81). Finché l'orizzonte non cambia vale il conto di prima (giro)
  quante(f, n, V) {
    const L = f.L, vede = (c) => { if (c._volata) return true; if (!c._bx) { const x = c[0], y = c._y, z = c[1], r = VEHICLES[c._v].L / 2 + 0.7; c._bx = Float32Array.of(x - r, y - 1.5, z - r, x + r, y + 4, z + r); } return V.inVista(c._bx); };
    let i = 0, j = n - 1, a = n, b = -1; for (;;) { while (i <= j && vede(L[i])) i++; while (i < j && !vede(L[j])) j--; if (i >= j) break; const c = L[i]; L[i] = L[j]; L[j] = c; if (i < a) a = i; if (j > b) b = j; i++; j--; }
    if (b >= 0) f.riga(a, b + 1); return i;
  }
  // (gt95) le vicine, col modello pieno, stanno nei riquadri (js/world.js, carLod): si disegnavano tutte quelle attorno, anche alle spalle. Quelle in vista passano
  // in testa e si disegnano solo loro; le ombre e i vetri contano sempre tutte. S.hi: per veicolo le sue mesh, con .auto la lista di chi sta in ogni posto
  vicine(P) {
    const q = this.q; for (const t of this.tiles.values()) if (t.carNear && t.cars) for (const S of t.cars) for (const [v, M] of S.hi) {
      const L = M.auto, n = L ? L.length : 0; if (!n) continue; const r = VEHICLES[v].L / 2 + 1.2; let i = 0, j = n - 1, b = -1;
      const vede = (c) => { if (c._b.dead) return true; const x = c[0], y = c._y + 0.7, z = c[1], m = r + PASSO + 1.5 * GIRO * Math.hypot(x - q.x, y - q.y, z - q.z); for (let k = 0; k < 6; k++) { const N = P[k].normal; if (N.x * x + N.y * y + N.z * z + P[k].constant < -m) return false; } return true; };
      for (;;) { while (i <= j && vede(L[i])) i++; while (i < j && !vede(L[j])) j--; if (i >= j) break; this.scambia(M, i, j); b = j; i++; j--; }
      M.nv = i; if (b >= 0) for (const m of M) { m.riordini = (m.riordini || 0) + 1; for (const e of [m.instanceMatrix, m.instanceColor]) if (e) e.needsUpdate = true; }
    }
  }
  scambia(M, i, j) {
    const L = M.auto, c = L[i], d = L[j]; L[i] = d; L[j] = c; for (const p of c._b.parts) p[1] = j; for (const p of d._b.parts) p[1] = i;
    for (const m of M) for (const e of [m.instanceMatrix, m.instanceColor]) if (e) { const A = e.array, k = e.itemSize; for (let u = 0, x = i * k, y = j * k; u < k; u++, x++, y++) { const s = A[x]; A[x] = A[y]; A[y] = s; } }
  }
  contaVicine(tutte) {
    for (const t of this.tiles.values()) if (t.carNear && t.cars) for (const S of t.cars) for (const M of S.hi.values()) {
      const L = M.auto, n = L ? L.length : 0; if (!n) continue; let k = tutte || M.nv === undefined || !M.ombra ? n : M.nv; for (let i = k; i < n; i++) if (L[i]._b.dead) { k = n; break; }   // abbattuta mentre non si vedeva: fino al prossimo conto si disegnano tutte
      for (const m of M) { m.count = k; m.visible = k > 0; }
    }
  }
  // schermo: è la camera del gioco, che vede solo il suo; le altre vedono tutto
  guarda(cam, schermo) {
    if (this.vecchia) this.elenco();
    if (schermo) {
      const e = cam.projectionMatrix.elements; _p.setFromMatrixPosition(cam.matrixWorld); cam.getWorldQuaternion(_d); let k = _p.distanceTo(this.q) > PASSO || _d.angleTo(this.dq) > GIRO; for (let i = 0; i < 16 && !k; i++) k = Math.abs(e[i] - this.e[i]) > (i === 0 || i === 5 ? 0.015 * e[i] : 0);   // andando più forte il campo si allarga di un niente a ogni fotogramma: fino all'1,5% basta il margine
      if (k) { this.q.copy(_p); this.dq.copy(_d); this.e.set(e); this.scegli(cam); }
    } else if (this.q.x === 1e9) for (const f of this.F.values()) f.scrivi();
    this.conta(!schermo); this.contaVicine(!schermo);
  }
  // chi c'è: i posti di prima restano dove sono, chi se n'è andato lascia il suo all'ultimo
  elenco() {
    this.vecchia = false; this.giro = -1; this.q.x = 1e9; const n = ++this.n; for (const f of this.F.values()) f.N = [];
    for (const t of this.tiles.values()) if (t.ready && t.cars) for (const S of t.cars) for (const c of S.lontane) { c._n0 = n; if (!c._m) { _o.position.set(c[0], c._y, c[1]); _o.rotation.set(-c._p, c[2], -c._r, 'YXZ'); _o.updateMatrix(); c._m = _o.matrix.clone(); } c._f.N.push(c); }
    for (const f of this.F.values()) { const L = f.L; for (let i = 0; i < L.length; i++) if (L[i]._n0 !== n || L[i]._f !== f) { const u = L.pop(); if (i < L.length) L[i--] = u; } const gia = new Set(L); for (const c of f.N) if (!gia.has(c)) L.push(c); f.N = null; if (f.nv > L.length) f.nv = L.length; }   // (gt95) il conto di prima può essere più lungo della lista: se il primo disegno dopo è di uno specchio si leggevano auto che non ci sono più
  }
  scegli(cam) {
    this.giro = -1;
    const P = _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes, q = this.q;
    for (const f of this.F.values()) {
      const L = f.L; if (!L.length) { f.nv = 0; f.scrivi(); continue; } const g = vehLo(f.v)[0].geo; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius, alto = r < 2.7;   // quelle piccole da molto in alto non si vedono (js/quota.js)
      const vede = (c) => { if (alto && c._t.finiOff) return false; if (c._volata) return true; const x = c[0], y = c._y + 0.7, z = c[1], m = r + 0.7 + PASSO + 1.5 * GIRO * Math.hypot(x - q.x, y - q.y, z - q.z); for (let i = 0; i < 6; i++) { const n = P[i].normal; if (n.x * x + n.y * y + n.z * z + P[i].constant < -m) return false; } return true; };
      let i = 0, j = L.length - 1; for (;;) { while (i <= j && vede(L[i])) i++; while (i < j && !vede(L[j])) j--; if (i >= j) break; const c = L[i]; L[i++] = L[j]; L[j--] = c; } f.nv = i; f.scrivi();
    }
    this.vicine(P);
  }
  // sono arrivate le forme disegnate: geometrie nuove, e forse altri raggruppamenti
  rifai() { for (const f of this.F.values()) f.via(); this.F.clear(); for (const t of this.tiles.values()) for (const S of t.cars || []) this.del(S); this.vecchia = true; }
  del(S) { S.f = this.forma(S.items[0]._v); for (const c of S.lontane) { c._f = S.f; c._b.parts = [[S.f, c]]; } }
}
