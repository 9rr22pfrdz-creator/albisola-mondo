// Un'auto in un corpo solo (gt74). Un'auto smossa o ammaccata è fatta di una ventina di pezzi (scocca, portiere, cofano, ruote, pinze, vetri
// dei fari): disegnati uno per uno, e un'altra volta per l'ombra, in un parcheggio dove se ne tamponano dieci erano metà di tutti i disegni. Qui
// i pezzi fermi stanno in una geometria sola: un disegno per la carrozzeria, uno per l'ombra e pochi per vetri e fari.
// I pezzi veri restano al loro posto, nascosti (userData.unito), e chi ci lavora sopra (js/damage.js, js/board.js, js/tunelook.js) non se ne
// accorge: a ogni fotogramma si guarda chi si è mosso o è cambiato, quello esce e si disegna da sé. Quando sta di nuovo fermo rientra al suo posto;
// se è cambiato di forma si rifà tutto il corpo, a tappe. L'immagine è la stessa: ogni vertice porta con sé dov'era nel suo pezzo (attributo suo),
// perché polvere, crepe e prismi dei fanali si disegnano su quello (js/models.js).
import * as THREE from 'three';
import { FACCE } from './models.js?v=gt102';
import { quota, speso } from './lavori.js?v=gt102';

const FERMO = 36, QUIETO = 40, TAPPA = 2500;   // fotogrammi senza muoversi prima di rientrare, e senza cambiamenti prima di rifare il corpo
const VIVI = new Set();   // riferimenti deboli: un'auto buttata via se ne va da sola
const CODA = [];          // corpi da fare, uno per volta
export const CARICA = { f: null };   // f(nome, attributo): chi lo porta in anticipo alla scheda grafica (js/scalda.js; lo dice js/main.js)
const _n = new THREE.Matrix3(), _s = new THREE.Sphere();
let PRIMO = new Int32Array(0), ID = new Uint32Array(0);   // vettori di lavoro: se ne fa uno per volta
const massimo = (V) => { let m = 0; for (let i = 0; i < V.length; i++) if (V[i] > m) m = V[i]; return m; };
const lambert = (m) => m.isMeshLambertMaterial && !m.transparent && !m.map && !m.vertexColors;
const versioni = (g) => { let v = 0; for (const k in g.attributes) v += g.attributes[k].version; return v; };
const uguali = (a, b) => { for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) return false; return true; };

export class Corpo {
  // G: il gruppo dell'auto; vernice: il suo materiale
  constructor(G, vernice) { if (G.corpo) G.corpo.via(); this.G = G; this.vernice = vernice; this.P = []; this.N = []; this.quieto = 1; this.inFila = false; this.nuovo = null; this.t = VIVI.size * 7; G.corpo = this; VIVI.add(new WeakRef(this)); }
  buono(m) {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.isBatchedMesh || m.userData.fx || m.receiveShadow || !m.geometry.attributes.normal) return false;
    for (const q of [].concat(m.material)) if (q !== this.vernice && !FACCE.has(q) && !q.userData.lente && !lambert(q)) return false; return true;
  }
  // i pezzi che si vedono e che possono stare nel corpo
  pezzi() { const L = [], giu = (o) => { for (const c of o.children) { if (c.userData.unito ? false : !c.visible) continue; if (this.buono(c)) L.push(c); giu(c); } }; giu(this.G); return L; }
  // un nodo dell'auto: dov'era all'ultimo sguardo e da quanti fotogrammi sta fermo
  nodo(o) { let n = this.N.find((q) => q.o === o); if (!n) this.N.push(n = { o, p: null, d: new Float64Array(10), t: 0 }); return n; }
  segui() { for (const m of this.pezzi()) for (let o = m; o !== this.G; o = o.parent) this.nodo(o); }
  *fai() {
    const L = this.pezzi(); if (L.length < 2) return; const G = this.G, P = [], sez = new Map(), quanti = (g) => (g.index || g.attributes.position).count; let nv = 0, ni = 0, colpo = false, i0 = 0;
    { const n = L.reduce((q, m) => q + quanti(m.geometry), 0); if (ID.length < n) ID = new Uint32Array(n); }
    for (const m of L) {   // quali vertici servono: quelli uguali si contano una volta, come nella geometria intera da cui il pezzo viene
      const g = m.geometry, A = g.attributes, I = g.index ? g.index.array : null, n = quanti(g), V = I || g.userData.v || null, da = [], id = ID.subarray(i0, i0 += n), T = [A.position, A.normal, A.color, A.pm, A.colpo].filter(Boolean).map((a) => [a.array, a.itemSize]);
      const e = { m, g, v: versioni(g), mat: [].concat(m.material), ombra: m.castShadow, nodi: [], n0: nv, da, r: [], dentro: false, via: false }; if (A.colpo) colpo = true;
      for (let o = m; o !== G; o = o.parent) { if (!o) { this.quieto = 1; return; } const q = this.nodo(o); q.p = o.parent; e.nodi.push(q); }   // (gt101) staccato fra una tappa e l'altra: si ricomincia quando l'auto è di nuovo ferma
      if (V) { const N = 1 + massimo(V); if (PRIMO.length < N) PRIMO = new Int32Array(N); PRIMO.fill(-1, 0, N); }
      const diverso = (a, b) => { for (const [X, z] of T) for (let k = 0; k < z; k++) if (X[a * z + k] !== X[b * z + k]) return true; return false; };
      for (let k = 0; k < n; k++) { if (k % TAPPA === TAPPA - 1) yield; const s = I ? I[k] : k, q = V ? PRIMO[V[k]] : -1; if (q >= 0 && (I || !diverso(da[q], s))) { id[k] = q; continue; } if (V) PRIMO[V[k]] = da.length; id[k] = da.length; da.push(s); }
      yield;
      nv += da.length; for (const q of g.groups.length && Array.isArray(m.material) ? g.groups : [{ start: 0, count: n, materialIndex: 0 }]) {
        const mt = e.mat[q.materialIndex], c = Math.min(q.count, n - q.start); if (!mt || c <= 0) continue;
        const metti = (w, giro) => { const k = w + '|' + mt.id; let S = sez.get(k); if (!S) sez.set(k, S = { w, mt, n: 0, L: [] }); S.L.push([e, id, q.start, c, giro]); S.n += c; ni += c; };
        // in fila: vernice senza ombra, vernice, altri che fanno ombra, il loro rovescio, altri senza. La carrozzeria è un tratto, la sua ombra un altro
        const b = mt === this.vernice; metti(b ? (e.ombra ? 1 : 0) : e.ombra ? 2 : 4, false); if (e.ombra && !b && mt.side === THREE.DoubleSide) metti(3, true);   // l'ombra si disegna dal rovescio: chi ha due facce si mette due volte
      }
      P.push(e);
    }
    const C = { P, sfera: new THREE.Sphere().makeEmpty() }, F = Float32Array;
    for (const [k, T, n] of [['pos', F, nv * 3], ['nor', F, nv * 3], ['col', F, nv * 3], ['pm', F, nv], ['buio', F, nv], ['suo', Int16Array, nv * 4], ['colpo', F, colpo ? nv * 4 : 0], ['I', nv > 65534 ? Uint32Array : Uint16Array, ni]]) { yield; C[k] = n ? new T(n) : null; }
    for (const e of P) { this.posa(C, e); for (let k = 0; k < e.da.length; k += TAPPA) { this.scrivi(C, e, true, k, k + TAPPA); if (e.da.length > 800) yield; } }
    let i = 0; const S = [...sez.values()].sort((a, b) => a.w - b.w), al = [0, 0, 0, 0, 0], T = [], M = [];
    for (const q of S) { const da = i; for (const [e, id, a, c, giro] of q.L) { const o = e.n0; e.r.push([i, c]); for (let k = 0; k < c; k++) C.I[i + k] = o + id[a + (giro ? k - k % 3 + 2 - k % 3 : k)]; i += c; if (c > TAPPA) yield; } al[q.w] += i - da; if (q.w === 2 || q.w === 4) for (const mt of FACCE.get(q.mt) || [q.mt]) { T.push([da, i - da, M.length]); M.push(mt); } yield; }
    // dopo i vetri quelli dei fari, come nell'auto a pezzi
    T.sort((a, b) => !!M[a[2]].userData.lente - !!M[b[2]].userData.lente);
    const g = new THREE.BufferGeometry(), at = (k, a, z) => g.setAttribute(k, new THREE.BufferAttribute(a, z)); at('position', C.pos, 3); at('normal', C.nor, 3); at('color', C.col, 3); at('pm', C.pm, 1); at('buio', C.buio, 1); at('suo', C.suo, 4); if (colpo) at('colpo', C.colpo, 4);
    g.setIndex(new THREE.BufferAttribute(C.I, 1)); g.boundingSphere = C.sfera; C.I0 = C.I.slice(); C.g = g;
    const tinta = al[0] + al[1], o0 = al[0], on = al[1] + al[2] + al[3], a = C.a = new THREE.Mesh(g, this.vernice); a.name = 'corpo'; g.setDrawRange(0, tinta); a.visible = tinta + on > 0;   // bruciata: niente vernice, ma l'ombra la fa sempre lui
    if (on) { a.castShadow = true; a.onBeforeShadow = () => { g.drawRange.start = o0; g.drawRange.count = on; }; a.onAfterShadow = () => { g.drawRange.start = 0; g.drawRange.count = tinta; }; }
    a.onBeforeRender = () => { g.drawRange.start = 0; g.drawRange.count = tinta; };   // (gt94) qualunque cosa abbia fatto il giro delle ombre, nel disegno vero si parte sempre dal tratto della vernice
    C.b = null; if (T.length) { const h = new THREE.BufferGeometry(); h.attributes = g.attributes; h.index = g.index; h.boundingSphere = C.sfera; for (const t of T) h.addGroup(...t); C.b = new THREE.Mesh(h, M); C.b.name = 'corpo, vetri'; }
    for (const o of [a, C.b]) if (o) { o.renderOrder = 4; o.userData.fx = true; }
    this.nuovo = C; C.manca = 0; C.attesa = 90; if (CARICA.f) for (const k in g.attributes) { C.manca++; g.attributes[k].onUpload(() => { C.manca--; }); CARICA.f(k, g.attributes[k]); }   // un vettore per fotogramma: tutti insieme sarebbero un megabyte e mezzo
  }
  // dov'è adesso un pezzo rispetto all'auto
  posa(C, e) { const T = e.T = new THREE.Matrix4(); for (const q of e.nodi) { q.o.updateMatrix(); T.premultiply(q.o.matrix); } if (!e.g.boundingSphere) e.g.computeBoundingSphere(); C.sfera.union(_s.copy(e.g.boundingSphere).applyMatrix4(T)); }
  // i suoi vertici, da k0 a k1, al loro posto nel corpo. tutto: anche quello che non cambia quando si muove
  scrivi(C, e, tutto, k0 = 0, k1 = 1e9) {
    _n.getNormalMatrix(e.T);
    const t = e.T.elements, u = _n.elements, A = e.g.attributes, p = A.position.array, n = A.normal.array, c = A.color && A.color.array, pm = A.pm && A.pm.array, b = A.buio && A.buio.array, K = A.colpo && A.colpo.array, D = e.da, n1 = Math.min(k1, D.length), R = Math.round;
    for (let k = k0, o = e.n0 + k0; k < n1; k++, o++) {
      const s = D[k], x = p[s * 3], y = p[s * 3 + 1], z = p[s * 3 + 2], a = n[s * 3], f = n[s * 3 + 1], h = n[s * 3 + 2], i = o * 3, j = o * 4;
      C.pos[i] = t[0] * x + t[4] * y + t[8] * z + t[12]; C.pos[i + 1] = t[1] * x + t[5] * y + t[9] * z + t[13]; C.pos[i + 2] = t[2] * x + t[6] * y + t[10] * z + t[14];
      C.nor[i] = u[0] * a + u[3] * f + u[6] * h; C.nor[i + 1] = u[1] * a + u[4] * f + u[7] * h; C.nor[i + 2] = u[2] * a + u[5] * f + u[8] * h; if (!tutto) continue;
      if (c) { C.col[i] = c[s * 3]; C.col[i + 1] = c[s * 3 + 1]; C.col[i + 2] = c[s * 3 + 2]; } if (pm) C.pm[o] = pm[s]; if (b) C.buio[o] = b[s];
      C.suo[j] = R(x * 3200); C.suo[j + 1] = R(y * 3200); C.suo[j + 2] = R(z * 3200); C.suo[j + 3] = 3000 + R(f * 1000);
      if (C.colpo) { if (K) for (let q = 0; q < 4; q++) C.colpo[j + q] = K[s * 4 + q]; else C.colpo[j + 3] = 1; }
    }
  }
  // lo stesso pezzo di prima, attaccato allo stesso posto
  sano(e) {
    if (e.m.geometry !== e.g || e.m.castShadow !== e.ombra || versioni(e.g) !== e.v) return false; const M = e.m.material; if (Array.isArray(M) ? M.length !== e.mat.length || !uguali(M, e.mat) : M !== e.mat[0]) return false;
    for (const q of e.nodi) if (q.o.parent !== q.p) return false; return true;
  }
  fermo(e) { for (const q of e.nodi) if (q.t < FERMO) return false; return true; }
  entra(e) { e.dentro = true; e.m.visible = false; e.m.userData.unito = true; }
  esce(e) { e.dentro = false; e.m.visible = true; e.m.userData.unito = false; }
  vuota(C, e, si) { const I = C.g.index; for (const [a, n] of e.r) { if (si) I.array.set(C.I0.subarray(a, a + n), a); else I.array.fill(0, a, a + n); I.addUpdateRange(a, n); } I.needsUpdate = true; }
  rientra(e) {
    const C = this.C; this.posa(C, e); this.scrivi(C, e, false); for (const k of ['position', 'normal']) { const a = C.g.attributes[k]; a.addUpdateRange(e.n0 * 3, e.da.length * 3); a.needsUpdate = true; } this.vuota(C, e, true); this.entra(e);
  }
  // il corpo appena fatto prende il posto di quello di prima. Chi intanto si è mosso o è cambiato resta fuori
  scambia() {
    const C = this.nuovo; this.nuovo = null; this.sciogli(); this.C = C; this.P = C.P; { const S = new Set(this.P.flatMap((e) => e.nodi)); this.N = this.N.filter((q) => S.has(q)); } this.G.add(C.a); if (C.b) this.G.add(C.b); const T = new THREE.Matrix4();
    for (const e of this.P) { if (!this.sano(e)) { e.via = true; this.quieto = 1; } T.identity(); for (const q of e.nodi) { q.o.updateMatrix(); T.premultiply(q.o.matrix); } if (!e.via && this.fermo(e) && uguali(T.elements, e.T.elements)) this.entra(e); else this.vuota(C, e, false); }
  }
  sciogli() { const C = this.C; for (const e of this.P) if (e.dentro) this.esce(e); this.P = []; if (!C) return; for (const o of [C.a, C.b]) if (o) { if (o.parent) o.parent.remove(o); o.geometry.dispose(); } this.C = null; }
  // via tutto: l'auto non è più in scena, o la si sta vestendo (js/tunelook.js)
  via() { this.sciogli(); if (this.nuovo) this.nuovo = null; this.quieto = 1; }
  passo() {
    for (const q of this.N) {
      const o = q.o, a = o.position, r = o.quaternion, s = o.scale, d = q.d; q.t++;
      if (d[0] !== a.x || d[1] !== a.y || d[2] !== a.z || d[3] !== r.x || d[4] !== r.y || d[5] !== r.z || d[6] !== r.w || d[7] !== s.x) { d[0] = a.x; d[1] = a.y; d[2] = a.z; d[3] = r.x; d[4] = r.y; d[5] = r.z; d[6] = r.w; d[7] = s.x; q.t = 0; }
      if (!o.visible && !o.userData.unito) q.t = 0;
    }
    let cambi = 0;
    for (const e of this.P) {
      if (e.via) continue; if (!this.sano(e)) { e.via = true; cambi++; if (e.dentro) { this.esce(e); this.vuota(this.C, e, false); } continue; }
      if (e.dentro) { if (e.m.visible || e.nodi.some((q) => !q.t)) { this.esce(e); this.vuota(this.C, e, false); } } else if (this.fermo(e)) this.rientra(e);
    }
    if (this.nuovo) { if (!this.nuovo.manca || !--this.nuovo.attesa) this.scambia(); return; }
    if (cambi) this.quieto = 1; else if (this.quieto && !this.inFila && ++this.quieto === 3) this.segui(); else if (this.quieto > QUIETO) { this.quieto = 0; const S = new Set(this.P.map((e) => (e.via ? null : e.m))); if (S.has(null) || this.pezzi().some((m) => !S.has(m))) { this.inFila = true; CODA.push(this); } }
    if (!this.quieto && !(++this.t % 64) && !this.inFila) { const S = new Set(this.P.map((e) => e.m)); if (this.pezzi().some((m) => !S.has(m))) this.quieto = 1; }   // un pezzo montato dopo
  }
}
// una volta per fotogramma, prima di disegnare: chi entra e chi esce, e una tappa del corpo da rifare (di più, se c'è tempo)
let IT = null;
export function passoCorpi() {
  for (const r of VIVI) { const c = r.deref(); if (!c || c.G.corpo !== c) VIVI.delete(r); else if (c.G.parent) c.passo(); else if (c.C || c.nuovo) c.via(); }
  if (!IT && !CODA.length) return; const t0 = performance.now(), ms = quota(0.08, 0.5, 2);
  do { if (!IT) { const c = CODA.shift(); if (!c) break; IT = { c, g: c.fai() }; } if (IT.g.next().done) { IT.c.inFila = false; IT = null; } } while (performance.now() - t0 < ms);
  speso(performance.now() - t0);
}
