// (gt62) Trame dei muri fatti a mano (mesh dei muri del riquadro: luoghi simbolo, js/luoghi*.js). Mattoni, pietra a spacco, coppi,
// doghe e tessere li disegna lo shader nel punto del mondo in cui stanno, a partire dal colore dei vertici: niente texture,
// niente triangoli e nessuna chiamata di disegno in più. Il numero sta nell'attributo «trama» (chi non ce l'ha vale 0: colore pieno).
// 1 mattoni, 2 pietra a spacco, 3 opera incerta a conci chiari, 4 coppi, 5 doghe, 6 tessere, 7 vetro (la parte decimale decide
// quando si accende la sera), 8 ghiaia, 9 prato, 10 asfalto vecchio, 11 foglie. Da lontano la trama sfuma nel colore medio, senza sfarfallio.
// Dal 12 in su (gt79) sono solo etichette di materiale: 12 ceramica e smalto, 13 legno, 14 metallo, 15 lastre di pietra levigata, 16 cemento. Qui restano
// colore pieno; js/rilievo.js, quando i materiali veri sono accesi, legge da lì che superficie è.
import * as THREE from 'three';
import { conSpigoli } from './spigoli.js?v=gt102';

export const TR = { liscio: 0, mattoni: 1, pietra: 2, incerta: 3, coppi: 4, doghe: 5, tessere: 6, vetro: 7, ghiaia: 8, prato: 9, asfalto: 10, foglie: 11, smalto: 12, legno: 13, metallo: 14, lastre: 15, cemento: 16, consumato: 17 };

export function matMuri(uWin) {
  const M = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  M.onBeforeCompile = (sh) => {
    sh.uniforms.uWin = uWin;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float trama; varying float vTr; varying vec3 vTp; varying vec3 vTn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTr = trama; vTp = position; vTn = normal;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (trama > 10.5 && trama < 11.5) objectNormal = normalize(objectNormal + vec3(0.0, 1.1, 0.0));   // fogliame: la luce non fa le facce')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\n  if (trama > 7.99 && trama < 10.5 && normal.y > 0.9) worldPosition.y += 0.18;   // prati e asfalti stesi a terra: niente ombra di sé stessi con la luna bassa\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `
      uniform float uWin; varying float vTr; varying vec3 vTp; varying vec3 vTn;
      float th(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(th(i), th(i + vec2(1, 0)), f.x), mix(th(i + vec2(0, 1)), th(i + vec2(1, 1)), f.x), f.y); }
      // pietre: distanza dal bordo della cella e numero della pietra
      vec3 pietre(vec2 q){ vec2 i = floor(q), f = fract(q); float a = 9.0, b = 9.0; vec2 id = i;
        for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), c = i + g; vec2 r = g + 0.18 + 0.64 * vec2(th(c), th(c + 17.3)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = c; } else if (d < b) b = d; }
        return vec3(sqrt(b) - sqrt(a), th(id + 3.1), th(id + 9.7)); }
      vec3 trama(vec3 c, out vec3 luce){
        luce = vec3(0.0); float k = floor(vTr + 0.004); if (k > 11.5 && k < 16.5) return c; vec3 n = normalize(vTn); bool pari = abs(n.y) > 0.96;
        vec2 h = pari ? vec2(1.0, 0.0) : normalize(vec2(-n.z, n.x)); vec2 p = pari ? vTp.xz : vec2(dot(vTp.xz, h), vTp.y);
        float sp = 0.93 + 0.14 * tn(p * 0.8);   // sporco largo
        if (k > 16.5) {   // (gt82) intonaco e cemento consumati: macchie larghe, rappezzi bruni, colature dall'alto, grana
          float a = tn(p * 0.55 + 4.0), b = tn(p * 1.9 + 11.0), s = tn(vec2(p.x * 5.5, p.y * 0.45)), r = smoothstep(0.52, 0.68, 0.6 * a + 0.4 * b), lo = 1.0 - smoothstep(0.15, 0.7, fwidth(p.x) * 14.0 + fwidth(p.y) * 14.0);
          c *= 0.80 + 0.34 * a; c = mix(c, c * vec3(0.80, 0.70, 0.58), 0.75 * r); c *= 1.0 - 0.34 * smoothstep(0.55, 0.85, s); return c * mix(1.0, 0.86 + 0.28 * tn(p * 14.0), lo);
        }
        if (k < 1.5) {   // mattoni 25 x 7 cm a corsi sfalsati
          vec2 r = p / vec2(0.26, 0.075), aa = fwidth(r); r.x += 0.5 * mod(floor(r.y), 2.0); vec2 id = floor(r), f = fract(r);
          float lo = 1.0 - smoothstep(0.3, 1.1, aa.y), m = max(1.0 - smoothstep(0.03, 0.05 + aa.x, min(f.x, 1.0 - f.x)), 1.0 - smoothstep(0.09, 0.13 + aa.y, min(f.y, 1.0 - f.y)));
          c *= sp * mix(1.0, 0.8 + 0.4 * th(id), lo); return mix(c, vec3(dot(c, vec3(0.33))) * 1.15 + 0.03, m * lo * 0.5);
        }
        if (k < 3.5) {   // pietra: conci irregolari, più lunghi che alti
          vec2 r = p / (k < 2.5 ? vec2(0.40, 0.24) : vec2(0.62, 0.42)), aa = fwidth(r); vec3 v = pietre(r); float lo = 1.0 - smoothstep(0.35, 1.3, max(aa.x, aa.y)), m = 1.0 - smoothstep(0.04, 0.12 + aa.y, v.x);
          vec3 t = k < 2.5 ? mix(vec3(0.62, 0.68, 0.70), vec3(1.42, 1.28, 1.10), v.y) * (0.8 + 0.4 * v.z) : mix(vec3(0.84, 0.82, 0.78), vec3(1.14, 1.10, 1.02), v.y);
          c *= sp; vec3 q = c * mix(vec3(1.0), t, lo); return mix(q, c * (k < 2.5 ? 1.12 : 0.72), m * lo * 0.75);
        }
        if (k < 4.5) {   // coppi: file lungo la pendenza
          float s = sqrt(max(1.0 - n.y * n.y, 0.02)), u = dot(vTp.xz, h) / 0.21, w = pari ? vTp.z / 0.36 : vTp.y / s / 0.36, au = fwidth(u), aw = fwidth(w); vec2 id = vec2(floor(u), floor(w)); float lo = 1.0 - smoothstep(0.35, 1.0, au);
          c *= sp * mix(1.0, 0.86 + 0.28 * th(id), lo); return c * mix(0.86, (0.58 + 0.46 * sin(fract(u) * 3.1416)) * (0.86 + 0.14 * smoothstep(0.0, 0.2 + aw, fract(w))), lo);
        }
        if (k < 5.5) { float w = p.y / 0.11, a = fwidth(w), f = fract(w), lo = 1.0 - smoothstep(0.35, 1.0, a); return c * mix(0.86, 0.6 + 0.46 * smoothstep(0.0, 0.3 + a, f), lo); }   // doghe orizzontali
        if (k < 6.5) {   // tessere verticali sparse, bruno e avorio sul rosa mattone
          vec2 r = p / vec2(0.075, 0.24), aa = fwidth(r); r.y += 0.5 * mod(floor(r.x), 2.0) + 0.3 * th(vec2(floor(r.x), 2.0)); float v = th(floor(r)), lo = 1.0 - smoothstep(0.4, 1.2, aa.x); vec2 f = fract(r); float m = 1.0 - smoothstep(0.06, 0.14 + aa.x, min(f.x, 1.0 - f.x));
          vec3 t = v < 0.42 ? c * 0.42 : v < 0.62 ? c * 1.9 + 0.12 : v < 0.8 ? c * 1.35 : c; t = mix(c, t, lo); return mix(t, c * 0.8, m * lo * 0.6);
        }
        if (k < 7.5) {   // vetro: riflesso del cielo di sbieco, luce di sera
          vec3 vv = normalize(vViewPosition); float fr = pow(1.0 - abs(dot(normalize(vNormal), vv)), 3.0), e = max(vTr - 7.0, 0.0) * 1.1;
          luce = vec3(1.0, 0.76, 0.46) * step(e + 0.02, uWin * 2.3) * 0.5; return mix(c, vec3(0.40, 0.52, 0.60), clamp(0.10 + 0.12 * tn(p * 1.7) + 0.6 * fr, 0.0, 0.8));
        }
        if (k < 8.5) { vec2 r = p / 0.07, aa = fwidth(r); float lo = 1.0 - smoothstep(0.35, 1.0, max(aa.x, aa.y)); return c * sp * mix(1.0, 0.72 + 0.5 * th(floor(r)), lo); }
        if (k > 10.5) {   // foglie fitte: foglioline mosse una sull'altra, con le fessure in ombra, e ciuffi larghi più chiari e più scuri
          vec2 u = pari ? p : p + 0.35 * vec2(n.y, 0.0), r = u / vec2(0.03, 0.024) + 1.5 * vec2(tn(u * 24.0), tn(u * 24.0 + 5.1)), aa = fwidth(u / 0.027); float w = max(aa.x, aa.y), lo = 1.0 - smoothstep(0.35, 1.2, w), l2 = 1.0 - smoothstep(0.5, 1.6, w * 0.14);
          float g = 0.6 * tn(u * 5.0) + 0.4 * tn(u * 11.0 + 3.7); c *= vec3(0.70, 0.74, 0.52) * mix(0.78, 0.36 + 0.84 * g, l2) * (0.88 + 0.24 * tn(u * 1.3));
          if (lo > 0.01) { vec3 v = pietre(r); c *= mix(1.0, (0.6 + 0.9 * v.y) * mix(0.6, 1.0, smoothstep(0.0, 0.4, v.x)), lo); } return c;
        }
        if (k > 9.5) {   // asfalto vecchio: grana fine, crepe a ragnatela (lontane si allargano e sfumano, mai a puntini), rattoppi larghi
          vec2 r = p / 0.035, q = p / 0.8, aa = fwidth(r); float lo = 1.0 - smoothstep(0.2, 0.8, max(aa.x, aa.y)), aq = max(fwidth(q.x), fwidth(q.y)), l2 = (1.0 - smoothstep(0.12, 0.4, aq)) * 0.035 / (0.035 + 0.5 * aq); vec3 v = pietre(q + 0.25 * vec2(tn(p * 5.0), tn(p * 5.0 + 7.0)));
          c *= (0.86 + 0.28 * tn(p * 0.35)) * mix(1.0, 0.86 + 0.18 * tn(p * 95.0) + 0.1 * tn(p * 38.0 + 9.0), lo); return c * (1.0 - 0.5 * l2 * smoothstep(0.5, 0.75, tn(p * 0.5 + 3.0)) * (1.0 - smoothstep(0.01, 0.035 + aq, v.x)));
        }
        float g = tn(p * 9.0), lo = 1.0 - smoothstep(0.1, 0.6, fwidth(p.x) * 9.0); return c * (0.72 + 0.4 * tn(p * 1.1)) * mix(1.0, 0.7 + 0.6 * g, lo);   // prato
      }
      void main() {`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n  vec3 trL = vec3(0.0); if (vTr > 0.5) diffuseColor.rgb = trama(diffuseColor.rgb, trL);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += trL;');
    conSpigoli(sh, { onda: 'vTr < 0.5 || vTr > 14.5 ? 0.05 : 0.0' });
  };
  M.customProgramCacheKey = () => 'muri10';
  return M;
}
