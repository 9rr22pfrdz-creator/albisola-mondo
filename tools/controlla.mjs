// Confronto fra il mondo appena rigenerato e uno già pubblicato: nessun negozio deve sparire senza che ce ne accorgiamo (in gt56 ne
// sparirono quasi 300, officine e concessionari compresi, per un indice sfalsato in build_world.py).
// Uso: node tools/controlla.mjs [commit]   (predefinito origin/main; da lanciare dopo tutti gli altri strumenti, prima di pubblicare)
// Esce con errore se manca un'officina, un gommista o un concessionario che c'era, se un'officina è rimasta senza portone, se un
// concessionario è rimasto senza porta, se è sparito più dell'1% dei negozi o se è rimasto un nome da cambiare (tools/nomi.mjs).
// Un negozio si ritrova per nome e tipo entro 60 m; i nomi della versione pubblicata passano prima dalla tabella dei nomi inventati.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), ref = process.argv[2] || 'origin/main';
const { findGarages, GKIND } = await import(pathToFileURL(path.join(root, 'js/garages.js')).href);
const { inventa } = await import(pathToFileURL(path.join(root, 'tools/nomi.mjs')).href);
const git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 30 });
const AUTO = new Set(['car', 'motorcycle', ...Object.keys(GKIND)]);
function shops(d, t, out) {
  for (const b of d.b || []) (b.ed || []).forEach((e, q) => {
    const n = b.r.length / 2, w = ((q + 1) % n) * 2;
    for (const s of (e && e[3]) || []) out.push({ n: inventa(s[0]) ?? s[0], k: s[3], t, b: b.id, q, x: b.r[q * 2] + (b.r[w] - b.r[q * 2]) * s[1], z: b.r[q * 2 + 1] + (b.r[w + 1] - b.r[q * 2 + 1]) * s[1] });
  });
  return out;
}
const near = (L, s) => L.some((o) => o.k === s.k && o.n === s.n && Math.hypot(o.x - s.x, o.z - s.z) < 60);
const js = (s) => `${s.n || '(senza nome)'} · ${s.k} · ${Math.round(s.x)}, ${Math.round(s.z)}`;

const now = [], shut = [], gs = JSON.parse(fs.readFileSync(path.join(root, 'data/meta.json'))).gs; let doors = 0; const rilevati = new Set();   // palazzi coi negozi letti sulle fotografie (tools/muri.py): lì l'elenco vecchio non vale più
for (const f of fs.readdirSync(path.join(root, 'data/t'))) if (f.endsWith('.json')) {
  const d = JSON.parse(fs.readFileSync(path.join(root, 'data/t', f))); for (const b of d.b || []) if (b.fa && b.fa.o && b.fa.o.ne) rilevati.add(b.id);
  const L = shops(d, f, []), G = d.b ? findGarages(d, gs) : []; now.push(...L); doors += G.length;
  if (L.filter((s) => GKIND[s.k]).length > G.length) shut.push(`${f}: ${L.filter((s) => GKIND[s.k]).map((s) => s.n || s.k).join(', ')} (portoni ${G.length})`);
}
const files = git('ls-tree', '--name-only', ref, 'data/t/').toString().split('\n').filter((f) => f.endsWith('.json')), was = [];
// un solo processo git per tutti i riquadri
const buf = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input: files.map((f) => ref + ':' + f).join('\n') + '\n', maxBuffer: 1 << 30 });
for (let p = 0, i = 0; i < files.length; i++) { const e = buf.indexOf(10, p), n = +buf.toString('utf8', p, e).split(' ')[2]; shops(JSON.parse(buf.toString('utf8', e + 1, e + 1 + n)), files[i], was); p = e + 2 + n; }
const persi = was.filter((s) => !near(now, s)), lost = persi.filter((s) => !rilevati.has(s.b) || AUTO.has(s.k)), bad = [];
console.log(`negozi: ${was.length} in ${ref}, ${now.length} adesso; spariti ${lost.length}, sostituiti da quelli veri ${persi.length - lost.length}`);
for (const s of lost.slice(0, 60)) console.log('  -', js(s));
for (const k of AUTO) console.log(' ', k.padEnd(11), was.filter((s) => s.k === k).length, '→', now.filter((s) => s.k === k).length);
const neg = JSON.parse(fs.readFileSync(path.join(root, 'data/negozi.json'))), old = JSON.parse(git('show', ref + ':data/negozi.json'));
for (const c of new Set([...old, ...neg].map((o) => o.c))) console.log('  porte', c.padEnd(5), old.filter((o) => o.c === c).length, '→', neg.filter((o) => o.c === c).length);
const conc = now.filter((s) => (s.k === 'car' || s.k === 'motorcycle') && !neg.some((o) => o.b === s.b && o.c === 'auto'));
const gar = JSON.parse(fs.readFileSync(path.join(root, 'data/garages.json')));
console.log(`  officine e gommisti col portone: ${doors} (in data/garages.json ${gar.length})`);
if (gar.length !== doors) bad.push('data/garages.json non è aggiornato: node tools/garages.mjs');
if (shut.length) bad.push('officine senza portone: ' + shut.join('; '));
if (conc.length) bad.push('concessionari senza porta: ' + conc.map(js).join('; '));
const la = lost.filter((s) => AUTO.has(s.k)); if (la.length) bad.push('spariti: ' + la.map(js).join('; '));
if (lost.length > was.length * 0.01) bad.push(`troppi negozi spariti: ${lost.length}`);
try { execFileSync('python3', ['tools/lontano.py', '--prova'], { cwd: root }); } catch (e) { bad.push('mondo lontano di un\'altra generazione rispetto ai riquadri (gt60): python3 tools/lontano.py'); }
try { execFileSync('python3', ['tools/mappa3d.py', '--prova'], { cwd: root }); } catch (e) { bad.push('mappa 3D di un\'altra generazione rispetto ai riquadri (gt73): python3 tools/mappa3d.py'); }
try { execFileSync('node', ['tools/mappa3d_luoghi.mjs', '--prova'], { cwd: root }); } catch (e) { bad.push('luoghi della mappa 3D da rifare (gt73): node tools/mappa3d_luoghi.mjs\n' + String(e.stdout || e.message)); }
try { execFileSync('node', ['tools/nomi.mjs', '--prova'], { cwd: root }); } catch (e) { bad.push('nomi da cambiare o senza nome inventato: node tools/nomi.mjs\n' + String(e.stdout || e.message)); }
// (gt71) nelle gare il navigatore porta da un passaggio all'altro per la strada della gara, non per un giro lungo
const { Router } = await import(pathToFileURL(path.join(root, 'js/nav.js')).href), R = new Router(JSON.parse(fs.readFileSync(path.join(root, 'data/net.json'))));
for (const g of JSON.parse(fs.readFileSync(path.join(root, 'data/attivita.json'))).races) {
  let [x, z] = [g.x, g.z], ax = Math.sin(g.a), az = Math.cos(g.a), tot = 0; g.cp.forEach((c, i) => {
    const r = R.route(x, z, c[0], c[1], 'car', ax, az, true); if (!r) { bad.push(`gara ${g.id}: nessuna strada fino al passaggio ${i + 1}`); [x, z] = c; return; }
    const P = r.P, n = P.length; let j = n - 4; while (j > 0 && Math.hypot(P[n - 2] - P[j], P[n - 1] - P[j + 1]) < 8) j -= 2; if (j >= 0) { ax = P[n - 2] - P[j]; az = P[n - 1] - P[j + 1]; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; } tot += r.len; [x, z] = c;
  }); if (tot > g.len * 1.08 + 40) bad.push(`gara ${g.id}: il navigatore fa ${Math.round(tot)} m, la gara è di ${g.len}`);
}
for (const b of bad) console.log('ERRORE', b);
if (!bad.length) console.log('tutto a posto'); process.exit(bad.length ? 1 : 0);
