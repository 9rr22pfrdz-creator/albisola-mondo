// Elaborazioni delle officine (gt58): il catalogo, i prezzi e quello che ogni pezzo fa davvero alla fisica (js/car.js). Niente three.js:
// si prova da solo in node. La parte che si vede (assetto, cerchi, vetri, luci, alettone) è in js/tunelook.js.
// Un'elaborazione è un oggetto piccolo, uguale nel gioco e nel salvataggio: { tur: 2, nos: 1, alt: 1, altS: -1 … }
//   voce → stadio montato (assente = di serie); voce + 'S' → regolazione di un kit che si regola (altezza, barre, rapporti, colori)
//   pre: 1 → il motore era già elaborato prima del tetto di potenza (gt65): quest'auto tiene tutta la potenza che aveva
// I veicoli si passano come voci di VEHICLES (js/vehicles.js): qui servono val, two, cvt, bici, boat, plane, big, P (forma) e, da gt65, i
// campi gen (genere), tr (trazione), ev (elettrica); dove mancano genDi li ricava dagli altri.
import { Car, evT } from './car.js?v=gt69';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const RESO = 0.5;   // tornando di serie l'officina ridà metà del prezzo del pezzo

// ---- categorie (l'ordine è quello del menu) con l'icona di js/icone.js
export const TUNE_CAT = [
  { id: 'mot', n: 'Motore', ico: 'motore' },
  { id: 'nos', n: 'NOS', ico: 'nos' },
  { id: 'tra', n: 'Trasmissione', ico: 'cambio' },
  { id: 'ass', n: 'Assetto', ico: 'assetto' },
  { id: 'gom', n: 'Gomme, freni, peso', ico: 'gomme' },
  { id: 'asp', n: 'Aspetto', ico: 'pennello' },
];
// ---- colori che si possono scegliere
export const RIMS = [['Di serie', null], ['Nero', '#17181b'], ['Antracite', '#4a4e55'], ['Bianco', '#eef0f1'], ['Oro', '#c79a3a'], ['Bronzo', '#8a5a34'], ['Rosso', '#b3201c'], ['Cobalto', '#1f4fa8'], ['Verde acido', '#8fc62a']];
export const NEON = [['Azzurro', '#38b6ff'], ['Blu', '#2f55ff'], ['Bianco', '#f2f5ff'], ['Verde', '#35f06a'], ['Giallo', '#ffc52e'], ['Rosso', '#ff3030'], ['Viola', '#b44bff']];
// disegni dei cerchi: quelli di data/auto/cerchi.bin (tools/auto_ruote.py; quali, in OFFICINA di tools/pacchi.py), buoni per tutte le auto. Un disegno nuovo nel file è una riga in più qui, in fondo
export const DISEGNI = [['Di serie', null], ['Dieci razze', 'razze10'], ['Sette razze', 'razze7'], ['Cinque razze doppie', 'doppie5'], ['Copricerchi pieni', 'coppa'], ['Acciaio nudo', 'ferro'], ['Cinque petali', 'petali5'], ['A raggi', 'raggi'], ['Disco', 'disco']];
export const FLAME = [['Azzurra', '#4fb2ff'], ['Blu', '#3b5bff'], ['Verde', '#46ff8a'], ['Arancio', '#ff8a2a'], ['Rossa', '#ff3a2e'], ['Bianca', '#e8f1ff']];

// ---- voci. k: prezzo di ogni stadio (quota della base del veicolo, tuneBase); st: nomi degli stadi; due: solo se vale anche sui
// due ruote; set: le posizioni di un kit che si regola [valore, nome, colore]; ok: quali veicoli
const el = (v) => !!v.ev && !v.two;
export const TUNE = [
  { id: 'ecu', cat: 'mot', n: 'Centralina', d: 'Mappa nuova: più coppia a tutti i giri.', st: ['Mappa stradale', 'Mappa sportiva', 'Mappa da gara'], k: [0.06, 0.12, 0.2], due: true },
  { id: 'asp', cat: 'mot', n: 'Aspirazione', d: 'Filtro e condotti: il motore respira meglio.', st: ['Filtro sportivo', 'Condotti da gara'], k: [0.04, 0.09], due: true },
  { id: 'cam', cat: 'mot', n: 'Testata e camme', d: 'Più giri e più tiro in alto, un filo meno in basso.', st: ['Camme sportive', 'Testata da gara'], k: [0.1, 0.2], due: true },
  { id: 'sca', cat: 'mot', n: 'Scarico', d: 'Più cavalli e voce più piena; in rilascio scoppietta e sputa fuoco.', st: ['Terminale sportivo', 'Scarico libero', 'Scarico da gara'], k: [0.04, 0.08, 0.13], due: true },
  { id: 'tur', cat: 'mot', n: 'Turbina', d: 'Tanta coppia dai medi in su, dopo un attimo d\'attesa.', st: ['Turbina piccola', 'Turbina grande', 'Doppia turbina'], k: [0.16, 0.28, 0.42] },
  { id: 'vol', cat: 'mot', n: 'Volano e frizione', d: 'Partenze più svelte e cambiate più corte.', st: ['Volano leggero', 'Frizione da gara'], k: [0.04, 0.08], due: true },

  { id: 'nos', cat: 'nos', n: 'Bombola', d: 'Uno scatto a comando. Si ricarica da sola guidando.', st: ['Piccola, 3 secondi', 'Media, 4,5 secondi', 'Grande, 6 secondi'], k: [0.08, 0.15, 0.24], due: true },
  { id: 'fia', cat: 'nos', n: 'Fiammata', d: 'Il colore del fuoco dagli scarichi quando spingi.', of: 'nos', set: FLAME.map(([n, c], i) => [i, n, c]), def: 0, k: [0], due: true, ok: (v) => !v.ev },

  { id: 'cmb', cat: 'tra', n: 'Cambio rapido', d: 'Cambiate più veloci: meno tempo senza spinta.', st: ['Innesti corti', 'Cambio da gara'], k: [0.07, 0.15], due: true, ok: (v) => !v.cvt },
  { id: 'rap', cat: 'tra', n: 'Rapporti', d: 'Corti: più scatto. Lunghi: più velocità di punta.', set: [[-1, 'Corti'], [0, 'Di serie'], [1, 'Lunghi']], def: -1, k: [0.08, 0.08], due: true, ora: 2 },   // ora (gt65): quelli rifatti, che si montano oggi; 1 sono quelli di prima, e su chi li ha restano com'erano
  { id: 'lsd', cat: 'tra', n: 'Differenziale autobloccante', d: 'Non pattina in uscita di curva e in partenza.', st: ['Montato'], k: [0.1] },
  { id: 'awd', cat: 'tra', n: 'Trazione integrale', d: 'La spinta va su quattro ruote: parte forte e tiene anche nell\'acqua bassa.', st: ['Montata'], k: [0.28], ok: (v) => !v.big },

  { id: 'alt', cat: 'ass', n: 'Altezza', d: 'Più basso tiene di più; più alto salta e guada meglio.', set: [[-2, 'Rasoterra'], [-1, 'Ribassato'], [0, 'Di serie'], [1, 'Rialzato']], def: -1, k: [0.07], ok: (v) => !v.big },
  { id: 'mol', cat: 'ass', n: 'Molle e ammortizzatori', d: 'La scocca si corica e s\'impunta di meno, le gomme lavorano meglio.', st: ['Sportivi', 'Regolabili', 'Da gara'], k: [0.05, 0.1, 0.16], due: true },
  { id: 'bar', cat: 'ass', n: 'Barre antirollio', d: 'Davanti rigide: va dritto e sicuro. Dietro rigide: gira il retro.', set: [[-2, 'Molto stabile'], [-1, 'Stabile'], [0, 'Neutro'], [1, 'Vivace'], [2, 'Molto vivace']], def: 0, k: [0.05] },
  { id: 'ste', cat: 'ass', n: 'Sterzo diretto', d: 'Le ruote seguono il comando più in fretta.', st: ['Sportivo', 'Da gara'], k: [0.04, 0.09] },
  { id: 'dri', cat: 'ass', n: 'Kit da derapata', d: 'Più angolo di sterzo e retro che scivola senza girarsi.', st: ['Leggero', 'Completo'], k: [0.08, 0.15], ok: (v) => !v.big },

  { id: 'gom', cat: 'gom', n: 'Gomme', d: 'Più presa in curva, in frenata e in partenza.', st: ['Sportive', 'Semi da pista', 'Da pista'], k: [0.05, 0.1, 0.18], due: true },
  { id: 'fre', cat: 'gom', n: 'Freni', d: 'Dischi e pinze più grandi: ti fermi prima.', st: ['Dischi sportivi', 'Pinze grandi', 'Da gara'], k: [0.05, 0.1, 0.17], due: true },

  { id: 'leg', cat: 'gom', n: 'Alleggerimento', d: 'Meno chili: accelera, frena e curva meglio.', st: ['Interni leggeri', 'Cofano e portiere leggeri', 'Da gara'], k: [0.07, 0.15, 0.26], due: true },
  { id: 'ala', cat: 'ass', n: 'Alettone', d: 'Schiaccia l\'auto a terra in velocità; toglie un filo di punta.', st: ['Discreto', 'Da gara'], k: [0.05, 0.1], ok: (v) => !v.big && !(v.P && (v.P.bed || v.P.cargo)) },

  { id: 'cer', cat: 'asp', n: 'Cerchi', d: 'Verniciati del colore che vuoi.', set: RIMS.map(([n, c], i) => [i, n, c]), def: 1, k: [0.03] },
  { id: 'vet', cat: 'asp', n: 'Vetri scuri', d: 'Pellicola sui vetri: dentro si vede meno.', st: ['Leggeri', 'Scuri', 'Neri'], k: [0.015, 0.02, 0.025] },
  { id: 'neo', cat: 'asp', n: 'Luci sotto la scocca', d: 'Una luce colorata sull\'asfalto, di notte si vede da lontano.', set: NEON.map(([n, c], i) => [i, n, c]), def: 0, k: [0.03], ok: (v) => !v.big },

  // (gt65) da qui in giù le voci nuove, sempre in coda. Prima le elettriche: al posto di centralina, scarico, turbina e bombola
  { id: 'inv', cat: 'mot', n: 'Mappa dell\'inverter', d: 'Più corrente al motore, e il limite di velocità un po\' più in là.', st: ['Mappa stradale', 'Mappa sportiva', 'Mappa da gara'], k: [0.06, 0.12, 0.2], ok: el },
  { id: 'raf', cat: 'mot', n: 'Raffreddamento', d: 'Il motore scalda meno e tiene la potenza anche in alto.', st: ['Radiatore grande', 'Circuito da gara'], k: [0.05, 0.1], ok: el },
  { id: 'bat', cat: 'mot', n: 'Pacco batteria', d: 'Celle che danno più corrente tutta insieme.', st: ['Celle sportive', 'Celle da gara'], k: [0.14, 0.26], ok: el },
  { id: 'mel', cat: 'mot', n: 'Motore più grande', d: 'Più coppia da fermo e più potenza.', st: ['Maggiorato', 'Da gara'], k: [0.16, 0.3], ok: el },
  { id: 'mo2', cat: 'mot', n: 'Secondo motore', d: 'Uno per asse: parte più forte e tira su quattro ruote, anche nell\'acqua bassa.', st: ['Montato'], k: [0.3], ok: el },
  { id: 'spu', cat: 'nos', n: 'Spunto', d: 'Tutta la corrente in un colpo, a comando. Si ricarica guidando, e prima se rallenti.', st: ['Corto, 3 secondi', 'Medio, 4,5 secondi', 'Lungo, 6 secondi'], k: [0.08, 0.15, 0.24], ok: el },
  { id: 'rec', cat: 'tra', n: 'Recupero', d: 'Quanto frena il motore quando alzi il piede: forte, in città il freno serve poco.', set: [[-1, 'Leggero'], [0, 'Di serie'], [1, 'Forte']], def: 1, k: [0.03], ok: el },
  { id: 'suo', cat: 'mot', n: 'Suono di marcia', d: 'La voce che l\'auto fa mentre va.', set: [[0, 'Di serie'], [1, 'Silenzioso'], [2, 'Profondo'], [3, 'Stellare']], def: 0, k: [0.02], ok: el },
  // aspetto, per tutte
  { id: 'fin', cat: 'asp', n: 'Finitura della vernice', d: 'Sul colore che hai: opaca non riflette, perlata cambia con la luce.', set: [[0, 'Di serie'], [2, 'Opaca'], [3, 'Perlata']], def: 2, k: [0.045], due: true },
  { id: 'dis', cat: 'asp', n: 'Forma dei cerchi', d: 'Il disegno; il colore si sceglie alla voce Cerchi.', set: DISEGNI.map(([n], i) => [i, n]), def: 1, k: [0.045], ok: (v) => !v.big },
];
export const TUNE_BY = Object.fromEntries(TUNE.map((q) => [q.id, q]));

// si può elaborare? Bici, barche e idrovolante no
export const tunable = (v) => !!v && !v.bici && !v.boat && !v.plane;
// chi la può avere addosso (è anche la regola dei salvataggi: resta larga, così un pezzo montato non sparisce mai). Un'elettrica non ha
// niente di quello che gira attorno a un motore a scoppio, e la seconda trazione gliela dà il secondo motore
const SCOPPIO = new Set(['ecu', 'asp', 'cam', 'sca', 'tur', 'vol', 'nos', 'cmb', 'awd']);
export const fits = (q, v) => tunable(v) && (v.two ? !!q.due : true) && (!q.ok || q.ok(v)) && !(v.ev && SCOPPIO.has(q.id));
const maxOf = (q) => (q.set ? q.ora || 1 : q.st.length);

// ---------------------------------------------------------------- generi (gt65): che cosa l'officina offre a chi, e fin dove arriva il motore
// tetto di potenza: quante volte quella di serie. Il guadagno si riduce in proporzione, non si taglia, così ogni stadio dà ancora qualcosa
export const TETTO = { piccola: 2.4, classica: 2.4, famiglia: 2.3, premium: 2.3, suv: 2.3, sportiva: 2, lavoro: 1.8, super: 1.6, elettrica: 1.6, servizio: 1 };
// stadio massimo per genere (0: non si monta); dove non c'è scritto vale tutto
const LIM = {
  classica: { ecu: 2, tur: 1, nos: 1, gom: 2, awd: 0, ala: 0 },
  lavoro: { sca: 2, tur: 2, nos: 2, leg: 1, ala: 0, dri: 0 },
  suv: { ala: 1, dri: 0 },
  super: { tur: 2 },
};
const SERVIZIO = { gom: 2, fre: 2, cer: 1, vet: 3, dis: 1 };   // sui mezzi di servizio solo questo
// genere di un veicolo: il campo, se c'è; se no si capisce dagli altri. Due ruote: nessuno (niente limiti né tetto)
export function genDi(v) {
  if (!tunable(v) || v.two) return null; if (v.gen) return v.gen; if (v.ev) return 'elettrica'; if (v.hero) return 'premium'; const P = v.P || {};
  if (v.siren || P.sign || P.bus) return 'servizio'; if (v.big || P.van || P.bed || P.cargo) return 'lavoro'; if (v.old) return 'classica';
  if (v.vivid) return v.val > 150000 ? 'super' : 'sportiva'; if (P.clad) return 'suv'; return v.val < 12500 ? 'piccola' : v.val > 40000 ? 'premium' : 'famiglia';
}
const cassa = (v) => !!(v.big || v.P && (v.P.van || v.P.bed || v.P.cargo || v.P.panel)), alta = (v, g) => g === 'suv' || g === 'super' && !!v.P && v.P.hr > 1.5;   // furgoni e cassoni di ogni genere; anche una da sogno può essere un SUV
// fin dove l'officina la monta oggi su quel veicolo (0: non la offre)
export function stMax(q, v) {
  if (!fits(q, v)) return 0; const n = maxOf(q), g = genDi(v), P = v.P || {}, i = q.id; if (!g) return n;
  if (g === 'servizio') return Math.min(n, SERVIZIO[i] || 0);
  let m = LIM[g] && i in LIM[g] ? LIM[g][i] : n; if (alta(v, g) && i in LIM.suv) m = Math.min(m, LIM.suv[i]);
  if (i === 'ala' && (cassa(v) || v.aperta || P.aperta || P.spoiler === 'wing')) m = 0;   // aperte: niente da stringere; chi ha già l'ala alta di serie se la tiene
  if (i === 'dri' && cassa(v)) m = 0;
  if ((i === 'awd' || i === 'mo2') && v.tr === 'int') m = 0;
  return Math.min(n, m);
}
// le posizioni di un kit che oggi si possono scegliere: chi porta roba va da serie a rialzato, i SUV mai rasoterra
export function posti(q, v) { const g = genDi(v); if (q.id !== 'alt' || !g) return q.set; const min = g === 'lavoro' || cassa(v) ? 0 : alta(v, g) ? -1 : -2; return q.set.filter((p) => p[0] >= min); }
// tutto quello che l'officina offre per quel veicolo, allo stadio più alto (modalità sviluppatore, tools/elabora.mjs), senza le voci date
export function tutto(v, senza = []) {
  const t = {}; for (const q of TUNE) { const m = q.of || senza.includes(q.id) ? 0 : stMax(q, v); if (!m) continue; t[q.id] = q.ora || m; if (q.set) { const P = posti(q, v); t[q.id + 'S'] = (P.find((p) => p[0] === q.def) || P[P.length - 1])[0]; } } return t;
}
// la stessa voce si chiama in un altro modo su certi generi
const NOMI = {
  classica: { ecu: { n: 'Messa a punto', d: 'Anticipo e carburazione fatti a mano: più coppia a tutti i giri.', st: ['Candele e anticipo', 'Carburazione fine', 'Mappa da gara'] } },
  elettrica: { rap: { n: 'Rapporto finale', d: 'Corto: più scatto. Lungo: più velocità di punta.', set: [[-1, 'Corto'], [0, 'Di serie'], [1, 'Lungo']] } },
};
export const voceDi = (id, v) => { const q = TUNE_BY[id], N = v && !v.two && NOMI[v.ev ? 'elettrica' : genDi(v)]; return N && N[id] ? { ...q, ...N[id] } : q; };
// quello che si vede nel menu: ciò che si può montare e, con l'elaborazione t, anche i pezzi montati prima di queste regole
export const itemsOf = (v, cat, t = null) => TUNE.filter((q) => q.cat === cat && (stMax(q, v) > 0 || !!t && t[q.id] > 0 && fits(q, v))).map((q) => voceDi(q.id, v));
export const catsOf = (v, t = null) => TUNE_CAT.filter((c) => itemsOf(v, c.id, t).length).map((c) => (c.id === 'nos' && v.ev ? { ...c, n: 'Spunto', ico: 'spunto' } : c));

// ---- salvataggi di prima del tetto (gt65): chi aveva già il motore elaborato se lo tiene com'era, potenza compresa, finché ha l'auto.
// Si segna una volta sola, al primo caricamento (js/main.js, G.tuneV)
export const MOTORE = ['ecu', 'asp', 'cam', 'sca', 'tur'], MOTORE_EV = ['inv', 'raf', 'bat', 'mel', 'mo2'];
export function segnaPrima(t) { if (t && typeof t === 'object' && MOTORE.some((id) => +t[id] >= 1)) t.pre = 1; return t; }

// ---- salvataggio: si tengono solo voci che esistono, che quel veicolo può montare, con stadi e posizioni validi
export function cleanTune(t, v) {
  const o = {}; if (!t || typeof t !== 'object' || !tunable(v)) return o;
  for (const q of TUNE) {
    if (!fits(q, v) || (q.of && !(o[q.of] > 0))) continue;
    if (q.of) { const s = t[q.id + 'S']; if (q.set.some((p) => p[0] === s) && s !== q.def) o[q.id + 'S'] = s; continue; }   // si regola insieme al suo pezzo, non si compra
    const l = Math.floor(+t[q.id]); if (!(l >= 1)) continue;
    o[q.id] = Math.min(l, maxOf(q));
    if (q.set) { const s = t[q.id + 'S']; o[q.id + 'S'] = q.set.some((p) => p[0] === s) ? s : q.def; }
  }
  if (t.pre && TETTO[genDi(v)] && !v.ev) o.pre = 1;
  return o;
}
export const isStock = (t) => { for (const k in t) if (t[k] && k !== 'pre') return false; return true; };
// per il salvataggio: niente se è di serie
export const packTune = (t) => (t && (t.pre || !isStock(t)) ? { ...t } : undefined);

// ---- prezzi: crescono col valore del veicolo, ma meno che in proporzione (una centralina non costa come mezza auto)
// (gt65) sotto i 2.000 euro la parte fissa è la metà: su un'auto da mille euro i pezzi non costano come su una da ventimila
export const tuneBase = (v) => (v.val < 2000 && !v.two ? 250 : 500) + 2.6 * Math.pow(v.val, 0.8);
const rnd = (x) => (x < 1000 ? Math.round(x / 10) * 10 : x < 10000 ? Math.round(x / 50) * 50 : Math.round(x / 100) * 100);
export const priceOf = (q, l, v) => (l > 0 && q.k[l - 1] ? Math.max(20, rnd(q.k[l - 1] * tuneBase(v))) : 0);
export const tuneValue = (t, v) => { let s = 0; for (const q of TUNE) if (t && t[q.id] > 0) s += priceOf(q, t[q.id], v); return s; };
export const resale = (t, v) => { let s = 0; for (const q of TUNE) if (t && t[q.id] > 0) s += Math.round(priceOf(q, t[q.id], v) * RESO / 10) * 10; return s; };

// ---- scelte di una voce sul veicolo v elaborato con t: [{ n, on, own, cost (negativo: soldi che tornano), c colore, next elaborazione
// che ne viene fuori }]. Passando a un altro stadio l'officina si riprende il pezzo vecchio a metà prezzo
export function choices(v, t, id) {
  const q = voceDi(id, v), l = t[id] || 0, max = stMax(q, v), P = q.set && posti(q, v), back = Math.round(priceOf(q, l, v) * RESO / 10) * 10, sv = t[id + 'S'];
  const ora = q.ora || 1, mk = (n, lv, s, on, cost, c, own) => { const nx = { ...t }; if (lv) nx[id] = lv; else delete nx[id]; if (s === undefined) delete nx[id + 'S']; else nx[id + 'S'] = s; return { n, on, cost, c, own, next: cleanTune(nx, v) }; };
  if (q.of) return q.set.map(([s, n, c]) => { const nx = { ...t, [id + 'S']: s }; return { n, c, on: (sv ?? q.def) === s, own: true, cost: 0, lock: !(t[q.of] > 0), next: cleanTune(nx, v) }; });
  if (q.set) {
    const V = q.set.filter((p) => (max > 0 && P.includes(p)) || (l && (sv === p[0] || p[1] === 'Di serie')));   // le posizioni di oggi, più quella che ha già
    const L = V.map(([s, n, c]) => mk(n, l && sv === s ? l : ora, s, l ? sv === s : false, l ? 0 : priceOf(q, 1, v), c, !!l));
    const z = V.findIndex((p) => p[1] === 'Di serie');   // la posizione di serie del kit, finché il kit non c'è, è il veicolo com'è
    if (z >= 0 && !l) { L[z] = { ...L[z], on: true, own: true, cost: 0, next: cleanTune(t, v) }; }
    else if (z < 0) L.unshift(mk('Nessuna', 0, undefined, !l, l ? -back : 0, null, !l));
    return L;
  }
  return [mk('Di serie', 0, undefined, !l, -back, undefined, true), ...q.st.map((n, i) => mk(n, i + 1, undefined, l === i + 1, l === i + 1 ? 0 : Math.min(priceOf(q, i + 1, v) - back, i + 1 < l ? 0 : 1e9), undefined, l === i + 1)).filter((o, i) => i < max || i + 1 === l)];
}
// montato prima delle regole di oggi: resta, ma una volta smontato non torna
export const diPrima = (v, t, id) => { const q = TUNE_BY[id]; return !!q && !q.of && t[id] > 0 && (q.set ? !stMax(q, v) || !posti(q, v).some((p) => p[0] === t[id + 'S']) : t[id] > stMax(q, v)); };
// lo stadio montato, in breve: «Turbina grande», «Ribassato», «Di serie»
export function stageName(v, t, id) {
  const q = voceDi(id, v), l = t[id] || 0; if (q.of) return t[q.of] > 0 ? q.set.find((p) => p[0] === (t[id + 'S'] ?? q.def))[1] : 'Serve la bombola';
  if (!l) return q.set && !q.set.some((p) => p[1] === 'Di serie') ? (q.id === 'bar' ? 'Di serie' : 'Nessuna') : 'Di serie';
  return q.set ? (q.set.find((p) => p[0] === t[id + 'S']) || q.set[0])[1] : q.st[l - 1];
}
// «Elaborata: turbina, NOS, assetto» per il garage; niente se è di serie
const SHORT = [['tur', 'turbina'], ['nos', 'NOS'], [['ecu', 'asp', 'cam', 'vol', 'inv', 'raf', 'bat', 'mel'], 'motore'], ['mo2', 'due motori'], ['spu', 'spunto'], ['sca', 'scarico'], ['awd', 'integrale'], ['dri', 'derapata'], [['cmb', 'rap', 'lsd'], 'cambio'], ['rec', 'recupero'], [['alt', 'mol', 'bar', 'ste'], 'assetto'], ['gom', 'gomme'], ['fre', 'freni'], ['leg', 'peso'], ['ala', 'alettone'], [['cer', 'vet', 'neo', 'fin', 'dis', 'suo'], 'aspetto']];
export function tuneSummary(t, n = 4) {
  if (!t || typeof t !== 'object') return ''; const L = SHORT.filter(([k]) => (Array.isArray(k) ? k : [k]).some((q) => t[q] > 0)).map((q) => q[1]);
  return L.length ? 'Elaborata: ' + L.slice(0, n).join(', ') + (L.length > n ? ' e altro' : '') : '';
}

// ---------------------------------------------------------------- dalla spec di serie a quella elaborata
const PTS = [[0, 0], [800, 215], [1800, 305], [3000, 345], [4800, 345], [6200, 320], [7200, 280]];   // la coppia di js/car.js (gt51)
const tqAt = (x) => { for (let i = 1; i < PTS.length; i++) if (x <= PTS[i][0]) { const [a, b] = PTS[i - 1], [c, d] = PTS[i]; return b + (d - b) * (x - a) / (c - a); } return 280; };
// coppia alla ruota piena (turbina in pressione) a un certo regime
export function torqueAt(S, rpm) {
  if (S.ev) return evT(S, rpm);
  let T = tqAt(rpm / (S.redline / 7200)) * (S.tq || 1); if (S.tilt) T *= 1 + S.tilt * (rpm / S.redline - 0.5);
  if (S.turbo) { const x = clamp((rpm / S.redline - S.turbo.on + 0.16) / 0.32, 0, 1), b = x * x * (3 - 2 * x); T *= 1 - S.turbo.lo + (S.turbo.lo + S.turbo.k) * b; }
  return T;
}
export function powerOf(S) { let b = 0; for (let x = 0.3; x <= 1.0001; x += 0.02) b = Math.max(b, torqueAt(S, x * S.redline) * x * S.redline); return b / 7022; }   // cavalli
// velocità di punta: la più alta a cui, in una marcia, la spinta pareggia ancora l'aria
export function topOf(S) {
  let best = 0; const lim = S.redline * Math.PI / 30;
  for (const g of S.gears) {
    const R = g * S.final, vR = lim / R * S.r, net = (u) => torqueAt(S, u / S.r * R * 30 / Math.PI) * R * 0.88 / S.r * (S.vlim ? clamp((S.vlim - u) / (S.ev ? 1 : 4), 0, 1) : 1) - S.drag * u * u - S.roll;
    if (net(vR) >= 0) { best = Math.max(best, vR); continue; }
    let a = vR * 0.3, b = vR; if (net(a) < 0) continue; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (net(m) > 0) a = m; else b = m; } best = Math.max(best, a);
  }
  return best;
}
// volte la potenza di serie col motore tutto montato (gli stadi ammessi), senza tetto: serve a ridurre in proporzione
const PIENO = new WeakMap();
function pieno(S0, v) {
  let M = PIENO.get(S0); if (M) return M; const t = { pre: 1 }; for (const id of MOTORE) { const l = stMax(TUNE_BY[id], v); if (l) t[id] = l; }
  M = isStock(t) ? 1 : powerOf(applyTune(S0, t, v)) / powerOf(S0); PIENO.set(S0, M); return M;
}
// guadagno p (1: di serie) riportato sotto il tetto K, se tutto montato darebbe M
const riduci = (p, K, M) => (p <= 1 ? p : M > K ? Math.min(K, 1 + (p - 1) * (K - 1) / (M - 1)) : Math.min(p, K));
export const VMAX = 91;   // m/s (328 km/h): oltre, i motori elaborati si arrendono piano, negli ultimi 4 m/s. Chi di serie va già più forte non ci perde: il suo limite sta 6 m/s sopra la sua punta (gt66)

// spec NUOVA per il veicolo v; quella di serie (in comune con traffico e concessionari) non si tocca mai. Senza elaborazioni torna
// proprio quella di serie: stessa fisica, numero per numero
export function applyTune(S0, tune, v) {
  const t = cleanTune(tune, v); if (isStock(t)) return S0;
  const S = { ...S0, tuned: true }, L = (id) => t[id] || 0, at = (id, ...a) => (L(id) ? a[L(id) - 1] : 0), has = (id) => L(id) > 0;
  // un motore già spinto guadagna meno di uno tranquillo: si guarda quanti cavalli ha per tonnellata
  const pw = powerOf(S0) / (S0.m / 1000), g = clamp(1.25 - pw / 420, 0.5, 1.12), top0 = topOf(S0);
  S.tq = S0.tq * (1 + g * at('ecu', 0.08, 0.15, 0.22)) * (1 + g * at('asp', 0.04, 0.08)) * (1 + g * at('cam', 0.04, 0.08)) * (1 + g * at('sca', 0.04, 0.07, 0.11));
  if (S0.eb && !S0.ev) S.eb = S0.eb * Math.sqrt(S.tq / S0.tq);   // due ruote: il freno motore non cresce quanto la coppia
  if (has('cam')) { const k = 1 + at('cam', 0.03, 0.06); S.redline = Math.round(S0.redline * k); S.limiter = Math.round(S0.limiter * k); S.tilt = at('cam', 0.1, 0.18); }
  if (has('tur')) S.turbo = { k: g * at('tur', 0.26, 0.44, 0.64), lo: at('tur', 0.05, 0.09, 0.14), lag: at('tur', 0.4, 0.65, 0.9), on: at('tur', 0.38, 0.45, 0.5) };
  const K = TETTO[genDi(v)];
  if (K && !t.pre && !S0.ev && MOTORE.some(has)) { const p = powerOf(S) / powerOf(S0), q = riduci(p, K, pieno(S0, v)); if (q < p) S.tq *= q / p; }   // il tetto del genere (gt65)
  if (S0.ev) {   // elettriche: coppia e potenza, ognuna col suo guadagno; il tetto è sulla potenza e riduce tutte e due
    const pT = (1 + at('inv', 0.04, 0.08, 0.12)) * (1 + at('bat', 0.03, 0.06)) * (1 + at('mel', 0.1, 0.2)) * (1 + at('mo2', 0.25));
    const due = has('mo2') || stMax(TUNE_BY.mo2, v) > 0, pP = (1 + at('inv', 0.05, 0.1, 0.15)) * (1 + at('raf', 0.05, 0.1)) * (1 + at('bat', 0.05, 0.1)) * (1 + at('mel', 0.07, 0.14)) * (1 + at('mo2', 0.22));
    const M = 1.15 * 1.1 * 1.1 * 1.14 * (due ? 1.22 : 1), k = M > K ? (K - 1) / (M - 1) : 1;
    S.ev = { ...S0.ev, T: S0.ev.T * (1 + (pT - 1) * k), P: S0.ev.P * (1 + (pP - 1) * k) }; if (S0.tq) S.tq = S0.tq * S.ev.T / S0.ev.T;
    if (has('rec')) S.eb = (S0.eb || 4) * (t.recS < 0 ? 0.35 : t.recS > 0 ? 1.8 : 1);
    if (has('suo') && t.suoS) S.suo = t.suoS;
    if (has('mo2')) S.awd = 0.42;
  }
  if (has('vol')) S.launch = at('vol', 500, 900);
  if (has('sca')) S.exh = L('sca');
  // peso
  const drv = S0.two ? 75 : 0;   // sui due ruote nella massa c'è chi guida: quello non si alleggerisce
  S.m = (S0.m - drv) * (1 - at('leg', 0.05, 0.1, 0.16)) + drv + (has('awd') ? 45 : 0) + (has('tur') ? 12 : 0) + (has('mo2') ? 70 : 0) + at('mel', 12, 24); S.Iz = S0.Iz * S.m / S0.m;
  // cambio e trasmissione. Se il motore elaborato arriverebbe al limitatore prima della sua velocità, i rapporti si allungano da soli
  // quel che basta (chi di serie è già al limitatore, scooter e camion, altrimenti non andrebbe più forte)
  const cut = (has('cmb') ? at('cmb', 0.62, 0.38) : 1) * (has('vol') ? at('vol', 0.9, 0.8) : 1); if (cut < 1) S.shiftTime = Math.max(Math.min(S0.shiftTime, 0.04), S0.shiftTime * cut);
  if (has('ala')) { S.down = S.m * at('ala', 3.2e-4, 6.2e-4); S.drag = S0.drag * (1 + at('ala', 0.03, 0.06)); }
  const pm = powerOf(S) / powerOf(S0), gT = S.gears[S.gears.length - 1], rev = S.redline * Math.PI / 30 / (gT * S.final) * S.r;
  if (pm > 1 && !S0.ev) { const free = topOf({ ...S, final: S.final * 0.7 }), f = Math.max(rev / Math.max(rev, free * 1.03), S0.redline / S.redline / Math.cbrt(pm)); S.final = S0.final * clamp(f, 0.7, 1); }
  const lunghi = has('rap') && t.rapS > 0;
  if (has('rap') && (t.rap < 2 || S0.ev || S0.cvt)) S.final *= t.rapS < 0 ? 1.12 : lunghi ? 0.88 : 1;
  else if (has('rap') && t.rapS < 0) { S.final *= 1.06; S.shiftTime = Math.max(Math.min(S0.shiftTime, 0.04), S.shiftTime * 0.65); }   // corti e ravvicinati: se no il cambio di marcia in più si mangiava il guadagno
  if (lunghi && t.rap > 1 && !S0.ev) {   // lunghi: il rapporto che dà più velocità, a pochi giri e con meno attriti
    S.drag *= 0.97; S.roll *= 0.75; if (!S0.cvt) { let b = 0, k = 1; for (let f = 0.96; f > 0.77; f -= 0.03) { const x = topOf({ ...S, final: S.final * f, vlim: 0 }); if (x > b) { b = x; k = f; } } S.final *= k; }
  }
  if (has('lsd')) { S.trac = 1.05 * (S0.trac || 1); S.used = 0.75 * (S0.used || 1); }
  if (has('awd')) S.awd = 0.42;
  // chi di serie ha un limite di velocità lo tiene, spostato al massimo dell'8%: dalla mappa e dai rapporti lunghi
  if (S0.vlim) S.vlim = S0.vlim * (1 + (S0.ev ? at('inv', 0.02, 0.035, 0.05) : MOTORE.some(has) ? 0.05 : 0) + (lunghi ? 0.03 : 0));
  else S.vlim = Math.max(VMAX, top0 + 6) * (lunghi && t.rap > 1 ? 1.03 : 1);
  // assetto
  let mu = 1 + at('gom', 0.05, 0.1, 0.16) + at('mol', 0.01, 0.02, 0.035);
  if (has('alt')) { const h = t.altS; S.h = S0.h * (h === -2 ? 0.78 : h === -1 ? 0.88 : h === 1 ? 1.12 : 1); mu += h === -2 ? 0.03 : h === -1 ? 0.018 : h === 1 ? -0.02 : 0; if (h === 1) { S.landK = 0.55; S.wade = 0.2; } }
  if (mu !== 1) S.mu = S0.mu * mu;
  if (has('gom')) S.B = S0.B * (1 + at('gom', 0.03, 0.06, 0.1));
  let roll = 1 - at('mol', 0.18, 0.32, 0.45); if (has('bar')) roll *= 0.8; if (roll < 1) S.rollK = roll;
  let gF = 1, gR = 1; if (has('bar') && t.barS) { gF += 0.02 * t.barS; gR -= 0.02 * t.barS; }
  if (has('dri')) { S.drift = at('dri', 0.5, 1); gR *= at('dri', 0.97, 0.94); }
  if (gF !== 1) S.gF = gF; if (gR !== 1) S.gR = gR;
  if (has('ste')) S.steerK = at('ste', 1.25, 1.5);
  if (S0.two) { const a = Math.min(0.07, at('gom', 0.02, 0.04, 0.06) + at('mol', 0.005, 0.01, 0.015)); if (a) S.lean = 0.8 + a; if (has('mol')) S.leanW = 8.5 + at('mol', 0.5, 0.9, 1.3); }   // moto: più presa, più piega
  if (has('fre')) { S.brake = S0.brake * (1 + at('fre', 0.12, 0.24, 0.36)); S.hand = S0.hand * 1.1; S.brkK = 1 + at('fre', 0.03, 0.06, 0.1); }
  if (has('spu')) S.nos = { cap: at('spu', 3, 4.5, 6), push: at('spu', 2.4, 2.9, 3.4), rec: at('spu', 30, 34, 38), ev: true };   // stesso posto della bombola, senza gas né fuoco
  if (has('nos')) S.nos = { cap: at('nos', 3, 4.5, 6), push: at('nos', 2.6, 3.1, 3.6) * (v.big ? 0.4 : S0.two ? clamp(pw / 300, 0.45, 0.85) : 1), rec: at('nos', 30, 34, 38) };
  return S;
}

// ---------------------------------------------------------------- quanto va: i numeri del confronto prima/dopo, dalla fisica vera del
// gioco (la stessa Car, su un piano infinito, con gli aiuti alla guida). Pochi millisecondi, e ogni spec si misura una volta sola
const FLAT = { surfaceAt: () => 0, groundAt: () => 0, nearColliders: () => [], smash: () => null, smashWall: () => null, piersNear: () => [] };
const DONE = new WeakMap(), BYKEY = new Map();
export function perfOf(S, goal = topOf(S) > 31 ? 100 : topOf(S) > 16 ? 50 : 30) {   // i cinquantini si misurano a 30 all'ora, i vecchi scooter a 50
  let R = DONE.get(S); if (R && R.goal === goal) return R;
  const dt = 1 / 60, mk = (u, g) => { const c = new Car(FLAT, S); c.place(0, 0, 0); if (u) { c.u = u; c.gear = Math.min(g, S.gears.length); } return c; }, G = 9.81;
  const top = topOf(S) * 3.6;
  let c = mk(), t = 0, t1 = 0; while (t < 40 && !t1) { c.update(dt, { thr: 1, brk: 0, steer: 0, hand: 0 }); c.events.length = 0; t += dt; if (c.kmh >= goal) t1 = t; }
  c = mk(goal / 3.6, 3); let x = 0; for (let i = 0; i < 900 && c.u > 0.2; i++) { c.update(dt, { thr: 0, brk: 1, steer: 0, hand: 0 }); c.events.length = 0; x += c.u * dt; }
  const V = Math.min(27.8, goal / 3.6 * 1.1); c = mk(V, 3); let a = 0; for (let i = 0; i < 100; i++) { c.update(dt, { thr: 0.3, brk: 0, steer: S.two ? 1 : 0.75, hand: 0 }); c.events.length = 0; c.u = V; if (i >= 60) a += Math.abs(V * c.r) / 40; }
  R = { cv: Math.round(powerOf(S)), top: Math.round(top), goal, t: t1 || 40, brk: x, g: a / G, kg: Math.round(S.m), nos: S.nos ? S.nos.cap : 0, push: S.nos ? S.nos.push : 0, shift: S.shiftTime, ev: !!S.ev };
  DONE.set(S, R); return R;
}
// lo stesso, ma per una spec e un'elaborazione (il menu ne prova tante uguali)
export function perfTune(S0, t, v) {
  const k = v.k + JSON.stringify(cleanTune(t, v)); let R = BYKEY.get(k); if (R) return R;
  R = perfOf(applyTune(S0, t, v), perfOf(S0).goal); if (BYKEY.size > 400) BYKEY.clear(); BYKEY.set(k, R); return R;
}
