// Rilievo in auto (giro/auto.html): quali strade sono già riprese e da che parte andare per finire le altre. Niente pagina qui dentro: si prova anche in Node (tools/prova_rilievo.mjs)
export const PASSO = 10;                 // le strade si contano a pezzi di dieci metri
const CELLA = 60, LARGO = 17;            // il GPS del telefono sbaglia di qualche metro: un pezzo è preso se ci si passa entro 17 m nello stesso verso, o in quello opposto
class Coda { constructor() { this.a = []; } get n() { return this.a.length; }
  push(k, v) { const a = this.a; let i = a.length; a.push([k, v]); while (i) { const p = (i - 1) >> 1; if (a[p][0] <= k) break; a[i] = a[p]; i = p; } a[i] = [k, v]; }
  pop() { const a = this.a, t = a[0], u = a.pop(), n = a.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= u[0]) break; a[i] = a[c]; i = c; } a[i] = u; } return t; } }
const giro = (a) => ((a + 540) % 360) - 180, gradi = (dx, dz) => (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;   // gradi da nord, x a est, z a sud

export class Rilievo {
  constructor(j) {
    this.zone = j.zone; this.nomi = j.nomi; this.usc = Array.from({ length: j.n }, () => []); this.griglia = new Map(); let q = 0;
    this.E = j.e.map(([a, b, n, ow, g, zo, L], i) => {
      const S = [0]; for (let k = 2; k < L.length; k += 2) S.push(S[S.length - 1] + Math.hypot(L[k] - L[k - 2], L[k + 1] - L[k - 1])); const l = S[S.length - 1], m = Math.max(1, Math.round(l / PASSO));
      const e = { i, a, b, n: this.nomi[n], ow, g, zo, L, S, l, q, m }; q += m;
      if (ow >= 0) this.usc[a].push(i * 2); if (ow <= 0) this.usc[b].push(i * 2 + 1);   // tratto diretto: i*2 da a verso b, i*2+1 al contrario
      for (let k = 0; k < m; k++) { const [x, z, v] = this.a(e, (k + 0.5) / m * l), c = Math.floor(x / CELLA) + ',' + Math.floor(z / CELLA); if (!this.griglia.has(c)) this.griglia.set(c, []); this.griglia.get(c).push([x, z, v, e, k]); }
      return e; });
    // solo la rete da cui si può sempre tornare indietro: un senso unico che finisce fuori dalla mappa non entra nel percorso né nel conto
    const vista = (n0, vic) => { const V = new Uint8Array(j.n), P = [n0]; V[n0] = 1; while (P.length) for (const n of vic[P.pop()]) if (!V[n]) { V[n] = 1; P.push(n); } return V; }, av = Array.from({ length: j.n }, () => []), ind = Array.from({ length: j.n }, () => []);
    for (const e of this.E) { if (e.ow >= 0) { av[e.a].push(e.b); ind[e.b].push(e.a); } if (e.ow <= 0) { av[e.b].push(e.a); ind[e.a].push(e.b); } }
    let M = null, mx = 0; const F = new Uint8Array(j.n); for (let n = 0; n < j.n; n++) { if (F[n] || !av[n].length) continue; const A = vista(n, av), B = vista(n, ind); let c = 0; for (let k = 0; k < j.n; k++) if (A[k] && B[k]) { F[k] = 1; c++; } if (c > mx) { mx = c; M = A.map((v, k) => v & B[k]); } if (mx > j.n / 2) break; }
    for (const e of this.E) e.iso = !(M[e.a] && M[e.b]); for (let n = 0; n < j.n; n++) this.usc[n] = this.usc[n].filter((t) => !M[n] || !this.E[t >> 1].iso);
    this.N = q; this.preso = new Uint8Array(q); this.saltato = new Set(); this.cerca = new Set(j.zone.map((_, k) => k)); this.piano = null; this.fuori = 0; this.su = null;
  }
  // punto e verso a s metri dall'inizio del tratto
  a(e, s) { let k = 1; while (k < e.S.length - 1 && e.S[k] < s) k++; const f = Math.min(1, Math.max(0, (s - e.S[k - 1]) / (e.S[k] - e.S[k - 1] || 1))), i = k * 2, L = e.L; return [L[i - 2] + (L[i] - L[i - 2]) * f, L[i - 1] + (L[i + 1] - L[i - 1]) * f, gradi(L[i] - L[i - 2], L[i + 1] - L[i - 1])]; }
  vicini(x, z) { const R = [], cx = Math.floor(x / CELLA), cz = Math.floor(z / CELLA); for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { const c = this.griglia.get((cx + i) + ',' + (cz + k)); if (c) R.push(...c); } return R; }
  // la camera è passata da (x, z) andando verso dir (null: fermi): segna i pezzi presi, torna quanti sono nuovi. Vale solo la strada più vicina e le sue pari
  passa(x, z, dir) {
    if (dir === null) return 0; const V = []; for (const p of this.vicini(x, z)) { let g = Math.abs(giro(p[2] - dir)); if (g > 90) g = 180 - g; const d = Math.hypot(p[0] - x, p[1] - z); if (g < 40 && d < LARGO + 5) V.push([d, p]); }
    if (!V.length) return 0; let m = 1e9; for (const v of V) m = Math.min(m, v[0]); let n = 0; for (const [d, p] of V) if (d < Math.max(PASSO * 0.8, Math.min(LARGO, m + 6))) { const o = p[3].q + p[4]; if (!this.preso[o]) { this.preso[o] = 1; n++; } } return n;
  }
  fatto(e) { let n = 0; for (let k = 0; k < e.m; k++) n += this.preso[e.q + k]; return n / e.m; }
  manca(e, finti) { return !e.g && !e.iso && this.cerca.has(e.zo) && !this.saltato.has(e.i) && !(finti && finti.has(e.i)) && this.fatto(e) < (e.m < 4 ? 0.5 : 0.75); }
  conto(zo) { let t = 0, f = 0; for (const e of this.E) if (!e.g && !e.iso && (zo === undefined || e.zo === zo)) { t += e.l; f += e.l * (this.saltato.has(e.i) ? 1 : this.fatto(e)); } return [f, t]; }
  // su che strada siamo: tratto diretto e metri dall'inizio nel verso di marcia
  dove(x, z, dir) {
    let b = 1e9, r = null; for (const [px, pz, v, e, k] of this.vicini(x, z)) for (const s of [0, 1]) { if (e.ow > 0 && s || e.ow < 0 && !s) continue; const g = dir === null ? 0 : Math.abs(giro(v + s * 180 - dir)), d = Math.hypot(px - x, pz - z); if (d > 45) continue; const c = d + g * 0.35 - (this.piano && this.piano.T.some((t) => t === e.i * 2 + s) ? 6 : 0); if (c < b) { b = c; const m = (k + 0.5) / e.m * e.l; r = { t: e.i * 2 + s, s: s ? e.l - m : m, d }; } } return r; }
  verso(t, fine) { const e = this.E[t >> 1], g = t & 1, s = Math.min(12, e.l / 2), v = this.a(e, fine ? (g ? s / 2 : e.l - s / 2) : (g ? e.l - s / 2 : s / 2))[2]; return (v + (g ? 180 : 0)) % 360; }
  capo(t) { const e = this.E[t >> 1]; return t & 1 ? e.a : e.b; }
  // dal tratto t (metri rimasti r) alla strada da riprendere più comoda: costo in metri, le svolte e soprattutto le inversioni costano
  cercaVia(t, r, finti) {
    const C = new Coda(), D = new Map([[t, r]]), P = new Map(); C.push(r, t); let giri = 0;
    while (C.n && giri++ < 9000) { const [d, u] = C.pop(); if (d > D.get(u)) continue; if (u !== t && this.manca(this.E[u >> 1], finti)) { const V = []; for (let q = u; q !== t; q = P.get(q)) V.push(q); return V.reverse(); }
      const n = this.capo(u), v0 = this.verso(u, true), U = this.usc[n]; for (const q of U) { const inv = (q >> 1) === (u >> 1), e = this.E[q >> 1], g = Math.abs(giro(this.verso(q) - v0)), m = this.manca(e, finti), c = d + (inv ? (U.length === 1 ? 40 : 260) : g > 40 ? 18 : 0) + (m ? 0 : e.l) + (m ? Math.min(60, e.l * 0.15) : 0); if (c < (D.get(q) ?? 1e18)) { D.set(q, c); P.set(q, u); C.push(c, q); } } }
    return null;
  }
  // una fila di strade da fare, per almeno un chilometro e mezzo: così la svolta dopo si sa sempre in tempo
  prepara(p) {
    const finti = new Set([p.t >> 1]), T = [p.t]; let l = this.E[p.t >> 1].l - p.s, t = p.t; for (let k = 0; k < 40 && l < 1500; k++) { const V = this.cercaVia(t, k ? 0 : l, finti); if (!V) break; for (const q of V) { T.push(q); finti.add(q >> 1); l += this.E[q >> 1].l; } t = T[T.length - 1]; }
    this.piano = T.length > 1 || this.manca(this.E[p.t >> 1]) ? { T, i: 0 } : null; this.fuori = 0;
  }
  // a ogni posizione: dove siamo nel piano, e un piano nuovo se si è cambiata strada o se sta per finire. ora in ms
  segui(x, z, dir, ora) {
    const p = this.su = this.dove(x, z, dir); if (!p) return null; const T = this.piano?.T; let i = T ? T.indexOf(p.t, this.piano.i) : -1; if (i > this.piano?.i + 6) i = -1;
    if (i >= 0) { this.piano.i = i; this.fuori = 0; let l = -p.s; for (let k = i; k < T.length; k++) l += this.E[T[k] >> 1].l; if (l < 500 || this.manca(this.E[T[T.length - 1] >> 1]) === false) this.prepara(p); }
    else { this.fuori ||= ora; if (!T || ora - this.fuori > 3500) this.prepara(p); }
    return p;
  }
  // la prossima svolta vera: {d metri, k: 'destra' | 'sinistra' | 'inversione' | 'dritto', via, forte}
  svolta() {
    const p = this.su, Q = this.piano; if (!p || !Q || Q.T[Q.i] !== p.t) return null; let d = this.E[p.t >> 1].l - p.s;
    for (let k = Q.i; k + 1 < Q.T.length; k++) { const u = Q.T[k], v = Q.T[k + 1], g = giro(this.verso(v) - this.verso(u, true)), n = this.capo(u), e = this.E[v >> 1], inv = (u >> 1) === (v >> 1), scelte = this.usc[n].filter((q) => (q >> 1) !== (u >> 1)).length;
      if (inv) return { d, k: 'inversione', via: e.n, n }; if (scelte > 1 && Math.abs(g) > 32) return { d, k: g > 0 ? 'destra' : 'sinistra', via: e.n, n, forte: Math.abs(g) > 60 }; d += e.l; }
    return { d, k: 'dritto', via: '', n: -1 };
  }
  salva() { let s = ''; const B = new Uint8Array(Math.ceil(this.N / 8)); this.preso.forEach((v, i) => { if (v) B[i >> 3] |= 1 << (i & 7); }); for (const b of B) s += String.fromCharCode(b); return btoa(s); }
  carica(s, saltati) { try { const u = atob(s); if (u.length === Math.ceil(this.N / 8)) for (let i = 0; i < this.N; i++) this.preso[i] = u.charCodeAt(i >> 3) >> (i & 7) & 1; } catch { } for (const i of saltati || []) this.saltato.add(i); }
}
