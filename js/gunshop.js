// Armerie (gt44): la stanza dentro il palazzo (porta a vetri aperta, bancone con la vetrina, rastrelliera sulla parete di fondo,
// scaffali delle munizioni, manichino col giubbotto, bersagli di carta, luci calde), il commesso dietro il bancone e
// l'inquadratura da dentro. Dove stanno lo decidono tools/armerie.mjs e js/garages.js; il menu è in main.js.
import * as THREE from 'three';
import { makeHero } from './foot.js?v=gt45';
import { WT } from './garages.js?v=gt45';
import { Geo, roomToWorld } from './workshop.js?v=gt45';
import { armMesh } from './weapons.js?v=gt45';

const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const LAMP = new THREE.MeshBasicMaterial({ color: '#fff1d2' });
let TARGET = null;   // bersaglio di carta disegnato una volta sola
function targetMat() {
  if (TARGET) return TARGET;
  const c = document.createElement('canvas'); c.width = 128; c.height = 176; const x = c.getContext('2d');
  x.fillStyle = '#efe9dc'; x.fillRect(0, 0, 128, 176);
  for (let r = 6; r >= 1; r--) { x.fillStyle = r % 2 ? '#1c1c1c' : '#efe9dc'; x.beginPath(); x.arc(64, 82, r * 9.5, 0, 7); x.fill(); }
  x.fillStyle = '#c62828'; x.beginPath(); x.arc(64, 82, 4, 0, 7); x.fill();
  x.fillStyle = '#1c1c1c'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.fillText('10', 64, 168); x.fillText('TIRO', 64, 18);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (TARGET = new THREE.MeshLambertMaterial({ map: t }));
}

// misure che servono anche fuori di qui: bancone (da cz0 a cz1), posto del cliente e del commesso
export function gunPlan(g) {
  const hw = g.RW / 2, ceil = g.yC - g.fl, top = g.yTop - g.fl, cz1 = g.RD - 1.3, cz0 = cz1 - 0.62;
  return { hw, dw: g.DW / 2, ceil, top, cz0, cz1, buy: cz0 - 0.5, clerk: [Math.min(0.5, hw - 1.0), g.RD - 0.62] };
}
// il bancone negli ingombri: dal bancone al muro di fondo non si passa
export function counterColl(g) {
  const P = gunPlan(g), r = [], v = new THREE.Vector3();
  for (const [x, z] of [[-P.hw - 0.3, P.cz0 - 0.03], [P.hw + 0.3, P.cz0 - 0.03], [P.hw + 0.3, g.RD + 0.3], [-P.hw - 0.3, g.RD + 0.3]]) { roomToWorld(g, x, 0, z, v); r.push(v.x, v.z); }
  return { r, bb: [Math.min(r[0], r[2], r[4], r[6]), Math.min(r[1], r[3], r[5], r[7]), Math.max(r[0], r[2], r[4], r[6]), Math.max(r[1], r[3], r[5], r[7])], y0: g.fl - 1, y1: g.fl + 2.4 };
}

export function gunRoom(g) {
  const P = gunPlan(g), { hw, dw, ceil, top, cz0, cz1 } = P, RD = g.RD, ramp = g.out - g.fl, low = Math.min(0, ramp) - 0.35, B = new Geo(), L = new Geo();
  const WAIN = '#2f4636', WALL = '#d6cbb3', JAMB = '#9aa0a6', WOOD = '#4a3322';
  const grp = new THREE.Group();
  // pavimento: soglia, poi listoni di legno
  const yr = (z) => (z < 0.8 ? ramp * (1 - z / 0.8) : 0) + 0.004;
  B.quad([[-dw, yr(0), 0], [dw, yr(0), 0], [dw, yr(WT), WT], [-dw, yr(WT), WT]], [0, 1, 0], '#7d7f82');
  B.quad([[-hw, yr(WT), WT], [hw, yr(WT), WT], [hw, yr(0.8), 0.8], [-hw, yr(0.8), 0.8]], [0, 1, 0], '#6a4e35');
  for (let i = 0, x = -hw; x < hw - 1e-3; i++, x += 0.22) { const x1 = Math.min(hw, x + 0.22); B.quad([[x, 0.004, 0.8], [x1, 0.004, 0.8], [x1, 0.004, RD], [x, 0.004, RD]], [0, 1, 0], i % 3 === 0 ? '#5f4530' : i % 3 === 1 ? '#6a4e35' : '#644a32'); }
  B.quad([[-0.7, 0.01, WT + 0.1], [0.7, 0.01, WT + 0.1], [0.7, 0.01, WT + 1.0], [-0.7, 0.01, WT + 1.0]], [0, 1, 0], '#2c2c2e');   // zerbino
  // muri: zoccolo verde caccia, sopra chiari; dietro il bancone una boiserie di legno per la rastrelliera
  const wall = (x0, z0, x1, z1, n, y0 = low, y1 = ceil) => {
    const band = Math.max(y0, Math.min(1.0, y1));
    if (band > y0) B.quad([[x0, y0, z0], [x1, y0, z1], [x1, band, z1], [x0, band, z0]], n, WAIN);
    if (y1 > band) B.quad([[x0, band, z0], [x1, band, z1], [x1, y1, z1], [x0, y1, z0]], n, WALL);
  };
  wall(-hw, WT, -hw, RD, [1, 0, 0]); wall(hw, WT, hw, RD, [-1, 0, 0]); wall(-hw, RD, hw, RD, [0, 0, -1]);
  wall(-hw, WT, -dw, WT, [0, 0, 1]); wall(dw, WT, hw, WT, [0, 0, 1]); wall(-dw, WT, dw, WT, [0, 0, 1], top, ceil);
  const py1 = Math.min(2.55, ceil - 0.12);
  B.quad([[-hw, 0.95, RD - 0.012], [hw, 0.95, RD - 0.012], [hw, py1, RD - 0.012], [-hw, py1, RD - 0.012]], [0, 0, -1], '#5b3f28');
  B.box(-hw, hw, py1, py1 + 0.06, RD - 0.08, RD, '#3a2818', '-y');
  B.quad([[-hw, ceil, WT], [hw, ceil, WT], [hw, ceil, RD], [-hw, ceil, RD]], [0, -1, 0], '#e6e1d6');
  // porta: spalle d'alluminio nello spessore del muro, anta a vetri aperta verso dentro contro il muro
  B.quad([[-dw, low, 0], [-dw, low, WT], [-dw, top, WT], [-dw, top, 0]], [1, 0, 0], JAMB);
  B.quad([[dw, low, 0], [dw, low, WT], [dw, top, WT], [dw, top, 0]], [-1, 0, 0], JAMB);
  B.quad([[-dw, top, 0], [dw, top, 0], [dw, top, WT], [-dw, top, WT]], [0, -1, 0], JAMB);
  const lw = Math.min(g.DW - 0.06, 1.2), lx = -dw - 0.045;
  B.box(lx - 0.02, lx + 0.02, 0.02, top - 0.04, WT + 0.02, WT + lw, '#7c8287');
  B.quad([[lx - 0.021, 0.12, WT + 0.08], [lx - 0.021, 0.12, WT + lw - 0.06], [lx - 0.021, top - 0.12, WT + lw - 0.06], [lx - 0.021, top - 0.12, WT + 0.08]], [-1, 0, 0], '#8fb2bd');
  B.quad([[lx + 0.021, 0.12, WT + 0.08], [lx + 0.021, 0.12, WT + lw - 0.06], [lx + 0.021, top - 0.12, WT + lw - 0.06], [lx + 0.021, top - 0.12, WT + 0.08]], [1, 0, 0], '#8fb2bd');
  // bancone: legno scuro, zoccolo nero, piano a vetri con dentro il panno rosso
  B.box(-hw, hw, 0, 0.1, cz0 + 0.04, cz1, '#1e1e1e', '-y');
  B.box(-hw, hw, 0.1, 0.9, cz0, cz1, WOOD, '-y');
  B.box(-hw, hw, 0.9, 0.93, cz0 - 0.02, cz1 + 0.02, '#2a1d14', '-y');
  B.box(-hw + 0.1, hw - 0.1, 0.93, 0.935, cz0 + 0.04, cz1 - 0.04, '#7a1f1f');
  B.box(-hw + 0.06, hw - 0.06, 1.08, 1.095, cz0 + 0.01, cz1 - 0.01, '#a9c4cc');
  for (const x of [-hw + 0.06, hw - 0.06]) B.box(x - 0.015, x + 0.015, 0.93, 1.095, cz0 + 0.01, cz1 - 0.01, '#9aa0a6');
  B.box(hw - 0.62, hw - 0.22, 1.095, 1.3, cz0 + 0.12, cz0 + 0.45, '#2a2a2e', '-y');   // registratore di cassa
  B.box(hw - 0.58, hw - 0.26, 1.3, 1.36, cz0 + 0.3, cz0 + 0.42, '#3d5a48', '-y');
  // scaffali delle munizioni sul fianco sinistro: assi e scatole colorate
  const sz0 = WT + 0.9, sz1 = cz0 - 0.35, BOX = ['#b8312a', '#2f5fae', '#c9a227', '#3d6b3a', '#d9d2c0', '#5a2a1a', '#1f1f22'];
  if (sz1 - sz0 > 0.8) {
    for (const [k, y] of [0.55, 1.0, 1.45, 1.9].entries()) {
      if (y > ceil - 0.4) break;
      B.box(-hw, -hw + 0.38, y, y + 0.03, sz0, sz1, '#7a5a3c', '-x');
      for (let i = 0, z = sz0 + 0.05; z + 0.16 < sz1; i++, z += 0.19) { const h = 0.1 + ((i * 7 + k * 3) % 4) * 0.025; B.box(-hw + 0.06, -hw + 0.3, y + 0.03, y + 0.03 + h, z, z + 0.15, BOX[(i * 5 + k * 3) % BOX.length], '-y-x'); }
    }
    for (const z of [sz0, sz1]) B.box(-hw + 0.01, -hw + 0.04, 0.0, Math.min(2.1, ceil - 0.3), z - 0.015, z + 0.015, '#5a4028', '-x');
  }
  // fianco destro: manichino col giubbotto e due bersagli di carta
  const mz = WT + 1.25, mx = hw - 0.42;
  B.box(mx - 0.18, mx + 0.18, 0, 0.03, mz - 0.18, mz + 0.18, '#2a2a2e', '-y');
  B.box(mx - 0.02, mx + 0.02, 0.03, 0.95, mz - 0.02, mz + 0.02, '#9aa0a6');
  B.box(mx - 0.2, mx + 0.2, 0.95, 1.55, mz - 0.13, mz + 0.13, '#4a5530');
  B.box(mx - 0.21, mx + 0.21, 1.05, 1.12, mz - 0.14, mz + 0.14, '#2b2f22'); B.box(mx - 0.21, mx + 0.21, 1.3, 1.37, mz - 0.14, mz + 0.14, '#2b2f22');
  B.box(mx - 0.07, mx + 0.07, 1.55, 1.62, mz - 0.05, mz + 0.05, '#c9b79a');
  const tmat = targetMat();
  for (const [k, z] of [mz + 0.85, mz + 1.5].entries()) {
    if (z + 0.3 > cz0 - 0.2) break;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.69), tmat); m.position.set(hw - 0.012, 1.55 + k * 0.08, z); m.rotation.y = -Math.PI / 2; grp.add(m);
  }
  // rastrelliera sulla parete di fondo: armi appese di traverso (le stesse del gioco), mazze; pistole sul bancone
  const rows = [1.25, 1.62, 1.98, 2.32].filter((y) => y < py1 - 0.15), RACK = [['shotgun', 'smg', 'shotgun'], ['smg', 'rocket'], ['shotgun', 'smg', 'shotgun'], ['bat', 'bat', 'bat']];
  rows.forEach((y, r) => {
    const list = RACK[r], n = list.length, span = Math.min(2 * hw - 0.6, n * 1.1);
    list.forEach((k, i) => {
      const x = -span / 2 + span * (i + 0.5) / n, m = armMesh(k); m.rotation.y = Math.PI / 2; m.position.set(x - 0.3, y, RD - 0.1);
      if (k === 'bat') { m.rotation.z = -0.25; m.position.x = x - 0.35; }
      grp.add(m);
      for (const px of [x - 0.28, x + 0.18]) B.box(px - 0.015, px + 0.015, y - 0.06, y - 0.03, RD - 0.16, RD - 0.012, '#b8a27a');
    });
  });
  for (const [k, x] of [-hw + 0.5, -hw + 0.9, -0.25, 0.15].entries()) {
    if (x > hw - 0.9) break;
    const m = armMesh(k === 2 ? 'grenade' : 'pistol'); m.rotation.set(0, k * 0.4 + 0.3, Math.PI / 2); m.position.set(x, 0.955, (cz0 + cz1) / 2); grp.add(m);
  }
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.matrixAutoUpdate = true; } });
  // luci: due plafoniere calde
  const LZ = [Math.max(WT + 1.0, cz0 - 1.6), cz0 + 0.1];
  for (const z of LZ) { B.box(-0.35, 0.35, ceil - 0.06, ceil, z - 0.2, z + 0.2, '#e4e0d6', '+y'); L.box(-0.3, 0.3, ceil - 0.075, ceil - 0.06, z - 0.15, z + 0.15, '#ffffff', '+y'); }
  const m = B.mesh(MAT), n = L.mesh(LAMP); m.receiveShadow = true; grp.add(m, n);
  grp.position.set(g.x, g.fl, g.z); grp.rotation.y = g.a; grp.name = 'armeria';
  g.lights = LZ.map((z) => roomToWorld(g, 0, ceil - 0.25, z));
  return grp;
}

// ---- il commesso: uno solo, nell'armeria più vicina; dietro il bancone, si gira verso il cliente
export class Clerk {
  constructor(scene) {
    this.HM = makeHero({ shirt: '#4b5a3a', pants: '#2b2b2b', shoe: '#1d1d1f', hair: '#8a8a86', skin: '#d6a882' });
    this.w = { speed: 0, ground: true, ph: 0, stun: 0, y: 0, stoop: 0, talk: false };
    this.g = null; this.yaw = 0; this.HM.group.visible = false; scene.add(this.HM.group);
  }
  update(dt, g, tx, tz, talk) {
    if (g !== this.g) {
      this.g = g; this.HM.group.visible = !!g;
      if (g) { const P = gunPlan(g); roomToWorld(g, P.clerk[0], 0, P.clerk[1], this.HM.group.position); this.yaw = g.a + Math.PI; }
    }
    if (!g) return;
    const p = this.HM.group.position; let want = g.a + Math.PI;   // di solito guarda la porta; il cliente vicino lo segue con lo sguardo
    if (tx !== undefined && Math.hypot(tx - p.x, tz - p.z) < 7) want = Math.atan2(tx - p.x, tz - p.z);
    let d = want - this.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    this.yaw += d * Math.min(1, dt * 4); this.HM.group.rotation.y = this.yaw;
    this.w.talk = !!talk; this.HM.pose(this.w, dt);
  }
}

// inquadratura da dentro: dall'angolo davanti a destra, alta; guarda il cliente mentre gira, il bancone quando compra
export function shopView(g, hx, hy, hz, menu, outPos, outLook) {
  const P = gunPlan(g);
  roomToWorld(g, P.hw - 0.3, Math.min(P.ceil - 0.22, 2.6), WT + 0.3, outPos);
  if (menu) roomToWorld(g, -0.2, 1.15, P.cz0 - 0.15, outLook);
  else outLook.set(hx, hy + 1.0, hz);
}
