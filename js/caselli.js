// Caselli autostradali: isole con cuspidi gialle e nere, casette (uscite) e colonnine del biglietto (ingressi), pensilina
// alta con le insegne sopra ogni corsia, sbarre che si alzano da sole quando arriva un veicolo. Valgono per qualsiasi casello
// scritto dal costruttore del mondo (tools/caselli.py): posizione, pensilina e corsie vengono dai dati, qui c'è solo la forma.
// Le corsie sono libere per 3.4 m: urtano solo le isole. Niente marchi: solo scritte generiche.
import * as THREE from 'three';
import { glow } from './daynight.js?v=gt101';

const FREE = 3.4, BOT = 5.3, TOP = 6.5, BARF = 3.6;   // corsia libera; sotto e sopra della pensilina; sbarra oltre la casetta
const WHITE = [0.93, 0.93, 0.91], GREY = [0.62, 0.63, 0.64], DARK = [0.2, 0.22, 0.24], GLASS = [0.24, 0.36, 0.42], GREEN = [0.05, 0.36, 0.17], YEL = [0.95, 0.76, 0.1], KERB = [0.74, 0.73, 0.69];

// un solo atlante per tutte le scritte: righe da 1/6 (0 BIGLIETTO, 1 CARTE, 2 croce rossa, 3 freccia verde, 4 luce bianca)
let signs = null;
function signMat() {
  if (signs) return signs;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 768; const g = cv.getContext('2d');
  const row = (i, bg, fg, txt) => { g.fillStyle = bg; g.fillRect(0, i * 128, 512, 128); if (!txt) return; g.fillStyle = fg; g.font = 'bold 84px Inter, Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, i * 128 + 69, 480); };
  row(0, '#0f6b2e', '#fff', 'BIGLIETTO'); row(1, '#0f6b2e', '#fff', 'CARTE'); row(2, '#17191b', '#e8281e', ''); row(3, '#17191b', '#25d060', ''); row(4, '#fffdf2', '#fff', ''); row(5, '#0f6b2e', '#fff', '');
  g.lineCap = 'round'; g.lineWidth = 20;
  g.strokeStyle = '#ff3226'; g.beginPath(); g.moveTo(222, 286); g.lineTo(290, 354); g.moveTo(290, 286); g.lineTo(222, 354); g.stroke();
  g.strokeStyle = '#2be36c'; g.beginPath(); g.moveTo(256, 402); g.lineTo(256, 492); g.moveTo(222, 460); g.lineTo(256, 494); g.lineTo(290, 460); g.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return signs = glow(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, emissive: 0x222222 }), 0.75);
}

// dentro buildWalls del riquadro: prism e post scrivono nella geometria a colori del riquadro
export function buildCaselli(world, t, d, group, { quad, prism, post }) {
  for (const [cx, cz, a, wd, y0, name, m, dep, isl, cen, lanes] of (d.tl || [])) {
    const fx = Math.sin(a), fz = Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a), n = lanes.length, iw = (m - FREE) / 2;
    const at = (o, f) => [cx + rx * o + fx * f, cz + rz * o + fz * f], gy = (o, f) => { const [x, z] = at(o, f); return world.groundAt(x, z); };
    const box = (o, f0, f1, hw, ya, yb, col, top = col) => { const [ax, az] = at(o, f0), [bx, bz] = at(o, f1); prism(ax, az, bx, bz, hw, ya, yb, ya, yb, col, top, true, true); };
    const SP = [], SU = [], SN = [];
    // pannello dell'atlante: centro o, lungo il verso f, rivolto verso s (+1 o -1), larghezza w, quote ya-yb
    const panel = (o, f, s, w, ya, yb, r) => {
      const [x0, z0] = at(o + s * w / 2 * -1, f), [x1, z1] = at(o + s * w / 2, f), v0 = 1 - (r + 1) / 6 + 0.004, v1 = 1 - r / 6 - 0.004, u0 = r === 2 || r === 3 ? 0.36 : 0.02, u1 = 1 - u0;
      SP.push(x0, ya, z0, x1, ya, z1, x1, yb, z1, x0, ya, z0, x1, yb, z1, x0, yb, z0); SU.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); for (let q = 0; q < 6; q++) SN.push(fx * s, 0, fz * s);
    };
    // isole: una per ogni bordo di corsia. Le due esterne reggono la pensilina con le altre pari
    for (let k = 0; k <= n; k++) {
      const o = cen + (k - n / 2) * m, g0 = gy(o, -isl), g1 = gy(o, isl), gc = gy(o, 0), w = Math.max(0.3, iw), w2 = Math.min(w, 0.62);
      { const [ax, az] = at(o, -isl), [bx, bz] = at(o, isl); prism(ax, az, bx, bz, w, g0 - 0.4, g0 + 0.2, g1 - 0.4, g1 + 0.2, KERB, KERB, true, true); }
      for (const s of [-1, 1]) {   // cuspide a strisce gialle e nere sulla testa dell'isola
        const g = s < 0 ? g0 : g1; for (let q = 0; q < 4; q++) box(o, s * (isl - 0.1 - q * 0.3), s * (isl - 0.4 - q * 0.3), w2 * 0.8, g + 0.2, g + 1.05, q % 2 ? DARK : YEL);
        box(o, s * (isl - 1.7), s * (isl - 1.9), 0.05, g + 0.2, g + 1.3, GREY);
      }
      if (dep > 0 && (k % 2 === 0 || k === n)) for (const s of [-1, 1]) { const [px, pz] = at(o, s * Math.min(dep / 2 - 1, 3.4)); post(px, pz, 0.2, gc + 0.1, y0 + BOT + 0.1, GREY); }
      // casetta o colonnina a sinistra di chi guida: la corsia di verso d ha la sua isola di sinistra a scarto + d · m/2
      const L = lanes.filter((l) => Math.abs(l[0] + l[1] * m / 2 - o) < 0.1), booth = L.some((l) => l[2] === 1), ticket = L.some((l) => l[2] === 0);
      if (booth) {
        const h = gc + 0.2; box(o, -1.3, 1.3, w2, h, h + 1.0, WHITE); box(o, -1.24, 1.24, w2 - 0.05, h + 1.0, h + 2.05, GLASS); box(o, -1.3, 1.3, w2, h + 2.05, h + 2.3, WHITE, GREY); box(o, -1.32, 1.32, w2 + 0.02, h + 0.72, h + 0.86, GREEN);
        for (const f of [-1.24, 0, 1.24]) box(o, f - 0.05, f + 0.05, w2 - 0.01, h + 1.0, h + 2.05, WHITE);
      }
      for (const l of L) if (l[2] === 0) { const f = -l[1] * (booth ? 2.6 : 0.6), h = gc + 0.2; box(o, f - 0.35, f + 0.35, Math.min(w2, 0.4), h, h + 1.75, [0.9, 0.72, 0.1], GREY); box(o, f - 0.2, f + 0.2, Math.min(w2, 0.4) + 0.02, h + 0.85, h + 1.35, DARK); }
      // si urta contro l'isola, non contro la pensilina
      const c = [at(o - w, -isl), at(o + w, -isl), at(o + w, isl), at(o - w, isl)], y = Math.min(g0, g1);
      for (let q = 0; q < 4; q++) { const A = c[q], B = c[(q + 1) % 4]; t.coll.push({ seg: [A[0], A[1], B[0], B[1]], y }); }
    }
    const bot = y0 + BOT, top = y0 + TOP;
    if (dep > 0) {   // pensilina: soletta chiara con fascia verde
      const [ax, az] = at(-wd / 2, 0), [bx, bz] = at(wd / 2, 0);
      prism(ax, az, bx, bz, dep / 2, bot, top, bot, top, WHITE, [0.82, 0.82, 0.8], true, true);
      const [qx, qz] = at(-wd / 2 - 0.03, 0), [wx, wz] = at(wd / 2 + 0.03, 0); prism(qx, qz, wx, wz, dep / 2 + 0.03, top - 0.32, top + 0.04, top - 0.32, top + 0.04, GREEN, [0.82, 0.82, 0.8], true, true);
      { const v = [at(-wd / 2, -dep / 2), at(wd / 2, -dep / 2), at(wd / 2, dep / 2), at(-wd / 2, dep / 2)].map((p) => [p[0], bot, p[1]]); quad(v[0], v[1], v[2], v[3], [0.8, 0.8, 0.79]); }
    } else {         // corsia senza pensilina: portale leggero
      const [ax, az] = at(cen - n * m / 2, 0), [bx, bz] = at(cen + n * m / 2, 0); prism(ax, az, bx, bz, 0.12, bot, bot + 0.3, bot, bot + 0.3, GREY, GREY, true, true);
      for (const [x, z] of [[ax, az], [bx, bz]]) post(x, z, 0.1, world.groundAt(x, z), bot, GREY);
    }
    const F = dep > 0 ? dep / 2 + 0.06 : 0.16, H = dep > 0 ? bot + 0.06 : bot + 0.02;
    for (const [o, dir, ty] of lanes) {
      panel(o - dir * -0.45, -dir * F, -dir, 2.5, H, H + 0.76, ty); panel(o - dir * 1.35, -dir * F, -dir, 0.86, H, H + 0.76, 3);   // chi arriva: scritta e freccia verde
      panel(o, dir * F, dir, 0.86, H, H + 0.76, 2);                                                                                  // dall'altra parte: croce rossa
      if (dep > 0) for (const f of [-dep / 4, dep / 4]) {   // luci sotto la pensilina
        const p = [at(o - 0.9, f - 0.16), at(o + 0.9, f - 0.16), at(o + 0.9, f + 0.16), at(o - 0.9, f + 0.16)]; for (const q of [0, 1, 2, 0, 2, 3]) { SP.push(p[q][0], bot - 0.02, p[q][1]); SU.push(0.5, 1 - 4.5 / 6); SN.push(0, -1, 0); }
      }
    }
    const own = t.own = t.own || [];
    const mesh = (P, U, Nn, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); own.push(g); const q = new THREE.Mesh(g, mat); group.add(q); return q; };
    mesh(SP, SU, SN, signMat());
    // nome del casello in piedi sul tetto, sui due lati
    if (dep > 0 || n > 2) { const tex = world._signTex(('CASELLO ' + name).trim(), 0x0f6b2e, 0xffffff), sh = dep > 0 ? 1.5 : 0.8, sw = Math.min(wd * 0.9, sh * tex.asp), h = sw / tex.asp, yb = dep > 0 ? top + 0.1 : bot + 0.85, P = [], U = [], Nn = [];
      for (const s of [1, -1]) { const f = s * Math.max(F - 0.25, 0.08), [x0, z0] = at(-s * sw / 2 + (dep > 0 ? 0 : cen), f), [x1, z1] = at(s * sw / 2 + (dep > 0 ? 0 : cen), f); P.push(x0, yb, z0, x1, yb, z1, x1, yb + h, z1, x0, yb, z0, x1, yb + h, z1, x0, yb + h, z0); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); for (let q = 0; q < 6; q++) Nn.push(fx * s, 0, fz * s); }
      for (const s of [1, -1]) { const c0 = dep > 0 ? 0 : cen, f = s * Math.max(F - 0.32, 0.02), [ax, az] = at(c0 - sw / 2 - 0.06, f), [bx, bz] = at(c0 + sw / 2 + 0.06, f); prism(ax, az, bx, bz, 0.05, yb - 0.1, yb + h + 0.06, yb - 0.1, yb + h + 0.06, GREY, GREY, true, true); }   // pannelli pieni: dal retro non si legge al contrario
      mesh(P, U, Nn, tex.mat); }
    // sbarre: una sola geometria per casello, riscritta solo mentre si muovono
    const bars = lanes.map(([o, dir]) => { const f = dir * Math.min(BARF, isl - 1.6), p = o + dir * (m / 2 - Math.min(iw, 0.35)); return { o, dir, p, f, y: gy(p, f), k: 0 }; });
    for (const b of bars) { const [x, z] = at(b.p, b.f); post(x, z, 0.16, b.y + 0.1, b.y + 1.12, YEL); }
    const nv = bars.length * 5 * 36, g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(nv * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(nv * 3), 3), col = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) { const r = Math.floor(i / 36) % 5 % 2 === 0; col.set(r ? [0.8, 0.08, 0.06] : [0.95, 0.95, 0.93], i * 3); }
    pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); own.push(g);
    const M = new THREE.Mesh(g, world.M.vcolDS || (world.M.vcolDS = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); M.frustumCulled = false; M.castShadow = false; group.add(M);
    const T = { t, cx, cz, fx, fz, rx, rz, m, half: n * m / 2 + 2, cen, bars, len: FREE - 0.25, pos, nor, dirty: true };
    writeBars(T); world.tolls.push(T);
  }
}

const BOX = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]], TRI = [0, 1, 2, 0, 2, 3];
function writeBars(T) {
  const P = T.pos.array, N = T.nor.array; let i = 0;
  for (const b of T.bars) {
    const an = b.k * 1.42, ca = Math.cos(an), sa = Math.sin(an), bx = T.cx + T.rx * b.p + T.fx * b.f, bz = T.cz + T.rz * b.p + T.fz * b.f, ux = -T.rx * b.dir, uz = -T.rz * b.dir;   // dalla colonnina verso la corsia
    for (let s = 0; s < 5; s++) {
      const s0 = T.len * s / 5, s1 = T.len * (s + 1) / 5, c = [];
      for (const [l, v, w] of [[s0, -0.05, -0.03], [s1, -0.05, -0.03], [s1, 0.05, -0.03], [s0, 0.05, -0.03], [s0, -0.05, 0.03], [s1, -0.05, 0.03], [s1, 0.05, 0.03], [s0, 0.05, 0.03]]) {
        const h = l * ca - v * sa; c.push([bx + ux * h + T.fx * w, b.y + 1.0 + l * sa + v * ca, bz + uz * h + T.fz * w]);
      }
      for (const q of BOX) {
        const A = c[q[0]], B = c[q[1]], C = c[q[2]]; let nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); const l = Math.hypot(nx, ny, nz) || 1;
        for (const e of TRI) { const v = c[q[e]]; P[i] = v[0]; P[i + 1] = v[1]; P[i + 2] = v[2]; N[i] = nx / l; N[i + 1] = ny / l; N[i + 2] = nz / l; i += 3; }
      }
    }
  }
  T.pos.needsUpdate = T.nor.needsUpdate = true;
}

// sbarre: su quando un veicolo arriva (prima quanto più va forte), giù quando è passato. Chiunque passi, in qualsiasi verso
export function updateCaselli(world, dt, px, pz, pv, cars) {
  const L = world.tolls; if (!L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const T = L[i]; if (T.t.dead) { L.splice(i, 1); continue; }
    if (Math.hypot(px - T.cx, pz - T.cz) > 160) continue;
    let ch = false; for (const b of T.bars) b.on = false;
    const see = (x, z, v) => {
      const dx = x - T.cx, dz = z - T.cz, f = dx * T.fx + dz * T.fz, o = dx * T.rx + dz * T.rz; if (Math.abs(f) > 70 || Math.abs(o - T.cen) > T.half + 2) return;
      for (const b of T.bars) { const r = (b.f - f) * b.dir; if (Math.abs(o - b.o) < T.m * 0.62 && r > -4.5 - Math.max(0, Math.abs(v) * 0.3) && Math.abs(r) < 8 + Math.abs(v) * 1.1) b.on = true; }
    };
    see(px, pz, pv); if (cars) for (const c of cars) if (!c.dead) see(c.x, c.z, c.v || 0);
    for (const b of T.bars) { const k = Math.max(0, Math.min(1, b.k + (b.on ? dt * 2.4 : -dt * 0.9))); if (k !== b.k) { b.k = k; ch = true; } }
    if (ch) writeBars(T);
  }
}
