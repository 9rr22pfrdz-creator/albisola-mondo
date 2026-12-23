// Prova (gt60): il mondo lontano ha gli stessi colori di quello vicino? Disegna gli stessi riquadri prima veri e poi lontani, dalla stessa
// camera, dall'alto (senza alberi né auto) e di fianco, e confronta la media di ogni superficie, di giorno, al tramonto e di notte.
// Esce con 1 se una superficie passa la soglia (livelli su 255: con gt59 il prato arrivava a 68, l'asfalto di notte a 31).
// Uso: python3 -m http.server 8748 & NODE_PATH=$(npm root -g) node tools/lontano_colori.cjs [porta] [soglia]     (prima: python3 tools/lontano.py --prova)
const { chromium } = require('playwright'), porta = process.argv[2] || 8748, SOGLIA = +(process.argv[3] || 10);
const POSTI = { 'Savona centro': [-2552, 3170], Darsena: [-2338, 3490], Vado: [-3375, 3590], Albisola: [-450, 700], Capo: [295, 837], Celle: [2555, -638], Luceto: [-922, -865], collina: [1500, -900] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 400, height: 400 } })).newPage(); p.setDefaultTimeout(200000);
  await p.addInitScript(() => localStorage.setItem('albgt.opt', JSON.stringify({ q: 'low', traffic: 'off', peds: 'off', time: 'auto' })));
  await p.goto(`http://localhost:${porta}/index.html`); await p.waitForFunction(() => window.__game && document.querySelector('#loading').classList.contains('done'));
  const R = await p.evaluate(async (POSTI) => {
    const g = __game, W = g.world, r = g.renderer, S = g.scene, C = g.camera, N = 400, T = W.TILE, tot = {}, cv = document.createElement('canvas'); g.ST.bg = true; r.setPixelRatio(1); r.setSize(N, N, false); cv.width = cv.height = N; const cx = cv.getContext('2d', { willReadFrequently: true });
    const leggi = (src) => { cx.drawImage(src, 0, 0, N, N); return cx.getImageData(0, 0, N, N).data; }, sole = []; S.traverse((o) => { if (o.isDirectionalLight) sole.push(o); }); let Base = null; S.traverse((o) => { if (!Base && o.isMesh && o.material.type === 'MeshBasicMaterial') Base = o.material.constructor; });
    const dis = (lontano) => {   // il vero o il lontano, senza nebbia
      const F = S.fog, f = [F.near, F.far], m = W.maskData.slice(), V = [...W.tiles.values()].map((t) => [t.group, t.group.visible]); F.near = 1e8; F.far = 2e8;
      if (lontano) { W.maskData.fill(0); W.maskTex.needsUpdate = true; for (const v of V) v[0].visible = false; }
      r.shadowMap.needsUpdate = true; r.render(S, C); const d = leggi(r.domElement).slice(); W.maskData.set(m); W.maskTex.needsUpdate = true; for (const v of V) v[0].visible = v[1]; [F.near, F.far] = f; return d; };
    const cam = (x, y, z, X, Y, Z, fov, su) => { C.fov = fov; C.near = 1; C.far = 9000; C.up.set(...su); C.position.set(x, y, z); C.lookAt(X, Y, Z); C.updateProjectionMatrix(); C.updateMatrixWorld(true); };
    for (const n in POSTI) {
      const [i, j] = [Math.floor((POSTI[n][0] - W.x0) / T), Math.floor((POSTI[n][1] - W.z0) / T)], x = W.x0 + (i + 0.5) * T, z = W.z0 + (j + 0.5) * T; W.nearR = 120;
      W.lon.uFine.value = 1e6;   // niente tinta dei boschi: qui si guarda il terreno nudo
      for (let k = 0, a = 0; k < 3000 && a < 3; k++) { W.update(x, z, 200); const t = W.tiles.get(i + '_' + j); if (t && t.ready && !W.lon.vive.size) a++; await new Promise((s) => setTimeout(s, 20)); }
      const t = W.tiles.get(i + '_' + j), y = W.groundAt(x, z), inst = [], alb = S.children.filter((o) => o.isPoints && o.visible); t.group.traverse((o) => { if (o.isInstancedMesh && o.visible) inst.push(o); });
      const su = leggi(t.splat.image).slice(), id = (materiale, ...c) => {   // dove si vede un certo materiale
        const o1 = [], v = S.children.map((o) => [o, o.visible]), bg = S.background; S.background = null; for (const [o] of v) o.visible = o === t.group; const M = [0, 1].map((q) => new Base({ color: q ? 0xffffff : 0x000000, fog: false, toneMapped: false, side: 2 }));
        t.group.traverse((o) => { if (o.material) { o1.push([o, o.material]); o.material = M[+(o.material === materiale)]; } }); cam(...c); r.render(S, C); const d = leggi(r.domElement).slice(); for (const [o, m] of o1) o.material = m; for (const [o, q] of v) o.visible = q; S.background = bg; M.forEach((m) => m.dispose()); return d; };
      for (const o of [...inst, ...alb]) o.visible = false;
      const alto = [x, y + 1000, z, x, y, z, 2 * Math.atan(0.1) * 180 / Math.PI, [0, 0, -1]], lato = [x - 190, y + 70, z - 190, x, y + 5, z, 34, [0, 1, 0]], iT = id(W.M.roof, ...alto), iF = id(W.M.facade, ...lato), iA = id(t.tmat, ...alto);
      const dentro = (m, q) => m(q) && m(q - 8) && m(q + 8) && m(q - 8 * N) && m(q + 8 * N), cl = {
        asfalto: (q) => iA[q] > 200 && su[q] > 240, marciapiede: (q) => iA[q] > 200 && su[q + 1] > 240 && su[q] < 12, prato: (q) => iA[q] > 200 && su[q + 2] > 240 && su[q] < 12 && su[q + 1] < 12, tetto: (q) => iT[q] > 200, facciata: (q) => iF[q] > 200 };
      for (const h of [13, 20.4, 23.5]) {
        g.DN.mode = 'auto'; g.DN.hour = h; g.dayNight(0); for (const s of sole) { s.position.copy(s.target.position).addScaledVector(g.DN.dir, 160); s.target.updateMatrixWorld(); }
        cam(...alto); const a = [dis(false), dis(true)]; cam(...lato); const f = [dis(false), dis(true)];
        for (const c in cl) { const [v, l] = c === 'facciata' ? f : a, e = (tot[c + ' ' + h] || (tot[c + ' ' + h] = { n: 0, v: [0, 0, 0], l: [0, 0, 0], dove: {} })), n0 = e.n, s0 = e.v.map((q, k) => q - e.l[k]); for (let q = 4 * N * 3 + 12; q < 4 * N * (N - 3); q += 8) if (dentro(cl[c], q)) { e.n++; for (let k = 0; k < 3; k++) { e.v[k] += v[q + k]; e.l[k] += l[q + k]; } } if (e.n - n0 > 100) e.dove[n] = Math.round(Math.max(...s0.map((q, k) => Math.abs(e.v[k] - e.l[k] - q))) / (e.n - n0)); }
      }
      for (const o of [...inst, ...alb]) o.visible = true;
    }
    return tot;
  }, POSTI);
  let male = 0; for (const c in R) { const e = R[c], m = (a) => a.map((q) => Math.round(q / e.n)), d = Math.max(...e.v.map((q, k) => Math.abs(q - e.l[k]) / e.n)), no = e.n > 300 && d > SOGLIA; male += no; console.log(`${c.padEnd(17)} vicino ${m(e.v)}  lontano ${m(e.l)}  scarto ${d.toFixed(0)}${no ? '  OLTRE LA SOGLIA ' + JSON.stringify(e.dove) : ''}`); }
  await b.close(); console.log(male ? `${male} superfici oltre ${SOGLIA}` : 'colori lontano e vicino d\'accordo'); process.exit(male ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
