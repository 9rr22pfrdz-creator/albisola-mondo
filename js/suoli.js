// Suoli dal vero (gt62): i materiali di marciapiedi e piazze, i segni dipinti a terra e i dati di tools/suoli.py (chiave su dei riquadri).
// Un solo mazzo di trame (MATERIALI, una per strato) per il terreno e per i marciapiedi rialzati: la stessa funzione lastrico() le stende
// nel verso della via, così fra piano e rialzo il disegno continua. Quale materiale c'è in ogni punto lo dice una mappa di 256 x 256 per
// riquadro. STOP, BUS, triangoli, tombini e caditoie stanno in un foglio unico sul materiale delle strisce: nessuna chiamata di disegno in più.
import { soloScheda } from './leggera.js?v=gt102';
import * as THREE from 'three';
import { solida, solidaA } from './solida.js?v=gt102';
import { innesta, righe, piantaA, alzata, libera } from './pianta.js?v=gt102';

export const MATERIALI = ['lastre grigie', 'piastrelle vecchie', 'fasce di pietra e porfido', 'autobloccanti rossi', 'piastrelle rosse rigate', 'porfido ad archi', 'ardesia in diagonale', 'ciottoli', 'mosaico di ciottoli',
  'asfalto chiaro screpolato', 'mattoncini ocra e rosa', 'asfalto di marciapiede', 'terra e prato', 'porfido a lastre', 'rossi con la striscia di prato', '', 'autobloccanti grigi', 'asfalto rosso scuro', 'ghiaia', 'quadrotti di cemento', 'prato corto', 'ciottoli chiari sciolti'];
const LATO = [2.4, 2.4, 2.4, 1.6, 2.0, 2.56, 2.4, 1.2, 3.2, 6.0, 1.6, 3.0, 2.4, 2.4, 11.0, 1.2, 1.6, 3.0, 1.6, 2.4, 2.6, 1.8];   // metri per ripetizione; 14 = asfalto della carreggiata (rosso macchie larghe, verde rappezzi, alfa crepe), 15 = pietra dei cordoli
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
  lastre(0, 128, 85.334, 0.5, 1.6, (t, b, x, y, c) => { const v = 136 + t * 24 + 5 * Math.sin(x * 0.0736 + y * 0.0491 + b * 6); c[0] = v; c[1] = v; c[2] = v - 5 - b * 5; }, 0.68);
  punti(1, (x, y, c) => {   // piastrelle quadrate di gres, rigate, scolorite
    const w = 512 / 12, i = Math.floor(x / w), j = Math.floor(y / w), u = mod(x, w), v = mod(y, w), e = Math.min(u, w - u, v, w - v), t = h2(i, j, 1), s = mod((i + j) % 2 ? v : u, w / 4), m = (e < 1.4 ? 0.62 : 1) * (s < 1.6 ? 0.84 : 1);
    c[0] = (134 + t * 24) * m; c[1] = (103 + t * 19) * m; c[2] = (91 + t * 16) * m; });
  // corso Mazzini, misurato dal vero: di traverso alla camminata lastre di pietra grigia da 42 cm e una fila di porfido da 18, ogni 60 cm
  const cubi = (x, y, w, h, n, c) => { const i = Math.floor(x / w), ny = Math.round(512 / h), yy = y + (i % 2) * h * 0.5, j = mod(Math.floor(yy / h), ny), u = mod(x, w), v = mod(yy, h), e = Math.min(u, w - u, v, h - v), t = h2(i, j, n), b = h2(i, j, n + 9), m = e < 1.5 ? 0.66 : e < 3 ? 0.88 : 1; c[0] = (98 + t * 22 + (b > .85 ? 7 : 0)) * m; c[1] = (90 + t * 21) * m; c[2] = (86 + t * 20) * m; };
  punti(2, (x, y, c) => {
    const f = Math.floor(x / 128), u = mod(x, 128); if (u >= 90) { cubi(u - 90 + 38 * (f + 40), y, 38, 42.667, 22, c); return; }
    const h = 102.4, yy = y + h2(f, 3, 2) * 512, j = mod(Math.floor(yy / h), 5), v = mod(yy, h), e = Math.min(u, 90 - u, v, h - v), t = h2(f, j, 2), m = e < 1.3 ? 0.72 : 1, q = (119 + t * 19 + 4 * Math.sin(y * 0.0368 + x * 0.21 + t * 9) + 3 * Math.sin(y * 0.0859 + t * 40)) * m; c[0] = q * 0.985; c[1] = q; c[2] = q * 0.975; });
  // autobloccanti a spina di pesce, mattoni 10 x 20 cm (32 x 64 pixel)
  const spina = (n, col) => punti(n, (x, y, c) => {
    const B = 32, a = Math.floor(x / B), b = Math.floor(y / B), s = mod(a - b, 4); let i = a, j = b, or = s < 2;   // or: mattone steso lungo x
    if (or) { if (s === 1) i = a - 1; } else if (s === 2) j = b - 1;                                      // cella del capo del mattone
    let u = x - i * B, v = y - j * B, W = or ? 64 : 32, H = or ? 32 : 64; const e = Math.min(u, W - u, v, H - v), t = h2(mod(i, 16), mod(j, 16), n + (or ? 0 : 7)), m = e < 1.5 ? 0.6 : e < 3.4 ? 0.86 : 1; col(t, c); c[0] *= m; c[1] *= m; c[2] *= m; });
  spina(3, (t, c) => { c[0] = 122 + t * 28; c[1] = 95 + t * 22; c[2] = 87 + t * 19; });
  spina(16, (t, c) => { const v = 118 + t * 28; c[0] = v; c[1] = v * 0.985; c[2] = v * 0.95; });
  punti(4, (x, y, c) => {   // piastrelle rosse 25 cm con sei scanalature scure
    const w = 64, i = Math.floor(x / w), j = Math.floor(y / w), u = mod(x, w), v = mod(y, w), e = Math.min(u, w - u, v, w - v), t = h2(i, j, 4), s = mod(v + 5.3, w / 6), m = (e < 1.3 ? 0.55 : 1) * (s < 2.6 ? 0.66 : 1); c[0] = (124 + t * 20) * m; c[1] = (92 + t * 15) * m; c[2] = (85 + t * 13) * m; });
  tela(5, (g) => { g.drawImage(sett, 0, 0, 512, 512); });
  lastre(6, 128, 85.334, 0.5, 2, (t, b, x, y, c) => { const v = 98 + t * 24 + 6 * Math.sin(y * 0.0982 + b * 6 + x * 0.0245); c[0] = v * 0.97; c[1] = v * 1.02; c[2] = v * 1.08; }, 0.62);
  // ciottoli tondi: la cella più vicina su una griglia mossa
  const ciottoli = (n, P, col) => { const G = 512 / P, E = P + 2, X = new Float32Array(E * E), Y = new Float32Array(E * E), V = new Float32Array(E * E);
    for (let j = 0; j < E; j++) for (let i = 0; i < E; i++) { const p = (i - 1 + P) % P, q = (j - 1 + P) % P, o = j * E + i; X[o] = (i - 1 + 0.22 + 0.56 * h2(p, q, n)) * G; Y[o] = (j - 1 + 0.22 + 0.56 * h2(p, q, n + 1)) * G; V[o] = h2(p, q, n + 2); }
    punti(n, (x, y, c) => {
      const a = Math.floor(x / G), b = Math.floor(y / G); let d = 9e9, d2 = 9e9, w = 0; for (let j = b; j < b + 3; j++) for (let i = a; i < a + 3; i++) { const o = j * E + i, cx = X[o] - x, cy = Y[o] - y, r = cx * cx + cy * cy; if (r < d) { d2 = d; d = r; w = o; } else if (r < d2) d2 = r; }
      const e = (Math.sqrt(d2) - Math.sqrt(d)) / G, m = e < 0.12 ? 0.5 : Math.min(1.06, 0.72 + e * 0.9); col(((w % E) - 0.5) * G, (Math.floor(w / E) - 0.5) * G, V[w], c); c[0] *= m; c[1] *= m; c[2] *= m; }); };
  ciottoli(7, 20, (x, y, t, c) => { const v = 112 + t * 58; c[0] = v; c[1] = v * 0.99; c[2] = v * 0.95; });
  ciottoli(8, 92, (x, y, t, c) => {   // sagrato: losanghe basse crema e antracite, ogni 3,2 m una fascia con una ruota a petali fra due filetti: disegno nostro
    let crema; const Y = y - 340;
    if (Y < 0) { const u = x / 170.667, v = y / 85, a = Math.floor(u + v), b = Math.floor(u - v); crema = mod(a + b, 2) === 0; }
    else { const cy = Y - 86, cx = mod(x, 256) - 128, r = Math.hypot(cx, cy), g = Math.atan2(cy, cx), qx = mod(x + 128, 256) - 128, d = Math.abs(qx) + Math.abs(cy); crema = !(Y < 8 || Y > 164 || (r > 56 && r < 63) || (r < 51 && r > 12 && Math.cos(g * 8) * 0.9 > (r - 12) / 39 * 1.7 - 0.8) || (d < 30 && d > 13)); }
    const q = crema ? 172 + t * 34 : 66 + t * 26; c[0] = q; c[1] = q * (crema ? 0.93 : 1); c[2] = q * (crema ? 0.79 : 0.97); });
  const crepa = (g, r, n, L, w, col) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { let x = r() * 512, y = r() * 512, a = r() * 6.28; const P = [[x, y]]; for (let s = 0; s < L; s++) { const b = a + (r() - 0.5) * 1.5; a += (r() - 0.5) * 0.18; x += Math.cos(b) * 7; y += Math.sin(b) * 7; P.push([x, y]); } for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.lineWidth = w * (0.6 + r() * 0.7); g.beginPath(); P.forEach(([p, q], e) => (e ? g.lineTo(p + dx, q + dy) : g.moveTo(p + dx, q + dy))); g.stroke(); } } };
  const grana = (g, r, n, a) => { n *= 2; for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * r()})`; g.fillRect(r() * 512, r() * 512, 1.2, 1.2); } };
  tela(9, (g, r) => { g.fillStyle = '#8b8984'; g.fillRect(0, 0, 512, 512); velo(g, r, 26, 0.06); velo(g, r, 16, 0.09, '255,255,250'); grana(g, r, 16000, 0.2); crepa(g, r, 5, 46, 1.5, 'rgba(56,54,52,.6)'); crepa(g, r, 9, 14, 1, 'rgba(66,64,60,.4)'); });
  lastre(10, 51.2, 32, 0.5, 1.4, (t, b, x, y, c) => { c[0] = 138 + t * 22; c[1] = 118 + t * 21 + b * 6; c[2] = 102 + t * 18 + b * 9; }, 0.64);
  tela(11, (g, r) => { g.fillStyle = '#7f7e7c'; g.fillRect(0, 0, 512, 512); velo(g, r, 20, 0.05); velo(g, r, 14, 0.06, '255,255,255'); grana(g, r, 20000, 0.24); crepa(g, r, 2, 22, 1.3, 'rgba(45,45,45,.45)'); });
  tela(12, (g, r) => { g.fillStyle = '#6b5a42'; g.fillRect(0, 0, 512, 512); velo(g, r, 20, 0.2); for (let i = 0; i < 5200; i++) { const x = r() * 512, y = r() * 512, s = r(); if (Math.sin(x * 0.0245) + Math.sin(y * 0.0368 + 2) + Math.sin((x + y) * 0.01227) < -1.1 + s) continue; g.strokeStyle = `rgb(${70 + s * 46},${98 + s * 40},${44 + s * 22})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y - 4 - r() * 9); g.stroke(); } });
  lastre(13, 64, 42.667, 0.5, 1.8, (t, b, x, y, c) => { c[0] = 97 + t * 25; c[1] = 88 + t * 23; c[2] = 84 + t * 21 + b * 6; }, 0.66);
  // carreggiata: quattro dati nei canali, li combina lo shader del terreno (js/world.js). La media di rosso e verde è il grigio di mezzo
  { const pz = 14 * S * S * 4; tela(14, (g, r) => { g.fillStyle = '#bcbcbc'; g.fillRect(0, 0, 512, 512); velo(g, r, 16, 0.1); velo(g, r, 16, 0.12, '255,255,255'); });
    const R = new Uint8Array(S * S); for (let q = 0; q < S * S; q++) R[q] = out[pz + q * 4];
    tela(14, (g, r) => { g.fillStyle = '#bcbcbc'; g.fillRect(0, 0, 512, 512); const T = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.2; g.strokeRect(x, y, w, h); }; T(60, 40, 120, 74, 'rgba(0,0,0,.13)'); T(300, 310, 74, 150, 'rgba(255,255,255,.15)'); T(-4, 214, 520, 26, 'rgba(0,0,0,.10)'); T(410, 60, 60, 60, 'rgba(0,0,0,.08)'); });
    const V = new Uint8Array(S * S); for (let q = 0; q < S * S; q++) V[q] = out[pz + q * 4];
    tela(14, (g, r) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); crepa(g, r, 5, 44, 1.1, 'rgba(255,255,255,.85)'); crepa(g, r, 12, 15, 0.8, 'rgba(255,255,255,.6)'); });
    for (let q = 0; q < S * S; q++) { const o = pz + q * 4, a = out[o]; out[o] = R[q]; out[o + 1] = V[q]; out[o + 2] = 188; out[o + 3] = a; } }
  tela(15, (g, r) => { g.fillStyle = '#a19f98'; g.fillRect(0, 0, 512, 512); velo(g, r, 16, 0.12); velo(g, r, 10, 0.08, '255,255,255'); grana(g, r, 9000, 0.2); });
  tela(17, (g, r) => { g.fillStyle = '#705d57'; g.fillRect(0, 0, 512, 512); velo(g, r, 22, 0.12); velo(g, r, 12, 0.08, '255,240,230'); grana(g, r, 13000, 0.2); crepa(g, r, 3, 24, 1.2, 'rgba(40,30,28,.45)'); });
  ciottoli(18, 74, (x, y, t, c) => { const v = 118 + t * 56; c[0] = v; c[1] = v * 0.96; c[2] = v * 0.88; });
  tela(20, (g, r) => { g.fillStyle = '#4f6130'; g.fillRect(0, 0, 512, 512); velo(g, r, 18, 0.16, '110,96,60'); velo(g, r, 14, 0.14, '40,60,20'); for (let i = 0; i < 15000; i++) { const x = r() * 512, y = r() * 512, a = r() * 6.28, l = 4 + r() * 8, v = 0.65 + r() * 0.65; g.strokeStyle = `rgba(${78 * v | 0},${104 * v | 0},${42 * v | 0},.6)`; g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });   // prato delle aiuole (gt81)
  ciottoli(21, 20, (x, y, t, c) => { const v = 132 + t * 78, q = t * 7 % 1; c[0] = v; c[1] = v * (0.93 + q * 0.04); c[2] = v * (0.8 + q * 0.12); });   // sassi di 9 cm sciolti
  lastre(19, 85.334, 85.334, 0, 1.5, (t, b, x, y, c) => { const v = 126 + t * 20 + 4 * Math.sin(x * 0.0491 + b * 6) * Math.sin(y * 0.0368 + 1); c[0] = v; c[1] = v * 0.985; c[2] = v * 0.94; }, 0.66);
  return out;
}

export const GLSL = `
      uniform highp sampler2DArray tLast;
      const float LATO[${N_}] = float[${N_}](${LATO.map((v) => v.toFixed(3)).join(',')});
      vec3 trama(vec2 p, vec2 dx, vec2 dy, int m){ float s = (1.0 + 0.6 * smoothstep(0.02, 0.09, max(length(dx), length(dy)))) / LATO[m], u = 1.0 / LATO[m];   // da lontano sfuma un po' prima: fasce e fughe non friggono (gt62)
        return textureGrad(tLast, vec3(p * u, float(m)), dx * s, dy * s).rgb; }
      vec4 trama4(vec2 p, vec2 dx, vec2 dy, int m){ float s = 1.0 / LATO[m]; return textureGrad(tLast, vec3(p * s, float(m)), dx * s, dy * s); }
      // w punto del mondo (coi suoi gradienti), m materiale, a verso della via in gradi, d metri dal cordolo o dal muro
      vec3 lastrico(vec2 w, vec2 dx, vec2 dy, float mf, float a, float d){
        int m = int(mf + 0.5); a = radians(a); if (m == 6 && d > 0.5) a += 0.7854; float c = cos(a), s = sin(a); mat2 R = mat2(c, -s, s, c); vec2 p = R * w;
        if (m == 2) { if (d < 0.66) m = 13; } else if (m == 6) { if (d < 0.5) m = 7; } else if (m == 8) { if (d < 0.5) m = 7; }
        else if (m == 14) { float l = fract(p.x / 11.0); m = d > 0.15 && d < 1.35 && l < 0.8 ? (d > 0.26 && d < 1.24 && l > 0.01 && l < 0.79 ? 12 : 15) : 3; }
        return trama(p, R * dx, R * dy, m);
      }`;

export function lastrico(T, q = 'mid') {
  const S = q === 'low' ? 256 : 512, tx = new THREE.DataArrayTexture(strati(S, T.sett.image), S, S, N_);
  tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.anisotropy = q === 'low' ? 2 : 6; tx.needsUpdate = true; return soloScheda(tx, () => { tx.image.data = strati(S, T.sett.image); tx.needsUpdate = true; });
}
// marciapiedi rialzati e cordoli: un materiale solo, aM = [materiale, verso in gradi, metri dal cordolo]
export function matMarciapiede(tLast) {
  const M = new THREE.MeshLambertMaterial();
  M.onBeforeCompile = (sh) => {
    sh.uniforms.tLast = { value: tLast };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM; flat varying vec2 vMa; varying float vMd; varying vec3 vWm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMa = aM.xy; vMd = aM.z; vWm = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec2 vMa; varying float vMd; varying vec3 vWm;' + GLSL)
      .replace('#include <color_fragment>', `bool co = vMa.x > 14.5 && vMa.x < 15.5; vec2 wm = co ? vWm.xz + vWm.y : vWm.xz; diffuseColor.rgb *= lastrico(wm, dFdx(wm), dFdy(wm), vMa.x, vMa.y, vMd);
        { float g = fwidth(vMd), f = fract(vMd); if (co) { diffuseColor.rgb *= mix(1.0, (1.0 - 0.42 * (1.0 - smoothstep(0.008, 0.02 + g, min(f, 1.0 - f)))) * (0.92 + 0.16 * fract(sin(floor(vMd) * 12.9898) * 437.585)), clamp(1.3 - g * 9.0, 0.0, 1.0)); } }   // cordoli in pezzi da un metro, che da lontano si fondono`);
  };
  M.customProgramCacheKey = () => 'marciapiede2'; return M;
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
const FOGLIO = { STOP: [128, 0, 384, 256], BUS: [512, 0, 256, 256], TRI: [768, 0, 128, 256], TRG: [896, 0, 128, 256], TOM: [0, 256, 256, 256], CAD: [256, 256, 192, 256], CHI: [448, 256, 256, 256], FRE: [0, 512, 128, 256], FRC: [128, 512, 192, 256], FRM: [320, 512, 192, 256], PED: [512, 512, 160, 256], DIS: [672, 512, 224, 256] };   // frecce (dritta, curva, dritta e curva; col meno in fondo, a specchio), pedone, posto riservato
export function foglioSegni() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768; const g = cv.getContext('2d'), r = caso(5);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 112, 240);   // la casella bianca delle righe piene, nell'angolo delle uv a zero
  const testo = (t, [x, y, w, h]) => { g.save(); g.translate(x + w / 2, y + h / 2); g.font = 'bold 200px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(t).width; g.scale((w - 16) / m, (h - 10) / 150); g.fillStyle = '#fff'; g.fillText(t, 0, 12); g.restore(); };
  testo('STOP', FOGLIO.STOP); testo('BUS', FOGLIO.BUS);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(772, 6); g.lineTo(892, 6); g.lineTo(832, 250); g.fill();
  g.beginPath(); g.moveTo(902, 6); g.lineTo(1018, 6); g.lineTo(960, 250); g.closePath(); g.moveTo(927, 32); g.lineTo(960, 176); g.lineTo(993, 32); g.closePath(); g.fill('evenodd');   // il triangolo grande vuoto, prima della linea
  const punta = (x, y, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -k); g.lineTo(k * 0.62, k * 0.25); g.lineTo(-k * 0.62, k * 0.25); g.fill(); g.restore(); }, tratto = (l, ...p) => { g.lineWidth = l; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  g.strokeStyle = '#fff'; g.lineJoin = 'round'; punta(64, 600, 0, 78); tratto(26, 64, 610, 64, 758);
  tratto(26, 170, 758, 170, 620, 240, 582); punta(250, 577, 1.08, 62); tratto(26, 372, 758, 372, 600); punta(372, 590, 0, 66); tratto(22, 372, 690, 446, 644); punta(456, 638, 1.0, 50);
  g.beginPath(); g.arc(592, 544, 22, 0, 7); g.fill(); tratto(34, 592, 584, 592, 650); tratto(18, 592, 582, 552, 630); tratto(18, 592, 582, 634, 626); tratto(20, 588, 650, 562, 700, 540, 756); tratto(20, 596, 650, 622, 700, 650, 752);   // pedone
  g.beginPath(); g.arc(752, 542, 20, 0, 7); g.fill(); tratto(22, 754, 574, 762, 648, 826, 648, 852, 718, 876, 706); tratto(16, 758, 606, 806, 606); g.lineWidth = 18; g.beginPath(); g.arc(774, 684, 62, -0.1, 3.95); g.stroke();   // carrozzina
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.65})`; g.fillRect(128 + r() * 768, r() * 256, 2 + r() * 7, 1 + r() * 4); if (i % 2) g.fillRect(r() * 900, 512 + r() * 256, 2 + r() * 7, 1 + r() * 4); }   // vernice consumata
  g.globalCompositeOperation = 'source-over';
  g.save(); g.translate(128, 384); const c = (a, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, a, 0, 7); g.fill(); }; c(124, '#4b4a47'); c(112, '#2b2b2b'); c(108, '#58554f'); g.fillStyle = '#403e3a'; for (let y = -96; y < 100; y += 24) for (let x = -96; x < 100; x += 24) if (Math.hypot(x, y) < 92) g.fillRect(x - 8, y - 8, 15, 15); c(9, '#222'); g.restore();
  g.fillStyle = '#6a6862'; g.fillRect(258, 258, 188, 252); g.fillStyle = '#17181a'; for (let i = 0; i < 9; i++) g.fillRect(274, 274 + i * 26, 156, 13);
  g.fillStyle = '#5d5a54'; g.fillRect(450, 258, 252, 252); g.fillStyle = '#2a2927'; g.fillRect(464, 272, 224, 224); g.fillStyle = '#54514c'; g.fillRect(469, 277, 214, 214); g.fillStyle = '#403e3a'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) g.fillRect(477 + x * 26, 285 + y * 26, 16, 16);   // chiusino quadrato
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
// vernice consumata: righe e strisce perdono pezzi dove passano le ruote, a macchie; binari e massicciate (colori scuri) restano come sono
export function consuma(M, tGrana) {
  M.onBeforeCompile = (sh) => {
    sh.uniforms.tGrana = { value: tGrana }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWd = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tGrana; varying vec2 vWd;').replace('#include <color_fragment>', `#include <color_fragment>
      { float ch = smoothstep(0.4, 0.55, max(vColor.r, vColor.b)), z = 0.5 + 0.5 * sin(vWd.x * 0.83 + 2.0 * sin(vWd.y * 0.61)) * sin(vWd.y * 0.97 + 1.6 * sin(vWd.x * 0.47)); float g = texture2D(tGrana, vWd * 0.43).r;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.195, 0.185), ch * (1.0 - smoothstep(0.7, 0.93, g + 0.12 * (1.0 - z))) * (0.35 + 0.5 * z)); }`); };
  M.customProgramCacheKey = () => 'segni2'; return M;
}
// aggiunge i segni alla mesh delle strisce: P posizioni, C colori, U uv (stesso indice), quota(x, z)
export function posaSegni(sg, P, C, U, quota) {
  while (U.length < P.length / 3 * 2) U.push(0.03, 0.03);
  for (const [k, x, z, a, w, h, su = 0] of sg || []) {
    const sp = k.endsWith('-'), F = FOGLIO[sp ? k.slice(0, -1) : k]; if (!F) continue; const fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx, n = h > 1.4 ? 2 : 1, ferro = k === 'TOM' || k === 'CAD' || k === 'CHI', y0 = (ferro ? 0.024 : 0.037) + su / 100, c = ferro ? [1, 1, 1] : [0.8, 0.8, 0.78];
    const V = (u, v) => { const s = (u - 0.5) * w, t = (0.5 - v) * h, X = x + rx * s + fx * t, Z = z + rz * s + fz * t; P.push(X, quota(X, Z) + y0, Z); C.push(...c); U.push((F[0] + 3 + (sp ? 1 - u : u) * (F[2] - 6)) / 1024, (F[1] + 3 + v * (F[3] - 6)) / 768); };
    for (let i = 0; i < n; i++) { const a0 = i / n, a1 = (i + 1) / n; V(0, a0); V(1, a1); V(1, a0); V(0, a0); V(0, a1); V(1, a1); }
  }
}

// (gt101) stop e dare precedenza dove non ce n'erano (data/cartelli.json, tools/segnaterra.mjs), nel riquadro d. L si carica prima del mondo (js/main.js)
export const CARTELLI = { L: null };
export function cartelli(d, q) {
  if (!q || d.carte) return; d.carte = 1; const s = d.su || (d.su = {});
  if (q.via.length) d.dec = d.dec.filter((e) => !(e[1] === 0.4 && q.via.some((v) => Math.abs(v[0] - e[5][0]) < 0.06 && Math.abs(v[1] - e[5][1]) < 0.06)));
  if (q.vi && q.vi.length) { const via = (x, z) => q.vi.some((v) => Math.abs(v[0] - x) < 0.02 && Math.abs(v[1] - z) < 0.02); d.dec = d.dec.filter((e) => !(e[0] === 0 && via(e[5][0], e[5][1]))); if (s.sg) s.sg = s.sg.filter((e) => !((e[0] === 'STOP' || e[0] === 'TRI') && via(e[1], e[2]))); }   // dove le riprese mostrano altro
  d.dec = d.dec.concat(q.dec); s.sg = (s.sg || []).concat(q.sg);
}

// ---------------------------------------------------------------- i dati nuovi dentro quelli del riquadro (una volta sola)
export function unisci(d) {
  innesta(d); if (d.pv) righe(d); const s = d.su; if (!s || s.ok) return d; s.ok = 1; const no = s.no || {}, vicino = (L, x, z, r) => L.some((q) => Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r);
  d.sw = (s.sw || []).map(([m, w, p, a, f]) => { let x = d.ox, z = d.oz; const o = []; for (let i = 0; i < p.length; i += 2) o.push(x += p[i] / 100, z += p[i + 1] / 100); return [m, w.map((v) => v / 10), o, a, f]; }); if (no.dec) { const Z = new Set(no.dec); d.dec = d.dec.filter((_, i) => !Z.has(i)); }
  if (s.dec) d.dec = d.dec.concat(s.dec);
  if (no.trees || s.cars) d.trees = (d.trees || []).filter((t) => !(no.trees && vicino(no.trees, t[0], t[1], 0.3)) && !(s.cars && vicino(s.cars, t[0], t[1], 1.1) && !(s.ai && vicino(s.ai, t[0], t[1], 1.3))));
  d.nc = d.cars.length; if (s.cars) d.cars = d.cars.concat(s.cars);   // in coda: i numeri di quelle di prima (auto già prese) restano gli stessi
  if (s.pr) for (const p of d.props || []) for (const q of s.pr) if (Math.abs(p[0] - q[0]) < 0.06 && Math.abs(p[1] - q[1]) < 0.06) { p[0] = q[2]; p[1] = q[3]; break; }
  return d;
}

// ---------------------------------------------------------------- marciapiedi rialzati: H alto 13 cm, cordolo di pietra di 18, aiuole col bordo tutt'attorno
// strisce [materiale, larghezze, punti, verso in gradi, 1 scivolo all'inizio + 2 alla fine + 4 chiusa]; larghezza sotto zero = lì il bordo
// lontano scende a terra (di là la piazza continua). Riempie t.swGrid e torna la funzione che fa la mesh (o null)
export function marciapiedi(...a) { const g = marciapiediA(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export function* marciapiediA(t, sw, quota0, mat, C3 = THREE, pv = null) {   // (gt67) a tappe
  let fatti = 0;
  const X1 = t.ox + 199.99, Z1 = t.oz + 199.99, quota = (x, z) => quota0(Math.max(t.ox, Math.min(X1, x)), Math.max(t.oz, Math.min(Z1, z)));   // mai la quota grossolana di un riquadro che non c'è ancora
  t.swGrid = null; if ((!sw || !sw.length) && !pv) return null; const H = 0.13, KW = 0.18, CELL = 8, grid = new Map(), segs = [], P = [], A = [];
  const v = (p, m, a, d) => { P.push(p[0], p[1], p[2]); A.push(m, a, d); }, quad = (a, b, c, e, m, g, da = m === 15 ? 0.5 : 9, db = da, dc = db, de = da) => { v(a, m, g, da); v(b, m, g, db); v(c, m, g, dc); v(a, m, g, da); v(c, m, g, dc); v(e, m, g, de); };   // a, e vicino al cordolo; b, c lontano
  yield* piantaA(t, pv, quota, P, A); fatti = P.length;   // (gt81) la pianta ricalcata dai rilievi, nella stessa mesh
  for (const [m, W, p0, an = 0, fl = 0] of sw || []) {
    if (P.length - fatti > 9000) { fatti = P.length; yield; }
    const Q = []; for (let q = 0; q * 2 < p0.length; q++) Q.push([p0[q * 2], p0[q * 2 + 1], Array.isArray(W) ? W[q] : W, 1]); if (Q.length < 2) continue;
    // scivoli: l'ultimo metro scende fino a due dita, dove cominciano le strisce o un passo
    const scivolo = (L) => { L[0][3] = 0.12; let r = 0.95; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > r + 0.1) { const k = r / l; L.splice(i, 0, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] < 0 || b[2] < 0 ? -(Math.abs(a[2]) * (1 - k) + Math.abs(b[2]) * k) : a[2] * (1 - k) + b[2] * k, 1]); return; } r -= l; if (r < 0.1) return; b[3] = Math.min(1, 0.12 + 0.88 * (1 - r / 0.95)); } };
    if (m !== 12) { if (fl & 1) scivolo(Q); if (fl & 2) { Q.reverse(); scivolo(Q); Q.reverse(); } }
    const n = Q.length, chiusa = fl & 4, nrm = [], V = [], dir = (e) => { const a = Q[e], b = Q[e + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; };
    for (let q = 0; q < n; q++) { const a = dir(q ? q - 1 : chiusa ? n - 2 : 0), b = dir(q < n - 1 ? q : chiusa ? 0 : n - 2), x = a[0] + b[0], z = a[1] + b[1], L = Math.hypot(x, z) || 1; nrm.push([x / L, z / L]); }
    const lun = [0.5]; for (let q = 1; q < n; q++) lun.push(lun[q - 1] + Math.hypot(Q[q][0] - Q[q - 1][0], Q[q][1] - Q[q - 1][1]));   // metri lungo il cordolo: i giunti fra i pezzi
    for (let q = 0; q < n; q++) {
      const [x, z, w0, hk] = Q[q], w = Math.abs(w0), [rx, rz] = nrm[q], g0 = quota(x, z), h = H * hk, xo = x + rx * w, zo = z + rz * w, gv = quota(xo, zo), go = Math.max(g0 - 0.05, Math.min(g0 + 0.12 * w, gv));   // segue il cordolo, mai il versante
      V.push({ w, lo: [x, g0 - 0.06, z], k0: [x, g0 + h, z], k1: [x + rx * KW, g0 + h + 0.003, z + rz * KW], o: [xo, w0 < 0 ? gv + 0.012 : go + h, zo], ol: [xo, Math.min(gv, go) - 0.06, zo] });
    }
    for (let q = 0; q + 1 < n; q++) {
      const a = V[q], b = V[q + 1], A0 = Q[q], B0 = Q[q + 1], ax = A0[0], az = A0[1], bx = B0[0], bz = B0[1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.02) continue;
      quad(a.k1, a.o, b.o, b.k1, m, an, KW, a.w, b.w, KW); const l0 = lun[q], l1 = lun[q + 1]; quad(a.k0, a.k1, b.k1, b.k0, 15, an, l0, l0, l1, l1); quad(a.lo, a.k0, b.k0, b.lo, 15, an, l0, l0, l1, l1); if (A0[2] > 0 || B0[2] > 0) quad(a.o, a.ol, b.ol, b.o, 15, an);
      const w = Math.max(a.w, b.w);
      if (m === 12) { const D = (p, s, e) => [p[0] + nrm[q][0] * s + e[0], p[1] + 0.02, p[2] + nrm[q][1] * s + e[1]], u = [dx / L * KW, dz / L * KW], O = [0, 0], M = [-u[0], -u[1]];
        quad(D(a.k0, w - KW, O), D(a.k0, w, O), D(b.k0, w, O), D(b.k0, w - KW, O), 15, an); quad(D(a.k0, 0, O), D(a.k0, w, O), D(a.k0, w, u), D(a.k0, 0, u), 15, an); quad(D(b.k0, 0, M), D(b.k0, w, M), D(b.k0, w, O), D(b.k0, 0, O), 15, an); }
      if (L < 0.05) continue;
      const id = segs.length; segs.push([ax, az, dx / L, dz / L, -dz / L, dx / L, L, A0[2], B0[2], A0[3], B0[3]]); const x0 = Math.min(ax, bx) - w, x1 = Math.max(ax, bx) + w, z0 = Math.min(az, bz) - w, z1 = Math.max(az, bz) + w;
      for (let ci = Math.floor((x0 - t.ox) / CELL); ci <= Math.floor((x1 - t.ox) / CELL); ci++) for (let cj = Math.floor((z0 - t.oz) / CELL); cj <= Math.floor((z1 - t.oz) / CELL); cj++) { const key = ci * 1000 + cj; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(id); }
    }
    if (!chiusa) for (const [E, s, q] of [[V[0], 1, 0], [V[n - 1], 0, n - 1]]) { const k = Q[q][3] < 0.5 ? m : 15; s ? quad(E.k0, E.lo, E.ol, E.o, k, an) : quad(E.k0, E.o, E.ol, E.lo, k, an); }   // testate: in fondo agli scivoli del colore del marciapiede, se no resta un filo chiaro
  }
  t.swGrid = { grid, segs, CELL, H }; if (!mat) return null; libera(t, P, A, !!t.sa, quota);
  yield; return function* () { return new C3.Mesh(yield* solidaA({ position: [P, 3], aM: [A, 3] }), mat); };
}
// quanto il marciapiede rialza il punto (0 se fuori)
export function rialzo(t, x, z) {
  const S = t.swGrid; if (!S) return 0; let h = t.pvGrid ? alzata(t, x, z) : 0; const l = S.grid.get(Math.floor((x - t.ox) / S.CELL) * 1000 + Math.floor((z - t.oz) / S.CELL)); if (!l) return h;
  for (const id of l) {
    const q = S.segs[id], L = q[6], px = x - q[0], pz = z - q[1], al = px * q[2] + pz * q[3], ac = px * q[4] + pz * q[5]; if (al < -0.05 || al > L + 0.05 || ac < 0) continue; const wa = q[7], wb = q[8], ha = q[9], hb = q[10];
    const k = Math.max(0, Math.min(1, al / L)), w = Math.abs(wa) * (1 - k) + Math.abs(wb) * k; if (ac > w) continue;
    const f = ac / w, v = S.H * (ha + (hb - ha) * k) * (1 - f * ((wa < 0 ? 1 - k : 0) + (wb < 0 ? k : 0))); if (v > h) h = v;
  }
  return h;
}
