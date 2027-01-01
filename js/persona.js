// Il corpo nuovo del protagonista: una sola pelle su 28 ossa (tools/personaggio.py, corpo MakeHuman CC0) animata con le mosse delle
// raccolte Quaternius (tools/mosse.py, CC0). Il vecchio modello di js/foot.js resta come burattino invisibile: le sue pose (portiere,
// sella, armi lunghe, ginocchio…) si riportano sullo scheletro, e tutto quello che gli è appeso (armi, cibo, cappelli, casco) segue le
// ossa nuove. Spazio delle ossa: quello del gruppo dell'eroe (guarda verso +z); a riposo, braccia lungo il corpo, rotazioni tutte a zero.
import * as THREE from 'three';
import { Andatura } from './andatura.js?v=gt102';
import { scomprimi } from './comprimi.js?v=gt102';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI2 = Math.PI * 2, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const PERSONA = { on: true, ready: false, D: null };
let loading = null;
const waits = [];
export function whenReady(f) { if (PERSONA.ready) f(); else waits.push(f); }
// scarica corpo, mosse e trame una volta sola
export function loadPersona(v = '') {
  if (loading) return loading;
  const bin = (u) => fetch(u + v).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(scomprimi);
  const img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u + v; });
  const head = (b) => { const n = new DataView(b).getUint32(4, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), 8 + n]; };
  loading = Promise.all([bin('data/persona.bin'), bin('data/mosse.bin'), img('data/persona.webp'), img('data/volto.webp'), img('data/peli.webp')]).then(([pb, mb, atlas, face, hairs]) => {
    const [H, po] = head(pb), [C, mo] = head(mb), D = { bones: H.bones, skull: H.skull, height: H.height, thumb: H.thumb, skin: H.skin, P: {}, clips: C.clips, face };
    for (const [k, p] of Object.entries(H.pieces)) {
      const n = p.n, q = new Uint16Array(pb, po + p.pos, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = H.lo[i % 3] + q[i] / 65535 * H.span[i % 3];
      D.P[k] = { n, pos, uv: new Uint16Array(pb, po + p.uv, n * 2), nor: new Int8Array(pb, po + p.nor, n * 3), sk: new Uint8Array(pb, po + p.sk, n * 4), sw: new Uint8Array(pb, po + p.sw, n * 4), slot: new Uint8Array(pb, po + p.slot, n), ao: new Uint8Array(pb, po + p.ao, n), idx: new Uint16Array(pb, po + p.idx, p.t * 3), hid: p.hid === undefined ? null : new Uint16Array(pb, po + p.hid, n) };
    }
    const nb = C.bones;
    for (const c of Object.values(D.clips)) { c.q = new Int16Array(mb, mo + c.o, c.n * nb * 4); c.h = new Int16Array(mb, mo + c.o + c.n * nb * 8, c.n * 3); }
    D.tex = new THREE.Texture(atlas); D.tex.colorSpace = THREE.SRGBColorSpace; D.tex.flipY = false; D.tex.anisotropy = 4; D.tex.needsUpdate = true;
    // maschere dei peli: rasato, barba di qualche giorno, baffi, pizzetto, barba piena, sopracciglia
    const cv = document.createElement('canvas'); cv.width = hairs.width; cv.height = hairs.height; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(hairs, 0, 0); D.masks = [];
    for (let i = 0; i < 6; i++) { const a = g.getImageData(256 * (i % 3), 256 * (i / 3 | 0), 256, 256).data, m = new Uint8Array(65536); for (let k = 0; k < 65536; k++) m[k] = a[k * 4]; D.masks.push(m); }
    BI = {}; D.bones.forEach((b, i) => { BI[b.n] = i; }); PERSONA.D = D; PERSONA.ready = true; for (const f of waits.splice(0)) f(); return D;
  });
  loading.catch((e) => { console.warn('corpo nuovo non disponibile, resta quello vecchio:', e.message); loading = null; });
  return loading;
}

// ---------------------------------------------------------------- quaternioni e vettori in array piatti (x, y, z, w)
let BI = {};
const qmul = (o, a, b) => { const ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
const qinv = (a) => [-a[0], -a[1], -a[2], a[3]];
const qnl = (o, a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t, u = 1 - t; let x = a[0] * u + b[0] * s, y = a[1] * u + b[1] * s, z = a[2] * u + b[2] * s, w = a[3] * u + b[3] * s; const l = 1 / (Math.hypot(x, y, z, w) || 1); o[0] = x * l; o[1] = y * l; o[2] = z * l; o[3] = w * l; return o; };
const qrot = (q, v) => { const x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
const qax = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const qarc = (a, b) => nrmq([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]]);   // da a verso b (unitari)
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3();
// osso che punta in direzione d (il suo asse -y) con l'asse del piegamento h (il suo x)
function qdir(d, h) { let x = nrm(sub(h, d.map((v) => v * dot(h, d)))); const y = [-d[0], -d[1], -d[2]], z = cross(x, y); _m.makeBasis(_X.set(...x), _Y.set(...y), _Z.set(...z)); _q.setFromRotationMatrix(_m); return [_q.x, _q.y, _q.z, _q.w]; }
const qbas = (x, y, z) => { _m.makeBasis(_X.set(...x), _Y.set(...y), _Z.set(...z)); _q.setFromRotationMatrix(_m); return [_q.x, _q.y, _q.z, _q.w]; };
// due ossa da A al bersaglio T: [rotazione del primo, rotazione del secondo]; s = +1 ginocchio, -1 gomito (verso del piegamento attorno a h)
function ik2(A, T, L1, L2, h, s) {
  let d = sub(T, A), L = len(d); const mx = (L1 + L2) * 0.999, mn = Math.abs(L1 - L2) * 1.02 + 0.02; if (L < 1e-4) { d = [0, -1, 0]; L = 1; } d = nrm(d); L = clamp(L, mn, mx);
  let hx = sub(h, d.map((v) => v * dot(h, d))); if (len(hx) < 1e-3) hx = cross(d, [0, 0, 1]); hx = nrm(hx);
  const a = Math.acos(clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1)), b = Math.acos(clamp((L2 * L2 + L * L - L1 * L1) / (2 * L2 * L), -1, 1));
  return [qdir(qrot(qax(hx[0], hx[1], hx[2], -s * a), d), hx), qdir(qrot(qax(hx[0], hx[1], hx[2], s * b), d), hx)];
}

// ---------------------------------------------------------------- mosse
function sample(c, t, Q, H) {   // t in secondi: Q rotazioni locali, H spostamento delle anche (frazioni di gamba)
  const D = PERSONA.D, nb = D.bones.length; let f = (c.l ? ((t / c.d) % 1 + 1) % 1 : clamp(t / c.d, 0, 1)) * (c.n - 1), i = Math.min(c.n - 2, Math.floor(f)); f -= i; const a = i * nb * 4, b = a + nb * 4, q = c.q, g = (1 - f) / 32767, e = f / 32767;
  for (let k = 0; k < nb; k++) { const o = Q[k], p = a + k * 4, r = b + k * 4; let x = q[p] * g + q[r] * e, y = q[p + 1] * g + q[r + 1] * e, z = q[p + 2] * g + q[r + 2] * e, w = q[p + 3] * g + q[r + 3] * e; const l = 1 / (Math.hypot(x, y, z, w) || 1); o[0] = x * l; o[1] = y * l; o[2] = z * l; o[3] = w * l; }
  for (let k = 0; k < 3; k++) H[k] = (c.h[i * 3 + k] * (1 - f) + c.h[(i + 1) * 3 + k] * f) / 8191;
}
const pose = () => ({ Q: PERSONA.D.bones.map(() => [0, 0, 0, 1]), H: [0, 0, 0] });
const mixp = (o, a, b, t, mask) => { for (let i = 0; i < o.Q.length; i++) qnl(o.Q[i], a.Q[i], b.Q[i], mask ? t * mask[i] : t); const h = mask ? t * mask[0] : t; for (let k = 0; k < 3; k++) o.H[k] = a.H[k] * (1 - h) + b.H[k] * h; return o; };
const copy = (o, a) => { for (let i = 0; i < o.Q.length; i++) { const p = o.Q[i], q = a.Q[i]; p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; p[3] = q[3]; } o.H[0] = a.H[0]; o.H[1] = a.H[1]; o.H[2] = a.H[2]; return o; };

// ---------------------------------------------------------------- aspetto
const HAIRP = { corti: 'h_corti', spettinati: 'h_spettinati', riga: 'h_riga', ricci: 'h_ricci', lunghi: 'h_lunghi', caschetto: 'h_caschetto', coda: 'h_coda', chignon: 'h_chignon' };
const TOPS = { maglietta: ['maglietta'], canotta: ['canotta'], polo: ['maglietta', 'collo'], camicia: ['camicia'], felpa: ['felpa', 'cappuccio'], giacca: ['giacca', 'sotto'], pelle: ['giacca', 'sotto'], elegante: ['elegante', 'cravatta'] }, TOPB = ['maglietta', 'canotta', 'polo', 'camicia', 'felpa', 'giacca', 'pelle', 'elegante'];
const BOTS = { jeans: 'jeans', pantaloni: 'pantaloni', eleganti: 'pantaloni', bermuda: 'bermuda', tuta: 'pantaloni' }, SHOES = { ginnastica: ['ginnastica', 'calze'], eleganti: ['scarpe', 'calze'], stivali: ['scarpe', 'calze'], sandali: ['suola', 'fasce'] };
const _c = new THREE.Color(), lin = (h) => { _c.set(h); return [_c.r, _c.g, _c.b]; }, s2l = (v) => { v /= 255; return v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const GREY = { t: 1 / s2l(214), d: 1 / s2l(196), h: 1 / s2l(178), l: 1 / s2l(232) }, FLAT = new Set(['camicia', 'elegante', 'sotto', 'pantaloni', 'bermuda', 'collo', 'cravatta', 'suola', 'fasce', 'calze']);
// pelle, barba, capelli rasati e sopracciglia dipinti sulla trama del volto
function paintFace(cv, L) {
  const D = PERSONA.D, g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(D.face, 0, 0, 512, 512); const im = g.getImageData(0, 0, 512, 512), a = im.data, rgb = (h) => { const n = parseInt(h.slice(1), 16), s = parseInt(L.skin.slice(1), 16); return [16, 8, 0].map((b, i) => clamp((n >> b & 255) * D.skin[i] / Math.max(40, s >> b & 255), 0, 255)); };
  const lay = (m, col, k) => { const c = rgb(col); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const u = x / 2 - 0.25, v = y / 2 - 0.25, x0 = Math.max(0, u | 0), y0 = Math.max(0, v | 0), fx = Math.max(0, u - x0), fy = Math.max(0, v - y0), p = y0 * 256 + x0, r = x0 < 255 ? 1 : 0, d = y0 < 255 ? 256 : 0; const t = ((m[p] * (1 - fx) + m[p + r] * fx) * (1 - fy) + (m[p + d] * (1 - fx) + m[p + d + r] * fx) * fy) / 255 * k; if (t < 0.01) continue; const i = (y * 512 + x) * 4; for (let q = 0; q < 3; q++) a[i + q] += (c[q] - a[i + q]) * t; } };
  if (L.hair !== 'calvo') lay(D.masks[0], L.hairC, L.hair === 'rasati' || L.hair === 'cresta' ? 0.62 : 0.85);
  const b = { barbetta: [1, 0.75], baffi: [2, 0.9], pizzetto: [3, 0.9], piena: [4, 0.92] }[L.beard]; if (b) lay(D.masks[b[0]], L.beardC || L.hairC, b[1]); else lay(D.masks[1], '#4a3a34', 0.16);
  _c.set(L.hairC); const hsl = _c.getHSL({}); _c.setHSL(hsl.h, hsl.s * 0.9, Math.min(hsl.l, 0.42) * 0.8); lay(D.masks[5], '#' + _c.getHexString(), 0.95);
  g.putImageData(im, 0, 0);
}
const SKIN_IN = 0.013 / 127;
// geometria di un aspetto: pezzi uniti e colorati; il volto a parte (gruppo 1), i capelli in fondo (così il casco li salta)
export function buildLook(L) {
  const D = PERSONA.D, hat = L.hat && L.hat !== 'nessuno', top = TOPS[L.top] || TOPS.maglietta, bot = BOTS[L.bottom] || 'jeans', sh = (SHOES[L.shoes] || SHOES.ginnastica).filter((k) => k !== 'calze' || L.bottom === 'bermuda'), hairK = HAIRP[L.hair];
  const long = L.hair === 'lunghi' || L.hair === 'caschetto' || L.hair === 'coda' || L.hair === 'ricci', list = ['volto', 'mani', 'corpo', 'occhi', ...top, bot, ...sh]; if (hairK && (!hat || long)) list.push(hairK);
  const bits = (1 << Math.max(0, TOPB.indexOf(L.top))) | (1 << (L.bottom === 'bermuda' ? 9 : 8)) | (L.shoes === 'sandali' ? 0 : 1 << 10), sk = lin(L.skin), st = sk.map((v, i) => v / s2l(D.skin[i])), sole = lin(L.shoes2C || '#eeeeea');
  const inn = bits | ({ canotta: 0, camicia: 4096, felpa: 8192, giacca: 16384, pelle: 16384, elegante: 32768 }[L.top] ?? 2048);   // dove la pelle rientra: tutta quella sotto il capo, orli compresi (tools/personaggio.py)
  const tint = { 0: st, 9: st, 8: [1, 1, 1], 1: lin(L.topC), 2: lin(L.top2C || '#e9e8e3'), 3: lin(L.tieC || '#5a1e28'), 4: lin(L.bottomC), 5: lin(L.shoesC), 6: sole, 7: lin(L.hairC) };
  let n = 0, m = 0; for (const k of list) { n += D.P[k].n; m += D.P[k].idx.length; }
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), uv = new Uint16Array(n * 2), col = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), idx = new Uint16Array(m), ar = new Uint8Array(n); let o = 0, q = 0; const G = {}, sc = D.skull, hb = D.bones[BI.head], hc = headRest();
  for (const k of list) {
    const p = D.P[k], a = q; pos.set(p.pos, o * 3); nor.set(p.nor, o * 3); uv.set(p.uv, o * 2); si.set(p.sk, o * 4); sw.set(p.sw, o * 4);
    const g = p.slot[0] === 0 || p.slot[0] >= 8 ? 1 : k === hairK ? GREY.h : k === 'jeans' ? GREY.d : FLAT.has(k) ? GREY.l : GREY.t, dark = L.top === 'pelle' && k === 'giacca' ? 0.85 : 1;
    for (let i = 0; i < p.n; i++) {
      const s = p.slot[i], c = k === 'calze' ? (L.shoes === 'stivali' ? tint[5] : L.shoes === 'eleganti' ? [0.02, 0.02, 0.025] : [0.75, 0.75, 0.73]) : tint[s], ao = 0.32 + 0.68 * p.ao[i] / 255, f = (s === 8 && k !== 'calze' ? 1 : s === 0 || s === 9 ? 0.55 + 0.45 * p.ao[i] / 255 : ao * g * dark), j = (o + i) * 3; col[j] = c[0] * f; col[j + 1] = c[1] * f; col[j + 2] = c[2] * f;
      ar[o + i] = s === 7 ? 255 : s > 0 && s < 4 ? 150 : s === 4 ? 110 : 0;   // quanto sbatte nel vento: capelli, sopra, calzoni (gt63)
      if (p.hid && (p.hid[i] & inn)) { pos[j] -= p.nor[i * 3] * SKIN_IN; pos[j + 1] -= p.nor[i * 3 + 1] * SKIN_IN; pos[j + 2] -= p.nor[i * 3 + 2] * SKIN_IN; }   // sotto la stoffa la pelle rientra: non buca la manica muovendosi
      if (k === hairK && hat) {   // sotto il cappello i capelli stanno schiacciati sulla testa
        const x = pos[j] - hc[0] - sc.c[0], y = pos[j + 1] - hc[1] - sc.c[1], z = pos[j + 2] - hc[2] - sc.c[2], e = Math.hypot(x / (sc.r[0] * 1.03), y / (sc.r[1] * 1.0), z / (sc.r[2] * 1.02)), w = sst(-0.03, 0.03, y); if (e > 1) { const r = 1 + (1 / e - 1) * w; pos[j] += x * (r - 1); pos[j + 1] += y * (r - 1); pos[j + 2] += z * (r - 1); }
      }
    }
    for (let t = 0; t < p.idx.length; t += 3) { const A = p.idx[t], B = p.idx[t + 1], C = p.idx[t + 2]; if (p.hid && (p.hid[A] & p.hid[B] & p.hid[C] & bits)) continue; idx[q++] = A + o; idx[q++] = B + o; idx[q++] = C + o; }
    G[k] = [a, q - a]; o += p.n;
  }
  const g = new THREE.BufferGeometry(), at = (k, a, s, nm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, nm));
  at('position', pos, 3); at('normal', nor, 3, true); at('uv', uv, 2, true); at('color', col, 3); at('skinIndex', si, 4); at('skinWeight', sw, 4, true); at('aria', ar, 1, true); g.setIndex(new THREE.BufferAttribute(idx.slice(0, q), 1));
  const f = G.volto[1]; g.addGroup(0, f, 1); const body = q - f, hairN = hairK && G[hairK] ? G[hairK][1] : 0; g.addGroup(f, body, 0); g.userData = { f, body, hairN }; return g;
}
let _hr = null;
function rest() { if (_hr) return _hr; const D = PERSONA.D; _hr = []; D.bones.forEach((b, i) => { _hr[i] = b.p < 0 ? b.o.slice() : add(_hr[b.p], b.o); }); return _hr; }
// posizione della testa nella posa in cui il corpo è scritto (braccia a metà): serve solo alla testa e al busto, che lì sono dritti
function headRest() { return rest()[BI.head]; }

// ---------------------------------------------------------------- il corpo
const UP = ['sp1', 'sp2', 'sp3', 'neck', 'head', 'clavR', 'uarmR', 'foreR', 'handR', 'fingR', 'tipR', 'thumbR', 'clavL', 'uarmL', 'foreL', 'handL', 'fingL', 'tipL', 'thumbL'];
const PALM = 0.075;   // dal polso al centro del pugno
const OLD = { sh: [0.255, 0.43], up: 0.29, fore: 0.3, hip: [0.1, -0.02], th: 0.44, an: 0.4 };   // misure del burattino
// stoffa e capelli che sbattono nell'aria della caduta libera (gt63): la grafica gonfia e fa correre onde veloci lungo la normale; uVento: ampiezza (0 da fermo), tempo
function ventoso(m) { const u = m.userData.aria = { value: new THREE.Vector2() }; m.onBeforeCompile = (sh) => { sh.uniforms.uVento = u; sh.vertexShader = 'uniform vec2 uVento;\nattribute float aria;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n\tif ( uVento.x > 0.0 ) { float q = dot( position, vec3( 23.0, 31.0, 19.0 ) ); transformed += ( objectNormal * ( 0.55 + 0.45 * sin( q - uVento.y * 47.0 ) * sin( q * 0.37 + uVento.y * 29.0 ) ) + vec3( 0.0, 0.5 * max( objectNormal.y, 0.0 ), 0.0 ) ) * aria * uVento.x; }'); }; }
export class Body {
  // J: gruppi del burattino (js/foot.js); root: il gruppo dell'eroe
  constructor(J, root) {
    const D = PERSONA.D; this.J = J; this.root = root; this.n = D.bones.length; this.LQ = D.bones.map(() => [0, 0, 0, 1]); this.WQ = D.bones.map(() => [0, 0, 0, 1]); this.WP = D.bones.map(() => [0, 0, 0]);
    this.A = pose(); this.B = pose(); this.C = pose(); this.F = pose(); this.S = pose(); this.V = pose(); this.first = true;
    this.mask = (names) => { const m = new Float32Array(this.n); for (const k of names) m[BI[k]] = 1; return m; };
    this.mU = this.mask(UP); this.mR = this.mask(['clavR', 'uarmR', 'foreR', 'handR', 'fingR', 'tipR', 'thumbR']); this.mL = this.mask(['clavL', 'uarmL', 'foreL', 'handL', 'fingL', 'tipL', 'thumbL']); this.mArm = this.mask([...UP.slice(5)]); this.mD = new Float32Array(this.n).fill(1); for (const k of UP) this.mD[BI[k]] = 0;
    this.mU[BI.sp1] = 0.4; this.mU[BI.sp2] = 0.8; this.legL = rest()[BI.thighR][1] - rest()[BI.footR][1]; this.hipY = rest()[BI.hips][1]; this.ankY = this.hipY + D.bones[BI.thighR].o[1] - this.legL;
    this.l = (k) => len(D.bones[BI[k]].o); this.kU = 0; this.kD = 0; this.kr = 0; this.kl = 0; this.ph = 0; this.t = 0; this.act = null; this.fade = 0; this.fl = 0; this.ossoTesta = BI.head; this.key = ''; this.over = { ra: 0, la: 0, all: 0 };
    // ossa come semplici matrici nello spazio dell'eroe (skinning "staccato": la mesh ci mette la sua matrice del mondo)
    const bones = D.bones.map(() => ({ matrixWorld: new THREE.Matrix4() })), inv = D.bones.map((b) => new THREE.Matrix4().fromArray(b.inv)); this.bm = bones.map((b) => b.matrixWorld); this.skel = new THREE.Skeleton(bones, inv);
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 512; this.ftex = new THREE.CanvasTexture(this.cv); this.ftex.colorSpace = THREE.SRGBColorSpace; this.ftex.flipY = false; this.ftex.anisotropy = 4;
    this.mats = [new THREE.MeshLambertMaterial({ map: D.tex, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ map: this.ftex, vertexColors: true })]; ventoso(this.mats[0]);
    this.mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), this.mats); this.mesh.bindMode = 'detached'; this.mesh.bind(this.skel, new THREE.Matrix4()); this.mesh.castShadow = true; this.mesh.receiveShadow = false; this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.8); this.mesh.userData.persona = 1; root.add(this.mesh);
    this.an = new Andatura(this, KIT); this.lookK = ''; this.helm = false; this.sockets();
  }
  setLook(L) {
    const f = [L.skin, L.hair, L.hairC, L.beard, L.beardC].join(); if (f !== this.faceK) { this.faceK = f; paintFace(this.cv, L); this.ftex.needsUpdate = true; }
    this.crownP = null; const k = JSON.stringify(L); if (k === this.lookK) return; this.lookK = k; const g = buildLook(L); this.mesh.geometry.dispose(); this.mesh.geometry = g; this.helmet(this.helm);
  }
  helmet(on) { this.helm = on; const g = this.mesh.geometry, u = g.userData; if (!g.groups.length) return; g.groups[1].count = u.body - (on ? u.hairN : 0); }
  dispose() { this.mesh.geometry.dispose(); this.ftex.dispose(); for (const m of this.mats) m.dispose(); this.skel.dispose(); }

  // ---- quello che è appeso al burattino segue le ossa: ogni gruppo di J prende la matrice dell'osso, con uno scarto fisso
  sockets() {
    const J = this.J, R = rest(), D = PERSONA.D, T = (x, y, z, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)), sk = D.skull, root = this.root;
    const S = (o, bone, K) => { o.updateMatrixWorld = function () { if (this.matrixAutoUpdate) this.updateMatrix(); this.matrixWorld.multiplyMatrices(root.matrixWorld, bone).multiply(K); this.matrixWorldNeedsUpdate = false; for (const c of this.children) c.updateMatrixWorld(true); }; };
    const sy = R[BI.uarmR][1]; this.chestK = [0, sy - OLD.sh[1] - R[BI.sp3][1], R[BI.uarmR][2] - R[BI.sp3][2] + 0.01];
    S(J.hips, this.bm[BI.hips], T(0, 0, 0)); S(J.chest, this.bm[BI.sp3], T(...this.chestK));
    const kx = sk.r[0] / 0.112, ky = sk.r[1] / 0.132, kz = sk.r[2] / 0.118; S(J.head, this.bm[BI.head], T(sk.c[0], sk.c[1] - 0.17 * ky, sk.c[2] - 0.005 * kz, kx, ky, kz));
    for (const [a, f, s] of [['la', 'lf', 'R'], ['ra', 'rf', 'L']]) { S(J[a], this.bm[BI['uarm' + s]], T(0, 0, 0)); S(J[f], this.bm[BI['hand' + s]], T(0, OLD.fore - PALM, 0.012)); }
    this.grip = this.grip || new THREE.Matrix4(); S(J.hand, this.grip, T(0, 0, 0));
    for (const [a, f, s] of [['ll', 'lk', 'R'], ['rl', 'rk', 'L']]) { S(J[a], this.bm[BI['thigh' + s]], T(0, 0, 0)); S(J[f], this.bm[BI['shin' + s]], T(0, 0, 0)); }
  }
  unsocket() { for (const k of ['hips', 'chest', 'head', 'la', 'lf', 'ra', 'rf', 'll', 'lk', 'rl', 'rk', 'hand']) delete this.J[k].updateMatrixWorld; }

  // ---- posa del burattino riportata sullo scheletro (this.B: rotazioni locali)
  puppet(w) {
    const J = this.J, O = this.B, W = this.PQ || (this.PQ = this.LQ.map(() => [0, 0, 0, 1])), e = (o) => { const q = o.quaternion; return [q.x, q.y, q.z, q.w]; }, m = (a, b) => qmul([0, 0, 0, 1], a, b), D = PERSONA.D, B = D.bones, I = [0, 0, 0, 1];
    const hq = e(J.hips), cq = m(hq, e(J.chest)), dq = m(w && w.arm && /smg|shotgun|rocket/.test(w.arm.k) && !w.clip ? qnl([0, 0, 0, 1], cq, m(hq, qax(1, 0, 0, J.chest.rotation.x)), 0.9) : cq, e(J.head)), hp = J.hips.position, k = clamp(hp.y / 0.95, 0, 1.2), H = [hp.x, hp.y + (this.hipY - 0.95) * k, hp.z];
    const hb = qnl([0, 0, 0, 1], I, hq, 0.85); W[BI.hips] = hb; W[BI.sp3] = cq; W[BI.sp1] = qnl([0, 0, 0, 1], hb, cq, 0.35); W[BI.sp2] = qnl([0, 0, 0, 1], hb, cq, 0.7); W[BI.head] = dq; W[BI.neck] = qnl([0, 0, 0, 1], cq, dq, 0.45);
    // posizioni del busto con queste rotazioni
    const P = this.PP || (this.PP = this.LQ.map(() => [0, 0, 0])), fk = (n) => { const b = B[BI[n]]; P[BI[n]] = add(P[b.p], qrot(W[b.p], b.o)); }; P[BI.hips] = H; fk('sp1'); fk('sp2'); fk('sp3'); const C0 = add(P[BI.sp3], qrot(cq, this.chestK));
    const PT = w && w.clip && w.porta; this.CU = [C0, cq]; if (PT && this.bs) for (const i of [0, 2]) H[i] += this.bs[i]; if (w && w.roof) this.duck(w.roof, H, W, fk, P); else { this.dk = 0; if (PT) { P[BI.hips] = H; for (const n of ['sp1', 'sp2', 'sp3', 'neck', 'head']) fk(n); } } if (PT) this.busto(PT, H, W, fk, P); else this.bs = null;
    if (!PT) this.sc = null;
    for (const [a, f, s, sx] of [['la', 'lf', 'R', -1], ['ra', 'rf', 'L', 1]]) {   // braccia: il pugno va dove lo tiene il burattino
      W[BI['clav' + s]] = W[BI.sp3]; fk('clav' + s); fk('uarm' + s); const uq = m(cq, e(J[a])), fist = add(add([sx * OLD.sh[0], OLD.sh[1], 0], qrot(e(J[a]), [0, -OLD.up, 0])), qrot(m(e(J[a]), e(J[f])), [0, -OLD.fore, 0])), T = add(C0, qrot(cq, fist));
      const hx = qrot(uq, [1, 0, 0]), r = PT ? this.scosta(PT, s, P[BI['uarm' + s]], T, hx) : ik2(P[BI['uarm' + s]], T, this.l('fore' + s), this.l('hand' + s) + PALM, hx, -1); W[BI['uarm' + s]] = r[0]; W[BI['fore' + s]] = W[BI['hand' + s]] = r[1];
      const mn = w && w.clip && w.mani && w.mani[sx]; if (mn) {   // (gt60) mano appoggiata su un bordo (js/parkour.js): p centro del palmo, F verso delle dita, N verso del palmo, k quanto
        const F = nrm(mn.F), x = nrm(sub(mn.N, F.map((v) => v * dot(mn.N, F)))).map((v) => v * -sx), y = [-F[0], -F[1], -F[2]], q = qbas(x, y, cross(x, y)), v = ik2(P[BI['uarm' + s]], add(mn.p, F, -PALM), this.l('fore' + s), this.l('hand' + s), hx, -1);
        qnl(W[BI['uarm' + s]], W[BI['uarm' + s]], v[0], mn.k); W[BI['fore' + s]] = qnl([0, 0, 0, 1], r[1], v[1], mn.k); W[BI['hand' + s]] = qnl([0, 0, 0, 1], r[1], q, mn.k); }
    }
    for (const [a, f, s, sx] of [['ll', 'lk', 'R', -1], ['rl', 'rk', 'L', 1]]) {   // gambe: la caviglia va dove la tiene il burattino
      const uq = m(hq, e(J[a])), sq = m(uq, e(J[f])), T = add(add(add([hp.x, hp.y, hp.z], qrot(hq, [sx * OLD.hip[0], OLD.hip[1], 0])), qrot(uq, [0, -OLD.th, 0])), qrot(sq, [0, -OLD.an, 0]));
      fk('thigh' + s); let hx = qrot(uq, [1, 0, 0]);
      const wf = w && w.clip && w.feet && w.feet[sx]; if (wf) {   // caviglia messa a mano (js/board.js): dritto lì, col ginocchio a metà fra il davanti e il piede. Le gambe del burattino di lato arrivano poco
        const k = wf[3] ?? w.feet.w; for (let i = 0; i < 3; i++) T[i] += (wf[i] - T[i]) * k; const d = sub(T, P[BI['thigh' + s]]), f = qrot(hq, [0, 0, 1]), a = clamp(Math.atan2(d[0], Math.max(0.12, d[2])), -1.1, 1.1) * 0.7 + Math.atan2(f[0], Math.max(0.3, f[2])) * 0.3, h1 = [Math.cos(a), 0, -Math.sin(a)]; const lat = w.feet.polo ? sst(0.3, 0.65, Math.abs(d[0]) / (len(d) || 1)) : 0;
        if (lat > 0) { const c = nrm(cross([Math.sin(a), 0.8 * lat, Math.cos(a)], d)); for (let i = 0; i < 3; i++) h1[i] += (c[i] - h1[i]) * lat; }   // gamba di lato all'altezza dell'anca (js/parkour.js): il ginocchio resta in alto, senza ribaltarsi
        hx = nrm(add(hx.map((v) => v * (1 - k)), h1, k)); }
      const r = ik2(P[BI['thigh' + s]], T, this.l('shin' + s), this.l('foot' + s), hx, 1); W[BI['thigh' + s]] = r[0]; W[BI['shin' + s]] = r[1];
      const fa = Math.atan2(-hx[2], hx[0]) / 2, flat = [0, Math.sin(fa), 0, Math.cos(fa)], lv = w && (w.ground || w.ride) ? 0.85 : 0.35; W[BI['foot' + s]] = qnl([0, 0, 0, 1], r[1], flat, lv); W[BI['toe' + s]] = W[BI['foot' + s]];
    }
    for (let i = 0; i < this.n; i++) { const b = B[i]; if (/^(fing|tip|thumb)/.test(b.n)) continue; if (b.p < 0) copyq(O.Q[i], W[i]); else qmul(O.Q[i], qinv(W[b.p]), W[i]); }
    O.H[0] = H[0] / this.legL; O.H[1] = (H[1] - this.hipY) / this.legL; O.H[2] = H[2] / this.legL; return O;
  }
  // (gt66) la testa e le spalle non passano la portiera aperta O (js/board.js, pannello): il bacino si sposta di qua, coi piedi fermi dove sono
  busto(O, H, W, fk, P) {
    let e = O.oltre(add(P[BI.head], qrot(W[BI.head], [0, 0.09, 0.02])), 0.13, true); for (const s of ['R', 'L']) { fk('clav' + s); fk('uarm' + s); e = Math.max(e, O.oltre(P[BI['uarm' + s]], 0.075, true)); }
    const b0 = this.bs || (this.bs = [0, 0, 0]), n = O.n, s0 = b0[0] * n[0] + b0[2] * n[2], b = clamp((s0 + e) * O.k, 0, 0.35), k = this.first ? 1 : Math.min(1, 0.03 / (Math.hypot(n[0] * b - b0[0], n[2] * b - b0[2]) || 1)); let d = 0;
    for (const i of [0, 2]) { const q = (n[i] * b - b0[i]) * k; b0[i] += q; H[i] += q; d += Math.abs(q); } if (d > 0) { P[BI.hips] = H; for (const q of ['sp1', 'sp2', 'sp3', 'neck', 'head']) fk(q); }
  }
  // e un braccio non ne passa mai il pannello: se il palmo o le dita ci finiscono dentro tornano di qua
  // quanto basta, e il gomito gira attorno alla linea spalla-mano fino a dove trova posto. Pugno in T, spalla in A, h asse del gomito
  scosta(O, s, A, T, h) {
    const L1 = this.l('fore' + s), L2 = this.l('hand' + s), M = this.sc || (this.sc = {}), m = M[s] || (M[s] = { d: [0, 0, 0], g: 0 }), n = O.n;
    const prova = (d, g) => {   // quanto resta oltre, col pugno riportato indietro di d e il gomito girato di g
      const q = add(T, d), r = ik2(A, q, L1, L2 + PALM, g ? qrot(qax(...nrm(sub(q, A)), g), h) : h, -1), a = qrot(r[0], [0, -1, 0]), b = qrot(r[1], [0, -1, 0]), E = add(A, a, L1), pt = (k, r) => O.oltre(add(E, b, k), r);
      return { r, mano: Math.max(pt(L2, 0.035), pt(L2 + PALM, 0.035), pt(L2 + 0.17, 0.02)), gomito: Math.max(O.oltre(E, 0.05), pt(L2 * 0.33, 0.045), pt(L2 * 0.66, 0.04), O.oltre(add(A, a, L1 * 0.6), 0.05)) };
    };
    const v3 = (k) => [n[0] * k, 0, n[2] * k]; let d = 0, g = 0, e = prova(v3(0), 0); for (let i = 0; i < 4 && e.mano > 0.002; i++) { d = Math.min(0.45, d + e.mano); e = prova(v3(d), 0); }
    if (e.gomito > 0.002) { let best = e.gomito; for (let i = 1; i <= 12 && best > 0.002; i++) for (const q of [i * 0.15, -i * 0.15]) { const v = Math.max(prova(v3(d), q).gomito, 0); if (v < best - 0.004) { best = v; g = q; } } }
    const v = this.first ? 9 : 1, D = sub(v3(d * O.k), m.d), l = len(D); if (l > 0) m.d = add(m.d, D, Math.min(1, 0.07 * v / l)); m.g += clamp(g * O.k - m.g, -0.2 * v, 0.2 * v); return prova(m.d, m.g).r;
  }
  // la testa (coi capelli o il cappello) non passa mai il tetto di un veicolo. R (js/occupants.js, roofOver): at(x, z) = quota del
  // soffitto nello spazio dell'eroe, sit 0..1. In piedi ci si china: bacino e schiena in avanti, mento al petto; da seduti ci si reclina e
  // ci si infossa nel sedile, con la testa che resta dritta. Si cerca il meno possibile che basta; quello che manca lo mettono le anche
  duck(R, H, W, fk, P) {
    const t = clamp(R.sit, 0, 1), ks = ['hips', 'sp1', 'sp2', 'sp3', 'neck', 'head'], W0 = ks.map((k) => W[BI[k]].slice()), H0 = H.slice(), D0 = [0.3, 0.55, 0.8, 1.0, 1.15, 1.2], D1 = [-0.5, -0.5, -0.42, -0.28, 0, 0.06], pts = this.crown();
    const over = (k) => {   // di quanto la testa passa il soffitto, chinandosi di k
      for (let i = 0; i < 6; i++) W[BI[ks[i]]] = qmul([0, 0, 0, 1], W0[i], qax(1, 0, 0, k * (D0[i] * (1 - t) + D1[i] * t)));
      H[0] = H0[0]; H[1] = H0[1]; H[2] = H0[2] + 0.1 * k * t; P[BI.hips] = H; for (let i = 1; i < 6; i++) fk(ks[i]);
      const h = P[BI.head], q = W[BI.head]; let m = -9; const x = q[0], y = q[1], z = q[2], w = q[3]; for (const p of pts) {   // h + q·p, senza creare niente: sono centinaia di punti a fotogramma (gt80)
        const tx = 2 * (y * p[2] - z * p[1]), ty = 2 * (z * p[0] - x * p[2]), tz = 2 * (x * p[1] - y * p[0]), e = h[1] + (p[1] + w * ty + z * tx - x * tz) - R.at(h[0] + (p[0] + w * tx + y * tz - z * ty), h[2] + (p[2] + w * tz + x * ty - y * tx)); if (e > m) m = e; } return m;
    };
    const k0 = this.dk; let a = 0, b = 1.25, m = over(0); if (m <= 0) b = 0; else
    if ((m = over(b)) > 0) a = b; else for (let i = 0; i < 9; i++) { const c = (a + b) / 2; if (over(c) > 0) a = c; else b = c; }
    if (!this.first) b = clamp(b, k0 - 0.045, k0 + 0.045);   // ci si china con continuità, senza scatti: il resto lo fanno le anche
    this.dk = b; m = over(b); if (m > 0) { H[1] -= m; for (let i = 1; i < 6; i++) fk(ks[i]); }
  }
  // i punti più in fuori della testa, capelli o cappello compresi, rispetto all'osso della testa (al più 45)
  crown() {
    if (this.crownP) return this.crownP; const g = this.mesh.geometry, p = g.attributes.position, h = headRest(), all = [], u = g.userData, ix = g.index.array, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, seen = new Uint8Array(p.count);
    for (let i = 0; i < u.f + u.body; i++) { const k = ix[i]; if (seen[k]) continue; seen[k] = 1; let w = 0; for (let j = 0; j < 4; j++) if (si[k * 4 + j] === BI.head) w += sw[k * 4 + j]; const y = p.getY(k) - h[1]; if (w > 200 && y > 0.05) all.push([p.getX(k) - h[0], y, p.getZ(k) - h[2]]); }
    const J = this.J.head, sk = PERSONA.D.skull, kx = sk.r[0] / 0.112, ky = sk.r[1] / 0.132, kz = sk.r[2] / 0.118, K = new THREE.Matrix4().makeScale(kx, ky, kz).setPosition(sk.c[0], sk.c[1] - 0.17 * ky, sk.c[2] - 0.005 * kz), v = new THREE.Vector3();
    J.traverse((o) => { if (!o.isMesh || !o.visible || !/^(hat:|crest)/.test(o.userData.k || '')) return; const M = new THREE.Matrix4(); for (let q = o; q !== J; q = q.parent) { q.updateMatrix(); M.premultiply(q.matrix); } M.premultiply(K); const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); all.push([v.x, v.y, v.z]); } });
    const out = new Set(); for (let r = 0; r < 5; r++) for (let q = 0; q < (r ? 11 : 1); q++) { const th = r * 0.42, ph = q / 11 * PI2, d = [Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)]; let b = null, m = -9; for (const c of all) { const e = dot(c, d); if (e > m) { m = e; b = c; } } if (b) out.add(b); }
    return (this.crownP = [...out]);
  }
  // la prossima posa si prende subito, senza dissolvenza da quella di prima
  snap() { this.first = true; this.fl = 0; this.an.azzera(); }
  clip(n) { return PERSONA.D.clips[n]; }
  // (gt63) il pugno si chiude e si apre in un decimo, non da un fotogramma all'altro
  dita(P, s, k, dt) { const D = this.pugni || (this.pugni = { R: k, L: k }); k = D[s] += (k - D[s]) * Math.min(1, dt * 22); this.fingers(P, s, k); }
  // dita: aperte e morbide (k 0) o chiuse a pugno (k 1), col pollice che si chiude sopra
  fingers(P, s, k) {
    const S = s === 'R' ? 1 : -1, d = nrm(PERSONA.D.thumb[s]); copyq(P.Q[BI['fing' + s]], qax(0, 0, S, 0.22 + 1.3 * k)); copyq(P.Q[BI['tip' + s]], qax(0, 0, S, 0.3 + 1.35 * k));
    const t = nrm([S * (0.12 + 0.2 * k), -0.85, 0.42 - 0.34 * k]); copyq(P.Q[BI['thumb' + s]], qarc(d, t));
  }

  // ---- un fotogramma: sceglie le mosse dallo stato del Walker, le mescola al burattino, appoggia i piedi, muove le ossa
  update(w, dt, ctx = {}) {
    if (w.lancio) { dt = Math.min(dt, 0.1); this.t += dt; this.libera(w, dt, ctx); return; }   // (gt63)
    dt = Math.min(dt, 0.1); this.t += dt; const t = this.t, sp = w.speed || 0, A = this.A, C = this.C, S = this.S, ov = this.over, arm = w.arm && w.arm.k !== 'fist' ? w.arm : null, D = PERSONA.D, clip = (n) => D.clips[n];
    let kU = 0, kD = 0, key = 'g', H0 = null; const still = 1 - Math.min(1, sp / 0.9);
    const full = !(w.rot && w.rot.on) && (w.clip || w.cower || w.hands || w.kneel || w.ride || ov.all); let death = -1;
    const rot = w.rot && w.rot.on ? w.rot : null;   // (gt63) rotolata a terra (js/rotola.js)
    if (rot) { key = 'rot'; this.kU = this.kD = 0; }
    else if (w.fallen >= 0) { death = w.fallen; key = w.rise >= 0 ? 'rise' : 'fall'; }
    else if (full) { kU = kD = 1; key = w.clip && w.mani ? 'pk' : 'p'; }
    else if (w.capriola >= 0) key = 'cap';
    // ---- base
    if (rot) this.rotola(rot, A, C);
    else if (key === 'cap') { const c = clip('roll'); const u = w.capriola; sample(c, (0.17 + 0.77 * u) * c.d, A.Q, A.H); A.H[0] = A.H[2] = 0; A.H[1] -= 0.36 * sst(-0.04, 0.08, u) * (1 - sst(0.14, 0.32, u)); }   // la mossa nasce da un tuffo: qui si va giù dalle ginocchia piegate, con le mani a terra (gt63)
    else if (death >= 0) { if (w.rise >= 0) sample(clip('getup'), w.rise, A.Q, A.H); else sample(clip('death'), death, A.Q, A.H); }
    else if (w.swim) {
      key = 'swim'; const k = Math.min(1, sp / 1.1); sample(clip('float'), t, A.Q, A.H); sample(clip('swim'), (this.ph = (this.ph + dt * (0.7 + 0.35 * sp)) % 1e4) , C.Q, C.H); mixp(A, A, C, sst(0, 1, k)); H0 = [0, -0.62 + 0.52 * sst(0, 1, k) - (w.y || 0) + 0.025 * Math.sin(t * 1.7), 0]; w.ph = this.ph / clip('swim').d * PI2;
      // (gt63) scatto in acqua: stile libero, un ciclo di bracciate ogni 2,2 m; da rana a libero e ritorno passando per il corpo disteso
      this.sl = clamp((this.sl || 0) + (w.sprinting && sp > 1.2 ? dt / 0.55 : -dt / 0.6), 0, 1); if (this.sl > 0) { const c = clip('crawl'), q = sst(0, 1, this.sl); this.cr = ((this.cr || 0) + dt * (0.35 + sp * 0.33)) % 3000; sample(c, this.cr % 3 / 3 * c.d, C.Q, C.H); mixp(A, A, C, q); H0[1] += (-0.09 - (w.y || 0) - H0[1]) * q; if (q > 0.5) w.ph = this.cr * PI2; } else this.cr = 0.05; w.crawl = this.sl;
      if ((this.slr || this.sl % 1) && !this.first) { this.slr = 0; for (let i = 1; i < this.n; i++) { const p = this.V.Q[i], q = A.Q[i], a = 2 * Math.acos(Math.min(1, Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]))); if (a > 0.36) { this.slr = 1; qnl(q, p, q, 0.36 / a); } } }   // le braccia passano da una nuotata all'altra senza scatti
    } else {   // a terra e in aria: andature, salti e atterraggi (js/andatura.js, gt63)
      this.an.base(w, dt, A, C, S); const mv = this.an.mv, back = Math.cos(w.strafe || 0) < -0.2 ? -1 : 1;
      // passo di lato e all'indietro: le gambe girano verso il moto, il busto resta sul bersaglio
      let sf = w.strafe || 0; if (back < 0) sf = sf > 0 ? sf - Math.PI : sf + Math.PI; sf = clamp(sf, -1.25, 1.25) * mv; this.sf = (this.sf || 0) + (sf - (this.sf || 0)) * Math.min(1, dt * 9);
      if (Math.abs(this.sf) > 0.01) { qmul(A.Q[0], qax(0, 1, 0, this.sf), A.Q[0].slice()); for (const [b, k] of [['sp1', 0.3], ['sp2', 0.35], ['sp3', 0.35]]) { const i = BI[b]; qmul(A.Q[i], qax(0, 1, 0, -this.sf * k), A.Q[i].slice()); } }
      if (w.stoop) { const i = BI.sp2; qmul(A.Q[i], qax(1, 0, 0, w.stoop), A.Q[i].slice()); }
      // guardia e colpi
      const co = w.atk && w.atk.corsa, gt = co && w.atk.n >= 2 ? 0 : w.atk ? 1 : clamp(w.guard || 0, 0, 1); this.gk = still > 0.3 && !co ? gt : clamp(gt, (this.gk || 0) - dt * 6, (this.gk || 0) + dt * 9); const gk = this.gk;   // (gt63) correndo la guardia sale e scende senza scatti
      if (gk > 0 && !arm) { const c = clip('guard'); sample(c, c.d, C.Q, C.H); if (still > 0.3) mixp(A, A, C, gk); else this.upper(A, C, gk * 0.9); }
      if (w.atk && w.atk.n < 2) { const n = w.atk.n === 0 ? 'cross' : 'jab', c = clip(n), hit = n === 'jab' ? 0.27 : 0.4, u = w.atk.u, tt = u < 0.42 ? hit * (0.25 + 0.75 * u / 0.42) : hit + (co ? Math.min(1, (u - 0.42) / 0.36) : (u - 0.42) / 0.58) * (c.d - hit) * (co ? 0.9 : 0.75);   // correndo il braccio torna subito, non resta teso
        sample(c, tt, C.Q, C.H); if (still > 0.3 && !w.atk.corsa) mixp(A, A, C, Math.min(1, u * 8)); else this.upper(A, C, Math.min(1, u * 8) * (co ? 1 - sst(0.62, 0.88, u) : 1)); }
      else if (w.atk && w.atk.corsa && w.atk.n === 2) this.calcio(A, w.atk);
      else if (w.atk && w.atk.n === 2) { kU = kD = 1; key = 'k'; }
      else if (w.atk && w.atk.n === 3) { const c = clip('swing'), u = w.atk.u, tt = u < 0.5 ? 0.18 + u / 0.5 * 0.42 : 0.6 + (u - 0.5) / 0.5 * 0.55; sample(c, tt, C.Q, C.H); const q = Math.min(1, u * 7) * (1 - sst(0.85, 1, u)); if (still > 0.3) mixp(A, A, C, q); else this.upper(A, C, q); }
      if (arm && !(w.atk && w.atk.n === 3)) {
        const a = clamp(arm.aim || 0, 0, 1);
        if (arm.k === 'pistol') {   // due mani, tesa verso il bersaglio; alzo dalla mira
          const p = clamp((arm.p || 0) / 0.75, -1, 1); if (a > 0) { sample(clip('pistolN'), 0.08, C.Q, C.H); if (Math.abs(p) > 0.01) { sample(clip(p > 0 ? 'pistolU' : 'pistolD'), 0.08, S.Q, S.H); mixp(C, C, S, Math.abs(p)); } if (arm.kick > 0) { sample(clip('shoot'), 0.04 + 0.1 * (1 - arm.kick), S.Q, S.H); mixp(C, C, S, arm.kick * 0.7); } this.upper(A, C, sst(0, 1, a)); }
        } else if (arm.k === 'bat') kU = a;
        else if ((arm.k === 'grenade' || arm.k === 'molotov') && arm.th > 0) { const c = clip('throw'), u = arm.th; sample(c, u < 0.5 ? 0.12 + u / 0.5 * 0.4 : 0.52 + (u - 0.5) / 0.5 * 0.5, C.Q, C.H); this.upper(A, C, Math.min(1, u * 9) * (1 - sst(0.88, 1, u))); }
        else if (arm.k === 'grenade' || arm.k === 'molotov') kU = a; else kU = 1;   // armi lunghe: il burattino le tiene a due mani
      }
      if (w.push) kU = 1;
    }
    if (w.flinch > 0) { const f = Math.min(1, w.flinch), c = clip('hitC'); sample(c, 0.05 + (1 - f) * 0.28, C.Q, C.H); mixp(A, A, C, f, this.mU); }
    const fk = 0.12 + 0.5 * sst(2, 4, w.swim ? 0 : this.an.sp) * (1 - this.an.rc); if (w.clip && w.mani) for (const s of ['R', 'L']) this.dita(A, s, w.presa || 0, dt); else if (w.clip && w.dita) for (const s of ['R', 'L']) this.dita(A, s, Math.max(fk, w.dita[s]), dt); else { this.dita(A, 'R', arm || w.atk || (w.guard > 0.4) || w.ride ? 1 : fk, dt); this.dita(A, 'L', (arm && (arm.k !== 'bat') && (arm.aim > 0.3 || !/pistol|gren|molo/.test(arm.k))) || w.atk || (w.guard > 0.4) || w.ride ? 1 : fk, dt); }   // correndo i pugni sono socchiusi
    // ---- burattino: pesi che salgono e scendono in fretta ma senza scatti
    const r = Math.min(1, dt * 14); this.kU += (kU - this.kU) * (full ? 1 : r); this.kD += (kD - this.kD) * (full ? 1 : r); if (this.kU < 0.004) this.kU = 0; if (this.kD < 0.004) this.kD = 0;
    if (this.kU || this.kD || ov.ra || ov.la) { const B = this.puppet(w); for (let i = 0; i < this.n; i++) if (/^(fing|tip|thumb)/.test(D.bones[i].n)) copyq(B.Q[i], A.Q[i]);
      const M = this.M || (this.M = new Float32Array(this.n)); for (let i = 0; i < this.n; i++) { const u = this.mU[i]; M[i] = Math.max(u * this.kU, (1 - u) * this.kD, this.mR[i] * (ov.la || 0), this.mL[i] * (ov.ra || 0)); }
      if (this.kU && !this.kD) this.torso(A, B, M); else mixp(A, A, B, 1, M); }
    // ---- cambio di stato: dissolvenza dalla posa che si vedeva
    if (key !== this.key) { if (!this.first) { copy(this.F, this.V); if (rot && rot.da) { const q = qax(0, 1, 0, rot.da); qmul(this.F.Q[0], q, this.F.Q[0].slice()); this.F.H = qrot(q, this.F.H); } this.fl = this.fade = key === 'rot' ? 0.3 : key === 'fall' ? 0.12 : key === 'cap' ? 0.15 : key === 'pk' ? 0.1 : this.key === 'pk' || this.key === 'cap' ? 0.18 : key === 'air' ? 0.14 : key === 'p' || this.key === 'p' ? 0.2 : 0.25; } this.key = key; }
    if (H0) { A.H[0] = 0; A.H[2] = 0; A.H[1] = (H0[1] - this.hipY) / this.legL; }
    if (this.fl > 0) { this.fl -= dt; const f = clamp(this.fl / this.fade, 0, 1); if (rot) { const g = f > 0 ? Math.min(1, 1.7 * dt / (this.fl + dt)) : 1; let r = 0; for (let i = 0; i < this.n; i++) { const p = this.F.Q[i], q = A.Q[i], a = 2 * Math.acos(Math.min(1, Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]))); if (i && a * g > 0.3) r = 1; qnl(q, p, q, i ? Math.min(g, 0.3 / (a + 1e-6)) : g); } if (r && f <= 0) this.fl = 1e-4; for (let i = 0; i < 3; i++) A.H[i] = this.F.H[i] + (A.H[i] - this.F.H[i]) * g; this.sopra(A); copy(this.F, A); } else mixp(A, A, this.F, f * f * (3 - 2 * f)); }   // rotolando la posa d'arrivo corre: ci si avvicina a passi corti
    if (rot && !this.first) { const m = 30 * dt; for (let i = 1; i < this.n; i++) { const p = this.V.Q[i], q = A.Q[i], a = 2 * Math.acos(Math.min(1, Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]))); if (a > m) qnl(q, p, q, m / a); } }   // tra due mosse quasi opposte la via più corta cambiava lato da un fotogramma all'altro: un braccio saltava di mezzo giro
    this.first = false; copy(this.V, A); this.solve(w, dt, A, ctx, death);
  }
  // le anche abbastanza alte perché i piedi, cadendo, non passino sotto terra
  sopra(A) {
    const B = PERSONA.D.bones, g = (a, b) => qmul([0, 0, 0, 1], a, b); let lo = 0.04; for (const s of ['R', 'L']) { let q = A.Q[0], y = this.hipY + A.H[1] * this.legL; for (const k of ['thigh', 'shin', 'foot', 'toe']) { const i = BI[k + s]; y += qrot(q, B[i].o)[1]; q = g(q, A.Q[i]); lo = Math.min(lo, y - 0.02); } }
    if (lo < 0.04) A.H[1] += (0.04 - lo) / this.legL;
  }
  // calcio in corsa (gt63): al posto di una falcata la gamba sale tesa davanti, il busto si tira un po' indietro; poi quel piede si appoggia
  calcio(A, a) {
    const s = a.piede < 0 ? 'R' : 'L', u = a.u, h = 0.42, w = sst(0.02, 0.24, u) * (1 - sst(h + 0.1, 0.78, u)), e = sst(0.24, h, u) * (1 - sst(h + 0.06, 0.72, u)), sx = a.piede, l = 0.5 * w * (0.4 + 0.6 * e);
    const S = (k, q) => { const i = BI[k + s]; qnl(A.Q[i], A.Q[i], q, w); }; S('thigh', qmul([0, 0, 0, 1], qax(0, 0, 1, sx * 0.08), qax(1, 0, 0, -1.45 - 0.2 * e + 0.12))); S('shin', qax(1, 0, 0, 1.75 - 1.6 * e)); S('foot', qax(1, 0, 0, -0.1));
    for (const k of ['sp1', 'sp2', 'sp3']) { const i = BI[k]; qmul(A.Q[i], qax(1, 0, 0, -l / 3), A.Q[i].slice()); } A.H[1] += 0.05 * e / this.legL;
  }
  // rotolata (gt63): il giro dalla fase di R, poi la posa a terra e il rialzarsi; pn e rn: la pendenza del suolo lungo e di traverso
  rotola(R, A, C) {
    const D = PERSONA.D, c = D.clips[R.lat < 0 ? 'rotD' : 'rotS'], g = D.clips.getup;
    const m = sst(0, 1, R.molle); if (m < 1) { sample(c, (R.g * 0.5 % 1) * c.d, A.Q, A.H); A.H[0] = A.H[2] = 0; } if (m > 0) { const o = m < 1 ? C : A; sample(g, R.tc, o.Q, o.H); if (m < 1) mixp(A, A, C, m); }   // molle: quanto si è già abbandonato sulla schiena, posa da cui ci si rialza
    A.H[1] += (R.alto + (R.st === 'su' ? 0.03 * sst(g.d * 0.55, g.d, R.tc) : 0)) / this.legL; if (R.pn || R.rn) qmul(A.Q[0], qmul([0, 0, 0, 1], qax(1, 0, 0, R.pn), qax(0, 0, 1, R.rn)), A.Q[0].slice());
  }
  // (gt63) caduta libera, vela e schianto: la posa intera la scrive js/lancio.js in A; qui la dissolvenza e le ossa
  libera(w, dt, ctx) {
    const A = this.A, L = w.lancio; if (L.nuovo) { L.nuovo = false; this.first = true; this.fl = 0; } L.corpo(this, A, dt); if (L.ts > 0 && L.ts < 0.3) { const y = A.H[1]; this.sopra(A); A.H[1] = y + (A.H[1] - y) * (1 - sst(0.12, 0.3, L.ts)); } if (this.key !== 'cl') { if (!this.first) { copy(this.F, this.V); this.fl = this.fade = 0.2; } this.key = 'cl'; } this.kU = this.kD = 0; this.an.azzera();
    if (this.fl > 0) { this.fl -= dt; const f = clamp(this.fl / this.fade, 0, 1); mixp(A, A, this.F, f * f * (3 - 2 * f)); } this.first = false; copy(this.V, A); this.solve(w, dt, A, ctx, 1);
  }
  D_() { return PERSONA.D.bones; }
  // solo il busto dal burattino, con le gambe della mossa: l'orientamento del petto è quello del burattino nel mondo, non rispetto alle anche
  torso(A, B, M) {
    this.chestTo(A, this.PQ[BI.sp3], this.kU); const i1 = BI.sp1, i2 = BI.sp2, i3 = BI.sp3;
    for (let i = 0; i < this.n; i++) if (i !== i1 && i !== i2 && i !== i3 && M[i] > 0) qnl(A.Q[i], A.Q[i], B.Q[i], M[i]);
  }
  // il petto verso l'orientamento c (nello spazio dell'eroe), quanto k: la correzione si divide tra le tre vertebre
  chestTo(A, c, k) {
    const i1 = BI.sp1, i2 = BI.sp2, i3 = BI.sp3, h = A.Q[0], g = (a, b) => qmul([0, 0, 0, 1], a, b), w1 = g(h, A.Q[i1]), w2 = g(w1, A.Q[i2]), w3 = g(w2, A.Q[i3]), n3 = qnl([0, 0, 0, 1], w3, c, k), n1 = qnl([0, 0, 0, 1], h, n3, 0.33), n2 = qnl([0, 0, 0, 1], h, n3, 0.67);
    const l1 = qnl([0, 0, 0, 1], w1, n1, k), l2 = qnl([0, 0, 0, 1], w2, n2, k); qmul(A.Q[i1], qinv(h), l1); qmul(A.Q[i2], qinv(l1), l2); qmul(A.Q[i3], qinv(l2), n3);
  }
  // busto e braccia della mossa C sopra le gambe di A: correndo il bacino è inclinato e gira, il petto resta com'è nella mossa C
  upper(A, C, k) {
    const g = (a, b) => qmul([0, 0, 0, 1], a, b), c = g(g(g(C.Q[0], C.Q[BI.sp1]), C.Q[BI.sp2]), C.Q[BI.sp3]); mixp(A, A, C, k, this.mU); this.chestTo(A, c, k);
  }
  solve(w, dt, A, ctx, death) {
    const D = PERSONA.D, B = D.bones, WQ = this.WQ, WP = this.WP, legs = 1 - this.kD, on = w.ground && !w.ride && !w.swim && death < 0 && !w.clip && !(w.capriola >= 0) && !(w.rot && w.rot.on);
    // inclinazione: verso l'interno in curva, avanti quando si spinge, indietro quando si frena
    const an = this.an, aria = !w.ground && !w.ride && !w.swim && death < 0 && !w.clip && !(w.capriola >= 0) && !(w.rot && w.rot.on); an.piega(w, dt, on); const til = qmul([0, 0, 0, 1], qax(0, 0, 1, an.tr * legs), qax(1, 0, 0, an.th * legs)); let H = [A.H[0] * this.legL, this.hipY + A.H[1] * this.legL, A.H[2] * this.legL]; H = qrot(til, H);
    const fk = (i0 = 0) => { for (let i = i0; i < this.n; i++) { const b = B[i]; if (b.p < 0) { WP[i] = H; qmul(WQ[i], til, A.Q[i]); } else { WP[i] = add(WP[b.p], qrot(WQ[b.p], b.o)); qmul(WQ[i], WQ[b.p], A.Q[i]); } } };
    fk();
    // ---- piedi: inchiodati al suolo mentre appoggiano, ognuno sul suo gradino (js/andatura.js)
    an.piedi(w, dt, H, ctx.ground, legs, on || aria, til);
    for (let i = 0; i < this.n; i++) { const p = WP[i], q = WQ[i]; _q.set(q[0], q[1], q[2], q[3]); this.bm[i].makeRotationFromQuaternion(_q).setPosition(p[0], p[1], p[2]); }
    // la pistola puntata: la canna guarda dove si mira, qualunque cosa faccia il polso
    { const i = BI.handR, q = WQ[i], a = w.arm && w.arm.k === 'pistol' && death < 0 && !w.clip ? sst(0, 1, clamp(w.arm.aim || 0, 0, 1)) : 0, g = a > 0 ? qnl([0, 0, 0, 1], q, qax(1, 0, 0, -(Math.PI / 2 + (w.arm.p || 0))), a) : q, p = add(WP[i], qrot(q, [0, -PALM, 0.012])); _q.set(g[0], g[1], g[2], g[3]); this.grip.makeRotationFromQuaternion(_q).setPosition(p[0], p[1], p[2]); }
    for (const [g, s] of [['la', 'R'], ['ra', 'L']]) if (this.J[g].visible === false) { const z = 1e-4; for (const b of ['uarm', 'fore', 'hand', 'fing', 'tip', 'thumb']) { const m = this.bm[BI[b + s]], p = WP[BI['uarm' + s]]; m.makeScale(z, z, z).setPosition(p[0], p[1], p[2]); } }   // braccia sotto la mantellina
    this.over.ra = this.over.la = this.over.all = 0;
  }
  // posizione di un osso nello spazio dell'eroe (per le prove)
  at(n) { return this.WP[BI[n]].slice(); }
}
const copyq = (o, a) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; o[3] = a[3]; return o; }, nrmq = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return q.map((v) => v / l); };
// attrezzi per js/andatura.js
const KIT = { sample, mixp, qmul, BI: null, ossa: (b) => { KIT.BI = BI; return { BI, WQ: b.WQ, WP: b.WP, O: PERSONA.D.bones.map((q) => q.o), rest, ik2, qrot, qmul, L1: b.l('shinR'), L2: b.l('footR') }; } };
export { BI, qmul, qax, qnl, qrot, qinv, qdir, ik2, add, sub, nrm, cross };   // per js/lancio.js (gt63)
