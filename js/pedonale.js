// Sottopassi pedonali (gt87): dove il riquadro ha una galleria con "ped" il tubo è a misura d'uomo. Un pezzo piatto e quadrato all'imbocco, poi volta ad arco fino
// in fondo; pavimento di cemento, niente corsie né portali da strada. Le bocche le disegnano i luoghi (js/luoghi_nord.js); il piano calpestabile resta quello delle gallerie.
const H = 2.45, IMP = 1.5, FR = 1.02, N = 10, PIATTO = 3.2, PEN = -0.5;   // altezza, imposta dell'arco, freccia, spicchi, lunghezza del pezzo quadrato, quanto le pareti scendono
export const ALTO = H;
export function pedonale(tu, mine, push, E, coll) {
  const p = tu.p, np = p.length / 3, hw = tu.w / 2 + 1, MU = [0.60, 0.57, 0.51], ZO = [0.40, 0.385, 0.35], VO = [0.66, 0.63, 0.57], PA = [0.25, 0.235, 0.21], S = [0];
  for (let k = 1; k < np; k++) S.push(S[k - 1] + Math.hypot(p[k * 3] - p[k * 3 - 3], p[k * 3 + 2] - p[k * 3 - 1])); const tot = S[np - 1];
  const arco = Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [Math.cos(a) * hw, IMP + Math.sin(a) * FR]; });
  for (let k = 0; k + 1 < np; k++) {
    const ax = p[k * 3], ay = p[k * 3 + 1], az = p[k * 3 + 2], bx = p[k * 3 + 3], by = p[k * 3 + 4], bz = p[k * 3 + 5]; if (!mine((ax + bx) / 2, (az + bz) / 2)) continue; const L = S[k + 1] - S[k]; if (L < 0.05) continue;
    const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx, X = (s, o, h) => [ax + dx * s + nx * o, ay + (by - ay) * s / L + h, az + dz * s + nz * o], tratto = (a, b, q, c, t) => push(X(a, q[0], q[1]), X(b, q[0], q[1]), X(b, c[0], c[1]), X(a, c[0], c[1]), t);
    push(X(0, -hw, 0.02), X(0, hw, 0.02), X(L, hw, 0.02), X(L, -hw, 0.02), PA); for (const o of [-hw, hw]) { tratto(0, L, [o, PEN], [o, 0.35], ZO); tratto(0, L, [o, 0.35], [o, IMP], MU); }
    const quadro = S[k] < PIATTO - 0.05 || S[k + 1] > tot - PIATTO + 0.05 && tu.ped > 1;
    if (quadro) { for (const o of [-hw, hw]) tratto(0, L, [o, IMP], [o, H], MU); tratto(0, L, [-hw, H], [hw, H], VO); } else for (let i = 0; i < N; i++) tratto(0, L, arco[i], arco[i + 1], VO);
    // dove il quadro lascia il posto all'arco: la lunetta di muro sopra l'arco
    if (Math.abs(S[k] - PIATTO) < 0.05) for (let i = 0; i < N; i++) push(X(0, arco[i][0], arco[i][1]), X(0, arco[i + 1][0], arco[i + 1][1]), X(0, arco[i + 1][0], H + 0.1), X(0, arco[i][0], H + 0.1), MU);
    for (let s = Math.ceil((S[k] - 1.6) / 9) * 9 + 1.6; s < S[k + 1]; s += 9) { const o = 0, a = Math.max(0, s - S[k]), b = Math.min(L, a + 0.9), h = (s < PIATTO ? H : IMP + FR) - 0.05; if (b - a > 0.3) push(X(a, o - 0.07, h), X(b, o - 0.07, h), X(b, o + 0.07, h), X(a, o + 0.07, h), [1, 0.9, 0.7], E, []); }
    for (const o of [-hw, hw]) { const A = X(0, o, 0), B = X(L, o, 0); coll.push({ seg: [A[0], A[2], B[0], B[2]], y: (ay + by) / 2 - 0.15, tun: true }); }
  }
}
