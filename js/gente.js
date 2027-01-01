// La gente col corpo nuovo (gt56): passanti, commessi, clienti, guidatori. Otto corpi MakeHuman (tools/gente.py, CC0) sullo stesso
// scheletro di 28 ossa del protagonista (js/persona.js) e con le stesse mosse (data/mosse.bin).
// Tutta la folla è UNA mesh (Folla): ogni persona ha il suo pezzo di geometria (tre livelli di dettaglio, colori nei vertici) e la sua riga
// di ossa in una tessitura; si disegna con un solo materiale, un solo atlante e una sola chiamata (multi-draw: solo chi si vede, ognuno
// al dettaglio che merita). Le ossa si muovono a costo minimo (Anima): mosse vere campionate su array piatti, niente oggetti nuovi per
// fotogramma, chi è lontano ogni 2-4 fotogrammi, chi è fuori campo mai. Le pose speciali (mani in alto, volante, sella, ginocchio…) le
// decide ancora il burattino a blocchi (js/foot.js) e qui si riportano sulle ossa. Se i file non arrivano resta la gente a blocchi.
import * as THREE from 'three';
import { PERSONA, loadPersona } from './persona.js?v=gt101';
import { scomprimi } from './comprimi.js?v=gt101';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, PI2 = Math.PI * 2;
const F32 = Float32Array, NB = 28, ROW = (NB + 2) * 3;   // ossa, radice (riga 28), oggetto in mano (riga 29): tre pixel ciascuna
export const GENTE = { ready: false, D: null, mat: null };
const waits = []; let loading = null, BI = {}, PAR = null;
export const BONE = (k) => BI[k];
export function genteReady(f) { if (GENTE.ready) f(); else waits.push(f); }

// ---------------------------------------------------------------- dati
export function loadGente(v = '') {
  if (loading) return loading;
  const bin = fetch('data/gente.bin' + v).then((r) => { if (!r.ok) throw new Error('gente.bin ' + r.status); return r.arrayBuffer(); }).then(scomprimi);
  const img = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('gente.webp')); i.src = 'data/gente.webp' + v; });
  loading = Promise.all([loadPersona(v), bin, img]).then(([P, b, atlas]) => {
    const n = new DataView(b).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), o = 8 + n, D = { H, S: {}, clips: P.clips };
    PAR = H.par; BI = {}; H.names.forEach((k, i) => { BI[k] = i; });
    for (const s of ['m', 'f']) {
      const X = H.sex[s], S = D.S[s] = { P: {}, B: X.bodies.map((q) => new Corpo(q)) };
      for (const [k, p] of Object.entries(X.P)) S.P[k] = { var: p.var, g: p.g ? 1 / s2l(p.g) : 0, L: p.L.map((l) => l && { n: l.n, t: l.t, uv: new Uint16Array(b, o + l.uv, l.n * 2), sk: new Uint8Array(b, o + l.sk, l.n * 4), sw: new Uint8Array(b, o + l.sw, l.n * 4), slot: new Uint8Array(b, o + l.slot, l.n), ao: new Uint8Array(b, o + l.ao, l.n), idx: new Uint16Array(b, o + l.idx, l.t * 3), pos: l.pos.map((q) => new Uint16Array(b, o + q, l.n * 3)), nor: l.nor.map((q) => new Int8Array(b, o + q, l.n * 3)), hid: l.hid === undefined ? null : new Uint32Array(b, o + l.hid, l.n), hidt: l.hidt === undefined ? null : new Uint32Array(b, o + l.hidt, l.t * 7), scalp: l.scalp === undefined ? null : new Uint8Array(b, o + l.scalp, l.n) }) };
    }
    const T = D.tex = new THREE.Texture(atlas); T.colorSpace = THREE.SRGBColorSpace; T.flipY = false; T.anisotropy = 4; T.needsUpdate = true;
    GENTE.D = D; GENTE.mat = material(T); GENTE.depth = depthMaterial(); D.str = strides(P); GENTE.ready = true; for (const f of waits.splice(0)) f(); return D;
  });
  loading.catch((e) => { console.warn('gente nuova non disponibile, resta quella a blocchi:', e.message); loading = null; });
  return loading;
}
const s2l = (v) => { v /= 255; return v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const _c = new THREE.Color(), LIN = new Map(), lin = (h) => { let c = LIN.get(h); if (!c) { _c.set(h); LIN.set(h, (c = [_c.r, _c.g, _c.b])); } return c; };

// ---------------------------------------------------------------- shader: posizione = radice · somma pesata delle ossa; colore dai vertici (radice quadrata, per avere più toni scuri)
const KC = 2.6;   // il colore del vertice arriva fino a 2,6 (compensa i grigi dell'atlante)
const PARS = `
uniform highp sampler2D batchingTexture;
attribute vec4 gCol, gIdx, gWei;
void gRow( const in int b, const in int r, const in float w, inout vec4 A, inout vec4 B, inout vec4 C ) { A += w * texelFetch( batchingTexture, ivec2( b * 3, r ), 0 ); B += w * texelFetch( batchingTexture, ivec2( b * 3 + 1, r ), 0 ); C += w * texelFetch( batchingTexture, ivec2( b * 3 + 2, r ), 0 ); }
mat4 gMat() {
  int r = int( gCol.a * 255.0 + 0.5 ); vec4 A = vec4( 0.0 ), B = vec4( 0.0 ), C = vec4( 0.0 ), P = vec4( 0.0 ), Q = vec4( 0.0 ), R = vec4( 0.0 );
  for ( int i = 0; i < 4; i ++ ) if ( gWei[ i ] > 0.0 ) gRow( int( gIdx[ i ] + 0.5 ), r, gWei[ i ], A, B, C );
  gRow( ${NB}, r, 1.0, P, Q, R );
  vec4 k = vec4( 0.0, 0.0, 0.0, 1.0 ); mat4 X = transpose( mat4( P, Q, R, k ) ), Y = transpose( mat4( A, B, C, k ) ); return X * Y;
}
`;
const hook = (sh, col) => {
  sh.vertexShader = sh.vertexShader.replace('#include <batching_pars_vertex>', PARS).replace('#include <batching_vertex>', 'mat4 batchingMatrix = gMat();');
  if (col) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `vColor = gCol.rgb * gCol.rgb * ${KC.toFixed(2)};`);
};
function material(map) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }); m.onBeforeCompile = (sh) => hook(sh, true); m.customProgramCacheKey = () => 'gente1'; return m;
}
function depthMaterial() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (sh) => hook(sh, false); m.customProgramCacheKey = () => 'genteD1'; return m; }

// ---------------------------------------------------------------- matematica su array piatti, senza oggetti nuovi
const V3 = () => new Float64Array(3), V4 = () => new Float64Array(4), many = (f, n) => Array.from({ length: n }, f);
const qm = (o, a, b) => { const ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
const qim = (o, a, b) => { const ax = -a[0], ay = -a[1], az = -a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };   // a⁻¹·b
const qr = (o, q, x, y, z) => { const a = q[0], b = q[1], c = q[2], w = q[3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; };
const qn = (o, a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t, u = 1 - t, x = a[0] * u + b[0] * s, y = a[1] * u + b[1] * s, z = a[2] * u + b[2] * s, w = a[3] * u + b[3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); o[0] = x * l; o[1] = y * l; o[2] = z * l; o[3] = w * l; return o; };
const qset = (o, x, y, z, a) => { const s = Math.sin(a / 2); o[0] = x * s; o[1] = y * s; o[2] = z * s; o[3] = Math.cos(a / 2); return o; };
const cp = (o, a) => { for (let i = 0; i < a.length; i++) o[i] = a[i]; return o; };
const T1 = V4(), T2 = V4(), T3 = V4(), T4 = V4(), W1 = V3(), W2 = V3(), W3 = V3(), W4 = V3(), ID = Float64Array.of(0, 0, 0, 1);
// moltiplica a sinistra la rotazione locale dell'osso b (dentro Q piatto) per la rotazione q
const pre = (Q, b, q) => { const i = b * 4, bx = Q[i], by = Q[i + 1], bz = Q[i + 2], bw = Q[i + 3], ax = q[0], ay = q[1], az = q[2], aw = q[3]; Q[i] = aw * bx + ax * bw + ay * bz - az * by; Q[i + 1] = aw * by - ax * bz + ay * bw + az * bx; Q[i + 2] = aw * bz + ax * by - ay * bx + az * bw; Q[i + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const put4 = (Q, b, q) => { const i = b * 4; Q[i] = q[0]; Q[i + 1] = q[1]; Q[i + 2] = q[2]; Q[i + 3] = q[3]; };
// osso che punta in direzione d (suo -y) con l'asse del piegamento h (suo x): quaternione
function qdir(o, dx, dy, dz, hx, hy, hz) {
  const k = hx * dx + hy * dy + hz * dz; let x0 = hx - dx * k, x1 = hy - dy * k, x2 = hz - dz * k; const l = 1 / (Math.sqrt(x0 * x0 + x1 * x1 + x2 * x2) || 1); x0 *= l; x1 *= l; x2 *= l;
  const y0 = -dx, y1 = -dy, y2 = -dz, z0 = x1 * y2 - x2 * y1, z1 = x2 * y0 - x0 * y2, z2 = x0 * y1 - x1 * y0, t = x0 + y1 + z2;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); o[3] = 0.25 / s; o[0] = (y2 - z1) * s; o[1] = (z0 - x2) * s; o[2] = (x1 - y0) * s; }
  else if (x0 > y1 && x0 > z2) { const s = 2 * Math.sqrt(1 + x0 - y1 - z2); o[3] = (y2 - z1) / s; o[0] = 0.25 * s; o[1] = (y0 + x1) / s; o[2] = (z0 + x2) / s; }
  else if (y1 > z2) { const s = 2 * Math.sqrt(1 + y1 - x0 - z2); o[3] = (z0 - x2) / s; o[0] = (y0 + x1) / s; o[1] = 0.25 * s; o[2] = (z1 + y2) / s; }
  else { const s = 2 * Math.sqrt(1 + z2 - x0 - y1); o[3] = (x1 - y0) / s; o[0] = (z0 + x2) / s; o[1] = (z1 + y2) / s; o[2] = 0.25 * s; }
  return o;
}
// due ossa da A al bersaglio T: q1, q2 rotazioni nel mondo; s = +1 ginocchio, -1 gomito
function ik2(q1, q2, A, T, L1, L2, hx, hy, hz, s) {
  let dx = T[0] - A[0], dy = T[1] - A[1], dz = T[2] - A[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L < 1e-4) { dx = 0; dy = -1; dz = 0; L = 1; } dx /= L; dy /= L; dz /= L; L = clamp(L, Math.abs(L1 - L2) * 1.02 + 0.02, (L1 + L2) * 0.999);
  const k = hx * dx + hy * dy + hz * dz; hx -= dx * k; hy -= dy * k; hz -= dz * k; let hl = Math.sqrt(hx * hx + hy * hy + hz * hz); if (hl < 1e-3) { hx = dy; hy = -dx; hz = 0; hl = Math.sqrt(hx * hx + hy * hy) || 1; } hx /= hl; hy /= hl; hz /= hl;
  const a = Math.acos(clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1)), b = Math.acos(clamp((L2 * L2 + L * L - L1 * L1) / (2 * L2 * L), -1, 1));
  qset(T4, hx, hy, hz, -s * a); qr(W4, T4, dx, dy, dz); qdir(q1, W4[0], W4[1], W4[2], hx, hy, hz); qset(T4, hx, hy, hz, s * b); qr(W4, T4, dx, dy, dz); qdir(q2, W4[0], W4[1], W4[2], hx, hy, hz);
}

// ---------------------------------------------------------------- un corpo: misure prese dallo scheletro
const PALM = 0.075, OLD = { sh: [0.255, 0.43], up: 0.29, fore: 0.3, hip: [0.1, -0.02], th: 0.44, an: 0.4 };   // misure del burattino (js/foot.js)
const HERO_LEG = 0.866;
class Corpo {
  constructor(q) {
    this.h = q.h; this.skull = q.skull; this.back = q.back; this.o = q.bones.map((b) => Float64Array.from(b.o)); this.inv = new Float64Array(NB * 12);
    q.bones.forEach((b, i) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) this.inv[i * 12 + r * 4 + c] = b.inv[c * 4 + r]; });
    const R = this.R = []; q.bones.forEach((b, i) => { R[i] = b.p < 0 ? b.o.slice() : b.o.map((v, k) => v + R[b.p][k]); });
    const n = (k) => BI[k], len = (k) => Math.hypot(...this.o[n(k)]); this.hipY = R[0][1]; this.leg = R[n('thighR')][1] - R[n('footR')][1]; this.ankY = R[n('footR')][1]; this.toeY = R[n('toeR')][1];
    this.L = { fore: len('foreR'), hand: len('handR'), shin: len('shinR'), foot: len('footR') }; const sy = R[n('uarmR')][1]; this.chest = [0, sy - OLD.sh[1] - R[n('sp3')][1], R[n('uarmR')][2] - R[n('sp3')][2] + 0.01];
    this.wide = clamp((q.hipW + 0.045 - Math.abs(R[n('uarmR')][0])) / 0.55, 0.0, 0.2);   // braccia un po' in fuori su chi ha i fianchi larghi
    // dita: aperte e morbide, o chiuse a pugno col pollice sopra
    this.fing = [0.12, 0.75, 1].map((k) => { const Q = new F32(6 * 4), t = V4(); ['R', 'L'].forEach((s, j) => { const S = j ? -1 : 1; put4(Q, j * 3, qset(t, 0, 0, S, 0.22 + 1.3 * k)); put4(Q, j * 3 + 1, qset(t, 0, 0, S, 0.3 + 1.35 * k)); const a = q.thumb[s], al = Math.hypot(...a), b = [S * (0.12 + 0.2 * k), -0.85, 0.42 - 0.34 * k], bl = Math.hypot(...b), A = a.map((v) => v / al), C = b.map((v) => v / bl); t[0] = A[1] * C[2] - A[2] * C[1]; t[1] = A[2] * C[0] - A[0] * C[2]; t[2] = A[0] * C[1] - A[1] * C[0]; t[3] = 1 + A[0] * C[0] + A[1] * C[1] + A[2] * C[2]; const l = Math.hypot(...t); put4(Q, j * 3 + 2, t.map((v) => v / l)); }); return Q; });
  }
}
// ossa nel mondo della figura: posizioni WP e rotazioni WQ (comuni a tutti, valgono finché non si calcola un'altra persona)
const WQ = many(V4, NB), WP = many(V3, NB);
function fk(B, Q, hx, hy, hz) {
  for (let i = 0; i < NB; i++) {
    const p = PAR[i], j = i * 4; T1[0] = Q[j]; T1[1] = Q[j + 1]; T1[2] = Q[j + 2]; T1[3] = Q[j + 3];
    if (p < 0) { WP[i][0] = hx; WP[i][1] = hy; WP[i][2] = hz; cp(WQ[i], T1); } else { const o = B.o[i], a = WP[p], b = WP[i]; qr(b, WQ[p], o[0], o[1], o[2]); b[0] += a[0]; b[1] += a[1]; b[2] += a[2]; qm(WQ[i], WQ[p], T1); }
  }
}
// matrice (THREE.Matrix4) dell'osso k dell'ultima persona calcolata
export function boneTo(M, k) {
  const q = WQ[BI[k]], p = WP[BI[k]], e = M.elements, x = q[0], y = q[1], z = q[2], w = q[3], x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  e[0] = 1 - yy - zz; e[1] = xy + wz; e[2] = xz - wy; e[3] = 0; e[4] = xy - wz; e[5] = 1 - xx - zz; e[6] = yz + wx; e[7] = 0; e[8] = xz + wy; e[9] = yz - wx; e[10] = 1 - xx - yy; e[11] = 0; e[12] = p[0]; e[13] = p[1]; e[14] = p[2]; e[15] = 1;
}
// ---------------------------------------------------------------- mosse
function samp(c, t, Q, H) {
  let f = (c.l ? ((t / c.d) % 1 + 1) % 1 : clamp(t / c.d, 0, 1)) * (c.n - 1), i = Math.min(c.n - 2, f | 0); f -= i; const a = i * NB * 4, b = a + NB * 4, q = c.q, g = (1 - f) / 32767, e = f / 32767;
  for (let k = 0; k < NB * 4; k += 4) { const p = a + k, r = b + k, x = q[p] * g + q[r] * e, y = q[p + 1] * g + q[r + 1] * e, z = q[p + 2] * g + q[r + 2] * e, w = q[p + 3] * g + q[r + 3] * e, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); Q[k] = x * l; Q[k + 1] = y * l; Q[k + 2] = z * l; Q[k + 3] = w * l; }
  const h = c.h, u = i * 3; for (let k = 0; k < 3; k++) H[k] = (h[u + k] * (1 - f) + h[u + 3 + k] * f) / 8191;
}
function mix(Q, H, R, K, t, M) {   // verso R di t (per osso t·M)
  for (let i = 0, j = 0; i < NB; i++, j += 4) {
    const e = M ? t * M[i] : t; if (e < 0.002) continue; const s = Q[j] * R[j] + Q[j + 1] * R[j + 1] + Q[j + 2] * R[j + 2] + Q[j + 3] * R[j + 3] < 0 ? -e : e, u = 1 - e;
    const x = Q[j] * u + R[j] * s, y = Q[j + 1] * u + R[j + 1] * s, z = Q[j + 2] * u + R[j + 2] * s, w = Q[j + 3] * u + R[j + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); Q[j] = x * l; Q[j + 1] = y * l; Q[j + 2] = z * l; Q[j + 3] = w * l;
  }
  const h = M ? t * M[0] : t; if (h > 0) for (let k = 0; k < 3; k++) H[k] += (K[k] - H[k]) * h;
}
// falcata di ogni andatura (metri per ciclo, gamba del protagonista): la velocità del piede quando è a terra. Si misura dalle mosse stesse
function strides(P) {
  const out = {}, B = { o: P.bones.map((b) => Float64Array.from(b.o)) }, Q = new F32(NB * 4), H = V3();
  for (const k of ['walk', 'walkf', 'jog', 'sprint']) {
    const c = P.clips[k]; if (!c) continue; const n = 48, z = [[], []], y = [[], []], ft = [BI.footR, BI.footL], to = [BI.toeR, BI.toeL];
    for (let i = 0; i < n; i++) { samp(c, i / n * c.d, Q, H); fk(B, Q, 0, 0, 0); for (let j = 0; j < 2; j++) { z[j].push((WP[ft[j]][2] + WP[to[j]][2]) / 2 + H[2] * 0); y[j].push(Math.min(WP[ft[j]][1] - 0.075, WP[to[j]][1])); } }
    const v = []; for (let j = 0; j < 2; j++) { const lo = Math.min(...y[j]); for (let i = 0; i < n; i++) { const e = (i + 1) % n; if (y[j][i] < lo + 0.035 && y[j][e] < lo + 0.035) v.push((z[j][i] - z[j][e]) * n / c.d); } }
    v.sort((a, b) => a - b); const m = v[v.length >> 1] || 1; out[k] = clamp(m * c.d, 0.8, 5);
  }
  return out;
}

// ---------------------------------------------------------------- lo scheletro animato di una persona
const UPN = ['sp1', 'sp2', 'sp3', 'neck', 'head', 'clavR', 'uarmR', 'foreR', 'handR', 'fingR', 'tipR', 'thumbR', 'clavL', 'uarmL', 'foreL', 'handL', 'fingL', 'tipL', 'thumbL'];
let MU, MAR, MAL, MARM; const masks = () => { if (MU) return; const m = (L, k = 1) => { const a = new F32(NB); for (const n of L) a[BI[n]] = k; return a; }; MU = m(UPN); MU[BI.sp1] = 0.4; MU[BI.sp2] = 0.8; MAR = m(UPN.slice(5, 12)); MAL = m(UPN.slice(12)); MARM = m(UPN.slice(5)); };
const Q2 = new F32(NB * 4), Q3 = new F32(NB * 4), H2 = V3(), H3 = V3();   // appoggio
const jq = (o, g) => { const q = g.quaternion; o[0] = q._x; o[1] = q._y; o[2] = q._z; o[3] = q._w; return o; };
const PW = many(V4, NB), PP = many(V3, NB), hq = V4(), cq = V4(), dq = V4(), uq = V4(), fq = V4(), sq = V4(), tq = V4(), C0 = V3(), Tg = V3();
const pfk = (B, i) => { const p = PAR[i], o = B.o[i], a = PP[p], b = PP[i]; qr(b, PW[p], o[0], o[1], o[2]); b[0] += a[0]; b[1] += a[1]; b[2] += a[2]; };
// posa del burattino J riportata sulle ossa di B: rotazioni locali in Q, anche in H (frazioni di gamba). k: scala delle misure del burattino
const HU = [0, 0, 0];   // mani in alto: quanto, braccio destro e sinistro; tremito
function puppet(J, B, k, flatFeet, Q, H) {
  jq(hq, J.hips); qm(cq, hq, jq(T1, J.chest)); qm(dq, cq, jq(T1, J.head)); const hp = J.hips.position, hy0 = 0.95 * k, y = hp.y * k + (B.hipY - hy0) * clamp(hp.y / 0.95, 0, 1.2), i0 = BI.sp1;
  qn(PW[0], ID, hq, 0.85); cp(PW[BI.sp3], cq); qn(PW[i0], PW[0], cq, 0.35); qn(PW[BI.sp2], PW[0], cq, 0.7); cp(PW[BI.head], dq); qn(PW[BI.neck], cq, dq, 0.45);
  const P0 = PP[0]; P0[0] = hp.x * k; P0[1] = y; P0[2] = hp.z * k; pfk(B, BI.sp1); pfk(B, BI.sp2); pfk(B, BI.sp3); const ps = PP[BI.sp3]; qr(C0, cq, B.chest[0], B.chest[1], B.chest[2]); C0[0] += ps[0]; C0[1] += ps[1]; C0[2] += ps[2];
  for (let j = 0; j < 2; j++) {   // braccia: il pugno va dove lo tiene il burattino
    const s = j ? 'L' : 'R', sx = j ? 1 : -1, a = j ? J.ra : J.la, f = j ? J.rf : J.lf, u = BI['uarm' + s], r = BI['fore' + s], cl = BI['clav' + s];
    jq(T1, a); qr(W4, T1, 0, -1, 0); qm(PW[cl], cq, qset(T2, 0, 0, 1, sx * 0.55 * clamp(W4[1] + 0.1, 0, 1)));   // braccio in alto: sale anche la spalla
    pfk(B, cl); pfk(B, u); qm(uq, cq, T1); qr(W1, T1, 0, -OLD.up, 0); qm(T2, T1, jq(T3, f)); qr(W2, T2, 0, -OLD.fore, 0); qr(Tg, cq, (sx * OLD.sh[0] + W1[0] + W2[0]) * k, OLD.sh[1] + (W1[1] + W2[1]) * k, (W1[2] + W2[2]) * k); Tg[0] += C0[0]; Tg[1] += C0[1]; Tg[2] += C0[2];
    qr(W3, uq, 1, 0, 0); ik2(PW[u], PW[r], PP[u], Tg, B.L.fore, B.L.hand + PALM, W3[0], W3[1], W3[2], -1); 
    const hu = j ? HU[1] : HU[0]; if (hu > 0) {   // mani in alto: gomiti larghi all'altezza delle spalle e avambracci su (coi bracci dritti sopra la testa la spalla si strizza)
      qn(PW[cl], PW[cl], qm(T1, cq, qset(T2, 0, 0, 1, sx * 0.3)), hu); pfk(B, cl); pfk(B, u); qm(uq, qm(T1, cq, qset(T2, 0, 0, 1, sx * 1.72)), qset(T3, 0, 1, 0, sx * 0.95)); qm(fq, uq, qset(T2, 1, 0, 0, -1.55 + HU[2])); qn(PW[u], PW[u], uq, hu); qn(PW[r], PW[r], fq, hu);
    }
    cp(PW[BI['hand' + s]], PW[r]);
  }
  for (let j = 0; j < 2; j++) {   // gambe: la caviglia va dove la tiene il burattino
    const s = j ? 'L' : 'R', sx = j ? 1 : -1, a = j ? J.rl : J.ll, f = j ? J.rk : J.lk, t = BI['thigh' + s], n = BI['shin' + s], ft = BI['foot' + s];
    qm(uq, hq, jq(T1, a)); qm(sq, uq, jq(T1, f)); qr(W1, hq, sx * OLD.hip[0], OLD.hip[1], 0); qr(W2, uq, 0, -OLD.th, 0); qr(W3, sq, 0, -OLD.an, 0); Tg[0] = (hp.x + W1[0] + W2[0] + W3[0]) * k; Tg[1] = (hp.y + W1[1] + W2[1] + W3[1] - 0.09) * k + B.ankY; Tg[2] = (hp.z + W1[2] + W2[2] + W3[2]) * k;
    pfk(B, t); qr(W3, uq, 1, 0, 0); ik2(PW[t], PW[n], PP[t], Tg, B.L.shin, B.L.foot, W3[0], W3[1], W3[2], 1);
    const l = Math.sqrt(sq[1] * sq[1] + sq[3] * sq[3]) || 1; tq[0] = 0; tq[1] = sq[1] / l; tq[2] = 0; tq[3] = sq[3] / l; qn(PW[ft], PW[n], tq, flatFeet); cp(PW[BI['toe' + s]], PW[ft]);
  }
  for (let i = 0; i < NB; i++) { if (FING[i]) { Q[i * 4] = Q[i * 4 + 1] = Q[i * 4 + 2] = 0; Q[i * 4 + 3] = 1; continue; } const p = PAR[i]; put4(Q, i, p < 0 ? PW[i] : qim(T1, PW[p], PW[i])); }
  H[0] = P0[0] / B.leg; H[1] = (P0[1] - B.hipY) / B.leg; H[2] = P0[2] / B.leg;
}
const FING = []; { const n = ['hips', 'sp1', 'sp2', 'sp3', 'neck', 'head']; for (let i = 0; i < NB; i++) FING[i] = false; void n; }

// la mano s va al punto T (nella figura) quanto dice k, dopo fk: gira braccio e avambraccio e rimette a posto dita e polso
function reach(B, Q, s, T, k) {
  const u = BI['uarm' + s], f = BI['fore' + s], h = BI['hand' + s]; qr(W3, WQ[u], 1, 0, 0); ik2(uq, sq, WP[u], T, B.L.fore, B.L.hand + PALM, W3[0], W3[1], W3[2], -1); qn(WQ[u], WQ[u], uq, k); qn(WQ[f], WQ[f], sq, k);
  for (let i = u + 1; i <= h + 3; i++) { const p = PAR[i], j = i * 4, o = B.o[i], a = WP[p], b = WP[i]; qr(b, WQ[p], o[0], o[1], o[2]); b[0] += a[0]; b[1] += a[1]; b[2] += a[2]; if (i !== f) { const e = i === h ? 1 - k : 1; T1[0] = Q[j] * e; T1[1] = Q[j + 1] * e; T1[2] = Q[j + 2] * e; T1[3] = Q[j + 3]; if (e < 1) { const l = 1 / Math.sqrt(T1[0] * T1[0] + T1[1] * T1[1] + T1[2] * T1[2] + T1[3] * T1[3]); T1[0] *= l; T1[1] *= l; T1[2] *= l; T1[3] *= l; } qm(WQ[i], WQ[p], T1); } }
}
const DK = V3(), headPt = (B, x, y, z) => { const h = BI.head, c = B.skull.c; qr(Tg, WQ[h], c[0] + x, c[1] + y, c[2] + z); for (let k = 0; k < 3; k++) Tg[k] += WP[h][k]; return Tg; };

export class Anima {
  // B: corpo; s: scala della figura; f: 'f' o 'm'
  constructor() { this.Q = new F32(NB * 4); this.H = V3(); this.V = new F32(NB * 4); this.VH = V3(); this.F = new F32(NB * 4); this.FH = V3(); this.reset(null, 1, 'm', 0); }
  reset(B, s, sex, old) {
    masks(); if (GENTE.D && !FING.done) { FING.done = true; for (const k in BI) FING[BI[k]] = /^(fing|tip|thumb)/.test(k); }
    this.B = B; this.s = s; this.walk = sex === 'f' ? 'walkf' : 'walk'; this.first = true; this.key = ''; this.fl = 0; this.fade = 1; this.t = Math.random() * 60; this.ph = Math.random(); this.rate = 0.88 + Math.random() * 0.24; this.sf = 0; this.fist = 0.12;
    this.act = 'idle'; this.actT = 0; this.phone = 0; this.look = 0; this.lookT = 0; this.hy = 0; this.lean = (Math.random() - 0.4) * 0.05 + (old ? 0.04 : 0); this.arm = Math.random() * 0.05; this.kU = 0; this.kD = 0; this.up = 0; this.cu = 0;
  }
  // un passo: w lo stato (pedone di js/peds.js o Walker), J il burattino già in posa se serve (need), o: { k scala del burattino }
  // decide la mossa, la mescola, mette le ossa in this.Q / this.H
  step(w, dt, J, k = 1) {
    const D = GENTE.D, C = D.clips, B = this.B, Q = this.Q, H = this.H, sp = w.speed || 0, t = (this.t += dt * this.rate); dt = Math.min(dt, 0.2); let key = 'g', grip = 0, phone = 0, plant = 0, look = 1;
    const full = w.clip || w.cower || w.kneel || w.ride || (w.atk && w.atk.n === 2);
    this.st = w; this.cow = (w.cower || w.cover) && !w.rag && !w.die; if (w.rag) { key = w.lancio && !w.carried && !w.laid && w.mode !== 'getup' ? this.fisico(w, Q, H) : this.fallen(w, Q, H, J); look = 0; }
    else if (w.die > 0) { key = 'die'; samp(C.death, w.die * C.death.d, Q, H); look = 0; }   // cade all'indietro da dove sta (js/heist.js)
    else if (w.still) { key = 's'; puppet(J, B, k, 0, Q, H); look = 0; }
    else if (full) { key = 'p'; puppet(J, B, k, w.ride || w.clip ? 0.5 : 0.85, Q, H); grip = (w.held && !w.dead) || (w.ride && !w.rest) ? 1 : 0; look = 0; if (w.sitk > 0) { samp(C.sitTalk, t, Q2, H2); mix(Q, H, Q2, H2, w.sitk, w.sitm ? MAR : MARM); } if (w.ride) { const b = Math.sin(t * 1.5) * 0.012; pre(Q, BI.sp2, qset(T1, 1, 0, 0, b)); pre(Q, BI.head, qset(T1, 1, 0, 0, -b)); } }
    else {
      const mv = clamp(sp / 0.9, 0, 1), jg = sst(1.9, 3.0, sp), sr = sst(4.6, 6.0, sp), still = 1 - mv; plant = jg < 0.5 ? 2 : 1;
      if (still > 0) {   // da fermo: chi parla gesticola o ascolta, chi aspetta guarda il telefono o sta a braccia conserte
        const tk = w.talk ? 1 : 0; if ((this.actT -= dt) <= 0 || tk !== this.tk) { this.tk = tk; this.actT = 5 + Math.random() * 9; const r = Math.random(); this.act = tk ? (r < 0.62 ? 'talk' : r < 0.82 ? 'idle' : 'fold') : w.busy ? 'idle' : w.calm ? (r < 0.7 ? 'idle' : 'fold') : r < 0.45 ? 'idle' : r < 0.78 ? (this.tel ? 'phone' : 'idle') : 'fold'; if (this.last !== this.act) { this.last = this.act; key = ''; } }
        if (w.guard > 0 || w.stun > 0 || w.mode === 'fight' || w.mode === 'hands' || w.mode === 'job' || w.push) this.act = 'idle';
        samp(C[this.act] || C.idle, t, Q, H); if (this.act === 'phone' && still > 0.5) { phone = 1; grip = 0.75; look = 0; } if (this.act === 'fold') look = 0.6;
      }
      if (mv > 0) {
        const S = D.str, r = B.leg * this.s / HERO_LEG, w0 = this.walk, a = S[w0] * (1 - jg) + (S.jog * (1 - sr) + S.sprint * sr) * jg, st = (sp < 1.6 ? a * (0.62 + 0.38 * sp / 1.6) : a) * r; this.ph = (this.ph + sp * dt / st) % 1; const f = this.ph;
        samp(C[w0], (f + C[w0].ph) * C[w0].d, Q2, H2); if (jg > 0) { samp(C.jog, (f + C.jog.ph) * C.jog.d, Q3, H3); mix(Q2, H2, Q3, H3, jg); } if (sr > 0) { samp(C.sprint, (f + C.sprint.ph) * C.sprint.d, Q3, H3); mix(Q2, H2, Q3, H3, sr); }
        if (still > 0) mix(Q, H, Q2, H2, sst(0, 1, mv)); else { Q.set(Q2); H[0] = H2[0]; H[1] = H2[1]; H[2] = H2[2]; }
      }
      const gk = w.atk ? 1 : clamp(w.guard || 0, 0, 1);
      if (gk > 0) { samp(C.guard, C.guard.d, Q2, H2); mix(Q, H, Q2, H2, gk, still > 0.3 ? null : MU); grip = Math.max(grip, gk); look = 0; }
      if (w.atk) { const n = w.atk.n === 0 ? 'cross' : 'jab', c = C[n], hit = n === 'jab' ? 0.27 : 0.4, u = w.atk.u; samp(c, u < 0.42 ? hit * (0.25 + 0.75 * u / 0.42) : hit + (u - 0.42) / 0.58 * (c.d - hit) * 0.75, Q2, H2); mix(Q, H, Q2, H2, Math.min(1, u * 8), still > 0.3 ? null : MU); }
      const st = (w.stoop || 0) + this.lean; if (Math.abs(st) > 0.005) { pre(Q, BI.sp1, qset(T1, 1, 0, 0, st * 0.35)); pre(Q, BI.sp2, qset(T1, 1, 0, 0, st * 0.65)); pre(Q, BI.neck, qset(T1, 1, 0, 0, -st * 0.55)); }
      const ab = B.wide + this.arm; pre(Q, BI.uarmR, qset(T1, 0, 0, 1, -ab)); pre(Q, BI.uarmL, qset(T1, 0, 0, 1, ab));
      if (w.mR > 0 || w.mL > 0 || w.mU > 0) { puppet(J, B, k, 0.85, Q2, H2); if (w.mU > 0) mix(Q, H, Q2, H2, w.mU, MU); if (w.mR > 0) mix(Q, H, Q2, H2, w.mR, MAR); if (w.mL > 0) mix(Q, H, Q2, H2, w.mL, MAL); if (w.mU > 0.5) look = 0; grip = Math.max(grip, w.mg || 0); }   // gesti e cose in mano (js/rooms.js, js/salon.js)
      // pezzi di posa dal burattino: mani in alto, spinta della barella
      const want = w.hands || w.push ? 1 : 0; this.kU += (want - this.kU) * Math.min(1, dt * 12); if (this.kU > 0.01 && J) { if (w.hands) { HU[0] = 1; HU[1] = 1 - clamp(w.give || 0, 0, 1); HU[2] = Math.sin(t * 23) * 0.03; } puppet(J, B, k, 0.85, Q2, H2); HU[0] = HU[1] = 0; mix(Q, H, Q2, H2, this.kU, w.push ? MARM : MU); look = 0; if (w.push) grip = 1; }
      if (w.stun > 0) { this.up += (0.5 - this.up) * Math.min(1, dt * 8); } else this.up *= Math.max(0, 1 - dt * 6); if (this.up > 0.01) { pre(Q, BI.sp1, qset(T1, 1, 0, 0, this.up * 0.5)); pre(Q, BI.sp2, qset(T1, 1, 0, 0, this.up * 0.5)); }
    }
    if (w.flinch > 0 && !w.rag) { const f = Math.min(1, w.flinch), c = C.hitC; samp(c, 0.05 + (1 - f) * 0.28, Q2, H2); mix(Q, H, Q2, H2, f, MU); }
    // occhiate intorno
    if ((this.lookT -= dt) <= 0) { this.lookT = 1.5 + Math.random() * 4; this.look = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * 1.5; }
    if (w.rest || w.die) this.hy = 0; else this.hy += ((w.gaze !== undefined ? w.gaze : this.look) * look - this.hy) * Math.min(1, dt * 3); if (Math.abs(this.hy) > 0.01) { pre(Q, BI.neck, qset(T1, 0, 1, 0, this.hy * 0.45)); pre(Q, BI.head, qset(T1, 0, 1, 0, this.hy * 0.45)); }
    this.finish(key || 'x', dt, grip, phone, plant);
  }
  // dita, dissolvenza dalla posa di prima, appoggio a terra
  finish(key, dt, grip, phone, plant) {
    const Q = this.Q, H = this.H, B = this.B, G = B.fing[grip > 0.9 ? 2 : grip > 0.5 ? 1 : 0], R = BI.fingR * 4, L = BI.fingL * 4; const GL = B.fing[phone ? 0 : grip > 0.9 ? 2 : this.st && this.st.mg > 0.5 ? 1 : 0]; for (let i = 0; i < 12; i++) { Q[R + i] = G[i]; Q[L + i] = GL[12 + i]; }
    if (key !== this.key) { if (!this.first) { this.F.set(this.V); cp(this.FH, this.VH); this.fl = this.fade = key === 'fis' ? 0 : this.key === 'fis' ? 0.45 : key === 'fall' ? 0.12 : 0.28; } this.key = key; }
    if (this.fl > 0) { this.fl -= dt; const f = clamp(this.fl / this.fade, 0, 1); if (f > 0) mix(Q, H, this.F, this.FH, f * f * (3 - 2 * f)); }
    const f0 = this.first; this.first = false; this.V.set(Q); cp(this.VH, H); this.phone = phone;
    let hy = B.hipY + H[1] * B.leg; fk(B, Q, H[0] * B.leg, hy, H[2] * B.leg);
    const e = f0 ? 1 : Math.min(1, dt * 7), sr = B.skull.r; this.kP = (this.kP || 0) + ((phone ? 1 : 0) - (this.kP || 0)) * e; this.kC = (this.kC || 0) + ((this.cow ? 1 : 0) - (this.kC || 0)) * e;
    if (this.kP > 0.02) reach(B, Q, 'R', headPt(B, -sr[0] - 0.035, -0.045, 0.03), this.kP);   // il telefono all'orecchio
    if (this.kC > 0.02) { reach(B, Q, 'R', headPt(B, -sr[0] * 0.55, sr[1] * 0.72, -0.01), this.kC); reach(B, Q, 'L', headPt(B, sr[0] * 0.55, sr[1] * 0.8, 0.02), this.kC); }   // le mani a coprire la testa
    const w = this.st; if (w && (w.desk || w.read) && !w.die && !this.cow && !(this.kU > 0.3)) for (let j = 0; j < 2; j++) {   // seduti: mani sul tavolo (e la tazza alla bocca), o a reggere la rivista
      const s = j ? 'L' : 'R', x = j ? 1 : -1, z = this.s, sip = j ? w.sip || 0 : 0; let e = 1 - (j && w.sitm ? 0 : w.sitk || 0); if (w.read) { const q = WQ[BI.sp3], p = WP[BI.sp3]; qr(Tg, q, x * 0.2 + B.chest[0], 0.07 + B.chest[1], 0.36 + B.chest[2]); Tg[0] += p[0]; Tg[1] += p[1]; Tg[2] += p[2]; } else { Tg[0] = x * (w.lap ? 0.08 : j ? 0.2 : 0.17) / z; Tg[1] = (w.desk + 0.045) / z; Tg[2] = (w.lap ? 0.3 : j ? 0.44 : 0.4) / z; }
      if (sip > 0) { DK[0] = Tg[0]; DK[1] = Tg[1]; DK[2] = Tg[2]; headPt(B, 0.035, -0.075, B.skull.r[2] + 0.075); for (let k = 0; k < 3; k++) Tg[k] = DK[k] + (Tg[k] - DK[k]) * sip; }
      reach(B, Q, s, Tg, e);
    }
    if (plant) {   // piedi a terra: chi cammina ha sempre un piede giù, chi corre non va mai sotto
      const low = Math.min(WP[BI.footR][1] - B.ankY, WP[BI.footL][1] - B.ankY, WP[BI.toeR][1] - B.toeY, WP[BI.toeL][1] - B.toeY), d = plant === 2 ? low : Math.min(0, low); if (d !== 0) for (let i = 0; i < NB; i++) WP[i][1] -= d;
    }
  }
  // (gt96) il corpo com'è adesso, per la fisica (js/anatomia.js): ossa nel sistema della figura, in metri veri
  corpo() {
    const B = this.B, s = this.s, H = this.VH; fk(B, this.V, H[0] * B.leg, B.hipY + H[1] * B.leg, H[2] * B.leg);
    if (!B.fis || B.fis.s !== s) B.fis = { s, D: { bones: GENTE.D.H.names.map((n, i) => ({ n, p: PAR[i], o: Array.from(B.o[i], (v) => v * s) })) }, legL: B.leg * s, hipY: B.hipY * s }; return { D: B.fis.D, WP: WP.map((v) => Array.from(v, (k) => k * s)), WQ: WQ.map((q) => Array.from(q)) };
  }
  fisico(p, Q, H) {
    const B = this.B, r = p.lancio, A = this.AF || (this.AF = { Q: many(V4, NB), H: V3() }); if (!B.fis) this.corpo(); r.corpo({ legL: B.fis.legL, hipY: B.fis.hipY, dita() {} }, A, 0); for (let i = 0; i < NB; i++) put4(Q, i, A.Q[i]); H[0] = A.H[0]; H[1] = A.H[1]; H[2] = A.H[2]; return 'fis';
  }
  // a terra e in volo: il corpo gira attorno al bacino come dice la folla (p.rx, p.roll, p.by); da supino gli arti della caduta vera, da prono
  // quelli del burattino; per rialzarsi la mossa vera
  fallen(p, Q, H, J) {
    const C = GENTE.D.clips, B = this.B, s = this.s, sup = p.rx < 0, laid = p.laid;
    if (this.key !== 'fall' && this.key !== 'rise') { this.sup = sup; this.rnd = Math.random(); } if (p.mode === 'fly') this.sup = sup; else if (p.mode === 'dead' || p.mode === 'down') this.sup = sup;
    samp(C.death, C.death.d, Q, H);
    if (laid) { for (let i = 0; i < NB; i++) { Q[i * 4] = Q[i * 4 + 1] = Q[i * 4 + 2] = 0; Q[i * 4 + 3] = 1; } pre(Q, BI.uarmR, qset(T1, 0, 0, 1, -0.06 - B.wide)); pre(Q, BI.uarmL, qset(T1, 0, 0, 1, 0.06 + B.wide)); }
    else if (!sup) {   // prono: testa di lato, un braccio su, una gamba piegata
      for (let i = 0; i < NB; i++) { Q[i * 4] = Q[i * 4 + 1] = Q[i * 4 + 2] = 0; Q[i * 4 + 3] = 1; } const m = this.rnd < 0.5 ? 1 : -1, R = m > 0 ? 'R' : 'L', L = m > 0 ? 'L' : 'R', a = m > 0 ? -1 : 1;
      put4(Q, BI['uarm' + R], qset(T1, 0, 0, 1, a * 2.0)); put4(Q, BI['fore' + R], qset(T1, 0, 0, 1, a * 1.1)); put4(Q, BI['uarm' + L], qset(T1, 0, 0, 1, -a * 0.55)); put4(Q, BI['fore' + L], qset(T1, 0, 0, 1, -a * 0.5));
      put4(Q, BI.neck, qset(T1, 0, 1, 0, -a * 0.6)); put4(Q, BI.head, qset(T1, 0, 1, 0, -a * 0.6)); put4(Q, BI['thigh' + R], qset(T1, 0, 0, 1, a * 0.38)); put4(Q, BI['shin' + R], qset(T1, 1, 0, 0, 0.35)); put4(Q, BI['thigh' + L], qset(T1, 0, 0, 1, -a * 0.1)); put4(Q, BI.footR, qset(T1, 1, 0, 0, 0.9)); put4(Q, BI.footL, qset(T1, 1, 0, 0, 0.9));
    }
    qset(T1, 1, 0, 0, p.rx || 0); if (p.roll) { qset(T2, 0, 1, 0, p.roll); qm(T1, T1, T2); }
    if (sup && !laid) { T2[0] = Q[0]; T2[1] = Q[1]; T2[2] = Q[2]; T2[3] = Q[3]; qset(T3, 1, 0, 0, Math.PI / 2); qm(T2, T3, T2); qm(T1, T1, T2); } put4(Q, 0, T1);
    H[0] = 0; H[2] = 0; H[1] = ((p.by - p.y) / s - B.hipY) / B.leg;
    if (p.mode !== 'getup') return 'fall';
    const u = clamp(1 - Math.abs(p.rx) / (Math.PI / 2), 0, 1);
    if (sup) { samp(C.getup, 0.1 + u * (C.getup.d - 0.1), Q2, H2); H2[2] += 0.3 * (1 - u); mix(Q, H, Q2, H2, sst(0, 0.12, u)); }
    else { samp(C.crouch, this.t, Q2, H2); mix(Q, H, Q2, H2, sst(0, 0.5, u)); if (u > 0.5) { samp(C.idle, this.t, Q2, H2); mix(Q, H, Q2, H2, sst(0.5, 1, u)); } }
    return 'rise';
  }
  // matrici delle ossa nella riga r della tessitura T (Float32Array)
  write(T, r) {
    const I = this.B.inv; let o = r * ROW * 4;
    for (let i = 0; i < NB; i++) {
      const q = WQ[i], p = WP[i], x = q[0], y = q[1], z = q[2], w = q[3], x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2, k = i * 12;
      const a0 = 1 - yy - zz, a1 = xy - wz, a2 = xz + wy, b0 = xy + wz, b1 = 1 - xx - zz, b2 = yz - wx, c0 = xz - wy, c1 = yz + wx, c2 = 1 - xx - yy;
      for (let c = 0; c < 4; c++) { const u = I[k + c], v = I[k + 4 + c], n = I[k + 8 + c]; T[o + c] = a0 * u + a1 * v + a2 * n; T[o + 4 + c] = b0 * u + b1 * v + b2 * n; T[o + 8 + c] = c0 * u + c1 * v + c2 * n; }
      T[o + 3] += p[0]; T[o + 7] += p[1]; T[o + 11] += p[2]; o += 12;
    }
    o += 12; const n = BI.head;   // telefono all'orecchio, tra la mano destra e la guancia (o niente)
    if (this.phone) { const q = WQ[n], p = WP[n]; qr(W1, q, 1, 0, 0); qr(W2, q, 0, 1, 0); qr(W3, q, 0, 0, 1); for (let k = 0; k < 3; k++) { T[o + k * 4] = W1[k]; T[o + k * 4 + 1] = W2[k]; T[o + k * 4 + 2] = W3[k]; T[o + k * 4 + 3] = p[k]; } } else for (let k = 0; k < 12; k++) T[o + k] = 0;
  }
}

// ---------------------------------------------------------------- la mesh di una folla
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(), _v = new THREE.Vector3();
const VC = 3400, IC = 10800;   // vertici e indici di una persona (i tre livelli insieme)
export class Folla extends THREE.Mesh {
  constructor(n, o = {}) {
    const g = new THREE.BufferGeometry(), dyn = (a, s, nm) => { const b = new THREE.BufferAttribute(a, s, nm); b.setUsage(THREE.DynamicDrawUsage); return b; };
    const vc = o.vc || VC, ic = o.ic || IC; g.setAttribute('position', dyn(new F32(n * vc * 3), 3)); g.setAttribute('normal', dyn(new Int8Array(n * vc * 4), 4, true)); g.setAttribute('uv', dyn(new Uint16Array(n * vc * 2), 2, true)); g.setAttribute('gCol', dyn(new Uint8Array(n * vc * 4), 4, true)); g.setAttribute('gIdx', dyn(new Uint8Array(n * vc * 4), 4)); g.setAttribute('gWei', dyn(new Uint8Array(n * vc * 4), 4, true)); g.setIndex(dyn(new Uint32Array(n * ic), 1));
    super(g, GENTE.mat); this.N = n; this.vc = vc; this.ic = ic; this.customDepthMaterial = GENTE.depth; this.castShadow = o.shadow !== false; this.frustumCulled = false;
    this.isBatchedMesh = true; this.colorTexture = null; this._colorsTexture = null; this._indirectTexture = null; this._multiDrawInstances = null; this._multiDrawStarts = new Int32Array(n); this._multiDrawCounts = new Int32Array(n); this._multiDrawCount = 0;
    const T = this._matricesTexture = new THREE.DataTexture(new F32(n * ROW * 4), ROW, n, THREE.RGBAFormat, THREE.FloatType); T.needsUpdate = true; this.T = T.image.data;
    this.slot = []; for (let i = 0; i < n; i++) this.slot.push({ on: false, x: 0, y: 0, z: 0, r: 1.25, lod: [[0, 0], [0, 0], [0, 0]] }); this.K = o.lod || [13, 34]; this.far = o.far || 1e9; this.only = o.only;
    this.userData.gente = 1;
  }
  // un aspetto nel posto i: scrive la geometria dei tre livelli (si carica sulla scheda video solo quel pezzo)
  dress(i, L) {
    const A = this.geometry.attributes, ix = this.geometry.index, v0 = i * this.vc, i0 = i * this.ic, S = this.slot[i], W = { pos: A.position.array, nor: A.normal.array, uv: A.uv.array, col: A.gCol.array, si: A.gIdx.array, sw: A.gWei.array, idx: ix.array, v: v0, i: i0, ve: v0 + this.vc, ie: i0 + this.ic, s: i };
    for (let l = 0; l < 3; l++) { const a = W.i; buildInto(W, L, l); S.lod[l][0] = a; S.lod[l][1] = W.i - a; }
    for (const [b, s] of [[A.position, 3], [A.normal, 4], [A.uv, 2], [A.gCol, 4], [A.gIdx, 4], [A.gWei, 4]]) { b.addUpdateRange(v0 * s, (W.v - v0) * s); b.needsUpdate = true; } ix.addUpdateRange(i0, W.i - i0); ix.needsUpdate = true; S.on = true; S.L = L; return S;
  }
  // radice della persona i: posizione rispetto alla mesh, quaternione, scala
  root(i, x, y, z, qx, qy, qz, qw, s) {
    const T = this.T, o = i * ROW * 4 + NB * 12, x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2, S = this.slot[i];
    T[o] = (1 - yy - zz) * s; T[o + 1] = (xy - wz) * s; T[o + 2] = (xz + wy) * s; T[o + 3] = x; T[o + 4] = (xy + wz) * s; T[o + 5] = (1 - xx - zz) * s; T[o + 6] = (yz - wx) * s; T[o + 7] = y; T[o + 8] = (xz - wy) * s; T[o + 9] = (yz + wx) * s; T[o + 10] = (1 - xx - yy) * s; T[o + 11] = z;
    S.x = x; S.y = y + 0.9 * s; S.z = z;
  }
  touch() { this._matricesTexture.needsUpdate = true; }
  pick(cam, lk, minLod, far) {
    let n = 0; const e = this.matrixWorld; _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(e); _fr.setFromProjectionMatrix(_pm, cam.coordinateSystem);
    for (let i = 0; i < this.N; i++) {
      const S = this.slot[i]; if (!S.on || S.hide) continue; _sp.center.set(S.x, S.y, S.z); _sp.radius = S.r; if (!_fr.intersectsSphere(_sp)) continue;
      const d = _sp.center.applyMatrix4(e).distanceTo(lk) * this.zoom; if (d > far) continue; const l = Math.max(minLod, d < this.K[0] ? 0 : d < this.K[1] ? 1 : 2), g = S.lod[Math.min(2, S.min ? Math.max(l, S.min) : l)]; if (!g[1]) continue;
      this._multiDrawStarts[n] = g[0] * 4; this._multiDrawCounts[n++] = g[1];
    }
    this._multiDrawCount = n;
  }
  onBeforeRender(r, s, cam) { this.zoom = cam.isPerspectiveCamera ? Math.tan(cam.fov * Math.PI / 360) / 0.5 : 1; this.pick(cam, _v.setFromMatrixPosition(cam.matrixWorld), 0, this.far); }
  onBeforeShadow(r, o, cam, sc) { this.zoom = 1; this.pick(sc, _v.setFromMatrixPosition(cam.matrixWorld), 1, 48); }
  dispose() { this.geometry.dispose(); this._matricesTexture.dispose(); }
}
Folla.prototype.zoom = 1;

// ---------------------------------------------------------------- dall'aspetto alla geometria
// L: { s sesso, b corpo, f viso, skin, hairC, hair, parts: [pezzi], c: { slot: colore }, v: { pezzo: disegno }, tights, cap, straw, helm, glasses, pack, phone }
const LEG = new Set(), prims = new Map(), HIDE = [7, 6, 4], IN = { sotto: [0, 1.6e-4, 2.4e-4], collo: [0, 6e-5, 1.2e-4] };   // campioni coperti che bastano a togliere un triangolo di pelle, per livello; capi di sotto: quanto rientrano
function buildInto(W, L, l) {
  const D = GENTE.D, S = D.S[L.s], B = S.B[L.b], H = D.H, fa = H.faces[L.f], lo = H.lo, sx = H.span[0] / 65535, sy = H.span[1] / 65535, sz = H.span[2] / 65535, sk = lin(L.skin), st = [0, 1, 2].map((i) => Math.min(2.2, sk[i] / s2l(H.skin[i]))), sf = [0, 1, 2].map((i) => Math.min(1.6, sk[i] / s2l(fa.c[i]))), hc = lin(L.hairC), ti = L.tights ? lin(L.tights) : null;
  if (!LEG.size) for (const k of ['thighR', 'shinR', 'footR', 'toeR', 'thighL', 'shinL', 'footL', 'toeL']) LEG.add(BI[k]);
  let bits = 0; for (const k of L.parts) { const i = H.hid.indexOf(k); if (i >= 0) bits |= 1 << i; }
  const hat = L.cap || L.straw || L.toque, hd = B.R[BI.head], sc = B.skull, list = L.parts; const uw = fa.uv[0] * 65535, vw = fa.uv[1] * 65535, gh = 1 / s2l(150);
  const emit = (k) => {
    const P = S.P[k]; if (!P) return; const p = P.L[l]; if (!p) return; const n = p.n; if (W.v + n > W.ve || W.i + p.idx.length > W.ie) { if (!Folla.full) { Folla.full = true; console.warn('gente: posto pieno', k, l); } return; }
    const isH = k.charCodeAt(0) === 104 && k[1] === '_', pos = p.pos[L.b], nor = p.nor[L.b], va = L.v && L.v[k] && P.var[L.v[k]], du = k === 'volto' ? uw : va ? va[0] * 65535 : 0, dv = k === 'volto' ? vw : va ? va[1] * 65535 : 0, o = W.v, g = P.g, inn = IN[k] ? IN[k][l] : 0;
    for (let i = 0; i < n; i++) {
      const j = o + i, a = i * 3, b = j * 3; let x = lo[0] + pos[a] * sx, y = lo[1] + pos[a + 1] * sy, z = lo[2] + pos[a + 2] * sz;
      if (isH && hat) { const u = x - hd[0] - sc.c[0], v = y - hd[1] - sc.c[1], w = z - hd[2] - sc.c[2], e = Math.hypot(u / (sc.r[0] * 1.03), v / sc.r[1], w / (sc.r[2] * 1.02)), q = sst(-0.03, 0.03, v); if (e > 1) { const r = 1 + (1 / e - 1) * q; x += u * (r - 1); y += v * (r - 1); z += w * (r - 1); } }
      const e_ = p.hid ? (p.hid[i] & bits ? SKIN_IN[l] : 0) : inn; if (e_) { x -= nor[a] * e_; y -= nor[a + 1] * e_; z -= nor[a + 2] * e_; }   // sotto la stoffa la pelle rientra di un centimetro: non buca muovendosi
      W.pos[b] = x; W.pos[b + 1] = y; W.pos[b + 2] = z; const c = j * 4, q = i * 4; W.nor[c] = nor[a]; W.nor[c + 1] = nor[a + 1]; W.nor[c + 2] = nor[a + 2]; W.uv[j * 2] = p.uv[i * 2] + du; W.uv[j * 2 + 1] = p.uv[i * 2 + 1] + dv;
      for (let e = 0; e < 4; e++) { W.si[c + e] = p.sk[q + e]; W.sw[c + e] = p.sw[q + e]; }
      const t = p.slot[i], ao = p.ao[i] / 255; let C, f;
      if (L.dummy && (t === 9 || t === 0)) { W.uv[j * 2] = (H.liscio[0] + 0.05) * 65535; W.uv[j * 2 + 1] = (H.liscio[1] + 0.05) * 65535; f = (0.6 + 0.4 * ao) / s2l(232); for (let e = 0; e < 3; e++) W.col[c + e] = enc(sk[e] * f); W.col[c + 3] = W.s; continue; }
      if (t === 9) { C = sf; f = 0.55 + 0.45 * ao; const m = p.scalp ? p.scalp[i] / 255 * (L.bald ? 0.12 : 0.9) : 0; for (let e = 0; e < 3; e++) W.col[c + e] = enc((C[e] * (1 - m) + hc[e] * gh * 0.5 * m) * f); W.col[c + 3] = W.s; continue; }
      if (t === 0) { if (ti && LEG.has(p.sk[q])) { C = ti; f = 1.7 * (0.4 + 0.6 * ao); } else { C = st; f = 0.55 + 0.45 * ao; } }
      else if (t === 8) { C = WHITE; f = 1; } else if (t === 7) { C = hc; f = (0.32 + 0.68 * ao) * g; } else { C = lin(L.c[t] || L.c[1] || '#888888'); f = (0.34 + 0.66 * ao) * g; }
      W.col[c] = enc(C[0] * f); W.col[c + 1] = enc(C[1] * f); W.col[c + 2] = enc(C[2] * f); W.col[c + 3] = W.s;
    }
    const X = p.idx, hi = p.hidt; let q = W.i; for (let e = 0; e < X.length; e += 3) { const a = X[e], b = X[e + 1], c = X[e + 2]; if (hi) { let r = e / 3 * 7, m = 0; for (let z = 0; z < 7; z++) if (hi[r + z] & bits) m++; if (m >= HIDE[l]) continue; } W.idx[q++] = a + o; W.idx[q++] = b + o; W.idx[q++] = c + o; } W.i = q; W.v += n;
  };
  const prim = (G, col, bone, ox, oy, oz) => {   // pezzo semplice (cappello, casco, occhiali, zaino, telefono) attaccato a un osso
    const n = G.pos.length / 3, o = W.v, lz = GENTE.D.H.liscio; if (o + n > W.ve || W.i + G.idx.length > W.ie) return; const g = 1 / s2l(232);
    for (let i = 0; i < n; i++) { const j = o + i, b = j * 3, c = j * 4, C = lin(col[G.k ? G.k[i] : 0] || col[0]), f = g * (G.sh ? G.sh[i] : 1); W.pos[b] = G.pos[i * 3] + ox; W.pos[b + 1] = G.pos[i * 3 + 1] + oy; W.pos[b + 2] = G.pos[i * 3 + 2] + oz; for (let e = 0; e < 3; e++) { W.nor[c + e] = G.nor[i * 3 + e] * 127; W.col[c + e] = enc(C[e] * f); } W.col[c + 3] = W.s; W.uv[j * 2] = (lz[0] + 0.02 + 0.08 * (i % 7) / 7) * 65535; W.uv[j * 2 + 1] = (lz[1] + 0.02 + 0.08 * (i % 5) / 5) * 65535; W.si[c] = bone; W.si[c + 1] = W.si[c + 2] = W.si[c + 3] = 0; W.sw[c] = 255; W.sw[c + 1] = W.sw[c + 2] = W.sw[c + 3] = 0; }
    for (let e = 0; e < G.idx.length; e++) W.idx[W.i++] = G.idx[e] + o; W.v += n;
  };
  emit('volto'); emit('mani'); emit('corpo'); if (!L.dummy && (!L.helm || l < 1)) emit('occhi'); for (const k of list) emit(k); if (L.hair && !L.helm) emit(L.hair);
  const hb = BI.head, G = (k, f) => { const y = `${k}|${l}|${L.s}${L.b}`; let g = prims.get(y); if (!g) prims.set(y, (g = f())); return g; };
  if (L.helm) prim(G('casco', () => casco(sc, l)), [L.helm, L.visor || '#101215'], hb, ...hd);
  if (L.cap) prim(G('cap', () => berretto(sc, l)), [L.cap], hb, ...hd);
  if (L.straw) prim(G('straw', () => paglia(sc, l)), [L.straw, L.band || '#3a3f4a'], hb, ...hd);
  if (L.glasses && l < 2) prim(G('gl', () => occhiali(sc, l)), [L.glasses], hb, ...hd);
  if (L.pack) prim(G('pack', () => zaino(B, l)), [L.pack], BI.sp3, 0, 0, 0);
  if (l < 1 && L.phone) prim(G('phone', () => telefono(sc)), ['#16171a'], NB + 1, ...sc.c);
}
const SKIN_IN = [9e-5, 1.5e-4, 2.4e-4], WHITE = [1, 1, 1], enc = (v) => { v = Math.sqrt(v / KC) * 255; return v > 255 ? 255 : v | 0; };
// ---- pezzi semplici: { pos, nor, idx, k: quale colore, sh: ombra }
const geo = () => ({ pos: [], nor: [], idx: [], k: [], sh: [] });
function guscio(g, c, r, t0, t1, nu, nv, k, f) {   // fascia di ellissoide tra le colatitudini t0 e t1
  const o = g.pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = t0 + (t1 - t0) * j / nv, a = i / nu * PI2, x = Math.sin(t) * Math.sin(a), y = Math.cos(t), z = Math.sin(t) * Math.cos(a), q = f ? f(a, t) : 1; g.pos.push(c[0] + x * r[0] * q, c[1] + y * r[1] * q, c[2] + z * r[2] * q); const l = Math.hypot(x / r[0], y / r[1], z / r[2]); g.nor.push(x / r[0] / l, y / r[1] / l, z / r[2] / l); g.k.push(typeof k === 'function' ? k(a, t) : k); g.sh.push(0.72 + 0.28 * Math.max(0, y)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; g.idx.push(a, b, a + 1, a + 1, b, b + 1); }
}
const casco = (s, l) => { const g = geo(), r = s.r.map((v, i) => v + [0.042, 0.04, 0.045][i]), n = [16, 10, 7][l]; guscio(g, [s.c[0], s.c[1] - 0.012, s.c[2] - 0.004], r, 0, 2.25, n, [9, 5, 3][l], (a, t) => { const u = Math.abs(a > Math.PI ? a - PI2 : a); return u < 1.05 && t > 1.12 && t < 1.95 ? 1 : 0; }, (a, t) => (t > 1.7 ? 1 + 0.06 * Math.cos(a) * sst(1.7, 2.2, t) : 1)); return g; };
const berretto = (s, l) => { const g = geo(), n = [14, 9, 6][l], r = s.r.map((v, i) => v + [0.013, 0.016, 0.014][i]), c = [s.c[0], s.c[1], s.c[2]]; guscio(g, c, r, 0, 1.5, n, [5, 3, 2][l], 0); const o = g.pos.length / 3, m = l ? 3 : 6; for (let i = 0; i <= m; i++) { const a = (i / m - 0.5) * 2.0, x = Math.sin(a), z = Math.cos(a); for (const e of [0, 1]) { g.pos.push(c[0] + x * (r[0] + e * 0.012), c[1] + 0.012 - e * 0.022, c[2] + z * r[2] + e * 0.072 * Math.cos(a * 0.9)); g.nor.push(0, 1, 0.2); g.k.push(0); g.sh.push(0.8); } } for (let i = 0; i < m; i++) { const a = o + i * 2; g.idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } return g; };
const paglia = (s, l) => { const g = geo(), n = [16, 10, 7][l], r = s.r.map((v, i) => v + [0.014, 0.022, 0.015][i]), c = [s.c[0], s.c[1] + 0.008, s.c[2]]; guscio(g, c, r, 0, 1.5, n, [5, 3, 2][l], (a, t) => (t > 1.18 ? 1 : 0)); const o = g.pos.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * PI2, x = Math.sin(a), z = Math.cos(a); for (const e of [0, 1]) { g.pos.push(c[0] + x * (r[0] + e * 0.07), c[1] + 0.006 - e * 0.018, c[2] + z * (r[2] + e * 0.07)); g.nor.push(0, 1, 0); g.k.push(0); g.sh.push(0.85); } } for (let i = 0; i < n; i++) { const a = o + i * 2; g.idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } return g; };
const quad = (g, P, nx, ny, nz, k = 0) => { const o = g.pos.length / 3; for (const p of P) { g.pos.push(...p); g.nor.push(nx, ny, nz); g.k.push(k); g.sh.push(1); } g.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
const occhiali = (s) => { const g = geo(), [ex, ey, ez] = s.eye, z = ez + 0.016, h = 0.017, w = 0.024; for (const q of [1, -1]) { const x = q * ex; quad(g, [[x - w, ey - h, z - (q < 0 ? 0.008 : 0)], [x + w, ey - h, z - (q > 0 ? 0.008 : 0)], [x + w, ey + h * 0.9, z - (q > 0 ? 0.008 : 0)], [x - w, ey + h * 0.9, z - (q < 0 ? 0.008 : 0)]], 0, 0, 1); const xe = q * (ex + w), xs = q * (s.r[0] + 0.004); quad(g, [[xe, ey + 0.004, z - 0.008], [xe, ey + 0.011, z - 0.008], [xs, ey + 0.011, s.c[2] + 0.01], [xs, ey + 0.004, s.c[2] + 0.01]], q, 0, 0); } quad(g, [[-ex + w, ey + 0.004, z], [ex - w, ey + 0.004, z], [ex - w, ey + 0.009, z], [-ex + w, ey + 0.009, z]], 0, 0, 1); return g; };
function scatola(x, y, z, k = 0.86) { const g = geo(), A = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x * k, -y * k, z], [x * k, -y * k, z], [x * k, y * k, z], [-x * k, y * k, z]], F = [[0, 3, 2, 1, 0, 0, -1], [4, 5, 6, 7, 0, 0, 1], [0, 1, 5, 4, 0, -1, 0.2], [3, 7, 6, 2, 0, 1, 0.2], [0, 4, 7, 3, -1, 0, 0.2], [1, 2, 6, 5, 1, 0, 0.2]]; for (const f of F) quad(g, f.slice(0, 4).map((i) => A[i]), f[4], f[5], f[6]); return g; }
function telefono(s) { const g = scatola(0.0045, 0.074, 0.036, 1), a = 0.62, c = Math.cos(a), n = Math.sin(a); for (const k of ['pos', 'nor']) { const A = g[k]; for (let i = 0; i < A.length; i += 3) { const y = A[i + 1], z = A[i + 2]; A[i + 1] = y * c - z * n; A[i + 2] = y * n + z * c; } } for (let i = 0; i < g.pos.length; i += 3) { g.pos[i] -= s.r[0] + 0.004; g.pos[i + 1] -= 0.075; g.pos[i + 2] += 0.045; } return g; }   // dall'orecchio alla bocca
function zaino(B, l) {   // zaino sulla schiena con gli spallacci
  const g = geo(), sy = B.R[BI.uarmR][1], z = -B.back - 0.055, b = scatola(0.135, 0.19, 0.075, 1); for (let i = 0; i < b.pos.length; i += 3) { const y = b.pos[i + 1], t = b.pos[i + 2] < 0 ? 0.82 : 1; g.pos.push(b.pos[i] * t * (y > 0 ? 0.9 : 1), sy - 0.17 + y * (b.pos[i + 2] < 0 ? 0.9 : 1), z + b.pos[i + 2]); g.nor.push(b.nor[i], b.nor[i + 1], b.nor[i + 2]); g.k.push(0); g.sh.push(1); } g.idx.push(...b.idx);
  if (l < 2) quad(g, [[-0.095, sy - 0.29, z - 0.082], [0.095, sy - 0.29, z - 0.082], [0.09, sy - 0.17, z - 0.08], [-0.09, sy - 0.17, z - 0.08]], 0, 0, -1);
  return g;
}

// ---------------------------------------------------------------- guardaroba: dai colori e accessori di un passante (js/peds.js, person) all'aspetto
const HM_ = { corti: 3, corta: 2.5, riga: 2, spettinati: 1.8, ricci: 0.15 }, HF_ = { lunghi: 2.6, coda: 1.8, carre: 1.8, caschetto: 1, bob: 0.8, chignon: 1.2, corta: 0.8, ricci: 0.8 }, HFO = { bob: 1.4, corta: 2.4, chignon: 1.6, carre: 0.8 }, HMA = { ricci: 1.5, corta: 2, corti: 1 }, HFA = { ricci: 2, chignon: 1.5, coda: 1, lunghi: 0.6 };
const wp = (o, R) => { let s = 0; for (const k in o) s += o[k]; let r = R() * s; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; }, pk = (a, R) => a[Math.floor(R() * a.length)];
const lum = (h) => { const c = lin(h); return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; };
const NEUT = ['#f4f2ec', '#e9e4d8', '#cfd8e2', '#dfe3e6', '#2a2c33'], LEATHER = ['#1c1c1e', '#3b2618', '#5a3d28', '#6b4a30'];
// viso: stesso sesso, età e carnagione più vicine; barbe solo dove ci sono
function viso(s, b, skin, R, beard) {
  const F = GENTE.D.H.faces, l = lum(skin), k = l < 0.12 ? 'african' : l < 0.2 && R() < 0.5 ? 'african' : l > 0.45 && R() < 0.09 ? 'asian' : 'caucasian'; let best = [], bs = 1e9;
  F.forEach((f, i) => { if (f.s !== s) return; const d = (f.k === k ? 0 : 10) + (b === 3 || f.b === 3 ? (f.b === b ? 0 : 4) : 0.6 * Math.abs(f.b - b)) + (beard !== undefined && (!!f.beard) !== beard ? 3 : 0) + R() * 1.7; if (d < bs) { bs = d; best = i; } }); return best;
}
// base comune: corpo, viso, capelli
function base(s, o, R) {
  const old = !!o.old, b = old ? 3 : o.b !== undefined ? o.b : (() => { const r = R(); return r < (o.slim ? 0.75 : 0.3) ? 0 : r < (o.slim ? 0.97 : 0.76) ? 1 : 2; })(), bald = !!o.bald, L = { s, b, skin: o.skin, hairC: o.hairC, bald, parts: [], c: {}, v: {} };
  L.f = viso(s, b, o.skin, R, o.beard); L.hair = bald ? null : 'h_' + (o.hair || wp(lum(o.skin) < 0.12 ? (s === 'm' ? HMA : HFA) : s === 'm' ? HM_ : old ? HFO : HF_, R)); return L;
}
const wear = (L, parts, c) => { L.parts.push(...parts); Object.assign(L.c, c); return L; };
const shoes = (L, k, c, sole) => { if (k === 'ginnastica') wear(L, ['ginnastica'], { 5: c, 6: sole || (lum(c) > 0.6 ? '#d8d6d0' : '#e9e7e1') }); else if (k === 'sandali') wear(L, ['sandali', 'suola'], { 5: c, 6: '#3a2c20' }); else if (k === 'ballerine') wear(L, ['ballerine'], { 5: c, 6: '#1a1a1a' }); else wear(L, ['scarpe'], { 5: c, 6: '#17120e' }); return L; };
const socks = (L, c) => wear(L, ['calze'], { 12: c });
export function lookPed(type, sex, P, X, R = Math.random) {
  const f = sex === 'f', old = type === 'elderly', young = type === 'student' || type === 'jogger' || type === 'lucciola', bald = !f && P.hair === P.skin, long = P.fore !== P.skin;
  const L = base(sex, { skin: P.skin, hairC: bald ? (old ? '#a8a49c' : '#2e1f16') : P.hair, bald, old, slim: young, hair: type === 'jogger' && f ? 'coda' : type === 'medic' ? (f ? pk(['coda', 'chignon', 'corta'], R) : pk(['corti', 'corta'], R)) : undefined, beard: type === 'medic' ? false : undefined }, R);
  const top = P.shirt, bot = P.pants, sh = P.shoe, r = R(), patt = (k, p, q) => { if (R() < p) L.v[k] = pk(q, R); }; let skirt = X.skirt, bare = false;
  const T = (k, c = top, x) => { wear(L, [].concat(k), { 1: c, 2: x || pk(NEUT, R) }); };
  const trousers = (k, c = bot) => wear(L, [k], { 4: c }), low = () => { if (R() < 0.6) shoes(L, 'ginnastica', lum(sh) > 0.02 ? sh : '#e9e7e1'); else shoes(L, 'scarpe', pk(LEATHER, R)); };
  switch (type) {
    case 'medic': T('camicia'); trousers('pantaloni'); shoes(L, 'scarpe', '#1b1b1d'); wear(L, ['bande'], { 14: '#e9ecea' }); return L;
    case 'elegant':
      if (f) { if (skirt) { if (r < 0.45) { wear(L, ['vestito'], { 1: top }); L.tights = P.thigh !== P.skin ? P.thigh : null; } else { T('giacca'); wear(L, ['gonna'], { 4: bot }); L.tights = P.thigh !== P.skin ? P.thigh : null; } } else { T(r < 0.7 ? 'giacca' : 'camicia', r < 0.7 ? top : pk(NEUT, R)); trousers('pantaloni'); } shoes(L, R() < 0.7 ? 'ballerine' : 'scarpe', sh); }
      else { if (r < 0.62) { T(['elegante', 'cravatta'], top, pk(['#f4f2ec', '#dfe7f0', '#f4f2ec'], R)); L.c[3] = pk(['#5a1e28', '#1f2f4f', '#3a3a40', '#2f4a3a', '#7a5a2a'], R); } else T(['giacca', 'sotto'], top, pk(NEUT, R)); trousers('pantaloni', r < 0.62 ? top : bot); shoes(L, 'scarpe', pk(['#1c1c1e', '#3b2618'], R)); }
      break;
    case 'elderly':
      if (f) { if (skirt) { if (r < 0.4) { wear(L, ['vestito'], { 1: top }); patt('vestito', 0.6, ['fiori', 'pois']); if (R() < 0.6) wear(L, ['felpa'], { 1: top }); } else { T(r < 0.7 ? 'camicia' : 'felpa'); wear(L, ['gonnalunga'], { 4: P.skirtC || bot }); } L.tights = '#b89a86'; } else { T(r < 0.5 ? 'camicia' : 'felpa'); trousers('pantaloni'); } shoes(L, 'ballerine', sh); }
      else { if (r < 0.45) { T('camicia', pk(['#dfe3e6', '#cfd8e2', '#e6ddc8', top], R)); patt('camicia', 0.5, ['quadri', 'righe']); if (R() < 0.55) wear(L, ['gilet'], { 11: top }); } else if (r < 0.8) T(['giacca', 'sotto']); else T(['maglietta', 'collo']); trousers('pantaloni'); shoes(L, 'scarpe', sh); if (X.cap) L.cap = P.capC; }
      if (R() < 0.45) L.glasses = '#2a2422'; break;
    case 'student': T(r < 0.45 ? 'felpa' : r < 0.85 ? 'maglietta' : 'camicia'); patt('maglietta', 0.25, ['righe']); if (skirt) { wear(L, [R() < 0.5 ? 'shorts' : 'gonna'], { 4: bot }); L.tights = R() < 0.5 ? '#22201f' : null; } else trousers(R() < 0.8 ? 'jeans' : 'pantaloni'); shoes(L, 'ginnastica', sh); break;
    case 'tourist': if (f && r < 0.35) { wear(L, ['vestito'], { 1: top }); patt('vestito', 0.65, ['fiori', 'pois']); bare = true; } else { if (!f && r < 0.35) { T('camicia'); patt('camicia', 0.6, ['quadri']); } else { T(r < 0.75 ? 'maglietta' : f ? 'canotta' : ['maglietta', 'collo']); patt('maglietta', 0.3, ['righe']); } wear(L, [f && R() < 0.6 ? 'shorts' : 'bermuda'], { 4: bot }); }
      if (R() < 0.6) { shoes(L, 'ginnastica', sh); if (!bare) socks(L, '#e4e2dc'); } else shoes(L, 'sandali', '#5a3d28'); if (X.cap) { if (R() < 0.5) { L.straw = '#d9c49a'; L.band = top; } else L.cap = P.capC; } if (R() < 0.5) L.glasses = '#141414'; break;
    case 'jogger': T(R() < 0.45 ? 'canotta' : 'maglietta'); wear(L, [f ? (R() < 0.5 ? 'jeans' : 'shorts') : 'bermuda'], { 4: bot }); if (L.parts.includes('jeans')) { L.parts[L.parts.indexOf('jeans')] = 'pantaloni'; } shoes(L, 'ginnastica', sh); if (X.cap) L.cap = P.capC; break;
    case 'beach': if (f) { if (r < 0.55) { wear(L, ['vestito'], { 1: P.shirt }); patt('vestito', 0.7, ['fiori', 'pois']); } else { T('canotta', P.shirt); wear(L, [R() < 0.6 ? 'shorts' : 'gonna'], { 4: bot }); } } else { T(r < 0.6 ? 'canotta' : 'maglietta', P.shirt === P.skin ? pk(['#f4f2ec', '#87ceeb', '#ffd8b0', '#2e86c1', '#e8d8c0'], R) : P.shirt); patt('maglietta', 0.4, ['righe']); wear(L, ['bermuda'], { 4: bot }); }
      shoes(L, 'sandali', pk(['#3a2c20', '#1c1c1e', '#8a5a34', '#c9b89a'], R)); if (X.cap) { L.straw = '#dcc89e'; L.band = P.capC; } if (R() < 0.55) L.glasses = '#141414'; break;
    case 'worker': if (!f && r < 0.45) { wear(L, ['salopette', 'tutamaglia'], { 4: bot, 1: top, 2: top }); } else { T(r < 0.75 ? 'maglietta' : 'camicia'); if (R() < 0.4) wear(L, ['gilet'], { 11: pk(['#e87722', '#f2c200', '#c9d42a'], R) }); trousers('pantaloni'); } shoes(L, 'scarpe', sh); if (X.cap) L.cap = P.capC; break;
    case 'hiker': T(r < 0.5 ? 'maglietta' : 'camicia'); patt('camicia', 0.7, ['quadri']); if (R() < 0.4) { wear(L, ['bermuda'], { 4: bot }); socks(L, '#6e6a62'); } else trousers('pantaloni'); shoes(L, 'ginnastica', sh, '#2a2420'); if (X.cap) L.cap = P.capC; break;
    case 'lucciola': if (r < 0.4) { wear(L, ['vestito'], { 1: top }); } else { T(P.sleeve === P.skin ? 'canotta' : 'maglietta'); wear(L, ['gonna'], { 4: P.skirtC || bot }); } L.tights = P.thigh !== P.skin ? P.thigh : null; shoes(L, 'ballerine', sh); break;
    default:   // casual, night
      if (f) {
        if (skirt && r < 0.4) { wear(L, ['vestito'], { 1: top }); patt('vestito', 0.5, ['fiori', 'pois']); L.tights = P.thigh !== P.skin ? P.thigh : null; shoes(L, R() < 0.5 ? 'ballerine' : 'ginnastica', sh); break; }
        const u = R(); T(long ? (u < 0.45 ? 'felpa' : u < 0.85 ? 'camicia' : 'giacca') : u < 0.7 ? 'maglietta' : 'canotta'); patt('maglietta', 0.3, ['righe']); patt('camicia', 0.3, ['righe', 'quadri']);
        if (skirt) { wear(L, [R() < 0.6 ? 'gonna' : 'gonnalunga'], { 4: P.skirtC || bot }); L.tights = P.thigh !== P.skin ? P.thigh : null; shoes(L, R() < 0.6 ? 'ballerine' : 'ginnastica', sh); } else { trousers(R() < 0.72 ? 'jeans' : 'pantaloni'); if (R() < 0.6) shoes(L, 'ginnastica', sh); else shoes(L, 'ballerine', sh); }
      } else { const u = R(); if (long) T(u < 0.4 ? 'felpa' : u < 0.7 ? 'camicia' : ['giacca', 'sotto']); else T(u < 0.72 ? 'maglietta' : ['maglietta', 'collo']); patt('maglietta', 0.22, ['righe']); patt('camicia', 0.45, ['quadri', 'righe']); trousers(R() < 0.75 ? 'jeans' : 'pantaloni'); low(); if (X.cap) L.cap = P.capC; }
      if (R() < 0.12) L.glasses = '#1c1a1a';
  }
  if (X.bag && !X.pack && f) wear(L, ['borsa'], { 13: P.bagC }); if (X.pack) L.pack = P.bagC; if (type !== 'lucciola' && type !== 'jogger') L.phone = true;
  return L;
}
// divisa di motociclisti e ciclisti (js/occupants.js, rider): giubbotto, pantaloni e casco del pilota cotto nel mezzo
export function lookOutfit(L0, P, X) {
  const L = Object.assign({}, L0, { parts: [], c: Object.assign({}, L0.c), v: {}, tights: null, cap: null, straw: null, glasses: null, pack: null });
  const casco = !!X.helm, lunghi = !P.shin || P.shin === P.pants;   // pantaloni fino alla caviglia
  if (!casco && !P.capC) {   // gli stessi vestiti con altri colori (chi guida un mezzo di servizio); niente gonne né borse in sella
    const q = L0.parts.filter((k) => k !== 'borsa' && k !== 'gilet' && !(lunghi && k === 'calze')).map((k) => (/^(gonna|gonnalunga|vestito)$/.test(k) ? 'jeans' : lunghi && /^(bermuda|shorts|salopette)$/.test(k) ? 'pantaloni' : lunghi && k === 'tutamaglia' ? 'camicia' : k)); if (L0.parts.includes('vestito')) q.push('maglietta');   // sopra la divisa niente gilet né salopette
    return Object.assign(L, { parts: q, v: L0.v, cap: L0.cap, c: Object.assign({}, L0.c, { 1: P.shirt || L0.c[1], 4: P.pants || L0.c[4] }) });
  }
  if (casco) { wear(L, ['felpa', 'pantaloni'], { 1: P.shirt, 4: P.pants }); shoes(L, 'scarpe', P.shoe || '#1a1a1a'); L.helm = P.helmC; L.visor = P.visorC; }
  else if (lunghi) { wear(L, ['camicia', 'pantaloni'], { 1: P.shirt, 4: P.pants }); shoes(L, 'scarpe', '#1a1a1a'); L.cap = P.capC; }   // divisa col berretto
  else { wear(L, [P.fore && P.fore !== P.shirt ? 'maglietta' : 'felpa', L.s === 'm' ? 'bermuda' : 'shorts'], { 1: P.shirt, 4: P.pants }); shoes(L, 'ginnastica', P.shoe || '#1a1a1a'); L.cap = P.capC; }   // ciclista
  return L;
}
// una persona ferma in posa come geometria qualunque (triangoli sciolti, colore lineare nei vertici): i piloti cotti nei mezzi del traffico.
// L aspetto, l livello, w e J posa (js/foot.js), s scala
let px = null; const GX = 256;
export function cuoci(L, l, w, J, s) {
  if (!px) { const c = document.createElement('canvas'); c.width = c.height = GX; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(GENTE.mat.map.image, 0, 0, GX, GX); px = g.getImageData(0, 0, GX, GX).data; }
  const W = { pos: new F32(VC * 3), nor: new Int8Array(VC * 4), uv: new Uint16Array(VC * 2), col: new Uint8Array(VC * 4), si: new Uint8Array(VC * 4), sw: new Uint8Array(VC * 4), idx: new Uint32Array(IC), v: 0, i: 0, ve: VC, ie: IC, s: 0 }; buildInto(W, L, l);
  const A = new Anima(); A.reset(GENTE.D.S[L.s].B[L.b], s, L.s, L.b === 3); A.step(w, 0.05, J, 1 / s); const T = new F32(ROW * 4); A.write(T, 0);
  const n = W.i, pos = new F32(n * 3), nor = new F32(n * 3), col = new F32(n * 3);
  for (let i = 0; i < n; i++) {
    const v = W.idx[i], a = v * 3, b = v * 4, o = i * 3, u = Math.min(GX - 1, W.uv[v * 2] / 65535 * GX | 0), q = Math.min(GX - 1, W.uv[v * 2 + 1] / 65535 * GX | 0), h = ((GENTE.mat.map.flipY ? GX - 1 - q : q) * GX + u) * 4;
    for (let e = 0; e < 4; e++) { const k = W.sw[b + e] / 255, m = W.si[b + e] * 12; if (k > 0) for (let r = 0; r < 3; r++) { const c = m + r * 4; pos[o + r] += k * s * (T[c] * W.pos[a] + T[c + 1] * W.pos[a + 1] + T[c + 2] * W.pos[a + 2] + T[c + 3]); nor[o + r] += k * (T[c] * W.nor[b] + T[c + 1] * W.nor[b + 1] + T[c + 2] * W.nor[b + 2]) / 127; } }
    for (let e = 0; e < 3; e++) col[o + e] = Math.min(1, (W.col[b + e] / 255) ** 2 * KC * s2l(px[h + e]));
  }
  return { n, pos, nor, col };
}
export { base as baseLook, wear, shoes, socks, lum };
export const placeScale = (sex, h) => h * (sex === 'f' ? 1.052 : 0.997);   // dalla statura della folla (1 = uomo medio, 0,95 = donna media) alla scala del corpo
