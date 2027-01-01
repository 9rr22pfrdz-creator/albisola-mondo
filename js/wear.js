// Vestire l'eroe: le mesh dell'aspetto (js/look.js) montate sul modello di js/foot.js (solo quello vero, non il rig della folla).
// Capelli, cappelli e barbe sono superfici "radiali" attorno al centro del cranio: per ogni direzione u una distanza r(u),
// con le righe della griglia allineate ai bordi (attaccatura, tesa, contorno della barba) perché siano netti e senza scalini.
// Sotto un cappello i capelli vengono schiacciati dentro la cupola (e si allargano piano sotto la tesa): niente che buca.
// Le mesh nascono quando servono la prima volta (geometrie in cache, condivise), poi setLook le mostra, nasconde e ricolora;
// warm le prepara prima, nei momenti liberi (i menu dei negozi), e bend piega i capelli lunghi quando la testa va all'indietro.
import * as THREE from 'three';
import { normLook } from './look.js?v=gt102';

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PI = Math.PI;
const GEO = new Map(), geo = (k, f) => { let g = GEO.get(k); if (!g) GEO.set(k, (g = f())); return g; };
// tabella a tratti con raccordi morbidi: T = [[a, v], …] con a crescente
const tab = (T, a) => { if (a <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (a <= T[i][0]) { const [a0, v0] = T[i - 1], [a1, v1] = T[i]; return v0 + (v1 - v0) * sst(a0, a1, a); } return T[T.length - 1][1]; };
// numeri a caso ripetibili (ciuffi, riccioli): sempre gli stessi per ogni taglio
const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

// ---------------------------------------------------------------- cranio (js/foot.js: sfera 0.118 scalata 0.95, 1.12, 1 in (0, 0.17, 0.005))
const C = [0, 0.17, 0.005], SA = [0.1121, 0.1322, 0.118];
const rs = (ux, uy, uz) => 1 / Math.sqrt((ux / SA[0]) ** 2 + (uy / SA[1]) ** 2 + (uz / SA[2]) ** 2);   // dal centro al cranio lungo u
const dir = (th, ph) => [Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)];   // th dall'alto, ph 0 davanti (+z), π/2 a +x
// distanza dal centro lungo u fino all'uscita da un volume convesso F(x, y, z) < 0 che contiene il centro
function exitT(F, u, n = 22) { let a = 0, b = 0.6; for (let i = 0; i < n; i++) { const t = (a + b) / 2; if (F(C[0] + u[0] * t, C[1] + u[1] * t, C[2] + u[2] * t) < 0) a = t; else b = t; } return a; }

// superficie chiusa: cols = angoli ph (crescenti, giro completo), prof(ph) → [[th, r], …] da th 0 a π, stessa lunghezza per ogni colonna.
// Le colonne doppie (bordi verticali netti) si ottengono passando due ph vicinissimi.
function radial(cols, prof) {
  const nc = cols.length, P = cols.map(prof), nr = P[0].length, pos = [], idx = [];
  let rt = 0, rb = 0; for (const p of P) { rt += p[0][1] / nc; rb += p[nr - 1][1] / nc; }
  pos.push(C[0], C[1] + rt, C[2]);
  for (let k = 1; k < nr - 1; k++) for (let i = 0; i < nc; i++) { const [th, r] = P[i][k], u = dir(th, cols[i]); pos.push(C[0] + u[0] * r, C[1] + u[1] * r, C[2] + u[2] * r); }
  pos.push(C[0], C[1] - rb, C[2]);
  const v = (i, k) => 1 + (k - 1) * nc + ((i + nc) % nc), bot = 1 + (nr - 2) * nc;
  for (let i = 0; i < nc; i++) {
    idx.push(0, v(i, 1), v(i + 1, 1));
    for (let k = 1; k < nr - 2; k++) { const a = v(i, k), b = v(i, k + 1), c = v(i + 1, k + 1), d = v(i + 1, k); idx.push(a, b, c, a, c, d); }
    idx.push(v(i, nr - 2), bot, v(i + 1, nr - 2));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}
// colonne uniformi con alcune colonne obbligate (bordi): ogni chiave sostituisce la colonna più vicina, doppia se dbl
function columns(n, keys = [], dbl = false) {
  const c = []; for (let i = 0; i < n; i++) c.push(-PI + (i + 0.5) * 2 * PI / n);
  for (const k of keys) { let j = 0; for (let i = 1; i < n; i++) if (Math.abs(c[i] - k) < Math.abs(c[j] - k)) j = i; c[j] = k; }
  if (dbl) { const o = []; for (const x of c) { if (keys.includes(x)) o.push(x - 0.0015, x + 0.0015); else o.push(x); } return o; }
  return c;
}
// profilo a segmenti: S = [[th1, n, r(th)], …] partendo da th 0; ogni segmento aggiunge n righe fino a th1 (compreso)
function segs(ph, S, r0) {
  const o = [[0, r0]]; let th0 = 0;
  for (const [th1, n, rf] of S) { const a = th0, b = Math.max(th1, a + 1e-4); for (let j = 1; j <= n; j++) { const th = a + (b - a) * j / n; o.push([th, rf(th, dir(th, ph))]); } th0 = b; }
  o[o.length - 1][0] = PI; return o;
}
const IN = (th, u) => rs(u[0], u[1], u[2]) * 0.9;   // dentro la testa (non si vede)

// ---------------------------------------------------------------- cappelli: volume interno F < 0, sopra la tesa (above) si vede
// Le cupole devono contenere il cranio (e i capelli schiacciati) sopra la tesa: lo verificano le prove.
const ell = (cx, cy, cz, ax, ay, az, pitch = 0) => { const c = Math.cos(pitch), s = Math.sin(pitch); return (x, y, z) => { const qx = x - cx, qy0 = y - cy, qz0 = z - cz, qy = qy0 * c + qz0 * s, qz = -qy0 * s + qz0 * c; return (qx / ax) ** 2 + (qy / ay) ** 2 + (qz / az) ** 2 - 1; }; };
export const HATDEF = {
  visiera: { F: ell(0, 0.176, -0.004, 0.128, 0.152, 0.14), above: (x, y, z) => y - (0.204 + 0.26 * z) },
  lana: { F: ell(0, 0.183, -0.01, 0.13, 0.168, 0.14), above: (x, y, z) => y - (0.196 + 0.12 * z) },
  paglia: { F: (x, y, z) => { const q = (x / 0.131) * (x / 0.131) + (z / 0.143) * (z / 0.143), w = ((y - 0.232) / 0.112) ** 2; return Math.sqrt(q * q + w * w) - 1; }, above: (x, y) => y - 0.212 },
  coppola: { F: ell(0, 0.21, 0.012, 0.135, 0.112, 0.16, 0.2), above: (x, y, z) => y - (0.196 + 0.16 * z) },
};
// dove la cupola incontra la tesa, alla colonna ph: [th, r] (n: passi della ricerca; meno passi = meno preciso)
const RIM = new Map();
function rimAt(h, ph, n = 24) {
  const key = h + (ph * 1e4 | 0); let o = n === 24 && RIM.get(key); if (o) return o;
  const H = HATDEF[h], up = (th) => { const u = dir(th, ph), t = exitT(H.F, u, n === 24 ? 22 : 16); return H.above(C[0] + u[0] * t, C[1] + u[1] * t, C[2] + u[2] * t) >= 0; };
  let a = 0, b = PI; for (let i = 0; i < n; i++) { const m = (a + b) / 2; if (up(m)) a = m; else b = m; }
  o = [a, exitT(H.F, dir(a, ph))]; if (n === 24) RIM.set(key, o); return o;
}
// la stessa letta da una tabella (il bordo è una curva morbida): ai capelli serve per migliaia di direzioni diverse e basta
// un decimo di millimetro (sotto il cappello restano 5 mm di margine)
const RIMT = new Map(), NRIM = 120;
function rimF(h, ph) {
  let T = RIMT.get(h); if (!T) { T = []; for (let i = 0; i <= NRIM; i++) T.push(rimAt(h, -PI + 2 * PI * i / NRIM, 15)); RIMT.set(h, T); }
  const f = (ph + PI) / (2 * PI) * NRIM, i = Math.max(0, Math.min(NRIM - 1, Math.floor(f))), t = Math.min(1, f - i), a = T[i], b = T[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
// raggio massimo dei capelli sotto il cappello h lungo (th, ph): dentro la cupola, poi si allargano piano sotto la tesa
function clampR(h, th, ph, u) {
  if (!h) return 1e9;
  const [tr, rr] = rimF(h, ph); if (th <= tr) return exitT(HATDEF[h].F, u) - 0.005;
  return rr - 0.005 + 0.3 * (th - tr);
}
// i capelli a distanza r lungo u, schiacciati dal cappello h se serve (= min(r, clampR)); se il punto è già ben dentro la cupola
// basta un'occhiata (la cupola è convessa e contiene il centro), senza cercarne il bordo
function capR(h, th, ph, u, r) {
  if (!h) return r;
  const [tr] = rimF(h, ph); if (th <= tr && HATDEF[h].F(C[0] + u[0] * (r + 0.0051), C[1] + u[1] * (r + 0.0051), C[2] + u[2] * (r + 0.0051)) < 0) return r;
  return Math.min(r, clampR(h, th, ph, u));
}

// ---------------------------------------------------------------- capelli
// attaccatura: per ogni ph (a = |ph|/π, 0 davanti, 1 dietro) la componente verticale minima della direzione con capelli
const HL = [[0, 0.6], [0.2, 0.42], [0.32, 0.15], [0.42, -0.1], [0.6, -0.2], [0.8, -0.42], [1, -0.5]];
const hairline = (T, ph) => Math.acos(tab(T, Math.abs(ph) / PI));
// spessore che si annulla verso l'attaccatura (entro w radianti)
const edge = (th, thl, w = 0.16) => sst(0, w, thl - th);
// bozzi (ciuffi, riccioli): [direzione, ampiezza, larghezza angolare, suo coseno], in ordine di y
function bumps(seed, n, amp, w, ok) {
  const R = rng(seed), o = [];
  while (o.length < n) { const z = R() * 2 - 1, a = R() * 2 * PI, s = Math.sqrt(1 - z * z), d = [s * Math.sin(a), z, s * Math.cos(a)]; if (ok(d)) { const A = amp[0] + (amp[1] - amp[0]) * R(), wi = w[0] + (w[1] - w[0]) * R(); o.push([d, A, wi, Math.cos(wi)]); } }
  o.sort((p, q) => p[0][1] - q[0][1]); o.ys = o.map((q) => q[0][1]); o.wm = w[1];
  return o;
}
// somma dei bozzi in direzione u: guarda solo quelli con |Δy| sotto la larghezza (la distanza angolare non è mai minore)
const bumpAt = (B, u) => {
  const Y = B.ys, y1 = u[1] + B.wm; let lo = 0, hi = Y.length, s = 0; while (lo < hi) { const m = (lo + hi) >> 1; if (Y[m] < u[1] - B.wm) lo = m + 1; else hi = m; }
  for (let i = lo; i < Y.length && Y[i] <= y1; i++) { const [d, A, w, cw] = B[i], c = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; if (c > cw) { const k = 1 - Math.acos(Math.min(1, c)) / w; s += A * k * k * (3 - 2 * k); } }
  return s;
};
const TUFT = bumps(7, 34, [0.01, 0.026], [0.2, 0.34], (d) => d[1] > 0.05 || (d[2] > 0.5 && d[1] > -0.1));
const CURL = bumps(11, 260, [0.006, 0.011], [0.1, 0.15], (d) => d[1] > -0.75);

// capelli sulla calotta (taglio corto e simili): T(th, ph, u) spessore pieno, hl tabella dell'attaccatura
function scalpGeo(T, hl, hat, nc = 64, n = 16, cols = null) {
  return radial(cols || columns(nc), (ph) => {
    const thl = hairline(hl, ph), cut = (th, u) => capR(hat, th, ph, u, rs(...u) + 0.002 + (T(th, ph, u) - 0.002) * edge(th, thl));
    return segs(ph, [[thl, n, cut], [thl + 0.012, 1, IN], [PI, 4, IN]], cut(0, [0, 1, 0]));
  });
}
const back = (ph, th) => Math.max(0, -Math.cos(ph)) * Math.sin(th);
const HAIRS = {
  corti: (hat) => scalpGeo((th, ph) => 0.01 + 0.008 * Math.max(0, Math.cos(th)) + 0.011 * back(ph, th), HL, hat),
  rasati: (hat) => scalpGeo(() => 0.0035, [[0, 0.64], [0.2, 0.45], [0.32, 0.17], [0.42, -0.06], [0.6, -0.17], [0.8, -0.4], [1, -0.48]], hat),
  spettinati: (hat) => scalpGeo((th, ph, u) => 0.014 + 0.01 * Math.max(0, Math.cos(th)) + 0.008 * back(ph, th) + bumpAt(TUFT, u), [[0, 0.5], [0.12, 0.42], [0.22, 0.38], [0.32, 0.12], [0.42, -0.1], [0.6, -0.2], [0.8, -0.42], [1, -0.5]], hat, 80, 20),
  ricci: (hat) => scalpGeo((th, ph, u) => 0.026 + 0.016 * Math.max(0, Math.cos(th)) + 0.01 * back(ph, th) + bumpAt(CURL, u), [[0, 0.52], [0.2, 0.36], [0.32, 0.08], [0.42, -0.14], [0.6, -0.22], [0.8, -0.45], [1, -0.52]], hat, 128, 36),
  coda: (hat) => scalpGeo((th, ph) => 0.006 + 0.003 * Math.max(0, Math.cos(th)), [[0, 0.6], [0.2, 0.42], [0.32, 0.15], [0.42, -0.08], [0.6, -0.18], [0.8, -0.36], [1, -0.42]], hat),
  riga: (hat) => rigaGeo(hat),
  lunghi: (hat) => bendable(longGeo(hat, { end: [[0.3, 0.075], [0.5, 0.0], [0.75, -0.05], [1, -0.07]], face: 0.31 * PI, fringe: false })),
  caschetto: (hat) => bendable(longGeo(hat, { end: [[0.3, 0.075], [0.5, 0.07], [1, 0.07]], face: 0.27 * PI, fringe: true })),
};
HAIRS.chignon = HAIRS.coda;
HAIRS.cresta = HAIRS.rasati;   // i lati rasati; la cresta è a parte

// riga di lato: la griglia ha i poli sui fianchi (asse x) perché la riga, a x costante, cada su una riga della griglia
function rigaGeo(hat) {
  const XP = 0.34, rot = (th, ph) => { const s = Math.sin(th); return [Math.cos(th), s * Math.sin(ph), s * Math.cos(ph)]; };   // th da +x
  const thl0 = (u) => tab(HL, Math.abs(Math.atan2(u[0], u[2])) / PI);   // attaccatura come nel taglio corto
  const T = (u) => {
    const big = sst(XP + 0.03, XP - 0.03, u[0]), near = Math.exp(-(((u[0] - XP) / 0.38) ** 2)), front = sst(-0.45, 0.1, u[2]);
    return 0.011 + 0.006 * Math.max(0, u[1]) + 0.011 * Math.max(0, -u[2]) * Math.sqrt(Math.max(0, 1 - u[1] * u[1])) + big * (0.011 * near * front + 0.005 * sst(0.3, 0.9, u[2]) * sst(0.4, 0.8, u[1])) + 0.002 * (1 - big);
  };
  const r = (u, ph) => {
    const lim = thl0(u), e = sst(lim, lim + 0.2, u[1]), pw = sst(-0.5, -0.25, u[2]) * sst(0.66, 0.42, u[2]) * sst(0.25, 0.42, u[1]), part = 1 - pw * (1 - sst(0.01, 0.036, Math.abs(u[0] - XP)));
    return capR(hat, Math.acos(u[1]), Math.atan2(u[0], u[2]), u, rs(...u) * (0.9 + 0.1 * e) + (T(u) * part - 0.0015 * (1 - part)) * e);
  };
  // colonne attorno all'asse x; righe dense vicino alla riga (th = acos(XP))
  const cols = columns(72), tp = Math.acos(XP), g = radial(cols, (ph) => {
    const o = [[0, 0]], S = [[tp - 0.05, 10], [tp - 0.012, 3], [tp, 2], [tp + 0.012, 2], [tp + 0.05, 3], [PI, 26]]; let a = 0;
    for (const [b, n] of S) { for (let j = 1; j <= n; j++) { const th = a + (b - a) * j / n; o.push([th, r(rot(th, ph), ph)]); } a = b; }
    o[0][1] = r([1, 0, 0], 0); o[o.length - 1][1] = r([-1, 0, 0], 0); return o;
  });
  // la griglia è costruita con i poli su y: la ruoto perché i poli finiscano su x (dir(th, ph) → rot(th, ph))
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) - C[0], y = p.getY(i) - C[1], z = p.getZ(i) - C[2]; p.setXYZ(i, C[0] + y, C[1] + x, C[2] + z); }
  g.index.array.reverse(); g.index.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

// capelli lunghi e caschetto: calotta, poi giù dritti fino a end (altezza della punta per |ph|/π), aperti sul viso
function longGeo(hat, O) {
  const thf = 0.012, hm = (ph) => 0.128 + 0.012 * Math.max(0, -Math.cos(ph));   // distanza orizzontale della parete
  const T = (th, ph) => 0.012 + 0.008 * Math.max(0, Math.cos(th)) + 0.006 * back(ph, th);
  const cols = columns(88, [-O.face, O.face, 0], true);
  return radial(cols, (ph) => {
    const a = Math.abs(ph), cl = (th, u, r) => capR(hat, th, ph, u, r);
    if (a < O.face) {   // sul viso: calotta con attaccatura (o frangia netta per il caschetto) e niente sotto
      const fr = O.fringe, thl = fr ? Math.acos(tab([[0, 0.4], [0.2, 0.36], [0.27, 0.3]], a / PI)) : hairline(HL, ph);
      const mid = Math.abs(ph) < 0.002 && !fr;   // riga in mezzo
      const cut = (th, u) => cl(th, u, rs(...u) + (fr ? 0.016 : 0.002) + ((fr ? 0.022 : mid ? -0.001 : T(th, ph)) - (fr ? 0.016 : 0.002)) * (fr ? 1 : edge(th, thl)));
      return segs(ph, [[thl, 18, cut], [thl + 0.01, 1, IN], [thl + 0.02, 6, IN], [thl + 0.03, 2, IN], [thl + 0.04, 1, IN], [PI, 4, IN]], cut(0, [0, 1, 0]));
    }
    const yend = tab(O.end, a / PI), H = hm(ph), dy = C[1] - yend;
    const tc = PI - Math.atan2(H, dy), ti = PI - Math.atan2(H - 0.024, dy);   // spigoli esterno e interno della punta
    const top = (th, u) => cl(th, u, Math.max(rs(...u) + T(th, ph), H / Math.max(0.5, Math.sin(th)) * sst(1.15, PI / 2, th)));
    const Hn = (th) => H * (1 - 0.07 * sst(PI / 2, tc, th));
    const wall = (th, u) => cl(th, u, Math.min(Hn(th) / Math.sin(th), Math.max(rs(...u) + 0.01, dy / Math.max(1e-3, -Math.cos(th)))));
    const bot = (th, u) => cl(th, u, Math.max(rs(...u) + 0.003, dy / Math.max(1e-3, -Math.cos(th))));
    return segs(ph, [[PI / 2, 18, top], [tc, 6, wall], [ti, 2, bot], [ti + 0.012, 1, IN], [ti + 0.02, 1, IN], [PI, 4, IN]], top(0, [0, 1, 0]));
  });
}

// a nuoto la testa va all'indietro (fino a -0.95 rad sul busto) e i capelli rigidi entrerebbero nella schiena: i capelli lunghi e la
// coda hanno una seconda forma (morph) che bend() dosa con l'inclinazione della testa. Capelli lunghi: la parte dietro e sotto la
// nuca (pesi da y e da z) girata indietro attorno a un perno sulla nuca, così resta stesa sulla schiena come in piedi (i lati un
// po' in fuori, sopra le spalle); coda: tutta girata attorno all'elastico, in diagonale verso la schiena. Numeri cercati perché
// niente entri nel busto o nel cappuccio più di quanto succede in piedi.
const BEND = { yA: 0.1, yB: 0.02, z0: -0.02, z1: 0.08, yP: 0.08, zP: -0.1, F: 0.95, sx: 0.3 };
const BENDT = { yA: 0.5, yB: 0.4, z0: -0.5, z1: -0.4, yP: 0.152, zP: -0.135, F: 0.7, sx: 0 };
function bendable(g, B = BEND) {
  const p = g.attributes.position, q = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), wy = sst(B.yA, B.yB, y), wz = sst(B.z0, B.z1, -z), f = B.F * wy * wz;
    const c = Math.cos(f), s = Math.sin(f), dy = y - B.yP, dz = z - B.zP;
    q[i * 3] = x * (1 + B.sx * wy * (1 - wz) * f); q[i * 3 + 1] = B.yP + dy * c - dz * s; q[i * 3 + 2] = B.zP + dy * s + dz * c;
  }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute(q, 3)); if (g.index) t.setIndex(g.index);
  t.computeVertexNormals(); if (!g.index) smoothish(t);   // normali come quelle della forma di partenza
  g.morphAttributes.position = [t.attributes.position]; g.morphAttributes.normal = [t.attributes.normal];
  g.computeBoundingSphere();   // anche la forma piegata (niente tagli ai bordi dello schermo)
  return g;
}

// ---------------------------------------------------------------- pezzi a parte: cresta, coda, chignon
// spazzata: anelli (punti in coordinate locali [x, y, z]) uniti in sequenza, chiusi in testa e in coda
function sweep(rings) {
  const n = rings[0].length, pos = [], idx = [];
  for (const R of rings) for (const p of R) pos.push(...p);
  const m = rings.length; for (let k = 0; k < m - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = (k + 1) * n + (i + 1) % n, d = (k + 1) * n + i; idx.push(a, b, c, a, c, d); }
  const cap = (k, flip) => { const c0 = pos.length / 3, q = rings[k].reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]); pos.push(...q); for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; if (flip) idx.push(c0, a, b); else idx.push(c0, b, a); } };
  cap(0, false); cap(m - 1, true);
  return solid(pos, idx);
}
// solido chiuso: facce girate verso fuori (volume con segno positivo), normali morbide dove le facce sono poco angolate
function solid(pos, idx) {
  let v = 0; for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return smoothish(ng);
}
// normali morbide tra facce poco angolate (i bordi vivi restano vivi)
function smoothish(g) {
  const p = g.attributes.position, n = g.attributes.normal, key = (i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  const M = new Map(); for (let i = 0; i < p.count; i++) { const k = key(i); (M.get(k) || M.set(k, []).get(k)).push(i); }
  const out = new Float32Array(n.count * 3);
  for (const L of M.values()) for (const i of L) {
    let x = 0, y = 0, z = 0; for (const j of L) { const d = n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j); if (d > 0.5) { x += n.getX(j); y += n.getY(j); z += n.getZ(j); } }
    const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); g.computeBoundingSphere(); return g;
}
// cresta: lama sulla linea di mezzo, dalla fronte alla nuca, a punte
const crestGeo = () => geo('crest', () => {
  const R = [], N = 44;
  for (let k = 0; k <= N; k++) {
    const s = k / N, al = -0.27 * PI + s * 0.98 * PI, u = [0, Math.cos(al), Math.sin(-al)], b = rs(...u) - 0.004;
    const saw = 1 - 0.32 * Math.abs(((s * 6.5) % 1) - 0.5) * 2, h = (0.012 + 0.05 * Math.sin(Math.min(1, s * 1.6 + 0.12) * PI * 0.62) * (1 - 0.55 * s)) * saw * sst(0, 0.06, s) * sst(1, 0.9, s) + 0.004;
    const w = 0.026 * (1 - 0.4 * s) + 0.005, o = (x, d) => [x, C[1] + u[1] * (b + d), C[2] + u[2] * (b + d)];
    R.push([o(-w, 0), o(-w * 0.55, h * 0.62), o(-0.0035, h), o(0.0035, h), o(w * 0.55, h * 0.62), o(w, 0)]);
  }
  return sweep(R);
});
// coda: elastico e ciocca che scende dietro la nuca
const tailGeo = () => geo('tail', () => {
  const path = [[0, 0.158, -0.13], [0, 0.135, -0.162], [0, 0.085, -0.178], [0, 0.025, -0.18], [0, -0.035, -0.168], [0, -0.075, -0.15]], N = 30, R = [];
  const at = (s) => { const f = s * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), t = f - i, a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(path.length - 1, i + 2)];
    const cr = (k) => 0.5 * ((2 * b[k]) + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t); return [cr(0), cr(1), cr(2)]; };
  for (let k = 0; k <= N; k++) {
    const s = k / N, p = at(s), q = at(Math.min(1, s + 0.01)), p0 = at(Math.max(0, s - 0.01)), t = [q[0] - p0[0], q[1] - p0[1], q[2] - p0[2]], l = Math.hypot(...t);
    const T = [t[0] / l, t[1] / l, t[2] / l], X = [1, 0, 0], Y = [T[1] * X[2] - T[2] * X[1], T[2] * X[0] - T[0] * X[2], T[0] * X[1] - T[1] * X[0]];
    const rad = (s < 0.12 ? 0.022 + 0.08 * s : 0.032 * (1 - 0.72 * Math.pow((s - 0.12) / 0.88, 1.3))) * (k === N ? 0.4 : 1), ring = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, cx = Math.cos(a) * rad * 1.15, cy = Math.sin(a) * rad * 0.8; ring.push([p[0] + X[0] * cx + Y[0] * cy, p[1] + X[1] * cx + Y[1] * cy, p[2] + X[2] * cx + Y[2] * cy]); }
    R.push(ring);
  }
  return bendable(sweep(R), BENDT);
});
const bunGeo = () => geo('bun', () => { const g = new THREE.SphereGeometry(0.05, 14, 10); g.scale(1, 0.82, 0.78); g.translate(0, 0.228, -0.135); return g; });
const tieGeo = (k) => geo('tie' + k, () => { const g = new THREE.TorusGeometry(k === 'bun' ? 0.034 : 0.021, 0.007, 6, 14); if (k === 'bun') { g.rotateX(PI / 2 - 0.9); g.translate(0, 0.205, -0.112); } else { g.rotateX(0.55); g.translate(0, 0.152, -0.135); } return g; });

// ---------------------------------------------------------------- cappelli
function hatGeo(h) {
  return geo('hat:' + h, () => radial(columns(72), (ph) => {
    const [tr] = rimAt(h, ph), F = HATDEF[h].F, dome = (th, u) => exitT(F, u);
    return segs(ph, [[tr, 16, dome], [tr + 0.01, 1, IN], [PI, 3, IN]], dome(0, [0, 1, 0]));
  }));
}
// striscia lungo il bordo della tesa: per ogni ph il punto del bordo, verso fuori di out (orizzontale) e giù di drop; spessore th
function rimStrip(h, ph0, ph1, n, out, drop, th, up = 0) {
  const R = [];
  for (let k = 0; k <= n; k++) {
    const ph = ph0 + (ph1 - ph0) * k / n, [tr, rr] = rimAt(h, ph), u = dir(tr, ph), p = [C[0] + u[0] * rr, C[1] + u[1] * rr, C[2] + u[2] * rr];
    const hx = Math.sin(ph), hz = Math.cos(ph), o = out(ph), d = drop(ph), q = [p[0] + hx * o, p[1] - d, p[2] + hz * o];
    const pi = [p[0] - hx * 0.004, p[1] + up, p[2] - hz * 0.004];
    R.push([pi, q, [q[0], q[1] - th, q[2]], [pi[0], pi[1] - th, pi[2]]]);
  }
  return sweep(R);
}
// pezzi di ogni cappello: [geometria, materiale ('hat' o 'hat2')]
const HATP = {
  visiera: () => [[hatGeo('visiera'), 'hat'],
    [geo('brim:v', () => rimStrip('visiera', -0.37 * PI, 0.37 * PI, 24, (ph) => 0.105 * Math.pow(Math.cos(ph * 1.25), 0.6), (ph) => 0.032 * Math.cos(ph * 1.25) ** 2, 0.008, 0.002)), 'hat'],
    [geo('btn:v', () => { const g = new THREE.SphereGeometry(0.011, 8, 5); g.translate(0, exitT(HATDEF.visiera.F, [0, 1, 0]) + C[1] - 0.002, -0.004); return g; }), 'hat']],
  lana: () => [[hatGeo('lana'), 'hat'], [geo('cuff:l', () => rimBand('lana', 0.046, 0.009)), 'hat']],
  paglia: () => [[hatGeo('paglia'), 'hat'], [geo('band:p', () => rimBand('paglia', 0.032, 0.0035)), 'hat2'],
    [geo('brim:p', () => rimStrip('paglia', -PI, PI, 64, () => 0.105, () => 0.012, 0.007, 0.0)), 'hat']],
  coppola: () => [[hatGeo('coppola'), 'hat'], [geo('brim:c', () => rimStrip('coppola', -0.32 * PI, 0.32 * PI, 18, (ph) => 0.048 * Math.pow(Math.cos(ph * 1.45), 0.7), (ph) => 0.02 * Math.cos(ph * 1.45) ** 2, 0.008, 0.0)), 'hat']],
};
// fascia sopra la tesa (risvolto del berretto, nastro del cappello): alta hgt, sporge di out dalla cupola
function rimBand(h, hgt, out) {
  return radial(columns(72), (ph) => {
    const [tr, rr] = rimAt(h, ph), F = HATDEF[h].F, u0 = dir(tr, ph), y0 = C[1] + u0[1] * rr;
    let a = 0, b = tr; for (let i = 0; i < 24; i++) { const m = (a + b) / 2, u = dir(m, ph), t = exitT(F, u); if (C[1] + u[1] * t - y0 > hgt) a = m; else b = m; }
    const band = (th, u) => exitT(F, u) + out, inn = (th, u) => exitT(F, u) - 0.003;
    return segs(ph, [[b - 0.03, 2, IN], [b - 0.006, 1, inn], [b, 1, band], [tr - 0.0005, 4, band], [tr + 0.003, 1, IN], [PI, 2, IN]], IN(0, [0, 1, 0]));   // sopra la fascia: dentro la testa
  });
}

// ---------------------------------------------------------------- barbe: zone del viso [th inizio, th fine, spessore] per colonna
function beardGeo(k, thin) {
  return geo('beard:' + k + thin, () => radial(columns(84), (ph) => {
    const a = Math.abs(ph) / PI, Z = BEARDS[k](a);   // due zone al più: [[t0, t1, T], [t0, t1, T]] (null = assente)
    const S = []; let prev = 1.9;
    const zs = Z.map((z) => { const o = z || [prev + 0.03, prev + 0.03, 0]; prev = o[1]; return o; });
    for (const [t0, t1, T] of zs) {
      const thick = (th, u) => T > 0 ? rs(...u) + 0.0015 + ((thin ? 0.0022 : T * (1 - 0.55 * sst(t0 + 0.3, t0, th) * sst(0.08, 0.3, a))) - 0.0015) * sst(0, thin ? 0.05 : 0.09, th - t0) * sst(0, 0.05, t1 - th) : IN(th, u);
      S.push([t0 - 0.008, 2, IN], [t0, 1, T > 0 ? thick : IN], [t1, 12, thick], [t1 + 0.008, 1, IN]);
    }
    S.push([PI, 3, IN]);
    let th0 = 0; for (const s of S) { s[0] = Math.max(s[0], th0 + 1e-4); th0 = s[0]; }
    return segs(ph, S, IN(0, [0, 1, 0]));
  }));
}
// zone per a = |ph|/π (0 davanti, 0.5 di lato). Riferimenti: labbro superiore th ≈ 2.0-2.15, mento 2.45-2.6, sotto il mento 2.75
const BEARDS = {
  piena: (a) => a > 0.56 ? [null, null] : [[tab([[0, 2.0], [0.1, 2.03], [0.25, 1.86], [0.4, 1.68], [0.5, 1.6], [0.56, 1.62]], a), tab([[0, 2.78], [0.3, 2.68], [0.45, 2.42], [0.56, 1.64]], a),
    0.006 + 0.019 * sst(0.42, 0.05, a)], null],
  barbetta: (a) => a > 0.55 ? [null, null] : [[tab([[0, 2.0], [0.1, 2.06], [0.25, 1.97], [0.4, 1.8], [0.5, 1.7], [0.55, 1.72]], a), tab([[0, 2.74], [0.3, 2.64], [0.45, 2.4], [0.55, 1.68]], a), 1], null],
  baffi: (a) => a > 0.185 ? [null, null] : [[tab([[0, 1.975], [0.1, 2.0], [0.15, 2.07], [0.185, 2.2]], a), tab([[0, 2.1], [0.1, 2.14], [0.15, 2.22], [0.185, 2.215]], a), 0.012 - 0.006 * sst(0.08, 0.185, a)], null],
  pizzetto: (a) => a > 0.15 ? [null, null] : [[tab([[0, 2.0], [0.12, 2.03], [0.15, 2.12]], a), tab([[0, 2.12], [0.1, 2.15], [0.13, 2.35], [0.15, 2.4]], a), 0.008],
    a > 0.13 ? null : [tab([[0, 2.29], [0.1, 2.31], [0.13, 2.36]], a), tab([[0, 2.72], [0.1, 2.62], [0.13, 2.4]], a), 0.013 + 0.006 * sst(0.1, 0, a)]],
};

// ---------------------------------------------------------------- occhiali
function merge(list) {
  const P = [], N = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.computeBoundingSphere(); return g;
}
const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g; };
// cornice di una lente: rettangolo arrotondato (larghezza w, altezza h) come anello sottile, centrato e inclinato verso le tempie
function rrect(w, h, r, n = 4) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
const LENS = { x: 0.046, y: 0.19, z: 0.124, w: 0.054, h: 0.036, yaw: 0.3, r: 0.014 };
const glassesGeo = (k) => geo('gl:' + k, () => {
  const L = LENS, parts = [], fw = k === 'sole' ? 0.006 : 0.004;
  for (const sx of [-1, 1]) {
    const sh = rrect(L.w + fw * 2, L.h + fw * 2, L.r + fw), hole = rrect(L.w, L.h, L.r); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -0.0025);
    if (k === 'sole') { const top = box(L.w + 0.006, 0.006, 0.007, 0, L.h / 2 + 0.003, 0); parts.push(top.rotateY(sx * L.yaw).translate(sx * L.x, L.y, L.z)); }
    g.rotateY(sx * L.yaw); g.translate(sx * L.x, L.y, L.z); parts.push(g);
    const ex = sx * (L.x + Math.cos(L.yaw) * (L.w / 2 + fw)), ez = L.z - Math.sin(L.yaw) * (L.w / 2 + fw);
    parts.push(box(0.044, 0.007, 0.006, (ex + sx * 0.1135) / 2, L.y + 0.008, (ez + 0.088) / 2, 0, -sx * Math.atan2(0.1135 - Math.abs(ex), ez - 0.088), 0));   // cerniera
    parts.push(box(0.005, 0.007, 0.13, sx * 0.1135, L.y + 0.008, 0.024));   // stanghetta
    parts.push(box(0.005, 0.02, 0.007, sx * 0.1135, L.y - 0.002, -0.042, 0.5, 0, 0));   // dietro l'orecchio
  }
  parts.push(box(0.024, 0.006, 0.005, 0, L.y + 0.006, L.z + 0.008));   // ponte
  return merge(parts);
});
const lensGeo = () => geo('lens', () => { const L = LENS, P = []; for (const sx of [-1, 1]) { const g = new THREE.ShapeGeometry(rrect(L.w, L.h, L.r), 4); g.rotateY(sx * L.yaw); g.translate(sx * L.x, L.y, L.z + 0.001); P.push(g); } return merge(P); });

// ---------------------------------------------------------------- vestiti (pezzi sopra le scatole del corpo; busto: x ±0.21, y 0.02..0.46, z ±0.115)
const FZ = 0.1165;   // davanti al busto
// anello attorno al collo (profilo [r, y] chiuso), da ph0 a ph1 (ph 0 davanti)
function lathe(prof, ph0, ph1, n, sx = 1, sz = 1) {
  const R = []; for (let k = 0; k <= n; k++) { const ph = ph0 + (ph1 - ph0) * k / n; R.push(prof.map(([r, y]) => [Math.sin(ph) * r * sx, y, Math.cos(ph) * r * sz])); }
  if (ph1 - ph0 >= 2 * PI - 1e-6) R.pop();
  return ph1 - ph0 >= 2 * PI - 1e-6 ? ringSweep(R) : sweep(R);
}
function ringSweep(R) {   // come sweep ma chiuso in giro (niente tappi)
  const n = R[0].length, m = R.length, pos = [], idx = [];
  for (const r of R) for (const p of r) pos.push(...p);
  for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = ((k + 1) % m) * n + (i + 1) % n, d = ((k + 1) % m) * n + i; idx.push(a, b, c, a, c, d); }
  return solid(pos, idx);
}
// scollo tondo largo 2w e profondo d sul davanti (o dietro) del busto
const scoop = (w, d, z, backSide) => { const s = new THREE.Shape(); s.moveTo(-w, 0.462); s.lineTo(w, 0.462); s.absellipse(0, 0.462, w, d, 0, -PI, true); const g = new THREE.ShapeGeometry(s, 8); if (backSide) g.rotateY(PI); g.translate(0, 0, z); return g; };
const tri = (pts, z) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); const g = new THREE.ShapeGeometry(s); g.translate(0, 0, z); return g; };
// pezzo del vestito: [geometria, materiale, dove: 'chest' | 'hips' | 'la' … 'rk' (gruppi di J)]
const CLOTH = {
  // colletto della polo (ripiegato) e della camicia (con le punte)
  collarPolo: () => [[geo('c:polo', () => lathe([[0.058, 0.445], [0.066, 0.445], [0.083, 0.468], [0.078, 0.503], [0.06, 0.503]], 0.07, 2 * PI - 0.07, 28)), 'top', 'chest'],
    [geo('pl:polo', () => merge([box(0.034, 0.1, 0.004, 0, 0.41, FZ), box(0.008, 0.008, 0.004, 0, 0.42, FZ + 0.003), box(0.008, 0.008, 0.004, 0, 0.385, FZ + 0.003)])), 'trim', 'chest']],
  collarShirt: () => [[geo('c:shirt', () => merge([lathe([[0.057, 0.44], [0.064, 0.44], [0.066, 0.5], [0.059, 0.5]], 0.12, 2 * PI - 0.12, 28),
    tri([[0.008, 0.452], [0.062, 0.462], [0.03, 0.414]], FZ + 0.002), tri([[-0.008, 0.452], [-0.03, 0.414], [-0.062, 0.462]], FZ + 0.002)])), 'top', 'chest'],
    [geo('pl:shirt', () => merge([box(0.026, 0.42, 0.004, 0, 0.235, FZ), ...[0.4, 0.32, 0.24, 0.16, 0.08].map((y) => box(0.008, 0.008, 0.004, 0, y, FZ + 0.003))])), 'trim', 'chest']],
  // canotta: scollo e giro manica di pelle
  tank: () => [[geo('tank', () => merge([scoop(0.075, 0.07, FZ), scoop(0.075, 0.05, -FZ, true), box(0.136, 0.006, 0.234, 0, 0.462, 0),
    ...[-1, 1].map((s) => box(0.07, 0.006, 0.234, s * 0.176, 0.462, 0)), ...[-1, 1].map((s) => box(0.005, 0.1, 0.17, s * 0.2115, 0.41, 0))])), 'skin', 'chest']],
  // felpa: cappuccio sulle spalle, tasca, lacci, fondo e polsini a coste
  hoodie: () => [[geo('hood', () => merge([lathe([[0.062, 0.455], [0.1, 0.45], [0.128, 0.475], [0.112, 0.515], [0.072, 0.505]], 0.45 * PI, 1.55 * PI, 18),
    (() => { const g = new THREE.SphereGeometry(0.1, 12, 8, 0, 2 * PI, 0, 0.62 * PI); g.rotateX(PI); g.scale(1.05, 1.15, 0.2); g.translate(0, 0.47, -0.118); return g; })()])), 'top', 'chest'],
    [geo('hoodT', () => merge([box(0.25, 0.11, 0.008, 0, 0.1, FZ + 0.002), box(0.425, 0.045, 0.235, 0, 0.042, 0)])), 'trim', 'chest'],
    [geo('hoodS', () => merge([box(0.007, 0.11, 0.006, -0.035, 0.39, FZ + 0.004), box(0.007, 0.1, 0.006, 0.035, 0.395, FZ + 0.004)])), 'cord', 'chest'],
    [geo('cuff', () => box(0.092, 0.035, 0.092, 0, -0.235, 0)), 'trim', 'lf'], [geo('cuff', () => box(0.092, 0.035, 0.092, 0, -0.235, 0)), 'trim', 'rf']],
  // giacca aperta sulla maglietta: apertura davanti, revers, colletto dietro, fondo sui fianchi
  jacket: () => [[geo('j:open', () => merge([box(0.1, 0.36, 0.004, 0, 0.2, FZ), tri([[-0.05, 0.38], [0.05, 0.38], [0.045, 0.46], [-0.045, 0.46]], FZ)])), 'top2', 'chest'],
    [geo('j:lap', () => merge([box(0.034, 0.17, 0.006, -0.072, 0.37, FZ + 0.002, 0, 0, -0.28), box(0.034, 0.17, 0.006, 0.072, 0.37, FZ + 0.002, 0, 0, 0.28),
      lathe([[0.062, 0.44], [0.075, 0.44], [0.086, 0.5], [0.074, 0.505]], 0.32 * PI, 1.68 * PI, 18)])), 'top', 'chest'],
    [geo('j:hem', () => merge([box(0.145, 0.12, 0.236, -0.123, 0.065, 0), box(0.145, 0.12, 0.236, 0.123, 0.065, 0), box(0.11, 0.12, 0.02, 0, 0.065, -0.108)])), 'top', 'hips'],
    [geo('j:hemI', () => box(0.104, 0.12, 0.004, 0, 0.065, 0.1055)), 'top2', 'hips']],   // dietro la cintura (davanti a 0.11)
  // giubbotto di pelle: chiuso con la zip, colletto, fascia in vita, poca maglietta allo scollo
  leather: () => [[geo('l:v', () => tri([[-0.045, 0.46], [0.045, 0.46], [0.012, 0.36], [-0.012, 0.36]], FZ)), 'top2', 'chest'],
    [geo('l:zip', () => merge([box(0.007, 0.33, 0.004, 0.012, 0.2, FZ + 0.001), box(0.012, 0.02, 0.006, 0.012, 0.355, FZ + 0.003)])), 'metal', 'chest'],
    [geo('l:col', () => merge([lathe([[0.062, 0.44], [0.078, 0.44], [0.09, 0.505], [0.076, 0.51]], 0.18 * PI, 1.82 * PI, 20), box(0.426, 0.045, 0.236, 0, 0.042, 0),
      box(0.03, 0.12, 0.006, -0.06, 0.4, FZ + 0.002, 0, 0, -0.45), box(0.03, 0.12, 0.006, 0.07, 0.4, FZ + 0.002, 0, 0, 0.45)])), 'shiny', 'chest'],
    [geo('l:cuff', () => box(0.092, 0.04, 0.092, 0, -0.235, 0)), 'shiny', 'lf'], [geo('l:cuff', () => box(0.092, 0.04, 0.092, 0, -0.235, 0)), 'shiny', 'rf']],
  // giacca elegante: camicia e cravatta nello scollo a V, revers, bottoni, polsini della camicia, fondo sui fianchi
  suit: () => [[geo('s:v', () => tri([[-0.062, 0.462], [0.062, 0.462], [0.0, 0.25]], FZ)), 'top2', 'chest'],
    [geo('s:tie', () => merge([tri([[-0.013, 0.452], [0.013, 0.452], [0.009, 0.43], [-0.009, 0.43]], FZ + 0.002), tri([[-0.009, 0.43], [0.009, 0.43], [0.02, 0.28], [0.0, 0.262], [-0.02, 0.28]], FZ + 0.0015)])), 'tie', 'chest'],
    [geo('s:lap', () => merge([lathe([[0.06, 0.44], [0.068, 0.44], [0.075, 0.5], [0.066, 0.505]], 0.1 * PI, 1.9 * PI, 20),
      box(0.036, 0.235, 0.006, -0.046, 0.352, FZ + 0.002, 0, 0, 0.29), box(0.036, 0.235, 0.006, 0.046, 0.352, FZ + 0.002, 0, 0, -0.29)])), 'top', 'chest'],
    [geo('s:btn', () => merge([box(0.012, 0.012, 0.004, 0, 0.215, FZ + 0.002), box(0.012, 0.012, 0.004, 0, 0.14, FZ + 0.002)])), 'btn', 'chest'],
    [geo('s:hem', () => box(0.384, 0.13, 0.236, 0, 0.06, 0)), 'top', 'hips'],
    [geo('s:cuff', () => box(0.089, 0.02, 0.089, 0, -0.252, 0)), 'top2', 'lf'], [geo('s:cuff', () => box(0.089, 0.02, 0.089, 0, -0.252, 0)), 'top2', 'rf']],
  shirtCuff: () => [[geo('sh:cuff', () => box(0.09, 0.03, 0.09, 0, -0.24, 0)), 'trim', 'lf'], [geo('sh:cuff', () => box(0.09, 0.03, 0.09, 0, -0.24, 0)), 'trim', 'rf']],
  // pantaloni: cintura con fibbia; bermuda: orlo sopra il ginocchio; tuta: strisce sui fianchi e polsini alle caviglie
  belt: () => [[geo('belt', () => box(0.368, 0.03, 0.22, 0, 0.1, 0)), 'bot2', 'hips'], [geo('buckle', () => box(0.034, 0.026, 0.006, 0, 0.1, 0.111)), 'metal', 'hips']],
  bermuda: () => [[geo('bermH', () => box(0.165, 0.07, 0.165, 0, -0.395, 0.002)), 'pants', 'll'], [geo('bermH', () => box(0.165, 0.07, 0.165, 0, -0.395, 0.002)), 'pants', 'rl']],
  track: () => [[geo('trkT-', () => box(0.004, 0.42, 0.026, -0.077, -0.22, 0)), 'bot2', 'll'], [geo('trkT+', () => box(0.004, 0.42, 0.026, 0.077, -0.22, 0)), 'bot2', 'rl'],
    [geo('trkS-', () => box(0.004, 0.33, 0.022, -0.0645, -0.18, 0)), 'bot2', 'lk'], [geo('trkS+', () => box(0.004, 0.33, 0.022, 0.0645, -0.18, 0)), 'bot2', 'rk'],
    [geo('trkC', () => box(0.134, 0.035, 0.134, 0, -0.38, 0)), 'shin', 'lk'], [geo('trkC', () => box(0.134, 0.035, 0.134, 0, -0.38, 0)), 'shin', 'rk']],
};
// scarpe (nel gruppo del polpaccio: la base della scarpa da ginnastica è a y -0.435, lunga 0.27, avanti 0.055)
function taper(w, h, d, x, y, z, k = 0.75) { const g = new THREE.BoxGeometry(w, h, d, 1, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = sst(0, d / 2, p.getZ(i)); p.setX(i, p.getX(i) * (1 - (1 - k) * f)); if (p.getY(i) > 0) p.setY(i, p.getY(i) - h * 0.45 * f); } g.computeVertexNormals(); g.translate(x, y, z); return g; }
const SHOEP = {
  // la suola sporge un filo sotto la scarpa di base (fondo a -0.48): due facce sullo stesso piano sfarfallano
  ginnastica: () => [[geo('sh:sole', () => box(0.122, 0.03, 0.282, 0, -0.4665, 0.055)), 'sole']],
  eleganti: () => [[geo('sh:el', () => taper(0.104, 0.075, 0.27, 0, -0.44, 0.06, 0.8)), 'shoe'], [geo('sh:elS', () => merge([box(0.108, 0.012, 0.272, 0, -0.474, 0.06), box(0.1, 0.022, 0.061, 0, -0.465, -0.0455)])), 'sole']],
  stivali: () => [[geo('sh:st', () => merge([taper(0.124, 0.095, 0.275, 0, -0.432, 0.058, 0.85), box(0.142, 0.19, 0.142, 0, -0.33, 0)])), 'shoe'], [geo('sh:stS', () => box(0.128, 0.022, 0.284, 0, -0.469, 0.058)), 'sole']],
  sandali: () => [[geo('sh:sk', () => taper(0.1, 0.055, 0.25, 0, -0.44, 0.06, 0.8)), 'skin'], [geo('sh:sdS', () => box(0.112, 0.022, 0.272, 0, -0.469, 0.058)), 'sole'],
    [geo('sh:sd', () => merge([box(0.106, 0.014, 0.032, 0, -0.43, 0.12), box(0.106, 0.016, 0.03, 0, -0.418, 0.02)])), 'shoe']],
};

// ---------------------------------------------------------------- montaggio
const NOSHADOW = new Set(['lens', 'frame', 'btn', 'metal', 'cord', 'tie', 'top2', 'skin', 'bot2', 'sole', 'trim']);
// i pezzi di un aspetto (già normalizzato): want(chiave, () => [[geometria, materiale, gruppo di J?], …]); il gruppo manca per
// quelli della testa che il casco nasconde (capelli, cappelli, occhiali)
function pieces(L, want) {
  // ---- capelli e barba (sotto il cappello i capelli sono schiacciati: un'altra geometria)
  const hat = L.hat !== 'nessuno' ? L.hat : '';
  if (L.hair !== 'calvo') {
    const buzz = L.hair === 'rasati' || L.hair === 'cresta', k = 'h:' + L.hair + ':' + hat;
    want(k, () => [[geo(k, () => HAIRS[L.hair](hat)), buzz ? 'hairB' : 'hair']]);
    if (L.hair === 'cresta' && !hat) want('crest', () => [[crestGeo(), 'hair']]);
    if (L.hair === 'coda') want('tail', () => [[tailGeo(), 'hair'], [tieGeo('tail'), 'btn']]);
    if (L.hair === 'chignon' && !hat) want('bun', () => [[bunGeo(), 'hair'], [tieGeo('bun'), 'btn']]);
  }
  if (L.beard !== 'nessuna') { const thin = L.beard === 'barbetta'; want('b:' + L.beard, () => [[beardGeo(thin ? 'barbetta' : L.beard, thin), thin ? 'beardB' : 'beard', 'head']]); }
  // ---- cappello e occhiali
  if (hat) want('hat:' + hat, HATP[hat]);
  if (L.glasses !== 'nessuno') want('gl:' + L.glasses, () => [[glassesGeo(L.glasses), 'frame'], [lensGeo(), 'lens']]);
  // ---- sopra, sotto, scarpe (la base è la scarpa da ginnastica di sempre)
  const top = L.top, CT = { canotta: ['tank'], polo: ['collarPolo'], camicia: ['collarShirt', 'shirtCuff'], felpa: ['hoodie'], giacca: ['jacket'], pelle: ['leather'], elegante: ['suit'] }[top] || [];
  for (const c of CT) want(c, CLOTH[c]);
  if (L.bottom === 'pantaloni' || L.bottom === 'eleganti') want('belt', CLOTH.belt);
  if (L.bottom === 'bermuda') want('bermuda', CLOTH.bermuda);
  if (L.bottom === 'tuta') want('track', CLOTH.track);
  for (const ft of ['lk', 'rk']) want('sh:' + L.shoes + ft, () => SHOEP[L.shoes]().map(([g, m]) => [g, m, ft]));
}
// pezzi preparati in anticipo, uno per volta quando il browser è libero (warm): coda comune a tutti i modelli
const WARMQ = [], WARMK = new Set();
let warming = false;
function pump() {
  if (warming || !WARMQ.length) return;
  warming = true;
  const idle = typeof requestIdleCallback === 'function' ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(() => f({ timeRemaining: () => 0 }), 40);
  const step = (d) => {
    try { do { const q = WARMQ.shift(); if (!q) break; WARMK.delete(q[0]); q[1](); } while (WARMQ.length && d.timeRemaining() > 12); }   // un pezzo alla volta (5-40 ms l'uno)
    finally { if (WARMQ.length) idle(step); else warming = false; }
  };
  idle(step);
}
// J: gruppi e mesh del modello (js/foot.js); M: i suoi materiali; hair: gruppo sulla testa che il casco nasconde (capelli, cappelli, occhiali)
export function dress(J, M, hair) {
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  Object.assign(M, { hairB: lam('#6b5a4e'), beard: lam('#3a2a20'), beardB: lam('#7b6250'), top2: lam('#e9e8e3'), tie: lam('#5a1e28'), trim: lam('#2f6db5'), cord: lam('#e8e6e0'),
    btn: lam('#1a1a1c'), bot2: lam('#3a2616'), sole: lam('#eeeeea'), hat: lam('#1f2a44'), hat2: lam('#1e1e20'), metal: new THREE.MeshPhongMaterial({ color: '#b9bbbf', shininess: 60, specular: '#666666' }),
    frame: new THREE.MeshPhongMaterial({ color: '#141414', shininess: 70, specular: '#555555' }), lens: new THREE.MeshPhongMaterial({ color: '#14181c', shininess: 110, specular: '#9a9a9a', transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    shiny: new THREE.MeshPhongMaterial({ color: '#17171a', shininess: 34, specular: '#3a3a3a' }) });
  const find = (g, s) => g.children.find((o) => o.isMesh && o.userData.s === s);
  const skull = J.head.children.find((o) => o.isMesh && o.geometry.type === 'SphereGeometry');
  if (skull) skull.geometry = geo('skull', () => new THREE.SphereGeometry(0.118, 32, 24));
  const B = { chest: J.chestM, sleeves: [find(J.la, 'sleeve'), find(J.ra, 'sleeve')], fores: [find(J.lf, 'fore'), find(J.rf, 'fore')], shoes: [find(J.lk, 'shoe'), find(J.rk, 'shoe')] };
  const P = new Map(), on = new Set(), BENT = [];
  let bk = -1;   // piega dei capelli lunghi di ora (bend)
  // un pezzo: mesh create alla prima richiesta, poi riusate
  const want = (key, list) => {
    let ms = P.get(key);
    if (!ms) {
      ms = list().map(([g, m, where]) => { const o = new THREE.Mesh(g, M[m]); o.castShadow = !NOSHADOW.has(m); o.userData.m = m; o.userData.k = key; (where ? J[where] : hair).add(o); if (g.morphAttributes.position) { BENT.push(o); o.morphTargetInfluences[0] = Math.max(0, bk); } return o; });
      P.set(key, ms);
    }
    on.add(key);
  };
  const tmp = new THREE.Color(), skinC = new THREE.Color();
  let cur = null;
  function setLook(L0) {
    const L = normLook(L0); cur = L; on.clear();
    pieces(L, want);
    // ---- colori: pelle, capelli e barba
    skinC.set(L.skin); M.skin.color.copy(skinC);
    M.hair.color.set(L.hairC); M.hairB.color.set(L.hairC).lerp(skinC, 0.3);
    const bc = L.beardC || L.hairC; M.beard.color.set(bc); M.beardB.color.set(bc).lerp(skinC, 0.36);
    // ---- cappello e occhiali
    if (L.hat !== 'nessuno') { M.hat.color.set(L.hatC); M.hat2.color.set(L.hat2C); const fs = L.hat === 'lana' || L.hat === 'paglia'; if (M.hat.flatShading !== fs) { M.hat.flatShading = fs; M.hat.needsUpdate = true; } }
    if (L.glasses !== 'nessuno') {
      M.frame.color.set(L.glassesC); M.lens.color.set(L.glasses2C); const sun = L.glasses === 'sole';
      M.lens.opacity = sun ? 0.92 : 0.22; M.lens.depthWrite = sun; M.lens.specular.set(sun ? '#9a9a9a' : '#ffffff');
    }
    // ---- sopra: busto, maniche, avambracci
    const top = L.top, tc = L.topC, long = top === 'camicia' || top === 'felpa' || top === 'giacca' || top === 'pelle' || top === 'elegante', leather = top === 'pelle';
    M.shirt.color.set(tc); M.sleeve.color.set(top === 'canotta' ? L.skin : tc); M.fore.color.set(long ? tc : L.skin);
    M.shiny.color.set(tc);
    B.chest.material = leather ? M.shiny : M.shirt; for (const s of B.sleeves) s.material = leather ? M.shiny : M.sleeve; for (const f of B.fores) f.material = leather ? M.shiny : M.fore;
    M.top2.color.set(L.top2C); M.tie.color.set(L.tieC); M.trim.color.set(tc).multiplyScalar(top === 'camicia' ? 0.93 : 0.8); M.cord.color.set(tmp.set(tc).getHSL({}).l > 0.6 ? '#3a3a3c' : '#e8e6e0');
    M.btn.color.set(top === 'elegante' ? '#141416' : '#202022');
    // ---- sotto e scarpe
    const bc2 = L.bottomC; M.pants.color.set(bc2); M.thigh.color.set(bc2); M.shin.color.set(L.bottom === 'bermuda' ? L.skin : bc2); M.bot2.color.set(L.bottom2C);
    M.shoe.color.set(L.shoesC); M.sole.color.set(L.shoes2C);
    for (const s of B.shoes) s.visible = L.shoes === 'ginnastica';
    // ---- mostra solo i pezzi di questo aspetto
    for (const [k, ms] of P) { const v = on.has(k); for (const o of ms) o.visible = v; }
    return L;
  }
  // prepara le geometrie degli aspetti che un menu potrà mostrare (un negozio appena aperto: i tagli col cappello di ora, i cappelli
  // col taglio di ora…), un pezzo alla volta quando il browser è libero: così la prima anteprima non scatta. Non cambia l'aspetto.
  function warm(list) {
    for (const L0 of [].concat(list || [])) pieces(normLook(L0), (key, f) => { if (!P.has(key) && !WARMK.has(key)) { WARMK.add(key); WARMQ.push([key, f]); } });
    pump();
    return WARMQ.length;
  }
  // a: rotazione x della testa sul busto (negativa all'indietro): i capelli lunghi si piegano (bendable)
  function bend(a) { const k = Math.min(1, Math.max(0, -a / 0.95)); if (k === bk || (Math.abs(k - bk) < 0.004 && k > 0 && k < 1)) return; bk = k; for (const o of BENT) o.morphTargetInfluences[0] = k; }
  M.top = M.shirt;
  return { setLook, look: () => cur, warm, bend };
}
// per le prove: le geometrie (capelli e cappelli) e i volumi dei cappelli
export const WEAR = { HAIRS, HATDEF, HATP, BEARDS, rimAt, exitT, rs, dir, C, beardGeo, hatGeo, crestGeo, tailGeo, glassesGeo, clampR, GEO, WARMQ, BEND, BENDT };
