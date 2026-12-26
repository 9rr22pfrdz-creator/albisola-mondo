// Campi di volo (gt59): hangar in cui si entra, torre, manica a vento, luci di pista, distributore, piazzole per elicotteri.
// Tutto nasce da data/piste.json (scritto da tools/spianate.py, che stende anche terreno, asfalto, strisce, recinto e
// lampioni nei riquadri): qui c'è solo la forma, nessun posto è scritto nel codice.
// Pochi disegni per campo: una mesh a colori per le costruzioni, una per i vetri e le lampade che si accendono, una per
// le scritte, una per l'arredo (solo da vicino), una nuvola di punti per tutte le luci, una striscia per la pista vista
// da lontano (dove il riquadro vero non è caricato). Gli ingombri restano sempre nel mondo (indice spC), anche senza riquadri.
import * as THREE from 'three';
import { DN, glow, lightMaterial, SUOLO, MACCHIE } from './daynight.js?v=gt71';

const VISTA = 3600, VICINO = 320, LUCI = 5200;   // metri: costruzioni, arredo e interni, luci e pista lontana
const lin = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => Math.pow(v / 255, 2.2));
const sc = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const ACC = lin(0x8d969c), ACCS = lin(0x5d666d), CEM = lin(0xb9b4a8), CEMS = lin(0x9b968b), BIANCO = lin(0xe9e8e2), NERO = lin(0x26292c), ROSSO = lin(0xb8322a), GIALLO = lin(0xe0a81e), ARANCIO = lin(0xe8702a), LEGNO = lin(0x9a7448), VETRO = lin(0x33505e), CALDA = lin(0xffe2ae);
// tinte degli hangar: lamiera, fascia, tetto
const TINTE = [[0xb4c0c4, 0x3a7ba6, 0x9aa6ab], [0xd8cdb4, 0xc75a3e, 0xb0a99d], [0xb9c4b4, 0x55906c, 0x99a398]].map((r) => r.map(lin));

// vento del posto: direzione verso cui soffia (rad, come yaw) e forza 0…1; cambia piano ed è uguale per tutti (manica, velivoli)
export function vento(t, out = {}) {
  out.a = 0.35 + 0.5 * Math.sin(t * 0.021) + 0.22 * Math.sin(t * 0.093 + 1.3);
  out.v = 0.5 + 0.22 * Math.sin(t * 0.037 + 0.4) + 0.14 * Math.sin(t * 0.31) + 0.06 * Math.sin(t * 1.7);
  return out;
}

// banco da lavoro: pezzi in un riferimento locale (a = destra, b = in su, c = avanti, verso la porta) dentro geometrie comuni
class Pezzi {
  constructor() { this.P = []; this.N = []; this.C = []; this.T = 0; }
  mesh(mat, ombra = true) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = ombra; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
class Banco {
  constructor(G, x, y, z, yaw) { this.G = G; this.o = [x, y, z]; this.f = [Math.sin(yaw), Math.cos(yaw)]; this.yaw = yaw; }
  su(G) { const b = new Banco(G, ...this.o, this.yaw); return b; }
  p(a, b, c) { const f = this.f, o = this.o; return [o[0] + f[1] * a + f[0] * c, o[1] + b, o[2] - f[0] * a + f[1] * c]; }
  tri(a, b, c, col) {   // tre punti locali
    const A = this.p(...a), B = this.p(...b), D = this.p(...c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const G = this.G; G.P.push(...A, ...B, ...D); for (let i = 0; i < 3; i++) { G.N.push(nx, ny, nz); G.C.push(col[0], col[1], col[2]); }
  }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  box(a0, a1, b0, b1, c0, c1, col, top = col, facce = 'fdsatb') {   // f avanti, d dietro, s destra, a sinistra (altra), t tetto, b sotto
    if (facce.includes('f')) this.quad([a0, b0, c1], [a1, b0, c1], [a1, b1, c1], [a0, b1, c1], col);
    if (facce.includes('d')) this.quad([a1, b0, c0], [a0, b0, c0], [a0, b1, c0], [a1, b1, c0], col);
    if (facce.includes('s')) this.quad([a1, b0, c1], [a1, b0, c0], [a1, b1, c0], [a1, b1, c1], col);
    if (facce.includes('a')) this.quad([a0, b0, c0], [a0, b0, c1], [a0, b1, c1], [a0, b1, c0], col);
    if (facce.includes('t')) this.quad([a0, b1, c1], [a1, b1, c1], [a1, b1, c0], [a0, b1, c0], top);
    if (facce.includes('b')) this.quad([a0, b0, c0], [a1, b0, c0], [a1, b0, c1], [a0, b0, c1], sc(col, 0.7));
  }
  cil(a, b, c, r, h, col, n = 8, asse = 'y', top = col, r1 = r) {   // cilindro o cono tronco lungo un asse locale, dal punto (a, b, c)
    const V = (an, q, rr) => { const u = Math.cos(an) * rr, w = Math.sin(an) * rr; return asse === 'y' ? [a + u, b + q, c - w] : asse === 'x' ? [a + q, b + u, c - w] : [a + u, b + w, c + q]; };
    for (let i = 0; i < n; i++) {
      const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832; this.quad(V(a0, 0, r), V(a1, 0, r), V(a1, h, r1), V(a0, h, r1), col);
      this.tri(V(a0, h, r1), V(a1, h, r1), V(0, h, 0), top); this.tri(V(a1, 0, r), V(a0, 0, r), V(0, 0, 0), top);
    }
  }
  xz(a, c) { const q = this.p(a, 0, c); return [q[0], q[2]]; }
}

// tutte le scritte in un'immagine sola: una riga per testo
class Scritte {
  constructor(testi) {
    this.R = testi; const H = 96, cv = this.cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.max(1, testi.length) * H; const g = cv.getContext('2d');
    testi.forEach(([t, bg, fg, k], i) => { if (bg) { g.fillStyle = bg; g.fillRect(0, i * H, 1024, H); } g.fillStyle = fg; g.font = '800 62px Inter, Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, i * H + H / 2 + 3, Math.min(990, k * H - 40))   ; /* k = largo / alto del pannello: la scritta ci sta tutta */ });
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    this.mat = glow(new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide, alphaTest: 0.4 }), 0.7); this.P = []; this.U = []; this.N = [];
  }
  // pannello verticale: centro (a, b, c) nel banco B, largo w, alto h, rivolto avanti; la larghezza taglia la riga al centro
  metti(B, i, a, b, c, w, h, verso = 1) {
    const n = this.R.length, v0 = 1 - (i + 1) / n + 0.004, v1 = 1 - i / n - 0.004, k = Math.min(1, w / h * 96 / 1024), u0 = 0.5 - k / 2, u1 = 0.5 + k / 2;
    const q = [B.p(a - w / 2 * verso, b - h / 2, c), B.p(a + w / 2 * verso, b - h / 2, c), B.p(a + w / 2 * verso, b + h / 2, c), B.p(a - w / 2 * verso, b + h / 2, c)];
    for (const e of [0, 1, 2, 0, 2, 3]) { this.P.push(...q[e]); this.U.push(e === 0 || e === 3 ? u0 : u1, e < 2 ? v0 : v1); this.N.push(B.f[0] * verso, 0, B.f[1] * verso); }
  }
  mesh() {
    if (!this.P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat); m.matrixAutoUpdate = false; return m;
  }
}

// luci di pista: punti additivi larghi in proporzione alla distanza, con un minimo in pixel (si vedono da lontano come quelle vere).
// d = (dir x, dir z, angolo, tipo): 0 accesa di notte, 1 lampeggiante, 2 indicatore di planata (bianco sopra, rosso sotto l'angolo; anche di giorno)
const uT = { value: 0 }, uPx = { value: 700 };
let LMAT = null;
const luciMat = () => LMAT || (LMAT = new THREE.ShaderMaterial({
  uniforms: { uT, uPx, uK: DN.u.uLampK }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 col; attribute vec4 d; uniform float uT, uPx, uK; varying vec3 vC;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0); float D = max(1.0, -mv.z), k = uK; vC = col; vec3 e = cameraPosition - position;
      if (d.w > 1.5) { float an = degrees(atan(e.y, length(e.xz))); vC = mix(vec3(1.0, 0.06, 0.03), vec3(1.0, 0.97, 0.9), smoothstep(d.z - 0.12, d.z + 0.12, an)); k = max(0.75, uK) * step(0.0, dot(e.xz, d.xy)) * 1.3; }
      else if (d.w > 0.5) k *= step(0.82, fract(uT * 0.62 + d.z)) * 1.5;
      k *= 1.0 - smoothstep(3800.0, 5000.0, D);
      gl_Position = projectionMatrix * mv; gl_PointSize = k > 0.01 ? clamp(uPx * 1.1 / D, uPx * 0.0052, uPx * 0.05) : 0.0; vC *= k;
      if (k <= 0.01) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    }`,
  fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, a = 1.0 - smoothstep(0.0, 1.0, r); a = a * a * 0.8 + (1.0 - smoothstep(0.22, 0.4, r)); if (a < 0.01) discard; gl_FragColor = vec4(vC * a, 1.0);
    #include <colorspace_fragment>
  }`,
}));
class Luci {
  constructor() { this.P = []; this.C = []; this.D = []; this.S = []; }   // S = macchie a terra [x, y, z, raggio, r, g, b]
  add(x, y, z, c, tipo = 0, ang = 0, dx = 0, dz = 0) { this.P.push(x, y, z); this.C.push(...c); this.D.push(dx, dz, ang, tipo); }
  mesh() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(this.D, 4)); g.computeBoundingSphere();
    const m = new THREE.Points(g, luciMat()); m.matrixAutoUpdate = false; m.renderOrder = 4; return m;
  }
  macchie() {
    if (!this.S.length) return null; const P = [], U = [], C = [], I = [];
    for (const [x, y, z, r, a, b, c] of this.S) { const q = P.length / 3; P.push(x - r, y, z - r, x + r, y, z - r, x + r, y, z + r, x - r, y, z + r); U.push(0, 0, 1, 0, 1, 1, 0, 1); for (let e = 0; e < 4; e++) C.push(a, b, c); I.push(q, q + 2, q + 1, q, q + 3, q + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, SPOT || (SPOT = lightMaterial('#ffffff', 0.55))); m.matrixAutoUpdate = false; m.renderOrder = MACCHIE; return m;
  }
}
let SPOT = null;
const L_BIANCA = [1, 0.93, 0.78], L_VERDE = [0.12, 1, 0.35], L_ROSSA = [1, 0.1, 0.06], L_BLU = [0.16, 0.36, 1], L_AMBRA = [1, 0.62, 0.14];

export class Campi {
  constructor(scene, world, dati) {
    this.scene = scene; this.world = world; this.L = (dati && dati.campi) || []; this.C = []; this.t = 0; this.w = {};
    this.solido = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.vetri = glow(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.15);   // finestre e lampade: di sera si accendono
    const testi = [], riga = (t, bg, fg, k = 9.6) => { let i = testi.findIndex((q) => q[0] === t && q[1] === bg); if (i < 0) { i = testi.length; testi.push([t, bg, fg, k]); } return i; };
    for (const c of this.L) { c.R = { nome: riga(c.nome.toUpperCase(), '#3a7ba6', '#ffffff', 5.4 / 0.62), carb: riga('CARBURANTE AVIO', '#c9372c', '#ffffff', 8), vol: riga('UFFICIO VOLI', '', '#1f5f8a', 8), h: (c.hangar || []).map((h) => riga(h.nome, '', '#ffffff')) }; }
    this.S = []; world.solidiVari = () => this.S;   // (gt71) quello che si vede e che chi vola urta: hangar, torri, piazzole
    this.testi = testi; this.testiMat = new Scritte(testi).mat;
    for (const c of this.L) this.ingombri(c);
  }
  // quota del piano del campo in (x, z): la pista è un piano inclinato lungo il suo asse
  quota(c, x, z) { const p = c.pista[0]; if (!p) return c.eliporti[0].y; const dx = p.bx - p.ax, dz = p.bz - p.az; return p.ay + (p.by - p.ay) * ((x - p.ax) * dx + (z - p.az) * dz) / (dx * dx + dz * dz); }

  // ---------------------------------------------------------------- ingombri: ci sono da subito e restano
  urto(it, x0, z0, x1, z1) {
    const W = this.world, T = W.TILE, e = { c: it, i: -99, j: -99 };   // i, j di nessun riquadro: li danno sempre gli indici degli sconfinati
    for (let i = Math.floor((x0 - W.x0) / T); i <= Math.floor((x1 - W.x0) / T); i++) for (let j = Math.floor((z0 - W.z0) / T); j <= Math.floor((z1 - W.z0) / T); j++) { const k = i + '_' + j; let L = W.spC.get(k); if (!L) W.spC.set(k, L = []); L.push(e); }
  }
  muro(B, a0, a1, c0, c1, y0, y1) {   // blocco rettangolare nel riferimento del banco
    const r = [...B.xz(a0, c0), ...B.xz(a1, c0), ...B.xz(a1, c1), ...B.xz(a0, c1)], bb = [Math.min(r[0], r[2], r[4], r[6]), Math.min(r[1], r[3], r[5], r[7]), Math.max(r[0], r[2], r[4], r[6]), Math.max(r[1], r[3], r[5], r[7])];
    this.urto({ r, bb, y0, y1 }, ...bb);
  }
  piano(k, r, top) {   // piano che si calpesta, nella stessa tabella dei moli; finto: il tetto attorno alla piazzola, tutto alla stessa quota per chi va a piedi, che chi vola non conta (gt71)
    const W = this.world, X = r.filter((_, i) => i % 2 === 0), Z = r.filter((_, i) => i % 2), pr = { r, top, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), finto: k === 'tetto' }; if (!W.pierK) W.pierK = new Map();
    for (let i = Math.floor((pr.x0 - W.x0) / W.TILE); i <= Math.floor((pr.x1 - W.x0) / W.TILE); i++) for (let j = Math.floor((pr.z0 - W.z0) / W.TILE); j <= Math.floor((pr.z1 - W.z0) / W.TILE); j++) { const q = i + '_' + j; if (!W.pierK.has(q)) W.pierK.set(q, new Map()); W.pierK.get(q).set(k + pr.x0 + ',' + pr.z0, pr); }
  }
  ingombri(c) {
    const G = new Pezzi();
    for (const h of c.hangar || []) {
      const B = new Banco(G, h.x, h.y, h.z, h.yaw), w = h.w / 2, d = h.d / 2, H = sagoma(h), y = h.y;
      this.muro(B, -w - 0.1, -w + 0.3, -d, d, y - 1, y + H.muro + 0.6); this.muro(B, w - 0.3, w + 0.1, -d, d, y - 1, y + H.muro + 0.6); this.muro(B, -w, w, -d - 0.1, -d + 0.3, y - 1, y + H.colmo - 0.5);
      for (const s of [-1, 1]) this.muro(B, Math.min(s * w, s * H.porta), Math.max(s * w, s * H.porta), d - 0.7, d + 0.1, y - 1, y + H.muro + 0.6);
      this.muro(B, -w, w, d - 0.7, d + 0.1, y + H.varco, y + H.colmo - 0.6);   // sopra il portone: ferma solo chi è più alto
      this.muro(B, -w, w, -d, d, y + Math.max(H.varco, H.muro + 0.6), y + H.colmo - 0.2);   // volta: ferma chi ci vola contro, mai più bassa del varco
      this.muro(B, -w + 0.4, -w + 1.3, -d + 1, -d + 7, y - 1, y + 1);                                           // banco da lavoro
    }
    if (c.torre) { const B = new Banco(G, c.torre.x, c.torre.y, c.torre.z, c.torre.yaw), y = c.torre.y; this.muro(B, -4, 4, -3.4, 3.4, y - 1, y + 3.5); this.muro(B, 0, 4, -3.4, 0.6, y - 1, y + 10.4); }
    if (c.pompa) { const B = this.pompa(c); this.muro(B, -2.4, 2.4, -0.9, 0.9, B.o[1] - 1, B.o[1] + 2.3); }
    // la manica a vento non è un ostacolo: sta accanto alla pista, e un'ala che la sfiorava girandosi ci restava impigliata
    for (const e of c.eliporti || []) if (e.tetto || e.molo) {   // piazzole fuori dai campi: un piano che si calpesta, come i moli
      const R = e.r + (e.tetto ? 1.6 : 0.4), r = []; for (let i = 0; i < 16; i++) r.push(e.x + Math.cos(i * Math.PI / 8) * R, e.z + Math.sin(i * Math.PI / 8) * R);
      this.piano('piazzola', r, e.y); if (e.tetti) this.piano('tetto', e.tetti[1], e.tetti[0]);   // e il tetto attorno: si scende a piedi senza cascarci dentro
    }
  }
  pompa(c, G = new Pezzi()) { const o = c.pompa; return new Banco(G, o.x, o.y, o.z, o.yaw); }

  // ---------------------------------------------------------------- modello di un campo (una volta sola, quando ci si avvicina)
  costruisci(c) {
    const S = Object.assign(Object.create(Scritte.prototype), { R: this.testi, mat: this.testiMat, P: [], U: [], N: [] });
    const A = new Pezzi(), V = new Pezzi(), D = new Pezzi(), L = new Luci(), g = new THREE.Group(), lamp = []; g.name = 'campo ' + c.id;
    (c.hangar || []).forEach((h, i) => { this.hangar(c, h, i, A, V, D, S, lamp); });
    if (c.torre) this.torre(c, A, V, S, L);
    if (c.pompa) this.distributore(c, A, S, V);
    if (c.manica) { const m = c.manica, B = new Banco(A, m.x, m.y, m.z, 0); B.cil(0, -0.3, 0, 0.09, 6.4, BIANCO, 6, 'y', BIANCO, 0.05); B.cil(0, -0.3, 0, 0.35, 0.4, CEM, 8); for (const q of [1.2, 3, 4.8]) B.cil(0, q, 0, 0.095, 0.7, ARANCIO, 6, 'y', ARANCIO, 0.08); L.add(m.x, m.y + 6.3, m.z, L_ROSSA); }
    if (c.pista.length) { this.insegna(c, A, S); this.luciPista(c, L, A); }
    for (const e of c.eliporti || []) this.piazzola(c, e, A, V, L);
    const O = { c, g, D: null, luci: null, mac: null, sock: null, lamp, near: false };
    const mA = A.P.length && A.mesh(this.solido), mV = V.P.length && V.mesh(this.vetri, false), mS = S.mesh(); for (const m of [mA, mV, mS]) if (m) g.add(m);
    if (D.P.length) { O.D = D.mesh(this.solido); g.add(O.D); }
    for (const m of g.children) m.renderOrder = SUOLO;
    if (L.P.length) { O.luci = L.mesh(); this.scene.add(O.luci); O.mac = L.macchie(); if (O.mac) g.add(O.mac); }
    for (const m of [mA, mV, O.D]) if (m) this.S.push(m.geometry); this.world.cambi++;
    if (c.manica) { O.sock = this.manica(c.manica); g.add(O.sock.m); }
    this.scene.add(g); return O;
  }
  hangar(c, h, i, A, V, D, S, lamp) {
    const B = new Banco(A, h.x, h.y, h.z, h.yaw), BV = B.su(V), BD = B.su(D), [M, F, T] = TINTE[i % 3], w = h.w / 2, d = h.d / 2, H = sagoma(h), giu = -0.6, y0 = (a, k) => this.quota(c, ...B.xz(a, k)) - h.y;
    // pavimento di cemento a filo del piano del campo (si cammina e si guida sul terreno: più alto, le ruote ci affonderebbero), canaletta di scolo e riga gialla al centro
    const Q = (a0, a1, c0, c1, col, q) => B.quad([a0, y0(a0, c1) + q, c1], [a1, y0(a1, c1) + q, c1], [a1, y0(a1, c0) + q, c0], [a0, y0(a0, c0) + q, c0], col);
    Q(-w, w, -d, d + 0.6, sc(CEM, 0.8), 0.04); Q(-0.09, 0.09, -d + 3, d + 0.5, GIALLO, 0.055); Q(-w, w, d + 0.02, d + 0.3, NERO, 0.05);
    // volta a botte di lamiera grecata: fasce chiare e scure lungo la profondità, fuori e dentro; ogni quarto una lastra traslucida
    const n = 16, vol = (k, r = 0) => { const an = Math.PI * k / n, a = -Math.cos(an) * (w + r); return [a, H.muro + Math.sin(an) * (H.colmo - H.muro + r)]; }, m = Math.round(h.d / 0.6);
    for (let q = 0; q < m; q++) {
      const c0 = -d - 0.25 + (h.d + 0.5) * q / m, c1 = -d - 0.25 + (h.d + 0.5) * (q + 1) / m, f = q % 2 ? 1 : 0.86, lucer = q % 8 === 3 || q % 8 === 4;
      for (let k = 0; k < n; k++) { const [a0, b0] = vol(k, 0.12), [a1, b1] = vol(k + 1, 0.12), vet = lucer && (k === 3 || k === 12), b = vet ? BV : B; b.quad([a0, b0, c1], [a0, b0, c0], [a1, b1, c0], [a1, b1, c1], vet ? lin(0xcfdcdd) : sc(T, f)); }
    }
    // pareti di lamiera: lati a fasce, fondo e timpani a doghe sotto l'arco
    for (const s of [-1, 1]) for (let q = 0; q < m; q++) { const c0 = -d + h.d * q / m, c1 = -d + h.d * (q + 1) / m, f = q % 2 ? 1 : 0.88; B.box(s > 0 ? w - 0.08 : -w, s > 0 ? w : -w + 0.08, giu, H.muro + 0.05, c0, c1, sc(M, f), M, 'sa'); }
    const arco = (a) => H.muro + 0.06 + Math.sqrt(Math.max(0, 1 - (a / w) ** 2)) * (H.colmo - H.muro), nd = Math.round(h.w / 0.75);
    for (let q = 0; q < nd; q++) {
      const a0 = -w + h.w * q / nd, a1 = -w + h.w * (q + 1) / nd, f = q % 2 ? 1 : 0.88, y = (a) => arco(a);
      B.quad([a0, giu, -d], [a1, giu, -d], [a1, y(a1), -d], [a0, y(a0), -d], sc(M, f));
      const am = (a0 + a1) / 2, b0 = Math.abs(am) < H.porta ? H.varco : giu; if (y(a0) > b0 || y(a1) > b0) B.quad([a0, Math.min(b0, y(a0)), d], [a1, Math.min(b0, y(a1)), d], [a1, y(a1), d], [a0, y(a0), d], sc(M, f));
    }
    B.box(-w - 0.05, w + 0.05, H.varco - 0.05, H.varco + 1.25, d + 0.02, d + 0.22, F, F);   // fascia colorata col nome
    S.metti(B, c.R.h[i], 0, H.varco + 0.6, d + 0.24, Math.min(8.5, h.w * 0.42), 0.8);
    for (const s of [-1, 1]) {   // ante scorrevoli aperte, impacchettate ai lati, col bordo a strisce
      const a0 = Math.min(s * w, s * H.porta), a1 = Math.max(s * w, s * H.porta), an = (a1 - a0); for (let q = 0; q < 3; q++) B.box(a0 + (s > 0 ? q * 0.12 : 0), a1 - (s < 0 ? q * 0.12 : 0), 0.02, H.varco - 0.05, d - 0.18 * q - 0.12, d - 0.18 * q, sc(M, 0.94 - q * 0.05), M, 'fdsa');
      const e = s * H.porta; for (let q = 0; q < 6; q++) B.box(Math.min(e, e + s * 0.22), Math.max(e, e + s * 0.22), 0.05 + q * 0.34, 0.05 + (q + 1) * 0.34, d + 0.01, d + 0.04, q % 2 ? NERO : GIALLO, NERO, 'f'); B.box(a0, a1, 1.6, 1.75, d + 0.01, d + 0.05, F, F, 'ftb'); if (an > 1.4) B.box((a0 + a1) / 2 - 0.35, (a0 + a1) / 2 + 0.35, 2.6, 3.3, d + 0.01, d + 0.03, VETRO, VETRO, 'f');
    }
    B.box(-w, w, H.varco - 0.25, H.varco - 0.05, d - 0.6, d, ACCS, ACCS);   // binario del portone
    // finestre in alto sui lati e luce sul portone
    for (const s of [-1, 1]) for (let q = 0; q < Math.floor(h.d / 4.4); q++) { const c0 = -d + 1.6 + q * 4.4; BV.box(s > 0 ? w - 0.1 : -w - 0.03, s > 0 ? w + 0.03 : -w + 0.1, H.muro - 1.35, H.muro - 0.55, c0, c0 + 2.6, lin(0x8fa7ae), VETRO, 'sa'); }
    for (const a of [-H.porta * 0.55, H.porta * 0.55]) { B.box(a - 0.05, a + 0.05, H.varco + 1.25, H.varco + 1.35, d, d + 0.75, ACCS); BV.box(a - 0.28, a + 0.28, H.varco + 1.12, H.varco + 1.26, d + 0.5, d + 0.86, CALDA); lamp.push([...B.p(a, H.varco + 1.1, d + 0.8), 17, 0.85]); }
    // dentro: archi di ferro, lampade appese, banco con attrezzi, armadi, fusti, gomme, scaletta, estintori
    for (let q = 0; q <= Math.floor(h.d / 4.4); q++) {
      const cc = Math.min(d - 0.8, -d + 0.35 + q * 4.4); for (let k = 0; k < n; k++) { const [a0, b0] = vol(k, -0.12), [a1, b1] = vol(k + 1, -0.12), [p0, r0] = vol(k, -0.4), [p1, r1] = vol(k + 1, -0.4); BD.quad([a0, b0, cc], [a1, b1, cc], [p1, r1, cc], [p0, r0, cc], ACCS); BD.quad([p0, r0, cc - 0.08], [p1, r1, cc - 0.08], [p1, r1, cc + 0.08], [p0, r0, cc + 0.08], sc(ACCS, 0.8)); }
      for (const s of [-1, 1]) BD.box(s * (w - 0.28) - 0.12, s * (w - 0.28) + 0.12, 0, H.muro, cc - 0.08, cc + 0.08, ACCS);
    }
    for (const [a, q] of [[-w * 0.4, -d * 0.45], [w * 0.4, -d * 0.45], [-w * 0.4, d * 0.4], [w * 0.4, d * 0.4]]) { const top = arco(a) - 0.5, b = H.varco + 0.35; BD.box(a - 0.02, a + 0.02, b, top, q - 0.02, q + 0.02, NERO); BD.cil(a, b - 0.05, q, 0.42, 0.28, lin(0x35524a), 10, 'y', NERO, 0.14); BV.cil(a, b - 0.09, q, 0.3, 0.05, CALDA, 8); }
    lamp.push([...B.p(0, H.varco, -d * 0.45), 20, 1.0], [...B.p(0, H.varco, d * 0.35), 20, 0.9]);
    const y = 0.05; BD.box(-w + 0.4, -w + 1.2, y + 0.82, y + 0.92, -d + 1, -d + 7, LEGNO); for (const q of [-d + 1.2, -d + 4, -d + 6.7]) BD.box(-w + 0.45, -w + 1.15, y, y + 0.82, q, q + 0.12, ACCS); BD.box(-w + 0.45, -w + 1.1, y + 0.25, y + 0.3, -d + 1, -d + 7, ACC);
    BD.box(-w + 0.32, -w + 0.36, 1.3, 2.4, -d + 1.2, -d + 6.8, lin(0x4d6a78)); for (let q = 0; q < 14; q++) BD.box(-w + 0.36, -w + 0.41, 1.5 + (q % 3) * 0.12, 2.15, -d + 1.5 + q * 0.38, -d + 1.56 + q * 0.38 + (q % 4) * 0.03, q % 3 ? ACC : ROSSO);
    BD.box(-w + 0.5, -w + 0.9, y + 0.92, y + 1.15, -d + 1.5, -d + 2.1, ROSSO); BD.box(-w + 0.55, -w + 0.85, y + 0.92, y + 1.25, -d + 4.2, -d + 4.5, ACCS); BD.cil(-w + 0.8, y + 0.92, -d + 5.6, 0.12, 0.25, GIALLO);
    for (let q = 0; q < 3; q++) BD.box(w - 0.95, w - 0.4, y, y + 1.95, -d + 0.6 + q * 1.05, -d + 1.55 + q * 1.05, q === 1 ? lin(0x3f6079) : ACC, ACC);
    for (const [a, q, k] of [[w - 0.8, -d + 5, ROSSO], [w - 0.8, -d + 5.75, lin(0x2f5f86)], [w - 1.5, -d + 5.3, lin(0x2f5f86)]]) { BD.cil(a, y, q, 0.3, 0.9, k, 10, 'y', sc(k, 0.7)); BD.cil(a, y + 0.3, q, 0.315, 0.05, sc(k, 0.75), 10); }
    for (let q = 0; q < 4; q++) BD.cil(w - 0.9, y + q * 0.2, -d + 7.4, 0.36, 0.19, NERO, 10, 'y', ACCS);
    { const a = -w + 3.2, q = -d + 1.2; for (let e = 0; e < 5; e++) BD.box(a - 0.4, a + 0.4, 0.28 * (e + 1), 0.28 * (e + 1) + 0.04, q + e * 0.26, q + e * 0.26 + 0.24, ACC); for (const s of [-0.42, 0.38]) { BD.quad([a + s, 0, q - 0.1], [a + s + 0.04, 0, q - 0.1], [a + s + 0.04, 1.4, q + 1.2], [a + s, 1.4, q + 1.2], GIALLO); BD.box(a + s, a + s + 0.04, 0, 2.3, q + 1.25, q + 1.3, GIALLO); } }   // scaletta da manutenzione
    for (const s of [-1, 1]) { BD.cil(s * (w - 0.45), 0.6, d - 1.4, 0.09, 0.5, ROSSO, 8); BD.cil(s * (H.porta + 0.6), 0.02, d + 1.6, 0.17, 0.62, ARANCIO, 8, 'y', ARANCIO, 0.03); BD.cil(s * (H.porta + 0.6), 0.2, d + 1.6, 0.125, 0.14, BIANCO, 8, 'y', BIANCO, 0.095); }
  }
  torre(c, A, V, S, L) {
    const T = c.torre, B = new Banco(A, T.x, T.y, T.z, T.yaw), G = B.su(V), INT = BIANCO, BLU = TINTE[0][1], y = 3.2;
    // ufficio a un piano (8 × 6,8) e torretta sull'angolo di dietro a destra, con la cabina di vetro
    B.box(-4, 4, -0.8, 0.35, -3.4, 3.4, CEMS); B.box(-3.95, 3.95, 0.35, y, -3.35, 3.35, INT); B.box(-4.25, 4.25, y, y + 0.28, -3.65, 3.65, BLU, sc(CEM, 0.9)); B.box(-3.9, -0.2, y + 0.28, y + 0.32, -3.3, 3.3, CEMS);
    B.box(-1.9, -0.7, 0.35, 2.55, 3.3, 3.38, BLU); G.box(-1.75, -0.85, 1.25, 2.4, 3.36, 3.41, VETRO, VETRO, 'f'); B.box(-2.4, -0.2, 0.0, 0.35, 3.4, 4.5, CEM); B.box(-2.6, 0, 2.75, 2.87, 3.4, 4.7, BLU);   // porta, gradino, tettoia
    for (const [a0, a1] of [[-3.6, -2.4], [0.3, 1.9], [2.2, 3.6]]) { G.box(a0, a1, 1.2, 2.5, 3.33, 3.38, lin(0x7f9aa3), VETRO, 'f'); B.box(a0 - 0.08, a1 + 0.08, 1.08, 1.2, 3.33, 3.5, CEM); B.box((a0 + a1) / 2 - 0.03, (a0 + a1) / 2 + 0.03, 1.2, 2.5, 3.37, 3.41, INT); }
    for (const c0 of [-2.6, -0.2]) { G.box(-4, -3.94, 1.2, 2.5, c0, c0 + 1.7, lin(0x7f9aa3), VETRO, 'a'); B.box(-4.12, -3.94, 1.08, 1.2, c0 - 0.08, c0 + 1.78, CEM); }
    S.metti(B, c.R.vol, 1.95, 2.86, 3.42, 3.4, 0.42);
    // fusto, ballatoio con ringhiera, cabina
    B.box(0.5, 3.6, y, 7.0, -3.1, 0.2, INT); B.box(0.45, 3.65, 4.6, 4.9, -3.15, 0.25, BLU); for (const [b0] of [[5.3], [3.6]]) G.box(1.6, 2.5, b0, b0 + 0.9, 0.18, 0.24, lin(0x7f9aa3), VETRO, 'f');
    const a0 = -0.4, a1 = 4.5, c0 = -4.0, c1 = 1.1; B.box(a0, a1, 7.0, 7.2, c0, c1, CEM, CEMS);
    const RAIL = [[a0, c0, a1, c0], [a1, c0, a1, c1], [a1, c1, a0, c1], [a0, c1, a0, c0]]; for (const [x0, z0, x1, z1] of RAIL) { for (const b of [7.65, 8.1]) B.box(Math.min(x0, x1) - 0.025, Math.max(x0, x1) + 0.025, b, b + 0.05, Math.min(z0, z1) - 0.025, Math.max(z0, z1) + 0.025, ACC); for (let q = 0; q < 5; q++) { const x = x0 + (x1 - x0) * q / 5, z = z0 + (z1 - z0) * q / 5; B.box(x - 0.025, x + 0.025, 7.2, 8.12, z - 0.025, z + 0.025, ACC); } }
    const K = (r, b) => [[2.05 - r, b, -1.45 - r], [2.05 + r, b, -1.45 - r], [2.05 + r, b, -1.45 + r], [2.05 - r, b, -1.45 + r]], P0 = K(1.7, 7.2), P1 = K(1.75, 8.0), P2 = K(2.05, 9.7);   // vetri inclinati verso fuori, come nelle torri vere
    for (let q = 0; q < 4; q++) { const e = (q + 1) % 4; B.quad(P0[q], P0[e], P1[e], P1[q], INT); G.quad(P1[q], P1[e], P2[e], P2[q], lin(0x4d7282)); for (const f of [0, 0.33, 0.67]) { const u = (A_, B_, t) => A_.map((v, i) => v + (B_[i] - v) * t), a = u(P1[q], P1[e], f), b = u(P2[q], P2[e], f), o = 0.05; B.quad([a[0] - o, a[1], a[2] - o], [a[0] + o, a[1], a[2] + o], [b[0] + o, b[1], b[2] + o], [b[0] - o, b[1], b[2] - o], NERO); B.quad([a[0] + o, a[1], a[2] - o], [a[0] - o, a[1], a[2] + o], [b[0] - o, b[1], b[2] + o], [b[0] + o, b[1], b[2] - o], NERO); } }
    B.box(-0.35, 4.45, 9.7, 10.0, -3.85, 0.95, BLU, sc(CEM, 0.9)); B.box(1.3, 2.8, 10.0, 10.35, -2.2, -0.7, ACC); B.cil(2.05, 10.35, -1.45, 0.05, 3.2, BIANCO, 5); B.cil(3.6, 10.0, -3.1, 0.025, 2.2, NERO, 4); B.cil(0.4, 10.0, 0.2, 0.025, 1.7, NERO, 4); B.box(1.6, 2.5, 12.3, 12.35, -1.47, -1.43, BIANCO); B.box(2.03, 2.07, 12.3, 12.35, -1.9, -1.0, BIANCO);
    B.box(-3.2, -1.9, y + 0.3, y + 1.1, -2.4, -1.3, ACC, ACCS); B.cil(-1.2, y + 0.3, 1.6, 0.06, 1.1, ACC, 5); B.cil(-1.2, y + 1.3, 1.75, 0.55, 0.12, BIANCO, 12, 'z', BIANCO, 0.62);   // condizionatore e parabola
    const f = B.p(2.05, 10.75, -1.45); L.add(...f, [1, 1, 0.95], 1, 0); L.add(...f, L_VERDE, 1, 0.5); L.add(...B.p(2.05, 13.6, -1.45), L_ROSSA); L.add(...B.p(-1.3, 2.7, 4.5), L_AMBRA); L.S.push([...B.p(-1.3, 0.06, 5), 4.5, 1, 0.78, 0.45]);
  }
  distributore(c, A, S, V) {   // cisterna su sostegni, colonnina con la pompa, estintore, vasca di contenimento
    const B = this.pompa(c, A), G = B.su(V), R = ROSSO; B.box(-2.5, 2.5, -0.5, 0.1, -1.0, 1.0, CEMS, CEM); B.cil(-1.9, 1.15, -0.15, 0.68, 3.8, BIANCO, 14, 'x', sc(BIANCO, 0.92)); for (const a of [-1.3, 1.3]) B.box(a - 0.12, a + 0.12, 0.1, 0.8, -0.65, 0.4, ACCS); B.cil(-0.02, 1.8, -0.15, 0.16, 0.22, ACC, 8);
    for (const a of [-1.55, 1.5]) B.cil(a, 1.15, -0.15, 0.69, 0.07, R, 14, 'x', R); S.metti(B, c.R.carb, 0, 1.2, 0.56, 2.4, 0.3); S.metti(B, c.R.carb, 0, 1.2, -0.86, 2.4, 0.3, -1);
    B.box(2.0, 2.45, 0.1, 1.5, 0.35, 0.8, R, R); G.box(2.06, 2.39, 1.1, 1.38, 0.79, 0.82, lin(0xcfe0d0), VETRO, 'f'); B.box(2.1, 2.35, 0.55, 0.9, 0.8, 0.86, NERO); B.cil(-2.3, 0.1, 0.8, 0.1, 0.55, R, 8);
  }
  insegna(c, A, S) {   // tabellone col nome accanto all'ingresso dalla strada
    const I = c.insegna; if (!I) return; const B = new Banco(A, I.x, I.y, I.z, I.yaw);
    for (const a of [-2.6, 2.6]) B.box(a - 0.07, a + 0.07, -1, 3.2, -0.07, 0.07, ACCS); B.box(-2.8, 2.8, 1.96, 3.14, -0.06, 0.06, TINTE[0][1]); S.metti(B, c.R.nome, 0, 2.55, 0.075, 5.4, 0.62); S.metti(B, c.R.nome, 0, 2.55, -0.075, 5.4, 0.62, -1);
  }
  luciPista(c, L, A) {
    const p = c.pista[0], dx = p.bx - p.ax, dz = p.bz - p.az, LL = Math.hypot(dx, dz), u = [dx / LL, dz / LL], n = [u[1], -u[0]], hw = p.w / 2 + 0.7, y = (s) => p.ay + (p.by - p.ay) * s / LL;
    const P = (s, t) => [p.ax + u[0] * s + n[0] * t, p.az + u[1] * s + n[1] * t], B = new Banco(A, 0, 0, 0, 0);
    const luce = (s, t, col, m = 1, v = NERO) => { const [x, z] = P(s, t), q = y(s); L.add(x, q + 0.24, z, col); if (m) L.S.push([x, q + 0.05, z, 2.6, ...col.map((e) => e * 0.55)]); B.box(x - 0.09, x + 0.09, q, q + 0.2, z - 0.09, z + 0.09, v, BIANCO, 'fdsat'); };
    const N = Math.round(LL / 30); for (let k = 1; k < N; k++) for (const s of [-1, 1]) luce(LL * k / N, s * hw, k > N - 4 || k < 4 ? L_AMBRA : L_BIANCA);
    // soglie: fila verde per chi arriva, rossa per chi ci corre contro (le lampade vere sono a due facce: qui due luci accostate)
    for (const [e, d] of [[0, 1], [LL, -1]]) for (let k = 0; k < 8; k++) { const t = (k - 3.5) * p.w / 7.4, [x, z] = P(e - d * 1.2, t), [x2, z2] = P(e - d * 0.6, t); L.add(x, y(e) + 0.24, z, L_VERDE, 0, 0); if (k % 2) L.add(x2, y(e) + 0.24, z2, L_ROSSA); L.S.push([x, y(e) + 0.05, z, 2.2, 0.05, 0.5, 0.18]); }
    // indicatore di planata: quattro luci a sinistra di chi atterra, a 100 m dalla soglia (due bianche e due rosse = giusto)
    for (const [e, d] of [[0, 1], [LL, -1]]) for (let k = 0; k < 4; k++) { const t = d * (hw + 1.6 + k * 1.2), [x, z] = P(e + d * 100, t), q = y(e + d * 100); L.add(x, q + 0.45, z, L_BIANCA, 2, (p.planata || [4.6, 4.6])[d > 0 ? 0 : 1] + 1.35 - k * 0.9, -u[0] * d, -u[1] * d); B.box(x - 0.22, x + 0.22, q, q + 0.42, z - 0.22, z + 0.22, ARANCIO, ARANCIO, 'fdsat'); }
    // piazzale e raccordi: blu lungo i bordi, dove li ha messi tools/spianate.py
    for (const [x, z] of c.blu || []) { const q = this.quota(c, x, z); L.add(x, q + 0.26, z, L_BLU); B.box(x - 0.07, x + 0.07, q, q + 0.22, z - 0.07, z + 0.07, TINTE[0][1], TINTE[0][1], 'fdsat'); }
  }
  piazzola(c, e, A, V, L) {
    const su = e.tetto || e.molo, B = new Banco(A, e.x, e.y, e.z, c.pista.length ? (c.torre || { yaw: 0 }).yaw : 0), n = 28, r = e.r, slope = (a, k) => (su ? 0 : this.quota(c, ...B.xz(a, k)) - e.y), q = su ? 0.012 : 0.045;
    const an = (r0, r1, col, h, da = 0, db = n) => { for (let i = da; i < db; i++) { const t0 = i / n * 6.2832, t1 = (i + 1) / n * 6.2832, P = (t, rr) => { const a = Math.cos(t) * rr, k = Math.sin(t) * rr; return [a, slope(a, k) + h, k]; }; if (r0) B.quad(P(t0, r0), P(t1, r0), P(t1, r1), P(t0, r1), col); else B.tri(P(t0, r1), P(0, 0), P(t1, r1), col); } };
    if (su) {   // lastra vera: sul tetto con pilastrini, rete di sicurezza e scaletta; sul molo appena rialzata
      const R = r + (e.tetto ? 1.6 : 0.4), alto = e.tetto ? 0.7 : 0.5, P = (t, rr, h) => [Math.cos(t) * rr, h, Math.sin(t) * rr];
      for (let i = 0; i < n; i++) { const t0 = i / n * 6.2832, t1 = (i + 1) / n * 6.2832; B.tri(P(t0, R, 0), P(0, 0, 0), P(t1, R, 0), CEMS); B.quad(P(t0, R, -alto), P(t1, R, -alto), P(t1, R, 0), P(t0, R, 0), i % 2 ? GIALLO : NERO); if (e.tetto) { B.quad(P(t0, R, -0.05), P(t1, R, -0.05), P(t1, R + 1.1, 0.15), P(t0, R + 1.1, 0.15), sc(ACCS, 0.8)); } }
    }
    an(0, r, lin(0x5b6166), q); an(r - 0.5, r, GIALLO, q + 0.012); an(r * 0.56, r * 0.56 + 0.35, BIANCO, q + 0.012);
    const k = r * 0.3, w = 0.35, H = (a0, a1, c0, c1) => B.quad([a0, slope(a0, c1) + q + 0.014, c1], [a1, slope(a1, c1) + q + 0.014, c1], [a1, slope(a1, c0) + q + 0.014, c0], [a0, slope(a0, c0) + q + 0.014, c0], BIANCO);
    H(-k * 0.62 - w, -k * 0.62 + w, -k, k); H(k * 0.62 - w, k * 0.62 + w, -k, k); H(-k * 0.62 + w, k * 0.62 - w, -w, w);
    for (let i = 0; i < 12; i++) { const t = i / 12 * 6.2832, a = Math.cos(t) * (r + 0.15), z = Math.sin(t) * (r + 0.15), P = B.p(a, slope(a, z) + 0.16, z); L.add(...P, i % 3 ? L_VERDE : L_AMBRA); if (i % 2 === 0) L.S.push([P[0], P[1] - 0.09, P[2], 2.4, 0.08, 0.5, 0.2]); }
  }
  // pista vista da lontano: una striscia con le sue strisce dipinte, solo dove il riquadro vero non c'è (stessa maschera del terreno lontano)
  lontana() {
    const P = [], U = [], I = []; for (const c of this.L) for (const p of c.pista) {
      const dx = p.bx - p.ax, dz = p.bz - p.az, L = Math.hypot(dx, dz), n = [dz / L * p.w / 2, -dx / L * p.w / 2], q = P.length / 3, m = Math.ceil(L / 100);
      for (let k = 0; k <= m; k++) { const f = k / m; for (const s of [-1, 1]) { P.push(p.ax + dx * f + n[0] * s, p.ay + (p.by - p.ay) * f + 0.35, p.az + dz * f + n[1] * s); U.push(s > 0 ? 1 : 0, f); } if (k < m) { const a = q + k * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    }
    if (!P.length) return null; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 2048; const g = cv.getContext('2d'); g.fillStyle = '#54575b'; g.fillRect(0, 0, 64, 2048); g.fillStyle = '#e4e4de';
    g.fillRect(2, 4, 2, 2040); g.fillRect(60, 4, 2, 2040); for (let y = 160; y < 1880; y += 105) g.fillRect(31, y, 2, 63); for (const [a, b] of [[12, 44], [350, 56], [1642, 56], [1992, 44]]) if (b === 44) for (let k = 0; k < 8; k++) g.fillRect(6 + k * 7, a, 4, b); else { g.fillRect(16, a, 7, b); g.fillRect(41, a, 7, b); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const W = this.world, mat = new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tMask = { value: W.maskTex }; sh.uniforms.wBox = { value: new THREE.Vector4(W.x0, W.z0, W.ntx * W.TILE, W.ntz * W.TILE) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWq = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMask; uniform vec4 wBox; varying vec2 vWq;').replace('void main() {', 'void main() {\n if (texture2D(tMask, (vWq - wBox.xy) / wBox.zw).r > 0.5) discard;');
    };
    mat.customProgramCacheKey = () => 'pistaLontana'; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); G.setIndex(I); G.computeBoundingSphere();
    const m = new THREE.Mesh(G, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; return m;
  }
  // manica a vento: cono di stoffa a strisce, ricalcolato quando si è vicini (sette anelli)
  manica(m) {
    const g = new THREE.BufferGeometry(), N = 7, K = 9, I = [];
    // colori a fasce nette: ogni fascia ha i suoi vertici
    const P = new Float32Array((N - 1) * 2 * (K + 1) * 3), CC = []; for (let i = 0; i < N - 1; i++) for (let e = 0; e < 2; e++) for (let k = 0; k <= K; k++) CC.push(...(i % 2 ? BIANCO : ARANCIO));
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < K; k++) { const a = i * 2 * (K + 1) + k, b = a + K + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(CC, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 4.5);
    const M = new THREE.Mesh(g, this.solido); M.position.set(m.x, m.y + 5.75, m.z); M.castShadow = true; return { m: M, P, N, K, g };
  }
  muoviManica(S) {
    const w = this.w, { P, N, K } = S, Nn = S.g.attributes.normal.array, cx = [], L = 3.1; let x = 0.12, y = 0, z = 0, fa = w.a, giu = (1 - w.v) * 1.25;
    x = Math.sin(fa) * 0.12; z = Math.cos(fa) * 0.12;
    for (let i = 0; i < N; i++) { cx.push([x, y, z, giu, fa]); const f = i / N, fl = Math.sin(this.t * 7 - i * 1.1) * 0.07 * (0.4 + f) * (0.5 + w.v); giu = Math.min(1.45, (1 - w.v) * (0.75 + f * 0.75) + fl); fa = w.a + Math.sin(this.t * 5.1 - i * 0.9) * 0.1 * f; const s = L / (N - 1); x += Math.sin(fa) * Math.cos(giu) * s; z += Math.cos(fa) * Math.cos(giu) * s; y -= Math.sin(giu) * s; }
    let q = 0; for (let i = 0; i < N - 1; i++) for (let e = 0; e < 2; e++) {
      const [px, py, pz, g, a] = cx[i + e], r = 0.42 - 0.23 * (i + e) / (N - 1), rx = Math.cos(a), rz = -Math.sin(a), ux = Math.sin(a) * Math.sin(g), uy = Math.cos(g), uz = Math.cos(a) * Math.sin(g);
      for (let k = 0; k <= K; k++) { const t = k / K * 6.2832, c = Math.cos(t), s = Math.sin(t), nx = rx * c + ux * s, ny = uy * s, nz = rz * c + uz * s; P[q] = px + nx * r; P[q + 1] = py + ny * r; P[q + 2] = pz + nz * r; Nn[q] = nx; Nn[q + 1] = ny; Nn[q + 2] = nz; q += 3; }
    }
    S.g.attributes.position.needsUpdate = true; S.g.attributes.normal.needsUpdate = true;
  }

  // un oggetto per materiale, per preparare gli shader prima che servano (js/provini.js)
  scorte(geo) { if (!this.L.length) return []; SPOT = SPOT || lightMaterial('#ffffff', 0.55); return [...[this.solido, this.vetri, this.testiMat, SPOT].map((m) => new THREE.Mesh(geo, m)), new THREE.Points(geo, luciMat())]; }
  // cam = { x, y, z } o [x, y, z]; h = altezza dello schermo in pixel veri (per la grandezza delle luci)
  update(dt, cam, h) {
    this.t += dt; uT.value = this.t; if (h) uPx.value = h; vento(this.t, this.w);
    const x = cam.x ?? cam[0], z = cam.z ?? cam[2]; if (!this.far) { this.far = this.lontana(); if (this.far) this.scene.add(this.far); }
    let vicina = false, fatto = false; const alto = this.world.keepR || (cam.y ?? cam[1]) > 80;   // si vola (keepR, js/quota.js) o si guarda da una collina
    if (!this.O) this.O = new Map();
    for (const c of this.L) {
      const q = c.pista[0], cx = q ? (q.ax + q.bx) / 2 : c.eliporti[0].x, cz = q ? (q.az + q.bz) / 2 : c.eliporti[0].z, d = Math.hypot(x - cx, z - cz); if (d < 8000) vicina = true;
      let o = this.O.get(c.id); if (!o) { if (fatto) continue; const t0 = performance.now(); o = this.costruisci(c); o.ms = performance.now() - t0; this.O.set(c.id, o); fatto = true; }   // uno per fotogramma, tutti nei primi fotogrammi (schermata d'inizio): poi niente costruzioni in volo
      o.g.visible = d < (q || alto ? VISTA : 1200); if (o.luci) o.luci.visible = d < (alto || DN.u.uLampK.value > 0.01 ? LUCI : 1500);   // da terra una piazzola lontana non si vede, e di giorno di tutte le luci resta solo l'indicatore di planata
      const H = c.hangar && c.hangar[0], dn = H ? Math.hypot(x - H.x, z - H.z) : d; if (o.D) o.D.visible = dn < VICINO; if (o.mac) o.mac.visible = d < 1500;
      if (o.sock && d < 700) this.muoviManica(o.sock);
      o.near = dn < 200;
    }
    if (this.far) this.far.visible = vicina;
  }
  // lampade vere degli hangar (dentro e sul portone) per le luci della città: add(x, y, z, raggio, intensità, distanza)
  lampade(x, z, add) { if (this.O) for (const o of this.O.values()) if (o.near) for (const l of o.lamp) { const d = Math.hypot(l[0] - x, l[2] - z); if (d < 70) add(l[0], l[1], l[2], l[3], l[4], d); } }
  // punti per le mappe: k = 'pista' (campo con pista) o 'eliporto'
  poi() { return this.L.map((c) => { const I = c.ingresso || c.eliporti[0]; return { k: c.pista.length ? 'pista' : 'eliporto', x: I.x, z: I.z, n: c.nome, t: c.pista.length ? 'Campo di volo' : 'Eliporto', campo: c }; }); }
  scheda(q) {   // testo breve della scheda sulla mappa
    const c = q.campo, L = [c.testo || c.nome], p = c.pista[0]; if (p) L.push(`Pista ${p.nomi.join('/')} in ${p.tipo}, ${Math.round(Math.hypot(p.bx - p.ax, p.bz - p.az) / 10) * 10} metri, con le luci di notte.`, 'Per atterrare, le quattro lampade a sinistra: due bianche e due rosse, scendi giusto; tutte rosse, sei basso.');
    const n = c.posti.length, e = c.eliporti.length; if (n) L.push(`${n} aerei parcheggiati e ${e} ${e === 1 ? 'piazzola' : 'piazzole'} per elicotteri.`); return L;
  }
  // il campo la cui area contiene (x, z), o null
  dentro(x, z) {
    for (const c of this.L) { const r = c.area; if (!r) continue; let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) d = !d; if (d) return c; }
    return null;
  }
}
// misure di un hangar dalla scheda (w larghezza, d profondità, h altezza al colmo del portone): muro, colmo, semiluce e altezza del varco
function sagoma(h) { return { muro: h.h * 0.62, colmo: h.h * 1.28, porta: h.w / 2 - 2.1, varco: Math.max(5.05, h.h * 0.8) }; }   // sotto il binario passa la deriva più alta, 4,76 m (gt71)
