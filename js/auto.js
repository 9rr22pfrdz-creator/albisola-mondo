// Auto disegnate a parte (gt64): scocche, vetri, interni e ruote costruiti in Blender da tools/auto.py e raccolti in data/auto.bin.
// Le misure (js/vehicles.js, SHAPES) restano una sola fonte: ogni forma del file porta l'impronta dei numeri con cui è stata fatta, e
// se non coincidono con quelli di adesso, o se il file non arriva, quella forma resta al generatore a sezioni di js/vehicles.js.
// Qui si legge il file e si montano le geometrie: tre livelli (guidata; vicina, per la sosta e il traffico; lontana), le ruote, la tabella
// dell'altezza interna e i punti di attacco delle elaborazioni. Il file ha mezza auto: l'altra metà nasce a specchio.
// Le geometrie sono indicizzate e finiscono coi vetri (userData.gStart: primo indice dei vetri); userData.pz dice di ogni triangolo a quale
// pezzo dei danni appartiene (0 scocca, 1 cofano, 2-5 portiere, 6-7 paraurti, 8 portellone), così js/damage.js non deve tagliare niente.
import * as THREE from 'three';

const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
let FILE = null, VISTI = new WeakMap(); const ATTESE = [];
// f() ogni volta che le forme cambiano: chi tiene geometrie o tabelle già fatte col generatore le rifà (il file può arrivare a gioco avviato)
export const quandoAuto = (f) => { ATTESE.push(f); };

// ---------------------------------------------------------------- il file
export function caricaAuto(v = '') {
  return fetch('data/auto.bin' + v).then((r) => { if (!r.ok) throw new Error('auto.bin ' + r.status); return r.arrayBuffer(); }).then(leggiAuto)
    .catch((e) => { console.warn('auto disegnate non disponibili, restano quelle del generatore:', e.message); return null; });
}
export function leggiAuto(buf) {
  const w = new DataView(buf), n = w.getUint32(4, true); if (w.getUint32(0, true) !== 0x4f545541) throw new Error('auto.bin non è un file di auto');   // AUTO
  const H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))); if (H.ver !== 1) throw new Error('auto.bin versione ' + H.ver);
  FILE = { H, buf, o: 8 + n, g: new Map() }; VISTI = new WeakMap();
  for (const f of ATTESE) try { f(); } catch (e) { console.warn('auto:', e.message); }
  return FILE;
}
// impronta delle misure P sulle chiavi usate da chi ha costruito la forma
export const improntaAuto = (P, chiavi) => chiavi.slice().sort().map((k) => k + (typeof P[k] === 'boolean' ? +P[k] : P[k])).join('|');
// la forma disegnata di un veicolo di misure P (P.mod: il suo nome nel file), o null: allora si usa il generatore
export function autoDi(P) {
  if (!FILE || !P || !P.mod) return null; let m = VISTI.get(P); if (m !== undefined) return m;
  m = FILE.H.forme[P.mod] || null;
  if (m && improntaAuto(P, Object.keys(m.P)) !== m.impronta) { console.warn(`auto ${P.mod}: misure cambiate, il file va rifatto (tools/auto.py)`); m = null; }
  VISTI.set(P, m); return m;
}

// ---------------------------------------------------------------- montaggio
const vista = (T, o, n) => new T(FILE.buf, FILE.o + o, n);
function blocco(b, scala) {   // le viste sui dati di un pezzo, senza copie
  if (!b || !b.ni) return null;
  return { nv: b.nv, ni: b.ni, g0: b.g0 ?? b.ni, k: scala, pos: vista(Int16Array, b.pos, b.nv * 3), nor: vista(Int16Array, b.nor, b.nv * 2), pm: vista(Uint8Array, b.pm, b.nv), col: vista(Uint8Array, b.col, b.nv * 4), pez: vista(Uint8Array, b.pez, b.nv), idx: vista(Uint16Array, b.idx, b.ni) };
}
const SPECCHIO = [0, 1, 3, 2, 5, 4, 6, 7, 8];
// E: elenco di { b blocco, s specchiato, t [x, y, z] spostamento, kx, kr scale di lato e di raggio (ruote), rim colore del cerchio, fermo:
// niente pezzo }. Prima tutti i triangoli opachi, poi tutti i vetri. vetri: codice del file (10-14) → attributo pm (js/models.js, GLASS_PM)
function monta(E, vetri) {
  let nv = 0, ni = 0; for (const e of E) { nv += e.b.nv * 2; ni += e.b.ni; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), pm = new Float32Array(nv), bui = new Float32Array(nv), idx = new Uint32Array(ni), pz = new Uint8Array(ni / 3);
  let v = 0, i = 0, g = 0, gv = 0;
  for (const giro of [0, 1]) {
    if (giro) { g = i; gv = v; }
    for (const { b, s, t = [0, 0, 0], kx = 1, kr = 1, rim = null, fermo } of E) {
      const a = giro ? b.g0 : 0, z = giro ? b.ni : b.g0, visto = new Int32Array(b.nv).fill(-1), sx = s ? -1 : 1;
      for (let q = a; q < z; q += 3) {
        const pez = b.pez[b.idx[q]]; pz[i / 3] = fermo ? 0 : s ? SPECCHIO[pez] : pez;
        for (let c = 0; c < 3; c++) {
          const j = b.idx[q + (s ? 2 - c : c)]; let k = visto[j];
          if (k < 0) {
            k = visto[j] = v++; const o = k * 3;
            pos[o] = sx * b.pos[j * 3] * b.k * kx + t[0]; pos[o + 1] = b.pos[j * 3 + 1] * b.k * kr + t[1]; pos[o + 2] = b.pos[j * 3 + 2] * b.k * kr + t[2];
            let x = b.nor[j * 2] / 32767, y = b.nor[j * 2 + 1] / 32767; const w = 1 - Math.abs(x) - Math.abs(y); if (w < 0) { const X = x; x = (1 - Math.abs(y)) * (X < 0 ? -1 : 1); y = (1 - Math.abs(X)) * (y < 0 ? -1 : 1); }
            const l = Math.hypot(x, y, w) || 1; nor[o] = sx * x / l; nor[o + 1] = y / l; nor[o + 2] = w / l;
            const m = b.pm[j]; pm[k] = m < 10 ? m : m === 15 ? 1.25 : vetri[m] ?? 0;   // 15: vernice del tetto, che nelle versioni col tetto nero cambia colore lungo la sua fuga
            bui[k] = 1 - b.col[j * 4 + 3] / 255;   // buio cotto: a parte dal colore, da cui il materiale riconosce gomma, metallo e nero lucido (js/models.js)
            if (rim && b.pez[j] === 1) { col[o] = rim.r; col[o + 1] = rim.g; col[o + 2] = rim.b; } else for (let c = 0; c < 3; c++) col[o + c] = LIN[b.col[j * 4 + c]];
          }
          idx[i++] = k;
        }
      }
    }
  }
  const G = new THREE.BufferGeometry(), A = (a, n) => new THREE.BufferAttribute(a.slice(0, v * n), n);
  G.setAttribute('position', A(pos, 3)); G.setAttribute('normal', A(nor, 3)); G.setAttribute('color', A(col, 3)); G.setAttribute('pm', A(pm, 1)); G.setAttribute('buio', A(bui, 1));
  G.setIndex(new THREE.BufferAttribute(v < 65536 ? Uint16Array.from(idx) : idx, 1)); G.computeBoundingSphere();
  if (g < i) G.userData.gStart = g; G.userData.gVert = gv; G.userData.pz = pz; return G;
}
// i pezzi di un gruppo { meta, intero }: la metà che c'è, il suo specchio, e quello che non è simmetrico
function gruppo(q, scala, extra) { if (!q) return []; const m = blocco(q.meta, scala), n = blocco(q.intero, scala), E = []; if (m) E.push({ b: m, ...extra }, { b: m, s: true, ...extra }); if (n) E.push({ b: n, ...extra }); return E; }
const una = (k, f) => { let g = FILE.g.get(k); if (!g) FILE.g.set(k, g = f()); return g; };

// ruota di una forma: cerchio di serie o colorato (rim, esadecimale), lato side; centrata nell'origine, asse x
const ruotaE = (m, P, liv, side, rim, t) => { const R = FILE.H.ruote[m.ruota]; return { b: blocco(R.livelli[liv], R.scala || m.scala), s: side < 0, kr: P.wr / R.r, kx: largoRuota(m) / R.larg, rim: rim ? new THREE.Color(rim) : null, t, fermo: true }; };
const largoRuota = (m) => (m.att.ruote && m.att.ruote.ant && m.att.ruote.ant.larg) || 0.2;
export const ruotaAuto = (m, P, liv, side, rim) => una(['r', m.ruota, P.wr, largoRuota(m), liv, side, rim || ''].join('|'), () => monta([ruotaE(m, P, liv, side, rim)], []));
// la pinza del freno: sterza con la ruota ma non gira; null se il disegno non ce l'ha
export function pinzaAuto(m, P, side) { const R = FILE.H.ruote[m.ruota]; return R.pinza && R.pinza.ni ? una(['p', m.ruota, P.wr, side].join('|'), () => monta([{ b: blocco(R.pinza, R.scala || m.scala), s: side < 0, kr: P.wr / R.r, kx: largoRuota(m) / R.larg, fermo: true }], [])) : null; }
// scocca di un livello. guidata: da sola (ruote e alettone di serie sono oggetti a parte); vicina e lontana: tutto in un pezzo
export function scoccaAuto(m, P, liv, vetri) {
  const L = m.livelli[liv], E = gruppo(L.corpo, m.scala);
  if (liv !== 'guidata') {
    E.push(...gruppo(L.parti && L.parti.ala, m.scala));
    for (const [z, a] of [[P.L / 2 - P.fa, 'ant'], [P.ra - P.L / 2, 'post']]) for (const s of [1, -1]) E.push(ruotaE(m, P, liv, s, null, [s * assiDi(m, P)[a], P.wr, z]));
  }
  return monta(E, vetri);
}
// l'alettone di serie della guidata: a sé, perché l'officina lo toglie quando ne monta un altro; null se non c'è
export function alaDiSerie(m) { const q = m.livelli.guidata.parti && m.livelli.guidata.parti.ala, E = gruppo(q, m.scala); return E.length ? una('ala|' + m.impronta, () => monta(E, [])) : null; }
// i vetri dei fari della guidata, uno per lato: lastre a parte, col materiale loro e un codice che non è di finestrino. [] se la forma non li ha
export function lentiAuto(m) { const q = m.livelli.guidata.parti && m.livelli.guidata.parti.lenti, E = gruppo(q, m.scala); return E.map((e, i) => una('lente' + i + '|' + m.impronta, () => monta([e], { 10: 7.2 }))); }
// mezza carreggiata davanti e dietro
export function assiDi(m, P) { const R = m && m.att.ruote, x = P.W - 0.13; return { ant: (R && R.ant && R.ant.x) || x, post: (R && R.post && R.post.x) || x }; }

// ---------------------------------------------------------------- altezza interna
// il soffitto (faccia interna di lamiera o vetro, m da terra) sopra il punto (x, z). chiusa: portiera chiusa, contano anche i vetri di
// lato; se no, oltre il bordo del tetto non c'è più. null: niente sopra la testa
export function cieloAuto(m, x, z) {
  const A = m.altezza, h = A.H || (A.H = vista(Uint16Array, A.h, A.nx * A.nz)), a = clamp((z - A.z0) / A.dz, 0, A.nz - 1.001), b = (Math.abs(x) - A.x0) / A.dx; if (b > A.nx - 1 || z < A.z0 - 0.02 || z > A.z0 + A.dz * (A.nz - 1) + 0.02) return null;
  const i = a | 0, j = Math.min(A.nx - 2, b | 0), u = a - i, w = b - j; let s = 0, k = 0;
  for (const [q, p] of [[i * A.nx + j, (1 - u) * (1 - w)], [i * A.nx + j + 1, (1 - u) * w], [(i + 1) * A.nx + j, u * (1 - w)], [(i + 1) * A.nx + j + 1, u * w]]) if (h[q]) { s += h[q] * p; k += p; }   // sul bordo contano solo i punti sotto la lamiera
  return k > 0.02 ? s / k / 1000 : null;
}
// il bordo di quel soffitto a quella z, [mezza larghezza, quota]: dal file per il tetto; davanti, su parabrezza e cofano, fin dove la
// lamiera o il vetro restano a meno di 12 cm dal mezzo
export function bordoAuto(m, z) {
  const A = m.altezza; let E = A.E;
  if (!E) {
    const H = A.H || (A.H = vista(Uint16Array, A.h, A.nx * A.nz)), B = vista(Uint16Array, A.b, A.nz * 2); E = A.E = new Float32Array(A.nz * 2);
    for (let i = 0; i < A.nz; i++) { if (B[i * 2]) { E[i * 2] = B[i * 2] / 1000; E[i * 2 + 1] = B[i * 2 + 1] / 1000; continue; } let j = 0; const o = i * A.nx; while (j + 1 < A.nx && H[o + j + 1] > H[o] - 120) j++; E[i * 2] = A.x0 + j * A.dx; E[i * 2 + 1] = H[o + j] / 1000; }
  }
  const a = clamp((z - A.z0) / A.dz, 0, A.nz - 1.001), i = a | 0, u = a - i; return [E[i * 2] + (E[i * 2 + 2] - E[i * 2]) * u, E[i * 2 + 1] + (E[i * 2 + 3] - E[i * 2 + 1]) * u];
}

// ---------------------------------------------------------------- punti di attacco
// dove si attaccano ruote, scarico, alettone di un veicolo: quelli scritti nel file per le forme disegnate, gli altri dalle misure P
const ATT = new WeakMap();
export function attDi(v) {
  const P = v.P, m = autoDi(P), c = ATT.get(P); if (c && c.m === m) return c.A;
  const A = { ruote: { x: assiDi(m, P), gioco: 0.09, giu: 0.09, su: 0.07 }, terra: P.y0 || 0.15, sca: [{ p: [P.W * 0.58, (P.y0 || 0.2) + 0.07, -P.L / 2 - 0.03], r: 0.052 }], ala: null };
  if (m) {
    const q = m.att, r = q.ruote || {}; Object.assign(A, q); const gioco = Math.max(0.02, ((r.ant && r.ant.arco) || P.wr + 0.05) - P.wr);
    A.ruote = { ...r, x: assiDi(m, P), gioco, giu: r.giu ?? 0.09, su: Math.min(r.su ?? 0.07, gioco) };
  }
  ATT.set(P, { m, A }); return A;
}
// di quanto scende o sale la scocca con l'altezza regolata (posizione -2 .. 1): giù finché la gomma non tocca l'arco e la pancia la strada
const ALTEZZE = { '-2': -0.07, '-1': -0.04, 0: 0, 1: 0.07 };
export function assettoDi(v, pos) { const A = attDi(v), y = ALTEZZE[pos] || 0, giu = autoDi(v.P) ? Math.min(0.07, A.ruote.gioco - 0.02, A.terra - 0.06) : 0.07; return y < 0 ? y * giu / 0.07 : y; }
// corsa delle ruote nel loro vano [giù, su], con la scocca spostata di dy
export function corsaDi(v, dy = 0) { if (!autoDi(v.P)) return [-0.09, 0.07]; const R = attDi(v).ruote; return [-R.giu, clamp(R.gioco - 0.01 + dy, 0, R.su)]; }
