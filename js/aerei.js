// Velivoli (gt59): i modelli. Sei macchine di fantasia più l'idrovolante, disegnate in codice con gli attrezzi di js/aeroforme.js:
//   rondine   ala alta da turismo, la più facile        saetta     acrobatico monoposto col ruotino di coda
//   gabbiano  bimotore da trasporto leggero             falco      caccia a reazione con postbruciatore
//   libellula elicottero leggero a bolla                calabrone  elicottero grande da soccorso e da lavoro
//   albatro   l'idrovolante, coi galleggianti e le rotelle
// L'origine è a terra sotto il baricentro (y = 0 dove toccano le ruote, o la linea di galleggiamento). Ognuno esce in tre versioni:
// vicino con le parti mobili (airModel), vicino fermo tutto in un pezzo (airGeo hi: velivoli parcheggiati) e lontano (airGeo lo).
import * as THREE from 'three';
import { carMaterial, freeCarMat, GLASS_AEREI as GLASS } from './models.js?v=gt101';
import { HELM } from './boats.js?v=gt101';
import { Kit, Corpo, ala, rigaAla, geometria, box, ball, cylX, cylY, cylZ, rod, strut, sedile, cruscotto, cloche, ruota, pala, v3 } from './aeroforme.js?v=gt101';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, PI = Math.PI;
const W = '#eef0ec', W2 = '#dfe2df', INK = '#24272b', MET = '#9aa0a5', DARK = '#17181a', GOM = '#1c1c1e', SEAM = '#8f9594', LUCE = '#fff3d6', T = ['#ffffff', 1];   // T: tinta del velivolo

// ingombri e quote per il resto del gioco (stessa forma delle barche: P.k, L, W, hr altezza del corpo, top, plane); eng: da dove esce il fumo
export const AIR_SHAPES = {
  a_rondine: { k: 'a_rondine', eng: [0, 1.3, 1.9], L: 7.2, W: 1.3, hr: 2, top: 2.7, plane: true, air: true, span: 10.4 },
  a_saetta: { k: 'a_saetta', eng: [0, 1.35, 1.4], L: 6.4, W: 1.1, hr: 1.9, top: 2.2, plane: true, air: true, span: 7.6 },
  a_gabbiano: { k: 'a_gabbiano', eng: [2.75, 1.9, 2.2], L: 13.4, W: 2, hr: 3, top: 4.7, plane: true, air: true, span: 17 },
  a_falco: { k: 'a_falco', eng: [0, 2.2, -4.5], L: 14.4, W: 2.2, hr: 2.8, top: 4.4, plane: true, air: true, span: 9.2 },
  a_libellula: { k: 'a_libellula', eng: [0, 2.1, -0.7], L: 6.8, W: 1.6, hr: 2.3, top: 2.7, plane: true, air: true, heli: true, span: 7.8 },
  a_calabrone: { k: 'a_calabrone', eng: [0, 2.9, 0], L: 13.4, W: 2.2, hr: 3.2, top: 4.4, plane: true, air: true, heli: true, span: 13.2 },
  a_albatro: { k: 'a_albatro', eng: [0, 2.4, 3.3], L: 8.6, W: 1.6, hr: 3.2, top: 3.8, plane: true, air: true, float: true, span: 11 },
};
// posto del pilota (x a sinistra, z, seat = anca sopra l'origine) e posa, nello stesso formato delle barche
const SIT = (o = {}) => ({ lean: -0.12, arm: 0.85, el: 0.75, thigh: 1.45, knee: 1.25, ...o });
export const POSTI = {
  a_rondine: { x: 0.27, z: 0.12, seat: 0.98, R: SIT() }, a_saetta: { x: 0, z: -0.72, seat: 1.02, R: SIT({ lean: -0.2, arm: 0.6, el: 0.6, knee: 1.05 }) }, a_gabbiano: { x: 0.42, z: 3.55, seat: 1.72, R: SIT() },
  a_falco: { x: 0, z: 2.95, seat: 1.78, occ: 0.95, R: SIT({ lean: -0.28, arm: 0.5, el: 0.6, thigh: 1.5, knee: 1.0 }) }, a_libellula: { x: -0.33, z: 0.3, seat: 1.02, R: SIT({ arm: 0.55 }) }, a_calabrone: { x: -0.48, z: 3.35, seat: 1.62, R: SIT({ arm: 0.55 }) }, a_albatro: { x: 0.28, z: 1.15, seat: 2.02, R: SIT() },
};
Object.assign(HELM, POSTI);

// ================================================================ pezzi comuni
const RING = [0, 14, 28, 42, 58, 72, 84, 92, 102, 118, 138, 160, 180], RLO = [0, 42, 84, 102, 138, 180];
const ring = (k, ...more) => [...new Set([...(k.hi ? RING : RLO), ...more])].sort((a, b) => a - b);
function ogiva(k, name, C, r, z, hex, pm = 0) {   // ogiva dell'elica, gira con le pale
  const S = k.P[name] || k.part(name, C, [0, 0, 1]); new Corpo([[z, C[1], r, r, r, 2, 2, C[0]], [z + r * 0.8, C[1], r * 0.86, r * 0.86, r * 0.86, 2, 2, C[0]], [z + r * 1.6, C[1], r * 0.45, r * 0.45, r * 0.45, 2, 2, C[0]], [z + r * 1.95, C[1], 0.01, 0.01, 0.01, 2, 2, C[0]]]).pelle(k, { n: k.hi ? 6 : 2, as: k.hi ? [0, 30, 60, 90, 120, 150, 180] : [0, 60, 120, 180] }, () => [hex, pm], S); return S;
}
function elica(k, name, C, R, nb, c, hex, spin, sr, sz) { const S = k.part(name, C, [0, 0, 1]); S.r = R; S.pale = nb; for (let i = 0; i < nb; i++) pala(S, C, i / nb * 2 * PI + 0.3, sr * 0.7, R, c, hex, '#d9b32a', 0.95, 0.35, k.hi); ogiva(k, name, C, sr, sz, spin[0], spin[1]); return S; }
const via = (S, x, y, z, r, hex, pm = 2) => ((S.luci || (S.luci = [])).push([x, y, z, hex]), S).add(ball(r, x, y, z, 1, 0.8, 1.6, 6), hex, pm);   // luci di via: rossa a sinistra, verde a destra
const LVIA = (m) => (m > 0 ? '#ff2a1c' : '#1cff58');
// carenatura di una ruota
function scarpa(k, S, x, y, z, l, w, h, col) { new Corpo([[z - l * 0.62, y + h * 0.1, 0.01, 0.01, 0.01, 2, 2, x], [z - l * 0.3, y + 0.02, w * 0.36, h * 0.36, h * 0.3, 2.2, 2.4, x], [z + l * 0.02, y, w * 0.5, h * 0.5, h * 0.46, 2.4, 3, x], [z + l * 0.26, y, w * 0.44, h * 0.42, h * 0.42, 2.2, 2.8, x], [z + l * 0.38, y, 0.02, 0.02, 0.02, 2, 2, x]]).pelle(k, { n: k.hi ? 8 : 3, as: k.hi ? [0, 40, 75, 105, 140, 180] : [0, 90, 180] }, col, S); }
const tubo = (S, pts, r, hex, n = 6) => { for (let i = 0; i + 1 < pts.length; i++) S.add(rod(r, pts[i], pts[i + 1], n), hex); };

// ================================================================ Rondine: ala alta a sbalzo controventata, triciclo carenato
function rondine(k) {
  const F = new Corpo([[2.46, 1.2, 0.3, 0.25, 0.27, 2.3], [2.36, 1.2, 0.41, 0.33, 0.38, 2.5], [2.0, 1.19, 0.49, 0.4, 0.45, 2.7], [1.5, 1.18, 0.54, 0.44, 0.52, 2.9], [1.24, 1.18, 0.56, 0.48, 0.54, 3], [0.72, 1.18, 0.58, 0.8, 0.55, 3], [-0.6, 1.2, 0.57, 0.8, 0.54, 3], [-1.25, 1.26, 0.48, 0.68, 0.48, 2.7], [-2.4, 1.4, 0.29, 0.38, 0.32, 2.4], [-3.6, 1.52, 0.15, 0.2, 0.2, 2.2], [-4.3, 1.58, 0.05, 0.12, 0.12, 2]]);
  const vetro = (z, d) => (z > 0.72 && z < 1.24 && d < 84) || (z > -0.3 && z < 0.62 && d > 42 && d < 84) || (z > -1.05 && z < -0.4 && d > 42 && d < 84) || (z > -1.5 && z < -1.14 && d > 42 && d < 72);
  F.pelle(k, { n: k.hi ? 24 : 7, zs: k.hi ? [1.24, 0.72, 0.62, -0.3, -0.4, -1.05, -1.14, -1.5] : [1.24, 0.72, -1.05], as: ring(k), capF: INK, capR: W }, (z, d) => (vetro(z, d) ? ['v', z > 0.7 ? 0.2 : 0.32] : d > 92 && d < 102 ? T : d >= 102 && d < 118 && z < 1.3 ? ['#c9cdca', 0] : d < 42 && z < -1.5 && z > -4 ? [W, 0] : [W, 0]));
  // muso: prese d'aria, scarico, sportello, viti
  elica(k, 'elica', [0, 1.22, 2.6], 0.94, 2, 0.17, '#2b2d30', T, 0.17, 2.47);
  // abitacolo
  if (k.hi) {
    const S = k.B; F.piano(S, -1.1, 1.2, 0.82, '#3b3a37'); for (const x of [0.27, -0.27]) sedile(S, x, 0.92, 0.1, 0.44, '#6b5a45'); S.add(box(0.84, 0.14, 0.42, 0, 1.0, -0.66), '#6b5a45', 8, false); S.add(box(0.84, 0.5, 0.1, 0, 1.3, -0.9, -0.18), '#6b5a45', 8, false);
    cruscotto(S, 0, 1.36, 0.92, 0.98, 0.32, 6); for (const x of [0.27, -0.27]) cloche(S, x, 1.28, 0.6, true); S.add(box(0.12, 0.05, 0.16, 0, 1.12, 0.78), DARK, 8, false); S.add(rod(0.012, [0.04, 1.2, 0.86], [0.04, 1.2, 0.74]), '#c33', 8);
    for (const s of [1, -1]) S.add(ball(0.13, s * 0.2, 1.24, 2.45, 1.1, 0.62, 0.35, 10), '#0c0d0e'); S.add(ball(0.075, 0, 0.98, 2.42, 1.2, 0.9, 0.5, 8), LUCE, 2);
    F.giro(S, 1.5, 0.012, SEAM); F.giro(S, 2.33, 0.012, SEAM, 60, 300); F.linea(S, [[1.5, 72], [2.33, 72]], 0.01, SEAM); F.linea(S, [[1.5, 288], [2.33, 288]], 0.01, SEAM); F.giro(S, -1.7, 0.01, SEAM); F.giro(S, -2.9, 0.01, SEAM);
    for (const s of [1, -1]) { const D = (z, d) => [z, s > 0 ? d : 360 - d]; F.linea(S, [D(0.66, 40), D(0.66, 128)], 0.014, INK); F.linea(S, [D(-0.35, 40), D(-0.35, 128)], 0.014, INK); F.linea(S, [D(0.66, 128), D(-0.35, 128)], 0.014, INK); const h = F.at(-0.22, s > 0 ? 97 : 263, 0.012); S.add(box(0.02, 0.03, 0.13, ...h), '#5c6064', 0, false);
      F.chiazza(S, 1.72, 1.98, s > 0 ? 96 : 264, s > 0 ? 110 : 250, '#2a2c2e'); F.linea(S, [D(1.2, 96.5), D(-3.9, 96.5)], 0.018, '#f4f4f0'); S.add(box(0.03, 0.03, 0.3, s * 0.5, 0.66, 0.35), '#6c7074', 0, false); }
    S.add(rod(0.028, [0.26, 0.72, 1.7], [0.3, 0.6, 1.5], 8), '#77706a'); S.add(rod(0.006, [0, 2.12, -1.5], [0, 2.42, -1.75]), INK); S.add(ball(0.05, 0, 2.2, -0.7, 1, 0.7, 1.3, 8), '#ff4030', 4);
  }
  // ali: rettangolari fino a metà, poi rastremate; punta tinta, riga all'attacco
  const G = 0.84; ala(k, [{ p: [0, 2.02, 0.8], c: 1.56, t: 0.13 }, { p: [2.7, 2.08, 0.8], c: 1.56, t: 0.13, tw: 0 }, { p: [4.95, 2.14, 0.7], c: 1.18, t: 0.12, tw: -0.03 }, { p: [5.18, 2.17, 0.58], c: 0.86, t: 0.1, tw: -0.03 }], {
    due: true, ns: 6, cuts: [G, G + 0.03], mob: [{ k: 'flap', a: 0.12, b: 0.51, u: 0.72 }, { k: 'alett', a: 0.53, b: 0.955, u: 0.74 }], col: (s, u) => (s > G && s < G + 0.03 ? ['#ffffff', 0] : s > G ? T : [W, 0]),
    each: (m, pt, nr) => { via(k.B, ...pt(1, 0.3, 0), 0.05, LVIA(m)); if (!k.hi) return; for (const s of [0.2, 0.35, 0.5, 0.65, 0.8]) for (const h of [1, -1]) rigaAla(k.B, pt, nr, [s, 0.04], [s, 0.7], h, 0.008, '#c3c8c5'); rigaAla(k.B, pt, nr, [0.12, 0.3], [0.95, 0.3], 1, 0.008, '#c3c8c5', 0.006, 0, 6); const c = pt(0.3, 0.3, 1); k.B.add(cylY(0.045, 0.045, 0.012, c[0], c[1] + 0.004, c[2], 10), '#b8302a'); if (m > 0) { const a = pt(0.6, 0, 0); k.B.add(rod(0.012, [a[0], a[1] - 0.2, a[2] + 0.18], [a[0], a[1] - 0.2, a[2] - 0.2]), MET); k.B.add(rod(0.012, [a[0], a[1] - 0.2, a[2] - 0.15], [a[0], a[1], a[2] - 0.15]), MET); } } });
  for (const m of [1, -1]) { strut(k.B, [m * 0.5, 0.74, 0.22], [m * 2.62, 1.99, 0.3], 0.13, 0.045, W, 0); if (k.hi) strut(k.B, [m * 2.45, 1.9, 0.3], [m * 2.5, 2.05, 0.02], 0.07, 0.03, W, 0); }
  // impennaggi
  ala(k, [{ p: [0, 1.66, -2.35], c: 1.95, t: 0.05, n: [1, 0, 0] }, { p: [0, 1.86, -3.08], c: 1.24, t: 0.09, n: [1, 0, 0] }, { p: [0, 2.62, -3.62], c: 0.76, t: 0.09, n: [1, 0, 0] }, { p: [0, 2.7, -3.75], c: 0.58, t: 0.08, n: [1, 0, 0] }], { cam: 0, mob: [{ k: 'timone', a: 0.2, b: 0.97, u: 0.58 }], cuts: [0.62, 0.68], col: (s) => (s > 0.68 ? T : s > 0.62 ? ['#ffffff', 0] : s < 0.62 && s > 0.3 ? T : [W, 0]) });
  ala(k, [{ p: [0.04, 1.6, -3.42], c: 0.92, t: 0.09 }, { p: [1.62, 1.63, -3.56], c: 0.66, t: 0.08 }, { p: [1.74, 1.64, -3.66], c: 0.48, t: 0.07 }], { cam: 0, due: true, mob: [{ k: 'equi', a: 0.08, b: 0.97, u: 0.56 }], cuts: [0.8], col: (s) => (s > 0.8 ? T : [W, 0]) });
  k.B.add(ball(0.035, 0, 2.74, -4.0, 1, 1, 1.5, 6), '#ffffff', 5); k.B.add(ball(0.04, 0, 1.58, -4.33, 1, 1, 1, 6), '#fff', 2);
  // carrello fisso
  for (const m of [1, -1]) { strut(k.B, [m * 0.4, 0.74, -0.3], [m * 1.06, 0.32, -0.42], 0.17, 0.045, W, 0, 0.11); ruota(k.B, 0.2, 0.13, m * 1.12, 0.2, -0.42, k.hi); scarpa(k, k.B, m * 1.12, 0.27, -0.42, 0.86, 0.24, 0.36, (z, d) => (d < 92 ? [W, 0] : T)); }
  strut(k.B, [0, 0.76, 1.62], [0, 0.3, 1.72], 0.1, 0.06, MET); ruota(k.B, 0.17, 0.11, 0, 0.17, 1.72, k.hi); scarpa(k, k.B, 0, 0.23, 1.72, 0.7, 0.2, 0.3, (z, d) => (d < 92 ? [W, 0] : T));
}

// ================================================================ Saetta: acrobatico, ala media, tettuccio a goccia, ruotino di coda
function saetta(k) {
  const F = new Corpo([[1.98, 1.3, 0.34, 0.34, 0.34, 2], [1.86, 1.3, 0.44, 0.44, 0.44, 2], [1.4, 1.3, 0.5, 0.5, 0.5, 2.1], [0.9, 1.29, 0.5, 0.48, 0.51, 2.3], [0.2, 1.28, 0.46, 0.42, 0.5, 2.5], [-0.8, 1.3, 0.42, 0.4, 0.48, 2.5], [-1.6, 1.34, 0.35, 0.42, 0.42, 2.3], [-2.6, 1.42, 0.22, 0.3, 0.3, 2.1], [-3.6, 1.5, 0.11, 0.18, 0.19, 2], [-4.25, 1.55, 0.03, 0.1, 0.11, 2]]);
  const buco = (z, d) => z < 0.36 && z > -1.42 && d < 58;
  F.pelle(k, { n: k.hi ? 24 : 7, zs: k.hi ? [0.36, -1.42, 1.0, 0.86] : [0.36, -1.42], as: ring(k), capF: '#0d0e10', capR: W }, (z, d) => { if (k.hi && buco(z, d)) return null; const b = 100 - z * 9; return z > 1.0 ? T : z > 0.86 ? ['#ffffff', 0] : d > b && d < b + 26 ? T : d > 118 ? [INK, 0] : [W, 0]; });
  // tettuccio a goccia, in un pezzo solo che si apre di lato
  const C = new Corpo([[0.5, 1.6, 0.1, 0.02, 0.02, 2, 2], [0.3, 1.58, 0.3, 0.17, 0.02], [-0.1, 1.55, 0.39, 0.4, 0.02, 2.1], [-0.6, 1.55, 0.4, 0.5, 0.02, 2.1], [-1.1, 1.57, 0.36, 0.36, 0.02], [-1.6, 1.66, 0.12, 0.07, 0.02]]), Q = k.hi ? k.part('tetto', [0.42, 1.56, -0.5], [0, 0, 1]) : k.B;
  C.pelle({ hi: k.hi, V: Q === k.B ? k.V : (Q.V = Q.V || nuovoSacco(Q.o)) }, { n: k.hi ? 14 : 4, as: [0, 18, 36, 54, 72, 90] }, (z, d) => (d > 90 ? null : ['v', 0.24]));   // sotto resta aperto: dal posto del pilota si guarda attraverso
  const S = k.B;
  if (k.hi) {
    for (const s of [1, -1]) C.linea(Q, [[0.42, s * 88], [-1.5, s * 88]], 0.035, INK, 0.006, 0, 10); C.linea(Q, [[0.12, -88], [0.12, 88]], 0.035, INK, 0.006, 0, 12);
    F.piano(S, -1.4, 0.4, 0.95, '#2f3134', 0.05); for (const s of [1, -1]) S.add(box(0.02, 0.26, 1.5, s * 0.32, 1.4, -0.5, 0, s * 0.03), '#33363a', 8, false); F.paratia(S, -1.36, '#33363a', 1, 0.05); sedile(S, 0, 0.96, -0.74, 0.42, '#2c2e31', 0.6, 0.3); cruscotto(S, 0, 1.4, 0.16, 0.62, 0.3, 4); cloche(S, 0, 1.28, -0.38); S.add(box(0.05, 0.05, 0.14, 0.34, 1.32, -0.35), '#c33', 8, false);
    S.add(new THREE.TorusGeometry(0.3, 0.05, 8, 24).translate(0, 1.3, 1.99), '#d6dadd'); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; S.add(box(0.03, 0.2, 0.02, Math.sin(a) * 0.19, 1.3 + Math.cos(a) * 0.19, 2.0, 0, 0, -a), '#3a3d40', 0, false); }
    F.giro(S, 0.98, 0.012, SEAM); F.giro(S, 1.76, 0.01, INK); for (const z of [-1.9, -2.7, -3.4]) F.giro(S, z, 0.009, SEAM); for (const s of [1, -1]) { F.linea(S, [[1.0, s * 60], [1.76, s * 60]], 0.01, INK); F.chiazza(S, 1.02, 1.22, s * 96, s * 116, '#1a1b1d'); S.add(rod(0.03, [s * 0.24, 0.82, 1.1], [s * 0.26, 0.72, 0.85], 8), '#77706a'); }
    S.add(ball(0.05, 0, 1.76, -1.9, 0.6, 1, 1.4, 8), '#ff4030', 4); for (const s of [1, -1]) F.linea(S, [[0.8, s * 84], [-3.9, s * 84]], 0.014, '#ffffff', 0.005, 1, 12);
  }
  elica(k, 'elica', [0, 1.3, 2.12], 0.98, 3, 0.18, '#26282b', ['#e8eaec', 0], 0.2, 2.0);
  // ala quasi simmetrica, alettoni lunghi; raggi colorati sopra, scacchi scuri sotto: si capisce subito com'è girato
  ala(k, [{ p: [0, 1.06, 0.72], c: 1.62, t: 0.15 }, { p: [3.55, 1.14, 0.5], c: 0.98, t: 0.13 }, { p: [3.8, 1.15, 0.38], c: 0.74, t: 0.11 }], { cam: 0, due: true, ns: 8, cuts: [0.3, 0.44, 0.58, 0.72, 0.86], mob: [{ k: 'alett', a: 0.26, b: 0.95, u: 0.7 }], col: (s, u, su) => (su ? (s > 0.86 || (s > 0.3 && s < 0.44) || (s > 0.58 && s < 0.72) ? T : [W, 0]) : (s > 0.44 && s < 0.58) || (s > 0.72 && s < 0.86) || (s > 0.16 && s < 0.3) ? [INK, 0] : [W2, 0]),
    each: (m, pt, nr) => { via(k.B, ...pt(1, 0.3, 0), 0.045, LVIA(m)); if (!k.hi) return; for (const s of [0.24, 0.5, 0.75]) rigaAla(k.B, pt, nr, [s, 0.04], [s, 0.68], 1, 0.007, '#b9bebc'); const a = pt(0.6, 0.85, -1); k.B.add(box(0.02, 0.16, 0.16, a[0], a[1] - 0.12, a[2] + 0.1), INK, 0, false); } });
  ala(k, [{ p: [0, 1.62, -2.7], c: 1.62, t: 0.05, n: [1, 0, 0] }, { p: [0, 1.82, -3.18], c: 1.16, t: 0.09, n: [1, 0, 0] }, { p: [0, 2.5, -3.66], c: 0.8, t: 0.09, n: [1, 0, 0] }, { p: [0, 2.56, -3.78], c: 0.6, t: 0.08, n: [1, 0, 0] }], { cam: 0, mob: [{ k: 'timone', a: 0.16, b: 0.97, u: 0.5 }], cuts: [0.6], col: (s) => (s > 0.6 ? T : [W, 0]) });
  ala(k, [{ p: [0.03, 1.52, -3.3], c: 0.98, t: 0.09 }, { p: [1.35, 1.52, -3.5], c: 0.68, t: 0.08 }, { p: [1.45, 1.52, -3.58], c: 0.52, t: 0.07 }], { cam: 0, due: true, mob: [{ k: 'equi', a: 0.08, b: 0.97, u: 0.5 }], cuts: [0.72], col: (s) => (s > 0.72 ? T : [W, 0]) });
  S.add(ball(0.035, 0, 1.55, -4.28, 1, 1, 1, 6), '#fff', 2);
  for (const m of [1, -1]) { strut(S, [m * 0.3, 0.86, 0.3], [m * 0.56, 0.26, 0.02], 0.15, 0.035, W, 0, 0.1); ruota(S, 0.19, 0.11, m * 0.6, 0.19, 0, k.hi); scarpa(k, S, m * 0.6, 0.26, 0, 0.84, 0.2, 0.33, (z, d) => (d < 92 ? [W, 0] : T)); }
  S.add(rod(0.018, [0, 1.4, -3.6], [0, 0.9, -3.76]), MET); ruota(S, 0.09, 0.05, 0, 0.86, -3.78, k.hi);
}
const nuovoSacco = (o) => { const t = new Kit(true).part('x', o); return t; };

// ================================================================ Gabbiano: bimotore a turboelica, carrello nelle gondole
function gabbiano(k) {
  const F = new Corpo([[6.35, 1.78, 0.05, 0.05, 0.05, 2], [6.1, 1.79, 0.27, 0.22, 0.26, 2], [5.6, 1.83, 0.5, 0.42, 0.47, 2.1], [5.0, 1.92, 0.7, 0.56, 0.64, 2.2], [4.1, 2.03, 0.86, 0.86, 0.8, 2.2], [3.3, 2.06, 0.92, 0.98, 0.88, 2.25], [-2.2, 2.06, 0.92, 0.98, 0.88, 2.25], [-4.0, 2.26, 0.7, 0.78, 0.72, 2.2], [-5.8, 2.56, 0.36, 0.44, 0.42, 2.1], [-7.05, 2.78, 0.08, 0.14, 0.14, 2]]), S = k.B;
  const fin = [2.45, 1.6, 0.75, -0.1, -0.95, -1.8].map((z) => [z - 0.21, z + 0.21]);
  F.pelle(k, { n: k.hi ? 30 : 8, zs: k.hi ? [4.98, 4.12, 4.02, 3.4, ...fin.flat()] : [4.98, 4.12, 3.4], as: ring(k, ...(k.hi ? [5, 50, 78] : [])), capR: W }, (z, d) => ((z > 4.12 && z < 4.98 && d < 72 && d > 5) || (z > 3.4 && z < 4.02 && d > 42 && d < 78) ? ['v', 0.24] : k.hi && d > 50 && d < 78 && fin.some(([a, b]) => z > a && z < b) ? ['v', 0.62] : z > 4.98 && d < 42 ? [INK, 0] : d > 92 && d < 102 ? T : d >= 102 ? ['#c4cacb', 0] : [W, 0]));
  if (!k.hi) for (const s of [1, -1]) F.chiazza(S, 2.65, -2, s * 56, s * 74, '#2d3a44');
  if (k.hi) {
    F.piano(S, -2.2, 4.3, 1.42, '#3b3a37'); F.paratia(S, 2.95, '#3a3d42'); for (const x of [0.42, -0.42]) { sedile(S, x, 1.66, 3.52, 0.5, '#3c4350'); cloche(S, x, 2.02, 4.0, true); } cruscotto(S, 0, 2.05, 4.42, 1.4, 0.36, 8); S.add(box(0.26, 0.2, 0.7, 0, 1.72, 3.95), '#2b2d31', 8, false); for (const x of [-0.06, 0.06]) S.add(rod(0.014, [x, 1.8, 3.95], [x, 1.94, 3.9]), '#ddd', 8);
    for (let i = 0; i < 6; i++) for (const x of [0.5, -0.5]) sedile(S, x, 1.7, 2.35 - i * 0.85, 0.46, '#55606e', 0.6);
    for (const s of [1, -1]) { F.linea(S, [[5.7, s * 97], [-6.4, s * 97]], 0.02, '#ffffff', 0.005, 0, 24); F.linea(S, [[5.4, s * 88], [-6, s * 88]], 0.03, '#e9c53a', 0.005, 0, 24); } F.linea(S, [[4.12, 0], [4.98, 0]], 0.07, INK, 0.004); for (const z of [5.35, 3.2, 1.2, -0.55, -2.4, -3.6, -4.9]) F.giro(S, z, 0.012, '#aab0b0');
    // portello passeggeri a sinistra, con la scaletta segnata, e stiva a destra
    for (const [a, b, d0, d1] of [[-1.15, -1.95, 28, 132]]) { F.linea(S, [[a + 0.02, d0], [a + 0.02, d1]], 0.016, INK, 0.006, 0, 8); F.linea(S, [[b - 0.12, d0], [b - 0.12, d1]], 0.016, INK, 0.006, 0, 8); F.linea(S, [[a + 0.02, d0], [b - 0.12, d0]], 0.016, INK, 0.006); F.linea(S, [[a + 0.02, d1], [b - 0.12, d1]], 0.016, INK, 0.006); }
    F.chiazza(S, 4.7, 4.55, 128, 150, LUCE, 2); S.add(rod(0.012, [0, 3.0, 1.6], [0, 3.35, 1.3]), INK); S.add(ball(0.07, 0, 3.06, -0.6, 1, 0.7, 1.4, 8), '#ff4030', 4); for (const s of [1, -1]) S.add(rod(0.012, [s * 0.4, 1.55, 5.6], [s * 0.52, 1.5, 6.0]), MET);
  }
  // ali con diedro oltre le gondole
  const colA = (s, u) => (u < 0.05 ? [INK, 0] : s > 0.9 ? T : [W, 0]);
  ala(k, [{ p: [0, 1.5, 1.5], c: 2.5, t: 0.15 }, { p: [2.75, 1.62, 1.42], c: 2.3, t: 0.145 }, { p: [8.1, 2.1, 0.82], c: 1.28, t: 0.12, tw: -0.03 }, { p: [8.5, 2.2, 0.5], c: 0.82, t: 0.1, tw: -0.03 }], { due: true, ns: 8, cuts: [0.9], mob: [{ k: 'flap', a: 0.13, b: 0.27, u: 0.74 }, { k: 'flapb', a: 0.39, b: 0.62, u: 0.74 }, { k: 'alett', a: 0.64, b: 0.94, u: 0.75 }], col: colA,
    each: (m, pt, nr) => { via(S, ...pt(1, 0.3, 0), 0.07, LVIA(m)); if (!k.hi) return; for (const s of [0.42, 0.52, 0.62, 0.72, 0.82]) for (const h of [1, -1]) rigaAla(S, pt, nr, [s, 0.05], [s, 0.72], h, 0.012, '#c3c8c5'); rigaAla(S, pt, nr, [0.4, 0.32], [0.94, 0.32], 1, 0.01, '#c3c8c5', 0.006, 0, 6); } });
  for (const m of [1, -1]) {   // gondole: turbina, scarichi, presa sotto l'ogiva
    const x = m * 2.75, G = new Corpo([[3.5, 1.86, 0.3, 0.3, 0.34, 2, 2, x], [3.3, 1.85, 0.38, 0.36, 0.46, 2.1, 2.2, x], [2.6, 1.83, 0.42, 0.4, 0.52, 2.3, 2.3, x], [1.0, 1.72, 0.44, 0.4, 0.52, 2.4, 2.4, x], [-0.6, 1.66, 0.36, 0.3, 0.42, 2.2, 2.2, x], [-1.7, 1.68, 0.06, 0.06, 0.08, 2, 2, x]]);
    G.pelle(k, { n: k.hi ? 16 : 5, as: k.hi ? RING : RLO, capF: DARK, capR: W }, (z, d) => (z > 3.28 ? ['#c9cdcf', 0] : d > 92 && d < 118 ? T : [W, 0])); if (k.hi) { S.add(ball(0.2, x, 1.5, 3.42, 1, 0.5, 0.4, 10), '#0b0c0d'); for (const s of [1, -1]) { S.add(rod(0.085, [x + s * 0.34, 1.95, 2.5], [x + s * 0.52, 1.93, 2.2], 10), '#5d5750'); S.add(ball(0.07, x + s * 0.525, 1.93, 2.19, 1, 1, 0.5, 8), '#0b0b0c'); } G.giro(S, 2.9, 0.012, SEAM); G.giro(S, 1.7, 0.012, SEAM); G.linea(S, [[1.7, 180], [-0.9, 180]], 0.014, INK); }
    elica(k, m > 0 ? 'elica' : 'elicaB', [x, 1.86, 3.68], 1.18, 4, 0.22, '#26282b', ['#d4d8da', 0], 0.24, 3.52);
    const L = k.part(m > 0 ? 'carL' : 'carR', [x, 1.55, 0.35], [1, 0, 0]); L.su = -1.75; L.add(rod(0.065, [x, 1.55, 0.35], [x, 0.42, -0.25], 8), '#c7cbce'); L.add(rod(0.035, [x, 1.3, 0.75], [x, 0.7, -0.08], 6), MET); for (const s of [1, -1]) ruota(L, 0.36, 0.17, x + s * 0.15, 0.36, -0.28, k.hi);
  }
  const N = k.part('carN', [0, 1.4, 4.55], [1, 0, 0]); N.su = 1.6; N.add(rod(0.05, [0, 1.4, 4.55], [0, 0.32, 4.72], 8), '#c7cbce'); for (const s of [1, -1]) ruota(N, 0.27, 0.12, s * 0.1, 0.27, 4.74, k.hi); if (k.hi) N.add(cylZ(0.07, 0.07, 0.06, 0, 0.95, 4.72), LUCE, 2);
  ala(k, [{ p: [0, 2.85, -3.7], c: 3.2, t: 0.05, n: [1, 0, 0] }, { p: [0, 3.25, -4.75], c: 2.2, t: 0.1, n: [1, 0, 0] }, { p: [0, 4.55, -5.95], c: 1.35, t: 0.1, n: [1, 0, 0] }, { p: [0, 4.68, -6.2], c: 0.98, t: 0.09, n: [1, 0, 0] }], { cam: 0, mob: [{ k: 'timone', a: 0.2, b: 0.96, u: 0.64 }], cuts: [0.55, 0.6], col: (s) => (s > 0.6 ? T : s > 0.55 ? ['#e9c53a', 0] : [W, 0]) });
  ala(k, [{ p: [0.06, 2.72, -5.35], c: 1.5, t: 0.1 }, { p: [2.85, 2.95, -5.85], c: 0.92, t: 0.09 }, { p: [3.02, 2.97, -6.02], c: 0.66, t: 0.08 }], { cam: 0, due: true, mob: [{ k: 'equi', a: 0.08, b: 0.96, u: 0.62 }], cuts: [0.85], col: (s) => (s > 0.85 ? T : [W, 0]) });
  S.add(ball(0.06, 0, 2.8, -7.1, 1, 1, 1, 6), '#fff', 2); S.add(ball(0.045, 0, 4.72, -6.7, 1, 1, 1.4, 6), '#ffffff', 5);
}

// ================================================================ Falco: caccia monoreattore, ala a trapezio con bordi raccordati
function falco(k) {
  const F = new Corpo([[7.25, 1.93, 0.03, 0.03, 0.03, 2], [6.6, 1.94, 0.18, 0.17, 0.18, 2], [5.6, 1.96, 0.37, 0.34, 0.38, 2], [4.7, 1.98, 0.5, 0.45, 0.52, 2.1], [3.6, 1.99, 0.6, 0.52, 0.62, 2.2], [2.0, 1.97, 0.68, 0.62, 0.67, 2.3], [0.6, 1.95, 0.8, 0.74, 0.69, 2.5], [-1.2, 1.95, 0.88, 0.74, 0.67, 2.6], [-3.2, 1.98, 0.82, 0.68, 0.63, 2.5], [-5.0, 2.0, 0.63, 0.61, 0.6, 2.2], [-6.2, 2.02, 0.53, 0.53, 0.53, 2]]), S = k.B, SU = T, GIU = ['#c2c9cf', 0], GR = '#7d868e';
  F.pelle(k, { n: k.hi ? 30 : 9, zs: [4.42, 1.95, 6.25, -5.35], as: ring(k, 38), capR: DARK }, (z, d) => (k.hi && z < 4.42 && z > 1.95 && d < 38 ? null : z > 6.25 ? ['#4a5058', 0] : z < -5.35 ? ['#6b665f', 0] : d < 92 ? SU : GIU));
  // tettuccio a goccia, incernierato dietro
  const C = new Corpo([[4.75, 2.42, 0.06, 0.02, 0.02], [4.4, 2.42, 0.25, 0.16, 0.02, 2.1], [3.8, 2.41, 0.37, 0.4, 0.02, 2.1], [3.1, 2.42, 0.41, 0.55, 0.02, 2.1], [2.4, 2.46, 0.38, 0.44, 0.02], [1.7, 2.52, 0.24, 0.2, 0.02], [1.3, 2.6, 0.06, 0.04, 0.02]]), Q = k.hi ? k.part('tetto', [0, 2.5, 1.55], [1, 0, 0]) : S, KV = (V) => ({ hi: k.hi, V }), cc = [0, 15, 30, 45, 60, 75, 90];
  if (k.hi) { Q.V = nuovoSacco(Q.o); C.pelle(KV(Q.V), { n: 16, zs: [3.95], as: cc }, (z, d) => (z < 3.95 && d < 90 ? ['v', 0.3] : null)); C.pelle(k, { n: 16, zs: [3.95], as: cc }, (z, d) => (z > 3.95 && d < 90 ? ['v', 0.22] : null)); } else C.pelle(k, { n: 5, as: [0, 30, 60, 90] }, () => ['v', 0.3]);
  if (k.hi) {
    C.linea(S, [[3.96, -89], [3.96, 89]], 0.05, GR, 0.006, 0, 14); C.linea(Q, [[3.88, -89], [3.88, 89]], 0.05, GR, 0.005, 0, 14); for (const s of [1, -1]) { C.linea(Q, [[3.88, s * 87], [1.5, s * 87]], 0.05, GR, 0.005, 0, 10); C.linea(S, [[4.7, s * 87], [3.96, s * 87]], 0.05, GR, 0.005, 0, 5); }
    F.piano(S, 2, 4.3, 1.52, '#2b2d31', 0.05); for (const s of [1, -1]) { S.add(box(0.03, 0.72, 1.85, s * 0.36, 1.92, 2.9), '#3a3e43', 8, false); S.add(box(0.16, 0.05, 1.3, s * 0.31, 2.16, 3.2), '#2b2d31', 8, false); for (let i = 0; i < 5; i++) S.add(box(0.03, 0.03, 0.05, s * 0.31, 2.2, 2.75 + i * 0.2), i % 2 ? '#c9a227' : '#9aa0a5', 8, false); } S.add(box(0.76, 0.95, 0.04, 0, 1.95, 1.96), '#3a3e43', 8, false);
    sedile(S, 0, 1.72, 2.92, 0.46, '#4a5238', 0.72, 0.3); for (const s of [1, -1]) S.add(box(0.05, 0.9, 0.1, s * 0.23, 2.05, 2.48, -0.3), '#2a2c30', 8, false); S.add(box(0.3, 0.05, 0.05, 0, 2.66, 2.36), '#e0b92c', 8, false);
    cruscotto(S, 0, 2.2, 3.72, 0.66, 0.36, 3); for (const x of [-0.18, 0.18]) S.add(box(0.2, 0.18, 0.01, x, 2.16, 3.7, 0.12), '#16422f', 8, false); for (const x of [0.11, -0.11]) S.add(rod(0.006, [x, 2.4, 3.87], [x * 0.9, 2.6, 3.76], 5), GR); S.add(rod(0.006, [0.099, 2.6, 3.76], [-0.099, 2.6, 3.76], 5), GR); cloche(S, -0.3, 2.28, 3.42); S.add(box(0.07, 0.1, 0.14, 0.3, 2.24, 3.3), DARK, 8, false);
    S.add(rod(0.018, [0, 1.93, 7.2], [0, 1.93, 7.75], 6, 0.006), MET); for (const z of [5.7, 5.0, 1.2, -0.6, -2.3, -4.1]) F.giro(S, z, 0.012, GR); for (const s of [1, -1]) { F.linea(S, [[5.0, s * 60], [1.2, s * 60]], 0.01, GR, 0.006, 0, 6); F.linea(S, [[1.2, s * 26], [-5.3, s * 26]], 0.01, GR, 0.006, 0, 8); F.linea(S, [[-0.6, s * 130], [-5.3, s * 130]], 0.01, GR, 0.006, 0, 8); F.chiazza(S, 5.6, 5.3, s * 104, s * 114, '#5a626a'); F.linea(S, [[4.6, s * 91], [3.0, s * 91]], 0.05, '#c8452e', 0.005, 0, 4); }
  }
  // prese d'aria ai lati, con lo stacco dalla fusoliera
  for (const m of [1, -1]) { const x = m * 1.0, G = new Corpo([[2.6, 1.82, 0.27, 0.46, 0.42, 3.5, 3.5, x], [2.3, 1.82, 0.31, 0.5, 0.46, 3.5, 3.5, x], [0.8, 1.84, 0.36, 0.52, 0.5, 3.2, 3.2, m * 0.96], [-1.4, 1.88, 0.34, 0.42, 0.46, 2.8, 2.8, m * 0.8], [-3.6, 1.95, 0.1, 0.16, 0.2, 2.2, 2.2, m * 0.72]]); G.pelle(k, { n: k.hi ? 12 : 4, as: k.hi ? RING : RLO, capF: '#0b0c0e', bulge: -0.5 }, (z, d) => (z > 2.5 ? ['#5a626a', 0] : d < 92 ? SU : GIU)); if (k.hi) { S.add(box(0.03, 0.8, 0.8, m * 0.7, 1.85, 2.55), '#b8bfc5', 0, false); G.giro(S, 1.2, 0.012, GR); } }
  // ugello a petali
  { const n = k.hi ? 18 : 8, z0 = -6.2, z1 = -6.95; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 0.94) / n * 2 * PI, P = (q, r, z) => [Math.sin(q) * r, 2.02 + Math.cos(q) * r, z], N = (q) => [Math.sin(q), Math.cos(q), 0]; S.quad(P(a, 0.53, z0), P(b, 0.53, z0), P(b, 0.42, z1), P(a, 0.42, z1), N(a), N(b), N(b), N(a), i % 2 ? '#55524d' : '#625d56'); if (k.hi) S.quad(P(a, 0.47, z0 + 0.1), P(b, 0.47, z0 + 0.1), P(b, 0.4, z1), P(a, 0.4, z1), v3.mul(N(a), -1), v3.mul(N(b), -1), v3.mul(N(b), -1), v3.mul(N(a), -1), '#2b2725'); } S.add(cylZ(0.48, 0.48, 0.03, 0, 2.02, -6.12, k.hi ? 18 : 8), '#1a1614'); if (k.hi) S.add(cylZ(0.02, 0.2, 0.5, 0, 2.02, -6.4, 12), '#3a332e'); }
  const col = (s, u, su) => (u < 0.035 ? ['#5a626a', 0] : su ? SU : GIU);
  ala(k, [{ p: [0.42, 2.02, 4.05], c: 7.2, t: 0.014 }, { p: [0.95, 1.94, 2.0], c: 5.1, t: 0.034 }, { p: [1.35, 1.9, 1.25], c: 4.3, t: 0.04 }, { p: [4.45, 1.78, -1.95], c: 1.6, t: 0.036 }, { p: [4.6, 1.77, -2.25], c: 1.2, t: 0.03 }], { cam: 0.004, due: true, ns: 6, mob: [{ k: 'flap', a: 0.4, b: 0.68, u: 0.79 }, { k: 'alett', a: 0.69, b: 0.95, u: 0.74 }], col, tondo: 0.2,
    each: (m, pt, nr) => { via(S, ...pt(1, 0.15, 0), 0.05, LVIA(m)); if (!k.hi) return; for (const s of [0.5, 0.65, 0.8]) for (const h of [1, -1]) rigaAla(S, pt, nr, [s, 0.05], [s, 0.72], h, 0.012, GR); rigaAla(S, pt, nr, [0.36, 0.14], [0.97, 0.16], 1, 0.012, GR, 0.006, 0, 6); rigaAla(S, pt, nr, [0.4, 0.5], [0.95, 0.5], 1, 0.01, GR, 0.006, 0, 6); } });
  // piani di coda interi: ruotano tutti
  const E = k.hi ? { hi: true, B: null, V: k.V, P: {} } : k; for (const m of [1, -1]) { if (k.hi) { E.B = k.part(m > 0 ? 'equiL' : 'equiR', [m * 0.7, 1.96, -5.6], [1, 0, 0]); } ala(E, [{ p: [m * 0.56, 1.97, -4.45], c: 2.0, t: 0.045 }, { p: [m * 2.35, 1.9, -5.75], c: 0.98, t: 0.04 }, { p: [m * 2.42, 1.9, -5.9], c: 0.78, t: 0.03 }], { cam: 0, col, tondo: 0.2, radice: true }); }
  ala(k, [{ p: [0, 2.55, -1.7], c: 4.2, t: 0.03, n: [1, 0, 0] }, { p: [0, 2.85, -2.6], c: 3.25, t: 0.055, n: [1, 0, 0] }, { p: [0, 4.3, -4.85], c: 1.5, t: 0.05, n: [1, 0, 0] }, { p: [0, 4.42, -5.05], c: 1.22, t: 0.04, n: [1, 0, 0] }], { cam: 0, mob: [{ k: 'timone', a: 0.22, b: 0.86, u: 0.74 }], cuts: [0.72, 0.8], col: (s, u) => (u < 0.035 ? ['#5a626a', 0] : s > 0.8 ? ['#4a5058', 0] : s > 0.72 ? ['#c8452e', 0] : SU), tondo: 0.2, each: (m, pt, nr) => { if (k.hi) for (const h of [1, -1]) { rigaAla(S, pt, nr, [0.3, 0.1], [0.3, 0.7], h, 0.012, GR); rigaAla(S, pt, nr, [0.55, 0.1], [0.55, 0.7], h, 0.012, GR); } } });
  for (const m of [1, -1]) ala(k, [{ p: [m * 0.45, 1.5, -3.6], c: 1.5, t: 0.04, n: [1, 0, 0] }, { p: [m * 0.62, 1.12, -4.1], c: 0.8, t: 0.04, n: [1, 0, 0] }], { cam: 0, col: () => GIU, tondo: 0.2 });
  S.add(box(0.12, 0.16, 0.5, 0, 4.05, -6.15), '#8a9299', 0, false); S.add(ball(0.05, 0, 4.05, -6.42, 1, 1, 1, 6), '#fff', 2); S.add(ball(0.05, 0, 2.74, -0.6, 1, 0.8, 1.6, 6), '#ff4030', 4);
  // carrello: principale che rientra in avanti nella pancia, anteriore all'indietro
  for (const m of [1, -1]) { const x = m * 0.78, L = k.part(m > 0 ? 'carL' : 'carR', [x, 1.45, -0.95], [1, 0, 0]); L.su = 1.62; L.add(rod(0.07, [x, 1.45, -0.95], [m * 0.9, 0.36, -1.0], 8), '#d3d7da'); L.add(rod(0.035, [x * 0.8, 1.42, -0.3], [m * 0.87, 0.75, -0.95], 6), MET); ruota(L, 0.34, 0.2, m * 1.03, 0.34, -1.0, k.hi); if (k.hi) L.add(box(0.025, 0.72, 0.5, m * 0.66, 1.05, -0.95), '#c2c9cf', 0, false); }
  const N = k.part('carN', [0, 1.45, 3.7], [1, 0, 0]); N.su = -1.65; N.add(rod(0.055, [0, 1.45, 3.7], [0, 0.3, 3.95], 8), '#d3d7da'); ruota(N, 0.26, 0.15, 0, 0.26, 3.97, k.hi); if (k.hi) { N.add(cylZ(0.07, 0.07, 0.05, 0, 0.9, 3.9), LUCE, 2); N.add(box(0.3, 0.6, 0.02, 0, 1.12, 3.6), '#c2c9cf', 0, false); }
}

// ================================================================ rotori
function rotore(k, C, R, n, c, hex, tip) {   // principale: gira attorno a y (in senso antiorario visto da sopra)
  const S = k.part('rotore', C, [0, 1, 0]); S.r = R; S.pale = n; S.add(cylY(0.09, 0.11, 0.2, C[0], C[1], C[2], k.hi ? 12 : 6), MET); if (k.hi) S.add(cylY(0.17, 0.2, 0.05, C[0], C[1] - 0.02, C[2], 14), '#5c6064');
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + 0.35, d = [Math.sin(a), 0, Math.cos(a)], t = [Math.cos(a), 0, -Math.sin(a)], P = (r, u, h) => v3.add(v3.add(C, v3.mul(d, r)), v3.add(v3.mul(t, u), [0, h - 0.0028 * r * r + 0.03, 0])); S.add(rod(0.045, C, P(R * 0.16, 0, 0), 6), '#4a4d52'); if (k.hi) S.add(box(0.1, 0.06, 0.16, 0, 0, 0).rotateY(a).translate(...P(R * 0.13, 0, 0)), '#6d7175', 0, false);
    const m = k.hi ? 7 : 2, h = c * 0.055; for (let j = 0; j < m; j++) { const r0 = R * (0.15 + 0.85 * j / m), r1 = R * (0.15 + 0.85 * (j + 1) / m), q = j === m - 1 && k.hi ? tip : hex, U = [0, 1, 0], D = [0, -1, 0]; for (const [sg, N] of [[1, U], [-1, D]]) { S.quad(P(r0, c * 0.5, 0), P(r0, c * 0.12, sg * h), P(r1, c * 0.12, sg * h), P(r1, c * 0.5, 0), v3.norm(v3.add(N, v3.mul(t, 0.6))), N, N, v3.norm(v3.add(N, v3.mul(t, 0.6))), q); S.quad(P(r0, c * 0.12, sg * h), P(r0, -c * 0.5, 0), P(r1, -c * 0.5, 0), P(r1, c * 0.12, sg * h), N, N, N, N, q); } } }
  return S;
}
function rotoreCoda(k, C, R, n, c, side) { const S = k.part('codaR', C, [1, 0, 0]); S.r = R; S.pale = n; S.add(cylX(0.07, 0.14, C[0], C[1], C[2], 8), MET); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + 0.5; S.add(new THREE.BoxGeometry(0.018, R * 0.86, c).rotateY(0.18 * side).translate(0, R * 0.56, 0).rotateX(a).translate(...C), '#e4e6e4', 0, false); S.add(new THREE.BoxGeometry(0.02, R * 0.14, c * 1.01).rotateY(0.18 * side).translate(0, R * 0.92, 0).rotateX(a).translate(...C), '#c8352a', 0, false); } return S; }

// ================================================================ Libellula: elicottero leggero, cabina a bolla, pattini
function libellula(k) {
  const F = new Corpo([[1.82, 1.12, 0.05, 0.06, 0.06, 2], [1.66, 1.14, 0.32, 0.36, 0.28, 2], [1.3, 1.2, 0.54, 0.6, 0.44, 2.1], [0.7, 1.28, 0.69, 0.76, 0.58, 2.2], [0, 1.32, 0.73, 0.8, 0.64, 2.3], [-0.7, 1.38, 0.66, 0.74, 0.62, 2.3], [-1.25, 1.5, 0.42, 0.52, 0.48, 2.2], [-1.75, 1.62, 0.2, 0.26, 0.26, 2]]), S = k.B;
  const vetro = (z, d) => (z > 0.42 && d > 8 && d < 118) || (z > -0.5 && z < 0.34 && d > 28 && d < 92);
  F.pelle(k, { n: k.hi ? 24 : 7, zs: [0.42, 0.34, -0.5, 1.62], as: ring(k, 8, ...(k.hi ? [] : [118, 28])), capR: W }, (z, d) => (vetro(z, d) ? ['v', z > 0.4 ? 0.16 : 0.24] : z > 0.42 && d <= 8 ? [INK, 0] : d < 92 ? T : d < 102 ? ['#ffffff', 0] : [z > 1.6 ? INK : W2, 0]));
  const C = new Corpo([[0.35, 2.0, 0.06, 0.06, 0.06, 2], [0.0, 2.08, 0.26, 0.18, 0.2, 2.4], [-0.8, 2.08, 0.32, 0.22, 0.3, 2.6], [-1.5, 1.98, 0.24, 0.2, 0.24, 2.4], [-1.95, 1.86, 0.08, 0.1, 0.1, 2]]); C.pelle(k, { n: k.hi ? 10 : 4, as: k.hi ? RING : RLO }, (z, d) => T);
  const B = new Corpo([[-1.2, 1.68, 0.23, 0.25, 0.25, 2], [-2.4, 1.78, 0.15, 0.16, 0.16, 2], [-4.6, 1.94, 0.085, 0.09, 0.09, 2], [-4.95, 1.96, 0.03, 0.03, 0.03, 2]]); B.pelle(k, { n: k.hi ? 12 : 3, zs: [-3.9, -3.7], as: k.hi ? [0, 30, 60, 90, 120, 150, 180] : [0, 90, 180] }, (z, d) => (z < -3.7 && z > -3.9 ? ['#ffffff', 0] : T));
  if (k.hi) {
    F.piano(S, -0.5, 1.6, 0.8, '#33353a'); for (const x of [0.33, -0.33]) { sedile(S, x, 0.95, 0.28, 0.46, '#2f3540'); S.add(rod(0.016, [x, 0.82, 0.8], [x, 1.22, 0.7]), '#77797c', 8); S.add(rod(0.026, [x, 1.2, 0.7], [x, 1.32, 0.68]), DARK, 8); S.add(rod(0.016, [x + 0.25, 0.86, 0.1], [x + 0.25, 1.05, 0.42]), '#77797c', 8); } F.paratia(S, -0.5, '#3a3d42');
    S.add(box(0.26, 0.5, 0.3, 0, 1.0, 1.2, 0.35), '#26282c', 8, false); cruscotto(S, 0, 1.32, 1.02, 0.62, 0.26, 4); for (const s of [1, -1]) for (const z of [0.95, 1.05]) S.add(box(0.1, 0.12, 0.02, s * (0.22 + (z - 0.95) * 2), 0.92, z + 0.2, 0.5), MET, 8, false);
    for (const s of [1, -1]) { F.giro(S, 0.38, 0.05, INK, s * 8, s * 118, 10); F.linea(S, [[1.7, s * 8], [0.38, s * 8]], 0.03, INK, 0.006, 0, 8); F.linea(S, [[1.6, s * 118], [-0.5, s * 118]], 0.03, INK, 0.006, 0, 6); F.linea(S, [[-0.55, s * 26], [-0.55, s * 118]], 0.02, INK, 0.006, 0, 6); const h = F.at(-0.36, s * 98, 0.015); S.add(box(0.03, 0.03, 0.12, ...h), DARK, 0, false); C.chiazza(S, -0.5, -1.1, s * 70, s * 104, '#25272a'); }
    S.add(rod(0.07, [0.18, 2.12, -1.4], [0.24, 2.2, -1.8], 10), '#6d655c'); C.giro(S, -0.35, 0.012, INK); B.giro(S, -2.4, 0.01, INK); S.add(ball(0.09, 0, 0.72, 1.35, 1, 0.9, 1, 8), LUCE, 2); S.add(ball(0.05, 0, 2.34, -0.8, 1, 0.8, 1.2, 8), '#ff4030', 4); S.add(rod(0.008, [0, 0.6, 1.0], [0, 0.4, 0.8]), INK);
  }
  S.add(rod(0.075, [0, 2.2, 0], [0, 2.56, 0], k.hi ? 12 : 5), '#8a8f94'); rotore(k, [0, 2.62, 0], 3.9, 3, 0.24, '#33363a', '#e9c53a');
  ala(k, [{ p: [0, 2.02, -4.35], c: 0.72, t: 0.08, n: [1, 0, 0] }, { p: [0, 2.78, -4.82], c: 0.42, t: 0.08, n: [1, 0, 0] }], { cam: 0, col: (s) => (s > 0.6 ? ['#ffffff', 0] : T) }); ala(k, [{ p: [0, 1.88, -4.4], c: 0.6, t: 0.08, n: [1, 0, 0] }, { p: [0, 1.3, -4.72], c: 0.4, t: 0.08, n: [1, 0, 0] }], { cam: 0, col: () => T });
  ala(k, [{ p: [0.05, 1.9, -3.55], c: 0.5, t: 0.09 }, { p: [0.78, 1.9, -3.62], c: 0.4, t: 0.09 }], { cam: 0, due: true, col: () => [W, 0], each: (m, pt) => via(S, ...pt(1, 0.4, 0), 0.035, LVIA(m)) }); rotoreCoda(k, [-0.2, 1.97, -4.72], 0.58, 2, 0.11, 1); S.add(ball(0.035, 0, 2.8, -5.1, 1, 1, 1, 6), '#fff', 2);
  for (const m of [1, -1]) { const x = m * 0.95, n = k.hi ? 8 : 4; tubo(S, [[x, 0.05, -1.35], [x, 0.05, 1.25], [x, 0.12, 1.5], [x, 0.3, 1.66]], 0.045, '#4a4d52', n); for (const z of [0.85, -0.75]) tubo(S, [[x, 0.06, z], [m * 0.78, 0.42, z], [m * 0.5, 0.72, z]], 0.035, '#4a4d52', n); if (k.hi) S.add(box(0.1, 0.02, 0.24, m * 0.83, 0.36, 0.84), DARK, 0, false); }
}

// ================================================================ Calabrone: elicottero grande, porte scorrevoli, verricello
function calabrone(k) {
  const F = new Corpo([[5.0, 1.5, 0.08, 0.08, 0.08, 2], [4.75, 1.52, 0.42, 0.34, 0.38, 2.1], [4.2, 1.6, 0.75, 0.62, 0.66, 2.3], [3.5, 1.72, 0.96, 0.98, 0.84, 2.6], [2.7, 1.78, 1.04, 1.08, 0.94, 2.9], [-1.6, 1.78, 1.04, 1.08, 0.94, 3], [-2.8, 1.95, 0.88, 0.92, 0.86, 2.6], [-3.9, 2.2, 0.5, 0.62, 0.56, 2.3], [-7.0, 2.6, 0.26, 0.32, 0.3, 2.1], [-8.0, 2.74, 0.16, 0.22, 0.22, 2]]), S = k.B, B2 = ['#f3f4f1', 0];
  const vetro = (z, d) => (z > 3.42 && z < 4.55 && d > 6 && d < 84) || (z > 2.62 && z < 3.3 && d > 42 && d < 92) || (z > 3.72 && z < 4.5 && d > 102 && d < 138), fin = [[1.5, 2.2], [0.55, 1.25], [-0.95, -0.25]], fv = (z, d) => d > 42 && d < 84 && fin.some(([a, b]) => z > a && z < b);
  F.pelle(k, { n: k.hi ? 30 : 9, zs: [4.55, 4.5, 3.72, 3.42, 3.3, 2.62, ...(k.hi ? fin.flat() : []), -4.6, -5.0], as: ring(k, 6), capR: W }, (z, d) => (vetro(z, d) ? ['v', z > 3.4 ? 0.2 : 0.28] : k.hi && fv(z, d) ? ['v', 0.4] : z < -4.6 && z > -5.0 ? B2 : d > 92 && d < 118 && z > -4.6 ? B2 : z > 4.5 && d < 84 ? [INK, 0] : T));
  if (!k.hi) for (const s of [1, -1]) F.chiazza(S, 2.2, -0.9, s * 50, s * 80, '#2d3a44');
  const C = new Corpo([[2.5, 2.8, 0.1, 0.1, 0.1, 2], [2.0, 2.92, 0.55, 0.36, 0.3, 2.6], [0.9, 2.95, 0.72, 0.52, 0.3, 2.9], [-0.8, 2.95, 0.72, 0.5, 0.3, 2.9], [-2.2, 2.85, 0.56, 0.38, 0.4, 2.6], [-3.3, 2.75, 0.2, 0.2, 0.3, 2.2]]); C.pelle(k, { n: k.hi ? 14 : 4, as: k.hi ? RING : RLO }, () => T);
  if (k.hi) {
    F.piano(S, -1.8, 4.4, 1.0, '#3b3d40'); for (const x of [0.48, -0.48]) { sedile(S, x, 1.55, 3.32, 0.52, '#3a4048'); S.add(rod(0.018, [x, 1.15, 3.95], [x, 1.85, 3.8]), '#77797c', 8); S.add(rod(0.028, [x, 1.83, 3.8], [x, 1.97, 3.77]), DARK, 8); } cruscotto(S, 0, 1.86, 4.1, 1.16, 0.32, 6); S.add(box(0.34, 0.3, 0.8, 0, 1.3, 3.7), '#2b2d31', 8, false); F.paratia(S, 2.55, '#50555b'); for (let i = 0; i < 3; i++) for (const x of [0.55, -0.55]) sedile(S, x, 1.4, 1.7 - i * 1.0, 0.5, '#b8432a');
    F.linea(S, [[3.42, 0], [4.55, 0]], 0.09, INK, 0.005); for (const s of [1, -1]) {
      F.giro(S, 3.36, 0.07, INK, s * 6, s * 92, 8); for (const [a, b, d0, d1] of [[3.36, 2.56, 36, 136], [2.35, 0.4, 32, 146]]) { F.linea(S, [[a, d0], [a, d1]], 0.018, INK, 0.007, 0, 8); F.linea(S, [[b, d0], [b, d1]], 0.018, INK, 0.007, 0, 8); F.linea(S, [[a, d0], [b, d0]], 0.018, INK, 0.007); F.linea(S, [[a, d1], [b, d1]], 0.018, INK, 0.007); } F.linea(S, [[2.4, s * 32], [-1.6, s * 32]], 0.045, '#55595d', 0.02); const h = F.at(0.55, s * 100, 0.02); S.add(box(0.03, 0.05, 0.2, ...h), DARK, 0, false); F.linea(S, [[4.4, s * 118.5], [-4.5, s * 118.5]], 0.025, INK, 0.006, 0, 16); F.linea(S, [[4.3, s * 91], [-4.5, s * 91]], 0.025, INK, 0.006, 0, 16);
      C.chiazza(S, 1.95, 1.45, s * 40, s * 96, '#1a1b1d'); C.chiazza(S, -0.9, -1.5, s * 60, s * 100, '#2a2c2e'); S.add(rod(0.17, [s * 0.52, 3.02, -1.9], [s * 0.74, 3.08, -2.5], 12), '#6d655c'); S.add(cylZ(0.13, 0.13, 0.02, s * 0.745, 3.08, -2.53, 12), '#0d0c0b'); }
    for (const z of [2.45, -1.75, -3.2, -5.8]) F.giro(S, z, 0.014, '#8a5a2a'); C.giro(S, 1.35, 0.012, INK, -92, 92); C.giro(S, -0.3, 0.012, INK, -92, 92);
    S.add(cylZ(0.13, 0.13, 0.62, -1.18, 2.78, 1.1, 12), '#d8dbd8'); S.add(rod(0.05, [-0.7, 2.9, 1.1], [-1.2, 2.8, 1.1], 8), '#4a4d52'); S.add(rod(0.012, [-1.2, 2.66, 1.1], [-1.2, 2.3, 1.1]), '#c33'); S.add(ball(0.05, -1.2, 2.28, 1.1), '#e0b92c'); S.add(ball(0.17, 0.35, 0.72, 4.1, 1, 0.9, 1.1, 10), LUCE, 2); S.add(ball(0.15, -0.35, 0.74, 4.1, 1, 1, 1, 10), DARK); S.add(ball(0.07, 0, 3.48, -0.5, 1, 0.8, 1.3, 8), '#ff4030', 4); S.add(rod(0.01, [0, 3.2, -2.8], [0, 3.6, -3.1]), INK);
  }
  S.add(rod(0.15, [0, 3.4, 0.3], [0, 3.95, 0.3], k.hi ? 14 : 6, 0.12), '#7a7f84'); rotore(k, [0, 4.02, 0.3], 6.6, 4, 0.42, '#2f3236', '#e9c53a');
  ala(k, [{ p: [0, 2.8, -6.5], c: 1.7, t: 0.12, n: [1, 0, 0] }, { p: [0, 3.2, -7.1], c: 1.2, t: 0.14, n: [1, 0, 0] }, { p: [0, 4.25, -7.85], c: 0.8, t: 0.12, n: [1, 0, 0] }], { cam: 0, cuts: [0.7], col: (s) => (s > 0.7 ? B2 : T) }); rotoreCoda(k, [0.24, 3.95, -8.05], 1.25, 4, 0.2, -1);
  ala(k, [{ p: [0.15, 2.72, -6.7], c: 0.85, t: 0.1 }, { p: [1.65, 2.72, -6.8], c: 0.65, t: 0.1 }], { cam: 0, due: true, col: (s) => (s > 0.7 ? B2 : T), each: (m, pt) => via(S, ...pt(1, 0.4, 0), 0.05, LVIA(m)) }); S.add(ball(0.05, 0, 4.3, -8.4, 1, 1, 1, 6), '#fff', 2);
  for (const m of [1, -1]) { const x = m * 1.25, G = new Corpo([[0.35, 1.05, 0.05, 0.05, 0.05, 2, 2, m * 1.1], [-0.3, 0.98, 0.26, 0.24, 0.22, 2.4, 2.4, m * 1.12], [-1.4, 1.0, 0.27, 0.26, 0.24, 2.4, 2.4, m * 1.12], [-2.3, 1.1, 0.05, 0.05, 0.05, 2, 2, m * 1.05]]); G.pelle(k, { n: k.hi ? 8 : 3, as: [0, 45, 90, 135, 180] }, (z, d) => (d < 90 ? T : B2)); S.add(rod(0.06, [x, 0.95, -0.95], [x, 0.36, -1.05], 8), '#c7cbce'); ruota(S, 0.36, 0.2, m * 1.32, 0.36, -1.05, k.hi); }
  S.add(rod(0.055, [0, 0.98, 3.4], [0, 0.32, 3.5], 8), '#c7cbce'); for (const m of [1, -1]) ruota(S, 0.28, 0.13, m * 0.13, 0.28, 3.5, k.hi);
}

// ================================================================ Albatro: idrovolante ad ala alta, due galleggianti con le rotelle
function albatro(k) {
  const F = new Corpo([[4.28, 2.38, 0.36, 0.34, 0.36, 2], [4.16, 2.38, 0.47, 0.45, 0.47, 2.1], [3.6, 2.36, 0.55, 0.52, 0.56, 2.3], [2.7, 2.32, 0.59, 0.54, 0.62, 2.6], [2.35, 2.3, 0.61, 0.6, 0.64, 2.8], [1.75, 2.28, 0.64, 0.94, 0.66, 3], [-0.6, 2.28, 0.63, 0.94, 0.64, 3], [-1.6, 2.36, 0.5, 0.74, 0.54, 2.7], [-3.0, 2.52, 0.28, 0.4, 0.34, 2.3], [-4.3, 2.66, 0.06, 0.14, 0.14, 2]]), S = k.B;
  const vetro = (z, d) => (z > 1.75 && z < 2.35 && d < 84) || (z > 0.62 && z < 1.62 && d > 42 && d < 84) || (z > -0.35 && z < 0.5 && d > 42 && d < 84) || (z > -1.2 && z < -0.5 && d > 42 && d < 72);
  F.pelle(k, { n: k.hi ? 26 : 7, zs: k.hi ? [2.35, 1.75, 1.62, 0.62, 0.5, -0.35, -0.5, -1.2] : [2.35, 1.75, -0.6], as: ring(k), capF: '#101113', capR: W }, (z, d) => (vetro(z, d) ? ['v', z > 1.7 ? 0.2 : 0.32] : z > 3.5 ? T : d > 92 && d < 118 ? T : d >= 118 ? [INK, 0] : [W, 0]));
  elica(k, 'elica', [0, 2.4, 4.52], 1.08, 3, 0.2, '#2b2d30', ['#e8eaec', 0], 0.2, 4.34);
  if (k.hi) {
    S.add(box(1.14, 0.03, 3.0, 0, 1.76, 0.6), '#3b3a37', 8, false); for (const x of [0.28, -0.28]) { sedile(S, x, 1.95, 1.12, 0.46, '#7a4f2c'); cloche(S, x, 2.34, 1.62, true); sedile(S, x, 1.92, -0.05, 0.46, '#7a4f2c'); } cruscotto(S, 0, 2.42, 1.98, 1.06, 0.34, 6);
    S.add(new THREE.TorusGeometry(0.33, 0.05, 8, 24).translate(0, 2.38, 4.28), '#cfd3d6'); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; S.add(cylZ(0.055, 0.055, 0.06, Math.sin(a) * 0.24, 2.38 + Math.cos(a) * 0.24, 4.29, 8), '#4a4d50'); } for (const z of [3.5, 2.7, -1.9, -3.1]) F.giro(S, z, 0.013, z > 2 ? INK : SEAM); for (const s of [1, -1]) { F.linea(S, [[3.5, s * 105], [-4, s * 105]], 0.025, '#ffffff', 0.006, 0, 14); for (const z of [1.67, 0.56]) F.linea(S, [[z, s * 40], [z, s * 134]], 0.015, INK, 0.006, 0, 6); F.linea(S, [[1.67, s * 134], [0.56, s * 134]], 0.015, INK, 0.006); const h = F.at(0.72, s * 98, 0.014); S.add(box(0.03, 0.03, 0.14, ...h), '#5c6064', 0, false); S.add(rod(0.05, [s * 0.4, 1.86, 3.3], [s * 0.46, 1.74, 2.95], 8), '#77706a'); }
    S.add(ball(0.05, 0, 3.4, -0.5, 1, 0.7, 1.3, 8), '#ff4030', 4); S.add(rod(0.008, [0, 3.1, -1.4], [0, 3.5, -1.7]), INK);
  }
  ala(k, [{ p: [0, 3.24, 1.9], c: 1.75, t: 0.14 }, { p: [3.0, 3.32, 1.9], c: 1.75, t: 0.135 }, { p: [5.25, 3.42, 1.76], c: 1.4, t: 0.12, tw: -0.03 }, { p: [5.5, 3.46, 1.6], c: 1.02, t: 0.1, tw: -0.03 }], { due: true, ns: 6, cuts: [0.82, 0.86], mob: [{ k: 'flap', a: 0.13, b: 0.5, u: 0.72 }, { k: 'alett', a: 0.52, b: 0.95, u: 0.74 }], col: (s) => (s > 0.86 ? T : s > 0.82 ? [INK, 0] : [W, 0]), each: (m, pt, nr) => { via(S, ...pt(1, 0.3, 0), 0.05, LVIA(m)); if (k.hi) for (const s of [0.25, 0.4, 0.55, 0.7]) for (const h of [1, -1]) rigaAla(S, pt, nr, [s, 0.04], [s, 0.7], h, 0.009, '#c3c8c5'); } });
  for (const m of [1, -1]) {
    strut(S, [m * 0.56, 1.78, 1.05], [m * 2.85, 3.22, 1.3], 0.16, 0.05, W, 0); strut(S, [m * 0.54, 1.8, 0.35], [m * 2.85, 3.22, 0.72], 0.12, 0.045, W, 0);
    // galleggiante: scafo a V col gradino, ponte piatto, timoncino, rotella che rientra
    const x = m * 1.22, G = new Corpo([[3.75, 0.42, 0.03, 0.03, 0.05, 2, 2, x], [3.35, 0.36, 0.2, 0.11, 0.24, 2.6, 1.7, x], [2.4, 0.3, 0.31, 0.16, 0.42, 3, 1.5, x], [1.0, 0.28, 0.33, 0.17, 0.52, 3, 1.45, x], [0.02, 0.28, 0.32, 0.17, 0.52, 3, 1.45, x], [-0.02, 0.28, 0.32, 0.17, 0.36, 3, 1.5, x], [-1.6, 0.32, 0.26, 0.14, 0.3, 3, 1.6, x], [-3.1, 0.42, 0.06, 0.06, 0.1, 2.2, 2, x]]);
    G.pelle(k, { n: k.hi ? 16 : 5, zs: [0.02, -0.02], as: k.hi ? [0, 30, 55, 78, 92, 115, 140, 180] : [0, 60, 92, 180] }, (z, d) => (d > 100 ? T : d > 78 ? [INK, 0] : ['#d4d8d6', 0]));
    strut(S, [m * 0.42, 1.72, 1.55], [x, 0.42, 1.75], 0.13, 0.05, W); strut(S, [m * 0.42, 1.74, -0.55], [x, 0.42, -0.75], 0.13, 0.05, W); strut(S, [m * 0.42, 1.72, 1.5], [x, 0.44, -0.6], 0.06, 0.03, MET); if (k.hi) { S.add(box(0.02, 0.4, 0.22, x, 0.32, -3.15), INK, 0, false); for (const z of [2.6, -1.9]) { S.add(cylY(0.04, 0.05, 0.08, x, 0.5, z, 8), MET); } S.add(box(0.36, 0.015, 1.3, x, 0.462, 0.5), '#3a3c3e', 0, false); }
    const L = k.part(m > 0 ? 'carL' : 'carR', [x, -0.02, -0.3], [1, 0, 0]); L.su = 2.2; L.anf = true; L.add(rod(0.03, [x + m * 0.36, 0.25, -0.3], [x + m * 0.36, -0.28, -0.45], 6), MET); ruota(L, 0.17, 0.1, x + m * 0.42, -0.3, -0.45, k.hi);
  }
  strut(S, [1.0, 0.44, 1.75], [-1.0, 0.44, 1.75], 0.09, 0.05, MET); strut(S, [1.0, 0.44, -0.75], [-1.0, 0.44, -0.75], 0.09, 0.05, MET);
  ala(k, [{ p: [0, 2.8, -2.3], c: 2.0, t: 0.05, n: [1, 0, 0] }, { p: [0, 3.02, -3.0], c: 1.4, t: 0.09, n: [1, 0, 0] }, { p: [0, 3.72, -3.55], c: 0.9, t: 0.09, n: [1, 0, 0] }, { p: [0, 3.8, -3.7], c: 0.66, t: 0.08, n: [1, 0, 0] }], { cam: 0, mob: [{ k: 'timone', a: 0.2, b: 0.97, u: 0.58 }], cuts: [0.62], col: (s) => (s > 0.62 ? T : [W, 0]) });
  ala(k, [{ p: [0.05, 2.7, -3.25], c: 1.05, t: 0.09 }, { p: [1.85, 2.74, -3.4], c: 0.74, t: 0.08 }, { p: [1.98, 2.75, -3.52], c: 0.54, t: 0.07 }], { cam: 0, due: true, mob: [{ k: 'equi', a: 0.08, b: 0.97, u: 0.56 }], cuts: [0.8], col: (s) => (s > 0.8 ? T : [W, 0]) }); S.add(ball(0.04, 0, 2.66, -4.33, 1, 1, 1, 6), '#fff', 2);
}

const FARE = { a_rondine: rondine, a_saetta: saetta, a_gabbiano: gabbiano, a_falco: falco, a_libellula: libellula, a_calabrone: calabrone, a_albatro: albatro };
const GEO = new Map();
// tutto in una geometria sola, fermo: vicino (hi) e lontano. Vetri in coda (userData.gStart), come le auto
export function airGeo(k, hi = true) {
  const key = k + (hi ? '' : '_lo'); let g = GEO.get(key); if (g) return g; const K = new Kit(hi); FARE[k](K);
  if (K.P.tetto && K.P.tetto.V) K.P.tetto.V.into(K.V); if (k === 'a_albatro') { delete K.P.carL; delete K.P.carR; }
  g = K.whole(); if (!hi) g.clearGroups(); g.userData.shared = true; GEO.set(key, g); return g;
}
const PARTI = new Map();
function partiDi(k) {
  let p = PARTI.get(k); if (p) return p; const K = new Kit(true); FARE[k](K); p = { body: geometria(K.B, K.V), list: [], luci: K.B.luci || [] };
  for (const n in K.P) { const S = K.P[n], V = S.V && S.V.p.length ? S.V : null; if (V) V.o = [0, 0, 0]; const L = nuovoSacco([0, 0, 0]); for (const q of ['p', 'n', 'c', 'm']) L[q] = S[q].slice(); p.list.push({ n, geo: geometria(L, V), pos: S.o, axis: S.axis, su: S.su || 0, r: S.r || 0, pale: S.pale || 0, anf: S.anf }); }
  p.body.userData.shared = true; for (const q of p.list) q.geo.userData.shared = true; PARTI.set(k, p); return p;
}
// ---- dischi sfocati di eliche e rotori: ad alto regime le pale non si vedono più. Colore e trasparenza per vertice
const DISCHI = new Map(); let DM = null;
const discMat = () => DM || (DM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
function disco(r, pale, kind) {
  const key = r.toFixed(2) + pale + kind; let g = DISCHI.get(key); if (g) return g; const N = 48, R = [0.06, 0.3, 0.6, 0.93, 0.945, 1], P = [], C = [], I = [], a0 = kind === 'rot' ? 0.16 : 0.13;
  for (let i = 0; i <= N; i++) for (let j = 0; j < R.length; j++) { const a = i / N * 2 * PI, q = R[j] * r, w = 0.5 + 0.5 * Math.cos(a * pale), tip = j >= 4; P.push(Math.cos(a) * q, Math.sin(a) * q, 0); C.push(...(tip ? [0.75, 0.6, 0.15] : [0.11, 0.115, 0.125]), (j === 5 ? 0.12 : a0 * (1.25 - 0.5 * R[j])) * (0.35 + 1.1 * w * w)); }
  for (let i = 0; i < N; i++) for (let j = 0; j + 1 < R.length; j++) { const a = i * R.length + j, b = a + R.length; I.push(a, b, a + 1, b, b + 1, a + 1); }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeBoundingSphere(); g.userData.shared = true; DISCHI.set(key, g); return g;
}
// fiamma del postbruciatore: due coni che svaniscono, sommati alla luce
let FG = null, FM = null;
function fiamma() {
  if (!FG) { const P = [], C = [], I = [], N = 16, rows = [[0, 0.36, 0.95], [0.12, 0.4, 0.75], [0.3, 0.32, 0.45], [0.65, 0.17, 0.14], [1, 0.02, 0]]; for (const [k, col] of [[1, [0.75, 0.2, 0.05]], [0.5, [0.3, 0.38, 0.7]]]) { const b = P.length / 3; for (const [z, r, a] of rows) for (let i = 0; i <= N; i++) { const q = i / N * 2 * PI; P.push(Math.cos(q) * r * k, Math.sin(q) * r * k, -z * (k < 1 ? 0.6 : 1)); C.push(...col, a * (k < 1 ? 1 : 0.8)); } for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const a = b + j * (N + 1) + i, c = a + N + 1; I.push(a, c, a + 1, c, c + 1, a + 1); } }
    FG = new THREE.BufferGeometry(); FG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); FG.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); FG.setIndex(I); FG.computeBoundingSphere(); FG.userData.shared = true; FM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }); }
  return new THREE.Mesh(FG, FM);
}

// aloni delle luci di via, di notte: tre o quattro punti in un disegno solo, così da dietro e da lontano si vede da che parte vola
let AM = null; const ALONI = new Map();
function aloneMat() {
  if (AM) return AM; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return (AM = new THREE.PointsMaterial({ size: 1.5, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
}
export function aloni(L, key = '') {
  let g = ALONI.get(key); if (!g) { g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap((q) => q.slice(0, 3)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.flatMap((q) => { const c = new THREE.Color(q[3]); return [c.r, c.g, c.b]; }), 3)); g.computeBoundingSphere(); g.userData.shared = true; ALONI.set(key, g); }
  const p = new THREE.Points(g, aloneMat()); p.visible = false; p.renderOrder = 7; return p;
}

// ================================================================ il velivolo che si guida
// stessa forma degli altri modelli (js/vehicles.js, driveModel): { group, wheels, mat, u, veh, plane }, più rig: le parti mobili
export function airModel(P, veh, color) {
  const D = partiDi(P.k), mat = carMaterial(); mat.userData.u.uPaint.value.setHex(color); mat.userData.u.uShell.value = 1; const group = new THREE.Group(), body = new THREE.Mesh(D.body, D.body.groups.length ? [mat, GLASS] : mat); body.castShadow = true; body.renderOrder = 4; group.add(body);
  // le parti stanno in un gruppo a sé (rig): i danni della scocca (js/damage.js) le lasciano intere
  const rig = new THREE.Group(), M = {}; group.add(rig); rig.userData.rig = true;
  for (const q of D.list) { const m = new THREE.Mesh(q.geo, q.geo.groups.length ? [mat, GLASS] : mat); m.position.set(...q.pos); m.castShadow = q.n !== 'tetto'; m.renderOrder = q.geo.groups.length ? 4 : 0; m.userData.q = q; rig.add(m); M[q.n] = m;
    if (q.r) { const kind = q.n === 'rotore' ? 'rot' : 'el', d = new THREE.Mesh(disco(q.r, q.pale, kind), discMat()); d.position.set(...q.pos); if (q.n === 'rotore') d.rotation.x = -PI / 2; else if (q.n === 'codaR') d.rotation.y = PI / 2; d.renderOrder = 6; d.visible = false; rig.add(d); m.userData.disc = d; } }
  const fl = P.k === 'a_falco' ? fiamma() : null; if (fl) { fl.position.set(0, 2.02, -6.85); fl.visible = false; fl.renderOrder = 6; rig.add(fl); }
  const al = D.luci && D.luci.length ? aloni(D.luci, P.k) : null; if (al) rig.add(al);
  const wheels = Object.values(M).filter((m) => m.userData.q.r).map((m) => ({ steer: rig, spin: { rotation: {} }, front: false, prop: true, air: true }));   // per chi scorre le ruote: ferme, qui le muove rig.update
  return { group, wheels, mat, u: mat.userData.u, veh, plane: true, air: true, rig: new Rig(M, rig, fl, P, mat, al) };
}
const _q = new THREE.Quaternion(), _a = new THREE.Vector3();
class Rig {
  constructor(M, g, fl, P, mat, al) { this.al = al; this.M = M; this.g = g; this.fl = fl; this.P = P; this.mat = mat; this.s = { al: 0, eq: 0, ti: 0, fl: 0, te: 0, br: 0 }; this.ph = 0; this.ph2 = 0; this.w = 0; this.open = 0; this.t = 0; }
  gira(n, a) { const m = this.M[n]; if (!m) return; m.quaternion.setFromAxisAngle(_a.set(...m.userData.q.axis), a); }
  // C: { rpm 0..1 (giri dell'elica o del rotore), A: stato di volo o null, power, open 0..1 (tettuccio), night }
  update(dt, C) {
    const { M, s, P } = this, A = C.A, k = Math.min(1, dt * 12), I = A ? A.st : { p: 0, r: 0, y: 0 }; this.t += dt;
    s.al += (I.r - s.al) * k; s.eq += (I.p - s.eq) * k; s.ti += ((I.y + I.r * 0.25) - s.ti) * k; s.fl += ((A ? A.flap : 0) - s.fl) * Math.min(1, dt * 2); s.br += ((A ? A.air : 0) - s.br) * k; this.open += (((C.open || 0) > 0.5 ? 1 : 0) - this.open) * Math.min(1, dt * 5);
    // alettoni: a destra il sinistro scende e il destro sale; equilibratore su per cabrare; asse dalla radice alla punta (specchiato a destra)
    this.gira('alettL', s.al * 0.38 + s.br * 0); this.gira('alettR', -s.al * 0.38); for (const e of ['equiL', 'equiR']) this.gira(e, P.k === 'a_falco' ? -s.eq * 0.24 + (e === 'equiL' ? 1 : -1) * s.al * 0.1 : s.eq * -0.42 * -1 * -1); this.gira('timone', s.ti * (P.k === 'a_falco' ? 0.3 : 0.42)); for (const f of ['flapL', 'flapR', 'flapbL', 'flapbR']) this.gira(f, s.fl * 0.6);
    // carrello
    const gd = A ? A.gear : 1; for (const n of ['carL', 'carR', 'carN']) { const m = M[n]; if (!m) continue; const q = m.userData.q; if (q.anf) { const u = A && (A.wet || C.fly) ? 1 : 0; q.u = (q.u ?? u) + ((u - (q.u ?? u)) * Math.min(1, dt * 2)); this.gira(n, q.su * q.u); continue; } m.visible = gd > 0.03; this.gira(n, q.su * (1 - sst(0, 1, gd))); }
    if (M.tetto) { if (P.k === 'a_falco') this.gira('tetto', -0.75 * sst(0, 1, this.open)); else this.gira('tetto', -1.35 * sst(0, 1, this.open)); }
    // eliche e rotori: pale vere sotto un terzo dei giri, poi il disco. L'occhio vede ferme le pale che girano di un passo a fotogramma: si limita
    const r = clamp(C.rpm || 0, 0, 1.1), heli = !!P.heli, wm = heli ? 26 : 60; this.w = r * wm; this.ph = (this.ph + Math.min(this.w * dt, 2.1)) % (2 * PI); this.ph2 = (this.ph2 + Math.min(r * 60 * dt, 2.3)) % (2 * PI);
    for (const n of ['elica', 'elicaB', 'rotore', 'codaR']) { const m = M[n]; if (!m) continue; const d = m.userData.disc, main = n === 'rotore', on = main ? r > 0.3 : r > 0.22; m.quaternion.setFromAxisAngle(_a.set(...m.userData.q.axis), n === 'elicaB' ? -this.ph : n === 'codaR' ? this.ph2 : this.ph); m.visible = main || !on || !P.heli; if (d) { d.visible = on; const z = main ? d.rotation.z = this.ph * 0.31 : n === 'codaR' ? 0 : (d.rotation.z = this.ph * 0.37); } if (main || n !== 'codaR') m.scale.setScalar(1); }
    if (M.elica || M.elicaB) for (const n of ['elica', 'elicaB']) { const m = M[n]; if (m && m.userData.disc.visible) m.visible = r < 0.55 || this.t * 60 % 2 < 1; }
    if (M.rotore && A) { const t = [I.p, I.r]; const m = M.rotore, d = m.userData.disc; _q.setFromAxisAngle(_a.set(1, 0, 0), -t[0] * 0.05); m.quaternion.premultiply(_q); _q.setFromAxisAngle(_a.set(0, 0, 1), -t[1] * 0.05); m.quaternion.premultiply(_q); }
    if (this.fl) { const ab = A ? A.ab : 0; this.fl.visible = ab > 0.03; if (ab > 0.03) { const f = 0.85 + Math.random() * 0.3; this.fl.scale.set(1.05 + Math.random() * 0.06, 1.05 + Math.random() * 0.06, (0.8 + 2.6 * ab) * f); } }
  }
  // luci: di via e di atterraggio di notte, stroboscopica col motore acceso
  lights(night, on) { if (this.al) this.al.visible = night && on; const u = this.mat.userData.u.uLamp.value; u.x = night ? 2.6 : on ? 0.8 : 0.15; u.y = night ? 1.2 : 0.2; u.z = on ? (this.t * 1.1) % 1000 + 0.001 : 0; }
}
export function airWarm(k) { return [() => airGeo(k, false), () => partiDi(k)]; }
export const airDiscMats = () => [discMat(), (fiamma(), FM)];
