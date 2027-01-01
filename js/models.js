// Modelli low-poly costruiti in codice (gli alberi sono in js/alberi.js): arredo urbano, auto parcheggiate, ombrelloni, auto del giocatore.
import { Uniti, fondi } from './uniti.js?v=gt102';
import * as THREE from 'three';
import { fontiProps } from './fonti.js?v=gt102';
import { arredoProps } from './arredo.js?v=gt102';
import { cabinMesh, HERO_P } from './cabin.js?v=gt102';
import { DN, LAMPS } from './daynight.js?v=gt102';
import { aspetto } from './tinte.js?v=gt102';
import { proiettore } from './proietta.js?v=gt102';

const lin = (hex) => new THREE.Color(hex);   // THREE.Color porta già i colori in lineare: niente seconda conversione (fino a gt55 usciva tutto più scuro, i verdi quasi neri)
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
  fontiProps(G, merge);   // 43...: arredo minuto dalle fonti aperte
  arredoProps(G, merge);   // (gt62) 60...: arredo urbano dalle foto, e i vecchi tipi più usati rifatti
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
// Ambiente riflesso (gt64): una via dipinta tutt'intorno, uguale per tutte le auto. Cielo più chiaro verso l'orizzonte e con qualche nuvola,
// una fila di case chiare e scure con le finestre, alberi, il grigio dell'asfalto. È questo che si legge su un vetro nero o su un fianco
// lucido: una riga netta fra la strada scura e le facciate. Qui è mezzogiorno; tramonto e notte li fa lo shader (ambTinta, sotto), quindi
// la mappa si prepara una volta sola. Niente sole dipinto: il suo riflesso lo dà la luce vera, e sparisce all'ombra
function carEnv(renderer) {
  if (!renderer) return null;
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, Y = (deg) => H / 2 - deg / 180 * H, pick = (L) => L[Math.floor(R() * L.length)];
  let k = g.createLinearGradient(0, 0, 0, H / 2); for (const [p, h] of [[0, '#4f86c6'], [0.4, '#7fabdc'], [0.72, '#bcd3e8'], [0.9, '#e6e6e2'], [1, '#f1e8d9']]) k.addColorStop(p, h); g.fillStyle = k; g.fillRect(0, 0, W, H / 2 + 1);
  for (let i = 0; i < 26; i++) {   // nuvole: strisce morbide
    const x = R() * W, y = Y(24 + R() * 46), w = 90 + R() * 260, h = 8 + R() * 22; for (const dx of [0, -W, W]) { const m = g.createRadialGradient(0, 0, 0, 0, 0, 1); m.addColorStop(0, 'rgba(255,255,255,0.75)'); m.addColorStop(0.5, 'rgba(255,255,255,0.35)'); m.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(x + dx, y); g.scale(w, h); g.fillStyle = m; g.fillRect(-1, -1, 2, 2); g.restore(); }
  }
  g.fillStyle = '#7f9a8c'; g.beginPath(); g.moveTo(0, H / 2); for (let x = 0; x <= W; x += 16) g.lineTo(x, Y(4.5 + 2.2 * Math.sin(x / W * Math.PI * 6) + 1.3 * Math.sin(x / W * Math.PI * 14 + 1))); g.lineTo(W, H / 2); g.fill();   // colline
  const SOLE = ['#d9d0bd', '#d3c0b2', '#e2ded6', '#c4aca0', '#dfddd8', '#d2c8b2'], OMBRA = ['#66615b', '#565453', '#6b6059', '#4c4c50', '#625a58'];
  for (let x = 0, n = 0; x < W; n++) {   // case alternate, al sole e in ombra, con le finestre e il tetto; ogni tanto un varco con gli alberi
    const w = 60 + R() * 110, varco = n % 5 === 4;
    if (varco) { for (let i = 0; i < 9; i++) { g.fillStyle = pick(['#2f4a2a', '#3d5a32', '#26401f']); g.beginPath(); g.ellipse(x + R() * w, Y(3 + R() * 6), 16 + R() * 18, 22 + R() * 22, 0, 0, 7); g.fill(); } x += w; continue; }
    const t = 10 + R() * 17, sole = n % 2 === 0, y0 = Y(t), wall = pick(sole ? SOLE : OMBRA); g.fillStyle = wall; g.fillRect(x, y0, w + 1, H / 2 - y0 + 4); g.fillStyle = sole ? '#8b6f63' : '#423834'; g.fillRect(x - 3, y0 - 5, w + 7, 6);
    const nx = Math.max(2, Math.round(w / 26)), ny = Math.max(2, Math.round((H / 2 - y0) / 34)); g.fillStyle = sole ? '#3b4148' : '#1d2126';
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.fillRect(x + (i + 0.3) * w / nx, y0 + 9 + j * (H / 2 - y0) / ny, w / nx * 0.4, 17);
    g.fillStyle = '#2a2724'; g.fillRect(x + 4, Y(2.6), w - 8, 13);   // vetrine e portoni
    x += w;
  }
  k = g.createLinearGradient(0, H / 2, 0, H); for (const [p, h] of [[0, '#989692'], [0.05, '#868583'], [0.2, '#727272'], [0.5, '#515152'], [1, '#29292a']]) k.addColorStop(p, h); g.fillStyle = k; g.fillRect(0, H / 2, W, H / 2);
  g.fillStyle = 'rgba(205,202,196,0.75)'; g.fillRect(0, Y(-2.2), W, 9); g.fillStyle = 'rgba(40,40,42,0.5)'; g.fillRect(0, Y(-3.8), W, 4);   // marciapiede e la sua ombra
  {   // le case si leggono come chiazze chiare e scure, non come facciate con le finestre (sembravano adesivi): la fascia dell'orizzonte passa per una tela piccola. Nitidi restano cielo e strada
    const y0 = Math.round(Y(34)), y1 = Math.round(Y(0.6)), w = W >> 5, h = Math.round((y1 - y0) / 22), p = document.createElement('canvas'); p.width = w + 2; p.height = h; const o = p.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(c, 0, y0, W, y1 - y0, 1, 0, w, h); o.drawImage(c, W - 32, y0, 32, y1 - y0, 0, 0, 1, h); o.drawImage(c, 0, y0, 32, y1 - y0, w + 1, 0, 1, h);
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip(); const sf = document.createElement('canvas'); sf.width = W; sf.height = y1 - y0; const q = sf.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(p, 1, 0, w, h, 0, 0, W, y1 - y0); q.globalCompositeOperation = 'destination-in'; const m = q.createLinearGradient(0, 0, 0, y1 - y0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.25, 'rgba(0,0,0,0.94)'); m.addColorStop(1, 'rgba(0,0,0,0.94)'); q.fillStyle = m; q.fillRect(0, 0, W, y1 - y0);
    g.drawImage(sf, 0, y0); g.restore();
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.mapping = THREE.EquirectangularReflectionMapping;
  const es = new THREE.Scene(), sg = new THREE.SphereGeometry(50, 64, 32), sm = new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, toneMapped: false }); es.add(new THREE.Mesh(sg, sm));
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(es, 0, 0.1, 100); pm.dispose(); tx.dispose(); sg.dispose(); sm.dispose();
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
const zDi = (u) => { const n = ST.length, i = Math.min(n - 2, Math.floor(u)); return cr(ST[Math.max(0, i - 1)][0], ST[i][0], ST[i + 1][0], ST[Math.min(n - 1, i + 2)][0], u - i); };   // solo la quota z, senza creare niente
// stazione della Maestrale alla quota z (null davanti e dietro): serve a sapere dove sta il tetto
const _st = new Array(ST[0].length);   // sempre la stessa: chi la riceve la legge subito
export function heroStation(z) { let a = 0, b = ST.length - 1; if (z > ST[0][0] || z < ST[b][0]) return null; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (zDi(m) > z) a = m; else b = m; }
  const u = (a + b) / 2, n = ST.length, i = Math.min(n - 2, Math.floor(u)), t = u - i, A = ST[Math.max(0, i - 1)], B = ST[i], C = ST[i + 1], D = ST[Math.min(n - 1, i + 2)]; for (let k = 0; k < _st.length; k++) _st[k] = cr(A[k], B[k], C[k], D[k], t); return _st; }
const AX_F = 1.25, AX_R = -1.33, WR = 0.315, TRK = 0.765;

export function playerCar(color = '#0b0c0f', renderer = null) {
  const grp = new THREE.Group();
  const env = CAR_ENV || carEnv(renderer); if (env && env !== CAR_ENV) setCarEnv(env);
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
  const idxP = [], idxW = [], idxR = [], idxS = [], idxQ = [], idxT = [];   // vernice, vetri (parabrezza, lunotto, finestrini davanti e dietro), finiture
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
        if (bpil) tgt = idxT; else if (rear) tgt = idxR; else if (side) tgt = zm > -0.13 ? idxS : idxQ; else if (wind) tgt = idxW;
      }
      tgt.push(a, c, b, b, c, d);
    }
  }
  // tappi davanti/dietro
  const capAt = (j, front) => { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < M; k++) { cy += pos[(j * M + k) * 3 + 1]; cz += pos[(j * M + k) * 3 + 2]; } const ci = pos.length / 3; pos.push(cx, cy / M, cz / M + (front ? 0.004 : -0.004));
    for (let k = 0; k < M; k++) { const a = j * M + k, b = j * M + ringIdx(k + 1); if (front) idxP.push(ci, a, b); else idxP.push(ci, b, a); } };
  capAt(0, true); capAt(nS - 1, false);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bg.setIndex([...idxP, ...idxW, ...idxR, ...idxS, ...idxQ, ...idxT]); bg.computeVertexNormals();
  {   // i vetri hanno vertici loro, col tipo di vetro (GLASS_PM): 1 altrove
    const N0 = Array.from(bg.attributes.normal.array), pm = new Array(pos.length / 3).fill(1), G = [];
    for (const [I, t] of [[idxW, 0.24], [idxS, 0.36], [idxQ, 0.5], [idxR, 0.56]]) { const m = new Map(); for (const i of I) { let j = m.get(i); if (j === undefined) { j = pos.length / 3; m.set(i, j); pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); N0.push(N0[i * 3], N0[i * 3 + 1], N0[i * 3 + 2]); pm.push(GLASS_PM(t)); } G.push(j); } }
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N0, 3)); bg.setAttribute('pm', new THREE.Float32BufferAttribute(pm, 1));
    bg.setIndex([...idxP, ...G, ...idxT]); bg.addGroup(0, idxP.length, 0); bg.addGroup(idxP.length, G.length, 1); bg.addGroup(idxP.length + G.length, idxT.length, 2);
  }
  const paint = insideOf(new THREE.MeshPhysicalMaterial({ metalness: 0.5, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 1.1 }), 'vernice');
  paint.color = new Tinta((f) => { const q = VERNICE[f]; paint.metalness = q[0]; paint.roughness = q[1]; paint.clearcoat = q[2]; }); paint.color.set(color);
  const trimM = insideOf(new THREE.MeshPhysicalMaterial({ color: '#050506', metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 1.1 }), 'vernice');
  const body = new THREE.Mesh(bg, [paint, GLASS, trimM]); body.castShadow = true; body.renderOrder = 4; grp.add(body);
  const cab = new THREE.Mesh(cabinMesh(HERO_P, 0), CAR_MAT1); cab.name = 'abitacolo'; grp.add(cab);   // abitacolo (js/cabin.js)
  // fondo scuro (riempie sotto la scocca tra i passaruota)
  const under = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 3.7), new THREE.MeshLambertMaterial({ color: '#0c0c0c' })); under.position.set(0, 0.27, -0.02); grp.add(under);

  const plastic = conAmbiente(new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.6, metalness: 0.0, envMap: env, envMapIntensity: 0.4 }));
  const chrome = conAmbiente(new THREE.MeshStandardMaterial({ color: '#d8dce0', roughness: 0.12, metalness: 1, envMap: env, envMapIntensity: 1.3 }));
  const lensM = conAmbiente(new THREE.MeshPhysicalMaterial({ color: '#8d96a0', metalness: 0.9, roughness: 0.1, clearcoat: 1, envMap: env, envMapIntensity: 1.5 }));
  const headM = new THREE.MeshBasicMaterial({ color: '#fffbe8' });
  const drlM = new THREE.MeshBasicMaterial({ color: '#f4f8ff' });
  const tailM = new THREE.MeshBasicMaterial({ color: '#7a0d0d' });
  const tailDark = conAmbiente(new THREE.MeshPhysicalMaterial({ color: '#7a0c14', metalness: 0.25, roughness: 0.08, clearcoat: 1, envMap: env, envMapIntensity: 1.2 }));
  const revM = new THREE.MeshBasicMaterial({ color: '#555' });
  const amberM = new THREE.MeshBasicMaterial({ color: '#c77a1c' });
  const whiteM = new THREE.MeshLambertMaterial({ color: '#f0f0ee' }), blueM = new THREE.MeshLambertMaterial({ color: '#1f4aa8' });
  const seamM = new THREE.MeshBasicMaterial({ color: '#020203' });
  const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); grp.add(o); return o; };
  const plate = (pts, d) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
  // "decalcomanie": griglie proiettate sulla carrozzeria (raycast), così fari e dettagli seguono le curve
  grp.updateMatrixWorld(true);
  const posa = proiettore(bg), DIRS = { f: [0, 0, -1], r: [0, 0, 1], L: [-1, 0, 0], R: [1, 0, 0] };
  const hitZ = (dir, u, v) => { // f/r: (u,v)=(x,y); L/R: (u,v)=(z,y)
    const d = DIRS[dir], o = dir === 'f' ? [u, v, 4] : dir === 'r' ? [u, v, -4] : dir === 'L' ? [4, v, u] : [-4, v, u];
    return posa(o, d); };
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
  const rimM = conAmbiente(new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.9, roughness: 0.25, envMap: env, envMapIntensity: 1.2 }));
  const disc = new THREE.CylinderGeometry(0.205, 0.205, 0.06, 24).rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12).rotateZ(Math.PI / 2);
  const spokeG = new THREE.BoxGeometry(0.03, 0.17, 0.035);
  const brakeM = new THREE.MeshStandardMaterial({ color: '#3a3c40', metalness: 0.7, roughness: 0.45 });
  const FERMI = [1, -1].map((sxo) => {   // (gt67) tre mesh per ruota (gomma, disco, cerchio) invece di quindici, uguali davanti e dietro
    const M4 = (x, y, z, rx = 0) => new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z), rim = [[new THREE.TorusGeometry(0.205, 0.014, 6, 28).rotateY(Math.PI / 2), M4(sxo * 0.07, 0, 0)], [hub, M4(sxo * 0.06, 0, 0)]];
    for (let k = 0; k < 5; k++) for (const off of [-0.11, 0.11]) { const a = k / 5 * Math.PI * 2 + off; rim.push([spokeG, M4(sxo * 0.07, Math.cos(a) * 0.12, Math.sin(a) * 0.12, a)]); }
    return [[fondi([[tyre], [tread]]).g, tyreM], [fondi([[disc, M4(-sxo * 0.03, 0, 0)]]).g, brakeM], [fondi(rim).g, rimM]];
  });
  for (const [x, z, front] of [[TRK, AX_F, 1], [-TRK, AX_F, 1], [TRK, AX_R, 0], [-TRK, AX_R, 0]]) {
    const steer = new THREE.Group(); steer.position.set(x, WR, z); const spin = new THREE.Group(); steer.add(spin);
    for (const [g, m] of FERMI[x > 0 ? 0 : 1]) spin.add(new THREE.Mesh(g, m)); spin.children[0].castShadow = true;
    grp.add(steer); wheels.push({ steer, spin, front: !!front });
  }
  // pinza freno (non gira)
  const cal = [], calM = new THREE.MeshLambertMaterial({ color: '#2a2a2a' });
  for (const [x, z] of [[TRK, AX_F], [-TRK, AX_F], [TRK, AX_R], [-TRK, AX_R]]) cal.push(add(new THREE.BoxGeometry(0.05, 0.12, 0.1), calM, x - Math.sign(x) * 0.02, WR + 0.12, z - 0.12));
  new Uniti(grp, wheels, cal);   // (gt67) i dettagli si disegnano insieme, un materiale per volta (js/uniti.js)
  return { group: grp, wheels, lights: { tail: tailM, rev: revM, head: headM }, paint, rimM, cal, calM };   // rimM, cal, calM: per le elaborazioni (js/tunelook.js)
}

// ---------------- auto degli altri: stessa tecnica dell'auto del giocatore (scocca "loftata" da sezioni arrotondate,
// vetri, fari e fanali proiettati sulla carrozzeria, vernice lucida), 8 modelli diversi, ciascuno in due dettagli
// (vicino / lontano). Parte colorata (vernice: il colore arriva per istanza) + parte dettagli (vetri, luci, gomme).
// un solo materiale e una sola mesh per modello: l'attributo pm (1 vernice, 0 dettagli) dice dove va il colore dell'istanza
// materiale dei veicoli. Attributo pm per vertice: 1 vernice (tinta dal colore dell'istanza o da uPaint), 0 dettagli,
// 2 fari, 3 fanali, 4/5 lampeggianti sinistro/destro. uLamp = (fari, fanali, fase della sirena 0 = spenta).
// (gt56) da 6 a 6.98 vetro: 6 + scurezza / 2 (parabrezza chiaro, lunotto scuro), + 0.5 se è incrinato; 8 abitacolo (js/cabin.js).
// Le lamiere si vedono anche da dentro (DoubleSide): il rovescio è il rivestimento interno (cielo chiaro, fianchi scuri), così
// guardando dai finestrini si vede un abitacolo chiuso. uShell 0: barche, dove il rovescio è lo scafo stesso
// uShell 3 (gt89): guidata in prima persona, l'abitacolo cotto nella scocca si ritira: lo disegna js/abitacolo.js, col volante che gira
const CAR_MATS = []; let CAR_ENV = null;
export const GLASS_PM = (tint, cracked = false) => 6 + tint / 2 + (cracked ? 0.5 : 0);
const uIn = { value: new THREE.Vector2(0.3, 0.05) };   // luce nell'abitacolo: quanta della luce diretta entra, quanta ce n'è comunque (di notte: gli strumenti)
// (gt64) L'ora del giorno nell'ambiente riflesso, che è dipinto a mezzogiorno: quanto cambiano cielo, orizzonte e strada, dov'è il bagliore
// del sole basso e di che colore. Lo tiene setCarLevel. Un veicolo esposto al chiuso ha il suo, fermo a mezzogiorno (carMatOwn)
const AMB = [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3()], AMB_DENTRO = AMB.map((v) => v.clone());
// finiture della vernice: metallo, ruvidità della base, trasparente. 0 pastello, 1 metallizzata, 2 opaca, 3 perlata (js/tinte.js)
const VERNICE = [[0, 0.5, 1], [0.5, 0.34, 1], [0.12, 0.62, 0.002], [0.32, 0.3, 1]];   // il trasparente dell'opaca non è zero: senza, lo shader (insideOf) cambierebbe e non si compilerebbe
const GLSL_CAR = `
const vec3 G_COL = vec3( 0.0050, 0.0064, 0.0058 );   // vetro: grigio appena verde, lo stesso per tutte le lastre
const float G_F0 = 0.06, G_ROUGH = 0.06;
uniform vec3 uAmb[ 5 ];
vec3 ambTinta( vec3 d ) {
	vec3 t = mix( mix( uAmb[ 2 ], uAmb[ 1 ], smoothstep( - 0.04, 0.16, d.y ) ), uAmb[ 0 ], smoothstep( 0.18, 0.65, d.y ) );
	float s = max( dot( d, uAmb[ 3 ] ), 0.0 ); return t + uAmb[ 4 ] * ( s * s * s * s );
}
`;
// la mappa d'ambiente passa da qui per tutti i materiali delle auto. La luce diffusa che dà è poca: quella del cielo c'è già (hemi), come
// per i muri accanto; sommate, le bianche all'ombra splendevano e le nere diventavano gesso
const ENV_PARS = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * 0.28 * envMapColor.rgb * envMapIntensity * ambTinta( worldNormal );')
  .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * ambTinta( reflectVec );')
  // la via dipinta gira piano con il posto: due auto vicine non hanno gli stessi riflessi, e guidando le facciate scorrono sulla fiancata
  .replace(/envMapRotation \* reflectVec/, 'envMapRotation * ambGira( reflectVec )')
  .replace('vec3 getIBLRadiance(', `vec3 ambGira( const in vec3 d ) { vec3 p = cameraPosition + inverseTransformDirection( - vViewPosition, viewMatrix ); float a = 1.1 * sin( p.x * 0.031 ) + 1.3 * sin( p.z * 0.027 + 1.7 ), c = cos( a ), s = sin( a ); return vec3( c * d.x + s * d.z, d.y, c * d.z - s * d.x ); }
	vec3 getIBLRadiance(`);
// i sei lampioni più vicini (js/daynight.js) riflessi nella vernice e nei vetri: un punto e il suo alone, che scorrono sulla scocca passando
const lampGlsl = () => `
vec3 lampRiflessi( vec3 p, vec3 r ) {
	vec3 s = vec3( 0.0 );
${LAMPS.n ? `	for ( int i = 0; i < 6; i ++ ) { vec4 l = uLampR[ i ]; if ( l.w <= 0.0 ) break;
		vec3 L = l.xyz - p; float d2 = dot( L, L ), c = max( dot( r, L ) * inversesqrt( d2 ), 0.0 ), f = max( 0.0, 1.0 - d2 / ( uLampS[ i ].w * uLampS[ i ].w ) );
		s += uLampS[ i ].rgb * l.w * f * f * 0.12;   // muri e strada illuminati lì attorno
		if ( c < 0.8 || uLampS[ i ].b > 0.75 ) continue;   // il riverbero dei fari sta in mezzo alla strada: non è una lampada che si vede
		s += uLampS[ i ].rgb * l.w * ( 9.0 * pow( c, 1400.0 ) + 0.5 * pow( c, 90.0 ) ) / ( 1.0 + d2 * 0.004 ); }` : ''}
	return s;
}
`;
const conPars = (f) => f.replace('#include <envmap_physical_pars_fragment>', ENV_PARS).replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + lampGlsl());
// materiali della Maestrale che non hanno un rovescio (cromo, plastica, fari): solo l'ambiente dell'ora giusta
const conAmbiente = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.uAmb = { value: AMB }; sh.fragmentShader = GLSL_CAR + conPars(sh.fragmentShader); }; m.customProgramCacheKey = () => 'amb2'; return m; };
// pezzi di shader comuni alle vernici (qui e per la Maestrale): rovescio delle lamiere e abitacolo
const IN_COLOR = `#include <color_fragment>
	bool isI = vPm > 7.5 || ( uShell > 0.5 && ! gl_FrontFacing ), isG = vPm > 5.5 && vPm < 7.0 && ! isI;
	if ( isI && vPm < 7.5 ) diffuseColor.rgb = mix( vec3( 0.013, 0.013, 0.0135 ), vec3( 0.105, 0.103, 0.097 ), smoothstep( 0.55, 0.9, vUp ) );
	if ( isG ) diffuseColor.rgb = G_COL;`;
const IN_ROUGH = '#include <roughnessmap_fragment>\n\tif ( isI ) roughnessFactor = 0.85; else if ( isG ) roughnessFactor = G_ROUGH;';
const IN_METAL = '#include <metalnessmap_fragment>\n\tif ( isI || isG ) metalnessFactor = 0.0;';
const IN_SPEC = '#include <lights_physical_fragment>\n\tif ( isG ) material.specularColor = vec3( G_F0 );';
const IN_LIGHT = '#include <lights_fragment_end>\n\tif ( isI ) { reflectedLight.directDiffuse *= uIn.x; reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.25; }';
const patchIn = (f) => conPars(f).replace('#include <color_fragment>', IN_COLOR).replace('#include <roughnessmap_fragment>', IN_ROUGH).replace('#include <metalnessmap_fragment>', IN_METAL).replace('#include <lights_physical_fragment>', IN_SPEC).replace('#include <lights_fragment_end>', IN_LIGHT);
// (gt64) Che cos'è ogni punto di un veicolo, dal tipo pm e dal colore del vertice. Regole generali, valgono per ogni modello:
//   vernice (1): colore dell'auto, finitura, polvere in basso, tetto di un altro colore se c'è; sopra, il trasparente.
//   dettagli (0): quasi nero (sotto #0b0b0c, come #08090b) = nero lucido, cornici e montanti; grigio neutro fra #90 e #d8 = metallo
//   (cerchi, maniglie, cromo); il resto è gomma o plastica opaca.
//   luci (2-5): vetro lucido; il faro grigio è una parabola che specchia, la lampada chiara resta chiara.
// buio: attributo facoltativo per vertice, 0 aperto … 1 in fondo a una fessura (chi non ce l'ha vale 0); in più, il buio proprio dei
// fianchi bassi e del sotto, dalla quota
const CAR_COLOR = IN_COLOR + `
	bool isV = vPm > 0.5 && vPm < 1.5 && ! isI, isL = vPm > 1.5 && vPm < 5.5 && ! isI; float cF = floor( vFin.x + 0.5 ), cM = 0.0, cR = 0.62, cC = 0.0, cS = 0.05, cO = 1.0, hiV = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) );
	if ( ! isI ) {
		cO = 1.0 - 0.85 * vBuio; if ( uShell > 0.5 && vPm > 0.5 ) cO *= mix( 0.58, 1.0, smoothstep( 0.1, 0.62, vY ) ) * ( 1.0 + 0.5 * min( vUp, 0.0 ) );
		float hi = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), lo = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
		if ( isV ) {
			if ( vFin.z > 0.5 ) { float t = vPm > 1.1 ? 1.0 : smoothstep( - 0.008, 0.008, vY - vFin.z ); diffuseColor.rgb = mix( diffuseColor.rgb, vFin.z < 9.5 ? vec3( 0.0036, 0.0040, 0.0052 ) : vFin.z < 10.5 ? vec3( 0.80, 0.80, 0.75 ) : vec3( 0.47, 0.49, 0.51 ), t ); if ( t > 0.5 ) cF = vFin.z > 10.5 ? 1.0 : 0.0; }   // 9 nero, 10 bianco, 11 argento (js/tinte.js, altroTetto)
			if ( cF < 0.5 ) { cM = 0.0; cR = 0.5; cC = 1.0; } else if ( cF < 1.5 ) { cM = 0.5; cR = 0.34; cC = 1.0; } else if ( cF < 2.5 ) { cM = 0.12; cR = 0.62; } else { cM = 0.32; cR = 0.3; cC = 1.0; }
			float p = vFin.y * ( 0.12 + 0.88 * smoothstep( 0.62, 0.16, vY + 0.05 * sin( vLoc.z * 5.3 + vLoc.x ) ) + 0.35 * smoothstep( 0.75, 1.0, vUp ) );
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.25, 0.21, 0.155 ), p ); cM *= 1.0 - p; cR = mix( cR, 0.85, p ); cC *= 1.0 - min( 1.0, 1.5 * p ); cS += 0.35 * p;
		} else if ( isL ) { cC = 1.0; cR = 0.3;
			// da vicino la plastica rossa e le parabole sono a prismi: righe dritte e traverse che svaniscono appena non ci stanno più nei pixel
			vec2 pr = vec2( vLoc.x - sign( vLoc.x ) * vLoc.z * 0.7, vLoc.y ) * vec2( 95.0, 80.0 ), pw = fwidth( pr ), pk = ( 0.5 - abs( fract( pr ) - 0.5 ) ) * 2.0; float pz = ( 1.0 - smoothstep( 0.25, 0.7, max( pw.x, pw.y ) ) );
			if ( vPm < 2.5 && hi < 0.8 && hi - lo < 0.2 * hi ) { cM = 0.9; cR = 0.16; diffuseColor.rgb *= 0.5 * ( 1.0 + 0.22 * pz * ( pk.x - 0.5 ) ); } else if ( vPm > 2.5 ) { cS = 0.12; diffuseColor.rgb *= 1.0 + 0.55 * pz * ( pk.x * pk.y - 0.33 ); } }
		else if ( ! isG ) { if ( vPm > 0.1 ) cR = 0.55; else if ( hi < 0.0033 ) { cR = 0.35; cC = 1.0; } else if ( hi > 0.27 && hi < 0.7 && hi - lo < 0.22 * hi ) { cM = 0.85; cR = 0.3; } else if ( hi < 0.02 ) cR = 0.92; }
	}`;
const CAR_ROUGH = '#include <roughnessmap_fragment>\n\troughnessFactor = isI ? 0.85 : isG ? G_ROUGH : cR;';
const CAR_METAL = '#include <metalnessmap_fragment>\n\tmetalnessFactor = isI || isG ? 0.0 : cM;';
// metallizzata: di sbieco si scurisce; perlata: di sbieco vira al chiaro e freddo
const CAR_SPEC = IN_SPEC + `
	float cN = saturate( dot( normal, normalize( vViewPosition ) ) );
	if ( isV && cF < 0.5 ) { material.specularColor *= 1.0 - 0.8 * cC; material.diffuseColor *= 1.08; }   // pastello: sotto il trasparente il colore non ha un riflesso suo, che lo velava di grigio
	if ( isV && cF > 0.5 ) { float w = 1.0 - cN;
		if ( cF < 1.5 ) { float k = mix( 1.32, 0.72, w * sqrt( w ) ); material.diffuseColor *= k; material.specularColor *= k; }
		else if ( cF > 2.5 ) { vec3 v = mix( diffuseColor.rgb, vec3( 0.42, 0.50, 0.62 ), 0.55 ); material.diffuseColor = mix( material.diffuseColor, v * 0.7, w * w ); material.specularColor = mix( material.specularColor, v, 0.75 * w ); } }`;
// il trasparente: una seconda pelle liscia sopra il colore. Costa un campione in più della mappa d'ambiente, più il sole (con la sua ombra)
// e i lampioni. Luce del cielo e riflessi si spengono dove il pezzo sta al buio
const CAR_LIGHT = IN_LIGHT + `
	if ( ! isI ) {
		if ( isV ) reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, vec3( dot( reflectedLight.indirectSpecular, vec3( 0.2126, 0.7152, 0.0722 ) ) ) * ( 0.4 + 0.6 * diffuseColor.rgb / max( hiV, 1e-3 ) ), 0.45 * cM * 2.0 * ( 1.0 - min( uAmb[ 4 ].x, 1.0 ) ) );   // le scaglie mescolano i riflessi: di giorno l'argento resta freddo
		if ( cM > 0.5 || ( isL && vPm < 2.5 ) ) reflectedLight.indirectSpecular = mix( vec3( dot( reflectedLight.indirectSpecular, vec3( 0.2126, 0.7152, 0.0722 ) ) ), reflectedLight.indirectSpecular, 0.3 );   // cromo e alluminio: chiari, non celesti
		reflectedLight.indirectDiffuse *= cO; reflectedLight.indirectSpecular *= cO; reflectedLight.directDiffuse *= 0.4 + 0.6 * cO; reflectedLight.directSpecular *= cO;
		if ( cC > 0.02 ) {
			float w = 1.0 - cN, w2 = w * w, F = ( 0.04 + 0.96 * w2 * w2 * w ) * cC, r = min( cS + geometryRoughness, 1.0 );
			vec3 s = getIBLRadiance( geometryViewDir, normal, r ) * mix( 0.35, 1.0, cO );
#if NUM_DIR_LIGHTS > 0
			vec3 h = normalize( directLight.direction + geometryViewDir ); float a = pow2( max( r, 0.09 ) ), nl = saturate( dot( normal, directLight.direction ) );
			s += directLight.color * min( 0.25 * D_GGX( a, saturate( dot( normal, h ) ) ) * nl, 24.0 );
#endif
			if ( isL && vPm > 2.5 ) s = mix( vec3( dot( s, vec3( 0.2126, 0.7152, 0.0722 ) ) ), s, 0.4 );
			s += lampRiflessi( geometryPosition, reflect( - geometryViewDir, normal ) );
			float k = 1.0 - F; reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; reflectedLight.directSpecular *= k; reflectedLight.indirectSpecular = reflectedLight.indirectSpecular * k + s * F;
		}
	}`;
// il colore della vernice di un veicolo guidabile: assegnandogli un colore ne ricava da sé finitura, polvere e tetto (js/tinte.js).
//   per(v)          il veicolo (voce di VEHICLES): vecchio o da lavoro = più impolverato, bicolore = tetto di un altro colore
//   finitura(f)     elaborazioni: OPACA o PERLA (js/tinte.js) al posto di quella del colore; null torna quella di serie
export class Tinta extends THREE.Color {
  constructor(su) { super(1, 1, 1); this.su = su; this.v = null; this.f = null; this.a = [0, 0, 0]; }
  clone() { return new THREE.Color().copy(this); }
  per(v) { this.v = v; return this; }
  finitura(f) { this.f = f; this.su(f ?? this.a[0], this.a[1], this.a[2]); return this; }
  setHex(h, cs) { super.setHex(h, cs); if (this.su) { const q = aspetto(this.getHex(), this.v); this.a = [q.f, q.pol, q.tetto]; this.finitura(this.f); } return this; }
  setRGB(r, g, b, cs) { super.setRGB(r, g, b, cs); if (this.su) { const nero = r + g + b < 0.2; this.a = [nero ? 2 : 0, nero ? 0.3 : 0, 0]; this.su(...this.a); } return this; }   // bruciata: opaca e cenere
  setStyle(s, cs) { const c = new THREE.Color().setStyle(s, cs); return this.setHex(c.getHex()); }
}
const patchCar = (f) => conPars(f).replace('#include <color_fragment>', CAR_COLOR).replace('#include <roughnessmap_fragment>', CAR_ROUGH).replace('#include <metalnessmap_fragment>', CAR_METAL).replace('#include <lights_physical_fragment>', CAR_SPEC).replace('#include <lights_fragment_end>', CAR_LIGHT);
// il rovescio come rivestimento interno su un materiale qualunque (la vernice e le finiture della Maestrale)
export function insideOf(m, key) {
  m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uIn = uIn; sh.uniforms.uAmb = { value: AMB };
    sh.vertexShader = 'varying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvUp = normal.y;');
    sh.fragmentShader = GLSL_CAR + 'uniform vec2 uIn;\nvarying float vUp;\nconst float vPm = 1.0, uShell = 1.0;\n' + patchIn(sh.fragmentShader).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\tif ( isI ) totalEmissiveRadiance += diffuseColor.rgb * uIn.y;')
      .replace('#include <opaque_fragment>', '\tif ( ! isI ) outgoingLight += lampRiflessi( geometryPosition, reflect( - geometryViewDir, normal ) ) * F_Schlick( vec3( 0.04 ), 1.0, saturate( dot( normal, geometryViewDir ) ) ) * material.clearcoat;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'carin3|' + key; return m;
}
// riserva di vernici (gt52): un veicolo che sparisce rende la sua al posto di buttarla. Buttandola, se era l'ultima di quel
// tipo, three.js liberava anche lo shader compilato, e al prossimo urto con un'auto del traffico andava ricompilato da
// capo (sul Mac fino a un secondo di blocco a ogni tamponamento); in più l'elenco delle vernici cresceva senza fine
const CAR_POOL = [];
export function freeCarMat(m) {
  if (!m) return;
  if (m.defines && m.defines.USE_ILAMP !== undefined) { m.dispose(); return; }
  const u = m.userData.u; u.uLamp.value.set(0, 0, 0); u.uPaint.value.f = null; u.uPaint.value.per(null).setRGB(1, 1, 1); u.uAmb.value = AMB;
  u.uShell.value = 1;
  m.envMapIntensity = 1.1 * CAR_K; if (!CAR_MATS.includes(m)) { m.envMap = CAR_ENV; CAR_MATS.push(m); m.needsUpdate = true; }
  if (CAR_POOL.length < 48 && !CAR_POOL.includes(m)) CAR_POOL.push(m); else { const i = CAR_MATS.indexOf(m); if (i >= 0) CAR_MATS.splice(i, 1); }   // oltre la riserva: lo shader resta vivo con quelle in riserva
}
// traffico: le ruote girano nello shader (js/ruote.js). iLamp per istanza: luci, angolo delle ruote, sterzo; prima il giro sul perno (x), poi, davanti, lo sterzo
const GIRA_RUOTA = 'vec3 giraRuota( vec3 v ) {\n\tfloat c = cos( iLamp.y ), s = sin( iLamp.y ); v.yz = vec2( c * v.y - s * v.z, s * v.y + c * v.z );\n\tif ( ruota.z > 0.0 ) { c = cos( iLamp.z ); s = sin( iLamp.z ); v.xz = vec2( c * v.x + s * v.z, c * v.z - s * v.x ); }\n\treturn v;\n}\n';
// (gt74) un pezzo unito al corpo dell'auto (js/corpo.js) porta con sé dov'era: posizione in 3200esimi di metro, e in w 3000 + mille volte la normale verso l'alto. Chi non ce l'ha vale 0 0 0 1
const SUO = '#if ! defined( USE_INSTANCING ) && ! defined( USE_BATCHING )\nattribute vec4 suo;\n#endif\n';
export function carMaterial(ilamp = false) {
  if (!ilamp && CAR_POOL.length) return CAR_POOL.pop();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.5, envMapIntensity: 1.1, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 0;   // una faccia nascosta vista proprio di taglio (sedili, bordi delle porte) è più sottile di un pixel e la sua profondità è imprecisa: affiorava in puntini neri sulla lamiera. Così si allontana quanto è ripida, le altre quasi per niente
  m.index0AttributeName = 'position';   // l'attributo buio può mancare: non deve finire al posto 0
  if (ilamp) m.defines = { USE_ILAMP: '' };   // traffico: per istanza 1 = stop accesi, + 2 = lampeggianti in funzione, + 4 = vicina (il vetro lo disegna js/glass.js, qui non c'è)
  const fin = new THREE.Vector3(), u = m.userData.u = { uPaint: { value: new Tinta((f, pol, tetto) => fin.set(f, pol, tetto)) }, uFin: { value: fin }, uAmb: { value: AMB }, uLamp: { value: new THREE.Vector3(0, 0, 0) }, uShell: { value: 1 } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPaint = u.uPaint; sh.uniforms.uLamp = u.uLamp; sh.uniforms.uShell = u.uShell; sh.uniforms.uIn = uIn; sh.uniforms.uFin = u.uFin; sh.uniforms.uAmb = u.uAmb;
    sh.vertexShader = 'attribute float pm;\nattribute float buio;\n' + SUO + 'uniform float uShell;\nuniform vec3 uPaint;\nuniform vec3 uFin;\nvarying vec3 vFin;\nvarying vec3 vLoc;\nvarying float vBuio;\nvarying float vLamp;\nvarying float vPm;\nvarying float vUp;\n#ifdef USE_ILAMP\nattribute vec3 iLamp;\nattribute vec4 ruota;\nvarying float vIL;\n' + GIRA_RUOTA + '#endif\n' + sh.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\n\tfloat isP = 1.0 - step( 0.5, abs( pm - 1.0 ) );\n\tvLamp = pm < 5.5 ? pm : 0.0; vPm = pm; vUp = normal.y; vLoc = position; vBuio = buio;\n#ifndef USE_INSTANCING\n\tif ( suo.w > 1.5 ) { vLoc = suo.xyz * 0.0003125; vUp = suo.w * 0.001 - 3.0; }\n#endif\n#ifdef USE_ILAMP\n\tvIL = mod( iLamp.x, 4.0 );\n#endif\n#ifdef USE_INSTANCING_COLOR\n\tvec3 iA = floor( instanceColor.xyz * 0.5 ), tinta = instanceColor.xyz - 2.0 * iA; vFin = iA * vec3( 1.0, 0.025, 0.02 );\n#else\n\tvec3 tinta = uPaint; vFin = uFin;\n#endif\n\tvColor.xyz = color.xyz * mix( vec3( 1.0 ), tinta, isP );')
      // fughe fra i pannelli (0.25): da dove una linea è più sottile di un pixel si avvicina alla vernice attorno, se no si spezza in puntini neri. Da vicino è intera
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tif ( pm > 0.2 && pm < 0.3 && ( vFin.z < 0.5 || vLoc.y < vFin.z ) ) vColor.xyz = mix( tinta, vColor.xyz, clamp( 3.6 * projectionMatrix[ 1 ][ 1 ] / max( - mvPosition.z, 0.1 ), 0.45, 1.0 ) );')
      // traffico: vicino il vetro opaco si ritira in un punto (al suo posto quello trasparente), lontano si ritira l'abitacolo
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tif ( uShell > 2.0 && pm > 7.5 ) transformed = vec3( 0.0 );\n#ifdef USE_ILAMP\n\tif ( pm > 5.5 && ( pm < 7.0 ) == ( iLamp.x > 3.5 ) ) transformed = vec3( 0.0 );\n\tif ( ruota.w > 0.5 ) { vec3 rC = ruota.xyz * 0.001; transformed = rC + giraRuota( transformed - rC ); }\n#endif')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef USE_ILAMP\n\tif ( ruota.w > 0.5 ) objectNormal = giraRuota( objectNormal );\n#endif');
    sh.fragmentShader = GLSL_CAR + 'uniform vec3 uLamp;\nuniform float uShell;\nuniform vec2 uIn;\nvarying float vLamp;\nvarying float vPm;\nvarying float vUp;\nvarying vec3 vFin;\nvarying vec3 vLoc;\nvarying float vBuio;\n#define vY vLoc.y\n#ifdef USE_ILAMP\nvarying float vIL;\n#endif\n' + patchCar(sh.fragmentShader).replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n\t{ float lh = 1.0 - step( 0.5, abs( vLamp - 2.0 ) ), lt = 1.0 - step( 0.5, abs( vLamp - 3.0 ) ), ls = step( 3.5, vLamp );\n\tfloat fl = uLamp.z > 0.0 ? step( 0.5, fract( uLamp.z + step( 4.5, vLamp ) * 0.5 ) ) : 0.0;\n\tfloat lb = uLamp.y;\n#ifdef USE_ILAMP\n\tlb += mod( vIL, 2.0 ) * 2.3; fl *= step( 1.5, vIL );\n#endif\n\tlb *= mix( mix( 0.16, 1.0, smoothstep( 0.19, 0.25, vColor.r ) ), mix( 0.8, 1.0, smoothstep( 0.19, 0.25, vColor.r ) ), smoothstep( 1.2, 2.2, lb ) );   // luci di posizione: la plastica scura resta quasi spenta, in frenata si accende tutto\n\tfloat lm = max( vColor.r, max( vColor.g, vColor.b ) ), gr = step( 0.6 * lm, min( vColor.r, min( vColor.g, vColor.b ) ) ), lk = mix( vColor.r, lm, gr ); vec3 lc = vColor.rgb; if ( vLamp > 2.1 && vLamp < 2.4 ) { lh = smoothstep( 0.05, 0.065, lm ); lc = mix( vec3( 1.0 ), vColor.rgb / max( lm, 1e-3 ), 0.5 ); }   // (gt66) lente di un proiettore: di giorno vetro scuro, di notte un disco acceso\n\telse if ( vLamp > 2.4 && vLamp < 2.5 ) lh = mix( 1.0, 0.16, smoothstep( 0.02, 0.045, abs( abs( vLoc.x ) - ( vLamp - 2.4 ) * 10.0 ) ) );   // (gt68) il faro intero del modello lontano: di giorno la stessa parabola, di notte accesa solo attorno alla lampada, che sta a questa distanza dalla mezzeria (js/auto.js, lampada)\n\telse lh *= 1.0 - smoothstep( mix( 0.585, 0.345, gr ), mix( 0.61, 0.38, gr ), lk ) * ( 1.0 - mix( 0.05, mix( 0.22, 1.0, smoothstep( 0.82, 0.95, lk ) ), smoothstep( 0.64, 0.72, lk ) ) ), lh *= 1.0 - 0.95 * gr * smoothstep( 0.03, 0.06, lm ) * ( 1.0 - smoothstep( 0.25, 0.28, lm ) );   // accesa e la lampada o la linea di luce, bianca calda o fredda: la parabola la riflette, il fondo del faro, anche grigio scuro, e le luci rotte quasi niente; un grigio medio, tutto\n\tif ( vLamp > 1.9 && vLamp < 2.5 ) lh = max( lh, 0.42 * smoothstep( 1.2, 2.2, uLamp.x ) * smoothstep( 0.06, 0.3, lm ) );   // (gt98) in posizione si accende solo il filo di luce, con gli anabbaglianti tutta la parabola\n\tif ( isI ) totalEmissiveRadiance += diffuseColor.rgb * uIn.y; else totalEmissiveRadiance += lc * lh * uLamp.x + vColor.rgb * ( lt * lb + ls * fl * 4.0 ); }');
  };
  m.customProgramCacheKey = () => (ilamp ? 'carpm11i' : 'carpm11');
  if (CAR_ENV) m.envMap = CAR_ENV;
  CAR_MATS.push(m); return m;
}
export const CAR_MAT = carMaterial(), CAR_MAT1 = carMaterial();   // condiviso da tutte le auto in sosta; il secondo è per i pezzi disegnati uno alla volta: con lo stesso three.js rifà i conti a ogni passaggio (gt80)
// ---- vetri dei veicoli (gt56): trasparenti e un po' scuri. Colore e riflessi identici al vetro opaco dei modelli lontani: fra 22 e
// 36 m la scurezza sale fino a coprire tutto, e lo scambio non si vede. Non scrivono la profondità e si disegnano dopo mare, strisce e
// pozze (renderOrder 0-3) e prima di fumo, polvere e traccianti (5-8). Il colore esce già moltiplicato per la copertura: i riflessi del
// cielo restano pieni anche dove il vetro è chiaro. Incrinato: una ragnatela chiara. batched: per la mesh unica dei vetri vicini
// (gt64) Si guarda sempre attraverso due lastre: prima si disegna il rovescio di quelle di là (three.js lo fa da sé con i trasparenti a due
// facce), che scurisce il mondo dietro ma non chi è seduto, poi il diritto di quelle di qua
// lente: 1 il vetro d'un faro, quasi invisibile se non per i riflessi; 2 lo stesso, scheggiato
export const VETRO_MIO = { value: 0 };   // (gt89) guidando in prima persona i vetri a portata di mano quasi non si vedono: restano riflessi e crepe
function glassMaterial(batched, dark = 0, lente = 0, lato = lente > 0 ? THREE.FrontSide : THREE.DoubleSide) {   // dark: pellicola scura in più (gt58, elaborazioni): stesso shader, cambia solo uTint
  const uTint = { value: dark };
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0, roughness: 0.06, envMapIntensity: 1.1, transparent: true, depthWrite: false,
    side: lato, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float pm;\nattribute float buio;\n' + SUO + 'attribute vec4 colpo;\nvarying float vPm;\nvarying float vBuio;\nvarying vec3 vLoc;\nvarying vec4 vColpo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvPm = pm; vBuio = buio; vLoc = position; vColpo = colpo;\n#ifndef USE_BATCHING\n\tif ( suo.w > 1.5 ) vLoc = suo.xyz * 0.0003125;\n#endif');
    sh.uniforms.uTint = uTint; sh.uniforms.uMio = VETRO_MIO; sh.uniforms.uIn = uIn; sh.uniforms.uAmb = { value: AMB };   // di notte (uIn.y) più chiari: chi è dentro si intravede anche lontano dai lampioni
    sh.fragmentShader = GLSL_CAR + `uniform vec2 uIn;
uniform float uTint;
uniform float uMio;
varying float vPm;
varying float vBuio;
varying vec3 vLoc;
varying vec4 vColpo;   // incrinatura (js/damage.js): spostamento dal punto del colpo; w 2 quando c'è (chi non ha l'attributo vale 0 0 0 1)
vec2 gCell( vec2 c ) { return fract( sin( vec2( dot( c, vec2( 127.1, 311.7 ) ), dot( c, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ); }
float gWeb( vec2 p ) { vec2 b = floor( p ); float a1 = 9.0, a2 = 9.0;
	for ( int j = - 1; j <= 1; j ++ ) for ( int i = - 1; i <= 1; i ++ ) { vec2 c = b + vec2( float( i ), float( j ) ); float d = distance( p, c + gCell( c ) ); if ( d < a1 ) { a2 = a1; a1 = d; } else if ( d < a2 ) a2 = d; }
	return 1.0 - smoothstep( 0.02, 0.09, a2 - a1 ); }
float gCaso( float n ) { return fract( sin( n * 91.17 + 3.1 ) * 4373.8 ); }
// ragnatela: raggi storti che partono dal colpo e svaniscono, giri spezzati sempre più radi, vetro bianco e trito in mezzo
float gRagno( vec2 q ) {
	float r = length( q ), px = max( fwidth( r ), 1e-5 ), w = max( 0.0011, px * 0.8 ), k = min( 1.0, 0.0022 / w ) * 0.6 + 0.4, a = atan( q.y, q.x ) / 6.2831853 + 0.5, o = 0.0;
	for ( float s = 0.0; s < 2.0; s += 1.0 ) { float n = 13.0 + 10.0 * s, i = floor( a * n ), l = ( i + 0.25 + 0.5 * gCaso( i + 40.0 * s ) ) / n + 0.006 * sin( r * 31.0 + i * 2.4 ), fin = ( s < 0.5 ? 0.25 + 0.65 * gCaso( i + 7.0 ) : 0.08 + 0.14 * gCaso( i + 77.0 ) ); o = max( o, ( 1.0 - smoothstep( 0.3 * w, w, abs( a - l ) * 6.2831853 * r ) ) * ( 1.0 - smoothstep( fin * 0.6, fin, r ) ) ); }
	float i = floor( a * 13.0 ), t = log( max( r, 1e-3 ) / 0.022 ) / 0.5 + 0.5 * ( gCaso( i + 11.0 ) - 0.5 ), g = floor( t ), rg = 0.022 * exp( 0.5 * ( g + 0.5 - 0.5 * ( gCaso( i + 11.0 ) - 0.5 ) ) );
	if ( r < 0.34 && gCaso( i * 3.0 + g * 17.0 ) > 0.18 + r * 1.6 ) o = max( o, 1.0 - smoothstep( 0.3 * w, w, abs( r - rg ) ) );
	return max( o * k, 1.0 - smoothstep( 0.008, 0.024, r ) ); }
` + conPars(sh.fragmentShader).replace('#include <color_fragment>', `#include <color_fragment>
	diffuseColor.rgb = G_COL; float gT = ( vPm - 6.0 ) * 2.0; bool gC = ${lente ? (lente > 1 ? 'true; gT = 0.05' : 'false; gT = 0.05') : 'gT > 1.0; if ( gC ) gT -= 1.0'};${lente ? '' : `
	gT = 0.48 + 0.14 * smoothstep( 0.2, 0.36, gT ) + 0.22 * smoothstep( 0.36, 0.5, gT ) + 0.01 * smoothstep( 0.5, 0.56, gT );`}   // (gt64) dalla tinta della lastra (js/vehicles.js, TINT: serve anche ai danni e non cambia) a quanto copre
	gT = mix( gT, 0.97, max( uTint, 0.94 * vBuio ) );   // buio: la fascia scura in cima al parabrezza (tools/auto.py)
	float gW = 0.0, gV = 1.0; if ( gC && vColpo.w > 1.5 ) { vec3 n = normalize( cross( dFdx( vLoc ), dFdy( vLoc ) ) ), u = normalize( cross( n, abs( n.y ) > 0.95 ? vec3( 1.0, 0.0, 0.0 ) : vec3( 0.0, 1.0, 0.0 ) ) ); vec2 q = vec2( dot( vColpo.xyz, u ), dot( vColpo.xyz, cross( u, n ) ) ); gW = gRagno( q ); gV = exp( - dot( q, q ) * 14.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62, 0.66, 0.66 ), 0.16 * gV + 0.84 * gW ); }
	else if ( gC ) { vec2 q = vec2( abs( vLoc.x ) > 0.62 && abs( normalize( cross( dFdx( vLoc ), dFdy( vLoc ) ) ).x ) > 0.6 ? vLoc.z : vLoc.x, vLoc.y * 1.6 + vLoc.z * 0.4 ); gW = max( gWeb( q * 7.0 ), 0.55 * gWeb( q * 17.0 + 3.7 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62, 0.66, 0.68 ), 0.12 + 0.88 * gW ); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = G_ROUGH + 0.3 * gW;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tmaterial.specularColor = vec3( G_F0 );')
      .replace('#include <opaque_fragment>', `	float gF = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 4.0 );
	float gA = mix( gT * ( 1.0 - uIn.y * ( 1.0 - 0.8 * uTint ) ), 1.0, max( ${lente ? '0.0' : 'smoothstep( 22.0, 36.0, length( vViewPosition ) )'}, ${lente ? '0.25' : '0.6'} * gF ) ); float gM = 1.0 - uMio * ( 1.0 - smoothstep( 2.4, 3.4, length( vViewPosition ) ) ); gA *= mix( 0.12, 1.0, gM ); gA = max( gA, 0.8 * gW + ( gC ? 0.22 * gV : 0.0 ) );
	totalSpecular = mix( vec3( dot( totalSpecular, vec3( 0.2126, 0.7152, 0.0722 ) ) ) * vec3( 0.97, 1.0, 0.98 ), totalSpecular, ${lente ? '0.2' : '0.5'} ) * ( 0.7 + 1.1 * gF ) * mix( 0.15, 1.0, gM );   // il vetro riflette un cielo più grigio di com'è, e forte solo di striscio
#ifdef FLIP_SIDED
	totalSpecular *= 0.12;
#endif
	totalSpecular += lampRiflessi( geometryPosition, reflect( - geometryViewDir, normal ) ) * ( G_F0 + 0.8 * gF );
	gl_FragColor = vec4( totalDiffuse * gA + totalSpecular, min( gA, 1.0 ) );`)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tgl_FragColor.rgb = gl_FragColor.rgb * vAria.a + vAria.rgb * gl_FragColor.a;\n#endif');
  };
  m.customProgramCacheKey = () => (lente ? 'lente8' + lente : batched ? 'glass8b' : 'glass8');
  m.index0AttributeName = 'position'; CAR_MATS.push(m); return m;   // buio può mancare
}
export const GLASS = glassMaterial(false), GLASS_B = glassMaterial(true), GLASS_AEREI = glassMaterial(false, 0, 0, THREE.FrontSide);   // aerei: dal posto di guida si guarda dal rovescio della cappottina, che non si disegna
export const LENTE = glassMaterial(false, 0, 1), LENTE_ROTTA = glassMaterial(false, 0, 2); LENTE.userData.lente = LENTE_ROTTA.userData.lente = true;   // vetri dei fari della guidata (tools/auto.py)
const SCURI = [0.35, 0.65, 0.92]; export const GLASS_T = SCURI.map((k) => glassMaterial(false, k));   // vetri scurati in officina: leggeri, scuri, neri
// (gt74) lo stesso vetro in due materiali, rovescio e diritto: è quello che three.js fa da sé a ogni disegno, ma ogni volta rimettendo a posto il materiale (js/corpo.js)
export const FACCE = new Map([GLASS, ...GLASS_T].map((m, i) => [m, [THREE.BackSide, THREE.FrontSide].map((l) => glassMaterial(false, i && SCURI[i - 1], 0, l))]));
for (const [m, f] of FACCE) m.facce = f; GLASS_B.facce = [THREE.BackSide, THREE.FrontSide].map((l) => glassMaterial(true, 0, 0, l));   // (gt80) js/risparmi.js
// quanta luce riflettono le carrozzerie (di notte il cielo riflesso è buio)
let CAR_K = 1;
const _g = DN.mezzodi;   // il mezzogiorno di js/daynight.js, a cui è dipinto l'ambiente
export function setCarLevel(k) {
  CAR_K = k; for (const m of CAR_MATS) m.envMapIntensity = 1.1 * k; uIn.value.set(0.3, 0.05 + 0.3 * Math.max(0, 1 - k));
  // (gt64) cielo, orizzonte e strada di quest'ora rispetto a mezzogiorno. L'intensità (k) c'è già: qui si divide
  const q = 1 / k, h = DN.hemiI / _g.hemiI, r = (o, a, b, m) => o.set(a.r / b.r * m, a.g / b.g * m, a.b / b.b * m), tr = Math.max(0, 1 - DN.day - DN.night);
  r(AMB[0], DN.top, _g.top, q); r(AMB[1], DN.hor, _g.hor, q * (0.35 + 0.65 * h)); r(AMB[2], DN.hemiSky, _g.hs, q * h * 0.55); AMB[2].addScaledVector(_v.set(DN.light.r, DN.light.g, DN.light.b), q * 0.45 * DN.lightI / _g.lightI);   // la strada: metà luce del cielo, metà del sole
  AMB[3].set(DN.sunDir.x, Math.max(0.04, DN.sunDir.y), DN.sunDir.z).normalize(); AMB[4].set(DN.light.r, DN.light.g, DN.light.b).multiplyScalar(q * 1.5 * tr * DN.sunGlow);
}
const _v = new THREE.Vector3();
export const rifaiRiflessi = (renderer) => { if (CAR_ENV) setCarEnv(carEnv(renderer)); };   // dopo la perdita del contesto grafico i riflessi delle carrozzerie erano neri: si ridisegnano
export function setCarEnv(env) { CAR_ENV = env; for (const m of CAR_MATS) { m.envMap = env; m.needsUpdate = true; } }
// una vernice che non segue più il cielo di fuori (veicoli esposti negli interni): la si regola e la si libera da sé
export function carMatOwn(m) { const i = CAR_MATS.indexOf(m); if (i >= 0) CAR_MATS.splice(i, 1); if (m.userData.u) m.userData.u.uAmb.value = AMB_DENTRO; return m; }
export { lin, cr };
