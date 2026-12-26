// Parrucchieri, barbieri e centri estetici (gt46, categoria cura). Dentro lo stacco (js/interior.js): le postazioni con la
// poltrona davanti allo specchio (uno specchio vero, che riflette la stanza), i lavatesta, i caschi, il divanetto d'attesa
// con le riviste, il carrello con spazzole e phon, gli scaffali dei prodotti, la cassa; il barbiere è più classico (poltrone
// di pelle e cromo, piastrelle bianche, pavimento a scacchi, il palo a strisce), il centro estetico più chiaro (lettino,
// tavolino della manicure). Chi ci lavora si muove davvero: pettina e taglia i clienti, poi viene alla tua poltrona.
// Ci si siede sulla poltrona libera (cerchio rosa davanti): la poltrona gira verso lo specchio, arriva il parrucchiere, la
// mantellina; nel menu (taglio, colore, barba, trattamenti) quello che scegli lo vedi subito addosso. «Conferma»: forbici
// (o rasoio, o pennello), un attimo di nero, phon, si paga e l'aspetto nuovo è salvato. Uscendo prima si torna com'eri.
// Agganci con js/interior.js (tutti facoltativi, li usa solo chi li dà): update, menuOpen, menuClosed, view, pose.
import * as THREE from 'three';
import { Geo } from './workshop.js?v=gt71';
import { Room, Person, rng, pick, span, shade, plant, board, apron, vest } from './rooms.js?v=gt71';
import { HAIR, HAIRC, BEARD, item, normLook, randomLook, withItem, withColor } from './look.js?v=gt71';
import { Mirror } from './mirror.js?v=gt71';   // lo specchio vero, lo stesso dei negozi di vestiti

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapA = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
const _c = new THREE.Color();

// ---------------------------------------------------------------- tipi, servizi e prezzi (una sola fonte: menu e schede della mappa)
export const SALONN = { parrucchiere: 'Parrucchiere', barbiere: 'Barbiere', estetica: 'Centro estetico' };
// barbiere: dal nome (barber, barba, baffo, uomo) o, per un parrucchiere su quattro dal nome qualunque, dal seme del negozio; i nomi
// da salone (acconciature, parrucchiera, coiffure, ciuffi, ricci…) restano parrucchieri
export function salonKind(d) {
  if (d.k === 'beauty') return 'estetica';
  const n = d.n || '';
  if (/barb|baffo\b|uomo|\bmen\b/i.test(n)) return 'barbiere';
  if (/acconciatur|parrucchiera|coiff|ciuff|ricci|riflessi|abbagli|clamour|modesty|abracad|look|donna|lady|lisci|\bemma\b|\belsa\b|mariett/i.test(n)) return 'parrucchiere';
  return rng(d.id + ':tipo')() < 0.25 ? 'barbiere' : 'parrucchiere';
}
const CUTS_B = ['corti', 'rasati', 'spettinati', 'riga', 'cresta', 'calvo'];   // il barbiere fa i tagli corti
// quanto sono lunghi i tagli: allungarli vuol dire extension
const HLEN = { calvo: 0, rasati: 1, cresta: 1, corti: 2, spettinati: 2, riga: 2, ricci: 3, caschetto: 3, coda: 4, chignon: 4, lunghi: 4 };
// trattamenti del centro estetico: rimettono un po' in sesto (salute), l'aspetto non cambia
export const CARE = [['viso', 'Pulizia del viso', 30, 10], ['collo', 'Massaggio a viso e collo', 40, 25], ['relax', 'Trattamento rilassante', 55, 45]];
// listino di un negozio: i prezzi del catalogo (js/look.js) col ricarico del negozio (0.85-1.25, dal seme), interi in euro
export function salonOffer(d) {
  const kind = salonKind(d), R = rng(d.id + ':prezzi'), f = Math.round((0.85 + R() * 0.4) * 20) / 20;
  const pr = (p, k = 1) => Math.max(5, Math.round(p * f * k));
  const o = { kind, f, cut: [], color: [], beard: [], care: [] };
  if (kind !== 'estetica') o.cut = HAIR.filter((h) => kind === 'parrucchiere' || CUTS_B.includes(h.id)).map((h) => ({ id: h.id, n: h.n, p: pr(h.p, kind === 'barbiere' ? 0.85 : 1) }));
  if (kind !== 'barbiere') o.color = HAIRC.map((c) => ({ id: c.id, n: c.n, p: pr(c.p), v: !!c.v }));
  if (kind !== 'estetica') o.beard = BEARD.map((b) => ({ id: b.id, n: b.n, p: pr(b.p, kind === 'barbiere' ? 1.25 : 1) }));
  if (kind === 'estetica') o.care = CARE.map(([id, n, p, h]) => ({ id, n, p: pr(p), h }));
  return o;
}
// righe della scheda sulla mappa
export function salonInfo(d) {
  const O = salonOffer(d), r = (L) => Math.min(...L.map((q) => q.p)) + '-' + Math.max(...L.map((q) => q.p)) + ' €', L = ['Ci entri a piedi dalla porta: siediti sulla poltrona libera (il cerchio rosa) e scegli; lo vedi subito allo specchio e paghi solo se confermi.'];
  if (O.cut.length) L.push(`Taglio: ${O.cut.length} tagli, ${r(O.cut)}` + (O.kind === 'barbiere' ? ' (solo corti).' : '.'));
  if (O.color.length) L.push(`Colore: ${O.color.length} tinte, ${r(O.color)}, anche colori vivaci.`);
  if (O.beard.length) L.push(`Barba: rasatura, barbetta, baffi, pizzetto, barba piena; ${r(O.beard)}.`);
  for (const q of O.care) L.push(`${q.n}: ${q.p} €, salute +${q.h}.`);
  return L;
}

// ---------------------------------------------------------------- geometria: pezzi d'arredo in coordinate loro, poi timbrati nella stanza
// un BufferGeometry qualsiasi dentro una Geo (colore unico); la geometria passata si butta
function addG(B, g, hex) {
  const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position.array, q = n.attributes.normal.array; _c.set(hex);
  for (let i = 0; i < p.length; i += 3) { B.P.push(p[i], p[i + 1], p[i + 2]); B.N.push(q[i], q[i + 1], q[i + 2]); B.C.push(_c.r, _c.g, _c.b); }
  if (n !== g) n.dispose(); g.dispose();
}
// asta tonda da a a b (tubi cromati, aste dei caschi)
const _ya = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _qt = new THREE.Quaternion();
function rod(B, a, b, r, hex, seg = 8) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length(); if (L < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1); _qt.setFromUnitVectors(_ya, _d.normalize()); g.applyQuaternion(_qt); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); addG(B, g, hex);
}
// lastra inclinata attorno a x (schienali reclinati): centro, larghezza x, lunghezza, spessore, inclinazione
function slab(B, x, y, z, w, l, t, ax, hex) { const g = new THREE.BoxGeometry(w, l, t); g.rotateX(ax); g.translate(x, y, z); addG(B, g, hex); }
// un pezzo costruito in coordinate sue (guarda verso +z) messo nella stanza in (x, z), girato di a
function stamp(B, f, x, z, a, y = 0) {
  const L = new Geo(); f(L); const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < L.P.length; i += 3) {
    const px = L.P[i], pz = L.P[i + 2], nx = L.N[i], nz = L.N[i + 2];
    B.P.push(x + px * c + pz * s, y + L.P[i + 1], z - px * s + pz * c); B.N.push(nx * c + nz * s, L.N[i + 1], -nx * s + nz * c);
  }
  for (const v of L.C) B.C.push(v);
}
const CHROME = '#c3c6ca';

// poltrona da parrucchiere (idraulica: piede tondo cromato, sedile e schienale imbottiti, braccioli pieni, poggiapiedi) o da
// barbiere (base smaltata, pelle e cromo, poggiatesta). Perno in (0, 0), chi siede guarda +z. top: quota della seduta
function styleChair(B, o) {
  const lea = o.lea, dk = shade(lea, 0.72);
  if (o.barber) {
    B.cyl(0, 0.025, 0, 0.31, 0.05, o.base || '#ebe8e0', false, 22); B.cyl(0, 0.06, 0, 0.26, 0.02, CHROME, false, 22);
    B.cyl(0, 0.24, 0, 0.1, 0.34, o.base || '#ebe8e0', false, 16); B.cyl(0, 0.42, 0, 0.13, 0.04, CHROME, false, 16);
    B.box(-0.27, 0.27, 0.44, 0.47, -0.27, 0.29, CHROME);                                     // telaio
    B.box(-0.25, 0.25, 0.47, 0.6, -0.25, 0.27, lea); B.box(-0.25, 0.25, 0.47, 0.58, 0.27, 0.31, dk);
    for (const s of [-1, 1]) {
      B.box(s * 0.27 - 0.02, s * 0.27 + 0.02, 0.47, 0.74, 0.18, 0.24, CHROME);              // braccioli: montante cromato davanti
      B.box(Math.min(s * 0.255, s * 0.335), Math.max(s * 0.255, s * 0.335), 0.74, 0.8, -0.26, 0.26, lea);
      B.box(Math.min(s * 0.265, s * 0.325), Math.max(s * 0.265, s * 0.325), 0.47, 0.74, -0.26, -0.18, CHROME);
    }
    slab(B, 0, 0.92, -0.32, 0.5, 0.68, 0.11, -0.12, lea);                                    // schienale alto
    for (let i = 0; i < 4; i++) slab(B, 0, 0.7 + i * 0.13, -0.385 + i * 0.016, 0.44, 0.012, 0.012, -0.12, dk);   // cuciture
    rod(B, [0, 1.2, -0.36], [0, 1.36, -0.37], 0.014, CHROME); B.box(-0.13, 0.13, 1.33, 1.45, -0.42, -0.33, lea);   // poggiatesta
    B.box(-0.21, 0.21, 0.13, 0.16, 0.36, 0.56, CHROME); for (let x = -0.18; x <= 0.181; x += 0.06) B.box(x - 0.008, x + 0.008, 0.16, 0.17, 0.37, 0.55, '#8d9094');   // pedana
    rod(B, [0, 0.36, 0.12], [0, 0.15, 0.42], 0.02, CHROME);
    return 0.6;
  }
  B.cyl(0, 0.012, 0, 0.27, 0.024, CHROME, false, 22); B.cyl(0, 0.2, 0, 0.045, 0.36, CHROME, false, 10); B.cyl(0, 0.37, 0, 0.09, 0.05, '#2a2a2c', false, 12);
  B.box(-0.25, 0.25, 0.4, 0.53, -0.24, 0.24, lea); B.box(-0.25, 0.25, 0.4, 0.5, 0.24, 0.29, dk);
  slab(B, 0, 0.82, -0.27, 0.48, 0.58, 0.1, -0.1, lea); slab(B, 0, 1.11, -0.3, 0.48, 0.03, 0.105, -0.1, dk);
  for (const s of [-1, 1]) {
    B.box(Math.min(s * 0.25, s * 0.31), Math.max(s * 0.25, s * 0.31), 0.4, 0.67, -0.24, 0.18, lea);
    B.box(Math.min(s * 0.245, s * 0.325), Math.max(s * 0.245, s * 0.325), 0.67, 0.71, -0.25, 0.21, dk);
  }
  B.box(-0.17, 0.17, 0.1, 0.13, 0.38, 0.52, CHROME); rod(B, [0, 0.33, 0.06], [0, 0.12, 0.4], 0.018, CHROME);
  return 0.53;
}
// mantellina: dal collo sulle spalle, poi giù sul grembo fino alle ginocchia (spazio del busto di makeHero, seduto)
let CAPEG = null;
function capeGeo() {
  if (CAPEG) return CAPEG;
  // profili per davanti, fianco, dietro: [raggio, quota] dal collo all'orlo
  const F = [[0.064, 0.5], [0.2, 0.42], [0.25, 0.2], [0.58, -0.04], [0.63, -0.3]], S = [[0.064, 0.5], [0.33, 0.42], [0.35, 0.2], [0.37, -0.1], [0.38, -0.2]], K = [[0.064, 0.5], [0.17, 0.43], [0.185, 0.2], [0.2, -0.04], [0.21, -0.1]];
  const NA = 40, NR = 13, pos = [], idx = [];
  const prof = (a, u) => {   // u 0..1 lungo il profilo
    const c = Math.cos(a), wf = Math.max(0, c) ** 1.4, wb = Math.max(0, -c) ** 1.4, ws = 1 - wf - wb, f = u * 4, i = Math.min(3, Math.floor(f)), t = f - i, tt = t * t * (3 - 2 * t);
    const P = (T) => [lerp(T[i][0], T[i + 1][0], i === 0 ? t : tt), lerp(T[i][1], T[i + 1][1], t)];
    const a1 = P(F), a2 = P(S), a3 = P(K); return [a1[0] * wf + a2[0] * ws + a3[0] * wb, a1[1] * wf + a2[1] * ws + a3[1] * wb];
  };
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const a = i / NA * 2 * PI, u = j / NR, [r, y] = prof(a, u), fold = 1 + 0.03 * Math.sin(a * 9) * u * u;
    pos.push(Math.sin(a) * r * fold, y, Math.cos(a) * r * fold);
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  return (CAPEG = g);
}

// ---------------------------------------------------------------- tele (manifesti, piastrelle, palo del barbiere)
function canvasTex(w, h, draw, own) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; own.push(t); return t;
}
function panel(room, tex, x, y, z, w, h, n, own) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex })); own.push(m.material);
  m.position.set(x, y, z); m.lookAt(x + n[0], y + n[1], z + n[2]); room.group.add(m); return m;
}
// manifesto con tre profili di teste pettinate in modi diversi e una scritta (niente marchi)
function poster(kind, R, own) {
  const bg = pick(R, kind === 'barbiere' ? ['#e9dfc8', '#1f2a2a', '#d8c9a8'] : kind === 'estetica' ? ['#f3e3e0', '#e4ece2', '#efe6f2'] : ['#f0ece4', '#1d1d20', '#e8d5cc', '#d9e2e4']);
  const dark = new THREE.Color(bg).getHSL({}).l < 0.4, fg = dark ? '#f2ede2' : '#25262a', ac = pick(R, ['#b8312a', '#c9a227', '#3f6b62', '#b56b5a', '#7a3cb0']);
  const words = kind === 'barbiere' ? pick(R, ['BARBA E CAPELLI', 'RASATURA A MANO', 'TAGLI CLASSICI']) : kind === 'estetica' ? pick(R, ['BENESSERE', 'CURA DEL VISO', 'BELLEZZA NATURALE']) : pick(R, ['TAGLIO · COLORE · PIEGA', 'NUOVO LOOK', 'COLORE E LUCE']);
  return canvasTex(320, 440, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, H - 28);
    if (kind === 'estetica') {   // foglie e un fiore
      g.fillStyle = ac; for (let i = 0; i < 7; i++) { g.save(); g.translate(W / 2, 200); g.rotate(i / 7 * 2 * PI); g.beginPath(); g.ellipse(0, -52, 22, 52, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = bg; g.beginPath(); g.arc(W / 2, 200, 22, 0, 7); g.fill();
    } else for (let i = 0; i < 3; i++) {   // profili: testa, collo, capelli
      const cx = 70 + i * 90, cy = 190, hs = ['crest', 'long', 'bob', 'side', 'beard', 'curl'][(i + Math.floor(R() * 6)) % 6];
      g.fillStyle = fg; g.beginPath(); g.ellipse(cx, cy, 30, 38, 0, 0, 7); g.fill(); g.fillRect(cx - 12, cy + 30, 24, 40);
      g.beginPath(); g.moveTo(cx + 26, cy - 4); g.lineTo(cx + 40, cy + 10); g.lineTo(cx + 27, cy + 14); g.fill();   // naso
      g.fillStyle = i === 1 ? ac : fg;
      if (hs === 'crest') { g.beginPath(); g.moveTo(cx - 20, cy - 30); g.lineTo(cx - 4, cy - 70); g.lineTo(cx + 12, cy - 34); g.fill(); }
      else if (hs === 'long') { g.beginPath(); g.ellipse(cx - 8, cy - 8, 38, 48, 0, PI * 0.9, PI * 2.1); g.lineTo(cx - 40, cy + 70); g.lineTo(cx - 14, cy + 70); g.fill(); }
      else if (hs === 'bob') { g.beginPath(); g.ellipse(cx - 4, cy - 10, 40, 42, 0, PI * 0.85, PI * 2.05); g.lineTo(cx - 44, cy + 26); g.fill(); }
      else if (hs === 'side') { g.beginPath(); g.ellipse(cx - 2, cy - 18, 34, 28, -0.2, PI, PI * 2.05); g.fill(); }
      else if (hs === 'beard') { g.beginPath(); g.ellipse(cx + 6, cy + 22, 28, 26, 0, 0, PI); g.fill(); g.beginPath(); g.ellipse(cx - 2, cy - 22, 32, 22, 0, PI, PI * 2); g.fill(); }
      else { for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(cx - 26 + (k % 5) * 13, cy - 30 - Math.floor(k / 5) * 12, 11, 0, 7); g.fill(); } }
    }
    g.fillStyle = fg; g.textAlign = 'center'; let fs = 34; g.font = `800 ${fs}px Georgia, serif`; while (g.measureText(words).width > W - 50 && fs > 14) g.font = `800 ${(fs -= 2)}px Georgia, serif`;
    g.fillText(words, W / 2, 340); g.fillStyle = ac; g.fillRect(W / 2 - 40, 362, 80, 5);
  }, own);
}
function tilesTex(col, own) {   // piastrelle bianche a mattoncino (barbiere)
  const t = canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = shade(col, 0.78); g.fillRect(0, 0, W, H);
    for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const x = k * 64 + (r % 2) * 32, y = r * 32; const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, shade(col, 1.04)); gr.addColorStop(1, shade(col, 0.95)); g.fillStyle = gr; g.fillRect(x + 2, y + 2, 60, 28); }
  }, own);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function poleTex(own) {   // il palo del barbiere: strisce rosse, bianche e blu a spirale
  const t = canvasTex(64, 256, (g, W, H) => {
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, W, H);
    for (let k = -4; k < 12; k++) for (const [o, c] of [[0, '#c62828'], [32, '#1f4fa3']]) { g.fillStyle = c; g.beginPath(); const y = k * 64 + o; g.moveTo(0, y); g.lineTo(W, y - 40); g.lineTo(W, y - 24); g.lineTo(0, y + 16); g.fill(); }
  }, own);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------------------------------------------------------------- persone: chi lavora e chi aspetta
// aspetto di chi ci lavora: divisa per tipo di negozio, capelli curati
function staffLook(R, kind, fem) {
  let L = randomLook(R);
  const hair = fem ? pick(R, ['lunghi', 'chignon', 'coda', 'caschetto', 'ricci']) : pick(R, kind === 'barbiere' ? ['riga', 'corti', 'rasati', 'cresta'] : ['spettinati', 'riga', 'cresta', 'corti', 'ricci']);
  L = withItem(L, 'hair', hair); L = withItem(L, 'hat', 'nessuno'); L = withItem(L, 'glasses', R() < 0.22 ? 'vista' : 'nessuno', Math.floor(R() * 4));
  L = withItem(L, 'beard', fem ? 'nessuna' : kind === 'barbiere' ? pick(R, ['piena', 'baffi', 'pizzetto', 'barbetta', 'piena']) : pick(R, ['nessuna', 'barbetta', 'pizzetto', 'nessuna']));
  const nat = HAIRC.filter((q) => !q.v); L = withColor(L, 'hairC', (fem && R() < 0.3 ? pick(R, HAIRC) : pick(R, nat)).id);
  if (kind === 'estetica') { L = withItem(L, 'top', 'camicia', 0); L = withItem(L, 'bottom', 'pantaloni', 5); L = withItem(L, 'shoes', 'ginnastica', 0); L = withColor(L, 'bottomC', '#efeee9'); }
  else if (kind === 'barbiere') { L = withItem(L, 'top', 'camicia', pick(R, [0, 1, 4])); L = withItem(L, 'bottom', pick(R, ['pantaloni', 'jeans']), pick(R, [1, 4, 0])); L = withItem(L, 'shoes', pick(R, ['eleganti', 'stivali']), 0); }
  else { L = withItem(L, 'top', pick(R, ['maglietta', 'camicia', 'polo']), 0); L = withColor(L, 'topC', '#34363d'); L = withItem(L, 'bottom', pick(R, ['jeans', 'pantaloni']), pick(R, [3, 4])); L = withColor(L, 'bottomC', '#2b2d34'); L = withItem(L, 'shoes', 'ginnastica', 7); }
  return L;
}
// attrezzi in mano: forbici, phon, rasoio, pennello del colore (mano destra, J.lf); pettine o ciotola (sinistra, J.rf)
function tools(J, mat) {
  const T = {}, met = mat('#cfd2d6'), blk = mat('#1d1e21');
  const g = (parent, y) => { const o = new THREE.Group(); o.position.set(0, y, 0); parent.add(o); o.visible = false; return o; };
  const box = (o, w, h, d, m, x, y, z, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; o.add(b); return b; };
  T.scissors = g(J.lf, -0.33); T.blade = [box(T.scissors, 0.012, 0.13, 0.006, met, 0, -0.07, 0.008), box(T.scissors, 0.012, 0.13, 0.006, met, 0, -0.07, -0.008)];
  box(T.scissors, 0.04, 0.03, 0.03, blk, 0, 0.01, 0);
  T.phon = g(J.lf, -0.32); { const c = mat('#2a2b2f'); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.2, 12), c); body.rotation.x = PI / 2; body.position.set(0, -0.06, 0.06); T.phon.add(body);
    const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.06, 10), blk); nz.rotation.x = PI / 2; nz.position.set(0, -0.06, 0.19); T.phon.add(nz); box(T.phon, 0.035, 0.1, 0.04, c, 0, 0.0, 0.0); }
  T.razor = g(J.lf, -0.33); box(T.razor, 0.014, 0.1, 0.02, met, 0, -0.05, 0.01); box(T.razor, 0.016, 0.06, 0.022, mat('#6b4a2e'), 0, 0.02, 0);
  T.brush = g(J.lf, -0.33); box(T.brush, 0.012, 0.16, 0.012, blk, 0, -0.06, 0); box(T.brush, 0.04, 0.03, 0.012, mat('#7a3326'), 0, -0.15, 0);
  T.comb = g(J.rf, -0.33); box(T.comb, 0.006, 0.15, 0.03, blk, 0, -0.06, 0.0);
  T.bowl = g(J.rf, -0.3); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.05, 14), mat('#2b2b2e')); b.position.set(0, -0.04, 0.05); T.bowl.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.005, 14), mat('#7a3326')); s.position.set(0, -0.016, 0.05); T.bowl.add(s); }
  return T;
}
// gesti (sopra la posa di makeHero, sui canali del braccio): idle niente, hold mani sullo schienale, comb pettinare, snip
// forbici, phon, shave rasoio, brush pennello del colore, facial mani sul viso, nails manicure (seduti), read rivista (seduti)
const TOOL = { snip: ['scissors', 'comb'], phon: ['phon', 'comb'], shave: ['razor'], brush: ['brush', 'bowl'], comb: ['comb'], nails: ['comb'], wait: ['scissors', 'comb'] };
function gesture(J, g, t, k) {
  if (!g || g === 'idle' || k <= 0) return;
  const S = Math.sin, set = (o, ax, v) => { o.rotation[ax] = lerp(o.rotation[ax], v, k); };
  if (g === 'hold') { set(J.la, 'x', -0.62); set(J.lf, 'x', -0.55); set(J.ra, 'x', -0.62); set(J.rf, 'x', -0.55); set(J.la, 'z', 0.05); set(J.ra, 'z', -0.05); return; }
  if (g === 'wait') { set(J.la, 'x', -0.3 + 0.05 * S(t * 0.8)); set(J.lf, 'x', -1.25); set(J.ra, 'x', -0.3); set(J.rf, 'x', -1.2); set(J.la, 'z', -0.12); set(J.ra, 'z', 0.12); set(J.head, 'x', 0.12); return; }   // aspetta, forbici e pettine in mano
  if (g === 'read') { set(J.la, 'x', -0.62); set(J.ra, 'x', -0.62); set(J.lf, 'x', -1.2); set(J.rf, 'x', -1.2); set(J.la, 'z', 0.1); set(J.ra, 'z', -0.1); set(J.head, 'x', 0.42 + 0.04 * S(t * 0.7)); return; }
  if (g === 'nails') { set(J.la, 'x', -0.85); set(J.lf, 'x', -0.6 + 0.12 * S(t * 7)); set(J.la, 'z', 0.12); set(J.ra, 'x', -0.8); set(J.rf, 'x', -0.7); set(J.ra, 'z', -0.12); set(J.head, 'x', 0.45); return; }
  set(J.hips, 'x', J.hips.rotation.x + 0.1); set(J.head, 'x', 0.3);
  if (g === 'comb') { set(J.la, 'x', -1.25 + 0.1 * S(t * 2.4)); set(J.lf, 'x', -0.5); set(J.la, 'z', -0.12); set(J.ra, 'x', -1.2); set(J.rf, 'x', -0.55 + 0.25 * S(t * 3)); set(J.ra, 'z', 0.08 * S(t * 1.5)); }
  else if (g === 'snip') { set(J.la, 'x', -1.38 + 0.07 * S(t * 3.1)); set(J.lf, 'x', -0.4); set(J.la, 'z', -0.05 + 0.08 * S(t * 0.9)); set(J.ra, 'x', -1.3); set(J.rf, 'x', -0.5); set(J.ra, 'z', -0.12); J.la.rotation.y = 0.25 * S(t * 1.1) * k; }
  else if (g === 'phon') { set(J.la, 'x', -1.85 + 0.12 * S(t * 4.5)); set(J.lf, 'x', -0.3); set(J.la, 'z', -0.25); set(J.ra, 'x', -1.25); set(J.rf, 'x', -0.55 + 0.25 * S(t * 3.3)); J.la.rotation.y = 0.4 * S(t * 2.1) * k; }
  else if (g === 'shave') { set(J.hips, 'x', J.hips.rotation.x + 0.12); set(J.la, 'x', -1.25); set(J.lf, 'x', -0.5 + 0.2 * S(t * 2.2)); set(J.la, 'z', 0.12); set(J.ra, 'x', -1.3); set(J.rf, 'x', -0.5); set(J.ra, 'z', -0.15); set(J.head, 'x', 0.42); }
  else if (g === 'brush') { set(J.la, 'x', -1.45 + 0.12 * S(t * 2.6)); set(J.lf, 'x', -0.4); J.la.rotation.y = 0.3 * S(t * 1.3) * k; set(J.ra, 'x', -0.55); set(J.rf, 'x', -1.1); }
  else if (g === 'facial') { set(J.la, 'x', -1.3 + 0.06 * S(t * 3)); set(J.lf, 'x', -0.55 + 0.08 * S(t * 3 + 1)); set(J.ra, 'x', -1.3 + 0.06 * S(t * 3 + 2)); set(J.rf, 'x', -0.55); set(J.la, 'z', 0.15); set(J.ra, 'z', -0.15); set(J.head, 'x', 0.4); }
}
// chi ci lavora: commesso con salute e stato (IN.npc), che però cammina (lungo il corridoio), si mette dietro una poltrona e lavora
class Worker extends Person {
  constructor(o) {
    let T = null; const ex = o.extra;
    super(Object.assign({}, o, { extra: [].concat(ex || [], (J, mat) => { T = tools(J, mat); }) }));
    this.T = T; this.home = { x: o.x, z: o.z, a: o.a ?? 0 }; this.aisle = o.aisle ?? o.x; this.path = []; this.dest = null; this.face = this.a0;
    this.g = 'idle'; this.gk = 0; this.gt = 0; this.loop = o.loop || null; this.seatP = o.sit || null; this.sy = o.sy || 0; this.st = 0; this.out = o.out || null;
    this.sway = null; this.talkT = 0; this.ox = 0; this.R2 = rng(o.x * 13 + ':' + o.z);
  }
  get busy() { return this.path.length > 0; }
  // va al punto (x, z) passando per il corridoio (x = aisle), poi si gira verso a e fa il gesto g
  // (out: il passaggio per uscire da dove sta di solito, per esempio da dietro il bancone)
  go(x, z, a, g = 'idle', sway = null) {
    const P = [], ax = this.aisle, H = this.home, O = this.out, toHome = Math.hypot(x - H.x, z - H.z) < 0.05;
    if (!toHome && Math.hypot(x - this.x, z - this.z) < 1.3 && Math.hypot(this.x - H.x, this.z - H.z) > 0.3) { this.path = [[x, z]]; this.dest = { x, z, a, g, sway }; this.g = 'idle'; this.sway = null; return; }   // due passi: dritto
    let cz = this.z;
    if (O && Math.hypot(this.x - H.x, this.z - H.z) < 0.3) { P.push(O); cz = O[1]; }
    if (Math.abs((O && P.length ? O[0] : this.x) - ax) > 0.12) P.push([ax, cz]);
    const tz = toHome && O ? O[1] : z; if (Math.abs(tz - cz) > 0.05) P.push([ax, tz]);
    if (toHome && O) P.push(O);
    P.push([x, z]); this.path = P; this.dest = { x, z, a, g, sway }; this.g = 'idle'; this.sway = null;
  }
  home0() { this.go(this.home.x, this.home.z, this.home.a, 'idle'); }
  setG(g) { if (g !== this.g) { this.g = g; this.gk = 0; } }
  update(dt, hero, talk) {
    const w = this.w; let sp = 0; this.gt += dt; this.st += dt; this.talkT -= dt;
    if (this.path.length) {
      const [tx, tz] = this.path[0], dx = tx - this.x, dz = tz - this.z, L = Math.hypot(dx, dz);
      if (L < 0.03) { this.path.shift(); if (!this.path.length) { this.face = this.dest.a; this.g = this.dest.g; this.gk = 0; this.sway = this.dest.sway; this.bx = this.x; this.bz = this.z; this.talkT = 1.2; } }
      else { const v = Math.min(L / Math.max(dt, 1e-3), 1.45); sp = v; this.x += dx / L * v * dt; this.z += dz / L * v * dt; this.face = Math.atan2(dx, dz); }
    } else if (this.loop) this.loop(this, dt);
    if (!this.path.length && this.sway) {   // al lavoro gira un poco attorno al cliente
      const s = this.sway, o = Math.sin(this.st * s.f) * s.r, nx = s.bx + s.sx * o, nz = s.bz + s.sz * o;
      sp = Math.hypot(nx - this.x, nz - this.z) / Math.max(dt, 1e-3); this.x = nx; this.z = nz;
    }
    if (!this.path.length && this.g === 'idle' && hero && !this.seatP) {   // fermo: si gira verso chi si avvicina
      const dx = hero.x - this.x, dz = hero.z - this.z, a0 = this.dest ? this.dest.a : this.home.a;
      this.face = Math.hypot(dx, dz) < 5 ? a0 + clamp(wrapA(Math.atan2(dx, dz) - a0), -1.1, 1.1) : a0;
    }
    w.speed += (sp - w.speed) * Math.min(1, dt * 10); w.ph += w.speed * dt * 3.3;
    this.yaw += wrapA(this.face - this.yaw) * Math.min(1, dt * (this.path.length ? 8 : 4));
    this.G.position.set(this.x, this.seatP ? this.sy : 0, this.z); this.G.rotation.y = this.yaw;
    w.ride = this.seatP; w.talk = (!!talk || this.talkT > 0) && this.g === 'idle' && !this.seatP;
    this.HM.pose(w, dt);
    this.gk = Math.min(1, this.gk + dt * 3); const J = this.HM.J; J.la.rotation.y = 0;
    const gk = this.gk * (this.path.length ? 0 : 1); gesture(J, this.g, this.gt, gk);
    if (this.fig) { w.mU = this.g === 'idle' ? 0 : gk; w.mg = this.g === 'idle' ? 0 : 0.75; w.rest = !!this.seatP; w.gaze = 0; }
    const on = this.path.length ? [] : TOOL[this.g] || []; for (const k in this.T) this.T[k].visible = on.includes(k);
    if (this.T.scissors.visible) { const o = this.g === 'snip' ? 0.18 + 0.16 * Math.sin(this.gt * 15) : 0.04; this.T.blade[0].rotation.z = o; this.T.blade[1].rotation.z = -o; }
  }
}
// chi è seduto (in poltrona con la mantellina, sul divanetto a leggere, sotto il casco, alla manicure): non si alza
class Sitter extends Person {
  constructor(o) {
    let rig = null; const ex = o.extra;
    super(Object.assign({}, o, { extra: (J, mat, C) => { if (ex) ex(J, mat, C); rig = { J, mat }; } }));
    this.sy = o.sy; this.rp = o.rp; this.g = o.g || 'idle'; this.t = (o.x * 3.1 + o.z) % 7; this.cape = null;
    const J = rig.J;
    if (o.cape) { const m = new THREE.Mesh(capeGeo().clone(), rig.mat(o.cape)); m.material.side = THREE.DoubleSide; J.chest.add(m); this.cape = m; J.la.visible = J.ra.visible = false; }
    if (this.g === 'read') {   // rivista aperta in mano
      const mg = new THREE.Group(); mg.position.set(0, 0.16, 0.36); mg.rotation.x = -0.75; J.chest.add(mg);
      const pg = rig.mat(pick(rng(o.x + ':' + o.z), ['#e8e4da', '#f2efe8'])), cv = rig.mat(pick(rng(o.z + ':' + o.x), ['#c0392b', '#2f6db5', '#e0b52c', '#3d8a5a', '#8e44ad']));
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.27, 0.006), pg); p.position.set(s * 0.1, 0, 0); p.rotation.y = -s * 0.22; mg.add(p); }
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.004), cv); c.position.set(0, 0, -0.012); mg.add(c);
    }
  }
  update(dt, hero) {
    this.t += dt; const w = this.w; w.ride = this.rp; w.talk = false;
    this.HM.pose(w, dt); this.G.position.set(this.x, this.sy, this.z); this.G.rotation.y = this.yaw;
    const J = this.HM.J; J.la.rotation.y = 0; gesture(J, this.g, this.t, 1);
    J.head.rotation.y = 0.18 * Math.sin(this.t * 0.31) + 0.08 * Math.sin(this.t * 0.83);
    if (this.fig) { w.rest = true; w.read = this.g === 'read'; if (this.cape || this.g === 'idle') { w.lap = true; w.desk = 0.56; } }
    if (this.cape) { J.head.rotation.x = 0.06 + 0.05 * Math.sin(this.t * 0.4); J.head.rotation.y *= 0.4; }
  }
}
// clienti: un aspetto a caso, ma senza cappello (dentro, dal parrucchiere)
const clientLook = (R, hair) => { let L = withItem(randomLook(R), 'hat', 'nessuno'); if (hair) L = withItem(L, 'hair', hair); return L; };
// posa da seduto per pose() di makeHero (ride): anca, busto, braccia, cosce, ginocchia; e la quota del corpo per una seduta alta h
const SITP = (lean = 0.06, knee = 1.35) => ({ seat: 0.5, lean, arm: 0.42, el: 1.0, thigh: 1.42, knee });
const ROOT = (h) => h - 0.41;

// ---------------------------------------------------------------- arredi
function consoleStation(B, o) {   // mensola sotto lo specchio (coordinate: muro a z = 0, la stanza verso +z, centro in x = 0)
  const w = o.w, c = o.con, top = o.top;
  B.box(-w / 2, w / 2, 0.08, 0.76, 0, 0.4, c, '-y'); B.box(-w / 2 + 0.02, w / 2 - 0.02, 0, 0.08, 0.02, 0.36, shade(c, 0.55), '-y');
  B.box(-w / 2 - 0.01, w / 2 + 0.01, 0.76, 0.8, 0, 0.42, top, '-y');
  for (const x of [-w / 4, w / 4]) { B.box(x - w / 4 + 0.03, x + w / 4 - 0.03, 0.5, 0.505, 0.4, 0.405, shade(c, 0.8)); B.box(x - 0.06, x + 0.06, 0.6, 0.62, 0.4, 0.425, CHROME); }   // cassetti e maniglie
}
function trolley(B, R) {   // carrello a tre ripiani con phon, spazzole, flaconi
  for (const [x, z] of [[-0.18, -0.14], [0.18, -0.14], [0.18, 0.14], [-0.18, 0.14]]) { rod(B, [x, 0.05, z], [x, 0.86, z], 0.012, CHROME); B.cyl(x, 0.03, z, 0.03, 0.04, '#222', true, 8); }
  for (const y of [0.18, 0.5, 0.84]) B.box(-0.21, 0.21, y, y + 0.025, -0.17, 0.17, '#2b2b2e');
  B.cyl(-0.06, 0.92, -0.02, 0.045, 0.16, '#2a2b2f', true, 10); B.box(-0.08, -0.04, 0.865, 0.92, 0.02, 0.06, '#2a2b2f');   // phon coricato
  rod(B, [0.06, 0.885, 0.06], [0.2, 0.885, 0.06], 0.018, '#5a3a24'); for (let i = 0; i < 6; i++) rod(B, [0.07 + i * 0.022, 0.885, 0.06], [0.07 + i * 0.022, 0.92, 0.06], 0.004, '#202020', 4);   // spazzola
  for (let i = 0; i < 4; i++) { const h = 0.1 + R() * 0.08; B.cyl(-0.15 + i * 0.1, 0.525 + h / 2, -0.06, 0.028, h, pick(R, ['#e9e2d0', '#d6457a', '#2f6db5', '#3c8a5a', '#e0b52c', '#efefef']), false, 8); }
  B.box(-0.17, 0.17, 0.205, 0.26, -0.12, 0.12, pick(R, ['#f1ece2', '#d9d2c4']));   // asciugamani
}
function washUnit(B, o) {   // lavatesta: chi siede guarda +z, il lavabo dietro (z < 0) contro il muro
  const lea = o.lea, cer = o.cer;
  B.box(-0.33, 0.33, 0, 0.8, -0.78, -0.36, o.con, '-y');
  B.box(-0.31, 0.31, 0.8, 0.95, -0.76, -0.22, cer); B.box(-0.24, 0.24, 0.951, 0.952, -0.68, -0.34, shade(cer, 0.55), '-y');
  B.box(-0.09, 0.09, 0.86, 0.95, -0.24, -0.2, shade(cer, 0.85));   // poggia collo
  rod(B, [0, 0.95, -0.72], [0, 1.1, -0.72], 0.016, CHROME); rod(B, [0, 1.1, -0.72], [0, 1.1, -0.6], 0.013, CHROME); rod(B, [0.1, 0.95, -0.72], [0.1, 1.02, -0.72], 0.01, CHROME);
  B.box(-0.24, 0.24, 0, 0.4, -0.2, 0.32, shade(lea, 0.55), '-y'); B.box(-0.26, 0.26, 0.4, 0.52, -0.18, 0.36, lea);
  slab(B, 0, 0.74, -0.3, 0.5, 0.5, 0.1, -0.95, lea);   // schienale reclinato verso il lavabo
  B.box(-0.24, 0.24, 0.36, 0.47, 0.36, 0.78, lea); B.box(-0.2, 0.2, 0, 0.36, 0.6, 0.66, shade(lea, 0.55));   // poggiagambe
  for (const s of [-1, 1]) B.box(Math.min(s * 0.26, s * 0.33), Math.max(s * 0.26, s * 0.33), 0.4, 0.64, -0.18, 0.3, shade(lea, 0.85));
}
function hoodDryer(B, o) {   // casco asciugacapelli sul suo piede, con la sedia sotto (chi siede guarda +z)
  B.cyl(0, 0.02, -0.32, 0.22, 0.04, '#2a2a2c', false, 16); rod(B, [0, 0.04, -0.32], [0, 1.28, -0.32], 0.022, CHROME);
  rod(B, [0, 1.28, -0.32], [0, 1.4, -0.12], 0.018, CHROME);
  const g = new THREE.SphereGeometry(0.27, 18, 10, 0, 2 * PI, 0, PI * 0.56); g.scale(1, 0.85, 1); g.rotateX(-0.42); g.translate(0, 1.42, -0.02); addG(B, g, o.hood);
  const gi = new THREE.SphereGeometry(0.255, 18, 10, 0, 2 * PI, 0, PI * 0.55); gi.scale(1, 0.83, 1); gi.rotateX(-0.42); gi.translate(0, 1.415, -0.02); gi.scale(-1, 1, 1); addG(B, gi, shade(o.hood, 0.4));   // dentro (girata: le facce guardano dentro)
  B.box(-0.06, 0.06, 1.5, 1.6, -0.12, -0.04, '#2a2a2c');   // manopole
  // sedia
  B.box(-0.24, 0.24, 0.4, 0.48, -0.22, 0.24, o.lea); slab(B, 0, 0.74, -0.25, 0.46, 0.52, 0.07, -0.08, o.lea);
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]]) B.box(x - 0.02, x + 0.02, 0, 0.4, z - 0.02, z + 0.02, CHROME);
  return 0.48;
}
function sofa(B, o) {   // divanetto lungo x, guarda +z
  const c = o.c, L = o.L / 2, dk = shade(c, 0.78);
  B.box(-L, L, 0.08, 0.42, -0.4, 0.38, dk, '-y'); for (const x of [-L + 0.02, L - 0.02]) B.box(x - 0.02, x + 0.02, 0, 0.08, -0.36, 0.34, '#1c1c1c');
  const n = Math.max(2, Math.round(o.L / 0.6)); for (let i = 0; i < n; i++) { const x0 = -L + 0.14 + i * (2 * L - 0.28) / n, x1 = x0 + (2 * L - 0.28) / n - 0.015; B.box(x0, x1, 0.42, 0.5, -0.3, 0.38, c); slab(B, (x0 + x1) / 2, 0.74, -0.33, x1 - x0, 0.42, 0.13, -0.12, c); }
  for (const s of [-1, 1]) B.box(Math.min(s * L, s * (L - 0.14)), Math.max(s * L, s * (L - 0.14)), 0.08, 0.66, -0.4, 0.38, dk);
  B.box(-L, L, 0.42, 0.98, -0.42, -0.36, dk);
}
function shelfWall(B, R, o) {   // mensole a muro coi prodotti (muro a z = 0, verso +z): flaconi, vasetti, spazzole
  const w = o.w / 2, col = o.cols;
  for (const y of o.ys) {
    B.box(-w, w, y - 0.025, y, 0, o.dep, o.board, '');
    for (let x = -w + 0.06; x < w - 0.06;) {
      const k = R(), cw = k < 0.3 ? 0.035 : 0.028 + R() * 0.02, h = k < 0.3 ? 0.07 : 0.12 + R() * 0.12, c = pick(R, col);
      if (k < 0.3) B.cyl(x + cw, y + h / 2, o.dep * 0.5, cw * 1.4, h, c, false, 10); else { B.cyl(x + cw, y + h / 2, o.dep * 0.5, cw, h, c, false, 8); B.cyl(x + cw, y + h + 0.015, o.dep * 0.5, cw * 0.45, 0.03, R() < 0.5 ? '#1c1c1c' : '#e8e8e8', false, 6); }
      x += cw * 2 + 0.02 + R() * 0.03;
    }
  }
}
function desk(B, o) {   // bancone della cassa lungo x (davanti verso +z): pannello, piano alto, cassa, terminale delle carte, vaso
  const L = o.L / 2, c = o.c, acc = o.acc;
  B.box(-L, L, 0, 1.0, -0.15, 0.15, c, '-y'); B.box(-L + 0.03, L - 0.03, 0.15, 0.85, 0.15, 0.17, acc); B.box(-L - 0.02, L + 0.02, 1.0, 1.04, -0.17, 0.19, o.top, '-y');
  B.box(-L, L, 0.72, 0.76, -0.55, -0.15, o.top, '-y'); B.box(-L, -L + 0.04, 0, 0.72, -0.55, -0.15, c, '-y'); B.box(L - 0.04, L, 0, 0.72, -0.55, -0.15, c, '-y');
  B.box(-0.18, 0.12, 0.76, 0.86, -0.45, -0.22, '#2a2a2e', '-y'); slab(B, -0.03, 0.95, -0.4, 0.28, 0.2, 0.02, -0.35, '#16181c');   // cassa e schermo
  B.box(0.25, 0.33, 1.04, 1.06, -0.05, 0.08, '#202124'); B.box(0.26, 0.32, 1.06, 1.065, -0.03, 0.06, '#3a5a7a');                   // pagamenti
  B.cyl(-L + 0.2, 1.12, 0.0, 0.05, 0.16, acc, false, 10); for (let i = 0; i < 5; i++) rod(B, [-L + 0.2, 1.18, 0], [-L + 0.2 + Math.sin(i * 1.3) * 0.08, 1.34 + (i % 2) * 0.04, Math.cos(i * 1.3) * 0.08], 0.008, '#3c7d3c', 4);
}

// ---------------------------------------------------------------- il negozio
let CUR = null;   // il negozio in cui si è (uno alla volta): il menu ci parla
const SAVED = new Set();
export function buildCura(def, R) {
  const kind = salonKind(def), barber = kind === 'barbiere', beauty = kind === 'estetica', s = R() < 0.5 ? 1 : -1;   // s: lato delle postazioni
  const w = Math.round(span(R, barber ? 7.2 : 8.4, barber ? 8.6 : 10.4) * 4) / 4, d = Math.round(span(R, barber ? 7.6 : 8.4, barber ? 9.2 : 10.4) * 4) / 4, h = Math.round(span(R, 3.2, 3.6) * 20) / 20, hw = w / 2;
  const room = new Room({ w, d, h, door: def.w || 1.3 }), { B } = room, X = (v) => v * s, own = room.own;
  const bx = (x0, x1, ...r) => B.box(Math.min(x0, x1), Math.max(x0, x1), ...r);
  const P = barber ? pick(R, [
    { wall: '#21392f', tile: '#f2f0ea', floor: ['tiles', '#efede6', '#1c1c1e'], lea: '#6b1f1f', wood: '#5a3a22', con: '#5a3a22', top: '#3a2616', cape: '#1d1d20' },
    { wall: '#283042', tile: '#ece8df', floor: ['tiles', '#e8e4da', '#2a2a2c'], lea: '#1d1d20', wood: '#6b4a2e', con: '#6b4a2e', top: '#2a1c12', cape: '#f0eee8' },
    { wall: '#5a2124', tile: '#f0ede4', floor: ['planks', '#5a3b24', '#4e321e'], lea: '#2b2b2e', wood: '#3e2716', con: '#3e2716', top: '#24170e', cape: '#1f2a44' },
  ]) : beauty ? pick(R, [
    { wall: '#f7efec', band: '#e8c9c2', floor: ['terrazzo', '#eee8e2', '#eee8e2'], lea: '#e9d3cc', acc: '#d98fa0', con: '#ffffff', top: '#e8dcd6', cape: '#f3eeee' },
    { wall: '#f2f4ef', band: '#bccbb8', floor: ['planks', '#d9c7ad', '#cdb99c'], lea: '#f1efe8', acc: '#8fae8a', con: '#ffffff', top: '#dfe6dc', cape: '#e9efe7' },
    { wall: '#f5f0f6', band: '#d3c2dc', floor: ['tiles', '#f2eef2', '#e6e0e8'], lea: '#ece4ef', acc: '#a88cc0', con: '#ffffff', top: '#e6dcec', cape: '#f1ecf3' },
  ]) : pick(R, [
    { wall: '#f1ede6', band: '#2d2d30', floor: ['planks', '#b08a60', '#a27c52'], lea: '#1c1c1f', con: '#f4f2ee', top: '#2a2a2d', acc: '#c9a227', cape: '#1d1d20' },
    { wall: '#efe8e2', band: '#b56b5a', floor: ['terrazzo', '#d8d2c8', '#d8d2c8'], lea: '#6b2430', con: '#e9e2d8', top: '#8c6a4a', acc: '#d9a38a', cape: '#2b2b2e' },
    { wall: '#e6ece9', band: '#3f6b62', floor: ['tiles', '#dcdcd6', '#cfcfc8'], lea: '#25413c', con: '#ffffff', top: '#cfd6d2', acc: '#7fb3a6', cape: '#e8e6e0' },
    { wall: '#f3efe9', band: '#4a4f57', floor: ['planks', '#7a5638', '#6e4c30'], lea: '#3a3d42', con: '#2b2b2e', top: '#c8b89a', acc: '#e0c48a', cape: '#1f2a44' },
  ]);
  room.floor(P.floor[0], P.floor[1], P.floor[2], R, barber ? 0.4 : 0.6);
  const wy1 = Math.min(2.5, h - 0.6); room.window(-hw + 0.55, -room.dw - 0.55, 0.45, wy1); room.window(room.dw + 0.55, hw - 0.55, 0.45, wy1);
  if (barber) room.walls(P.wall, P.tile, 1.35, { rail: shade(P.wood, 0.9), skirt: '#1c1c1e' }); else room.walls(P.wall, beauty ? P.band : P.wall, beauty ? 0.95 : 0.12, { rail: P.band });
  room.ceiling(beauty ? '#fbf9f7' : '#f3f1ec'); room.outside(R);
  if (barber) {   // piastrelle bianche fino alla fascia (fianchi e fondo; il muro d'ingresso ha porta e vetrine)
    const tex = tilesTex(P.tile, own);
    const quad = (len, n, x, z) => { const t = tex.clone(); t.repeat.set(len / 1.0, 1.35 / 0.5); t.needsUpdate = true; own.push(t); const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.32), new THREE.MeshLambertMaterial({ map: t })); own.push(m.material); m.position.set(x, 0.09 + 0.66 - 0.01, z); m.lookAt(x + n[0], 0.74, z + n[2]); room.group.add(m); };
    quad(d, [1, 0, 0], -hw + 0.004, d / 2); quad(d, [-1, 0, 0], hw - 0.004, d / 2); quad(w, [0, 0, -1], 0, d - 0.004);
  }
  // ---- postazioni lungo il muro s: mensola, specchio (uno solo, vero, per tutte: tra uno e l'altro un pezzo di muro), luci
  const n = beauty ? (d >= 8.8 ? 2 : 1) : barber ? clamp(Math.floor((d - 3.4) / 1.7) + 1, 2, 3) : clamp(Math.floor((d - 3.6) / 1.62) + 1, 3, 4);
  const sp = barber ? 1.7 : 1.62, z0 = beauty ? 2.3 : 1.9 + (d - 3.6 - (n - 1) * sp) * 0.25, Z = [...Array(n)].map((_, i) => z0 + i * sp);
  const my0 = barber ? 0.98 : 0.95, my1 = Math.min(barber ? 2.05 : 2.15, h - 0.5), mw = barber ? 0.9 : 1.0;
  const mir = new Mirror(Z[n - 1] - Z[0] + mw + 0.02, my1 - my0, { lamps: room.lamps, scale: 0.5, tint: '#eef3f2' }); own.push(mir);
  mir.mesh.position.set(X(hw - 0.012), (my0 + my1) / 2, (Z[0] + Z[n - 1]) / 2); mir.mesh.rotation.y = -s * PI / 2; room.group.add(mir.mesh);
  const FR = barber ? P.wood : pick(R, ['#1c1c1e', '#c9a227', '#e8e6e0', '#8a8d91']), wallC = barber ? P.wall : P.wall;
  for (let i = 0; i < n; i++) {
    const z = Z[i];
    stamp(B, (L) => consoleStation(L, { w: barber ? 1.0 : 1.1, con: P.con, top: P.top }), X(hw), z, -s * PI / 2);
    room.solid(Math.min(X(hw), X(hw - 0.43)), z - 0.56, Math.max(X(hw), X(hw - 0.43)), z + 0.56, 0.8);
    // cornice dello specchio e muro tra uno specchio e l'altro (copre il vetro unico)
    const fx0 = X(hw - 0.004), fx1 = X(hw - 0.035);
    bx(fx0, fx1, my0 - 0.04, my0, z - mw / 2 - 0.04, z + mw / 2 + 0.04, FR); bx(fx0, fx1, my1, my1 + 0.04, z - mw / 2 - 0.04, z + mw / 2 + 0.04, FR);
    bx(fx0, fx1, my0, my1, z - mw / 2 - 0.04, z - mw / 2, FR); bx(fx0, fx1, my0, my1, z + mw / 2, z + mw / 2 + 0.04, FR);
    if (i + 1 < n) bx(X(hw - 0.002), X(hw - 0.018), my0 - 0.04, my1 + 0.04, z + mw / 2 + 0.04, Z[i + 1] - mw / 2 - 0.04, wallC);
    // luci dello specchio: una barra accesa sopra (barbiere: due applique)
    if (barber) for (const dz of [-mw / 2 - 0.16, mw / 2 + 0.16]) { bx(X(hw), X(hw - 0.1), my1 - 0.35, my1 - 0.3, z + dz - 0.03, z + dz + 0.03, '#b8962e'); room.L.cyl(X(hw - 0.12), my1 - 0.22, z + dz, 0.06, 0.14, '#fff1d0', false, 10); }
    else { bx(X(hw), X(hw - 0.08), my1 + 0.07, my1 + 0.13, z - mw / 2, z + mw / 2, FR); room.L.box(Math.min(X(hw - 0.08), X(hw - 0.081)), Math.max(X(hw - 0.08), X(hw - 0.081)), my1 + 0.075, my1 + 0.125, z - mw / 2 + 0.03, z + mw / 2 - 0.03, '#fff6e6'); }
    // sulla mensola: phon, spazzola, flaconi, una ciotola
    const cx = X(hw - 0.2);
    B.cyl(cx, 0.86, z - 0.3, 0.035, 0.12, pick(R, ['#d6457a', '#2f6db5', '#e9e2d0', '#1c1c1c']), false, 8); B.cyl(cx, 0.86, z - 0.38, 0.03, 0.12, pick(R, ['#3c8a5a', '#efefef', '#e0b52c']), false, 8);
    B.cyl(cx, 0.82, z + 0.28, 0.055, 0.04, '#e8e4da', false, 12);
    if (barber) { rod(B, [cx, 0.81, z + 0.05], [cx, 0.81, z + 0.2], 0.012, '#d8d4c8'); B.cyl(cx, 0.86, z - 0.12, 0.05, 0.1, '#e8e6e0', false, 12); B.cyl(cx, 0.9, z - 0.12, 0.035, 0.03, '#f8f8f6', false, 10); }   // rasoio e tazza della schiuma
    else B.box(Math.min(cx - 0.05, cx + 0.05), Math.max(cx - 0.05, cx + 0.05), 0.8, 0.84, z + 0.02, z + 0.2, '#2a2b2f');
  }
  // ---- chi c'è: postazione libera (la tua, la più vicina alla porta), cliente in poltrona, chi lavora
  const aWall = s * PI / 2, aAisle = aWall + PI, pvx = X(hw - (barber ? 1.08 : 1.02)), aisle = X(hw - 2.3);
  const free = 0, busyI = n >= 2 && R() < (beauty ? 0.4 : 0.8) ? 1 + Math.floor(R() * (n - 1)) : -1;
  const chairTop = barber ? 0.6 : 0.53, cfg = { lea: P.lea, barber, base: barber ? pick(R, ['#ebe8e0', '#1c1c1e', '#ebe8e0']) : null };
  for (let i = 0; i < n; i++) if (i !== free) { stamp(B, (L) => styleChair(L, cfg), pvx, Z[i], aWall); room.round(pvx, Z[i], 0.36); }
  // la tua poltrona: pezzo a sé, che gira (aspetta girata verso la sala)
  const cg = new Geo(); styleChair(cg, cfg); const cmat = new THREE.MeshLambertMaterial({ vertexColors: true }); own.push(cmat);
  const chairM = cg.mesh(cmat); chairM.position.set(pvx, 0, Z[free]); chairM.rotation.y = aAisle; room.group.add(chairM); room.round(pvx, Z[free], 0.36);
  const fem = (k) => R() < k;
  const staff = [], npc = room.npc, R2 = rng(def.id + ':gente');
  const mkWorker = (o) => { const fm = fem(beauty ? 0.85 : barber ? 0.12 : 0.6), L = staffLook(R2, kind, fm); const p = new Worker(Object.assign({ kind: beauty ? 'estetista' : barber ? 'barbiere' : 'parrucchiere', staff: true, colors: { look: L }, sex: fm ? 'f' : 'm', aisle, R: R2, turn: 1.1, extra: barber ? apron(pick(R2, ['#1c1d20', '#3a2a1e', '#2a3346'])) : null }, o)); staff.push(p); npc.push(p); return p; };
  if (busyI >= 0) {   // un cliente in poltrona, con la mantellina, e chi gli taglia i capelli (o la barba)
    const z = Z[busyI], cl = new Sitter({ x: pvx - Math.sin(aWall) * 0.06, z, a: aWall, sy: ROOT(chairTop), rp: SITP(), colors: { look: clientLook(R2) }, cape: P.cape, R: R2 });
    npc.push(cl);
    const bxp = pvx - Math.sin(aWall) * 0.62, ws = mkWorker({ x: bxp, z, a: aWall });
    ws.g = barber && R2() < 0.6 ? 'shave' : 'snip'; ws.sway = { bx: bxp, bz: z, sx: 0, sz: 1, r: 0.2, f: 0.33 }; ws.dest = { x: bxp, z, a: aWall, g: ws.g, sway: ws.sway }; ws.home = { x: bxp, z, a: aWall };
    const seq = barber ? ['shave', 'comb', 'snip', 'shave'] : ['snip', 'comb', 'snip', 'phon', 'snip', 'comb'];
    ws.loop = (p, dt) => { if ((p.lt = (p.lt ?? 3) - dt) <= 0) { p.li = ((p.li || 0) + 1) % seq.length; p.setG(seq[p.li]); p.lt = seq[p.li] === 'phon' ? 4 : 2.5 + p.R2() * 3; } };
  }
  // ---- la cassa vicino alla porta, dall'altra parte; dietro, scaffale dei prodotti; sopra, il nome
  const dz0 = 0.85, dL = beauty ? 1.5 : barber ? 1.1 : 1.6, dxp = X(-hw + 1.15), dzc = dz0 + dL / 2;
  stamp(B, (L) => desk(L, { L: dL, c: beauty ? '#ffffff' : barber ? P.wood : P.con, acc: barber ? shade(P.wood, 0.75) : beauty ? P.acc : P.band, top: barber ? P.top : P.top }), dxp, dzc, aWall);
  room.solid(Math.min(X(-hw + 0.6), X(-hw + 1.34)), dz0 - 0.02, Math.max(X(-hw + 0.6), X(-hw + 1.34)), dz0 + dL + 0.02, 1.05);
  stamp(B, (L) => shelfWall(L, R, { w: dL + 0.6, ys: [1.15, 1.5, 1.85], dep: 0.26, board: barber ? P.wood : beauty ? '#ffffff' : P.top, cols: beauty ? ['#f3d9de', '#ffffff', '#e8c9c2', '#d98fa0', '#c9b8d8', '#f0e6c8'] : barber ? ['#1c1c1c', '#7a4a2a', '#c9a227', '#2f4f3a', '#e8e4da', '#8a2a2a'] : ['#e9e2d0', '#d6457a', '#2f6db5', '#3c8a5a', '#e0b52c', '#1c1c1c', '#efefef', '#8e44ad'] }), X(-hw), dzc, aWall);
  board(room, def.n || SALONN[kind], X(-hw + 0.02), Math.min(2.55, h - 0.45), dzc, Math.min(2.4, dL + 0.9), 0.4, [s, 0, 0], barber ? { bg: '#1c1c1e', fg: '#e9d9a6', frame: '#b8962e' } : beauty ? { bg: '#ffffff', fg: shade(P.acc, 0.7), frame: P.acc, font: 'Georgia, serif', weight: 600 } : { bg: P.band, fg: '#f6f2ea', font: 'Georgia, serif', weight: 700 });
  const home = mkWorker({ x: X(-hw + 0.42), z: dzc, a: aWall, out: [X(-hw + 0.42), dz0 + dL + 0.38] });
  // ---- il resto della sala, dall'altra parte: attesa, caschi, manicure, lettino; in fondo i lavatesta
  let zB = dz0 + dL + 0.5;
  if (barber) {   // panca di legno con il cuscino di pelle, l'attaccapanni, il palo a strisce, una radio d'altri tempi
    const L = Math.min(2.2, d - zB - 1.6);
    stamp(B, (G) => { G.box(-L / 2, L / 2, 0.38, 0.46, -0.22, 0.22, P.wood); G.box(-L / 2 + 0.03, L / 2 - 0.03, 0.46, 0.52, -0.2, 0.2, P.lea); G.box(-L / 2, L / 2, 0.52, 0.95, -0.24, -0.18, P.wood); for (const x of [-L / 2 + 0.08, L / 2 - 0.08]) G.box(x - 0.04, x + 0.04, 0, 0.38, -0.18, 0.18, shade(P.wood, 0.7), '-y'); }, X(-hw + 0.3), zB + L / 2, aWall);
    room.solid(Math.min(X(-hw), X(-hw + 0.55)), zB, Math.max(X(-hw), X(-hw + 0.55)), zB + L, 0.95);
    if (R() < 0.6) npc.push(new Sitter({ x: X(-hw + 0.34), z: zB + L * 0.3, a: aWall, sy: ROOT(0.52), rp: SITP(0.02, 1.4), g: 'read', colors: { look: clientLook(R2) }, R: R2 }));
    zB += L + 0.4;
    const ax = X(-hw + 0.3), az = Math.min(d - 0.5, zB + 0.2); rod(B, [ax, 0, az], [ax, 1.75, az], 0.02, '#3a2a1e'); B.cyl(ax, 0.02, az, 0.2, 0.04, '#3a2a1e', false, 12);
    for (let i = 0; i < 4; i++) rod(B, [ax, 1.65, az], [ax + Math.sin(i * PI / 2) * 0.18, 1.75, az + Math.cos(i * PI / 2) * 0.18], 0.012, '#3a2a1e', 5);
    if (R() < 0.7) { const jc = pick(R, ['#2a2f3d', '#4a3a2a', '#1c1c1e', '#5a1f22']); B.box(ax - 0.17, ax + 0.17, 0.95, 1.6, az - 0.08, az + 0.08, jc); }   // una giacca appesa
    room.round(ax, az, 0.25);
    // il palo, sul muro d'ingresso accanto alla porta
    const ptex = poleTex(own), pm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.62, 18, 1, true), new THREE.MeshLambertMaterial({ map: ptex })); own.push(pm.material);
    const px = X(room.dw + 0.27); pm.position.set(px, 1.75, 0.12); room.group.add(pm); room.pole = ptex;
    for (const y of [1.42, 2.08]) { B.cyl(px, y, 0.12, 0.08, 0.05, CHROME, false, 14); } B.box(px - 0.02, px + 0.02, 1.4, 2.1, 0.0, 0.05, CHROME);
    const rx = X(-hw + 0.3), rz = d - 0.35; B.box(rx - 0.2, rx + 0.2, 1.1, 1.13, rz - 0.15, rz + 0.15, P.wood); B.box(rx - 0.16, rx + 0.16, 1.13, 1.33, rz - 0.08, rz + 0.08, '#6b4a2e'); B.box(rx - 0.12, rx + 0.04, 1.16, 1.3, rz - 0.081, rz - 0.07, '#d8c9a0');   // radio
  } else {
    // divanetto con le riviste
    const L = beauty ? 1.5 : 1.8; if (zB + L + 0.3 < d - 1.2) {
      stamp(B, (G) => sofa(G, { c: beauty ? P.acc : pick(R, [P.lea, '#8a7a66', '#3f5a6b', '#6b4a3a']), L }), X(-hw + 0.45), zB + L / 2, aWall);
      room.solid(Math.min(X(-hw), X(-hw + 0.85)), zB, Math.max(X(-hw), X(-hw + 0.85)), zB + L, 0.98);
      const tx = X(-hw + 1.35), tz = zB + L / 2; B.box(tx - 0.28, tx + 0.28, 0.4, 0.43, tz - 0.4, tz + 0.4, beauty ? '#ffffff' : P.top); B.box(tx - 0.24, tx + 0.24, 0, 0.4, tz - 0.36, tz + 0.36, shade(beauty ? '#e8e4de' : P.top, 0.7), '-y');
      for (let i = 0; i < 4; i++) { const mx = tx - 0.12 + (i % 2) * 0.17 + (R() - 0.5) * 0.04, mz = tz - 0.22 + i * 0.13; B.box(mx - 0.1, mx + 0.1, 0.43 + i * 0.006, 0.436 + i * 0.006, mz - 0.07, mz + 0.07, pick(R, ['#c0392b', '#2f6db5', '#e0b52c', '#3d8a5a', '#8e44ad', '#e8e4da'])); }
      room.solid(tx - 0.3, tz - 0.42, tx + 0.3, tz + 0.42, 0.45);
      if (R() < 0.55) npc.push(new Sitter({ x: X(-hw + 0.5), z: zB + L * (R() < 0.5 ? 0.27 : 0.73), a: aWall, sy: ROOT(0.5), rp: SITP(0.02, 1.45), g: 'read', colors: { look: clientLook(R2) }, R: R2 }));
      const pz = panel(room, poster(kind, R, own), X(-hw + 0.012), 1.75, zB + L / 2, 0.62, 0.85, [s, 0, 0], own); pz.position.y = Math.min(1.75, h - 1.0);
      zB += L + 0.5;
    }
    if (beauty) {   // tavolino della manicure con la lampada, gli smalti e due sedie (l'estetista e la cliente)
      const tz = zB + 0.5, tx = X(-hw + 1.0);
      if (tz + 0.9 < d - 2.4) {
        B.box(tx - 0.3, tx + 0.3, 0.72, 0.75, tz - 0.45, tz + 0.45, '#ffffff'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(tx + a * 0.26 - 0.02, tx + a * 0.26 + 0.02, 0, 0.72, tz + b * 0.4 - 0.02, tz + b * 0.4 + 0.02, CHROME);
        for (let i = 0; i < 8; i++) B.cyl(tx - 0.2 + (i % 4) * 0.045, 0.78, tz - 0.32 + Math.floor(i / 4) * 0.06, 0.014, 0.05, pick(R, ['#c0392b', '#d6457a', '#8e44ad', '#f2c1cf', '#1c1c1c', '#e0b52c']), false, 8);
        rod(B, [tx + 0.2, 0.75, tz + 0.3], [tx + 0.2, 1.05, tz + 0.25], 0.008, '#ddd'); rod(B, [tx + 0.2, 1.05, tz + 0.25], [tx + 0.05, 1.1, tz + 0.1], 0.008, '#ddd'); room.L.cyl(tx + 0.05, 1.08, tz + 0.1, 0.05, 0.03, '#fff6e0', false, 10);
        room.solid(tx - 0.32, tz - 0.47, tx + 0.32, tz + 0.47, 0.8);
        const sx2 = Math.sin(aWall); for (const k of [-1, 1]) { stamp(B, (G) => { G.box(-0.21, 0.21, 0.42, 0.48, -0.2, 0.2, P.lea); slab(G, 0, 0.72, -0.22, 0.42, 0.48, 0.05, -0.06, P.lea); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) G.box(a * 0.18 - 0.015, a * 0.18 + 0.015, 0, 0.42, b * 0.18 - 0.015, b * 0.18 + 0.015, CHROME); }, tx - k * sx2 * 0.62, tz, k > 0 ? aWall : aAisle); room.round(tx - k * sx2 * 0.62, tz, 0.26); }
        if (R() < 0.7) {   // al lavoro: la cliente porge la mano, l'estetista lavora
          npc.push(new Sitter({ x: tx + sx2 * 0.66, z: tz, a: aAisle, sy: ROOT(0.48), rp: SITP(0.15, 1.45), g: 'nails', colors: { look: clientLook(R2) }, R: R2 }));
          const wn = mkWorker({ x: tx - sx2 * 0.66, z: tz, a: aWall, sit: SITP(0.18, 1.45), sy: ROOT(0.48) }); wn.g = 'nails'; wn.home = { x: wn.x, z: tz, a: aWall };
        }
        zB = tz + 1.0;
      }
      // lettino dietro un paravento, in fondo
      const lz0 = Math.max(zB, d - 2.5), lx = X(-hw + 0.55);
      if (d - lz0 > 2.0) {
        stamp(B, (G) => { G.box(-0.32, 0.32, 0.55, 0.72, -0.95, 0.95, P.lea); G.box(-0.3, 0.3, 0.72, 0.74, -0.6, 0.93, '#ffffff'); G.box(-0.28, 0.28, 0.74, 0.8, 0.62, 0.9, '#ffffff'); for (const z of [-0.8, 0.8]) G.box(-0.25, 0.25, 0, 0.55, z - 0.04, z + 0.04, CHROME, '-y'); }, lx, lz0 + 1.05, 0);
        room.solid(Math.min(lx - 0.33, lx + 0.33), lz0 + 0.08, Math.max(lx - 0.33, lx + 0.33), lz0 + 2.02, 0.8);
        const px = X(-hw + 1.35); for (let i = 0; i < 3; i++) { const z = lz0 + 0.2 + i * 0.58; bx(px - 0.02, px + 0.02, 0.05, 1.8, z, z + 0.56, i % 2 ? '#ffffff' : shade(P.band, 1.05)); bx(px - 0.025, px + 0.025, 0.0, 0.05, z + 0.02, z + 0.06, CHROME); }
        room.solid(px - 0.04, lz0 + 0.2, px + 0.04, lz0 + 1.94, 1.8);
      }
    } else {
      // caschi asciugacapelli, uno o due, contro il muro
      for (let i = 0; i < 2 && zB + 0.8 < d - 1.3; i++) {
        const z = zB + 0.45, top = 0.48; stamp(B, (G) => hoodDryer(G, { hood: pick(R, ['#e8e6e0', '#c9ccd0', P.acc || '#e8e6e0']), lea: P.lea }), X(-hw + 0.62), z, aWall);
        room.round(X(-hw + 0.55), z, 0.42);
        if (i === 0 && R() < 0.45) npc.push(new Sitter({ x: X(-hw + 0.62), z, a: aWall, sy: ROOT(top), rp: SITP(0.0, 1.4), g: 'read', colors: { look: clientLook(R2, pick(R2, ['lunghi', 'caschetto', 'ricci'])) }, R: R2 }));
        zB += 1.05;
      }
    }
  }
  // ---- in fondo: i lavatesta (non dal barbiere: lui ha il lavandino nella mensola), con gli asciugamani
  if (!barber) {
    const nW = beauty ? 1 : 2, wx0 = beauty ? X(hw - 1.6) : X(0.2);
    const cer = new THREE.Color(P.lea).getHSL({}).l < 0.25 ? '#f2f0ea' : pick(R, ['#1c1c1e', '#f2f0ea']);   // con la pelle scura il lavabo è bianco
    for (let i = 0; i < nW; i++) { const x = wx0 - s * i * 0.85; stamp(B, (G) => washUnit(G, { lea: P.lea, cer, con: beauty ? '#ffffff' : P.top }), x, d - 0.8, PI); room.solid(x - 0.34, d - 1.62, x + 0.34, d, 1.0); }
    const tx = wx0 - s * nW * 0.85 + s * 0.05, tz = d - 0.25; bx(tx - 0.3, tx + 0.3, 0, 1.4, tz - 0.22, tz + 0.2, beauty ? '#ffffff' : P.top, '-y');
    for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) B.box(tx - 0.26, tx + 0.26, 0.15 + k * 0.42 + j * 0.07, 0.21 + k * 0.42 + j * 0.07, tz - 0.32, tz - 0.22, j % 2 ? '#f4f1ea' : pick(R, [P.acc || '#d9d2c4', '#e8e4da', '#c9c3b8']));
    room.solid(tx - 0.3, tz - 0.32, tx + 0.3, d, 1.4);
    const pz = panel(room, poster(kind, R, own), X(hw * 0.15), Math.min(2.2, h - 0.8), d - 0.012, 0.6, 0.82, [0, 0, -1], own);
  } else {
    // dal barbiere: un manifesto in fondo e una mensola con le lozioni
    panel(room, poster(kind, R, own), X(hw - 1.6), 1.95, d - 0.012, 0.6, 0.82, [0, 0, -1], own);
    stamp(B, (L) => shelfWall(L, R, { w: 1.6, ys: [1.5, 1.85], dep: 0.2, board: P.wood, cols: ['#7a4a2a', '#c9a227', '#2f4f3a', '#e8e4da', '#8a2a2a', '#1c1c1c'] }), X(0.0), d, PI);
  }
  // carrelli accanto alle postazioni (non davanti alla poltrona libera: è dove arriva il parrucchiere)
  for (let i = 0; i < n; i++) { if (barber) break; const z = Z[i] + (i === n - 1 ? -0.8 : 0.8), x = X(hw - 0.72); if (Math.abs(z - Z[free]) < 0.5 || (i < n - 1 && i % 2)) continue; stamp(B, (L) => trolley(L, R), x, z, aWall); room.round(x, z, 0.26); }
  plant(room, X(hw - 0.45), 0.55, { s: 1.05, pot: beauty ? '#ffffff' : pick(R, ['#a0522d', '#2a2a2c', '#e8e4da']) });
  if (!barber) plant(room, X(-hw + 0.45), d - 0.45, { s: 0.9, pot: '#e8e4da' });
  // luci: plafoniere sul corridoio, una sulle postazioni, una sulla cassa (al massimo sei: il telefono ne ha sei)
  const lk = barber ? 'pendant' : beauty ? 'panel' : pick(R, ['panel', 'pendant', 'globe']), warm = beauty ? [1.0, 0.92, 0.84] : [1.0, 0.86, 0.68];
  // (i paralumi appesi corti: in mezzo alla sala non devono coprire la camera che segue l'eroe)
  for (const z of [d * 0.3, d * 0.7]) room.lamp(X(0.2), z, lk, warm, { shade: barber ? '#2a2a2c' : P.band, I: 0.6, R: 6.8, hang: 0.6 });
  room.lamp(X(hw - 1.4), (Z[0] + Z[n - 1]) / 2, 'tube', [1, 0.95, 0.88], { I: 0.5, R: 5.5 });
  room.lamp(X(-hw + 1.2), dzc, lk, warm, { shade: barber ? '#2a2a2c' : P.band, I: 0.45, R: 4.5 });
  // ---- il negozio vivo (agganci di js/interior.js)
  const S = new Salon({ kind, room, own, mir, chairM, staff, home, P, s, aWall, aAisle, pivot: [pvx, Z[free]], chairTop, ring: [pvx - Math.sin(aWall) * 0.86, Z[free]], aisle, d, hw, h, offer: salonOffer(def), def });
  own.push(S);
  return room.finish({ counter: { buy: S.ring, clerk: S.pivot }, update: (dt, IN) => S.update(dt, IN), menuOpen: (IN) => S.sit(IN), menuClosed: (IN) => S.rise(IN), view: (dt, ST, IN) => S.view(dt, ST, IN), pose: (HM, HERO, dt) => S.pose(HM, HERO, dt), salon: S });
}

// ---------------------------------------------------------------- il negozio mentre ci sei: poltrona, mantellina, camera, il lavoro
let CAPEM = null;
class Salon {
  constructor(o) {
    Object.assign(this, o); this.ph = ''; this.t = 0; this.k = 0; this.ca = o.aAisle; this.HM = null; this.cape = null; this.job = null; this.leave = null; this.chairW = null;
    this.f = [Math.sin(o.aWall), Math.cos(o.aWall)];   // dalla poltrona verso lo specchio
    CUR = this;
  }
  get seated() { return this.ph === 'sit' || this.ph === 'on'; }
  // dove sta il bacino di chi siede (la poltrona girata di a)
  seatAt(a) { return [this.pivot[0] - Math.sin(a) * 0.05, this.pivot[1] - Math.cos(a) * 0.05]; }
  // dove sta chi ti serve: accanto alla poltrona (dall'altra parte della camera) mentre scegli, dietro mentre lavora
  aside(W) { const [px, pz] = this.pivot, f = this.f, x = px - f[0] * 0.28 + f[1] * 0.78, z = pz - f[1] * 0.28 - f[0] * 0.78; W.go(x, z, Math.atan2(px + f[0] * 0.1 - x, pz + f[1] * 0.1 - z), 'wait'); }
  behind(W) { const bx = this.pivot[0] - this.f[0] * 0.64, bz = this.pivot[1] - this.f[1] * 0.64; W.go(bx, bz, this.aWall, 'hold'); }
  sit(IN) {
    this.ph = 'sit'; this.t = 0; this.from = [IN.hero.x, IN.hero.z, IN.hero.a]; IN.camSnap = false; this.yaw0 = undefined; this.last = null;
    // chi è libero viene alla poltrona
    const W = this.staff.find((p) => !p.loop && !p.seatP) || this.home; this.chairW = W; W.loop = null; this.aside(W);
  }
  rise(IN) {
    if (this.leave) { this.leave(); this.leave = null; }
    if (this.job && !this.job.done) this.job = null;   // chiuso a metà del lavoro: non si paga e non cambia niente
    this.panel(true); this.fade(false);
    if (this.chairW) { this.chairW.home0(); this.chairW = null; }
    if (IN.st !== 'inside' || !this.ph) { this.off(); return true; }   // si esce di colpo (teletrasporto, morte): niente alzata
    // ci si alza dalla posa in cui si è (anche a metà della seduta, se il menu si chiude subito)
    const L = this.last || [this.aWall, 1, ...this.seatAt(this.aWall), this.aWall];
    this.r0 = { ca: L[0], k: L[1], ox: L[2] - this.seatAt(L[0])[0], oz: L[3] - this.seatAt(L[0])[1], yaw: L[4], d: this.ph === 'on' ? PI : this.aAisle - L[0] };
    this.ph = 'rise'; this.t = 0; this.capeOn(false); IN.hold = 1.3; IN.hero.a = this.aAisle; IN.o.snap(this.aAisle);
    return true;
  }
  // via tutto quello che è stato messo addosso all'eroe
  off() {
    this.ph = ''; this.capeOn(false);
    const H = this.HM; if (!H) return; const J = H.J;
    J.la.visible = J.ra.visible = true; J.gun.visible = true; J.ll.rotation.z = J.rl.rotation.z = 0; J.la.rotation.y = J.ra.rotation.y = 0; J.head.rotation.y = 0;
  }
  capeOn(on) {
    const H = this.HM; if (!H) return; const J = H.J;
    if (on && !this.cape) { if (!CAPEM) CAPEM = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); CAPEM.color.set(this.P.cape); this.cape = new THREE.Mesh(capeGeo(), CAPEM); this.cape.castShadow = true; J.chest.add(this.cape); }
    if (!on && this.cape) { J.chest.remove(this.cape); this.cape = null; }
    J.la.visible = J.ra.visible = !on; J.gun.visible = !on;
  }
  // l'eroe in poltrona (dopo la posa di makeHero): seduto, girato, alla quota della seduta
  pose(HM, HERO, dt) {
    this.HM = HM; if (!this.ph) return;
    const t = this.t, J = HM.J, aW = this.aWall, aA = this.aAisle;
    let k = 0, a = aA, cx, cz, yaw;
    if (this.ph === 'sit') {
      const [fx, fz, fa] = this.from, turn = ss(0, 0.45, t), back = ss(0.35, 1.0, t); this.ca = aA + PI * ss(1.05, 1.75, t); a = this.ca;
      yaw = back < 1 ? fa + wrapA(aA - fa) * turn : a; k = back;
      const [sx, sz] = this.seatAt(a); cx = lerp(fx, sx, back); cz = lerp(fz, sz, back);
      if (t > 1.75) { this.ph = 'on'; this.capeOn(true); }
    } else if (this.ph === 'on') { a = this.ca = aW; [cx, cz] = this.seatAt(a); yaw = a; k = 1; }
    else {   // in piedi: la poltrona torna verso la sala, ci si alza e si fa un passo avanti (si parte da dove si era)
      const r = this.r0; this.ca = r.ca + r.d * ss(0, 0.6, t); a = this.ca;
      const up = ss(0.55, 1.15, t), [sx, sz] = this.seatAt(a), [rx, rz] = this.ring;
      k = r.k * (1 - up); cx = lerp(sx + r.ox, rx, up); cz = lerp(sz + r.oz, rz, up);
      yaw = r.yaw + (a - r.ca) + wrapA(aA - r.yaw - r.d) * ss(0.3, 1.15, t);
      if (t > 1.2) { this.off(); this.chairM.rotation.y = aA; return; }
    }
    this.chairM.rotation.y = this.ca; if (HM.over) HM.over.all = 1;
    const L = (o, ax, v) => { o.rotation[ax] = lerp(o.rotation[ax], v, k); };
    J.hips.position.y = lerp(J.hips.position.y, 0.5, k); L(J.hips, 'x', 0.05);
    L(J.ll, 'x', -1.42); L(J.rl, 'x', -1.42); L(J.lk, 'x', 1.32); L(J.rk, 'x', 1.32); J.ll.rotation.z = -0.07 * k; J.rl.rotation.z = 0.07 * k;
    L(J.la, 'x', -0.4); L(J.ra, 'x', -0.4); L(J.lf, 'x', -1.0); L(J.rf, 'x', -1.0); L(J.la, 'z', -0.22); L(J.ra, 'z', 0.22);
    if (this.ph === 'on') { const q = this.t * 0.5; J.head.rotation.x = 0.02 + 0.03 * Math.sin(q * 0.7); J.head.rotation.y = 0.06 * Math.sin(q * 0.43); }
    HERO.position.set(cx, ROOT(this.chairTop) * k, cz); HERO.rotation.set(0, yaw, 0);
    this.last = [this.ca, k, cx, cz, yaw];
  }
  // camera col menu aperto: di tre quarti da dietro, sopra la spalla, con la faccia nello specchio (trascinando ci si gira
  // attorno alla testa, fino a vederla di fronte); l'eroe a sinistra, a destra c'è il pannello. Durante il lavoro: di lato,
  // dalla parte della porta, col parrucchiere dietro la poltrona
  view(dt, ST, IN) {
    const [px, pz] = this.pivot, f = this.f, q = [-f[1], f[0]], hy = ROOT(this.chairTop) + 1.3, hx = px - f[0] * 0.04, hz = pz;
    if (this.yaw0 === undefined) { this.yaw0 = ST.fyaw; this.pit0 = ST.fpitch; }
    const j = this.job;
    if (j) {
      const g = [0, -1];   // verso la porta: la poltrona libera è la prima, di là c'è spazio
      return { p: [hx + g[0] * 1.25 - f[0] * 0.25, hy + 0.32, hz + g[1] * 1.25 - f[1] * 0.25], l: [hx - f[0] * 0.3, hy - 0.12, hz - f[1] * 0.3], rate: j.t < 0.1 ? 3 : 2.5 };
    }
    // angolo attorno alla testa: 0 dietro, π/2 di lato (dalla parte q), π davanti; si parte di tre quarti davanti (2.1): il viso,
    // la barba e il taglio si vedono bene
    const th = clamp(2.1 + wrapA(ST.fyaw - this.yaw0) * 0.9, -0.5, 2.55), r = 1.15, up = clamp(0.2 + (ST.fpitch - this.pit0) * 0.7, -0.25, 0.75);
    const cx = hx + (-f[0] * Math.cos(th) + q[0] * Math.sin(th)) * r, cz = hz + (-f[1] * Math.cos(th) + q[1] * Math.sin(th)) * r;
    // si guarda tra la testa e lo specchio (da dietro) o la testa (davanti); poi un po' a destra, così l'eroe sta a sinistra
    const a = 0.55 * clamp(1 - (th - 0.95) / 0.9, 0, 1.2), lx0 = hx + f[0] * a, lz0 = hz + f[1] * a;
    const dx = lx0 - cx, dz = lz0 - cz, L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L, off = L * 0.24;
    return { p: [cx, hy + up, cz], l: [lx0 + rx * off, hy - 0.08 - up * 0.3, lz0 + rz * off], rate: this.ph === 'sit' ? 2.6 : 5 };
  }
  panel(on) { const p = document.getElementById('svPanel'); if (p) p.classList.toggle('hide', !on); }
  // il nero del menu (#svFade, quello delle officine): la sua scritta torna com'era quando si esce dal negozio
  fade(on, txt) { const f = document.getElementById('svFade'); if (!f) return; const b = f.firstElementChild; if (txt && b) { if (this.ftx === undefined) this.ftx = b.textContent; b.textContent = txt; } f.classList.toggle('on', on); }
  // il lavoro dopo «Conferma»: gesti, un attimo di nero (lì cambia l'aspetto e si paga: apply), phon, ecco fatto
  // (M: il menu, bloccato finché il lavoro non è finito; se chi lavora sta ancora arrivando, si comincia quando arriva)
  work(jobs, apply, audio, M) {
    let W = this.chairW;
    if (!W) { W = this.chairW = this.home; W.loop = null; }
    this.behind(W);
    const first = jobs[0];
    this.job = { t: 0, jobs, apply, done: false, audio, M, sn: 0, g: first === 'cut' ? 'snip' : first === 'color' ? 'brush' : first === 'beard' ? 'shave' : 'facial', W, go: false };
    this.panel(false);
  }
  update(dt, IN) {
    this.t += dt;
    if (this.room.pole) this.room.pole.offset.y = (this.room.pole.offset.y + dt * 0.25) % 1;
    const W = this.chairW;
    const j = this.job; if (!j) return;
    if (!j.go) {   // chi lavora è arrivato: si comincia (se dopo otto secondi non è ancora lì, ci si trova)
      if (j.W.busy && (j.wt = (j.wt || 0) + dt) < 8) return;
      if (j.W.busy) { const D = j.W.dest; j.W.x = D.x; j.W.z = D.z; j.W.path.length = 0; j.W.face = D.a; }
      j.go = true; j.W.sway = null; j.W.setG(j.g);
    }
    j.t += dt;
    if (j.g === 'snip' && j.t < 2.0 && (j.sn -= dt) <= 0) { j.sn = 0.21 + Math.random() * 0.08; snip(j.audio); }
    if (j.t > 1.5 && !j.fd) { j.fd = 1; this.fade(true, j.jobs.includes('color') ? 'Il colore deve posare…' : j.jobs.includes('cut') ? 'Forbici e pettine…' : j.jobs.includes('beard') ? 'Schiuma e rasoio…' : 'Relax…'); }
    if (j.t > 2.05 && !j.done) { j.done = true; j.apply(); const hair = j.jobs.includes('cut') || j.jobs.includes('color'); j.W.setG(hair ? 'phon' : 'comb'); if (hair) whir(j.audio, 1.9); }
    if (j.t > 2.45 && j.fd === 1) { j.fd = 2; this.fade(false); }
    if (j.t > 4.1) { this.aside(j.W); this.panel(true); this.job = null; if (j.M && j.M.busy > 0) j.M.busy = 0.01; }   // il menu torna a rispondere
  }
  dispose() {
    if (this.leave) { this.leave(); this.leave = null; }
    this.off(); this.fade(false); if (this.ftx !== undefined) { const f = document.getElementById('svFade'); if (f && f.firstElementChild) f.firstElementChild.textContent = this.ftx; }
    if (CUR === this) CUR = null;
  }
}
// suoni sintetici col contesto di js/audio.js: lo scatto delle forbici, il soffio del phon
function snip(A) {
  const c = A && A.ctx; if (!c || !A.noiseBuf) return; const t = c.currentTime;
  for (const o of [0, 0.045]) { const s = c.createBufferSource(); s.buffer = A.noiseBuf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4800; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + o); g.gain.linearRampToValueAtTime(0.16, t + o + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + o + 0.04); s.connect(f); f.connect(g); g.connect(A.master); s.start(t + o, Math.random()); s.stop(t + o + 0.06); }
}
function whir(A, dur) {
  const c = A && A.ctx; if (!c || !A.noiseBuf) return; const t = c.currentTime, s = c.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.6; const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.12); g.gain.setValueAtTime(0.12, t + dur - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 205; const og = c.createGain(); og.gain.value = 0.012; o.connect(og); og.connect(g);
  s.connect(f); f.connect(g); g.connect(A.master); s.start(t, Math.random()); s.stop(t + dur + 0.05); o.start(t); o.stop(t + dur + 0.05);
}

// ---------------------------------------------------------------- il menu (js/shopmenu.js): scegli, vedi subito, conferma o esci
// C: contesto del gioco (main.js SHOPC: G, hero, audio, addMoney, flash, writeSave, talk, preview(L) prova un aspetto,
// preview() torna a G.look, wear(L) lo tiene e lo salva)
export function cureMenu(C, shop) {
  const S = CUR, O = salonOffer(shop), G = C.G, hero = C.hero;
  let page = 'main', want = normLook(G.look), care = null;   // quello che hai scelto e non hai ancora pagato
  const now = () => normLook(G.look);
  const priceOf = (list, id) => (list.find((q) => q.id === id) || { p: 0 }).p;
  const parts = () => {   // le voci scelte: [chiave, nome, prezzo]
    const n0 = now(), L = [];
    if (want.hair !== n0.hair) L.push(['cut', item('hair', want.hair).n, priceOf(O.cut, want.hair)]);
    if (want.hairC !== n0.hairC && want.hair !== 'calvo') L.push(['color', (HAIRC.find((q) => q.id === want.hairC) || { n: '' }).n, priceOf(O.color, want.hairC)]);
    if (want.beard !== n0.beard) L.push(['beard', item('beard', want.beard).n, priceOf(O.beard, want.beard)]);
    if (care) L.push(['care', care.n, care.p]);
    return L;
  };
  const total = () => parts().reduce((a, q) => a + q[2], 0);
  if (S) S.leave = () => C.preview();   // uscendo senza confermare si torna com'eri
  const longer = (id) => (HLEN[id] ?? 2) > (HLEN[now().hair] ?? 2) + 0;
  const pageOf = { cut: [O.cut, 'hair', 'Taglio'], color: [O.color, 'hairC', 'Colore'], beard: [O.beard, 'beard', 'Barba'] };
  const show = (L) => C.preview(Object.assign({}, L, { hat: 'nessuno' }));   // in poltrona il cappello si toglie (resta tuo: torna uscendo)
  return {
    title: shop.n || SALONN[O.kind],
    tip: ['cura2', 'Scegli taglio, colore o barba: li vedi subito allo specchio (trascina per girare la vista). Paghi solo con «Conferma»; se esci prima torni com\'eri.', 10],
    caption: () => (page === 'main' ? '' : page === 'care' ? 'Trattamenti' : pageOf[page][2]),
    hint: () => (page === 'main' ? '↑↓ scegli · Invio apri · Esc esci' : '↑↓ prova · Invio scegli · Esc indietro'),
    back: () => (page !== 'main' ? ((page = 'main'), show(want), true) : false),
    // la voce sotto il cursore si vede subito addosso
    hover(it, M) {
      if (!it || (M && M.busy > 0)) return;
      const [op, v] = String(it.id).split('|');
      if (op === 'cut') show(Object.assign({}, want, { hair: v })); else if (op === 'color') show(Object.assign({}, want, { hairC: v })); else if (op === 'beard') show(Object.assign({}, want, { beard: v }));
      else show(want);
    },
    items() {
      const n0 = now(), money = G.money;
      if (page === 'main') {
        const L = [], P = parts(), tot = total(), got = (k) => P.find((q) => q[0] === k);
        const row = (k, t, curN) => { const g = got(k); L.push({ id: 'p:' + k, t, p: g ? g[2] : 0, sub: g ? g[1] + ' · scelto' : 'Adesso: ' + curN }); };
        if (O.cut.length) row('cut', 'Taglio', item('hair', n0.hair).n);
        if (O.color.length) row('color', 'Colore', n0.hair === 'calvo' ? 'niente capelli' : (HAIRC.find((q) => q.id === n0.hairC) || { n: 'il tuo' }).n);
        if (O.beard.length) row('beard', 'Barba', item('beard', n0.beard).n);
        if (O.care.length) L.push({ id: 'p:care', t: 'Trattamenti', p: care ? care.p : 0, sub: care ? care.n + ' · scelto' : 'Viso, massaggi, relax' });
        L.push({ id: 'ok', t: 'Conferma', p: tot, sub: !tot ? 'Scegli prima cosa fare' : money < tot ? 'Non hai abbastanza soldi' : P.map((q) => q[1]).join(', '), off: !tot || money < tot });
        if (tot) L.push({ id: 'undo', t: 'Annulla le scelte', p: 0, sub: 'Torni com\'eri' });
        L.push({ id: 'exit', t: 'Esci', p: 0, sub: tot ? 'Senza pagare: torni com\'eri' : 'Ti alzi e torni in strada' });
        return L;
      }
      if (page === 'care') {
        const full = hero.hp >= 100;
        const L = O.care.map((q) => ({ id: 'care|' + q.id, t: q.n, p: q.p, sub: (care && care.id === q.id ? 'Scelto · ' : '') + (full ? 'Ti rilassa' : `Salute +${q.h}`) }));
        L.push({ id: 'care|', t: 'Nessun trattamento', p: 0, sub: care ? 'Togli quello scelto' : '' }); L.push({ id: 'back', t: 'Indietro', p: 0, sub: '' });
        return L;
      }
      const [list, field] = pageOf[page], L = [];
      for (const q of list) {
        const mine = q.id === n0[field], chosen = q.id === want[field] && !mine;
        let sub = mine ? 'Come adesso' : chosen ? 'Scelto' : '';
        if (page === 'cut' && !mine && longer(q.id)) sub = (sub ? sub + ' · ' : '') + 'con le extension';
        if (page === 'color' && q.v && !mine) sub = (sub ? sub + ' · ' : '') + 'colore vivace';
        if (page === 'color' && want.hair === 'calvo') sub = 'Con la testa rasata non serve';
        L.push({ id: page + '|' + q.id, t: q.n, p: mine ? 0 : q.p, sub, col: page === 'color' ? q.id : null, off: page === 'color' && want.hair === 'calvo', peek: true });
      }
      L.push({ id: 'back', t: 'Indietro', p: 0, sub: '' });
      return L;
    },
    pick(it, M) {
      const id = String(it.id);
      if (id === 'back') { page = 'main'; show(want); M.sel = 0; return; }
      if (id.startsWith('p:')) {
        page = id.slice(2); const n0 = now();
        const cur = page === 'care' ? (care ? 'care|' + care.id : '') : page + '|' + want[pageOf[page][1]];
        const L = this.items(); M.sel = Math.max(0, L.findIndex((q) => q.id === cur)); if (page !== 'care' && M.sel === 0 && L[0].id !== cur) M.sel = Math.max(0, L.findIndex((q) => q.id === page + '|' + n0[pageOf[page][1]]));
        return;
      }
      if (id === 'undo') { want = now(); care = null; show(want); M.sel = 0; return; }
      if (id === 'ok') {
        const P = parts(), tot = total(); if (!tot || G.money < tot || !S) return;
        const L = want, cr = care, label = P.map((q) => q[1].toLowerCase()).join(', ');
        M.busy = 60; C.talk(1.0);   // lo sblocca il negozio, a lavoro finito
        S.work(P.map((q) => q[0]), () => {
          if (G.money < tot) return;
          C.wear(L); C.addMoney(-tot, label); if (C.audio.cash) C.audio.cash();
          if (cr) hero.hp = Math.max(hero.hp, Math.min(100, hero.hp + cr.h));
          G.st.salon = (G.st.salon || 0) + 1; C.writeSave();
          want = now(); care = null; page = 'main'; show(want);
        }, C.audio, M);
        return;
      }
      const [op, v] = id.split('|'), back = () => { page = 'main'; const L = this.items(); M.sel = Math.max(0, L.findIndex((q) => q.id === 'ok' && !q.off)); };
      if (op === 'care') { care = v ? O.care.find((q) => q.id === v) : null; back(); show(want); return; }
      if (op === 'cut') want = Object.assign({}, want, { hair: v }); else if (op === 'color') want = Object.assign({}, want, { hairC: v }); else if (op === 'beard') want = Object.assign({}, want, { beard: v });
      want = normLook(want); show(want); back();
    },
  };
}
