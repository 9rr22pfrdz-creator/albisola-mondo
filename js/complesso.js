// Complessi su più livelli (gt60): centri commerciali con la piazza pensile, il parcheggio coperto sotto e quello sul tetto.
// I pezzi arrivano già tagliati sul riquadro (chiave cx, tools/complessi.py da tools/complessi.json): qui diventano poche mesh
// unite, superfici su cui si sta (World.surfaceAt), soffitti e muri per urti e camera, plafoniere, stalli.
import * as THREE from 'three';
import { solida } from './solida.js?v=gt101';

const lin = (v) => [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => Math.pow(x / 255, 2.2));
const COL = { cemento: lin(0xc2beb4), pietra: lin(0xa69c8a), parapetto: lin(0xbdb9ae), scala: lin(0xb5b0a5), erba: lin(0x6f8a45), tetto: lin(0xb0aca2), sotto: lin(0xb4b1a8), pila: lin(0xc9c5ba), zoccolo: lin(0xd9a53a), ped: lin(0xbab5aa), alz: lin(0x8d887e), palo: lin(0x5d646a), fascia: lin(0xcac5b9), terra: lin(0x7c7a55) };
const dentro = (x, z, r) => { let ins = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const zi = r[i + 1], zj = r[j + 1]; if ((zi > z) !== (zj > z) && x < (r[j] - r[i]) * (z - zi) / (zj - zi) + r[i]) ins = !ins; } return ins; };

// i solai del riquadro, pronti per surfaceAt: piano y = a*(x-ox) + b*(z-oz) + c, spessore, anello, riquadro
export function solai(t, cx) {
  return cx.p.map(([k, gente, sp, a, b, c, r]) => {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
    return { k, gente, sp, a, b, c: c - a * t.ox - b * t.oz, r, x0, z0, x1, z1 };
  });
}
// il solaio più alto su cui si può stare arrivando da y: ci si sale solo da un gradino, chi è sotto resta sotto
export function solaioAt(P, x, z, y, g) {
  for (const p of P) { if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue; const h = p.a * x + p.b * z + p.c; if (h > g && h < y + 0.85 && dentro(x, z, p.r)) g = h; }
  return g;
}
// dove si cammina e dove passano le auto (World.walkGridA, a tappe): vale il solaio più alto
export function* solaiGrid(t, G, R, N, cs) {
  for (const p of [...t.piani].sort((a, b) => a.c + a.a * a.x0 + a.b * a.z0 - (b.c + b.a * b.x0 + b.b * b.z0))) {
    const i0 = Math.max(0, Math.floor((p.x0 - t.ox) / cs)), i1 = Math.min(N - 1, Math.floor((p.x1 - t.ox) / cs)), j0 = Math.max(0, Math.floor((p.z0 - t.oz) / cs)), j1 = Math.min(N - 1, Math.floor((p.z1 - t.oz) / cs));
    for (let j = j0; j <= j1; j++) { if ((j - j0) % 24 === 0) yield; for (let i = i0; i <= i1; i++) if (dentro(t.ox + (i + 0.5) * cs, t.oz + (j + 0.5) * cs, p.r)) { G[j * N + i] = p.gente ? 255 : 0; R[j * N + i] = p.gente || p.k === 'erba' || p.k === 'niente' ? 0 : 255; } }
  }
}

export function buildComplesso(W, t, cx, group) {
  const M = W.M, OUT = { P: [], C: [] }, INT = { P: [], C: [] }, ASF = { P: [], U: [] }, CEM = { P: [], U: [] }, PAV = { P: [], U: [] }, LUC = { P: [] }, RIG = { P: [], C: [] };
  const tri = (B, a, b, c, col, k) => { B.P.push(...a, ...b, ...c); if (col) for (let i = 0; i < 3; i++) B.C.push(...col); if (B.U) for (const v of [a, b, c]) B.U.push(v[0] * k, v[2] * k); };
  const quad = (B, a, b, c, d, col, k) => { tri(B, a, b, c, col, k); tri(B, a, c, d, col, k); };
  const scat = (B, x, z, w, l, a, y0, y1, col, top = col) => {   // scatola w x l girata di a
    const fx = Math.sin(a), fz = Math.cos(a), p = (u, v, y) => [x + fx * u - fz * v, y, z + fz * u + fx * v], h = w / 2, m = l / 2;
    const c = [[-h, -m], [h, -m], [h, m], [-h, m]]; for (let i = 0; i < 4; i++) { const [a0, b0] = c[i], [a1, b1] = c[(i + 1) % 4]; quad(B, p(a0, b0, y0), p(a1, b1, y0), p(a1, b1, y1), p(a0, b0, y1), col); }
    if (top) quad(B, p(-h, -m, y1), p(h, -m, y1), p(h, m, y1), p(-h, m, y1), top);
  };
  // solai: sopra la superficie, sotto il soffitto (solo quelli spessi, che coprono qualcosa)
  for (const p of t.piani) {
    const r = p.r, v = []; for (let i = 0; i < r.length; i += 2) v.push(new THREE.Vector2(r[i], r[i + 1]));
    const h = (q) => p.a * q.x + p.b * q.y + p.c, piatto = !p.a && !p.b, B = { asfalto: ASF, cemento: CEM, pave: PAV }[p.k] || OUT;
    if (p.sp >= 0.4) { let y0 = 1e9, y1 = -1e9; for (const q of v) { y0 = Math.min(y0, h(q)); y1 = Math.max(y1, h(q)); } if (piatto) t.coll.push({ r, bb: [p.x0, p.z0, p.x1, p.z1], y0: y0 - p.sp, y1, sol: 1 }); }
    if (p.k === 'niente') continue;
    for (const f of THREE.ShapeUtils.triangulateShape(v, [])) {
      const [a, b, c] = f.map((i) => v[i]), su = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) > 0, T = su ? [a, b, c] : [a, c, b], P = (q, d) => [q.x, h(q) - d, q.y];
      tri(B, P(T[0], 0), P(T[1], 0), P(T[2], 0), B.C ? COL[p.k] || COL.tetto : null, B === PAV ? 0.42 : 0.17);
      if (p.sp >= 0.4) tri(INT, P(T[0], p.sp), P(T[2], p.sp), P(T[1], p.sp), COL.sotto);
    }
  }
  for (const [ax, az, bx, bz, ya, yb, la, lb] of cx.e) quad(OUT, [ax, la, az], [bx, lb, bz], [bx, yb, bz], [ax, ya, az], COL.fascia);
  // muri e parapetti: scatole sottili; si urtano alla quota di chi ci sta accanto
  for (const [k, ax, az, bx, bz, a0, b0, a1, b1, w, y, man] of cx.w) {
    const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2, col = COL[k] || COL.cemento, B = k === 'cemento' ? INT : OUT;
    for (const s of [1, -1]) quad(B, [ax + nx * s, a0, az + nz * s], [bx + nx * s, b0, bz + nz * s], [bx + nx * s, b1, bz + nz * s], [ax + nx * s, a1, az + nz * s], col);
    quad(B, [ax + nx, a1, az + nz], [bx + nx, b1, bz + nz], [bx - nx, b1, bz - nz], [ax - nx, a1, az - nz], col);
    for (const [x, z, q0, q1] of [[ax, az, a0, a1], [bx, bz, b0, b1]]) quad(B, [x + nx, q0, z + nz], [x - nx, q0, z - nz], [x - nx, q1, z - nz], [x + nx, q1, z + nz], col);
    if (man) for (const s of [1, -1]) { const e = 1.06; quad(B, [ax + nx * s * e, y + 0.75, az + nz * s * e], [bx + nx * s * e, y + 0.75, bz + nz * s * e], [bx + nx * s * e, y + 1.0, bz + nz * s * e], [ax + nx * s * e, y + 1.0, az + nz * s * e], COL.zoccolo); }
    t.coll.push({ seg: [ax, az, bx, bz], y, tun: k === 'cemento' });   // i muri del piano coperto fermano anche la camera, come nelle gallerie
  }
  for (const [x, z, l, y0, y1] of cx.c) {
    scat(INT, x, z, l, l, 0.848, y0, y1, COL.pila, null); scat(INT, x, z, l + 0.02, l + 0.02, 0.848, y0 + 0.25, y0 + 1.15, COL.zoccolo, null);
    t.coll.push({ c: [x, z, l * 0.6], y0, y1 });
  }
  // plafoniere: tubo acceso sempre, di notte luce vera per quelle vicine (lampsNear)
  t.lamps = t.lamps || [];
  for (const [x, y, z, a, g] of cx.l) {
    const fx = Math.sin(a) * 0.75, fz = Math.cos(a) * 0.75, nx = Math.cos(a) * 0.11, nz = -Math.sin(a) * 0.11;
    LUC.P.push(...[[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) => [x + fx * u + nx * v, y, z + fz * u + nz * v])); t.lamps.push(x, y, z, 4.2 * (y - g), 0.17 * (y - g)); (t.vive || (t.vive = [])).push(x, y, z, 4.2 * (y - g), 0.17 * (y - g));   // un piano sull'altro: luci vive, nella trama passerebbero da un piano all'altro
  }
  const BIA = [0.82, 0.82, 0.8];
  for (const [ax, az, bx, bz, ya, yb, w] of cx.r) { const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2, e = 0.03; quad(RIG, [ax - nx, ya + e, az - nz], [ax + nx, ya + e, az + nz], [bx + nx, yb + e, bz + nz], [bx - nx, yb + e, bz - nz], BIA); }
  // gradinate: pedate e alzate; si cammina sul piano inclinato (solaio 'niente'), i fianchi li chiudono i parapetti
  for (const [ax, az, bx, bz, y0, y1, w, n, rip] of cx.s) {
    const L = Math.hypot(bx - ax, bz - az), fx = (bx - ax) / L, fz = (bz - az) / L, nx = -fz * w / 2, nz = fx * w / 2, p = (s, o, y) => [ax + fx * s + nx * o, y, az + fz * s + nz * o], dy = (y1 - y0) / n;
    for (let k = 0; k < n; k++) { const s0 = L * k / n, s1 = L * (k + 1) / n, y = y0 + dy * (k + 0.5) + 0.02; quad(OUT, p(s0, 1, y), p(s1, 1, y), p(s1, -1, y), p(s0, -1, y), COL.ped); quad(OUT, p(s0, -1, y - dy - 0.01), p(s0, 1, y - dy - 0.01), p(s0, 1, y), p(s0, -1, y), COL.alz); }
    for (const o of [1, -1]) quad(OUT, p(0, o, y0 - 0.4), p(L, o, y0 - 0.4), p(L, o, y1), p(0, o, y0), COL.scala);
  }
  for (const b of cx.b) {
    if (b[0] === 'terrapieno') { const [, ax, ay, az, bx, by, bz, cx_, cy, cz, dx, dy, dz] = b; quad(OUT, [ax, ay, az], [bx, by, bz], [cx_, cy, cz], [dx, dy, dz], COL.terra); continue; }
    const [, x, z, a, ls, lt, y, h, verde, col] = b, c = lin(col); scat(OUT, x, z, ls, lt, a, y, y + h, c);
    if (verde) scat(OUT, x, z, ls * 0.72, lt * 0.8, a, y + h, y + h + verde, COL.erba);
    t.coll.push({ c: [x, z, Math.min(ls, lt) * 0.5], y0: y, y1: y + h + verde }); if (lt > ls * 1.3) for (const s of [1, -1]) t.coll.push({ c: [x - Math.cos(a) * s * (lt - ls) / 2, z + Math.sin(a) * s * (lt - ls) / 2, ls * 0.5], y0: y, y1: y + h + verde });
  }
  for (const [col, y, da, r, pali] of cx.t) {   // pensiline: lastra sottile e pali
    const v = []; for (let i = 0; i < r.length; i += 2) v.push(new THREE.Vector2(r[i], r[i + 1])); const c = lin(col);
    for (const f of THREE.ShapeUtils.triangulateShape(v, [])) for (const q of [y, y - 0.14]) tri(OUT, ...f.map((i) => [v[i].x, q, v[i].y]), c);
    v.forEach((a, i) => { const b = v[(i + 1) % v.length]; quad(OUT, [a.x, y - 0.14, a.y], [b.x, y - 0.14, b.y], [b.x, y, b.y], [a.x, y, a.y], c); });
    for (let i = 0; i < pali.length; i += 2) { scat(OUT, pali[i], pali[i + 1], 0.12, 0.12, 0.848, da, y - 0.14, COL.palo, null); t.coll.push({ c: [pali[i], pali[i + 1], 0.12], y0: da, y1: y }); }
  }
  // mesh unite: al massimo sette disegni, solo nei riquadri del complesso
  M.deckChiaro = M.deckChiaro || new THREE.MeshLambertMaterial({ map: M.deckAsph.map, color: new THREE.Color(2.1, 2.02, 1.86) });
  const tunnel = W.matTunnel(), lampada = W.matLampada();
  for (const [B, m, k] of [[OUT, M.shopSolid, 1], [INT, tunnel, 1], [ASF, M.deckAsph, 1], [CEM, M.deckChiaro, 1], [PAV, M.swGrey, 1], [LUC, lampada, 0], [RIG, M.decal, 0]]) {
    if (!B.P.length) continue; const V = { position: [B.P, 3] }; if (B.C) V.color = [B.C, 3]; if (B.U) V.uv = [B.U, 2]; const g = solida(V); const o = new THREE.Mesh(g, m); o.castShadow = !!k; o.receiveShadow = true; o.name = 'complesso'; group.add(o);
  }
}
