// Urti tra veicoli come corpi rigidi nel piano: rettangoli orientati con massa e inerzia, impulso al punto di contatto,
// poco rimbalzo (la zona di deformazione assorbe l'urto) e attrito tra le carrozzerie. Chi viene urtato è spinto nella
// direzione dell'urto e gira se il colpo non passa dal baricentro; poi gli pneumatici lo fermano.
// Corpo: { x, z, y, yaw, L, W, m, I, vx, vz, w } (w = velocità di imbardata, come car.r: yaw += w·dt).
// Regole generali, valgono per qualunque veicolo del catalogo.
import { polyPush } from './car.js?v=gt101';
import { parete, scivolo, speciale } from './pareti.js?v=gt101';
import { sussulta } from './urti.js?v=gt101';
import { scavalca } from './ribalta.js?v=gt101';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const inertia = (m, L, W) => m * (L * L + W * W) / 12;

// i quattro spigoli e gli assi di un rettangolo orientato (avanti = (sin yaw, cos yaw), lato = (cos yaw, -sin yaw))
function box(b, x = b.x, z = b.z, yaw = b.yaw, o = {}) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), hl = b.L / 2, hw = b.W / 2;
  o.x = x; o.z = z; o.fx = fx; o.fz = fz; o.sx = fz; o.sz = -fx; o.hl = hl; o.hw = hw;
  o.v = [[x + fx * hl + fz * hw, z + fz * hl - fx * hw], [x + fx * hl - fz * hw, z + fz * hl + fx * hw], [x - fx * hl - fz * hw, z - fz * hl + fx * hw], [x - fx * hl + fz * hw, z - fz * hl - fx * hw]];
  return o;
}
const half = (o, ax, az) => o.hl * Math.abs(o.fx * ax + o.fz * az) + o.hw * Math.abs(o.sx * ax + o.sz * az);

// contatto fra due corpi. prevA/prevB = posa del fotogramma prima ({x, z, yaw}): l'asse di separazione si sceglie fra
// quelli che allora separavano i due rettangoli, così un urto veloce non viene risolto dal lato sbagliato.
// Restituisce { nx, nz (da A verso B), pen, px, pz } o null
const _A = {}, _B = {}, _PA = {}, _PB = {};
export function contact(A, B, prevA, prevB) {
  if ((A.rib || B.rib) && scavalca(A, B)) return null;   // (gt72) uno dei due sta passando sopra l'altro
  const a = box(A, A.x, A.z, A.yaw, _A), b = box(B, B.x, B.z, B.yaw, _B);
  const dx = b.x - a.x, dz = b.z - a.z;
  const axes = [[a.fx, a.fz, 0], [a.sx, a.sz, 0], [b.fx, b.fz, 1], [b.sx, b.sz, 1]];
  let best = null, bestPen = 1e9, sep = null, sepGap = -1e9;
  const pa = prevA && box(A, prevA.x, prevA.z, prevA.yaw, _PA), pb = prevB && box(B, prevB.x, prevB.z, prevB.yaw, _PB);
  for (const ax of axes) {
    const d = dx * ax[0] + dz * ax[1], pen = half(a, ax[0], ax[1]) + half(b, ax[0], ax[1]) - Math.abs(d);
    if (pen <= 0) return null;
    if (pen < bestPen) { bestPen = pen; best = ax; }
    if (pa && pb) {
      const pd = (pb.x - pa.x) * ax[0] + (pb.z - pa.z) * ax[1], gap = Math.abs(pd) - half(pa, ax[0], ax[1]) - half(pb, ax[0], ax[1]);
      if (gap > -0.02 && gap > sepGap && Math.sign(pd) === Math.sign(d)) { sepGap = gap; sep = ax; }
    }
  }
  const ax = sep || best;
  const d = dx * ax[0] + dz * ax[1], s = d >= 0 ? 1 : -1, nx = ax[0] * s, nz = ax[1] * s;
  const pen = half(a, nx, nz) + half(b, nx, nz) - Math.abs(d);
  // punto di contatto: gli spigoli dell'altro corpo più dentro, riportati sulla faccia colpita
  const face = ax[2] === 0 ? a : b, inc = ax[2] === 0 ? b : a, dir = ax[2] === 0 ? 1 : -1;   // dir: verso cui l'incidente "entra"
  let mn = 1e9; for (const p of inc.v) mn = Math.min(mn, (p[0] * nx + p[1] * nz) * dir);
  // lungo la faccia: la parte comune fra lo spigolo (o il lato) che entra e la faccia colpita
  const tx = -nz, tz = nx; let t0 = 1e9, t1 = -1e9, dn = 0, k = 0;
  for (const p of inc.v) if ((p[0] * nx + p[1] * nz) * dir < mn + 0.15) { const t = p[0] * tx + p[1] * tz; t0 = Math.min(t0, t); t1 = Math.max(t1, t); dn += p[0] * nx + p[1] * nz; k++; }
  dn /= k;
  const fc = face.x * tx + face.z * tz, fh = half(face, tx, tz), lo = Math.max(t0, fc - fh), hi = Math.min(t1, fc + fh);
  const tm = lo <= hi ? (lo + hi) / 2 : (t0 + t1) / 2 < fc ? fc - fh : fc + fh;
  const px = nx * dn + tx * tm, pz = nz * dn + tz * tm;
  return { nx, nz, pen: Math.max(0, pen), px, pz };
}

// impulso fra A e B al punto di contatto C. e = rimbalzo, mu = attrito fra le lamiere.
// A.inf / B.inf: corpo che non si muove (massa infinita). Restituisce l'impulso normale (N·s) o 0.
export function impulse(A, B, C, e = 0.1, mu = 0.35) {
  const iA = A.inf ? 0 : 1 / A.m, iB = B.inf ? 0 : 1 / B.m, jA = A.inf ? 0 : 1 / A.I, jB = B.inf ? 0 : 1 / B.I;
  const rax = C.px - A.x, raz = C.pz - A.z, rbx = C.px - B.x, rbz = C.pz - B.z;
  // velocità del punto: v + w × r, con w attorno all'asse verticale: (w·rz, -w·rx)
  const vax = A.vx + A.w * raz, vaz = A.vz - A.w * rax, vbx = B.vx + B.w * rbz, vbz = B.vz - B.w * rbx;
  const rvx = vbx - vax, rvz = vbz - vaz, vn = rvx * C.nx + rvz * C.nz;
  if (vn >= 0) return 0;
  const cr = (rx, rz, nx, nz) => rz * nx - rx * nz;   // momento di una forza (nx, nz) applicata in r
  const ca = cr(rax, raz, C.nx, C.nz), cb = cr(rbx, rbz, C.nx, C.nz);
  const kn = iA + iB + ca * ca * jA + cb * cb * jB; if (kn <= 0) return 0;
  e /= 1 - vn / 6; mu += 0.2 * Math.min(1, -vn / 12);   // (gt63) più è forte più si deforma: a 60 km/h non rimbalza niente, e le lamiere s'incastrano
  const j = -(1 + e) * vn / kn;
  // attrito: si oppone allo strisciamento lungo la superficie di contatto, al massimo mu·j
  let tx = rvx - vn * C.nx, tz = rvz - vn * C.nz; const tl = Math.hypot(tx, tz);
  let jt = 0;
  if (tl > 1e-3) {
    tx /= tl; tz /= tl;
    const ta = cr(rax, raz, tx, tz), tb = cr(rbx, rbz, tx, tz), kt = iA + iB + ta * ta * jA + tb * tb * jB;
    jt = Math.min(tl / kt, mu * j);
  }
  const Jx = C.nx * j - tx * jt, Jz = C.nz * j - tz * jt;   // impulso su B (su A l'opposto)
  if (!A.inf) sussulta(A, -Jx * iA, -Jz * iA); if (!B.inf) sussulta(B, Jx * iB, Jz * iB);
  if (!A.inf) { A.vx -= Jx * iA; A.vz -= Jz * iA; A.w -= cr(rax, raz, Jx, Jz) * jA; }
  if (!B.inf) { B.vx += Jx * iB; B.vz += Jz * iB; B.w += cr(rbx, rbz, Jx, Jz) * jB; }
  return j;
}

// separa due corpi che si compenetrano, in proporzione all'inverso della massa (al massimo 'cap' metri a fotogramma)
export function separate(A, B, C, cap = 0.35) {
  const iA = A.inf ? 0 : 1 / A.m, iB = B.inf ? 0 : 1 / B.m, s = iA + iB; if (s <= 0 || C.pen <= 0.005) return;
  const p = Math.min(cap, C.pen - 0.005);
  const a = p * iA / s, b = p * iB / s;
  A.x -= C.nx * a; A.z -= C.nz * a; B.x += C.nx * b; B.z += C.nz * b;
}

// un veicolo libero (spinto, senza guidatore o col guidatore che inchioda) rallenta sulle sue gomme:
// di traverso scivola con l'attrito pieno, per lungo rotola (o frena, se 'brake'), la rotazione si smorza.
export function slide(b, dt, brake = 1) {
  const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
  let vf = b.vx * fx + b.vz * fz, vs = b.vx * fz - b.vz * fx;
  const g = 9.81, mu = b.mu || 0.85;
  const dl = Math.min(Math.abs(vs), mu * g * dt), df = Math.min(Math.abs(vf), (0.12 + (mu * 0.8 - 0.12) * brake) * g * dt);
  vs -= Math.sign(vs) * dl; vf -= Math.sign(vf) * df;
  b.vx = fx * vf + fz * vs; b.vz = fz * vf - fx * vs;
  // imbardata: le gomme si oppongono (di più se l'auto quasi non scivola)
  const wd = (2.5 + 3 * Math.exp(-Math.abs(vs))) * dt; b.w = Math.abs(b.w) <= wd ? 0 : b.w - Math.sign(b.w) * wd; b.w *= Math.exp(-1.2 * dt);
  b.x += b.vx * dt; b.z += b.vz * dt; b.yaw += b.w * dt;
  return Math.hypot(b.vx, b.vz);
}

// un veicolo libero contro il mondo (palazzi, muri, pali, alberi): lo si tiene fuori, perde la velocità contro l'ostacolo.
// Gli oggetti abbattibili (cartelli, fioriere, ombrelloni...) e i muretti leggeri li abbatte, se va abbastanza forte.
const _near = [], _P = { nx: 0, nz: 0, pen: 0, g: 0 };
export function pushOut(b, world, onHit, onParked) {
  const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), rad = Math.min(1.3, b.W / 2), e = Math.max(0.2, b.L / 2 - rad);
  _near.length = 0; world.nearColliders(b.x, b.z, b.L / 2 + 1, _near);
  let hit = 0;
  for (const o of [e, 0, -e]) {
    let cx = b.x + fx * o, cz = b.z + fz * o;
    for (const c of _near) {
      let nx = 0, nz = 0, pen = 0;
      if (c.veh) continue;
      if (c.r) {
        if ((c.y1 !== undefined && c.y1 < b.y + 0.3) || (c.y0 !== undefined && c.y0 > b.y + (c.lin ? 2.05 : 2.5))) continue;
        const res = polyPush(cx, cz, rad, c.r); if (!res) continue; [nx, nz, pen] = res;
      } else if (c.c) {
        if ((c.y1 !== undefined && c.y1 < b.y + 0.3) || (c.y0 !== undefined && c.y0 > b.y + 2.5)) continue;
        const dx = cx - c.c[0], dz = cz - c.c[1], d = Math.hypot(dx, dz), m = rad + c.c[2];
        if (d >= m || d < 1e-4) continue; nx = dx / d; nz = dz / d; pen = m - d;
        if (c.b) {
          if (c.b.dead) continue;
          if (c.b.car) { if (onParked) onParked(c.b); continue; }   // auto in sosta: diventa un corpo libero
          const sp = Math.hypot(b.vx, b.vz);
          if (sp > 2.5 || c.b.mass < 0.05) { world.smash(c.b, b.vx, b.vz, cx, cz); continue; }
        }
      } else if (c.seg) {
        if (b.y > c.y + 2.5 || b.y < c.y - 2.3) continue;
        if (c.w && c.w.dead) continue;
        const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, t = clamp(((cx - s[0]) * dx + (cz - s[1]) * dz) / L2, 0, 1);
        const ddx = cx - s[0] - dx * t, ddz = cz - s[1] - dz * t, d = Math.hypot(ddx, ddz);
        if (c.w) { if (d < rad && Math.hypot(b.vx, b.vz) > 3) world.smashWall(c, b.vx, b.vz); continue; }
        if (d >= rad * 0.6 || d < 1e-4) continue; nx = ddx / d; nz = ddz / d; pen = rad * 0.6 - d;
      }
      if (pen <= 0) continue;
      b.x += nx * pen; b.z += nz * pen; cx += nx * pen; cz += nz * pen;
      const vn = b.vx * nx + b.vz * nz;
      if (vn < 0) {
        b.vx -= 1.08 * vn * nx; b.vz -= 1.08 * vn * nz; b.vx *= 0.9; b.vz *= 0.9; sussulta(b, -vn * nx, -vn * nz, 0.5);
        b.w = clamp(b.w + o * (nx * fz - nz * fx) * -vn * 0.6 * b.m / b.I, -3, 3);
        if (-vn > hit) hit = -vn;
      }
    }
  }
  // (gt63) le scarpate ripide sono muri anche per chi scivola o viene spinto; se ci sta sopra va giù
  const y = b.y || 0, spec = speciale(world, b.x, b.z); let sopra = 0;
  for (const o of [e, 0, -e]) {
    if (!parete(world, b.x + fx * o, b.z + fz * o, rad, o, fx, fz, y, false, spec, _P)) continue;
    const k = Math.min(_P.pen, 0.06); b.x += _P.nx * k; b.z += _P.nz * k; sopra++; const vn = b.vx * _P.nx + b.vz * _P.nz; if (vn >= 0) continue;
    b.vx = (b.vx - 1.05 * vn * _P.nx) * 0.95; b.vz = (b.vz - 1.05 * vn * _P.nz) * 0.95; b.w = clamp(b.w + o * (_P.nx * fz - _P.nz * fx) * -vn * 0.6 * b.m / b.I, -3, 3); if (-vn > hit) hit = -vn;
  }
  if (sopra) { const gx = (world.groundAt(b.x + 0.8, b.z) - world.groundAt(b.x - 0.8, b.z)) / 1.6, gz = (world.groundAt(b.x, b.z + 0.8) - world.groundAt(b.x, b.z - 0.8)) / 1.6, g = Math.hypot(gx, gz), k = 9.81 / 60 * scivolo(g) / Math.sqrt(1 + g * g); b.vx -= gx * k; b.vz -= gz * k; }
  if (hit > 1.5 && onHit) onHit(hit);
  return hit;
}

// l'auto del giocatore come corpo rigido (velocità nel mondo dalle sue componenti u avanti, v a sinistra)
export function carBody(car, B = {}) {
  const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), S = car.S;
  B.x = car.x; B.z = car.z; B.y = car.y; B.yaw = car.yaw; B.L = S.L || 4.45; B.W = car.rib ? car.rib.W : S.W || 1.86; B.rib = car.rib; B.m = S.m; B.I = S.Iz * 1.25;
  B.vx = fx * car.u + fz * car.v; B.vz = fz * car.u - fx * car.v; B.w = car.r;
  B.balla = false; B.bpv = B.brv = 0;
  B.vx0 = B.vx; B.vz0 = B.vz; B.w0 = B.w; B.x0 = B.x; B.z0 = B.z; B.inf = false;
  return B;
}
// riporta il corpo nell'auto: al massimo 16 m/s e 3,5 rad/s di cambio per passata (erano 9 e 1,5: un camion addosso era un buffetto, gt63)
export function carWrite(car, B) {
  let dx = B.vx - B.vx0, dz = B.vz - B.vz0; const d = Math.hypot(dx, dz); if (d > 16) { dx *= 16 / d; dz *= 16 / d; }
  const vx = B.vx0 + dx, vz = B.vz0 + dz, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  car.u = vx * fx + vz * fz; car.v = vx * fz - vz * fx; car.r = B.w0 + clamp(B.w - B.w0, -3.5, 3.5); if (car.scuoti) car.scuoti(dx, dz);
  car.x = B.x; car.z = B.z;
  return Math.hypot(dx, dz);
}
