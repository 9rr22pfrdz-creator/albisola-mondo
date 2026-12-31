// Prova del controller (gt66) con un controller finto: navigator.getGamepads è sostituito prima che il gioco parta, e in ogni schema,
// in ogni contesto, si preme un tasto per volta (un colpetto, poi tenuto) e si guarda TUTTO quello che ne esce: deve essere quello
// atteso e nient'altro (nessun tasto fa due cose, nessuna azione manca). Poi menu, mappa, ruota delle armi, collegare e scollegare,
// il telefono coi pulsanti che spariscono, le disposizioni non standard.
//   python3 -m http.server 8703 &  ;  GT_URL=http://localhost:8703 node tools/pad.cjs [computer|telefono] [cartella per le schermate]
// PARTE=schemi, menu o gioco ne fa un terzo, SCHEMA=classico un solo schema, FOTO=8-ruota,9-piedi solo quelle schermate, TUTTO=1 stampa anche quello che va bene. Serve Playwright con Chromium. Il gioco è fermo: i fotogrammi li fa la prova, così il risultato è sempre lo stesso.
const { chromium } = require('playwright'); const URL = process.env.GT_URL || 'http://localhost:8703', CHI = process.argv[2] || 'computer', OUT = process.argv[3] || '', TEL = CHI === 'telefono';

// che cosa deve succedere: tasto: [col colpetto, tenendolo un secondo]. Scritto a mano, apposta: non si legge dallo schema
const comuni = { start: ['menu'], vista: ['mappa', 'foto'], su: ['accetta?mappa'], giu: ['rifiuta?camera', 'rifiuta?'], dx: ['', 'strada'], r3: ['dietro'] };
const piedi = { ...comuni, su: ['accetta?'], a: ['salta'], b: ['ricarica'], x: ['pugno'], y: ['sali'], lb: ['fondina', 'ruota'], rb: ['ricarica'], lt: ['mira'], rt: ['spara'], l3: ['scatto'], sx: [''] };
const mira = { ...piedi, y: ['scambia'], dx: ['bersDx'], sx: ['bersSx'], l3: [''], lt: null };
const auto = { ...comuni, su: ['accetta?'], giu: ['rifiuta?camera', 'rifiuta?ritirati?'], a: ['mano'], b: ['fari'], x: [''], y: ['sali'], lb: ['marciaGiu'], rb: ['marciaSu'], lt: ['freno'], rt: ['gas'], l3: ['clacson'], sx: ['radioVia', 'radio'] };
const volo = { ...auto, a: [''], b: ['timoneDx'], x: ['timoneSx'], lb: [''], rb: [''], l3: [''] };
const scambia = (o) => { const r = { ...o }; for (const [p, q] of [['lt', 'rt'], ['l3', 'r3'], ['lb', 'rb']]) { r[p] = o[q]; r[q] = o[p]; } return r; };
const caduta = { start: ['menu'], vista: ['mappa', 'foto'], giu: ['rifiuta?camera', 'rifiuta?'], su: ['accetta?'], dx: [''], sx: [''], a: ['apri'], y: ['apri'], b: [''], x: ['ali'], lb: [''], rb: [''], l3: [''], r3: ['dietro'], lt: ['frenoSx'], rt: ['frenoDx'] };
const D = { piedi, mira, auto, moto: auto, bici: { ...auto, a: ['gas'], x: ['mano'], b: [''], sx: [''] }, barca: { ...auto, a: [''], lb: [''], rb: [''] }, aereo: volo, elicottero: volo, caduta };
const pComuni = { start: ['menu'], vista: ['camera'], su: ['accetta?mappa'], giu: ['strada'], y: ['sali'], b: ['dietro'], r3: [''] };
const pPiedi = { ...pComuni, a: ['scatto'], x: ['salta'], lt: ['mira'], rt: ['spara'], rb: ['ricarica'], lb: ['arma+'], dx: ['arma+'], sx: ['arma-'], l3: [''] };
const pAuto = { ...pComuni, a: ['mano'], x: ['nos'], l3: ['clacson'], lb: ['marciaGiu'], rb: ['marciaSu'], sx: ['radioPrec'], dx: ['radioSucc'], lt: ['freno'], rt: ['gas'] };
const pVolo = { ...pAuto, a: [''], x: [''], l3: [''], lb: ['timoneSx'], rb: ['timoneDx'] };
const ATTESI = {
  predefinito: D,
  classico: { ...D, piedi: { ...piedi, a: ['scatto'], x: ['salta'], b: ['pugno'], l3: ['ricarica'] }, mira: { ...mira, a: [''], x: ['salta'], b: ['pugno'], l3: ['ricarica'] }, auto: { ...auto, b: [''], x: ['fari'] }, moto: { ...auto, b: [''], x: ['fari'] }, barca: { ...D.barca, b: [''], x: ['fari'] } },
  mancino: { ...D, piedi: scambia(piedi), mira: { ...scambia(mira) }, auto: { ...scambia(auto), lb: ['marciaGiu'], rb: ['marciaSu'] }, moto: { ...scambia(auto), lb: ['marciaGiu'], rb: ['marciaSu'] }, bici: { ...scambia(D.bici), lb: ['marciaGiu'], rb: ['marciaSu'] }, barca: scambia(D.barca), aereo: scambia(volo), elicottero: scambia(volo), caduta: { ...scambia(caduta), lt: ['frenoSx'], rt: ['frenoDx'] } },
  prima: { piedi: pPiedi, mira: { ...pPiedi, lb: ['bersDx'], lt: null, a: [''] }, auto: pAuto, moto: pAuto, bici: { ...pAuto, x: [''], sx: [''], dx: [''] }, barca: { ...pAuto, a: [''], lb: [''], rb: [''] }, aereo: pVolo, elicottero: pVolo,
    caduta: { start: ['menu'], vista: ['camera'], su: ['accetta?mappa'], giu: [''], dx: [''], sx: [''], a: ['apri'], y: ['apri'], b: ['dietro'], x: ['ali'], lb: [''], rb: [''], l3: [''], r3: [''], lt: [''], rt: [''] } },
};

// controller finto: P.g è quello che vede il gioco
const FINTO = () => {
  // disegnare con la CPU è lentissimo: si disegna davvero solo per le schermate
  window.__cieco = true; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const G = WebGL2RenderingContext.prototype, f = G[k]; G[k] = function (...a) { if (!window.__cieco) f.apply(this, a); }; }
  const B = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, vista: 8, start: 9, l3: 10, r3: 11, su: 12, giu: 13, sx: 14, dx: 15 };
  const nuovo = (id = 'Controller finto (STANDARD GAMEPAD)', index = 0) => ({ id, index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibra: 0, vibrationActuator: { playEffect(t, o) { P.vibra.push(o); return Promise.resolve('complete'); } } });
  const P = window.__P = { L: [], vibra: [], B, nuovo, tasto(k, v = 1, g = P.L[0]) { g.buttons[B[k]] = { pressed: v > 0, value: v }; }, leva(lx = 0, ly = 0, rx = 0, ry = 0, g = P.L[0]) { g.axes = [lx, ly, rx, ry]; }, via(g = P.L[0]) { g.axes = g.axes.map(() => 0); g.buttons = g.buttons.map(() => ({ pressed: false, value: 0 })); } };
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => P.L });
};

// dentro la pagina: spie sulle azioni e un passo di gioco alla volta
const SPIE = () => {
  const g = window.__game, P = window.__P, J = g.JOY, H = g.PAD.H, F = window.__F = new Set(), dt = 1 / 60, $ = (s) => document.querySelector(s); let vero = false;
  for (const [k, n] of Object.entries({ toggleMenu: 'menu', toggleFoot: 'sali', cycleCam: 'camera', resetCar: 'strada', mapOpen: 'mappa', fari: 'fari' })) { const f = H[k]; H[k] = (...a) => { F.add(n); if (vero) f(...a); }; }
  { const f = H.hornSet; H.hornSet = (on) => { if (on) F.add('clacson'); if (vero) f(on); }; const q = H.radioApri; H.radioApri = (on) => { if (on) F.add('radio'); if (vero) q(on); }; }
  for (const [s, n] of [['#rNext', 'radioSucc'], ['#rPrev', 'radioPrec'], ['#rPlay', 'radioVia']]) $(s).click = () => F.add(n);
  { const f = H.fotoVai; H.fotoVai = () => { F.add('foto'); return vero && f(); }; const t = g.SFIDE.tuta, q = t.tasto; t.tasto = () => { F.add('ali'); return vero && q.call(t); }; }   // (gt71)
  const A = g.ACT; A.key = () => { F.add('accetta?'); return false; }; A.rifiuta = () => { F.add('rifiuta?'); return false; }; { const b = A.busy.bind(A); A.busy = () => { F.add('ritirati?'); return b(); }; window.__busy = b; }
  g.car.shift = (d) => F.add(d > 0 ? 'marciaSu' : 'marciaGiu');
  const U = g.hero.update; g.hero.update = (t, w) => { if (vero) return U.call(g.hero, t, w); if (w.sprint) F.add('scatto'); if (w.jump) F.add('salta'); };
  const R = g.ARM, AS = R.aimStep, S0 = R.select, N0 = R.next; let chi = '';
  R.aimStep = (t, C) => { if (C.aim) F.add('mira'); if (C.fire || C.firePress) F.add('spara'); if (C.reload) F.add('ricarica'); if (C.next) F.add(C.next > 0 ? 'bersDx' : 'bersSx'); if (vero) AS.call(R, t, C); };
  R.select = (k) => { F.add('arma:' + k); if (vero) S0.call(R, k); }; R.next = (d = 1) => { F.add(d > 0 ? 'arma+' : 'arma-'); if (vero) N0.call(R, d); };
  { const W = g.VOL, sc = W.scende, ap = W.apri; W.scende = (t, x, y) => { if (vero) return sc.call(W, t, x, y); if (x < -0.5) F.add('frenoSx'); if (x > 0.5) F.add('frenoDx'); return true; }; W.apri = () => { F.add('apri'); return vero ? ap.call(W) : false; }; }
  const O = g.RUOTA.apri; g.RUOTA.apri = () => { F.add('ruota'); O.call(g.RUOTA); };
  const passo = window.__passo = (n = 1) => {
    for (let i = 0; i < n; i++) {
      g.padTick(dt); g.RUOTA.passo(dt); if (g.ST.paused) continue; g.readInput(dt); const I = g.inp;
      if (g.ST.mode === 'car') { if (g.car.S.volo) { if (I.yaw > 0.5) F.add('timoneDx'); if (I.yaw < -0.5) F.add('timoneSx'); } if (I.thr > 0.02) F.add('gas'); if (I.brk > 0.3) F.add('freno'); if (I.hand > 0.5) F.add('mano'); if (I.nos) F.add('nos'); if (I.wh) F.add('impenna'); } else { g.updateFoot(dt); if (g.hero.atk) { F.add('pugno'); g.hero.atk = null; } }
      if (g.ST.look === 1) F.add('dietro');
    }
  };
  window.__vero = (v) => { vero = v; };
  // un tasto: colpetto (0,1 s) o tenuto (1 s); torna quello che è successo
  window.__premi = (k, tenuto, prima = {}) => {
    P.via(); for (const q in prima) if (q !== 'leva') P.tasto(q, prima[q]); if (prima.leva) P.leva(...prima.leva); passo(30); F.clear(); P.tasto(k, 1); passo(tenuto ? 60 : 6); P.tasto(k, 0); passo(12); const r = [...F].sort(); P.via(); passo(40); F.clear(); return r;
  };
};

// un contesto: ci si mette e si provano tutti i tasti
const CONTESTO = ([ctx, att]) => {
  const g = window.__game, err = [], ST = g.ST, R = g.ARM; let n = 0; ST.paused = false; g.CMD.pad = true; window.__vero(false); g.car.auto = false; const V = { auto: 'maestrale', moto: 'falco', bici: 'mtb', barca: 'ricciola', aereo: 'rondine', elicottero: 'calabrone' };
  const foot = ctx === 'piedi' || ctx === 'mira' || ctx === 'caduta'; ST.mode = foot ? 'foot' : 'car'; document.body.classList.toggle('foot', foot); const v = window.__game.VOL; v.para.on = ctx === 'caduta'; v.para.fase = ctx === 'caduta' ? 1 : 0; R.aiming = ctx === 'mira';
  if (V[ctx]) { g.ride(V[ctx]); g.car.S.nos = ctx === 'auto' || ctx === 'moto' ? g.car.S.nos : 0; }
  if (foot) { for (const k of ['bat', 'pistol', 'smg']) R.inv[k] = Math.max(1, R.inv[k]); R.inv.pistol = R.inv.smg = 90; R.clip.pistol = R.clip.smg = 5; R.cur = 'pistol'; g.PAD.ult = 'smg'; g.PAD.cur = 'pistol'; g.hero.swim = false; g.hero.ground = true; g.hero.stun = 0; g.hero.down = 0; }
  const mir = Object.keys(att).find((k) => att[k] === null), scatta = { leva: ctx === 'piedi' ? (g.OPT_ && g.OPT_.padS === 'mancino' ? [0, 0, 0, -1] : [0, -1, 0, 0]) : undefined };
  const norma = (L) => { const S = new Set(L); if (ctx === 'mira') { S.delete('mira'); } if (ctx === 'piedi' || ctx === 'mira') { if (S.has('arma:fist')) { S.delete('arma:fist'); S.add('fondina'); } if (S.has('arma:smg')) { S.delete('arma:smg'); S.add('scambia'); } if (S.has('arma:pistol')) S.delete('arma:pistol'); } return [...S].sort().join(' '); };
  for (const k in att) {
    if (att[k] === null) continue; const prima = {}; if (mir) prima[mir] = 1; if (scatta.leva) prima.leva = scatta.leva;
    for (const t of [false, true]) {
      R.cur = 'pistol'; g.PAD.cur = 'pistol'; g.PAD.ult = 'smg'; const at = att[k][t && att[k].length > 1 ? 1 : 0], vuole = (at.match(/[a-zA-Z]+[?+-]?/g) || []).sort().join(' '); let ha = norma(window.__premi(k, t, prima)); n++;
      if (ha !== vuole) err.push(`${ctx} · ${k} ${t ? 'tenuto' : 'colpetto'}: atteso «${vuole}», successo «${ha}»`);
    }
  }
  return { n, err };
};

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: TEL ? { width: 844, height: 390 } : { width: 1280, height: 760 }, hasTouch: TEL, isMobile: TEL })).newPage(); p.setDefaultTimeout(200000);
  // aspetta il tempo chiesto E i fotogrammi che ci starebbero: su un computer lento un colpetto dura comunque più di un fotogramma
  const attesa = (ms) => p.evaluate((m) => new Promise((ok) => { const t = performance.now(); let n = Math.ceil(m / 50) + 1; const f = () => { if (--n <= 0 && performance.now() - t >= m) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
  const T0 = Date.now(), SOLO = process.env.FOTO ? process.env.FOTO.split(',') : null; let bad = 0, tot = 0; const dice = (ok, t) => { tot++; if (!ok) bad++; if (!ok || process.env.TUTTO) console.log((ok ? '  bene  ' : '  MALE  ') + t + (process.env.TUTTO ? `  [${Math.round((Date.now() - T0) / 1000)} s]` : '')); }, foto = async (n) => { if (!OUT || (SOLO && !SOLO.includes(n))) return; await p.evaluate(() => new Promise((ok) => { { const M = window.__game.MAP; if (M && M.open) M.dV = true; } window.__cieco = false; requestAnimationFrame(() => requestAnimationFrame(ok)); })); await p.screenshot({ path: `${OUT}/${CHI}-${n}.png` }); await p.evaluate(() => { window.__cieco = true; }); };
  p.on('console', (m) => { if (process.env.TUTTO && m.type() === 'log') console.log('  pagina: ' + m.text()); }); p.on('pageerror', (e) => { bad++; console.log('  ERRORE ' + e.message + ' ' + (e.stack || '').split('\n')[1]); });
  await p.addInitScript(FINTO); await p.addInitScript(() => { if (!localStorage.getItem('albgt.opt')) localStorage.setItem('albgt.opt', JSON.stringify({ radioOff: true })); });
  await p.goto(URL + '/index.html?q=low'); await p.waitForFunction(() => window.__game && document.querySelector('#loading').classList.contains('done')); await p.waitForTimeout(800);
  // schermata iniziale: si collega, compaiono i suoi tasti, si parte col tasto in basso, e quel tasto in auto non tira il freno a mano
  await p.evaluate(() => { window.__P.L = [window.__P.nuovo()]; }); await p.waitForTimeout(500); await p.evaluate(() => window.__P.tasto('dx', 1)); await p.waitForTimeout(400); await p.evaluate(() => window.__P.via()); await p.waitForTimeout(300);
  dice(await p.evaluate(() => /gas/.test(document.querySelector('#startHelp').textContent) && document.querySelectorAll('#startHelp .tasto').length > 4), 'schermata iniziale coi tasti del controller'); await foto('0-inizio');
  await p.evaluate(() => window.__P.tasto('a', 1)); await p.waitForFunction(() => window.__game.ST.started); await p.waitForTimeout(600); dice(await p.evaluate(() => window.__game.inp.hand === 0), 'il tasto che fa partire il gioco non tira il freno a mano'); await p.evaluate(() => window.__P.via()); await p.waitForTimeout(1500);
  dice(await p.evaluate(() => document.body.classList.contains('pad')), 'col controller in mano lo schermo lo sa');
  if (TEL) dice(await p.evaluate(() => getComputedStyle(document.querySelector('#touch')).display === 'none' && getComputedStyle(document.querySelector('#bMenu')).display !== 'none'), 'telefono: spariti pulsanti e zone di tocco, resta il menu');
  await foto('1-auto');
  await p.evaluate(() => { window.__game.ST.bg = true; }); await p.waitForTimeout(300); await p.evaluate(SPIE);
  for (const sch of Object.keys(ATTESI)) {
    if ((process.env.SCHEMA && process.env.SCHEMA !== sch) || (process.env.PARTE && process.env.PARTE !== 'schemi')) continue; await p.evaluate((s) => { const g = window.__game; g.JOY.opt().padS = s; g.JOY.cache = {}; g.OPT_ = g.JOY.opt(); }, sch); let n = 0, e = [];
    for (const c of Object.keys(ATTESI[sch])) { const r = await p.evaluate(CONTESTO, [c, ATTESI[sch][c]]); n += r.n; e.push(...r.err); }
    tot += n; bad += e.length; console.log(`schema ${sch}: ${n} prove, ${e.length ? e.length + ' sbagliate' : 'a posto'}`); for (const t of e) console.log('  MALE  ' + t);
  }
  // il resto si prova con le azioni vere
  await p.evaluate(() => { const g = window.__game; g.JOY.opt().padS = 'predefinito'; g.VOL.para.on = false; g.VOL.para.fase = 0; g.ST.mode = 'car'; g.ST.bg = false; window.__vero(true); window.__P.via(); document.body.classList.remove('foot'); g.ride('maestrale'); }); await attesa(700);
  const ev = (f, a) => p.evaluate(f, a), premi = async (k, ms = 120, dopo = 260) => { await ev((q) => window.__P.tasto(q, 1), k); await attesa(ms); await ev((q) => window.__P.tasto(q, 0), k); await attesa(dopo); };
  if (!process.env.SCHEMA && (!process.env.PARTE || process.env.PARTE === 'menu')) {
    // clacson e NOS: decide il gas quando si preme
    const l3 = (gas, nos) => ev(([gs, ns]) => { const g = window.__game, P = window.__P; g.ST.bg = true; g.car.S.nos = ns; g.car.nosK = 1; P.via(); window.__passo(10); window.__F.clear(); if (gs) P.tasto('rt', 1); window.__passo(10); P.tasto('l3', 1); window.__passo(20); if (!gs) P.tasto('rt', 1); window.__passo(20); const r = [...window.__F].filter((q) => q !== 'gas' && q !== 'mano').join(' '); P.via(); window.__passo(10); return r; }, [gas, nos]);
    dice(await l3(true, 1) === 'nos', 'NOS montato e gas giù: NOS'); dice(await l3(false, 1) === 'clacson', 'NOS montato ma senza gas: clacson, e resta clacson anche dando gas'); dice(await l3(true, 0) === 'clacson', 'senza NOS: clacson');
    // impennata con la levetta indietro
    dice(await ev(() => { const g = window.__game, P = window.__P; g.ride('falco'); P.via(); P.tasto('rt', 1); P.leva(0, 0.2); window.__passo(20); const a = g.inp.peso; P.leva(0, 1); window.__passo(10); const b = g.inp.peso; P.leva(0, -1); window.__passo(10); const c = g.inp.peso; P.via(); window.__passo(20); const d = g.inp.peso; g.ride('maestrale'); return a === 0 && b < -0.9 && c > 0.9 && d === 0; }), 'in moto, levetta indietro e avanti: il peso di chi guida (impennata col gas, stoppie col freno)');
    // fari
    dice(await ev(() => { const g = window.__game, P = window.__P, L = []; for (let i = 0; i < 3; i++) { P.tasto('b', 1); window.__passo(5); P.via(); window.__passo(5); L.push(g.ST.fari); } return new Set(L).size === 3 && L[2] === 'auto'; }), 'fari: tre stati, e al terzo colpo di nuovo automatici');
    // un quarto di secondo sul dorsale: si apre la ruota e lasciandola resta l'arma che si ha, senza finire anche in fondina. E la radio: si apre e basta
    dice(await ev(() => { const g = window.__game, P = window.__P, A = g.ARM; g.ST.bg = true; for (const k of ['pistol', 'smg']) A.give(k); A.cur = 'pistol'; const r = []; g.ST.mode = 'foot'; P.via(); window.__passo(30); window.__F.clear(); for (const n of [9, 11, 13, 15, 17, 22]) { A.cur = 'pistol'; window.__F.clear(); P.tasto('lb', 1); window.__passo(n); P.via(); window.__passo(20); r.push(window.__F.has('ruota') + '|' + A.cur); } g.ST.mode = 'car'; P.via(); window.__passo(30); for (const n of [9, 13, 15, 22]) { window.__F.clear(); P.tasto('sx', 1); window.__passo(n); P.via(); window.__passo(5); r.push(window.__F.has('radio') + '/' + window.__F.has('radioVia')); } g.ARM.cur = 'fist'; g.ST.bg = false; const ok = r.every((q) => q === 'false|fist' || q === 'true|pistol' || q === 'true/false' || q === 'false/true'); if (!ok) console.log(r.join(' ')); return ok; }), 'tocco e tenuto sullo stesso tasto: mai tutti e due, mai nessuno');
    // il gas tenuto durante una pausa vale ancora dopo
    await ev(() => window.__P.tasto('rt', 1)); await attesa(300); await premi('start'); await premi('start'); await attesa(200); dice(await ev(() => !window.__game.PAUSA.open && window.__game.inp.thr > 0.5), 'pausa e ripresa col gas tenuto: c\'è ancora'); await ev(() => { window.__P.via(); window.__game.car.u = 0; }); await attesa(200);
    // proposta: rifiuta e accetta veri
    dice(await ev(() => { const g = window.__game, A = g.ACT, K = Object.getPrototypeOf(A); delete A.key; delete A.rifiuta; const m = A.marks[0]; A.offer = { m, t: 'x', s: 'y', btn: 'z' }; A.st = ''; const P = window.__P; let cam = g.ST.cam; P.tasto('giu', 1); window.__passo(5); P.via(); window.__passo(5); return A.no === m && !A.offer && g.ST.cam === cam; }), 'croce giù con una proposta: la rifiuta e non cambia camera');
    await ev(() => { const g = window.__game; g.ACT.no = null; g.ST.bg = false; }); await attesa(300);
    // menu: si apre, si gira, si chiude, e i tasti che lo chiudono non fanno altro
    await premi('start'); dice(await ev(() => window.__game.PAUSA.open), 'Start apre il menu'); await foto('2-menu');
    for (let i = 0; i < 5; i++) await premi('rb'); dice(await ev(() => window.__game.PAUSA.fatte[window.__game.PAUSA.s].id === 'opzioni'), 'dorsale destro: sezione dopo');
    dice(await ev(() => { const M = window.__game.PAUSA; const i = M.V.findIndex((v) => v.g === 'Controller' && v.t === 'Schema'); M.segna(i); return i > 0; }), 'opzioni del controller'); await foto('3-opzioni');
    await premi('dx'); dice(await ev(() => window.__game.JOY.opt().padS === 'classico'), 'croce destra cambia lo schema'); await premi('sx'); dice(await ev(() => window.__game.JOY.opt().padS === 'predefinito'), 'croce sinistra torna indietro');
    await premi('rb'); await foto('4-comandi'); await premi('giu'); await premi('a'); dice(await ev(() => window.__game.PAUSA.cima.p.t === 'Controller'), 'pagina Controller'); await foto('5-controller');
    { const lunga = () => ev(() => { const D = document.querySelector('#pzDet'); return [D.scrollHeight > D.clientHeight + 6, /Scorri/.test(document.querySelector('#pzTasti').textContent), D.scrollTop]; }), [l, sc] = await lunga(); await ev(() => window.__P.leva(0, 0, 0, 1)); await attesa(400); const t = (await lunga())[2]; await ev(() => window.__P.leva(0, 0, 0, 0)); dice(l === sc && t > 0 === l, 'scheda lunga: si dice con che cosa si scorre, e scorre'); }
    for (const [i, n] of [[1, 'piedi'], [3, 'auto'], [7, 'aereo'], [12, 'menu']]) { await ev((k) => window.__game.PAUSA.segna(k), i); await attesa(80); await foto('5-' + n); }
    await ev(() => { window.__game.JOY.opt().padG = 'forme'; window.__game.PAUSA.segna(1); window.__game.PAUSA.disegna(); }); await foto('6-forme'); await ev(() => { window.__game.JOY.opt().padG = 'posizione'; window.__game.PAUSA.disegna(); }); await foto('6-posizione'); await ev(() => { window.__game.JOY.opt().padG = 'auto'; });
    if (TEL) { await ev(() => { window.__game.PAUSA.segna(1); window.__P.leva(0, 0, 0, 1); }); await attesa(500); dice(await ev(() => document.querySelector('#pzDet').scrollTop > 30), 'la levetta destra scorre il riquadro lungo'); await ev(() => window.__P.via()); }
    dice(await ev(() => { const E = document.querySelector('#pzDet'); return E.scrollWidth <= E.clientWidth + 1; }), 'il riquadro del controller sta nella sua colonna');
    await premi('b'); await ev(() => window.__F.clear()); await ev(() => window.__P.tasto('b', 1)); await attesa(500); dice(await ev(() => !window.__game.PAUSA.open && !window.__F.has('fari') && !window.__game.ST.paused), 'il tasto che chiude il menu, tenuto, non tocca i fari'); await ev(() => window.__P.via()); await attesa(200);
    // mappa
    await premi('vista'); dice(await ev(() => window.__game.MAP.open), 'Vista apre la mappa'); const z0 = await ev(() => [window.__game.MAP.s, window.__game.MAP.x]); await ev(() => window.__P.leva(1, 0)); await attesa(400); await ev(() => window.__P.via()); await premi('rt', 200); const z1 = await ev(() => [window.__game.MAP.s, window.__game.MAP.x]); dice(z1[0] > z0[0] && z1[1] > z0[1], 'mappa: levetta sposta, grilletto ingrandisce'); await foto('7-mappa');
    // (gt73) croce: categorie, tipi, posti; R3 alto o inclinata, L3 torna su di te, X segnaposto, A porta, A sulla destinazione toglie
    // (gt75) la levetta destra gira: da lontano no, da vicino sì; allontanandosi la mappa si raddrizza da sola
    { const R = () => ev(() => [window.__game.MAP.s, window.__game.MAP.rot]), tieni = async (k, f) => { await ev((k) => window.__P.tasto(k, 1), k); for (let i = 0; i < 60; i++) { if (f(await R())) break; await attesa(100); } await ev(() => window.__P.via()); await attesa(200); }, gira = async (x) => { await ev((x) => window.__P.leva(0, 0, x, 0), x); await attesa(600); await ev(() => window.__P.via()); await attesa(200); return (await R())[1]; };
      await tieni('lt', (q) => q[0] < 0.75); dice(await gira(1) === 0, 'mappa: da lontano la levetta destra non gira'); await tieni('rt', (q) => q[0] > 3.4); const a = await gira(1); dice(a < -0.4, 'da vicino gira, a destra: ' + a.toFixed(2)); const b = await gira(-0.6); dice(b > a, 'e torna indietro: ' + b.toFixed(2)); await foto('7-mappa-girata');
      await gira(1); await tieni('lt', (q) => q[0] < 0.75); let r = 1; for (let i = 0; i < 40 && r; i++) { await attesa(100); r = (await R())[1]; } dice(r === 0, 'allontanandosi si raddrizza: ' + r);
      { const I = () => ev(() => window.__game.M3.v.inc), pende = async (x, y, ms) => { const r0 = (await R())[1]; await ev(([x, y]) => window.__P.leva(0, 0, x, y), [x, y]); await attesa(ms); await ev(() => window.__P.via()); await attesa(400); return [await I(), (await R())[1] - r0]; };   // (gt76) su e giù inclina
        const a = (await pende(0, -1, 2500))[0], b = (await pende(0, 1, 350))[0], c = await I(); dice(a > 1.15 && b < a && b > 0.07 && c === b, 'in su inclina, in giù meno, e resta lì: ' + [a, b, c]); const d = (await pende(0, 1, 3000))[0]; dice(d === 0 && await ev(() => window.__game.MAP.H.alto()), 'fino in fondo è dall\'alto: ' + d); await pende(0, -1, 700); const e = await I(); await premi('r3'); await attesa(900); const f = await I(); await premi('r3'); await attesa(900); dice(e > 0.35 && f === 0 && Math.abs(await I() - e) < 0.01, 'R3 va dall\'alto e ritrova la pendenza di prima: ' + [e, f, await I()]); await ev(() => window.__game.MAP.H.pende(1)); } await tieni('rt', (q) => q[0] > 1); }
    { const M = () => ev(() => { const M = window.__game.MAP, D = window.__game.NAV.dest; return { liv: M.P.ap ? M.P.liv : 0, c: M.P.c, foc: M.foc && M.foc.n, pin: !!M.pin, dest: D && D.n, alto: M.H.alto(), dx: Math.abs(M.x - M.H.pos()[0]) }; }), aspetta = async (f) => { for (let i = 0; i < 60; i++) { const s = await M(); if (f(s)) return s; await attesa(100); } return M(); };
      const a0 = await M(); await premi('r3'); const a1 = await M(); await premi('r3'); dice(a1.alto !== a0.alto && (await M()).alto === a0.alto, 'R3 cambia fra alto e inclinata');
      await premi('giu'); await premi('giu'); let s = await M(); dice(s.liv === 1 && s.c === 1, 'la croce apre le categorie e scorre: ' + JSON.stringify(s)); await premi('dx'); s = await M(); dice(s.liv === 2, 'a destra: i tipi'); await premi('dx'); await premi('giu'); s = await M(); dice(s.liv === 3 && !!s.foc, 'poi i posti, col cursore sopra: ' + s.foc); await foto('7-mappa-elenco');
      await premi('a'); s = await aspetta((q) => q.dest); dice(!!s.dest && s.dest === s.foc, 'A porta al posto indicato: ' + s.dest); await premi('a'); s = await aspetta((q) => !q.dest); dice(!s.dest, 'A sulla destinazione toglie il percorso');
      await premi('b'); s = await M(); dice(s.liv === 0 && await ev(() => window.__game.MAP.open), 'B chiude prima il menu'); await premi('l3'); s = await aspetta((q) => q.dx < 40); dice(s.dx < 40, 'L3 torna su di te');
      await ev(() => window.__P.leva(0.3, 1)); await attesa(700); await ev(() => window.__P.via()); await attesa(500); if (!await ev(() => !!window.__game.MAP.hov)) { await premi('x'); const p1 = await M(); await premi('x'); dice(p1.pin && !(await M()).pin, 'X mette e toglie il segnaposto'); } }
    await ev(() => window.__F.clear()); await ev(() => window.__P.tasto('b', 1)); await attesa(400); dice(await ev(() => !window.__game.MAP.open && !window.__F.has('fari')), 'il tasto indietro chiude la mappa e basta'); await ev(() => window.__P.via()); await attesa(150);
    await premi('vista'); await premi('vista'); dice(await ev(() => !window.__game.MAP.open), 'Vista richiude la mappa');
    // (gt73) lo stesso con la disposizione di prima: la mappa si apre con la croce in su, che poi scorre le categorie
    await ev(() => { const g = window.__game; g.JOY.opt().padS = 'prima'; g.JOY.cache = {}; }); await premi('su'); { const L = () => ev(() => [window.__game.MAP.open, window.__game.MAP.P.ap ? window.__game.MAP.P.liv : 0]), a = await L(); await premi('giu'); await premi('dx'); const b = await L(); await premi('b'); const c = await L(); await premi('b'); const d = await L(); dice(a[0] && !a[1] && b[1] === 2 && c[0] && !c[1] && !d[0], 'come prima: la croce apre la mappa e poi il menu, B torna indietro: ' + JSON.stringify([a, b, c, d])); } await ev(() => { const g = window.__game; g.JOY.opt().padS = 'predefinito'; g.JOY.cache = {}; });
  }
  if (!process.env.SCHEMA && (!process.env.PARTE || process.env.PARTE === 'gioco')) {
    // a piedi, col gas tenuto: non spara. Poi la ruota delle armi
    await ev(() => { const g = window.__game, A = g.ARM; for (const k of ['bat', 'pistol', 'smg', 'grenade']) A.give(k); A.select('fist'); g.car.u = g.car.v = 0; }); await ev(() => window.__P.tasto('rt', 1)); await attesa(150); await ev(() => { window.__F.clear(); window.__P.tasto('y', 1); }); await attesa(500);
    dice(await ev(() => window.__game.ST.mode === 'foot'), 'scesi dall\'auto'); dice(await ev(() => !window.__F.has('spara')), 'scendendo col gas premuto non si tira pugni'); await ev(() => window.__P.via()); await p.waitForFunction(() => !window.__game.BOARD.on && window.__game.hero.ground); await attesa(400);
    await ev(() => window.__P.tasto('lb', 1)); await attesa(600); dice(await ev(() => window.__game.RUOTA.on && window.__game.RUOTA.tempo < 0.4), 'dorsale tenuto: ruota aperta e tempo rallentato'); const yaw = await ev(() => window.__game.ST.fyaw);
    await ev(() => window.__P.leva(0, 0, 0.75, 0.75)); await attesa(300); await foto('8-ruota'); dice(await ev((y) => window.__game.RUOTA.i === 3 && Math.abs(window.__game.ST.fyaw - y) < 0.01, yaw), 'la levetta destra punta la mitraglietta e la visuale sta ferma');
    await ev(() => { window.__P.via(); }); await attesa(500); dice(await ev(() => window.__game.ARM.cur === 'smg' && !window.__game.RUOTA.on), 'lasciando il dorsale la si prende');
    await premi('lb', 60); dice(await ev(() => window.__game.ARM.cur === 'fist'), 'un colpetto: arma in fondina'); await premi('lb', 60); dice(await ev(() => window.__game.ARM.cur === 'smg'), 'un altro: la riprende'); await foto('9-piedi');
    // vibrazione
    dice(await ev(() => { const g = window.__game, P = window.__P; P.vibra.length = 0; g.PAD.evento('scoppio', 1); const a = P.vibra.length; g.JOY.opt().padV = false; g.JOY.vt = 0; g.PAD.evento('scoppio', 1); const b = P.vibra.length; g.JOY.opt().padV = true; return a === 1 && b === 1; }), 'vibra, e spenta dalle opzioni non vibra');
    // due controller: comanda chi si muove
    await ev(() => { const P = window.__P; P.L[1] = P.nuovo('Secondo controller finto (STANDARD GAMEPAD Vendor: 054c)', 1); }); await attesa(200); dice(await ev(() => window.__game.JOY.act.index === 0), 'secondo controller appena collegato: comanda ancora il primo'); await ev(() => window.__P.tasto('r3', 1, window.__P.L[1])); await attesa(200);
    dice(await ev(() => window.__game.JOY.act.index === 1 && window.__game.JOY.simboli === 'forme'), 'si muove il secondo: comanda lui, coi suoi simboli'); await ev(() => { const P = window.__P; P.via(P.L[1]); P.L = [P.L[0]]; }); await attesa(400);
    dice(await ev(() => window.__game.PAUSA.open && window.__game.JOY.act.index === 0), 'staccato quello che si usava: gioco in pausa'); await foto('10-staccato'); await premi('start');
    // staccato e ricollegato
    await premi('r3'); await ev(() => { window.__P.L = []; }); await attesa(300); dice(await ev(() => window.__game.PAUSA.open && !document.body.classList.contains('pad')), 'staccato: pausa, e tornano i comandi di sempre'); await ev(() => window.__game.toggleMenu(false)); await ev(() => { window.__P.L = [window.__P.nuovo()]; }); await attesa(300); dice(await ev(() => /collegato/.test(document.querySelector('#flash').textContent)), 'ricollegato: lo dice'); await premi('r3');
    // banco di un negozio
    await ev(() => { const g = window.__game; window.__scelto = []; g.MENU.show({ title: 'Prova', items: () => [{ id: 1, t: 'Uno' }, { id: 2, t: 'Due' }], pick: (q) => window.__scelto.push(q.id), key: (c) => window.__scelto.push(c) }); window.__F.clear(); }); await premi('giu'); await premi('a'); await premi('rb'); await foto('11-banco');
    dice(await ev(() => /^2(,KeyE)+$/.test(window.__scelto.join()) && /scegli/.test(document.querySelector('#svHint').textContent) && !window.__F.has('salta')), 'al banco: croce, conferma e dorsale; non si salta'); await premi('b', 400); dice(await ev(() => !window.__game.MENU.open && !window.__F.has('ricarica')), 'indietro esce dal banco e non ricarica');
    if (TEL) { await p.touchscreen.tap(400, 200); await attesa(250); dice(await ev(() => !document.body.classList.contains('pad') && getComputedStyle(document.querySelector('#touch')).display !== 'none'), 'telefono: al primo dito tornano pulsanti e zone di tocco'); await foto('12-tocco'); await premi('r3'); dice(await ev(() => document.body.classList.contains('pad')), 'e al primo tasto spariscono di nuovo'); }
    else { await p.keyboard.press('KeyV'); await attesa(200); dice(await ev(() => !window.__game.CMD.pad), 'un tasto della tastiera: tornano i suoi suggerimenti'); }
    // (gt71 foto) modalità foto: si apre tenendo Vista, tutto si comanda da qui, e uscendo i tasti non passano al gioco
    { const F = (f) => ev(f), C = () => ev(() => ({ ...window.__game.FOTO.C })), v = () => ev(() => { const f = window.__game.FOTO; return [f.voci[f.voce].id, f.T.filtro]; }), leva = async (...a) => { await ev((a) => window.__P.leva(...a), a); await attesa(450); await ev(() => window.__P.via()); await attesa(150); };
      await premi('vista', 900); dice(await F(() => window.__game.FOTO.on), 'Vista tenuta apre la modalità foto'); await F(() => { window.__scatti = 0; window.__game.FOTO.scatta = () => { window.__scatti++; }; }); let a = await C(); await leva(0, 0, 0.8, 0); let b = await C(); dice(Math.abs(a.yaw - b.yaw) > 0.05, 'foto: la levetta destra gira'); a = b; await leva(0, -1); b = await C(); dice(Math.hypot(a.x - b.x, a.z - b.z) > 0.1, 'foto: la levetta sinistra sposta');
      a = b; await premi('rt', 300); b = await C(); dice(b.mm > a.mm, 'foto: il grilletto destro stringe'); a = b; await premi('rb', 300); b = await C(); dice(b.y > a.y, 'foto: il dorsale destro alza'); const v0 = await v(); await premi('giu'); const v1 = await v(); dice(v1[0] !== v0[0], 'foto: la croce cambia voce'); await premi('su'); await premi('dx'); dice((await v())[1] === v0[1] + 1, 'foto: e cambia il filtro'); await foto('13-foto');
      await premi('a'); dice(await F(() => window.__scatti === 1), 'foto: scatta'); await premi('y'); dice(await F(() => window.__game.FOTO.pan.spoglio), 'foto: nasconde i comandi'); await premi('x'); dice(await F(() => window.__game.FOTO.T.filtro === 0), 'foto: rimette tutto'); await ev(() => window.__F.clear()); await ev(() => window.__P.tasto('b', 1)); await attesa(500);
      dice(await F(() => !window.__game.FOTO.on && !window.__game.ST.paused && !window.__F.has('ricarica') && !window.__F.has('fari')), 'foto: indietro esce, e il tasto tenuto non fa altro'); await ev(() => window.__P.via()); await F(() => { delete window.__game.FOTO.scatta; }); await attesa(200); }
    // disposizioni non standard, lette da js/pad.js
    dice(await ev(async () => {
      const { leggi, tipoPad, rotonda } = await import(performance.getEntriesByType('resource').map((r) => r.name).find((n) => /\/js\/pad\.js/.test(n))), B = (n, ...on) => Array.from({ length: n }, (_, i) => ({ pressed: on.includes(i), value: on.includes(i) ? 1 : 0 })), g = (id, axes, b) => ({ id, axes, buttons: b, mapping: '' }), e = [];
      let r = leggi(g('045e-028e-pad', [0, 0, 0, 0, 0, 0, 0, 0], B(11)), {}, 0.12); if (r.lt || r.rt) e.push('grilletti a riposo mai mossi'); const m = {}; leggi(g('045e', [0, 0, -1, 0, 0, -1, 0, 0], B(11)), m, 0.12);
      r = leggi(g('045e', [0, 0, -1, 1, 0, 1, 1, -1], B(11, 2, 7)), m, 0.12); if (!(r.rt === 1 && r.lt === 0 && r.x && r.start && r.rx > 0.9 && r.dx && r.su)) e.push('otto assi'); r = leggi(g('054c-0ce6', [0, 0, -1, 0, 0, -1, 0, 0], B(13, 3, 9)), {}, 0.12); if (!(r.x && r.start && !r.y)) e.push('otto assi, forme');
      const h = {}; leggi(g('054c', [0, 0, 0, -1, -1, 0, 0, 0, 0, 1.28], B(14)), h, 0.12); r = leggi(g('054c', [0, 0, 1, 1, -1, 0, 0, 0, 0, -1], B(14, 1)), h, 0.12); if (!(r.a && r.su && !r.giu && r.lt === 1 && r.rx > 0.9)) e.push('dieci assi'); r = leggi(g('054c', [0, 0, 0, -1, -1, 0, 0, 0, 0, 0.142857], B(14)), h, 0.12); if (!(r.giu && !r.su && !r.sx)) e.push('croce in un asse: giù');
      const o = [0, 0]; rotonda(0.08, 0.08, 0.12, o); if (o[0]) e.push('zona morta'); rotonda(0.7, 0.7, 0.12, o); if (Math.abs(Math.hypot(...o) - 1) > 0.001) e.push('fondo corsa in diagonale'); rotonda(0.13, 0, 0.12, o); if (o[0] > 0.02) e.push('uscita dalla zona morta con uno scalino');
      if (tipoPad('Un controller qualsiasi') !== 'lettere' || tipoPad('054c-0ce6-Wireless Controller') !== 'forme' || tipoPad('057e-2009-Wireless') !== 'posizione') e.push('riconoscimento'); if (e.length) console.log(e.join()); return e.length === 0; }), 'disposizioni non standard, zona morta, riconoscimento');
  }
  if (!process.env.SCHEMA && (!process.env.PARTE || process.env.PARTE === 'aria')) {   // (gt71 aria) anelli e lanci: si accetta con la croce su, si rifiuta con la croce giù, ci si ritira tenendola
    const vola = (che, id) => ev(([che, id]) => { const g = window.__game, S = g.SFIDE; g.PAUSA.open && g.toggleMenu(false); delete g.ACT.key; delete g.ACT.rifiuta; window.__vero(true); g.ST.bg = false; g.ST.mode = 'car'; document.body.classList.remove('foot'); g.ride('rondine'); S.viste.clear(); const q = S[che].D.find((e) => e.id === id), a = che === 'anelli' ? q.a[0] : [...q.s, 0], c = g.car; c.u = 0; g.startAir(c, a[0] - Math.sin(a[3]) * 70, a[1] - 1, a[2] - Math.cos(a[3]) * 70, a[3], 46); window.__ram = g.ST.cam; }, [che, id]);
    const aspetta = (f) => p.waitForFunction(f, null, { timeout: 60000 }).then(() => true, () => false); await vola('anelli', 'porto'); await premi('r3', 60, 0);
    dice(await aspetta(() => window.__game.SFIDE.anelli.chiede && !document.querySelector('#actBox').classList.contains('hide')), 'passato nel primo anello: compare la proposta'); await premi('su', 120, 0); dice(await aspetta(() => window.__game.SFIDE.anelli.gara), 'croce su: si è in gara');
    await ev(() => { window.__game.car.y = 400; window.__P.tasto('giu', 1); }); dice(await aspetta(() => !window.__game.SFIDE.attiva) && await ev(() => /ritirato/.test(document.querySelector('#flash').textContent)), 'croce giù tenuta: ci si ritira'); await ev(() => window.__P.via()); await attesa(200);
    await vola('lanci', 'priamar'); dice(await aspetta(() => window.__game.SFIDE.lanci.stato === 'chiede' && !document.querySelector('#actBox').classList.contains('hide')), 'presa la sfera: compare la proposta'); await premi('giu', 120, 200); dice(await ev(() => !window.__game.SFIDE.lanci.stato && !window.__game.ACT.ext && window.__game.ST.cam === window.__ram && window.__game.ST.mode === 'car'), 'croce giù: niente lancio, e la camera non cambia');
    await vola('lanci', 'priamar'); await aspetta(() => window.__game.SFIDE.lanci.stato === 'chiede' && !document.querySelector('#actBox').classList.contains('hide')); await premi('su', 120, 200); dice(await ev(() => window.__game.SFIDE.lanci.stato === 'giu' && window.__game.VOL.para.on), 'croce su: ci si lancia');
  }
  { const G = await p.evaluate(() => window.__game.LAV.GUASTI); dice(!G.length, 'preparativi del gioco (js/lavori.js) senza errori' + (G.length ? ': ' + G.join('; ') : '')); }
  console.log(`${CHI}: ${tot} prove, ${bad} problemi`); await b.close(); process.exit(bad ? 1 : 0);
})();
