// Elaborazioni delle officine (gt58): il catalogo, i prezzi e quello che ogni pezzo fa davvero alla fisica (js/car.js). Niente three.js:
// si prova da solo in node. La parte che si vede (assetto, cerchi, vetri, luci, alettone) è in js/tunelook.js.
// Un'elaborazione è un oggetto piccolo, uguale nel gioco e nel salvataggio: { tur: 2, nos: 1, alt: 1, altS: -1 … }
//   voce → stadio montato (assente = di serie); voce + 'S' → regolazione di un kit che si regola (altezza, barre, rapporti, colori)
// I veicoli si passano come voci di VEHICLES (js/vehicles.js): qui servono val, two, cvt, bici, boat, plane, big, P (forma).
import { Car } from './car.js?v=gt57';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const RESO = 0.5;   // tornando di serie l'officina ridà metà del prezzo del pezzo

// ---- categorie (l'ordine è quello del menu) con l'icona di js/icone.js
export const TUNE_CAT = [
  { id: 'mot', n: 'Motore', ico: 'motore' },
  { id: 'nos', n: 'NOS', ico: 'nos' },
  { id: 'tra', n: 'Trasmissione', ico: 'cambio' },
  { id: 'ass', n: 'Assetto', ico: 'assetto' },
  { id: 'gom', n: 'Gomme e freni', ico: 'gomme' },
  { id: 'pes', n: 'Peso e aria', ico: 'peso' },
  { id: 'asp', n: 'Aspetto', ico: 'pennello' },
];
// ---- colori che si possono scegliere
export const RIMS = [['Di serie', null], ['Nero', '#17181b'], ['Antracite', '#4a4e55'], ['Bianco', '#eef0f1'], ['Oro', '#c79a3a'], ['Bronzo', '#8a5a34'], ['Rosso', '#b3201c'], ['Cobalto', '#1f4fa8'], ['Verde acido', '#8fc62a']];
export const NEON = [['Azzurro', '#38b6ff'], ['Blu', '#2f55ff'], ['Bianco', '#f2f5ff'], ['Verde', '#35f06a'], ['Giallo', '#ffc52e'], ['Rosso', '#ff3030'], ['Viola', '#b44bff']];
export const FLAME = [['Azzurra', '#4fb2ff'], ['Blu', '#3b5bff'], ['Verde', '#46ff8a'], ['Arancio', '#ff8a2a'], ['Rossa', '#ff3a2e'], ['Bianca', '#e8f1ff']];

// ---- voci. k: prezzo di ogni stadio (quota della base del veicolo, tuneBase); st: nomi degli stadi; due: solo se vale anche sui
// due ruote; set: le posizioni di un kit che si regola [valore, nome, colore]; ok: quali veicoli
const car = (v) => !v.two;
export const TUNE = [
  { id: 'ecu', cat: 'mot', n: 'Centralina', d: 'Mappa nuova: più coppia a tutti i giri.', st: ['Mappa stradale', 'Mappa sportiva', 'Mappa da gara'], k: [0.06, 0.12, 0.2], due: true },
  { id: 'asp', cat: 'mot', n: 'Aspirazione', d: 'Filtro e condotti: il motore respira meglio.', st: ['Filtro sportivo', 'Condotti da gara'], k: [0.04, 0.09], due: true },
  { id: 'cam', cat: 'mot', n: 'Testata e alberi a camme', d: 'Più giri e più tiro in alto, un filo meno in basso.', st: ['Camme sportive', 'Testata da gara'], k: [0.1, 0.2], due: true },
  { id: 'sca', cat: 'mot', n: 'Scarico', d: 'Più cavalli e voce più piena; in rilascio scoppietta e sputa fuoco.', st: ['Terminale sportivo', 'Scarico libero', 'Scarico da gara'], k: [0.04, 0.08, 0.13], due: true },
  { id: 'tur', cat: 'mot', n: 'Turbina', d: 'Tanta coppia dai medi in su; in basso aspetta che salga la pressione.', st: ['Turbina piccola', 'Turbina grande', 'Doppia turbina'], k: [0.16, 0.28, 0.42] },
  { id: 'vol', cat: 'mot', n: 'Volano e frizione', d: 'Partenze più svelte e cambiate più corte.', st: ['Volano leggero', 'Frizione da gara'], k: [0.04, 0.08], due: true },

  { id: 'nos', cat: 'nos', n: 'Bombola', d: 'Uno scatto a comando. Si ricarica da sola guidando.', st: ['Piccola, 3 secondi', 'Media, 4,5 secondi', 'Grande, 6 secondi'], k: [0.08, 0.15, 0.24], due: true },
  { id: 'fia', cat: 'nos', n: 'Fiammata', d: 'Il colore del fuoco dagli scarichi quando spingi.', of: 'nos', set: FLAME.map(([n, c], i) => [i, n, c]), def: 0, k: [0], due: true },

  { id: 'cmb', cat: 'tra', n: 'Cambio rapido', d: 'Cambiate più veloci: meno tempo senza spinta.', st: ['Innesti corti', 'Cambio da gara'], k: [0.07, 0.15], due: true, ok: (v) => !v.cvt },
  { id: 'rap', cat: 'tra', n: 'Rapporti', d: 'Corti: più scatto. Lunghi: più velocità di punta.', set: [[-1, 'Corti'], [0, 'Di serie'], [1, 'Lunghi']], def: -1, k: [0.08], due: true },
  { id: 'lsd', cat: 'tra', n: 'Differenziale autobloccante', d: 'Non pattina in uscita di curva e in partenza.', st: ['Montato'], k: [0.1] },
  { id: 'awd', cat: 'tra', n: 'Trazione integrale', d: 'La spinta va su quattro ruote: parte forte e tiene anche nell\'acqua bassa.', st: ['Montata'], k: [0.28], ok: (v) => !v.big },

  { id: 'alt', cat: 'ass', n: 'Altezza', d: 'Più basso tiene di più; più alto salta e guada meglio.', set: [[-2, 'Rasoterra'], [-1, 'Ribassato'], [0, 'Di serie'], [1, 'Rialzato']], def: -1, k: [0.07], ok: (v) => !v.big },
  { id: 'mol', cat: 'ass', n: 'Molle e ammortizzatori', d: 'La scocca si corica e s\'impunta di meno, le gomme lavorano meglio.', st: ['Sportivi', 'Regolabili', 'Da gara'], k: [0.05, 0.1, 0.16], due: true },
  { id: 'bar', cat: 'ass', n: 'Barre antirollio', d: 'Davanti rigide: va dritto e sicuro. Dietro rigide: gira il retro.', set: [[-2, 'Molto stabile'], [-1, 'Stabile'], [0, 'Neutro'], [1, 'Vivace'], [2, 'Molto vivace']], def: 0, k: [0.05] },
  { id: 'ste', cat: 'ass', n: 'Sterzo diretto', d: 'Le ruote seguono il comando più in fretta.', st: ['Sportivo', 'Da gara'], k: [0.04, 0.09] },
  { id: 'dri', cat: 'ass', n: 'Kit da derapata', d: 'Più angolo di sterzo e retro che scivola senza girarsi.', st: ['Leggero', 'Completo'], k: [0.08, 0.15], ok: (v) => !v.big },

  { id: 'gom', cat: 'gom', n: 'Gomme', d: 'Più presa in curva, in frenata e in partenza.', st: ['Sportive', 'Semi da pista', 'Da pista'], k: [0.05, 0.1, 0.18], due: true },
  { id: 'fre', cat: 'gom', n: 'Freni', d: 'Dischi e pinze più grandi: ti fermi prima.', st: ['Dischi sportivi', 'Pinze grandi', 'Da gara'], k: [0.05, 0.1, 0.17], due: true },

  { id: 'leg', cat: 'pes', n: 'Alleggerimento', d: 'Meno chili: accelera, frena e curva meglio.', st: ['Interni leggeri', 'Cofano e portiere leggeri', 'Da gara'], k: [0.07, 0.15, 0.26], due: true },
  { id: 'ala', cat: 'pes', n: 'Alettone', d: 'Schiaccia l\'auto a terra in velocità; toglie un filo di punta.', st: ['Discreto', 'Da gara'], k: [0.05, 0.1], ok: (v) => !v.big && !(v.P && (v.P.bed || v.P.cargo || v.P.cap)) },

  { id: 'cer', cat: 'asp', n: 'Cerchi', d: 'Verniciati del colore che vuoi.', set: RIMS.map(([n, c], i) => [i, n, c]), def: 1, k: [0.03] },
  { id: 'vet', cat: 'asp', n: 'Vetri scuri', d: 'Pellicola sui vetri: dentro si vede meno.', st: ['Leggeri', 'Scuri', 'Neri'], k: [0.015, 0.02, 0.025] },
  { id: 'neo', cat: 'asp', n: 'Luci sotto la scocca', d: 'Una luce colorata sull\'asfalto, di notte si vede da lontano.', set: NEON.map(([n, c], i) => [i, n, c]), def: 0, k: [0.03], ok: (v) => !v.big },
];
export const TUNE_BY = Object.fromEntries(TUNE.map((q) => [q.id, q]));

// si può elaborare? Bici, barche e idrovolante no
export const tunable = (v) => !!v && !v.bici && !v.boat && !v.plane;
export const fits = (q, v) => tunable(v) && (v.two ? !!q.due : true) && (!q.ok || q.ok(v));
export const itemsOf = (v, cat) => TUNE.filter((q) => q.cat === cat && fits(q, v));
export const catsOf = (v) => TUNE_CAT.filter((c) => itemsOf(v, c.id).length);
const maxOf = (q) => (q.set ? 1 : q.st.length);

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
  return o;
}
export const isStock = (t) => { for (const k in t) if (t[k]) return false; return true; };
// per il salvataggio: niente se è di serie
export const packTune = (t) => (t && !isStock(t) ? { ...t } : undefined);

// ---- prezzi: crescono col valore del veicolo, ma meno che in proporzione (una centralina non costa come mezza auto)
export const tuneBase = (v) => 500 + 2.6 * Math.pow(v.val, 0.8);
const rnd = (x) => (x < 1000 ? Math.round(x / 10) * 10 : x < 10000 ? Math.round(x / 50) * 50 : Math.round(x / 100) * 100);
export const priceOf = (q, l, v) => (l > 0 && q.k[l - 1] ? Math.max(20, rnd(q.k[l - 1] * tuneBase(v))) : 0);
export const tuneValue = (t, v) => { let s = 0; for (const q of TUNE) if (t && t[q.id] > 0) s += priceOf(q, t[q.id], v); return s; };
export const resale = (t, v) => { let s = 0; for (const q of TUNE) if (t && t[q.id] > 0) s += Math.round(priceOf(q, t[q.id], v) * RESO / 10) * 10; return s; };

// ---- scelte di una voce sul veicolo v elaborato con t: [{ n, on, own, cost (negativo: soldi che tornano), c colore, next elaborazione
// che ne viene fuori }]. Passando a un altro stadio l'officina si riprende il pezzo vecchio a metà prezzo
export function choices(v, t, id) {
  const q = TUNE_BY[id], l = t[id] || 0, back = Math.round(priceOf(q, l, v) * RESO / 10) * 10, sv = t[id + 'S'];
  const mk = (n, lv, s, on, cost, c, own) => { const nx = { ...t }; if (lv) nx[id] = lv; else delete nx[id]; if (s === undefined) delete nx[id + 'S']; else nx[id + 'S'] = s; return { n, on, cost, c, own, next: cleanTune(nx, v) }; };
  if (q.of) return q.set.map(([s, n, c]) => { const nx = { ...t, [id + 'S']: s }; return { n, c, on: (sv ?? q.def) === s, own: true, cost: 0, lock: !(t[q.of] > 0), next: cleanTune(nx, v) }; });
  if (q.set) {
    const L = q.set.map(([s, n, c]) => mk(n, 1, s, l ? sv === s : false, l ? 0 : priceOf(q, 1, v), c, !!l));
    const z = q.set.findIndex((p) => p[1] === 'Di serie');   // la posizione di serie del kit, finché il kit non c'è, è il veicolo com'è
    if (z >= 0 && !l) { L[z] = { ...L[z], on: true, own: true, cost: 0, next: cleanTune(t, v) }; }
    else if (z < 0) L.unshift(mk('Nessuna', 0, undefined, !l, l ? -back : 0, null, !l));
    return L;
  }
  return [mk('Di serie', 0, undefined, !l, -back, undefined, true), ...q.st.map((n, i) => mk(n, i + 1, undefined, l === i + 1, l === i + 1 ? 0 : priceOf(q, i + 1, v) - back, undefined, l === i + 1))];
}
// lo stadio montato, in breve: «Turbina grande», «Ribassato», «Di serie»
export function stageName(v, t, id) {
  const q = TUNE_BY[id], l = t[id] || 0; if (q.of) return t[q.of] > 0 ? q.set.find((p) => p[0] === (t[id + 'S'] ?? q.def))[1] : 'Serve la bombola';
  if (!l) return q.set && !q.set.some((p) => p[1] === 'Di serie') ? (q.id === 'bar' ? 'Di serie' : 'Nessuna') : 'Di serie';
  return q.set ? (q.set.find((p) => p[0] === t[id + 'S']) || q.set[0])[1] : q.st[l - 1];
}
// «Elaborata: turbina, NOS, assetto» per il garage; niente se è di serie
const SHORT = [['tur', 'turbina'], ['nos', 'NOS'], [['ecu', 'asp', 'cam', 'vol'], 'motore'], ['sca', 'scarico'], ['awd', 'integrale'], ['dri', 'derapata'], [['cmb', 'rap', 'lsd'], 'cambio'], [['alt', 'mol', 'bar', 'ste'], 'assetto'], ['gom', 'gomme'], ['fre', 'freni'], ['leg', 'peso'], ['ala', 'alettone'], [['cer', 'vet', 'neo'], 'aspetto']];
export function tuneSummary(t, n = 4) {
  if (!t || typeof t !== 'object') return ''; const L = SHORT.filter(([k]) => (Array.isArray(k) ? k : [k]).some((q) => t[q] > 0)).map((q) => q[1]);
  return L.length ? 'Elaborata: ' + L.slice(0, n).join(', ') + (L.length > n ? ' e altro' : '') : '';
}

// ---------------------------------------------------------------- dalla spec di serie a quella elaborata
const PTS = [[0, 0], [800, 215], [1800, 305], [3000, 345], [4800, 345], [6200, 320], [7200, 280]];   // la coppia di js/car.js (gt51)
const tqAt = (x) => { for (let i = 1; i < PTS.length; i++) if (x <= PTS[i][0]) { const [a, b] = PTS[i - 1], [c, d] = PTS[i]; return b + (d - b) * (x - a) / (c - a); } return 280; };
// coppia alla ruota piena (turbina in pressione) a un certo regime
export function torqueAt(S, rpm) {
  let T = tqAt(rpm / (S.redline / 7200)) * (S.tq || 1); if (S.tilt) T *= 1 + S.tilt * (rpm / S.redline - 0.5);
  if (S.turbo) { const x = clamp((rpm / S.redline - S.turbo.on + 0.16) / 0.32, 0, 1), b = x * x * (3 - 2 * x); T *= 1 - S.turbo.lo + (S.turbo.lo + S.turbo.k) * b; }
  return T;
}
export function powerOf(S) { let b = 0; for (let x = 0.3; x <= 1.0001; x += 0.02) b = Math.max(b, torqueAt(S, x * S.redline) * x * S.redline); return b / 7022; }   // cavalli
// velocità di punta: la più alta a cui, in una marcia, la spinta pareggia ancora l'aria
export function topOf(S) {
  let best = 0; const lim = S.redline * Math.PI / 30;
  for (const g of S.gears) {
    const R = g * S.final, vR = lim / R * S.r, net = (u) => torqueAt(S, u / S.r * R * 30 / Math.PI) * R * 0.88 / S.r * (S.vlim ? clamp((S.vlim - u) / 4, 0, 1) : 1) - S.drag * u * u - S.roll;
    if (net(vR) >= 0) { best = Math.max(best, vR); continue; }
    let a = vR * 0.3, b = vR; if (net(a) < 0) continue; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (net(m) > 0) a = m; else b = m; } best = Math.max(best, a);
  }
  return best;
}
export const VMAX = 91;   // m/s (328 km/h): oltre, i motori elaborati si arrendono piano. Chi di serie va già più forte resta com'è

// spec NUOVA per il veicolo v; quella di serie (in comune con traffico e concessionari) non si tocca mai. Senza elaborazioni torna
// proprio quella di serie: stessa fisica, numero per numero
export function applyTune(S0, tune, v) {
  const t = cleanTune(tune, v); if (isStock(t)) return S0;
  const S = { ...S0, tuned: true }, L = (id) => t[id] || 0, at = (id, ...a) => (L(id) ? a[L(id) - 1] : 0), has = (id) => L(id) > 0;
  // un motore già spinto guadagna meno di uno tranquillo: si guarda quanti cavalli ha per tonnellata
  const pw = powerOf(S0) / (S0.m / 1000), g = clamp(1.25 - pw / 420, 0.5, 1.12), top0 = topOf(S0);
  S.tq = S0.tq * (1 + g * at('ecu', 0.08, 0.15, 0.22)) * (1 + g * at('asp', 0.04, 0.08)) * (1 + g * at('cam', 0.04, 0.08)) * (1 + g * at('sca', 0.04, 0.07, 0.11));
  if (S0.eb) S.eb = S0.eb * Math.sqrt(S.tq / S0.tq);   // due ruote: il freno motore non cresce quanto la coppia
  if (has('cam')) { const k = 1 + at('cam', 0.03, 0.06); S.redline = Math.round(S0.redline * k); S.limiter = Math.round(S0.limiter * k); S.tilt = at('cam', 0.1, 0.18); }
  if (has('tur')) S.turbo = { k: g * at('tur', 0.26, 0.44, 0.64), lo: at('tur', 0.05, 0.09, 0.14), lag: at('tur', 0.4, 0.65, 0.9), on: at('tur', 0.38, 0.45, 0.5) };
  if (has('vol')) S.launch = at('vol', 500, 900);
  if (has('sca')) S.exh = L('sca');
  // peso
  const drv = S0.two ? 75 : 0;   // sui due ruote nella massa c'è chi guida: quello non si alleggerisce
  S.m = (S0.m - drv) * (1 - at('leg', 0.05, 0.1, 0.16)) + drv + (has('awd') ? 45 : 0) + (has('tur') ? 12 : 0); S.Iz = S0.Iz * S.m / S0.m;
  // cambio e trasmissione. Se il motore elaborato arriverebbe al limitatore prima della sua velocità, i rapporti si allungano da soli
  // quel che basta (chi di serie è già al limitatore, scooter e camion, altrimenti non andrebbe più forte)
  const cut = (has('cmb') ? at('cmb', 0.62, 0.38) : 1) * (has('vol') ? at('vol', 0.9, 0.8) : 1); if (cut < 1) S.shiftTime = Math.max(Math.min(S0.shiftTime, 0.04), S0.shiftTime * cut);
  if (has('ala')) { S.down = S.m * at('ala', 3.2e-4, 6.2e-4); S.drag = S0.drag * (1 + at('ala', 0.03, 0.06)); }
  const pm = powerOf(S) / powerOf(S0), gT = S.gears[S.gears.length - 1], rev = S.redline * Math.PI / 30 / (gT * S.final) * S.r;
  if (pm > 1) { const free = topOf({ ...S, final: S.final * 0.7 }), f = Math.max(rev / Math.max(rev, free * 1.03), S0.redline / S.redline / Math.cbrt(pm)); S.final = S0.final * clamp(f, 0.7, 1); }
  if (has('rap')) S.final *= t.rapS < 0 ? 1.12 : t.rapS > 0 ? 0.88 : 1;
  if (has('lsd')) { S.trac = 1.05; S.used = 0.75; }
  if (has('awd')) S.awd = 0.42;
  S.vlim = Math.max(VMAX, top0 + 2);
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
  R = { cv: Math.round(powerOf(S)), top: Math.round(top), goal, t: t1 || 40, brk: x, g: a / G, kg: Math.round(S.m), nos: S.nos ? S.nos.cap : 0, push: S.nos ? S.nos.push : 0, shift: S.shiftTime };
  DONE.set(S, R); return R;
}
// lo stesso, ma per una spec e un'elaborazione (il menu ne prova tante uguali)
export function perfTune(S0, t, v) {
  const k = v.k + JSON.stringify(cleanTune(t, v)); let R = BYKEY.get(k); if (R) return R;
  R = perfOf(applyTune(S0, t, v), perfOf(S0).goal); if (BYKEY.size > 400) BYKEY.clear(); BYKEY.set(k, R); return R;
}
