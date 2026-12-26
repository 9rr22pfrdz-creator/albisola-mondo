// Come si muovono le auto del traffico (gt72): misure prese da fuori, solo dalla posa (x, z, yaw, v), quindi uguali per qualunque versione
// di js/traffic.js. Un'auto vera non va mai di lato sull'asse dietro, non gira più di quanto sterza, non strappa. Lo usa tools/traffico.mjs
// con --moto (e --vero per il mondo vero: palazzi, muretti, auto in sosta, marciapiedi).
const RB = 1, PI = Math.PI, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// istogramma: percentili senza tenere tutti i numeri
class Isto { constructor(m, n = 4000) { this.m = m; this.h = new Float64Array(n + 1); this.t = 0; } add(v, p = 1) { this.h[Math.min(this.h.length - 1, Math.floor(Math.abs(v) / this.m * (this.h.length - 1)))] += p; this.t += p; } unisci(o) { for (let i = 0; i < this.h.length; i++) this.h[i] += o.h[i]; this.t += o.t; } q(f) { let s = 0; for (let i = 0; i < this.h.length; i++) { s += this.h[i]; if (s >= f * this.t) return i * this.m / (this.h.length - 1); } return this.m; } oltre(v) { let s = 0; for (let i = Math.ceil(v / this.m * (this.h.length - 1)); i < this.h.length; i++) s += this.h[i]; return s / Math.max(1e-9, this.t); } }

export class Movimento {
  constructor(T, VEH, W = null, nomi = []) {
    this.T = T; this.V = VEH; this.W = W; this.nomi = nomi; this.o = {}; this.posti = new Map(); this.tr = null;
    this.I = { lato: new Isto(4), scivolo: new Isto(1), sterzo: new Isto(1.6), rapid: new Isto(12), strappo: new Isto(60), acc: new Isto(10), alat: new Isto(12), corsia: new Isto(4), errore: new Isto(4) };
    this.n = { tempo: 0, metri: 0, invasa: 0, bordo: 0, mura: 0, sosta: 0, marcia: 0, moto: 0, guard: 0 }; this.rot = { n: 0, inv: 0, sx: 0, prima: 0, sxTot: 0, lordo: 0, sl: 0 }; this.usc = { n: 0, inv: 0 }; this.svolta = { n: 0, inv: 0, inut: 0 }; this.dritto = { n: 0, inv: 0, gira: 0 }; this.den = { s: 0, n: 0, largo: 0, lungo: 0 }; this.toc = new Map(); this.f = 0;
  }
  // un punto dei peggiori: tipo di difetto, posto (celle di 8 m) e quanto pesa
  segna(k, x, z, q, c) { const g = k + ' ' + Math.round(x / 8) + ',' + Math.round(z / 8); let p = this.posti.get(g); if (!p) this.posti.set(g, p = { k, x: Math.round(x), z: Math.round(z), q: 0, n: new Set(), dove: this.dove(c) }); p.q += q; p.n.add(c.id); }
  dove(c) { const A = c.turn ? c.turn.A : c.route[0], n = this.nomi[A.name] || 'r' + A.rank; return (c.turn ? (c.turn.B.f & RB ? (A.f & RB ? 'in rotonda' : 'entrata in rotonda') : A.f & RB ? 'uscita di rotonda' : c.turn.n.junc ? 'svolta' : 'giunto') + ' ' + A.id + '>' + c.turn.B.id : A.f & RB ? 'anello ' + A.id : 'tratto ' + A.id) + ' ' + n; }
  // dopo ogni passo del traffico
  passo(dt) {
    const T = this.T, I = this.I, N = this.n, o = this.o; if (this.f++ % 3 === 0) this.dentro(dt * 3);
    for (const c of T.cars) {
      const V = this.V[c.k].P, b = c.L / 2 - V.ra, wb = c.L - V.fa - V.ra, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw); let q = c._mv;
      if (c.dead || c.free || c.fly || c.man || c.park || c.back > 0 || c.v < -0.01) { c._mv = null; continue; }
      if (!q) { c._mv = { x: c.x, z: c.z, yaw: c.yaw, v: c.v, a: 0, t: 0, st: 0, w: [], ev: null, seg: 0, inv: 0, sx: 0 }; continue; }
      q.t += dt; if (c.v > 0.2 && c.x === q.x && c.z === q.z) { if (q.t > 0.5) c._mv = null; continue; }   // lontano guida un fotogramma sì e uno no
      const t = q.t, sy0 = Math.sin(q.yaw), cy0 = Math.cos(q.yaw), dx = (c.x - b * sy) - (q.x - b * sy0), dz = (c.z - b * cy) - (q.z - b * cy0), dy = ang(c.yaw - q.yaw), m = q.yaw + dy / 2, sm = Math.sin(m), cm = Math.cos(m);
      const av = dx * sm + dz * cm, di = dz * sm - dx * cm, ds = Math.hypot(dx, dz), a = (c.v - q.v) / t; if (ds > 4) { c._mv = null; continue; }
      N.tempo += t; N.metri += ds; const lato = Math.abs(di) / t; if (c.v > 0.1 || ds > 0.01) { N.moto += t; I.lato.add(lato, t); if (lato > 0.12) this.segna('lato', c.x, c.z, lato * t, c); }
      I.acc.add(a, t); const j = (a - q.a) / t; I.strappo.add(j, t); if (Math.abs(j) > 12) this.segna('strappo', c.x, c.z, Math.abs(j) * t / 10, c);
      if (ds > 0.03 && c.v > 0.3) {
        const st = -Math.atan(wb * dy / Math.max(0.03, Math.abs(av))), rp = Math.abs(st - q.st) / t; I.scivolo.add(Math.atan2(Math.abs(di), Math.abs(av)), t); I.sterzo.add(st, t); I.rapid.add(rp, t); const al = c.v * Math.abs(dy) / t; I.alat.add(al, t);
        if (Math.abs(st) > 0.66) this.segna('sterzo', c.x, c.z, t, c); if (rp > 1.2) this.segna('rapido', c.x, c.z, rp * t, c); if (al > 4) this.segna('alat', c.x, c.z, al * t, c); q.st = st;
        this.eventi(c, q, st, dy, ds);
      }
      if (c.latP !== undefined && !c.rientro && !c.ovB) { const e = c.lat - c.latP; I.errore.add(e, t); if (Math.abs(e) > 0.35) this.segna('errore', c.x, c.z, Math.abs(e) * t, c); }   // quanto è lontano dalla riga che vuole tenere
      // corsia: a metà fra mezzeria e bordo, nel tratto dove si trova (non mentre aggira o sorpassa)
      if (!c.turn && !(c.route[0].f & RB) && !c.ovB && !c.ovLat && !(c.pull > 0) && !c.bici && !c.fear && !(c.dodge > 0)) {
        const A = c.route[0]; T.net.pos(A, c.s, 0, o); const d = (c.z - o.z) * o.tx - (c.x - o.x) * o.tz, e = d - A.lane; I.corsia.add(e, t); const rel = Math.abs(ang(Math.atan2(o.tx, o.tz) - c.yaw)), h = c.W / 2 * Math.cos(rel) + c.L / 2 * Math.sin(rel);
        if (!A.toll && (this.f + c.id) % 6 === 0 && c.s > c.L / 2 + 1 && c.s < A.L - c.L / 2 - 1) {   // i quattro spigoli dell'auto, ognuno contro il pezzo di strada più vicino
          let lo = 9, hi = -9; for (const a of [c.L / 2, -c.L / 2]) for (const b of [c.W / 2, -c.W / 2]) { const v = this.fianco(A, c.x + sy * a - cy * b, c.z + cy * a + sy * b); lo = Math.min(lo, v); hi = Math.max(hi, v); }
          N.guard += t; if (!A.ow && A.hw > c.W + 0.3 && lo < -0.15) { N.invasa += t; this.segna('invade', c.x, c.z, t, c); } if (hi > A.hw + 0.35) { N.bordo += t; this.segna('bordo', c.x, c.z, t, c); }
        }
      }
      if (this.W && (this.f + c.id) % 6 === 0) this.tocca(c, t * 6);
      q.x = c.x; q.z = c.z; q.yaw = c.yaw; q.v = c.v; q.a = a; q.t = 0; if (this.tr) this.scia(c);
    }
  }
  // un'auto dentro un'altra (sagome vere, più di 15 cm; non quelle urtate, che ci pensa la fisica): secondi ed episodi
  dentro(dt) {
    const L = this.T.cars, D = this.den; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.fly || b.fly || a.free || b.free || Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 16 || Math.abs(a.y - b.y) > 1.8) continue;
      const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), gx = Math.sin(b.yaw), gz = Math.cos(b.yaw), dx = b.x - a.x, dz = b.z - a.z, co = Math.abs(fx * gx + fz * gz), si = Math.abs(fx * gz - fz * gx), al = a.L / 2, aw = a.W / 2, bl = b.L / 2, bw = b.W / 2;
      const p = -Math.max(Math.abs(dx * fx + dz * fz) - al - bl * co - bw * si, Math.abs(dz * fx - dx * fz) - aw - bl * si - bw * co, Math.abs(dx * gx + dz * gz) - bl - al * co - aw * si, Math.abs(dz * gx - dx * gz) - bw - al * si - aw * co); if (p < 0.15) continue;
      const k = a.id + '_' + b.id; let e = this.toc.get(k); if (!e) { this.toc.set(k, e = { d: 0, p: 0 }); D.n++; } D.s += dt; if (e.d <= 1 && e.d + dt > 1) D.lungo++; e.d += dt; if (p > 0.5 && e.p <= 0.5) D.largo++; e.p = Math.max(e.p, p); this.segna('dentro', a.x, a.z, dt, a);
    }
  }
  // distanza a destra della mezzeria di A, dal pezzo di spezzata più vicino
  fianco(A, x, z) {
    let bd = 1e9, r = 0; for (let i = 1; i < A.n; i++) { const ax = A.X[i - 1], az = A.Z[i - 1], dx = A.X[i] - ax, dz = A.Z[i] - az, l2 = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), ex = x - ax - dx * k, ez = z - az - dz * k, d = ex * ex + ez * ez; if (d < bd) { bd = d; r = Math.sqrt(d) * ((z - az) * dx - (x - ax) * dz < 0 ? -1 : 1); } }
    return r;
  }
  // inversioni di sterzo: entrando in rotonda (negli ultimi 25 m e fino a 12 m dopo), uscendone, nelle svolte, sul dritto
  eventi(c, q, st, dy, ds) {
    const L = q.w; let r; if (L.length > 70) { r = L.shift(); } else r = [0, 0, 0, 0]; r[0] = ds; r[1] = dy; r[2] = st; L.push(r);
    let cd = q.cd; if (!c.turn) { const A = c.route[0]; let i = 1; while (i < A.n - 1 && A.S[i] < c.s) i++; cd = Math.atan2(A.X[i] - A.X[i - 1], A.Z[i] - A.Z[i - 1]); } r[3] = q.cd === undefined || cd === undefined ? 0 : ang(cd - q.cd); q.cd = cd;   // quanto gira la strada, per non dare la colpa a chi guida
    // ogni passaggio da un nodo d'incrocio apre un evento che si chiude 12 m dopo
    const T = c.turn; if (T && T.n.junc && q.nT !== T) { q.nT = T; const E = { T, d: 0, st: [], pre: [] }; let d = 0; for (let i = L.length - 1; i >= 0 && d < 22; i--) { d += L[i][0]; E.pre.push([L[i][1], L[i][2], L[i][3]]); } E.pre.reverse(); if (q.ev && q.ev.d + q.ev.st.length > 0) this.chiudi(c, q.ev); q.ev = E; }
    const E = q.ev; if (!E) return; if (c.turn !== E.T) E.d += ds; E.st.push([dy, st]);
    if (E.d < 10 && !(c.turn && c.turn !== E.T && E.d > 1)) return; q.ev = null; this.chiudi(c, E);
  }
  chiudi(c, E) {
    const soglia = 0.035; if (c.ovB || c.bici) return;
    const S = E.pre.concat(E.st); let seg = 0, inv = 0, tot = 0, net = 0; for (const [y, s] of S) { tot += Math.abs(y); net += y; if (Math.abs(s) > soglia) { const g = Math.sign(s); if (seg && g !== seg) inv++; seg = g; } }
    const A = E.T.A, B = E.T.B;
    if (B.f & RB && !(A.f & RB)) { let g = 0, gs = 0; for (const [y, , r] of E.pre) { if (y > 0) g += y; if (r > 0) gs += r; } const lordo = g; this.rot.lordo += lordo; if (lordo > 0.05) this.rot.sl++; g = Math.max(0, g - gs);   // quanto gira a sinistra, più di quanto fa la strada, prima di piegare a destra
      this.rot.n++; this.rot.inv += inv; this.rot.sxTot += g; if (g > 0.05) { this.rot.sx++; this.segna('sinistra', E.T.n.x, E.T.n.z, g, { id: c.id, turn: E.T, route: [A] }); } }
    else if (A.f & RB && !(B.f & RB)) { this.usc.n++; this.usc.inv += inv; }
    else if (!(A.f & RB)) { const k = Math.abs(net) > 0.5 ? this.svolta : this.dritto; k.n++; k.inv += inv; if (k === this.svolta) k.inut += tot - Math.abs(net); else k.gira += tot - Math.abs(net); if (tot - Math.abs(net) > 0.35) this.segna(k === this.svolta ? 'svolta' : 'dritto', E.T.n.x, E.T.n.z, tot - Math.abs(net), { id: c.id, turn: E.T, route: [A] }); }
  }
  tocca(c, t) {
    const W = this.W, sx = Math.sin(c.yaw), cz = Math.cos(c.yaw), near = this.near || (this.near = []); near.length = 0; W.nearColliders(c.x, c.z, c.L / 2 + 1, near); let muro = false, sosta = false;
    for (const e of c.offs) { const x = c.x + sx * e, z = c.z + cz * e; for (const k of near) { if (k.veh) continue; if (this.T.solid(x, z, c.y, c.r - 0.06, [k])) { if (k.b && k.b.car || k.c && k.kk) sosta = true; else muro = true; } } }
    if (muro) { this.n.mura += t; this.segna('muro', c.x, c.z, t, c); } if (sosta) { this.n.sosta += t; this.segna('sosta', c.x, c.z, t, c); }
    const V = this.V[c.k].P, w = c.W / 2 - 0.2; let su = 0; for (const e of [c.L / 2 - V.fa, -(c.L / 2 - V.ra)]) for (const l of [w, -w]) { const x = c.x + sx * e - cz * l, z = c.z + cz * e + sx * l; if (W.paveAt(x, z) > 0.62 && W.roadAt(x, z) < 0.35) su++; }
    if (su) { this.n.marcia += t; this.segna('marciapiede', c.x, c.z, t, c); }
  }
  scia(c) { let L = this.tr.get(c.id); if (!L) this.tr.set(c.id, L = { k: c.k, L: c.L, W: c.W, p: [] }); L.p.push([+(this.T.t).toFixed(2), +c.x.toFixed(2), +c.z.toFixed(2), +c.yaw.toFixed(3), +c.v.toFixed(2), +(c.st || 0).toFixed(3)]); }
  unisci(o) { for (const k in this.I) this.I[k].unisci(o.I[k]); for (const g of ['n', 'rot', 'usc', 'svolta', 'dritto', 'den']) for (const k in this[g]) this[g][k] += o[g][k]; for (const [k, p] of o.posti) { const q = this.posti.get(k); if (!q) this.posti.set(k, p); else { q.q += p.q; for (const i of p.n) q.n.add(i); } } return this; }
  righe(top = 0) {
    const I = this.I, N = this.n, g = (v) => (v * 180 / PI).toFixed(1), p = (v) => (100 * v).toFixed(2) + '%', R = [];
    R.push(`ore-auto ${(N.tempo / 3600).toFixed(2)}, km ${(N.metri / 1000).toFixed(1)}`);
    R.push(`velocità di lato dell'asse dietro (m/s): metà ${I.lato.q(0.5).toFixed(3)}, 95% ${I.lato.q(0.95).toFixed(3)}, 99% ${I.lato.q(0.99).toFixed(3)}; oltre 0,1: ${p(I.lato.oltre(0.1))}, oltre 0,3: ${p(I.lato.oltre(0.3))}`);
    R.push(`angolo fra muso e direzione (gradi): 95% ${g(I.scivolo.q(0.95))}, 99% ${g(I.scivolo.q(0.99))}; oltre 3°: ${p(I.scivolo.oltre(3 * PI / 180))}`);
    R.push(`sterzo (gradi): 95% ${g(I.sterzo.q(0.95))}, 99% ${g(I.sterzo.q(0.99))}, oltre 38°: ${p(I.sterzo.oltre(38 * PI / 180))}; rapidità (gradi/s): 95% ${g(I.rapid.q(0.95))}, 99% ${g(I.rapid.q(0.99))}, oltre 60: ${p(I.rapid.oltre(PI / 3))}`);
    R.push(`strappi (m/s³): 95% ${I.strappo.q(0.95).toFixed(1)}, 99% ${I.strappo.q(0.99).toFixed(1)}, oltre 8: ${p(I.strappo.oltre(8))}; accelerazione 95% ${I.acc.q(0.95).toFixed(2)}; di lato (m/s²): 95% ${I.alat.q(0.95).toFixed(2)}, 99% ${I.alat.q(0.99).toFixed(2)}, oltre 4: ${p(I.alat.oltre(4))}`);
    R.push(`dal centro della corsia (m): metà ${I.corsia.q(0.5).toFixed(2)}, 95% ${I.corsia.q(0.95).toFixed(2)}, 99% ${I.corsia.q(0.99).toFixed(2)}; nell'altra corsia ${p(N.invasa / N.guard)}, oltre il bordo ${p(N.bordo / N.guard)}${this.W ? `; ruote sul marciapiede ${p(N.marcia / N.moto)}, contro muri e pali ${p(N.mura / N.moto)}, contro auto in sosta ${p(N.sosta / N.moto)}` : ''}`);
    if (I.errore.t) R.push(`dalla riga che vuole tenere (m): 95% ${I.errore.q(0.95).toFixed(2)}, 99% ${I.errore.q(0.99).toFixed(2)}, 99,9% ${I.errore.q(0.999).toFixed(2)}`);
    const d = (a, n) => (a / Math.max(1, n)).toFixed(2);
    R.push(`entrate in rotonda ${this.rot.n}: inversioni di sterzo ${d(this.rot.inv, this.rot.n)}, prima a sinistra ${(100 * this.rot.sx / Math.max(1, this.rot.n)).toFixed(0)}% (in media ${g(this.rot.sxTot / Math.max(1, this.rot.n))}°), contando anche le curve della strada ${(100 * this.rot.sl / Math.max(1, this.rot.n)).toFixed(0)}% (${g(this.rot.lordo / Math.max(1, this.rot.n))}°); uscite ${this.usc.n}: ${d(this.usc.inv, this.usc.n)}`);
    R.push(`svolte ${this.svolta.n}: inversioni ${d(this.svolta.inv, this.svolta.n)}, sterzate inutili ${g(this.svolta.inut / Math.max(1, this.svolta.n))}°; incroci passati dritti ${this.dritto.n}: inversioni ${d(this.dritto.inv, this.dritto.n)}, sterzate inutili ${g(this.dritto.gira / Math.max(1, this.dritto.n))}°`);
    R.push(`auto dentro altre auto (oltre 15 cm): ${this.den.s.toFixed(1)} s in ${this.den.n} episodi, ${(3600 * this.den.s / Math.max(1, N.tempo)).toFixed(1)} s per ora-auto; oltre 50 cm ${this.den.largo}, oltre 1 s ${this.den.lungo}`);
    if (top) { const K = {}; for (const q of this.posti.values()) (K[q.k] || (K[q.k] = [])).push(q); for (const k in K) R.push(k + ': ' + K[k].sort((a, b) => b.q - a.q).slice(0, top).map((q) => `${q.x},${q.z} ${q.dove} (${q.q.toFixed(1)}, ${q.n.size} auto)`).join(' | ')); }
    return R;
  }
}
