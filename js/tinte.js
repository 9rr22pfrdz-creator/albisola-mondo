// Tinte delle carrozzerie (gt64): quali colori girano per strada e quanto spesso, contati a occhio nelle vie, e che cosa si ricava da un
// colore. Un veicolo è solo { tipo, colore }: così lo salvano la partita, il garage e i posti in sosta. Finitura (pastello, metallizzata),
// velo di polvere e tetto nero si ricavano quindi dal colore stesso, con una regola sola, uguale per la stessa auto in sosta, nel traffico,
// guidata o ammaccata. I colori scelti dal giocatore e quelli salvati restano come sono: qui si legge soltanto.

export const PASTELLO = 0, METALLO = 1, OPACA = 2, PERLA = 3;   // perlata dalle elaborazioni (Tinta.finitura, js/models.js), opaca e perlata anche in qualche tavolozza
// [colore, peso, finitura]
const P = PASTELLO, M = METALLO;
const STRADA = [['#eceae2', 20, P], ['#f2f4f5', 11, P], ['#0c0d10', 14, M], ['#141a22', 7, M], ['#b7babd', 14, M], ['#7b8084', 5, M], ['#43474c', 6, M], ['#a5191d', 4, P], ['#651a26', 4, M],
  ['#1b2a48', 5, M], ['#2b5a96', 2, M], ['#7fa6bd', 3, M], ['#e0bc2a', 1.3, P], ['#b7c23a', 0.4, M], ['#b0a287', 1.8, M], ['#24402f', 1, M], ['#c35a22', 0.5, P]];
const VIVACI = [['#b5161a', 26, P], ['#0c0d10', 17, M], ['#f2f4f5', 14, P], ['#43474c', 11, M], ['#e0bc2a', 9, P], ['#1f4f9e', 12, M], ['#b7babd', 5, M], ['#c35a22', 4, P], ['#24402f', 2, M]];   // sportive e moto
const SCURE = [['#0c0d10', 34, M], ['#43474c', 18, M], ['#b7babd', 14, M], ['#1b2a48', 14, M], ['#141a22', 10, M], ['#f2f4f5', 10, P]];                                                                   // ammiraglie
const LAVORO = [['#f2f4f5', 45, P], ['#eceae2', 40, P], ['#b7babd', 6, M], ['#2b5a96', 3, M], ['#a5191d', 2, P], ['#7b8084', 4, M]];                                                                     // furgoni e cassonati
// tavolozze delle auto disegnate (gt65, campo pal in js/vehicles.js): peso su 100 di ogni tinta
const T0 = { bianco: ['#eceae2', P], freddo: ['#f2f4f5', P], nero: ['#0c0d10', M], neroblu: ['#141a22', M], argento: ['#b7babd', M], grigio: ['#7b8084', M], antracite: ['#43474c', M], rosso: ['#a5191d', P], scuro: ['#651a26', M], notte: ['#1b2a48', M],
  blu: ['#2b5a96', M], polvere: ['#7fa6bd', M], giallo: ['#e0bc2a', P], lime: ['#b7c23a', M], bronzo: ['#b0a287', M], verde: ['#24402f', M], arancio: ['#c35a22', P], vivo: ['#c4141a', P], acceso: ['#2f78c8', M], sabbia: ['#c2b28c', P], militare: ['#4b5338', OPACA],
  acido: ['#8fc21e', PERLA], canna: ['#6c7074', OPACA], caldo: ['#c9ccca', M],   // (gt66) verde acido, grigio opaco, argento caldo
  crema: ['#e6dcc0', P], acqua: ['#9cc7b8', P], celeste: ['#a9cbe0', P], beige: ['#cfc2a0', P], stinto: ['#9c4038', P], jeans: ['#4a6480', P], stanco: ['#ddd9cc', P] };   // (gt68) chiare da piccola tonda; le ultime quattro prese dal sole, senza più il lucido del metallo
const PAL = Object.fromEntries(Object.entries({
  base: { bianco: 15, freddo: 11, grigio: 9, antracite: 9, nero: 13, neroblu: 6, argento: 14, notte: 8, blu: 3, rosso: 4, scuro: 3, bronzo: 3, polvere: 2 },
  piccole: { bianco: 22, freddo: 11, argento: 12, grigio: 6, antracite: 4, nero: 9, rosso: 9, scuro: 3, notte: 5, blu: 4, polvere: 7, giallo: 3, lime: 2, bronzo: 2, arancio: 1 },
  cross: { bianco: 17, freddo: 8, grigio: 13, nero: 12, antracite: 8, arancio: 8, rosso: 7, blu: 7, lime: 3, bronzo: 9, polvere: 8 },
  pastello: { bianco: 24, crema: 12, grigio: 9, nero: 12, acqua: 8, celeste: 10, rosso: 8, giallo: 4, notte: 7, bronzo: 6 },
  spente: { stanco: 30, stinto: 18, beige: 14, jeans: 14, argento: 16, verde: 8 },
  epoca: { vivo: 26, bianco: 20, crema: 14, celeste: 10, acqua: 8, giallo: 8, notte: 8, verde: 6 },
  duetinte: { freddo: 24, nero: 18, rosso: 16, antracite: 14, blu: 10, verde: 9, bronzo: 9 },
  vivaci: { nero: 17, antracite: 14, freddo: 18, vivo: 17, acceso: 12, giallo: 6, arancio: 4, grigio: 12 },
  scure: { nero: 27, neroblu: 12, antracite: 15, grigio: 10, argento: 12, notte: 10, freddo: 11, bronzo: 3 },
  nere: { nero: 58, antracite: 16, canna: 14, freddo: 12 },
  italiane: { vivo: 24, scuro: 12, freddo: 16, nero: 17, antracite: 12, argento: 7, notte: 12 },
  bosco: { bianco: 24, verde: 20, sabbia: 14, militare: 12, rosso: 10, argento: 12, polvere: 8 },
  fatica: { bianco: 34, argento: 14, antracite: 14, nero: 14, militare: 8, rosso: 8, notte: 8 },
  chiare: { bianco: 60, freddo: 25, argento: 6, grigio: 4, notte: 3, rosso: 2 },
  acide: { acido: 24, arancio: 22, giallo: 20, freddo: 16, nero: 12, canna: 6 },
  rosse: { vivo: 62, giallo: 9, nero: 10, freddo: 9, canna: 10 },
  futuro: { caldo: 45, freddo: 25, canna: 18, polvere: 12 },
  elettriche: { freddo: 34, antracite: 18, nero: 18, acceso: 14, vivo: 10, argento: 6 },
}).map(([k, q]) => [k, Object.entries(q).map(([c, w]) => [T0[c][0], w, T0[c][1]])]));
const VERNICI = [[0x0b0c0f, M], [0xf2f2ee, P], [0xb3b6ba, M], [0x4b5056, M], [0xc41616, P], [0x7a1222, M], [0x1d4fa3, M], [0x8fc6e8, P], [0x1e6b3a, M], [0xe8b818, P], [0xe0661c, P], [0x5a2a6e, M]];   // quelle dell'officina e del concessionario

const num = (s) => parseInt(s.slice(1), 16), somma = (T) => T.reduce((s, q) => s + q[1], 0);
const h01 = (h) => { let x = Math.imul(h | 0, 0x9E3779B1); x ^= x >>> 15; x = Math.imul(x, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
const TAV = new Map(); for (const [s, , f] of [...STRADA, ...VIVACI, ...LAVORO]) TAV.set(num(s), f);
for (const L of Object.values(PAL)) for (const [s, , f] of L) if (!TAV.has(num(s))) TAV.set(num(s), f);
const FISSE = new Map(VERNICI);

// colore di un veicolo nato in strada. h: numero dell'auto (la posizione, in sosta). Ogni canale si scosta al più di 1 su 255: non si vede,
// ma due bianche hanno numeri diversi, e da lì polvere e tetto diversi. Il punto di mezzo (13: tinta esatta) è la vernice appena uscita dall'officina
export function tintaStrada(v, h = 0) {
  const T = PAL[v.pal] || (v.vivid ? VIVACI : v.sober ? SCURE : v.pale ? LAVORO : STRADA); let x = h01(h * 3 + 11) * somma(T), c = T[0]; for (const q of T) if ((x -= q[1]) < 0) { c = q; break; }
  let n = Math.floor(h01(h * 5 + 71) * 26); if (n > 12) n++; const a = num(c[0]), k = (s, d) => { const y = ((a >> s) & 255) + d; return Math.min(255, Math.max(0, y)) << s; };
  return k(16, n % 3 - 1) | k(8, Math.floor(n / 3) % 3 - 1) | k(0, Math.floor(n / 9) - 1);
}
const _r = { f: 0, pol: 0, tetto: 0 }, NOTE = new Map();
// che cosa si ricava da un colore: f finitura, pol polvere (0…0.35), n scostamento dalla tinta (13 esatta, -1 non è una tinta di strada)
function leggi(hex) {
  let q = NOTE.get(hex); if (q) return q; const r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255; let f = -1, n = -1;
  if (FISSE.has(hex)) f = FISSE.get(hex);
  else for (let k = 0; k < 27 && f < 0; k++) { const m = (k * 14 + 13) % 27, a = r - (m % 3 - 1), c = g - (Math.floor(m / 3) % 3 - 1), d = b - (Math.floor(m / 9) - 1); if (a < 0 || c < 0 || d < 0 || a > 255 || c > 255 || d > 255) continue; const t = TAV.get(a << 16 | c << 8 | d); if (t !== undefined) { f = t; n = m; } }
  if (f < 0) { const hi = Math.max(r, g, b), lo = Math.min(r, g, b); f = lo > 200 || (r === hi && hi > 130 && hi - lo > 110) ? PASTELLO : METALLO; }   // bianchi, rossi, gialli e arancio pieni: pastello
  if (NOTE.size > 4000) NOTE.clear(); NOTE.set(hex, q = { f, n, u: h01(hex + 5) }); return q;
}
// bicolori disegnate (campo bic: una su tante; 1 tutte, anche quelle riverniciate in officina): il tetto, e con lui specchi e alettone se la forma lo vuole, stacca dalla carrozzeria. Numeri che il file e lo
// shader conoscono (js/models.js): 9 nero, 10 bianco, 11 argento. Sulle scure bianco o argento, sui colori nero o bianco, sulle chiare nero
export function altroTetto(hex) {
  const r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255, hi = Math.max(r, g, b), u = h01(hex * 7 + 3); return hi < 110 ? (u < 0.55 ? 10 : 11) : hi - Math.min(r, g, b) > 45 && u > 0.6 ? 10 : 9;
}
// v (voce di VEHICLES, facoltativa): le vecchie e i mezzi da lavoro sono più impolverati; tetto = quota sopra la quale la vernice è nera, o il numero di un tetto di altro colore
export function aspetto(hex, v = null) {
  const q = leggi(hex); _r.f = q.f; _r.tetto = 0;
  _r.pol = v && v.old ? 0.17 + 0.18 * q.u : q.n < 0 || q.n === 13 ? 0.03 : v && (v.pale || v.big || v.gen === 'lavoro') ? 0.06 + 0.26 * q.u : 0.02 + 0.17 * q.u * q.u;
  if (v && v.bici) _r.pol = 0;
  if (v && v.tettoNero && !v.col && Math.max(hex >> 16 & 255, hex >> 8 & 255, hex & 255) > 110 && (q.n < 0 || q.n % 5 !== 0)) _r.tetto = v.P.mod ? 9 : v.P.hr - 0.13;   // versioni sportive: il tetto nero è di serie su tutte le tinte chiare e accese, meno una su cinque. Nelle forme disegnate lo segna il file, lungo la fuga: 9 è una quota che la lamiera non raggiunge
  else if (v && v.bic && (v.bic === 1 || q.n >= 0 && q.n !== 13 && q.n % v.bic === 0)) _r.tetto = altroTetto(hex);
  return _r;
}
// il colore di un'istanza (sosta, traffico) con dentro anche il suo aspetto: a ogni canale si somma il doppio di un intero, che lo shader
// (js/models.js) toglie. Un colore senza niente dentro (barche, biciclette) vale pastello pulito
export function tintaIstanza(c, hex, v) {
  const a = aspetto(hex, v); c.setHex(hex); c.r += 2 * a.f; c.g += 2 * Math.round(a.pol * 40); c.b += 2 * Math.round(a.tetto * 50); return c;
}
