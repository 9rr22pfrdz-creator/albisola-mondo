// Controllo delle traiettorie del traffico (gt72): tutte le svolte della rete, prese come le fa chi guida (i tratti corti fra due incroci si scavalcano
// con una curva sola: js/corsie.js, tre). Nessuna deve fare un ricciolo su se stessa, e chi svolta non deve passare sopra a chi aspetta alla linea della via.
//   node tools/svolte.mjs [--js cartella/js] [--top 12]        esce con errore se si supera uno dei limiti in fondo
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const JS = path.resolve(arg('js', path.join(ROOT, 'js'))), TOP = +arg('top', 12); await import('./mondo_nodo.mjs');
const v = (readFileSync(path.join(JS, 'traffic.js'), 'utf8').match(/bodies\.js(\?v=\w+)/) || [])[1] || '', mod = (f) => import(pathToFileURL(path.join(JS, f)).href + v), { Net } = await mod('traffic.js'), { contact } = await mod('bodies.js');
const J = JSON.parse(readFileSync(path.join(ROOT, 'data/net.json'))), net = new Net(J), N = net.nodes, o = {}, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), nome = (A) => J.names[A.name] || 'r' + A.rank, auto = (x, z, yaw) => ({ x, z, y: 0, yaw, L: 4.3, W: 1.75 });

let scomode = 0; const forzate = [], uscite = (A, X) => { let n = 0; for (const B of N[A.b].out) if (B !== A.rev && !net.scomoda(X, A, B)) n++; return n; };   // le giravolte che non si fanno, se c'è un'altra strada
// --- giri: quanto gira la curva contro quanto serve, e il raggio più stretto
const giri = [], prova = (Q, k, serve) => { if (Q.C && Q.C.scomoda) { scomode++; if (uscite(Q.M ? Q.M : Q.A, Q.M ? Q.A : null) < 1) forzate.push(k); else return; }
  const P = []; if (Q.C) for (let i = 0; i < Q.C.n; i++) P.push([Q.C.X[i], Q.C.Z[i]]); else for (let u = 0; u <= Q.len; u += 0.8) { net.tpos(Q, u, 0, o); P.push([o.x, o.z]); } let tot = 0, km = 0;
  for (let i = 1; i < P.length - 1; i++) { const ax = P[i][0] - P[i - 1][0], az = P[i][1] - P[i - 1][1], bx = P[i + 1][0] - P[i][0], bz = P[i + 1][1] - P[i][1], a = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)); tot += a; km = Math.max(km, a * 2 / (Math.hypot(ax, az) + Math.hypot(bx, bz) || 1)); }
  const n = N[Q.A.b]; giri.push({ k, x: Math.round(n.x), z: Math.round(n.z), n: nome(Q.A), serve: serve * 57.3, tot: tot * 57.3, r: 1 / Math.max(km, 1e-3) });
}, dir = (A, B) => Math.abs(ang(Math.atan2(B.sx, B.sz) - Math.atan2(A.ex, A.ez))), tre = (A, M, B) => (net.tre && M.corto ? net.tre(A, M, B) : null);
let nK = 0; for (const A of net.arcs) if (A.rank >= 5) for (const B of N[A.b].out) {
  if (B === A.rev || A.ex * B.sx + A.ez * B.sz < -0.75) continue; let sola = false;   // (sola: c'è almeno un modo di fare questa svolta da sola)
  if (net.tre && (B.corto || A.corto)) { if (B.corto) { for (const C of N[B.b].out) if (C !== B.rev && B.ex * C.sx + B.ez * C.sz > -0.75) { const K = tre(A, B, C); if (K) { nK++; prova(K, A.id + '>' + B.id + '>' + C.id, Math.abs(dir(A, B)) + dir(B, C) > 3.1 ? 3.1 : dir(A, B) + dir(B, C)); } else sola = true; } } else for (const X of N[A.a].inn) if (X !== A.rev && !tre(X, A, B)) sola = true; } else sola = true;
  if (sola) prova(net.turn(A, B), A.id + '>' + B.id, dir(A, B));
}
giri.sort((a, b) => b.tot - b.serve - a.tot + a.serve); const ricci = giri.filter((q) => q.tot - q.serve > 90).length, spigoli = giri.filter((q) => q.r < 2.2).length;
console.log(`curve ${giri.length} (${nK} a cavallo di un tratto corto): fanno un ricciolo (oltre 90 gradi più del necessario) ${ricci}, oltre 60 gradi ${giri.filter((q) => q.tot - q.serve > 60).length}, raggio sotto 2,2 m ${spigoli}\nsvolte in cui non ci si gira (si passa altrove) ${scomode}, senza altra uscita ${forzate.length}`);
for (const r of giri.slice(0, TOP)) console.log(`   ${r.k} ${r.x},${r.z} ${r.n}: serve ${r.serve.toFixed(0)} gira ${r.tot.toFixed(0)}, raggio ${r.r.toFixed(1)}`);

// --- chi aspetta alla linea sta sulla strada di chi svolta nella sua via?
const toc = []; if (net.linea) for (const A of net.arcs) {
  if (A.rank < 5 || !A.rev || A.f & 1) continue; const n = N[A.b]; if (!n.junc) continue; const ln = net.linea(A), s = A.L - A.c1 - ln - 2.65; if (s < A.c0) continue; net.corsia(A, s, A.ld || 0, o); const W = auto(o.x, o.z, Math.atan2(o.tx, o.tz));
  for (const X of n.inn) { if (X === A || X.rank < 5 || net.scomoda && net.scomoda(null, X, A.rev) && uscite(X, null) > 0) continue; const P = net.orma(net.turn(X, A.rev)); let p = 0; for (let i = 0; i < P.length; i += 4) { const K = contact(W, auto(P[i], P[i + 1], Math.atan2(P[i + 2], P[i + 3]))); if (K && K.pen > p) p = K.pen; } if (p > 0.05) toc.push({ k: X.id + '>' + A.rev.id + ' contro ' + A.id, x: Math.round(n.x), z: Math.round(n.z), n: nome(A), hw: A.hw, p, ln }); }
}
toc.sort((a, b) => b.p - a.p); const t30 = toc.filter((q) => q.p > 0.3).length; console.log(`svolte che toccano chi aspetta alla linea: ${toc.length}, oltre 30 cm ${t30}, oltre 80 cm ${toc.filter((q) => q.p > 0.8).length}`);
for (const r of toc.slice(0, TOP)) console.log(`   ${r.k} ${r.x},${r.z} ${r.n}, larga ${(r.hw * 2).toFixed(1)}: ${r.p.toFixed(2)} m, linea arretrata di ${r.ln}`);
{ const { destre } = await import('./immissioni.mjs'), D = destre(net).sort((a, b) => a.m - b.m), q = (k) => D[Math.min(D.length - 1, Math.floor(k * D.length))].m.toFixed(2); console.log(`svolte a destra in una strada a doppio senso: ${D.length}; lo spigolo passa la mezzeria di (m) mediana ${q(0.5)}, 90 su 100 ${q(0.9)}, peggiore ${q(1)}; oltre 30 cm ${D.filter((x) => x.m > 0.3).length}, oltre 80 cm ${D.filter((x) => x.m > 0.8).length}`); }
const ko = ricci > 0 || t30 > 29; console.log(ko ? 'NON VA' : 'a posto'); process.exit(ko ? 1 : 0);
