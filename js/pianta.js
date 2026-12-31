// Pianta vera (gt81): marciapiedi, aiuole, isole e strisce ricalcati dai rilievi (tools/pianta.py, chiave pv dei riquadri). Superfici di
// forma qualsiasi al posto delle fasce di larghezza fissa di js/suoli.js: stesse trame, stesso materiale e stessa mesh dei marciapiedi.
import * as THREE from 'three';

const PASSO = 2.5, SOTTO = 0.06;   // lato delle celle del terreno; di quanto il cordolo entra nell'asfalto
const punti = (p, ox, oz) => { const o = []; let x = ox, z = oz; for (let i = 0; i < p.length; i += 2) o.push([x += p[i] / 100, z += p[i + 1] / 100]); return o; };

// i dati nuovi dentro quelli del riquadro: toglie quello che il rilievo sostituisce, aggiunge il resto (dopo che js/suoli.js ha unito i suoi)
export function innesta(d) {
  const v = d.pv; if (!v || v.ok) return; v.ok = 1; const no = v.no || {}, s = d.su || (d.su = {}), senza = (L, I) => { if (!L || !I) return L || []; const S = new Set(I); return L.filter((_, i) => !S.has(i)); };
  const via = (L, Q, r) => (!L || !Q ? L || [] : L.filter((e) => !Q.some((q) => Math.abs(q[0] - e[0]) < r && Math.abs(q[1] - e[1]) < r)));
  if (no.sw) s.sw = senza(s.sw, no.sw); if (v.sw) s.sw = (s.sw || []).concat(v.sw); if (no.sg) s.sg = senza(s.sg, no.sg); if (v.sg) s.sg = (s.sg || []).concat(v.sg);
  if (no.sdec) s.dec = senza(s.dec, no.sdec); v.nd = no.dec ? new Set(no.dec) : null;
  d.zeb = senza(d.zeb, no.zeb).concat(v.z || []); d.trees = via(d.trees, no.trees, 0.02).concat(v.tr || []);
  if (no.wl) d.wl = senza(d.wl, no.wl); if (v.wl) d.wl = (d.wl || []).concat(v.wl); if (d.wl) d.wl = d.wl.filter((w) => !Array.isArray(w[2]) || w[2].length);   // (gt88) muretti passati a tools/muraglie.py
 
  d.props = via(d.props, no.props, 0.02).concat(v.pr || []); if (no.cars) { d.cars = via(d.cars, no.cars, 0.02); if (s.cars) s.cars = via(s.cars, no.cars, 0.02); } if (v.cars) s.cars = (s.cars || []).concat(v.cars);
}
// le righe di prima portano il numero d'ordine: si tolgono prima che js/suoli.js le rinumeri
export function righe(d) { const v = d.pv; if (!v || v.rok) return; v.rok = 1; const s = d.su, n = d.dec.length, S = v.nd, no = s.no || (s.no = {}); if (S) no.dec = [...new Set([...(no.dec || []), ...S])].filter((i) => i < n); if (v.dec) s.dec = (s.dec || []).concat(v.dec); }

// taglia un poligono [x, z, ...] con la retta q[a] = k; tiene il lato sotto (s = 1) o sopra (s = -1)
function taglia(P, f, s) { const o = []; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n], u = f(a) * s, w = f(b) * s; if (u <= 0) o.push(a); if ((u < 0 && w > 0) || (u > 0 && w < 0)) { const k = u / (u - w); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } return o; }
const area = (P) => { let s = 0; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
// divide per le celle del terreno e per la loro diagonale: ogni pezzo sta su un piano solo e lo segue alla perfezione
function* celle(P, ox, oz) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const i0 = Math.floor((x0 - ox) / PASSO + 1e-6), i1 = Math.ceil((x1 - ox) / PASSO - 1e-6), j0 = Math.floor((z0 - oz) / PASSO + 1e-6), j1 = Math.ceil((z1 - oz) / PASSO - 1e-6);
  if (P.length < 3 || Math.abs(area(P)) < 1e-4) return;
  if (i1 - i0 > 1 || j1 - j0 > 1) { const a = i1 - i0 >= j1 - j0 ? 0 : 1, k = a ? oz + PASSO * ((j0 + j1) >> 1) : ox + PASSO * ((i0 + i1) >> 1), f = (p) => p[a] - k; yield* celle(taglia(P, f, 1), ox, oz); yield* celle(taglia(P, f, -1), ox, oz); return; }
  const k = ox + oz + PASSO * (i0 + j0 + 1), f = (p) => p[0] + p[1] - k; for (const s of [1, -1]) { const q = taglia(P, f, s); if (q.length > 2 && Math.abs(area(q)) > 1e-4) yield q; }
}
const V2 = (p) => new THREE.Vector2(p[0], p[1]);

// riempie P e A (vedi marciapiediA in js/suoli.js) e la griglia t.pvGrid per sapere quanto è alto il suolo in un punto
export function* piantaA(t, pv, quota, P, A) {
  t.pvGrid = null; if (!pv || !pv.a) return; const { ox, oz } = t, G = new Map(), T = []; let fatti = P.length;
  const tri = (a, b, c, m, g) => { if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; for (const p of [a, b, c]) { P.push(p[0], quota(p[0], p[1]) + p[2], p[1]); A.push(m, g, 9); } reg(a, b, c); };
  const reg = (a, b, c) => { const id = T.length; T.push([a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]]); const n = (v, o) => Math.floor((v - o) / PASSO); for (let i = n(Math.min(a[0], b[0], c[0]), ox); i <= n(Math.max(a[0], b[0], c[0]), ox); i++) for (let j = n(Math.min(a[1], b[1], c[1]), oz); j <= n(Math.max(a[1], b[1], c[1]), oz); j++) { const k = i * 1000 + j; G.has(k) ? G.get(k).push(id) : G.set(k, [id]); } };
  for (const [m, g, h, p] of pv.a) {
    if (P.length - fatti > 9000) { fatti = P.length; yield; }
    const Q = punti(p, ox, oz);
    if (Array.isArray(h)) { Q.forEach((q, i) => { q[2] = h[i] / 100; }); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(Q.map(V2), [])) tri(Q[a], Q[b], Q[c], m, g); continue; }
    const y = h / 100; for (const q of celle(Q, ox, oz)) { for (const e of q) e[2] = y; if (q.length === 3) tri(q[0], q[1], q[2], m, g); else for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(q.map(V2), [])) tri(q[a], q[b], q[c], m, g); }
  }
  for (const [w0, h, p] of pv.k || []) {   // cordoli: la faccia verso la strada e il piano di pietra, spigolo appena smussato
    if (P.length - fatti > 9000) { fatti = P.length; yield; }
    const Q = punti(p, ox, oz), w = w0 / 100, F = []; for (let i = 0; i < Q.length; i++) { const q = [...Q[i], (Array.isArray(h) ? h[i] : h) / 100], a = F[F.length - 1]; if (a) { const l = Math.hypot(q[0] - a[0], q[1] - a[1]), n = Math.ceil(l / 2.5); if (l < 0.005) continue; for (let e = 1; e < n; e++) F.push([a[0] + (q[0] - a[0]) * e / n, a[1] + (q[1] - a[1]) * e / n, a[2] + (q[2] - a[2]) * e / n]); } F.push(q); }
    const n = F.length; if (n < 2) continue; const chiusa = n > 3 && Math.hypot(F[0][0] - F[n - 1][0], F[0][1] - F[n - 1][1]) < 0.02, dir = (i) => { const a = F[i], b = F[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    let l = 0.5; const R = F.map((q, i) => { const a = dir(i ? i - 1 : chiusa ? n - 2 : 0), b = dir(i < n - 1 ? i : chiusa ? 0 : n - 2), x = a[0] + b[0], z = a[1] + b[1], s = Math.min(1.6, 2 / Math.max(0.3, x * x + z * z)); if (i) l += Math.hypot(q[0] - F[i - 1][0], q[1] - F[i - 1][1]); return { x: q[0], z: q[1], h: q[2], nx: x * s, nz: z * s, l }; });
    const f = (r, d, y) => { const x = r.x + r.nx * d, z = r.z + r.nz * d; return [x, quota(r.x, r.z) + y, z, x, z]; }, v = (p, L) => { P.push(p[0], p[1], p[2]); A.push(15, 0, L); }, qd = (a, b, c, e, l0, l1) => { v(a, l0); v(b, l0); v(c, l1); v(a, l0); v(c, l1); v(e, l1); };
    for (let i = 0; i + 1 < n; i++) {
      const a = R[i], b = R[i + 1], s = Math.min(0.02, a.h * 0.5), e = Math.min(0.02, b.h * 0.5); qd(f(a, 0, -SOTTO), f(a, 0, a.h - s), f(b, 0, b.h - e), f(b, 0, -SOTTO), a.l, b.l); qd(f(a, 0, a.h - s), f(a, s, a.h + 0.004), f(b, e, b.h + 0.004), f(b, 0, b.h - e), a.l, b.l); qd(f(a, s, a.h + 0.004), f(a, w, a.h + 0.004), f(b, w, b.h + 0.004), f(b, e, b.h + 0.004), a.l, b.l);
      const A0 = f(a, 0, 0), A1 = f(a, w, 0), B0 = f(b, 0, 0), B1 = f(b, w, 0), g = (p, h) => [p[3], p[4], h]; reg(g(A0, a.h), g(A1, a.h), g(B1, b.h)); reg(g(A0, a.h), g(B1, b.h), g(B0, b.h));
    }
  }
  t.pvGrid = { G, T };
}
// (gt87) bocche dei sottopassi pedonali: dove il terreno sale di colpo sopra l'arco i pezzi di marciapiede posati sul salto chiuderebbero il passaggio. Li toglie da P e A
export function libera(t, P, A, muri = false, suolo = null) {
  const T = (t.tunnels || []).filter((u) => u.ped); if (!T.length && !muri) return; let n = 0;
  const ripido = (i) => { if (!muri) return false; const y0 = P[i + 1], y1 = P[i + 4], y2 = P[i + 7], d = Math.max(y0, y1, y2) - Math.min(y0, y1, y2), m = A[i] === 15; if (d < (m ? 1.2 : 0.5)) return false; const ax = P[i + 3] - P[i], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], bz = P[i + 8] - P[i + 2], ay = y1 - y0, by = y2 - y0, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; return m || Math.abs(ny) < 0.6 * Math.hypot(nx, ny, nz); };   // (gt88) strisce di marciapiede a cavallo di un muro di sostegno
  // (gt88) pezzi lunghi che scavalcano un muro con poca pendenza: a metà dei lati stanno staccati dal suolo vero
  const sospeso = (i) => { if (!muri || !suolo || Math.max(P[i + 1], P[i + 4], P[i + 7]) - Math.min(P[i + 1], P[i + 4], P[i + 7]) < 1.2) return false; for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) if (Math.abs((P[i + a + 1] + P[i + b + 1]) / 2 - suolo((P[i + a] + P[i + b]) / 2, (P[i + a + 2] + P[i + b + 2]) / 2)) > 0.7) return true; return false; };
  const punto = (x0, z0, su, giu) => {
    for (const { p, w } of T) for (let k = 0; k + 3 < p.length; k += 3) { const dx = p[k + 3] - p[k], dz = p[k + 5] - p[k + 2], L = Math.hypot(dx, dz) || 1, x = x0 - p[k], z = z0 - p[k + 2], s = (x * dx + z * dz) / L; if (s < -1.5 || s > L + 1.5 || Math.abs(x * dz - z * dx) / L > w / 2 + 1.3) continue; const y = p[k + 1] + (p[k + 4] - p[k + 1]) * Math.min(1, Math.max(0, s / L)); if (su > y + 0.4 && giu < y + 2.6) return true; } return false; };
  const chiude = (i) => { const su = Math.max(P[i + 1], P[i + 4], P[i + 7]), giu = Math.min(P[i + 1], P[i + 4], P[i + 7]); if (su - giu < 0.5) return false; for (const q of [0, 3, 6]) if (punto(P[i + q], P[i + q + 2], su, giu)) return true; return punto((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3, su, giu); };   // solo i pezzi ripidi
  for (let i = 0; i < P.length; i += 9) { if (ripido(i) || sospeso(i) || T.length && chiude(i)) continue; if (n !== i) for (let q = 0; q < 9; q++) { P[n + q] = P[i + q]; A[n + q] = A[i + q]; } n += 9; } P.length = A.length = n;
}
// quanto la pianta rialza il punto (0 fuori)
export function alzata(t, x, z) {
  const S = t.pvGrid; if (!S) return 0; const l = S.G.get(Math.floor((x - t.ox) / PASSO) * 1000 + Math.floor((z - t.oz) / PASSO)); if (!l) return 0; let h = 0;
  for (const id of l) { const q = S.T[id], ax = q[3] - q[0], az = q[4] - q[1], bx = q[6] - q[0], bz = q[7] - q[1], D = ax * bz - bx * az; if (Math.abs(D) < 1e-7) continue; const px = x - q[0], pz = z - q[1], u = (px * bz - bx * pz) / D, v = (ax * pz - px * az) / D; if (u < -0.001 || v < -0.001 || u + v > 1.001) continue; const y = q[2] + (q[5] - q[2]) * u + (q[8] - q[2]) * v; if (y > h) h = y; }
  return h;
}
