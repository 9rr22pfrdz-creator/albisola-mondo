// Modelli low-poly costruiti in codice: alberi, arredo urbano, auto parcheggiate, ombrelloni, auto del giocatore.
import * as THREE from 'three';

const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
// unisce geometrie colorandole (vertex color); ognuna: [geometry, hex]
export function merge(list) {
  const P = [], N = [], C = [];
  for (const [g0, hex] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array, n = g.attributes.normal.array; const c = lin(hex);
    for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) C.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeBoundingSphere(); return g;
}
const T = (g, x, y, z) => g.translate(x, y, z);
const blob = (r, x, y, z, sx = 1, sy = 1, sz = 1, det = 1) => { const g = new THREE.IcosahedronGeometry(r, det); g.scale(sx, sy, sz); return T(g, x, y, z); };
const cyl = (r0, r1, h, x, y, z, seg = 6) => T(new THREE.CylinderGeometry(r0, r1, h, seg), x, y + h / 2, z);
const bx = (w, h, d, x, y, z) => T(new THREE.BoxGeometry(w, h, d), x, y, z);

export function treeGeos() {
  const trunk = '#6b5440', dark = '#4c3a2b';
  const G = {};
  // 0 latifoglia (platano, tiglio, quercia)
  G[0] = [{ geo: merge([[cyl(0.18, 0.26, 3.2, 0, 0, 0), trunk], [blob(2.3, 0, 4.6, 0, 1, 0.85, 1), '#5f8a3c'], [blob(1.7, 1.1, 5.4, 0.4, 1, 0.9, 1), '#6b9442'], [blob(1.6, -1.0, 5.0, -0.6), '#557f36']]), colored: true }];
  // 1 pino domestico (chioma a ombrello)
  G[1] = [{ geo: merge([[cyl(0.2, 0.3, 7.5, 0, 0, 0), '#7a5a40'], [blob(3.2, 0, 8.2, 0, 1, 0.38, 1), '#3f6431'], [blob(2.2, 1.4, 8.6, 0.6, 1, 0.4, 1), '#4a7038']]), colored: true }];
  // 2 palma
  const fr = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const g = new THREE.BoxGeometry(0.5, 0.06, 2.6); g.translate(0, 0, 1.3); g.rotateX(0.45); g.rotateY(a); g.translate(0, 6.4, 0); fr.push([g, i % 2 ? '#4f7a32' : '#5c8a3a']); }
  G[2] = [{ geo: merge([[cyl(0.22, 0.3, 6.4, 0, 0, 0, 7), '#8a7458'], ...fr, [blob(0.45, 0, 6.4, 0), '#6d5a3c']]), colored: true }];
  // 3 cipresso / cedro
  G[3] = [{ geo: merge([[cyl(0.15, 0.2, 1.2, 0, 0, 0), trunk], [T(new THREE.ConeGeometry(1.1, 8.5, 7), 0, 5.2, 0), '#2f4f2a']]), colored: true }];
  // 4 leccio (chioma scura e densa)
  G[4] = [{ geo: merge([[cyl(0.2, 0.28, 2.4, 0, 0, 0), dark], [blob(2.4, 0, 4.0, 0, 1, 0.8, 1), '#3c5a2e'], [blob(1.6, 1.0, 4.6, -0.5), '#44633a']]), colored: true }];
  // 5 arbusto
  G[5] = [{ geo: merge([[blob(0.9, 0, 0.7, 0, 1.2, 0.8, 1.1), '#55783a'], [blob(0.7, 0.6, 0.6, 0.3), '#4c6d34']]), colored: true }];
  // 6 olivo
  G[6] = [{ geo: merge([[cyl(0.16, 0.3, 1.6, 0, 0, 0), '#6d6150'], [blob(1.5, 0, 2.6, 0, 1.2, 0.7, 1.1), '#7d8a5c'], [blob(1.0, 0.8, 3.0, 0.4), '#8a9668']]), colored: true }];
  // 7 oleandro
  G[7] = [{ geo: merge([[blob(1.0, 0, 1.0, 0, 1, 0.9, 1), '#4f7438'], [blob(0.5, 0.5, 1.6, 0.3), '#e27aa2'], [blob(0.45, -0.5, 1.5, -0.2), '#f095b6']]), colored: true }];
  return G;
}

export function parkedCarGeos() {
  // 4 sagome: utilitaria, berlina, monovolume, furgoncino. Parte colorata (carrozzeria) + parte scura.
  const S = [
    { L: 3.6, W: 1.62, H: 0.75, cab: [1.9, 0.62, -0.1] },
    { L: 4.4, W: 1.78, H: 0.72, cab: [2.2, 0.6, -0.2] },
    { L: 4.2, W: 1.76, H: 0.85, cab: [2.6, 0.72, -0.25] },
    { L: 4.7, W: 1.9, H: 1.2, cab: [3.6, 0.85, -0.45] },
  ];
  return S.map(s => {
    const body = merge([[bx(s.W, s.H, s.L, 0, 0.3 + s.H / 2, 0), '#ffffff'], [bx(s.W - 0.12, s.cab[1], s.cab[0], 0, 0.3 + s.H + s.cab[1] / 2, s.cab[2]), '#ffffff']]);
    const dark = merge([
      [bx(s.W - 0.08, s.cab[1] * 0.78, s.cab[0] + 0.04, 0, 0.3 + s.H + s.cab[1] * 0.45, s.cab[2]), '#22272c'],
      [T(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 10).rotateZ(Math.PI / 2), s.W / 2 - 0.08, 0.31, s.L / 2 - 0.75), '#1a1a1a'],
      [T(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 10).rotateZ(Math.PI / 2), -s.W / 2 + 0.08, 0.31, s.L / 2 - 0.75), '#1a1a1a'],
      [T(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 10).rotateZ(Math.PI / 2), s.W / 2 - 0.08, 0.31, -s.L / 2 + 0.75), '#1a1a1a'],
      [T(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 10).rotateZ(Math.PI / 2), -s.W / 2 + 0.08, 0.31, -s.L / 2 + 0.75), '#1a1a1a'],
      [bx(0.34, 0.12, 0.04, 0.55, 0.3 + s.H * 0.7, s.L / 2 + 0.01), '#f4f0e0'], [bx(0.34, 0.12, 0.04, -0.55, 0.3 + s.H * 0.7, s.L / 2 + 0.01), '#f4f0e0'],
      [bx(0.32, 0.12, 0.04, 0.6, 0.3 + s.H * 0.75, -s.L / 2 - 0.01), '#b0201c'], [bx(0.32, 0.12, 0.04, -0.6, 0.3 + s.H * 0.75, -s.L / 2 - 0.01), '#b0201c'],
    ]);
    return [{ geo: body, colored: true }, { geo: dark, colored: false }];
  });
}

export function umbrellaGeos() {
  const top = T(new THREE.ConeGeometry(1.25, 0.45, 10, 1, true), 0, 2.2, 0);
  return [{ geo: merge([[top, '#ffffff']]), colored: true, mat: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) },
          { geo: merge([[cyl(0.03, 0.03, 2.2, 0, 0, 0, 4), '#dddddd'], [bx(0.6, 0.06, 1.7, 0.8, 0.35, 0), '#f2f2ee']]), colored: false }];
}

export function propGeos() {
  const G = [];
  const grey = '#55585c', dark = '#2c2f33';
  const sign = (face, ring = '#c8102e', pole = '#9a9da1') => [{ geo: merge([[cyl(0.035, 0.035, 2.3, 0, 0, 0, 5), pole], [T(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14).rotateX(Math.PI / 2), 0, 2.3, 0), ring], [T(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 14).rotateX(Math.PI / 2), 0, 2.3, 0), face]]), colored: false }];
  const tri = (face) => { const s = new THREE.Shape(); s.moveTo(-0.38, 0.33); s.lineTo(0.38, 0.33); s.lineTo(0, -0.33); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }); g.translate(0, 2.3, 0); return [{ geo: merge([[cyl(0.035, 0.035, 2.0, 0, 0, 0, 5), '#9a9da1'], [g, face]]), colored: false }]; };
  const sq = (face) => [{ geo: merge([[cyl(0.035, 0.035, 2.2, 0, 0, 0, 5), '#9a9da1'], [bx(0.6, 0.6, 0.04, 0, 2.3, 0), face]]), colored: false }];
  // 0 lampione con braccio
  G[0] = [{ geo: merge([[cyl(0.07, 0.1, 6.5, 0, 0, 0, 6), grey], [bx(0.06, 0.06, 1.4, 0, 6.45, 0.65), grey], [bx(0.36, 0.14, 0.6, 0, 6.38, 1.3), dark], [bx(0.3, 0.03, 0.5, 0, 6.3, 1.3), '#fff4c8']]), colored: false }];
  G[1] = [{ geo: merge([[bx(1.6, 0.06, 0.45, 0, 0.45, 0), '#7a5532'], [bx(1.6, 0.4, 0.05, 0, 0.7, -0.22), '#7a5532'], [bx(0.06, 0.45, 0.4, -0.7, 0.22, 0), dark], [bx(0.06, 0.45, 0.4, 0.7, 0.22, 0), dark]]), colored: false }];
  G[2] = [{ geo: merge([[cyl(0.22, 0.2, 0.8, 0, 0, 0, 8), '#3d5a3f']]), colored: false }];
  G[3] = [{ geo: merge([[cyl(0.035, 0.035, 2.3, 0, 0, 0, 5), '#9a9da1'], [T(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), 0, 2.3, 0), '#c8102e'], [bx(0.42, 0.1, 0.06, 0, 2.3, 0.01), '#ffffff']]), colored: false }];
  G[4] = tri('#f2f2f2');
  G[5] = sq('#2257a8');
  G[6] = sign('#c8102e', '#c8102e');
  G[7] = sq('#2257a8');
  G[8] = sq('#2257a8');
  G[9] = sign('#2257a8');
  G[10] = [{ geo: merge([[cyl(0.08, 0.08, 0.9, 0, 0, 0, 6), '#6b6e72']]), colored: false }];
  G[11] = [{ geo: merge([[bx(3.0, 0.08, 1.4, 0, 2.5, 0), '#5d7f9c'], [bx(0.08, 2.5, 0.08, -1.4, 1.25, -0.6), grey], [bx(0.08, 2.5, 0.08, 1.4, 1.25, -0.6), grey], [bx(3.0, 1.8, 0.04, 0, 1.4, -0.65), '#a9c3d4'], [bx(2.0, 0.08, 0.4, 0, 0.5, -0.4), '#7a5532']]), colored: false }];
  G[12] = [{ geo: merge([[cyl(0.06, 0.06, 3.2, 0, 0, 0, 6), dark], [bx(0.3, 0.9, 0.25, 0, 3.4, 0), dark], [blob(0.08, 0, 3.7, 0.14, 1, 1, 0.4, 0), '#ff3b30'], [blob(0.08, 0, 3.42, 0.14, 1, 1, 0.4, 0), '#ffcc00'], [blob(0.08, 0, 3.14, 0.14, 1, 1, 0.4, 0), '#34c759']]), colored: false }];
  G[13] = [{ geo: merge([[bx(4, 1.1, 0.8, 0, 0.55, 0), '#4d7135']]), colored: false }];
  G[14] = [{ geo: merge([[bx(4, 1.1, 0.05, 0, 0.55, 0), '#6d7a72']]), colored: false }];
  G[15] = [{ geo: merge([[bx(4, 0.05, 0.05, 0, 1.0, 0), '#3a3d40'], [bx(0.05, 1.0, 0.05, -1.9, 0.5, 0), '#3a3d40'], [bx(0.05, 1.0, 0.05, 1.9, 0.5, 0), '#3a3d40']]), colored: false }];
  G[16] = [{ geo: merge([[bx(0.05, 0.6, 1.7, 0, 0.6, 0), '#333333'], [T(new THREE.TorusGeometry(0.32, 0.04, 4, 10).rotateY(Math.PI / 2), 0, 0.35, 0.55), '#222'], [T(new THREE.TorusGeometry(0.32, 0.04, 4, 10).rotateY(Math.PI / 2), 0, 0.35, -0.55), '#222']]), colored: false }];
  G[17] = [{ geo: merge([[bx(0.5, 0.7, 1.9, 0, 0.6, 0), '#3b3f44']]), colored: false }];
  G[18] = umbrellaGeos();
  G[19] = [{ geo: merge([[bx(2, 0.5, 1, 0, 0.25, 0), '#8c7b66'], [blob(0.6, 0, 0.6, 0, 1.6, 0.5, 0.8), '#c2477a']]), colored: false }];
  G[20] = [{ geo: merge([[bx(4, 1.6, 0.35, 0, 0.8, 0), '#bfb5a2']]), colored: false }];
  G[21] = [{ geo: merge([[cyl(0.1, 0.1, 1.3, 0, 0, 0, 6), '#6b6e72'], [bx(0.25, 0.35, 0.18, 0, 1.4, 0), '#3d4a59']]), colored: false }];
  G[22] = [{ geo: merge([[bx(0.1, 2.2, 0.1, -1, 1.1, 0), '#c8102e'], [bx(0.1, 2.2, 0.1, 1, 1.1, 0), '#c8102e'], [bx(2.1, 0.1, 0.1, 0, 2.2, 0), '#2257a8'], [bx(0.5, 0.05, 1.2, 0, 0.6, 0), '#e0a020']]), colored: false }];
  G[23] = [{ geo: merge([[bx(0.4, 3.0, 0.4, -1.5, 1.5, 0), '#d8cfbf'], [bx(0.4, 3.0, 0.4, 1.5, 1.5, 0), '#d8cfbf'], [bx(3.4, 0.5, 0.4, 0, 3.2, 0), '#d8cfbf']]), colored: false }];
  G[24] = [{ geo: merge([[bx(3, 0.12, 0.12, 0, 0.9, 0), '#c8102e'], [bx(0.1, 0.9, 0.1, -1.4, 0.45, 0), '#ffffff'], [bx(0.1, 0.9, 0.1, 1.4, 0.45, 0), '#ffffff']]), colored: false }];
  G[25] = [{ geo: merge([[bx(3.2, 1.6, 0.06, 0, 0.8, 0), '#2e3236']]), colored: false }];
  G[26] = [{ geo: merge([[bx(4, 2.2, 0.08, 0, 1.6, 0), '#e8e2d0'], [bx(0.1, 0.8, 0.1, -1.8, 0.4, 0), grey], [bx(0.1, 0.8, 0.1, 1.8, 0.4, 0), grey]]), colored: false }];
  G[27] = [{ geo: merge([[bx(1.2, 1.4, 1.0, 0, 0.7, 0), '#2f6d4f'], [bx(1.2, 1.4, 1.0, 1.3, 0.7, 0), '#e0b020'], [bx(1.2, 1.4, 1.0, -1.3, 0.7, 0), '#2257a8']]), colored: false }];
  G[28] = [{ geo: merge([[cyl(1.6, 1.8, 0.6, 0, 0, 0, 14), '#c9c1b2'], [cyl(0.25, 0.3, 1.6, 0, 0, 0, 8), '#c9c1b2'], [cyl(1.45, 1.45, 0.05, 0, 0.5, 0, 14), '#4fa3c7']]), colored: false }];
  G[29] = [{ geo: merge([[cyl(0.05, 0.06, 8, 0, 0, 0, 5), '#dddddd'], [bx(0.02, 0.6, 1.0, 0, 7.5, 0.5), '#2f8f4f']]), colored: false }];
  // 30 palo alto con tre lampade (centro della rotonda di Via dei Conradi)
  { const parts = [[cyl(0.11, 0.16, 8.2, 0, 0, 0, 8), grey]];
    for (let k = 0; k < 3; k++) { const a = k * 2.094; const ax = Math.sin(a), az = Math.cos(a);
      parts.push([T(new THREE.BoxGeometry(0.07, 0.07, 0.8).rotateY(a), ax * 0.4, 8.15, az * 0.4), grey], [T(new THREE.BoxGeometry(0.5, 0.12, 0.34).rotateY(a), ax * 0.85, 8.2, az * 0.85), dark], [T(new THREE.BoxGeometry(0.42, 0.03, 0.28).rotateY(a), ax * 0.85, 8.13, az * 0.85), '#fff4c8']); }
    G[30] = [{ geo: merge(parts), colored: false }]; }
  return G;
}

// auto del giocatore: carrozzeria estrusa dal profilo laterale, ruote separate (girano e sterzano)
export function playerCar(color = '#d0262b') {
  const grp = new THREE.Group();
  const W = 1.82, L = 4.25;
  const s = new THREE.Shape();
  // profilo (z avanti, y su) – berlinetta sportiva
  const pts = [[-2.12, 0.34], [-2.15, 0.78], [-2.02, 0.98], [-1.55, 1.06], [-0.95, 1.38], [0.25, 1.40], [0.92, 1.0], [1.95, 0.86], [2.13, 0.68], [2.12, 0.34]];
  // fondo con i passaruota (da davanti verso dietro)
  const arch = (cz) => { const out = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; out.push([cz + Math.cos(a) * 0.43, 0.34 + Math.sin(a) * 0.1 + Math.sin(a) * 0.32]); } return out; };
  pts.push(...arch(1.32), ...arch(-1.3));
  s.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) s.lineTo(x, y); s.closePath();
  const ex = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
  ex.translate(0, 0, -W / 2); ex.rotateY(-Math.PI / 2);
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.12, roughness: 0.38 });
  const body = new THREE.Mesh(ex, paint); body.castShadow = true; grp.add(body);
  // vetri
  const gs = new THREE.Shape(); const gp = [[-1.45, 1.02], [-0.92, 1.33], [0.22, 1.35], [0.84, 1.0]];
  gs.moveTo(gp[0][0], gp[0][1]); for (const [x, y] of gp.slice(1)) gs.lineTo(x, y); gs.closePath();
  const glassG = new THREE.ExtrudeGeometry(gs, { depth: W + 0.15, bevelEnabled: false }); glassG.translate(0, 0, -(W + 0.15) / 2); glassG.rotateY(-Math.PI / 2);
  const glass = new THREE.Mesh(glassG, new THREE.MeshStandardMaterial({ color: '#1c2630', metalness: 0.3, roughness: 0.12 })); grp.add(glass);
  const dark = new THREE.MeshLambertMaterial({ color: '#15171a' });
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); grp.add(o); return o; };
  add(new THREE.BoxGeometry(W + 0.05, 0.16, 0.2), dark, 0, 0.42, 2.2);   // paraurti
  add(new THREE.BoxGeometry(W + 0.05, 0.16, 0.2), dark, 0, 0.42, -2.2);
  add(new THREE.BoxGeometry(1.0, 0.18, 0.05), dark, 0, 0.58, 2.2);          // griglia
  const headM = new THREE.MeshBasicMaterial({ color: '#fffbe8' });
  const tailM = new THREE.MeshBasicMaterial({ color: '#7a0d0d' });
  const revM = new THREE.MeshBasicMaterial({ color: '#555' });
  add(new THREE.BoxGeometry(0.42, 0.12, 0.05), headM, 0.62, 0.72, 2.2); add(new THREE.BoxGeometry(0.42, 0.12, 0.05), headM, -0.62, 0.72, 2.2);
  add(new THREE.BoxGeometry(0.5, 0.16, 0.05), tailM, 0.6, 0.8, -2.23); add(new THREE.BoxGeometry(0.5, 0.16, 0.05), tailM, -0.6, 0.8, -2.23);
  add(new THREE.BoxGeometry(0.18, 0.08, 0.05), revM, 0.2, 0.62, -2.23);
  add(new THREE.BoxGeometry(1.6, 0.05, 0.3), dark, 0, 1.12, -1.98);        // spoiler
  // specchietti
  add(new THREE.BoxGeometry(0.22, 0.12, 0.1), paint, 0.98, 1.02, 0.85); add(new THREE.BoxGeometry(0.22, 0.12, 0.1), paint, -0.98, 1.02, 0.85);
  // ruote
  const wheels = [];
  const tyre = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18).rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(0.21, 0.21, 0.25, 10).rotateZ(Math.PI / 2);
  const tyreM = new THREE.MeshLambertMaterial({ color: '#141414' }), rimM = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.8, roughness: 0.3 });
  const spoke = new THREE.BoxGeometry(0.26, 0.05, 0.38);
  for (const [x, z, front] of [[0.84, 1.32, 1], [-0.84, 1.32, 1], [0.84, -1.3, 0], [-0.84, -1.3, 0]]) {
    const steer = new THREE.Group(); steer.position.set(x, 0.33, z); const spin = new THREE.Group(); steer.add(spin);
    const t = new THREE.Mesh(tyre, tyreM); t.castShadow = true; spin.add(t); spin.add(new THREE.Mesh(rim, rimM));
    const sp = new THREE.Mesh(spoke, dark); sp.position.x = x > 0 ? 0.02 : -0.02; spin.add(sp);
    grp.add(steer); wheels.push({ steer, spin, front: !!front });
  }
  return { group: grp, wheels, lights: { tail: tailM, rev: revM, head: headM }, paint };
}
