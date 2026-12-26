// Guida nuova delle auto (gt63), profilo DRIVE.gt63 di js/car.js: gomme, sterzo, aiuti, derapata, sgommata da fermi e scocca che si
// muove. Motore, cambio, strada sotto le ruote, salti e urti restano quelli di Car.step; gt51 e gt50 non passano di qui. Le idee:
//  · il volante chiede una curva: a fondo corsa le ruote davanti lavorano vicino al loro massimo a ogni velocità e l'auto gira quanto
//    le gomme reggono a quella velocità, col gas o senza. L'imbardata insegue la curva chiesta con la prontezza che il peso permette (kM, da Car.setSpec)
//  · ogni asse ha una presa sola da spartire: di lato ha la precedenza, freno e gas prendono quello che resta. Così si gira anche
//    frenando a fondo, e col gas a tavoletta in curva la spinta cede da sola
//  · der (0..1) è la derapata: la aprono il freno a mano, il gas senza aiuti o il kit. Dentro, lo sterzo chiede un angolo di traverso:
//    in dentro la tiene, al centro o in controsterzo la chiude
//  · coda (0..1, gt66) è la derapata piccola delle trazioni posteriori molto potenti con gli aiuti: gas a fondo e sterzo a fondo, il retro si
//    allarga di una decina di gradi e gli aiuti lo tengono lì; alzando il gas o raddrizzando rientra da solo. Conta la potenza per chilo che arriva dietro
//  · bo (0..1) è la sgommata da fermi (gas e freno insieme): il retro pattina e gira attorno alle ruote davanti dove si sterza;
//    lasciando il freno cala in un secondo e la spinta cresce con lei
//  · moto, scooter e biciclette passano di qui come le auto: stesso sterzo, stesse gomme, stessi freni. In più la presa di lato di due (la moto
//    gira come una sportiva, lo scooter fra una berlina e una sportiva) e la piega, che non decide più la curva: la segue (piega, impenna)
// Stato che aggiunge a Car: dem sterzo chiesto (−1..1, destra positiva), der, bo, ws pattinamento delle ruote dietro (m/s oltre l'auto),
// rotR giro in più delle ruote dietro, skF e skR segni e fumo davanti e dietro (0..1), pbV e rbV molle della scocca
const G = 9.81, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), vai = (v, w, d) => v + clamp(w - v, -d, d);
export const GUIDA = {
  B: 1.45, pk: 0.13,                  // gomme più pronte di quelle di prima, angolo utile oltre quello della curva
  carico: [0.35, 0.6],               // quanto il trasferimento di carico arriva alle gomme (con aiuti, senza); sulla scocca si vede tutto
  yaw: [7, 3.6], beta: [24, 14],      // aiuti: verso la curva chiesta, contro il retro che scappa (con, senza)
  lat: 1.12, latK: 0.12,             // presa di lato in più, un altro po' in città: si gira stretto quanto prima a gas alzato, ma sempre
  a0: [0.1, 0.16],                  // angolo del retro da cui si contrasta
  coda: [180, 60, 0.21],             // da quanti W/kg alle ruote dietro il retro si allarga con gli aiuti, in quanti altri del tutto, di quanto (rad)
  boGiro: 1.2, boVia: 1.25,          // sgommata: rad/s girando a fondo, secondi per riprendere presa partendo
  due: [0.75, 0.6], pedali: [0.2, 0.6], frena: 1.25, caricoDue: 0.4,   // due ruote: presa di lato = primo + secondo · mu (moto e scooter, biciclette); presa in frenata in più, quanto carico arriva alle gomme (sono corte e alte)
  piega: 0.9, piegaW: 1.75,           // piega massima (rad, 51 gradi: ci si arriva solo al limite) e prontezza rispetto a leanW (8,5 di serie)
};

const presaLato = (c, mu) => (c.S.two ? (c.S.pedal ? GUIDA.pedali[0] + GUIDA.pedali[1] * c.S.mu : GUIDA.due[0] + GUIDA.due[1] * c.S.mu) * mu / c.S.mu : mu) * (GUIDA.lat + GUIDA.latK * clamp((22 - Math.abs(c.u)) / 14, 0, 1));

// angolo massimo delle ruote davanti a questa velocità: quello della curva al limite delle gomme, più il loro angolo di lavoro
export function sterzoMax(c, mu = c.S.mu) {
  const S = c.S, u2 = c.u * c.u, k = S.drift || 0; return Math.min(0.6 + 0.18 * k, Math.atan((S.a + S.b) * presaLato(c, mu) * G / Math.max(4, u2)) + GUIDA.pk * (1 + 0.5 * k));
}

// gas e freno insieme da quasi fermi, o gas e freno a mano. true finché l'auto è tenuta ferma e pattina
export function sgommata(c, dt, inp, thr, brk) {
  const S = c.S, tiene = brk > 0.4 || c.hand, v = Math.abs(c.u);
  const su = tiene && thr > 0.5 && c.gear > 0 && c.wh < 0.05 && !c.air && !c.inWater && !c.sink && v < (c.boOn ? 4 : 2.6) && c.power > 0.1 && !S.pedal && !(c.botta > 0) && c.presa > 0.6 && Math.abs(c.v) < 4;   // non dopo una botta (l'auto va dove la spingono) né su una scarpata, dove i freni non tengono
  c.boOn = su;
  if (su) c.bo = Math.min(1, c.bo + dt * 2.6);
  else if (c.bo > 0) c.bo = Math.max(0, c.bo - dt * (thr > 0.3 && !tiene && c.gear > 0 && !c.air ? (1 / GUIDA.boVia) * (S.awd ? 2 : 1) * (1.25 - 0.45 * thr) : 5));
  if (c.bo > 0 || c.ws > 0) {   // le ruote dietro girano come in prima quasi a fondo corsa; partendo la velocità dell'auto le raggiunge
    const giri = (0.8 + 0.05 * Math.sin((c.boT = (c.boT || 0) + dt) * 21)) * S.redline, vr = giri * Math.PI / 30 / Math.max(3, Math.abs(c.ratio())) * S.r;
    const want = c.bo * Math.max(0, Math.min(17, vr) * (0.5 + 0.5 * thr) - Math.max(0, c.u)); c.ws = vai(c.ws, want, dt * (want > c.ws ? 26 : 40)); if (c.bo <= 0 && c.ws < 0.05) c.ws = 0;
  }
  return su;
}

// il volante: da tastiera cresce in circa un quarto di secondo (un po' di più forte), torna e controsterza molto più in fretta; col dito
// o la levetta segue la mano. In derapata le ruote guardano dove si va, da sole
export function sterza(c, dt, inp) {
  const S = c.S, sp = Math.abs(c.u), kM = c.kM, want = clamp(inp.steer || 0, -1, 1) * (S.two ? clamp(1.1 - c.wh, 0.4, 1) : 1), ai = c.assist ? 0 : 1;
  const cresce = Math.abs(want) > Math.abs(c.dem) && want * c.dem >= 0;
  const k = (inp.analog ? 15 : cresce ? 5.2 - 1.8 * clamp(sp / 45, 0, 1) : want * c.dem < 0 ? 11 : 7.5) * (S.steerK || 1) * Math.sqrt(kM);
  c.dem = vai(c.dem, want, k * dt);
  let t = -c.dem * sterzoMax(c, S.mu * (c.inWater ? 0.3 : 1) * c.presa);
  if (sp > 3 && !c.air && c.u > 0) {
    const bf = Math.atan2(c.v + S.a * c.r, sp), ar = Math.atan2(c.v - S.b * c.r, sp), a0 = GUIDA.a0[ai], ex = ar - clamp(ar, -a0, a0);
    const q = Math.max(c.der, c.coda); t += (bf - c.dem * (GUIDA.pk + 0.05) - t) * q + ex * (ai ? 0.6 : 0.85) * (1 - q) * (c.hand ? 0 : 1);
  }
  const lim = 0.62 + 0.2 * (S.drift || 0); c.steer = vai(c.steer, clamp(t, -lim, lim), dt * (inp.analog ? 9 : 6.5));
}

// forze delle gomme e moto dell'auto (u avanti, v a sinistra, r imbardata). Fd spinta alle ruote, Fnos bombola, pitch pendenza
export function forze(c, dt, inp, thr, brk, Fd, Fnos, pitch) {
  const S = c.S, L = S.a + S.b, u = c.u, v = c.v, r = c.r, au = Math.abs(u), sp = Math.hypot(u, v), sg = u < 0 ? -1 : 1, terra = !c.air, ai = c.assist ? 0 : 1, kM = c.kM, kit = S.drift || 0, D = c.drive;
  const mu = S.mu * (c.inWater ? 0.3 : 1) * c.presa, muL = presaLato(c, mu), W = S.m * G, ax = c.lastAx || 0, fF = S.awd || 0, aero = S.down ? S.down * u * u : 0, dem = c.dem * sg;
  const Fgrav = -W * Math.sin(pitch), Fres = -S.drag * u * au - S.roll * Math.sign(u) * Math.min(1, au) - (c.inWater ? 1800 * u : 0);
  if (c.boOn) {   // tenuta dai freni davanti: quasi ferma, il retro va in giro
    const forza = clamp(1.15 * c.bo, 0, 1) * (fF ? 0.35 : 1), rT = -c.dem * GUIDA.boGiro * kM * forza * (0.75 + 0.25 * Math.min(1, thr));
    c.r += (rT - r) * Math.min(1, dt * 3.2 * kM); c.u += (0.35 * c.bo - u) * Math.min(1, dt * 7) + (Math.abs(pitch) > 0.25 ? Fgrav / S.m * dt * 0.5 : 0); c.v += (-S.a * c.r - v) * Math.min(1, dt * 12);
    c.lastAx = 1.2 * c.bo; c.axT = 0; c.wheelSpin = c.bo; c.slipF = 0; c.slipR = 0.1 * c.bo; c.ayG = 0.1 * c.r; c.ayD = c.ayG; c.skR = c.bo; c.skF = 0; c.der = 0; return;
  }
  const bo = c.bo, wB = bo > 0 ? Math.min(1, bo * 1.7) * (1 - clamp((sp - 2.5) / 5, 0, 1)) : 0;   // wB: quanto si sta ancora girando attorno alle ruote davanti ripartendo da una sgommata
  // carichi: quello vero per la spinta (partenze come prima), smorzato e più piccolo per la tenuta di lato
  c.axT += (ax - c.axT) * Math.min(1, dt * 8);
  const st = W / L, tr = S.m * c.axT * S.h / L * GUIDA.carico[S.two ? 0 : ai] * (S.two ? GUIDA.caricoDue : 1), Zm = S.two ? 0.15 * W : 800;
  const Zf = terra ? Math.max(Zm, st * S.b - tr) + aero * 0.42 : 0, Zr = terra ? Math.max(Zm, st * S.a + tr) + aero * 0.58 : 0, ZrT = terra ? Math.max(800, st * S.a + S.m * ax * S.h / L) + aero * 0.58 : 0;
  const b = Math.atan2(v, Math.max(au, 1.5));   // deriva
  // --- derapata: chi la apre e chi la chiude
  if (terra && (u > 4 || c.hand && sp > 4)) {
    const dentro = c.dem * b > -0.02, forte = Math.abs(Fd) / (mu * ZrT + 1);
    const apre = c.hand ? (Math.abs(c.dem) > 0.12 ? 6 : 1.5) : thr > 0.6 && Math.abs(c.dem) > 0.45 && dentro && (ai || kit) ? (ai ? 2.4 : 0) * clamp((forte - 0.55) * 2.2, 0, 1) * (fF ? 0.45 : 1) + 1.6 * kit : 0;
    if (apre) c.der = Math.min(1, c.der + dt * apre);
    else c.der = Math.max(0, c.der - dt * (Math.abs(b) > 0.1 && thr > 0.35 && dentro && Math.abs(c.dem) > 0.2 ? (ai ? 0.2 : 0.4) * (1 - kit) : c.dem * b < -0.02 ? 3.6 : 2.6));
  } else c.der = Math.max(0, c.der - dt * 3);
  const K = GUIDA.coda, cT = !ai && !kit && !S.two && terra && !c.hand && !c.inWater && u > 7 && brk < 0.05 && thr > 0.6 && dem * b > -0.02 ? clamp((Fd * (1 - fF) * au / S.m - K[0]) / K[1], 0, 1) * clamp((Math.abs(dem) - 0.4) / 0.4, 0, 1) * clamp((70 - u) / 25, 0, 1) : 0;
  c.coda = vai(c.coda, cT, dt * (cT > c.coda ? 2.2 : 3));
  const der = c.der; if (!c.hand) c.hs = sg;   // hs: verso di marcia quando si è tirato il freno a mano
  // --- freni
  const Zt = Zf + Zr, bLim0 = mu * (terra ? Math.max(1600, W) + aero : 0) * (S.brkK || 1) * (S.two ? GUIDA.frena : 1);
  let Fb = (brk > 0 ? brk * S.brake : 0) + (c.hand ? S.hand : 0);
  const kb = Math.min(1, (brk > 0 ? brk * S.brake : 0) / (bLim0 + 1));   // quanta presa vogliono i freni a pedale
  if (terra && inp.thr < 0.05 && inp.brk < 0.05 && au < 1.6) Fb = Math.max(Fb, W * 0.42 + 1800);   // senza pedali sotto il passo d'uomo resta fermo anche in salita
  // --- gomme di lato: frenando perdono poco (davanti più che dietro, così il muso non scappa e il retro resta dietro)
  let Fyf = 0, Fyr = 0, af = 0, ar = 0; const spin0 = Math.max(0, (Math.abs(Fd) * (1 - fF) - mu * ZrT * D.naTrac) / (mu * ZrT + 1));
  if (terra && sp > 0.8) {
    const ud = Math.max(au, 3), B = S.B * GUIDA.B; af = Math.atan2(v + S.a * r, ud) - c.steer * sg; ar = Math.atan2(v - S.b * r, ud);
    const kc = 1 - 0.08 * c.coda, gf = kc * (S.gF || 1) * (1 - (ai ? 0.14 : 0.08) * kb), gr = kc * 1.08 * (S.gR || 1) * (1 - (ai ? 0.07 : 0.02) * kb) * (c.hand ? 0.42 : 1) * (1 - 0.22 * der * thr) * (1 - 0.6 * bo) * (ai ? 1 - 0.3 * Math.min(1, spin0) * (S.used || 1) : 1);
    Fyf = (wB - 1) * gf * muL * Zf * Math.sin(1.2 * Math.atan(B * af)); Fyr = (wB - 1) * gr * muL * Zr * Math.sin(1.2 * Math.atan(B * ar));
  }
  c.slipF = sp > 1 ? Math.abs(af) : 0; c.slipR = sp > 1 ? Math.abs(ar) : 0;
  const lat = Math.min(1, (Math.abs(Fyf) + Math.abs(Fyr)) / (muL * Zt + 1)), latR = Math.min(1, Math.abs(Fyr) / (muL * Zr * 1.08 + 1));
  // --- spinta: quella che le gomme reggono, meno quella che serve a stare in curva (aiuti); riprendendo presa dopo una sgommata cresce piano
  let lim = mu * ZrT * (ai ? D.naTrac : 0.98); if (fF) lim = Math.min(lim / (1 - fF), mu * (Zf + ZrT) * 0.8); if (S.trac) lim *= S.trac;
  lim *= Math.sqrt(1 - (ai ? 0.35 : 0.72) * latR * latR * (1 - Math.max(der, c.coda))) * (1 - 0.6 * bo);
  let Fx = clamp(Fd, -lim * 1.2, lim); c.wheelSpin = Math.max(0, (Math.abs(Fd) - lim) / (lim + 1)); if (!ai) c.wheelSpin = Math.min(c.wheelSpin, 0.12); c.wheelSpin = Math.max(Math.min(1.5, c.wheelSpin), bo);
  if (Fnos) Fx += Fnos; if (c.inWater) Fx *= fF ? 0.45 : 0.25;
  Fb = Math.min(Fb, bLim0 * (1 - 0.16 * lat * lat)); const dir = au > 0.05 ? -sg * (sp > 1 ? au / sp : 1) : 0;   // di traverso i freni si oppongono al moto, non al muso
  let du = (Fx + Fres + Fgrav + (terra ? Fb * dir : 0) - Fyf * Math.sin(c.steer) * (0.75 - 0.25 * der)) / S.m + v * r;
  if (sp < 0.3 && dir === 0 && Math.abs(Fx + Fgrav) < Fb) du = -u / dt;   // fermo coi freni
  c.lastAx = du - v * r;
  if (!terra) {   // in volo il giro che si ha resta, lo sterzo lo corregge piano
    c.ayG = c.ayD = 0; c.u += du * dt; c.r += (c.u * Math.tan(c.steer) / L - r) * Math.min(1, dt * 3); c.r *= 1 - dt * 0.5; c.v += (S.b * c.r - v) * Math.min(1, dt * 2);
  } else if (c.botta > 0 && !S.two) {   // subito dopo un urto forte: corpo che striscia, come in Car.step (l'attrito pieno di traverso, l'imbardata si consuma)
    c.botta = Math.abs(v) < 0.9 && Math.abs(r) < 0.6 ? 0 : c.botta - dt; c.der = 0; const vs = v - u * r * dt;
    c.u += du * dt; c.v = vs - Math.sign(vs) * Math.min(Math.abs(vs), mu * 0.75 * G * dt); c.r = r - Math.sign(r) * Math.min(Math.abs(r), 3.2 * dt) - r * 0.9 * dt;
    const k = 1 - clamp(c.botta / 0.35, 0, 1);   // man mano che passa lo sterzo torna a contare: si raddrizza chi guida, non il tempo
    if (k > 0) { const rC = Math.min(au * Math.tan(sterzoMax(c, mu)) / L, muL * G / Math.max(3, au)); c.r += (-dem * rC - c.r) * Math.min(1, dt * 7 * kM * k); }
  } else {
    // --- imbardata: le gomme, più la mano che la porta alla curva chiesta
    const Fy = Fyf * Math.cos(c.steer) + Fyr, ayM = muL * G * (1 + aero / W) * (0.96 - 0.1 * kb), rC = Math.min(au * Math.tan(sterzoMax(c, mu)) / L, ayM / Math.max(3, au));
    let dr = (S.a * Fyf * Math.cos(c.steer) - S.b * Fyr) / S.Iz;
    if (c.hand && sp > 1.2) {   // freno a mano: gira dove si sterza, a un ritmo che si impara (circa 130 gradi al secondo un'auto normale), anche passato il traverso
      const rH = -c.dem * c.hs * (1.5 + 0.8 * clamp((sp - 4) / 10, 0, 1)) * Math.sqrt(kM) * (S.two ? 0.8 : 1); dr = dr * 0.35 + (rH - r) * (Math.abs(c.dem) > 0.1 ? 5 : 1.6) * kM;
    } else {
      const a0 = GUIDA.a0[ai], ex = ar - clamp(ar, -a0, a0), coda = c.coda * (1 - der), tr = der + coda, g = (1 - tr) * (1 - 0.7 * bo);
      dr += ((-dem * rC - r) * GUIDA.yaw[ai] * kM + ex * GUIDA.beta[ai] * kM * (u > 0 ? 1 : 0)) * g;
      if (tr > 0 && u > 2) {   // in traverso: l'angolo che si chiede con lo sterzo, di più col gas
        const bT = c.dem * ((0.22 + (ai ? 0.5 : 0.36) * thr + 0.14 * kit) * der + K[2] * coda) / tr, rT = clamp(Fy / (S.m * Math.max(4, u)) + (b - bT) * 3.4, -2.6, 2.6); dr = dr * (1 - tr) + (rT - r) * 8 * kM * tr;
      }
    }
    c.u += du * dt; c.v += (Fy / S.m - u * r) * dt * (1 - wB); c.r += dr * dt * (1 - wB);
    if (wB > 0) { c.r += (-c.dem * GUIDA.boGiro * kM * bo - r) * Math.min(1, dt * 3.5) * wB; c.v += (-S.a * c.r * bo - v) * Math.min(1, dt * 6) * wB; }
    c.v *= 1 - Math.min(1, dt * (c.hand || der > 0.3 ? 0.4 : ai ? 0.9 : 1.6 - 1.2 * c.coda));
    const kin = (1 - clamp((sp - 1) / 2.5, 0, 1)) * (1 - wB);   // a passo d'uomo si va dove guardano le ruote
    if (kin > 0) { c.r += (c.u * Math.tan(c.steer) / L - c.r) * Math.min(1, dt * 18) * kin; c.v += (S.b * c.r - c.v) * Math.min(1, dt * 16) * kin; }
    if (S.two) { c.ayG = ((c.v - v) / dt + u * r) / G; const k = (1 - der) * (c.hand ? 0 : 1); c.ayD = c.ayG + (-dem * rC * u / G - c.ayG) * k; }   // g di lato veri, e quelli che il comando chiede (piega)
  }
  if (dir !== 0 && Math.sign(c.u) !== Math.sign(u) && Math.abs(Fx) < Fb && sp < 1.5) c.u = 0;
  // --- quanto segnano e fumano le gomme
  const f = au > 4 && terra ? 1 : 0;
  c.skF = f * Math.max(clamp((c.slipF - 0.2) / 0.15, 0, 1) * 0.7, kb > 0.8 && au > 7 ? 0.35 : 0);
  c.skR = terra ? Math.max(bo, f * (c.hand ? 0.9 : 0), f * clamp((c.slipR - 0.16) / 0.16, 0, 1), f * (kb > 0.8 && au > 7 ? 0.25 : 0), ai && thr > 0.5 ? Math.min(0.8, spin0 * 1.4) : 0) : 0;
}

// scocca: il muso scende frenando e si alza accelerando (fino alla gt62 faceva il contrario); beccheggio e rollio sono molle vive ma smorzate, più ampie sui mezzi alti e lente sui pesanti; ruote dietro che girano da sole
export function assetto(c, dt, thr) {
  const S = c.S, M = c.mo, k2 = M ? 0 : (S.rollK || 1) * clamp((S.h / 0.5) ** 0.5, 0.9, 1.35) * (S.pedal ? 0.25 : S.two ? 0.7 : 1), kP = M ? M.kp : k2, kR = M ? M.kr : k2;   // (gt72) quanto, quanto in fretta e con che rimbalzo lo dice il mezzo (js/molle.js); due ruote come prima
  const w = 9.5 * Math.sqrt(c.kM) * (M ? M.w : 1), z = 2 * (M ? M.z : 0.55) * w, lat = -c.u * c.r, trema = c.boOn ? 0.004 * Math.sin((c.boT || 0) * 55) : 0;
  const pT = clamp((c.lastAx || 0) * 0.0072, -0.075, 0.075) * kP + trema, rT = clamp(lat * 0.0068, -0.082, 0.082) * kR + (c.boOn ? clamp(c.r, -1, 1) * 0.02 * (M ? kR : 1) : 0) + trema * 0.6;
  c.pbV += ((pT - c.bodyPitch) * w * w - z * c.pbV) * dt; c.bodyPitch += c.pbV * dt; c.rbV += ((rT - c.bodyRoll) * w * w - z * c.rbV) * dt; c.bodyRoll += c.rbV * dt;
  c.wheelRot += c.u / S.r * dt; c.rotR += ((c.ws || 0) + (c.hand && c.u > 2 && !c.boOn ? -c.u * 0.92 : 0)) / S.r * dt + (c.wheelSpin > 0.2 && !c.bo ? thr * 40 * dt : 0);
}

// piega di moto, scooter e biciclette: si vede e basta. È quella che tiene in piedi il mezzo coi g di lato che ci sono davvero; metà la detta
// il comando, così la moto scende in piega mentre comincia a curvare e non dopo. Molla smorzata: parte e arriva morbida, senza rimbalzi
export function piega(c, dt) {
  const S = c.S, M = GUIDA.piega + (S.lean ? (S.lean - 0.8) * 0.7 : 0), w = (S.leanW || 8.5) * GUIDA.piegaW, a = Math.atan(0.5 * (c.ayG + c.ayD)), q = a / M, t = a / Math.sqrt(Math.sqrt(1 + q * q * q * q)) * clamp(c.speed / 2.5, c.boOn ? 1 : 0, 1) * (c.hand || c.der > 0 ? 1 - 0.4 * Math.max(c.der, c.hand) : 1);
  c.leanV += ((t - c.lean) * w * w - c.leanV * 2 * w) * dt; c.lean += c.leanV * dt;
}
// impennata: gas e freno insieme in corsa, o Maiusc col gas (da fermi gas e freno fanno la sgommata, vedi sotto). Il gas decide quanto in alto, il
// punto d'equilibrio non si passa mai e ondeggia appena; mollando la ruota scende accompagnata, col freno più in fretta
export function impenna(c, dt, inp, thr, brk) {
  const u = c.u, tira = inp.wh && u > 1.2 && c.gear > 0; let t = tira ? (0.1 + 0.62 * thr) * c.whK : 0; if (tira && u > 22) t *= clamp(1 - (u - 22) / 30, 0.4, 1);
  if (tira) t = Math.min(0.88, t) + 0.018 * Math.sin((c.whT = (c.whT || 0) + dt) * 4.1) + 0.01 * Math.sin(c.whT * 9.7);
  c.whV += ((t - c.wh) * (tira ? 34 : 26) - c.whV * (tira ? 9.5 : 6.5) - (!tira && brk > 0.1 ? 12 * brk : 0)) * dt; c.wh += c.whV * dt;
  if (c.wh <= 0) { if (c.whV < -1.6) c.events.push({ t: 'whland', v: -c.whV }); c.wh = 0; c.whV = Math.max(0, c.whV); }
}
// gas e freno insieme su una moto: sotto i 9 km/h circa è la sgommata (e finché dura), sopra è l'impennata
export const sgommaMoto = (c, brk) => !c.S.pedal && c.gear > 0 && c.wh < 0.05 && brk > 0.3 && Math.abs(c.u) < (c.boOn ? 4 : 2.6);
