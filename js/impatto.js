// Urti dei veicoli contro ciò che non si sposta: palazzi, muri, pali, guard rail (palestra; PALESTRA.md).
// Prima l'urto era un rimbalzo istantaneo: di fronte l'auto tornava indietro rotolando, di striscio veniva sparata lontano dal muro girando.
//   Di fronte: il muso si accartoccia (fino a 70 cm) mentre la velocità va a zero, le ruote restano piantate un attimo, l'auto resta lì.
//   Di striscio: nessun rimbalzo e nessuna sterzata verso il muro: l'auto si allinea alla parete e prosegue, perdendo poco.
//   In mezzo si passa dall'uno all'altro senza gradini.
// Si monta con monta(Car): cambia tre metodi di js/car.js senza toccare il file; IMPATTO.nuovo = false torna a com'era. Barche e velivoli restano come sono.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), liscia = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
export const IMPATTO = { nuovo: true,
  schiaccia: 0.7,     // quanto si accartoccia al massimo il muso (m)
  duro: 250,          // quanto resiste la lamiera (m/s²): più alto, più corta la frenata dell'urto
  pianta: 1,          // per quanto le ruote restano piantate dopo un frontale (moltiplica)
  striscio: 0.05,     // quanto frena la lamiera che striscia (moltiplica la velocità con cui si va contro)
  aiuto: 1 };         // quanto aiuta a mettersi paralleli al muro (0 niente)
export function monta(Car) {
  const C = Car.prototype; if (C.muroPrima) return; const muro = C.muroPrima = C.muro, collide = C.collide, pareti = C.pareti, update = C.update, setSpec = C.setSpec;
  const vale = (c) => IMPATTO.nuovo && !c.S.boat && !c.S.volo;
  C.muroNuovo = function () { const I = this.imp; if (I && I.giu > 0) { this.imp = null; this.schiacciato = null; this.setSpec(this.S); } };   // riparata: la sagoma torna quella di prima
  C.setSpec = function (s) { this.imp = null; return setSpec.call(this, s); };
  // urto sul cerchio a 'o' metri dal centro, normale (nx, nz) verso l'auto. Restituisce, come prima, la velocità con cui si andava contro, una volta sola
  C.muro = function (o, rad, nx, nz) {
    if (!vale(this)) return muro.call(this, o, rad, nx, nz);
    const S = this.S, I = this.imp || (this.imp = { cr: null, giu: 0, pi: 0, al: 0, yaw: 0 }), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); if (I.cr && I.cr.nx * nx + I.cr.nz * nz > 0.5) return 0;   // si sta già accartocciando
    const vx = fx * this.u + fz * this.v, vz = fz * this.u - fx * this.v, rX = fx * o - nx * rad, rZ = fz * o - nz * rad, vn = (vx + this.r * rZ) * nx + (vz - this.r * rX) * nz, vc = -(vx * nx + vz * nz); if (vn >= 0) return 0;
    const V = Math.hypot(vx, vz), sen = V > 0.1 ? clamp(vc / V, 0, 1) : 1, k = liscia(0.42, 0.82, sen), iM = 1 / S.m, iJ = 1 / (S.Iz * 1.25), ca = rZ * nx - rX * nz;   // k: 0 di striscio (sotto i 25 gradi), 1 di fronte (sopra i 55)
    let tx = -nz, tz = nx, vt = vx * tx + vz * tz; if (vt < 0) { tx = -tx; tz = -tz; vt = -vt; }
    const j = -vn / (iM + ca * ca * iJ), giro = clamp(ca * j * iJ, -5, 5) * mix(0.12, 0.42, k), vt1 = Math.max(0, vt - Math.max(0, vc) * mix(IMPATTO.striscio, 0.5, k) - (vc > 0.3 ? 0 : 0.0008 * V));
    let vn1 = Math.min(0, -vc + j * iM); if (k > 0.5 || vc < 3) vn1 = 0; else vn1 *= 0.3;   // mai verso l'esterno: niente rimbalzo
    const nuovo = vc > this.colpo + 1.5; this.colpo = Math.max(this.colpo, vc);
    if (k > 0.35 && vc > 5 && Math.abs(o) > 0.4) { const d = Math.min(IMPATTO.schiaccia, vc * vc / (2 * IMPATTO.duro)) * (S.two ? 0.5 : 1); I.cr = { nx, nz, v: vc, a: vc * vc / (2 * d), d, fatto: 0, i: o > 0 ? 0 : this.circles.length - 1 }; vn1 = -vc; I.pi = Math.max(I.pi, IMPATTO.pianta * clamp((vc - 5) / 11, 0, 1.3) * k * k); }
    const wx = tx * vt1 + nx * vn1, wz = tz * vt1 + nz * vn1; this.scuoti((wx - vx) - (I.cr ? -nx * vc : 0), (wz - vz) - (I.cr ? -nz * vc : 0), 0.35); this.u = wx * fx + wz * fz; this.v = wx * fz - wz * fx; this.r = clamp(this.r * (1 - k) + giro, -mix(1, 2.3, k), mix(1, 2.3, k)); if (k < 0.3) this.botta = 0;
    // di striscio: mettersi paralleli al muro, dalla parte in cui si va. Chi sterza decide lui
    if (IMPATTO.aiuto && k < 0.6 && V > 2) { const ind = this.u < 0 ? -1 : 1; I.yaw = Math.atan2(tx * ind, tz * ind); I.al = 0.35 * IMPATTO.aiuto * (1 - k); }
    if (this.spinge && vn > -2) { const st = this.steer, q = Math.abs(st) > 0.08 ? Math.sign(st) * this.spinge : this.spinge > 0 && fx * nx + fz * nz > -0.96 ? Math.sign(fz * nx - fx * nz) : 0; this.r += q * 0.06; }   // com'era: spingendo piano contro un muro il muso gira e si riparte
    return nuovo ? vc : 0;
  };
  // mentre si accartoccia il muso si accorcia: il muro non spinge indietro l'auto
  const dentro = (f) => function (...a) { const x = this.x, z = this.z, I0 = this.imp, prima = I0 && I0.cr, r = f.apply(this, a), c = this.imp && this.imp.cr; if (!c) return r; const p = (this.x - x) * c.nx + (this.z - z) * c.nz; if (p <= 0) return r; const q = Math.min(p, c.d * 1.25 - c.fatto, prima ? 9 : 0.75, 0.85 - this.imp.giu); if (q <= 0) return r; this.x -= c.nx * q; this.z -= c.nz * q; c.fatto += q; const m = this.circles[c.i], s = Math.sign(m[0]); m[0] -= s * q; this.imp.giu += q; this.imp.i = c.i; this.imp.s = s; return r; };
  C.collide = dentro(collide); C.pareti = dentro(pareti);
  C.update = function (dt, inp) {
    const I = this.imp; if (!I || !vale(this)) return update.call(this, dt, inp); const c = I.cr;
    if (c) { const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let vx = fx * this.u + fz * this.v, vz = fz * this.u - fx * this.v; const vn = -(vx * c.nx + vz * c.nz), giu = Math.min(Math.max(vn, 0), c.a * dt), fine = vn - giu < 0.4 || c.fatto >= c.d * 1.25, d = fine ? Math.max(vn, 0) : giu; vx += c.nx * d; vz += c.nz * d; this.scuoti(c.nx * d, c.nz * d, 0.35); const q = Math.max(0, 1 - 3 * dt); vx = c.nx * (vx * c.nx + vz * c.nz) + (vx - c.nx * (vx * c.nx + vz * c.nz)) * q; vz = c.nz * (vx * c.nx + vz * c.nz) + (vz - c.nz * (vx * c.nx + vz * c.nz)) * q; this.u = vx * fx + vz * fz; this.v = vx * fz - vz * fx; if (fine) I.cr = null; }
    update.call(this, dt, inp); if (this.rib) { I.cr = null; I.pi = I.al = 0; return; }
    if (I.pi > 0 && !I.cr) { I.pi -= dt; const V = Math.hypot(this.u, this.v), f = V > 1e-3 ? Math.max(0, 1 - 11 * dt / V) : 0; this.u *= f; this.v *= f; this.r *= Math.max(0, 1 - 4 * dt); }
    if (I.al > 0) { I.al -= dt; let d = I.yaw - this.yaw; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); if (Math.abs(this.steer) < 0.12 && Math.abs(d) < 1) { const fx0 = Math.sin(this.yaw), fz0 = Math.cos(this.yaw), vx = fx0 * this.u + fz0 * this.v, vz = fz0 * this.u - fx0 * this.v, g = d * Math.min(1, 9 * dt); this.yaw += g; this.r = 0; const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); this.u = vx * fx + vz * fz; this.v = vx * fz - vz * fx; } }
if (c && !I.cr && c.fatto > 0.03) this.schiacciato = { giu: c.fatto, verso: I.s };   // finito di accartocciarsi: chi disegna chiama accartoccia(danni, giu, verso) e lo azzera
  };
}
// il muso (o la coda) si accorcia di 'giu' metri: la lamiera davanti si comprime e il cofano si gobba. D: i danni del veicolo (js/damage.js, Dmg)
// dopo prep(); verso: 1 davanti, -1 dietro. Si somma alle ammaccature di D.hit, e sparisce con la riparazione perché tocca solo la geometria di D
export function accartoccia(D, giu, verso = 1, seme = 0) {
  if (!D || giu < 0.03) return; D.prep(); D.pari(); const L = D.L, F = verso > 0 ? L.F : -L.R, lungo = Math.min(F * 0.62, 1.35), z0 = F - lungo, k = Math.min(0.62, giu / lungo);
  for (const w of D.M.wheels || []) if (w.steer && !!w.front === verso > 0) w.steer.position.z -= verso * giu * 0.3;   // le ruote arretrano col resto
  for (const e of D.def) {
    const g = e.m.geometry; let P = g.attributes.position; if (!P || P.isInterleavedBufferAttribute) continue; if (P.array === e.rest) { g.setAttribute('position', P.clone()); P = g.attributes.position; }   /* finché non si ammacca la geometria è in comune con le altre auto uguali */ const a = P.array, A = e.toG.elements, B = e.toM.elements; let mosso = false;
    for (let i = 0; i < a.length; i += 3) {
      const x = a[i], y = a[i + 1], z = a[i + 2]; let X = A[0] * x + A[4] * y + A[8] * z + A[12], Y = A[1] * x + A[5] * y + A[9] * z + A[13], Z = A[2] * x + A[6] * y + A[10] * z + A[14]; const q = Z * verso - z0; if (q <= 0) continue; mosso = true; const u = Math.min(1, q / lungo);
      const alto = Math.max(0, Math.min(1, (Y - 0.45) / 0.35)), onda = Math.sin(u * Math.PI) * giu; Z = (z0 + q * (1 - k * (0.35 + 0.65 * u) - k * 0.12 * Math.sin(X * 5.3 + seme))) * verso; Y += onda * (0.2 * alto + 0.05 * Math.sin(X * 7.1 + q * 11 + seme)) - giu * 0.06 * u * (1 - alto); X *= 1 + 0.05 * giu * Math.sin(u * Math.PI);
      a[i] = B[0] * X + B[4] * Y + B[8] * Z + B[12]; a[i + 1] = B[1] * X + B[5] * Y + B[9] * Z + B[13]; a[i + 2] = B[2] * X + B[6] * Y + B[10] * Z + B[14];
    }
    if (!mosso) continue; P.needsUpdate = true; if (g.index || !g.attributes.normal) continue;
    const n0 = g.attributes.normal, N = e.nMia ? n0 : n0.clone(); if (!e.nMia) { e.nMia = true; g.setAttribute('normal', N); }   // lamiera piegata: ogni faccetta prende la sua luce
    for (let i = 0; i < a.length; i += 9) { const zm = (A[2] * a[i] + A[6] * a[i + 1] + A[10] * a[i + 2] + A[14]) * verso; if (zm < z0) continue; const ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-9) continue; x /= l; y /= l; z /= l; for (let k = i / 3; k < i / 3 + 3; k++) { let p = N.getX(k), q = N.getY(k), r = N.getZ(k); const s = p * x + q * y + r * z < 0 ? -0.75 : 0.75; p = p * 0.25 + x * s; q = q * 0.25 + y * s; r = r * 0.25 + z * s; const m = Math.hypot(p, q, r) || 1; N.setXYZ(k, p / m, q / m, r / m); } }
    N.needsUpdate = true;
  }
}
