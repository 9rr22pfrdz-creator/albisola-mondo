// Shader a sorpresa (gt74): costruisce tutti i riquadri senza browser e cerca le combinazioni di materiale e attributi che i campioni della
// schermata d'inizio (World.campioni, js/provini.js) non hanno. Quelle si scoprirebbero guidando, e su un telefono fermano il gioco anche
// un quinto di secondo. Le auto in sosta (attributo pm) le controlla tools/auto.mjs.  node tools/provini.mjs [un riquadro ogni N]
import { apri, root } from './mondo_nodo.mjs';
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const VER = (fs.readFileSync(root + '/index.html', 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], { Provini } = await import(pathToFileURL(root + '/js/provini.js').href + VER);
const w = apri(), W = w.world, P = new Provini(W.scene), N = +process.argv[2] || 1; W.fac.prepara(); P.raccogli(W.scene); P.raccogli(W.campioni());
w.tieni = true; P.raccogli(w.carica(...w.meta.tiles[0]).group);   // dovunque si cominci ci sono terreno, alberi e arredo
// quello che cambia il programma: gli stessi attributi in un'altra disposizione ne usano uno già pronto
const PROG = new Set(), prog = (p) => { const m = p.material, A = p.geometry.attributes; return [m.type, m.side, m.alphaTest > 0, m.vertexColors, !!m.map, m.transparent, m.blending, m.fog, m.toneMapped, m.flatShading, p.receiveShadow, p.isInstancedMesh ? (p.instanceColor ? 'IC' : 'I') : p.isBatchedMesh ? 'B' : '', !!A.uv, m.customProgramCacheKey ? m.customProgramCacheKey() : ''].join('|'); };
for (const p of new Provini(W.scene).raccogli(W.scene).concat(new Provini(W.scene).raccogli(W.campioni()))) PROG.add(prog(p));
const nuovi = [], disp = new Map(); let n = 0; for (const [i, j] of w.meta.tiles) { if (n++ % N) continue; const t = w.carica(i, j); if (!t) continue;
  t.group.traverse((o) => { if (!o.geometry || o.geometry.attributes.pm) return; for (const p of P.raccogli(o.children.length ? Object.assign(Object.create(o), { traverse(f) { f(o); } }) : o)) { const g = prog(p), s = `${o.name || o.type} (${p.material.type}${p.material.map ? ', immagine' : ''}) ${Object.keys(p.geometry.attributes)}`; if (!PROG.has(g)) { PROG.add(g); nuovi.push(`  riquadro ${t.k}: ${s}`); } else disp.set(s, (disp.get(s) || 0) + 1); } });
  W.unload(t.k); }
console.log(`${Math.ceil(n / N)} riquadri, ${PROG.size} programmi`); if (disp.size) console.log('disposizioni nuove con un programma già pronto:\n' + [...disp].map(([k, v]) => `  ${v} × ${k}`).join('\n'));
if (nuovi.length) { console.log('SHADER CHE NASCEREBBERO GUIDANDO:\n' + nuovi.join('\n')); process.exit(1); } console.log('nessuno shader nuovo');
