// Spigoli arrotondati e intonaco a mano (gt95). Muri, pilastri e cordoli sono scatole: da vicino due facce che si incontrano su una riga netta sembrano finte.
// Qui lo spigolo si arrotonda nella luce, non nella forma: negli ultimi centimetri la normale gira verso la faccia accanto, e a metà strada le due facce
// hanno la stessa. Nessun triangolo in più e nessun byte in più: che lati di una faccia sono spigoli sta nel quarto byte della normale, che era vuoto.
//   attributo «orlo» = x + 15 y; x (da -7 a 7) vale 7 sul lato destro e -7 sul sinistro, 0 dove non c'è spigolo; y (-1, 0, 1) lo stesso, sotto e sopra
// Quanto manca allo spigolo lo dice la pendenza di quei numeri sulla superficie. Il raggio cambia un po' lungo la riga e i muri ondeggiano di un paio di
// gradi: l'intonaco è tirato a mano. Oltre una trentina di metri non si vede e non si calcola.
import * as THREE from 'three';

const PEZZO = `
  float spK = 0.0;   // quanto si è sullo spigolo: serve a chi ha una luce diversa da faccia a faccia (portici, js/daynight.js)
  void spigoli(inout vec3 N, inout vec3 col, vec2 o, float onda, float raggio) {
    vec3 V = - vViewPosition, sx = dFdx(V), sy = dFdy(V); vec2 ox = dFdx(o), oy = dFdy(o); float px = sqrt(length(sx) * length(sy));
    if (px > 0.05) return; float vic = 1.0 - smoothstep(0.018, 0.05, px); mat3 R = mat3(viewMatrix); vec3 w = V * R + cameraPosition, n0 = N;
    if (onda > 0.0) N += R * (onda * vic * vec3(sin(w.y * 2.3 + 1.7 * sin(w.x * 1.1 + w.z * 0.9)), 0.8 * sin((w.x + w.z) * 1.9 + 1.3 * sin(w.y * 1.3)), sin(w.y * 1.7 + 2.0 * sin(w.z * 1.2 - w.x))));
    if (dot(abs(ox) + abs(oy), vec2(1.0)) > 0.0) {
      vec3 r1 = cross(sy, n0), r2 = cross(n0, sx); float det = dot(sx, r1);
      if (abs(det) > 1e-12) for (int i = 0; i < 2; i ++) {
        vec3 G = (r1 * ox[i] + r2 * oy[i]) / det; float g = length(G); if (g < 1e-4) continue;
        float m = 0.28 * sin(dot(w, vec3(2.6, 3.7, 2.9)) + 1.3 * sin(w.y * 1.9)) + 0.14 * sin(dot(w, vec3(-7.0, 11.0, 8.0)) + 1.5 * sin(w.y * 5.3)), r = min(raggio * (1.0 + m), 0.55 / g), k = clamp(1.0 - (1.0 - abs(o[i])) / (g * r), 0.0, 1.0) * vic;
        N += G * (sign(o[i]) * k / g); spK = max(spK, k); col *= 1.0 + k * k * (0.16 + 0.3 * m);   // sullo spigolo l'intonaco è battuto: più chiaro, a tratti
      }
    }
    N = normalize(N);
  }
`;
// o: da dove si leggono gli orli nel frammento (senza: dall'attributo); onda: quanto è mosso il muro; raggio: metri
export function conSpigoli(sh, { o, onda = '0.05', raggio = '0.09' } = {}) {
  const cambia = (k, a, b) => { const t = sh[k].replace(a, () => b); if (t === sh[k]) console.error('spigoli: lo shader è cambiato', a); sh[k] = t; };
  if (!o) {
    cambia('vertexShader', '#include <common>', '#include <common>\nattribute float orlo; varying vec2 vOr;');
    cambia('vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\n{ float y = floor((orlo + 7.5) / 15.0); vOr = vec2((orlo - 15.0 * y) / 7.0, y); }');
    cambia('fragmentShader', '#include <common>', '#include <common>\nvarying vec2 vOr;');
  }
  cambia('fragmentShader', 'void main() {', PEZZO + 'void main() {');
  cambia('fragmentShader', '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n  spigoli(normal, diffuseColor.rgb, ${o || 'vOr'}, ${onda}, ${raggio});`);
}
export const orlo = (x, y) => Math.round(x * 7) + 15 * y;
export const attributoOrlo = (ib) => new THREE.InterleavedBufferAttribute(ib, 1, 3, false);

// Che lati dei riquadri sono spigoli: due facce a cavallo dello stesso lato che piegano in fuori. Se il muro continua dritto nel pezzo accanto lo spigolo non c'è.
// Q: primo vertice sciolto di ogni riquadro (A B C, A C D), P: posizioni sciolte, I: numero nuovo di ogni vertice, M: normali (4 byte), dove si scrive l'orlo
let T0 = new Int32Array(0);
export function* orli(Q, nq, P, I, M) {
  const E = nq * 4, C = new Float32Array(nq * 6), H = new Int32Array(E), S = new Int32Array(E); let L = 1024; while (L < E * 2) L *= 2; if (T0.length < L) T0 = new Int32Array(L); const T = T0, m = L - 1; T.fill(0, 0, L);
  const c = (v) => Math.round(v * 50), VQ = [0, 1, 2, 5], hv = (o) => (Math.imul(c(P[o]), 73856093) ^ Math.imul(c(P[o + 1]), 19349663) ^ Math.imul(c(P[o + 2]), 83492791)) | 0;
  for (let q = 0; q < nq; q++) {   // centro e normale di ogni riquadro, e i suoi lati nella tabella
    if (q % 4000 === 3999) yield; const i = Q[q] * 3, x = P[i], y = P[i + 1], z = P[i + 2], ax = P[i + 3] - x, ay = P[i + 4] - y, az = P[i + 5] - z, bx = P[i + 15] - x, by = P[i + 16] - y, bz = P[i + 17] - z; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1, o = q * 6;
    C[o] = (P[i + 3] + P[i + 15]) / 2; C[o + 1] = (P[i + 4] + P[i + 16]) / 2; C[o + 2] = (P[i + 5] + P[i + 17]) / 2; C[o + 3] = nx / l; C[o + 4] = ny / l; C[o + 5] = nz / l;
    if (ax * ax + ay * ay + az * az < 0.008 || bx * bx + by * by + bz * bz < 0.008) continue;   // stecche, ferri e fili: niente
    const h = [hv(i), hv(i + 3), hv(i + 6), hv(i + 15)]; for (let e = 0; e < 4; e++) { const a = h[e], b = h[(e + 1) & 3], k = q * 4 + e; let v = Math.imul(a + b, 2654435761 | 0) ^ (a ^ b); v ^= v >>> 15; if (!v) v = 1; H[k] = v; const t = v & m; S[k] = T[t]; T[t] = k + 1; }
  }
  for (let q = 0; q < nq; q++) {
    if (q % 4000 === 3999) yield; const o = q * 6, i = Q[q], nx = C[o + 3], ny = C[o + 4], nz = C[o + 5]; let s = 0;
    for (let e = 0; e < 4; e++) {
      const k = q * 4 + e, v = H[k]; if (!v) break; const p = (i + VQ[e]) * 3, ex = P[p], ey = P[p + 1], ez = P[p + 2]; let si = false;
      for (let r = T[v & m]; r; r = S[r - 1]) {
        if (H[r - 1] !== v) continue; const w = (r - 1) >> 2; if (w === q) continue; const u = w * 6, dx = C[u] - ex, dy = C[u + 1] - ey, dz = C[u + 2] - ez, d = Math.abs(nx * C[u + 3] + ny * C[u + 4] + nz * C[u + 5]);
        if (d > 0.93) { if ((dx - C[o] + ex) * (ex - C[o]) + (dy - C[o + 1] + ey) * (ey - C[o + 1]) + (dz - C[o + 2] + ez) * (ez - C[o + 2]) > 0) { const P2 = VQ[(e + 1) & 3], g = (i + P2) * 3, tx = P[g] - ex, ty = P[g + 1] - ey, tz = P[g + 2] - ez, ux = ty * nz - tz * ny, uy = tz * nx - tx * nz, uz = tx * ny - ty * nx; if (((C[o] - ex) * ux + (C[o + 1] - ey) * uy + (C[o + 2] - ez) * uz) * (dx * ux + dy * uy + dz * uz) < 0) { si = false; break; } } }
        else if (d < 0.9 && dx * nx + dy * ny + dz * nz < -0.004) si = true;
      }
      if (si) s |= 1 << e;
    }
    if (!s) continue; const w = (b, x, y) => { M[I[b] * 4 + 3] = orlo(x, y); }, x0 = s & 8 ? -1 : 0, x1 = s & 2 ? 1 : 0, y0 = s & 1 ? -1 : 0, y1 = s & 4 ? 1 : 0;
    w(i, x0, y0); w(i + 1, x1, y0); w(i + 2, x1, y1); w(i + 5, x0, y1);
  }
}
