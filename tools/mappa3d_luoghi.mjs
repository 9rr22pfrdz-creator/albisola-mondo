// Luoghi simbolo della mappa 3D (gt73): prende i modelli veri del gioco (js/luoghi.js, con pareti e tetti del palazzo) e ne fa una
// versione leggera, solo triangoli colorati, per js/mappa3d.js. Regola unica per tutti: via i pezzi che sulla mappa non si vedrebbero
// (lato lungo sotto MIN metri o spessore sotto FINE; oltre TETTO triangoli per luogo, i più minuti), coordinate a 20 cm, quote a 5 cm, colori del gioco in una tavolozza sola.
//   node tools/mappa3d_luoghi.mjs          riscrive data/mappa3d_luoghi.bin e data/mappa3d_luoghi.json
//   node tools/mappa3d_luoghi.mjs --prova  controlla che quei file siano quelli che uscirebbero ora
// Per aggiungerne uno basta una riga in LUOGHI: n nome; ids: palazzi (l'inizio dell'id nei riquadri: prende anche le parti _q0, _k0);
// p: punto del nome [x, z] (se manca, il centro); r: raccoglie anche gli oggetti senza palazzo e le mura di fortezza entro r metri da p.
import fs from 'node:fs';
import path from 'node:path';
import { apri, root } from './mondo_nodo.mjs';
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1];
const { buildLuoghi, senzaDi, corpiDi, murata, sgombra } = await import('../js/luoghi.js' + VER), { leggiLontano } = await import('../js/lontano.js' + VER), { Mappa3D, impronta } = await import('../js/mappa3d.js' + VER), THREE = await import('three');
export const LUOGHI = [
  { n: 'Torretta', ids: ['osm91675869'] },
  { n: 'Torre della darsena', ids: ['osm203050553', 'osm203050293', 'osm203050722', 'osm203049827'] },
  { n: 'Crescent', ids: ['osm203049874'] },
  { n: 'Grattacielo di piazza Pancaldo', ids: ['229062_13219'] },
  { n: 'Terminal crociere', ids: ['229062_13284'] },
  { n: 'Stazione di Savona', ids: ['229062_12053'] },
  { n: 'Villa Faraggiana', ids: ['229074_16653', '229074_16651', '229074_16652'] },
  { n: 'Nostra Signora della Concordia', ids: ['229074_16773', '229074_16774', '229074_16775', '229074_16776'] },
  { n: 'San Michele, Celle', ids: ['229071_16305', '229071_16306', '229071_16307', '229071_16308'] },
  { n: 'Santuario della Misericordia', ids: ['229064_15089', '229064_15090', '229064_15091', '229064_15092'] },
  { n: 'Fortezza del Priamar', ids: ['229062_12408', '229062_12409', '229062_12410', '229062_12411', '229062_12403', '229062_12402', '229062_12407', '229062_12406', 'osm1575495459'], p: [-2300, 3680], r: 230 },
  { n: 'Duomo di Savona', ids: ['229062_14236', '229062_14232', '229062_12322', '229062_12323', '229062_14294'] },
  { n: 'Torre del Brandale', ids: ['229062_12351'] },
  { n: 'Teatro Chiabrera', ids: ['229062_14281'] },
  { n: 'San Nicolò', ids: ['229074_17420', '229074_17421', '229074_17423'] },
  { n: 'Chiesa di Albisola Capo', ids: ['229074_17781', '229074_17919'] },
];
const MIN = 0.9, FINE = 0.22, QX = 0.2, QH = 0.05, H0 = 10, TETTO = 1000;   // TETTO: triangoli al massimo per luogo; chi ne ha di più perde i pezzi più minuti
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, cl = (h) => [lin(h >> 16 & 255), lin(h >> 8 & 255), lin(h & 255)], out = (v) => { v = Math.min(1, Math.max(0, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); };
const buf = fs.readFileSync(path.join(root, 'data/lontano.bin')); globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) });
const F = await leggiLontano('x'), S0 = F.S, W = apri(), meta = W.meta, lont = new Map(); { let v = 0, t = 0; S0.bid.forEach((id, q) => { lont.set(id, [q, v, t]); v += S0.bn[q * 8 + 3]; t += S0.bn[q * 8 + 4]; }); }
const TAV = new Map(), tinta = (c) => { const h = c.map((v) => Math.round(out(v) / 6) * 6).reduce((a, v) => a * 256 + Math.min(255, v), 0); if (!TAV.has(h)) TAV.set(h, TAV.size); return TAV.get(h); };
const V = [], I = [], J = []; let tri0 = 0;
// S di js/luoghi.js, ma i triangoli finiscono in T = [x, y, z ×3, colore]
const attrezzi = (T) => {
  const tri = (a, b, c, col) => { tri0++; const l = [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]), Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])], m = Math.max(...l), p = (l[0] + l[1] + l[2]) / 2, A = Math.sqrt(Math.max(0, p * (p - l[0]) * (p - l[1]) * (p - l[2]))); if (m < MIN || 2 * A / m < FINE) return; T.push([a, b, c, col, Math.min(m / MIN, 2 * A / m / FINE)]); };
  const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
  const prism = (ax, az, bx, bz, hw, y0a, y1a, y0b, y1b, col, top, cA, cB) => { const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * hw, nz = (bx - ax) / L * hw, P = (x, z, s, y) => [x + nx * s, y, z + nz * s], A = (s, y) => P(ax, az, s, y), B = (s, y) => P(bx, bz, s, y); quad(A(1, y0a), B(1, y0b), B(1, y1b), A(1, y1a), col); quad(B(-1, y0b), A(-1, y0a), A(-1, y1a), B(-1, y1b), col); quad(A(1, y1a), B(1, y1b), B(-1, y1b), A(-1, y1a), top || col); if (cA) quad(A(-1, y0a), A(1, y0a), A(1, y1a), A(-1, y1a), col); if (cB) quad(B(1, y0b), B(-1, y0b), B(-1, y1b), B(1, y1b), col); };
  return { tri, quad, prism, post: (x, z, s, y0, y1, col) => prism(x - s, z, x + s, z, s, y0, y1, y0, y1, col, col, true, true), ground: (x, z) => W.world.groundAt(x, z), lin: cl, trama() { } };
};
const muri = (S, r, y0, y1, c) => { const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; S.quad([r[i * 2], y0, r[i * 2 + 1]], [r[j * 2], y0, r[j * 2 + 1]], [r[j * 2], y1, r[j * 2 + 1]], [r[i * 2], y1, r[i * 2 + 1]], c); } };
const piano = (S, r, y, c) => { const P = []; for (let i = 0; i < r.length; i += 2) P.push(new THREE.Vector2(r[i], r[i + 1])); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(P, [])) S.tri([P[a].x, y, P[a].y], [P[b].x, y, P[b].y], [P[d].x, y, P[d].y], c); };
function parte(T, x, z, y, rif) {   // triangoli -> vertici compatti, con le quote contate da «y»; al gioco il posto si appoggia sul suo terreno
  if (!T.length) return null; const m = new Map(), v0 = V.length / 4, i0 = I.length; for (const [a, b, c, col] of T) { const k = tinta(col), t = [a, b, c].map((p) => { const q = [Math.round((p[0] - meta.x0) / QX), Math.round((p[2] - meta.z0) / QX), Math.max(0, Math.round((p[1] - y + H0) / QH)), k], s = q.join(); if (!m.has(s)) { m.set(s, m.size); V.push(...q); } return m.get(s); }); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) I.push(...t); }
  return [Math.round(x), Math.round(z), v0, m.size, i0, I.length - i0, ...(rif ? [1] : [])];
}
const riq = new Map(); for (const [i, j] of meta.tiles) { let d; try { d = W.J(`t/${i}_${j}.json`); } catch { continue; } for (const b of d.b || []) for (const L of LUOGHI) if (L.ids.some((q) => b.id === q || String(b.id).startsWith(q + '_'))) { if (!riq.has(L)) riq.set(L, []); riq.get(L).push([d, b]); } }
for (const L of LUOGHI) {
  const bs = riq.get(L) || [], part = [], ids = [], parti = []; let sx = 0, sz = 0, n = 0; if (!bs.length) console.warn('nessun palazzo per', L.n);
  for (const [d, b] of bs) {
    W.attorno(b.r[0], b.r[1], 1); const T = [], S = attrezzi(T), senza = senzaDi(b), col = cl(b.c ?? 0xc8c0b4); ids.push(impronta(b.id)); for (let i = 0; i < b.r.length; i += 2) { sx += b.r[i]; sz += b.r[i + 1]; n++; }
    if (senza !== 'tutto') muri(S, b.r, b.y0 - 2, typeof senza === 'number' ? b.y0 + senza : b.y1, col); for (const q of corpiDi(b) || []) { const r = Array.isArray(q.r[0]) ? q.r.flat() : q.r; muri(S, r, q.y0, q.y1, cl(q.c ?? b.c)); piano(S, r, q.y1, cl(q.rc ?? b.rc ?? 0x9a9488)); }
    const l = lont.get(impronta(b.id)); if (senza === undefined && l) { const [q, v, t] = l, f = q * 6, x0 = S0.bf[f], z0 = S0.bf[f + 1], w = S0.bf[f + 2], y1 = S0.bf[f + 4], P = (i) => { const c = (v + i) * 3; return [x0 + S0.rv[c] / 255 * w, y1 - 0.1 + S0.rv[c + 1] / 20, z0 + S0.rv[c + 2] / 255 * w]; }, c = b.rc !== undefined ? cl(b.rc) : [0, 1, 2].map((k) => { const u = S0.bc[q * 4 + 3]; return lin(u >> (16 - 8 * k) & 255); }); for (let i = t; i < t + S0.bn[q * 8 + 4]; i++) S.tri(P(S0.ri[i * 3]), P(S0.ri[i * 3 + 1]), P(S0.ri[i * 3 + 2]), c); }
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
  { const g = part.flatMap((q) => q[0].map((t) => t[4])).sort((a, b) => b - a); if (g.length > TETTO) for (const q of part) q[0] = q[0].filter((t) => t[4] > g[TETTO]); }
  for (const q of part) { const r = parte(...q); if (r) parti.push(r); }
  J.push({ n: L.n, x: p[0], z: p[1], ids, parti }); console.log(L.n.padEnd(28), bs.length, 'palazzi', parti.reduce((a, q) => a + q[5] / 3, 0), 'triangoli');
}
const vb = Buffer.from(new Uint16Array(V).buffer), ib = Buffer.from(new Uint16Array(I).buffer), bin = Buffer.concat([vb, ib]), js = JSON.stringify({ q: [QX, QH, H0], nv: V.length / 4, ni: I.length, colori: [...TAV.keys()], luoghi: J }) + '\n', A = path.join(root, 'data/mappa3d_luoghi.bin'), B = path.join(root, 'data/mappa3d_luoghi.json');
if (process.argv.includes('--prova')) { const ok = fs.readFileSync(A).equals(bin) && fs.readFileSync(B, 'utf8') === js; console.log(ok ? 'luoghi della mappa 3D aggiornati' : 'luoghi della mappa 3D DA RIFARE: node tools/mappa3d_luoghi.mjs'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(A, bin); fs.writeFileSync(B, js); console.log('triangoli veri', tri0, '-> tenuti', I.length / 3, 'vertici', V.length / 4, 'peso', bin.length + js.length); void Mappa3D;
process.exit(0);
