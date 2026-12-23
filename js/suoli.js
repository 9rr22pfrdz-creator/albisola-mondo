// Suoli dal vero (gt62): i materiali di marciapiedi e piazze, i segni dipinti a terra e i dati di tools/suoli.py (chiave su dei riquadri).
// Un solo mazzo di trame (MATERIALI, una per strato) per il terreno e per i marciapiedi rialzati: la stessa funzione lastrico() le stende
// nel verso della via, così fra piano e rialzo il disegno continua. Quale materiale c'è in ogni punto lo dice una mappa di 256 x 256 per
// riquadro. STOP, BUS, triangoli, tombini e caditoie stanno in un foglio unico sul materiale delle strisce: nessuna chiamata di disegno in più.
import * as THREE from 'three';

export const MATERIALI = ['lastre grigie', 'piastrelle vecchie', 'fasce di pietra e porfido', 'autobloccanti rossi', 'piastrelle rosse rigate', 'porfido ad archi', 'ardesia in diagonale', 'ciottoli', 'mosaico di ciottoli',
  'asfalto chiaro screpolato', 'mattoncini ocra e rosa', 'asfalto di marciapiede', 'terra e prato', 'porfido a lastre', 'rossi con la striscia di prato'];
const LATO = [2.4, 2.4, 2.4, 1.6, 2.0, 2.56, 2.4, 1.2, 3.2, 6.0, 1.6, 3.0, 2.4, 2.4, 13.0, 1.2];   // metri per ripetizione; 14 = crepe e rappezzi dell'asfalto, 15 = pietra dei cordoli
const N_ = LATO.length;

const h2 = (a, b, c = 0) => { let x = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
function caso(s) { let a = s * 7919 + 13; return () => { a = (Math.imul(a, 1664525) + 1013904223) | 0; return (a >>> 8) / 16777216; }; }

// ---------------------------------------------------------------- le trame, S pixel di lato
function strati(S, sett) {
  const out = new Uint8Array(S * S * 4 * N_), k = S / 512;
  // punto per punto: f(x, y) in pixel da 512 riempie c = [r, g, b]
  const punti = (n, f) => { const o = n * S * S * 4, c = [0, 0, 0]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { f(x / k, y / k, c); const g = 0.94 + 0.12 * h2(x, y, n), q = o + (y * S + x) * 4; out[q] = c[0] * g; out[q + 1] = c[1] * g; out[q + 2] = c[2] * g; out[q + 3] = 255; } };
  const tela = (n, f) => { const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(k, k); f(g, caso(n + 1)); const p = g.getImageData(0, 0, S, S).data; for (let q = 0; q < S * S * 4; q++) out[n * S * S * 4 + q] = p[q]; };
  const velo = (g, r, n, a, col = '0,0,0') => { for (let i = 0; i < n; i++) { const x = r() * 512, y = r() * 512, s = 20 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, `rgba(${col},${a * r()})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.save(); g.translate(dx, dy); g.fillRect(x - s, y - s, s * 2, s * 2); g.restore(); } } };
  // lastre a corsi: larghe w e alte h (pixel), sfalsate di sf, fuga f
  const lastre = (n, w, h, sf, fuga, col, buio) => punti(n, (x, y, c) => {
    const j = Math.floor(y / h), xx = x + (j % 2) * sf * w, nx = Math.round(512 / w), i = mod(Math.floor(xx / w), nx), u = mod(xx, w), v = mod(y, h), e = Math.min(u, w - u, v, h - v), t = h2(i, j, n), b = h2(i, j, n + 40); col(t, b, x, y, c);
    const m = e < fuga ? buio : e < fuga * 2.2 ? (1 + buio) / 2 : 1; c[0] *= m; c[1] *= m; c[2] *= m; });
  lastre(0, 128, 85.334, 0.5, 1.6, (t, b, x, y, c) => { const v = 158 + t * 22 + 5 * Math.sin(x * 0.0736 + y * 0.0491 + b * 6); c[0] = v; c[1] = v; c[2] = v - 5 - b * 5; }, 0.68);
  punti(1, (x, y, c) => {   // piastrelle quadrate di gres, rigate, scolorite
    const w = 512 / 12, i = Math.floor(x / w), j = Math.floor(y / w), u = mod(x, w), v = mod(y, w), e = Math.min(u, w - u, v, w - v), t = h2(i, j, 1), s = mod((i + j) % 2 ? v : u, w / 4), m = (e < 1.4 ? 0.62 : 1) * (s < 1.6 ? 0.84 : 1);
    c[0] = (146 + t * 24) * m; c[1] = (103 + t * 18) * m; c[2] = (87 + t * 15) * m; });
  punti(2, (x, y, c) => {   // corso Mazzini: di traverso alla camminata una fascia di pietra chiara (1,55 m) e una di porfido (0,85 m)
    const X = 330; if (x < X) { const w = X / 3, h = 128, i = Math.floor(x / w), yy = y + (i % 2) * 64, j = mod(Math.floor(yy / h), 4), u = mod(x, w), v = mod(yy, h), e = Math.min(u, w - u, v, h - v), t = h2(i, j, 2), m = e < 1.5 ? 0.66 : 1; const q = (166 + t * 24) * m; c[0] = q; c[1] = q * 0.985; c[2] = q * 0.94; return; }
    const w = 182 / 6, h = 42.667, i = Math.floor((x - X) / w), yy = y + (i % 2) * 21, j = mod(Math.floor(yy / h), 12), u = mod(x - X, w), v = mod(yy, h), e = Math.min(u, w - u, v, h - v), t = h2(i, j, 22), m = e < 1.8 ? 0.58 : 1; c[0] = (106 + t * 30) * m; c[1] = (86 + t * 24) * m; c[2] = (81 + t * 22) * m; });
  // autobloccanti a spina di pesce, mattoni 10 x 20 cm (32 x 64 pixel)
  const spina = (n, col) => punti(n, (x, y, c) => {
    const B = 32, a = Math.floor(x / B), b = Math.floor(y / B), s = mod(a - b, 4); let i = a, j = b, or = s < 2;   // or: mattone steso lungo x
    if (or) { if (s === 1) i = a - 1; } else if (s === 2) j = b - 1;                                      // cella del capo del mattone
    let u = x - i * B, v = y - j * B, W = or ? 64 : 32, H = or ? 32 : 64; const e = Math.min(u, W - u, v, H - v), t = h2(mod(i, 16), mod(j, 16), n + (or ? 0 : 7)), m = e < 1.5 ? 0.6 : e < 3.4 ? 0.86 : 1; col(t, c); c[0] *= m; c[1] *= m; c[2] *= m; });
  spina(3, (t, c) => { c[0] = 120 + t * 32; c[1] = 88 + t * 23; c[2] = 79 + t * 19; });
  punti(4, (x, y, c) => {   // piastrelle rosse 25 cm con sei scanalature scure
    const w = 64, i = Math.floor(x / w), j = Math.floor(y / w), u = mod(x, w), v = mod(y, w), e = Math.min(u, w - u, v, w - v), t = h2(i, j, 4), s = mod(v + 5.3, w / 6), m = (e < 1.3 ? 0.55 : 1) * (s < 2.6 ? 0.66 : 1); c[0] = (122 + t * 22) * m; c[1] = (84 + t * 15) * m; c[2] = (77 + t * 13) * m; });
  tela(5, (g) => { g.drawImage(sett, 0, 0, 512, 512); });
  lastre(6, 128, 85.334, 0.5, 2, (t, b, x, y, c) => { const v = 98 + t * 24 + 6 * Math.sin(y * 0.0982 + b * 6 + x * 0.0245); c[0] = v * 0.97; c[1] = v * 1.02; c[2] = v * 1.08; }, 0.62);
  // ciottoli tondi: la cella più vicina su una griglia mossa
  const ciottoli = (n, P, col) => punti(n, (x, y, c) => {
    const G = 512 / P, a = Math.floor(x / G), b = Math.floor(y / G); let d = 9e9, d2 = 9e9, bi = 0, bj = 0; for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) { const p = mod(i, P), q = mod(j, P), cx = (i + 0.22 + 0.56 * h2(p, q, n)) * G - x, cy = (j + 0.22 + 0.56 * h2(p, q, n + 1)) * G - y, r = cx * cx + cy * cy; if (r < d) { d2 = d; d = r; bi = i; bj = j; } else if (r < d2) d2 = r; }
    const e = (Math.sqrt(d2) - Math.sqrt(d)) / G, m = e < 0.12 ? 0.5 : Math.min(1.06, 0.72 + e * 0.9); col((bi + 0.5) * G, (bj + 0.5) * G, h2(mod(bi, P), mod(bj, P), n + 2), c); c[0] *= m; c[1] *= m; c[2] *= m; });
  ciottoli(7, 20, (x, y, t, c) => { const v = 112 + t * 58; c[0] = v; c[1] = v * 0.99; c[2] = v * 0.95; });
  ciottoli(8, 90, (x, y, t, c) => {   // losanghe allungate bianche e nere, con un anello del colore opposto nel mezzo: disegno nostro
    const u = x / 128, v = y / 256, a = Math.floor(u + v), b = Math.floor(u - v), fu = (mod(u + v, 1) - 0.5), fv = (mod(u - v, 1) - 0.5), px = (fu + fv) / 2 * 128, py = (fu - fv) / 2 * 256, r = Math.hypot(px, py); let bianco = mod(a + b, 2) === 0;
    if (r > 17 && r < 25 || r < 8) bianco = !bianco; const q = bianco ? 186 + t * 34 : 50 + t * 26; c[0] = q; c[1] = q * 0.985; c[2] = q * (bianco ? 0.93 : 1); });
  const crepa = (g, r, n, L, w, col) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { let x = r() * 512, y = r() * 512, a = r() * 6.28; const P = [[x, y]]; for (let s = 0; s < L; s++) { const b = a + (r() - 0.5) * 1.5; a += (r() - 0.5) * 0.18; x += Math.cos(b) * 7; y += Math.sin(b) * 7; P.push([x, y]); } for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.lineWidth = w * (0.6 + r() * 0.7); g.beginPath(); P.forEach(([p, q], e) => (e ? g.lineTo(p + dx, q + dy) : g.moveTo(p + dx, q + dy))); g.stroke(); } } };
  const grana = (g, r, n, a) => { for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); } };
  tela(9, (g, r) => { g.fillStyle = '#93928e'; g.fillRect(0, 0, 512, 512); velo(g, r, 26, 0.1); velo(g, r, 16, 0.14, '255,255,250'); grana(g, r, 9000, 0.16); crepa(g, r, 5, 46, 1.5, 'rgba(56,54,52,.6)'); crepa(g, r, 9, 14, 1, 'rgba(66,64,60,.4)'); });
  lastre(10, 51.2, 32, 0.5, 1.4, (t, b, x, y, c) => { c[0] = 158 + t * 28; c[1] = 122 + t * 24 + b * 10; c[2] = 98 + t * 20 + b * 14; }, 0.6);
  tela(11, (g, r) => { g.fillStyle = '#85868a'; g.fillRect(0, 0, 512, 512); velo(g, r, 20, 0.09); velo(g, r, 14, 0.09, '255,255,255'); grana(g, r, 14000, 0.2); crepa(g, r, 2, 22, 1.3, 'rgba(45,45,45,.45)'); });
  tela(12, (g, r) => { g.fillStyle = '#6b5a42'; g.fillRect(0, 0, 512, 512); velo(g, r, 20, 0.2); for (let i = 0; i < 5200; i++) { const x = r() * 512, y = r() * 512, s = r(); if (Math.sin(x * 0.0245) + Math.sin(y * 0.0368 + 2) + Math.sin((x + y) * 0.01227) < -1.1 + s) continue; g.strokeStyle = `rgb(${70 + s * 46},${98 + s * 40},${44 + s * 22})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y - 4 - r() * 9); g.stroke(); } });
  lastre(13, 64, 42.667, 0.5, 1.8, (t, b, x, y, c) => { c[0] = 103 + t * 34; c[1] = 82 + t * 26; c[2] = 77 + t * 22 + b * 8; }, 0.55);
  // asfalto: rappezzi larghi appena più chiari o più scuri, crepe lunghe, un taglio richiuso; la media è il grigio di mezzo
  tela(14, (g, r) => { g.fillStyle = '#bcbcbc'; g.fillRect(0, 0, 512, 512); velo(g, r, 14, 0.12); velo(g, r, 14, 0.14, '255,255,255'); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(70, 40, 96, 60); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(310, 330, 64, 130); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 226, 512, 17); crepa(g, r, 4, 40, 1.5, 'rgba(40,40,42,.55)'); crepa(g, r, 9, 13, 1, 'rgba(50,50,52,.4)'); });
  tela(15, (g, r) => { g.fillStyle = '#b9b5ab'; g.fillRect(0, 0, 512, 512); velo(g, r, 16, 0.1); grana(g, r, 9000, 0.16); });
  return out;
}

export const GLSL = `
      uniform highp sampler2DArray tLast;
      const float LATO[${N_}] = float[${N_}](${LATO.map((v) => v.toFixed(3)).join(',')});
      vec3 trama(vec2 p, vec2 dx, vec2 dy, int m){ float s = 1.0 / LATO[m]; return textureGrad(tLast, vec3(p * s, float(m)), dx * s, dy * s).rgb; }
      // w punto del mondo (coi suoi gradienti), m materiale, a verso della via in gradi, d metri dal cordolo o dal muro
      vec3 lastrico(vec2 w, vec2 dx, vec2 dy, float mf, float a, float d){
        int m = int(mf + 0.5); a = radians(a); if (m == 6 && d > 0.5) a += 0.7854; float c = cos(a), s = sin(a); mat2 R = mat2(c, -s, s, c); vec2 p = R * w;
        if (m == 2) { if (d < 0.45) m = 13; } else if (m == 6) { if (d < 0.5) m = 7; } else if (m == 8) { if (d < 0.5) m = 7; }
        else if (m == 14) { float l = fract(p.x / 11.0); m = d > 0.15 && d < 1.35 && l < 0.8 ? (d > 0.26 && d < 1.24 && l > 0.01 && l < 0.79 ? 12 : 15) : 3; }
        return trama(p, R * dx, R * dy, m);
      }`;

export function lastrico(T, q = 'mid') {
  const S = q === 'low' ? 256 : 512, tx = new THREE.DataArrayTexture(strati(S, T.sett.image), S, S, N_);
  tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.anisotropy = q === 'low' ? 2 : 6; tx.needsUpdate = true; return tx;
}
// marciapiedi rialzati e cordoli: un materiale solo, aM = [materiale, verso in gradi, metri dal cordolo]
export function matMarciapiede(tLast) {
  const M = new THREE.MeshLambertMaterial();
  M.onBeforeCompile = (sh) => {
    sh.uniforms.tLast = { value: tLast };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM; flat varying vec2 vMa; varying float vMd; varying vec3 vWm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMa = aM.xy; vMd = aM.z; vWm = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec2 vMa; varying float vMd; varying vec3 vWm;' + GLSL)
      .replace('#include <color_fragment>', `vec2 wm = vMa.x > 14.5 ? vWm.xz + vWm.y : vWm.xz; diffuseColor.rgb *= lastrico(wm, dFdx(wm), dFdy(wm), vMa.x, vMa.y, vMd);`);
  };
  M.customProgramCacheKey = () => 'marciapiede1'; return M;
}

// ---------------------------------------------------------------- mappa dei materiali di un riquadro
let UNO = null;
export function mappaMateriali(d) {
  const s = d.su && d.su.mt; if (!s) return UNO || (UNO = fai(new Uint8Array(2), 1));
  const [pal, r] = s, A = new Uint8Array(256 * 256 * 2); let q = 0; for (let i = 0; i < r.length; i += 2) { const p = pal[r[i]], a = p[0], b = Math.round(p[1] / 3); for (let n = r[i + 1]; n-- > 0;) { A[q++] = a; A[q++] = b; } }
  return fai(A, 256);
}
function fai(A, n) { const t = new THREE.DataTexture(A, n, n, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
// nel terreno: fra i quattro pixel attorno vince il materiale che pesa di più, così i confini vengono morbidi e non a scalini
export const GLSL_MAPPA = `
      uniform highp sampler2D tMat;
      vec2 matAt(vec2 uv){
        ivec2 S = textureSize(tMat, 0); vec2 p = vec2(uv.x, 1.0 - uv.y) * vec2(S) - 0.5; ivec2 i = ivec2(floor(p)), Z = ivec2(0), U = S - 1; vec2 f = p - vec2(i);
        vec2 a = texelFetch(tMat, clamp(i, Z, U), 0).rg, b = texelFetch(tMat, clamp(i + ivec2(1, 0), Z, U), 0).rg, c = texelFetch(tMat, clamp(i + ivec2(0, 1), Z, U), 0).rg, e = texelFetch(tMat, clamp(i + 1, Z, U), 0).rg;
        float wa = (1.0 - f.x) * (1.0 - f.y), wb = f.x * (1.0 - f.y), wc = (1.0 - f.x) * f.y, we = f.x * f.y;
        float sa = wa + (b == a ? wb : 0.0) + (c == a ? wc : 0.0) + (e == a ? we : 0.0), sb = wb + (a == b ? wa : 0.0) + (c == b ? wc : 0.0) + (e == b ? we : 0.0), sc = wc + (a == c ? wa : 0.0) + (b == c ? wb : 0.0) + (e == c ? we : 0.0), se = we + (a == e ? wa : 0.0) + (b == e ? wb : 0.0) + (c == e ? wc : 0.0);
        vec2 r = sa >= sb && sa >= sc && sa >= se ? a : sb >= sc && sb >= se ? b : sc >= se ? c : e; return floor(r * 255.0 + 0.5) * vec2(1.0, 3.0);
      }`;

// ---------------------------------------------------------------- segni a terra
const FOGLIO = { STOP: [128, 0, 384, 256], BUS: [512, 0, 256, 256], TRI: [768, 0, 128, 256], TOM: [0, 256, 256, 256], CAD: [256, 256, 192, 256] };
export function foglioSegni() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'), r = caso(5);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 112, 240);   // la casella bianca delle righe piene, nell'angolo delle uv a zero
  const testo = (t, [x, y, w, h]) => { g.save(); g.translate(x + w / 2, y + h / 2); g.font = 'bold 200px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(t).width; g.scale((w - 16) / m, (h - 10) / 150); g.fillStyle = '#fff'; g.fillText(t, 0, 12); g.restore(); };
  testo('STOP', FOGLIO.STOP); testo('BUS', FOGLIO.BUS);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(772, 6); g.lineTo(892, 6); g.lineTo(832, 250); g.fill();
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.65})`; g.fillRect(128 + r() * 768, r() * 256, 2 + r() * 7, 1 + r() * 4); }   // vernice consumata
  g.globalCompositeOperation = 'source-over';
  g.save(); g.translate(128, 384); const c = (a, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, a, 0, 7); g.fill(); }; c(124, '#4b4a47'); c(112, '#2b2b2b'); c(108, '#58554f'); g.fillStyle = '#403e3a'; for (let y = -96; y < 100; y += 24) for (let x = -96; x < 100; x += 24) if (Math.hypot(x, y) < 92) g.fillRect(x - 8, y - 8, 15, 15); c(9, '#222'); g.restore();
  g.fillStyle = '#6a6862'; g.fillRect(258, 258, 188, 252); g.fillStyle = '#17181a'; for (let i = 0; i < 9; i++) g.fillRect(274, 274 + i * 26, 156, 13);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
// aggiunge i segni alla mesh delle strisce: P posizioni, C colori, U uv (stesso indice), quota(x, z)
export function posaSegni(sg, P, C, U, quota) {
  while (U.length < P.length / 3 * 2) U.push(0.03, 0.03);
  for (const [k, x, z, a, w, h] of sg || []) {
    const F = FOGLIO[k]; if (!F) continue; const fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx, n = h > 1.4 ? 2 : 1, y0 = k === 'TOM' || k === 'CAD' ? 0.024 : 0.037, c = k === 'TOM' || k === 'CAD' ? [1, 1, 1] : [0.8, 0.8, 0.78];
    const V = (u, v) => { const s = (u - 0.5) * w, t = (0.5 - v) * h, X = x + rx * s + fx * t, Z = z + rz * s + fz * t; P.push(X, quota(X, Z) + y0, Z); C.push(...c); U.push((F[0] + 3 + u * (F[2] - 6)) / 1024, (F[1] + 3 + v * (F[3] - 6)) / 512); };
    for (let i = 0; i < n; i++) { const a0 = i / n, a1 = (i + 1) / n; V(0, a0); V(1, a1); V(1, a0); V(0, a0); V(0, a1); V(1, a1); }
  }
}

// ---------------------------------------------------------------- i dati nuovi dentro quelli del riquadro (una volta sola)
export function unisci(d) {
  const s = d.su; if (!s || s.ok) return d; s.ok = 1; const no = s.no || {}, vicino = (L, x, z, r) => L.some((q) => Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r);
  d.sw = (s.sw || []).map(([m, w, p, a, f]) => { let x = d.ox, z = d.oz; const o = []; for (let i = 0; i < p.length; i += 2) o.push(x += p[i] / 100, z += p[i + 1] / 100); return [m, w.map((v) => v / 10), o, a, f]; }); if (no.dec) { const Z = new Set(no.dec); d.dec = d.dec.filter((_, i) => !Z.has(i)); }
  if (s.dec) d.dec = d.dec.concat(s.dec);
  if (no.trees || s.cars) d.trees = (d.trees || []).filter((t) => !(no.trees && vicino(no.trees, t[0], t[1], 0.3)) && !(s.cars && vicino(s.cars, t[0], t[1], 1.1) && !(s.ai && vicino(s.ai, t[0], t[1], 1.3))));
  d.nc = d.cars.length; if (s.cars) d.cars = d.cars.concat(s.cars);   // in coda: i numeri di quelle di prima (auto già prese) restano gli stessi
  if (s.pr) for (const p of d.props || []) for (const q of s.pr) if (Math.abs(p[0] - q[0]) < 0.06 && Math.abs(p[1] - q[1]) < 0.06) { p[0] = q[2]; p[1] = q[3]; break; }
  return d;
}

// ---------------------------------------------------------------- marciapiedi rialzati: H alto 13 cm, cordolo di pietra di 18, aiuole col bordo tutt'attorno
// strisce [materiale, larghezze, punti, verso in gradi, 1 scivolo all'inizio + 2 alla fine + 4 chiusa]; larghezza sotto zero = lì il bordo
// lontano scende a terra (di là la piazza continua). Torna la mesh (o null) e riempie t.swGrid
export function marciapiedi(t, sw, quota0, mat, C3 = THREE) {
  const X1 = t.ox + 199.99, Z1 = t.oz + 199.99, quota = (x, z) => quota0(Math.max(t.ox, Math.min(X1, x)), Math.max(t.oz, Math.min(Z1, z)));   // mai la quota grossolana di un riquadro che non c'è ancora
  t.swGrid = null; if (!sw || !sw.length) return null; const H = 0.13, KW = 0.18, CELL = 8, grid = new Map(), segs = [], P = [], A = [];
  const v = (p, m, a, d) => { P.push(p[0], p[1], p[2]); A.push(m, a, d); }, quad = (a, b, c, e, m, g, da = 9, db = 9, dc = db, de = da) => { v(a, m, g, da); v(b, m, g, db); v(c, m, g, dc); v(a, m, g, da); v(c, m, g, dc); v(e, m, g, de); };   // a, e vicino al cordolo; b, c lontano
  for (const [m, W, p0, an = 0, fl = 0] of sw) {
    const Q = []; for (let q = 0; q * 2 < p0.length; q++) Q.push([p0[q * 2], p0[q * 2 + 1], Array.isArray(W) ? W[q] : W, 1]); if (Q.length < 2) continue;
    // scivoli: l'ultimo metro scende fino a due dita, dove cominciano le strisce o un passo
    const scivolo = (L) => { L[0][3] = 0.12; let r = 0.95; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > r + 0.1) { const k = r / l; L.splice(i, 0, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] < 0 || b[2] < 0 ? -(Math.abs(a[2]) * (1 - k) + Math.abs(b[2]) * k) : a[2] * (1 - k) + b[2] * k, 1]); return; } r -= l; if (r < 0.1) return; b[3] = Math.min(1, 0.12 + 0.88 * (1 - r / 0.95)); } };
    if (m !== 12) { if (fl & 1) scivolo(Q); if (fl & 2) { Q.reverse(); scivolo(Q); Q.reverse(); } }
    const n = Q.length, chiusa = fl & 4, nrm = [], V = [], dir = (e) => { const a = Q[e], b = Q[e + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; };
    for (let q = 0; q < n; q++) { const a = dir(q ? q - 1 : chiusa ? n - 2 : 0), b = dir(q < n - 1 ? q : chiusa ? 0 : n - 2), x = a[0] + b[0], z = a[1] + b[1], L = Math.hypot(x, z) || 1; nrm.push([x / L, z / L]); }
    for (let q = 0; q < n; q++) {
      const [x, z, w0, hk] = Q[q], w = Math.abs(w0), [rx, rz] = nrm[q], g0 = quota(x, z), h = H * hk, xo = x + rx * w, zo = z + rz * w, gv = quota(xo, zo), go = Math.max(g0 - 0.05, Math.min(g0 + 0.12 * w, gv));   // segue il cordolo, mai il versante
      V.push({ w, lo: [x, g0 - 0.06, z], k0: [x, g0 + h, z], k1: [x + rx * KW, g0 + h + 0.003, z + rz * KW], o: [xo, w0 < 0 ? gv + 0.012 : go + h, zo], ol: [xo, Math.min(gv, go) - 0.06, zo] });
    }
    for (let q = 0; q + 1 < n; q++) {
      const a = V[q], b = V[q + 1], A0 = Q[q], B0 = Q[q + 1], ax = A0[0], az = A0[1], bx = B0[0], bz = B0[1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.02) continue;
      quad(a.k1, a.o, b.o, b.k1, m, an, KW, a.w, b.w, KW); quad(a.k0, a.k1, b.k1, b.k0, 15, an); quad(a.lo, a.k0, b.k0, b.lo, 15, an); if (A0[2] > 0 || B0[2] > 0) quad(a.o, a.ol, b.ol, b.o, 15, an);
      const w = Math.max(a.w, b.w);
      if (m === 12) { const D = (p, s, e) => [p[0] + nrm[q][0] * s + e[0], p[1] + 0.02, p[2] + nrm[q][1] * s + e[1]], u = [dx / L * KW, dz / L * KW], O = [0, 0], M = [-u[0], -u[1]];
        quad(D(a.k0, w - KW, O), D(a.k0, w, O), D(b.k0, w, O), D(b.k0, w - KW, O), 15, an); quad(D(a.k0, 0, O), D(a.k0, w, O), D(a.k0, w, u), D(a.k0, 0, u), 15, an); quad(D(b.k0, 0, M), D(b.k0, w, M), D(b.k0, w, O), D(b.k0, 0, O), 15, an); }
      if (L < 0.05) continue;
      const id = segs.length; segs.push([ax, az, dx / L, dz / L, -dz / L, dx / L, L, A0[2], B0[2], A0[3], B0[3]]); const x0 = Math.min(ax, bx) - w, x1 = Math.max(ax, bx) + w, z0 = Math.min(az, bz) - w, z1 = Math.max(az, bz) + w;
      for (let ci = Math.floor((x0 - t.ox) / CELL); ci <= Math.floor((x1 - t.ox) / CELL); ci++) for (let cj = Math.floor((z0 - t.oz) / CELL); cj <= Math.floor((z1 - t.oz) / CELL); cj++) { const key = ci * 1000 + cj; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(id); }
    }
    if (!chiusa) for (const [E, s] of [[V[0], 1], [V[n - 1], 0]]) s ? quad(E.k0, E.lo, E.ol, E.o, 15, an) : quad(E.k0, E.o, E.ol, E.lo, 15, an);   // testate
  }
  t.swGrid = { grid, segs, CELL, H }; if (!mat) return null;
  const g = new C3.BufferGeometry(); g.setAttribute('position', new C3.Float32BufferAttribute(P, 3)); g.setAttribute('aM', new C3.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); return new C3.Mesh(g, mat);
}
// quanto il marciapiede rialza il punto (0 se fuori)
export function rialzo(t, x, z) {
  const S = t.swGrid; if (!S) return 0; const l = S.grid.get(Math.floor((x - t.ox) / S.CELL) * 1000 + Math.floor((z - t.oz) / S.CELL)); if (!l) return 0; let h = 0;
  for (const id of l) {
    const [ax, az, ux, uz, rx, rz, L, wa, wb, ha, hb] = S.segs[id], px = x - ax, pz = z - az, al = px * ux + pz * uz, ac = px * rx + pz * rz; if (al < -0.05 || al > L + 0.05 || ac < 0) continue;
    const k = Math.max(0, Math.min(1, al / L)), w = Math.abs(wa) * (1 - k) + Math.abs(wb) * k; if (ac > w) continue;
    const f = ac / w, v = S.H * (ha + (hb - ha) * k) * (1 - f * ((wa < 0 ? 1 - k : 0) + (wb < 0 ? k : 0))); if (v > h) h = v;
  }
  return h;
}
