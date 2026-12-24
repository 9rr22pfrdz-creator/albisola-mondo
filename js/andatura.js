// Peso e scioltezza di chi va a piedi (gt63). Due parti che si parlano attraverso il Walker (js/foot.js):
// - la fisica: spinta, frenata e curva con inerzia, il corpo che gira con una sua velocità, l'inversione in corsa col perno (w.pn),
//   il caricamento del salto da fermo (w.carica) e la stima di quando si tocca terra (w.terra);
// - il corpo (js/persona.js): andature a fase unica (f = 0: tocca il destro, f = 0,5: il sinistro), piedi inchiodati al suolo mentre
//   appoggiano, passetti per assestarsi e girarsi da fermi, busto che si piega dove il corpo accelera davvero, sguardo che anticipa la
//   curva, fiato; in aria la corsa continua (volo) e si atterra sul piede dello stacco, o si aspetta il suolo (cade), o ci si agita.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, PI = Math.PI, PI2 = PI * 2, wrap = (a) => a - PI2 * Math.round(a / PI2), fra = (x) => x - Math.floor(x), lerp = (a, b, t) => a + (b - a) * t;
const FRENA = 19, LATO = 25, CARICA = 0.1;   // m/s²: arresto e curva; secondi: ci si piega prima del salto da fermo

// ---------------------------------------------------------------- fisica (solo a terra)
// spinta in avanti: forte da fermi, più debole verso la velocità dello scatto; camminando si parte morbidi
const motore = (v, vmax) => Math.min(24 - 1.75 * v, 7 + 3.6 * vmax);
export function spingi(w, dt, L, mx, mz, vmax, inp) {
  let v = Math.hypot(w.vx, w.vz); const ux = L > 0 ? mx / L : 0, uz = L > 0 ? mz / L : 0, svelto = inp && inp.esatto;
  if (L > 0.08) {
    const c = v > 0.3 ? (w.vx * ux + w.vz * uz) / v : 1, tx = ux * vmax, tz = uz * vmax;
    if (!w.pn && v > 2.4 && c < -0.42 && !(w.fisso > 0) && !svelto) { w.pn = 1; w.pnV = v; w.pnX = w.vx / v; w.pnZ = w.vz / v; const da = wrap(Math.atan2(ux, uz) - w.a); w.pnS = Math.abs(da) > 2.4 && w.gf !== undefined ? (perno(w.gf, v) ? -1 : 1) : Math.sign(da) || 1; }   // inversione: ci si gira dalla parte opposta al piede che si pianta
    if (v < 0.3) { let a = motore(v, vmax) * (w.fisso > 0 ? 1 : lerp(1, 0.4, sst(1.1, 2.5, Math.abs(wrap(Math.atan2(ux, uz) - w.a))))) * dt; if (svelto) a = 32 * dt; const dx = tx - w.vx, dz = tz - w.vz, d = Math.hypot(dx, dz), k = d > a ? a / d : 1; w.vx += dx * k; w.vz += dz * k; }
    else {   // lungo la direzione di marcia si spinge o si frena, di traverso tiene la suola: la curva ha un raggio, l'inversione un arresto
      const fx = w.vx / v, fz = w.vz / v, tf = tx * fx + tz * fz, tl = tx * fz - tz * fx; let af = tf > v ? motore(v, vmax) : tf > 0 ? lerp(FRENA, 13, tf / v) : FRENA, al = LATO; if (svelto) af = al = 32;
      if (tf > v && v < 2.5 && !(w.fisso > 0)) af *= lerp(1, 0.4, sst(1.1, 2.5, Math.abs(wrap(Math.atan2(ux, uz) - w.a))));
      if (tf < 0 && w.pk) af = Math.max(af, bordo(w, v, fx, fz));
      const df = clamp(tf - v, -af * dt, af * dt), dl = clamp(tl, -al * dt, al * dt); w.vx += fx * df + fz * dl; w.vz += fz * df - fx * dl;
    }
    if (w.pn) { const o = ux * w.pnX + uz * w.pnZ; if (o > -0.2 || w.fisso > 0 || (w.vx * ux + w.vz * uz > 1.6 && Math.abs(wrap(Math.atan2(ux, uz) - w.a)) < 0.6)) w.pn = 0; }
  } else {
    w.pn = 0; if (v > 0) { const a = (svelto ? 42 : v < 2.2 ? 12 : Math.max(FRENA, w.pk && v > 1 ? bordo(w, v, w.vx / v, w.vz / v) : 0)) * dt, k = Math.max(0, v - a) / v; w.vx *= k; w.vz *= k; }
  }
}
// chi frena non scivola oltre un ciglio: la frenata che basta a fermarsi prima (0: nessun bordo sulla strada d'arresto)
function bordo(w, v, fx, fz) {
  const D = v * v / (2 * FRENA) + 0.35; for (let d = 0.35; d < D + 0.3; d += 0.35) if (w.surf(w.x + fx * d, w.z + fz * d) < w.y - 0.85) return Math.min(90, v * v / (2 * Math.max(0.05, d - 0.5)));
  return 0;
}
// quale piede si pianta per invertire la marcia: quello che toccherebbe terra più vicino al momento buono (true: il sinistro)
function perno(f, v) { const n = clamp((v - 3.2) / FRENA, 0.07, 0.32) * 1.75, d = (p) => { const x = fra(p - f); return Math.min(Math.abs(x - n), Math.abs(x + 1 - n)); }; return d(0.5) < d(0); }
// il corpo gira verso (mx, mz) con la sua inerzia (molla smorzata, passo implicito: stabile anche a pochi fotogrammi al secondo)
export function gira(w, dt, L, mx, mz) {
  if (w.fisso > 0) { w.fisso--; w.va = 0; return; }   // lo gira chi mira (js/main.js, js/weapons.js)
  if (L <= 0.08) { w.va *= Math.exp(-11 * dt); w.a += w.va * dt; return; }
  let da = wrap(Math.atan2(mx, mz) - w.a), o = 16, m = 10.5; const v = Math.hypot(w.vx, w.vz);
  if (w.pn) { if (da * w.pnS < 0 && Math.abs(da) > 1.4) da += w.pnS * PI2; const q = 1 - clamp((w.vx * w.pnX + w.vz * w.pnZ) / w.pnV, 0, 1); o = lerp(5, 18, sst(0.3, 0.8, q)); m = 13; }
  else { if (Math.abs(da) > 2.6 && w.va * da < 0) da -= Math.sign(da) * PI2; if (v < 2 && Math.abs(da) > 0.8) { o = 13; m = 9; } }
  w.va = clamp((w.va + o * o * da * dt) / (1 + 2 * o * dt + o * o * dt * dt), -m, m); w.a += w.va * dt;
}
// fra quanto si tocca terra, seguendo la parabola (ogni quattro fotogrammi; in mezzo si conta alla rovescia)
export function stima(w, dt, g) {
  w.terra = Math.max(0, w.terra - dt); if (w.stN-- > 0) return; w.stN = 3; const y0 = w.y; let t = 0;
  for (let h = 0.08; t < 2.4; t += h) { const u = t + h, y = y0 + w.vy * u - g * u * u / 2; if (w.vy - g * u > 0) continue; const s = w.w.surfaceAt(w.x + w.vx * u, w.z + w.vz * u, Math.max(y0, y) + 0.3); if (y <= s) { const ya = y0 + w.vy * t - g * t * t / 2; w.terra = t + h * clamp((ya - s) / (ya - y || 1), 0, 1); return; } }
  w.terra = 2.4;
}
export { CARICA };

// ---------------------------------------------------------------- corpo
const NOMI = ['piano', 'passo', 'trotto', 'corri', 'scatta'], PH = [0, 0.5];
export class Andatura {
  // K: gli attrezzi di js/persona.js (campiona, mischia, quaternioni, cinematica inversa)
  constructor(b, K) {
    this.b = b; this.K = K; this.O = K.ossa(b); this.g = NOMI.map((n) => b.clip(n)); this.f = 0; this.pr = 0; this.D = 1.5; this.to = 0.6; this.x = this.z = NaN; this.vx = this.vz = this.sp = this.sa = 0; this.ax = this.az = 0; this.lx = this.lz = this.wx = this.wz = 0; this.mv = 0;
    this.rv = this.rs = this.rc = this.ra = this.rm = this.rf = 0; this.u = 0; this.aria = false; this.at = 0; this.lt = 9; this.lm = 0; this.iy = this.iv = 0; this.vy = 0; this.look = 0; this.aff = 0; this.t = Math.random() * 50; this.pm = 0; this.pa = -1; this.salda = 0; this.pf = 0; this.pt = 0; this.drop = 0; this.hd = 0; this.yl = NaN; this.quieto = 0; this.pe = 0; this.pn = 0; this.ks = 1; this.hs = this.hl = 0;
    this.P = [0, 1].map(() => ({ on: 0, x: 0, z: 0, r: 0, ox: 0, oz: 0, or: 0, s: -1, ax: 0, az: 0, ar: 0, d: 0.3, g: NaN, e: 0, e0: 0, sx: 0, sy: 0, sz: 0, lx: 0, ly: 0, lz: 0, le: 0, v: 0, dx: NaN, dz: 0, dr: 0 })); this.th = 0; this.tr = 0; this.q1 = [0, 0, 0, 1]; this.q2 = [0, 0, 0, 1]; this.v2 = [0, 1, 2, 3].map(() => [0, 0, 0]); this.f0 = [0, 0]; this.b0 = [0, 0]; this.q0 = [0, 0].map(() => [0, 0, 0, 1]);
  }
  azzera() { this.x = NaN; this.vx = this.vz = this.sp = this.sa = 0; this.ax = this.az = this.lx = this.lz = this.wx = this.wz = 0; this.rv = this.rs = this.rc = this.ra = this.rm = this.rf = 0; this.aria = false; this.at = 0; this.lt = 9; this.iy = this.iv = 0; this.pm = 0; this.hd = this.drop = 0; this.yl = NaN; this.mv = 0; this.pe = 0; this.ks = 1; this.hs = 0; for (const p of this.P) { p.on = 0; p.s = -1; p.ox = p.oz = p.or = 0; p.g = p.dx = NaN; p.e = p.e0 = 0; } }
  // andature vicine alla velocità v: indice, peso della seguente, falcata, durata dell'appoggio
  tappa(v) { const G = this.g; let i = 0; while (i < 3 && v > G[i + 1].v) i++; const t = this.k = clamp((v - G[i].v) / (G[i + 1].v - G[i].v), 0, 1); this.i = i; this.D = lerp(G[i].D, G[i + 1].D, t) * (v < G[0].v ? 0.5 + 0.5 * v / G[0].v : v > G[4].v ? v / G[4].v : 1); this.to = lerp(G[i].to, G[i + 1].to, t); const e = sst(0.14, 0.55, Math.abs(this.pe)); this.ks = 1 - e * lerp(0.36, 0.2, sst(2.4, 5, v)); this.D *= this.ks; }   // su scale e pendii il passo si accorcia (ks) e si fa più fitto
  // osso n girato di q nello spazio del padre
  gira(A, n, x, y, z, a) { const { qmul, BI } = this.K, q = this.q1, s = Math.sin(a / 2), Q = A.Q[BI[n]], c = this.q2; q[0] = x * s; q[1] = y * s; q[2] = z * s; q[3] = Math.cos(a / 2); c[0] = Q[0]; c[1] = Q[1]; c[2] = Q[2]; c[3] = Q[3]; qmul(Q, q, c); }

  // un fotogramma: la posa di base in A (a terra e in aria). Scrive w.gf (fase) e w.ph (per il suono dei passi)
  base(w, dt, A, C, S) {
    const { sample, mixp } = this.K, b = this.b, cl = (n) => b.clip(n), W = w.x !== undefined, iv = dt > 1e-4 ? 1 / dt : 0; this.t += dt; const t = this.t;
    // ---- come si muove davvero
    let vx = 0, vz = 0; if (W) { if (this.x === this.x) { vx = (w.x - this.x) * iv; vz = (w.z - this.z) * iv; } if (Math.hypot(vx, vz) > 14 || !iv) { vx = this.vx; vz = this.vz; } this.x = w.x; this.z = w.z; } else { vx = Math.sin(w.a || 0) * (w.speed || 0); vz = Math.cos(w.a || 0) * (w.speed || 0); }
    if (iv) { const e = 1 - Math.exp(-dt * 20), k = Math.min(1, 34 / (Math.hypot(vx - this.vx, vz - this.vz) * iv + 1e-6)) * iv; this.ax += ((vx - this.vx) * k - this.ax) * e; this.az += ((vz - this.vz) * k - this.az) * e; this.vx = vx; this.vz = vz; }
    const v = Math.hypot(this.vx, this.vz), sp = (this.sp += (v - this.sp) * (1 - Math.exp(-dt * 28))), aria = !w.ground && !w.swim, L = W ? Math.hypot(w.wx || 0, w.wz || 0) : 0, back = Math.cos(w.strafe || 0) < -0.2 ? -1 : 1, pn = w.pn && !aria ? 1 : 0;
    const verso = (r, k, u) => clamp(k, r - dt * u, r + dt * u);
    if (!aria) { this.sa += (Math.max(sp, pn ? 3.2 : 0) - this.sa) * (1 - Math.exp(-dt * (pn ? 9 : 22))); this.tappa(this.sa); }
    // ---- stacco, volo, atterraggio
    if (aria && !this.aria) {
      this.aria = true; this.at = 0; this.salto = w.salta > 0; this.kc = this.salto ? sst(1.2, 3.2, W ? Math.max(sp, Math.hypot(w.vx || 0, w.vz || 0)) : sp) : 1; this.tf = this.salto ? 2 * w.salta / 13.5 : 0; this.y0 = w.y; const r = fra(this.f), n = Math.floor(this.f); this.ps = r >= 0.42 && r < 0.92 ? 1 : 0; this.ft = this.ps ? n + 1.5 : r < 0.42 ? n + 1 : n + 2; this.pm = 0;
    } else if (!aria && this.aria) {
      this.aria = false; const h = -this.vy; this.lt = 0; this.lm = this.at > 0.12 ? clamp((h - 2.4) / 7.5, 0.06, 1) : 0; if (this.at > 0.12) this.iv -= clamp(h, 0, 10) * lerp(0.42, 0.2, sst(5, 9, h)); if (this.rc > 0.4 || this.kc < 0.5) this.f = Math.ceil(this.f); else this.f = Math.max(this.f, this.ft - 0.03);
    }
    if (w.tocco) { const h = w.tocco; w.tocco = 0; if (!aria) { this.lt = 0; this.lm = clamp((h - 2.4) / 7.5, 0.06, 1); this.iv -= clamp(h, 0, 10) * lerp(0.42, 0.2, sst(5, 9, h)); } }   // giù dalla vela (js/velivoli.js): stessa molla di chi atterra da un salto
    if (aria) {
      this.at += dt; this.vy = w.vy; const tF = this.tf - this.at, te = w.terra ?? tF, tr = Math.min(Math.max(tF, 0), te), giu = !this.salto || (tF < 0.2 && te > Math.max(tF, 0) + 0.12) || (this.rc > 0 && w.vy < -8);
      if (this.salto) { const m = this.ft - (giu ? 0.09 : 0) - this.f; this.pr = clamp(m / Math.max(tr, 0.06), 0, 2.2); if (this.pr * dt > m) this.pr = m > 0 ? m * iv : 0; } else this.pr *= Math.exp(-7 * dt);
      this.f += this.pr * dt; this.u = 0.1 + 0.9 * clamp(this.at / (this.tf || 1), 0, 1);
      this.rv = verso(this.rv, this.salto ? this.kc : 0, 9); this.rs = verso(this.rs, this.salto ? 1 - this.kc : 0, 10); this.rc = verso(this.rc, giu ? 1 : 0, this.salto ? 4.2 : 4.6); this.ra = verso(this.ra, giu && w.vy < -8 && te > 0.28 ? 1 : 0, te < 0.3 ? 5 : 3.4);
    } else {
      this.lt += dt; const car = w.carica > 0 ? 1 - w.carica / CARICA : 0; if (car > 0) { this.rs = Math.max(this.rs, sst(0, 0.9, car)); this.u = 0.1 * car; } else this.rs = verso(this.rs, 0, 9); this.rv = verso(this.rv, 0, 7.5); this.rc = verso(this.rc, 0, 6.5); this.ra = verso(this.ra, 0, 8);
      if (w.fase) { this.f = Math.floor(this.f) + 1 + (w.fase < 0 ? 0.03 : 0.53); w.fase = 0; this.salda = 1; }   // dopo un volteggio il passo riprende dal piede che ha toccato (-1 destro, 1 sinistro)
      this.passo(w, dt, sp, back, pn);
    }
    if (this.f > 1e4 || this.f < -1e4) this.f = fra(this.f); w.gf = fra(this.f); if (sp > 0.5 && !w.swim) { w.ph = Math.abs(this.f) * PI2; w.cad = Math.abs(this.pr); }
    this.mv = aria ? this.mv : verso(this.mv, pn ? 1 : Math.min(1, sp / 0.75), sp > 0.3 ? 9 : 10); const mv = this.mv, still = 1 - Math.min(1, sp / 0.9);
    // ---- pose
    sample(cl('fermo'), b.t, A.Q, A.H); if (w.talk && still > 0) { sample(cl('talk'), b.t, C.Q, C.H); mixp(A, A, C, still); }
    if (mv > 0) { const G = this.g, i = this.i; sample(G[i], this.f * G[i].d, C.Q, C.H); if (this.k > 0) { sample(G[i + 1], this.f * G[i + 1].d, S.Q, S.H); mixp(C, C, S, this.k); } mixp(A, A, C, sst(0, 1, mv)); }
    if (this.rv > 0) { const c = cl('volo'); sample(c, this.f * c.d, C.Q, C.H); mixp(A, A, C, sst(0, 1, this.rv)); }
    if (this.rs > 0) { sample(cl('salto'), this.u, C.Q, C.H); mixp(A, A, C, sst(0, 1, this.rs)); }
    if (this.rc > 0) { const c = cl('cade'); sample(c, 0.75 * t, C.Q, C.H); if (this.ra > 0) { const a = cl('agita'); sample(a, t, S.Q, S.H); mixp(C, C, S, sst(0, 1, this.ra)); } mixp(A, A, C, sst(0, 1, this.rc)); }
    // ammortizzata: giù in un decimo, su con calma; di corsa resta quasi solo la molla delle gambe (iy)
    if (!aria && this.lt < 1.6) { const T = 0.3 + 0.45 * this.lm, st = w.stun > 0.15 ? 1 : 0; this.rm = this.lm * (this.lt < 0.09 ? sst(-0.03, 0.09, this.lt) : st ? 1 : 1 - sst(0, 1, (this.lt - 0.09) / T)) * lerp(1, 0.35, sst(1.2, 4, sp)); if (st && this.lt > 0.09) this.lt = 0.09; if (this.rm > 0.01) { sample(cl('molla'), clamp(0.35 + this.lm * 0.75, 0, 1), C.Q, C.H); mixp(A, A, C, this.rm); } } else this.rm = 0;
    // frenata: petto indietro e braccia che tengono l'equilibrio
    const fr = v > 0.4 && !aria ? -(this.ax * this.vx + this.az * this.vz) / v : 0; this.rf = verso(this.rf, sst(5, 16, fr) * sst(0.6, 3, v) * 0.7, 7); if (this.rf > 0.01 && !w.atk) { sample(cl('frena'), 0, C.Q, C.H); b.upper(A, C, this.rf); }
    this.vivo(w, dt, A, still, L, sp, pn, aria);
  }
  // la fase del passo a terra: la strada fatta, o il piano di chi inverte la marcia (si pianta il piede esterno, ci si gira sopra, si spinge)
  passo(w, dt, sp, back, pn) {
    // si parte: si alza il piede rimasto indietro (o quello dalla parte dove ci si gira), e il primo passo non aspetta la velocità
    const via = sp > 0.12 && this.sa > 0.1 && Math.hypot(w.wx || 0, w.wz || 0) > 0.1; if (!via) { if (sp < 0.3) this.pa = -1; } else if (this.pa < 0) { this.pa = 0; if (!pn && this.mv < 0.4 && this.lt > 0.3) { const va = w.va || 0, p = this.P, j = Math.abs(va) > 2 ? (va > 0 ? 1 : 0) : this.dietro(w) ? 1 : 0; this.f = Math.floor(this.f) + 1 + PH[j] + (Math.hypot(this.ax, this.az) > 12 ? 0.68 : 0.75); this.salda = 1; } } else this.pa += dt;
    let pr = back * sp / this.D * (1 + 0.025 * Math.sin(this.t * 1.31) * (this.sa > 1 ? 1 : 0));
    if (this.pa >= 0 && this.pa < 0.3 && !pn) pr = back * Math.max(Math.abs(pr), 1.25 + 0.12 * Math.min(6, Math.hypot(this.ax, this.az) * 0.3));
    if (pn && !this.pm) { this.pm = 1; this.pf = w.pnS < 0 ? 1 : 0; const g = fra(this.f - PH[this.pf]); this.pd = g < this.to * 0.45 ? 0 : 1 - g; this.pt = Math.max(clamp((sp - 3.2) / FRENA, 0.07, 0.34), this.pd / 3.2); if (this.pd > 0.62) { this.pf = 1 - this.pf; this.pd = fra(this.pd + 0.5); this.pt = Math.max(0.07, this.pd / 3); } }
    if (this.pm === 1) { if (this.pd <= 0.004 || !pn) this.pm = pn ? 2 : 0; else { const d = Math.min(this.pd, this.pd * dt / Math.max(this.pt, dt)); this.pd -= d; this.pt -= dt; pr = d / Math.max(dt, 1e-3); } }
    if (this.pm === 2) { const g = fra(this.f - PH[this.pf]); if (!pn || g > this.to + 0.08) this.pm = pn ? 3 : 0; else pr = this.to / 0.27; }
    if (this.pm === 3) { if (!pn) this.pm = 0; else pr = Math.max(pr, 1.5); }
    // taglio di lato in corsa: se il piede esterno sta per toccare, arriva prima
    if (!pn && sp > 3 && w.va && Math.abs(w.va) > 3) { const p = w.va > 0 ? 0 : 1, d = fra(PH[p] - this.f); if (d < 0.3) pr *= 1 + 0.6 * sst(3, 7, Math.abs(w.va)) * sst(0, 0.1, d); }
    this.pr = lerp(this.pr, pr, this.pm ? 1 : 1 - Math.exp(-dt * 30)); this.f += this.pr * dt;
  }
  // il sinistro è il più indietro rispetto al moto?
  dietro(w) { const p = this.P; return (p[1].x - p[0].x) * this.vx + (p[1].z - p[0].z) * this.vz < 0; }
  // quello che non è mai uguale: sguardo e spalle che anticipano la curva, un ciclo diverso dall'altro, fiato e assestamento
  vivo(w, dt, A, still, L, sp, pn, aria) {
    const t = this.t, mira = (w.arm && w.arm.aim > 0.1) || w.guard > 0.1 || w.atk || w.push ? 1 : 0, e = 1 - Math.exp(-dt * 11);
    let da = 0; if (!mira && L > 0.1) { da = wrap(Math.atan2(w.wx, w.wz) - (w.a || 0)); if (pn && da * w.pnS < 0) da = w.pnS * 1.2; da = clamp(da, -1.25, 1.25); } this.look += (da - this.look) * e; const l = this.look;
    if (Math.abs(l) > 0.004) { this.gira(A, 'sp2', 0, 1, 0, l * 0.12); this.gira(A, 'sp3', 0, 1, 0, l * 0.16); this.gira(A, 'neck', 0, 1, 0, l * 0.24); this.gira(A, 'head', 0, 1, 0, l * 0.34); }
    const m = Math.min(1, sp / 2) * (mira ? 0.3 : 1), n1 = Math.sin(t * 1.07) * 0.6 + Math.sin(t * 2.23 + 1) * 0.4, n2 = Math.sin(t * 0.83 + 2) * 0.6 + Math.sin(t * 1.91) * 0.4, n3 = Math.sin(t * 1.37 + 4) * 0.5 + Math.sin(t * 2.71 + 3) * 0.5;
    if (m > 0.02) { this.gira(A, 'sp2', 0, 1, 0, 0.026 * n1 * m); this.gira(A, 'sp3', 0, 0, 1, 0.018 * n2 * m); this.gira(A, 'uarmR', 1, 0, 0, 0.075 * n3 * m); this.gira(A, 'uarmL', 1, 0, 0, 0.075 * n2 * m); this.gira(A, 'head', 0, 1, 0, 0.05 * n2 * m); this.gira(A, 'head', 1, 0, 0, 0.03 * n3 * m); }
    // fiato: corto dopo lo scatto, col busto un po' chino; piano da riposati
    const corre = w.sprinting && sp > 6; this.aff = clamp(this.aff + dt * (corre ? 0.14 : -0.085), 0, 1); const a = Math.max(this.aff, w.stamina !== undefined ? 0.8 * (1 - w.stamina) : 0) * (aria ? 0.3 : 1), k = lerp(0.35, 1, still); this.fi = (this.fi || 0) + dt * (0.26 + 0.75 * a) * PI2; const r = Math.sin(this.fi) + 0.25 * Math.sin(2 * this.fi - 0.6), h = (0.012 + 0.045 * a) * k;
    this.gira(A, 'sp3', 1, 0, 0, -h * r); this.gira(A, 'head', 1, 0, 0, h * r * 0.8); this.gira(A, 'clavR', 0, 0, 1, -h * 0.9 * r); this.gira(A, 'clavL', 0, 0, 1, h * 0.9 * r); if (a > 0.1 && still > 0 && !mira) { const g = sst(0.15, 0.7, a) * still; this.gira(A, 'sp1', 1, 0, 0, 0.13 * g); this.gira(A, 'head', 1, 0, 0, -0.09 * g); this.gira(A, 'uarmR', 0, 0, 1, -0.06 * g); this.gira(A, 'uarmL', 0, 0, 1, 0.06 * g); }
    // molla dell'atterraggio: le gambe cedono, il busto va avanti, le braccia scendono dopo
    this.iv = (this.iv - 196 * this.iy * dt) / (1 + 21 * dt + 196 * dt * dt); this.iy += this.iv * dt; if (Math.abs(this.iy) + Math.abs(this.iv) < 1e-4) this.iy = this.iv = 0; if (this.iy) { this.gira(A, 'sp1', 1, 0, 0, -this.iy * 1.4); this.gira(A, 'uarmR', 1, 0, 0, this.iv * 0.12); this.gira(A, 'uarmL', 1, 0, 0, this.iv * 0.12); }
  }
  // inclinazione di tutto il corpo verso dove accelera (in assetti di mondo: girandosi su un perno resta piegato dalla parte giusta)
  piega(w, dt, on) {
    const k = on ? 0.0145 + 0.009 * this.rf : 0, tx = clamp(this.ax * k, -0.4, 0.4), tz = clamp(this.az * k, -0.4, 0.4), o = 17; this.wx = (this.wx + o * o * (tx - this.lx) * dt) / (1 + 2 * o * dt + o * o * dt * dt); this.wz = (this.wz + o * o * (tz - this.lz) * dt) / (1 + 2 * o * dt + o * o * dt * dt); this.lx += this.wx * dt; this.lz += this.wz * dt;
    const s = Math.sin(w.a || 0), c = Math.cos(w.a || 0); this.th = this.lx * s + this.lz * c; this.tr = -(this.lx * c - this.lz * s);
  }

  // ---------------------------------------------------------------- piedi
  // Ogni piede che appoggia resta inchiodato dov'è (scarto o = chiodo - mossa); quando si alza lo scarto si scioglie prima che ricada.
  // Da fermi, se il chiodo è lontano da dove la mossa lo vuole o il corpo si è girato, si fa un passetto. gd(x, z) = quota del suolo
  piedi(w, dt, H, gd, legs, on, til) {
    const { BI, WQ, WP, O, rest, ik2, qrot, qmul, L1, L2 } = this.O, P = this.P, s = Math.sin(w.a || 0), c = Math.cos(w.a || 0), W = w.x !== undefined && on, aria = this.aria, libero = this.b.fl > 0 || legs < 0.5 || w.stun > 0.4 && this.lt > 1, gait = (this.mv > 0.45 || w.pn) && this.sp + (w.pn ? 9 : 0) > 0.32, LM = (L1 + L2) * 0.993;
    const va = w.va || 0, V = this.v2, F0 = this.f0, B0 = this.b0, Q0 = this.q0;
    if (!on && !(aria && this.at < (this.salto ? 0.13 : 0.24))) { for (const p of P) { p.on = 0; p.s = -1; p.g = p.dx = NaN; const k = Math.exp(-14 * dt); p.ox *= k; p.oz *= k; p.or *= k; } this.drop *= Math.exp(-14 * dt); this.hd *= Math.exp(-14 * dt); this.yl = NaN; return; }
    if (aria) { if (this.salto) this.stacco(w, H, dt); else this.lascia(w, H, dt); return; }
    // i gradini: la quota del corpo salta, il bacino no
    if (this.yl === this.yl) { const d = w.y - this.yl; if (Math.abs(d) > 0.045 && Math.abs(d) < 0.7) this.hd -= d - Math.sign(d) * 0.045; } this.yl = w.y;
    const ti = [-til[0], -til[1], -til[2], til[3]]; for (let j = 0; j < 2; j++) { const f = BI[j ? 'footL' : 'footR']; F0[j] = qrot(ti, WP[f]); B0[j] = qrot(ti, WP[BI[j ? 'toeL' : 'toeR']]); qmul(Q0[j], ti, WQ[f]); }   // i piedi vanno dove li mette la mossa diritta: a piegarsi è il corpo sopra
    const mu = Math.hypot(this.vx, this.vz), mx = mu > 0.3 ? this.vx / mu : 0, mz = mu > 0.3 ? this.vz / mu : 0, lx = mx * c - mz * s, lz = mx * s + mz * c;   // verso del moto, nel mondo e nello spazio dell'eroe
    if (gd && W && mu > 0.3) { if ((this.pn ^= 1)) { const a = gd(w.x + mx * 0.6, w.z + mz * 0.6) - w.y, d = gd(w.x - mx * 0.6, w.z - mz * 0.6) - w.y, q = clamp(((Math.abs(a) < 0.62 ? a : 0) - (Math.abs(d) < 0.62 ? d : 0)) / 1.2, -1, 1); if (q === q) this.pe += (q - this.pe) * Math.min(1, dt * 16); } } else this.pe *= Math.exp(-6 * dt);
    if (this.ks < 0.995 && gait) for (let j = 0; j < 2; j++) { const m = (B0[j][0] * lx + B0[j][2] * lz) * (this.ks - 1), h = m * lx, k = m * lz; F0[j][0] += h; F0[j][2] += k; B0[j][0] += h; B0[j][2] += k; }
    const scende = sst(0.1, 0.45, -this.pe) * (1 - 0.6 * sst(2.4, 5, this.sp));   // in discesa il piede dietro è già in alto: si alza appena
    if (scende > 0.02 && gait) for (let j = 0; j < 2; j++) { const q = Q0[j], F = F0[j], B = B0[j], a = 2 * Math.atan2(q[0], q[3]); if (a < 0.1 || a > 2.6) continue; const d = -a * 0.6 * scende, cd = Math.cos(d), sd = Math.sin(d), y = F[1] - B[1], z = F[2] - B[2]; F[1] = B[1] + y * cd - z * sd; F[2] = B[2] + y * sd + z * cd; const e = this.q1; e[0] = Math.sin(d / 2); e[1] = e[2] = 0; e[3] = Math.cos(d / 2); qmul(q, e, q.slice()); }   // e il piede resta più piatto
    this.quieto = this.sp < 0.15 && Math.abs(va) < 0.3 ? this.quieto + dt : 0; let need = 0;
    for (let j = 0; j < 2; j++) {
      const p = P[j], o = P[1 - j], b = B0[j], X = w.x + b[0] * c + b[2] * s, Z = w.z - b[0] * s + b[2] * c, B = V[j], q = Q0[j], yw = (w.a || 0) + Math.atan2(-2 * (q[0] * q[2] - q[3] * q[1]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])); let alza = 0; if (this.salda && W && p.dx === p.dx) { p.ox = p.dx - X; p.oz = p.dz - Z; p.or = clamp(wrap(p.dr - yw), -1, 1); }   // la fase è ripartita: il piede resta dov'era
      if (!W || libero) { p.on = 0; p.s = -1; p.ox = p.oz = p.or = 0; }
      else if (gait) {
        const g = fra(this.f - PH[j]), st = this.pr < 0 ? g > 0.04 && g < this.to : g < this.to - 0.02; p.s = -1;
        if (st && !(p.on && o.on && p.e > 0.6 && !w.pn)) { if (!p.on && p.e0 < 0.3) { p.on = 1; p.x = X + p.ox; p.z = Z + p.oz; p.r = yw + p.or + (w.pn && this.pf === j ? w.pnS * 0.45 : 0); } }
        else { p.on = 0; alza = -Math.sin(PI * clamp((g - this.to) / (1 - this.to), 0, 1)) * 0.032; const r = (this.pr < 0 ? g - this.to : 1 - g) - 0.12, k = 1 - Math.min(1, dt * Math.max(Math.abs(this.pr), 0.8) * 1.9 / Math.max(0.06, r)); p.ox *= k; p.oz *= k; p.or *= k; }
      } else {
        if (!p.on && p.s < 0) { p.s = 0; p.ax = p.ox; p.az = p.oz; p.ar = p.or; p.d = 0.22; }   // era a mezz'aria: si posa
        if (p.on) {
          const dx = p.x - X, dz = p.z - Z, dr = wrap(p.r - yw), e = Math.hypot(dx, dz), er = Math.abs(dr), voglia = e * 3 + er + (va * (j ? 1 : -1) > 0 ? 0.12 : 0);
          if ((e > 0.13 || er > 0.5 || (this.quieto > 0.12 && (e > 0.045 || er > 0.2))) && o.on && !need) { const O2 = P[1 - j]; if (j === 1 || !(O2.v > voglia)) { need = 1; p.on = 0; p.s = 0; p.ax = dx; p.az = dz; p.ar = dr; p.d = clamp(0.31 - 0.02 * Math.abs(va) - 0.15 * e, 0.17, 0.3); } } p.v = voglia;
        }
        if (p.s >= 0) { p.s += dt / p.d; const u = Math.min(1, p.s), k = 1 - u * u * (3 - 2 * u), l = clamp(va * 0.1, -0.4, 0.4); p.ox = p.ax * k; p.oz = p.az * k; p.or = p.ar * k + l * (1 - k); alza = Math.sin(PI * u) * (0.025 + 0.03 * Math.min(1, Math.hypot(p.ax, p.az) * 4 + Math.abs(p.ar))); if (u >= 1) { p.s = -1; p.on = 1; p.x = X + p.ox; p.z = Z + p.oz; p.r = yw + p.or; } }
      }
      if (p.on) { p.ox = p.x - X; p.oz = p.z - Z; p.or = wrap(p.r - yw); const m = w.pn ? 1.05 : 0.85; if (Math.abs(p.or) > m) { p.or = clamp(p.or, -m, m); p.r = yw + p.or; } }
      // (sotto 0,62 m è il vuoto oltre un ciglio, non un gradino: il piede non ci si allunga e il bacino non scende)
      // punta nel mondo e quota del suolo lì (i piedi che appoggiano la tengono); salendo, il piede che avanza passa sopra il gradino che viene
      const bx = p.dx = X + p.ox, bz = p.dz = Z + p.oz; p.dr = yw + p.or; let g = 0; if (gd) { g = gd(bx, bz) - w.y; g = g > -0.62 ? clamp(g, -0.42, 0.42) : 0; if (gait && !p.on && this.pe > 0.1) { const q = clamp(gd(bx + mx * 0.26, bz + mz * 0.26) - w.y, -0.42, 0.42); if (q > g) g = q; } } g += w.y || 0; p.g = p.g === p.g ? p.g + (g - p.g) * Math.min(1, dt * (p.on ? 26 : g > p.g ? 20 : 13)) : g; p.g = clamp(p.g, (w.y || 0) - 0.45, (w.y || 0) + 0.45);
      const dx = bx - (w.x || 0), dz = bz - (w.z || 0); B[0] = W ? dx * c - dz * s : b[0]; B[2] = W ? dx * s + dz * c : b[2]; const r0 = rest()[BI[j ? 'toeL' : 'toeR']][1]; B[1] = alza < 0 ? Math.max(b[1] - Math.max(0, b[1] - r0) * 0.75 * scende, r0 - alza) : b[1] + alza; p.e0 = p.e * Math.exp(-dt * (p.on ? 15 : 9)); if (p.e0 < 0.003) p.e0 = 0;
    }
    this.salda = 0;
    // il bacino scende quanto serve: al piede più basso (non a quello rimasto indietro che si sta già alzando: salendo si starebbe in ginocchio), e perché le gambe arrivino ai chiodi
    const y0 = (P[0].g - (w.y || 0)) * legs, y1 = (P[1].g - (w.y || 0)) * legs, dz = (this.pr < 0 ? -1 : 1) * (V[1][2] - V[0][2]), giu = P[0].on || P[1].on ? Math.min(P[0].on ? y0 : lerp(y0, Math.max(y0, y1 - 0.04), sst(-0.12, 0.15, dz)), P[1].on ? y1 : lerp(y1, Math.max(y1, y0 - 0.04), sst(-0.12, 0.15, -dz))) : (y0 + y1) / 2; this.hd += (giu - this.hd) * Math.min(1, dt * 13); let nd = 0; const base = (this.hd + this.iy - (Math.min(0.065, Math.hypot(this.ax, this.az) * 0.0035) + 0.075 * this.rf) * this.mv) * legs;
    for (let j = 0; j < 2; j++) { const p = P[j]; if (!p.on) continue; this.caviglia(j, y0, y1, legs); const T = V[2 + j], a = WP[BI[j ? 'thighL' : 'thighR']], dx = T[0] - a[0], dz = T[2] - a[2], r2 = LM * LM - dx * dx - dz * dz; nd = Math.max(nd, a[1] + base - T[1] - Math.sqrt(Math.max(0.36, r2))); }
    nd = clamp(nd, 0, 0.2); this.drop += (nd - this.drop) * Math.min(1, dt * (nd > this.drop ? 30 : 10)); const hy = this.hs = base - this.drop * legs; H[1] += hy; for (let i = 0; i < WP.length; i++) if (WP[i] !== H) WP[i][1] += hy;
    for (let j = 0; j < 2; j++) {
      const p = P[j]; this.caviglia(j, y0, y1, legs); const T = V[2 + j], n = j ? 'L' : 'R', ia = BI['thigh' + n], ik = BI['shin' + n], fi = BI['foot' + n], ti = BI['toe' + n], x = qrot(WQ[ia], [1, 0, 0]), h = p.or * 0.5, sh = Math.sin(h), ch = Math.cos(h), hx = [x[0] * ch + x[2] * sh, x[1], x[2] * ch - x[0] * sh];
      const ti0 = [-til[0], -til[1], -til[2], til[3]], r = ik2(WP[ia], T, L1, L2, hx, 1), qa = this.q1, qb = this.q2; qa[0] = 0; qa[1] = Math.sin(p.or / 2); qa[2] = 0; qa[3] = Math.cos(p.or / 2); if (p.e) { qb[0] = Math.sin(p.e / 2); qb[1] = qb[2] = 0; qb[3] = Math.cos(p.e / 2); }
      const fq = qmul([0, 0, 0, 1], qa, Q0[j]), tq = qmul([0, 0, 0, 1], qa, qmul([0, 0, 0, 1], ti0, WQ[ti])); if (p.e) { const c0 = fq.slice(); qmul(fq, c0, qb); }
      WQ[ia] = r[0]; WQ[ik] = r[1]; const pos = (i, a, q) => { const u = qrot(q, O[i]), w1 = WP[i], w0 = WP[a]; w1[0] = w0[0] + u[0]; w1[1] = w0[1] + u[1]; w1[2] = w0[2] + u[2]; }; pos(ik, ia, r[0]); pos(fi, ik, r[1]); WQ[fi] = fq; WQ[ti] = tq; pos(ti, fi, fq); p.sx = WP[fi][0]; p.sy = WP[fi][1]; p.sz = WP[fi][2];
      if (p.on && W) { const b = WP[ti], X = w.x + b[0] * c + b[2] * s, Z = w.z - b[0] * s + b[2] * c, d = Math.hypot(X - p.x, Z - p.z); if (d > 0.03) { const k = (d - 0.03) / d; p.x += (X - p.x) * k; p.z += (Z - p.z) * k; } }   // la gamba non ci arriva: il piede si trascina
    }
  }
  // dove va la caviglia del piede j: attorno alla punta inchiodata, col tallone che si alza se la gamba non basta; mai sotto il suolo
  caviglia(j, y0, y1, legs) {
    const { BI, WP, rest, L1, L2 } = this.O, p = this.P[j], n = j ? 'L' : 'R', f = this.f0[j], b = this.b0[j], B = this.v2[j], T = this.v2[2 + j], c = Math.cos(p.or), s = Math.sin(p.or), a = WP[BI['thigh' + n]], g = j ? y1 : y0, R = rest(), LM = (L1 + L2) * 0.993, by = R[BI['toe' + n]][1];
    const dx = f[0] - b[0], dz = f[2] - b[2], dy = f[1] - b[1]; let rx = dx * c + dz * s, rz = dz * c - dx * s; const y = Math.max(B[1], by) + g;   // punta a terra o più su
    const fx = -rx, fz = -rz, l = Math.hypot(fx, fz) || 1, dietro = p.on && (B[0] - a[0]) * fx + (B[2] - a[2]) * fz < 0.02; let e = dietro ? 0 : p.e0;
    for (let k = 0; k < 20; k++) { const ce = Math.cos(e), se = Math.sin(e), h = l * ce - dy * se, u = dy * ce + l * se; T[0] = B[0] - fx / l * h; T[2] = B[2] - fz / l * h; T[1] = y + u; const X = T[0] - a[0], Y = T[1] - a[1], Z = T[2] - a[2]; if (!dietro || X * X + Y * Y + Z * Z < LM * LM) { if (e >= p.e0) break; e = p.e0; } else e += 0.04; }
    p.e = e; T[1] = Math.max(T[1], g + R[BI['foot' + n]][1] - 0.012);
  }
  // primi istanti in aria: la gamba (di corsa) o le gambe (da fermo) che spingono restano a terra finché si stendono
  // si cade senza saltare: bacino e caviglie partono da dov'erano sul ciglio e in un quinto di secondo passano alla posa di chi aspetta il suolo
  lascia(w, H, dt) {
    const { BI, WQ, WP, O, ik2, qrot, qmul, L1, L2 } = this.O, u = 1 - sst(0, 0.22, this.at), nuovo = this.at <= dt + 1e-6; if (nuovo) this.hl = this.hs; const hy = this.hl * u; this.hd = this.drop = 0; H[1] += hy; for (let i = 0; i < WP.length; i++) if (WP[i] !== H) WP[i][1] += hy;
    for (let j = 0; j < 2; j++) {
      const p = this.P[j], n = j ? 'L' : 'R', ia = BI['thigh' + n], ik = BI['shin' + n], fi = BI['foot' + n], f = WP[fi]; p.on = 0; p.s = -1; p.g = p.dx = NaN; p.ox = p.oz = p.or = 0; if (nuovo) { p.le = p.e; p.lx = p.sx - f[0]; p.ly = p.sy - f[1]; p.lz = p.sz - f[2]; if (!(Math.abs(p.lx) + Math.abs(p.ly) + Math.abs(p.lz) < 1.5)) p.lx = p.ly = p.lz = 0; }
      const r = ik2(WP[ia], [f[0] + p.lx * u, f[1] + p.ly * u, f[2] + p.lz * u], L1, L2, qrot(WQ[ia], [1, 0, 0]), 1); p.e = p.e0 = 0; if (p.le * u > 0.01) { const b = this.q2; b[0] = Math.sin(p.le * u / 2); b[1] = b[2] = 0; b[3] = Math.cos(p.le * u / 2); qmul(WQ[fi], WQ[fi].slice(), b); } WQ[ia] = r[0]; WQ[ik] = r[1]; const pos = (i, q, o) => { const v = qrot(q, O[i]); WP[i][0] = WP[o][0] + v[0]; WP[i][1] = WP[o][1] + v[1]; WP[i][2] = WP[o][2] + v[2]; }; pos(ik, r[0], ia); pos(fi, r[1], ik); pos(BI['toe' + n], WQ[fi], fi);
    }
  }
  stacco(w, H, dt) {
    const { BI, WQ, WP, O, ik2, qrot, L1, L2 } = this.O, k = 1 - sst(0.04, 0.12, this.at), su = w.y - this.y0; this.drop *= Math.exp(-14 * dt); this.hd *= Math.exp(-14 * dt); const hy = this.hd - this.drop; H[1] += hy; for (let i = 0; i < WP.length; i++) if (WP[i] !== H) WP[i][1] += hy;
    for (let j = 0; j < 2; j++) {
      const p = this.P[j]; p.on = 0; p.s = -1; p.g = p.dx = NaN; const e = Math.exp(-14 * dt); p.ox *= e; p.oz *= e; p.or *= e; if (this.kc > 0.5 && j !== this.ps) continue; const n = j ? 'L' : 'R', ia = BI['thigh' + n], ik = BI['shin' + n], fi = BI['foot' + n], ti = BI['toe' + n], f = WP[fi], a = WP[ia];
      const dx = f[0] - a[0], dz = f[2] - a[2], L = (L1 + L2) * 0.985, ym = a[1] - Math.sqrt(Math.max(0.2, L * L - dx * dx - dz * dz)), y = Math.max(ym, Math.min(f[1], f[1] - su)); if (f[1] - y < 0.004) continue; const T = [f[0], lerp(f[1], y, k), f[2]], r = ik2(a, T, L1, L2, qrot(WQ[ia], [1, 0, 0]), 1);
      WQ[ia] = r[0]; WQ[ik] = r[1]; const pos = (i, q, o) => { const u = qrot(q, O[i]); WP[i][0] = WP[o][0] + u[0]; WP[i][1] = WP[o][1] + u[1]; WP[i][2] = WP[o][2] + u[2]; }; pos(ik, r[0], ia); pos(fi, r[1], ik); pos(ti, WQ[fi], fi);
    }
  }
}
