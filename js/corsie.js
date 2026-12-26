// Le traiettorie del traffico (gt72): dove deve passare il centro di un'auto, calcolato una volta sola per tratto e per svolta, la prima volta
// che serve. Metodi in più della classe Net (js/traffic.js li aggiunge al suo prototipo).
//  - corsia di un tratto: la rete dà una spezzata con gli spigoli e una corsia larga uguale da un capo all'altro. Qui la corsia si raccorda
//    con quella del tratto che la prosegue (chi arriva da un doppio senso in un senso unico non scarta di lato) e poi si distende come
//    un'asta elastica fra i bordi: la curvatura cresce e cala piano, senza spigoli e senza sbandare;
//  - svolta: una curva di quinto grado che parte con la direzione e la curvatura della corsia che lascia e arriva con quelle della corsia
//    che prende. Se il raggio viene stretto comincia un po' prima e finisce un po' dopo (p0, p1): si entra in rotonda piegando subito
//    a destra, se ne esce larghi.
// Chi guida le segue sterzando (js/guidatore.js). Misure lungo il tratto (s) come nella rete: precedenze, strisce e code restano dove sono.
const RB = 1, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), morbido = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const FUORI = 42, RAGGIO = 4.3;   // metri di strada guardati oltre i capi; raggio sotto il quale ci si allarga: verso la mezzeria, mai oltre il bordo
const _p = {}, _a = {}, _b = {};

// asta elastica: minimizza somma w·|p−q|² + g·|differenze seconde|² (sistema a cinque diagonali, risolto diretto). q sta in X, Z e diventa p
let D0 = new Float64Array(0), D1 = D0, D2 = D0, RX = D0, RZ = D0, WW = D0, LI = D0, LS = D0, LM = D0, LN = D0, QX = D0, QZ = D0, TXq = D0, TZq = D0;
const spazio = (n) => { if (D0.length < n) { n = Math.max(n, 512); D0 = new Float64Array(n); D1 = new Float64Array(n); D2 = new Float64Array(n); RX = new Float64Array(n); RZ = new Float64Array(n); WW = new Float64Array(n); LI = new Float64Array(n); LS = new Float64Array(n); LM = new Float64Array(n); LN = new Float64Array(n); QX = new Float64Array(n); QZ = new Float64Array(n); TXq = new Float64Array(n); TZq = new Float64Array(n); } };
function asta(n, g) {
  for (let i = 0; i < n; i++) { D0[i] = WW[i]; D1[i] = D2[i] = 0; RX[i] = WW[i] * QX[i]; RZ[i] = WW[i] * QZ[i]; }
  for (let i = 1; i < n - 1; i++) { D0[i - 1] += g; D0[i] += 4 * g; D0[i + 1] += g; D1[i - 1] -= 2 * g; D1[i] -= 2 * g; D2[i - 1] += g; }
  // L·D·Lᵀ sul posto: D1 e D2 diventano i moltiplicatori
  for (let i = 0; i < n; i++) {
    const d = D0[i], l1 = D1[i] / d, l2 = D2[i] / d;
    if (i + 1 < n) { D0[i + 1] -= l1 * D1[i]; D1[i + 1] -= l1 * D2[i]; RX[i + 1] -= l1 * RX[i]; RZ[i + 1] -= l1 * RZ[i]; }
    if (i + 2 < n) { D0[i + 2] -= l2 * D2[i]; RX[i + 2] -= l2 * RX[i]; RZ[i + 2] -= l2 * RZ[i]; }
    D1[i] = l1; D2[i] = l2; RX[i] /= d; RZ[i] /= d;
  }
  for (let i = n - 1; i >= 0; i--) { if (i + 1 < n) { RX[i] -= D1[i] * RX[i + 1]; RZ[i] -= D1[i] * RZ[i + 1]; } if (i + 2 < n) { RX[i] -= D2[i] * RX[i + 2]; RZ[i] -= D2[i] * RZ[i + 2]; } }
}
// direzione e curvatura (positiva: piega a destra) di una fila di n punti a passo circa costante; da i0 in poi negli array di C
function piega(C) {
  const { n, X, Z, TX, TZ, K } = C;
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; }
  for (let i = 1; i < n - 1; i++) { const ax = X[i] - X[i - 1], az = Z[i] - Z[i - 1], bx = X[i + 1] - X[i], bz = Z[i + 1] - Z[i]; K[i] = Math.atan2(ax * bz - az * bx, ax * bx + az * bz) * 2 / (Math.hypot(ax, az) + Math.hypot(bx, bz) || 1); }
  K[0] = K[1] || 0; K[n - 1] = K[n - 2] || 0;
}
// quanto si gira a sinistra nei primi due terzi della curva in PX, PZ (radianti): entrando in rotonda si piega subito a destra
function sbanda(M) { let t = 0; for (let i = 1; i < M * 0.66; i++) { const ax = PX[i] - PX[i - 1], az = PZ[i] - PZ[i - 1], bx = PX[i + 1] - PX[i], bz = PZ[i + 1] - PZ[i], a = Math.atan2(ax * bz - az * bx, ax * bx + az * bz); if (a < 0) t -= a; } return t; }
const fila = (n) => ({ n, X: new Float32Array(n), Z: new Float32Array(n), TX: new Float32Array(n), TZ: new Float32Array(n), K: new Float32Array(n) });
// velocità con cui si può fare una fila di punti a passo h: accelerazione di lato al, con la frenata prima della curva già dentro
function andature(C, h, al) {
  const c = C.V = new Float32Array(C.n); for (let i = 0; i < C.n; i++) { const k = Math.abs(C.K[i]); c[i] = k > 0.003 ? Math.max(2.1, Math.sqrt(al / k)) : 99; }
  for (let i = 2; i < C.n - 2; i++) { const q = Math.abs(C.K[i + 2] - C.K[i - 2]) / (4 * h); if (q > 0.02) c[i] = Math.min(c[i], Math.max(2.1, 0.33 / q)); }   // e il volante si gira in un certo tempo: dove la curva stringe di colpo si va più piano (gt72)
  for (let i = C.n - 2; i >= 0; i--) c[i] = Math.min(c[i], Math.sqrt(c[i + 1] * c[i + 1] + 2 * 1.7 * h));
}

export const CORSIE = {
  // chi prosegue chi, a ogni nodo: a due a due, dal più dritto (in rotonda l'anello segue l'anello). A.dopo e B.prima, sempre reciproci
  prosegue() {
    for (const A of this.arcs) { A.dopo = A.prima = null; A.via = null; }
    for (const n of this.nodes) {
      const P = []; for (const A of n.inn) for (const B of n.out) {
        if (B === A.rev) continue; const c = A.ex * B.sx + A.ez * B.sz, anello = A.f & RB && B.f & RB;
        if (!anello && (A.f | B.f) & RB) continue; if (n.junc && !anello && c < 0.72) continue;
        P.push([c + (anello ? 5 : 0) + (A.name === B.name ? 0.12 : 0) + (A.rank === B.rank ? 0.06 : 0), A, B]);
      }
      P.sort((a, b) => b[0] - a[0]); for (const [, A, B] of P) if (!A.dopo && !B.prima) { A.dopo = B; B.prima = A; }
    }
    // anelli piccoli: si gira larghi, verso il bordo esterno, o il raggio sarebbe più stretto di quanto un'auto può sterzare
    for (const A of this.arcs) { if (!(A.f & RB) || A.giro !== undefined) continue; const L = []; let P = 0, X = A; while (X && X.f & RB && L.length < 40) { L.push(X); P += X.L; X = X.dopo; if (X === A) break; } const r = X === A ? P / 6.283 : 12; for (const Y of L) Y.giro = clamp(7.5 - r, 0, Math.max(0, Y.hw - 1.0)); }
    // quanto manca alla rotonda in cui un tratto finisce (o da quanto se n'è usciti): lì la strada piega attorno alle isole, e chi guida taglia dritto quanto può
    for (const A of this.arcs) { A.ra = A.rb = 99; A.stretta = false; } for (const n of this.nodes) { const an = n.junc && n.out.find((B) => B.f & RB); if (!an) continue; const pg = an.giro > 0.4; for (let X of n.inn) for (let d = 0, k = 0; X && !(X.f & RB) && d < 40 && k < 9; k++, X = X.prima) { X.rb = Math.min(X.rb, d); X.stretta = X.stretta || pg; d += X.L; } for (let X of n.out) for (let d = 0, k = 0; X && !(X.f & RB) && d < 40 && k < 9; k++, X = X.dopo) { X.ra = Math.min(X.ra, d); X.stretta = X.stretta || pg; d += X.L; } }
    // scarto della corsia al nodo: fra due doppi sensi vale il più stretto; un senso unico che nasce da un doppio senso (o ci finisce) parte dalla sua corsia
    for (const A of this.arcs) { const B = A.dopo, d = !B ? A.lane : Math.min(A.ow === B.ow ? Math.min(A.lane, B.lane) : A.ow ? B.lane : A.lane, Math.max(0, Math.min(A.hw, B.hw) - 1)); A.d1 = d; if (B) B.d0 = d; if (!A.prima) A.d0 = A.lane;
      if (B) {   // la corsia è spostata di lato: al nodo i due pezzi si incontrano sulla bisettrice, senza buchi né passi indietro
        const i = A.n - 1; let ax = A.X[i] - A.X[i - 1], az = A.Z[i] - A.Z[i - 1], bx = B.X[1] - B.X[0], bz = B.Z[1] - B.Z[0], l = Math.hypot(ax, az) || 1; ax /= l; az /= l; l = Math.hypot(bx, bz) || 1; bx /= l; bz /= l;
        let tx = ax + bx, tz = az + bz; l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const m = 1 / Math.max(0.62, tx * bx + tz * bz); A.NX[i] = B.NX[0] = -tz * m; A.NZ[i] = B.NZ[0] = tx * m;
      }
    }
  },
  // scarto a destra della mezzeria, prima di distendere
  scarto(A, s) {
    if (A.toll) return A.lane; if (A.f & RB) return A.giro; const r = Math.min(30, A.L / 2); if (A.L < 60) return A.d0 + (A.d1 - A.d0) * morbido(s / A.L);
    return s < r ? A.d0 + (A.lane - A.d0) * morbido(s / r) : s > A.L - r ? A.d1 + (A.lane - A.d1) * morbido((A.L - s) / r) : A.lane;
  },
  // la corsia distesa del tratto A (si calcola la prima volta)
  corsiaDi(A) {
    if (A.via) return A.via; const m = Math.max(3, Math.ceil(A.L / (A.rank >= 9 ? 2.5 : 1.5)) + 1), h = A.L / (m - 1), k0 = [], k1 = [];
    // strada attorno: quella che si percorre davvero proseguendo
    const av = (Y, dopo) => (dopo ? Y.dopo : Y.prima) || (Y.f & RB ? null : (dopo ? this.nodes[Y.b].out : this.nodes[Y.a].inn).find((B) => B.f & RB && (dopo ? Y.ex * B.sx + Y.ez * B.sz : B.ex * Y.sx + B.ez * Y.sz) > 0.25) || null);   // entrando e uscendo da una rotonda la strada continua sull'anello
    let l = 0, X = A, Y; while (l < FUORI && k0.length < 24 && (Y = av(X, false))) { X = Y; k0.push(X); l += X.L; } const pre = Math.min(l, FUORI);
    l = 0; X = A; while (l < FUORI && k1.length < 24 && (Y = av(X, true))) { X = Y; k1.push(X); l += X.L; } const post = Math.min(l, FUORI);
    const n0 = Math.floor(pre / h), n1 = Math.floor(post / h), n = n0 + m + n1; let vicino = 0; spazio(n);
    for (let i = 0; i < n; i++) {
      let s = (i - n0) * h, B = A; if (s < 0) { let j = 0; while (s < 0 && j < k0.length) { B = k0[j++]; s += B.L; } if (s < 0) s = 0; } else if (s > A.L + 1e-6) { let j = 0; s -= A.L; B = k1[0]; while (s > B.L && j + 1 < k1.length) { s -= B.L; B = k1[++j]; } }
      this.pos(B, s, this.scarto(B, s), _p); QX[i] = _p.x; QZ[i] = _p.z; TXq[i] = _p.tx; TZq[i] = _p.tz; WW[i] = 1;
      // di quanto ci si può scostare: poco nelle strade strette, di più dove si è soli; quasi niente fra le isole di un casello
      const l = B.toll && this.tollW(B, _p.x, _p.z) > 0 ? 0.12 : 0, bo = Math.max(0.1, B.hw - this.scarto(B, s) - 0.95);   // bo: posto fino al bordo destro
      const ro = Math.min(B.rb + B.L - s, B.ra + s) < 38 ? 1 : 0; vicino += ro;
      LI[i] = l || (ro ? Math.min(1.3, bo) : Math.min(0.5, bo * 0.65)); LS[i] = l || (B.ow ? ro ? Math.max(0.1, Math.min(1.3, B.hw + this.scarto(B, s) - 1.1)) : LI[i] : clamp((B.hw - 1.6) * 0.22, 0.1, 0.4)); LM[i] = l || bo; if (!l && A.stretta && (B.f & RB ? B !== A && !(A.f & RB) && (s < 5 && k1.includes(B) || s > B.L - 5 && k0.includes(B)) : B.rb + B.L - s < 6.5 || B.ra + s < 6.5)) { WW[i] = 0.06; LI[i] = LS[i] = 2.2; }   // all'imbocco di una rotonda piccola la spezzata fa uno spigolo: si raccorda liberi
      LN[i] = l || (B.ow ? Math.max(0.1, B.hw + this.scarto(B, s) - 0.95) : 1.7);
    }
    const lu = A.f & RB ? 4 : A.rank >= 9 && !(A.f & 32) ? 15 : A.rank >= 8 ? 8 : vicino > n / 4 ? 9 : 6, g = (lu / h) ** 4;
    for (let v = 0; v < 9; v++) {
      asta(n, g); if (v === 8) break; let ch = false;
      for (let i = 0; i < n; i++) { const d = (RZ[i] - QZ[i]) * TXq[i] - (RX[i] - QX[i]) * TZq[i], l = d > 0 ? LI[i] : LS[i], a = Math.abs(d); if (a > l) { WW[i] = Math.min(4000, WW[i] * (a / l) ** 2 * 1.4); ch = true; } }
      // spigolo vivo: con quei margini il raggio sarebbe da carretto; lì ci si allarga verso il mezzo della strada
      for (let i = 2; i < n - 2; i++) { const ax = RX[i] - RX[i - 2], az = RZ[i] - RZ[i - 2], bx = RX[i + 2] - RX[i], bz = RZ[i + 2] - RZ[i], k = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) * 2 / (Math.hypot(ax, az) + Math.hypot(bx, bz) || 1); if (k > 1 / RAGGIO) { const w = Math.ceil(3 / h); for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { LI[j] = Math.min(Math.max(LI[j], LM[j]), LI[j] * 1.08); LS[j] = Math.min(Math.max(LS[j], LN[j]), LS[j] * 1.14); WW[j] = Math.max(0.04, WW[j] * 0.75); } ch = true; } }
      if (!ch) break;
    }
    const C = fila(n); C.X.set(RX.subarray(0, n)); C.Z.set(RZ.subarray(0, n)); piega(C);
    const V = A.via = { n: m, h, X: C.X.slice(n0, n0 + m), Z: C.Z.slice(n0, n0 + m), TX: C.TX.slice(n0, n0 + m), TZ: C.TZ.slice(n0, n0 + m), K: C.K.slice(n0, n0 + m), Y: new Float32Array(m), D: new Float32Array(m), V: null };
    for (let i = 0; i < m; i++) { this.pos(A, i * h, 0, _p); V.Y[i] = _p.y; V.D[i] = (V.Z[i] - _p.z) * _p.tx - (V.X[i] - _p.x) * _p.tz; }
    andature(V, h, 3.2);
    if (A.toll) { const T = A.toll.T; for (let i = 0; i < m; i++) V.V[i] = Math.min(V.V[i], Math.sqrt(20 + 3.2 * Math.max(0, Math.abs((V.X[i] - T.cx) * T.fx + (V.Z[i] - T.cz) * T.fz) - 9))); }   // al casello si passa piano
    return V;
  },
  // punto della corsia distesa a distanza s lungo A, spostato di lat metri a destra. o.k: curvatura
  corsia(A, s, lat, o) {
    const C = A.via || this.corsiaDi(A); let u = s / C.h; if (u < 0) u = 0; else if (u > C.n - 1.0001) u = C.n - 1.0001; const i = u | 0, f = u - i, j = i + 1;
    let tx = C.TX[i] + (C.TX[j] - C.TX[i]) * f, tz = C.TZ[i] + (C.TZ[j] - C.TZ[i]) * f; const l = 1 / Math.sqrt(tx * tx + tz * tz + 1e-9); tx *= l; tz *= l;
    if (A.toll !== null && (lat > 0.6 || lat < -0.6)) lat += (clamp(lat, -0.6, 0.6) - lat) * this.tollW(A, C.X[i], C.Z[i]);
    o.x = C.X[i] + (C.X[j] - C.X[i]) * f - tz * lat; o.z = C.Z[i] + (C.Z[j] - C.Z[i]) * f + tx * lat; o.y = C.Y[i] + (C.Y[j] - C.Y[i]) * f; o.tx = tx; o.tz = tz; o.k = C.K[i] + (C.K[j] - C.K[i]) * f; return o;
  },
  asse(A, s) { const C = A.via || this.corsiaDi(A), i = Math.round(s / C.h); return C.D[i < 0 ? 0 : i >= C.n ? C.n - 1 : i]; },   // scarto dalla mezzeria
  // velocità in curva a distanza s lungo A, con la frenata anticipata già dentro
  capAt(A, s) { const C = A.via || this.corsiaDi(A), u = clamp(s / C.h, 0, C.n - 1.0001), i = u | 0; return C.V[i] + (C.V[i + 1] - C.V[i]) * (u - i); },

  // svolta dalla corsia di A a quella di B. Lungo la curva: p0 metri ancora sul tratto A (prima della linea), len nell'incrocio, p1 già sul tratto B
  turn(A, B) {
    const key = A.id * 65536 + B.id; let T = this.turns.get(key); if (T) return T;
    const e = A.L - A.c1, C = A.dopo === B ? this.dritto(A, B) : this.curva(A, B), n = 9;
    const X = new Float32Array(n), Z = new Float32Array(n), S = new Float32Array(n), TX = new Float32Array(n), TZ = new Float32Array(n), len = C.W - C.p0 - C.p1;
    this.corsia(A, e, 0, _a); this.corsia(B, B.c0, 0, _b); const ax = _a.tx, az = _a.tz, bx = _b.tx, bz = _b.tz, cr = bz * ax - bx * az;   // cr > 0: B piega a destra
    let km = 0; for (let i = 0; i < C.n; i++) km = Math.max(km, Math.abs(C.K[i])); andature(C, C.h, 2.9);
    T = { id: this.nT++, A, B, n: this.nodes[A.b], C, p0: C.p0, p1: C.p1, X, Z, S, TX, TZ, len, ya: 0, y0: _a.y, y1: _b.y, yb: 0, v: clamp(Math.sqrt(2.9 / Math.max(km, 0.003)), 2.4, 99), dir: cr > 0.35 ? 1 : cr < -0.35 ? -1 : 0, vm: 11 };
    let t = 0; for (let u = -1; u <= 9; u++) t += 0.1 / Math.min(11, this.tcap(T, len * u / 10)); T.vm = Math.min(11, 1.1 / t);   // velocità media con cui la si fa
    T.ya = C.p0 ? this.corsia(A, e - C.p0, 0, _p).y : T.y0; T.yb = C.p1 ? this.corsia(B, B.c0 + C.p1, 0, _p).y : T.y1;
    for (let i = 0; i < n; i++) { this.tpos(T, len * i / 8, 0, _p); X[i] = _p.x; Z[i] = _p.z; TX[i] = _p.tx; TZ[i] = _p.tz; S[i] = len * i / 8; }   // nove punti, per chi vuole sapere solo dove passa
    this.turns.set(key, T); return T;
  },
  // chi prosegue: la corsia è già una sola, si copia il pezzo a cavallo del nodo
  dritto(A, B) {
    const W = A.c1 + B.c0, n = Math.max(3, Math.ceil(W / 1.2) + 1), h = W / (n - 1), C = fila(n); C.h = h; C.W = W; C.p0 = C.p1 = 0;
    for (let i = 0; i < n; i++) { const s = i * h; if (s < A.c1) this.corsia(A, A.L - A.c1 + s, 0, _p); else this.corsia(B, s - A.c1, 0, _p); C.X[i] = _p.x; C.Z[i] = _p.z; C.TX[i] = _p.tx; C.TZ[i] = _p.tz; C.K[i] = _p.k; }
    return C;
  },
  curva(A, B) {
    const e = A.L - A.c1, fa = Math.max(0, A.L - A.c0 - A.c1) * (A.f & RB ? 0.3 : 0.45), fb = Math.max(0, B.L - B.c0 - B.c1) * (B.f & RB ? 0.68 : 0.45), M = 20, anello = (A.f | B.f) & RB; let best = null, bc = 1e9;
    for (const q0 of PEZZI) { const p0 = Math.min(q0, fa); if (q0 > p0 + 1.5) break; this.corsia(A, e - p0, 0, _a);
      for (const q1 of PEZZI) { const p1 = Math.min(q1, fb); if (q1 > p1 + 1.5) break; this.corsia(B, B.c0 + p1, 0, _b);
        const ch = Math.hypot(_b.x - _a.x, _b.z - _a.z), gi = _a.tx * _b.tx + _a.tz * _b.tz, c0 = gi < -0.3 ? Math.max(ch, 9) : ch; for (const m of MANICI) {   // tornanti: maniglie lunghe anche se i capi sono vicini
          const H = c0 * m, km = this.quinto(_a, _b, H, M), c = 9 * Math.max(0, km - (anello ? 0.115 : 0.135)) + 18 * Math.max(0, Math.min(km, 1.2) - 0.31) + 0.6 * km + 0.011 * (p0 + p1) + 0.02 * Math.abs(m - 1.15) + 0.004 * H + 1.4 * this.fuori(A, B, M) + (B.f & RB && !(A.f & RB) && gi > -0.1 && _a.tx * _b.tz - _a.tz * _b.tx > -0.45 ? 2.5 * sbanda(M) : 0); if (c < bc) { bc = c; best = [p0, p1, H]; }
        }
      }
    }
    const [p0, p1, H] = best; this.corsia(A, e - p0, 0, _a); this.corsia(B, B.c0 + p1, 0, _b); const N = 64; this.quinto(_a, _b, H, N);
    let W = 0; for (let i = 1; i <= N; i++) { W += Math.hypot(PX[i] - PX[i - 1], PZ[i] - PZ[i - 1]); PS[i] = W; }
    const vero = W; W = Math.max(W, p0 + p1 + 0.5); const n = Math.max(4, Math.ceil(W / 0.9) + 1), C = fila(n); C.h = W / (n - 1); C.W = W; C.p0 = p0; C.p1 = p1;   // svolta stretta a destra: tagliando si fa meno strada dei metri che si contano, i punti si stringono in proporzione
    for (let i = 0, j = 0; i < n; i++) { const s = i * vero / (n - 1); while (j < N - 1 && PS[j + 1] < s) j++; const f = (s - PS[j]) / (PS[j + 1] - PS[j] || 1); C.X[i] = PX[j] + (PX[j + 1] - PX[j]) * f; C.Z[i] = PZ[j] + (PZ[j + 1] - PZ[j]) * f; }
    piega(C); C.TX[0] = _a.tx; C.TZ[0] = _a.tz; C.TX[n - 1] = _b.tx; C.TZ[n - 1] = _b.tz; C.K[0] = _a.k; C.K[n - 1] = _b.k; return C;
  },
  // quanto la curva in PX, PZ sale sullo spigolo del marciapiede (a destra di tutte e due le strade) o taglia nell'altra corsia prima e dopo l'incrocio
  fuori(A, B, M) {
    const n = this.nodes[A.b], ex = A.ex, ez = A.ez, sx = B.sx, sz = B.sz, ea = A.hw - 0.95, eb = B.hw - 0.95, la = A.ow ? ea : -0.8, lb = B.ow ? eb : -0.8, za = 1 - A.c1, zb = B.c0 - 1, chiuso = ex * sx + ez * sz > 0.6; let d = 0, s = 0;
    for (let i = 1; i < M; i++) {
      const x = PX[i] - n.x, z = PZ[i] - n.z, da = z * ex - x * ez, db = z * sx - x * sz; if (!chiuso) d = Math.max(d, Math.min(da - ea, db - eb)); else if (x * ex + z * ez < 0) d = Math.max(d, da - ea); else d = Math.max(d, db - eb);
      if (x * ex + z * ez < za) s = Math.max(s, -da - la); if (x * sx + z * sz > zb) s = Math.max(s, -db - lb);
    }
    return 3 * Math.max(0, d - 0.1) + 2.2 * Math.max(0, s);
  },
  // quinto grado da a a b (posizione, direzione, curvatura), maniglie lunghe H: M + 1 punti in PX, PZ; restituisce la curvatura più forte
  quinto(a, b, H, M) {
    const vx = a.tx * H, vz = a.tz * H, wx = b.tx * H, wz = b.tz * H, ka = a.k * H * H, kb = b.k * H * H, ax = -a.tz * ka, az = a.tx * ka, bx = -b.tz * kb, bz = b.tx * kb, dx = b.x - a.x, dz = b.z - a.z;
    const c3x = 10 * dx - 6 * vx - 4 * wx - 1.5 * ax + 0.5 * bx, c3z = 10 * dz - 6 * vz - 4 * wz - 1.5 * az + 0.5 * bz, c4x = -15 * dx + 8 * vx + 7 * wx + 1.5 * ax - bx, c4z = -15 * dz + 8 * vz + 7 * wz + 1.5 * az - bz, c5x = 6 * dx - 3 * vx - 3 * wx - 0.5 * ax + 0.5 * bx, c5z = 6 * dz - 3 * vz - 3 * wz - 0.5 * az + 0.5 * bz; let km = 0, lm = 1e9;
    for (let i = 0; i <= M; i++) {
      const t = i / M; PX[i] = a.x + t * (vx + t * (ax / 2 + t * (c3x + t * (c4x + t * c5x)))); PZ[i] = a.z + t * (vz + t * (az / 2 + t * (c3z + t * (c4z + t * c5z))));
      const ux = vx + t * (ax + t * (3 * c3x + t * (4 * c4x + t * 5 * c5x))), uz = vz + t * (az + t * (3 * c3z + t * (4 * c4z + t * 5 * c5z))), qx = ax + t * (6 * c3x + t * (12 * c4x + t * 20 * c5x)), qz = az + t * (6 * c3z + t * (12 * c4z + t * 20 * c5z)), l2 = ux * ux + uz * uz; lm = Math.min(lm, l2); km = Math.max(km, Math.abs(ux * qz - uz * qx) / (l2 * Math.sqrt(l2) + 1e-6));
    }
    return lm < 0.04 * H * H ? km + 1 : km;   // quasi una cuspide
  },
  // punto della svolta T a u metri dalla linea (negativo: sul tratto prima; oltre len: su quello dopo), off metri a destra
  tpos(T, u, off, o) {
    const C = T.C; let w = (u + T.p0) / C.h; if (w < 0) w = 0; else if (w > C.n - 1.0001) w = C.n - 1.0001; const i = w | 0, f = w - i, j = i + 1;
    if (T.A.toll !== null && (off > 0.6 || off < -0.6)) off += (clamp(off, -0.6, 0.6) - off) * this.tollW(T.A, C.X[i], C.Z[i]);
    let tx = C.TX[i] + (C.TX[j] - C.TX[i]) * f, tz = C.TZ[i] + (C.TZ[j] - C.TZ[i]) * f; const l = 1 / Math.sqrt(tx * tx + tz * tz + 1e-9); tx *= l; tz *= l;
    o.x = C.X[i] + (C.X[j] - C.X[i]) * f - tz * off; o.z = C.Z[i] + (C.Z[j] - C.Z[i]) * f + tx * off; o.y = u < 0 ? T.y0 + (T.ya - T.y0) * Math.min(1, -u / (T.p0 || 1)) : u > T.len ? T.y1 + (T.yb - T.y1) * Math.min(1, (u - T.len) / (T.p1 || 1)) : T.y0 + (T.y1 - T.y0) * u / T.len; o.tx = tx; o.tz = tz; o.k = C.K[i] + (C.K[j] - C.K[i]) * f; return o;
  },
  tcap(T, u) { const C = T.C, w = clamp((u + T.p0) / C.h, 0, C.n - 1.0001), i = w | 0; return C.V[i] + (C.V[i + 1] - C.V[i]) * (w - i); },
};
const PEZZI = [0, 2, 4, 6, 8.5, 11], MANICI = [0.8, 0.95, 1.15, 1.35, 1.6, 1.9], PX = new Float64Array(80), PZ = new Float64Array(80), PS = new Float64Array(80);
