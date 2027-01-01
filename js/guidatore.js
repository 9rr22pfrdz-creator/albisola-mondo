// Al volante nel traffico (gt72): metodi in più della classe Traffic (js/traffic.js li aggiunge al suo prototipo).
// Regola sola: l'auto va dove puntano le sue ruote. Chi guida ha davanti una traiettoria (js/corsie.js) e una riga da tenere di fianco ad essa
// (accostare, aggirare, sorpassare: c.latP, che si sposta con dolcezza verso c.latT); guarda dov'è e come è girato, sterza (angolo e
// rapidità hanno un massimo) e l'asse dietro segue senza mai scivolare. Il posto lungo la strada (c.s, c.u) e lo scarto di lato (c.lat) non
// si impongono più: si leggono da dove l'auto è arrivata davvero. Da fermi, quindi, non ci si sposta.
import { VEHICLES } from './vehicles.js?v=gt100';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), o = {}, w = {};
export const VOLANTE = { giro: 0.76, grande: 0.78, due: 0.76, svelto: 1.6 };   // angolo massimo delle ruote davanti (rad), auto, mezzi lunghi, due ruote; rapidità massima (rad/s)

// spazio fra la sagoma di c messa in x, z, y e quella di b (negativo: di quanto si toccano)
function stacca(c, x, z, y, b) {
  const fx = Math.sin(y), fz = Math.cos(y), gx = b.hx, gz = b.hz, dx = b.x - x, dz = b.z - z, co = Math.abs(fx * gx + fz * gz), si = Math.abs(fx * gz - fz * gx), cl = c.L / 2, cw = c.W / 2, bl = b.L / 2, bw = b.W / 2;
  return Math.max(Math.abs(dx * fx + dz * fz) - cl - bl * co - bw * si, Math.abs(dz * fx - dx * fz) - cw - bl * si - bw * co, Math.abs(dx * gx + dz * gz) - bl - cl * co - cw * si, Math.abs(dz * gx - dx * gz) - bw - cl * si - cw * co);
}
export const GUIDATORE = {
  // misure che servono per guidare questo mezzo: passo, dal centro all'asse dietro, sterzo massimo, metri in cui si corregge un errore
  assetta(c) {
    const P = VEHICLES[c.k].P; c.wb = Math.max(0.8, c.L - P.fa - P.ra); c.bd = c.L / 2 - P.ra; c.gm = c.two || c.bici ? VOLANTE.due : c.L > 6.5 ? VOLANTE.grande : VOLANTE.giro; c.lm = c.two || c.bici ? 2.2 : 1.7 + c.wb * 0.42;
    c.gs = 0; c.latP = 0; c.ptx = c.hx; c.ptz = c.hz; c.pk = 0; c.kr = 0; c.tp = null; c.tre = null; c.ku = 0; c.ult = null; c.gr = null; c.tol = 0; c.vicini = []; c.urta = null; c.urtaT = -9; c.rientro = false; c.cede = false; c.posto = 0; c.kt = c.mol ? 0.0085 * c.mol.kp : 0; c.kc = c.mol ? 0.0125 * c.mol.kr : 0;   // kt, kc: quanto si tuffa e si corica (rad per m/s²)
    c.mio = (Math.random() - 0.5) * 0.2; c.mia = 0.03 + Math.random() * 0.05; c.mif = Math.random() * 6.28;   // dove tiene la macchina nella corsia, e quanto oscilla senza accorgersene
  },
  // ---- punto del percorso a distanza d dall'auto (off: scarto di lato imposto, altrimenti quello che sta facendo)
  ahead(c, d, o, off) {
    let lat = off; if (lat === undefined) { const k = c.ovB ? (c.ovG && c.v > 4 ? 0.4 : 0.6) * Math.max(0, d - c.ovD) : 0.25 * d, q = c.latT - c.lat; lat = c.lat + (q > k ? k : q < -k ? -k : q); }
    const T = c.turn, K = c.tre;
    if (K !== null) {   // in una curva a cavallo di un tratto corto: un solo pezzo dalla prima linea alla strada in cui si va
      const u = c.ku + d + (T !== null ? c.u : c.s - K.M.c0); if (u <= K.len) return this.net.tpos(K, u, lat, o);
      const i = T !== null && T === K.T1 ? 2 : 1; return c.route[i] === K.B ? this.lungo(c, i, K.B.c0 + u - K.len, K, lat, o) : this.net.tpos(K, K.len, lat, o);
    }
    if (T === null) return this.lungo(c, 0, c.s + d, c.tp, lat, o);
    const u = c.u + d; return u <= T.len ? this.net.tpos(T, u, lat, o) : this.lungo(c, 1, c.route[1].c0 + u - T.len, T, lat, o);
  },
  // la curva che comincia in fondo al tratto i del percorso: la svolta, o quella sola che scavalca un tratto corto e arriva due tratti più in là
  curvaDa(R, i) { const M = R[i + 1], net = this.net; if (M.corto && R[i + 2] !== undefined) { const K = net.tre(R[i], M, R[i + 2]); if (K !== null) return K; } return net.turn(R[i], M); },
  // punto a s metri dall'inizio del tratto i del percorso (o più in là); T0: la svolta da cui ci si arriva, che finisce già dentro il tratto
  lungo(c, i, s, T0, lat, o) {
    const net = this.net, R = c.route;
    for (;;) {
      const A = R[i], B = R[i + 1]; if (T0 !== null && s < A.c0 + T0.p1) return net.tpos(T0, T0.len + s - A.c0, lat, o); if (B === undefined) return net.corsia(A, s, lat, o);
      const end = A.L - A.c1; if (s < end - 11.01) return net.corsia(A, s, lat, o); const T = this.curvaDa(R, i);
      if (s <= end) return T.p0 > 0 && s > end - T.p0 ? net.tpos(T, s - end, lat, o) : net.corsia(A, s, lat, o);
      s -= end; if (s <= T.len) return net.tpos(T, s, lat, o); i += T.M === undefined ? 1 : 2; s += R[i].c0 - T.len; T0 = T;
    }
  },
  // la strada scelta dopo il tratto corto è cambiata: si riprende la curva giusta da dove si è, senza scatti (lo scarto si riassorbe guidando)
  curvaGiusta(c) {
    const K = c.tre, R = c.route, i = c.turn !== null && c.turn === K.T1 ? 1 : 0; if (R[i] === K.M && R[i + 1] === K.B) return;
    c.tre = c.turn !== null && i === 0 || !R[i + 1] || R[i] !== K.M ? null : this.net.tre(K.A, K.M, R[i + 1]); c.tp = null; this.aggancia(c, 2); c.latP = c.lat; c.latV = 0; c.kr = c.pk;
  },
  // sono qui: posto lungo il percorso e scarto di lato, dalla posizione vera. n: quante volte affinare
  aggancia(c, n = 1) {
    for (let k = 0; k < n; k++) { this.ahead(c, 0, o, 0); const al = clamp((c.x - o.x) * o.tx + (c.z - o.z) * o.tz, -3, 3); if (c.turn) c.u = Math.max(c.u + al, -c.ku - 11); else c.s = Math.max(c.s + al, c.tre !== null ? c.tre.M.c0 - c.ku - 11 : c.tp !== null ? c.route[0].c0 - c.tp.len - 11 : 0); }   // mai più indietro di dove comincia il pezzo di strada che si sta seguendo
    this.ahead(c, 0, o, 0); c.lat = (c.z - o.z) * o.tx - (c.x - o.x) * o.tz; c.ptx = o.tx; c.ptz = o.tz; c.pk = o.k; return o;
  },
  // metri che c può ancora fare lungo la sua strada prima di toccare b, con le sagome vere (m: palmo di margine). Se si toccano già, si può muovere solo
  // se così se ne stacca. 1e9: ci passa
  filo(c, b, m, fino = 9) {
    this.ahead(c, 0, w); const x0 = w.x, z0 = w.z, h0 = Math.atan2(w.tx, w.tz); let p = stacca(c, c.x, c.z, c.yaw, b);
    for (let d = 0.35; d < fino; d += 0.35) {
      this.ahead(c, d, w); const q = stacca(c, c.x + w.x - x0, c.z + w.z - z0, c.yaw + Math.atan2(w.tx, w.tz) - h0, b);
      if (q < m && q < p - 0.004) return d - 0.35; p = q; if (q > 7) break;
    }
    return 1e9;
  },
  // posso arretrare di d metri? Con le sagome vere: da chi mi sta accanto o addosso ci si può sempre staccare
  dietroLibero(c, d, g = c.gs) {
    const k = Math.tan(g) / c.wb; for (const b of this.bod) {
      if (b === c || b.y - c.y > 3 || b.y - c.y < -3) continue; const dx = b.x - c.x, dz = b.z - c.z; if (dx * dx + dz * dz > ((c.L + (b.L || 1)) / 2 + d + 2) ** 2) continue;
      if (b.L === undefined || b.walker) { const al = dx * c.hx + dz * c.hz; if (al < 0 && al > -c.L / 2 - d - 0.6 && Math.abs(dz * c.hx - dx * c.hz) < c.W / 2 + 0.7) return false; continue; }
      let p = stacca(c, c.x, c.z, c.yaw, b); for (let e = 0.3; e <= d + 0.31; e += 0.3) { const y = c.yaw + e * k, q = stacca(c, c.x - Math.sin((c.yaw + y) / 2) * e, c.z - Math.cos((c.yaw + y) / 2) * e, y, b); if (q < 0.12 && q < p - 0.003) return false; p = q; }
    }
    return true;
  },
  // rimessa sulla strada dopo una manovra, una botta, un salto: si riparte da come si è messi
  riprende(c) { c.tp = null; c.tre = null; c.ku = 0; this.aggancia(c, 2); c.kr = c.pk; c.latP = c.lat; c.latV = 0; c.latT = 0; c.gs = clamp(-(c.st || 0), -c.gm, c.gm); c.rientro = Math.abs(c.lat) > 0.8; c.hx = Math.sin(c.yaw); c.hz = Math.cos(c.yaw); },
  // la riga da tenere va verso latT: di lato si accelera e si rallenta piano (am, m/s²), e mai più in fretta di quanto l'auto avanza (pend)
  piano(c, latT, am, pend, dt) {
    const e = latT - c.latP, v = Math.abs(c.v), vm = Math.min(pend * v, 2.6), a = Math.abs(e); if (a < 0.002 && Math.abs(c.latV) < 0.01) { c.latV = 0; return; }
    const vd = Math.min(vm, Math.sqrt(1.4 * am * a), a * 3) * (e < 0 ? -1 : 1), da = am * dt; c.latV = clamp(c.latV + clamp(vd - c.latV, -da * 1.6, da * 1.6), -vm, vm); c.latP += c.latV * dt;
  },
  // nessuno passa attraverso nessuno (gt72): se il prossimo passo porta la mia sagoma dentro quella di un'altra auto si frena, e a passo d'uomo ci si
  // ferma. Si può sempre andare dove ci si stacca. false: fermo qui
  scansa(c, dt) {
    const V = c.vicini, k = c.v < 0 ? -1 : 1, d = Math.max(0.12, Math.abs(c.v) * 0.12) * k, y = c.yaw - d * Math.tan(c.gs) / c.wb, x = c.x + Math.sin((c.yaw + y) / 2) * d, z = c.z + Math.cos((c.yaw + y) / 2) * d;
    for (const b of V) {
      if (b.dead || b.fly) continue; const s = stacca(c, x, z, y, b); if (s > 0.03 - c.tol || s > stacca(c, c.x, c.z, c.yaw, b) - 0.002) continue;
      if (Math.abs(c.v) > 1.6) { c.v -= k * 9 * dt; continue; }   // non ci si pianta di colpo
      c.v = 0; c.ap = 0; if (k > 0) { c.urta = b; c.urtaT = this.t; } else if (c.gr === null) c.back = 0; return false;
    }
    return true;
  },
  // ---- un passo: sterza, avanza, e guarda dove è arrivato
  muovi(c, dt) {
    const vic = c.vicini.length > 0 && !this.scansa(c, dt), v = vic ? 0 : c.v, ds = v * dt, dir = v < 0 ? -1 : 1, av = v < 0 ? -v : v; let fx = c.hx, fz = c.hz;
    if (av > 0.02) {
      const si = fz * c.ptx - fx * c.ptz, co = fx * c.ptx + fz * c.ptz, th = Math.atan2(si, co);   // quanto è girato a destra della strada
      this.ahead(c, dir > 0 ? av * 0.1 : 0, w, 0); const kq = w.k / clamp(1 - w.k * c.lat, 0.5, 1.6); c.kr = dir > 0 ? c.kr + (kq - c.kr) * Math.min(1, ds / c.bd) : kq;   // a sterzare è l'asse dietro, che ci arriva dopo il centro dell'auto: se no si taglia in dentro
      const kp = c.kr, la = c.ovB && av < 3 ? c.lm * 0.75 : clamp(av * 0.8, c.lm, 24);
      const e = clamp((c.lat - c.latP) / (2 * la), -0.62, 0.62), fi = clamp(c.latV / (av + 0.3), -0.6, 0.6), cu = th + c.bd * Math.tan(c.gs) / c.wb;   // direzione in cui va il centro dell'auto
      const g = dir < 0 && c.gr !== null ? c.gr : clamp(Math.atan(c.wb * (kp - dir * 2 / la * (cu - fi + dir * e))), -c.gm, c.gm), gr = VOLANTE.svelto / (1 + av * 0.06) * dt;
      c.gs += clamp((g - c.gs) * Math.min(1, dt * 10), -gr, gr);
      const dy = -ds * Math.tan(c.gs) / c.wb, m = c.yaw + dy / 2, rx = c.x - fx * c.bd + ds * Math.sin(m), rz = c.z - fz * c.bd + ds * Math.cos(m);
      c.yaw += dy; if (c.yaw > Math.PI) c.yaw -= 2 * Math.PI; else if (c.yaw < -Math.PI) c.yaw += 2 * Math.PI; fx = c.hx = Math.sin(c.yaw); fz = c.hz = Math.cos(c.yaw); c.x = rx + fx * c.bd; c.z = rz + fz * c.bd;
      if (!this.avanza(c, ds)) return;
    }
    if (!c.two && !c.bici) c.roll = (c.roll || 0) + (clamp(-v * v * Math.tan(c.gs) / c.wb * c.kc, -0.045, 0.045) - (c.roll || 0)) * Math.min(1, dt * 4);   // la scocca si inclina appena in fuori, secondo le sue molle
    const p = this.aggancia(c); if (c.rientro && Math.abs(c.lat - c.latP) < 0.4 && Math.abs(c.lat - c.latT) < 0.6) c.rientro = false; this.quota(c, dt, p, ds);
  },
  // il conto dei metri lungo il percorso, da un tratto all'incrocio e al tratto dopo. false: la strada è finita
  avanza(c, ds) {
    const net = this.net, R = c.route;
    if (c.turn) {
      c.u += ds; const T = c.turn;
      if (c.u >= T.len) {   // fuori dall'incrocio: sono sul tratto nuovo
        const ins = T.n.inside, k = ins.indexOf(c); if (k >= 0) ins.splice(k, 1);
        ds = c.u - T.len; c.turn = null; const K = c.tre; c.ult = K === null ? T : null; if (K !== null && T === K.T1) { c.ku = K.km; c.tp = null; } else { c.tp = K !== null ? K : T.p1 > 0 ? T : null; c.tre = null; c.ku = 0; } c.u = 0; R.shift(); c.s = R[0].c0 + ds; c.commit = -1; if (c.cm2 !== R[0].id) { c.cm2 = -1; c.res.length = 0; } c.stopDone = -1; if (!(R[0].f & 1)) c.giri = 0; R[0].cars.push(c); this.tA.push(R[0]);
      } else if (c.u <= 0 && ds < 0) this.rientra(c, T);
    } else {
      c.s += ds; const A = R[0], end = A.L - A.c1; if (ds < 0 && c.s < A.c0 + 0.05 && this.appena(c, A) !== null) {   // retromarcia oltre l'inizio del tratto, dove la strada è la stessa o nella svolta da cui sono appena uscito
        const T = this.appena(c, A), k = A.cars.indexOf(c); if (k >= 0) A.cars.splice(k, 1); R.unshift(T.A); c.turn = T; c.tp = null; if (c.tre !== null && T !== c.tre.T1) c.tre = null; c.ku = 0; c.u = T.len + c.s - A.c0; T.n.inside.push(c); this.tN.push(T.n); return true;
      }
      if (c.tp !== null && c.s > A.c0 + c.tp.p1) c.tp = null;
      if (c.s >= end) {   // dentro l'incrocio
        const k = A.cars.indexOf(c); if (k >= 0) A.cars.splice(k, 1);
        const B = R[1]; if (!B) { c.dead = true; return false; }
        c.turn = net.turn(A, B); c.tp = null; c.u = c.s - end; if (c.tre !== null) { if (c.turn === c.tre.T2) c.ku = c.tre.ku; else c.tre = null; } else if (B.corto && R[2]) { c.tre = net.tre(A, B, R[2]); c.ku = 0; } c.turn.n.inside.push(c); this.tN.push(c.turn.n); const r = c.res.indexOf(c.turn); if (r >= 0) c.res.splice(r, 1);
      }
    }
    return true;
  },
  // mezzi lunghi: la coda taglia in dentro, chi guida lo sa e prima della svolta si tiene largo dalla parte opposta
  allarga(c) {
    if ((this.nf + c.id) % 6) return c.larga || 0; let k = 0;
    for (let i = 0; i < 3; i++) { this.ahead(c, 1 + i * c.L * 0.45, w, 0); if (Math.abs(w.k) > Math.abs(k)) k = w.k; }
    return c.larga = Math.abs(k) < 0.03 ? 0 : clamp(-k * c.bd * c.bd * 0.45, -0.7, 0.7);
  },
  // metri che servono davanti al muso per spostarsi di q metri: una esse a ruote sterzate
  esse(c, q) { return 0.86 * Math.sqrt(Math.max(0, 4 * q * (c.wb / Math.tan(c.gm * 0.9) + 0.3) - q * q)) + 0.4; },
  // a che distanza fermarsi da b, che non si muoverà: abbastanza indietro da poterci girare attorno sterzando
  // (di quanto mi ci devo scostare si guarda lungo la strada, non dal muso: in curva o in rotonda lo si vede di lato ma ci si va addosso)
  stacco(c, b) { this.misura(c, b); return clamp(this.esse(c, Math.min(3.8, Math.max(0, this._ow + c.W / 2 + 0.5 + Math.abs(this._os)))), c.s0, c.big ? 9 : 7.5); },
  // da qui si può tornare indietro sul tratto prima? (nessun incrocio in mezzo)
  dietro(A) { const P = A.prima; return P !== null && !this.net.nodes[A.a].junc && !((P.f | A.f) & 1) && !P.toll; },
  // arretrando oltre l'inizio di A, in che svolta rientro: quella da cui sono appena uscito (anche se è un incrocio o una rotonda), o quella col tratto prima. null: di qui non si torna
  appena(c, A) { return c.tre !== null ? (c.tre.M === A ? c.tre.T1 : null) : c.ult !== null && c.ult.B === A && c.s < A.c0 + 8 ? c.ult : this.dietro(A) ? this.net.turn(A.prima, A) : null; },
  // la quota sotto le ruote e la pendenza
  quota(c, dt, o, ds) {
    const W = this.world, A = c.turn ? c.turn.B : c.route[0], y0 = c.y, loaded = W.tiles.get(Math.floor((c.x - W.x0) / W.TILE) + '_' + Math.floor((c.z - W.z0) / W.TILE));
    let ty = loaded ? W.surfaceAt(c.x, c.z, (A.noY ? c.y : o.y) + 0.5) : A.noY ? c.y : o.y;
    if (!A.noY && ty < o.y - 2.5) ty = o.y;   // fessura fra impalcato e imbocco di una galleria: non si cade al terreno sotto il viadotto
    c.y += (ty - c.y) * Math.min(1, dt * 12); if (ds > 0.02 || ds < -0.02) c.pitch += (Math.atan2(ds < 0 ? y0 - c.y : c.y - y0, Math.abs(ds)) - c.pitch) * Math.min(1, dt * 5);
  },
};
