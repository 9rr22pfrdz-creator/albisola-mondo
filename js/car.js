import { stepVolo, placeVolo } from './volo.js?v=gt102';   // velivoli (gt59)
import { sgommata, sterza, forze, assetto, piega, impenna, sgommaMoto } from './guida.js?v=gt102';   // guida nuova (gt63)
import { molle } from './molle.js?v=gt102';   // quanto è rigida la scocca (gt72)
import { parete, scivolo, minmod, speciale } from './pareti.js?v=gt102';   // scarpate che fanno da muro (gt63)
import { passo, togli, urtato, guarda, inciampo, alzata, atterra, ciglio, RIB } from './ribalta.js?v=gt102';   // ribaltamento (gt72)
// Fisica dell'auto stile racing arcade: motore con curva di coppia, cambio a 6 marce (automatico o manuale),
// modello a bicicletta con aderenza degli pneumatici, trasferimento di carico, freno a mano, pendenze, salti, urti.
const G = 9.81, SU = 0.7;   // SU: di quanto le ruote salgono da sole su un impalcato (gt60)
export const CAR_SPEC = {
  m: 1280, Iz: 1750, a: 1.25, b: 1.35, h: 0.5, r: 0.33,
  idle: 900, redline: 7200, limiter: 7400,
  gears: [3.45, 2.15, 1.55, 1.2, 0.98, 0.82], rev: 3.3, final: 4.05,
  brake: 15500, hand: 8000, mu: 1.38, B: 8.5, drag: 0.5, roll: 190,
  shiftTime: 0.13,
};
// Tre fisiche di guida. 'gt63' (js/guida.js) è quella di adesso: stesso motore di gt51, ma gomme, sterzo, freni, aiuti e scocca nuovi, e la
// sgommata da fermi. Le altre due restano identiche, numero per numero (tools/guida.mjs lo controlla), e si scelgono dalle opzioni. 'gt50' è quella di prima (all'utente piaceva molto: «Classica»). 'gt51' («Precedente», fino alla gt62) cambia solo: coppia ai bassi giri e moltiplicazione del
// convertitore di coppia mentre la frizione slitta (partenze in salita), pedale progressivo (a mezzo gas in salita si
// parte), ruote sterzate da quasi fermi senza attrito di strisciamento (la deriva laterale della cinematica), senza aiuti
// un retrotreno che tiene di più col gas e un poco di stabilità. Ai regimi alti la coppia è la stessa: stessa velocità
// massima. lo: coppia a 800, 1800, 3000 giri; conv: moltiplicazione con la frizione che slitta del tutto; ped: esponente
// del pedale; kin: deriva cinematica; na*: senza aiuti (presa usata dal gas, trazione, stabilità, smorzamento laterale)
// Voci in più di un veicolo elaborato (gt58, js/tuning.js applyTune); quando mancano, cioè di serie, i conti sono quelli di prima:
//   launch giri in più alla partenza · tilt coppia spostata in alto · turbo { k, lo, lag, on } · nos { cap, push, rec } · vlim velocità
//   dove il motore si arrende (m/s) · awd quota di coppia davanti · trac trazione · used quanto il gas ruba tenuta al retro ·
//   gF gR presa davanti e dietro · down carico dell'aria (N per (m/s)²) · brkK presa in frenata · steerK prontezza dello sterzo ·
//   drift 0..1 kit da derapata · rollK rollio e beccheggio · landK botte in atterraggio · wade acqua che si può guadare (m) ·
//   lean piega massima (rad) e leanW prontezza (due ruote; con la guida nuova si vede soltanto)
// Auto elettriche (gt65): S.ev { T coppia massima (Nm), P potenza (kW) } al posto della curva qui sotto, una marcia sola, niente frizione;
//   a pedale alzato il motore recupera (S.eb è la sua forza) e car.reg dice quanto frena, in g. Un nos con ev: lo spunto, che recuperando
//   si ricarica prima. Senza S.ev i conti sono quelli di sempre, numero per numero (tools/elabora.mjs lo controlla)
export const DRIVE = {
  gt50: { lo: [150, 250, 330], conv: 0, ped: 1, kin: 0, naUsed: 0.9, naTrac: 1.15, naYaw: 0, naDamp: 0.6 },
  gt51: { lo: [215, 305, 345], conv: 0.7, ped: 0.6, kin: 1, naUsed: 0.6, naTrac: 1.05, naYaw: 1.1, naDamp: 0.9 },
  gt63: { lo: [215, 305, 345], conv: 0.7, ped: 0.6, naTrac: 1.05, nuova: true },
};
function torque(rpm, lo = DRIVE.gt50.lo) {   // Nm, 4 cilindri turbo "sportivo"
  const pts = [[0, 0], [800, lo[0]], [1800, lo[1]], [3000, lo[2]], [4800, 345], [6200, 320], [7200, 280], [7600, 0]];
  for (let i = 1; i < pts.length; i++) if (rpm <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (rpm - x0) / (x1 - x0); }
  return 0;
}
// motore elettrico: coppia piena da fermo, poi la potenza la tiene bassa quanto più gira
export const evT = (S, rpm) => Math.min(S.ev.T, S.ev.P * 1000 / Math.max(1, rpm * Math.PI / 30));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// il mare che si muove (gt59): le onde lente che si vedono (js/mare.js usa questa stessa tabella nel vertex). D direzione, F 2π/lunghezza,
// A altezza (m), W velocità di fase (acqua profonda: √(9,81·F)); calm(x, z) quanto valgono lì (riva, porto: la mette js/mare.js).
// seaWave → [quota, pendenza verso x, pendenza verso z]
export const SEAW = { D: [[0.64, 0.768], [0.2, 0.98], [0.93, 0.368], [0.31, -0.951]], F: [0.17, 0.29, 0.53, 0.98], A: [0.15, 0.1, 0.05, 0.022], W: [1.291, 1.687, 2.28, 3.1], calm: null };
export function seaWave(x, z, t) {
  let h = 0, sx = 0, sz = 0; const { D, F, A, W, calm } = SEAW, k = calm ? calm(x, z) : 1;
  for (let i = 0; i < 4; i++) { const f = F[i], a = A[i] * k, ph = (x * D[i][0] + z * D[i][1]) * f + t * W[i], c = a * f * Math.cos(ph); h += a * Math.sin(ph); sx += D[i][0] * c; sz += D[i][1] * c; }
  return [h, sx, sz];
}

const SHORE = 0.9;   // fin dove le barche strisciano sulla terra (m sul mare)
export class Car {
  constructor(world, spec = CAR_SPEC) {
    this.w = world; this.setSpec(spec);
    this.x = 0; this.z = 0; this.y = 0; this.vy = 0; this.yaw = 0;
    this.u = 0; this.v = 0; this.r = 0;            // velocità longitudinale, laterale (m/s), imbardata (rad/s)
    this.rpm = spec.idle; this.gear = 1; this.shiftT = 0; this.auto = true; this.clutch = 1;
    this.steer = 0; this.throttle = 0; this.brake = 0; this.hand = 0; this.lean = 0; this.leanV = 0; this.dem = 0;
    this.pitch = 0; this.roll = 0; this.bodyPitch = 0; this.bodyRoll = 0; this.air = false; this.wh = 0; this.whV = 0; this.whLoop = false;
    this.slipF = 0; this.slipR = 0; this.wheelSpin = 0; this.wheelRot = 0;
    this.dS = this.dC = 0; this.vS = this.vC = 0; this.vR = 0; this.pV = 0; this.rV = 0; this.hF = this.hB = 0;   // scocca sulle molle (gt60)
    this.der = 0; this.coda = 0; this.bo = 0; this.boOn = false; this.ws = 0; this.rotR = 0; this.hs = 1; this.axT = 0; this.skF = this.skR = 0; this.pbV = this.rbV = 0; this.ayG = this.ayD = 0;   // guida nuova (gt63, js/guida.js)
    this.impact = 0; this.colpo = this.botta = 0; this.presa = 1; this.events = []; this.power = 1; this.assist = true; this.drive = DRIVE.gt63; this.reverseHold = 0; this.limiterT = 0; this.inWater = 0;
  }
  // il NOS spinge solo col gas giù, in marcia avanti, con le ruote a terra e un po' di velocità (gt58)
  get nosReady() { return !!this.S.nos && this.nosK > 0.02 && this.gear > 0 && !this.air && this.power > 0.1 && !this.inWater; }
  // cambia veicolo: prestazioni e ingombri (cerchi d'urto lungo l'asse, in base a lunghezza e larghezza)
  setSpec(spec) {
    if (this.rib) togli(this);
    this.S = spec; this.mo = molle(spec); this.rk = spec.redline / 7200; this.tq = spec.tq || 1; this.H = spec.H || 1.5;
    const L = spec.L || 4.45, W = spec.W || 1.86, rad = Math.min(1.3, W / 2 + 0.02), n = Math.max(3, Math.ceil(L / 1.7)), e = Math.max(0.4, L / 2 - rad + 0.14);
    this.circles = []; for (let i = 0; i < n; i++) this.circles.push([e - 2 * e * i / (n - 1), i === 0 || i === n - 1 ? rad - 0.01 : rad + 0.02]);
    this.reach = L / 2 + 1.4; this.pw = Math.max(1.0, (spec.a + spec.b) / 2); this.ps = Math.max(0.6, W / 2 - 0.13);
    // impennata: quanto si alza un due ruote, dalla ripresa in prima (un cinquantino poco, una sportiva tanto; la bici a forza di gambe)
    this.whK = !spec.two ? 0 : spec.pedal ? 0.7 : clamp(0.45 + 345 * (spec.tq || 1) * spec.gears[0] * spec.final * 0.88 / spec.r / spec.m / 14, 0.5, 1.1);
    this.wh = this.whV = 0; this.kM = clamp((1350 / spec.m) ** 0.38, 0.45, 1.2);   // kM: prontezza secondo il peso (gt63)
    this.boost = 0; this.reg = 0; this.nosK = spec.nos ? 1 : 0; this.nosOn = false; this.nosF = 0;   // pressione della turbina, bombola piena, spinta del NOS (0..1)
    if (this.gear !== undefined) { this.gear = 1; this.rpm = spec.idle; this.shiftT = 0; }
  }
  place(x, z, yaw, yq = 1e9) {   // yq: la quota di prima, per ritrovarsi sotto un ponte e non sopra (salvataggi, gt60)
    if (this.rib) togli(this); this.ribU = this.rA = this.atr = this.rAt = 0; this.calma();
    this.x = x; this.z = z; this.yaw = yaw; this.u = this.v = this.r = 0; this.vy = 0; this.lean = this.leanV = this.dem = 0; this.wh = this.whV = 0; this.whLoop = false;
    this.der = this.coda = this.bo = this.ws = this.axT = this.skF = this.skR = this.pbV = this.rbV = this.ayG = this.ayD = 0; this.boOn = false;
    this.y = this.w.surfaceAt(x, z, yq + 0.4); this.gear = 1; this.rpm = this.S.idle; this.inWater = 0;
    this.fly = false; this.air = false; this.bank = 0; this.ashore = 0; this.bodyRoll = 0; this.bodyPitch = 0; this.pitch = 0; this.sink = 0;
    if (this.S.boat || this.S.plane) { const g = this.w.groundAt(x, z); this.y = this.S.boat ? Math.max(0, g + this.S.draft) : g < -0.35 ? 0 : this.w.surfaceAt(x, z); }
    if (this.S.volo) placeVolo(this); else this.A = null;
    this.sosta();
  }
  // scocca ferma sulle molle alla quota di adesso (messo giù, rimesso in strada, sceso)
  get yS() { return this.y + this.dS; }   // si ricorda lo scarto, non la quota: chi sposta l'auto cambiando y la scocca se la porta dietro
  get yC() { return this.y + this.dC; }   // la stessa cosa per la camera (gt72)
  sosta() { this.dS = this.dC = this.vC = 0; this.zr = undefined; this.colpo = this.botta = 0; this.vS = this.vR = this.pV = this.rV = 0; this.hF = this.hB = 0; }
  get speed() { return Math.hypot(this.u, this.v); }
  get kmh() { const A = this.A; if (this.rib) return this.speed * 3.6; return (A && this.fly ? Math.hypot(A.V[0], A.V[1], A.V[2]) : Math.abs(this.u)) * 3.6; }
  shift(d) {
    if (this.S.volo) return;
    if (this.shiftT > 0) return;
    const ng = this.gear + d;
    if (ng < -1 || ng > this.S.gears.length) return;
    if (ng === -1 && this.u > 1.5) return;
    if (this.gear === -1 && ng === 0 && this.u < -1.5) return;
    this.pedR = false;
    this.gear = ng === 0 ? (d > 0 ? 1 : -1) : ng;
    if (this.gear === -1 && this.u > 1.5) { this.gear = 1; return; }
    this.shiftT = this.S.shiftTime; this.events.push({ t: 'shift', up: d > 0 });
  }
  shiftTo(g) {   // scalata diretta (kickdown): una sola cambiata anche saltando marce
    if (this.shiftT > 0 || g === this.gear || g < 1 || g > this.S.gears.length) return;
    const up = g > this.gear; this.gear = g; this.shiftT = this.S.shiftTime * 0.8; this.shiftCool = 0.35; this.events.push({ t: 'shift', up });
  }
  ratio(g = this.gear) { return g === -1 ? -this.S.rev * this.S.final : g === 0 ? 0 : this.S.gears[g - 1] * this.S.final; }

  // piega e curva di scooter, moto e biciclette con le guide di prima (gt51, gt50); con la nuova vanno come le auto (js/guida.js). Da tastiera il comando cresce morbido (un terzo di secondo da 0 a tutto,
  // curva un po' quadratica: un colpetto piega poco), col dito o la levetta segue la posizione. La piega va verso quella
  // chiesta come una molla smorzata (parte lenta, poi va, si ferma senza rimbalzi); l'imbardata segue la piega che c'è
  twoTurn(dt, inp, mu) {
    const S = this.S, sp = Math.abs(this.u), Lb = S.a + S.b, want = clamp(inp.steer || 0, -1, 1) * clamp(1 - this.wh * 0.9, 0.35, 1);   // in impennata si sterza poco
    const grow = Math.abs(want) > Math.abs(this.dem) && Math.sign(want) === Math.sign(this.dem || want);
    const dRate = inp.analog ? 10 : grow ? 3.2 : 5;
    this.dem += clamp(want - this.dem, -dRate * dt, dRate * dt);
    const c = Math.sign(this.dem) * Math.abs(this.dem) ** (inp.analog ? 1.15 : 1.3);
    const aMax = Math.min(mu * G * 0.95, G * Math.tan(S.lean || 0.8)), room = clamp((sp - 1.5) / 6, 0, 1);
    const leanMax = Math.atan(aMax / G), leanT = -c * leanMax * (0.35 + 0.65 * room);   // positiva = a sinistra
    const w = S.leanW || 8.5; this.leanV += ((leanT - this.lean) * w * w - this.leanV * 2 * w) * dt; this.lean += this.leanV * dt;
    const rLean = G * Math.tan(this.lean) / Math.max(2, sp) * Math.sign(this.u || 1);
    const bar = -c * clamp(0.5 - sp * 0.02, 0.2, 0.5), rBar = this.u * Math.tan(bar) / Lb;   // manubrio, a passo d'uomo
    const k = clamp((sp - 2) / 4, 0, 1), rT = rLean * k + rBar * (1 - k);
    this.r += (rT - this.r) * Math.min(1, dt * 14);
    this.v *= 1 - Math.min(1, dt * 9);   // una moto non scivola di lato
    this.steer = sp > 0.5 ? clamp(Math.atan(Lb * this.r / Math.max(1, this.u)), -0.5, 0.5) : bar;   // la ruota davanti, solo da vedere
  }
  // impennata (gt49): tirandosi indietro (inp.wh) col gas la ruota davanti si alza; più gas, più in alto. È una molla poco smorzata
  // con un po' di scossoni della strada: oscilla e va tenuta col gas. Oltre i 50° circa il peso passa dietro la ruota e la moto
  // tende a ribaltarsi (oltre i 70° si cade all'indietro: whLoop). Lasciando il gas o frenando la ruota torna giù
  wheelie(dt, inp, thr, brk) {
    const sp = this.u, pull = inp.wh && sp > 1.2 && this.gear > 0;
    let tgt = pull ? (0.1 + 0.62 * thr) * this.whK : 0;
    if (pull && sp > 22) tgt *= clamp(1 - (sp - 22) / 30, 0.4, 1);   // forte, l'aria la tiene giù
    let acc = 30 * (tgt - this.wh) - 5 * this.whV;
    if (this.wh > 0.85) acc += 14 * (this.wh - 0.85);
    if (!pull && brk > 0.1) acc -= 12 * brk;
    if (this.wh > 0.05) acc += (Math.random() - 0.5) * 18;
    this.whV += acc * dt; this.wh += this.whV * dt;
    if (this.wh <= 0) { if (this.whV < -2.2) this.events.push({ t: 'whland', v: -this.whV }); this.wh = 0; this.whV = Math.max(0, this.whV); }
    if (this.wh > 1.22) { this.whLoop = true; this.events.push({ t: 'loop' }); this.wh = 0; this.whV = 0; }
  }
  // input: thr 0..1, brk 0..1, steer -1..1 (destra positiva), hand 0/1
  update(dt, inp) {
    const P = this.prev || (this.prev = {}); P.x = this.x; P.z = this.z; P.yaw = this.yaw;   // posa di prima (per gli urti tra veicoli)
    if (this.rib) return this.ruzzola(dt, inp);
    if (this.colpo > 0) this.colpo = Math.max(0, this.colpo - 25 * dt);   // vale anche per barche e aerei
    // (gt93) ferma del tutto da mezzo secondo e senza comandi: 30 passi al secondo invece di 120 (su un telefono caldo erano 5 ms a fotogramma per stare lì)
    const quieta = !this.air && !this.S.volo && !this.S.boat && this.speed < 0.02 && !(inp.thr > 0.02) && !(inp.brk > 0.02) && Math.abs(inp.steer || 0) < 0.02 && Math.abs(this.steer) < 0.01 && Math.abs(this.vS || 0) + Math.abs(this.pV || 0) + Math.abs(this.rV || 0) < 0.02;
    this.quT = quieta ? (this.quT || 0) + dt : 0; const n = Math.max(1, Math.ceil(dt * (this.quT > 0.5 ? 30 : 120))); const h = dt / n;
    for (let i = 0; i < n; i++) { this.step(h, inp); if (this.rib) return; }
    if (this.speed > 5 || this.ribU || this.atr) this.cause(dt); else this.calma();
  }
  calma() { this.rAm = this.rAv = this.rAd = 0; this.rH = undefined; }
  // (gt72, js/ribalta.js) c'è un motivo per ribaltarsi? Solo guardando quello che il passo ha già misurato: la guida non cambia
  cause(dt) {
    const S = this.S; if (S.two || S.volo || S.boat || S.plane) { this.ribU = this.atr = 0; return; }
    const w = this.w, dh = (this.hSx || 0) - (this.hDx || 0), a = Math.atan2(dh, 2 * this.ps), va = this.speed, vy = this.atr || 0; this.atr = 0;   // a > 0: il fianco sinistro sta più in alto
    if (this.ribU && guarda(this, dt, w, 0, 0)) return;
    if (vy > 0) { if (!atterra(this, vy, this.v, a + this.roll)) { this.rA = a; this.calma(); this.rAt = 1; } return; }   // appena atterrati le molle sono ancora giù: per un secondo il terreno storto non conta
    if (this.air) { this.rA = -this.roll; this.calma(); return; }
    const alto = Math.max(this.hSx, this.hDx), da = alto - (this.rH ?? alto) > dt ? clamp((a - (this.rA || 0)) / dt, -6, 6) : 0; this.rH = alto; this.rA = a;   // conta il fianco che sale, non l'altro che finisce nel vuoto
    // un'alzata vera, non un dente: la scocca sta sulle molle, un gradino o uno spicchio di scarpata sotto le ruote di un lato lo mangiano loro. Alla scocca il giro
    // arriva con calma (due passa-basso a 10 rad/s) e solo se si inclina sempre di più per almeno 3 m di strada, come su una rampa
    const k = Math.min(1, dt * 10); this.rAm += (da - this.rAm) * k; this.rAv += (this.rAm - this.rAv) * k; this.rAd = da * a > 0 && Math.abs(da) > 0.5 ? this.rAd + va * dt : 0;
    if (this.rAt > 0) this.rAt -= dt; else if (this.rAd > 3 && alzata(this, a, this.rAv, va)) return;
    const l = Math.abs(this.v); if (l < 7) return; const gr = this.hSx + this.hDx - 2 * this.y, su = (this.v > 0 ? this.hSx : this.hDx) - this.y;
    if (gr > 0.07 && su > 0.07) inciampo(this, this.v, this.u, su, false); else if (RIB.molle && RIB.molle(this.x, this.z, this.y)) inciampo(this, this.v, this.u, 0, true);
  }
  // il suolo sparisce sotto: in corsa e di fronte (la fine di una rampa, un dosso) si vola come sempre; si cade di peso solo se si va piano o se
  // il bordo si prende di sbieco, con le ruote di un lato già nel vuoto
  orlo(w, giu) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), v = Math.max(1, this.speed), l = this.v / v, a = Math.sign(this.u || 1) * 0.65; if (Math.abs(this.u) <= 12 || Math.abs(l) > 0.5) return true;
    const x = this.x - s * a, z = this.z - c * a, q = this.ps + 0.12, H = (k) => w.surfaceAt(x + c * k, z - s * k, this.y, SU); return H(q) < this.y - 0.9 || H(-q) < this.y - 0.9;
  }
  // mentre si ribalta la muove il suo corpo rigido; il motore gira a vuoto e le ruote anche
  ruzzola(dt, inp) {
    const S = this.S, R = this.rib, g = this.power > 0.05 ? inp.thr : 0; R.st = clamp(inp.steer || 0, -1, 1); R.gas = R.t < 0.6 ? 0 : g > 0.1 ? g : inp.brk > 0.1 && Math.hypot(R.v[0], R.v[2]) < 3 ? -inp.brk : 0; this.throttle = g; this.brake = inp.brk; this.shiftT = 0;
    const rt = S.idle + (S.redline * 0.9 - S.idle) * g; this.rpm += (rt - this.rpm) * Math.min(1, dt * 5); if (this.gear < 1) this.gear = 1;
    this.girV = (this.girV ?? this.u / S.r) + ((g * 55 - (this.girV || 0)) * Math.min(1, dt * (g ? 1.6 : 0.5))); this.wheelRot += this.girV * dt; this.wheelSpin = 0; this.steer += (-R.st * 0.5 - this.steer) * Math.min(1, dt * 8);
    this.slipF = this.slipR = this.skF = this.skR = 0; this.lastAx = 0; this.hand = 0; const r = passo(R, this.w, dt); this.dS = this.rib ? 0 : this.dS;
    if (r === 2) { this.girV = undefined; this.ribU = this.rA = this.atr = 0; this.calma(); this.rAt = 1; this.events.push({ t: 'ruote' }); } else this.inWater = R.acqua > 0.3 ? Math.min(3, this.inWater + dt) : 0;
  }
  // sospensioni (gt60): car.y resta la quota della strada sotto l'auto (la fisica della guida, i salti e gli urti sono quelli di
  // prima), la scocca (yS) ci sta sopra su molle smorzate e la camera segue la scocca. La strada che sentono le molle è la media
  // delle quattro ruote; la sua velocità verticale entra già filtrata, così una salita costante non lascia indietro la scocca e
  // il cambio di pendenza fra due triangoli del terreno non arriva più come una botta. In aria la scocca va con l'auto
  molla(dt, y0, z, pitch, roll) {
    const M = this.mo, yS = y0 + this.dS, e = y0 + this.dC - this.y; if (e > 0.6 || e < -0.6 || e !== e) { this.sosta(); return; }   // decide la molla media, uguale per tutte: sosta() tocca anche gomme e urti
    const zr = this.air ? this.y : this.y + clamp(z, -0.1, 0.1), v0 = this.zr === undefined || Math.abs(zr - this.zr) > 0.6 ? 0 : clamp((zr - this.zr) / dt, -12, 12); this.zr = zr;
    this.vR += (v0 - this.vR) * Math.min(1, dt * (this.air ? 60 : 22));
    // (gt72) la scocca sta sulle molle del suo mezzo (js/molle.js); la camera su quelle medie di sempre, così un'auto rigida non la fa tremare
    if (M) { this.dC = this.salto(dt, y0 + this.dC, zr, 90, 15, 0.14, 'vC'); this.dS = this.salto(dt, yS, zr, M.v, M.c, M.corsa, 'vS'); } else this.dC = this.dS = this.salto(dt, yS, zr, 90, 15, 0.14, 'vS');
    if (this.air && !this.volava) { this.pV = clamp(this.pV, -0.3, 0.3); this.rV = clamp(this.rV, -0.3, 0.3); } this.volava = this.air;   // al ciglio di una rampa il muso ha già il vuoto sotto: staccando non si porta dietro quella frustata (l'auto si tuffava di 60 gradi)
    const w = this.air ? 1.6 : 15; this.pV += ((pitch - this.pitch) * w * w - 2 * w * this.pV) * dt; this.pitch += this.pV * dt; this.rV += ((roll - this.roll) * w * w - 2 * w * this.rV) * dt; this.roll += this.rV * dt;
  }
  // una molla con ammortizzatore, da yS verso la strada zr; q: dove sta la sua velocità. Restituisce lo scarto dalla strada, entro la corsa C
  salto(dt, yS, zr, k, c, C, q) {
    let v = this[q]; v += (k * (zr - yS) + c * (this.vR - v)) * dt; let d = yS + v * dt - this.y;
    if (d > C) { d = C; if (v > this.vR) v = this.vR; } else if (d < -C) { d = -C; if (v < this.vR) v = this.vR; }   // fine corsa
    this[q] = v; return d;
  }
  step(dt, inp) {
    if (this.S.volo) return stepVolo(this, dt, inp);   // aerei, elicotteri e idrovolante: js/volo.js (gt59)
    if (this.S.boat) return this.stepBoat(dt, inp);
    const S = this.S, w = this.w;
    this.hand = inp.hand ? 1 : 0;   // freno a mano (prima l'ingresso non arrivava mai all'auto)
    let thr = inp.thr, brk = inp.brk;
    const nu = !!this.drive.nuova, D = S.two ? DRIVE.gt50 : this.drive;   // nu: guida nuova (gt63), anche in sella. D: la coppia del motore, sui due ruote sempre quella
    if (S.two && inp.wh && thr > 0.2 && !(nu && sgommaMoto(this, brk))) brk = 0;   // gas e freno insieme su un due ruote: non frena, ci si tira indietro per impennare
    // --- logica arcade di retromarcia: freno da fermo = retro, gas da fermo = prima
    // (gt100) anche col cambio manuale. pedR: in retro ci si è entrati col freno, e allora i pedali sono scambiati; scelta a mano (Q) la retro va col gas come sempre
    const pedR = this.auto || this.pedR;
    {
      if ((this.gear > 0 || !pedR) && brk > 0.5 && thr < 0.1 && (this.gear > 0 ? this.u : Math.abs(this.u)) < 0.6) { this.reverseHold += dt; if (this.reverseHold > 0.25) { const g = this.gear; this.gear = -1; this.pedR = true; this.reverseHold = 0; if (g > 0) this.events.push({ t: 'shift', up: false }); } }
      else if (this.gear === -1 && pedR && thr > 0.3 && this.u > -0.6) { this.gear = 1; this.events.push({ t: 'shift', up: true }); }
      else this.reverseHold = 0;
    }
    if (this.gear === -1 && (this.auto || this.pedR)) { const t = thr; thr = brk; brk = t; }   // in retro: freno = gas
    if (nu) { sgommata(this, dt, inp, thr, brk); sterza(this, dt, inp); }
    // --- sterzo sensibile alla velocità
    const sp = Math.abs(this.u);
    let maxSteer = clamp(0.58 - sp * 0.0105, 0.1, 0.58);
    if (S.drift) maxSteer = clamp(0.58 + 0.2 * S.drift - sp * 0.0095, 0.1 + 0.1 * S.drift, 0.8);   // kit da derapata: più angolo, per controsterzare
    let target = -inp.steer * maxSteer;   // angolo positivo = sinistra (convenzione: v e r positivi a sinistra)
    let rate = (Math.abs(target) > Math.abs(this.steer) ? 2.6 : 4.5) * (inp.analog ? 3 : 1);
    if (S.steerK) rate *= S.steerK;
    if (S.two) { target = this.steer; rate = 0; }   // in sella lo sterzo lo decide la piega (più sotto, twoTurn)
    if (!nu) this.steer += clamp(target - this.steer, -rate * dt, rate * dt);
    // --- motore e trasmissione
    if (this.shiftT > 0) { this.shiftT -= dt; }
    const ratio = this.ratio();
    const wheelW = (nu ? this.u + this.ws : this.u) / S.r;   // rad/s ruote
    let engW = Math.abs(wheelW * ratio) * 60 / (2 * Math.PI);
    // frizione in partenza: il motore sale di giri anche da fermo
    const rk = this.rk, launch = S.idle + thr * (3200 + (S.launch || 0)) * rk;
    if (!S.ev && this.gear !== 0 && engW < launch && thr > 0.05) { this.clutch = clamp(engW / launch, 0.25, 1); engW = Math.max(engW, launch * (1 - this.clutch) + engW * this.clutch); }
    else this.clutch = 1;
    engW = Math.max(S.idle, engW);
    if (!S.ev && (this.gear === 0 || this.shiftT > 0)) engW = this.rpm + ((S.idle + thr * 6000 * rk) - this.rpm) * Math.min(1, dt * 6);
    this.rpm += (engW - this.rpm) * Math.min(1, dt * 25);
    let limiter = false;
    if (this.rpm > S.redline) { limiter = true; this.limiterT += dt; } else this.limiterT = 0;
    let Te = S.ev ? (D.ped === 1 ? thr : Math.pow(thr, D.ped)) * evT(S, this.rpm) * this.power : (D.ped === 1 ? thr : Math.pow(thr, D.ped)) * torque(this.rpm / rk, D.lo) * this.tq * this.power * (1 + D.conv * (1 - this.clutch) / 0.75);
    if (S.tilt) Te *= 1 + S.tilt * (this.rpm / S.redline - 0.5);
    if (S.turbo) {   // turbina: sotto un certo regime non soffia; sale col gas giù col suo ritardo, crolla quando si alza il piede o si cambia
      const T = S.turbo, x = clamp((this.rpm / S.redline - T.on + 0.16) / 0.32, 0, 1), want = this.gear === 0 || this.shiftT > 0 ? 0.35 : thr * x * x * (3 - 2 * x);
      if (thr < 0.2 && this.boost > 0.45 && !this.bov) { this.bov = true; this.events.push({ t: 'bov', k: this.boost }); } else if (thr > 0.4) this.bov = false;
      this.boost += (want - this.boost) * Math.min(1, dt / (want > this.boost ? T.lag * (1.2 - 0.5 * x) : 0.12));
      Te *= 1 - T.lo + (T.lo + T.k) * this.boost;
    }
    if (S.vlim) Te *= clamp((S.vlim - this.u) / (S.ev ? 1 : 4), 0, 1);
    if (limiter && (Math.floor(this.limiterT * 28) % 2 === 0)) Te = 0;
    if (this.rpm > S.limiter) Te = 0;
    if (this.gear === -1 && this.u < -7.5 && Te > 0) Te = 0;   // retromarcia limitata a ~27 km/h
    Te -= (1 - thr) * (12 + this.rpm / rk * 0.0075) * (S.eb ?? Math.max(0.45, this.tq));       // freno motore (sui due ruote in proporzione alla coppia)
    if (S.ev) this.pot = Te * this.rpm * Math.PI / 30000;   // kW che il motore dà, o si riprende (strumenti)
    let Fdrive = 0;
    if (!nu && this.assist && Math.abs(this.u) > 1) { const beta = Math.abs(Math.atan2(this.v, Math.abs(this.u))); Te *= S.drift ? clamp(1 - (beta - 0.12 - 0.5 * S.drift) * 4, 0.25, 1) : clamp(1 - (beta - 0.12) * 4, 0.25, 1); }
    if (this.gear !== 0 && this.shiftT <= 0) Fdrive = Te * Math.abs(ratio) * 0.88 / S.r * Math.sign(ratio) * (this.u * Math.sign(ratio) < -0.5 && thr < 0.05 ? 0 : 1);
    // a pedale alzato il freno motore si oppone solo al moto: da fermo non spinge mai l'auto (prima la faceva arretrare)
    if (thr < 0.05) Fdrive = -Math.sign(this.u) * Math.abs(Fdrive) * Math.min(1, Math.abs(this.u) / 2);
    if (S.pedal) {   // bicicletta: niente motore. Chi pedala dà una potenza quasi costante (spinta = potenza / velocità, con un
      // massimo da fermi); a pedali fermi si va per inerzia; indietro si spinge la bici a mano, piano
      Fdrive = this.gear === -1 ? -thr * (this.u > -1.4 ? 170 : 0) : thr * Math.min(S.fmax, S.watt / Math.max(0.5, this.u));
      this.rpm = 0;
    }
    if (S.ev) this.reg = Fdrive * this.u < 0 && !this.air ? Math.abs(Fdrive) / S.m / G : 0;   // recupero, in g: stop accesi, ronzio, spunto che si ricarica
    // --- NOS (gt58): spinta che cresce in un terzo di secondo e si aggiunge a quella del motore; senza premerlo la bombola si
    // ricarica guidando. In derapata spinge meno, vicino alla velocità limite si spegne: è uno scatto, non un razzo
    let Fnos = 0;
    if (S.nos) {
      const N = S.nos, fermo = brk > 0.5 || (this.hand && Math.abs(this.u) < 3);   // coi freni tirati la bombola si svuoterebbe per niente
      const go = !!inp.nos && thr > 0.3 && !fermo && this.nosReady && (this.nosOn || this.nosK > 0.08);
      this.nosOn = go; this.nosF += clamp((go ? 1 : 0) - this.nosF, -dt * 6, dt * 3);
      if (go) this.nosK = Math.max(0, this.nosK - dt / N.cap); else if (!inp.nos && Math.abs(this.u) > 2) this.nosK = Math.min(1, this.nosK + dt / N.rec * (N.ev ? 1 + 12 * Math.min(0.25, this.reg) + (brk > 0.1 ? 2 : 0) : 1));
      if (this.nosF > 0 && this.u > -0.5 && !this.air) Fnos = S.m * N.push * this.nosF * Math.min(1, thr) * this.power * clamp(1.15 - this.slipR * 1.5, 0.35, 1) * clamp(26 / Math.max(1, this.u), 0.5, 1) * (0.55 + 0.45 * clamp(this.u / 10, 0, 1)) * clamp(((S.vlim || 95) - this.u) / 6, 0, 1) * clamp((S.limiter * 1.12 - this.rpm) / (S.limiter * 0.1), 0, 1);
    }
    // --- cambio automatico
    if (nu && this.bo > 0.02) { if (this.auto && this.gear > 1) this.shiftTo(1); }   // sgommando resta in prima
    else if (this.auto && this.gear > 0 && this.shiftT <= 0) {
      // cambio sportivo: col gas giù cerca subito la marcia che tiene il motore in coppia (kickdown anche di più marce),
      // allunga le marce quanto più premi, scala in frenata per avere freno motore e ripresa pronta
      const N = S.gears.length, rpmAt = (g) => Math.abs(wheelW * this.ratio(g)) * 60 / (2 * Math.PI);
      this.shiftCool = Math.max(0, (this.shiftCool || 0) - dt);
      if (thr > 0.12) {
        const minR = (1500 + 3300 * thr) * rk, up = (4300 + 2500 * thr) * rk, top = 6700 * rk;
        let best = 0;
        for (let g = 1; g <= N; g++) { const r = rpmAt(g); if (r <= top && r >= minR) best = g; }
        if (!best) { best = N; for (let g = 1; g <= N; g++) if (rpmAt(g) <= top) { best = g; break; } }   // nessuna in coppia: la più bassa sotto il limitatore
        if (best < this.gear && this.rpm < minR) this.shiftTo(best);
        else if (this.rpm > up && this.gear < N && (this.shiftCool <= 0 || this.rpm > 7000 * rk)) this.shift(1);
      } else if (this.gear > 1) {
        const lim = (brk > 0.15 ? 2700 : 1700) * rk;   // in frenata scala prima (punta-tacco), in rilascio lascia scorrere
        if (this.rpm < lim && rpmAt(this.gear - 1) < 5600 * rk) this.shift(-1);
      }
    }
    // --- pendenza e contatto col suolo (4 ruote)
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx;   // avanti, destra
    const yRef = this.y;
    const pw = this.pw, ps = this.ps;
    const hF = w.surfaceAt(this.x + fx * pw, this.z + fz * pw, yRef, SU), hB = w.surfaceAt(this.x - fx * pw, this.z - fz * pw, yRef, SU);
    const hR = w.surfaceAt(this.x + rx * ps, this.z + rz * ps, yRef, SU), hL = w.surfaceAt(this.x - rx * ps, this.z - rz * ps, yRef, SU);
    const ground = (hF + hB + hR + hL) / 4;
    const pitch = Math.atan2(hF - hB, pw * 2), roll = Math.atan2(hR - hL, ps * 2);
    // (gt63) su una scarpata oltre i 32 gradi le gomme mollano e si scivola giù (oltre i 42 del tutto): né di muso né di fianco ci si arrampica
    const gL = this.air ? 0 : minmod(hF - yRef, yRef - hB) / pw, gS = this.air ? 0 : minmod(hR - yRef, yRef - hL) / ps, sciv = scivolo(Math.hypot(gL, gS));
    this.presa = 1 - 0.85 * sciv; this.spinge = sp > 9 ? 0 : this.boOn ? 0.4 * this.kM : this.gear > 0 && thr > 0.3 ? 1 : this.gear === -1 && inp.brk > 0.3 ? -1 : 0;
    if (nu) { forze(this, dt, inp, thr, brk, Fdrive, Fnos, pitch); if (S.two) { piega(this, dt); if (!this.air) impenna(this, dt, inp, thr, brk); } } else {
    // --- carichi e forze pneumatici
    const L = S.a + S.b;
    const ax = this.lastAx || 0;
    const onGround = !this.air;
    let Fzf = S.m * G * S.b / L - S.m * ax * S.h / L, Fzr = S.m * G * S.a / L + S.m * ax * S.h / L;
    Fzf = Math.max(Fzf, 800); Fzr = Math.max(Fzr, 800);
    const aero = S.down ? S.down * this.u * this.u : 0; if (aero) { Fzf += aero * 0.42; Fzr += aero * 0.58; }
    if (!onGround) { Fzf = Fzr = 0; }
    const u = this.u, v = this.v, r = this.r;
    let Fyf = 0, Fyr = 0;
    const mu = S.mu * (this.inWater ? 0.3 : 1) * this.presa, fF = S.awd || 0;
    if (Math.abs(u) > 1.0) {
      const af = Math.atan2(v + S.a * r, Math.abs(u)) - this.steer * Math.sign(u);
      const ar = Math.atan2(v - S.b * r, Math.abs(u));
      const tire = (alpha, Fz, grip) => -grip * Fz * Math.sin(1.2 * Math.atan(S.B * alpha));   // curva morbida: oltre il limite scivola senza crollare
      const handGrip = this.hand ? 0.42 : 1;
      // aderenza posteriore ridotta se c'è pattinamento (cerchio di aderenza)
      const FxR = fF ? Fdrive * (1 - fF) : Fdrive;   // con la trazione integrale una parte della spinta (e della fatica) va davanti
      const lim = mu * Fzr; const used = Math.min(this.assist ? 0.4 : D.naUsed, Math.abs(FxR) / (lim + 1)) * (S.used || 1);
      // kit da derapata: col gas giù, quando il retro è già partito, le gomme lasciano scorrere e il traverso si tiene
      let gD = 1; if (S.drift) { const b = Math.abs(Math.atan2(v, Math.abs(u))); this.dk = this.hand || u < 4 ? 0 : S.drift * clamp((b - 0.12) / 0.16, 0, 1) * clamp((thr - 0.15) * 2.5, 0, 1); gD = 1 - 0.6 * this.dk; }
      const usedF = fF ? Math.min(0.35, Math.abs(Fdrive) * fF / (mu * Fzf + 1)) : 0;
      Fyf = tire(af, Fzf, mu * gD * (S.gF || 1) * (fF ? Math.sqrt(1 - usedF * usedF) : 1));
      Fyr = tire(ar, Fzr, mu * 1.08 * gD * (S.gR || 1) * handGrip * Math.sqrt(1 - used * used));
      this.slipF = Math.abs(af); this.slipR = Math.abs(ar);
    } else { this.slipF = this.slipR = 0; }
    // forza di trazione limitata dall'aderenza (controllo trazione se assistenze attive)
    let tractionLim = mu * Fzr * (this.assist ? 0.98 : D.naTrac);
    if (fF) tractionLim = Math.min(tractionLim / (1 - fF), mu * (Fzf + Fzr) * 0.8);
    if (S.trac) tractionLim *= S.trac;
    let Fx = clamp(Fdrive, -tractionLim * 1.2, tractionLim);
    this.wheelSpin = Math.max(0, (Math.abs(Fdrive) - tractionLim) / (tractionLim + 1));
    if (this.assist) this.wheelSpin = Math.min(this.wheelSpin, 0.12);
    if (Fnos) Fx += Fnos;
    if (this.inWater) Fx *= fF ? 0.45 : 0.25;
    // freni
    let Fb = 0;
    if (brk > 0) Fb += brk * S.brake;
    if (this.hand) Fb += S.hand;
    const brakeLim = mu * (Fzf + Fzr) * (S.brkK || 1.0);
    // hold: senza pedali, sotto il passo d'uomo l'auto si ferma e resta ferma anche in salita o in discesa
    if (onGround && inp.thr < 0.05 && inp.brk < 0.05 && Math.abs(u) < 1.6) Fb = Math.max(Fb, S.m * G * 0.42 + 1800);
    Fb = Math.min(Fb, brakeLim);
    const brakeDir = Math.abs(u) > 0.05 ? -Math.sign(u) : 0;
    // resistenze
    const Fres = -S.drag * u * Math.abs(u) - S.roll * Math.sign(u) * Math.min(1, Math.abs(u)) - (this.inWater ? 1800 * u : 0);
    const Fgrav = -S.m * G * Math.sin(pitch);
    // equazioni del moto (sistema solidale all'auto)
    let du = (Fx + Fres + Fgrav + (onGround ? Fb * brakeDir : 0) - Fyf * Math.sin(this.steer)) / S.m + v * r;
    if (Math.abs(u) < 0.3 && brakeDir === 0 && Math.abs(Fx + Fgrav) < Fb) du = -u / dt;   // fermo coi freni
    this.lastAx = du - v * r;
    if (S.two && onGround) {
      // in sella (gt47b): modello arcade delle moto. Il comando chiede una piega, la piega fa la curva (curva coordinata:
      // r = g·tan(piega)/v, entro la presa delle gomme), da quasi fermi si gira col manubrio. Gas e freno non c'entrano
      // con lo sterzo (prima, accelerando, il carico passava dietro e la gomma davanti non teneva più)
      this.u += du * dt; this.twoTurn(dt, inp, mu); this.wheelie(dt, inp, thr, brk);
    } else if (this.botta > 0 && onGround) {
      // subito dopo un urto forte (gt63): corpo che striscia. Di traverso l'attrito pieno delle gomme, l'imbardata si consuma, lo sterzo torna
      // a contare appena l'auto si è fermata di girare e di scivolare
      this.botta = Math.abs(v) < 0.9 && Math.abs(r) < 0.6 ? 0 : this.botta - dt; const vs = v - u * r * dt;
      this.u += du * dt; this.v = vs - Math.sign(vs) * Math.min(Math.abs(vs), mu * 0.75 * G * dt); this.r = r - Math.sign(r) * Math.min(Math.abs(r), 3.2 * dt) - r * 0.9 * dt;
    } else if (Math.abs(u) > 1.0 && onGround) {
      const dv = (Fyf * Math.cos(this.steer) + Fyr) / S.m - u * r;
      let dr = (S.a * Fyf * Math.cos(this.steer) - S.b * Fyr) / S.Iz;
      const kD = S.drift ? this.dk : 0;
      if (kD) {   // in traverso l'angolo resta dov'è: lo si apre sterzando verso l'interno, lo si chiude controsterzando; oltre i 40° circa si ferma
        const b = Math.atan2(v, Math.abs(u)), rT = (Fyf * Math.cos(this.steer) + Fyr) / (S.m * u) + clamp(this.steer, -0.45, 0.45) * 2.2 + b * 0.5 + Math.sign(b) * Math.max(0, Math.abs(b) - 0.62) * 5;
        dr = dr * (1 - kD) + (rT - r) * 7 * kD;
      }
      if (this.assist && !this.hand && kD < 0.05) {   // controllo stabilità: riporta l'imbardata verso quella "di traiettoria"
        let rMax = mu * G / Math.max(3, Math.abs(u));
        if (aero) rMax *= 1 + aero / (S.m * G);
        if (S.drift) rMax *= 1 + 0.35 * S.drift;   // gli aiuti lasciano andare un po' il retro
        const rT = clamp(u * Math.tan(this.steer) / L, -rMax, rMax);
        if (Math.abs(r) > Math.abs(rT) || Math.sign(r) !== Math.sign(rT)) dr += (rT - r) * 5.5;
      } else if (D.naYaw && !this.hand && kD < 0.05) {   // senza aiuti: lascia derapare, frena solo l'imbardata che va oltre di molto la traiettoria
        const rMax = mu * G / Math.max(3, Math.abs(u)) * 1.2, rT = clamp(u * Math.tan(this.steer) / L, -rMax, rMax);
        const ex = Math.sign(r) === Math.sign(rT) ? Math.abs(r) - Math.abs(rT) - 0.2 : Math.abs(r) - 0.2;
        if (ex > 0) dr -= Math.sign(r) * ex * D.naYaw * 4;
      }
      this.u += du * dt; this.v += dv * dt; this.r += dr * dt;
      this.v *= 1 - Math.min(1, dt * (this.assist && !this.hand ? 1.6 : this.hand ? 0.6 : D.naDamp));
    } else {
      // bassa velocità: modello cinematico
      this.u += du * dt;
      const rk = this.u * Math.tan(this.steer) / L;
      this.r += (rk - this.r) * Math.min(1, dt * 12);
      this.v += (D.kin * S.b * this.r - this.v) * Math.min(1, dt * 8);   // il baricentro gira attorno all'asse posteriore: niente deriva davanti
      if (!onGround) { this.r *= 1 - dt * 0.5; }
    }
    if (brakeDir !== 0 && Math.sign(this.u) !== Math.sign(u) && Math.abs(Fx) < Fb) this.u = 0;
    }
    if (sciv > 0) this.v += G * Math.sin(Math.atan(gS)) * sciv * dt;   // giù verso il lato basso
    // integrazione posizione
    const vx = fx * this.u + fz * this.v, vz = fz * this.u - fx * this.v;   // sinistra = (fz, -fx)
    const px0 = this.x, pz0 = this.z;
    this.x += vx * dt; this.z += vz * dt; this.yaw += this.r * dt;
    this.pareti(dt);
    // verticale: segue il terreno, può staccarsi sui dossi
    const gnew = w.surfaceAt(this.x, this.z, this.y, SU);
    if (this.air) {
      this.vy -= G * dt; this.y += this.vy * dt;
      if (this.y <= gnew) { if (this.vy < -4) { this.atr = -this.vy; this.events.push({ t: 'land', v: -this.vy * (S.landK || 1) }); } this.y = gnew; this.vy = 0; this.air = false; }
    } else if (gnew > this.y + 2.5 && (this.wallT = (this.wallT || 0) + dt) < 1.5) {
      // gradino enorme (il monte sopra una galleria, una scarpata): è un muro, non si viene sbalzati in cima.
      // Se dopo 1.5 s si è ancora "sotto" si torna sul posto più vicino alla propria quota (gt63: stretti fra una parete e un muro si
      // finiva di colpo in cima); se non c'è (riquadro caricato in ritardo) si sale lo stesso per non restare incastrati
      this.x = px0; this.z = pz0; this.u *= -0.15; this.v = 0; this.r *= 0.5;
      if (this.wallT + dt >= 1.5) for (let q = 0.5, k = 0; q < 5; q += 0.5) for (k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = px0 + Math.sin(a) * q, z = pz0 + Math.cos(a) * q; if (Math.abs(w.surfaceAt(x, z, this.y, SU) - this.y) < 0.8) { this.x = x; this.z = z; this.wallT = 0; q = 9; break; } }
    } else {
      if (gnew <= this.y + 2.5) this.wallT = 0;
      if (gnew < this.y - 1.1 && !S.two && this.orlo(w, gnew) && ciglio(this, this.y - gnew, (hF - hB) / 3, (hR - hL) / 3)) return;   // (gt72) il ciglio di un muro o di una scarpata: prima si finiva in fondo di colpo
      const want = gnew; const vyTerrain = (want - this.y) / dt, V = Math.hypot(vx, vz);
      if (want < this.y - 0.25 && this.vy > vyTerrain + 2.5 && Math.abs(this.u) > 12) { this.air = true; }
      // (gt63) quanto si stacca lo decide la salita vera, mai più di quella di una rampa (20 gradi) e di 10 m/s (17 dai salti veri), e sempre meno se è una
      // scarpata: lì il muso picchia e si perde strada. Un gradino (il bordo di un solaio, il fianco di una rampa) alza le ruote ma non
      // dà slancio. Prima qui arrivavano 30 m/s: 46 m di volo
      else {
        const s = this.sale = Math.max(0, (this.sale || 0) + (clamp(vyTerrain / Math.max(V, 1), -1, 1.3) - (this.sale || 0)) * Math.min(1, V * dt / 0.6));   // salita su mezzo metro di strada: un piede di rampa o un cordolo non contano
        if (vyTerrain < V * 0.95 + 4) {
          if (s > 0.4 && V > 5) { const ds = Math.min(s, 0.9) - Math.max(0.4, this.salita || 0); if (ds > 0) { this.u *= 1 - 0.7 * ds; this.v *= 1 - 0.7 * ds; if (ds * V > 4) this.events.push({ t: 'land', v: Math.min(8, ds * V * 0.5) }); } }
          this.salita = Math.max(s, (this.salita || 0) - 3 * dt); this.vy = clamp(vyTerrain, -30, Math.min(this.par.spec ? 17 : 10, 0.36 * V + 0.3) * (1 - 1.4 * clamp(s - 0.4, 0, 0.5)));
        } else this.vy = Math.min(this.vy, 0.36 * V);
        this.y = want;
      }
    }
    this.hSx = hL; this.hDx = hR; this.hF = hF - this.y; this.hB = hB - this.y; this.molla(dt, yRef, ground - yRef, pitch, roll);
    if (nu) assetto(this, dt, thr); else {
    // inclinazione della carrozzeria (beccheggio in frenata, rollio in curva)
    const lat = -this.u * this.r;   // >0 curva a destra
    const M = this.mo, kB = S.rollK || 1, kP = M ? Math.min(0.93, M.kp) : kB, kR = M ? Math.min(0.93, M.kr) : kB, s = 6 * (M ? M.w : 1);   // molle e barre più rigide: la scocca si muove meno (gt72: secondo il mezzo, js/molle.js)
    this.bodyPitch += (clamp(-(this.lastAx || 0) * 0.006, -0.06, 0.06) * kP - this.bodyPitch) * Math.min(1, dt * s);
    this.bodyRoll += (clamp(lat * 0.006, -0.07, 0.07) * kR - this.bodyRoll) * Math.min(1, dt * s);
    this.wheelRot += this.u / S.r * dt * (this.hand && Math.abs(this.u) > 2 ? 0.2 : 1) + (this.wheelSpin > 0.2 ? thr * 40 * dt : 0);
    }
    // acqua
    this.inWater = gnew < -0.7 - (S.wade || 0) ? Math.min(3, this.inWater + dt) : 0;
    this.collide();
  }

  // ---------- barche (gt50). Spinta del motore (gas avanti, freno indietro), resistenza tarata sulla velocità massima con la
  // "gobba" prima della planata, timone che gira tanto più quanto si va (e un po' col gas anche da fermi), scivolata laterale
  // in curva. Galleggia sulle onde (quota, beccheggio e rollio), alza la prua in planata, s'inclina in curva (dentro le barche
  // che planano e la moto d'acqua, fuori le barche da dislocamento). Bassi fondali (gt54): finché c'è un filo d'acqua si va
  // come al largo (lo scafo si appoggia e scivola sul fondo); fuori dall'acqua si striscia piano sulla sabbia, avanti,
  // indietro e girando, uguale per tutte le barche, così non si resta mai bloccati. Più su di SHORE metri sul mare è terra:
  // ci si appoggia come a un muro inclinato, che respinge verso valle. Contro i moli e le dighe si sbatte
  stepBoat(dt, inp) {
    const S = this.S, w = this.w; this.T = (this.T || 0) + dt; this.hand = 0;
    const thr = this.sink ? 0 : inp.thr, brk = this.sink ? 0 : inp.brk;
    const want = -inp.steer, rate = inp.analog ? 8 : 3.2; this.steer += clamp(want - this.steer, -rate * dt, rate * dt);
    const F = S.thrust, vmax = S.vmax, au = Math.abs(this.u);
    let Fx = thr * F - brk * F * (this.u > 0.5 ? 0.8 : 0.45);
    const dry = this.ashore || 0;   // quanta parte dello scafo è fuori dall'acqua (0..1), dal passo prima
    const c1 = 0.2 * F / vmax, c2 = 0.8 * F / (vmax * vmax), hump = S.planing ? Math.exp(-(((au - 0.42 * vmax) / (0.16 * vmax)) ** 2)) : 0;
    let Fd = -(c1 * this.u + c2 * this.u * au) * (1 + 0.6 * hump); if (this.u < 0) Fd *= 2.5;
    this.lastAx = (Fx + Fd) / S.m * (1 - dry) + ((this.sink ? 0 : thr * 3 - brk * 2.6) - this.u) * 2.5 * dry;   // in acqua le forze del mare, in secca si striscia
    this.u += this.lastAx * dt;
    // timone
    const auth = clamp(au / 5, 0, 1) * (1 - 0.3 * clamp((au - 0.7 * vmax) / (0.3 * vmax), 0, 1)) + thr * 0.3 + (thr + brk) * 0.35 * dry;
    const rT = this.steer * S.turn * auth * (this.u < -0.2 ? -1 : 1);
    this.r += (rT - this.r) * Math.min(1, dt * (S.jet ? 4 : 2.5));
    this.v += (-this.v * ((S.planing ? 1.3 : 2.2) + 3 * dry) - 0.3 * this.u * this.r) * dt;
    this.u -= Math.abs(this.r) * this.u * 0.25 * dt;
    // movimento
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx;
    this.x += (fx * this.u + fz * this.v) * dt; this.z += (fz * this.u - fx * this.v) * dt; this.yaw += this.r * dt;
    // fondale sotto prua, centro e poppa
    const L2 = S.L * 0.45; this.shoreHit(L2, dt);
    const fx2 = Math.sin(this.yaw), fz2 = Math.cos(this.yaw);
    const gB = w.groundAt(this.x + fx2 * L2, this.z + fz2 * L2), gC = w.groundAt(this.x, this.z), gS = w.groundAt(this.x - fx2 * L2, this.z - fz2 * L2);
    const out = (g) => clamp((g + 0.1) / 0.4, 0, 1), dT = (out(gB) + out(gC) + out(gS)) / 3;
    this.ashore = Math.abs(dT - dry) < 0.01 ? dT : dry + (dT - dry) * Math.min(1, dt * 8);
    this.pierHit(); this.collide();
    // in acqua: quota, beccheggio e rollio dalle onde; planata; inclinazione in curva
    const [wh, sx, sz] = seaWave(this.x, this.z, this.T);
    const plane = S.planing ? clamp((au - 0.45 * vmax) / (0.25 * vmax), 0, 1) : 0;
    let yT = wh + plane * 0.1 - (this.sink ? Math.min(2.5, this.sink * 0.5) : 0);
    if (this.sink) this.sink += dt;
    // appoggiata sul fondo o in secca: lo scafo segue il pendio (prua e poppa stanno sull'acqua o sul fondo, il più alto dei due)
    const sB = Math.max(yT, gB + S.draft), sS = Math.max(yT, gS + S.draft), rest = Math.atan2(sB - sS, 2 * L2);
    yT = Math.max(yT, gC + S.draft, (sB + sS) / 2);
    this.vy += (40 * (yT - this.y) - 7 * this.vy) * dt; this.y += this.vy * dt; this.air = false;
    const trim = S.planing ? 0.1 * hump + 0.035 * plane * (0.5 + 0.5 * thr) : 0.04 * thr * clamp(au / vmax, 0, 1);
    const pT = (trim + (sx * fx + sz * fz) * 0.7 + (this.sink ? 0.15 : 0)) * (1 - dry) + rest, rollW = (sx * rx + sz * rz) * 0.7 * (1 - dry);
    const heel = (S.planing || S.jet ? 1 : -0.4) * clamp(this.r * au * 0.045, -0.3, 0.3);
    this.pitch += (pT - this.pitch) * Math.min(1, dt * 4); this.bodyPitch = 0;
    this.bodyRoll += (rollW + heel + (this.sink ? 0.2 : 0) - this.bodyRoll) * Math.min(1, dt * 4);
    this.rpm += (S.idle + (S.redline - S.idle) * clamp(0.3 * thr + 0.7 * au / vmax, 0, 1) - this.rpm) * Math.min(1, dt * 4);
    this.gear = this.u < -0.3 ? -1 : 1; this.slipF = this.slipR = 0; this.wheelSpin = 0; this.inWater = 0; this.lean = 0;
    this.wheelRot += this.rpm / 60 * Math.PI * 2 * dt * 0.25;
  }
  // la terra più alta di SHORE sotto prua, centro o poppa respinge verso valle (contro la pendenza): toglie solo la velocità
  // che va contro, il resto scivola lungo la riva
  shoreHit(L2, dt) {
    const w = this.w; let hit = 0, hN = null, hO = 0;
    for (const o of [L2, 0, -L2]) {
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), px = this.x + fx * o, pz = this.z + fz * o, g = w.groundAt(px, pz); if (g <= SHORE) continue;
      let nx = w.groundAt(px - 1.5, pz) - w.groundAt(px + 1.5, pz), nz = w.groundAt(px, pz - 1.5) - w.groundAt(px, pz + 1.5); const n = Math.hypot(nx, nz);
      if (n < 1e-3) { nx = -fx * Math.sign(o); nz = -fz * Math.sign(o); if (!o) continue; } else { nx /= n; nz /= n; }
      const pen = Math.min((g - SHORE) / Math.max(0.05, n / 3), 4 * dt); this.x += nx * pen; this.z += nz * pen;
      const vx = fx * this.u + fz * this.v, vz = fz * this.u - fx * this.v, vn = vx * nx + vz * nz; if (vn >= 0) continue;
      const nvx = vx - 1.1 * vn * nx, nvz = vz - 1.1 * vn * nz; this.u = nvx * fx + nvz * fz; this.v = nvx * fz - nvz * fx; this.r += o * (nx * fz - nz * fx) * vn * 0.03;
      const v = -vn * clamp(n / 1.8, 0.25, 1); if (v > hit) { hit = v; hN = [nx, nz]; hO = o; }   // la sabbia (poca pendenza) smorza, una banchina no
    }
    if (hit > 3) this.events.push({ t: 'hit', v: hit, o: hO, nx: hN[0], nz: hN[1], rad: this.S.W / 2, c: null });
  }
  // moli, dighe e pennelli: per le barche sono muri (cerchi lungo l'asse spinti fuori dagli anelli)
  pierHit() {
    const P = this.w.piersNear(this.x, this.z, this.reach + 2); if (!P.length) return;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let hit = 0, hN = null, hO = 0;
    for (const [o, rad] of this.circles) {
      let cx = this.x + fx * o, cz = this.z + fz * o;
      for (const p of P) {
        if (this.y > p.top + 0.3) continue;
        const res = polyPush(cx, cz, rad, p.r); if (!res) continue; const [nx, nz, pen] = res;
        this.x += nx * pen; this.z += nz * pen; cx += nx * pen; cz += nz * pen;
        const vx = fx * this.u + fz * this.v, vz = fz * this.u - fx * this.v, vn = vx * nx + vz * nz;
        if (vn < 0) { const nvx = vx - 1.2 * vn * nx, nvz = vz - 1.2 * vn * nz; this.u = (nvx * fx + nvz * fz) * 0.85; this.v = (nvx * fz - nvz * fx) * 0.85; this.r += o * (nx * fz - nz * fx) * vn * 0.03; if (-vn > hit) { hit = -vn; hN = [nx, nz]; hO = o; } }
      }
    }
    if (hit > 1.5) this.events.push({ t: 'hit', v: hit, o: hO, nx: hN[0], nz: hN[1], rad: this.S.W / 2, c: null });
  }
  // le scarpate ripide (js/pareti.js, gt63): ogni cerchio dell'asse contro il suolo che si alza. Vero se tocca
  pareti(dt) {
    const w = this.w, W = this.par || (this.par = { spec: false, n: 0, q: 0, P: { nx: 0, nz: 0, pen: 0, g: 0 } }), P = W.P;
    if (--W.n < 0) { W.n = 12; W.spec = speciale(w, this.x, this.z); }
    if (!this.air && Math.abs(this.u) < 0.05 && Math.abs(this.v) < 0.05 && ++W.q % 16) return false;   // in sosta non serve guardare a ogni passo
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let hit = 0, hO = 0, hR = 0, nx = 0, nz = 0, tocca = false;
    for (const [o, rad] of this.circles) {
      if (!parete(w, this.x + fx * o, this.z + fz * o, rad, o, fx, fz, this.y, this.air, W.spec, P)) continue;
      tocca = true; let k = Math.min(P.pen, 3.5 * dt);
      const V = Math.hypot(this.u, this.v), va = this.u * (fx * P.nx + fz * P.nz) + this.v * (fz * P.nx - fx * P.nz);
      const via = va < -1 ? this.asfalto(P, o, rad, fx, fz) : 0; if (via === 2) continue; if (via) k = Math.min(P.pen, Math.max(3.5, V * 0.4) * dt);
      this.x += P.nx * k; this.z += P.nz * k;   // rientra in fretta ma senza scatti
      const v = this.muro(o, rad, P.nx, P.nz); if (v > hit) { hit = v; hO = o; hR = rad; nx = P.nx; nz = P.nz; }
    }
    if (hit > 1.5) this.events.push({ t: 'hit', v: hit, o: hO, nx, nz, rad: hR, c: null });
    return tocca;
  }
  // chi va lungo la carreggiata non trova mai una parete di fronte: se un dente di terreno sporge sull'asfalto si viene scostati verso il
  // centro della strada senza perdere velocità (gt63). 1 se era quello il caso (e gira la normale di P), 2 se è un gradino dentro la carreggiata: ci si sale
  asfalto(P, o, rad, fx, fz) {
    const W = this.par; if (!this.w.nearestRoad) return 0;
    if (!W.via || Math.hypot(W.vx - this.x, W.vz - this.z) > 4) { W.via = this.w.nearestRoad(this.x, this.z, 7) || {}; W.vx = this.x; W.vz = this.z; }
    const r = W.via; if (!r.hw) return 0; const tx = Math.sin(r.a), tz = Math.cos(r.a);
    const lat = (x, z) => (x - r.x) * tz - (z - r.z) * tx, l0 = lat(this.x, this.z), sg = P.nx * tz - P.nz * tx, l1 = lat(this.x + fx * o - P.nx * rad, this.z + fz * o - P.nz * rad); if (Math.abs(l0) > r.hw || Math.abs(l1) > r.hw + 0.3) return 0;
    if (P.su < 0.7 && Math.abs(l1) < r.hw - 0.2) return 2; if (Math.abs(tx * fx + tz * fz) < 0.85) return 0;
    const q = Math.abs(sg) > 0.2 ? Math.sign(sg) : l1 > l0 ? -1 : 1; P.nx = tz * q; P.nz = -tx * q; return 1;
  }
  // urto contro qualcosa che non si sposta, sul cerchio a 'o' metri dal centro, normale (nx, nz) verso l'auto (gt63): impulso nel punto
  // toccato con massa e inerzia dell'auto, quasi senza rimbalzo, e attrito della lamiera sul muro. Di striscio il muso si allinea e si
  // prosegue perdendo poco, di spigolo l'auto gira, di fronte ci si pianta. Restituisce la velocità con cui il centro andava contro,
  // una volta sola per colpo (0 se si allontana o se sta ancora strisciando)
  muro(o, rad, nx, nz) {
    const S = this.S, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), iM = 1 / S.m, iJ = 1 / (S.Iz * 1.25), rX = fx * o - nx * rad, rZ = fz * o - nz * rad;
    const vx = fx * this.u + fz * this.v, vz = fz * this.u - fx * this.v, px = vx + this.r * rZ, pz = vz - this.r * rX, vn = px * nx + pz * nz; if (vn >= 0) return 0;
    const vc = -(vx * nx + vz * nz), ca = rZ * nx - rX * nz, j = -(vn < -3 ? 1.07 : 1) * vn / (iM + ca * ca * iJ);
    let tx = px - vn * nx, tz = pz - vn * nz, jt = 0; const tl = Math.hypot(tx, tz);
    if (tl > 1e-3) { tx /= tl; tz /= tl; const ct = rZ * tx - rX * tz; jt = Math.min(tl / (iM + ct * ct * iJ), (0.04 + 0.18 * Math.min(1, -vn / 2) + 0.2 * Math.min(1, -vn / 12)) * j); }
    const Jx = nx * j - tx * jt, Jz = nz * j - tz * jt, wx = vx + Jx * iM, wz = vz + Jz * iM;
    this.u = wx * fx + wz * fz; this.v = wx * fz - wz * fx; this.r = clamp(this.r + (rZ * Jx - rX * Jz) * iJ, -5, 5); this.scuoti(Jx * iM, Jz * iM, 0.5);
    if (this.spinge && vn > -2) { const st = this.steer, k = Math.abs(st) > 0.08 ? Math.sign(st) * this.spinge : this.spinge > 0 && fx * nx + fz * nz > -0.96 ? Math.sign(fz * nx - fx * nz) : 0; this.r += k * 0.06; }   // spingendo piano contro un muro il muso gira dalla parte dello sterzo (o, a sterzo dritto, da quella libera) e si riparte: niente incastri fra un guard rail e una scarpata
    const nuovo = vc > this.colpo + 1.5; this.colpo = Math.max(this.colpo, vc); return nuovo ? vc : 0;
  }
  // la botta arriva alla scocca (gt63): muso giù davanti, si corica di lato, sobbalza. Se è forte per un attimo le gomme strisciano e basta
  // (this.botta, in step): l'auto gira e scivola col suo peso invece di tornare subito sui binari
  scuoti(dx, dz, peso = 1) {
    if (!this.S.two && !this.S.boat && !this.S.volo) urtato(this, dx, dz, peso);
    const d = Math.hypot(dx, dz); if (d < 0.8) return; const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), q = this.mo ? this.mo.uk : 1, k = 0.3 * clamp(1500 / this.S.m, 0.45, 1.2) * q, su = Math.min(1, d * 0.07);   // q: le rigide sussultano meno (gt72)
    this.pV = clamp(this.pV + (dx * fx + dz * fz) * k, -3.4 * q, 3.4 * q); if (!this.S.two) this.rV = clamp(this.rV - (dx * fz - dz * fx) * k * 1.2, -3.6 * q, 3.6 * q); this.vS = clamp(this.vS + su, -1.2, 1.2); this.vC = clamp(this.vC + su, -1.2, 1.2);
    if (d > 4 && !this.S.two) this.botta = Math.max(this.botta, Math.min(0.9, d * 0.07));
  }
  // urti: auto = 3 cerchi lungo l'asse
  collide() {
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const circles = this.circles;
    const near = this.w.nearColliders(this.x, this.z, this.reach);
    let hit = 0, hO = 0, hN = null, hC = null, hR = 0;
    for (const [o, rad] of circles) {
      let cx = this.x + fx * o, cz = this.z + fz * o;
      for (const c of near) {
        let nx = 0, nz = 0, pen = 0;
        if (this.fly && (c.c || c.seg || (c.r && c.y1 === undefined)) && this.y > (c.y0 ?? c.y ?? -50) + 12) continue;   // in volo: alberi, pali e muri restano sotto
        if (c.r) {
          if (this.S.volo && !this.S.volo.float) continue;   // i velivoli urtano i muri che si vedono, con la loro forma (gt71, js/contatto.js)
          if (c.y1 !== undefined && c.y1 < this.y + 0.3) continue;
          if (c.y0 !== undefined && c.y0 > this.y + (c.lin ? this.H : 2.5)) continue;   // palazzo sul monte sopra una galleria: l'auto passa sotto; sotto l'architrave di un portone solo chi ci sta
          const res = polyPush(cx, cz, rad, c.r); if (!res) continue; [nx, nz, pen] = res;
        } else if (c.c) {
          if (c.y1 !== undefined && c.y1 < this.y + 0.3) continue;   // pilone sotto l'impalcato su cui sto passando
          if (c.y0 === undefined) c.y0 = this.w.groundAt(c.c[0], c.c[1]);
          if (c.y0 > this.y + 2.5) continue;                           // albero o palo sul monte sopra una galleria
          if (c.y0 < this.y - 4) continue;                             // albero, palo o auto in sosta a terra sotto il viadotto su cui passo
          const dx = cx - c.c[0], dz = cz - c.c[1], d = Math.hypot(dx, dz), m = rad + c.c[2];
          if (d >= m || d < 1e-4) continue; nx = dx / d; nz = dz / d; pen = m - d;
          if (c.veh) continue;   // altri veicoli: urti tra corpi rigidi (bodies.js), non muri
          if (c.b) {   // oggetto abbattibile: l'auto è un blocco indistruttibile, lo sbalza via e prosegue
            if (c.b.dead) continue;
            if (c.b.car) { if (this.onParked) this.onParked(c.b); continue; }   // auto in sosta: diventa un corpo da spingere
            const fxw = Math.sin(this.yaw), fzw = Math.cos(this.yaw);
            const vx = fxw * this.u + fzw * this.v, vz = fzw * this.u - fxw * this.v;
            this.w.smash(c.b, vx, vz, cx, cz);
            const k = 1 - c.b.mass * Math.min(1.6, 1280 / this.S.m); this.u *= k; this.v *= k;
            this.events.push({ t: 'smash', v: Math.hypot(vx, vz), m: c.b.mass, o, nx, nz, rad, car: c.b.car });
            continue;
          }
        } else if (c.seg) {
          // parapetto, muro o parete alla quota c.y: l'auto lo urta solo se sta alla stessa quota; sotto un impalcato
          // (sotto la soletta spessa 0.9 m ci sta l'auto alta 1.45 m) passa, sopra un muro di sostegno anche
          // (chi va per mare passa sotto un ponte se la parte più alta della barca, S.top, sta sotto la soletta)
          if (this.y > c.y + 2.5 || this.y < c.y - (c.sl && this.S.top ? c.sl + this.S.top : 2.3)) continue;
          if (c.w && c.w.dead) continue;
          const s = c.seg; const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1; let t = ((cx - s[0]) * dx + (cz - s[1]) * dz) / L2; t = clamp(t, 0, 1);
          const px = s[0] + dx * t, pz = s[1] + dz * t, ddx = cx - px, ddz = cz - pz, d = Math.hypot(ddx, ddz);
          if (c.w) {   // muretto/siepe/recinzione: non blocca, si sfascia e rallenta appena
            if (d >= rad) continue;
            const fxw = Math.sin(this.yaw), fzw = Math.cos(this.yaw), vx = fxw * this.u + fzw * this.v, vz = fzw * this.u - fxw * this.v;
            this.w.smashWall(c, vx, vz);
            const k = c.w.k === 2 || c.w.k === 6 ? 0.985 : 0.95; this.u *= k; this.v *= k;
            this.events.push({ t: 'smash', v: Math.hypot(vx, vz), m: c.w.k === 2 ? 0.01 : c.w.k === 6 ? 0.02 : 0.05, o, nx: ddx / (d || 1), nz: ddz / (d || 1), rad });
            continue;
          }
          if (d >= rad * 0.6 || d < 1e-4) continue; nx = ddx / d; nz = ddz / d; pen = rad * 0.6 - d;
        }
        if (pen <= 0) continue;
        this.x += nx * pen; this.z += nz * pen; cx += nx * pen; cz += nz * pen;
        const vn = this.muro(o, rad, nx, nz); if (vn > hit) { hit = vn; hO = o; hN = [nx, nz]; hC = c; hR = rad; }
      }
    }
    if (hit > 1.5) this.events.push({ t: 'hit', v: hit, o: hO, nx: hN[0], nz: hN[1], rad: hR, c: hC });
  }
}
// spinge un cerchio fuori da un poligono (anello piatto [x,z,...]); restituisce [nx,nz,pen] o null
export function polyPush(x, z, r, ring) {
  const n = ring.length / 2; let best = 1e9, bx = 0, bz = 0; let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[i * 2], zi = ring[i * 2 + 1], xj = ring[j * 2], zj = ring[j * 2 + 1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
    const dx = xi - xj, dz = zi - zj, L2 = dx * dx + dz * dz || 1; let t = ((x - xj) * dx + (z - zj) * dz) / L2; t = Math.max(0, Math.min(1, t));
    const px = xj + dx * t, pz = zj + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; bx = px; bz = pz; }
  }
  if (!inside && best >= r) return null;
  let nx = x - bx, nz = z - bz; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
  if (inside) { nx = -nx; nz = -nz; return [nx, nz, best + r]; }
  return [nx, nz, r - best];
}
