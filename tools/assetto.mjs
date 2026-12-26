// Quanto si muove la scocca (gt72), con la fisica vera su un piano e su un dosso, per tutti i mezzi a quattro ruote:
//   node tools/assetto.mjs [--v squalo,mulo] [--fisica gt63|gt51|gt50] [--json f] [--prima f]     tabella dalla più rigida alla più morbida
//   node tools/assetto.mjs --tracce f [--prima f]     impronte del moto, scocca esclusa, di tutti i mezzi con le tre fisiche: con --prima le confronta
//   node tools/assetto.mjs --elabora                  la stessa misura livello per livello dell'officina
//   node tools/assetto.mjs --radice DIR ...           lo stesso su un'altra copia del gioco (una versione di prima, con la sua cartella tools)
// frenata: tuffo massimo da 100 all'ora, gradi, e quante volte la scocca passa ancora oltre un decimo di grado, di qua e di là, dopo che si è
// fermata; partenza: gradi alzati; curva: rollio massimo a 80 all'ora a sterzo pieno; slalom: rimbalzi dopo l'ultima sterzata;
// dosso: centimetri di molla usati su una gobba di 8 cm a 40 all'ora, e l'accelerazione della scocca (g);
// urto: quanto si inclina la mia auto per una botta di 10 m/s di sbieco. Esce con 1 se una regola non torna
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1] || true; }, ha = (n) => process.argv.includes('--' + n);
const { Car, specOf, VEH, VEHICLES, root } = await import(ha('radice') ? pathToFileURL(path.resolve(arg('radice'), 'tools/mondo_nodo.mjs')).href : './mondo_nodo.mjs');
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], js = (f) => import(pathToFileURL(path.join(root, 'js', f)).href + VER);
const { DRIVE } = await js('car.js'), { applyTune, stMax, posti, TUNE_BY, tutto } = await js('tuning.js');
const DT = 1 / 60, GR = 180 / Math.PI, mondo = (h) => ({ x0: 0, z0: 0, TILE: 240, tiles: new Map(), dyn: [], dynT: [], surfaceAt: h, groundAt: h, nearColliders: () => [], piersNear: () => [], smash: () => null, smashWall: () => null }), PIANO = mondo(() => 0);
const DOSSO = mondo((x, z) => (z > 30 && z < 33 ? 0.04 * (1 - Math.cos((z - 30) / 3 * 2 * Math.PI)) : 0)), GOBBE = mondo((x, z) => 0.5 * Math.sin(x / 19) * Math.cos(z / 23) + 0.05 * Math.sin(x / 2.3 + z / 3.1) + (z > 200 && z < 212 ? (z - 200) * 0.2 : 0));
const mk = (S, W, v, d) => { const c = new Car(W, S); c.drive = DRIVE[d]; c.place(0, 0, 0); if (v) { c.u = v / 3.6; if (!S.boat && !S.plane) { let g = 1; while (g < S.gears.length && c.u / S.r * S.gears[g - 1] * S.final * 9.55 > S.redline * 0.75) g++; c.gear = g; c.rpm = c.u / S.r * S.gears[g - 1] * S.final * 9.55; } } return c; };
const I = {}, passo = (c, o) => { Object.assign(I, { thr: 0, brk: 0, steer: 0, hand: 0, analog: false, wh: 0, nos: 0 }, o); c.update(DT, I); c.events.length = 0; };
const D4 = VEHICLES.map((v, i) => [v, i]).filter(([v]) => !v.two && !v.boat && !v.plane);

// ---- tracce: x, z, y, imbardata, velocità... e niente di quello che è solo scocca
if (ha('tracce')) {
  const T = { ecu: 2, tur: 2, nos: 1, inv: 2, bat: 1, spu: 1, ste: 1, gom: 2, fre: 2, bar: 1, barS: 1, mol: 3, alt: 1, altS: -1, leg: 1 }, R = {}, B = new Float64Array(18);
  let z = 1; Math.random = () => (z = (z * 48271) % 2147483647) / 2147483647;   // le impennate di prima e i velivoli tirano a sorte: qui sempre gli stessi numeri
  for (const [i, v] of VEHICLES.entries()) for (const d of ['gt63', 'gt51', 'gt50']) for (const a of [1, 0]) for (const [w, W] of [['piano', PIANO], ['gobbe', GOBBE]]) for (const t of v.boat || v.plane || v.bici || w === 'gobbe' ? [0] : [0, 1]) {
    const S = t ? applyTune(specOf(i), T, v) : specOf(i), c = mk(S, W, 0, d), h = createHash('sha1'); c.assist = !!a; z = 7; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, o = {};
    for (let q = 0; q < 60 * 30; q++) {
      if (q % 23 === 0) { const p = rnd(); o.thr = p < 0.6 ? 1 : p < 0.75 ? rnd() : 0; o.brk = p > 0.8 ? 1 : 0; o.steer = rnd() < 0.4 ? 0 : rnd() < 0.7 ? Math.sign(rnd() - 0.5) : rnd() * 2 - 1; o.hand = rnd() < 0.08 ? 1 : 0; o.analog = rnd() < 0.3; o.nos = rnd() < 0.3 ? 1 : 0; o.wh = rnd() < 0.1 ? 1 : 0; }
      if (c.S.volo) Object.assign(I, { su: 1 }); passo(c, o); B.set([c.x, c.z, c.y, c.yaw, c.u, c.v, c.r, c.vy, c.rpm, c.steer, c.gear, c.slipF, c.slipR, c.wheelRot, c.rotR, c.lean, c.wh, c.air ? 1 : 0]); h.update(new Uint8Array(B.buffer));
      if (v.two || v.boat || v.plane) { B.fill(0); B.set([c.bodyPitch, c.bodyRoll, c.dS, c.pitch, c.roll, c.dC ?? c.dS]); h.update(new Uint8Array(B.buffer)); }   // chi non ha quattro ruote resta com'era anche da vedere
    }
    R[[v.k, d, a, w, t].join(' ')] = h.digest('hex').slice(0, 16);
  }
  fs.writeFileSync(arg('tracce'), JSON.stringify(R)); const K = Object.keys(R); if (!ha('prima')) { console.log('tracce scritte', K.length); process.exit(0); }
  const P = JSON.parse(fs.readFileSync(arg('prima'))), ko = K.filter((k) => P[k] !== R[k]); console.log(ko.length ? 'MALE ' : '     ', 'tracce identiche', K.length - ko.length, 'su', K.length, 'prima', Object.keys(P).length, ko.slice(0, 20).join(' | ')); process.exit(ko.length ? 1 : 0);
}

// ---- misure
const passaggi = (A, f) => { let n = 0, s = 0; for (const a of A) { const q = a * GR; if (Math.abs(q) > f && Math.sign(q) !== s) { if (s) n++; s = Math.sign(q); } } return n; };   // quante volte va dall'altra parte
function misura(S, d) {
  const M = {}; let c = mk(S, PIANO, 100, d), m = 0, A = [];
  while (c.u > 0.05) { passo(c, { brk: 1 }); m = Math.max(m, Math.abs(c.bodyPitch)); } A.push(c.bodyPitch); for (let i = 0; i < 180; i++) { passo(c, {}); A.push(c.bodyPitch); } M.fren = m * GR; M.rf = passaggi(A, 0.1);
  c = mk(S, PIANO, 0, d); m = 0; for (let i = 0; i < 180; i++) { passo(c, { thr: 1 }); m = Math.max(m, Math.abs(c.bodyPitch)); } M.part = m * GR;
  c = mk(S, PIANO, 80, d); m = 0; for (let i = 0; i < 150; i++) { passo(c, { thr: 0.3, steer: 1 }); c.u = 80 / 3.6; m = Math.max(m, Math.abs(c.bodyRoll)); } M.curva = m * GR;
  c = mk(S, PIANO, 70, d); for (let i = 0; i < 240; i++) { passo(c, { thr: 0.3, steer: Math.floor(i / 36) % 2 ? 1 : -1 }); c.u = 70 / 3.6; } A = []; for (let i = 0; i < 150; i++) { passo(c, { thr: 0.2 }); c.u = 70 / 3.6; A.push(c.bodyRoll); } M.rs = passaggi(A, 0.1);
  c = mk(S, DOSSO, 40, d); m = 0; let g = 0, y1 = 0, y2 = 0; for (let i = 0; i < 420; i++) { passo(c, { thr: 0.1 }); c.u = 40 / 3.6; m = Math.max(m, Math.abs(c.dS)); const y = c.yS; if (i > 3) g = Math.max(g, Math.abs(y - 2 * y1 + y2) * 3600 / 9.81); y2 = y1; y1 = y; } M.dosso = m * 100; M.g = g;
  c = mk(S, PIANO, 0, d); passo(c, {}); c.scuoti(-9, 5); m = 0; for (let i = 0; i < 120; i++) { passo(c, {}); m = Math.max(m, Math.hypot(c.pitch + c.bodyPitch, c.roll + c.bodyRoll)); } M.urto = m * GR;
  return M;
}
const K = ['fren', 'part', 'curva', 'rf', 'rs', 'dosso', 'g', 'urto'], n = (x, d = 2) => x.toFixed(d).padStart(6), CHI = arg('v') && arg('v').split(','), F = arg('fisica', 'gt63'); let male = 0, SC = F === 'gt63' ? 1 : 0.75;   // le due fisiche di prima si inclinano tre quarti
if (ha('elabora')) {   // livello per livello: ognuno si deve vedere, e in fondo ci deve essere una tavoletta
  console.log('tuffo in frenata / rollio in curva, gradi:   di serie         molle 1          molle 2          molle 3        + barre     + tutto il resto e altezza più bassa');
  for (const [v, i] of D4) {
    if (CHI && !CHI.includes(v.k)) continue; const S0 = specOf(i), mm = stMax(TUNE_BY.mol, v), L = [{}]; for (let q = 1; q <= mm; q++) L.push({ mol: q }); if (!mm) continue; if (stMax(TUNE_BY.bar, v)) L.push({ mol: mm, bar: 1, barS: 0 }); const t = tutto(v); if (t.alt) t.altS = Math.min(...posti(TUNE_BY.alt, v).map((p) => p[0])); L.push(t);
    const R = L.map((t) => misura(applyTune(S0, t, v), F)); let ok = R[R.length - 1].fren < 0.62 && R[R.length - 1].curva < 0.62; for (let q = 1; q < R.length - 1; q++) if (R[q].fren > Math.min(R[q - 1].fren * 0.93, R[q - 1].fren - 0.1 * SC) || R[q].curva > Math.min(R[q - 1].curva * 0.93, R[q - 1].curva - 0.1 * SC)) ok = false;
    if (R[0].fren - R[R.length - 1].fren < 0.8 * SC || R[0].curva - R[R.length - 1].curva < 0.8 * SC) ok = false;   // in gradi, non solo in proporzione: anche la più piantata deve lasciare qualcosa da vedere all'officina
    if (!ok) male++;
    console.log((ok ? '     ' : 'MALE ') + v.k.padEnd(13) + v.n.padEnd(25) + R.map((r) => n(r.fren) + ' /' + n(r.curva)).join('  '));
  }
  process.exit(male ? 1 : 0);
}
const R = {}; for (const [v, i] of D4) if (!CHI || CHI.includes(v.k)) R[v.k] = { n: v.n, ...misura(specOf(i), F) };
if (ha('json')) fs.writeFileSync(arg('json'), JSON.stringify(R)); const P = ha('prima') ? JSON.parse(fs.readFileSync(arg('prima'))) : null;
console.log(' '.repeat(38) + ['frenata °', 'partenza °', 'curva °', 'rimb. fren', 'rimb. slal', 'dosso cm', 'dosso g', 'urto °'].map((q) => q.padEnd(P ? 16 : 11)).join(''));
for (const [k, r] of Object.entries(R).sort((a, b) => a[1].fren + a[1].curva - b[1].fren - b[1].curva)) {
  const p = P && P[k], ok = !p || r.fren < p.fren && r.curva < p.curva && r.rf <= p.rf && r.rs <= p.rs && r.urto < p.urto + 1e-6; if (!ok) male++;   // tutte più composte di prima
  console.log((ok ? '     ' : 'MALE ') + k.padEnd(13) + r.n.padEnd(22) + K.map((q) => { const d = q === 'rf' || q === 'rs' ? 0 : 2; return p ? n(p[q], d) + ' >' + n(r[q], d) + '  ' : n(r[q], d) + '     '; }).join(''));
}
// l'ordine segue la sportività: supersportiva, sportiva dietro, super SUV, compatta sportiva, berlina, utilitaria, piccola 4x4; e il furgone sopra l'utilitaria
const ORD = ['squalo', 'lampo', 'vendemmia', 'libeccio_c', 'ponente', 'pulce', 'pulce_4'], CO = [...ORD.slice(1).map((k, i) => [ORD[i], k]), ['pulce', 'mulo']], ORDINA = !CHI && !arg('radice');
if (ORDINA) for (const q of ['fren', 'curva']) for (const [a, b] of CO) if (R[b][q] < R[a][q] * 1.05) { male++; console.log('MALE  ordine', q, a, n(R[a][q]), 'e', b, n(R[b][q])); }
if (ORDINA && !(R.squalo.urto < R.ponente.urto && R.ponente.urto < R.pulce_4.urto)) { male++; console.log("MALE  ordine nell'urto"); }
process.exit(male ? 1 : 0);
