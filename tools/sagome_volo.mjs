// Sagome solide dei velivoli (gt71): dai modelli disegnati (js/aerei.js) a pochi solidi convessi, che js/contatto.js fa urtare contro le
// facce vere del mondo. Si taglia il modello dove il guscio convesso si stacca di più dalla forma, e di ogni pezzo si tengono solo i vertici
// che servono: stanno tutti sul modello, quindi il solido non sporge mai da quello che si vede oltre lo scarto stampato qui.
//   node tools/sagome_volo.mjs          scrive js/sagome.js      node tools/sagome_volo.mjs --prova     misura soltanto
import fs from 'node:fs';
import path from 'node:path';
import { root, THREE } from './mondo_nodo.mjs';
import { pathToFileURL } from 'node:url';
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], js = (f) => import(pathToFileURL(path.join(root, 'js', f)).href + VER);
const { airWarm } = await js('aerei.js'), { VOLO } = await js('volo.js');
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
let seme = 7; const rnd = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647 - 0.5; };
// guscio convesso, un punto alla volta. Rende { F: facce [a, b, c, n, d], V: volume, più un po' di superficie: conta anche i vuoti fra lamine sottili } sugli indici dati
export function guscio(P0) {
  const P = P0.map((p) => [p[0] + rnd() * 6e-4, p[1] + rnd() * 6e-4, p[2] + rnd() * 6e-4]), n = P.length; if (n < 4) return null;
  let a = 0, b = 0, c = -1, d = -1, m = -1; for (let i = 1; i < n; i++) if (P[i][0] + P[i][2] * 0.3 < P[a][0] + P[a][2] * 0.3) a = i;
  for (let i = 0; i < n; i++) { const q = sub(P[i], P[a]), l = dot(q, q); if (l > m) { m = l; b = i; } } m = -1; const ab = sub(P[b], P[a]);
  for (let i = 0; i < n; i++) { const q = cross(ab, sub(P[i], P[a])), l = dot(q, q); if (l > m) { m = l; c = i; } } m = -1; const N = cross(ab, sub(P[c], P[a]));
  for (let i = 0; i < n; i++) { const l = Math.abs(dot(N, sub(P[i], P[a]))); if (l > m) { m = l; d = i; } } if (m < 1e-12) return null;
  const O = [0, 1, 2].map((k) => (P[a][k] + P[b][k] + P[c][k] + P[d][k]) / 4), fa = (i, j, k) => { let q = cross(sub(P[j], P[i]), sub(P[k], P[i])); const l = Math.hypot(...q) || 1; q = q.map((e) => e / l); let w = dot(q, P[i]); if (dot(q, O) > w) return [i, k, j, q.map((e) => -e), -w]; return [i, j, k, q, w]; };
  let F = [fa(a, b, c), fa(a, b, d), fa(a, c, d), fa(b, c, d)];
  for (let i = 0; i < n; i++) { if (i === a || i === b || i === c || i === d) continue; const p = P[i], vis = F.filter((f) => dot(f[3], p) > f[4] + 1e-7); if (!vis.length) continue; const E = new Map(); for (const f of vis) for (const [u, v] of [[f[0], f[1]], [f[1], f[2]], [f[2], f[0]]]) { const k = v + '_' + u; if (E.has(k)) E.delete(k); else E.set(u + '_' + v, [u, v]); }
    const S = new Set(vis); F = F.filter((f) => !S.has(f)); for (const [u, v] of E.values()) F.push(fa(u, v, i)); }
  let V = 0; for (const f of F) { const q = Math.hypot(...cross(sub(P[f[1]], P[f[0]]), sub(P[f[2]], P[f[0]]))); V += dot(f[3], sub(P[f[0]], O)) * q / 6 + q * 0.01; } return { F, V };
}
const DIR = []; for (let i = 0; i < 90; i++) { const y = 1 - 2 * (i + 0.5) / 90, r = Math.sqrt(1 - y * y), t = i * 2.39996; DIR.push([Math.cos(t) * r, y, Math.sin(t) * r]); } for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const q = [0, 0, 0]; q[k] = s; DIR.push(q); }
const estremi = (P) => { const S = new Set(); for (const d of DIR) { let b = -1e9, j = 0; for (let i = 0; i < P.length; i++) { const v = P[i][0] * d[0] + P[i][1] * d[1] + P[i][2] * d[2]; if (v > b) { b = v; j = i; } } S.add(j); } return [...S].map((i) => P[i]); };
const vol = (C) => { const P = C.flat(); if (P.length < 4) return 0; const g = guscio(estremi(P)); return g ? g.V : 0; };
const taglia = (poly, k, q, s) => { const R = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = (a[k] - q) * s, db = (b[k] - q) * s; if (da >= 0) R.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); R.push([0, 1, 2].map((e) => (e === k ? q : a[e] + (b[e] - a[e]) * t))); } } return R.length > 2 ? R : null; };
const dividi = (C, k, q) => [C.map((p) => taglia(p, k, q, 1)).filter(Boolean), C.map((p) => taglia(p, k, q, -1)).filter(Boolean)];
const scatola = (C) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of C) for (const v of p) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], v[k]); b[k + 3] = Math.max(b[k + 3], v[k]); } return b; };
function migliore(C, V) { const b = scatola(C); let best = null; for (let k = 0; k < 3; k++) { const L = b[k + 3] - b[k]; if (L < 0.12) continue; const n = Math.min(14, Math.max(3, Math.round(L / 0.12))); for (let i = 1; i < n; i++) { const q = b[k] + L * i / n, [A, B] = dividi(C, k, q); if (!A.length || !B.length) continue; const va = vol(A), vb = vol(B), g = V - va - vb; if (!best || g > best.g) best = { g, A, B, va, vb }; } } return best; }
// di un pezzo i vertici che bastano: si parte dagli estremi e si aggiunge quello che resta più fuori, finché lo scarto è sotto tol
function scegli(C, tol, max) { let P = C.flat(); const M = new Map(); for (const p of P) M.set(p.map((v) => Math.round(v * 200)).join(), p); P = [...M.values()]; const S = []; for (const d of DIR.slice(-6)) { let b = -1e9, j = null; for (const p of P) { const v = dot(p, d); if (v > b) { b = v; j = p; } } if (!S.includes(j)) S.push(j); }
  let e = 0; for (;;) { const g = S.length > 3 && guscio(S); let m = 0, w = null; if (!g) { for (const p of P) { if (S.includes(p)) continue; const d = Math.min(...S.map((q) => Math.hypot(...sub(p, q)))); if (d > m) { m = d; w = p; } } } else for (const p of P) { let d = -1e9; for (const f of g.F) d = Math.max(d, dot(f[3], p) - f[4]); if (d > m) { m = d; w = p; } } e = g ? m : 9; if (!w || (g && (m < tol || S.length >= max))) break; S.push(w); } return { S, e }; }
const disco = (C, r, asse, n = 14) => Array.from({ length: n * 2 }, (_, i) => { const a = (i >> 1) / n * 2 * Math.PI, u = Math.cos(a) * r, v = Math.sin(a) * r, h = (i & 1) ? 0.03 : -0.03; return asse === 'y' ? [C[0] + u, C[1] + h, C[2] + v] : asse === 'x' ? [C[0] + h, C[1] + u, C[2] + v] : [C[0] + u, C[1] + v, C[2] + h]; });
const tris = (g, o = [0, 0, 0]) => { const p = g.attributes.position, I = g.index, n = I ? I.count : p.count, L = []; for (let i = 0; i < n; i += 3) L.push([0, 1, 2].map((e) => { const q = I ? I.getX(i + e) : i + e; return [p.getX(q) + o[0], p.getY(q) + o[1], p.getZ(q) + o[2]]; })); return L; };
// quanto la sagoma sta fuori dal modello: punti delle sue facce, distanza dal triangolo disegnato più vicino (dentro il modello non conta)
const dTri = (p, [a, b, c]) => { const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); const D = (q) => Math.hypot(...sub(p, q)); if (d1 <= 0 && d2 <= 0) return D(a); const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return D(b); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return D([a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v]); } const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return D(c); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return D([a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w]); } const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return D([0, 1, 2].map((e) => b[e] + (c[e] - b[e]) * w)); } const k = 1 / (va + vb + vc); return D([0, 1, 2].map((e) => a[e] + ab[e] * vb * k + ac[e] * vc * k)); };
// quanto un punto è avvolto dal modello (angoli solidi): oltre mezzo giro è dentro
const giro = (p, T) => { let w = 0; for (const [t] of T) { const a = sub(t[0], p), b = sub(t[1], p), c = sub(t[2], p), A = Math.hypot(...a), B = Math.hypot(...b), C = Math.hypot(...c); w += Math.atan2(dot(a, cross(b, c)), A * B * C + dot(a, b) * C + dot(b, c) * A + dot(c, a) * B); } return Math.abs(w) / (2 * Math.PI); };
const OUT = {}, prova = process.argv.includes('--prova'), solo = process.argv.find((a) => a.startsWith('k='));
for (const [k, P] of Object.entries(VOLO)) {
  if (solo && solo !== 'k=' + k) continue; const D = airWarm('a_' + k)[1](), T = tris(D.body), parti = [];
  for (const q of D.list) {
    if (q.r) { const asse = q.n === 'rotore' ? 'y' : q.n === 'codaR' ? 'x' : 'z', t = tris(q.geo, q.pos).filter((e) => e.every((v) => { const d = sub(v, q.pos); return (asse === 'z' ? Math.hypot(d[0], d[1]) : asse === 'y' ? Math.hypot(d[0], d[2]) : Math.hypot(d[1], d[2])) < q.r * 0.3; })); if (asse === 'z') T.push(...t); parti.push(['rotore', 'codaR'].includes(q.n) ? [q.n === 'rotore' ? 'rotore' : 'coda', disco(q.pos, q.r, asse)] : ['elica', disco(q.pos, q.r, asse, 12)]); continue; }
    if (q.su) { if (!q.anf) parti.push(['carrello', scegli([...tris(q.geo, q.pos)], 0.04, 14).S]); continue; }   // si ritrae (le ruotine dell'anfibio stanno coi galleggianti)
    T.push(...tris(q.geo, q.pos));
  }
  // la parte di sotto fissa (ruote, pattini, galleggianti) sta da sé: tocca terra e tetti di suo
  const b0 = scatola(T), TT = T.map((t) => [t, scatola([t])]); let L = [{ C: T, v: vol(T) }]; const MAXP = 80;
  const misura = (S, out) => { const g = guscio(S); let m = 0; if (g) for (const f of g.F) { const [a, b, c] = [S[f[0]], S[f[1]], S[f[2]]], n = Math.max(1, Math.min(5, Math.round(Math.max(Math.hypot(...sub(b, a)), Math.hypot(...sub(c, a))) / 0.4))); for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const p = [0, 1, 2].map((e) => a[e] + (b[e] - a[e]) * i / n + (c[e] - a[e]) * j / n); let d = 1e9; for (const [t, bb] of TT) { if (p[0] < bb[0] - d || p[0] > bb[3] + d || p[1] < bb[1] - d || p[1] > bb[4] + d || p[2] < bb[2] - d || p[2] > bb[5] + d) continue; d = Math.min(d, dTri(p, t)); } if (out ? d < 0.03 || giro(p, TT) < 0.4 : d > m && giro(p, TT) < 0.4) { if (d > m) m = d; if (out) out.push([d, p]); } } } return m; };
  while (L.length < MAXP) { for (const c of L) if (c.e === undefined) c.e = misura(estremi(c.C.flat())); L.sort((a, b) => b.e - a.e); const c = L[0]; if (c.e < (L.length < 45 ? 0.05 : 0.085)) break; const m = migliore(c.C, c.v); if (!m) { c.e = 0; continue; } L.splice(0, 1, { C: m.A, v: m.va }, { C: m.B, v: m.vb }); }
  let eMax = 0; for (const c of L) { const { S, e } = scegli(c.C, 0.02, 26); eMax = Math.max(eMax, e); const b = scatola([S]), cx = (b[0] + b[3]) / 2, cz = (b[2] + b[5]) / 2; parti.push([b[1] < 0.35 && b[4] < (P.float ? 1.15 : 1.0) ? 'ruote' : Math.abs(cx) > Math.max(0.9, P.span * 0.1) && !P.heli ? 'ala' : cz < -P.len * 0.28 ? 'coda' : cz > P.len * 0.22 ? 'muso' : 'corpo', S]); }
  // misura: scarto della sagoma dal modello
  const sc = []; for (const [n, S] of parti) if (!['elica', 'rotore', 'carrello'].includes(n) && S.length !== 28) { const o = []; misura(S, o); for (const q of o) sc.push([q[0], n, q[1]]); }
  sc.sort((a, b) => a[0] - b[0]);
  console.log(k.padEnd(10), 'pezzi', parti.length, 'vertici', parti.reduce((a, p) => a + p[1].length, 0), 'box', b0.map((v) => v.toFixed(2)).join(' '), 'tolti al modello max', eMax.toFixed(3), 'faccia-modello p50', sc[sc.length >> 1][0].toFixed(3), 'p95', sc[sc.length * 0.95 | 0][0].toFixed(3), 'max', sc[sc.length - 1][0].toFixed(3), sc[sc.length - 1][1], sc[sc.length - 1][2].map((v) => v.toFixed(1)).join(','));
  if (solo) for (const [n, S] of parti) console.log('  ', n, S.length, scatola([S]).map((v) => v.toFixed(2)).join(' '));
  OUT[k] = parti;
}
if (!prova && !solo) {
  const f = (v) => String(Math.round(v * 100)); let s = '// Sagome solide dei velivoli (gt71), fatte da tools/sagome_volo.mjs coi modelli di js/aerei.js: non si toccano a mano, si rifanno.\n// Ogni pezzo: nome, poi i vertici [a sinistra, su, avanti] in centimetri.\nexport const SAGOME = {\n';
  for (const k in OUT) s += '  ' + k + ': [' + OUT[k].map(([n, S]) => `['${n}', [${S.map((p) => p.map(f).join(',')).join(',')}]]`).join(',\n    ') + '],\n'; fs.writeFileSync(path.join(root, 'js/sagome.js'), s + '};\n'); console.log('scritto js/sagome.js', s.length);
}
