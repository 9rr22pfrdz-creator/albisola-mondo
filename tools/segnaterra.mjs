// Segni a terra di stop e dare precedenza dove mancano (gt101): la stessa regola con cui guida il traffico (js/traffic.js, cartelli) dice chi aspetta a ogni
// incrocio; qui, dove sull'asfalto non c'è già niente, si dispongono la riga e la scritta o la fila di triangoli, nella corsia di chi arriva. Dove invece un
// segno c'è già (preso dalle foto aeree o dalle riprese) è lui che comanda: il suo tipo finisce in data/net.json, così chi guida rispetta quello che si vede.
//   node tools/segnaterra.mjs [--prova]        scrive data/cartelli.json (per riquadro: sg segni, dec righe, via righe da togliere) e i cartelli in data/net.json
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PROVA = process.argv.includes('--prova'); await import('./mondo_nodo.mjs');
const v = (readFileSync(path.join(ROOT, 'js/traffic.js'), 'utf8').match(/bodies\.js(\?v=\w+)/) || [])[1] || '', { Net } = await import(pathToFileURL(path.join(ROOT, 'js/traffic.js')).href + v);
const NET = path.join(ROOT, 'data/net.json'), meta = JSON.parse(readFileSync(path.join(ROOT, 'data/meta.json'))), RB = 1, r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
// --- quello che c'è già dipinto
const segni = [], righe = [], strisce = [], TI = new Map(), LATO = meta.tile || meta.TILE || 250;
for (const f of readdirSync(path.join(ROOT, 'data/t'))) { if (!f.endsWith('.json')) continue; const d = JSON.parse(readFileSync(path.join(ROOT, 'data/t', f))), k = f.slice(0, -5); TI.set(k, [d.ox, d.oz]); const s = d.su || {}, p = d.pv || {}, no = p.no || {};
  const senza = (L, I) => (L || []).filter((_, i) => !(I || []).includes(i));
  for (const q of senza(s.sg, no.sg).concat(p.sg || [])) if (q[0] === 'STOP' || q[0] === 'TRI') segni.push({ k: q[0], x: q[1], z: q[2], a: q[3] });
  const base = (d.dec || []).map((q, i) => [q, i]).filter(([, i]) => !((s.no || {}).dec || []).includes(i) && !(no.dec || []).includes(i)).map(([q]) => [q, 1]);
  for (const q of senza(s.dec, no.sdec).concat(p.dec || [])) { const P = q[5]; if (q[0] || P.length !== 8 || Math.hypot(P[0] - P[6], P[1] - P[7]) > 0.05) continue;   // triangoli disegnati a tratti nelle zone riprese: la base è il lato corto, la punta guarda chi arriva
    const V = [[P[0], P[1]], [P[2], P[3]], [P[4], P[5]]], l = [0, 1, 2].map((i) => Math.hypot(V[(i + 1) % 3][0] - V[(i + 2) % 3][0], V[(i + 1) % 3][1] - V[(i + 2) % 3][1])); if (Math.max(...l) > 1.2 || Math.max(...l) < 0.35) continue; const i = l.indexOf(Math.min(...l)), b = V[(i + 1) % 3], c = V[(i + 2) % 3];
    segni.push({ k: 'TRI', x: (V[0][0] + V[1][0] + V[2][0]) / 3, z: (V[0][1] + V[1][1] + V[2][1]) / 3, a: Math.atan2((b[0] + c[0]) / 2 - V[i][0], (b[1] + c[1]) / 2 - V[i][1]) }); }
  for (const [q, b] of base.concat(senza(s.dec, no.sdec).concat(p.dec || []).map((q) => [q, 0]))) if (q[0] === 0 && q[1] >= 0.35 && q[5].length === 4) { const P = q[5]; righe.push({ x: (P[0] + P[2]) / 2, z: (P[1] + P[3]) / 2, a: Math.atan2(P[2] - P[0], P[3] - P[1]), l: Math.hypot(P[2] - P[0], P[3] - P[1]), vec: b && q[1] === 0.4 && q[2] === 0.5 && q[3] === 0.3 ? [P[0], P[1]] : null, k }); }
  for (const z of senza(d.zeb, no.zeb).concat(p.z || [])) { const q = z[4]; if (!q) { strisce.push({ x: z[0], z: z[1], a: z[2], w: z[3], r: 3 }); continue; } const mx = (q[0] + q[2] + q[4] + q[6]) / 4, mz = (q[1] + q[3] + q[5] + q[7]) / 4, ux = (q[6] + q[4] - q[0] - q[2]) / 2, uz = (q[7] + q[5] - q[1] - q[3]) / 2; strisce.push({ x: mx, z: mz, a: Math.atan2(ux, uz), w: (Math.hypot(q[2] - q[0], q[3] - q[1]) + Math.hypot(q[4] - q[6], q[5] - q[7])) / 2, r: Math.hypot(ux, uz) }); } }
const par = (a, b) => Math.abs(Math.cos(a - b)), o = {};
// --- primo giro: i segni visti dall'alto o dalle riprese diventano cartelli della rete
const J = JSON.parse(readFileSync(NET)); delete J.dip; let net = new Net(J), nuovi = 0;
const davanti = (A, K, lung = 12, largo = 0.4) => { const L = []; for (const q of K) { net.pos(A, A.L, 0, o); if (Math.abs(q.x - o.x) + Math.abs(q.z - o.z) > 30) continue; let b = null; for (let s = Math.max(0, A.L - A.c1 - lung); s <= A.L; s += 0.4) { net.pos(A, s, 0, o); const dx = q.x - o.x, dz = q.z - o.z, al = dx * o.tx + dz * o.tz, la = dz * o.tx - dx * o.tz; if (Math.abs(al) < 0.3) { b = { s, la, a: Math.atan2(o.tx, o.tz) }; break; } } if (b && b.la > (A.ow ? -A.hw : -largo) && b.la < A.hw + 0.6) L.push({ q, ...b }); } return L; };
const arriva = net.arcs.filter((A) => { const n = net.nodes[A.b]; return n.junc && !(A.f & RB) && !n.sig && n.out.some((B) => B !== A.rev); });
for (const A of arriva) { if (A.yt && !A.finto || net.nodes[A.b].rb || A.L < 6) continue; const D = davanti(A, segni).filter((e) => Math.cos(e.q.a - e.a) > 0.7); if (!D.length) continue;
  const t = D.some((e) => e.q.k === 'STOP') ? 2 : 3, E = J.edges[A.e], s = Math.max(0.5, A.L - 4); nuovi++; E[10].push(Math.round((A.fw ? s : A.L - s) * 10) / 10, t, A.fw ? 1 : -1); }
if (nuovi) net = new Net(J);
J.dip = [];
// --- secondo giro: dove non c'è niente si dipinge
const T = {}, conta = { stop: 0, prec: 0, gia: 0, cambiate: 0, strette: 0, rotonde: 0, corte: 0, strisce: 0, spostate: 0 }, casella = (x, z) => Math.floor((x - meta.x0) / LATO) + '_' + Math.floor((z - meta.z0) / LATO), di = (x, z) => { const k = casella(x, z); return TI.has(k) ? T[k] || (T[k] = { sg: [], dec: [], via: [] }) : null; };
for (const A of net.arcs) { const n = net.nodes[A.b]; if (!n.junc || A.f & (RB | 2 | 8 | 64) || n.sig || A.corto || A.rank < 5 || A.toll) continue; const ring = n.out.some((B) => B.f & RB); if (!A.yt && !ring) continue;
  if (A.hw < 1.5) { conta.strette++; continue; } if (A.L < 9) { conta.corte++; continue; }
  const stop = A.yt === 2, S = davanti(A, segni, 14), R = davanti(A, righe, 8, A.hw).filter((e) => par(e.a, e.q.a) < 0.45 && e.q.l > 1.2 && (A.ow || e.la > 0)); if (S.length || R.some((e) => !e.q.vec)) { conta.gia++; continue; }
  const da = A.ow ? -A.hw + 0.3 : 0.12, a = A.hw - 0.3, me = (da + a) / 2, la = a - da; if (la < 1.1) { conta.strette++; continue; }
  // la riga sta prima delle strisce pedonali, e la scritta non ci finisce sopra
  let s = A.L - A.c1 - (ring ? 0.3 : net.linea(A)) + 0.1; const s0 = s, sopra = (s) => { for (let q = s - (stop ? 2.9 : 0.5); q <= s + 0.45; q += 0.4) for (const l of [da, me, a]) { net.pos(A, q, l, o); for (const z of strisce) { const dx = o.x - z.x, dz = o.z - z.z; if (Math.abs(dx) + Math.abs(dz) > 20) continue; const c = Math.cos(z.a), n = Math.sin(z.a); if (Math.abs(dx * n + dz * c) < z.r / 2 && Math.abs(dz * n - dx * c) < z.w / 2) return true; } } return false; };
  while (s > 4 && s0 - s < 8 && sopra(s)) s -= 0.25; if (sopra(s)) { conta.strisce++; continue; } const dip = s0 - s;
  net.pos(A, s, me, o); if (segni.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < 6 && Math.cos(q.a - Math.atan2(o.tx, o.tz)) > 0.3)) { conta.gia++; continue; }
  if (dip > 1) { conta.spostate++; J.dip.push([A.e * 2 + (A.fw ? 1 : 0), Math.round((net.linea(A) + dip) * 10) / 10]); }   // chi guida si ferma sulla riga che si vede
  if (s < 4) { conta.corte++; continue; }
  for (const e of R) { const Q = di(e.q.x, e.q.z); if (Q) { Q.via.push(e.q.vec); conta.cambiate++; } }
  const P = (q, l) => { net.pos(A, q, l, o); return [r2(o.x), r2(o.z), r3(Math.atan2(o.tx, o.tz))]; }, c = P(s, me), Q = di(c[0], c[1]); if (!Q) continue;
  if (stop) { const a0 = P(s, da), a1 = P(s, a), t = P(s - 2, me), w = Math.min(2.1, la - 0.25); Q.dec.push([0, 0.45, 0, 0, 0, [a0[0], a0[1], a1[0], a1[1]], 0]); if (s > 5 && w > 1) Q.sg.push(['STOP', t[0], t[1], t[2], r2(w), 1.6]); conta.stop++; }
  else { const k = Math.max(2, Math.round(la / 0.8)); for (let i = 0; i < k; i++) { const t = P(s, da + (i + 0.5) * la / k); Q.sg.push(['TRI', t[0], t[1], t[2], 0.5, 0.7]); } conta.prec++; if (ring) conta.rotonde++; } }
console.log('segni già dipinti', segni.length, 'righe larghe', righe.length, '| cartelli nuovi nella rete da segni visti', nuovi); console.log(conta, 'riquadri', Object.keys(T).length);
if (!PROVA) { writeFileSync(path.join(ROOT, 'data/cartelli.json'), JSON.stringify(T)); writeFileSync(NET, JSON.stringify(J)); }
