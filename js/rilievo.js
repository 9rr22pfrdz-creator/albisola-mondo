// Materiali veri (gt77, prova): in un solo posto, piazza Dante, e solo da vicino, asfalto, marciapiedi, cordoli e muri prendono grana, rilievo e
// ruvidità da scansioni CC0 di Poly Haven (tools/materiali.py). Il colore resta quello del gioco. Si accende dalla modalità sviluppatore, in qualità
// Alta: finché è spento non si scarica niente e gli shader della città sono quelli di sempre. Acceso, le mesh dei riquadri attorno alla piazza
// passano a materiali gemelli con il pezzo in più; gli originali non si toccano, e spegnendo tornano al loro posto.
// Il peso è tenuto basso così: una lettura sola per punto (tinta, due pendenze e ruvidità stanno in un'immagine), che da vicino prende il posto della
// trama di prima; oltre 38 metri (60 sui muri) si torna a quella; il luccichio, solo per terra, è un conto solo per il sole e per ogni lampione vicino.
import * as THREE from 'three';

export const PIAZZA = { x: -14, z: 792, r: 95 };
const N = 4, Q = 1024;   // 0 asfalto, 1 mattoncini, 2 cemento, 3 intonaco

const PARS = `
  uniform highp sampler2DArray tRil; uniform vec4 uRil; uniform vec3 uAsf;   // uRil: centro (x, z), raggio, forza
  vec3 rilD = vec3(0.0); float rilR = 0.0, rilF = 0.0;   // quanto si piega la normale (mondo), ruvidità, peso
  float rilK(vec3 P){ return uRil.w * (1.0 - smoothstep(24.0, 38.0, length(vViewPosition))) * (1.0 - smoothstep(uRil.z - 15.0, uRil.z, distance(P.xz, uRil.xy))); }
  vec4 rilT(vec2 p, vec2 dx, vec2 dy, int m, float s){ vec4 t = textureGrad(tRil, vec3(p * s, float(m)), dx * s, dy * s); return vec4(t.r * 2.0, t.gb * 2.0 - 1.0, t.a); }
  void rilPiu(vec3 d, float r, float k){ rilD += d * k; rilR += r * k; rilF += k; }
`;
// solo per terra: sui muri intonacati il riflesso non si vede e costa
const LUCIDO = `
  // luce diretta (sole, lampioni, fari): oltre alla diffusa di sempre, il riflesso di una superficie opaca
  void RE_Direct_Rilievo( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
    RE_Direct_Lambert( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    if (rilF > 0.01) {
      vec3 h = normalize(directLight.direction + geometryViewDir); float nl = saturate(dot(geometryNormal, directLight.direction)), nh = saturate(dot(geometryNormal, h)), lh = saturate(dot(directLight.direction, h)), r = clamp(rilR / rilF, 0.2, 1.0), a = r * r, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0;
      reflectedLight.directDiffuse += directLight.color * (nl * min(rilF, 1.0) * a2 * (0.04 + 0.96 * pow(1.0 - lh, 5.0)) / (PI * d * d * max(0.1, lh * lh) * (r + 0.5) * 4.0));
    }
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Rilievo
`;
// rappezzi: rettangoli più scuri nel verso della via, col bordo di bitume; rari, uno ogni tanti metri
const ASFALTO = `
  float rilCaso(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 rilAsfalto(vec3 c, vec2 w, vec2 dx, vec2 dy, float k, float peso){
    vec4 t = rilT(w, dx, dy, 0, 0.2475); vec2 v = vec2(0.8 * w.x + 0.6 * w.y, 0.8 * w.y - 0.6 * w.x) / vec2(9.0, 5.0), id = floor(v), f = fract(v), l = vec2(0.22 + 0.24 * rilCaso(id + 3.1), 0.16 + 0.26 * rilCaso(id + 8.7)), e = l - abs(f - 0.5); e *= vec2(9.0, 5.0);
    float b = min(e.x, e.y), aa = max(length(dx), length(dy)) * 0.5 + 0.004, q = step(rilCaso(id), 0.38) * smoothstep(-aa, aa, b), o = q * (1.0 - smoothstep(0.025, 0.025 + 2.0 * aa, b)) * clamp(0.03 / aa, 0.0, 1.0);
    c = mix(c, uAsf * t.r, k) * mix(1.0, 0.8, q * k) * mix(1.0, 0.72, o * k);
    rilPiu(vec3(t.y, 0.0, t.z) * 1.5, t.a - 0.17 - 0.08 * q, k * peso); return c;
  }
`;
const LASTRICO = `
  vec3 lastricoR(vec2 w, vec2 dx, vec2 dy, float mf, float a, float d, float k, float peso){
    if (k <= 0.0) return lastrico(w, dx, dy, mf, a, d);
    int m = int(mf + 0.5); a = radians(a); if (m == 6 && d > 0.5) a += 0.7854; float c = cos(a), s = sin(a); mat2 R = mat2(c, -s, s, c); vec2 p = R * w;
    if (m == 2) { if (d < 0.66) m = 13; } else if (m == 6 || m == 8) { if (d < 0.5) m = 7; }
    else if (m == 14) { float l = fract(p.x / 11.0); m = d > 0.15 && d < 1.35 && l < 0.8 ? (d > 0.26 && d < 1.24 && l > 0.01 && l < 0.79 ? 12 : 15) : 3; }
    vec2 px = R * dx, py = R * dy; int L = m == 3 || m == 4 || m == 10 || m == 16 ? 1 : m == 9 || m == 11 || m == 17 ? 0 : m == 7 || m == 8 || m == 12 || m == 18 ? -1 : 2;
    if (L < 0) return trama(p, px, py, m);   // ciottoli, ghiaia e terra: restano come sono
    bool gira = L == 1; vec4 t = gira ? rilT(p.yx, px.yx, py.yx, 1, 0.5348) : rilT(p, px, py, L, L == 0 ? 0.2475 : 0.3333);   // i mattoncini a file dritte, di traverso alla via
    vec2 o = gira ? t.zy : t.yz; o = o * R; rilPiu(vec3(o.x, 0.0, o.y) * (L == 2 ? 2.2 : 1.7), t.a - (L == 1 ? 0.12 : L == 0 ? 0.12 : -0.12), k * peso);
    vec3 n = L == 2 ? trama(p, px, py, m) * mix(1.0, t.r, 0.8) : textureLod(tLast, vec3(0.5, 0.5, float(m)), 8.0).rgb * mix(1.1, 1.06 * t.r, 0.82);   // il colore medio di prima, con la grana vera
    return k < 1.0 ? mix(trama(p, px, py, m), n, k) : n;
  }
`;
// muri: grana dell'intonaco, macchie larghe e colature che scendono; alto: quanto si cola (sotto cornicioni e davanzali)
const MURO = `
  // entro 28 metri la grana, più in là solo le colature: da lontano si vedono quelle
  vec3 rilMuro(vec3 c, float k, float alto){
    vec2 p = vRm.xy, dx = dFdx(p), dy = dFdy(p); const float S = 0.1429; float col = smoothstep(0.42, 0.88, textureGrad(tRil, vec3(p * S + 0.37, 3.0), dx * S, dy * S).a), v = k * (1.0 - smoothstep(18.0, 28.0, length(vViewPosition))), g = 1.0;
    if (v > 0.0) { vec4 t = rilT(p, dx, dy, 3, 0.5); g = mix(1.0, t.r, 0.9 * v); rilPiu(vec3(vRm.z * t.y, t.z, vRm.w * t.y), 0.9, v); }
    return c * mix(vec3(1.0), (1.05 - 0.1 * col) * mix(vec3(1.0), vec3(0.66, 0.63, 0.58), col * alto), k) * g;
  }
`;
const cambia = (sh, L) => { for (const [a, b] of L) { const t = sh.fragmentShader.replace(a, () => b); if (t === sh.fragmentShader) console.error('rilievo: lo shader è cambiato', a.slice(0, 60)); sh.fragmentShader = t; } };
const comune = (sh, u, extra, luc = LUCIDO) => {
  Object.assign(sh.uniforms, u);
  cambia(sh, [['#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + PARS + luc + extra], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  if (rilF > 0.0) normal = normalize(normal + mat3(viewMatrix) * rilD);']]);
};
const varia = (sh) => {   // vRm: lungo il muro, quota, direzione del muro; vRk: dentro la piazza (1) o fuori (0)
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vRm; varying float vRk; uniform vec4 uRil;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec2 h = normalize(vec2(-normal.z, normal.x) + 1e-5); vRm = vec4(dot(position.xz, h), position.y, h); vRk = abs(normal.y) > 0.6 ? 0.0 : uRil.w * (1.0 - smoothstep(uRil.z - 15.0, uRil.z, distance(position.xz, uRil.xy))); }');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRm; varying float vRk;');
};
const TIPI = {
  terreno: (sh, u) => { comune(sh, u, ASFALTO + LASTRICO); cambia(sh, [
    ['vec3 asph = texture2D(tAsph, w * 0.17).rgb * 0.92;\n      #endif\n      if (a <', 'float rk = rilK(vWp); vec3 asph = vec3(0.0); if (rk < 1.0) asph = TRAMA(tAsph, 0.17).rgb * 0.92;\n      #endif\n      if (a <'],
    ['vec2 mt = matAt(vSuv); vec3 pave = lastrico(w, wdx, wdy, mt.x, mt.y, sp.g > 0.998 ? 9.0 : (sp.g - 0.5) * 2.4);', 'vec2 mt = matAt(vSuv); vec3 pave = lastricoR(w, wdx, wdy, mt.x, mt.y, sp.g > 0.998 ? 9.0 : (sp.g - 0.5) * 2.4, rk, p * (1.0 - a));'],
    ['// rappezzi e crepe larghi, a zone, che da lontano spariscono\n', '\n        if (rk > 0.0) asph = rilAsfalto(asph, w, wdx, wdy, rk, a * (1.0 - st));\n']]); },
  marciapiede: (sh, u) => { comune(sh, u, LASTRICO); cambia(sh, [['lastrico(wm, dFdx(wm), dFdy(wm), vMa.x, vMa.y, vMd);', 'lastricoR(wm, dFdx(wm), dFdy(wm), vMa.x, vMa.y, vMd, rilK(vWm), 1.0);']]); },
  facciata: (sh, u) => { comune(sh, u, MURO, ''); cambia(sh, [
    ['vec3 nGlow = vec3(0.0);', 'vec3 nGlow = vec3(0.0); float rilM = 1.0;'], ['col = mix(col, el, t.a);', 'col = mix(col, el, t.a); rilM = 1.0 - t.a;'], ['vec3 gl = mix(vec3(0.075, 0.15, 0.18)', 'rilM = 0.0; vec3 gl = mix(vec3(0.075, 0.15, 0.18)'],
    ['diffuseColor.rgb = col;', `float rk = vRk * (1.0 - smoothstep(38.0, 60.0, length(vViewPosition))) * rilM * (1.0 - clamp(bal, 0.0, 1.0)); if (rk > 0.0) {
        float fy = fract(q.y), fx = abs(fract(q.x) - 0.5), al = max(smoothstep(vTop - 1.3, vTop - 0.1, q.y), q.y > 1.0 ? (1.0 - smoothstep(0.2, 0.34, fx)) * (1.0 - smoothstep(0.02, 0.3, fy)) : 0.0);
        col = rilMuro(col, rk, 0.14 + 0.6 * al) * mix(1.0, 0.86, rk * (1.0 - smoothstep(0.0, 0.22, q.y))); }
      diffuseColor.rgb = col;`]]); varia(sh); },
  // muri dei luoghi rifatti dal vero (js/trame.js): intonaco sul colore pieno, fughe in rilievo su mattoni e tessere
  muri: (sh, u) => { comune(sh, u, MURO, ''); cambia(sh, [['if (vTr > 0.5) diffuseColor.rgb = trama(diffuseColor.rgb, trL);', `if (vTr > 0.5) diffuseColor.rgb = trama(diffuseColor.rgb, trL);
  { float rk = vRk * (1.0 - smoothstep(38.0, 60.0, length(vViewPosition))); if (rk > 0.0) { if (vTr < 0.5) { rk *= smoothstep(0.05, 0.16, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))); if (rk > 0.0) diffuseColor.rgb = rilMuro(diffuseColor.rgb, rk, 0.2); }
      else if (vTr < 1.5 || (vTr > 5.5 && vTr < 6.5)) { vec2 h = vRm.zw, p = vRm.xy, r = p / (vTr < 1.5 ? vec2(0.26, 0.075) : vec2(0.075, 0.24)), aa = fwidth(r); if (vTr < 1.5) r.x += 0.5 * mod(floor(r.y), 2.0); else r.y += 0.5 * mod(floor(r.x), 2.0) + 0.3 * th(vec2(floor(r.x), 2.0));
        vec2 f = fract(r), id = floor(r), z = vTr < 1.5 ? vec2(0.06, 0.18) : vec2(0.18, 0.06), o = smoothstep(vec2(0.0), z + aa, vec2(1.0) - f) - smoothstep(vec2(0.0), z + aa, f); o = -0.7 * o + 0.12 * (vec2(th(id + 1.7), th(id + 5.3)) - 0.5);   // i bordi scendono verso la fuga, e ogni pezzo sta un po' storto
        rilPiu(vec3(h.x * o.x, o.y, h.y * o.x), vTr < 1.5 ? 0.62 : 0.3, rk * (1.0 - smoothstep(0.3, 1.1, max(aa.x, aa.y)))); } } }`]]); varia(sh); },
};

export class Rilievo {
  constructor(G) { this.G = G; this.on = false; this.pronto = false; this.no = ''; this.U = null; this.V = new Map(); this.S = new Map(); this.t = 0; }
  puo() { return this.G.OPT().q === 'high'; }
  // vero o falso se è riuscito; si può richiamare
  async accendi() {
    if (!this.puo()) return false; this.on = true; if (this.pronto) { this.passo(9); return true; }
    try {
      this.carico = this.carico || this.carica(); await this.carico; this.pronto = true; this.passo(9); return true;
    } catch (e) { console.warn('materiali', e); this.carico = null; this.on = false; return false; }
  }
  async carica() {
    const A = new Uint8Array(Q * Q * 4 * N), cv = document.createElement('canvas'); cv.width = cv.height = Q * 2; const g = cv.getContext('2d', { willReadFrequently: true }), v = import.meta.url.split('?')[1] || '';
    for (let n = 0; n < N; n++) {
      const r = await fetch(`data/materiali/${n}.webp?${v}`); if (!r.ok) throw new Error('manca ' + n); const im = await createImageBitmap(await r.blob()); g.drawImage(im, 0, 0); im.close();
      for (let k = 0; k < 4; k++) { const D = g.getImageData((k & 1) * Q, (k >> 1) * Q, Q, Q).data; for (let i = 0, o = n * Q * Q * 4 + k; i < D.length; i += 4, o += 4) A[o] = D[i]; await new Promise((ok) => setTimeout(ok, 0)); }
    }
    cv.width = cv.height = 0; const t = new THREE.DataArrayTexture(A, Q, Q, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; };   // in memoria resta solo la copia della scheda
    this.U = { tRil: { value: t }, uRil: { value: new THREE.Vector4(PIAZZA.x, PIAZZA.z, PIAZZA.r, 1) }, uAsf: { value: this.media(this.G.world.M.deckAsph.map.image) } };
    if (!this.guarda) { this.guarda = true; this.G.renderer.domElement.addEventListener('webglcontextrestored', () => { const on = this.on; this.spegni(); for (const m of this.V.values()) m.dispose(); this.V.clear(); this.pronto = false; this.carico = null; if (on) this.accendi(); }); }   // la scheda ha perso tutto (telefono in secondo piano): si riprendono i file
    const M = this.G.world.M; for (const [m, k] of [[M.marciapiede, 'marciapiede'], [M.facade, 'facciata'], [M.vcolDS, 'muri']]) this.V.set(m, this.gemello(m, k));
  }
  media(im) {   // colore medio (lineare) dell'asfalto di sempre
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 64, 64); const D = g.getImageData(0, 0, 64, 64).data, s = [0, 0, 0]; for (let i = 0; i < D.length; i += 4) for (let e = 0; e < 3; e++) s[e] += ((D[i + e] / 255) ** 2.2) * 0.92; return new THREE.Vector3(...s.map((v) => v / 4096));
  }
  gemello(m, k) {
    const c = m.clone(), chiave = 'ril-' + k; c.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); TIPI[k](sh, this.U); }; c.customProgramCacheKey = () => chiave; c.vero = m; return c;
  }
  // mezza volta al secondo: i riquadri attorno alla piazza che si sono caricati passano ai gemelli, a shader già pronti
  passo(dt) {
    if (!this.on || !this.pronto || (this.t += dt) < 0.5) return; this.t = 0; if (!this.puo()) { this.spegni(); return; } const G = this.G, W = G.world, R = PIAZZA.r, C = G.camera.position; if (Math.hypot(C.x - PIAZZA.x, C.z - PIAZZA.z) > R + 260) return;
    const L = []; for (const t of W.tiles.values()) {
      if (!t.ready || !t.group || !t.d && !t.tmat) continue; const x = W.x0 + t.i * W.TILE, z = W.z0 + t.j * W.TILE; if (x > PIAZZA.x + R || x + W.TILE < PIAZZA.x - R || z > PIAZZA.z + R || z + W.TILE < PIAZZA.z - R) continue;
      if (t.tmat && !this.V.has(t.tmat)) { const m = this.gemello(t.tmat, 'terreno'), b = t.tmat; this.V.set(b, m); b.addEventListener('dispose', () => { this.V.delete(b); m.dispose(); }); }
      t.group.traverse((o) => { const m = o.isMesh && this.V.get(o.material); if (m && !this.S.has(o)) L.push([o, m, t]); });
    }
    for (const [o, q] of this.S) if (W.tiles.get(q.t.k) !== q.t) this.S.delete(o);   // riquadri scaricati
    if (!L.length || this.compila) return; const S = new THREE.Scene(); for (const [o, m] of L) { const p = new THREE.Mesh(o.geometry, m); p.receiveShadow = o.receiveShadow; S.add(p); }
    this.compila = true; const via = () => { this.compila = false; if (!this.on) return; for (const [o, m, t] of L) if (o.material === m.vero && W.tiles.get(t.k) === t) { o.material = m; this.S.set(o, { m, t }); } G.ST.ridisegna = true; }; G.renderer.compileAsync(S, G.camera, G.scene).then(via, via);
  }
  posati() { return this.pronto && !this.compila && this.S.size > 0; }
  spegni() { this.on = false; for (const [o, q] of this.S) if (o.material === q.m) o.material = q.m.vero; this.S.clear(); this.G.ST.ridisegna = true; }
}
