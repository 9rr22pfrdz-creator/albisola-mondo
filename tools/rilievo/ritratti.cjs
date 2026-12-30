// ritratti.cjs PORTA CARTELLA_GIOCO USCITA PARTE/PARTI [ID ...]: fotografa nel gioco ogni lato rilevato, di fronte e senza prospettiva
// (stessi metri delle viste raddrizzate), piu' una veduta d'angolo; un foglio per palazzo: USCITA/ID.jpg. Un solo browser, palazzi in ordine di vicinanza.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [PORTA, GIOCO, USCITA, PARTE, ...SOLO] = process.argv.slice(2), [np, tot] = PARTE.split('/').map(Number);
const S = JSON.parse(fs.readFileSync(path.join(GIOCO, 'tools/rilievo/facciate.json'))), lista = Array.isArray(S) ? S : S.schede;
const lati = new Map(); for (const s of lista) if (s.certo && s.piani) { if (!lati.has(s.id)) lati.set(s.id, new Set()); s.q.forEach((q) => lati.get(s.id).add(q)); }
const case_ = new Map(); for (const f of fs.readdirSync(path.join(GIOCO, 'data/t'))) if (/^3\d_1\d\.json$/.test(f)) for (const b of JSON.parse(fs.readFileSync(path.join(GIOCO, 'data/t', f))).b || []) if (lati.has(b.id)) case_.set(b.id, b);
const dentro = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
let P = [...case_.values()].map((b) => { const r = b.r, n = r.length / 2; let a = 0, x = 0, z = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; x += r[2 * i] / n; z += r[2 * i + 1] / n; } return { id: b.id, r, n, x, z, v: a > 0 ? 1 : -1 }; });
P.sort((a, b) => Math.floor(a.x / 90) - Math.floor(b.x / 90) || (Math.floor(a.x / 90) % 2 ? b.z - a.z : a.z - b.z));
P = SOLO.length ? P.filter((p) => SOLO.includes(p.id)) : P.slice(Math.floor(P.length * np / tot), Math.floor(P.length * (np + 1) / tot));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage(); p.setDefaultTimeout(150000); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
  await p.goto(`http://localhost:${PORTA}/index.html?q=high`); await p.waitForFunction(() => window.__game && document.querySelector('#loading').classList.contains('done')); await p.click('#go'); await p.waitForTimeout(400);
  let px = 1e9, pz = 0;
  for (const c of P) { try {
    if (Math.hypot(c.x - px, c.z - pz) > 70) { px = c.x; pz = c.z; await p.evaluate(([x, z]) => { const g = __game; g.DN.hour = 12; g.SVI.vai({ x, z, n: 'p' }, 'piedi'); }, [px, pz]); await p.waitForTimeout(500);
      await p.waitForFunction(([x, z]) => { const w = __game.world; for (const a of [-90, 0, 90]) for (const c of [-90, 0, 90]) { const k = Math.floor((x + a - __game.meta.x0) / 200) + '_' + Math.floor((z + c - __game.meta.z0) / 200), t = w.tiles.get(k); if (w.exists.has(k) && !(t && t.ready)) return false; } return true; }, [px, pz]).catch(() => console.log(c.id, 'riquadri non pronti')); await p.waitForTimeout(1800); }
    const Q = [...lati.get(c.id)].filter((q) => q < c.n).map((q) => { const j = (q + 1) % c.n, ax = c.r[2 * q], az = c.r[2 * q + 1], dx = c.r[2 * j] - ax, dz = c.r[2 * j + 1] - az, L = Math.hypot(dx, dz); return { q, L, x: ax + dx / 2, z: az + dz / 2, nx: c.v * dz / L, nz: -c.v * dx / L }; }).filter((q) => q.L > 2.5);
    const F = await p.evaluate(async ({ Q, H }) => { const g = __game, C = g.camera, w = g.world, W = g.renderer.domElement, out = []; g.DN.hour = 12; g.SVI.setTempo && g.SVI.setTempo('fermo');
      for (const q of Q) { const y = w.groundAt(q.x + q.nx, q.z + q.nz), PM = C.projectionMatrix.clone(), PI = C.projectionMatrixInverse.clone(), alto = 25, larga = Math.max(q.L + 3, alto * 1.5), h = larga / 1.5;
        C.position.set(q.x + q.nx * 3.2, y + h / 2 - 1.5, q.z + q.nz * 3.2); C.lookAt(q.x, y + h / 2 - 1.5, q.z); C.updateMatrixWorld(); C.projectionMatrix.makeOrthographic(-larga / 2, larga / 2, h / 2, -h / 2, 0, 60); C.projectionMatrixInverse.copy(C.projectionMatrix).invert();
        g.renderer.render(g.scene, C); const m = W.width / larga, t = document.createElement('canvas'), l = q.L + 3, a = Math.min(h, alto); t.width = Math.round(l * 26); t.height = Math.round(a * 26); t.getContext('2d').drawImage(W, (W.width - l * m) / 2, W.height - a * m, l * m, a * m, 0, 0, t.width, t.height);
        out.push([q.q, q.L, t.toDataURL('image/jpeg', 0.85)]); C.projectionMatrix.copy(PM); C.projectionMatrixInverse.copy(PI); } return out; }, { Q });
    fs.writeFileSync(path.join(USCITA, c.id + '.json'), JSON.stringify(F)); console.log(c.id, F.length);
  } catch (e) { console.log('KO', c.id, e.message.slice(0, 200)); if (/closed/.test(e.message)) process.exit(1); } }
  await b.close();
})();
