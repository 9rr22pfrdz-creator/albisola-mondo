// Muri rilevati (gt81): facciate vere, palazzo per palazzo. Le misure lette sulle fotografie (tools/rilievo/facciate.json) arrivano nei dati
// del riquadro con tools/muri.py, in b.fa: qui diventano una mesh in più per riquadro, solo dove ce ne sono.
//  - per ogni lato una striscia verticale per colonna di finestre, tagliata agli estremi dei balconi, e una per ogni elemento del piano terra: i codici
//    dei piani (che cosa c'è a quel piano) stanno in un attributo, cinque bit per piano, tre piani per componente, e lo shader sceglie la cella dal piano;
//  - ogni apertura è rientrata nel muro: lo shader segue lo sguardo fino al fondo del vano, quindi spallette, architrave e davanzale si vedono di lato come
//    dal vero e l'ombra del sole ci cade dentro, senza un triangolo in più;
//  - da lontano i balconi sono disegnati; da vicino (U.uBalR) ci sono quelli veri, con tende, condizionatori, pluviali e davanzali (dettagli, chiamata da
//    js/facciate.js con lo stesso posto in memoria e lo stesso tempo a fotogramma degli altri);
//  - i segni /*R…*/ nello shader sono i punti dove js/rilievo.js infila i materiali veri: spenti, non c'è niente da pagare.
// b.fa = { m: [muro, materiale, terra, materiale, sporco], t altezza del terreno (cm), p piani, r lato dove t è stata misurata, k tinta delle cornici o 0,
//   f tinta dei marcapiani o 0, v tinta del muro sotto le finestre, z 1 se vince sul luogo simbolo, l: { lato: { c: [[centro, larghezza, 'lettere', tinta, tinta di lamelle, verande, scale e porte se è diversa]], b: [[dal piano, al piano, s0, s1,
//   sporgenza, ringhiera, soletta, ferro]], g: [[tipo, s0, s1, altezza, tinta, soglia]], x: [[che cosa, …]], m: muro suo,
//   a 1 se la cima misurata comprende il parapetto (b.y1 sta 70 cm sotto),
//   j: [sbalzo dei piani alti sul terreno, di quanto si allunga o si accorcia ai due capi per incontrare il lato vicino, 1 se lì si vede il fianco (due volte), piano da cui comincia] } } }
// misure in centimetri, tinte come interi, -1 = nessuna
import * as THREE from 'three';
import { conSpigoli, orlo, attributoOrlo } from './spigoli.js?v=gt102';
import { GLSL as FGLSL, TINTA, U as FU } from './facciate.js?v=gt102';
import { planMuri } from './signs.js?v=gt102';

const LETTERE = '.fFpPvVbslgcaAod', CV = 9, AP = [   // per lettera: davanzale e architrave (metri dal pavimento, per un piano di 3,05), profondità del vano, prima casella dell'atlante
  [0, 0, 0, 0], [1.08, 2.48, 0.2, 0], [0.18, 2.5, 0.2, 4], [1.08, 2.48, 0.2, 0], [0.18, 2.5, 0.2, 4], [1.08, 2.48, 0.17, 0], [0.18, 2.55, 0.17, 4], [1.5, 2.35, 0.17, 23],
  [0, 3.05, 0.1, 10], [0.18, 2.75, 0.03, 11], [0.32, 2.75, 0.12, 27], [0.3, 2.7, 0.16, -1], [1, 2.75, 0.2, 24], [0.18, 2.85, 0.2, 25], [1.3, 2.2, 0.16, 26], [0.18, 2.35, 0.1, 17]];
export const TERRA = ['muro', 'portone', 'androne', 'porta', 'vetrina', 'serranda', 'basculante', 'garage', 'finestra', 'grata', 'vetrata', 'passaggio'];
const VANO = [0, 0.26, 0.3, 0.16, 0.14, 0.14, 0.12, 0.14, 0.2, 0.2, 0.12, 3], VETRINA = 4, VETRATA = 10;   // profondità per tipo
const cl = (c) => [Math.pow(((c >> 16) & 255) / 255, 2.2), Math.pow(((c >> 8) & 255) / 255, 2.2), Math.pow((c & 255) / 255, 2.2)];
const FERRO = [0x2b2c2e, 0x5b4030, 0x2f4a3a, 0x7d7f80, 0xa87642, 0xb9bcba, 0x8fb4c9, 0xe9e8e2].map(cl);   // dalla quinta in poi, sul vetro, sono lastre opaline
const f1 = (x) => (Number.isInteger(x) ? x + '.0' : String(x));
const caso = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- lo shader
const PARS = `
  uniform sampler2D tMu, tMm, tAtlas, tTint, tNoise; uniform float uWin, uShop;
  varying vec4 vA, vB, vC, vD; varying vec3 vCw, vCg, vCs, vCn;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }${FGLSL}${TINTA}
  const vec4 MAP[16] = vec4[16](${AP.map((a) => `vec4(${a.map(f1).join(',')})`).join(',')});
  const float MVA[12] = float[12](${VANO.map(f1).join(',')});
  float mCod(float j) { if (j < -0.5 || j > 8.5) return 0.0; int k = int(j / 3.0 + 0.01); float v = floor(vC[k] + 0.5), e = j - 3.0 * float(k); return mod(floor(v / (e < 0.5 ? 1.0 : e < 1.5 ? 32.0 : 1024.0) + 0.0001), 32.0); }
  vec3 m555(float n) { vec3 t = vec3(mod(n, 32.0), mod(floor(n / 32.0), 32.0), floor(n / 1024.0)) / 31.0; return t * t; }
  const vec3 FERRI[8] = vec3[8](${FERRO.map((c) => `vec3(${c.map((v) => f1(+v.toFixed(4))).join(',')})`).join(',')});
  bool mBit(float j) { return j > -0.5 && j < 8.5 && mod(floor(floor(vD.x + 0.5) / exp2(j) + 0.0001), 2.0) > 0.5; }
  float mBox(vec2 p, vec2 a, vec2 b, vec2 w) { vec2 q = smoothstep(a - w, a + w, p) * (1.0 - smoothstep(b - w, b + w, p)); return q.x * q.y; }
  // distanza dal bordo del vano (negativa dentro): rettangolo, arco, oblò
  float mVano(vec2 p, vec2 a, vec2 b, float forma) {
    vec2 m = (a + b) * 0.5, h = (b - a) * 0.5; if (forma > 1.5) return length((p - m) / h) * min(h.x, h.y) - min(h.x, h.y);
    float y = b.y - h.x; if (forma > 0.5 && p.y > y) return length(p - vec2(m.x, y)) - h.x; vec2 q = abs(p - m) - h; return max(q.x, q.y);
  }
  vec2 mUv(float n, vec2 u) { return vec2((mod(n, 4.0) + clamp(u.x, 0.0, 1.0) * 0.984 + 0.008) * 0.25, 1.0 - (floor(n * 0.25) + 0.992 - clamp(u.y, 0.0, 1.0) * 0.984) * 0.125); }
  vec3 mCasella(float n, vec2 u, vec2 dx, vec2 dy, out vec3 m) { vec2 uv = mUv(n, u), k = vec2(0.25, 0.125); m = textureGrad(tMm, uv, dx * k, dy * k).rgb; return textureGrad(tMu, uv, dx * k, dy * k).rgb; }
  // il muro nudo: intonaco, lastre (js/facciate.js), piastrelle, cemento, graffiato; p in metri, px metri per pixel
  vec3 mMuro(vec3 c, float mat, vec2 p, float px, float n) {   // n: la trama larga, già letta
    float v = 1.0 - smoothstep(0.004, 0.03, px); n -= 0.215;
    if (mat > 0.5 && mat < 1.5) {   // travertino: lastre di 60 x 40 sfalsate, giunto di tre millimetri, venature leggere distese
      vec2 l = vec2(0.6, 0.4), q = p / l; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q), f = fract(q), e = min(f, 1.0 - f) * l; float w = px / 0.4, k = 1.0 - smoothstep(0.25, 0.8, w), t = h21(id * 0.37 + 0.11), z = texture2D(tNoise, vec2(p.x * 0.14 + t * 7.0, p.y * 1.35 + t)).r - 0.215, u = v > 0.0 ? texture2D(tNoise, vec2(p.x * 0.5 + t, p.y * 4.0 + 3.0 * t)).r - 0.215 : 0.0;
      return c * (1.0 + k * (0.09 * (t - 0.5) + 0.42 * z + 0.3 * u * v) + 0.3 * n) * (1.0 - 0.3 * k * (1.0 - smoothstep(0.0015, 0.0025 + px, min(e.x, e.y))) * min(1.0, 0.006 / px + 0.35)); }
    if (mat > 0.5 && mat < 5.5) return facLastre(c, mat, p / vec2(3.3, 3.2), tNoise) * (1.0 + 0.3 * n);
    c *= 1.0 + 0.45 * n; if (v > 0.0) c *= 1.0 + 0.5 * v * (texture2D(tNoise, p * 0.9 + n).r - 0.215); if (mat < 0.5) return c;
    if (mat < 6.5) { vec2 l = vec2(0.2, 0.1), q = p / l; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q), w = fwidth(p) / l, e = min(f, 1.0 - f) * l; float k = 1.0 - smoothstep(0.3, 0.9, max(w.x, w.y)); return c * mix(1.0, (0.9 + 0.2 * h21(floor(q) * 0.31 + 0.7)) * (1.0 - 0.38 * (1.0 - smoothstep(0.003, 0.005 + px, min(e.x, e.y)))), k); }
    if (mat > 8.5) { vec2 l = vec2(0.045, 0.19), q = p / l; q.y += h21(vec2(floor(q.x) * 0.37, 0.4)); vec2 f = fract(q), e = min(f, 1.0 - f) * l; float k = 1.0 - smoothstep(0.35, 1.1, px / l.x), t = h21(floor(q) * 0.29 + 0.13); return mix(mix(c, vec3(0.68, 0.6, 0.54), 0.42), mix(c * (0.75 + 0.5 * fract(t * 7.0)), vec3(0.72, 0.64, 0.58), step(0.58, t)) * (1.0 - 0.3 * (1.0 - smoothstep(0.001, 0.003 + px, min(e.x, e.y)))), k) * (1.0 + 0.3 * n); }
    if (mat < 7.5) { vec2 q = p / vec2(2.4, 1.2), f = fract(q), e = min(f, 1.0 - f) * vec2(2.4, 1.2); float k = 1.0 - smoothstep(0.3, 0.8, px / 0.4), t = texture2D(tNoise, p * vec2(0.23, 0.31) + 0.5).r - 0.215; return c * (1.0 + 0.5 * t + 0.07 * k * (h21(floor(q) * 0.17 + 0.3) - 0.5)) * (1.0 - 0.2 * k * (1.0 - smoothstep(0.004, 0.006 + px, min(e.x, e.y))) * min(1.0, 0.01 / px + 0.3)); }
    float r = texture2D(tNoise, p * vec2(1.7, 0.23)).r - 0.215, t = texture2D(tNoise, p * vec2(3.1, 0.6) + 0.37).r - 0.215; return c * (1.0 + (1.1 * r + 0.9 * t) * (1.0 - smoothstep(0.008, 0.05, px)));
  }`;
// col: colore; mMu quanto è muro nudo, mVe quanto è vetro
const CORPO = `
  vec3 nGlow = vec3(0.0), col; float mMu = 1.0, mVe = 0.0;/*R0*/
  { float fB = floor(vB.w + 0.5), zD = floor(vD.z + 0.5), verso = mod(fB, 2.0) * 2.0 - 1.0, k0 = mod(floor(fB / 4.0), 4.0) * 9.0, spo = mod(floor(fB / 32.0), 4.0), seme = mod(zD, 1024.0), px;
    bool alto = mod(floor(fB / 2.0), 2.0) > 0.5, corn = mod(floor(fB / 16.0), 2.0) > 0.5;
    vec2 P = vA.xy, dx = dFdx(P), dy = dFdy(P), aa = (abs(dx) + abs(dy)) * 0.5 + 0.0005; px = max(aa.x, aa.y) * 2.0; float fh = vB.x, cima = vB.y, piede = vB.z, w = vA.w, dist = length(vViewPosition), mat = alto ? floor(fB / 128.0) : floor(zD / 1024.0);
    // sguardo e sole nel piano del muro: di quanto ci si sposta (lungo il lato, in su) per ogni metro di profondità
    vec3 nv = normalize(vNormal), vv = normalize(vViewPosition), su = viewMatrix[1].xyz, ds = cross(su, nv) * verso;
    vec2 pv = vec2(dot(vv, ds), dot(vv, su)) / max(dot(vv, nv), 0.14), ps = vec2(0.0); float sole = 0.0;
    #if NUM_DIR_LIGHTS > 0
    { vec3 l = directionalLights[0].direction; float z = dot(l, nv); sole = smoothstep(0.02, 0.12, z); ps = clamp(vec2(dot(l, ds), dot(l, su)) / max(z, 0.1), -4.0, 4.0); }
    #endif
    vec3 muro = alto ? vCw : vCg; float nz = texture2D(tNoise, P * vec2(0.13, 0.19)).r;
    float zW = floor(vD.w + 0.5); if (zW > 0.5 && zW < 1.5) { col = vCw * (0.93 + 0.32 * nz); mat = 0.0;   // lesene e marcapiani
        if (vC.x > 1.5) { vec2 f = fract(P / 0.2), e = min(f, 1.0 - f) * 0.2; float t = h21(floor(P / 0.2) * 0.37 + 0.2); col = mix(vec3(0.40, 0.48, 0.46) * (0.85 + 0.3 * t), vec3(0.62, 0.61, 0.56), 1.0 - smoothstep(0.004, 0.007 + px, min(e.x, e.y))); mMu = 0.3; nGlow = vec3(1.0, 0.8, 0.52) * step(h21(vec2(seme * 0.01, floor(P.y / fh) * 0.61)), uWin) * 0.14; }   // vetrocemento
      else if (vC.x > 0.5) { float h = h21(vec2(floor(P.x / 0.95) * 0.37 + seme * 0.01, floor(P.y / fh + 0.02) * 0.61)), s = clamp(dot(vv, nv), 0.0, 1.0), fr = 0.06 + 0.8 * pow(1.0 - s, 4.0), up = dot(reflect(-vv, nv), su) + 0.12 * (h - 0.5); vec3 d = h > 0.55 ? vec3(0.34, 0.32, 0.28) * (0.75 + 0.25 * sin(P.x * 60.0)) : vec3(0.035, 0.04, 0.042); col = mix(d, mix(vec3(0.17, 0.16, 0.15), vec3(0.5, 0.62, 0.74), smoothstep(-0.05, 0.45, up)), fr); mMu = 0.0; mVe = 1.0; nGlow = vec3(1.0, 0.76, 0.46) * step(h21(vec2(h, 2.7)), uWin) * (h > 0.55 ? 0.3 : 0.12); }   // vetri delle verande: tende dietro qualche lastra, il cielo di sbieco
    }
    else {
      muro = col = mMuro(muro, mat, P, px, nz);
      col *= mix(0.8, 1.0, smoothstep(-0.4, 1.6, P.y - piede)) * mix(1.0, 0.8, smoothstep(cima - 0.9, cima, P.y));
      float fl = 0.0, y = P.y, tipo = 0.0, casella = -1.0, dep = 0.0, forma = 0.0, st = h21(vec2(floor(vA.z * 7.0 + 0.5) * 0.37 + seme * 0.013, seme * 0.029 + 1.3)), cod = 0.0, k = fh / 3.05, hb = 0.0;
      vec2 a = vec2(-w * 0.5, 0.0), b = vec2(w * 0.5, 0.0); bool vuoto = true, ante = true;
      if (alto) {
        fl = floor(P.y / fh + 0.0001); y = P.y - fl * fh; cod = mCod(fl - k0); if (cod > 15.5) { cod -= 16.0; ante = false; } hb = h21(vec2(floor(vA.z * 10.0 + 0.5) * 0.171 + seme * 0.31, fl * 3.17 + seme * 0.07));
        if (cod > 0.5 && P.y < cima && P.y > -0.02) {
          vec4 m = MAP[int(cod + 0.5)]; vuoto = false; a.y = m.x * k; b.y = m.y * k; dep = m.z; casella = m.w; forma = cod > 11.5 && cod < 13.5 ? 1.0 : cod > 13.5 && cod < 14.5 ? 2.0 : 0.0; if (forma > 1.5) { a.y = 1.75 * k - w * 0.5; b.y = a.y + w; }
          if (cod == 8.0) { a.y = mod(mCod(fl - k0 - 1.0), 16.0) == 8.0 ? -0.05 : 0.35; b.y = mod(mCod(fl - k0 + 1.0), 16.0) == 8.0 ? fh + 0.05 : fh - 0.45; }
          else if (casella < 7.5 && casella > -0.5) casella += floor(hb * 3.999);
        }
      } else if (w > 0.05 && vC.x > 0.5) {
        y = P.y - piede; tipo = floor(vC.x + 0.5); if (tipo > 15.5) tipo -= 16.0; vuoto = false; a.y = vC.w * 0.01; b.y = vC.y * 0.01; dep = MVA[int(tipo + 0.5)]; casella = floor(vC.z + 0.5);
      }
      vec2 p = vec2(P.x - vA.z, y); vec3 chiaro = corn ? vCn : vec3(0.72, 0.68, 0.59);
      if (!vuoto) {
        float D = mVano(p, a, b, forma), cop = 1.0 - smoothstep(-aa.x, aa.x, D), sta = h21(vec2(hb * 7.3, hb + 0.9)), chiusa = 0.0; bool davanzale = a.y > 0.6 && forma < 1.5 && cod != 10.0 && cod != 11.0 && cod != 8.0, pers = cod > 2.5 && cod < 4.5, tap = cod > 0.5 && cod < 2.5;
        if (pers && sta < (ante ? 0.45 : 0.8)) chiusa = 1.0;
        if (zW > 1.5 && davanzale && alto && abs(p.x) < b.x + aa.x && y < a.y) { vec3 t = m555(zW - 2.0); float c = mBox(p, vec2(-b.x, 0.13), vec2(b.x, a.y), aa); col = mix(col, t * (0.9 + 0.45 * nz) * mix(0.9, 1.0, smoothstep(-0.01, 0.02 + px, min(b.x - abs(p.x), p.y - 0.13))), c); }   // sotto la finestra, una tinta sua
        // ---- attorno al vano: colature, cornice, ombre portate, davanzale, ante aperte sul muro
        if (D > -px) {
          if (spo > 0.5 && a.y > 0.6 && p.y < a.y && p.y > a.y - 1.1 && abs(p.x) < b.x + 0.16) { float r = texture2D(tNoise, vec2(P.x * 1.9, P.y * 0.07 + seme * 0.1)).r; col *= 1.0 - 0.13 * spo * smoothstep(0.21, 0.36, r) * smoothstep(b.x + 0.16, b.x - 0.02, abs(p.x)) * smoothstep(a.y - 1.1, a.y - 0.1, p.y) * step(p.y, a.y); }
          if (corn) { float c = 1.0 - smoothstep(0.12 - aa.x, 0.12 + aa.x, D); c *= step(a.y - 0.001, p.y); col *= 1.0 - 0.35 * sole * (1.0 - c) * step(mVano(p + ps * 0.03, a, b, forma), 0.12) * step(a.y, p.y); col = mix(col, chiaro * (0.95 + 0.2 * nz) * (D > 0.1 ? 0.9 : 1.0), c); mMu *= 1.0 - c; }
          if (davanzale) { float s = b.x + (corn ? 0.17 : 0.08); vec2 A = vec2(-s, a.y - 0.055), B = vec2(s, a.y), q = p + pv * 0.05;
            float d = clamp((A.y - p.y) / max(ps.y, 0.05), 0.0, 0.06); col *= 1.0 - 0.42 * max(sole * mBox(vec2(p.x + ps.x * d, p.y), vec2(A.x, A.y - 0.06 * max(ps.y, 0.0)), B, vec2(0.012)), 0.6 * mBox(p, vec2(-s, a.y - 0.13), vec2(s, a.y - 0.03), vec2(0.03))); float c = mBox(q, A, B, aa); col = mix(col, chiaro * (0.9 + 0.35 * nz) * (q.y > a.y - 0.012 ? 1.12 : 0.86), c); mMu *= 1.0 - c; }
          if (pers && ante && chiusa < 0.5) for (int i = 0; i < 2; i++) {
            float s = i == 0 ? -1.0 : 1.0; if (sta > 0.82 && (hb > 0.5) == (i == 0)) continue; vec2 A = vec2(b.x + 0.03, a.y - 0.02), B = vec2(b.x + 0.03 + w * 0.5, b.y + 0.02), q = (p + pv * 0.045) * vec2(s, 1.0), so = (p + ps * 0.05) * vec2(s, 1.0);
            float c = mBox(q, A, B, aa); col *= 1.0 - 0.45 * (1.0 - c) * max(sole * mBox(so, A, B, vec2(0.015)), 0.5 * mBox(q, A - vec2(0.03, 0.05), B + vec2(0.03, 0.0), vec2(0.04)));
            if (c > 0.0) { vec3 m; vec2 e = 1.0 / (B - A), u = (q - A) * e; vec3 t = mCasella(9.0, u, dx * e, dy * e, m); col = mix(col, vCs * (0.1 + 1.55 * t.r), c); mMu *= 1.0 - c;/*R1*/ }
          }
        }
        // ---- dentro il vano
        if (cop > 0.0) {
          vec3 el, m = vec3(0.0), tin = alto && (cod == 15.0 || cod > 7.5 && cod < 10.5) ? vCg : vCs; if (chiusa > 0.5) { dep = 0.07; casella = 8.0; }
          vec2 q = p - pv * dep, e = 1.0 / (b - a), u = (q - a) * e, gx = dx * e, gy = dy * e; float Dq = mVano(q, a, b, forma), fondo = 1.0 - smoothstep(-aa.x, aa.x, Dq), bordo = min(0.0, Dq);
          if (alto && casella < -0.5) el = muro * 0.86;   // nicchia cieca
          else if (casella > 31.5) {   // vetrine dell'atlante di sempre (js/signs.js sceglie la casella)
            float n = casella - 32.0, r = floor(n / 8.0); vec2 cu = vec2(0.035 + 0.93 * clamp(u.x, 0.0, 1.0), 0.005 + 0.755 * clamp(u.y, 0.0, 1.0)), uv = vec2((n - r * 8.0 + cu.x) / 8.0, 1.0 - (r + 1.0 - cu.y) / 16.0), ex = gx * vec2(0.116, 0.0472), ey = gy * vec2(0.116, 0.0472);
            vec4 t = textureGrad(tAtlas, uv, ex, ey); float tm = textureGrad(tTint, uv, ex, ey).r; m = vec3(tm, t.a * (1.0 - tm) * (1.0 - smoothstep(0.08, 0.22, dot(t.rgb, vec3(0.3, 0.5, 0.2)))) * smoothstep(0.002, 0.012, t.b - t.r), 0.0);
            el = mix(vCs * 0.55, mix(t.rgb, vCs * (0.35 + 1.1 * t.r), tm), t.a); float acc = step(h21(vec2(vA.z * 0.23 + seme, 1.7)), uShop), sat = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b)); nGlow = (vec3(1.0, 0.86, 0.62) * m.g * 0.55 + t.rgb * t.a * (1.0 - tm) * smoothstep(0.19, 0.32, sat) * 0.8) * acc * fondo;
          } else if (tipo > 10.5) { el = muro * 0.09; bordo = -1.0; }   // passaggio: un andito buio
          else {
            if (cod == 8.0) u.y = q.y / fh; if (tipo == 8.0) casella = floor(st * 3.999);
            el = mCasella(casella, u, gx, gy, m); el = mix(el, tin * (0.03 + 1.6 * el.g), m.r); if (vC.x > 15.5 && !alto) el = mix(el, vCs * dot(el, vec3(0.3, 0.6, 0.1)) * (casella < 12.5 ? 9.0 : casella < 13.5 ? 14.0 : casella < 14.5 ? 3.0 : 17.0), 1.0 - m.g);
            float acc, forza = 0.5; vec3 wc = tintaCasa(h21(vec2(hb * 3.1, hb)));
            if (alto) { acc = step(cod == 8.0 ? h21(vec2(vA.z + seme, 3.0)) * 0.8 : h21(vec2(hb * 5.7, fl + seme * 0.1)), uWin); if (cod == 8.0) wc = vec3(1.0, 0.86, 0.6); }
            else if (tipo == 4.0 || tipo == 10.0) { acc = step(h21(vec2(vA.z * 0.23 + seme, 1.7)), uShop); wc = vec3(1.0, 0.86, 0.62); forza = 0.4; } else if (tipo == 2.0) { acc = step(0.001, uWin); wc = vec3(1.0, 0.84, 0.58); forza = 0.3; } else acc = step(st, uWin) * step(7.5, tipo);
            nGlow = wc * m.g * acc * forza * (0.3 + 2.2 * dot(el, vec3(0.3, 0.6, 0.1))) * fondo;
          }
          if (cod == 8.0) el = mix(el, vec3(0.27, 0.32, 0.31), m.g * 0.55);   // le vetrate delle scale di giorno sono chiare
          /*R2*/
          // vetri: il cielo e le case di fronte, più forti di sbieco, ogni lastra un filo storta
          if (m.g > 0.01) { float s = clamp(dot(vv, nv), 0.0, 1.0), fr = 0.05 + 0.8 * pow(1.0 - s, 4.0), up = dot(reflect(-vv, nv), su) + 0.1 * (h21(vec2(hb + st, floor(u.x * 2.0))) - 0.5); mVe = m.g * fondo * cop; el = mix(el, mix(vec3(0.17, 0.16, 0.15), vec3(0.50, 0.62, 0.74), smoothstep(-0.05, 0.45, up)), m.g * fr); }
          if (tap) {   // tapparella: un quarto chiuse, un quinto su del tutto, le altre dove capita; scorre fra due guide, più in fuori del vetro
            float sc = hb < 0.25 ? 1.0 : hb < 0.45 ? 0.05 : 0.14 + 0.72 * h21(vec2(hb * 9.1, 0.4)); vec2 t = p - pv * (dep - 0.06); float orlo = sc * (b.y - a.y) - (b.y - t.y), ombra = 1.0 - 0.5 * smoothstep(-0.16, 0.0, orlo) * step(orlo, 0.0); el *= ombra; nGlow *= mix(1.0, ombra, 0.5);
            float dentro = smoothstep(-aa.y, aa.y, orlo) * step(abs(t.x), b.x) * step(t.y, b.y); if (dentro > 0.0) {
              float s = (b.y - t.y) / 0.052, lw = (abs(dx.y) + abs(dy.y)) / 0.052, f = fract(s), vic = 1.0 - smoothstep(0.35, 0.9, lw), pr = mix(0.80, 0.62 + 0.5 * smoothstep(0.0, 0.3, f) - 0.34 * smoothstep(0.78, 0.96, f), vic); vec3 c = vCs * 1.2 * pr * (0.92 + 0.2 * h21(vec2(hb, 2.2))) * (0.94 + 0.3 * nz) * (1.0 + 0.14 * (h21(vec2(floor(s) * 0.13, hb)) - 0.5) * vic);
              if (orlo < 0.07) c = vCs * (orlo < 0.012 ? 0.4 : 1.1); if (b.x - abs(t.x) < 0.035) c = vec3(0.45, 0.45, 0.43); el = mix(el, c, dentro); nGlow *= 1.0 - dentro; mVe *= 1.0 - dentro; bordo = max(bordo, max(mVano(t, a, b, forma), -1.0)); fondo = max(fondo, dentro);/*R3*/ } }
          if (tipo == 9.0) {   // inferriata, a filo del muro
            vec2 t = p - pv * 0.03; float x = abs(fract(t.x / 0.12) - 0.5) * 0.12, yy = min(abs(t.y - a.y - 0.25), abs(t.y - b.y + 0.25)), f = max(1.0 - smoothstep(0.008 - aa.x, 0.008 + aa.x, x), 1.0 - smoothstep(0.012 - aa.y, 0.012 + aa.y, yy)) * min(1.0, 0.016 / max(px, 0.004) + 0.35); el = mix(el, vec3(0.022), f); nGlow *= 1.0 - f; fondo = max(fondo, f); }
          el *= mix(0.72, 1.06, smoothstep(0.0, 0.16, -bordo)) * mix(0.86, 1.0, smoothstep(b.y, b.y - 0.45, q.y));   // fondo del vano: scuro lungo i bordi e sotto l'architrave
          if (sole > 0.0 && tipo < 10.5) { float d = chiusa > 0.5 ? 0.07 : tap ? dep - 0.06 : min(dep, 0.4), o = mVano(p - pv * d + ps * d, a, b, forma); el *= 1.0 - 0.5 * sole * smoothstep(-0.012, 0.012, o); }   // l'ombra del sole
          // spallette, architrave, davanzale visti di lato
          vec3 sp = q.y - b.y > max(abs(q.x) - b.x, 0.0) ? muro * 0.42 : a.y - q.y > max(abs(q.x) - b.x, 0.0) ? (davanzale ? chiaro * 0.95 : muro) : muro * (sole > 0.0 && ps.x * q.x < 0.0 ? 0.92 : 0.62); if (tipo > 10.5) sp = muro * 0.5 * exp(-0.5 * length(q - clamp(q, a, b))); if (cod == 10.0) sp = tin * 0.7;
          el = mix(sp * mix(0.75, 1.0, smoothstep(0.0, -0.08, D)), el, fondo);
          col = mix(col, el, cop); mMu *= 1.0 - cop * fondo; nGlow *= cop;
        }
      }
      // ---- gronda, parapetto, zoccolo
      if (alto) {
        if (P.y > cima - 0.26) { float c = smoothstep(cima - 0.26 - aa.y, cima - 0.26 + aa.y, P.y); col = mix(col, mix(muro, corn ? vCn : vec3(0.85, 0.79, 0.68), P.y > cima ? 0.25 : 0.7), c); nGlow *= 1.0 - c; }
        if (spo > 0.5 && P.y > cima - 2.6) { float r = texture2D(tNoise, vec2(P.x * 1.3 + seme, P.y * 0.05)).r; col *= 1.0 - mMu * 0.11 * spo * smoothstep(0.2, 0.36, r) * smoothstep(cima - 2.6, cima - 0.2, P.y); }
      } else {
        float h = P.y - piede; if (mat < 0.5) col = mix(col, (muro * 0.55 + vec3(0.10, 0.095, 0.085)) * (h > 0.4 ? 1.15 : 1.0), mMu * (1.0 - smoothstep(0.42 - aa.y, 0.42 + aa.y, h)));
        if (spo > 0.5 && h < 1.6) { float r = texture2D(tNoise, vec2(P.x * 0.6 + seme, 0.4)).r; col *= 1.0 - mMu * 0.12 * spo * smoothstep(0.5 + 2.0 * r, 0.0, h); }
      }
      // ---- balconi: ombra della soletta di sopra, e da lontano soletta e ringhiera disegnate
      if (alto) {
        float j = fl - k0; if (mBit(j + 1.0)) col *= 1.0 - 0.36 * smoothstep(fh - 1.2, fh, y);
        if (mBit(j)) {
          col *= mix(0.8, 1.0, smoothstep(0.18, 0.9, y)); float bal = smoothstep(uBalR - 6.0, uBalR + 0.01, dist);
          if (bal > 0.0) {
            float c = floor(vD.y + 0.5), da = floor(c / 4096.0); c = mod(da > 0.5 && fl + 1.5 > da ? floor(c / 64.0) : c, 64.0); float ring = mod(c, 8.0), fe = floor(c / 8.0); vec3 sol = m555(floor(vC.w + 0.5)), fer = ring > 3.5 && ring < 4.5 ? vec3(0.8, 0.78, 0.72) : ring > 1.5 && ring < 2.5 || ring > 4.5 && y < 0.69 ? sol : FERRI[int(fe + 0.1)];
            vec2 f = vec2(fract(P.x / 3.3), y / 2.95), rv = vec2((ring + f.x) / 8.0, 1.0 - (8.0 - f.y) / 16.0), rx = dx / vec2(26.4, 47.2), ry = dy / vec2(26.4, 47.2); vec4 r = textureGrad(tAtlas, rv, rx, ry); float rm = textureGrad(tTint, rv, rx, ry).r, ra = r.a * bal * step(f.y, 0.42); if (ring > 2.5 && ring < 3.5 && fe > 3.5) { r.rgb = mix(r.rgb, fer * vec3(0.86, 0.95, 0.97), 0.85); ra = min(ra * 1.6, bal * step(f.y, 0.42)); }   // vetro opalino: la lastra prende la tinta
            col = mix(col, mix(r.rgb, fer * (0.35 + 1.1 * r.r), rm), ra); float so = (1.0 - smoothstep(0.18 - aa.y, 0.18 + aa.y, y)) * bal; col = mix(col, sol * (0.94 + 0.3 * nz), so); nGlow *= (1.0 - ra) * (1.0 - so); mMu *= 1.0 - max(ra, so); mVe *= 1.0 - max(ra, so);
          }
        }
      }
    }/*R4*/
  }
  diffuseColor.rgb = col;`;
export function materialeMuri(muri, maschera, atlas, atlasTint, noise, DN) {
  const m = new THREE.MeshLambertMaterial({});
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tMu: { value: muri }, tMm: { value: maschera }, tAtlas: { value: atlas }, tTint: { value: atlasTint }, tNoise: { value: noise }, uWin: DN.u.uWin, uShop: DN.u.uShop, uBalR: FU.uBalR });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 mA, mB, mC, mD; attribute vec3 cwall, cgf, csh, csign; varying vec4 vA, vB, vC, vD; varying vec3 vCw, vCg, vCs, vCn;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vA = mA * 0.01; vB = vec4(mB.x * 0.001, mB.yz * 0.01, mB.w); vC = mC; vD = mD; vCw = cwall; vCg = cgf; vCs = csh; vCn = csign;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + PARS).replace('#include <color_fragment>', CORPO)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += nGlow;');
    conSpigoli(sh);
  };
  m.customProgramCacheKey = () => 'muri6'; return m;
}
export const ATTRIBUTI = ' mA:s4 mB:s4 mC:h4 mD:h4 cwall:u3n cgf:u3n csh:u3n csign:u3n';   // per i campioni (js/provini.js)

// ---------------------------------------------------------------- una facciata: dai dati alle strisce
// quota del primo piano e altezza dei piani, uguali su tutti i lati: il terreno si misura dov'è stata presa la fotografia (suolo(q): quota media sotto il lato q)
export function quoteMuri(b, suolo) {   // a: nei tetti piani col parapetto la cima misurata è quella del parapetto; un corpo sospeso (pz) si misura dalla sua base
  const p = b.fa.p, g = suolo(b.fa.r % (b.r.length / 2)), cima = b.y1 + (b.fa.a ? 0.7 : 0), Yf = p < 2 ? cima : Math.min(cima - 2.2 * (p - 1), (b.pz ? b.y0 : Math.max(b.y0, g)) + b.fa.t / 100);
  return { Yf, fh: p < 2 ? 3 : (cima - Yf) / (p - 1), nU: Math.max(0, p - 1), cima, t: p < 2 ? 1e9 : b.fa.t };
}
// quota (cm dal marciapiede, com'è nella scheda) -> metri dal primo piano. Dal primo piano in su si conta da lì: su una via in salita ogni lato ha il suo marciapiede, le finestre no
const quota = (Q, piede, v) => (v > Q.t - 30 ? (v - Q.t) / 100 : piede + v / 100);
// confini fra elementi vicini: a metà del muro che li separa
function confini(E, L) { const B = [0]; for (let i = 1; i < E.length; i++) B.push(Math.max(0, Math.min(L, (E[i - 1].c + E[i - 1].w / 2 + E[i].c - E[i].w / 2) / 2))); B.push(L); return B; }
// il lato in metri; dq: porte in cui si entra, gd: portone dell'officina. Dove c'è una porta del gioco l'elemento rilevato lascia il posto
export function leggiMuro(b, q, e, L, ge, Q, dq, gd, pz) {
  const S = b.fa.l[q], m = S.m || b.fa.m, ht = Math.max(2.4, Q.Yf - (pz ? pz[1] : ge));
  const col = (S.c || []).map(([c, w, t, h, h2 = h]) => ({ c: c / 100, w: w / 100, t, h: h < 0 ? 0xb9b4a6 : h, h2: h2 < 0 ? 0xb9b4a6 : h2 })).sort((x, y) => x.c - y.c);
  const balc = (S.b || []).map(([p0, p1, s0, s1, D, ring, so, fe]) => ({ p0, p1, s0: s0 / 100, s1: s1 / 100, D: D / 100, ring, so, fe }));
  const G = pz || Q.Yf - ge < 1.3 ? [] : (S.g || []).filter((g) => g[0]).map(([t, s0, s1, h, k, y]) => ({ t, s0: s0 / 100, s1: s1 / 100, h: Math.min(h / 100, ht - 0.04), y: (y || 0) / 100, k, cel: [0, 12, 14, 16, 28, 20, 18, 19, 0, 31, 22, 0][t] }));
  for (const g of G) if (g.t < 4 && g.t > 0) { const h = caso(Math.round(g.s0 * 10), b.sd || 0); if (g.t === 3) g.cel = g.k >= 0 && h < 0.4 ? 30 : 16; else if (h > 0.6) g.cel++; }
  const { giu: G1, plan } = planMuri(b, q, e, L, G, ht, dq); let giu = G1;
  for (const [a, z] of [...dq.map((o) => [o.f * L - o.w / 2 - 0.12, o.f * L + o.w / 2 + 0.12]), ...(gd ? [[gd.s0 - 0.1, gd.s1 + 0.1]] : [])]) giu = giu.flatMap((g) => {
    if (g.s1 <= a || g.s0 >= z) return [g]; const min = g.t === VETRINA || g.t === VETRATA ? 0.5 : g.t === 8 || g.t === 9 ? 0.6 : 1e9;   // di una vetrina restano i pezzi ai lati della porta; un portone sparisce
    return [[g.s0, a], [z, g.s1]].filter(([x, y]) => y - x >= min).map(([x, y]) => ({ ...g, s0: x, s1: y, cel: g.t === VETRINA ? 28 : g.cel }));
  });
  for (const o of dq) giu.push({ t: 2, s0: o.f * L - o.w / 2, s1: o.f * L + o.w / 2, h: 2.3, y: 0, k: -1, cel: 14 });   // dietro i vetri della porta ci vuole il buio di dentro, non il muro
  giu = giu.filter((g) => g.s1 - g.s0 > 0.25).sort((x, y) => x.s0 - y.s0); for (const g of giu) { g.c = (g.s0 + g.s1) / 2; g.w = g.s1 - g.s0; }
  return { col, balc, giu, extra: S.x || [], m, plan, Q, ge, ht, k: S.k ?? b.fa.k, f: S.f ?? b.fa.f, v: S.v ?? b.fa.v, j: S.j, T: b.fa.T, t: S.t, fai: dettagli };
}
// una lesena che cade su una vetrina o su un portone comincia dal primo piano: al piano terra vince quel che si è misurato
const sopra = (giu, x) => giu.some((g) => g.s0 < (x[1] + x[2] / 2) / 100 - 0.03 && g.s1 > (x[1] - x[2] / 2) / 100 + 0.03);
// e le insegne restano fra una lesena e l'altra (chiamata da js/world.js a insegne decise)
export function fraLesene(plan, M) {
  const E = M.extra.filter((x) => x[0] === 'lesena' && !sopra(M.giu, x)).map((x) => [(x[1] - x[2] / 2) / 100 - 0.06, (x[1] + x[2] / 2) / 100 + 0.06]); if (!E.length) return;
  for (const it of plan.items) if (it.t === 'sign' && it.maxW && it.yc < M.ht) { let a = it.s - it.maxW / 2, b = it.s + it.maxW / 2; for (const [p, q] of E) if (q > a && p < b) { if ((p + q) / 2 < it.s) a = Math.max(a, q); else b = Math.min(b, p); } if (b - a > 0.7) { it.s = (a + b) / 2; it.maxW = b - a; } }
}
const ferro = (c) => { if (c < 0) return 0; const a = cl(c); let k = 0, m = 9; FERRO.forEach((b, i) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < m) { m = d; k = i; } }); return k; };
const t555 = (c) => cl(c).reduce((n, v, i) => n + Math.round(Math.sqrt(v) * 31) * 32 ** i, 0);
const FINI = 45, _o = new THREE.Vector3(), _c = new THREE.Vector3();   // metri dal bordo del gruppo di palazzi entro cui si disegnano i rilievi fini
const PANNA = 0xd8d3c8, NIENTE = { c: -50, w: 0, t: '', h: 0, h2: 0, k: -1, y: 0, cel: 0 };

// la mesh di un riquadro
let PRONTO = null;   // i vettori in attesa del prossimo riquadro
const nuovi = (cap, da) => { const f = (T, n, v) => { const a = new T(cap * n); if (v) a.set(v); return a; }; return { cap, p: f(Float32Array, 3, da && da.p), n: f(Int8Array, 4, da && da.n), A: [Int16Array, Int16Array, Uint16Array, Uint16Array].map((T, k) => f(T, 4, da && da.A[k])), K: [0, 1, 2, 3].map((k) => f(Uint8Array, 4, da && da.K[k])) }; };
export class Muri {
  // (gt90) i vertici si scrivono subito nella forma che va alla scheda grafica, in vettori che crescono e passano da un riquadro all'altro: prima erano
  // elenchi di numeri sciolti, venti volte più grandi, e restavano in memoria quanto il riquadro (cento MB in centro). nv: quanti vertici
  constructor() { Object.assign(this, PRONTO || nuovi(4096)); PRONTO = null; this.nv = 0; this.i = []; this.fini = []; this.lati = 0; }   // fini: i triangoli che si vedono solo da vicino (fianchi dei rilievi, telai, montanti)
  v(F, s, t, y, n, c, w, T) {
    const v = this.nv++, p3 = v * 3, q = v * 4; if (v >= this.cap) Object.assign(this, nuovi(this.cap * 2, this)); const { p, n: N, A, K } = this, { B, C, D, k } = T;
    p[p3] = F.xa + F.ux * s + F.ox * t; p[p3 + 1] = F.Yf + y; p[p3 + 2] = F.za + F.uz * s + F.oz * t; for (let e = 0; e < 3; e++) N[q + e] = Math.round(n[e] * 127); N[q + 3] = orlo(this.ox || 0, this.oy || 0);
    A[0][q] = Math.round(s * 100); A[0][q + 1] = Math.round(y * 100); A[0][q + 2] = Math.round(c * 100); A[0][q + 3] = Math.round(w * 100);
    for (let e = 0; e < 4; e++) { A[1][q + e] = Math.round(B[e]); A[2][q + e] = Math.round(C[e]); A[3][q + e] = Math.round(D[e]); }
    for (let h = 0; h < 4; h++) for (let e = 0; e < 3; e++) K[h][q + e] = Math.min(255, Math.round(k[h * 3 + e] * 255));
  }
  // un pezzo di muro da s0 a s1 e da y0 a y1, coi vertici in più degli altri pezzi sul bordo in comune (niente fessure). T: { B, C, D: attributi, k: quattro tinte }
  pezzo(F, s0, s1, y0, y1, sotto, sopra, c, w, T, t = 0) {
    if (s1 - s0 < 0.002 || y1 - y0 < 0.002) return; const o = this.nv, nel = (S) => [s0, ...S.filter((s) => s > s0 + 0.002 && s < s1 - 0.002), s1], A = nel(sotto), B = nel(sopra), n = [F.ox, 0, F.oz];
    // (gt95) spigoli: i capi del lato che girano in fuori, e tutto il contorno di lesene, marcapiani e pilastri
    const tutto = t > 0 && t <= 0.3, xa = tutto || F.tutti || (F.spg & 1 && s0 < 0.02) ? 1 : 0, xb = tutto || F.tutti || (F.spg & 2 && s1 > F.L - 0.02) ? 1 : 0, X = (s) => { this.ox = (s - s0) / (s1 - s0) * (xa + xb) - xa; };
    this.oy = tutto ? -1 : 0; for (const s of A) { X(s); this.v(F, s, t, y0, n, c, w, T); } this.oy = -this.oy; for (const s of B) { X(s); this.v(F, s, t, y1, n, c, w, T); } this.ox = this.oy = 0;
    let i = 0, j = 0; const b = o + A.length, tri = (x, y, z) => (F.swap ? this.i.push(x, z, y) : this.i.push(x, y, z)); while (i < A.length - 1 || j < B.length - 1) if (j === B.length - 1 || (i < A.length - 1 && A[i + 1] <= B[j + 1])) { tri(o + i, o + i + 1, b + j); i++; } else { tri(o + i, b + j + 1, b + j); j++; }
  }
  // lesene e marcapiani: davanti, sopra, sotto, fianchi
  listello(F, s0, s1, y0, y1, d, col, T0, vetro = 0) {
    const T = { B: T0.B, C: [vetro, 0, 0, 0], D: [0, 0, T0.D[2], 1], k: [...cl(col), ...T0.k.slice(3)] }, u = [F.ux, 0, F.uz], I = this.i; if (Math.min(s1 - s0, y1 - y0) < 0.13) this.i = this.fini; this.pezzo(F, s0, s1, y0, y1, [], [], 0, 0, T, d); this.i = d > 0.3 ? I : this.fini;   // spalle e verande sporgono davvero: i fianchi restano sempre
   
    for (const [n, L] of [[[0, 1, 0], [[s0, 0, y1], [s1, 0, y1], [s1, d, y1], [s0, d, y1]]], [[0, -1, 0], [[s0, 0, y0], [s1, 0, y0], [s1, d, y0], [s0, d, y0]]], [[-u[0], 0, -u[2]], [[s0, 0, y0], [s0, d, y0], [s0, d, y1], [s0, 0, y1]]], [u, [[s1, 0, y0], [s1, d, y0], [s1, d, y1], [s1, 0, y1]]]]) {
      const o = this.nv, q = o * 3; for (const [s, t, y] of L) { this.oy = t && d <= 0.3 ? 1 : 0; this.v(F, s, t, y, n, 0, 0, T); } this.oy = 0; const p = this.p, a = [p[q + 3] - p[q], p[q + 4] - p[q + 1], p[q + 5] - p[q + 2]], b = [p[q + 6] - p[q], p[q + 7] - p[q + 1], p[q + 8] - p[q + 2]];
      if ((a[1] * b[2] - a[2] * b[1]) * n[0] + (a[2] * b[0] - a[0] * b[2]) * n[1] + (a[0] * b[1] - a[1] * b[0]) * n[2] > 0) this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    this.i = I;
  }
  // F: { xa, za, ux, uz, ox, oz, L, q, swap, ybot, yt, y1, sd, gd }
  lato(M, F) {
    this.lati++; const { col, balc, giu, Q, m, ge } = M, { L } = F, fh = Q.fh, nu = Q.nU; F.Yf = Q.Yf; const piede = ge - F.Yf, cima = F.y1 - F.Yf, tetto = F.yt - F.Yf, y0 = F.ybot - F.Yf, seme = (F.sd % 250) * 4 + (F.q & 3);
    const cw = cl(m[0]), cg = cl(m[2]), cn = cl(M.k || PANNA), base = (alto, k0) => [fh * 1000, cima * 100, piede * 100, (F.swap ? 0 : 1) + (alto ? 2 : 0) + k0 * 4 + (M.k ? 16 : 0) + m[4] * 32 + m[1] * 128];
    const gA = F.gd ? F.gd.s0 : 1e9, gB = F.gd ? F.gd.s1 : 1e9, gY = F.gd ? F.gd.yTop - F.Yf : 0, taglia = (B, X) => { B = [...new Set(B)]; for (const x of X) if (x > 0.05 && x < L - 0.05 && !B.some((s) => Math.abs(s - x) < 0.03)) B.push(x); return B.sort((a, b) => a - b); };
    const J = M.j, sb = J ? J[0] / 100 : 0, e0 = J ? J[1] / 100 : 0, e1 = J ? J[2] / 100 : 0, FA = J ? { ...F, xa: F.xa + F.ox * sb, za: F.za + F.oz * sb } : F, yj = J ? (J[5] - 1) * fh : 0, FQ = (y) => (y > yj - 0.1 ? FA : F);   // i piani alti a sbalzo: tutto quello che ci sta sopra si sposta con loro
    const pan = M.extra.filter((x) => x[0] === 'pannello' || x[0] === 'buco').map((x) => { const y = [x[1], x[2]].map((v) => { v = quota(Q, piede, v); return Math.abs(v) < 0.2 ? 0 : v > cima - 0.45 ? (x[7] > 0 || x[0] === 'buco' ? Math.min(tetto, cima - 0.4) : tetto) : v; }), o = x[8] || [-1, -1]; return x[0] === 'buco' ? { y0: y[0], y1: y[1], s0: x[3] / 100, s1: x[4] / 100, buco: true } : { y0: y[0], y1: y[1], s0: Math.max(0, x[3] / 100), s1: Math.min(L, x[4] / 100), c: x[5], m: x[6], r: (x[7] || 0) / 100, a: o[0] < 0 ? null : o[0] / 100 - e0, b: o[1] < 0 ? null : L + e1 - o[1] / 100 }; }), orli = (P) => P.flatMap((p) => [p.s0, p.s1]);
    // un pezzo di muro tagliato alle quote dei pannelli: dove ce n'è uno valgono tinta e materiale suoi
    const quoteP = [...new Set(pan.flatMap((p) => [p.y0, p.y1]))].sort((a, b) => a - b), pezzi = (Fq, s0, s1, a, b, sotto, sopra, c, w, T) => {
      const Y = [a, ...[...new Set(J && Fq === FA ? [...quoteP, yj] : quoteP)].sort((x, y) => x - y).filter((y) => y > a + 0.03 && y < b - 0.03), b], sm = (s0 + s1) / 2, su = (y) => Fq !== FA || y > yj, dentro = (p) => sm > (p.s0 < 0.01 ? -9 : p.s0) && sm < (p.s1 > L - 0.01 ? L + 9 : p.s1);
      for (let i = 0; i + 1 < Y.length; i++) { const ym = (Y[i] + Y[i + 1]) / 2, p = pan.findLast((p) => dentro(p) && ym > p.y0 && ym < p.y1); if (p && p.buco) continue; const fuori = su(ym) && !(p && p.r), Fm = su(ym) ? Fq : F, Fr = p && p.r ? { ...Fm, xa: Fm.xa - F.ox * p.r, za: Fm.za - F.oz * p.r } : Fm; this.pezzo(Fr, fuori ? s0 : Math.max(p && p.a != null ? p.a : 0, s0), fuori ? s1 : Math.min(p && p.b != null ? p.b : L, s1), Y[i], Y[i + 1], i ? [] : sotto, i + 2 < Y.length ? [] : sopra, c, w, p ? T(cl(p.c), p.m) : T()); }
    };
    const E = col.length && nu ? col : [NIENTE], Bc = confini(E, L), Bu = taglia(Bc, [...balc.flatMap((b) => [b.s0, b.s1]), ...orli(pan.filter((p) => p.y1 > 0)), ...(gY > 0 ? [gA, gB] : [])]), Eg = giu.length ? giu : [NIENTE], Cg = confini(Eg, L), Bg = taglia(Cg, [...orli(pan.filter((p) => p.y0 < 0)), ...(F.gd ? [gA, gB] : [])]), tagli = [...new Set(pan.filter((p) => p.buco).flatMap((p) => [p.s0, p.s1]))], Be = tagli.length ? [-e0, ...[...Bu.slice(1, -1), ...tagli.filter((s) => s > -e0 + 0.03 && s < L + e1 - 0.03 && !Bu.slice(1, -1).some((t) => Math.abs(t - s) < 0.03))].sort((a, b) => a - b), L + e1] : [-e0, ...Bu.slice(1, -1), L + e1], quale = (C, s) => { let e = 0; while (e + 2 < C.length && s > C[e + 1]) e++; return e; };
    const sotto = M.v ? t555(M.v) + 2 : 0;
    if (tetto > 0.01) for (let i = 0; i + 1 < Be.length; i++) {   // piani alti
      const s0 = Be[i], s1 = Be[i + 1], sm = Math.max(0.01, Math.min(L - 0.01, (s0 + s1) / 2)), e = quale(Bc, sm), o = E[e], stretta = Math.min(o.c - o.w / 2 - Bc[e], Bc[e + 1] - o.c - o.w / 2) < o.w / 2 + 0.05 ? 16 : 0;   // le ante aperte non ci stanno
      const sua = balc.filter((b) => sm > b.s0 && sm < b.s1).sort((x, y) => x.p0 - y.p0), bb = sua[0], tipo = (b) => b.ring + 8 * ferro(b.fe), b2 = bb && sua.find((b) => tipo(b) !== tipo(bb)), sol = !bb ? PANNA : bb.ring === 2 && bb.fe >= 0 ? bb.fe : bb.so >= 0 ? bb.so : M.k || PANNA;   // due ringhiere diverse per colonna: la seconda comincia dal suo piano
      for (let k0 = 0; k0 * CV < Math.max(1, nu); k0++) {
        const ya = k0 ? k0 * CV * fh : gY > 0 && sm > gA && sm < gB ? gY : Math.max(0, y0), yb = (k0 + 1) * CV < nu ? (k0 + 1) * CV * fh : tetto, C = [0, 0, 0, 0]; let bit = 0;
        for (let j = 0; j < CV && k0 * CV + j < nu; j++) { const f = k0 * CV + j, t = Math.max(0, LETTERE.indexOf(o.t[f] || '.')); C[Math.floor(j / 3)] += (t && t + stretta) * 32 ** (j % 3); if (sua.some((b) => f + 1 >= b.p0 && f + 1 <= b.p1)) bit += 2 ** j; } C[3] = t555(sol);
        pezzi(FA, s0, s1, ya, yb, k0 || J ? [] : Bg, [], o.c, o.w, (pc, pm) => { const B = base(true, k0); if (pc && pm >= 0) B[3] += (pm - m[1]) * 128; return { B, C, D: [bit, bb ? tipo(bb) + (b2 ? 64 * tipo(b2) + 4096 * Math.min(15, b2.p0) : 0) : 0, seme, pc ? 0 : sotto], k: [...(pc || cw), ...cl(o.h2), ...cl(o.h), ...cn] }; });
      }
    }
    if (y0 < -0.01) for (let i = 0; i + 1 < Bg.length; i++) {   // piano terra
      const s0 = Bg[i], s1 = Bg[i + 1], sm = (s0 + s1) / 2, buco = sm > gA && sm < gB, o = buco ? NIENTE : Eg[quale(Cg, sm)];
      pezzi(F, s0, s1, buco ? gY : y0, Math.min(0, tetto), [], J ? [] : Bu, o.c, o.w, (pc, pm) => ({ B: base(false, 0), C: o.w ? [o.t + (o.t < 3 && o.k >= 0 ? 16 : 0), o.h * 100, o.cel, o.y * 100] : [0, 0, 0, 0], D: [0, 0, seme + 1024 * (pc && pm >= 0 ? pm : m[3]), 0], k: [...cw, ...(pc || cg), ...cl(o.k < 0 ? 0xb9bcbc : o.k), ...cn] }));
    }
    // rilievi che si vedono anche da lontano
    const T0 = { B: base(true, 0), D: [0, 0, seme, 0], k: [...cw, ...cg, ...cw, ...cn] }, su = Math.min(cima - 0.26, tetto);
    const chiara = (c) => { const g = (c[0] + c[1] + c[2]) / 3; return [0.86, 0.93, 1.5].map((k, i) => Math.min(1, (0.5 * c[i] + 0.5 * g) * k * 1.25)); };   // di sotto arriva solo il rimbalzo caldo del suolo: si compensa, se no diventa marrone
    const faccia = (Q4, n, c) => { const o = this.nv, T = { ...T0, C: [0, 0, 0, 0], D: [0, 0, seme, 1], k: [...c, ...T0.k.slice(3)] }, q = o * 3; for (const [s, t, y] of Q4) this.v(F, s, t, y, n, 0, 0, T); const p = this.p, a = [0, 1, 2].map((i) => p[q + 3 + i] - p[q + i]), b = [0, 1, 2].map((i) => p[q + 6 + i] - p[q + i]);
        if ((a[1] * b[2] - a[2] * b[1]) * n[0] + (a[2] * b[0] - a[0] * b[2]) * n[1] + (a[0] * b[1] - a[1] * b[0]) * n[2] > 0) this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.i.push(o, o + 2, o + 1, o, o + 3, o + 2); };
    for (const p of pan) if (p.r && p.y1 > p.y0 && p.s1 > p.s0) {   // logge: fianchi, cielo e pavimento del rientro
      const { y0: y, y1: z } = p, D = y > yj - 0.1 ? sb : 0, r = D - p.r, c = cl(p.c), k = p.r > 0 ? 1 : -1, a = p.a ?? p.s0, b = p.b ?? p.s1, A = p.a == null ? a : -e0, B = p.b == null ? b : L + e1;   // A, B: i capi sul filo di fuori; dove lo spigolo è aperto niente fianco
      if (p.a == null) faccia([[a, r, y], [a, D, y], [a, D, z], [a, r, z]], [k * F.ux, 0, k * F.uz], c); if (p.b == null) faccia([[b, r, y], [b, D, y], [b, D, z], [b, r, z]], [-k * F.ux, 0, -k * F.uz], c);
      const su = [[a, r, z], [b, r, z], [B, D, z], [A, D, z]], giu = [[a, r, y], [b, r, y], [B, D, y], [A, D, y]]; if (k > 0) { faccia(su, [0, -1, 0], chiara(c)); faccia(giu, [0, 1, 0], c.map((v) => v * 0.75)); } else { faccia(su, [0, 1, 0], c.map((v) => v * 0.75)); faccia(giu, [0, -1, 0], chiara(c)); }
    }
    if (J && tetto > 0.01) {   // sotto lo sbalzo, sopra, e i fianchi dove il lato vicino resta indietro
      faccia([[0, 0, yj], [L, 0, yj], [L + e1, sb, yj], [-e0, sb, yj]], [0, -1, 0], chiara(cw)); faccia([[0, 0, tetto], [L, 0, tetto], [L + e1, sb, tetto], [-e0, sb, tetto]], [0, 1, 0], cw.map((v) => v * 0.7));
      if (J[3]) faccia([[0, 0, yj], [-e0, sb, yj], [-e0, sb, tetto], [0, 0, tetto]], [-F.ux, 0, -F.uz], cw); if (J[4]) faccia([[L, 0, yj], [L + e1, sb, yj], [L + e1, sb, tetto], [L, 0, tetto]], [F.ux, 0, F.uz], cw);
    }
    if (M.T && M.T[1] && M.t) {   // gronda: lastra sporgente che gira tutt'attorno
      const D = sb + M.T[1] / 100, a = -M.t[0] / 100, b = L + M.t[1] / 100, y = (M.T[0] ? tetto - 0.2 : tetto - 0.04) - Math.max(0, (M.T[4] || 0) / 100 - 0.2), z = M.T[0] ? tetto - 0.01 : tetto + 0.16, c = cl(M.T[2]);
      faccia([[a, D, y], [b, D, y], [b, D, z], [a, D, z]], [F.ox, 0, F.oz], c); faccia([[0, 0, y], [L, 0, y], [b, D, y], [a, D, y]], [0, -1, 0], chiara(c)); faccia([[0, 0, z], [L, 0, z], [b, D, z], [a, D, z]], [0, 1, 0], c.map((v) => v * 0.7));
    }
    if (M.f) for (let f = 0; f < nu; f++) if (f * fh < tetto) this.listello(FQ(f * fh), f * fh > yj - 0.1 ? -e0 - 0.05 : -0.05, f * fh > yj - 0.1 ? L + e1 + 0.05 : L + 0.05, f * fh - 0.13, f * fh + 0.13, 0.05, M.f, T0);
    for (const x of M.extra) if (x[0] === 'spalla') { const s = x[3] / 100, y = (x[1] - 1) * fh; if (y < su) this.listello(FQ(y), s - 0.09, s + 0.09, y, Math.min(su, x[2] * fh), x[4] / 100, x[5] < 0 ? m[0] : x[5], T0); }   // muro che chiude di fianco i balconi
    else if (x[0] === 'pilastri') {   // portico vero: pilastri quadrati, quattro facce, dietro al filo del muro
      const s = x[2] / 100, w = x[3] / 200, z = quota(Q, piede, x[1]) + 0.02, T = { B: base(false, 0), C: [0, 0, 0, 0], D: [0, 0, seme + 1024 * x[5], 0], k: [...cw, ...cl(x[4]), ...cw, ...cn] }, P = (a, t) => [F.xa + F.ux * a + F.ox * t, F.za + F.uz * a + F.oz * t], u = [F.ux, F.uz], o = [F.ox, F.oz], g = (v) => [-v[0], -v[1]];
      for (const [[px, pz], [a, b], [c, d]] of [[P(s - w, 0), u, o], [P(s + w, -2 * w), g(u), g(o)], [P(s + w, 0), g(o), u], [P(s - w, -2 * w), o, g(u)]]) this.pezzo({ ...F, xa: px, za: pz, ux: a, uz: b, ox: c, oz: d, tutti: true }, 0, 2 * w, y0, z, [], [], w, 0, T);
    } else if (x[0] === 'luce') { const y = quota(Q, piede, x[1]), s = x[2] / 100, w = x[3] / 200, h = x[4] / 100, Fq = FQ(y), t = (x[5] ?? -1) < 0 ? 0xe4e1d8 : x[5]; this.listello(Fq, s - w - 0.06, s + w + 0.06, y - 0.06, y + h + 0.05, 0.05, t, T0); this.listello(Fq, s - w, s + w, y, y + h, 0.06, 0x5b6b76, T0, x[6] ? 2 : 1); if (!x[6] && w > 0.45) this.listello(Fq, s - 0.025, s + 0.025, y, y + h, 0.075, t, T0); }   // finestrella della scala, a mezzo piano
    else if (x[0] === 'pali') { const y = (x[1] - 1) * fh + 0.1, z = Math.min(tetto, x[2] * fh), a = x[3] / 100, b = x[4] / 100, n = Math.max(1, Math.round((b - a) / (x[6] / 100))), FP = { ...FQ(y) }; FP.xa += F.ox * (x[5] / 100 - 0.05); FP.za += F.oz * (x[5] / 100 - 0.05); for (let i = 0; i <= n && z > y; i++) { const s = a + (b - a) * i / n; this.listello(FP, s - 0.04, s + 0.04, y, z, 0.08, x[7] < 0 ? 0xe9e8e2 : x[7], T0); } }   // montanti sul filo dei balconi
    else if (x[0] === 'veranda') for (let f = x[1]; f <= x[2] && f * fh <= tetto + 0.3; f++) {   // balcone chiuso a vetri: specchio scuro e telaio
      const a = x[3] / 100, b = x[4] / 100, D = x[5] / 100, y = (f - 1) * fh + 0.19, z = Math.min(tetto, f * fh - 0.02), t = x[6] < 0 ? 0xe9e8e2 : x[6], n = Math.max(1, Math.round((b - a) / 0.95)); this.listello(FQ(y), a, b, y, z, D, 0x5b6b76, T0, 1);
      const FV = { ...FQ(y) }; FV.xa += F.ox * (D - 0.03); FV.za += F.oz * (D - 0.03); for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; this.listello(FV, s - 0.03, s + 0.03, y, z, 0.06, t, T0); } for (const [p, q] of [[y, y + 0.06], [y + 0.95, y + 1.03], [z - 0.3, z]]) this.listello(FQ(y), a - 0.02, b + 0.02, p, q, D + 0.025, t, T0);
    }
    else if (x[0] === 'lesena') this.listello(FA, (x[1] - x[2] / 2) / 100, (x[1] + x[2] / 2) / 100, J ? yj : sopra(giu, x) ? 0 : Math.max(y0, piede - 0.3), su, 0.08, x[3] < 0 ? 0xded6c4 : x[3], T0); else if (x[0] === 'fascia') {
      const yq = quota(Q, piede, x[1]), alta = yq > yj - 0.1, y = yq - piede - x[2] / 200, z = yq - piede + x[2] / 200; let T = [alta ? [-e0 - 0.06, L + e1 + 0.06] : [-0.06, L + 0.06]];
      for (const g of [...giu.filter((g) => g.y < z - 0.02 && g.y + (g.y ? g.h - g.y : g.h) > y + 0.02), ...(F.gd ? [F.gd] : [])]) if (!alta) T = T.flatMap(([a, b]) => (g.s1 <= a || g.s0 >= b ? [[a, b]] : [[a, g.s0], [g.s1, b]].filter(([a, b]) => b - a > 0.05)));   // uno zoccolo non passa davanti alle porte
      for (const [a, b] of T) this.listello(alta ? FA : F, a, b, piede + y, piede + z, 0.06, x[3] < 0 ? 0xded6c4 : x[3], T0);
    }
    else if (x[0] === 'timpano') { const h = x[1] / 100, o = FA === F ? 0 : sb; faccia([[-e0, o, tetto], [L + e1, o, tetto], [L / 2, o, tetto + h * (1 + (e0 + e1) / L)], [L / 2, o, tetto + h * (1 + (e0 + e1) / L)]], [F.ox, 0, F.oz], cw); }
  }
  mesh(mat) {
    const v = this.nv, { p, n, A, K, cap } = this; PRONTO = { p, n, A, K, cap }; this.p = this.n = this.A = this.K = null; if (!v) return null;
    const g = new THREE.BufferGeometry(), stretto = (T) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(T.slice(0, v * 4), 4), 3, 0, true);
    g.setAttribute('position', new THREE.BufferAttribute(p.slice(0, v * 3), 3)); g.setAttribute('normal', stretto(n)); g.setAttribute('orlo', attributoOrlo(g.attributes.normal.data)); ['mA', 'mB', 'mC', 'mD'].forEach((k, i) => g.setAttribute(k, new THREE.BufferAttribute(A[i].slice(0, v * 4), 4)));
    ['cwall', 'cgf', 'csh', 'csign'].forEach((k, i) => g.setAttribute(k, stretto(K[i])));
    const n0 = this.i.length, tutti = n0 + this.fini.length, ind = new (v < 65536 ? Uint16Array : Uint32Array)(tutti); ind.set(this.i); ind.set(this.fini, n0); g.setIndex(new THREE.BufferAttribute(ind, 1)); g.computeBoundingSphere(); this.i = this.fini = null;
    const m = new THREE.Mesh(g, mat), S = g.boundingSphere; m.name = 'muri'; m.castShadow = m.receiveShadow = true;
    m.onBeforeShadow = () => g.setDrawRange(0, n0); m.onBeforeRender = (r, s, c) => g.setDrawRange(0, _o.setFromMatrixPosition(c.matrixWorld).distanceTo(_c.copy(S.center).applyMatrix4(m.matrixWorld)) < S.radius + FINI ? tutti : n0); return m;   // rilievi di pochi centimetri: niente ombra, e da lontano niente fianchi
  }
}

// ---------------------------------------------------------------- da vicino: i pezzi veri (chiamata da costruisci, js/facciate.js)
const su = [0, 1, 0], mul = (c, x) => [c[0] * x, c[1] * x, c[2] * x], SOTTO = cl(0xa9a196), COTTO = cl(0xb5673f), VERDE = [0x4f7a3a, 0x6b8f45, 0x5a7d4f].map(cl), CLIMA = cl(0xe4e4df);
function* dettagli(G, R, L, { P: P0, trave: trave0, libero: libero0, nn, ns, nd, w, TM }) {
  const sb = L.mu.j ? L.mu.j[0] / 100 : 0, ya = L.mu.Q.Yf + (sb ? (L.mu.j[5] - 1) * L.mu.Q.fh : 0) - 0.25, P = sb ? (s, t, y) => P0(s, y > ya ? t + sb : t, y) : P0, trave = sb ? (s0, s1, t0, t1, y0, ...e) => trave0(s0, s1, y0 > ya ? t0 + sb : t0, y0 > ya ? t1 + sb : t1, y0, ...e) : trave0, libero = sb ? (l, a, b, D, y) => libero0(l, a, b, y > ya ? D + sb : D, y) : libero0;   // sullo sbalzo i pezzi stanno più in fuori
  const logge = L.mu.extra.filter((x) => x[0] === 'pannello' && x[7]), loggia = (s, y) => { y -= L.mu.Q.Yf; const q = (v) => quota(L.mu.Q, L.mu.ge - L.mu.Q.Yf, v); return logge.findLast((x) => s * 100 > x[3] && s * 100 < x[4] && y > q(x[1]) - 0.2 && y < q(x[2])); }, rientro = (s, y) => { const x = loggia(s, y); return x ? x[7] / 100 : 0; }, e0 = L.mu.j ? L.mu.j[1] / 100 : 0, e1 = L.mu.j ? L.mu.j[2] / 100 : 0;
  const M = L.mu, { Q, col, balc, giu, extra } = M, fh = Q.fh, k = fh / 3.05, Y = (f) => Q.Yf + (f - 1) * fh, CH = cl(M.k || 0xdcd6c8), yt = L.yt, n = L.n;
  for (const b of balc) {
    const sol = cl(b.so < 0 ? (M.k || PANNA) : b.so), ring = b.ring, fer = ring === 4 ? cl(0xf0ede4) : ring === 2 && b.fe < 0 ? sol : b.fe < 0 ? FERRO[0] : cl(b.fe), opalino = ring === 3 && b.fe >= 0 && ferro(b.fe) > 3;
    for (let f = b.p0; f <= Math.min(b.p1, Q.nU); f++) {
      const y0 = Y(f), ys = y0 + 0.18, yr = y0 + 1.18; if (yr > yt + 0.05) break; const lo = loggia((b.s0 + b.s1) / 2, y0 + 1), ap = lo && lo[8] || [-1, -1], ri = lo ? lo[7] / 100 : 0, piu = Math.max(0, -ri), s0 = ap[0] >= 0 && b.s0 < 0.1 ? -e0 - b.D : b.s0, s1 = ap[1] >= 0 && b.s1 > L.L - 0.1 ? L.L + e1 + b.D : b.s1;   // loggia aperta sullo spigolo: il balcone lo gira
      const raso = f < 3 && [s0, s1].some((s) => { const q = P(s, 0.6, 0); return w.groundAt(q[0], q[2]) > y0 - 2.15; }), D = raso ? 0.12 : (libero(L, b.s0, b.s1, b.D, y0) ? b.D : libero(L, b.s0, b.s1, 0.5, y0) ? Math.min(0.5, b.D) : 0.12) + piu, din = D - 0.05, rt = -ri, fi = ri > 0 ? -ri : piu;
      trave(s0, s1, rt, D, y0, ys - 0.03, sol, 11, SOTTO); trave(s0 - 0.015, s1 + 0.015, rt, D + 0.02, ys - 0.03, ys, mul(sol, 1.06), 15, SOTTO);   // soletta, col bordo di marmo che sporge un filo
      const V1 = (p0, p1, un, l, c, k, a, b) => G.q(P(p0[0], p0[1], ys + a), P(p1[0], p1[1], ys + a), P(p1[0], p1[1], ys + b), P(p0[0], p0[1], ys + b), un, c, k, 0, l, a, b), V = (p0, p1, un, l) => { if (ring === 5) { V1(p0, p1, un, l, sol, 5, 0, 0.523); V1(p0, p1, un, l, fer, 5, 0.523, 1); } else V1(p0, p1, un, l, opalino ? mul(fer, 0.95) : fer, opalino ? 2 : ring, 0, 1); }, gr = Math.max(1, Math.round((s1 - s0) / TM)) * TM, gd = ring === 2 ? 0.3 : Math.max(0.5, Math.round(D / TM * 2) / 2) * TM;
      V([s0 + 0.03, din], [s1 - 0.03, din], nn, gr); for (const [s, m, a] of [[s0 + 0.03, ns, ap[0]], [s1 - 0.03, nd, ap[1]]]) { const t = a >= 0 && a > 0 ? din : a === 0 ? fi : piu; if (t < din) V([s, t], [s, din], m, a === 0 ? Math.max(0.5, Math.round((din - t) / TM * 2) / 2) * TM : gd); }   // di fianco; se di là c'è un'altra loggia continua la sua ringhiera
      const pieno = ring === 2 || ring === 4, hw = pieno ? 0.07 : 0.03, hh = pieno ? 0.07 : 0.035, fc = ring === 2 ? mul(fer, 1.08) : opalino ? FERRO[5] : fer; trave(s0 - 0.01, s1 + 0.01, din - hw, din + hw, yr - hh, yr + 0.01, fc, 7); if (D > 0.3 || ap[0] === 0 || ap[1] === 0) for (const [s, a] of [[s0 + 0.03, ap[0]], [s1 - 0.03, ap[1]]]) if (a <= 0) trave(s - hw, s + hw, a === 0 ? fi : piu, din, yr - hh, yr + 0.01, fc, 4);
      if (D > 0.6 && !piu && ring !== 2) for (let i = 0; i < Math.floor((s1 - s0) / 1.6); i++) {   // un vaso ogni tanto
        const h = caso(R.sd + i, f * 7 + Math.round(s0)); if (h > 0.25) continue; const x = s0 + 0.4 + i * 1.6 + h * 2, v = VERDE[Math.floor(h * 99) % 3], y1 = ys + 0.22, y2 = y1 + 0.35 + h; trave(x - 0.12, x + 0.12, din - 0.32, din - 0.08, ys, y1, COTTO, 7);
        G.q(P(x - 0.25, din - 0.2, y1 - 0.05), P(x + 0.25, din - 0.2, y1 - 0.05), P(x + 0.25, din - 0.2, y2), P(x - 0.25, din - 0.2, y2), nn, v, 7, 0.64, 1.17, 0.05, 0.95); G.q(P(x, din - 0.42, y1 - 0.05), P(x, din + 0.02, y1 - 0.05), P(x, din + 0.02, y2), P(x, din - 0.42, y2), nd, v, 7, 0.64, 1.17, 0.05, 0.95); }
    }
    yield;
  }
  // davanzali: sporgono sei centimetri (ai piani alti da sopra non si vedono: solo davanti, sotto e fianchi)
  for (const c of col) for (let f = 0; f < Math.min(c.t.length, Q.nU); f++) { const a = AP[Math.max(0, LETTERE.indexOf(c.t[f]))], y = Y(f + 1) + a[0] * k, x = c.w / 2 + (M.k ? 0.17 : 0.08); if (a[0] > 0.9 && c.t[f] !== 'o' && y < yt) { const r = rientro(c.c, y + 0.5); trave(c.c - x, c.c + x, -r, 0.06 - r, y - 0.055, y, CH, f < 1 ? 15 : 11); } }
  for (const g of giu) if (g.y > 0.6) trave(g.c - g.w / 2 - 0.08, g.c + g.w / 2 + 0.08, 0, 0.06, M.ge + g.y - 0.055, M.ge + g.y, CH, 15);
  yield;
  if (M.T && M.T[3] >= 0 && L.L > 0.6) { const D = M.T[1] ? M.T[1] / 100 - 0.12 : -0.12, z = yt + (M.T[1] ? 0.15 : 0), a = M.T[1] ? -(M.t ? M.t[0] / 100 : 0) + 0.12 : 0.1, b = M.T[1] ? L.L + (M.t ? M.t[1] / 100 : 0) - 0.12 : L.L - 0.1, h = M.T[1] ? 1 : 0.45, c = cl(M.T[3]); G.q(P(a, D, z), P(b, D, z), P(b, D, z + h), P(a, D, z + h), nn, c, 0, 0, Math.max(1, Math.round((b - a) / TM)) * TM, 1 - h || 0, 1); trave(a, b, D - 0.02, D + 0.02, z + h - 0.03, z + h, c, 15); }   // ringhiera del terrazzo
  for (const x of extra) {
    const p = x[1];
    if (x[0] === 'tenda') {   // teli a righe che scendono da un cassonetto; al piano terra dall'architrave delle vetrine, sotto l'insegna
      const a0 = x[2] / 100, a1 = x[3] / 100, T = [cl(x[4]), cl(x[5] < 0 ? x[4] : x[5])], yA = p < 1 ? M.ge + Math.min(M.ht - 0.12, Math.max(0, ...giu.filter((g) => g.s1 > a0 + 0.1 && g.s0 < a1 - 0.1).map((g) => g.y + g.h * (g.y ? 0 : 1))) || 3.1) : Y(p) + 2.75 * k, b = balc.find((b) => p >= b.p0 && p <= b.p1 && b.s1 > a0 && b.s0 < a1), D = x[6] > 0 ? x[6] / 100 : p < 1 ? 1.2 : b ? b.D + 0.12 : 0.9, yB = yA - 0.42 * D - (p < 1 ? 0 : 0.35), nt = [n[0] * 0.6, 0.8, n[1] * 0.6], N = Math.max(2, Math.round((a1 - a0) / 0.3)); if (!libero(L, a0, a1, D, yB)) continue;
      trave(a0 - 0.03, a1 + 0.03, 0, 0.12, yA - 0.02, yA + 0.1, cl(0xd9d6cc), 15); for (let r = 0; r < N; r++) { const x0 = a0 + (a1 - a0) * r / N, x1 = a0 + (a1 - a0) * (r + 1) / N, c = T[r & 1]; G.q(P(x0, 0.05, yA), P(x1, 0.05, yA), P(x1, D, yB), P(x0, D, yB), nt, c); G.q(P(x0, D, yB - 0.2), P(x1, D, yB - 0.2), P(x1, D, yB), P(x0, D, yB), nn, mul(c, 0.95)); }
    } else if (x[0] === 'tettoia') {   // lastra traslucida inclinata, su due bracci
      const a = x[2] / 100, b = x[3] / 100, D = x[4] / 100, y = Y(p) + 2.62 * k, c = cl(x[5] < 0 ? 0xe2d9a8 : x[5]), nt = [n[0] * 0.25, 0.97, n[1] * 0.25]; G.q(P(a, 0.02, y), P(b, 0.02, y), P(b, D, y - 0.3), P(a, D, y - 0.3), nt, c); trave(a, b, D - 0.03, D, y - 0.35, y - 0.29, FERRO[7], 15); for (const s of [a + 0.03, b - 0.03]) trave(s - 0.02, s + 0.02, 0, D, y - 0.36, y - 0.32, FERRO[0], 15);
    } else if (x[0] === 'clima') {
      const s = x[2] / 100, y = p < 1 ? M.ge + 2.5 : Y(p) + 0.32; if (!balc.some((b) => p >= b.p0 && p <= b.p1 && s > b.s0 && s < b.s1) && !libero(L, s - 0.4, s + 0.4, 0.38, y)) continue; const r = p < 1 ? 0 : rientro(s, y + 0.3); trave(s - 0.4, s + 0.4, 0.05 - r, 0.35 - r, y, y + 0.56, CLIMA, 14);
      G.q(P(s - 0.4, 0.35 - r, y), P(s + 0.4, 0.35 - r, y), P(s + 0.4, 0.35 - r, y + 0.56), P(s - 0.4, 0.35 - r, y + 0.56), nn, CLIMA, 7, 0.02, 0.58, 0.12, 0.88); for (const d of [-0.28, 0.28]) trave(s + d - 0.02, s + d + 0.02, -r, 0.34 - r, y - 0.05, y, FERRO[0], 11);
    } else if (x[0] === 'pluviale') {   // tubo e collari
      const s = Math.max(0.08, Math.min(L.L - 0.08, p / 100)), c = cl(x[2] < 0 ? 0x8a6a52 : x[2]); if (sb) trave(s - 0.05, s + 0.05, 0.03, 0.12, ya + 0.25, R.y1 - 0.2, c, 3); trave(s - 0.05, s + 0.05, 0.03, 0.12, M.ge - 0.2, sb ? ya + 0.25 : R.y1 - 0.2, c, 3); for (let y = M.ge + 1.6; y < R.y1 - 0.5; y += 2.6) trave(s - 0.065, s + 0.065, 0, 0.135, y, y + 0.05, mul(c, 0.8), 15);
    } else if (x[0] === 'parabola') {   // un disco inclinato verso il cielo, su un braccetto
      const s = x[2] / 100, y = Y(Math.max(1, p)) + 1.5, c = cl(0xdcdcd6), nx = [n[0] * 0.89, 0.45, n[1] * 0.89], U = (a) => P(s + Math.cos(a) * 0.36, 0.42 - Math.sin(a) * 0.162, y + Math.sin(a) * 0.32); trave(s - 0.02, s + 0.02, 0, 0.4, y - 0.02, y + 0.02, FERRO[0], 15); trave(s - 0.015, s + 0.015, 0.4, 0.75, y - 0.28, y - 0.25, FERRO[0], 15);
      for (let a = 0; a < 5; a++) { const A = a * Math.PI / 5, B = A + Math.PI / 5; G.q(U(A), U(B), U(A + Math.PI), U(B + Math.PI), nx, mul(c, 0.94 + 0.02 * a)); }
    } else if (x[0] === 'divisorio') { const s = x[2] / 100, b = balc.find((q) => p >= q.p0 && p <= q.p1 && s > q.s0 && s < q.s1); const r = -rientro(s, Y(p) + 1); if (b) G.q(P(s, r, Y(p) + 0.18), P(s, b.D - 0.05, Y(p) + 0.18), P(s, b.D - 0.05, Y(p) + 1.75), P(s, r, Y(p) + 1.75), nd, FERRO[0], 3, 0, TM, 0, 1); }   // vetro retinato fra due alloggi
  }
}
