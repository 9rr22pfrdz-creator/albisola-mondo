// Manovre e paura del traffico (gt60): metodi in più della classe Traffic (js/traffic.js li aggiunge al suo prototipo).
//  - manovra vera, fuori dal binario della corsia: avanti e indietro a ruote sterzate finché l'auto non è rivolta nel verso giusto
//    (inversione a U in una strada chiusa, raddrizzarsi dopo una botta);
//  - retromarcia lungo la corsia, per farsi spazio;
//  - paura: spari, scoppi, gente uccisa vicino. Dopo un attimo ognuno reagisce a modo suo: i più scappano con l'auto, qualcuno resta
//    bloccato, pochi scendono e scappano a piedi. Poi ci si calma.
// Regole generali: valgono su qualunque strada della rete e per qualunque veicolo.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const RB = 1, STERZI = [0, 0.4, -0.4, 0.72, -0.72];

export const MANOVRE = {
  // ---- comincia una manovra per mettersi sulla corsia di B (il verso opposto, o la propria). false: qui non si può
  gira(c, B, pan = false) {
    if (!B || c.man || c.turn || c.fly || c.dead || c.big && Math.abs(ang(Math.atan2(B.TX[0], B.TZ[0]) - c.yaw)) > 1.6 && B.hw < 4.5) return false;
    const M = { B, s: B.L / 2, sg: 1, dir: 1, t: 0, n: 0, no: 0, d: 0, pan, dy: 0, lat: 0 }; let bd = 1e9;
    for (let k = 0; k < B.n; k++) { const d = (B.X[k] - c.x) ** 2 + (B.Z[k] - c.z) ** 2; if (d < bd) { bd = d; M.s = B.S[k]; } }
    this.sulla(c, M); if (M.s < B.c0 || M.s > B.L - B.c1 || Math.abs(M.lat) > B.hw + 5) return false;
    M.sg = Math.abs(M.dy) > 2.5 ? 1 : Math.sign(M.dy) || 1;   // dietrofront: si gira a sinistra, dove c'è la strada
    if (!this.varco(c, M, 1)) { M.dir = -1; if (!this.varco(c, M, -1)) return false; }   // muso contro qualcosa: si comincia indietro
    c.man = M; c.ovB = null; c.ovLat = 0; c.back = 0; c.res.length = 0; c.commit = c.cm2 = -1; c.free = false; c.stall = false; return true;
  },
  // dove sono rispetto all'asse di B: distanza lungo di esso, scarto a destra, angolo che manca
  sulla(c, M) {
    const o = this._o, B = M.B; for (let k = 0; k < 3; k++) { this.net.pos(B, M.s, 0, o); M.s = clamp(M.s + (c.x - o.x) * o.tx + (c.z - o.z) * o.tz, 0, B.L); }
    this.net.pos(B, M.s, 0, o); M.ox = o.x; M.oz = o.z; M.tx = o.tx; M.tz = o.tz; M.lat = (c.z - o.z) * o.tx - (c.x - o.x) * o.tz; M.dy = ang(Math.atan2(o.tx, o.tz) - c.yaw);
  },
  // la posa dopo un passo di ds metri (negativo: indietro) a ruote sterzate: gira attorno all'asse dietro. Quasi dritta, punta alla corsia
  passo(c, M, ds, q) {
    const rag = Math.max(2.4, c.L * 1.02), gi = Math.abs(M.dy) < 1.2 ? M.dy + (ds > 0 ? clamp((M.lat - M.B.lane) * 0.14, -0.55, 0.55) : 0) : 0, sg = gi ? Math.sign(gi) : M.sg, k = Math.min(1, gi ? Math.abs(gi) * 1.6 : 1) / rag, b = c.L * 0.3, s = Math.sin(c.yaw), z = Math.cos(c.yaw);
    q.yaw = c.yaw + Math.abs(ds) * k * sg; const m = (c.yaw + q.yaw) / 2; q.x = c.x - s * b + Math.sin(m) * ds + Math.sin(q.yaw) * b; q.z = c.z - z * b + Math.cos(m) * ds + Math.cos(q.yaw) * b; return q;
  },
  // c'è posto per andare ancora un po' in quel verso? Dentro la strada (poco oltre il bordo solo se serve), senza toccare niente
  varco(c, M, dir) {
    const q = this.passo(c, M, dir * (0.35 + Math.abs(c.v) * 0.3), this._mq || (this._mq = {})), hl = c.L / 2, w = c.W / 2, s1 = Math.sin(q.yaw), z1 = Math.cos(q.yaw), s0 = Math.sin(c.yaw), z0 = Math.cos(c.yaw);
    const lim = M.B.hw + (M.pan || M.n > 3 ? 1.5 : 0.45);
    for (const e of [-w, w]) {   // i due spigoli che vanno avanti
      const x = q.x + s1 * hl * dir + z1 * e, z = q.z + z1 * hl * dir - s1 * e, l = Math.abs((z - M.oz) * M.tx - (x - M.ox) * M.tz), l0 = Math.abs((c.z + z0 * hl * dir - s0 * e - M.oz) * M.tx - (c.x + s0 * hl * dir + z0 * e - M.ox) * M.tz);
      if (l > lim && l > l0) return false;
      if (this.solid(x, z, c.y, 0.12)) return false;
    }
    for (const b of this.bod) {
      if (b === c || Math.abs(b.x - c.x) + Math.abs(b.z - c.z) > 16 || Math.abs(b.y - c.y) > 3) continue; const thr = c.r + b.r + 0.18;
      for (const e of b.offs) for (const a of c.offs) { const bx = b.x + b.hx * e, bz = b.z + b.hz * e, d = Math.hypot(q.x + s1 * a - bx, q.z + z1 * a - bz); if (d < thr && d < Math.hypot(c.x + s0 * a - bx, c.z + z0 * a - bz) - 1e-3) return false; }
    }
    return true;
  },
  manovra(c, dt) {
    const M = c.man; M.t += dt; c.idle = Math.min(c.idle, 20); this.sulla(c, M);
    if (Math.abs(M.dy) < 0.42 && Math.abs(M.lat - M.B.lane) < 3.3) { if (M.s > M.B.L - M.B.c1 - 1 || M.s < M.B.c0) M.t = 99; else { this.inCorsia(c, M.B, M.s); return; } }
    if (M.t > (M.pan ? 16 : 26) || M.n > 12 || M.no > 3) { c.man = null; if (!this.resume(c)) { c.free = true; c.freeBy = c.freeBy || 'traffic'; c.vx = c.vz = c.w = 0; c.stillT = 0; c.storta = 7; } return; }   // non ci riesce: riprova più tardi
    const ok = this.varco(c, M, M.dir), vt = ok ? M.dir * (M.dir > 0 ? (M.pan ? 4.2 : 2.5) : M.pan ? 3 : 1.7) : 0, a = ok ? (M.pan ? 5 : 2.4) : 9;
    c.v += clamp(vt - c.v, -a * dt, a * dt); c.brk = !ok || M.dir < 0 && c.v > 0 ? 1 : 0;
    if (!ok && Math.abs(c.v) < 0.1 && (M.w = (M.w || 0) + dt) > (M.pan ? 0.15 : 0.4)) { M.no = M.d < 0.3 ? M.no + 1 : 0; M.dir = -M.dir; M.n++; M.d = 0; M.w = 0; c.v = 0; }
    else if (ok && M.dir < 0 && M.d > (Math.abs(M.dy) < 0.8 ? 2.5 : 7)) { M.dir = 1; M.n++; M.d = 0; }   // indietro solo quel che serve (gt60)
    const q = this.passo(c, M, c.v * dt, this._mq); M.d += Math.abs(c.v * dt); c.x = q.x; c.z = q.z; c.yaw = q.yaw; c.hx = Math.sin(c.yaw); c.hz = Math.cos(c.yaw);
    const y = this.world.surfaceAt(c.x, c.z, c.y + 0.6); if (Math.abs(y - c.y) < 2.5) c.y += (y - c.y) * Math.min(1, dt * 12); c.pitch *= Math.exp(-3 * dt);
  },
  // di nuovo sul binario della corsia di B, da dove si trova: lo scarto si riassorbe guidando
  inCorsia(c, B, s) {
    c.man = null; c.free = false; c.stall = false; c.storta = 0; c.route.length = 0; c.route.push(B); c.turn = null; c.s = clamp(s, B.c0, B.L - B.c1 - 0.02); c.res.length = 0; c.commit = c.cm2 = c.stopDone = -1;
    this.riprende(c); c.v = Math.max(0, c.v); c.idle = c.block = c.wait = 0; c.ovB = null; c.ovLat = 0; c.ghost = 0;
  },
  // ---- retromarcia lungo la propria corsia (c.back: metri che mancano). false: finita o impossibile
  indietro(c, dt, pan) {
    const T = c.turn, A = T ? T.A : c.route[0], d = 0.6 + (pan ? 4.5 : 0.2 + Math.max(0, -c.v)) * 0.8; let v = pan ? 4.5 : 1.6, ok = T !== null || c.s >= A.c0 + 1.2 || this.appena(c, A) !== null;
    if (ok && !(ok = this.dietroLibero(c, d, c.gr === null ? c.gs : c.gr))) {
      if (this.dietroLibero(c, 0.4, c.gr === null ? c.gs : c.gr)) { ok = c.v > -0.6; v = 0.5; }   // poco posto: a passo d'uomo
      else if (c.v > -0.1) { c.gr = null; for (const g of STERZI) if (Math.abs(g) < c.gm && this.dietroLibero(c, 0.7, g)) { c.gr = g; ok = true; break; } }   // con le ruote così andrei addosso a chi mi sta accanto: le giro dove c'è posto, da fermo
    }
    if (ok && c.gr !== null && Math.abs(c.gs - c.gr) > 0.12 && c.v > -0.3) { c.v = 0; c.gs += clamp(c.gr - c.gs, -1.3 * dt, 1.3 * dt); return true; }
    if (!ok) { if (c.back > 0.8 && !(c.vuoi > 0)) { c.vuoi = 3; c.vuoiD = c.back; } c.back = 0; c.gr = null; c.v = Math.min(0, c.v + 6 * dt); if (c.v > -0.05) return false; }
    c.v += clamp(-v - c.v, -(pan ? 4 : 2) * dt, 6 * dt); if (c.back < c.v * c.v / 4) c.v = Math.min(-0.3, c.v + 4 * dt); c.back += c.v * dt; c.latT = c.latP = c.lat; c.latV = 0; c.brk = 0;
    if (c.back <= 0.02) { c.back = 0; c.gr = null; c.v = 0; if (c.ovB) c.rv = (c.rv || 0) + 1; } return true;   // a muovere l'auto ci pensa muovi (js/guidatore.js), a ruote sterzate anche all'indietro
  },
  // indietro oltre l'inizio della svolta: di nuovo prima della linea, e quell'uscita la si evita
  rientra(c, T) { const A = T.A, n = T.n.inside, k = n.indexOf(c); if (k >= 0) n.splice(k, 1); c.s = A.L - A.c1 - 0.05 + c.u; c.u = 0; c.turn = null; c.tp = null; if (c.tre !== null) { if (T === c.tre.T2 && !T.n.junc) c.ku = c.tre.km; else { c.tre = null; c.ku = 0; } } if (T.n.junc) { c.evita = T.B; c.route.length = 0; c.route.push(A); c.back = Math.min(c.back, 0.6); } c.res.length = 0; c.commit = c.cm2 = c.stopDone = -1; A.cars.push(c); this.tA.push(A); },
  // la svolta T è sbarrata da qualcosa che non se ne andrà da solo?
  // lat: passandoci scostati di tanto. Restituisce che cosa, o null
  sbarrata(c, T, lat = 0) {
    const x = T.X[4], z = T.Z[4], o = this._o, n = this.net; for (const b of this.fissi) {
      if (b === c || Math.abs(b.x - x) + Math.abs(b.z - z) > T.len + 14 || Math.abs(b.y - c.y) > 3) continue; const t = (c.W / 2 + b.r + (lat ? 0.45 : 0.15)) ** 2;
      for (let k = 0; k < 9; k++) { if (lat) n.tpos(T, T.len * k / 8, lat, o); else { o.x = T.X[k]; o.z = T.Z[k]; } for (const e of b.offs) if ((b.x + b.hx * e - o.x) ** 2 + (b.z + b.hz * e - o.z) ** 2 < t) return b; }
      for (let d = 1; d < c.L + 2.5; d += 1) { n.corsia(T.B, T.B.c0 + d, lat, o); for (const e of b.offs) if ((b.x + b.hx * e - o.x) ** 2 + (b.z + b.hz * e - o.z) ** 2 < t) return b; }   // o subito dopo, dove non c'è posto per aggirarla
    }
    return null;
  },
  // in mezzo all'incrocio c'è b, ma di fianco ci si passa (gt72)? Il primo ci pensa qualche secondo, chi viene dopo ha visto fare
  scostato(c, T, b) {
    if (c.sba < (this.t - (b.scoT || -99) < 25 ? 0.8 : 4)) return false; const A = T.A, q = this.net.asse(A, A.L - A.c1), h = Math.min(A.hw, T.B.hw) - c.W / 2;
    for (let k = 1; k <= 5; k++) for (let e = -1; e < 2; e += 2) { const l = e * k * 0.7; if (l < -h - q || l > h + 0.45 - q || this.sbarrata(c, T, l)) continue; b.scoT = this.t; return true; }
    return false;
  },
  // dietrofront appena la strada è libera dietro e dall'altra parte
  dietrofront(c, pan) {
    const A = c.route[0], B = A && A.rev; if (!B || c.turn || A.toll || B.hw < 2.2 || c.s < A.c0 + 1 || c.s > A.L - A.c1 + 1) return false;
    for (const b of this.bod) { if (b === c || !(b.v > 1.5) || Math.abs(b.y - c.y) > 3) continue; const dx = c.x - b.x, dz = c.z - b.z, al = dx * b.hx + dz * b.hz; if (al > -2 && al < 6 + b.v * 2.2 && Math.abs(dx * b.hz - dz * b.hx) < 4.5) return false; }   // arriva qualcuno
    return this.gira(c, B, pan);
  },
  // chi c'è in testa alla fila in cui sono fermo? true: qualcosa che non si muoverà (un'auto lasciata, un relitto, un corpo)
  // (gt72) dove qualcuno è appena passato non si torna indietro: si aspetta il proprio turno
  chiusa(c) {
    const passa = (w) => !!w.str && this.t - w.str.pas < 40 && c.idle < 45;
    let q = c; for (let k = 0; k < 25; k++) { const w = q.who; if (!w) return q.fuori > 25 || q.sba > 4; if (!w.npc) return (w !== this.P || !this.rosso(w)) && !passa(w); if (w.free || w.park || w.fled || w.stall) return !passa(w); if (w.v > 0.6 || w === c) return false; q = w; }
    return true;
  },
  // il giocatore fermo è in coda come tutti (un rosso poco più avanti, o altri fermi davanti a lui)?
  rosso(P) {
    if (!P.driving) return false; for (const c of this.cars) { if (c.dead || c.free || c.v > 1) continue; const dx = c.x - P.x, dz = c.z - P.z, a = dx * P.hx + dz * P.hz; if (a > 2 && a < 13 && Math.abs(dx * P.hz - dz * P.hx) < 1.8 && c.hx * P.hx + c.hz * P.hz > 0.5) return true; }
    for (const g of this.sigs || []) { const dx = g.x - P.x, dz = g.z - P.z; if (Math.abs(dx) + Math.abs(dz) > 60) continue; const a = dx * P.hx + dz * P.hz; if (a > -1 && a < 30 && Math.abs(dx * P.hz - dz * P.hx) < 7 && g.hx * P.hx + g.hz * P.hz > 0.7 && g.st !== 2) return true; }
    return false;
  },

  // ---- paura. Spari, scoppi, un morto in (x, z): chi è entro r metri si spaventa con probabilità k (meno, da lontano). Stessi
  // argomenti di crowd.alarm (js/peds.js), chiamata accanto a quella da js/main.js
  alarm(x, z, r, k = 1) {
    for (const c of this.cars) { const d = Math.hypot(c.x - x, c.z - z); if (d > r || !this.pauroso(c)) continue; if (c.fear) this.spavento(c, x, z); else if (Math.random() < k * (1 - 0.5 * d / r)) this.spavento(c, x, z); }
  },
  pauroso(c) { return !(c.dead || c.fly || c.call || c.dest || c.park || c.beacon || c.fled || c.dying || c.burn || c.hold || c.wreck || c.preso || c.fallen); },
  // sicuro: è lui il bersaglio (mirato, colpito): scappa di certo
  spavento(c, x, z, sicuro = false) {
    if (!this.pauroso(c)) return; let f = c.fear;
    if (f) { f.x = x; f.z = z; f.T = Math.max(f.T, 7); if (sicuro && f.st === 'fermo') { f.t = Math.min(f.t, 0.3); } return; }
    const d = Math.hypot(c.x - x, c.z - z); f = c.fear = { x, z, st: 'att', t: (sicuro ? 0.12 : 0.25) + Math.random() * (0.35 + 0.35 * (1 - c.ind)) + d / 120, T: 10 + Math.random() * 9, sicuro, u: 0, ut: 0, tot: 0, chiuso: 0 };
  },
  // il pericolo sta davanti, sulla strada che sto per fare?
  verso(c, f) { const o = this._o; for (let d = 5; d < 62; d += 7) { this.ahead(c, d, o); if (Math.hypot(o.x - f.x, o.z - f.z) < 9) return d; } return 0; },
  decide(c, f) {
    const stretto = Math.abs(c.v) < 0.8 && c.who && this._gapOf(c) < 2.4, u = Math.random(), piedi = c.two || c.bici ? 0 : f.sicuro ? (stretto ? 0.15 : 0.04) : 0.07 + (stretto ? 0.14 : 0), gelo = f.sicuro || c.two ? 0.04 : 0.28 - 0.2 * c.ind;
    if (u < piedi && this.puoLasciare(c)) { f.st = 'piedi'; f.t = 7; return; }
    if (u < piedi + gelo) { f.st = 'fermo'; f.t = 2.5 + Math.random() * 4.5; return; }
    this.scappa(c, f);
  },
  _gapOf(c) { const w = c.who; return Math.hypot(w.x - c.x, w.z - c.z) - (w.L || 1) / 2 - c.L / 2; },
  scappa(c, f) {
    f.st = 'via'; if (!c.turn) { c.route.length = 1; c.res.length = 0; c.commit = c.cm2 = -1; }   // la strada si riscelge: via di qui
    const d = this.verso(c, f); if (d) {   // il pericolo è davanti: dietrofront, o indietro tutta, o (se è già lì accanto) giù il gas e via
      const A = c.route[0], q = Math.random(); if (A.rev && !c.big && q < 0.72) f.u = 1; if (!c.turn && d < 26 && (f.u ? d < 14 : q > 0.8)) c.back = 6 + Math.random() * 9;
    }
    if (Math.random() < 0.3) this.honk(c);
  },
  // un passo di paura, prima di guidare. Restituisce la velocità massima che si concede (o -1: nessun limite)
  pauraStep(c, f, dt) {
    const d = Math.hypot(c.x - f.x, c.z - f.z); f.tot += dt;
    if (f.st === 'att') { if ((f.t -= dt) <= 0) this.decide(c, f); return -1; }
    if (f.st === 'fermo') { if ((f.t -= dt) <= 0) { if (Math.random() < 0.12 && !c.two && !c.bici && this.puoLasciare(c)) { f.st = 'piedi'; f.t = 6; } else this.scappa(c, f); } return 0; }
    if (f.st === 'piedi') {   // prima di scendere accosta, e mai in mezzo a un incrocio o in rotonda: chi resta deve poter passare
      const A = c.route[0], mezzo = c.turn || A.f & RB, qui = !mezzo && c.s > A.c0 + c.L && c.s < A.L - A.c1 - c.L; f.t -= dt; c.pull = 0.3;
      if (!mezzo && Math.abs(c.v) < 0.7 && (qui || f.t < 5)) { this.esce(c, f); return 0; }
      if (f.t <= 0) { if (mezzo) this.scappa(c, f); else this.esce(c, f); return 0; }
      return qui && (c.lat > c.latT - 0.25 || f.t < 4) ? 0 : 4;
    }
    if ((f.T -= dt) <= 0 && (d > 45 || f.tot > 34)) { c.fear = null; return -1; }   // passata
    if (f.u && !c.turn) { if (c.v < 3.2 && !(c.back > 0) && this.dietrofront(c, true)) f.u = 0; else if ((f.ut += dt) > 3.5) f.u = 0; else return 2.4; }
    // chiuso fra le altre auto: prova a uscirne da dietro, e se proprio non si muove niente ogni tanto molla l'auto e scappa
    if (Math.abs(c.v) < 0.3) f.chiuso += dt; else if (c.v > 2) f.chiuso = 0;
    if (f.chiuso > 4 && f.st === 'via') { f.chiuso = 1.5; if (!this.dietrofront(c, true) && d < 50 && Math.random() < 0.22 && !c.two && !c.bici && !c.turn && !(c.route[0].f & RB) && this.puoLasciare(c)) { f.st = 'piedi'; f.t = 3; } }
    return -1;
  },
  // poche auto lasciate per volta, o la strada si chiude per davvero
  puoLasciare(c) { let n = 0; for (const q of this.cars) if (q !== c && !q.dead && (q.fled && q.fearAt || q.fear && q.fear.st === 'piedi') && Math.abs(q.x - c.x) + Math.abs(q.z - c.z) < 90) n++; return n < 2; },
  // apre e scappa a piedi: l'auto resta lì (chi scende lo mette il gioco, js/main.js: onBail)
  esce(c, f) {
    if (c.turn && Math.abs(c.v) > 3) { f.t = 1; return; }
    c.fear = null; c.back = 0; this.freeze(c, 'traffic'); c.vx = c.vz = 0; c.stall = true; c.fled = true; c.fearAt = [f.x, f.z]; this.events.push({ t: 'fuori', c, x: c.x, z: c.z }); if (this.onBail) this.onBail(c);
  },
};
