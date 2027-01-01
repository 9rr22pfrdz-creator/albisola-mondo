// Armerie (gt44, da gt46 dentro uno stacco): la stanza (bancone con la vetrina e il panno rosso, rastrelliera di armi sulla
// boiserie di fondo, scaffali delle munizioni, manichino col giubbotto, bersagli di carta, vetrine con le grate, luci calde)
// e l'armiere col gilet verde dietro il bancone. Una per negozio di data/negozi.json (c = 'armi'), con le varianti dal seme
// del negozio: misure, colori, pavimento, lato degli scaffali, isola delle pistole, trofeo. Il menu è in js/menus.js.
import * as THREE from 'three';
import { armMesh } from './weapons.js?v=gt102';
import { Room, Person, vest, board, chair, plant, pick, span, shade } from './rooms.js?v=gt102';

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

const PAL = [   // zoccolo, muro, legno, pavimento
  { band: '#2f4636', wall: '#d6cbb3', wood: '#4a3322', floor: ['planks', '#5f4530', '#6a4e35'] },
  { band: '#3b2c22', wall: '#d9cfb9', wood: '#5a3d26', floor: ['tiles', '#3a3d40', '#4a4d50'] },
  { band: '#283a4a', wall: '#cfc8b8', wood: '#3a2818', floor: ['terrazzo', '#8a8478', '#8a8478'] },
  { band: '#4a3f2a', wall: '#e0d6c0', wood: '#4f3423', floor: ['planks', '#6b4e33', '#77583a'] },
];
const BOX = ['#b8312a', '#2f5fae', '#c9a227', '#3d6b3a', '#d9d2c0', '#5a2a1a', '#1f1f22'];
const RACK = [['shotgun', 'smg', 'shotgun'], ['smg', 'rocket'], ['shotgun', 'smg', 'shotgun', 'smg'], ['bat', 'bat', 'bat']];

export function buildArmi(def, R) {
  const w = Math.round(span(R, 8.2, 10) * 4) / 4, d = Math.round(span(R, 7.6, 9) * 4) / 4, h = Math.round(span(R, 3.4, 3.8) * 20) / 20, hw = w / 2;
  const mir = R() < 0.5 ? -1 : 1, P = pick(R, PAL), room = new Room({ w, d, h, door: def.w || 1.3 }), { B } = room, dw = room.dw;
  const X = (x) => x * mir;   // lato "scaffali" a sinistra (mir = 1) o a destra
  const bx = (x0, x1, ...r) => B.box(Math.min(x0, x1), Math.max(x0, x1), ...r);   // specchiando, gli estremi si scambiano
  room.floor(P.floor[0], P.floor[1], P.floor[2], R, 0.6);
  const wy0 = 0.75, wy1 = Math.min(2.45, h - 0.6);
  room.window(-hw + 0.55, -dw - 0.55, wy0, wy1, true); room.window(dw + 0.55, hw - 0.55, wy0, wy1, true);
  room.walls(P.wall, P.band, 1.0, { rail: shade(P.wood, 0.8) }); room.ceiling('#e6e1d6'); room.outside(R);
  // bancone di traverso per tutta la stanza: zoccolo nero, legno scuro, piano a vetri col panno rosso, la cassa
  const cz0 = d - 2.45, cz1 = cz0 + 0.65, W0 = P.wood;
  bx(-hw, hw, 0, 0.1, cz0 + 0.04, cz1, '#1e1e1e', '-y');
  bx(-hw, hw, 0.1, 0.9, cz0, cz1, W0, '-y');
  for (let x = -hw + 0.9; x < hw - 0.5; x += 1.2) bx(x - 0.012, x + 0.012, 0.16, 0.84, cz0 - 0.012, cz0, shade(W0, 0.7), '-y');   // specchiature
  bx(-hw, hw, 0.9, 0.93, cz0 - 0.02, cz1 + 0.02, shade(W0, 0.6), '-y');
  bx(-hw + 0.1, hw - 0.1, 0.93, 0.935, cz0 + 0.04, cz1 - 0.04, '#7a1f1f');
  room.glass(0, 1.09, (cz0 + cz1) / 2, w - 0.12, cz1 - cz0 - 0.02, true); room.glass(0, 1.01, cz0 + 0.01, w - 0.12, 0.16);   // piano e fronte a vetri
  bx(-hw + 0.06, hw - 0.06, 1.08, 1.095, cz0 + 0.01, cz0 + 0.03, '#9aa0a6'); bx(-hw + 0.06, hw - 0.06, 1.08, 1.095, cz1 - 0.03, cz1 - 0.01, '#9aa0a6');
  for (const x of [-hw + 0.06, hw - 0.06]) bx(x - 0.015, x + 0.015, 0.93, 1.095, cz0 + 0.01, cz1 - 0.01, '#9aa0a6');
  const tx = X(hw - 0.62);
  bx(tx - 0.2, tx + 0.2, 1.095, 1.3, cz0 + 0.12, cz0 + 0.45, '#2a2a2e', '-y');   // registratore di cassa
  bx(tx - 0.16, tx + 0.16, 1.3, 1.36, cz0 + 0.3, cz0 + 0.42, '#3d5a48', '-y');
  room.solid(-hw, cz0, hw, d);
  for (const [k, x] of [-hw + 0.5, -hw + 0.95, -1.1, -0.6, 0.35, 0.8, hw - 1.4].entries()) {   // nella vetrina: pistole e qualche bomba a mano
    const m = armMesh(k === 3 ? 'grenade' : 'pistol'); m.rotation.set(0, k * 0.5 + 0.3, Math.PI / 2); m.position.set(X(x), 0.955, (cz0 + cz1) / 2); room.group.add(m);
  }
  // parete di fondo: boiserie di legno, rastrelliera (le armi del gioco appese di traverso), mazze in basso, l'insegna sopra
  const py1 = Math.min(2.75, h - 0.55);
  B.quad([[-hw, 0.95, d - 0.012], [hw, 0.95, d - 0.012], [hw, py1, d - 0.012], [-hw, py1, d - 0.012]], [0, 0, -1], shade(W0, 1.3));
  for (let x = -hw + 1.5; x < hw - 0.5; x += 1.5) bx(x - 0.02, x + 0.02, 0.95, py1, d - 0.03, d - 0.012, shade(W0, 0.9), '-y+z');
  bx(-hw, hw, py1, py1 + 0.06, d - 0.08, d, shade(W0, 0.8), '-y'); bx(-hw, hw, 0.92, 0.95, d - 0.08, d, shade(W0, 0.8));
  const rows = [1.22, 1.6, 1.98, 2.36].filter((y) => y < py1 - 0.18);
  rows.forEach((y, r) => {
    const list = RACK[(r + (mir < 0 ? 1 : 0)) % RACK.length], n = list.length, sp = Math.min(2 * hw - 0.8, n * 1.15);
    list.forEach((k, i) => {
      const x = -sp / 2 + sp * (i + 0.5) / n, m = armMesh(k); m.rotation.y = Math.PI / 2; m.position.set(x - 0.3, y, d - 0.1);
      if (k === 'bat') { m.rotation.z = -0.25; m.position.x = x - 0.35; }
      room.group.add(m);
      for (const px of [x - 0.28, x + 0.18]) bx(px - 0.015, px + 0.015, y - 0.06, y - 0.03, d - 0.16, d - 0.012, '#b8a27a');
    });
  });
  board(room, def.n || 'Armeria', 0, Math.min(py1 + 0.38, h - 0.28), d - 0.03, Math.min(w - 1.4, 4.4), 0.46, [0, 0, -1], { bg: shade(W0, 0.7), fg: '#e9d9a6', frame: '#b8a27a' });
  // scaffali delle munizioni lungo il fianco: assi e scatole colorate
  const sz0 = 1.0, sz1 = cz0 - 0.4, sx = -hw, sd = 0.42;
  if (sz1 - sz0 > 0.8) {
    for (const [k, y] of [0.15, 0.6, 1.05, 1.5, 1.95].entries()) {
      bx(X(sx), X(sx + sd), y, y + 0.03, sz0, sz1, '#7a5a3c', '');
      if (k) for (let i = 0, z = sz0 + 0.05; z + 0.16 < sz1; i++, z += 0.19) { const bh = 0.1 + ((i * 7 + k * 3) % 4) * 0.025; bx(X(sx + 0.06), X(sx + 0.34), y + 0.03, y + 0.03 + bh, z, z + 0.15, BOX[(i * 5 + k * 3 + Math.floor(R() * 3)) % BOX.length], '-y'); }
    }
    for (const z of [sz0, sz1]) bx(X(sx + 0.01), X(sx + sd), 0, 2.1, z - 0.02, z + 0.02, '#5a4028');
    bx(X(sx), X(sx + 0.02), 0, 2.1, sz0, sz1, '#5a4028');
    room.solid(Math.min(X(sx), X(sx + sd)), sz0 - 0.02, Math.max(X(sx), X(sx + sd)), sz1 + 0.02, 2.1);
    board(room, 'MUNIZIONI', X(-hw + 0.012), 2.42, (sz0 + sz1) / 2, Math.min(2.2, sz1 - sz0), 0.3, [mir, 0, 0], { bg: '#1e1e1e', fg: '#e0c060', font: 'sans-serif', size: 140 });
  }
  // l'altro fianco: manichino col giubbotto, bersagli di carta, e (a volte) una testa di cervo
  const mx = X(hw - 0.5), mz = 1.45;
  bx(mx - 0.18, mx + 0.18, 0, 0.03, mz - 0.18, mz + 0.18, '#2a2a2e', '-y');
  bx(mx - 0.02, mx + 0.02, 0.03, 0.95, mz - 0.02, mz + 0.02, '#9aa0a6');
  bx(mx - 0.2, mx + 0.2, 0.95, 1.55, mz - 0.13, mz + 0.13, '#4a5530');
  bx(mx - 0.21, mx + 0.21, 1.05, 1.12, mz - 0.14, mz + 0.14, '#2b2f22'); bx(mx - 0.21, mx + 0.21, 1.3, 1.37, mz - 0.14, mz + 0.14, '#2b2f22');
  bx(mx - 0.07, mx + 0.07, 1.55, 1.62, mz - 0.05, mz + 0.05, '#c9b79a'); bx(mx - 0.09, mx + 0.09, 1.62, 1.85, mz - 0.09, mz + 0.09, '#d8c8a8');
  room.round(mx, mz, 0.3);
  const tmat = targetMat();
  for (const [k, z] of [mz + 1.0, mz + 1.75, mz + 2.5].entries()) {
    if (z + 0.35 > cz0 - 0.2) break;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.69), tmat); m.position.set(X(hw - 0.012), 1.6 + (k % 2) * 0.1, z); m.rotation.y = -Math.PI / 2 * mir; room.group.add(m);
  }
  if (R() < 0.6) {   // trofeo: scudo di legno, testa e corna
    const ty = Math.min(h - 0.7, 2.75), tz = mz + 1.4, wx = X(hw), s = -mir;
    bx(wx + s * 0.03, wx, ty - 0.25, ty + 0.25, tz - 0.18, tz + 0.18, '#4a3322');
    bx(wx + s * 0.03, wx + s * 0.33, ty - 0.12, ty + 0.06, tz - 0.08, tz + 0.08, '#6b4a2e'); bx(wx + s * 0.25, wx + s * 0.4, ty - 0.17, ty - 0.02, tz - 0.06, tz + 0.06, '#5a3d26');
    for (const sz of [-1, 1]) { bx(wx + s * 0.08, wx + s * 0.12, ty + 0.06, ty + 0.38, tz + sz * 0.06, tz + sz * 0.1, '#d8ccb0'); bx(wx + s * 0.08, wx + s * 0.12, ty + 0.3, ty + 0.34, tz + sz * 0.1, tz + sz * 0.3, '#d8ccb0'); bx(wx + s * 0.08, wx + s * 0.12, ty + 0.18, ty + 0.36, tz + sz * 0.22, tz + sz * 0.26, '#d8ccb0'); }
  }
  // in mezzo, a volte, un'isola a vetri con coltelli e pistole; vicino alla porta una sedia e una pianta
  if (w >= 8.8 && R() < 0.65) {
    const ix = X(-1.5), iz = Math.max(2.6, cz0 - 2.2);
    bx(ix - 0.6, ix + 0.6, 0, 0.85, iz - 0.32, iz + 0.32, P.wood, '-y'); bx(ix - 0.62, ix + 0.62, 0.85, 0.88, iz - 0.34, iz + 0.34, shade(P.wood, 0.6), '-y');
    bx(ix - 0.56, ix + 0.56, 0.88, 0.885, iz - 0.28, iz + 0.28, '#7a1f1f'); room.glass(ix, 1.03, iz, 1.2, 0.64, true); for (const z of [iz - 0.32, iz + 0.32]) bx(ix - 0.6, ix + 0.6, 1.02, 1.035, z - 0.01, z + 0.01, '#9aa0a6');
    for (let i = 0; i < 3; i++) { const m = armMesh(i === 1 ? 'grenade' : 'pistol'); m.rotation.set(0, 0.6 + i, Math.PI / 2); m.position.set(ix - 0.35 + i * 0.35, 0.905, iz); room.group.add(m); }
    room.solid(ix - 0.62, iz - 0.34, ix + 0.62, iz + 0.34);
  }
  chair(room, X(hw - 0.45), 0.75, -Math.PI / 2 * mir, { c: '#3a2a1e' });
  if (R() < 0.5) plant(room, X(-hw + 0.45), 0.55, { s: 0.9 });
  // luci: plafoniere calde (o paralumi verdi) sulla sala e sul bancone
  const lk = pick(R, ['panel', 'pendant', 'panel']), warm = [1.0, 0.82, 0.58];
  for (const x of [-w / 4, w / 4]) room.lamp(x, Math.max(1.6, (cz0 - 0.4) / 2), lk, warm, { shade: '#2f4a3a', I: 0.62, R: 6.5 });
  room.lamp(0, cz0 - 0.5, lk, warm, { shade: '#2f4a3a', I: 0.62, R: 6.5 });
  room.lamp(X(-1.6), cz1 + 0.9, 'tube', [1.0, 0.9, 0.75], { I: 0.5, R: 5 });
  // l'armiere: gilet verde da caccia, dietro il bancone davanti alla cassa
  const cl = new Person({ kind: 'armiere', staff: true, acts: ['wipe'], R, x: X(Math.min(1.0, hw - 1.4)), z: cz1 + 0.55, a: Math.PI, turn: 1.3,
    colors: { shirt: pick(R, ['#d9d2c0', '#6b7a5a', '#c9c3b5']), pants: '#2b2b2b', shoe: '#1d1d1f', hair: pick(R, ['#8a8a86', '#3a2a20', '#5a4a3a']), skin: pick(R, ['#d6a882', '#c99a74', '#e0b896']) },
    extra: vest('#4a5530') });
  room.npc.push(cl);
  return room.finish({ counter: { buy: [cl.x, cz0 - 0.55], clerk: [cl.x, cl.z] } });
}
