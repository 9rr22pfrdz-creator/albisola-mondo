// Luoghi simbolo della mappa 3D (gt73): prende i modelli veri del gioco (js/luoghi.js, con pareti e tetti del palazzo) e ne fa una
// versione leggera, solo triangoli colorati, per js/mappa3d.js. Regola unica per tutti: via i pezzi che sulla mappa non si vedrebbero
// (lato lungo sotto MIN metri o spessore sotto FINE; oltre TETTO triangoli per luogo, i più minuti), coordinate a 20 cm, quote a 5 cm, colori del gioco in una tavolozza sola.
//   node tools/mappa3d_luoghi.mjs          riscrive data/mappa3d_luoghi.bin e data/mappa3d_luoghi.json
//   node tools/mappa3d_luoghi.mjs --prova  controlla che quei file siano quelli che uscirebbero ora
// Per aggiungerne uno basta una riga in LUOGHI: n nome; ids: palazzi (l'inizio dell'id nei riquadri: prende anche le parti _q0, _k0);
// p: punto del nome [x, z] (se manca, il centro); r: raccoglie anche gli oggetti senza palazzo e le mura di fortezza entro r metri da p;
// t: triangoli al massimo se TETTO non basta; rc: colore del tetto; solai: anche i piani di un complesso (js/complesso.js). I campi di volo (data/piste.json) e i caselli (riquadri, chiave tl) si aggiungono da soli.
import { gzipSync, gunzipSync } from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { apri, root } from './mondo_nodo.mjs';
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1];
const { buildLuoghi, senzaDi, corpiDi, murata, sgombra } = await import('../js/luoghi.js' + VER), { leggiLontano } = await import('../js/lontano.js' + VER), { Mappa3D, impronta } = await import('../js/mappa3d.js' + VER), THREE = await import('three');
export const LUOGHI = [
  { n: 'Torretta', c: 'Torre', ids: ['osm91675869'] },
  { n: 'Torre della darsena', c: 'Palazzo', ids: ['osm203050553', 'osm203050293', 'osm203050722', 'osm203049827'] },
  { n: 'Crescent', c: 'Palazzo', ids: ['osm203049874'] },
  { n: 'Grattacielo di piazza Pancaldo', c: 'Palazzo', ids: ['229062_13219'] },
  { n: 'Terminal crociere', c: 'Porto', ids: ['229062_13284'] },
  { n: 'Stazione di Savona', c: 'Stazione', ids: ['229062_12053', 'osm805359071', 'osm805927878'], rc: 0xd8d6cf },
  { n: 'Villa Faraggiana', c: 'Villa', ids: ['229074_16653', '229074_16651', '229074_16652'] },
  { n: 'Nostra Signora della Concordia', c: 'Chiesa', ids: ['229074_16773', '229074_16774', '229074_16775', '229074_16776'] },
  { n: 'San Michele, Celle', c: 'Chiesa', ids: ['229071_16305', '229071_16306', '229071_16307', '229071_16308'] },
  { n: 'Santuario della Misericordia', c: 'Chiesa', ids: ['229064_15089', '229064_15090', '229064_15091', '229064_15092'] },
  { n: 'Fortezza del Priamar', c: 'Fortezza', ids: ['229062_12408', '229062_12409', '229062_12410', '229062_12411', '229062_12403', '229062_12402', '229062_12407', '229062_12406', 'osm1575495459'], p: [-2300, 3680], r: 230 },
  { n: 'Duomo di Savona', c: 'Chiesa', ids: ['229062_14236', '229062_14232', '229062_12322', '229062_12323', '229062_14294'] },
  { n: 'Torre del Brandale', c: 'Torre', ids: ['229062_12351'] },
  { n: 'Teatro Chiabrera', c: 'Teatro', ids: ['229062_14281'] },
  { n: 'San Nicolò', c: 'Chiesa', ids: ['229074_17420', '229074_17421', '229074_17423'], t: 1800 },
  { n: 'Chiesa di Albisola Capo', c: 'Chiesa', ids: ['229074_17781', '229074_18644', '229074_17919'], t: 1800 },
  { n: 'I Cantieri', c: 'Centro commerciale', ids: ['cx-officine', '229062_13949'], p: [-4030, 4165], solai: 1 },
];
const MIN = 0.9, FINE = 0.22, QX = 0.2, QH = 0.05, H0 = 10, TETTO = 1000;   // TETTO: triangoli al massimo per luogo; chi ne ha di più perde i pezzi più minuti
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, cl = (h) => [lin(h >> 16 & 255), lin(h >> 8 & 255), lin(h & 255)], out = (v) => { v = Math.min(1, Math.max(0, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); };
const buf = fs.readFileSync(path.join(root, 'data/lontano.bin')); globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) });
const F = await leggiLontano('x'), S0 = F.S, W = apri(), meta = W.meta, lont = new Map(); { let v = 0, t = 0; S0.bid.forEach((id, q) => { lont.set(id, [q, v, t]); v += S0.bn[q * 8 + 3]; t += S0.bn[q * 8 + 4]; }); }
const TAV = new Map(), tinta = (c) => { const h = c.map((v) => Math.round(out(v) / 6) * 6).reduce((a, v) => a * 256 + Math.min(255, v), 0); if (!TAV.has(h)) TAV.set(h, TAV.size); return TAV.get(h); };
const V = [], I = [], J = []; let tri0 = 0;
// S di js/luoghi.js, ma i triangoli finiscono in T = [x, y, z ×3, colore]
const attrezzi = (T) => {
  const tri = (a, b, c, col, peso) => { tri0++; const l = [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]), Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])], m = Math.max(...l), p = (l[0] + l[1] + l[2]) / 2, A = Math.sqrt(Math.max(0, p * (p - l[0]) * (p - l[1]) * (p - l[2]))); if (m < MIN || 2 * A / m < FINE) return; T.push([a, b, c, col, peso || A]); };
  const area = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; };
  const quad = (a, b, c, d, col) => { const A = Math.max(area(a, b, c), area(a, c, d)); tri(a, b, c, col, A); tri(a, c, d, col, A); };   // le due metà restano o cadono insieme
  const prism = (ax, az, bx, bz, hw, y0a, y1a, y0b, y1b, col, top, cA, cB) => { const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * hw, nz = (bx - ax) / L * hw, P = (x, z, s, y) => [x + nx * s, y, z + nz * s], A = (s, y) => P(ax, az, s, y), B = (s, y) => P(bx, bz, s, y); quad(A(1, y0a), B(1, y0b), B(1, y1b), A(1, y1a), col); quad(B(-1, y0b), A(-1, y0a), A(-1, y1a), B(-1, y1b), col); quad(A(1, y1a), B(1, y1b), B(-1, y1b), A(-1, y1a), top || col); if (cA) quad(A(-1, y0a), A(1, y0a), A(1, y1a), A(-1, y1a), col); if (cB) quad(B(1, y0b), B(-1, y0b), B(-1, y1b), B(1, y1b), col); };
  return { tri, quad, prism, post: (x, z, s, y0, y1, col) => prism(x - s, z, x + s, z, s, y0, y1, y0, y1, col, col, true, true), ground: (x, z) => W.world.groundAt(x, z), lin: cl, trama() { } };
};
const muri = (S, r, y0, y1, c, lati) => { const n = r.length / 2; for (let i = 0; i < n; i++) { if (lati && !lati.includes(i)) continue; const j = (i + 1) % n; S.quad([r[i * 2], y0, r[i * 2 + 1]], [r[j * 2], y0, r[j * 2 + 1]], [r[j * 2], y1, r[j * 2 + 1]], [r[i * 2], y1, r[i * 2 + 1]], c); } };
const piano = (S, r, y, c) => { const P = []; for (let i = 0; i < r.length; i += 2) P.push(new THREE.Vector2(r[i], r[i + 1])); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(P, [])) S.tri([P[a].x, y, P[a].y], [P[b].x, y, P[b].y], [P[d].x, y, P[d].y], c); };
function parte(T, x, z, y, rif) {   // triangoli -> vertici compatti, con le quote contate da «y»; al gioco il posto si appoggia sul suo terreno
  if (!T.length) return null; const m = new Map(), v0 = V.length / 4, i0 = I.length; for (const [a, b, c, col] of T) { const k = tinta(col), t = [a, b, c].map((p) => { const q = [Math.round((p[0] - meta.x0) / QX), Math.round((p[2] - meta.z0) / QX), Math.max(0, Math.round((p[1] - y + H0) / QH)), k], s = q.join(); if (!m.has(s)) { m.set(s, m.size); V.push(...q); } return m.get(s); }); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) I.push(...t); }
  return [Math.round(x), Math.round(z), v0, m.size, i0, I.length - i0, ...(rif ? [1] : [])];
}
// ---- posti senza palazzi: forme semplici con le misure e i colori dei modelli del gioco
const mezzo = (S, x, z, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw), p = (a, k) => [x + c * a + s * k, z - s * a + c * k]; return { p,   // a di traverso, k in avanti
  box(a0, a1, y0, y1, k0, k1, col, top) { const k = (k0 + k1) / 2; S.prism(...p(a0, k), ...p(a1, k), (k1 - k0) / 2, y0, y1, y0, y1, col, top, true, true); },
  terra(a0, a1, k0, k1, q, col) { const P = [[a0, k0], [a1, k0], [a1, k1], [a0, k1]].map(([a, k]) => { const [u, v] = p(a, k); return [u, S.ground(u, v) + q, v]; }); S.quad(...P, col); } }; };
const ASF = cl(0x6b7078), PIAZ = cl(0x858a91), RIGA = cl(0xf4f4ef), GIALLO = cl(0xe0a81e), LAMIERE = [[0xb4c0c4, 0x3a7ba6, 0x9aa6ab], [0xd8cdb4, 0xc75a3e, 0xb0a99d], [0xb9c4b4, 0x55906c, 0x99a398]].map((r) => r.map(cl));   // tinte degli hangar: le stesse di js/campo.js
function campo(c, S) {
  for (const p of c.pista) {   // pista a pezzi di 24 m (segue il terreno), soglie a pettine e mezzeria: righe più larghe del vero, se no sulla mappa sparirebbero
    const L = Math.hypot(p.bx - p.ax, p.bz - p.az), M = mezzo(S, (p.ax + p.bx) / 2, (p.az + p.bz) / 2, Math.atan2(p.bx - p.ax, p.bz - p.az)), w = p.w / 2, n = Math.ceil(L / 24); for (let i = 0; i < n; i++) M.terra(-w, w, -L / 2 + L * i / n, -L / 2 + L * (i + 1) / n, 0.35, ASF);
    for (const s of [-1, 1]) for (const a of [-6.6, -3.3, 0, 3.3, 6.6]) M.terra(a - 0.9, a + 0.9, s * (L / 2 - 4) - (s > 0 ? 18 : 0), s * (L / 2 - 4) + (s < 0 ? 18 : 0), 0.7, RIGA);
    const m = Math.round((L - 70) / 42); for (let i = 0; i < m; i++) { const k = -L / 2 + 35 + (L - 70) * (i + 0.2) / m; M.terra(-0.7, 0.7, k, k + (L - 70) / m * 0.6, 0.7, RIGA); }
  }
  { const P = c.blu.map(([x, z]) => new THREE.Vector2(x, z)); for (const t of THREE.ShapeUtils.triangulateShape(P, [])) { const q = t.map((i) => [P[i].x, S.ground(P[i].x, P[i].y) + 0.3, P[i].y]); S.tri(q[0], q[1], q[2], PIAZ); } }   // piazzale: dentro le luci blu
  for (const e of c.eliporti) { const M = mezzo(S, e.x, e.z, e.yaw || 0), g = (a, k, q) => { const [x, z] = M.p(a, k); return [x, S.ground(x, z) + q, z]; }, n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (r, t, q) => g(Math.sin(t) * r, Math.cos(t) * r, q); S.tri(g(0, 0, 0.6), P(e.r, a, 0.6), P(e.r, b, 0.6), cl(0x2f5f86)); S.quad(P(e.r, a, 0.8), P(e.r, b, 0.8), P(e.r - 1.2, b, 0.8), P(e.r - 1.2, a, 0.8), GIALLO); }
    for (const a of [-2.6, 2.6]) M.terra(a - 0.7, a + 0.7, -3.6, 3.6, 1, RIGA); M.terra(-2, 2, -0.7, 0.7, 1, RIGA); }
  c.hangar.forEach((h, i) => {   // volta a botte, timpani, portone scuro con la fascia colorata
    const M = mezzo(S, h.x, h.z, h.yaw), [mu, fa, te] = LAMIERE[i % 3], w = h.w / 2, d = h.d / 2, H0m = h.h * 0.62, C = h.h * 1.28, po = w - 2.1, va = Math.max(5.05, h.h * 0.8), n = 8, V = (k) => { const a = Math.PI * k / n; return [-Math.cos(a) * w, h.y + H0m + Math.sin(a) * (C - H0m)]; }, q = (a, y, k) => { const [x, z] = M.p(a, k); return [x, y, z]; };
    for (const s of [-1, 1]) S.quad(q(s * w, h.y - 1, -d), q(s * w, h.y - 1, d), q(s * w, h.y + H0m, d), q(s * w, h.y + H0m, -d), mu);
    for (let k = 0; k < n; k++) { const [a0, y0] = V(k), [a1, y1] = V(k + 1); S.quad(q(a0, y0, -d), q(a0, y0, d), q(a1, y1, d), q(a1, y1, -d), te); for (const s of [-1, 1]) S.quad(q(a0, h.y - 1, s * d), q(a1, h.y - 1, s * d), q(a1, y1, s * d), q(a0, y0, s * d), mu); }
    S.quad(q(-po, h.y - 0.5, d + 0.3), q(po, h.y - 0.5, d + 0.3), q(po, h.y + va, d + 0.3), q(-po, h.y + va, d + 0.3), cl(0x3b4652)); M.box(-w, w, h.y + va, h.y + va + 1.3, d, d + 0.5, fa, fa); });
  { const T = c.torre, M = mezzo(S, T.x, T.z, T.yaw), y = T.y, bi = cl(0xe9e8e2), blu = LAMIERE[0][1]; M.box(-4, 4, y - 0.8, y + 3.2, -3.4, 3.4, bi); M.box(-4.3, 4.3, y + 3.2, y + 3.6, -3.7, 3.7, blu, cl(0xa8a499)); M.box(0, 4, y + 3.2, y + 7.6, -3.4, 0.6, bi); M.box(-0.5, 4.5, y + 7.6, y + 9.8, -3.9, 1.1, cl(0x33505e)); M.box(-0.8, 4.8, y + 9.8, y + 10.4, -4.2, 1.4, blu, bi); }
}
function casello([cx, cz, a, wd, y0, , m, dep, isl, cen, corsie], S) {   // pensilina bianca con la fascia verde, isole con la testa gialla, casette
  const M = mezzo(S, cx, cz, a), n = corsie.length, bi = cl(0xeeeeea), ve = cl(0x2c8a57); if (!dep) return;
  for (let k = 0; k <= n; k++) { const o = cen + (k - n / 2) * m, [x, z] = M.p(o, 0), g = S.ground(x, z), w = 0.9; M.box(o - w, o + w, g - 0.5, g + 0.5, -isl, isl, cl(0xbdbbb3)); for (const s of [-1, 1]) M.box(o - w, o + w, g, g + 1.4, s > 0 ? isl - 1.8 : -isl, s > 0 ? isl : -isl + 1.8, GIALLO); M.box(o - 0.7, o + 0.7, g, y0 + 5.3, -1.4, 1.4, bi); }
  M.box(-wd / 2, wd / 2, y0 + 5.3, y0 + 6.1, -dep / 2, dep / 2, ve); M.box(-wd / 2 - 0.1, wd / 2 + 0.1, y0 + 6.1, y0 + 6.6, -dep / 2 - 0.1, dep / 2 + 0.1, bi, cl(0xf4f4f0)); M.box(-wd * 0.3, wd * 0.3, y0 + 6.6, y0 + 8.4, -0.3, 0.3, ve);
}
const TINTA = { cemento: cl(0xc6c0b2), pave: cl(0xc2ab98), asfalto: cl(0x8d9197), erba: cl(0x86a85c), tetto: cl(0xb9b4a8) }, PARK = cl(0xaeb0b2);
function solai(d, S) {   // piani di un complesso: il piano e una cortina attorno; via i punti doppi lasciati dal taglio dei riquadri
  for (const [k, , , a, b, c, r] of d.cx.p) { if (k === 'niente') continue; let P = []; for (let i = 0; i < r.length; i += 2) { const q = P[P.length - 1]; if (!q || Math.hypot(q[0] - r[i], q[1] - r[i + 1]) > 0.6) P.push([r[i], r[i + 1]]); }
    P = P.filter((q, i) => { const e = P[(i + P.length - 1) % P.length], f = P[(i + 1) % P.length], l = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1; return Math.abs((f[0] - e[0]) * (q[1] - e[1]) - (f[1] - e[1]) * (q[0] - e[0])) / l > 0.12; }); if (P.length < 3) continue;
    const col = k === 'cemento' && c > 16 ? PARK : TINTA[k], y = (p) => a * p[0] + b * p[1] + c, su = !a && !b && c < 15.5 ? 5.5 : 1.2, orlo = P.map((p) => new THREE.Vector2(...p)); for (const t of THREE.ShapeUtils.triangulateShape(orlo, [])) S.tri(...t.map((i) => [P[i][0], y(P[i]), P[i][1]]), col);
    if (k !== 'tetto') P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ([p, q].every((e) => Math.abs(e[0] / 200 - Math.round(e[0] / 200)) < 1e-4) || [p, q].every((e) => Math.abs(e[1] / 200 - Math.round(e[1] / 200)) < 1e-4)) return; S.quad([p[0], y(p) - su, p[1]], [q[0], y(q) - su, q[1]], [q[0], y(q), q[1]], [p[0], y(p), p[1]], cl(0xa9a498)); }); }
}
const dentro = (x, z, r) => { let k = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) k = !k; return k; };
function calotta(S, [k, x, z, y, r, h, c]) { if (k === 'A') { const V = (i) => [x + Math.cos((i + 0.5) * Math.PI / 4) * r * 1.08, y, z + Math.sin((i + 0.5) * Math.PI / 4) * r * 1.08]; for (let i = 0; i < 8; i++) S.tri(V(i), V(i + 1), [x, y + h, z], cl(c), 99); return; }
  const n = 10, m = 4, P = (i, k) => { const a = i / n * 6.2832, u = k / m * Math.PI / 2; return [x + Math.sin(a) * r * Math.cos(u), y + h * Math.sin(u), z + Math.cos(a) * r * Math.cos(u)]; }; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) if (k < m - 1) S.quad(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), cl(c)); else S.tri(P(i, k), P(i + 1, k), P(i, m), cl(c), 99); S.prism(x - 0.8, z, x + 0.8, z, 0.8, y + h - 0.3, y + h + 2.4, y + h - 0.3, y + h + 2.4, cl(0xd8d0c0), cl(c), true, true); }
const riq = new Map(); for (const [i, j] of meta.tiles) { let d; try { d = W.J(`t/${i}_${j}.json`); } catch { continue; } for (const b of d.b || []) for (const L of LUOGHI) if (L.ids.some((q) => b.id === q || String(b.id).startsWith(q + '_') || String(b.id).startsWith(q + '-'))) { if (!riq.has(L)) riq.set(L, []); riq.get(L).push([d, b]); } }
for (const L of LUOGHI) {
  const bs = riq.get(L) || [], part = [], ids = [], parti = []; let sx = 0, sz = 0, n = 0; if (!bs.length) console.warn('nessun palazzo per', L.n);
  for (const [d, b] of bs) {
    W.attorno(b.r[0], b.r[1], 1); const T = [], S = attrezzi(T), senza = senzaDi(b), col = cl(b.c ?? 0xc8c0b4); ids.push(impronta(b.id)); for (let i = 0; i < b.r.length; i += 2) { sx += b.r[i]; sz += b.r[i + 1]; n++; }
    if (senza !== 'tutto') muri(S, b.r, b.y0 - 2, typeof senza === 'number' ? b.y0 + senza : b.y1, col); for (const q of corpiDi(b) || []) { const r = Array.isArray(q.r[0]) ? q.r.flat() : q.r; muri(S, r, q.y0, q.y1, cl(q.c ?? b.c), q.lati); if (!q.lati) piano(S, r, q.y1, cl(q.rc ?? b.rc ?? 0x9a9488)); }
    const l = lont.get(impronta(b.id)); if (senza === undefined && l) { const [q, v, t] = l, f = q * 6, x0 = S0.bf[f], z0 = S0.bf[f + 1], w = S0.bf[f + 2], y1 = S0.bf[f + 4], P = (i) => { const c = (v + i) * 3; return [x0 + S0.rv[c] / 255 * w, y1 - 0.1 + S0.rv[c + 1] / 20, z0 + S0.rv[c + 2] / 255 * w]; }, c = L.rc || b.rc !== undefined ? cl(L.rc ?? b.rc) : [0, 1, 2].map((k) => { const u = S0.bc[q * 4 + 3]; return lin(u >> (16 - 8 * k) & 255); }); for (let i = t; i < t + S0.bn[q * 8 + 4]; i++) S.tri(P(S0.ri[i * 3]), P(S0.ri[i * 3 + 1]), P(S0.ri[i * 3 + 2]), c); }
    const t = d.tt || (d.tt = { k: '', coll: [] }), dd = { ...d, b: [b], ox: 1e7 }; try { for (const _ of buildLuoghi(t, dd, S)); } catch (e) { console.warn(L.n, b.id, e.message); }
    let mx = 0, mz = 0; const m = b.r.length / 2; for (let i = 0; i < m; i++) { mx += b.r[i * 2] / m; mz += b.r[i * 2 + 1] / m; } part.push([T, mx, mz, b.y0]);
  }
  const p = L.p || [Math.round(sx / n), Math.round(sz / n)];
  if (L.r) for (const [i, j] of meta.tiles) {   // mura e oggetti senza palazzo attorno
    const ox = meta.x0 + i * meta.tile, oz = meta.z0 + j * meta.tile; if (Math.abs(ox + 100 - p[0]) > L.r + 100 || Math.abs(oz + 100 - p[1]) > L.r + 100) continue; const d = W.J(`t/${i}_${j}.json`), T = [], S = attrezzi(T); W.attorno(ox + 100, oz + 100, 1); sgombra(d);
    for (const w of d.wl || []) if (w[0] === 8) { const c = murata(w), P = w[2], y1 = w[3]; if (!c) continue; for (let q = 2; q < P.length; q += 2) { const a = [P[q - 2], P[q - 1]], b = [P[q], P[q + 1]]; if (Math.hypot(a[0] - p[0], a[1] - p[1]) > L.r) continue; const g = Math.min(S.ground(...a), S.ground(...b)); if (y1 - g > 1) S.prism(...a, ...b, 1.4, g - 3, y1, g - 3, y1, cl(c), cl(c).map((v) => v * 1.12), true, true); } }
    try { for (const _ of buildLuoghi({ k: '', coll: [] }, { ...d, b: [] }, S)); } catch (e) { console.warn(L.n, e.message); }
    if (T.length) part.push([T, p[0], p[1], 0, 1]);   // quote vere: seguono il rilievo del posto
  }
  for (const d of new Set(bs.map((q) => q[0]))) for (const f of d.ft || []) if ((f[0] === 'O' || f[0] === 'A') && bs.some(([, b]) => { for (let i = 0; i < b.r.length; i += 2) if (Math.hypot(b.r[i] - f[1], b.r[i + 1] - f[2]) < 7) return true; return dentro(f[1], f[2], b.r); })) { const T = []; calotta(attrezzi(T), f); part.push([T, p[0], p[1], 0, 1]); }   // cupole e cuspidi messe dai dati (js/fonti.js)
  if (L.solai) {   // un complesso è un pezzo solo appoggiato a una quota sola: i piani restano in piano anche dove il terreno sale
    const T = part.flatMap((q) => q[0]); for (const d of new Set(bs.map((q) => q[0]))) if (d.cx) solai(d, attrezzi(T)); part.length = 0; part.push([T, p[0], p[1], Math.min(...bs.map((q) => q[1].y0))]); }
  { if (process.env.QUANTI) console.log(L.n, 'veri', part.reduce((a, q) => a + q[0].length, 0)); const g = part.flatMap((q) => q[0].map((t) => t[4])).sort((a, b) => b - a); const m = L.t || TETTO; if (g.length > m) for (const q of part) q[0] = q[0].filter((t) => t[4] > g[m]); }
  for (const q of part) { const r = parte(...q); if (r) parti.push(r); }
  J.push({ n: L.n, t: L.c, x: p[0], z: p[1], ids, parti }); console.log(L.n.padEnd(28), bs.length, 'palazzi', parti.reduce((a, q) => a + q[5] / 3, 0), 'triangoli');
}
const aPosto = (n, t, x, z, fa) => { W.attorno(x, z, 2); const T = []; fa(attrezzi(T)); const r = parte(T, x, z, 0, 1); J.push({ n, t, x: Math.round(x), z: Math.round(z), ids: [], parti: [r] }); console.log(n.padEnd(28), 'forma semplice', r[5] / 3, 'triangoli'); };
for (const c of W.J('piste.json').campi) if (c.pista.length) aPosto(c.nome, 'Campo di volo', c.torre.x, c.torre.z, (S) => campo(c, S));
for (const [i, j] of meta.tiles) { let d; try { d = W.J(`t/${i}_${j}.json`); } catch { continue; } for (const q of d.tl || []) if (q[7]) aPosto('Casello di ' + q[5].split(' ').map((v) => v[0] + v.slice(1).toLowerCase()).join(' '), 'Casello', q[0], q[1], (S) => casello(q, S)); }
const vb = Buffer.from(new Uint16Array(V).buffer), ib = Buffer.from(new Uint16Array(I).buffer), bin = Buffer.concat([vb, ib]), js = JSON.stringify({ q: [QX, QH, H0], nv: V.length / 4, ni: I.length, colori: [...TAV.keys()], luoghi: J }) + '\n', A = path.join(root, 'data/mappa3d_luoghi.bin'), B = path.join(root, 'data/mappa3d_luoghi.json');
if (process.argv.includes('--prova')) { const ok = gunzipSync(fs.readFileSync(A)).equals(bin) && fs.readFileSync(B, 'utf8') === js; console.log(ok ? 'luoghi della mappa 3D aggiornati' : 'luoghi della mappa 3D DA RIFARE: node tools/mappa3d_luoghi.mjs'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(A, gzipSync(bin, { level: 9 })); fs.writeFileSync(B, js); console.log('triangoli veri', tri0, '-> tenuti', I.length / 3, 'vertici', V.length / 4, 'peso', bin.length + js.length); void Mappa3D;
process.exit(0);
