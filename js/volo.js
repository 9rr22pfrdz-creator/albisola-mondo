// Sistema di volo (gt59): un solo modello per tutti i velivoli, ad ala fissa e ad ala rotante. Niente three.js: solo numeri, così si
// prova in node. Lo chiama js/car.js (Car.step) al posto della guida, a passi di al più 1/120 s; il velivolo è un Car come gli altri
// (x, y, z, yaw, pitch, bodyRoll, u, v, r, vy, fly) con in più lo stato di volo car.A.
//
// L'idea: la velocità è un vettore, l'assetto è una terna (muso F, cielo U, ala sinistra L). Le ali danno portanza in proporzione
// all'incidenza e al quadrato della velocità, normalizzata sulla velocità di stallo Vs: a Vs con l'incidenza di stallo si regge
// giusto il proprio peso. Da lì vengono da soli rotazione al decollo, stallo, virata che costa velocità, planata a motore spento.
// Quello che è arcade è il pilota: non si comandano le superfici ma quello che si vuole ottenere, e il velivolo ci arriva coi suoi tempi.
//   modo normale (A.free = false): la levetta chiede inclinazione e angolo di salita; lasciata, il velivolo si raddrizza e va in piano.
//     Le ali non vanno in stallo di colpo: troppo piano si scende. Nessun altro aiuto (gt61): non schiva, non si mette in asse, non
//     richiama da sé vicino a terra. Si decolla e ci si posa dovunque ci sia spazio; se non c'è, ci si schianta
//   modo libero (A.free = true): la levetta chiede rollio e richiamata; lasciata, tiene la rotta che ha. Tonneau, looping, stallo veri
//
// Ingressi (inp): pitch -1..1 (positivo = muso su, levetta indietro), roll -1..1 (positivo = a destra), yaw -1..1 (positivo = a destra),
// thr 0..1 (GAS premuto), brk 0..1 (FRENO premuto). La manetta resta dove la si lascia: GAS la alza, FRENO la abbassa (A.lev 0..1), così
// il pollice destro riposa e resta libero per guardarsi attorno. Con le ruote a terra il FRENO frena subito; in volo, a manetta a zero, apre gli aerofreni.
// Sull'elicottero invece GAS sale e FRENO scende finché li si tiene; lasciati tutti e due, tiene la quota.
import { tocca, sagoma, cheCosa, piano, prepara, ALA, ROTORE, RUOTE, CARRELLO } from './contatto.js?v=gt101';
const G = 9.81, clamp = (v, a, b) => (v > a ? (v < b ? v : b) : a), mix = (a, b, k) => a + (b - a) * k, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- le macchine. Velocità in m/s, accelerazioni in m/s², angoli in radianti.
// vmax massima in piano; vs stallo; vr rotazione; acc spinta da fermi (dry: senza postbruciatore); tk quanto cala con la velocità
// (elica tanto, turbina poco); ki resistenza delle ali cariche; as incidenza di stallo; nm carico massimo; pr rollio (rad/s), ar quanto
// è pronto a rispondere; fi inclinazione massima in modo normale; gu, gd angoli di salita e discesa in modo normale; brk frenata a terra;
// cei quota massima; ta assetto da fermo (ruotino di coda); wb passo del carrello; tr carreggiata;
// span apertura; up altezza; len lunghezza; ruvido: più è alto, più sul molle si rotola male (nei campi serve più spazio)
export const VOLO = {
  rondine: { vmax: 60, vs: 21, vr: 25, acc: 5.4, tk: 0.65, ki: 0.1, as: 0.27, nm: 3.6, pr: 1.6, ar: 5.2, fi: 1.04, gu: 0.36, gd: 0.34, brk: 5.6, cei: 1500, ta: 0.02, wb: 1.7, tr: 1.2, span: 10.4, len: 7.4, up: 2.7, ruvido: 0, eng: 0.25 },
  saetta: { vmax: 105.6, vs: 27, vr: 33, acc: 6.8, tk: 0.62, ki: 0.13, as: 0.3, nm: 8, pr: 5, ar: 10, fi: 1.22, gu: 0.7, gd: 0.75, brk: 5.8, cei: 2500, ta: 0.2, wb: 4.2, tr: 1.05, span: 7.6, len: 6.6, up: 2.2, ruvido: 0, eng: 0.18 },
  gabbiano: { vmax: 113, vs: 34, vr: 40, acc: 5.8, tk: 0.62, ki: 0.15, as: 0.26, nm: 3.2, pr: 1.2, ar: 3.6, fi: 0.98, gu: 0.38, gd: 0.32, brk: 5.8, cei: 2500, ta: 0.0, wb: 5.2, tr: 2.5, span: 17, len: 13.6, up: 4.7, ruvido: 1, eng: 0.4, gear: true },
  falco: { vmax: 260, vs: 55, vr: 65, acc: 9.8, dry: 7.4, tk: 0.25, ki: 0.2, as: 0.36, nm: 8.5, pr: 4.6, ar: 9, fi: 1.41, gu: 0.95, gd: 0.85, brk: 7.2, cei: 3000, ta: 0.0, wb: 5.0, tr: 1.45, span: 9.2, len: 14.6, up: 4.4, ruvido: 2, eng: 0.7, gear: true, chute: true, jet: true },
  albatro: { vmax: 58.3, vs: 22, vr: 26, acc: 5.1, tk: 0.65, ki: 0.1, as: 0.27, nm: 3.4, pr: 1.35, ar: 4.2, fi: 0.98, gu: 0.34, gd: 0.32, brk: 2, cei: 1500, ta: 0.0, wb: 3, tr: 2.2, span: 11, len: 8.6, up: 3.8, ruvido: 0, eng: 0.3, float: true },
  // elicotteri: vb, vl velocità indietro e di lato; su, giu velocità verticali; ti inclinazione massima; ya imbardata (rad/s); ro raggio del
  // rotore, hr sua quota; ac quanto è pronto a cambiare velocità; sp secondi per mandare il rotore a regime
  libellula: { heli: true, vmax: 61, vb: 12, vl: 14, su: 9, giu: 8, ti: 0.5, ya: 1.5, ac: 0.75, ar: 5.5, ro: 3.9, hr: 2.55, cei: 1200, wb: 1.9, tr: 1.8, span: 2, len: 8.6, up: 2.7, eng: 0.4, sp: 2.6, ruvido: 0 },
  calabrone: { heli: true, vmax: 72, vb: 12, vl: 12, su: 8, giu: 7, ti: 0.42, ya: 0.95, ac: 0.5, ar: 3, ro: 6.6, hr: 4.0, cei: 1200, wb: 4.6, tr: 2.5, span: 2.6, len: 15, up: 4.4, eng: 0.6, sp: 4, ruvido: 0 },
};

for (const k in VOLO) VOLO[k].k = k;   // la sua sagoma, js/sagome.js
// stato di volo nuovo, fermo a terra
const nuovo = () => ({
  F: [0, 0, 1], U: [0, 1, 0], V: [0, 0, 0], W: [0, 0, 0],   // muso, cielo, velocità, velocità angolare comandata (rollio, richiamata, imbardata)
  lev: 0, eng: 0, ab: 0, air: 0, gear: 1, gearT: 1, flap: 0, chute: 0, chT: 0, spool: 0, n: 1, al: 0, stall: 0, buf: 0, h: 0, vsi: 0, edge: 0, free: false, nose: 0,
  st: { p: 0, r: 0, y: 0 }, near: [], nx: 1e9, nz: 1e9, ny: 1e9, drop: 0, t: 0, solo: false, flying: 0, roof: null, rgh: 0, sost: -1e9, prep: false, sostX: 0, sostZ: 0,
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
const suolo = (w, x, z, y) => w.surfaceAt(x, z, y, 0.85, 2);   // per chi vola: terreno, strade, ponti, moli; tetti e terrazze sono le facce che si vedono (piano), non le quote di comodo per chi va a piedi (gt71)
// il piano sotto il velivolo: niente che stia più in alto di y (dov'era un attimo fa) più un palmo, o l'impalcato sopra la testa farebbe da terra (gt71)
function under(car, A, x, z, y) {
  let g = car.w.surfaceAt(x, z, y - 0.5, 0.85, car.fly ? 2 : 1); const wet = g < ACQUA; if (wet) g = 0;
  A.wet = wet; A.roof = null; const Z = A.vic, d = Z && Z.nb ? piano(Z, x, z, g + 0.3, y + 0.35) : -1e9; if (d < g) return g;
  // un tetto, una pensilina, una piazzola: si sta sulla faccia che si vede; di chi è lo dice l'ingombro, se c'è
  g = d; A.wet = false; for (const c of A.near) if (c.r && c.y1 !== undefined && c.y1 > d - 1.5 && !(c.y0 > d) && c.bb && x > c.bb[0] && x < c.bb[2] && z > c.bb[1] && z < c.bb[3] && inRing(x, z, c.r) && (!A.roof || Math.abs(c.y1 - d) < Math.abs(A.roof.y1 - d))) A.roof = c;
  if (!A.roof) { const q = A.appo; if (q && Math.abs(q.y1 - d) < 0.05 && x > q.bb[0] && x < q.bb[2] && z > q.bb[1] && z < q.bb[3]) A.roof = q; else A.roof = finto(A, x, z, d); }
  A.tettoY = d; return g;
}
const sul = (A, x, z, g) => { if (A.roof && A.roof !== A.appo && A.roof.y1 > g - 1.5) A.tettoY = g; else A.roof = finto(A, x, z, g); };   // il palazzo sotto resta quello, anche dove il tetto è più basso dei muri (gt71)
const finto = (A, x, z, y1, e = 3) => (A.tettoY = y1, A.appo = { r: [x - e, z - e, x + e, z - e, x + e, z + e, x - e, z + e], bb: [x - e, z - e, x + e, z + e], y1 });
const pancia = (A, P) => (P.gear && A.gear < 0.5 ? sagoma(P.k).pancia : 0);   // a carrello chiuso tocca la fusoliera, non le ruote
function inRing(x, z, r) { let k = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) k = !k; } return k; }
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
    A.prep = 1; A.basso = car.y - g < 260;
  }
  if (A.prep) A.prep = !prepara(w, car.x, car.z, A.basso);   // gli indici di quello che si può urtare, un po' per volta prima che servano (gt71)
  if (A.rotta) { const q = A.rotta(dt); car.x = q[0]; car.y = q[1]; car.z = q[2]; car.fly = car.air = true; setPose(A, q[3], q[4], q[5]); A.V = [q[6], q[7], q[8]]; A.eng = 0.8; A.spool = 1; A.lev = 0.8; A.flying = 9; car.u = Math.hypot(q[6], q[8]); pose(car, A); }   // (gt94) la prova di volo: va per la sua rotta, uguale su ogni telefono
  else if (P.heli) heliStep(car, A, P, dt, thr, brk, pw);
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
  A.lev = clamp(A.lev + (thr * 0.95 - brk * (A.lev > 0 ? (car.fly || P.float ? 1.7 : 5) : 0)) * dt, 0, 1);
  if (A.off || car.sink) A.lev = 0;
  if (A.edge && P.jet) A.lev = Math.min(A.lev, 0.8);
  A.eng += (A.lev - A.eng) * Math.min(1, dt / P.eng);
  A.ab += ((P.dry && A.lev > 0.93 && A.eng > 0.8 && pw > 0.5 ? 1 : 0) - A.ab) * Math.min(1, dt * 3);
  A.air += ((brk > 0.2 && A.lev < 0.05 ? brk : 0) - A.air) * Math.min(1, dt * 4);
  if (car.fly) return flyStep(car, A, P, dt, thr, brk, pw);
  if (P.float && (car.w.groundAt(car.x, car.z) <= ACQUA || car.sink)) return seaStep(car, A, P, dt, thr, brk, pw, inp);
  if (car.sink) return;
  groundStep(car, A, P, dt, thr, brk, pw, inp);
}
const push = (P, A, V, pw) => { const a = P.dry ? mix(P.dry, P.acc, A.ab) : P.acc; return A.off ? 0 : a * A.eng * pw * Math.max(0, 1 - P.tk * V / P.vmax); };   // spinta (m/s²)
const drag = (P, V) => P.acc * (1 - P.tk) * (V / P.vmax) ** 2;   // resistenza dell'aria: a vmax è pari alla spinta

// sull'acqua coi galleggianti: come una barca (js/car.js, stepBoat), col gas della manetta; oltre la velocità di rotazione si alza
function seaStep(car, A, P, dt, thr, brk, pw, inp) {
  car.S.vmax = P.vr + 9; car.pitch -= A.nose; car.stepBoat(dt, { ...inp, thr: Math.min(1, A.eng * pw * 1.2), brk: car.u > 0.5 ? brk : brk * 0.1, steer: A.solo ? 0 : clamp((inp.roll || 0) + (inp.yaw || 0) + (inp.steer || 0), -1, 1) });
  const rot = !car.ashore && !car.sink && stacca(car, A, P); A.nose += clamp((rot || 0) - A.nose, -0.4 * dt, 0.34 * dt); car.pitch += A.nose;
  A.wet = true; A.h = 0; A.vsi = 0; A.flying = 0; setPose(A, car.yaw, car.pitch, -car.bodyRoll);
  if (rot && (car.u / P.vs) ** 2 * A.nose / P.as > 1.02) lift(car, A, P, -car.bodyRoll);
}
// quanto muso su chiede chi decolla, o 0 se si resta giù. Tirando la levetta ci si stacca appena le ali reggono (di più si tira, prima);
// a levetta ferma e manetta su l'aereo si alza da solo un po' più avanti, come uno vero ben regolato; spinta avanti, resta a terra
function stacca(car, A, P) {
  const y = A.solo ? 0 : A.st.p, u = car.u; if (A.lev < 0.2) return 0;
  if (y > 0.12) return u > P.vs * 1.0 ? P.as * (0.68 + 0.25 * y) : 0;
  return y > -0.15 && A.lev > 0.5 && u > P.vr * 1.1 ? P.as * 0.72 : 0;
}
// si stacca: stessa posa e stessa velocità dell'istante prima, senza salti
function lift(car, A, P, roll) {
  const g = Math.max(0, car.pitch - A.nose); setPose(A, car.yaw, car.pitch, roll);
  A.V = [Math.sin(car.yaw) * car.u, car.u * Math.sin(g) + 0.15, Math.cos(car.yaw) * car.u]; A.W = [0, 0, 0]; car.y += 0.02; car.fly = car.air = true; A.flying = 0; A.su = 1; A.chute = 0; A.n = 1; car.events.push({ t: 'takeoff' }); pose(car, A);
}

// ---- rullaggio, corsa di decollo, frenata
function groundStep(car, A, P, dt, thr, brk, pw, inp) {
  const w = car.w; let u = car.u; const st = A.solo ? 0 : clamp((inp.roll || 0) * 1 + (inp.yaw || 0), -1, 1);
  A.gear = A.gearT = 1; A.wet = false;
  // sul molle (prati, campi, spiaggia) si rotola peggio, i più pesanti di più: serve più spazio per staccarsi e ce ne vuole meno per fermarsi
  const soft = w.sodo ? w.sodo(car.x, car.z) : 0; A.rgh += (soft - A.rgh) * Math.min(1, dt * 5);
  const roll = G * [0.018, 0.045, 0.07 + 0.03 * P.ruvido][soft], V = Math.abs(u);
  const back = brk > 0.5 && A.lev < 0.02 && u < 0.4 && !thr;   // fermo e col freno giù: due uomini lo spingerebbero indietro
  let a = push(P, A, V, pw) - G * Math.sin(car.pitch - A.nose), stop = roll + (brk > 0 && !back ? P.brk * brk * [1, 0.85, 0.75][soft] : 0) + (A.lev < 0.02 && V > 1 ? 0.25 : 0);
  if (P.chute) { if (A.lev < 0.05 && u > 24 && A.flying > 0 && brk > 0.2 && !A.chute) { A.chute = 0.01; car.events.push({ t: 'paracadute' }); } if (A.chute) { A.chute = Math.min(1, A.chute + dt * 1.6); if (u < 7 || A.lev > 0.1) { A.chute = 0; A.flying = 0; car.events.push({ t: 'sgancio' }); } } }
  a -= drag(P, V) * Math.sign(u) + 0.0016 * A.chute * u * u + 0.0009 * A.air * u * V;
  if (A.lev > 0.02 && A.lev < 0.45 && u > 0) a = Math.min(a, clamp((A.lev * 45 - u) * 1.2, -1.5, 9));   // rullaggio: con poca manetta si va piano e la velocità resta quella, senza dover frenare di continuo
  if (back) u += clamp(-1.3 - u, -1.2 * dt, 1.2 * dt);
  else { u += a * dt; const s = stop * dt; u = Math.abs(u) <= s && Math.abs(a) < stop ? 0 : u - Math.sign(u) * Math.min(Math.abs(u), s); }
  if (!thr && A.lev < 0.02 && Math.abs(u) < 0.05 && !back) u = 0;
  car.steer = -st * 0.5; const rT = -st * Math.min(Math.abs(u) / Math.max(1.6, P.wb * 0.75), 3.4 / Math.max(3, Math.abs(u))) * Math.sign(u || 1);
  car.r += (rT - car.r) * Math.min(1, dt * 5); car.u = u; car.v = 0;
  tieni(car, A); const x0 = car.x, z0 = car.z, y0 = car.y; car.yaw += car.r * dt; const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); car.x += fx * u * dt; car.z += fz * u * dt;
  // contatto delle ruote
  const pwb = Math.max(1, P.wb / 2), ps = P.tr / 2, y = car.y, hs = (x, z) => w.surfaceAt(x, z, y), hF = hs(car.x + fx * pwb, car.z + fz * pwb), hB = hs(car.x - fx * pwb, car.z - fz * pwb), hR = hs(car.x - fz * ps, car.z + fx * ps), hL = hs(car.x + fz * ps, car.z - fx * ps); let g = (hF + hB + hR + hL) / 4;
  if (y > g + 0.3 && A.vic && A.vic.nb) { const d = piano(A.vic, car.x, car.z, y - 0.4, y + 0.25); if (d > g) { g = d; under(car, A, car.x, car.z, y); } }   // su un tetto o una pensilina si resta su quello che si vede (gt71)
  if (g < ACQUA && car.y < 0.4) { if (!P.float) { car.sink = 0.01; A.off = true; car.events.push({ t: 'crash', v: Math.min(5, V), how: 'mare', soft: true }); return; } car.y = 0; car.vy = 0; return; }
  if (Math.max(hF, hB, hR, hL) > y + 0.75) { car.x = x0; car.z = z0; if (V > 2) car.events.push({ t: 'hit', v: V, o: P.len / 2 * Math.sign(u), nx: -fx * Math.sign(u), nz: -fz * Math.sign(u), rad: 0.8, c: null }); car.u *= -0.1; return; }
  const vg = clamp((g - A.gy) / dt || 0, -30, 30); A.gy = g;
  if (car.y > g + 0.02 || vg < car.vy - G * dt * 3) { car.vy -= G * dt * (1 - Math.min(0.95, (u / P.vs) ** 2 * 0.5)); car.y += car.vy * dt; if (car.y <= g) { if (car.vy < -4) car.events.push({ t: 'duro', v: -car.vy }); car.y = g; car.vy = vg; } }
  else { car.y = g; car.vy = vg; }
  // assetto: il pendio, più il ruotino di coda che si alza in corsa e la rotazione
  const ptT = Math.atan2(hF - hB, pwb * 2), rlT = Math.atan2(hR - hL, ps * 2), vr = P.vr, rot = stacca(car, A, P);
  const nT = rot || (P.ta || 0) * (1 - sst(vr * 0.35, vr * 0.7, V)) - 0.035 * brk * sst(1, 10, u);   // frenando il muso affonda sull'ammortizzatore
  A.nose += clamp(nT - A.nose, -0.5 * dt, 0.34 * dt); const ks = Math.min(1, dt * 12);
  car.pitch += (ptT + A.nose - car.pitch) * (rot ? 1 : ks); car.bodyRoll += (-rlT - car.bodyRoll) * ks + (Math.random() - 0.5) * 0.004 * soft * Math.min(1, V / 10);
  A.flap += ((A.lev > 0.2 || V > 20 ? 0.5 : 0) - A.flap) * Math.min(1, dt * 1.5); A.al = A.nose; A.stall = 0; A.h = 0; A.vsi = 0; A.edge = 0;
  setPose(A, car.yaw, car.pitch, -car.bodyRoll); A.V = [fx * u, 0, fz * u];
  // si stacca: portanza più che pari al peso
  if (rot && (u / P.vs) ** 2 * A.nose / P.as > 1.02) return lift(car, A, P, -car.bodyRoll);
  if (car.y > g + 0.6 && u > P.vs * 0.5) { A.V[1] = car.vy; car.fly = car.air = true; car.events.push({ t: 'takeoff', fall: true }); return; }
  // urti a terra: la forma vera contro muri, pali, muretti e veicoli; collide resta per quello che si sbalza via con la fusoliera (gt71)
  const ne = car.events.length; car.collide(); for (let i = ne; i < car.events.length; i++) { const e = car.events[i]; if (e.t === 'hit' && e.v > 17) { car.events.length = i; return schianta(car, A, Math.max(e.v, V), 'palazzo'); } }
  urtaATerra(car, A, P, dt);
}
function schianta(car, A, v, how) { car.fly = car.air = false; A.V = [0, 0, 0]; car.u *= 0.1; car.v = 0; A.lev = A.eng = 0; car.events.push({ t: 'crash', v: Math.max(9, v), how, x: car.x, z: car.z }); }

// ---- in volo
function flyStep(car, A, P, dt, thr, brk, pw) {
  const w = car.w, F = A.F, U = A.U, V = A.V, I = A.st, v = Math.max(0.5, Math.hypot(V[0], V[1], V[2])), Vh = [V[0] / v, V[1] / v, V[2] / v], R = leftOf(A).map((q) => -q);
  const y0 = car.y; tieni(car, A); A.flying += dt; A.roof = null;
  const uu = dot(Vh, U), uf = dot(Vh, F), ur = dot(Vh, R), al = Math.atan2(-uu, uf), be = Math.asin(clamp(ur, -1, 1));   // incidenza e derapata
  const gam = Math.asin(clamp(Vh[1], -1, 1)), q2 = (v / P.vs) ** 2, bank = Math.atan2(-R[1], U[1]);
  const floor = under(car, A, car.x, car.z, car.y), h = car.y - floor; A.h = h; A.vsi = V[1];
  // ---- quello che si vuole: inclinazione o rollio, richiamata
  let pc = 0, nc = 1, x = I.r, y = I.p; const edge = edgeOf(car, A, P, v, Vh);
  
  let free = A.free && !A.solo && !edge;
  if (free) {
    pc = (x + I.y * 0.12) * P.pr * clamp(v / P.vs / 1.3, 0.25, 1);
    const n0 = clamp(U[1] * Math.sqrt(Math.max(0, 1 - Vh[1] * Vh[1])) + (Vh[1] * dot(Vh, U)), -1, 1);   // il carico che tiene dritta la traiettoria, com'è messo adesso
    nc = y >= 0 ? n0 + y * (P.nm - n0) : n0 + y * (P.nm * 0.45 + n0);
  } else {
    if (edge) x = edge * 0.95;
    // non si chiede più di quanto le ali reggano a questa velocità: è quello che evita lo stallo in virata
    const nav = Math.min(P.nm, 0.9 * q2), fm = Math.min(P.fi, Math.acos(clamp(1 / Math.max(1.02, nav), 0, 1)));
    if (A.solo) { const s = A.solo; s.t += dt; const q = sst(12, 30, s.t); x = edge ? x : clamp(mix(s.bank, s.bank * 0.4 + s.lato * 0.16, q) / Math.max(0.2, fm), -1, 1); y = 0; }
    else if (!edge) x = clamp(x + I.y * 0.22, -1, 1);   // il timone tira giù anche un po' l'ala da quella parte
    const db = near2(x * fm - bank, 0); pc = clamp(db * P.ar * 0.55, -P.pr, P.pr) * (Math.abs(bank) > 1.9 ? 1.3 : 1);
    let gT = A.solo ? mix(A.solo.gam, Math.min(A.solo.gam, -0.2 - 0.2 * sst(30, 70, A.solo.t)), sst(12, 30, A.solo.t)) : y >= 0 ? y * P.gu : y * P.gd; const r = v / P.vs, tira = clamp(1 - y * 1.3, 0, 1);
    if (A.su) { if (h > 15 || Math.abs(y) > 0.15 || A.lev < 0.6) A.su = 0; else gT = 0.08; }   // staccati a levetta ferma: la salita dolce di un aereo regolato per il decollo, per i primi metri
    if (gT > 0) gT *= sst(1.05, 1.45, r);   // piano non si sale: prima la velocità
    if (car.y > P.cei - 150) gT = Math.min(gT, clamp((P.cei - car.y) / 150, -0.2, 1) * P.gu);
    // troppo piano per reggersi: a levetta ferma si perde quota adagio (tolta manetta, è così che ci si posa), più piano ancora il muso cade;
    // tirando la si tiene su finché le ali reggono
    if (r < 1.2) gT = Math.min(gT, A.solo && gT < 0 ? gT : y * P.gd * (y < 0 ? 1 : 0) - tira * (Math.min(0.12, clamp((1.2 - r) * 14, 0, 2.6) / v) + clamp((1.02 - r) * 1.4, 0, 0.25)));
    const gd = clamp((gT - gam) * 2.1, -0.9, 1.35) * Math.min(1.3, 34 / v + 0.45), cb = Math.max(0.2, Math.cos(bank));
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
  const T = push(P, A, v, pw), side = -G * 2.2 * q2 * clamp(be, -0.5, 0.5) / (1 + q2 * 0.12);
  const gearD = P.gear ? A.gear * 0.35 * q2 * 0.35 : 0, D = drag(P, v) + P.ki * G * Math.abs(n) ** 1.6 / Math.max(0.3, q2) ** 0.8 + stall * G * 0.45 * Math.min(2, q2) + A.air * Math.min(4.5, 0.55 * q2) + gearD + Math.abs(be) * G * 0.25 * Math.min(4, q2);
  const thin = car.y > P.cei ? (car.y - P.cei) * 0.012 : 0;
  const a = [0, 0, 0]; for (let i = 0; i < 3; i++) a[i] = ld[i] * nl + F[i] * T - Vh[i] * D + R[i] * side; a[1] -= G + Math.max(0, V[1]) * Math.min(1.5, thin);
  A.n = n;
  // ---- la terna gira con la traiettoria (è quello che fa «volare» il velivolo invece di trascinarlo), più i comandi
  const vf = Math.max(v, P.vs * 0.55), pr = cross(V, a), kp = 1 / (vf * vf), wx = pr.map((q) => q * kp), wp = dot(wx, R), wy = -dot(wx, U);
  const lag = Math.min(1, dt * P.ar), auth = clamp(v / P.vs, 0, 1);
  A.W[0] += (pc * auth - A.W[0]) * lag;
  A.W[1] += (clamp((ac - al) * P.ar * 0.9, -2.2, 2.2) * Math.max(0.35, auth) - A.W[1]) * Math.min(1, dt * P.ar * 2.2);
  A.W[2] += (clamp(be * 3.2, -1.2, 1.2) + I.y * (free ? 0.6 : 0.36) - A.W[2]) * lag * 1.5;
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
  A.sopraY = -1e9; A.sopraV = 0; if (urtaInVolo(car, A, P, dt)) return;
  const pa = pancia(A, P), f2 = under(car, A, car.x, car.z, Math.max(y0, car.y) + pa); if (car.y + pa <= f2 || (A.sopra && Math.abs(A.sopraY - f2) < 0.3 && V[1] < 0)) touchdown(car, A, P, f2, v); else if (A.sopra) rimbalza(car, A, P, v);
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
// un elicottero sta su un piano se lo regge da tutti e due i lati, o davanti e dietro: con un pattino solo sul ciglio e il vuoto sotto la pancia scivola giù
function regge(car, A, P, y) {
  const Z = A.vic, sy = Math.sin(car.yaw), cy = Math.cos(car.yaw), a = Math.max(0.7, P.tr / 2), b = Math.max(0.8, P.wb * 0.35); let m = 0;
  for (let i = 0; i < 4; i++) { const l = i & 1 ? a : -a, f = i & 2 ? b : -b, x = car.x + sy * f + cy * l, z = car.z + cy * f - sy * l; if (Math.abs(piano(Z, x, z, y - 0.6, y + 0.4) - y) < 1 || Math.abs(suolo(car.w, x, z, y + 0.4) - y) < 0.6) m |= 1 << i; }
  return (m & 5) > 0 && (m & 10) > 0;   // pattino destro (0, 2) e sinistro (1, 3)
}
// le ruote su un piano che non è sotto il velivolo (un bordo, il tetto di un furgone): un salto; troppo forte, a pezzi
function rimbalza(car, A, P, v) {
  const vs = A.sopraV; if (vs > 7 || (A.solo && !A.solo.posa)) return schiantaInVolo(car, A, P, v, 'palazzo', null); if (vs > 3.2) car.events.push({ t: 'duro', v: vs }); if (A.V[1] < 0.6) A.V[1] = 0.6 + vs * 0.2; car.y += 0.03;
  if (P.heli) { const dx = car.x - A.sopraX, dz = car.z - A.sopraZ, d = Math.hypot(dx, dz) || 1; A.V[0] += dx / d * 1.2; A.V[2] += dz / d * 1.2; } return false;
}
function hold(car, A) {   // muro invisibile, solo se la virata non è bastata
  const B = car.w.bounds; if (!B) return; const e = 1500;
  if (car.x < B[0] - e) { car.x = B[0] - e; A.V[0] = Math.max(0, A.V[0]); } if (car.x > B[2] + e) { car.x = B[2] + e; A.V[0] = Math.min(0, A.V[0]); }
  if (car.z < B[1] - e) { car.z = B[1] - e; A.V[2] = Math.max(0, A.V[2]); } if (car.z > B[3] + e) { car.z = B[3] + e; A.V[2] = Math.min(0, A.V[2]); }
}
// tocca terra (o acqua, o un tetto): si posa se arriva piano, con le ali in piano e il muso su
function touchdown(car, A, P, f, v) {
  const w = car.w, V = A.V, hx = Math.sin(car.yaw), hz = Math.cos(car.yaw), d = Math.max(1.5, P.wb / 2), gF = suolo(w, car.x + hx * d, car.z + hz * d, f + 0.4), gB = suolo(w, car.x - hx * d, car.z - hz * d, f + 0.4), sl = A.wet || A.roof ? 0 : (gF - gB) / (2 * d);
  const vs = -(V[1] - sl * (V[0] * hx + V[2] * hz)), tilt = Math.abs(car.bodyRoll), nose = car.pitch - Math.atan(sl), slip = Math.abs(car.v);
  const crash = (how) => { if (A.solo && A.wet) how = 'mare'; car.y = Math.max(f, car.y); car.fly = car.air = false; car.u *= 0.15; car.vy = 0; car.bank = 0; A.V = [0, 0, 0]; A.lev = A.eng = 0; car.events.push({ t: 'crash', v: Math.max(vs, v * (how === 'mare' ? 0.6 : 0.5)), how }); };
  if (P.float ? !A.wet && (Math.abs(sl) > 0.25 || v > 40) : A.wet) { if (A.wet && !P.float && !A.solo && vs < 5 && v < P.vs * 1.4 && tilt < 0.4) { car.sink = 0.01; A.off = true; car.y = 0; car.fly = car.air = false; car.u = v * 0.3; car.vy = 0; A.V = [0, 0, 0]; car.events.push({ t: 'crash', v: 6, how: 'mare', soft: true }); return; } return crash(A.wet ? 'mare' : 'terra'); }
  const lim = A.solo ? 2.6 : P.float ? 5.5 : 7;   // senza pilota nessuno richiama: o arriva piatto e adagio per puro caso, o è la fine
  if (vs > lim || tilt > 0.42 || nose < -0.16 || Math.abs(sl) > 0.3 || (P.gear && A.gear < 0.7) || slip > 14) return crash('terra');
  if (vs > (A.free ? 2.4 : 4) && A.flying > 0.4 && !A.wet) {   // rimbalza sul carrello
    if (vs > 3.2) car.events.push({ t: 'duro', v: vs }); else car.events.push({ t: 'land', v: vs, soft: true });
    V[1] = sl * v + vs * 0.22; car.y = f + 0.03; V[0] *= 0.97; V[2] *= 0.97; return;
  }
  car.fly = car.air = false; car.y = f; A.gy = f; car.vy = 0; car.u = V[0] * hx + V[2] * hz; car.v = 0; A.nose = Math.max(0, Math.min(P.as, nose)); car.bank = 0; A.W = [0, 0, 0]; A.n = 1;
  if (A.lev < 0.4 || A.solo) A.lev = 0;   // toccato col motore quasi al minimo: manetta giù, non riparte
  car.events.push(A.wet ? { t: 'splashdown', v: car.u } : { t: 'land', v: vs, u: car.u });
}

// ================================================================ elicotteri
function heliStep(car, A, P, dt, thr, brk, pw) {
  const w = car.w, F = A.F, U = A.U, V = A.V, I = A.st;
  A.off = A.off || !!car.sink; const on = !A.off && pw > 0 && (car.fly || thr > 0.05 || A.on); if (thr > 0.05) A.on = 1;
  A.spool = clamp(A.spool + (on && !(A.solo && (A.solo.posa || A.solo.rotto)) ? dt / P.sp : -dt / 6), 0, 1); A.eng += ((car.fly ? 0.55 + thr * 0.45 : A.spool * 0.3) - A.eng) * Math.min(1, dt * 3); A.lev = thr; A.gear = 1;
  if (car.sink) return;
  if (!car.fly) {   // posato: sta fermo, segue il pendio; parte quando il rotore è a regime
    let g = under(car, A, car.x, car.z, car.y); if (g < A.sost - 0.05 && Math.abs(car.x - A.sostX) + Math.abs(car.z - A.sostZ) < 0.1) { g = A.sost; A.wet = false; sul(A, car.x, car.z, g); } const c = 1.2, hs = (dx, dz) => (A.roof ? g : w.surfaceAt(car.x + dx, car.z + dz, car.y + 0.4)), fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    if (A.wet && w.groundAt(car.x, car.z) < ACQUA) { car.sink = 0.01; A.off = true; car.events.push({ t: 'crash', v: 4, how: 'mare', soft: true }); return; }
    const pt = Math.atan2(hs(fx * c, fz * c) - hs(-fx * c, -fz * c), 2 * c), rl = Math.atan2(hs(-fz * c, fx * c) - hs(fz * c, -fx * c), 2 * c), k = Math.min(1, dt * 8);
    car.pitch += (pt - car.pitch) * k; car.bodyRoll += (-rl - car.bodyRoll) * k; car.y += (g - car.y) * Math.min(1, dt * 14); if (car.y < g) car.y = g; car.u = car.v = car.r = car.vy = 0; A.h = 0; A.vsi = 0; A.n = 1; A.stall = 0; V[0] = V[1] = V[2] = 0;
    setPose(A, car.yaw, car.pitch, -car.bodyRoll);
    if (A.spool > 0.92 && thr > 0.15 && pw > 0.5) { car.fly = car.air = true; car.y = g + 0.04; V[1] = 0.5; A.flying = 0; car.events.push({ t: 'takeoff' }); }
    return;
  }
  A.flying += dt; const y0 = car.y; tieni(car, A);
  const sy = Math.sin(car.yaw), cy = Math.cos(car.yaw), floor = under(car, A, car.x, car.z, car.y), h = car.y - floor, vf = V[0] * sy + V[2] * cy, vl = V[0] * cy - V[2] * sy, vh = Math.hypot(V[0], V[2]); A.h = h; A.vsi = V[1];
  const edge = edgeOf(car, A, P, Math.max(vh, 1), [V[0] / Math.max(1, vh), 0, V[2] / Math.max(1, vh)]), free = A.free && !edge && !A.solo;
  let x = I.r, y = -I.p, z = I.y; if (edge) { x = edge * 0.9; y = Math.max(0.45, y); z = 0; } const so = A.solo; if (so) { so.t += dt; x = y = z = 0; if (!so.posa) { const q = sst(1.5, 7, so.t); y = Math.sign(so.vf) * (Math.abs(so.vf) / (so.vf < 0 ? P.vb : P.vmax)) ** 0.8 * (1 - 0.3 * q); x = so.lato * 0.55 * q; } }   // senza pilota tiene la corsa che aveva, poi piega da una parte e viene giù sempre più in fretta; chi salta giù quasi da fermo lo lascia posarsi
 
  // velocità chiesta nel sistema del velivolo: avanti, di lato; e imbardata
  const cur = (q) => Math.sign(q) * Math.abs(q) ** 1.25; let fwd = y >= 0 ? cur(y) * P.vmax : cur(y) * P.vb, lat, yaw;
  const fast = sst(6, 22, Math.abs(vf));
  if (free) { lat = -cur(x) * mix(P.vl, 0, fast * 0.8); yaw = -z * P.ya * mix(1, 0.5, fast) - fast * x * G * Math.tan(P.ti * 1.25) / Math.max(14, vf); }   // libero: la levetta è il ciclico, l'imbardata ha i suoi tasti
  else { lat = -z * P.vl * (1 - fast); yaw = mix(-x * P.ya, -x * Math.min(P.ya, G * Math.tan(P.ti * 1.45) / Math.max(12, Math.abs(vf))) * (vf < -2 ? -1 : 1), fast) - z * fast * 0.25; }
  A.W[2] += (yaw - A.W[2]) * Math.min(1, dt * P.ar * 0.8);
  // spinta orizzontale che serve: verso la velocità chiesta, più la virata (la forza centripeta) e la resistenza dell'aria
  const am = G * Math.tan(P.ti), air = G * Math.tan(P.ti * 0.62) * (vf / P.vmax) * Math.abs(vf / P.vmax);
  let af = clamp((fwd - vf) * P.ac, -am * 0.9, am * 0.8), al = clamp((lat - vl) * P.ac * 1.3, -am * 0.8, am * 0.8) + clamp(A.W[2] * vf, -am * 1.5, am * 1.5);
  // salire e scendere
  const lift = pw > 0.5 ? 1 : pw > 0 ? 0.45 : 0; let vT = thr * P.su - brk * P.giu; if (car.y > P.cei - 60) vT = Math.min(vT, clamp((P.cei - car.y) * 0.1, -3, P.su));
  if (!lift) vT = -6.5 - (h < 12 ? 0 : 1.5); else if (lift < 1) vT = Math.min(vT, 1.2) - 1.6;   // motore andato: autorotazione; motore zoppo: scende piano
  const gm = -(h * (free ? 1.1 : 0.7) + (lift ? 0.55 : 1.8)); if (vT < gm && !(so && !so.posa)) vT = gm;   // vicino a terra il cuscino d'aria rallenta la discesa
  if (edge && !A.solo && lift === 1 && h < 40) vT = Math.max(vT, 1.5);   // al bordo del mondo gira da sé: intanto non scende
  if (so) vT = so.posa ? Math.min(vT, -3.5) : mix(Math.min(0, Math.sin(so.gam) * 30), -11, sst(1, 9, so.t));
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
  A.sopraY = -1e9; A.sopraV = 0; if (urtaInVolo(car, A, P, dt)) return;
  let f2 = under(car, A, car.x, car.z, Math.max(y0, car.y)), orlo = false; if (A.sopra && A.sopraY > f2 && A.sopraY < y0 + 0.35) { orlo = A.sopraY > f2 + 1.2 && !regge(car, A, P, A.sopraY); f2 = A.sopraY; A.wet = false; sul(A, car.x, car.z, f2); }   // un pattino su un gradino più alto: si sta su quello
  if (car.y > f2 && !(A.sopra && V[1] < 0)) return; if (orlo || car.y > f2 + 0.35) return rimbalza(car, A, P, Math.hypot(V[0], V[1], V[2]));   // un pattino su un bordo mentre sotto non c'è niente: non si è posato, si scivola via di lato
  const vs = -V[1], hv = Math.hypot(V[0], V[2]), tilt = Math.acos(clamp(U[1], -1, 1));
  if (A.wet && w.groundAt(car.x, car.z) < ACQUA) { car.y = 0; car.fly = car.air = false; car.sink = 0.01; A.off = true; car.u = car.v = 0; V[0] = V[1] = V[2] = 0; car.events.push({ t: 'crash', v: Math.max(4, vs, hv), how: 'mare', soft: vs < 6 && hv < 12 && !(A.solo && !A.solo.posa) }); return; }
  const c = 1.4, e = suolo(w, car.x + sy * c, car.z + cy * c, f2 + 0.4), e2 = suolo(w, car.x - sy * c, car.z - cy * c, f2 + 0.4), steep = A.roof ? (A.roof.yr ?? A.roof.y1) - A.roof.y1 > 1.2 : Math.abs(e - e2) / (2 * c) > 0.45;
  if (vs > 7.5 || tilt > 0.6 || hv > 16 || steep || (A.solo && !A.solo.posa && (vs > 2 || hv > 3))) { car.y = f2; car.fly = car.air = false; car.u = car.v = 0; car.events.push({ t: 'crash', v: Math.max(vs, hv, 9), how: 'terra' }); V[0] = V[1] = V[2] = 0; return; }
  if (hv > 2.2 && thr + Math.abs(y) > 0.1 || hv > 4) { car.y = f2 + 0.02; V[1] = Math.max(0.2, vs * 0.2); V[0] *= 1 - 2 * dt; V[2] *= 1 - 2 * dt; if (vs > 3) car.events.push({ t: 'duro', v: vs }); return; }   // struscia coi pattini
  if (thr > 0.15 && lift) { car.y = f2 + 0.02; V[1] = 0.3; return; }
  car.y = f2; car.fly = car.air = false; A.sost = f2; A.sostX = car.x; A.sostZ = car.z; car.u = car.v = 0; V[0] = V[1] = V[2] = 0; if (vs > 3.4) car.events.push({ t: 'duro', v: vs }); car.events.push({ t: 'land', v: vs });
}

// ================================================================ urti (gt71): la forma vera contro quello che si vede (js/contatto.js)
// Si urta quando si tocca, non prima: fra l'ala e il muro può esserci un palmo d'aria. Niente si attraversa: conta tutto il volume spazzato nel passo.
const POSA = new Float64Array(12);   // la posa di prima del passo: era libera, ci si torna quando si struscia
const tieni = (car, A) => { const Q = POSA; Q[0] = car.x; Q[1] = car.y; Q[2] = car.z; Q[3] = A.F[0]; Q[4] = A.F[1]; Q[5] = A.F[2]; Q[6] = A.U[0]; Q[7] = A.U[1]; Q[8] = A.U[2]; Q[9] = car.yaw; Q[10] = car.pitch; Q[11] = car.bodyRoll; };
// torna alla posa libera di prima, scostandosi di un paio di centimetri lungo la normale se lì non si tocca altro
function indietro(car, A, P, t, m) {
  const Q = POSA; car.x = Q[0]; car.y = Q[1]; car.z = Q[2]; for (let i = 0; i < 3; i++) { A.F[i] = Q[3 + i]; A.U[i] = Q[6 + i]; } car.yaw = Q[9]; car.pitch = Q[10]; car.bodyRoll = Q[11]; car.bank = -car.bodyRoll;
  const nx = t.nx, ny = t.ny, nz = t.nz; car.x += nx * m; car.y += ny * m; car.z += nz * m; if (tocca(car, A, P.k, 0)) { car.x -= nx * m; car.y -= ny * m; car.z -= nz * m; tocca(car, A, P.k, 0); }
}
const COPIA = { nx: 0, ny: 0, nz: 0, vn: 0, x: 0, y: 0, z: 0, lx: 0, lz: 0, chi: 0, gia: false }, copia = (t) => { for (const k in COPIA) COPIA[k] = t[k]; return COPIA; };   // i contatti si riscrivono a ogni prova
const latoDi = (t) => (t.lx > 0.4 ? 1 : t.lx < -0.4 ? -1 : 0);   // da che parte del velivolo: 1 a sinistra
const botta = (car, t, v, rot) => car.events.push({ t: 'hit', v, o: t.lz, nx: t.nx, nz: t.nz, rad: 1, c: null, rot, px: t.x, py: t.y, pz: t.z });
function schiantaInVolo(car, A, P, v, how, t) {
  if (t) t = copia(t);
  if (P.heli && A.h > 3 && how !== 'mare') { const V = A.V, k = t ? 4 : -0.25; V[0] = (t ? t.nx : V[0]) * k; V[2] = (t ? t.nz : V[2]) * k; V[1] = Math.min(V[1], 0); }   // l'elicottero in quota rimbalza e resta in aria: rotto continua zoppo, scoppiato viene giù (senza, compariva a terra di colpo, gt59)
  else { car.fly = car.air = false; A.V[0] = A.V[1] = A.V[2] = 0; car.u *= 0.1; car.v = 0; A.lev = A.eng = 0; }
  if (t) indietro(car, A, P, t, 0.03); if (car.fly && A.t - (A.crT ?? -9) < 0.25) return true; A.crT = A.t; car.events.push({ t: 'crash', v: Math.max(9, v), how, x: t ? t.x : car.x, z: t ? t.z : car.z }); return true;
}
// il relitto di un elicottero scoppiato in aria viene giù e basta (gt71): quello che incontra lo scosta di lato, non lo ferma e non è un altro schianto. Le pale
// non contano più. Resta su solo se quello che lo regge sta sotto il suo peso (un terrazzo, un cornicione largo); appeso per la coda o incastrato fra due muri, scivola giù lo stesso
function relitto(car, A, P, dt) {
  const w = car.w, V = A.V, s = A.solo; A.sopra = 0; if (s.giu === undefined || car.y < s.giu - 0.15) { s.giu = car.y; s.fermo = 0; } else s.fermo += dt;
  if (s.libero > 0) { s.libero -= dt; return false; } const n = tocca(car, A, P.k, dt), Z = A.vic; let nx = 0, nz = 0, su = 0, sx = 0, sz = 0, k = 0;
  for (let i = 0; i < n; i++) {
    const t = Z.t[i], c = cheCosa(w, Z, t), che = c.t; if (t.chi === ROTORE || che === 'chioma' || che === 'cavo') continue;
    if (che === 'palo' || che === 'albero' || che === 'muretto') { if (che === 'muretto') { if (w.smashWall) w.smashWall(c.c, V[0], V[2]); } else butta(w, c.c, V[0], V[2], car.x, car.z); continue; }
    if (t.piano > 0.85 && t.alto < suolo(w, t.x, t.z, t.alto) + 0.12) continue; k++; const l = Math.hypot(t.nx, t.nz);
    if (t.ny > 0.5) { su++; sx += t.x - car.x; sz += t.z - car.z; const dx = car.x - t.x, dz = car.z - t.z, d = Math.hypot(dx, dz) || 1; nx += dx / d; nz += dz / d; } else if (l > 0.05) { nx += t.nx / l; nz += t.nz / l; }
  }
  if (!k) return false; const Q = POSA, y = car.y, l = Math.hypot(nx, nz);
  if (s.fermo > 0.5) { if (su && Math.hypot(sx, sz) < 1.5 * su) { car.y = Q[1]; car.fly = car.air = false; A.sost = car.y; A.sostX = car.x; A.sostZ = car.z; V[0] = V[1] = V[2] = 0; car.u = car.v = 0; return true; } s.volte = (s.volte || 0) + 1; s.libero = 0.6 * s.volte; s.fermo = 0; return false; }
  car.x = Q[0]; car.z = Q[2]; for (let i = 0; i < 3; i++) { A.F[i] = Q[3 + i]; A.U[i] = Q[6 + i]; } car.yaw = Q[9]; car.pitch = Q[10]; car.bodyRoll = Q[11]; car.bank = -car.bodyRoll; if (su) { car.y = Math.max(y, Q[1]); V[1] = Math.max(V[1], -0.5); }
  if (l > 0.1) { nx /= l; nz /= l; car.x += nx * 2.4 * dt; car.z += nz * 2.4 * dt; const q = V[0] * nx + V[2] * nz; if (q < 1.2) { V[0] += nx * (1.2 - q); V[2] += nz * (1.2 - q); } }
  tocca(car, A, P.k, 0); return false;
}
// un palo, un'insegna, un semaforo: ognuno va giù a modo suo
const butta = (w, c, vx, vz, x, z) => { if (!c) return; if (c.ib !== undefined) w.semaforo(c, vx, vz); else if (w.smash) w.smash(c, vx, vz, x, z); };
// true: schiantato
function urtaInVolo(car, A, P, dt) {
  if (P.heli && A.solo && A.solo.rotto) return relitto(car, A, P, dt);
  const V = A.V, v = Math.hypot(V[0], V[1], V[2]), F = A.F, U = A.U, w = car.w; A.hitCD = Math.max(0, (A.hitCD || 0) - dt); A.sopra = 0;
  // il monte e l'acqua: muso, ali, coda, pale che affondano
  if (A.h < 60) { const lx = U[1] * F[2] - U[2] * F[1], ly = U[2] * F[0] - U[0] * F[2], lz = U[0] * F[1] - U[1] * F[0]; for (const p of sagoma(P.k).punte) {
    const f = p[0], u = p[1], l = p[2], part = p[3], x = car.x + F[0] * f + U[0] * u + lx * l, y = car.y + F[1] * f + U[1] * u + ly * l, z = car.z + F[2] * f + U[2] * u + lz * l; if (part === 'rotore' && A.spool < 0.05) continue;
    let g = suolo(w, x, z, y - 0.5); const mare = g < ACQUA; if (mare) g = P.float && part !== 'muso' ? -0.5 : 0; if (y >= g || (A.flying < 1.5 && part !== 'muso')) continue;
    if (v > 11 || part === 'rotore' || (A.solo && !A.solo.posa)) { if (part === 'ala' && !A.solo && y > g - 1.1 && v < P.vs * 1.5) { if (!A.hitCD) { A.hitCD = 0.5; car.events.push({ t: 'duro', v: 4.5 }); } A.W[0] = Math.sign(l) * 0.8; continue; }
      if ((part === 'coda' || part === 'corpo') && !A.solo && !mare && A.gear > 0.5 && y > g - 0.6 && V[1] > -6 && U[1] > 0.85 && F[1] > 0) { if (!A.hitCD) { A.hitCD = 0.5; car.events.push({ t: 'duro', v: 4.5 }); } A.W[1] = Math.min(A.W[1], -0.35); continue; }   // la coda che gratta la pista quando si richiama troppo: scintille, non la fine
      A.V[1] = Math.max(0, V[1]); return schiantaInVolo(car, A, P, v, mare ? 'mare' : 'terra', null); }
  } }
  const n = tocca(car, A, P.k, dt); if (!n) return false; const Z = A.vic; let peggio = null, solo = !!A.solo;
  for (let i = 0; i < n; i++) {
    const t = Z.t[i], c = cheCosa(w, Z, t), che = c.t, chi = t.chi, ala = chi === ALA, l = latoDi(t); if (che === 'niente') continue;
    if (che === 'cavo') return schiantaInVolo(car, A, P, v, 'cavi', null);
    if (che === 'chioma' || che === 'albero' || che === 'palo' || che === 'muretto') {   // rami, pali, siepi: si va via col danno, e forte col tronco contro è la fine
      if (c.c && c.c === A.giaUrtato && A.t - A.giaT < 0.2 && che !== 'chioma') continue;
      const m = che === 'chioma' ? 0 : c.c && c.c.mass || 0.03; if (che === 'albero' && t.vn > 0 && v > (solo ? 14 : 30) && !ala && m > 0.055) return schiantaInVolo(car, A, P, v, 'albero', null);
      if (chi === ROTORE && che !== 'chioma' && t.vn > 13 && m > 0.055) return schiantaInVolo(car, A, P, v, 'palazzo', t);
      if (che === 'muretto') { if (w.smashWall) w.smashWall(c.c, V[0], V[2]); } else if (che !== 'chioma' && c.c) { A.giaUrtato = c.c; A.giaT = A.t; butta(w, c.c, V[0], V[2], car.x, car.z); }
      if (!A.hitCD) { A.hitCD = 0.3; botta(car, t, chi === ROTORE ? 5 : clamp(v * (m ? 0.4 : 0.2), 3, 16), chi === ROTORE); }
      if (A.frenoT !== A.t) { A.frenoT = A.t; const k = Math.pow(che === 'chioma' ? 0.988 : ala ? 0.95 : 0.85, dt * 120); V[0] *= k; V[2] *= k; if (ala) { A.W[0] -= l * 0.5 * dt * 120; A.W[2] -= l * 0.3 * dt * 120; } } continue;
    }
    if (t.piano > 0.85 && t.alto < suolo(w, t.x, t.z, t.alto) + 0.12) continue;   // un pavimento a filo del suolo, lì dove si tocca, è il suolo: ci pensano le punte e chi posa. Un tetto no: l'ala lo urta
    // le ruote su un piano: ci pensa chi posa il velivolo; un gradino basso si salta
    if ((chi === RUOTE || chi === CARRELLO) && ((t.piano > 0.85 && t.ny > 0.3) || t.alto < car.y + 0.35)) { if (t.piano > 0.85 && t.alto > (A.sopraY ?? -1e9)) { A.sopra = 1; A.sopraY = t.alto; A.sopraX = t.x; A.sopraZ = t.z; } if (t.vn > A.sopraV) A.sopraV = t.vn; continue; }
    if (t.gia && t.vn < 1 && chi !== ROTORE) continue; if (!peggio || t.vn > peggio.vn) peggio = t;
    // contro un muro ci si schianta; a sfiorarlo di striscio si perde vernice, non la vita. Senza pilota nessuno rimedia
    if (t.vn > (chi === ROTORE ? 13 : P.heli ? 7 : ala ? 5 : 3.5) || (solo && t.vn > 0.3 && !A.solo.posa)) return schiantaInVolo(car, A, P, v, 'palazzo', t);
  }
  if (!peggio) return false; const t = copia(peggio), vn = Math.max(0, t.vn);
  if (t.chi === ROTORE) { if (!A.hitCD) { A.hitCD = 0.4; A.W[2] += (latoDi(t) || 1) * 0.8; botta(car, t, 11, true); } if (!t.gia) indietro(car, A, P, t, 0.03); V[0] += t.nx * (vn + 3); V[1] += t.ny * (vn + 0.6); V[2] += t.nz * (vn + 3);
    if (Math.abs(t.ny) > 0.7) { const dx = car.x - t.x, dz = car.z - t.z, d = Math.hypot(dx, dz) || 1; V[0] += dx / d * 0.8; V[2] += dz / d * 0.8; } return false; }   // la pala che scende su un comignolo spinge via da lì
  if (!t.gia) indietro(car, A, P, t, 0.03); const k = -(V[0] * t.nx + V[1] * t.ny + V[2] * t.nz), q = Math.max(k, 0) * 1.3 + (t.gia ? 0.4 : 0.05); V[0] += t.nx * q; V[1] += t.ny * q; V[2] += t.nz * q;
  if (t.chi === ALA) { A.W[0] *= -0.2; A.W[2] += latoDi(t) * (t.nx * F[0] + t.nz * F[2] < 0 ? 0.25 : -0.05); }   // l'ala che struscia resta indietro
  if ((vn > 1.5 || v > 15) && !A.hitCD) { A.hitCD = 0.3; botta(car, t, Math.max(vn * 1.6, Math.min(9, v * 0.12))); }
  return false;
}
// a terra: gli stessi volumi contro muri, pali, muretti, veicoli. Piano ci si ferma e si gira via, ad andatura si va in pezzi
function urtaATerra(car, A, P, dt) {
  const v = Math.abs(car.u), w = car.w; A.hitCD = Math.max(0, (A.hitCD || 0) - dt); if (v < 0.02 && Math.abs(car.r) < 0.01) return false;
  const n = tocca(car, A, P.k, dt, true); if (!n) return false; const Z = A.vic, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), sg = Math.sign(car.u); let peggio = null;
  for (let i = 0; i < n; i++) {
    const t = Z.t[i], c = cheCosa(w, Z, t), che = c.t, chi = t.chi, l = latoDi(t); if (che === 'cavo' || che === 'chioma' || che === 'niente') continue;
    if (t.alto < car.y + 0.4 && (t.piano > 0.5 || chi === RUOTE || chi === CARRELLO) || t.piano > 0.5 && (chi === RUOTE || chi === CARRELLO)) continue;   // pavimenti, cordoli e gradini: ci pensano le ruote
    if (che === 'palo' || che === 'albero' || che === 'muretto') {   // alberelli, insegne, siepi: vanno giù e tirano il muso da quella parte
      if (che === 'muretto') { if (w.smashWall) w.smashWall(c.c, fx * car.u, fz * car.u); } else butta(w, c.c, fx * car.u, fz * car.u, t.x, t.z); const m = che === 'muretto' ? 0.02 : c.c.mass;
      if (v > 4 && !A.hitCD) { A.hitCD = 0.25; botta(car, t, clamp(v * (che === 'muretto' ? 0.2 : 0.35), 2, 12)); } car.u *= 1 - Math.min(0.3, m * 1.5); if (che !== 'muretto') car.r += l * sg * Math.min(0.9, v * 0.05) * Math.min(1, Math.abs(t.lx) / 3); continue;
    }
    if (t.gia && t.vn < 0.3) continue; if (!peggio || t.vn > peggio.vn) peggio = t;
  }
  if (!peggio) return false; const t = copia(peggio), vn = t.vn, ala = t.chi === ALA; if (v > (ala ? 20 : 17) && vn > (ala ? 8 : 17) || A.solo && v > 9 && vn > 3) { schianta(car, A, v, 'palazzo'); return true; }
  if (t.gia) { if (vn > 0) { car.x += t.nx * 0.03; car.z += t.nz * 0.03; } return false; }
  const l = latoDi(t); indietro(car, A, P, t, 0.03); if (v > 2 && !A.hitCD) { A.hitCD = 0.25; botta(car, t, vn > 1 ? Math.min(16, v) : clamp(v * 0.3, 2, 7)); }
  if (vn > 1 || vn > v * 0.5) { car.u *= -0.15; A.lev = 0; } else car.u *= 0.985; car.r = l * sg * Math.min(0.6, v * 0.1) * (ala ? 1 : 0.4); return false;
}
// resta senza pilota (chi si è lanciato, gt71): tiene manetta, rotta, salita o discesa e inclinazione che aveva, quindi va dove era puntato; dopo un po',
// senza nessuno che lo corregga, il muso scende e un'ala cala: prima o poi viene giù sempre. Un elicottero da cui si salta a terra quasi fermo si posa da sé
export function abbandona(car, rotto) {
  const A = voloOf(car), V = A.V, v = Math.hypot(V[0], V[1], V[2]), P = car.S.volo, L1 = A.U[2] * A.F[0] - A.U[0] * A.F[2], bank = clamp(Math.atan2(L1, A.U[1]), -1.4, 1.4);
  A.solo = { t: rotto ? 60 : 0, gam: v > 3 ? Math.asin(clamp(V[1] / v, -1, 1)) : 0, bank, lato: bank ? Math.sign(bank) : car.x & 1 ? 1 : -1, vf: car.u, posa: !rotto && P.heli && A.h < 7 && v < 5, rotto: !!rotto }; if (rotto) A.lev = 0; A.st.p = A.st.r = A.st.y = 0;
}
