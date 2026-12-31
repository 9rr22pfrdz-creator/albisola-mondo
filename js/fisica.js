// Motore fisico (palestra; istruzioni in PALESTRA.md): corpi rigidi in tre dimensioni con peso, giunti con limiti, contatti con attrito.
// Lo usano il corpo abbandonato delle persone (js/anatomia.js), le moto che cadono e gli oggetti (js/schianto.js). Solo numeri, senza three.js.
// Metodo: dinamica a posizioni (XPBD) a piccoli passi: resta stabile anche a 200 all'ora e non può aggiungere energia. Gli urti non
// rimbalzano: chi tocca si ferma lungo la normale (più una piccola quota, 'e'), e di striscio lo frena l'attrito.
//   const F = new Fisica({ suolo: (x, z, y) => quota });  F.corpi.push(...); F.giunti.push(...); F.ostacoli = [...]; F.passo(dt);
// Corpo: corpo({ m, I: [x, y, z] kg·m², p, q, S: [[x, y, z, raggio], ...] }) S: le sfere con cui tocca, nel suo sistema.
// Giunto: { a, b, ra, rb: attacco nei due corpi, lim: limiti in radianti { x0, x1, z0, z1, t0, t1, cono, base: rotazione attorno a cui si misurano }, posa: quaternione voluto dai muscoli,
//   forza: N·m/rad, coppia: N·m al massimo, smorza: 1/s }.  Rotazioni di b rispetto ad a: x piega, z di lato, t attorno all'osso (asse y).
// Ostacoli: { P: [solido, ...] ogni solido è convesso: [[nx, ny, nz, d], ...] le sue facce; R: raggio in pianta; x, y, z, yaw, vx, vz, w, m }  (veicoli, casse) oppure
//   { r: anello [x, z, ...], y0, y1 } (palazzi e muri della mappa) o { c: [x, z, raggio], y0, y1 } (pali e alberi).
const { sqrt, abs, min, max, sin, cos, hypot, acos, atan2, ceil, PI } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const G = 9.81;
export const qper = (o, a, b) => { const ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
export const qinv = (o, a) => { o[0] = -a[0]; o[1] = -a[1]; o[2] = -a[2]; o[3] = a[3]; return o; };
export const ruota = (o, q, v) => { const x = q[0], y = q[1], z = q[2], w = q[3], a = v[0], b = v[1], c = v[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; return o; };
const indietro = (o, q, v) => { const x = -q[0], y = -q[1], z = -q[2], w = q[3], a = v[0], b = v[1], c = v[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; return o; };
export const qasse = (x, y, z, a) => { const s = sin(a / 2); return [x * s, y * s, z * s, cos(a / 2)]; };
const norma = (q) => { const l = 1 / (sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; return q; };
const V = () => [0, 0, 0], Q = () => [0, 0, 0, 1], t0 = V(), t1 = V(), t2 = V(), t3 = V(), rA = V(), rB = V(), n = V(), q0 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), q5 = Q();

export function corpo({ m, I, p = [0, 0, 0], q = [0, 0, 0, 1], S = [], mu = 0.6, e = 0.05, nome = '' }) { return { nome, m, im: 1 / m, iI: I.map((v) => 1 / v), p: p.slice(), q: q.slice(), v: V(), w: V(), pp: p.slice(), pq: q.slice(), S: S.map((s) => ({ o: [s[0], s[1], s[2]], r: s[3], g: -1e9, nx: 0, ny: 1, nz: 0 })), mu, e, gruppo: 0, urto: 0 }; }
export const scatola = (m, x, y, z) => [m * (y * y + z * z) / 12, m * (x * x + z * z) / 12, m * (x * x + y * y) / 12];
// quanto un corpo resiste a essere spinto lungo n in un punto a distanza r dal centro (inverso della massa efficace)
function cede(b, r, n) { t0[0] = r[1] * n[2] - r[2] * n[1]; t0[1] = r[2] * n[0] - r[0] * n[2]; t0[2] = r[0] * n[1] - r[1] * n[0]; indietro(t0, b.q, t0); return b.im + t0[0] * t0[0] * b.iI[0] + t0[1] * t0[1] * b.iI[1] + t0[2] * t0[2] * b.iI[2]; }
function cedeA(b, n) { indietro(t0, b.q, n); return t0[0] * t0[0] * b.iI[0] + t0[1] * t0[1] * b.iI[1] + t0[2] * t0[2] * b.iI[2]; }
function gira(b, x, y, z) { t0[0] = x; t0[1] = y; t0[2] = z; indietro(t0, b.q, t0); t0[0] *= b.iI[0]; t0[1] *= b.iI[1]; t0[2] *= b.iI[2]; ruota(t0, b.q, t0); return t0; }   // I⁻¹ · vettore, nel mondo
function giraQ(b, x, y, z) { gira(b, x, y, z); const q = b.q, a = t0[0] * 0.5, c = t0[1] * 0.5, d = t0[2] * 0.5, qx = q[0], qy = q[1], qz = q[2], qw = q[3]; q[0] += a * qw + c * qz - d * qy; q[1] += c * qw + d * qx - a * qz; q[2] += d * qw + a * qy - c * qx; q[3] -= a * qx + c * qy + d * qz; norma(q); }
function sposta(b, r, x, y, z) { b.p[0] += x * b.im; b.p[1] += y * b.im; b.p[2] += z * b.im; giraQ(b, r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x); }
export function colpo(b, r, x, y, z) { b.v[0] += x * b.im; b.v[1] += y * b.im; b.v[2] += z * b.im; gira(b, r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x); b.w[0] += t0[0]; b.w[1] += t0[1]; b.w[2] += t0[2]; }

// la rotazione qr riportata nei limiti L; vero se era fuori
function limita(o, qr, L) {
  if (L.base) { qinv(q1, L.base); qper(q5, q1, qr); if (!angoli(o, q5, L)) return false; q5[0] = o[0]; q5[1] = o[1]; q5[2] = o[2]; q5[3] = o[3]; qper(o, L.base, q5); return true; } return angoli(o, qr, L);
}
function angoli(o, qr, L) {
  let s = sqrt(qr[1] * qr[1] + qr[3] * qr[3]), ty = 0, tw = 1; if (s > 1e-6) { ty = qr[1] / s; tw = qr[3] / s; } if (tw < 0) { ty = -ty; tw = -tw; }
  q1[0] = 0; q1[1] = -ty; q1[2] = 0; q1[3] = tw; qper(q2, qr, q1); if (q2[3] < 0) { q2[0] = -q2[0]; q2[2] = -q2[2]; q2[3] = -q2[3]; }
  let tor = 2 * atan2(ty, tw), sn = hypot(q2[0], q2[2]), an = 2 * atan2(sn, q2[3]), x = sn > 1e-7 ? q2[0] / sn * an : 0, z = sn > 1e-7 ? q2[2] / sn * an : 0, fuori = false;
  if (L.cono) { const a = x / (x < 0 ? -L.x0 : L.x1), c = z / (z < 0 ? -L.z0 : L.z1), k = hypot(a, c); if (k > 1) { x /= k; z /= k; fuori = true; } } else { const a = clamp(x, L.x0, L.x1), c = clamp(z, L.z0, L.z1); if (a !== x || c !== z) { x = a; z = c; fuori = true; } }
  const t = clamp(tor, L.t0, L.t1); if (t !== tor) { tor = t; fuori = true; } if (!fuori) return false;
  an = hypot(x, z); sn = an > 1e-7 ? sin(an / 2) / an : 0; q2[0] = x * sn; q2[1] = 0; q2[2] = z * sn; q2[3] = cos(an / 2); q1[1] = sin(tor / 2); q1[3] = cos(tor / 2); qper(o, q2, q1); return true;
}
// porta b (e a, all'opposto) verso la rotazione relativa qc; cedi: cedevolezza (0 rigido)
function verso(a, b, qc, cedi, max, tetto = 1e9) {
  qper(q3, a.q, qc); qinv(q4, b.q); qper(q3, q3, q4); if (q3[3] < 0) { q3[0] = -q3[0]; q3[1] = -q3[1]; q3[2] = -q3[2]; q3[3] = -q3[3]; } const s = hypot(q3[0], q3[1], q3[2]); if (s < 1e-6) return; const an = 2 * atan2(s, q3[3]); n[0] = q3[0] / s; n[1] = q3[1] / s; n[2] = q3[2] / s;
  const l = min(min(an, max) / (cedeA(a, n) + cedeA(b, n) + cedi), tetto); giraQ(b, n[0] * l, n[1] * l, n[2] * l); giraQ(a, -n[0] * l, -n[1] * l, -n[2] * l);
}

export class Fisica {
  constructor(o = {}) { this.suolo = o.suolo || (() => 0); this.muS = o.mu || 0.75; this.corpi = []; this.giunti = []; this.ostacoli = []; this.coppie = []; this.C = []; this.nc = 0; this.urti = []; this.t = 0; this.passi = 0; }
  svuota() { this.corpi.length = this.giunti.length = this.ostacoli.length = this.coppie.length = this.urti.length = 0; this.nc = 0; }
  // il terreno sotto ogni sfera si legge una volta per fotogramma, con la sua pendenza
  terreno() { const f = this.suolo, d = 0.25; for (const b of this.corpi) { if (b.fermo) continue; let gx = null, gz = 0; for (const s of b.S) { ruota(t1, b.q, s.o); const x = b.p[0] + t1[0], y = b.p[1] + t1[1], z = b.p[2] + t1[2]; s.x = x; s.z = z; s.g = f(x, z, y + 0.3); if (y - s.r - s.g > 1.2) { s.nx = s.nz = 0; s.ny = 1; continue; } if (gx === null) { gx = (f(x + d, z, y + 0.3) - f(x - d, z, y + 0.3)) / (2 * d); gz = (f(x, z + d, y + 0.3) - f(x, z - d, y + 0.3)) / (2 * d); if (abs(gx) > 0.9 || abs(gz) > 0.9) gx = gz = 0; } const l = 1 / sqrt(1 + gx * gx + gz * gz); s.nx = -gx * l; s.ny = l; s.nz = -gz * l; } } }
  passo(dt) {
    this.urti.length = 0; let v = 0, svegli = 0; for (const b of this.corpi) { if (b.fermo) continue; svegli++; v = max(v, hypot(b.v[0], b.v[1], b.v[2])); } if (!svegli) return; this.t += dt; this.terreno();
    const k = this.passi = clamp(ceil(max(dt / 0.0022, v * dt / 0.03)), 4, 26), h = dt / k; for (let i = 0; i < k; i++) this.sotto(h);
    for (const b of this.corpi) { if (b.fermo) continue; const m = b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2] + 0.05 * (b.w[0] * b.w[0] + b.w[1] * b.w[1] + b.w[2] * b.w[2]); b.quieto = m < 0.02 ? (b.quieto || 0) + dt : 0;
      const f = b.rif || (b.rif = [1e9, 0, 0]); if (hypot(b.p[0] - f[0], b.p[1] - f[1], b.p[2] - f[2]) > 0.02) { f[0] = b.p[0]; f[1] = b.p[1]; f[2] = b.p[2]; b.saldo = 0; } else b.saldo = (b.saldo || 0) + dt; if (b.saldo > 1.2) b.quieto = max(b.quieto, 0.51); }   // chi trema sul posto senza spostarsi è fermo lo stesso
    // si addormentano insieme quelli uniti fra loro
    const Gr = new Map(); for (const b of this.corpi) if (!b.fermo) Gr.set(b.gruppo, min(Gr.has(b.gruppo) ? Gr.get(b.gruppo) : 1e9, b.quieto || 0)); for (const b of this.corpi) if (!b.fermo && Gr.get(b.gruppo) > 0.5) { b.fermo = true; b.v.fill(0); b.w.fill(0); }
  }
  sveglia(g) { for (const b of this.corpi) if (g === undefined || b.gruppo === g) { b.fermo = false; b.quieto = b.saldo = 0; } }
  tocca(b, s, r, nx, ny, nz, d, o) { const C = this.C[this.nc] || (this.C[this.nc] = { r: V(), n: V() }); this.nc++; C.b = b; C.s = s; C.r[0] = r[0] - nx * s.r; C.r[1] = r[1] - ny * s.r; C.r[2] = r[2] - nz * s.r; C.n[0] = nx; C.n[1] = ny; C.n[2] = nz; C.o = o;
    if (d > 0.02) { const e = min(d - 0.02, 0.02); b.p[0] += nx * e; b.p[1] += ny * e; b.p[2] += nz * e; b.pp[0] += nx * e; b.pp[1] += ny * e; b.pp[2] += nz * e; d = 0.02; }   // era già dentro (parte da lì): esce piano, senza prendere velocità
    const l = d / cede(b, C.r, C.n); C.l = l; sposta(b, C.r, nx * l, ny * l, nz * l); }
  contatti(h) {
    for (const b of this.corpi) {
      if (b.fermo) continue; for (const s of b.S) {
        ruota(t1, b.q, s.o); let x = b.p[0] + t1[0], y = b.p[1] + t1[1], z = b.p[2] + t1[2]; const g = s.g - ((x - s.x) * s.nx + (z - s.z) * s.nz) / s.ny, dg = (y - g) * s.ny - s.r; if (dg < 0 && dg > -1.5) { this.tocca(b, s, t1, s.nx, s.ny, s.nz, -dg, null); ruota(t1, b.q, s.o); x = b.p[0] + t1[0]; y = b.p[1] + t1[1]; z = b.p[2] + t1[2]; }
        for (const o of this.ostacoli) {
          if (o.no === b.gruppo) continue; if (o.P) {   // solido convesso: la faccia da cui si è meno dentro
            const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > (o.R + s.r) ** 2) continue; const c = o._c, q = o._s, lx = dx * c - dz * q, lz = dx * q + dz * c, ly = y - o.y;
            for (const P of o.P) { let m = -1e9, f = null; for (const p of P) { const e = lx * p[0] + ly * p[1] + lz * p[2] - p[3]; if (p[1] < -0.9) { if (e > 0) { f = null; m = 1e9; break; } continue; } /* da sotto non si spinge mai in giù: chi finisce fra cofano e tetto ci resterebbe incastrato */ if (e > m) { m = e; f = p; if (m > s.r) break; } } if (m >= s.r) continue; this.tocca(b, s, t1, f[0] * c + f[2] * q, f[1], f[2] * c - f[0] * q, min(s.r - m, 0.12), o); break; }
          } else if (o.r) {   // anello della mappa: fuori dal lato più vicino, o sopra se il tetto è lì sotto
            if (y - s.r > o.y1 || y + s.r < o.y0) continue; const r = o.r; let k = false, best = 1e18, bx = 0, bz = 0; for (let i = 0, m = r.length, j = m - 2; i < m; j = i, i += 2) { const ax = r[j], az = r[j + 1], ex = r[i] - ax, ez = r[i + 1] - az, u = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1), 0, 1), px = ax + ex * u, pz = az + ez * u, d = (x - px) ** 2 + (z - pz) ** 2; if (d < best) { best = d; bx = px; bz = pz; } if ((r[i + 1] > z) !== (az > z) && x < (ax - r[i]) * (z - r[i + 1]) / (az - r[i + 1]) + r[i]) k = !k; }
            const d = sqrt(best), su = o.y1 - y; if (!k && d >= s.r) continue; if (k ? su < d : su < 0) { if (k && s.r + su > 0) this.tocca(b, s, t1, 0, 1, 0, min(s.r + su, 0.12), o); continue; } if (d < 1e-5) continue; const e = k ? -1 : 1; this.tocca(b, s, t1, (x - bx) / d * e, 0, (z - bz) / d * e, min(k ? d + s.r : s.r - d, 0.12), o);
          } else if (o.c) { if (y > o.y1 || y < o.y0) continue; const dx = x - o.c[0], dz = z - o.c[1], d = hypot(dx, dz); if (d >= o.c[2] + s.r || d < 1e-5) continue; this.tocca(b, s, t1, dx / d, 0, dz / d, min(o.c[2] + s.r - d, 0.12), o); }
        }
      }
    }
    // sfere che non devono attraversarsi: [corpo, sfera, corpo, sfera, dopo]. dopo: { v: true } vale da quando si sono staccate la prima volta (il pilota parte seduto sulla moto)
    for (const [a, sa, b, sb, dopo] of this.coppie) { if (a.fermo && b.fermo) continue; if (abs(b.p[1] - a.p[1]) > 2.5 || abs(b.p[0] - a.p[0]) > 2.5 || abs(b.p[2] - a.p[2]) > 2.5) { if (dopo) dopo.v = false; continue; } ruota(rA, a.q, sa.o); ruota(rB, b.q, sb.o); const x = b.p[0] + rB[0] - a.p[0] - rA[0], y = b.p[1] + rB[1] - a.p[1] - rA[1], z = b.p[2] + rB[2] - a.p[2] - rA[2], d = sqrt(x * x + y * y + z * z), g = sa.r + sb.r - d; if (g <= 0) { if (dopo) dopo.v = false; continue; } if (d < 1e-5 || (dopo && dopo.v)) continue; n[0] = x / d; n[1] = y / d; n[2] = z / d; if (dopo) {   // due corpi diversi: si scostano senza prendere velocità, e quella con cui si vengono addosso si spegne (niente lanci)
        const l = min(g, 0.012) / (a.im + b.im), vn = (b.p[0] - b.pp[0] - a.p[0] + a.pp[0]) * n[0] + (b.p[1] - b.pp[1] - a.p[1] + a.pp[1]) * n[1] + (b.p[2] - b.pp[2] - a.p[2] + a.pp[2]) * n[2], f = vn < 0 ? -0.25 * vn / (a.im + b.im) : 0; for (let i = 0; i < 3; i++) { const pa = n[i] * l * a.im, pb = n[i] * l * b.im; a.p[i] -= pa + n[i] * f * a.im; a.pp[i] -= pa; b.p[i] += pb + n[i] * f * b.im; b.pp[i] += pb; } continue; }
      const l = min(g, 0.02) / (cede(a, rA, n) + cede(b, rB, n)), nx = n[0] * l, ny = n[1] * l, nz = n[2] * l; sposta(b, rB, nx, ny, nz); sposta(a, rA, -nx, -ny, -nz); }
  }
  sotto(h) {
    const ih = 1 / h; this.nc = 0; for (const o of this.ostacoli) if (o.P) { o.x += (o.vx || 0) * h; o.z += (o.vz || 0) * h; o.yaw += (o.w || 0) * h; o._s = sin(o.yaw); o._c = cos(o.yaw); }
    for (const b of this.corpi) {
      if (b.fermo) continue; const p = b.p, q = b.q, v = b.v, w = b.w; v[1] -= G * h; const s = hypot(v[0], v[1], v[2]), a = max(0, 1 - 0.0035 * s * h * (80 / (b.massaTot || b.m)) ); v[0] *= a; v[1] *= a; v[2] *= a;   // aria: a 200 all'ora frena, da fermi niente
      const r = hypot(w[0], w[1], w[2]); const rm = b.giroMax || 32; if (r > rm) { const k = rm / r; w[0] *= k; w[1] *= k; w[2] *= k; } b.v0x = v[0]; b.v0y = v[1]; b.v0z = v[2]; b.w0x = w[0]; b.w0y = w[1]; b.w0z = w[2];
      for (let i = 0; i < 3; i++) { b.pp[i] = p[i]; p[i] += v[i] * h; } for (let i = 0; i < 4; i++) b.pq[i] = q[i]; const x = w[0] * h / 2, y = w[1] * h / 2, z = w[2] * h / 2, qx = q[0], qy = q[1], qz = q[2], qw = q[3]; q[0] += x * qw + y * qz - z * qy; q[1] += y * qw + z * qx - x * qz; q[2] += z * qw + x * qy - y * qx; q[3] -= x * qx + y * qy + z * qz; norma(q);
    }
    for (const g of this.giunti) {
      const a = g.a, b = g.b; if (a.fermo && b.fermo) continue; if (g.forza > 0 && g.posa) verso(a, b, g.posa, ih * ih / g.forza, 1, g.coppia ? g.coppia * h * h : 1e9);
      qinv(q0, a.q); qper(q0, q0, b.q); if (limita(q0, q0, g.lim)) verso(a, b, q0, g.duro || 0, 0.5);
    }
    for (let k = 0; k < 2; k++) for (const g of this.giunti) { const a = g.a, b = g.b; if (a.fermo && b.fermo) continue; ruota(rA, a.q, g.ra); ruota(rB, b.q, g.rb); const x = b.p[0] + rB[0] - a.p[0] - rA[0], y = b.p[1] + rB[1] - a.p[1] - rA[1], z = b.p[2] + rB[2] - a.p[2] - rA[2], d = sqrt(x * x + y * y + z * z); if (d < 1e-7) continue; n[0] = x / d; n[1] = y / d; n[2] = z / d; const l = d / (cede(a, rA, n) + cede(b, rB, n)), nx = n[0] * l, ny = n[1] * l, nz = n[2] * l; sposta(a, rA, nx, ny, nz); sposta(b, rB, -nx, -ny, -nz); }
    this.contatti(h);
    for (const g of this.giunti) { const a = g.a, b = g.b; if (a.fermo && b.fermo) continue; for (let k = 0; k < 4; k++) { qinv(q0, a.q); qper(q0, q0, b.q); if (!limita(q0, q0, g.lim)) break; verso(a, b, q0, 0, 0.6); } }   // dopo l'urto, di nuovo: un piede che batte non si rovescia
    for (const b of this.corpi) { if (b.fermo) continue; for (let i = 0; i < 3; i++) b.v[i] = (b.p[i] - b.pp[i]) * ih; qinv(q0, b.pq); qper(q0, b.q, q0); const s = q0[3] < 0 ? -2 * ih : 2 * ih; b.w[0] = q0[0] * s; b.w[1] = q0[1] * s; b.w[2] = q0[2] * s; }
    // contatti: niente velocità in più lungo la normale di quella che spetta, e attrito
    for (let i = 0; i < this.nc; i++) {
      const c = this.C[i], b = c.b, r = c.r, N = c.n, o = c.o; let ox = 0, oz = 0; if (o && o.P) { const X = b.p[0] + r[0] - o.x, Z = b.p[2] + r[2] - o.z; ox = (o.vx || 0) + (o.w || 0) * Z; oz = (o.vz || 0) - (o.w || 0) * X; }
      let vx = b.v[0] + b.w[1] * r[2] - b.w[2] * r[1] - ox, vy = b.v[1] + b.w[2] * r[0] - b.w[0] * r[2], vz = b.v[2] + b.w[0] * r[1] - b.w[1] * r[0] - oz; const vn = vx * N[0] + vy * N[1] + vz * N[2], prima = (b.v0x + b.w0y * r[2] - b.w0z * r[1] - ox) * N[0] + (b.v0y + b.w0z * r[0] - b.w0x * r[2]) * N[1] + (b.v0z + b.w0x * r[1] - b.w0y * r[0] - oz) * N[2];
      const e = prima < -0.6 ? b.e * (o && o.e !== undefined ? o.e : 1) : 0, j = (max(0, -e * prima) - vn) / cede(b, r, N); colpo(b, r, N[0] * j, N[1] * j, N[2] * j); const J = c.l * ih + j;   // forza totale lungo la normale (N·s)
      vx = b.v[0] + b.w[1] * r[2] - b.w[2] * r[1] - ox; vy = b.v[1] + b.w[2] * r[0] - b.w[0] * r[2]; vz = b.v[2] + b.w[0] * r[1] - b.w[1] * r[0] - oz; const k = vx * N[0] + vy * N[1] + vz * N[2]; vx -= N[0] * k; vy -= N[1] * k; vz -= N[2] * k; const vt = sqrt(vx * vx + vy * vy + vz * vz);
      if (vt > 1e-5) { n[0] = vx / vt; n[1] = vy / vt; n[2] = vz / vt; const f = min((o ? o.mu ?? 0.35 : this.muS) * (b.mu / 0.6) * max(0, J), vt / cede(b, r, n)); colpo(b, r, -n[0] * f, -n[1] * f, -n[2] * f); if (o && o.m) { o.jx = (o.jx || 0) + n[0] * f; o.jz = (o.jz || 0) + n[2] * f; } }
      if (o && o.m) { o.jx = (o.jx || 0) - N[0] * J; o.jz = (o.jz || 0) - N[2] * J; o.jr = (o.jr || 0) - ((b.p[2] + r[2] - o.z) * N[0] - (b.p[0] + r[0] - o.x) * N[2]) * J; }
      if (prima < -1.5) this.urti.push({ b, o, v: -prima, x: b.p[0] + r[0], y: b.p[1] + r[1], z: b.p[2] + r[2], nx: N[0], ny: N[1], nz: N[2] }); b.urto = max(b.urto, -prima);
    }
    // muscoli e legamenti smorzano: le articolazioni non dondolano a vuoto
    for (const g of this.giunti) { const a = g.a, b = g.b; if (a.fermo && b.fermo) continue; const x = b.w[0] - a.w[0], y = b.w[1] - a.w[1], z = b.w[2] - a.w[2], l = sqrt(x * x + y * y + z * z); if (l < 1e-4) continue; n[0] = x / l; n[1] = y / l; n[2] = z / l; const f = l * min(1, g.smorza * h) / (cedeA(a, n) + cedeA(b, n)), nx = n[0] * f, ny = n[1] * f, nz = n[2] * f; gira(b, nx, ny, nz); b.w[0] -= t0[0]; b.w[1] -= t0[1]; b.w[2] -= t0[2]; gira(a, nx, ny, nz); a.w[0] += t0[0]; a.w[1] += t0[1]; a.w[2] += t0[2]; }
    // il veicolo urtato riceve la spinta contraria
    for (const o of this.ostacoli) if (o.m && (o.jx || o.jz)) { o.vx = (o.vx || 0) + o.jx / o.m; o.vz = (o.vz || 0) + o.jz / o.m; o.w = (o.w || 0) + (o.jr || 0) / (o.I || o.m * 1.7); o.jx = o.jz = o.jr = 0; }
  }
}
// solido convesso da un profilo di lato [[z, y], ...] in senso antiorario visto da +x, largo 2·w: cofano, parabrezza e tetto con la loro pendenza
// tetto: { y, a } se i fianchi salgono inclinati di 'a' radianti a partire dalla quota y (dove sono larghi w)
export function profilo(K, w, tetto) { const c = tetto ? cos(tetto.a) : 1, q = tetto ? sin(tetto.a) : 0, d = c * w + (tetto ? q * tetto.y : 0), P = [[c, q, 0, d], [-c, q, 0, d]]; let R = 0; for (let i = 0; i < K.length; i++) { const [z0, y0] = K[i], [z1, y1] = K[(i + 1) % K.length], dz = z1 - z0, dy = y1 - y0, l = hypot(dz, dy); P.push([0, -dz / l, dy / l, (-dz * y0 + dy * z0) / l]); R = max(R, abs(z0)); } return { P: [P], R: hypot(R, w) }; }
