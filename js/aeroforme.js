// Attrezzi per modellare i velivoli in codice (gt59): fusoliere a sezioni curve, ali con profilo, svergolamento e superfici mobili,
// vetrate, linee dei pannelli. Stesso formato dei modelli delle auto (posizione, normale, colore, pm: js/models.js), ma con le
// normali lisce calcolate dalla forma. Si disegna tutto nel sistema del velivolo (z avanti, y su, x a sinistra); i pezzi che si
// muovono vanno in un raccoglitore a parte col loro perno, e per la versione ferma o lontana si fondono con il resto.
import * as THREE from 'three';
import { lin, GLASS_PM } from './models.js?v=gt102';

export const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] };
const { sub, add, mul, dot, cross, norm } = v3, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = Math.PI / 180;

class Sacco {   // triangoli di un pezzo
  constructor(o = [0, 0, 0]) { this.o = o; this.p = []; this.n = []; this.c = []; this.m = []; }
  tri(a, b, c, na, nb, nc, hex, pm = 0) {   // il verso lo decide la normale: dentro e fuori non si sbagliano
    const g = cross(sub(b, a), sub(c, a)); if (dot(g, g) < 1e-14) return; const k = add(add(na, nb), nc); if (dot(g, k) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    const q = lin(hex); for (const [v, n] of [[a, na], [b, nb], [c, nc]]) { this.p.push(v[0] - this.o[0], v[1] - this.o[1], v[2] - this.o[2]); this.n.push(n[0], n[1], n[2]); this.c.push(q.r, q.g, q.b); this.m.push(pm); }
  }
  quad(a, b, c, d, na, nb, nc, nd, hex, pm) { this.tri(a, b, c, na, nb, nc, hex, pm); this.tri(a, c, d, na, nc, nd, hex, pm); }
  flat(a, b, c, d, n, hex, pm) { this.quad(a, b, c, d, n, n, n, n, hex, pm); }
  add(g, hex, pm = 0, smooth = true) {   // geometria pronta di three.js, già in posizione
    const q = g.index ? g.toNonIndexed() : g; if (!smooth) q.computeVertexNormals(); const p = q.attributes.position.array, n = q.attributes.normal.array, c = lin(hex);
    for (let i = 0; i < p.length; i += 3) { this.p.push(p[i] - this.o[0], p[i + 1] - this.o[1], p[i + 2] - this.o[2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(c.r, c.g, c.b); this.m.push(pm); }
    if (q !== g) q.dispose(); g.dispose();
  }
  into(L) { const o = this.o; for (let i = 0; i < this.p.length; i += 3) L.p.push(this.p[i] + o[0], this.p[i + 1] + o[1], this.p[i + 2] + o[2]); for (const v of this.n) L.n.push(v); for (const v of this.c) L.c.push(v); for (const v of this.m) L.m.push(v); }
}
export function geometria(L, V = null) {   // V: vetri, in coda (userData.gStart e gruppi, come le auto)
  const S = L.p.length / 3; if (V) V.into(L); const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k);
  g.setAttribute('position', F(L.p, 3)); g.setAttribute('normal', F(L.n, 3)); g.setAttribute('color', F(L.c, 3)); g.setAttribute('pm', F(L.m, 1)); g.computeBoundingSphere(); const N = L.p.length / 3;
  if (V && N > S) { g.userData.gStart = S; g.addGroup(0, S, 0); g.addGroup(S, N - S, 1); } return g;
}

export class Kit {
  constructor(hi) { this.hi = hi; this.B = new Sacco(); this.V = new Sacco(); this.P = {}; }
  // pezzo mobile: perno (nel sistema del velivolo) e asse attorno a cui gira
  part(name, pos, axis = [1, 0, 0]) { const s = new Sacco(pos); s.axis = norm(axis); return (this.P[name] = s); }
  // tutto fuso, a riposo
  whole() { const L = new Sacco(); this.B.into(L); for (const k in this.P) if (!this.P[k].skip) this.P[k].into(L); return geometria(L, this.V); }
}
// ---- forme semplici, già in posizione
export const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
export const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 10) => new THREE.SphereGeometry(r, n, Math.max(4, n * 0.7 | 0)).scale(sx, sy, sz).translate(x, y, z);
export const cylX = (r, h, x, y, z, n = 14) => new THREE.CylinderGeometry(r, r, h, n).rotateZ(Math.PI / 2).translate(x, y, z);
export const cylZ = (r1, r2, h, x, y, z, n = 14) => new THREE.CylinderGeometry(r1, r2, h, n).rotateX(Math.PI / 2).translate(x, y, z);   // r1 davanti
export const cylY = (r1, r2, h, x, y, z, n = 10) => new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y, z);
export function rod(r, a, b, n = 6, r2 = r) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), n);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
}
// montante carenato: sezione a goccia lunga c (lungo z) e spessa t
export function strut(S, a, b, c, t, hex, pm = 0, c2 = c) {
  const d = norm(sub(b, a)), s = norm(cross(d, [0, 0, 1])), R = [[0.5, 0], [0.32, 0.42], [-0.05, 0.5], [-0.5, 0.06]], ring = [...R, ...R.slice(1).reverse().map(([u, w]) => [u, -w])], n = ring.length, P = (e, q, i) => add(e, add([0, 0, ring[i][0] * q], mul(s, ring[i][1] * t))), N = (i) => { const [u, w] = ring[i]; return norm(add([0, 0, u > 0.4 ? 1 : u * 0.6], mul(s, w * 3))); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; S.quad(P(a, c, i), P(a, c, j), P(b, c2, j), P(b, c2, i), N(i), N(j), N(j), N(i), hex, pm); }
}

// ---------------------------------------------------------------- corpi a sezioni (fusoliera, carlinghe, galleggianti)
// K: stazioni [z, yc, w, t, b, et, eb, x]: centro, mezza larghezza, altezza sopra e sotto, quanto è squadrata sopra e sotto (2 ellisse)
// Fra una stazione e l'altra la forma è liscia (cubiche monotone: niente gobbe)
export class Corpo {
  constructor(K) {
    this.K = K = K.map((k) => [k[0], k[1], k[2], k[3], k[4], k[5] ?? 2.2, k[6] ?? k[5] ?? 2.2, k[7] ?? 0]).sort((a, b) => a[0] - b[0]); this.z0 = K[0][0]; this.z1 = K[K.length - 1][0];
    this.T = []; for (let c = 1; c < 8; c++) { const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][c] - K[i][c]) / (K[i + 1][0] - K[i][0])); m.push(d[0]); for (let i = 1; i < n - 1; i++) { const a = d[i - 1], b = d[i]; if (a * b <= 0) m.push(0); else { const h0 = K[i][0] - K[i - 1][0], h1 = K[i + 1][0] - K[i][0], w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; m.push((w0 + w1) / (w0 / a + w1 / b)); } } m.push(d[n - 2]); this.T[c] = m; }
  }
  sec(z) {
    const K = this.K; z = clamp(z, this.z0, this.z1); let i = 0; while (i < K.length - 2 && z > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], t = (z - a[0]) / h, t2 = t * t, t3 = t2 * t, r = [];
    for (let c = 1; c < 8; c++) r.push((2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * this.T[c][i] + (-2 * t3 + 3 * t2) * b[c] + (t3 - t2) * h * this.T[c][i + 1]); return r;
  }
  at(z, deg, off = 0) {   // il punto della pelle alla stazione z, a deg gradi dalla cima (positivi a sinistra), scostato di off verso fuori
    const [yc, w, t, b, et, eb, x] = this.sec(z), a = deg * DEG, s = Math.sin(a), c = Math.cos(a), e = c >= 0 ? et : eb, P = [x + Math.sign(s) * Math.abs(s) ** (2 / e) * w, yc + Math.sign(c) * Math.abs(c) ** (2 / e) * (c >= 0 ? t : b), z];
    return off ? add(P, mul(this.nor(z, deg), off)) : P;
  }
  nor(z, deg) {
    const h = 0.004 * (this.z1 - this.z0), z0 = Math.max(this.z0, z - h), z1 = Math.min(this.z1, z + h), a = sub(this.at(z, deg + 2), this.at(z, deg - 2)), b = sub(this.at(z1, deg), this.at(z0, deg)); let n = norm(cross(a, b)); const [yc, , , , , , x] = this.sec(z), P = this.at(z, deg);
    if (n[0] * (P[0] - x) + n[1] * (P[1] - yc) < 0) n = mul(n, -1); return Number.isFinite(n[0]) ? n : [0, 0, 1];
  }
  // la pelle. o.n stazioni, o.zs tagli in più lungo z, o.as angoli del mezzo anello (0 cima .. 180 pancia);
  // f(z, deg, lato) → [colore, pm] | null (buco) | 'v' vetro scuro | ['v', tinta]
  pelle(k, o, f, S = k.B) {
    const n = o.n, zs = [...(o.zs || [])].filter((z) => z >= this.z0 && z <= this.z1); for (let i = 0; i <= n; i++) { const z = this.z0 + (this.z1 - this.z0) * (o.ease ? o.ease(i / n) : i / n); if (!zs.some((q) => Math.abs(q - z) < (this.z1 - this.z0) / n * 0.35)) zs.push(z); } zs.sort((a, b) => a - b);
    const h = o.as, ring = [...h, ...h.slice(0, -1).reverse().map((a) => 360 - a)]; if (h[0] !== 0) ring.push(360 + h[0]);
    const m = ring.length, G = zs.map((z) => ring.map((a) => [this.at(z, a), this.nor(z, a)]));
    for (let i = 0; i + 1 < zs.length; i++) for (let j = 0; j + 1 < m; j++) {
      const a = (ring[j] + ring[j + 1]) / 2, d = a > 180 ? 360 - a : a, r = f((zs[i] + zs[i + 1]) / 2, d, a > 180 ? -1 : 1, (zs[i]), zs[i + 1]); if (!r) continue; const g = r === 'v' || r[0] === 'v', [A, B, C, D] = [G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]];
      (g ? k.V : S).quad(A[0], B[0], C[0], D[0], A[1], B[1], C[1], D[1], g ? '#26323a' : r[0], g ? GLASS_PM(r[1] && r !== 'v' ? r[1] : 0.34) : r[1] || 0);
    }
    for (const [e, z, s] of [[o.capR, this.z0, -1], [o.capF, this.z1, 1]]) if (e) { const c = this.sec(z), O = [c[6], c[0], z + s * (o.bulge || 0)]; for (let j = 0; j + 1 < m; j++) S.tri(O, this.at(z, ring[j]), this.at(z, ring[j + 1]), [0, 0, s], [0, 0, s], [0, 0, s], e); }
    return this;
  }
  // piani dentro la fusoliera, tagliati sulla sua forma (ins: quanto stanno dentro la pelle): un pavimento alla quota y, una paratia in z
  largo(z, y) { const [yc, w, t, b, et, eb] = this.sec(z), up = y >= yc, q = Math.min(1, Math.abs(y - yc) / (up ? t : b)), e = up ? et : eb; return w * Math.max(0, 1 - q ** e) ** (1 / e); }
  piano(S, z0, z1, y, hex, ins = 0.03, n = 6) { const X = (z) => Math.max(0, this.largo(z, y) - ins); for (let i = 0; i < n; i++) { const a = mix(z0, z1, i / n), b = mix(z0, z1, (i + 1) / n), p = X(a), q = X(b); if (p + q > 0.01) S.flat([-p, y, a], [p, y, a], [q, y, b], [-q, y, b], [0, 1, 0], hex, 8); } }
  paratia(S, z, hex, verso = 1, ins = 0.03, n = 20) { const c = this.sec(z), O = [c[6], c[0], z], P = (i) => { const q = this.at(z, i / n * 360), k = 1 - ins / Math.max(0.1, c[1]); return [O[0] + (q[0] - O[0]) * k, O[1] + (q[1] - O[1]) * k, z]; }, N = [0, 0, verso]; for (let i = 0; i < n; i++) S.tri(O, P(i), P(i + 1), N, N, N, hex, 8); }
  // linea sottile sulla pelle, da (z, gradi) a (z, gradi), larga w (pannelli, portelli, filetti)
  linea(S, pts, w, hex, off = 0.006, pm = 0, n = 4) {
    for (let q = 0; q + 1 < pts.length; q++) { const [z0, a0] = pts[q], [z1, a1] = pts[q + 1]; for (let i = 0; i < n; i++) {
      const A = (t) => [mix(z0, z1, t), mix(a0, a1, t)], p = A(i / n), r = A((i + 1) / n), P = this.at(p[0], p[1], off), R = this.at(r[0], r[1], off), N = this.nor((p[0] + r[0]) / 2, (p[1] + r[1]) / 2), s = mul(norm(cross(N, sub(R, P))), w / 2); S.flat(sub(P, s), add(P, s), add(R, s), sub(R, s), N, hex, pm); } }
  }
  giro(S, z, w, hex, a0 = 0, a1 = 360, n = 32, off = 0.006, pm = 0) { this.linea(S, [[z, a0], [z, a1]], w, hex, off, pm, n); }
  chiazza(S, z0, z1, a0, a1, hex, pm = 0, off = 0.006, nz = 3, na = 3) {   // toppa che segue la pelle (fari, prese, scritte, vani)
    for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const Z = (t) => mix(z0, z1, t / nz), A = (t) => mix(a0, a1, t / na), q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([u, v]) => [this.at(Z(u), A(v), off), this.nor(Z(u), A(v))]); S.quad(q[0][0], q[1][0], q[2][0], q[3][0], q[0][1], q[1][1], q[2][1], q[3][1], hex, pm); }
  }
}

// ---------------------------------------------------------------- ali e impennaggi
// st: stazioni dalla radice alla punta { p: bordo d'attacco [x, y, z], c: corda, t: spessore (frazione), n: verso di sopra, tw: svergolamento }
// o.mob: superfici mobili [{ k: nome, a, b: da dove a dove (0..1 lungo l'apertura), u: cerniera (frazione di corda) }]
// o.col(s, u, sopra) → [colore, pm]; o.due: anche l'ala destra, specchiata (i nomi dei pezzi finiscono in L e R)
const UU = [0, 0.008, 0.03, 0.08, 0.17, 0.3, 0.46, 0.62], ULO = [0, 0.04, 0.25, 0.62];
const prof = (u, t) => 5 * t * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
export function ala(k, st, o) {
  let L = 0; const D = [0]; for (let i = 1; i < st.length; i++) D.push(L += Math.hypot(...sub(st[i].p, st[i - 1].p))); for (let i = 0; i < D.length; i++) D[i] /= L; const cam = o.cam ?? 0.022;
  const S = (s) => { let i = 0; while (i < st.length - 2 && s > D[i + 1]) i++; const a = st[i], b = st[i + 1], q = (s - D[i]) / (D[i + 1] - D[i]); return { p: v3.mix(a.p, b.p, q), c: mix(a.c, b.c, q), t: mix(a.t, b.t, q), n: norm(v3.mix(a.n || [0, 1, 0], b.n || [0, 1, 0], q)), tw: mix(a.tw || 0, b.tw || 0, q) }; };
  for (const m of o.due ? [1, -1] : [1]) {
    const X = (v) => (m < 0 ? [-v[0], v[1], v[2]] : v), sfx = o.due ? (m > 0 ? 'L' : 'R') : '';
    const pt = (s, u, h) => { const q = S(s), d = norm(add([0, 0, -1], mul(q.n, -Math.sin(q.tw)))), w = prof(u, q.t) * q.c * h + cam * q.c * 4 * u * (1 - u); return add(add(q.p, mul(d, u * q.c)), mul(q.n, w)); };
    const nr = (s, u, h) => { if (u < 0.002) { const q = S(Math.max(0, s - 0.02)), r = S(Math.min(1, s + 0.02)), e = sub(r.p, q.p); return norm(cross(cross(e, [0, 0, 1]), e)); } const e = 0.004, a = sub(pt(Math.min(1, s + 0.01), u, h), pt(Math.max(0, s - 0.01), u, h)), b = sub(pt(s, Math.min(1, u + e), h), pt(s, u - e, h)); let n = norm(cross(a, b)); if (dot(n, S(s).n) * h < 0) n = mul(n, -1); return n; };
    const pan = (B, sa, sb, us) => { for (const h of [1, -1]) for (let i = 0; i + 1 < us.length; i++) { const [c, pm] = o.col((sa + sb) / 2, (us[i] + us[i + 1]) / 2, h > 0, m); B.quad(...[[sa, us[i]], [sa, us[i + 1]], [sb, us[i + 1]], [sb, us[i]]].map(([s, u]) => X(pt(s, u, h))), ...[[sa, us[i]], [sa, us[i + 1]], [sb, us[i + 1]], [sb, us[i]]].map(([s, u]) => X(nr(s, u, h))), c, pm); } };
    const muro = (B, sa, sb, u, s, hex) => { const a = X(pt(sa, u, 1)), b = X(pt(sa, u, -1)), c = X(pt(sb, u, -1)), d = X(pt(sb, u, 1)); B.flat(a, b, c, d, [0, 0, s], hex); };
    const cuts = new Set([0, 1, ...D, ...(o.cuts || [])]); for (const q of o.mob || []) { cuts.add(q.a); cuts.add(q.b); } if (k.hi) for (let i = 1; i < (o.ns || 5); i++) cuts.add(i / (o.ns || 5)); const C = [...cuts].sort((a, b) => a - b).filter((q, i, A) => !i || q - A[i - 1] > 0.004), us = k.hi ? UU : ULO, mob = k.hi ? o.mob || [] : [];
    for (const q of mob) { const a = pt(q.a, q.u, 0), b = pt(q.b, q.u, 0), nm = q.k + sfx; if (!k.P[nm]) k.part(nm, X(v3.mix(a, b, 0.5)), X(sub(b, a)).map((v) => v * (m < 0 ? -1 : 1))); }
    for (let i = 0; i + 1 < C.length; i++) {
      const sa = C[i], sb = C[i + 1], q = mob.find((e) => (sa + sb) / 2 > e.a && (sa + sb) / 2 < e.b), ue = q ? q.u : 1, main = [...us.filter((u) => u < ue - 0.03), ...(q ? [q.u - 0.012] : k.hi ? [0.8, 1] : [1])]; pan(k.B, sa, sb, main);
      if (q) { muro(k.B, sa, sb, q.u - 0.012, -1, '#3a3d41'); const B = k.P[q.k + sfx], g = 0.0025; pan(B, sa + (Math.abs(sa - q.a) < 1e-6 ? g : 0), sb - (Math.abs(sb - q.b) < 1e-6 ? g : 0), [q.u + 0.004, mix(q.u, 1, 0.5), 1]); muro(B, sa, sb, q.u + 0.004, 1, '#3a3d41'); }
    }
    // chiusura in punta (tonda) e, se serve, alla radice
    const cap = (s, dir) => { const e = S(s), U = [...us, 0.8, 1], O = X(add(pt(s, 0.35, 0), mul(dir, (o.tondo ?? 0.5) * e.t * e.c))); const dn = norm(X(dir)); for (let i = 0; i + 1 < U.length; i++) for (const h of [1, -1]) { const a = X(pt(s, U[i], h)), b = X(pt(s, U[i + 1], h)), na = norm(add(X(nr(s, U[i], h)), mul(dn, 0.6))), nb = norm(add(X(nr(s, U[i + 1], h)), mul(dn, 0.6))); const [c, pm] = o.col(s, 0.5, h > 0, m); k.B.tri(a, b, O, na, nb, dn, c, pm); } };
    cap(1, norm(sub(S(1).p, S(0.97).p))); if (o.radice) cap(0, norm(sub(S(0).p, S(0.03).p)));
    o.each && o.each(m, (s, u, h) => X(pt(s, u, h)), (s, u, h) => X(nr(s, u, h)), sfx);
  }
}
// linee dei pannelli sull'ala: segmenti fra punti (s, u) sopra (h 1) o sotto (-1)
export function rigaAla(S, pt, nr, a, b, h, w, hex, off = 0.004, pm = 0, n = 3) {
  for (let i = 0; i < n; i++) { const A = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], p = A(i / n), r = A((i + 1) / n), N = nr((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, h), P = add(pt(p[0], p[1], h), mul(N, off)), R = add(pt(r[0], r[1], h), mul(N, off)), s = mul(norm(cross(N, sub(R, P))), w / 2); S.flat(sub(P, s), add(P, s), add(R, s), sub(R, s), N, hex, pm); }
}

// ---------------------------------------------------------------- abitacolo
const SCURO = '#1b1d20', PELLE = '#3a3129', PLAST = '#26282c';
export function sedile(S, x, y, z, w, hex = PELLE, back = 0.62, rec = 0.16) {   // y: altezza della seduta
  S.add(box(w, 0.13, 0.5, x, y - 0.06, z + 0.02, -0.06), hex, 8, false); S.add(box(w, back, 0.11, x, y + back / 2 + 0.02, z - 0.27 - back * rec / 2, -rec), hex, 8, false); S.add(box(w * 0.6, 0.18, 0.09, x, y + back + 0.13, z - 0.3 - back * rec, -rec), hex, 8, false);
  for (const s of [-1, 1]) S.add(box(0.045, back * 0.9, 0.02, x + s * w * 0.24, y + back / 2, z - 0.2 - back * rec / 2, -rec), '#8a8375', 8, false);   // cinture
}
export function cruscotto(S, x, y, z, w, h, n = 5) {   // pannello inclinato con strumenti; z: faccia verso il pilota
  S.add(box(w, h, 0.08, x, y, z + 0.05, 0.12), PLAST, 8, false); S.add(box(w * 1.02, 0.05, 0.3, x, y + h / 2 + 0.02, z + 0.1, 0.1), SCURO, 8, false);
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const px = x + (i - (n - 1) / 2) * w / (n + 0.4), py = y + h * (0.2 - j * 0.42), r = Math.min(w / (n + 0.4), h * 0.42) * 0.4; S.add(new THREE.CylinderGeometry(r, r, 0.02, 10).rotateX(Math.PI / 2 + 0.12).translate(px, py, z + 0.005), '#0c0d0f', 8); S.add(box(r * 0.16, r * 1.1, 0.004, px, py + r * 0.2, z - 0.008, 0.12, 0, (i * 1.7 + j) % 2 - 1), '#e8e4d6', 8, false); }
  S.add(box(w * 0.2, h * 0.34, 0.01, x + w * 0.02, y - h * 0.02, z - 0.002, 0.12), '#1d4a3a', 8, false);
}
export function cloche(S, x, y, z, volante = false) {
  if (volante) { S.add(rod(0.018, [x, y, z + 0.32], [x, y + 0.02, z]), SCURO, 8); S.add(new THREE.TorusGeometry(0.11, 0.014, 5, 12, Math.PI * 1.3).rotateZ(-Math.PI * 0.15 + Math.PI).translate(x, y + 0.02, z), SCURO, 8); }
  else { S.add(rod(0.016, [x, y - 0.42, z + 0.06], [x, y, z]), '#77797c', 8); S.add(rod(0.026, [x, y - 0.04, z], [x, y + 0.09, z - 0.02]), SCURO, 8); }
}
// ruota col cerchio; asse lungo x
export function ruota(S, r, w, x, y, z, hi = true) { S.add(cylX(r, w, x, y, z, hi ? 18 : 8), '#1a1a1b'); if (hi) { S.add(new THREE.TorusGeometry(r - w * 0.3, w * 0.42, 6, 18).rotateY(Math.PI / 2).translate(x, y, z), '#1a1a1b'); S.add(cylX(r * 0.52, w * 1.08, x, y, z, 12), '#c3c7ca'); S.add(cylX(r * 0.16, w * 1.3, x, y, z, 8), '#5c6064'); } }
// pala d'elica svergolata: da r0 a r1 lungo la direzione a (nel piano xy), corda c
export function pala(S, C, a, r0, r1, c, hex, tip = '#d9b32a', pitch0 = 0.9, pitch1 = 0.32, hi = true) {
  const n = hi ? 6 : 2, d = [Math.cos(a), Math.sin(a), 0], t = [-Math.sin(a), Math.cos(a), 0], sec = (i) => { const q = i / n, r = mix(r0, r1, q), w = c * (0.45 + 0.75 * Math.sin(Math.PI * (0.12 + q * 0.72))) * (i === n ? 0.6 : 1), p = mix(pitch0, pitch1, q), e = add(mul(t, Math.cos(p)), [0, 0, Math.sin(p)]), f = add(mul(t, -Math.sin(p)), [0, 0, Math.cos(p)]), o = add(C, mul(d, r)); return { a: add(o, mul(e, w * 0.45)), m: add(add(o, mul(e, w * 0.08)), mul(f, w * 0.09)), m2: add(add(o, mul(e, w * 0.08)), mul(f, -w * 0.05)), b: add(o, mul(e, -w * 0.55)), f, e }; };
  for (let i = 0; i < n; i++) { const p = sec(i), q = sec(i + 1), h = i === n - 1 && hi ? tip : hex, F = p.f, K = mul(F, -1), n1 = norm(add(F, mul(p.e, 0.5))), n2 = norm(add(F, mul(p.e, -0.25))); S.quad(p.a, p.m, q.m, q.a, n1, F, F, n1, h); S.quad(p.m, p.b, q.b, q.m, F, n2, n2, F, h); S.quad(p.a, p.m2, q.m2, q.a, K, K, K, K, h); S.quad(p.m2, p.b, q.b, q.m2, K, K, K, K, h); }
}
