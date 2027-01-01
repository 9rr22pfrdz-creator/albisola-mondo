// Mappa a tutto schermo (gt73): cursore, simboli, schede, categorie a sinistra, comandi. Sotto disegna js/mappa3d.js (raccordo in js/mappe3d.js);
// qui sta quello che si vede sopra e quello che si può fare. MAP in js/main.js è un oggetto di questa classe: x, z centro e s scala (pixel per metro).
//   menu       tre livelli: categoria → tipo → posto. Con le frecce o la croce; col mouse si apre passandoci sopra (un clic lo fissa), col dito toccando.
//   simboli    ognuno ha un ingrandimento da cui si vede, calcolato una volta sola (posa): ingrandendo ne compaiono e basta, senza coprirsi e senza sfarfallio
//   avviso(t)  una riga sopra la mappa: lo schermo di gioco, coi suoi avvisi, qui è nascosto
//   rot        rotazione (gt75), in radianti: da lontano niente, più in là di metà ingrandimento un po', da vicino tutta (giro); allontanandosi si raddrizza da sola
//   passo(dt)  a ogni fotogramma a mappa aperta: sposta, scivola, ingrandisce; ridisegna solo se qualcosa è cambiato
import { euro } from './hud.js?v=gt100';
import { icona } from './icone.js?v=gt100';
import { tipo, ORDINE, bollo, stile } from './simboli.js?v=gt100';
import { foodList } from './menus.js?v=gt100';
import { stock as salone } from './dealer.js?v=gt100';
import { stock as capi, price } from './clothes.js?v=gt100';
import { salonOffer } from './salon.js?v=gt100';
import { SIZEN } from './home.js?v=gt100';
import { fmtDist } from './nav.js?v=gt100';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const testo = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tempo = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ','); };
const SMAX = 6, KZ = 0.52;   // ingrandimento massimo; di quanto si accorciano le distanze in profondità quando è inclinata

// quanto si può girare a ogni ingrandimento: 0 fino a metà (0,8 px/m), poi fino a 30°, e tutto il giro quando si vedono bene i palazzi (3 px/m)
const LIB = [0.8, 1.5, 3], POCO = Math.PI / 6, PI2 = Math.PI * 2;
const giro = (s) => { if (s <= LIB[0]) return 0; if (s <= LIB[1]) return POCO * Math.log(s / LIB[0]) / Math.log(LIB[1] / LIB[0]); const k = Math.log(s / LIB[1]) / Math.log(LIB[2] / LIB[1]); return k >= 1 ? Math.PI : POCO + (Math.PI - POCO) * k * k; };
const mezzo = (a) => a - PI2 * Math.round(a / PI2);

// ---------------- categorie, nell'ordine della colonna. Missioni e Obiettivi non hanno ancora posti: una categoria vuota non si mostra
const CAT = [
  ['tuoi', 'Tuoi posti', 'stella'], ['missioni', 'Missioni', 'spunta'], ['obiettivi', 'Obiettivi', 'bersaglio'], ['servizi', 'Servizi', 'croce'], ['cibo', 'Mangiare e bere', 'forchetta'], ['vesti', 'Vestiti e capelli', 'maglia'],
  ['motori', 'Auto e moto', 'chiave'], ['armi', 'Armi', 'pistola'], ['case', 'Case in vendita', 'casa'], ['sfide', 'Sfide e gare', 'sfide'], ['mezzi', 'Mezzi', 'porto'], ['luoghi', 'Luoghi', 'monumento'],
];
// ---------------- la riga utile della scheda: una sola, corta
function riga(q, H) {
  const m = q.m;
  switch (q.k) {
    case 'bar': case 'cibo': { const h = Math.max(...foodList(q.food).map((r) => r[2])); return h >= 100 ? 'Fino a salute piena' : `Fino a +${h} salute`; }
    case 'officina': return 'Ripara, elabora, vernicia';
    case 'armeria': return 'Armi, colpi, giubbotti';
    case 'conc': case 'concm': { const L = salone(q.d).list; return `${L.length} ${q.k === 'conc' ? 'auto' : 'moto'} · da ${euro(Math.min(...L.map((o) => o.p)))}`; }
    case 'moda': { const L = capi(q.d); return `${L.reduce((n, o) => n + o.ids.length, 0)} capi · da ${euro(Math.min(...L.flatMap((o) => o.ids.map((i) => price(q.d, o.s, i)))))}`; }
    case 'cura': { const O = salonOffer(q.d); return O.care.length ? `Fino a +${Math.max(...O.care.map((o) => o.h))} salute` : `Taglio da ${euro(Math.min(...O.cut.map((o) => o.p)))}`; }
    case 'ps': return 'Ti risvegli qui · 100 €';
    case 'farmacia': return 'Cura: il cuore qui davanti';
    case 'gara': { const r = q.race, b = H.ACT().A.best[r.id]; return `${(r.len / 1000).toFixed(1).replace('.', ',')} km · ${b ? 'record ' + tempo(b) : 'premio ' + euro(r.prize)}`; }
    case 'ricettatore': { const o = H.ACT().A.ord; return o ? `Cerca: ${o.n} · ${euro(o.pay)}` : 'Compra auto rubate'; }
    case 'velox': { const k = m.R.stelle[q.id] || 0; return `${m.R.rec[q.id]} km/h · ${k} ${k === 1 ? 'stella' : 'stelle'}`; }
    case 'anelli': { const r = m.R.rec[q.id]; return r ? 'Record ' + tempo(r) : 'In volo, nell\'anello dorato'; }
    case 'lanci': { const r = Math.max(m.R.rec[q.id] || 0, m.R.ali[q.id] || 0); return r ? `Record ${r} punti` : 'In volo, nella sfera rosa'; }
    case 'porto': return q.cnt ? q.cnt + ' ormeggiate' : '';
    case 'idro': return 'Decolla dall\'acqua';
    case 'pista': { const c = q.campo, p = c.pista[0], n = c.posti.length; return `Pista ${Math.round(Math.hypot(p.bx - p.ax, p.bz - p.az) / 10) * 10} m` + (n ? ` · ${n} aerei` : ''); }
    case 'eliporto': { const n = q.campo.eliporti.length; return `${n} ${n === 1 ? 'piazzola' : 'piazzole'}`; }
    case 'deposito': return q.cnt ? `${q.cnt} ${q.cnt === 1 ? 'veicolo' : 'veicoli'} da riprendere` : 'Vuoto';
    case 'casa': return 'Dormi e salva';
    case 'vendesi': return euro(q.d.p) + (q.d.sea ? ' · vista mare' : '');
    case 'auto': return q.call ? 'Appena arrivata' : '';
    default: return '';
  }
}
const SOTTO = { auto: 'Il tuo veicolo', gara: '', piazza: '', stazione: '', paese: '', arma: 'Arma da raccogliere', giubbotto: 'Da raccogliere', segna: 'Segnaposto', dest: 'Destinazione', porto: 'Barche', idro: '', pista: '', eliporto: '', casa: '', vendesi: 'In vendita' };

const QUADRO = `<canvas id="mapC"></canvas><i id="mapSic"></i><i id="mapDito"></i><i id="mapMira"><svg viewBox="0 0 56 56"><g fill="none"><path d="M19.500 6.800a23 23 0 0117 0M49.200 19.500a23 23 0 010 17M36.500 49.200a23 23 0 01-17 0M6.800 36.500a23 23 0 010-17"/></g></svg></i>
<div id="mapScheda" class="hide"></div><div id="mapScala"><b></b><i></i></div><button id="mapNord" class="hide" data-a="nord" title="Raddrizza" aria-label="Raddrizza"><svg viewBox="0 0 44 44" aria-hidden="true"><path class="n" d="M22 15l5 10H17z"/><path d="M22 35l5-10H17z"/><text x="22" y="12.5" text-anchor="middle">N</text></svg></button><div id="mapAttesa">Preparo la mappa…</div><div id="mapNota" role="status"></div>
<div id="mapMenu"><nav id="mapCat"></nav><section id="mapPan" class="hide"><header><button id="mapInd" aria-label="Indietro">${icona('indietro')}</button><b></b><em></em></header><div id="mapVoci"></div></section><button id="mapPrec" class="hide" aria-label="Il posto prima">${icona('indietro')}</button><button id="mapPill" class="hide"></button><button id="mapSucc" class="hide" aria-label="Il posto dopo">${icona('avanti')}</button></div>
<div id="mapCom"></div><div id="mapTasti"></div>`;

export class Mappone {
  // H: quello che serve del gioco (js/main.js), sempre come funzioni: la mappa nasce prima di molte altre cose
  constructor(el, H) {
    this.H = H; this.el = el; this.x = 0; this.z = 0; this.s = 1; this.rot = 0; this.open = false; this.dalMenu = false; el.innerHTML = QUADRO; const $ = (q) => el.querySelector(q);
    this.$ = { c: $('#mapC'), sic: $('#mapSic'), dito: $('#mapDito'), mira: $('#mapMira'), sch: $('#mapScheda'), scala: $('#mapScala'), nord: $('#mapNord'), menu: $('#mapMenu'), cat: $('#mapCat'), pan: $('#mapPan'), voci: $('#mapVoci'), pill: $('#mapPill'), prec: $('#mapPrec'), succ: $('#mapSucc'), com: $('#mapCom'), tasti: $('#mapTasti'), nota: $('#mapNota') };
    this.W = this.Ht = 0; this.L = []; this.A = []; this.C = []; this.visti = []; this.nomi = null; this.m = H.isTouch ? 2 : 0;
    this.P = { ap: false, hov: false, fermo: false, liv: 0, c: 0, t: -1, q: -1 };   // menu: aperto, guidato dal mouse, fissato con un clic, livello, voci scelte
    this.fis = null;        // categoria o tipo fissato: resta acceso a menu chiuso { c, t }
    this.pin = null; this.sel = null; this.foc = null; this.hov = null;   // segnaposto; scheda fissata; posto indicato dal menu; sotto il cursore
    this.ten = this.gua = null; this.hovT = 0; this.ost = []; this.rs = null;   // mouse sui comandi: il posto che si stava guardando; l'ultimo guardato davvero { q, t }; da quando si guarda hov
    this.cx = this.cy = 0; this.rx = this.ry = 0; this.va = null; this.zm = null; this.ine = null; this.K = {}; this.ptrs = new Map(); this.dV = this.dS = true; this.lib = 0; this.o = [0, 0, 0];
    this.gr = 0; this.drit = false; this.piz = this.gir = null; this.vx = this.vy = this.vr = this.vp = this.corsa = 0; this.pm = false;   // giro ancora da fare e raddrizzata chiesta; dita e mouse che girano; levette: velocità
    this.ascolta();
  }
  get M3() { return this.H.M3(); }

  // ---------------- aprire e chiudere. cat: si apre su quella categoria (pagina Sfide del menu)
  apri(cat) {
    const H = this.H, [px, pz] = H.pos(); this.open = true; this.el.classList.remove('hide'); document.body.classList.add('mappa'); this.m = H.CMD().pad ? 1 : H.isTouch ? 2 : 0; this.sig = ''; this.sch = null;
    this.x = px; this.z = pz; this.s = 0.62; this.rot = this.gr = this.vx = this.vy = this.vr = this.vp = this.corsa = 0; this.drit = false; this.piz = this.gir = null; this.ultQ = this.pin = this.sel = this.foc = this.hov = this.fis = this.va = this.zm = this.ine = this.ten = this.gua = null; this.hovT = this.ntT = this.nomiT = this.cer = 0; this.$.nota.classList.remove('si'); this.K = {}; this.ptrs.clear(); this.fr = ''; Object.assign(this.P, { ap: false, hov: false, fermo: false, liv: 0, c: 0, t: -1, q: -1 });
    if (this.M3.pronta) this.M3.apri(true); else this.M3.riprova(); this.misura(); this.cx = this.rx = this.W / 2; this.cy = this.ry = this.Ht / 2; this.su = this.m === 0; this.rifai(true); this.menu();
    const D = H.NAV().dest, R = H.NAV().R; if (D) this.M3.inquadra(this, this.W, this.Ht, R ? [px, pz, D.x, D.z, ...R.P] : [px, pz, D.x, D.z], [40, 70, 60, 90]);
    if (cat) { const i = this.C.findIndex((c) => c.id === cat); if (i >= 0) { this.apriMenu(i); this.fis = { c: i, t: -1 }; this.accendi(); this.va = null; const L = this.C[i].L, P = [px, pz]; for (const q of L) P.push(q.x, q.z); this.M3.inquadra(this, this.W, this.Ht, P, [40, 60, 50, this.lib + 30]); } }
    this.dV = this.ora = true;
  }
  chiudi() { if (!this.open) return; this.posata(); this.open = false; this.M3.M.accendi(null); this.M3.chiudi(); this.el.classList.add('hide'); document.body.classList.remove('mappa'); this.K = {}; this.fr = ''; this.P.ap = this.P.hov = this.P.fermo = false; this.ptrs.clear(); this.$.c.width = this.$.c.height = 1; this.W = 0; this.L = this.A = this.C = []; this.visti.length = 0;   // chiusa non tiene memoria
    this.H.chiusa(this.dalMenu); this.dalMenu = false; }
  // qualcosa è cambiato da fuori (la mappa 3D è pronta, il percorso, il veicolo): si rifà al prossimo fotogramma
  tocca() { if (!this.open) return; if (this.M3.pronta) this.M3.apri(true); this.dV = this.dR = true; }

  // ---------------- i punti, per categoria e tipo, dal più vicino
  rifai(tutto) {
    const H = this.H, [px, pz] = H.pos(), D = H.NAV().dest; let L = this.L;
    if (tutto) {
      L = H.poi().map((q) => ({ ...q })); for (const q of H.veicoli()) L.push({ k: 'auto', ...q }); for (const q of H.raccolte()) L.push(q);
      const gia = (n, x, z) => L.some((o) => o.n === n && Math.hypot(o.x - x, o.z - z) < 150) || H.places.some((o) => /^Stazione/.test(o.n) && o.n === n), S = (this.M3.M.simb || []).filter((q) => !gia(q.n, q.x, q.z)).map((q) => ({ k: 'simbolo', x: q.x, z: q.z, n: q.n, t: q.t })); L.push(...S);   // chi c'è già come campo di volo o stazione non si ripete
      { const P = L.filter((q) => q.k === 'porto'), uguali = (q) => P.filter((o) => o.n === q.n), U = P.filter((q) => uguali(q).length > 1); for (const q of U) q.n = this.via(q.x, q.z, 350) || q.n; for (const q of P) { q.n = q.n.replace(/^Barche · /, ''); const u = uguali(q); if (u.length > 1) u.sort((a, b) => a.x - b.x).forEach((o, k) => { o.n += ' ' + (k + 1); }); } }   // ormeggi della stessa città: si chiamano come la via davanti
      const Z = H.ZONES; for (const p of H.places) { let [a, b] = p.n.split(' – '); if (!b) { b = a; a = ''; } if (/^(Via|Corso|Viale|Centro)\b/.test(b) || Z.some((q) => q.n === b)) continue; if (S.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < (/Fortezza/.test(b) ? 200 : 60))) continue; if (b === 'Lungomare') b = 'Lungomare di ' + a.split(' ')[0]; L.push({ k: /^Stazione/.test(b) ? 'stazione' : 'piazza', x: p.x, z: p.z, n: b.replace(/ \(.*\)$/, '') }); }
      for (const q of Z) { if (q.e === 0) continue; const [x, z] = q.e || [q.x, q.z]; L.push({ k: 'paese', x, z, n: q.n, muto: true }); }
      const T = new Map(); for (const q of L) { const t = tipo(q); q.c = t[0]; q.tp = t[1]; q.ico = q.ico || t[2]; q.p = t[3]; q.s0 = t[4]; q.mio = q.c === 'tuoi'; q.d2 = Math.hypot(q.x - px, q.z - pz); const k = q.c + '/' + q.tp; (T.get(k) || T.set(k, []).get(k)).push(q); }
      this.C = CAT.map(([id, t, ico]) => { const tipi = [...T].filter(([k]) => k.startsWith(id + '/')).map(([k, l]) => ({ t: k.slice(id.length + 1), ico: l[0].ico, L: l.sort((a, b) => a.d2 - b.d2) })).sort((a, b) => ORDINE.indexOf(a.t) - ORDINE.indexOf(b.t)); return { id, t, ico, tipi, L: tipi.flatMap((q) => q.L) }; }).filter((c) => c.L.length);
    }
    this.L = L = L.filter((q) => q.k !== 'dest' && q.k !== 'segna'); let su = null; for (const q of L) { q.dest = !!D && !D.gara && !q.muto && Math.abs(q.x - D.x) < 1.5 && Math.abs(q.z - D.z) < 1.5; if (q.dest) su = q; }
    if (D && !su) L.push({ k: 'dest', x: D.x, z: D.z, n: D.n, ico: 'traguardo', p: -1, s0: 0, v: 1, dest: true, c: '', tp: '' }); if (this.pin) L.push(this.pin); this.cD = D; this.posa();
  }
  // punto fuori dai simboli: il nome è quello della via accanto
  punto(x, z) { return { k: 'segna', x, z, n: this.via(x, z) || 'Punto scelto', ico: 'spilla', p: -1, s0: 0, v: 1, c: '', tp: '' }; }
  via(x, z, max = 60) { const M = this.M3.M; if (!M.VG) return ''; let b = max, n = ''; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of M.VG.get((Math.floor(x / 400) + i) * 4096 + Math.floor(z / 400) + j) || []) { const r = M.VR[q]; if (!r.n || r.tun) continue; for (let k = 1; k < r.X.length; k++) { const ax = r.X[k - 1], az = r.Z[k - 1], dx = r.X[k] - ax, dz = r.Z[k] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < b) { b = d; n = r.n; } } } return n; }
  mare(x, z) { const F = this.M3.M.far, M = this.M3.M; if (!F) return false; for (const [a, b] of [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]]) { const i = Math.round((x + a - M.x0) / F.step), j = Math.round((z + b - M.z0) / F.step); if (i >= 0 && j >= 0 && i < F.nx && j < F.nz && F.h[j * F.nx + i] > -3) return false; } return true; }
  zona(x, z) { const q = this.H.zona(x, z); return q ? q.name + (q.town && /^Centro/.test(q.name) ? ' di ' + q.town : '') : ''; }

  // ---------------- chi si vede e da quando. Dal più importante in giù, ognuno compare all'ingrandimento da cui non tocca nessuno di quelli già messi:
  // così, ingrandendo, i simboli si aggiungono e basta. La destinazione viene prima di tutti: si vede sempre, con qualunque categoria. Coi nomi dei paesi è lo stesso, solo che da vicino spariscono (b)
  posa() {
    const on = this.accesi(), D = this.m === 2 ? 36 : 32, A = [], pic = this.Ht < 480;
    for (const q of this.L) { if (q.muto) continue; const si = !!on && on.has(q), p = q.dest ? -1 : q.p; if (on && !si && p > 0) { q.v = 0; continue; } A.push({ q, si, p: si && p > 0 ? 0.5 : p, s: si || q.dest ? 0 : q.s0, b: 99, w: D, h: D, x: q.x, z: q.z }); }
    if (!this.nomi || this.nomi.pic !== pic) { const c = this.$.c.getContext('2d'), F = pic ? [18, 14, 13] : [22, 16, 14]; this.nomi = this.H.ZONES.filter((q) => q.e !== 0).map((q) => { const r = q.r | 0, f = `${r ? 500 + (2 - r) * 100 : 700} ${F[r]}px "GT Titoli",sans-serif`, t = r ? q.n : q.n.toUpperCase(); c.font = f; const [x, z] = q.e || [q.x, q.z]; return { t, r, f, x, z, w: c.measureText(t).width + 12, h: F[r] + 8 }; }); this.nomi.pic = pic; }
    for (const n of this.nomi) A.push({ n, p: [1.5, 4.5, 5.5][n.r], s: [0, 0.12, 0.4][n.r], b: [0.75, 1.6, 2.6][n.r], w: n.w, h: n.h, x: n.x, z: n.z });
    A.sort((a, b) => a.p - b.p || a.x - b.x);
    for (let i = 0; i < A.length; i++) {
      const a = A[i]; if (a.q || a.n.r) { a.s = a.q && a.p <= 0 ? 0 : this.libero(A, i, 0); if (a.q && a.p > 0) a.s = Math.min(a.s, SMAX * 0.85); continue; }
      let b = 1e9, o = 0; for (const e of [0, -29, 29]) { const s = this.libero(A, i, e); if (s < b - 0.01) { b = s; o = e; } } a.s = b; a.o = o;   // i paesi grandi possono stare anche appena sopra o sotto un simbolo tuo
    }
    this.A = A; this.dS = true;
  }
  // da che ingrandimento il pezzo i, spostato di o pixel in basso, non tocca più nessuno di quelli prima di lui
  libero(A, i, o) {
    const a = A[i]; let s = a.s; for (let j = 0; j < i; j++) {
      const b = A[j]; if (b.s >= b.b || b.b <= s) continue; const u = (a.w + b.w) / 2 / (Math.abs(a.x - b.x) + 1e-6), H = (a.h + b.h) / 2, D = (a.z - b.z) * KZ, d = o - (b.o || 0); let e, l = 0;
      if (!d) e = H / (Math.abs(D) + 1e-6); else { const q = Math.abs(D) < 1e-6 ? 1e-6 : D, m = (-H - d) / q, n = (H - d) / q; e = m > n ? m : n; l = m > n ? n : m; }
      if (u < e) e = u; if (e <= 0 || e <= l || e <= b.s) continue; if (e > b.b) e = b.b; if (e > s) s = e;
    }
    return s;
  }
  accesi() { const P = this.P, f = P.ap && P.liv ? { c: P.c, t: P.liv > 1 || P.hov ? P.t : -1 } : this.fis; if (!f || !this.C[f.c]) return null; const c = this.C[f.c]; return new Set(f.t >= 0 && c.tipi[f.t] ? c.tipi[f.t].L : c.L); }
  accendi() { const k = this.P.ap && this.P.liv ? this.P.c + '/' + (this.P.liv > 1 || this.P.hov ? this.P.t : -1) : this.fis ? this.fis.c + '/' + this.fis.t : ''; if (k !== this.kA) { this.kA = k; this.posa(); this.pillola(); this.cer = k ? 0.25 : 0; } }
  // la categoria appena accesa non ha nessun posto sullo schermo: la mappa scivola sul più vicino
  cerca() { const on = this.accesi(), v = this.M3.v, o = this.o; if (!on || this.foc || this.sel || this.va || this.ptrs.size) return; const [cx, cy] = this.centro(); let b = null, bd = 1e9; for (const q of on) { if (q.muto) continue; v.aSchermo(q.x, q.z, o); if (o[0] > this.lib + 16 && o[1] > 16 && o[0] < this.W - 60 && o[1] < this.Ht - 16) return; const d = Math.hypot(o[0] - cx, o[1] - cy); if (d < bd) { bd = d; b = q; } } if (b) this.vai(b.x, b.z); }
  // ---------------- rotazione
  // di d radianti, attorno a (x, y): non oltre quello che l'ingrandimento permette
  gira(d, x, y) { const L = this.M3.pronta ? giro(this.s) : 0, m = Math.max(L, Math.abs(this.rot)), r = L >= Math.PI ? mezzo(this.rot + d) : clamp(this.rot + d, -m, m); this.drit = false; if (Math.abs(r - this.rot) > 1e-5) this.ruota(r, x, y); }
  ruota(r, x, y) { if (x === undefined) [x, y] = this.perno(); this.M3.gira(this, this.W, this.Ht, r, x, y); this.dV = true; }
  // attorno a che cosa si gira: le dita, il cursore, o il centro della parte libera
  perno() { return this.piz || (this.va || this.foc || this.m === 2 || (this.m === 0 && this.su) ? this.centro() : [this.cx, this.cy]); }
  // più o meno inclinata, di d (1 sono 50 gradi): tutte le vie di mezzo, da dall'alto fin dove si può a quell'ingrandimento. Posata, se è quasi piatta diventa piatta
  pende(d) { if (!this.M3.pronta || !d) return; const a = this.M3.v.inc, k = clamp(a + d, 0, this.M3.limite(this.s)); this.pm = true; if (k !== a) { this.H.pende(k); this.dV = this.dP = true; } }
  posata() { if (!this.pm) return; this.pm = false; if (this.H.pendenza() < 0.07) this.H.pende(0); this.H.salva(); this.sig = ''; this.dV = true; }
  // allontanandosi si raddrizza da sola, con calma: mai più di 180 gradi al secondo
  raddrizza(dt) {
    if (this.gr) { const d = Math.abs(this.gr) < 0.004 ? this.gr : this.gr * (1 - Math.exp(-dt * 11)), g = this.gr - d; this.gira(d); this.gr = g; }
    const L = this.drit ? 0 : giro(this.s), a = Math.abs(this.rot); if (a <= L) { if (!a) this.drit = false; return; } const e = a - L, p = Math.min(e, Math.min(e * 8, 3.2) * dt); this.ruota(e - p < 0.003 ? Math.sign(this.rot) * L : Math.sign(this.rot) * (a - p)); if (!this.rot) this.drit = false;
  }
  // girata o molto inclinata, due simboli che erano uno accanto all'altro finiscono uno dietro l'altro, più vicini: chi conta meno si toglie finché non c'è posto.
  // Per tornare gliene serve un po' di più, così girando non va e viene
  fitti() {
    const { W, Ht: H, s, o } = this, v = this.M3.v, P = [], io = (a) => a.p <= 0 || a.si && a.q === this.foc || a.q && (a.q === this.hov || a.q === this.sel);
    const uno = (a, fisso) => { const e = a.n || a.q; if (s < a.s || s >= a.b) { e.cop = false; return; } v.aSchermo(a.x, a.z, o); const x = o[0], y = o[1] + (a.o || 0); if (x < -a.w || y < -20 || x > W + a.w || y > H + 24) return; const k = e.cop ? 1.08 : 0.86; e.cop = !fisso && P.some((q) => Math.abs(q[0] - x) < (q[2] + a.w) / 2 * k && Math.abs(q[1] - y) < (q[3] + a.h) / 2 * k); if (!e.cop) P.push([x, y, a.w, a.h]); };
    for (const a of this.A) if (io(a)) uno(a, true); for (const a of this.A) if (!io(a)) uno(a, false);
  }

  // ---------------- disegno di quello che sta sopra la mappa
  // (chi compare o sparisce lo fa in un attimo: v va da 0 a 1 col tempo, non con l'ingrandimento, così niente resta a metà)
  segni(dt) {
    this.sfuma = false;
    const c = this.$.c.getContext('2d'), { W, Ht: H, dpr, s, o } = this, v = this.M3.v, V = this.visti; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); V.length = 0; if (!this.M3.pronta) this.H.strade(c, { cx: this.x, cz: this.z, s, w: W, h: H }); const S = [], N = [], occ = [], sc = this.rs, gt = Math.abs(this.rot) > 0.01 || v.inc > 1.02; if (gt) this.fitti();
    for (const a of this.A) {
      const e = a.n || a.q, su = s >= a.s * (e.v > 0 ? 0.97 : 1) && s < a.b * (e.v > 0 ? 1 : 0.97) && !(gt && e.cop); let al = e.v || 0; if (su ? al < 1 : al > 0) { al = e.v = this.ora ? +su : clamp(al + (su ? dt : -dt) / 0.16, 0, 1); if (al > 0 && al < 1) this.sfuma = true; } if (al <= 0 && !a.si) continue; v.aSchermo(a.x, a.z, o); const x = o[0], y = o[1] + (a.o || 0); if (x < -a.w || y < -20 || x > W + a.w || y > H + 24) continue;
      if (a.n) { if (sc && x - a.w / 2 < sc[2] + 6 && x + a.w / 2 > sc[0] - 6 && y + a.h / 2 > sc[1] - 6 && y - a.h / 2 < sc[3]) continue; N.push([a.n, x, y, al]); if (al > 0.3) occ.push([x - a.w / 2, y - a.h / 2, x + a.w / 2, y + a.h / 2]); } else { if (sc && !a.q.dest && x + 16 > sc[0] && x - 16 < sc[2] && y + 16 > sc[1] && y - 16 < sc[3]) continue; a.q.X = x; a.q.Y = y; a.q.al = al; a.q.si = a.si; S.push(a.q); if (al > 0.5) occ.push([x - 15, y - 15, x + 15, y + 15]); if (al > 0.5 || a.si) V.push(a.q); }
    }
    if (this.M3.pronta && this.M3.M.scritte(c, v, { occupato: occ.concat(this.ost) })) this.nomiT = 2;   // mancano ancora dei nomi: si continua fra due fotogrammi
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const i = this.hov; if (i) v.aSchermo(i.x, i.z, o); for (const [n, x, y, al] of N) { if (i && !i.muto && Math.abs(x - o[0]) < c.measureText(n.t).width / 2 + 60 && Math.abs(y - o[1] - 20) < 34) continue; c.globalAlpha = al; c.font = n.f; c.lineWidth = n.r ? 3.5 : 4.5; c.strokeStyle = 'rgba(12,24,54,.82)'; c.strokeText(n.t, x, y); c.fillStyle = '#fff'; c.fillText(n.t, x, y); } c.globalAlpha = 1;
    S.sort((a, b) => a.Y - b.Y); const met = (q, k, al = 1) => { const l = 34 * k; c.globalAlpha = al; c.drawImage(bollo(q.ico, stile(q), 2 * dpr), q.X - l / 2, q.Y - l / 2, l, l); c.globalAlpha = 1; };
    for (const q of S) if (q.si && q.al < 1 && q.p > 0 && !(i && q !== i && Math.abs(q.X - o[0]) < 32 && Math.abs(q.Y - o[1] - 12) < 34)) { c.beginPath(); c.arc(q.X, q.Y, 4.2, 0, 7); c.fillStyle = '#f3f1ea'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = 'rgba(8,18,38,.9)'; c.stroke(); }   // accesi ma troppo fitti: un puntino
    // sotto il posto scelto c'è scritta la distanza: chi ci sta sotto si vela
    let td = ''; if (i) { const [px, pz] = this.H.pos(); td = fmtDist(Math.hypot(i.x - px, i.z - pz)); c.font = '700 15px "GT Cifre",sans-serif'; } const wd = i ? c.measureText(td).width / 2 + 15 : 0; let de = null;
    for (const q of S) if (q.dest) de = q; else if (q.al > 0 && q !== i) met(q, (q.p > 0 ? 0.94 : 1.06) * (0.8 + 0.2 * q.al), q.al * (i && Math.abs(q.X - o[0]) < wd && Math.abs(q.Y - o[1] - 37) < 22 ? 0.2 : 1));
    if (de && de !== i) met(de, 1.12);   // la destinazione sopra a tutti
    for (const b of this.H.passaggi()) { v.aSchermo(b.x, b.z, o); c.beginPath(); c.arc(o[0], o[1], b.next ? 12 : 8, 0, 7); c.fillStyle = b.last ? '#fff' : '#f6c62f'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#081226'; c.stroke(); if (b.next) { c.fillStyle = '#081226'; c.font = '700 13px "GT Cifre",sans-serif'; c.fillText(String(b.n), o[0], o[1] + 1); } }   // in gara: i prossimi passaggi
    const h = this.hov; if (h) {
      v.aSchermo(h.x, h.z, o); h.X = o[0]; h.Y = o[1]; if (!h.muto) met(h, 1.22); }
    { const [px, pz, ax, az] = this.H.pos(); v.aSchermo(px, pz, o); const x = o[0], y = o[1]; v.aSchermo(px + ax * 20, pz + az * 20, o); c.save(); c.translate(x, y); c.rotate(Math.atan2(o[1] - y, o[0] - x) + Math.PI / 2); c.beginPath(); c.moveTo(0, -14); c.lineTo(10.5, 11.5); c.lineTo(0, 5.500); c.lineTo(-10.5, 11.5); c.closePath(); c.lineWidth = 6; c.strokeStyle = 'rgba(8,18,38,.35)'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#e5412d'; c.fill(); c.restore(); }   // tu
    if (h) { c.font = '700 15px "GT Cifre",sans-serif'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,18,38,.9)'; c.strokeText(td, h.X, h.Y + 37); c.fillStyle = '#fff'; c.fillText(td, h.X, h.Y + 37); }
    const m = [20, 50, 100, 200, 500, 1000, 2000, 5000].find((q) => q * s > 64) || 5000, k = m >= 1000 ? m / 1000 + ' km' : m + ' m'; if (this.kS !== k + s) { this.kS = k + s; this.$.scala.firstChild.textContent = k; this.$.scala.lastChild.style.width = Math.round(m * s) + 'px'; }
    const g = Math.abs(this.rot) > 0.003, n = this.$.nord; if (g) n.firstChild.style.transform = `rotate(${this.rot.toFixed(3)}rad)`; if (g !== this.kN) { this.kN = g; n.classList.toggle('hide', !g); this.posti(); }   // la bussola c'è solo a mappa girata: un tocco la raddrizza
  }

  // ---------------- a ogni fotogramma
  passo(dt) {
    const H = this.H, M3 = this.M3, W = this.W, Ht = this.Ht, P = this.P; dt = Math.min(dt, 0.05); const m = H.CMD().pad ? 1 : this.m === 1 ? (H.isTouch ? 2 : 0) : this.m; if (m !== this.m) this.modo(m);
    if (this.dR || H.NAV().dest !== this.cD) { this.dR = false; this.rifai(true); const v = (q) => (q ? this.L.find((o) => o.k === q.k && o.x === q.x && o.z === q.z) || null : null); for (const k of ['hov', 'sel', 'foc', 'ten']) this[k] = v(this[k]); this.gua = null; this.menu(true); this.dV = true; }
    if (this.cer > 0 && (this.cer -= dt) <= 0) this.cerca(); this.tieni(dt); const C = this.centro(); if (this.m === 1) { this.cx += (C[0] - this.cx) * Math.min(1, dt * 12); this.cy += (C[1] - this.cy) * Math.min(1, dt * 12); }
    if (this.ine) { const i = this.ine, k = Math.exp(-dt * 4.2); this.sposta(i.vx * dt, i.vy * dt); i.vx *= k; i.vy *= k; if (Math.hypot(i.vx, i.vy) < 12) this.ine = null; }
    if (this.zm) { const z = this.zm, f = (z.s / this.s) ** (1 - Math.exp(-dt * 15)), fine = Math.abs(Math.log(z.s / this.s)) < 0.004; M3.zoom(this, W, Ht, fine ? z.s / this.s : f, z.x, z.y); if (fine) this.zm = null; this.dV = true; }
    this.raddrizza(dt); if (this.va) this.scivola(dt, C); if (this.dV && m !== 1) this.limita();
    if (M3.pronta ? M3.passo(dt) || this.dV : this.dV) { this.dV = false; this.dS = true; M3.vai(this, W, Ht); if (M3.pronta) { const R = H.NAV().R, D = H.NAV().dest; M3.M.percorso(R ? R.P : null, 0, D); M3.grande(); this.punta(); if (M3.M.sporco) { M3.grande(); } } }
    else if (this.dP) this.punta(); this.dP = false;
    if (this.dS) { this.dS = false; this.segni(dt); this.ora = false; this.dS = this.sfuma; if (this.rip && !this.sfuma) { this.rip = false; this.dP = true; } this.scheda(); } this.tasti(); this.cursore(dt);
    if (this.nomiT && --this.nomiT === 0) this.dS = true; if (this.ntT > 0 && (this.ntT -= dt) <= 0) this.$.nota.classList.remove('si');
    if (this.att !== !M3.pronta) { this.att = !M3.pronta; this.el.classList.toggle('attesa', this.att); }
  }
  // in alto; in basso se lì c'è la scheda del posto
  avviso(t) { const n = this.$.nota, S = this.$.sch.getBoundingClientRect(); n.textContent = t; n.classList.remove('giu'); const a = n.getBoundingClientRect(); n.classList.toggle('giu', S.width > 0 && S.top < a.bottom + 6 && S.bottom > a.top - 6 && S.left < a.right + 6 && S.right > a.left - 6); n.classList.add('si'); this.ntT = 2.4; }
  // dove va a finire il posto indicato: al centro della parte libera
  centro() { const l = this.P.ap ? this.lib : 0; if (this.m === 2 && !l && this.W < 780) return [this.lib + (this.W - 54 - this.lib) * 0.4, this.Ht * 0.48]; return [Math.max(this.W / 2, l ? l + (this.W - l) * 0.38 : 0), this.Ht * 0.5]; }
  misura() {
    const W = this.el.clientWidth || innerWidth, H = this.el.clientHeight || innerHeight, dpr = Math.min(2, devicePixelRatio || 1), c = this.$.c; if (W !== this.W || H !== this.Ht || dpr !== this.dpr) { this.W = W; this.Ht = H; this.dpr = dpr; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); this.dV = true; }
    this.smin = clamp(Math.min(W / this.M3.M.WW, H / this.M3.M.HH / 0.8), 0.045, 0.2); this.posti();
  }
  posti() { const r = (e) => { const b = e.getBoundingClientRect(); return b.width > 1 ? [b.left, b.top, b.right, b.bottom] : null; }; this.sic = r(this.$.sic) || [8, 8, this.W - 8, this.Ht - 8]; const p = r(this.$.pan), t = r(this.$.cat); this.lib = p ? p[2] : [...this.$.cat.children].reduce((m, b) => Math.max(m, b.getBoundingClientRect().right), 0); this.$.scala.style.left = this.lib + 14 + 'px'; this.$.nord.style.left = this.lib + 10 + 'px'; this.rs = r(this.$.scala); { const t = r(this.$.tasti), l = r(this.$.succ) || r(this.$.pill), a = (l ? l[2] : this.lib) + 8, b = t ? t[0] - 8 : this.sic[2], n = this.$.nota.style; n.left = (a + b) / 2 + 'px'; n.maxWidth = b - a + 'px'; } this.rc = r(this.$.com); this.ost = [this.rc, r(this.$.tasti), this.rs, r(this.$.nord), t && [t[0], t[1], this.lib, t[3]], r(this.$.prec), r(this.$.pill), r(this.$.succ), p].filter(Boolean); }
  // da lontano la mappa resta in mezzo allo schermo: tutta fuori non si può portare. Col controller no: il cursore è al centro e deve arrivare dappertutto
  limita(q = this, X = 'x', Z = 'z', s = this.s) { const M = this.M3.M, f = (l, w, k) => l / 2 * clamp((l * s * k / w - 0.9) / 0.9, 0, 1), a = f(M.WW, this.W, 1), b = f(M.HH, this.Ht, this.H.alto() ? 1 : 0.75), x = M.x0 + M.WW / 2, z = M.z0 + M.HH / 2; q[X] = clamp(q[X], x - a, x + a); q[Z] = clamp(q[Z], z - b, z + b); }
  sposta(dx, dy) { this.M3.trascina(this, this.W, this.Ht, this.W / 2, this.Ht / 2, this.W / 2 + dx, this.Ht / 2 + dy); this.dV = true; }
  zoom(f, x = this.cx, y = this.cy) { const s = clamp((this.zm ? this.zm.s : this.s) * f, this.smin, SMAX); this.va = this.ine = null; this.zm = { s, x, y }; }
  vai(x, z, s) { this.ine = this.zm = null; this.va = { x, z, s: s || (this.va && this.va.s) || 0 }; }   // un posto nuovo prende il posto del vecchio: scorrendo in fretta il movimento non si accumula
  scivola(dt, C) {
    const g = this.va, v = this.M3.v, o = this.o, k = 1 - Math.exp(-dt * 8), sT = g.s || this.s; v.w = this.W; v.h = this.Ht; v.s = sT; v.rot = this.M3.pronta ? this.rot : 0; v.cx = g.x; v.cz = g.z; for (let q = 0; q < 3; q++) { v.aggiorna(this.M3.M); v.aSchermo(g.x, g.z, o); v.sposta(C[0] - o[0], C[1] - o[1]); }
    if (this.m !== 1) this.limita(v, 'cx', 'cz', sT);   // anche la meta sta nei limiti: un posto sul bordo, da lontano, al centro non ci arriva e la scivolata non finirebbe mai
    const dx = v.cx - this.x, dz = v.cz - this.z, l = Math.log(sT / this.s); if (Math.hypot(dx, dz) * sT < 0.5 && Math.abs(l) < 0.003) { this.x = v.cx; this.z = v.cz; this.s = sT; this.va = null; } else { this.x += dx * k; this.z += dz * k; this.s *= Math.exp(l * k); } this.dV = true;
  }
  // tasti tenuti: W A S D muovono il cursore, che al bordo trascina la mappa; le frecce ripetono
  tieni(dt) {
    const K = this.K, x = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), y = (K.KeyS ? 1 : 0) - (K.KeyW ? 1 : 0); this.vw = x || y ? Math.min(1, (this.vw || 0.35) + dt * 2.5) : 0;
    if (x || y) { const v = 720 * this.vw * dt / Math.hypot(x, y) * (this.hov ? 0.6 : 1), b = 54, l = this.lib + 30; let nx = this.cx + x * v, ny = this.cy + y * v, sx = 0, sy = 0; if (nx < l) { sx = l - nx; nx = l; } else if (nx > this.W - b) { sx = this.W - b - nx; nx = this.W - b; } if (ny < b) { sy = b - ny; ny = b; } else if (ny > this.Ht - b) { sy = this.Ht - b - ny; ny = this.Ht - b; } const c = this.rc; if (c && nx > c[0] - 34 && ny > c[1] - 34) { if (this.cx <= c[0] - 33) { sx += c[0] - 34 - nx; nx = c[0] - 34; } else { sy += c[1] - 34 - ny; ny = c[1] - 34; } } this.muovi(nx, ny); if (sx || sy) this.sposta(sx * 1.2, sy * 1.2); }
    const z = (K.Equal || K.NumpadAdd || K.BracketRight ? 1 : 0) - (K.Minus || K.NumpadSubtract || K.Slash ? 1 : 0); this.zt = z ? (this.zt || 0) + dt : 0; if (this.zt > 0.3) this.zoom(Math.exp(z * dt * 2.2));   // tenuto, continua
    const p = (K.KeyR ? 1 : 0) - (K.KeyF ? 1 : 0); if (p) this.pende(p * 0.9 * dt); else if (this.m === 0 && !this.gir) this.posata();
    const g = (K.KeyQ ? 1 : 0) - (K.KeyE ? 1 : 0); this.vg = g ? Math.min(1, (this.vg || 0.3) + dt * 3) : 0; if (g) this.gira(g * this.vg * 1.9 * dt);
    if (this.fr && (this.frT -= dt) <= 0) { this.frT = 0.085; this.passoMenu(this.fr); }
  }
  muovi(x, y) { this.su = false; this.ten = null; this.cx = x; this.cy = y; this.ine = null; if (this.foc) this.lascia(); this.dP = true; if (this.va) this.va = null; }
  lascia() { this.foc = null; this.dS = true; if (this.P.liv === 3 && this.P.q >= 0) { this.P.q = -1; this.luci(); } }

  // il posto che si stava guardando quando il mouse va sui comandi in basso a destra: quello agganciato, o l'ultimo su cui ci si è fermati
  // almeno un quarto di secondo. Quelli sfiorati per strada non contano
  guardato() { const t = performance.now(), h = this.hov, g = this.gua; if (h && (h === this.sel || h === this.foc || t - this.hovT > 250)) return h; return g && t - g.t < 1500 && this.L.includes(g.q) ? g.q : h; }
  // ---------------- che cosa c'è sotto il cursore: ci si aggancia appena, e per staccarsi bisogna allontanarsi un po' di più
  punta() {
    let h = null; if (this.ten && this.m === 0) h = this.ten; else if (this.foc) h = this.foc; else if (this.m === 2) h = this.sel; else {
      const R = this.m === 1 ? 26 : 19; if (this.sel) { const q = this.sel, b = this.sr; this.M3.v.aSchermo(q.x, q.z, this.o); const x0 = Math.min(this.o[0] - 20, b ? b[0] : 1e9) - 26, y0 = Math.min(this.o[1] - 20, b ? b[1] : 1e9) - 26, x1 = Math.max(this.o[0] + 20, b ? b[2] : -1e9) + 26, y1 = Math.max(this.o[1] + 20, b ? b[3] : -1e9) + 26; if (this.cx > x0 && this.cx < x1 && this.cy > y0 && this.cy < y1) h = q; }
      if (!h && !(this.su && this.m === 0)) { let bd = 1e9; for (const q of this.visti) { this.M3.v.aSchermo(q.x, q.z, this.o); const d = Math.hypot(this.o[0] - this.cx, this.o[1] - this.cy) - (q.p <= 0 ? 3 : 0), r = q === this.hov ? R * 1.55 : R; if (d < r && d < bd) { bd = d; h = q; } } if (this.sel) { if (h && h !== this.sel) this.sel = null; else if (!h) h = this.sel; } }
    }
    if (h !== this.hov) { const t = performance.now(); if (this.hov && t - this.hovT > 250) this.gua = { q: this.hov, t }; this.hovT = t; this.hov = h; if (this.ntT > 0.05 && h) this.ntT = 0.05; this.dS = true; if (this.m === 2) this.pillola(); const M = this.M3.M; if (M.B) M.scegli(h && !h.muto && h.k !== 'auto' ? (h.d && h.d.b ? M.indice(h.d.b) : h.k in { dest: 1, segna: 1, gara: 1, velox: 1, anelli: 1, lanci: 1, porto: 1, idro: 1, pista: 1, eliporto: 1, piazza: 1 } ? -1 : M.palazzo(h.x, h.z)) : -1); }
  }
  cursore(dt) {
    const h = this.hov, a = this.$.mira, tocco = this.m === 2, si = tocco ? !!h : !this.su || this.m === 1 || !!this.foc || !!this.ten; let x = this.cx, y = this.cy; if (h) { x = h.X; y = h.Y; } const k = 1 - Math.exp(-dt * 26); this.rx += (x - this.rx) * (h || this.rh ? k : 1); this.ry += (y - this.ry) * (h || this.rh ? k : 1); if (!h && Math.hypot(x - this.rx, y - this.ry) < 1) this.rh = false; if (h) this.rh = true;
    const t = `translate(${this.rx.toFixed(1)}px,${this.ry.toFixed(1)}px)`; if (t !== this.kM) { this.kM = t; a.style.transform = t; } const cl = (si ? '' : 'hide') + (h ? ' su' : ''); if (cl !== this.kC) { this.kC = cl; a.className = cl; }
    const d = this.m === 0 && !this.su && !this.foc ? `translate(${this.cx}px,${this.cy}px)` : ''; if (d !== this.kD) { this.kD = d; this.$.dito.style.cssText = d ? 'transform:' + d : 'display:none'; }
  }

  // ---------------- scheda: accanto al simbolo, dentro lo schermo, senza coprirlo
  scheda() {
    const h = this.hov, el = this.$.sch, fissa = !!h && (this.m === 2 || h === this.sel) && !this.foc || (this.m === 2 && !!h), k = h ? [h.k, h.x, h.z, h.n, !!h.dest, fissa, this.H.dev(), this.H.gara()].join('|') : ''; if (!h) { if (this.sch !== '') { this.sch = ''; el.classList.add('hide'); this.sr = null; } return; }
    if (k !== this.sch) {
      this.sch = k; let t = h.n || '', b = h.k in SOTTO ? SOTTO[h.k] : h.t || ''; if (h.k === 'gara') b = h.t; if (h.k === 'vendesi') t = SIZEN[h.d.sz]; const z = (h.k === 'dest' || h.k === 'segna') && this.mare(h.x, h.z) ? 'Mare' : this.zona(h.x, h.z); if (b.toLowerCase() === t.toLowerCase() || (h.k === 'simbolo' && t.startsWith(b))) b = ''; if (h.dest && h.k !== 'dest') b = 'Destinazione'; const zz = z && z !== t ? z : '', r = h.k === 'dest' || h.k === 'segna' ? '' : riga(h, this.H);
      const B = fissa ? `<div class="mAz"><button data-a="vai" class="gbtn${h.dest ? ' b2' : ''}"${this.H.gara() ? ' disabled' : ''}>${h.dest ? 'Togli percorso' : 'Portami qui'}</button>${h.k === 'segna' ? `<button data-a="segna" class="gbtn b2" aria-label="Togli il segnaposto">${icona('cestino')}</button>` : ''}${this.H.dev() ? `<button data-a="tele" class="gbtn b2 dev" aria-label="Teletrasporto">${icona('spunto')}</button>` : ''}</div>` : '';
      el.innerHTML = `<b>${testo(t)}</b><small>${testo([b, zz].filter(Boolean).join(' · '))}</small>${r ? `<p>${testo(r)}</p>` : ''}${B}`; el.className = fissa ? 'fissa' : ''; this.sw = el.offsetWidth; this.sh = el.offsetHeight; this.lato = -1;
    }
    if (!this.foc && (h.X < -12 || h.Y < -12 || h.X > this.W + 12 || h.Y > this.Ht + 12)) { if (this.sr) { this.sr = null; el.style.visibility = 'hidden'; } return; } if (!this.sr) el.style.visibility = '';   // il simbolo è uscito dallo schermo
    const { sw: w, sh: a, sic: S } = this, x = h.X, y = h.Y, l0 = Math.max(S[0], this.P.ap ? this.lib + 8 : S[0]), R = 32, c = [x - R, y - R, x + R, y + 48], co = (r, q) => Math.max(0, Math.min(r[2], q[2]) - Math.max(r[0], q[0])) * Math.max(0, Math.min(r[3], q[3]) - Math.max(r[1], q[1]));
    let best = null, bc = 1e9; for (let n = -1; n < 4; n++) { const i = n < 0 ? this.lato : n; if (i < 0) continue; const X = clamp(i === 0 ? x + R + 10 : i === 1 ? x - R - 10 - w : x - w / 2, l0, Math.max(l0, S[2] - w)), Y = clamp(i < 2 ? y - a * 0.42 : i === 2 ? y + 54 : y - R - 8 - a, S[1], Math.max(S[1], S[3] - a)), r = [X, Y, X + w, Y + a]; let q = co(r, c) * 6; for (const o of this.ost) q += co(r, o) * (o === this.rc ? 5 : 1); if (q < bc - 1) { bc = q; best = r; this.lt = i; } if (bc <= 0) break; }
    this.lato = this.lt; this.sr = best; this.sc = bc; el.style.transform = `translate(${Math.round(best[0])}px,${Math.round(best[1])}px)`;
  }

  // ---------------- azioni
  sotto() { return this.hov || (this.m === 2 ? this.sel : null); }
  qui() { const o = this.M3.vai(this, this.W, this.Ht).daSchermo(this.cx, this.cy, [0, 0, -1]); return o; }
  // il punto sotto il cursore, se ci si può mettere un segnaposto: dentro il mondo, e col mouse sulla mappa
  puntoQui() { if (this.m === 0 && this.su) { this.avviso('Scegli un posto sulla mappa'); return null; } const o = this.qui(); return this.dentro(o[0], o[1]) ? o : null; }
  dentro(x, z) { const M = this.M3.M, b = 40, si = x > M.x0 + b && z > M.z0 + b && x < M.x0 + M.WW - b && z < M.z0 + M.HH - b; if (!si) this.avviso('Lì la mappa finisce'); return si; }
  portami() {
    const H = this.H; if (H.gara()) { H.flash('Prima finisci la gara'); return; } let q = this.sotto(); if (q && q.dest) { this.togli(); return; }
    if (!q) { const o = this.puntoQui(); if (!o) return; q = this.pin = this.punto(o[0], o[1]); this.rifai(); this.sel = this.m ? this.sel : q; }
    if (H.navTo(q.x, q.z, (q.k === 'porto' ? 'Barche · ' : '') + q.n) && q === this.pin) this.pin = this.sel = null; this.aggiorna();
  }
  togli() { if (this.H.gara() || !this.H.NAV().dest) return; this.H.navClear(); this.aggiorna(); }
  aggiorna() { this.rifai(); const q = this.hov; if (q && !this.L.includes(q)) { if (this.sel === q) this.sel = null; if (this.ten) this.ten = this.L.find((o) => o.k === 'dest') || null; this.hov = this.ten; } if (this.m === 2 && !this.sel) { const d = this.L.find((o) => o.k === 'dest'); if (d) this.sel = d; } this.sig = ''; this.sch = null; this.dV = this.dS = this.dP = this.rip = true; }
  segna(x, z) { const q = this.sotto(); if (q === this.pin && q) this.pin = this.sel = this.hov = null; else if (q && x === undefined) return; else { if (x === undefined) { const o = this.puntoQui(); if (!o) return; [x, z] = o; } else if (!this.dentro(x, z)) return; this.pin = this.punto(x, z); if (this.m !== 1) this.sel = this.pin; } this.aggiorna(); }
  inclina() { this.H.inclina(); this.sig = ''; this.dV = true; }
  me() { const [x, z] = this.H.pos(); this.foc = null; if (this.P.q >= 0) this.lascia(); this.vai(x, z, this.s < 0.4 ? 0.7 : 0); this.drit = true; this.gr = 0; }
  tele() { if (!this.H.dev()) return; const q = this.sotto(), o = q ? [q.x, q.z] : this.puntoQui(); if (o) this.H.tele(o[0], o[1]); }
  indietro() { if (this.P.ap) this.chiudiMenu(true); else if (this.sel) { this.sel = null; this.dP = this.dS = true; } else this.H.chiudi(); }
  fa(a) { if (a === 'cat') this.passoMenu('giu'); else if (a === 'vai') this.portami(); else if (a === 'segna') this.segna(); else if (a === 'tele') this.tele(); else if (a === 'vista') this.inclina(); else if (a === 'me') this.me(); else if (a === 'piu') this.zoom(1.6, ...this.centro()); else if (a === 'meno') this.zoom(1 / 1.6, ...this.centro()); else if (a === 'nord') { this.drit = true; this.gr = 0; } else if (a === 'girS' || a === 'girD') { if (giro(this.s)) this.gr += a === 'girS' ? 0.4 : -0.4; } else if (a === 'togli') this.togli(); else if (a === 'chiudi') this.indietro(); else if (a === 'esci') this.H.chiudi(); }

  // ---------------- comandi in basso a destra (computer e controller) o pulsanti (dito); si riscrivono solo se cambiano
  modo(m) { this.m = m; this.sig = ''; this.sel = m === 2 ? this.hov : null; if (m !== 2) { this.cx = clamp(this.cx, 40, this.W - 40); this.cy = clamp(this.cy, 40, this.Ht - 40); } this.dP = this.dS = true; this.posa(); this.menu(); }
  tasti() {
    const H = this.H, h = this.hov, alto = H.alto(), D = H.NAV().dest, g = H.gara(), su = h ? (h.dest ? 2 : h === this.pin ? 3 : 1) : 0, niente = !h && this.m === 0 && this.su, k = [niente, this.m, alto, !!D, g, su, H.dev(), this.P.ap, giro(this.s) > 0, this.m === 1 && H.JOY.simboli + H.OPT.padS].join('|'); if (k === this.sig) return; this.sig = k; const pad = this.m === 1, t = (a, s) => (pad ? H.JOY.corta(a, 'mappa') : `<i class="tasto">${s}</i>`), r = (a, n, s, off, cl = '') => `<button data-a="${a}" class="${cl}"${off ? ' disabled' : ''}><span>${n}</span>${s}</button>`;
    this.$.com.innerHTML = this.m === 2 ? '' : [r('cat', 'Categorie', pad ? H.JOY.disegno('su') + H.JOY.disegno('giu') : '<i class="tasto">↑</i><i class="tasto">↓</i>'), r('piu', 'Zoom', pad ? t('zoomMeno') + t('zoomPiu') : '<i class="tasto" data-a="meno">−</i><i class="tasto" data-a="piu">+</i>', 0, 'zoom'), pad ? r('gira', giro(this.s) ? 'Ruota e inclina' : 'Inclina', t('guarda')) : r('gira', 'Ruota', '<i class="tasto" data-a="girS">Q</i><i class="tasto" data-a="girD">E</i>', !giro(this.s), 'zoom'), r('me', 'Torna su di te', t('centra', 'C')), r('vista', alto ? 'Inclinata' : 'Dall\'alto', t('vista3d', 'V')),
      r('segna', su === 3 ? 'Togli segnaposto' : 'Segnaposto', t('segna', 'Clic'), niente || (su && su !== 3), pad ? '' : 'solo'), H.dev() ? r('tele', 'Teletrasporto', t('teletrasporto', 'T'), niente, 'dev') : '', D && su !== 2 && !pad ? r('togli', 'Togli percorso', t('', 'Canc'), g) : '', r('vai', su === 2 ? 'Togli percorso' : 'Portami qui', t('conferma', 'X'), g || niente), r('chiudi', this.P.ap ? 'Chiudi il menu' : 'Chiudi', t('indietro', 'Esc'))].join('');
    this.$.tasti.innerHTML = this.m === 2 ? [['esci', 'chiudi', 'Chiudi'], ['vista', alto ? 'inclinata' : 'dallAlto', alto ? 'Inclinata' : 'Dall\'alto'], ['me', 'mira', 'Torna su di te'], ['piu', 'piu', 'Ingrandisci'], ['meno', 'meno', 'Rimpicciolisci'], ...(D && !g ? [['togli', 'viaPercorso', 'Togli percorso']] : [])].map(([a, i, n]) => `<button data-a="${a}" title="${n}" aria-label="${n}">${icona(i)}</button>`).join('') : ''; this.posti(); this.dS = true;
  }

  // ---------------- menu a sinistra
  tipi() { const c = this.C[this.P.c]; return c ? c.tipi : []; }
  solo() { return this.tipi().length === 1; }   // un tipo solo: si passa subito ai posti
  apriMenu(i, hov) { const P = this.P; if (!P.ap || P.c !== i) { P.t = -1; P.q = -1; P.liv = 1; } P.ap = true; P.hov = !!hov; P.c = i; if (this.solo()) P.t = 0; this.menu(); this.accendi(); }
  chiudiMenu(spegni) { const P = this.P; if (!P.ap) return; P.ap = P.hov = P.fermo = false; P.liv = 0; if (spegni) this.fis = null; if (this.m !== 2 || spegni) this.foc = null; this.dP = true; this.menu(); this.accendi(); }
  // una freccia della tastiera o la croce del controller
  passoMenu(d) {
    const P = this.P; if (!this.C.length) return; if (P.ap && P.hov) P.hov = false; if (!P.ap) { this.sel = null; const f = this.fis; if (d === 'sx') return; this.apriMenu(f ? f.c : P.c); if (f && f.t >= 0 && d === 'dx') { P.t = f.t; P.liv = 2; this.menu(); this.accendi(); } return; }
    const T = this.tipi(), n = P.liv === 1 ? this.C.length : P.liv === 2 ? T.length : T[P.t].L.length;
    if (d === 'su' || d === 'giu') { const s = d === 'su' ? -1 : 1; if (P.liv === 1) { this.apriMenu((P.c + s + n) % n); return; } if (P.liv === 2) P.t = (P.t + s + n) % n; else this.indica(P.q < 0 ? 0 : (P.q + s + n) % n); }
    else if (d === 'dx') { if (P.liv === 1 && !this.solo()) { P.liv = 2; P.t = Math.max(0, P.t); } else if (P.liv < 3) { P.liv = 3; P.t = Math.max(0, P.t); this.menu(); this.accendi(); this.indica(0); return; } }
    else if (P.liv === 3) { P.liv = this.solo() ? 1 : 2; P.q = -1; this.foc = null; this.dP = this.dS = true; } else if (P.liv === 2) { P.liv = 1; P.t = -1; } else { this.chiudiMenu(true); return; }
    this.menu(); this.accendi();
  }
  vicino(q) { const b = this.m === 2 || this.Ht < 480 ? 0.9 : 1.1; this.vai(q.x, q.z, this.s < 0.62 ? b : this.s > 3 ? 2 : (this.va && this.va.s) || 0); }
  // il posto indicato nell'elenco: la mappa ci scivola sopra, col cursore e la scheda
  indica(i) { const P = this.P, T = this.tipi()[P.t], q = T && T.L[i]; if (!q) return; P.q = i; P.liv = 3; this.foc = this.ultQ = q; this.sel = null; this.vicino(q); this.dP = true; this.punta(); this.dS = true; this.menu(); this.accendi(); }
  menu(tutto) {
    const P = this.P, $ = this.$, C = this.C, c = C[P.c], kc = C.map((q) => q.id).join(); if (kc !== this.kCat || tutto) { this.kCat = kc; this.kPan = ''; $.cat.innerHTML = C.map((q, i) => `<button data-c="${i}" title="${q.t}" aria-label="${q.t}">${icona(q.ico)}</button>`).join(''); }
    const posti = P.ap && c && (P.liv === 3 || this.solo()), k = P.ap && c ? P.c + '/' + (posti ? P.t : '') + '/' + this.m : ''; this.posM = posti;
    if (k !== this.kPan) {
      this.kPan = k; $.pan.classList.toggle('hide', !k); if (k) {
        const T = c.tipi[P.t], L = posti ? T.L : c.tipi, zn = (q) => this.zona(q.x, q.z) || q.n, uguali = new Map(); if (posti) for (const q of L) uguali.set(q.n, (uguali.get(q.n) || 0) + 1);
        const soli = posti && L.every((q) => q.n === q.t), nome = (q) => (q.n === q.t || uguali.get(q.n) > 2) && q.k !== 'auto' ? (soli ? '' : q.n + ' · ') + zn(q) : q.n;   // senza nome proprio: il tipo e la zona, come nella scheda; la zona e basta se nell'elenco non ce l'ha nessuno
        $.pan.querySelector('b').textContent = posti && !this.solo() ? T.t : c.t; $.pan.querySelector('em').textContent = L.length && posti ? L.length : c.L.length; $.pan.classList.toggle('posti', posti && !this.solo());
        $.voci.innerHTML = posti ? L.map((q, i) => `<button data-i="${i}"><span>${testo(q.k === 'vendesi' ? `${zn(q)}<small>${euro(q.d.p)}</small>` : nome(q)).replace('&lt;small&gt;', '<small>').replace('&lt;/small&gt;', '</small>')}</span><em>${fmtDist(q.d2)}</em></button>`).join('') : L.map((q, i) => `<button data-i="${i}">${icona(q.ico)}<span>${q.t}</span><em>${q.L.length}</em>${icona('avanti')}</button>`).join(''); $.voci.scrollTop = 0;
      }
    }
    this.luci(); this.pillola(); this.affianca(); this.posti(); this.sig = '';
  }
  // il pannello si apre all'altezza della sua icona, dentro lo schermo: il mouse ci entra andando dritto
  affianca() { const { pan, cat, menu } = this.$, b = this.P.ap && cat.children[this.P.c], y = b ? Math.max(0, Math.min(b.getBoundingClientRect().top - menu.getBoundingClientRect().top, menu.clientHeight - pan.offsetHeight)) : 0; if (y !== this.panY) { this.panY = y; pan.style.marginTop = y + 'px'; } }
  luci() {   // la voce scelta: gialla quella su cui si è, velata quella da cui si passa
    const P = this.P, f = this.fis; [...this.$.cat.children].forEach((b, i) => { b.className = P.ap && P.c === i ? (P.liv === 1 && !P.hov ? 'on' : 'qui') : !P.ap && f && f.c === i ? 'qui' : ''; });
    if (!P.ap) return; const n = this.posM ? P.q : P.t; [...this.$.voci.children].forEach((b, i) => { const on = i === n && (P.liv > 1 || P.hov); if (b.classList.contains('on') !== on) b.classList.toggle('on', on); if (on && !P.hov) { const v = this.$.voci, y = b.offsetTop - v.offsetTop; if (y < v.scrollTop + 4) v.scrollTop = y - 40; else if (y + b.offsetHeight > v.scrollTop + v.clientHeight - 4) v.scrollTop = y + b.offsetHeight - v.clientHeight + 40; } });
  }
  pillola() { const f = this.fis, c = f && this.C[f.c], p = this.$.pill, si = !!c && !this.P.ap, L = si && this.m === 2 && this.lista(), n = L ? L.indexOf(this.sel) + 1 : 0, t = si ? (f.t >= 0 ? c.tipi[f.t].t : c.t) : '', k = t + '|' + (L ? n + '/' + L.length : ''); if (k !== this.kPl) { this.kPl = k; p.classList.toggle('hide', !si); for (const b of [this.$.prec, this.$.succ]) b.classList.toggle('hide', !L || L.length < 2); if (si) p.innerHTML = `<span>${t}${n ? `<em>${n}/${L.length}</em>` : ''}</span>${icona('chiudi')}`; this.posti(); } }
  // l'elenco da cui si è scelto, a menu chiuso: le due frecce accanto alla pillola lo scorrono, un posto dopo l'altro, con la mappa in vista
  lista() { const f = this.fis, c = f && this.C[f.c]; return !c ? null : f.t >= 0 ? c.tipi[f.t].L : c.tipi.length === 1 ? c.tipi[0].L : null; }
  sfoglia(d) { const L = this.lista(); if (!L) return; let i = L.indexOf(this.sel || this.ultQ); i = i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length; const q = L[i]; this.foc = null; this.sel = this.ultQ = q; this.vicino(q); this.dP = this.dS = true; this.punta(); this.pillola(); }

  // ---------------- controller (js/padgioco.js): la levetta muove la mappa sotto il cursore fermo
  joypad(J, dt) {
    // velocità in pixel al secondo, con un po' di peso in partenza e in arresto; a fondo corsa tenuta accelera, per attraversare la mappa. Passando su un simbolo rallenta solo chi va piano: sta mirando
    const r = J.r, q = J.q, l = Math.hypot(J.lx, J.ly), si = l > 0.05; this.corsa = l > 0.92 ? Math.min(1, this.corsa + dt / 1.4) : 0; const k = si ? 1050 * l ** 0.7 * (1 + 0.8 * this.corsa ** 2) * (this.hov && l < 0.75 ? 0.6 : 1) : 0, f = 1 - Math.exp(-dt * (si ? 13 : 30)); this.vx += (J.lx * k - this.vx) * f; this.vy += (J.ly * k - this.vy) * f;
    if (si) { if (this.foc) this.lascia(); this.va = this.ine = null; this.cal = 0.14; }
    if (this.va) this.vx = this.vy = 0; else if (Math.hypot(this.vx, this.vy) > 6) { this.M3.sposta(this, this.W, this.Ht, -this.vx * dt, -this.vy * dt); this.dV = this.dP = true; } else this.vx = this.vy = 0;
    if (!si && this.cal > 0 && (this.cal -= dt) <= 0 && this.hov && !this.foc && !this.va) this.vai(this.hov.x, this.hov.z);   // lasciata la levetta sopra un simbolo, ci si centra
    // l'altra gira e inclina, nel verso in cui va lo sguardo quando si gioca: in su verso l'orizzonte, in giù dall'alto. Chi spinge soprattutto da una parte non muove anche l'altra
    { const X = J.vx, Y = J.vy, puro = (a, b) => { const v = Math.max(0, Math.abs(a) - 0.35 * Math.abs(b)); return v > 0.05 ? Math.sign(a) * v ** 1.6 : 0; }, f = 1 - Math.exp(-dt * 14); this.vr += (-puro(X, Y) * 2.1 - this.vr) * f; this.vp += (puro(Y, X) * (this.H.OPT.padY ? 1 : -1) * 1.05 - this.vp) * f;
      if (Math.abs(this.vr) > 0.01) this.gira(this.vr * dt); else this.vr = 0; if (Math.abs(this.vp) > 0.01) this.pende(this.vp * dt); else { this.vp = 0; this.posata(); } }
    const z = J.forza('zoomPiu') - J.forza('zoomMeno'); if (Math.abs(z) > 0.08) { this.va = null; this.zm = null; this.M3.zoom(this, this.W, this.Ht, clamp(this.s * Math.exp(z * dt * 1.9), this.smin, SMAX) / this.s, this.cx, this.cy); this.dV = true; }
    let d = ''; for (const k of ['su', 'giu', 'sx', 'dx']) if (r[k]) { d = k; if (!q[k]) { this.fr = k; this.frT = 0.36; this.passoMenu(k); } } if (!d && this.fr) this.fr = ''; else if (d && this.fr && !r[this.fr]) this.fr = '';
    for (const [a, f] of [['conferma', 'portami'], ['segna', 'segna'], ['vista3d', 'inclina'], ['centra', 'me'], ['teletrasporto', 'tele'], ['indietro', 'indietro']]) if (J.premuto(a)) { this[f](); if (!this.open) return; } if (J.premuto('chiudi')) this.H.chiudi();
  }
  // ---------------- tastiera
  tasto(e) {
    const c = e.code, f = { ArrowUp: 'su', ArrowDown: 'giu', ArrowLeft: 'sx', ArrowRight: 'dx' }[c]; if (!e.metaKey && !e.ctrlKey) e.preventDefault(); else return; if (this.m === 2) this.modo(0); this.K[c] = true;
    if (f) { this.fr = f; this.frT = 0.36; this.passoMenu(f); } else if (c === 'Escape') this.indietro(); else if (c === 'KeyM') this.H.chiudi(); else if (c === 'KeyX' || c === 'Enter' || c === 'NumpadEnter') { if (c !== 'KeyX' && this.P.ap && this.P.liv && this.P.liv < 3) this.passoMenu('dx'); else this.portami(); }
    else if (c === 'KeyV') this.inclina(); else if (c === 'KeyC') this.me(); else if (c === 'KeyT') this.tele(); else if (c === 'Delete' || c === 'Backspace') this.togli();
    else if (e.key === '+' || c === 'Equal' || c === 'NumpadAdd' || c === 'BracketRight') this.zoom(1.5); else if (e.key === '-' || c === 'Minus' || c === 'NumpadSubtract' || c === 'Slash') this.zoom(1 / 1.5);
  }
  // ---------------- mouse e dito
  ascolta() {
    const el = this.el, $ = this.$, cv = $.c, T = this.ptrs, di = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, tipoP = (e) => { const m = e.pointerType === 'touch' ? 2 : 0; if (this.H.CMD().pad) { if (e.type === 'pointermove' && Math.abs(e.movementX) + Math.abs(e.movementY) < 4) return 1; this.H.padVia(m); } if (this.m !== m) this.modo(m); return m; };   // chi prende in mano il mouse, o tocca, lascia il controller
    addEventListener('keyup', (e) => { this.K[e.code] = false; if (/^Arrow/.test(e.code)) this.fr = ''; }); addEventListener('blur', () => { this.K = {}; this.fr = ''; }); document.addEventListener('visibilitychange', () => { if (this.open) this.dV = true; }); addEventListener('resize', () => { if (this.open) { this.misura(); this.menu(); this.posa(); this.sig = ''; this.sch = null; } });
    let due = null, mosso = 0, ult = [0, 0, 0], carta = false; const prendi = (id) => { try { cv.setPointerCapture(id); } catch (x) { /* dito già alzato */ } };
    const giu = (e) => {
      this.gua = null;
      const su = e.currentTarget !== cv; if (e.button === 2 && !su && e.pointerType === 'mouse' && !tipoP(e)) { const p = di(e); this.ine = null; this.gir = p; this.git = [0, 0]; if (!this.foc) this.muovi(...p); prendi(e.pointerId); return; }   // tasto destro: si gira e si inclina trascinando
      if (e.button > 0 || (su && e.pointerType !== 'touch')) return; const m = tipoP(e), p = di(e); T.set(e.pointerId, p); if (!su) prendi(e.pointerId); if (T.size === 1) carta = su;   // un dito sulla scheda: il tocco resta al pulsante, il trascinamento e il pizzico sono della mappa
      this.va = this.ine = this.zm = null; if (T.size === 1) { mosso = 0; ult = [0, 0, e.timeStamp]; } if (m === 0) this.muovi(...p);
      if (T.size === 2) { const [a, b] = [...T.values()]; due = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: a.slice(), b: b.slice(), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, g: Math.atan2(b[1] - a[1], b[0] - a[0]), acc: 0, modo: '' }; mosso = 99; for (const id of T.keys()) prendi(id); }
    }, sposta = (e) => {
      const p = di(e), o = T.get(e.pointerId); if (this.gir) { const x = p[0] - this.gir[0], y = p[1] - this.gir[1], t = this.git; t[0] += Math.abs(x); t[1] += Math.abs(y); if (x && t[0] > t[1] * 0.35) this.gira(-x * 0.007); if (y && t[1] > t[0] * 0.35) this.pende(-y / 260); this.gir = p; return; } if (!o) { if (e.pointerType !== 'touch' && (e.movementX || e.movementY)) { tipoP(e); if (this.m === 0) this.muovi(...p); } return; } T.set(e.pointerId, p); const dx = p[0] - o[0], dy = p[1] - o[1];
      if (T.size === 2 && due) {
        const [a, b] = [...T.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, ya = a[1] - due.a[1], yb = b[1] - due.b[1], g = Math.atan2(b[1] - a[1], b[0] - a[0]), dg = mezzo(g - due.g); due.g = g; if (!due.gira) { due.acc += dg; if (Math.abs(due.acc) > 0.15 && giro(this.s)) due.gira = true; }
        if (!due.modo) { if (ya * yb > 0 && Math.min(Math.abs(ya), Math.abs(yb)) > 22 && Math.abs(d - due.d) < 16 && Math.abs(x - due.x) < 24) { due.modo = 'inclina'; due.y = y; } else if (due.gira || Math.abs(d - due.d) > 16 || Math.abs(x - due.x) > 24) { due.modo = 'zoom'; due.d = d; due.x = x; due.y = y; } else return; }
        if (due.modo === 'inclina') { this.pende((due.y - y) / 170); due.y = y; return; }
        this.M3.zoom(this, this.W, this.Ht, clamp(this.s * d / due.d, this.smin, SMAX) / this.s, x, y); this.sposta(x - due.x, y - due.y); this.piz = [x, y]; if (due.gira) this.gira(dg, x, y); due.d = d; due.x = x; due.y = y; return;
      }
      if (T.size > 1) return; mosso += Math.abs(dx) + Math.abs(dy); if (mosso < (this.m === 2 ? 9 : 4)) { this.scarto = [(this.scarto ? this.scarto[0] : 0) + dx, (this.scarto ? this.scarto[1] : 0) + dy]; return; }
      if (carta) { carta = false; prendi(e.pointerId); } const s = this.scarto || [0, 0]; this.scarto = null; if (this.m === 2 && this.P.ap && this.W < 1000) this.chiudiMenu(); this.M3.trascina(this, this.W, this.Ht, o[0] - s[0], o[1] - s[1], p[0], p[1]); this.dV = true; if (this.m === 0) { this.cx = p[0]; this.cy = p[1]; this.foc = null; }
      const dt = Math.max(1, e.timeStamp - ult[2]) / 1000, k = Math.min(1, dt / 0.05); ult = [ult[0] + (dx / dt - ult[0]) * k, ult[1] + (dy / dt - ult[1]) * k, e.timeStamp];
    };
    const via = (e) => {
      if (this.gir) { this.gir = null; this.posata(); return; } this.piz = null; this.posata();
      if (!T.has(e.pointerId)) return; T.delete(e.pointerId); this.scarto = null; if (T.size) { due = null; ult = [0, 0, e.timeStamp]; return; } due = null; if (e.type === 'pointercancel') return;
      const p = di(e); if (mosso < (this.m === 2 ? 9 : 4)) { if (!carta) this.tocco(...p); return; } if (mosso !== 99 && e.timeStamp - ult[2] < 70 && Math.hypot(ult[0], ult[1]) > 120) { const k = Math.min(1, 2600 / Math.hypot(ult[0], ult[1])); this.ine = { vx: ult[0] * k, vy: ult[1] * k }; }
    };
    for (const b of [cv, $.sch]) { b.addEventListener('pointerdown', giu); b.addEventListener('pointermove', sposta); } el.addEventListener('pointerup', via); el.addEventListener('pointercancel', via); cv.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { if (e.target.closest('#mapVoci')) return; e.preventDefault(); tipoP(e); const p = di(e); this.foc = null; this.zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? 0.009 : 0.0022)), ...p); }, { passive: false });
    // il mouse sopra un pannello non sta sulla mappa
    cv.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { this.su = false; this.ten = null; this.dP = true; if (this.m === 0 && !this.foc) [this.cx, this.cy] = di(e); } }); cv.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { this.su = true; this.dP = true; } });
    $.com.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch' || this.m !== 0) return; this.ten = this.guardato(); this.dP = this.dS = true; });
    for (const b of [$.com, $.tasti, $.sch, $.nord]) b.addEventListener('click', (e) => { const t = e.target.closest('[data-a]'); if (t && !t.disabled) this.fa(t.dataset.a); });
    // menu: passandoci sopra si apre, un clic fissa; col dito un tocco
    const N = (e, k) => { const b = e.target.closest(`[data-${k}]`); return b ? +b.dataset[k] : -1; }, ferma = (e) => !(e.movementX || e.movementY); let tAp = 0, tCh = 0, tPo = 0, rot = -1e9, ultP = [0, 0];
    // andando verso il pannello si passa sopra altre icone: lì, prima di cambiare categoria, si aspetta di più
    $.cat.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || ferma(e)) return; if (tipoP(e)) return; const i = N(e, 'c'), P = this.P; clearTimeout(tCh); if (i < 0) return; clearTimeout(tAp); if (P.ap && P.c === i) return; tAp = setTimeout(() => { if (this.open && !(P.ap && P.c === i)) this.apriMenu(i, true); }, P.ap ? (e.movementX > Math.abs(e.movementY) * 0.6 ? 340 : 80) : 40); });
    $.cat.addEventListener('click', (e) => { const i = N(e, 'c'), P = this.P; if (i < 0) return; clearTimeout(tAp); const era = this.fis && this.fis.c === i && this.fis.t < 0; if (P.ap && P.c === i && (era || this.m === 2)) { this.chiudiMenu(true); return; } if (this.m === 2) this.sel = null; if (P.ap && P.c === i) { P.liv = 1; P.t = this.solo() ? 0 : -1; P.q = -1; this.foc = null; } this.fis = { c: i, t: -1 }; this.apriMenu(i, this.m === 0); P.fermo = this.m === 0; });
    const sopra = (i) => { const P = this.P; if (i < 0 || !P.ap) return; P.hov = true; if (this.posM) { if (i !== P.q) this.indica(i); } else if (P.t !== i) { P.t = i; P.liv = 2; this.luci(); this.accendi(); } };   // la voce sotto il mouse
    $.pan.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ultP = [e.clientX, e.clientY]; if (ferma(e)) return; clearTimeout(tCh); clearTimeout(tAp); const i = N(e, 'i'); clearTimeout(tPo); if (this.posM) tPo = setTimeout(() => { if (this.open) sopra(i); }, 90); else sopra(i); });
    // la rotella fa scorrere l'elenco sotto il mouse fermo: la voce che ci arriva è quella scelta, e la mappa la segue anche mentre si scorre
    $.voci.addEventListener('wheel', (e) => { rot = e.timeStamp; ultP = [e.clientX, e.clientY]; clearTimeout(tCh); }, { passive: true });
    $.voci.addEventListener('scroll', (e) => { if (e.timeStamp - rot > 700 || this.tRo) return; this.tRo = setTimeout(() => { this.tRo = 0; const b = this.open && this.m === 0 && document.elementFromPoint(...ultP), v = b && b.closest('#mapVoci [data-i]'); if (v) sopra(+v.dataset.i); }, 90); }, { passive: true });
    $.voci.addEventListener('click', (e) => { const i = N(e, 'i'), P = this.P; if (i < 0) return; clearTimeout(tPo); P.fermo = this.m === 0; if (this.posM) { this.fis = { c: P.c, t: P.t }; this.indica(i); if (this.m === 2) { const q = this.foc; this.foc = null; this.sel = q; this.dP = true; if (this.W < 1000) this.chiudiMenu(); } return; } P.t = i; P.liv = 3; P.q = -1; this.fis = { c: P.c, t: i }; this.menu(); this.accendi(); });
    $.pan.querySelector('header').addEventListener('click', () => { const P = this.P; if (this.posM && !this.solo()) { P.liv = 2; P.q = -1; this.foc = null; this.fis = { c: P.c, t: -1 }; this.dP = this.dS = true; this.menu(); this.accendi(); } else this.chiudiMenu(true); });
    $.pill.addEventListener('click', (e) => { if (e.target.closest('.ico') || e.offsetX > $.pill.offsetWidth - 40) { this.fis = null; this.accendi(); this.pillola(); this.luci(); this.sel = this.m === 2 ? null : this.sel; this.dP = true; return; } const f = this.fis; if (!f) return; this.apriMenu(f.c, this.m === 0); this.P.fermo = this.m === 0; const L = this.lista(); if (!L) return; const P = this.P; P.t = Math.max(0, f.t); P.liv = 3; P.q = L.indexOf(this.sel || this.ultQ); this.menu(); this.accendi(); if (P.q >= 0) this.vicino(L[P.q]); const v = $.voci, b = v.children[P.q]; if (b) v.scrollTop = b.offsetTop - v.offsetTop - (v.clientHeight - b.offsetHeight) / 2; });   // si riapre dov'era, sulla voce scelta
    $.prec.addEventListener('click', () => this.sfoglia(-1)); $.succ.addEventListener('click', () => this.sfoglia(1));
    // uscendo si richiude, a meno che un clic non l'abbia fissato; con più calma se il mouse sta andando verso il pannello
    $.menu.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch' || !this.P.ap || !this.P.hov) return; clearTimeout(tAp); clearTimeout(tPo); if (this.P.fermo) return; const r = $.pan.getBoundingClientRect(); tCh = setTimeout(() => { if (this.P.hov && !this.P.fermo) this.chiudiMenu(); }, e.clientX < r.right && r.width ? 650 : 300); });
  }
  // clic o tocco: il simbolo più vicino fissa la scheda, un punto vuoto mette il segnaposto; se c'era una scheda aperta col dito, prima si chiude quella
  tocco(x, y) {
    const r = this.sr; if (r && this.sel && x > r[0] && x < r[2] && y > r[1] && y < r[3]) return;   // sulla scheda: solo i suoi pulsanti
    this.va = null; let b = null, bd = this.m === 2 ? 28 : 20; for (const q of this.visti) { const d = Math.hypot(q.X - x, q.Y - y); if (d < bd) { bd = d; b = q; } } this.foc = null; const era = this.sel; if (this.m === 2 && this.P.ap && this.W < 1000) { this.chiudiMenu(); if (!b) return; }
    if (b) { if (b === this.pin && b === era && this.m === 0) { this.hov = b; this.segna(); return; } this.sel = b; this.punta(); this.dS = true; if (this.m === 2) { this.scheda(); if (this.sc > 0 || x < 60 || y < 40 || x > this.W - 110 || y > this.Ht - 60) this.vai(b.x, b.z); } }
    else if (era && this.m === 2 && era !== this.pin) { this.sel = null; this.dP = true; } else { const o = this.M3.vai(this, this.W, this.Ht).daSchermo(x, y, [0, 0, -1]); this.hov = null; this.segna(o[0], o[1]); }
  }
}
