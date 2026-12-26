// Ribaltamento (gt72): quando un'auto perde le ruote da sotto (un colpo forte di fianco, una rampa presa con due ruote, un cordolo di traverso
// scivolando forte, un atterraggio storto, il ciglio di una scarpata, uno scoppio) smette di stare sui binari della guida e diventa un corpo rigido
// vero, nelle tre dimensioni: la scatola della carrozzeria coi suoi spigoli e quattro ruote sulle molle, contro terreno, ponti, rampe, tetti, muri,
// pali e gli altri veicoli. A passo fisso (1/120 s, disegno interpolato). Quando si ritrova sulle ruote torna alla guida di sempre, dov'è e con la
// velocità che ha; se si ferma su un fianco o sul tetto resta lì e non costa più niente finché qualcuno non la tocca.
// Un modulo solo per la mia auto, il traffico, le auto smosse e i relitti: chi si sta ribaltando ha .rib (un Corpo, da una riserva di MAX).
// Finché nessuno si ribalta non cambia un numero della guida: qui dentro si guarda e basta. Due ruote, barche e velivoli hanno le loro cadute.
// Corpo: baricentro p, velocità v, giro w (rad/s, nel mondo), assetto q. Assi del modello: x a sinistra, y in alto, z avanti.
import * as THREE from 'three';

const PASSO = 1 / 120, G = 9.81, MAX = 24, MOSSI = 10, NC = 56, NP = 24;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), segno = (v) => (v < 0 ? -1 : 1), liscia = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// ---------------------------------------------------------------- la sagoma di un veicolo: spigoli, baricentro, inerzie, quanto è facile rovesciarlo
// v: voce del catalogo (js/vehicles.js), S: scheda della guida. null per chi non si ribalta così
const FORME = new Map();
export function forma(k, v, S) {
  let F = FORME.get(k); if (F !== undefined) return F;
  if (!v || v.two || v.boat || v.plane || v.air || v.pedal || v.bici || !S) { FORME.set(k, null); return null; }
  const P = v.P || {}, L = v.L, W = v.W, H = v.H, m = S.m, grosso = m > 4500, h = clamp(grosso ? Math.max(S.h, H * 0.42) : S.ev ? S.h * 0.86 : S.h, H * 0.3, H * 0.46), t = W / 2 - 0.09;
  const y0 = (P.y0 || 0.16) + 0.06, hb = P.hb || H * 0.66, hr = H - 0.03, tw = (v.H > (P.hr || H) + 0.3 ? 0.96 : P.tw || 0.7), cassa = v.H > (P.hr || H) + 0.3;
  const za = P.fa ? L / 2 - P.fa : S.a, zb = P.ra ? L / 2 - P.ra : S.b, z1 = cassa ? L / 2 - 2.1 : P.dB ? L / 2 - P.dB + 0.1 : L * 0.05, z2 = cassa ? -L / 2 + 0.05 : P.eC ? -L / 2 + P.eC - 0.05 : -L * 0.22;
  const a = [t, 0, za, -t, 0, za, t, 0, -zb, -t, 0, -zb], X = (x, y, z) => a.push(x, y, z, -x, y, z), hw = W / 2;
  X(hw * 0.975, y0, L * 0.475); X(hw * 0.975, y0, -L * 0.475); X(hw * 0.985, y0 + 0.06, 0); X(hw * 0.97, hb - 0.12, L * 0.465); X(hw * 0.97, hb - 0.06, -L * 0.465); X(hw * 0.985, hb - 0.02, 0); X(hw * tw, hr, z1); X(hw * tw, hr, z2);
  if (z1 - z2 > 3.2) X(hw * tw, hr, (z1 + z2) / 2); if (cassa) X(hw * 0.92, (P.hr || H) - 0.03, L / 2 - 0.5);
  const n = a.length / 3, l = new Float64Array(a); for (let i = 0; i < n; i++) l[i * 3 + 1] -= h;
  const kz = (W * W + H * H) / 12, kx = (L * L + H * H) / 12.5, ky = (L * L + W * W) / 12, r = Math.hypot(h, t), io = kz + h * h + t * t;
  // wr: giro (rad/s) che basta a rovesciarla da ferma sulle ruote di un lato; vc: velocità di traverso che la rovescia se le ruote si piantano
  F = { k, L, W, H, m, h, t, n, l, tw, hr, hb, ix: 1 / (m * kx), iy: 1 / (m * ky), iz: 1 / (m * kz), kz, r, io, wr: Math.sqrt(2 * G * (r - h) / io), vc: Math.sqrt(2 * G * (r - h) * io) / h, ssf: t / h, mu: S.mu || 1, rag: Math.hypot(L / 2, W / 2, H - h) + 0.05, grosso };
  FORME.set(k, F); return F;
}

// ---------------------------------------------------------------- il mondo attorno, messo da js/main.js (e dalle prove): schede, veicoli vicini, che succede negli urti
export const RIB = {
  spec: null, veicoli: null,            // specOf e VEHICLES
  vicini: null,                         // (R, lista) → aggiunge gli altri veicoli { x, y, z, yaw, L, W, H, vx, vz, ... } entro pochi metri
  colpo: null,                          // (R, e): un colpo della carrozzeria (e: lx, ly, lz nel modello, dx, dy, dz verso cui va la lamiera, v m/s, x, y, z, su: contro un altro veicolo)
  striscia: null,                       // (R, x, y, z, v, i): la lamiera striscia (v m/s)
  sosta: null,                          // (b): auto in sosta toccata → diventa un corpo libero (js/main.js looseParked)
  molle: null,                          // (x, z, y): vero sull'erba, sulla terra, sulla sabbia
  attivi: [], acceso: true, nati: 0, perche: {},
};
const LIBERI = [];
const schedaDi = (o) => { const k = o.S && o.S.forma !== undefined ? o.S.forma : o.k !== undefined && typeof o.k === 'number' ? o.k : o.M ? o.M.veh : -1; return k; };
// la forma del veicolo o: Car (o.veh), traffico (o.k) o lasciato in giro (o.M.veh)
export function formaDi(o) {
  const k = o.veh !== undefined ? o.veh : schedaDi(o); if (k < 0 || !RIB.spec) return null;
  const F = FORME.get(k); return F !== undefined ? F : forma(k, RIB.veicoli[k], RIB.spec(k));
}

// ---------------------------------------------------------------- il corpo
class Corpo {
  constructor() {
    this.p = new Float64Array(3); this.v = new Float64Array(3); this.w = new Float64Array(3); this.p0 = new Float64Array(3); this.anc = new Float64Array(8); this.q = new THREE.Quaternion(); this.q0 = new THREE.Quaternion(); this.R = new Float64Array(9);   // colonne: sinistra, su, avanti
    this.pos = new THREE.Vector3(); this.quat = new THREE.Quaternion();   // quello che si disegna (origine del modello)
    this.n = 0; this.C = []; for (let i = 0; i < NC; i++) this.C.push({ i: 0, rx: 0, ry: 0, rz: 0, nx: 0, ny: 0, nz: 0, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, pen: 0, m1: 0, m2: 0, kn: 0, ka: 0, kb: 0, jn: 0, ja: 0, jb: 0, js: 0, g: 0, bias: 0, molla: false, veh: null, nuovo: true, vn: 0 });
    this.near = []; this.altri = []; this.tn = new Float64Array(NP * 3); this.tx = new Float64Array(NP); this.tz = new Float64Array(NP); this.toc = new Uint8Array(NP); this.L = {}; this.buono = new Float64Array(3);
  }
  get su() { return this.R[4]; }   // quanto il tetto guarda in alto: 1 sulle ruote, 0 su un fianco, -1 sul tetto
  get lato() { return this.R[1]; }   // quanto il fianco sinistro guarda in alto
  get rovesciata() { return this.R[4] < 0.55; }
}
function assi(R) { const { x, y, z, w } = R.q, M = R.R; M[0] = 1 - 2 * (y * y + z * z); M[1] = 2 * (x * y + z * w); M[2] = 2 * (x * z - y * w); M[3] = 2 * (x * y - z * w); M[4] = 1 - 2 * (x * x + z * z); M[5] = 2 * (y * z + x * w); M[6] = 2 * (x * z + y * w); M[7] = 2 * (y * z - x * w); M[8] = 1 - 2 * (x * x + y * y); }
const _e = new THREE.Euler(), _v = new THREE.Vector3(), I3 = new Float64Array(3);
// I⁻¹ · (x, y, z) → I3
function inv(R, x, y, z) { const M = R.R, F = R.F, a = (M[0] * x + M[1] * y + M[2] * z) * F.ix, b = (M[3] * x + M[4] * y + M[5] * z) * F.iy, c = (M[6] * x + M[7] * y + M[8] * z) * F.iz; I3[0] = M[0] * a + M[3] * b + M[6] * c; I3[1] = M[1] * a + M[4] * b + M[7] * c; I3[2] = M[2] * a + M[5] * b + M[8] * c; }
function impulso(R, rx, ry, rz, jx, jy, jz) { const v = R.v, w = R.w, k = R.im; v[0] += jx * k; v[1] += jy * k; v[2] += jz * k; inv(R, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx); w[0] += I3[0]; w[1] += I3[1]; w[2] += I3[2]; }
const massa = (R, rx, ry, rz, nx, ny, nz) => { const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx; inv(R, cx, cy, cz); return R.im + cx * I3[0] + cy * I3[1] + cz * I3[2]; };

// nasce il corpo di o (Car, traffico o lasciato) con la posa e la velocità che ha. tipo: 'car' per Car. perche: solo per le prove e le statistiche
export function nasce(o, perche, F = formaDi(o)) {
  if (!RIB.acceso || !F || o.rib || o.dead) return null; if (o.S === undefined) { let n = 0; for (const q of RIB.attivi) if (!q.fermo) n++; if (n >= MOSSI) return null; }   // la mia si ribalta sempre
  let R = LIBERI.pop();
  if (!R) { if (RIB.attivi.length >= MAX) return null; else R = new Corpo(); }
  const auto = o.S !== undefined && o.step !== undefined, S = auto ? o.S : null, m = auto ? S.m : o.m || F.m;
  R.F = F; R.o = o; R.auto = auto; R.m = m; R.im = 1 / m; if (Math.abs(m - F.m) > 1) { const k = F.m / m; R.F = F = { ...F, m, ix: F.ix * k, iy: F.iy * k, iz: F.iz * k }; }
  const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), pit = auto ? o.pitch + o.bodyPitch : o.pitch !== undefined ? o.pitch - (o.tuf || 0) : (o.pit || 0) + (o.bp || 0), rol = auto ? -clamp(-o.roll, -0.3, 0.3) + o.bodyRoll : o.roll !== undefined ? -(o.roll || 0) : (o.rol || 0) + (o.br || 0);
  R.q.setFromEuler(_e.set(-pit, o.yaw, -rol, 'YXZ')); assi(R); const y = o.y + (auto ? o.dS || 0 : 0);
  R.p[0] = o.x + R.R[3] * F.h; R.p[1] = y + R.R[4] * F.h; R.p[2] = o.z + R.R[5] * F.h; R.p0.set(R.p); R.q0.copy(R.q); R.buono.set(R.p);
  R.v[0] = auto ? fx * o.u + fz * o.v : o.vx || 0; R.v[2] = auto ? fz * o.u - fx * o.v : o.vz || 0; R.v[1] = auto ? clamp(o.vy || 0, -40, 20) : 0;
  if (auto && !o.air) R.v[1] = clamp(R.v[1], -3, 3);
  R.w[0] = 0; R.w[1] = auto ? o.r : o.w || 0; R.w[2] = 0;
  R.qx = o.x; R.qz = o.z; R.t = R.quiT = R.acc = R.quieto = R.sopraT = R.aria = R.strT = R.salvaT = R.ancT = 0; R.fermo = R.posata = R.posataDetta = false; R.dorme = 0; R.st = R.st0 = R.stT = 0; R.spinta = 0; R.acqua = 0; R.perche = perche; R.fumo = false; R.tonfoT = R.latta = R.raschia = R.paura = -9; R.n = 0; R.fatti = 0; R.sbattuto = 0; R.tn.fill(1e9); R.toc.fill(0); R.gas = 0; R.cop = R.regge = R.lato_ = false; R.pav = y; R.sol = 1e9; R.rz = 0; R.slancio = R.prova = R.colpi = R.verso = 0; R.mu = F.mu; R.spintaT = 0;
  R.yaw = o.yaw; R.o = o; R.W0 = o.W; o.rib = R; o.vy = 0; if (!auto) { o.balla = false; if (o.tuf) o.tuf = 0; }
  RIB.attivi.push(R); RIB.nati++; RIB.perche[perche] = (RIB.perche[perche] || 0) + 1; mostra(R, 1); scrivi(R); return R;
}
// il corpo se ne va (rimessa sulle ruote, tolta, rimessa in strada)
export function muore(R) {
  const i = RIB.attivi.indexOf(R); if (i < 0) return; RIB.attivi.splice(i, 1); const o = R.o; if (o && o.rib === R) o.rib = null; if (o && !R.auto && R.W0) o.W = R.W0; R.o = R.dmg = null; R.altri.length = R.near.length = 0; if (LIBERI.length < MAX) LIBERI.push(R);
}
export function togli(o) { if (o.rib) muore(o.rib); }
// passa da un padrone all'altro (scendo e l'auto resta lì rovesciata; ci risalgo)
export function eredita(da, a) { const R = da.rib; if (!R) return null; da.rib = null; if (!R.auto && R.W0) da.W = R.W0; R.o = a; R.auto = a.S !== undefined && a.step !== undefined; R.W0 = a.W; a.rib = R; R.st = 0; scrivi(R); return R; }

// da dentro il corpo a chi lo possiede: posizione, quota del punto più basso, direzione, velocità (gli urti nel piano di js/bodies.js leggono queste)
function scrivi(R) {
  const o = R.o, M = R.R, F = R.F, L = R.L, hh = Math.hypot(M[6], M[8]); if (hh > 0.35) R.yaw = Math.atan2(M[6], M[8]);
  let b = 1e9, a = -1e9; for (let i = 0; i < F.n; i++) { const j = i * 3, y = M[1] * F.l[j] + M[4] * F.l[j + 1] + M[7] * F.l[j + 2]; if (y < b) b = y; if (y > a) a = y; } R.basso = b; R.alto = a - b;
  const k = 1 - liscia(0.25, 0.9, M[4]); o.x = L.x = R.pos.x + R.quat2x * k; o.z = L.z = R.pos.z + R.quat2z * k;   // il baricentro; quando torna dritta, il punto della strada sotto l'auto
  o.y = R.pos.y + R.quat2y + b; o.yaw = L.yaw = R.yaw;
  const s = Math.sin(R.yaw), c = Math.cos(R.yaw), lh = Math.abs(M[0] * c - M[2] * s), uh = Math.abs(M[3] * c - M[5] * s); R.W = Math.max(F.W * 0.75, lh * F.W + uh * F.H * 0.94);
  L.vx = R.v[0]; L.vz = R.v[2]; L.w = R.w[1];
  if (R.auto) { o.u = s * L.vx + c * L.vz; o.v = c * L.vx - s * L.vz; o.r = L.w; o.vy = R.v[1]; o.air = R.aria > 0.12 && !R.fermo; } else { o.vx = L.vx; o.vz = L.vz; o.w = L.w; o.W = R.W; if (o.hx !== undefined) { o.hx = s; o.hz = c; o.v = Math.max(0, L.vx * s + L.vz * c); } }
}
// quello che gli urti nel piano (js/bodies.js) hanno cambiato da quando l'ho scritto
function leggi(R) {
  const o = R.o, L = R.L; let vx, vz, w; if (R.auto) { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); vx = s * o.u + c * o.v; vz = c * o.u - s * o.v; w = o.r; } else { vx = o.vx; vz = o.vz; w = o.w; }
  const dx = o.x - L.x, dz = o.z - L.z, ax = vx - L.vx, az = vz - L.vz, aw = w - L.w; if (!(Math.abs(dx) + Math.abs(dz) + Math.abs(ax) + Math.abs(az) + Math.abs(aw) > 1e-5)) return;
  R.p[0] += dx; R.p[2] += dz; R.p0[0] += dx; R.p0[2] += dz; R.v[0] += ax; R.v[2] += az; R.w[1] += clamp(aw, -3, 3);
  const d = Math.hypot(ax, az); if (d > 1.5) { const k = Math.min(1.6, d * 0.12) * segno(R.basso + 0.5); R.w[0] += az / d * k * 0.6; R.w[2] -= ax / d * k * 0.6; R.sbattuto = 0.3; }
  if (d > 0.12 || Math.hypot(dx, dz) > 0.01) sveglia(R);
}
export function sveglia(R) { if (R.fermo) { R.fermo = false; } R.quieto = R.ancT = R.quiT = 0; }
function mostra(R, a) {   // a: da dove era (0) a dov'è (1)
  const p = R.p, o = R.p0, F = R.F; R.quat.copy(R.q0).slerp(R.q, a); _v.set(0, F.h, 0).applyQuaternion(R.quat); R.quat2x = _v.x; R.quat2y = _v.y; R.quat2z = _v.z;
  R.pos.set(o[0] + (p[0] - o[0]) * a - _v.x, o[1] + (p[1] - o[1]) * a - _v.y, o[2] + (p[2] - o[2]) * a - _v.z);
}

// ---------------------------------------------------------------- i contatti
function contatto(R, i, rx, ry, rz, nx, ny, nz, pen, m1, m2, veh = null) {
  if (R.n >= NC || pen !== pen) return null; const c = R.C[R.n++], M = R.R; c.i = i; c.rx = rx; c.ry = ry; c.rz = rz; c.nx = nx; c.ny = ny; c.nz = nz; c.pen = pen; c.m1 = m1; c.m2 = m2; c.jn = c.ja = c.jb = c.js = 0; c.molla = false; c.g = c.bias = 0; c.veh = veh; c.vt = 0;
  // attrito: a lungo il muso (a) e di traverso (b), sul piano del contatto
  let d = M[6] * nx + M[7] * ny + M[8] * nz, ax = M[6] - nx * d, ay = M[7] - ny * d, az = M[8] - nz * d, l = Math.sqrt(ax * ax + ay * ay + az * az); if (l < 0.2) { d = M[0] * nx + M[1] * ny + M[2] * nz; ax = M[0] - nx * d; ay = M[1] - ny * d; az = M[2] - nz * d; l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; }
  c.ax = ax /= l; c.ay = ay /= l; c.az = az /= l; c.bx = ny * az - nz * ay; c.by = nz * ax - nx * az; c.bz = nx * ay - ny * ax;
  c.kn = 1 / massa(R, rx, ry, rz, nx, ny, nz); c.ka = 1 / massa(R, rx, ry, rz, ax, ay, az); c.kb = 1 / massa(R, rx, ry, rz, c.bx, c.by, c.bz);
  const v = R.v, w = R.w; c.vn = (v[0] + w[1] * rz - w[2] * ry) * nx + (v[1] + w[2] * rx - w[0] * rz) * ny + (v[2] + w[0] * ry - w[1] * rx) * nz; return c;
}
// sotto la volta di una galleria, un ponte o un solaio: il suolo degli spigoli in alto si cerca dalla quota della strada, se no è quello di sopra (il monte,
// l'impalcato) che pare un muro; e in cima c'è un soffitto contro cui si sbatte. R.pav: la strada sotto il baricentro, R.cop: al coperto, R.sol: il solaio
function copertura(R, W) {
  const p = R.p, g = W.surfaceAt(p[0], p[2], quota(R, p[1]), 0.6); if (!R.cop || g < p[1] + 0.8) R.pav = g; let c = W.soffitto ? W.soffitto(p[0], p[2], R.pav + 0.6) : 1e9; R.sol = 1e9;
  if (c > 1e8) { const s = W.surfaceAt(p[0], p[2], 1e9, 0.6); if (s > R.pav + 2.2 && s > p[1] + 0.3) c = R.sol = s - 0.4; } R.cop = c < 1e8;
}
const quota = (R, y) => (R.cop && y > R.pav + 1.5 ? R.pav + 1.5 : y);
const WM = 12.5, WZ = 0.42, SAG = G / (WM * WM);   // molle delle ruote: frequenza (rad/s), smorzamento; quanto cedono da ferme
function terreno(R, W, i, x, y, z) {
  if (R.cop && y > R.pav + 1.8) { const c = Math.min(R.sol, W.soffitto ? W.soffitto(x, z, R.pav + 0.6) : 1e9); if (y > c) { const p = R.p; R.toc[i] = 0; contatto(R, i, x - p[0], y - p[1], z - p[2], 0, -1, 0, y - c, 0.4, 0.4); return; } }
  const Y = quota(R, y), g = W.surfaceAt(x, z, Y, 0.6), ruota = i < 4; let d = g - y; if (ruota) d += SAG * Math.max(0, R.R[4]); if (d <= 0) { R.toc[i] = 0; return; }
  const T = R.tn, j = i * 3; if (Math.abs(R.tx[i] - x) + Math.abs(R.tz[i] - z) > 0.08 || T[j] > 1e8) {   // pendenza sotto il punto: si rifà solo se si è mosso
    const e = 0.22, q = Y + 0.1, gx = (W.surfaceAt(x + e, z, q, 0.6) - W.surfaceAt(x - e, z, q, 0.6)) / (2 * e), gz = (W.surfaceAt(x, z + e, q, 0.6) - W.surfaceAt(x, z - e, q, 0.6)) / (2 * e), l = 1 / Math.sqrt(1 + gx * gx + gz * gz); T[j] = -gx * l; T[j + 1] = l; T[j + 2] = -gz * l; R.tx[i] = x; R.tz[i] = z;
  }
  let nx = T[j], ny = T[j + 1], nz = T[j + 2]; const p = R.p, rx = x - p[0], ry = y - p[1], rz = z - p[2]; let pen = d * ny;
  if (d > 0.8 && ny > 0.6 || d > 2.5) { const l = Math.hypot(rx, rz) || 1; nx = -rx / l; nz = -rz / l; ny = 0; pen = 0.25; }   // dentro un salto di quota verticale: è un muro, si torna indietro
  R.toc[i] = 1; const soffice = RIB.molle && !ruota && RIB.molle(x, z, y) ? 1 : 0;
  if (ruota) {
    const gira = R.R[4] > 0.5, c = contatto(R, i, rx, ry, rz, nx, ny, nz, 0, gira ? 0.12 + (R.auto ? 0 : 0.35) : 0.6, 0.85 * Math.min(1.15, R.mu || 1)); if (!c) return; if (gira && R.gas) { c.vt = R.gas * 6; c.m1 = 0.55; }
    if (pen < 0.2 && ny > 0.5) { const m = R.m / 4, k = m * WM * WM, b = 2 * WZ * m * WM; c.molla = true; c.g = 1 / (PASSO * (b + PASSO * k)); c.bias = pen * PASSO * k * c.g; c.kn = 1 / (1 / c.kn + c.g); } else c.pen = pen - 0.12;
  } else contatto(R, i, rx, ry, rz, nx, ny, nz, pen, soffice ? 0.7 : 0.56, soffice ? 0.7 : 0.56);
}
const dentro = (x, z, r) => { let k = false; const n = r.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) k = !k; return k; };
// una cresta che spunta in mezzo, fra uno spigolo e l'altro: ci si posa sopra col corpo
function pancia(R, W) {
  const p = R.p, x = p[0], z = p[2], y = quota(R, p[1]), d = W.surfaceAt(x, z, y, 0.6) - p[1] + 0.3; if (d <= 0 || d > 1.1) return;
  const e = 0.3, gx = (W.surfaceAt(x + e, z, y, 0.6) - W.surfaceAt(x - e, z, y, 0.6)) / (2 * e), gz = (W.surfaceAt(x, z + e, y, 0.6) - W.surfaceAt(x, z - e, y, 0.6)) / (2 * e), l = 1 / Math.sqrt(1 + gx * gx + gz * gz); contatto(R, 98, 0, -0.3, 0, -gx * l, l, -gz * l, d * l, 0.56, 0.56);
}
// un'asta verticale in (x, z) fra y0 e y1, raggio r, contro la scatola del veicolo
function asta(R, x, z, r, y0, y1, veh) {
  const M = R.R, F = R.F, p = R.p, hw = F.W / 2, hl = F.L / 2; let best = 1e9, by = 0, bx = 0, bz = 0;
  for (let k = -2; k <= 2; k++) {
    const y = clamp(p[1] + k * 0.45, y0, y1), ex = x - p[0], ey = y - p[1], ez = z - p[2], lx = M[0] * ex + M[1] * ey + M[2] * ez, ly = M[3] * ex + M[4] * ey + M[5] * ez + F.h, lz = M[6] * ex + M[7] * ey + M[8] * ez;
    const a = hw + r - Math.abs(lx), b = hl + r - Math.abs(lz), c = Math.min(F.H - ly, ly - 0.1) + r; if (a <= 0 || b <= 0 || c <= 0) continue; const q = Math.min(a, b, Math.abs(M[4]) < 0.6 ? c : 1e9); if (q < best) { best = q; by = y; const s = q === a ? segno(lx) : q === b ? segno(lz) : ly > F.H / 2 ? 1 : -1, j = q === a ? 0 : q === b ? 6 : 3; bx = -M[j] * s; bz = -M[j + 2] * s; }
  }
  if (best > 1e8) return false; const l = Math.hypot(bx, bz); if (l < 0.15) return false; contatto(R, 99, x - bx / l * r - p[0], by - p[1], z - bz / l * r - p[2], bx / l, 0, bz / l, Math.min(best, 0.4), 0.35, 0.35, veh); return true;
}
function muri(R, W) {
  const F = R.F, p = R.p, v = R.v, sp = Math.hypot(v[0], v[2]);
  for (const c of R.near) {
    if (c.veh || c.b && c.b.dead || c.w && c.w.dead) continue;
    if (c.r) {
      const y0 = c.y0 === undefined ? -1e9 : c.y0, y1 = c.y1 === undefined ? 1e9 : c.y1; if (y0 > p[1] + F.rag || y1 < p[1] - F.rag) continue;
      const b = c.bb; if (b && (p[0] + F.rag < b[0] || p[0] - F.rag > b[2] || p[2] + F.rag < b[1] || p[2] - F.rag > b[3])) continue; const r = c.r, n = r.length;
      for (let i = 0; i < F.n; i++) {
        const j = i * 3, x = p[0] + R.wp[j], y = p[1] + R.wp[j + 1], z = p[2] + R.wp[j + 2]; if (y < y0 || y > y1 || b && (x < b[0] || x > b[2] || z < b[1] || z > b[3]) || !dentro(x, z, r)) continue;
        let bd = 1e9, bx = 0, bz = 0; for (let q = 0, k = n - 2; q < n; k = q, q += 2) { const dx = r[q] - r[k], dz = r[q + 1] - r[k + 1], t = clamp(((x - r[k]) * dx + (z - r[k + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = r[k] + dx * t - x, ez = r[k + 1] + dz * t - z, d = ex * ex + ez * ez; if (d < bd) { bd = d; bx = ex; bz = ez; } }
        const d = Math.sqrt(bd) || 1e-6, su = y1 - y; if (su < Math.max(0.35, d) && p[1] > y1 - 0.1) contatto(R, i, R.wp[j], R.wp[j + 1], R.wp[j + 2], 0, 1, 0, su, 0.5, 0.5); else contatto(R, i, R.wp[j], R.wp[j + 1], R.wp[j + 2], bx / d, 0, bz / d, Math.min(d, 0.5), 0.4, 0.4);
      }
      for (let q = 0; q < n; q += 2) if (Math.abs(r[q] - p[0]) < F.rag && Math.abs(r[q + 1] - p[2]) < F.rag) asta(R, r[q], r[q + 1], 0, y0, Math.min(y1, p[1] + 3), null);
    } else if (c.c) {
      const x = c.c[0], z = c.c[1]; if (Math.abs(x - p[0]) > F.rag + c.c[2] || Math.abs(z - p[2]) > F.rag + c.c[2]) continue; const y0 = c.y0 === undefined ? W.groundAt(x, z) : c.y0, y1 = c.y1 === undefined ? y0 + (c.b ? (c.b.car ? 1.5 : Math.max(0.6, c.b.len || 1.2)) : 4) : c.y1; if (y0 > p[1] + 2 || y1 < p[1] - 2) continue;
      if (c.b && !c.b.car && (sp > 2.5 || c.b.mass < 0.05)) { const n0 = R.n; if (asta(R, x, z, c.c[2], y0, y1, null)) { R.n = n0; W.smash(c.b, v[0], v[2], p[0], p[2]); const k = 1 - c.b.mass * Math.min(1.6, 1280 / R.m); v[0] *= k; v[2] *= k; } continue; }
      if (c.b && c.b.car) { const n0 = R.n; if (asta(R, x, z, c.c[2], y0, y1, null)) { R.n = n0; if (R.basso + p[1] < y1 && RIB.sosta) RIB.sosta(c.b); } continue; }
      asta(R, x, z, c.c[2], y0, y1, null);
    } else if (c.seg) {
      const s = c.seg, top = c.h !== undefined ? Math.max(c.y + c.h, c.ya || -1e9, c.yb || -1e9) : c.y + (c.tun ? 6.2 : 2.6), y0 = c.y - 1; if (p[1] > top + 0.35 || p[1] + F.rag < y0) continue;
      const dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, e = (p[0] - s[0]) * nx + (p[2] - s[1]) * nz, g = segno(e);
      for (let i = 0; i < F.n; i++) {
        const j = i * 3, y = p[1] + R.wp[j + 1]; if (y > top || y < y0) continue; const x = p[0] + R.wp[j] - s[0], z = p[2] + R.wp[j + 2] - s[1], d = (x * nx + z * nz) * g, t = (x * dx + z * dz) / l; if (d >= 0.08 || t < -0.05 || t > l + 0.05) continue;
        if (c.w) { if (sp > 2.2) { W.smashWall(c, v[0], v[2]); v[0] *= 0.95; v[2] *= 0.95; break; } }
        contatto(R, i, R.wp[j], R.wp[j + 1], R.wp[j + 2], nx * g, 0, nz * g, Math.min(0.4, 0.08 - d), 0.35, 0.35);
      }
      if (Math.abs(s[0] - p[0]) < F.rag && Math.abs(s[1] - p[2]) < F.rag) asta(R, s[0], s[1], 0.05, y0, top, null); if (Math.abs(s[2] - p[0]) < F.rag && Math.abs(s[3] - p[2]) < F.rag) asta(R, s[2], s[3], 0.05, y0, top, null);
    }
  }
}
// sopra un altro veicolo: cofano e tetto reggono (di fianco ci pensano gli urti nel piano, vedi scavalca)
function sopra(R) {
  const F = R.F, p = R.p;
  for (const q of R.altri) {
    const s = Math.sin(q.yaw), c = Math.cos(q.yaw), hl = q.L / 2, hw = (q.rib ? q.rib.W : q.W) / 2, H = q.rib ? q.rib.p[1] - q.y + 0.4 : q.H || altezza(q), y0 = q.y; if (p[1] + R.basso < y0 + 0.3) continue;
    for (let i = 0; i < F.n; i++) {
      const j = i * 3, y = p[1] + R.wp[j + 1]; if (y > y0 + H || y < y0 + 0.25) continue; const x = p[0] + R.wp[j] - q.x, z = p[2] + R.wp[j + 2] - q.z, a = x * s + z * c, b = x * c - z * s; if (Math.abs(a) > hl || Math.abs(b) > hw) continue;
      const top = y0 + (H > 1.9 || Math.abs(a - -0.1 * hl) < hl * 0.5 ? H : Math.min(H, 0.95)), d = top - y; if (d <= 0) continue; contatto(R, i, R.wp[j], R.wp[j + 1], R.wp[j + 2], 0, 1, 0, Math.min(d, 0.35), 0.4, 0.4, q);
    }
  }
}
const altezza = (q) => { const F = formaDi(q); return F ? F.H : 1.5; };
// due veicoli di cui uno si sta ribaltando: passa sopra l'altro (lo reggono cofano e tetto) o si toccano di fianco? (js/bodies.js, contact)
export function scavalca(A, B) { const a = A.rib && !A.rib.fermo && A.y > B.y + 0.55, b = B.rib && !B.rib.fermo && B.y > A.y + 0.55; return a || b; }

function risolvi(R) {
  const v = R.v, w = R.w, C = R.C, n = R.n, E = 0.1;
  for (let i = 0; i < n; i++) { const c = C[i]; c.e = !c.molla && c.vn < -1.6 ? -c.vn * E : 0; }
  for (let it = 0; it < 9; it++) for (let i = 0; i < n; i++) {
    const c = C[i], { rx, ry, rz } = c; let vx = v[0] + w[1] * rz - w[2] * ry, vy = v[1] + w[2] * rx - w[0] * rz, vz = v[2] + w[0] * ry - w[1] * rx;
    let va = vx * c.ax + vy * c.ay + vz * c.az, j0 = c.ja, l = c.m1 * c.jn; c.ja = clamp(j0 - (va - c.vt) * c.ka, -l, l); let d = c.ja - j0;
    const vb = vx * c.bx + vy * c.by + vz * c.bz, k0 = c.jb; l = c.m2 * c.jn; c.jb = clamp(k0 - vb * c.kb, -l, l); const f = c.jb - k0; if (d || f) impulso(R, rx, ry, rz, c.ax * d + c.bx * f, c.ay * d + c.by * f, c.az * d + c.bz * f);
    vx = v[0] + w[1] * rz - w[2] * ry; vy = v[1] + w[2] * rx - w[0] * rz; vz = v[2] + w[0] * ry - w[1] * rx; const vn = vx * c.nx + vy * c.ny + vz * c.nz; j0 = c.jn;
    c.jn = Math.max(0, j0 - (vn - c.e - c.bias + c.g * j0) * c.kn); d = c.jn - j0; if (d) impulso(R, rx, ry, rz, c.nx * d, c.ny * d, c.nz * d);
  }
}
// fuori da quello che si è compenetrato: si sposta e si gira quanto basta, senza dare velocità
function fuori(R) {
  const C = R.C, n = R.n, p = R.p, D = R.fv || (R.fv = new Float64Array(6)); let tanto = false; for (let i = 0; i < n; i++) if (C[i].pen > 0.015) { tanto = true; break; } if (!tanto) return; D.fill(0);
  for (let it = 0; it < 4; it++) for (let i = 0; i < n; i++) {
    const c = C[i]; if (c.molla || c.pen <= 0.015) continue; const { rx, ry, rz, nx, ny, nz } = c, u = (D[0] + D[4] * rz - D[5] * ry) * nx + (D[1] + D[5] * rx - D[3] * rz) * ny + (D[2] + D[3] * ry - D[4] * rx) * nz, a = Math.min(0.05, (c.pen - 0.012) * 0.25) , j0 = c.js; c.js = Math.max(0, j0 + (a - u) * c.kn); const j = c.js - j0; if (!j) continue;
    D[0] += nx * j * R.im; D[1] += ny * j * R.im; D[2] += nz * j * R.im; inv(R, (ry * nz - rz * ny) * j, (rz * nx - rx * nz) * j, (rx * ny - ry * nx) * j); D[3] += I3[0]; D[4] += I3[1]; D[5] += I3[2];
  }
  p[0] += D[0]; p[1] += D[1]; p[2] += D[2]; gira(R, D[3], D[4], D[5]);
}
function gira(R, x, y, z) { const q = R.q, a = x / 2, b = y / 2, c = z / 2, qx = q.x, qy = q.y, qz = q.z, qw = q.w; q.set(qx + a * qw + b * qz - c * qy, qy + b * qw + c * qx - a * qz, qz + c * qw + a * qy - b * qx, qw - a * qx - b * qy - c * qz).normalize(); }

// un passo fisso
function passo1(R, W) {
  const F = R.F, h = PASSO, p = R.p, v = R.v, w = R.w; R.p0.set(p); R.q0.copy(R.q); const alza = R.rz > 0; if (alza) rialza(R, h); else { v[1] -= G * h; dondola(R, h); } assi(R);
  const M = R.R, l = F.l, P = R.wp || (R.wp = new Float64Array(NP * 3)); for (let i = 0; i < F.n; i++) { const j = i * 3, a = l[j], b = l[j + 1], c = l[j + 2]; P[j] = M[0] * a + M[3] * b + M[6] * c; P[j + 1] = M[1] * a + M[4] * b + M[7] * c; P[j + 2] = M[2] * a + M[5] * b + M[8] * c; }
  if (alza) { R.n = 0; muri(R, W); const y = p[1]; v.fill(0); w.fill(0); fuori(R); p[1] = y; assi(R); return 9; }   // si scosta dal muro mentre gira
  R.n = 0; for (let i = 0; i < F.n; i++) terreno(R, W, i, p[0] + P[i * 3], p[1] + P[i * 3 + 1], p[2] + P[i * 3 + 2]); pancia(R, W); const nt = R.n;
  if (R.near.length) muri(R, W); if (R.altri.length) sopra(R);
  // qualcosa la regge da sotto? Toccando solo di lato si scivola giù, non si resta appesi; appoggiata di lato a un muro o a un'altra auto non è in bilico
  R.regge = R.acqua > 0; R.lato_ = false; for (let i = 0; i < R.n; i++) { const c = R.C[i]; if (c.ny > 0.3) R.regge = true; else if (c.ny > -0.5) R.lato_ = true; } if (!R.regge) for (let i = 0; i < R.n; i++) R.C[i].m1 = R.C[i].m2 = 0.05;
  if (R.acqua > 0) { const k = Math.exp(-2.2 * h), a = Math.exp(-2.5 * h); v[0] *= k; v[2] *= k; v[1] = v[1] * k + 7 * h * Math.min(1, R.acqua); w[0] *= a; w[1] *= a; w[2] *= a; }
  if (R.n) { R.aria = 0; risolvi(R); if (nt) R.terraT = 0; } else R.aria += h;
  // la lamiera che si piega mangia il rotolare quando è lento: ci si pianta, non si trema
  const sv = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), sw = Math.sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); if (R.n) { const k = Math.exp(-h * (0.35 + (R.n > 2 ? 3.2 : 0.3) * (1 - liscia(0.2, 1.3, sw + sv * 0.35)) * (R.st || R.spinta || !R.lato_ && M[4] > 0.3 && M[4] < 0.88 ? 0.15 : 1))); w[0] *= k; w[1] *= k; w[2] *= k; }
  if (sw > 11) { const k = 11 / sw; w[0] *= k; w[1] *= k; w[2] *= k; } if (sv > 75) { const k = 75 / sv; v[0] *= k; v[1] *= k; v[2] *= k; }
  p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h; gira(R, w[0] * h, w[1] * h, w[2] * h); if (R.n) fuori(R); assi(R);
  // mai sotto il suolo: se il baricentro ci finisce (una parete verticale presa in pieno) si torna all'ultimo posto buono
  const g = W.surfaceAt(p[0], p[2], quota(R, p[1]), 0.6); if (g > p[1] + 0.05) { if (g > p[1] + 0.8) { const B = R.buono, y = W.surfaceAt(B[0], B[2], B[1], 0.6), ex = B[0] - p[0], ez = B[2] - p[2], l = Math.hypot(ex, ez), k = Math.min(1, 0.09 / (l || 1)); p[0] += ex * k; p[2] += ez * k; if (l < 0.1) p[1] = Math.min(Math.max(p[1], y + 0.45), p[1] + 0.09); const e = (v[0] * ex + v[2] * ez) / (l * l || 1); if (e < 0) { v[0] -= 1.15 * e * ex; v[2] -= 1.15 * e * ez; } } else { p[1] += Math.min(g - p[1] + 0.05, 0.08); if (v[1] < 0) v[1] = 0; } } else R.buono.set(p);
  for (let i = 0; i < R.n; i++) { const c = R.C[i], dv = c.jn * R.im * (c.molla ? 0.4 : 1); if (c.vn < -1.3 && dv > 0.5) segna(R, c, -c.vn, dv); }
  return sv + sw * 0.6;
}
// il colpo più forte del fotogramma
const E = { lx: 0, ly: 0, lz: 0, dx: 0, dy: 0, dz: 0, v: 0, dv: 0, x: 0, y: 0, z: 0, su: null, i: 0 };
function segna(R, c, v, dv) { if (dv * Math.min(v, 8) <= R.botto) return; R.botto = dv * Math.min(v, 8); const M = R.R, e = R.E || (R.E = { ...E }); e.lx = M[0] * c.rx + M[1] * c.ry + M[2] * c.rz; e.ly = M[3] * c.rx + M[4] * c.ry + M[5] * c.rz + R.F.h; e.lz = M[6] * c.rx + M[7] * c.ry + M[8] * c.rz; e.dx = c.nx; e.dy = c.ny; e.dz = c.nz; e.v = v; e.dv = dv; e.x = R.p[0] + c.rx; e.y = R.p[1] + c.ry; e.z = R.p[2] + c.rz; e.su = c.veh; e.i = c.i; }

// sterzando a destra e a sinistra l'auto sul tetto o su un fianco dondola: chi tiene il ritmo prende lo slancio e si rimette sulle ruote. Tenendo
// premuto da una parte sola non basta: la spinta dura un attimo e poi va ridata dall'altra. Chi ci prova da INSISTE secondi, a qualunque ritmo, ce la fa:
// al colpo dopo l'auto ci arriva da sola, come spinta a mano
const INSISTE = 6;
function dondola(R, h) {
  const M = R.R, F = R.F, w = R.w;
  if (R.spinta) {   // a mano, da fuori: la si rialza spingendo, piano e senza strappi
    const su = R.spinta, vuole = (F.grosso ? 0.95 : 1.7) * clamp((R.spintaT += h) * 3, 0.2, 1) * (M[4] > 0.35 ? 0.75 : 1), wz = M[6] * w[0] + M[7] * w[1] + M[8] * w[2], a = clamp((su * vuole - wz) * 14, -26, 26) * h; w[0] += M[6] * a; w[1] += M[7] * a; w[2] += M[8] * a;
    if (M[4] > 0.82) R.spinta = 0; else if (R.spintaT > 4.5) raddrizza(R); else if (R.spintaT > 2.2 && !R.voltata) { R.voltata = true; if (M[4] < R.su0 + 0.25) R.spinta = -su; } return;   // non viene: si prova dall'altra parte
  }
  const s = Math.abs(R.st) > 0.25 ? segno(R.st) : 0; R.stT += h; if (M[4] > 0.6 || F.grosso || R.t < 0.8) { R.st0 = R.slancio = R.prova = R.colpi = 0; return; }
  if (R.stT > 2.5) R.prova = R.colpi = 0; else if (R.st0) R.prova += h;
  if (R.stT > 1.3) R.slancio = 0; if (!s) return; if (s !== R.st0) { if (++R.colpi > 4 && R.prova > INSISTE) { R.spinta = Math.abs(M[1]) > 0.35 ? -segno(M[1]) : s; R.spintaT = 0; R.voltata = false; R.su0 = M[4]; R.prova = R.colpi = 0; return; } R.slancio = R.stT > 0.24 && R.stT < 1.3 && R.st0 ? Math.min(9, R.slancio + 1) : 0; R.st0 = s; R.stT = 0; } if (R.stT > 0.32 || !R.n) return;
  // quanto pesa sullo spigolo su cui dovrebbe girare: il primo colpo la solleva appena, ognuno dato a tempo vale di più
  const l = Math.hypot(M[6], M[8]) || 1, dx = -M[8] / l * s, dz = M[6] / l * s; let b = 0.1; for (let i = 0; i < R.n; i++) { const c = R.C[i], q = c.rx * dx + c.rz * dz; if (q > b) b = q; }
  const a = s * (1.2 + 0.4 * R.slancio) * G * b * F.m * F.iz * h; w[0] += M[6] * a; w[1] += M[7] * a; w[2] += M[8] * a;
}
// ultima risorsa (incastrata fra muri): la si gira di peso sulle ruote dov'è, in un secondo scarso e senza scatti
export function raddrizza(R) {
  (R.qa || (R.qa = new THREE.Quaternion())).copy(R.q); (R.qb || (R.qb = new THREE.Quaternion())).setFromEuler(_e.set(0, R.yaw, 0, 'YXZ')); const g = R.W_ ? R.W_.surfaceAt(R.p[0], R.p[2], quota(R, R.p[1] + 0.5), 0.6) : R.p[1] - R.F.h;
  R.ya = R.p[1]; R.yb = g + R.F.h + 0.06; R.rd = R.rz = 0.35 + 0.3 * R.qa.angleTo(R.qb); R.spinta = R.spinta || 1; sveglia(R);
}
function rialza(R, h) { R.rz -= h; const k = liscia(0, 1, 1 - R.rz / R.rd); R.q.slerpQuaternions(R.qa, R.qb, k); R.p[1] = R.ya + (R.yb - R.ya) * k + 0.2 * Math.sin(Math.PI * k); if (R.rz <= 0) { R.rz = 0; R.spinta = 0; } }
// a piedi, spingendola: gira dalla parte più corta; se è proprio sul tetto, via da chi spinge (hx, hz).
export function spingi(R, hx, hz) {
  if (!R || R.o === null || R.R[4] > 0.7) return false; const M = R.R; let s; if (Math.abs(M[1]) > 0.35) s = -segno(M[1]); else s = segno(M[8] * (hx - R.p[0]) - M[6] * (hz - R.p[2]));
  R.spinta = s; R.spintaT = 0; R.voltata = false; R.su0 = M[4]; sveglia(R); R.verso = s * (M[8] * (hx - R.p[0]) - M[6] * (hz - R.p[2])); return true;   // verso > 0: da come sta girando si allontana da chi spinge; < 0: gli scende incontro (chi è dalla parte delle ruote la tira giù)
}
// uno scoppio (o qualunque strappo): velocità in più e giro in più
export function strappo(R, vx, vy, vz, wx, wy, wz) { const v = R.v, w = R.w; v[0] += vx; v[1] = Math.max(v[1], 0) + vy; v[2] += vz; w[0] += wx; w[1] += wy; w[2] += wz; sveglia(R); }

// un fotogramma. W: il mondo. Restituisce: 0 si muove ancora, 1 ferma (non costa più niente), 2 è tornata sulle ruote (il corpo non c'è più: o ha posa e velocità sue)
export function passo(R, W, dt) {
  const o = R.o; R.W_ = W; leggi(R); R.t += dt; if (R.fermo && !R.st && !R.spinta && !R.gas) return 1; if (R.fermo) sveglia(R);
  const p = R.p, v = R.v; R.near.length = 0; W.nearColliders(p[0], p[2], R.F.rag + 0.6 + Math.hypot(v[0], v[2]) * dt, R.near); R.altri.length = 0; if (RIB.vicini) RIB.vicini(R, R.altri);
  const gw = W.groundAt(p[0], p[2]); R.acqua = gw < -0.6 && p[1] < 0.9 ? clamp((0.9 - p[1]) / 1, 0, 1) : 0;
  copertura(R, W); R.acc = Math.min(R.acc + dt, 0.1); R.botto = 0; let q = 9; while (R.acc >= PASSO) { R.acc -= PASSO; q = passo1(R, W); R.quieto = q < 0.32 && R.n > 2 && R.regge ? R.quieto + PASSO : 0; R.salvaT = q < 1.2 && R.regge ? R.salvaT + PASSO : 0; }
  mostra(R, R.acc / PASSO);
  if (R.botto > 1.2 && RIB.colpo) RIB.colpo(R, R.E);
  if (RIB.striscia && (R.strT -= dt) <= 0) { const sp = Math.hypot(v[0], v[2]); if (sp > 2.5) for (let i = 0; i < R.n; i++) { const c = R.C[(i + (R.fatti++ % 7)) % R.n]; if (c.i > 3 && c.i < 90 && c.jn > 0 && c.ny > 0.5) { RIB.striscia(R, p[0] + c.rx, p[1] + c.ry, p[2] + c.rz, sp); break; } } R.strT = 0.03; }
  // di nuovo sulle ruote?
  const su = R.R[4], w = R.w; let ruote = 0; for (let i = 0; i < 4; i++) ruote += R.toc[i];
  const piana = su > 0.72 && Math.abs(W.surfaceAt(R.pos.x, R.pos.z, R.pos.y + 0.5, 0.7) - R.pos.y) < 0.55;   // in bilico su un ciglio non è ancora sulla strada: col gas si tira fuori
  if (piana && ruote >= 3 && !R.spinta && Math.abs(v[1]) < 2.2 && Math.abs(w[0] * R.R[6] + w[1] * R.R[7] + w[2] * R.R[8]) < 1.3 && (ruote === 4 || R.t > 0.5)) { R.sopraT += dt; if (R.sopraT > 0.05) { rimessa(R, W); return 2; } } else R.sopraT = 0;
  scrivi(R); R.ruoteGiu = ruote;
  const bil = su > 0.3 && su < 0.88 && !R.lato_;   // in bilico su due ruote non ci si ferma: o cade o è davvero appoggiata a qualcosa
  // se in qualche secondo non si è spostata (o striscia a pochi centimetri al secondo) è ferma, anche se fra due spigoli vibra ancora
  const A = R.anc, M = R.R; if (!R.n || R.rz || Math.abs(p[0] - A[0]) + Math.abs(p[1] - A[1]) + Math.abs(p[2] - A[2]) > 0.06 + 0.05 * R.ancT || M[3] * A[3] + M[4] * A[4] + M[5] * A[5] < 0.9995 - 0.0004 * R.ancT || M[6] * A[6] + M[8] * A[7] < M[6] * M[6] + M[8] * M[8] - 0.03) { A[0] = p[0]; A[1] = p[1]; A[2] = p[2]; A[3] = M[3]; A[4] = M[4]; A[5] = M[5]; A[6] = M[6]; A[7] = M[8]; R.ancT = 0; } else R.ancT += dt;
  if (R.st || R.spinta || R.gas || Math.hypot(p[0] - R.qx, p[2] - R.qz) > 2.5) { R.qx = p[0]; R.qz = p[2]; R.quiT = 0; } else R.quiT += dt;   // chi si dibatte sul posto fra una volta e un pendio, dopo una dozzina di secondi resta dove tocca
  if (R.quieto > (bil ? 1.5 : 0.35) || (R.salvaT > (bil ? 6 : 2.5) || R.ancT > (bil ? 6 : 4) || R.quiT > 12 && R.n > 1 && R.regge) && !R.st && !R.spinta && !R.gas) { v.fill(0); w.fill(0); R.p0.set(p); R.q0.copy(R.q); R.acc = 0; mostra(R, 1); scrivi(R); R.fermo = R.posata = true; if (piana) { rimessa(R, W); return 2; } return 1; }
  return 0;
}
// torna alla guida: stessa posa, stessa velocità; molle e assetto partono da dov'è e finiscono da soli
const _P = [0, 0];
function rimessa(R, W) {
  const o = R.o, q = R.quat; scrivi(R); const M = R.R, yaw = R.yaw; _e.setFromQuaternion(q, 'YXZ'); const pit = -_e.x, rol = -_e.z, x = R.pos.x, z = R.pos.z, y = R.pos.y;
  const vx = R.v[0], vy = R.v[1], vz = R.v[2], wy = R.w[1], g = W.surfaceAt(x, z, y + 0.3, 0.7), wp = -(R.w[0] * M[0] + R.w[1] * M[1] + R.w[2] * M[2]), wr = -(R.w[0] * M[6] + R.w[1] * M[7] + R.w[2] * M[8]), auto = R.auto; muore(R);
  o.x = x; o.z = z; o.yaw = yaw;
  if (auto) {
    const s = Math.sin(yaw), c = Math.cos(yaw); o.u = s * vx + c * vz; o.v = c * vx - s * vz; o.r = wy; o.y = g; o.vy = 0; o.air = false; o.volava = false; o.sosta(); o.dS = clamp(y - g, -0.14, 0.14); o.zr = undefined; o.vS = o.vR = clamp(vy, -2, 2); o.pitch = pit; o.roll = rol; o.bodyPitch = o.bodyRoll = 0; o.pV = clamp(wp, -1.5, 1.5); o.rV = clamp(wr, -1.5, 1.5); o.wallT = 0; o.sale = o.salita = 0; o.botta = Math.hypot(vx, vz) > 3 ? 0.5 : 0; o.colpo = 0;
    if (o.inWater === undefined) o.inWater = 0;
  } else {
    o.y = y; o.vx = vx; o.vz = vz; o.w = wy; o.br = o.br || 0; o.bp = 0;
    if (o.pitch !== undefined) { o.pitch = pit; o.br = rol; o.roll = -rol; } else { const pr = RIB.pendenza ? RIB.pendenza(W, x, z, g, yaw, o.L, o.W, _P) : _P; o.br = rol - (pr[1] || 0); o.bp = pit - (pr[0] || 0); }
    o.balla = true; o.bpv = clamp(wp, -1.5, 1.5); o.brv = clamp(wr, -1.5, 1.5); o.vx += 1e-4;
  }
}

// ---------------------------------------------------------------- quando succede. Mai per la velocità o lo sterzo da soli: ci vuole una causa
// il giro d'avvio attorno al muso (lato > 0: cade verso sinistra), k volte quello che basta a rovesciarla da ferma, e quanto salta (vy)
function avvia(o, perche, lato, k, vy = 0) { const R = nasce(o, perche); if (!R) return null; const M = R.R, a = -lato * k * R.F.wr; R.w[0] += M[6] * a; R.w[1] += M[7] * a; R.w[2] += M[8] * a; R.v[1] += vy; return R; }
// un urto: cambio di velocità (dx, dz) nel mondo. Lo chiamano sussulta (js/urti.js) e scuoti (js/car.js). peso: un muro alto spinge tutta la fiancata e rovescia
// meno di un altro veicolo, che colpisce in basso. Qui si prende nota; si decide quando tocca al veicolo (guarda), a urti finiti
export function urtato(o, dx, dz, peso = 1) {
  if (o.rib || dx * dx + dz * dz < 9) return; const s = Math.sin(o.yaw), c = Math.cos(o.yaw), l = (dx * c - dz * s) * peso; if (Math.abs(l) < 3) return; o.ribU = (o.ribU || 0) + l;
}
// un fotogramma di un veicolo sulle sue ruote: c'è una causa? (vx, vz) dove va. Restituisce il corpo appena nato, o null
export function guarda(o, dt, W, vx, vz, yaw = o.yaw) {
  if (o.ribU) {
    const l = o.ribU; o.ribU = 0; const F = formaDi(o); if (F) { const k = Math.abs(l) / (F.vc * SOGLIA(F)); if (k > 0.72) return avvia(o, 'urto', segno(l), clamp(0.55 + (k - 0.72) * 1.35, 0.55, 1.5), clamp(k * 1.1, 0.6, 2)); }
  }
  return null;
}
const SOGLIA = (F) => 2.1 + 0.6 * clamp((F.ssf - 1.05) / 0.9, 0, 1);   // chi è basso e largo vuole un colpo molto più forte
// di traverso contro un gradino (cordolo, muretto basso, bordo): le ruote davanti nel verso della scivolata si piantano. Solo scivolando davvero di lato.
// hs: di quanto sale il suolo sotto le ruote di quel lato rispetto al centro; molle: il fondo cede (erba, terra)
export function inciampo(o, vl, vf, hs, molle) {
  const a = Math.abs(vl); if (a < 7 || a < Math.abs(vf) * 0.75) return null; const F = formaDi(o); if (!F) return null;
  if (hs > 0.07) { const k = a * clamp(hs / 0.16, 0.6, 1.25) / (F.vc * 1.75); return k > 0.75 ? avvia(o, 'gradino', segno(vl), clamp(0.6 + (k - 0.75) * 1.2, 0.6, 1.4), clamp(a * 0.09, 0.5, 1.6)) : null; }
  if (molle && F.ssf < 1.3 && a > 15) { const k = a / (F.vc * 3.3); return k > 1 ? avvia(o, 'erba', segno(vl), clamp(0.75 + (k - 1) * 0.8, 0.75, 1.2), 0.5) : null; }
  return null;
}
// due ruote su per una rampa, un muretto o una scarpata: inclinazione ang (rad, > 0 fianco sinistro in su) che cresce a wr rad/s, molle già tolte (js/car.js, cause)
export function alzata(o, ang, wr, v) {
  if (v < 11.5 || Math.abs(ang) < 0.42 || wr * ang <= 0) return null; const F = formaDi(o); if (!F || v < 11.5 * clamp(F.ssf, 1, 1.7)) return null; const a0 = Math.atan2(F.t, F.h), a = Math.abs(ang), su = F.r * Math.cos(a0 - Math.min(a, a0)) - F.h, w = Math.min(Math.abs(wr), 4);
  if (0.5 * F.io * w * w + G * su < 1.05 * G * (F.r - F.h)) return null; const R = nasce(o, 'rampa'); if (!R) return null; const M = R.R, q = segno(ang) * w; R.w[0] += M[6] * q; R.w[1] += M[7] * q; R.w[2] += M[8] * q; R.v[1] += clamp(w * F.t, 0, 3.5); return R;
}
// atterraggio: vy di caduta (> 0), vl velocità di traverso, storto: rollio dell'auto meno quello del terreno (rad, > 0 fianco destro più basso del dovuto)
export function atterra(o, vy, vl, storto) {
  if (vy < 4) return null; const F = formaDi(o); if (!F) return null; const a = Math.abs(storto), l = Math.abs(vl), k = l * clamp((vy - 2) / 9, 0, 1) / (F.vc * 1.05), v = o.speed || 0;
  // chi arriva dal volo dritto (poco di traverso rispetto a quanto corre, poco coricato di suo) si riassetta sulle molle: ci vuole un pendio ben più storto, o una deriva ben più forte
  const dritto = l < 3 && Math.abs(o.roll || 0) < 0.4, da = dritto && Math.abs(storto - (o.roll || 0)) < 0.66 ? 0.64 : 0.42, ka = l < v * 0.3 ? 1.4 : 0.8;
  if (a > da) return avvia(o, 'atterraggio', storto > 0 ? -1 : 1, clamp(0.35 + a * 0.8 + vy * 0.03, 0.5, 1.4), Math.min(2, vy * 0.12)); return k > ka ? avvia(o, 'atterraggio', segno(vl), clamp(0.55 + (k - 0.8) * 1.2, 0.55, 1.4), Math.min(2, vy * 0.12)) : null;
}
// il suolo sparisce sotto (il ciglio di una scarpata, il bordo di un muro o di un solaio): si cade col peso dalla parte del vuoto
export function ciglio(o, salto, dBeccheggio, dRollio) {
  if (salto < 1.1) return null; if (Math.abs(o.x - (o.ciX ?? 1e9)) + Math.abs(o.z - o.ciZ) < 0.7) { o.ciX = undefined; return null; }   // appena rimessa sulle ruote nello stesso punto: non si ricomincia da capo
  const R = nasce(o, 'ciglio'); if (!R) return null; o.ciX = o.x; o.ciZ = o.z; const M = R.R, a = -clamp(dBeccheggio, -1.4, 1.4), b = -clamp(dRollio, -1.8, 1.8); for (let i = 0; i < 3; i++) R.w[i] += M[i] * a + M[6 + i] * b; return R; }
// scoppio vicino: (vx, vy, vz) la spinta, giro quanto rotola
export function scoppio(o, vx, vy, vz, giro) {
  const R = o.rib || nasce(o, 'scoppio'); if (!R) return null; const h = Math.hypot(vx, vz) || 1, g = giro * 0.55 * (0.7 + Math.random() * 0.6), r = () => (Math.random() * 2 - 1) * giro * 0.22; strappo(R, vx, vy, vz, vz / h * g + r(), r() * 1.4, -vx / h * g + r()); return R;
}
// un veicolo libero che scivola (traffico urtato, auto smosse): c'è una causa? Se sì nasce il corpo. Costa qualcosa solo se va forte di traverso
export function causa(b, W) {
  if (b.rib) return true; if (b.ribU && guarda(b, 0, W, 0, 0)) return true; const sp2 = b.vx * b.vx + b.vz * b.vz; if (sp2 < 2) return false;
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), vl = b.vx * c - b.vz * s, vf = b.vx * s + b.vz * c, y = b.y, g = W.surfaceAt(b.x, b.z, y + 0.3, 0.7), q = b.W / 2 - 0.1;
  if (y - g > 1.1) { const e = b.L * 0.3, H = (x, z) => W.surfaceAt(x, z, y + 0.3, 0.7); return !!ciglio(b, y - g, (H(b.x + s * e, b.z + c * e) - H(b.x - s * e, b.z - c * e)) / 3, (H(b.x - c * q, b.z + s * q) - H(b.x + c * q, b.z - s * q)) / 3); }
  if (Math.abs(vl) < 7) return false; const hl = W.surfaceAt(b.x + c * q, b.z - s * q, y + 0.3, 0.7), hr = W.surfaceAt(b.x - c * q, b.z + s * q, y + 0.3, 0.7), su = (vl > 0 ? hl : hr) - g;
  if (su > 0.07 && hl + hr - 2 * g > 0.07) return !!inciampo(b, vl, vf, su, false); return !!(RIB.molle && RIB.molle(b.x, b.z, b.y) && inciampo(b, vl, vf, 0, true));
}
