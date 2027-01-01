// Prova generale (gt67). Uno shader compilato non basta: sul Mac la scheda grafica prepara la sua combinazione (programma, disposizione dei
// vertici, sfumatura) solo al primo disegno vero, e se quel disegno è la polvere del primo urto o la prima galleria il gioco si ferma lì.
// Qui di ogni combinazione si fa un provino, un triangolo senza area con gli stessi materiali e gli stessi attributi, e sulla schermata
// d'inizio si disegnano tutti una volta, pochi per fotogramma. Non si vede niente. Valgono anche per l'ombra.
import * as THREE from 'three';

const VUOTO = 4, forma = (a) => (a.array || a.data.array).constructor.name + a.itemSize + (a.normalized ? 'n' : '') + (a.isInstancedBufferAttribute || (a.data && a.data.isInstancedInterleavedBuffer) ? 'i' : '') + (a.data ? 's' + a.data.stride + 'o' + a.offset : '') + (a.gpuType === THREE.IntType ? 'I' : '');
const VISTE = new WeakMap(), disposizione = (g) => { let s = VISTE.get(g); if (s === undefined) { s = ''; for (const k of Object.keys(g.attributes).sort()) s += k + forma(g.attributes[k]) + ','; VISTE.set(g, s); } return s; };
function geoFinta(g) {
  const r = g.isInstancedBufferGeometry ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), D = new Map(); if (r.isInstancedBufferGeometry) r.instanceCount = 1;
  for (const k in g.attributes) {
    const a = g.attributes[k]; let b;
    if (a.isInterleavedBufferAttribute) { let d = D.get(a.data); if (!d) { const T = a.data.array.constructor, x = new T(a.data.stride * VUOTO); d = a.data.isInstancedInterleavedBuffer ? new THREE.InstancedInterleavedBuffer(x, a.data.stride) : new THREE.InterleavedBuffer(x, a.data.stride); D.set(a.data, d); } b = new THREE.InterleavedBufferAttribute(d, a.itemSize, a.offset, a.normalized); }
    else { const x = new a.array.constructor(a.itemSize * VUOTO); b = a.isInstancedBufferAttribute ? new THREE.InstancedBufferAttribute(x, a.itemSize, a.normalized) : new THREE.BufferAttribute(x, a.itemSize, a.normalized); b.gpuType = a.gpuType; }
    r.setAttribute(k, b);
  }
  if (g.index) r.setIndex([0, 1, 2]); else r.setDrawRange(0, 3); return r;
}
// un oggetto finto con gli attributi scritti in breve ('color:u3n position:f3': tipo f u b h s, quanti, n = normalizzato; tre byte vanno a passo di quattro, come in js/solida.js); ombra: 'r' la riceve, 'c' la fa
const TIPI = { f: Float32Array, u: Uint8Array, b: Int8Array, h: Uint16Array, s: Int16Array };
const vetri = (g, m) => { const b = new THREE.BatchedMesh(1, VUOTO, 0, m), q = g.clone(); q.setIndex(null); q.setDrawRange(0, Infinity); b.addInstance(b.addGeometry(q)); q.dispose(); b.perObjectFrustumCulled = b.sortObjects = false; return b; };
export function campione(m, attr, ombra = '', ist = 0) {
  const g = new THREE.BufferGeometry(); for (const x of attr.split(' ')) { const [n, t] = x.split(':'), k = +t[1]; if (t === 'b3n' || t === 'u3n') { g.setAttribute(n, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new TIPI[t[0]](4 * VUOTO), 4), 3, 0, true)); continue; } g.setAttribute(n, new THREE.BufferAttribute(new TIPI[t[0]](k * VUOTO), k, t[2] === 'n')); }
  const o = ist === 3 ? vetri(g, m) : ist ? new THREE.InstancedMesh(g, m, 1) : new THREE.Mesh(g, m); if (ist === 2) o.setColorAt(0, new THREE.Color(1, 1, 1)); o.receiveShadow = ombra.includes('r'); o.castShadow = ombra.includes('c'); return o;
}
// che tipo di materiale è: due materiali con lo stesso tipo usano lo stesso programma
export const tipoDi = (m) => { const pk = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; return m.isShaderMaterial ? m.id : m.type + m.side + m.transparent + m.vertexColors + !!m.map + !!m.normalMap + !!m.emissiveMap + !!m.alphaMap + !!m.envMap + m.fog + m.toneMapped + m.flatShading + (m.clearcoat > 0) + m.alphaTest + m.blending + m.forceSinglePass + (/^(on|function|\()/.test(pk) && pk.length > 60 ? m.id : pk); };
// un provino: la forma finta g col materiale M, disegnato come l'originale (B gruppo, I istanze, IC istanze colorate, P punti, L linea, S figurina)
function fai(g, M, tipo, rs) {
  const p = tipo === 'B' ? vetri(g, M) : tipo[0] === 'I' ? new THREE.InstancedMesh(g, M, 1) : tipo === 'P' ? new THREE.Points(g, M) : tipo === 'L' ? new THREE.Line(g, M) : tipo === 'S' ? new THREE.Sprite(M) : new THREE.Mesh(g, M);
  if (tipo === 'IC') p.setColorAt(0, new THREE.Color(1, 1, 1)); p.receiveShadow = rs; p.frustumCulled = false; p.position.set(0, -9e4, 0); p.updateMatrix(); p.matrixAutoUpdate = false; p.matrixWorldNeedsUpdate = true; p.userData.provino = true; return p;
}
export class Provini {
  // visti (gt99): tutte le combinazioni incontrate, per prepararle anche nelle altre versioni di luce (js/versioni.js); piano: provini che possono aspettare
  constructor(scene) { this.visti = []; this.piano = []; this.conto = 0; this.scene = scene; this.fatti = new Set(); this.viste = new Set(); this.attesa = []; this.fuori = []; this.geo = new Map(); this.n = 0; }
  // raccoglie quello che c'è sotto un oggetto (la scena, un'auto ammaccata, un campionario): solo le combinazioni mai viste
  // con `al` si prende la forma dell'oggetto e il materiale dato (la carrozzeria bruciata: stessi pezzi, altra vernice)
  raccogli(radice, al = null, fatti = this.fatti) {
    const nuovi = []; radice.traverse((o) => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || o.userData.provino || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return; const L = disposizione(o.geometry), ist = o.isBatchedMesh ? 'B' : o.isInstancedMesh ? (o.instanceColor ? 'IC' : 'I') : '';
      for (const m of [].concat(al || o.material)) {
        if (!m || (!m.visible && m.blending !== THREE.AdditiveBlending)) continue; const tipo = tipoDi(m), come = ist || (o.isPoints ? 'P' : o.isLine ? 'L' : o.isSprite ? 'S' : '');
        const k = [tipo, L, ist, o.receiveShadow, o.castShadow && (o.customDepthMaterial ? o.customDepthMaterial.id : 1), o.isPoints ? 'P' : o.isLine ? 'L' : o.isSprite ? 'S' : ''].join('|'); if (fatti.has(k)) continue; fatti.add(k);
        let g = this.geo.get(L); if (!g) this.geo.set(L, g = geoFinta(o.geometry));
        // un materiale spento (le luci, di giorno) si prova con un suo doppione acceso: stesse proprietà, stesso programma, e l'originale resta spento
        const M = m.visible ? m : Object.create(m, { visible: { value: true, writable: true } });
        const p = fai(g, M, come, o.receiveShadow); p.castShadow = o.castShadow; if (o.customDepthMaterial) p.customDepthMaterial = o.customDepthMaterial; nuovi.push(p);
        if (m.isMeshLambertMaterial && fatti === this.fatti) { const q = tipo + '|' + L + come + o.receiveShadow; if (!this.visti.some((c) => c.q === q)) this.visti.push({ q, tipo, g, come, rs: o.receiveShadow, v: 0 }); }
      }
    }); return nuovi;
  }
  // compila (in parallelo, dove il driver può) e mette in fila per il disegno
  prepara(renderer, camera, nuovi) {
    if (nuovi.length) this.compila(renderer, camera, nuovi, () => this.attesa.push(...nuovi));
  }
  compila(renderer, camera, L, poi) { const W = new THREE.Scene(), via = () => { for (const p of L) W.remove(p); poi(); }; for (const p of L) W.add(p); renderer.compileAsync(W, camera, this.scene).then(via, via); }
  // tutto quello che c'è in scena, un figlio per tappa
  *giro(renderer, camera) { for (const c of this.scene.children.slice()) { const n = this.raccogli(c); if (!n.length) { yield; continue; } for (let i = 0; i < n.length; i += 4) { this.prepara(renderer, camera, n.slice(i, i + 4)); yield; } } }
  // gli stessi materiali per un'altra tela (il cubo della vista dalle finestre: altra uscita dei colori, altri shader), solo compilati, uno per tappa
  // altri: campioni di quello che in scena non c'è ancora
  *vista(renderer, camera, tela, altri = []) {
    for (const c of this.scene.children.concat(altri)) {
      const n = this.raccogli(c, null, this.viste); for (const p of n) { const W = new THREE.Scene(), prima = renderer.getRenderTarget(); W.add(p); try { renderer.setRenderTarget(tela); renderer.compile(W, camera, this.scene); } finally { renderer.setRenderTarget(prima); } if (p.isInstancedMesh) p.dispose(); yield; }
      yield;
    }
  }
  // prima di disegnare un fotogramma: fuori quelli già disegnati, dentro altri n
  passo(n) {
    for (const p of this.fuori) { this.scene.remove(p); if (p.userData.aspetta) { this.piano.push(p); continue; } if (p.isInstancedMesh || p.isBatchedMesh) p.dispose(); } this.fuori.length = 0;
    const metti = (p) => { this.scene.add(p); this.fuori.push(p); this.n++; }, k = n; while (n-- > 0 && this.attesa.length) metti(this.attesa.shift());
    // quelli per un'altra ora del giorno: tutti in fila sulla schermata d'inizio, in partita uno ogni tanto (o subito, se quell'ora è arrivata)
    // a tempo e non a fotogrammi: a un gioco lento la notte arriverebbe tardi
    const ora = performance.now(), q = k > 1 ? k : Math.min(this.fretta ? 8 : 3, Math.floor((ora - this.conto) / (this.fretta ? 33 : 200))); if (!this.piano.length) this.conto = ora; else if (q > 0 && (this.fretta || !this.fuori.length)) { this.conto = ora; for (let i = 0; i < q && this.piano.length; i++) metti(this.piano.shift()); }
  }
  // (gt99) la combinazione c col materiale m vestito per un'altra ora: un doppione con le stesse proprietà e altri `defines`. fatto: dopo che è stato disegnato
  doppione(c, m, defines, fatto) {
    const M = Object.create(m, { visible: { value: true, writable: true }, defines: { value: defines, writable: true } }), p = fai(c.g, M, c.come, c.rs); p.userData.aspetta = true; p.onAfterRender = () => { if (p.userData.aspetta) { p.userData.aspetta = false; fatto(); } }; return p;   // dentro un negozio la città non si disegna: resta in fila
  }
}
// (gt74) un gruppo che sta per entrare in scena: se ha combinazioni mai viste si compilano subito in parallelo e intanto chi chiama aspetta `pronto`; se no torna null
export function provaGruppo(P, renderer, camera, G) {
  // G può essere anche un elenco di coppie [oggetto, materiale che sta per prendere]
  const n = Array.isArray(G) ? G.flatMap(([o, m]) => P.raccogli(o, m)) : P.raccogli(G); if (!n.length) return null; const W = new THREE.Scene(), s = { pronto: false, n: n.length }, via = () => { for (const p of n) { W.remove(p); P.attesa.push(p); } }; let q = n.length;
  for (const p of n) { p.userData.aspetta = true; p.onAfterRender = () => { if (!p.userData.aspetta) return; p.userData.aspetta = false; if (--q === 0) s.pronto = true; }; }   // (gt99) pronto quando è stato anche disegnato: la combinazione nasce lì, una per fotogramma
  W.add(...n); renderer.compileAsync(W, camera, P.scene).then(via, via); return s;
}
