// Misura la folla vera (gt60): il gioco parte una volta, il disegno si ferma e traffico e passanti girano a passi fissi, molti minuti in
// posti diversi. Dice dove cammina la gente, se fa cose strane, quanta ce n'è, chi nasce o sparisce in vista, quanto costa, come scappa.
//   python3 -m http.server 8746 &  ;  GT_URL=http://localhost:8746 node tools/pedoni.cjs [folla|auto|paura] [posti, es. 0-4,9 o tutti] [secondi] [qualità]
// folla: il giocatore sta fermo e si guarda intorno; auto: attraversa la zona a 12 m/s; paura: spara (allarmi veri) e uccide un passante.
// Le misure leggono la mappa grezza (superfici, strade, palazzi), non la griglia di js/passi.js: valgono anche per le versioni di prima.
const { chromium } = require('playwright'); const URL = process.env.GT_URL || 'http://localhost:8746';
const POSTI = [
  ['Savona, Corso Italia', -2690, 3318, 'centro'], ['Savona, Via Paleocapa', -2415, 3132, 'centro'], ['Savona, Piazza Sisto IV', -2552, 3170, 'centro'],
  ['Savona, rotonda di Piazza Saffi', -2812, 2965, 'rotonda'], ['Savona, rotonda Largo dei Folconi', -3375, 3590, 'rotonda'], ['Albisola, rotonda Via dei Conradi', -143, 662, 'rotonda'], ['Albisola, rotonda sull\'Aurelia', 2, 797, 'rotonda'],
  ['Corso Ferrari (Aurelia)', 204, 710, 'aurelia'], ['Lungomare degli Artisti', -920, 1218, 'mare'], ['Passeggiata Montale', 295, 837, 'mare'], ['Savona, Lungomare Matteotti', -3157, 3801, 'mare'],
  ['Albisola Superiore, Piazza della Libertà', -228, -220, 'paese'], ['Celle, centro', 2555, -638, 'paese'], ['Celle, Piani', 3607, -1047, 'mare'], ['Savona, darsena', -2338, 3490, 'porto'], ['Luceto', -922, -865, 'collina'], ['Grana', -1192, -43, 'collina'],
];
const [, , modo = 'folla', quali = 'tutti', sec = '180', q = 'mid'] = process.argv;
const scelti = quali === 'tutti' ? POSTI.map((_, i) => i) : quali.split(',').flatMap((s) => { const [a, b] = s.split('-').map(Number); return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i); });

// ---- dentro la pagina
const arnese = async () => {
  const g = window.__game, W = g.world, C = g.crowd, V3 = g.camera.position.constructor, M = window.__M = {}; const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pi = Math.PI, ang = (a) => { while (a > pi) a -= 2 * pi; while (a < -pi) a += 2 * pi; return a; };
  window.requestAnimationFrame = () => 0;   // da qui il gioco lo mandiamo avanti noi
  const inR = (x, z, r) => { let s = false; for (let k = 0, m = r.length - 2; k < r.length; m = k, k += 2) if ((r[k + 1] > z) !== (r[m + 1] > z) && x < (r[m] - r[k]) * (z - r[k + 1]) / (r[m + 1] - r[k + 1]) + r[k]) s = !s; return s; };
  // rotonde della rete: anelli chiusi (centro, raggio, mezza carreggiata)
  const net = await (await fetch('data/net.json')).json(), par = {}, f = (a) => { while (par[a] !== undefined && par[a] !== a) a = par[a]; return a; }, RB = [], by = {};
  for (const e of net.edges) if (e[7] & 1) { const a = f(e[0]), b = f(e[1]); par[a] = a; par[b] = a; } for (const e of net.edges) if (e[7] & 1) (by[f(e[0])] = by[f(e[0])] || []).push(e);
  for (const k in by) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, r = 0, n = 0; const P = []; for (const e of by[k]) for (let q = 0; q < e[9].length; q += 3) { const x = e[9][q], z = e[9][q + 1]; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const p of P) { r += Math.hypot(p[0] - cx, p[1] - cz); n++; } RB.push([cx, cz, r / n, by[k][0][4]]); }
  // carreggiate col traffico: tratti di rango >= 4, non privati né corsie di parcheggio
  const SG = new Map(), cel = (x, z) => Math.floor(x / 40) * 10007 + Math.floor(z / 40);
  for (const e of net.edges) { if (e[3] < 4 || (e[7] & 72)) continue; const p = e[9]; for (let q = 0; q + 5 < p.length; q += 3) { const s = [p[q], p[q + 1], p[q + 3], p[q + 4], e[4] + 0.2, p[q + 2], e[3], e[7]]; const seen = new Set(), n = Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 10) + 1; for (let i = 0; i <= n; i++) for (const dx of [-12, 12]) for (const dz of [-12, 12]) seen.add(cel(s[0] + (s[2] - s[0]) * i / n + dx, s[1] + (s[3] - s[1]) * i / n + dz)); for (const k of seen) { if (!SG.has(k)) SG.set(k, []); SG.get(k).push(s); } } }
  const strada = (x, z, y) => { for (const s of SG.get(cel(x, z)) || []) { const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if ((x - s[0] - dx * t) ** 2 + (z - s[1] - dz * t) ** 2 < s[4] * s[4] && Math.abs(s[5] - y) < 6) return s; } return null; };
  const LCM = new Map(); M.lc = async (x, z) => { const T = W.TILE; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = Math.floor((x + i * T - W.x0) / T) + '_' + Math.floor((z + j * T - W.z0) / T); if (!LCM.has(k) && W.exists.has(k)) LCM.set(k, (await (await fetch('data/t/' + k + '.json')).json()).lc); } };
  const lcAt = (x, z) => { const T = W.TILE, i = Math.floor((x - W.x0) / T), j = Math.floor((z - W.z0) / T), L = LCM.get(i + '_' + j); if (!L) return -1; const n = W.CPT + 1; return L.charCodeAt(Math.round((z - W.z0 - j * T) / W.GS) * n + Math.round((x - W.x0 - i * T) / W.GS)) - 48; };
  const zebra = (x, z) => { const t = W.tileAt(x, z); if (t) for (const q of t.zeb) { const dx = x - q[0], dz = z - q[1]; if (Math.abs(dx) + Math.abs(dz) > 20) continue; const c = Math.cos(q[2]), s = Math.sin(q[2]); if (Math.abs(-dx * c + dz * s) < q[3] / 2 + 1 && Math.abs(dx * s + dz * c) < 2.4) return true; } return false; };
  M.cls = (x, z, y) => {
    const G = W.paveAt(x, z), R = W.roadAt(x, z);
    for (const r of RB) { const d = Math.hypot(x - r[0], z - r[1]); if (d < r[2] - r[3] + 0.3 && (R < 0.5 || d < r[2] - r[3] - 0.3)) return 'isola'; }
    if (R >= 0.5 && G < 0.5) { if (zebra(x, z)) return 'strisce'; const s = strada(x, z, y); return s ? (s[6] === 10 ? 'autostrada' : 'carreggiata') : 'asfalto'; }
    if (G >= 0.45) { let k = 0; for (let a = 0; a < 8; a++) if (W.paveAt(x + Math.sin(a * pi / 4) * 2.5, z + Math.cos(a * pi / 4) * 2.5) > 0.9) k++; return k >= 7 ? 'piazza' : 'marciapiede'; }
    if (W.tunnelAt(x, z, y)) return 'galleria';
    const l = lcAt(x, z); return l === 4 ? 'spiaggia' : l === 1 || l === 2 || l === 3 || l === 9 ? 'prato' : (W._wq(x, z, 'B') > 0.6 ? 'prato' : 'altro');
  };
  const palazzi = (x, z, r) => { const o = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = W.tileAt(x + i * 100, z + j * 100); if (t && !o.includes(t)) o.push(t); } const B = []; for (const t of o) for (const b of t.b) { if (b.lf || b.pz || b.roof || !b.r) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < b.r.length; k += 2) { x0 = Math.min(x0, b.r[k]); x1 = Math.max(x1, b.r[k]); z0 = Math.min(z0, b.r[k + 1]); z1 = Math.max(z1, b.r[k + 1]); } if (x1 > x - r && x0 < x + r && z1 > z - r && z0 < z + r) B.push([x0, z0, x1, z1, b.r, b.y1]); } return B; };
  // la testa di una persona si vede dalla camera? (palazzi soltanto)
  const vista = (B, cx, cy, cz, x, y, z) => { for (const b of B) { if (Math.max(cx, x) < b[0] || Math.min(cx, x) > b[2] || Math.max(cz, z) < b[1] || Math.min(cz, z) > b[3]) continue; const r = b[4]; for (let k = 0, m = r.length - 2; k < r.length; m = k, k += 2) { const ax = r[m], az = r[m + 1], ex = r[k] - ax, ez = r[k + 1] - az, dx = x - cx, dz = z - cz, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const t = ((ax - cx) * ez - (az - cz) * ex) / D, u = ((ax - cx) * dz - (az - cz) * dx) / D; if (t > 0.01 && t < 0.99 && u >= 0 && u <= 1 && cy + (y - cy) * t < b[5]) return false; } } return true; };
  M.vai = async (x, z, yaw = 0) => {
    C.clear(); g.traffic.clear(); const h = g.hero; g.ST.mode = 'foot'; const t0 = performance.now(); h.x = x; h.z = z;
    for (;;) { W.update(x, z, 60); let ok = true; for (let a = 0; a < 12 && ok; a++) for (const r of [0, 60, 130]) { const k = Math.floor((x + Math.sin(a) * r - W.x0) / W.TILE) + '_' + Math.floor((z + Math.cos(a) * r - W.z0) / W.TILE), t = W.tiles.get(k); if (W.exists.has(k) && !(t && t.ready)) { ok = false; break; } } if (ok || performance.now() - t0 > 60000) break; await new Promise((r) => setTimeout(r, 5)); }
    await M.lc(x, z); h.y = W.surfaceAt(x, z); h.vx = h.vz = 0; M.guarda(x, z, h.y, yaw);
  };
  M.guarda = (x, z, y, yaw) => { const c = g.camera; c.position.set(x - Math.sin(yaw) * 4, y + 2.2, z - Math.cos(yaw) * 4); c.up.set(0, 1, 0); c.lookAt(x + Math.sin(yaw) * 6, y + 1.2, z + Math.cos(yaw) * 6); c.updateMatrixWorld(true); };
  const vero = (p) => !p.gone && !p.held && !p.inCar && !p.keep;
  // un giro di misura: passo(i, t) muove il giocatore; torna i numeri
  M.gira = (sec, passo, dt = 1 / 30) => {
    const O = { cls: {}, n: 0, storie: 0, giri: 0, avanti: 0, fermi: 0, muro: 0, dentro: 0, coppie: 0, persS: 0, inv: 0, invG: 0, nati: 0, natiV: 0, spar: 0, sparV: 0, q40: [], q80: [], q100: [], ms: [], es: [], modi: {}, nascV: [], cor: 0 }, mem = new Map(), g_ = g.camera; let prev = new Map(), B = null, bx = 1e9, bz = 1e9, n0 = 0;
    const N = Math.round(sec / dt), hfov = Math.atan(Math.tan(g_.fov * pi / 360) * g_.aspect);
    for (let i = 0; i < N; i++) {
      const t = i * dt; passo(i, t); const cx = g_.position.x, cy = g_.position.y, cz = g_.position.z;
      if (Math.hypot(cx - bx, cz - bz) > 20) { B = palazzi(cx, cz, 130); bx = cx; bz = cz; }
      g.updateTraffic(dt); const t0 = performance.now(); g.updateCrowd(dt); if (i > 90) O.ms.push(performance.now() - t0);
      for (const e of C.events) if (e.t === 'hit') { if (e.player) O.invG++; else { O.inv++; if (O.es.length < 12) O.es.push(['investito', Math.round(e.x), Math.round(e.z)]); } }
      // nati e spariti: in vista = dentro l'inquadratura, senza palazzi davanti, entro 80 m
      const now = new Map(); for (const p of C.peds) if (vero(p)) now.set(p, [p.x, p.y, p.z, p.dead]);
      if (t > 6) {
        g_.getWorldDirection(M.d || (M.d = new V3())); const yaw = Math.atan2(M.d.x, M.d.z);
        const seen = (x, y, z) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); return d < 80 && Math.abs(ang(Math.atan2(dx, dz) - yaw)) < hfov && vista(B, cx, cy, cz, x, y + 1.5, z); };
        for (const [p, q] of now) if (!prev.has(p)) { O.nati++; if (!p.daAuto && seen(q[0], q[1], q[2])) { O.natiV++; if (O.nascV.length < 30) O.nascV.push(+Math.hypot(q[0] - cx, q[2] - cz).toFixed(0)); } }
        for (const [p, q] of prev) if (!now.has(p) && p.gone) { O.spar++; if (seen(q[0], q[1], q[2])) O.sparV++; }
      }
      prev = now;
      if (i % 6 === 0) {   // 5 volte al secondo: dov'è ognuno, quanto si muove davvero
        const L = [...now.keys()].filter((p) => !p.dead && !p.rag), hx = C.lx, hz = C.lz; let a = 0, b = 0, c = 0; for (const p of L) { const d = Math.hypot(p.x - hx, p.z - hz); if (d < 40) a++; if (d < 80) b++; if (d < 100) c++; } if (t > 6) { O.q40.push(a); O.q80.push(b); O.q100.push(c); }
        for (let k = 0; k < L.length; k++) {
          const p = L[k]; O.persS += 0.2; const cl = M.cls(p.x, p.z, p.y); O.cls[cl] = (O.cls[cl] || 0) + 1; O.modi[p.mode] = (O.modi[p.mode] || 0) + 1; if (/isola|autostrada|carreggiata|prato|galleria/.test(cl) && (i % 60 === 0) && O.es.length < 40) O.es.push([cl, Math.round(p.x), Math.round(p.z), p.mode, p.type, p.lead ? 'g' : '']);
          for (let m = k + 1; m < L.length; m++) { const q = L[m]; if (Math.abs(p.x - q.x) < 0.42 && Math.abs(p.z - q.z) < 0.42 && Math.hypot(p.x - q.x, p.z - q.z) < 0.42) O.coppie++; }
          for (const q of B) if (p.x > q[0] && p.x < q[2] && p.z > q[1] && p.z < q[3] && inR(p.x, p.z, q[4]) && p.y < q[5] - 1) { O.dentro++; break; }
          let s = mem.get(p); if (!s) mem.set(p, (s = { h: [], g0: -99, a0: -99, f0: -99, m0: 0, v: 0 })); const H = s.h; H.push([p.x, p.z, p.a, p.speed]); if (H.length > 151) H.shift(); const n = H.length;
          s.v += p.speed * 0.2;
          if (n > 5) {   // contro un muro: le gambe vanno e il corpo no
            const o = H[n - 6]; let leg = 0; for (let e = n - 5; e < n; e++) leg += H[e][3] * 0.2; const mov = Math.hypot(p.x - o[0], p.z - o[1]); if (leg > 0.6 && mov < leg * 0.35) O.muro++;
            if (p.speed > 2.2) O.cor++;
          }
          if (n > 40 && t - s.g0 > 10) { let r = 0, l = 0; const o = H[n - 41]; for (let e = n - 40; e < n; e++) { r += ang(H[e][2] - H[e - 1][2]); l += Math.hypot(H[e][0] - H[e - 1][0], H[e][1] - H[e - 1][1]); } if (Math.abs(r) > 1.9 * pi && Math.hypot(p.x - o[0], p.z - o[1]) < 5) { O.giri++; s.g0 = t; if (O.es.length < 60) O.es.push(['giro', Math.round(p.x), Math.round(p.z), p.mode]); } }
          if (n > 150 && t - s.a0 > 30) { let l = 0; for (let e = 1; e < n; e++) l += Math.hypot(H[e][0] - H[e - 1][0], H[e][1] - H[e - 1][1]); if (l > 15 && Math.hypot(p.x - H[0][0], p.z - H[0][1]) < 0.3 * l) { O.avanti++; s.a0 = t; } }
          if (n > 25 && t - s.f0 > 5) { let leg = 0, o = H[n - 26]; for (let e = n - 25; e < n; e++) leg += H[e][3] * 0.2; if (leg > 1.5 && Math.hypot(p.x - o[0], p.z - o[1]) < 0.4) { O.fermi++; s.f0 = t; if (O.es.length < 60) O.es.push(['incastrato', Math.round(p.x), Math.round(p.z), p.mode]); } }
          O.n++;
        }
      }
    }
    O.persone = mem.size; const st = (a) => { if (!a.length) return [0, 0, 0]; let s = 0, m = 1e9, M_ = -1e9; for (const v of a) { s += v; m = Math.min(m, v); M_ = Math.max(M_, v); } return [m, +(s / a.length).toFixed(1), M_]; }; O.q40 = st(O.q40); O.q80 = st(O.q80); O.q100 = st(O.q100);
    O.ms.sort((a, b) => a - b); O.msM = +(O.ms.reduce((s, v) => s + v, 0) / O.ms.length).toFixed(3); O.ms95 = +O.ms[Math.floor(O.ms.length * 0.95)].toFixed(3); O.ms99 = +O.ms[Math.floor(O.ms.length * 0.995)].toFixed(3); O.msX = +O.ms[O.ms.length - 1].toFixed(2); delete O.ms; for (const k in O.cls) O.cls[k] = +(O.cls[k] / O.n * 100).toFixed(1); return O;
  };
  M.folla = async (x, z, sec) => { await M.vai(x, z); g.DN.hour = 11; const h = g.hero; return M.gira(sec, (i, t) => { M.guarda(h.x, h.z, h.y, t * 0.12); }); };
  // attraversa la zona in auto seguendo la rete a 12 m/s
  M.auto = async (x, z, sec) => {
    const N = g.traffic.net; let A = null, bd = 1e9; const o = {}; for (const a of N.arcs) for (let s = 0; s < a.L; s += 10) { N.pos(a, s, 0, o); const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; A = a; } } let s = 0; N.pos(A, 0, 0, o); await M.vai(o.x, o.z); g.DN.hour = 11; g.ST.mode = 'car'; const c = g.car; let R = null, k = 0; const f0 = Math.random; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // a pezzi, per lasciare arrivare i riquadri
    const res = []; for (let q = 0; q < Math.ceil(sec / 30); q++) { res.push(M.gira(30, (i, t) => {
      s += 12 / 30; while (s > A.L) { s -= A.L; const nx = N.nodes[A.b].out.filter((B) => B !== A.rev && !(B.f & 2)); if (!nx.length) { A = A.rev || A; s = 0; break; } nx.sort((u, v) => (v.sx * A.ex + v.sz * A.ez) - (u.sx * A.ex + u.sz * A.ez)); A = nx[rnd() < 0.75 ? 0 : nx.length - 1]; }
      N.pos(A, Math.max(0.1, s), 0, o); const px = o.x, pz = o.z; N.pos(A, Math.min(A.L, s + 1.5), 0, o); const yaw = Math.hypot(o.x - px, o.z - pz) > 0.2 ? Math.atan2(o.x - px, o.z - pz) : c.yaw; c.x = px + Math.cos(yaw) * 0; c.z = pz; c.y = W.surfaceAt(px, pz, c.y + 2); c.yaw = yaw; c.u = 12; c.v = 0; c.speed = 12; M.guarda(px, pz, c.y, yaw); if (i % 10 === 0) W.update(px, pz, 12);
    })); for (let e = 0; e < 60; e++) { W.update(c.x, c.z, 60); await new Promise((r) => setTimeout(r, 8)); } await M.lc(c.x, c.z); }
    c.u = 0; g.ST.mode = 'foot'; g.hero.x = c.x; g.hero.z = c.z; const O = res[0]; for (const r of res.slice(1)) { for (const k of ['giri', 'avanti', 'fermi', 'muro', 'dentro', 'coppie', 'persS', 'inv', 'invG', 'nati', 'natiV', 'spar', 'sparV', 'persone']) O[k] += r[k]; for (const k of ['q40', 'q80', 'q100']) { O[k][0] = Math.min(O[k][0], r[k][0]); O[k][1] += r[k][1]; O[k][2] = Math.max(O[k][2], r[k][2]); } for (const k in r.cls) O.cls[k] = (O.cls[k] || 0) * O.n / (O.n + r.n) + r.cls[k] * r.n / (O.n + r.n); O.n += r.n; O.msM = Math.max(O.msM, r.msM); O.msX = Math.max(O.msX, r.msX); O.nascV.push(...r.nascV); }
    for (const k of ['q40', 'q80', 'q100']) O[k][1] = +(O[k][1] / res.length).toFixed(1); for (const k in O.cls) O.cls[k] = +O.cls[k].toFixed(1); return O;
  };
  // paura: folla avviata, poi quattro colpi di pistola (l'allarme che dà js/main.js) e un passante ucciso
  M.paura = async (x, z, sec, giri = 3) => {
    const R = []; for (let r = 0; r < giri; r++) {
      await M.vai(x, z); g.DN.hour = 11; const h = g.hero, dt = 1 / 30, B = palazzi(x, z, 90); M.gira(20, (i, t) => M.guarda(h.x, h.z, h.y, t * 0.12)); h.a = 0;
      let v = null, vd = 1e9; for (const p of C.peds) { if (!vero(p) || p.dead) continue; const d = Math.hypot(p.x - h.x, p.z - h.z); if (d < vd) { vd = d; v = p; } }
      const S = C.peds.filter((p) => vero(p) && !p.dead && p !== v).map((p) => ({ p, d0: Math.hypot(p.x - h.x, p.z - h.z), los: vista(B, h.x, h.y + 1.6, h.z, p.x, p.y + 1.5, p.z), x: p.x, z: p.z, react: -1, d: [], muro: 0, inc: 0, l: 0, verso: 0, dMin: 1e9 })).filter((s) => s.d0 < 60); let urla = 0, inv = 0, calmo = [], maxms = 0;
      for (let i = 0; i < sec / dt; i++) {
        const t = i * dt; if (i === 0 || i === 12 || i === 24 || i === 36) { C.alarm(h.x, h.z, 42, 0.95, true); if (i === 12 && v && !v.gone) C.shot(v, h, 200, 0, 1, 0.3); }
        g.updateTraffic(dt); const t0 = performance.now(); g.updateCrowd(dt); maxms = Math.max(maxms, performance.now() - t0); for (const e of C.events) { if (e.t === 'scream') urla++; if (e.t === 'hit') inv++; }
        for (const s of S) { const p = s.p; if (p.gone || p.rag || p.dead) continue; const mv = Math.hypot(p.x - s.x, p.z - s.z), d = Math.hypot(p.x - h.x, p.z - h.z); s.l += mv; if (p.speed > 1.5 && mv < p.speed * dt * 0.35) s.muro += dt; if (p.speed > 1.5 && d < s.last - 0.02) s.verso += dt; s.last = d; s.x = p.x; s.z = p.z; if (s.react < 0 && (p.speed > 2 || p.cower || p.flinch > 0.3 || /flee|cower|fear|fright|spavento|impietrito|guarda/.test(p.mode))) s.react = t; if (i % 30 === 29) s.d.push(+d.toFixed(1)); if (t > 8 && s.react >= 0 && !s.cal && /walk|idle|talk|cross/.test(p.mode) && p.speed < 2) s.cal = t; }
      }
      R.push({ S: S.map((s) => [+s.d0.toFixed(1), s.los ? 1 : 0, +s.react.toFixed(2), s.d[5] ?? -1, s.d[11] ?? -1, +s.muro.toFixed(1), +s.verso.toFixed(1), +(s.cal || -1).toFixed ? +(s.cal || -1).toFixed(1) : -1, s.p.mode, +s.l.toFixed(0)]), urla, inv, maxms: +maxms.toFixed(1) });
    } return R;
  };
};

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), err = []; p.setDefaultTimeout(200000);
  p.on('pageerror', (e) => err.push(e.message + (e.stack || '').split('\n')[1])); await p.goto(URL + '/index.html?q=' + q); await p.waitForFunction(() => window.__game && document.querySelector('#loading').classList.contains('done') && __game.traffic.net && __game.crowd.fo); await p.click('#go'); await p.waitForTimeout(500);
  await p.evaluate(arnese); const T = {};
  for (const i of scelti) {
    const [n, x, z, tipo] = POSTI[i], r = await p.evaluate(([m, x, z, s]) => window.__M[m](x, z, s), [modo, x, z, +sec]).catch((e) => (err.push(n + ' ' + e.message.slice(0, 200)), null)); if (!r) continue;
    if (modo === 'paura') {
      const S = r.flatMap((q) => q.S), fa = (a, f) => (a.length ? (100 * a.filter(f).length / a.length).toFixed(0) + '%' : '-'), me = (a) => (a.length ? (a.reduce((s, v) => s + v, 0) / a.length).toFixed(1) : '-');
      const riga = (t, L) => L.length && console.log(`   ${t}: ${L.length} persone, reagisce ${fa(L, (s) => s[2] >= 0 && s[2] < 2.5)} dopo ${me(L.filter((s) => s[2] >= 0).map((s) => s[2]))} s; metri dal pericolo ${me(L.map((s) => s[0]))} -> 6 s ${me(L.filter((s) => s[3] > 0).map((s) => s[3]))} -> 12 s ${me(L.filter((s) => s[4] > 0).map((s) => s[4]))}; corsa contro muri ${me(L.map((s) => s[5]))} s, verso chi spara ${me(L.map((s) => s[6]))} s; calmo dopo ${me(L.filter((s) => s[7] > 0).map((s) => s[7]))} s`);
      console.log(n, '| urla', r.map((q) => q.urla).join(' '), '| investiti', r.map((q) => q.inv).join(' '), '| ms max', r.map((q) => q.maxms).join(' ')); riga('entro 8 m', S.filter((s) => s[0] < 8)); riga('8-20 m in vista', S.filter((s) => s[0] >= 8 && s[0] < 20 && s[1])); riga('20-42 m in vista', S.filter((s) => s[0] >= 20 && s[0] < 42 && s[1])); riga('fino a 42 m, coperti', S.filter((s) => s[0] >= 8 && s[0] < 42 && !s[1])); if (process.env.DETT) console.log(JSON.stringify(S));
      continue;
    }
    const h = r.persS / 3600; console.log(`${n} [${tipo}] persone ${r.persone}, ${(r.persS / 60).toFixed(0)} min a persona | dove % ${Object.entries(r.cls).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')}`);
    console.log(`   quanti 40 m ${r.q40.join('/')}  80 m ${r.q80.join('/')}  100 m ${r.q100.join('/')} | per ora a persona: giri ${(r.giri / h).toFixed(1)}, avanti e indietro ${(r.avanti / h).toFixed(1)}, incastrati ${(r.fermi / h).toFixed(1)} | contro i muri ${(r.muro / r.n * 100).toFixed(2)}%, dentro i palazzi ${(r.dentro / r.n * 100).toFixed(2)}%, compenetrati ${(r.coppie / r.n * 100).toFixed(2)}% | nati in vista ${r.natiV}/${r.nati} (${r.nascV.slice(0, 12).join(' ')}), spariti in vista ${r.sparV}/${r.spar} | investiti ${r.inv} (dal giocatore ${r.invG}) | ms ${r.msM} p95 ${r.ms95} p99,5 ${r.ms99} max ${r.msX}`);
    if (process.env.DETT) console.log('   modi', JSON.stringify(r.modi), JSON.stringify(r.es));
    for (const k of [tipo, 'TUTTI']) { const t = T[k] || (T[k] = { n: 0, cls: {}, persS: 0, giri: 0, avanti: 0, fermi: 0, muro: 0, dentro: 0, coppie: 0, natiV: 0, nati: 0, sparV: 0, spar: 0, inv: 0, ms: [], q40: [], q80: [], q100: [] }); for (const c in r.cls) t.cls[c] = (t.cls[c] || 0) + r.cls[c] / 100 * r.n; for (const c of ['n', 'persS', 'giri', 'avanti', 'fermi', 'muro', 'dentro', 'coppie', 'natiV', 'nati', 'sparV', 'spar', 'inv']) t[c] += r[c]; t.ms.push(r.msM); for (const c of ['q40', 'q80', 'q100']) t[c].push(r[c]); }
  }
  for (const k in T) { const t = T[k], h = t.persS / 3600, q = (a) => a.map((v) => v.join('/')).join(' '); console.log(`== ${k}: ${(t.persS / 60).toFixed(0)} min a persona | ${Object.entries(t.cls).sort((a, b) => b[1] - a[1]).map(([c, v]) => c + ' ' + (v / t.n * 100).toFixed(1)).join(', ')}\n   giri ${(t.giri / h).toFixed(1)}/h avanti ${(t.avanti / h).toFixed(1)}/h incastrati ${(t.fermi / h).toFixed(1)}/h muri ${(t.muro / t.n * 100).toFixed(2)}% dentro ${(t.dentro / t.n * 100).toFixed(2)}% compenetrati ${(t.coppie / t.n * 100).toFixed(2)}% nati in vista ${t.natiV}/${t.nati} spariti ${t.sparV}/${t.spar} investiti ${t.inv} ms ${(t.ms.reduce((s, v) => s + v, 0) / t.ms.length).toFixed(3)} | 40 m ${q(t.q40)} | 80 m ${q(t.q80)}`); }
  if (process.env.JSON_OUT) require('fs').writeFileSync(process.env.JSON_OUT, JSON.stringify(T));
  console.log('errori', JSON.stringify(err)); await b.close();
})().catch((e) => { console.log('KO', e.message.slice(0, 800)); process.exit(1); });
