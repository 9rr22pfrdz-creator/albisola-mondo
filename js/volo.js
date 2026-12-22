// Sistema di volo (gt59): un solo modello per tutti i velivoli, ad ala fissa e ad ala rotante. Niente three.js: solo numeri, così si
// prova in node. Lo chiama js/car.js (Car.step) al posto della guida, a passi di al più 1/120 s; il velivolo è un Car come gli altri
// (x, y, z, yaw, pitch, bodyRoll, u, v, r, vy, fly) con in più lo stato di volo car.A.
//
// L'idea: la velocità è un vettore, l'assetto è una terna (muso F, cielo U, ala sinistra L). Le ali danno portanza in proporzione
// all'incidenza e al quadrato della velocità, normalizzata sulla velocità di stallo Vs: a Vs con l'incidenza di stallo si regge
// giusto il proprio peso. Da lì vengono da soli rotazione al decollo, stallo, virata che costa velocità, planata a motore spento.
// Quello che è arcade è il pilota: non si comandano le superfici ma quello che si vuole ottenere, e il velivolo ci arriva coi suoi tempi.
//   modo facile (A.free = false): la levetta chiede inclinazione e angolo di salita; lasciata, il velivolo si raddrizza e va in piano.
//     Non va in stallo, richiama da sé vicino a terra, si posa piano
//   modo libero (A.free = true): la levetta chiede rollio e richiamata; lasciata, tiene la rotta che ha. Tonneau, looping, stallo veri
//
// Ingressi (inp): pitch -1..1 (positivo = muso su, levetta indietro), roll -1..1 (positivo = a destra), yaw -1..1 (positivo = a destra),
// thr 0..1 (GAS premuto), brk 0..1 (FRENO premuto). La manetta resta dove la si lascia: GAS la alza, FRENO la abbassa (A.lev 0..1), così
// il pollice destro riposa e resta libero per guardarsi attorno. A manetta a zero il FRENO frena le ruote, e in volo apre gli aerofreni.
// Sull'elicottero invece GAS sale e FRENO scende finché li si tiene; lasciati tutti e due, tiene la quota.
import { scampo, scampoEli, invito } from './scampo.js?v=gt59';
const G = 9.81, clamp = (v, a, b) => (v > a ? (v < b ? v : b) : a), mix = (a, b, k) => a + (b - a) * k, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- le macchine. Velocità in m/s, accelerazioni in m/s², angoli in radianti.
// vmax massima in piano; vs stallo; vr rotazione; acc spinta da fermi (dry: senza postbruciatore); tk quanto cala con la velocità
// (elica tanto, turbina poco); ki resistenza delle ali cariche; as incidenza di stallo; nm carico massimo; pr rollio (rad/s), ar quanto
// è pronto a rispondere; fi inclinazione massima in modo facile; gu, gd angoli di salita e discesa in modo facile; brk frenata a terra;
// cei quota massima; fl quanto è decisa la richiamata; ta assetto da fermo (ruotino di coda); wb passo del carrello; tr carreggiata;
// span apertura; up altezza; len lunghezza; ruvido: 0 va dappertutto, 1 l'erba sì ma i campi lo rovinano, 2 solo asfalto
export const VOLO = {
  rondine: { vmax: 60, vs: 21, vr: 25, acc: 5.4, tk: 0.65, ki: 0.1, as: 0.27, nm: 3.6, pr: 1.3, ar: 4.5, fi: 0.9, gu: 0.36, gd: 0.34, brk: 4.2, cei: 1500, fl: 0.62, ta: 0.02, wb: 1.7, tr: 1.2, span: 10.4, len: 7.4, up: 2.7, ruvido: 0, eng: 0.25 },
  saetta: { vmax: 105.6, vs: 27, vr: 33, acc: 6.8, tk: 0.62, ki: 0.13, as: 0.3, nm: 8, pr: 4.4, ar: 9, fi: 1.15, gu: 0.7, gd: 0.75, brk: 4.6, cei: 2500, fl: 0.65, ta: 0.2, wb: 4.2, tr: 1.05, span: 7.6, len: 6.6, up: 2.2, ruvido: 0, eng: 0.18 },
  gabbiano: { vmax: 113, vs: 34, vr: 40, acc: 5.8, tk: 0.62, ki: 0.15, as: 0.26, nm: 3.2, pr: 0.95, ar: 3, fi: 0.85, gu: 0.38, gd: 0.32, brk: 4.6, cei: 2500, fl: 0.7, ta: 0.0, wb: 5.2, tr: 2.5, span: 17, len: 13.6, up: 4.7, ruvido: 1, eng: 0.4, gear: true },
  falco: { vmax: 260, vs: 55, vr: 65, acc: 9.8, dry: 7.4, tk: 0.25, ki: 0.2, as: 0.36, nm: 8.5, pr: 4, ar: 8, fi: 1.36, gu: 0.95, gd: 0.85, brk: 6.2, cei: 3000, fl: 0.55, ta: 0.0, wb: 5.0, tr: 1.45, span: 9.2, len: 14.6, up: 4.4, ruvido: 2, eng: 0.7, gear: true, chute: true, jet: true },
  albatro: { vmax: 58.3, vs: 22, vr: 26, acc: 5.1, tk: 0.65, ki: 0.1, as: 0.27, nm: 3.4, pr: 1.1, ar: 3.6, fi: 0.85, gu: 0.34, gd: 0.32, brk: 2, cei: 1500, fl: 0.6, ta: 0.0, wb: 3, tr: 2.2, span: 11, len: 8.6, up: 3.8, ruvido: 0, eng: 0.3, float: true },
  // elicotteri: vb, vl velocità indietro e di lato; su, giu velocità verticali; ti inclinazione massima; ya imbardata (rad/s); ro raggio del
  // rotore, hr sua quota; ac quanto è pronto a cambiare velocità; sp secondi per mandare il rotore a regime
  libellula: { heli: true, vmax: 61, vb: 12, vl: 14, su: 9, giu: 8, ti: 0.5, ya: 1.5, ac: 0.75, ar: 5.5, ro: 3.9, hr: 2.55, cei: 1200, wb: 1.9, tr: 1.8, span: 2, len: 8.6, up: 2.7, eng: 0.4, sp: 2.6, ruvido: 0 },
  calabrone: { heli: true, vmax: 72, vb: 12, vl: 12, su: 8, giu: 7, ti: 0.42, ya: 0.95, ac: 0.5, ar: 3, ro: 6.6, hr: 4.0, cei: 1200, wb: 4.6, tr: 2.5, span: 2.6, len: 15, up: 4.4, eng: 0.6, sp: 4, ruvido: 0 },
};

// stato di volo nuovo, fermo a terra
const nuovo = () => ({
  F: [0, 0, 1], U: [0, 1, 0], V: [0, 0, 0], W: [0, 0, 0],   // muso, cielo, velocità, velocità angolare comandata (rollio, richiamata, imbardata)
  lev: 0, eng: 0, ab: 0, air: 0, gear: 1, gearT: 1, flap: 0, chute: 0, chT: 0, spool: 0, n: 1, al: 0, stall: 0, buf: 0, h: 0, vsi: 0, edge: 0, free: false, nose: 0,
  st: { p: 0, r: 0, y: 0 }, near: [], nx: 1e9, nz: 1e9, ny: 1e9, drop: 0, strain: 0, t: 0, solo: false, flying: 0, roof: null, rgh: 0,
});
export const VMARGIN = 370;   // margine dal bordo del mondo, oltre allo spazio che serve per girarsi

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; };
export const leftOf = (A) => cross(A.U, A.F);
// gira la terna della velocità angolare w (nel mondo) per dt, e la tiene ortogonale
function turn(A, w, dt) {
  const a = Math.hypot(w[0], w[1], w[2]) * dt;
  if (a > 1e-9) {
    const k = dt / a, x = w[0] * k, y = w[1] * k, z = w[2] * k, s = Math.sin(a), c = Math.cos(a);
    for (const v of [A.F, A.U]) { const d = (x * v[0] + y * v[1] + z * v[2]) * (1 - c), cx = y * v[2] - z * v[1], cy = z * v[0] - x * v[2], cz = x * v[1] - y * v[0]; v[0] = v[0] * c + cx * s + x * d; v[1] = v[1] * c + cy * s + y * d; v[2] = v[2] * c + cz * s + z * d; }
  }
  norm(A.F); const d = dot(A.F, A.U); for (let i = 0; i < 3; i++) A.U[i] -= A.F[i] * d; norm(A.U);
}
// terna da rotta, beccheggio e inclinazione (positiva a destra), e ritorno: gli stessi angoli con cui il gioco mette in posa i veicoli
export function setPose(A, yaw, pitch, bank) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), cb = Math.cos(bank), sb = Math.sin(bank);
  A.F[0] = sy * cp; A.F[1] = sp; A.F[2] = cy * cp;
  const u0 = [-sy * sp, cp, -cy * sp], r = [-cy, 0, sy]; for (let i = 0; i < 3; i++) A.U[i] = u0[i] * cb + r[i] * sb;
}
function pose(car, A) {
  const F = A.F, L = leftOf(A), cp = Math.hypot(F[0], F[2]);
  if (cp > 0.02) { car.yaw = near2(Math.atan2(F[0], F[2]), car.yaw); car.pitch = Math.atan2(F[1], cp); car.bodyRoll = Math.atan2(-L[1], A.U[1]); }
  else { car.pitch = Math.atan2(F[1], cp); const y = Math.atan2(F[0], F[2]); car.yaw = near2(y, car.yaw); car.bodyRoll = Math.atan2(-L[1], A.U[1]); }
  car.bank = -car.bodyRoll; car.bodyPitch = 0;
}
const near2 = (a, b) => { while (a - b > Math.PI) a -= 2 * Math.PI; while (a - b < -Math.PI) a += 2 * Math.PI; return a; };   // la rotta non salta di un giro: chi la legge fa differenze

export const voloOf = (car) => car.A || (car.A = nuovo());
// a terra e fermo (Car.place): stato nuovo, l'assetto lo dà il terreno
export function placeVolo(car) {
  const f = car.A && car.A.free; car.A = nuovo(); car.A.free = !!f; const P = car.S.volo; car.A.nose = P.ta || 0; setPose(car.A, car.yaw, car.A.nose, 0); car.pitch = car.A.nose; car.bank = 0; car.v = car.vy = 0;
}
// già in volo: per riprendere una partita, per chi salta fuori e per le prove
export function startAir(car, x, y, z, yaw, speed) {
  const P = car.S.volo; car.place(x, z, yaw); const A = car.A; car.y = y; car.fly = car.air = true; setPose(A, yaw, 0.03, 0); A.lev = P.heli ? 0 : 0.7; A.eng = P.heli ? 0.6 : 0.7; A.spool = 1; A.gear = A.gearT = P.gear ? 0 : 1;
  const v = speed ?? (P.heli ? 0 : P.vs * 1.7); A.V = [Math.sin(yaw) * v, 0, Math.cos(yaw) * v]; A.flying = 9; car.u = v; pose(car, A);
}
export const kmhOf = (car) => (car.A && car.fly ? Math.hypot(...car.A.V) : Math.abs(car.u)) * 3.6;

// ---- il mondo sotto: la superficie guidabile, l'acqua, i tetti piani
const ACQUA = -0.35;
function under(car, A, x, z, y) {
  let g = car.w.surfaceAt(x, z, y + 1.5); const wet = g < ACQUA; if (wet) g = 0;
  A.wet = wet; A.roof = null;
  for (const c of A.near) if (c.r && c.y1 !== undefined && c.y1 > g && c.y1 < y + 0.6 && c.bb && x > c.bb[0] && x < c.bb[2] && z > c.bb[1] && z < c.bb[3] && inRing(x, z, c.r)) { g = c.y1; A.roof = c; A.wet = false; }
  return g;
}
function inRing(x, z, r) { let k = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) k = !k; } return k; }
// distanza di (x, z) dal bordo dell'anello, col verso per uscirne
function ringDist(x, z, r) {
  let b = 1e9, bx = 0, bz = 0;
  for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const ax = r[j * 2], az = r[j * 2 + 1], dx = r[i * 2] - ax, dz = r[i * 2 + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < b) { b = d; bx = px; bz = pz; } }
  return [b, bx, bz];
}

export function stepVolo(car, dt, inp) {
  const S = car.S, P = S.volo, A = car.A || (placeVolo(car), car.A), w = car.w;
  A.t += dt; car.T = (car.T || 0) + dt;
  const I = A.st, k = Math.min(1, dt * 9), ip = A.solo ? 0 : clamp(+inp.pitch || 0, -1, 1), ir = A.solo ? 0 : clamp(+inp.roll || 0, -1, 1), iy = A.solo ? 0 : clamp(+inp.yaw || 0, -1, 1);
  I.p += (ip - I.p) * k; I.r += (ir - I.r) * k; I.y += (iy - I.y) * k;
  const vuoto = inp.pitch === undefined && !car.fly; if (vuoto) { A.lev = 0; A.on = 0; }   // sceso il pilota (gli ingressi del volo non arrivano): motore al minimo e freno tirato, non riparte da solo
  const thr = A.solo ? 0 : clamp(+inp.thr || 0, 0, 1), brk = vuoto && !P.heli ? 0.5 : A.solo ? 0 : clamp(+inp.brk || 0, 0, 1), pw = clamp(car.power ?? 1, 0, 1);
  // gli ingombri vicini: si rileggono quando ci si è spostati, non a ogni passo
  if (Math.abs(car.x - A.nx) + Math.abs(car.z - A.nz) > 5 || Math.abs(car.y - A.ny) > 12 || A.t - (A.nt || 0) > 0.5) {
    A.nx = car.x; A.nz = car.z; A.ny = car.y; A.nt = A.t; A.near.length = 0; const g = w.groundAt(car.x, car.z);
    if (car.y - g < 120) w.nearColliders(car.x, car.z, Math.max(P.len, P.span, (P.ro || 0) * 2) / 2 + 8, A.near);
    A.cavi = w.caviNear && car.y - g < 90 ? w.caviNear(car.x, car.z, 40) : null;
  }
  if (P.heli) heliStep(car, A, P, dt, thr, brk, pw);
  else wingStep(car, A, P, dt, thr, brk, pw, inp);
  if (car.sink) { car.sink += dt; const g = w.groundAt(car.x, car.z); car.y = Math.max(-car.sink * 0.45, g - 0.4); car.pitch += (-0.16 - car.pitch) * Math.min(1, dt * 0.5); car.u *= 1 - Math.min(1, dt); }
  if (!(car.fly && Math.abs(car.x) < 1e6)) guard(car, A);
  // giri per suoni ed eliche
  const e = P.heli ? A.spool * (0.82 + 0.1 * A.eng) : A.eng * (0.75 + 0.25 * clamp(Math.hypot(...A.V) / P.vmax, 0, 1));
  const rT = A.off ? 0 : S.idle + (S.redline - S.idle) * clamp(e, 0, 1); car.rpm += (rT - car.rpm) * Math.min(1, dt * 4);
  car.wheelRot += car.rpm / 60 * Math.PI * 2 * dt; car.gear = 1; car.slipF = car.slipR = car.wheelSpin = car.lean = car.inWater = 0; car.steer = -I.r * 0.3; car.air = !!car.fly;
}
// numeri impossibili (un urto mal messo): si torna fermi dove si era, mai un velivolo a NaN in giro per il mondo
function guard(car, A) {
  if (Number.isFinite(car.x + car.y + car.z + car.yaw + car.pitch + car.bodyRoll + car.u + A.V[0] + A.V[1] + A.V[2] + A.F[0] + A.U[1])) { if (!car.fly) { A.lx = car.x; A.ly = car.y; A.lz = car.z; } return; }
  car.fly = car.air = false; car.yaw = 0; car.place(A.lx || 0, A.lz || 0, 0);
}

// ================================================================ ala fissa
function wingStep(car, A, P, dt, thr, brk, pw, inp) {
  // manetta, motore, postbruciatore, aerofreni
  A.lev = clamp(A.lev + (thr * 0.95 - brk * (A.lev > 0 ? 1.7 : 0)) * dt, 0, 1);
  if (A.off || car.sink) A.lev = 0;
  if (A.edge && P.jet) A.lev = Math.min(A.lev, 0.8);
  A.eng += (A.lev - A.eng) * Math.min(1, dt / P.eng);
  A.ab += ((P.dry && A.lev > 0.93 && A.eng > 0.8 && pw > 0.5 ? 1 : 0) - A.ab) * Math.min(1, dt * 3);
  A.air += (Math.max(brk > 0.2 && A.lev < 0.05 ? brk : 0, car.fly && A.ik ? A.ik * clamp((Math.hypot(...A.V) / A.vr - 1.06) * 5, 0, 1) : 0) - A.air) * Math.min(1, dt * 4);
  if (car.fly) return flyStep(car, A, P, dt, thr, brk, pw);
  if (P.float && (car.w.groundAt(car.x, car.z) <= ACQUA || car.sink)) return seaStep(car, A, P, dt, thr, brk, pw, inp);
  if (car.sink) return;
  groundStep(car, A, P, dt, thr, brk, pw, inp);
}
const push = (P, A, V, pw) => { const a = P.dry ? mix(P.dry, P.acc, A.ab) : P.acc; return A.off ? 0 : a * A.eng * pw * Math.max(0, 1 - P.tk * V / P.vmax); };   // spinta (m/s²)
const drag = (P, V) => P.acc * (1 - P.tk) * (V / P.vmax) ** 2;   // resistenza dell'aria: a vmax è pari alla spinta

// sull'acqua coi galleggianti: come una barca (js/car.js, stepBoat), col gas della manetta; oltre la velocità di rotazione si alza
function seaStep(car, A, P, dt, thr, brk, pw, inp) {
  car.S.vmax = P.vr + 7; car.stepBoat(dt, { ...inp, thr: Math.min(1, A.eng * pw * 1.2), brk: car.u > 0.5 ? brk : brk * 0.1, steer: A.solo ? 0 : clamp((inp.roll || 0) + (inp.yaw || 0) + (inp.steer || 0), -1, 1) });
  A.wet = true; A.h = 0; A.vsi = 0; A.flying = 0; setPose(A, car.yaw, car.pitch, -car.bodyRoll);
  if (car.u > P.vr && A.lev > 0.4 && !car.ashore && !car.sink && (!A.free || A.st.p > 0.1 || car.u > P.vr * 1.12)) lift(car, A, P, 0);
}
function lift(car, A, P, roll) {
  const p = P.as * 0.8 * Math.min(1, (P.vs / Math.max(1, car.u)) ** 2 * 1.35); setPose(A, car.yaw, car.pitch + Math.max(0, p - A.nose * 0), roll);
  A.V = [Math.sin(car.yaw) * car.u, Math.max(0.6, car.u * Math.sin(car.pitch - A.nose)), Math.cos(car.yaw) * car.u]; A.W = [0, 0, 0]; car.y += 0.05; car.fly = car.air = true; A.flying = 0; A.sale = 1; A.ik = 0; A.chute = 0; A.n = 1; car.events.push({ t: 'takeoff' }); pose(car, A);
}

// ---- rullaggio, corsa di decollo, frenata
function groundStep(car, A, P, dt, thr, brk, pw, inp) {
  const w = car.w; let u = car.u, st = A.solo ? 0 : clamp((inp.roll || 0) * 1 + (inp.yaw || 0), -1, 1);
  // modo facile, in corsa su una pista a levetta ferma: tiene la mezzeria; atterrati a manetta chiusa frena da sé, più forte se la pista sta per finire
  let forte = 1; if (!A.free && !A.solo && u > (A.fre && !thr ? 0.6 : 9) && Math.abs(st) < 0.12) { const q = invito(car, A, P, u, true); if (q) { st = q.x; if (((A.fre && u < 9) || A.flying > 3) && !thr && A.lev < 0.5) { A.fre = 1; A.lev = Math.max(0, A.lev - 1.5 * dt); brk = 1; forte = clamp(u * u / (2 * Math.max(15, q.resta - 35)) / P.brk, 1, 1.7); } else A.fre = 0; } } else A.fre = 0;
  A.gear = A.gearT = 1; A.wet = false;
  // sul molle (campi, spiaggia) si rotola peggio; i più pesanti ci si rovinano
  const soft = w.sodo ? w.sodo(car.x, car.z) : 0; A.rgh += (soft - A.rgh) * Math.min(1, dt * 5);
  const roll = G * [0.018, 0.045, P.ruvido ? 0.16 : 0.08][soft], V = Math.abs(u);
  if (soft > 0 && P.ruvido >= 3 - soft && V > 14) { A.strain += dt * V; if (A.strain > 34) { A.strain = 0; car.events.push({ t: 'duro', v: 3 + V * 0.06, r: 1 }); } }
  const back = brk > 0.5 && A.lev < 0.02 && u < 0.4 && !thr;   // fermo e col freno giù: due uomini lo spingerebbero indietro
  let a = push(P, A, V, pw) - G * Math.sin(car.pitch - A.nose), stop = roll + (brk > 0 && !back ? P.brk * brk * forte * [1, 0.75, 0.6][soft] : 0) + (A.lev < 0.02 && V > 1 ? 0.25 : 0);
  if (P.chute) { if (A.lev < 0.05 && u > 24 && A.flying > 0 && brk > 0.2 && !A.chute) { A.chute = 0.01; car.events.push({ t: 'paracadute' }); } if (A.chute) { A.chute = Math.min(1, A.chute + dt * 1.6); if (u < 7 || A.lev > 0.1) { A.chute = 0; A.flying = 0; car.events.push({ t: 'sgancio' }); } } }
  a -= drag(P, V) * Math.sign(u) + 0.0016 * A.chute * u * u + 0.0009 * A.air * u * V;
  if (A.lev > 0.02 && A.lev < 0.45 && u > 0) a = Math.min(a, clamp((A.lev * 45 - u) * 1.2, -1.5, 9));   // rullaggio: con poca manetta si va piano e la velocità resta quella, senza dover frenare di continuo
  // modo facile, accanto a una pista: a manetta tutta avanti si rulla lo stesso piano finché non si è sull'asse con abbastanza pista davanti
  if (A.free || A.solo || P.float || A.lev < 0.02) A.passo = 0; else if (V < 12) A.passo = passo(car, P, pw);
  if (A.passo) { a = Math.min(a, clamp((9 - 3 * Math.abs(st) - u) * 1.2, -3, 9)); if (A.lev > 0.45 && A.t - (A.passoT ?? -9) > 7) { A.passoT = A.t; car.events.push({ t: 'passo', corta: A.passo > 1 }); } }
  if (back) u += clamp(-1.3 - u, -1.2 * dt, 1.2 * dt);
  else { u += a * dt; const s = stop * dt; u = Math.abs(u) <= s && Math.abs(a) < stop ? 0 : u - Math.sign(u) * Math.min(Math.abs(u), s); }
  if (!thr && A.lev < 0.02 && Math.abs(u) < 0.05 && !back) u = 0;
  car.steer = -st * 0.5; const rT = -st * Math.min(Math.abs(u) / Math.max(1.6, P.wb * 0.75), 3.4 / Math.max(3, Math.abs(u))) * Math.sign(u || 1);
  car.r += (rT - car.r) * Math.min(1, dt * 5); car.u = u; car.v = 0;
  const x0 = car.x, z0 = car.z, y0 = car.y; car.yaw += car.r * dt; const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); car.x += fx * u * dt; car.z += fz * u * dt;
  // contatto delle ruote
  const pwb = Math.max(1, P.wb / 2), ps = P.tr / 2, y = car.y, hs = (x, z) => w.surfaceAt(x, z, y), hF = hs(car.x + fx * pwb, car.z + fz * pwb), hB = hs(car.x - fx * pwb, car.z - fz * pwb), hR = hs(car.x - fz * ps, car.z + fx * ps), hL = hs(car.x + fz * ps, car.z - fx * ps), g = (hF + hB + hR + hL) / 4;
  if (g < ACQUA && car.y < 0.4) { if (!P.float) { car.sink = 0.01; A.off = true; car.events.push({ t: 'crash', v: Math.min(5, V), how: 'mare', soft: true }); return; } car.y = 0; car.vy = 0; return; }
  if (Math.max(hF, hB, hR, hL) > y + 0.75) { car.x = x0; car.z = z0; if (V > 2) car.events.push({ t: 'hit', v: V, o: P.len / 2 * Math.sign(u), nx: -fx * Math.sign(u), nz: -fz * Math.sign(u), rad: 0.8, c: null }); car.u *= -0.1; return; }
  const vg = clamp((g - A.gy) / dt || 0, -30, 30); A.gy = g;
  if (car.y > g + 0.02 || vg < car.vy - G * dt * 3) { car.vy -= G * dt * (1 - Math.min(0.95, (u / P.vs) ** 2 * 0.5)); car.y += car.vy * dt; if (car.y <= g) { if (car.vy < -4) car.events.push({ t: 'duro', v: -car.vy }); car.y = g; car.vy = vg; } }
  else { car.y = g; car.vy = vg; }
  // assetto: il pendio, più il ruotino di coda che si alza in corsa e la rotazione
  const ptT = Math.atan2(hF - hB, pwb * 2), rlT = Math.atan2(hR - hL, ps * 2), vr = P.vr, ask = A.free ? A.st.p > 0.12 : A.lev > 0.5 && A.st.p > -0.4;
  let nT = (P.ta || 0) * (1 - sst(vr * 0.35, vr * 0.7, V)); const rot = u > vr * 0.98 && ask && A.lev > 0.2; if (rot) nT = P.as * (A.free ? 0.55 + 0.35 * A.st.p : 0.78);
  A.nose += clamp(nT - A.nose, -0.5 * dt, 0.34 * dt); const ks = Math.min(1, dt * 12);
  car.pitch += (ptT + A.nose - car.pitch) * (rot ? 1 : ks); car.bodyRoll += (-rlT - car.bodyRoll) * ks + (Math.random() - 0.5) * 0.004 * soft * Math.min(1, V / 10);
  A.flap += ((A.lev > 0.2 || V > 20 ? 0.5 : 0) - A.flap) * Math.min(1, dt * 1.5); A.al = A.nose; A.stall = 0; A.h = 0; A.vsi = 0; A.edge = 0;
  setPose(A, car.yaw, car.pitch, -car.bodyRoll); A.V = [fx * u, 0, fz * u];
  // si stacca: portanza più che pari al peso
  if (rot && (u / P.vs) ** 2 * A.nose / P.as > 1.02) return lift(car, A, P, -car.bodyRoll);
  if (car.y > g + 0.6 && u > P.vs * 0.5) { A.V[1] = car.vy; car.fly = car.air = true; car.events.push({ t: 'takeoff', fall: true }); return; }
  // urti a terra: fusoliera come i veicoli di strada, le ali contro i muri
  car.collide(); wingGround(car, A, P);
}
// rullaggio (modo facile): 0 via libera, 1 accanto a una pista ma non in asse, 2 in asse ma con meno pista davanti di quella che serve per staccarsi
function passo(car, P, pw) {
  let r = 0; const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  for (const p of car.w.piste || []) {
    const l = Math.hypot(p.bx - p.ax, p.bz - p.az), ux = (p.bx - p.ax) / l, uz = (p.bz - p.az) / l, s = (car.x - p.ax) * ux + (car.z - p.az) * uz, off = Math.abs((car.x - p.ax) * uz - (car.z - p.az) * ux), c = fx * ux + fz * uz;
    if (s < -150 || s > l + 150 || off > 130) continue; if (off > p.w / 2 + 3 || Math.abs(c) < 0.93) { r = r || 1; continue; }
    if ((c > 0 ? l - s : s) > 0.7 * (P.vr * P.vr - car.u * car.u) / (P.acc * Math.max(0.3, pw))) return 0; r = 2;
  }
  return r;
}
// le punte delle ali contro palazzi e muri mentre si rulla: si ferma e si gira via
function wingGround(car, A, P) {
  const v = Math.abs(car.u); if (v < 0.3) return; const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), h = P.span / 2 - 0.2, y = car.y + (P.up > 2.5 && !P.jet ? 1.6 : 1);
  for (const s of [-1, 1]) {
    const x = car.x + fz * h * s, z = car.z - fx * h * s, q = touch(car, A, x, y, z, 0.25); if (!q || q.small) continue;
    if (v > 2) car.events.push({ t: 'hit', v: Math.min(14, v), o: 0, nx: q.nx, nz: q.nz, rad: 1, c: null }); car.u *= -0.15; car.r += -s * Math.min(1, v * 0.1); car.x += q.nx * 0.1; car.z += q.nz * 0.1; A.lev = 0; return;
  }
}

// ---- in volo
function flyStep(car, A, P, dt, thr, brk, pw) {
  const w = car.w, F = A.F, U = A.U, V = A.V, I = A.st, v = Math.max(0.5, Math.hypot(V[0], V[1], V[2])), Vh = [V[0] / v, V[1] / v, V[2] / v], R = leftOf(A).map((q) => -q);
  A.flying += dt; A.roof = null;
  const uu = dot(Vh, U), uf = dot(Vh, F), ur = dot(Vh, R), al = Math.atan2(-uu, uf), be = Math.asin(clamp(ur, -1, 1));   // incidenza e derapata
  const gam = Math.asin(clamp(Vh[1], -1, 1)), q2 = (v / P.vs) ** 2, bank = Math.atan2(-R[1], U[1]);
  const floor = under(car, A, car.x, car.z, car.y), h = car.y - floor; A.h = h; A.vsi = V[1];
  // ---- quello che si vuole: inclinazione o rollio, richiamata
  let pc = 0, nc = 1, x = I.r, y = I.p; const edge = edgeOf(car, A, P, v, Vh);
  if (A.solo) { x = A.solo.x; y = A.solo.y; }
  let free = A.free && !A.solo && !edge;
  if (free) {
    A.ik = 0; pc = x * P.pr * clamp(v / P.vs / 1.3, 0.25, 1);
    const n0 = clamp(U[1] * Math.sqrt(Math.max(0, 1 - Vh[1] * Vh[1])) + (Vh[1] * dot(Vh, U)), -1, 1);   // il carico che tiene dritta la traiettoria, com'è messo adesso
    nc = y >= 0 ? n0 + y * (P.nm - n0) : n0 + y * (P.nm * 0.45 + n0);
  } else {
    if (edge) x = edge * 0.95;
    // non si chiede più di quanto le ali reggano a questa velocità: è quello che evita lo stallo in virata
    const nav = Math.min(P.nm, 0.86 * q2), fm = Math.min(P.fi, Math.acos(clamp(1 / Math.max(1.02, nav), 0, 1)));
    // davanti a colline, case, alberi e cavi: js/scampo.js dice se bisogna salire o girare (dieci volte al secondo)
    if (!A.solo && A.flying > 0.8) { if (!(A.t - (A.scT ?? -9) < 0.1)) { A.scT = A.t; A.sc = scampo(car, A, P, v, bank, x, y, fm, P.acc * pw * Math.max(0, 1 - P.tk * v / P.vmax) - drag(P, v) - P.ki * G, floor, edge); } } else A.sc = null;
    // tolta manetta davanti a una pista, a levetta ferma: ci si mette da soli in asse e sul sentiero (js/scampo.js)
    if (!A.solo && !edge && A.lev < 0.5 && h < 600 && A.flying > 6) { if (!(A.t - (A.inT ?? -9) < 0.1)) { A.inT = A.t; A.inv = invito(car, A, P, v, false); } } else A.inv = null;
    // (già in asse e quasi arrivati non si scarta di lato per un ostacolo: ci si passa sopra)
    const iv = A.inv, ik = iv ? sst(0.5, 0.15, Math.max(Math.abs(x), Math.abs(y))) : 0; if (ik) x = mix(x, iv.x, ik);
    const sc = A.sc; if (sc && sc.gira && !(ik > 0.5 && iv.s > -1200 && Math.abs(iv.x) < 0.35)) x = sc.x; if (sc && sc.gas && pw > 0.5) A.lev = Math.max(A.lev, Math.min(1, A.lev + 1.3 * dt));
    let bT = x * fm; if (sc) bT = clamp(bT, -mix(1.4, 0.8, sc.k), mix(1.4, 0.8, sc.k)); if (h < 14) bT *= clamp(h / 14, 0.12, 1);   // rasoterra niente ali giù
    const db = near2(bT - bank, 0); pc = clamp(db * P.ar * 0.55, -P.pr, P.pr) * (Math.abs(bank) > 1.9 ? 1.3 : 1);
    let gT = y >= 0 ? y * P.gu : y * P.gd;
    const pend = h < 30 ? clamp((Math.max(0, w.surfaceAt(car.x + V[0], car.z + V[2], car.y + 1.5)) - floor) / Math.max(8, Math.hypot(V[0], V[2])), -0.07, 0) : 0, lesto = clamp(v / 36, 1, 1.7);   // quanto scende il terreno nel prossimo secondo; chi arriva veloce si posa più svelto, o la pista non basta
    // appena decollati, a manetta su e levetta ferma: si sale piano da sé fino a settanta metri, sopra tetti e viadotti in fondo alla pista
    if (A.sale) { if (h > 70 || y < -0.15 || A.lev < 0.6) A.sale = 0; else gT = Math.max(gT, Math.min(0.42, P.gu * 0.8)); }
    const en = sst(1.08, 1.45, v / P.vs); if (gT > 0) gT *= en;   // piano non si sale: prima la velocità
    if (v < P.vs * 1.18 && h > 1) gT = Math.min(gT, -clamp((1.18 - v / P.vs) * 1.6, 0, 0.3));
    if (car.y > P.cei - 150) gT = Math.min(gT, clamp((P.cei - car.y) / 150, -0.2, 1) * P.gu);
    // manetta chiusa, vicino a terra e levetta ferma: si posa da sé, invece di galleggiare in piano finché finisce la pista
    if ((A.lev < 0.12 || (ik > 0.5 && h < 14)) && h < 30 && !A.solo) gT -= sst(30, 12, h) * Math.max(0, 1 - Math.abs(y) * 1.6) * Math.asin(clamp((Math.min((h * P.fl * 0.45 + 0.7) * lesto, v * 0.07) - pend * v) / v, 0, 0.9));
    if (ik && h > 9) gT = mix(gT, -iv.g, ik);
    A.ik = ik; if (ik) { A.vr = P.vs * (1.3 + clamp(-iv.s / 3000, 0, 0.5)); if (h < 14 || v > A.vr) A.lev = Math.max(0, A.lev - 0.6 * ik * dt); }   // e alla velocità giusta: manetta e aerofreni
    // richiamata vicino a terra. Con la manetta sopra la metà non si sta atterrando: si resta a pelo, a quattro metri, senza toccare
    // (rispetto al terreno: su una pista che scende si scende con lei, invece di galleggiarci sopra fino in fondo)
    let vm = pend * v - (h * P.fl + 0.75 * lesto); if (A.lev > 0.5 && !A.solo && A.flying > 2) vm = (4 - h) * P.fl;
    if (sc && sc.su > gT) gT += (sc.su - gT) * sc.k * (0.35 + 0.65 * sst(1.12, 1.4, v / P.vs));
    if (v * Math.sin(gT) < vm) gT = Math.asin(clamp(vm / v, -0.95, 0.9));
    const gd = clamp((gT - gam) * (sc ? 1.9 + 1.4 * sc.k : 1.9), -0.8, sc ? 1.2 + 0.8 * sc.k : 1.2) * Math.min(1.3, 34 / v + 0.45), cb = Math.max(0.2, Math.cos(bank));
    nc = Math.abs(bank) > 1.75 ? 0.3 : clamp((v * gd / G + Math.cos(gam)) / cb, -1, P.nm);
  }
  nc = clamp(nc, -P.nm * 0.45, P.nm);
  // ---- incidenza che serve, entro lo stallo (in modo libero, piano, si può passare: si stalla)
  const aL = P.as * (free ? mix(1.3, 0.97, sst(1.1, 1.5, v / P.vs)) : 0.93); let ac = clamp(P.as * nc / Math.max(0.05, q2), -aL * 0.6, aL);
  // ---- portanza: lineare fino allo stallo, poi le ali mollano
  const aa = Math.abs(al), sg = Math.sign(al) || 1; let cl = aa <= P.as ? al / P.as : sg * mix(1, 0.5, sst(P.as, P.as * 1.5, aa)); if (aa > 1.2) cl *= Math.max(0, Math.cos(aa));
  const stall = sst(P.as * 0.98, P.as * 1.3, aa) * clamp(v / P.vs, 0, 1); A.stall += ((h > 1 ? Math.max(stall, free && v < P.vs * 1.05 ? 0.4 : 0) : 0) - A.stall) * Math.min(1, dt * 6);
  let n = clamp(q2 * cl, -P.nm * 0.6, P.nm * 1.08);
  const ge = h < P.span * 0.6 ? 1 + 0.12 * (1 - h / (P.span * 0.6)) : 1;   // effetto suolo
  const ld = [U[0] - Vh[0] * uu, U[1] - Vh[1] * uu, U[2] - Vh[2] * uu]; norm(ld); const nl = n * ge * G;
  const T = push(P, A, v, pw) + (A.sc && A.sc.gas && pw > 0.5 ? A.sc.k * 4 * sst(2.2, 1.5, v / P.vs) : 0) + (A.ik && A.lev < 0.5 && pw > 0.5 && h > 6 ? A.ik * 4 * sst(1.04, 0.94, v / A.vr) : 0), side = -G * 2.2 * q2 * clamp(be, -0.5, 0.5) / (1 + q2 * 0.12);
  const gearD = P.gear ? A.gear * 0.35 * q2 * 0.35 : 0, D = drag(P, v) + P.ki * G * Math.abs(n) ** 1.6 / Math.max(0.3, q2) ** 0.8 + stall * G * 0.45 * Math.min(2, q2) + A.air * Math.min(4.5, 0.55 * q2) + gearD + Math.abs(be) * G * 0.4 * Math.min(4, q2);
  const thin = car.y > P.cei ? (car.y - P.cei) * 0.012 : 0;
  const a = [0, 0, 0]; for (let i = 0; i < 3; i++) a[i] = ld[i] * nl + F[i] * T - Vh[i] * D + R[i] * side; a[1] -= G + Math.max(0, V[1]) * Math.min(1.5, thin);
  A.n = n;
  // ---- la terna gira con la traiettoria (è quello che fa «volare» il velivolo invece di trascinarlo), più i comandi
  const vf = Math.max(v, P.vs * 0.55), pr = cross(V, a), kp = 1 / (vf * vf), wx = pr.map((q) => q * kp), wp = dot(wx, R), wy = -dot(wx, U);
  const lag = Math.min(1, dt * P.ar), auth = clamp(v / P.vs, 0, 1);
  A.W[0] += (pc * auth - A.W[0]) * lag;
  A.W[1] += (clamp((ac - al) * P.ar * 0.9, -2.2, 2.2) * Math.max(0.35, auth) - A.W[1]) * Math.min(1, dt * P.ar * 2.2);
  A.W[2] += (clamp(be * 3.2, -1.2, 1.2) + (free ? I.y * 0.35 : I.y * 0.12) - A.W[2]) * lag * 1.5;
  let rl = A.W[0]; if (free && stall > 0.5) { A.drop += (Math.random() - 0.5) * dt * 14; A.drop *= 1 - dt * 0.8; rl += clamp(A.drop, -1.1, 1.1) * stall; } else A.drop *= 1 - Math.min(1, dt * 3);
  const om = [0, 1, 2].map((i) => F[i] * rl + R[i] * (wp + A.W[1]) - U[i] * (wy + A.W[2]));
  turn(A, om, dt);
  for (let i = 0; i < 3; i++) V[i] += a[i] * dt;
  const vm = P.vmax * 1.35, v1 = Math.hypot(V[0], V[1], V[2]); if (v1 > vm) for (let i = 0; i < 3; i++) V[i] *= vm / v1;   // in picchiata c'è un limite
  car.x += V[0] * dt; car.y += V[1] * dt; car.z += V[2] * dt; hold(car, A);
  A.al = al; A.buf = free ? sst(P.as * 0.8, P.as * 1.1, aa) : Math.max(0, stall);
  // carrello e ipersostentatori: li muove il velivolo da sé
  if (P.gear) { const dn = h < 110 && v < P.vs * 2.1 && (A.lev < 0.72 || V[1] < -1) && A.flying > 6; A.gearT = dn || h < 9 && A.gear > 0.5 ? 1 : h > 14 ? 0 : A.gearT; A.gear += clamp(A.gearT - A.gear, -0.42 * dt, 0.55 * dt); }
  A.flap += ((v < P.vs * 1.55 ? (h < 120 && A.lev < 0.6 ? 1 : 0.4) : 0) - A.flap) * Math.min(1, dt * 1.2);
  pose(car, A); car.u = V[0] * Math.sin(car.yaw) + V[2] * Math.cos(car.yaw); car.v = V[0] * Math.cos(car.yaw) - V[2] * Math.sin(car.yaw); car.vy = V[1]; car.r = om[1];
  // ---- contatto
  if (A.flying > 0.3 || V[1] < -3) { if (hitWorld(car, A, P, dt)) return; }
  const f2 = under(car, A, car.x, car.z, car.y + 1.5); if (car.y <= f2) touchdown(car, A, P, f2, v);
}
// i bordi del mondo: chi ci va incontro viene girato verso l'interno, prima quanto più va forte. Rende l'inclinazione chiesta, o 0
function edgeOf(car, A, P, v, Vh) {
  const B = car.w.bounds; if (!B) return 0;
  const R = P.heli ? v * v / (G * Math.tan(P.ti * 1.45)) + v * 2.6 : v * v / (G * Math.tan(Math.min(1.2, P.fi)) * 0.72) + v * 2 / P.pr, m = VMARGIN + R * 1.05, d = [car.x - B[0], B[2] - car.x, car.z - B[1], B[3] - car.z], hx = Vh[0], hz = Vh[2];
  // conta chi gli va incontro; da vicino anche chi ci corre lungo
  const to = (q, h) => q < m && (h > 0.05 || q < 0 || q < m * 0.45 && h > -0.12), sx = to(d[0], -hx) ? 1 : to(d[1], hx) ? -1 : 0, sz = to(d[2], -hz) ? 1 : to(d[3], hz) ? -1 : 0;
  if (!sx && !sz) { if (A.edge && A.t - A.edgeT > 0.8) A.edge = 0; if (!A.edge) return 0; return A.edge; }
  if (!A.edge) car.events.push({ t: 'bordo' }); A.edgeT = A.t;
  // da che parte: quella che allontana prima dal bordo; andandoci dritto contro, dalla parte del centro. Scelta una volta, resta
  if (!A.edge) { let c = hx * sz - hz * sx; if (Math.abs(c) < 0.15) c = hx * ((B[1] + B[3]) / 2 - car.z) - hz * ((B[0] + B[2]) / 2 - car.x); A.edge = c >= 0 ? 1 : -1; }
  return A.edge;
}
function hold(car, A) {   // muro invisibile, solo se la virata non è bastata
  const B = car.w.bounds; if (!B) return; const e = 1500;
  if (car.x < B[0] - e) { car.x = B[0] - e; A.V[0] = Math.max(0, A.V[0]); } if (car.x > B[2] + e) { car.x = B[2] + e; A.V[0] = Math.min(0, A.V[0]); }
  if (car.z < B[1] - e) { car.z = B[1] - e; A.V[2] = Math.max(0, A.V[2]); } if (car.z > B[3] + e) { car.z = B[3] + e; A.V[2] = Math.min(0, A.V[2]); }
}
// tocca terra (o acqua, o un tetto): si posa se arriva piano, con le ali in piano e il muso su
function touchdown(car, A, P, f, v) {
  const w = car.w, V = A.V, hx = Math.sin(car.yaw), hz = Math.cos(car.yaw), d = Math.max(1.5, P.wb / 2), gF = w.surfaceAt(car.x + hx * d, car.z + hz * d, f + 2), gB = w.surfaceAt(car.x - hx * d, car.z - hz * d, f + 2), sl = A.wet || A.roof ? 0 : (gF - gB) / (2 * d);
  const vs = -(V[1] - sl * (V[0] * hx + V[2] * hz)), tilt = Math.abs(car.bodyRoll), nose = car.pitch - Math.atan(sl), slip = Math.abs(car.v);
  const crash = (how) => { car.y = Math.max(f, car.y); car.fly = car.air = false; car.u *= 0.15; car.vy = 0; car.bank = 0; A.V = [0, 0, 0]; A.lev = A.eng = 0; car.events.push({ t: 'crash', v: Math.max(vs, v * (how === 'mare' ? 0.6 : 0.5)), how }); };
  if (P.float ? !A.wet && (Math.abs(sl) > 0.25 || v > 40) : A.wet) { if (A.wet && !P.float && vs < 5 && v < P.vs * 1.4 && tilt < 0.4) { car.sink = 0.01; A.off = true; car.y = 0; car.fly = car.air = false; car.u = v * 0.3; car.vy = 0; A.V = [0, 0, 0]; car.events.push({ t: 'crash', v: 6, how: 'mare', soft: true }); return; } return crash(A.wet ? 'mare' : 'terra'); }
  const lim = P.float ? 5.5 : 7;
  if (vs > lim || tilt > 0.42 || nose < -0.16 || Math.abs(sl) > 0.3 || (P.gear && A.gear < 0.7) || slip > 14) return crash('terra');
  if (vs > (A.free ? 2.4 : 4) && A.flying > 0.4 && !A.wet) {   // rimbalza sul carrello
    if (vs > 3.2) car.events.push({ t: 'duro', v: vs }); else car.events.push({ t: 'land', v: vs, soft: true });
    V[1] = sl * v + vs * 0.22; car.y = f + 0.03; V[0] *= 0.97; V[2] *= 0.97; return;
  }
  car.fly = car.air = false; car.y = f; A.gy = f; car.vy = 0; car.u = V[0] * hx + V[2] * hz; car.v = 0; A.nose = Math.max(0, Math.min(P.as, nose)); car.bank = 0; A.W = [0, 0, 0]; A.n = 1;
  if (A.lev < 0.4) A.lev = 0;   // toccato col motore quasi al minimo: manetta giù, non riparte
  car.events.push(A.wet ? { t: 'splashdown', v: car.u } : { t: 'land', v: vs, u: car.u });
}

// ================================================================ elicotteri
function heliStep(car, A, P, dt, thr, brk, pw) {
  const w = car.w, F = A.F, U = A.U, V = A.V, I = A.st;
  A.off = A.off || !!car.sink; const on = !A.off && pw > 0 && (car.fly || thr > 0.05 || A.on); if (thr > 0.05) A.on = 1;
  A.spool = clamp(A.spool + (on && !A.solo ? dt / P.sp : -dt / 6), 0, 1); A.eng += ((car.fly ? 0.55 + thr * 0.45 : A.spool * 0.3) - A.eng) * Math.min(1, dt * 3); A.lev = thr; A.gear = 1;
  if (car.sink) return;
  if (!car.fly) {   // posato: sta fermo, segue il pendio; parte quando il rotore è a regime
    const g = under(car, A, car.x, car.z, car.y + 0.4), c = 1.2, hs = (dx, dz) => (A.roof ? g : w.surfaceAt(car.x + dx, car.z + dz, car.y + 0.4)), fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    if (A.wet && w.groundAt(car.x, car.z) < ACQUA) { car.sink = 0.01; A.off = true; car.events.push({ t: 'crash', v: 4, how: 'mare', soft: true }); return; }
    const pt = Math.atan2(hs(fx * c, fz * c) - hs(-fx * c, -fz * c), 2 * c), rl = Math.atan2(hs(-fz * c, fx * c) - hs(fz * c, -fx * c), 2 * c), k = Math.min(1, dt * 8);
    car.pitch += (pt - car.pitch) * k; car.bodyRoll += (-rl - car.bodyRoll) * k; car.y += (g - car.y) * Math.min(1, dt * 14); if (car.y < g) car.y = g; car.u = car.v = car.r = car.vy = 0; A.h = 0; A.vsi = 0; A.n = 1; A.stall = 0; V[0] = V[1] = V[2] = 0;
    setPose(A, car.yaw, car.pitch, -car.bodyRoll);
    if (A.spool > 0.92 && thr > 0.15 && pw > 0.5) { car.fly = car.air = true; car.y = g + 0.04; V[1] = 0.5; A.flying = 0; car.events.push({ t: 'takeoff' }); }
    return;
  }
  A.flying += dt;
  const sy = Math.sin(car.yaw), cy = Math.cos(car.yaw), floor = under(car, A, car.x, car.z, car.y), h = car.y - floor, vf = V[0] * sy + V[2] * cy, vl = V[0] * cy - V[2] * sy, vh = Math.hypot(V[0], V[2]); A.h = h; A.vsi = V[1];
  const edge = edgeOf(car, A, P, Math.max(vh, 1), [V[0] / Math.max(1, vh), 0, V[2] / Math.max(1, vh)]), free = A.free && !edge && !A.solo;
  let x = I.r, y = -I.p, z = I.y; if (edge) { x = edge * 0.9; y = Math.max(0.45, y); z = 0; } if (A.solo) { const q = h > 6 ? 1 : 0; x = 0.5 * q; y = 0.15 * q; z = 0; }   // senza pilota: gira largo e scende, vicino a terra si ferma e si posa (prima strisciava sui pattini per sempre, gt59)
 
  // velocità chiesta nel sistema del velivolo: avanti, di lato; e imbardata
  const cur = (q) => Math.sign(q) * Math.abs(q) ** 1.25; let fwd = y >= 0 ? cur(y) * P.vmax : cur(y) * P.vb, lat, yaw;
  const fast = sst(6, 22, Math.abs(vf));
  if (free) { lat = -cur(x) * mix(P.vl, 0, fast * 0.8); yaw = -z * P.ya * mix(1, 0.5, fast) - fast * x * G * Math.tan(P.ti * 1.25) / Math.max(14, vf); }   // libero: la levetta è il ciclico, l'imbardata ha i suoi tasti
  else { lat = -z * P.vl * (1 - fast); yaw = mix(-x * P.ya, -x * Math.min(P.ya, G * Math.tan(P.ti * 1.45) / Math.max(12, Math.abs(vf))) * (vf < -2 ? -1 : 1), fast) - z * fast * 0.25; }
  A.W[2] += (yaw - A.W[2]) * Math.min(1, dt * P.ar * 0.8);
  // spinta orizzontale che serve: verso la velocità chiesta, più la virata (la forza centripeta) e la resistenza dell'aria
  const am = G * Math.tan(P.ti), air = G * Math.tan(P.ti * 0.62) * (vf / P.vmax) * Math.abs(vf / P.vmax);
  if (A.sc && A.sc.vmax && fwd > A.sc.vmax) fwd = A.sc.vmax;   // e se non farebbe in tempo a salire, rallenta
  const urge = A.sc && A.sc.vmax ? clamp((vf - A.sc.vmax) / 8, 0, 1) : 0;   // e con decisione
  let af = clamp((fwd - vf) * P.ac, -am * mix(0.9, 1.4, urge), am * 0.8), al = clamp((lat - vl) * P.ac * 1.3, -am * 0.8, am * 0.8) + clamp(A.W[2] * vf, -am * 1.5, am * 1.5);
  // salire e scendere
  const lift = pw > 0.5 ? 1 : pw > 0 ? 0.45 : 0; let vT = thr * P.su - brk * P.giu; if (car.y > P.cei - 60) vT = Math.min(vT, clamp((P.cei - car.y) * 0.1, -3, P.su));
  if (!lift) vT = -6.5 - (h < 12 ? 0 : 1.5); else if (lift < 1) vT = Math.min(vT, 1.2) - 1.6;   // motore andato: autorotazione; motore zoppo: scende piano
  const gm = -(h * (free ? 1.1 : 0.7) + (lift ? 0.55 : 1.8)); if (vT < gm) vT = gm;   // vicino a terra il cuscino d'aria rallenta la discesa
  if (edge && !A.solo && lift === 1 && h < 40) vT = Math.max(vT, 1.5);   // al bordo del mondo gira da sé: intanto non scende
  if (!free && !A.solo && vh > (edge ? 3 : 9)) { if (!A.sc || !(A.t - (A.scT ?? -9) < 0.1)) { A.scT = A.t; A.sc = scampoEli(car, A, P, V[0], V[2], vh); } const n = A.sc.su; if (n > 0 && lift === 1) vT = Math.max(vT, Math.min(P.su * mix(1, 1.4, urge), n * 0.9)); } else A.sc = null;   // passa sopra a quello che ha davanti (js/scampo.js)
  // sui pendii ripidi le pale toccherebbero il monte: nel modo facile resta sospeso quel tanto sopra il punto più alto sotto il disco (e
  // sotto quello dove sarà fra un secondo e mezzo), invece di rovesciarsi. Sul piano non cambia niente: ci si posa
  if (!free && !A.solo && lift === 1 && h < 25 && !A.roof) { let t = -99; const q = P.ro + 1.5, k = 1.5; for (const [a, b] of [[q, 0], [-q, 0], [0, q], [0, -q], [V[0] * k, V[2] * k], [V[0] * k * 2, V[2] * k * 2]]) t = Math.max(t, w.surfaceAt(car.x + a, car.z + b, car.y + 1)); if (t > floor + 2.2) vT = Math.max(vT, clamp((t - P.hr + 5 - car.y) * 1.1, -5, P.su)); }
  if (A.solo) vT = Math.min(vT, -3.5);
  const az = clamp((vT - V[1]) * 1.7, -6, 6);
  // assetto: il disco si inclina dove deve spingere
  const wx = sy * (af + air) + cy * al, wz = cy * (af + air) - sy * al, uT = norm([wx, G + az * 0.4, wz]), tl = Math.min(1, dt * P.ar);
  const er = cross(U, uT), k = P.ar * 0.75; A.W[0] += (er[0] * k - A.W[0]) * tl; A.W[1] += (er[2] * k - A.W[1]) * tl; if (!A.We) A.We = 0; A.We += (er[1] * k - A.We) * tl;
  const wob = !lift ? 1.3 * (1 - A.spool * 0.5) : lift < 1 ? 0.12 : 0;   // senza rotore di coda gira su sé stesso
  turn(A, [A.W[0], A.We * 0 + A.W[2] + wob, A.W[1]], dt);
  const Up = Math.max(0.35, U[1]), T = clamp((G + az) / Up, 0, G * 1.75), sF = (vf < 0 ? -1 : 1) * Math.abs(air);
  V[0] += (U[0] * T - sy * sF - cy * clamp(vl * 0.05, -2, 2)) * dt; V[2] += (U[2] * T - cy * sF + sy * clamp(vl * 0.05, -2, 2)) * dt; V[1] += (U[1] * T - G) * dt;
  if (vh < 0.6 && !fwd && !lat) { V[0] *= 1 - Math.min(1, dt * 1.5); V[2] *= 1 - Math.min(1, dt * 1.5); }
  A.n = T * U[1] / G; car.x += V[0] * dt; car.y += V[1] * dt; car.z += V[2] * dt; hold(car, A);
  pose(car, A); car.u = V[0] * Math.sin(car.yaw) + V[2] * Math.cos(car.yaw); car.v = V[0] * Math.cos(car.yaw) - V[2] * Math.sin(car.yaw); car.vy = V[1]; car.r = A.W[2] + wob;
  if (hitWorld(car, A, P, dt)) return;
  const f2 = under(car, A, car.x, car.z, car.y + 1); if (car.y > f2) return;
  const vs = -V[1], hv = Math.hypot(V[0], V[2]), tilt = Math.acos(clamp(U[1], -1, 1));
  if (A.wet && w.groundAt(car.x, car.z) < ACQUA) { car.y = 0; car.fly = car.air = false; car.sink = 0.01; A.off = true; car.u = car.v = 0; V[0] = V[1] = V[2] = 0; car.events.push({ t: 'crash', v: Math.max(4, vs, hv), how: 'mare', soft: vs < 6 && hv < 12 }); return; }
  const c = 1.4, e = w.surfaceAt(car.x + sy * c, car.z + cy * c, f2 + 1.5), e2 = w.surfaceAt(car.x - sy * c, car.z - cy * c, f2 + 1.5), steep = A.roof ? (A.roof.yr ?? A.roof.y1) - A.roof.y1 > 1.2 : Math.abs(e - e2) / (2 * c) > 0.45;
  if (vs > 7.5 || tilt > 0.6 || hv > 16 || steep) { car.y = f2; car.fly = car.air = false; car.u = car.v = 0; car.events.push({ t: 'crash', v: Math.max(vs, hv, 9), how: 'terra' }); V[0] = V[1] = V[2] = 0; return; }
  if (hv > 2.2 && thr + Math.abs(y) > 0.1 || hv > 4) { car.y = f2 + 0.02; V[1] = Math.max(0.2, vs * 0.2); V[0] *= 1 - 2 * dt; V[2] *= 1 - 2 * dt; if (vs > 3) car.events.push({ t: 'duro', v: vs }); return; }   // struscia coi pattini
  if (thr > 0.15 && lift) { car.y = f2 + 0.02; V[1] = 0.3; return; }
  car.y = f2; car.fly = car.air = false; car.u = car.v = 0; V[0] = V[1] = V[2] = 0; if (vs > 3.4) car.events.push({ t: 'duro', v: vs }); car.events.push({ t: 'land', v: vs });
}

// ================================================================ urti in volo
// il punto (x, y, z), largo r, tocca qualcosa? Rende { nx, nz, small } (small: albero o palo, non un muro) o null
function touch(car, A, x, y, z, r) {
  for (const c of A.near) {
    if (c.b && c.b.dead || c.w && c.w.dead) continue;
    if (c.r) {
      if (c.y1 === undefined || y - r > (c.yr ?? c.y1) || (c.y0 !== undefined && y + r < c.y0 - 2) || (c.bb && (x < c.bb[0] - r || x > c.bb[2] + r || z < c.bb[1] - r || z > c.bb[3] + r))) continue;
      const q = inRing(x, z, c.r), [d, bx, bz] = ringDist(x, z, c.r); if (!q && d > r) continue;
      const s = q ? -1 : 1, l = d || 1; return { nx: s * (x - bx) / l, nz: s * (z - bz) / l, pen: q ? d + r : r - d, top: c.y1, c };
    }
    if (c.c) {
      const g = c.y0 ?? (c.y0 = car.w.groundAt(c.c[0], c.c[1])), tree = c.b && c.b.mode === 'topple', H = c.y1 !== undefined ? c.y1 - g : c.b ? (c.b.car ? 1.6 : tree ? Math.max(1.5, c.b.len) : 1.6) : c.veh ? 1.8 : 9; if (y - r > g + H || y + r < g) continue;
      const dx = x - c.c[0], dz = z - c.c[1], d = Math.hypot(dx, dz), crown = tree && c.b.len > 3.5 && c.c[2] > 0.26 && y - g > 2 ? c.b.len * 0.24 : 0; if (d > r + c.c[2] + crown) continue;
      return { nx: dx / (d || 1), nz: dz / (d || 1), small: !!c.b && !c.b.car, crown: d > r + c.c[2] + 0.35, pen: r + c.c[2] - d, c };
    }
    if (c.seg) {
      if (c.tun || y - r > c.y + 1.15 || y + r < c.y - 0.9) continue; const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = x - s[0] - dx * t, pz = z - s[1] - dz * t, d = Math.hypot(px, pz); if (d > r) continue;
      return { nx: px / (d || 1), nz: pz / (d || 1), small: !!c.w, pen: r - d, c };
    }
  }
  return null;
}
// i punti che possono urtare: [avanti, su, a sinistra, raggio, parte]
function points(P) {
  if (P.pts) return P.pts; const L = P.len / 2, h = P.span / 2, m = P.up * 0.42, W = [];
  if (P.heli) { W.push([L * 0.5, P.up * 0.35, 0, 0.9, 'muso'], [-L * 0.95, P.up * 0.6, 0, 0.4, 'coda'], [0, P.up * 0.4, 0, 1.1, 'corpo']); for (let i = 0; i < 8; i++) W.push([Math.cos(i * Math.PI / 4) * P.ro, P.hr, Math.sin(i * Math.PI / 4) * P.ro, 0.15, 'rotore']); }
  else W.push([L, m, 0, 0.5, 'muso'], [-L * 0.95, P.up * 0.55, 0, 0.4, 'coda'], [0, m, 0, 0.7, 'corpo'], [0, m, h * 0.98, 0.25, 'ala'], [0, m, -h * 0.98, 0.25, 'ala'], [0, m, h * 0.55, 0.3, 'ala'], [0, m, -h * 0.55, 0.3, 'ala']);
  return (P.pts = W);
}
function hitWorld(car, A, P, dt) {
  const V = A.V, v = Math.hypot(V[0], V[1], V[2]), L = leftOf(A), F = A.F, U = A.U; A.hitCD = Math.max(0, (A.hitCD || 0) - dt);
  const crash = (how, x, z, q) => {
    if (P.heli && A.h > 3 && how !== 'mare') { const k = q ? 4 : -0.25; V[0] = (q ? q.nx : V[0]) * k; V[2] = (q ? q.nz : V[2]) * k; V[1] = Math.min(V[1], 0); }   // l'elicottero in quota rimbalza e resta in aria: rotto continua zoppo, scoppiato viene giù (senza, compariva a terra di colpo, gt59)
    else { car.fly = car.air = false; A.V = [0, 0, 0]; car.u *= 0.1; car.v = 0; A.lev = A.eng = 0; }
    car.events.push({ t: 'crash', v: Math.max(9, v), how, x, z }); return true;
  };
  const far = !A.near.length && car.w.farHit && A.h < 90;
  if (!A.near.length && !far && !A.cavi && A.h > 3) return false;
  for (const [f, u, l, r, part] of points(P)) {
    const x = car.x + F[0] * f + U[0] * u + L[0] * l, y = car.y + F[1] * f + U[1] * u + L[1] * l, z = car.z + F[2] * f + U[2] * u + L[2] * l;
    // il monte: muso o ala che affondano nel terreno
    if (part !== 'corpo') { const g = car.w.surfaceAt(x, z, car.y + 1.5); if (y + r * 0.3 < g && !(A.flying < 1.5 && part !== 'muso')) { if (v > 11 || part === 'rotore') { if (part === 'ala' && y > g - 1.1 && v < P.vs * 1.5) { if (!A.hitCD) { A.hitCD = 0.5; car.events.push({ t: 'duro', v: 4.5 }); } A.W[0] = Math.sign(l) * 0.8; continue; } return crash(g < ACQUA ? 'mare' : 'terra', x, z); } } }
    if (A.cavi) for (const c of A.cavi) if (cavo(c, x, y, z, r + 0.15)) return crash('cavi', x, z);
    let q = touch(car, A, x, y, z, r); if (!q && far && car.w.farHit(x, y - r, z)) return crash('palazzo', x, z); if (!q) continue;
    const vn = -(V[0] * q.nx + V[2] * q.nz);
    if (part === 'rotore') { if (q.small && q.crown) { if (!A.hitCD) { A.hitCD = 0.35; car.events.push({ t: 'hit', v: 5, o: 0, nx: q.nx, nz: q.nz, rad: 1, c: null, rot: true }); } V[0] += q.nx * 1.2; V[2] += q.nz * 1.2; continue; } if (vn > 13) return crash('palazzo', x, z, q); if (!A.hitCD) { A.hitCD = 0.4; A.W[2] += (l > 0 ? 1 : -1) * 0.8; car.events.push({ t: 'hit', v: 11, o: 0, nx: q.nx, nz: q.nz, rad: 1, c: null, rot: true }); } if (vn > -3) { V[0] += q.nx * (vn + 3); V[2] += q.nz * (vn + 3); } if (q.c.b && !q.c.b.car) car.w.smash && car.w.smash(q.c.b, V[0], V[2]); continue; }
    if (q.small) {   // rami, pali, siepi: si va via col danno, e forte col tronco contro è la fine
      if (!q.crown && v > 30 && part !== 'ala' && q.c.b && q.c.b.mass > 0.055) return crash('albero', x, z);
      if (q.c.b) car.w.smash && car.w.smash(q.c.b, V[0], V[2], car.x, car.z); else if (q.c.w && car.w.smashWall) car.w.smashWall(q.c, V[0], V[2]);
      if (!A.hitCD) { A.hitCD = 0.3; car.events.push({ t: 'hit', v: clamp(v * (q.crown ? 0.2 : 0.4), 3, 16), o: f, nx: q.nx, nz: q.nz, rad: 1, c: null }); }
      const k = q.crown ? 0.94 : 0.85; V[0] *= k; V[2] *= k; if (part === 'ala') { A.W[0] += -Math.sign(l) * 0.7; A.W[2] += -Math.sign(l) * 0.35; } continue;
    }
    if (vn > (P.heli ? 7 : 5) || (!P.heli && v > 16 && part !== 'ala') || (!P.heli && v > 26)) return crash('palazzo', x, z, q);
    // piano contro un muro: respinge
    car.x += q.nx * Math.min(q.pen, 0.6); car.z += q.nz * Math.min(q.pen, 0.6); if (vn > 0) { V[0] += q.nx * vn * 1.3; V[2] += q.nz * vn * 1.3; if (vn > 1.5 && !A.hitCD) { A.hitCD = 0.3; car.events.push({ t: 'hit', v: vn * 1.6, o: f, nx: q.nx, nz: q.nz, rad: 1, c: null }); } }
  }
  return false;
}
// una fune tesa fra due punti (js/fonti.js, 'C'): [k, xa, za, ya, xb, zb, yb, n, nx, nz]
function cavo(c, x, y, z, r) {
  const dx = c[4] - c[1], dy = c[6] - c[3], dz = c[5] - c[2], t = clamp(((x - c[1]) * dx + (y - c[3]) * dy + (z - c[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1), w = Math.hypot(c[8] || 0, c[9] || 0) + r;
  return Math.abs(y - c[3] - dy * t) < r && Math.hypot(x - c[1] - dx * t, z - c[2] - dz * t) < w;
}
// resta senza pilota (chi si è lanciato): continua per la sua strada e piano piano va giù
export function abbandona(car) { const A = voloOf(car); A.solo = { x: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.2), y: -0.25 - Math.random() * 0.2 }; A.lev = Math.min(A.lev, 0.35); }
