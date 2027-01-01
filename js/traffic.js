// Traffico sulla rete stradale (data/net.json): ogni auto segue la propria corsia, rispetta limiti, curve,
// precedenze, stop, semafori e rotonde, tiene la distanza da chi ha davanti e reagisce al giocatore
// (contromano, urti imminenti, clacson, sirena, veicoli lasciati in mezzo alla strada).
// Regole generali, nessun caso particolare: valgono per qualunque rete esportata da tools/net_export.py.
import { manda } from './risparmi.js?v=gt101';
import * as THREE from 'three';
import { VEHICLES, vehTraffic, vehLo, trafficVehicle, vehicleColor, driveModel, molleDi } from './vehicles.js?v=gt101';
import { ombraDi } from './uniti.js?v=gt101';
import { carMaterial, freeCarMat } from './models.js?v=gt101';
import { tintaIstanza } from './tinte.js?v=gt101';
import { DN, lightMaterial, MACCHIE } from './daynight.js?v=gt101';
import { MANOVRE } from './manovre.js?v=gt101';
import { GUIDATORE } from './guidatore.js?v=gt101';
import { CORSIE } from './corsie.js?v=gt101';
import { COLONNA } from './colonna.js?v=gt101';
import { pendenza } from './ombre.js?v=gt101';
import { contact, impulse, separate, slide, pushOut, inertia, carBody, carWrite } from './bodies.js?v=gt101';
import { ballo } from './urti.js?v=gt101';
import { passo as rovescia, causa, togli, scoppio } from './ribalta.js?v=gt101';
import { rotola, posaRuote, vestiRuote, perTraffico } from './ruote.js?v=gt101';

// le ruote di una geometria del traffico: di chi è ogni vertice, e il colore che le fa vedere girare. Restituisce il passo più lungo (js/ruote.js)
const girevole = (g, geo) => { const Q = perTraffico(geo); g.setAttribute('ruota', Q.ruota); g.setAttribute('color', Q.color); return Q.passo; };
const PD = [0, 0];   // pendenza sotto un'auto urtata
const RB = 1, PRIV = 8, LINK = 32, AISLE = 64, URB = 128;   // bandiere dei tratti
const COLORS = ['#c9c6bc', '#e6e2d4', '#8f9296', '#5b6f8c', '#7d2a2a', '#5e6b58', '#8a7a5c', '#3d4148', '#a9b7bd', '#6a4a35'];   // (gt64) solo per le vecchie, che poi si spengono ancora; le altre prendono la tavolozza delle strade (js/tinte.js)
const CAP = 60;                 // auto al massimo (posti delle istanze)
const PER = 16;                 // al massimo per tipo di veicolo
const PIENO = 36;               // auto al massimo col traffico normale (gt60); al 200% della modalità sviluppatore si arriva a CAP - 4
const R0 = 75, R1 = 225, R_DROP = 275;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------------------------------------------------
// Rete: nodi (incroci) e archi orientati (un tratto a doppio senso dà due archi, ognuno con la sua corsia)
// ---------------------------------------------------------------------------------------------------------
const F = [0, 0, 0, 1];
// uno spigolo dell'auto che sta in Q (da j: x, z, direzione) è dentro quella che sta in P (da i)? g: quanto tenersi larghi
const dentro = (P, i, Q, j, g = 0) => {
  const x = Q[j] - P[i], z = Q[j + 1] - P[i + 1], sx = Q[j + 2], sz = Q[j + 3], fx = P[i + 2], fz = P[i + 3];
  for (let a = -2.1; a < 3; a += 4.2) for (let b = -0.85; b < 1; b += 0.85) { const px = x + sx * a - sz * b, pz = z + sz * a + sx * b, f = px * fx + pz * fz, l = pz * fx - px * fz; if (f < 2.1 + g && f > -2.1 - g && l < 0.85 + g && l > -0.85 - g) return true; }
  return false;
};
export class Net {
  constructor(j) {
    const N = this.nodes = j.nodes.map(([x, z, y, f], i) => ({ i, x, z, y, f, out: [], inn: [], junc: false, rb: false, sig: null, inside: [], book: [], ced: null, cedT: 0 }));
    this.turns = new Map(); this.terne = new Map(); this.conf = new Map(); this.nT = 0; this._o = {};
    let arcs = [];
    for (let ei = 0; ei < j.edges.length; ei++) {
      const e = j.edges[ei];
      if (e[3] < 4 || (e[7] & (PRIV | AISLE)) || e[9].length < 6) continue;   // niente traffico su sterrati, strade private e corsie dei parcheggi
      const fw = this.mk(e, ei, true), bw = e[5] ? null : this.mk(e, ei, false);
      if (bw) { fw.rev = bw; bw.rev = fw; }
      arcs.push(fw); if (bw) arcs.push(bw);
    }
    for (const A of arcs) { N[A.a].out.push(A); N[A.b].inn.push(A); }
    // via i rami senza sbocco (in senso orientato): un'auto non deve mai trovarsi senza una strada davanti
    for (let ch = true; ch;) {
      ch = false;
      for (const A of arcs) if (A.ok) { const n = N[A.b]; if (n.f & 2) continue; let any = false; for (const B of n.out) if (B.ok && B !== A.rev) { any = true; break; } if (!any) { A.ok = false; ch = true; } }
    }
    arcs = arcs.filter((A) => A.ok); arcs.forEach((A, i) => { A.id = i; if (A.rev && !A.rev.ok) A.rev = null; });
    for (const n of N) { n.out = n.out.filter((A) => A.ok); n.inn = n.inn.filter((A) => A.ok); const es = new Set(); for (const A of n.out) es.add(A.e); for (const A of n.inn) es.add(A.e); n.junc = es.size >= 3; n.rb = n.out.some((A) => A.f & RB) || n.inn.some((A) => A.f & RB); }
    this.arcs = arcs;
    // caselli: vicino alla barriera ogni tratto porta nella sua corsia, fra due isole (scarto laterale c nel riferimento del casello)
    for (const [cx, cz, a, L, full, fade] of j.tolls || []) {
      const T = { cx, cz, fx: Math.sin(a), fz: Math.cos(a), rx: Math.cos(a), rz: -Math.sin(a), full, fade }, by = new Map(L.map(([e, fw, c]) => [e * 2 + fw, c]));
      for (const A of arcs) { const c = by.get(A.e * 2 + (A.fw ? 1 : 0)); if (c !== undefined) A.toll = { T, c }; }
    }
    // arretramento agli incroci: la linea d'arresto sta prima della strada che si incrocia
    const cut = (A, n) => {
      if (!n.junc) return Math.min(0.4 * A.L, 1.5);
      if (n.rb) return Math.min(0.45 * A.L, 3);
      let r = 0; for (const X of n.out) if (X.e !== A.e) r = Math.max(r, X.hw); for (const X of n.inn) if (X.e !== A.e) r = Math.max(r, X.hw);
      return Math.min(0.45 * A.L, clamp(r + 1.0, 3, 8.5));
    };
    const o = this._o;
    for (const A of arcs) {
      A.c0 = cut(A, N[A.a]); A.c1 = cut(A, N[A.b]); if (N[A.b].junc) A.c1 = this.arretra(A, N[A.b]);
      const d = Math.min(A.L, 4); this.pos(A, 0, 0, o); let x0 = o.x, z0 = o.z; this.pos(A, d, 0, o); let l = Math.hypot(o.x - x0, o.z - z0) || 1; A.sx = (o.x - x0) / l; A.sz = (o.z - z0) / l;
      this.pos(A, A.L - d, 0, o); x0 = o.x; z0 = o.z; this.pos(A, A.L, 0, o); l = Math.hypot(o.x - x0, o.z - z0) || 1; A.ex = (o.x - x0) / l; A.ez = (o.z - z0) / l;
    }
    // segnali: precedenza/stop in fondo al tratto, semafori d'incrocio (anche se segnati poco prima), semafori isolati.
    // Un semaforo segnato poco prima di un incrocio è dell'incrocio solo se ce l'hanno almeno due rami (e mai in rotonda):
    // altrimenti è un semaforo pedonale, e vale solo per quel tratto
    const near = (A, q) => q[1] === 1 && A.L - q[0] < 40, cnt = new Map();
    for (const A of arcs) { const n = N[A.b]; if (n.junc && !n.rb && A.ctl.some((q) => near(A, q))) { let g = cnt.get(n); if (!g) cnt.set(n, g = new Set()); g.add(A.e); } }
    for (const [n, g] of cnt) if (g.size >= 2) n.f |= 1;
    for (const n of N) if (n.rb) n.f &= ~1;
    for (const A of arcs) {
      const n = N[A.b], n0 = N[A.a];
      for (const q of A.ctl) {
        if ((q[1] === 2 || q[1] === 3) && A.L - q[0] < 35) { A.yt = Math.max(A.yt, q[1] === 2 ? 2 : 1); q[1] = 0; }
        else if (q[1] === 1) {
          if ((n.f & 1) && near(A, q)) q[1] = 0;                              // è il semaforo di questo incrocio
          else if ((n0.f & 1) && q[0] < 30 && q[2] === 0) q[1] = 0;           // è quello dell'altro senso, visto da dietro
        }
      }
      A.ctl = A.ctl.filter((q) => q[1] !== 0);
    }
    for (const n of N) if ((n.f & 1) && n.inn.length) { let b = n.inn[0]; for (const A of n.inn) if (A.rank > b.rank) b = A; n.sig = { ax: b.ex, az: b.ez, off: (n.i * 7.3) % 39 }; }
    this.cartelli(); if (j.dip) { const D = new Map(j.dip); for (const A of arcs) A.dip = D.get(A.e * 2 + (A.fw ? 1 : 0)) || 0; }   // riga dipinta più indietro (prima delle strisce pedonali): tools/segnaterra.mjs
    // rango di precedenza di ogni ramo al suo incrocio: rotonda > strada più importante > chi prosegue dritto > chi ha il segnale
    for (const A of arcs) {
      const n = N[A.b]; let thru = false;
      for (const B of n.out) if (B !== A.rev && B.rank >= A.rank && A.ex * B.sx + A.ez * B.sz > 0.8) thru = true;
      A.pri = A.rank * 10 + (A.f & RB ? 1000 : 0) - (A.f & LINK ? 3 : 0) + (thru ? 4 : 0) - (A.yt === 2 ? 300 : A.yt === 1 ? 200 : 0);
    }
    this.prosegue();   // chi continua chi, e dove si incontrano le corsie (js/corsie.js)
    // griglia per trovare i tratti vicini
    this.grid = new Map();
    for (const A of arcs) { const seen = new Set(); for (let s = 0; s <= A.L; s += 60) { this.pos(A, s, 0, o); const k = this.cell(o.x, o.z); if (seen.has(k)) continue; seen.add(k); let g = this.grid.get(k); if (!g) this.grid.set(k, g = []); g.push(A); } }
  }
  // (gt101) dove la carta non dice chi aspetta lo si decide come sulla strada: a ogni incrocio senza semaforo né rotonda due rami sono la strada principale
  // (i più importanti, larghi e dritti), e chi ci arriva dagli altri ha lo stop se entra di petto, il dare precedenza se entra di sbieco. I cartelli della
  // carta vincono. A.finto: cartello deciso qui, da disegnare per terra (js/segnaterra.js)
  cartelli() {
    const N = this.nodes, peso = (A) => A.rank * 10 + A.hw * 2 + (A.lanes > 1 ? 2 : 0) - (A.f & (8 | 64) ? 40 : 0), corto = (A) => A.L - A.c0 - A.c1 < 4.5 && N[A.a].junc && N[A.b].junc;
    for (const n of N) {
      if (!n.junc || n.rb || n.f & 1) continue; let P = null, Q = null, bp = -1e9, dx = 0, dz = 0;
      for (const A of n.inn) for (const B of n.out) {
        if (B.e === A.e) continue; const d = A.ex * B.sx + A.ez * B.sz; if (d < 0.35) continue;   // una strada che piega resta la stessa strada fino a una settantina di gradi
        const p = Math.min(peso(A), peso(B)) + 14 * d + (A.name && A.name === B.name ? 8 : 0) - (A.yt || B.rev && B.rev.yt ? 60 : 0); if (p > bp) { bp = p; P = A; Q = B; const l = Math.hypot(A.ex + B.sx, A.ez + B.sz) || 1; dx = (A.ex + B.sx) / l; dz = (A.ez + B.sz) / l; }
      }
      if (!P) continue; const pm = Math.min(P.rank, Q.rank);
      for (const A of n.inn) {
        if (A.e === P.e || A.e === Q.e || A.yt || A.rank > pm || A.rank >= 9 || corto(A) || !n.out.some((B) => B !== A.rev)) continue;   // gli innesti in autostrada e gli spartitraffico restano come sono
        const petto = Math.abs(A.ex * dx + A.ez * dz) < 0.62, piccola = pm <= 5 && (A.hw < 1.9 || P.hw < 1.9);
        A.yt = petto && !piccola && A.rank >= 5 && !(A.f & LINK) ? 2 : 1; A.finto = true;
      }
      // la strada importante piega di colpo e dritto davanti ne arriva una minore: aspetta la minore
      let su = 0, ha = false; for (const A of n.inn) { su = Math.max(su, A.rank); ha = ha || A.yt > 0; } if (!ha && su < 9) for (const A of n.inn) if (A.rank < su && !corto(A) && n.out.some((B) => B !== A.rev)) { A.yt = 1; A.finto = true; }
    }
  }
  // la linea d'arresto di chi arriva quasi di fianco a un'altra corsia (rotonde, innesti di sbieco) sta più indietro (gt60): chi aspetta
  // non deve avere il muso sulla strada di chi passa
  arretra(A, n) {
    const o = this._o, K = []; let c = A.c1; if (A.f & RB) return c;
    for (const X of n.out) if (X.e !== A.e && (n.rb ? X.f & RB : true)) K.push([X, 0]); for (const X of n.inn) if (X.e !== A.e && (n.rb ? X.f & RB : true)) K.push([X, 1]);
    const Q = []; for (const [X, fine] of K) { if (!n.rb) { this.pos(X, fine ? X.L : 0, 0, o); const px = o.x, pz = o.z; this.pos(A, A.L, 0, o); if (Math.abs(o.x - px) + Math.abs(o.z - pz) > 1 || this.angolo(A, X, fine) < 0.6) continue; } for (let s = 0; s <= Math.min(11, X.L); s += 1.6) { this.pos(X, fine ? X.L - s : s, X.lane, o); Q.push(o.x, o.z); } }
    if (!Q.length) return c; const max = Math.min(0.6 * A.L, 10);
    for (; c < max; c += 0.7) { this.pos(A, A.L - c - 0.4, A.lane, o); let ok = true; for (let i = 0; i < Q.length; i += 2) if ((o.x - Q[i]) ** 2 + (o.z - Q[i + 1]) ** 2 < 7) { ok = false; break; } if (ok) break; }
    return Math.max(A.c1, Math.min(c, max));
  }
  angolo(A, X, fine) { const n = A.n - 1, ax = A.X[n] - A.X[n - 1], az = A.Z[n] - A.Z[n - 1], i = fine ? X.n - 1 : 1, bx = X.X[i] - X.X[i - 1], bz = X.Z[i] - X.Z[i - 1]; return (ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz) || 1); }
  cell(x, z) { return (Math.floor(x / 120) + 512) * 1024 + Math.floor(z / 120) + 512; }

  // dove accostarsi per fermarsi accanto al punto (x, z) (quota y): il tratto e la distanza s lungo di esso, lontano da incroci
  // e rotonde, accostati al bordo destro; vince il bordo più vicino (quindi il senso di marcia dal lato giusto).
  // lat: di quanto il punto sta a destra della mezzeria. null se non c'è una strada entro maxD metri
  nearestLane(x, z, y, maxD = 70) {
    const o = this._o, seen = new Set(); let best = null, bd = 1e9;
    for (let i = Math.floor((x - maxD) / 120); i <= Math.floor((x + maxD) / 120); i++) for (let j = Math.floor((z - maxD) / 120); j <= Math.floor((z + maxD) / 120); j++) {
      const g = this.grid.get((i + 512) * 1024 + j + 512); if (!g) continue;
      for (const A of g) {
        if (seen.has(A.id) || (A.f & RB)) continue; seen.add(A.id);
        const lo = A.c0 + 5, hi = A.L - A.c1 - 5; if (hi < lo) continue;
        let bq = 1e18, bs = 0, lat = 0;
        for (let k = 0; k < A.n - 1; k++) {
          const ax = A.X[k], az = A.Z[k], dx = A.X[k + 1] - ax, dz = A.Z[k + 1] - az, l2 = dx * dx + dz * dz || 1e-6, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
          const px = ax + dx * t, pz = az + dz * t, q = (x - px) ** 2 + (z - pz) ** 2;
          if (q < bq) { bq = q; bs = A.S[k] + t * (A.S[k + 1] - A.S[k]); lat = ((x - px) * -dz + (z - pz) * dx) / Math.sqrt(l2); }
        }
        if (bq > maxD * maxD) continue;
        const s = clamp(bs, lo, hi); this.pos(A, s, A.hw - 0.3, o);
        if (!A.noY && y !== undefined && Math.abs(o.y - y) > 3.5) continue;   // un ponte o una galleria sopra o sotto
        const d = Math.hypot(o.x - x, o.z - z) + (A.rank < 5 ? 8 : 0);
        if (d < bd) { bd = d; best = { A, s, sb: bs, lat, d }; }
      }
    }
    return best;
  }
  // la strada verso il tratto T, all'indietro (Dijkstra sugli archi, senza inversioni a U, fino a maxD metri):
  // len[id] metri dall'inizio dell'arco all'inizio di T, nx[id] l'arco successivo. Le strade importanti costano meno
  toward(T, maxD = 900) {
    const n = this.arcs.length, len = new Float32Array(n).fill(Infinity), cost = new Float64Array(n).fill(Infinity), nx = new Int32Array(n).fill(-1);   // costi in doppia precisione: il confronto con quelli nel mucchio dev'essere esatto
    const hk = [], hv = [];   // mucchio binario (costo, arco)
    const push = (k, v) => { let i = hk.length; hk.push(k); hv.push(v); while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
    const pop = () => { const v = hv[0], k = hk.pop(), w = hv.pop(), m = hk.length; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = w; } return v; };
    cost[T.id] = 0; len[T.id] = 0; push(0, T.id);
    while (hk.length) {
      const c0 = hk[0], id = pop(); if (c0 > cost[id]) continue; const Y = this.arcs[id];
      for (const X of this.nodes[Y.a].inn) {
        if (X === Y.rev || X === T) continue;
        const l = len[id] + X.L; if (l > maxD) continue;
        const c = c0 + X.L * (X.rank >= 7 ? 1 : X.rank === 6 ? 1.15 : X.rank === 5 ? 1.5 : 2.6) + 6;
        if (c < cost[X.id]) { cost[X.id] = c; len[X.id] = l; nx[X.id] = id; push(c, X.id); }
      }
    }
    return { len, nx };
  }

  mk(e, ei, fwd) {
    const [a, b, ni, rank, hw, ow, kmh, f, lanes, P, ctl] = e, n = P.length / 3;
    const X = new Float32Array(n), Z = new Float32Array(n), Y = new Float32Array(n), S = new Float32Array(n), TX = new Float32Array(n), TZ = new Float32Array(n), NX = new Float32Array(n), NZ = new Float32Array(n);
    let noY = true;
    for (let i = 0; i < n; i++) { const k = (fwd ? i : n - 1 - i) * 3; X[i] = P[k]; Z[i] = P[k + 1]; Y[i] = P[k + 2]; if (Y[i] !== 0) noY = false; }
    for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.max(1e-3, Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]));
    // tangenti e normali ai vertici: la corsia è la spezzata spostata a destra, raccordata negli angoli
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      let ax = X[i] - X[i0], az = Z[i] - Z[i0], bx = X[i1] - X[i], bz = Z[i1] - Z[i]; const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
      if (la > 1e-6) { ax /= la; az /= la; } if (lb > 1e-6) { bx /= lb; bz /= lb; }
      if (la <= 1e-6) { ax = bx; az = bz; } if (lb <= 1e-6) { bx = ax; bz = az; }
      let tx = ax + bx, tz = az + bz; const l = Math.hypot(tx, tz); if (l < 1e-6) { tx = bx; tz = bz; } else { tx /= l; tz /= l; }
      const m = 1 / Math.max(0.62, tx * bx + tz * bz);
      TX[i] = tx; TZ[i] = tz; NX[i] = -tz * m; NZ[i] = tx * m;
    }
    const L = S[n - 1], rb = f & RB;
    let lane = 0, ml = false;
    if (!ow) lane = Math.min(1.95, hw * 0.5, Math.max(0.9, hw - 1.0));
    else if (!rb && lanes >= 2 && hw >= 3.3) { ml = true; lane = Math.min(1.9, hw * 0.45); }   // carreggiata a due corsie: si sta a destra
    let sor = -lane; if (ml && rank >= 10 && !(f & LINK) && hw > 4.8 && hw < 5.3) { lane = hw - 2.275; sor = lane - 3.75; }   // (gt72) autostrada: in mezzo alle corsie disegnate, non a cavallo del tratteggio; sor: dove si sorpassa
    let v = kmh / 3.6;   // (gt72) si va al limite della strada, ognuno col suo passo (c.vf); solo nelle vie strette ci si tiene sotto
    if (rank >= 10) v = Math.min(v, 32); else if (rank >= 7) v = hw < 2.9 ? Math.min(v, 11.5) : v;
    else if (rank === 6) v = Math.min(v, hw < 2.6 ? 11 : 13.9);
    else if (rank === 5) v = Math.min(v, 8.2 + clamp((hw - 1.6) / 1.4, 0, 1) * 4.8);
    else v = Math.min(v, 5.5);
    if (rb) v = Math.min(v, 8.5); if (f & LINK) v = Math.min(v, 17);
    const cl = [];
    for (let k = 0; k + 2 < ctl.length; k += 3) {
      const s = fwd ? ctl[k] : L - ctl[k], t = ctl[k + 1], d = ctl[k + 2];
      if (fwd ? d < 0 : d > 0) continue;
      if ((t === 2 || t === 3) && d === 0 && s < L / 2) continue;   // segnale senza verso: vale per chi va verso l'incrocio più vicino
      cl.push([s, t, d]);
    }
    cl.sort((p, q) => p[0] - q[0]);
    return { id: 0, e: ei, a: fwd ? a : b, b: fwd ? b : a, n, X, Z, Y, S, TX, TZ, NX, NZ, L, hw, rank, ow: !!ow, fw: fwd, toll: null, f, name: ni, lane, sor, ml, vmax: v, ctl: cl, rev: null, cars: [], ok: true, q: null, c0: 0, c1: 0, pri: 0, yt: 0, finto: false, dip: 0, noY, sx: 0, sz: 1, ex: 0, ez: 1 };
  }

  // punto della corsia a distanza s lungo l'arco, spostato di off metri a destra
  pos(A, s, off, o) {
    const S = A.S; if (s <= 0) s = 0; else if (s >= A.L) s = A.L;
    let lo = 0, hi = A.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const f = (s - S[lo]) / (S[hi] - S[lo] || 1), g = 1 - f;
    const tx = A.TX[lo] * g + A.TX[hi] * f, tz = A.TZ[lo] * g + A.TZ[hi] * f, tl = Math.hypot(tx, tz) || 1;
    o.x = A.X[lo] * g + A.X[hi] * f + (A.NX[lo] * g + A.NX[hi] * f) * off; o.z = A.Z[lo] * g + A.Z[hi] * f + (A.NZ[lo] * g + A.NZ[hi] * f) * off;
    o.y = A.Y[lo] * g + A.Y[hi] * f; o.tx = tx / tl; o.tz = tz / tl; if (A.toll) this.funnel(A, off, o); return o;
  }
  // al casello: la traiettoria si sposta con dolcezza nella corsia libera fra le isole (piena fra le isole, poi sfuma)
  funnel(A, off, o) {
    const { T, c } = A.toll, dx = o.x - T.cx, dz = o.z - T.cz, f = dx * T.fx + dz * T.fz, u = clamp((T.full + T.fade - Math.abs(f)) / T.fade, 0, 1); if (u <= 0) return;
    const w = u * u * (3 - 2 * u), dw = u < 1 ? -6 * u * (1 - u) / T.fade * Math.sign(f) : 0, tf = o.tx * T.fx + o.tz * T.fz, tr = o.tx * T.rx + o.tz * T.rz, d = tf >= 0 ? 1 : -1;
    const q = c - d * clamp(off - A.lane, -0.6, 0.6) - (dx * T.rx + dz * T.rz), k = q * w; o.x += T.rx * k; o.z += T.rz * k;
    const r = tr * (1 - w) + q * dw * tf, l = Math.hypot(tf, r) || 1; o.tx = (T.fx * tf + T.rx * r) / l; o.tz = (T.fz * tf + T.rz * r) / l;
  }

  // vicino alla barriera di un casello lo scarto dalla propria corsia si assorbe (0 = lontano, 1 = fra le isole)
  tollW(A, x, z) { const T = A.toll && A.toll.T; if (!T) return 0; return clamp((T.full + 14 - Math.abs((x - T.cx) * T.fx + (z - T.cz) * T.fz)) / 14, 0, 1); }
  // due svolte nello stesso incrocio si intralciano?
  conflict(T1, T2) {
    if (T1 === T2 || T1.A === T2.A) return false;          // stesso ramo: uno segue l'altro
    if (T1.B === T2.B) return true;                        // stessa uscita
    const opp = T1.A.rev === T2.B && T1.B.rev === T2.A, bocca = T1.A.rev === T2.B || T1.B.rev === T2.A;   // sensi opposti della stessa strada: di solito ci si passa, a meno che la curva sia così stretta che i percorsi si toccano
    const key = T1.id < T2.id ? T1.id * 65536 + T2.id : T2.id * 65536 + T1.id; let c = this.conf.get(key);
    if (c === undefined) {
      c = false;
      // (gt72) si guarda anche qualche metro prima e dopo: chi svolta stretto esce largo, e sulla bocca della via incontra chi ne sta uscendo
      const P1 = this.orma(T1), P2 = this.orma(T2), U1 = T1.ou, U2 = T2.ou, m1 = T1.len + 7, m2 = T2.len + 7, l = opp ? 0.8 : bocca ? 2.6 : 3.2; for (let i = 0; i < P1.length && !c; i += 4) if (U1[i >> 2] < m1) for (let k = 0; k < P2.length; k += 4) { if (U2[k >> 2] > m2) continue; const dx = P1[i] - P2[k], dz = P1[i + 1] - P2[k + 1], d = dx * dx + dz * dz; if (d < l || d < 18 && (dentro(P1, i, P2, k, opp ? -0.15 : 0) || dentro(P2, k, P1, i, opp ? -0.15 : 0))) { c = true; break; } }
      this.conf.set(key, c);
    }
    return c;
  }
  // dove passa davvero il centro di un'auto che fa la svolta T, da 4 m prima fin dove è di nuovo in corsia: x e z di fila, ogni metro circa, con la
  // direzione; in T.ou i metri dalla linea. Se T è un pezzo di una curva a cavallo di un tratto corto, tutte le curve di cui fa parte
  orma(T) {
    if (T.orma) return T.orma; const L = T.orma = [], U = T.ou = [], A = T.A, B = T.B, N = this.nodes; let base = false;
    const pezzo = (Q, da, a, k) => { this.scia(Q); for (let i = 0; i < Q.scia.length; i += 4) { const u = Q.su[i >> 2]; if (u < da || u > a) continue; L.push(Q.scia[i], Q.scia[i + 1], Q.scia[i + 2], Q.scia[i + 3]); U.push(u - k); } };
    if (B.corto) for (const Y of N[B.b].out) if (Y !== B.rev) { const K = this.tre(A, B, Y); if (K) pezzo(K, -9, T.len + 7, 0); else base = true; }
    if (A.corto) for (const X of N[A.a].inn) if (X !== A.rev) { const K = this.tre(X, A, B); if (K) pezzo(K, K.ku - 4, 1e9, K.ku); else base = true; }
    if (base || !L.length) pezzo(T, -9, 1e9, 0); return L;
  }
  // la scia di chi segue la curva Q. Dove è più stretta di quanto le ruote possano girare si esce larghi: si prova una volta, col modello di chi guida (js/guidatore.js)
  scia(Q) {
    if (Q.scia) return; const o = this._o, L = Q.scia = [], U = Q.su = [], e = Q.A.L - Q.A.c1, dopo = Q.B.L - Q.B.c0, fine = Q.len + Math.min(dopo, clamp(Q.p1 + 2, 7, 13)), a = Math.max(-4, -e); let km = 0; for (const k of Q.C.K) km = Math.max(km, Math.abs(k));
    const pt = (u) => { if (u < 0) Q.p0 >= -u ? this.tpos(Q, u, 0, o) : this.corsia(Q.A, Math.max(0, e + u), 0, o); else if (u <= Q.len + Q.p1) this.tpos(Q, u, 0, o); else this.corsia(Q.B, Math.min(Q.B.L, Q.B.c0 + u - Q.len), 0, o); };
    if (km < 0.22) { for (let u = a; u <= fine; u += 1) { pt(u); L.push(o.x, o.z, o.tx, o.tz); U.push(u); } return; }
    pt(a); let x = o.x, z = o.z, y = Math.atan2(o.tx, o.tz), g = 0, kr = o.k, u = a, um = a, fermo = 0; const wb = 2.6, bd = 1.3, ds = 0.2;
    for (let i = 0; i < 260 && u < fine; i++) {
      const fx = Math.sin(y), fz = Math.cos(y); if (!(i % 5)) { L.push(x, z, fx, fz); U.push(u); } pt(u); u += clamp((x - o.x) * o.tx + (z - o.z) * o.tz, -0.5, 0.5); if (u > um + 0.02) { um = u; fermo = 0; } else if (++fermo > 6) break; pt(u); const lat = (z - o.z) * o.tx - (x - o.x) * o.tz, v = Math.max(2.1, this.tcap(Q, u)), dt = ds / v; kr += (o.k - kr) * ds / bd;
      const cu = Math.atan2(fz * o.tx - fx * o.tz, fx * o.tx + fz * o.tz) + bd * Math.tan(g) / wb, la = Math.max(2.8, v * 0.8), q = clamp(Math.atan(wb * (kr - 2 / la * (cu + clamp(lat / (2 * la), -0.62, 0.62)))), -0.76, 0.76), gr = 1.6 / (1 + v * 0.06) * dt; g += clamp((q - g) * Math.min(1, dt * 10), -gr, gr);
      const dy = -ds * Math.tan(g) / wb, m = y + dy / 2, rx = x - fx * bd + ds * Math.sin(m), rz = z - fz * bd + ds * Math.cos(m); y += dy; x = rx + Math.sin(y) * bd; z = rz + Math.cos(y) * bd; u += ds;
    }
  }
  // quanto prima della linea ci si ferma su A, perché chi svolta nella nostra via non ci prenda il muso (si misura la prima volta che serve). Se nessun posto è
  // del tutto fuori dalla sua strada, quello che ne tocca meno: per il resto ci si dà il turno (ingombra)
  // A.ld: e quanto a destra ci si tiene, se dal centro della corsia si darebbe più fastidio
  linea(A) {
    if (A.ln !== undefined) return A.ln; A.ln = A.ld = 0; const n = this.nodes[A.b], B = A.rev, e = A.L - A.c1, o = this._o, Q = []; let max = Math.min(11, e - A.c0 - 3), imm = false; if (!n.junc || A.f & RB) return 0;
    if (B) for (const X of n.inn) if (X !== A && !this.scomoda(null, X, B)) Q.push(this.orma(this.turn(X, B)));
    // immissione: la strada più importante corre già accanto alla mia da prima dell'incrocio, si aspetta dove c'è ancora posto per due
    for (const X of n.inn) if (X !== A && X.pri > A.pri && X.ex * A.ex + X.ez * A.ez > 0.8) { const P = []; imm = true; max = Math.min(26, e - A.c0 - 3); for (let d = 0; d < Math.min(34, X.L - X.c1); d += 1) { this.corsia(X, X.L - X.c1 - d, 0, o); P.push(o.x, o.z, o.tx, o.tz); } Q.push(P); }
    const ds = imm || A.ow || A.toll !== null || !Q.length ? 0 : clamp((A.hw - 0.43 - this.asse(A, e - 3)) * 0.9, 0, 0.9);
    let best = 0, bc = 1e9; for (const ld of ds > 0.2 ? [0, ds] : [0]) for (let q = 0, b0 = ld ? 2 : 0; q < Math.max(0.5, max) && q + b0 < bc; q += 0.5) {   // il palmo di margine vale qualche metro d'arretramento, non toccarsi li vale tutti
      this.corsia(A, e - q - 2.5, ld, o); F[0] = o.x; F[1] = o.z; F[2] = o.tx; F[3] = o.tz; let c = 0, toc = 0;
      for (const P of Q) for (let i = 0; i < P.length; i += 4) if ((P[i] - o.x) ** 2 + (P[i + 1] - o.z) ** 2 < 24) for (let g = 2; g >= 0; g--) { const m = g * 0.25 - 0.1 + (imm ? 0.05 : 0); if (dentro(F, 0, P, i, m) || dentro(P, i, F, 0, m)) { c = Math.max(c, imm ? (3 - g) * 9 : [12, 4, 1.5][g]); if (g === 0) toc++; } else break; }
      c += q + b0 + toc * 3; if (c < bc) { bc = c; best = q; A.ld = ld; }
    }
    return A.ln = Math.max(best, Math.min(A.dip || 0, Math.max(0, e - A.c0 - 3)));
  }
  // semaforo d'incrocio visto dal ramo A: 0 rosso, 1 giallo, 2 verde (due fasi, una per asse)
  sigState(n, A, t) {
    const g = n.sig, ph = (t + g.off) % 39, own = Math.abs(A.ex * g.ax + A.ez * g.az) > 0.7 ? 0 : 1, p = own ? ph - 20.5 : ph;
    return p < 0 ? 0 : p < (own ? 14 : 16) ? 2 : p < (own ? 17 : 19) ? 1 : 0;
  }
  // semaforo isolato (attraversamento pedonale): quasi sempre verde
  soloSig(A, t) { const ph = (t + A.e * 3.7) % 44; return ph < 34 ? 2 : ph < 37 ? 1 : 0; }
}

// ---------------------------------------------------------------------------------------------------------
// quanto traffico ora per ora (1 = giorno pieno): di notte poco, ma mai strade morte
const ORE = [0.45, 0.36, 0.32, 0.32, 0.34, 0.42, 0.62, 0.88, 1.05, 1, 0.94, 0.96, 1.02, 1, 0.94, 0.94, 0.98, 1.05, 1.08, 1.02, 0.9, 0.78, 0.66, 0.55];
export class Traffic {
  constructor(scene, world) {
    this.world = world; this.scene = scene; this.net = null; this.cars = []; this.events = []; this.obst = []; this.obst2 = []; this.owned = 0;
    this.shapes = []; this.made = []; this.t = 0; this.dt = 0; this.spawnT = 0; this.nearT = 0; this.near = []; this.nearW = []; this.want = 0; this.nid = 1;
    this.tA = []; this.tN = []; this.bod = []; this.fissi = []; this.calls = []; this.filled = false; this.K = 1; this.nf = 0; this.honkT = 0; this.vie = new Map(); this.onBail = null; this.sirenNear = null;
    this.crossers = []; this.pedBod = [];   // pedoni sulle strisce e in strada (li riempie la folla, js/peds.js)
    this.P = { active: false, driving: false, x: 0, y: 0, z: 0, hx: 0, hz: 1, vx: 0, vz: 0, vx0: 0, vz0: 0, sp: 0, v: 0, L: 4.3, W: 1.8, m: 1300, horn: false, siren: false, walker: null, car: null, offs: [0], r: 0.9 };
    this.view = { x: 0, z: 0, dx: 0, dz: 1 };
    this.mat = carMaterial(true); this.mat.userData.u.uLamp.value.set(0, 0.3, 0.001);
    world.dynT = []; this.pool = [];
    this._o = {}; this._w = []; this.sx = new Float32Array(64); this.sz = new Float32Array(64); this.stx = new Float32Array(64); this.stz = new Float32Array(64); this.sd = new Float32Array(64);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._s = new THREE.Vector3(1, 1, 1); this._s2 = new THREE.Vector3(1, 1, 1); this.maN = 0; this._p = new THREE.Vector3(); this._c = new THREE.Color();
  }
  async load(url) { try { const j = await (await fetch(url)).json(); this.raw = j; this.net = new Net(j); this.lights(); } catch (e) { console.warn('rete stradale non caricata', e); } }   // raw: la rete com'è nel file, per la mappa e il navigatore

  // lanterne dei semafori: una per ogni ramo regolato, a destra della linea d'arresto, con la luce giusta accesa
  lights() {
    const net = this.net, o = this._o, L = this.sigs = [];
    const add = (A, s, n) => { net.pos(A, s, A.hw + 0.55, o); const g = { A, n, x: o.x, z: o.z, y: A.noY ? this.world.groundAt(o.x, o.z) : o.y, hx: o.tx, hz: o.tz, st: -1, b: 0 };
      if (A.rank >= 7) { net.pos(A, s, A.hw * (A.ow ? 0.25 : 0.42), o); g.b = Math.hypot(o.x - g.x, o.z - g.z); g.bx = (o.x - g.x) / g.b; g.bz = (o.z - g.z) / g.b; } L.push(g); };   // vie principali: il semaforo ha anche il braccio con la seconda lanterna sopra la corsia (gt62)
    for (const n of net.nodes) if (n.sig) for (const A of n.inn) add(A, A.L - A.c1 - 0.3, n);
    for (const A of net.arcs) for (const q of A.ctl) if (q[1] === 1) add(A, q[0], null);
    if (!L.length) return; let nb = 0, nl = 0; for (const g of L) { g.i = nl; g.ib = nb; g.nb = g.b ? 5 : 2; g.mass = 0.06; g.dead = false; g.th = 0; g.t = g.b ? 2 : 1; nb += g.b ? 5 : 2; nl += g.t * 3; }
    const dark = new THREE.MeshStandardMaterial({ color: '#23262a', roughness: 0.7, metalness: 0.3 });
    const body = this.sigBody = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), dark, nb), lamp = this.sigLamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.095, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), nl);
    lamp.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(nl * 3), 3); body.frustumCulled = lamp.frustumCulled = false; body.castShadow = true;
    const m = this._m, q = this._q, e = this._e, p = this._p, sc = new THREE.Vector3(); let ib = 0;
    const testa = (g, x, y, z, i) => { body.setMatrixAt(ib++, m.compose(p.set(x - g.hx * 0.04, y, z - g.hz * 0.04), q, sc.set(0.3, 0.95, 0.24))); for (let k = 0; k < 3; k++) lamp.setMatrixAt(i + k, m.compose(p.set(x - g.hx * 0.14, y + 0.3 - k * 0.3, z - g.hz * 0.14), q, this._s)); };
    for (const g of L) {
      const H = g.b ? 5.9 : 3.1; e.set(0, Math.atan2(g.hx, g.hz), 0); q.setFromEuler(e);
      body.setMatrixAt(ib++, m.compose(p.set(g.x, g.y + H / 2, g.z), q, sc.set(0.11, H, 0.11))); testa(g, g.x, g.y + 2.95, g.z, g.i);
      if (!g.b) continue;
      testa(g, g.x + g.bx * g.b, g.y + 5.55, g.z + g.bz * g.b, g.i + 3);
      e.set(0, Math.atan2(g.bx, g.bz), 0); q.setFromEuler(e); body.setMatrixAt(ib++, m.compose(p.set(g.x + g.bx * g.b / 2, g.y + 5.86, g.z + g.bz * g.b / 2), q, sc.set(0.08, 0.08, g.b)));
      e.set(-0.85, Math.atan2(g.bx, g.bz), 0); q.setFromEuler(e); body.setMatrixAt(ib++, m.compose(p.set(g.x + g.bx * 0.35, g.y + 5.46, g.z + g.bz * 0.35), q, sc.set(0.06, 0.06, 1.05)));   // saetta del braccio
    }
    // (gt74) sigBody e sigLamp tengono tutti i semafori del mondo; si disegnano questi due, con davanti quelli in vista (semafori)
    this.sigV = [body, lamp].map((m) => { const v = new THREE.InstancedMesh(m.geometry, m.material, m.count); v.instanceMatrix.array.set(m.instanceMatrix.array); v.castShadow = m.castShadow; v.frustumCulled = v.matrixAutoUpdate = false; if (m.instanceColor) v.instanceColor = m.instanceColor.clone(); this.scene.add(v); return v; });
    const W = this.world; (W.corpi || (W.corpi = [])).push(this); W.semaforo = (g, vx, vz) => this.giu(g, vx, vz); W.cambi++;
  }
  // (gt74) quanti se ne disegnano: in testa quelli che si vedono (V, js/vista.js) e quelli attorno a S, che possono farci ombra; senza V tutti
  semafori(V, S) {
    if (!this.sigV) return; const [vb, vl] = this.sigV, D = this._sd || (this._sd = { L: [...this.sigs], n: -1, v: '' }), L = D.L, A = this.sigBody, B = this.sigLamp, b = this._sb || (this._sb = new Float32Array(6)); let n = 0, nb = 0, nl = 0, k = D.n < 0;
    if (V) for (let i = 0; i < L.length; i++) { const g = L[i]; const r = 7 + g.b; b[0] = g.x - r; b[1] = g.y - 4; b[2] = g.z - r; b[3] = g.x + r; b[4] = g.y + 7; b[5] = g.z + r; if (!V.inVista(b) && !(S && Math.hypot(g.x - S.x, g.z - S.z) < 120)) continue; if (i > n) { L[i] = L[n]; L[n] = g; k = true; } n++; nb += g.nb; nl += g.t * 3; }
    const cb = k || D.a !== A.instanceMatrix.version || D.b !== B.instanceMatrix.version, cc = k || D.c !== B.instanceColor.version; D.n = n; D.a = A.instanceMatrix.version; D.b = B.instanceMatrix.version; D.c = B.instanceColor.version;
    if (cb || cc) { let i = 0, j = 0; const copia = (a, b, da, q, m) => { for (let e = 0; e < m; e++) a.array[q + e] = b.array[da + e]; a.needsUpdate = true; };
      for (const g of L) { if (cb) { copia(vb.instanceMatrix, A.instanceMatrix, g.ib * 16, i * 16, g.nb * 16); copia(vl.instanceMatrix, B.instanceMatrix, g.i * 16, j * 16, g.t * 48); } if (cc) copia(vl.instanceColor, B.instanceColor, g.i * 3, j * 3, g.t * 9); i += g.nb; j += g.t * 3; } }
    vb.count = V ? nb : A.count; vl.count = V ? nl : B.count; vb.visible = vl.visible = !V || n > 0;
  }
  // (gt71) un velivolo che lo prende lo butta giù nel verso dell'urto, tutto intero; si rialza da sé quando non lo guarda più nessuno
  corpi(x0, z0, x1, z1, f) { for (const g of this.sigs || []) if (g.x > x0 - 9 && g.x < x1 + 9 && g.z > z0 - 9 && g.z < z1 + 9) for (let i = 0; i < g.nb; i++) f(g, this.sigBody, g.ib + i); }
  giu(g, vx, vz) {
    if (g.dead) return; const l = Math.hypot(vx, vz) || 1; g.dead = true; g.th = 0; g.om = 0.6 + Math.min(4, l * 0.12); g.ax = vz / l; g.az = -vx / l; g.t0 = this.t; const a = this.sigBody.instanceMatrix.array, b = this.sigLamp.instanceMatrix.array;
    g.A0 = a.slice(g.ib * 16, (g.ib + g.nb) * 16); g.B0 = b.slice(g.i * 16, (g.i + g.t * 3) * 16); (this.caduti || (this.caduti = [])).push(g);
  }
  caduta(dt, x, z) {
    for (let i = this.caduti.length - 1; i >= 0; i--) {
      const g = this.caduti[i], su = g.th >= 1.5, via = su && Math.hypot(g.x - x, g.z - z) > 700; if (su && !via) continue; if (via) { g.th = 0; g.dead = false; this.caduti.splice(i, 1); } else { g.om += dt * 5 * Math.sin(g.th + 0.1); g.th = Math.min(1.5, g.th + g.om * dt); }
      const e = this._m2 || (this._m2 = new THREE.Matrix4()), m = this._m; e.makeRotationAxis(this._p.set(g.ax, 0, g.az), g.th).setPosition(g.x, g.y, g.z);
      for (const [im, S, i0] of [[this.sigBody, g.A0, g.ib], [this.sigLamp, g.B0, g.i]]) { for (let k = 0; k < S.length / 16; k++) { m.fromArray(S, k * 16); const q = m.elements; q[12] -= g.x; q[13] -= g.y; q[14] -= g.z; im.setMatrixAt(i0 + k, m.premultiply(e)); } im.instanceMatrix.needsUpdate = true; }
    }
  }
  lightsUpdate() {
    const L = this.sigs; if (!L || !L.length) return; const net = this.net, col = this.sigLamp.instanceColor; let ch = false;
    for (let i = 0; i < L.length; i++) {
      const g = L[i], st = g.n ? net.sigState(g.n, g.A, this.t) : net.soloSig(g.A, this.t); if (st === g.st) continue; g.st = st; ch = true;
      for (let h = 0, j = g.i; h < g.t; h++, j += 3) {
        col.setXYZ(j, st === 0 ? 1 : 0.13, st === 0 ? 0.06 : 0.015, st === 0 ? 0.04 : 0.012);
        col.setXYZ(j + 1, st === 1 ? 1 : 0.14, st === 1 ? 0.62 : 0.09, st === 1 ? 0.03 : 0.012);
        col.setXYZ(j + 2, st === 2 ? 0.08 : 0.012, st === 2 ? 1 : 0.13, st === 2 ? 0.32 : 0.04);
      }
    }
    if (ch) col.needsUpdate = true;
  }

  shape(k) {   // giro: il passo più lungo che le sue ruote possono mostrare in un fotogramma
    let sh = this.shapes[k]; if (sh) return sh;
    const V = VEHICLES[k], meshes = vehTraffic(k).map(({ geo, colored }) => {
      // stessa geometria delle auto in sosta, più il centro delle ruote e, per istanza, luci (stop e lampeggianti), angolo delle ruote, sterzo
      const g = new THREE.BufferGeometry(); g.index = geo.index; for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]);
      girevole(g, geo);
      const lamp = new THREE.InstancedBufferAttribute(new Float32Array(PER * 3), 3); lamp.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iLamp', lamp);
      const m = new THREE.InstancedMesh(g, this.mat, PER);
      m.count = 0; m.matrixAutoUpdate = false; m.boundingSphere = new THREE.Sphere(); m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PER * 3), 3);
      this.scene.add(m); return { m, colored, lamp };
    });
    const n = Math.max(2, Math.round(V.L / V.W / 0.75)), e = V.L / 2 - V.W / 2, offs = []; for (let i = 0; i < n; i++) offs.push(e - 2 * e * i / (n - 1));
    const om = !V.two && !V.volo && vehTraffic(k)[0].geo.index !== vehLo(k)[0].geo.index ? this.ombra(meshes, k) : null;
    sh = this.shapes[k] = { om, meshes, giro: perTraffico(vehTraffic(k)[0].geo).passo, free: Array.from({ length: PER }, (_, i) => PER - 1 - i), usati: new Uint8Array(PER).fill(1), L: V.L, W: V.W, offs };
    this.made.push(sh); return sh;
  }
  ombra(meshes, k) { const o = ombraDi(meshes[0].m, vehLo(k)[0].geo); for (const m of meshes) m.m.castShadow = false; this.scene.add(o); return o; }   // (gt90) js/uniti.js
  // piloti rifatti (corpi nuovi arrivati a gioco avviato): stesse istanze, geometria nuova
  reride() { this.shapes.forEach((sh, k) => { if (sh && VEHICLES[k].two) vehTraffic(k).forEach(({ geo }, i) => { const g = sh.meshes[i].m.geometry; for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); sh.giro = girevole(g, geo); }); }); }
  rifaiAuto(solo) { this.shapes.forEach((sh, k) => { const V = VEHICLES[k]; if (sh && !V.two && (solo === undefined || solo === k)) vehTraffic(k).forEach(({ geo }, i) => { const g = sh.meshes[i].m.geometry; if (g.attributes.position === geo.attributes.position) return; g.setIndex(geo.index); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); sh.giro = girevole(g, geo); if (sh.om) sh.om.forma(vehLo(k)[0].geo); else sh.om = this.ombra(sh.meshes, k); }); }); }   // (gt64) forme disegnate arrivate dopo; solo: è pronta la vicina di quel veicolo (gt67)
  paint(c) { const m = this.shapes[c.k].meshes.find((o) => o.colored).m; tintaIstanza(this._c, c.col, VEHICLES[c.k]); m.instanceColor.setXYZ(c.slot, this._c.r, this._c.g, this._c.b); m.instanceColor.needsUpdate = true; }
  // clacson con misura (gt60): uno ogni tanto in tutta la strada, non un coro; forte: quello che non può mancare (chi muore al volante)
  honk(c, forte = false) { if (!forte && this.honkT > 0) return; this.honkT = 2.5 + Math.random() * 2.5; const V = VEHICLES[c.k]; this.events.push({ t: 'honk', x: c.x, z: c.z, p: V.big ? 0.62 : V.old ? 1.14 : V.m < 1000 ? 1.26 : 1 }); }
  inView(x, z, maxD) { const vx = x - this.view.x, vz = z - this.view.z, d = Math.hypot(vx, vz); return d < maxD && vx * this.view.dx + vz * this.view.dz > 0.4 * d; }

  // ---- quante auto (gt60): non un numero fisso, ma quelle che stanno sulle corsie che ci sono davvero attorno, secondo il rango
  // della strada, se è in paese o fuori, e l'ora. Chi corre guarda più avanti: il cerchio si allunga dove sta andando
  dens(A) {   // auto per metro di corsia
    const u = A.f & URB, r = A.rank; if (A.f & LINK) return 1 / 190;
    return r >= 10 ? 1 / 95 : r >= 8 ? (u ? 1 / 58 : 1 / 85) : r === 7 ? (u ? 1 / 75 : 1 / 120) : r === 6 ? (u ? 1 / 92 : 1 / 150) : r === 5 ? (u ? 1 / 200 : 1 / 340) : 1 / 500;
  }
  oraK() { const h = DN.mode === 'day' ? 13 : DN.mode === 'night' ? 23.5 : DN.hour, i = Math.floor(h) % 24; return ORE[i] + (ORE[(i + 1) % 24] - ORE[i]) * (h - Math.floor(h)); }
  // punti del tratto ogni 20 m circa: per sapere quanta strada cade nel cerchio
  punti(A) {
    if (A.q) return A.q; const n = Math.max(1, Math.round(A.L / 20)), q = A.q = new Float32Array(n * 2), o = this._o;
    for (let i = 0; i < n; i++) { this.net.pos(A, (i + 0.5) * A.L / n, 0, o); q[i * 2] = o.x; q[i * 2 + 1] = o.z; } return q;
  }
  dentro(x, z) { const P = this.P, dx = x - P.x, dz = z - P.z, d2 = dx * dx + dz * dz; if (d2 < R1 * R1) return true; const a = this.avanti || 0; return a > 0 && d2 < (R1 + a) ** 2 && dx * P.vx + dz * P.vz > 0.55 * Math.sqrt(d2) * P.sp; }
  scan() {
    const net = this.net, P = this.P, near = this.near, W = this.nearW, vie = this.vie; near.length = 0; W.length = 0; vie.clear(); let want = 0;
    const a = this.avanti = P.driving ? clamp((P.sp - 8) * 8, 0, 150) : 0, R = R1 + a, id = ++this.scanN || (this.scanN = 1);
    const i0 = Math.floor((P.x - R) / 120), i1 = Math.floor((P.x + R) / 120), j0 = Math.floor((P.z - R) / 120), j1 = Math.floor((P.z + R) / 120);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const g = net.grid.get((i + 512) * 1024 + j + 512); if (!g) continue;
      for (const A of g) {
        if (A.seen === id) continue; A.seen = id; const q = this.punti(A), n = q.length / 2; let m = 0; for (let k = 0; k < n; k++) if (this.dentro(q[k * 2], q[k * 2 + 1])) m++;
        if (!m) continue; const w = this.dens(A) * A.L * m / n; want += w; let v = vie.get(this.via(A)); if (!v) vie.set(this.via(A), v = { w: 0, n: 0 }); v.w += w;
        if (!(A.f & RB)) { near.push(A); W.push(w); }
      }
    }
    // chi c'è già, via per via; e quanti sono fermi in coda da un pezzo (non al rosso): se è già pieno non se ne aggiungono
    let n = 0, coda = 0; for (const c of this.cars) { if (c.dead || c.fly || !this.conta(c)) continue; n++; if (c.idle > 9 && !c.free) coda++; const v = vie.get(this.via(c.turn ? c.turn.B : c.route[0])); if (v) v.n++; }
    this.coda = n ? coda / n : 0;
    // nei centri le strade sono tante: oltre una quindicina di auto il numero cresce sempre meno
    want *= this.oraK(); if (want > 14) want = 14 + (PIENO - 14) * (1 - Math.exp((14 - want) / 22));
    want *= this.K * (1 - 0.6 * clamp((this.coda - 0.15) * 2.5, 0, 1)); this.scala = want / Math.max(1, near.length ? W.reduce((p, q) => p + q, 0) : 1);
    this.want = Math.min(CAP - 4, Math.round(want)); n = 0; for (const c of this.cars) if (!c.dead && !c.keep) n++;
    // troppe (si è arrivati in una zona vuota, o si sono raccolte tutte qui): se ne vanno da sole le più lontane, mai sotto gli occhi
    let via = n - this.want * 1.2 - 3; for (let k = 0; k < 2 && via > 0; k++, via -= 3) {
      let w = null, bd = 95; for (const c of this.cars) { if (c.dead || c.keep || c.call || c.own || c.fear || c.fly || this.inView(c.x, c.z, 330)) continue; const d = Math.hypot(c.x - P.x, c.z - P.z) + Math.min(40, c.idle * 2); if (d > bd) { bd = d; w = c; } }
      if (w) w.dead = true;
    }
  }
  conta(c) { return !c.fly && !c.dead && !c.fled && this.dentro(c.x, c.z); }   // le auto lasciate e i relitti non sono traffico
  via(A) { return A.name ? A.name : -A.rank; }

  spawn(first) {
    const net = this.net, P = this.P, near = this.near, W = this.nearW, o = this._o; if (!near.length) return false;
    // si riempie dove manca: ogni tratto pesa quanto le auto che gli spettano, meno quelle che la sua via ha già
    const U = this._wu || (this._wu = []); let tot = 0; for (let i = 0; i < near.length; i++) { const v = this.vie.get(this.via(near[i])), e = v ? v.w * this.scala : 1; tot += W[i] * (v ? clamp((e - v.n) / Math.max(1, e) + 0.12, 0.03, 1.2) : 1); U[i] = tot; }
    const corre = P.driving && P.sp > 7;
    for (let tries = 0; tries < 12; tries++) {
      const r = Math.random() * tot; let lo = 0, hi = near.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (U[m] < r) lo = m + 1; else hi = m; }
      const A = near[lo], span = A.L - A.c0 - A.c1 - 8; if (span < 3) continue;
      const s = A.c0 + 2 + Math.random() * span; net.pos(A, s, A.lane, o); if (!this.dentro(o.x, o.z)) continue;
      const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < (first ? 28 : R0) || (!corre && d > 150 && Math.random() < 0.4)) continue;
      if (!first && d < 235 && this.inView(o.x, o.z, 235)) continue;   // mai sotto gli occhi
      if (!first && corre && (o.x - P.x) * P.vx + (o.z - P.z) * P.vz < 0 && Math.random() < 0.75) continue;   // si riempie davanti, dove sta andando
      const w = this.world; if (!w.tiles.get(Math.floor((o.x - w.x0) / w.TILE) + '_' + Math.floor((o.z - w.z0) / w.TILE))) continue;
      const lib = 14 + A.vmax * 0.7; let busy = false; for (const q of this.cars) if (Math.abs(q.x - o.x) + Math.abs(q.z - o.z) < (q.idle > 6 ? 26 : lib)) { busy = true; break; } if (busy) continue;
      for (const L of [this.obst, this.obst2]) for (const q of L) if (Math.abs(q.x - o.x) + Math.abs(q.z - o.z) < 14) { busy = true; break; } if (busy) continue;
      const nb = net.nodes[A.b]; if (!first && nb.junc && A.L - A.c1 - s < A.vmax * 4 && (nb.book.length || nb.inside.some((q) => q.turn.A !== A))) continue;   // non a ridosso di chi ha appena deciso di passare
      if (first && nb.junc && A.L - A.c1 - s < 14 || this.occupata(P, A)) continue;
      const k = trafficVehicle(Math.random(), A.rank < 7 || A.hw < 3), V = VEHICLES[k]; if (V.big && (A.rank < 6 || A.hw < 2.7)) continue;
      if (V.bici && A.rank >= 9 || V.lento && A.vmax > 20) continue;   // biciclette e tre ruote: non sulle strade veloci
      const sh = this.shape(k); if (!sh.free.length) continue;
      const c = this.make(k, A, s), v = this.vie.get(this.via(A)); if (v) v.n++; return !!c;   // polizia, pompieri e ambulanze girano a sirena spenta: in servizio solo se mandati (dispatch)
    }
    return false;
  }
  // un'auto nuova del tipo k sul tratto A, a distanza s; o.call: mezzo di soccorso in servizio (sirena, lampeggianti, precedenza)
  make(k, A, s, o = {}) {
    const net = this.net, V = VEHICLES[k], sh = this.shape(k); if (!sh.free.length) return null;
    const p = net.corsia(A, s, 0, {}), call = !!o.call;
    {
      const ind = call ? 0.9 : Math.random(), vf = (0.96 + 0.15 * ind) * (V.old ? 0.94 : 1) * (V.big ? 0.9 : 1);   // ind: indole, da prudente (0) a svelto (1), senza esagerare
      const c = { npc: true, two: !!V.two, id: this.nid++, k, slot: sh.free.pop(), L: sh.L, W: sh.W, r: sh.W / 2, offs: sh.offs, m: V.m, big: !!V.big,
        ind, acc: (V.big ? 1.1 : V.old ? 1.45 : V.tq > 1.3 ? 2.4 : 1.9) * (0.85 + 0.3 * ind), vf: call ? 1.4 : vf, cf: call ? 1.2 : V.big ? 0.85 : 0.92 + 0.13 * ind, s0: 2.3 - 0.8 * ind, th: 1.35 - 0.45 * ind, paz: 12 + Math.random() * 16, call,
        bici: false, lento: false, vtop: 0, dest: null, park: false, zitta: false, beacon: false, evita: null, keep: false, keepT: 0, lost: false, nodo: 0, lasc: 0, dleft: 0, fer: false, gp: 0, vlp: 0, ovQ: 0, rv: 0, rt: 0, rvt: 0, tp: null, tre: null, ku: 0, larga: 0,   // (gt72) tutti i campi fin dalla nascita: le auto hanno la stessa forma e il codice resta veloce
        res: [], man: null, back: 0, fear: null, storta: 0, fuori: 0, sba: 0, ostr: 0, vuoi: 0, vuoiD: 0, giri: 0, fy: 0, ap: 0, tuf: 0, rit: 0, volte: 0,
        free: false, freeBy: null, stall: false, stillT: 0, fled: false, fearAt: null, str: null, own: null, dmg: null, burn: false, wreck: false, dying: false, hold: false, sal: 0, lg: 0, rpT: 0, ra: Math.random() * 6.283, st: 0, vr: 0,
        rib: null, ribU: 0, posT: 0, roll: 0, bp: 0, br: 0, bpv: 0, brv: 0, balla: false,   // urti e ribaltamento
        route: [A], s, turn: null, u: 0, v: 0, x: p.x, z: p.z, y: 0, yaw: Math.atan2(p.tx, p.tz), hx: p.tx, hz: p.tz, pitch: 0,
        lat: 0, latT: 0, latV: 0, ovB: null, ovLat: 0, ovT: 0, ovS: 0, ovG: false, ovW: false, ovI: false, ovD: 0, ovA: 1, strB: null, strR: null, rp: 0, lc: 0, threat: 0, pull: 0, pullS: false, dodge: 0, dodgeLat: 0, dodgeCD: 0,
        who: null, red: false, skip: null, skipT: 0, stun: 0, wait: 0, idle: 0, jam: 0, ghost: 0, block: 0, stopDone: -1, stopT: 0, commit: -1, cm2: -1, honk: 0, brk: 0, bt: 0, bump: 0, fly: null, dead: false, hp: 1000,
        col: vehicleColor(k, this._c.set(COLORS[Math.floor(Math.random() * COLORS.length)]).getHex(), Math.floor(Math.random() * 1e6)) };
      c.y = this.world.surfaceAt(p.x, p.z, A.noY ? 1e9 : p.y + 0.5); if (V.big) c.th += 0.25; c.I = inertia(c.m, c.L, c.W); c.mol = molleDi(k); c.vx = c.vz = c.w = 0; c.prev = { x: c.x, z: c.z, yaw: c.yaw }; this.assetta(c);
      c.fre = (1.45 + 0.75 * ind) * (V.big ? 0.85 : 1); c.ju = 1.8 + 2 * ind * Math.random(); c.rea = call ? 0 : 0.1 + 0.55 * Math.random() * (1.2 - ind); c.reaT = 0;   // come frena, come affonda il gas, quanto ci mette a ripartire
      if (V.bici) { c.bici = true; c.vtop = 4.2 + Math.random() * 3.6; c.acc = 1.1; c.s0 = 1.3; }   // ciclisti: 15-28 km/h, partenze lente
      if (V.lento) { c.lento = true; c.vtop = 12.5 + Math.random() * 3; c.acc = 1.2; }   // il tre ruote: 45-56 km/h, e se può la strada veloce non la prende
      c.v = Math.min(A.vmax * c.vf, net.capAt(A, s) * c.cf, c.vtop || 1e9) * 0.85; this.aggancia(c);
      this.cars.push(c); A.cars.push(c); this.tA.push(A); this.paint(c); return c;
    }
  }
  // un mezzo mandato apposta (js/rescue.js) verso dest = { A, s }: nasce fuori vista sulla rete, a 120-300 m di strada
  // (se non si trova, più vicino o più lontano), in servizio, e segue la strada più breve fino a lì; poi si ferma accostato
  // (c.park) con i lampeggianti accesi e la sirena spenta, finché release() non lo rimette nel traffico. null: riprovare dopo
  dispatch(k, dest) {
    if (!this.net) return null;
    const net = this.net, P = this.P, T = net.toward(dest.A, 700), o = this._o, w = this.world;
    for (const relax of [0, 1, 2]) {
      const w0 = [120, 70, 40][relax], w1 = [300, 420, 600][relax], cand = [];
      for (const A of net.arcs) {
        const L0 = T.len[A.id]; if (!(L0 < Infinity) || (A.f & RB)) continue;
        const a0 = Math.max(A.c0 + 3, (A === dest.A ? 0 : L0) + dest.s - w1), a1 = Math.min(A.L - A.c1 - 3, (A === dest.A ? 0 : L0) + dest.s - w0); if (a1 < a0) continue;
        for (let t = 0; t < 3; t++) {
          const s = a0 + Math.random() * (a1 - a0); net.pos(A, s, A.lane, o);
          const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < [R0, 55, 40][relax] || (this.inView(o.x, o.z, 160) && (relax < 2 || d < 140))) continue;
          if (!w.tiles.get(Math.floor((o.x - w.x0) / w.TILE) + '_' + Math.floor((o.z - w.z0) / w.TILE))) continue;
          let busy = false; for (const q of this.cars) if (Math.abs(q.x - o.x) + Math.abs(q.z - o.z) < 17) { busy = true; break; } if (busy) continue;
          cand.push({ A, s, len: (A === dest.A ? 0 : L0) + dest.s - s }); break;
        }
      }
      if (!cand.length) continue;
      let b = cand[0], bs = 1e9; for (const q of cand) { const sc = Math.abs(q.len - 200) + Math.random() * 60; if (sc < bs) { bs = sc; b = q; } }
      const R = [b.A]; for (let id = b.A === dest.A ? -1 : T.nx[b.A.id], n = 0; id >= 0 && n < 200; id = T.nx[id], n++) R.push(net.arcs[id]);
      if (R[R.length - 1] !== dest.A) continue;
      const c = this.make(k, b.A, b.s, { call: true }); if (!c) return null;
      c.route = R; c.dest = dest; c.keep = true; c.len0 = b.len; c.relax = relax; return c;
    }
    return null;
  }
  // la destinazione non è più sul percorso (sorpassata, o deviati da un urto): si ricalcola da dove si è. false: irraggiungibile
  reroute(c) {
    const net = this.net, D = c.dest, R = c.route, base = R.slice(0, c.turn ? 2 : 1), A = base[base.length - 1];
    if (A === D.A && (c.turn || c.s < D.s - 1)) { c.route = base; return true; }
    const T = net.toward(D.A, D.max || 1500); let best = null, bl = Infinity;
    for (const B of net.nodes[A.b].out) { if (B === A.rev) continue; const l = B === D.A ? 0 : T.len[B.id]; if (l < bl) { bl = l; best = B; } }
    if (!best) return false;
    const N = [best]; for (let id = best === D.A ? -1 : T.nx[best.id], n = 0; id >= 0 && n < 900; id = T.nx[id], n++) N.push(net.arcs[id]);
    if (N[N.length - 1] !== D.A) return false;
    c.route = base.concat(N); c.commit = -1; c.cm2 = -1; return true;
  }
  // un mezzo in servizio fermo da troppo dietro un intoppo che non si scioglie, quando nessuno guarda: lo si porta avanti
  // lungo il suo percorso di ds metri (o qualcosa di più, se lì è occupato), mai oltre la meta. false: non si può
  hop(c, ds) {
    if (c.turn || c.free || c.fly || c.dead) return false;
    const R = c.route, net = this.net, o = this._o, P = this.P;
    for (let t = 0; t < 4; t++) {
      let i = 0, s = c.s + ds + 5 * t, ok = true;
      while (s > R[i].L - R[i].c1 - 2) { if (i + 1 >= R.length) { ok = false; break; } s = R[i + 1].c0 + 2 + s - (R[i].L - R[i].c1); i++; }
      if (!ok) return false;
      if (c.dest && R[i] === c.dest.A) s = Math.min(s, c.dest.s); if (i === 0 && s < c.s + 3) return false;
      net.corsia(R[i], s, 0, o);
      let busy = P.active && Math.abs(P.x - o.x) + Math.abs(P.z - o.z) < 9;
      for (const q of this.cars) if (q !== c && !q.dead && Math.abs(q.x - o.x) + Math.abs(q.z - o.z) < 9) { busy = true; break; }
      if (busy) continue;
      R.splice(0, i); c.s = s; c.v = 0; c.st = 0; c.idle = c.block = c.wait = 0; c.ovB = null;
      c.commit = c.cm2 = c.stopDone = -1; c.x = o.x; c.z = o.z; c.hx = o.tx; c.hz = o.tz; c.yaw = Math.atan2(o.tx, o.tz);
      c.y = this.world.surfaceAt(o.x, o.z, (R[0].noY ? c.y : o.y) + 0.5); c.prev = { x: c.x, z: c.z, yaw: c.yaw }; this.riprende(c); return true;
    }
    return false;
  }
  // (gt101) un mezzo mosso da fuori mentre era fermo al lavoro (js/rimozione.js) torna sulla corsia di A, a s, da dove si trova: ci rientra guidando
  rimetti(c, A, s) { c.route = [A]; c.turn = null; c.s = clamp(s, A.c0 + 0.5, A.L - A.c1 - 0.5); c.v = 0; c.park = false; c.idle = c.block = c.wait = 0; c.ovB = null; c.commit = c.cm2 = c.stopDone = -1; c.res.length = 0; c.prev = { x: c.x, z: c.z, yaw: c.yaw }; this.riprende(c); }
  // fine del servizio: riparte a sirena e lampeggianti spenti, torna traffico qualunque (e sparisce quando nessuno guarda)
  release(c) { c.dest = null; c.zitta = false; c.park = false; c.beacon = false; c.call = false; c.vf = 0.95; c.cf = 0.97; c.keepT = 8; c.idle = 0; c.wait = 0; c.block = 0; c.stun = 0.5; }

  // ---- scelta della strada all'incrocio: più volentieri dritto, sulla stessa via, sulle strade importanti
  pick(A, c) {
    const outs = this.net.nodes[A.b].out, w = this._w; let tot = 0, ring = 0;
    if (A.f & RB) for (let i = c.route.length - 1; i >= 0 && (c.route[i].f & RB); i--) ring++;
    for (let k = 0; k < outs.length; k++) {
      const B = outs[k]; let q = 0;
      if (B !== A.rev) {
        const dot = A.ex * B.sx + A.ez * B.sz;
        q = B.rank >= 8 ? 3 : B.rank >= 6 ? 2 : B.rank === 5 ? 0.9 : 0.3;
        if (dot > 0.7) q *= 2.2; else if (dot < -0.5) q *= dot < -0.75 ? 0.002 : 0.05;   // tornanti fra due strade quasi parallele: solo se non c'è altro
        if (B.name === A.name) q *= 1.4;
        if (A.f & RB) q = B.f & RB ? (ring > 5 ? 0.15 : 1.6) : (ring < 2 ? 0.6 : 2) * (B.rank >= 6 ? 1.5 : 0.7);   // in rotonda si esce presto
        if (c.big && B.rank < 6 && B.hw < 2.7 || c.lento && B.vmax > 20) q *= 0.04;
        if (this.jammed(B)) q *= 0.03;   // via bloccata: meglio un'altra
        if (c.fear) q *= this.lontano(B, c.fear);
        if (B === c.evita) q *= 0.02;
        if ((B.f & LINK) && !(A.f & LINK) && A.rank >= 9) q *= 0.5;
        if (q > 0.02 && outs.length > 1 && (dot < 0.2 || A.corto || B.corto) && this.net.scomoda(c.route[c.route.length - 2], A, B)) q *= 0.01;
      }
      w[k] = q; tot += q;
    }
    if (tot <= 0) return null;
    let r = Math.random() * tot; for (let k = 0; k < outs.length; k++) { r -= w[k]; if (r <= 0 && w[k] > 0) return outs[k]; }
    for (let k = outs.length - 1; k >= 0; k--) if (w[k] > 0) return outs[k];
    return null;
  }

  // allunga il percorso di un tratto; entrando in rotonda decide subito da quale uscita esce (mai giri a vuoto)
  extend(c) {
    const R = c.route, A = R[R.length - 1], B = this.pick(A, c); if (!B) return false;
    if (!(B.f & RB) || (A.f & RB)) { R.push(B); return true; }
    const N = this.net.nodes, ring = [B], ex = [], w = this._w; let cur = B, tot = 0;
    for (let k = 0; k < 24; k++) {
      let nxt = null;
      for (const X of N[cur.b].out) {
        if (X.f & RB) { nxt = X; continue; }
        let q = X.rank >= 8 ? 3 : X.rank >= 6 ? 2 : X.rank === 5 ? 1 : 0.3;
        if (X === A.rev || X.b === A.a) q *= 0.06;                 // tornare da dove si è venuti: quasi mai
        if (c.big && X.rank < 6 && X.hw < 2.7 || c.lento && X.vmax > 20) q *= 0.04;
        if (this.jammed(X)) q *= 0.1; if (c.fear) q *= this.lontano(X, c.fear); if (X === c.evita) q *= 0.02; if (this.net.scomoda(ring[ring.length - 2] || A, cur, X)) q *= 0.01;
        ex.push(X, ring.length); w[ex.length / 2 - 1] = q; tot += q;
      }
      if (!nxt || nxt === B) break; ring.push(nxt); cur = nxt;
    }
    if (tot <= 0) { R.push(B); return true; }
    let r = Math.random() * tot, k = 0; for (; k < ex.length / 2 - 1; k++) { r -= w[k]; if (r <= 0) break; }
    for (let i = 0; i < ex[k * 2 + 1]; i++) R.push(ring[i]);
    R.push(ex[k * 2]); return true;
  }

  // chi scappa sceglie la strada che porta via dal pericolo
  lontano(B, f) { const n = this.net.nodes[B.a], dx = n.x - f.x, dz = n.z - f.z, l = Math.hypot(dx, dz) || 1, k = (dx * B.sx + dz * B.sz) / l; return k > 0.3 ? 3 : k < -0.3 ? 0.08 : 0.8; }
  // un tratto è bloccato se qualcuno è fermo da un pezzo vicino al suo inizio
  jammed(B) { for (const q of B.cars) if (q.idle > 10 && q.s < B.c0 + 35) return true; return false; }

  // ---- chi ho davanti lungo il mio percorso: distanza libera, sua velocità nel mio verso
  lead(c, maxD) {
    const o = this._o, sx = this.sx, sz = this.sz, stx = this.stx, stz = this.stz, sd = this.sd, V = this._vic || (this._vic = []); let n = 0, gap = 1e9, vl = 0, who = null; const far = (maxD + 9) * (maxD + 9), A0 = c.route[0], diritto = !c.turn && !(A0.f & RB) && c.s + maxD < A0.L;
    // prima chi c'è attorno (sul dritto, solo chi non è già dietro); se non c'è nessuno il percorso non serve guardarlo (gt72)
    const vic = c.vicini; vic.length = 0; V.length = 0; for (const b of this.bod) { if (b === c) continue; const dx = b.x - c.x, dz = b.z - c.z; if (dx * dx + dz * dz > far || b.y - c.y > 3 || b.y - c.y < -3) continue; if (b.npc === true && dx * dx + dz * dz < 64 && dx * dx + dz * dz < (c.L + b.L) ** 2 / 4 + 4) vic.push(b); if (diritto && dx * c.hx + dz * c.hz < -7) continue; V.push(b); }
    // il percorso si traccia man mano che serve, e mai oltre il distacco già trovato: per questo si comincia da chi si aveva davanti un attimo fa (gt72)
    const w0 = c.who; if (w0 && V.length > 1) { const i = V.indexOf(w0); if (i > 0) { V[i] = V[0]; V[0] = w0; } }
    let dd = c.L / 2 - 0.3; const c2 = c.L / 2;
    for (const b of V) {
      const npc = b.npc === true;
      // incastrati da un momento (ghost), o tocca a me passare (skip): si guardano le sagome vere, al centimetro. Nessuno passa attraverso nessuno (gt72)
      if (npc && (b === c.skip || c.ghost > 0 && b.hx * c.hx + b.hz * c.hz < 0.6)) { if (Math.abs(b.x - c.x) + Math.abs(b.z - c.z) < 18) { const g = this.filo(c, b, 0.08 - c.tol); if (g < gap) { gap = g; vl = Math.max(0, b.v * (b.hx * c.hx + b.hz * c.hz)); who = b; } } continue; }
      const thr0 = c.W / 2 + b.r + (b.bici ? 0.4 : 0.2), offs = b.offs, dm = Math.hypot(b.x - c.x, b.z - c.z) - thr0 - Math.abs(offs[0]) - Math.abs(offs[offs.length - 1]) - 1, stop = gap + thr0 + b.r + c2 + 1e-6;
      scan: for (let k = 0; ; k++) {
        if (k === n) { if (!(dd < maxD && n < 64)) break; this.ahead(c, dd, o); sx[n] = o.x; sz[n] = o.z; stx[n] = o.tx; stz[n] = o.tz; sd[n] = n > 0 ? sd[n - 1] + Math.sqrt((o.x - sx[n - 1]) ** 2 + (o.z - sz[n - 1]) ** 2) : dd; n++; dd += dd < 14 ? 1.5 : dd < 60 ? 3 : 4; }   // metri veri: tagliando una curva sono meno di quelli che si contano lungo la strada
        if (sd[k] < dm) continue; if (sd[k] >= stop) break;
        const tx = stx[k], tz = stz[k], hd = b.hx * tx + b.hz * tz, thr = npc && hd < -0.3 ? thr0 - 0.6 : thr0;   // chi viene incontro nella sua corsia non è un ostacolo
        for (let e = 0; e < offs.length; e++) { const ax = b.x + b.hx * offs[e] - sx[k], az = b.z + b.hz * offs[e] - sz[k];
          if (ax * ax + az * az < thr * thr) { const g = sd[k] + ax * tx + az * tz - b.r - c2; if (g < gap) { gap = Math.max(0, g); vl = Math.max(0, b.v * hd); who = b; } break scan; } }
      }
    }
    if (c.urta !== null) { if (this.t - c.urtaT > 0.6 || c.urta.dead) c.urta = null; else if (gap > 0.3) { gap = 0.3; vl = 0; who = c.urta; } }   // appena fermato a un palmo da lui (js/guidatore.js, scansa)
    this._gap = gap; this._vl = vl; this._who = who;
  }
  // corsia libera a uno spostamento laterale dato, da 'from' a 'to' metri; oltre, fino a 'far', conta solo chi mi viene incontro.
  // off = true: il passaggio esce dalla strada, quindi non deve toccare muri, palazzi, alberi o arredi
  free(c, lat, from, to, far = 0, off = false) {
    const o = this._o, muri = off ? to + c.L + 2 : 0;   // i muri si guardano anche un po' oltre l'ostacolo: per rientrare serve strada
    for (let d = from; d < Math.max(to, far, muri); d += d < Math.max(to, muri) ? 0.75 : 3) {
      this.ahead(c, Math.max(0, d), o, lat); if (d < 0) { o.x += o.tx * d; o.z += o.tz * d; }
      for (const b of this.bod) {
        if (b === c || Math.abs(b.y - c.y) > 3) continue;
        if (this._fm && b.npc && !b.free && !b.park && !b.fled && (this._fm === 1 || b.strB === this._fb || b.hx * o.tx + b.hz * o.tz > 0.3)) continue;   // js/colonna.js: solo ciò che non si muoverà, oppure anche chi viene incontro
        if (d >= to && !((b.v > 1 || this._fm === 2 && b.npc && d < to + 14) && b.hx * o.tx + b.hz * o.tz < -0.3)) continue;
        const thr = c.W / 2 + b.r + (b.walker && c.block < 9 ? 0.85 : 0.4);   // da una persona si passa più larghi
        for (let e = 0; e < b.offs.length; e++) { const ax = b.x + b.hx * b.offs[e] - o.x, az = b.z + b.hz * b.offs[e] - o.z; if (ax * ax + az * az < thr * thr) return false; }
      }
      if (d < muri && (this.solid(o.x, o.z, o.y, c.W / 2 + 0.1) || Math.abs(this.world.surfaceAt(o.x, o.z, o.y + 0.5) - o.y) > 1)) return false;   // né una scarpata o un monte accanto alla strada
    }
    return true;
  }
  // c'è qualcosa di solido (palazzo, muro, albero, palo) entro r metri dal punto?
  solid(x, z, y, r, near = null) {
    if (!near) { near = this._nc || (this._nc = []); near.length = 0; this.world.nearColliders(x, z, r + 0.2, near); }
    for (const q of near) {
      if (q.veh || (q.y1 !== undefined && q.y1 < y + 0.3) || (q.y0 !== undefined && q.y0 > y + 2.5)) continue;
      if (q.c) { if (q.b && q.b.dead) continue; if (Math.hypot(x - q.c[0], z - q.c[1]) < q.c[2] + r) return true; }
      else if (q.seg) {
        if ((q.w && q.w.dead) || Math.abs(q.y - y) > 2.4) continue;
        const g = q.seg, dx = g[2] - g[0], dz = g[3] - g[1], t = clamp(((x - g[0]) * dx + (z - g[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        if (Math.hypot(x - g[0] - dx * t, z - g[1] - dz * t) < r) return true;
      } else if (q.r) {
        const R = q.r; let inside = false;
        for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) {
          const ax = R[j], az = R[j + 1], bx = R[i], bz = R[i + 1];
          if ((az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az)) inside = !inside;
          const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
          if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true;
        }
        if (inside) return true;
      }
    }
    return false;
  }

  // quanto ci si può scostare a destra a s metri lungo A prima di toccare un muro, un palazzo, un palo (gt60): si misura una volta sola
  // ogni 3 m di corsia, quando qualcuno ci passa e i riquadri ci sono (chi si incrocia, accosta o va in bici non striscia sui muri)
  margine(A, s, w) {
    const k = Math.max(0, Math.round(s / 3)), M = A.mg || (A.mg = new Float32Array(Math.round(A.L / 3) + 1).fill(-1)); if (k >= M.length) return 9; let m = M[k];
    if (m < 0) {
      const o = this._om || (this._om = {}), W = this.world; this.net.corsia(A, k * 3, 0, o); if (!W.tiles.get(Math.floor((o.x - W.x0) / W.TILE) + '_' + Math.floor((o.z - W.z0) / W.TILE))) return 9;
      const near = this._nc || (this._nc = []); near.length = 0; W.nearColliders(o.x, o.z, 4.6, near); m = 0; while (m < 4.2 && !this.solid(o.x - o.tz * m, o.z + o.tx * m, o.y, 0.2, near)) m += 0.3; M[k] = m = Math.max(0, m - 0.35);
    }
    return m - w / 2;
  }

  // ---- il primo che sta arrivando a un incrocio da un ramo (guardando anche il tratto prima, se il ramo è corto)
  firstOn(A2) {
    let best = null, bd = 1e9; const end = A2.L - A2.c1;
    for (const q of A2.cars) { const d = end - q.s - q.L / 2; if (d < bd) { bd = d; best = q; } }
    if (!best && end < 28) {
      const n0 = this.net.nodes[A2.a];
      for (const q of n0.inside) if (q.turn.B === A2) { const d = q.turn.len - q.u + end - A2.c0; if (d < bd) { bd = d; best = q; } }
      if (!best) for (const X of n0.inn) for (const q of X.cars) if (q.route[1] === A2) { const d = X.L - X.c1 - q.s + end; if (d < bd) { bd = d; best = q; } }
    }
    this._fd = bd; return best;
  }
  // tutti quelli che stanno arrivando in fondo ad A2, anche dai tratti prima, fino a maxD metri: in _arr auto e distanza, a due a due (gt72)
  arrivi(A2, maxD) {
    const V = this._arr || (this._arr = []), N = this.net.nodes; let X = A2, b = A2.L - A2.c1; V.length = 0; for (const q of A2.cars) V.push(q, b - q.s - q.L / 2); b -= A2.c0;
    for (let k = 0; k < 7 && b < maxD; k++) {
      const n0 = N[X.a]; for (const q of n0.inside) if (q.turn.B === X) V.push(q, q.turn.len - q.u + b - q.L / 2);
      for (const Y of n0.inn) for (const q of Y.cars) if (q.route[1] === X) V.push(q, Y.L - q.s + X.c0 + b - q.L / 2);
      const P = X.prima; if (!P) break; b += P.L - P.c0 + X.c0; X = P;
    }
    return V;
  }
  // la svolta T deve cedere a qualcuno? 2: c'è il cartello, la rotonda o una strada più importante; 1: solo la destra; 0: ho io la precedenza
  cede(T) {
    if (T.ced !== undefined) return T.ced; const n = T.n, A = T.A; let k = 0;
    if (n.junc && !n.sig && !(A.f & RB)) { if (A.yt || T.B.f & RB) k = 2; else for (const X of n.inn) if (X !== A && X !== T.B.rev) for (const Y of n.out) if (Y !== X.rev && k < 2) { const T2 = this.net.turn(X, Y); if (this.net.conflict(T, T2) && this.yields(A, T, X, T2)) k = X.pri > A.pri ? 2 : 1; } }
    return T.ced = k;
  }
  // devo dare la precedenza a chi arriva da A2? (a parità: precedenza a destra, e chi svolta a sinistra aspetta chi viene di fronte)
  yields(A, T, A2, T2) {
    if (A.pri !== A2.pri) return A.pri < A2.pri;
    if (A.ex * A2.ex + A.ez * A2.ez < -0.5) return T.dir < 0 && (!T2 || T2.dir >= 0);
    return A2.ex * A.ez - A2.ez * A.ex > 0.3;
  }
  // c'è posto per me oltre l'incrocio in fondo al tratto i? Non si entra se poi si resterebbe fermi in mezzo (gt60): si guarda chi è
  // fermo o quasi all'inizio della via, chi ci sta già andando, e in rotonda tutto l'anello fino alla propria uscita
  spazio(c, i) {
    const R = c.route, N = this.net.nodes; let need = c.L + 1.3, lib = 0;
    for (let j = i + 1; j < R.length && j < i + 16; j++) {
      const B = R[j], n = N[B.a]; let lim = 1e9;
      for (const q of B.cars) if (q !== c && q.v < 2.2 && !q.bici) lim = Math.min(lim, q.s - q.L / 2 - B.c0 + (q.v > 1 ? 1.5 : 0));
      if (B.f & RB) { if (lim < 1e9 && B.cars.some((q) => q !== c && q.idle > 0.8)) return false; continue; }
      for (const q of n.inside) if (q !== c && q.turn.B === B) need += q.L + 1.2;
      for (let k = 0; k < n.book.length; k += 2) if (n.book[k] !== c && n.book[k + 1].B === B) need += n.book[k].L + 1.2;
      if (lim < 1e9) return lib + lim >= need;
      lib += B.L - B.c0 - B.c1; if (lib >= need || !N[B.b].junc) return true;   // (oltre il prossimo incrocio ci pensa go, coi tratti cortissimi)
      return true;
    }
    return true;
  }
  // qualcuno sulla via dove svolto, in senso opposto, sta (o starà fra un attimo) dove passa la mia auto?
  ingombra(c, T) {
    const A2 = T.B.rev; for (const q of A2.cars) {
      if (q === c || q.s < A2.L - 24 || q.bici || q.two) continue; const P = this.net.orma(T), U = T.ou; for (let t = 0; t < (q.v > 0.5 ? 2 : 1); t++) { const d = Math.min(q.v * 1.2, Math.max(0, A2.L - A2.c1 - q.L / 2 - q.s)) * t; F[0] = q.x + q.hx * d; F[1] = q.z + q.hz * d; F[2] = q.hx; F[3] = q.hz; for (let i = 0; i < P.length; i += 4) if (U[i >> 2] > 1 && (P[i] - F[0]) ** 2 + (P[i + 1] - F[1]) ** 2 < 24 && (dentro(F, 0, P, i, 0.1) || dentro(P, i, F, 0, 0.1))) return true; }
    }
    return false;
  }
  // gli incroci attaccati a n (tratti corti: js/corsie.js), o null
  gemelli(n) {
    if (n.gem !== undefined) return n.gem; const G = [], N = this.net.nodes; for (const X of n.out) if (X.corto && N[X.b] !== n && N[X.b].junc && G.indexOf(N[X.b]) < 0) G.push(N[X.b]); for (const X of n.inn) if (X.corto && N[X.a] !== n && N[X.a].junc && G.indexOf(N[X.a]) < 0) G.push(N[X.a]);
    return n.gem = G.length ? G : null;
  }
  // strada a doppio senso in cui due auto non passano (più stretta di 3,7 m): si percorre uno per volta, come al senso unico alternato (gt72).
  // I tratti da B fino al primo incrocio, o null se ci si passa in due
  stretta(B) {
    if (B.alt !== undefined) return B.alt; B.alt = null; if (B.ow || !B.rev || B.f & RB) return null; const L = []; let hw = 9;
    for (let X = B; X && L.length < 12 && L.indexOf(X) < 0; X = this.net.nodes[X.b].junc ? null : X.dopo) { L.push(X); hw = Math.min(hw, X.hw); } return B.alt = hw < 1.85 && L.every((X) => X.rev) ? L : null;
  }
  // qualcuno la sta facendo in senso opposto, o l'ha già presa dall'altro capo? Si aspetta fuori che esca. Le strette una dietro l'altra sono una sola: si guarda
  // fin dove c'è posto per due, se no ci si trova muso contro muso a metà. verso: la strada da cui vengo (null alla nascita): chi non ci torna non dà fastidio
  occupata(c, B, verso = null) {
    const L = this.stretta(B); if (L === null) return false; const N = this.net.nodes, viene = (q) => verso === null || q.route.length < 3 || q.route.indexOf(verso) >= 0;
    for (const X of L) { const Y = X.rev, n = N[X.b]; for (const q of Y.cars) if (q !== c && !q.bici && !(q.park || q.fled) && viene(q) && !this.aspettaMe(q, c)) return true; for (const q of n.inside) if (q !== c && q.turn.B === Y && !q.bici && viene(q)) return true; for (let k = 0; k < n.book.length; k += 2) if (n.book[k] !== c && n.book[k + 1].B === Y && !n.book[k].bici && viene(n.book[k])) return true; }
    return false;
  }
  strette(c, i) {
    const R = c.route; if (this.stretta(R[i + 1]) === null) return false; const dentro = this.stretta(R[i]) !== null; if (this.occupata(c, R[i + 1])) return !dentro || c.wait < 12;
    if (!dentro) for (let j = i + 2; j < i + 9; j++) { if (!R[j] && !this.extend(c) || !R[j] || this.stretta(R[j]) === null) return false; if (this.occupata(c, R[j], R[j - 1].rev)) return true; }
    return false;
  }
  // in rotonda, e l'uscita che volevo è piena: si fa un altro pezzo di giro e si esce dalla prossima. Se sono piene tutte un giro solo, e si riprova da quella di prima (gt72)
  altroGiro(c, i) {
    const R = c.route, A = R[i], N = this.net.nodes; if ((c.giri || 0) > 3) return; let X = null; for (const q of N[A.b].out) if (q.f & RB) { X = q; break; }
    if (!X || X.cars.some((q) => q.idle > 0.8)) return; c.giri = (c.giri || 0) + 1; c.evita = R[i + 1]; R.length = i + 1; R.push(X); c.commit = c.cm2 = -1; c.res.length = 0;
    for (let k = 0; k < 20; k++) { const L = R[R.length - 1], outs = N[L.b].out; let E = null, G = null; for (const q of outs) { if (q.f & RB) G = q; else if (L === A ? q === c.evita : q !== c.evita && !this.jammed(q) && !(c.big && q.hw < 2.7) && q.rank >= 5) E = q; } if (E) { R.push(E); return; } if (!G || L === A) return; R.push(G); }
  }
  // posso impegnare l'incrocio in fondo al tratto i del mio percorso? D = distanza dalla linea d'arresto
  go(c, i, D, deep = false) {
    const net = this.net, R = c.route, A = R[i], B = R[i + 1], n = net.nodes[A.b], T = net.turn(A, B), P = this.P, pan = c.fear !== null && c.fear.st === 'via', fr = c.v * c.v / 5 + 0.5;
    this._red = false;
    let passa = false;   // chi scappa e i soccorsi passano col rosso, ma guardando
    if (n.sig && !c.call) { const st = net.sigState(n, A, this.t); if (st === 0 || (st === 1 && D - c.L / 2 > c.v * c.v / 6 + 1.5)) { if (pan) passa = true; else { this._red = true; return false; } } }
    if (A.yt === 2 && c.stopDone !== A.id && !c.call && !pan) {   // stop: ci si ferma sempre
      if (c.v < 0.4 && D < c.L / 2 + 4 + net.linea(A)) { c.stopT += this.ds; if (c.stopT > 0.6) { c.stopDone = A.id; c.stopT = 0; c.reaT = -this.t; } }   // (mentre è fermo ha già guardato: se è libero parte subito)
      return false;
    }
    const tiny = !deep && B.L - B.c0 - B.c1 < c.L + 1 && net.nodes[B.b].junc && (R[i + 2] || (i + 2 === R.length && this.extend(c)));   // tratto cortissimo dopo l'incrocio (spartitraffico, isole, uscita di rotonda attaccata a un'altra strada)
    // un posto ceduto (gt60): chi aspetta da troppo passa, chi può ancora frenare con calma glielo lascia. Così nessuna coda è eterna
    let g = n.ced; if (g && (g.t < this.t || g.c.dead || g.c.free || g.c.man || g.c.turn || g.c.route[0].b !== n.i)) { n.ced = g = null; n.cedT = this.t + 5; }
    if (g && g.c !== c && !c.call && D > fr && net.conflict(T, g.T)) return false;
    const pz = Math.min(1, c.wait / 7);
    // incroci gemelli: due incroci uniti da un tratto più corto di un'auto sono uno solo, chi passa di là mi taglia la strada anche se il nodo è un altro (gt72)
    const gem = this.gemelli(n), agem = D / Math.max(c.v, 2.5); if (gem !== null && !c.call) for (const m of gem) {
      for (const q of m.inside) if (q !== c && q.turn.A !== A && q.turn.B !== A && q.turn.A !== B && net.conflict(T, q.turn) && !(q.v > 1 && this.tempo(q, q.turn, -q.u) < agem - 0.5) && !this.aspettaMe(q, c) && !this.pianta(c, q)) return false;
      if (!(A.f & RB)) for (let k = 0; k < m.book.length; k += 2) { const q = m.book[k], T2 = m.book[k + 1]; if (q === c || q.turn === T2 || T2.A === B || T2.B === A || !net.conflict(T, T2) || this.aspettaMe(q, c)) continue; if (q.v < 0.5 && q.idle > 1.5 || q.route[0] === T2.A && !q.turn && (T2.A.L - T2.A.c1 - q.s - q.L / 2) / Math.max(q.v, 3) > agem + 1.5 - pz) continue; return false; }
    }
    if (A.f & RB) {   // chi è in rotonda ha la precedenza (ma non esce se poi resterebbe di traverso)
      if (!(B.f & RB)) { if (!this.spazio(c, i)) { if (c.v < 2.5) this.altroGiro(c, i); return false; } if (B.rev && !pan && !c.call && c.wait < 7 && this.ingombra(c, T)) return false; return tiny ? this.go(c, i + 1, D + T.len + B.L - B.c0 - B.c1, true) : true; }
      return true;
    }
    // quanto mi serve per passare: partenza vera, più un margine (con l'attesa ci si accontenta di meno). ta: quando ci arrivo (gt72)
    const ta = D / Math.max(c.v, 2.5), tme = this.tempo(c, T, Math.max(0, D)) + (pan ? 0.1 : (c.v < 0.5 ? 0.6 : 0.7) - 0.35 * c.ind - 0.55 * pz + (A.yt ? 0.7 - 0.4 * pz : 0));   // (gt101) col cartello ci s'infila con più calma
    for (const q of n.inside) if (q !== c && q.turn.A !== A && net.conflict(T, q.turn) && !(q.v > 1 && this.tempo(q, q.turn, -q.u) < ta - (q.turn.B === B ? -0.5 : 0.5)) && !this.aspettaMe(q, c) && !this.pianta(c, q)) return false;   // chi è già dentro passa, se non sarà già fuori quando arrivo (se va dove vado io, gli sto dietro)
    for (let k = 0; k < n.book.length; k += 2) {   // e chi ha già deciso di entrare pure, uno per volta: a meno che sia ancora lontano, o che faccia in tempo a togliersi
      const q = n.book[k], T2 = n.book[k + 1]; if (q === c || T2.A === A || !net.conflict(T, T2) || this.aspettaMe(q, c)) continue;
      const dq = q.route[0] === T2.A && !q.turn ? T2.A.L - T2.A.c1 - q.s - q.L / 2 : 0; if (dq / Math.max(q.v, 3) > tme + 0.9 || q.v > 0.5 && this.tempo(q, T2, dq) < ta - (T2.B === B ? -0.5 : 0.7)) continue; return false;
    }
    if (!c.bici && c.wait < 40 && this.strette(c, i)) return false;
    if (!this.spazio(c, i)) return false;   // non si occupa l'incrocio se l'uscita è piena
    if (B.rev && !pan && c.wait < 7 && this.ingombra(c, T)) return false;   // svolta stretta e qualcuno fermo proprio dove dovrei allargarmi: lo lascio uscire (gt72)
    if (this.fissi.length && c.sba < 45) { const b = this.sbarrata(c, T); if (b !== null && !this.scostato(c, T, b)) { c.ostr = 1; return false; } }   // né se in mezzo c'è un'auto piantata: si cambia strada
    const corsa = A.rank === 10 && B.rank === 10;   // in autostrada ci si immette quasi subito, o in fondo alla rampa si forma la coda
    const mio = g !== null && g.c === c; if (!(corsa && c.wait > 1.2 && this.liberoDietro(c, n, A))) {
      const giri = this.cede(T) || passa || n.sig || c.wait > 0; if (giri) for (const A2 of n.inn) {
        if (A2 === A) continue; const V = this.arrivi(A2, Math.min(110, (A2.vmax + 2) * tme + 6));
        for (let e = 0; e < V.length; e += 2) {
        const q = V[e], dq = V[e + 1]; if (q === c) continue;
        const k = q.route.indexOf(A2), B2 = k >= 0 ? q.route[k + 1] : null, T2 = B2 ? net.turn(A2, B2) : null;
        if (T2 && !net.conflict(T, T2)) continue;
        if (q.call) { if (c.call) continue; }
        else if (c.call) continue;
        else if (passa) { /* col rosso: si lascia passare chiunque arrivi */ }
        else if (n.sig) { if (net.sigState(n, A2, this.t) === 0) continue; if (!(A.ex * A2.ex + A.ez * A2.ez < -0.5 && T.dir < 0 && (!T2 || T2.dir >= 0))) continue; }
        else if (!this.yields(A, T, A2, T2)) continue;
        if (q.v < 0.5 && (dq > 7 || q.wait > 2 || q.idle > 3)) continue;
        if (q.man || q.back > 0 || mio && dq > q.v * q.v / 4.5 + 2) continue;   // il posto è mio: ma chi non fa più in tempo a fermarsi passa ancora
        const vq = Math.max(q.v, 3), vu = Math.min(vq, T.v * c.cf + 1.5), mis = B2 === B ? 0.4 + (vq - vu) ** 2 / (7 * vq) : 0;   // chi prende la mia stessa strada non deve inchiodare: gli serve anche il tempo che ci metto a prendere velocità
        if ((dq + (T2 ? T2.len * 0.3 : 3)) / vq < tme + mis * (1 - 0.6 * pz)) {
          if (c.wait > (corsa ? 3 : R[0].f & RB ? 2.5 : A2.f & RB ? 8 : 6) && !n.ced && n.cedT < this.t) { n.ced = { c, T, t: this.t + 6 }; }   // il prossimo che può fermarsi mi fa passare
          return false;
        }
        }
      }
      // il giocatore che arriva lanciato da un altro ramo: meglio aspettare
      if (P.driving && P.sp > 3 && Math.abs(P.y - c.y) < 6) {
        const dx = n.x - P.x, dz = n.z - P.z, d = Math.hypot(dx, dz);
        if (d < 50 && d > 0.5) {
          const tw = (P.vx * dx + P.vz * dz) / d, same = Math.abs((P.z - c.z) * c.hx - (P.x - c.x) * c.hz) < A.hw + 1 && P.vx * c.hx + P.vz * c.hz > 0.5 * P.sp;
          if (!same && tw > 3 && tw > P.sp * 0.8 && d / tw < tme + 0.7) return false;
        }
      }
    }
    if (tiny) return this.go(c, i + 1, D + T.len + B.L - B.c0 - B.c1, true);   // serve via libera anche all'incrocio dopo
    return true;
  }
  // secondi che servono a c per togliersi dall'incrocio che fa con la svolta T, se il muso è a d metri dalla linea: partenza vera, fino alla sua velocità in curva
  tempo(c, T, d) {
    const x = Math.max(0.5, d + T.len * 0.75 + c.L * 0.5), vm = Math.max(2.4, T.vm * c.cf), ac = c.acc * 0.85, tv = Math.max(0, (vm - c.v) / ac), xa = (c.v + vm) / 2 * tv;
    return (c.v < 0.5 ? 0.5 : 0) + (c.v >= vm ? x / vm : x < xa ? (Math.sqrt(c.v * c.v + 2 * ac * x) - c.v) / ac : tv + (x - xa) / vm);
  }
  // è fermo proprio per colpa mia (ho il muso sulla sua strada)? Allora tocca a me togliermi di lì
  aspettaMe(q, c) { for (let k = 0; k < 5 && q && q.v < 0.4; k++) { q = q.who; if (q === c) return true; } return false; }
  // è lì in mezzo, fermo da un pezzo (dietro a un'auto lasciata, incastrato), e io di fianco ci passo: non lo si aspetta per sempre
  pianta(c, q) { return q.v < 0.2 && q.idle > 5 && c.wait > 2.5 && this.filo(c, q, 0.25, 16) > 1e8; }
  // sono lì attorno a qualcosa che non se ne andrà
  intorno(c) { for (const b of this.fissi) if ((b.x - c.x) ** 2 + (b.z - c.z) ** 2 < 196 && Math.abs(b.y - c.y) < 3) return true; return false; }
  liberoDietro(c, n, A) { for (const A2 of n.inn) { if (A2 === A) continue; const q = this.firstOn(A2); if (q && q.v > 5 && this._fd < 8 + q.v * 1.1) return false; } return true; }

  // ---- urti come corpi rigidi (bodies.js): chi viene urtato lascia la sua corsia e scivola finché le gomme lo fermano
  // un'auto che segue la corsia diventa un corpo libero, con la velocità che aveva
  // by: di chi è la colpa se poi investe qualcuno ('player' il giocatore, 'traffic' un urto fra auto del traffico); senza by,
  // il giocatore se l'auto era in corsia (colpi, scoppi, fuoco), quella di prima se scivolava già
  freeze(c, by) {
    if (c.free && by === 'player') c.freeBy = 'player';
    if (c.free || c.fly || c.dead) return;
    c.man = null; c.back = 0; c.res.length = 0; c.commit = c.cm2 = -1; c.storta = 0;
    c.vx = c.hx * c.v; c.vz = c.hz * c.v; c.w = 0; c.free = true; c.freeBy = by || 'player'; c.stillT = 0; c.stall = false; c.brk = 1;
    c.ovB = null; c.dodge = 0;
  }
  freeStep(c, dt) {
    if (c.rib || causa(c, this.world)) { this.ruzzola(c, dt); return; }   // (gt72) si sta ribaltando, o sta lì rovesciata
    const sp = slide(c, dt, 1);   // il guidatore inchioda
    pushOut(c, this.world, null, this.onParked);
    c.hx = Math.sin(c.yaw); c.hz = Math.cos(c.yaw); c.v = Math.max(0, c.vx * c.hx + c.vz * c.hz); c.brk = 1;
    const ty = this.world.surfaceAt(c.x, c.z, c.y + 0.5); c.y += (ty - c.y) * Math.min(1, dt * 12);
    c.pitch -= c.bp || 0; if (c.stillT < 1) c.pitch += (pendenza(this.world, c.x, c.z, ty, c.yaw, c.L, c.W, PD)[0] - c.pitch) * (1 - Math.exp(-8 * dt));   // (gt60) segue la pendenza: in salita restava in bolla, con le ruote davanti nell'asfalto
    ballo(c, dt); c.pitch += c.bp || 0; if (!c.two) c.roll = -(c.br || 0);   // (gt63) la scocca balla sulle molle
    if (sp < 0.25 && Math.abs(c.w) < 0.08) { c.vx = c.vz = c.w = 0; c.stillT += dt; } else c.stillT = 0;
    if (c.stall || c.burn) {
      c.idle += dt; if (c.storta > 0 && !c.burn && !c.fled && !c.hold && !c.dying && !c.fallen && (c.storta -= dt) <= 0) this.raddrizza(c);
      return;
    }
    if (c.stillT > 1.3 && !this.resume(c)) c.storta = 0.9 + Math.random() * 1.6;   // è di traverso: fra un attimo si raddrizza manovrando (gt60)
  }
  // (gt72) la muove il suo corpo rigido (js/ribalta.js). Tornata sulle ruote chi guida riprende come dopo un urto; se resta rovesciata scende e se ne
  // va, e l'auto è un ostacolo finché nessuno guarda
  ruzzola(c, dt) {
    c.stall = true; c.brk = c.fled ? 0 : 1; c.idle += dt; c.stillT = 0; const q = rovescia(c.rib, this.world, dt);
    if (q === 2) { c.stall = !!(c.fled || c.wreck || c.burn); c.hx = Math.sin(c.yaw); c.hz = Math.cos(c.yaw); c.idle = c.posT = 0; }
    else if (q === 1 && !c.fled && !c.wreck && c.rib.rovesciata && (c.posT = (c.posT || 0) + dt) > 1.6) { c.fled = true; this.events.push({ t: 'sottosopra', c, x: c.x, z: c.z }); }
  }
  // fermo di traverso dopo una botta: riparte con una manovra vera, verso la corsia (di qua o di là) più vicina a come è girato
  raddrizza(c) {
    const R = c.route, A = c.turn ? (c.u > c.turn.len / 2 ? c.turn.B : c.turn.A) : R[0], K = [A, A.rev, R[1], R[1] && R[1].rev, R[0]]; let best = null, bd = 1e9; const M = {};
    for (const B of K) { if (!B || B.f & RB && B !== A) continue; let q = 1e9; for (let k = 0; k < B.n; k++) { const d = (B.X[k] - c.x) ** 2 + (B.Z[k] - c.z) ** 2; if (d < q) { q = d; M.s = B.S[k]; } } M.B = B; this.sulla(c, M); if (M.s < B.c0 || M.s > B.L - B.c1) continue; const d = Math.abs(M.dy) + 0.15 * Math.abs(M.lat - B.lane); if (Math.abs(M.lat) < B.hw + 5 && d < bd) { bd = d; best = B; } }
    const T0 = c.turn; c.turn = null; if (best && this.gira(c, best, !!c.fear)) return true;
    c.turn = T0; c.volte = (c.volte || 0) + 1; if (c.volte > 3 && this.resume(c, true)) return true;   // incastrata: si rimette in corsia pian piano, non resta lì per sempre
    c.storta = 3 + Math.random() * 3; return false;
  }
  // fermo dopo l'urto: se è ancora più o meno sulla sua corsia e nel suo verso riparte piano e ci rientra;
  // altrimenti resta lì (ostacolo per gli altri) e sparisce quando nessuno guarda
  resume(c, forza = false) {
    const R = c.route; this.aggancia(c, 3); if (c.turn) c.u = clamp(c.u, 0, c.turn.len - 0.01); else c.s = clamp(c.s, R[0].c0 || 0, R[0].L - R[0].c1 - 0.01); const o = this.aggancia(c, 0);
    const dy = Math.atan2(Math.sin(Math.atan2(o.tx, o.tz) - c.yaw), Math.cos(Math.atan2(o.tx, o.tz) - c.yaw)), al = (c.x - o.x) * o.tx + (c.z - o.z) * o.tz;
    if (Math.abs(dy) > (forza ? 2 : 0.6) || Math.hypot(al, c.lat) > (forza ? 5 : 3.4)) { c.stall = true; return false; }
    c.free = c.stall = false; c.v = 0; c.stun = 0.4; c.idle = 0; c.block = 0; c.wait = 0; c.ghost = 1.5; this.riprende(c); return true;   // da qui rientra guidando
  }
  // l'auto del giocatore contro il traffico
  collidePlayer(car) {
    const PB = this._pb = carBody(car, this._pb), P = this.P;
    let any = false;
    for (const c of this.cars) {
      if (c.dead || c.fly || Math.abs(c.y - car.y) > 1.8) continue;
      const rr = (c.L + PB.L) / 2 + 0.5; if (Math.abs(c.x - PB.x) > rr || Math.abs(c.z - PB.z) > rr) continue;
      const C = contact(PB, c, car.prev, c.prev); if (!C) continue;
      if (!c.free && (PB.vx - c.hx * c.v) ** 2 + (PB.vz - c.hz * c.v) ** 2 < 0.36) { separate(PB, c, C); any = true; continue; }   // (gt72) appoggiati senza spingere: chi è in corsia riparte per la sua strada
      any = true; const ps = Math.hypot(PB.vx, PB.vz); this.freeze(c, ps > 2 && ps > 0.6 * Math.abs(c.v || 0) ? 'player' : 'traffic');   // chi tampona l'auto ferma del giocatore non è colpa sua
      separate(PB, c, C);
      const v0x = c.vx, v0z = c.vz, j = impulse(PB, c, C, 0.12, 0.35);
      if (j <= 0) continue;
      const dvC = Math.hypot(c.vx - v0x, c.vz - v0z), dvP = j / PB.m;
      if (dvC > 1.2 || dvP > 1.2) {
        c.stun = Math.max(c.stun, 1 + dvC * 0.2);
        this.events.push({ t: 'crash', c, j, dvP, dvC, px: C.px, pz: C.pz, nx: C.nx, nz: C.nz, x: c.x, z: c.z, v: Math.max(dvP, dvC) });
        if (c.honk <= 0 && !c.burn) { this.honk(c); c.honk = 5; }
      }
    }
    if (any) carWrite(car, PB);
    if (P.driving) { P.x = car.x; P.z = car.z; }   // (gt63) lasciata in corsa urta da sola: il giocatore è altrove
  }
  // i corpi liberi fra loro, contro le auto in corsia, contro i veicoli lasciati in giro e (a piedi) contro la mia auto ferma
  collideFree(own) {
    const L = this.obst.concat(this.obst2);
    const OB = own ? (this._ob = carBody(own, this._ob)) : null; let hitOwn = false;
    for (const c of this.cars) {
      if (!c.free || c.dead) continue;
      const one = (q, prev, isCar) => {
        if (q === c || Math.abs(q.y - c.y) > 1.8) return;
        const rr = (c.L + q.L) / 2 + 0.5; if (Math.abs(c.x - q.x) > rr || Math.abs(c.z - q.z) > rr) return;
        const C = contact(c, q, c.prev, prev); if (!C) return;
        if (isCar && !q.free && Math.abs(q.v) < 1.8 && Math.hypot(c.vx, c.vz) < 1) { separate(c, q, C); return; }   // si sfiorano ripartendo: si scostano e basta, se no si fermano a vicenda per sempre (gt60)
        if (isCar) this.freeze(q, c.freeBy || 'traffic');
        if (q.vx === undefined) { q.vx = q.vz = q.w = 0; }
        if (!q.I) q.I = inertia(q.m || 1300, q.L, q.W); if (!q.m) q.m = 1300;
        separate(c, q, C); const j = impulse(c, q, C, 0.12, 0.35);
        if (q === OB) hitOwn = true;
        if (j / Math.min(c.m, q.m) > 1.5 && q !== OB) this.events.push({ t: 'bump', v: j / Math.min(c.m, q.m), x: C.px, z: C.pz, nx: C.nx, nz: C.nz, dvc: j / c.m, dvq: j / q.m, c, q });
      };
      for (const q of this.cars) if (!q.dead && !q.fly && (q.free ? q.id > c.id : true)) one(q, q.prev, true);
      for (const q of L) one(q, q.prev, false);
      if (OB) one(OB, own.prev, false);
    }
    if (hitOwn) carWrite(own, OB);
  }
  // incrociandosi ci si tiene larghi (gt60): dove i due percorsi passano troppo vicini (gomiti, strade strette, spartitraffico) ci si
  // sposta a destra di quel che manca, metà per uno (tutto, se l'altro è fermo)
  largo(c) {
    if ((this.nf + c.id) % 3) return c.lg || 0; let k = 0, cede = false; const o = this._o, w = this._o2 || (this._o2 = {}), R0 = c.route[0], gomito = c.turn !== null || c.s > R0.L - R0.c1 - 18;   // gomito: chi mi verrà incontro dopo la curva adesso può essere di fianco e guardare come me
    for (const q of this.cars) {
      if (q === c || q.free || q.fly || q.man || q.dead) continue; const dx = q.x - c.x, dz = q.z - c.z, d2 = dx * dx + dz * dz; if (d2 > 900 || Math.abs(q.y - c.y) > 2 || (c.hx * q.hx + c.hz * q.hz > 0.1 || dx * c.hx + dz * c.hz < 1) && (!gomito || q.route[0] === R0 || q.who === c || d2 > 500)) continue;
      const D = Math.sqrt(d2), v = Math.max(0, q.v), d = D * c.v / (c.v + v + 0.01); this.ahead(q, D - d, w, q.latT > 0 ? 0 : undefined); let m = 0;
      for (let t = -4; t <= 2; t += 2) {
        if (d + t < 0) continue; this.ahead(c, d + t, o, 0); if (o.tx * w.tx + o.tz * w.tz > -0.3) continue; const ob = 0.35 + Math.min(0.7, Math.abs(o.tx * w.tz - o.tz * w.tx) * 1.1);   // di traverso si è più larghi
        for (const e of q.offs) { const ex = w.x + w.tx * e - o.x, ez = w.z + w.tz * e - o.z, al = ex * o.tx + ez * o.tz, sx = ex * o.tz - ez * o.tx; if (al < 1.6 && al > -1.6 && sx > -0.7) m = Math.max(m, (c.W + q.W) / 2 + ob - sx); }   // sx: quanto l'altro passa alla mia sinistra
      }
      if (m > 0.04) k = Math.max(k, Math.min(1, v < 0.5 ? m : Math.max(m / 2, m - q.posto) + 0.05));   // se di là c'è un muro, il posto che manca lo faccio io
      // nemmeno stringendosi ci si passa in due (gomiti stretti): uno rallenta e aspetta prima, chi è già in curva passa (gt72)
      if (v > 0.5 && m - c.posto - q.posto > 0.1 && d > c.L / 2) { const a = Math.abs(c.pk) > 0.07, b = Math.abs(q.pk) > 0.07; if (a === b ? c.id > q.id : b) cede = true; }
    }
    c.cede = cede;
    return c.lg = k > (c.lg || 0) ? k : Math.max(k, (c.lg || 0) - 0.12);
  }
  // ---- un passo di un'auto
  step(c, dt) {
    const net = this.net, P = this.P, o = this._o, R = c.route; this.ds = dt;
    const f = c.fear, vF = f ? this.pauraStep(c, f, dt) : -1; if (c.free || c.man) return; const pan = f !== null && c.fear !== null && f.st === 'via';
    if (c.back > 0) { if (this.indietro(c, dt, pan)) { this.muovi(c, dt); return; } } else if (c.v < 0) c.v = Math.min(0, c.v + 6 * dt);
    // in coda prima di un incrocio, se la via che volevo prendere è bloccata ne scelgo un'altra
    if (c.idle > 4 && !c.turn && R.length > 1 && !c.dest && c.commit !== R[0].id && (c.rp -= dt) <= 0) { c.rp = 3; if (this.jammed(R[1]) || c.ostr || (c.idle > 9 && c.fuori > 6)) { c.evita = R[1]; R.length = 1; c.commit = -1; c.res.length = 0; } }
    // fermo da troppo dietro qualcosa che non si muoverà: chi può fa dietrofront e cambia strada, uno per volta dalla fine della fila (gt60)
    if (c.idle > c.paz && !c.turn && !c.dest && !c.call && !c.bici && (c.rit -= dt) <= 0) { c.rit = 1.5 + Math.random() * 2; if (this.chiusa(c) && this.dietrofront(c, pan)) return; }
    // piantato in mezzo all'incrocio per lo stesso motivo: indietro fino alla linea, poi si sceglie un'altra uscita (gt60)
    if (c.turn && c.idle > c.paz && !c.dest && !c.call && !c.bici && (c.rit -= dt) <= 0) { c.rit = 1; if (this.chiusa(c) && this.free(c, c.lat, -(c.L / 2 + 2.6), -(c.L / 2) + 0.3)) c.back = c.u + 0.6; }
    if (c.ostr) { c.sba += dt; if (c.v > 2) c.sba = 0; } c.ostr = 0;
    while (R.length < 5 && this.extend(c)) { /* allungo il percorso */ }
    if (c.tre !== null) this.curvaGiusta(c); const T0 = c.turn, A0 = T0 ? T0.B : R[0], K0 = c.tre;

    // --- velocità libera: limite, curve, svolte; punti dove devo fermarmi: precedenze, semafori, strisce
    let v0, stopD = 1e9, red = false, i, base, s0;
    if (T0) { v0 = Math.min((K0 !== null ? net.tcap(K0, c.ku + c.u) : net.tcap(T0, c.u)) * c.cf, Math.max(T0.A.vmax, T0.B.vmax) * c.vf); i = 1; base = T0.len - c.u; s0 = R[1].c0; }
    else { v0 = Math.min(R[0].vmax * c.vf, (K0 !== null ? net.tcap(K0, c.ku + c.s - R[0].c0) : c.tp ? net.tcap(c.tp, c.tp.len + c.s - R[0].c0) : net.capAt(R[0], c.s)) * c.cf); i = 0; base = 0; s0 = c.s; }
    if (pan) v0 *= 1.42;   // chi scappa non guarda i limiti
    if (vF >= 0) v0 = Math.min(v0, vF);
    if (c.vtop) v0 = Math.min(v0, c.vtop * (pan ? 1.35 : 1));   // in bici non si va più forte delle gambe
    const H = c.v * c.v / 3 + 18, fr2 = c.fre * 2, vfk = c.vf * (pan ? 1.42 : 1), cfk = c.cf * (pan ? 1.16 : 1); if (c.dest) c.dleft = 1e9;
    let fatta = K0 !== null ? K0.T2 : null; for (let n = 0; n < 6; n++) {
      const A = R[i]; if (!A) break;
      if (base > 0) v0 = Math.min(v0, Math.sqrt((A.vmax * vfk) ** 2 + fr2 * base));
      for (const q of A.ctl) {
        const fq = base + q[0] - s0 - c.L / 2; if (fq < -0.5) continue; if (fq > H) break;
        if (q[1] === 1) { if (!c.call && !pan) { const st = net.soloSig(A, this.t); if (st === 0 || (st === 1 && fq > c.v * c.v / 6 + 1.5)) { if (fq - 1.5 < stopD) { stopD = fq - 1.5; red = true; } } } }
        else if (q[1] === 4 && (P.walker || this.crossers.length) && c.idle < (pan ? 1.5 : 9)) {   // strisce: mi fermo se qualcuno sta attraversando
          net.pos(A, q[0], 0, o); const r = A.hw + 1.2;
          if (P.walker && Math.hypot(P.x - o.x, P.z - o.z) < r && Math.abs(P.y - c.y) < 3) stopD = Math.min(stopD, fq - 2);
          else for (const w of this.crossers) if (Math.abs(w.x - o.x) < r && Math.abs(w.z - o.z) < r && Math.hypot(w.x - o.x, w.z - o.z) < r && Math.abs(w.y - c.y) < 3) { stopD = Math.min(stopD, fq - 2); break; }
        }
      }
      if (c.dest && A === c.dest.A) { const fq = base + c.dest.s - s0; if (fq > -1.5) { stopD = Math.min(stopD, fq); c.dleft = fq; } }   // mandato qui: ci si ferma
      const B = R[i + 1], Dl = base + A.L - A.c1 - s0; if (!B || Dl > H + 10) break;
      const T = net.turn(A, B); if (T !== fatta) {   // (fatta: la seconda svolta di una curva sola, a cavallo di un tratto corto, già contata)
        const Q = this.curvaDa(R, i), dt0 = Dl - Q.p0, vt = (dt0 > 0 ? Q.C.V[0] : net.tcap(Q, -Dl)) * cfk, vb = net.capAt(Q.B, Q.B.c0 + Q.p1) * cfk; if (Q !== T) fatta = Q.T2;
        v0 = Math.min(v0, Math.sqrt(vt * vt + fr2 * Math.max(0, dt0)), Math.sqrt(vb * vb + fr2 * Math.max(0, Dl + Q.len + Q.p1)));   // si rallenta prima della curva, non dentro
      }
      if (!c.call && !pan && T.n.junc) { const ce = this.cede(T); if (ce) { const vg = A.yt ? 3.4 + 1.2 * c.ind : ce === 2 ? (B.f & RB ? 5.6 : 4.4) + 1.5 * c.ind : 6.8 + 1.8 * c.ind; v0 = Math.min(v0, Math.sqrt(vg * vg + fr2 * Math.max(0, Dl - c.L / 2 - 4))); } }   // chi deve cedere rallenta un poco e guarda (gt72)
      if (T.n.junc && c.commit !== A.id && c.cm2 !== A.id && Dl < H) {
        const ln = net.linea(A); if (!this.go(c, i, Dl)) { const q = Dl - c.L / 2 - 0.4, d = q > ln ? q - ln : c.v < 0.6 && q > -0.3 ? 0 : q; if (d < stopD) { stopD = d; red = this._red; } break; }
        if (R[i + 1] !== B) { R.length = Math.min(R.length, i + 1); break; }
        // deciso (gt60): da qui non si potrebbe più frenare con calma, quindi si va, e gli altri lo sanno (n.book)
        if (Dl - c.L / 2 - ln < Math.max(1.4, c.v * c.v / (this.cede(T) && c.v < 8.5 ? 4 : 6) + (c.v > 2 ? 1 : 0))) {
          c.commit = A.id; c.res.push(T); T.n.book.push(c, T); this.tN.push(T.n);
          if (R[i + 2] && B.L - B.c0 - B.c1 < c.L + 1 && net.nodes[B.b].junc) { c.cm2 = B.id; const T2 = net.turn(B, R[i + 2]); c.res.push(T2); T2.n.book.push(c, T2); this.tN.push(T2.n); }   // incrocio doppio: impegnato tutto insieme
        }
      }
      base = Dl + T.len; s0 = B.c0; i++;
    }
    if (c.cede) v0 = Math.min(v0, Math.max(0, c.v - 2.2 * 0.5));
    if (c.rientro) v0 = Math.min(v0, 3.5);   // sto rientrando in corsia dopo una botta

    // --- il giocatore: contromano, clacson e sirena, urto imminente
    let pull = false, hard = false, noBrake = false;
    if (c.dest && c.dleft < 45) { pull = !c.dest.noPull; v0 = Math.min(v0, Math.max(3.5, c.dleft * 0.45)); }   // quasi arrivato: rallenta e accosta (se lì c'è posto: js/rescue.js)
    if (P.active && P.driving) {
      const rx = P.x - c.x, rz = P.z - c.z, d2 = rx * rx + rz * rz;
      if (d2 < 5600 && Math.abs(P.y - c.y) < 3.5) {
        const along = rx * c.hx + rz * c.hz, side = rz * c.hx - rx * c.hz, pv = P.vx * c.hx + P.vz * c.hz;   // side > 0: alla mia destra
        if ((P.horn || P.siren) && along < -2 && along > (P.siren ? -70 : -28) && Math.abs(side) < 4 && pv > 0) { c.pull = P.siren ? 2.5 : 2; c.pullS = P.siren; }
        else if (P.siren && along > 0 && pv < -3 && Math.abs(side) < 9) { c.pull = 2; c.pullS = true; }
        // Nessuna reazione alla guida del giocatore, né da dietro né da davanti, tranne una: il frontale all'ultimo
        // istante. Allora l'auto sceglie un lato UNA volta, ci resta e inchioda (niente zig-zag).
        if (c.dodge > 0) hard = true;
        else if (c.dodgeCD <= 0 && P.sp > 2.5 && c.v > 0.6 && along > 0 && pv < -2 && d2 < (5 + (P.sp + c.v) * 0.5) ** 2) {
          for (let t = 0.1; t < 0.46; t += 0.1) {
            this.ahead(c, c.v * t, o); const ex = P.x + P.vx * t - o.x, ez = P.z + P.vz * t - o.z, al = ex * o.tx + ez * o.tz, sd = ez * o.tx - ex * o.tz;
            if (Math.abs(sd) < (c.W + P.W) / 2 + 0.5 && Math.abs(al) < (c.L + P.L) / 2 + 0.6) {
              c.dodge = 2.2; c.dodgeCD = 6; c.dodgeLat = c.lat + (sd > 0.25 ? -1.9 : 1.9); hard = true;
              if (c.honk <= 0) { this.honk(c); c.honk = 4 + Math.random() * 3; }
              break;
            }
          }
        }
      }
    }
    if (c.dodgeCD > 0) c.dodgeCD -= dt;
    if (c.pull > 0) { c.pull -= dt; pull = true; v0 = Math.min(v0, c.pullS ? 4 : Math.max(5, v0 * 0.7)); }
    // mezzi di soccorso in servizio: ci si accosta
    if (!c.call) for (const q of this.calls) {
      const rx = q.x - c.x, rz = q.z - c.z; if (rx * rx + rz * rz > 4200 || Math.abs(q.y - c.y) > 3) continue;
      const along = rx * c.hx + rz * c.hz, side = Math.abs(rz * c.hx - rx * c.hz), hd = q.hx * c.hx + q.hz * c.hz;
      if (hd > 0.3 && along < -3 && side < 5) { pull = true; v0 = Math.min(v0, 3); } else if (hd < -0.3 && along > 0 && side < 8) { pull = true; v0 = Math.min(v0, 6); }
    }
    // strada stretta a doppio senso: incrociandosi ci si stringe a destra e si va piano
    if (!T0 && !A0.ow && A0.hw < 2.35) for (const q of this.cars) {
      if (q === c || q.fly) continue; const rx = q.x - c.x, rz = q.z - c.z; if (Math.abs(rx) + Math.abs(rz) > 30) continue;
      const along = rx * c.hx + rz * c.hz;
      if (along > 0 && along < 24 && q.hx * c.hx + q.hz * c.hz < -0.5 && Math.abs(rz * c.hx - rx * c.hz) < 3.2) { pull = true; v0 = Math.min(v0, 4.5); break; }
    }

    // --- chi ho davanti
    const look = clamp(c.v * 1.6 + c.v * c.v / 5 + 9, 12, 140);   // tanto lontano quanto serve per fermarsi con calma (gt72)
    if (c.skip && (c.skipT -= dt) <= 0) c.skip = null;
    // se chi ho davanti è lontano si guarda un fotogramma sì e uno no, e in mezzo si tiene il conto della distanza (gt72)
    if ((this.nf + c.id) & 1 && c.gp > 14 + c.v * 1.3 && c.urta === null) { this._gap = c.gp - (c.v - c.vlp) * dt; this._vl = c.vlp; this._who = c.who; } else this.lead(c, look);
    c.gp = this._gap; c.vlp = this._vl;
    // stallo: due auto (o un giro di auto) che si aspettano a vicenda. Passa per prima quella col numero più basso
    if (this._who && this._who.npc && this._gap < 4) {
      let q = this._who, low = c.id, loop = false;
      for (let k = 0; k < 8 && q && q.npc && (q === this._who || q.v < 0.5); k++) { if (q === c) { loop = true; break; } if (q.id < low) low = q.id; q = q.who; }
      if (loop && (c.nodo = (c.nodo || 0) + dt) > 1.2) {   // passa quello col numero più basso, guardando al centimetro; gli altri si fanno indietro. Se non basta, si fa indietro lui
        if (low === c.id && c.skip !== this._who) { c.skip = this._who; c.skipT = 3; this.lead(c, look); }
        if (!(c.back > 0) && !(c.vuoi > 0) && c.nodo > (low === c.id ? 6 : 1.2)) { c.volte++; c.back = 2.5 + (c.volte % 3); c.nodo = low === c.id ? 0 : -1.5; }
      }
    } else c.nodo = 0;
    const gap = this._gap, vl = this._vl, who = this._who; c.who = who;
    // ostacolo fermo (un veicolo lasciato lì, il giocatore fermo, un'auto appena urtata): aspetto, suono, poi lo aggiro se c'è spazio
    const hwA = A0.hw, asse = net.asse(A0, T0 ? A0.c0 : c.s), toll = A0.toll !== null && net.tollW(A0, c.x, c.z) > 0;   // in arrivo a un casello: in fila nella propria corsia, senza sorpassi
    const rightMax = Math.min(toll ? 0.5 : 99, Math.max(0, hwA - c.W / 2 + 0.45 - asse)), leftMax = Math.max(toll ? -0.5 : -99, Math.min(0, -(hwA - c.W / 2 - 0.1) - asse));
    if (toll && c.ovB) { c.ovB = null; c.ovLat = 0; }
    c.red = red; let fila = false; if (who !== null && who.bici && who.v < 0.5) for (let q = who, k = 0; q && k < 6 && !fila; k++, q = q.who) fila = q.red === true;   // è ferma al rosso: si aspetta dietro
    const pass = who !== null && who.bici && !c.bici && gap < 9 && c.v < who.v + 1 && !fila;   // dietro a una bicicletta: la si sorpassa appena c'è posto
    let still = (who !== null && gap < 8 && who.v < 0.6 && who.v > -0.2 && (!who.npc || who.park || who.free || who.fled || (pan && !who.man) || (who.fear && who.fear.st === 'fermo'))) || pass;
    const fisso = who !== null && !pass && !who.walker && who.v < 0.6 && who.v > -0.2 && (!who.npc || who.park || who.free || who.fled) && !(who === P && this.rosso(P));   // qualcosa che non si muoverà: ci si ferma lontano quanto basta per sterzare
    if (still && who === P && c.block < 0.1 && !fisso) still = false;   // il giocatore è in coda come tutti: si aspetta
    if (still && (c.v < 0.8 || pass)) c.block += pan ? dt * 2.5 : dt; else if (!still) c.block = Math.max(0, c.block - dt * 2);
    c.ovT -= dt;
    // chi mi sta davanti deve arretrare per girare attorno a qualcosa e non ha posto: arretro io, e così via lungo la fila (gt60)
    if (c.vuoi > 0) c.vuoi -= dt; if (who && who.npc && who.vuoi > 0 && gap < 4.5 && c.v < 0.4 && !c.dest && !c.call && (c.x - who.x) * who.hx + (c.z - who.z) * who.hz < 0) { const d = Math.min(4.5, who.vuoiD - Math.max(0.2, gap - 1)); if (d > 0.5) { c.vuoi = Math.max(c.vuoi, who.vuoi - 0.1); c.vuoiD = d; if (!(c.back > 0)) c.back = d; } }   // solo i metri che servono: la colonna non arretra tutta
    if (still && !who.npc && !who.corpse && c.block > (who.walker ? 2.4 : 4.5) && c.honk <= 0 && !(who.walker && this.t - (who.suona || -99) < 22)) { who.suona = this.t; this.honk(c); c.honk = 14 + Math.random() * 14; }
    // chi ciondola in mezzo alla strada (gt72): si aspetta, un colpetto di clacson, poi gli si passa accanto larghi e a passo d'uomo; chi segue ha già visto e aspetta meno
    const uomo = still && !!who.walker && !pan; if (uomo && c.block > 3.2) who.lento = this.t;
    // un ostacolo che non se ne andrà (gt72, js/colonna.js): il primo lo guarda un momento, chi segue lo sa già e si allarga da lontano
    let turno = 0; if (this.fissi.length) {
      const l = this.lascia(c); if (l < stopD) stopD = l;
      if (!c.ovB && !toll && !c.bici && c.ovT <= 0 && (this.nf + c.id) % 3 === 0) {
        const b = this.davanti(c, 42); c.ovQ = 0; if (b) {
          const S = b.str && this.t - b.str.t < 60 && (b.x - b.str.x) ** 2 + (b.z - b.str.z) ** 2 < 0.25 ? b.str : (b.str = { x: b.x, z: b.z, noto: false, val: 0, turno: -1, tt: -99, su: -9, giu: -9, cs: -9, cg: -9, att: -9, al: 1, lato: -1, due: false, t: 0, pas: -99, bd: 0, bs: 0 }); S.t = this.t;
          if (!S.noto && who === b && c.v < 3.5 && gap < 13 && (S.val += dt * 3) > (pan ? 0.2 : 0.9 + 0.5 * (1 - c.ind))) S.noto = true;
          if (S.noto) c.ovQ = this.giro(c, b, A0, asse, leftMax, rightMax);
        }
      }
      turno = c.ovB ? 0 : c.ovQ || 0; if (turno === 1) { const b = this.davanti(c, 42), l = b && b.str ? this.riga(c, b) : 1e9; if (l < stopD) stopD = l; }
    }
    if (c.ovB && c.ovB.walker && !pan) v0 = Math.min(v0, 2.6);
    if (c.ovB && c.ovG) v0 = Math.min(v0, this.segue(c, A0, fr2)); if (!c.ovB) { c.ovG = false; c.ovD = 0; } if (c.strR !== null && !c.ovB) this.torna(c);
    if (still && turno !== 1 && c.block > (uomo ? this.t - (who.lento || -99) < 5 ? 1.4 : 3.5 : 1.6) && !toll && !c.ovB && c.ovT <= 0) {
      c.ovT = pan ? 0.4 : 1;
      // il passaggio più vicino alla mia linea che sia libero lungo il percorso vero (curve comprese); dal lato dove l'ostacolo sporge meno
      const first = (who.z - c.z) * c.hx - (who.x - c.x) * c.hz > 0 ? -1 : 1;
      // se proprio non si passa: dopo un po' con due ruote sul bordo, poi anche sul marciapiede, se non ci sono muri o pali
      const at = fisso ? c.block * 1.7 : c.block, edge = at > 17 ? 3.8 : at > 11 ? 2.4 : at > 6 ? 0.9 : 0;   // in fondo in fondo si passa sul marciapiede, se è libero (gt60)
      find: for (let k = 1; k <= (edge > 3 ? 14 : 9); k++) for (let e = 0; e < 2; e++) {
        const lat = c.lat + (e ? -first : first) * k * 0.45; if ((lat < leftMax - edge || lat > rightMax + edge) && (lat < leftMax - 4 || lat > rightMax + 4 || !this.asfalto(c, lat, c.L / 2, c.L / 2 + gap + (who.L || 1) + 2))) continue;
        const wrong = !A0.ow && asse + lat - c.W / 2 < 0;   // invado l'altra corsia: solo se non arriva nessuno
        if (this.free(c, lat, c.L / 2 + Math.min(1.2, gap * 0.5), c.L / 2 + gap + (who.L || 1) + 3, wrong ? (pan ? 32 : Math.max(60, c.L / 2 + gap + this.contro(A0, gap + 4))) : 0, lat < leftMax - 0.05 || lat > rightMax + 0.05)) {
          c.ovB = who; c.ovLat = lat; c.ovS = 0; const S = who.str; if (S && S.hx !== undefined && edge > 0) { const la = c.hx * S.hx + c.hz * S.hz > 0 ? 1 : -1; S.bd = Math.max(S.bd, la > 0 ? lat - rightMax : leftMax - lat); S.bs = Math.max(S.bs, la > 0 ? leftMax - lat : lat - rightMax); }   // è salito col bordo: chi segue fa come lui
          if (S && S.hl !== undefined && this.fissi.indexOf(who) >= 0) { c.ovG = c.ovI = true; c.ovW = wrong; c.ovA = c.hx * who.str.hx + c.hz * who.str.hz > 0 ? 1 : -1; }
          break find;
        }
      }
    }
    // troppo sotto per sterzare: prima un po' di retromarcia. Finché dietro non c'è posto lo si chiede (vuoi) e non ci si infila di più
    if (c.ovB && who === c.ovB && c.v < 0.3 && !(c.back > 0)) {
      const q = Math.abs(c.ovLat - c.lat), serve = this.esse(c, q) - 0.2;
      if (c.rv >= 4 && (c.rvt = (c.rvt || 0) + dt) > 4) { c.rv = 2; c.rvt = 0; }   // (gt72) non ci si arrende: dopo un po' si riprova a fare spazio
      if (gap < serve - 0.4 && (c.rv || 0) < 4) { if ((c.rt = (c.rt || 0) - dt) <= 0) { c.rt = 0.6; c.back = Math.min(6, serve - gap + 0.3); } if (c.vuoi > 0) c.ovS = Math.min(c.ovS, 2); stopD = 0; }
    }
    if (c.vuoi > 0 && !c.ovB) stopD = Math.min(stopD, 0.1);
    if (c.ovB && c.v < 0.3 && who === c.ovB) { if ((c.ovS += dt) > (uomo ? 1.4 : 4)) { c.ovB = null; c.ovT = 0.5; } } else c.ovS = 0;   // il passaggio scelto non basta: ne cerco un altro
    if (c.ovB) {
      const b = c.ovB, rel = (b.x - c.x) * c.hx + (b.z - c.z) * c.hz;
      if (rel < -(c.L / 2 + b.L / 2 + 0.8) || rel > 45 || (b.v > 2.5 && !b.bici) || b.dead || b.fly || this.bod.indexOf(b) < 0) { c.ovB = null; c.ovLat = 0; c.rv = 0; }
    } else if (A0.ml && !T0) {   // due corsie nello stesso senso: si supera a sinistra chi va piano e poi si rientra
      c.lc -= dt;
      const toEnd = A0.L - A0.c1 - c.s, nearJ = toEnd < 45 && net.nodes[A0.b].junc;   // prima di un incrocio si torna a destra
      if (nearJ) c.ovLat = 0;
      else if (c.ovLat === 0) { if (c.lc <= 0 && who && who.npc && gap < 14 + c.v * 1.1 && c.v > 4.5 && toEnd > 75 && vl < A0.vmax * c.vf - 1.6 - 1.4 * (1 - c.ind)) { c.lc = 1; if (this.free(c, A0.sor - asse, -10 - c.v * 0.5, 20 + c.v)) { c.ovLat = A0.sor - asse; c.lc = 4; } } }
      else if (c.lc <= 0) { c.lc = 1; if (this.free(c, 0, -10, 32)) c.ovLat = 0; }
    } else if (c.ovLat !== 0 && !T0) c.ovLat = 0;

    // --- acceleratore e freno (modello a distanza di sicurezza). Dietro a qualcosa che non si muoverà ci si ferma più indietro: per girarci attorno serve spazio
    const entra = !pan && !c.call && T0 !== null && T0.n.junc && !T0.n.sig && T0.A.yt > 0, Am = c.acc * (pan ? 1.5 : entra ? 0.72 : 1);   // (gt101) entrando da un cartello si dà gas piano, finché non si è in corsia
    let a = c.v < v0 ? Am * (1 - (c.v / Math.max(v0, 0.5)) ** 4) : Math.max(-4.5, (v0 - c.v) / 0.5);
    if (who) { const ss = (who === c.ovB ? 0.6 : fisso ? this.stacco(c, who) : c.s0) + Math.max(0, c.v * (pan ? 0.7 : c.th) + c.v * (c.v - vl) / (2 * Math.sqrt(Am * 2.4))); let ai = a - Am * (ss / Math.max(gap, 0.05)) ** 2;
      // (gt72) si frena quanto serve per non arrivargli addosso, non di più: chi s'infila davanti o rallenta non fa inchiodare tutta la fila
      const al = who.npc ? clamp(who.ap || 0, -6, 1) : 0, dv = c.v - vl, g = Math.max(gap - 0.4, 0.25), ac = al < 0 && vl * dv <= -2 * g * al ? c.v * c.v * al / (vl * vl - 2 * g * al) : al - (dv > 0 ? dv * dv / (2 * g) : 0); if (ai < ac) ai = ac + 1.2 * Math.tanh((ai - ac) / 1.2); a = Math.min(a, ai); }
    if (stopD < 1e8) { const af = c.v * c.v / (1.5 * Math.max(0.05, stopD - 0.12)); if (af > c.fre * 0.9 || stopD < 1 || c.fer && af > c.fre * 0.45) { a = Math.min(a, stopD < 0.2 ? -3 : -af); c.fer = true; } else { c.fer = false; a = Math.min(a, Am * 0.6); } } else c.fer = false;   // ci si ferma mollando il freno negli ultimi metri: decelerazione che cala con la radice della velocità
    if (hard) a = Math.min(a, -7.5);
    if (noBrake) a = Math.max(a, 0.6);
    if (c.stun > 0) { c.stun -= dt; a = -6; }
    if (c.dying && (!who || gap > 6)) a = -2.6;   // nessuno più ai pedali: si spegne piano
    a = clamp(a, -8.5, Am);
    // il piede è dolce (gt60): si comincia a frenare e ad accelerare per gradi, a meno che non ci sia da inchiodare davvero
    const urge = hard || (who && gap < 2 + c.v * c.v / 11) || stopD < c.v * c.v / 11; if (!urge) a = clamp(a, c.ap - 5 * dt, c.ap + (c.ap < -0.05 ? 6 : pan ? 9 : c.ju) * dt);
    if (c.reaT < 0) { if (this.t + c.reaT > 0.8 || c.v > 0.05 && a > 0) c.reaT = 0; } else if (c.v > 0.05 || a <= 0) c.reaT = 0; else if (!pan && (c.reaT += dt) < c.rea && c.idle > 0.6) a = 0;   // fermo: un attimo prima di ripartire
    if (c.v <= 0 && a < 0) a = 0; c.ap = a;
    if (!c.two && !c.bici) c.tuf += (c.v > 0.05 ? clamp(-a * c.kt, -0.018, 0.038) - c.tuf : -c.tuf) * Math.min(1, dt * 6);   // il muso si abbassa in frenata, si alza partendo; quanto, lo dicono le sue molle (gt72, js/molle.js)
    c.v = Math.max(c.v < 0 ? c.v : 0, c.v + a * dt);
    if (a < -0.7 || c.v < 0.15) { c.brk = 1; c.bt = 0.25; } else if ((c.bt -= dt) <= 0) c.brk = 0;
    // attese: alla linea, in coda, incastrati
    const lui = c.idle > 7 && c.idle < 60 && this.intorno(c); c.tol = lui || c.idle > 20 ? Math.max(c.tol, lui ? Math.min(c.two ? 0.6 : 0.35, (c.idle - 7) * 0.08) : 0, Math.min(1.2, (c.idle - 20) * 0.03)) : Math.max(0, c.tol - 0.06 * dt);   // incastrate da più di 20 s (7 attorno a un ostacolo) senza che nessuna riesca a farsi indietro: ci si struscia, un palmo alla volta, piuttosto che restare lì per sempre
    if (c.v < 0.3) { if (!red) { c.idle += dt; if (stopD < 3) { c.wait += dt; c.fuori += dt; } } } else if (c.v > 1.5) { c.idle = 0; c.wait = 0; c.fuori = 0; if (c.v > 5) { c.volte = 0; c.rv = 0; c.evita = null; } }
    if (c.v < 0.3 && who && who.npc && who.v < 0.3 && gap < 3 && who.hx * c.hx + who.hz * c.hz < 0.6) { c.jam += dt; if (c.jam > 1 + (c.id % 3) * 0.5) { c.ghost = 3; c.jam = 0; } } else c.jam = 0;
    if (c.ghost > 0) c.ghost -= dt; if (c.honk > 0) c.honk -= dt; if (c.bump > 0) c.bump -= dt;

    // --- spostamento laterale: accostare, schivare, aggirare
    // (per accostare si usa anche il bordo; per schivare, in emergenza, si sale un poco sul marciapiede)
    let latT = c.ovLat || (c.bici ? clamp(rightMax - 0.3, 0, T0 ? 0.9 : 1.6) : 0), room = rightMax; if (pull) { room = rightMax + 0.25; latT = Math.max(latT, room); }
    if (!c.ovB && (c.v > 0.5 || c.cede) && !toll) { const l = this.largo(c); if (l > latT) { latT = l; room = Math.max(room, l); } }   // le bici tengono la destra
    if (!T0 && !c.ovB && !toll && !(A0.f & RB) && c.s > A0.L - A0.c1 - 32) { net.linea(A0); if (A0.ld > 0) latT = Math.max(latT, Math.min(A0.ld, rightMax * 0.9)); }   // si va ad aspettare dove chi svolta passa stretto: tutti a destra già arrivando (gt72)
    if (c.dodge > 0) { c.dodge -= dt; latT = c.dodgeLat; room = rightMax + 0.7; }
    if (c.dying) { latT = c.lat + (c.veer || 0) * 3; room = rightMax + 0.5; }   // chi guidava è morto: scarta di lato mentre si ferma
    let mr0 = 9; if (!c.ovB && !T0) {   // quanto posto c'è a destra, qui e poco più avanti: né a filo dei muri né addosso a un'auto in sosta che sporge
      const mr = Math.min(this.margine(A0, c.s, c.W), this.margine(A0, c.s + 3 + c.v * 0.6, c.W), this.margine(A0, c.s + 5 + c.v * 1.2, c.W)); mr0 = mr; if (latT > 0.1) latT = Math.min(latT, Math.max(0, mr)); if (mr < 0.12 && !toll) latT = Math.min(latT, Math.max(mr - 0.15, leftMax - 0.4));
    }
    const fuori = !c.ovB && (c.lat > rightMax + 0.8 || c.lat < leftMax - 0.8 && !A0.ml); if (fuori) c.v = Math.min(c.v, Math.max(4.5, c.v - 5 * dt));   // passato l'ostacolo dal bordo: si rientra subito, e piano
    c.posto = clamp(mr0, 0, Math.max(0, rightMax)); c.latT = latT = c.ovB ? latT : clamp(latT, leftMax - 0.4, Math.max(room, 0));
    if (c.L > 6.5 && !c.ovB && !toll) latT = clamp(latT + this.allarga(c), Math.max(leftMax - 0.4, c.lg > 0 ? 0 : -9), Math.max(room, 0) + 0.3);
    const umano = c.ovB || c.dodge > 0 || toll || c.v < 3 ? 0 : clamp(c.mio + Math.sin(this.t * 0.45 + c.mif) * c.mia, A0.ow ? leftMax : Math.min(0, c.W / 2 + 0.05 - asse), Math.max(rightMax - 0.6, 0));   // nessuno tiene la riga al centimetro
    if (c.ovD > 0 && c.ovB) latT = 0;   // l'ostacolo è ancora lontano
    const largo = c.ovB && c.ovG && c.v > 4; this.piano(c, latT + umano, c.dodge > 0 ? 6 : largo ? 1.7 : c.ovB || c.rientro || c.v < 4 ? 2.4 : c.strR !== null ? 1.7 : pan || fuori || c.lg > 0 ? 1.6 : 0.75, largo ? 0.45 : c.ovB ? 0.9 : c.dodge > 0 || c.rientro ? 0.6 : c.strR !== null ? 0.45 : c.dying ? 0.1 : c.v < 8 ? 0.3 : 0.2, dt);
    this.muovi(c, dt);
  }

  // ---- ogni fotogramma. X: { horn, siren, L, W, m, view: {x, z, dx, dz} }
  update(dt, car, active = true, walker = null, X = null) {
    if (dt <= 0 || !this.net) return;
    this.dt = this.ds = dt; this.t += dt; this.nf++; this.events.length = 0; if (this.honkT > 0) this.honkT -= dt;
    this.lightsUpdate();
    const net = this.net, P = this.P, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    P.active = active; P.driving = active && !walker; P.walker = walker; P.car = car;
    if (walker) { P.x = walker.x; P.y = walker.y; P.z = walker.z; P.hx = Math.sin(walker.a); P.hz = Math.cos(walker.a); P.vx = P.vz = P.sp = P.v = 0; P.offs = this._w0 || (this._w0 = [0]); P.r = 0.38; P.L = 0.7; P.W = 0.7; }
    else {
      P.vx0 = this.pvx1 || 0; P.vz0 = this.pvz1 || 0;
      P.x = car.x; P.y = car.y; P.z = car.z; P.hx = fx; P.hz = fz; P.vx = fx * car.u + fz * car.v; P.vz = fz * car.u - fx * car.v; P.sp = Math.hypot(P.vx, P.vz); P.v = car.u;
      if (P.cc !== car.circles) { P.cc = car.circles; P.offs = car.circles.map((q) => q[0]); P.r = car.circles[0][1]; }
      P.L = (X && X.L) || 4.3; P.W = (X && X.W) || 1.8;
    }
    P.m = (X && X.m) || 1300; P.horn = !!(X && X.horn) && !walker; P.siren = !!(X && X.siren) && !walker;
    if (X && X.view) this.view = X.view; else { this.view.x = P.x - P.hx * 6; this.view.z = P.z - P.hz * 6; this.view.dx = P.hx; this.view.dz = P.hz; }
    if (this.lx !== undefined && Math.hypot(P.x - this.lx, P.z - this.lz) > 150) { for (const c of this.cars) c.dead = true; this.filled = false; this.nearT = 0; }   // teletrasporto
    this.lx = P.x; this.lz = P.z;

    // registri: chi sta su ogni tratto e dentro ogni incrocio
    for (const A of this.tA) A.cars.length = 0; for (const n of this.tN) n.inside.length = n.book.length = 0; this.tA.length = 0; this.tN.length = 0;
    const bod = this.bod; bod.length = 0; this.calls.length = 0;
    for (const c of this.cars) {
      if (c.dead || c.fly) continue;
      if (!c.free) { if (c.turn) { c.turn.n.inside.push(c); this.tN.push(c.turn.n); } else { c.route[0].cars.push(c); this.tA.push(c.route[0]); } for (const T of c.res) { T.n.book.push(c, T); this.tN.push(T.n); } }
      bod.push(c); if (c.call) this.calls.push(c);
    }
    // corpi che non sono traffico: il giocatore (in auto o a piedi), la sua auto ferma, i veicoli lasciati in giro
    if (active) {
      bod.push(P);
      if (walker) { const b = this._pc || (this._pc = { v: 0, stat: true }); b.v = X && X.sola ? car.u : 0; b.stat = !(X && X.sola); b.x = car.x; b.y = car.y; b.z = car.z; b.hx = fx; b.hz = fz; b.L = (X && X.L) || 4.3; b.W = (X && X.W) || 1.8; b.r = b.W / 2; b.offs = car.circles.map((q) => q[0]); bod.push(b); }
    }
    for (let k = 0, n = this.obst.length, m = n + this.obst2.length; k < m; k++) { const q = k < n ? this.obst[k] : this.obst2[k - n];
      let b = q._tb; if (!b) { const e = q.L / 2 - q.W / 2; b = q._tb = { v: 0, L: q.L, W: q.W, r: q.W / 2, offs: [e, 0, -e], stat: true }; }
      b.x = q.x; b.y = q.y; b.z = q.z; b.hx = Math.sin(q.yaw); b.hz = Math.cos(q.yaw);   // può essere stato spinto
      bod.push(b);
    }
    // quelli che non se ne andranno da soli: veicoli lasciati, relitti, il giocatore piantato lì da un po' (js/manovre.js, sbarrata)
    P.fermoT = P.driving && P.sp < 0.4 ? (P.fermoT || 0) + dt : 0; const fissi = this.fissi; fissi.length = 0;
    for (const b of bod) if (b.npc ? (b.rib ? b.rib.fermo : (b.free && b.stall || b.fled) && Math.abs(b.v) < 0.3) : b !== P ? true : P.fermoT > 4 && !this.rosso(P)) fissi.push(b); if (fissi.length) this.turni();
    for (const b of this.pedBod) bod.push(b);

    // quante auto: in proporzione alle strade vicine; nuove auto solo lontano e fuori vista
    if (active) {
      this.nearT -= dt; if (this.nearT <= 0) { this.nearT = 1; this.scan(); }
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = 0.2; let n = 0; for (const c of this.cars) if (this.conta(c)) n++;
        const first = !this.filled && this.near.length > 0;   // all'inizio (o dopo un teletrasporto) le strade sono già popolate
        for (let k = 0; k < (first ? this.want * 3 : 2) && n < this.want && this.cars.length < CAP - 2; k++) if (this.spawn(first)) { n++; bod.push(this.cars[this.cars.length - 1]); }
        if (first) this.filled = true;
      }
    }

    for (const c of this.cars) {
      if (c.dead) continue;
      const pv = c.prev || (c.prev = {}); pv.x = c.x; pv.z = c.z; pv.yaw = c.yaw;
      if (c.fly) {   // in volo dopo l'urto
        const F = c.fly; F.t += dt; F.vel.y -= 9.8 * dt;
        c.x += F.vel.x * dt; c.y += F.vel.y * dt; c.z += F.vel.z * dt;
        const g = this.world.surfaceAt(c.x, c.z, c.y + 1);
        if (c.y < g) { c.y = g; if (F.vel.y < -2) F.vel.y *= -0.3; else F.vel.y = 0; F.vel.x *= 0.55; F.vel.z *= 0.55; F.w.multiplyScalar(0.5); }
        const ang = F.w.length(); if (ang > 1e-3) { this._q.setFromAxisAngle(this._p.copy(F.w).divideScalar(ang), ang * dt); F.q.premultiply(this._q); }
        if (!F.still && c.y <= g + 0.01 && F.vel.lengthSq() < 0.5 && F.t > 0.6) {
          F.still = true; F.w.set(0, 0, 0); F.vel.set(0, 0, 0); this._p.set(0, 1, 0).applyQuaternion(F.q); c.flip = this._p.y < 0.35;   // ferma: se è sottosopra prende fuoco
          if (!c.flip) {   // ricaduta sulle ruote: torna un corpo solido, fermo (un relitto o un'auto abbandonata)
            this._p.set(0, 0, 1).applyQuaternion(F.q); c.yaw = Math.atan2(this._p.x, this._p.z); c.pitch = 0; c.fly = null;
            c.free = true; c.stall = true; c.vx = c.vz = c.w = 0; c.hx = Math.sin(c.yaw); c.hz = Math.cos(c.yaw); c.v = 0; c.stillT = 0;
            if (c.own) c.own.group.rotation.set(0, c.yaw, 0);
          }
        }
        if (!c.burn && !c.keep && ((F.t > 9 && !this.inView(c.x, c.z, 140)) || F.t > 40)) c.dead = true;
        continue;
      }
      const d0 = Math.hypot(c.x - P.x, c.z - P.z);
      if (c.keepT > 0 && (c.keepT -= dt) <= 0) c.keep = false;
      // lontano sparisce, mai sotto gli occhi: chi corre se le lascia dietro prima, e davanti le tiene finché la vista arriva
      const visto = this.inView(c.x, c.z, 330);
      if (d0 > (visto ? 335 : R_DROP - (P.sp > 14 ? 60 : 0)) + (visto ? this.avanti || 0 : 0) && !c.keep) { c.dead = true; continue; }
      if (!c.keep && !visto && ((c.idle > 25 && d0 > 60) || (c.idle > 70 && d0 > 22))) { c.dead = true; continue; }   // rimasta bloccata: ultima risorsa, sparisce quando nessuno guarda
      if (c.fled && c.fearAt && !c.keep && !c.burn && (c.lasc = (c.lasc || 0) + dt) > 25 && !visto && d0 > 25) { c.dead = true; continue; }   // lasciata da chi è scappato: prima o poi qualcuno la porta via, senza farsi vedere (gt60)
      if (c.free) { this.freeStep(c, dt); continue; }
      if (c.park) { c.v = 0; c.brk = 0; continue; }   // fermo al lavoro (js/rescue.js)
      if (c.man) { this.manovra(c, dt); continue; }
      // lontano e fuori vista si guida un fotogramma sì e uno no (gt60): metà del lavoro, nessuno se ne accorge
      let ddt = dt; if (d0 > 110 && !visto && !c.call && !c.dest) { c.sal = (c.sal || 0) + dt; if ((this.nf + c.id) & 1) continue; ddt = Math.min(0.12, c.sal); } c.sal = 0;
      this.step(c, ddt);
      if (c.dest && !c.turn && c.route[0] === c.dest.A && c.v < 0.4 && (Math.abs(c.s - c.dest.s) < 3 || (c.idle > 3 && c.s > c.dest.s - 12))) { c.park = true; c.call = false; c.beacon = true; c.v = 0; c.brk = 0; }   // arrivato
      else if (c.dest && (c.rpT = (c.rpT || 0) - dt) <= 0) { c.rpT = 1.5; const k = c.route.indexOf(c.dest.A); if (k < 0 || (k === 0 && (c.turn || c.s > c.dest.s + 3))) c.lost = !this.reroute(c); }
    }
    // urti fra veicoli: corpi rigidi
    if (P.driving || (X && X.sola)) this.collidePlayer(car); else if (P.active) this._own = car; else this._own = null;
    this.collideFree(P.driving ? null : this._own);

    this.pvx1 = P.driving ? P.vx : 0; this.pvz1 = P.driving ? P.vz : 0;
    // pulizia
    let dead = false; for (const c of this.cars) if (c.dead) { this.shapes[c.k].free.push(c.slot); dead = true; togli(c); if (c.own && !c.keepOwn) this.unpromote(c); }
    if (dead) this.cars = this.cars.filter((c) => !c.dead);
    // ingombri solidi per l'auto del giocatore: le auto vicine
    const dyn = this.world.dynT; let nd = 0;
    this.sirenNear = null;
    for (const c of this.cars) {
      if (c.fly) continue;
      const d = Math.hypot(c.x - car.x, c.z - car.z);
      if (c.call && !c.zitta) { const ds = Math.hypot(c.x - P.x, c.z - P.z); if (!this.sirenNear || ds < this.sirenNear.d) this.sirenNear = { d: ds, kind: VEHICLES[c.k].siren }; }   // da chi ascolta (gt60): a piedi non dall'auto lasciata lontano
      if (d > 26) continue;
      const sx = Math.sin(c.yaw), sz = Math.cos(c.yaw);
      for (const q of c.offs) { let b = this.pool[nd]; if (!b) b = this.pool[nd] = { c: [0, 0, 0], y0: 0, y1: 0, veh: true }; b.c[0] = c.x + sx * q; b.c[1] = c.z + sz * q; b.c[2] = c.r; b.o = c; b.y0 = c.y; b.y1 = c.y + 1.6; dyn[nd++] = b; }
    }
    dyn.length = nd;
    // matrici e luci
    const U = this.mat.userData.u.uLamp.value, night = DN.lamps; U.z = (this.t * 2.2) % 1 + 0.001; U.x = 2.4 * night; U.y = 0.3 + 0.8 * night;
    // di sera: la macchia dei fari sulla strada davanti a ogni auto
    const B = this.beams || (this.beams = this.makeBeams()); let nb = 0; this.maN++;
    for (const sh of this.made) { for (const m of sh.meshes) m.m.count = 0; sh.x0 = sh.y0 = sh.z0 = 1e9; sh.x1 = sh.y1 = sh.z1 = -1e9; }
    for (const c of this.cars) {
      rotola(c, VEHICLES[c.k], this.shapes[c.k].giro, this.dt);
      if (c.two && !c.fly) {   // scooter e moto si piegano in curva; a terra se sono cadute
        let yr = c.yaw - (c.prev ? c.prev.yaw : c.yaw); yr = Math.atan2(Math.sin(yr), Math.cos(yr)) / Math.max(1e-3, this.dt);
        const want = c.fallen ? c.fallen : clamp(-Math.atan(c.v * yr / 9.81), -0.7, 0.7) + (c.foot || 0);   // foot: ciclista fermo col piede a terra
        c.roll = (c.roll || 0) + (want - (c.roll || 0)) * Math.min(1, this.dt * (c.fallen ? 9 : 5));
        c.fy = c.fallen ? 0.12 * Math.abs(c.roll) / 1.45 : 0;
      }
      if (c.tuf !== 0 && (c.free || c.man !== null || c.park)) c.tuf = Math.abs(c.tuf) < 1e-4 ? 0 : c.tuf * Math.max(0, 1 - 6 * this.dt);   // non guida più: la scocca torna in piano
      if (c.rib) this._q.copy(c.rib.quat); else if (c.fly) this._q.copy(c.fly.q); else { this._e.set(-c.pitch + c.tuf, c.yaw, c.roll || 0); this._q.setFromEuler(this._e); }
      if (c.rib) this._p.copy(c.rib.pos); else this._p.set(c.x, c.y + (c.fy || 0), c.z); this._m.compose(this._p, this._q, this._s);
      if (c.own) {   // ammaccata: ha il suo modello, l'istanza resta vuota
        const G = c.own.group; G.position.copy(this._p); G.quaternion.copy(this._q); posaRuote(c.own, c.ra, c.st);
        const u = c.own.u.uLamp.value, lit = !c.fly && !c.burn; u.x = lit ? 2.4 * night : 0; u.y = lit ? (c.brk ? 2.6 : 0.3 + 0.8 * night) : 0; u.z = (c.call || c.beacon) && lit ? (this.t * 2.2) % 1 + 0.001 : 0;
        this._m.makeScale(0, 0, 0);
      }
      const sh = this.shapes[c.k]; if (!c.own) { if (c.x < sh.x0) sh.x0 = c.x; if (c.x > sh.x1) sh.x1 = c.x; if (c.y < sh.y0) sh.y0 = c.y; if (c.y > sh.y1) sh.y1 = c.y; if (c.z < sh.z0) sh.z0 = c.z; if (c.z > sh.z1) sh.z1 = c.z; }
      sh.usati[c.slot] = 1; for (const m of sh.meshes) { m.m.setMatrixAt(c.slot, this._m); m.m.count = Math.max(m.m.count, c.slot + 1); const a = m.lamp.array, i = c.slot * 3; a[i] = (c.fly ? 0 : c.brk) + ((c.call || c.beacon) && !c.fly ? 2 : 0); a[i + 1] = c.ra; a[i + 2] = c.two ? c.st * 0.5 : c.st; }
      if (night > 0.01 && nb < CAP) nb += this.macchia(c, B, nb);
    }
    B.count = nb; B.visible = nb > 0; if (nb) B.instanceMatrix.needsUpdate = B.instanceColor.needsUpdate = true;
    for (const sh of this.made) {
      for (const slot of sh.free) if (sh.usati[slot]) { sh.usati[slot] = 0; for (const m of sh.meshes) m.m.setMatrixAt(slot, this._m.makeScale(0, 0, 0)); }   // posti liberi in mezzo: invisibili (scritti una volta sola)
      // (gt67) la sfera attorno alle sue auto: i tipi che stanno tutti alle spalle, o fuori dalla portata dell'ombra, non si disegnano. E si manda solo quello che c'è
      const dx = sh.x1 - sh.x0, dy = sh.y1 - sh.y0, dz = sh.z1 - sh.z0;
      for (const m of sh.meshes) {
        const M = m.m, n = M.count; M.visible = n > 0 && dx >= 0; if (!M.visible) continue; M.boundingSphere.center.set(sh.x0 + dx / 2, sh.y0 + dy / 2 + sh.L * 0.25, sh.z0 + dz / 2); M.boundingSphere.radius = Math.sqrt(dx * dx + dy * dy + dz * dz) / 2 + sh.L * 0.9 + 2;
        manda(M.instanceMatrix, n); manda(m.lamp, n);
      }
      if (sh.om) { sh.om.count = sh.meshes[0].m.count; sh.om.visible = sh.meshes[0].m.visible; }
    }
  }

  // (gt98) i fari accesi visti da davanti (js/fanali.js)
  fanali(F, night) {
    if (night > 0.5) for (const c of this.cars) {
      if (c.dead || c.burn || c.wreck || c.fly) continue; if (c.rib) this._q.copy(c.rib.quat); else this._q.setFromEuler(this._e.set(-c.pitch + (c.tuf || 0), c.yaw, c.roll || 0));
      F.metti(this.shapes[c.k].meshes[0].m.geometry, c.rib ? c.rib.pos : this._p.set(c.x, c.y + (c.fy || 0), c.z), this._q, night, c.abb || 0, c.own && c.own.dmg ? c.own.dmg.fariR : null);
    }
  }

  // (gt71 foto) a traffico fermo è cambiata l'ora: fari e macchie sull'asfalto. Al primo fotogramma di gioco li rifà update
  luci(night) {
    const U = this.mat.userData.u.uLamp.value, B = this.beams; U.x = 2.4 * night; U.y = 0.3 + 0.8 * night; if (!B) return; let nb = 0; this.maN++;
    for (const c of this.cars) {
      if (c.own) { const u = c.own.u.uLamp.value, lit = !c.fly && !c.burn; u.x = lit ? 2.4 * night : 0; u.y = lit ? (c.brk ? 2.6 : 0.3 + 0.8 * night) : 0; }
      if (night > 0.01 && nb < CAP) nb += this.macchia(c, B, nb);
    }
    B.count = nb; B.visible = nb > 0; B.instanceMatrix.needsUpdate = B.instanceColor.needsUpdate = true;
  }

  // un'auto ammaccata prende il suo modello (le istanze sono tutte uguali); al massimo 10 alla volta
  promote(c, force = false) {
    if (c.own || (this.owned >= 10 && !force)) return c.own;
    const D = driveModel(c.k, c.col); D.group.traverse((o) => { if (o.isMesh) o.castShadow = true; }); this.scene.add(D.group); c.own = D; this.owned++; vestiRuote(D); if (c.ra !== undefined) posaRuote(D, c.ra, c.st); return D;
  }
  unpromote(c) { const D = c.own; if (!D) return; this.scene.remove(D.group); freeCarMat(D.mat); if (D.dmg) D.dmg.dispose(); c.own = null; this.owned--; }
  // il giocatore se lo prende (rubato): il modello passa a lui così com'è (portiere, ammaccature), l'auto esce dal traffico
  adopt(c) { const D = c.own; if (D) { c.own = null; this.owned--; } c.dead = true; return D; }
  // spinta da un'esplosione o da un urto: l'auto vola e gira
  launch(c, vx, vy, vz, spin = 2) {
    const rnd = (a) => (Math.random() * 2 - 1) * a; if (!c.fly && !c.two) { this.freeze(c); if (scoppio(c, vx, vy, vz, spin * 3)) return; }   // (gt72) le auto col corpo rigido vero, le due ruote come prima
    if (c.fly) { c.fly.vel.set(c.fly.vel.x + vx, Math.max(c.fly.vel.y, 0) + vy, c.fly.vel.z + vz); c.fly.w.set(rnd(spin), rnd(spin * 0.6), rnd(spin)); c.fly.still = false; c.fly.t = 0; return; }
    c.fly = { vel: new THREE.Vector3(vx, vy, vz), w: new THREE.Vector3(rnd(spin), rnd(spin * 0.6), rnd(spin)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-c.pitch, c.yaw, 0, 'YXZ')), t: 0 };
    c.y += 0.15;
  }
  // (gt97) la luce a terra delle auto che non hanno un fascio vero (js/fari.js: ce l'hanno le più vicine). Era un disco chiaro sotto tutte, rigido come la scocca:
  // si vedeva tondo, sulle cunette entrava nell'asfalto e passava i muri. Ora ha la forma di un fascio, si posa sulla strada che ha davanti e si ferma al muro
  macchia(c, B, i) {
    if (c.fly || c.rib || c.burn || c.wreck) return 0; const k = 1 - (c.faF || 0), lib = c.faLi === undefined ? 99 : c.faLi - 1, lu = Math.min(1, lib / 18); if (k < 0.02 || lu < 0.25) { c.maY = undefined; return 0; }
    const sx = Math.sin(c.yaw), sz = Math.cos(c.yaw), x = c.x + sx * c.L * 0.5, z = c.z + sz * c.L * 0.5;
    if (c.maY === undefined || (this.maN + i) % 5 === 0) { const w = this.world, a = w.surfaceAt(x + sx * 3, z + sz * 3, c.y + 1.2), b = w.surfaceAt(x + sx * 11, z + sz * 11, c.y + 2.5), p = Math.max(-0.3, Math.min(0.3, (b - a) / 8)); if (c.maY === undefined) { c.maY = a - c.y; c.maP = p; } c.maYv = Math.max(-0.5, Math.min(0.5, a - c.y)); c.maPv = p; }
    const f = Math.min(1, this.dt * 6); c.maY += (c.maYv - c.maY) * f; c.maP += (c.maPv - c.maP) * f;
    this._e.set(-Math.atan(c.maP), c.yaw, 0); this._m.compose(this._p.set(x, c.y + c.maY - c.maP * 3, z), this._q.setFromEuler(this._e), this._s2.set(1, 1, lu)); B.setMatrixAt(i, this._m); B.setColorAt(i, this._c.setScalar(k * Math.min(1, (lu - 0.25) * 3))); return 1;
  }
  makeBeams() {
    const g = new THREE.PlaneGeometry(13, 24).rotateX(-Math.PI / 2).translate(0, 0.12, 12.3); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    const W = 32, H = 64, D = new Uint8Array(W * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {   // in basso il muso: parte stretto, si allarga, sfuma ovunque
      const a = 1 - (j + 0.5) / H, u = Math.abs((i + 0.5) / W * 2 - 1) / (0.28 + 0.7 * a), q = Math.max(0, 1 - u * u), l = q * q * Math.min(1, a / 0.16) * (1 - a) ** 1.3, o = (j * W + i) * 4; D[o] = D[o + 1] = D[o + 2] = Math.round(255 * Math.min(1, l * 1.25)); D[o + 3] = 255; }
    const tx = new THREE.DataTexture(D, W, H); tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true;
    const M = lightMaterial('#ffe8c8', 0.075); M.map = tx; M.polygonOffsetFactor = -4; M.polygonOffsetUnits = -40;
    const m = new THREE.InstancedMesh(g, M, CAP); m.setColorAt(0, this._c.setScalar(1)); m.count = 0; m.frustumCulled = m.matrixAutoUpdate = false; m.renderOrder = MACCHIE; this.scene.add(m); return m;
  }
  // toglie tutte le auto (traffico spento)
  clear() { for (const c of this.cars) { c.dead = true; togli(c); this.unpromote(c); this.shapes[c.k].free.push(c.slot); } this.cars = []; this.filled = false; this.world.dynT.length = 0; for (const sh of this.made) { for (const m of sh.meshes) { m.m.count = 0; m.m.visible = false; } if (sh.om) { sh.om.count = 0; sh.om.visible = false; } } if (this.beams) { this.beams.count = 0; this.beams.visible = false; } }
}
Object.assign(Net.prototype, CORSIE);   // corsie distese e svolte (js/corsie.js)
Object.assign(Traffic.prototype, GUIDATORE);   // sterzo, asse dietro, punto del percorso (js/guidatore.js)
Object.assign(Traffic.prototype, COLONNA);   // attorno a un ostacolo, in colonna (js/colonna.js)
Object.assign(Traffic.prototype, MANOVRE);   // manovre e paura (js/manovre.js)
