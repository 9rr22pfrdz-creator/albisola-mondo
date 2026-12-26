// Prova della guida (gt63), senza browser, su un piano infinito, con la fisica vera (js/car.js, js/guida.js):
//   node tools/guida.mjs [--v ponente,lampo] [--drive gt63] [--tutto] [--impronte]
//  1) impronte: «Precedente» (gt51) e «Classica» (gt50) devono dare le traiettorie di sempre, bit per bit (auto, elaborate, moto). Tuffo e rollio della scocca delle auto non contano (gt72: js/molle.js, tools/assetto.mjs)
//  2) rettilineo: 0-100, velocità massima e frenata, contro la gt51
//  3) frenata con cambio di direzione (sinistra a fondo, poi tutto a destra): quando si inverte l'imbardata, quanto scivola il retro
//  4) raggio di curva a sterzo pieno: dipende dalla velocità e quasi per niente dal gas; frenando si gira quasi uguale
//  5) freno a mano, derapata, sgommata da fermi, kit delle officine
//  6) moto, scooter e biciclette: raggi contro berlina e sportiva, inversioni, birilli, gomito, frenata a esse, sgommata e impennata (--moto falco)
// Esce con 1 se un obiettivo non è raggiunto. --tutto stampa anche le stesse prove con la gt51; --impronte ristampa solo le impronte
import { createHash } from 'node:crypto';
import { Car as _, specOf, VEH, VEHICLES, root } from './mondo_nodo.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], js = (f) => import(pathToFileURL(path.join(root, 'js', f)).href + VER);
const { Car, DRIVE } = await js('car.js'), { applyTune, perfOf } = await js('tuning.js');
const ha = (n) => process.argv.includes('--' + n), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const FLAT = { x0: 0, z0: 0, TILE: 240, tiles: new Map(), surfaceAt: () => 0, groundAt: () => 0, nearColliders: () => [], smash: () => null, smashWall: () => null }, DT = 1 / 60, G = 9.81, GR = 180 / Math.PI;
const CHI = arg('v', 'ponente,maestrale,lampo,squalo,squalo_x,solleone,solleone_a,camomilla,camomilla_s,anguilla,lungomare,bugiarda,colle,mulo,pulce,autocarro').split(','), DR = arg('drive', 'gt63');
let male = 0; const esito = (ok, t) => { if (!ok) male++; return (ok ? '     ' : 'MALE ') + t; }, n1 = (v, n = 1) => (Number.isFinite(v) ? v.toFixed(n) : '--').padStart(6);
const mk = (S, o = {}) => { const c = new Car(FLAT, S); c.drive = DRIVE[o.d || DR]; c.assist = o.a !== 0; c.place(0, 0, 0); if (o.v) { c.u = o.v / 3.6; let g = 1; while (g < S.gears.length && c.u / S.r * S.gears[g - 1] * S.final * 9.55 > S.redline * 0.75) g++; c.gear = g; c.rpm = c.u / S.r * S.gears[g - 1] * S.final * 9.55; } return c; };
const I = { thr: 0, brk: 0, steer: 0, hand: 0, analog: false, wh: 0, nos: 0 }, passo = (c, o) => { Object.assign(I, { thr: 0, brk: 0, steer: 0, hand: 0, analog: false, wh: 0, nos: 0 }, o); c.update(DT, I); c.events.length = 0; };
const der = (c) => Math.atan2(c.v, Math.abs(c.u)) * GR, scivolo = (c) => Math.atan2(c.v - c.S.b * c.r, Math.max(1, Math.abs(c.u))) * GR;

// ---------------------------------------------------------------- 1) impronte (pre: elaborate com'erano prima del tetto di potenza, gt65)
const IMPR = {};
function impronta(d, a, k, t) {
  const v = VEHICLES[VEH[k]], S = t ? applyTune(specOf(VEH[k]), { ...t, pre: 1 }, v) : specOf(VEH[k]), c = mk(S, { d, a }), h = createHash('sha1'), B = new Float64Array(14); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, o = { thr: 0, brk: 0, steer: 0, hand: 0, analog: 0, nos: 0, wh: 0 };
  for (let i = 0; i < 60 * 45; i++) {
    if (i % 23 === 0) { const q = rnd(); o.thr = q < 0.6 ? 1 : q < 0.75 ? rnd() : 0; o.brk = q > 0.8 ? 1 : 0; o.steer = rnd() < 0.4 ? 0 : rnd() < 0.7 ? Math.sign(rnd() - 0.5) : rnd() * 2 - 1; o.hand = rnd() < 0.08 ? 1 : 0; o.analog = rnd() < 0.3; o.nos = rnd() < 0.3 ? 1 : 0; }
    c.update(DT, o); c.events.length = 0; B.set([c.x, c.z, c.yaw, c.u, c.v, c.r, c.rpm, c.steer, v.two ? c.bodyPitch : 0, v.two ? c.bodyRoll : 0, c.slipR, c.slipF, c.wheelRot, c.gear]); h.update(new Uint8Array(B.buffer));
  }
  return h.digest('hex').slice(0, 12);
}
{
  const T = { tur: 2, nos: 1, dri: 2, ste: 1, gom: 2, fre: 2, ala: 1, bar: 1, barS: 1 }, CASI = [['maestrale'], ['ponente'], ['squalo'], ['mulo'], ['autocarro'], ['pulce'], ['lampo', T], ['ponente', { awd: 1, tur: 1, lsd: 1, mol: 2 }], ['falco'], ['zanzara'], ['bici']];
  const F = path.join(root, 'tools/guida_impronte.json'), J = ha('impronte') ? {} : JSON.parse(fs.readFileSync(F)); let ok = 0, ko = [];
  for (const d of ['gt51', 'gt50']) for (const a of [1, 0]) for (const [k, t] of CASI) { const n = [d, a ? 'aiuti' : 'senza', k + (t ? '+' + Object.keys(t).length : '')].join(' '), q = impronta(d, a, k, t); IMPR[n] = q; if (J[n] === q) ok++; else ko.push(n); }
  if (ha('impronte')) { fs.writeFileSync(F, JSON.stringify(IMPR, null, 1)); console.log('impronte scritte:', Object.keys(IMPR).length); process.exit(0); }
  console.log(esito(!ko.length, `1) impronte di gt51 e gt50: ${ok} identiche${ko.length ? ', diverse: ' + ko.join(', ') : ' su ' + ok}`));
}

// ---------------------------------------------------------------- 2) rettilineo
const scatto = (S, d, a) => { const c = mk(S, { d, a }); let t = 0; while (t < 60 && c.kmh < 100) { passo(c, { thr: Math.min(1, t * 4) }); t += DT; } return t; };
const punta = (S, d) => { const c = mk(S, { d }); let l = 0; for (let i = 1; i < 7200; i++) { passo(c, { thr: 1 }); if (i % 300 === 0) { if (c.kmh - l < 0.1) break; l = c.kmh; } } return c.kmh; };
const frena = (S, d, v, a) => { const c = mk(S, { d, v, a }); while (c.u > 0.3) passo(c, { brk: 1 }); return c.z; };
console.log('\n2) rettilineo (gt51 > ' + DR + ')        0-100 s          senza aiuti      punta km/h       frenata 100-0 m   150-0 m');
for (const k of CHI) {
  const S = specOf(VEH[k]), R = [[scatto(S, 'gt51'), scatto(S, DR)], [scatto(S, 'gt51', 0), scatto(S, DR, 0)], [punta(S, 'gt51'), punta(S, DR)], [frena(S, 'gt51', 100), frena(S, DR, 100)], [frena(S, 'gt51', 150), frena(S, DR, 150)]];
  const ok = R.slice(0, 3).every(([a, b]) => b / a < 1.031 && b / a > (S.awd ? (S.tq > 4 ? 0.85 : 0.9) : 0.969))   /* con quattro ruote motrici la gt63 parte un po' meglio, tanto di più quanto più c'è da tenere a terra (la Bugiarda) */ && R.slice(3).every(([a, b]) => b / a < 1.05); console.log(esito(ok, k.padEnd(12)) + R.map(([a, b]) => n1(a) + ' >' + n1(b) + '  ').join(' '));
}

// ---------------------------------------------------------------- 3) frenata e cambio di direzione. Per ogni caso: secondi perché
// l'imbardata cambi segno dopo il controcomando, deriva del retro massima, gradi di traiettoria girati dall'altra parte, metri in più
function esse(S, v, wait, a, an, d = DR) {
  const c = mk(S, { v, a, d }); let t = 0, inv = NaN, sc = 0, mx = 0; const dir = () => Math.atan2(Math.sin(c.yaw) * c.u + Math.cos(c.yaw) * c.v, Math.cos(c.yaw) * c.u - Math.sin(c.yaw) * c.v); let c1 = 0, d1 = 0, gir = 0, dl = 0, yaw0 = 0;
  while (c.u > 3 && t < 12) {
    const sx = t < wait; if (!sx && !c1) { c1 = 1; if (c.u < Math.max(8, v / 3.6 * 0.34)) return null;   /* quasi ferma: chi frena da 2 g a quel punto non ha più niente da girare */ } passo(c, { brk: 1, steer: sx ? -1 : 1, analog: an }); t += DT; if (c.u < 3) break;
    if (!sx && Number.isNaN(inv) && c.r < 0) inv = t - wait; if (c.u > 6) sc = Math.max(sc, Math.abs(scivolo(c))); if (sx) { d1 = dir(); dl = d1; } else { let q = dir() - dl; q = Math.atan2(Math.sin(q), Math.cos(q)); gir += q; dl = dir(); } mx = Math.max(mx, Math.abs(c.yaw));
  }
  return !c1 ? null : { inv, sc, gir: gir * GR, m: Math.hypot(c.x, c.z), spin: mx > 2.6 };
}
for (const a of [1, 0]) for (const d of ha('tutto') ? ['gt51', DR] : [DR]) {
  console.log(`\n3) frenata: sinistra, poi destra dopo 0,4 / 0,7 / 1 s, ${a ? 'con' : 'senza'} aiuti, ${d}. inversione s, scivolo del retro gradi (peggiore fra tastiera e levetta), gradi girati a destra\n` + ' '.repeat(18) + '60 km/h                100 km/h               150 km/h               200 km/h');
  for (const k of CHI) {
    const S = specOf(VEH[k]); let ok = true, r = '';
    for (const v of [60, 100, 150, 200]) { const Q = []; for (const w of [0.4, 0.7, 1]) for (const an of [0, 1]) { const q = esse(S, v, w, a, an, d); if (q) Q.push(q); } const inv = Math.max(...Q.map((q) => (Number.isNaN(q.inv) ? 9 : q.inv))), sc = Math.max(...Q.map((q) => q.sc)), gir = Math.max(...Q.map((q) => q.gir)), sp = Q.some((q) => q.spin);
      const lim = (S.m > 4000 ? 0.45 : S.m > 1800 ? 0.4 : 0.36) * (a ? 1 : 1.8); if (inv > lim || sc > (a ? 15 : 45) || gir > (v > 60 ? -5 : -1) || sp) ok = false; r += n1(inv, 2) + n1(sc, 0) + n1(gir, 0) + (sp ? ' GIRA' : '     '); }
    console.log(d === DR ? esito(ok, k.padEnd(12)) + r : '     ' + k.padEnd(12) + r);
  }
}

// ---------------------------------------------------------------- 4) raggio a sterzo pieno, alla stessa velocità
function raggio(S, v, thr, brk, a, d = DR, an = 0, st = -1) { const c = mk(S, { v, a, d }), V = v / 3.6; let s = 0, n = 0, sc = 0; for (let i = 0; i < 180; i++) { passo(c, { thr, brk, steer: st, analog: an }); c.u = V; if (i > 90) { s += Math.abs(c.r); n++; sc = Math.max(sc, Math.abs(scivolo(c))); } } return [V / (s / n), sc]; }
for (const a of [1, 0]) for (const d of ha('tutto') ? ['gt51', DR] : [DR]) {
  console.log(`\n4) raggio a sterzo pieno (m) con gas 0 / 50 / 100 % / freno a fondo, ${a ? 'con' : 'senza'} aiuti, ${d}\n` + ' '.repeat(18) + '30 km/h                    60 km/h                    100 km/h                   150 km/h');
  for (const k of CHI) {
    const S = specOf(VEH[k]); let ok = true, r = '';
    for (const v of [30, 60, 100, 150]) { const R = [raggio(S, v, 0, 0, a, d), raggio(S, v, 0.5, 0, a, d), raggio(S, v, 1, 0, a, d), raggio(S, v, 0, 1, a, d)].map((q) => q[0]), g = R.slice(0, 3); if (a && Math.max(...g) / Math.min(...g) > 1.15) ok = false; if (a && R[3] / R[0] > 1.25) ok = false; r += R.map((q) => n1(q)).join('') + '   '; }
    console.log(d === DR ? esito(ok, k.padEnd(12)) + r : '     ' + k.padEnd(12) + r);
  }
}

// ---------------------------------------------------------------- 5) il gusto: freno a mano, derapata, sgommata, kit
console.log('\n5) freno a mano a 60 e 90 km/h con sterzo pieno: gradi girati dopo 0,5 / 1 / 1,5 s e da fermi (tenendo); mollando dopo 0,6 s e riprendendo il gas: secondi per tornare dritti');
for (const k of CHI) {
  const S = specOf(VEH[k]); let r = '', ok = true;
  for (const v of [60, 90]) { const c = mk(S, { v }), A = []; for (let i = 1; i < 400; i++) { passo(c, { hand: 1, steer: -1 }); if (i === 30 || i === 60 || i === 90) A.push(c.yaw * GR); if (c.speed < 0.5) break; } r += A.map((q) => n1(q, 0)).join('') + ' /' + n1(c.yaw * GR, 0);
    const e = mk(S, { v }); for (let i = 0; i < 36; i++) passo(e, { hand: 1, steer: -1 }); let t = 0; const y0 = e.yaw; while (t < 4) { passo(e, { thr: 1 }); t += DT; if (Math.abs(der(e)) < 4 && Math.abs(e.r) < 0.15) break; } r += '  dritta in' + n1(t, 2) + ' (' + n1((e.yaw - y0) * GR, 0) + ' gradi)   '; if (t > 1.6 || (S.m < 1700 && A[1] < 50)) ok = false; }
  console.log(esito(ok, k.padEnd(12)) + r);
}
console.log('\n   derapata a 70 km/h, sterzo in dentro e gas: deriva dopo 1 / 2 / 3 s; poi controsterzo: secondi per chiuderla (senza aiuti; col kit da derapata e gli aiuti)');
for (const k of CHI.filter((k) => !VEHICLES[VEH[k]].big)) {
  const S0 = specOf(VEH[k]), v = VEHICLES[VEH[k]]; let r = '';
  for (const [S, a] of [[S0, 0], [applyTune(S0, { dri: 2 }, v), 1]]) { const c = mk(S, { v: 70, a }), A = []; for (let i = 1; i <= 180; i++) { passo(c, { thr: 1, steer: -1 }); if (i % 60 === 0) A.push(der(c)); } let t = 0; while (t < 4 && der(c) < -6 && c.kmh > 20) { passo(c, { thr: 0.6, steer: 1 }); t += DT; } r += A.map((q) => n1(q, 0)).join('') + ' chiusa in' + n1(t, 2) + ' a' + n1(c.kmh, 0) + ' km/h     '; }
  console.log('     ' + k.padEnd(12) + r);
}
console.log('\n   (gt66) coda con gli aiuti, gas e sterzo a fondo da 60 / 100 / 150 km/h: deriva massima in 4 s, poi secondi per tornare dritta alzando il gas o solo raddrizzando; deriva massima in un minuto di comandi a caso');
for (const k of CHI) {   // chi porta dietro più di 240 W/kg (anche la Bugiarda, che pure le muove tutte e quattro) si allarga di una decina di gradi e rientra da solo; quelle normali no; nessuna si gira
  const S = specOf(VEH[k]), forti = ['solleone', 'solleone_a', 'lungomare', 'bugiarda'].includes(k); let r = '', ok = true;
  for (const v of [60, 100, 150]) { let mx = 0; const T = []; for (const g of [0, 1]) { const c = mk(S, { v }); for (let i = 0; i < 240; i++) { passo(c, { thr: 1, steer: -1 }); mx = Math.max(mx, Math.abs(der(c))); } let t = 0; while (t < 3 && (Math.abs(der(c)) > 3 || Math.abs(c.r) > 0.15)) { passo(c, { thr: g }); t += DT; } T.push(t); }
    if (forti ? mx < 7.5 || mx > 14 : mx > 7) ok = false; if (Math.max(...T) > 0.8) ok = false; r += n1(mx, 0) + n1(T[0], 2) + n1(T[1], 2) + '   '; }
  const c = mk(S, { v: 60 }), o = {}; let s = 7, mx = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 3600; i++) { if (i % 19 === 0) { const q = rnd(), w = rnd(); o.thr = q < 0.75 ? 1 : q < 0.85 ? rnd() : 0; o.brk = q > 0.92 ? 1 : 0; o.steer = w < 0.25 ? 0 : w < 0.85 ? Math.sign(rnd() - 0.5) : rnd() * 2 - 1; } passo(c, o); if (c.u > 5) mx = Math.max(mx, Math.abs(der(c))); }
  if (mx > 22) ok = false; console.log(esito(ok, k.padEnd(12)) + r + n1(mx, 0));
}
console.log('\n   sgommata da fermi, gas e freno, sterzo a sinistra: gradi/s dopo 0,5 / 1 / 2 s, giri %, metri spostati in 3 s; poi via il freno: km/h dopo 0,5 / 1 / 2 s (e da fermi senza sgommare)');
for (const k of CHI.concat(CHI.includes('ponente') ? ['ponente+awd'] : [])) {
  const [q, w] = k.split('+'), v = VEHICLES[VEH[q]], S = w ? applyTune(specOf(VEH[q]), { awd: 1 }, v) : specOf(VEH[q]), c = mk(S); let A = [], ok = true, g = 0; for (let i = 0; i < 30; i++) passo(c, {});
  for (let i = 1; i <= 180; i++) { passo(c, { thr: Math.min(1, i / 15), brk: 1, steer: -1 }); if (i === 30 || i === 60 || i === 120) A.push(c.r * GR); g = c.rpm / S.redline * 100; }
  const d = Math.hypot(c.x, c.z), giro = c.yaw * GR, B = []; for (let i = 1; i <= 120; i++) { passo(c, { thr: 1 }); if (i === 30 || i === 60 || i === 120) B.push(c.kmh); }
  const f = mk(S), C = []; for (let i = 1; i <= 120; i++) { passo(f, { thr: 1 }); if (i === 30 || i === 60 || i === 120) C.push(f.kmh); }
  if (!w && !S.awd && (A[2] < 28 || A[2] > 85 || d > 4)) ok = false; console.log(esito(ok, k.padEnd(12)) + A.map((q) => n1(q, 0)).join('') + '  ' + n1(g, 0) + '%' + n1(d) + ' m  girata' + n1(giro, 0) + '   ' + B.map((q) => n1(q, 0)).join('') + '  (' + C.map((q) => n1(q, 0)).join('') + ')');
}
console.log('\n   kit: 0-100 s, frenata m, g in curva (perfOf, come la vede l\'officina)');
for (const k of ['ponente', 'lampo']) { const v = VEHICLES[VEH[k]], S0 = specOf(VEH[k]); let r = ''; for (const t of [{}, { gom: 3 }, { fre: 3 }, { tur: 3 }, { awd: 1 }, { ala: 2 }, { dri: 2 }, { ste: 2 }, { leg: 3 }]) { const P = perfOf(applyTune(S0, t, v)); r += (Object.keys(t)[0] || 'serie') + n1(P.t, 2) + n1(P.brk) + n1(P.g, 2) + ' | '; } console.log('     ' + k.padEnd(12) + r); }
// ---------------------------------------------------------------- 6) due ruote: stesso modello delle auto, la piega la segue (js/guida.js, piega e impenna)
const DUE = arg('moto', 'zanzara,cicala,gabbiano,falco,saetta,stambecco').split(','), BICI = ['bici', 'bici_corsa', 'mtb'], RIF = ['ponente', 'lampo'];
const cima = new Map(), vmaxDi = (k) => { if (!cima.has(k)) cima.set(k, punta(specOf(VEH[k]), 'gt50')); return cima.get(k); }, va = (k, v) => v <= vmaxDi(k) + 2;   // le velocità che quel mezzo raggiunge
const tieni = (c, v, o) => { passo(c, o); c.u = v / 3.6; };
// tasto a sinistra per 1 s, poi a destra: secondi perché l'imbardata cambi verso e perché arrivi all'80 % dall'altra parte; piega massima e quanto rimbalza
function inverti(k, v, d) {
  const c = mk(specOf(VEH[k]), { v, d }); let mx = 0, a = NaN, b = NaN; for (let i = 0; i < 60; i++) { tieni(c, v, { thr: 0.3, steer: -1 }); mx = Math.max(mx, c.lean); } const r0 = c.r, L = c.lean; let mn = 0;
  for (let i = 0; i < 90; i++) { tieni(c, v, { thr: 0.3, steer: 1 }); if (Number.isNaN(a) && c.r < 0) a = (i + 1) * DT; if (Number.isNaN(b) && c.r < -0.8 * r0) b = (i + 1) * DT; mn = Math.min(mn, c.lean); }
  return { a, b, mx: mx * GR, rimb: Math.max(mx / (L || 1), mn / (c.lean || 1)) };
}
// birilli ogni D metri, da passare una volta di qua e una di là a 1 m almeno, coi tasti: la velocità più alta a cui ci si riesce
function birilli(k, d, D = 20) {
  let ok = 0; for (let v = 20; v <= Math.min(160, vmaxDi(k)); v += 5) {
    const c = mk(specOf(VEH[k]), { v, d }); let n = 1, bene = true, t = 0;
    while (n <= 8 && t < 60 && bene) { const lato = n % 2 ? 1 : -1, dz = D * n - c.z, w = Math.atan2(lato * 1.7 - c.x, Math.max(4, dz)), e = w - c.yaw - c.r * 0.12; const z0 = c.z, x0 = c.x; tieni(c, v, { thr: 0.2, steer: e > 0.03 ? -1 : e < -0.03 ? 1 : 0 }); t += DT; if (z0 < D * n && c.z >= D * n) { const x = x0 + (c.x - x0) * (D * n - z0) / (c.z - z0); if (x * lato < 1) bene = false; n++; } if (Math.abs(c.yaw) > 1.5) bene = false; }
    if (bene && n > 8) ok = v; else if (v > ok + 15) break;
  } return ok;
}
// gomito: si arriva a v, si gira tutto coi tasti: metri in avanti prima di aver girato di 90 gradi
const gomito = (k, v, d) => { const c = mk(specOf(VEH[k]), { v, d }); let t = 0; while (c.yaw < Math.PI / 2 && t < 6) { tieni(c, v, { thr: 0.3, steer: -1 }); t += DT; } return c.z; };
console.log('\n6) due ruote, prima (gt51) > adesso. 0-50 s, frenata 50-0 e 100-0 m | raggio a sterzo pieno a 30 / 60 / 100 / 150 km/h, media fra gas 0, 50 e 100 %, m (scarto massimo fra i tre)');
const LAMPO = [30, 60, 100, 150].map((v) => raggio(specOf(VEH.lampo), v, 0.5, 0, 1)[0]), PONENTE = [30, 60, 100, 150].map((v) => raggio(specOf(VEH.ponente), v, 0.5, 0, 1)[0]);
console.log('     riferimento: berlina ' + PONENTE.map((q) => n1(q)).join('') + '   sportiva ' + LAMPO.map((q) => n1(q)).join(''));
for (const k of DUE) {
  const S = specOf(VEH[k]), z = (d) => { const c = mk(S, { d }); let t = 0; while (t < 30 && c.kmh < 50) { passo(c, { thr: Math.min(1, t * 4) }); t += DT; } return t; }; let ok = Math.abs(z(DR) / z('gt51') - 1) < 0.05, r = n1(z('gt51')) + ' >' + n1(z(DR)) + ' |' + n1(frena(S, 'gt51', 50)) + ' >' + n1(frena(S, DR, 50)); if (va(k, 100)) r += '  ' + n1(frena(S, 'gt51', 100)) + ' >' + n1(frena(S, DR, 100)); else r += ' '.repeat(16); r += ' |';
  [30, 60, 100, 150].forEach((v, i) => { if (!va(k, v)) return; const A = [0, 0.5, 1].map((g) => raggio(S, v, g, 0, 1)[0]), m = (A[0] + A[1] + A[2]) / 3, sc = Math.max(...A) / Math.min(...A) - 1; r += n1(raggio(S, v, 0.5, 0, 1, 'gt51')[0]) + ' >' + n1(m) + ' (' + (sc * 100).toFixed(0) + '%)'; if (sc > 0.15 || m > PONENTE[i] || (S.mu > 1.2 && m > LAMPO[i])) ok = false; });
  console.log(esito(ok, k.padEnd(12)) + r);
}
console.log('\n   da sinistra a destra di colpo, coi tasti: secondi perché cambi verso / arrivi all\'80 % (a 60, 100 e 150 km/h); piega massima gradi; birilli ogni 20 m, km/h; gomito a 30 e 40 km/h, metri in avanti');
for (const k of [...DUE, ...RIF]) { let r = '', ok = true, pm = 0; for (const v of [60, 100, 150]) { if (!va(k, v)) { r += '                             '; continue; } const a = inverti(k, v, 'gt51'), b = inverti(k, v, DR); r += n1(a.a, 2) + '/' + n1(a.b, 2).trim() + ' >' + n1(b.a, 2) + '/' + n1(b.b, 2).trim() + '     '; pm = Math.max(pm, b.mx); if (b.a > 0.2 || b.b > 0.3 || b.rimb > 1.04) ok = false; }
  const a = birilli(k, 'gt51'), b = birilli(k, DR); if (!va(k, 60)) pm = inverti(k, 45, DR).mx; if (b < a || pm > 52) ok = false; console.log(esito(ok || RIF.includes(k), k.padEnd(12)) + r + n1(pm, 0) + '  ' + n1(a, 0) + ' >' + n1(b, 0) + '  ' + n1(gomito(k, 30, 'gt51')) + ' >' + n1(gomito(k, 30, DR)) + '  ' + n1(gomito(k, 40, 'gt51')) + ' >' + n1(gomito(k, 40, DR))); }
for (const a of [1, 0]) {
  console.log(`\n   frenata a fondo: sinistra, poi destra, ${a ? 'con' : 'senza'} aiuti: inversione s, scivolo del retro gradi, gradi girati a destra (come alla prova 3)`);
  for (const k of DUE) { const S = specOf(VEH[k]); let ok = true, r = ''; for (const v of va(k, 60) ? [60, 100, 150] : [48]) { if (!va(k, v)) continue; const Q = []; for (const w of [0.2, 0.3, 0.4, 0.7, 1]) for (const an of [0, 1]) { const q = esse(S, v, w, a, an); if (q) Q.push(q); } const inv = Math.max(...Q.map((q) => (Number.isNaN(q.inv) ? 9 : q.inv))), sc = Math.max(...Q.map((q) => q.sc)), gir = Math.max(...Q.map((q) => q.gir)); if (inv > (a ? 0.3 : 0.5) || sc > (a ? 16 : 40) || gir > -4 || Q.some((q) => q.spin)) ok = false; r += n1(v, 0) + ' km/h:' + n1(inv, 2) + n1(sc, 0) + n1(gir, 0) + '    '; } console.log(esito(ok, k.padEnd(12)) + r); }
}
console.log('\n   gas e freno insieme: da fermi sgommata (gradi/s, metri in 2 s, impennata 0), a 15 km/h impennata (gradi dopo 1 s, dopo 60 s; poi secondi perché la ruota torni giù); freno a mano a 60: gradi dopo 0,5 e 1 s; un minuto di comandi a caso: imbardata e piega massime');
for (const k of DUE) {
  const S = specOf(VEH[k]), c = mk(S); let mw = 0; for (let i = 0; i < 120; i++) { passo(c, { thr: Math.min(1, i / 15), brk: 1, wh: 1, steer: -1 }); mw = Math.max(mw, c.wh); } const g = c.r * GR, m = Math.hypot(c.x, c.z);
  const e = mk(S, { v: 15 }); let w1 = 0, bo = 0; for (let i = 0; i < 3600; i++) { passo(e, { thr: 1, brk: 1, wh: 1 }); if (i === 59) w1 = e.wh; bo = Math.max(bo, e.bo); } const w2 = e.wh; let t = 0; while (e.wh > 0 && t < 5) { passo(e, { thr: 1 }); t += DT; }
  const h = mk(S, { v: 60 }), H = []; for (let i = 1; i <= 60; i++) { passo(h, { hand: 1, steer: -1 }); if (i % 30 === 0) H.push(h.yaw * GR); }
  let rm = 0, lm = 0, fin = true, giu = false, s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const a of [1, 0]) for (const T of [null, { gom: 3, mol: 3, ecu: 3, sca: 3, leg: 3, nos: 3 }]) { const q = mk(T ? applyTune(S, T, VEHICLES[VEH[k]]) : S, { a }), o = {}; for (let i = 0; i < 3600; i++) { if (i % 17 === 0) { o.thr = rnd() < 0.7 ? 1 : 0; o.brk = rnd() < 0.3 ? 1 : 0; o.steer = rnd() < 0.3 ? 0 : rnd() < 0.7 ? Math.sign(rnd() - 0.5) : rnd() * 2 - 1; o.hand = rnd() < 0.1 ? 1 : 0; o.analog = rnd() < 0.4; o.nos = rnd() < 0.2 ? 1 : 0; o.wh = (o.thr && o.brk) || rnd() < 0.15 ? 1 : 0; } passo(q, o); rm = Math.max(rm, Math.abs(q.r)); lm = Math.max(lm, Math.abs(q.lean) * GR); if (q.whLoop) giu = true; if (!Number.isFinite(q.x + q.z + q.yaw + q.u + q.v + q.r + q.lean + q.wh)) fin = false; } }
  const ok = mw === 0 && g > 40 && m < 3 && w1 > 0.2 && bo === 0 && t < 1.2 && H[1] > 60 && fin && !giu && lm < 56 && rm < 5; console.log(esito(ok, k.padEnd(12)) + n1(g, 0) + n1(m) + n1(mw, 2) + '   |' + n1(w1 * GR, 0) + n1(w2 * GR, 0) + n1(t, 2) + '   |' + n1(H[0], 0) + n1(H[1], 0) + '   |' + n1(rm) + n1(lm, 0));
}
console.log('\n   biciclette, prima > adesso: raggio a 15 e 25 km/h m; secondi per il 90 % della curva a 25; piega massima; con gomme e molle (moto): piega e g');
for (const k of BICI) { const S = specOf(VEH[k]), r9 = (d) => { const c = mk(S, { v: 25, d }), L = []; for (let i = 0; i < 180; i++) { tieni(c, 25, { thr: 0.3, steer: -1 }); L.push(c.r); } return (L.findIndex((q) => q > 0.9 * L[179]) + 1) * DT; }, ok = r9(DR) < 0.35 && raggio(S, 25, 0.3, 0, 1)[0] < raggio(S, 25, 0.3, 0, 1, 'gt51')[0]; console.log(esito(ok, k.padEnd(12)) + [15, 25].map((v) => n1(raggio(S, v, 0.3, 0, 1, 'gt51')[0]) + ' >' + n1(raggio(S, v, 0.3, 0, 1)[0])).join('  ') + '   ' + n1(r9('gt51'), 2) + ' >' + n1(r9(DR), 2) + '   ' + n1(inverti(k, 25, DR).mx, 0)); }
for (const k of ['falco', 'cicala']) { const v = VEHICLES[VEH[k]], S0 = specOf(VEH[k]); let r = ''; for (const t of [{}, { gom: 1 }, { gom: 3 }, { mol: 3 }, { gom: 3, mol: 3, fre: 3 }]) { const S = applyTune(S0, t, v), P = perfOf(S), c = mk(S, { v: 60 }); for (let i = 0; i < 60; i++) tieni(c, 60, { thr: 0.3, steer: -1 }); r += (Object.keys(t).join('+') || 'serie') + n1(c.lean * GR, 1) + ' gradi' + n1(P.g, 2) + ' g' + n1(P.brk) + ' m | '; } console.log('     ' + k.padEnd(12) + r); }
{ // tempo di calcolo di un passo di gioco
  const S = specOf(VEH.ponente), T = (d) => { const c = mk(S, { d }), t = performance.now(); for (let i = 0; i < 40000; i++) { passo(c, { thr: 1, steer: Math.sin(i * 0.01) }); } return (performance.now() - t) / 40000 * 1000; }; T('gt51'); T(DR); console.log(`\n   costo di un fotogramma di fisica: gt51 ${T('gt51').toFixed(1)} µs, ${DR} ${T(DR).toFixed(1)} µs`);
}
console.log(male ? `\n${male} righe fuori obiettivo` : '\nTutto a posto'); process.exit(male ? 1 : 0);
