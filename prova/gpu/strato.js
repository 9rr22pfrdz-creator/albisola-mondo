// Strato WebGL su WebGPU (prova del passo 1, gennaio 2027). Si presenta al gioco come un contesto WebGL 2: three.js e i file del gioco gli danno gli stessi comandi di
// sempre, lui li raccoglie e li dà alla scheda grafica con WebGPU. Gli effetti li traduce traduci.js. Così il gioco intero gira col metodo nuovo senza
// cambiare una riga, e chi non ha WebGPU continua col WebGL vero. Copre solo i comandi che il gioco usa (elenco raccolto in piazza Dante di giorno e di sera).
// Le regole che lo tengono veloce:
//  - lo stato si guarda solo quando si disegna, e ogni combinazione già vista è un numero (pipeline già pronta);
//  - le uniformi di tutto il fotogramma stanno in una memoria sola, scritta una volta alla fine; ogni disegno dice solo a che punto leggere;
//  - un passaggio di disegno si apre tardi e si chiude tardi: pulizie e copie ci si fondono dentro.
// Le immagini disegnate restano come in WebGL (la prima riga è quella in basso): la tela sullo schermo si raddrizza con lo stile della pagina (scaleY(-1)).
import { prepara, testo, apriNaga } from './traduci.js';

const K = {}; for (const n of Object.getOwnPropertyNames(WebGL2RenderingContext)) if (typeof WebGL2RenderingContext[n] === 'number') K[n] = WebGL2RenderingContext[n];
const USO = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC | GPUTextureUsage.RENDER_ATTACHMENT;
// formato WebGL -> [formato WebGPU, byte per punto, classe: f filtrabile, n non filtrabile, u intero, d profondità]
const FMT = { [K.RGBA8]: ['rgba8unorm', 4, 'f'], [K.SRGB8_ALPHA8]: ['rgba8unorm-srgb', 4, 'f'], [K.RG8]: ['rg8unorm', 2, 'f'], [K.R8]: ['r8unorm', 1, 'f'], [K.RGBA16F]: ['rgba16float', 8, 'f'], [K.RG16F]: ['rg16float', 4, 'f'], [K.R16F]: ['r16float', 2, 'f'], [K.RGBA32F]: ['rgba32float', 16, 'n'], [K.R32F]: ['r32float', 4, 'n'], [K.RG32F]: ['rg32float', 8, 'n'],
  [K.RGBA32UI]: ['rgba32uint', 16, 'u'], [K.R32UI]: ['r32uint', 4, 'u'], [K.RGBA8UI]: ['rgba8uint', 4, 'u'], [K.RGB565]: ['rgba8unorm', 4, 'f'], [K.RGB8]: ['rgba8unorm', 4, 'f'], [K.DEPTH_COMPONENT16]: ['depth16unorm', 2, 'd'], [K.DEPTH_COMPONENT24]: ['depth24plus', 4, 'd'], [K.DEPTH_COMPONENT32F]: ['depth32float', 4, 'd'], [K.DEPTH24_STENCIL8]: ['depth24plus-stencil8', 4, 'd'], [K.R11F_G11F_B10F]: ['rg11b10ufloat', 4, 'f'] };
const PASSO = 256, PEZZO = 4 << 20;
const TIPO = { float: K.FLOAT, vec2: K.FLOAT_VEC2, vec3: K.FLOAT_VEC3, vec4: K.FLOAT_VEC4, int: K.INT, ivec2: K.INT_VEC2, ivec3: K.INT_VEC3, ivec4: K.INT_VEC4, uint: K.UNSIGNED_INT, uvec2: K.UNSIGNED_INT_VEC2, uvec3: K.UNSIGNED_INT_VEC3, uvec4: K.UNSIGNED_INT_VEC4, bool: K.BOOL, mat2: K.FLOAT_MAT2, mat3: K.FLOAT_MAT3, mat4: K.FLOAT_MAT4,
  sampler2D: K.SAMPLER_2D, sampler3D: K.SAMPLER_3D, samplerCube: K.SAMPLER_CUBE, sampler2DArray: K.SAMPLER_2D_ARRAY, sampler2DShadow: K.SAMPLER_2D_SHADOW, usampler2D: K.UNSIGNED_INT_SAMPLER_2D };
const CONFR = { [K.NEVER]: 'never', [K.LESS]: 'less', [K.EQUAL]: 'equal', [K.LEQUAL]: 'less-equal', [K.GREATER]: 'greater', [K.NOTEQUAL]: 'not-equal', [K.GEQUAL]: 'greater-equal', [K.ALWAYS]: 'always' };
const FATT = { [K.ZERO]: 'zero', [K.ONE]: 'one', [K.SRC_COLOR]: 'src', [K.ONE_MINUS_SRC_COLOR]: 'one-minus-src', [K.SRC_ALPHA]: 'src-alpha', [K.ONE_MINUS_SRC_ALPHA]: 'one-minus-src-alpha', [K.DST_COLOR]: 'dst', [K.ONE_MINUS_DST_COLOR]: 'one-minus-dst', [K.DST_ALPHA]: 'dst-alpha', [K.ONE_MINUS_DST_ALPHA]: 'one-minus-dst-alpha', [K.SRC_ALPHA_SATURATE]: 'src-alpha-saturated', [K.CONSTANT_COLOR]: 'constant', [K.ONE_MINUS_CONSTANT_COLOR]: 'one-minus-constant' };
const OPER = { [K.FUNC_ADD]: 'add', [K.FUNC_SUBTRACT]: 'subtract', [K.FUNC_REVERSE_SUBTRACT]: 'reverse-subtract', [K.MIN]: 'min', [K.MAX]: 'max' };
const AVV = { [K.REPEAT]: 'repeat', [K.CLAMP_TO_EDGE]: 'clamp-to-edge', [K.MIRRORED_REPEAT]: 'mirror-repeat' };
let NUM = 1;

class Strato {
  constructor(disp, tela, attr, naga) {
    Object.assign(this, { D: disp, Q: disp.queue, canvas: tela, attr, naga, drawingBufferColorSpace: 'srgb', unpackColorSpace: 'srgb' });
    this.ctx = tela.getContext('webgpu'); this.ctx.configure({ device: disp, format: 'rgba8unorm', alphaMode: 'opaque', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC }); tela.style.transform = 'scaleY(-1)';
    this.S = { blend: false, bs: K.ONE, bd: K.ZERO, as: K.ONE, ad: K.ZERO, be: K.FUNC_ADD, ae: K.FUNC_ADD, depth: false, df: K.LESS, dw: true, cull: false, cf: K.BACK, ff: K.CCW, cm: 15, po: false, pf: 0, pu: 0, sci: false, cop: false };
    this.vp = [0, 0, tela.width, tela.height]; this.sb = [0, 0, tela.width, tela.height]; this.zr = [0, 1]; this.cc = [0, 0, 0, 0]; this.cd = 1; this.pix = {}; this.sporco = true; this.stati = new Map(); this.forme = new Map(); this.campi = new Map();
    this.unita = Array.from({ length: 32 }, () => ({})); this.att = 0; this.verT = 1; this.vaoBase = this.nuovoVao(); this.vao = this.vaoBase; this.arr = null; this.prog = null; this.fbD = null; this.fbR = null; this.rb = null;
    this.schermo = { id: 0, sch: true, pend: {}, giri: [], giro: 0 }; this.P = null; this.enc = null; this.seriale = 1; this.fot = 0;
    this.anelli = []; this.an = null; this.nuovoAnello(); this.conta = { disegni: 0, pipeline: 0, invii: 0, traduzioni: 0, msTrad: 0, passi: 0 };
    this.vuoti = {}; this.mip = new Map(); disp.addEventListener('uncapturederror', (e) => { if (this.errori.length < 40) this.errori.push(e.error.message); console.error('WebGPU:', e.error.message.slice(0, 1500)); }); this.errori = [];
    disp.lost.then((i) => { this.persa = i.message || i.reason; console.error('scheda grafica persa', this.persa); });
  }
  // ------------------------------------------------------------ domande
  getContextAttributes() { return this.attr; }
  isContextLost() { return !!this.persa; }
  getSupportedExtensions() { return ['EXT_color_buffer_float']; }
  getExtension(n) { return { EXT_color_buffer_float: {}, EXT_color_buffer_half_float: {}, OES_texture_float_linear: this.D.features.has('float32-filterable') ? {} : null, EXT_texture_filter_anisotropic: { TEXTURE_MAX_ANISOTROPY_EXT: 34046, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047 }, KHR_parallel_shader_compile: { COMPLETION_STATUS_KHR: 37297 }, WEBGL_multi_draw: this.multi || (this.multi = { multiDrawElementsWEBGL: (m, c, co, t, o, oo, n) => { for (let i = 0; i < n; i++) this.disegna(m, t, c[co + i], o[oo + i], 1); }, multiDrawArraysWEBGL: (m, o, oo, c, co, n) => { for (let i = 0; i < n; i++) this.disegna(m, 0, c[co + i], o[oo + i], 1); } }) }[n] || null; }
  getParameter(p) {
    const L = this.D.limits; switch (p) {
      case K.VERSION: return 'WebGL 2.0 (strato WebGPU)'; case K.RENDERER: return 'WebGPU'; case K.MAX_TEXTURE_IMAGE_UNITS: case K.MAX_VERTEX_TEXTURE_IMAGE_UNITS: return 16; case K.MAX_COMBINED_TEXTURE_IMAGE_UNITS: return 32; case K.MAX_TEXTURE_SIZE: case K.MAX_CUBE_MAP_TEXTURE_SIZE: return L.maxTextureDimension2D; case K.MAX_VERTEX_ATTRIBS: return 16;
      case K.MAX_VERTEX_UNIFORM_VECTORS: case K.MAX_FRAGMENT_UNIFORM_VECTORS: return 1024; case K.MAX_VARYING_VECTORS: return 15; case K.MAX_SAMPLES: return 4; case K.MAX_UNIFORM_BUFFER_BINDINGS: return 24; case 34047: return 16; case K.SCISSOR_BOX: return this.sb; case K.VIEWPORT: return this.vp;
      case K.IMPLEMENTATION_COLOR_READ_FORMAT: return K.RGBA; case K.IMPLEMENTATION_COLOR_READ_TYPE: return K.UNSIGNED_BYTE; default: return this.pix[p] || 0; } }
  getShaderPrecisionFormat() { return { precision: 23, rangeMin: 127, rangeMax: 127 }; }
  getError() { return 0; } checkFramebufferStatus() { return K.FRAMEBUFFER_COMPLETE; } getShaderInfoLog() { return ''; } getProgramInfoLog(p) { return p.errore || ''; } getShaderParameter() { return true; } isShader() { return true; }
  createQuery() { return {}; } deleteQuery() {} beginQuery(t, q) { this.q = q; } endQuery() { this.q = null; } getQuery() { return this.q || null; } getQueryParameter() { return 1; }
  fenceSync() { return {}; } clientWaitSync() { return K.ALREADY_SIGNALED; } deleteSync() {} flush() {} finish() {} getBufferSubData() {} readPixels() { this.letture = (this.letture || 0) + 1; } hint() {} lineWidth() {} makeXRCompatible() {}
  clearStencil() {} stencilMask() {} stencilFunc() {} stencilOp() {} blendColor() {} drawBuffers() {} bindBufferBase() {} getUniformBlockIndex() { return -1; } uniformBlockBinding() {} getShaderSource(s) { return s.src; }
  // ------------------------------------------------------------ stato
  interr(c, v) { const S = this.S, k = c === K.BLEND ? 'blend' : c === K.DEPTH_TEST ? 'depth' : c === K.CULL_FACE ? 'cull' : c === K.POLYGON_OFFSET_FILL ? 'po' : c === K.SCISSOR_TEST ? 'sci' : c === K.SAMPLE_ALPHA_TO_COVERAGE ? 'cop' : ''; if (k && S[k] !== v) { S[k] = v; if (k === 'sci') this.taglio = true; else this.sporco = true; } }
  enable(c) { this.interr(c, true); } disable(c) { this.interr(c, false); }
  blendFunc(a, b) { this.blendFuncSeparate(a, b, a, b); } blendFuncSeparate(a, b, c, d) { const S = this.S; S.bs = a; S.bd = b; S.as = c; S.ad = d; this.sporco = true; }
  blendEquation(a) { this.S.be = this.S.ae = a; this.sporco = true; } blendEquationSeparate(a, b) { this.S.be = a; this.S.ae = b; this.sporco = true; }
  depthFunc(f) { this.S.df = f; this.sporco = true; } depthMask(v) { this.S.dw = v; this.sporco = true; } cullFace(f) { this.S.cf = f; this.sporco = true; } frontFace(f) { this.S.ff = f; this.sporco = true; }
  colorMask(r, g, b, a) { this.S.cm = (r ? 1 : 0) | (g ? 2 : 0) | (b ? 4 : 0) | (a ? 8 : 0); this.sporco = true; } polygonOffset(f, u) { this.S.pf = f; this.S.pu = u; this.sporco = true; }
  viewport(x, y, w, h) { this.vp = [x, y, w, h]; this.taglio = true; } scissor(x, y, w, h) { this.sb = [x, y, w, h]; this.taglio = true; } depthRange(a, b) { this.zr = [a, b]; this.taglio = true; }
  clearColor(r, g, b, a) { this.cc = [r, g, b, a]; } clearDepth(d) { this.cd = d; } pixelStorei(k, v) { this.pix[k] = typeof v === 'boolean' ? +v : v; }
  // ------------------------------------------------------------ memoria dei vertici
  createBuffer() { return { id: NUM++, gpu: null, n: 0, uso: 0 }; }
  deleteBuffer(b) { if (b && b.gpu) { const g = b.gpu; b.gpu = null; this.butta(g); } if (b && b.largo) { this.butta(b.largo.gpu); b.largo = null; } }
  butta(g) { if (this.enc) (this.dopo || (this.dopo = [])).push(g); else g.destroy(); }
  bindBuffer(t, b) { if (t === K.ELEMENT_ARRAY_BUFFER) { this.vao.ind = b; } else this.arr = b; }
  buf(t) { return t === K.ELEMENT_ARRAY_BUFFER ? this.vao.ind : this.arr; }
  bufferData(t, d) {
    const b = this.buf(t), n = typeof d === 'number' ? d : d.byteLength, m = Math.max(4, (n + 3) & ~3); if (b.gpu && (b.gpu.size !== m || b.uso === this.seriale)) this.deleteBuffer(b);
    if (!b.gpu) { b.gpu = this.D.createBuffer({ size: m, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST | GPUBufferUsage.STORAGE }); b.v = NUM++; } b.n = n;
    if (typeof d !== 'number') { this.scriviB(b, 0, d); b.src = (d instanceof Int8Array || d instanceof Uint8Array) && d.length < 4e6 ? d.slice() : null; if (b.largo) { this.butta(b.largo.gpu); b.largo = null; } }
  }
  bufferSubData(t, o, d, so = 0, len) { const b = this.buf(t), v = len === undefined && !so ? d : d.subarray(so, len === undefined || !len ? undefined : so + len); if (!v.byteLength) return; if (b.uso === this.seriale) this.invia(); this.scriviB(b, o, v); if (b.src) { b.src.set(new b.src.constructor(v.buffer, v.byteOffset, v.byteLength), o); if (b.largo) { this.butta(b.largo.gpu); b.largo = null; } } }
  scriviB(b, o, v) { const n = v.byteLength; if (!(n & 3) && !(o & 3)) { this.Q.writeBuffer(b.gpu, o, v.buffer, v.byteOffset, n); return; } const a = o & ~3, t = new Uint8Array(((o + n + 3) & ~3) - a); t.set(new Uint8Array(v.buffer, v.byteOffset, n), o - a); this.Q.writeBuffer(b.gpu, a, t); }
  nuovoVao() { return { id: NUM++, a: [], ind: null, v: 1 }; }
  createVertexArray() { return this.nuovoVao(); } deleteVertexArray() {} bindVertexArray(v) { this.vao = v || this.vaoBase; }
  va(i) { const v = this.vao; v.v++; return v.a[i] || (v.a[i] = { on: false, b: null, n: 4, t: K.FLOAT, norm: false, s: 0, o: 0, d: 0, int: false }); }
  enableVertexAttribArray(i) { this.va(i).on = true; } disableVertexAttribArray(i) { this.va(i).on = false; } vertexAttribDivisor(i, d) { this.va(i).d = d; }
  vertexAttribPointer(i, n, t, norm, s, o) { Object.assign(this.va(i), { b: this.arr, n, t, norm, s, o, int: false }); } vertexAttribIPointer(i, n, t, s, o) { Object.assign(this.va(i), { b: this.arr, n, t, norm: false, s, o, int: true }); }
  vertexAttrib1fv() {} vertexAttrib2fv() {} vertexAttrib3fv() {} vertexAttrib4fv() {}
  // come sta in memoria un attributo: formato da leggere, da dove, e come si ricava il valore che vuole lo shader
  forma(a, t) {
    const q = a.t === K.FLOAT ? 4 : a.t === K.BYTE || a.t === K.UNSIGNED_BYTE ? 1 : a.t === K.SHORT || a.t === K.UNSIGNED_SHORT ? 2 : 4, seg = a.t === K.BYTE || a.t === K.SHORT || a.t === K.INT, pz = a.s || a.n * q; let o = a.o, n = a.n, f, lt, base = '$';
    if (q === 4) { f = (a.t === K.FLOAT ? 'float32' : seg ? 'sint32' : 'uint32') + (n > 1 ? 'x' + n : ''); lt = [a.t === K.FLOAT ? 'float' : seg ? 'int' : 'uint', 'vec', 'vec', 'vec'][n > 1 ? 1 : 0]; lt = n > 1 ? (a.t === K.FLOAT ? 'vec' : seg ? 'ivec' : 'uvec') + n : lt; }
    else { const g = o & 3, sal = g / q, tot = q === 2 && sal + n <= 2 ? 2 : 4; o -= g; f = (a.norm ? (seg ? 'snorm' : 'unorm') : seg ? 'sint' : 'uint') + q * 8 + 'x' + tot; lt = (a.norm ? 'vec' : seg ? 'ivec' : 'uvec') + tot; if (sal || n < tot) base = '$.' + 'xyzw'.slice(sal, sal + n); }
    const m = /(\d)$/.exec(t), vn = m ? +m[1] : 1, c = vn <= n ? (vn < n && vn > 0 ? (n > 1 ? `(${base}).${'xyzw'.slice(0, vn)}` : base) : base) : `${base}${vn - n > 1 ? ', 0'.repeat(vn - n - (vn === 4 ? 1 : 0)) : ''}${vn === 4 ? ', 1' : vn - n === 1 ? ', 0' : ''}`;
    return { f, t: lt, e: c, o, s: pz };
  }
  // un buffer con passo che non è multiplo di 4 (normali a tre byte, posizioni a due): si copia largo
  allarga(b, s) { if (!b.largo || b.largo.s !== s) { const r = b.src || new Int8Array(b.n), n = Math.floor(r.length / s), q = (s + 3) & ~3, u = new Uint8Array(n * q), v = new Uint8Array(r.buffer, r.byteOffset, r.byteLength); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) u[i * q + j] = v[i * s + j]; const g = this.D.createBuffer({ size: Math.max(4, u.length), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }); this.Q.writeBuffer(g, 0, u); b.largo = { gpu: g, s, q, v: NUM++ }; } return b.largo; }
  legaVao(v, p, punti) {   // elenco dei buffer da collegare e forma dei vertici, per questo programma
    const k = p.id * 2 + (punti ? 1 : 0); if (v.kk === k && v.vv === v.v) return v.L; const L = { buf: [], des: [], forma: {}, k: '' }, grup = new Map();
    for (const a of p.E.att) for (let c = 0; c < a.c; c++) {
      const A = v.a[a.l + c], n = a.c > 1 ? a.n + c : a.n; if (!A || !A.on || !A.b) { if (a.c > 1) L.forma[n] = { t: 'vec' + a.c, e: '$' }; L.manca = true; continue; }
      const F = this.forma(A, a.c > 1 ? 'vec' + a.c : a.t); let largo = 0; if (F.s & 3) { largo = F.s; F.s = (F.s + 3) & ~3; }
      const bo = Math.floor(F.o / F.s) * F.s, gk = `${A.b.id}/${F.s}/${A.d}/${bo}`; let g = grup.get(gk); if (!g) { g = { i: L.buf.length, d: { arrayStride: F.s, stepMode: A.d || punti ? 'instance' : 'vertex', attributes: [] } }; grup.set(gk, g); L.buf.push({ b: A.b, o: bo, largo }); L.des.push(g.d); }
      g.d.attributes.push({ shaderLocation: a.l + c, offset: F.o - bo, format: F.f }); L.forma[n] = { t: F.t, e: F.e };
    }
    // più elenchi di quelli che la scheda accetta (8 di solito): gli ultimi si leggono dallo shader come memoria qualunque
    const mx = this.D.limits.maxVertexBuffers; if (L.buf.length > mx) { L.tira = []; for (let i = L.buf.length - 1; i >= 0 && L.buf.length > mx; i--) { const b = L.buf[i], d = L.des[i]; if (b.o || b.largo || d.attributes.length > 1 || (!punti && d.stepMode === 'vertex' && d.attributes[0].shaderLocation < 3)) continue; const a = d.attributes[0], n = [...p.E.att].flatMap((q) => (q.c > 1 ? Array.from({ length: q.c }, (_, j) => [q.n + j, q.l + j]) : [[q.n, q.l]])).find((q) => q[1] === a.shaderLocation)[0]; Object.assign(L.forma[n], { tira: L.tira.length, f: a.format, s: d.arrayStride >> 2, o: a.offset >> 2, ist: d.stepMode === 'instance' }); L.tira.push(b.b); L.buf.splice(i, 1); L.des.splice(i, 1); } }
    L.ind = (L.buf.find((q) => q.b.indiretta) || { b: {} }).b.indiretta;
    const s = JSON.stringify([L.des, L.forma]); let id = this.forme.get(s); if (!id) this.forme.set(s, id = this.forme.size + 1); L.id = id; v.kk = k; v.vv = v.v; v.L = L; return L;
  }
  // ------------------------------------------------------------ programmi
  createShader(t) { return { t, src: '' }; } shaderSource(s, x) { s.src = x; } compileShader() {} deleteShader() {} detachShader() {} createProgram() { return { id: NUM++, sh: [], fissi: {} }; } attachShader(p, s) { p.sh.push(s); } bindAttribLocation() {} deleteProgram(p) { p.morto = true; }
  linkProgram(p) {
    const t0 = performance.now(); p.pipe = new Map(); p.vs = new Map(); p.gruppi = new Map(); p.cam = new Map();
    try {
      const v = p.sh.find((s) => s.t === K.VERTEX_SHADER).src, f = p.sh.find((s) => s.t === K.FRAGMENT_SHADER).src, E = p.E = prepara(v, f); p.fs = this.D.createShaderModule({ code: this.naga(testo(E, 1), 1) });
      p.dati = E.stadi.map((s) => { const b = new ArrayBuffer(s.byte); return { b, f: new Float32Array(b), i: new Int32Array(b), u: new Uint32Array(b), n: s.byte, sp: true, off: 0, an: null, ser: 0 }; });
      const U = new Map(); for (const u of E.uni) { let g = U.get(u.n); if (!g) U.set(u.n, g = { n: u.n, t: u.t, size: u.a || 1, L: [], p }); g.L.push(u); } p.uni = U; p.att = E.att; p.un = new Int32Array(E.tex.length);
      for (const t of E.tex) if (!t.j) U.set(t.n, { n: t.n, t: t.t, size: E.tex.filter((q) => q.a && q.a === t.a).length || 1, tex: t, p }); p.el = [...U.values()]; p.ok = true;
      const D = this.D; p.g0 = D.createBindGroupLayout({ entries: [0, 1].map((k) => ({ binding: k, visibility: k ? GPUShaderStage.FRAGMENT : GPUShaderStage.VERTEX, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: p.dati[k].n } })) });
    } catch (e) { p.errore = String(e.message).slice(0, 900); p.ok = false; p.el = []; p.att = []; console.error('effetto non tradotto', p.errore); this.errori.push(p.errore); }
    this.conta.traduzioni++; this.conta.msTrad += performance.now() - t0;
  }
  getProgramParameter(p, k) { return k === K.ACTIVE_UNIFORMS ? p.el.length : k === K.ACTIVE_ATTRIBUTES ? p.att.length : k === K.LINK_STATUS ? p.ok : true; }
  getActiveUniform(p, i) { const u = p.el[i]; return { name: u.n, type: TIPO[u.t], size: u.size }; } getActiveAttrib(p, i) { const a = p.att[i]; return { name: a.n, type: TIPO[a.t], size: 1 }; }
  getUniformLocation(p, n) { return (p.uni && (p.uni.get(n) || p.uni.get(n + '[0]'))) || null; } getAttribLocation(p, n) { const a = p.att.find((q) => q.n === n); return a ? a.l : -1; }
  useProgram(p) { this.prog = p; }
  // scrive una uniforme nei blocchi del programma: c colonne di r numeri
  met(l, v, r, c, vista) { if (!l) return; if (l.tex) { this.unitaDi(l, v); return; } for (const u of l.L) { const d = l.p.dati[u.st], A = d[vista]; let o = u.o >> 2; const n = Math.min(u.a || 1, v.length / (r * c) | 0 || 1), ps = c > 1 ? 4 : r, pa = u.a ? u.p >> 2 : 0; for (let e = 0, q = 0; e < n; e++, o += pa) for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) A[o + j * ps + i] = v[q++]; d.sp = true; } }
  unitaDi(l, v) { const p = l.p; for (let j = 0; j < l.size; j++) { const x = v.length === undefined ? v : v[j]; if (p.un[l.tex.i + j] !== x) { p.un[l.tex.i + j] = x; p.vt = 0; } } }
  uno(l, a, vista) { if (!l) return; if (l.tex) { this.unitaDi(l, a); return; } for (const u of l.L) { const d = l.p.dati[u.st]; d[vista][u.o >> 2] = a; d.sp = true; } }
  uniform1f(l, a) { this.uno(l, a, 'f'); } uniform1i(l, a) { this.uno(l, a, 'i'); } uniform1ui(l, a) { this.uno(l, a, 'u'); } uniform1fv(l, v) { this.met(l, v, 1, 1, 'f'); } uniform1iv(l, v) { this.met(l, v, 1, 1, 'i'); } uniform1uiv(l, v) { this.met(l, v, 1, 1, 'u'); }
  uniform2f(l, a, b) { this.met(l, [a, b], 2, 1, 'f'); } uniform3f(l, a, b, c) { this.met(l, [a, b, c], 3, 1, 'f'); } uniform4f(l, a, b, c, d) { this.met(l, [a, b, c, d], 4, 1, 'f'); }
  uniform2fv(l, v) { this.met(l, v, 2, 1, 'f'); } uniform3fv(l, v) { this.met(l, v, 3, 1, 'f'); } uniform4fv(l, v) { this.met(l, v, 4, 1, 'f'); } uniform2iv(l, v) { this.met(l, v, 2, 1, 'i'); } uniform3iv(l, v) { this.met(l, v, 3, 1, 'i'); } uniform4iv(l, v) { this.met(l, v, 4, 1, 'i'); } uniform4uiv(l, v) { this.met(l, v, 4, 1, 'u'); }
  uniformMatrix2fv(l, t, v) { this.met(l, v, 2, 2, 'f'); } uniformMatrix3fv(l, t, v) { this.met(l, v, 3, 3, 'f'); } uniformMatrix4fv(l, t, v) { this.met(l, v, 4, 4, 'f'); }
  nuovoAnello() { const a = { b: this.D.createBuffer({ size: PEZZO, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), c: new Uint8Array(PEZZO), o: 0, da: 0, id: NUM++ }; this.anelli.push(a); this.an = a; return a; }
  // ------------------------------------------------------------ immagini
  createTexture() { return { id: NUM++, gpu: null, par: {}, uso: 0, v: 0 }; } deleteTexture(t) { if (t && t.gpu) { this.butta(t.gpu); t.gpu = null; t.v++; this.verT++; } }
  activeTexture(u) { this.att = u - K.TEXTURE0; } dove(t) { return t >= K.TEXTURE_CUBE_MAP_POSITIVE_X && t <= K.TEXTURE_CUBE_MAP_NEGATIVE_Z ? K.TEXTURE_CUBE_MAP : t; }
  bindTexture(t, x) { const u = this.unita[this.att]; if (u[t] !== x) { u[t] = x; this.verT++; } if (x && !x.t) x.t = t; } tx(t) { return this.unita[this.att][this.dove(t)]; }
  texParameteri(t, k, v) { const x = this.tx(t); if (x && x.par[k] !== v) { x.par[k] = v; x.smp = null; this.verT++; } } texParameterf(t, k, v) { this.texParameteri(t, k, v); }
  fatta(x, f, w, h, d, liv) { liv |= 0; const F = FMT[f]; if (!F) throw new Error('formato immagine ' + f); if (x.gpu) this.butta(x.gpu); x.F = F; x.w = w; x.h = h; x.d = d; x.liv = liv; x.viste = null; x.v++; this.verT++; x.gpu = this.D.createTexture({ size: [w, h, x.t === K.TEXTURE_CUBE_MAP ? 6 : d], format: F[0], mipLevelCount: liv, dimension: x.t === K.TEXTURE_3D ? '3d' : '2d', usage: x.t === K.TEXTURE_3D ? USO & ~GPUTextureUsage.RENDER_ATTACHMENT : USO }); }
  texStorage2D(t, liv, f, w, h) { this.fatta(this.tx(t), f, w, h, 1, liv); } texStorage3D(t, liv, f, w, h, d) { this.fatta(this.tx(t), f, w, h, d, liv); }
  texImage2D(t, l, f, ...r) {
    const x = this.tx(t), cop = r.length < 5, [w, h] = cop ? [r[2].width, r[2].height] : r; const F = f === K.RGBA ? K.RGBA8 : f === K.DEPTH_COMPONENT ? K.DEPTH_COMPONENT24 : f;
    if (!l && (!x.gpu || x.w !== w || x.h !== h || x.f0 !== F)) { const m = x.par[K.TEXTURE_MIN_FILTER]; this.fatta(x, F, w, h, 1, m === K.LINEAR || m === K.NEAREST ? 1 : Math.floor(Math.log2(Math.max(w, h))) + 1); x.f0 = F; }
    if (cop) this.copia(x, t, l, 0, 0, w, h, r[2]); else if (r[5]) this.carica(x, t, l, 0, 0, 0, w, h, 1, r[5]);
  }
  texImage3D(t, l, f, w, h, d, b, f2, ty, dati) { const x = this.tx(t); this.fatta(x, f === K.RGBA ? K.RGBA8 : f, w, h, d, 1); if (dati) this.carica(x, t, l, 0, 0, 0, w, h, d, dati); }
  texSubImage2D(t, l, x, y, ...r) { const T = this.tx(t); if (r.length === 3) this.copia(T, t, l, x, y, r[2].videoWidth || r[2].naturalWidth || r[2].width, r[2].naturalHeight || r[2].height, r[2]); else { const [w, h, , , d, so] = r; if (ArrayBuffer.isView(d)) this.carica(T, t, l, x, y, 0, w, h, 1, so ? d.subarray(so) : d); else if (d) this.copia(T, t, l, x, y, w, h, d); } }
  texSubImage3D(t, l, x, y, z, w, h, d, f, ty, dati) { const T = this.tx(t); if (ArrayBuffer.isView(dati)) this.carica(T, t, l, x, y, z, w, h, d, dati); }
  faccia(t) { return t >= K.TEXTURE_CUBE_MAP_POSITIVE_X && t <= K.TEXTURE_CUBE_MAP_NEGATIVE_Z ? t - K.TEXTURE_CUBE_MAP_POSITIVE_X : 0; }
  prima(x) { if (x.uso === this.seriale || x.pre === this.seriale) this.invia(); }   // si sta per scrivere dove questo fotogramma ha già letto: prima parte quello che c'è
  carica(x, t, l, ox, oy, oz, w, h, d, v) {
    this.prima(x); const P = this.pix, bp = x.F[1], rl = P[K.UNPACK_ROW_LENGTH] || w, br = rl * bp, da = ((P[K.UNPACK_SKIP_ROWS] || 0) * rl + (P[K.UNPACK_SKIP_PIXELS] || 0)) * bp, ih = P[K.UNPACK_IMAGE_HEIGHT] || h; let b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    if (P[K.UNPACK_FLIP_Y_WEBGL] && d === 1) { const u = new Uint8Array(br * h); for (let j = 0; j < h; j++) u.set(b.subarray(da + j * br, da + j * br + br), (h - 1 - j) * br); this.Q.writeTexture({ texture: x.gpu, mipLevel: l, origin: [ox, oy, oz + this.faccia(t)] }, u, { bytesPerRow: br, rowsPerImage: h }, [w, h, d]); return; }
    this.Q.writeTexture({ texture: x.gpu, mipLevel: l, origin: [ox, oy, oz + this.faccia(t)] }, b, { offset: da, bytesPerRow: br, rowsPerImage: ih }, [w, h, d]);
  }
  copia(x, t, l, ox, oy, w, h, s) { if (!w || !h) return; this.prima(x); const P = this.pix; if (s.data && s.width && !s.getContext) { this.carica(x, t, l, ox, oy, 0, w, h, 1, s.data); return; } this.Q.copyExternalImageToTexture({ source: s, flipY: !!P[K.UNPACK_FLIP_Y_WEBGL], origin: [P[K.UNPACK_SKIP_PIXELS] || 0, P[K.UNPACK_SKIP_ROWS] || 0] }, { texture: x.gpu, mipLevel: l, origin: [ox, oy, this.faccia(t)], premultipliedAlpha: !!P[K.UNPACK_PREMULTIPLY_ALPHA_WEBGL] }, [w, h]); }
  generateMipmap(t) {
    const x = this.tx(t); if (!x.gpu || x.liv < 2 || x.F[2] !== 'f' || x.t === K.TEXTURE_3D) return; const dopo = x.uso === this.seriale; if (dopo) this.chiudi(); const E = dopo ? this.cod() : this.pre || (this.cod(), this.pre = this.D.createCommandEncoder()), D = this.D;   // se questo fotogramma non l'ha ancora letta si prepara prima di tutto il resto, senza spezzare il passaggio in corso
    let m = this.mip.get(x.F[0]);
    if (!m) { const md = this.mm || (this.mm = D.createShaderModule({ code: '@group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var s: sampler; struct V { @builtin(position) p: vec4f, @location(0) u: vec2f }; @vertex fn v(@builtin(vertex_index) i: u32) -> V { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return V(vec4f(q * 2.0 - 1.0, 0.0, 1.0), vec2f(q.x, 1.0 - q.y)); } @fragment fn f(a: V) -> @location(0) vec4f { return textureSample(t, s, a.u); }' })); m = D.createRenderPipeline({ layout: 'auto', vertex: { module: md }, fragment: { module: md, targets: [{ format: x.F[0] }] } }); this.mip.set(x.F[0], m); this.ml = this.ml || D.createSampler({ minFilter: 'linear', magFilter: 'linear' }); }
    const str = x.t === K.TEXTURE_CUBE_MAP ? 6 : x.d; for (let a = 0; a < str; a++) for (let l = 1; l < x.liv; l++) { const v = (q) => x.gpu.createView({ dimension: '2d', baseMipLevel: q, mipLevelCount: 1, baseArrayLayer: a, arrayLayerCount: 1 }), p = E.beginRenderPass({ colorAttachments: [{ view: v(l), loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(m); p.setBindGroup(0, D.createBindGroup({ layout: m.getBindGroupLayout(0), entries: [{ binding: 0, resource: v(l - 1) }, { binding: 1, resource: this.ml }] })); p.draw(3); p.end(); } if (dopo) x.uso = this.seriale; else x.pre = this.seriale;
  }
  campione(x, conf) {
    const P = x.par, mi = P[K.TEXTURE_MIN_FILTER] || K.NEAREST_MIPMAP_LINEAR, c = x.F[2], ok = c === 'f' || conf || (c === 'n' && this.D.features.has('float32-filterable')), lin = (v) => ok && (v === K.LINEAR || v === K.LINEAR_MIPMAP_LINEAR || v === K.LINEAR_MIPMAP_NEAREST), an = P[34046] || 1, mip = mi !== K.LINEAR && mi !== K.NEAREST;
    const s = { minFilter: lin(mi) ? 'linear' : 'nearest', magFilter: lin(P[K.TEXTURE_MAG_FILTER] || K.LINEAR) ? 'linear' : 'nearest', mipmapFilter: ok && (mi === K.LINEAR_MIPMAP_LINEAR || mi === K.NEAREST_MIPMAP_LINEAR) ? 'linear' : 'nearest', addressModeU: AVV[P[K.TEXTURE_WRAP_S]] || 'repeat', addressModeV: AVV[P[K.TEXTURE_WRAP_T]] || 'repeat', addressModeW: AVV[P[K.TEXTURE_WRAP_R]] || 'repeat', lodMaxClamp: mip ? 32 : 0 };
    if (an > 1 && s.minFilter === 'linear' && s.magFilter === 'linear' && s.mipmapFilter === 'linear') s.maxAnisotropy = an; if (conf) s.compare = CONFR[P[K.TEXTURE_COMPARE_FUNC]] || 'less-equal';
    const k = JSON.stringify(s); let g = this.campi.get(k); if (!g) this.campi.set(k, g = { s: this.D.createSampler(s), id: NUM++ }); return g;
  }
  vuota(tt) { let x = this.vuoti[tt]; if (!x) { x = this.vuoti[tt] = this.createTexture(); x.t = { sampler3D: K.TEXTURE_3D, samplerCube: K.TEXTURE_CUBE_MAP, sampler2DArray: K.TEXTURE_2D_ARRAY }[tt] || K.TEXTURE_2D; this.fatta(x, tt.endsWith('Shadow') ? K.DEPTH_COMPONENT16 : tt[0] === 'u' ? K.R32UI : K.RGBA8, 1, 1, 1, 1); } return x; }
  // ------------------------------------------------------------ tele
  createFramebuffer() { return { id: NUM++, pend: {} }; } deleteFramebuffer() {} createRenderbuffer() { return { id: NUM++ }; } deleteRenderbuffer(r) { if (r.gpu) this.butta(r.gpu); r.gpu = null; } bindRenderbuffer(t, r) { this.rb = r; }
  renderbufferStorage(t, f, w, h) { this.renderbufferStorageMultisample(t, 1, f, w, h); }
  renderbufferStorageMultisample(t, n, f, w, h) { const r = this.rb; if (r.gpu) this.butta(r.gpu); r.F = FMT[f]; r.w = w; r.h = h; r.n = n > 1 ? 4 : 1; r.gpu = this.D.createTexture({ size: [w, h], format: r.F[0], sampleCount: r.n, usage: GPUTextureUsage.RENDER_ATTACHMENT }); r.vista = r.gpu.createView(); r.v = NUM++; }
  bindFramebuffer(t, f) { f = f || null; if (t !== K.READ_FRAMEBUFFER) { if (this.fbD !== f) { this.fbD = f; this.taglio = true; } } if (t !== K.DRAW_FRAMEBUFFER) this.fbR = f; }
  fbo(t) { return t === K.READ_FRAMEBUFFER ? this.fbR : this.fbD; }
  attacca(f, a, q) { this.chiudiSe(f); if (a === K.COLOR_ATTACHMENT0) f.c = q; else f.z = q; f.n = null; f.risolve = null; }
  framebufferTexture2D(t, a, tt, x, l) { this.attacca(this.fbo(t), a, x ? { x, l, s: this.faccia(tt) } : null); } framebufferTextureLayer(t, a, x, l, s) { this.attacca(this.fbo(t), a, { x, l, s }); } framebufferRenderbuffer(t, a, tt, r) { this.attacca(this.fbo(t), a, r ? { r } : null); }
  vistaDi(q) { if (!q) return null; if (q.r) return q.r.vista; const x = q.x, k = q.l * 8 + q.s; if (!x.gpu) return null; x.viste = x.viste || {}; return x.viste[k] || (x.viste[k] = x.gpu.createView({ dimension: '2d', baseMipLevel: q.l, mipLevelCount: 1, baseArrayLayer: q.s, arrayLayerCount: 1 })); }
  misure(f) {   // formati, lati e campioni di una tela
    if (f.sch) { const { width: w, height: h } = this.canvas; if (!f.ms || f.w !== w || f.h !== h) { if (f.ms) this.butta(f.ms); if (f.zt) this.butta(f.zt); f.w = w; f.h = h; f.nc = this.attr.antialias ? 4 : 1; const mk = (fm, n) => this.D.createTexture({ size: [w, h], format: fm, sampleCount: n, usage: GPUTextureUsage.RENDER_ATTACHMENT }); f.ms = mk('rgba8unorm', f.nc); f.zt = mk('depth24plus', f.nc); f.msv = f.ms.createView(); f.zv = f.zt.createView(); f.fk = 'rgba8unorm/depth24plus/' + f.nc; f.cf = 'rgba8unorm'; f.zf = 'depth24plus'; } return f; }
    const c = f.c && (f.c.r || f.c.x), z = f.z && (f.z.r || f.z.x), b = c || z; f.w = Math.max(1, b.w >> (f.c && f.c.l || 0)); f.h = Math.max(1, b.h >> (f.c && f.c.l || 0)); f.nc = f.c && f.c.r ? f.c.r.n : f.z && f.z.r ? f.z.r.n : 1; f.cf = c ? c.F[0] : null; f.zf = z ? z.F[0] : null; f.fk = f.cf + '/' + f.zf + '/' + f.nc; return f;
  }
  cod() { if (!this.enc) { this.enc = this.D.createCommandEncoder(); if (!this.inv) { this.inv = true; queueMicrotask(() => { this.inv = false; this.invia(true); }); } } return this.enc; }
  apri(f) {   // f: la tela su cui si disegna; il passaggio si apre al primo disegno
    if (this.P && this.Pf === f) return this.P; this.chiudi(); this.misure(f); const p = f.pend, E = this.cod(), A = { colorAttachments: [] }; f.pend = {};
    if (f.sch) {
      if (!this.qui) { this.qui = this.ctx.getCurrentTexture(); f.giro = 0; f.butta = true; } const g = f.giro++; if (!p.c && !f.butta && g) f.giri[g - 1] = true; else if (g) f.giri[g - 1] = f.giri[g - 1] && !(p.c || f.butta);   // il giro prima serviva ancora? si impara per i prossimi
      const tieni = !!f.giri[g], at = { view: f.msv, loadOp: p.c || f.butta ? 'clear' : 'load', clearValue: p.c || [0, 0, 0, 1], storeOp: 'store' }; if (f.nc > 1) { at.resolveTarget = this.qui.createView(); at.storeOp = tieni ? 'store' : 'discard'; } else at.view = this.qui.createView(); A.colorAttachments.push(at);
      A.depthStencilAttachment = { view: f.zv, depthLoadOp: p.z !== undefined || f.butta ? 'clear' : 'load', depthClearValue: p.z ?? 1, depthStoreOp: tieni ? 'store' : 'discard' }; f.butta = false;
    } else {
      if (f.c) { const v = this.vistaDi(f.c), at = { view: v, loadOp: p.c || f.butta ? 'clear' : 'load', clearValue: p.c || [0, 0, 0, 0], storeOp: 'store' }; if (f.risolve && f.risolve.x.gpu) { at.resolveTarget = this.vistaDi(f.risolve); at.storeOp = 'discard'; f.risolve.x.uso = this.seriale; } A.colorAttachments.push(at); if (f.c.x) f.c.x.uso = this.seriale; }
      if (f.z) { const zo = f.z.r || f.z.x; A.depthStencilAttachment = { view: this.vistaDi(f.z), depthLoadOp: p.z !== undefined || zo.vv !== zo.v ? 'clear' : 'load', depthClearValue: p.z ?? 1, depthStoreOp: f.z.x || (f.zc = p.z !== undefined ? (f.zc || 0) + 1 : 0) < 9 ? 'store' : 'discard' }; zo.vv = zo.v; if (f.z.x) f.z.x.uso = this.seriale; } f.butta = false;
    }
    this.P = E.beginRenderPass(A); this.Pf = f; this.conta.passi++; this.taglio = true; this.uPipe = this.uG0 = this.uG1 = this.uInd = null; this.uVb = []; this.uOff = [-1, -1]; return this.P;
  }
  chiudi() { if (this.P) { this.P.end(); this.P = null; this.Pf = null; } } chiudiSe(f) { if (f && this.Pf === f) this.chiudi(); }
  svuota(f) { if (f && (f.pend.c || f.pend.z !== undefined) && this.Pf !== f) this.apri(f); }   // una pulizia chiesta e mai seguita da un disegno
  invia() {
    for (const f of this.tele || []) this.svuota(f); this.tele = null; this.chiudi(); if (!this.enc) return;
    for (const a of this.anelli) if (a.o > a.da) { this.Q.writeBuffer(a.b, a.da, a.c, a.da, a.o - a.da); a.da = a.o; }
    this.Q.submit(this.pre ? [this.pre.finish(), this.enc.finish()] : [this.enc.finish()]); this.enc = this.pre = null; this.conta.invii++; this.seriale++; if (this.dopo) { for (const g of this.dopo) g.destroy(); this.dopo = null; }
    if (!this.inv || arguments[0]) { for (const a of this.anelli) a.o = a.da = 0; this.an = this.anelli[0]; this.qui = null; this.giroU = (this.giroU || 0) + 1; }
  }
  clear(m) {
    const f = this.fbD || this.schermo; this.misure(f); const S = this.S, [x, y, w, h] = this.sb, tutto = !S.sci || (x <= 0 && y <= 0 && x + w >= f.w && y + h >= f.h);
    if (tutto) { this.chiudiSe(f); if (m & K.COLOR_BUFFER_BIT) f.pend.c = this.cc.slice(); if (m & K.DEPTH_BUFFER_BIT && f.zf) f.pend.z = this.cd; (this.tele || (this.tele = new Set())).add(f); this.cod(); return; }
    const P = this.apri(f), k = `pulisci/${f.fk}/${m & 16640}`; let p = this.stati.get(k); if (!p) { const D = this.D, md = D.createShaderModule({ code: 'struct U { c: vec4f, z: vec4f }; @group(0) @binding(0) var<uniform> u: U; @vertex fn v(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32((i << 1u) & 2u) * 2.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, u.z.x, 1.0); } @fragment fn f() -> @location(0) vec4f { return u.c; }' }), l = this.lp || (this.lp = D.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: { type: 'uniform', hasDynamicOffset: true } }] }));
      p = D.createRenderPipeline({ layout: D.createPipelineLayout({ bindGroupLayouts: [l] }), vertex: { module: md }, fragment: { module: md, targets: f.cf ? [{ format: f.cf, writeMask: m & K.COLOR_BUFFER_BIT ? 15 : 0 }] : [] }, depthStencil: f.zf ? { format: f.zf, depthCompare: 'always', depthWriteEnabled: !!(m & K.DEPTH_BUFFER_BIT) } : undefined, multisample: { count: f.nc } }); this.stati.set(k, p); }
    const a = this.posto(32), d = new Float32Array(a.c.buffer, a.q, 8); d.set(this.cc); d[4] = this.cd; if (!a.bp) a.bp = this.D.createBindGroup({ layout: this.lp, entries: [{ binding: 0, resource: { buffer: a.b, size: 32 } }] }); this.tagli(P, f); P.setPipeline(p); P.setBindGroup(0, a.bp, [a.q]); P.draw(3); this.uPipe = this.uG0 = null; this.uOff = [-1, -1];
  }
  invalidateFramebuffer(t, L) { const f = this.fbo(t) || this.schermo; for (const a of L) if (a === K.COLOR || a === K.COLOR_ATTACHMENT0) { if (this.Pf === f) this.chiudi(); f.butta = true; } }
  blitFramebuffer(x0, y0, x1, y1, a0, b0, a1, b1, m) {
    const R = this.fbR || this.schermo, W = this.fbD; if (!(m & K.COLOR_BUFFER_BIT) || !W || !W.c) return; this.svuota(R); const r = R.risolve; if (this.Pf === R && r && r.x === W.c.x && r.s === W.c.s) { this.chiudi(); return; } this.chiudi(); this.misure(R); this.misure(W);
    if (R.c && R.c.r && R.nc > 1) { if (r) R.risolve = null; const E = this.cod(), v = this.vistaDi(R.c); E.beginRenderPass({ colorAttachments: [{ view: v, resolveTarget: this.vistaDi(W.c), loadOp: 'load', storeOp: 'store' }] }).end(); W.c.x.uso = this.seriale; R.risolve = { ...W.c }; return; }
    if (R.c && R.c.x) { this.cod().copyTextureToTexture({ texture: R.c.x.gpu, mipLevel: R.c.l, origin: [x0, y0, R.c.s] }, { texture: W.c.x.gpu, mipLevel: W.c.l, origin: [a0, b0, W.c.s] }, [x1 - x0, y1 - y0]); W.c.x.uso = R.c.x.uso = this.seriale; }
  }
  copyTexSubImage2D(t, l, ox, oy, x, y, w, h) { const T = this.tx(t), f = this.fbR || this.schermo; this.misure(f); this.svuota(f); this.chiudi(); const E = this.cod(), da = f.sch ? { texture: this.qui || (this.qui = this.ctx.getCurrentTexture()), origin: [x, y] } : { texture: f.c.x.gpu, mipLevel: f.c.l, origin: [x, y, f.c.s] }; if ((f.sch ? 'rgba8unorm' : f.c.x.F[0]) !== T.F[0]) return; /* formati diversi: anche il WebGL la scarta */ w = Math.min(w, T.w - ox, f.w - x); h = Math.min(h, T.h - oy, f.h - y); E.copyTextureToTexture(da, { texture: T.gpu, mipLevel: l, origin: [ox, oy, this.faccia(t)] }, [w, h]); T.uso = this.seriale; }
  copyTexSubImage3D() {} bindSampler() {}
  // ------------------------------------------------------------ disegno
  posto(n) { let a = this.an; const m = (n + PASSO - 1) & ~(PASSO - 1); if (a.o + m > PEZZO) { const i = this.anelli.indexOf(a) + 1; a = this.an = this.anelli[i] || this.nuovoAnello(); } a.q = a.o; a.o += m; return a; }
  tagli(P, f) {
    const [x, y, w, h] = this.vp, W = f.w, H = f.h; P.setViewport(Math.max(-2 * W, x), Math.max(-2 * H, y), Math.max(1, Math.min(w, 2 * W)), Math.max(1, Math.min(h, 2 * H)), this.zr[0], this.zr[1]);
    if (this.S.sci) { const [a, b, c, d] = this.sb, x0 = Math.min(W, Math.max(0, a)), y0 = Math.min(H, Math.max(0, b)); P.setScissorRect(x0, y0, Math.max(0, Math.min(W, a + c) - x0), Math.max(0, Math.min(H, b + d) - y0)); } else P.setScissorRect(0, 0, W, H); this.taglio = false;
  }
  pipeline(p, L, f, modo, ind) {
    if (ind && (modo === K.LINE_STRIP || modo === K.LINE_LOOP || modo === K.TRIANGLE_STRIP)) modo += ind === K.UNSIGNED_SHORT ? 1000 : 2000; const fi = modo >= 2000 ? 'uint32' : modo >= 1000 ? 'uint16' : undefined;
    const S = this.S; if (this.sporco) { const b = S.blend; const k = [b ? `${S.bs},${S.bd},${S.as},${S.ad},${S.be},${S.ae}` : '', S.depth ? S.df : 0, S.dw && S.depth ? 1 : 0, S.cull ? S.cf : 0, S.ff, S.cm, S.po ? S.pf + ',' + S.pu : '', S.cop ? 1 : 0].join('|'); let i = this.stati.get(k); if (!i) this.stati.set(k, i = NUM++); this.ks = i; this.sporco = false; }
    if (L.pq && L.ps === this.ks && L.pf === f.fk && L.pm === modo && L.pc === p.cls) return L.pq; const k = `${this.ks}/${L.id}/${f.fk}/${modo}/${p.cls}`; let q = p.pipe.get(k); if (q) { L.ps = this.ks; L.pf = f.fk; L.pm = modo; L.pc = p.cls; L.pq = q; return q; }
    modo %= 1000; const D = this.D; let vs = p.vs.get(L.id); if (!vs) { const t0 = performance.now(); vs = D.createShaderModule({ code: this.naga(testo(p.E, 0, L.forma), 0) }); p.vs.set(L.id, vs); this.conta.msTrad += performance.now() - t0; }
    const linee = modo === K.LINES || modo === K.LINE_STRIP || modo === K.LINE_LOOP, ds = f.zf && { format: f.zf, depthCompare: S.depth ? CONFR[S.df] : 'always', depthWriteEnabled: !!(S.depth && S.dw) }; if (ds && S.po && !linee) { ds.depthBias = Math.round(S.pu); ds.depthBiasSlopeScale = S.pf; }
    const c1 = { format: f.cf, writeMask: S.cm }; if (S.blend) c1.blend = { color: { srcFactor: FATT[S.bs], dstFactor: FATT[S.bd], operation: OPER[S.be] }, alpha: { srcFactor: FATT[S.as], dstFactor: FATT[S.ad], operation: OPER[S.ae] } };
    q = D.createRenderPipeline({ layout: D.createPipelineLayout({ bindGroupLayouts: L.tira ? [p.g0, p.g1, this.g2(L.tira.length)] : [p.g0, p.g1] }), vertex: { module: vs, buffers: L.des }, fragment: { module: p.fs, targets: f.cf ? [c1] : [] }, primitive: { topology: modo === K.POINTS ? 'triangle-strip' : modo === K.LINES ? 'line-list' : linee ? 'line-strip' : modo === K.TRIANGLE_STRIP ? 'triangle-strip' : 'triangle-list', stripIndexFormat: fi, frontFace: S.ff === K.CCW ? 'cw' : 'ccw', cullMode: S.cull && !linee && modo !== K.POINTS ? (S.cf === K.BACK ? 'back' : S.cf === K.FRONT ? 'front' : 'none') : 'none' }, depthStencil: ds || undefined, multisample: { count: f.nc, alphaToCoverageEnabled: !!S.cop && f.nc > 1 && !!f.cf } });
    p.pipe.set(k, q); this.conta.pipeline++; return q;
  }
  g2(n) { const G = this.gg2 || (this.gg2 = []); return G[n] || (G[n] = this.D.createBindGroupLayout({ entries: Array.from({ length: n }, (_, i) => ({ binding: i, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } })) })); }
  gruppo1(p) {   // le immagini di un programma
    if (p.vt === this.verT) return p.b1; const T = p.E.tex, X = []; let k = '', cl = '';
    for (let i = 0; i < T.length; i++) { const t = T[i], tt = t.t, tg = tt.endsWith('2DArray') ? K.TEXTURE_2D_ARRAY : tt.endsWith('3D') ? K.TEXTURE_3D : tt.endsWith('Cube') ? K.TEXTURE_CUBE_MAP : K.TEXTURE_2D; let x = this.unita[p.un[i]][tg]; const conf = tt.endsWith('Shadow'); if (!x || !x.gpu || (conf && x.F[2] !== 'd') || ((tt[0] === 'u') !== (x.F[2] === 'u'))) x = this.vuota(tt); const s = conf ? (x.smc && x.smk === x.smp ? x.smc : this.campione(x, true)) : x.smp || (x.smp = this.campione(x, false)); X.push(x, s, tg, conf); k += x.id + '.' + x.v + '.' + s.id + '/'; cl += conf ? 'c' : x.F[2]; }
    if (p.cls !== cl) { p.cls = cl; p.g1 = p.cam.get(cl); if (!p.g1) { const filt = this.D.features.has('float32-filterable'), en = []; T.forEach((t, i) => { const c = cl[i], tg = X[i * 4 + 2], vis = (t.st & 1 ? GPUShaderStage.VERTEX : 0) | (t.st & 2 ? GPUShaderStage.FRAGMENT : 0), f = c === 'f' || (c === 'n' && filt); en.push({ binding: i * 2, visibility: vis, texture: { sampleType: c === 'c' ? 'depth' : c === 'u' ? 'uint' : f ? 'float' : 'unfilterable-float', viewDimension: tg === K.TEXTURE_2D_ARRAY ? '2d-array' : tg === K.TEXTURE_3D ? '3d' : tg === K.TEXTURE_CUBE_MAP ? 'cube' : '2d' } }, { binding: i * 2 + 1, visibility: vis, sampler: { type: c === 'c' ? 'comparison' : f ? 'filtering' : 'non-filtering' } }); }); p.g1 = this.D.createBindGroupLayout({ entries: en }); p.cam.set(cl, p.g1); } }
    let b = p.gruppi.get(k); if (!b) { const en = []; for (let i = 0; i < T.length; i++) { const x = X[i * 4], tg = X[i * 4 + 2]; en.push({ binding: i * 2, resource: x.letta && x.lettaV === x.v ? x.letta : (x.lettaV = x.v, x.letta = x.gpu.createView({ dimension: tg === K.TEXTURE_2D_ARRAY ? '2d-array' : tg === K.TEXTURE_3D ? '3d' : tg === K.TEXTURE_CUBE_MAP ? 'cube' : '2d', aspect: x.F[2] === 'd' ? 'depth-only' : 'all' })) }, { binding: i * 2 + 1, resource: X[i * 4 + 1].s }); } if (p.gruppi.size > 400) p.gruppi.clear(); b = this.D.createBindGroup({ layout: p.g1, entries: en }); b.X = X.filter((_, i) => i % 4 === 0); p.gruppi.set(k, b); }
    p.b1 = b; p.vt = this.verT; return b;
  }
  disegna(modo, ind, n, da, ist) {
    const p = this.prog; if (!p || !p.ok || !n || !ist) return; const f = this.fbD || this.schermo, punti = modo === K.POINTS, L = this.legaVao(this.vao, p, punti), P = this.apri(f), b1 = this.gruppo1(p), pipe = this.pipeline(p, L, f, modo, ind), s = this.seriale; if (L.manca && p.E.att.length && !L.buf.length) return;
    if (this.taglio) this.tagli(P, f); if (this.uPipe !== pipe) P.setPipeline(this.uPipe = pipe);
    if (punti) { const d = p.dati[0]; if (d.f[0] !== this.vp[2] || d.f[1] !== this.vp[3]) { d.f[0] = this.vp[2]; d.f[1] = this.vp[3]; d.sp = true; } }
    for (let k = 0; k < 2; k++) { const d = p.dati[k]; if (d.sp || d.giro !== this.giroU) { const a = this.posto(d.n); a.c.set(new Uint8Array(d.b), a.q); d.off = a.q; d.an = a; d.sp = false; d.giro = this.giroU; } }
    let [d0, d1] = p.dati; if (d0.an !== d1.an) { const d = d0.an === this.an ? d1 : d0, a = this.posto(d.n); a.c.set(new Uint8Array(d.b), a.q); d.off = a.q; d.an = a; if (d0.an !== d1.an) { const e = d === d0 ? d1 : d0; a.c.set(new Uint8Array(e.b), this.posto(e.n).q); e.off = this.an.q; e.an = this.an; } }
    const A = d0.an, g0 = p.b0 && p.b0.a === A ? p.b0 : (p.b0s || (p.b0s = new Map())).get(A.id) || (() => { const g = this.D.createBindGroup({ layout: p.g0, entries: [{ binding: 0, resource: { buffer: A.b, size: d0.n } }, { binding: 1, resource: { buffer: A.b, size: d1.n } }] }); g.a = A; p.b0s.set(A.id, g); return g; })(); p.b0 = g0;
    if (this.uG0 !== g0 || this.uOff[0] !== d0.off || this.uOff[1] !== d1.off) { this.uG0 = g0; this.uOff[0] = d0.off; this.uOff[1] = d1.off; P.setBindGroup(0, g0, this.uOff); } if (this.uG1 !== b1) { P.setBindGroup(1, this.uG1 = b1); for (const x of b1.X) x.uso = s; }
    for (let i = 0; i < L.buf.length; i++) { const q = L.buf[i], b = q.b; if (!b.gpu) return; b.uso = s; const g = q.largo ? this.allarga(b, q.largo).gpu : b.gpu; if (this.uVb[i * 2] !== g || this.uVb[i * 2 + 1] !== q.o + (b.off || 0)) { P.setVertexBuffer(i, this.uVb[i * 2] = g, this.uVb[i * 2 + 1] = q.o + (b.off || 0)); } }
    if (L.tira) { if (!L.b2 || L.tira.some((b, i) => L.b2v[i] !== b.gpu)) { if (L.tira.some((b) => !b.gpu)) return; L.b2v = L.tira.map((b) => b.gpu); L.b2 = this.D.createBindGroup({ layout: this.g2(L.tira.length), entries: L.b2v.map((g, i) => ({ binding: i, resource: { buffer: g } })) }); } for (const b of L.tira) b.uso = s; P.setBindGroup(2, L.b2); }
    this.conta.disegni++; if (punti) { P.draw(4, n, 0, da); return; }
    if (!ind) { P.draw(n, ist, da, 0); return; } const e = this.vao.ind; if (!e || !e.gpu) return; e.uso = s; const u16 = ind === K.UNSIGNED_SHORT; if (this.uInd !== e.gpu || this.uI16 !== u16) { P.setIndexBuffer(this.uInd = e.gpu, (this.uI16 = u16) ? 'uint16' : 'uint32'); } if (L.ind) { P.drawIndexedIndirect(L.ind.gpu, L.ind.off); return; } P.drawIndexed(n, ist, u16 ? da / 2 : da / 4, 0, 0);
  }
  // ------------------------------------------------------------ quello che il WebGL non sa fare: conti sulla scheda (prova/gpu/carico.js)
  conti() { this.cod(); return this.pre || (this.pre = this.D.createCommandEncoder()); }   // i comandi scritti qui partono prima di tutto il disegno del fotogramma
  finestra(g, off) { return { id: NUM++, gpu: g, off, n: g.size - off, uso: 0 }; }   // un pezzo di memoria della scheda visto come un buffer di WebGL
  suo(f) { const t = this.fbD || this.schermo, P = this.apri(t); if (this.taglio) this.tagli(P, t); f(P, t); this.uPipe = this.uG0 = this.uG1 = this.uInd = null; this.uVb = []; this.uOff = [-1, -1]; }   // un disegno scritto per WebGPU dentro il passaggio in corso
  drawArrays(m, da, n) { this.disegna(m, 0, n, da, 1); } drawArraysInstanced(m, da, n, i) { this.disegna(m, 0, n, da, i); } drawElements(m, n, t, da) { this.disegna(m, t, n, da, 1); } drawElementsInstanced(m, n, t, da, i) { this.disegna(m, t, n, da, i); }
}
Object.assign(Strato.prototype, K);

// accende il metodo nuovo: da qui in poi chi chiede un contesto 'webgl2' riceve lo strato. Torna { disp, info } o lancia un errore in italiano se il telefono non ha WebGPU
export async function accendi(base) {
  if (!navigator.gpu) throw new Error('questo browser non ha WebGPU'); const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!ad) throw new Error('la scheda grafica non apre WebGPU');
  const lim = {}; for (const k of ['maxVertexBuffers', 'maxSampledTexturesPerShaderStage', 'maxSamplersPerShaderStage', 'maxTextureDimension2D', 'maxBufferSize', 'maxInterStageShaderVariables', 'maxStorageBufferBindingSize', 'maxStorageBuffersPerShaderStage', 'maxUniformBufferBindingSize', 'maxComputeInvocationsPerWorkgroup', 'maxVertexAttributes']) if (ad.limits[k] !== undefined) lim[k] = ad.limits[k];
  const disp = await ad.requestDevice({ requiredFeatures: ['float32-filterable', 'timestamp-query'].filter((f) => ad.features.has(f)), requiredLimits: lim }), naga = await apriNaga(await (await fetch(new URL('naga.wasm', base))).arrayBuffer()), vecchio = HTMLCanvasElement.prototype.getContext, fuori = { disp, ad, strati: [] };
  HTMLCanvasElement.prototype.getContext = function (t, a) { if (t !== 'webgl2') return vecchio.call(this, t, a); if (!this._strato) { this._strato = new Strato(disp, this, { alpha: false, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, ...a, ...(window.__senzaMS ? { antialias: false } : {}) }, naga); fuori.strati.push(this._strato); } return this._strato; };
  return fuori;
}
