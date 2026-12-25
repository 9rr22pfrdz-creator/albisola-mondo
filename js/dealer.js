// Concessionari (gt46): saloni di auto e di moto (c = 'auto' in data/negozi.json, k car o motorcycle) dentro lo stacco degli
// interni (js/interior.js). Stanza a seme come le altre (js/rooms.js): vetrate sulla strada, pavimento lucido chiaro, faretti, i
// veicoli veri del gioco esposti (driveModel, ruote ferme, riflessi sul pavimento) e quello di punta su una pedana che gira,
// scrivania col venditore in giacca, sedie, piante, manifesti senza marchi (sagome e prezzi), angolo del caffè; le moto e gli
// scooter su pedane, i caschi sugli scaffali. Qui anche cosa vende ogni concessionario (stock: una sola fonte per la stanza, il
// menu e la scheda della mappa), il menu Compra / Vendi e lo sportello (dealDesk) che, con gli agganci di main.js, consegna il
// veicolo comprato sulla strada davanti alla porta, registrato a tuo nome, e fa sparire quello venduto.
import * as THREE from 'three';
import { VEHICLES, VEH, specOf, driveModel, vehHi, nomeCasa, cE } from './vehicles.js?v=gt69';
import { carMatOwn } from './models.js?v=gt69';
import { autoDi, haVicina, chiediVicina, daRifare } from './auto.js?v=gt69';
import { Car } from './car.js?v=gt69';
import { tuneValue, tuneSummary } from './tuning.js?v=gt69';
import { Geo } from './workshop.js?v=gt69';
import { Room, Person, rng, pick, span, shade, chair, table, plant, board } from './rooms.js?v=gt69';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const euro = (v) => Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' }) + ' €';

// ---- cosa si vende: niente Maestrale (è già tua), niente mezzi di servizio (taxi, polizia, soccorso, camion: solo nel traffico)
const BUY = VEHICLES.filter((v) => !v.hero && (v.w > 0 || v.gen === 'super') && (!v.two || v.vmax));   // (un due ruote senza vmax sarebbe una forma sbagliata)
const LUSSO = new Set(['super', 'elettrica', 'sportiva']);   // (gt66) generi che stanno coi saloni di lusso
const USATA = (v) => !!v.old || v.pal === 'spente';   // (gt68) fuori produzione, o già scolorita: solo fra le usate
const POOL = {
  nuovo: BUY.filter((v) => !v.two && !USATA(v) && v.val < 70000),
  usato: BUY.filter((v) => !v.two && v.val < 70000),
  sport: BUY.filter((v) => !v.two && (v.vivid || v.sober || LUSSO.has(v.gen)) && v.val >= 24000),
  moto: BUY.filter((v) => v.two && (v.val >= 6000)),
  scooter: BUY.filter((v) => v.two && v.val < 10000),
  tutto: BUY.filter((v) => v.two),
};
export const TYPEN = { nuovo: 'Auto nuove', usato: 'Auto usate e d\'epoca', sport: 'Auto sportive e di lusso', moto: 'Moto', scooter: 'Scooter e moto', tutto: 'Moto e scooter' };
const SEATS = { virgola_f: 2, furgoncino: 2, sportm: 2, citycar: 4, mini: 4, scatola: 4, micro: 2, compatta: 5, berlina: 5, vecchia: 5, lusso: 5, coupe: 4, sport: 2, super: 2, muscle: 4, monovolume: 7, suv: 5, suvxl: 7, fuoristrada: 4, station: 5, giardinetta: 5, pickup: 5, pickup1: 2, formica: 2, furgone: 3, pulmino: 9, utilitaria: 5, morbida: 5, moderna: 5, economica: 5, centrale: 2, elettrica: 5, goccia: 5, popolare: 5, nervosa: 5, signora: 5, falo: 5, cerotti: 5, crosst: 5, crossq: 5, inglesina: 4, elegante: 5, ovetto: 4, duepos: 2, mensola: 6, treruote: 2, nessuno: 5, signorina: 5, popolare_f: 5, signora_f: 5, prova: 5, gtlunga: 2, suvcuneo: 5, iper: 2, scoperta: 2, spider: 2, elettrica_a: 5, suvp: 5, suvtaglio: 5, armadio: 5, furgoncino_c: 5, cassonato: 2, biglia_l: 5 };   // per scocca; una versione che ne ha un altro numero, con la sua chiave
export const seats = (i) => (VEHICLES[i].two || ((autoDi(VEHICLES[i].P) || {}).att || {}).posti === 2 ? 2 : SEATS[VEHICLES[i].k] || SEATS[VEHICLES[i].s] || 5);
// velocità massima indicativa (km/h, a passi di 5): una prova su un rettilineo piatto senza fine con la fisica vera di
// js/car.js (gas a fondo, cambio automatico) finché la velocità non cresce più; fatta una volta per modello
const VMAX = new Map(), FLAT = { surfaceAt: () => 0, groundAt: () => 0, nearColliders: () => [], smash: () => null, smashWall: () => null }, GAS = { thr: 1, brk: 0, steer: 0, hand: 0 };
export function topSpeed(i) {
  if (VMAX.has(i)) return VMAX.get(i);
  const c = new Car(FLAT, specOf(i)); c.auto = true; c.assist = true; c.place(0, 0, 0);
  let best = 0, last = 0;
  for (let n = 1; n <= 120 * 60; n++) {
    c.update(1 / 60, GAS); best = Math.max(best, c.speed);
    if (n % 300 === 0) { if (n > 600 && best - last < 0.03) break; last = best; }   // ogni 5 s: se non cresce più, è lì
  }
  const k = Math.round(best * 3.6 / 5) * 5; VMAX.set(i, k); return k;
}
// colori: i dodici dell'officina, con il nome, e in fondo quelli che solo certe tavolozze hanno (gt66); otto proposti per stile (sportive vivaci, ammiraglie scure, furgoni chiari, d'epoca)
export const COLS = [[0x0b0c0f, 'Nero'], [0xf2f2ee, 'Bianco'], [0xb3b6ba, 'Argento'], [0x4b5056, 'Grigio antracite'], [0xc41616, 'Rosso'], [0x7a1222, 'Bordeaux'],
  [0x1d4fa3, 'Blu'], [0x8fc6e8, 'Azzurro'], [0x1e6b3a, 'Verde'], [0xe8b818, 'Giallo'], [0xe0661c, 'Arancio'], [0x5a2a6e, 'Viola'],
  [0x8fc21e, 'Verde acido'], [0x6c7074, 'Grigio opaco'], [0xc9ccca, 'Argento caldo'], [0xe6dcc0, 'Crema'], [0x9cc7b8, 'Verde acqua'], [0xa9cbe0, 'Celeste'], [0xcfc2a0, 'Beige']];
const STYLE = { vivid: [4, 9, 10, 6, 1, 0, 8, 7], sober: [0, 3, 2, 1, 6, 5, 8, 7], pale: [1, 2, 3, 6, 4, 0, 9, 8], old: [1, 7, 8, 5, 9, 10, 4, 2], base: [1, 0, 2, 3, 4, 6, 7, 8],
  piccole: [1, 4, 7, 2, 0, 3, 9, 6], cross: [1, 3, 10, 4, 6, 7, 0, 2], bosco: [1, 8, 7, 4, 2, 3, 0, 10], chiare: [1, 2, 3, 6, 4, 0, 9, 8], fatica: [1, 2, 3, 0, 8, 4, 6, 15], elettriche: [1, 3, 0, 6, 4, 2, 7, 8],
  acide: [12, 10, 9, 1, 0, 13, 6, 2], rosse: [4, 9, 0, 1, 13, 3, 6, 5], futuro: [14, 1, 13, 7, 0, 3, 6, 5],
  vivaci: [4, 1, 0, 6, 3, 9, 10, 2], scure: [0, 3, 6, 2, 1, 13, 5, 7], nere: [0, 13, 3, 1, 5, 6, 2, 4], italiane: [4, 0, 1, 5, 6, 3, 2, 9],
  pastello: [1, 15, 17, 16, 4, 9, 3, 0], spente: [1, 18, 2, 4, 6, 8, 3, 15], epoca: [4, 1, 15, 17, 16, 9, 6, 8], duetinte: [1, 4, 0, 3, 6, 8, 2, 9] };   // le ultime: tavolozze delle auto disegnate (pal, js/tinte.js)
export const colorsOf = (i) => { const v = VEHICLES[i]; return (STYLE[v.pal] || STYLE[v.vivid ? 'vivid' : v.sober ? 'sober' : v.pale ? 'pale' : v.old ? 'old' : 'base']).map((k) => COLS[k][0]); };
export const colorName = (c) => (COLS.find((q) => q[0] === c) || [0, 'Su misura'])[1];
const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
// prezzi da listino: 14.490 €, 990 €
const tag = (x, s) => Math.max(s * 3 - 10, Math.ceil(x / s) * s - 10);

// l'assortimento di un concessionario, sempre lo stesso (seme dal negozio): tipo, veicoli con prezzo e colore in vetrina; il
// primo è quello di punta (il più caro), che sta sulla pedana girevole. visti (gt65): i modelli già esposti dai saloni prima di lui
export function stock(d, visti = null, lusso = false) {
  if (d._stock) return d._stock.list.every((q) => cE(VEHICLES[q.i])) ? d._stock : { ...d._stock, list: d._stock.list.filter((q) => cE(VEHICLES[q.i])) };   // un'aperta senza il suo modello non si vende
  if (SALONI.has(d.id)) return (d._stock = SALONI.get(d.id));
  const R = rng(d.id + '/stock'), moto = d.k === 'motorcycle', u = R();
  const type = moto ? (u < 0.35 ? 'moto' : u < 0.65 ? 'scooter' : 'tutto') : lusso ? 'sport' : u < 0.46 ? 'usato' : 'nuovo';
  const pool = POOL[type].slice(), n = Math.min(pool.length, moto ? 4 + Math.floor(R() * 3) : type === 'sport' ? 4 + Math.floor(R() * 3) : 5 + Math.floor(R() * 3)), got = [];
  while (got.length < n && pool.length) {   // per rarità: le più diffuse più spesso (ma qualcuna rara c'è)
    let L = visti && pool.some((v) => !visti.has(v)) ? pool.filter((v) => !visti.has(v)) : pool;
    if (visti && type === 'usato' && L.some(USATA)) L = L.filter(USATA);   // (gt68) prima quelle che hanno solo gli usati, se no a qualche vecchia non tocca mai (gt69: tutte, che sono dodici per due saloni)
    let s = 0; for (const v of L) s += v.w + 0.6; let x = R() * s, k = 0;
    for (; k < L.length - 1; k++) { x -= L[k].w + 0.6; if (x <= 0) break; }
    got.push(L[k]); if (visti) visti.add(L[k]); pool.splice(pool.indexOf(L[k]), 1);
  }
  const list = got.map((v) => {
    const used = type === 'usato', epoca = used && !!v.old, f = epoca ? span(R, 1.0, 1.4) : used ? span(R, 0.62, 0.8) : span(R, 0.98, 1.06), x = v.val * f;
    const cs = colorsOf(v.i); return { i: v.i, p: tag(x, x > 10000 ? 500 : 100), c: cs[Math.floor(Math.pow(R(), 1.6) * cs.length)], used, epoca };
  }).sort((a, b) => b.p - a.p);
  return (d._stock = { type, n: TYPEN[type], moto, list: [list[0], ...list.slice(1).sort((a, b) => a.p - b.p)] });
}
// (gt65) i saloni di auto si dividono il catalogo, in ordine di id: ognuno espone prima i modelli che nessuno ha ancora, così con tante auto
// ogni modello in vendita si trova da qualche parte. I saloni di moto restano com'erano. Una volta, all'avvio (js/main.js)
const SALONI = new Map();
// (gt66) quattro sono di lusso (sportive, da sogno, elettriche): prima toccava a caso, e non ne capitava nessuno
const DI_LUSSO = 4;
export function saloni(L) {
  const visti = new Set(), A = L.filter((q) => q.c === 'auto' && q.k !== 'motorcycle').sort((a, b) => (a.id < b.id ? -1 : 1)), lusso = new Set(A.map((d) => [rng(d.id + '/stock')(), d]).sort((a, b) => a[0] - b[0]).slice(0, DI_LUSSO).map((q) => q[1]));
  for (const d of A) SALONI.set(d.id, stock(d, visti, lusso.has(d)));
}
export const saloniLusso = (L) => L.filter((d) => SALONI.has(d.id) && SALONI.get(d.id).type === 'sport');
// valore dell'usato: registrato a tuo nome circa metà del valore, senza documenti un quarto; meno i danni (s: stato di js/damage.js).
// L'usato in vendita parte da 0.62 del valore: comprare e rivendere subito non fa mai guadagnare
// t: le elaborazioni montate (gt58): contano per un terzo di quanto sono costate (un sesto senza documenti)
export function usedPrice(i, s, reg, t) {
  const v = VEHICLES[i], hp = s && Number.isFinite(s.hp) ? s.hp / 1000 : 1, dents = s && s.d ? s.d.length : 0, parts = s && s.p ? s.p.length : 0;
  const k = clamp(0.3 + 0.7 * hp - dents * 0.012 - parts * 0.04, 0.15, 1), x = (v.val * (reg ? 0.55 : 0.25) + (t ? tuneValue(t, v) * (reg ? 0.34 : 0.17) : 0)) * k;
  return Math.max(20, x < 1000 ? Math.round(x / 10) * 10 : x < 10000 ? Math.round(x / 50) * 50 : Math.round(x / 100) * 100);
}
// dati in breve per il menu e la scheda: «utilitaria · 140 km/h · 4 posti»
export const specLine = (i) => `${VEHICLES[i].d} · ${topSpeed(i)} km/h · ${seats(i)} posti`;
// scheda della mappa (main.js poiInfo): righe con il listino vero
export function dealerCard(d) {
  const S = stock(d);
  return ['Ci entri a piedi dalla porta: alla scrivania il venditore ti fa vedere uno per uno i veicoli del salone.',
    S.n + ': ' + S.list.map((q) => nomeCasa(VEHICLES[q.i]) + ' ' + euro(q.p)).join(', ') + '.',
    'Scegli il colore: il veicolo te lo consegnano sulla strada davanti alla porta, registrato a tuo nome (garage fino a 6).',
    `Compra anche il tuo ${S.moto ? 'scooter o la tua moto' : 'usato'}: circa metà del valore se è registrato a tuo nome, un quarto senza documenti, meno i danni.`];
}

// ---- pezzi disegnati una volta: ombra morbida sotto i veicoli, riflesso delle plafoniere sul pavimento lucido
let SOFT = null, GLINT = null;
function softTex(inner, outer, a0) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, inner, 64, 64, outer);
  gr.addColorStop(0, `rgba(255,255,255,${a0})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function mats() {
  if (SOFT) return;
  SOFT = new THREE.MeshBasicMaterial({ map: softTex(20, 64, 1), color: '#000000', transparent: true, opacity: 0.55, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  GLINT = new THREE.MeshBasicMaterial({ map: softTex(0, 64, 0.9), color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
}
function flat(room, mat, x, z, w, l, a = 0, y = 0.006, ro = 3) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), mat); m.position.set(x, y, z); m.rotation.y = a; m.renderOrder = ro; room.group.add(m); return m;
}
// tela su un piano appeso o in piedi (manifesti, cartellini dei prezzi): disegna draw(g, W, H) e la mette in (x, y, z) girata verso n
function canvasPlane(room, W, H, w, h, draw, x, y, z, ny) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }));
  m.position.set(x, y, z); m.rotation.y = ny; room.group.add(m); room.own.push({ dispose: () => { t.dispose(); m.material.dispose(); } });
  return m;
}
// le auto disegnate a parte (js/auto.js): il fianco vero, i triangoli del modello visti di lato dal più lontano al più vicino
function fianco(g, i, X, Y, col, edge) {
  const G = vehHi(i)[0].geo, p = G.attributes.position.array, N = G.attributes.normal.array, c = G.attributes.color.array, pm = G.attributes.pm.array, I = G.index.array, F = VEHICLES[i].P.L / 2, T = [], C = new THREE.Color(), O = new THREE.Color(col);
  for (let k = 0; k < I.length; k += 3) {
    const [a, b, d] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3], ny = p[b + 1] - p[a + 1], nz = p[b + 2] - p[a + 2], my = p[d + 1] - p[a + 1], mz = p[d + 2] - p[a + 2], nx = ny * mz - nz * my; if (nx < 1e-6) continue;   // solo le facce verso chi guarda
    const m = pm[a / 3], up = (N[a + 1] + N[b + 1] + N[d + 1]) / 3;   // quanto guarda in su: il fianco prende luce dall'alto
    const q = m > 0.5 && m < 1.5 ? '#' + C.copy(O).multiplyScalar(0.9 + 0.35 * up).getHexString() : m > 5.5 && m < 7 ? '#1f2830' : '#' + C.setRGB(c[a], c[a + 1], c[a + 2]).getHexString(); T.push([p[a] + p[b] + p[d], [a, b, d], q]);
  }
  T.sort((a, b) => a[0] - b[0]); const via = ([, V]) => { g.beginPath(); V.forEach((a, n) => g[n ? 'lineTo' : 'moveTo'](X(F - p[a + 2]), Y(p[a + 1]))); g.closePath(); };
  g.strokeStyle = edge; g.lineWidth = 5; for (const t of T) { via(t); g.stroke(); }
  g.lineWidth = 0.8; for (const t of T) { via(t); g.fillStyle = g.strokeStyle = t[2]; g.fill(); g.stroke(); }
}
// sagoma di fianco (muso a destra) dalla forma del catalogo: carrozzeria con un filo chiaro attorno (si stacca da qualunque
// fondo), vetri, ruote coi cerchi; per scooter e moto ruote, forcella, manubrio, motore, serbatoio, sella e coda
function silhouette(g, i, x0, yb, w, col, glass, wheel) {
  const v = VEHICLES[i], P = v.P, k = w / P.L, X = (d) => x0 + w - d * k, Y = (y) => yb - y * k;
  const poly = (pts, fill, edge = true) => { g.beginPath(); pts.forEach(([d, y], n) => (n ? g.lineTo(X(d), Y(y)) : g.moveTo(X(d), Y(y)))); g.closePath(); g.fillStyle = fill; g.fill(); if (edge) g.stroke(); };
  const line = (d0, y0, d1, y1, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(X(d0), Y(y0)); g.lineTo(X(d1), Y(y1)); g.stroke(); };
  const wheelAt = (d, r, rim) => {
    g.fillStyle = wheel; g.beginPath(); g.arc(X(d), Y(r), r * k, 0, 7); g.fill(); g.stroke();
    g.fillStyle = rim; g.beginPath(); g.arc(X(d), Y(r), r * k * 0.6, 0, 7); g.fill();
    g.fillStyle = wheel; g.beginPath(); g.arc(X(d), Y(r), r * k * 0.16, 0, 7); g.fill();
  };
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; const EDGE = 'rgba(255,255,255,.6)';
  if (v.two) {
    const wr = P.wr, zf = P.fa, zr = P.L - P.ra, top = (P.hr || 1.1) * 0.74, sc = P.k === 'scooter' || P.k === 'vintage' || P.k === 'maxi', lw = Math.max(2.5, 0.035 * k);
    g.strokeStyle = EDGE; g.lineWidth = 3;
    if (sc) {   // scudo davanti, pedana bassa, scocca dietro tonda col motore dentro
      line(zf, wr, zf + 0.16, top + 0.22, '#9aa0a6', lw); g.strokeStyle = EDGE; g.lineWidth = 3;
      wheelAt(zf, wr, '#9aa0a6'); wheelAt(zr, wr, '#9aa0a6');
      poly([[zf + 0.08, wr + 0.12], [zf + 0.1, top + 0.08], [zf + 0.22, top + 0.16], [zf + 0.3, top + 0.1], [zf + 0.34, wr * 1.35], [zr - 0.62, wr * 1.2], [zr - 0.55, top - 0.1],
        [zr - 0.1, top - 0.04], [zr + 0.16, top - 0.08], [zr + 0.24, wr * 1.9], [zr + 0.05, wr + 0.12], [zr - 0.35, wr + 0.05], [zf + 0.32, wr * 0.95]], col);
      poly([[zr - 0.6, top + 0.02], [zr + 0.1, top + 0.05], [zr + 0.14, top - 0.04], [zr - 0.58, top - 0.06]], '#1d1f22', false);   // sella
      line(zf + 0.08, top + 0.2, zf + 0.3, top + 0.25, '#2a2c30', lw * 1.2);   // manubrio
    } else {    // moto: motore tra le ruote, forcella inclinata, serbatoio, sella, codino (le sportive con la carena)
      const sp = P.k === 'sport', en = P.k === 'enduro', mid = (zf + zr) / 2;
      line(zf, wr, zf + 0.24, top + 0.16, '#c9ccd0', lw);   // forcella
      line(zr, wr, mid + 0.1, wr + 0.15, '#6b7078', lw * 1.3);   // forcellone
      g.strokeStyle = EDGE; g.lineWidth = 3; wheelAt(zf, wr, en ? '#c9ccd0' : '#2f3237'); wheelAt(zr, wr, en ? '#c9ccd0' : '#2f3237');
      poly([[mid - 0.32, wr * 0.75], [mid + 0.22, wr * 0.8], [mid + 0.26, top - 0.24], [mid - 0.36, top - 0.22]], '#3a3d42');   // motore
      line(mid + 0.1, wr * 0.7, zr + 0.12, wr + (sp ? 0.32 : 0.12), '#8a8f96', lw * 1.1);   // scarico
      if (sp) poly([[zf + 0.12, wr + 0.18], [zf + 0.08, top + 0.1], [zf + 0.3, top + 0.22], [zf + 0.5, top + 0.02], [mid + 0.1, wr * 0.9], [mid - 0.2, wr * 0.7]], col);   // carena
      poly([[zf + 0.3, top - 0.02], [zf + 0.42, top + 0.12], [mid + 0.05, top + 0.1], [mid + 0.15, top - 0.04], [zf + 0.45, top - 0.16]], col);   // serbatoio
      poly([[mid + 0.1, top - 0.02], [zr - 0.1, top + 0.03], [zr + 0.08, top + 0.06], [zr + 0.08, top - 0.02], [mid + 0.12, top - 0.1]], '#1d1f22', false);   // sella
      poly([[zr - 0.25, top - 0.06], [zr + 0.16, top + 0.1], [zr + 0.2, top + 0.02], [zr - 0.1, top - 0.16]], col);   // codino
      line(zf + 0.2, top + 0.18, zf + 0.38, top + (sp ? 0.16 : 0.24), '#2a2c30', lw * 1.2);   // manubrio
      if (!sp) { g.fillStyle = '#f2f0e0'; g.beginPath(); g.arc(X(zf + 0.14), Y(top + 0.1), 0.07 * k, 0, 7); g.fill(); }   // faro tondo
    }
    g.restore(); return;
  }
  if (autoDi(P)) { fianco(g, i, X, Y, col, EDGE); g.restore(); return; }
  const L = P.L, y0 = P.y0 + 0.1, pts = [[0, y0], [0, P.hh], [P.dA, P.hb + 0.03], [P.dB, P.hr], [L - P.eC, P.hr], [L - P.eD, P.yD], [L, P.yD], [L, y0]];
  g.strokeStyle = EDGE; g.lineWidth = 3;
  poly(pts, col);
  g.fillStyle = glass; g.beginPath(); g.moveTo(X(P.dA + 0.12), Y(P.hb + 0.06)); g.lineTo(X(P.dB + 0.06), Y(P.hr - 0.05)); g.lineTo(X(L - P.eC - 0.05), Y(P.hr - 0.05)); g.lineTo(X(Math.min(L - P.eD - 0.06, L - P.eC + 0.25)), Y(P.hb + 0.06)); g.closePath(); g.fill();
  g.strokeStyle = shade(col, 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(X(P.dA + 0.1), Y((y0 + P.hb) / 2)); g.lineTo(X(L - P.eD - 0.1), Y((y0 + P.yD) / 2)); g.stroke();   // filo della fiancata
  g.strokeStyle = EDGE; g.lineWidth = 3; for (const d of [P.fa, L - P.ra]) wheelAt(d, P.wr, '#9aa0a6');
  g.fillStyle = '#fff6d8'; g.fillRect(X(0.06), Y(P.hh - 0.05), 0.05 * k, 0.07 * k);   // faro
  g.restore();
}
const SLOGAN = { nuovo: ['Pronta consegna', 'Nuovi arrivi', 'Prova su strada', 'Finanziamenti su misura'], usato: ['Usato garantito', 'Occasione', 'Ritiriamo il tuo usato', 'D\'epoca e restaurate'],
  sport: ['Emozioni su strada', 'Prova in pista', 'Pronta consegna'], moto: ['Nuovi arrivi', 'Prova su strada', 'Abbigliamento e caschi'], scooter: ['Per la città', 'Pronta consegna', 'Caschi in omaggio'], tutto: ['Nuovi arrivi', 'Usato garantito', 'Caschi e accessori'] };
// manifesto: sfondo nel colore del salone con una luce dietro al veicolo, la sagoma, nome, slogan e prezzo (niente marchi)
export function posterArt(g, W, H, S, q, sl, bg) {
  const v = VEHICLES[q.i];
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, shade(bg, 1.25)); gr.addColorStop(1, shade(bg, 0.5)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const sx = W * (v.two ? 0.56 : 0.53), sy = H * 0.66, rg = g.createRadialGradient(sx, sy, 10, sx, sy, W * 0.42);
  rg.addColorStop(0, 'rgba(255,255,255,.34)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(sx, H * 0.865, W * (v.two ? 0.27 : 0.37), H * 0.035, 0, 0, 7); g.fill();
  silhouette(g, q.i, W * (v.two ? 0.3 : 0.17), H * 0.86, W * (v.two ? 0.5 : 0.72), hex(q.c), 'rgba(20,28,36,.88)', '#16181b');
  g.fillStyle = '#ffffff'; g.textBaseline = 'top'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 6;
  let fs = 54; const font = () => (g.font = `italic 800 ${fs}px system-ui,sans-serif`); font(); const nome = nomeCasa(v); while (g.measureText(nome).width > W - 48 && fs > 24) { fs -= 2; font(); }
  g.fillText(nome, 24, 20 + (54 - fs) * 0.5);
  g.font = '600 26px system-ui,sans-serif'; g.globalAlpha = 0.9; g.fillText(sl, 26, 84); g.globalAlpha = 1;
  g.textAlign = 'right'; g.font = '800 38px system-ui,sans-serif'; g.fillStyle = '#ffe08a'; g.fillText((q.used ? '' : 'da ') + euro(q.p), W - 22, H - 58);
  g.shadowBlur = 0; g.textAlign = 'left'; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
}
function poster(room, S, q, x, y, z, ny, bg, w = 1.5, h = 0.95) {
  const R = rng(room.seed + ':' + q.i), sl = pick(R, SLOGAN[S.type]);
  const m = canvasPlane(room, 512, 320, w, h, (g, W, H) => posterArt(g, W, H, S, q, sl, bg), x, y, z, ny).material.map, P = VEHICLES[q.i].P;
  if (!haVicina(P)) room.quadri.push(() => chiediVicina(P, 1) && (posterArt(m.image.getContext('2d'), 512, 320, S, q, sl, bg), m.needsUpdate = true));   // (gt67) il fianco si disegna dal modello vicino: se deve ancora arrivare, si ridisegna quando c'è
}
// cartellino del prezzo su un leggio accanto al veicolo
function priceTag(room, S, q, x, z, ny) {
  const v = VEHICLES[q.i], { B } = room;
  B.cyl(x, 0.01, z, 0.16, 0.02, '#2a2c30', false, 14); B.cyl(x, 0.5, z, 0.018, 1.0, '#b9bcc0', false, 8); room.round(x, z, 0.16);
  const m = canvasPlane(room, 256, 320, 0.36, 0.45, (g, W, H) => {
    g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d232b'; g.fillRect(0, 0, W, 64);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 34; const nf = () => (g.font = `italic 800 ${fs}px system-ui,sans-serif`), casa = v.casa && nomeCasa(v) !== v.n; nf(); while (g.measureText(v.n).width > W - 20 && fs > 18) { fs -= 2; nf(); } g.fillText(v.n, W / 2, casa ? 42 : 34); if (casa) { g.font = '600 17px system-ui,sans-serif'; g.fillText(v.casa, W / 2, 16); }
    g.fillStyle = '#3a4048'; g.font = '600 21px system-ui,sans-serif'; g.fillText(v.d, W / 2, 96, W - 16); g.fillText(topSpeed(q.i) + ' km/h · ' + seats(q.i) + ' posti', W / 2, 128);
    g.fillText(q.epoca ? 'd\'epoca' : q.used ? 'usato garantito' : 'km zero', W / 2, 160);
    g.fillStyle = '#c41616'; g.font = '800 40px system-ui,sans-serif'; g.fillText(euro(q.p), W / 2, 230);
    g.fillStyle = '#8a9099'; g.font = '500 18px system-ui,sans-serif'; g.fillText('chiedi in sala', W / 2, 286);
  }, x, 1.12, z, ny);
  m.rotation.x = -0.25; m.rotation.order = 'YXZ';
}

// ---- veicoli esposti: il modello guidabile (geometria condivisa, vernice sua), più la sua copia capovolta sotto il pavimento
// lucido che fa da riflesso. Geometrie condivise: userData.keep, la stanza non le butta (js/interior.js)
function showModel(room, i, c, y = 0, refl = true) {
  const M = driveModel(i, c); carMatOwn(M.mat); M.mat.envMapIntensity = 0.85; room.vmats.push(M.mat);
  M.group.traverse((o) => { if (o.isMesh) { o.userData.keep = true; o.castShadow = false; } });
  const g = new THREE.Group(); g.add(M.group); M.group.position.y = y;
  if (refl) { const R = M.group.clone(); R.scale.y = -1; R.position.y = -y; g.add(R); }   // specchiato sotto il pavimento (che lascia passare un po')
  return { g, M, su: y, refl };
}
// (gt65) è arrivato il modello intero, o uno migliore di quello che c'è: ne prende il posto, stesso punto e stesso colore
function rifaiModello(room, s) {
  const g = s.g, su = g.parent, c = s.M.u.uPaint.value.getHex(); dropModel(room, s); Object.assign(s, showModel(room, s.q.i, c, s.su, s.refl)); s.g.position.copy(g.position); s.g.rotation.copy(g.rotation); su.add(s.g);
}
function dropModel(room, s) { s.g.parent.remove(s.g); const k = room.vmats.indexOf(s.M.mat); if (k >= 0) room.vmats.splice(k, 1); s.M.mat.dispose(); }

// ---- disposizione: rettangoli orientati (x, z, a, mezza lunghezza, mezza larghezza) che non toccano muri, riservati e altri
const obb = (x, z, a, hl, hw) => ({ x, z, a, hl, hw, s: Math.sin(a), c: Math.cos(a) });
const loc = (o, x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * o.s + dz * o.c, dx * o.c - dz * o.s]; };   // lungo, di lato
const corners = (o, m = 0) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([f, l]) => [o.x + o.s * (o.hl + m) * f + o.c * (o.hw + m) * l, o.z + o.c * (o.hl + m) * f - o.s * (o.hw + m) * l]);
function obbHit(A, B, m) {   // separazione sugli assi dei due rettangoli (m: margine attorno ad A)
  const pa = corners(A, m), pb = corners(B);
  for (const [ax, az] of [[A.s, A.c], [A.c, -A.s], [B.s, B.c], [B.c, -B.s]]) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of pa) { const p = x * ax + z * az; a0 = Math.min(a0, p); a1 = Math.max(a1, p); }
    for (const [x, z] of pb) { const p = x * ax + z * az; b0 = Math.min(b0, p); b1 = Math.max(b1, p); }
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
}
const circHit = (o, x, z, r) => { const [f, l] = loc(o, x, z); return Math.hypot(Math.max(0, Math.abs(f) - o.hl), Math.max(0, Math.abs(l) - o.hw)) < r; };
// res: riservati { c: [x, z, r] } cerchi, { s: [ax, az, bx, bz, r] } corridoi; i rettangoli già messi in res.o
function fits(room, o, res, zmin, m) {
  for (const [x, z] of corners(o)) if (x < -room.hw + 0.45 || x > room.hw - 0.45 || z < zmin || z > room.d - 0.45) return false;
  for (const q of res.c) if (circHit(o, q[0], q[1], q[2])) return false;
  for (const [ax, az, bx, bz, r] of res.s) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4); for (let k = 0; k <= n; k++) if (circHit(o, ax + (bx - ax) * k / n, az + (bz - az) * k / n, r)) return false; }
  for (const q of res.o) if (obbHit(o, q, m)) return false;
  return true;
}
// mette i veicoli (dal più grande) lasciando tra l'uno e l'altro un passaggio largo m: posti in ordine a caso con un po' di
// preferenza per le vetrine; prima girati verso l'ingresso, poi (dove non ci stanno) col muso alla vetrina, di schiena, di traverso
function place(room, R, list, res, zmin, foot, m) {
  const C = [];
  for (let z = zmin + 0.5; z < room.d - 0.7; z += 0.35) for (let x = -room.hw + 0.8; x < room.hw - 0.8; x += 0.35) C.push([x, z, z / room.d * 0.5 + R()]);
  C.sort((a, b) => a[2] - b[2]);
  const out = [];
  for (const q of list.slice().sort((a, b) => VEHICLES[b.i].L - VEHICLES[a.i].L)) {
    const [hl, hw] = foot(q.i), j = (R() - 0.5) * 0.6, A = [(x, z) => Math.atan2(-x, -1.6 - z) + j, () => Math.PI + j * 0.5, (x, z) => Math.atan2(-x, -1.6 - z) + Math.PI + j, () => Math.PI / 2 + j * 0.3, () => -Math.PI / 2 + j * 0.3];
    let hit = null;
    for (const a of A) { for (const [x, z] of C) { const o = obb(x, z, a(x, z), hl, hw); if (fits(room, o, res, zmin, m)) { hit = o; break; } } if (hit) break; }
    if (hit) { res.o.push(hit); out.push({ q, o: hit }); }
  }
  return out;
}
// inquadratura di un veicolo per il menu (js/interior.js frame): di tre quarti davanti se c'è posto, poi dietro, poi di fianco;
// dentro la stanza, non addosso a sedie, piante, leggii o persone, e senza altri veicoli, mobili alti o persone in mezzo (va
// fatta quando la stanza è tutta arredata)
function shotOf(room, o, H, y0, two, solids, rels = [0.8, -0.8, 2.3, -2.3, 1.45, -1.45], sw = 0.14) {
  const base = two ? 2.9 : clamp(o.hl * 1.55 + 1.8, 3.6, 6.2), cy = y0 + H * 0.42, cam = two ? 1.45 + y0 : 1.7;
  const rounds = room.coll.filter((c) => c.c && c.c[2] >= 0.15).map((c) => c.c);
  const clear = (x, z) => {
    if (x < -room.hw + 0.4 || x > room.hw - 0.4 || z < 0.45 || z > room.d - 0.4) return false;
    for (const b of solids) if (b !== o && b.top > 0.6 && x > b.box[0] - 0.25 && x < b.box[2] + 0.25 && z > b.box[1] - 0.25 && z < b.box[3] + 0.25) return false;
    for (const [cx, cz, r] of rounds) if (Math.hypot(x - cx, z - cz) < r + 0.45) return false;
    for (let k = 0; k < 10; k++) {   // da 0: neanche la camera sta dentro un'altra auto (gt68)
      const t = k / 10, px = x + (o.x - x) * t, pz = z + (o.z - z) * t; if (circHit(o, px, pz, 0.01)) break;
      for (const q of room.show) if (q.o !== o && circHit(q.o, px, pz, 0.15)) return false;
      for (const p of room.npc) if (Math.hypot(px - p.x, pz - p.z) < 0.4) return false;
    }
    return true;
  };
  for (const rr of [1, 0.85, 0.72]) for (const rel of rels) {
    const a = o.a + rel, r = base * rr, x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r;
    if (clear(x, z)) return { c: [o.x, cy, o.z], r, y: cam, a, sw, dx: r * 0.2 };
  }
  // nessun posto libero: da vicino verso il centro della sala, e da più in alto se lì in mezzo c'è un'altra auto
  const a = Math.atan2(-o.x, room.d * 0.4 - o.z), r = base * 0.6;
  const coperta = [1, 0.8, 0.6].some((k) => room.show.some((q) => q.o !== o && !q.tt && circHit(q.o, o.x + Math.sin(a) * r * k, o.z + Math.cos(a) * r * k, 0.25)));
  return { c: [o.x, cy, o.z], r, y: coperta ? Math.max(cam, 2.5) : cam, a, sw: 0, dx: base * 0.12 };
}

// ---- persone: il venditore in giacca (cravatta in auto, giubbotto di pelle in moto) e qualche cliente che guarda
export function jacket(c, shirt, tie) {
  const f = (J, mat) => {
    const M = mat(c), box = (p, w, h, d, x, y, z, m = M) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
    box(J.chest, 0.452, 0.45, 0.252, 0, 0.235, 0); box(J.hips, 0.4, 0.17, 0.236, 0, 0.0, 0);
    box(J.chest, 0.12, 0.2, 0.012, 0, 0.35, 0.124, mat(shirt));                                    // scollo con la camicia
    for (const s of [-1, 1]) box(J.chest, 0.05, 0.24, 0.016, s * 0.065, 0.33, 0.13, mat(shade(c, 0.8)));   // revers
    if (tie) box(J.chest, 0.034, 0.2, 0.014, 0, 0.33, 0.133, mat(tie));
    for (const [a, f] of [[J.la, J.lf], [J.ra, J.rf]]) { box(a, 0.114, 0.31, 0.114, 0, -0.145, 0); box(f, 0.099, 0.2, 0.099, 0, -0.1, 0); }
  };
  f.ex = ['jacket', c, shirt, tie]; return f;
}
const SHIRTS = ['#f4f6f8', '#dce8f4', '#f2efe8'], SUITS = ['#1f2733', '#2b2d31', '#3d434b', '#2a3a52'], TIES = ['#7a1c22', '#1d3557', '#3a3f46', '#5a2a6e'];
const HAIRS = ['#2a1d15', '#3a2a20', '#5a4535', '#8a8a86', '#1c1c1c', '#7a5a38'], SKINS = ['#e0b896', '#d6a882', '#c99a74', '#a87858', '#f0c8a8'];
const CTOP = ['#3f6aa8', '#c9c3b5', '#7a2a2a', '#2f5d3a', '#e8e4da', '#56606b', '#b86a2a', '#20242a'], CPANTS = ['#2b3140', '#3a3a3a', '#5b4a3a', '#1c2430', '#6b7280'];
function seller(room, R, x, z, a, moto) {
  const p = new Person({ kind: 'venditore', staff: true, x, z, a, turn: 1.2,
    colors: { shirt: moto ? '#e8e8e4' : pick(R, SHIRTS), pants: moto ? '#22262c' : pick(R, SUITS), shoe: '#16171a', hair: pick(R, HAIRS), skin: pick(R, SKINS) },
    extra: moto ? jacket(pick(R, ['#2a2321', '#3b2418', '#1d1f22']), '#e8e8e4', null) : jacket(pick(R, SUITS), pick(R, SHIRTS), pick(R, TIES)) });
  room.npc.push(p); return p;
}
function browser(room, R, x, z, a) {
  room.npc.push(new Person({ kind: 'cliente', x, z, a, turn: 0.35, colors: { shirt: pick(R, CTOP), pants: pick(R, CPANTS), shoe: pick(R, ['#eeeeea', '#2a2a2a', '#6b4a30']), hair: pick(R, HAIRS), skin: pick(R, SKINS) } }));
  room.round(x, z, 0.28);
}

// ---- arredi del salone
// scrivania (piano chiaro, fianchi, pannello davanti) col monitor e qualche carta; il venditore sta dietro, verso -z
function desk(room, x, z, top, side, mon) {
  const { B } = room, w = 0.95, dd = 0.42;
  B.box(x - w, x + w, 0.73, 0.77, z - dd, z + dd, top);
  for (const s of [-1, 1]) B.box(x + s * (w - 0.04) - 0.03, x + s * (w - 0.04) + 0.03, 0, 0.73, z - dd + 0.02, z + dd - 0.02, side, '-y');
  B.box(x - w + 0.04, x + w - 0.04, 0.2, 0.73, z - dd + 0.03, z - dd + 0.06, side, '-y');
  B.box(x - 0.16, x + 0.16, 0.77, 0.785, z - 0.34, z - 0.2, '#2a2c30'); B.box(x - 0.03, x + 0.03, 0.785, 0.98, z - 0.3, z - 0.26, '#2a2c30');   // monitor girato verso il venditore
  B.box(x - 0.34, x + 0.34, 0.98, 1.38, z - 0.3, z - 0.26, '#1a1c1f'); room.L.box(x - 0.31, x + 0.31, 1.01, 1.35, z - 0.26, z - 0.255, mon, '-z');
  B.box(x - 0.24, x + 0.2, 0.77, 0.785, z + 0.05, z + 0.21, '#3a3d42');                                       // tastiera
  B.box(x + 0.42, x + 0.66, 0.77, 0.78, z - 0.2, z + 0.06, '#f4f4f0'); B.box(x + 0.45, x + 0.69, 0.78, 0.79, z - 0.17, z + 0.09, '#e8eef6');   // fogli
  B.box(x - 0.78, x - 0.62, 0.77, 0.86, z - 0.1, z + 0.02, '#c41616');                                         // portabiglietti
  room.solid(x - w, z - dd, x + w, z + dd, 0.8);
}
// sedia da ufficio con le ruote (la sedia del venditore)
function officeChair(room, x, z, c) {
  const { B } = room; B.cyl(x, 0.05, z, 0.27, 0.03, '#2a2c30', false, 5); B.cyl(x, 0.27, z, 0.03, 0.42, '#8a8d91', false, 8);
  B.box(x - 0.24, x + 0.24, 0.46, 0.54, z - 0.24, z + 0.22, c); B.box(x - 0.22, x + 0.22, 0.6, 1.12, z + 0.22, z + 0.29, c); room.round(x, z, 0.28);
}
// angolo del caffè contro un fianco (sx = ±1: muro a destra o a sinistra): mobile con la macchina, tazzine, distributore
// d'acqua, un tavolino tondo con due sedie
function coffee(room, R, sx, z0, accent) {
  const { B, L, hw } = room, wx = sx * hw, ix = wx - sx * 0.6, bx = (a, b, ...r) => B.box(Math.min(a, b), Math.max(a, b), ...r);
  bx(wx, ix, 0, 0.92, z0, z0 + 1.5, '#f0efec', '-y'); bx(wx, ix - sx * 0.02, 0.92, 0.96, z0 - 0.02, z0 + 1.52, '#3a3d42', '-y');
  const mx = wx - sx * 0.3, mz = z0 + 0.45;
  bx(mx - 0.2, mx + 0.2, 0.96, 1.38, mz - 0.18, mz + 0.18, '#2a2c30'); bx(mx - 0.21, mx + 0.21, 1.38, 1.42, mz - 0.19, mz + 0.19, '#b9bcc0');
  bx(mx - sx * 0.2 - sx * 0.005, mx - sx * 0.2, 1.05, 1.3, mz - 0.12, mz + 0.12, '#9aa0a6'); L.box(Math.min(mx - sx * 0.2, mx - sx * 0.207), Math.max(mx - sx * 0.2, mx - sx * 0.207), 1.24, 1.28, mz + 0.06, mz + 0.1, '#7ee28f');
  for (let k = 0; k < 4; k++) B.cyl(wx - sx * 0.3, 0.99, z0 + 0.95 + k * 0.12, 0.035, 0.06, k % 2 ? '#ffffff' : accent, false, 8);
  B.cyl(wx - sx * 0.25, 0.47, z0 + 1.85, 0.16, 0.94, '#e8e8e6', false, 12); B.cyl(wx - sx * 0.25, 1.12, z0 + 1.85, 0.15, 0.36, '#7fb8e0', false, 12); room.round(wx - sx * 0.25, z0 + 1.85, 0.2);
  room.solid(Math.min(wx, ix), z0, Math.max(wx, ix), z0 + 1.5, 1.42);
  const tx = wx - sx * 1.75, tz = z0 + 0.75;
  table(room, tx, tz, { r: 0.36, c: '#f4f4f2', leg: '#2a2c30' }); chair(room, tx, tz - 0.62, 0, { c: accent }); chair(room, tx, tz + 0.62, Math.PI, { c: accent });
  plant(room, wx - sx * 0.45, z0 + 2.45, { s: 1.2, pot: '#ecebe8' });
}
// pedana girevole: base ferma, disco che gira (col veicolo sopra), anello di luce sul bordo, cerchio di luce sopra appeso
function turntable(room, x, z, r, top) {
  const { B, L, h } = room;
  B.cyl(x, 0.035, z, r + 0.08, 0.07, '#2e3236', false, 48); L.cyl(x, 0.072, z, r + 0.03, 0.006, '#bfe6ff', false, 48);
  const G = new Geo(); G.cyl(0, 0.1, 0, r, 0.06, top, false, 48);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); G.bar([c * 0.45, 0.13, sn * 0.45], [c * (r - 0.12), 0.13, sn * (r - 0.12)], 0.02, 0.003, shade(top, 0.82)); }
  const tt = new THREE.Group(); tt.position.set(x, 0, z); tt.add(G.mesh(room.MAT)); room.group.add(tt);
  const ring = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; ring.push(x + Math.cos(a) * (r + 0.1), z + Math.sin(a) * (r + 0.1)); }
  room.coll.push({ r: ring, box: [x - r, z - r, x + r, z + r], top: 1.5 });
  // cerchio di luce appeso: un anello di pezzi accesi, tre cavi
  const hy = Math.min(h - 0.55, 3.6), hr = r * 0.8, n = 64, bw = Math.min(0.11, Math.PI * hr / n + 0.02);
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, cx = x + Math.cos(a) * hr, cz = z + Math.sin(a) * hr; B.box(cx - bw, cx + bw, hy + 0.04, hy + 0.1, cz - bw, cz + bw, '#d8dadc'); L.box(cx - bw + 0.01, cx + bw - 0.01, hy + 0.025, hy + 0.04, cz - bw + 0.01, cz + bw - 0.01, '#ffffff', '+y'); }
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5, cx = x + Math.cos(a) * hr, cz = z + Math.sin(a) * hr; B.box(cx - 0.006, cx + 0.006, hy + 0.1, h, cz - 0.006, cz + 0.006, '#2a2a2a'); }
  room.lamp(x, z, 'panel', [1, 0.97, 0.92], { I: 0.75, R: r * 2.8 });
  return tt;
}
// pedana bassa per una moto (rettangolo girato): gradino grigio, filo di luce, l'ingombro
function plinth(room, o, col) {
  const g = new THREE.Group(), G = new Geo(), Lg = new Geo(), hl = o.hl, hw = o.hw;
  G.box(-hw, hw, 0, 0.16, -hl, hl, col, '-y'); Lg.box(-hw - 0.004, hw + 0.004, 0.03, 0.045, -hl - 0.004, hl + 0.004, '#bfe6ff', '-y+y');
  g.add(G.mesh(room.MAT), Lg.mesh(room.LITM)); g.position.set(o.x, 0, o.z); g.rotation.y = o.a; room.group.add(g);
}
// scaffale dei caschi lungo un muro (sx = ±1 lato, da z0 a z1): mensole e caschi colorati con la visiera
function helmets(room, R, sx, z0, z1) {
  const { B } = room, wx = sx * room.hw, ix = wx - sx * 0.34, bx = (a, b, ...r) => B.box(Math.min(a, b), Math.max(a, b), ...r), HC = ['#e8e8e4', '#c41616', '#1d1f22', '#1d4fa3', '#e8b818', '#2f6b3a', '#e0661c', '#9aa0a6'];
  for (const y of [0.55, 1.15, 1.75]) {
    bx(wx, ix, y - 0.03, y, z0, z1, '#d6d4cf', '');
    for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.42) {
      const c = pick(R, HC), cx = wx - sx * 0.18, cy = y + 0.16;
      sphere(B, cx, cy, z, 0.15, c, 1, 1.05, 1.1); bx(cx - sx * 0.125, cx - sx * 0.15, cy - 0.05, cy + 0.04, z - 0.09, z + 0.09, '#15171a');
    }
  }
  for (const z of [z0, z1]) bx(wx, ix, 0, 2.0, z - 0.02, z + 0.02, '#c9c7c2');
  room.solid(Math.min(wx, ix), z0, Math.max(wx, ix), z1, 2.0);
}
// sfera (casco) dentro la geometria a colori
const _sph = new THREE.SphereGeometry(1, 12, 9).toNonIndexed(), _cc = new THREE.Color();
function sphere(B, x, y, z, r, c, sx = 1, sy = 1, sz = 1) {
  const p = _sph.attributes.position.array, n = _sph.attributes.normal.array; _cc.set(c);
  for (let i = 0; i < p.length; i += 3) { B.P.push(x + p[i] * r * sx, y + p[i + 1] * r * sy, z + p[i + 2] * r * sz); B.N.push(n[i], n[i + 1], n[i + 2]); B.C.push(_cc.r, _cc.g, _cc.b); }
}
// giubbotti appesi a uno stender (asse x)
function jackets(room, R, x, z) {
  const { B } = room; B.box(x - 0.7, x + 0.7, 1.62, 1.65, z - 0.015, z + 0.015, '#9aa0a6'); for (const s of [-1, 1]) B.box(x + s * 0.7 - 0.015, x + s * 0.7 + 0.015, 0, 1.65, z - 0.015, z + 0.015, '#9aa0a6');
  for (const s of [-1, 1]) B.box(x + s * 0.7 - 0.02, x + s * 0.7 + 0.02, 0, 0.03, z - 0.25, z + 0.25, '#9aa0a6');
  for (let k = 0; k < 6; k++) { const xx = x - 0.55 + k * 0.22, c = pick(R, ['#1d1f22', '#2a2321', '#3b2418', '#c41616', '#1d4fa3', '#4a5530']); B.box(xx - 0.05, xx + 0.05, 0.95, 1.55, z - 0.22, z + 0.22, c); B.box(xx - 0.045, xx + 0.045, 1.0, 1.5, z - 0.3, z - 0.22, shade(c, 0.85)); B.box(xx - 0.045, xx + 0.045, 1.0, 1.5, z + 0.22, z + 0.3, shade(c, 0.85)); }
  room.solid(x - 0.72, z - 0.32, x + 0.72, z + 0.32, 1.65);
}

// ---- il salone
const PAL = [   // muri, zoccolo, pavimento (lastre lucide), parete di fondo, colore del salone, vernice dei mobili
  { wall: '#f3f3f1', band: '#cfd0cc', f: ['#e6e4de', '#dedcd5'], accent: '#1f3b5c', top: '#f7f7f5', side: '#2a2c30' },
  { wall: '#f1f0ec', band: '#c9c4ba', f: ['#ded8cc', '#d6d0c3'], accent: '#8a1c1c', top: '#f2efe8', side: '#3a3530' },
  { wall: '#eef0f2', band: '#c4c8cc', f: ['#d9dcdf', '#d1d4d8'], accent: '#2d2f33', top: '#f4f5f6', side: '#1f2226' },
  { wall: '#f4f2ee', band: '#cfccc4', f: ['#ecebe7', '#e4e3de'], accent: '#1d5c4a', top: '#f7f6f2', side: '#2b302d' },
  { wall: '#f2f3f5', band: '#b9bdc2', f: ['#c9ccd0', '#c1c4c9'], accent: '#c2561d', top: '#f5f5f5', side: '#26292d' },
];
const PALM = [   // moto: cemento, scacchi bianchi e neri, antracite
  { wall: '#f1f1ef', band: '#5a5d61', f: ['#a7a7a3', '#9f9f9b'], accent: '#1d1f22', top: '#e9e9e6', side: '#1d1f22', ped: '#3a3d42' },
  { wall: '#f4f4f2', band: '#2a2c30', f: ['#eeeeea', '#26282b'], accent: '#c41616', top: '#f4f4f2', side: '#202226', ped: '#e9e9e6' },
  { wall: '#eceef0', band: '#3a3d42', f: ['#4a4d52', '#44474c'], accent: '#e0661c', top: '#d9dbdd', side: '#1d1f22', ped: '#d0d2d4' },
];

export function buildAuto(def, R) {
  const S = stock(def), moto = S.moto, P = pick(R, moto ? PALM : PAL);
  const w = moto ? Math.round(span(R, 10.5, 13) * 2) / 2 : Math.round(span(R, 15, 19) * 2) / 2, d = moto ? Math.round(span(R, 9, 11) * 2) / 2 : Math.round(span(R, 12.5, 15) * 2) / 2;
  const h = moto ? Math.round(span(R, 3.7, 4.2) * 10) / 10 : Math.round(span(R, 4.3, 4.9) * 10) / 10, hw = w / 2, mir = R() < 0.5 ? -1 : 1, X = (x) => x * mir;
  const room = new Room({ w, d, h, door: def.w || 1.3 }); mats();
  room.seed = def.id; room.vmats = []; room.show = []; room.quadri = []; room.MAT = new THREE.MeshLambertMaterial({ vertexColors: true }); room.LITM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  room.own.push({ dispose: () => { room.MAT.dispose(); room.LITM.dispose(); for (const m of room.vmats) m.dispose(); } });
  const { B, L } = room, dw = room.dw;
  // pavimento a lastre grandi, vetrate dal basso fin quasi al soffitto, muri bianchi, soffitto chiaro
  // il pavimento lucido: le lastre sono un po' trasparenti e sotto ci sono i veicoli capovolti (il riflesso), poi un fondo del
  // colore del pavimento; per farlo le lastre vanno in una geometria loro
  const keepB = room.B; room.B = new Geo(); room.floor('tiles', P.f[0], P.f[1], R, moto && P.f[1] === '#26282b' ? 0.5 : 1.0);
  const fm = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: moto ? 0.86 : 0.8 }), fl = room.B.mesh(fm); room.B = keepB; room.group.add(fl);
  const um = new THREE.MeshBasicMaterial({ color: shade(P.f[0], 0.62), fog: false }), under = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), um); under.position.set(0, -2.6, d / 2); room.group.add(under);
  room.own.push({ dispose: () => { fm.dispose(); um.dispose(); } });
  const wy1 = h - (moto ? 0.5 : 0.6);
  room.window(-hw + 0.45, -dw - 0.45, 0.12, wy1); room.window(dw + 0.45, hw - 0.45, 0.12, wy1);
  room.walls(P.wall, P.band, 0.12, { frame: '#2b2f34', jamb: '#c9ccd0', sill: '#d8dadc' }); room.ceiling('#f6f6f4'); room.outside(R);
  // striscia di luce lungo i fianchi e il fondo, parete di fondo nel colore del salone col nome
  const ly = Math.min(3.05, h - 0.9);
  for (const s of [-1, 1]) L.box(s * hw - (s > 0 ? 0.02 : 0), s * hw + (s < 0 ? 0.02 : 0), ly, ly + 0.035, 0.3, d - 0.3, '#eaf6ff');
  // il pannello nel colore del salone al centro della parete di fondo (dalla parte opposta alla scrivania, se non c'è posto)
  const pw = Math.min(w - 5.2, 8.5), ax0 = clamp(-pw / 2, -hw + 0.3, hw - 0.3), ax1 = ax0 + pw;
  B.quad([[ax0, 0.12, d - 0.01], [ax1, 0.12, d - 0.01], [ax1, h - 0.06, d - 0.01], [ax0, h - 0.06, d - 0.01]], [0, 0, -1], P.accent);
  for (const x of [ax0, ax1]) L.box(x - 0.02, x + 0.02, 0.12, h - 0.06, d - 0.03, d - 0.01, '#eaf6ff', '+z');
  L.box(-hw + 0.3, hw - 0.3, ly, ly + 0.035, d - 0.03, d - 0.01, '#eaf6ff', '+z');
  const sign = board(room, def.n || 'Concessionario', 0, Math.min(h - 0.75, ly + 0.55), d - 0.02, Math.min(pw - 0.8, 6.5), 0.62, [0, 0, -1], { bg: 'rgba(0,0,0,0)', fg: '#ffffff', font: 'system-ui, sans-serif', weight: 800, size: 130 });
  { const m0 = sign.material; sign.material = new THREE.MeshBasicMaterial({ map: m0.map, transparent: true, fog: false }); m0.dispose(); }   // lettere accese sul pannello (la tela la libera board)
  // la scrivania in fondo da un lato: il venditore dietro, due sedie davanti, un mobile basso dietro di lui
  const kx = X(hw - (moto ? 1.9 : 2.4)), kz = d - (moto ? 1.65 : 1.9);
  desk(room, kx, kz, P.top, P.side, '#bcd7ee');
  const cl = seller(room, R, kx + X(0.3), kz + 0.85, Math.PI, moto);
  officeChair(room, kx - X(0.55), kz + 0.85, '#26292d');
  const bx = kx, bz = kz - 1.05;
  for (const s of [-1, 1]) chair(room, bx + s * 0.78, bz + 0.12, 0, { c: '#2a2c30', leg: '#9aa0a6' });
  B.box(kx - 1.0, kx + 1.0, 0, 0.62, d - 0.42, d - 0.02, P.side, '-y'); B.box(kx - 1.0, kx + 1.0, 0.62, 0.65, d - 0.44, d - 0.02, P.top, '-y');
  for (let k = 0; k < 7; k++) B.box(kx - 0.9 + k * 0.09, kx - 0.84 + k * 0.09, 0.65, 0.95, d - 0.36, d - 0.1, pick(R, ['#1d4fa3', '#c41616', '#e8e4da', '#2f6b3a', '#3a3d42']));
  room.solid(kx - 1.0, d - 0.44, kx + 1.0, d, 0.95);
  // l'angolo del caffè davanti, dalla parte della scrivania (nel salone delle moto a volte manca: c'è lo stender dei giubbotti)
  const cz0 = 0.9, hasCoffee = !moto || R() < 0.5;
  if (hasCoffee) coffee(room, R, mir, cz0, P.accent); else jackets(room, R, X(hw - 1.4), 2.2);
  // nel salone delle moto lo scaffale dei caschi lungo il fianco opposto, davanti
  const hz0 = 1.45, hz1 = moto ? Math.min(d * 0.48, d - 5.6) : 0;
  if (moto && hz1 - hz0 > 1.4) helmets(room, R, -mir, hz0, hz1);
  // riservati: il corridoio dalla porta alla scrivania, la camera del bancone, l'angolo del caffè
  const res = { c: [[0, 0.6, 1.25], [bx, bz, 1.5], [bx + (bx > 0 ? -1.5 : 1.5), bz - 2.5, 1.1]], s: [[0, 0.6, bx, bz - 0.3, 0.85]], o: [] };
  res.o.push(obb(kx, kz + 0.5, 0, 1.4, 1.55));   // la scrivania col venditore e il mobile dietro
  res.o.push(obb(X(hw - 1.4), cz0 + 1.4, 0, 1.65, 1.45));
  if (moto && hz1 - hz0 > 1.4) res.o.push(obb(X(-hw + 0.3), (hz0 + hz1) / 2, 0, (hz1 - hz0) / 2, 0.4));
  // la pedana col veicolo di punta, dall'altra parte, verso il fondo
  const ttR = moto ? 1.55 : 2.75, tx = X(-hw + ttR + (moto ? 0.9 : 1.2)), tz = clamp(d * 0.62, ttR + 2.5, d - ttR - 0.7);
  const tt = turntable(room, tx, tz, ttR, moto ? '#d8dadc' : '#c9ccd0');
  res.c.push([tx, tz, ttR + 0.45]);
  // i veicoli in vetrina: auto sul pavimento, moto sulle pedane; davanti a ciascuno il cartellino del prezzo
  const foot = (i) => (moto ? [VEHICLES[i].L / 2 + 0.25, 0.5] : [VEHICLES[i].L / 2, VEHICLES[i].W / 2]);
  const nShow = moto ? Math.min(S.list.length - 1, 5) : Math.min(S.list.length - 1, clamp(Math.floor(w * d / 40), 3, 5));
  const placed = place(room, R, S.list.slice(1, 1 + nShow), res, 0.9, foot, moto ? 0.55 : 0.75);
  const solids = room.coll.filter((c) => c.box);
  const put = (q, o, y, onTT) => {
    const v = VEHICLES[q.i], s = { q, o, y, H: v.H, two: !!v.two, tt: onTT, ...showModel(room, q.i, q.c, y, !onTT && !moto) };
    if (onTT) { tt.add(s.g); s.g.rotation.y = 0.6; }
    else { s.g.position.set(o.x, 0, o.z); s.g.rotation.y = o.a; room.group.add(s.g); flat(room, SOFT, o.x, o.z, 2 * o.hw + (moto ? 0.2 : 0.7), 2 * o.hl + (moto ? 0.2 : 0.8), o.a, y + 0.006); }
    room.show.push(s); return s;
  };
  for (const { q, o } of placed) {
    if (moto) plinth(room, o, P.ped);
    const cs = corners(o); room.coll.push({ r: cs.flat(), box: [Math.min(...cs.map((p) => p[0])), Math.min(...cs.map((p) => p[1])), Math.max(...cs.map((p) => p[0])), Math.max(...cs.map((p) => p[1]))], top: VEHICLES[q.i].H + (moto ? 0.16 : 0) });
    put(q, o, moto ? 0.16 : 0, false);
    // cartellino davanti a destra o a sinistra del muso, dalla parte del centro della stanza
    const side = (o.c * -o.x + -o.s * (d / 2 - o.z)) > 0 ? 1 : -1, f = o.hl - 0.35, l = o.hw + 0.5;
    let px = o.x + o.s * f + o.c * l * side, pz = o.z + o.c * f - o.s * l * side;
    if (Math.abs(px) > hw - 0.4 || pz < 0.5 || pz > d - 0.4) { px = o.x + o.s * f - o.c * l * side; pz = o.z + o.c * f + o.s * l * side; }
    priceTag(room, S, q, px, pz, Math.atan2(-px, -1.6 - pz));
  }
  const ts = put(S.list[0], obb(tx, tz, 0, VEHICLES[S.list[0].i].L / 2, VEHICLES[S.list[0].i].W / 2), 0.13, true);
  flat(room, GLINT, tx, tz, ttR * 2.2, ttR * 2.2, 0, 0.135, 4);
  // manifesti ai fianchi (dove non ci sono mobili alti), qualche cliente che guarda un veicolo, piante agli angoli
  const PO = S.list.slice(0, 4), wallsFree = (sx, z) => !solids.some((c) => c.top > 1.5 && Math.abs(c.box[sx > 0 ? 2 : 0] - sx * hw) < 0.6 && z > c.box[1] - 0.8 && z < c.box[3] + 0.8);
  let np = 0;
  for (const sx of [-1, 1]) for (const fz of [0.36, 0.68]) { const z = d * fz; if (np < PO.length && wallsFree(sx, z)) poster(room, S, PO[np++], sx * (hw - 0.015), 2.15, z, -sx * Math.PI / 2, P.accent); }
  const nb = Math.floor(R() * 3);
  for (let k = 0; k < nb && k < placed.length; k++) {
    const o = placed[(k * 2 + 1) % placed.length].o, side = R() < 0.5 ? 1 : -1, px = o.x + o.c * (o.hw + 0.75) * side, pz = o.z - o.s * (o.hw + 0.75) * side;
    if (Math.abs(px) < hw - 0.5 && pz > 0.6 && pz < d - 0.5 && !room.coll.some((c) => c.c && Math.hypot(c.c[0] - px, c.c[1] - pz) < 0.6)) browser(room, R, px, pz, Math.atan2(o.x - px, o.z - pz));
  }
  plant(room, X(-hw + 0.5), 0.75, { s: 1.35, pot: '#ecebe8' });
  if (R() < 0.7) plant(room, X(-hw + 0.5), d - 0.55, { s: 1.2, pot: '#2a2c30' });
  // inquadrature: un veicolo in vetrina, la pedana (dove va anche quello che non c'è in sala)
  for (const s of room.show) if (!s.tt) s.shot = shotOf(room, s.o, s.H, s.y, s.two, solids);
  const tshot = shotOf(room, obb(tx, tz, Math.atan2(-tx, d * 0.35 - tz), moto ? 1.1 : 2.0, moto ? 1.1 : 2.0), VEHICLES[S.list[0].i].H, 0.13, moto, solids, [0, 0.45, -0.45, 0.9, -0.9], 0);
  // luci: plafoniere sulla sala (la pedana ha la sua), faretti (solo accesi) in fila, una luce dall'alto per i riflessi delle vernici
  const lz = [d * 0.28, d * 0.68], lx = moto ? [-hw / 2, hw / 2] : [-hw / 2.2, 0, hw / 2.2];
  room.lamp(kx, kz - 0.6, 'panel', [1, 0.95, 0.86], { I: 0.55, R: 6 });
  for (const z of lz) for (const x of lx) room.lamp(x, z, 'panel', [1, 0.96, 0.9], { I: 0.5, R: moto ? 7 : 9 });
  for (let z = 1.4; z < d - 0.8; z += 2.2) for (const x of [-hw + 1.1, hw - 1.1]) { L.cyl(x, h - 0.005, z, 0.09, 0.01, '#fffaf0', false, 12); B.cyl(x, h - 0.012, z, 0.12, 0.012, '#d8d8d6', false, 12); }
  for (const p of room.lamps) flat(room, GLINT, p.x, p.z, 1.6, 1.6, 0, 0.004, 2);
  const sun = new THREE.DirectionalLight('#ffffff', 0.85); sun.position.set(X(-0.35), 1, 0.45); room.group.add(sun);
  // pronto per js/interior.js: bancone = scrivania; update fa girare la pedana; exhibit/paint per il menu
  const B2 = room.finish({ counter: { buy: [bx, bz], clerk: [cl.x, cl.z] } });
  return Object.assign(B2, {
    stock: S, show: room.show, tt: ts,
    update(dt) { tt.rotation.y += dt * 0.22; for (const s of room.show) if (s.M.dis && daRifare(VEHICLES[s.q.i].P, s.M.bozza)) rifaiModello(room, s); if (room.quadri.length) room.quadri = room.quadri.filter((f) => !f()); },
    // il veicolo n dell'assortimento davanti alla camera: quello in sala, o sulla pedana al posto di quello di punta
    exhibit(n) {
      const q = S.list[n]; let s = room.show.find((x) => x.q === q);
      if (!s) { const t = room.show.find((x) => x.tt); dropModel(room, t); Object.assign(t, { q, H: VEHICLES[q.i].H, two: !!VEHICLES[q.i].two }, showModel(room, q.i, q.c, 0.13, false)); tt.add(t.g); t.g.rotation.y = 0.6; s = t; }
      return s.tt ? tshot : s.shot;
    },
    paint(n, c) { const s = room.show.find((x) => x.q === S.list[n]); if (s) s.M.u.uPaint.value.setHex(c); },
    reset() { for (const s of room.show) s.M.u.uPaint.value.setHex(s.q.c); },
  });
}

// ---- il menu (js/shopmenu.js): l'elenco dei veicoli in vendita; scelto uno, la camera lo inquadra, ←→ il colore, Compra.
// Vendi: il veicolo con cui sei arrivato (qui fuori, entro 30 m) o uno del tuo garage. C: contesto di main.js (SHOPC) con
// C.room() la stanza, C.frame(f) l'inquadratura, C.deal lo sportello (dealDesk)
export function dealerMenu(C, shop) {
  const S = stock(shop), D = C.deal; let page = 'list', cur = 0, col = 0, cols = [], cand = [], sel = null, done = '';
  const room = () => C.room(), G = () => C.G;
  const look = (n) => { const B = room(); if (B && B.exhibit) C.frame(B.exhibit(n)); };
  const toList = () => { page = 'list'; C.frame(null); const B = room(); if (B && B.reset) B.reset(); };
  const sellRow = (c) => {
    const v = VEHICLES[c.i], where = c.far ? 'Nel tuo garage' : 'Qui fuori';
    const no = v.hero ? 'È la tua auto di sempre: non si vende' : v.w === 0 ? (v.siren ? 'Veicolo di servizio: non lo compra nessuno' : v.bici ? 'Le biciclette qui non le trattano' : 'Mezzo da lavoro: qui non lo trattano')
      : !!v.two !== S.moto ? (S.moto ? 'Qui trattano solo moto e scooter' : 'Qui trattano solo auto: le moto al concessionario di moto') : c.fire ? 'Sta bruciando!' : '';
    return { id: 'sel', c, t: v.n, p: no ? 0 : usedPrice(c.i, c.s, c.reg, c.t), plus: !no, off: !!no, sub: no || where + ' · ' + (c.reg ? 'registrato a tuo nome' : 'senza documenti') + (tuneSummary(c.t || {}) ? ' · elaborato' : '') };
  };
  return {
    title: shop.n,
    tip: ['conc2', 'Scegli un veicolo: la camera te lo mostra. ' + (C.touch ? 'Toccando i cerchi' : 'Con ←→') + ' cambi colore; comprato, ti aspetta sulla strada davanti alla porta, registrato a tuo nome.', 10],
    caption: () => (page === 'list' ? (done || S.n + ' · in vendita') : page === 'veh' ? nomeCasa(VEHICLES[S.list[cur].i]) + ' · ' + colorName(cols[col]) : page === 'sell' ? 'Vendi un veicolo' : 'Vuoi venderlo?'),
    hint: () => (page === 'veh' ? '←→ colore · Invio compra · Esc indietro' : page === 'list' ? '↑↓ scegli · Invio guarda · Esc esci' : '↑↓ scegli · Invio conferma · Esc indietro'),
    back() { if (page === 'list') return false; if (page === 'sell1') page = 'sell'; else toList(); return true; },
    pal: () => (page === 'veh' ? { list: cols.map((c) => ({ c: hex(c), n: colorName(c) })), sel: col, pick: (k) => { col = k; const B = room(); if (B && B.paint) B.paint(cur, cols[col]); } } : null),
    items() {
      const money = G().money;
      if (page === 'veh') {
        const q = S.list[cur], full = D.full(), short = q.p - money;
        return [{ id: 'buy', t: 'Compra', p: q.p, off: full || short > 0, sub: full ? 'Garage pieno: vendine uno o toglilo dal menu, sezione Garage' : short > 0 ? 'Ti mancano ' + euro(short) : 'Ti aspetta qui fuori, registrato a tuo nome' },
          { id: 'back', t: 'Indietro', p: 0, sub: 'Gli altri veicoli' }];
      }
      if (page === 'sell') {
        const L = cand.map(sellRow);
        if (!L.length) L.push({ id: 'none', t: 'Niente da vendere', p: 0, off: true, sub: 'Vieni col veicolo e lascialo qui fuori, o registralo in officina' });
        L.push({ id: 'back', t: 'Indietro', p: 0, sub: 'Torna ai veicoli in vendita' }); return L;
      }
      if (page === 'sell1') { const r = sellRow(sel); return [{ id: 'sellok', t: 'Vendi ' + r.t, p: r.p, plus: true, sub: r.sub }, { id: 'sellno', t: 'Annulla', p: 0, sub: 'Lo tieni' }]; }
      const L = S.list.map((q, n) => ({ id: 'v:' + n, t: nomeCasa(VEHICLES[q.i]), p: q.p, sub: specLine(q.i) + (q.epoca ? ' · d\'epoca' : q.used ? ' · usato' : '') }));
      L.push({ id: 'sell', t: 'Vendi un veicolo', p: 0, sub: S.moto ? 'Il tuo scooter o la tua moto' : 'Quello con cui sei arrivato o uno del garage' }, { id: 'exit', t: 'Esci', p: 0, sub: 'Torna in strada' });
      return L;
    },
    pick(it, M) {
      const B = room();
      if (it.id.startsWith('v:')) { cur = +it.id.slice(2); cols = colorsOf(S.list[cur].i); if (!cols.includes(S.list[cur].c)) cols[0] = S.list[cur].c; col = cols.indexOf(S.list[cur].c); page = 'veh'; done = ''; look(cur); M.sel = 0; C.talk(1.0); return; }
      if (it.id === 'back') { this.back(); M.sel = 0; return; }
      if (it.id === 'sell') { page = 'sell'; cand = D.mine(shop); done = ''; C.frame(null); M.sel = 0; return; }
      if (it.id === 'sel') { sel = it.c; page = 'sell1'; M.sel = 0; return; }
      if (it.id === 'sellno') { page = 'sell'; M.sel = 0; return; }
      if (it.id === 'sellok') {
        const r = sellRow(sel); if (r.off) return;
        const msg = D.sell(sel, r.p, shop); cand = D.mine(shop); page = 'sell'; M.sel = 0; M.busy = 1.0; C.talk(1.4); done = '';
        C.flash(msg); return;
      }
      if (it.id === 'buy') {
        const q = S.list[cur]; if (G().money < q.p || D.full()) return;
        const name = D.buy(q.i, cols[col], q.p, shop); if (B && B.reset) B.reset();
        toList(); M.sel = 0;
        if (!name) { done = 'Qui davanti non c\'è dove consegnarlo'; return; }
        done = 'Comprato! ' + name + ' ti aspetta qui fuori'; M.busy = 1.2; C.talk(1.6);
      }
    },
  };
}

// ---- lo sportello: comprare e vendere toccano il garage (G.garage, js/main.js gt42) e i veicoli in giro. X: agganci di main.js
//   { G, world, scene, car, traffic, LEFT, GAR_MAX, now(), setNow(M, x, y, z, a), vehModel, leaveBehind, dropLeft, audio, help, flash, writeSave }
export function dealDesk(X) {
  const own = (M) => M.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // dove consegnarlo: sulla strada più vicina davanti alla porta, accostato a destra dalla parte della porta (nel verso di marcia se
  // è a senso unico), libero da altri veicoli. Si prova dal punto davanti alla porta verso i lati; un'auto in sosta proprio davanti
  // si sposta (sparisce) piuttosto che consegnarlo lontano: costa come 8 m di strada in più
  const TRY = [];
  for (const q of [0, 5, -5, 10, -10, 15, -15, 22, -22]) for (const take of [false, true]) TRY.push([q, take, Math.abs(q) + (take ? 8 : 0)]);
  TRY.sort((a, b) => a[2] - b[2]);
  function spot(d, i, skipNow = false) {
    const v = VEHICLES[i], sa = Math.sin(d.a), ca = Math.cos(d.a), N = X.now(), cars = [];
    if (!skipNow && !N.dead) cars.push([X.car.x, X.car.z]);
    for (const o of X.LEFT) cars.push([o.x, o.z]); for (const c of X.traffic.cars) if (!c.dead) cars.push([c.x, c.z]);
    const gap = v.two ? 2.6 : 4.9;
    for (const [q, take] of TRY) {
      const r = X.world.nearestRoad(d.x - sa * 3 + ca * q, d.z - ca * 3 - sa * q, 40); if (!r) continue;
      let a = r.a, rx = -Math.cos(a), rz = Math.sin(a), side = rx * (d.x - r.x) + rz * (d.z - r.z) >= 0 ? 1 : -1;
      if (!r.oneway && side < 0) { a += Math.PI; rx = -rx; rz = -rz; side = 1; }
      const off = Math.max(0, r.hw - (v.two ? 0.75 : 1.25)), x = r.x + rx * off * side, z = r.z + rz * off * side;
      if (Math.hypot(x - d.x, z - d.z) > 32 || cars.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < gap)) continue;
      const pk = X.world.parkedNear(x, z, gap - 0.3);
      if (pk) { if (!take) continue; X.world.takeParked(pk); }
      return { x, z, a, y: X.world.surfaceAt(x, z, (d.y ?? X.world.groundAt(x, z)) + 1.5) };
    }
    const r = X.world.nearestRoad(d.x, d.z, 250); return r ? { x: r.x, z: r.z, a: r.a, y: X.world.surfaceAt(r.x, r.z, X.world.groundAt(r.x, r.z) + 1.5) } : null;
  }
  // via il veicolo che guido (venduto): al suo posto la Maestrale, quella lasciata in giro o una nuova davanti alla porta
  function dropNow(d) {
    const old = X.now(); X.scene.remove(old.group); if (old.mat) old.mat.dispose(); if (old.dmg && old.dmg.dispose) old.dmg.dispose();
    const o = X.LEFT.find((q) => !q.wreck && VEHICLES[q.M.veh].hero);
    if (o) { X.dropLeft(o, true); X.setNow(o.M, o.x, o.y, o.z, o.yaw); return ''; }
    const s = spot(d, VEH.maestrale, true) || { x: X.car.x, y: X.car.y, z: X.car.z, a: X.car.yaw }, M = X.vehModel(VEH.maestrale, X.G.heroC); X.scene.add(M.group); X.setNow(M, s.x, s.y, s.z, s.a);
    return ' La Maestrale GT ti aspetta qui fuori.';
  }
  return {
    full: () => X.G.garage.length >= X.GAR_MAX,
    spot,
    // comprato: soldi, garage, modello nuovo sulla strada; quello che guidavo resta dov'è (tra i lasciati) e il nuovo diventa il mio
    buy(i, c, p, d) {
      const G = X.G, v = VEHICLES[i], s = spot(d, i); if (!s) return null;   // nessuna strada qui davanti (non capita): niente vendita
      X.addMoney(-p, v.n); X.audio.cash();
      G.garN = (G.garN || 0) + 1; const e = { id: G.garN, k: v.k, c, vd: null }; G.garage.push(e);
      const M = X.vehModel(i, c); M.reg = e.id; own(M); X.scene.add(M.group);
      X.leaveBehind(); X.setNow(M, s.x, s.y, s.z, s.a);
      G.st.vbuy = (G.st.vbuy || 0) + 1; X.writeSave();
      X.help.tip('conc3', 'Il veicolo nuovo ti aspetta sulla strada davanti alla porta. È registrato a tuo nome: dal menu, sezione Garage, te lo fai portare dove sei.', 10);
      return v.n;
    },
    // i miei veicoli da vendere: quello che guidavo e quelli lasciati qui fuori (entro 30 m dalla porta), poi quelli del garage
    mine(d) {
      const L = [], N = X.now(), near = (x, z) => Math.hypot(x - d.x, z - d.z) < 30, seen = new Set(), st = (M) => (M.dmg ? M.dmg.state() : null), fire = (M) => !!(M.dmg && M.dmg.fireT >= 0), vola = (M) => !!VEHICLES[M.veh].volo;   // qui si trattano auto e moto, non aerei (gt59)
      if (!N.dead && !vola(N) && near(X.car.x, X.car.z)) { L.push({ now: true, i: N.veh, reg: N.reg || 0, s: st(N), t: N.tune, fire: fire(N) }); if (N.reg) seen.add(N.reg); }
      for (const o of X.LEFT) if (o.mine && !o.wreck && !o.M.dead && !vola(o.M) && near(o.x, o.z)) { L.push({ o, i: o.M.veh, reg: o.M.reg || 0, s: st(o.M), t: o.M.tune, fire: fire(o.M) }); if (o.M.reg) seen.add(o.M.reg); }
      for (const e of X.G.garage) if (!seen.has(e.id) && VEH[e.k] !== undefined) { const M = N.reg === e.id ? N : null; L.push({ e, i: VEH[e.k], reg: e.id, s: M ? st(M) : e.vd, t: M ? M.tune : e.t, far: true }); }
      return L;
    },
    // venduto: soldi, via dal garage, via il modello (ovunque sia)
    sell(c, p, d) {
      const G = X.G, v = VEHICLES[c.i], N = X.now(); let msg = 'Venduto: + ' + euro(p) + (c.reg ? '' : ' (senza documenti)');
      if (c.reg) G.garage = G.garage.filter((e) => e.id !== c.reg);
      const lo = c.o || (c.reg ? X.LEFT.find((o) => o.M.reg === c.reg) : null); if (lo) X.dropLeft(lo);
      if (c.now || (c.reg && N.reg === c.reg)) msg += dropNow(d);
      X.addMoney(p); X.audio.cash(); G.st.vsold = (G.st.vsold || 0) + 1; X.writeSave();
      return msg.replace('Venduto', v.n + ' venduto');
    },
  };
}
