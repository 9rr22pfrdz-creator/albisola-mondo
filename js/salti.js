// Terrazzamenti (gt87): dove un piazzale rialzato finisce con un muro il terreno si taglia di netto, invece di scendere a scarpata nelle maglie da 2,5 m. I dati li scrive
// tools/salti.py in d.tz: r = contorni delle zone, c = celle tagliate [[zona (-1 il terreno di sotto), quattro quote, triangoli], …], m = facce dei muri, g = scale.
import { asse } from './luoghi_centro.js?v=gt100';
import { TR } from './trame.js?v=gt100';

const dentro = (x, z, r) => { let k = false; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) k = !k; return k; };
const quota = (c, fi, fj) => (fi + fj <= 1 ? c[1] + (c[2] - c[1]) * fi + (c[3] - c[1]) * fj : c[4] + (c[3] - c[4]) * (1 - fi) + (c[2] - c[4]) * (1 - fj)) / 20;   // stessi triangoli della maglia
export function tagli(d) { if (!d.tz) return null; const m = new Map(); for (const k in d.tz.c) m.set(+k, d.tz.c[k]); return { m, r: d.tz.r }; }
// quota del terreno in una cella tagliata: conta la zona in cui cade il punto
export function salto(sa, P, x, z, fi, fj) { for (const c of P) if (c[0] < 0 || c === P[P.length - 1] || dentro(x, z, sa.r[c[0]])) return quota(c, fi, fj); }
// le celle tagliate escono dalla maglia e si aggiungono in fondo, ognuna coi triangoli dei suoi pezzi; le normali ai due lati del salto non si mescolano
export function riempi(d, fill, velo, C, n, pos, col, suv) {
  const o = fill || { p: [], c: [], u: [], k: [], n: 0 }, GS = pos[3] - pos[0]; o.da = o.n; o.nn = []; o.vn = [];
  for (const key in d.tz.c) {
    const cell = +key, jj = Math.floor(cell / C), ii = cell - jj * C, a = jj * n + ii, V = [a, a + 1, a + n, a + n + 1]; if (velo.has(cell)) continue; velo.add(cell);
    for (const c of d.tz.c[key]) {
      const gx = (c[2] - c[1] + c[4] - c[3]) / 40 / GS, gz = (c[3] - c[1] + c[4] - c[2]) / 40 / GS, l = Math.hypot(gx, 1, gz), N = [-gx / l, 1 / l, -gz / l], t = c[5];
      V.forEach((v, q) => { if (Math.abs(c[q + 1] / 20 - pos[v * 3 + 1]) < 0.02) o.vn.push(v, N); });
      for (let q = 0; q < t.length; q += 6) {
        const w = [0, 2, 4].map((e) => [t[q + e] / 100, t[q + e + 1] / 100]), ar = (w[1][0] - w[0][0]) * (w[2][1] - w[0][1]) - (w[1][1] - w[0][1]) * (w[2][0] - w[0][0]); if (ar > 0) w.reverse();   // faccia in su
        for (const [x, z] of w) {
          const fi = x / GS, fj = z / GS, B = [(1 - fi) * (1 - fj), fi * (1 - fj), (1 - fi) * fj, fi * fj], mix = (A, s, e) => V.reduce((v, i, m) => v + A[i * s + e] * B[m], 0);
          o.p.push(pos[a * 3] + x, quota(c, fi, fj), pos[a * 3 + 2] + z); for (let e = 0; e < 3; e++) o.c.push(mix(col, 3, e)); o.u.push(mix(suv, 2, 0), mix(suv, 2, 1)); o.k.push(a, a, 0); o.nn.push(...N); o.n++;
        }
      }
    }
  }
  return o;
}
export function normali(o, N, n2) { for (let q = 0; q < o.vn.length; q += 2) for (let e = 0; e < 3; e++) N[o.vn[q] * 3 + e] = o.vn[q + 1][e]; for (let q = 0; q < o.nn.length; q++) N[(n2 + o.da) * 3 + q] = o.nn[q]; }

const sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// ringhiera di tubi bianchi, inclinata quanto serve: da a a b, quote ya e yb
export function tubi(S, a, b, ya, yb, h = 1.05, urto = 1, tinta = 0xe9ebe9) {
  const F = asse(S, a, b, [a[0], a[1] - 1e3]), W = S.lin(tinta), m = Math.max(1, Math.round(F.L / 1.6)), y = (s) => ya + (yb - ya) * s / F.L; if (F.L < 0.05) return;
  for (let k = 0; k <= m; k++) { const s = F.L * k / m; F.box(s - 0.025, s + 0.025, -0.025, 0.025, y(s) - 0.05, y(s) + h, W, { d: 1 }); }
  for (const q of [0.4, 0.7, 0.97]) { const u = q * h, P = (s, t, e) => F.P(s, t, y(s) + u + e); for (const t of [-0.022, 0.022]) S.quad(P(0, t, 0), P(F.L, t, 0), P(F.L, t, 0.045), P(0, t, 0.045), W); S.quad(P(0, -0.022, 0.045), P(F.L, -0.022, 0.045), P(F.L, 0.022, 0.045), P(0, 0.022, 0.045), W); }
  if (urto) S.coll.push({ seg: [...a, ...b], y: Math.min(ya, yb) - 0.4, h: h + 0.4, ya: ya + h, yb: yb + h, hw: 0.08 });
}
function rete(S, a, b, ya, yb, h) {   // paletti e fili: la rete dietro le auto
  const F = asse(S, a, b, [a[0], a[1] - 1e3]), G = S.lin(0x6f7a70), m = Math.max(1, Math.round(F.L / 2.5)), y = (s) => ya + (yb - ya) * s / F.L; if (F.L < 0.05) return; S.trama(TR.metallo);
  for (let k = 0; k <= m; k++) { const s = F.L * k / m; F.box(s - 0.025, s + 0.025, -0.025, 0.025, y(s), y(s) + h, G, { d: 1 }); }
  for (let q = 0.12; q < h; q += 0.27) S.quad(F.P(0, 0, ya + q), F.P(F.L, 0, yb + q), F.P(F.L, 0, yb + q + 0.018), F.P(0, 0, ya + q + 0.018), G); S.trama(0);
  S.coll.push({ seg: [...a, ...b], y: Math.min(ya, yb) - 0.4, h: h + 0.4, ya: ya + h, yb: yb + h, hw: 0.06 });
}
export function muriSalto(S) {
  const sa = S.d.tz, l = S.lin, C = { pietra: [l(0x8c8372), TR.pietra], cemento: [l(0xa9a394), TR.consumato], nudo: [l(0x9a958a), TR.cemento] };
  for (const [st, su, hs, p] of sa.m) {
    const [c, tr] = C[st];
    for (let q = 0; q + 7 < p.length; q += 4) {
      const [ax, az, at, ag, bx, bz, bt, bg] = p.slice(q, q + 8); if (Math.max(at - ag, bt - bg) < (su === 'soglia' ? 0.01 : 0.12)) continue; const F = asse(S, [ax, az], [bx, bz], [ax, az - 1e3]), k = su === 'cordolo' ? hs : 0.12, H = 0.17;
      const Q = (s, t, y) => F.P(s, t, y); S.trama(tr); if (st === 'nudo') { for (const t of [-0.01, 0.01]) S.quad(Q(0, t, ag - 0.2), Q(F.L, t, bg - 0.2), Q(F.L, t, bt), Q(0, t, at), c); S.trama(0); continue; }
      for (const t of [-H, H]) S.quad(Q(0, t, ag - 0.6), Q(F.L, t, bg - 0.6), Q(F.L, t, bt + k), Q(0, t, at + k), c); S.trama(TR.cemento);
      const T = sc(c, 1.18), h = H + 0.05; S.quad(Q(0, -h, at + k + 0.08), Q(F.L, -h, bt + k + 0.08), Q(F.L, h, bt + k + 0.08), Q(0, h, at + k + 0.08), T); for (const t of [-h, h]) S.quad(Q(0, t, at + k), Q(F.L, t, bt + k), Q(F.L, t, bt + k + 0.08), Q(0, t, at + k + 0.08), T); S.trama(0);
      S.coll.push({ seg: [ax, az, bx, bz], y: Math.min(ag, bg) - 0.5, h: Math.max(at, bt) - Math.min(ag, bg) + 0.5 + k, ya: at + k, yb: bt + k, hw: H });
      if (su === 'tubi') tubi(S, [ax, az], [bx, bz], at + 0.2, bt + 0.2, hs); if (su === 'ferro') tubi(S, [ax, az], [bx, bz], at + 0.2, bt + 0.2, hs, 1, 0x4a5052); if (su === 'rete') rete(S, [ax, az], [bx, bz], at + 0.2, bt + 0.2, hs);
    }
  }
  // scale: gradini sopra la rampa del terreno, fianchi pieni, ringhiere
  for (const g of sa.g) {
    const { c, v, w, L, su, giu } = g, F = asse(S, c, [c[0] + v[0] * L, c[1] + v[1] * L], [c[0] - v[1] * 9, c[1] + v[0] * 9]), n = Math.round((su - giu) / 0.165), T = L / n, G = l(0xb5b0a4), y = (s) => su + (giu - su) * s / L, hw = w / 2;
    S.trama(TR.cemento); for (let i = 0; i < n; i++) { const a = su - (su - giu) * i / n; S.quad(F.P(i * T, -hw, a), F.P((i + 1) * T, -hw, a), F.P((i + 1) * T, hw, a), F.P(i * T, hw, a), i % 2 ? G : sc(G, 1.05)); S.quad(F.P((i + 1) * T, -hw, a), F.P((i + 1) * T, hw, a), F.P((i + 1) * T, hw, a - (su - giu) / n), F.P((i + 1) * T, -hw, a - (su - giu) / n), sc(G, 0.85)); }
    S.quad(F.P(L, -hw, giu), F.P(L, hw, giu), F.P(L, hw, giu - 0.8), F.P(L, -hw, giu - 0.8), sc(G, 0.85));   // (gt88) sotto l'ultimo gradino, se il suolo lì è più basso
    S.trama(TR.consumato); for (const t of [-hw, hw]) { const u = t + Math.sign(t) * 0.16; for (const q of [t, u]) S.quad(F.P(0, q, giu - 0.8), F.P(L, q, giu - 0.8), F.P(L, q, giu + 0.12), F.P(0, q, su + 0.12), l(0xa9a394)); S.quad(F.P(0, t, su + 0.12), F.P(L, t, giu + 0.12), F.P(L, u, giu + 0.12), F.P(0, u, su + 0.12), G); }
    S.trama(0); for (const t of [-hw - 0.08, hw + 0.08]) { const a = F.P(0, t, 0), b = F.P(L, t, 0); tubi(S, [a[0], a[2]], [b[0], b[2]], su + 0.12, giu + 0.12, 0.98); }
  }
}
