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
  // cartelli con il simbolo disegnato (atlante 4x4): divieto d'accesso, attraversamento pedonale, limiti di velocità
  const SM = signAtlasMat();
  const face = (cell, sq) => { const g = sq ? new THREE.PlaneGeometry(0.6, 0.6) : new THREE.CircleGeometry(0.3, 24); const uv = g.attributes.uv, c = cell % 4, r = Math.floor(cell / 4);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (c + uv.getX(i)) / 4, 1 - (r + 1) / 4 + uv.getY(i) / 4);
    return T(g, 0, 2.3, 0.024); };
  const backC = [[cyl(0.035, 0.035, 2.3, 0, 0, -0.06, 5), '#9a9da1'], [T(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 20).rotateX(Math.PI / 2), 0, 2.3, 0), '#b9bcc0']];
  G[5] = [{ geo: merge([[cyl(0.035, 0.035, 2.3, 0, 0, -0.06, 5), '#9a9da1'], [bx(0.62, 0.62, 0.04, 0, 2.3, 0), '#b9bcc0']]), colored: false }, { geo: face(1, true), colored: false, mat: SM }];
  G[6] = [{ geo: merge(backC), colored: false }, { geo: face(0), colored: false, mat: SM }];
  // 31 paletto di margine: bianco, fascia nera in cima, catarifrangente
  G[31] = [{ geo: merge([[bx(0.11, 0.8, 0.09, 0, 0.4, 0), '#f4f4f0'], [bx(0.115, 0.25, 0.095, 0, 0.92, 0), '#1c1c1c'], [bx(0.05, 0.12, 0.012, 0, 0.93, 0.05), '#ff9a1f']]), colored: false }];
  SPEED_LIMITS.forEach((v, i) => { G[32 + i] = [{ geo: merge(backC), colored: false }, { geo: face(2 + i), colored: false, mat: SM }]; });
  return G;
}
export const SPEED_LIMITS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 110, 130];
let _sam = null;
function signAtlasMat() {
  if (_sam) return _sam;
  const C = 128, cv = document.createElement('canvas'); cv.width = cv.height = C * 4; const g = cv.getContext('2d');
  const cell = (i, fn) => { g.save(); g.translate((i % 4) * C, Math.floor(i / 4) * C); fn(); g.restore(); };
  const disc = (r, col) => { g.beginPath(); g.arc(C / 2, C / 2, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); };
  cell(0, () => { disc(C / 2, '#c8102e'); g.fillStyle = '#fff'; g.fillRect(C * 0.17, C * 0.42, C * 0.66, C * 0.16); });
  cell(1, () => {
    g.fillStyle = '#1f5fb4'; g.fillRect(0, 0, C, C); g.fillStyle = '#fff'; g.fillRect(4, 4, C - 8, 3); g.fillRect(4, C - 7, C - 8, 3); g.fillRect(4, 4, 3, C - 8); g.fillRect(C - 7, 4, 3, C - 8);
    g.beginPath(); g.moveTo(C / 2, C * 0.12); g.lineTo(C * 0.9, C * 0.86); g.lineTo(C * 0.1, C * 0.86); g.closePath(); g.fill();
    g.fillStyle = '#111'; for (let k = 0; k < 4; k++) g.fillRect(C * (0.26 + k * 0.13), C * 0.76, C * 0.07, C * 0.06);
    g.beginPath(); g.arc(C * 0.53, C * 0.36, C * 0.045, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = C * 0.05; g.lineCap = 'round'; g.beginPath();
    g.moveTo(C * 0.52, C * 0.43); g.lineTo(C * 0.49, C * 0.58); g.lineTo(C * 0.42, C * 0.71); g.moveTo(C * 0.49, C * 0.58); g.lineTo(C * 0.57, C * 0.71);
    g.moveTo(C * 0.43, C * 0.5); g.lineTo(C * 0.51, C * 0.46); g.lineTo(C * 0.6, C * 0.53); g.stroke();
  });
  SPEED_LIMITS.forEach((v, i) => cell(2 + i, () => {
    disc(C / 2, '#c8102e'); disc(C * 0.38, '#fff'); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${v >= 100 ? C * 0.33 : C * 0.42}px Helvetica, Arial, sans-serif`; g.fillText(String(v), C / 2, C * 0.53);
  }));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  _sam = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.5 });
  return _sam;
}

// auto del giocatore: berlina compatta a due volumi (ispirata a una hatchback anni 2010), carrozzeria
// "loftata" da sezioni arrotondate, vernice lucida con clearcoat e riflessi da una mappa d'ambiente.
// Ruote separate (girano e sterzano).
function carEnv(renderer) {
  if (!renderer) return null;
  const es = new THREE.Scene();
  const sg = new THREE.SphereGeometry(50, 48, 24); const cs = [];
  const top = new THREE.Color('#5d8fd0'), hor = new THREE.Color('#e9f2fb'), gnd = new THREE.Color('#4a463f'), gh = new THREE.Color('#9a958a');
  const pp = sg.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const y = pp.getY(i) / 50; const c = new THREE.Color();
    if (y > 0) c.copy(hor).lerp(top, Math.pow(y, 0.55)); else c.copy(gh).lerp(gnd, Math.pow(-y, 0.4));
    cs.push(c.r, c.g, c.b);
  }
  sg.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  es.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  // sole e qualche "palazzo" sull'orizzonte: danno linee e riflessi alla vernice nera
  const sunM = new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 13, 11.5) });
  const sunO = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 8), sunM); sunO.position.set(-0.55, 0.62, 0.56).normalize().multiplyScalar(40); es.add(sunO);
  const bm = new THREE.MeshBasicMaterial({ color: '#6c6a66' }), bm2 = new THREE.MeshBasicMaterial({ color: '#c9c3b6' });
  for (let k = 0; k < 22; k++) {
    const a = k / 22 * Math.PI * 2 + Math.sin(k * 7.3) * 0.08, h = 3 + Math.abs(Math.sin(k * 3.1)) * 7, w = 4 + Math.abs(Math.cos(k * 1.7)) * 6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2), k % 3 ? bm : bm2); b.position.set(Math.cos(a) * 42, h / 2 - 0.5, Math.sin(a) * 42); b.lookAt(0, h / 2 - 0.5, 0); es.add(b);
  }
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) });
  for (const z of [-12, 12]) { const s = new THREE.Mesh(new THREE.BoxGeometry(60, 0.6, 3), strip); s.position.set(0, 30, z); es.add(s); }
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(es, 0.02); pm.dispose();
  return rt.texture;
}

// stazioni lungo la vettura (z avanti): [z, y0 fondo, wl semilarghezza max, ysh spalla, yb linea di cintura, wb semilargh. cintura, yt tetto/cofano, wr semilargh. tetto]
const ST = [
  [2.115, 0.34, 0.58, 0.60, 0.70, 0.52, 0.72, 0.45],
  [2.10, 0.29, 0.72, 0.62, 0.76, 0.64, 0.78, 0.55],
  [2.06, 0.25, 0.82, 0.66, 0.81, 0.74, 0.83, 0.60],
  [1.96, 0.22, 0.87, 0.70, 0.86, 0.80, 0.88, 0.62],
  [1.72, 0.20, 0.885, 0.74, 0.91, 0.83, 0.935, 0.64],
  [1.32, 0.19, 0.89, 0.77, 0.955, 0.84, 0.975, 0.66],
  [0.96, 0.18, 0.89, 0.78, 0.98, 0.845, 1.00, 0.70],
  [0.84, 0.18, 0.89, 0.78, 0.99, 0.845, 1.03, 0.72],
  [0.56, 0.18, 0.89, 0.785, 1.00, 0.845, 1.20, 0.67],
  [0.26, 0.18, 0.89, 0.79, 1.005, 0.845, 1.36, 0.635],
  [0.00, 0.18, 0.89, 0.79, 1.01, 0.845, 1.44, 0.62],
  [-0.60, 0.18, 0.89, 0.795, 1.02, 0.845, 1.475, 0.62],
  [-1.15, 0.18, 0.89, 0.80, 1.035, 0.845, 1.445, 0.61],
  [-1.45, 0.19, 0.885, 0.80, 1.045, 0.84, 1.405, 0.60],
  [-1.70, 0.20, 0.88, 0.80, 1.04, 0.83, 1.25, 0.61],
  [-1.92, 0.22, 0.865, 0.79, 1.00, 0.80, 1.07, 0.63],
  [-2.04, 0.25, 0.83, 0.76, 0.93, 0.75, 0.96, 0.60],
  [-2.09, 0.30, 0.74, 0.72, 0.86, 0.66, 0.88, 0.54],
  [-2.105, 0.35, 0.60, 0.66, 0.78, 0.53, 0.80, 0.44],
];
const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };
function stationAt(u) { // u in [0, ST.length-1], Catmull-Rom su ogni parametro
  const n = ST.length, i = Math.min(n - 2, Math.floor(u)), t = u - i;
  const A = ST[Math.max(0, i - 1)], B = ST[i], C = ST[i + 1], D = ST[Math.min(n - 1, i + 2)];
  return B.map((_, k) => cr(A[k], B[k], C[k], D[k], t));
}
// mezzo profilo (x>=0) da centro fondo a centro tetto
function halfProfile(s, N) {
  const [, y0, wl, ysh, yb, wb, yt0, wr] = s;
  const yt = Math.max(yt0, yb + 0.02);
  const c = [[0, y0], [wl * 0.62, y0], [wl - 0.05, y0 + 0.05], [wl, y0 + (ysh - y0) * 0.45], [wl, ysh], [wb, yb],
    [(wb + wr) / 2 - (yt - yb) * 0.03, (yb + yt) / 2], [wr, Math.max(yt - 0.05, yb + 0.012)], [wr * 0.72, yt], [0, yt + 0.018]];
  const out = []; const m = c.length - 1;
  for (let k = 0; k <= N; k++) {
    const u = k / N * m, i = Math.min(m - 1, Math.floor(u)), t = u - i;
    const A = c[Math.max(0, i - 1)], B = c[i], C = c[i + 1], D = c[Math.min(m, i + 2)];
    out.push([Math.max(0, cr(A[0], B[0], C[0], D[0], t)), cr(A[1], B[1], C[1], D[1], t)]);
  }
  out[0][0] = 0; out[N][0] = 0; return out;
}
const AX_F = 1.25, AX_R = -1.33, WR = 0.315, TRK = 0.765;

export function playerCar(color = '#0b0c0f', renderer = null) {
  const grp = new THREE.Group();
  const env = carEnv(renderer); if (env) setCarEnv(env);
  // --- carrozzeria
  const SUB = 6, NH = 36, BELT = 20, ROOF = 32; // indici nel mezzo profilo (5*4, 8*4)
  const nS = (ST.length - 1) * SUB + 1, M = NH * 2;
  const pos = [], zs = [], gh = [];
  for (let j = 0; j < nS; j++) {
    const s = stationAt(j / SUB), z = s[0]; zs.push(z); gh.push(s[6] - s[4]);
    const hp = halfProfile(s, NH);
    const ring = [];
    for (let k = 0; k <= NH; k++) ring.push([hp[k][0], hp[k][1]]);
    for (let k = NH - 1; k >= 1; k--) ring.push([-hp[k][0], hp[k][1]]);
    for (const [x, y0] of ring) {
      let y = y0;
      // passaruota
      for (const za of [AX_F, AX_R]) { const dz = z - za, R = 0.405; if (Math.abs(x) > 0.6 && Math.abs(dz) < R) { const ya = WR + Math.sqrt(R * R - dz * dz) * (Math.abs(x) > 0.66 ? 1 : 0.6); if (y < ya) y = ya; } }
      pos.push(x, y, z);
    }
  }
  const idxP = [], idxG = [], idxT = [];
  const ringIdx = (k) => (k + M) % M;
  for (let j = 0; j < nS - 1; j++) {
    const zm = (zs[j] + zs[j + 1]) / 2, g = Math.min(gh[j], gh[j + 1]);
    for (let k = 0; k < M; k++) {
      const a = j * M + k, b = j * M + ringIdx(k + 1), c = (j + 1) * M + k, d = (j + 1) * M + ringIdx(k + 1);
      const hk = k <= NH ? k : M - k, hk1 = (k + 1) <= NH ? k + 1 : M - (k + 1); const hm = Math.min(hk, hk1), hx = Math.max(hk, hk1);
      let tgt = idxP;
      if (g > 0.12) {
        const side = hm >= BELT + 1 && hx <= ROOF - 1 && zm < 0.86 && zm > -1.05; // finestrini laterali
        const wind = hm >= BELT + 1 && zm < 0.86 && zm > 0.02 && (hx <= NH);     // parabrezza
        const rear = hm >= BELT + 2 && zm < -1.48 && zm > -1.9;                  // lunotto
        const bpil = zm < -0.08 && zm > -0.2 && hx <= ROOF - 1 && hm >= BELT + 1; // montante centrale (nero lucido)
        if (bpil) tgt = idxT; else if (side || wind || rear) tgt = idxG;
      }
      tgt.push(a, c, b, b, c, d);
    }
  }
  // tappi davanti/dietro
  const capAt = (j, front) => { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < M; k++) { cy += pos[(j * M + k) * 3 + 1]; cz += pos[(j * M + k) * 3 + 2]; } const ci = pos.length / 3; pos.push(cx, cy / M, cz / M + (front ? 0.004 : -0.004));
    for (let k = 0; k < M; k++) { const a = j * M + k, b = j * M + ringIdx(k + 1); if (front) idxP.push(ci, a, b); else idxP.push(ci, b, a); } };
  capAt(0, true); capAt(nS - 1, false);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bg.setIndex([...idxP, ...idxG, ...idxT]); bg.addGroup(0, idxP.length, 0); bg.addGroup(idxP.length, idxG.length, 1); bg.addGroup(idxP.length + idxG.length, idxT.length, 2);
  bg.computeVertexNormals();
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, envMap: env, envMapIntensity: 1.25 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#10161c', metalness: 0.9, roughness: 0.03, envMap: env, envMapIntensity: 1.1 });
  const trimM = new THREE.MeshPhysicalMaterial({ color: '#050506', metalness: 0.1, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 1.0 });
  const body = new THREE.Mesh(bg, [paint, glassM, trimM]); body.castShadow = true; grp.add(body);
  // fondo scuro (riempie sotto la scocca tra i passaruota)
  const under = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 3.7), new THREE.MeshLambertMaterial({ color: '#0c0c0c' })); under.position.set(0, 0.27, -0.02); grp.add(under);

  const plastic = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.6, metalness: 0.0, envMap: env, envMapIntensity: 0.4 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8dce0', roughness: 0.12, metalness: 1, envMap: env, envMapIntensity: 1.3 });
  const lensM = new THREE.MeshPhysicalMaterial({ color: '#8d96a0', metalness: 0.9, roughness: 0.1, clearcoat: 1, envMap: env, envMapIntensity: 1.5 });
  const headM = new THREE.MeshBasicMaterial({ color: '#fffbe8' });
  const drlM = new THREE.MeshBasicMaterial({ color: '#f4f8ff' });
  const tailM = new THREE.MeshBasicMaterial({ color: '#7a0d0d' });
  const tailDark = new THREE.MeshPhysicalMaterial({ color: '#7a0c14', metalness: 0.25, roughness: 0.08, clearcoat: 1, envMap: env, envMapIntensity: 1.2 });
  const revM = new THREE.MeshBasicMaterial({ color: '#555' });
  const amberM = new THREE.MeshBasicMaterial({ color: '#c77a1c' });
  const whiteM = new THREE.MeshLambertMaterial({ color: '#f0f0ee' }), blueM = new THREE.MeshLambertMaterial({ color: '#1f4aa8' });
  const seamM = new THREE.MeshBasicMaterial({ color: '#020203' });
  const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); grp.add(o); return o; };
  const plate = (pts, d) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
  // "decalcomanie": griglie proiettate sulla carrozzeria (raycast), così fari e dettagli seguono le curve
  grp.updateMatrixWorld(true);
  const RC = new THREE.Raycaster(); const DIRS = { f: [0, 0, -1], r: [0, 0, 1], L: [-1, 0, 0], R: [1, 0, 0] };
  const hitZ = (dir, u, v) => { // f/r: (u,v)=(x,y); L/R: (u,v)=(z,y)
    const d = DIRS[dir], o = dir === 'f' ? [u, v, 4] : dir === 'r' ? [u, v, -4] : dir === 'L' ? [4, v, u] : [-4, v, u];
    RC.set(new THREE.Vector3(...o), new THREE.Vector3(...d)); const h = RC.intersectObject(body, false)[0]; return h ? h.point : null; };
  const decal = (f, nu, nv, dir, mat, off = 0.006) => {
    const P = [], I = [], d = DIRS[dir]; let last = null;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const [u, v] = f(i / nu, j / nv); let p = hitZ(dir, u, v);
      if (!p) p = last ? (dir === 'f' || dir === 'r' ? new THREE.Vector3(u, v, last.z) : new THREE.Vector3(last.x, v, u)) : new THREE.Vector3(0, 0, 0);
      last = p; P.push(p.x - d[0] * off, p.y - d[1] * off, p.z - d[2] * off);
    }
    const V = (k) => new THREE.Vector3(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]), out = new THREE.Vector3(-d[0], -d[1], -d[2]);
    const tri = (a, b, c) => { const n = V(b).sub(V(a)).cross(V(c).sub(V(a))); if (n.dot(out) >= 0) I.push(a, b, c); else I.push(a, c, b); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, e = c + 1; tri(a, c, b); tri(b, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); grp.add(m); return m;
  };
  const quad = (A, B, C, D) => (u, v) => { const x0 = A[0] + (B[0] - A[0]) * u, y0 = A[1] + (B[1] - A[1]) * u, x1 = D[0] + (C[0] - D[0]) * u, y1 = D[1] + (C[1] - D[1]) * u; return [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v]; };
  const rect = (x0, y0, x1, y1) => quad([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  const circ = (cx, cy, r) => (u, v) => [cx + Math.cos(v * Math.PI * 2) * r * u, cy + Math.sin(v * Math.PI * 2) * r * u];

  // --- frontale: fari a cuneo con doppio proiettore, griglia sottile, presa d'aria bassa, fendinebbia (nessun logo)
  for (const sx of [1, -1]) {
    const X = (x) => x * sx;
    decal(quad([X(0.31), 0.695], [X(0.83), 0.715], [X(0.83), 0.83], [X(0.34), 0.815]), 10, 4, 'f', lensM, 0.008);
    decal(circ(X(0.45), 0.758, 0.052), 2, 16, 'f', headM, 0.013);
    decal(circ(X(0.63), 0.765, 0.045), 2, 16, 'f', headM, 0.013);
    decal(rect(X(0.36), 0.708, X(0.74), 0.716), 8, 1, 'f', drlM, 0.012);
    decal(rect(X(0.76), 0.75, X(0.82), 0.80), 2, 2, 'f', amberM, 0.012);
    decal(rect(X(0.54), 0.33, X(0.74), 0.43), 4, 2, 'f', plastic, 0.007);
    decal(circ(X(0.64), 0.38, 0.042), 2, 14, 'f', chrome, 0.011);
    // specchietti (colore carrozzeria) con freccia
    const mg = new THREE.SphereGeometry(0.1, 16, 10); mg.scale(1.25, 0.78, 0.6);
    add(mg, paint, sx * 0.99, 1.05, 0.72);
    add(new THREE.BoxGeometry(0.14, 0.05, 0.05), plastic, sx * 0.89, 1.03, 0.73);
    add(new THREE.BoxGeometry(0.1, 0.012, 0.02), amberM, sx * 1.02, 1.025, 0.775);
    // linee delle portiere e scarpate
    const S = sx > 0 ? 'L' : 'R';
    for (const z of [0.9, -0.13, -1.07]) decal(rect(z - 0.004, 0.3, z + 0.004, z < -1 ? 1.03 : 1.0), 1, 8, S, seamM, 0.004);
    decal(rect(-1.0, 0.25, 0.9, 0.31), 10, 1, S, plastic, 0.006);
    decal(rect(0.16, 0.91, 0.30, 0.935), 2, 1, S, chrome, 0.008);   // maniglie
    decal(rect(-0.80, 0.93, -0.66, 0.955), 2, 1, S, chrome, 0.008);
  }
  decal(rect(-0.30, 0.725, 0.30, 0.80), 6, 2, 'f', plastic, 0.008);         // griglia superiore
  decal(rect(-0.30, 0.785, 0.30, 0.793), 6, 1, 'f', chrome, 0.012);
  decal(quad([-0.50, 0.30], [0.50, 0.30], [0.44, 0.48], [-0.44, 0.48]), 8, 2, 'f', plastic, 0.007); // presa d'aria
  for (let k = 0; k < 3; k++) decal(rect(-0.46, 0.335 + k * 0.05, 0.46, 0.345 + k * 0.05), 8, 1, 'f', lensM, 0.011);
  decal(rect(-0.26, 0.50, 0.26, 0.605), 4, 1, 'f', whiteM, 0.012);          // targa
  decal(rect(-0.26, 0.50, -0.215, 0.605), 1, 1, 'f', blueM, 0.015); decal(rect(0.215, 0.50, 0.26, 0.605), 1, 1, 'f', blueM, 0.015);

  // --- posteriore: fanali orizzontali a doppio elemento LED, targa nel portellone, diffusore, doppio scarico, spoiler, antenna
  for (const sx of [1, -1]) {
    const X = (x) => x * sx, S = sx > 0 ? 'L' : 'R';
    decal(quad([X(0.40), 0.855], [X(0.87), 0.875], [X(0.87), 1.0], [X(0.42), 0.985]), 10, 4, 'r', tailDark, 0.008);
    decal(quad([X(0.47), 0.948], [X(0.85), 0.958], [X(0.85), 0.972], [X(0.47), 0.962]), 8, 1, 'r', tailM, 0.013);
    decal(quad([X(0.50), 0.893], [X(0.85), 0.903], [X(0.85), 0.917], [X(0.50), 0.907]), 8, 1, 'r', tailM, 0.013);
    decal(rect(X(0.425), 0.875, X(0.47), 0.975), 1, 2, 'r', revM, 0.012);
    decal(rect(-2.08, 0.87, -1.90, 1.0), 4, 3, S, tailDark, 0.008);           // risvolto sul fianco
    decal(rect(-2.08, 0.945, -1.93, 0.962), 4, 1, S, tailM, 0.013);
    decal(rect(X(0.56), 0.42, X(0.74), 0.45), 3, 1, 'r', tailDark, 0.008);    // catarifrangenti
  }
  decal(rect(-0.26, 0.66, 0.26, 0.765), 4, 1, 'r', whiteM, 0.012);          // targa
  decal(rect(-0.26, 0.66, -0.215, 0.765), 1, 1, 'r', blueM, 0.015); decal(rect(0.215, 0.66, 0.26, 0.765), 1, 1, 'r', blueM, 0.015);
  decal(rect(-0.10, 0.80, 0.10, 0.82), 2, 1, 'r', chrome, 0.012);           // maniglia portellone (senza logo)
  decal(quad([-0.72, 0.27], [0.72, 0.27], [0.68, 0.39], [-0.68, 0.39]), 10, 2, 'r', plastic, 0.007); // diffusore
  for (const ex of [-0.47, -0.61]) {
    const p = hitZ('r', ex, 0.3), z = p ? p.z : -2.05;
    add(new THREE.CylinderGeometry(0.043, 0.043, 0.16, 18).rotateX(Math.PI / 2), chrome, ex, 0.3, z + 0.03);
    add(new THREE.CylinderGeometry(0.033, 0.033, 0.162, 18).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#050505' }), ex, 0.3, z + 0.03);
  }
  const sp = plate([[-1.40, 1.418], [-1.55, 1.392], [-1.65, 1.335], [-1.53, 1.362], [-1.38, 1.398]], 1.08); sp.translate(0, 0, -0.54); sp.rotateY(-Math.PI / 2);
  add(sp, paint, 0, 0, 0);
  add(new THREE.BoxGeometry(0.22, 0.02, 0.03), tailM, 0, 1.345, -1.6);                    // terzo stop
  add(new THREE.CylinderGeometry(0.004, 0.011, 0.36, 6), plastic, 0, 1.6, -1.03, -0.55, 0, 0); // antenna
  add(new THREE.BoxGeometry(0.035, 0.03, 0.07), plastic, 0, 1.455, -0.95);
  add(new THREE.BoxGeometry(0.4, 0.015, 0.015), plastic, -0.14, 1.06, -1.86, 0.55, 0, 0.35);  // tergicristallo

  // --- ruote: pneumatico con spalla, cerchio a 5 razze doppie
  const wheels = [];
  const tyre = new THREE.TorusGeometry(WR - 0.07, 0.085, 10, 28); // spalla arrotondata
  tyre.scale(1, 1, 1.25).rotateY(Math.PI / 2);
  const tread = new THREE.CylinderGeometry(WR, WR, 0.2, 28, 1, true).rotateZ(Math.PI / 2);
  const tyreM = new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.9 });
  const rimM = new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.9, roughness: 0.25, envMap: env, envMapIntensity: 1.2 });
  const disc = new THREE.CylinderGeometry(0.205, 0.205, 0.06, 24).rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12).rotateZ(Math.PI / 2);
  const spokeG = new THREE.BoxGeometry(0.03, 0.17, 0.035);
  const brakeM = new THREE.MeshStandardMaterial({ color: '#3a3c40', metalness: 0.7, roughness: 0.45 });
  for (const [x, z, front] of [[TRK, AX_F, 1], [-TRK, AX_F, 1], [TRK, AX_R, 0], [-TRK, AX_R, 0]]) {
    const steer = new THREE.Group(); steer.position.set(x, WR, z); const spin = new THREE.Group(); steer.add(spin);
    const sxo = x > 0 ? 1 : -1;
    const t = new THREE.Mesh(tyre, tyreM); t.castShadow = true; spin.add(t); spin.add(new THREE.Mesh(tread, tyreM));
    const dk = new THREE.Mesh(disc, brakeM); dk.position.x = -sxo * 0.03; spin.add(dk);
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.014, 6, 28).rotateY(Math.PI / 2), rimM); rimRing.position.x = sxo * 0.07; spin.add(rimRing);
    const hb = new THREE.Mesh(hub, rimM); hb.position.x = sxo * 0.06; spin.add(hb);
    for (let k = 0; k < 5; k++) for (const off of [-0.11, 0.11]) {
      const s = new THREE.Mesh(spokeG, rimM); const a = k / 5 * Math.PI * 2 + off;
      s.position.set(sxo * 0.07, Math.cos(a) * 0.12, Math.sin(a) * 0.12); s.rotation.x = a; spin.add(s);
    }
    grp.add(steer); wheels.push({ steer, spin, front: !!front });
  }
  // pinza freno (non gira)
  for (const [x, z] of [[TRK, AX_F], [-TRK, AX_F], [TRK, AX_R], [-TRK, AX_R]]) add(new THREE.BoxGeometry(0.05, 0.12, 0.1), new THREE.MeshLambertMaterial({ color: '#2a2a2a' }), x - Math.sign(x) * 0.02, WR + 0.12, z - 0.12);
  return { group: grp, wheels, lights: { tail: tailM, rev: revM, head: headM }, paint };
}

// ---------------- auto degli altri: stessa tecnica dell'auto del giocatore (scocca "loftata" da sezioni arrotondate,
// vetri, fari e fanali proiettati sulla carrozzeria, vernice lucida), 8 modelli diversi, ciascuno in due dettagli
// (vicino / lontano). Parte colorata (vernice: il colore arriva per istanza) + parte dettagli (vetri, luci, gomme).
// un solo materiale e una sola mesh per modello: l'attributo pm (1 vernice, 0 dettagli) dice dove va il colore dell'istanza
const CAR_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.3, envMapIntensity: 1.1 });
CAR_MAT.onBeforeCompile = (sh) => {
  sh.vertexShader = 'attribute float pm;\n' + sh.vertexShader.replace('#include <color_vertex>',
    '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n\tvColor.xyz = color.xyz * mix( vec3( 1.0 ), instanceColor.xyz, pm );\n#endif');
};
CAR_MAT.customProgramCacheKey = () => 'carpm';
// L lunghezza, W semilarghezza, hh cofano, hb linea di cintura, hr tetto, dA base parabrezza e dB inizio tetto (dal muso),
// eC fine tetto ed eD base del lunotto (dalla coda), yD quota sotto il lunotto (baule), fa/ra assali dal muso/dalla coda,
// wr raggio ruota, y0 altezza dal suolo, nose/tail caduta del muso e della coda, hl stile fari, st stile fanali
const CAR_MODELS = [
  { n: 'citycar', L: 3.62, W: 0.8, hh: 0.86, hb: 0.99, hr: 1.52, dA: 0.72, dB: 1.42, eC: 0.32, eD: 0.12, yD: 1.0, fa: 0.66, ra: 0.56, wr: 0.29, y0: 0.19, nose: 0.2, tail: 0.18, hl: 'round', st: 'vert', type: 0 },
  { n: 'mini', L: 3.66, W: 0.82, hh: 0.83, hb: 0.96, hr: 1.44, dA: 0.86, dB: 1.6, eC: 0.6, eD: 0.12, yD: 0.98, fa: 0.66, ra: 0.58, wr: 0.3, y0: 0.18, nose: 0.24, tail: 0.24, hl: 'oval', st: 'round', type: 0 },
  { n: 'berlina', L: 4.45, W: 0.89, hh: 0.8, hb: 0.97, hr: 1.43, dA: 1.18, dB: 1.98, eC: 1.5, eD: 0.98, yD: 1.02, fa: 0.85, ra: 1.0, wr: 0.32, y0: 0.17, nose: 0.2, tail: 0.14, hl: 'slim', st: 'wide', type: 1 },
  { n: 'compatta', L: 4.28, W: 0.88, hh: 0.84, hb: 1.0, hr: 1.46, dA: 1.02, dB: 1.82, eC: 0.62, eD: 0.16, yD: 1.02, fa: 0.85, ra: 0.78, wr: 0.32, y0: 0.18, nose: 0.21, tail: 0.2, hl: 'wedge', st: 'wide', type: 1 },
  { n: 'monovolume', L: 4.25, W: 0.88, hh: 0.92, hb: 1.04, hr: 1.66, dA: 0.74, dB: 1.72, eC: 0.32, eD: 0.12, yD: 1.04, fa: 0.82, ra: 0.75, wr: 0.31, y0: 0.19, nose: 0.22, tail: 0.16, hl: 'wedge', st: 'vert', type: 2 },
  { n: 'suv', L: 4.34, W: 0.9, hh: 1.02, hb: 1.13, hr: 1.67, dA: 1.02, dB: 1.72, eC: 0.42, eD: 0.12, yD: 1.12, fa: 0.84, ra: 0.82, wr: 0.36, y0: 0.27, nose: 0.2, tail: 0.18, hl: 'slim', st: 'wide', clad: true, type: 2 },
  { n: 'station', L: 4.7, W: 0.9, hh: 0.83, hb: 0.99, hr: 1.47, dA: 1.2, dB: 2.0, eC: 0.34, eD: 0.12, yD: 1.0, fa: 0.88, ra: 0.98, wr: 0.32, y0: 0.17, nose: 0.2, tail: 0.15, hl: 'slim', st: 'vert', rails: true, type: 3 },
  { n: 'furgone', L: 4.75, W: 0.93, hh: 1.05, hb: 1.16, hr: 1.96, dA: 0.55, dB: 1.22, eC: 0.08, eD: 0.06, yD: 1.16, fa: 0.75, ra: 0.82, wr: 0.33, y0: 0.2, nose: 0.18, tail: 0.06, hl: 'wedge', st: 'vert', van: true, type: 3 },
];
const sst = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
function keyInterp(K, d) { // K: [[d, y]...] crescente; tra due punti raccordo morbido
  if (d <= K[0][0]) return K[0][1];
  for (let i = 0; i < K.length - 1; i++) if (d <= K[i + 1][0]) return K[i][1] + (K[i + 1][1] - K[i][1]) * sst((d - K[i][0]) / (K[i + 1][0] - K[i][0]));
  return K[K.length - 1][1];
}
function carStation(P, z) {
  const F = P.L / 2, d = F - z, e = z + F;
  const roofE = P.L - P.eC;
  const K = [[0, P.hh], [P.dA, P.hh + 0.04], [P.dB, P.hr], [(P.dB + roofE) / 2, P.hr + 0.012], [roofE, P.hr - 0.005]];
  if (P.eD > 0.3) K.push([P.L - P.eD, P.yD], [P.L, P.yD + 0.03]); else K.push([P.L - P.eD, P.yD + 0.06], [P.L, P.yD + 0.02]);
  let yt = keyInterp(K, d) - P.nose * Math.exp(-d / 0.11) - P.tail * Math.exp(-e / 0.09);
  const tap = 1 - 0.35 * Math.exp(-Math.min(d, e) / 0.045) - 0.04 * sst(1 - Math.min(d, e) / 0.5);
  const W = P.W * tap;
  const belt = P.hb + 0.04 * (1 - d / P.L);
  const yb = Math.min(belt, yt - 0.02);
  const y0 = P.y0 + 0.16 * Math.exp(-Math.min(d, e) / 0.05);
  const ysh = Math.min(yb - 0.08, P.hb - 0.22);
  const cab = yt - yb > 0.12;
  const wr = W * (cab ? (P.van ? 0.84 : 0.72) : 0.74);
  return [z, y0, W, ysh, yb, W * 0.95, yt, wr];
}
function profPts(s, us) { // punti del mezzo profilo ai parametri us (0 fondo centro .. 9 tetto centro), come halfProfile
  const [, y0, wl, ysh, yb, wb, yt0, wr] = s; const yt = Math.max(yt0, yb + 0.02);
  const c = [[0, y0], [wl * 0.62, y0], [wl - 0.05, y0 + 0.05], [wl, y0 + (ysh - y0) * 0.45], [wl, ysh], [wb, yb],
    [(wb + wr) / 2 - (yt - yb) * 0.03, (yb + yt) / 2], [wr, Math.max(yt - 0.05, yb + 0.012)], [wr * 0.72, yt], [0, yt + 0.018]];
  const m = c.length - 1;
  return us.map((u) => { const i = Math.min(m - 1, Math.floor(u)), t = u - i; const A = c[Math.max(0, i - 1)], B = c[i], C = c[i + 1], D = c[Math.min(m, i + 2)];
    return [u === 0 || u === m ? 0 : Math.max(0, cr(A[0], B[0], C[0], D[0], t)), cr(A[1], B[1], C[1], D[1], t)]; });
}
function carModelGeo(P, hi) {
  const F = P.L / 2, R = -F;
  const us = hi ? [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9] : [0, 2.5, 4, 5, 6.5, 8, 9];
  const NH = us.length - 1, M = NH * 2;
  const ends = hi ? [0, 0.012, 0.04, 0.09, 0.18, 0.32] : [0, 0.1];
  const step = hi ? 0.36 : 1.1;
  const zl = new Set(); for (const q of ends) { zl.add(+(F - q).toFixed(4)); zl.add(+(R + q).toFixed(4)); }
  const lim0 = F - ends[ends.length - 1], lim1 = R + ends[ends.length - 1];
  const nI = Math.max(1, Math.round((lim0 - lim1) / step)); for (let k = 1; k < nI; k++) zl.add(+(lim0 - (lim0 - lim1) * k / nI).toFixed(4));
  for (const dd of [P.dA, P.dB, P.L - P.eC, P.L - P.eD]) if (dd > 0.35 && dd < P.L - 0.35) zl.add(+(F - dd).toFixed(4));
  const AXF = F - P.fa, AXR = R + P.ra, WR = P.wr, RA = WR + 0.09;
  if (!hi) for (const za of [AXF, AXR]) for (const o of [-RA * 0.92, 0, RA * 0.92]) zl.add(+(za + o).toFixed(4));   // passaruota anche nel modello semplice
  const zs = [...zl].sort((a, b) => b - a);
  const pos = [], gh = [], uOf = [];
  for (const z of zs) {
    const s = carStation(P, z); gh.push(s[6] - s[4]);
    const hp = profPts(s, us); const ring = [];
    for (let k = 0; k <= NH; k++) { ring.push(hp[k]); uOf.push(us[k]); }
    for (let k = NH - 1; k >= 1; k--) { ring.push([-hp[k][0], hp[k][1]]); uOf.push(us[k]); }
    for (const [x, y0] of ring) {
      let y = y0;
      for (const za of [AXF, AXR]) { const dz = z - za; if (Math.abs(x) > P.W * 0.68 && Math.abs(dz) < RA) { const ya = WR + Math.sqrt(RA * RA - dz * dz) * (Math.abs(x) > P.W * 0.74 ? 1 : 0.6); if (y < ya) y = ya; } }
      pos.push(x, y, z);
    }
  }
  const nS = zs.length, ri = (k) => (k + M) % M;
  const sideEnd = R + P.eC + (P.van ? 0.05 : 0.14), bz = F - (P.dB + (P.L - P.eC - P.dB) * (P.van ? 0.18 : 0.42));
  const idxP = [], idxG = [], idxT = [];
  for (let j = 0; j < nS - 1; j++) {
    const zm = (zs[j] + zs[j + 1]) / 2, dm = F - zm, em = zm - R, g = Math.min(gh[j], gh[j + 1]);
    for (let k = 0; k < M; k++) {
      const a = j * M + k, b = j * M + ri(k + 1), c = (j + 1) * M + k, d = (j + 1) * M + ri(k + 1);
      const u0 = Math.min(uOf[k], uOf[ri(k + 1)]), u1 = Math.max(uOf[k], uOf[ri(k + 1)]);
      let tgt = idxP;
      if (g > 0.12 && u0 >= 5) {
        const side = u1 <= 7.5 && dm > P.dA + 0.06 && zm > sideEnd;
        const wind = dm > P.dA + 0.02 && dm < P.dB - 0.03;
        const rear = u0 >= 5.5 && em < P.eC - 0.04 && em > P.eD + 0.02;
        const bp = side && Math.abs(zm - bz) < 0.07;
        if (bp) tgt = idxT; else if (side || wind || rear) tgt = idxG;
      }
      tgt.push(a, c, b, b, c, d);
    }
  }
  const capAt = (j, front) => { let cy = 0, cz = 0; for (let k = 0; k < M; k++) { cy += pos[(j * M + k) * 3 + 1]; cz += pos[(j * M + k) * 3 + 2]; } const ci = pos.length / 3; pos.push(0, cy / M, cz / M + (front ? 0.004 : -0.004));
    for (let k = 0; k < M; k++) { const a = j * M + k, b = j * M + ri(k + 1); if (front) idxP.push(ci, a, b); else idxP.push(ci, b, a); } };
  capAt(0, true); capAt(nS - 1, false);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex([...idxP, ...idxG, ...idxT]); bg.computeVertexNormals();
  const NA = bg.attributes.normal.array;
  // spezza la scocca in liste non indicizzate (normali morbide della scocca intera), col colore di ciascun gruppo
  const PA = [], PD = [];   // [pos, nor, col] per parte vernice / dettagli
  const mk = () => ({ p: [], n: [], c: [] });
  const paintL = mk(), detL = mk();
  const emit = (L, idx, hex) => { const c = lin(hex); for (const i of idx) { L.p.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); L.n.push(NA[i * 3], NA[i * 3 + 1], NA[i * 3 + 2]); L.c.push(c.r, c.g, c.b); } };
  emit(paintL, idxP, '#ffffff'); emit(detL, idxG, '#141a21'); emit(detL, idxT, '#08090b');
  const addGeo = (L, g, hex) => { const q = g.index ? g.toNonIndexed() : g; if (!q.attributes.normal) q.computeVertexNormals(); const p = q.attributes.position.array, n = q.attributes.normal.array, c = lin(hex);
    for (let i = 0; i < p.length; i++) { L.p.push(p[i]); L.n.push(n[i]); } for (let i = 0; i < p.length / 3; i++) L.c.push(c.r, c.g, c.b); };
  // decalcomanie proiettate sulla scocca
  const body = new THREE.Mesh(bg, new THREE.MeshBasicMaterial()); body.updateMatrixWorld(true);
  const RC = new THREE.Raycaster(); const DIRS = { f: [0, 0, -1], r: [0, 0, 1], L: [-1, 0, 0], R: [1, 0, 0] };
  const hitP = (dir, u, v) => { const dd = DIRS[dir], o = dir === 'f' ? [u, v, 6] : dir === 'r' ? [u, v, -6] : dir === 'L' ? [4, v, u] : [-4, v, u];
    RC.set(new THREE.Vector3(...o), new THREE.Vector3(...dd)); const h = RC.intersectObject(body, false)[0]; return h ? h.point : null; };
  const decal = (L, f, nu, nv, dir, hex, off = 0.008) => {
    const Pp = [], dd = DIRS[dir]; let last = null; const grid = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const [u, v] = f(i / nu, j / nv); let p = hitP(dir, u, v);
      if (!p) p = last ? (dir === 'f' || dir === 'r' ? new THREE.Vector3(u, v, last.z) : new THREE.Vector3(last.x, v, u)) : null;
      if (!p) return; last = p; grid.push(new THREE.Vector3(p.x - dd[0] * off, p.y - dd[1] * off, p.z - dd[2] * off));
    }
    const out = new THREE.Vector3(-dd[0], -dd[1], -dd[2]), c = lin(hex);
    const tri = (a, b, cc) => { const A = grid[a], B = grid[b], C = grid[cc]; const n = B.clone().sub(A).cross(C.clone().sub(A)); if (n.lengthSq() < 1e-12) return; if (n.dot(out) < 0) { const t = B; return tri2(A, C, t, n.negate()); } tri2(A, B, C, n); };
    const tri2 = (A, B, C, n) => { n.normalize(); for (const V of [A, B, C]) { L.p.push(V.x, V.y, V.z); L.n.push(n.x, n.y, n.z); L.c.push(c.r, c.g, c.b); } };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, cc = a + nv + 1, e = cc + 1; tri(a, cc, b); tri(b, cc, e); }
  };
  const quad = (A, B, C, D) => (u, v) => { const x0 = A[0] + (B[0] - A[0]) * u, y0 = A[1] + (B[1] - A[1]) * u, x1 = D[0] + (C[0] - D[0]) * u, y1 = D[1] + (C[1] - D[1]) * u; return [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v]; };
  const rect = (x0, y0, x1, y1) => quad([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  const circ = (cx, cy, r, ry = r) => (u, v) => [cx + Math.cos(v * Math.PI * 2) * r * u, cy + Math.sin(v * Math.PI * 2) * ry * u];
  const n1 = hi ? 1 : 0;   // suddivisioni extra vicino
  const W = P.W, hf = P.hh - P.nose * 0.55;   // quota dei fari (sotto il bordo del cofano)
  const tt = P.yD - P.tail * 0.5;               // quota dei fanali
  for (const sx of [1, -1]) {
    const X = (x) => x * sx, S = sx > 0 ? 'L' : 'R';
    // fari
    if (P.hl === 'round') { decal(detL, circ(X(W * 0.64), hf - 0.05, 0.1), 1 + n1, 6 + n1 * 8, 'f', '#c7ced6', 0.008); if (hi) decal(detL, circ(X(W * 0.64), hf - 0.05, 0.05), 1, 12, 'f', '#fffbe8', 0.012); }
    else if (P.hl === 'oval') { decal(detL, circ(X(W * 0.6), hf - 0.04, 0.13, 0.085), 1 + n1, 6 + n1 * 8, 'f', '#c7ced6', 0.008); if (hi) decal(detL, circ(X(W * 0.6), hf - 0.04, 0.06, 0.045), 1, 12, 'f', '#fffbe8', 0.012); }
    else { const th = P.hl === 'slim' ? 0.075 : 0.12;
      decal(detL, quad([X(W * 0.36), hf - th], [X(W * 0.93), hf - th * 0.6], [X(W * 0.93), hf + 0.02], [X(W * 0.38), hf + 0.005]), 3 + n1 * 5, 1 + n1, 'f', '#b9c2cc', 0.008);
      if (hi) { decal(detL, rect(X(W * 0.42), hf - th + 0.012, X(W * 0.86), hf - th + 0.024), 6, 1, 'f', '#f4f8ff', 0.012); decal(detL, circ(X(W * 0.62), hf - th * 0.45, th * 0.32), 1, 10, 'f', '#fffbe8', 0.012); } }
    // fanali
    if (P.st === 'round') { decal(detL, circ(X(W * 0.66), tt - 0.06, 0.085, 0.075), 1 + n1, 6 + n1 * 6, 'r', '#8e0f16', 0.008); if (hi) decal(detL, circ(X(W * 0.66), tt - 0.06, 0.045, 0.04), 1, 10, 'r', '#d8262e', 0.012); }
    else if (P.st === 'vert') { decal(detL, rect(X(W * 0.74), tt - 0.3, X(W * 0.92), tt + 0.02), 1 + n1, 2 + n1 * 3, 'r', '#8e0f16', 0.008); if (hi) decal(detL, rect(X(W * 0.77), tt - 0.12, X(W * 0.9), tt - 0.02), 1, 2, 'r', '#d8262e', 0.012); }
    else { decal(detL, quad([X(W * 0.42), tt - 0.13], [X(W * 0.93), tt - 0.12], [X(W * 0.93), tt + 0.02], [X(W * 0.44), tt]), 2 + n1 * 5, 1 + n1, 'r', '#8e0f16', 0.008); if (hi) decal(detL, rect(X(W * 0.5), tt - 0.06, X(W * 0.9), tt - 0.045), 6, 1, 'r', '#d8262e', 0.012); }
    if (hi) {
      decal(detL, rect(-P.L / 2 + P.ra + 0.5, P.y0 + 0.07, P.L / 2 - P.fa - 0.5, P.y0 + (P.clad ? 0.2 : 0.13)), 6, 1, S, '#16171a', 0.006);   // sottoporta
      const d1 = F - P.dA - 0.12, d3 = R + P.eC + 0.2, dmid = F - (P.dB + (P.L - P.eC - P.dB) * (P.van ? 0.18 : 0.42));
      for (const z of (P.van ? [d1, dmid] : [d1, dmid, Math.min(d3, dmid - 0.9)])) decal(detL, rect(z - 0.005, P.y0 + 0.12, z + 0.005, P.hb - 0.01), 1, 6, S, '#050506', 0.005);   // portiere
      decal(detL, rect(dmid + 0.18, P.hb - 0.09, dmid + 0.31, P.hb - 0.065), 1, 1, S, '#c9ced4', 0.008);   // maniglie
      if (!P.van) decal(detL, rect(dmid - 0.75, P.hb - 0.085, dmid - 0.62, P.hb - 0.06), 1, 1, S, '#c9ced4', 0.008);
      if (P.clad) for (const za of [AXF, AXR]) decal(detL, (u, v) => { const a = Math.PI * (0.05 + 0.9 * v); const r = RA + 0.02 + 0.05 * u; return [za + Math.cos(a) * r, WR + Math.sin(a) * r]; }, 1, 8, S, '#1b1c1f', 0.006);
      addGeo(paintL, new THREE.SphereGeometry(0.07, 8, 6).scale(1.3, 0.8, 0.6).translate(sx * (W * 0.92 + 0.05), P.hb + 0.06, F - P.dA - 0.14), '#ffffff');   // specchietto in tinta
    }
  }
  // griglia, presa d'aria, targhe
  decal(detL, rect(-W * 0.3, hf - 0.12, W * 0.3, hf - 0.01), 2 + n1 * 2, 1, 'f', '#15171a', 0.008);
  decal(detL, quad([-W * 0.55, P.y0 + 0.12], [W * 0.55, P.y0 + 0.12], [W * 0.5, P.y0 + 0.26], [-W * 0.5, P.y0 + 0.26]), 3 + n1 * 4, 1, 'f', '#121315', 0.007);
  if (hi) {
    decal(detL, rect(-0.26, P.y0 + 0.29, 0.26, P.y0 + 0.395), 3, 1, 'f', '#efefec', 0.012);
    decal(detL, rect(-0.26, P.y0 + 0.29, -0.215, P.y0 + 0.395), 1, 1, 'f', '#1f4aa8', 0.015); decal(detL, rect(0.215, P.y0 + 0.29, 0.26, P.y0 + 0.395), 1, 1, 'f', '#1f4aa8', 0.015);
    const yp = Math.min(tt - 0.2, P.y0 + 0.62);
    decal(detL, rect(-0.26, yp - 0.105, 0.26, yp), 3, 1, 'r', '#efefec', 0.012);
    decal(detL, rect(-0.26, yp - 0.105, -0.215, yp), 1, 1, 'r', '#1f4aa8', 0.015); decal(detL, rect(0.215, yp - 0.105, 0.26, yp), 1, 1, 'r', '#1f4aa8', 0.015);
    decal(detL, quad([-W * 0.75, P.y0 + 0.1], [W * 0.75, P.y0 + 0.1], [W * 0.7, P.y0 + 0.2], [-W * 0.7, P.y0 + 0.2]), 6, 1, 'r', '#121315', 0.007);   // paraurti
    if (P.rails) for (const sx of [1, -1]) addGeo(detL, new THREE.BoxGeometry(0.035, 0.035, P.L - P.dB - P.eC - 0.1).translate(sx * W * 0.6, P.hr + 0.03, F - (P.dB + P.L - P.eC) / 2), '#2a2c30');
  }
  // ruote: gomma, cerchio a 5 razze (vicino) o disco (lontano)
  for (const [x, z] of [[1, AXF], [-1, AXF], [1, AXR], [-1, AXR]]) {
    const X = x * (P.W - 0.13);
    addGeo(detL, new THREE.CylinderGeometry(WR, WR, 0.2, hi ? 12 : 6).rotateZ(Math.PI / 2).translate(X, WR, z), '#151515');
    if (hi) addGeo(detL, new THREE.CylinderGeometry(WR * 0.66, WR * 0.66, 0.02, 12).rotateZ(Math.PI / 2).translate(X + x * 0.095, WR, z), hi ? '#3a3d42' : '#8a9096');
    if (hi) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; addGeo(detL, new THREE.BoxGeometry(0.02, WR * 0.6, 0.06).translate(0, WR * 0.3, 0).rotateX(a).translate(X + x * 0.105, WR, z), '#b9bec4'); }
  }
  // fondo scuro
  if (hi) addGeo(detL, new THREE.BoxGeometry(P.W * 1.3, 0.12, P.L - 0.7).translate(0, P.y0 + 0.08, 0), '#0c0c0c');
  const g = new THREE.BufferGeometry(), nP = paintL.p.length / 3, nD = detL.p.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute([...paintL.p, ...detL.p], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...paintL.n, ...detL.n], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([...paintL.c, ...detL.c], 3));
  const pm = new Float32Array(nP + nD); pm.fill(1, 0, nP); g.setAttribute('pm', new THREE.BufferAttribute(pm, 1)); g.computeBoundingSphere();
  bg.dispose();
  return [{ geo: g, colored: true, mat: CAR_MAT }];
}
let CAR_CACHE = null;
// 8 modelli: [i] = parti vicine, .lo = parti lontane, .L/.W ingombro; c[4] (0..3) = classe di ingombro della mappa
export function parkedCarGeos() {
  if (CAR_CACHE) return CAR_CACHE;
  CAR_CACHE = CAR_MODELS.map((P) => { const parts = carModelGeo(P, true); parts.lo = carModelGeo(P, false); parts.L = P.L; parts.W = P.W * 2; parts.type = P.type; parts.name = P.n; return parts; });
  return CAR_CACHE;
}
// modello per un'auto della mappa: classe di ingombro t (0..3) e un numero qualsiasi h per scegliere tra i due modelli della classe
export const carModelFor = (t, h) => ((t % 4) * 2 + (h & 1)) % CAR_MODELS.length;
export function setCarEnv(env) { CAR_MAT.envMap = env; CAR_MAT.needsUpdate = true; }
