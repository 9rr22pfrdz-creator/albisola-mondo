// Simboli delle mappe (gt73): che cos'è ogni posto e il suo quadratino, uguali sulla mappa grande (js/mappone.js), sulla minimappa e nella
// miniatura del menu di pausa (js/main.js). I segni sono quelli di js/icone.js.
import { tracciati } from './icone.js?v=gt102';
import { KINDN } from './menus.js?v=gt102';

// che cos'è ogni punto: [categoria, tipo nel menu, segno, precedenza (0 la più alta: resta sempre), da che ingrandimento si vede]
const FISSI = {
  auto: ['tuoi', 'Veicoli', 'auto', 0, 0], casa: ['tuoi', 'Case', 'casaTua', 0, 0], missione: ['missioni', 'Missioni', 'spunta', 0.2, 0], obiettivo: ['obiettivi', 'Obiettivi', 'bersaglio', 0.2, 0],
  ps: ['servizi', 'Pronto soccorso', 'ospedale', 1, 0], farmacia: ['servizi', 'Farmacie', 'croce', 6, 0.3], benzina: ['servizi', 'Distributori', 'benzina', 6, 0.3],
  officina: ['motori', 'Officine', 'chiave', 3, 0], gommista: ['motori', 'Gommisti', 'gomme', 5, 0.3], conc: ['motori', 'Concessionari', 'auto', 5, 0.3], concm: ['motori', 'Saloni di moto', 'moto', 5, 0.3], ricettatore: ['motori', 'Ricettatore', 'scambia', 2, 0],
  deposito: ['motori', 'Deposito', 'deposito', 3, 0],
  armeria: ['armi', 'Armerie', 'pistola', 3, 0], arma: ['armi', 'Da raccogliere', 'pistola', 7, 0.35], giubbotto: ['armi', 'Da raccogliere', 'scudo', 7, 0.35],
  gara: ['sfide', 'Gare', 'bandiera', 2, 0], velox: ['sfide', 'Autovelox', 'velox', 6, 0.2], anelli: ['sfide', 'Anelli in volo', 'anelli', 4, 0], lanci: ['sfide', 'Lanci di precisione', 'bersaglio', 4, 0],
  porto: ['mezzi', 'Barche', 'barca', 4, 0.15], idro: ['mezzi', 'Idrovolante', 'aereo', 4, 0.1], pista: ['mezzi', 'Campi di volo', 'aereo', 4, 0], eliporto: ['mezzi', 'Eliporti', 'elicottero', 4, 0.15],
  simbolo: ['luoghi', 'Luoghi simbolo', 'monumento', 7, 0.45], casello: ['luoghi', 'Caselli', 'strada', 7, 0.4], piazza: ['luoghi', 'Piazze e lungomari', 'spilla', 9, 1.2], stazione: ['luoghi', 'Stazioni', 'treno', 7, 0.4], paese: ['luoghi', 'Paesi e quartieri', 'spilla', 99, 0],
};
const LOCALI = { Bar: ['Bar', 'tazza'], Ristorante: ['Ristoranti', 'forchetta'], Pizzeria: ['Pizzerie', 'pizza'], 'Fast food': ['Fast food', 'panino'], Gelateria: ['Gelaterie', 'cono'], Pasticceria: ['Pasticcerie', 'dolce'], Pub: ['Pub', 'boccale'] };
const TAGLI = { Parrucchiere: ['Parrucchieri', 'forbici'], Barbiere: ['Barbieri', 'forbici'], 'Centro estetico': ['Centri estetici', 'specchio'] };
const STANZE = { mono: 'Monolocali', bilo: 'Bilocali', attico: 'Attici' };
export const ORDINE = ['Veicoli', 'Case', ...Object.values(FISSI).map((f) => f[1]), ...Object.values(LOCALI).map((f) => f[0]), 'Abbigliamento', 'Boutique', 'Calzature', 'Articoli sportivi', 'Sport e montagna', 'Pelletteria', 'Borse e pelletteria', ...Object.values(TAGLI).map((f) => f[0]), ...Object.values(STANZE)];
export function tipo(q) {
  if (q.k === 'bar' || q.k === 'cibo') { const l = LOCALI[q.t] || LOCALI[KINDN[q.food]] || LOCALI.Bar; return ['cibo', l[0], l[1], 8, 0.7]; }
  if (q.k === 'moda') return ['vesti', q.t, q.t === 'Calzature' ? 'scarpa' : 'maglia', 8, 0.7];
  if (q.k === 'cura') { const l = TAGLI[q.t] || TAGLI.Parrucchiere; return ['vesti', l[0], l[1], 8, 0.7]; }
  if (q.k === 'vendesi') return ['case', STANZE[q.d.sz] || 'Case', 'casa', 5, 0.25];
  if (q.k === 'officina' && q.t === 'Gommista') return FISSI.gommista;
  if (q.k === 'simbolo' && q.t === 'Casello') return FISSI.casello;
  return FISSI[q.k] || FISSI.piazza;
}

// il quadratino: chiaro per i posti comuni, colorato per i tuoi, blu la destinazione, giallo il segnaposto; spento quello di una cosa già fatta. Tondo quello che si raccoglie da terra:
// un'arma, col suo alone giallo, non si confonde con l'armeria
const TINTE = { chiaro: ['#f3f1ea', '#10224a', 'rgba(8,18,38,.9)'], mio: ['#35c46a', '#06140c', 'rgba(4,28,14,.95)'], dest: ['#1477f2', '#fff', '#fff'], segna: ['#f6c62f', '#081226', 'rgba(8,18,38,.9)'], spento: ['#a9b2c4', '#10224a', 'rgba(8,18,38,.75)'], cuore: ['#f3f1ea', '#e5412d', 'rgba(8,18,38,.9)'], terra: ['#10224a', '#ffd34d', '#ffd34d'] }, FATTI = new Map();
export const stile = (q) => (q.dest ? 'dest' : q.k === 'segna' ? 'segna' : q.k === 'arma' || q.k === 'giubbotto' ? 'terra' : q.mio ? 'mio' : 'chiaro');
export const LATO = 34;   // un quadratino intero, bordo e ombra compresi; quello che si vede è largo 25
// una telina già disegnata, d pixel per punto; pic: per la minimappa, segno più grande e più spesso. Si fa una volta sola per misura
export function bollo(ico, st, d, pic = false) {
  const k = ico + st + (pic ? 'p' : '') + d; let b = FATTI.get(k); if (b) return b; if (FATTI.size > 400) FATTI.clear(); b = document.createElement('canvas'); b.width = b.height = Math.round(LATO * d); const c = b.getContext('2d'), [f, i, o] = TINTE[st]; c.scale(d, d);
  const tondo = st === 'terra' || st === 'cuore', q = (x, y, l, r) => { if (tondo) r = l / 2; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + l, y, x + l, y + l, r); c.arcTo(x + l, y + l, x, y + l, r); c.arcTo(x, y + l, x, y, r); c.arcTo(x, y, x + l, y, r); c.closePath(); };
  if (!pic) { c.fillStyle = 'rgba(8,18,38,.28)'; q(5, 7, 24, 6.5); c.fill(); } c.fillStyle = o; q(4.5, 4.5, 25, 7); c.fill(); c.fillStyle = f; q(6, 6, 22, 5.5); c.fill();
  const s = (pic ? 0.78 : 0.7) * (tondo ? 0.86 : 1); c.translate(17 - 12 * s, 17 - 12 * s); c.scale(s, s); c.strokeStyle = c.fillStyle = i; c.lineWidth = pic ? 2.8 : 2.35; c.lineCap = c.lineJoin = 'round'; for (const [p, pieno] of tracciati(ico)) if (pieno) c.fill(p, 'evenodd'); else c.stroke(p); FATTI.set(k, b); return b;
}
// posti già presi sullo schermo: si mettono dal più importante, chi coprirebbe un altro resta fuori. Quadrati di mezzo lato l; niente oggetti nuovi
export class Posa {
  constructor(n = 96) { this.X = new Float32Array(n); this.Y = new Float32Array(n); this.L = new Float32Array(n); this.n = 0; }
  vuota() { this.n = 0; }
  prende(x, y, l) { const n = this.n; if (n >= this.X.length) return; this.X[n] = x; this.Y[n] = y; this.L[n] = l; this.n = n + 1; }
  libera(x, y, l) { for (let i = 0; i < this.n; i++) { const d = this.L[i] + l; if (Math.abs(this.X[i] - x) < d && Math.abs(this.Y[i] - y) < d) return false; } return true; }
}
