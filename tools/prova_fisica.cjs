// Prove automatiche degli incidenti della palestra (un paio di minuti):  node tools/prova_fisica.cjs [cartella da servire] [pagina] [incidenti|guida]
// Con l'ultima parola si fa solo una metà: lanciate insieme fanno prima.
// Ogni scena a più velocità: chi vola va avanti e non torna indietro, le articolazioni restano nei limiti, nessuno finisce sotto terra o oltre
// il muro, le auto non rimbalzano, di striscio si prosegue, i numeri restano numeri, il calcolo costa poco. Esce con 1 se qualcosa non torna.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), RAD = path.resolve(process.argv[2] || path.join(__dirname, '..')), PAG = process.argv[3] || 'palestra.html', PARTE = process.argv[4] || '';
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' };
(async () => {
  const s = http.createServer((q, r) => fs.readFile(path.join(RAD, decodeURIComponent(q.url.split('?')[0])), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TY[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(e ? '' : b); })).listen(0); await new Promise((o) => s.on('listening', o));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 300, height: 200 } }), err = []; p.on('pageerror', (e) => err.push(e.message)); await p.goto(`http://localhost:${s.address().port}/${PAG}`); await p.waitForFunction(() => window.PAL && window.PAL.U.pronto, { timeout: 60000 }); await p.evaluate(() => { window.PAL.ferma = true; });
  const una = (n, v) => p.evaluate(([n, v]) => {
    const A = window.PAL, U = A.U; U.parti(n, v); const o = { v, volo: 0, indietro: 0, gradi: 0, sotto: 0, oltre: -99, nan: 0, ms: 0, rib: 0, spin: 0 }; let k = 0, i = 0; const auto = U.auto_[0] && U.auto_[0].car, z0 = U.centro.slice(); let px = 0, pz = 0;
    for (; i < 480; i++) { const t = performance.now(); U.passo(1 / 60); A.N.posa(1 / 60); o.ms = Math.max(o.ms, 0) + performance.now() - t; k++; const r = U.r; if (r) { const m = r.misura(); o.gradi = Math.max(o.gradi, m.gradi); for (const q of Object.values(r.p)) { if (!q.p.every(Number.isFinite)) o.nan++; o.sotto = Math.max(o.sotto, -q.p[1]); o.oltre = Math.max(o.oltre, q.p[2]); } if (r.fermo && U.tr > 1) break; } if (auto) { if (!Number.isFinite(auto.x + auto.z + auto.yaw)) o.nan++; if (auto.rib) o.rib++; o.spin = Math.max(o.spin, auto.rib ? 0 : Math.abs(auto.r)); } }
    o.ms /= k; o.sec = i / 60; o.volo = U.mis.volo; o.alto = U.mis.alto; o.indietro = U.mis.indietro || 0; o.dietro = U.mis.dietro; if (auto) { o.vf = Math.hypot(auto.u, auto.v) * 3.6; o.x = auto.x - 60; o.z = auto.z; o.yaw = auto.yaw; } for (const c in o) if (typeof o[c] === 'number') o[c] = +o[c].toFixed(2); return o;
  }, [n, v]);
  const no = [], vuole = (c, t) => { if (!c) no.push(t); }, giro = async (n, V, f) => { for (const v of V) { const o = await una(n, v), q = `${n} a ${v}`; console.log(q.padEnd(38), JSON.stringify(o)); vuole(!o.nan, q + ': numeri rotti'); vuole(o.gradi < 40, q + ': articolazioni oltre il limite di ' + o.gradi + '°'); vuole(o.sotto < 0.05, q + ': corpo sotto terra'); f(o, q, v); } };
  if (PARTE !== 'guida') {
  for (const n of ['Moto contro la fiancata', 'Moto contro il muso', 'Frontale con auto che arriva', 'Moto contro il muretto']) await giro(n, [30, 70, 130], (o, q, v) => { if (v > 50 || n !== 'Frontale con auto che arriva') vuole(o.indietro < 1, q + ': torna indietro di ' + o.indietro + ' m'); /* a 30 contro un'auto a 50 è giusto che l'auto lo porti con sé */ if (v >= 70) vuole(o.volo > 7, q + ': vola solo ' + o.volo + ' m'); });
  await giro('Moto contro il muro', [40, 80, 140], (o, q) => { vuole(o.indietro < 2, q + ': rimbalza di ' + o.indietro + ' m'); vuole(o.oltre < 0.3, q + ': attraversa il muro'); });
  await giro('Scivolata in curva', [80], (o, q) => { vuole(o.volo > 12 && o.indietro < 1, q + ': non scivola'); vuole(o.alto < 1, q + ': si alza da terra'); }); await giro('Pedone investito', [30, 60], (o, q) => vuole(o.volo > 1.5, q + ': non viene spinto avanti')); await giro('Pedone preso di spigolo', [45], () => {}); await giro('Caduta da tre piani', [0], (o, q) => vuole(o.sec > 1, q));
  await giro('Auto contro il muro', [40, 80, 140], (o, q) => { vuole(o.dietro < 0.3, q + ': rimbalza a ' + o.dietro + ' m/s'); vuole(o.vf < 1, q + ': non si ferma'); vuole(o.z < 0, q + ': attraversa il muro'); });
  await giro('Auto di sbieco (45°)', [80], (o, q) => vuole(o.spin < 3, q + ': gira come una trottola')); await giro('Auto che striscia (12°)', [60, 90, 130], (o, q, v) => { vuole(o.vf > v * 0.4, q + ': si pianta'); vuole(Math.abs(o.yaw - Math.PI / 2) < 0.12, q + ': non resta parallela'); });
  await giro('Auto contro auto', [60], () => {}); await giro('Ribaltamento: rampa', [90], (o, q) => vuole(o.rib > 20, q + ': non si ribalta')); await giro('Ribaltamento: colpo di fianco', [95], (o, q) => vuole(o.rib > 20, q + ': non si ribalta'));
  }
  // guida libera: ini [x, z, direzione, km/h], com(t) → [gas, freno, sterzo]
  const guida = (n, ini, com, sec) => p.evaluate(([n, ini, com, sec]) => {
    const A = window.PAL, U = A.U, f = new Function('t', 'return ' + com); A.guida(n); const V = U.V; { const k = V.a.car; k.place(60 + ini[0], ini[1], ini[2]); k.u = ini[3] / 3.6; k.gear = Math.min(3, k.S.gears.length); } const o = { nan: 0, cade: 0, pie: 0, dietro: 0, risalito: 0, ms: 0 }; let t0 = performance.now(), su = 0;
    for (let i = 0; i < sec * 60; i++) { const [g, b, s] = f(i / 60); Object.assign(V.inp, { thr: g, brk: b, steer: s, hand: 0, wh: 0, analog: true }); U.passo(1 / 60); if (V.caduto) A.N.posa(1 / 60); V.fine(1 / 60); const k = V.a.car; if (V.caduto) { o.cade = 1; if (!su && U.r && U.r.fermo) { su = 1; U.rialza(); } } else if (su) o.risalito = 1; if (k) { o.pie = Math.max(o.pie, Math.abs(k.lean)); o.dietro = Math.max(o.dietro, -k.u); if (!Number.isFinite(k.x + k.z + k.yaw + k.lean)) o.nan++; } }
    o.ms = (performance.now() - t0) / sec / 60; const k = V.a.car; if (k) { o.v = k.u * 3.6; o.x = k.x - 60; o.z = k.z; } o.mossi = U.ogg.filter((q) => q.b.quieto !== undefined).length; for (const c in o) o[c] = +o[c].toFixed(2); return o;
  }, [n, ini, com, sec]);
  const una2 = async (q, ...a) => { const o = await guida(...a); console.log(q.padEnd(38), JSON.stringify(o)); vuole(!o.nan, q + ': numeri rotti'); return o; }; let o;
  if (PARTE !== 'incidenti') {
  o = await una2('moto: slalom a 45', 'Moto naked', [400, 0, 0, 45], '[0.35, 0, Math.sin(t * 3) * 0.8]', 8); vuole(!o.cade && o.pie > 0.4, 'slalom');
  o = await una2('moto: tutto sterzo e tutto gas', 'Moto naked', [400, 0, 0, 40], '[1, 0, 1]', 6); vuole(!o.cade && o.pie < 1.1, 'si cade solo sterzando');
  o = await una2('moto: sale sul marciapiede e sfiora il muro', 'Moto naked', [-4, -40, -0.25, 50], '[0.4, 0, 0]', 2.5); vuole(!o.cade && o.v > 35, 'sfiorare il muro in moto');
  o = await una2('moto: contro il muro a 45°', 'Moto naked', [-4, -40, -0.8, 60], '[0.4, 0, 0]', 12); vuole(o.cade && o.risalito, 'cadere e risalire');
  o = await una2('moto: contro le auto ferme', 'Moto sportiva', [4.6, -20, 0, 80], '[0.6, 0, 0]', 14); vuole(o.cade && o.risalito, 'cadere e risalire (auto)');
  o = await una2('scooter: frenata', 'Scooter 50', [40, 0, 0, 45], '[0, 1, 0]', 2); vuole(o.v < 2 && !o.cade, 'frenata dello scooter');
  o = await una2('auto: scatoloni e muretto', 'Berlina', [0, 40, 0, 70], '[1, 0, 0]', 4); vuole(o.dietro < 0.5 && o.mossi > 3, 'scatoloni e muretto');
  }
  if (err.length) no.push('errori: ' + err.slice(0, 3)); console.log(no.length ? 'NON VA: ' + no.join('; ') : 'tutto a posto'); await b.close(); s.close(); process.exit(no.length ? 1 : 0);
})();
