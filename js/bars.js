// Bar e ristoranti (gt46): le stanze dei locali dove si mangia e si beve (categorie 'bar' e 'cibo' di data/negozi.json), una per
// tipo OSM con le varianti dal seme del negozio (js/rooms.js rng): misure, tavolozza, pavimento, lato del bancone, numero e
// tipo dei tavoli, arredi in più. I tipi:
//   bar, caffè   bancone lungo un fianco con la macchina del caffè, la vetrinetta di brioche, le mensole di bottiglie e lo specchio;
//                tavolini tondi con le sedie da caffè, frigo delle bibite, lavagna col listino, sgabelli in fondo al bancone
//   pasticceria  come il bar, con la vetrina dei dolci lunga e i barattoli; colori pastello
//   pub          come il bar ma scuro e in legno: spine della birra, panche a separé, bersaglio delle freccette, travi
//   ristorante   tavoli con le tovaglie e i coperti, banco cassa in un angolo, passe della cucina col cuoco dietro, quadri, vini
//   pizzeria     come il ristorante, col forno a legna a cupola dietro il banco (la bocca brilla e la luce trema)
//   fast food    banco lungo con le casse, menu accesi sopra, separé di plastica in fila, colori vivi
//   gelateria    banco frigo dei gelati colorati sotto il vetro curvo, poche sedute
// Il barista, il cameriere, il pizzaiolo hanno la loro divisa (js/rooms.js Person); da zero a cinque clienti, adulti, seduti ai
// tavoli o al bancone, con la tazzina, il bicchiere o il cono in mano, si guardano intorno, bevono, chiacchierano.
// Il listino sulla lavagna viene dallo stesso elenco del menu (js/menus.js foodList).
import * as THREE from 'three';
import { Room, Person, SIT, PERCH, apron, vest, sleeves, bowtie, hat, hairLong, skirt, table, chair, stool, plant, board, canvasPanel, addGeo, rng, pick, span, shade } from './rooms.js?v=gt74b';
import { foodList, KINDN } from './menus.js?v=gt74b';
import { DN } from './daynight.js?v=gt74b';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STY = { bar: 'bar', cafe: 'bar', coffee: 'bar', pastry: 'pastry', pub: 'pub', restaurant: 'rist', pizzeria: 'pizza', fast_food: 'fast', ice_cream: 'gelato' };
// misure (larghezza, profondità, altezza), disposizione del bancone, luce di fondo, massimo dei clienti, ore di punta
const SPEC = {
  bar: { w: [9, 11.5], d: [8, 9.6], h: [3.4, 3.8], lay: 'side', amb: 0.95, max: 5, rush: [7.5, 11, 17.5, 20] },
  pastry: { w: [8.6, 10.5], d: [7.6, 9], h: [3.4, 3.8], lay: 'side', amb: 1.0, max: 4, rush: [7.5, 11, 15.5, 18.5] },
  pub: { w: [9.5, 12], d: [9, 10.5], h: [3.2, 3.6], lay: 'side', amb: 0.85, max: 5, rush: [19, 24, 12.5, 14] },
  rist: { w: [12, 15], d: [10, 12], h: [3.5, 4], lay: 'back', amb: 0.85, max: 5, rush: [12.3, 14.5, 19.5, 22.5] },
  pizza: { w: [11.5, 14], d: [10, 11.5], h: [3.5, 4], lay: 'back', amb: 0.85, max: 5, rush: [12.3, 14.5, 19.3, 22.5] },
  fast: { w: [10, 13], d: [9, 11], h: [3.3, 3.6], lay: 'back', amb: 1.1, max: 5, rush: [12, 14.5, 19, 22] },
  gelato: { w: [8, 10], d: [7, 8.4], h: [3.3, 3.7], lay: 'back', amb: 1.05, max: 3, rush: [15, 19, 20.5, 23] },
};

// ---- tavolozze: per tipo, una a caso; pavimento [tipo, colore, secondo colore]
const THEME = {
  bar: [
    { wall: '#efe6d6', band: '#7a3b2e', front: '#6b4a30', fk: 'panel', top: '#ebe7df', wood: '#5a3d26', acc: '#7a3b2e', chair: '#3a2a1e' },
    { wall: '#f1ece2', band: '#24384a', front: '#24384a', fk: 'panel', top: '#e6e2da', wood: '#3a2a1e', acc: '#c9a227', chair: '#24384a' },
    { wall: '#e9e5d9', band: '#3d5a48', front: '#e2dccf', fk: 'tiles', top: '#2c2c2e', wood: '#6b4a30', acc: '#3d5a48', chair: '#2a2c2e' },
    { wall: '#f3eee6', band: '#cfc6b6', front: '#b8432f', fk: 'tiles', top: '#f0ede6', wood: '#8a6a4a', acc: '#b8432f', chair: '#b8432f' },
    { wall: '#e6ddd0', band: '#2a2a2c', front: '#2a2a2c', fk: 'panel', top: '#d8d2c4', wood: '#5a3d26', acc: '#c99a3a', chair: '#1e1e20' },
  ],
  pastry: [
    { wall: '#f6ece8', band: '#e8b4c0', front: '#f4eee8', fk: 'panel', top: '#f2efe9', wood: '#c9a27e', acc: '#d9849a', chair: '#e8e2da' },
    { wall: '#eef4ee', band: '#9fcfb8', front: '#f2f0ea', fk: 'panel', top: '#e9e6df', wood: '#b88a5a', acc: '#5fa58a', chair: '#7fb89f' },
    { wall: '#f6f0e2', band: '#c9a86a', front: '#6b4a30', fk: 'panel', top: '#efe9dc', wood: '#5a3d26', acc: '#b8862a', chair: '#3a2a1e' },
  ],
  pub: [
    { wall: '#3f5e4a', band: '#3a2618', front: '#4a3020', fk: 'panel', top: '#2a1c12', wood: '#3a2618', acc: '#c9a227', chair: '#5a1f1a' },
    { wall: '#6e3028', band: '#2e1e14', front: '#3a2618', fk: 'panel', top: '#21170f', wood: '#2e1e14', acc: '#c9a227', chair: '#2f4a3a' },
    { wall: '#5a4a38', band: '#26190f', front: '#4f3422', fk: 'panel', top: '#1e140c', wood: '#26190f', acc: '#b87333', chair: '#6a2a20' },
  ],
  rist: [
    { wall: '#efe5d3', band: '#6b4a30', front: '#6b4a30', fk: 'panel', top: '#e9e5dd', wood: '#5a3d26', acc: '#8a2a22', chair: '#5a3d26', cloth: '#f4f2ec' },
    { wall: '#e8dcc6', band: '#8a6a4a', front: '#e6e0d2', fk: 'panel', top: '#2c2c2e', wood: '#6b4a30', acc: '#2f4f6b', chair: '#6b4a30', cloth: '#f2efe6' },
    { wall: '#f1e8d8', band: '#b8693e', front: '#b8693e', fk: 'tiles', top: '#ece7de', wood: '#7a5638', acc: '#2f5a3a', chair: '#3a2a1e', cloth: 'check' },
    { wall: '#e4e8e6', band: '#2f4f6b', front: '#2f4f6b', fk: 'panel', top: '#ebe7df', wood: '#8a6a4a', acc: '#2f4f6b', chair: '#c9b79a', cloth: '#ffffff' },
  ],
  pizza: [
    { wall: '#f1e6d2', band: '#9a3a2a', front: '#9a3a2a', fk: 'tiles', top: '#ece7de', wood: '#6b4a30', acc: '#2f6b3a', chair: '#5a3d26', cloth: 'check' },
    { wall: '#efe9df', band: '#3d6b3a', front: '#e9e3d6', fk: 'tiles', top: '#2c2c2e', wood: '#7a5638', acc: '#b8432f', chair: '#3a2a1e', cloth: '#f4f2ec' },
    { wall: '#e9dcc4', band: '#6b4a30', front: '#7a5638', fk: 'panel', top: '#ebe7df', wood: '#5a3d26', acc: '#b8432f', chair: '#6b4a30', cloth: 'check' },
  ],
  fast: [
    { wall: '#f4f1ea', band: '#d32f2f', front: '#d32f2f', fk: 'tiles', top: '#e8e8e6', wood: '#b0b4b8', acc: '#ffc21a', chair: '#ffc21a' },
    { wall: '#f2f2ee', band: '#1f6fb2', front: '#1f6fb2', fk: 'tiles', top: '#e8e8e6', wood: '#b0b4b8', acc: '#ff7a1a', chair: '#ff7a1a' },
    { wall: '#f4f2ec', band: '#2e8b3a', front: '#2e8b3a', fk: 'tiles', top: '#e8e8e6', wood: '#b0b4b8', acc: '#e8343a', chair: '#e8343a' },
  ],
  gelato: [
    { wall: '#fbf3ea', band: '#f2a7b8', front: '#f6f0ea', fk: 'tiles', top: '#f2efe9', wood: '#c9a27e', acc: '#e86a8a', chair: '#f2a7b8' },
    { wall: '#eef7f6', band: '#7fcfc4', front: '#f2f6f5', fk: 'tiles', top: '#ebe9e4', wood: '#c9a27e', acc: '#2fa596', chair: '#7fcfc4' },
    { wall: '#fdf6e4', band: '#f2c94c', front: '#fdf9ef', fk: 'tiles', top: '#efebe2', wood: '#c9a27e', acc: '#e07a2a', chair: '#f2c94c' },
  ],
};
const FLOOR = {
  bar: [['terrazzo', '#cdbfa6'], ['tiles', '#e8e2d6', '#3a3a3c'], ['planks', '#9a7652', '#a88560'], ['tiles', '#d2c6b0', '#bcae95'], ['terrazzo', '#b9b3a6']],
  pastry: [['tiles', '#f2ece4', '#d9c9b8'], ['terrazzo', '#e3d9cb'], ['planks', '#b48c64', '#c09a72']],
  pub: [['planks', '#4a3020', '#55382a'], ['planks', '#3a2618', '#47301f'], ['tiles', '#5a3a2a', '#3a2a22']],
  rist: [['planks', '#8a6040', '#956a48'], ['terrazzo', '#c9bca6'], ['tiles', '#b86a48', '#b86a48'], ['tiles', '#d8d0c0', '#3a3a3c']],
  pizza: [['tiles', '#b86a48', '#b86a48'], ['terrazzo', '#cbbfa8'], ['planks', '#7a5638', '#86603f']],
  fast: [['tiles', '#e8e6e0', '#c9302c'], ['tiles', '#dcdad4', '#dcdad4'], ['tiles', '#f0eee8', '#2a2a2c']],
  gelato: [['tiles', '#f6f2ec', '#e8c9d0'], ['terrazzo', '#efe8de'], ['tiles', '#f4f1ea', '#bfe3dd']],
};
// persone: pelle, capelli, vestiti (adulti di tutti i giorni)
const SKIN = ['#f1c9a5', '#e0b48e', '#d6a882', '#c99a74', '#b07a52', '#8a5a3a', '#e8bf9c', '#6b4430'];
const HAIR = ['#2a1e16', '#3a2a20', '#5a3f2a', '#8a6a4a', '#1c1c1e', '#b89a6a', '#9a9a96', '#c9c6be', '#6a3a20'];
const TOPS = ['#2f6db5', '#c9302c', '#f2f0ea', '#3d6b3a', '#e0a83a', '#6a4a8a', '#2a2a2c', '#d97a9a', '#5ab0c8', '#8a8a86', '#b85a2a', '#1f3a5a', '#e8dcc0', '#7a1f2a'];
const PANTS = ['#2b3140', '#1f2430', '#4a4a50', '#5a4a3a', '#c9bfa8', '#2a2a2c', '#3a4a6a', '#6a5a4a'];
const SHOES = ['#1d1d1f', '#eeeeea', '#5a3a22', '#3a3a3c', '#8a6a4a', '#c9302c'];
const SKIRT = ['#2a2a2c', '#7a1f2a', '#2f4f6b', '#c9a86a', '#5a3a5a', '#3d6b3a'];

// ---- un pezzo dritto di bancone o di mobile contro un muro: corre lungo ax ('x' o 'z') da a0 ad a1; il fronte (verso i clienti)
// sta sulla coordinata cf dell'altro asse, la profondità q cresce nel verso bk (±1), cioè verso il muro o il personale.
// P(a, q) dà il punto (x, z); box() fa una scatola in queste misure; out è il verso dei clienti
function run(room, ax, cf, bk, a0 = 0, a1 = 0) {
  const P = (a, q) => (ax === 'x' ? [a, cf + bk * q] : [cf + bk * q, a]);
  const box = (b0, b1, y0, y1, q0, q1, col, skip = '') => { const [x0, z0] = P(b0, q0), [x1, z1] = P(b1, q1); room.B.box(Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), col, skip); };
  const cyl = (a, y, q, r, h, col, seg = 10, r2 = r) => { const [x, z] = P(a, q); room.B.cyl(x, y, z, r, h, col, false, seg, r2); };
  const rod = (b0, b1, y, q, r, col) => { const [x0, z0] = P(b0, q), [x1, z1] = P(b1, q); room.B.cyl((x0 + x1) / 2, y, (z0 + z1) / 2, r, Math.abs(b1 - b0), col, ax === 'x' ? 'x' : true, 8); };
  const solid = (b0, b1, q0, q1, top) => { const [x0, z0] = P(b0, q0), [x1, z1] = P(b1, q1); room.solid(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), top); room.res.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]); };
  const out = ax === 'x' ? [0, -bk] : [-bk, 0];
  return { ax, cf, bk, a0, a1, P, box, cyl, rod, solid, out, n: [out[0], 0, out[1]], ry: ax === 'x' ? 0 : Math.PI / 2, yaw: Math.atan2(out[0], out[1]) };
}
// contro un muro: side ±1 i fianchi (x = ±hw), 'b' il fondo; D la profondità del mobile (q = 0 il suo fronte, q = D il muro)
const wallK = (room, side, D) => (side === 'b' ? run(room, 'x', room.d - D, 1) : run(room, 'z', side * (room.hw - D), side));

// ---- bancone: zoccolo rientrato, corpo (a pannelli di legno o a piastrelline), piano che sporge, poggiapiedi d'ottone
function counter(room, K, T, R, o = {}) {
  const { box } = K, H = o.h ?? 1.08, D = o.d ?? 0.62, a0 = K.a0, a1 = K.a1;
  box(a0, a1, 0, 0.1, 0.07, D, '#1c1c1e', '-y');
  box(a0, a1, 0.1, H - 0.05, 0, D, T.front, '-y');
  if (T.fk === 'tiles') {   // mosaico di piastrelline
    for (let y = 0.14, i = 0; y < H - 0.14; y += 0.105, i++) for (let a = a0 + 0.02 + (i % 2) * 0.05; a < a1 - 0.09; a += 0.105) box(a, a + 0.095, y, y + 0.095, -0.008, 0, shade(T.front, 1 + (R() - 0.5) * 0.16), '-y');
  } else {
    for (let a = a0 + 0.06; a < a1 - 0.3; a += 0.9) { const b = Math.min(a1 - 0.06, a + 0.84); box(a, b, 0.18, 0.2, -0.014, 0, shade(T.front, 0.78), '-y'); box(a, b, H - 0.16, H - 0.14, -0.014, 0, shade(T.front, 0.78), '-y'); box(a, a + 0.02, 0.18, H - 0.14, -0.014, 0, shade(T.front, 0.78), '-y'); box(b - 0.02, b, 0.18, H - 0.14, -0.014, 0, shade(T.front, 0.78), '-y'); }
  }
  box(a0 - 0.03, a1 + 0.03, H - 0.05, H, -0.05, D + 0.02, T.top);
  box(a0, a1, H - 0.2, H - 0.17, D, D + 0.18, shade(T.top, 0.8));   // mensolina di servizio dietro
  if (o.rail) { K.rod(a0 + 0.1, a1 - 0.1, 0.2, -0.2, 0.022, '#c9a24a'); for (let a = a0 + 0.3; a < a1 - 0.1; a += 1.2) box(a - 0.015, a + 0.015, 0.1, 0.2, -0.2, 0, '#b08a3a'); }
}
// mobile basso contro il muro dietro il bancone (sotto la macchina del caffè), con le ante; sopra specchio e mensole
function backbar(room, K, T, R, a0, a1, o = {}) {
  const { box } = K, top = 0.92, D = 0.5, h = room.h;
  box(a0, a1, 0, top - 0.04, 0, D, shade(T.wood, 1.1), '-y'); box(a0 - 0.01, a1 + 0.01, top - 0.04, top, -0.02, D, T.top);
  for (let a = a0 + 0.05; a < a1 - 0.3; a += 0.6) { const b = Math.min(a1 - 0.05, a + 0.55); box(a, b, 0.08, top - 0.1, -0.012, 0, shade(T.wood, 0.92), '-y'); box(b - 0.08, b - 0.06, 0.45, 0.6, -0.03, -0.012, '#b8b4aa', '-y'); }
  const y1 = Math.min(h - 0.6, 2.55); if (o.bare) return;
  box(a0 + 0.05, a1 - 0.05, 1.02, y1, D - 0.02, D, o.mirror || '#b9c4c8', '-y');   // specchio
  box(a0, a1, y1, y1 + 0.08, D - 0.12, D, shade(T.wood, 0.9), '-y'); for (const a of [a0, a1 - 0.05]) box(a, a + 0.05, top, y1, D - 0.12, D, shade(T.wood, 0.9), '-y');
  const ys = [1.4, 1.78, 2.16].filter((y) => y < y1 - 0.32);
  for (const y of ys) {
    box(a0 + 0.05, a1 - 0.05, y - 0.02, y, D - 0.26, D - 0.02, '#cfd8da'); room.L.box(...lb(K, a0 + 0.06, a1 - 0.06, y - 0.03, y - 0.02, D - 0.06, D - 0.03), '#fff1d6', '+y');
    if (o.kind === 'jars') for (let a = a0 + 0.14; a < a1 - 0.12; a += 0.21 + R() * 0.05) jar(K, a, y, D - 0.14, R);
    else for (let a = a0 + 0.12; a < a1 - 0.1; a += 0.085 + R() * 0.05) bottle(K, a, y, D - 0.14 + (R() - 0.5) * 0.06, R);
  }
}
const rectK = (K, b0, b1, q0, q1) => { const [x0, z0] = K.P(b0, q0), [x1, z1] = K.P(b1, q1); return [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]; };
const lb = (K, b0, b1, y0, y1, q0, q1) => { const [x0, z0] = K.P(b0, q0), [x1, z1] = K.P(b1, q1); return [Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1)]; };
const GLASS = ['#2f5a2a', '#5a3a14', '#7a2a1a', '#c9b37a', '#284a2e', '#3a2a1a', '#8a1c2a', '#d8d2b0', '#1f3f2a', '#b8862a', '#a8c8d0'];
const LABEL = ['#efe6d0', '#d8c9a0', '#f4f4f0', '#c9302c', '#e8d48a', '#1f1f22', '#2f4f6b'];
function bottle(K, a, y, q, R, s = 1) {   // corpo, spalla, collo, etichetta
  const c = pick(R, GLASS), r = (0.03 + R() * 0.014) * s, h = (0.19 + R() * 0.11) * s;
  K.cyl(a, y + h / 2, q, r, h, c, 7); K.cyl(a, y + h + 0.02 * s, q, r, 0.04 * s, c, 7, 0.013 * s); K.cyl(a, y + h + 0.07 * s, q, 0.012 * s, 0.06 * s, c, 5);
  K.cyl(a, y + h * 0.42, q, r + 0.002, h * 0.34, pick(R, LABEL), 7);
}
function jar(K, a, y, q, R) {   // barattolo di caramelle o biscotti col tappo
  const c = pick(R, ['#e86a8a', '#f2c94c', '#7fcfc4', '#c9302c', '#8a5a3a', '#f4f0e8', '#6a8ad0']);
  K.cyl(a, y + 0.11, q, 0.075, 0.22, shade(c, 1.05), 10); K.cyl(a, y + 0.235, q, 0.07, 0.03, '#d8d4cc', 10);
}
// macchina del caffè sul mobile (fronte verso il barista), col macinino; tazzine sopra a scaldare
function coffee(room, K, a, R, col) {
  const { box } = K, y = 0.92, c = col || pick(R, ['#b8312a', '#1f1f22', '#e8e2d4', '#2f4f6b']);
  box(a - 0.42, a + 0.42, y, y + 0.08, 0.02, 0.46, '#2a2a2c'); box(a - 0.4, a + 0.4, y + 0.08, y + 0.48, 0.04, 0.46, '#c3c8cc'); box(a - 0.4, a + 0.4, y + 0.16, y + 0.4, 0.035, 0.05, c);
  box(a - 0.42, a + 0.42, y + 0.48, y + 0.52, 0.03, 0.47, '#9aa0a6');
  for (let i = -1; i <= 1; i++) { const b = a + i * 0.24; K.cyl(b, y + 0.2, -0.01, 0.038, 0.06, '#9aa0a6', 10); box(b - 0.012, b + 0.012, y + 0.16, y + 0.19, -0.16, -0.02, '#1c1c1e'); K.cyl(b, y + 0.12, 0.0, 0.026, 0.035, '#f4f2ee', 8); }
  for (let i = 0; i < 9; i++) K.cyl(a - 0.32 + (i % 5) * 0.16, y + 0.55 + Math.floor(i / 5) * 0.05, 0.16 + (i % 2) * 0.12, 0.03, 0.05, '#f6f4ef', 8);   // tazzine
  const g = a + 0.66; box(g - 0.1, g + 0.1, y, y + 0.25, 0.12, 0.34, '#2a2a2c'); K.cyl(g, y + 0.36, 0.23, 0.09, 0.2, '#6a4a2a', 10, 0.11);   // macinino coi chicchi
}
// vetrinetta sul bancone (dalla parte dei clienti): vetri, lampadina, dolci o panini sui ripiani
function showcase(room, K, a0, a1, H, R, kind = 'pastry') {
  const { box } = K, q0 = 0.03, q1 = 0.5, y1 = H + 0.46;
  box(a0, a1, H, H + 0.02, q0, q1, '#9aa0a6');
  for (const [b0, b1] of [[q0, q0 + 0.025], [q1 - 0.07, q1]]) box(a0, a1, y1 - 0.025, y1, b0, b1, '#9aa0a6');   // solo i listelli: il piano è di vetro
  for (const a of [a0, a1 - 0.025]) box(a, a + 0.025, H, y1, q0, q1, '#9aa0a6');
  room.L.box(...lb(K, a0 + 0.04, a1 - 0.04, y1 - 0.03, y1 - 0.025, q1 - 0.065, q1 - 0.01), '#fff6e0', '-y');
  const [cx, cz] = K.P((a0 + a1) / 2, q0); room.glass(cx, H + 0.23, cz, a1 - a0 - 0.05, 0.42, false, K.ry);
  const [tx, tz] = K.P((a0 + a1) / 2, (q0 + q1) / 2); room.glass(tx, y1 + 0.002, tz, ...(K.ax === 'x' ? [a1 - a0, q1 - q0] : [q1 - q0, a1 - a0]), true);
  box(a0 + 0.03, a1 - 0.03, H + 0.24, H + 0.255, q0 + 0.12, q1 - 0.02, '#dfe4e6');   // ripiano di vetro
  for (const [y, q] of [[H + 0.02, 0.18], [H + 0.255, 0.34]]) for (let a = a0 + 0.12; a < a1 - 0.1; a += 0.16 + R() * 0.04) treat(K, a, y, q + (R() - 0.5) * 0.05, R, kind);
}
// un dolce o un panino: cornetto, bignè, crostatina, torta, pizzetta, tramezzino
function treat(K, a, y, q, R, kind) {
  const r = R();
  if (kind === 'sandwich') { const c = pick(R, ['#e6d2a8', '#d9b57a']); K.box(a - 0.06, a + 0.06, y, y + 0.05, q - 0.05, q + 0.05, c); K.box(a - 0.061, a + 0.061, y + 0.022, y + 0.032, q - 0.051, q + 0.051, pick(R, ['#5f8f3a', '#d9534f', '#f2d16b', '#e8b4a0'])); return; }
  if (r < 0.35) { K.box(a - 0.07, a + 0.07, y, y + 0.045, q - 0.03, q + 0.03, '#d9a04a'); K.box(a - 0.05, a + 0.05, y + 0.045, y + 0.06, q - 0.022, q + 0.022, '#c98a3a'); }   // cornetto
  else if (r < 0.55) { for (let i = 0; i < 3; i++) K.cyl(a - 0.04 + i * 0.04, y + 0.022, q + (i % 2) * 0.03 - 0.015, 0.022, 0.044, pick(R, ['#d9a04a', '#5a3420', '#f2e6d0']), 8); }   // bignè
  else if (r < 0.8) { K.cyl(a, y + 0.015, q, 0.055, 0.03, '#d9a04a', 10); K.cyl(a, y + 0.032, q, 0.045, 0.006, pick(R, ['#c9302c', '#f2c94c', '#5a3420', '#e86a8a', '#6a2a6a']), 10); }   // crostatina
  else { K.cyl(a, y + 0.05, q, 0.08, 0.1, pick(R, ['#f4ead8', '#5a3420', '#e8b4c0', '#f2e6b0']), 12); K.cyl(a, y + 0.103, q, 0.075, 0.008, pick(R, ['#c9302c', '#ffffff', '#3a2216', '#f2c94c']), 12); }   // torta
}
// spine della birra sul bancone: colonnina d'ottone, rubinetti, vaschetta
function taps(room, K, a, H, n = 3) {
  const { box } = K; box(a - 0.06 - n * 0.1, a + 0.06 + n * 0.1, H, H + 0.02, 0.18, 0.36, '#8a8d91');
  for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.2; K.cyl(b, H + 0.22, 0.27, 0.03, 0.42, '#c9a24a', 10); box(b - 0.01, b + 0.01, H + 0.33, H + 0.38, 0.17, 0.27, '#c9a24a'); box(b - 0.014, b + 0.014, H + 0.38, H + 0.5, 0.17, 0.2, '#1f1f22'); K.cyl(b, H + 0.47, 0.18, 0.02, 0.1, ['#c9302c', '#2f4f6b', '#d9a04a', '#3d6b3a'][i % 4], 6); }
}
// registratore di cassa (fronte verso il commesso, schermo verso il cliente)
function register(room, K, a, H) { const { box } = K; box(a - 0.18, a + 0.18, H, H + 0.12, 0.2, 0.5, '#2a2a2c'); box(a - 0.16, a + 0.16, H + 0.12, H + 0.32, 0.4, 0.44, '#1c1c1e'); room.L.box(...lb(K, a - 0.14, a + 0.14, H + 0.14, H + 0.3, 0.395, 0.4), '#6ab0d8', '+y'); }
// frigo delle bibite contro un muro: vetro, ripiani accesi con bottiglie e lattine colorate, testata col colore del locale
function fridge(room, K, a, R, acc) {
  const { box } = K, w = 0.36, D = 0.62;
  box(a - w, a + w, 0, 1.95, 0.02, D, '#e8e8e6'); box(a - w, a + w, 1.75, 1.95, -0.01, 0.02, acc || '#c9302c', '-y');
  room.L.box(...lb(K, a - w + 0.05, a + w - 0.05, 0.12, 1.7, 0.56, 0.58), '#e8f2f4', '+y');
  for (const y of [0.15, 0.55, 0.95, 1.35]) { box(a - w + 0.05, a + w - 0.05, y - 0.012, y, 0.1, 0.56, '#c9d0d4'); for (let b = a - w + 0.1; b < a + w - 0.08; b += 0.095) { const c = pick(R, ['#c9302c', '#f2c94c', '#3d8a3a', '#2f6db5', '#e07a2a', '#f4f4f0', '#8a1c2a']); K.cyl(b, y + 0.09, 0.3, 0.032, 0.18, c, 7); } }
  const [gx, gz] = K.P(a, 0.01); room.glass(gx, 0.93, gz, 2 * w - 0.06, 1.62, false, K.ry);
  for (const b of [a - w + 0.015, a + w - 0.015]) box(b - 0.015, b + 0.015, 0.1, 1.75, -0.02, 0.02, '#9aa0a6');
  box(a + w - 0.1, a + w - 0.07, 0.7, 1.2, -0.06, -0.02, '#9aa0a6');
  K.solid(a - w, a + w, 0, D, 1.95);
}

// ---- tele disegnate: lavagna col listino (dallo stesso elenco del menu), menu accesi del fast food, quadri, bersaglio
function slate(list, title, o = {}) {
  const W = 512, n = list.length, H = Math.round(W * (0.36 + n * 0.1)), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = o.bg || '#1f2a26'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.03})`; g.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 30, 1 + Math.random() * 3); }   // gesso passato
  g.strokeStyle = o.frame || '#6b4a30'; g.lineWidth = 22; g.strokeRect(11, 11, W - 22, H - 22);
  g.fillStyle = o.fg || '#f2efe6'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = 'italic 700 54px Georgia, serif'; g.fillText(title, W / 2, 78);
  g.fillStyle = o.acc || '#f2c94c'; g.fillRect(W / 2 - 90, 112, 180, 4);
  list.forEach(([t, p], i) => {
    const y = 160 + i * 51.2; g.font = 'italic 600 34px Georgia, serif'; g.textAlign = 'left'; g.fillStyle = o.fg || '#f2efe6';
    let fs = 34; while (g.measureText(t).width > W - 190 && fs > 20) { fs -= 2; g.font = `italic 600 ${fs}px Georgia, serif`; }
    g.fillText(t, 44, y); const tw = g.measureText(t).width; g.textAlign = 'right'; g.font = '700 34px Georgia, serif'; g.fillStyle = o.acc || '#f2c94c'; g.fillText(p + ' €', W - 44, y);
    g.fillStyle = 'rgba(242,239,230,.45)'; for (let x = 52 + tw; x < W - 120; x += 12) g.fillRect(x, y + 8, 4, 3);
  });
  return c;
}
function fastBoard(list, acc, bg) {   // menu acceso: una casella per piatto, col disegno e il prezzo
  const n = list.length, W = 360 * n, H = 300, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  list.forEach(([t, p], i) => {
    const x0 = i * 360; g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x0 + 10, 10, 340, H - 20);
    const cx = x0 + 180, cy = 118, k = t.toLowerCase();
    if (/patat/.test(k)) { g.fillStyle = '#f2c94c'; for (let j = 0; j < 9; j++) g.fillRect(cx - 52 + j * 12, cy - 70 + (j % 3) * 9, 9, 70); g.fillStyle = '#e8343a'; g.beginPath(); g.moveTo(cx - 62, cy - 20); g.lineTo(cx + 62, cy - 20); g.lineTo(cx + 48, cy + 58); g.lineTo(cx - 48, cy + 58); g.fill(); }
    else if (/bibit/.test(k)) { g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(cx - 42, cy - 52); g.lineTo(cx + 42, cy - 52); g.lineTo(cx + 32, cy + 62); g.lineTo(cx - 32, cy + 62); g.fill(); g.fillStyle = acc; g.fillRect(cx - 38, cy - 10, 76, 26); g.fillStyle = '#d32f2f'; g.fillRect(cx + 6, cy - 95, 8, 46); }
    else {   // panino (col menu anche patatine e bibita accanto)
      if (/menu/.test(k)) { g.fillStyle = '#f2c94c'; for (let j = 0; j < 5; j++) g.fillRect(cx + 70 + j * 9, cy - 20, 7, 50); g.fillStyle = '#e8343a'; g.fillRect(cx + 64, cy + 4, 56, 50); g.fillStyle = '#f4f4f0'; g.fillRect(cx - 132, cy - 30, 50, 86); }
      g.fillStyle = '#d99a4a'; g.beginPath(); g.ellipse(cx, cy - 22, 70, 36, 0, Math.PI, 0); g.fill(); g.fillStyle = '#5fae3a'; g.fillRect(cx - 74, cy - 24, 148, 10); g.fillStyle = '#6a3a20'; g.fillRect(cx - 70, cy - 14, 140, 20); g.fillStyle = '#f2c94c'; g.fillRect(cx - 72, cy + 6, 144, 7); g.fillStyle = '#d99a4a'; g.fillRect(cx - 68, cy + 13, 136, 22);
    }
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 40px Arial, sans-serif'; g.fillText(t.toUpperCase(), cx, 222);
    g.fillStyle = acc; g.font = '900 46px Arial, sans-serif'; g.fillText(p + ' €', cx, 268);
  });
  return c;
}
function seascape(R) {   // quadro: il mare, la costa con le case colorate, una barca
  const W = 256, H = 192, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), hz = H * (0.42 + R() * 0.15);
  const sk = g.createLinearGradient(0, 0, 0, hz); sk.addColorStop(0, pick(R, ['#6fa8d8', '#e8a070', '#8ab8d8', '#c9b8e0'])); sk.addColorStop(1, '#f4e8d0'); g.fillStyle = sk; g.fillRect(0, 0, W, hz);
  const sea = g.createLinearGradient(0, hz, 0, H); sea.addColorStop(0, '#3a7aa8'); sea.addColorStop(1, '#1f4a6a'); g.fillStyle = sea; g.fillRect(0, hz, W, H - hz);
  const left = R() < 0.5; g.fillStyle = '#5a7a3a'; g.beginPath(); g.moveTo(left ? 0 : W, hz - 60); g.quadraticCurveTo(left ? 90 : W - 90, hz - 40, left ? 150 : W - 150, hz + 4); g.lineTo(left ? 0 : W, hz + 4); g.fill();
  for (let i = 0; i < 9; i++) { const x = left ? 6 + i * 14 : W - 20 - i * 14, h = 14 + R() * 16, y = hz + 2 - h - (8 - i) * 3; g.fillStyle = pick(R, ['#e8b04a', '#d9634a', '#f0d8a0', '#e88a5a', '#c94a3a', '#f4e0c0']); g.fillRect(x, y, 12, h); g.fillStyle = '#3a4a3a'; g.fillRect(x + 3, y + 4, 3, 4); }
  const bx = left ? 180 + R() * 40 : 40 + R() * 40, by = hz + 22 + R() * 20; g.fillStyle = '#f4f0e8'; g.beginPath(); g.moveTo(bx, by - 34); g.lineTo(bx, by - 2); g.lineTo(bx + 22, by - 2); g.fill(); g.fillStyle = '#7a3a2a'; g.fillRect(bx - 14, by - 2, 40, 7);
  g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 40; i++) g.fillRect(R() * W, hz + 6 + R() * (H - hz), 6 + R() * 10, 1);
  return c;
}
function dartboard() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#1c1c1e'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 20; i++) { const a0 = i * Math.PI / 10, a1 = a0 + Math.PI / 10; for (const [r, c1, c2] of [[58, '#2a6a3a', '#b8312a'], [50, '#1c1c1e', '#efe6d0'], [32, '#2a6a3a', '#b8312a'], [28, '#1c1c1e', '#efe6d0']]) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, r, a0, a1); g.fill(); } }
  g.fillStyle = '#2a6a3a'; g.beginPath(); g.arc(64, 64, 7, 0, 7); g.fill(); g.fillStyle = '#b8312a'; g.beginPath(); g.arc(64, 64, 3.5, 0, 7); g.fill();
  return c;
}
function frame(room, x, y, z, w, h, side, col) {   // cornice di un quadro sul muro (side: ±1 fianchi, 'b' fondo)
  const B = room.B, t = 0.05, e = 0.035;
  if (side === 'b') { const zz = room.d; B.box(x - w / 2 - t, x + w / 2 + t, y + h / 2, y + h / 2 + t, zz - e, zz, col); B.box(x - w / 2 - t, x + w / 2 + t, y - h / 2 - t, y - h / 2, zz - e, zz, col); B.box(x - w / 2 - t, x - w / 2, y - h / 2, y + h / 2, zz - e, zz, col); B.box(x + w / 2, x + w / 2 + t, y - h / 2, y + h / 2, zz - e, zz, col); }
  else { const xx = side * room.hw, x0 = Math.min(xx, xx - side * e), x1 = Math.max(xx, xx - side * e); B.box(x0, x1, y + h / 2, y + h / 2 + t, z - w / 2 - t, z + w / 2 + t, col); B.box(x0, x1, y - h / 2 - t, y - h / 2, z - w / 2 - t, z + w / 2 + t, col); B.box(x0, x1, y - h / 2, y + h / 2, z - w / 2 - t, z - w / 2, col); B.box(x0, x1, y - h / 2, y + h / 2, z + w / 2, z + w / 2 + t, col); }
}
function picture(room, c, x, y, z, w, h, side, col) {
  frame(room, x, y, z, w, h, side, col);
  if (side === 'b') canvasPanel(room, c, x, y, room.d - 0.02, w, h, [0, 0, -1]); else canvasPanel(room, c, side * (room.hw - 0.02), y, z, w, h, [-side, 0, 0]);
}

// ---- forno a legna: base di mattoni, cupola a mosaico, bocca ad arco che brilla, canna fumaria, legna accanto
function oven(room, x, z, a, R, tile) {
  const B = room.B, r = 0.85, base = 1.0, fx = Math.sin(a), fz = Math.cos(a);
  addGeo(B, new THREE.CylinderGeometry(r + 0.12, r + 0.12, base, 20, 1).translate(x, base / 2, z), '#9a4a2a', 0.18, R);
  addGeo(B, new THREE.CylinderGeometry(r + 0.18, r + 0.18, 0.08, 20, 1).translate(x, base + 0.04, z), '#d8d2c4', 0.05, R);
  addGeo(B, new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1).translate(x, base + 0.08, z), tile, 0.3, R);
  // l'imboccatura: un arco di mattoni che sporge davanti alla cupola, e dentro la brace
  const mx = x + fx * (r - 0.12), mz = z + fz * (r - 0.12), m = new THREE.Group();
  const arch = new THREE.Shape(); arch.moveTo(-0.38, 0); arch.lineTo(0.38, 0); arch.lineTo(0.38, 0.36); arch.absarc(0, 0.36, 0.38, 0, Math.PI, false); arch.lineTo(-0.38, 0);
  const mouth = (P) => { P.moveTo(-0.24, 0); P.lineTo(0.24, 0); P.lineTo(0.24, 0.26); P.absarc(0, 0.26, 0.24, 0, Math.PI, false); P.lineTo(-0.24, 0); return P; };
  arch.holes.push(mouth(new THREE.Path())); const hole = mouth(new THREE.Shape());
  addGeo(B, new THREE.ExtrudeGeometry(arch, { depth: 0.3, bevelEnabled: false, curveSegments: 8 }).rotateY(a).translate(mx, base + 0.08, mz), '#8a3a22', 0.25, R);
  const glow = new THREE.ShapeGeometry(hole, 8), gp = glow.attributes.position, gc = [];
  for (let i = 0; i < gp.count; i++) { const k = clamp(gp.getY(i) / 0.5, 0, 1); gc.push(1.0, 0.75 - 0.45 * k, 0.25 - 0.2 * k); }   // giallo in basso, arancio in alto
  glow.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); glow.rotateY(a).translate(mx + fx * 0.05, base + 0.08, mz + fz * 0.05);
  const gm = new THREE.Mesh(glow, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); room.group.add(gm); room.own.push(gm.material);
  B.cyl(x - fx * 0.2, room.h - (room.h - base - 0.8) / 2, z - fz * 0.2, 0.12, room.h - base - 0.8, '#8a8d91', false, 10);   // canna fumaria
  const sx = Math.cos(a), sz = -Math.sin(a);   // legna accanto
  const lx = x + sx * (r + 0.45), lz = z + sz * (r + 0.45);   // una catasta di ciocchi (lungo z)
  for (let i = 0; i < 9; i++) { const k = i % 4, row = Math.floor(i / 4); B.cyl(lx + (k - 1.5 + row * 0.5) * 0.13, 0.07 + row * 0.12, lz, 0.06, 0.55, pick(R, ['#6a4a2a', '#7a5636', '#5a3a1f']), true, 7); }
  room.round(x, z, r + 0.2);
  room.lamps.push({ x: mx + fx * 0.5, y: base + 0.3, z: mz + fz * 0.5, R: 3.6, I: 0.9, r: 1.0, g: 0.5, b: 0.18, k: 0.05, a: true, fl: 1 });
}

// ---- posti a sedere. Tavoli con le sedie nella sala, lontano dalla porta, dal passaggio verso il bancone e dagli ingombri
// riservati (room.res); ogni sedia è un posto per un cliente: { x, z, a (verso dove guarda), seat, t (il suo tavolo) }
function seating(room, R, T, o) {
  const { hw, d } = room, out = [], placed = [], kind = o.kind;
  const segD = (px, pz, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
  const rectD = (px, pz, [x0, z0, x1, z1]) => Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(z0 - pz, 0, pz - z1));
  const ok = (cs) => cs.every(([x, z, r]) => x - r > -hw + 0.12 && x + r < hw - 0.12 && z - r > 0.25 && z + r < d - 0.12 && !(Math.abs(x) < 1.2 + r && z < 1.9 + r)
    && o.paths.every((s) => segD(x, z, s) > r + 0.62) && room.res.every((q) => rectD(x, z, q) > r + 0.5) && placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > r + pr + 0.62));
  const cw = kind === 'dine' ? 2.25 : 2.0, cd = kind === 'dine' ? 2.25 : 1.75, xs = [], zs = [];
  for (let x = -hw + cw / 2 + 0.2; x < hw - cw / 2; x += cw) xs.push(x);
  for (let z = d - cd / 2 - 0.25; z > 0.8; z -= cd) zs.push(z);
  const shift = (hw * 2 - 0.4 - xs.length * cw) / 2; let n = 0;
  for (const z of zs) for (const x0 of xs) {
    if (n >= o.max || R() > o.dense) continue;
    const x = x0 + shift, four = kind === 'dine' && R() < 0.6, along = R() < 0.5, L = [];
    const tr = kind === 'dine' ? (four ? 0.42 : 0.36) : 0.33 + R() * 0.05, cr = tr + 0.25;
    const dirs = kind === 'dine' ? (four ? [0, 1, 2, 3] : along ? [1, 3] : [0, 2]) : R() < 0.25 ? [0, 1.33, 2.67] : along ? [1, 3] : [0, 2];
    for (const q of dirs) { const t = q * Math.PI / 2; L.push([x + Math.sin(t) * cr, z + Math.cos(t) * cr, 0.26, t + Math.PI]); }
    const cs = [[x, z, kind === 'dine' ? tr * 1.42 : tr], ...L];
    if (!ok(cs)) continue;
    n++; placed.push(...cs.map(([a, b, r]) => [a, b, r]));
    const tb = { x, z, r: tr, seats: [] };
    if (kind === 'dine') table(room, x, z, { square: true, s: tr, c: T.wood, leg: shade(T.wood, 0.7), cloth: o.cloth, check: o.check });
    else table(room, x, z, { r: tr, c: T.tableTop || T.top, leg: '#2a2a2c', top: 0.74 });
    for (const [cx, cz, , a] of L) { chair(room, cx, cz, a, { kind: o.chair, c: T.chair, leg: o.chair === 'wood' ? shade(T.chair, 0.75) : undefined }); const s = { x: cx - Math.sin(a) * 0.04, z: cz - Math.cos(a) * 0.04, a, seat: SIT(0.46), t: tb }; tb.seats.push(s); out.push(s); }
    if (kind === 'dine') setting(room, tb, R);
  }
  return out;
}
// coperti sulla tovaglia: piatto, posate, bicchiere davanti a ogni sedia; al centro olio e una bottiglia d'acqua
function setting(room, tb, R) {
  const B = room.B, y = 0.756;
  for (const s of tb.seats) {
    const fx = Math.sin(s.a), fz = Math.cos(s.a), px = tb.x - fx * (tb.r - 0.17), pz = tb.z - fz * (tb.r - 0.17), sx = fz, sz = -fx;
    B.cyl(px, y + 0.006, pz, 0.12, 0.012, '#f8f6f2', false, 16);
    for (const k of [-1, 1]) B.box(Math.min(px + sx * k * 0.16, px + sx * k * 0.17), Math.max(px + sx * k * 0.16, px + sx * k * 0.17) + 0.012 * Math.abs(fz), y, y + 0.005, Math.min(pz + sz * k * 0.16, pz + sz * k * 0.17) - 0.08 * Math.abs(fz), Math.max(pz + sz * k * 0.16, pz + sz * k * 0.17) + 0.08 * Math.abs(fz) + 0.012 * Math.abs(fx), '#c9ccd0');
    B.cyl(px - fx * 0.15 + sx * 0.12, y + 0.05, pz - fz * 0.15 + sz * 0.12, 0.03, 0.1, '#dfe9ee', false, 8);
  }
  B.cyl(tb.x, y + 0.13, tb.z, 0.04, 0.26, '#a8c8d0', false, 8); B.cyl(tb.x + 0.08, y + 0.08, tb.z + 0.05, 0.025, 0.16, '#6a7a2a', false, 7);
}
// panche a separé contro un fianco: due panche con lo schienale alto e un tavolo in mezzo, perpendicolari al muro
function booths(room, side, z0, z1, T, R, o = {}) {
  const B = room.B, hw = room.hw, L = o.len ?? 1.55, x0 = side * hw, x1 = side * (hw - L), seats = [], up = T.chair, wood = T.wood;
  const bx = (a, b, ...r) => B.box(Math.min(a, b), Math.max(a, b), ...r);
  for (let z = z0; z + 1.85 <= z1; z += 1.9) {
    const tz = z + 0.925;
    for (const [q, f] of [[z, 1], [z + 1.85, -1]]) {   // panca: seduta imbottita e schienale alto, chi siede guarda verso il tavolo (f)
      const zb = q, zs = q + f * 0.55;
      bx(x0, x1, 0, 0.4, Math.min(zb, zs), Math.max(zb, zs), shade(wood, 1.1)); bx(x0, x1, 0.4, 0.47, Math.min(zb + f * 0.08, zs), Math.max(zb + f * 0.08, zs), up);
      bx(x0, x1, 0.47, 1.12, Math.min(zb, zb + f * 0.12), Math.max(zb, zb + f * 0.12), up); bx(x0, x1, 1.12, 1.16, Math.min(zb, zb + f * 0.14), Math.max(zb, zb + f * 0.14), shade(wood, 0.9));
      room.solid(Math.min(x0, x1), Math.min(zb, zs), Math.max(x0, x1), Math.max(zb, zs), 1.16);
    }
    bx(x0 - side * 0.02, x1 + side * 0.1, 0.71, 0.75, tz - 0.36, tz + 0.36, o.top || T.top); B.cyl(side * (hw - L / 2 + 0.05), 0.36, tz, 0.05, 0.7, '#2a2a2c', false, 8); B.box(side * (hw - L / 2 + 0.05) - 0.25, side * (hw - L / 2 + 0.05) + 0.25, 0, 0.02, tz - 0.2, tz + 0.2, '#2a2a2c', '-y');
    room.solid(Math.min(x0, x1 + side * 0.1), tz - 0.36, Math.max(x0, x1 + side * 0.1), tz + 0.36, 0.75);
    const tb = { x: side * (hw - L / 2), z: tz, r: 0.36, seats: [] };
    for (const [q, f] of [[z, 1], [z + 1.85, -1]]) for (const k of [0.42, 1.08]) if (k < L - 0.3) { const s = { x: side * (hw - k), z: q + f * 0.3, a: f > 0 ? 0 : Math.PI, seat: SIT(0.47), t: tb, booth: true }; tb.seats.push(s); seats.push(s); }
    room.res.push([Math.min(x0, x1) - 0.05, z, Math.max(x0, x1) + 0.05, z + 1.85]);
  }
  return seats;
}

// mensola lungo un fianco (side ±1) da z0 a z1, alta come un bancone, con gli sgabelli davanti: un posto per ogni sgabello,
// seduti verso il muro; sopra, una striscia di specchio
function ledge(room, side, z0, z1, T, R) {
  const B = room.B, hw = room.hw, xw = side * hw, xf = side * (hw - 0.34), y = 1.06, seats = [];
  if (z1 - z0 < 1.3) return seats;
  const bx = (a, b, ...r) => B.box(Math.min(a, b), Math.max(a, b), ...r);
  bx(xw, xf, y - 0.04, y, z0, z1, T.tableTop || T.top); bx(xf, xf + side * 0.03, y - 0.09, y, z0, z1, shade(T.wood, 0.9));
  for (let z = z0 + 0.25; z < z1 - 0.1; z += Math.max(0.9, (z1 - z0 - 0.5) / Math.max(1, Math.round((z1 - z0 - 0.5) / 1.2)))) bx(xw, side * (hw - 0.26), y - 0.3, y - 0.04, z - 0.02, z + 0.02, '#3a3c40');   // mensole di ferro
  bx(xw, side * (hw - 0.015), y + 0.25, y + 0.75, z0 + 0.1, z1 - 0.1, '#b9c4c8');   // specchio
  room.solid(Math.min(xw, xf), z0, Math.max(xw, xf), z1, y); room.res.push([Math.min(xw, xf) - 0.1, z0 - 0.3, Math.max(xw, xf) + 0.1, z1 + 0.3]);
  const n = Math.max(1, Math.floor((z1 - z0) / 0.7)), st = (z1 - z0) / n, sx = side * (hw - 0.62);
  for (let i = 0; i < n; i++) { const z = z0 + st * (i + 0.5); stool(room, sx, z, { c: T.chair }); seats.push({ x: sx, z, a: side > 0 ? Math.PI / 2 : -Math.PI / 2, seat: PERCH(0.74), bar: true }); }
  room.res.push([Math.min(sx, xf) - 0.3, z0 - 0.3, Math.max(sx, xf) + 0.3, z1 + 0.3]);
  return seats;
}

// ---- le persone: il commesso con la divisa del locale e i clienti
const OUTFIT = {
  bar: (R) => { const sh = pick(R, ['#f4f2ec', '#1f1f22', '#2f4f6b', '#f4f2ec']); return { colors: { shirt: sh, pants: '#1f2026', shoe: '#1d1d1f' }, extra: [apron(pick(R, ['#2a2a2c', '#5a3d26', '#7a1f1f'])), ...(sh === '#f4f2ec' && R() < 0.6 ? [sleeves(sh)] : [])], kind: 'barista' }; },
  pastry: (R) => ({ colors: { shirt: '#f6f4ee', pants: '#2a2a30', shoe: '#eeeeea' }, extra: [apron(pick(R, ['#e8a0b4', '#9fd3c0', '#f2d48a'])), hat('paper', '#f6f4ee')], kind: 'pasticcere' }),
  pub: (R) => ({ colors: { shirt: pick(R, ['#1f1f22', '#3a2a20', '#2f4a3a', '#5a2420']), pants: '#2b3140', shoe: '#3a2a1e' }, extra: [apron('#26190f', true)], kind: 'barista' }),
  rist: () => ({ colors: { shirt: '#f6f5f0', pants: '#18181c', shoe: '#111113' }, extra: [sleeves('#f6f5f0'), vest('#18181c'), bowtie()], kind: 'cameriere' }),
  pizza: () => ({ colors: { shirt: '#f6f5f0', pants: '#2a2a30', shoe: '#1d1d1f' }, extra: [sleeves('#f6f5f0'), apron('#f2f0ea'), hat('paper', '#f6f5f0')], kind: 'pizzaiolo' }),
  fast: (R, T) => ({ colors: { shirt: T.band, pants: '#1f2430', shoe: '#1d1d1f' }, extra: [hat('cap', T.acc), apron('#1f2430', true)], kind: 'commesso' }),
  gelato: (R, T) => ({ colors: { shirt: '#f6f5f0', pants: '#2a2a30', shoe: '#eeeeea' }, extra: [apron(T.band), hat('paper', T.band)], kind: 'gelataio' }),
  cook: () => ({ colors: { shirt: '#f6f6f2', pants: '#2a2a30', shoe: '#1d1d1f' }, extra: [sleeves('#f6f6f2'), apron('#f2f0ea'), hat('toque', '#ffffff')], kind: 'cuoco' }),
};
function guest(R, o) {   // un cliente adulto qualunque
  const woman = R() < 0.5, C = { skin: pick(R, SKIN), hair: pick(R, HAIR), shirt: pick(R, TOPS), pants: pick(R, PANTS), shoe: pick(R, SHOES) }, extra = [];
  if (woman && R() < 0.75) extra.push(hairLong); if (woman && !o.seat && R() < 0.45) extra.push(skirt(pick(R, SKIRT), R() < 0.5 ? '#2a2422' : null));
  if (!woman && R() < 0.12) C.hair = C.skin;   // calvo
  if (R() < 0.3) extra.push(sleeves(C.shirt));
  return new Person(Object.assign({ kind: 'cliente', R: rng(R() + ''), colors: C, extra, sex: woman ? 'f' : 'm', s: (woman ? 0.94 : 1.0) + (R() - 0.5) * 0.08, turn: 0 }, o));
}
const HOLD = { bar: ['cup', 'cup', 'glass'], pastry: ['cup', 'food'], pub: ['beer', 'beer', 'glass'], rist: ['wine', 'glass'], pizza: ['beer', 'wine', 'glass'], fast: ['glass', 'food'], gelato: ['cone', 'cone', 'cup'] };
// davanti a chi siede: il piatto col cibo, la tazzina col piattino, il vassoio
function plate(room, s, sty, R) {
  const B = room.B, t = s.t, fx = Math.sin(s.a), fz = Math.cos(s.a), y = 0.75, px = s.x + fx * (s.booth ? 0.42 : 0.47), pz = s.z + fz * (s.booth ? 0.42 : 0.47);
  if (Math.hypot(px - t.x, pz - t.z) > t.r + 0.25 && !s.booth) return;
  if (sty === 'pizza' && R() < 0.7) { B.cyl(px, y + 0.012, pz, 0.15, 0.012, '#f8f6f2', false, 16); B.cyl(px, y + 0.022, pz, 0.135, 0.01, '#d9a04a', false, 16); B.cyl(px, y + 0.028, pz, 0.115, 0.004, '#c9302c', false, 16); for (let i = 0; i < 4; i++) B.cyl(px + Math.sin(i * 1.7) * 0.06, y + 0.032, pz + Math.cos(i * 1.7) * 0.06, 0.018, 0.004, '#f4ead0', false, 6); }
  else if (sty === 'rist' || sty === 'pizza') { const c = pick(R, ['#e8c060', '#d9534f', '#c9a070', '#7aa04a']); B.cyl(px, y + 0.025, pz, 0.06, 0.03, c, false, 10); }
  else if (sty === 'fast') { B.box(px - 0.2, px + 0.2, y, y + 0.015, pz - 0.15, pz + 0.15, '#c9302c'); B.cyl(px - 0.05, y + 0.04, pz, 0.055, 0.05, '#d99a4a', false, 10); B.box(px + 0.07, px + 0.15, y + 0.015, y + 0.1, pz - 0.04, pz + 0.04, '#e8343a'); }
  else if (sty !== 'gelato') { B.cyl(px, y + 0.004, pz, 0.065, 0.008, '#f6f4ef', false, 12); if (R() < 0.5) { B.cyl(px + fz * 0.14, y + 0.01, pz - fx * 0.14, 0.08, 0.012, '#f6f4ef', false, 12); B.box(px + fz * 0.14 - 0.05, px + fz * 0.14 + 0.05, y + 0.016, y + 0.05, pz - fx * 0.14 - 0.03, pz - fx * 0.14 + 0.03, '#d9a04a'); } }
}

// ---- la stanza
export function buildFood(def, R) {
  const sty = STY[def.k] || 'bar', S = SPEC[sty], T = Object.assign({}, pick(R, THEME[sty])), F = pick(R, FLOOR[sty]);
  const w = Math.round(span(R, ...S.w) * 4) / 4, d = Math.round(span(R, ...S.d) * 4) / 4, h = Math.round(span(R, ...S.h) * 20) / 20, hw = w / 2;
  const mir = R() < 0.5 ? -1 : 1, X = (x) => x * mir, room = new Room({ w, d, h, door: def.w || 1.3 }), { B } = room, dw = room.dw;
  room.res = []; room.d = d;
  const dark = sty === 'pub', H = 1.08, list = foodList(def.k), name = def.n || KINDN[def.k] || 'Bar';
  room.floor(F[0], F[1], F[2] || F[1], R, F[0] === 'tiles' && F[1] !== (F[2] || F[1]) ? 0.4 : 0.5);
  const wy0 = dark ? 0.9 : 0.45, wy1 = Math.min(dark ? 2.3 : 2.55, h - 0.5);
  room.window(-hw + 0.5, -dw - 0.55, wy0, wy1); room.window(dw + 0.55, hw - 0.5, wy0, wy1);
  let buy, clerk, cA, stand = [], perch = [], seats = [], cook = null, farEnd = null;
  const paths = [];

  if (S.lay === 'side') {
    // ---- bancone lungo il fianco (lato mir): dal davanti (zA) fino al muro di fondo, con l'angolo che torna al muro
    const zA = Math.round(span(R, 1.5, 2.1) * 4) / 4, xf = X(hw - 1.85), K = run(room, 'z', xf, mir, zA, d), Kr = run(room, 'x', zA, 1, Math.min(xf, X(hw)), Math.max(xf, X(hw)));
    const kin = sty === 'pastry' ? 'pastry' : sty === 'pub' ? 'pub' : 'bar';
    room.walls(T.wall, T.band, dark ? 1.4 : sty === 'pastry' ? 1.1 : 1.0, { rail: dark ? shade(T.band, 0.75) : shade(T.band, 0.8), frame: dark ? '#2a1c12' : '#3b3e42', jamb: dark ? '#3a2618' : undefined });
    room.ceiling(dark ? '#2a221c' : shade(T.wall, 1.03)); room.outside(R);
    counter(room, K, T, R, { rail: sty !== 'pastry' }); counter(room, Kr, T, R, { rail: sty !== 'pastry' });
    room.solid(Math.min(xf, X(hw)), zA, Math.max(xf, X(hw)), d, 1.1); room.res.push([Math.min(xf, X(hw)), zA, Math.max(xf, X(hw)), d]);
    const scL = sty === 'pastry' ? Math.min(2.8, d - zA - 2.4) : 1.35;
    const zm = clamp(zA + scL + 0.95, zA + 1.6, d - 1.6);
    showcase(room, K, zA + 0.12, zA + 0.12 + scL, H, R, kin === 'pub' ? 'sandwich' : 'pastry');
    if (sty !== 'pastry' && R() < 0.5) showcase(room, Kr, Kr.a0 + 0.15, Kr.a1 - 0.25, H, R, 'sandwich');
    const Kb = wallK(room, mir, 0.5); backbar(room, Kb, T, R, zA + 0.66, d, { kind: sty === 'pastry' ? 'jars' : 'bottles', mirror: dark ? '#6a6458' : undefined });
    if (kin !== 'pub' || R() < 0.5) coffee(room, Kb, zm, R, sty === 'pub' ? '#1f1f22' : undefined);
    if (kin === 'pub') taps(room, K, zm + (R() < 0.5 ? 0.9 : -0.9), H, 3 + Math.floor(R() * 2));
    register(room, K, zm - 0.75, H);
    K.cyl(zm + 0.35, H + 0.004, 0.25, 0.07, 0.008, '#f6f4ef', 12); K.cyl(zm + 0.35, H + 0.035, 0.25, 0.032, 0.055, '#f6f4ef', 8);   // tazzina sul bancone
    board(room, name, X(hw - 0.012), h - 0.36, (zA + 0.6 + d) / 2, Math.min(d - zA - 1.2, 3.6), 0.42, [-mir, 0, 0], { bg: dark ? '#1c140e' : shade(T.band, 0.9), fg: dark ? '#e9c46a' : '#f4ecd8', frame: T.acc });   // in alto, sopra i paralumi del bancone
    buy = K.P(zm, -0.55); clerk = K.P(zm, 1.1); cA = K.yaw; farEnd = K.P(d - 1.1, 0.3);
    // in fondo al bancone, oltre il commesso: sgabelli (seduti) e posti in piedi
    for (let z = zm + 1.05; z < d - 0.35; z += 0.72) { const [x, zz] = K.P(z, -0.42); if (R() < 0.75 || sty === 'pub') { stool(room, x, zz, { c: dark ? '#5a1f1a' : T.chair }); perch.push({ x, z: zz, a: K.yaw + Math.PI, seat: PERCH(0.74), bar: true }); } else { const [sx, sz] = K.P(z, -0.33); stand.push({ x: sx, z: sz, a: K.yaw + Math.PI, bar: true }); } }
    paths.push([0, 0.9, buy[0], buy[1]]);
    room.res.push(rectK(K, zA - 0.2, d, -1.3, 0));   // corsia davanti al bancone, sgabelli compresi
    // muro di fondo (dalla parte della sala): frigo delle bibite, lavagna, e la porta del bagno
    const Kw = wallK(room, 'b', 0.62), fxA = X(hw - 1.85 - 1.85);
    if (sty !== 'pub' || R() < 0.5) fridge(room, Kw, fxA, R, T.acc);
    const lx = X(-hw + 0.5 + (hw * 2 - 4.6) * 0.45);
    const lc = slate(list, sty === 'pastry' ? 'Pasticceria' : sty === 'pub' ? 'Pub' : 'Caffetteria', dark ? { bg: '#1a1a18', frame: '#3a2618' } : {});
    canvasPanel(room, lc, lx, 1.75, d - 0.02, 1.15, 1.15 * lc.height / lc.width, [0, 0, -1]);
    wcDoor(room, X(-hw + 0.75), T);
    if (dark) { booths(room, -mir, 1.9, d - 1.0, T, R).forEach((s) => seats.push(s)); dartsAndPics(room, -mir, R, T); }
    else if (R() < 0.35) ledge(room, -mir, 1.5, d - 1.5, T, R).forEach((s) => perch.push(s));
    else if (R() < 0.6) pictures(room, -mir, R, T, 1, d - 1.2);
  } else {
    // ---- bancone di traverso in fondo: lungo quanto la sala (fast food, gelateria) o solo da un lato, chiuso fino al muro
    const full = sty === 'fast' || sty === 'gelato', depth = sty === 'pizza' ? 2.85 : sty === 'fast' ? 2.5 : 2.2, cz = d - depth;
    const L = full ? w : sty === 'pizza' ? Math.min(w * 0.5, 5.2) : Math.min(w * 0.42, 4.6), xa = X(hw - L);
    if (sty === 'rist' || sty === 'fast') room.recess(Math.min(X(hw - 0.5), X(hw - Math.min(L - 1.0, 2.6))), Math.max(X(hw - 0.5), X(hw - Math.min(L - 1.0, 2.6))), 1.0, 2.15, 1.3, '#e9ebe7');
    room.walls(T.wall, T.band, sty === 'fast' ? 1.2 : 1.0, { rail: sty === 'fast' ? T.acc : shade(T.band, 0.8) });
    room.ceiling(shade(T.wall, 1.03)); room.outside(R);
    const K = full ? run(room, 'x', cz, 1, -hw, hw) : run(room, 'x', cz, 1, Math.min(xa, X(hw)), Math.max(xa, X(hw)));
    counter(room, K, T, R, { rail: sty === 'rist' });
    if (!full) { const Kr = run(room, 'z', xa, mir, cz, d); counter(room, Kr, T, R); }
    room.solid(full ? -hw : Math.min(xa, X(hw)), cz, full ? hw : Math.max(xa, X(hw)), d, 1.1); room.res.push([full ? -hw : Math.min(xa, X(hw)), cz, full ? hw : Math.max(xa, X(hw)), d]);
    const bxm = full ? X(sty === 'fast' ? hw * 0.35 : 0.6) : X(hw - L / 2 - (sty === 'pizza' ? 0.6 : 0));
    buy = K.P(bxm, -0.55); clerk = K.P(bxm, 1.1); cA = Math.PI;
    paths.push([0, 0.9, buy[0], buy[1]]);
    room.res.push([K.a0 - 0.1, cz - 1.25, K.a1 + 0.1, cz]);   // corsia davanti al bancone
    if (sty === 'gelato') {
      gelatoCase(room, K, bxm - X(1.6), bxm + X(1.2), H, R); const Kb = wallK(room, 'b', 0.5); backbar(room, Kb, T, R, -hw + 0.3, hw - 0.3, { bare: true });
      for (let i = 0; i < 2; i++) { const a = X(-hw + 1.2 + i * 0.8); Kb.cyl(a, 1.06, 0.25, 0.08, 0.28, '#c9ccd0', 10); for (let j = 0; j < 4; j++) Kb.cyl(a, 1.2 + j * 0.02, 0.25, 0.05, 0.08, '#d8a35a', 10, 0.06); }
      const gc = slate(GUSTI.map((g) => [g, '']), 'Gusti', { bg: '#fdfaf4', fg: '#5a3a2a', acc: T.acc, frame: T.band }); gusti(gc, T.acc);
      canvasPanel(room, gc, X(-hw * 0.45), 2.05, d - 0.02, 1.1, 1.1 * gc.height / gc.width, [0, 0, -1]);
      const lc = slate(list, 'Gelateria', { bg: T.acc, frame: '#ffffff', acc: '#fff3c4' }); canvasPanel(room, lc, X(hw * 0.45), 2.0, d - 0.02, 1.0, 1.0 * lc.height / lc.width, [0, 0, -1]);
      board(room, name, 0, Math.min(h - 0.38, 2.95), d - 0.03, Math.min(w - 2, 4.2), 0.44, [0, 0, -1], { bg: '#ffffff', fg: T.acc, frame: T.band, font: 'Georgia, serif' });
      register(room, K, bxm + X(1.6), H);
      ledge(room, -mir, 1.35, cz - 1.35, T, R).forEach((s) => perch.push(s));
    } else if (sty === 'fast') {
      const Kb = wallK(room, 'b', 0.55); backbar(room, Kb, T, R, -hw + 0.2, hw - 0.2, { bare: true });
      // macchina delle bibite e scaldavivande, i menu accesi sopra
      const sx = X(-hw * 0.55); Kb.box(sx - 0.45, sx + 0.45, 0.92, 1.6, 0.05, 0.5, '#d8dadc'); Kb.box(sx - 0.42, sx + 0.42, 1.3, 1.55, 0.04, 0.05, T.band); for (let i = 0; i < 4; i++) Kb.box(sx - 0.33 + i * 0.22 - 0.03, sx - 0.33 + i * 0.22 + 0.03, 1.12, 1.26, 0.0, 0.05, '#2a2a2c');
      for (let i = 0; i < 3; i++) { const a = X(-hw * 0.1 + i * 0.55); Kb.box(a - 0.25, a + 0.25, 0.92, 1.3, 0.05, 0.5, '#b9bcc0'); room.L.box(...lb(Kb, a - 0.22, a + 0.22, 1.26, 1.28, 0.08, 0.45), '#ffb060', '-y'); for (let j = 0; j < 4; j++) Kb.box(a - 0.2 + j * 0.1, a - 0.13 + j * 0.1, 0.96, 1.03, 0.12, 0.2, '#d99a4a'); }
      const fc = fastBoard(list, T.acc, shade(T.band, 0.45)); canvasPanel(room, fc, 0, Math.min(h - 0.55, 2.75), d - 0.03, Math.min(w - 1.0, 1.15 * list.length), Math.min(w - 1.0, 1.15 * list.length) * fc.height / fc.width, [0, 0, -1], true);
      for (let i = -1; i <= 1; i++) { const a = bxm + i * 1.6; if (Math.abs(a) > hw - 0.5) continue; register(room, K, a, H); K.box(a + 0.3, a + 0.72, H, H + 0.015, 0.06, 0.4, T.acc); }   // casse e vassoi
      kitchen(room, R, T, false);
      board(room, name, -mir * (hw - 0.012), Math.min(h - 0.45, 2.6), d * 0.42, Math.min(d * 0.5, 3.6), 0.5, [mir, 0, 0], { bg: T.band, fg: '#ffffff', font: 'Arial, sans-serif' });
    } else {
      // ristorante e pizzeria: banco cassa nell'angolo, il passe (o il forno) dietro, vini e quadri alle pareti
      register(room, K, bxm + X(0.7) * (sty === 'pizza' ? -1 : 1), H);
      const Kb = wallK(room, 'b', 0.45);
      if (sty === 'pizza') {
        oven(room, X(hw - 1.25), d - 1.05, mir > 0 ? -Math.PI * 0.75 : Math.PI * 0.75, R, pick(R, ['#c9b48a', '#2f4f6b', '#8a3a2a', '#e8e2d6']));
        K.box(bxm - 1.1, bxm + 0.5, H, H + 0.012, 0.1, 0.55, '#ece7de'); K.cyl(bxm - 0.5, H + 0.02, 0.32, 0.17, 0.012, '#e8d6b0', 14);   // banco della pizza: marmo e pasta stesa
        const lc = slate(list, 'Pizzeria', {}); canvasPanel(room, lc, X(-hw * 0.35), 1.8, d - 0.02, 1.15, 1.15 * lc.height / lc.width, [0, 0, -1]);
      } else {
        kitchen(room, R, T, true);
        const lc = slate(list, 'Menu del giorno', { bg: '#232a2a' }); canvasPanel(room, lc, X(-hw * 0.35), 1.8, d - 0.02, 1.15, 1.15 * lc.height / lc.width, [0, 0, -1]);
        cook = { x: X(hw - 0.5 - Math.min(L - 1.0, 2.6) / 2 + 0.3), z: d + 0.45 };
      }
      if (sty === 'rist') backbar(room, wallK(room, mir, 0.5), T, R, cz + 0.75, d, {});   // l'angolo bar dietro la cassa
      board(room, name, X(hw - L / 2), Math.min(h - 0.4, 2.85), d - 0.03, Math.min(L - 0.6, 3.4), 0.42, [0, 0, -1], { bg: shade(T.band, 0.85), fg: '#f4ecd8', frame: T.acc });
      wineRack(room, -mir, R, T); pictures(room, mir, R, T, 0.6, cz - 0.3);
    }
  }
  // ---- tavoli e sedie nella sala
  const kind = sty === 'rist' || sty === 'pizza' ? 'dine' : 'bistro';
  const cloth = T.cloth === 'check' ? pick(R, ['#c9302c', '#2f5fae']) : T.cloth, check = T.cloth === 'check' ? '#f4f2ec' : null;
  if (sty === 'fast') { for (const sd of [-1, 1]) booths(room, sd, 1.9, d - 2.5 - 1.3, T, R, { len: 1.45 }).forEach((s) => seats.push(s)); }
  const maxT = sty === 'gelato' ? 3 : sty === 'pastry' ? 3 : sty === 'pub' ? 3 : sty === 'fast' ? 2 : 8;
  seating(room, R, T, { kind, max: maxT, dense: sty === 'rist' || sty === 'pizza' ? 0.92 : 0.8, paths, chair: kind === 'dine' ? 'wood' : sty === 'fast' ? 'wood' : R() < 0.6 ? 'bistro' : 'wood', cloth, check }).forEach((s) => seats.push(s));
  // piante vicino alle vetrine
  for (const sd of [-1, 1]) if (R() < (dark ? 0.3 : 0.7)) { const x = sd * (hw - 0.4); if (room.res.every((q) => !(x > q[0] - 0.3 && x < q[2] + 0.3 && 0.4 > q[1] - 0.3 && 0.4 < q[3] + 0.3))) plant(room, x, 0.45, { s: span(R, 0.9, 1.25), pot: pick(R, ['#a0522d', '#d8d2c4', '#2a2a2c', '#6b8a8a']) }); }
  if (dark || sty === 'rist' && R() < 0.5) beams(room, T);
  // ---- luci: sul bancone, sulla sala; al massimo sei (la qualità bassa ne tiene sei)
  const warm = dark ? [1.0, 0.72, 0.45] : sty === 'fast' ? [0.95, 0.97, 1.0] : sty === 'gelato' ? [1.0, 0.96, 0.9] : [1.0, 0.84, 0.62];
  const lk = sty === 'fast' ? 'panel' : sty === 'gelato' ? 'panel' : dark ? 'pendant' : pick(R, ['pendant', 'globe', 'pendant', 'panel']), shC = dark ? pick(R, ['#2f5a44', '#b08a3a']) : pick(R, [T.acc, '#e6dcc6', '#b08a3a', T.band]);
  const I0 = dark ? 0.74 : sty === 'fast' ? 0.55 : 0.62, L0 = { shade: shC, hang: clamp(h - 2.75, 0.3, 0.7) };   // paralumi sopra la testa, non davanti agli occhi
  const [bx0, bz0] = buy, [cx0, cz0] = clerk;
  room.lamp((bx0 + cx0) / 2, (bz0 + cz0) / 2, lk === 'panel' ? 'panel' : 'pendant', warm, { ...L0, I: I0 + 0.08, R: 6.5 });
  const hall = S.lay === 'side' ? [[X(-hw * 0.45), d * 0.3], [X(-hw * 0.45), d * 0.72], [X(hw - 2.3), 1.7], [X(hw * 0.05), d * 0.5]] : [[-w / 4, d * 0.28], [w / 4, d * 0.28], [-w / 4, (d - 2.5) * 0.85], [w / 4, (d - 2.5) * 0.85]];
  for (const [x, z] of hall) room.lamp(x, z, lk, warm, { ...L0, I: I0, R: Math.max(6.5, w * 0.55) });
  if (room.lamps.length < 6) room.lamp(...(S.lay === 'side' ? farEnd : [X(-hw * 0.5), d - 1.0]), lk === 'panel' ? 'panel' : lk, warm, { ...L0, I: I0 * 0.8, R: 6 });
  // ---- il commesso e i clienti
  const O = OUTFIT[sty](R, T);
  if (R() < 0.4) O.extra.push(hairLong);
  const cl = new Person(Object.assign(O, { staff: true, R: rng(def.id + ':c'), x: clerk[0], z: clerk[1], a: cA, turn: 1.2, acts: ['wipe'], colors: Object.assign({ skin: pick(R, SKIN), hair: pick(R, HAIR) }, O.colors), s: span(R, 0.96, 1.04) }));
  room.npc.push(cl);
  if (cook) room.npc.push(new Person(Object.assign(OUTFIT.cook(), { staff: false, R: rng(def.id + ':k'), x: cook.x, z: cook.z, a: Math.PI, turn: 0.6, acts: ['wipe'], colors: Object.assign({ skin: pick(R, SKIN), hair: pick(R, HAIR) }, OUTFIT.cook().colors) })));
  customers(room, def, sty, S, seats, perch, stand);
  return room.finish({ counter: { buy, clerk }, amb: S.amb * (dark ? 1 : 1) });
}

// i clienti: quanti dipende dall'ora (ore di punta del tipo di locale) e dal caso dell'ora (sempre gli stessi per un'ora);
// a coppie ai tavoli (si guardano e chiacchierano), da soli al bancone
function customers(room, def, sty, S, seats, perch, stand) {
  const hr = DN.hour, Rp = rng(def.id + ':' + Math.floor(hr)), [a0, a1, b0, b1] = S.rush;
  const rush = (hr >= a0 && hr <= a1) || (hr >= b0 && hr <= b1) || (b1 > 24 && hr < b1 - 24) ? 1 : hr < 6.5 ? 0.15 : 0.55;
  let n = Math.min(S.max, Math.round(S.max * rush * (0.35 + 0.75 * Rp())));
  const hold = HOLD[sty], used = new Set();
  const add = (s, partner) => {
    used.add(s); const it = pick(Rp, hold);
    const p = guest(Rp, { x: s.x, z: s.z, a: s.a, seat: s.seat || null, hold: it, acts: partner ? ['sip', 'talk', 'talk'] : ['sip'], face: partner ? Math.atan2(partner.x - s.x, partner.z - s.z) : null, rest: s.seat ? null : [-0.44, -0.72] });
    if (!s.seat) room.round(s.x, s.z, 0.28);
    if (s.t) plate(room, s, sty, Rp);
    room.npc.push(p); n--;
  };
  const tables = [...new Set(seats.map((s) => s.t))].sort(() => Rp() - 0.5);
  const counterSpots = [...perch, ...stand].sort(() => Rp() - 0.5);
  if (counterSpots.length && n > 0 && Rp() < 0.8) add(counterSpots.pop(), null);
  for (const t of tables) {
    if (n <= 0) break;
    const ss = t.seats.filter((s) => !used.has(s)); if (!ss.length) continue;
    const a = ss[Math.floor(Rp() * ss.length)]; let b = null;
    if (n > 1 && ss.length > 1 && Rp() < 0.75) b = ss.filter((s) => s !== a).sort((p, q) => Math.hypot(q.x - a.x, q.z - a.z) - Math.hypot(p.x - a.x, p.z - a.z))[0];
    add(a, b); if (b) add(b, a);
  }
  while (n > 0 && counterSpots.length) add(counterSpots.pop(), null);
}

// ---- pezzi del muro
function wcDoor(room, x, T) {   // porta del bagno sul fondo, chiusa, col cartello
  const B = room.B, d = room.d, c = shade(T.wood, 1.2);
  B.box(x - 0.45, x + 0.45, 0, 2.1, d - 0.03, d, '#3a3a3c', '-y'); B.box(x - 0.4, x + 0.4, 0, 2.05, d - 0.045, d - 0.03, c, '-y'); B.box(x + 0.28, x + 0.34, 1.0, 1.04, d - 0.08, d - 0.045, '#c9ccd0');
  const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 64; const g = c2.getContext('2d'); g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#2a2a2c'; g.font = '800 40px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WC', 64, 34);
  canvasPanel(room, c2, x, 1.65, d - 0.05, 0.22, 0.11, [0, 0, -1]);
  room.res.push([x - 0.6, d - 0.9, x + 0.6, d]);
}
function pictures(room, side, R, T, p, zmax) {   // quadri del mare sul fianco, fino a zmax
  for (let z = 2.2; z + 0.6 < zmax; z += 2.4) if (R() < p) { const wd = span(R, 0.7, 1.05); picture(room, seascape(R), 0, 1.75, z + 0.4, wd, wd * 0.75, side, pick(R, ['#c9a24a', '#3a2618', '#2a2a2c', '#f4f2ec'])); }
}
function dartsAndPics(room, side, R, T) {   // pub: il bersaglio delle freccette vicino alle vetrine, quadretti sopra le panche
  const z = 1.15; frame(room, 0, 1.73, z, 0.5, 0.5, side, '#1c140e'); canvasPanel(room, dartboard(), side * (room.hw - 0.025), 1.73, z, 0.46, 0.46, [-side, 0, 0]);
  for (let zz = 2.85; zz < room.d - 1.4; zz += 1.9) picture(room, seascape(R), 0, 1.75, zz, 0.6, 0.45, side, '#c9a24a');
}
function wineRack(room, side, R, T) {   // scaffale dei vini sul fianco: un reticolo di legno con le bottiglie coricate
  const z0 = room.d - 2.6 - span(R, 0, 0.8), z1 = z0 - 1.2, B = room.B, xx = side * room.hw, xi = side * (room.hw - 0.32);
  if (z1 < 2.2) return;
  const bx = (a, b, ...r) => B.box(Math.min(a, b), Math.max(a, b), ...r);
  bx(xx, xi, 0, 2.0, z1, z1 + 0.04, T.wood); bx(xx, xi, 0, 2.0, z0 - 0.04, z0, T.wood); bx(xx, xi, 1.96, 2.0, z1, z0, T.wood); bx(xx, xi, 0, 0.1, z1, z0, T.wood);
  for (let y = 0.18; y < 1.9; y += 0.15) { bx(xx, xi, y - 0.01, y, z1, z0, shade(T.wood, 0.85)); for (let z = z1 + 0.1; z < z0 - 0.06; z += 0.12) { B.cyl(xi + side * 0.06, y + 0.05, z, 0.036, 0.2, pick(R, ['#1f3f2a', '#3a1a14', '#2a2a1c', '#4a1424']), 'x', 7); B.cyl(xi - side * 0.02, y + 0.05, z, 0.013, 0.06, pick(R, ['#c9a24a', '#7a1f2a', '#1c1c1e']), 'x', 5); } }
  room.solid(Math.min(xx, xi), z1, Math.max(xx, xi), z0, 2.0); room.res.push([Math.min(xx, xi), z1, Math.max(xx, xi), z0]);
}
function beams(room, T) { const B = room.B, c = shade(T.wood, 0.8); for (let z = 1.2; z < room.d - 0.3; z += 1.6) B.box(-room.hw, room.hw, room.h - 0.2, room.h, z - 0.1, z + 0.1, c, '+y'); }
// la cucina dietro il passe (nella nicchia del muro di fondo): piastrelle bianche, cappa d'acciaio, pentole sul fuoco, luce fredda
function kitchen(room, R, T, pass) {
  const q = room.backs[0]; if (!q) return; const B = room.B, d = room.d, z1 = d + q.dep, x0 = q.x0, x1 = q.x1;
  B.box(x0, x1, q.y0 - 0.04, q.y0 + 0.02, d - 0.12, d + 0.3, '#c3c8cc');   // mensola del passe, d'acciaio
  B.box(x0 + 0.05, x1 - 0.05, 0, 0.92 + (q.y0 - 1.0), z1 - 0.6, z1, '#b9bcc0', '-y');   // fuochi (sotto il passe non si vede)
  B.box(x0 + 0.1, x1 - 0.1, q.y1 - 0.35, q.y1 - 0.02, z1 - 0.55, z1, '#c3c8cc');   // cappa
  for (let x = x0 + 0.35; x < x1 - 0.25; x += 0.5) { B.cyl(x, q.y0 + 0.15, z1 - 0.3, 0.13, 0.26, '#9aa0a6', false, 12); B.cyl(x, q.y0 + 0.285, z1 - 0.3, 0.12, 0.012, '#d9a04a', false, 12); }
  room.L.box(x0 + 0.1, x1 - 0.1, q.y1 - 0.015, q.y1 - 0.005, d + 0.2, d + 0.6, '#f2f6ff', '+y');
  if (pass) for (let x = x0 + 0.25; x < x1 - 0.2; x += 0.42) { B.cyl(x, q.y0 + 0.03, d - 0.02, 0.12, 0.014, '#f8f6f2', false, 14); B.cyl(x, q.y0 + 0.045, d - 0.02, 0.06, 0.02, pick(R, ['#e8c060', '#d9534f', '#7aa04a']), false, 10); }
  room.lamp((x0 + x1) / 2, d + 0.5, 'tube', [0.92, 0.96, 1.0], { I: 0.55, R: 3.2 });
}
const GUSTI = ['Fiordilatte', 'Stracciatella', 'Nocciola', 'Cioccolato', 'Pistacchio', 'Fragola', 'Limone', 'Amarena'];
const GUSC = ['#f6f2e4', '#efe9da', '#b98a5a', '#5a3420', '#a8c070', '#e87a8a', '#f4e27a', '#c9708a', '#8ad0e8', '#f2c060', '#e8d6b0', '#6a3a5a'];
function gusti(c, acc) { const g = c.getContext('2d'); GUSTI.forEach((t, i) => { g.fillStyle = GUSC[i]; g.beginPath(); g.arc(c.width - 70, 160 + i * 51.2, 15, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.stroke(); }); }
// banco dei gelati: vaschette colorate sotto il vetro curvo, sul bancone
function gelatoCase(room, K, a0, a1, H, R) {
  const { box } = K, A0 = Math.min(a0, a1), A1 = Math.max(a0, a1), q0 = 0.04, q1 = 0.58, y = H - 0.06;
  box(A0, A1, y - 0.02, y, q0, q1, '#c3c8cc');
  let i = 0; for (const q of [0.18, 0.42]) for (let a = A0 + 0.1; a < A1 - 0.12; a += 0.21, i++) { const c = GUSC[(i * 5 + (q > 0.3 ? 3 : 0)) % GUSC.length]; box(a, a + 0.19, y, y + 0.05, q - 0.11, q + 0.11, '#9aa0a6'); box(a + 0.01, a + 0.18, y + 0.05, y + 0.1 + R() * 0.05, q - 0.1, q + 0.1, c); K.cyl(a + 0.095, y + 0.12, q - 0.02, 0.05, 0.06, shade(c, 0.97), 8); box(a + 0.08, a + 0.11, y + 0.1, y + 0.22, q + 0.07, q + 0.075, '#c9ccd0'); }
  for (const a of [A0, A1 - 0.03]) box(a, a + 0.03, y, H + 0.42, q0, q1, '#c3c8cc');
  const [gx, gz] = K.P((A0 + A1) / 2, q0 + 0.12); room.glass(gx, H + 0.2, gz, A1 - A0 - 0.06, 0.5, false, K.ry, 0.45 * K.bk);
  const [tx, tz] = K.P((A0 + A1) / 2, (q0 + q1) / 2 + 0.12); room.glass(tx, H + 0.42, tz, ...(K.ax === 'x' ? [A1 - A0, 0.34] : [0.34, A1 - A0]), true);
  room.L.box(...lb(K, A0 + 0.04, A1 - 0.04, H + 0.4, H + 0.41, q0 + 0.25, q1 - 0.05), '#f2f8ff', '-y');
}
