// Come decidono le auto del traffico (gt72): misure prese da fuori, uguali per qualunque versione di js/traffic.js. Quanto vanno forte per
// genere di strada quando davanti non hanno nessuno, come si comportano a precedenze, stop e rotonde, come passa una colonna accanto a un
// veicolo lasciato in strada. Lo usa tools/traffico.mjs con --dec.
const RB = 1, LINK = 32, URB = 128;
const med = (L, q) => { if (!L.length) return 0; const S = L.slice().sort((a, b) => a - b); return S[Math.min(S.length - 1, Math.floor(q * S.length))]; }, media = (L) => L.reduce((a, b) => a + b, 0) / Math.max(1, L.length);
const genere = (A, k) => (A.f & RB ? null : A.f & LINK ? 'rampe e svincoli' : A.rank >= 10 ? 'autostrada' : k >= 70 ? 'strade a 70' : A.rank >= 7 ? (A.f & URB ? 'strade principali in paese' : 'strade principali fuori') : A.rank === 6 ? 'vie di paese' : k < 50 ? 'vie a 20 e 30' : 'vie strette');

export class Decisioni {
  constructor(T, rete, ost = null) {
    this.T = T; this.kmh = rete ? rete.edges.map((e) => e[6]) : []; this.ost = ost; this.G = {}; this.inc = {}; this.col = []; this.fronte = 0; this.fronteT = 0; this.muso = []; this.t = 0;
  }
  passo(dt) {
    const T = this.T, net = T.net; this.t += dt;
    for (const c of T.cars) {
      if (c.dead || c.free || c.fly || c.man || c.park || c.call || c.dest || c.fear) { c._dc = null; continue; }
      const q = c._dc || (c._dc = { v: c.v, A: null, top: 0, m: 0, ap: null, via: '' });
      const A = c.turn ? null : c.route[0];
      // --- velocità con la strada libera davanti
      if (A && !c.bici && !c.lento) {
        const k = this.kmh[A.e], g = genere(A, k);
        if (g) {
          const L = this.G[g] || (this.G[g] = { t: 0, m: 0, lim: 0, ok: 0, cu: 0, ic: 0, tot: 0, mt: 0, top: [] }); L.tot += dt; L.mt += c.v * dt;
          if (g !== q.via) { if (q.m > 90 && q.via) this.G[q.via].top.push(q.top); q.via = g; q.m = q.top = 0; } q.m += c.v * dt; q.top = Math.max(q.top, c.v * 3.6);
          if (!c.who) { L.t += dt; L.m += c.v * dt; L.lim += k * dt; if (c.v * 3.6 > 0.9 * k) L.ok += dt; else if (net.capAt(A, c.s) * 3.6 < 0.95 * k) L.cu += dt; else if (A.L - A.c1 - c.s < 12 + c.v * c.v / 3 || c.s < 25) L.ic += dt; }
        }
      }
      // --- arrivo a un incrocio dove tocca dare la precedenza
      if (A && c.route[1]) {
        const D = A.L - A.c1 - c.s, n = net.nodes[A.b];
        if (n.junc && !(A.f & RB) && D < 32 && !(q.ap && q.ap.A === A)) { const k = this.tipo(c, A, n); q.ap = k ? { A, n, k, f: 0, vuoto: 0, mn: 99, es: 0, up: c.v, dn: c.v, st: 0, fila: 0 } : null; }
        const P = q.ap; if (P && P.A === A) {
          if (c.v < 0.3) { P.f += dt; const prima = !c.who || Math.hypot(c.who.x - c.x, c.who.z - c.z) > c.L / 2 + 7; if (prima && D < c.L / 2 + 6) { if (this.vuoto(c, A, n)) P.vuoto += dt; } else P.fila = 1; }
          if (D < 14) P.mn = Math.min(P.mn, c.v);
          // esitazione: frena, riparte e rifrena prima di arrivare alla linea
          if (P.st === 0) { P.dn = Math.min(P.dn, c.v); if (c.v > P.dn + 0.7) { P.st = 1; P.up = c.v; } } else { P.up = Math.max(P.up, c.v); if (c.v < P.up - 0.7) { P.st = 0; P.dn = c.v; if (!P.fila) P.es++; } }
        }
      } else if (c.turn && q.ap && c.turn.A === q.ap.A) {
        const P = q.ap, K = this.inc[P.k] || (this.inc[P.k] = { n: 0, fermi: 0, tf: 0, vuoti: 0, tv: 0, es: 0, mn: [], taglia: 0, taglia2: 0 }); q.ap = null;
        K.n++; if (P.f > 0.05) K.fermi++; K.tf += P.f; if (P.vuoto > 1.2) K.vuoti++; K.tv += P.vuoto; K.es += P.es; K.mn.push(P.mn); c._en = { t: this.t, k: P.k, v: new Set() };
      }
      // --- chi si trova davanti qualcuno appena entrato e deve frenare forte
      const w = c.who, a = (c.v - q.v) / dt; if (w && w._en && this.t - w._en.t < 4 && !w._en.v.has(c.id) && a < -3 && w !== c && !(q.ap) && c.v > 2) { const K = this.inc[w._en.k]; w._en.v.add(c.id); K.taglia++; if (a < -5) K.taglia2++; }
      q.v = c.v;
    }
    if (this.ost) this.colonna(dt);
  }
  tipo(c, A, n) {
    if (n.sig) return null; if (A.yt === 2) return 'stop'; const B = c.route[1]; if (B.f & RB) return 'rotonda'; if (A.yt === 1) return 'dare precedenza';
    for (const X of n.inn) if (X !== A && X !== B.rev && X.pri > A.pri) return 'precedenza senza cartello'; return null;
  }
  // non c'è davvero nessuno: né dentro l'incrocio, né in arrivo entro 6 s, né a riempire l'uscita, né a piedi sulla strada
  vuoto(c, A, n) {
    for (const q of this.T.cars) { if (q === c || q.dead) continue; const dx = n.x - q.x, dz = n.z - q.z, d = Math.hypot(dx, dz); if (d > 70 || Math.abs(q.y - c.y) > 4) continue; if (d < 16 && (q.turn || q.route[0] !== A.rev)) { if (q.turn && q.turn.n === n || q.route[0] !== A) return false; } if (q.v > 0.5 && !(q.route[0] === A && !q.turn) && (q.hx * dx + q.hz * dz) > 0.3 * d && d / Math.max(q.v, 3) < 6) return false; }
    for (const w of this.T.pedBod) if (Math.hypot(w.x - c.x, w.z - c.z) < 12) return false; const P = this.T.P; return Math.hypot(P.x - n.x, P.z - n.z) > 25;
  }
  // una colonna che passa accanto al veicolo lasciato in strada (ost: { x, z, hx, hz } lungo la corsia, t0: da quando)
  colonna(dt) {
    const O = this.ost(); if (!O) return; const fr = [];
    for (const c of this.T.cars) {
      if (c.dead || c.fly || c.bici) continue; const dx = c.x - O.x, dz = c.z - O.z; if (Math.abs(dx) + Math.abs(dz) > 110 || Math.abs(c.y - O.y) > 3) { c._co = null; continue; }
      const al = dx * O.hx + dz * O.hz, si = Math.abs(dz * O.hx - dx * O.hz), v = c.hx * O.hx + c.hz * O.hz; if (si > 14) continue;
      if (al < 0 && al > -70 && v > 0.5 && !c._co) c._co = { t: this.t, f: 0, g: 99, n: 0, vf: true }; const q = c._co; if (al > -22 && al < 12 && c.v < 0.3) fr.push(c);
      if (!q) continue; if (c.v < 0.3) { q.f += dt; if (q.vf) { q.vf = false; q.n++; } if (c.who && !c.who.npc) q.g = Math.min(q.g, -al - c.L / 2 - O.r); } else if (c.v > 1) q.vf = true;
      if (al > 4 && v > 0) { this.col.push({ t: this.t - q.t, f: q.f, n: q.n, g: q.g, at: this.t }); c._co = null; }
    }
    let muso = false; for (const a of fr) for (const b of fr) if (a.id < b.id && a.hx * b.hx + a.hz * b.hz < -0.5) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 11 && dx * a.hx + dz * a.hz > 0.75 * d) muso = true; } if (muso) { this.fronteT += dt; if (!this._m) this.fronte++; } this._m = muso;
  }
  dati() { return { G: this.G, inc: this.inc, col: this.col, fronte: this.fronte, fronteT: this.fronteT }; }
  unisci(o) {
    for (const k in o.G) { const a = this.G[k], b = o.G[k]; if (!a) this.G[k] = b; else { for (const q in b) if (q === 'top') a.top.push(...b.top); else a[q] += b[q]; } }
    for (const k in o.inc) { const a = this.inc[k], b = o.inc[k]; if (!a) this.inc[k] = b; else for (const q in b) if (q === 'mn') a.mn.push(...b.mn); else a[q] += b[q]; }
    this.col.push(...o.col); this.fronte += o.fronte; this.fronteT += o.fronteT; return this;
  }
  righe() {
    const R = [], p = (a, b) => (100 * a / Math.max(1e-9, b)).toFixed(0) + '%';
    R.push('velocità con la strada libera davanti (km/h): media | limite medio | tempo sopra il 90% del limite | sotto per una curva, per un incrocio | massima raggiunta nella via, metà e 90% | media col traffico');
    for (const k of ['autostrada', 'rampe e svincoli', 'strade a 70', 'strade principali fuori', 'strade principali in paese', 'vie di paese', 'vie strette', 'vie a 20 e 30']) { const g = this.G[k]; if (g) R.push(`  ${k.padEnd(27)} ${(3.6 * g.m / g.t).toFixed(0).padStart(4)} | ${(g.lim / g.t).toFixed(0).padStart(4)} | ${p(g.ok, g.t).padStart(4)} | ${p(g.cu, g.t).padStart(4)} ${p(g.ic, g.t).padStart(4)} | ${med(g.top, 0.5).toFixed(0).padStart(4)} ${med(g.top, 0.9).toFixed(0).padStart(4)} | ${(3.6 * g.mt / g.tot).toFixed(0).padStart(4)}   (${(g.tot / 60).toFixed(0)} min-auto)`); }
    R.push('incroci: passati | si fermano, per quanto in media | fermi oltre 1,2 s con l\'incrocio vuoto | esitazioni | velocità minima, metà | chi arriva deve frenare forte (oltre 3, oltre 5 m/s²)');
    for (const k in this.inc) { const g = this.inc[k]; R.push(`  ${k.padEnd(27)} ${String(g.n).padStart(5)} | ${p(g.fermi, g.n).padStart(4)} ${(g.tf / Math.max(1, g.fermi)).toFixed(1).padStart(5)} s | ${p(g.vuoti, g.n).padStart(4)} ${(g.tv / g.n).toFixed(2)} s | ${(g.es / g.n).toFixed(2)} | ${(3.6 * med(g.mn, 0.5)).toFixed(0).padStart(3)} km/h | ${g.taglia} ${g.taglia2}`); }
    if (this.col.length) { const C = this.col; R.push(`accanto al veicolo lasciato: passate ${C.length}, ferme in media ${media(C.map((q) => q.f)).toFixed(1)} s (metà ${med(C.map((q) => q.f), 0.5).toFixed(1)}, 90% ${med(C.map((q) => q.f), 0.9).toFixed(1)}), senza mai fermarsi ${p(C.filter((q) => q.f < 0.3).length, C.length)}, fermate a testa ${media(C.map((q) => q.n)).toFixed(2)}, distanza da fermi (metà) ${med(C.filter((q) => q.g < 90).map((q) => q.g), 0.5).toFixed(1)} m; muso contro muso ${this.fronte} volte, ${this.fronteT.toFixed(0)} s`); }
    return R;
  }
}
