// Guida nuova di moto e scooter (palestra; PALESTRA.md). Nel gioco le due ruote girano come le auto: lo sterzo muove subito il muso e la piega si
// vede e basta. Qui la levetta comanda la curva, e la piega (peso in equilibrio su due gomme) la insegue:
//   · la strada comincia a girare subito, senza mai andare prima dalla parte sbagliata; la piega parte 'ritardo' secondi dopo
//   · la levetta è dolce al centro e la curva cresce finché la si tiene: un colpetto corregge la strada, tenuta a fondo si va giù
//   · scendendo in piega (e rialzandosi) le ruote si spostano sotto al peso, dalla parte opposta: è il controsterzo. Il peso di moto e pilota
//     non fa uno scarto di lato, sono le gomme che gli escono di sotto (y1), ma senza mai togliere alla curva chiesta più di una parte (contro)
//   · la ruota dietro segue quella davanti senza strisciare: la moto gira attorno a lei, non attorno al suo centro (v = b · r)
//   · impennata e stoppie sono la stessa bilancia (becca): spinta e freno contro il peso, che chi guida sposta avanti e indietro (inp.peso)
//   · non si cade mai per aver sterzato troppo: si cade urtando qualcosa, o ribaltandosi se si tolgono gli aiuti
// Si monta con montaDue(Car) senza toccare js/car.js né js/guida.js. DUE.nuovo = false torna a com'era. Restano quelli di prima: motore, cambio,
// sgommata da fermi, freno a mano, salti, urti e biciclette.
// In più dentro Car: peso (−1 indietro, 1 avanti, morbido), stp angolo dello stoppie (rad, come wh per l'impennata), y1 quanto il muso guarda fuori dalla strada che fa
const g = 9.81, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), vai = (v, w, d) => v + clamp(w - v, -d, d), lerp = (a, b, t) => a + (b - a) * t;
export const DUE = { nuovo: true,
  // la curva (i valori sono quelli scelti dall'utente il 31-12-2026, preset «La tua» della palestra)
  gira: 11.5,       // prontezza a girare (1/s): quanto in fretta la strada segue la levetta
  dolce: 3.8,       // levetta: 1 diretta; più alto, più dolce al centro (vale da 70 km/h in su, piano è sempre più diretta)
  subito: 0.65,     // quanta della curva chiesta c'è al primo tocco; il resto arriva in 'tenuta'
  tenuta: 0.45,     // secondi tenendola ferma perché la curva chiesta arrivi in fondo
  stringe: 1.6,     // quanto curva a parità di piega: 1 è la fisica vera, che in città sembra non girare
  // la piega
  ritardo: 0,       // secondi di cui la piega segue la curva
  pronta: 14,       // prontezza a scendere in piega (1/s)
  ritorno: 2.55,    // quanto è più svelta a rialzarsi che a scendere
  piega: 0.92,      // piega massima (radianti: 0,92 sono 53 gradi); le gomme peggiori ne danno meno
  pesa: 0.55,       // quanto diventa più lenta andando forte (0 niente, a 200 km/h)
  contro: 1.7,      // controsterzo: quanto le ruote escono di sotto al peso cambiando piega, e quanto lo si vede sul manubrio
  // peso, freni e gas
  corpo: 0,         // quanto conta il peso di chi guida, avanti e indietro; a 0 decidono spinta e freni: si impenna solo nelle marce basse
  frena: 1.6,       // frenata massima, in g
  aiuto: 0.4,       // impennata e stoppie: 1 si tengono da soli all'angolo che si chiede, 0 tutto a mano (e ci si ribalta)
  coda: 0.14,       // di quanto si allarga il retro a gas pieno in piega (radianti)
  sterzo: 0.6 };    // quanto gira il manubrio a passo d'uomo (radianti)
const PIANO = { lo: [150, 250, 330], conv: 0, ped: 1, kin: 0, naUsed: 0.9, naTrac: 1.15, naYaw: 0, naDamp: 0.6 };   // DRIVE.gt50 di js/car.js: la coppia che le due ruote usano già
export const ALTO = 0.62, SPOSTA = 0.17;   // altezza del peso di moto e pilota (m), e di quanto lo sposta chi si butta tutto avanti o indietro
export const piegaMax = (c, mu = c.S.mu) => Math.min(Math.atan(mu * 0.98 * Math.max(1, Math.tan(Math.min(DUE.piega, 1.4)) / 1.162)), DUE.piega + ((c.S.lean || 0.8) - 0.8) * 0.5);
export function montaDue(Car) {
  const C = Car.prototype; if (C.stepPrima) return; const step = C.stepPrima = C.step, gira = C.twoTurn, alza = C.wheelie;
  C.step = function (dt, inp) {
    const S = this.S, fermo = Math.abs(this.u) < 3 && inp.thr > 0.4 && (inp.brk > 0.3 || inp.hand);
    if (!DUE.nuovo || !S.two || S.pedal || this.boOn || this.bo > 0.02 || inp.hand || this.der > 0.05 || fermo) { this.y1 = this.stp = this.stpV = this.ten = 0; this.rS = this.r; this.kP = null; return step.call(this, dt, inp); }
    const d = this.drive, lat = clamp(Math.abs(Math.tan(this.lean)) / Math.tan(piegaMax(this)), 0, 1), I = this.inD || (this.inD = {}), avanti = this.gear > 0; Object.assign(I, inp); I.wh = 0; const st = this.stp || 0;
    // chi guida si sposta: il corpo ci mette un attimo
    const vp = clamp(inp.wh ? -1 : inp.peso || 0, -1, 1); this.peso = (this.peso || 0) + (vp - (this.peso || 0)) * Math.min(1, dt * 7);
    // in retro gas e freno sono scambiati (Car.step): lì non si tocca niente
    if (avanti) {
      const lim = this.u < 0.8 ? 1 : Math.min(1, DUE.frena * g * S.m / S.brake) * (1 - 0.3 * lat * lat);   // da fermi il freno a fondo mette la retro
      I.brk = inp.brk * (inp.brk > 0 ? lim : 0); if (this.wh > 0.05) I.brk *= 0.35;   // impennando c'è solo il freno dietro
      if (st > 0.03) I.brk *= 1 - DUE.aiuto * clamp((st - this.stT - 0.05) / 0.25, 0, 1);   // stoppie: con gli aiuti la mano molla prima di ribaltarsi
      I.thr = inp.thr * (1 - 0.35 * lat * lat) * (st > 0.03 ? 0 : 1); this.kb = inp.brk;
    } else this.kb = 0;
    this.thD = I.thr; this.brD = I.brk; this.drive = PIANO; this.due = true; step.call(this, dt, I); this.drive = d; this.due = false;
    const ax = clamp(this.lastAx || 0, -14, 12), t = clamp(ax * 0.0062, -0.062, 0.05) - 0.014 * this.peso; this.bodyPitch = this.bpD ?? this.bodyPitch; this.pbV += ((t - this.bodyPitch) * 170 - this.pbV * 13) * dt; this.bodyPitch += this.pbV * dt; this.bpD = this.bodyPitch; this.bodyRoll = 0;   // la forcella e il mono
    const vs = Math.abs(this.v - S.b * this.r); this.der = this.coda = this.ws = 0; this.ayG = this.ayD = this.u * this.r / g; this.skF = this.kb > 0.85 && this.u > 8 ? 0.3 : 0; this.skR = this.air || st > 0.03 ? 0 : clamp((vs / Math.max(4, Math.abs(this.u)) - 0.06) / 0.08, 0, 1) * 0.6;
  };
  // la bilancia: davanti e dietro la moto fa perno sulla ruota che resta a terra. Impennata wh, stoppie stp
  C.wheelie = function (dt, inp, thr, brk) {
    if (!this.due) return alza.call(this, dt, inp, thr, brk);
    const S = this.S, pe = this.peso, ax = this.lastAx || 0, s = pe * SPOSTA * DUE.corpo, k2 = 1.15, A = DUE.aiuto, u = this.u; let w = this.wh, q = this.stp || 0; this.stpV = this.stpV || 0;
    if (q <= 0) {   // impennata: la ruota davanti si alza se spinta e peso indietro vincono. Il peso indietro tira su anche il manubrio
      const ind = clamp(-pe, 0, 1), forza = clamp(this.whK, 0.4, 1.1), d = (S.b + s) * Math.cos(w) - ALTO * Math.sin(w), hh = (S.b + s) * Math.sin(w) + ALTO * Math.cos(w), va = this.gear > 0 && thr > 0.12 && u > 0.8, lim = u > 22 ? clamp(1 - (u - 22) / 34, 0.35, 1) : 1;
      let a = (Math.max(0, ax) * hh - g * d) / k2 + (va ? ind * forza * lim * DUE.corpo * (2.5 + 7 * thr) : 0) - brk * 9 - (w > 0 ? this.whV * 1.2 : 0);
      const tT = va && ind > 0.12 ? clamp((0.12 + 0.6 * ind) * (0.55 + 0.45 * thr) * lim * clamp(forza + 0.15, 0.55, 1), 0, 0.86) : 0; if (w > 0.02 || tT > 0 && a > -2) { const p = (tT - w) * 30 - this.whV * 9.5; a = lerp(a, p, tT > 0 ? A : A * 0.35); }
      this.whV += a * dt; this.wh += this.whV * dt; if (A > 0.4 && this.wh > 1.0) { this.wh = 1; this.whV = Math.min(0, this.whV); }
      if (this.wh > 1.3) { this.whLoop = true; this.wh = 1.3; }
      if (this.wh <= 0) { if (this.whV < -1.6) this.events.push({ t: 'whland', v: -this.whV }); this.wh = 0; this.whV = 0; }
    }
    if (this.wh <= 0) {   // stoppie: col freno a fondo e il peso avanti si alza il retro
      const av = clamp(pe, 0, 1), d = (S.a - s) * Math.cos(q) - ALTO * Math.sin(q), hh = (S.a - s) * Math.sin(q) + ALTO * Math.cos(q), fr = this.gear > 0 && this.kb > 0.45 && u > 1.2 && av > 0.1; this.stT = fr ? clamp((0.1 + 0.62 * av) * clamp((this.kb - 0.3) / 0.6, 0, 1), 0, 0.72) : 0;
      let a = (Math.max(0, -ax) * hh - g * d) / k2 + (fr ? av * this.kb * DUE.corpo * 3.2 : 0) - (q > 0 ? this.stpV * 1.2 : 0); if (!fr && A > 0.2) a = Math.min(a, q > 0 ? -3 : 0);
      if (q > 0.02 || fr && a > -1) { const p = (this.stT - q) * 26 - this.stpV * 9; a = lerp(a, p, this.stT > 0 ? A : A * 0.3); }
      this.stpV += a * dt; this.stp = q + this.stpV * dt; if (A > 0.4 && this.stp > 0.85) { this.stp = 0.85; this.stpV = Math.min(0, this.stpV); }
      if (this.stp > 1.25) { this.whLoop = true; this.stp = 1.25; }
      if (this.stp <= 0) { if (this.stpV < -1.6) this.events.push({ t: 'whland', v: -this.stpV }); this.stp = 0; this.stpV = 0; }
    } else this.stp = this.stpV = 0;
  };
  C.twoTurn = function (dt, inp, mu) {
    if (!this.due) return gira.call(this, dt, inp, mu);
    const S = this.S, V = Math.abs(this.u), sg = this.u < 0 ? -1 : 1, Lb = S.a + S.b, G = g * DUE.stringe, su1 = Math.max(this.wh, this.stp || 0), want = clamp(inp.steer || 0, -1, 1) * clamp(1 - su1 * 0.9, 0.35, 1);
    // la mano: da tastiera la levetta immaginaria ci mette un attimo
    const cresce = Math.abs(want) > Math.abs(this.dem) && want * this.dem >= 0; this.dem = vai(this.dem, want, (inp.analog ? 16 : cresce ? 3 : want * this.dem < 0 ? 9 : 7) * dt);
    // dolce al centro, e cresce finché la si tiene dalla stessa parte
    const x = Math.abs(this.dem), vl = clamp((V - 5) / 14, 0, 1), giu = Math.sign(this.dem) || 0; let ten = this.ten || 0; ten = giu * ten < -0.001 || x < 0.03 ? vai(ten, 0, dt * 5) : giu * vai(Math.abs(ten), 1, dt * (0.35 + 0.65 * x) / Math.max(0.02, DUE.tenuta)); this.ten = ten;
    const c = giu * x ** lerp(1.25, DUE.dolce, vl) * lerp(1, lerp(DUE.subito, 1, giu * ten > 0 ? Math.abs(ten) : 0), clamp(V / 8, 0, 1));
    const pM = piegaMax(this, mu) * (1 - 0.28 * (this.kb || 0) * clamp(V / 8, 0, 1)), kM = Math.tan(DUE.sterzo) / Lb, k = -c * Math.min(kM, G * Math.tan(pM) / Math.max(0.1, V * V));   // k: curva chiesta (1/m), a sinistra positiva
    // la strada: segue la levetta da subito, col peso che ha un mezzo che va forte. Il gas la allarga un po'
    const forte = 1 - DUE.pesa * clamp((V - 8) / 47, 0, 1), q = clamp((V - 2) / 3.5, 0, 1), rT = this.u * k * (1 - 0.1 * q * clamp((this.lastAx || 0) / 6, 0, 1)); this.rS = (this.rS ?? this.r) + (rT - (this.rS ?? this.r)) * (1 - Math.exp(-dt * lerp(20, DUE.gira * forte, q)));
    // la piega: quella che serve a stare in quella curva, ma 'ritardo' secondi dopo, la metà raddrizzandosi (tre passaggi morbidi, così parte piano), poi il peso che scende e si rialza senza rimbalzi
    const P = this.kP || (this.kP = [this.lean, this.lean, this.lean]), T0 = Math.atan(V * this.rS * sg / G), rit = DUE.ritardo * (Math.abs(T0) < Math.abs(P[2]) ? 0.5 : 1), f = rit > 0.005 ? 1 - Math.exp(-3 * dt / rit) : 1; P[0] += (T0 - P[0]) * f; P[1] += (P[0] - P[1]) * f; P[2] += (P[1] - P[2]) * f;
    const T = P[2], su = Math.abs(T) < Math.abs(this.lean) && T * this.lean >= 0 ? DUE.ritorno : 1, w = Math.min(0.5 / dt, DUE.pronta * (S.leanW || 8.5) / 8.5 * clamp((200 / S.m) ** 0.2, 0.8, 1.2) * forte * su), aM = Math.max(26, w * 3.2);
    this.leanV += clamp((T - this.lean) * w * w - this.leanV * 1.9 * w, -aM, aM) * dt; this.lean += this.leanV * dt;
    // le ruote sotto al peso: per scendere a sinistra escono a destra. Una gomma non va di lato: ci va girando il muso di y1, che però può solo rallentare la curva, mai rovesciarla
    const y1 = clamp(-DUE.contro * ALTO * Math.cos(this.lean) * this.leanV / Math.max(V, 6) * q * sg, -0.3, 0.3), y0 = this.y1 || 0, mx = (Math.min(0.9, 0.2 * DUE.contro) * Math.abs(this.rS) + 0.02) * dt, dy = clamp((y1 - y0) * Math.min(1, dt * 24), -mx, mx); this.y1 = y0 + (dy * this.rS > 0 ? dy * 0.35 : dy); const r = this.rS + (this.y1 - y0) / dt;
    // il retro che si allarga: gas pieno, piegati, con spinta vera. Il muso guarda più dentro di dove si va
    const st = Math.sin(Math.abs(this.lean)), b = V > 5 ? DUE.coda * clamp((this.thD - 0.55) / 0.45, 0, 1) * clamp((st - 0.3) / 0.35, 0, 1) * clamp((this.lastAx || 0) / 3.5, 0, 1) : 0; this.sl = (this.sl || 0) + (Math.sign(this.rS * sg) * b - (this.sl || 0)) * Math.min(1, dt * 5);
    const sl0 = this.slP || 0; this.slP = this.sl; this.r = r + (V > 3 ? (this.sl - sl0) / dt : 0); this.v = S.b * this.r - this.sl * V; this.u -= this.u * Math.min(0.02, 0.05 * st * st * dt);
    this.steer = V > 0.6 ? clamp(Math.atan(Lb * this.r / Math.max(1.5, V) * sg) * (1 - 0.25 * q) - clamp(0.03 * DUE.contro * this.leanV * clamp(12 / V, 0.3, 1), -0.2, 0.2) * q, -0.6, 0.6) : -c * DUE.sterzo;   // la ruota davanti: va dove va la strada, e mentre si scende in piega dà il colpetto dall'altra parte
  };
}
