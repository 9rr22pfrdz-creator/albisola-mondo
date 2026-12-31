// Guida nuova di moto e scooter (palestra; PALESTRA.md). Nel gioco le due ruote girano come le auto: lo sterzo muove subito il muso e la piega si
// vede e basta. Qui decide la piega: la levetta chiede una curva, la moto ci scende col suo peso e curva quanto è piegata.
//   · per scendere in piega il manubrio va un attimo dalla parte opposta (controsterzo) e il muso fa lo stesso: è quello che dà il senso del peso
//   · forte è più lenta a cambiare lato che piano; da quasi fermi si gira col manubrio
//   · in piega il freno frena un po' meno e la raddrizza un po'; aprendo tutto il gas in uscita il retro si allarga di qualche grado
//   · la forcella affonda in frenata, la coda si siede in accelerazione. Frena progressiva, senza inchiodare a comando appena premuto
//   · non si cade mai per aver sterzato troppo: si cade solo urtando qualcosa
// Si monta con montaDue(Car, { impenna }) (impenna: js/guida.js) senza toccare js/car.js né js/guida.js. DUE.nuovo = false torna a com'era. Restano quelle di
// prima: motore, cambio, impennata, sgommata da fermi, freno a mano, salti, urti e biciclette.
const g = 9.81, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), vai = (v, w, d) => v + clamp(w - v, -d, d);
export const DUE = { nuovo: true,
  pronta: 8,        // prontezza a scendere in piega (1/s, a bassa velocità, moto da 200 kg)
  pesa: 0.42,       // quanto diventa più lenta andando forte (0 niente, a 200 km/h)
  piega: 0.86,      // piega massima (radianti: 0,86 sono 49 gradi); le gomme peggiori ne danno meno
  stringe: 1.35,    // quanto curva a parità di piega: 1 è la fisica vera, che in città sembra non girare (prima era circa 1,6 piano e 2,6 forte)
  contro: 0.055,    // controsterzo: quanto il muso va dall'altra parte scendendo in piega
  frena: 1.05,      // frenata massima, in g
  coda: 0.11,       // di quanto si allarga il retro a gas pieno in piega (radianti)
  sterzo: 0.6 };    // quanto gira il manubrio a passo d'uomo (radianti)
const PIANO = { lo: [150, 250, 330], conv: 0, ped: 1, kin: 0, naUsed: 0.9, naTrac: 1.15, naYaw: 0, naDamp: 0.6 };   // DRIVE.gt50 di js/car.js: la coppia che le due ruote usano già
export const piegaMax = (c, mu = c.S.mu) => Math.min(Math.atan(mu * 0.98), DUE.piega + ((c.S.lean || 0.8) - 0.8) * 0.5);
export function montaDue(Car, { impenna } = {}) {
  const C = Car.prototype; if (C.stepPrima) return; const step = C.stepPrima = C.step, gira = C.twoTurn, alza = C.wheelie;
  C.step = function (dt, inp) {
    const S = this.S, fermo = Math.abs(this.u) < 3 && inp.thr > 0.4 && (inp.brk > 0.3 || inp.hand);
    if (!DUE.nuovo || !S.two || S.pedal || this.boOn || this.bo > 0.02 || inp.hand || this.der > 0.05 || fermo) { this.rX = 0; return step.call(this, dt, inp); }
    const d = this.drive, lat = clamp(Math.abs(Math.tan(this.lean)) / Math.tan(piegaMax(this)), 0, 1), I = this.inD || (this.inD = {}), avanti = this.gear > 0; Object.assign(I, inp);
    // in retro gas e freno sono scambiati (Car.step): lì non si tocca niente
    if (avanti) { const wh = inp.wh && inp.thr > 0.2; I.brk = inp.brk > 0 ? (wh ? inp.brk : Math.max(this.u < 0.8 ? inp.brk : 0, inp.brk * Math.min(1, DUE.frena * g * S.m / S.brake) * (1 - 0.3 * lat * lat))) : 0; I.thr = inp.thr * (1 - 0.35 * lat * lat); this.kb = wh ? 0 : inp.brk; } else this.kb = 0;
    this.thD = I.thr; this.drive = PIANO; this.due = true; step.call(this, dt, I); this.drive = d; this.due = false;
    const ax = clamp(this.lastAx || 0, -14, 12), t = clamp(ax * 0.0062, -0.062, 0.05); this.bodyPitch = this.bpD ?? this.bodyPitch; this.pbV += ((t - this.bodyPitch) * 170 - this.pbV * 12) * dt; this.bodyPitch += this.pbV * dt; this.bpD = this.bodyPitch; this.bodyRoll = 0;   // la forcella e il mono
    this.der = this.coda = this.ws = 0; this.ayG = this.ayD = this.u * this.r / g; this.skF = this.kb > 0.85 && this.u > 8 ? 0.3 : 0; this.skR = this.air ? 0 : clamp((Math.abs(this.v) / Math.max(4, Math.abs(this.u)) - 0.05) / 0.08, 0, 1) * 0.6;
  };
  C.wheelie = function (dt, inp, thr, brk) { return this.due && impenna ? impenna(this, dt, inp, thr, brk) : alza.call(this, dt, inp, thr, brk); };
  C.twoTurn = function (dt, inp, mu) {
    if (!this.due) return gira.call(this, dt, inp, mu);
    const S = this.S, V = Math.abs(this.u), sg = this.u < 0 ? -1 : 1, Lb = S.a + S.b, G = g * DUE.stringe, want = clamp(inp.steer || 0, -1, 1) * clamp(1 - this.wh * 0.9, 0.35, 1);
    const cresce = Math.abs(want) > Math.abs(this.dem) && want * this.dem >= 0; this.dem = vai(this.dem, want, (inp.analog ? 14 : cresce ? 3.6 : want * this.dem < 0 ? 9 : 6) * dt);
    const c = Math.sign(this.dem) * Math.abs(this.dem) ** (inp.analog ? 1.3 : 1.15), pM = piegaMax(this, mu) * (1 - 0.28 * (this.kb || 0) * clamp(V / 8, 0, 1)), kM = Math.tan(DUE.sterzo) / Lb, k = -c * Math.min(kM, G * Math.tan(pM) / Math.max(0.1, V * V));   // k: curva chiesta (1/m), a sinistra positiva
    // la piega: una molla col peso della moto. Rialzarsi è un po' più svelto che scendere
    const T = Math.atan(V * V * k / G), su = Math.abs(T) < Math.abs(this.lean) && T * this.lean >= 0 ? 1.12 : 1, w = DUE.pronta * (S.leanW || 8.5) / 8.5 * clamp((200 / S.m) ** 0.2, 0.8, 1.2) * (1 - DUE.pesa * clamp((V - 8) / 47, 0, 1)) * su;
    this.leanV += ((T - this.lean) * w * w - this.leanV * 1.7 * w) * dt; this.lean += this.leanV * dt;
    // la curva: quella della piega che c'è davvero; sotto i 10 km/h quella del manubrio
    const q = clamp((V - 2) / 3.5, 0, 1), rP = G * Math.tan(this.lean) / Math.max(2, V) * sg, rM = this.u * k, base = this.r - (this.rX || 0), rT = rP * q + rM * (1 - q) - sg * DUE.contro * this.leanV * q * clamp(V / 12, 0.4, 1), r = base + (rT - base) * Math.min(1, dt * 16);
    // il retro che si allarga: gas pieno, piegati, con spinta vera. Il muso guarda più dentro di dove si va
    const st = Math.sin(Math.abs(this.lean)), b = V > 5 ? DUE.coda * clamp((this.thD - 0.55) / 0.45, 0, 1) * clamp((st - 0.3) / 0.35, 0, 1) * clamp((this.lastAx || 0) / 3.5, 0, 1) : 0, v1 = this.v + (-Math.sign(this.lean) * b * V - this.v) * Math.min(1, dt * 5);
    this.rX = V > 3 ? clamp(-(v1 - this.v) / (V * dt), -1.2, 1.2) : 0; this.v = v1; this.r = r + this.rX; this.u -= this.u * Math.min(0.02, 0.05 * st * st * dt);
    this.steer = V > 0.6 ? clamp(Math.atan(Lb * r / Math.max(1, V) * sg) * (1 - 0.3 * q) + 0.03 * this.leanV * q, -0.6, 0.6) : -c * DUE.sterzo;   // la ruota davanti, da vedere: controsterza mentre scende
  };
}
