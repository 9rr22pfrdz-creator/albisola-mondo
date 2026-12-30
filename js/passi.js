// Dove si cammina (gt60): la griglia dei passanti, i percorsi con una meta e la via di fuga.
// Ogni riquadro ha una griglia di 256 x 256 caselle (0,78 m, le stesse di World.walkGrid) con una classe per casella: marciapiede,
// strisce, asfalto senza traffico, carreggiata, terra, prato, sabbia, vietato (isole delle rotonde, spartitraffico, autostrada, bocche
// delle gallerie) o chiuso (palazzi, muri, acqua, dirupi). Si ricava dai dati che ci sono: mappa delle superfici, ingombri, strisce, rete
// stradale. Si costruisce a pezzetti (lavora), mai tutta in un fotogramma.
// Sopra la griglia: una ricerca di percorso per volta, a rate (chiedi), e un campo di fuga per pericolo (fuga): da ogni casella la
// direzione verso il riparo più vicino, a distanza o dietro un angolo, uguale per tutti quelli che scappano.
const N = 256, CS = 200 / N;
export const PAV = 1, BORDO = 2, STR = 3, ASF = 4, CARR = 5, TERRA = 6, PRATO = 7, SAB = 8, VIET = 9, CHIUSO = 0, MURO = 10, STRETTO = 16;   // STRETTO: c'è un palo, un albero o un muro accanto
//              chiuso pav bordo str asf  carr terra prato sab viet muro
const COSTO = [0, 1, 1.35, 1.5, 2.2, 9, 3, 7, 1.8, 30, 0], FUGA = [0, 1, 1, 1, 1.05, 1.5, 1.4, 1.6, 1.3, 3, 0];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// coda a mucchio su array piatti: chiave K, valore V
class Mucchio {
  constructor(n) { this.K = new Float32Array(n); this.V = new Int32Array(n); this.n = 0; this.M = n; }
  metti(k, v) { if (this.n >= this.M) return; const K = this.K, V = this.V; let i = this.n++; while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  togli() { const K = this.K, V = this.V, r = V[0], n = --this.n, k = K[n], v = V[n]; this.k0 = K[0]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; return r; }
}
const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
const LF = 320, LG = 176;   // lato della finestra dei percorsi (250 m) e del campo di fuga (137 m), in caselle

export class Passi {
  // j: data/net.json com'è nel file, quando arriva (js/main.js, netReady); se non arriva entro 10 s si fa senza
  constructor(world) {
    this.W = world; this.j = null; this.t0 = performance.now(); this.R = null; this.job = null; this.fila = []; this.cer = null; this.campi = []; this.v = 0; this.CT = new Array(64).fill(null); this.CN = new Float64Array(64).fill(-1e9); this.CV = new Int32Array(64);   // gli ultimi riquadri letti
    const n = LF * LF; this.g = new Float32Array(n); this.da = new Uint8Array(n); this.st = new Uint16Array(n); this.giro = 0; this.H = new Mucchio(24000);
    this.camp = null; this.HF = new Mucchio(40000);
  }
  // ---- rete: archi per riquadro, anelli delle rotonde
  rete() {
    if (this.R) return this.R; let j = this.j; if (!j) { if (performance.now() - this.t0 < 10000) return null; j = { edges: [] }; } this.j = null;
    const W = this.W, T = W.TILE, seg = new Map(), pad = 10, E = j.edges, par = new Map(), top = (a) => { while (par.has(a) && par.get(a) !== a) a = par.get(a); return a; };
    for (const e of E) {
      const p = e[9], rk = e[3], fl = e[7]; if (fl & 1) { const a = top(e[0]), b = top(e[1]); par.set(a, a); par.set(b, a); }
      if (fl & 2 || rk < 4 || (fl & 72 && rk !== 10)) continue;   // gallerie; sterrati, strade private e corsie dei parcheggi: lì non passa il traffico
      for (let q = 0; q + 5 < p.length; q += 3) {
        const s = [p[q], p[q + 1], p[q + 3], p[q + 4], e[4], p[q + 2], p[q + 5], rk, fl & 1 ? 1.3 : e[5] && !(e[8] >= 2 && e[4] >= 3.3) ? 1.2 : Math.min(1.95, Math.max(0.9, e[4] * 0.5)) + 1.2]; const m = e[4] + pad;
        for (let i = Math.floor((Math.min(s[0], s[2]) - m - W.x0) / T); i <= Math.floor((Math.max(s[0], s[2]) + m - W.x0) / T); i++) for (let k = Math.floor((Math.min(s[1], s[3]) - m - W.z0) / T); k <= Math.floor((Math.max(s[1], s[3]) + m - W.z0) / T); k++) { const c = i + '_' + k; let L = seg.get(c); if (!L) seg.set(c, (L = [])); L.push(s); }
      }
    }
    // anello: i tratti di una rotonda messi in fila per angolo attorno al centro (vale anche per gli anelli schiacciati)
    const by = new Map(), rot = []; for (const e of E) if (e[7] & 1) { const k = top(e[0]); if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
    for (const L of by.values()) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const P = []; for (const e of L) for (let q = 0; q < e[9].length; q += 3) { const x = e[9][q], z = e[9][q + 1]; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; P.sort((a, b) => Math.atan2(a[0] - cx, a[1] - cz) - Math.atan2(b[0] - cx, b[1] - cz)); rot.push({ x0, x1, z0, z1, r: P.flat(), hw: L[0][4], cx, cz });
    }
    return (this.R = { seg, rot });
  }
  // ---- griglia di un riquadro, a tappe
  *costruisci(t) {
    const W = this.W, w = W.walkGrid(t), G = w.G, R = w.R, B = w.B, c = new Uint8Array(N * N), S = W.spC.get(t.k), lc = t.lc, C = W.CPT + 1, GS = W.GS, h = t.h, ox = t.ox, oz = t.oz; t.pgS = S ? S.length : 0; yield;
    // superfici, acqua e dirupi
    const rip = new Uint8Array(C * C); for (let j = 0; j < C - 1; j++) for (let i = 0; i < C - 1; i++) { const q = j * C + i, a = h[q], b = h[q + 1], d = h[q + C], e = h[q + C + 1], lo = Math.min(a, b, d, e); rip[q] = lo < -0.35 ? 2 : Math.max(a, b, d, e) - lo > 0.95 * GS ? 1 : 0; }
    for (let j = 0; j < N; j++) {
      const cj = Math.min(C - 2, Math.floor((j + 0.5) * CS / GS)) * C; if ((j & 15) === 15) yield;
      for (let i = 0; i < N; i++) {
        const q = j * N + i, g = G[q], u = cj + Math.min(C - 2, Math.floor((i + 0.5) * CS / GS)), k = rip[u]; let v;
        if (g >= 150) v = PAV; else if (g >= 120 && R[q] < 140) v = BORDO; else if (R[q] >= 122) v = ASF; else if (k === 2) v = CHIUSO; else if (k === 1) v = CHIUSO; else if (lc && lc.charCodeAt(u) === 52) v = SAB; else v = B[q] > 150 ? PRATO : TERRA;
        c[q] = v;
      }
    }
    yield;
    const T = W.TILE, box = (x0, z0, x1, z1, m) => [clamp(Math.floor((x0 - m - ox) / CS), 0, N - 1), clamp(Math.floor((z0 - m - oz) / CS), 0, N - 1), clamp(Math.floor((x1 + m - ox) / CS), 0, N - 1), clamp(Math.floor((z1 + m - oz) / CS), 0, N - 1)];
    // carreggiate col traffico e autostrade
    const RT = this.rete();
    let ns = 0; if (RT) for (const s of RT.seg.get(t.k) || []) {
      if ((++ns & 15) === 0) yield;
      const mot = s[7] === 10, hw = s[4] + (mot ? 1.2 : 0.5), dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, b = box(Math.min(s[0], s[2]), Math.min(s[1], s[3]), Math.max(s[0], s[2]), Math.max(s[1], s[3]), hw); if (b[0] >= b[2] && b[1] >= b[3]) continue;
      const mx = (s[0] + s[2]) / 2, mz = (s[1] + s[3]) / 2; if ((s[5] + s[6]) / 2 - W.groundAt(mx, mz) > 3.5) continue;   // un viadotto: sotto si passa
      for (let j = b[1]; j <= b[3]; j++) for (let i = b[0]; i <= b[2]; i++) { const q = j * N + i, x = ox + (i + 0.5) * CS - s[0], z = oz + (j + 0.5) * CS - s[1], u = clamp((x * dx + z * dz) / L2, 0, 1); const d2 = (x - dx * u) ** 2 + (z - dz * u) ** 2; if (d2 > hw * hw) continue; if (mot) c[q] = VIET; else if (c[q] === ASF) c[q] = CARR; else if (d2 < s[8] * s[8] && c[q] !== CHIUSO && c[q] !== CARR) c[q] = s[7] < 6 ? ASF : CARR; }   // dove le auto passano davvero non è marciapiede, anche se la mappa lo colora così; nei vicoli si cammina lo stesso, ma non ci si ferma
    }
    yield;
    // gallerie: la carreggiata dentro il tubo e gli imbocchi, dove il terreno è alla sua quota
    for (const tu of t.tunnels) { if (tu.ped) continue; const p = tu.p, hw = tu.w / 2 + 1; for (let k = 0; k + 5 < p.length; k += 3) { if (k % 18 === 15) yield; const ax = p[k], az = p[k + 2], dx = p[k + 3] - ax, dz = p[k + 5] - az, L2 = dx * dx + dz * dz || 1, b = box(Math.min(ax, ax + dx), Math.min(az, az + dz), Math.max(ax, ax + dx), Math.max(az, az + dz), hw); for (let j = b[1]; j <= b[3]; j++) for (let i = b[0]; i <= b[2]; i++) { const x = ox + (i + 0.5) * CS, z = oz + (j + 0.5) * CS, u = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1); if ((x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2 < hw * hw && W.groundAt(x, z) - (p[k + 1] + (p[k + 4] - p[k + 1]) * u) < 6) c[j * N + i] = VIET; } } }
    // ferrovie e autostrade su un impalcato (gt62): alle spallette, dove sotto non ci si sta in piedi, è chiuso; chi ci nasceva restava lì a girare su sé stesso
    for (const u of t.bridges) if (/^(rail|motorway|trunk)/.test(u.hw || '')) { const p = u.p, hw = u.w / 2 + 0.6; for (let k = 0; k + 5 < p.length; k += 3) { if (k % 18 === 15) yield; const ax = p[k], az = p[k + 2], dx = p[k + 3] - ax, dz = p[k + 5] - az, L2 = dx * dx + dz * dz || 1, b = box(Math.min(ax, ax + dx), Math.min(az, az + dz), Math.max(ax, ax + dx), Math.max(az, az + dz), hw); for (let j = b[1]; j <= b[3]; j++) for (let i = b[0]; i <= b[2]; i++) { const x = ox + (i + 0.5) * CS, z = oz + (j + 0.5) * CS, v = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1); if ((x - ax - dx * v) ** 2 + (z - az - dz * v) ** 2 < hw * hw && W.groundAt(x, z) > p[k + 1] + (p[k + 4] - p[k + 1]) * v - 2.2) c[j * N + i] = CHIUSO; } } }
    // isole delle rotonde
    if (RT) for (const r of RT.rot) if (r.x1 > ox && r.x0 < ox + T && r.z1 > oz && r.z0 < oz + T) { const b = box(r.x0, r.z0, r.x1, r.z1, 0); for (let j = b[1]; j <= b[3]; j++) for (let i = b[0]; i <= b[2]; i++) { const q = j * N + i; if (c[q] === CARR || c[q] === ASF || !dentro(ox + (i + 0.5) * CS, oz + (j + 0.5) * CS, r.r)) { if (c[q] === ASF && dentro(ox + (i + 0.5) * CS, oz + (j + 0.5) * CS, r.r)) c[q] = VIET; continue; } c[q] = VIET; } }
    yield;
    // strisce, anche dei riquadri accanto quando stanno sul confine
    for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) {
      const o = a || e ? W.tiles.get((t.i + a) + '_' + (t.j + e)) : t; if (!o) continue;
      for (const zb of o.zeb) { const m = zb[3] / 2 + 1.2; if (zb[0] < ox - m || zb[0] > ox + T + m || zb[1] < oz - m || zb[1] > oz + T + m) continue; const co = Math.cos(zb[2]), si = Math.sin(zb[2]), b = box(zb[0], zb[1], zb[0], zb[1], m + 1); for (let j = b[1]; j <= b[3]; j++) for (let i = b[0]; i <= b[2]; i++) { const q = j * N + i, x = ox + (i + 0.5) * CS - zb[0], z = oz + (j + 0.5) * CS - zb[1]; if (Math.abs(-x * co + z * si) < m && Math.abs(x * si + z * co) < 1.7 && c[q] !== PAV && c[q] !== BORDO && c[q] !== CHIUSO) c[q] = STR; else if (c[q] === VIET && Math.abs(-x * co + z * si) < m && Math.abs(x * si + z * co) < 1.7) c[q] = STR; } }
    }
    yield;
    // ingombri: palazzi pieni, muri e recinti; pali, alberi e auto ferme stringono il passaggio
    const segna = (x, z, r, v) => { const i0 = Math.max(0, Math.ceil((x - r - ox) / CS - 0.5)), i1 = Math.min(N - 1, Math.floor((x + r - ox) / CS - 0.5)), j0 = Math.max(0, Math.ceil((z - r - oz) / CS - 0.5)), j1 = Math.min(N - 1, Math.floor((z + r - oz) / CS - 0.5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = ox + (i + 0.5) * CS - x, dz = oz + (j + 0.5) * CS - z; if (dx * dx + dz * dz > r * r) continue; const q = j * N + i; if (v === STRETTO) c[q] |= STRETTO; else c[q] = v; } };
    const linea = (ax, az, bx, bz, r, v) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.45)); for (let e = 0; e <= n; e++) { const x = ax + (bx - ax) * e / n, z = az + (bz - az) * e / n; if (x > ox - 1 && z > oz - 1 && x < ox + T + 1 && z < oz + T + 1) segna(x, z, r, v); } };
    let nc = 0; const X = [];
    for (const L of [t.coll, S || []]) for (const e of L) {
      const k = L === t.coll ? e : e.c; if (!k || k.veh) continue; if ((++nc & 15) === 0) yield;
      if (k.c) { const x = k.c[0], z = k.c[1]; if (x < ox - 2 || z < oz - 2 || x > ox + T + 2 || z > oz + T + 2) continue; if (k.b && k.b.dead) continue; segna(x, z, k.c[2] + 0.75, STRETTO); if (k.c[2] >= 0.45 || (k.b && k.b.car)) segna(x, z, k.c[2] + 0.12, CHIUSO); }
      else if (k.seg) { const s = k.seg, g = W.groundAt((s[0] + s[2]) / 2, (s[1] + s[3]) / 2); if (k.tun || (k.w && k.w.dead) || g > k.y + 2.5 || g < k.y - 2.3) continue; linea(s[0], s[1], s[2], s[3], 0.9, STRETTO); linea(s[0], s[1], s[2], s[3], 0.52, CHIUSO); }
      else if (k.r && k.bb) {
        const b = k.bb; if (b[2] < ox - 1 || b[3] < oz - 1 || b[0] > ox + T + 1 || b[1] > oz + T + 1) continue; const g = W.groundAt((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); if ((k.y1 !== undefined && k.y1 < g + 0.3) || (k.y0 !== undefined && k.y0 > g + 2.4)) continue;
        const r = k.r, v = k.y1 === undefined || k.y1 > g + 2.2 ? MURO : CHIUSO, n = r.length; X.length = 0; const J0 = clamp(Math.floor((b[1] - oz) / CS), 0, N - 1), J1 = clamp(Math.floor((b[3] - oz) / CS), 0, N - 1);
        for (let j = J0; j <= J1; j++) { const z = oz + (j + 0.5) * CS; X.length = 0; for (let e = 0, m = n - 2; e < n; m = e, e += 2) { const za = r[e + 1], zb = r[m + 1]; if ((za > z) !== (zb > z)) X.push(r[e] + (r[m] - r[e]) * (z - za) / (zb - za)); } X.sort((p, q) => p - q); for (let e = 0; e + 1 < X.length; e += 2) for (let i = Math.max(0, Math.ceil((X[e] - ox) / CS - 0.5)), i1 = Math.min(N - 1, Math.floor((X[e + 1] - ox) / CS - 0.5)); i <= i1; i++) c[j * N + i] = v; }
        for (let e = 0, m = n - 2; e < n; m = e, e += 2) { linea(r[m], r[m + 1], r[e], r[e + 1], 0.85, STRETTO); linea(r[m], r[m + 1], r[e], r[e + 1], 0.36, CHIUSO); }
      }
    }
    yield;
    // spartitraffico e aiuole in mezzo alla strada: pezzi piccoli circondati solo da carreggiata, senza un palazzo accanto
    const vis = new Uint8Array(N * N), Q = new Int32Array(N * N);
    for (let j0 = 0; j0 < N; j0++) {
      if ((j0 & 15) === 15) yield;
      for (let i0 = 0; i0 < N; i0++) {
        const s = j0 * N + i0, k0 = c[s] & 15; if (vis[s] || !(k0 === PAV || k0 === BORDO || k0 === TERRA || k0 === PRATO)) continue;
        let a = 0, b = 0, bordo = false, casa = false, strada = false; Q[b++] = s; vis[s] = 1;
        while (a < b) { if ((a & 4095) === 4095) yield; const q = Q[a++], i = q & 255, j = q >> 8; if (i === 0 || j === 0 || i === 255 || j === 255) { bordo = true; continue; } for (const o of [q - 1, q + 1, q - N, q + N]) { const k = c[o] & 15; if (k === MURO) casa = true; else if (k === CARR || k === STR) strada = true; else if (k === ASF || k === SAB) casa = true; if (!vis[o] && (k === PAV || k === BORDO || k === TERRA || k === PRATO)) { vis[o] = 1; Q[b++] = o; } } }
        if (!bordo && !casa && strada && b < 260) for (let e = 0; e < b; e++) c[Q[e]] = VIET;   // fino a 160 m²
      }
    }
    // pavimento per blocchi di 25 m, con le mete: per sapere quanta gente ci sta e dove
    yield;
    const A = new Float32Array(64), I = []; for (let q = 0; q < N * N; q++) { const k = c[q]; if (k === PAV || k === BORDO) A[(q >> 13) * 8 + ((q & 255) >> 5)] += 1; else if (k === ASF || k === SAB) A[(q >> 13) * 8 + ((q & 255) >> 5)] += 0.12; }
    for (let q = 0; q < 64; q++) { A[q] *= CS * CS; I.push(null); }
    const P = []; for (const s of t.shops || []) P.push([s[0], s[1], s[2], 'vetrina']); for (const p of t.props || []) if (p[3] === 11) P.push([p[0], p[1], p[2], 'fermata']); else if (p[3] === 1 || p[3] === 88) P.push([p[0], p[1], p[2], 'panchina']);
    t.pa = A; t.pm = P; t.pz = new Array(64).fill(null); t.pg = c; this.v++;
  }
  // un po' di lavoro: griglie dei riquadri attorno, poi la ricerca in corso. ms: quanto tempo al massimo
  lavora(x, z, ms) {
    const W = this.W, t0 = performance.now(), T = W.TILE;
    if (!this.rete()) return;
    if (this.job && this.job.t.dead) this.job = null;
    if (!this.job && t0 >= (this.giroT || 0)) {   // riquadri da fare: si guarda quattro volte al secondo
      this.giroT = t0 + 250; for (let q = 0; q < 64; q++) if (this.CT[q] && this.CT[q].dead) { this.CT[q] = null; this.CN[q] = -1e9; }   // i riquadri scaricati non restano in memoria
      let best = null, bd = 1e9; const i = (x - W.x0) / T, j = (z - W.z0) / T;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const t = W.tiles.get((Math.floor(i) + a) + '_' + (Math.floor(j) + b)); if (!t || !t.ready || t.dead) continue; const S = W.spC.get(t.k), n = S ? S.length : 0; if (t.pg && t.pgS === n) continue; const d = Math.hypot(Math.floor(i) + a + 0.5 - i, Math.floor(j) + b + 0.5 - j) + (t.pg ? 5 : 0); if (d < bd && d < 6.4) { bd = d; best = t; } }
      if (best) { this.job = { t: best, g: this.costruisci(best) }; this.giroT = 0; }
    }
    if (this.job) { while (performance.now() - t0 < ms) if (this.job.g.next().done) { this.job = null; break; } if (this.job) return; }
    if (this.camp) { while (this.camp && performance.now() - t0 < ms) this.campoPasso(300); if (this.camp) return; }
    while ((this.cer || this.fila.length) && performance.now() - t0 < ms) this.cerca(160);
  }
  // (gt67) sulla schermata d'inizio: tutte le griglie attorno a chi gioca, a tappe
  *prepara(x, z) { do { this.lavora(x, z, 4); yield; } while (this.R && (this.job || performance.now() >= this.giroT)); }
  // ---- lettura: classe della casella (gi, gj caselle globali) o del punto; -1 se la griglia non c'è
  cella(gi, gj) {
    const i = gi >> 8, j = gj >> 8, q = (i & 7) << 3 | (j & 7), n = i * 4096 + j; let t = this.CT[q];
    if (this.CN[q] !== n || this.CV[q] !== this.v || (t && t.dead)) { t = this.W.tiles.get(i + '_' + j); if (!t || !t.pg) t = null; this.CT[q] = t; this.CN[q] = n; this.CV[q] = this.v; }
    return t ? t.pg[((gj & 255) << 8) | (gi & 255)] : -1;
  }
  gx(x) { return Math.floor((x - this.W.x0) / CS); }
  gz(z) { return Math.floor((z - this.W.z0) / CS); }
  classe(x, z) { const k = this.cella(this.gx(x), this.gz(z)); return k < 0 ? -1 : k & 15; }
  // si vede da (ax, az) a (bx, bz)? solo i palazzi coprono; m: metri da saltare all'inizio
  vede(ax, az, bx, bz, m = 0) { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.7), dx = (bx - ax) / n, dz = (bz - az) / n; let k = Math.ceil(m / 0.7), v = 0; for (; k < n; k++) { if ((this.cella(this.gx(ax + dx * k), this.gz(az + dz * k)) & 15) === MURO) { if (++v > 1) return false; } } return true; }
  // la retta fra due punti costa quanto (metri pesati)? Infinity se è chiusa
  retta(ax, az, bx, bz, C = COSTO) { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.5)); let s = 0; for (let k = 0; k <= n; k++) { const c = this.cella(this.gx(ax + (bx - ax) * k / n), this.gz(az + (bz - az) * k / n)); if (c < 0) return Infinity; const w = C[c & 15]; if (!w) return Infinity; s += w + (c & STRETTO ? 0.8 : 0); } return s / (n + 1) * L; }
  // il marciapiede più vicino a chi si trova dove non dovrebbe (in strada, in un'isola, in un'aiuola), arrivandoci dritto; null se non c'è entro una ventina di metri
  riva(x, z) {
    const gi = this.gx(x), gj = this.gz(z), W = this.W; let b = 1e9, o = null;
    for (let r = 1; r < 26 && r * CS < b; r++) for (let e = -r; e <= r; e++) for (const [i, j] of [[e, -r], [e, r], [-r, e], [r, e]]) {
      if ((this.cella(gi + i, gj + j) & 15) !== PAV) continue; const d = Math.hypot(i, j) * CS; if (d >= b) continue;
      const X = W.x0 + (gi + i * (1 + 0.6 / r) + 0.5) * CS, Z = W.z0 + (gj + j * (1 + 0.6 / r) + 0.5) * CS; if (this.retta(x, z, X, Z) < 1e6) { b = d; o = { x: X, z: Z }; }
    }
    return o;
  }
  // ---- percorsi: p è di chi lo chiede; m la meta { x, z }; fatto(path) con path = [{ x, z, att }] o null
  chiedi(p, m, fatto) { this.fila.push({ p, m, fatto }); }
  cerca(passi) {
    let S = this.cer;
    if (!S) {
      let q; do q = this.fila.shift(); while (q && q.p.gone); if (!q) return;
      const x = q.p.x, z = q.p.z, i0 = this.gx(x), j0 = this.gz(z), i1 = this.gx(q.m.x), j1 = this.gz(q.m.z), ox = i0 - LF / 2, oz = j0 - LF / 2;
      if (Math.abs(i1 - i0) > LF / 2 - 2 || Math.abs(j1 - j0) > LF / 2 - 2) return void q.fatto(null);
      if (++this.giro > 65000) { this.giro = 1; this.st.fill(0); }
      const s = (j0 - oz) * LF + i0 - ox, e = (j1 - oz) * LF + i1 - ox; this.H.n = 0; this.g[s] = 0; this.st[s] = this.giro; this.da[s] = 255; this.H.metti(0, s); S = this.cer = { q, ox, oz, s, e, n: 0, i1: i1 - ox, j1: j1 - oz, x, z, max: 2.6 * Math.hypot(i1 - i0, j1 - j0) + 60 };   // max: oltre è un giro assurdo, si rinuncia
    }
    const g = this.g, st = this.st, da = this.da, H = this.H, G = this.giro;
    while (passi-- > 0) {
      if (!H.n || S.n > 3600) { this.cer = null; return void S.q.fatto(null); }
      const u = H.togli(), ui = u % LF, uj = (u / LF) | 0; S.n++;
      if (u === S.e) { this.cer = null; return void S.q.fatto(S.q.p.gone ? null : this.strada(S)); }
      const gu = g[u], h0 = Math.hypot(ui - S.i1, uj - S.j1) * 1.5; if (H.k0 > gu + h0 + 0.01) continue;   // voce vecchia
      const cu = this.cella(S.ox + ui, S.oz + uj), ku = cu & 15, wu = cu < 0 ? 0 : COSTO[ku] || 6;
      for (let d = 0; d < 8; d++) {
        const D = D8[d], vi = ui + D[0], vj = uj + D[1]; if (vi < 1 || vj < 1 || vi >= LF - 1 || vj >= LF - 1) continue;
        const cv = this.cella(S.ox + vi, S.oz + vj); if (cv < 0) continue; const kv = cv & 15; let wv = COSTO[kv]; if (!wv) continue;
        if (d > 3) { const a = this.cella(S.ox + vi, S.oz + uj) & 15, b = this.cella(S.ox + ui, S.oz + vj) & 15; if (!COSTO[a] || !COSTO[b]) continue; }
        if (cv & STRETTO) wv += 0.8; if (kv === CARR && ku !== CARR) wv += 14;   // scendere in strada costa: si attraversa una volta sola e dritti
        const v = vj * LF + vi, ng = gu + (wu + wv) * 0.5 * D[2]; if ((st[v] === G && g[v] <= ng) || ng > S.max) continue;
        st[v] = G; g[v] = ng; da[v] = d; H.metti(ng + Math.hypot(vi - S.i1, vj - S.j1) * 1.5, v);
      }
    }
  }
  // dalle caselle ai punti: a pezzi (fuori strada, attraversamento), ognuno raddrizzato dove la retta non costa di più
  strada(S) {
    const P = []; let u = S.e; while (u !== S.s) { P.push(u); const D = D8[this.da[u]]; u -= D[1] * LF + D[0]; } P.push(S.s); P.reverse();
    const W = this.W, X = (q) => W.x0 + (S.ox + q % LF + 0.5) * CS, Z = (q) => W.z0 + (S.oz + ((q / LF) | 0) + 0.5) * CS, K = (q) => this.cella(S.ox + q % LF, S.oz + ((q / LF) | 0)) & 15, g = this.g, n = P.length, tot = g[S.e];
    const out = [{ x: S.x, z: S.z, att: null }], strd = (k) => k === CARR || k === STR; let i = 0;
    while (i < n - 1) {
      let j = i + 1, at = strd(K(P[j])) && !strd(K(P[i])); if (at) { let e = j; while (e < n - 1 && strd(K(P[e]))) e++; at = Math.hypot(X(P[e]) - X(P[i]), Z(P[e]) - Z(P[i])) < 19; if (!at) { out.push({ x: X(P[j]), z: Z(P[j]), att: null }); i = j; continue; } }   // più lungo non è un attraversamento: è una strada senza marciapiede, si va lungo il bordo
      if (at) {   // attraversamento: dal ciglio all'altro ciglio, dritto; le strisce contano se ci si cammina per metà
        let z = 0, m = 0; while (j < n - 1 && strd(K(P[j]))) { m++; if (K(P[j]) === STR) z++; j++; } const a = out[out.length - 1], bx = X(P[j]), bz = Z(P[j]);
        if (i > 0) { a.x = X(P[i]); a.z = Z(P[i]); } out.push({ x: bx, z: bz, att: { zeb: z > m * 0.5, l: Math.hypot(bx - a.x, bz - a.z) } }); i = j; continue;
      }
      while (j < n - 1 && strd(K(P[j + 1])) === strd(K(P[i]))) j++;
      let a = i; while (a < j) { let b = Math.min(j, a + 90), f = a + 1; while (b > a + 1) { const c = this.retta(X(P[a]), Z(P[a]), X(P[b]), Z(P[b])); if (c <= (g[P[b]] - g[P[a]]) * CS * 1.06 + 0.15) { f = b; break; } b = b - a > 12 ? Math.floor(a + (b - a) * 0.72) : b - 1; } out.push({ x: X(P[f]), z: Z(P[f]), att: null }); a = f; }
      i = j;
    }
    out.tot = tot * CS; return out;
  }
  // ---- fuga: campo attorno a un pericolo. F: quanto costa arrivare al riparo; si calcola a rate e serve a tutti quelli che scappano
  fuga(x, z, ora) {
    for (const c of this.campi) if ((c.x - x) ** 2 + (c.z - z) ** 2 < 36) { c.t = ora; return c; }
    if (this.camp && (this.camp.x - x) ** 2 + (this.camp.z - z) ** 2 < 36) return this.camp;
    if (this.camp) return this.campi[this.campi.length - 1] || this.camp;   // uno alla volta: intanto si usa quello di prima
    const c = this.campi.length < 3 ? { F: new Float32Array(LG * LG), O: new Uint8Array(LG * LG) } : this.campi.shift();
    Object.assign(c, { x, z, t: ora, ox: this.gx(x) - LG / 2, oz: this.gz(z) - LG / 2, ok: false, g: this.semina(c) }); c.F.fill(1e9); c.O.fill(0); this.camp = c; return c;
  }
  // (gt67) la preparazione del campo, a tappe: era mezzo fotogramma tutto nel momento del botto
  *semina(c) {
    // cosa si vede dal pericolo: raggi fino a 55 m; quello che resta fuori è coperto
    const m = LG / 2, L = 70; for (let a = 0; a < 440; a++) { if (a % 55 === 54) yield; const s = Math.sin(a * Math.PI / 220), q = Math.cos(a * Math.PI / 220); for (let r = 0; r < L; r++) { const i = Math.floor(m + 0.5 + s * r), j = Math.floor(m + 0.5 + q * r), k = this.cella(c.ox + i, c.oz + j); if (k > 0 && (k & 15) === MURO) break; c.O[j * LG + i] = 1; } }
    const H = this.HF; H.n = 0;
    for (let j = 2; j < LG - 2; j++) { if (j % 24 === 0) yield; for (let i = 2; i < LG - 2; i++) {
      const d = Math.hypot(i - m, j - m) * CS; if (d > 60 || d < 13) continue; const k = this.cella(c.ox + i, c.oz + j); if (k < 0 || !FUGA[k & 15] || (k & 15) === VIET || (k & 15) === CARR) continue;
      const q = j * LG + i; let f = -1; if (d >= 57) f = 0; else if (!c.O[q]) f = 4 + (57 - d) * 0.95;   // coperto va bene, ma più lontano è meglio; dentro l'ombra non si torna verso l'angolo
      if (f >= 0) { c.F[q] = f; H.metti(f, q); }
    } }
  }
  campoPasso(n) {
    const c = this.camp, H = this.HF, F = c.F, m = LG / 2; if (c.g) { if (c.g.next().done) c.g = null; return; }
    while (n-- > 0) {
      if (!H.n) { c.ok = true; this.camp = null; this.campi.push(c); return; }
      const u = H.togli(), f = F[u]; if (H.k0 > f + 0.001) continue; const ui = u % LG, uj = (u / LG) | 0; if (ui < 2 || uj < 2 || ui > LG - 3 || uj > LG - 3) continue; const cu = FUGA[this.cella(c.ox + ui, c.oz + uj) & 15] || 1;
      for (let d = 0; d < 8; d++) {
        const D = D8[d], vi = ui + D[0], vj = uj + D[1], k = this.cella(c.ox + vi, c.oz + vj), w = k < 0 ? 0 : FUGA[k & 15]; if (!w) continue;
        if (d > 3 && (!FUGA[this.cella(c.ox + vi, c.oz + uj) & 15] || !FUGA[this.cella(c.ox + ui, c.oz + vj) & 15])) continue;
        const r = Math.hypot(vi - m, vj - m) * CS, nf = f + (w + cu) * 0.5 * D[2] * CS * (1 + (c.O[vj * LG + vi] ? 0.15 : 0) + 9 * Math.exp(-r / 6)), v = vj * LG + vi; if (nf < F[v] - 1e-4) { F[v] = nf; H.metti(nf, v); }
      }
    }
  }
  valore(c, x, z) { const i = this.gx(x) - c.ox, j = this.gz(z) - c.oz; return i < 1 || j < 1 || i >= LG - 1 || j >= LG - 1 ? -1 : c.F[j * LG + i]; }
  // il punto a una dozzina di caselle lungo la discesa del campo: verso lì si corre. null se è già al riparo o fuori dal campo
  discesa(c, x, z, out, passi = 9) {
    let i = this.gx(x) - c.ox, j = this.gz(z) - c.oz; if (i < 2 || j < 2 || i >= LG - 2 || j >= LG - 2) return null; const F = c.F; let q = j * LG + i;
    if (F[q] >= 1e9) { let b = 1e9, bq = -1; for (let e = -3; e <= 3; e++) for (let f = -3; f <= 3; f++) { const v = (j + e) * LG + i + f; if (F[v] < b) { b = F[v]; bq = v; } } if (bq < 0) return null; q = bq; }
    for (let n = 0; n < passi; n++) { let b = F[q], bq = -1; for (let d = 0; d < 8; d++) { const v = q + D8[d][1] * LG + D8[d][0]; if (F[v] < b) { b = F[v]; bq = v; } } if (bq < 0) { if (n < 2) return null; break; } q = bq; const u = q % LG, w = (q / LG) | 0; if (u < 2 || w < 2 || u >= LG - 2 || w >= LG - 2) break; }
    out.x = this.W.x0 + (c.ox + q % LG + 0.5) * CS; out.z = this.W.z0 + (c.oz + ((q / LG) | 0) + 0.5) * CS; out.f = F[q]; return out;
  }
}
export function dentro(x, z, r) { let s = false; for (let k = 0, m = r.length - 2; k < r.length; m = k, k += 2) if ((r[k + 1] > z) !== (r[m + 1] > z) && x < (r[m] - r[k]) * (z - r[k + 1]) / (r[m + 1] - r[k + 1]) + r[k]) s = !s; return s; }
