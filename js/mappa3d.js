// Mappa di gioco in 3D stilizzato (gt73): mappa grande e minimappa. Una scena a parte, disegnata dallo stesso renderer del gioco.
//   terreno    griglia a 40 m (le quote di data/lontano.bin) colorata dai campi di distanza di data/mappa3d_*.webp (tools/mappa3d.py): bordi netti a ogni ingrandimento
//   strade     un'istanza per tratto, larga il vero e mai meno di un minimo in pixel, contorno smussato nello shader (data/net.json)
//   palazzi    un'istanza per lato e i tetti veri (data/lontano.bin); più scuri quelli in cui si entra
// Niente piani sovrapposti che sfarfallano: si disegna in ordine (terreno, binari, strade, ombre, palazzi, ponti, percorso) e le strade a terra si
// avvicinano all'occhio solo nella profondità, così il terreno non le mangia. Colori già da schermo (sRGB): niente luci, niente nebbia, niente toni.
// I programmi sono RawShaderMaterial: uno solo per materiale, sulla tela del gioco come nella telina della minimappa; nascono tutti in prepara().
import * as THREE from 'three';
import { scomprimi } from './comprimi.js?v=gt100';

const Q = 0.2, QY = 0.02, Y0 = 20;                    // passo delle coordinate compatte (m) e delle quote; quota 0 = 20 m sotto il mare
const KT = 0.62;                                      // rilievo: le colline al 62% del vero, sennò inclinando coprono le valli
const FOV = 26 * Math.PI / 180, INC = 50 * Math.PI / 180;
const CP = 800, TP = 20;                              // lato di un pezzo (strade e palazzi, m); celle da 40 m per pezzo di terreno
const AZ = Math.PI * 2 / 15, SOMMA = new Uint16Array(64);           // nomi delle vie: ventaglio delle direzioni da cui si guarda (rad); conti parziali
const NOTTE = [0.066, 0.094, 0.205];
const GRID = 50;                                      // indice dei palazzi, per il cursore
const crcT = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c; } return t; })();
const cx16 = (v) => (v < 0 ? 0 : v > 65535 ? 65535 : v) + 0.5;   // chi sta fuori dal mondo si ferma al bordo (sfuma nel blu), non rientra dall'altra parte
export const impronta = (s) => { let c = -1; for (let q = 0; q < s.length; q++) c = crcT[(c ^ s.charCodeAt(q)) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };   // id di un palazzo -> quello di data/lontano.bin
// tipi di pezzo (4 bit): colore di pareti e tetti
export const TIPO = { normale: 0, entra: 1, acceso: 2, scelto: 3, molo: 4, pila: 5, via: 15 };

// ---------------------------------------------------------------- vista
export class Vista {
  constructor() { this.cx = 0; this.cz = 0; this.s = 1; this.inc = 0; this.rot = 0; this.w = 100; this.h = 100; this.oy = 0; this.alt = 1; this.M = null; this.V = new THREE.Matrix4(); this.P = new THREE.Matrix4(); this.VP = new THREE.Matrix4(); this.o = [0, 0, 0]; this.e = [0, 0, 0]; this.uQ = 0; this.uH = 0; this.bb = [0, 0, 0, 0]; this._t = [0, 0, 0]; this.b = [0, 0, 0]; this.u = [0, 0, 0]; this.r = [1, 0]; this.lieve = false; }
  aggiorna(M) {
    if (M) this.M = M; const m = this.M, { cx, cz, s, w, h, rot } = this, i = this.inc * INC, ci = Math.cos(i), si = Math.sin(i), cr = Math.cos(rot), sr = Math.sin(rot);
    const q = Math.min(1, this.inc), k = q * (2 - q); this.uQ = KT * k; this.uH = k * this.alt;   // inclinando, quote e palazzi crescono insieme
    const D = h / 2 / (Math.tan(FOV / 2) * s), ty = m ? m.liscia(cx, cz) * this.uQ : 0; this.D = D;
    const b = this.b, u = this.u, e = this.e; b[0] = sr * si; b[1] = ci; b[2] = cr * si; u[0] = -sr * ci; u[1] = si; u[2] = -cr * ci; this.r[0] = cr; this.r[1] = -sr; e[0] = cx + b[0] * D; e[1] = ty + b[1] * D; e[2] = cz + b[2] * D;
    this.V.set(cr, 0, -sr, -(cr * e[0] - sr * e[2]), u[0], u[1], u[2], -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), b[0], b[1], b[2], -(b[0] * e[0] + b[1] * e[1] + b[2] * e[2]), 0, 0, 0, 1);
    const f = 1 / Math.tan(FOV / 2), n = Math.max(1, D * 0.3), a = D * 3.4 + 900; this.P.set(f * h / w, 0, 0, 0, 0, f, 2 * this.oy, 0, 0, 0, -(a + n) / (a - n), -2 * a * n / (a - n), 0, 0, -1, 0);
    this.VP.multiplyMatrices(this.P, this.V);
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const t = this._t; for (let q = 0; q < 8; q++) { this.raggio((q & 1) * w, (q >> 1 & 1) * h, t); this.piano(t, q & 4 ? 160 * this.uQ : 0, t); x0 = Math.min(x0, t[0]); x1 = Math.max(x1, t[0]); z0 = Math.min(z0, t[1]); z1 = Math.max(z1, t[1]); }
    this.bb[0] = x0; this.bb[1] = z0; this.bb[2] = x1; this.bb[3] = z1; return this;
  }
  // direzione dello sguardo che passa per il pixel (mx, my)
  raggio(mx, my, d) { const k = Math.tan(FOV / 2), X = (mx / this.w * 2 - 1) * k * this.w / this.h, Y = (1 - my / this.h * 2 + 2 * this.oy) * k, { b, u, r } = this; d[0] = r[0] * X + u[0] * Y - b[0]; d[1] = u[1] * Y - b[1]; d[2] = r[1] * X + u[2] * Y - b[2]; return d; }
  piano(d, y, out) { const t = Math.min(8 * this.D, (y - this.e[1]) / Math.min(d[1], -0.02)), x = this.e[0] + d[0] * t, z = this.e[2] + d[2] * t; out[0] = x; out[1] = z; return t; }
  proietta(x, y, z, out) { const m = this.VP.elements, w = m[3] * x + m[7] * y + m[11] * z + m[15], k = 1 / w; out[0] = ((m[0] * x + m[4] * y + m[8] * z + m[12]) * k * 0.5 + 0.5) * this.w; out[1] = (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * k * 0.5) * this.h; out[2] = this.s * this.D / w; return out; }
  aSchermo(x, z, out = this.o, su = 0) { return this.proietta(x, this.uQ * this.M.quota(x, z) + su * this.uH, z, out); }
  // dal pixel al mondo: si scende lungo lo sguardo finché non si tocca il terreno; poi si guarda se prima c'era un palazzo
  daSchermo(mx, my, out = [0, 0, -1]) {
    const M = this.M, d = this.raggio(mx, my, this._t), e = this.e, dy = Math.min(d[1], -0.02), k = this.uQ; let t = (640 * k - e[1]) / dy; const fine = (0 - e[1]) / dy;
    if (k > 0.001) { const passo = 25 / Math.max(0.05, Math.hypot(d[0], d[2])); let a = t; for (; t < fine; t += passo) { if (e[1] + dy * t <= k * M.quota(e[0] + d[0] * t, e[2] + d[2] * t)) break; a = t; } let b = Math.min(t, fine); for (let q = 0; q < 14; q++) { const m = (a + b) / 2; if (e[1] + dy * m <= k * M.quota(e[0] + d[0] * m, e[2] + d[2] * m)) b = m; else a = m; } t = b; } else t = fine;
    const x = e[0] + d[0] * t, z = e[2] + d[2] * t; out[0] = x; out[1] = z; out[2] = -1; if (!M.B) return out;
    if (this.uH > 0.02) { const o = Math.hypot(d[0], d[2]), n = Math.min(60, Math.ceil(90 * this.uH / -dy * o / 2)); for (let q = n; q >= 0; q--) { const tt = t - q * 2 / Math.max(o, 0.01), px = e[0] + d[0] * tt, pz = e[2] + d[2] * tt, i = M.dentro(px, pz); if (i >= 0 && e[1] + dy * tt <= k * M.B.g[i] + this.uH * M.B.h[i]) { out[2] = i; break; } } }
    else out[2] = M.dentro(x, z);
    return out;
  }
  mira(x, z) { this.cx = x; this.cz = z; const o = [0, 0, 0]; for (let q = 0; q < 4; q++) { this.aggiorna(); this.aSchermo(x, z, o); this.sposta(this.w / 2 - o[0], this.h * (0.5 + this.oy) - o[1]); } return this.aggiorna(); }
  sposta(dx, dy) { const k = 1 / this.s, c = Math.cos(this.inc * INC), X = -dx * k, Y = -dy * k / c, r = this.rot, co = Math.cos(r), si = Math.sin(r); this.cx += X * co + Y * si; this.cz += -X * si + Y * co; }
  trascina(x0, y0, x1, y1) { const a = [0, 0, 0], o = [0, 0, 0]; this.aggiorna(); this.daSchermo(x0, y0, a); for (let q = 0; q < 3; q++) { this.aSchermo(a[0], a[1], o); this.sposta(x1 - o[0], y1 - o[1]); this.aggiorna(); } }   // il punto preso resta sotto il dito
  // fa stare i punti P (x, z alternati) nel rettangolo coi margini m = [alto, destra, basso, sinistra] in pixel
  inquadra(P, m, sMin = 0.06, sMax = 1.6) {
    const o = [0, 0, 0], k = Math.max(2, Math.ceil(P.length / 800) * 2), W = this.w - m[1] - m[3], H = this.h - m[0] - m[2]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
    this.cx = (x0 + x1) / 2; this.cz = (z0 + z1) / 2; this.s = Math.min(sMax, Math.max(sMin, Math.min(W / (x1 - x0 + 1), H / (z1 - z0 + 1))));
    for (let q = 0; q < 7; q++) { this.aggiorna(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < P.length + k; i += k) { const j = Math.min(i, P.length - 2); this.aSchermo(P[j], P[j + 1], o); a = Math.min(a, o[0]); c = Math.max(c, o[0]); b = Math.min(b, o[1]); d = Math.max(d, o[1]); } const f = Math.min(W / (c - a + 1), H / (d - b + 1)), s = Math.min(sMax, Math.max(sMin, this.s * f)); this.sposta(m[3] + W / 2 - (a + c) / 2, m[0] + H / 2 - (b + d) / 2); this.s = s; } this.aggiorna();
  }
  // ingrandisce e, se serve, gira: il punto sotto (mx, my) resta lì
  zoom(f, mx, my, rot = this.rot) { const a = [0, 0, 0], o = [0, 0, 0]; this.aggiorna(); this.daSchermo(mx, my, a); this.s *= f; this.rot = rot; for (let q = 0; q < 3; q++) { this.aggiorna(); this.aSchermo(a[0], a[1], o); this.sposta(mx - o[0], my - o[1]); } this.aggiorna(); }
}

// ---------------------------------------------------------------- shader
const TESTA = `precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uE; uniform vec4 uBox; uniform vec3 uK; uniform float uPx;   // uK: terreno, palazzi, avvicinamento; uPx: metri per pixel a distanza 1
`;
const VS = TESTA + `const vec3 ORO = vec3(${NOTTE.join(', ')});
vec2 dove(vec2 q) { return uBox.xy + q * ${Q}; } float alto(float q) { return q * ${QY} - ${Y0}.0; }
// il punto resta dov'è sullo schermo, ma nella profondità conta come se fosse «b» metri più vicino
vec4 verso(vec3 p, float b) { vec4 c = uVP * vec4(p, 1.0); if (b > 0.0) { vec4 q = uVP * vec4(p + normalize(uE - p) * b, 1.0); c.z = q.z / q.w * c.w; } return c; }
`;
const FS = TESTA + `out vec4 col; const vec3 NOTTE = vec3(${NOTTE.join(', ')});
float bordo(vec2 p) { vec2 a = min(p - uBox.xy, uBox.xy + uBox.zw - p); float d = min(a.x, a.y) - 14.0 * sin(p.x * 0.004 + p.y * 0.003); return smoothstep(15.0, 210.0, d); }
`;
const SUOLO_V = VS + `in vec4 a; out vec2 vP; out float vM; out float vY;
void main() { vec2 p = dove(a.xy); vP = p; vY = alto(a.z); gl_Position = verso(vec3(p.x, uK.x * vY, p.y), 0.0); vM = gl_Position.w * uPx; }`;
const SUOLO_F = FS + `in vec2 vP; in float vM; in float vY; uniform sampler2D tA, tB, tC; uniform vec4 uMis; uniform vec3 cT[12];
// interpolazione cubica (quattro letture): da vicino le curve non mostrano la griglia
vec3 cubica(sampler2D t, vec2 u, vec2 n) { u = u * n - 0.5; vec2 f = fract(u); u -= f; vec2 g = f * f, h = g * f, a = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, b = (4.0 - 6.0 * g + 3.0 * h) / 6.0, d = h / 6.0, c = 1.0 - a - b - d, s0 = a + b, s1 = c + d, p0 = u - 0.5 + b / s0, p1 = u + 1.5 + d / s1; p0 = (p0) / n; p1 = (p1) / n;
  return mix(mix(textureLod(t, vec2(p1.x, p1.y), 0.0).rgb, textureLod(t, vec2(p0.x, p1.y), 0.0).rgb, s0.x), mix(textureLod(t, vec2(p1.x, p0.y), 0.0).rgb, textureLod(t, p0, 0.0).rgb, s0.x), s0.y); }
void main() {
  vec2 u = (vP - uBox.xy) / uBox.zw; vec3 A, B, C = texture(tC, u).rgb; if (vM < 1.6) { A = cubica(tA, u, uMis.xy); B = cubica(tB, u, uMis.zw); C.r = cubica(tC, u, uMis.zw).r; } else { A = texture(tA, u).rgb; B = texture(tB, u).rgb; }
  A = (A - 0.5) * 24.0; B = (B - 0.5) * 24.0; float pz = (C.r - 0.5) * 24.0, m = max(vM * 0.75, 0.05), l = C.g - 0.5;
  #define T(d) smoothstep(-m, m, d)
  vec3 c = cT[0]; float ve = T(B.r), bo = T(B.g), ca = T(B.b) * (1.0 - bo); c = mix(c, cT[1], T(pz)); vec3 v = mix(cT[2], cT[4], ca); v = mix(v, cT[3], bo);
  c = mix(c, v, max(ve, bo)); c = mix(c, cT[5], T(A.b));
  // rilievo: luce calda da nord-ovest, ombra fredda; in piano resta una sfumatura appena
  float su = max(l, 0.0), gi = max(-l, 0.0); c = mix(c, c * vec3(1.0, 1.02, 1.0) + 0.06, su * 1.5); c *= 1.0 - gi * vec3(0.88, 0.74, 0.62);
  c += (ve * 0.045) * (smoothstep(30.0, 420.0, vY) - 0.35);
  // acqua: due fasce di bassifondi col bordo morbido, poi il largo
  float f = C.b; vec3 w = mix(cT[7], cT[6], clamp(1.0 - f * 1.5, 0.0, 1.0)); w = mix(w, cT[8], smoothstep(0.35, 1.0, sin(vP.x * 0.0021 - vP.y * 0.0034 + 1.3 * sin(vP.x * 0.0009 + vP.y * 0.0013))) * 0.10);   // larghe strisce appena più chiare: il largo non è una tinta sola
  float mb = max(0.045, vM * 0.0012); w = mix(w, cT[8], smoothstep(0.5 - mb, 0.5 + mb, f) * 0.62); w = mix(w, cT[8] * 1.05, smoothstep(0.78 - mb, 0.78 + mb, f) * 0.34);
  float ma = T(A.r), fi = T(A.g) * (1.0 - ma);
  float riva = (1.0 - smoothstep(0.7 * m, 0.7 * m + max(1.0, vM), abs(A.r))) * (1.0 - T(A.b + 6.0)); 
  c = mix(c, cT[9], fi); c = mix(c, w, ma); c = mix(c, c * 0.86, riva * 0.8 * clamp(1.6 - vM * 0.25, 0.0, 1.0));
  col = vec4(mix(NOTTE, c, bordo(vP)), 1.0);
}`;
// strade, binari, percorso: un rettangolo per tratto, largo quanto serve; r = mezza larghezza, mai meno del minimo in pixel
const VIA_V = VS + `in vec2 c; in vec4 a, b; in vec2 k; flat out vec3 vL; out vec2 vU; out vec2 vP; out float vM; flat out float vT; flat out float vR; out float vK;
uniform vec4 uMin; uniform vec4 uQ;   // uQ: bordo in pixel, spostamento in basso (m), ombra (m per metro di quota), avvicinamento
void main() {
  vec2 p0 = dove(a.xy), p1 = dove(a.zw); float t = mod(b.w, 16.0), fl = floor(b.w / 16.0), hw = b.z * 0.05; vec2 d = p1 - p0; float L = max(length(d), 0.01); d /= L; vec2 n = vec2(-d.y, d.x);
  float e = c.x * 0.5 + 0.5, y0 = alto(b.x), y1 = alto(b.y), g = mix(y0, y1, e); vec2 m = mix(p0, p1, e);
  vec4 q = uVP * vec4(m.x, uK.x * g, m.y, 1.0); float px = q.w * uPx, r = max(hw, px * (t < 3.5 ? uMin.x : t < 6.5 ? uMin.y : t < 8.5 ? uMin.z : uMin.w)), R = r + uQ.x * px, x = R + px;
  vec2 pos = m + n * c.y * x + d * c.x * x; float h = mix(k.x, k.y, e) * 0.02;
  vec3 P = vec3(pos.x, uK.x * g - uQ.y * uK.y, pos.y); if (uQ.z > 0.0) { P.y -= uK.x * h; P.xz += vec2(0.62, 0.5) * uQ.z * h; }
  gl_Position = verso(P, uQ.w * uK.z); vU = vec2((e * L) + c.x * x, c.y * x); vL = vec3(L, R, hw); vP = pos; vM = px; vT = t; vR = fl; vK = mix(k.x, k.y, vU.x / L);
}`;
const VIA_F = FS + `flat in vec3 vL; in vec2 vU; in vec2 vP; in float vM; flat in float vT; flat in float vR; in float vK; uniform vec4 cA; uniform vec3 cV[6]; uniform float uModo, uDa;
void main() {
  float u = vU.x, d = length(vec2(max(max(-u, u - vL.x), 0.0), vU.y)), aa = vM * 0.75, a = 1.0 - smoothstep(vL.y - aa, vL.y + aa, d); vec3 c = cA.rgb; float gal = step(0.5, vR);
  if (uModo > 0.5 && uModo < 1.5) {   // manto: chiaro quello comune, giallo tenue quello delle vie principali, con le corsie da vicino
    c = vT < 1.5 ? cV[5] * 1.18 : vT < 2.5 ? cV[2] : vT < 3.5 ? cV[1] : cV[0];
    if (vT > 6.5 && vT < 12.5) { float n = max(1.0, floor(vL.z / 1.75 + 0.35)), f = fract((vU.y / vL.z * 0.5 + 0.5) * n), s = vL.z * 2.0 / n, w = clamp(aa / s, 0.0, 0.5), b = smoothstep(0.17 - w, 0.17 + w, f) * (1.0 - smoothstep(0.83 - w, 0.83 + w, f)); c = mix(mix(cV[3], cV[4], 0.6), mix(cV[3], cV[4], b), smoothstep(1.3, 0.4, vM)); }
    if (vT > 1.5 && vT < 2.5) a *= 0.75; if (vT < 3.5) a *= clamp(1.5 - vM * 0.16, 0.25, 1.0);
  }
  if (uModo > 0.1 && uModo < 0.5) a *= step(0.0, u) * step(u, vL.x);   // bordi, fianchi e ombre dei ponti finiscono netti: niente mezzelune dove il ponte tocca terra
  if (uModo > 1.5 && uModo < 2.5) {   // binari: una riga scura, da vicino le traversine
    float t = abs(fract(u / 4.0) - 0.5) * 4.0, w = smoothstep(0.9, 0.35, vM); a *= mix(1.0, max(1.0 - smoothstep(0.35, 0.35 + vM, abs(abs(vU.y) - 0.55) ), 1.0 - smoothstep(0.35, 0.35 + vM, t)), w); }
  if (uModo > 2.5 && vK < uDa) discard;   // percorso già fatto
  // gallerie: velate, coi bordi tratteggiati; il tratto finisce netto, se no dove due si toccano la velatura raddoppia
  if (gal > 0.5) { float e = 1.0 - smoothstep(0.0, aa, abs(d - vL.y + max(vM, 0.35)) - max(vM, 0.35)), t = step(0.45, fract(u / (vM * 11.0))); a *= step(0.0, u) * step(u, vL.x) * (uModo < 0.5 ? 0.0 : max(0.3, e * t * 0.85)); }
  a *= cA.a; if (a < 0.004) discard; float b = bordo(vP); col = vec4(mix(NOTTE, c, b), a * b);
}`;
// colori dei palazzi: per tipo, parete e tetto; nel conto entra la direzione della faccia (luce fissa da nord-ovest)
const TINTE = `uniform vec3 cP[14];
vec3 tinta(float t, float tetto) { int i = t < 0.5 ? 0 : t < 1.5 ? 1 : t < 2.5 ? 2 : t < 3.5 ? 3 : t < 4.5 ? 4 : 5; return cP[i * 2 + (tetto > 0.5 ? 1 : 0)]; }
`;
const MURO_V = VS + TINTE + `in vec2 c; in vec4 a, b; out vec3 vC; out vec3 vU; flat out vec2 vL; out float vM; out vec2 vP; flat out float vF;
void main() {
  float t = floor(b.w / 4096.0 + 0.001), h = (b.w - t * 4096.0) * 0.05, e = c.x * 0.5 + 0.5, s = c.y * 0.5 + 0.5; vec2 p0 = dove(a.xy), p1 = dove(a.zw), p = mix(p0, p1, e), d = p1 - p0; float L = max(length(d), 0.01); vec2 n = vec2(d.y, -d.x) / L;
  float y0 = uK.x * alto(b.x), g = uK.x * alto(b.y), y1 = t > 4.5 && t < 5.5 ? g + uK.x * h : g + uK.y * h, k = uK.y;
  gl_Position = t > 14.5 ? vec4(2.0, 2.0, 2.0, 1.0) : verso(vec3(p.x, mix(y0 - 2.0 * k, y1, s), p.y), uK.z * 0.1); vM = gl_Position.w * uPx; vP = p; vL = vec2(L, max(y1 - g, 0.01)); vU = vec3(e * L, (1.0 - s) * (y1 - y0 + 2.0 * k), h); vF = t;
  float l = dot(n, vec2(-0.80, -0.36)); vC = tinta(t, 0.0) * (1.0 + l * 0.2);
}`;
const MURO_F = FS + `in vec3 vC; in vec3 vU; flat in vec2 vL; in float vM; in vec2 vP; flat in float vF; uniform float uSp;
void main() { vec3 c = vC; float d = min(min(vU.x, vL.x - vU.x), vU.y), w = vM * 0.9; c *= 1.0 - uSp * 0.13 * (1.0 - smoothstep(w * 0.6, w * 1.6, d)); c *= 1.0 - 0.1 * clamp(vU.y / max(vL.y, 3.0), 0.0, 1.0); col = vec4(mix(NOTTE, c, bordo(vP)), 1.0); }`;
const TETTO_V = VS + TINTE + `in vec4 a; out vec3 vC; out vec3 vN; out vec2 vP;
void main() { vec2 p = dove(a.xy); float g = alto(a.z), t = floor(a.w / 4096.0 + 0.001), h = (a.w - t * 4096.0) * 0.05; gl_Position = t > 14.5 ? vec4(2.0, 2.0, 2.0, 1.0) : verso(vec3(p.x, uK.x * g + uK.y * h, p.y), uK.z * 0.1); vN = vec3(p.x, h, p.y); vP = p; vC = tinta(t, 1.0); }`;
const TETTO_F = FS + `in vec3 vC; in vec3 vN; in vec2 vP;
void main() { vec3 n = cross(dFdx(vN), dFdy(vN)); float q = length(n); n = q > 1e-9 ? n / q : vec3(0.0, 1.0, 0.0); if (n.y < 0.0) n = -n; float l = dot(n, vec3(-0.62, 0.62, -0.48)) - 0.62; col = vec4(mix(NOTTE, vC * (1.0 + clamp(l, -0.6, 0.6) * 0.3), bordo(vP)), 1.0); }`;
// contorno dei tetti e ombra a terra: gli stessi lati delle pareti
const ORLO_V = VS + `in vec2 c; in vec4 a, b; out vec2 vP; out float vA; out float vV; uniform float uOmbra;
void main() {
  float t = floor(b.w / 4096.0 + 0.001), h = (b.w - t * 4096.0) * 0.05, e = c.x * 0.5 + 0.5, s = c.y * 0.5 + 0.5; vec2 p0 = dove(a.xy), p1 = dove(a.zw), p = mix(p0, p1, e), d = p1 - p0; float L = max(length(d), 0.01); d /= L; vec2 n = vec2(d.y, -d.x); float g = uK.x * alto(b.y); vA = 1.0; vV = 0.0;
  if (uOmbra > 0.0) { vec2 l = vec2(0.62, 0.5); if (dot(n, l) <= 0.0 || t > 14.5 || (t > 3.5 && t < 5.5)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vP = p + l * s * min(h, 40.0) * uOmbra; vA = 1.0 - 0.55 * s; gl_Position = verso(vec3(vP.x, g, vP.y), uK.z * 0.9); return; }
  vec4 q = uVP * vec4(p.x, g + uK.y * h, p.y, 1.0); float px = q.w * uPx; vP = p + n * c.y * px * 1.1 + d * c.x * px * 0.4; vV = c.y; gl_Position = t > 14.5 ? vec4(2.0, 2.0, 2.0, 1.0) : verso(vec3(vP.x, g + uK.y * h, vP.y), uK.z * 0.1 + 1.0);
}`;
const ORLO_F = FS + `in vec2 vP; in float vA; in float vV; uniform vec4 cA;
void main() { float a = cA.a * vA * (1.0 - smoothstep(0.45, 1.0, abs(vV))) * bordo(vP); if (a < 0.004) discard; col = vec4(cA.rgb, a); }`;
// luoghi simbolo: modelli coi colori loro (tools/mappa3d_luoghi.mjs)
const LUOGO_V = VS + `in vec4 a; in vec4 t; out vec3 vC; out vec3 vN; out vec2 vP; void main() { vec2 p = dove(a.xy); float h = a.w * 0.05; gl_Position = verso(vec3(p.x, uK.x * alto(a.z) + uK.y * h, p.y), uK.z * 0.1 + 0.5); vC = t.rgb; vN = vec3(p.x, h, p.y); vP = p; }`;
const LUOGO_F = FS + `in vec3 vC; in vec3 vN; in vec2 vP; void main() { vec3 n = cross(dFdx(vN), dFdy(vN)); float q = length(n); n = q > 1e-9 ? n / q : vec3(0.0, 1.0, 0.0); float l = dot(n, vec3(-0.66, 0.55, -0.3)); col = vec4(mix(NOTTE, vC * (0.9 + 0.22 * l) + 0.03, bordo(vP)), 1.0); }`;
const DISCO_V = `precision highp float; in vec2 c; out vec2 vU; uniform vec4 uR; void main() { vU = c; gl_Position = vec4(uR.xy + c * uR.zw, 0.0, 1.0); }`;
const DISCO_F = `precision highp float; in vec2 vU; out vec4 col; uniform sampler2D tM; uniform float uTondo, uLuce; void main() { float a = 1.0; if (uTondo > 0.0) { float d = length(vU), w = fwidth(d); a = 1.0 - smoothstep(1.0 - w * 1.5, 1.0, d); } col = vec4(texture(tM, vU * 0.5 + 0.5).rgb * uLuce, a); }`;

const rgb = (h) => new THREE.Vector3((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255);
const PERC = ['percSB', 'percS', 'percB', 'perc'];
export const COLORI = {
  suolo: { terra: 0xc0c4cc, piazza: 0xcccfd6, prato: 0xa3c9a8, bosco: 0x84b597, campi: 0xbccaa0, sabbia: 0xe4d6a6, largo: 0x44a1bd, sotto: 0x4faac5, basso: 0x80c8da, fiume: 0x54abc5 },
  vie: { comune: 0xe4e4eb, minore: 0xd8d9e1, sterrata: 0xd5cfc0, chiara: 0xebead9, gialla: 0xe6d6a0, orlo: 0x7d869c },
  // parete e tetto: normale, dove si entra, acceso, scelto, molo, pilone
  palazzi: [0xa6b6cd, 0xbac9dd, 0x7a90b4, 0x90a6c7, 0x5f7fd0, 0x7f9ee6, 0xe8eefc, 0xffffff, 0xa9adb8, 0xc3c6cf, 0xb3b6c2, 0xc9ccd6],
  percorso: 0x1590ff, percorsoB: 0x08244f, dietro: 0x4aa6f7, dietroB: 0x3c5f92,   // azzurro acceso, come la striscia a terra (js/navfx.js); più pallido dove passa dietro a qualcosa
};

// ---------------------------------------------------------------- mappa
export class Mappa3D {
  constructor({ renderer, meta, V, leggera = false, entrabili = null }) {
    this.R = renderer; this.x0 = meta.x0; this.z0 = meta.z0; this.WW = meta.ntx * meta.tile; this.HH = meta.ntz * meta.tile; this.V = V; this.leggera = leggera; this.entr = entrabili || { id: [], punti: [] };
    this.pronta = this.fatta = false; this.onpronta = this.lavoro = this.dati = this.attese = null; this.scena = new THREE.Scene(); this.scena.matrixAutoUpdate = this.scena.matrixWorldAutoUpdate = false; this.cam = new THREE.Camera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false;
    this.ncx = Math.ceil(this.WW / CP); this.ncz = Math.ceil(this.HH / CP); this.strati = []; this.quad = new THREE.BufferAttribute(new Int8Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); this.quadI = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);
    const u = this.u = { uVP: { value: new THREE.Matrix4() }, uE: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector4(this.x0, this.z0, this.WW, this.HH) }, uK: { value: new THREE.Vector3() }, uPx: { value: 1 }, uSp: { value: 1 } };
    const S = COLORI.suolo, W = COLORI.vie, mat = (n, v, f, x = {}, o = {}) => { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: { ...u, ...x }, transparent: true, toneMapped: false, side: THREE.DoubleSide, ...o }); m.name = 'mappa ' + n; return m; };
    const pieno = { blending: THREE.NoBlending }, vel = { depthWrite: false }, vie = { value: [W.comune, W.minore, W.sterrata, W.chiara, W.gialla, W.orlo].map(rgb) }, v4 = (h, a) => { const c = rgb(h); return new THREE.Vector4(c.x, c.y, c.z, a); }, minimi = this.minimi = { value: new THREE.Vector4(0.45, 0.62, 0.95, 1.15) };
    const sopra = { depthWrite: false, depthTest: false }, via = (n, modo, q, c, a, o = vel) => mat(n, VIA_V, VIA_F, { uModo: { value: modo }, uQ: { value: new THREE.Vector4(...q) }, cA: { value: v4(c, a) }, cV: vie, uMin: minimi, uDa: { value: 0 } }, o);
    this.tr = { tA: { value: null }, tB: { value: null }, tC: { value: null }, uMis: { value: new THREE.Vector4() }, cT: { value: [S.terra, S.piazza, S.prato, S.bosco, S.campi, S.sabbia, S.largo, S.sotto, S.basso, S.fiume, 0, 0].map(rgb) } }; const cP = { value: [...COLORI.palazzi, 0, 0].map(rgb) };
    const M = this.mat = {
      suolo: mat('suolo', SUOLO_V, SUOLO_F, this.tr, pieno), binari: via('binari', 2, [0, 0, 0, 30], 0x8d95a8, 0.8), orlo: via('orlo vie', 0, [1.1, 0, 0, 30], W.orlo, 0.34), minori: via('vie', 1, [0, 0, 0, 30], 0, 1), maggiori: via('vie grandi', 1, [0, 0, 0, 30], 0, 1),
      ombraP: via('ombra ponti', 0.2, [0, 0, 1, 26], 0x1c2f52, 0.24), fianchi: via('fianchi ponti', 0.2, [0.3, 2.2, 0, 4], 0x8f97ab, 1), ponti: via('ponti', 1, [0, 0, 0, 5], 0, 1), orloP: via('orlo ponti', 0.2, [0.9, 0, 0, 4.5], W.orlo, 0.5),
      percSB: via('bordo percorso dietro', 3, [2.2, 0, 0, 0], COLORI.dietroB, 1, sopra), percS: via('percorso dietro', 3, [0, 0, 0, 0], COLORI.dietro, 1, sopra), percB: via('bordo percorso', 3, [2.2, 0, 0, 9], COLORI.percorsoB, 1), perc: via('percorso', 3, [0, 0, 0, 9.5], COLORI.percorso, 1),
      ombre: mat('ombre', ORLO_V, ORLO_F, { uOmbra: { value: 0.62 }, cA: { value: v4(0x2a3658, 0.17) } }, vel), muri: mat('muri', MURO_V, MURO_F, { cP }, pieno), tetti: mat('tetti', TETTO_V, TETTO_F, { cP }, pieno), orli: mat('orli', ORLO_V, ORLO_F, { uOmbra: { value: 0 }, cA: { value: v4(0x4d5f8c, 0.5) } }, vel), luoghi: mat('luoghi', LUOGO_V, LUOGO_F, {}, pieno),
    };
    for (const k of PERC) M[k].uniforms.uMin = { value: new THREE.Vector4(2.6, 2.6, 2.6, 2.6) };
    this.disco = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('c', this.quad).setIndex(this.quadI), new THREE.RawShaderMaterial({ name: 'mappa disco', glslVersion: THREE.GLSL3, vertexShader: DISCO_V, fragmentShader: DISCO_F, uniforms: { tM: { value: null }, uR: { value: new THREE.Vector4() }, uTondo: { value: 1 }, uLuce: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    this.disco.frustumCulled = false; this.scD = new THREE.Scene(); this.scD.matrixWorldAutoUpdate = false; this.scD.add(this.disco); this.stato = { rt: null, big: null, da: 0 }; this.si = {}; this.costo = { calls: 0, tri: 0 };   // costo: disegni e triangoli dell'ultima mappa
    this._c = new THREE.Color(); this._vp = new THREE.Vector4(); this._o = [0, 0, 0];
  }
  // ---- quote: la stessa superficie che si vede (celle da 40 m tagliate in diagonale)
  quota(x, z) { const q = this.q; if (!q) return 0; const n = this.qnx; let i = (x - this.x0) / 40, j = (z - this.z0) / 40; i = i < 0 ? 0 : i > n - 1.001 ? n - 1.001 : i; j = j < 0 ? 0 : j > this.qnz - 1.001 ? this.qnz - 1.001 : j; const a = i | 0, b = j | 0, f = i - a, g = j - b, k = b * n + a; return f + g < 1 ? q[k] + (q[k + 1] - q[k]) * f + (q[k + n] - q[k]) * g : q[k + n + 1] + (q[k + n] - q[k + n + 1]) * (1 - f) + (q[k + 1] - q[k + n + 1]) * (1 - g); }
  liscia(x, z) { const q = this.ql; if (!q) return 0; const n = this.lnx; let i = (x - this.x0) / 200, j = (z - this.z0) / 200; i = i < 0 ? 0 : i > n - 1.001 ? n - 1.001 : i; j = j < 0 ? 0 : j > this.lnz - 1.001 ? this.lnz - 1.001 : j; const a = i | 0, b = j | 0; let f = i - a, g = j - b; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const k = b * n + a; return (q[k] * (1 - f) + q[k + 1] * f) * (1 - g) + (q[k + n] * (1 - f) + q[k + n + 1] * f) * g; }
  compila() { const s = new THREE.Scene(), g = new THREE.BufferGeometry(), v = new Set(); s.matrixWorldAutoUpdate = false; for (const k in this.mat) { const m = this.mat[k], c = m.vertexShader + m.fragmentShader; if (!v.has(c)) { v.add(c); s.add(new THREE.Mesh(g, m)); } } this.R.compile(s, this.cam); this.R.compile(this.scD, this.cam); }   // i programmi prima dei dati: nessuno nasce giocando
  // ---- costruzione a tappe
  // Due lavori: prima quello che nasce dai dati del gioco (prepara), poi, quando i file della mappa sono arrivati, il resto (finisci). Nessuno dei due sta in coda
  // ad aspettare la rete. pronti() chiama lavoro, una volta sola, quando ci sono tutti e due
  * prepara(F, net) { const T0 = performance.now(); this.far = F; yield* this.terreno(F); yield; yield* this.palazzi(F); yield* this.vie(net); this.ms = performance.now() - T0; this.fatta = true; this.pronti(); }
  pronti() { const f = this.lavoro; if (f && this.fatta && this.dati) { this.lavoro = null; f(); } }
  // un file che non arriva si richiede da capo dopo 2, 5, 15 e poi ogni 30 secondi, e subito quando si apre la mappa (riprova)
  scarica() {
    this.attese = new Set();
    const prendi = async (f, leggi) => { for (let n = 0; ; n++) try { const r = await fetch(`data/${f}?v=${this.V}`); if (!r.ok) throw new Error(r.status); return await leggi(r); } catch (e) { if (!n) console.warn('mappa 3D', f, e && e.message); await new Promise((ok) => { this.attese.add(ok); setTimeout(ok, [2, 5, 15, 30][Math.min(n, 3)] * 1000); }); } };
    Promise.all([prendi('mappa3d.json', (r) => r.json()), ...'abc'.split('').map((k) => prendi(`mappa3d_${k}.webp`, (r) => this.trama(k, r))), prendi('mappa3d_luoghi.json', (r) => r.json()), prendi('mappa3d_luoghi.bin', (r) => r.arrayBuffer().then(scomprimi))]).then((d) => { this.dati = d; this.pronti(); });
  }
  riprova() { if (this.attese) { for (const f of this.attese) f(); this.attese.clear(); } }
  * finisci() {
    const T0 = performance.now(), [j, A, B, C, lj, lb] = this.dati; this.dati = null; this.tr.tA.value = A; this.tr.tB.value = B; this.tr.tC.value = C; this.tr.uMis.value.set(A.image.width, A.image.height, B.image.width, B.image.height); yield* this.binari(j.bin); yield; yield* this.simboli(lj, lb); yield;
    this.percorso(null); this.compila(); yield; for (const t of [A, B, C]) { this.R.initTexture(t); yield; }
    // un colpo a vuoto per strato: i vettori vanno alla scheda grafica adesso, uno alla volta, non alla prima apertura
    // Si disegna in una telina come quella della minimappa (stessi campioni) e in un pixel d'angolo della tela del gioco, che al prossimo fotogramma si ridisegna: la scheda
    // prepara così anche la combinazione di programma e tela, che se no nascerebbe alla prima minimappa e alla prima apertura
    { const t = this.tela(8, 8), v = new Vista(), aa = this.R.getContext().getContextAttributes().antialias, P = this.pr.S.map((S) => S.tutto); v.cx = this.x0 + this.WW / 2; v.cz = this.z0 + this.HH / 2; v.s = 0.01; const O = [...this.scena.children].filter((o) => o === this.mL || P.includes(o) || this.strati.some((S) => S.tutto === o)); for (const m of P) m.geometry.instanceCount = 1;
      this.prepVista(v, 8, false); for (const m of O) for (const k of aa ? [0, 1] : [0]) { for (const o of this.scena.children) o.visible = false; m.visible = true; this.rendi(this.scena, k ? null : t, 0, 0, 1, 1, true); yield; } for (const m of P) m.geometry.instanceCount = 0; this.riporta(t, 0, 0, 1, 1, 1); t.dispose(); }
    this.pronta = true; this.ms += performance.now() - T0; if (this.onpronta) this.onpronta();
  }
  async trama(k, r) {
    const b = await r.blob(); let im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    if (this.leggera) { const c = document.createElement('canvas'), f = k === 'a' ? 0.625 : 0.75; c.width = Math.round(im.width * f); c.height = Math.round(im.height * f); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); im.close(); im = c; }
    const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
  }
  * terreno(F) {
    const nx = this.qnx = Math.floor(this.WW / 40) + 1, nz = this.qnz = Math.floor(this.HH / 40) + 1, q = this.q = new Float32Array(nx * nz), h = F.h, N = F.nx, at = (i, j) => Math.max(-30, h[Math.min(F.nz - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))]) / 10;
    for (let j = 0; j < nz; j++) { if (j % 75 === 74) yield; for (let i = 0; i < nx; i++) { const a = i * 2, b = j * 2; q[j * nx + i] = Math.max(0, (4 * at(a, b) + 2 * (at(a - 1, b) + at(a + 1, b) + at(a, b - 1) + at(a, b + 1)) + at(a - 1, b - 1) + at(a + 1, b - 1) + at(a - 1, b + 1) + at(a + 1, b + 1)) / 16); } }
    const lx = this.lnx = Math.ceil(this.WW / 200) + 1, lz = this.lnz = Math.ceil(this.HH / 200) + 1, l = this.ql = new Float32Array(lx * lz);
    for (let j = 0; j < lz; j++) { if (j % 12 === 0) yield; for (let i = 0; i < lx; i++) { let s = 0; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) s += this.quota(this.x0 + i * 200 + a * 50, this.z0 + j * 200 + b * 50); l[j * lx + i] = s / 121; } } yield;
    // un vettore solo per tutta la griglia; ogni pezzo ha i suoi indici (stesso vettore di indici, tratto diverso)
    const P = new Uint16Array(nx * nz * 4); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4; P[k] = i * 40 / Q; P[k + 1] = j * 40 / Q; P[k + 2] = Math.round((q[j * nx + i] + Y0) / QY); }
    const I = new Uint32Array((nx - 1) * (nz - 1) * 6), px = this.ncx, pz = this.ncz, tratti = []; let o = 0; yield;
    for (let b = 0; b < pz; b++) for (let a = 0; a < px; a++) { const da = o; for (let j = b * TP; j < Math.min(nz - 1, (b + 1) * TP); j++) for (let i = a * TP; i < Math.min(nx - 1, (a + 1) * TP); i++) { const k = j * nx + i; I[o++] = k; I[o++] = k + nx; I[o++] = k + 1; I[o++] = k + 1; I[o++] = k + nx; I[o++] = k + nx + 1; } tratti.push([da, o - da]); }
    this.strato('suolo', 0, this.mat.suolo, { a: [new THREE.BufferAttribute(P, 4)] }, new THREE.BufferAttribute(I, 1), tratti);
  }
  // uno strato = stessi vettori, una mesh per tutto e una per pezzo (strade e pareti: istanze, il pezzo comincia più avanti nello stesso vettore)
  strato(n, ordine, mat, att, ind, tratti, ist = false) {
    const fai = (da, cnt) => {
      const G = ist ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); if (ist) { G.setAttribute('c', this.quad); G.setIndex(this.quadI); for (const k in att) { const [ib, size, off] = att[k]; G.setAttribute(k, new THREE.InterleavedBufferAttribute(ib, size, off + da * ib.stride, false)); } G.instanceCount = cnt; } else { for (const k in att) G.setAttribute(k, att[k][0]); G.setIndex(ind); G.setDrawRange(da, cnt); }
      const m = new THREE.Mesh(G, mat); m.name = 'mappa ' + n; m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.renderOrder = ordine; m.visible = false; this.scena.add(m); return m;
    };
    let tot = 0; for (const t of tratti) tot += t[1]; const S = { n, tutto: fai(0, tot), pezzi: tratti.map(([d, c]) => (c ? fai(d, c) : null)), on: true, min: 0 }; this.strati.push(S); this[n] = S; return S;
  }
  // ---- palazzi e moli
  * palazzi(F) {
    const S = F.S, { bf, bn, bid, ring, rv, ri } = S, nb = bid.length, su = new Set(this.entr.id.map(impronta)), B = this.B = { n: nb, bid, g: new Float32Array(nb), h: new Float32Array(nb), ld: new Uint32Array(nb + 1), t: new Uint8Array(nb), box: new Float32Array(nb * 4), rx: null, vd: new Uint32Array(nb + 1), P: new Uint16Array(nb) };
    let e = 0, v = 0, t = 0; const pz = Array.from({ length: this.ncx * this.ncz }, () => []); const E0 = new Uint32Array(nb), V0 = new Uint32Array(nb), T0 = new Uint32Array(nb);
    for (let q = 0; q < nb; q++) { E0[q] = e; V0[q] = v; T0[q] = t; const W = bf[q * 6 + 2]; pz[this.pezzo(bf[q * 6] + W * ring[e * 2] / 255, bf[q * 6 + 1] + W * ring[e * 2 + 1] / 255)].push(q); e += bn[q * 8 + 2]; v += bn[q * 8 + 3]; t += bn[q * 8 + 4]; }
    const moli = this.moli(S), pile = this.pile(S), nm = moli.lati + pile.length * 4, L = new Uint16Array((e + nm) * 8), R = B.rx = new Float32Array(e * 2), VT = new Uint16Array((v + moli.vert) * 4), IT = new Uint32Array(t * 3 + moli.tri); let o = 0, w = 0, k = 0; const tl = [], tt = [];
    this.LM = L; this.VTM = VT; this.primo = { l: B.ld, v: B.vd }; const lato = (x0, z0, x1, z1, y0, g, h, tp) => { const c = o * 8; L[c] = cx16((x0 - this.x0) / Q); L[c + 1] = cx16((z0 - this.z0) / Q); L[c + 2] = cx16((x1 - this.x0) / Q); L[c + 3] = cx16((z1 - this.z0) / Q); L[c + 4] = (y0 + Y0) / QY; L[c + 5] = (g + Y0) / QY; L[c + 6] = 0; L[c + 7] = tp * 4096 + Math.min(4095, Math.max(0, h) * 20); o++; };
    const vert = (x, z, g, h, tp) => { const c = w * 4; VT[c] = cx16((x - this.x0) / Q); VT[c + 1] = cx16((z - this.z0) / Q); VT[c + 2] = (g + Y0) / QY; VT[c + 3] = tp * 4096 + Math.min(4095, Math.max(0, h) * 20); return w++; };
    this.gr = new Map(); let fatti = 0;
    for (let p = 0; p < pz.length; p++) {
      const l0 = o, i0 = k;
      for (const q of pz[p]) {
        const f = q * 6, n = bn[q * 8 + 2], x0 = bf[f], z0 = bf[f + 1], W = bf[f + 2], y0 = bf[f + 3], y1 = bf[f + 4], a = E0[q], fl = bn[q * 8 + 6]; let A = 0, lo = 1e9, hi = -1e9, bx = 1e9, bz = 1e9, cx = -1e9, cz = -1e9, mx = 0, mz = 0;
        for (let i = 0; i < n; i++) { const x = R[(a + i) * 2] = x0 + ring[(a + i) * 2] / 255 * W, z = R[(a + i) * 2 + 1] = z0 + ring[(a + i) * 2 + 1] / 255 * W, y = this.quota(x, z); if (y < lo) lo = y; if (y > hi) hi = y; if (x < bx) bx = x; if (x > cx) cx = x; if (z < bz) bz = z; if (z > cz) cz = z; mx += x; mz += z; }
        for (let i = 0, j = n - 1; i < n; j = i++) A += R[(a + j) * 2] * R[(a + i) * 2 + 1] - R[(a + i) * 2] * R[(a + j) * 2 + 1];
        const g = Math.max(this.quota(mx / n, mz / n), hi - 4), h = Math.max(2.5, y1 - y0 + (fl & 1 ? 0.5 : 0)), tp = su.has(bid[q]) ? 1 : 0; B.g[q] = g; B.h[q] = h; B.t[q] = tp; B.box.set([bx, bz, cx, cz], q * 4); B.ld[q] = o; B.vd[q] = w; B.P[q] = p; B.e0 = E0;
        for (let i = 0; i < n; i++) { const u = a + (A > 0 ? i : (i + 1) % n), s = a + (A > 0 ? (i + 1) % n : i); lato(R[u * 2], R[u * 2 + 1], R[s * 2], R[s * 2 + 1], lo, g, h, tp); }
        const b0 = w; for (let i = 0; i < bn[q * 8 + 3]; i++) { const c = (V0[q] + i) * 3; vert(x0 + rv[c] / 255 * W, z0 + rv[c + 2] / 255 * W, g, y1 - y0 - 0.1 + rv[c + 1] / 20, tp); }
        for (let i = T0[q] * 3, c = i + bn[q * 8 + 4] * 3; i < c; i++) IT[k++] = b0 + ri[i];
        for (let gi = Math.floor(bx / GRID); gi <= Math.floor(cx / GRID); gi++) for (let gj = Math.floor(bz / GRID); gj <= Math.floor(cz / GRID); gj++) { const c = gi * 4096 + gj, r = this.gr.get(c); if (r) r.push(q); else this.gr.set(c, [q]); }
        if (!(++fatti % 700)) yield;
      }
      for (const m of moli.per[p] || []) { const n = m.r.length / 2; let A = 0; for (let i = 0, j = n - 1; i < n; j = i++) A += m.r[j * 2] * m.r[i * 2 + 1] - m.r[i * 2] * m.r[j * 2 + 1]; for (let i = 0; i < n; i++) { const u = A > 0 ? i : (i + 1) % n, s = A > 0 ? (i + 1) % n : i; lato(m.r[u * 2], m.r[u * 2 + 1], m.r[s * 2], m.r[s * 2 + 1], 0, 0, m.h, 4); } for (let i = 0; i < m.t.length; i += 2) IT[k++] = vert(m.t[i], m.t[i + 1], 0, m.h, 4); }
      for (const m of pile) if (m.p === p) for (let i = 0; i < 4; i++) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], u = c[i], s = c[(i + 1) % 4]; lato(m.x + u[0] * 1.3, m.z + u[1] * 1.3, m.x + s[0] * 1.3, m.z + s[1] * 1.3, m.g, m.g, m.h, 5); }
      tl.push([l0, o - l0]); tt.push([i0, k - i0]);
    }
    B.ld[nb] = o; for (const [x, z] of this.entr.punti) { const i = this.palazzo(x, z, 14); if (i >= 0) this.tipo(i, 1); }   // officine: si conosce il portone, non l'id
    const ib = this.ibL = new THREE.InstancedInterleavedBuffer(L.subarray(0, o * 8), 8, 1), att = { a: [ib, 4, 0], b: [ib, 4, 4] }; this.aV = new THREE.BufferAttribute(VT.subarray(0, w * 4), 4);
    this.strato('ombre', 6, this.mat.ombre, att, null, tl, true); this.strato('muri', 10, this.mat.muri, att, null, tl, true); this.strato('tetti', 11, this.mat.tetti, { a: [this.aV] }, new THREE.BufferAttribute(IT.subarray(0, k), 1), tt); this.strato('orli', 12, this.mat.orli, att, null, tl, true);
    yield;
  }
  pezzo(x, z) { return Math.min(this.ncz - 1, Math.max(0, Math.floor((z - this.z0) / CP))) * this.ncx + Math.min(this.ncx - 1, Math.max(0, Math.floor((x - this.x0) / CP))); }
  moli(S) { const per = {}; let o = 0, lati = 0, tri = 0; for (let q = 0; q * 6 < S.pin.length; q++) { const kd = S.pin[q * 6 + 2], nr = S.pin[q * 6 + 3], nt = S.pin[q * 6 + 4], r = S.pip.subarray(o, o + nr), t = S.pip.subarray(o + nr, o + nr + nt); o += nr + nt; if (nr < 6) continue; const p = this.pezzo(r[0], r[1]); (per[p] || (per[p] = [])).push({ r, t, h: kd ? 1.4 : 1.8 }); lati += nr / 2; tri += nt / 2; } return { per, lati, tri, vert: tri }; }
  pile(S) { const L = []; let o = 0; for (let q = 0; q * 6 < S.brn.length; q++) { const m = S.brn[q * 6 + 2], np = S.brn[q * 6 + 5]; o += m * 3; for (let k = 0; k < np; k++, o += 3) { const x = S.brp[o], z = S.brp[o + 2], g = this.quota(x, z), h = S.brp[o + 1] - g - 1.5; if (h > 5) L.push({ x, z, g, h, p: this.pezzo(x, z) }); } } return L; }
  // palazzo che contiene il punto, o -1
  dentro(x, z) { const c = this.gr && this.gr.get(Math.floor(x / GRID) * 4096 + Math.floor(z / GRID)); if (!c) return -1; const B = this.B, R = B.rx; for (const q of c) { if (x < B.box[q * 4] || x > B.box[q * 4 + 2] || z < B.box[q * 4 + 1] || z > B.box[q * 4 + 3]) continue; const a = B.e0[q], n = (q + 1 < B.n ? B.e0[q + 1] : R.length / 2) - a; let d = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xa = R[(a + i) * 2], za = R[(a + i) * 2 + 1], xb = R[(a + j) * 2], zb = R[(a + j) * 2 + 1]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) d = !d; } if (d) return q; } return -1; }
  // il palazzo di un posto: quello che contiene il punto, se no il lato più vicino entro «max» metri (le porte stanno appena fuori)
  palazzo(x, z, max = 25) {
    const i = this.dentro(x, z); if (i >= 0 || !this.gr) return i; const B = this.B, R = B.rx; let best = -1, bd = max;
    for (let gi = Math.floor((x - max) / GRID); gi <= Math.floor((x + max) / GRID); gi++) for (let gj = Math.floor((z - max) / GRID); gj <= Math.floor((z + max) / GRID); gj++) for (const q of this.gr.get(gi * 4096 + gj) || []) { const a = B.e0[q], n = (q + 1 < B.n ? B.e0[q + 1] : R.length / 2) - a; for (let i = 0, j = n - 1; i < n; j = i++) { const d = segm(x, z, R[(a + j) * 2], R[(a + j) * 2 + 1], R[(a + i) * 2], R[(a + i) * 2 + 1]); if (d < bd) { bd = d; best = q; } } }
    return best;
  }
  indice(id) { if (!this._id) { this._id = new Map(); this.B.bid.forEach((v, i) => this._id.set(v, i)); } return this._id.get(typeof id === 'string' ? impronta(id) : id) ?? -1; }   // dall'id dei riquadri all'indice
  // cambia il tipo (colore) di un palazzo: si riscrivono solo i suoi lati e i suoi vertici
  tipo(i, t, resta = true) { const B = this.B; if (i < 0 || i >= B.n) return; if (resta) B.t[i] = t; const L = this.LM, a = B.ld[i], n = (i + 1 < B.n ? B.e0[i + 1] : B.rx.length / 2) - B.e0[i], b = B.vd[i], bn = this.nv || (this.nv = null), V = this.VTM; for (let q = a; q < a + n; q++) L[q * 8 + 7] = L[q * 8 + 7] % 4096 + t * 4096; let c = b * 4 + 3; const fin = this.vfine(i); for (; c < fin * 4; c += 4) V[c] = V[c] % 4096 + t * 4096; if (this.ibL) { this.ibL.addUpdateRange(a * 8, n * 8); this.ibL.needsUpdate = true; this.aV.addUpdateRange(b * 4, (fin - b) * 4); this.aV.needsUpdate = true; this.sporco = true; } }
  vfine(i) { return this.B.vd[i] + this.nvert(i); }
  nvert(i) { return this.far.S.bn[i * 8 + 3]; }
  nascondi(ids) { for (const id of ids) this.tipo(this.indice(id), TIPO.via); }
  scegli(i = -1) { if (i === this.sel) return; if (this.sel >= 0) this.tipo(this.sel, this.acc && this.acc.has(this.sel) ? 2 : this.B.t[this.sel], false); this.sel = i; if (i >= 0 && this.B.t[i] !== TIPO.via) this.tipo(i, 3, false); }
  accendi(L) { for (const i of this.acc || []) this.tipo(i, this.B.t[i], false); this.acc = L ? new Set(L.filter((i) => i >= 0 && this.B.t[i] !== TIPO.via)) : null; for (const i of this.acc || []) this.tipo(i, 2, false); if (this.sel >= 0) { const s = this.sel; this.sel = -1; this.scegli(s); } }
  // ---- strade
  * vie(net) {
    const V = this.VR = [], seg = [[], [], []], np = this.ncx * this.ncz, F = this.far, vero = (x, z) => { const i = Math.max(0, Math.min(F.nx - 2, Math.floor((x - this.x0) / 20))), j = Math.max(0, Math.min(F.nz - 2, Math.floor((z - this.z0) / 20))), f = Math.min(1, Math.max(0, (x - this.x0) / 20 - i)), g = Math.min(1, Math.max(0, (z - this.z0) / 20 - j)), k = j * F.nx + i, h = F.h; return Math.max(0, ((h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + F.nx] * (1 - f) + h[k + F.nx + 1] * f) * g) / 10); };
    let fatti = 0; this.pg = new Map();
    for (const e of net.edges) {
      const [, , ni, rank, hw, , , f, , P] = e, n = P.length / 3; if (n < 2 || f & 64) continue; const tun = f & 2 ? 1 : 0, r = Math.min(15, rank), via = { n: net.names[ni] || '', r, tun, X: new Float32Array(n), Z: new Float32Array(n), L: 0, b: [1e9, 1e9, -1e9, -1e9] }; let q0 = 0, s0 = 0;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3], z = P[i * 3 + 1], y = P[i * 3 + 2], g = this.quota(x, z), su = tun ? 0 : Math.max(0, y - vero(x, z)); via.X[i] = x; via.Z[i] = z; const b = via.b; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z);
        if (i) { const x0 = via.X[i - 1], z0 = via.Z[i - 1], d = Math.hypot(x - x0, z - z0); via.L += d; const aria = !tun && ((f & 4 && Math.max(su, s0) > 1.2) || Math.max(su, s0) > 4.5) ? 1 : 0, S = { x0, z0, x1: x, z1: z, y0: q0 + (aria ? s0 : 0), y1: g + (aria ? su : 0), h0: aria ? s0 : -1, h1: su, hw: hw || 2.5, r, fl: tun }; if (d > 0.05) seg[aria ? 2 : r > 6 ? 1 : 0].push(S); if (aria) { const c = Math.floor((x0 + x) / 40) * 4096 + Math.floor((z0 + z) / 40), l = this.pg.get(c); if (l) l.push(S); else this.pg.set(c, [S]); } }
        q0 = g; s0 = su;
      }
      V.push(via); if (!(++fatti % 500)) yield;
    }
    // ponti che non sono nella rete delle auto: ferrovia e passerelle, dagli impalcati di data/lontano.bin
    { const S = F.S; let o = 0; for (let q = 0; q * 6 < S.brn.length; q++) { const m = S.brn[q * 6 + 2], fl = S.brn[q * 6 + 4] & 1, np = S.brn[q * 6 + 5], A = S.brp.subarray(o, o + m * 3), w = S.brf[q * 2], c = Math.floor(m / 2) * 3; o += (m + np) * 3;
      if (!fl) { let su = false; for (let i = -1; i <= 1 && !su; i++) for (let j = -1; j <= 1 && !su; j++) for (const s of this.pg.get((Math.floor(A[c] / 20) + i) * 4096 + Math.floor(A[c + 2] / 20) + j) || []) if (segm(A[c], A[c + 2], s.x0, s.z0, s.x1, s.z1) < 3) { su = true; break; } if (su || w > 4.5) continue; }
      for (let i = 1; i < m; i++) { const [x0, h0, z0, x1, h1, z1] = A.subarray(i * 3 - 3, i * 3 + 3), g0 = this.quota(x0, z0), g1 = this.quota(x1, z1), a0 = Math.max(0, h0 - vero(x0, z0)), a1 = Math.max(0, h1 - vero(x1, z1)); seg[2].push({ x0, z0, x1, z1, y0: g0 + a0, y1: g1 + a1, h0: a0, h1: a1, hw: w / 2 + 0.3, r: fl ? 1 : 3, fl: 0 }); } } }
    const N = []; for (const s of seg) { yield; N.push(yield* this.nastri(s)); } const [a, b, c] = N; yield;
    this.strato('orloA', 2, this.mat.orlo, a.att, null, a.tr, true); this.strato('orloB', 2, this.mat.orlo, b.att, null, b.tr, true); this.strato('vieA', 3, this.mat.minori, a.att, null, a.tr, true); this.strato('vieB', 4, this.mat.maggiori, b.att, null, b.tr, true);
    this.strato('ombraP', 5, this.mat.ombraP, c.att, null, c.tr, true); this.strato('fianchi', 13, this.mat.fianchi, c.att, null, c.tr, true); this.strato('orloP', 14, this.mat.orloP, c.att, null, c.tr, true); this.strato('ponti', 15, this.mat.ponti, c.att, null, c.tr, true);
    yield; this.VG = new Map(); V.forEach((r, i) => { for (let gi = Math.floor(r.b[0] / 400); gi <= Math.floor(r.b[2] / 400); gi++) for (let gj = Math.floor(r.b[1] / 400); gj <= Math.floor(r.b[3] / 400); gj++) { const k = gi * 4096 + gj, l = this.VG.get(k); if (l) l.push(i); else this.VG.set(k, [i]); } }); yield;
  }
  * nastri(S) {   // tratti -> vettore compatto ordinato per pezzo, dentro ogni pezzo dalle vie minori alle maggiori
    for (const s of S) s.p = this.pezzo((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2); yield; S.sort((a, b) => a.p - b.p || a.r - b.r); yield; const D = new ArrayBuffer(S.length * 20), U = new Uint16Array(D), tr = Array.from({ length: this.ncx * this.ncz }, () => [0, 0]);
    for (let q = 0; q < S.length; q++) { if (q % 5000 === 4999) yield; const s = S[q], c = q * 10; U[c] = cx16((s.x0 - this.x0) / Q); U[c + 1] = cx16((s.z0 - this.z0) / Q); U[c + 2] = cx16((s.x1 - this.x0) / Q); U[c + 3] = cx16((s.z1 - this.z0) / Q); U[c + 4] = (s.y0 + Y0) / QY; U[c + 5] = (s.y1 + Y0) / QY; U[c + 6] = s.hw * 20; U[c + 7] = s.r + 16 * s.fl; U[c + 8] = Math.max(0, s.h0) / QY; U[c + 9] = s.h1 / QY; const t = tr[s.p]; if (!t[1]) t[0] = q; t[1]++; }
    const ib = new THREE.InstancedInterleavedBuffer(U, 10, 1); return { att: { a: [ib, 4, 0], b: [ib, 4, 4], k: [ib, 2, 8] }, tr };
  }
  * binari(L) { const S = []; for (const p of L) for (let i = 2; i < p.length; i += 2) S.push({ x0: p[i - 2], z0: p[i - 1], x1: p[i], z1: p[i + 1], y0: this.quota(p[i - 2], p[i - 1]), y1: this.quota(p[i], p[i + 1]), h0: 0, h1: 0, hw: 1.2, r: 1, fl: 0 }); const a = yield* this.nastri(S); this.strato('binari', 1, this.mat.binari, a.att, null, a.tr, true); }
  // quota della strada in un punto: il ponte se ce n'è uno sotto i piedi, se no il terreno
  quotaVia(x, z) { const c = this.pg && this.pg.get(Math.floor(x / 20) * 4096 + Math.floor(z / 20)); let y = this.quota(x, z); if (c) for (const s of c) if (segm(x, z, s.x0, s.z0, s.x1, s.z1) < s.hw + 1) { const dx = s.x1 - s.x0, dz = s.z1 - s.z0, t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz || 1))); y = Math.max(y, s.y0 + (s.y1 - s.y0) * t); } return y; }
  // ---- luoghi simbolo: modelli leggeri coi colori veri (data/mappa3d_luoghi.*, tools/mappa3d_luoghi.mjs) al posto dei blocchi con lo stesso id.
  // Si può passare anche un modello fatto a mano: { n, x, z, ids, P: [x, y, z, …] con y da terra, C: [0xrrggbb per vertice], I: [indici] }
  metti(L) {
    let nv = 0, ni = 0; for (const l of L) { nv += l.P.length / 3; ni += l.I.length; } const A = new Uint16Array(nv * 4), T = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
    for (const l of L) { const g0 = this.quota(l.x, l.z), n = l.P.length / 3; for (let q = 0; q < n; q++) { const x = l.P[q * 3], z = l.P[q * 3 + 2], c = (v + q) * 4, vero = l.vere, g = vero ? this.quota(x, z) : g0; A[c] = cx16((x - this.x0) / Q); A[c + 1] = cx16((z - this.z0) / Q); A[c + 2] = (g + Y0) / QY; A[c + 3] = Math.max(0, (l.P[q * 3 + 1] - (vero ? g : 0)) / 0.05); const h = l.C[q]; T[c] = h >> 16; T[c + 1] = h >> 8 & 255; T[c + 2] = h & 255; } for (const k of l.I) I[i++] = v + k; v += n; this.nascondi((l.ids || []).filter((d) => this.indice(d) >= 0)); }
    if (this.mL) { this.mL.geometry.dispose(); this.scena.remove(this.mL); } const G = new THREE.BufferGeometry(); G.setAttribute('a', new THREE.BufferAttribute(A, 4)); G.setAttribute('t', new THREE.BufferAttribute(T, 4, true)); G.setIndex(new THREE.BufferAttribute(I, 1));
    const m = this.mL = new THREE.Mesh(G, this.mat.luoghi); m.name = 'mappa luoghi'; m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.renderOrder = 9; m.visible = nv > 0; this.scena.add(m); this.sporco = true;
  }
  * simboli(j, buf) {   // file del tool -> modelli
    const V = new Uint16Array(buf, 0, j.nv * 4), I = new Uint16Array(buf, j.nv * 8, j.ni), [qx, qh, h0] = j.q, L = []; this.simb = [];
    for (const l of j.luoghi) { let cima = 0; l.parti.forEach(([x, z, v0, nv, i0, ni, vere], k) => { const P = new Float32Array(nv * 3), C = new Array(nv); for (let q = 0; q < nv; q++) { const c = (v0 + q) * 4; P[q * 3] = this.x0 + V[c] * qx; P[q * 3 + 1] = V[c + 2] * qh - h0; P[q * 3 + 2] = this.z0 + V[c + 1] * qx; C[q] = j.colori[V[c + 3]]; if (!vere) cima = Math.max(cima, P[q * 3 + 1]); } L.push({ x, z, P, C, I: I.subarray(i0, i0 + ni), vere, ids: k ? [] : l.ids }); }); yield; this.simb.push({ n: l.n, t: l.t, x: l.x, z: l.z, h: cima }); }
    yield; this.metti(L);
  }
  // ---- percorso del navigatore: si riscrive solo quando cambia; quanto se n'è già fatto è un numero dello shader
  percorso(P, da = 0, a = null) {
    const N = this.leggera ? 2500 : 5000; if (!this.pr) { const U = new Uint16Array(N * 8), K = new Float32Array(N * 2), ib = new THREE.InstancedInterleavedBuffer(U, 8, 1), ik = new THREE.InstancedInterleavedBuffer(K, 2, 1); ib.setUsage(THREE.DynamicDrawUsage); ik.setUsage(THREE.DynamicDrawUsage); this.pr = { U, K, ib, ik, P: null, S: PERC.map((n, o) => this.strato(n, 18 + o, this.mat[n], { a: [ib, 4, 0], b: [ib, 4, 4], k: [ik, 2, 0] }, null, [[0, 1]], true)) }; for (const s of this.pr.S) { s.tutto.geometry.instanceCount = 0; s.fisso = true; } }
    const R = this.pr; for (const k of PERC) this.mat[k].uniforms.uDa.value = da; if (P === R.P && (a ? a.x : null) === R.ax) return; R.P = P; R.ax = a ? a.x : null; let n = 0;
    if (P && P.length >= 4) { let L = 0, y0 = this.quotaVia(P[0], P[1]); const metti = (x0, z0, x1, z1, y1, hw) => { const d = Math.hypot(x1 - x0, z1 - z0), c = n * 8, U = R.U; U[c] = cx16((x0 - this.x0) / Q); U[c + 1] = cx16((z0 - this.z0) / Q); U[c + 2] = cx16((x1 - this.x0) / Q); U[c + 3] = cx16((z1 - this.z0) / Q); U[c + 4] = (y0 + Y0) / QY; U[c + 5] = (y1 + Y0) / QY; U[c + 6] = hw * 20; U[c + 7] = 7; R.K[n * 2] = L; L += d; R.K[n * 2 + 1] = L; y0 = y1; n++; };
      const m = P.length / 2, salto = Math.max(1, Math.ceil(m / (N - 40))); for (let i = salto; i < m + salto - 1 && n < N - 40; i += salto) { const j = Math.min(i, m - 1), k = i - salto; if (Math.hypot(P[j * 2] - P[k * 2], P[j * 2 + 1] - P[k * 2 + 1]) > 0.05) metti(P[k * 2], P[k * 2 + 1], P[j * 2], P[j * 2 + 1], this.quotaVia(P[j * 2], P[j * 2 + 1]), 2.2); }
      if (a) { let x = P[P.length - 2], z = P[P.length - 1]; const D = Math.hypot(a.x - x, a.z - z), q = Math.min(30, Math.floor(D / 9)); for (let i = 0; i < q; i++) { const t0 = (i + 0.3) / q, t1 = (i + 0.7) / q, x0 = x + (a.x - x) * t0, z0 = z + (a.z - z) * t0, x1 = x + (a.x - x) * t1, z1 = z + (a.z - z) * t1; y0 = this.quota(x0, z0); metti(x0, z0, x1, z1, this.quota(x1, z1), 1); } } }
    for (const s of R.S) s.tutto.geometry.instanceCount = n; if (n) { R.ib.clearUpdateRanges(); R.ib.addUpdateRange(0, n * 8); R.ib.needsUpdate = true; R.ik.clearUpdateRanges(); R.ik.addUpdateRange(0, n * 2); R.ik.needsUpdate = true; } this.sporco = true;
  }
  // ---- disegno
  scegliPezzi(v, mini) {   // che cosa si disegna: tutto in un colpo da lontano, solo i pezzi in vista da vicino; quello che sarebbe meno di un pixel no
    const [x0, z0, x1, z1] = v.bb, m = 60, a = Math.max(0, Math.floor((x0 - m - this.x0) / CP)), b = Math.min(this.ncx - 1, Math.floor((x1 + m - this.x0) / CP)), c = Math.max(0, Math.floor((z0 - m - this.z0) / CP)), d = Math.min(this.ncz - 1, Math.floor((z1 + m + 60 - this.z0) / CP)), quanti = Math.max(0, b - a + 1) * Math.max(0, d - c + 1), tutto = quanti > this.ncx * this.ncz * 0.3, s = v.s, piatta = v.inc < 0.02;
    const si = this.si, li = v.lieve; si.orli = !li && s > (mini && !piatta ? 0.5 : piatta ? 0.2 : 0.32); si.ombre = !li && s > (mini ? 0.2 : 0.3) && (piatta || !mini); si.muri = !li && !piatta && s > (this.leggera ? 0.15 : 0.11); si.fianchi = !li && !piatta && s > 0.12; si.binari = s > 0.07; si.orloA = s > 0.16; si.orloB = s > 0.1; si.tetti = s > 0.055;
    for (const S of this.strati) { if (S.fisso) { S.tutto.visible = S.tutto.geometry.instanceCount > 0; continue; } const on = S.on && si[S.n] !== false; S.tutto.visible = on && tutto; for (let i = 0; i < S.pezzi.length; i++) { const p = S.pezzi[i]; if (p) { const h = i % this.ncx, k = (i - h) / this.ncx; p.visible = on && !tutto && h >= a && h <= b && k >= c && k <= d; } } }
    if (this.mL) this.mL.visible = s > 0.1;
  }
  prepVista(v, pxh, mini) {
    v.aggiorna(this); this.scegliPezzi(v, mini); const u = this.u; u.uVP.value.copy(v.VP); u.uE.value.set(v.e[0], v.e[1], v.e[2]); u.uK.value.set(v.uQ, v.uH, 1); u.uPx.value = 2 * Math.tan(FOV / 2) / pxh; u.uSp.value = Math.min(1, Math.max(0, (v.s - 0.35) * 2.5));
    const d = pxh / v.h, m = this.minimi.value, z = Math.min(1, Math.max(0, (v.s - 0.05) * 4)); if (mini) m.set(0.9, 2.1, 2.9, 3.3).multiplyScalar(d); else m.set(0.35 + 0.25 * z, 0.45 + 0.35 * z, 0.75 + 0.5 * z, 0.9 + 0.6 * z).multiplyScalar(d); for (const k of PERC) this.mat[k].uniforms.uMin.value.setScalar((mini ? 2.6 : 2.4) * d); this.mat.percB.uniforms.uQ.value.x = this.mat.percSB.uniforms.uQ.value.x = 1.6 * d;
    this.mat.orlo.uniforms.uQ.value.x = (mini ? 1 : 0.9) * d; this.mat.orlo.uniforms.cA.value.w = mini ? 0.62 : 0.34;  const pi = Math.max(0, 1 - v.inc * 5); this.mat.orli.uniforms.cA.value.w = 0.5 * Math.min(1, Math.max(pi * 0.8, (v.s - 0.3) * 2)); this.mat.ombre.uniforms.cA.value.w = 0.17 * Math.min(1, Math.max(pi, (v.s - 0.28) * 4));
    if (v.inc < 0.12) this.pr.S[0].tutto.visible = this.pr.S[1].tutto.visible = false;   // il percorso sta sopra a tutto; inclinando, dove passa dietro a palazzi e colline si vede lo stesso, intero ma più pallido
  }
  rendi(sc, dove, x, y, w, h, pulisci) {   // disegna senza lasciare tracce nello stato del renderer
    const R = this.R, ac = R.autoClear, c = this._c, sh = R.shadowMap.autoUpdate; R.getClearColor(c); const a = R.getClearAlpha(), rt = R.getRenderTarget(); R.shadowMap.autoUpdate = false; R.autoClear = false; R.setRenderTarget(dove);
    if (!dove) { R.getViewport(this._vp); R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); R.setScissorTest(true); }
    if (pulisci) this.pulita(NOTTE);
    const I = R.info.render, ca = I.calls, tr = I.triangles; R.render(sc, this.cam); if (sc === this.scena) { this.costo.calls = I.calls; this.costo.tri = I.triangles; } I.calls = ca; I.triangles = tr;   // i conti del gioco (modalità sviluppatore) restano quelli della città
    if (!dove) { R.setScissorTest(false); R.setViewport(this._vp); } R.setRenderTarget(rt); R.setClearColor(c, a); R.autoClear = ac; R.shadowMap.autoUpdate = sh;
  }
  pulita(n) { const g = this.R.getContext(), s = this.R.state.buffers; s.color.setMask(true); s.depth.setMask(true); s.color.setClear(n[0], n[1], n[2], 1, false); s.depth.setClear(1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); }
  tela(w, h, vecchia) { if (vecchia && vecchia.width === w && vecchia.height === h) return vecchia; if (vecchia) vecchia.dispose(); return new THREE.WebGLRenderTarget(w, h, { samples: 4, depthBuffer: true, resolveDepthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
  // mappa grande sulla tela del gioco, nel rettangolo (x, y, v.w, v.h) in pixel CSS dall'alto a sinistra
  disegna(v, x = 0, y = 0) {
    const R = this.R, pr = R.getPixelRatio(), H = R.domElement.height / pr; this.prepVista(v, v.h * pr, false);
    if (R.getContext().getContextAttributes().antialias) this.rendi(this.scena, null, x, H - y - v.h, v.w, v.h, true);
    else { const t = this.stato.big = this.tela(Math.round(v.w * pr), Math.round(v.h * pr), this.stato.big); this.rendi(this.scena, t, 0, 0, 0, 0, true); this.riporta(t, x, y, v.w, v.h, 0); }   // qualità bassa: la tela del gioco non smussa i bordi, la mappa sì
    this.sporco = false;
  }
  riporta(t, x, y, w, h, tondo, luce = 1) { const R = this.R, pr = R.getPixelRatio(), H = R.domElement.height / pr, u = this.disco.material.uniforms; u.tM.value = t.texture; u.uTondo.value = tondo; u.uLuce.value = luce; u.uR.value.set(0, 0, 1, 1); this.rendi(this.scD, null, x, H - y - h, w, h, false); }
  // una veduta ferma dentro una tela 2D (menu di pausa): passa da una telina e dalla tela del gioco, che al fotogramma dopo si ridisegna per conto suo
  veduta(v, c, d) {
    const R = this.R, E = R.domElement, pr = R.getPixelRatio(), W = Math.min(E.width, Math.round(v.w * d)), H = Math.min(E.height, Math.round(v.h * d)), t = this.tela(W, H), sp = this.sporco; this.prepVista(v, H, false); this.rendi(this.scena, t, 0, 0, 0, 0, true); this.riporta(t, 0, 0, W / pr, H / pr, 0); c.drawImage(E, 0, 0, W, H, 0, 0, v.w, v.h); t.dispose(); this.sporco = sp;
  }
  // minimappa tonda: nella sua telina, solo quando serve; sullo schermo la porta riporta()
  mini(v, d, ridisegna = true) {
    const px = Math.min(v.lieve ? 240 : this.leggera ? 320 : 480, Math.round(d * Math.min(2, window.devicePixelRatio || 1))), S = this.stato; if (!S.rt || S.rt.width !== px) { S.rt = this.tela(px, px, S.rt); ridisegna = true; }
    if (ridisegna) { v.w = v.h = d; this.prepVista(v, px, true); this.rendi(this.scena, S.rt, 0, 0, 0, 0, true); }
  }
  libera() { if (this.stato.big) { this.stato.big.dispose(); this.stato.big = null; } }
  memoria() { let t = 0, v = 0; const vis = new Set(); for (const k of ['tA', 'tB', 'tC']) { const i = this.tr[k].value && this.tr[k].value.image; if (i) t += i.width * i.height * 4 * 1.33; } for (const s of [this.stato.rt, this.stato.big]) if (s) t += s.width * s.height * (4 + 4 * 8); this.scena.traverse((o) => { if (!o.geometry) return; for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) { if (!a) continue; const b = a.data || a; if (!vis.has(b)) { vis.add(b); v += b.array.byteLength; } } }); return { trame: Math.round(t), vettori: v }; }
  // ---- nomi delle vie, sul contesto 2D della mappa: seguono la strada, non si coprono, si ripetono solo lontano. Inclinando si scrivono dove la strada
  // è scoperta, non sui tetti. Torna vero se per qualche via i conti non sono ancora fatti (due millesimi di secondo per volta): va richiamata
  scritte(c, v, { occupato = [] } = {}) {
    if (!this.VR || v.s < 0.5) return false; const [x0, z0, x1, z1] = v.bb, st = this.vst || (this.vst = new Uint32Array(this.VR.length)), n = this.vn = (this.vn || 0) + 1, L = [], s = v.s, min = s < 0.8 ? 7 : s < 1.2 ? 6 : 3, coperta = v.uH > 0.02, T0 = performance.now(); let manca = false;
    for (let gi = Math.floor(x0 / 400); gi <= Math.floor(x1 / 400); gi++) for (let gj = Math.floor(z0 / 400); gj <= Math.floor(z1 / 400); gj++) for (const i of this.VG.get(gi * 4096 + gj) || []) if (st[i] !== n) { st[i] = n; const r = this.VR[i]; if (r.n && r.r >= min && !r.tun && r.L * s > 60) L.push(r); }
    L.sort((a, b) => b.r - a.r || b.L - a.L); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const posti = occupato.map((r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2, (r[3] - r[1]) / 2]), visti = new Map(), A = [0, 0, 0], B = [0, 0, 0], tw = this.tw || (this.tw = new Map());
    for (const r of L) {
      const D = r.D || (r.D = this.dritto(r)), N = D.n - 1, g = r.r > 6 ? 13 : 12; v.aSchermo(D.X[0], D.Z[0], A); v.aSchermo(D.X[N], D.Z[N], B); if (Math.max(A[0], B[0]) < 0 || Math.min(A[0], B[0]) > v.w || Math.max(A[1], B[1]) < 0 || Math.min(A[1], B[1]) > v.h) continue;
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]); let w = tw.get(r.n + g); if (!w) { c.font = `600 ${g}px "GT Cifre",system-ui,sans-serif`; w = c.measureText(r.n).width; tw.set(r.n + g, w); } if (l < w + 14) continue;
      let k = 0.5; const m = (w + 8) / l / 2; if (coperta) { k = this.scoperto(D, v, m, performance.now() - T0 < 2); if (k === -2) manca = true; if (k < 0) continue; }   // m: mezza scritta, in parti del tratto
      this.lungo(D, k - m, v, A); this.lungo(D, k + m, v, B); const x = (A[0] + B[0]) / 2, y = (A[1] + B[1]) / 2; if (x < 20 || y < 20 || x > v.w - 20 || y > v.h - 20) continue; const p = visti.get(r.n); if (p && p.some((q) => Math.hypot(q[0] - x, q[1] - y) < 420)) continue;
      let a = Math.atan2(B[1] - A[1], B[0] - A[0]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; const ex = Math.abs(Math.cos(a)) * w / 2 + 8, ey = Math.abs(Math.sin(a)) * w / 2 + 8; if (posti.some((q) => Math.abs(q[0] - x) < q[2] + ex && Math.abs(q[1] - y) < q[3] + ey)) continue; posti.push([x, y, ex, ey]); if (p) p.push([x, y]); else visti.set(r.n, [[x, y]]);
      c.save(); c.translate(x, y); c.rotate(a); c.font = `600 ${g}px "GT Cifre",system-ui,sans-serif`; c.lineWidth = 3; c.strokeStyle = 'rgba(244,246,251,.9)'; c.strokeText(r.n, 0, 0.5); c.fillStyle = '#4a5672'; c.fillText(r.n, 0, 0.5); c.restore();
    }
    c.restore(); return manca;
  }
  // il tratto più lungo quasi dritto di una via, a passi uguali: { n, X, Z, H, k }
  dritto(r) {
    const X = r.X, Z = r.Z, vai = (j) => Math.atan2(Z[j] - Z[j - 1], X[j] - X[j - 1]); let bl = 0, a = 0, b = 1, i = 0;
    while (i < X.length - 1) { const a0 = vai(i + 1); let j = i + 1, l = 0; for (; j < X.length; j++) { const q = vai(j) - a0; if (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > 0.3) break; l += Math.hypot(X[j] - X[j - 1], Z[j] - Z[j - 1]); } if (l > bl) { bl = l; a = i; b = j - 1; } i = Math.max(i + 1, j - 1); }
    const n = Math.max(3, Math.min(48, Math.ceil(bl / 6) + 1)), D = { n, X: new Float32Array(n), Z: new Float32Array(n), H: null, k: -1 }; let q = a + 1, s0 = 0;
    for (let e = 0; e < n; e++) { const s = bl * e / (n - 1); let d = Math.hypot(X[q] - X[q - 1], Z[q] - Z[q - 1]); while (q < b && s0 + d < s) { s0 += d; q++; d = Math.hypot(X[q] - X[q - 1], Z[q] - Z[q - 1]); } const t = Math.min(1, (s - s0) / (d || 1)); D.X[e] = X[q - 1] + (X[q] - X[q - 1]) * t; D.Z[e] = Z[q - 1] + (Z[q] - Z[q - 1]) * t; }
    return D;
  }
  lungo(D, k, v, o) { const e = Math.max(0, Math.min(1, k)) * (D.n - 1), i = Math.min(D.n - 2, e | 0), f = e - i; return v.aSchermo(D.X[i] + (D.X[i + 1] - D.X[i]) * f, D.Z[i] + (D.Z[i + 1] - D.Z[i]) * f, o); }
  // quanto sono alti i palazzi visti da ogni punto della via guardando verso chi osserva, nella direzione q del ventaglio (0 è il sud): la pendenza più ripida.
  // Non dipende da dove si è né dall'ingrandimento: si calcola una volta sola per via e direzione, e trascinando la mappa le scritte non ballano
  orizzonte(D, q) {
    const B = this.B, H = D.H[q] = new Float32Array(D.n), sx = Math.sin(q * AZ), sz = Math.cos(q * AZ);
    for (let e = 0; e < D.n; e++) { const x = D.X[e], z = D.Z[e], y = this.quota(x, z); let h = 0; for (let d = 2.5; d < 110 && h * d < 80; d += 3.5) { const i = this.dentro(x + sx * d, z + sz * d); if (i >= 0) { const p = (KT * (B.g[i] - y) + B.h[i]) / d; if (p > h) h = p; } } H[e] = h; }
    return H;
  }
  // dove scrivere il nome (0…1 lungo il tratto): il punto più scoperto, a parità quello più in mezzo; -1 se la strada è tutta dietro ai palazzi, -2 se manca ancora il conto e non c'è tempo per farlo.
  // Chi ha già un posto ci resta finché si legge
  scoperto(D, v, m, tempo) {
    const n = D.n, i = n >> 1, dx = v.e[0] - D.X[i], dz = v.e[2] - D.Z[i], p = (v.e[1] - v.uQ * this.quota(D.X[i], D.Z[i])) / Math.max(1, Math.hypot(dx, dz)) / v.uH, a = (Math.atan2(dx, dz) / AZ + 15) % 15, q = Math.floor(a) % 15, f = a - Math.floor(a), T = D.H || (D.H = []);
    if (!tempo && (!T[q] || !T[(q + 1) % 15])) return -2; const A = T[q] || this.orizzonte(D, q), B = T[(q + 1) % 15] || this.orizzonte(D, (q + 1) % 15);
    const S = SOMMA; S[0] = 0; for (let e = 0; e < n; e++) S[e + 1] = S[e] + (A[e] * (1 - f) + B[e] * f > p ? 1 : 0); const parte = (k) => { const a = Math.max(0, Math.round((k - m) * (n - 1))), b = Math.min(n - 1, Math.round((k + m) * (n - 1))); return (S[b + 1] - S[a]) / (b - a + 1); };
    if (D.k >= m && D.k <= 1 - m && parte(D.k) <= 0.3) return D.k; let best = -1, bc = 0.2; for (let e = 0; e <= 10; e++) { const k = 0.5 + (e & 1 ? 1 : -1) * Math.ceil(e / 2) / 5 * (0.5 - m), c = parte(k); if (c < bc - 0.01 || (best < 0 && c <= bc)) { bc = c; best = k; } } return (D.k = best);
  }
}
function segm(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); }
