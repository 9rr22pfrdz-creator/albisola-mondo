// Controllo delle elaborazioni (gt65), senza browser: tutti i veicoli per tutti gli stadi.   node tools/elabora.mjs [--v pulce,lampo] [--tabella]
//  1) voci: quelle di sempre al loro posto e con le stesse posizioni, le nuove in coda; ogni stadio costa di più del precedente
//  2) ogni stadio che l'officina offre fa meglio di quello prima la cosa per cui si compra; nessuno a vuoto, nemmeno sotto il tetto
//  3) nessun motore oltre il tetto del suo genere, con niente, con tutto e con combinazioni a caso; ogni pezzo in più aggiunge cavalli
//  4) salvataggi di prima: nessun pezzo sparisce e la scheda di guida è la stessa, numero per numero, di quella della gt64
//  5) elettriche (quelle del catalogo, o due finte se non ce n'è): una marcia, limite di velocità, recupero, spunto, niente scarico
//  6) prezzi: tutto montato fra 0,4 e 2,7 volte il valore; aspetto sotto il 5% della base
//  7) quello che si vede: cerchi grandi come quelli di serie, piedi dell'alettone nella lamiera, sei centimetri da terra, finiture
// Esce con 1 se qualcosa non va.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { THREE, VEHICLES, VEH, specOf, root } from './mondo_nodo.mjs';
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], js = (f) => import(pathToFileURL(path.join(root, 'js', f)).href + VER);
const T = await js('tuning.js'), { Car, CAR_SPEC, DRIVE } = await js('car.js'), A = await js('auto.js'), V = await js('vehicles.js'), L = await js('tunelook.js'), ST = await js('strumenti.js');
const { TUNE, TUNE_BY, TETTO, MOTORE, MOTORE_EV, fits, stMax, posti, genDi, voceDi, itemsOf, choices, cleanTune, isStock, packTune, segnaPrima, applyTune, powerOf, topOf, perfOf, tutto, tuneBase, tuneValue, priceOf } = T;
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1]; }, SOLO = arg('v') && arg('v').split(','), TAB = process.argv.includes('--tabella');
let err = 0, prove = 0; const si = (ok, s) => { prove++; if (!ok) { err++; if (err < 60) console.log('  NO  ' + (typeof s === 'function' ? s() : s)); } return ok; }, n1 = (x, d = 1) => x.toFixed(d).replace('.', ',');
let seme = 4711; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647, uno = (a) => a[Math.floor(caso() * a.length)];

// ---------------------------------------------------------------- veicoli: il catalogo e, se di elettriche non ce n'è ancora, due finte con i campi fissati
const FINTE = [
  { k: 'finta_e', n: 'Elettrica di prova', gen: 'elettrica', m: 1480, ev: { T: 260, P: 100 }, vl: 150, fin: 8.6, cx: 0.72, mu: 1.1, br: 0.95, cyl: 0, val: 21000 },
  { k: 'finta_e2', n: 'Elettrica a due motori di prova', gen: 'elettrica', m: 1850, ev: { T: 660, P: 360 }, vl: 260, fin: 6.5, cx: 0.72, mu: 1.4, br: 1.2, h: 0.45, tr: 'int', cyl: 0, val: 52000 },
];
function finta(v0, da = 'ponente') {
  const B = VEHICLES[VEH[da]], P = { ...B.P }, v = { ...v0, P, L: B.L, W: B.W, H: B.H, i: B.i, s: B.s }, wb = P.L - P.fa - P.ra, a = wb * 0.47, b = wb * 0.53, E = v.ev;
  v.finta = { ...CAR_SPEC, m: v.m, Iz: v.m * a * b * 0.84, a, b, h: v.h || 0.5, r: P.wr + 0.02, brake: 15500 * v.br * Math.max(0.75, v.m / 1280), hand: 8000 * Math.max(0.75, v.m / 1280), mu: v.mu, drag: 0.5 * (P.W * 2 * P.hr) / (1.86 * 1.42) * v.cx, roll: 190 * v.m / 1280, L: v.L, W: v.W, H: v.H,
    ...(v.tr === 'int' && { awd: 0.42 }), cyl: v.cyl, vlim: v.vl / 3.6, ev: E, gears: [1], final: v.fin, rev: 1, idle: 0, redline: 16000, limiter: 16300, cvt: true, eb: 4, tq: E.T / 345, used: 0.75, trac: 1.05, shiftTime: 0.01 };
  return v;
}
const TUTTI = VEHICLES.filter((v) => T.tunable(v)); if (!TUTTI.some((v) => v.ev)) TUTTI.push(...FINTE.map((v) => finta(v)));
const VV = TUTTI.filter((v) => !SOLO || SOLO.includes(v.k)), spec = (v) => v.finta || specOf(v.i);
const perf = (v, t) => { const S0 = spec(v); return perfOf(applyTune(S0, t, v), perfOf(S0).goal); };

// ---------------------------------------------------------------- 1) voci
{
  const VECCHIE = 'ecu asp cam sca tur vol nos fia cmb rap lsd awd alt mol bar ste dri gom fre leg ala cer vet neo'.split(' '), POS = { fia: [0, 1, 2, 3, 4, 5], rap: [-1, 0, 1], alt: [-2, -1, 0, 1], bar: [-2, -1, 0, 1, 2], cer: [0, 1, 2, 3, 4, 5, 6, 7, 8], neo: [0, 1, 2, 3, 4, 5, 6] };
  const ST0 = { ecu: 3, asp: 2, cam: 2, sca: 3, tur: 3, vol: 2, nos: 3, cmb: 2, lsd: 1, awd: 1, mol: 3, ste: 2, dri: 2, gom: 3, fre: 3, leg: 3, ala: 2, vet: 3 };
  si(VECCHIE.every((k, i) => TUNE[i].id === k), 'le voci di sempre hanno cambiato posto'); si(new Set(TUNE.map((q) => q.id)).size === TUNE.length, 'due voci con lo stesso id'); si(!TUNE.some((q) => q.id === 'pre'), 'pre è il segno delle elaborate di prima, non una voce');
  for (const [k, p] of Object.entries(POS)) si(p.every((x, i) => TUNE_BY[k].set[i][0] === x), `${k}: posizioni cambiate`); for (const [k, n] of Object.entries(ST0)) si(TUNE_BY[k].st.length === n, `${k}: stadi cambiati`);
  for (const q of TUNE) { if (q.st) si(q.k.length === q.st.length && q.k.every((x, i) => !i || x > q.k[i - 1]), `${q.id}: prezzi che non crescono`); if (q.set) si(q.set.some((p) => p[0] === q.def), `${q.id}: posizione iniziale inesistente`); if (q.cat === 'asp') si(Math.max(...q.k) < 0.05, `${q.id}: aspetto oltre il 5% della base`); }
}

// ---------------------------------------------------------------- 2) ogni stadio fa il suo lavoro
const presa = (S) => (S.trac || 1) * (S.awd ? 1.4 : 1);
const LAVORO = {   // [cosa si misura, più alto è meglio, guadagno minimo relativo]
  ...Object.fromEntries([...MOTORE, ...MOTORE_EV].map((k) => [k, [(S) => powerOf(S), 1, 0.004]])),
  vol: [(S) => -S.shiftTime + (S.launch || 0) / 1000, 1, 0], cmb: [(S) => S.shiftTime, 0, 0.05], lsd: [presa, 1, 0.01], awd: [presa, 1, 0.1], mol: [(S) => S.mu * (S.lean || (S.two ? 0.8 : 1)), 1, 0.004], ste: [(S) => S.steerK || 1, 1, 0.05], dri: [(S) => S.drift || 0, 1, 0],
  gom: [(S, p) => p.g, 1, 0.004], fre: [(S, p) => p.brk, 0, 0.005], leg: [(S) => S.m, 0, 0.02], ala: [(S) => S.down || 0, 1, 0], nos: [(S) => S.nos ? S.nos.cap * S.nos.push : 0, 1, 0], spu: [(S) => S.nos ? S.nos.cap * S.nos.push : 0, 1, 0],
};
const VEDI = new Set(['cer', 'vet', 'neo', 'fia', 'fin', 'dis', 'suo']); let stadi = 0, minimo = [9, ''], conta = {};
for (const v of VV) {
  const S0 = spec(v), g = genDi(v), P0 = perfOf(S0); conta[g] = (conta[g] || 0) + 1;
  for (const q of TUNE) {
    const max = stMax(q, v); if (!max || q.of) continue;
    si(itemsOf(v, q.cat).some((x) => x.id === q.id), `${v.k}: ${q.id} si può montare e non è nel menu`);
    const O = choices(v, {}, q.id), base = O.filter((o) => o.on); si(base.length === 1, `${v.k}: ${q.id}, di serie risultano montate ${base.length} scelte`);
    if (q.set) {
      const R = {}; for (const [s] of posti(q, v)) { const t = { [q.id]: q.ora || 1, [q.id + 'S']: s }, c = cleanTune(t, v); si(c[q.id] === (q.ora || 1) && c[q.id + 'S'] === s, `${v.k}: ${q.id} ${s} non resta nel salvataggio`); const S = applyTune(S0, t, v); R[s] = { S, p: perfOf(S, P0.goal) }; stadi++; }
      si(O.filter((o) => o.next[q.id]).length + (O.some((o) => o.on && !o.next[q.id]) && q.set.some((p) => p[1] === 'Di serie') ? 1 : 0) >= posti(q, v).length, `${v.k}: ${q.id}, mancano posizioni nel menu`);
      if (q.id === 'rap') for (const [come, B] of [['di serie', {}], ['col motore appena toccato', v.ev ? { inv: 1 } : { ecu: 1, asp: 1 }], ['col resto montato', (() => { const t = tutto(v); delete t.rap; delete t.rapS; return t; })()]]) {
        const [c, z, l] = [-1, 0, 1].map((s) => { const S = applyTune(S0, s ? { ...B, rap: 2, rapS: s } : B, v); return [perfOf(S, P0.goal).t, topOf(S) * 3.6]; }), tanto = z[0] < 5 || come === 'col resto montato';   // chi è già al limite delle gomme dai rapporti corti non può avere molto: basta che non perda
        si(z[0] >= 40 || c[0] < z[0] * (tanto ? 1.025 : 1), () => `${v.k}: rapporti corti ${come}, ${n1(c[0], 2)} s contro ${n1(z[0], 2)}`); si(l[1] > z[1] * 1.008, () => `${v.k}: rapporti lunghi ${come}, ${n1(l[1])} km/h contro ${n1(z[1])}`);
      }
      if (q.id === 'alt') { for (const [s, k] of [[-2, 1.03], [-1, 1.018]]) if (R[s]) si(R[s].S.mu > S0.mu * (k - 0.001) && R[s].S.h < S0.h, `${v.k}: assetto ${s} non tiene di più`); if (R[1]) si(R[1].S.wade > 0 && R[1].S.landK < 1, `${v.k}: rialzato non guada`); }
      if (q.id === 'bar') si(R[2].S.gF > R[-2].S.gF && R[0].S.rollK < 1, `${v.k}: barre a vuoto`);
      if (q.id === 'rec') si(R[-1].S.eb < S0.eb && R[1].S.eb > S0.eb, `${v.k}: recupero a vuoto`); if (q.id === 'suo') si(R[1].S.suo === 1 && R[3].S.suo === 3, `${v.k}: suono a vuoto`);
      continue;
    }
    const W = LAVORO[q.id]; if (!W) { si(VEDI.has(q.id), `${q.id}: il controllo non sa che cosa deve migliorare`); continue; }
    si(O.length === max + 1, `${v.k}: ${q.id}, ${O.length - 1} stadi nel menu, ammessi ${max}`);
    for (const [come, B] of [['da solo', {}], ['col resto montato', (() => { const t = tutto(v); delete t[q.id]; delete t[q.id + 'S']; return t; })()]]) {
      if (come !== 'da solo' && ['lsd', 'awd', 'vol', 'cmb'].includes(q.id)) continue; let a = null;
      for (let l = 0; l <= max; l++) {
        const S = applyTune(S0, l ? { ...B, [q.id]: l } : B, v), b = W[0](S, W[0].length > 1 ? perfOf(S, P0.goal) : null);
        if (l) { stadi++; const d = (b - a) * (W[1] ? 1 : -1) / Math.max(1e-9, Math.abs(a)); si(b !== a && d > 0 && (a === 0 || d >= W[2]), () => `${v.k}: ${q.id} ${l} ${come}, da ${a} a ${b}`); if ((MOTORE.includes(q.id) || MOTORE_EV.includes(q.id)) && d < minimo[0]) minimo = [d, `${v.k} ${q.id} ${l} ${come}`]; } a = b;
      }
    }
  }
}
console.log(`veicoli ${VV.length} (${Object.entries(conta).map(([k, n]) => (k === 'null' ? 'due ruote' : k) + ' ' + n).join(', ')}), stadi provati ${stadi}; guadagno più piccolo di un pezzo del motore ${n1(minimo[0] * 100, 2)}% (${minimo[1]})`);

// ---------------------------------------------------------------- 3) tetto
{
  let comb = 0; const righe = [];
  for (const v of VV) {
    const K = TETTO[genDi(v)], S0 = spec(v), P0 = powerOf(S0), M = v.ev ? MOTORE_EV : MOTORE; if (!K) { si(v.two, `${v.k}: genere ${genDi(v)} senza tetto`); continue; }
    { const a = topOf(S0) * 3.6, b = topOf(applyTune(S0, { cer: 1, cerS: 1 }, v)) * 3.6, c = topOf(applyTune(S0, { ecu: 1, inv: 1 }, v)) * 3.6; si(Math.abs(a - b) < 0.5 && c > a - 0.5, () => `${v.k}: di serie ${n1(a)} km/h, coi cerchi verniciati ${n1(b)}, con la mappa ${n1(c)}`); }   // (gt66) un pezzo che si vede soltanto non cambia la punta, uno del motore non la abbassa
    const pieno = powerOf(applyTune(S0, tutto(v), v)) / P0; si(pieno <= K * 1.0001, () => `${v.k}: tutto montato ${n1(pieno, 3)} volte, tetto ${K}`);
    if (!v.ev && M.some((id) => stMax(TUNE_BY[id], v))) { const senza = powerOf(applyTune(S0, { ...tutto(v), pre: 1 }, v)) / P0; si(Math.abs(pieno - Math.min(K, senza)) < 0.002, () => `${v.k}: tutto montato ${n1(pieno, 3)}, atteso ${n1(Math.min(K, senza), 3)}`); }
    for (let i = 0; i < 60; i++) {   // a caso, anche con stadi oltre quelli offerti
      const t = {}; for (const id of M) if (fits(TUNE_BY[id], v) && caso() < 0.6) t[id] = 1 + Math.floor(caso() * (caso() < 0.2 ? TUNE_BY[id].st.length : Math.max(1, stMax(TUNE_BY[id], v)))); if (!Object.keys(t).length) continue; comb++;
      const p = powerOf(applyTune(S0, t, v)) / P0; si(p <= K * 1.0001, () => `${v.k}: ${JSON.stringify(t)} ${n1(p, 3)} volte, tetto ${K}`);
      const amm = M.filter((id) => (t[id] || 0) < stMax(TUNE_BY[id], v)); if (amm.length && M.every((id) => (t[id] || 0) <= stMax(TUNE_BY[id], v))) { const id = uno(amm), q = powerOf(applyTune(S0, { ...t, [id]: (t[id] || 0) + 1 }, v)) / P0; si(q > p * 1.002, () => `${v.k}: ${id} in più su ${JSON.stringify(t)} non dà niente (${n1(p, 3)} e ${n1(q, 3)})`); }
    }
    if (TAB) { const p0 = perf(v, {}), p1 = perf(v, tutto(v)); righe.push(`${v.k.padEnd(13)} ${genDi(v).padEnd(10)} ${String(p0.cv).padStart(5)} > ${String(p1.cv).padStart(5)} cv   0-${p0.goal} ${n1(p0.t).padStart(5)} > ${n1(p1.t).padStart(5)} s   ${String(p0.top).padStart(4)} > ${String(p1.top).padStart(4)} km/h   tutto ${n1(tuneValue(tutto(v), v) / v.val, 2)} volte il valore`); }
  }
  console.log(`tetto di potenza: ${comb} combinazioni a caso`); if (TAB) console.log(righe.join('\n'));
}

// ---------------------------------------------------------------- 4) salvataggi di prima
// la regola e i conti della gt64, com'erano: il confronto è esatto. Qui dentro non si cambia niente
const prima = (() => {
  const at0 = (t, id, a) => (t[id] ? a[t[id] - 1] : 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const OK = { cmb: (v) => !v.cvt, awd: (v) => !v.big, alt: (v) => !v.big, dri: (v) => !v.big, neo: (v) => !v.big, ala: (v) => !v.big && !(v.P && (v.P.bed || v.P.cargo || v.P.cap)) }, DUE = new Set(['ecu', 'asp', 'cam', 'sca', 'vol', 'nos', 'fia', 'cmb', 'rap', 'mol', 'gom', 'fre', 'leg']);
  const VOCI = TUNE.slice(0, 24), monta = (q, v) => (v.two ? DUE.has(q.id) : true) && (!OK[q.id] || OK[q.id](v));
  const applica = (S0, t, v) => {
    if (isStock(t)) return S0; const S = { ...S0, tuned: true }, at = (id, ...a) => at0(t, id, a), has = (id) => t[id] > 0, pw = powerOf(S0) / (S0.m / 1000), g = clamp(1.25 - pw / 420, 0.5, 1.12), top0 = topOf(S0);
    S.tq = S0.tq * (1 + g * at('ecu', 0.08, 0.15, 0.22)) * (1 + g * at('asp', 0.04, 0.08)) * (1 + g * at('cam', 0.04, 0.08)) * (1 + g * at('sca', 0.04, 0.07, 0.11)); if (S0.eb) S.eb = S0.eb * Math.sqrt(S.tq / S0.tq);
    if (has('cam')) { const k = 1 + at('cam', 0.03, 0.06); S.redline = Math.round(S0.redline * k); S.limiter = Math.round(S0.limiter * k); S.tilt = at('cam', 0.1, 0.18); }
    if (has('tur')) S.turbo = { k: g * at('tur', 0.26, 0.44, 0.64), lo: at('tur', 0.05, 0.09, 0.14), lag: at('tur', 0.4, 0.65, 0.9), on: at('tur', 0.38, 0.45, 0.5) }; if (has('vol')) S.launch = at('vol', 500, 900); if (has('sca')) S.exh = t.sca;
    const drv = S0.two ? 75 : 0; S.m = (S0.m - drv) * (1 - at('leg', 0.05, 0.1, 0.16)) + drv + (has('awd') ? 45 : 0) + (has('tur') ? 12 : 0); S.Iz = S0.Iz * S.m / S0.m;
    const cut = (has('cmb') ? at('cmb', 0.62, 0.38) : 1) * (has('vol') ? at('vol', 0.9, 0.8) : 1); if (cut < 1) S.shiftTime = Math.max(Math.min(S0.shiftTime, 0.04), S0.shiftTime * cut); if (has('ala')) { S.down = S.m * at('ala', 3.2e-4, 6.2e-4); S.drag = S0.drag * (1 + at('ala', 0.03, 0.06)); }
    const pm = powerOf(S) / powerOf(S0), gT = S.gears[S.gears.length - 1], rev = S.redline * Math.PI / 30 / (gT * S.final) * S.r; if (pm > 1) { const free = topOf({ ...S, final: S.final * 0.7 }), f = Math.max(rev / Math.max(rev, free * 1.03), S0.redline / S.redline / Math.cbrt(pm)); S.final = S0.final * clamp(f, 0.7, 1); }
    if (has('rap')) S.final *= t.rapS < 0 ? 1.12 : t.rapS > 0 ? 0.88 : 1; if (has('lsd')) { S.trac = 1.05; S.used = 0.75; } if (has('awd')) S.awd = 0.42; S.vlim = Math.max(91, top0 + 6);
    let mu = 1 + at('gom', 0.05, 0.1, 0.16) + at('mol', 0.01, 0.02, 0.035); if (has('alt')) { const h = t.altS; S.h = S0.h * (h === -2 ? 0.78 : h === -1 ? 0.88 : h === 1 ? 1.12 : 1); mu += h === -2 ? 0.03 : h === -1 ? 0.018 : h === 1 ? -0.02 : 0; if (h === 1) { S.landK = 0.55; S.wade = 0.2; } } if (mu !== 1) S.mu = S0.mu * mu;
    if (has('gom')) S.B = S0.B * (1 + at('gom', 0.03, 0.06, 0.1)); let roll = 1 - at('mol', 0.18, 0.32, 0.45); if (has('bar')) roll *= 0.8; if (roll < 1) S.rollK = roll; let gF = 1, gR = 1; if (has('bar') && t.barS) { gF += 0.02 * t.barS; gR -= 0.02 * t.barS; } if (has('dri')) { S.drift = at('dri', 0.5, 1); gR *= at('dri', 0.97, 0.94); } if (gF !== 1) S.gF = gF; if (gR !== 1) S.gR = gR;
    if (has('ste')) S.steerK = at('ste', 1.25, 1.5); if (S0.two) { const a = Math.min(0.07, at('gom', 0.02, 0.04, 0.06) + at('mol', 0.005, 0.01, 0.015)); if (a) S.lean = 0.8 + a; if (has('mol')) S.leanW = 8.5 + at('mol', 0.5, 0.9, 1.3); }
    if (has('fre')) { S.brake = S0.brake * (1 + at('fre', 0.12, 0.24, 0.36)); S.hand = S0.hand * 1.1; S.brkK = 1 + at('fre', 0.03, 0.06, 0.1); } if (has('nos')) S.nos = { cap: at('nos', 3, 4.5, 6), push: at('nos', 2.6, 3.1, 3.6) * (v.big ? 0.4 : S0.two ? clamp(pw / 300, 0.45, 0.85) : 1), rec: at('nos', 30, 34, 38) };
    return S;
  };
  return { VOCI, monta, applica };
})();
{
  let casi = 0; const uguali = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) if (JSON.stringify(a[x]) !== JSON.stringify(b[x])) return x; return null; };
  for (const v of VV) {
    if (v.ev || v.vl) continue;   // elettriche e velocità limitata (gt69, la Bugiarda): nei salvataggi di allora non ce n'erano
    const S0 = spec(v), voci = prima.VOCI.filter((q) => prima.monta(q, v)); si(applyTune(S0, {}, v) === S0 && applyTune(S0, { pre: 1 }, v) === S0, `${v.k}: senza elaborazioni non è la scheda di serie`);
    for (let i = 0; i < 25; i++) {   // il primo è tutto al massimo, gli altri a caso; qualcuno senza motore
      const t = {}; for (const q of voci) { if (q.of || (i && caso() < 0.5) || (i % 5 === 4 && MOTORE.includes(q.id))) continue; t[q.id] = q.set ? 1 : i ? 1 + Math.floor(caso() * q.st.length) : q.st.length; if (q.set) t[q.id + 'S'] = uno(q.set)[0]; } casi++;
      const c = cleanTune(segnaPrima(JSON.parse(JSON.stringify(t))), v), pezzi = Object.keys(t).filter((k) => c[k] !== t[k]); si(!pezzi.length, () => `${v.k}: dal salvataggio di prima mancano ${pezzi}`);
      const d = uguali(applyTune(S0, c, v), prima.applica(S0, t, v)); si(!d, () => `${v.k}: elaborata prima, cambia ${d} con ${JSON.stringify(t)}`);
      si(JSON.stringify(cleanTune(c, v)) === JSON.stringify(c) && JSON.stringify(cleanTune(packTune(c), v)) === JSON.stringify(c), `${v.k}: salvare e riprendere cambia qualcosa`);
      // dal menu: il pezzo che c'è si vede montato, e toglierlo o cambiarne un altro non fa sparire il resto né la potenza di prima
      for (const q of voci) if (t[q.id] > 0 && !q.of) { const O = choices(v, c, q.id); si(itemsOf(v, q.cat, c).some((x) => x.id === q.id) && O.filter((o) => o.on).length === 1, () => `${v.k}: ${q.id} montato non si vede nel menu`); const via = uno(O).next, persi = Object.keys(c).filter((k) => k !== q.id && k !== q.id + 'S' && !(q.id === 'nos' && k === 'fiaS') && via[k] !== c[k]); si(!persi.length, () => `${v.k}: toccando ${q.id} spariscono ${persi}`); }
    }
  }
  console.log(`salvataggi di prima: ${casi} elaborazioni riprese uguali`);
}

// ---------------------------------------------------------------- 5) elettriche
const PIANO = { surfaceAt: () => 0, groundAt: () => 0, nearColliders: () => [], smash: () => null, smashWall: () => null, piersNear: () => [] }, DT = 1 / 60;
for (const v of VV.filter((q) => q.ev)) {
  const S0 = spec(v), mk = (S, u = 0) => { const c = new Car(PIANO, S); c.place(0, 0, 0); c.u = u; return c; }, vai = (c, s, o) => { for (let i = 0; i < s * 60; i++) { c.update(DT, { thr: 0, brk: 0, steer: 0, hand: 0, ...o }); c.events.length = 0; } return c; }, p0 = perf(v, {}), T1 = tutto(v), p1 = perf(v, T1), lim = v.vl || S0.vlim * 3.6;
  si(S0.gears.length === 1 && S0.cvt && S0.vlim > 0, `${v.k}: scheda non da elettrica`); si(!TUNE.some((q) => fits(q, v) && ['ecu', 'asp', 'cam', 'sca', 'tur', 'vol', 'nos', 'fia', 'cmb', 'awd'].includes(q.id)), `${v.k}: voci da motore a scoppio`); si(!MOTORE_EV.concat('spu', 'rec', 'suo').some((id) => stMax(TUNE_BY[id], v) === 0 && !(id === 'mo2' && v.tr === 'int')), `${v.k}: manca una voce elettrica`);
  si(p0.top <= lim + 1 && p0.top > lim * 0.98, `${v.k}: di serie ${p0.top} km/h, limite ${lim}`); const pt = Math.max(...posti(TUNE_BY.rap, v).map(([s]) => topOf(applyTune(S0, { ...T1, rapS: s }, v)) * 3.6), topOf(applyTune(S0, { leg: 3, rap: 2, rapS: 1 }, v)) * 3.6); si(pt <= lim * 1.0801, `${v.k}: elaborata ${n1(pt)} km/h, limite ${n1(lim * 1.08)}`);
  let c = vai(mk(S0), 0.5, { thr: 1 }); si(c.clutch === 1 && Math.abs(c.rpm - Math.abs(c.u / S0.r * c.ratio()) * 30 / Math.PI) < 900, `${v.k}: da ferma i giri non seguono le ruote`); vai(c, 40, { thr: 1 }); si(c.gear === 1 && c.rpm < S0.redline && c.kmh < lim + 1, `${v.k}: dopo 40 s ${n1(c.kmh)} km/h a ${Math.round(c.rpm)} giri in ${c.gear}`);
  const rall = (S) => { const q = mk(S, 25); vai(q, 0.5); const u = q.u, r = q.reg; vai(q, 1); return [(u - q.u) / 9.81, r]; }, R = [-1, 0, 1].map((s) => rall(applyTune(S0, { rec: 1, recS: s }, v))); si(R[0][0] < R[1][0] && R[1][0] < R[2][0] && R[2][0] < 0.6, `${v.k}: recupero ${R.map((r) => n1(r[0], 2))} g`); si(R[1][1] > 0.08 && R[0][1] < 0.08, `${v.k}: il recupero di serie non accende gli stop (${n1(R[1][1], 2)} g)`);
  c = vai(mk(S0, 25), 60); si(Math.abs(c.u) < 0.2, `${v.k}: a pedale alzato non si ferma (${n1(c.u, 2)} m/s)`); c = vai(mk(S0), 3, { brk: 1 }); si(c.gear === -1 && c.u < -2 && c.u > -9, `${v.k}: retromarcia a ${n1(c.u)} m/s`);
  const Sp = applyTune(S0, { spu: 3 }, v), a = vai(mk(Sp), 4, { thr: 1 }), b = vai(mk(Sp), 4, { thr: 1, nos: 1 }); si(b.u > a.u * 1.15 && Sp.nos.ev, `${v.k}: spunto a vuoto (${n1(a.u)} e ${n1(b.u)} m/s)`);
  const ric = (o) => { const q = mk(Sp, 30); q.nosK = 0; vai(q, 2, o); return q.nosK; }; si(ric({ thr: 0 }) > ric({ thr: 0.6 }) * 1.5, `${v.k}: rallentando lo spunto non si ricarica prima`);
  const l1 = ST.letture(vai(mk(S0), 2, { thr: 1 }), () => 0), l2 = ST.letture(vai(mk(S0, 25), 0.5), () => 0); si(l1.rosso === 1 && !l1.rec && l1.giri > 0.3 && l1.sotto === 'kW' && l2.rec, `${v.k}: strumenti ${JSON.stringify(l1)}`); si(v.finta || !L.exhaustOf(v.i, { sca: 3 }).length, `${v.k}: ha uno scarico`);
  console.log(`${v.k}: ${p0.cv} > ${p1.cv} cv, 0-${p0.goal} ${n1(p0.t)} > ${n1(p1.t)} s, ${p0.top} > ${p1.top} km/h (limite ${Math.round(lim)}), a pedale alzato ${R.map((r) => n1(r[0], 2)).join(' ')} g`);
}

// ---------------------------------------------------------------- 6) prezzi
{
  let lo = [99], hi = [0]; for (const v of VV) { if (v.two || genDi(v) === 'servizio' || v.big) continue; const r = tuneValue(tutto(v), v) / v.val; if (r < lo[0]) lo = [r, v.k]; if (r > hi[0]) hi = [r, v.k]; si(r >= 0.4 && r <= 2.7, `${v.k}: tutto montato costa ${n1(r, 2)} volte il valore`); for (const q of TUNE) if (q.cat === 'asp' && fits(q, v)) si(priceOf(q, q.k.length, v) <= tuneBase(v) * 0.05 + 10, `${v.k}: ${q.id} costa troppo`); }
  console.log(`tutto montato costa da ${n1(lo[0], 2)} (${lo[1]}) a ${n1(hi[0], 2)} (${hi[1]}) volte il valore`);
}

// ---------------------------------------------------------------- 7) quello che si vede
{
  const leggi = async (f) => { const b = fs.readFileSync(path.join(root, f)); return A.scomprimi(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, w = console.warn; console.warn = () => { };
  const F = A.leggiAuto(await leggi('data/auto.bin')); for (const k of Object.keys(F.H.forme)) { A.leggiVicina(k, await leggi(`data/auto/vicine/${k}.bin`)); A.leggiGuidata(k, await leggi(`data/auto/${k}.bin`)); } A.leggiCerchi(await leggi('data/auto/cerchi.bin')); console.warn = w;   // le auto disegnate, intere come quando si guidano
  const RC = new THREE.Raycaster(), box = (g) => { g.computeBoundingBox(); return g.boundingBox; }, piedi = []; let cerchi = 0;
  for (const v of VV) {
    if (v.finta || v.hero) continue; const M = V.driveModel(v.i, 0x883311); M.veh = v.i; const u = M.mat.userData.u, f0 = u.uFin.value.x; L.applyLook(M, {});
    for (const s of [2, 3]) { L.applyLook(M, { fin: 1, finS: s }); si(u.uFin.value.x === s, `${v.k}: finitura ${s} non presa`); M.mat.userData.u.uPaint.value.setHex(0x1d4fa3); si(u.uFin.value.x === s, `${v.k}: riverniciando la finitura si perde`); u.uPaint.value.setHex(0x883311); } L.applyLook(M, {}); si(u.uFin.value.x === f0, `${v.k}: la finitura di serie non torna`); if (v.two) continue;
    for (const [s] of posti(TUNE_BY.alt, v)) if (stMax(TUNE_BY.alt, v)) { L.applyLook(M, { alt: 1, altS: s }); si(v.P.y0 + M.rideY >= 0.0599, `${v.k}: assetto ${s}, ${n1((v.P.y0 + M.rideY) * 100)} cm da terra`); } L.applyLook(M, {});
    const G0 = M.wheels.map((q) => q.spin.geometry), B0 = G0.map((g) => box(g).clone());
    if (stMax(TUNE_BY.dis, v)) for (const [s, n] of TUNE_BY.dis.set) { if (!s) continue; L.applyLook(M, { dis: 1, disS: s, cer: 1, cerS: 4 }); cerchi++; M.wheels.forEach((q, i) => { const B = box(q.spin.geometry); si(q.spin.geometry !== G0[i], `${v.k}: cerchi ${n} non montati`); si(Math.abs(B.max.y - v.P.wr) < 0.012 && Math.max(B.max.x, -B.min.x) < Math.max(B0[i].max.x, -B0[i].min.x) + 0.012, `${v.k}: cerchi ${n} fuori misura (${n1(B.max.y * 100)} cm di raggio, ${n1(Math.max(B.max.x, -B.min.x) * 100)} di lato)`); }); }
    L.applyLook(M, {}); si(M.wheels.every((q, i) => q.spin.geometry === G0[i]), `${v.k}: tolti i cerchi non tornano quelli di serie`);
    const body = new THREE.Mesh(M.group.children[0].geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); body.updateMatrixWorld(true);
    for (let l = 1; l <= stMax(TUNE_BY.ala, v); l++) {   // piedi: i punti più bassi dei due sostegni neri, contro la lamiera sotto
      L.applyLook(M, { ala: l }); const o = M.group.userData.look.ala; if (!si(!!o, `${v.k}: alettone ${l} non montato`)) continue; if (M.dis && l === 1 && M.ala) continue;   // il labbro prolungato è quello di serie, già posato
      const p = o.geometry.attributes.position.array, c = o.geometry.attributes.color.array; for (const s of [1, -1]) {
        let y = 9, Q = []; for (let i = 0; i < p.length; i += 3) if (p[i] * s > 0.1 && Math.abs(p[i]) < v.P.W * 0.75 && c[i] < 0.1) y = Math.min(y, p[i + 1]); for (let i = 0; i < p.length; i += 3) if (p[i] * s > 0.1 && Math.abs(p[i]) < v.P.W * 0.75 && c[i] < 0.1 && p[i + 1] < y + 0.002) Q.push([p[i], p[i + 2]]);
        let d = [9, -9]; for (const [x, z] of Q) { RC.set(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0)); const h = RC.intersectObject(body, false)[0]; const e = h ? h.point.y - y : -1; d = [Math.min(d[0], e), Math.max(d[1], e)]; } piedi.push([v.k, l, d, !!M.dis]);
      }
    } L.applyLook(M, {});
  }
  const male = piedi.filter(([, , d]) => d[1] < 0.005); for (const [k, l, d] of male) si(false, `${k}: alettone ${l}, i piedi non toccano la lamiera (da ${n1(d[0] * 100)} a ${n1(d[1] * 100)} cm)`); si(true, '');
  for (const [k, l, d, dis] of piedi) if (dis) si(d[1] >= 0.005 && d[1] <= 0.06, `${k}: alettone ${l}, piedi nella lamiera da ${n1(d[0] * 100)} a ${n1(d[1] * 100)} cm`);
  if (TAB) console.log(piedi.map(([k, l, d]) => `${k} ${l} ${n1(d[0] * 100)}/${n1(d[1] * 100)}`).join(', '));
  console.log(`alla vista: ${cerchi} cerchi montati, ${piedi.length / 2} alettoni posati`);
}
console.log(err ? `${err} errori su ${prove} prove` : `tutto a posto: ${prove} prove`); process.exit(err ? 1 : 0);
