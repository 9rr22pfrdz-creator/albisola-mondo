// Navigatore: percorsi sulla rete stradale del gioco (data/net.json, la stessa del traffico).
// In auto vale il senso unico e si evitano sterrati, corsie dei parcheggi e strade private (se non ci si parte o arriva);
// a piedi si può andare in tutti e due i sensi e niente autostrada. Il costo è il tempo: lunghezza diviso la velocità
// tipica della strada. Dal percorso nascono le indicazioni: a ogni incrocio dove si cambia strada una svolta
// (leggera, normale, stretta, inversione) con il suo angolo, alle rotonde il numero dell'uscita.
const RB = 1, TUN = 2, PRIV = 8, LINK = 32, AISLE = 64;
const CELL = 100;

// velocità tipica in m/s per rango (2 sterrato … 10 autostrada), se il tratto non ha un limite più basso
const VR = { 2: 4, 3: 6, 4: 6, 5: 9, 6: 11, 7: 13, 8: 14, 9: 19, 10: 30 };

class Heap {   // coda di priorità minima su [chiave, valore]
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(k, v) {
    const K = this.k, Vv = this.v; let i = K.length; K.push(k); Vv.push(v);
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; Vv[i] = Vv[p]; i = p; }
    K[i] = k; Vv[i] = v;
  }
  pop() {
    const K = this.k, Vv = this.v, top = Vv[0], lk = K.pop(), lv = Vv.pop(), n = K.length;
    if (n) {
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= lk) break; K[i] = K[c]; Vv[i] = Vv[c]; i = c; }
      K[i] = lk; Vv[i] = lv;
    }
    return top;
  }
}

export class Router {
  constructor(j) {
    this.names = j.names;
    const N = this.N = j.nodes.length;
    this.nx = new Float64Array(N); this.nz = new Float64Array(N);
    j.nodes.forEach(([x, z], i) => { this.nx[i] = x; this.nz[i] = z; });
    this.E = [];
    this.adj = Array.from({ length: N }, () => []);
    this.deg = new Uint8Array(N);
    this.grid = new Map();
    // caselli: per ogni tratto (indice nella rete, verso) la corsia fra le isole, la stessa del traffico (js/traffic.js)
    this.toll = new Map();
    for (const [cx, cz, a, L, full, fade] of j.tolls || []) { const T = { cx, cz, rx: Math.cos(a), rz: -Math.sin(a), full, fade }; for (const [e, fw, c] of L) this.toll.set(e * 2 + (fw ? 1 : 0), { T, c }); }
    let nr = -1;
    for (const e of j.edges) {
      nr++;
      const [a, b, ni, rank, hw, ow, kmh, f, , P] = e, n = P.length / 3; if (n < 2) continue;
      const X = new Float64Array(n), Z = new Float64Array(n), S = new Float64Array(n), Y = new Float32Array(n); let noY = true;
      for (let i = 0; i < n; i++) { X[i] = P[i * 3]; Z[i] = P[i * 3 + 1]; Y[i] = P[i * 3 + 2]; if (Y[i] !== 0) noY = false; if (i) S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); }
      if (noY) Y.fill(NaN);   // quota non data (come per il traffico): vale la superficie più alta, ponti compresi
      const L = Math.max(0.5, S[n - 1]);
      const v = Math.min(VR[rank] || 8, Math.max(4, (kmh || 50) / 3.6));
      const E = { id: this.E.length, nr, a, b, name: j.names[ni] || '', rank, hw, ow: !!ow, f, X, Z, Y, S, L, v };
      this.E.push(E);
      this.adj[a].push(E); if (b !== a) this.adj[b].push(E);
      this.deg[a]++; this.deg[b]++;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < n; i++) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); }
      for (let gi = Math.floor(x0 / CELL); gi <= Math.floor(x1 / CELL); gi++) for (let gj = Math.floor(z0 / CELL); gj <= Math.floor(z1 / CELL); gj++) {
        const k = gi + ',' + gj; let c = this.grid.get(k); if (!c) this.grid.set(k, c = []); c.push(E);
      }
    }
  }
  // si può percorrere? in auto niente sterrati, parcheggi, private; a piedi niente autostrada
  usable(E, mode) {
    if (mode === 'foot') return E.rank !== 10 && !(E.f & LINK && E.rank >= 8);
    return E.rank >= 3 && !(E.f & (PRIV | AISLE));
  }
  cost(E, d, mode) { return mode === 'foot' ? d / 1.4 : d / E.v; }
  // il tratto più vicino a un punto, con la posizione lungo il tratto; in auto si preferisce quello nel verso di marcia.
  // Per l'arrivo (dest) si preferiscono le strade dove ci si ferma: autostrade e gallerie solo se non c'è altro vicino, o se il
  // punto sta proprio sulla loro mezzeria (i checkpoint della gara in autostrada).
  nearest(x, z, mode, ax = 0, az = 0, dest = false) { return this.cands(x, z, mode, ax, az, dest, 1)[0] || null; }
  cands(x, z, mode, ax = 0, az = 0, dest = false, k = 6) {
    const per = new Map();
    for (let r = 1; r <= 4 && per.size < k; r++) {
      const gi = Math.floor(x / CELL), gj = Math.floor(z / CELL), seen = new Set();
      for (let i = gi - r; i <= gi + r; i++) for (let j = gj - r; j <= gj + r; j++) {
        for (const E of this.grid.get(i + ',' + j) || []) {
          if (seen.has(E)) continue; seen.add(E);
          if (!this.usable(E, mode) && E.rank < 2) continue;                 // in auto mai sui sentieri
          for (let q = 1; q < E.X.length; q++) {
            const xa = E.X[q - 1], za = E.Z[q - 1], dx = E.X[q] - xa, dz = E.Z[q] - za, l2 = dx * dx + dz * dz || 1e-9;
            const u = Math.max(0, Math.min(1, ((x - xa) * dx + (z - za) * dz) / l2)), px = xa + dx * u, pz = za + dz * u;
            let d = Math.hypot(x - px, z - pz);
            if (!this.usable(E, mode)) d += mode === 'car' ? 25 : 60;      // sterrati e parcheggi (a piedi l'autostrada) solo se non c'è altro vicino
            if (mode === 'car') {
              if (ax || az) { const l = Math.sqrt(l2), c = (dx * ax + dz * az) / l; if (E.ow && c < -0.3) d += 12; }   // contromano su un senso unico
            }
            if (dest && d > 1) d += (E.rank === 10 ? 80 : 0) + (E.f & TUN ? 40 : 0) + (E.f & LINK ? 20 : 0);
            const o = per.get(E);
            if (!o || d < o.d) per.set(E, { E, s: E.S[q - 1] + Math.sqrt(l2) * u, x: px, z: pz, d, tx: dx / Math.sqrt(l2), tz: dz / Math.sqrt(l2) });
          }
        }
      }
    }
    return [...per.values()].sort((a, b) => a.d - b.d).slice(0, k);
  }
  // la strada più vicina ovunque nel mondo (gt59): serve lontano dai riquadri costruiti, in volo o al largo, dove world.nearestRoad non
  // trova niente. Niente autostrade, gallerie, svincoli né strade private. { x, z, a, hw } o null
  vicina(x, z) {
    let b = null, bd = 1e9;
    for (const E of this.E) {
      if (!this.usable(E, 'car') || E.rank === 10 || E.f & (TUN | LINK)) continue;
      for (let q = 1; q < E.X.length; q++) {
        const xa = E.X[q - 1], za = E.Z[q - 1], dx = E.X[q] - xa, dz = E.Z[q] - za, u = Math.max(0, Math.min(1, ((x - xa) * dx + (z - za) * dz) / (dx * dx + dz * dz || 1e-9))), px = xa + dx * u, pz = za + dz * u, d = Math.hypot(x - px, z - pz);
        if (d < bd) { bd = d; b = { x: px, z: pz, a: Math.atan2(dx, dz), hw: E.hw }; }
      }
    }
    return b;
  }
  // quote delle strade che passano per un punto (più d'una dove si scavalcano)
  levels(x, z) {
    const out = [];
    for (const E of this.grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) for (let q = 1; q < E.X.length; q++) {
      const xa = E.X[q - 1], za = E.Z[q - 1], dx = E.X[q] - xa, dz = E.Z[q] - za, u = Math.max(0, Math.min(1, ((x - xa) * dx + (z - za) * dz) / (dx * dx + dz * dz || 1e-9)));
      if (Math.hypot(x - xa - dx * u, z - za - dz * u) < 1.5) { const y = E.Y[q - 1] + (E.Y[q] - E.Y[q - 1]) * u; if (y === y) out.push(y); }
    }
    return out;
  }
  // gara (gt71): da un passaggio all'altro si corre anche contromano, un po' più caro, dove la strada regolare fa un giro lungo; mai in autostrada, sulle
  // rampe e in rotonda. Senza, in Via Lagorio il navigatore mandava a fare un chilometro e mezzo per cento metri
  // percorso da (x, z) verso (tx, tz); (ax, az): direzione di marcia (per non partire contromano).
  // Si parte e si arriva da più tratti vicini insieme (ognuno con un sovrapprezzo per quanto è più lontano del primo):
  // un tratto chiuso (privato, senso unico che entra dal bordo, pezzo staccato) non blocca il percorso.
  route(fx, fz, tx, tz, mode = 'car', ax = 0, az = 0, gara = false) {
    const As = this.cands(fx, fz, mode, ax, az, false, 5), Bs = this.cands(tx, tz, mode, 0, 0, true, 6);
    // lontano da ogni strada (in volo, in mare, su un crinale) vale quella più vicina, dovunque sia (gt73)
    if (!As.length) { const v = this.vicina(fx, fz); if (v) As.push(...this.cands(v.x, v.z, mode, ax, az, false, 3)); }
    if (!Bs.length) { const v = this.vicina(tx, tz); if (v) Bs.push(...this.cands(v.x, v.z, mode, 0, 0, true, 3)); }
    if (!As.length || !Bs.length) return null;
    // secondi per metro in più: alla partenza poco (ci si immette dove conviene), all'arrivo molto (si arriva davanti al posto)
    // (in autostrada o su una sua rampa no: dall'altra parte del guardrail non si passa, si resta sulla carreggiata in cui si è)
    const hw = mode === 'car' && As[0].E.rank === 10 && As[0].d < As[0].E.hw + 1;
    for (const q of As) q.pen = (q.d - As[0].d) * (mode !== 'car' ? 0.75 : hw ? 5 : 0.5);
    for (const q of Bs) q.pen = (q.d - Bs[0].d) * 5;
    // se non c'è (sull'autostrada verso il bordo del mondo, in un pezzo staccato) si riprova permettendo,
    // carissimi, i tratti di solito esclusi e il contromano: meglio un'indicazione che nessuna
    return this.route1(As, Bs, fx, fz, tx, tz, mode, ax, az, false, gara) || this.route1(As, Bs, fx, fz, tx, tz, mode, ax, az, true);
  }
  route1(As, Bs, fx, fz, tx, tz, mode, ax, az, loose, gara = false) {
    const car = mode === 'car';
    const okFwd = () => true, contro = (E) => gara && E.rank < 9 && !(E.f & (RB | LINK)), okBack = (E) => !car || !E.ow || loose || contro(E);
    const pass = (E) => this.usable(E, mode) || (loose && (!car || E.rank >= 2));
    const ec = (E, d, back) => { let c = this.cost(E, d, mode); if (gara && back && E.ow) c = c * 1.5 + 2; if (loose) { if (!this.usable(E, mode)) c = c * 4 + 30; if (car && back && E.ow) c = c * 4 + 60; } return c; };
    const N = this.N, g = new Float64Array(N).fill(Infinity), prevE = new Int32Array(N).fill(-1), prevN = new Int32Array(N).fill(-1), from = new Int8Array(N).fill(-1);
    const H = new Heap(), vmax = car ? 30 : 1.4;
    let rB = 0; for (const B of Bs) rB = Math.max(rB, Math.hypot(B.x - tx, B.z - tz));
    const h = (i) => Math.max(0, Math.hypot(this.nx[i] - tx, this.nz[i] - tz) - rB) / vmax;
    const ends = new Set(); for (const q of As) ends.add(q.E); for (const q of Bs) ends.add(q.E);
    // arrivo: da un capo del tratto di arrivo fino al punto
    const atEnd = new Map(); const addEnd = (n, B, dir) => { let l = atEnd.get(n); if (!l) atEnd.set(n, l = []); l.push([B, dir]); };
    for (const B of Bs) { if (okFwd(B.E)) addEnd(B.E.a, B, 1); if (okBack(B.E)) addEnd(B.E.b, B, -1); }
    let goal = Infinity, gEnd = null;
    // partenza: dal punto sul tratto verso i suoi due capi (con una penalità se si deve fare inversione)
    As.forEach((A, ai) => {
      const turn = car && (ax || az) ? (A.tx * ax + A.tz * az) : 0, uF = turn < -0.3 ? 25 : 0, uB = turn > 0.3 ? 25 : 0;
      const seed = (n, c) => { if (c < g[n]) { g[n] = c; prevE[n] = A.E.id; prevN[n] = -2; from[n] = ai; H.push(c + h(n), n); } };
      if (okFwd(A.E)) seed(A.E.b, A.pen + ec(A.E, A.E.L - A.s, false) + uF);
      if (okBack(A.E)) seed(A.E.a, A.pen + ec(A.E, A.s, true) + uB);
      for (const B of Bs) {   // stesso tratto: diretto, se il verso lo permette
        if (A.E !== B.E) continue; let c = Infinity, dir = 0;
        if (B.s >= A.s && okFwd(A.E)) { c = ec(A.E, B.s - A.s, false) + uF; dir = 1; }
        else if (B.s < A.s && okBack(A.E)) { c = ec(A.E, A.s - B.s, true) + uB; dir = -1; }
        c += A.pen + B.pen; if (c < goal) { goal = c; gEnd = { direct: dir, A, B }; }
      }
    });
    const closed = new Uint8Array(N);
    while (H.size) {
      const n = H.pop(); if (closed[n]) continue; closed[n] = 1;
      if (g[n] + h(n) >= goal) break;
      for (const [B, dir] of atEnd.get(n) || []) { const c = g[n] + B.pen + ec(B.E, dir > 0 ? B.s : B.E.L - B.s, dir < 0); if (c < goal) { goal = c; gEnd = { n, dir, B }; } }
      for (const E of this.adj[n]) {
        if (!pass(E) && !ends.has(E)) continue;
        let m;
        if (E.a === n && okFwd(E)) m = E.b; else if (E.b === n && okBack(E)) m = E.a; else continue;
        if (E.a === E.b) continue;
        let c = g[n] + ec(E, E.L, m === E.a);
        if (car && E.id === prevE[n]) c += 30;                               // tornare indietro sullo stesso tratto: inversione
        if (c < g[m]) { g[m] = c; prevE[m] = E.id; prevN[m] = n; from[m] = from[n]; H.push(c + h(m), m); }
      }
    }
    if (!gEnd) return null;
    // ricostruzione: passi [tratto, verso] dalla partenza all'arrivo
    const steps = [], B = gEnd.B;
    if (gEnd.direct) steps.push([B.E, gEnd.direct, gEnd.A.s, B.s]);
    else {
      const mid = []; let n = gEnd.n;
      while (prevN[n] >= 0) { const E = this.E[prevE[n]]; mid.push([E, E.b === n && E.a === prevN[n] ? 1 : -1]); n = prevN[n]; }
      // primo pezzo: dal punto di partenza al capo n
      const E0 = this.E[prevE[n]], A = As[from[n]];
      steps.push([E0, n === E0.b ? 1 : -1, A.s, n === E0.b ? E0.L : 0]);
      for (let i = mid.length - 1; i >= 0; i--) { const [E, d] = mid[i]; steps.push([E, d, d > 0 ? 0 : E.L, d > 0 ? E.L : 0]); }
      steps.push([B.E, gEnd.dir, gEnd.dir > 0 ? 0 : B.E.L, B.s]);
    }
    return this.build(steps, { x: fx, z: fz }, { x: tx, z: tz }, mode, B);
  }
  // punti del percorso, distanze progressive e indicazioni
  build(steps, from, to, mode, B) {
    const P = [], C = [], Y = [], segE = [];   // punti (x, z), distanza progressiva, quota della strada (NaN: non data), tratto di ogni punto
    const add = (x, z, y, E) => { const n = P.length; if (n && Math.hypot(x - P[n - 2], z - P[n - 1]) < 0.3) return; const d = n ? C[C.length - 1] + Math.hypot(x - P[n - 2], z - P[n - 1]) : 0; P.push(x, z); C.push(d); Y.push(y); segE.push(E); };
    const ends = [];   // indice del punto in cui finisce ogni passo
    for (const [E, dir, s0, s1] of steps) {
      const lo = Math.min(s0, s1), hi = Math.max(s0, s1), at = (s) => this.at(E, s);
      const pts = [at(s0)]; const idx = [];
      for (let k = 0; k < E.S.length; k++) if (E.S[k] > lo + 0.01 && E.S[k] < hi - 0.01) idx.push(k);
      if (dir < 0) idx.reverse();
      for (const k of idx) pts.push([E.X[k], E.Z[k], E.Y[k]]);
      pts.push(at(s1));
      for (const [x, z, y] of this.lane(E, dir, pts)) add(x, z, y, E);
      ends.push(P.length / 2 - 1);
    }
    // indicazioni ai nodi fra un passo e l'altro
    const man = [], dirAt = (i, back) => {   // direzione del percorso al punto i (verso il prima o il dopo)
      const n = P.length / 2; let j = i;
      if (back) { while (j > 0 && Math.hypot(P[i * 2] - P[(j - 1) * 2], P[i * 2 + 1] - P[(j - 1) * 2 + 1]) < 12) j--; if (j === i) j = Math.max(0, i - 1); return [P[i * 2] - P[j * 2], P[i * 2 + 1] - P[j * 2 + 1]]; }
      while (j < n - 1 && Math.hypot(P[(j + 1) * 2] - P[i * 2], P[(j + 1) * 2 + 1] - P[i * 2 + 1]) < 12) j++; if (j === i) j = Math.min(n - 1, i + 1); return [P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]];
    };
    const ang = (a, b) => { const la = Math.hypot(a[0], a[1]) || 1, lb = Math.hypot(b[0], b[1]) || 1; const c = (a[0] * b[0] + a[1] * b[1]) / la / lb, s = (a[0] * b[1] - a[1] * b[0]) / la / lb; return Math.atan2(s, c); };
    for (let k = 0; k < steps.length - 1; k++) {
      const E = steps[k][0], F = steps[k + 1][0], i = ends[k];
      const node = steps[k][1] > 0 ? E.b : E.a;
      if (F.f & RB && !(E.f & RB)) {   // entro in rotonda: conto le uscite fino a quella giusta
        let exit = 0, j = k + 1;
        for (; j < steps.length && steps[j][0].f & RB; j++) {
          const nd = steps[j][1] > 0 ? steps[j][0].b : steps[j][0].a; const nx = steps[j + 1] ? steps[j + 1][0] : null;
          const outs = this.adj[nd].filter((X) => !(X.f & RB) && this.usable(X, mode) && (X.a === nd || !X.ow || mode === 'foot'));
          if (nx && !(nx.f & RB)) { exit++; break; }
          if (outs.length) exit++;
        }
        const out = steps[Math.min(j + 1, steps.length - 1)][0];
        const io = ends[Math.min(j, ends.length - 1)];   // punto in cui si esce dalla rotonda
        man.push({ s: C[i], i, io, type: 'rb', exit: Math.max(1, exit), name: out.name, a: ang(dirAt(i, true), dirAt(io, false)) });
        k = j; continue;
      }
      if (E.f & RB) continue;
      const a = ang(dirAt(i, true), dirAt(i, false)), deg = Math.abs(a) * 180 / Math.PI;
      const others = this.adj[node].filter((X) => X !== E && X !== F && this.usable(X, mode)).length;
      if (!others) continue;                     // niente incrocio: la strada continua
      if (deg < 28 && (F.name === E.name || !F.name || others < 2)) continue;   // dritto: solo se cambia strada a un incrocio vero
      man.push({ s: C[i], i, type: deg < 28 ? 'straight' : deg < 55 ? 'slight' : deg < 135 ? 'turn' : deg < 165 ? 'sharp' : 'uturn', right: a > 0, name: F.name, a });
    }
    // due indicazioni a pochi metri l'una dall'altra sono una manovra sola: resta la più decisa, col nome della strada in cui si finisce
    const RANK = { straight: 0, slight: 1, rb: 3, turn: 2, sharp: 3, uturn: 4 };
    for (let i = man.length - 1; i > 0; i--) {
      const a = man[i - 1], b = man[i]; if (b.s - a.s > 25) continue;
      const keep = RANK[b.type] >= RANK[a.type] ? b : a; keep.name = b.name || a.name; keep.s = a.s; keep.i = a.i; man.splice(i - 1, 2, keep);
    }
    const len = C[C.length - 1] || 0;
    man.push({ s: len, i: P.length / 2 - 1, type: 'arrive', name: '', a: 0 });
    return { P, C, Y, man, len, to, mode, endRoad: B };
  }
  // al casello il percorso passa in mezzo a una corsia, non sulle isole: si sposta con dolcezza come fa il traffico
  lane(E, dir, pts) {
    const q = this.toll.get(E.nr * 2 + (dir > 0 ? 1 : 0)); if (!q) return pts;
    const { T, c } = q, out = [];
    const put = (x, z, y) => {
      const dx = x - T.cx, dz = z - T.cz, u = Math.max(0, Math.min(1, (T.full + T.fade - Math.abs(dz * T.rx - dx * T.rz)) / T.fade)), k = (c - dx * T.rx - dz * T.rz) * u * u * (3 - 2 * u);
      out.push([x + T.rx * k, z + T.rz * k, y]);
    };
    pts.forEach(([x, z, y], i) => {
      if (i) { const [x0, z0, y0] = pts[i - 1], n = Math.ceil(Math.hypot(x - x0, z - z0) / 4); for (let k = 1; k < n; k++) put(x0 + (x - x0) * k / n, z0 + (z - z0) * k / n, y0 + (y - y0) * k / n); }
      put(x, z, y);
    });
    return out;
  }
  at(E, s) {
    const S = E.S; s = Math.max(0, Math.min(E.L, s)); let k = 1; while (k < S.length - 1 && S[k] < s) k++;
    const u = (s - S[k - 1]) / ((S[k] - S[k - 1]) || 1); return [E.X[k - 1] + (E.X[k] - E.X[k - 1]) * u, E.Z[k - 1] + (E.Z[k] - E.Z[k - 1]) * u, E.Y[k - 1] + (E.Y[k] - E.Y[k - 1]) * u];
  }
}

// in linea d'aria (gt73): in barca e in volo le strade non contano. Un punto ogni 40 m: sulla mappa segue il rilievo
export function diritta(x, z, tx, tz) {
  const len = Math.hypot(tx - x, tz - z), n = Math.max(1, Math.ceil(len / 40)), P = [], C = []; for (let i = 0; i <= n; i++) { P.push(x + (tx - x) * i / n, z + (tz - z) * i / n); C.push(len * i / n); }
  return { P, C, Y: null, len, man: [{ type: 'arrive', s: len, i: n }], diritta: true };
}

// il punto del percorso più vicino a (x, z) fra le distanze s0 e s1: [distanza progressiva, distanza dal percorso]
export function progress(R, x, z, s0, s1) {
  const P = R.P, C = R.C; let best = Infinity, bs = s0;
  for (let i = 1; i < C.length; i++) {
    if (C[i] < s0 - 1) continue; if (C[i - 1] > s1) break;
    const xa = P[(i - 1) * 2], za = P[(i - 1) * 2 + 1], dx = P[i * 2] - xa, dz = P[i * 2 + 1] - za, l2 = dx * dx + dz * dz || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - xa) * dx + (z - za) * dz) / l2)), d = Math.hypot(x - xa - dx * u, z - za - dz * u);
    if (d < best) { best = d; bs = C[i - 1] + (C[i] - C[i - 1]) * u; }
  }
  return [bs, best];
}

// testo di un'indicazione
export function say(m) {
  const lr = m.right ? 'destra' : 'sinistra', via = m.name ? (/^(Via|Viale|Corso|Piazza|Largo|Lungomare|Salita|Vico|Strada|Galleria|Passeggiata|Autostrada|Piazzale|Ponte|Calata|Molo|Località|Vicolo|Scalinata|Crosa|Discesa|Traversa)\b/.test(m.name) ? ' in ' + m.name : ' verso ' + m.name) : '';
  switch (m.type) {
    case 'rb': return `Alla rotonda prendi la ${m.exit}ª uscita${via}`;
    case 'straight': return 'Prosegui dritto' + via;
    case 'slight': return `Tieni la ${lr}` + via;
    case 'turn': return `Gira a ${lr}` + via;
    case 'sharp': return `Svolta stretta a ${lr}` + via;
    case 'uturn': return 'Fai inversione' + via;
    case 'arrive': return 'Arrivo';
  }
  return '';
}

export function fmtDist(d) {
  if (d >= 995) return (Math.round(d / 100) / 10).toLocaleString('it-IT') + ' km';
  if (d >= 100) return Math.round(d / 10) * 10 + ' m';
  return Math.max(0, Math.round(d / 5) * 5) + ' m';
}

// freccia dell'indicazione su un canvas quadrato
export function drawArrow(c, m, S) {
  c.clearRect(0, 0, S, S); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.fillStyle = '#fff';
  const k = S / 48; c.save(); c.scale(k, k); c.lineWidth = 5;
  if (m.type === 'arrive') {
    c.beginPath(); c.moveTo(16, 42); c.lineTo(16, 8); c.stroke();
    c.beginPath(); c.moveTo(16, 8); c.lineTo(36, 13); c.lineTo(16, 20); c.closePath(); c.fill();
    c.restore(); return;
  }
  if (m.type === 'rb') {
    c.beginPath(); c.arc(24, 22, 9, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(24, 44); c.lineTo(24, 31); c.stroke();
  }
  const a = m.type === 'uturn' ? Math.PI : m.a, ox = m.type === 'rb' ? 24 + Math.sin(a) * 9 : 24, oy = m.type === 'rb' ? 22 - Math.cos(a) * 9 : 24;
  if (m.type !== 'rb') { c.beginPath(); c.moveTo(24, 44); c.lineTo(24, 24); c.stroke(); }
  let ex, ey;
  if (m.type === 'uturn') { c.beginPath(); c.moveTo(24, 24); c.arc(16, 24, 8, 0, Math.PI, true); c.lineTo(8, 34); c.stroke(); ex = 8; ey = 38; c.beginPath(); c.moveTo(ex - 6, ey - 6); c.lineTo(ex, ey + 1); c.lineTo(ex + 6, ey - 6); c.closePath(); c.fill(); c.restore(); return; }
  const L = 16; ex = ox + Math.sin(a) * L; ey = oy - Math.cos(a) * L;
  c.beginPath(); c.moveTo(ox, oy); c.lineTo(ex, ey); c.stroke();
  const ux = Math.sin(a), uy = -Math.cos(a), px = -uy, py = ux;
  c.beginPath(); c.moveTo(ex + ux * 5, ey + uy * 5); c.lineTo(ex - ux * 4 + px * 7, ey - uy * 4 + py * 7); c.lineTo(ex - ux * 4 - px * 7, ey - uy * 4 - py * 7); c.closePath(); c.fill();
  c.restore();
}
