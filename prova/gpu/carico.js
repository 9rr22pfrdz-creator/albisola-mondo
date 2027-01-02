// I carichi della prova WebGPU (passo 1, gennaio 2027): pioggia e folla che crescono. Servono solo a misurare, non sono quelli che avrà il gioco.
// Ogni carico c'è in due versioni che fanno vedere la stessa cosa, ognuna fatta al meglio per il suo metodo:
//  - vecchio (WebGL): la pioggia si calcola tutta mentre si disegna, vertice per vertice; la folla cammina, si schiva e si sceglie il dettaglio nel processore;
//  - nuovo (WebGPU): gli stessi conti li fa la scheda una volta per goccia e una per persona, e disegna solo quello che si vede.
import * as THREE from 'three';

// una semplice pianta delle altezze: la scena vista dall'alto, attorno a un punto. Ferma: la prova non si sposta
const LATO = 80, PX = 512;
function altezze(g, cx, cz) {
  const R = g.renderer, rt = new THREE.WebGLRenderTarget(PX, PX, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), y0 = g.car.y, cam = new THREE.OrthographicCamera(-LATO / 2, LATO / 2, LATO / 2, -LATO / 2, 1, 120);
  cam.position.set(cx, y0 + 60, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, y0, cz); cam.updateMatrixWorld();
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wH = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwH = instanceMatrix * wH;\n#endif\nvH = (modelMatrix * wH).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <dithering_fragment>', `gl_FragColor = vec4(vH - ${(y0).toFixed(3)}, 0.0, 0.0, 1.0);`); }; m.customProgramCacheKey = () => 'provaAlt';
  const su = R.shadowMap.autoUpdate, om = g.scene.overrideMaterial, t0 = R.getRenderTarget(), bg = g.scene.background, via = []; g.scene.traverse((o) => { if (o.visible && (o.isPoints || o.isSprite || o.isLine || (o.isMesh && (o.isBatchedMesh || o.userData.prova || (Array.isArray(o.material) ? o.material[0] : o.material).isShaderMaterial)))) { o.visible = false; via.push(o); } });
  const c0 = R.getClearColor(new THREE.Color()), a0 = R.getClearAlpha(); R.setClearColor(0, 0); g.scene.background = null; R.shadowMap.autoUpdate = false; g.scene.overrideMaterial = m; R.setRenderTarget(rt); R.clear(); R.render(g.scene, cam); g.scene.overrideMaterial = om; R.setRenderTarget(t0); R.shadowMap.autoUpdate = su; g.scene.background = bg; R.setClearColor(c0, a0); for (const o of via) o.visible = true; m.dispose();
  return { rt, cx, cz, y0 };
}

// ---------------------------------------------------------------- pioggia
// La goccia i cade da SU metri in T secondi, poi ricomincia altrove. Dove batte lo dice la pianta delle altezze; lì per SPR secondi c'è lo schizzo.
const SU = 22, VEL = 9, BOX = 44, SPR = 0.16;
export class Pioggia {
  constructor(g, nuovo) { this.g = g; this.S = nuovo; this.n = 0; this.t = 0; this.u = { uT: { value: 0 }, uC: { value: new THREE.Vector4() }, uPix: { value: 0.001 }, tAlt: { value: null }, uLuce: { value: 1 } }; if (nuovo) this.preparaGpu(); else this.preparaGl(); this.metti(0); }
  base() { const c = this.g.car, a = c.yaw, d = BOX * 0.36, cx = c.x + Math.sin(a) * d, cz = c.z + Math.cos(a) * d; this.alt = altezze(this.g, cx, cz); this.u.tAlt.value = this.alt.rt.texture; this.u.uC.value.set(cx, this.alt.y0, cz, 0); this.bg = null; }
  preparaGl() {
    const m = this.mat = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `
      uniform float uT, uPix; uniform vec4 uC; uniform sampler2D tAlt; varying vec3 vA;
      uvec3 mescola(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
      void main() {
        int q = gl_VertexID, k = q % 6, e = q / 6, i = e / 2; bool sp = (e & 1) == 1; vec2 z = vec2(k == 1 || k == 2 || k == 4 ? 1.0 : 0.0, k == 2 || k == 4 || k == 5 ? 1.0 : 0.0);
        const float T = ${(SU / VEL).toFixed(4)}; float s = uT / T + fract(float(i) * 0.61803399), c = floor(s), f = s - c; vec3 h = vec3(mescola(uvec3(uint(i), uint(c), 7u))) / 4294967295.0;
        vec2 p = uC.xz + (h.xy - 0.5) * ${BOX.toFixed(1)}; vec2 w = (p - uC.xz) / ${LATO.toFixed(1)}; float a = textureLod(tAlt, vec2(w.x + 0.5, 0.5 - w.y), 0.0).r, y = ${SU.toFixed(1)} * (1.0 - f) ; vec3 o; vA = vec3(z * 2.0 - 1.0, -1.0);
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        if (!sp) { if (y < a) return; o = vec3(p.x, uC.y + y, p.y); vec3 v = cameraPosition - o; float d = length(v); vec2 l = normalize(vec2(v.z, -v.x)) * max(0.004, d * uPix * 0.6); o.xz += l * (z.x * 2.0 - 1.0); o.y += z.y * 0.55; vA.z = min(1.0, 0.004 / (d * uPix * 0.6) + 0.25) * 0.5; }
        else { float t = (a - y) / ${VEL.toFixed(1)}; if (t < 0.0 || t > ${SPR}) return; t /= ${SPR}; float r = 0.02 + 0.06 * t; vec3 d = normalize(vec3(cameraPosition.x - p.x, 0.0, cameraPosition.z - p.y)); o = vec3(p.x, uC.y + a + 0.01 + z.y * r * 1.4, p.y) + vec3(d.z, 0.0, -d.x) * (z.x * 2.0 - 1.0) * r; vA.z = 1.0 + (1.0 - t); }
        gl_Position = projectionMatrix * viewMatrix * vec4(o, 1.0);
      }`, fragmentShader: `uniform float uLuce; varying vec3 vA; void main() { float a; if (vA.z < 1.0) a = vA.z * (1.0 - vA.x * vA.x); else { float r = length(vec2(vA.x, vA.y * 0.5 + 0.5)); a = (vA.z - 1.0) * 0.6 * smoothstep(0.5, 0.8, r) * smoothstep(1.0, 0.85, r); } if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.78, 0.84, 0.9) * uLuce, a); }` });
    const o = this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); o.frustumCulled = false; o.renderOrder = 900; o.userData.prova = 1; this.g.scene.add(o);
  }
  preparaGpu() {   // stessi conti, ma una volta per goccia: prima la scheda prepara l'elenco di quelle in vista, poi le disegna
    const D = this.S.D, com = /* wgsl */`struct U { vp: mat4x4f, cam: vec4f, c: vec4f, t: f32, pix: f32, luce: f32, n: u32, pl: array<vec4f, 4> };`;
    const conti = D.createShaderModule({ code: com + /* wgsl */`
      @group(0) @binding(0) var<uniform> u: U; @group(0) @binding(1) var alt: texture_2d<f32>; @group(0) @binding(2) var<storage, read_write> L: array<vec4f>; struct A { v: atomic<u32>, i: u32, a: u32, b: u32 }; @group(0) @binding(3) var<storage, read_write> A_: A;
      fn mescola(q: vec3u) -> vec3u { var v = q * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> vec3u(16u); v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
      fn inVista(p: vec3f) -> bool { let q = vec4f(p, 1.0); return dot(u.pl[0], q) > -0.6 && dot(u.pl[1], q) > -0.6 && dot(u.pl[2], q) > -0.6 && dot(u.pl[3], q) > -0.6; }
      @compute @workgroup_size(64) fn conta(@builtin(global_invocation_id) id: vec3u) {
        let i = id.x + id.y * 4194240u; if (i >= u.n) { return; } let T = ${(SU / VEL).toFixed(4)}; let s = u.t / T + fract(f32(i) * 0.61803399); let c = floor(s); let f = s - c; let h = vec3f(mescola(vec3u(i, u32(c), 7u))) / 4294967295.0;
        let w = h.xy - 0.5; let p = u.c.xz + w * ${BOX.toFixed(1)}; if (!inVista(vec3f(p.x, u.c.y + 1.0, p.y)) && !inVista(vec3f(p.x, u.c.y + ${SU}.0 * (1.0 - f), p.y))) { return; }
        let e = w * ${(BOX / LATO).toFixed(4)}; let a = textureLoad(alt, vec2i(vec2f(e.x + 0.5, 0.5 - e.y) * ${PX}.0), 0).r; let y = ${SU}.0 * (1.0 - f); var r = vec4f(p.x, u.c.y + y, p.y, -1.0);
        if (y < a) { let t = (a - y) / ${VEL}.0; if (t > ${SPR}) { return; } r = vec4f(p.x, u.c.y + a + 0.01, p.y, t / ${SPR}); } if (!inVista(r.xyz)) { return; } L[atomicAdd(&A_.v, 6u) / 6u] = r; }` });
    const dis = D.createShaderModule({ code: com + /* wgsl */`
      @group(0) @binding(0) var<uniform> u: U; @group(0) @binding(1) var<storage, read> L: array<vec4f>; struct V { @builtin(position) p: vec4f, @location(0) a: vec3f };
      @vertex fn v(@builtin(vertex_index) q: u32) -> V { let k = q % 6u; let g = L[q / 6u]; let z = vec2f(f32(k == 1u || k == 2u || k == 4u), f32(k == 2u || k == 4u || k == 5u)); var o = g.xyz; var A = vec3f(z * 2.0 - 1.0, 0.0);
        if (g.w < 0.0) { let w = u.cam.xyz - o; let d = length(w); let l = normalize(vec2f(w.z, -w.x)) * max(0.004, d * u.pix * 0.6) * (z.x * 2.0 - 1.0); o += vec3f(l.x, z.y * 0.55, l.y); A.z = min(1.0, 0.004 / (d * u.pix * 0.6) + 0.25) * 0.5; }
        else { let r = 0.02 + 0.06 * g.w; let d = normalize(vec3f(u.cam.x - o.x, 0.0, u.cam.z - o.z)); o += vec3f(d.z, 0.0, -d.x) * (z.x * 2.0 - 1.0) * r + vec3f(0.0, z.y * r * 1.4, 0.0); A.z = 2.0 - g.w; }
        var P = u.vp * vec4f(o, 1.0); return V(vec4f(P.x, -P.y, (P.z + P.w) * 0.5, P.w), A); }
      @fragment fn f(i: V) -> @location(0) vec4f { var a: f32; if (i.a.z < 1.0) { a = i.a.z * (1.0 - i.a.x * i.a.x); } else { let r = length(vec2f(i.a.x, i.a.y * 0.5 + 0.5)); a = (i.a.z - 1.0) * 0.6 * smoothstep(0.5, 0.8, r) * (1.0 - smoothstep(0.85, 1.0, r)); } if (a < 0.004) { discard; } return vec4f(vec3f(0.78, 0.84, 0.9) * u.luce, a); }` });
    this.pc = D.createComputePipeline({ layout: 'auto', compute: { module: conti } }); this.pd = new Map(); this.dis = dis; this.ub = D.createBuffer({ size: 192, usage: 64 | 8 }); this.ab = D.createBuffer({ size: 16, usage: 128 | 256 | 8 });
    // un oggetto finto che dà il posto nell'ordine di disegno
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, colorWrite: false }), o = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.0001, 0.0001), m); o.frustumCulled = false; o.renderOrder = 900; o.userData.prova = 1; o.onAfterRender = (R, s, cam) => { if (this.n && cam === this.g.camera) this.disegna(); }; this.g.scene.add(o);
  }
  metti(n) { this.n = n; this.mesh.visible = n > 0; if (n && !this.alt) this.base(); if (!this.S) { this.mesh.geometry.setDrawRange(0, n * 12); return; } const D = this.S.D; if (n && !(this.L && this.L.size >= n * 16)) { if (this.L) this.L.destroy(); this.L = D.createBuffer({ size: n * 16, usage: 128 }); this.bg = null; } }
  passo(dt) {
    if (!this.n) return; this.t += dt; const g = this.g, c = g.camera, u = this.u, h = g.renderer.domElement.height; u.uT.value = this.t; u.uPix.value = 2 * Math.tan(c.fov * Math.PI / 360) / h; u.uLuce.value = 0.35 + 0.65 * g.DN.level; if (!this.S) return;
    const D = this.S.D; if (!this.bg) { const T = g.renderer.properties.get(this.alt.rt.texture).__webglTexture; this.bg = D.createBindGroup({ layout: this.pc.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.ub } }, { binding: 1, resource: T.gpu.createView() }, { binding: 2, resource: { buffer: this.L } }, { binding: 3, resource: { buffer: this.ab } }] }); this.bd = null; }
    c.updateMatrixWorld(); const f = new Float32Array(48), vp = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), e = vp.elements, w = c.getWorldPosition(new THREE.Vector3()); f.set(e, 0); f.set([w.x, w.y, w.z, 1], 16); f.set(u.uC.value.toArray(), 20); f[24] = this.t; f[25] = u.uPix.value; f[26] = u.uLuce.value; new Uint32Array(f.buffer)[27] = this.n;
    [[1, 0], [-1, 0], [1, 1], [-1, 1]].forEach(([s, r], i) => { const q = [0, 1, 2, 3].map((k) => e[k * 4 + 3] + s * e[k * 4 + r]), l = Math.hypot(q[0], q[1], q[2]); f.set(q.map((v) => v / l), 28 + i * 4); });
    D.queue.writeBuffer(this.ub, 0, f); D.queue.writeBuffer(this.ab, 0, new Uint32Array([0, 1, 0, 0])); const p = this.S.conti().beginComputePass(), gr = Math.ceil(this.n / 64); p.setPipeline(this.pc); p.setBindGroup(0, this.bg); p.dispatchWorkgroups(Math.min(65535, gr), Math.ceil(gr / 65535)); p.end();
  }
  disegna() {
    const D = this.S.D; this.S.suo((P, t) => { let p = this.pd.get(t.fk); if (!p) this.pd.set(t.fk, p = D.createRenderPipeline({ layout: 'auto', vertex: { module: this.dis }, fragment: { module: this.dis, targets: [{ format: t.cf, blend: { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] }, depthStencil: t.zf ? { format: t.zf, depthCompare: 'less-equal', depthWriteEnabled: false } : undefined, multisample: { count: t.nc } }));
      if (!this.bd || this.bd.p !== p) { this.bd = D.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.ub } }, { binding: 1, resource: { buffer: this.L } }] }); this.bd.p = p; } P.setPipeline(p); P.setBindGroup(0, this.bd); P.drawIndirect(this.ab, 0); });
  }
}

// ---------------------------------------------------------------- folla
// Stesse persone del gioco (js/gente.js): otto aspetti, tre livelli di dettaglio, il passo vero cotto in una tessitura. Camminano in uno spiazzo davanti
// alla macchina, ognuno verso un punto, e si schivano.
const TIPI = 8, LIV = 3, FR = 24, NB = 28, RIGA = 90, RAG = 26, CEL = 1.5, GR = 40, PIENA = 6, LD = [13, 34];
export class Folla {
  constructor(g, nuovo, mod, max) { Object.assign(this, { g, S: nuovo, max, n: 0, t: 0 }); const c = g.car, a = c.yaw; this.cx = c.x + Math.sin(a) * 30; this.cz = c.z + Math.cos(a) * 30; this.prepara(mod); }
  prepara({ gente, figura }) {
    const { Folla: Fo, Anima, GENTE, placeScale } = gente, g = this.g; let a = 7; const R = () => { a = (a + 0x6D2B79F5) | 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }, rnd = Math.random; Math.random = R;
    const fo = new Fo(TIPI), T = new Float32Array(TIPI * FR * RIGA * 4), A = fo.geometry.attributes, ix = fo.geometry.index.array, geo = [], sc = [];
    for (let k = 0; k < TIPI; k++) {
      const L = figura.lookStreet(R), S = fo.dress(k, L), an = new Anima(), pas = 1.25; an.reset(GENTE.D.S[L.s].B[L.b], 1, L.s, false); const w = { speed: pas, ground: true }; for (let i = 0; i < 30; i++) an.step(w, 0.05, null, 1); an.look = an.hy = 0; an.lookT = 1e9;
      let giro = 0, pr = an.ph, n = 0; while (n < 2000) { an.step(w, 0.005, null, 1); n++; let d = an.ph - pr; if (d < 0) d += 1; giro += d; pr = an.ph; if (giro >= 1) break; }   // quanto dura un giro del passo
      const dur = n * 0.005; this.dur = dur; for (let i = 0; i < FR; i++) { an.step(w, dur / FR, null, 1); an.write(T, k * FR + i); } sc.push(placeScale(L.s, L.s === 'f' ? 0.95 : 1));
      const v0 = k * fo.vc, nv = fo.vc, at = (q, s, nm) => new THREE.BufferAttribute(q.array.slice(v0 * s, (v0 + nv) * s), s, nm), sh = { position: at(A.position, 3), normal: at(A.normal, 4, true), uv: at(A.uv, 2, true), gCol: at(A.gCol, 4, true), gIdx: at(A.gIdx, 4), gWei: at(A.gWei, 4, true) };
      for (let l = 0; l < LIV; l++) { const [i0, n] = S.lod[l], G = new THREE.InstancedBufferGeometry(); for (const q in sh) G.setAttribute(q, sh[q]); const X = new Uint16Array(n); for (let i = 0; i < n; i++) X[i] = ix[i0 + i] - v0; G.setIndex(new THREE.BufferAttribute(X, 1)); geo.push(G); }
    }
    Math.random = rnd; const tx = this.tx = new THREE.DataTexture(T, RIGA, TIPI * FR, THREE.RGBAFormat, THREE.FloatType); tx.needsUpdate = true; this.sc = sc; this.tri = [0, 1, 2].map((l) => geo[l].index.count / 3); fo.dispose();
    const pars = `uniform highp sampler2D tOssa; attribute vec4 gCol, gIdx, gWei, iA; attribute vec2 iB;
      void oRow(const in int b, const in int r, const in float w, inout vec4 A, inout vec4 B, inout vec4 C) { A += w * texelFetch(tOssa, ivec2(b * 3, r), 0); B += w * texelFetch(tOssa, ivec2(b * 3 + 1, r), 0); C += w * texelFetch(tOssa, ivec2(b * 3 + 2, r), 0); }
      mat4 oMat() { int r = int(iB.x + 0.5); vec4 A = vec4(0.0), B = vec4(0.0), C = vec4(0.0); for (int i = 0; i < 4; i++) if (gWei[i] > 0.0) oRow(int(gIdx[i] + 0.5), r, gWei[i], A, B, C); float s = sin(iA.w) * iB.y, c = cos(iA.w) * iB.y; vec4 k = vec4(0.0, 0.0, 0.0, 1.0); return mat4(c, 0.0, -s, 0.0, 0.0, iB.y, 0.0, 0.0, s, 0.0, c, 0.0, iA.x, iA.y, iA.z, 1.0) * transpose(mat4(A, B, C, k)); }`;
    const u = { tOssa: { value: tx } }, aggancia = (col) => (s) => { s.uniforms.tOssa = u.tOssa; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + pars).replace('#include <uv_vertex>', 'mat4 oM = oMat();\n#include <uv_vertex>').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mat3(oM) * normal;').replace('#include <begin_vertex>', 'vec3 transformed = (oM * vec4(position, 1.0)).xyz;'); if (col) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor = gCol.rgb * gCol.rgb * 2.6;'); };
    const m = new THREE.MeshLambertMaterial({ map: GENTE.D.tex, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = aggancia(true); m.customProgramCacheKey = () => 'provaFolla'; d.onBeforeCompile = aggancia(false); d.customProgramCacheKey = () => 'provaFollaO';
    this.gr = new THREE.Group(); this.gr.userData.prova = 1; this.mesh = geo.map((G) => { const o = new THREE.Mesh(G, m); o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.prova = 1; this.gr.add(o); return o; });
    // persone: posto, direzione, meta, fase. Uguali nei due metodi
    const N = this.max, P = this.P = new Float32Array(N * 8); for (let i = 0; i < N; i++) { const r = Math.sqrt(R()) * RAG, b = R() * 6.2832, r2 = Math.sqrt(R()) * RAG, b2 = R() * 6.2832; P.set([Math.cos(b) * r, Math.sin(b) * r, R() * 6.2832, R(), Math.cos(b2) * r2, Math.sin(b2) * r2, 1.1 + R() * 0.3, i % TIPI], i * 8); }
    const q = this.q = new Float32Array(GR * GR), LG = GR * CEL; for (let j = 0; j < GR; j++) for (let i = 0; i < GR; i++) q[j * GR + i] = g.world.groundAt(this.cx - LG / 2 + (i + 0.5) * CEL, this.cz - LG / 2 + (j + 0.5) * CEL);   // quanto è alto il terreno, a maglie di un metro e mezzo
    if (this.S) this.preparaGpu(); else this.preparaJs(); g.scene.add(this.gr); this.metti(0);
  }
  metti(n) { this.n = Math.min(n, this.max); this.gr.visible = n > 0; }
  // ---- metodo di adesso: tutto nel processore, con elenchi piatti
  preparaJs() {
    this.cap = this.mesh.map(() => 0); this.B = this.mesh.map((o) => { const N = Math.ceil(this.max / TIPI), a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); o.geometry.setAttribute('iA', a); o.geometry.setAttribute('iB', b); return [a, b]; }); this.testa = new Int32Array(GR * GR); this.dopo = new Int32Array(this.max);
  }
  passo(dt) {
    if (!this.n) return; dt = Math.min(dt, 0.1); this.t += dt; const c = this.g.camera; c.updateMatrixWorld(); const vp = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).elements, w = c.getWorldPosition(new THREE.Vector3()), pl = [[1, 0], [-1, 0], [1, 1], [-1, 1]].map(([s, r]) => { const q = [0, 1, 2, 3].map((k) => vp[k * 4 + 3] + s * vp[k * 4 + r]), l = Math.hypot(q[0], q[1], q[2]); return q.map((v) => v / l); });
    if (this.S) { this.passoGpu(dt, w, pl); return; }
    const P = this.P, n = this.n, H = this.testa, D = this.dopo, LG = GR * CEL / 2, cel = (v) => Math.max(0, Math.min(GR - 1, Math.floor((v + LG) / CEL))); H.fill(-1); for (let i = 0; i < n; i++) { const k = cel(P[i * 8 + 1]) * GR + cel(P[i * 8]); D[i] = H[k]; H[k] = i; }
    const cont = this.cap.fill(0), B = this.B, [p0, p1, p2, p3] = pl, s2 = RAG * RAG;
    for (let i = 0; i < n; i++) {
      const o = i * 8, x = P[o], z = P[o + 1]; let mx = P[o + 4] - x, mz = P[o + 5] - z, l = Math.hypot(mx, mz); if (l < 1) { const r = Math.sqrt(((i * 7919 + this.t * 131) % 997) / 997) * RAG, b = (i * 104729 + this.t * 977) % 6.2832; P[o + 4] = Math.cos(b) * r; P[o + 5] = Math.sin(b) * r; } mx /= l || 1; mz /= l || 1;
      const ci = cel(x), cj = cel(z); let sx = 0, sz = 0; for (let j = Math.max(0, cj - 1); j <= Math.min(GR - 1, cj + 1); j++) for (let k = Math.max(0, ci - 1); k <= Math.min(GR - 1, ci + 1); k++) { let e = H[j * GR + k], t = 0; while (e >= 0 && t++ < PIENA) { if (e !== i) { const dx = x - P[e * 8], dz = z - P[e * 8 + 1], d = dx * dx + dz * dz; if (d < 1.44 && d > 1e-6) { const f = (1.2 - Math.sqrt(d)) / Math.sqrt(d); sx += dx * f; sz += dz * f; } } e = D[e]; } }
      mx += sx * 1.6; mz += sz * 1.6; const A = Math.atan2(mx, mz); let da = A - P[o + 2]; da -= Math.round(da / 6.2832) * 6.2832; const y = P[o + 2] += Math.max(-3 * dt, Math.min(3 * dt, da)), v = P[o + 6]; let nx = x + Math.sin(y) * v * dt, nz = z + Math.cos(y) * v * dt; const r2 = nx * nx + nz * nz; if (r2 > s2) { const q = RAG / Math.sqrt(r2); nx *= q; nz *= q; } P[o] = nx; P[o + 1] = nz; P[o + 3] = (P[o + 3] + dt * v / 1.25 / this.dur) % 1;
      const X = nx + this.cx, Z = nz + this.cz, Y = this.q[cel(nz) * GR + cel(nx)], dd = Math.hypot(X - w.x, Y + 0.9 - w.y, Z - w.z); if (dd > 22) { let fuori = false; for (const q of [p0, p1, p2, p3]) if (q[0] * X + q[1] * (Y + 0.9) + q[2] * Z + q[3] < -3) { fuori = true; break; } if (fuori) continue; }
      const T = P[o + 7], k = T * LIV + (dd < LD[0] ? 0 : dd < LD[1] ? 1 : 2), c2 = cont[k]++, a = B[k][0].array, b = B[k][1].array; a[c2 * 4] = X; a[c2 * 4 + 1] = Y; a[c2 * 4 + 2] = Z; a[c2 * 4 + 3] = y; b[c2 * 2] = T * FR + Math.floor(P[o + 3] * FR) % FR; b[c2 * 2 + 1] = this.sc[T];
    }
    for (let k = 0; k < B.length; k++) { const o = this.mesh[k], c2 = cont[k]; o.visible = c2 > 0; o.geometry.instanceCount = c2; if (c2) for (const [b, s] of [[B[k][0], 4], [B[k][1], 2]]) { b.clearUpdateRanges(); b.addUpdateRange(0, c2 * s); b.needsUpdate = true; } }
  }
  // ---- metodo nuovo: la scheda muove, schiva, sceglie il dettaglio e dice da sola quante disegnarne
  preparaGpu() {
    const S = this.S, D = S.D, M = TIPI * LIV, ci = Math.ceil(this.max / TIPI), st = (d, uso = 0) => { const b = D.createBuffer({ size: d.byteLength ?? d, usage: 128 | 8 | uso }); if (d.byteLength) D.queue.writeBuffer(b, 0, d); return b; };
    this.bP = st(this.P); this.bQ = st(this.q); this.bC = st(GR * GR * 4); this.bV = st(GR * GR * PIENA * 4); this.bI = st(M * ci * 32, 32); this.args0 = new Uint32Array(M * 5); this.mesh.forEach((o, k) => { this.args0[k * 5] = o.geometry.index.count; }); this.bA = st(M * 20, 256); this.ub = D.createBuffer({ size: 176, usage: 64 | 8 });
    const code = /* wgsl */`struct U { w: vec4f, pl: array<vec4f, 4>, c: vec2f, t: f32, dt: f32, n: u32, dur: f32, u0: f32, u1: f32, sc: array<vec4f, 2> }; struct Q { p: vec2f, a: f32, f: f32, m: vec2f, v: f32, k: f32 };
      @group(0) @binding(0) var<uniform> u: U; @group(0) @binding(1) var<storage, read_write> P: array<Q>; @group(0) @binding(2) var<storage, read> H: array<f32>; @group(0) @binding(3) var<storage, read_write> C: array<atomic<u32>>; @group(0) @binding(4) var<storage, read_write> V: array<u32>; @group(0) @binding(5) var<storage, read_write> I: array<array<vec4f, 2>>; @group(0) @binding(6) var<storage, read_write> A: array<atomic<u32>>;
      fn cel(v: f32) -> i32 { return clamp(i32(floor((v + ${(GR * CEL / 2).toFixed(2)}) / ${CEL})), 0, ${GR - 1}); }
      @compute @workgroup_size(64) fn pulisci(@builtin(global_invocation_id) g: vec3u) { if (g.x < ${GR * GR}u) { atomicStore(&C[g.x], 0u); } }
      @compute @workgroup_size(64) fn metti(@builtin(global_invocation_id) g: vec3u) { if (g.x >= u.n) { return; } let p = P[g.x].p; let k = u32(cel(p.y) * ${GR} + cel(p.x)); let j = atomicAdd(&C[k], 1u); if (j < ${PIENA}u) { V[k * ${PIENA}u + j] = g.x; } }
      @compute @workgroup_size(64) fn muovi(@builtin(global_invocation_id) g: vec3u) { let i = g.x; if (i >= u.n) { return; } var q = P[i]; var m = q.m - q.p; let l = length(m); if (l < 1.0) { let r = sqrt(fract(f32(i) * 0.7919 + u.t * 1.31)) * ${RAG}.0; let b = fract(f32(i) * 0.1047 + u.t * 0.977) * 6.2832; q.m = vec2f(cos(b), sin(b)) * r; } m /= max(l, 0.001);
        let ci = cel(q.p.x); let cj = cel(q.p.y); var s = vec2f(0.0); for (var j = max(0, cj - 1); j <= min(${GR - 1}, cj + 1); j++) { for (var k = max(0, ci - 1); k <= min(${GR - 1}, ci + 1); k++) { let c = u32(j * ${GR} + k); let n = min(atomicLoad(&C[c]), ${PIENA}u); for (var e = 0u; e < n; e++) { let o = V[c * ${PIENA}u + e]; if (o != i) { let d = q.p - P[o].p; let d2 = dot(d, d); if (d2 < 1.44 && d2 > 1e-6) { let r = sqrt(d2); s += d * (1.2 - r) / r; } } } } }
        m += s * 1.6; var da = atan2(m.x, m.y) - q.a; da -= round(da / 6.2832) * 6.2832; q.a += clamp(da, -3.0 * u.dt, 3.0 * u.dt); q.p += vec2f(sin(q.a), cos(q.a)) * q.v * u.dt; let r = length(q.p); if (r > ${RAG}.0) { q.p *= ${RAG}.0 / r; } q.f = fract(q.f + u.dt * q.v / 1.25 / u.dur); P[i] = q;
        let X = vec3f(q.p.x + u.c.x, H[cel(q.p.y) * ${GR} + cel(q.p.x)], q.p.y + u.c.y); let d = distance(X + vec3f(0.0, 0.9, 0.0), u.w.xyz); if (d > 22.0) { for (var e = 0; e < 4; e++) { if (dot(u.pl[e], vec4f(X + vec3f(0.0, 0.9, 0.0), 1.0)) < -3.0) { return; } } }
        let T = u32(q.k); let k = T * ${LIV}u + select(select(2u, 1u, d < ${LD[1]}.0), 0u, d < ${LD[0]}.0); let j = atomicAdd(&A[k * 5u + 1u], 1u); I[k * ${ci}u + j] = array<vec4f, 2>(vec4f(X, q.a), vec4f(f32(T * ${FR}u + u32(q.f * ${FR}.0) % ${FR}u), u.sc[T / 4u][T % 4u], 0.0, 0.0)); }`;
    const md = D.createShaderModule({ code }), bl = D.createBindGroupLayout({ entries: [0, 1, 2, 3, 4, 5, 6].map((b) => ({ binding: b, visibility: 4, buffer: { type: !b ? 'uniform' : b === 2 ? 'read-only-storage' : 'storage' } })) }), la = D.createPipelineLayout({ bindGroupLayouts: [bl] }); this.pp = ['pulisci', 'metti', 'muovi'].map((e) => D.createComputePipeline({ layout: la, compute: { module: md, entryPoint: e } })); this.bg = D.createBindGroup({ layout: bl, entries: [this.ub, this.bP, this.bQ, this.bC, this.bV, this.bI, this.bA].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    this.mesh.forEach((o, k) => { const f = S.finestra(this.bI, k * ci * 32); f.indiretta = { gpu: this.bA, off: k * 20 }; const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(8), 8, 1), a = new THREE.InterleavedBufferAttribute(ib, 4, 0), b = new THREE.InterleavedBufferAttribute(ib, 2, 4); o.geometry.setAttribute('iA', a); o.geometry.setAttribute('iB', b); o.geometry.instanceCount = 1; ib._finestra = f; });
    this.fin = this.mesh.map((o) => o.geometry.attributes.iA.data); this.legato = false;
  }
  lega() {   // alla prima volta three.js crea i suoi buffer: al loro posto si mettono le finestre sulla memoria che scrive la scheda
    const S = this.S, fila = this.fin, bd = S.bufferData.bind(S); S.bufferData = (t, d, u) => { const ib = fila.find((q) => q.array === d); if (ib) { const b = S.buf(t); Object.assign(b, ib._finestra, { id: b.id, v: 1 }); return; } bd(t, d, u); }; this.legato = true;
  }
  passoGpu(dt, w, pl) {
    if (!this.legato) this.lega(); const D = this.S.D, f = new Float32Array(44); f.set([w.x, w.y, w.z, 1], 0); pl.forEach((q, i) => f.set(q, 4 + i * 4)); f.set([this.cx, this.cz, this.t, dt], 20); new Uint32Array(f.buffer)[24] = this.n; f[25] = this.dur; f.set(this.sc, 28); D.queue.writeBuffer(this.ub, 0, f); D.queue.writeBuffer(this.bA, 0, this.args0);
    const p = this.S.conti().beginComputePass(); p.setBindGroup(0, this.bg); [GR * GR, this.n, this.n].forEach((n, i) => { p.setPipeline(this.pp[i]); p.dispatchWorkgroups(Math.ceil(n / 64)); }); p.end();
  }
}
