// Camera oscura della modalità foto (gt71). Lo sfocato è quello di un obiettivo vero: la stessa scena, ferma, si disegna molte volte da punti
// appena diversi della lente e si fa la media; chi sta sul piano di fuoco resta fermo, il resto si apre in cerchi. La stessa media, coi raggi
// spostati di mezzo pixel, toglie ogni scalino dai bordi. Costa un disegno a fotogramma, come giocare, e a immagine finita niente.
// Nessun materiale del gioco cambia: si copia lo schermo appena disegnato (stessa uscita, stessi programmi) in una tela a virgola mobile.
// I programmi in più sono due, sommare e sviluppare: nascono e si provano all'avvio. Le tele si fanno aprendo la foto e si buttano uscendo.
import * as THREE from 'three';

// un tono è: tinta (matrice 3×3), ombre e luci (spostamento di colore negli scuri e nei chiari), contrasto, nero e bianco (quanto si velano), alone attorno alle luci e sua tinta, grana, vignetta
const LUM = [0.2126, 0.7152, 0.0722];
const sat = (s) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => LUM[c] * (1 - s) + (r === c ? s : 0)));
const per = (A, B) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]));
const bil = (r, g, b) => [r, 0, 0, 0, g, 0, 0, 0, b], bn = (r, g, b) => [r, g, b, r, g, b, r, g, b], O3 = [0, 0, 0];
const tono = (id, t, d, o) => ({ id, t, d, m: sat(1), ombre: O3, luci: O3, k: 0, nero: 0, bianco: 1, alone: 0, tAlone: [1, 1, 1], grana: 0, vig: 0, ...o });
export const FILTRI = [
  tono('naturale', 'Naturale', 'Com\'è', {}),
  tono('maiolica', 'Maiolica', 'Blu cobalto e bianchi di smalto', { m: per(bil(0.95, 1.0, 1.1), sat(1.02)), ombre: [-0.055, -0.015, 0.085], luci: [0.03, 0.025, 0.005], k: 0.4, vig: 0.1 }),
  tono('focaccia', 'Focaccia', 'Calda, dorata, un filo unta', { m: per(bil(1.05, 1.0, 0.88), sat(1.12)), ombre: [0.03, 0.004, -0.005], luci: [0.045, 0.022, -0.03], k: 0.26, alone: 0.13, tAlone: [1, 0.82, 0.55], vig: 0.12 }),
  tono('farinata', 'Farinata', 'Una stampa rimasta trent\'anni nel cassetto', { m: per(bil(1.07, 1.0, 0.8), sat(0.66)), ombre: [0.05, 0.015, 0.01], luci: [0.015, 0.0, -0.065], k: 0.06, nero: 0.105, bianco: 0.95, grana: 0.34, vig: 0.22 }),
  tono('villeggiatura', 'Villeggiatura', 'La cartolina dell\'estate del \'62', { m: per([1.1, -0.06, -0.04, -0.03, 1.04, -0.01, -0.1, 0.12, 0.98], sat(1.24)), ombre: [0.02, 0.012, 0.06], luci: [0.035, 0.015, -0.035], k: 0.2, nero: 0.045, bianco: 0.985, grana: 0.22 }),
  tono('pesto', 'Pesto', 'Verdi pieni, ombre d\'olio', { m: per([1.0, 0.04, -0.04, -0.05, 1.1, -0.05, 0.02, -0.04, 0.88], sat(1.08)), ombre: [-0.025, 0.03, -0.02], luci: [0.035, 0.03, -0.035], k: 0.3, vig: 0.14 }),
  tono('chinotto', 'Chinotto', 'Scuro, ambrato, da retrobottega', { m: per(bil(1.04, 0.95, 0.82), sat(0.74)), ombre: [0.012, -0.012, -0.02], luci: [0.055, 0.015, -0.06], k: 0.5, alone: 0.14, tAlone: [1, 0.62, 0.3], grana: 0.25, vig: 0.38 }),
  tono('maccaia', 'Maccaia', 'Cielo basso, luce di latte, scirocco', { m: per(bil(0.955, 1.0, 1.03), sat(0.5)), ombre: [0.0, 0.015, 0.032], luci: [-0.01, 0.0, 0.008], k: -0.32, nero: 0.09, bianco: 0.965, alone: 0.34, tAlone: [0.9, 0.97, 1] }),
  tono('libeccio', 'Libeccio', 'Aria di burrasca, metallo e schiuma', { m: per(bil(0.93, 1.02, 1.05), sat(0.44)), ombre: [-0.012, 0.016, 0.034], luci: [0.015, 0.02, 0.0], k: 0.52, grana: 0.18, vig: 0.24 }),
  tono('lunapark', 'Luna park', 'Neon, magenta e zucchero filato', { m: per([1.1, -0.05, 0.03, -0.02, 0.97, 0.05, 0.02, 0.02, 1.08], sat(1.26)), ombre: [0.018, -0.022, 0.055], luci: [0.03, -0.012, 0.03], k: 0.36, alone: 0.42, tAlone: [1, 0.55, 0.88], vig: 0.18 }),
  tono('bottega', 'Bottega', 'Bianco e nero morbido, di camera oscura', { m: bn(0.38, 0.5, 0.12), ombre: [0.012, 0.004, -0.006], luci: [0.008, 0.002, -0.012], k: 0.2, nero: 0.035, bianco: 0.985, grana: 0.32, vig: 0.16 }),
  tono('contrabbando', 'Contrabbando', 'Bianco e nero duro, notte e lampioni', { m: bn(0.72, 0.5, -0.02), k: 0.85, nero: 0.012, alone: 0.26, grana: 0.42, vig: 0.42 }),
];

const VS = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// i chiari si allargano prima della media (un faro vale molto più di un muro bianco) e si richiudono sviluppando: a fuoco non cambia nulla, fuori fuoco le luci fanno i cerchi
const LUCE = `uniform float uE;   // quanto si allargano: di notte tanto, di giorno poco (un muro bianco non è un faro)
  vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
  vec3 cod(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  float mx(vec3 c) { return max(c.r, max(c.g, c.b)); }`;
const SOMMA = `uniform sampler2D tS; uniform float uA, uF; uniform vec2 uS; varying vec2 vUv; ${LUCE}
  void main() { vec3 c = texture2D(tS, vUv + uS).rgb; if (uF > 0.5) { c = lin(c); c /= 1.0 - uE * mx(c); } gl_FragColor = vec4(c, uA); }`;
const SVILUPPA = `uniform sampler2D tM, tG; uniform float uF, uEv, uC, uK, uKf, uNero, uBianco, uAl, uGr, uV, uVf; uniform vec4 uTes, uTag; uniform vec2 uGra; uniform vec3 uOmb, uLuc, uTal; uniform mat3 uM; varying vec2 vUv; ${LUCE}
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float grana(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y) - 0.5; }
  vec3 curva(vec3 c, float k) { float p = 0.34, a = 1.0 + max(k, 0.0) * 0.85; return k > 0.0 ? mix(p * pow(c / p, vec3(a)), 1.0 - (1.0 - p) * pow((1.0 - c) / (1.0 - p), vec3(a)), step(p, c)) : mix(c, c * 0.62 + 0.2, -k); }   // il perno sta in basso: col contrasto le scene di notte non annegano
  vec3 velo(vec2 g, float l) { l = max(0.0, l + log2(float(textureSize(tG, 0).y) / 1080.0)); vec2 d = exp2(l) / vec2(textureSize(tG, 0)) * 0.75; return 0.25 * (textureLod(tG, g + d * vec2(1.0, 0.35), l).rgb + textureLod(tG, g + d * vec2(-0.35, 1.0), l).rgb + textureLod(tG, g + d * vec2(-1.0, -0.35), l).rgb + textureLod(tG, g + d * vec2(0.35, -1.0), l).rgb); }
  void main() {
    vec2 g = uTes.xy + vUv * uTes.zw, f = (g - uTag.xy) / uTag.zw; vec3 c = texture2D(tM, vUv).rgb;
    if (uF > 0.5) {
      if (uAl * uK > 0.0) { vec3 b = velo(g, 3.0) * 0.3 + velo(g, 4.5) * 0.35 + velo(g, 6.0) * 0.35; c = mix(c, c * (1.0 - 0.18 * uAl) + b * uTal * uAl * 0.75, uK); }
      c *= exp2(uEv); c = cod(c / (1.0 + uE * mx(c))); }
    c = clamp(c, 0.0, 1.0);
    vec3 q = clamp(c * uM, 0.0, 1.0); q = clamp(curva(q, uKf), 0.0, 1.0); float l = dot(q, vec3(0.2126, 0.7152, 0.0722)); q += uOmb * (1.0 - l) * (1.0 - l) + uLuc * l * (2.0 - l) * 0.75; q = uNero + clamp(q, 0.0, 1.0) * (uBianco - uNero);
    c = mix(c, q, uK); c = curva(clamp(c, 0.0, 1.0), uC);
    vec2 d = (f - 0.5) * 2.0; float r = dot(d, d) * 0.5; c *= 1.0 - (uV + uVf * uK) * 0.85 * smoothstep(0.12, 1.15, r);
    if (uGr * uK > 0.0) { vec2 p = f * uGra; float n = grana(p) * 0.65 + grana(p * 2.03 + 17.3) * 0.5; c += n * uGr * uK * 0.24 * (0.35 + 0.65 * (1.0 - abs(2.0 * dot(c, vec3(0.3333)) - 1.0))); }
    c += (h2(gl_FragCoord.xy + 0.37) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0); }`;

// punti della lente: a spirale dal centro in fuori (l'immagine ferma si apre piano invece di tremolare); hx, hy: spostamento dentro il pixel
const hal = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r - 0.5; };
const sulla = (i, n, o) => { const r = Math.sqrt((i + 0.35) / n), a = i * 2.399963; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = hal(i, 2); o[3] = hal(i, 3); return o; };
// il gioco sfuma le cose lontane (ringhiere, boschi) con un retino di 4×4 pixel fisso sullo schermo: ogni disegno si sposta di qualche pixel intero e si rimette a posto sommando, così la media lo scioglie
const PX = [0, 2, 1, 3], BORDO = 4, scarto = (i, a) => (i ? PX[(a ? i >> 2 : i) & 3] - 1 : 0);
const _o = [0, 0, 0, 0], _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _v = new THREE.Vector2(), FERMO = { x: 0, y: 0, w: 1, h: 1 };
export const LISCIO = 16;   // senza sfocato servono solo i mezzi pixel
// quanti punti della lente per cerchi di r pixel: pochi se sono piccoli, tanti se sono grandi, sennò una luce lontana diventa una manciata di puntini e un filo lucido un pettine. A gruppi di 16, per il retino
export const punti = (r, max) => Math.max(48, Math.min(max, Math.ceil(r * r * 0.4 / 16) * 16));

export class Laboratorio {
  constructor(renderer) {
    this.r = renderer; const x = renderer.extensions; this.f = !!(x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float')); this.i = this.mip = 0;   // i: quante volte la media è cambiata
    this.uE = { value: 0.6 }; const base = { vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fog: false };
    this.somma = new THREE.ShaderMaterial({ ...base, name: 'foto somma', fragmentShader: SOMMA, uniforms: { tS: { value: null }, uA: { value: 1 }, uE: this.uE, uS: { value: new THREE.Vector2() }, uF: { value: this.f ? 1 : 0 } }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    const u = {}; for (const k of ['uEv', 'uC', 'uKf', 'uNero', 'uAl', 'uGr', 'uV', 'uVf']) u[k] = { value: 0 };
    this.svil = new THREE.ShaderMaterial({ ...base, name: 'foto sviluppo', fragmentShader: SVILUPPA, uniforms: { ...u, uE: this.uE, tM: { value: null }, tG: { value: null }, uF: { value: this.f ? 1 : 0 }, uK: { value: 1 }, uBianco: { value: 1 }, uTes: { value: new THREE.Vector4(0, 0, 1, 1) }, uTag: { value: new THREE.Vector4(0, 0, 1, 1) }, uGra: { value: new THREE.Vector2(900, 600) }, uOmb: { value: new THREE.Vector3() }, uLuc: { value: new THREE.Vector3() }, uTal: { value: new THREE.Vector3(1, 1, 1) }, uM: { value: new THREE.Matrix3() } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.q = new THREE.Mesh(g, this.somma); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.sc.matrixAutoUpdate = false; this.cam = new THREE.Camera();
    this.tele(8, 8); this.prendi(1); this.sviluppa({ filtro: FILTRI[0], k: 1, ev: 0, c: 0, vig: 0 }, null); this.via();   // i due programmi, provati subito
  }
  tela(w, h, mip) { return new THREE.WebGLRenderTarget(w, h, { type: this.f ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: mip ? THREE.LinearFilter : THREE.NearestFilter, magFilter: mip ? THREE.LinearFilter : THREE.NearestFilter, generateMipmaps: false, depthBuffer: false }); }
  tele(w, h) { this.via(); this.w = w; this.h = h; this.cop = new THREE.FramebufferTexture(w, h); this.media = this.tela(w, h, true); this.i = this.mip = 0; }
  via() { for (const k of ['cop', 'media', 'lastra']) if (this[k]) { this[k].dispose(); this[k] = null; } }
  // lo schermo è della misura giusta? (finestra girata o ingrandita). true se le tele sono state rifatte
  misura() { this.r.getDrawingBufferSize(_v); if (this.cop && this.w === _v.x && this.h === _v.y) return false; this.tele(_v.x, _v.y); return true; }
  disegna(m, dove) {
    const r = this.r, a = r.autoClear, s = r.shadowMap.autoUpdate, n = r.shadowMap.needsUpdate; r.autoClear = false; r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; this.q.material = m; r.setRenderTarget(dove); r.render(this.sc, this.cam); r.setRenderTarget(null); r.autoClear = a; r.shadowMap.autoUpdate = s; r.shadowMap.needsUpdate = n;
  }
  // il fotogramma appena disegnato entra nella media con peso a
  prendi(a, dove = this.media) { if (dove === this.media) this.i++; this.r.copyFramebufferToTexture(this.cop); this.somma.uniforms.tS.value = this.cop; this.somma.uniforms.uA.value = this.f ? a : 1; this.disegna(this.somma, dove); }
  // T: { filtro, k (quanto), ev, c, vig }; dove: null lo schermo; tes: la parte di inquadratura che si sta sviluppando; tag: il ritaglio della cornice (0..1, y dal basso)
  sviluppa(T, dove = null, da = this.media, tes = FERMO, tag = FERMO, lati = [3, 2]) {
    const u = this.svil.uniforms, F = T.filtro, al = this.f ? F.alone : 0; u.tM.value = da.texture; u.tG.value = this.media.texture;
    if (al ? this.mip !== this.i : this.mip) {   // l'alone attorno alle luci si legge nelle copie rimpicciolite della media: si fanno solo per i filtri che ce l'hanno
      const gl = this.r.getContext(), st = this.r.state; st.bindTexture(gl.TEXTURE_2D, this.r.properties.get(this.media.texture).__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, al ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (al) gl.generateMipmap(gl.TEXTURE_2D); st.unbindTexture(); this.mip = al ? this.i : 0;
    }
    u.uEv.value = T.ev; u.uC.value = T.c; u.uV.value = T.vig; u.uK.value = T.k; u.uKf.value = F.k; u.uNero.value = F.nero; u.uBianco.value = F.bianco; u.uAl.value = al; u.uGr.value = F.grana; u.uVf.value = F.vig;
    u.uM.value.fromArray(F.m); u.uOmb.value.fromArray(F.ombre); u.uLuc.value.fromArray(F.luci); u.uTal.value.fromArray(F.tAlone); u.uTes.value.set(tes.x, tes.y, tes.w, tes.h); u.uTag.value.set(tag.x, tag.y, tag.w, tag.h); { const m = 760 / Math.min(lati[0], lati[1]); u.uGra.value.set(lati[0] * m, lati[1] * m); }
    this.disegna(this.svil, dove);
  }
  // ---------- obiettivo: mette la camera sul punto i della lente. L: { pos, fuoco, raggio }; vista: { W, H, x, y } la piastrella dentro l'immagine intera
  punta(cam, L, i, n, vista) {
    const s = sulla(i, n, _o), w = this.w, h = this.h; if (vista) cam.setViewOffset(vista.W, vista.H, vista.x, vista.y, w, h); else if (cam.view && cam.view.enabled) cam.clearViewOffset();
    cam.updateMatrix(); cam.updateProjectionMatrix(); const e = cam.projectionMatrix.elements, dx = s[0] * L.raggio, dy = s[1] * L.raggio;
    cam.matrix.extractBasis(_x, _y, _z); cam.position.copy(L.pos).addScaledVector(_x, dx).addScaledVector(_y, dy); cam.updateMatrixWorld();
    const a = scarto(i, 0), b = scarto(i, 1); this.somma.uniforms.uS.value.set(a / w, b / h); e[8] += -e[0] * dx / L.fuoco - 2 * (s[2] + a) / w; e[9] += -e[5] * dy / L.fuoco - 2 * (s[3] + b) / h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  // la foto si stringe di poco se così le basta una fila di pezzi in meno
  adatta(W, H) { let k = 1; for (const [a, b] of [[W, this.w], [H, this.h]]) { const p = b - 2 * BORDO, n = Math.floor(a / p); if (n && a / p - n < 0.12) k = Math.min(k, n * p / a); } return k; }
  // ---------- scatto a piastrelle: la foto è più grande dello schermo, la si disegna a pezzi. Un generatore: ogni yield (0..1) lascia respirare il telefono.
  // o: { cam, scena, lente, W, H, taglio (0..1, y dall'alto), tono, sfoca (raggio dei cerchi, in altezze di inquadratura; 0 = tutto a fuoco), secondi, punti, dis(cam) } → torna la tela 2D
  *scatta(o) {
    const { r, w, h } = this, gl = r.getContext(), px = new Uint8Array(4), { cam, W, H, taglio: t } = o, FW = W / t.w, FH = H / t.h, B = BORDO, pw = w - 2 * B, ph = h - 2 * B, nx = Math.ceil(W / pw), ny = Math.ceil(H / ph), T = nx * ny;   // B: un orlo che si butta, per lo spostamento qui sopra
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); if (!g || c.width !== W) throw new Error('tela'); this.lastra = this.lastra || this.tela(w, h, false); const tag = { x: t.x, y: 1 - t.y - t.h, w: t.w, h: t.h };
    let n = o.sfoca ? (o.punti || punti(o.sfoca * FH, 192)) : Math.min(o.punti || LISCIO, LISCIO), ms = 0, fatti = 0, passo = 1;
    for (let k = 0; k < T; k++) {
      const X = (k % nx) * pw, Y = Math.floor(k / nx) * ph, x = t.x * FW + X - B, y = t.y * FH + Y - B;
      for (let i = 0; i < n;) {
        const t0 = performance.now(), da = i; while (i < n && i < da + passo) { this.punta(cam, o.lente, i, n, { W: FW, H: FH, x, y }); r.render(o.scena, cam); this.prendi(1 / (i + 1), this.lastra); i++; }
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const q = (performance.now() - t0) / (i - da); ms = ms ? ms * 0.6 + q * 0.4 : q; passo = Math.max(1, Math.min(16, Math.floor(45 / ms)));   // si aspetta la scheda: così il tempo è vero e non le si accoda troppo
        if (!k && i >= 3 && !o.punti && !this.deciso) { this.deciso = true; const max = Math.floor(o.secondi * 1000 / (ms * T)), m = Math.max(o.sfoca ? Math.min(n, 64) : 8, Math.min(n, max)); if (ms * T * m > o.secondi * 2600 && Math.max(W, H) > 1500) { this.deciso = false; return { piu: 0.7 }; } if (m !== n) { n = m; i = 0; } }
        yield Math.min(0.99, (k + i / n) / T);
      }
      this.sviluppa(o.tono, null, this.lastra, { x: x / FW, y: 1 - (y + h) / FH, w: w / FW, h: h / FH }, tag, [W, H]); g.drawImage(r.domElement, B, B, pw, ph, X, Y, pw, ph); fatti++;
    }
    this.deciso = false; this.lastra.dispose(); this.lastra = null; return { tela: c, punti: n, ms, T: fatti };
  }
}
