// Il contatto vero dei velivoli (gt71): la forma del velivolo (js/sagome.js, solidi convessi presi dal modello) contro i triangoli che si
// vedono: muri, tetti, ponti, balconi, tettoie, luoghi simbolo, cavi, arredo, alberi, veicoli; dove un riquadro non è ancora pronto, i volumi
// del mondo lontano, che sono quelli disegnati. Si urta quando si tocca, mai prima, e niente si attraversa: fra un passo e l'altro si
// prova tutto il volume spazzato, quindi non ci sono buchi né lungo l'ala né nel tempo, anche a 1200 all'ora.
// Solo numeri, senza three.js. Quello che è fuori portata costa un confronto; nei passi non nasce nessun oggetto.
import { SAGOME } from './sagome.js?v=gt100';

const BL = 32, TOC = 0.004;   // triangoli per blocco dell'indice; distanza (m) sotto cui due facce si toccano
// ---- sagome pronte: vertici in metri [a sinistra, su, avanti], dove comincia ogni pezzo, che parte è
export const PARTI = ['corpo', 'muso', 'coda', 'ala', 'elica', 'rotore', 'ruote', 'carrello'], CORPO = 0, MUSO = 1, CODA = 2, ALA = 3, ELICA = 4, ROTORE = 5, RUOTE = 6, CARRELLO = 7;
const PRONTE = new Map();
export function sagoma(k) {
  let s = PRONTE.get(k); if (s) return s; const L = SAGOME[k]; if (!L) return null; let nv = 0; for (const p of L) nv += p[1].length / 3;
  s = { n: L.length, V: new Float64Array(nv * 3), da: new Int32Array(L.length + 1), chi: new Uint8Array(L.length), R: 0, R2: 0, nv, max: 0 }; let v = 0;
  L.forEach(([n, P], i) => { s.da[i] = v; s.chi[i] = PARTI.indexOf(n); s.max = Math.max(s.max, P.length / 3); for (let q = 0; q < P.length; q++) s.V[v * 3 + q] = P[q] / 100; v += P.length / 3; }); s.da[L.length] = v;
  for (let q = 0; q < nv; q++) s.R = Math.max(s.R, Math.hypot(s.V[q * 3], s.V[q * 3 + 1], s.V[q * 3 + 2]));
  // le punte: dove il velivolo finisce davvero (servono contro il terreno)
  const P = [], est = (f, chi) => { let b = -1e9, j = 0; for (let i = 0; i < s.n; i++) if (chi(s.chi[i])) for (let q = s.da[i]; q < s.da[i + 1]; q++) { const e = f(s.V[q * 3], s.V[q * 3 + 1], s.V[q * 3 + 2]); if (e > b) { b = e; j = q; } } return j; };
  const no = (c) => c !== ROTORE && c !== ELICA && c !== CARRELLO, W = (c) => c === ALA || c === CORPO, metti = (j, n) => P.push([s.V[j * 3 + 2], s.V[j * 3 + 1], s.V[j * 3], n]);
  metti(est((x, y, z) => z - y * 0.4, no), 'muso'); metti(est((x, y, z) => -z - y * 0.4, no), 'coda'); if (L.some((p) => p[0] === 'ala')) { metti(est((x, y) => x - y * 0.2, W), 'ala'); metti(est((x, y) => -x - y * 0.2, W), 'ala'); }
  const el = L.find((p) => p[0] === 'rotore'); if (el) for (let q = 0; q < el[1].length; q += 6) P.push([el[1][q + 2] / 100, el[1][q + 1] / 100, el[1][q] / 100, 'rotore']); s.punte = P;
  metti(est((x, y) => y, no), 'coda'); s.pancia = 1e9; for (let i = 0; i < s.n; i++) if (![RUOTE, CARRELLO, ELICA, ROTORE].includes(s.chi[i])) for (let q = s.da[i]; q < s.da[i + 1]; q++) s.pancia = Math.min(s.pancia, s.V[q * 3 + 1]); PRONTE.set(k, s); return s;
}

// ---- indice di una mesh: scatole di trentadue triangoli, fatte una volta sola
const INDICI = new WeakMap();
function indice(P, I, n, max = 1e9) {   // P posizioni, I indici (o null), n quanti vertici/indici contano
  const nt = n / 3 | 0, nb = Math.ceil(nt / BL); return avanti({ P, I, nt, nb, B: new Float32Array(nb * 6), fatti: 0, x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 }, max);
}
function avanti(s, max) {   // al più max triangoli, da dove si era rimasti
  const { P, I, nt, nb, B } = s, fin = Math.min(nb, s.fatti + Math.ceil(max / BL));
  for (let b = s.fatti; b < fin; b++) {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let q = b * BL * 3, e = Math.min(nt, (b + 1) * BL) * 3; q < e; q++) { const o = (I ? I[q] : q) * 3, x = P[o], y = P[o + 1], z = P[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const o = b * 6; B[o] = x0; B[o + 1] = y0; B[o + 2] = z0; B[o + 3] = x1; B[o + 4] = y1; B[o + 5] = z1;
    if (x0 < s.x0) s.x0 = x0; if (y0 < s.y0) s.y0 = y0; if (z0 < s.z0) s.z0 = z0; if (x1 > s.x1) s.x1 = x1; if (y1 > s.y1) s.y1 = y1; if (z1 > s.z1) s.z1 = z1;
  }
  s.fatti = fin; return s;
}
// g: una geometria già al suo posto nel mondo, o una mesh di un gruppo spostato (le officine): se ne fa una copia dov'è disegnata
function diGeo(g, max = 1e9) { let s = INDICI.get(g); const o = g; if (g.isMesh) g = g.geometry; const p = g.attributes.position; if (!s) { if (!p || !p.array) return null; s = indice(o === g ? p.array : spostati(p, o.matrixWorld.elements), g.index ? g.index.array : null, g.index ? g.index.count : p.count, max); s.g = g; INDICI.set(o, s); } else if (s.fatti < s.nb) avanti(s, max); return s; }

function spostati(p, m) { const P = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); P[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; } return P; }
const FERMA = (m) => { for (let i = 0; i < 16; i++) if (Math.abs(m[i] - (i % 5 ? 0 : 1)) > 1e-6) return false; return true; };
// i triangoli sciolti di un modello disegnato a istanze (barche, ombrelloni, semafori): una volta per modello
const SCIOLTI = new WeakMap();
function sciolti(g) { let s = SCIOLTI.get(g); if (s) return s; const p = g.attributes.position, I = g.index, n = I ? I.count : p.count, P = new Float32Array(n * 3); let r = 0; for (let i = 0; i < n; i++) { const v = I ? I.getX(i) : i, o = i * 3; P[o] = p.getX(v); P[o + 1] = p.getY(v); P[o + 2] = p.getZ(v); r = Math.max(r, Math.hypot(P[o], P[o + 1], P[o + 2])); } SCIOLTI.set(g, s = { P, n: n / 3, r }); return s; }

// ---- cosa è solido in un riquadro, per regola: tutto quello che si disegna in volume. Non lo sono il terreno (c'è la sua quota), quello che ci sta
// steso sopra (segni, marciapiedi, pavimenti, acqua) e le luci; alberi, auto e arredo vanno oggetto per oggetto
const PIATTI = new Set(['luci', 'pavimento', 'balza', 'alberi', 'arredo', 'dettagli']);
function eSolido(o, t, w) {
  const g = o.geometry, m0 = Array.isArray(o.material) ? o.material[0] : o.material, m = (m0 && m0.vero) || m0; if (!o.isMesh || !g || !g.attributes || !g.attributes.position || o.isInstancedMesh || !m) return false;
  return m !== t.tmat && !m.polygonOffset && !m.transparent && !m.isMeshBasicMaterial && !PIATTI.has(o.name) && m !== w.M.marciapiede && m !== w.M.pool && m !== w.M.water && m !== w.M.river;
}
// si guarda mentre si vola basso, una mesh per volta (prepara), così chi arriva sul centro non trova tutto da fare in un colpo
function solidi(t, w) {
  if (t.solidi) return t.solidi; const L = []; L.fusi = []; t.solidi = L; const giu = (o) => { if (o.name === 'arredo') { if (o.userData.fuso) L.fusi.push(o.userData.fuso); return; } if (eSolido(o, t, w)) { o.updateWorldMatrix(true, false); L.push(FERMA(o.matrixWorld.elements) ? o.geometry : o); } for (const c of o.children) giu(c); }; giu(t.group); return L;
}
const fili = (f) => f._fili || (f._fili = indice(f.P, null, f.tesi || 0));   // i cavi tesi stanno in testa alla mesh dell'arredo

// ---- quello che c'è attorno a un velivolo: blocchi di triangoli e oggetti. Si rifà quando ci si è spostati o il mondo è cambiato, non a ogni passo
export class Vicinato {
  constructor() {
    this.x0 = 1e9; this.x1 = -1e9; this.y0 = this.z0 = 1e9; this.y1 = this.z1 = -1e9; this.cam = -1; this.gb = -1;
    this.nb = 0; this.B = new Float32Array(6 * 512); this.S = []; this.Q = new Int32Array(512); this.F = new Uint8Array(512);   // scatola, mesh, primo triangolo, di che genere
    this.no = 0; this.O = [];   // oggetti: { x, y0, y1, z, r, t (1 albero, 2 arredo, 3 auto in sosta), ... } riusati
    this.nc = 0; this.C = new Float64Array(9 * 1024); this.CS = new Int32Array(1024); this.CV = new Int32Array(1024); this.X = [];   // candidati del passo: triangoli nel sistema del velivolo, di chi sono
    this.t = [];   // contatti, riusati
    this.n = 0; this.p0 = new Float64Array(9); this.ok = false; this.car = null;
  }
}
const cresci = (A, n) => { const B = new A.constructor(Math.max(n, A.length * 2)); B.set(A); return B; };
function blocco(Z, s, b, f) {
  const n = Z.nb; if (n >= Z.Q.length) { Z.Q = cresci(Z.Q, n + 1); Z.F = cresci(Z.F, n + 1); Z.B = cresci(Z.B, (n + 1) * 6); } const o = n * 6, q = b * 6; for (let k = 0; k < 6; k++) Z.B[o + k] = s.B[q + k]; Z.S[n] = s; Z.Q[n] = b; Z.F[n] = f; Z.nb++;
}
function mesh(Z, s, f) {
  if (!s || s.x0 > Z.x1 || s.x1 < Z.x0 || s.z0 > Z.z1 || s.z1 < Z.z0 || s.y0 > Z.y1 || s.y1 < Z.y0) return; const B = s.B;
  for (let b = 0, o = 0; b < s.nb; b++, o += 6) if (B[o] <= Z.x1 && B[o + 3] >= Z.x0 && B[o + 2] <= Z.z1 && B[o + 5] >= Z.z0 && B[o + 1] <= Z.y1 && B[o + 4] >= Z.y0) blocco(Z, s, b, f);
}
function oggetto(Z, t, x, y0, y1, z, r) { const o = Z.O[Z.no] || (Z.O[Z.no] = { t: 0, x: 0, y0: 0, y1: 0, z: 0, r: 0, a: null, k: 0, c: null }); Z.no++; o.t = t; o.x = x; o.y0 = y0; o.y1 = y1; o.z = z; o.r = r; o.c = null; o.a = null; return o; }
const NEAR = [], fino = (v, a, b) => (v < a ? a - v : v > b ? v - b : 0);
const vicina = (Z, s) => Math.hypot(fino(s.center.x, Z.x0, Z.x1), fino(s.center.y, Z.y0, Z.y1), fino(s.center.z, Z.z0, Z.z1)) <= s.radius;   // senza toccare l'indice, che la prima volta costa
function raccogli(w, Z, R, x, y, z, vx, vy, vz) {
  const v = Math.hypot(vx, vy, vz), m = 7 + Math.min(40, v * 0.12), a = Math.min(75, v * 0.3), fx = v > 1 ? vx / v * a : 0, fy = v > 1 ? vy / v * a : 0, fz = v > 1 ? vz / v * a : 0;
  Z.x0 = x - R - m + Math.min(0, fx); Z.x1 = x + R + m + Math.max(0, fx); Z.y0 = y - R - m + Math.min(0, fy); Z.y1 = y + R + m + Math.max(0, fy); Z.z0 = z - R - m + Math.min(0, fz); Z.z1 = z + R + m + Math.max(0, fz);
  Z.nb = Z.no = 0; Z.S.length = 0; Z.cam = w.cambi; Z.gb = w.fac ? w.fac.giro : 0;
  const T = w.TILE, i0 = Math.floor((Z.x0 - w.x0) / T), i1 = Math.floor((Z.x1 - w.x0) / T), j0 = Math.floor((Z.z0 - w.z0) / T), j1 = Math.floor((Z.z1 - w.z0) / T); let manca = false;
  // i riquadri qui e quelli accanto: un palazzo di confine sta nella mesh del suo
  for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) {
    const t = w.tiles.get(i + '_' + j); if (!t || !t.ready) { manca = true; continue; }
    const L = solidi(t, w); for (let q = 0; q < L.length; q++) mesh(Z, diGeo(L[q]), 0);
    for (const f of L.fusi) { if (f.tesi) mesh(Z, fili(f), 1); for (let q = 0; q < f.it.length; q++) { const e = f.it[q], r = f.raggio(q); if (e[3] - r > Z.x1 || e[3] + r < Z.x0 || e[4] - r > Z.z1 || e[4] + r < Z.z0 || e[5] > Z.y1 || e[5] + e[0].alto < Z.y0) continue; const o = oggetto(Z, 2, e[3], e[5] + Math.min(0, e[0].basso), e[5] + e[0].alto, e[4], r); o.a = f; o.k = q; o.c = e[2]; } }
  }
  // dove un riquadro non è pronto si vede il mondo lontano: si urta quello
  if (manca && w.lon && w.lon.volumi) for (const q of w.lon.volumi) if (vicina(Z, q.g.boundingSphere)) mesh(Z, diGeo(q.g), q.f);
  if (w.fac && w.fac.posti) for (const [r, s] of w.fac.posti) if (s[1] && r.g) mesh(Z, r.g._ind || (r.g._ind = indice(r.g.p, r.g.i, r.g.i.length)), 0);   // balconi veri, quelli montati attorno alla camera
  if (w.solidiVari) for (const g of w.solidiVari()) mesh(Z, diGeo(g), 0);   // hangar, torri, piazzole
  // alberi e auto in sosta, dagli ingombri
  if (w.corpi) for (const q of w.corpi) q.corpi(Z.x0, Z.z0, Z.x1, Z.z1, (c, im, i) => istanza(Z, c, im, i));   // barche e semafori
  NEAR.length = 0; w.nearColliders(x + fx / 2, z + fz / 2, Math.max(Z.x1 - Z.x0, Z.z1 - Z.z0) / 2, NEAR);
  for (const c of NEAR) {
    const b = c.b; if (!b || b.dead || c.veh) continue;
    if (b.car) { if (b.item && b.item._c1 === c && b.item._y !== undefined && w.formaVeicolo) {   // senza quota: il suo riquadro si sta ancora montando, si rifà tutto appena è pronto
      const it = b.item, L = w.formaVeicolo(it._v); if (L) { const o = oggetto(Z, 3, it[0], it._y, it._y + 4, it[1], L.r); o.c = b; o.a = L; o.y = it._y; o.yaw = it[2]; o.p = it._p || 0; o.ro = it._r || 0; } } continue; }
    const p = b.parts && b.parts[0]; if (p && p[0].isInstancedMesh && p[0].name !== 'alberi') { for (const q of b.parts) istanza(Z, b, q[0], q[1]); continue; }   // ombrelloni e lettini
    if (p && p[0].isInstancedMesh && p[0].name === 'alberi' && w.formaAlbero) { const s = p[0].instanceColor.array[p[1] * 3], A = w.formaAlbero(s), M = p[0].instanceMatrix.array, q = p[1] * 16, sx = Math.hypot(M[q], M[q + 1], M[q + 2]), sy = Math.hypot(M[q + 4], M[q + 5], M[q + 6]), sz = Math.hypot(M[q + 8], M[q + 9], M[q + 10]); const o = oggetto(Z, 1, M[q + 12], M[q + 13] - 0.3, M[q + 13] + A.y1 * sy + 0.4, M[q + 14], A.r * Math.max(sx, sz) + 0.4); o.a = p[0]; o.k = p[1]; o.c = b; o.A = A; o.col = c; }
  }
}
// un modello disegnato a istanze: im, i dov'è, o niente se si muove (barche: lo dice c a ogni passo)
function istanza(Z, c, im = null, i = 0) {
  let x = 0, y = 0, z = 0, r = 1e9; if (im) { const M = im.instanceMatrix.array, q = i * 16; x = M[q + 12]; y = M[q + 13]; z = M[q + 14]; r = sciolti(im.geometry).r * Math.max(Math.hypot(M[q], M[q + 1], M[q + 2]), Math.hypot(M[q + 4], M[q + 5], M[q + 6]), Math.hypot(M[q + 8], M[q + 9], M[q + 10])); if (x - r > Z.x1 || x + r < Z.x0 || z - r > Z.z1 || z + r < Z.z0) return; }
  const o = oggetto(Z, 4, x, y - r, y + r, z, r); o.c = c; o.a = im; o.k = i;
}
// un po' alla volta: gli indici del mondo lontano appena c'è un velivolo in moto (tutto: chi si lancia lo lascia andare dove vuole), volando basso anche quelli
// dei riquadri attorno. Al più max triangoli per volta, anche a metà di una mesh: false se ne resta da fare
export function prepara(w, x, z, basso = true, max = 3000) {
  const uno = (g) => { const o = INDICI.get(g); if (o && o.fatti === o.nb) return true; const p = o ? o.fatti : 0, s = diGeo(g, max); if (s) max -= (s.fatti - p) * BL; return max > 0; };
  if (basso) {
  const T = w.TILE, i = Math.floor((x - w.x0) / T), j = Math.floor((z - w.z0) / T);
  for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
    const t = w.tiles.get(a + '_' + b); if (!t || !t.ready || t.indici) continue; const L = solidi(t, w);
    for (let q = 0; q < L.length; q++) if (!uno(L[q])) return false;
    for (let q = 0; q < L.fusi.length; q++) if (L.fusi[q].tesi) fili(L.fusi[q]); t.indici = true;
  }
  }
  if (w.solidiVari) for (const g of w.solidiVari()) if (!uno(g)) return false;
  if (w.lon && w.lon.volumi && !w.lon.indici) { for (const vicino of [true, false]) for (const q of w.lon.volumi) if ((Math.abs(q.x - x) < 1800 && Math.abs(q.z - z) < 1800) === vicino && !uno(q.g)) return false; w.lon.indici = true; }
  return true;
}

// (gt71) chi plana con la tuta, di passo in passo: fra i due punti c'è una faccia del mondo lontano ancora in vista? Un palazzo non ancora caricato è duro lo stesso.
// Fa lavoro solo dove attorno manca un riquadro; gli indici delle mesh lontane si completano un po' per volta, come in prepara
let resta = 0;   // triangoli da mettere in indice che restano a questo fotogramma
export function manca(w, x, z) { resta = 4000; return !!(w.lon && w.lon.volumi) && !(w.tileAt(x - 60, z - 60) && w.tileAt(x + 60, z - 60) && w.tileAt(x - 60, z + 60) && w.tileAt(x + 60, z + 60)); }
export function tagliaLontano(w, x0, y0, z0, x1, y1, z1) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1), az = Math.min(z0, z1), bz = Math.max(z0, z1);
  for (const q of w.lon.volumi) {
    const c = q.g.boundingSphere; if (Math.hypot(c.center.x - x0, c.center.z - z0) > c.radius + 5) continue; const o0 = INDICI.get(q.g), f0 = o0 ? o0.fatti : 0, s = diGeo(q.g, resta), B = s.B, P = s.P, I = s.I; resta = Math.max(0, resta - (s.fatti - f0) * BL);
    for (let b = 0, o = 0; b < s.fatti; b++, o += 6) {
      if (B[o] > bx || B[o + 3] < ax || B[o + 1] > by || B[o + 4] < ay || B[o + 2] > bz || B[o + 5] < az) continue;
      for (let k = b * BL * 3, e = Math.min(s.nt * 3, k + BL * 3); k < e; k += 3) {
        const i = I ? I[k] : k, p = i * 3, u = (I ? I[k + 1] : k + 1) * 3, v = (I ? I[k + 2] : k + 2) * 3, ex = P[u] - P[p], ey = P[u + 1] - P[p + 1], ez = P[u + 2] - P[p + 2], fx = P[v] - P[p], fy = P[v + 1] - P[p + 1], fz = P[v + 2] - P[p + 2];
        const hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, D = ex * hx + ey * hy + ez * hz; if (Math.abs(D) < 1e-9) continue; const sx = x0 - P[p], sy = y0 - P[p + 1], sz = z0 - P[p + 2], m = (sx * hx + sy * hy + sz * hz) / D; if (m < 0 || m > 1) continue;
        const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, n = (dx * qx + dy * qy + dz * qz) / D; if (n < 0 || m + n > 1) continue; const t = (fx * qx + fy * qy + fz * qz) / D; if (t >= 0 && t <= 1 && !pronto(w, q.g, q.f, i)) return true;
      }
    }
  }
  return false;
}

// ---- distanza fra due convessi (GJK). A: nuvola di punti (il pezzo, prima e dopo il passo), B: un triangolo
const SX = new Float64Array(4), SY = new Float64Array(4), SZ = new Float64Array(4); let sn = 0, vx = 0, vy = 0, vz = 0;
const tieni = (a, b, c) => { const x0 = SX[a], y0 = SY[a], z0 = SZ[a], x1 = b < 0 ? 0 : SX[b], y1 = b < 0 ? 0 : SY[b], z1 = b < 0 ? 0 : SZ[b], x2 = c < 0 ? 0 : SX[c], y2 = c < 0 ? 0 : SY[c], z2 = c < 0 ? 0 : SZ[c]; SX[0] = x0; SY[0] = y0; SZ[0] = z0; SX[1] = x1; SY[1] = y1; SZ[1] = z1; SX[2] = x2; SY[2] = y2; SZ[2] = z2; sn = b < 0 ? 1 : c < 0 ? 2 : 3; };
const vai = (x, y, z) => { vx = x; vy = y; vz = z; };
// il punto del segmento ab, o del triangolo abc, più vicino all'origine: in (vx, vy, vz); C2 dice quali vertici restano
let ka = 0, kb = -1, kc = -1;
function seg(a, b) {
  const ax = SX[a], ay = SY[a], az = SZ[a], dx = SX[b] - ax, dy = SY[b] - ay, dz = SZ[b] - az, l = dx * dx + dy * dy + dz * dz, t = l > 1e-18 ? -(ax * dx + ay * dy + az * dz) / l : 0;
  if (t <= 0) { vai(ax, ay, az); ka = a; kb = kc = -1; } else if (t >= 1) { vai(SX[b], SY[b], SZ[b]); ka = b; kb = kc = -1; } else { vai(ax + dx * t, ay + dy * t, az + dz * t); ka = a; kb = b; kc = -1; }
}
function tria(a, b, c) {
  const ax = SX[a], ay = SY[a], az = SZ[a], bx = SX[b], by = SY[b], bz = SZ[b], cx = SX[c], cy = SY[c], cz = SZ[c], ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az;
  const d1 = -(ux * ax + uy * ay + uz * az), d2 = -(wx * ax + wy * ay + wz * az); if (d1 <= 0 && d2 <= 0) { vai(ax, ay, az); ka = a; kb = kc = -1; return; }
  const d3 = -(ux * bx + uy * by + uz * bz), d4 = -(wx * bx + wy * by + wz * bz); if (d3 >= 0 && d4 <= d3) { vai(bx, by, bz); ka = b; kb = kc = -1; return; }
  const e = d1 * d4 - d3 * d2; if (e <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3 || 1e-30); vai(ax + ux * t, ay + uy * t, az + uz * t); ka = a; kb = b; kc = -1; return; }
  const d5 = -(ux * cx + uy * cy + uz * cz), d6 = -(wx * cx + wy * cy + wz * cz); if (d6 >= 0 && d5 <= d6) { vai(cx, cy, cz); ka = c; kb = kc = -1; return; }
  const f = d5 * d2 - d1 * d6; if (f <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6 || 1e-30); vai(ax + wx * t, ay + wy * t, az + wz * t); ka = a; kb = c; kc = -1; return; }
  const g = d3 * d6 - d5 * d4; if (g <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / (d4 - d3 + d5 - d6 || 1e-30); vai(bx + (cx - bx) * t, by + (cy - by) * t, bz + (cz - bz) * t); ka = b; kb = c; kc = -1; return; }
  const s = 1 / (e + f + g || 1e-30), p = f * s, q = e * s; vai(ax + ux * p + wx * q, ay + uy * p + wy * q, az + uz * p + wz * q); ka = a; kb = b; kc = c;
}
function tetra() {   // true: l'origine è dentro
  let best = 1e30, bx = 0, by = 0, bz = 0, ra = 0, rb = -1, rc = -1, fuori = false;
  for (let f = 0; f < 4; f++) {
    const a = f === 3 ? 1 : 0, b = f === 0 ? 1 : f === 1 ? 2 : f === 2 ? 3 : 2, c = f === 0 ? 2 : f === 1 ? 3 : f === 2 ? 1 : 3, d = f === 0 ? 3 : f === 1 ? 1 : f === 2 ? 2 : 0;
    const ax = SX[a], ay = SY[a], az = SZ[a], ux = SX[b] - ax, uy = SY[b] - ay, uz = SZ[b] - az, wx = SX[c] - ax, wy = SY[c] - ay, wz = SZ[c] - az, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const so = -(ax * nx + ay * ny + az * nz), sd = (SX[d] - ax) * nx + (SY[d] - ay) * ny + (SZ[d] - az) * nz; if (so * sd > 0 && Math.abs(sd) > 1e-12) continue; fuori = true;
    tria(a, b, c); const l = vx * vx + vy * vy + vz * vz; if (l < best) { best = l; bx = vx; by = vy; bz = vz; ra = ka; rb = kb; rc = kc; }
  }
  if (!fuori) { vai(0, 0, 0); return true; } vai(bx, by, bz); ka = ra; kb = rb; kc = rc; return false;
}
// rende la distanza, 0 se si toccano; appena è certo che stanno a più di oltre rende 1e9. La direzione da B verso A resta in (vx, vy, vz)
function gjk(A, a0, a1, B, b0, oltre) {
  const o = a0 * 3; vai(A[o] - B[b0], A[o + 1] - B[b0 + 1], A[o + 2] - B[b0 + 2]); if (vx * vx + vy * vy + vz * vz < 1e-12) vx = 1e-3; sn = 0;
  for (let it = 0; it < 28; it++) {
    // appoggio di A verso -v e di B verso v
    let m = 1e30, j = 0; for (let q = a0 * 3, e = a1 * 3; q < e; q += 3) { const d = A[q] * vx + A[q + 1] * vy + A[q + 2] * vz; if (d < m) { m = d; j = q; } }
    const p0 = B[b0] * vx + B[b0 + 1] * vy + B[b0 + 2] * vz, p1 = B[b0 + 3] * vx + B[b0 + 4] * vy + B[b0 + 5] * vz, p2 = B[b0 + 6] * vx + B[b0 + 7] * vy + B[b0 + 8] * vz, k = p0 >= p1 ? (p0 >= p2 ? b0 : b0 + 6) : p1 >= p2 ? b0 + 3 : b0 + 6;
    const wx = A[j] - B[k], wy = A[j + 1] - B[k + 1], wz = A[j + 2] - B[k + 2], vw = vx * wx + vy * wy + vz * wz, vv = vx * vx + vy * vy + vz * vz;
    if (vw > 0 && vw * vw > oltre * oltre * vv) return 1e9;
    if (sn && vv - vw <= 1e-7 * vv + 1e-12) return Math.sqrt(vv);
    for (let q = 0; q < sn; q++) if (SX[q] === wx && SY[q] === wy && SZ[q] === wz) return Math.sqrt(vv);
    SX[sn] = wx; SY[sn] = wy; SZ[sn] = wz; sn++;
    if (sn === 1) vai(wx, wy, wz); else { if (sn === 2) seg(0, 1); else if (sn === 3) tria(0, 1, 2); else if (tetra()) return 0; tieni(ka, kb, kc); }
    if (vx * vx + vy * vy + vz * vz < 1e-8) return 0;
  }
  return Math.sqrt(vx * vx + vy * vy + vz * vz);
}

// ---- il passo
let VA = new Float64Array(6 * 64);   // un pezzo: posa di prima e di adesso
function posa(E, car, F, U) { E[0] = car.x; E[1] = car.y + 0.02; E[2] = car.z; E[3] = F[0]; E[4] = F[1]; E[5] = F[2]; E[6] = U[0]; E[7] = U[1]; E[8] = U[2]; }
const P1 = new Float64Array(9);
function porta(s, i, E, o, ox, oy, oz) {   // i vertici del pezzo i nella posa E, meno l'origine
  const V = s.V, fx = E[3], fy = E[4], fz = E[5], ux = E[6], uy = E[7], uz = E[8], lx = uy * fz - uz * fy, ly = uz * fx - ux * fz, lz = ux * fy - uy * fx, x = E[0] - ox, y = E[1] - oy, z = E[2] - oz;
  for (let q = s.da[i] * 3, e = s.da[i + 1] * 3; q < e; q += 3, o += 3) { const a = V[q], b = V[q + 1], c = V[q + 2]; VA[o] = x + lx * a + ux * b + fx * c; VA[o + 1] = y + ly * a + uy * b + fy * c; VA[o + 2] = z + lz * a + uz * b + fz * c; }
  return o;
}
let ax0 = 0, ay0 = 0, az0 = 0, ax1 = 0, ay1 = 0, az1 = 0;   // scatola del velivolo nel passo, attorno all'origine
function cand(Z, P, a, b, c, ox, oy, oz, S, v) {   // un triangolo che può contare
  const xa = P[a] - ox, xb = P[b] - ox, xc = P[c] - ox; if ((xa > ax1 && xb > ax1 && xc > ax1) || (xa < ax0 && xb < ax0 && xc < ax0)) return;
  const za = P[a + 2] - oz, zb = P[b + 2] - oz, zc = P[c + 2] - oz; if ((za > az1 && zb > az1 && zc > az1) || (za < az0 && zb < az0 && zc < az0)) return;
  const ya = P[a + 1] - oy, yb = P[b + 1] - oy, yc = P[c + 1] - oy; if ((ya > ay1 && yb > ay1 && yc > ay1) || (ya < ay0 && yb < ay0 && yc < ay0)) return;
  if ((xa === xb && ya === yb && za === zb) || (xa === xc && ya === yc && za === zc) || !Number.isFinite(xa + ya + za + xb + yb + zb + xc + yc + zc)) return;   // spenti (un muretto abbattuto, un balcone smontato) o senza un posto
  const n = Z.nc; if (n >= Z.CS.length) { Z.CS = cresci(Z.CS, n + 1); Z.CV = cresci(Z.CV, n + 1); Z.C = cresci(Z.C, (n + 1) * 9); } const C = Z.C, o = n * 9; C[o] = xa; C[o + 1] = ya; C[o + 2] = za; C[o + 3] = xb; C[o + 4] = yb; C[o + 5] = zb; C[o + 6] = xc; C[o + 7] = yc; C[o + 8] = zc; Z.CS[n] = S; Z.CV[n] = v; Z.nc++;
}
let TR = new Float32Array(9 * 512);   // oggetto messo in posa
const M16 = new Float64Array(12);
function inPosa(P, n, ox, oy, oz, Z, S, da = 0, K = null) {   // P: triangoli sciolti; matrice in M16
  if (TR.length < 9) TR = new Float32Array(9); const M = M16;
  for (let q = da; q < da + n * 9; q += 9) {
    for (let e = 0; e < 9; e += 3) { const x = P[q + e], y = P[q + e + 1], z = P[q + e + 2]; TR[e] = M[0] * x + M[3] * y + M[6] * z + M[9] - ox; TR[e + 1] = M[1] * x + M[4] * y + M[7] * z + M[10] - oy; TR[e + 2] = M[2] * x + M[5] * y + M[8] * z + M[11] - oz; }
    cand(Z, TR, 0, 3, 6, 0, 0, 0, S, K ? K[(q - da) / 9 | 0] : 0);
  }
}
function matrice(x, y, z, yaw, p, r) {   // come rotation (-p, yaw, -r) 'YXZ' di three.js
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(-p), sx = Math.sin(-p), cz = Math.cos(-r), sz = Math.sin(-r), M = M16;
  M[0] = cy * cz + sy * sx * sz; M[1] = cx * sz; M[2] = cy * sx * sz - sy * cz; M[3] = sy * sx * cz - cy * sz; M[4] = cx * cz; M[5] = sy * sz + cy * sx * cz; M[6] = sy * cx; M[7] = -sx; M[8] = cy * cx; M[9] = x; M[10] = y; M[11] = z;
}
function corpo(R) {   // (gt72) un'auto che rotola o sta lì rovesciata: com'è davvero, non dritta sulle ruote
  const { x, y, z, w } = R.quat, p = R.pos, M = M16; M[0] = 1 - 2 * (y * y + z * z); M[1] = 2 * (x * y + z * w); M[2] = 2 * (x * z - y * w); M[3] = 2 * (x * y - z * w); M[4] = 1 - 2 * (x * x + z * z); M[5] = 2 * (y * z + x * w); M[6] = 2 * (x * z + y * w); M[7] = 2 * (y * z - x * w); M[8] = 1 - 2 * (x * x + y * y); M[9] = p.x; M[10] = p.y; M[11] = p.z;
}
const VEI = -1000000, OGG = -1;   // di chi è un candidato: >= 0 blocco, sotto oggetto o veicolo
function veicolo(Z, w, b, R, ox, oy, oz, car) {   // b: un cerchio di world.dyn o dynT; o: la scheda del veicolo di chi è
  const o = b.o; if (!o || o === Z.vis || Math.abs(b.c[0] - ox) > R + 9 || Math.abs(b.c[1] - oz) > R + 9 || Math.abs(b.y0 - oy) > R + 9) return; Z.vis = o;
  const k = o.M ? o.M.veh : o.k, L = w.formaVeicolo && w.formaVeicolo(k); if (!L || (o.M && o.M === Z.mio)) return; const i = Z.X.indexOf(o) < 0 ? Z.X.push(o) - 1 : Z.X.indexOf(o);
  const g = o.M && o.M.group && o.M.group.matrix, e = g && g.elements; if (e) { o.M.group.updateMatrix(); const M = M16; M[0] = e[0]; M[1] = e[1]; M[2] = e[2]; M[3] = e[4]; M[4] = e[5]; M[5] = e[6]; M[6] = e[8]; M[7] = e[9]; M[8] = e[10]; M[9] = e[12]; M[10] = e[13]; M[11] = e[14]; } else if (o.rib) corpo(o.rib); else matrice(o.x, o.y, o.z, o.yaw, o.pitch || 0, 0);
  inPosa(L.P, L.n, ox, oy, oz, Z, VEI - i);
}
// Muove il velivolo dalla posa del passo prima a quella di adesso e dice che cosa ha toccato. Contatti in Z.t (Z.n): parte, normale verso il
// velivolo, velocità contro la faccia (vn), punto, che cosa è. terra: sulle ruote (contano solo le cose ferme)
export function tocca(car, A, k, dt, terra = false, mio = null) {
  const w = car.w, s = sagoma(k), Z = A.vic || (A.vic = new Vicinato()); Z.n = 0; Z.mio = mio; if (!s) return 0; posa(P1, car, A.F, A.U); const p0 = Z.p0, V = A.V;
  if (!Z.ok || Math.abs(P1[0] - p0[0]) + Math.abs(P1[1] - p0[1]) + Math.abs(P1[2] - p0[2]) > 30) { p0.set(P1); Z.ok = true; }   // appena comparso, o spostato di peso
  const ox = P1[0], oy = P1[1], oz = P1[2], R = s.R + 0.1, dx = p0[0] - ox, dy = p0[1] - oy, dz = p0[2] - oz;
  if (ox - R < Z.x0 || ox + R > Z.x1 || oy - R < Z.y0 || oy + R > Z.y1 || oz - R < Z.z0 || oz + R > Z.z1 || Z.cam !== w.cambi || (w.fac && Z.gb !== w.fac.giro)) raccogli(w, Z, R, ox, oy, oz, V[0], V[1], V[2]);
  // scatola di tutto il passo
  ax0 = Math.min(0, dx) - R; ax1 = Math.max(0, dx) + R; ay0 = Math.min(0, dy) - R; ay1 = Math.max(0, dy) + R; az0 = Math.min(0, dz) - R; az1 = Math.max(0, dz) + R; Z.nc = 0; Z.X.length = 0; Z.vis = null;
  // stretta sulle ali: metà apertura lungo L, il resto è corto
  stringi(s, p0, P1, ox, oy, oz);
  const x0 = ax0 + ox, x1 = ax1 + ox, y0 = ay0 + oy, y1 = ay1 + oy, z0 = az0 + oz, z1 = az1 + oz, B = Z.B;
  for (let b = 0, o = 0; b < Z.nb; b++, o += 6) {
    if (B[o] > x1 || B[o + 3] < x0 || B[o + 2] > z1 || B[o + 5] < z0 || B[o + 1] > y1 || B[o + 4] < y0) continue; const S = Z.S[b], P = S.P, I = S.I, f = Z.F[b];
    for (let q = Z.Q[b] * BL * 3, e = Math.min(S.nt * 3, q + BL * 3); q < e; q += 3) { const a = I ? I[q] : q, n = Z.nc; cand(Z, P, a * 3, (I ? I[q + 1] : q + 1) * 3, (I ? I[q + 2] : q + 2) * 3, ox, oy, oz, b, a); if (f > 1 && Z.nc > n && pronto(w, S.g, f, a)) Z.nc = n; }
  }
  for (let q = 0; q < Z.no; q++) {
    const o = Z.O[q]; if ((o.c && (o.c.dead || (terra && o.t !== 3 && (o.t !== 4 || o.c.parts)))) || o.x - o.r > x1 || o.x + o.r < x0 || o.z - o.r > z1 || o.z + o.r < z0 || o.y0 > y1 || o.y1 < y0) continue;
    if (o.t === 2) { const e = o.a.it[o.k], I = e[0].i, v = e[1] * 3, P = o.a.P; for (let i = 0; i < I.length; i += 3) cand(Z, P, v + I[i] * 3, v + I[i + 1] * 3, v + I[i + 2] * 3, ox, oy, oz, OGG - q, 0); }
    else if (o.t === 1) { const M = o.a.instanceMatrix.array, i = o.k * 16, D = M16; D[0] = M[i]; D[1] = M[i + 1]; D[2] = M[i + 2]; D[3] = M[i + 4]; D[4] = M[i + 5]; D[5] = M[i + 6]; D[6] = M[i + 8]; D[7] = M[i + 9]; D[8] = M[i + 10]; D[9] = M[i + 12]; D[10] = M[i + 13]; D[11] = M[i + 14]; inPosa(o.A.P, o.A.n, ox, oy, oz, Z, OGG - q, 0, o.A.K); }
    else if (o.t === 4) {
      let im = o.a, i = o.k, e = null; if (im) e = im.instanceMatrix.array; else { const c = o.c; if (c.gone) continue; if (c.g) { c.g.updateMatrix(); im = c.g; e = im.matrix.elements; i = 0; } else { im = c.im; i = c.i; if (!im || i < 0) continue; e = im.instanceMatrix.array; } }
      const j = i * 16, D = M16, F = sciolti(im.geometry); if (!o.a && (Math.abs(e[j + 12] - ox) > R + F.r + 5 || Math.abs(e[j + 14] - oz) > R + F.r + 5 || Math.abs(e[j + 13] - oy) > R + F.r + 5)) continue;
      D[0] = e[j]; D[1] = e[j + 1]; D[2] = e[j + 2]; D[3] = e[j + 4]; D[4] = e[j + 5]; D[5] = e[j + 6]; D[6] = e[j + 8]; D[7] = e[j + 9]; D[8] = e[j + 10]; D[9] = e[j + 12]; D[10] = e[j + 13]; D[11] = e[j + 14]; inPosa(F.P, F.n, ox, oy, oz, Z, OGG - q);
    } else if (!terra) { matrice(o.x, o.y, o.z, o.yaw, o.p, o.ro); inPosa(o.a.P, o.a.n, ox, oy, oz, Z, OGG - q); }
  }
  if (!terra) { for (const b of w.dyn) veicolo(Z, w, b, R, ox, oy, oz, car); for (const b of w.dynT) veicolo(Z, w, b, R, ox, oy, oz, car); }
  if (Z.nc) prova(Z, s, A, p0, ox, oy, oz, dt, terra);
  p0.set(P1); return Z.n;
}
function pronto(w, g, f, v) {   // un triangolo lontano il cui riquadro è già quello vero: non si vede più
  const a = g.attributes, q = f === 2 ? a.finfo.array[v * 4 + 1] : 0, j = f === 2 ? Math.floor(q / 64 + 0.001) : a.cas.array[v * 4 + 1], i = f === 2 ? Math.round(q - j * 64) : a.cas.array[v * 4], t = w.tiles.get(i + '_' + j); return !!t && !!t.ready;
}
function stringi(s, p0, p1, ox, oy, oz) {   // la scatola vera, dagli estremi di tutti i vertici nelle due pose (sei mezze larghezze della sagoma)
  if (!s.e) { const e = s.e = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let q = 0; q < s.nv; q++) for (let k = 0; k < 3; k++) { e[k] = Math.min(e[k], s.V[q * 3 + k]); e[k + 3] = Math.max(e[k + 3], s.V[q * 3 + k]); } }
  const e = s.e; let a = 1e9, b = 1e9, c = 1e9, d = -1e9, f = -1e9, g = -1e9;
  for (let k = 0; k < 2; k++) {
    const E = k ? p1 : p0, fx = E[3], fy = E[4], fz = E[5], ux = E[6], uy = E[7], uz = E[8], lx = uy * fz - uz * fy, ly = uz * fx - ux * fz, lz = ux * fy - uy * fx, cx = (e[0] + e[3]) / 2, cy = (e[1] + e[4]) / 2, cz = (e[2] + e[5]) / 2, hx = (e[3] - e[0]) / 2, hy = (e[4] - e[1]) / 2, hz = (e[5] - e[2]) / 2;
    const X = E[0] - ox + lx * cx + ux * cy + fx * cz, Y = E[1] - oy + ly * cx + uy * cy + fy * cz, W = E[2] - oz + lz * cx + uz * cy + fz * cz, rx = Math.abs(lx) * hx + Math.abs(ux) * hy + Math.abs(fx) * hz, ry = Math.abs(ly) * hx + Math.abs(uy) * hy + Math.abs(fy) * hz, rz = Math.abs(lz) * hx + Math.abs(uz) * hy + Math.abs(fz) * hz;
    a = Math.min(a, X - rx); d = Math.max(d, X + rx); b = Math.min(b, Y - ry); f = Math.max(f, Y + ry); c = Math.min(c, W - rz); g = Math.max(g, W + rz);
  }
  ax0 = a - 0.05; ay0 = b - 0.05; az0 = c - 0.05; ax1 = d + 0.05; ay1 = f + 0.05; az1 = g + 0.05;
}
function prova(Z, s, A, p0, ox, oy, oz, dt, terra) {
  const C = Z.C, fermo = !(dt > 0);
  if (VA.length < s.max * 6) VA = new Float64Array(s.max * 6);
  for (let i = 0; i < s.n; i++) {
    const chi = s.chi[i]; if ((chi === CARRELLO && A.gear < 0.5) || (terra && (chi === CARRELLO || chi === RUOTE)) || (chi === ROTORE && A.spool < 0.05)) continue;
    const m = s.da[i + 1] - s.da[i]; let o = porta(s, i, p0, 0, ox, oy, oz); o = porta(s, i, P1, o, ox, oy, oz);
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, gx = 0, gy = 0, gz = 0;
    for (let q = 0; q < o; q += 3) { const x = VA[q], y = VA[q + 1], z = VA[q + 2], g = q < m * 3 ? -1 : 1; gx += g * x; gy += g * y; gz += g * z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    x0 -= TOC; y0 -= TOC; z0 -= TOC; x1 += TOC; y1 += TOC; z1 += TOC; const f = fermo ? 0 : 1 / (m * dt); gx *= f; gy *= f; gz *= f;   // la velocità di questo pezzo, col giro
    for (let q = 0, c = 0; q < Z.nc; q++, c += 9) {
      const xa = C[c], xb = C[c + 3], xc = C[c + 6]; if ((xa > x1 && xb > x1 && xc > x1) || (xa < x0 && xb < x0 && xc < x0)) continue;
      const ya = C[c + 1], yb = C[c + 4], yc = C[c + 7]; if ((ya > y1 && yb > y1 && yc > y1) || (ya < y0 && yb < y0 && yc < y0)) continue;
      const za = C[c + 2], zb = C[c + 5], zc = C[c + 8]; if ((za > z1 && zb > z1 && zc > z1) || (za < z0 && zb < z0 && zc < z0)) continue;
      if (!(gjk(VA, 0, 2 * m, C, c, TOC) <= TOC)) continue;
      // tocca. La normale: da dove si veniva; se c'era già dentro, quella della faccia dalla parte del pezzo
      let d = gjk(VA, 0, m, C, c, 1e9), nx = vx, ny = vy, nz = vz, gia = false; if (d < 0.002) { gia = true; nx = (yb - ya) * (zc - za) - (zb - za) * (yc - ya); ny = (zb - za) * (xc - xa) - (xb - xa) * (zc - za); nz = (xb - xa) * (yc - ya) - (yb - ya) * (xc - xa); let mx = 0, my = 0, mz = 0; for (let e = 0; e < m * 3; e += 3) { mx += VA[e]; my += VA[e + 1]; mz += VA[e + 2]; } if (nx * (mx / m - xa) + ny * (my / m - ya) + nz * (mz / m - za) < 0) { nx = -nx; ny = -ny; nz = -nz; } }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const vn = -(gx * nx + gy * ny + gz * nz);
      // l'inclinazione della faccia, per chi ci si vuole posare
      const ex = (yb - ya) * (zc - za) - (zb - za) * (yc - ya), ey = (zb - za) * (xc - xa) - (xb - xa) * (zc - za), ez = (xb - xa) * (yc - ya) - (yb - ya) * (xc - xa), piano = Math.abs(ey) / (Math.hypot(ex, ey, ez) || 1);
      const S = Z.CS[q]; let t = null; for (let e = 0; e < Z.n; e++) if (Z.t[e].S === S && Z.t[e].chi === chi) { t = Z.t[e]; break; } if (t && t.vn >= vn) continue;
      if (!t) { if (Z.n >= 48) return; t = Z.t[Z.n] || (Z.t[Z.n] = { S: 0, chi: 0, nx: 0, ny: 0, nz: 0, vn: 0, x: 0, y: 0, z: 0, lx: 0, lz: 0, alto: 0, piano: 0, gia: false, v: 0, d: 0 }); Z.n++; }
      t.S = S; t.chi = chi; t.nx = nx; t.ny = ny; t.nz = nz; t.vn = vn; t.gia = gia; t.v = Z.CV[q]; t.piano = piano; t.d = d; const cima = Math.max(ya, yb, yc);
      const cx = s.V[s.da[i] * 3], cz = s.V[s.da[i] * 3 + 2]; t.lx = cx; t.lz = cz; t.x = Math.max(Math.min(xa, xb, xc), Math.min(Math.max(xa, xb, xc), (x0 + x1) / 2)) + ox; t.y = Math.max(Math.min(ya, yb, yc), Math.min(cima, (y0 + y1) / 2)) + oy; t.z = Math.max(Math.min(za, zb, zc), Math.min(Math.max(za, zb, zc), (z0 + z1) / 2)) + oz;
      // quota della faccia lì dove si tocca: un impalcato in salita ha triangoli lunghi, e la loro cima può stare metri più su
      t.alto = oy + (piano > 0.5 ? Math.max(Math.min(ya, yb, yc), Math.min(cima, ya - (ex * (t.x - ox - xa) + ez * (t.z - oz - za)) / ey)) : cima);
    }
  }
}
// ---- che cosa è quello che si è toccato: { t: 'muro' | 'cavo' | 'muretto' | 'albero' | 'chioma' | 'palo' | 'auto', c }
const CHE = { t: 'muro', c: null };
export function cheCosa(w, Z, t) {
  CHE.t = 'muro'; CHE.c = null;
  if (t.S >= 0) {
    if (Z.F[t.S] === 1) { CHE.t = 'cavo'; return CHE; } const g = Z.S[t.S].g;
    if (Z.F[t.S] === 0) {   // un muretto, una siepe, una recinzione: si sfasciano (il pezzo di mesh è scritto nel loro ingombro)
      NEAR.length = 0; w.nearColliders(t.x, t.z, 1.5, NEAR); for (const c of NEAR) if (c.w && c.w.g === g && t.v >= c.w.v0 && t.v < c.w.v1) { CHE.t = 'muretto'; CHE.c = c; return CHE; }
      if (w.caviNear) { const L = w.caviNear(t.x, t.z, 1); if (L) for (const c of L) if (c[7] > 1 || c[8]) { const dx = c[4] - c[1], dy = c[6] - c[3], dz = c[5] - c[2], e = Math.max(0, Math.min(1, ((t.x - c[1]) * dx + (t.z - c[2]) * dz) / (dx * dx + dz * dz || 1))); if (Math.abs(t.y - c[3] - dy * e) < 0.6 && Math.hypot(t.x - c[1] - dx * e, t.z - c[2] - dz * e) < Math.hypot(c[8], c[9]) + 0.4) { CHE.t = 'cavo'; return CHE; } } }
    }
    return CHE;
  }
  if (t.S <= VEI) { CHE.t = 'auto'; CHE.c = Z.X[VEI - t.S]; return CHE; }
  const o = Z.O[OGG - t.S]; CHE.c = o.c; CHE.t = o.t === 3 || (o.t === 4 && !o.a) ? 'auto' : o.t === 1 ? (t.v ? 'chioma' : 'albero') : o.c ? 'palo' : 'muro'; return CHE;
}
// la faccia quasi in piano più alta sotto (x, z), fra y0 e y1: il tetto su cui ci si posa davvero. -1e9 se non c'è
export function piano(Z, x, z, y0, y1) {
  let m = -1e9; const B = Z.B;
  for (let b = 0, o = 0; b < Z.nb; b++, o += 6) { if (Z.F[b] || B[o] > x || B[o + 3] < x || B[o + 2] > z || B[o + 5] < z || B[o + 1] > y1 || B[o + 4] < y0) continue; const S = Z.S[b], P = S.P, I = S.I;
    for (let q = Z.Q[b] * BL * 3, e = Math.min(S.nt * 3, q + BL * 3); q < e; q += 3) { const a = (I ? I[q] : q) * 3, c = (I ? I[q + 1] : q + 1) * 3, d = (I ? I[q + 2] : q + 2) * 3, ux = P[c] - P[a], uz = P[c + 2] - P[a + 2], wx = P[d] - P[a], wz = P[d + 2] - P[a + 2], D = ux * wz - uz * wx; if (Math.abs(D) < 1e-6) continue; const px = x - P[a], pz = z - P[a + 2], s = (px * wz - pz * wx) / D, t = (ux * pz - uz * px) / D; if (s < -1e-4 || t < -1e-4 || s + t > 1.0002) continue; const y = P[a + 1] + (P[c + 1] - P[a + 1]) * s + (P[d + 1] - P[a + 1]) * t; if (y >= y0 && y <= y1 && y > m && Math.hypot(P[c + 1] - P[a + 1], P[d + 1] - P[a + 1]) < 0.5 * Math.max(Math.hypot(ux, uz), Math.hypot(wx, wz))) m = y; } }
  return m;
}
export const misure = { gjk, indice, solidi, sagoma, VA: () => VA };   // prove
