// Lo sterrato della prova su strada: un giro da motocross di 720 metri con un campo libero in mezzo, per provare salti, dossi e terreno rotto.
// È un posto finto, al largo della costa dove la mappa è vuota: nel gioco non c'è. quota(x, z) dà il terreno alla fisica, disegnaCampo() la stessa forma a chi guarda.
import { clamp, lerp, sst } from './telaio.js';
const PI = Math.PI, hyp = Math.hypot;
export const CX = 0, CZ = 2600, BASE = 24, L = 220, R = 45, LARGA = 5, GIRO_M = 2 * L + 2 * PI * R; const X1 = R + 52, Z1 = L / 2 + R + 52;
// s: metri lungo il giro (si parte in fondo al primo rettilineo e si gira a sinistra) · d: quanto si è fuori dalla mezzeria, + verso l'esterno
export function lungo(x, z, o) {
  x -= CX; z -= CZ; if (Math.abs(z) <= L / 2) { const a = x < 0; o.s = a ? z + L / 2 : L + PI * R + L / 2 - z; o.d = (a ? -x : x) - R; } else { const su = z > 0, w = Math.atan2(Math.abs(z) - L / 2, su ? -x : x); o.s = (su ? L : 2 * L + PI * R) + w * R; o.d = hyp(x, Math.abs(z) - L / 2) - R; } return o;
}
export function posto(s) {   // il punto a s metri, con il verso
  s = ((s % GIRO_M) + GIRO_M) % GIRO_M; if (s < L) return [CX - R, CZ - L / 2 + s, 0]; s -= L; if (s < PI * R) { const w = s / R; return [CX - R * Math.cos(w), CZ + L / 2 + R * Math.sin(w), w]; } s -= PI * R; if (s < L) return [CX + R, CZ + L / 2 - s, PI]; s -= L; const w = s / R; return [CX + R * Math.cos(w), CZ - L / 2 - R * Math.sin(w), PI + w];
}
export const STERRATO = Array.from({ length: Math.floor(GIRO_M / 2) }, (_, i) => posto(i * GIRO_M / Math.floor(GIRO_M / 2)).slice(0, 2));
const onda = (x, z, s) => Math.sin(x * 0.91 + z * 0.37 + s) + Math.sin(-x * 0.53 + z * 0.97 + s * 2.3) * 0.8 + Math.sin(x * 0.28 - z * 1.31 + s * 4.1) * 0.6;
// una gobba da a a a+su metri, in piano per pi, e giù in giu
const gobba = (s, a, su, pi, giu, h) => { s -= a; return s <= 0 || s >= su + pi + giu ? 0 : s < su ? h * (s / su) ** 1.3 : s < su + pi ? h : h * (1 - sst(0, giu, s - su - pi)); };
const S2 = L + PI * R;
// che cosa si incontra: [da dove, che cosa], per i cartelli e per FISICA.md
export const TAPPE = [[38, 'onde'], [104, 'panettone'], [158, 'gradone'], [S2 + 22, 'dossi'], [S2 + 92, 'buche'], [S2 + 150, 'collina']];
const pista = (s, x, z) => 0.2 * (1 - Math.cos((clamp(s, 38, 88) - 38) * 2 * PI / 10)) + gobba(s, 104, 7, 5, 8, 0.95) + gobba(s, 158, 9, 0.5, 2, 1.1)
  + 0.17 * (1 - Math.cos((clamp(s, S2 + 22, S2 + 77) - S2 - 22) * 2 * PI / 5.5)) + 0.055 * onda(x * 1.5, z * 1.5, 1) * sst(S2 + 88, S2 + 94, s) * (1 - sst(S2 + 128, S2 + 134, s)) + 4.2 * sst(S2 + 146, S2 + 176, s) * (1 - sst(S2 + 180, S2 + 210, s));
// i dossi del campo in mezzo: da prendere da qualunque parte [x, z, raggio, altezza]
const COLLI = [[-14, -62, 9, 1.5], [12, -30, 11, 2.2], [-10, 4, 7, 1.1], [14, 36, 9, 1.6], [-12, 66, 12, 2.6]], O = { s: 0, d: 0 };
export function quota(x, z) {
  lungo(x, z, O); const { s, d } = O, a = Math.abs(d), X = x - CX, Z = z - CZ; let g = 0.045 * onda(x * 0.6, z * 0.6, 2) + 0.28 * onda(x * 0.13, z * 0.13, 5) * sst(6, 16, a); const fuori = sst(LARGA + 0.5, LARGA + 4.5, a);
  if (fuori < 1) g += pista(s, x, z) * (1 - fuori); if (d > 1 && Math.abs(Z) > L / 2 - 12) g += 1.7 * sst(1, 8, d) * sst(L / 2 - 12, L / 2 + 10, Math.abs(Z));   // la curva in sponda
  if (d < -8) for (const c of COLLI) { const q = hyp(X - c[0], Z - c[1]) / c[2]; if (q < 1) g += c[3] * (1 - q * q) ** 2; }
  if (d > 16) { const q = Math.min((d - 16) / 36, 1); g += (13 + 2 * onda(x * 0.09, z * 0.09, 9)) * q * q * (1.6 - 0.6 * q); } return BASE + g;
}
export const dentro = (x, z) => Math.abs(x - CX) <= X1 && Math.abs(z - CZ) <= Z1, inPista = (x, z) => Math.abs(lungo(x, z, O).d) < LARGA + 1;
const caso2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
export function disegnaCampo(THREE) {
  const G = new THREE.Group(); G.position.set(CX, 0, CZ); const xs = [], zs = []; for (let x = -X1; x <= X1 + 1e-6; x += X1 * 2 / 156) xs.push(x); for (let z = -Z1; z < Z1 + 1e-6;) { zs.push(z); z += Math.abs(z + 0.3) < L / 2 ? 0.5 : 1.25; } zs.push(Z1);
  const nx = xs.length, nz = zs.length, P = new Float32Array(nx * nz * 3), N = new Float32Array(nx * nz * 3), C = new Float32Array(nx * nz * 3), U = new Float32Array(nx * nz * 2), I = new Uint32Array((nx - 1) * (nz - 1) * 6); let q = 0;
  const terra = [0.40, 0.27, 0.16], scura = [0.27, 0.18, 0.11], erba = [0.21, 0.29, 0.10], secca = [0.36, 0.33, 0.15];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = xs[i] + CX, z = zs[j] + CZ, e = 0.3, b = !i || !j || i === nx - 1 || j === nz - 1; P[k * 3] = xs[i]; P[k * 3 + 1] = b ? -4 : quota(x, z); P[k * 3 + 2] = zs[j];
    const gx = (quota(x + e, z) - quota(x - e, z)) / (2 * e), gz = (quota(x, z + e) - quota(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); N[k * 3] = -gx / l; N[k * 3 + 1] = 1 / l; N[k * 3 + 2] = -gz / l; U[k * 2] = xs[i] / 5; U[k * 2 + 1] = zs[j] / 5; lungo(x, z, O);
    const m = 0.5 + 0.18 * onda(x * 0.21, z * 0.21, 7), t = 1 - sst(LARGA - 1, LARGA + 1.6, Math.abs(O.d) + 0.5 * onda(x * 0.9, z * 0.9, 3)), s = sst(0.12, 0.3, Math.hypot(gx, gz)) * 0.55 * (Math.abs(O.d) < 20 ? 1 : 0), ro = Math.max(0, 1 - Math.abs(Math.abs(O.d) - 0.9) / 0.8) * 0.5; for (let c = 0; c < 3; c++) C[k * 3 + c] = lerp(lerp(lerp(erba[c], secca[c], clamp(m, 0, 1)), terra[c], s), lerp(terra[c], scura[c], ro), t); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
  // grana: zolle e sassolini. Serve a sentire la velocità
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.fillStyle = '#cfcfcf'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const x = caso2(i, 1) * 512, y = caso2(i, 2) * 512, r = 0.6 + 3.2 * caso2(i, 3) ** 4 + (i % 90 ? 0 : 5), v = 130 + 125 * caso2(i, 4) | 0; c.fillStyle = `rgba(${v},${v},${v},0.55)`; for (const a of [x, x - 512]) for (const b of [y, y - 512]) { c.beginPath(); c.ellipse(a + 4, b + 4, r, r * (0.6 + 0.4 * caso2(i, 5)), caso2(i, 6) * 3, 0, 7); c.fill(); } }
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.colorSpace = THREE.SRGBColorSpace; const T = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: tx })); T.receiveShadow = true; G.add(T);
  // paletti ai bordi della pista: bianchi e rossi, si piega tutto e non ci si sbatte contro
  const M = new THREE.Object3D(), n = Math.floor(GIRO_M / 9), pal = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.045, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n * 2), K = new THREE.Color(); for (let i = 0; i < n * 2; i++) { const p = posto((i >> 1) * GIRO_M / n), d = (i & 1 ? 1 : -1) * (LARGA + 1.6), x = p[0] + Math.cos(p[2]) * d, z = p[1] - Math.sin(p[2]) * d; M.position.set(x - CX, quota(x, z) - 0.05, z - CZ); M.updateMatrix(); pal.setMatrixAt(i, M.matrix); pal.setColorAt(i, K.set((i >> 1) & 1 ? '#f4f1ea' : '#c8321f')); } G.add(pal);
  // macchia sul bordo: cespugli, per chiudere la vista
  const CE = 260, ce = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: '#ffffff' }), CE); { const p = ce.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.84 + 0.3 * caso2(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50) + Math.round(p.getZ(i) * 50) * 3); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } ce.geometry.computeVertexNormals(); }
  for (let i = 0; i < CE; i++) { const p = posto(caso2(i, 11) * GIRO_M), d = 27 + 20 * caso2(i, 12) ** 0.7, x = p[0] - Math.cos(p[2]) * d, z = p[1] + Math.sin(p[2]) * d, r = 0.8 + 1.7 * caso2(i, 13); M.position.set(x - CX, quota(x, z) + r * 0.35, z - CZ); M.rotation.set(0, caso2(i, 14) * 6.28, 0); M.scale.set(r * (1 + 0.5 * caso2(i, 15)), r * (0.7 + 0.5 * caso2(i, 16)), r); M.updateMatrix(); ce.setMatrixAt(i, M.matrix); ce.setColorAt(i, K.setRGB(0.10 + 0.07 * caso2(i, 17), 0.17 + 0.09 * caso2(i, 18), 0.06)); } ce.castShadow = true; G.add(ce);
  for (const m of [pal, ce]) m.frustumCulled = false; G.traverse((m) => { m.updateMatrix(); }); G.updateMatrixWorld(true); return G;
}
