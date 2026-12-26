// Case (gt53): appartamenti in vendita e rifugi (data/case.json, da tools/case.mjs). Si entra dal portone come nei negozi
// (js/interior.js: stacco nero, stanza a sé) e si è nell'appartamento, al piano giusto: monolocale, bilocale (camera da letto
// a parte) o attico (terrazzo). Dalle finestre si vede il panorama vero: lo sfondo della stanza è il mondo disegnato una volta
// da fuori della facciata, all'altezza del piano (Interior, o.windowView; main.js). Una casa non tua ha dentro l'agente con le
// carte, che te la vende; nella tua il cerchio è accanto al letto: dormi (passa il tempo, salute piena, partita salvata),
// salva, vendi. Ogni casa tua ha un posto auto davanti al portone (main.js): il veicolo lasciato lì resta.
// La stanza: porta d'ingresso sul lato z = 0 (dal pianerottolo), finestre sul lato di fondo z = d, che guarda la strada; il
// tutto si specchia a caso (group.scale.x = -1) per avere case diverse con gli stessi pezzi.
import * as THREE from 'three';
import { DN } from './daynight.js?v=gt70';
import { Geo } from './workshop.js?v=gt70';
import { Room, Person, pick, shade, plant, table, chair, vest, sleeves, WT } from './rooms.js?v=gt70';

const PI = Math.PI;
export const SIZEN = { mono: 'Monolocale', bilo: 'Bilocale', attico: 'Attico' };
const DIM = { mono: [6.6, 5.8, 2.9], bilo: [8.8, 7.2, 2.95], attico: [11.6, 8.8, 3.15] };
const DOORW = 1.0, DOORH = 2.15;
const GLASS = new THREE.MeshLambertMaterial({ color: '#dfeef4', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
const LITM = new THREE.MeshBasicMaterial({ vertexColors: true });

// ---- prezzi e righe (una sola fonte: menu, schede della mappa)
export const sellPrice = (d) => Math.round(d.p * 0.7 / 500) * 500;
export function homeLines(d, own) {
  const L = [`${SIZEN[d.sz]} al ${d.fo} piano, ${d.st}.`];
  if (d.sea) L.push('Vista mare: dal lungomare, costa di più.'); if (d.cen) L.push('In centro: negozi e bar sotto casa.');
  if (d.free) L.push('Il tuo rifugio in ' + d.town + ': è tuo dall\'inizio. Dormi per salvare la partita e far passare il tempo.');
  else if (own) L.push('È tua: dormi per salvare la partita e far passare il tempo. La rivendi a ' + sellPrice(d).toLocaleString('it-IT', { useGrouping: 'always' }) + ' €.');
  else L.push('In vendita a ' + d.p.toLocaleString('it-IT', { useGrouping: 'always' }) + ' €: entra dal portone, l\'agente ti aspetta.');
  L.push('Davanti al portone c\'è il tuo posto auto (quando è tua): il veicolo che lasci lì resta.');
  return L;
}

// ---- la stanza: muri coi buchi (porte e finestre), dati come "pareti": ax l'asse costante, c la quota, s il verso verso fuori;
// u corre lungo la parete, v da 0 (faccia di dentro) verso fuori
const WP = (W, u, y, v) => (W.ax === 'z' ? [u, y, W.c + W.s * v] : [W.c + W.s * v, y, u]);
const WN = (W) => (W.ax === 'z' ? [0, 0, -W.s] : [-W.s, 0, 0]);
function lbox(B, W, u0, u1, y0, y1, v0, v1, col, skip = '') {
  const a = W.c + W.s * v0, b = W.c + W.s * v1, [p0, p1] = a < b ? [a, b] : [b, a];
  if (W.ax === 'z') B.box(u0, u1, y0, y1, p0, p1, col, skip); else B.box(p0, p1, y0, y1, u0, u1, col, skip);
}
// la parete da u0 a u1 alta h, coi buchi { a0, a1, y0, y1 } e le loro spalle (spessore WT)
function wallRun(B, W, u0, u1, h, holes, col, jamb) {
  const n = WN(W), xs = [u0]; for (const q of holes) xs.push(q.a0, q.a1); xs.push(u1); xs.sort((a, b) => a - b);
  for (let i = 0; i + 1 < xs.length; i++) {
    const t0 = xs[i], t1 = xs[i + 1]; if (t1 - t0 < 1e-3) continue;
    const q = holes.find((p) => p.a0 <= t0 + 1e-4 && p.a1 >= t1 - 1e-4);
    const seg = (y0, y1) => { if (y1 - y0 > 1e-3) B.quad([WP(W, t0, y0, 0), WP(W, t1, y0, 0), WP(W, t1, y1, 0), WP(W, t0, y1, 0)], n, col); };
    if (!q) seg(0, h); else { seg(0, q.y0); seg(q.y1, h); }
  }
  const T = W.ax === 'z' ? [1, 0, 0] : [0, 0, 1];
  for (const q of holes) {
    B.quad([WP(W, q.a0, q.y0, 0), WP(W, q.a0, q.y0, WT), WP(W, q.a0, q.y1, WT), WP(W, q.a0, q.y1, 0)], T, jamb);
    B.quad([WP(W, q.a1, q.y0, 0), WP(W, q.a1, q.y0, WT), WP(W, q.a1, q.y1, WT), WP(W, q.a1, q.y1, 0)], [-T[0], 0, -T[2]], jamb);
    B.quad([WP(W, q.a0, q.y1, 0), WP(W, q.a1, q.y1, 0), WP(W, q.a1, q.y1, WT), WP(W, q.a0, q.y1, WT)], [0, -1, 0], jamb);
    if (q.y0 > 0.02) B.quad([WP(W, q.a0, q.y0, 0), WP(W, q.a1, q.y0, 0), WP(W, q.a1, q.y0, WT), WP(W, q.a0, q.y0, WT)], [0, 1, 0], jamb);
  }
}
// battiscopa lungo la parete, saltando i buchi che arrivano a terra
function skirt(B, W, u0, u1, holes, col) {
  let u = u0; for (const q of [...holes].filter((p) => p.y0 < 0.1).sort((a, b) => a.a0 - b.a0)) { if (q.a0 > u) lbox(B, W, u, q.a0, 0, 0.08, -0.014, 0, col, '-y'); u = q.a1; }
  if (u1 > u) lbox(B, W, u, u1, 0, 0.08, -0.014, 0, col, '-y');
}
// finestra (o portafinestra) nel buco q: telaio a due ante, vetri, davanzale di marmo, maniglia; fuori le persiane aperte
// contro il muro e, se arriva a terra, la ringhiera (o il terrazzo, che fa chi lo vuole)
function windowIn(room, W, q, o) {
  const { B } = room, F = o.frame, fw = 0.06, v0 = WT * 0.4, v1 = v0 + 0.07, um = (q.a0 + q.a1) / 2;
  lbox(B, W, q.a0, q.a1, q.y1 - fw, q.y1, v0, v1, F); lbox(B, W, q.a0, q.a1, q.y0, q.y0 + fw, v0, v1, F);
  lbox(B, W, q.a0, q.a0 + fw, q.y0, q.y1, v0, v1, F); lbox(B, W, q.a1 - fw, q.a1, q.y0, q.y1, v0, v1, F);
  lbox(B, W, um - 0.035, um + 0.035, q.y0, q.y1, v0 - 0.01, v1, F);
  const tall = q.y1 - q.y0 > 1.9; if (tall) lbox(B, W, q.a0, q.a1, q.y1 - 0.52, q.y1 - 0.46, v0, v1, F);
  lbox(B, W, um - 0.1, um - 0.075, q.y0 + 0.95, q.y0 + 1.1, v0 - 0.045, v0 - 0.005, '#cfc8b4');   // maniglia
  const gw = q.a1 - q.a0 - 2 * fw, gh = q.y1 - q.y0 - 2 * fw, gp = WP(W, um, (q.y0 + q.y1) / 2, (v0 + v1) / 2);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), GLASS); g.position.set(...gp); if (W.ax === 'x') g.rotation.y = PI / 2; g.renderOrder = 2; room.group.add(g);
  if (q.y0 > 0.3) lbox(B, W, q.a0 - 0.06, q.a1 + 0.06, q.y0 - 0.04, q.y0, -0.07, v0, '#ebe6dc');   // davanzale
  // persiane verdi aperte, a lamelle, contro il muro di fuori
  const pw = (q.a1 - q.a0) / 2, S = o.shut, SD = shade(S, 0.72), O = room.O;   // fuori: la luce è quella del giorno (outMat)
  for (const [a, b] of [[q.a0 - pw, q.a0 - 0.02], [q.a1 + 0.02, q.a1 + pw]]) {
    lbox(O, W, a, b, q.y0, q.y1, WT, WT + 0.04, S);
    for (let y = q.y0 + 0.08; y < q.y1 - 0.05; y += 0.085) lbox(O, W, a + 0.04, b - 0.04, y, y + 0.02, WT + 0.04, WT + 0.055, SD);
  }
  if (q.y0 < 0.2 && !o.terrace) {   // ringhiera alla francese
    const R = '#24272a', v = WT + 0.12;
    lbox(O, W, q.a0, q.a1, 1.0, 1.04, v, v + 0.04, R); lbox(O, W, q.a0, q.a1, 0.12, 0.15, v, v + 0.03, R);
    for (let u = q.a0 + 0.06; u < q.a1; u += 0.12) lbox(O, W, u - 0.01, u + 0.01, 0.1, 1.0, v + 0.01, v + 0.03, R);
    lbox(O, W, q.a0 - 0.05, q.a1 + 0.05, -0.05, 0.02, WT, WT + 0.3, '#d9d2c4');   // la lastra del balconcino
  }
}

// ---- arredi: ognuno in coordinate sue (l in avanti, verso dove guarda il mobile; w di traverso), poi messo in (x, z) girato
// verso (dx, dz), uno dei quattro assi; così le scatole restano allineate agli assi
function frame(x, z, dx, dz) { return { x, z, dx, dz }; }
function fbox(B, f, l0, l1, y0, y1, w0, w1, col, skip = '') {
  const P = (l, w) => [f.x + l * f.dx - w * f.dz, f.z + l * f.dz + w * f.dx], a = P(l0, w0), b = P(l1, w1);
  B.box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[1], b[1]), Math.max(a[1], b[1]), col, skip);
}
function fsolid(room, f, l0, l1, w0, w1, top) {
  const P = (l, w) => [f.x + l * f.dx - w * f.dz, f.z + l * f.dz + w * f.dx], a = P(l0, w0), b = P(l1, w1);
  room.solid(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), top);
}
const fpt = (f, l, w) => [f.x + l * f.dx - w * f.dz, f.z + l * f.dz + w * f.dx];
// letto matrimoniale (W 1.6) o alla francese: testiera contro il muro dietro (l = -L/2), comodini con l'abat-jour acceso
function bed(room, f, W, L, o) {
  const { B } = room, hl = L / 2, hw = W / 2, wood = o.wood, cov = o.cover;
  fbox(B, f, -hl - 0.06, -hl, 0, 1.05, -hw - 0.04, hw + 0.04, wood);                     // testiera
  fbox(B, f, -hl, hl, 0.1, 0.3, -hw, hw, wood); for (const [l, w] of [[-hl + 0.05, -hw + 0.05], [-hl + 0.05, hw - 0.05], [hl - 0.05, -hw + 0.05], [hl - 0.05, hw - 0.05]]) fbox(B, f, l - 0.03, l + 0.03, 0, 0.1, w - 0.03, w + 0.03, shade(wood, 0.7), '-y');
  fbox(B, f, -hl + 0.03, hl - 0.03, 0.3, 0.5, -hw + 0.03, hw - 0.03, '#f2efe8');            // materasso
  fbox(B, f, -hl + 0.5, hl + 0.02, 0.27, 0.54, -hw - 0.02, hw + 0.02, cov, '-y');         // coperta che ricade
  fbox(B, f, -hl + 0.42, -hl + 0.56, 0.5, 0.56, -hw + 0.02, hw - 0.02, '#f6f4ee');          // risvolto del lenzuolo
  const np = W > 1.2 ? [-hw / 2, hw / 2] : [0];
  for (const w of np) fbox(B, f, -hl + 0.08, -hl + 0.44, 0.5, 0.63, w - (W > 1.2 ? hw / 2 - 0.06 : 0.36), w + (W > 1.2 ? hw / 2 - 0.06 : 0.36), '#fbfaf6');   // cuscini
  fsolid(room, f, -hl - 0.06, hl + 0.02, -hw - 0.04, hw + 0.04, 0.6);
  for (const s of o.night || [-1, 1]) {   // comodino e abat-jour
    const w0 = s > 0 ? hw + 0.08 : -hw - 0.5, w1 = s > 0 ? hw + 0.5 : -hw - 0.08, wc = (w0 + w1) / 2;
    fbox(B, f, -hl, -hl + 0.4, 0, 0.5, w0, w1, wood); fbox(B, f, -hl + 0.4, -hl + 0.405, 0.28, 0.3, wc - 0.05, wc + 0.05, '#c9b27a');
    const [px, pz] = fpt(f, -hl + 0.2, wc); B.cyl(px, 0.6, pz, 0.012, 0.2, '#8a7a5a', false, 6); B.cyl(px, 0.52, pz, 0.06, 0.03, '#8a7a5a', false, 10);
    room.L.cyl(px, 0.76, pz, 0.12, 0.18, '#ffe7b8', false, 14, 0.08);
    fsolid(room, f, -hl, -hl + 0.4, w0, w1, 0.5);
    room.lamps.push({ x: px, y: 0.9, z: pz, R: 3.2, I: 0.3, r: 1, g: 0.8, b: 0.55, k: room.lamps.length * 0.1 + 0.5, a: true });
  }
}
// armadio a due o tre ante
function wardrobe(room, f, W, o) {
  const { B } = room, hw = W / 2, c = o.c, H = 2.2, n = Math.max(2, Math.round(W / 0.55));
  fbox(B, f, -0.3, 0.28, 0, H, -hw, hw, c); fbox(B, f, -0.3, 0.3, H - 0.06, H, -hw - 0.02, hw + 0.02, shade(c, 0.9), '-y');
  for (let i = 1; i < n; i++) { const w = -hw + W * i / n; fbox(B, f, 0.28, 0.29, 0.06, H - 0.08, w - 0.004, w + 0.004, shade(c, 0.6)); }
  for (let i = 0; i < n; i++) { const w = -hw + W * (i + 0.5) / n + (i % 2 ? -1 : 1) * (W / n / 2 - 0.08); fbox(B, f, 0.28, 0.31, 1.0, 1.2, w - 0.012, w + 0.012, '#bfae86'); }
  fbox(B, f, 0.28, 0.285, 0, 0.08, -hw, hw, shade(c, 0.7));
  fsolid(room, f, -0.3, 0.3, -hw, hw, H);
}
// cucina a muro: basi, piano, lavello, fuochi, forno, pensili, piastrelle; il frigo a parte
function kitchen(room, f, W, o) {
  const { B } = room, hw = W / 2, c = o.c, top = o.top;
  fbox(B, f, -0.3, 0.27, 0.1, 0.86, -hw, hw, c); fbox(B, f, -0.3, 0.22, 0, 0.1, -hw, hw, '#3a3a3a');
  for (let w = -hw + 0.6; w < hw - 0.05; w += 0.6) fbox(B, f, 0.27, 0.28, 0.12, 0.84, w - 0.004, w + 0.004, shade(c, 0.6));
  fbox(B, f, -0.3, 0.31, 0.86, 0.9, -hw, hw, top);
  const ws = -hw * 0.45, wh = hw * 0.45;
  fbox(B, f, -0.18, 0.18, 0.9, 0.903, ws - 0.3, ws + 0.3, '#9aa0a4');   // lavello
  { const [px, pz] = fpt(f, -0.24, ws); B.cyl(px, 1.05, pz, 0.015, 0.3, '#c9ccd0', false, 6); }
  fbox(B, f, -0.2, 0.2, 0.9, 0.905, wh - 0.3, wh + 0.3, '#1c1c1e');   // piano cottura
  for (const [l, w] of [[-0.09, -0.14], [-0.09, 0.14], [0.09, -0.14], [0.09, 0.14]]) { const [px, pz] = fpt(f, l, wh + w); B.cyl(px, 0.91, pz, 0.065, 0.012, '#3a3a3c', false, 12); }
  fbox(B, f, 0.27, 0.285, 0.18, 0.74, wh - 0.29, wh + 0.29, '#202224');   // forno
  fbox(B, f, -0.3, -0.29, 0.9, 1.48, -hw, hw, o.tile);                         // piastrelle
  fbox(B, f, -0.3, 0.05, 1.5, 2.2, -hw, hw, c, '');                            // pensili
  for (let w = -hw + 0.6; w < hw - 0.05; w += 0.6) fbox(B, f, 0.05, 0.06, 1.52, 2.18, w - 0.004, w + 0.004, shade(c, 0.6));
  room.L.box(...(() => { const a = fpt(f, -0.25, -hw + 0.05), b = fpt(f, 0.0, hw - 0.05); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), 1.48, 1.5, Math.min(a[1], b[1]), Math.max(a[1], b[1])]; })(), '#fff3dc', '+y');   // luce sotto i pensili
  fsolid(room, f, -0.3, 0.31, -hw, hw, 0.9);
}
function fridge(room, f) {
  const { B } = room; fbox(B, f, -0.32, 0.3, 0, 1.86, -0.3, 0.3, '#e9e9e6'); fbox(B, f, 0.3, 0.31, 1.18, 1.2, -0.29, 0.29, '#c9c9c4');
  fbox(B, f, 0.3, 0.33, 0.9, 1.1, 0.22, 0.24, '#b9bcbe'); fbox(B, f, 0.3, 0.33, 1.3, 1.6, 0.22, 0.24, '#b9bcbe');
  fsolid(room, f, -0.32, 0.31, -0.3, 0.3, 1.86);
}
// divano (W lungo) o poltrona; davanti c'è dove ci si siede
function sofa(room, f, W, c) {
  const { B } = room, hw = W / 2, cd = shade(c, 0.85);
  fbox(B, f, -0.45, 0.45, 0.1, 0.4, -hw, hw, cd); fbox(B, f, -0.45, -0.22, 0.4, 0.86, -hw, hw, c);
  const n = Math.max(1, Math.round((W - 0.36) / 0.7)), cw = (W - 0.36) / n;
  for (let i = 0; i < n; i++) { const w0 = -hw + 0.18 + i * cw; fbox(B, f, -0.22, 0.44, 0.4, 0.5, w0 + 0.01, w0 + cw - 0.01, shade(c, 1.06)); fbox(B, f, -0.26, -0.12, 0.5, 0.8, w0 + 0.02, w0 + cw - 0.02, shade(c, 1.04)); }
  for (const s of [-1, 1]) fbox(B, f, -0.45, 0.45, 0.1, 0.62, s > 0 ? hw - 0.18 : -hw, s > 0 ? hw : -hw + 0.18, c);
  for (const [l, w] of [[-0.4, -hw + 0.06], [-0.4, hw - 0.06], [0.4, -hw + 0.06], [0.4, hw - 0.06]]) fbox(B, f, l - 0.025, l + 0.025, 0, 0.1, w - 0.025, w + 0.025, '#2a2420', '-y');
  fsolid(room, f, -0.45, 0.45, -hw, hw, 0.86);
}
function tvUnit(room, f, W, c) {
  const { B } = room, hw = W / 2;
  fbox(B, f, -0.2, 0.2, 0, 0.48, -hw, hw, c); fbox(B, f, 0.2, 0.205, 0.08, 0.42, -0.01, 0.01, shade(c, 0.6));
  fbox(B, f, -0.08, 0.02, 0.48, 0.52, -0.18, 0.18, '#202022'); fbox(B, f, -0.04, -0.02, 0.52, 0.62, -0.03, 0.03, '#202022');
  fbox(B, f, -0.05, -0.01, 0.6, 1.24, -0.58, 0.58, '#151517'); fbox(B, f, -0.01, -0.006, 0.63, 1.21, -0.55, 0.55, '#0b0e12');
  fsolid(room, f, -0.2, 0.2, -hw, hw, 1.2);
}
// libreria coi libri colorati
function shelves(room, f, W, c, R) {
  const { B } = room, hw = W / 2, H = 2.0;
  fbox(B, f, -0.18, 0.15, 0, H, -hw, -hw + 0.03, c); fbox(B, f, -0.18, 0.15, 0, H, hw - 0.03, hw, c); fbox(B, f, -0.18, -0.16, 0, H, -hw, hw, shade(c, 0.85));
  const BK = ['#8a2f2a', '#2f4f6b', '#5a6b3a', '#c9a227', '#e6dfcf', '#3b3b3b', '#a0522d', '#6a4c7a'];
  for (let y = 0.05; y < H; y += 0.4) {
    fbox(B, f, -0.18, 0.15, y - 0.02, y, -hw, hw, c);
    if (y + 0.32 > H) break;
    for (let w = -hw + 0.05; w < hw - 0.1;) { const bw = 0.03 + R() * 0.04, bh = 0.2 + R() * 0.1; if (R() < 0.12) { w += 0.12; continue; } fbox(B, f, -0.14, 0.08 + R() * 0.04, y, y + bh, w, w + bw, pick(R, BK)); w += bw + 0.004; }
  }
  fsolid(room, f, -0.18, 0.15, -hw, hw, H);
}
function rug(room, x0, z0, x1, z1, c, b) {
  const { B } = room; B.quad([[x0, 0.006, z0], [x1, 0.006, z0], [x1, 0.006, z1], [x0, 0.006, z1]], [0, 1, 0], b);
  B.quad([[x0 + 0.1, 0.008, z0 + 0.1], [x1 - 0.1, 0.008, z0 + 0.1], [x1 - 0.1, 0.008, z1 - 0.1], [x0 + 0.1, 0.008, z1 - 0.1]], [0, 1, 0], c);
}
// quadro sulla parete W: cornice e qualche campitura (un paesaggio di mare a macchie, un astratto)
function picture(room, W, u, y, w, h, R) {
  const { B } = room, u0 = u - w / 2, u1 = u + w / 2, y0 = y - h / 2, y1 = y + h / 2;
  lbox(B, W, u0, u1, y0, y1, -0.03, 0, pick(R, ['#2a2420', '#c9a227', '#f2efe8', '#3a3a3a']));
  if (R() < 0.5) {   // mare: cielo, mare, una vela
    lbox(B, W, u0 + 0.05, u1 - 0.05, y0 + (y1 - y0) * 0.45, y1 - 0.05, -0.034, -0.03, '#9cc4dc'); lbox(B, W, u0 + 0.05, u1 - 0.05, y0 + 0.05, y0 + (y1 - y0) * 0.45, -0.034, -0.03, '#2f6f9a');
    const um = u0 + (u1 - u0) * (0.3 + R() * 0.4); lbox(B, W, um - 0.03, um + 0.03, y0 + (y1 - y0) * 0.45, y0 + (y1 - y0) * 0.72, -0.036, -0.034, '#f6f4ee');
  } else {
    const C = ['#c0504d', '#d9a441', '#4f6d8f', '#e6d8b8', '#3e6b4a', '#2a2a2c'];
    lbox(B, W, u0 + 0.05, u1 - 0.05, y0 + 0.05, y1 - 0.05, -0.034, -0.03, pick(R, ['#efe9dd', '#e2d3b8']));
    for (let i = 0; i < 3; i++) { const a = u0 + 0.08 + R() * (w - 0.4), b = y0 + 0.08 + R() * (h - 0.35); lbox(B, W, a, a + 0.12 + R() * 0.2, b, b + 0.1 + R() * 0.15, -0.037, -0.034, pick(R, C)); }
  }
}
// porta di legno chiusa (bagno, ripostiglio) sulla parete W, centrata in u
function plainDoor(room, W, u, c, jamb) {
  const { B } = room, u0 = u - 0.42, u1 = u + 0.42;
  lbox(B, W, u0 - 0.07, u1 + 0.07, 0, 2.17, -0.025, 0, jamb, '-y'); lbox(B, W, u0, u1, 0, 2.1, -0.035, -0.02, c, '-y');
  for (const y of [0.25, 1.15]) lbox(B, W, u0 + 0.1, u1 - 0.1, y, y + 0.75, -0.04, -0.035, shade(c, 1.07));
  lbox(B, W, u1 - 0.12, u1 - 0.06, 1.0, 1.03, -0.09, -0.035, '#c9b27a');
}

// ---- costruttore (ROOMS.casa): def.own la dice tua (main.js lo tiene aggiornato)
export function buildCasa(def, R) {
  const sz = def.sz in DIM ? def.sz : 'bilo', [w, d, h] = DIM[sz], hw = w / 2, mir = R() < 0.5 ? -1 : 1;
  const room = new Room({ w, d, h, door: DOORW }), { B } = room; room.O = new Geo();
  const WALL = pick(R, ['#f1ece2', '#ece4d4', '#e8eef0', '#f3e9dc', '#e6ebe0', '#f4efe6']), JAMB = shade(WALL, 0.9), SK = pick(R, ['#8a6a4a', '#f2efe8', '#6b5a48']);
  const WOOD = pick(R, ['#7a5236', '#a07850', '#5b3e2a', '#c9b28c']), FRAMEW = pick(R, ['#f4f2ec', '#f4f2ec', '#6b4a30']), SHUT = pick(R, ['#3f6b48', '#3f6b48', '#4d6f3c', '#6b4a30']);
  const COVER = pick(R, ['#c0504d', '#4f6d8f', '#e6d8b8', '#6b8e6b', '#d9a441', '#8a6fa0']), SOFA = pick(R, ['#7a8a99', '#a0522d', '#5a6b4a', '#c9b79c', '#3e4a5c', '#8c3b3b']);
  const KIT = pick(R, ['#f2efe8', '#8fa6a0', '#d9cbb0', '#4a5a6a', '#b54a3a']), TOP = pick(R, ['#3a3a3c', '#e9e4da', '#8a6a4a']), TILE = pick(R, ['#e8eef0', '#d9e6e0', '#f2e6c9', '#c9d8e6']);
  const DOORC = pick(R, ['#6b4a30', '#4a3424', '#8a6a4a']), PANEL = '#5a3c26';
  if (R() < 0.55) room.floor('planks', pick(R, ['#a8794f', '#b98b5e', '#8f6440']), pick(R, ['#a07048', '#b08254', '#94683f']), R);
  else room.floor('tiles', pick(R, ['#d9cfc0', '#cfc3ae', '#e3dccf']), pick(R, ['#b9a58a', '#8c6e5a', '#d9cfc0', '#9a5a4a']), R, 0.3);
  room.ceiling('#f6f3ee');
  const zero = { ax: 'z', c: 0, s: -1 }, far = { ax: 'z', c: d, s: 1 }, left = { ax: 'x', c: -hw, s: -1 }, right = { ax: 'x', c: hw, s: 1 };
  const terrace = sz === 'attico';
  // planimetria: porta, finestre (fondo, lato destro), tramezzo della camera (x = xp, con l'apertura da z0 a z1)
  const P = sz === 'mono' ? { door: -2.3, wins: [[-1.9, -0.8, 0.9, 2.35], [0.6, 1.7, 0.9, 2.35]], side: [], xp: null }
    : sz === 'bilo' ? { door: 0.0, wins: [[-3.3, -2.2, 0.9, 2.4], [-0.2, 0.9, 0.9, 2.4], [2.0, 3.3, 0.05, 2.45]], side: [], xp: -1.0, gap: [1.0, 1.95] }
    : { door: 0.2, wins: [[-4.6, -3.2, 0.05, 2.5], [-0.6, 0.8, 0.05, 2.5], [1.8, 3.2, 0.05, 2.5], [4.0, 5.4, 0.05, 2.5]], side: [[4.2, 5.3, 0.9, 2.4], [6.3, 7.4, 0.9, 2.4]], xp: -1.6, gap: [1.2, 2.2] };
  const dh = [{ a0: P.door - DOORW / 2, a1: P.door + DOORW / 2, y0: 0, y1: DOORH }], fh = P.wins.map(([a0, a1, y0, y1]) => ({ a0, a1, y0, y1 })), rh = P.side.map(([a0, a1, y0, y1]) => ({ a0, a1, y0, y1 }));
  wallRun(B, zero, -hw, hw, h, dh, WALL, JAMB); wallRun(B, far, -hw, hw, h, fh, WALL, JAMB); wallRun(B, left, 0, d, h, [], WALL, JAMB); wallRun(B, right, 0, d, h, rh, WALL, JAMB);
  skirt(B, zero, -hw, hw, dh, SK); skirt(B, far, -hw, hw, fh, SK); skirt(B, left, 0, d, [], SK); skirt(B, right, 0, d, rh, SK);
  for (const q of fh) windowIn(room, far, q, { frame: FRAMEW, shut: SHUT, terrace });
  for (const q of rh) windowIn(room, right, q, { frame: FRAMEW, shut: SHUT });
  // la porta di casa (blindata, legno) chiusa nel suo vano, con lo spioncino; zerbino
  { const u0 = P.door - DOORW / 2, u1 = P.door + DOORW / 2, v = WT * 0.5;
    lbox(B, zero, u0, u1, 0, DOORH, v, v + 0.06, DOORC); for (const y of [0.2, 1.15]) lbox(B, zero, u0 + 0.12, u1 - 0.12, y, y + 0.8, v - 0.01, v, shade(DOORC, 1.08));
    lbox(B, zero, u1 - 0.16, u1 - 0.1, 0.98, 1.02, v - 0.07, v, '#c9b27a'); lbox(B, zero, u1 - 0.18, u1 - 0.08, 0.9, 1.1, v - 0.012, v, '#b49a62');
    lbox(B, zero, P.door - 0.012, P.door + 0.012, 1.5, 1.524, v - 0.012, v, '#c9b27a');
    lbox(B, zero, u0 - 0.08, u1 + 0.08, 0, DOORH + 0.08, -0.02, 0, JAMB, '-y');
    B.box(P.door - 0.4, P.door + 0.4, 0, 0.012, 0.08, 0.6, '#6b4a30', '-y'); }
  // terrazzo dell'attico: pavimento di cotto, ringhiera, vasi (non ci si esce: è oltre il muro)
  if (terrace) {
    const T = 2.4, v0 = WT, B = room.O;
    for (let u = -hw - 2; u < hw + 2; u += 0.4) for (let v = v0; v < v0 + T; v += 0.4) B.quad([WP(far, u + 0.01, 0, v + 0.01), WP(far, u + 0.39, 0, v + 0.01), WP(far, u + 0.39, 0, v + 0.39), WP(far, u + 0.01, 0, v + 0.39)], [0, 1, 0], shade('#b5653f', 0.94 + R() * 0.1));
    const RL = '#e9e4da'; lbox(B, far, -hw - 2, hw + 2, 0, 0.12, v0 + T, v0 + T + 0.25, RL); lbox(B, far, -hw - 2, hw + 2, 0.95, 1.02, v0 + T, v0 + T + 0.25, RL);
    for (let u = -hw - 1.9; u < hw + 2; u += 0.32) B.cyl(...WP(far, u, 0.535, v0 + T + 0.12), 0.045, 0.83, RL, false, 8);
    for (const u of [-hw + 0.8, hw - 0.9, 0.2 * mir]) { const [x, , z] = WP(far, u, 0, v0 + T - 0.4); B.cyl(x, 0.25, z, 0.25, 0.5, '#a0522d', false, 12); for (let i = 0; i < 6; i++) { const a = i * 1.1; B.box(x + Math.sin(a) * 0.1 - 0.13, x + Math.sin(a) * 0.1 + 0.13, 0.5 + (i % 3) * 0.15, 0.78 + (i % 3) * 0.15, z + Math.cos(a) * 0.1 - 0.13, z + Math.cos(a) * 0.1 + 0.13, ['#2f6b34', '#3c7d3c', '#285c2c'][i % 3]); } }
  }
  // tramezzo della camera da letto, con l'apertura senza porta (stipiti e architrave)
  if (P.xp !== null) {
    const x = P.xp, t = 0.06, [g0, g1] = P.gap, top = 2.15;
    B.box(x - t, x + t, 0, h, 0, g0, WALL, '-y+y'); B.box(x - t, x + t, 0, h, g1, d, WALL, '-y+y'); B.box(x - t, x + t, top, h, g0, g1, WALL, '+y');
    for (const z of [g0, g1]) B.box(x - t - 0.03, x + t + 0.03, 0, top + 0.06, z - (z === g0 ? 0.07 : 0), z + (z === g1 ? 0.07 : 0), JAMB, '-y');
    B.box(x - t - 0.03, x + t + 0.03, top, top + 0.06, g0, g1, JAMB);
    for (const s of [-1, 1]) { B.box(x + s * t - (s > 0 ? 0 : 0.014), x + s * t + (s > 0 ? 0.014 : 0), 0, 0.08, 0, g0, SK, '-y'); B.box(x + s * t - (s > 0 ? 0 : 0.014), x + s * t + (s > 0 ? 0.014 : 0), 0, 0.08, g1, d, SK, '-y'); }
    room.solid(x - t, 0, x + t, g0, h); room.solid(x - t, g1, x + t, d, h);
  }
  const NPCS = []; let buy, clerk;
  // arredo per taglia
  if (sz === 'mono') {
    plainDoor(room, left, 1.45, PANEL, JAMB);
    wardrobe(room, frame(-0.7, 0.3, 0, 1), 1.6, { c: WOOD });
    kitchen(room, frame(hw - 0.3, 1.55, -1, 0), 2.4, { c: KIT, top: TOP, tile: TILE }); fridge(room, frame(hw - 0.32, 3.1, -1, 0));
    table(room, 1.3, 4.0, { square: true, s: 0.4, c: WOOD }); chair(room, 0.68, 4.0, PI / 2, { c: WOOD }); chair(room, 1.92, 4.0, -PI / 2, { c: WOOD });
    bed(room, frame(-hw + 1.06, 3.75, 1, 0), 1.4, 2.0, { wood: WOOD, cover: COVER, night: [-1] });
    tvUnit(room, frame(-0.1, d - 0.2, 0, -1), 1.3, WOOD);
    rug(room, -2.0, 2.6, -0.3, 4.9, pick(R, ['#8a3b2e', '#2f4f6b', '#c9b79c']), '#e6dfcf');
    plant(room, hw - 0.4, d - 0.4, { s: 0.9 });
    picture(room, left, 3.75, 1.6, 0.9, 0.6, R); picture(room, right, 4.6, 1.65, 0.6, 0.8, R);
    room.lamp(1.3, 4.0, 'pendant', [1, 0.84, 0.6], { shade: pick(R, ['#2f4a3a', '#c9a227', '#f2efe8']) }); room.lamp(-1.6, 3.6, 'globe', [1, 0.86, 0.64]); room.lamp(-0.6, 1.5, 'globe', [1, 0.86, 0.64]);
    buy = [-0.8, 3.75]; clerk = [-1.8, 3.75];
    if (!def.own) { NPCS.push([0.3, 2.65, PI]); buy = [0.3, 1.8]; clerk = [0.3, 2.65]; }
  } else if (sz === 'bilo') {
    const xp = P.xp;
    plainDoor(room, zero, -3.5, PANEL, JAMB);
    bed(room, frame(-hw + 1.085, 4.75, 1, 0), 1.6, 2.05, { wood: WOOD, cover: COVER });
    wardrobe(room, frame(xp - 0.36, 2.85, -1, 0), 1.6, { c: WOOD });
    picture(room, left, 4.75, 1.7, 1.0, 0.65, R); plant(room, xp - 0.45, d - 0.45, { s: 0.85 });
    rug(room, -3.0, 3.4, -1.6, 6.1, pick(R, ['#8a3b2e', '#2f4f6b', '#c9b79c']), '#e6dfcf');
    kitchen(room, frame(hw - 0.3, 1.6, -1, 0), 2.6, { c: KIT, top: TOP, tile: TILE }); fridge(room, frame(hw - 0.32, 3.25, -1, 0));
    table(room, 2.3, 3.4, { square: true, s: 0.42, c: WOOD });
    chair(room, 1.63, 3.4, PI / 2, { c: WOOD }); chair(room, 2.97, 3.4, -PI / 2, { c: WOOD }); chair(room, 2.3, 4.07, PI, { c: WOOD });
    sofa(room, frame(xp + 0.51, 5.45, 1, 0), 2.0, SOFA);
    B.box(0.55, 1.25, 0, 0.42, 5.1, 5.8, WOOD); room.solid(0.55, 5.1, 1.25, 5.8, 0.42);   // tavolino
    tvUnit(room, frame(hw - 0.2, 5.45, -1, 0), 1.5, WOOD);
    rug(room, -0.3, 4.5, 2.6, 6.4, pick(R, ['#8a3b2e', '#2f4f6b', '#c9b79c', '#5a6b4a']), '#e6dfcf');
    plant(room, hw - 0.4, d - 0.4); picture(room, zero, 2.4, 1.65, 1.1, 0.7, R); picture(room, { ax: 'x', c: xp + 0.06, s: -1 }, 5.45, 1.6, 1.2, 0.7, R);
    room.lamp(2.3, 3.4, 'pendant', [1, 0.84, 0.6], { shade: pick(R, ['#2f4a3a', '#c9a227', '#f2efe8']) }); room.lamp(1.4, 5.4, 'globe', [1, 0.86, 0.64]); room.lamp(1.2, 1.3, 'globe', [1, 0.86, 0.64]); room.lamp(-2.7, 4.2, 'globe', [1, 0.86, 0.64]);
    buy = [-1.75, 4.75]; clerk = [-2.8, 4.75];
    if (!def.own) { NPCS.push([1.2, 1.95, PI]); buy = [1.2, 1.1]; clerk = [1.2, 1.95]; }
  } else {
    const xp = P.xp;
    plainDoor(room, zero, -4.8, PANEL, JAMB);
    bed(room, frame(-hw + 1.11, 5.3, 1, 0), 1.8, 2.1, { wood: WOOD, cover: COVER });
    wardrobe(room, frame(xp - 0.36, 3.4, -1, 0), 2.0, { c: WOOD });
    sofa(room, frame(-2.6, d - 1.3, -1, 0), 0.95, SOFA);   // poltrona alla finestra
    picture(room, left, 5.3, 1.75, 1.2, 0.75, R); plant(room, -hw + 0.4, d - 0.4);
    rug(room, -3.9, 3.8, -2.0, 6.8, pick(R, ['#8a3b2e', '#2f4f6b', '#c9b79c']), '#e6dfcf');
    kitchen(room, frame(hw - 0.3, 1.7, -1, 0), 2.8, { c: KIT, top: TOP, tile: TILE }); fridge(room, frame(hw - 0.32, 3.45, -1, 0));
    table(room, 3.3, 2.6, { square: true, s: 0.45, c: WOOD });
    chair(room, 2.6, 2.6, PI / 2, { c: WOOD }); chair(room, 4.0, 2.6, -PI / 2, { c: WOOD }); chair(room, 3.3, 3.3, PI, { c: WOOD }); chair(room, 3.3, 1.9, 0, { c: WOOD });
    tvUnit(room, frame(xp + 0.26, 5.6, 1, 0), 1.6, WOOD);
    sofa(room, frame(2.2, 5.6, -1, 0), 2.6, SOFA); sofa(room, frame(0.6, 7.3, 0, -1), 0.95, SOFA);
    B.box(0.0, 1.1, 0, 0.4, 5.1, 6.1, WOOD); room.solid(0.0, 5.1, 1.1, 6.1, 0.4);
    rug(room, -0.6, 4.3, 2.9, 6.9, pick(R, ['#8a3b2e', '#2f4f6b', '#c9b79c', '#5a6b4a']), '#e6dfcf');
    shelves(room, frame(2.3, 0.2, 0, 1), 1.6, WOOD, R);
    plant(room, hw - 0.45, d - 0.45); plant(room, xp + 0.45, d - 0.45, { s: 0.8 }); picture(room, { ax: 'x', c: xp + 0.06, s: -1 }, 7.3, 1.65, 0.8, 1.0, R);
    room.lamp(3.3, 2.6, 'pendant', [1, 0.84, 0.6], { shade: pick(R, ['#2f4a3a', '#c9a227', '#f2efe8']) }); room.lamp(1.0, 5.6, 'pendant', [1, 0.86, 0.64], { shade: '#f2efe8' });
    room.lamp(0.9, 1.6, 'globe', [1, 0.86, 0.64]); room.lamp(-3.7, 4.6, 'globe', [1, 0.86, 0.64]); room.lamp(4.2, 6.8, 'globe', [1, 0.86, 0.64]);
    buy = [-3.05, 5.3]; clerk = [-4.1, 5.3];
    if (!def.own) { NPCS.push([1.6, 2.25, PI]); buy = [1.6, 1.4]; clerk = [1.6, 2.25]; }
  }
  // specchiato: la geometria si gira col gruppo; ingombri, luci, punti e persone a mano
  room.group.scale.x = mir;
  for (const c of room.coll) {
    if (c.seg) { const s = c.seg; c.seg = [s[0] * mir, s[1], s[2] * mir, s[3]]; }
    if (c.r) { for (let i = 0; i < c.r.length; i += 2) c.r[i] *= mir; if (mir < 0) { const r = c.r, q = []; for (let i = r.length - 2; i >= 0; i -= 2) q.push(r[i], r[i + 1]); c.r = q; } }
    if (c.box) { const [x0, z0, x1, z1] = c.box; c.box = mir > 0 ? c.box : [-x1, z0, -x0, z1]; }
    if (c.c) c.c[0] *= mir;
  }
  for (const l of room.lamps) l.x *= mir;
  for (const [x, z, a] of NPCS) {
    const p = new Person({ kind: 'agente', staff: true, R, x: x * mir, z, a: a * mir, turn: 1.4, colors: { shirt: '#f2f0ea', pants: '#2a2e38', shoe: '#1d1d1f', hair: pick(R, ['#3a2a20', '#1d1d1f', '#6b4a30', '#9a9a9a']), skin: pick(R, ['#e0b48f', '#c99a74', '#f0c8a4']) }, extra: [vest('#2a2e38'), sleeves('#2a2e38')] });
    room.npc.push(p);
  }
  // fuori dai muri (persiane, ringhiere, terrazzo): materiale suo, più scuro col calare del giorno
  const outMat = new THREE.MeshLambertMaterial({ vertexColors: true }), om = room.O.mesh(outMat); room.group.add(om); room.own.push(outMat);
  const outLight = () => outMat.color.setScalar(0.16 + 0.84 * DN.level); outLight();
  return room.finish({
    update: outLight,
    door: { x: P.door * mir, z: 0, w: DOORW }, counter: { buy: [buy[0] * mir, buy[1]], clerk: [clerk[0] * mir, clerk[1]] },
    windows: true, amb: 0.95,
  });
}

// ---- menu (MENUS.casa): non tua, compra; tua, dormi, salva, vendi. C.home: { own(d), buy(d), sell(d), sleep(d), save() } (main.js)
export function homeMenu(C, d) {
  const H = C.home, own = () => H.own(d);
  return {
    title: own() ? (d.free ? 'Il tuo rifugio' : 'Casa tua') : SIZEN[d.sz] + ' in vendita',
    tip: ['casa', 'Le case si comprano dall\'agente; nella tua il cerchio è accanto al letto: dormendo passa il tempo e la partita si salva. Davanti al portone c\'è il tuo posto auto.', 10],
    caption: () => `${SIZEN[d.sz]} · ${d.fo} piano · ${d.st}` + (d.sea ? ' · vista mare' : '') + (d.cen ? ' · in centro' : ''),
    hint: () => '↑↓ scegli · Invio conferma · Esc esci',
    items() {
      if (!own()) {
        const short = C.G.money < d.p;
        return [{ id: 'buy', t: 'Compra la casa', p: d.p, sub: short ? 'Non hai abbastanza soldi' : 'Rogito subito, chiavi in mano: è tua', off: short }, { id: 'exit', t: 'Esci', p: 0, sub: 'Torna sul pianerottolo' }];
      }
      const L = [{ id: 'sleep', t: 'Dormi', p: 0, sub: DNsleepSub(C) }, { id: 'save', t: 'Salva la partita', p: 0, sub: 'Senza dormire' }];
      if (!d.free) L.push({ id: 'sell', t: 'Vendi la casa', p: sellPrice(d), plus: true, sub: 'L\'agenzia la ricompra subito' });
      L.push({ id: 'exit', t: 'Esci', p: 0, sub: 'Torna in strada' });
      return L;
    },
    pick(it, M) {
      if (it.id === 'buy') { if (C.G.money < d.p) return; H.buy(d); M.sel = 0; C.talk(1.6); return; }
      if (it.id === 'save') { H.save(); return; }
      if (it.id === 'sell') { H.sell(d); M.hide(); return; }
      if (it.id === 'sleep') { M.hide(); H.sleep(d); }
    },
  };
}
// fino a quando si dorme (lo stesso calcolo di main.js wakeHour)
export function wakeHour(h) { return h >= 19 || h < 5 ? 8 : (h + 6) % 24; }
function DNsleepSub(C) { const h = C.hour(), w = wakeHour(h); return `Fino alle ${String(Math.floor(w)).padStart(2, '0')}:00 · salute piena e partita salvata`; }
