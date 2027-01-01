// Bagliori (gt91): l'alone delle luci sull'obiettivo, i raggi del sole fra i palazzi e i coni di luce sotto i lampioni.
//  - La scena va sulla tela come sempre, coi programmi di sempre. Poi la tela si copia in una trama, si riduce a un quarto tenendo solo quello che
//    splende, si sfuma scendendo di misura e risalendo, e si rimette sulla tela con un triangolo solo. Il conto vero si fa su un sedicesimo dei punti.
//  - Raggi: il cielo si scrive sulla tela con trasparenza 0 (CIELO), così la copia sa punto per punto dove il cielo è scoperto. Da lì una sfocatura
//    verso il sole, a un ottavo di misura, in due passate da sei letture che ne valgono trentasei. L'ultimo triangolo rimette la tela tutta piena.
//  - Coni: stanno nella scena, a misura piena, perché devono finire dietro ai palazzi; sono un disegno solo e coprono pochi punti.
// Di giorno, col sole fuori vista, qui non si fa niente: né copia né passate. Con la qualità bassa non si crea nemmeno una tela.
import * as THREE from 'three';
import { DN, ALONE } from './daynight.js?v=gt101';

// misure: quante tele di riduzione (1/4, 1/8, …), da quale si fanno i raggi (1: un ottavo, 2: un sedicesimo), fin dove arrivano i coni; pesi: dal bagliore stretto a quello largo
const LIVELLI = {
  high: { n: 5, raggi: 1, coni: 95, pesi: [0.12, 0.24, 0.26, 0.22, 0.16] },
  mid: { n: 4, raggi: 2, coni: 65, pesi: [0.12, 0.28, 0.32, 0.28] },
};
export const CIELO = { value: 1 };   // trasparenza scritta dal cielo (js/main.js): 0 solo mentre si disegna un fotogramma coi raggi

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const VS = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// quattro letture sfumate coprono tutti i sedici punti: nessun lampione lontano si perde o lampeggia. Una luce che sulla tela è bianca valeva molto più di un muro bianco: qui le si ridà il suo peso
const LUCI = `uniform sampler2D tS; uniform vec2 uP; uniform vec3 uL; varying vec2 vUv;   // uL: soglia, 1 / (1 - soglia), peso di una luce piena
  vec4 una(vec2 d) { vec4 s = texture2D(tS, vUv + d * uP); float m = max(s.r, max(s.g, s.b)), k = clamp((m - uL.x) * uL.y, 0.0, 1.0); k *= k; return vec4(s.rgb * s.rgb * (k * (0.3 + uL.z * k)), 1.0 - s.a); }
  void main() { gl_FragColor = 0.25 * (una(vec2(-1.0, -1.0)) + una(vec2(1.0, -1.0)) + una(vec2(-1.0, 1.0)) + una(vec2(1.0, 1.0))); }`;
const GIU = `uniform sampler2D tS; uniform vec2 uP; varying vec2 vUv;
  void main() { gl_FragColor = 0.5 * texture2D(tS, vUv) + 0.125 * (texture2D(tS, vUv - uP) + texture2D(tS, vUv + uP) + texture2D(tS, vUv + vec2(uP.x, -uP.y)) + texture2D(tS, vUv + vec2(-uP.x, uP.y))); }`;
// quattro letture a mezzo punto: una curva liscia, senza quadretti. Si somma a quello che c'è già nella tela, pesato (a)
const SU = `uniform sampler2D tS; uniform vec2 uP; uniform vec3 uC; uniform float uA; varying vec2 vUv;
  void main() { gl_FragColor = vec4(0.25 * uC * (texture2D(tS, vUv - uP).rgb + texture2D(tS, vUv + uP).rgb + texture2D(tS, vUv + vec2(uP.x, -uP.y)).rgb + texture2D(tS, vUv + vec2(-uP.x, uP.y)).rgb), uA); }`;
const RAGGI = `uniform sampler2D tS; uniform vec3 uS; uniform float uT; varying vec2 vUv;   // uS: il sole sullo schermo e la forma dello schermo; uT: lunghezza di un passo
  void main() { vec2 p = vUv, d = (uS.xy - vUv) * uT; float s = 0.0;
    for (int i = 0; i < 6; i ++) {
      #ifdef PRIMA
      vec2 r = (p - uS.xy) * vec2(uS.z, 1.0); s += texture2D(tS, p).a * (1.0 - float(i) * 0.1) / (1.0 + 26.0 * dot(r, r));
      #else
      s += texture2D(tS, p).r;
      #endif
      p += d; }
    #ifdef PRIMA
    s /= 4.5;
    #else
    s /= 6.0; s *= s;
    #endif
    gl_FragColor = vec4(s); }`;
// si somma come fa la luce (al quadrato, non coi valori della tela) e non si brucia mai: più è chiaro sotto, meno si aggiunge. Il grano di mezzo gradino toglie le righe nei bui sfumati
const POSA = `uniform sampler2D tS, tB; varying vec2 vUv;
  void main() { vec3 c = texelFetch(tS, ivec2(gl_FragCoord.xy), 0).rgb, b = texture2D(tB, vUv).rgb; b /= 1.0 + max(b.r, max(b.g, b.b)); c *= c; c = sqrt(c + b * (1.0 - c));
    gl_FragColor = vec4(c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 256.0, 1.0); }`;
const _v = new THREE.Vector2(), _s = new THREE.Vector3();

export class Bagliori {
  constructor(renderer, scene, q) {
    this.r = renderer; const x = renderer.extensions; this.L = x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float') ? LIVELLI[q] || null : null; this.si = false; this.k = this.kr = 0; this.acceso = true; if (!this.L) return; ALONE.value = 1.5;
    this.coni = new Coni(scene, this.L.coni); this.w = this.h = 0; this.T = []; this.R = [null, null]; this.sole = new THREE.Vector3();
    const gl = renderer.getContext(); this.fondo = [gl.DEPTH]; this.colore = [gl.COLOR];
    const mat = (name, fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ name: 'bagliori ' + name, vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.NoBlending, ...o });
    const t = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() });
    this.mL = mat('luci', LUCI, { tS: t(), uP: v2(), uL: { value: new THREE.Vector3() } }); this.mG = mat('giu', GIU, { tS: t(), uP: v2() });
    this.mS = mat('su', SU, { tS: t(), uP: v2(), uC: { value: new THREE.Vector3(1, 1, 1) }, uA: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.mR = [mat('raggi 1', RAGGI, { tS: t(), uS: { value: this.sole }, uT: { value: 0.86 / 6 } }, { defines: { PRIMA: 1 } }), mat('raggi 2', RAGGI, { tS: t(), uS: { value: this.sole }, uT: { value: 0.86 / 36 } })];
    this.mP = mat('posa', POSA, { tS: t(), tB: t() });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.q = new THREE.Mesh(g, this.mL); this.q.frustumCulled = false; this.q.matrixAutoUpdate = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.sc.matrixAutoUpdate = this.sc.matrixWorldAutoUpdate = false; this.cam = new THREE.Camera(); this.cam.matrixWorldAutoUpdate = false;
    renderer.domElement.addEventListener('webglcontextrestored', () => this.via());
    this.k = this.kr = 1; this.si = true; this.passo(); this.k = this.kr = 0; this.si = false;   // i sei programmi, provati subito: niente scatto al primo tramonto
  }
  tela(w, h) { return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false }); }
  via() { for (const t of this.T) t.dispose(); this.T.length = 0; for (let i = 0; i < 2; i++) if (this.R[i]) { this.R[i].dispose(); this.R[i] = null; } if (this.cop) { this.cop.dispose(); this.cop = null; } this.w = this.h = 0; }
  misura() {
    const { r, L } = this; r.getDrawingBufferSize(_v); if (this.w === _v.x && this.h === _v.y) return; this.via(); const w = this.w = _v.x, h = this.h = _v.y;
    this.cop = new THREE.FramebufferTexture(w, h); this.cop.minFilter = this.cop.magFilter = THREE.LinearFilter;
    for (let i = 0, d = 4; i < L.n; i++, d *= 2) this.T.push(this.tela(Math.ceil(w / d), Math.ceil(h / d)));
    for (let i = 0; i < 2; i++) this.R[i] = this.tela(this.T[L.raggi].width, this.T[L.raggi].height);
  }
  // prima di disegnare la scena: che cosa serve in questo fotogramma? mondo: per i coni (null: restano quelli che sono)
  prepara(camera, dt, mondo) {
    CIELO.value = 1; if (!this.L) return; if (mondo) this.coni.passo(this.acceso ? mondo : null, camera);
    // il sole sullo schermo: anche appena fuori dal bordo i raggi entrano
    const S = DN.sunDir, P = camera.projectionMatrix.elements; _s.copy(S).transformDirection(camera.matrixWorldInverse); let v = 0;
    if (_s.z < -0.05) { const x = -(P[0] * _s.x + P[8] * _s.z) / _s.z, y = -(P[5] * _s.y + P[9] * _s.z) / _s.z; v = (1 - ss(1, 1.5, Math.max(Math.abs(x), Math.abs(y)))) * ss(0.05, 0.25, -_s.z) * ss(-0.05, 0.03, S.y) * DN.sunGlow; if (v > 0) this.sole.set(x * 0.5 + 0.5, y * 0.5 + 0.5, camera.aspect); }
    const a = dt > 0 ? 1 - Math.exp(-5 * dt) : 1; this.kr += (v * (1 - 0.65 * ss(0.1, 0.6, S.y)) - this.kr) * a; this.k += (Math.max(DN.lamps, 0.6 * v) - this.k) * a;   // il sole basso attraversa più aria: raggi più forti
    if (v === 0 && this.kr < 0.01) this.kr = 0; if (this.k < 0.01) this.k = 0; this.si = this.acceso && !this.fermi && (this.k > 0 || this.kr > 0); if (this.si && this.kr > 0) CIELO.value = 0;
  }
  fai(m, da, a) { const r = this.r; m.uniforms.tS.value = da.texture || da; if (m.uniforms.uP) { const k = m === this.mS ? 0.5 : 1, i = da.image || da; m.uniforms.uP.value.set(k / i.width, k / i.height); } this.q.material = m; r.setRenderTarget(a); r.render(this.sc, this.cam); }
  // dopo la scena, con la tela del gioco appena disegnata
  passo() {
    CIELO.value = 1; if (!this.si) return; this.misura();
    const { r, T, R, L, mL, mS, mP, mR } = this, gl = r.getContext(), I = r.info.render, ca = I.calls, tr = I.triangles, ac = r.autoClear, n = L.n, pesi = L.pesi; r.autoClear = false; r.setRenderTarget(null);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, this.fondo);   // la profondità non serve più: una scheda a tasselli non la scrive in memoria
    r.copyFramebufferToTexture(this.cop);
    const s = 0.9 - 0.1 * DN.lamps;   // (gt98) era 0,6 di notte: splendevano anche righe bianche, targhe e muri chiari, e da vicino sembrava tutto velato
    mL.uniforms.uL.value.set(s, 1 / (1 - s), 3.2);
    this.fai(mL, this.cop, T[0]); for (let i = 1; i < n; i++) this.fai(this.mG, T[i - 1], T[i]);
    if (this.kr > 0) { this.fai(mR[0], T[L.raggi], R[0]); this.fai(mR[1], R[0], R[1]); }
    const C = mS.uniforms.uC.value, A = mS.uniforms.uA;
    for (let i = n - 2; i >= 0; i--) { C.setScalar((i === n - 2 ? pesi[n - 1] : 1) * (i ? 1 : this.k)); A.value = pesi[i] * (i ? 1 : this.k); this.fai(mS, T[i + 1], T[i]); }
    if (this.kr > 0) { const c = DN.light, k = 0.45 * this.kr; C.set(c.r * k, c.g * k, c.b * k); A.value = 1; this.fai(mS, R[1], T[0]); }
    mP.uniforms.tB.value = T[0].texture; r.setRenderTarget(null); gl.invalidateFramebuffer(gl.FRAMEBUFFER, this.colore);   // la tela si riscrive tutta: non serve rileggerla
    this.fai(mP, this.cop, null); r.autoClear = ac; I.calls = ca; I.triangles = tr;   // i conti della modalità sviluppatore restano quelli della città
  }
}

// Coni di luce sotto i lampioni: un quadrato verticale per lampada, girato verso chi guarda, tutti in un disegno solo. La forma la fa lo shader: stretta e
// viva sotto la lampada, larga e spenta a terra. Da vicino, da lontano e guardando da sopra si dissolvono; quelli spenti non costano nemmeno un punto
const TANTI = 192;
export class Coni {
  constructor(scene, lontano) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 1, 0, 1, 1, 0, 1, 0, 0, -1, 0, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
    g.setAttribute('lampada', new THREE.InstancedBufferAttribute(new Float32Array(TANTI * 4), 4).setUsage(THREE.DynamicDrawUsage)); this.R = lontano; this.x = this.z = 1e9; this.cambi = -1; this.n = 0; const U = { uK: { value: 0 }, uR: { value: lontano } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'coni', uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,   // su un muro già chiaro si aggiunge poco: non brucia. La trasparenza non si tocca (CIELO)
      vertexShader: `attribute vec4 lampada; uniform float uR; varying vec3 vP;   // centro della lampada, altezza da terra
        void main() { vec3 L = lampada.xyz; float h = lampada.w, v = position.y, w = position.x * (0.02 + 0.42 * v); vec2 d = cameraPosition.xz - L.xz; float dd = max(length(d), 0.01), D = distance(cameraPosition, L - vec3(0.0, 0.5 * h, 0.0));
          float f = smoothstep(2.5, 8.0, dd) * (1.0 - smoothstep(uR * 0.55, uR, D)) * (1.0 - smoothstep(0.5, 0.85, abs(cameraPosition.y - L.y + 0.5 * h) / D));
          vP = vec3(w, v, f); L.xz += vec2(d.y, -d.x) / dd * (w * h); L.y -= v * h * 0.97; gl_Position = f > 0.004 ? projectionMatrix * viewMatrix * vec4(L, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `uniform float uK; varying vec3 vP;
        void main() { float v = vP.y, u = vP.x / (0.02 + 0.42 * v), a = max(0.0, 1.0 - u * u), g = 1.0 - v; a *= a * g * g / (0.3 + 3.0 * v) * uK * vP.z;
          gl_FragColor = vec4(vec3(1.0, 0.7, 0.38) * a + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 256.0, 1.0); }` }));
    this.m.name = 'coni'; this.m.frustumCulled = false; this.m.matrixAutoUpdate = false; this.m.renderOrder = 2; this.m.visible = false; scene.add(this.m);
    this.m.onBeforeRender = (R) => { U.uK.value = 0.17 * DN.lamps * (R.getRenderTarget() ? 0.2 : 1); };   // finestre di casa e specchi: lì i colori sono ancora lineari
    this.una = (x, y, z, R, I) => { const h = R / 4.6; if (this.n >= TANTI || h < 2.4 || R > 24 * I) return; const a = this.g.attributes.lampada.array, o = this.n++ * 4; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = h; };   // R > 24 I: plafoniere sotto un soffitto (js/complesso.js), niente cono
  }
  passo(mondo, camera) {
    const p = camera.position; if (!mondo || DN.lamps < 0.01) { this.m.visible = false; return; }
    if (this.cambi !== mondo.cambi || Math.hypot(p.x - this.x, p.z - this.z) > 5) { this.cambi = mondo.cambi; this.x = p.x; this.z = p.z; this.n = 0; mondo.lampadeVicine(p.x, p.z, this.R + 5, this.una); this.g.instanceCount = this.n; if (this.n) { const a = this.g.attributes.lampada; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
    this.m.visible = this.n > 0;
  }
}
