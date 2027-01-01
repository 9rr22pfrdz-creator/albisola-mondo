// Come ci si immette e si gira agli incroci (gt101): misure prese da fuori, uguali per qualunque versione di js/traffic.js. Per ogni svolta: a che velocità
// si passa la linea quando si arriva da una strada minore, quanto ci si mette, chi arriva sulla strada in cui si entra quanto è lontano, e di quanto lo
// spigolo più sporgente dell'auto passa la mezzeria. Lo usa tools/traffico.mjs con --imm.
const RB = 1, med = (L, q) => { if (!L.length) return 0; const S = L.slice().sort((a, b) => a - b); return S[Math.min(S.length - 1, Math.floor(q * S.length))]; };
export class Immissioni {
  constructor(T) { this.T = T; this.S = []; this.o = {}; this.rit = new Map(); this.dritta = []; this.peggio = []; }
  // punto (x, z) rispetto al tratto A: [s lungo, scarto a destra della mezzeria]
  su(A, x, z) { let b = 1e18, s = 0, l = 0; for (let k = 0; k < A.n - 1; k++) { const ax = A.X[k], az = A.Z[k], dx = A.X[k + 1] - ax, dz = A.Z[k + 1] - az, l2 = dx * dx + dz * dz || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), q = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (q < b) { b = q; s = A.S[k] + t * Math.sqrt(l2); l = ((z - az) * dx - (x - ax) * dz) / Math.sqrt(l2); } } return [s, l]; }
  passo(dt) {
    for (const c of this.T.cars) {
      if (c.dead || c.free || c.fly || c.man || c.park || c.call || c.fear || c.two || c.ovB || c.back > 0) { c._im = null; continue; }
      if (!c.turn) { const A = c.route[0]; if (A.L - A.c1 - c.s - c.L / 2 < 14) { if (c._pa !== A) { c._pa = A; c._pv = 99; } c._pv = Math.min(c._pv, c.v); } }   // la più bassa negli ultimi 14 metri
      const T = c.turn; let q = c._im;
      if (T && (!q || q.T !== T)) { const A = T.A, n = T.n; let mag = false; for (const X of n.inn) if (X !== A && X.rank > A.rank) mag = true;
        q = c._im = n.junc && !((A.f | T.B.f) & RB) ? { T, mag, sig: !!n.sig, v0: c.v, vp: c._pa === A ? c._pv : c.v, vm: 0, t: 0, inv: 0, x: 0, z: 0, lib: 1e9 } : null; if (q && !q.sig) for (const X of n.inn) if (X !== A) for (const k of X.cars) { const d = X.L - X.c1 - k.s - k.L / 2, r = k.route[1]; if (d > 0 && k.v > 3 && r && r !== X.rev && X.pri > A.pri && this.T.net.conflict(T, this.T.net.turn(X, r))) q.lib = Math.min(q.lib, d / k.v); } }
      if (!q) { const A = c.route[0]; if (!T && !A.ow && A.rev && A.hw >= 2.5 && !(A.f & RB) && Math.abs(c.ovLat) < 0.1 && c.dodge <= 0 && c.s > A.c0 + 12 && c.s < A.L - A.c1 - 12 && Math.random() < 0.02) { let m = 0; for (const f of [-1, 1]) m = Math.max(m, c.W / 2 - this.su(A, c.x + c.hx * f * c.L / 2, c.z + c.hz * f * c.L / 2)[1]); this.dritta.push(m); } continue; }
      q.t += dt; if (T) q.vm = Math.max(q.vm, c.v); const B = q.T.B, A = q.T.A;
      for (const K of [A, B]) { if (K.ow || !K.rev || K.hw < 2.5) continue; if (K === A && !T) continue;
        for (const f of [-1, 1]) { const px = c.x + c.hx * f * c.L / 2 + c.hz * c.W / 2, pz = c.z + c.hz * f * c.L / 2 - c.hx * c.W / 2, [s, l] = this.su(K, px, pz); if (K === B ? (s < (q.T.dir > 0 ? 0.3 : B.c0 - 0.5) || c.hx * B.sx + c.hz * B.sz < 0.3) : s > A.L - A.c1) continue; if (-l > q.inv) { q.inv = -l; q.x = px; q.z = pz; } } }
      if (!T && (c.route[0] !== B || c.s > B.c0 + 9)) { this.S.push(q); c._im = null; }
    }
  }
  scrivi() {
    const R = [], N = ['a sinistra', 'dritto', 'a destra'];
    R.push('svolte: n | oltre la mezzeria: mediana, 90 su 100, peggiore (m), quante oltre 30 cm');
    for (const d of [-1, 0, 1]) { const L = this.S.filter((q) => q.T.dir === d).map((q) => q.inv); R.push(`  ${N[d + 1].padEnd(11)} ${String(L.length).padStart(5)} | ${med(L, 0.5).toFixed(2)} ${med(L, 0.9).toFixed(2)} ${med(L, 1).toFixed(2)}  ${(100 * L.filter((x) => x > 0.3).length / Math.max(1, L.length)).toFixed(0)}%`); }
    const I = this.S.filter((q) => q.mag && !q.sig); R.push(`immissioni da strada minore: ${I.length}; alla linea a km/h ${med(I.map((q) => q.v0 * 3.6), 0.5).toFixed(0)} (90 su 100 entro ${med(I.map((q) => q.v0 * 3.6), 0.9).toFixed(0)}), massima nella svolta ${med(I.map((q) => q.vm * 3.6), 0.5).toFixed(0)}-${med(I.map((q) => q.vm * 3.6), 0.9).toFixed(0)}; senza fermarsi né quasi (oltre 10 km/h) ${(100 * I.filter((q) => q.v0 > 2.8).length / Math.max(1, I.length)).toFixed(0)}%`);
    for (const [y, t] of [[2, 'stop'], [1, 'precedenza'], [0, 'niente']]) { const L = I.filter((q) => (q.T.A.yt || 0) === y).map((q) => q.vp * 3.6); if (L.length) R.push(`  ${t}: ${L.length}; velocità più bassa prima della linea ${med(L, 0.5).toFixed(0)} km/h (90 su 100 entro ${med(L, 0.9).toFixed(0)})`); }
    const V = I.filter((q) => q.lib < 20).map((q) => q.lib); R.push(`  chi arrivava, quando sono partite: secondi ${med(V, 0.1).toFixed(1)} (10 su 100), ${med(V, 0.5).toFixed(1)} mediana, su ${V.length}`);
    R.push(`in corsia sul dritto, strade a doppio senso: oltre la mezzeria ${(100 * this.dritta.filter((x) => x > 0.05).length / Math.max(1, this.dritta.length)).toFixed(1)}% del tempo, 99 su 100 entro ${med(this.dritta, 0.99).toFixed(2)} m`);
    const P = this.S.filter((q) => q.inv > 0.5).sort((a, b) => b.inv - a.inv), gia = new Set(); for (const q of P) { if (gia.has(q.T.id)) continue; gia.add(q.T.id); if (gia.size > 8) break; R.push(`    ${q.inv.toFixed(2)} m a ${q.x.toFixed(0)},${q.z.toFixed(0)} ${N[q.T.dir + 1]}, da larga ${(q.T.A.hw * 2).toFixed(1)} a larga ${(q.T.B.hw * 2).toFixed(1)} rango ${q.T.A.rank}>${q.T.B.rank}`); }
    return R.join('\n');
  }
}
// di quanto lo spigolo davanti a sinistra (e quello dietro) passa la mezzeria della strada in cui si gira a destra, su tutte le svolte della rete: lo usa tools/svolte.mjs
export function destre(net) {
  const su = Immissioni.prototype.su, R = []; for (const A of net.arcs) { if (A.rank < 5 || A.f & RB) continue; for (const B of net.nodes[A.b].out) {
    if (B === A.rev || B.ow || !B.rev || B.hw < 2.5 || B.rank < 5 || B.f & RB || !net.nodes[A.b].junc || A.corto || B.corto) continue; const T = net.turn(A, B); if (T.dir < 1 || T.C.scomoda) continue; const P = net.orma(T), U = T.ou; let m = 0, x = 0, z = 0;
    for (let i = 0; i < P.length; i += 4) { if (U[i >> 2] < 0) continue; for (const f of [-2.1, 2.1]) { const px = P[i] + P[i + 2] * f + P[i + 3] * 0.88, pz = P[i + 1] + P[i + 3] * f - P[i + 2] * 0.88, [q, l] = su(B, px, pz); if (q > 0.3 && P[i + 2] * B.sx + P[i + 3] * B.sz > 0.3 && -l > m) { m = -l; x = px; z = pz; } } }
    R.push({ m, x, z, a: A.hw, b: B.hw }); } } return R;
}
