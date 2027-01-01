// Le traiettorie del traffico (gt72): dove deve passare il centro di un'auto, calcolato una volta sola per tratto e per svolta, la prima volta
// che serve. Metodi in più della classe Net (js/traffic.js li aggiunge al suo prototipo).
//  - corsia di un tratto: la rete dà una spezzata con gli spigoli e una corsia larga uguale da un capo all'altro. Qui la corsia si raccorda
//    con quella del tratto che la prosegue (chi arriva da un doppio senso in un senso unico non scarta di lato) e poi si distende come
//    un'asta elastica fra i bordi: la curvatura cresce e cala piano, senza spigoli e senza sbandare;
//  - svolta: una curva di quinto grado che parte con la direzione e la curvatura della corsia che lascia e arriva con quelle della corsia
//    che prende. Se il raggio viene stretto comincia un po' prima e finisce un po' dopo (p0, p1): si entra in rotonda piegando subito
//    a destra, se ne esce larghi.
// Chi guida le segue sterzando (js/guidatore.js). Misure lungo il tratto (s) come nella rete: precedenze, strisce e code restano dove sono.
const RB = 1, CORTO = 4.5, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), morbido = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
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
// quanto si gira in tutto lungo la curva in PX, PZ (radianti): se è molto più dell'angolo fra le due strade la curva fa un ricciolo
function girata(M) { let t = 0; for (let i = 1; i < M; i++) { const ax = PX[i] - PX[i - 1], az = PZ[i] - PZ[i - 1], bx = PX[i + 1] - PX[i], bz = PZ[i + 1] - PZ[i]; t += Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)); } return t; }
const svolta = (A, B) => Math.atan2(A.ex * B.sz - A.ez * B.sx, A.ex * B.sx + A.ez * B.sz);   // di quanto si gira da A a B (positivo: a destra)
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
    for (const A of this.arcs) { A.dopo = A.prima = null; A.via = null; A.corto = A.L - A.c0 - A.c1 < CORTO && this.nodes[A.a].junc && this.nodes[A.b].junc; }
    for (const A of this.arcs) if (A.corto && !(A.f & 1) && !A.yt && this.nodes[A.a].inn.some((X) => X.f & 1)) A.pri += 1000;   // l'uscita di rotonda che sbuca subito su un'altra strada è ancora rotonda: se dovesse aspettare lì, la rotonda si pianterebbe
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
    let km = 0; for (let i = 0; i < C.n; i++) km = Math.max(km, Math.abs(C.K[i])); andature(C, C.h, LATO);
    T = { id: this.nT++, A, B, n: this.nodes[A.b], C, p0: C.p0, p1: C.p1, X, Z, S, TX, TZ, len, ya: 0, y0: _a.y, y1: _b.y, yb: 0, v: clamp(Math.sqrt(LATO / Math.max(km, 0.003)), 2.4, 99), dir: cr > 0.35 ? 1 : cr < -0.35 ? -1 : 0, vm: 11 };
    let t = 0; for (let u = -1; u <= 9; u++) t += 0.1 / Math.min(11, this.tcap(T, len * u / 10)); T.vm = Math.min(11, 1.1 / t);   // velocità media con cui la si fa
    T.ya = C.p0 ? this.corsia(A, e - C.p0, 0, _p).y : T.y0; T.yb = C.p1 ? this.corsia(B, B.c0 + C.p1, 0, _p).y : T.y1;
    for (let i = 0; i < n; i++) { this.tpos(T, len * i / 8, 0, _p); X[i] = _p.x; Z[i] = _p.z; TX[i] = _p.tx; TZ[i] = _p.tz; S[i] = len * i / 8; }   // nove punti, per chi vuole sapere solo dove passa
    this.turns.set(key, T); return T;
  },
  // chi prosegue: la corsia è già una sola, si copia il pezzo a cavallo del nodo
  dritto(A, B) {
    const W = A.c1 + B.c0, n = Math.max(3, Math.ceil(W / 1.2) + 1), h = W / (n - 1), C = fila(n); C.h = h; C.W = W; C.p0 = C.p1 = 0;
    for (let i = 0; i < n; i++) { const s = i * h; if (s < A.c1) this.corsia(A, A.L - A.c1 + s, 0, _p); else this.corsia(B, s - A.c1, 0, _p); C.X[i] = _p.x; C.Z[i] = _p.z; C.TX[i] = _p.tx; C.TZ[i] = _p.tz; C.K[i] = _p.k; }
    this.corsia(A, A.L, 0, _a); this.corsia(B, 0, 0, _b); if (Math.hypot(_a.x - _b.x, _a.z - _b.z) > 0.22) return this.curva(A, B);   // le due corsie distese non combaciano (innesti, bivi): si raccordano con una curva
    let k = 0; for (const q of C.K) k = Math.max(k, Math.abs(q)); C.costo = 9 * Math.max(0, k - 0.12) + 18 * Math.max(0, Math.min(k, 1.2) - 0.31) + 0.6 * k; return C;
  },
  curva(A, B, Q = null) {
    const e = A.L - A.c1, fa = Math.max(0, A.L - A.c0 - A.c1) * (A.f & RB ? 0.3 : 0.45), fb = Math.max(0, B.L - B.c0 - B.c1) * (B.f & RB ? 0.68 : 0.45), M = 20, anello = (A.f | B.f) & RB, volta = Q ? svolta(A, Q.M) + svolta(Q.M, B) : svolta(A, B), destra = volta > 0.35 && !anello && !B.ow && B.hw >= 2.2; let best = null, bc = 1e9;
    const costo = (km, p0, p1, H, m) => { const gi = _a.tx * _b.tx + _a.tz * _b.tz; return 9 * Math.max(0, km - (anello ? 0.115 : destra ? STRETTA : 0.135)) + 18 * Math.max(0, Math.min(km, 1.2) - 0.31) + 0.6 * km + 0.011 * (p0 + p1) + 0.02 * Math.abs(m - 1.15) + 0.004 * H + 1.4 * this.fuori(A, B, M, Q) + (destra ? MUSO * this.muso(B, M) : 0) + 3 * Math.max(0, girata(M) - Math.max(Math.acos(clamp(gi, -1, 1)), Math.abs(volta)) - 0.35) + (B.f & RB && !(A.f & RB) && gi > -0.1 && _a.tx * _b.tz - _a.tz * _b.tx > -0.45 ? 2.5 * sbanda(M) : 0); };
    for (const q0 of PEZZI) { const p0 = Math.min(q0, fa); if (q0 > p0 + 1.5) break; this.corsia(A, e - p0, 0, _a);
      for (const q1 of PEZZI) { const p1 = Math.min(q1, fb); if (q1 > p1 + 1.5) break; this.corsia(B, B.c0 + p1, 0, _b);
        const ch = Math.hypot(_b.x - _a.x, _b.z - _a.z), gi = _a.tx * _b.tx + _a.tz * _b.tz, c0 = gi < -0.3 ? Math.max(ch, 9) : ch; for (const m of MANICI) {   // tornanti: maniglie lunghe anche se i capi sono vicini
          const H = c0 * m, c = costo(this.quinto(_a, _b, H, M), p0, p1, H, m); if (c < bc) { bc = c; best = [p0, p1, H, 0]; }
        }
      }
    }
    // la curva liscia non ci sta (tratti corti, angoli chiusi: farebbe un ricciolo o uno spigolo): la si fa al volante, girando quanto si può e poi rientrando in corsia
    if (bc > 2.2) for (const q0 of PEZZI) { const p0 = Math.min(q0, fa); if (q0 > p0 + 1.5) break; for (const la of [2.2, 3.2, 4.4]) { this.corsia(A, e - p0, 0, _a); const p1 = this.volante(_a, B, fb, la, M, volta); if (p1 < 0) continue; this.corsia(B, B.c0 + p1, 0, _b); const c = costo(GIRO, p0, p1, 0, 1.15) + 0.5 * _v.err + 0.15 * p1;   // si rientra in corsia presto
      if (c < bc) { bc = c; best = [p0, p1, 0, la]; } } }
    const [p0, p1, H, la] = best, N = 64; this.corsia(A, e - p0, 0, _a); if (la) this.volante(_a, B, fb, la, N, volta); else { this.corsia(B, B.c0 + p1, 0, _b); this.quinto(_a, _b, H, N); } this.corsia(B, B.c0 + p1, 0, _b);
    let W = 0; for (let i = 1; i <= N; i++) { W += Math.hypot(PX[i] - PX[i - 1], PZ[i] - PZ[i - 1]); PS[i] = W; }
    const vero = W; W = Q ? p0 + p1 + Q.len : Math.max(W, p0 + p1 + 0.5); const n = Math.max(4, Math.ceil(W / 0.9) + 1), C = fila(n); C.h = W / (n - 1); C.W = W; C.p0 = p0; C.p1 = p1; C.costo = bc; if (Q) { this.fuoriTre(A, B, N, Q.M); C.erba = _v.erba; }   // svolta stretta a destra: tagliando si fa meno strada dei metri che si contano, i punti si stringono in proporzione
    for (let i = 0, j = 0; i < n; i++) { const s = i * vero / (n - 1); while (j < N - 1 && PS[j + 1] < s) j++; const f = (s - PS[j]) / (PS[j + 1] - PS[j] || 1); C.X[i] = PX[j] + (PX[j + 1] - PX[j]) * f; C.Z[i] = PZ[j] + (PZ[j + 1] - PZ[j]) * f; }
    piega(C); C.TX[0] = _a.tx; C.TZ[0] = _a.tz; C.TX[n - 1] = _b.tx; C.TZ[n - 1] = _b.tz; C.K[0] = _a.k; C.K[n - 1] = _b.k;
    let km = 0; for (const q of C.K) km = Math.max(km, Math.abs(q)); C.scomoda = km > 0.42 || girata(N) - Math.abs(volta) > 0.7; return C;   // non ci si gira: troppo stretta, o ci si arriva solo allargandosi di traverso
  },
  // la svolta provata al volante: da a si gira verso la corsia di B, mai più stretto di GIRO, finché non ci si è sopra (entro fb metri da dove comincia).
  // Riempie PX, PZ con M + 1 punti a passo uguale; restituisce i metri di B che ci sono voluti (-1: non ci si arriva); _v.err: metri di scarto che restano
  volante(a, B, fb, la, M, volta) {
    let x = a.x, z = a.z, y = Math.atan2(a.tx, a.tz), k = a.k, s = B.c0, n = 0, t0 = -volta; const ds = 0.2, L = VX.length;
    for (;;) {
      this.corsia(B, clamp(s, 0, B.L), 0, _p); let al = (x - _p.x) * _p.tx + (z - _p.z) * _p.tz; if (s <= 0 && al < 0) { s = 0; } else { s = Math.max(0, s + clamp(al, -1, 1)); this.corsia(B, Math.min(s, B.L), 0, _p); al = (x - _p.x) * _p.tx + (z - _p.z) * _p.tz; }
      const fx = Math.sin(y), fz = Math.cos(y), lat = (z - _p.z) * _p.tx - (x - _p.x) * _p.tz, t1 = Math.atan2(fz * _p.tx - fx * _p.tz, fx * _p.tx + fz * _p.tz), th = t0 = t1 + 6.28319 * Math.round((t0 - t1) / 6.28319); VX[n] = x; VZ[n] = z; _v.err = Math.abs(lat);
      if (s >= B.c0 && Math.abs(th) < 0.16 && Math.abs(lat) < 0.3 || s >= B.c0 + fb && Math.abs(th) < 1.2) break; if (++n >= L) return -1;
      const q = clamp(_p.k - 2 / la * (th + clamp(lat / (2 * la), -0.62, 0.62)), -GIRO, GIRO); k += clamp(q - k, -0.2 * ds, 0.2 * ds); y -= k * ds; x += Math.sin(y) * ds; z += Math.cos(y) * ds;
    }
    if (n < 5) return -1; const ex = _p.x - x, ez = _p.z - z;   // il palmo che manca si toglie lungo la strada
    for (let i = 0; i <= M; i++) { const u = i * n / M, j = Math.min(n - 1, u | 0), f = u - j, q = morbido(i / M * 1.6 - 0.6); PX[i] = VX[j] + (VX[j + 1] - VX[j]) * f + ex * q; PZ[i] = VZ[j] + (VZ[j + 1] - VZ[j]) * f + ez * q; }
    return clamp(s - B.c0, 0, fb);
  },
  // (gt101) girando a destra, di quanto lo spigolo sinistro (davanti e dietro) finisce oltre la mezzeria della strada che si prende: la corsia di chi viene di fronte
  muso(B, M) {
    const n = this.nodes[B.a], sx = B.sx, sz = B.sz; let m = 0;
    for (let i = 1; i < M; i++) { let tx = PX[i + 1] - PX[i - 1], tz = PZ[i + 1] - PZ[i - 1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (tx * sx + tz * sz < 0.2) continue;
      for (let f = -2; f < 3; f += 4) { const x = PX[i] + tx * f + tz * 0.9 - n.x, z = PZ[i] + tz * f - tx * 0.9 - n.z; if (x * sx + z * sz > 0) m = Math.max(m, x * sz - z * sx); } }
    return m;
  },
  // quanto la curva in PX, PZ sale sullo spigolo del marciapiede (a destra di tutte e due le strade) o taglia nell'altra corsia prima e dopo l'incrocio
  fuori(A, B, M, Q = null) {
    if (Q) return this.fuoriTre(A, B, M, Q.M); const n = this.nodes[A.b], ex = A.ex, ez = A.ez, sx = B.sx, sz = B.sz, ea = A.hw - 0.95, eb = B.hw - 0.95, la = A.ow ? ea : -0.8, lb = B.ow ? eb : -0.8, za = 1 - A.c1, zb = B.c0 - 1, chiuso = ex * sx + ez * sz > 0.6; let d = 0, s = 0;
    for (let i = 1; i < M; i++) {
      const x = PX[i] - n.x, z = PZ[i] - n.z, da = z * ex - x * ez, db = z * sx - x * sz; if (!chiuso) d = Math.max(d, Math.min(da - ea, db - eb)); else if (x * ex + z * ez < 0) d = Math.max(d, da - ea); else d = Math.max(d, db - eb);
      if (x * ex + z * ez < za) s = Math.max(s, -da - la); if (x * sx + z * sz > zb) s = Math.max(s, -db - lb);
    }
    return 3 * Math.max(0, d - 0.1) + 2.2 * Math.max(0, s);
  },
  // lo stesso per una curva che da A a B scavalca il tratto corto T: si sta sull'asfalto di uno dei tre, e a destra anche su T se è a doppio senso e ci può stare un'auto
  fuoriTre(A, B, M, T) {
    const n = this.nodes[A.b], m = this.nodes[B.a], qx = m.x - n.x, qz = m.z - n.z, q = Math.hypot(qx, qz) || 1, ux = qx / q, uz = qz / q, la = A.ow ? A.hw - 0.95 : -0.8, lb = B.ow ? B.hw - 0.95 : -0.8; let d = 0, s = 0;
    for (let i = 1; i < M; i++) {
      const x = PX[i] - n.x, z = PZ[i] - n.z, u = PX[i] - m.x, w = PZ[i] - m.z, ta = x * A.ex + z * A.ez, da = z * A.ex - x * A.ez, tb = u * B.sx + w * B.sz, db = w * B.sx - u * B.sz, t = x * ux + z * uz, dt = z * ux - x * uz;
      if (ta < 1 - A.c1) s = Math.max(s, -da - la); if (tb > B.c0 - 1) s = Math.max(s, -db - lb); if (T.rev && q > 7 && t > 2 && t < q - 2 && ta > 0 && tb < 0) s = Math.max(s, -dt - 0.2);
      if (ta < 0.3 - A.c1 || tb > B.c0 - 0.3) continue; const f = Math.min(Math.hypot(da, Math.max(0, ta)) - A.hw, Math.hypot(db, Math.max(0, -tb)) - B.hw, Math.hypot(dt, Math.max(0, -t, t - q)) - T.hw) + 0.95; d = Math.max(d, f);
    }
    _v.erba = d; return 6 * Math.max(0, d - 0.1) + 2.2 * Math.max(0, s);
  },
  // un tratto corto fra due incroci (spartitraffico, bracci di rotonda, isole) non è una strada da infilare: chi da A passa per M e va in B fa una curva
  // sola, che comincia già su A e finisce su B. Restituisce la curva, che si legge come una svolta (tpos, tcap: metri dalla linea di A), o null se
  // conviene fare le due svolte una per una. T1 e T2: le due svolte che comprende; ku: metri fino all'inizio della seconda
  tre(A, M, B) {
    const key = (A.id * 16384 + M.id) * 16384 + B.id; let K = this.terne.get(key); if (K !== undefined) return K; K = null;
    if (!(A.dopo === M && M.dopo === B) && A.toll === null && M.toll === null && B.toll === null) {
      const T1 = this.turn(A, M), T2 = this.turn(M, B), lib = M.L - M.c0 - M.c1, Q = { M, len: T1.len + lib + T2.len }, C = this.curva(A, B, Q);
      if (C.erba < 0.45 && C.costo < T1.C.costo + T2.C.costo + 0.2) {   // mai tagliando sul prato fra le due strade
        andature(C, C.h, LATO); this.corsia(A, A.L - A.c1, 0, _a); this.corsia(B, B.c0, 0, _b);
        K = { A, M, B, T1, T2, C, p0: C.p0, p1: C.p1, len: Q.len, km: T1.len, ku: T1.len + lib, y0: _a.y, y1: _b.y, ya: this.corsia(A, A.L - A.c1 - C.p0, 0, _p).y, yb: this.corsia(B, B.c0 + C.p1, 0, _p).y, orma: null };
      }
    }
    this.terne.set(key, K); return K;
  },
  // svoltando da A in B (arrivando da X) bisogna fare una giravolta che un guidatore non fa: strade quasi parallele, spigoli. Chi può scegliere passa altrove
  scomoda(X, A, B) {
    if (A.dopo === B) return false; if (A.corto && X) { const K = this.tre(X, A, B); if (K) return K.C.scomoda; }
    if (B.corto && !A.corto) { for (const Y of this.nodes[B.b].out) if (Y !== B.rev) { const K = this.tre(A, B, Y); if (!(K ? K.C.scomoda : this.turn(A, B).C.scomoda || this.turn(B, Y).C.scomoda)) return false; } return true; }
    return !!this.turn(A, B).C.scomoda;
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
const LATO = 2.4, MUSO = 6, STRETTA = 0.2, GIRO = 0.31, VX = new Float64Array(170), VZ = new Float64Array(170), _v = { err: 0, erba: 0 };
const PEZZI = [0, 2, 4, 6, 8.5, 11], MANICI = [0.45, 0.62, 0.8, 0.95, 1.15, 1.35, 1.6, 1.9], PX = new Float64Array(80), PZ = new Float64Array(80), PS = new Float64Array(80);
