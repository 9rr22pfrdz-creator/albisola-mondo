// Il corpo abbandonato di una persona (palestra; PALESTRA.md): tredici parti con il loro peso, unite da articolazioni che si piegano solo fin
// dove si piega un corpo vero. Si monta sul personaggio con l'aggancio che c'è già per la caduta libera (walker.lancio, js/persona.js),
// quindi js/persona.js e js/foot.js non cambiano.
//   const r = new Abbandono(F, corpo, walker, { v: [vx, vy, vz], w: [..], massa });   corpo: hero.body(); parte dalla posa che si vede
//   q: rotazione di partenza, se non è solo girato di walker.a (chi cade dalla moto piegata)
//   walker.lancio = r;   ogni fotogramma: F.passo(dt); r.segui(dt); poi hero.pose(walker, dt)
// Pesi delle parti: Zatsiorsky-Seluyanov corretti da de Leva (1996). Ampiezze delle articolazioni: valori clinici di riferimento (AAOS e
// tabelle DVA), un po' oltre perché in un urto i legamenti cedono qualche grado.
import { corpo, qper, qinv, ruota, qasse } from './fisica.js?v=gt101';
const RAD = Math.PI / 180, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
// limiti in gradi: x piega avanti (-) e indietro (+) per braccia, gambe e piedi, il contrario per busto e collo; fuori: verso l'esterno; dentro:
// verso l'altro lato; gira: attorno all'osso. La spalla è un cono attorno al braccio alzato in avanti e in fuori (da): arriva sopra la testa,
// 55 gradi indietro e davanti all'altra spalla, non dietro la schiena. Il ginocchio si piega solo indietro, il gomito solo avanti.
export const LIMITI = {
  busto: { x: [-28, 78], lato: 34, gira: 40, cono: true }, collo: { x: [-58, 50], lato: 45, gira: 70, cono: true },
  spalla: { x: [-116, 116], fuori: 116, dentro: 116, gira: 80, cono: true, da: [-42, 44] }, gomito: { x: [-148, 2], fuori: 2, dentro: 2, gira: 78 },
  anca: { x: [-122, 22], fuori: 45, dentro: 26, gira: 44, cono: true }, ginocchio: { x: [-2, 140], fuori: 3, dentro: 3, gira: 8 }, caviglia: { x: [-22, 48], fuori: 16, dentro: 28, gira: 14 },
};
// parti: osso, quota del peso, dove sta il peso (m, dal capo dell'osso), misure per l'inerzia, sfere con cui tocca [x, y, z, raggio] dal capo dell'osso
const PARTI = [
  ['hips', 0.1117, [0, 0.02, 0], [0.32, 0.2, 0.22], [[-0.09, -0.01, -0.02, 0.105], [0.09, -0.01, -0.02, 0.105]]],
  ['sp3', 0.3229, [0, 0.09, 0.01], [0.34, 0.42, 0.22], [[0, -0.05, 0.0, 0.115], [-0.09, 0.12, 0.01, 0.115], [0.09, 0.12, 0.01, 0.115], [-0.17, 0.24, 0.04, 0.065], [0.17, 0.24, 0.04, 0.065]]],
  ['head', 0.0694, [0, 0.06, 0.01], [0.16, 0.24, 0.2], [[0, 0.085, 0.01, 0.098], [0, 0.03, 0.04, 0.075]]],
  ...['R', 'L'].flatMap((s) => [
    ['uarm' + s, 0.0271, [0, -0.148, 0], [0.09, 0.3, 0.09], [[0, -0.13, 0, 0.05], [0, -0.257, 0, 0.045]]],
    ['fore' + s, 0.0223, [0, -0.155, 0], [0.075, 0.36, 0.075], [[0, -0.13, 0, 0.042], [0, -0.258, 0, 0.036], [0, -0.35, 0.01, 0.035]]],
    ['thigh' + s, 0.1416, [0, -0.177, 0], [0.15, 0.44, 0.15], [[0, -0.2, 0, 0.08], [0, -0.43, 0.005, 0.06]]],
    ['shin' + s, 0.0433, [0, -0.2, 0], [0.1, 0.44, 0.1], [[0, -0.2, -0.01, 0.055], [0, -0.44, 0, 0.045]]],
    ['foot' + s, 0.0137, [0, -0.04, 0.05], [0.09, 0.08, 0.25], [[0, -0.055, -0.045, 0.035], [0, -0.055, 0.16, 0.03]]],
  ]),
];
// giunti: parte sopra, parte sotto, osso dove sta il giunto, limiti, quanto si irrigidiscono i muscoli (N·m/rad), quanta forza hanno al massimo (N·m:
// un po' meno di quella di un adulto in palestra), smorzamento, posa di chi si ripara in gradi [x, z in fuori, giro in dentro]. La posa: avambracci alzati
// davanti alla faccia, mento sul petto, schiena curva, ginocchia verso il petto. La forza ha un tetto: in un urto forte non basta, e il gesto riesce a metà
const GIUNTI = [['hips', 'sp3', 'sp2', 'busto', 300, 150, 14, [44, 0, 0]], ['sp3', 'head', 'neck', 'collo', 60, 26, 16, [32, 0, 0]], ...['R', 'L'].flatMap((s) => [['sp3', 'uarm' + s, 'uarm' + s, 'spalla', 110, 48, 10, [-84, -4, 34]], ['uarm' + s, 'fore' + s, 'fore' + s, 'gomito', 80, 42, 10, [-122, 0, 0]], ['hips', 'thigh' + s, 'thigh' + s, 'anca', 190, 120, 12, [-78, 7, 0]], ['thigh' + s, 'shin' + s, 'shin' + s, 'ginocchio', 130, 90, 11, [88, 0, 0]], ['shin' + s, 'foot' + s, 'foot' + s, 'caviglia', 24, 25, 10, [14, 0, 0]]])];
const RIFLESSO = 0.09, SALITA = 0.22;   // secondi prima che ci si cominci a riparare, e per arrivare a tutta forza
let numero = 0;
const mul = (a, b) => qper([0, 0, 0, 1], a, b), inv = (a) => qinv([0, 0, 0, 1], a), gir = (q, v) => ruota([0, 0, 0], q, v), quota = (q, k) => { const s = hyp(q[0], q[1], q[2]), w = q[3] < 0 ? -1 : 1, a = Math.atan2(s, q[3] * w) * k, g = s > 1e-7 ? Math.sin(a) / s * w : 0; return [q[0] * g, q[1] * g, q[2] * g, Math.cos(a)]; };
export class Abbandono {
  constructor(F, B, w, { v = [0, 0, 0], w: W = [0, 0, 0], massa = 78, tono = 1, pronto = 0, D, q } = {}) {
    this.F = F; this.B = B; this.h = w; this.nuovo = !!q; this.ts = 1; this.t = 0; this.tono = tono; this.sveglio = tono; this.gruppo = ++numero; this.testa = 0; this.torace = 0; this.presa = 0; this.pronto = pronto; this.suMax = 3.5 + 0.09 * Math.min(50, hyp(v[0], v[2]) + 8); this.p = {}; this.g = []; this.O = D.bones; const BI = this.BI = {}; D.bones.forEach((b, i) => { BI[b.n] = i; });
    const R = []; D.bones.forEach((b, i) => { R[i] = b.p < 0 ? b.o.slice() : b.o.map((c, k) => c + R[b.p][k]); }); this.R = R; const q0 = q || qasse(0, 1, 0, w.a), cm = B.WP[0], C = gir(q0, cm);
    for (const [n, m, c, d, S] of PARTI) {
      const i = BI[n], qi = mul(q0, B.WQ[i]), a = gir(q0, B.WP[i]), o = gir(qi, c), M = massa * m, b = corpo({ nome: n, m: M, I: [M * (d[1] ** 2 + d[2] ** 2) / 12, M * (d[0] ** 2 + d[2] ** 2) / 12, M * (d[0] ** 2 + d[1] ** 2) / 12].map((k) => Math.max(k, 0.006)), p: [w.x + a[0] + o[0], w.y + a[1] + o[1], w.z + a[2] + o[2]], q: qi, S: S.map((s) => [s[0] - c[0], s[1] - c[1], s[2] - c[2], s[3]]), mu: n === 'head' ? 0.5 : /foot|shin|fore/.test(n) ? 0.42 : 0.6, e: 0.04 });
      b.c = c; b.i = i; b.gruppo = this.gruppo; b.massaTot = massa; const r = [b.p[0] - w.x - C[0], b.p[1] - w.y - C[1], b.p[2] - w.z - C[2]]; b.v = [v[0] + W[1] * r[2] - W[2] * r[1], v[1] + W[2] * r[0] - W[0] * r[2], v[2] + W[0] * r[1] - W[1] * r[0]]; b.w = W.slice(); this.p[n] = b; F.corpi.push(b);
    }
    const caso = {}; for (const [a, b, o, L, f, co, sm, [px, pz, pt]] of GIUNTI) {
      const A = this.p[a], Bb = this.p[b], j = R[BI[o]], l = LIMITI[L], s = /R$/.test(b) ? 1 : -1, da = (X, n) => j.map((c, k) => c - R[BI[n]][k] - X.c[k]), fu = (l.fuori ?? l.lato) * RAD, de = (l.dentro ?? l.lato) * RAD, lim = { x0: l.x[0] * RAD, x1: l.x[1] * RAD, z0: -(s > 0 ? fu : de), z1: s > 0 ? de : fu, t0: -l.gira * RAD, t1: l.gira * RAD, cono: !!l.cono, base: l.da && mul(qasse(0, 0, 1, -s * l.da[1] * RAD), qasse(1, 0, 0, l.da[0] * RAD)) };
      const k = /arm|fore/.test(b) ? caso[b.slice(-1)] ??= 0.55 + 0.55 * Math.random() : 0.8 + 0.3 * Math.random(), e = 0.85 + 0.25 * Math.random();   // ognuno si ripara a modo suo: a volte con un braccio solo
      const g = { nome: b, a: A, b: Bb, ra: da(A, a), rb: da(Bb, b), lim, f0: f * k, c0: co * k, smorza: sm, sm0: sm, forza: f, coppia: co, duro: 0, posa: mul(mul(qasse(0, 0, 1, -s * pz * RAD), qasse(1, 0, 0, px * e * RAD)), qasse(0, 1, 0, s * pt * RAD)) }; this.g.push(g); F.giunti.push(g);
    }
    // braccia e gambe non passano attraverso il busto né l'una nell'altra
    const P = this.p, C2 = (a, i, b, j) => F.coppie.push([P[a], P[a].S[i], P[b], P[b].S[j]]); for (const s of ['R', 'L']) { for (const i of [1, 2]) { C2('fore' + s, i, 'sp3', 0); C2('fore' + s, i, 'sp3', 1); C2('fore' + s, i, 'sp3', 2); C2('fore' + s, i, 'head', 0); C2('fore' + s, i, 'hips', 0); C2('fore' + s, i, 'hips', 1); } C2('uarm' + s, 1, 'sp3', 0); C2('uarm' + s, 1, 'sp3', s === 'R' ? 1 : 2); C2('thigh' + s, 1, 'sp3', 0); } C2('thighR', 1, 'thighL', 1); C2('thighR', 0, 'thighL', 0); C2('shinR', 0, 'shinL', 0); C2('shinR', 1, 'shinL', 1); C2('shinR', 1, 'thighL', 1); C2('shinL', 1, 'thighR', 1);
  }
  via() { const F = this.F, no = new Set(Object.values(this.p)); F.corpi = F.corpi.filter((b) => !no.has(b)); F.giunti = F.giunti.filter((g) => !no.has(g.a)); F.coppie = F.coppie.filter((c) => !no.has(c[0]) && !no.has(c[2])); if (this.h.lancio === this) this.h.lancio = null; }
  // non passa attraverso un altro corpo (la moto da cui è caduto, un'altra persona)
  scontra(b) { for (const [n, k] of [['sp3', 0], ['sp3', 1], ['sp3', 2], ['hips', 0], ['hips', 1], ['head', 0], ['thighR', 0], ['thighL', 0], ['shinR', 0], ['shinL', 0], ['foreR', 1], ['foreL', 1]]) for (const s of b.S) if (s.r > 0.09) this.F.coppie.push([b, s, this.p[n], this.p[n].S[k], { v: true }]); }
  get fermo() { return !!this.p.hips.fermo || this.calmo > 1.2; }   // anche se un braccio si assesta ancora piano
  get centro() { return this.p.sp3.p; }
  get velocita() { return hyp(...this.p.sp3.v); }
  // dopo ogni passo: i muscoli. Chi è cosciente si raccoglie e si copre la faccia, per quel che la forza gli permette; una botta forte in testa lo spegne
  segui(dt) {
    this.t += dt; const P = this.p; this.testa = Math.max(this.testa, P.head.urto); this.torace = Math.max(this.torace, P.sp3.urto); if (P.head.urto > 7) this.sveglio = Math.min(this.sveglio, clamp(1 - (P.head.urto - 7) / 5, 0.12, 1)); for (const k in P) P[k].urto = 0;
    // contro qualcosa di verticale ci si affloscia, non si rimbalza: per un attimo il corpo intero non se ne allontana in fretta
    for (const u of this.F.urti) if (u.b.gruppo === this.gruppo && u.v > 5 && Math.abs(u.ny) < 0.45) this.contro = { x: u.nx, z: u.nz, o: u.o, t: 0.3 };
    if (this.contro && (this.contro.t -= dt) > 0) { const c = this.contro, o = c.o || {}; let s = 0; for (const n in P) s += P[n].m * ((P[n].v[0] - (o.vx || 0)) * c.x + (P[n].v[2] - (o.vz || 0)) * c.z); s = s / P.hips.massaTot - 0.6; if (s > 0) for (const n in P) { P[n].v[0] -= c.x * s; P[n].v[2] -= c.z * s; } }
    for (const u of this.F.urti) if (u.b.gruppo === this.gruppo && u.v > 6 && Math.abs(u.ny) < 0.3 && u.o && !u.o.m && u.y > 1.3) this.suMax = Math.min(this.suMax, 3.4);   // contro un muro alto ci si ferma, non lo si scala
    { let s = 0; for (const n in P) s += P[n].m * P[n].v[1]; s = s / P.hips.massaTot - this.suMax; if (s > 0) for (const n in P) P[n].v[1] -= s; }   // e nessun urto lancia una persona alta come una casa
    // i muscoli: un attimo per accorgersene, poi a tutta forza finché ci si muove; da fermi ci si scioglie un po' alla volta. Prima che il riflesso arrivi il corpo è già teso (0,3), non molle
    this.calmo = this.velocita < 0.25 ? (this.calmo || 0) + dt : 0;
    const v = this.velocita, vuole = clamp((v - 0.3) / 1.5, 0, 1); this.presa += (vuole - this.presa) * Math.min(1, dt / (vuole > this.presa ? 0.12 : 0.55)); const r = clamp((this.t + this.pronto - RIFLESSO) / SALITA, 0, 1), k = Math.max(0.03, this.tono * this.sveglio * (0.3 + 0.7 * r) * Math.max(this.presa, 0.05)); for (const g of this.g) { g.forza = g.f0 * k; g.coppia = g.c0 * k; g.smorza = g.sm0 * (0.45 + 0.55 * k) + (v < 1 ? 3 : 0); }
    const h = this.h, b = P.hips; h.x = b.p[0]; h.z = b.p[2]; h.y = Math.min(Math.max(this.F.suolo(h.x, h.z, b.p[1] + 0.3), b.p[1] - 1), b.p[1]); h.vx = b.v[0]; h.vz = b.v[2]; h.vy = b.v[1]; h.speed = 0;
  }
  // la posa intera, scritta sulle ossa (js/persona.js, libera)
  corpo(B, A, dt) {
    const P = this.p, BI = this.BI, h = this.h, iy = qasse(0, 1, 0, -h.a), Q = A.Q, set = (n, q) => { const o = Q[BI[n]]; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; o[3] = q[3]; }, tra = (a, b) => mul(inv(P[a].q), P[b].q), id = [0, 0, 0, 1];
    const b = P.hips, o = gir(b.q, b.c), H = gir(iy, [b.p[0] - o[0] - h.x, b.p[1] - o[1] - h.y, b.p[2] - o[2] - h.z]); A.H[0] = H[0] / B.legL; A.H[1] = (H[1] - B.hipY) / B.legL; A.H[2] = H[2] / B.legL; set('hips', mul(iy, b.q));
    const s = quota(tra('hips', 'sp3'), 1 / 3); set('sp1', s); set('sp2', s); set('sp3', s); const c = quota(tra('sp3', 'head'), 0.5); set('neck', c); set('head', c);
    for (const l of ['R', 'L']) { set('clav' + l, id); set('uarm' + l, tra('sp3', 'uarm' + l)); set('fore' + l, tra('uarm' + l, 'fore' + l)); set('hand' + l, qasse(1, 0, 0, -0.12)); set('thigh' + l, tra('hips', 'thigh' + l)); set('shin' + l, tra('thigh' + l, 'shin' + l)); set('foot' + l, tra('shin' + l, 'foot' + l)); set('toe' + l, id); B.dita(A, l, 0.25 + 0.3 * this.sveglio, dt); }
  }
  // per le prove: di quanti gradi ogni articolazione è oltre il limite, e quanto si sono staccate le parti
  misura() { let g = 0, d = 0, chi = ''; for (const j of this.g) { const q = tra2(j), L = j.lim, x = eccesso(q, L); if (x > g) { g = x; chi = j.nome; } const a = gir(j.a.q, j.ra), b = gir(j.b.q, j.rb); d = Math.max(d, hyp(...[0, 1, 2].map((k) => j.a.p[k] + a[k] - j.b.p[k] - b[k]))); } return { gradi: g / RAD, stacco: d, chi }; }
}
const tra2 = (j) => { const q = mul(inv(j.a.q), j.b.q); return j.lim.base ? mul(inv(j.lim.base), q) : q; };
function eccesso(q, L) { let s = hyp(q[1], q[3]) || 1, ty = q[1] / s, tw = q[3] / s; if (tw < 0) { ty = -ty; tw = -tw; } const w = mul(q, [0, -ty, 0, tw]); if (w[3] < 0) for (let i = 0; i < 4; i++) w[i] = -w[i]; const n = hyp(w[0], w[2]), a = 2 * Math.atan2(n, w[3]), x = n > 1e-7 ? w[0] / n * a : 0, z = n > 1e-7 ? w[2] / n * a : 0, t = 2 * Math.atan2(ty, tw), f = (v, a, b) => Math.max(0, a - v, v - b); const T = f(t, L.t0, L.t1); if (!L.cono) return Math.max(T, f(x, L.x0, L.x1), f(z, L.z0, L.z1)); const k = hyp(x / (x < 0 ? -L.x0 : L.x1), z / (z < 0 ? -L.z0 : L.z1)); return Math.max(T, k > 1 ? a * (1 - 1 / k) : 0); }
