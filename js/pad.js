// Controller (gt66): lettura, schemi dei tasti, nomi e disegni dei tasti, vibrazione.
// Gli schemi stanno SOLO qui: contesto → azione con nome → tasto. Li usano il gioco (js/main.js), i suggerimenti a schermo
// (js/comandi.js), i consigli (js/padaiuti.js) e la pagina Comandi (js/pausa.js, js/padpagina.js): per spostare un'azione si cambia qui.
//
// Tasti, coi nomi della disposizione a croce più diffusa: a in basso, b a destra, x a sinistra, y in alto; lb rb i dorsali; lt rt i
// grilletti; l3 r3 le levette premute; su giu sx dx la croce; vista e start i due tasti al centro (vista vale anche il touchpad).
// Come si scrive un tasto in uno schema:
//   'a'         premuto o tenuto             'a|rt'      uno dei due
//   'lb:tocco'  premuto e lasciato subito    'lb:tieni'  tenuto un attimo       'dx:lungo'  tenuto quasi un secondo
//   'l3:resta'  un clic e dura finché ci si muove        'sx+lb'  lb mentre si tiene sx (lb da solo allora non fa altro)
//   'L' 'R'     le due levette
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------- schemi
const togli = (o, ...k) => { const r = { ...o }; for (const q of k) delete r[q]; return r; };
const SEMPRE = { accetta: 'su', rifiuta: 'giu', camera: 'giu:tocco', strada: 'dx:lungo', mappa: 'vista:tocco', foto: 'vista:lungo', menu: 'start' };   // (gt71) Vista: un tocco la mappa, tenuto la modalità foto
const RADIO = { radio: 'sx:tieni', radioPrec: 'sx+lb', radioSucc: 'sx+rb', radioVia: 'sx:tocco' };
const PIEDI = { muovi: 'L', guarda: 'R', scatto: 'l3:resta', salta: 'a', colpisci: 'x', sali: 'y', ricarica: 'b|rb', mira: 'lt', spara: 'rt', fondina: 'lb:tocco', ruota: 'lb:tieni', dietro: 'r3', ...SEMPRE };
const AUTO = { gas: 'rt', freno: 'lt', muovi: 'L', guarda: 'R', mano: 'a', sali: 'y', clacson: 'l3', nos: 'l3', fari: 'b', marciaSu: 'rb', marciaGiu: 'lb', dietro: 'r3', ritirati: 'giu:lungo', ...RADIO, ...SEMPRE };
const VOLO = { ...togli(AUTO, 'mano', 'clacson', 'nos', 'fari', 'marciaSu', 'marciaGiu'), timoneSx: 'x', timoneDx: 'b' };
// le schermate: uguali per tutti gli schemi
const SCHERMATE = {
  inizio: { conferma: 'a|start', indietro: 'b' },
  menu: { conferma: 'a', indietro: 'b', prec: 'lb', succ: 'rb', chiudi: 'start', scorri: 'R' },
  negozio: { conferma: 'a', indietro: 'b|start', prec: 'lb', succ: 'rb' },
  officina: { conferma: 'a', indietro: 'b|start', prec: 'lb', succ: 'rb' },
  mappa: { muovi: 'L', guarda: 'R', conferma: 'a', segna: 'x', teletrasporto: 'y', indietro: 'b|start', zoomMeno: 'lt', zoomPiu: 'rt', centra: 'l3', vista3d: 'r3', categorie: 'su|giu', chiudi: 'vista' },   // (gt73, gt75: R ruota, gt76: e inclina) js/mappone.js
  foto: { muovi: 'L', guarda: 'R', scatta: 'a', indietro: 'b', nascondi: 'y', rimetti: 'x', zoomPiu: 'rt', zoomMeno: 'lt', alza: 'rb', abbassa: 'lb', vocePrec: 'su', voceSucc: 'giu', meno: 'sx', piu: 'dx', dritta: 'r3', chiudi: 'vista|start' },   // (gt71) modalità foto (js/foto.js)
  camera: { muovi: 'L', guarda: 'R', alza: 'rt', abbassa: 'lt', succ: 'rb', prec: 'lb', vieni: 'a', fine: 'b', mappa: 'vista', menu: 'start' },
};
// le marce restano anche in bici: col cambio manuale è l'unico modo di andare indietro
const PREDEFINITO = {
  piedi: PIEDI, mira: { ...togli(PIEDI, 'sali', 'strada', 'scatto'), scambia: 'y', bersSx: 'sx', bersDx: 'dx' },
  auto: AUTO, moto: { ...AUTO, impenna: 'L' }, bici: { ...togli(AUTO, 'nos', 'fari', ...Object.keys(RADIO)), gas: 'rt|a', mano: 'x', impenna: 'L' },
  barca: togli(AUTO, 'mano', 'marciaSu', 'marciaGiu'), aereo: VOLO, elicottero: VOLO,
  caduta: { muovi: 'L', guarda: 'R', apri: 'a|y', frenoSx: 'lt', frenoDx: 'rt', dietro: 'r3', ali: 'x', ...togli(SEMPRE, 'strada') },
  ...SCHERMATE,
};
const con = (S, C) => { const r = {}; for (const k in S) r[k] = C[k] ? { ...S[k], ...C[k] } : S[k]; return r; };
// mancino: levette, dorsali, grilletti e levette premute scambiati. Non le coppie «prima e dopo» e i due freni della vela, che hanno un verso
const VERSO = new Set(['marciaSu', 'marciaGiu', 'radioPrec', 'radioSucc', 'frenoSx', 'frenoDx', 'prec', 'succ']);
const SPECCHIO = { L: 'R', R: 'L', lb: 'rb', rb: 'lb', lt: 'rt', rt: 'lt', l3: 'r3', r3: 'l3' };
const specchia = (S) => { const r = {}; for (const c in S) { if (c in SCHERMATE && c !== 'camera') { r[c] = S[c]; continue; } r[c] = {}; for (const a in S[c]) r[c][a] = VERSO.has(a) ? S[c][a] : S[c][a].replace(/[A-Za-z]\w*(?=$|[|+:])/g, (k) => SPECCHIO[k] || k); } return r; };
// la disposizione di prima della gt66, tale e quale
const P_SEMPRE = { accetta: 'su', mappa: 'su', strada: 'giu', camera: 'vista', menu: 'start', sali: 'y', dietro: 'b', muovi: 'L', guarda: 'R' };
const P_AUTO = { gas: 'rt', freno: 'lt', mano: 'a', nos: 'x', clacson: 'l3', marciaSu: 'rb', marciaGiu: 'lb', radioPrec: 'sx', radioSucc: 'dx', ...P_SEMPRE };
const P_VOLO = { ...togli(P_AUTO, 'mano', 'nos', 'clacson', 'marciaSu', 'marciaGiu'), timoneSx: 'lb', timoneDx: 'rb' };
const P_PIEDI = { scatto: 'a', salta: 'x', mira: 'lt', spara: 'rt', ricarica: 'rb', armaSucc: 'lb|dx', armaPrec: 'sx', ...P_SEMPRE };
const PRIMA = {
  piedi: P_PIEDI, mira: { ...P_PIEDI, armaSucc: 'dx', armaBers: 'lb' }, auto: P_AUTO, moto: { ...P_AUTO, impenna: 'lt+rt' }, bici: { ...togli(P_AUTO, 'nos', 'radioPrec', 'radioSucc'), impenna: 'lt+rt' },
  barca: togli(P_AUTO, 'mano', 'marciaSu', 'marciaGiu'), aereo: P_VOLO, elicottero: P_VOLO,
  caduta: { muovi: 'L', guarda: 'R', apri: 'a|y', dietro: 'b', ali: 'x', accetta: 'su', camera: 'vista', mappa: 'su', menu: 'start' }, ...SCHERMATE,
  camera: { ...SCHERMATE.camera, mappa: 'su' },
};
export const SCHEMI = {
  predefinito: PREDEFINITO,
  classico: con(PREDEFINITO, { piedi: { scatto: 'a', salta: 'x', colpisci: 'b', ricarica: 'l3|rb' }, mira: { salta: 'x', colpisci: 'b', ricarica: 'l3|rb' }, auto: { fari: 'x' }, moto: { fari: 'x' }, barca: { fari: 'x' } }),
  mancino: specchia(PREDEFINITO), prima: PRIMA,
};
for (const S of Object.values(SCHEMI)) if (S !== PRIMA) S.negozio = { ...S.negozio, mira: S.piedi.mira };   // al banco si può sempre puntare l'arma (rapine), col tasto della mira dello schema
export const NOMI_SCHEMI = [['predefinito', 'Predefinito'], ['classico', 'Classico'], ['mancino', 'Mancino'], ['prima', 'Come prima']];
export const CONTESTI = [['piedi', 'A piedi'], ['mira', 'Mirando'], ['auto', 'In auto'], ['moto', 'In moto'], ['bici', 'In bici'], ['barca', 'In barca'], ['aereo', 'In aereo'], ['elicottero', 'In elicottero'], ['caduta', 'In caduta e col paracadute'], ['mappa', 'Sulla mappa'], ['foto', 'Modalità foto'], ['menu', 'Nei menu']];
// che cosa fa ogni azione, in parole; con contesto.azione dove la parola cambia
const PAROLE = {
  muovi: 'Sterzo', guarda: 'Visuale', gas: 'Gas', freno: 'Freno e retromarcia', mano: 'Freno a mano', sali: 'Scendi', clacson: 'Clacson o sirena', nos: 'NOS, se montato, mentre dai gas', fari: 'Fari: abbaglianti, spenti, automatici',
  marciaSu: 'Marcia su (cambio manuale)', marciaGiu: 'Marcia giù (cambio manuale)', dietro: 'Guarda dietro', radio: 'Radio', radioPrec: 'Stazione prima', radioSucc: 'Stazione dopo', radioVia: 'Radio accesa o spenta', ritirati: 'Ritirati dalla gara',
  accetta: 'Accetta, riprova', rifiuta: 'Rifiuta, chiudi', camera: 'Cambia camera', strada: 'Rimetti in strada', mappa: 'Mappa', menu: 'Menu', impenna: 'Impennata, col gas',
  scatto: 'Scatto', salta: 'Salta, scavalca', colpisci: 'Pugni e calci', ricarica: 'Ricarica', mira: 'Mira, o guardia', spara: 'Spara, lancia, colpisci', fondina: 'Fondina, o riprendi l\'arma', ruota: 'Ruota delle armi', scambia: 'Arma di prima', bersSx: 'Bersaglio a sinistra', bersDx: 'Bersaglio a destra',
  armaSucc: 'Arma dopo', armaPrec: 'Arma prima', armaBers: 'Bersaglio dopo', timoneSx: 'Timone a sinistra', timoneDx: 'Timone a destra', apri: 'Apri il paracadute', frenoSx: 'Freno della vela, a sinistra', frenoDx: 'Freno della vela, a destra',
  ali: 'Tuta alare: apri e chiudi le ali', foto: 'Modalità foto',
  'foto.muovi': 'Sposta la camera', 'foto.guarda': 'Gira la camera', 'foto.scatta': 'Scatta', 'foto.indietro': 'Esci', 'foto.nascondi': 'Nascondi i comandi', 'foto.rimetti': 'Come prima', 'foto.zoomPiu': 'Avvicina', 'foto.zoomMeno': 'Allarga', 'foto.alza': 'Su', 'foto.abbassa': 'Giù', 'foto.vocePrec': 'Regolazione prima', 'foto.voceSucc': 'Regolazione dopo', 'foto.meno': 'Meno', 'foto.piu': 'Più', 'foto.dritta': 'Raddrizza',
  conferma: 'Conferma', indietro: 'Indietro', prec: 'Sezione prima', succ: 'Sezione dopo', chiudi: 'Chiudi', scorri: 'Scorri il testo', zoomPiu: 'Ingrandisci', zoomMeno: 'Rimpicciolisci', centra: 'Torna su di te', segna: 'Segnaposto', vista3d: 'Dall\'alto o inclinata', categorie: 'Categorie', teletrasporto: 'Teletrasporto (sviluppatore)',
  'piedi.muovi': 'Muoviti', 'mira.muovi': 'Muoviti', 'piedi.sali': 'Sali, ruba un veicolo', 'piedi.menu': 'Menu', 'mira.guarda': 'Sposta la mira', 'moto.muovi': 'Sterzo e piega', 'bici.gas': 'Pedala', 'bici.mano': 'Derapa', 'bici.clacson': 'Campanello', 'moto.clacson': 'Clacson',
  'barca.gas': 'Avanti', 'barca.freno': 'Indietro', 'barca.muovi': 'Timone', 'barca.clacson': 'Clacson', 'barca.strada': 'Torna al largo', 'barca.sali': 'Scendi, o tuffati', 'aereo.gas': 'Più manetta', 'aereo.freno': 'Meno manetta, freno', 'aereo.muovi': 'Cloche', 'aereo.sali': 'Lanciati; a terra scendi', 'aereo.strada': 'Riporta al campo',
  'elicottero.gas': 'Sali', 'elicottero.freno': 'Scendi di quota', 'elicottero.muovi': 'Avanti, indietro, gira', 'elicottero.sali': 'Lanciati; a terra scendi', 'elicottero.strada': 'Riporta all\'eliporto', 'elicottero.timoneSx': 'Di lato, a sinistra', 'elicottero.timoneDx': 'Di lato, a destra', 'caduta.muovi': 'Vira, picchiata, frena', 'mappa.muovi': 'Sposta la mappa', 'mappa.guarda': 'Inclina la mappa; da vicino la ruota', 'mappa.conferma': 'Portami qui, togli percorso',
};
export const parola = (c, a) => PAROLE[c + '.' + a] || PAROLE[a] || a;

// ---------------- i tasti scritti: lettere, forme geometriche o la posizione (per i controller con le lettere in un altro ordine)
const TESTI = {
  lettere: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', vista: 'Vista', start: 'Start' },
  forme: { a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', vista: 'Create', start: 'Options' },
  posizione: { a: 'tasto in basso', b: 'tasto a destra', x: 'tasto a sinistra', y: 'tasto in alto', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', vista: 'Vista', start: 'Start' },
};
const COMUNI = { l3: 'L3', r3: 'R3', su: '↑', giu: '↓', sx: '←', dx: '→', L: 'Levetta sinistra', R: 'Levetta destra' };
const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const FORME = { a: '<path d="M5 5l14 14M19 5L5 19"/>', b: '<circle cx="12" cy="12" r="8"/>', x: '<rect x="4.500" y="4.500" width="15" height="15"/>', y: '<path d="M12 4l9 16H3z"/>' };
const PUNTI = { y: [12, 4.5], x: [4.5, 12], b: [19.5, 12], a: [12, 19.5] };
const CROCE = 'M8.500 2h7v6.500H22v7h-6.500V22h-7v-6.500H2v-7h6.500z', BRACCI = { su: 'M8.500 2h7v6.500L12 12 8.500 8.500z', giu: 'M8.500 22h7v-6.500L12 12l-3.500 3.500z', sx: 'M2 8.500h6.500L12 12l-3.500 3.500H2z', dx: 'M22 8.500h-6.500L12 12l3.500 3.500H22z' };

// ---------------- lettura
export const TASTI = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'vista', 'start', 'l3', 'r3', 'su', 'giu', 'sx', 'dx'];
const VUOTO = () => ({ lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0, a: false, b: false, x: false, y: false, lb: false, rb: false, vista: false, start: false, l3: false, r3: false, su: false, giu: false, sx: false, dx: false });
// zona morta rotonda: dentro niente, fuori si riparte da zero e si arriva al massimo poco prima del bordo (le levette vecchie non ci arrivano)
export function rotonda(x, y, z, out) { const m = Math.hypot(x, y); if (m <= z) { out[0] = out[1] = 0; return out; } const k = Math.min(1, (m - z) / (0.95 - z)) / m; out[0] = x * k; out[1] = y * k; return out; }
const corsa = (v) => clamp((v - 0.04) / 0.92, 0, 1);   // grilletto: un filo di gioco all'inizio e alla fine
const COPPIA = [0, 0], taglia = (v, z) => (Math.abs(v || 0) > z ? v : 0);
// Disposizioni non «standard» (certi browser passano i tasti come li dà il sistema): [a, b, x, y, lb, rb, vista, start, l3, r3], assi della levetta destra, grilletti (g assi, t tasti)
const ALTRE = {
  otto: { b: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10], r: [3, 4], g: [2, 5], h: [6, 7] },          // otto assi: grilletti e croce su assi
  ottoF: { b: [0, 1, 3, 2, 4, 5, 8, 9, 11, 12], r: [3, 4], g: [2, 5], t: [6, 7], h: [6, 7] },   // lo stesso, controller con le forme
  dieciF: { b: [1, 2, 0, 3, 4, 5, 8, 9, 10, 11], r: [2, 5], g: [3, 4], t: [6, 7], hat: 9 },   // dieci assi e croce in un asse solo
  resto: { b: [0, 1, 2, 3, 4, 5, 8, 9, 10, 11], r: [2, 3], t: [6, 7], hat: 9, c: [12, 13, 14, 15] },
};
// chi è: dal numero del costruttore dentro l'id, o da un pezzo del nome quando il browser dà solo quello (Safari); se sbaglia c'è la scelta nelle opzioni
const forme = (id) => /054c|dual(sen|sho)/i.test(id), scambiate = (id) => /057e|joy.?con|^pro contr/i.test(id);
export const tipoPad = (id = '') => (forme(id) ? 'forme' : scambiate(id) ? 'posizione' : 'lettere');
function altra(g) { const n = g.axes.length, f = forme(g.id); return n >= 10 ? (f ? ALTRE.dieciF : ALTRE.resto) : n >= 8 ? (f ? ALTRE.ottoF : ALTRE.otto) : ALTRE.resto; }
const vale = (b) => (b ? (typeof b === 'number' ? b : b.value > 0 ? b.value : b.pressed ? 1 : 0) : 0);   // certi controller danno solo «premuto»
// g: il controller come lo dà il browser; m: quel che si ricorda di lui (i grilletti su un asse partono da -1, ma prima di muoverli dicono 0)
// grezzo: levette e grilletti come prima della gt66 (schema «Come prima»): zona morta asse per asse, senza ripartire da zero
export function leggi(g, m, z, grezzo) {
  const p = VUOTO(), B = g.buttons, A = g.axes, on = (i) => vale(B[i]) > 0.5;
  let rx = A[2] || 0, ry = A[3] || 0, lt, rt;
  if (g.mapping === 'standard') {
    lt = vale(B[6]); rt = vale(B[7]);
    p.a = on(0); p.b = on(1); p.x = on(2); p.y = on(3); p.lb = on(4); p.rb = on(5); p.vista = on(8) || on(17); p.start = on(9); p.l3 = on(10); p.r3 = on(11); p.su = on(12); p.giu = on(13); p.sx = on(14); p.dx = on(15);
  } else {
    const M = altra(g); ['a', 'b', 'x', 'y', 'lb', 'rb', 'vista', 'start', 'l3', 'r3'].forEach((k, i) => { p[k] = on(M.b[i]); }); rx = A[M.r[0]] || 0; ry = A[M.r[1]] || 0;
    const asse = (i) => { const v = A[i] || 0; if (v < -0.5) m['g' + i] = true; return m['g' + i] ? (v + 1) / 2 : Math.max(0, v); };
    lt = Math.max(M.t ? vale(B[M.t[0]]) : 0, M.g ? asse(M.g[0]) : 0); rt = Math.max(M.t ? vale(B[M.t[1]]) : 0, M.g ? asse(M.g[1]) : 0);
    if (M.h) { const h = A[M.h[0]] || 0, v = A[M.h[1]] || 0; p.sx = h < -0.5; p.dx = h > 0.5; p.su = v < -0.5; p.giu = v > 0.5; }
    if (M.c) { p.su = on(M.c[0]); p.giu = on(M.c[1]); p.sx = on(M.c[2]); p.dx = on(M.c[3]); }
    if (M.hat !== undefined && A.length > M.hat) { const v = A[M.hat]; if (v !== 0) m.hat = true; if (m.hat && v >= -1.02 && v <= 1.02) { const i = Math.round((v + 1) * 3.5); p.su = p.su || i === 0 || i === 1 || i === 7; p.dx = p.dx || (i >= 1 && i <= 3); p.giu = p.giu || (i >= 3 && i <= 5); p.sx = p.sx || (i >= 5 && i <= 7); } }
  }
  if (grezzo) { p.lt = lt; p.rt = rt; p.lx = taglia(A[0], Math.max(0, z - 0.02)); p.ly = taglia(A[1], z); p.rx = taglia(rx, z); p.ry = taglia(ry, z); return p; }
  p.lt = corsa(lt); p.rt = corsa(rt); rotonda(A[0] || 0, A[1] || 0, z, COPPIA); p.lx = COPPIA[0]; p.ly = COPPIA[1]; rotonda(rx, ry, z, COPPIA); p.rx = COPPIA[0]; p.ry = COPPIA[1];
  return p;
}
const preme = (p, k) => (k === 'lt' || k === 'rt' ? p[k] > 0.4 : p[k]);
const legati = (s) => s.split('|').map((t) => { const [c, modo = ''] = t.split(':'), k = c.split('+'); return { k: k.pop(), con: k[0] || '', modo }; });
const T_TOCCO = 0.45, T_TIENI = 0.2, T_LUNGO = 0.75;   // se lo stesso tasto ha anche un «tieni», il tocco finisce dove comincia quello: mai tutti e due

export class Joy {
  // opt(): le opzioni salvate (padS schema, padG simboli, padV vibrazione, padZ zona morta, padVP padVA padVM velocità della visuale, padY inverti su e giù)
  constructor(opt) {
    this.opt = opt; this.r = null; this.q = null; this.ctx = 'inizio'; this.nome = ''; this.id = ''; this.tipo = 'lettere'; this.act = null; this.mem = new Map(); this.giu_ = {}; this.muti = new Set(); this.usato = false; this.resta = {}; this.cache = {}; this.zitto = false;
    this.vt = 0; this.lx = this.ly = this.gx = this.gy = 0;
  }
  get schema() { return SCHEMI[this.opt().padS] || SCHEMI.predefinito; }
  // chi si muove comanda; appena collegato (o tornato) i tasti già premuti non contano
  scegli() {
    const L = navigator.getGamepads ? [...navigator.getGamepads()] : [], z = this.opt().padZ ?? 0.12, grezzo = this.opt().padS === 'prima'; let best = null, primo = null;
    for (const g of L) {
      if (!g || g.connected === false || g.buttons.length < 8) continue; const id = g.index + '|' + g.id; let m = this.mem.get(id); if (!m) this.mem.set(id, m = { r: null });
      const r = leggi(g, m, z, grezzo), o = m.r; m.r = r; m.visto = true; const c = { g, id, r, o }; if (!primo) primo = c;
      const mosso = o && (TASTI.some((k) => preme(r, k) && !preme(o, k)) || Math.hypot(r.lx, r.ly) > 0.5 && Math.hypot(o.lx, o.ly) <= 0.5 || Math.hypot(r.rx, r.ry) > 0.5 && Math.hypot(o.rx, o.ry) <= 0.5);
      if (id === this.id) best = best && best.mosso ? best : c; if (mosso && id !== this.id) { c.mosso = true; best = c; }
    }
    for (const [k, m] of this.mem) if (m.visto) m.visto = false; else this.mem.delete(k);
    return best || primo;
  }
  // un numero che cambia quando si preme o si lascia qualcosa, 0 se è tutto fermo: per i giri del browser che il tetto dei fotogrammi salta (js/ritmo.js)
  firma() { let n = 0; for (const g of navigator.getGamepads()) if (g) { g.buttons.forEach((b, i) => { if (b.pressed) n += 2 ** i; }); g.axes.slice(0, 4).forEach((v, i) => { if (Math.abs(v) > 0.5) n += 2 ** (20 + i * 2 + (v > 0)); }); } return n; }
  // ogni fotogramma: legge e dice quali azioni del contesto partono. Torna false se non c'è nessun controller
  passo(dt, ctx) {
    const c = this.scegli(); this.perso = !!this.id && !this.mem.has(this.id);   // è sparito quello che si usava, anche se ce n'è un altro
    if (!c) { this.r = this.q = null; this.id = ''; this.act = null; this.muti.clear(); this.resta = {}; this.lx = this.ly = this.gx = this.gy = 0; return false; }
    const nuovo = !c.o; this.arrivato = nuovo; this.id = c.id; this.act = c.g; if (this.nome !== c.g.id) { this.nome = c.g.id; this.tipo = tipoPad(c.g.id); } const r = this.r = c.r, q = this.q = c.o || r;
    this.usato = TASTI.some((k) => preme(r, k)) || Math.hypot(r.lx, r.ly) > 0.3 || Math.hypot(r.rx, r.ry) > 0.3;
    // cambiando contesto, un tasto già giù che di là faceva una cosa e di qua ne fa un'altra tace finché non lo si lascia: chi chiude
    // un menu non salta, chi scende col gas premuto non spara. Zittito non vale nemmeno come rilasciato: se no Vista, che chiude la mappa, la riaprirebbe col suo «tocco» (gt71). Se di qua non fa niente resta com'è: gas e mira tenuti durante una pausa valgono ancora
    if (ctx !== this.ctx) { const A = this.perTasto(this.ctx), B = this.perTasto(ctx); for (const k of TASTI) if (preme(r, k) && A[k] && B[k] && A[k] !== B[k]) { this.muti.add(k); if (this.giu_[k]) this.giu_[k].on = false; } this.ctx = ctx; this.resta = {}; }
    this.S = this.schema[ctx] || {}; this.att = this.legami(ctx);
    for (const k of TASTI) {
      const on = preme(r, k), g = this.giu_[k] || (this.giu_[k] = { t: 0, su: false, on: false, da: false, dopo: false, usato: false });
      if (!on) this.muti.delete(k); const vivo = on && !this.muti.has(k); g.da = vivo && !preme(q, k) && !nuovo; g.su = !vivo && g.on; g.dt = g.t; if (g.da) { g.t = 0; g.usato = false; } else if (vivo) g.t += dt; if (nuovo && on) this.muti.add(k); g.on = vivo && !nuovo; g.pt = g.da ? 0 : g.t - dt;
    }
    const st = (n) => (this.S[n] === 'R' ? [r.rx, r.ry] : [r.lx, r.ly]), M = st('muovi'), o = this.opt(); this.lx = M[0]; this.ly = M[1];
    const V = this.S.guarda || this.S.scorri ? (this.S.guarda || this.S.scorri) === 'L' ? [r.lx, r.ly] : [r.rx, r.ry] : [0, 0], m = Math.hypot(V[0], V[1]), v = (ctx === 'mira' ? o.padVM : ctx === 'piedi' || ctx === 'caduta' || ctx === 'camera' || ctx === 'foto' ? o.padVP : o.padVA) ?? 1, k = o.padS === 'prima' ? v * 0.86 : m > 0 ? m ** 1.7 / m * v : 0;   // più fine al centro; «Come prima»: dritta, alla velocità di allora
    this.vx = V[0]; this.vy = V[1]; this.gx = V[0] * k; this.gy = V[1] * k * (o.padY ? -1 : 1);
    for (const a in this.S) if (this.S[a].endsWith(':resta')) { if (Math.hypot(this.lx, this.ly) < 0.3) this.resta[a] = false; else if (this.prima(a)) this.resta[a] = !this.resta[a]; }
    return true;
  }
  legami(ctx) { const S = this.schema, id = this.opt().padS + '/' + ctx; if (this.cache[id]) return this.cache[id]; const r = {}; for (const a in S[ctx] || {}) r[a] = legati(S[ctx][a]); r._con = {}; r._tieni = new Set(); for (const a in r) if (a[0] !== '_') for (const l of r[a]) if (l.modo === 'tieni') r._tieni.add(l.k); for (const a in r) if (a[0] !== '_') for (const l of r[a]) if (l.con && l.k !== 'rt' && l.k !== 'lt') (r._con[l.k] || (r._con[l.k] = new Set())).add(l.con); return (this.cache[id] = r); }
  perTasto(ctx) { const S = this.schema[ctx] || {}, r = ctx in SCHERMATE && ctx !== 'camera' ? { su: '^', giu: '^', sx: '^', dx: '^' } : {}; for (const a of Object.keys(S).sort()) for (const l of legati(S[a])) r[l.k] = (r[l.k] || '') + a + l.modo + ' '; return r; }
  libero(l) { const C = this.att._con[l.k]; if (!l.con && C) for (const k of C) if (this.giu_[k].on) return false; return !l.con || this.giu_[l.con].on; }
  prima(a) { const L = this.att && this.att[a]; return !!L && L.some((l) => this.giu_[l.k] && this.giu_[l.k].da && this.libero(l)); }
  // l'azione parte adesso (una volta sola per pressione)
  premuto(a) {
    const L = this.att && this.att[a]; if (!L || this.zitto) return false;
    return L.some((l) => { const g = this.giu_[l.k]; if (!g || !this.libero(l)) return false;
      if (l.modo === 'tocco') return g.su && g.dt < (this.att._tieni.has(l.k) ? T_TIENI : T_TOCCO) && !g.usato;
      if (l.modo === 'tieni' || l.modo === 'lungo') { const T = l.modo === 'tieni' ? T_TIENI : T_LUNGO; return g.on && !g.usato && g.t >= T && g.pt < T; }
      if (g.da && l.con) this.giu_[l.con].usato = true; return g.da; });
  }
  // l'azione è tenuta
  tenuto(a) {
    const L = this.att && this.att[a]; if (!L || this.zitto) return false; if (this.S[a].endsWith(':resta')) return !!this.resta[a];
    return L.some((l) => { const g = this.giu_[l.k]; return !!g && g.on && this.libero(l) && (!l.modo || g.t >= (l.modo === 'lungo' ? T_LUNGO : T_TIENI)); });
  }
  // quanto è premuta (grilletti: da 0 a 1)
  forza(a) { const L = this.att && this.att[a]; if (!L || this.zitto) return 0; let v = 0; for (const l of L) { const g = this.giu_[l.k]; if (!this.muti.has(l.k) && this.libero(l)) v = Math.max(v, l.k === 'lt' || l.k === 'rt' ? this.r[l.k] : g && g.on ? 1 : 0); } return v; }
  usa(a) { for (const l of (this.att && this.att[a]) || []) this.giu_[l.k].usato = true; }   // il tasto ha già fatto la sua parte: lasciandolo non fa anche il «tocco»
  ha(a, ctx = this.ctx) { return !!(this.schema[ctx] && this.schema[ctx][a]); }
  stessoTasto(a, b) { return !!this.S && this.S[a] === this.S[b]; }

  // ---------- nomi e disegni
  get simboli() { const s = this.opt().padG; return s === 'forme' || s === 'lettere' || s === 'posizione' ? s : this.tipo; }
  testo(k) { return COMUNI[k] || TESTI[this.simboli][k] || k; }
  disegno(k) {   // un tasto come pezzetto di HTML
    const s = this.simboli; if (BRACCI[k]) return `<i class="tasto pd">${svg(`<path class="te" d="${CROCE}"/><path class="p" d="${BRACCI[k]}"/>`)}</i>`;
    if (k === 'L' || k === 'R') return `<i class="tasto pd">${svg(`<circle cx="12" cy="12" r="9.500"/><text class="p" x="12" y="16.500" text-anchor="middle">${k}</text>`)}</i>`;
    if (FORME[k] && s === 'forme') return `<i class="tasto pd">${svg(FORME[k])}</i>`;
    if (FORME[k] && s === 'posizione') return `<i class="tasto pd">${svg(Object.keys(PUNTI).map((q) => `<circle${q === k ? ' class="p"' : ''} cx="${PUNTI[q][0]}" cy="${PUNTI[q][1]}" r="${q === k ? 4.5 : 2.5}"/>`).join(''))}</i>`;
    return `<i class="tasto">${this.testo(k)}</i>`;
  }
  // l'azione nel contesto dato, scritta: { html, testo, nota } o null se lo schema non ce l'ha
  scritta(a, ctx = this.ctx) {
    const s = (this.schema[ctx] || {})[a]; if (!s) return null; const L = legati(s);
    const f = (d) => L.map((l) => (l.con ? d(l.con) + ' + ' : '') + d(l.k)).join(' o ');
    return { html: f((k) => this.disegno(k)), testo: f((k) => this.testo(k)), nota: L.some((l) => l.modo === 'tieni' || l.modo === 'lungo') ? 'tieni premuto' : '', legati: L };
  }
  // un tasto solo, per le righe corte: se ce ne sono due che fanno lo stesso, il primo
  corta(a, ctx = this.ctx) { const L = legati((this.schema[ctx] || {})[a] || ''); return L[0].k ? this.disegno(L[0].k) : ''; }
  // i tasti di un contesto con quello che fanno: { a: ['Salta'], lb: ['Fondina', 'Ruota delle armi (tieni)'] … }
  tavola(ctx) {
    const S = this.schema[ctx] || {}, r = {}; for (const a in S) for (const l of legati(S[a])) { const n = l.con ? ` (tenendo ${this.testo(l.con)})` : l.modo === 'tieni' || l.modo === 'lungo' ? ' (tieni premuto)' : ''; (r[l.k] || (r[l.k] = [])).push(parola(ctx, a) + n); }
    return r;
  }

  // ---------- vibrazione: forte (bassa) e debole (acuta) da 0 a 1, per ms millisecondi
  vibra(forte, debole, ms) {
    if (this.opt().padV === false || !this.act || !this.inUso) return; const g = this.act, now = performance.now(); if (now < this.vt && forte + debole < this.vf) return; this.vt = now + ms; this.vf = forte + debole;
    try { const v = g.vibrationActuator; if (v && v.playEffect) { const p = v.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: clamp(forte, 0, 1), weakMagnitude: clamp(debole, 0, 1) }); if (p && p.catch) p.catch(() => {}); } else if (g.hapticActuators && g.hapticActuators[0] && g.hapticActuators[0].pulse) g.hapticActuators[0].pulse(clamp(Math.max(forte, debole), 0, 1), ms); } catch (e) { /* senza vibrazione si gioca lo stesso */ }
  }
}
