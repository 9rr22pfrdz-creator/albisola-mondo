// Facciate (gt62): come sono composti i muri dei palazzi. Una regola sola, in due copie che devono restare uguali: qui in JavaScript
// (balconi veri, da vicino) e in GLSL (balconi disegnati, a media distanza e nel mondo lontano), sempre con conti fra numeri interi.
//  - ogni campata (3,3 m circa) è finestra o balcone dalla strada al tetto: corpi lisci e colonne di balconi allineate, simmetriche
//    rispetto al mezzo del lato;
//  - lo stile di un palazzo sta in un numero solo, il seme sd (0…215) = disposizione + 6 × ringhiera + 36 × tinte (tools/facciate.py lo
//    scrive in b.sd; senza, viene dall'id). Disposizione 0…5; ringhiera 0 bacchette, 1 ricci, 2 pannelli pieni, 3 vetro retinato,
//    4 colonnine bombate, 5 mezzo pannello e bacchette; tinte (SOLETTA, FERRO): 0 grigio e nero, 1 arancio e celeste, 2 salmone e
//    nero, 3 ocra e verde, 4 marmo e bianco, 5 bruno;
//  - b.gm: rivestimento del piano terra: 1 travertino, 2 marmo scuro, 3 mattoncini, 4 pietra, 5 fasce d'intonaco.
// Vicino alla camera (U.uBalR metri) i balconi disegnati spariscono e al loro posto ci sono quelli veri, con cornicioni, pilastrini fra
// le vetrine, ringhiere delle terrazze, tende, vasi e condizionatori: una mesh sola per tutto il giro, rifatta ogni tanto.
import * as THREE from 'three';
import { quota, speso } from './lavori.js?v=gt100';

const cl = (c) => [Math.pow(((c >> 16) & 255) / 255, 2.2), Math.pow(((c >> 8) & 255) / 255, 2.2), Math.pow((c & 255) / 255, 2.2)];
const SOLETTA = [0xd8d3c8, 0xe8ab78, 0xd98f78, 0xe5c983, 0xeeeae1, 0xbb9b82].map(cl), FERRO = [0x2b2c2e, 0x8fb4c9, 0x26272a, 0x2f4a3a, 0xe9e8e2, 0x5b4030].map(cl);
const TENDE = [[0x3f7a4c, 0xf0ece0], [0xc9713a, 0xf0ece0], [0xb0413a, 0xf0ece0], [0xe0c06a, 0xf0ece0], [0xcdbb98, 0xe2d6bc]].map((t) => t.map(cl));
export const semeDi = (b) => b.sd ?? (parseInt(String(b.id).replace(/\D/g, '').slice(-5)) || 7) % 211;
// quarto valore di finfo: seme del palazzo, campate del lato, lato (sta in 15 bit: anche nel mondo lontano)
export const seme = (sd, nb, q) => (sd % 256) + 256 * Math.min(nb, 31) + 8192 * (q % 4);
// la campata è un balcone? u: famiglia di finestre (1 persiane e balconcini, 3 tapparelle e balconi lunghi)
export function balcone(u, pat, nb, bay) {
  const m = nb < 31 ? Math.min(bay, nb - 1 - bay) : bay;
  if (u === 3) {
    if (nb < 2) return pat === 5; if (nb === 2) return pat % 2 === 0; if (nb === 3 && pat < 4) return m === 1;
    return pat === 0 ? m >= 1 : pat === 1 ? m % 3 >= 1 : pat === 2 ? (nb < 6 ? m % 3 >= 1 : m % 4 >= 2) : pat === 3 ? m % 2 === 0 : pat === 4 ? m % 3 < 2 : true;
  }
  if (u === 1) {
    if (nb < 2) return pat >= 3;
    return pat === 0 ? m % 2 === 1 : pat === 1 ? m % 3 === 1 || (nb < 4 && m === 1) : pat === 2 ? m === Math.floor((Math.min(nb, 31) - 1) / 2) : pat === 3 ? m % 2 === 0 : pat === 4 ? m % 3 !== 1 : true;
  }
  return false;
}
const tenda = (u, bay, fl, sd) => u === 3 && sd % 4 !== 0 && (bay * 7 + fl * 5 + sd * 3) % 11 < 2;
export const U = { uBalR: { value: 0 } };   // raggio (metri dalla camera) dei balconi veri
const v3 = (c) => `vec3(${c.map((x) => x.toFixed(4)).join(',')})`, arr = (A) => `vec3[6](${A.map(v3).join(',')})`;
// altezze nella cella di un piano: soletta 0-0,06, ringhiera fino a 0,4, tenda fra 0,62 e 0,95
const YS = 0.06, YR = 0.4, YT0 = 0.62, YT1 = 0.95;
// (gt91) tinta della luce di una casa: per lo più calda, qualche lampada bianca, un televisore ogni tanto
export const TINTA = `
vec3 tintaCasa(float r) { return r < 0.5 ? vec3(1.0, 0.66, 0.34) : r < 0.74 ? vec3(1.0, 0.82, 0.58) : r < 0.88 ? vec3(0.86, 0.93, 1.0) : r < 0.95 ? vec3(1.0, 0.5, 0.22) : vec3(0.38, 0.52, 0.95); }`;
export const GLSL = `
      uniform float uBalR;
      const vec3 SOLET[6] = ${arr(SOLETTA)}; const vec3 FERRO[6] = ${arr(FERRO)};
      bool facBal(float u, float pat, float nb, float bay) {
        if (bay < 0.0 || (nb < 30.5 && bay > nb - 0.5)) return false;
        float m = nb < 30.5 ? min(bay, nb - 1.0 - bay) : bay;
        if (u > 2.5) {
          if (nb < 1.5) return pat > 4.5; if (nb < 2.5) return mod(pat, 2.0) < 0.5; if (nb < 3.5 && pat < 3.5) return m > 0.5;
          return pat < 0.5 ? m > 0.5 : pat < 1.5 ? mod(m, 3.0) > 0.5 : pat < 2.5 ? (nb < 5.5 ? mod(m, 3.0) > 0.5 : mod(m, 4.0) > 1.5) : pat < 3.5 ? mod(m, 2.0) < 0.5 : pat < 4.5 ? mod(m, 3.0) < 1.5 : true;
        }
        if (nb < 1.5) return pat > 2.5;
        float r = mod(m, 3.0);
        return pat < 0.5 ? mod(m, 2.0) > 0.5 : pat < 1.5 ? abs(r - 1.0) < 0.5 || (nb < 3.5 && m > 0.5) : pat < 2.5 ? abs(m - floor((nb - 1.0) * 0.5)) < 0.5 : pat < 3.5 ? mod(m, 2.0) < 0.5 : pat < 4.5 ? abs(r - 1.0) > 0.5 : true;
      }
      // rivestimento del piano terra a lastre, in metri: tinta c, trama nz
      vec3 facLastre(vec3 c, float gm, vec2 q, sampler2D tN) {
        vec2 p = vec2(q.x * 3.3, q.y * 3.2), w = fwidth(p); float n = texture2D(tN, p * vec2(0.09, 0.62)).r, k = 1.0;
        vec2 l = gm < 1.5 ? vec2(0.9, 0.52) : gm < 2.5 ? vec2(0.72, 1.02) : gm < 3.5 ? vec2(0.26, 0.075) : gm < 4.5 ? vec2(0.62, 0.32) : vec2(60.0, 0.46);
        float r = floor(p.y / l.y); if (gm > 2.5 && gm < 4.5) p.x += l.x * 0.5 * mod(r, 2.0) + (gm > 3.5 ? 0.13 * sin(r * 2.7) : 0.0);
        vec2 id = floor(p / l), f = fract(p / l) * l, d = min(f, l - f); float t = h21(id * 0.37 + 0.11);
        float fade = 1.0 - smoothstep(0.25, 0.8, max(w.x / l.x, w.y / l.y)), g = gm > 4.5 ? 0.035 : gm > 2.5 ? 0.008 : 0.005;
        float fuga = (1.0 - smoothstep(g, g + max(w.x, w.y), min(d.x, d.y))) * fade;
        if (gm < 1.5) k = 0.86 + 0.3 * n + 0.1 * (t - 0.5);
        else if (gm < 2.5) k = 0.85 + 0.2 * t + 1.3 * pow(texture2D(tN, p * 0.31 + t).r, 9.0);
        else k = gm < 3.5 ? 0.82 + 0.36 * t : gm < 4.5 ? 0.74 + 0.5 * t + 0.2 * (n - 0.5) : 1.0;
        return c * mix(1.0, k, 0.4 + 0.6 * fade) * (1.0 - fuga * (gm > 4.5 ? 0.3 : 0.42));
      }`;
// pezzo dei piani alti: scelta della cella (row, cc), del fondo e, dopo l'atlante, il balcone disegnato
export const GLSL_CELLA = `
        row = upper; float ps = mod(sd, 6.0), balc = 0.0;
        if (upper < 3.5) {
          float fam = upper < 1.5 ? 0.0 : 2.0; bool pari = abs(upper - fam) > 0.5; tinte = int(floor(sd / 36.0) + 0.5); ring = mod(floor(sd / 6.0), 6.0);
          if (pari && facBal(upper, ps, nb, bay)) {
            balc = 1.0; bsx = facBal(upper, ps, nb, bay - 1.0) && upper > 2.5; bdx = facBal(upper, ps, nb, bay + 1.0) && upper > 2.5;
            bool fin = bsx && bdx && mod(bay + ps, 3.0) > 1.5; row = fin ? fam : upper; cc = floor(hb * (fin ? 7.0 : 8.0)); if (upper < 1.5) cc = fl < 1.5 && tinte == 4 ? 3.0 : cc == 3.0 ? 0.0 : cc;
            if (upper > 2.5) {   // il fondo delle campate dei balconi ha spesso un'altra tinta, e i fianchi fanno ombra
              col = tinte == 1 ? mix(wall, vec3(0.80, 0.74, 0.60), 0.55) : tinte == 2 ? wall * 0.74 : tinte == 3 ? mix(wall, vec3(0.8, 0.78, 0.72), 0.7) : tinte == 4 ? wall * mix(vec3(1.0), wall, 0.35) : tinte == 5 ? mix(wall, vec3(0.27, 0.052, 0.040), 0.82) : wall;
              float fx = fract(q.x); col *= 1.0 - 0.28 * max(bsx ? 0.0 : 1.0 - smoothstep(0.02, 0.09, fx), bdx ? 0.0 : smoothstep(0.91, 0.98, fx));
            }
            col *= 1.0 - 0.34 * smoothstep(0.72, 1.0, fract(q.y)) * step(0.62, vTop - fl - 1.0);   // ombra della soletta di sopra
          } else {
            row = fam; cc = nb > 2.5 && mod(bay * 5.0 + sd, 9.0) < 0.5 ? 7.0 : floor(hb * 7.0);
            if (upper < 1.5 && cc < 6.5) cc = fl < 1.5 && tinte == 4 ? (hb < 0.5 ? 3.0 : 6.0) : cc == 3.0 ? 0.0 : cc > 5.5 ? 5.0 : cc;   // timpani solo al piano nobile dei palazzi col marmo
            if (tinte == 2 && ps == 3.0 && ring < 0.5 && upper > 1.5 && cc < 6.5 && abs(fract(q.x) - 0.5) < 0.2) col = vec3(0.30, 0.17, 0.12) * (0.8 + 0.4 * h21(floor(q * vec2(33.0, 30.0)))) ;   // fascia di piastrelle fra una finestra e l'altra
          }
          if (balc > 0.5) bal = smoothstep(uBalR - 6.0, uBalR + 0.01, length(vViewPosition));
        } else cc = mod(bay, 2.0);`;
export const GLSL_BALCONE = `
      if (bal > 0.0) {   // balcone disegnato: soletta, ringhiera, tenda (quello vero, da vicino, ha le stesse misure)
        vec2 f = vec2(fract(q.x), fract(q.y)); float ay = fwidth(q.y), ax = fwidth(q.x), x0 = upper > 2.5 ? (bsx ? -1.0 : 0.04) : 0.1, x1 = upper > 2.5 ? (bdx ? 2.0 : 0.96) : 0.9, cop = 0.0;
        float ins = smoothstep(x0 - ax, x0 + ax, f.x) * (1.0 - smoothstep(x1 - ax, x1 + ax, f.x));
        vec3 sol = SOLET[tinte], fer = ring > 3.5 && ring < 4.5 ? vec3(0.8, 0.78, 0.72) : ring > 1.5 && ring < 2.5 ? sol : FERRO[tinte];
        float fl2 = mod(bay * 7.0 + fl * 5.0 + sd * 3.0, 11.0);
        if (upper > 2.5 && mod(sd, 4.0) > 0.5 && fl2 < 1.5) {
          float te = step(${YT0.toFixed(2)}, f.y) * step(f.y, ${YT1.toFixed(2)}) * step(0.05, f.x) * step(f.x, 0.95); int k = int(mod(sd, 5.0) + 0.5);
          vec3 a = ${TENDE.map((t, i) => (i < 4 ? `k == ${i} ? ` : '') + v3(t[0])).join(' : ')}, b2 = k == 4 ? ${v3(TENDE[4][1])} : ${v3(TENDE[0][1])};
          col = mix(col, mix(a, b2, mix(smoothstep(0.5 - ax * 8.0, 0.5 + ax * 8.0, abs(fract(f.x * 8.0) - 0.5) * 2.0), 0.5, clamp(ax * 8.0 - 0.3, 0.0, 1.0))) * (0.75 + 0.25 * (f.y - ${YT0}) * 3.0), te * bal); cop = max(cop, te * bal);
        }
        vec2 rv = vec2((ring + f.x) / 8.0, 1.0 - (8.0 - f.y) / 16.0), rx = dFdx(q) / vec2(8.0, 16.0), ry = dFdy(q) / vec2(8.0, 16.0);
        vec4 r = textureGrad(tAtlas, rv, rx, ry); float rm = textureGrad(tTint, rv, rx, ry).r;
        float ra = r.a * ins * bal; col = mix(col, mix(r.rgb, fer * (0.35 + 1.1 * r.r), rm), ra); cop = max(cop, ra);
        float so = (1.0 - smoothstep(${YS} - ay, ${YS} + ay, f.y)) * ins * bal; col = mix(col, sol * (0.94 + 0.12 * nz), so); cop = max(cop, so);
        nGlow *= 1.0 - cop;
      }`;

// ---------------------------------------------------------------- trama dei balconi veri: otto fasce una sull'altra, ripetute in largo ogni 1,2 m
// rosso = chiaroscuro, verde = quanto prende la tinta del vertice, alfa = pieno o vuoto
const TM = 1.2, RIGHE = 8;
function trama() {
  const W = 256, H = 256 * RIGHE, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  const D = new Uint8Array(W * H * 4), S = (l, m = 255) => `rgb(${l},${m},0)`; g.lineCap = 'round';
  const riga = (k, f) => { g.save(); g.translate(0, (RIGHE - 1 - k) * 256); g.beginPath(); g.rect(0, 4, W, 248); g.clip(); f(); g.restore(); };
  const barre = (y0, y1, passo, w) => { for (let x = passo / 2; x < W; x += passo) { g.fillStyle = S(150); g.fillRect(x - w / 2, y0, w, y1 - y0); g.fillStyle = S(225); g.fillRect(x - w / 2, y0, w * 0.4, y1 - y0); } };
  const corrente = (y, h) => { g.fillStyle = S(200); g.fillRect(0, y, W, h); g.fillStyle = S(120); g.fillRect(0, y + h * 0.65, W, h * 0.35); };
  riga(0, () => { barre(8, 250, 25.6, 5); corrente(4, 9); corrente(232, 8); });
  riga(1, () => {   // ferro battuto: bacchette, anelli e ricci
    barre(8, 250, 42.67, 5); corrente(4, 9); corrente(52, 5); corrente(236, 8); g.strokeStyle = S(190); g.lineWidth = 5;
    for (let x = 0; x <= W; x += 42.67) { g.beginPath(); g.arc(x, 31, 15, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x, 146, 14, 40, 0, 0, 7); g.stroke(); }
  });
  riga(2, () => { g.fillStyle = S(236); g.fillRect(0, 0, W, 256); g.fillStyle = S(205); g.fillRect(0, 14, W, 4); g.fillRect(0, 232, W, 4); for (let i = 0; i < 700; i++) { g.fillStyle = S(222 + (i * 37) % 30); g.fillRect((i * 97) % W, 20 + (i * 57) % 210, 3, 3); } });
  riga(3, () => {   // vetro retinato fra montanti
    g.fillStyle = S(176, 0); g.fillRect(0, 22, W, 214); g.strokeStyle = S(150, 0); g.lineWidth = 1.5; for (let x = -256; x < W; x += 12) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 214, 236); g.stroke(); g.beginPath(); g.moveTo(x + 214, 22); g.lineTo(x, 236); g.stroke(); }
    g.fillStyle = S(196, 0); g.beginPath(); g.moveTo(40, 22); g.lineTo(96, 22); g.lineTo(30, 236); g.lineTo(-20, 236); g.fill();
    for (const x of [0, 128, 256]) { g.fillStyle = S(200); g.fillRect(x - 6, 4, 12, 248); } corrente(4, 10); corrente(20, 5); corrente(234, 7);
  });
  riga(4, () => {   // colonnine bombate
    for (let x = 21.33; x < W; x += 42.67) for (let y = 30; y < 236; y++) { const t = (y - 30) / 206, r = t < 0.07 || t > 0.93 ? 15 : 7 + 10 * Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.98) ** 1.5), 1.6);
      const gr = g.createLinearGradient(x - r, 0, x + r, 0); gr.addColorStop(0, S(188)); gr.addColorStop(0.35, S(255)); gr.addColorStop(1, S(150)); g.fillStyle = gr; g.fillRect(x - r, y, r * 2, 1.2); }
    g.fillStyle = S(250); g.fillRect(0, 4, W, 27); g.fillStyle = S(170); g.fillRect(0, 27, W, 5); g.fillStyle = S(235); g.fillRect(0, 232, W, 22);
  });
  riga(5, () => { barre(8, 130, 25.6, 5); corrente(4, 9); g.fillStyle = S(226); g.fillRect(0, 122, W, 130); g.fillStyle = S(180); g.fillRect(0, 122, W, 5); for (const x of [0, 128, 256]) g.fillRect(x - 2, 122, 4, 130); });
  riga(6, () => { g.fillStyle = S(255); g.fillRect(0, 0, W, 256); });
  riga(7, () => {   // a sinistra la griglia del condizionatore, a destra foglie
    g.fillStyle = S(236); g.fillRect(0, 0, 128, 256); g.fillStyle = S(120); g.beginPath(); g.arc(50, 128, 44, 0, 7); g.fill(); g.strokeStyle = S(190); g.lineWidth = 4; for (let r = 8; r < 46; r += 9) { g.beginPath(); g.arc(50, 128, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = S(110 + (i * 53) % 146); g.beginPath(); g.ellipse(140 + (i * 71) % 108, 24 + (i * 131) % 208, 11, 6, i, 0, 7); g.fill(); }
  });
  const I = g.getImageData(0, 0, W, H).data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, d = ((H - 1 - y) * W + x) * 4, a = I[o + 3]; D[d] = a > 40 ? I[o] : 170; D[d + 1] = a > 40 ? I[o + 1] : 255; D[d + 2] = 0; D[d + 3] = a; }
  const t = new THREE.DataTexture(D, W, H); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// il materiale: tinta per vertice, trama coi vuoti, e oltre U.uBalR sfuma a retino dove ricomincia il balcone disegnato
function materiale(msaa) {
  const m = new THREE.MeshLambertMaterial({ map: trama(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.4, alphaToCoverage: msaa });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBalR = U.uBalR;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBalR;')
      .replace('#include <map_fragment>', `float bd = length(vViewPosition); { vec2 rp = floor(mod(gl_FragCoord.xy, 4.0)); if (bd > uBalR - 6.0 * fract((rp.x * 5.0 + rp.y * 7.0 + 0.5) / 16.0)) discard; }
      vec4 tb = texture2D(map, vMapUv); float lu = tb.r * tb.r; diffuseColor.a = tb.a;`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(lu) * vec3(0.93, 1.0, 1.0), vColor.rgb * lu * 1.12, tb.g);')
      // lontano le bacchette sono più sottili di un pixel: invece di sparire (alphaTest) diventano una velatura
      .replace('#include <alphatest_fragment>', `{ vec2 tx = fwidth(vMapUv) * vec2(256.0, 2048.0); float lod = smoothstep(1.2, 3.0, max(tx.x, tx.y)), al = mix(smoothstep(0.4, 0.4 + fwidth(tb.a) + 0.001, tb.a), min(1.0, tb.a * 1.5), lod);
        #ifdef ALPHA_TO_COVERAGE
        diffuseColor.a = al; if (al < 0.02) discard;
        #else
        vec2 rq = floor(mod(gl_FragCoord.xy, 4.0)); if (al < mix(0.5, fract((rq.x * 5.0 + rq.y * 7.0 + 0.5) / 16.0), lod)) discard; diffuseColor.a = 1.0;
        #endif
      }`);
  };
  m.customProgramCacheKey = () => 'balconi2'; return m;
}

// ---------------------------------------------------------------- costruzione
const VB = (k, y) => (k + 0.016 + 0.968 * y) / RIGHE;
class Pezzi {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; }
  // rettangolo a b c d (in giro), normale n; riga della trama k, da u0 a u1 (metri) e da v0 a v1 (0…1 della fascia)
  q(a, b, c, d, n, col, k = 6, u0 = 0.1, u1 = 0.2, v0 = 0.4, v1 = 0.6) {
    const o = this.p.length / 3, ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2];
    const dir = (ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2];
    this.p.push(...a, ...b, ...c, ...d); for (let e = 0; e < 4; e++) { this.n.push(n[0], n[1], n[2]); this.c.push(col[0], col[1], col[2]); }
    this.t.push(u0 / TM, VB(k, v0), u1 / TM, VB(k, v0), u1 / TM, VB(k, v1), u0 / TM, VB(k, v1));
    if (dir >= 0) this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
  }
  fine() {
    const nv = this.p.length / 3, n = new Int8Array(nv * 4), c = new Uint16Array(nv * 4);
    for (let v = 0; v < nv; v++) for (let e = 0; e < 3; e++) { n[v * 4 + e] = Math.round(this.n[v * 3 + e] * 127); c[v * 4 + e] = Math.min(65535, Math.max(0, this.c[v * 3 + e] * 65535)); }
    return { nv, p: new Float32Array(this.p), n, t: new Float32Array(this.t), c, i: new Uint32Array(this.i) };
  }
}
const dentro = (r, x, z) => { let k = false; for (let a = 0, n = r.length, b = n - 2; a < n; b = a, a += 2) if ((r[a + 1] > z) !== (r[b + 1] > z) && x < (r[b] - r[a]) * (z - r[a + 1]) / (r[b + 1] - r[a + 1]) + r[a]) k = !k; return k; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const CHIARO = cl(0xece5d4), VERDE = [0x4f7a3a, 0x6b8f45, 0x5a7d4f].map(cl), COTTO = cl(0xb5673f), PANNI = [0xd9dde2, 0x5f86a8, 0xc77b6a, 0xe6d9a8, 0x8a9a7c].map(cl), NC = cl(0xe4e4df);

// Un palazzo: R = { b, sd, y1, flat, wall, cg, lati: [{ a: [x, z], u, n, L, nb, ge, fh, yt, fam, chiuse, vetrine, gm, basso }] }
// a tappe: una fila di balconi per volta (un condominio intero voleva 20 ms)
function* costruisci(w, R) {
  const G = new Pezzi(), { b, sd } = R, pat = sd % 6, ring = Math.floor(sd / 6) % 6, tin = Math.floor(sd / 36) % 6, sol = SOLETTA[tin], fer = ring === 4 ? cl(0xf0ede4) : ring === 2 ? sol : FERRO[tin];
  const storico = b.k === 'storico' || b.k === 'chiesa' || b.k === 'centro', bb = R.bb, rr = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + 2;
  const col = w.nearColliders((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2, rr).filter((c) => c.r && !c.lin && c.y1 - c.y0 > 2.5);
  const libero = (L, s0, s1, D, y) => { for (const [s, t] of [[s0 + 0.05, D], [(s0 + s1) / 2, D + 0.35], [s1 - 0.05, D], [s0 + 0.05, D * 0.5], [s1 - 0.05, D * 0.5]]) { const x = L.a[0] + L.u[0] * s + L.n[0] * t, z = L.a[1] + L.u[1] * s + L.n[1] * t; for (const c of col) if (c.y1 > y - 0.6 && dentro(c.r, x, z)) return false; } return true; };
  const su = [0, 1, 0], giu = [0, -1, 0];
  for (const L of R.lati) {
    const { a, u, n, nb, ge, fh, yt } = L, dl = L.L / nb, nn = [n[0], 0, n[1]], ns = [-u[0], 0, -u[1]], nd = [u[0], 0, u[1]];
    const P = (s, t, y) => [a[0] + u[0] * s + n[0] * t, y, a[1] + u[1] * s + n[1] * t];
    // trave: s0…s1 lungo il lato, t0…t1 in fuori, y0…y1; facce davanti, fianchi, sopra, sotto
    const trave = (s0, s1, t0, t1, y0, y1, c, f = 31, cs = c) => {
      if (f & 1) G.q(P(s0, t1, y0), P(s1, t1, y0), P(s1, t1, y1), P(s0, t1, y1), nn, c);
      if (f & 2) { G.q(P(s0, t0, y0), P(s0, t1, y0), P(s0, t1, y1), P(s0, t0, y1), ns, c); G.q(P(s1, t0, y0), P(s1, t1, y0), P(s1, t1, y1), P(s1, t0, y1), nd, c); }
      if (f & 4) G.q(P(s0, t0, y1), P(s1, t0, y1), P(s1, t1, y1), P(s0, t1, y1), su, cs);
      if (f & 8) G.q(P(s0, t0, y0), P(s1, t0, y0), P(s1, t1, y0), P(s0, t1, y0), giu, mix(mul(c, 1.5), CHIARO, 0.35));   // da sotto arriva solo la luce riflessa dalla strada: si schiarisce
    };
    const vT = (R.y1 - ge) / fh, piani = Math.floor(vT - 0.62), lib = (s) => !L.chiuse.some((k) => s > k[0] && s < k[1]);
    // ---- balconi
    if (L.fam === 1 || L.fam === 3) for (let k = 0; k < nb; k++) {
      if (!balcone(L.fam, pat, nb, k)) continue;
      let e = k; if (L.fam === 3) while (e + 1 < nb && balcone(3, pat, nb, e + 1)) e++;
      const s0 = L.fam === 3 ? (k + 0.04) * dl : (k + 0.1) * dl, s1 = L.fam === 3 ? (e + 0.96) * dl : (k + 0.9) * dl, D0 = L.fam === 3 ? 1.25 : storico ? 0.62 : 0.95;
      for (let fl = 1; fl <= piani; fl++) {
        const y0 = ge + fl * fh, ys = y0 + YS * fh, yr = y0 + YR * fh; if (yr > yt + 0.05) break;
        if (fl === 1 && L.alte.some((h) => h[1] > s0 && h[0] < s1 && h[2] > y0 - 0.05)) continue;   // insegna o portone alti fin lì
        const raso = fl < 3 && [s0, s1].some((s) => { const q = P(s, 0.6, 0); return w.groundAt(q[0], q[2]) > y0 - 2.15; });   // via in salita: sotto non ci si passa, la ringhiera resta a filo del muro
        const D = raso ? 0.12 : libero(L, s0, s1, D0, y0) ? D0 : libero(L, s0, s1, 0.5, y0) ? 0.5 : 0.12, din = D - 0.05;
        trave(s0, s1, 0, D, y0, ys, sol, 15, cl(0xa9a196));
        if (tin === 4 && storico && D > 0.3) for (const s of [s0 + 0.22, s1 - 0.22]) trave(s - 0.08, s + 0.08, 0, D * 0.75, y0 - 0.2, y0, sol, 11);   // mensole
        const V = (p0, p1, un, l) => G.q(P(p0[0], p0[1], ys), P(p1[0], p1[1], ys), P(p1[0], p1[1], yr), P(p0[0], p0[1], yr), un, fer, ring, 0, l, 0, 1);
        const gr = Math.max(1, Math.round((s1 - s0) / TM)) * TM, gd = ring === 2 ? 0.3 : Math.max(0.5, Math.round(D / TM * 2) / 2) * TM;
        V([s0 + 0.03, din], [s1 - 0.03, din], nn, gr); V([s0 + 0.03, 0], [s0 + 0.03, din], ns, gd); V([s1 - 0.03, 0], [s1 - 0.03, din], nd, gd);
        const hw = ring === 2 || ring === 4 ? 0.07 : 0.03, hh = ring === 2 || ring === 4 ? 0.07 : 0.035, fc = ring === 2 ? CHIARO : ring === 5 ? sol : fer;   // corrimano
        trave(s0 - 0.01, s1 + 0.01, din - hw, din + hw, yr - hh, yr + 0.01, fc, 7); if (D > 0.3) for (const s of [s0 + 0.03, s1 - 0.03]) trave(s - hw, s + hw, 0, din, yr - hh, yr + 0.01, fc, 4);
        if (D < 0.4) continue;
        for (let j = k; j <= e; j++) {
          const c = (j + 0.5) * dl, h = (j * 13 + fl * 17 + sd * 7) % 29;
          if (tenda(L.fam, j, fl, sd) && D > 0.9) {   // tenda da sole abbassata: teli a righe
            const T = TENDE[sd % 5], a0 = (j + 0.05) * dl, a1 = (j + 0.95) * dl, yA = y0 + YT1 * fh, yB = y0 + YT0 * fh, nt = [n[0] * 0.6, 0.8, n[1] * 0.6];
            for (let r = 0; r < 8; r++) { const x0 = a0 + (a1 - a0) * r / 8, x1 = a0 + (a1 - a0) * (r + 1) / 8, cc = T[r & 1]; G.q(P(x0, 0.03, yA), P(x1, 0.03, yA), P(x1, D + 0.12, yB), P(x0, D + 0.12, yB), nt, cc); G.q(P(x0, D + 0.12, yB - 0.18), P(x1, D + 0.12, yB - 0.18), P(x1, D + 0.12, yB), P(x0, D + 0.12, yB), nn, mul(cc, 0.95)); }
          }
          if (h < 4 && ring !== 2) { const x = c + (h - 1.5) * 0.45; trave(x - 0.13, x + 0.13, din - 0.33, din - 0.08, ys, ys + 0.24, COTTO, 7); const f = VERDE[h % 3], y1 = ys + 0.24, y2 = y1 + 0.42 + 0.1 * h; G.q(P(x - 0.27, din - 0.2, y1 - 0.05), P(x + 0.27, din - 0.2, y1 - 0.05), P(x + 0.27, din - 0.2, y2), P(x - 0.27, din - 0.2, y2), nn, f, 7, 0.64, 1.17, 0.05, 0.95); G.q(P(x, din - 0.42, y1 - 0.05), P(x, din + 0.02, y1 - 0.05), P(x, din + 0.02, y2), P(x, din - 0.42, y2), nd, f, 7, 0.64, 1.17, 0.05, 0.95); }
          else if (h === 5 && L.fam === 3) { const x = c + 0.95; trave(x - 0.4, x + 0.4, 0.04, 0.34, ys + 0.12, ys + 0.7, NC, 6); G.q(P(x - 0.4, 0.34, ys + 0.12), P(x + 0.4, 0.34, ys + 0.12), P(x + 0.4, 0.34, ys + 0.7), P(x - 0.4, 0.34, ys + 0.7), nn, NC, 7, 0.02, 0.58, 0.12, 0.88); }
          else if (h === 9 && L.fam === 3 && fl > 1) for (let r = 0; r < 4; r++) { const x = c - 0.95 + r * 0.5, d2 = 0.5 + ((r * 7 + sd) % 5) * 0.09, cc = PANNI[(r * 3 + sd + j) % 5]; G.q(P(x, D + 0.1, yr - d2), P(x + 0.42, D + 0.1, yr - d2), P(x + 0.42, D + 0.1, yr - 0.03), P(x, D + 0.1, yr - 0.03), nn, cc); }   // panni stesi
          if (L.fam === 3 && j < e && (j - k) % 2 === 1) G.q(P((j + 1) * dl, 0, ys), P((j + 1) * dl, din, ys), P((j + 1) * dl, din, yr + 0.55), P((j + 1) * dl, 0, yr + 0.55), nd, FERRO[tin], 3, 0, TM, 0, 1);   // divisorio di vetro retinato fra due alloggi
        }
      }
      k = e; yield;
    }
    if (L.mu) yield* L.mu.fai(G, R, L, { P, trave, libero, nn, ns, nd, w, TM });   // (gt81) lato rilevato dal vero: i pezzi misurati (js/muri.js)
    // ---- condizionatori sotto qualche finestra dei condomini
    if (!L.mu && !storico && L.fam < 4 && L.L > 5) for (let fl = 1; fl <= piani; fl++) for (let k = 0; k < nb; k++) if ((k * 11 + fl * 19 + sd * 5) % 41 === 3 && !((L.fam & 1) && balcone(L.fam, pat, nb, k)) && ge + (fl + 0.3) * fh < yt) {
      const x = (k + 0.5) * dl, y = ge + (fl + 0.02) * fh; if (!libero(L, x - 0.4, x + 0.4, 0.35, y)) continue; trave(x - 0.4, x + 0.4, 0, 0.3, y, y + 0.55, NC, 14); G.q(P(x - 0.4, 0.3, y), P(x + 0.4, 0.3, y), P(x + 0.4, 0.3, y + 0.55), P(x - 0.4, 0.3, y + 0.55), nn, NC, 7, 0.02, 0.58, 0.12, 0.88);
    }
    // ---- cornicione e ringhiera della terrazza
    if (L.L > 1.2 && yt >= R.y1 - 0.01 && R.y1 - ge > 4.5 && L.fam < 4 && !(L.mu && L.mu.T)) {
      const D = libero(L, 0, L.L, 0.45, R.y1 - 0.3) ? (R.flat ? 0.45 : 0.3) : 0, c = mix(R.wall, CHIARO, 0.8);
      if (D) { trave(-D * 0.98, L.L + D * 0.98, 0, D, R.y1 - 0.16, R.flat ? R.y1 + 0.02 : R.y1 - 0.02, c, 15); if (storico) trave(-D * 0.5, L.L + D * 0.5, 0, D * 0.5, R.y1 - 0.34, R.y1 - 0.16, mul(c, 0.95), 11); }
      if (R.flat && sd % 3 !== 1 && vT > 2.5 && R.y1 + 0.7 <= yt + 0.01) { const y = R.y1 + 0.7, gr = Math.max(1, Math.round(L.L / TM)) * TM; G.q(P(0.1, -0.12, y), P(L.L - 0.1, -0.12, y), P(L.L - 0.1, -0.12, y + 0.4), P(0.1, -0.12, y + 0.4), nn, FERRO[tin === 1 ? 4 : tin], 0, 0, gr, 0.45, 1); }
    }
    // ---- pilastrini fra le vetrine
    if (L.gm && L.vetrine && L.L > 5) for (let k = 0; k <= nb; k++) {
      const s = Math.max(0.17, Math.min(L.L - 0.17, k * dl)); if (!lib(s) || !libero(L, s - 0.2, s + 0.2, 0.2, ge + 1)) continue;
      trave(s - 0.17, s + 0.17, 0, 0.09, ge - 0.5, ge + fh * 0.76, mul(R.cg, 1.08), 7);
    }
    yield;
  }
  return G.fine();
}

const TUTTI = [{ start: 0, count: Infinity, materialIndex: 0 }], BUCHI = [], scatola = (p) => { const b = Float32Array.of(1e9, 1e9, 1e9, -1e9, -1e9, -1e9); for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < b[k]) b[k] = p[i]; if (p[i] > b[k + 3]) b[k + 3] = p[i]; } return b; };
const vicino = (a, b) => a.dq - b.dq;
export class Facciate {
  constructor(world, q) {
    this.w = world; this.R = { low: 45, mid: 95, high: 125 }[q] || 95; this.mat = null; this.q = q; this.mesh = null; this.C = null; this.cap = 0; this.posti = new Map(); this.liberi = []; this.giro = 0; this.vicini = [];
  }
  raggio() { return U.uBalR.value; }
  // (gt67) il posto per i balconi si prende tutto sulla schermata d'inizio, quanti ne servono nel punto più fitto di Savona (gt74: 44, 70 e 83
  // mila, contati su tutta la mappa): allargarlo in partita rimandava alla scheda dieci megabyte in un fotogramma
  prepara() { if (!this.mesh) { this.allarga(0); this.n = 0; this.mesh.visible = false; } }
  // chiamata da buildBuildings per ogni palazzo coi lati da rivestire
  registra(t, R) { if (!R.lati.length) return; (t.fac || (t.fac = [])).push(R); }
  dist(R, x, y, z) { const b = R.bb; return Math.hypot(Math.max(0, b[0] - x, x - b[2]), Math.max(0, z < b[1] ? b[1] - z : z - b[3]), Math.max(0, y - R.y1 - 1)); }
  // a ogni fotogramma, dalla camera: prepara i palazzi vicini un po' per volta, rifà la mesh quando serve; subito: tutto adesso (foto, prove)
  passo(x, y, z, subito = false) {
    const w = this.w, RM = this.R + 22, now = performance.now(), T = w.TILE, ms = Math.max(0.4, quota(0.2, 1, 1.6)); let manca = this.R;   // ms: meno, se in questo fotogramma si sta già facendo un riquadro
    const V = this.vicini; V.length = 0; let nuovo = false;   // (gt80) i palazzi vicini, dal più vicino: R.dq la distanza
    for (const t of w.tiles.values()) {
      if (!t.fac || !t.ready) continue; const lontano = Math.hypot(Math.max(0, Math.abs(x - t.ox - T / 2) - T / 2), Math.max(0, Math.abs(z - t.oz - T / 2) - T / 2)) > RM + 40;
      if (lontano) { if (t.facV) { for (const R of t.fac) R.g = R.it = null; t.facV = false; } continue; }
      t.facV = true;
      for (const R of t.fac) { const d = this.dist(R, x, y, z); if (d < RM) { R.dq = d; V.push(R); } }
    }
    V.sort(vicino);
    for (const R of V) if (!R.g) {
      const it = R.it || (R.it = costruisci(w, R)); let o = null; while ((subito || performance.now() - now < ms) && !(o = it.next()).done);
      if (!o || !o.done) { manca = Math.min(manca, R.dq - 1); break; } R.g = o.value; R.it = null; nuovo = true;
    }
    // quando la camera si è spostata, o sono pronti palazzi nuovi, si aggiungono e si tolgono solo quelli che cambiano
    const C = this.C, mosso = !C || Math.hypot(x - C[0], z - C[2], y - C[1]) > 14;
    if (subito || mosso || nuovo || this.resta) { const f = manca < this.R ? manca : RM; this.fino = this.monta(V, f, subito); this.C = [x, y, z]; this.resta = this.fino < f || manca < this.R; }
    const lim = this.C ? Math.min(this.R, this.fino - Math.hypot(x - this.C[0], z - this.C[2], y - this.C[1])) : 0, u = U.uBalR;
    u.value = Math.max(0, subito ? lim : lim < u.value ? lim : Math.min(lim, u.value + 1.5)); if (this.mesh) this.mesh.visible = u.value > 1 && this.n > 0; if (!subito) speso(performance.now() - now);
  }
  // Una mesh sola, tutta di rettangoli (4 vertici, 6 indici): ogni palazzo ha il suo posto e alla scheda grafica vanno solo i pezzi cambiati
  // (rifarla intera ogni 14 m voleva dire 20 MB al secondo guidando). Al massimo 5000 rettangoli a fotogramma; torna fin dove è completa
  monta(V, fino, subito) {
    const g0 = ++this.giro, P = this.posti; let fatti = 0, fin = fino, cambia = !this.fila;
    for (const R of V) { const s = P.get(R); if (s) s[2] = g0; }
    for (const [R, s] of P) if (s[2] !== g0) { P.delete(R); this.libera(s[0], s[1]); cambia = true; }   // usciti dal raggio, o di un riquadro lasciato
    for (const R of V) {
      const d = R.dq; if (!R.g || d > fino) break; if (P.has(R)) continue; const n = R.g.nv / 4; if (!n) { P.set(R, [0, 0, g0]); continue; }
      if (fatti && fatti + n > 5000 && !subito) { fin = d - 0.01; break; } fatti += n;
      let a = this.posto(n); if (a < 0) { this.allarga(n); a = this.posto(n); } P.set(R, [a, n, g0]); this.scrivi(R.g, a); cambia = true;
    }
    if (this.mesh) { const L = this.liberi, u = L[L.length - 1]; this.n = u && u[0] + u[1] === this.cap ? u[0] : this.cap; this.mesh.geometry.setDrawRange(0, this.n * 6); if (cambia) this.fila = [...P].filter(([, s]) => s[1]).map(([R, s]) => ({ a: s[0], n: s[1], b: R.g.bb || (R.g.bb = scatola(R.g.p)) })).sort((a, b) => a.a - b.a); }
    return fin;
  }
  // (gt74) la mesh è una, ma i palazzi stanno attorno alla camera: se ne disegnano al più quattro tratti, saltando le file più lunghe di palazzi che non si
  // vedono (V, js/vista.js) o che non possono fare ombra. three.js legge i tratti quando chiede se la mesh è in vista, prima per il disegno e poi per l'ombra
  scegli(V, ombra) {
    const T = this.tratti || (this.tratti = [0, 1].map(() => [0, 1, 2, 3].map(() => ({ start: 0, count: 0, materialIndex: 0 })))), G = T[+ombra], B = BUCHI; let n = 0, a = -1, z = 0; B.length = 0;
    for (const e of this.fila || BUCHI) { if (!(ombra ? V.faOmbra(e.b) : V.inVista(e.b))) continue; if (a < 0) a = e.a; else if (e.a - z > 150) B.push(z, e.a); z = e.a + e.n; }
    if (a < 0) return false; while (B.length > 6) { let m = 0; for (let i = 2; i < B.length; i += 2) if (B[i + 1] - B[i] < B[m + 1] - B[m]) m = i; B.splice(m, 2); }
    const L = this.mesh.geometry.groups = ombra ? this.gO || (this.gO = []) : this.gV || (this.gV = []); L.length = 0;
    for (let i = 0; i <= B.length; i += 2) { const q = G[n++]; q.start = a * 6; q.count = ((i < B.length ? B[i] : z) - a) * 6; a = B[i + 1]; L.push(q); } return true;
  }
  tutti() { if (this.mesh) this.mesh.geometry.groups = TUTTI; }
  posto(n) { const L = this.liberi; for (let k = 0; k < L.length; k++) if (L[k][1] >= n) { const a = L[k][0]; L[k][0] += n; if (!(L[k][1] -= n)) L.splice(k, 1); return a; } return -1; }
  libera(a, n) {
    if (!n) return; const L = this.liberi, I = this.mesh.geometry.index; I.array.fill(0, a * 6, (a + n) * 6); I.addUpdateRange(a * 6, n * 6); I.needsUpdate = true;   // triangoli nulli
    let k = 0; while (k < L.length && L[k][0] < a) k++; L.splice(k, 0, [a, n]);
    if (k + 1 < L.length && a + n === L[k + 1][0]) { L[k][1] += L[k + 1][1]; L.splice(k + 1, 1); } if (k && L[k - 1][0] + L[k - 1][1] === a) { L[k - 1][1] += L[k][1]; L.splice(k, 1); }
  }
  scrivi(e, a) {
    const g = this.mesh.geometry, A = g.attributes, I = g.index, v = a * 4, o = a * 6, n = e.nv;
    A.position.array.set(e.p, v * 3); A.normal.array.set(e.n, v * 4); A.uv.array.set(e.t, v * 2); A.color.array.set(e.c, v * 4); for (let k = 0; k < e.i.length; k++) I.array[o + k] = e.i[k] + v;
    for (const [q, s, c] of [[A.position, v * 3, n * 3], [A.normal, v * 4, n * 4], [A.uv, v * 2, n * 2], [A.color, v * 4, n * 4], [I, o, e.i.length]]) { q.addUpdateRange(s, c); q.needsUpdate = true; }
  }
  // non ci sta: geometria più grande, coi palazzi già montati rimessi in fila
  allarga(n) {
    let tot = n; for (const s of this.posti.values()) tot += s[1]; const cap = this.cap = Math.max({ low: 50000, mid: 78000, high: 90000 }[this.q] || 78000, Math.ceil(tot * 1.4)), g = new THREE.BufferGeometry();
    for (const [k, Z, s, nz] of [['position', Float32Array, 3], ['normal', Int8Array, 4, true], ['uv', Float32Array, 2], ['color', Uint16Array, 4, true]]) { const a = new THREE.BufferAttribute(new Z(cap * 4 * s), s, nz); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(cap * 6), 1).setUsage(THREE.DynamicDrawUsage)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    g.groups = TUTTI; if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.geometry = g; }
    else { this.mat = materiale(this.q !== 'low'); this.mesh = new THREE.Mesh(g, [this.mat]); this.mesh.scegli = (V, ombra) => this.scegli(V, ombra); this.mesh.name = 'balconi'; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; this.w.scene.add(this.mesh); }
    this.liberi = [[0, cap]]; for (const [R, s] of this.posti) if (s[1]) { s[0] = this.posto(s[1]); this.scrivi(R.g, s[0]); }
    for (const a of [...Object.values(g.attributes), g.index]) a.clearUpdateRanges();   // la prima volta va comunque su intera
  }
}
