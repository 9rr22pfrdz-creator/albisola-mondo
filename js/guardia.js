// La città che non si vede (gt102). Sul Mac, appena aperto il gioco, a volte restavano solo mare, lampioni, ombre e cartelli: gli shader che calcolano la luce
// (strade, palazzi, auto, persone) non erano partiti, e la scheda grafica scarta i loro disegni senza dirlo. Ricaricando la pagina andava. Qui lo si guarda:
//  - ogni programma, appena finito di compilare, si chiede una volta sola se è riuscito. Se no si butta e si rifà
//  - una sentinella: un triangolino davanti alla camera, che non colora niente, disegnato a turno coi materiali veri della città. La scheda dice se ne è arrivato
//    almeno un punto (la risposta si legge dopo, non si aspetta). Se non arriva da nessuno e da un materiale semplice sì, la luce è guasta: si rifanno
//    tessiture comuni e programmi
//  - se non basta, si ricarica la pagina: al più due volte in dieci minuti
// Che cosa è successo resta scritto (Sviluppatore, Dati e prove)
import * as THREE from 'three';
const KEY = 'albgt.disegno', OGNI = 10, PROVE = 4, TANTI = 15, PAUSA = [200, 900, 2000];
const _q = new THREE.Vector3();
export function ricarica(perche) {
  let L = []; try { L = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((t) => Date.now() - t < 6e5); } catch (e) { return false; }
  if (L.length >= 2) return false; L.push(Date.now()); try { sessionStorage.setItem(KEY, JSON.stringify(L)); } catch (e) { return false; } segna({ ricarica: perche }); location.reload(); return true;
}
function segna(o) { try { const L = JSON.parse(localStorage.getItem(KEY) || '[]'); L.push({ ...o, dopo: Math.round(performance.now() / 100) / 10, quando: new Date().toISOString().slice(0, 19) }); while (L.length > 20) L.shift(); localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) { /* memoria del sito chiusa */ } }

export class Guardia {
  // ripara(): rifà le tessiture comuni della luce; altri(): materiali vivi che possono non stare in scena
  constructor(renderer, scene, { prov, vers, ripara, altri }) {
    Object.assign(this, { R: renderer, scene, prov, vers, ripara, altri }); this.gl = renderer.getContext(); this.visti = new WeakSet(); this.rotti = new Set(); this.morti = new Set(); this.volte = new Map(); this.n = 0; this.t = this.tp = 0; this.giri = this.persi = 0; this.i = 0; this.muti = new Set(); this.giro = null; this.st = { rotti: 0, sentinella: 0, muti: 0, riparazioni: 0 };
    this.base = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false }); this.forme = new WeakMap();
    renderer.domElement.addEventListener('webglcontextrestored', () => { this.visti = new WeakSet(); this.rotti.clear(); this.morti.clear(); this.volte.clear(); this.persi = 0; this.muti.clear(); this.via(); });
  }
  // una volta per fotogramma, prima di disegnare
  passo(camera, calma) {
    if (this.gl.isContextLost()) return; this.programmi(calma ? 30 : 3); if (this.rotti.size && performance.now() > this.t) this.rifai(); if (this.morti.size && ++this.tp % 180 === 0) this.pulisci(); this.sentinella(camera, calma ? 2 : OGNI);   // un materiale di riserva col programma guasto può tornare in scena più tardi
  }
  // sta rifacendo qualcosa, o non è ancora sicura: «Gioca» aspetta (js/main.js)
  lavora() { return this.rotti.size > 0 || this.muti.size > 0 || this.giri > 0; }
  programmi(max) {
    const P = this.R.info.programs; for (let k = 0; k < P.length && max > 0; k++) {
      const p = P[this.k = ((this.k || 0) + 1) % P.length]; if (!p.program || this.visti.has(p) || !p.isReady()) continue; this.visti.add(p); max--; if (this.gl.getProgramParameter(p.program, this.gl.LINK_STATUS)) continue;
      const c = p.cacheKey, v = (this.volte.get(c) || 0) + 1; this.volte.set(c, v); this.st.rotti++;
      if (this.st.rotti <= 3) { const gl = this.gl, t = (s) => (s && gl.isShader(s) ? gl.getShaderInfoLog(s) || '' : '').slice(0, 300); segna({ programma: p.name || p.type, volta: v, errore: (gl.getProgramInfoLog(p.program) || '').slice(0, 300), vertici: t(p.vertexShader), punti: t(p.fragmentShader), insieme: P.length }); }
      if (v > PAUSA.length) { if (++this.persi === TANTI) ricarica('tanti programmi non riescono'); continue; }   // tre volte rifatto: inutile insistere. Uno strano da solo resta com'è, tanti no
      if (!this.rotti.size) this.t = performance.now() + PAUSA[v - 1]; this.rotti.add(p);
    }
  }
  // via dalla lista di three.js (nessuno lo riprende da lì) e da ogni materiale che lo teneva: al prossimo disegno si compila da capo
  rifai() {
    this.st.riparazioni++; for (const p of this.rotti) { if (!p.cacheKey.startsWith('rotto')) p.cacheKey = 'rotto' + p.id; this.morti.add(p); } this.rotti.clear(); this.pulisci(); this.vers.rifai();
  }
  pulisci() {
    const X = this.morti, U = this.R.properties, fatti = new Set();
    const uno = (m) => { if (!m || fatti.has(m)) return; fatti.add(m); if (m.facce) m.facce.forEach(uno); if (!U.has(m)) return; const q = U.get(m); if (!q.programs) return; let c = X.has(q.currentProgram); for (const [k, p] of q.programs) if (X.has(p)) { q.programs.delete(k); c = true; } if (c) { q.currentProgram = undefined; m.needsUpdate = true; } };
    this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach(uno); if (o._ombra) uno(o._ombra); }); for (const m of this.altri()) uno(m); for (const L of [this.prov.attesa, this.prov.piano, this.prov.fuori]) for (const o of L) [].concat(o.material).forEach(uno);
  }
  // ---- la sentinella
  forma(g) {
    let f = this.forme.get(g); if (f) return f; const a = g.attributes.position; f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]);
    f.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.1, -0.1, 0, 0.1, -0.1, 0, 0, 0.1, 0, 0, 0, 0]), 3)); if (g.index) f.setIndex([0, 1, 2]); else f.setDrawRange(0, 3); this.forme.set(g, f); return f;
  }
  // chi si può provare: pieno, non ritagliato, coi vertici dove dicono di stare
  scegli() {
    const V = this.prov.visti, T = this.vers.T; if (!T.size) return null; for (let k = 0; k < V.length; k++) { const c = V[this.i = (this.i + 1) % V.length], m = T.get(c.tipo), a = c.g.attributes.position; if (c.come || !m || !m.visible || m.transparent || m.alphaTest > 0 || !a.isBufferAttribute || !(a.array instanceof Float32Array) || a.itemSize !== 3) continue; const p = this.R.properties.get(m).currentProgram; if (p && p.isReady()) return [c, m, p]; } return null;
  }
  sentinella(camera, ogni) {
    if (this.giro) { this.leggi(); return; } if (++this.n < ogni || !this.gl.createQuery) return;
    this.n = 0; const s = this.controllo ? [null, this.base, null] : this.scegli(); if (!s) return; const gl = this.gl, m = s[1], o = new THREE.Mesh(s[0] ? this.forma(s[0].g) : this.forma(this.sola || (this.sola = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(12, 3)))), m), G = this.giro = { o, p: s[2], q: null, t: 0, era: null };
    o.userData.provino = true; o.frustumCulled = false; o.receiveShadow = s[0] ? s[0].rs : false; camera.updateMatrixWorld(); camera.getWorldDirection(_q); o.position.setFromMatrixPosition(camera.matrixWorld).addScaledVector(_q, 1.5); o.quaternion.setFromRotationMatrix(camera.matrixWorld);
    o.onBeforeRender = () => { if (G.q || gl.getQuery(gl.ANY_SAMPLES_PASSED, gl.CURRENT_QUERY)) return; G.era = [m.depthFunc, m.depthWrite, m.colorWrite]; m.depthFunc = THREE.AlwaysDepth; m.depthWrite = m.colorWrite = false; G.q = this.libera || gl.createQuery(); this.libera = null; gl.beginQuery(gl.ANY_SAMPLES_PASSED, G.q); };
    o.onAfterRender = () => { if (!G.era) return; gl.endQuery(gl.ANY_SAMPLES_PASSED); [m.depthFunc, m.depthWrite, m.colorWrite] = G.era; G.era = null; }; this.scene.add(o);
  }
  via() { if (this.giro) this.scene.remove(this.giro.o); this.giro = null; this.libera = null; }
  leggi() {
    const G = this.giro, gl = this.gl; if (!G.t++) this.scene.remove(G.o); if (!G.q) { this.giro = null; return; }
    if (!gl.getQueryParameter(G.q, gl.QUERY_RESULT_AVAILABLE)) { if (G.t > 90) this.giro = null; return; } const si = !!gl.getQueryParameter(G.q, gl.QUERY_RESULT); this.libera = G.q; this.giro = null; this.st.sentinella++;
    if (!G.p) { this.controllo = false; if (si) this.guasta(); this.muti.clear(); return; }   // nemmeno il materiale semplice: non è la luce
    if (si) { this.muti.clear(); this.giri = 0; return; } this.muti.add(G.p); this.st.muti++; if (this.muti.size >= Math.min(PROVE, this.quanti())) this.controllo = true;
  }
  quanti() { const S = new Set(); for (const m of this.vers.T.values()) { const p = this.R.properties.get(m).currentProgram; if (p) S.add(p); } return Math.max(2, S.size); }
  guasta() {
    segna({ guasta: 'la luce non arriva', giro: ++this.giri, errore: this.gl.getError(), programmi: this.R.info.programs.length }); if (this.giri > 2) { ricarica('la luce non arriva'); this.n = -600; return; }
    this.ripara(); for (const p of this.R.info.programs) if (p.program && !p.cacheKey.startsWith('rotto')) this.rotti.add(p); this.t = performance.now() + PAUSA[this.giri - 1];
  }
}
export const leggiGuasti = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
