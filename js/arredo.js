// Arredo urbano come nelle foto del posto (gt62): modelli nuovi (tipi 60...), modelli rifatti di quelli vecchi (panchine, cestini,
// pensiline, cartelli...), cavi tesi fra i palazzi con le lampade appese, luci di ogni lampione.
// Tutto l'arredo di un riquadro finisce in UNA mesh sola (Fuso), con un atlante solo: colori, cartelli, pannelli. Prima ogni tipo era
// una chiamata di disegno a riquadro. Da lontano il minuto non si disegna. Le posizioni le prepara tools/arredo.py.
import * as THREE from 'three';
import { DN } from './daynight.js?v=gt101';
import { TIPO0 } from './fonti.js?v=gt101';

export const A0 = 60;   // primo tipo nuovo: stesso ordine di TIPI in tools/arredo.py
const at = (g, x, y, z) => g.translate(x, y, z);
const cyl = (r0, r1, h, x, y, z, n = 8, op = false) => at(new THREE.CylinderGeometry(r0, r1, h, n, 1, op), x, y + h / 2, z);
const palo = (r0, r1, h, x, y, z, n = 8) => cyl(r0, r1, h, x, y, z, n, true);
const bx = (w, h, d, x, y, z) => at(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z);
const obl = (g, rx, ry, rz) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g; };
const tubo = (P, r, n = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35), P.length * 3, r, n);
// cespuglio a foglie vere (niente palle): un nocciolo scuro mosso e n foglie a punta piantate di sbieco, a due facce; mezze larghezze rx, ry, rz
const FOGLIE = ['#3f5a2c', '#4a6833', '#567538', '#658341'];
function cespo(l, x, y, z, rx, ry, rz, n, seme = 1, L = 0.13, tinte = FOGLIE) {
  const h = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + seme * 74.7) * 43758.5453; return v - Math.floor(v); }, G = tinte.map(() => []), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), m = 0.7 * (1 + 0.14 * Math.sin(a * 5 + seme) * Math.cos(c * 6 - b * 4)); p.setXYZ(i, x + a * rx * m, y + b * ry * m, z + c * rz * m); } g.deleteAttribute('normal'); g.computeVertexNormals(); l.push([g, '#2f4422']);
  for (let i = 0; i < n; i++) {   // foglie a scaglie: partono dal nocciolo e s'aprono in fuori e all'ingiù o all'insù, a caso
    const v = -0.5 + 1.47 * (i + 0.5) / n, a = i * 2.39996 + h(i, 1) * 0.8, w = Math.sqrt(Math.max(0, 1 - v * v)), N = [Math.cos(a) * w, v, Math.sin(a) * w], g = h(i, 2) * 6.283, T = [-Math.sin(a), 0, Math.cos(a)], S = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]], cg = Math.cos(g), sg = Math.sin(g), out = 0.35 + h(i, 3) * 0.55, e = L * (0.85 + h(i, 5) * 0.6);
    const u = [0, 1, 2].map((j) => T[j] * cg + S[j] * sg + N[j] * out), t = [0, 1, 2].map((j) => S[j] * cg - T[j] * sg), P = (f, k) => [x + N[0] * rx * 0.74 + (u[0] * f + t[0] * k) * e, y + v * ry * 0.74 + (u[1] * f + t[1] * k) * e, z + N[2] * rz * 0.74 + (u[2] * f + t[2] * k) * e];
    const q = P(-0.7, 0), c = P(1.3, 0), s1 = P(0.2, 0.62), s2 = P(0.2, -0.62); G[Math.min(tinte.length - 1, Math.floor((v * 0.5 + 0.5) * 2.4 + h(i, 7) * 1.7))].push(...q, ...s1, ...c, ...q, ...c, ...s2, ...q, ...c, ...s1, ...q, ...s2, ...c);
  }
  G.forEach((P, i) => { if (!P.length) return; const f = new THREE.BufferGeometry(), M = new Float32Array(P.length); for (let k = 0; k < P.length; k += 3) { const a = (P[k] - x) / rx, b = (P[k + 1] - y) / ry + 0.35, c = (P[k + 2] - z) / rz, d = Math.hypot(a, b, c) || 1; M[k] = a / d; M[k + 1] = b / d; M[k + 2] = c / d; } f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setAttribute('normal', new THREE.BufferAttribute(M, 3)); l.push([f, tinte[i]]); }); return l;
}
const ciuffo = (r, x, y, z, sx = 1, sy = 1, sz = 1, d = 1) => { const g = new THREE.IcosahedronGeometry(r, d); g.scale(sx, sy, sz); return at(g, x, y, z); };

// ---- atlante 1024: [x, y, larghezza, altezza] in pixel
const N = 1024, C = {
  P: [512, 384, 128, 128], sosta: [640, 384, 128, 128], stop: [768, 384, 128, 128], prec: [896, 384, 128, 128],
  unico: [0, 512, 128, 128], bus: [128, 512, 128, 128], orari: [256, 512, 96, 128], tariffe: [352, 512, 96, 128], differ: [448, 512, 128, 128], griglia: [576, 512, 128, 128],
  strisce: [0, 896, 128, 128], luce: [160, 928, 16, 16], ambra: [224, 928, 16, 16],
};
C.tra4 = [512, 708, 256, 96]; C.tra5 = [768, 708, 256, 96];
for (let i = 0; i < 4; i++) { C['man' + i] = [512 + i * 128, 0, 128, 192]; C['tra' + i] = [512 + (i % 2) * 256, 192 + (i >> 1) * 96, 256, 96]; }
const VIE = [['SAVONA', '#1c4fa0'], ['CELLE LIGURE', '#1c4fa0'], ['GENOVA', '#1f7a45'], ['STAZIONE', '#1c4fa0'], ['CENTRO', '#f2f2ee'], ['SPIAGGE', '#6b4326']];
VIE.forEach((v, i) => { C['via' + i] = [(i % 4) * 256, 640 + (i >> 2) * 64, 256, 64]; });
for (let i = 0; i < 3; i++) C['ban' + i] = [i * 128, 768, 128, 64];
const PAL = [0, 832, 64, 4], PC = 16;   // tavolozza: 64 colonne per 4 righe di quadretti da 16
const ACCESO = 1 - 896 / N;             // sotto questa v (cioè in fondo all'atlante) sta quello che di notte è acceso

const uvIn = (c, u, v) => [(c[0] + 1 + u * (c[2] - 2)) / N, 1 - (c[1] + 1 + (1 - v) * (c[3] - 2)) / N];
// faccia disegnata, larga w e alta h, col centro in (x, y, z), girata di ry (0 = guarda +z)
const faccia = (cel, w, h, x, y, z, ry = 0, g = new THREE.PlaneGeometry(w, h)) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...uvIn(C[cel], uv.getX(i), uv.getY(i))); if (ry) g.rotateY(ry); return at(g, x, y, z); };

let _at = null, _pn = 0; const _pal = new Map();
function atlante(vecchi) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.fillStyle = '#8a8d90'; g.fillRect(0, 0, N, N);
  if (vecchi) g.drawImage(vecchi, 0, 0, 512, 512);
  const cel = (k, fn) => { const c = C[k]; g.save(); g.beginPath(); g.rect(...c); g.clip(); g.translate(c[0], c[1]); fn(c[2], c[3]); g.restore(); };
  const tondo = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); };
  const txt = (s, x, y, px, col, w = 1e3) => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${px}px Helvetica, Arial, sans-serif`; g.fillText(s, x, y, w); };
  const bordo = (w, h, col, fo) => { g.fillStyle = fo; g.fillRect(0, 0, w, h); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(7, 7, w - 14, h - 14); };
  cel('P', (w, h) => { bordo(w, h, '#fff', '#1f5fb4'); txt('P', w / 2, h / 2 + 6, 104, '#fff'); });
  cel('sosta', (w) => { g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, w, w); tondo(64, 64, 63, '#c8102e'); tondo(64, 64, 49, '#1f5fb4'); g.strokeStyle = '#c8102e'; g.lineWidth = 13; g.beginPath(); g.moveTo(30, 30); g.lineTo(98, 98); g.stroke(); });
  cel('stop', (w) => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); for (let k = 0; k < 9; k++) { const a = (k + 0.5) * Math.PI / 4; g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); } g.stroke(); txt('STOP', 64, 67, 40, '#fff'); });
  cel('prec', (w) => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(24, 15); g.lineTo(104, 15); g.lineTo(64, 88); g.fill(); });
  cel('unico', (w, h) => { bordo(w, h, '#fff', '#1f5fb4'); g.fillStyle = '#fff'; g.beginPath(); for (const [x, y] of [[64, 18], [96, 56], [76, 56], [76, 110], [52, 110], [52, 56], [32, 56]]) g.lineTo(x, y); g.fill(); });
  cel('bus', (w, h) => { g.fillStyle = '#1f5fb4'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(12, 14, 104, 72); g.fillStyle = '#1b1b1b'; g.fillRect(28, 26, 72, 36); g.fillStyle = '#fff'; g.fillRect(33, 31, 62, 18); tondo(44, 66, 6, '#1b1b1b'); tondo(84, 66, 6, '#1b1b1b'); txt('FERMATA', 64, 106, 22, '#fff', 110); });
  cel('orari', (w, h) => { g.fillStyle = '#f1efe6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9a514'; g.fillRect(0, 0, w, 20); g.fillStyle = '#6c6f73'; for (let r = 0; r < 9; r++) for (let q = 0; q < 5; q++) g.fillRect(9 + q * 16, 30 + r * 10, 11, 4); });
  cel('tariffe', (w, h) => { g.fillStyle = '#2b3036'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fc4b0'; g.fillRect(14, 12, 68, 30); g.fillStyle = '#1f5fb4'; g.fillRect(14, 52, 32, 32); txt('P', 30, 69, 28, '#fff'); g.fillStyle = '#d9dcdf'; for (let k = 0; k < 6; k++) g.fillRect(56, 54 + k * 6, 26, 3); g.fillStyle = '#c23b2e'; g.fillRect(14, 96, 22, 10); g.fillStyle = '#111'; g.fillRect(46, 94, 36, 14); });
  cel('griglia', (w, h) => { g.fillStyle = '#5b5d60'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; for (let k = 0; k < 8; k++) g.fillRect(12, 10 + k * 14, w - 24, 7); });
  cel('strisce', (w, h) => { g.drawImage(cv, 128, 0, 128, 128, 0, 0, w, h); });   // lo stesso segno del cartello a palo
  g.fillStyle = '#fff2cf'; g.fillRect(140, 908, 56, 56); g.fillStyle = '#ffc765'; g.fillRect(204, 908, 56, 56);
  // manifesti: solo forme e colori, nessuna marca
  const M = [['#e8e2d3', '#c94f3d', '#2d5d7c'], ['#19475e', '#f0b73d', '#e9e4d6'], ['#d8e3d2', '#2f7d5b', '#e58a3c'], ['#f1d7c4', '#7b3f61', '#30536b']];
  M.forEach(([a, b, c], i) => cel('man' + i, (w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h);
    if (i === 0) { tondo(64, 72, 40, b); g.fillStyle = c; g.fillRect(0, 118, w, 30); g.fillStyle = b; g.fillRect(0, 158, w, 8); }
    else if (i === 1) { for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? c : b; g.beginPath(); g.moveTo(0, 60 + k * 22); g.quadraticCurveTo(64, 20 + k * 22, w, 60 + k * 22); g.lineTo(w, 70 + k * 22); g.quadraticCurveTo(64, 30 + k * 22, 0, 70 + k * 22); g.fill(); } }
    else if (i === 2) { g.fillStyle = b; g.beginPath(); g.moveTo(10, 140); g.lineTo(58, 40); g.lineTo(118, 140); g.fill(); tondo(92, 44, 18, c); g.fillStyle = b; g.fillRect(20, 156, 88, 6); g.fillRect(34, 168, 60, 6); }
    else { for (let k = 0; k < 3; k++) for (let q = 0; q < 4; q++) tondo(24 + k * 40, 26 + q * 40, 14, (k + q) % 2 ? b : c); } }));
  M.forEach(([a, b, c], i) => cel('tra' + i, (w, h) => { g.fillStyle = i % 2 ? '#eceae2' : a; g.fillRect(0, 0, w, h);
    if (i === 0) { g.fillStyle = c; g.fillRect(0, 60, w, 36); tondo(206, 40, 26, b); } else if (i === 1) { g.fillStyle = '#1f7a6b'; g.beginPath(); g.moveTo(0, 96); g.lineTo(0, 40); g.lineTo(110, 96); g.fill(); txt('MERCATO', 160, 48, 34, '#1f5a50', 170); }
    else if (i === 2) { for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? b : c; g.fillRect(k * 38, 0, 20, h); } } else { g.fillStyle = '#1f5fb4'; g.fillRect(12, 14, 68, 68); txt('P', 46, 51, 58, '#fff'); txt('PARCHEGGIO', 166, 50, 30, '#23333f', 160); } }));
  cel('tra4', (w, h) => { g.fillStyle = '#eef0ea'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9; k++) for (let r = 0; r < 3; r++) { g.fillStyle = (k + r) % 3 ? '#2a6f97' : '#d9a441'; g.beginPath(); g.moveTo(14 + k * 28, 6 + r * 30); g.lineTo(26 + k * 28, 18 + r * 30); g.lineTo(14 + k * 28, 30 + r * 30); g.lineTo(2 + k * 28, 18 + r * 30); g.fill(); } });
  cel('tra5', (w, h) => { g.fillStyle = '#27495c'; g.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { g.strokeStyle = ['#7fb7c9', '#e9e4d6', '#e58a3c'][k]; g.lineWidth = 7; g.beginPath(); for (let x = -10; x <= w + 10; x += 8) g.lineTo(x, 30 + k * 20 + Math.sin(x * 0.05 + k) * 9); g.stroke(); } });
  VIE.forEach(([s, f], i) => cel('via' + i, (w, h) => { const sc = f === '#f2f2ee', k = sc ? '#1b1b1b' : '#fff'; bordo(w, h, k, f); txt(s, w * 0.46, h / 2 + 2, 34, k, w * 0.74); }));
  cel('ban0', (w, h) => { ['#1f7f4c', '#f1f1ec', '#c62f35'].forEach((c, k) => { g.fillStyle = c; g.fillRect(k * w / 3, 0, w / 3 + 1, h); }); });
  cel('ban1', (w, h) => { g.fillStyle = '#1b3f8f'; g.fillRect(0, 0, w, h); for (let k = 0; k < 12; k++) tondo(64 + Math.cos(k * Math.PI / 6) * 20, 32 + Math.sin(k * Math.PI / 6) * 20, 2.6, '#f4cf3a'); });
  cel('ban2', (w, h) => { g.fillStyle = '#2f86ad'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef3f2'; g.fillRect(0, 24, w, 14); });
  for (const [hex, i] of _pal) { g.fillStyle = '#' + hex.toString(16).padStart(6, '0'); g.fillRect(PAL[0] + (i % PAL[2]) * PC, PAL[1] + Math.floor(i / PAL[2]) * PC, PC, PC); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}

// ---- modelli. Verso: +z guarda la strada (bracci, sedute, pannelli); la faccia disegnata dei cartelli guarda +z
export function arredoProps(G, merge) {
  const F = [], fine = (k, l, f = []) => { G[k] = [{ geo: merge(l), colored: false }, ...f.map((g) => ({ geo: g, colored: false, mat: 'arredo' }))]; };
  const FE = '#3f4347', GR = '#8e9296', GH = '#23302b', LEG = '#7d4f33', CEM = '#b9b4a8', VE = '#1d4636', TERRA = '#a9583a';
  const pan = (l, w = 1.7) => { for (let k = 0; k < 4; k++) l.push([bx(w, 0.045, 0.095, 0, 0.42, -0.14 + k * 0.115), k % 2 ? LEG : '#875839']); for (let k = 0; k < 3; k++) l.push([at(obl(new THREE.BoxGeometry(w, 0.095, 0.035), -0.2), 0, 0.56 + k * 0.125, -0.235 - k * 0.026), k % 2 ? LEG : '#875839']);
    for (const s of [-1, 1]) l.push([bx(0.05, 0.42, 0.06, s * w * 0.38, 0, 0.17), FE], [at(obl(new THREE.BoxGeometry(0.05, 0.9, 0.05), -0.16), s * w * 0.38, 0.44, -0.24), FE], [bx(0.05, 0.05, 0.44, s * w * 0.38, 0.38, -0.02), FE]); return l; };
  // rifatti: 1 panchina, 2 cestino, 3 stop, 4 precedenza, 7 parcheggio, 8 senso unico, 9 divieto di sosta, 11 pensilina, 16 rastrelliera, 21 parchimetro, 27 cassonetti, 29 bandiera
  fine(1, pan([]));
  fine(2, [[palo(0.24, 0.22, 0.72, 0, 0.05, 0, 12), FE], [cyl(0.255, 0.255, 0.05, 0, 0.12, 0, 12), '#2e3236'], [cyl(0.26, 0.26, 0.06, 0, 0.74, 0, 12), '#2e3236'], [cyl(0.05, 0.25, 0.13, 0, 0.96, 0, 12), '#2e3236'], [bx(0.05, 0.2, 0.05, -0.18, 0.78, 0), FE], [bx(0.05, 0.2, 0.05, 0.18, 0.78, 0), FE]]);
  const asta = [palo(0.03, 0.03, 2.62, 0, 0, -0.05, 6), GR], retro = (g) => [g, '#74787c'];
  // dietro: lamiera grigia della forma giusta, due staffe orizzontali larghe w e i collari attorno al palo
  const staffe = (w, y = 2.3, d = 0.13, w2 = w) => [[1, w], [-1, w2]].flatMap(([s, l]) => [[bx(l, 0.045, 0.02, 0, y + s * d - 0.022, -0.026), '#5c6064'], [bx(0.1, 0.05, 0.075, 0, y + s * d - 0.025, -0.055), '#4b4f53']]);
  const ott = (r) => { const g = new THREE.CircleGeometry(r, 8, Math.PI / 8); return g; }, tri = () => { const g = new THREE.CircleGeometry(0.4, 3, -Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5), 0.4 + (uv.getY(i) - 0.5) * 0.98); return g; };
  fine(3, [asta, ...staffe(0.5), retro(at(new THREE.CylinderGeometry(0.35, 0.35, 0.03, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), 0, 2.3, 0))], [faccia('stop', 0, 0, 0, 2.3, 0.02, 0, ott(0.35))]);
  { const s = new THREE.Shape(); s.moveTo(-0.38, 0.22); s.lineTo(0.38, 0.22); s.lineTo(0, -0.44); s.closePath(); const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.76, 1 - (0.22 - p.getY(i)) / 0.76);
    fine(4, [asta, ...staffe(0.52, 2.37, 0.12, 0.26), retro(at(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), 0, 2.35, -0.02))], [faccia('prec', 0, 0, 0, 2.35, 0.02, 0, g)]); }
  const quadro = (k, cel, w = 0.6, h = 0.6) => fine(k, [asta, ...staffe(w * 0.86, 2.3, h * 0.27), retro(at(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.03), 0, 2.3, 0))], [faccia(cel, w, h, 0, 2.3, 0.02)]);
  quadro(7, 'P', 0.5, 0.5); quadro(8, 'unico');
  fine(9, [asta, ...staffe(0.44), retro(at(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18).rotateX(Math.PI / 2), 0, 2.3, 0))], [faccia('sosta', 0, 0, 0, 2.3, 0.02, 0, new THREE.CircleGeometry(0.3, 18))]);
  // quelli col simbolo nell'atlante vecchio (attraversamento, divieto d'accesso, limiti): resta la faccia, si rifanno palo e retro
  for (const k of [5, 6, ...Array.from({ length: 11 }, (_, i) => 32 + i)]) if (G[k]) G[k][0] = { geo: merge([asta, ...staffe(k === 5 ? 0.52 : 0.44, 2.3, k === 5 ? 0.16 : 0.13), retro(at(k === 5 ? new THREE.BoxGeometry(0.62, 0.62, 0.03) : new THREE.CylinderGeometry(0.31, 0.31, 0.03, 18).rotateX(Math.PI / 2), 0, 2.3, 0.004))]), colored: false };
  { const l = []; for (let k = 0; k < 4; k++) cespo(l, -1.5 + k, 0.62 + (k % 2) * 0.04, 0, 0.66, 0.62, 0.42, 44, k + 3, 0.2); fine(13, l); fine(19, cespo([[bx(2, 0.5, 1, 0, 0, 0), '#a79d8c'], [bx(1.84, 0.03, 0.84, 0, 0.49, 0), '#54412f']], 0, 0.78, 0, 0.95, 0.4, 0.42, 70, 5, 0.16, ['#4a6833', '#567538', '#c2477a', '#d86a96'])); }   // siepe e aiuola fiorita
  fine(11, [[bx(3.3, 0.07, 1.5, 0, 2.42, -0.05), VE], [bx(3.4, 0.1, 0.06, 0, 2.4, 0.72), '#163528'], ...[[-1.55, -0.7], [1.55, -0.7], [-1.55, 0.35], [1.55, 0.35]].map(([x, z]) => [bx(0.07, 2.42, 0.07, x, 0, z), VE]),
    ...[0.36, 2.14].map((y) => [bx(3.1, 0.05, 0.05, 0, y, -0.7), VE]), ...[-0.52, 0.52].map((x) => [bx(0.04, 1.75, 0.04, x, 0.4, -0.7), VE]), [bx(3.1, 0.05, 0.012, 0, 1.25, -0.7), '#dfe7e8'], [bx(1.0, 1.72, 0.03, 1.03, 0.41, -0.7), '#cfd6d4'], [bx(0.04, 0.05, 1.05, -1.55, 0.36, -0.18), VE],   // il vetro non si disegna: restano il telaio e la fascia segnavetro
    [bx(2.0, 0.05, 0.36, -0.3, 0.44, -0.42), LEG], [bx(0.05, 0.44, 0.3, -1.1, 0, -0.42), FE], [bx(0.05, 0.44, 0.3, 0.5, 0, -0.42), FE],
    [palo(0.045, 0.045, 2.9, 2.0, 0, 0.6, 7), '#e2ad12'], [bx(0.5, 0.52, 0.04, 2.0, 2.4, 0.6), '#e2ad12'], [bx(0.36, 0.48, 0.05, 2.0, 1.15, 0.6), '#e2ad12']],
    [faccia('bus', 0.46, 0.46, 2.0, 2.66, 0.625), faccia('bus', 0.46, 0.46, 2.0, 2.66, 0.575, Math.PI), faccia('orari', 0.3, 0.42, 2.0, 1.39, 0.63), faccia('man2', 0.72, 1.3, 1.02, 1.3, -0.68)]);
  fine(TIPO0 + 16, [[palo(0.05, 0.05, 3.1, 0, 0, 0, 8), '#e2ad12'], [cyl(0.075, 0.09, 0.3, 0, 0, 0, 8), '#c4950c'], [bx(0.56, 0.6, 0.05, 0.3, 2.42, 0), '#e2ad12'], [bx(0.4, 0.52, 0.06, 0, 1.1, 0.04), '#c4950c']],
    [faccia('bus', 0.5, 0.52, 0.31, 2.72, 0.03), faccia('bus', 0.5, 0.52, 0.31, 2.72, -0.03, Math.PI), faccia('orari', 0.33, 0.45, 0, 1.36, 0.075)]);
  { const l = [], cerchio = (x, z) => at(new THREE.TorusGeometry(0.31, 0.022, 4, 12).rotateY(Math.PI / 2), x, 0.34, z);   // due bici alla rastrelliera
    for (let k = 0; k < 4; k++) l.push([bx(0.035, 0.62, 0.035, -0.66 + k * 0.44, 0, -0.45), GR], [bx(0.035, 0.62, 0.035, -0.66 + k * 0.44, 0, -0.75), GR]); l.push([bx(1.4, 0.035, 0.035, 0, 0.6, -0.45), GR], [bx(1.4, 0.035, 0.035, 0, 0.6, -0.75), GR]);
    for (const [x, c] of [[-0.44, '#2f6a86'], [0.42, '#8c2f2a']]) { l.push([cerchio(x, -0.52), '#1b1b1b'], [cerchio(x, 0.5), '#1b1b1b'], [at(obl(new THREE.BoxGeometry(0.035, 0.04, 0.66), 0.1), x, 0.72, 0.02), c], [at(obl(new THREE.BoxGeometry(0.035, 0.6, 0.035), 0.32), x, 0.52, 0.2), c], [at(obl(new THREE.BoxGeometry(0.035, 0.64, 0.035), -0.72), x, 0.52, -0.08), c], [at(obl(new THREE.BoxGeometry(0.035, 0.62, 0.035), -0.42), x, 0.62, -0.4), c], [bx(0.13, 0.05, 0.24, x, 0.86, 0.3), '#1b1b1b'], [bx(0.46, 0.03, 0.03, x, 0.95, -0.27), '#1b1b1b']); }
    fine(16, l); }
  fine(21, [[bx(0.34, 1.42, 0.26, 0, 0.06, 0), '#2f4a63'], [bx(0.42, 0.08, 0.34, 0, 0, 0), '#6b6e72'], [bx(0.4, 0.1, 0.32, 0, 1.48, 0), '#22384c'], [palo(0.025, 0.025, 0.8, 0, 1.55, -0.05, 6), GR], [bx(0.36, 0.36, 0.03, 0, 2.2, -0.05), '#a9acb0']], [faccia('tariffe', 0.27, 0.4, 0, 1.2, 0.135), faccia('P', 0.34, 0.34, 0, 2.38, -0.03)]);
  { const l = [], casso = (x, c, cc) => l.push([bx(1.1, 0.95, 0.9, x, 0.14, 0), c], [at(new THREE.CylinderGeometry(0.47, 0.47, 1.12, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.55, 1), x, 1.09, 0), cc], [bx(1.16, 0.07, 0.96, x, 1.05, 0), cc], ...[[-0.42, -0.32], [0.42, -0.32], [-0.42, 0.32], [0.42, 0.32]].map(([a, b]) => [bx(0.08, 0.14, 0.14, x + a, 0, b), '#1b1b1b']));
    casso(0, '#2f6d4f', '#25583f'); casso(1.28, '#5f6468', '#d9a514'); casso(-1.28, '#5f6468', '#2257a8'); fine(27, l); }
  fine(29, [[palo(0.045, 0.06, 8, 0, 0, 0, 7), '#d4d6d8'], [ciuffo(0.08, 0, 8.04, 0, 1, 1, 1, 0), '#c8a23a'], [cyl(0.16, 0.18, 0.16, 0, 0, 0, 8), CEM]], [0, Math.PI].map((r) => drappo('ban0', r)));
  function drappo(cel, r) {   // bandiera un po' mossa: tre pieghe
    const g = new THREE.PlaneGeometry(1.45, 0.95, 4, 1), p = g.attributes.position, uv = g.attributes.uv, dor = r > 0;
    for (let i = 0; i < p.count; i++) { const u = uv.getX(i); p.setZ(i, Math.sin(u * 5.2) * 0.13 * u * (dor ? -1 : 1)); p.setY(i, p.getY(i) - u * 0.14); }
    if (dor) for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i));
    g.computeVertexNormals(); const q = faccia(cel, 0, 0, dor ? -0.75 : 0.75, 0, 0, 0, g); if (dor) q.rotateY(Math.PI); return at(q, 0, 7.4, 0);
  }

  // ---- nuovi, nell'ordine di TIPI (tools/arredo.py)
  const testa = (z, y = 5.35) => [[cyl(0.27, 0.27, 0.16, 0, y, z, 14), FE], [cyl(0.13, 0.2, 0.05, 0, y + 0.16, z, 10), FE]], vetro = (z, y = 5.345, c = 'luce', r = 0.235) => faccia(c, 0, 0, 0, y, z, 0, new THREE.CircleGeometry(r, 12).rotateX(Math.PI / 2));
  F.push(() => [[[palo(0.06, 0.08, 7.5, 0, 0, 0, 8), FE], [cyl(0.061, 0.061, 0.03, 0, 7.5, 0, 8), FE], [bx(0.05, 0.05, 0.62, 0, 7.27, 0.3), FE], ...testa(0.68, 7.1), [bx(0.04, 0.04, 0.4, 0, 4.6, -0.2), FE], ...testa(-0.5, 4.43)], [vetro(0.68, 7.095), vetro(-0.5, 4.425)]]);   // 60 lampione a cilindro: testa alta sulla strada e una più bassa sul marciapiede
  F.push(() => [[[palo(0.06, 0.075, 5.9, 0, 0, 0, 8), FE], [cyl(0.24, 0.24, 0.5, 0, 0, 0, 12), CEM], [bx(0.05, 0.05, 1.3, 0, 5.52, 0), FE], ...testa(0.66), ...testa(-0.66)], [vetro(0.66), vetro(-0.66)]]);   // 61 lo stesso a due teste, su zoccolo di cemento
  F.push(() => [[[palo(0.07, 0.11, 9, 0, 0, 0, 8), '#a8acb0'], [bx(0.07, 0.07, 0.5, 0, 8.95, 0.22), '#a8acb0'], [at(obl(new THREE.BoxGeometry(0.34, 0.09, 0.8), -0.1), 0, 9.05, 0.75), '#8a8e92']], [at(faccia('luce', 0, 0, 0, 0, 0, 0, new THREE.PlaneGeometry(0.28, 0.6).rotateX(Math.PI / 2).rotateX(-0.1)), 0, 9.0, 0.77)]]);   // 62 alto, da lungomare
  const lant = (x, y, z) => [[[palo(0.17, 0.1, 0.42, x, y, z, 4).rotateY(0), '#e7c072'], [cyl(0.03, 0.22, 0.2, x, y + 0.42, z, 4), GH], [cyl(0.19, 0.19, 0.03, x, y + 0.41, z, 4), GH], [ciuffo(0.045, x, y + 0.66, z, 1, 1, 1, 0), GH], [cyl(0.11, 0.05, 0.05, x, y - 0.04, z, 4), GH], ...[0, 1, 2, 3].map((k) => { const a = k * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); return [tubo([[x + s * 0.1, y, z + c * 0.1], [x + s * 0.175, y + 0.42, z + c * 0.175]], 0.012, 3), GH]; })],
    [ambra(x, y, z)]];
  function ambra(x, y, z) { const g = new THREE.CylinderGeometry(0.172, 0.102, 0.41, 4, 1, true); return faccia('ambra', 0, 0, x, y + 0.21, z, 0, g); }
  const ghisa = [[cyl(0.24, 0.27, 0.22, 0, 0, 0, 8), '#8d8a82'], [cyl(0.13, 0.19, 0.62, 0, 0.22, 0, 8), GH], [cyl(0.15, 0.15, 0.05, 0, 0.84, 0, 8), GH], [palo(0.045, 0.085, 2.5, 0, 0.89, 0, 8), GH], [cyl(0.085, 0.085, 0.05, 0, 1.75, 0, 8), GH], [cyl(0.075, 0.05, 0.08, 0, 3.32, 0, 8), GH]];
  F.push(() => { const [l, f] = lant(0, 3.5, 0); return [[...ghisa, ...l], f]; });   // 63 lanterna in ghisa
  F.push(() => { const [l, f] = lant(-0.55, 3.35, 0), [m, h] = lant(0.55, 3.35, 0); return [[...ghisa, ...l, ...m, [bx(1.1, 0.05, 0.05, 0, 3.24, 0), GH], [ciuffo(0.07, 0, 3.5, 0, 1, 1.4, 1, 0), GH]], [...f, ...h]]; });   // 64 a due bracci
  F.push(() => { const [l, f] = lant(0, 3.45, 0.62); return [[...l, [bx(0.16, 0.42, 0.04, 0, 3.2, 0.02), GH], [tubo([[0, 3.25, 0.03], [0, 3.12, 0.32], [0, 3.38, 0.62]], 0.018, 5), GH], [bx(0.03, 0.03, 0.6, 0, 3.55, 0.32), GH]], f]; });   // 65 a parete (il muro sta a z = 0)
  F.push(() => { const s = [], y = 4.95;   // 66 segnale di attraversamento appeso al braccio curvo sopra la strada (che corre lungo x)
    return [[[palo(0.07, 0.09, 4.9, 0, 0, 0, 8), GR], [tubo([[0, 4.85, 0], [0, 5.45, 0.18], [0, 5.72, 0.8], [0, 5.74, 2.9]], 0.05, 6), GR], [cyl(0.15, 0.17, 0.3, 0, 0, 0, 8), '#7c8084'], [bx(0.1, 0.92, 0.92, 0, y - 0.46, 2.35), '#3b4046'], ...[2.05, 2.65].map((z) => [bx(0.03, 0.34, 0.03, 0, 5.4, z), FE])],
      [faccia('strisce', 0.86, 0.86, 0.055, y, 2.35, Math.PI / 2), faccia('strisce', 0.86, 0.86, -0.055, y, 2.35, -Math.PI / 2)]]; });
  F.push(() => [[[palo(0.1, 0.15, 8.1, 0, 0, 0, 8), '#a19d94'], [cyl(0.1, 0.1, 0.04, 0, 8.1, 0, 8), '#a19d94'], [bx(0.06, 0.12, 0.26, 0, 7.72, 0.1), FE]], []]);   // 67 palo dei cavi
  F.push(() => [[[palo(0.31, 0.29, 0.74, 0, 0.05, 0, 14), '#3a3d40'], [cyl(0.33, 0.33, 0.06, 0, 0, 0, 14), '#2c2f32'], [cyl(0.33, 0.33, 0.05, 0, 0.62, 0, 14), '#2c2f32'], [palo(0.31, 0.31, 0.2, 0, 0.83, 0, 14), '#33363a'], [cyl(0.14, 0.325, 0.12, 0, 1.03, 0, 14), '#2c2f32'], [bx(0.34, 0.14, 0.03, 0, 0.86, 0.3), '#0f1012']], []]);   // 68 cestino a colonna
  const erba = (l, n, w, y, r) => { for (let k = 0; k < n; k++) cespo(l, n > 1 ? -w / 2 + w * k / (n - 1) : 0, y + (k * 3 % 4) * 0.03, ((k * 5 % 3) - 1) * 0.06, r * (1.05 + (k * 7 % 5) * 0.07), r * 0.85, r * 0.95, 26, k + n, r * 0.42); return l; };
  F.push(() => [erba([[at(new THREE.CylinderGeometry(0.42, 0.36, 0.5, 10).scale(1, 1, 0.8), -0.55, 0.25, 0), CEM], [at(new THREE.CylinderGeometry(0.42, 0.36, 0.5, 10).scale(1, 1, 0.8), 0.55, 0.25, 0), CEM], [at(obl(new THREE.CylinderGeometry(0.475, 0.41, 0.5, 4, 1), 0, Math.PI / 4), 0, 0.25, 0).scale(1.7, 1, 1), CEM], [bx(1.5, 0.04, 0.46, 0, 0.47, 0), '#54412f']], 4, 1.3, 0.6, 0.3), []]);   // 69 fioriera di cemento
  F.push(() => { const l = [[cyl(0.3, 0.2, 0.42, 0, 0.03, 0, 12), TERRA], [cyl(0.335, 0.335, 0.08, 0, 0.42, 0, 12), '#b56444'], [cyl(0.29, 0.29, 0.02, 0, 0.49, 0, 10), '#54412f'], [cyl(0.27, 0.27, 0.03, 0, 0, 0, 12), '#8f4a31']]; cespo(l, 0, 0.88, 0, 0.38, 0.44, 0.38, 54, 2, 0.16); return [l, []]; });   // 70 vaso di terracotta
  F.push(() => [[[palo(0.13, 0.145, 0.62, 0, 0, 0, 10), '#d8d2c4'], [cyl(0.15, 0.15, 0.06, 0, 0.56, 0, 10), '#cbc4b4'], [at(new THREE.SphereGeometry(0.13, 10, 4, 0, 7, 0, Math.PI / 2), 0, 0.62, 0), '#d8d2c4']], []]);   // 71 paletto di pietra
  const paletto = (x) => [[palo(0.035, 0.035, 0.98, x, 0, 0, 7), VE], [ciuffo(0.045, x, 0.99, 0, 1, 0.9, 1, 1), VE], [cyl(0.05, 0.055, 0.05, x, 0, 0, 7), VE]];
  F.push(() => [[...paletto(0), [tubo([[0, 0.86, 0], [0.38, 0.64, 0], [0.75, 0.57, 0], [1.12, 0.64, 0], [1.5, 0.86, 0]], 0.014, 3), '#245844']], []]);   // 72 paletto verde e catena fino al prossimo (1,5 m verso +x)
  F.push(() => [paletto(0), []]);   // 73 l'ultimo della fila
  const arco = (c1, c2) => { const P = [[-0.4, 0, 0], [-0.4, 0.72, 0], [-0.36, 0.86, 0], [-0.22, 0.95, 0], [0.22, 0.95, 0], [0.36, 0.86, 0], [0.4, 0.72, 0], [0.4, 0, 0]], l = [], r = 0.03; for (let k = 0; k + 1 < P.length; k++) l.push([tubo([P[k], P[k + 1]], r, 6), c1]);
    if (c2) for (const s of [-1, 1]) { l.push([cyl(0.034, 0.034, 0.16, s * 0.4, 0.5, 0, 6), c2], [cyl(0.034, 0.034, 0.16, s * 0.4, 0.14, 0, 6), c2]); } if (c2) l.push([bx(0.2, 0.066, 0.066, 0, 0.917, 0), c2]); else l.push([bx(0.8, 0.04, 0.03, 0, 0.42, 0), c1]); return l; };
  F.push(() => [arco('#e9e9e4', '#c22a24'), []]);   // 74 archetto bianco e rosso
  F.push(() => [arco('#dfe0db', null), []]);        // 75 archetto bianco
  // 76 transenna. Ne esistono più versioni, scelte dal posto (VAR qui sotto): a sbarre senza pannelli, coi disegni, e solo ogni tanto con le scritte
  const TV = '#4d5a55', telaio = () => [...[-1.02, 0, 1.02].map((x) => [bx(0.06, 1.12, 0.06, x, 0, 0), TV]), ...[0.16, 0.98].map((y) => [bx(2.04, 0.05, 0.05, 0, y, 0), TV])], pannelli = (a, b, c, d) => [[...telaio(), ...[-0.51, 0.51].map((x) => [bx(0.92, 0.74, 0.025, x, 0.22, 0), '#d8d8d2'])],
    [faccia(a, 0.88, 0.66, -0.51, 0.59, 0.016), faccia(b, 0.88, 0.66, 0.51, 0.59, 0.016), faccia(c, 0.88, 0.66, 0.51, 0.59, -0.016, Math.PI), faccia(d, 0.88, 0.66, -0.51, 0.59, -0.016, Math.PI)]], sbarre = () => [[...telaio(), ...Array.from({ length: 14 }, (_, k) => [bx(0.02, 0.8, 0.02, -0.95 + k * 0.146, 0.18, 0), TV])], []];
  F.push(sbarre);
  F.push(() => [[[bx(1.36, 1.98, 0.12, 0, 0.62, 0), VE], [bx(1.1, 0.12, 0.1, 0, 2.6, 0), VE], [palo(0.05, 0.05, 0.62, -0.5, 0, 0, 7), VE], [palo(0.05, 0.05, 0.62, 0.5, 0, 0, 7), VE]], [faccia('man0', 1.2, 1.8, 0, 1.61, 0.063), faccia('man1', 1.2, 1.8, 0, 1.61, -0.063, Math.PI)]]);   // 77 pannello a cornice
  F.push(() => [[[bx(0.72, 1.16, 0.34, 0, 0.08, 0), '#4f6b58'], [bx(0.78, 0.06, 0.4, 0, 1.24, 0), '#44604d'], [bx(0.8, 0.1, 0.4, 0, 0, 0), '#8d8a82'], [bx(0.012, 1.02, 0.01, 0, 0.14, 0.172), '#33493b'], [bx(0.03, 0.14, 0.02, 0.07, 0.68, 0.178), '#22302a']], []]);   // 78 armadietto elettrico
  F.push(() => [[[cyl(0.1, 0.1, 0.6, 0, 0, 0, 12), '#9b9fa3'], [cyl(0.102, 0.102, 0.05, 0, 0.44, 0, 12), '#e8e6da'], [cyl(0.105, 0.105, 0.03, 0, 0.6, 0, 12), '#5b5f63'], [cyl(0.17, 0.17, 0.02, 0, 0, 0, 12), '#5b5f63']], []]);   // 79 pilomat
  VIE.forEach((v, i) => F.push(() => {   // 80-85 frecce verso +x, ognuna alla sua altezza: più cartelli stanno sullo stesso palo
    const y = 2.45 + (i % 4) * 0.34, s = new THREE.Shape(), w = 1.25, h = 0.3; s.moveTo(-0.12, 0); s.lineTo(w - 0.16, 0); s.lineTo(w, h / 2); s.lineTo(w - 0.16, h); s.lineTo(-0.12, h); s.closePath();
    const viso = (dietro) => { const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv, p = g.attributes.position; for (let q = 0; q < uv.count; q++) { const u = (p.getX(q) + 0.12) / (w + 0.12); uv.setXY(q, dietro ? 1 - u : u, p.getY(q) / h); }
      if (dietro) { const I = g.index.array; for (let q = 0; q < I.length; q += 3) [I[q], I[q + 1]] = [I[q + 1], I[q]]; g.computeVertexNormals(); } return faccia('via' + i, 0, 0, 0, y, dietro ? 0.018 : 0.052, 0, g); };
    return [[[palo(0.032, 0.032, 3.85, 0, 0, 0, 6), GR], [at(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), 0, y, 0.02), '#a9acb0']], [viso(false), viso(true)]]; }));
  F.push(() => [[[palo(0.045, 0.06, 8.2, 0, 0, 0, 7), '#d4d6d8'], [cyl(0.16, 0.18, 0.16, 0, 0, 0, 8), CEM]], [0, Math.PI].map((r) => drappo('ban2', r))]);   // 86 pennone del lungomare
  F.push(() => [[[palo(0.045, 0.06, 8.2, 0, 0, 0, 7), '#d4d6d8'], [cyl(0.16, 0.18, 0.16, 0, 0, 0, 8), CEM]], []]);   // 87 pennone nudo
  F.push(() => [pan([], 1.7).concat([[bx(0.06, 0.24, 0.42, -0.86, 0.42, -0.02), FE], [bx(0.06, 0.24, 0.42, 0.86, 0.42, -0.02), FE]]), []]);   // 88 panchina coi braccioli
  F.push(() => [[[palo(0.05, 0.065, 4.25, 0, 0, 0, 8), FE], [bx(0.05, 0.05, 0.3, 0, 4.1, 0.14), FE], ...testa(0.32, 3.95)], [vetro(0.32, 3.945)]]);   // 89 lo stesso lampione, basso, per piazzette e aiuole
  F.push(() => [erba([[bx(0.72, 0.5, 0.72, 0, 0, 0), CEM], [bx(0.8, 0.07, 0.8, 0, 0.44, 0), '#b9b5a8'], [bx(0.62, 0.02, 0.62, 0, 0.5, 0), '#54412f']], 3, 0.4, 0.68, 0.3), []]);   // 90 cassetta quadrata di cemento con la pianta
  F.forEach((f, i) => { const [l, fa] = f(); fine(A0 + i, l, fa); });
  [['tra0', 'tra4', 'tra5', 'tra2'], ['tra5', 'tra2', 'tra0', 'tra4'], ['tra4', 'tra1', 'tra3', 'tra0']].forEach((q, i) => fine(VAR[76][i + 2], ...pannelli(...q)));
  [['man2', 'man3'], ['man3', 'man0'], ['man1', 'man2']].forEach(([a, b], i) => fine(VAR[77][i + 1], [[bx(1.36, 1.98, 0.12, 0, 0.62, 0), VE], [bx(1.1, 0.12, 0.1, 0, 2.6, 0), VE], [palo(0.05, 0.05, 0.62, -0.5, 0, 0, 7), VE], [palo(0.05, 0.05, 0.62, 0.5, 0, 0, 7), VE]], [faccia(a, 1.2, 1.8, 0, 1.61, 0.063), faccia(b, 1.2, 1.8, 0, 1.61, -0.063, Math.PI)]));
}

// versioni dello stesso oggetto: il tipo nei dati (e gli urti) resta quello, il disegno lo sceglie il posto (chi sta in fila entro 12 m ha lo stesso)
const VAR = { 76: [76, 76, 176, 177, 178], 77: [77, 179, 180, 181] };
const veste = (o) => { const v = VAR[o[3]]; if (!v) return o[3]; const h = Math.sin(Math.floor(o[0] / 12) * 12.9898 + Math.floor(o[1] / 12) * 78.233) * 43758.5453; return v[Math.floor((h - Math.floor(h)) * v.length)]; };
// abbattibili: [modo, raggio d'urto, rallentamento, metà altezza, lunghezza]; fioriere, pali dei cavi, pannelli e paletti di pietra fermano
export function arredoUrti(B) {
  const S = (k, ...v) => { B[A0 + k] = v; };
  S(0, 'topple', 0.17, 0.05, 0, 7.5); S(1, 'topple', 0.25, 0.06, 0, 5.9); S(2, 'topple', 0.2, 0.06, 0, 9); S(3, 'topple', 0.24, 0.05, 0, 4.1); S(4, 'topple', 0.24, 0.05, 0, 4); S(6, 'topple', 0.17, 0.05, 0, 5.7);
  S(8, 'fly', 0.33, 0.03, 0.5, 0); S(10, 'fly', 0.32, 0.03, 0.4, 0); S(12, 'topple', 0.1, 0.01, 0, 1); S(13, 'topple', 0.1, 0.01, 0, 1); S(14, 'topple', 0.34, 0.015, 0, 1); S(15, 'topple', 0.34, 0.015, 0, 1); S(16, 'fly', 0.42, 0.03, 0.5, 0, 0.55); S(18, 'fly', 0.38, 0.05, 0.6, 0);
  for (let k = 20; k < 26; k++) S(k, 'topple', 0.12, 0.02, 0, 3.8); S(26, 'topple', 0.13, 0.03, 0, 8); S(27, 'topple', 0.13, 0.03, 0, 8); S(28, 'fly', 0.8, 0.04, 0.4, 0); S(29, 'topple', 0.16, 0.05, 0, 4.2);
}
export const ARREDO_FERMI = { 67: 0.17, 69: 0.55, 71: 0.16, 77: 0.45, 79: 0.12, 90: 0.42 };   // tipo -> raggio
// cartelli appesi a un palo vero (tools/arredo.py li mette a 10 cm dal suo asse): fuori di quanto è grosso il palo lassù, se no gli passa davanti
const GROSSO = { 0: 0.092, 30: 0.15, 60: 0.075, 61: 0.072, 62: 0.1, 67: 0.138 }, APPESI = new Set([3, 4, 5, 6, 7, 8, 9, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42]);
export function appendi(L) {
  const pali = L.filter((o) => GROSSO[o[3]]); if (!pali.length) return;
  for (const o of L) if (APPESI.has(o[3])) for (const q of pali) {
    const f = (o[0] - q[0]) * Math.sin(o[2]) + (o[1] - q[1]) * Math.cos(o[2]), d = GROSSO[q[3]] + 0.012 - f;
    if (Math.abs(f - 0.1) < 0.012 && Math.abs(Math.hypot(o[0] - q[0], o[1] - q[1]) - 0.1) < 0.012) { if (d > 0) { o[0] += Math.sin(o[2]) * d; o[1] += Math.cos(o[2]) * d; } break; }
  }
}
// lampade di ogni tipo di lampione: [x, y, z nel sistema del palo, raggio della macchia a terra, forza]
export const LAMPADE = { 0: [[0, 6.25, 1.3, 11, 0.8]], 30: [[0, 8.1, 0, 19, 0.9]], 60: [[0, 7.05, 0.68, 12, 0.75], [0, 4.4, -0.5, 6, 0.45]], 61: [[0, 5.3, 0.66, 9, 0.6], [0, 5.3, -0.66, 9, 0.6]], 62: [[0, 8.95, 0.8, 15, 0.8]], 63: [[0, 3.7, 0, 7.5, 0.65]], 64: [[0, 3.6, 0, 9, 0.75]], 65: [[0, 3.65, 0.62, 7, 0.6]], 89: [[0, 3.95, 0.32, 7, 0.65]] };

// ---- la mesh unica
let MAT = null, TIPI = null; const OLD = new Set();
function materiale() {
  if (MAT) return MAT;
  MAT = new THREE.MeshLambertMaterial({ map: _at }); MAT.name = 'arredo';
  MAT.onBeforeCompile = (sh) => { sh.uniforms.uGlow = DN.u.uGlow; sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uGlow * step( vMapUv.y, ${ACCESO.toFixed(5)} ) * 0.85;`); };   // di notte lampade e segnali luminosi sono accesi
  MAT.customProgramCacheKey = () => 'arredo'; return MAT;
}
const _c = new THREE.Color(), colore = (r, g, b) => { const h = _c.setRGB(r, g, b).getHex(); let i = _pal.get(h); if (i === undefined) { i = _pn < PAL[2] * PAL[3] ? _pn++ : 0; _pal.set(h, i); } return i; };
const uvCol = (i) => [(PAL[0] + (i % PAL[2]) * PC + PC / 2) / N, 1 - (PAL[1] + Math.floor(i / PAL[2]) * PC + PC / 2) / N];
// tutti i tipi ridotti a [posizioni, normali, uv]: i colori dei vertici diventano quadretti della tavolozza, i vecchi cartelli stanno nel primo quarto dell'atlante
export function prepara(pg) {
  if (TIPI) return; TIPI = []; let vecchi = null;
  for (const k in pg) {
    const P = [], M = [], U = []; let h = 0;
    for (const { geo, mat } of pg[k]) {
      const g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position.array, m = g.attributes.normal.array, c = g.attributes.color, u = g.attributes.uv; if (mat && mat.map && mat !== 'arredo') vecchi = mat.map.image;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); M.push(m[i]); }
      for (let i = 0; i < p.length / 3; i++) { h = Math.max(h, p[i * 3 + 1]); if (mat === 'arredo') U.push(u.getX(i), u.getY(i)); else if (mat && mat.map) U.push(u.getX(i) / 2, 0.5 + u.getY(i) / 2); else if (c) U.push(...uvCol(colore(c.getX(i), c.getY(i), c.getZ(i)))); else U.push(...uvCol(colore(1, 1, 1))); }
    }
    TIPI[k] = { ...unici(P, M, U), lv: h > 2.75 ? 0 : h > 1.25 ? 1 : 2 };   // livello: 0 si vede sempre, 1 fino a 260 m, 2 fino a 140 m
  }
  colore(...CAVO); colore(...PLAF); _at = atlante(vecchi);
}
// i vertici uguali una volta sola, coi triangoli in un indice: meno di metà della memoria e dei conti
function unici(P, M, U) {
  const V = new Map(), p = [], n = [], u = [], I = new Uint16Array(P.length / 3);
  for (let i = 0; i < I.length; i++) { const a = P.slice(i * 3, i * 3 + 3), b = M.slice(i * 3, i * 3 + 3), c = U.slice(i * 2, i * 2 + 2), k = a.map((q) => Math.round(q * 1e4)) + '|' + b.map((q) => Math.round(q * 100)) + '|' + c; let w = V.get(k); if (w === undefined) { V.set(k, w = p.length / 3); p.push(...a); n.push(...b); u.push(...c); } I[i] = w; }
  return { p: new Float32Array(p), n: new Float32Array(n), u: new Float32Array(u), i: I };
}
const CAVO = [0.018, 0.02, 0.022], PLAF = [0.045, 0.05, 0.055], M3 = new THREE.Matrix3(), VUOTO = { needsUpdate: false };

// oggetti: [x, z, angolo, tipo, ..., _y quota, _b abbattibile]; cavi: tratti già nel mondo { p, n, u }
export class Fuso {
  constructor(list, extra, box) {
    const L = list.filter((o) => TIPI[o[3]] && TIPI[o[3]].p.length).map((o) => [o, TIPI[veste(o)]]).sort((a, b) => a[1].lv - b[1].lv); let nv = extra ? extra.p.length / 3 : 0, ni = nv; for (const [, T] of L) { nv += T.p.length / 3; ni += T.i.length; }
    const P = this.P = new Float32Array(nv * 3), Q = this.Q = new Int8Array(nv * 4), U = new Uint16Array(nv * 2), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); this.lv = [0, 0, 0]; this.it = [];
    let v = 0, w0 = 0; const uv = (S) => { for (let i = 0; i < S.length; i++) U[v * 2 + i] = Math.round(Math.min(1, Math.max(0, S[i])) * 65535); };
    if (extra) { P.set(extra.p); this.tesi = extra.p.length / 3; for (let i = 0; i < extra.n.length / 3; i++) for (let e = 0; e < 3; e++) Q[i * 4 + e] = Math.round(extra.n[i * 3 + e] * 127); uv(extra.u); v = w0 = extra.p.length / 3; for (let i = 0; i < v; i++) I[i] = i; this.lv.fill(w0); }
    for (const [o, T] of L) {
      const s = Math.sin(o[2]), c = Math.cos(o[2]), n = T.p.length / 3; uv(T.u);
      for (let i = 0; i < n; i++) { const x = T.p[i * 3], z = T.p[i * 3 + 2], w = v + i; P[w * 3] = o[0] + x * c + z * s; P[w * 3 + 1] = o._y + T.p[i * 3 + 1]; P[w * 3 + 2] = o[1] - x * s + z * c;
        const a = T.n[i * 3], b = T.n[i * 3 + 2]; Q[w * 4] = Math.round((a * c + b * s) * 127); Q[w * 4 + 1] = Math.round(T.n[i * 3 + 1] * 127); Q[w * 4 + 2] = Math.round((-a * s + b * c) * 127); }
      const k = this.it.push([T, v, o._b || null, o[0], o[1], o._y]) - 1; for (let i = 0; i < T.i.length; i++) I[w0 + i] = v + T.i[i]; v += n; w0 += T.i.length; for (let q = T.lv; q < 3; q++) this.lv[q] = w0;
      const b = o._b; if (b) { b.parts.push([this, k]); b.p0 = new THREE.Vector3(o[0], o._y, o[1]); b.q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o[2]); b.s0 = new THREE.Vector3(1, 1, 1); }
    }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 15;
    const m = this.mesh = new THREE.Mesh(g, materiale()), lv = this.lv, D = { p: new THREE.Vector3() }; m.name = 'arredo'; m.userData.fuso = this; m.castShadow = lv[0] > 0; m.receiveShadow = true; this.instanceMatrix = VUOTO;
    m.onBeforeShadow = () => g.setDrawRange(0, lv[0]);   // l'ombra la fanno solo pali, pensiline e lampade
    m.onBeforeRender = (r, s, cam) => { D.p.setFromMatrixPosition(cam.matrixWorld); const dx = Math.max(box[0] - D.p.x, 0, D.p.x - box[2]), dz = Math.max(box[1] - D.p.z, 0, D.p.z - box[3]), d = Math.hypot(dx, dz, Math.max(0, D.p.y - g.boundingSphere.center.y - 60)); g.setDrawRange(0, lv[d < 140 ? 2 : d < 260 ? 1 : 0]); };
  }
  // quanto è largo l'oggetto k attorno al suo piede, e quanto alto (gt71, js/contatto.js)
  raggio(k) { const T = this.it[k][0]; if (T.lato === undefined) { let r = 0, a = 0, b = 0; for (let i = 0; i < T.p.length; i += 3) { r = Math.max(r, Math.hypot(T.p[i], T.p[i + 2])); a = Math.max(a, T.p[i + 1]); b = Math.min(b, T.p[i + 1]); } T.lato = r; T.alto = a; T.basso = b; } return T.lato; }
  // stessa firma di InstancedMesh: la usa updateDebris (js/world.js) quando un oggetto viene abbattuto
  setMatrixAt(k, M) {
    const [T, v] = this.it[k], e = M.elements, P = this.P, Q = this.Q, n = T.p.length / 3, G = this.g.attributes; M3.setFromMatrix4(M); const r = M3.elements;
    for (let i = 0; i < n; i++) { const x = T.p[i * 3], y = T.p[i * 3 + 1], z = T.p[i * 3 + 2], w = (v + i) * 3, q = (v + i) * 4, a = T.n[i * 3], b = T.n[i * 3 + 1], c = T.n[i * 3 + 2];
      P[w] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[w + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[w + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      Q[q] = Math.round((r[0] * a + r[3] * b + r[6] * c) * 127); Q[q + 1] = Math.round((r[1] * a + r[4] * b + r[7] * c) * 127); Q[q + 2] = Math.round((r[2] * a + r[5] * b + r[8] * c) * 127); }
    G.position.addUpdateRange(v * 3, n * 3); G.normal.addUpdateRange(v * 4, n * 4); G.position.needsUpdate = G.normal.needsUpdate = true;
  }
}

// ---- cavi: [xa, za, ya, xb, zb, yb, freccia, [frazioni delle lampade]]. Catenaria sottile a tre facce, lampada a disco appesa
export function cavi(L, luci, terra) {
  if (!L || !L.length) return null; const P = [], M = [], U = [], CC = uvCol(colore(...CAVO)), CP = uvCol(colore(...PLAF)), LU = uvIn(C.luce, 0.5, 0.5);
  const tr = (a, b, c, u) => { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1; P.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { M.push(n[0] / l, n[1] / l, n[2] / l); U.push(...u); } };
  for (const [xa, za, ya, xb, zb, yb, fr, fz] of L) {
    const dx = xb - xa, dz = zb - za, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, r = 0.014, S = Math.max(4, Math.min(10, Math.round(l / 3))), A = (f) => [xa + dx * f, ya + (yb - ya) * f - fr * 4 * f * (1 - f), za + dz * f], E = [[r, -r * 0.6], [-r, -r * 0.6], [0, r]];
    for (let k = 0; k < S; k++) { const a = A(k / S), b = A((k + 1) / S); for (let q = 0; q < 3; q++) { const [o0, h0] = E[q], [o1, h1] = E[(q + 1) % 3], V = (p, o, h) => [p[0] + nx * o, p[1] + h, p[2] + nz * o]; tr(V(a, o0, h0), V(b, o1, h1), V(b, o0, h0), CC); tr(V(a, o0, h0), V(a, o1, h1), V(b, o1, h1), CC); } }
    for (const f of fz || []) {
      const [x, y, z] = A(f), n = 10, R = 0.27, y0 = y - 0.4, V = (k, rr, h) => { const a = k * Math.PI * 2 / n; return [x + Math.cos(a) * rr, y0 + h, z + Math.sin(a) * rr]; };
      for (let k = 0; k < n; k++) { tr(V(k, R, 0), V(k, R * 0.8, 0.15), V(k + 1, R, 0), CP); tr(V(k + 1, R, 0), V(k, R * 0.8, 0.15), V(k + 1, R * 0.8, 0.15), CP); tr(V(k, R * 0.8, 0.15), [x, y0 + 0.24, z], V(k + 1, R * 0.8, 0.15), CP); tr(V(k, R * 0.92, 0.01), V(k + 1, R * 0.92, 0.01), [x, y0 - 0.05, z], LU); }
      for (const [a, b] of [[0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]]) { const c = [x + a, y0 + 0.2, z + b], d = [x + b, y0 + 0.2, z - a], e = [x + b, y, z - a], g = [x + a, y, z + b]; tr(c, g, d, CP); tr(d, g, e, CP); }
      const gy = terra(x, z), q = [x, y0 - 0.1, z, gy, Math.min(13, 5 + (y0 - gy) * 1.1), 0.85]; q.g = [dx / l, dz / l, 2]; luci.push(q);   // g: il cavo attraversa la via (js/luce.js)
    }
  }
  return { p: P, n: M, u: U };
}
