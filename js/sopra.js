// Corpi sopra i tetti dei palazzi rilevati (gt85): attici arretrati, torrette delle scale, un piano in più su metà casa, pergolati, verande di vetro.
// Vengono dalle schede (tools/muri.py, "sopra"): b.fa.S = [[x, z × 4 (fronte prima, poi dietro), quota della gronda, tetto, tinta, tinta della gronda, aperture sul fronte]].
import { asse } from './luoghi_centro.js?v=gt100';
import { TR } from './trame.js?v=gt100';
export function sopra(b, S) {
  for (const [r, y, tipo, c, cg, ap] of b.fa.S) {
    const cx = (r[0] + r[2] + r[4] + r[6]) / 4, cz = (r[1] + r[3] + r[5] + r[7]) / 4, m = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], F = asse(S, [r[0], r[1]], [r[2], r[3]], [2 * m[0] - cx, 2 * m[1] - cz]), L = F.L, D = Math.hypot(r[6] - r[0], r[7] - r[1]), M = S.lin(c), G = S.lin(cg), y0 = b.y1 - 0.4, P = F.P, V = S.lin(0x2b333a);
    if (tipo === 'pergola') {
      const n = Math.max(1, Math.round(L / 3)), k = Math.max(1, Math.round(D / 3)); S.trama(TR.legno); for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) if (!i || i === n || !j || j === k) F.box(L * i / n - 0.05, L * i / n + 0.05, -D * j / k - 0.05, -D * j / k + 0.05, y0, y, M, { d: 1 });
      for (const t of [0, -D]) F.box(-0.2, L + 0.2, t - 0.06, t + 0.06, y, y + 0.14, M, { s: 1, d: 1 }); for (let s = 0; s <= L + 0.01; s += L / Math.max(2, Math.round(L / 0.7))) F.box(s - 0.03, s + 0.03, -D - 0.25, 0.25, y + 0.14, y + 0.24, M, { s: 1, d: 1 }); S.trama(0); continue;
    }
    const vetro = tipo === 'vetro'; S.trama(vetro ? TR.vetro : 0); F.box(0, L, -D, 0, y0, y, vetro ? S.lin(0x5b6a72) : M, { d: 1 });
    if (vetro) { S.trama(TR.metallo); const n = Math.max(1, Math.round(L / 1.2)); for (let i = 0; i <= n; i++) F.box(L * i / n - 0.03, L * i / n + 0.03, -0.02, 0.03, y0, y, G, { d: 1 }); F.box(0, L, -0.02, 0.03, b.y1 + 0.95, b.y1 + 1.02, G, { d: 1 }); }
    for (const [s, w, d, h, k] of ap || []) { const T = S.lin(k), q = b.y1 + d; S.trama(0); F.box(s - w / 2 - 0.06, s + w / 2 + 0.06, -0.02, 0.03, q - (d ? 0.06 : 0), q + h + 0.06, T, { d: 1 }); S.trama(TR.vetro); F.pan(s - w / 2 + 0.04, s + w / 2 - 0.04, q + 0.05, q + h - 0.04, 0.035, V); S.trama(0); F.pan(s - 0.03, s + 0.03, q + 0.05, q + h - 0.04, 0.04, T); }
    if (tipo === 'capanna' || tipo === 'falde') {
      const e = 0.45, rosso = S.lin(b.fa.T ? 0xa9604a : 0xa35a45), cap = tipo === 'capanna', w = L / 2 + e, H = 0.38 * Math.min(L, cap ? 99 : D) / 2 + 0.12, A = P(-e, e, y), B = P(L + e, e, y), C = P(L + e, -D - e, y), E = P(-e, -D - e, y);
      const u = cap ? [P(L / 2, e, y + H), P(L / 2, -D - e, y + H)] : L > D ? [P(D / 2, -D / 2, y + H), P(L - D / 2, -D / 2, y + H)] : [P(L / 2, -L / 2, y + H), P(L / 2, -D + L / 2, y + H)];
      S.trama(TR.coppi); if (cap || L <= D) { S.quad(A, u[0], u[1], E, rosso); S.quad(B, C, u[1], u[0], rosso); if (!cap) { S.tri(A, B, u[0], rosso); S.tri(C, E, u[1], rosso); } } else { S.quad(A, B, u[1], u[0], rosso); S.quad(C, E, u[0], u[1], rosso); S.tri(A, u[0], E, rosso); S.tri(B, C, u[1], rosso); }
      S.trama(0); if (cap) for (const t of [0, -D]) S.tri(P(0, t, y), P(L, t, y), P(L / 2, t, y + H * L / 2 / w), M); F.box(-e, L + e, -D - e, e, y - 0.12, y, G, { s: 1, d: 1 });
    } else { S.trama(0); F.box(-0.4, L + 0.4, -D - 0.4, 0.4, y, y + 0.2, G, { s: 1, d: 1 }); }
    S.trama(0);
  }
}
