// Elaborazioni che si vedono (gt58): altezza, cerchi, vetri scuri, alettone, scarichi, luci sotto la scocca. I conti e i prezzi sono in
// js/tuning.js. applyLook() si può richiamare quante volte si vuole sullo stesso modello (anteprima in officina, riparazione, vernice):
// cambia solo quello che è diverso e con {} torna tutto di serie. Le geometrie sono una per forma e stadio, le vernici quelle del
// veicolo: niente shader nuovi da compilare. L'altezza: tutto il modello scende di rideY (chi lo posiziona somma M.rideY alla quota) e
// le ruote salgono di altrettanto, così restano a terra e chi è seduto dentro scende con la scocca.
import * as THREE from 'three';
import { VEHICLES, wheelGeo } from './vehicles.js?v=gt100';
import { autoDi, attDi, assettoDi, corsaDi, ruotaAuto, quandoAuto, quandoCerchi, chiediCerchi } from './auto.js?v=gt100';   // (gt64) punti di attacco delle forme disegnate
import { lin, GLASS, GLASS_T, CAR_MAT1 } from './models.js?v=gt100';
import { cleanTune, RIMS, NEON, FLAME, DISEGNI } from './tuning.js?v=gt100';

const HERO = { L: 4.22, W: 0.89, hr: 1.4, yD: 1.0, eC: 0.52, eD: 0.1, y0: 0.2, spoiler: 'roof' };   // la Maestrale (js/models.js) nella forma delle altre

// ---------------------------------------------------------------- pezzi: elenco di [geometria, colore, pm] → geometria per la vernice dei veicoli
function merge(L) {
  const Q = L.map(([g, hex, pm]) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return [q, lin(hex), pm || 0]; }), n = Q.reduce((s, [q]) => s + q.attributes.position.count, 0);
  const p = new Float32Array(n * 3), nr = new Float32Array(n * 3), c = new Float32Array(n * 3), pm = new Float32Array(n); let o = 0;
  for (const [q, k, m] of Q) { const cnt = q.attributes.position.count; p.set(q.attributes.position.array, o * 3); nr.set(q.attributes.normal.array, o * 3); for (let i = o; i < o + cnt; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; pm[i] = m; } o += cnt; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('pm', new THREE.BufferAttribute(pm, 1)); return g;
}
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const tube = (r, l, x, y, z) => new THREE.CylinderGeometry(r, r, l, 14).rotateX(Math.PI / 2).translate(x, y, z);
// pala dell'alettone: un profilo sottile, bordo davanti tondo e dietro rialzato
function blade(w, chord, th, x, y, z, rake = 0.16) {
  const s = new THREE.Shape(), c = chord / 2; s.moveTo(c, 0); s.quadraticCurveTo(c * 1.02, th, c * 0.4, th * 0.9); s.lineTo(-c, th * 1.9); s.lineTo(-c, th * 1.5); s.lineTo(c * 0.4, -th * 0.35); s.quadraticCurveTo(c, -th * 0.4, c, 0);
  return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2).rotateX(-rake).translate(x, y, z);
}
const DONE = new Map(), once = (k, f) => { let g = DONE.get(k); if (!g) { g = f(); DONE.set(k, g); } return g; };
const BLACK = '#101113';
// alettone: sul bordo del tetto delle due volumi, sul baule delle altre; dove ce n'è già uno di serie va più in alto
function wingGeo(P, st, at = null, serie = null) {
  if (at) return st < 2 && serie ? labbro(serie) : alaSu(at, st, P);
  const W = P.W, R = -P.L / 2, hatch = P.eD < 0.3, L = [];
  const y = hatch ? P.hr : P.yD, z = hatch ? R + P.eC - 0.02 : R + 0.2, up = P.spoiler === 'wing' ? 0.17 : P.spoiler ? 0.05 : 0;
  const w = hatch ? W * (st > 1 ? 1.5 : 1.28) : W * (st > 1 ? 1.84 : 1.6), h = up + (st > 1 ? (hatch ? 0.11 : 0.28) : (hatch ? 0.035 : 0.07)), ch = st > 1 ? (hatch ? 0.25 : 0.3) : 0.22, zz = z - (hatch ? (st > 1 ? 0.12 : 0.08) : st > 1 ? 0.04 : 0);
  L.push([blade(w, ch, 0.018, 0, y + h, zz, st > 1 ? 0.2 : 0.12), st > 1 ? BLACK : '#ffffff', st > 1 ? 0 : 1]);
  const px = w * (hatch ? 0.32 : 0.3), foot = y - 0.05, zp = zz + (hatch ? st > 1 ? 0.1 : 0.07 : 0.03);   // l'ala sta a sbalzo dietro il tetto, i piedi sul tetto (gt65)
  for (const s of [1, -1]) {
    L.push([box(0.03, y + h - foot, st > 1 ? 0.14 : 0.1, s * px, (y + h + foot) / 2, zp), BLACK]);
    if (st > 1) L.push([box(0.016, hatch ? 0.13 : 0.17, hatch ? 0.3 : 0.36, s * w / 2, y + h + 0.01, zz - 0.01, -0.1), '#ffffff', 1]);   // paratie laterali del colore dell'auto
  }
  if (st > 1) L.push([blade(w * 0.98, 0.12, 0.012, 0, y + h + 0.075, zz - 0.14, 0.5), BLACK]);   // secondo profilo
  return merge(L);
}
// (gt64) primo stadio sulle forme che hanno già il loro labbro di serie: lo stesso, più lungo e rialzato in coda, del colore dell'auto. Così
// segue il bordo del tetto al millimetro
function labbro(serie) {
  const g = serie.toNonIndexed(), p = g.attributes.position.array, c = g.attributes.color.array, m = g.attributes.pm.array; let z0 = -1e9, z1 = 1e9; for (let i = 2; i < p.length; i += 3) { z0 = Math.max(z0, p[i]); z1 = Math.min(z1, p[i]); }
  for (let i = 0; i < p.length; i += 3) { const u = Math.max(0, (z0 - p[i + 2]) / (z0 - z1)); p[i + 2] -= u * 0.075; p[i + 1] += 0.004 + u * u * 0.045; c[i] = c[i + 1] = c[i + 2] = 1; m[i / 3] = 1; }
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
// (gt64) alettone di una forma disegnata, sul punto dichiarato dal file: p punto d'appoggio di lato, n normale della lamiera, largo e corda
// massimi. I piedi seguono la pendenza e affondano di tre centimetri, perché dietro il tetto scende più della sua pendenza lì; il labbro (stadio 1) prolunga il tetto, l'ala vera sta alta
function alaSu(at, st, P) {
  const L = [], [px, py, pz] = at.p, inc = -Math.atan2(at.n[2], at.n[1]), tetto = at.id === 'tetto', w = Math.min(at.largo, 2 * P.W * (tetto ? 0.72 : 0.92)) * (st > 1 ? 1 : 0.94), ch = Math.min(at.corda * (st > 1 ? 1.05 : 0.9), 0.32);
  const h = st > 1 ? (tetto ? 0.13 : 0.27) : (tetto ? 0.03 : 0.07), z = pz - (tetto ? ch * (st > 1 ? 0.35 : 0.42) : 0.02), giu = (q) => py + (q - pz) * Math.tan(inc);   // giu: quota della lamiera lungo z
  L.push([blade(w, ch, 0.018, 0, py + h, z, st > 1 ? 0.18 : 0.1 + inc * 0.5), st > 1 ? BLACK : '#ffffff', st > 1 ? 0 : 1]);
  for (const s of [1, -1]) {
    const zp = pz + 0.01, d = st > 1 ? 0.13 : 0.09, piede = box(0.026, 1, d, s * Math.min(px, w * 0.36), 0, zp), q = piede.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) > 0 ? py + h : giu(q.getZ(i)) - 0.03);   // (gt67) il sotto è di sbieco come la lamiera: sui tetti che scendono in fretta un angolo finiva nell'abitacolo
    L.push([piede, BLACK]);
    if (st > 1) L.push([box(0.016, tetto ? 0.13 : 0.17, ch * 1.2, s * w / 2, py + h + 0.01, z - 0.01, -0.1), '#ffffff', 1]);
  }
  if (st > 1) L.push([blade(w * 0.98, ch * 0.42, 0.012, 0, py + h + 0.07, z - ch * 0.5, 0.5), BLACK]);
  return merge(L);
}
// dove escono i gas: [x, y, z] nel sistema del modello (z indietro). Serve anche alle fiammate (js/main.js). Le elettriche: da nessuna parte
export function exhaustOf(veh, tune) {
  const v = VEHICLES[veh], P = v.P, st = (tune && tune.sca) || 0; if (v.ev) return [];
  if (v.two) { const zR = -P.L / 2 + P.ra; return P.k === 'naked' || P.k === 'sport' || P.k === 'enduro' ? [[0.19, P.k === 'sport' ? 0.76 : 0.51, zR - (st ? 0.16 : 0.08)]] : [[0.163, 0.33, zR - (st ? 0.24 : 0.2)]]; }
  if (v.hero) return st > 1 ? [[-0.54, 0.3, -2.16], [0.54, 0.3, -2.16]] : [[-0.54, 0.3, -2.14]];
  if (autoDi(P)) { const U = attDi(v).sca; if (U.length > 1) return U.map((u) => u.p); if (U.length) { const [a, b, c] = U[0].p; return st > 1 ? [[-Math.abs(a), b, c], [Math.abs(a), b, c]] : [[a, b, c]]; } }   // i terminali del modello: tutti quelli che ha; se ne ha uno solo, dal secondo stadio anche il gemello
  const y = P.y0 + 0.07, z = -P.L / 2 - 0.03, x = P.W * 0.58; return st > 1 ? [[-x, y, z], [x, y, z]] : [[-x, y, z]];
}
function pipeGeo(v, st) {
  const P = v.P, L = [], ST = st > 2 ? '#8a6a3c' : '#c9ccd1';
  if (v.two) {   // silenziatore nuovo sopra quello di serie: lucido, nero, brunito
    const zR = -P.L / 2 + P.ra, moto = P.k === 'naked' || P.k === 'sport' || P.k === 'enduro', y1 = P.k === 'sport' ? 0.75 : 0.5;
    const a = moto ? [0.18, 0.4 + (y1 - 0.4) * 0.5, (0.05 + zR - 0.05) / 2] : [0.14, 0.27, zR + 0.05], b = moto ? [0.19, y1 + 0.012, zR - 0.15] : [0.163, 0.33, zR - 0.23], r = moto ? 0.066 : 0.05;
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const cy = (rr, ll, at) => new THREE.CylinderGeometry(rr, rr * 0.92, ll, 14).applyQuaternion(q).translate(...A.clone().lerp(B, at).toArray());
    L.push([cy(r, l, 0.5), st === 2 ? '#1a1b1e' : ST], [cy(r * 1.08, 0.035, 0.06), '#c9ccd1'], [cy(r * 1.08, 0.035, 0.93), '#c9ccd1'], [cy(r * 0.6, 0.01, 1.005), '#050505']); return merge(L);
  }
  const B = exhaustOf(v.i, { sca: st }), serie = autoDi(P) ? attDi(v).sca[0] : null, due = st > 2 && B.every((a) => B.every((b) => a === b || Math.abs(a[0] - b[0]) < 0.01 || Math.abs(a[0] - b[0]) > 0.2));   // terminali doppi solo se fra una bocca e l'altra ci stanno
  for (const [x, y, z] of B) for (const dx of due ? [-0.052, 0.052] : [0]) {
    const r = due ? 0.043 : Math.max(0.052, serie ? serie.r + 0.004 : 0); L.push([tube(r, 0.26, x + dx, y, z + 0.12), ST], [tube(r * 0.78, 0.262, x + dx, y, z + 0.12), '#040404']);
  }
  return merge(L);
}

// ---------------------------------------------------------------- luce sotto la scocca: una macchia di luce sull'asfalto (niente luci vere)
let GLOW = null; const NEONM = new Map();
function neonMat(i) {
  let m = NEONM.get(i); if (m) return m;
  if (!GLOW) {   // un rettangolo sfumato, più forte lungo i bordi (i tubi stanno sotto le fiancate)
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), D = g.createImageData(64, 128);
    for (let j = 0; j < 128; j++) for (let k = 0; k < 64; k++) {
      const u = Math.abs((k + 0.5) / 32 - 1), w = Math.abs((j + 0.5) / 64 - 1), du = Math.max(0, u - 0.56) / 0.44, dw = Math.max(0, w - 0.76) / 0.24, d = Math.min(1, Math.hypot(du, dw));
      const out = (1 - d) ** 2.2, inn = u < 0.56 && w < 0.76 ? 0.5 + 0.5 * Math.max((u / 0.56) ** 3, (w / 0.76) ** 6) : 1, a = Math.round(255 * out * inn), o = (j * 64 + k) * 4; D.data[o] = D.data[o + 1] = D.data[o + 2] = a; D.data[o + 3] = 255;
    }
    g.putImageData(D, 0, 0); GLOW = new THREE.CanvasTexture(c); GLOW.colorSpace = THREE.SRGBColorSpace;
  }
  m = new THREE.MeshBasicMaterial({ map: GLOW, color: new THREE.Color(NEON[i][1]).multiplyScalar(i === 2 ? 0.6 : 1), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); NEONM.set(i, m); return m;
}
const neonGeo = (P, n = null) => once('neo|' + P.L + '|' + P.W + (n ? '|d' : ''), () => new THREE.PlaneGeometry((n ? n.W : P.W * 2) * 1.75, (n ? n.L : P.L) * 1.32).rotateX(-Math.PI / 2));
// quanto si vede (0 spento): di giorno poco, di notte bene. La regola chi guida il veicolo (js/main.js)
export function neonLevel(M, k) {
  const K = M.group.userData.look, o = K && K.neo; if (!o) return; const vis = k > 0.01; if (o.visible !== vis) o.visible = vis;
  if (vis && o.material.opacity !== k) o.material.opacity = k;
}

// ---------------------------------------------------------------- cerchi: il disegno e il colore (gt65)
// Le ruote disegnate vanno bene su tutte: raggio della gomma dell'auto, larghezza sua, stesso ingombro di quelle di serie. Intere stanno in
// data/auto/cerchi.bin, che si chiede quando qualcuno ne monta una: intanto c'è la stessa ruota con meno triangoli, e chi ha il modello lo riveste
// quando il file arriva (js/main.js). Senza auto.bin, o se non ha quel disegno, resta la ruota di serie
let FATTE = 0; quandoAuto(() => { FATTE++; }); quandoCerchi(() => { FATTE++; });
function ruotaDi(v, P, side, dis, hex, post = false) {
  const n = FATTE && DISEGNI[dis] && DISEGNI[dis][1]; if (!n) return v.hero ? null : wheelGeo(P, true, side, hex, post);
  chiediCerchi(); const m = autoDi(v.P), R = m && m.att.ruote && m.att.ruote[post ? 'post' : 'ant'], larg = (R && R.larg) || 0.2;
  try { return ruotaAuto({ ruota: n, scala: 0.0001, att: { ruote: { ant: { larg } } } }, { wr: v.P.wr }, 'guidata', side, hex); } catch (e) { return v.hero ? null : wheelGeo(P, true, side, hex, post); }
}
// le ruote della Maestrale sono fatte di pezzi: con un disegno scelto si nascondono quelli e se ne mostra uno solo al loro posto
function ruotaMaestrale(w, geo) {
  let o = w.spin.children.find((c) => c.userData.disegno); for (const c of w.spin.children) if (c !== o) c.visible = !geo;
  if (!geo) { if (o) o.visible = false; return; }
  if (!o) { o = new THREE.Mesh(geo, CAR_MAT1); o.userData.disegno = true; o.castShadow = true; w.spin.add(o); } o.geometry = geo; o.visible = true;
}
// pinza colorata delle ruote disegnate: la stessa geometria, con un altro colore (i vertici sono suoi, la forma resta in comune)
const PINZE = [null, null, '#b3201c', '#d9a514'], pinzaCol = (g, hex) => once('pin|' + g.uuid + '|' + hex, () => { const q = g.clone(), a = q.attributes.color.array, k = lin(hex); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; } return q; });

const FINE = new THREE.MeshStandardMaterial({ color: '#101113', roughness: 0.45, metalness: 0.2 }), PIPE = new THREE.MeshStandardMaterial({ color: '#d0d3d8', roughness: 0.22, metalness: 0.75 });
export const LOOK_MATS = [FINE, PIPE];

// ---------------------------------------------------------------- veste il modello M ({ group, wheels, veh, mat, dmg }) con l'elaborazione t.
// H: i pezzi della Maestrale (js/models.js playerCar: rimM, cal, calM, paint), null per gli altri
export function applyLook(M, t0, H = null) {
  const v = VEHICLES[M.veh], G = M.group, t = cleanTune(t0, v), K = G.userData.look || (G.userData.look = {}), P = v.hero ? HERO : v.P;
  M.rideY = 0; if (v.bici || v.boat || v.plane) return;
  if (G.corpo) G.corpo.via();   // (gt74) i pezzi tornano ognuno per conto suo: si riuniscono da soli (js/corpo.js)
  // altezza (e ruote un filo più in fuori quando è bassa)
  const dis = !v.hero && !v.two && autoDi(P), at = dis ? attDi(v) : null;   // forma disegnata: ha i suoi punti di attacco
  let dy = t.alt ? assettoDi(v, t.altS) : 0; if (dy < 0 && !dis && !v.two && !v.hero) dy = Math.min(0, Math.max(dy, 0.06 - P.y0));   // almeno sei centimetri da terra (quelle disegnate ci pensano da sé)
   M.rideY = dy; M.corsa = dis ? corsaDi(v, dy) : null;   // quanto scende dipende dal vano della ruota
  if ((K.dy || 0) !== dy) {
    K.dy = dy; const out = dy < 0 ? -dy * 0.3 : 0;
    for (const w of M.wheels) { const p = w.steer.position; if (w.y0 === undefined) { w.y0 = p.y; w.x0 = p.x; } p.y = w.y0 - dy; if (Math.abs(w.x0) > 0.1) p.x = w.x0 + Math.sign(w.x0) * out; }   // la ruota sola del tre ruote resta in mezzo
    if (H) for (const o of H.cal) { if (o.userData.y0 === undefined) o.userData.y0 = o.position.y; o.position.y = o.userData.y0 - dy; }
  }
  // cerchi
  const rim = t.cer ? t.cerS || 0 : 0, dis2 = !v.two && t.dis ? t.disS || 0 : 0, rk = rim + '|' + dis2 + '|' + (dis2 ? FATTE : 0);
  if ((K.rim || '0|0|0') !== rk) {
    K.rim = rk; const hex = RIMS[rim][1];
    if (H) for (const w of M.wheels) ruotaMaestrale(w, dis2 ? ruotaDi(v, P, Math.sign(w.steer.position.x) || 1, dis2, hex) : null);
    if (H) { H.rimM.color.set(hex || '#b9bec4'); H.rimM.metalness = hex ? 0.45 : 0.9; H.rimM.roughness = hex ? 0.32 : 0.25; }
    else if (!v.two) for (const w of M.wheels) w.spin.geometry = ruotaDi(v, P, Math.sign(w.steer.position.x) || 1, dis2, hex, !w.front);
  }
  // pinze dei freni della Maestrale: si vedono fra le razze
  if (H && (K.fre || 0) !== (t.fre || 0)) { K.fre = t.fre || 0; H.calM.color.set(K.fre > 2 ? '#d9a514' : K.fre > 1 ? '#b3201c' : '#2a2a2a'); }
  // e di quelle disegnate (gt65), che le hanno accanto alla ruota
  if (dis && (K.fre || 0) !== (t.fre || 0)) { K.fre = t.fre || 0; for (const w of M.wheels) for (const o of w.steer.children) if (o !== w.spin && o.isMesh) { const g = o.userData.geo0 || (o.userData.geo0 = o.geometry); o.geometry = PINZE[K.fre] ? pinzaCol(g, PINZE[K.fre]) : g; } }
  // finitura della vernice (gt65): opaca o perlata sullo stesso colore, nello stesso shader (Tinta di js/models.js)
  const fin = t.fin && t.finS ? t.finS : 0, V = M.mat ? M.mat.userData.u.uPaint.value : H && H.paint.color; if ((K.fin || 0) !== fin && V && V.finitura) { K.fin = fin; V.finitura(fin || null); }
  // vetri: stesso shader, un grado di scuro in più. Anche quelli delle portiere già staccate dalla scocca
  const g = t.vet || 0; if ((K.vet || 0) !== g) { K.vet = g; const to = g ? GLASS_T[g - 1] : GLASS, is = (m) => m === GLASS || GLASS_T.includes(m); G.traverse((o) => { if (o.isMesh && Array.isArray(o.material) && o.material.some(is)) o.material = o.material.map((m) => (is(m) ? to : m)); }); }
  // pezzi aggiunti
  part(M, K, 'ala', t.ala || 0, M.ala ? M.ala.userData.pezzo : undefined, () => [once('ala|' + v.k + '|' + t.ala + (dis ? '|' + (M.bozza || 0) : ''), () => wingGeo(P, t.ala, at && at.ala && at.ala[0], M.ala && M.ala.geometry)), H ? (t.ala > 1 ? FINE : H.paint) : M.mat]);
  if (M.ala) M.ala.visible = !t.ala;   // l'alettone di serie lascia il posto a quello montato
  part(M, K, 'sca', H ? (t.sca > 1 ? 2 : 0) : t.sca || 0, dis ? 7 : undefined, () => [H ? once('scaM', () => merge([-0.47, -0.61].flatMap((x) => [[tube(0.043, 0.16, -x, 0.3, -2.06), '#ffffff']]))) : once('sca|' + v.k + '|' + t.sca, () => pipeGeo(v, t.sca)), H ? PIPE : M.mat]);
  const neo = t.neo ? (t.neoS || 0) + 1 : 0;
  if ((K.neoI || 0) !== neo) {
    K.neoI = neo; if (K.neo) { G.remove(K.neo); K.neo = null; }
    if (neo) { const o = new THREE.Mesh(neonGeo(P, at && at.neon), neonMat(neo - 1)); o.userData.fx = true; o.renderOrder = 3; o.castShadow = false; o.visible = false; G.add(o); K.neo = o; }
  }
  if (K.neo) K.neo.position.y = 0.03 - dy;
}
// un pezzo in più sulla scocca; se l'auto è già a pezzi (js/damage.js) va attaccato a quello su cui sta (il baule, il paraurti)
function part(M, K, id, st, pezzo, make) {   // pezzo: a quale appartiene, se si sa (js/damage.js)
  if ((K[id + 'N'] || 0) === st) return; K[id + 'N'] = st; const D = M.dmg;
  if (K[id]) { if (K[id].parent) K[id].parent.remove(K[id]); if (D && D.ready) D.def = D.def.filter((e) => e.m !== K[id]); K[id] = null; }
  if (!st) return;
  const [geo, mat] = make(), o = new THREE.Mesh(geo, mat); o.castShadow = true; o.userData.pezzo = pezzo; M.group.add(o); K[id] = o; if (D && D.ready) D.adopt(o);
}
export const flameColor = (t) => FLAME[(t && t.fiaS) || 0][1];
