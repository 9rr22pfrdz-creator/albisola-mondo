// Menu di pausa (gt58): a tutto schermo col gioco fermo dietro, sezioni a scheda in alto, voci a sinistra, dettaglio a destra.
// Qui c'è solo l'interfaccia: cosa mostrare e cosa fare arriva da main.js con l'oggetto X (niente stato del gioco qua dentro).
// Una pagina è { t, voci(), campo?, fondo?, vuoto? }; una voce è una di queste cose:
//   { t, act }           fa qualcosa            { t, pag }  apre un'altra pagina
//   { t, conf, act }     chiede conferma prima  { t, opt: { l: [[valore, testo]…], get, set } }  ◄ valore ►
//   { t, bar: { a, b, p, get, set, f } }  barra { t, az: [{ t, act }] }  le azioni stanno nel dettaglio
//   { tit }              titoletto (non si sceglie)
// e può avere: ico, col (campione di colore), sub, val (testo a destra), d (spiegazione), det(el), off, ko (in rosso).
import { icona, metti } from './icone.js?v=gt72';
import { paginaPad } from './padpagina.js?v=gt72';

const el = (tag, cls = '', txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0').slice(-6);

// ---------------- schema dei comandi: [azione, tastiera, controller, telefono]; | separa le alternative, + i tasti insieme, @nome un'icona.
// Nella colonna del controller non ci sono tasti ma nomi di azioni (=azione, =contesto:azione, spazio per due tasti affiancati): il tasto
// lo dice js/pad.js secondo lo schema scelto, e se lo schema non ha quell'azione la riga non c'è
const COM = [
  ['In auto', 'auto', [
    ['Gas', 'W|↑', '=gas', 'GAS, in basso a destra. Scorri in giù per dosarlo'],
    ['Freno e retromarcia', 'S|↓', '=freno', 'FRENO, accanto al gas'],
    ['Sterzo', 'A D|← →', '=muovi', 'Pollice a sinistra e scorri'],
    ['Freno a mano', 'Spazio', '=mano', '@freno'],
    ['Sgommata da fermo: sterza per girarti', 'W+S', '=gas+freno', 'GAS e FRENO insieme, anche con un pollice a cavallo'],
    ['NOS o spunto, se montato', 'N|Maiusc', '=nos', '@nos tieni premuto'],
    ['Marce, col cambio manuale', 'Q E', '=marciaGiu marciaSu', '+ e −'],
    ['Scendi, anche in corsa', 'F|Invio', '=sali', '@scendi oltre i 15 km/h ci si butta'],
    ['Clacson o sirena', 'H', '=clacson', '@clacson'],
    ['Fari: accesi, spenti, automatici', 'L', '=fari', 'Dal menu, in Opzioni, Guida'],
    ['Guarda dietro', 'V|B', '=dietro', '@dietro tieni premuto'],
    ['Guarda di lato', 'Z X', '=guarda', 'Trascina in mezzo allo schermo'],
    ['Cambia camera', 'C', '=camera', '@camera'],
    ['Cambia stazione radio', 'Clic sulla radio', '=radioPrec|radioSucc', 'Pulsante della radio'],
    ['Radio accesa o spenta', '', '=radioVia', ''],
    ['Rimetti in strada', 'R', '=strada', '@raddrizza'],
    ['Accetta una gara o un ordine', 'G', '=accetta', 'Il pulsante del riquadro'],
  ]],
  ['In moto e in bici', 'gomme', [
    ['Gas o pedalata', 'W|↑', '=gas', 'GAS o PEDALA'],
    ['Freno e retromarcia', 'S|↓', '=freno', 'FRENO'],
    ['Sterzo e piega', 'A D|← →', '=muovi', 'Pollice a sinistra e scorri'],
    ['Impennata, in corsa', 'Maiusc+W', '=impenna', 'GAS e FRENO insieme'],
    ['Sgommata, da fermo', 'W+S', '=gas+freno', 'GAS e FRENO insieme, anche con un pollice a cavallo'],
    ['NOS, se è montato', 'N', '=nos', '@nos tieni premuto'],
    ['Freno a mano', 'Spazio', '=mano', '@freno'],
    ['Scendi, anche in corsa', 'F|Invio', '=sali', '@scendi oltre i 15 km/h ci si butta'],
    ['Clacson o campanello', 'H', '=clacson', '@clacson'],
    ['Guarda dietro', 'V|B', '=dietro', '@dietro tieni premuto'],
    ['Cambia camera', 'C', '=camera', '@camera'],
  ]],
  ['A piedi', 'scendi', [
    ['Muoviti', 'W A S D|← ↑ ↓ →', '=muovi', 'Pollice a sinistra: a fondo corsa corri'],
    ['Scatto', 'Maiusc', '=scatto', '@scatto'],
    ['Cammina piano', 'Alt', '=muovi appena', 'Sposta poco il pollice'],
    ['Salta', 'Spazio', '=salta', '@salta'],
    ['Gira la visuale', 'Trascina il mouse', '=guarda', 'Trascina in mezzo allo schermo'],
    ['Colpisci, spara, lancia', 'E|Tasto sinistro', '=spara', '@pugno o l\'arma in mano'],
    ['Mira o guardia', 'Z|Tasto destro', '=mira', '@mira tocca o tieni premuto'],
    ['Cambia arma o bersaglio', 'Q|1 … 8|Rotella', '=ruota|armaSucc', 'Pulsante ARMA'],
    ['Pugni e calci', '', '=colpisci', ''],
    ['Rimetti l\'arma in fondina, o riprendila', '', '=fondina', ''],
    ['Mirando, l\'arma di prima', '', '=mira:scambia', ''],
    ['Bersaglio accanto', '', '=mira:bersSx mira:bersDx', ''],
    ['Ricarica', 'R', '=ricarica', 'Da sola, a caricatore vuoto'],
    ['Sali o ruba un veicolo', 'F|Invio', '=sali', '@sali vicino alla portiera'],
    ['Cambia camera', 'C', '=camera', '@camera'],
    ['Entra in un negozio', 'Cammina contro la porta', 'Cammina contro la porta', 'Cammina contro la porta'],
  ]],
  ['In barca', 'porto', [
    ['Avanti', 'W|↑', '=gas', 'AVANTI'],
    ['Indietro', 'S|↓', '=freno', 'INDIETRO'],
    ['Timone', 'A D|← →', '=muovi', 'Pollice a sinistra e scorri'],
    ['Scendi sul molo o a riva, o tuffati', 'F|Invio', '=sali', '@scendi'],
    ['Clacson', 'H', '=clacson', '@clacson'],
    ['Cambia camera', 'C', '=camera', '@camera'],
    ['Torna al largo, se incagliato', 'R', '=strada', '@raddrizza'],
  ]],
  ['In aereo', 'aereo', [
    ['Più manetta: si decolla a tutta, si sale', 'Maiusc', '=gas', 'GAS: resta dov\'è quando lo lasci'],
    ['Meno manetta, e freno a terra', 'Spazio', '=freno', 'FRENO'],
    ['Alza il muso', 'S|↓', '=muovi giù', 'Levetta a sinistra, tirata giù'],
    ['Abbassa il muso', 'W|↑', '=muovi su', 'Levetta spinta in su'],
    ['Inclina e vira', 'A D|← →', '=muovi', 'Levetta di lato'],
    ['Timone', 'Q E', '=timoneSx timoneDx', 'I due pulsanti TIMONE, tenuti premuti'],
    ['Buttati giù, in caduta libera', 'F', '=sali', '@paracadute LANCIO'],
    ['Cadendo: vira, picchiata, frena', 'A D W S', '=caduta:muovi', 'Levetta a sinistra'],
    ['Apri il paracadute: da solo non si apre', 'F|Spazio', '=caduta:apri', '@paracadute APRI'],
    ['Appeso alla vela: gira, scendi, frena', 'A D W S', '=caduta:muovi', 'Levetta a sinistra'],
    ['Scendi, da fermo', 'F|Invio', '=sali', '@scendi'],
    ['Guarda dietro', 'V|B', '=dietro', '@dietro tieni premuto'],
    ['Cambia camera', 'C', '=camera', '@camera'],
    ['Riporta al campo di volo', 'R', '=strada', '@raddrizza quando compare'],
  ]],
  ['In elicottero', 'elicottero', [
    ['Sali', 'Maiusc', '=gas', 'SU'],
    ['Scendi di quota', 'Spazio', '=freno', 'GIÙ'],
    ['Resta alla tua quota', 'Lascia i due tasti', 'Lascia i grilletti', 'Lascia SU e GIÙ'],
    ['Avanti e indietro', 'W S|↑ ↓', '=muovi', 'Levetta a sinistra'],
    ['Gira', 'A D|← →', '=muovi', 'Levetta di lato'],
    ['Spostati di lato', 'Q E', '=timoneSx timoneDx', 'I due pulsanti DI LATO, tenuti premuti'],
    ['Buttati giù, in caduta libera', 'F', '=sali', '@paracadute LANCIO'],
    ['Cadendo: vira, picchiata, frena', 'A D W S', '=caduta:muovi', 'Levetta a sinistra'],
    ['Apri il paracadute: da solo non si apre', 'F|Spazio', '=caduta:apri', '@paracadute APRI'],
    ['Appeso alla vela: gira, scendi, frena', 'A D W S', '=caduta:muovi', 'Levetta a sinistra'],
    ['Scendi, una volta posato', 'F|Invio', '=sali', '@scendi'],
    ['Guarda dietro', 'V|B', '=dietro', '@dietro tieni premuto'],
    ['Cambia camera', 'C', '=camera', '@camera'],
    ['Riporta all\'eliporto', 'R', '=strada', '@raddrizza quando compare'],
  ]],
  ['In caduta', 'paracadute', [   // (gt71) il quinto valore: la riga c'è solo se quella parte del gioco c'è
    ['Vira, picchiata, frena', 'A D W S', '=muovi', 'Levetta a sinistra'],
    ['Apri il paracadute: da solo non si apre', 'F|Spazio', '=apri', '@paracadute APRI'],
    ['Tuta alare, se ce l\'hai: apri e chiudi le ali', 'E', '=ali', '@ali ALI', 'tuta'],
    ['Appeso alla vela: gira, scendi, frena', 'A D W S', '=muovi', 'Levetta a sinistra'],
    ['Freni della vela, uno per lato', '', '=frenoSx frenoDx', ''],
    ['Guarda dietro', 'V|B', '=dietro', '@dietro tieni premuto'],
    ['Cambia camera', 'C', '=camera', '@camera'],
  ]],
  ['Mappa e menu', 'mappa', [
    ['Menu di pausa', 'Esc', '=auto:menu', '@menu'],
    ['Mappa grande', 'M', '=auto:mappa', 'Tocca la minimappa'],
    ['Mappa: cursore', 'Mouse|W A S D', '=muovi', 'Trascina con un dito'],
    ['Mappa: zoom', 'Rotella|+ −', '=zoomMeno zoomPiu', 'Due dita'],
    ['Portami qui, togli percorso', 'X|Invio', '=conferma', 'Tocca un posto, poi Portami qui'],
    ['Segnaposto', 'Clic', '=segna', 'Tocca un punto vuoto'],
    ['Categorie', '← ↑ ↓ →', '=categorie', 'Le icone a sinistra'],
    ['Dall\'alto o inclinata', 'V', '=vista3d', 'Due dita su o giù'],
    ['Torna su di te', 'C', '=centra', '@mira'],
    ['Modalità foto', 'P', '=auto:foto', '@menu tieni premuto', 'foto'],
    ['Accetta una proposta, riprova', 'G', '=auto:accetta', 'Il pulsante giallo'],
    ['Rifiuta una proposta, chiudi l\'esito', '', '=auto:rifiuta', ''],
    ['Ritirati da una gara o da una sfida', '', '=auto:ritirati', 'La crocetta accanto al tempo'],
    ['Cambia sezione del menu', 'Q E|Tab', '=menu:prec menu:succ', 'Tocca il titolo'],
  ]],
];

const CTX = ['auto', 'moto', 'piedi', 'barca', 'aereo', 'elicottero', 'caduta', 'mappa'];   // i contesti di js/pad.js, nello stesso ordine
// le righe dei velivoli dipendono dalle opzioni «Volo»: su e giù scambiati, e nel modo Libero la levetta sposta di lato l'elicottero e i due pulsanti lo girano
const righe = (i, o, pronta) => COM[i][2].filter((r) => !r[4] || !pronta || pronta(r[4])).map((r) => {
  if (i === 4 && o.inverti && /^(Alza|Abbassa) il muso$/.test(r[0])) return [r[0] === 'Alza il muso' ? 'Abbassa il muso' : 'Alza il muso', ...r.slice(1)];
  if (i === 5 && o.libero) { if (r[0] === 'Gira') return ['Spostati di lato', ...r.slice(1)]; if (r[0] === 'Spostati di lato') return ['Gira su te stesso', r[1], r[2], 'I due pulsanti TIMONE, tenuti premuti']; }
  return r;
});

// voci di statRows (js/hud.js) divise per argomento; quelle che non sono qui finiscono in «Altro», così non se ne perde nessuna
const GRUPPI = {
  guida: ['Strada in auto', 'In barca', 'In volo', 'Quota più alta', 'Velocità in volo', 'Lanci col paracadute', 'Caduta libera più lunga', 'Velocità massima', 'Volo più lungo in auto', 'Salto più lungo', 'Salto più alto', 'Impennata più lunga', 'Derapata più lunga', 'Acrobazie pagate', 'Giri in volo', 'Oggetti abbattuti', 'Auto finite in mare', 'Pedoni investiti', 'Volte sceso dall\'auto', 'Veicoli presi'],
  piedi: ['Strada a piedi', 'A nuoto', 'Salti a piedi', 'Pasti e consumazioni', 'Capi di vestiario comprati', 'Notti dormite', 'Pedoni stesi a pugni', 'Colpi sparati', 'Esplosivi lanciati', 'Pedoni abbattuti con le armi', 'Pedoni uccisi', 'Interventi dell\'ambulanza', 'Passanti rapinati', 'Negozi rapinati', 'Ricoveri al pronto soccorso'],
  soldi: ['Soldi', 'Guadagni dalle gare', 'Guadagni da acrobazie', 'Veicoli consegnati al Ricettatore', 'Veicoli comprati dai concessionari', 'Veicoli venduti ai concessionari', 'Case comprate'],
};

export class Pausa {
  constructor(X) {
    this.X = X; this.open = false; this.s = 0; this.pila = []; this.mem = {}; this.fuoco = -1; this.daz = []; this.chiede = null; this.pad = null; this.rip = 0;
    this.mezzo = X.isTouch ? 2 : 0;   // 0 tastiera, 1 controller, 2 telefono: i comandi mostrati sono quelli di chi sta giocando
    this.vediCom = null;
    const $ = (s) => document.querySelector(s);
    this.$ = { menu: $('#menu'), dove: $('#pzDove'), ora: $('#pzOra'), soldi: $('#pzSoldi'), tabs: $('#pzTabs'), tit: $('#pzTit'), campo: $('#pzCampo'), voci: $('#pzVoci'), fondo: $('#pzFondo'), det: $('#pzDet'), tasti: $('#pzTasti'), nota: $('#pzNota') };
    metti($('#mClose'), 'chiudi'); $('#mClose').addEventListener('click', () => { this.suono(1); this.chiudi(); });
    this.$.voci.addEventListener('scroll', () => this.ancora(), { passive: true });
    this.$.menu.addEventListener('pointerdown', (e) => { this.usa(e.pointerType === 'touch' ? 2 : 0); });
  }
  chiudi() { this.X.chiudi(); }
  // si apre sull'ultima sezione vista (o su quella chiesta), sempre dalla sua prima pagina
  apri(id) {
    if (this.pila.length) { this.ricorda(); this.pila = []; }   // la voce scelta l'ultima volta vale per la sua sezione, non per quella che si apre adesso
    this.open = true; this.fatte = this.sezioni(); if (id) this.s = Math.max(0, this.fatte.findIndex((q) => q.id === id)); else if (!this.tieni) this.s = this.mem.partita = 0;
    this.tieni = false; this.s = Math.min(this.s, this.fatte.length - 1); this.$.menu.classList.remove('hide'); this.schede(); this.sezione(this.s, true);
  }
  spento() { this.open = false; this.$.menu.classList.add('hide'); this.chiede = null; if (document.activeElement && this.$.menu.contains(document.activeElement)) document.activeElement.blur(); }
  usa(m) { if (this.mezzo !== m) { this.mezzo = m; if (this.open) { this.tasti(); if (this.fatte[this.s].id === 'comandi') this.disegna(); } } }
  suono(k = 0) { this.X.suono(k); }
  nota(t) { const n = this.$.nota; n.textContent = t; n.classList.add('show'); clearTimeout(this._n); this._n = setTimeout(() => n.classList.remove('show'), 2200); }

  // ---------------- sezioni
  sezioni() {
    const L = [
      { id: 'partita', t: 'Partita', ico: 'gioca', pag: () => this.partita() }, { id: 'mappa', t: 'Mappa', ico: 'mappa', pag: () => this.mappa() }, { id: 'garage', t: 'Garage', ico: 'garage', pag: () => this.garage() }, { id: 'sfide', t: 'Sfide', ico: 'sfide', pag: () => this.sfide() },
      { id: 'statistiche', t: 'Statistiche', ico: 'statistiche', pag: () => this.statistiche() }, { id: 'opzioni', t: 'Opzioni', ico: 'opzioni', pag: () => this.opzioni() }, { id: 'comandi', t: 'Comandi', ico: 'comandi', pag: () => this.comandi() },
    ];
    if (this.X.dev.on()) L.push({ id: 'sviluppatore', t: 'Sviluppatore', ico: 'sviluppatore', pag: () => this.X.dev.pagina(this) });
    return L;
  }
  rifai(id) { this.ricorda(); this.pila = []; this.fatte = this.sezioni(); this.s = Math.max(0, this.fatte.findIndex((q) => q.id === id)); this.schede(); this.sezione(this.s, true); }   // compare o sparisce una sezione
  schede() {
    const T = this.$.tabs; T.textContent = '';
    this.fatte.forEach((q, i) => { const b = el('button', 'pzT' + (q.id === 'sviluppatore' ? ' dev' : '')); b.innerHTML = icona(q.ico); b.append(el('span', '', q.t)); b.addEventListener('click', () => { this.suono(0); this.sezione(i); }); T.appendChild(b); });
  }
  sezione(i, senza) {
    if (this.pila.length) this.ricorda();
    this.s = (i + this.fatte.length) % this.fatte.length; const S = this.fatte[this.s];
    [...this.$.tabs.children].forEach((b, k) => b.classList.toggle('on', k === this.s)); const b = this.$.tabs.children[this.s]; if (b) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    this.pila = [{ p: S.pag(), sel: this.mem[S.id] || 0, st: 0 }]; this.fuoco = -1; this.chiede = null; this.testa(); this.disegna(); this.tasti();
    if (!senza) { const c = this.$.menu.querySelector('#pzCorpo'); c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra'); }
  }
  ricorda() { this.mem[this.fatte[this.s] && this.fatte[this.s].id] = this.pila[0].sel; }
  get cima() { return this.pila[this.pila.length - 1]; }
  apriPag(p) { this.cima.st = this.$.voci.scrollTop; this.pila.push({ p, sel: 0, st: 0 }); this.fuoco = -1; this.chiede = null; this.disegna(); }
  indietro() { if (this.pila.length < 2) return false; this.pila.pop(); this.fuoco = -1; this.chiede = null; this.disegna(); return true; }
  testa() { const s = this.X.stato(); this.$.dove.textContent = [s.zona, s.via].filter(Boolean).join(' · '); this.$.ora.innerHTML = icona('orologio'); this.$.ora.append(s.ora); this.$.soldi.textContent = s.soldi; }

  // ---------------- disegno della pagina
  disegna() {
    const c = this.cima, P = c.p, E = this.$; this.V = P.voci().filter(Boolean); this.F = P.fondo ? P.fondo() : null; this.vuoto = !this.V.length; if (this.F) this.V.push(this.F);
    // titolo con la freccia per tornare indietro: solo nelle pagine interne
    E.tit.textContent = ''; E.tit.classList.toggle('hide', this.pila.length < 2);
    if (this.pila.length > 1) { const b = el('button', 'pzIn'); b.innerHTML = icona('indietro'); b.append(el('span', '', P.t)); b.addEventListener('click', () => { this.suono(1); this.indietro(); }); E.tit.appendChild(b); }
    this.campo(P); this.elenco(); E.voci.scrollTop = c.st || 0; this.segna(c.sel, true); this.ancora();
  }
  campo(P) {
    const E = this.$.campo; if (this._cp === P && P.campo) return; this._cp = P; E.textContent = ''; E.classList.toggle('hide', !P.campo); if (!P.campo) return;
    const i = el('input'); i.type = 'text'; i.placeholder = P.campo.ph; i.value = P.campo.get(); i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('autocapitalize', 'off'); i.enterKeyHint = 'search'; const l = el('label'); l.innerHTML = icona(P.campo.ico || 'segnale'); l.appendChild(i); E.appendChild(l);
    i.addEventListener('input', () => { P.campo.set(i.value); this.cima.sel = 0; this.cima.st = 0; this.V = P.voci().filter(Boolean); this.vuoto = !this.V.length; this.elenco(); this.segna(0, true); this.ancora(); });
    i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { i.blur(); } else if (e.key === 'ArrowDown') { e.preventDefault(); i.blur(); } else if (e.key === 'Enter') { i.blur(); if (this.V.some((v) => !v.tit)) this.scegli(this.cima.sel); } });
    this.inp = i;
  }
  elenco() {
    const E = this.$.voci, FO = this.$.fondo; E.textContent = ''; FO.textContent = ''; FO.classList.toggle('hide', !this.F); this.righe = [];
    this.V.forEach((v, i) => {
      if (v.tit) { const h = el('h4', '', v.tit); E.appendChild(h); this.righe.push(h); return; }
      const r = el('div', 'pzV' + (v.off ? ' off' : '') + (v.ko ? ' ko' : '') + (v.opt || v.bar ? ' val' : '')); r.setAttribute('role', 'button');
      if (v.col !== undefined) { const s = el('i', 'sw'); s.style.background = hex(v.col); r.appendChild(s); } else if (v.ico) r.insertAdjacentHTML('beforeend', icona(v.ico));
      const n = el('span', 'n', v.t); if (v.sub) n.append(el('small', '', v.sub)); r.appendChild(n);
      if (v.opt) {
        const o = el('span', 'o'), a = el('button', 'fr'), t = el('b'), d = el('button', 'fr'); a.innerHTML = icona('indietro'); d.innerHTML = icona('avanti'); a.setAttribute('aria-label', 'Precedente'); d.setAttribute('aria-label', 'Successivo');
        a.addEventListener('click', (e) => { e.stopPropagation(); this.segna(i); this.cambia(v, -1); }); d.addEventListener('click', (e) => { e.stopPropagation(); this.segna(i); this.cambia(v, 1); }); o.append(a, t, d); r.appendChild(o); r._t = t;
      } else if (v.bar) {
        const o = el('span', 'o'), b = el('i', 'ba'), m = el('em'), t = el('b'); b.appendChild(m); o.append(b, t); r.appendChild(o); r._t = t; r._m = m;
        const pos = (e) => { const q = b.getBoundingClientRect(), B = v.bar, u = clamp((e.clientX - q.left) / q.width, 0, 1); B.set(+(B.a + Math.round(u * (B.b - B.a) / B.p) * B.p).toFixed(4)); this.valore(i); };
        b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.segna(i); b.setPointerCapture(e.pointerId); b._g = true; pos(e); }); b.addEventListener('pointermove', (e) => { if (b._g) pos(e); });
        for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => { b._g = false; }); b.addEventListener('click', (e) => e.stopPropagation());
      } else if (v.val !== undefined) r.appendChild(el('b', 'va', v.val)); else if (v.pag) r.insertAdjacentHTML('beforeend', icona('avanti'));
      r.addEventListener('click', () => { this.segna(i); this.scegli(i); });
      (v === this.F ? FO : E).appendChild(r); this.righe.push(r); if (v.opt || v.bar) this.valore(i);
    });
    if (this.vuoto) E.appendChild(el('p', 'vuoto', this.cima.p.vuoto || 'Niente da mostrare'));
  }
  ancora() { const E = this.$.voci; E.classList.toggle('giu', E.scrollTop + E.clientHeight < E.scrollHeight - 6); E.classList.toggle('su', E.scrollTop > 6); }   // l'elenco sfuma dove continua
  valore(i) {
    const v = this.V[i], r = this.righe[i]; if (!r || !r._t) return;
    if (v.opt) { const q = v.opt.l.find((o) => o[0] === v.opt.get()) || v.opt.l[0]; r._t.textContent = q[1]; } else { const B = v.bar, x = B.get(); r._t.textContent = B.f ? B.f(x) : x; r._m.style.width = clamp((x - B.a) / (B.b - B.a), 0, 1) * 100 + '%'; }
  }
  cambia(v, d) {
    const i = this.V.indexOf(v); this.suono(0);
    if (v.opt) { const L = v.opt.l, k = Math.max(0, L.findIndex((o) => o[0] === v.opt.get())); v.opt.set(L[(k + d + L.length) % L.length][0]); } else { const B = v.bar; B.set(+clamp(B.get() + d * B.p, B.a, B.b).toFixed(4)); }
    if (v.rif) this.disegna(); else { this.valore(i); this.dettaglio(); }
  }
  segna(i, zitto) {
    const c = this.cima, ok = (k) => this.V[k] && !this.V[k].tit; if (!ok(i)) { i = this.V.findIndex((v) => !v.tit); }
    const prima = c.sel; c.sel = i; if (this.chiede && prima !== i) this.chiede = null; this.fuoco = -1;
    this.righe.forEach((r, k) => r.classList.toggle('on', k === i)); const r = this.righe[i];
    if (r && this.V[i] !== this.F) { const su = this.V[i - 1] && this.V[i - 1].tit ? this.righe[i - 1] : r; su.scrollIntoView({ block: 'nearest' }); r.scrollIntoView({ block: 'nearest' }); }
    if (!zitto && prima !== i) this.suono(0); if (!zitto && prima === i && this._dv === this.V[i]) return; this.dettaglio();
  }
  muovi(d) { let i = this.cima.sel; const n = this.V.length; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!this.V[i].tit) break; } this.segna(i); }
  scegli(i) {
    const v = this.V[i]; if (!v || v.tit) return; if (v.off) { this.suono(2); if (typeof v.off === 'string') this.nota(v.off); return; }
    if (v.conf && !(v.conf.se && !v.conf.se())) { this.suono(1); this.chiedi(v.conf, v.act); return; }
    if (v.pag) { this.suono(1); this.apriPag(v.pag()); return; }
    if (v.opt) { this.cambia(v, 1); return; } if (v.bar) return;
    if (v.act) { this.suono(1); v.act(this); return; }
    if (this.daz.length) { this.suono(1); this.mira(0); }
  }
  // domanda dentro il menu, al posto del riquadro del browser: parte da «No»
  chiedi(q, act) { this.chiede = { ...q, act }; this.dettaglio(); this.mira(1); }
  mira(k) { this.fuoco = this.daz.length ? (k + this.daz.length) % this.daz.length : -1; this.daz.forEach((b, i) => b.classList.toggle('on', i === this.fuoco)); this.$.menu.classList.toggle('indet', this.fuoco >= 0); if (this.fuoco >= 0) this.daz[this.fuoco].scrollIntoView({ block: 'nearest' }); }
  dettaglio() {
    const D = this.$.det, v = this._dv = this.V[this.cima.sel]; D.textContent = ''; D.scrollTop = 0; this.daz = []; this.fuoco = -1; this.$.menu.classList.remove('indet');
    const az = (L) => { const r = el('div', 'pzAz'); for (const a of L) { if (!a) continue; const b = el('button', 'gbtn' + (a.k ? ' ' + a.k : '')); b.textContent = a.t; b.disabled = !!a.off; b.addEventListener('click', (e) => { e.stopPropagation(); this.suono(1); a.act(this); }); r.appendChild(b); if (!a.off) this.daz.push(b); } D.appendChild(r); };
    if (this.chiede) {
      const q = this.chiede; D.append(el('h3', '', q.t), el('p', '', q.d || ''));
      az([{ t: q.si || 'Sì', k: q.k ?? 'ko', act: () => { this.chiede = null; q.act(this); } }, { t: q.no || 'Annulla', k: 'b2', act: () => { this.chiede = null; this.dettaglio(); } }]); return;
    }
    if (!v) return;
    if (v.det) v.det(D, this); else { D.append(el('h3', '', v.t)); if (v.d || v.sub) D.append(el('p', '', v.d || v.sub)); if (v.conf && v.conf.d && !v.d) D.append(el('p', '', v.conf.d)); }
    if (v.az) az(typeof v.az === 'function' ? v.az() : v.az);
    D.scrollTop = 0;   // anche dopo averla riempita: se no il browser può tenere lo scorrimento della scheda di prima (gt59)
    if (this.mezzo === 1 && this.lunga() !== this.$.tasti.classList.contains('lunga')) this.tastiPad(this.$.tasti);
  }

  // ---------------- comandi: tastiera (da main.js), controller
  key(e) {
    const c = e.code; if (['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(c) || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); this.usa(0);
    const ripete = e.repeat; if (ripete && !/^Arrow/.test(c)) return;
    if (c === 'Escape' || c === 'Backspace') this.esc(); else if (c === 'ArrowUp' || c === 'KeyW') this.su(-1); else if (c === 'ArrowDown' || c === 'KeyS') this.su(1);
    else if (c === 'ArrowLeft' || c === 'KeyA') this.lato(-1); else if (c === 'ArrowRight' || c === 'KeyD') this.lato(1);
    else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') this.ok(); else if (c === 'KeyQ' || c === 'PageUp' || (c === 'Tab' && e.shiftKey)) this.gira(-1); else if (c === 'KeyE' || c === 'PageDown' || c === 'Tab') this.gira(1);
    else if (c === 'Slash' && this.inp && this.cima.p.campo) this.inp.focus();
  }
  gira(d) { this.suono(0); this.sezione(this.s + d); }
  esc() { this.suono(1); if (this.chiede) { this.chiede = null; this.dettaglio(); return; } if (this.fuoco >= 0) { this.fuoco = -1; this.daz.forEach((b) => b.classList.remove('on')); this.$.menu.classList.remove('indet'); return; } if (!this.indietro()) this.chiudi(); }
  su(d) { if (this.fuoco >= 0) { const D = this.$.det; if (this.daz.length > 1 && !this.riga()) { this.suono(0); this.mira(clamp(this.fuoco + d, 0, this.daz.length - 1)); } else D.scrollTop += d * 60; } else this.muovi(d); }
  riga() { return this.daz.length > 1 && Math.abs(this.daz[0].offsetTop - this.daz[1].offsetTop) < 4; }   // pulsanti affiancati: si scorrono con ← →
  lato(d) {
    if (this.fuoco >= 0) { const k = this.fuoco + d; if (k < 0 && !this.chiede) this.esc(); else if (k >= 0 && k < this.daz.length) { this.suono(0); this.mira(k); } return; }
    const v = this.V[this.cima.sel]; if (v && (v.opt || v.bar) && !v.off) this.cambia(v, d); else if (d > 0 && this.daz.length) { this.suono(0); this.mira(0); } else if (d > 0 && this.$.det.scrollHeight > this.$.det.clientHeight + 4) this.$.det.scrollTop += 80; else if (d < 0 && this.$.det.scrollTop > 0) this.$.det.scrollTop -= 80; else if (d < 0 && this.pila.length > 1) { this.suono(1); this.indietro(); }
  }
  ok() { if (this.fuoco >= 0) this.daz[this.fuoco].click(); else this.scegli(this.cima.sel); }
  // controller: chiamato a ogni fotogramma da js/padgioco.js. p: i tasti; prima: quelli del fotogramma prima; scorri: la levetta destra, su e giù, per i testi lunghi
  joypad(p, prima, dt, scorri = 0) {
    if (scorri) { this.usa(1); this.$.det.scrollTop += scorri * dt * 700; }
    const giu = (k) => p[k] && !prima[k]; if (Object.keys(p).some((k) => p[k] === true && !prima[k])) this.usa(1);
    if (giu('start')) { this.chiudi(); return; } if (giu('b')) { this.esc(); return; } if (giu('a')) { this.ok(); return; } if (giu('lb')) this.gira(-1); if (giu('rb')) this.gira(1);
    const d = p.su ? 'su' : p.giu ? 'giu' : p.sx ? 'sx' : p.dx ? 'dx' : ''; if (!d) { this.rd = ''; return; }
    if (d !== this.rd) { this.rd = d; this.rip = 0.38; } else if ((this.rip -= dt) > 0) return; else this.rip = 0.09;
    if (d === 'su') this.su(-1); else if (d === 'giu') this.su(1); else this.lato(d === 'sx' ? -1 : 1);
  }
  lunga() { const D = this.$.det; return D.scrollHeight > D.clientHeight + 6; }   // la scheda a destra non ci sta tutta: col controller si dice con che levetta si scorre
  tastiPad(T) { const J = this.X.joy, t = (...a) => a.map((q) => (J.scritta(q, 'menu') || { html: J.disegno(q) }).html).join(''); T.classList.remove('hide'); T.innerHTML = [[t('su', 'giu'), 'Scegli'], [t('conferma'), 'Conferma'], [t('indietro'), 'Indietro'], [t('sx', 'dx'), 'Cambia'], [t('prec', 'succ'), 'Sezione'], [t('chiudi'), 'Riprendi'], T.classList.toggle('lunga', this.lunga()) && J.scritta('scorri', 'menu') && [t('scorri'), 'Scorri']].filter(Boolean).map(([h, s]) => `<span>${h}${s}</span>`).join(''); }
  tasti() {
    const T = this.$.tasti; T.textContent = ''; if (this.mezzo === 1) { this.tastiPad(T); return; } T.classList.toggle('hide', this.mezzo === 2); if (this.mezzo === 2) return;
    const L = [['↑ ↓', 'Scegli'], ['Invio', 'Conferma'], ['Esc', 'Indietro'], ['← →', 'Cambia'], ['Q E', 'Sezione']];
    for (const [k, t] of L) { const s = el('span'); for (const q of k.split(' ')) s.appendChild(el('i', 'tasto', q)); s.append(t); T.appendChild(s); }
  }

  // ---------------- PARTITA
  partita() {
    const X = this.X, riass = (D) => this.riassunto(D);
    return { t: 'Partita', voci: () => [
      { t: 'Riprendi', ico: 'gioca', act: () => this.chiudi(), det: riass },
      { t: 'Mappa', ico: 'mappa', act: () => X.mappa(), det: (D) => this.anteprima(D) },
      X.campo() ? { t: 'Riporta al campo di volo', ico: 'raddrizza', d: 'Riporta te e il velivolo al campo più vicino, fermi in testa alla pista. Gli elicotteri tornano su una piazzola libera.', act: () => X.rimetti() } : { t: 'Rimetti in strada', ico: 'raddrizza', d: 'Riporta te e il veicolo sulla strada più vicina, dritti e fermi.', act: () => X.rimetti() },
      X.pronta('foto') && { t: 'Modalità foto', ico: 'foto', off: X.fotoNo() ? 'Qui al chiuso la foto non si può fare' : '', d: 'Il mondo si ferma e la camera è tua: scegli inquadratura, ora e colori, e scatta.', act: () => X.foto() },
      { t: 'Salva', ico: 'spunta', d: 'La partita si salva da sola ogni pochi secondi e quando esci. Qui la salvi subito.', act: () => { X.salva(); this.nota('Partita salvata'); } },
      { t: 'Ricomincia da capo', ico: 'cestino', ko: 1, act: () => X.nuova(), conf: { t: 'Ricominciare da capo?', d: 'Posizione, soldi, garage, case e statistiche si azzerano. Le opzioni restano.', si: 'Ricomincia' } },
    ], fondo: () => (X.dev.on() ? null : { t: 'Entra in modalità sviluppatore', ico: 'sviluppatore', act: () => { X.dev.entra(); this.rifai('sviluppatore'); },
      d: 'Teletrasporto, segnalazioni, veicoli, camera libera e tutti gli strumenti di prova. Finché resta accesa vedi «DEV» vicino al menu.',
      conf: { se: () => !X.dev.visto(), t: 'Modalità sviluppatore', d: 'Aggiunge al menu teletrasporto, segnalazioni e strumenti di prova. Soldi, armi e veicoli presi da lì restano nella partita. Si spegne quando vuoi dal menu.', si: 'Entra', k: '' } }) };
  }
  riassunto(D) {
    const X = this.X, s = X.stato(), R = X.raccolte(), pc = R.reduce((a, r) => a + (r.tot ? r.n / r.tot : 0), 0) / (R.length || 1) * 100;
    const t = el('div', 'pzPc'); t.append(el('b', '', (pc < 10 ? pc.toFixed(1).replace('.', ',') : Math.floor(pc)) + '%'), el('span', '', 'completato')); D.append(t, this.barra(pc / 100));
    const T = el('dl'); const r = (a, b, c) => { if (!b) return; const w = el('div'); w.append(el('dt', '', a)); const d = el('dd', '', b); if (c) d.append(el('small', '', c)); w.append(d); T.append(w); };
    r('Dove sei', s.via || s.zona, s.via ? s.zona : ''); r(s.piedi ? 'Il tuo veicolo' : 'Veicolo', s.piedi ? (s.auto || 'Nessun veicolo vicino') : s.auto, s.autoD); r('Tempo di gioco', s.tempo); D.append(T);
    const O = X.obiettivi(); if (O.length) { D.append(el('h4', '', 'In corso')); const u = el('dl'); for (const o of O) { const w = el('div'); w.append(el('dt', '', o.t)); const d = el('dd', '', o.s); if (o.d) d.append(el('small', '', o.d)); w.append(d); u.append(w); } D.append(u); }
  }
  barra(u) { const b = el('i', 'pzB'), m = el('em'); m.style.width = clamp(u, 0, 1) * 100 + '%'; b.appendChild(m); return b; }

  // ---------------- MAPPA
  anteprima(D) { const c = el('canvas', 'pzM'); D.append(c); const W = c.clientWidth || 300, H = c.clientHeight || 200; this.X.disegnaMappa(c, W, H); c.addEventListener('click', () => this.X.mappa()); }
  mappa() {
    const X = this.X;
    return { t: 'Mappa', voci: () => {
      const D = X.destinazione(); return [
        { t: 'Apri la mappa', ico: 'mappa', act: () => X.mappa(), det: (d) => this.anteprima(d) },
        D && { t: 'Togli il percorso', ico: 'chiudi', sub: 'Verso ' + D, act: () => { X.togliPercorso(); this.disegna(); this.nota('Percorso tolto'); }, det: (d) => this.anteprima(d) },
        { tit: 'Navigatore' }, ...X.vicini().map((q) => ({ t: q.t, sub: q.s, act: () => { if (X.portami(q)) this.chiudi(); }, det: (d) => { const c = el('canvas', 'pzI'); c.width = c.height = 88; X.icona(c, q.k); d.append(c, el('h3', '', q.n), el('p', '', q.s)); }, az: [{ t: 'Portami qui', act: () => { if (X.portami(q)) this.chiudi(); } }] })),
      ];
    } };
  }

  // ---------------- GARAGE: la Maestrale e i veicoli registrati, ognuno con la sua scheda
  garage() {
    const X = this.X;
    return { t: 'Garage', voci: () => { const L = X.garage(); return [
      ...L.map((g) => ({ t: g.n, col: g.col, sub: g.stato, det: (D) => {
        const h = el('div', 'pzG'); const s = el('i'); s.style.background = hex(g.col); h.append(s); const q = el('div'); q.append(el('h3', '', g.n), el('p', '', g.d)); h.append(q); D.append(h);
        const T = el('dl'); for (const [a, b] of g.righe) { const w = el('div'); w.append(el('dt', '', a), el('dd', '', b)); T.append(w); } D.append(T);
        if (g.tune && g.tune.length) { D.append(el('h4', '', 'Elaborazioni')); const u = el('ul'); for (const x of g.tune) u.append(el('li', '', x)); D.append(u); }
      }, az: () => [{ t: 'Fatti portare', off: g.sopra, act: () => X.porta(g.id) }, g.id !== 'mae' && { t: 'Togli dal garage', k: 'b2', act: () => this.chiedi({ t: 'Togliere ' + g.n + '?', d: 'Esce dal garage: se è in giro resta dov\'è, ma non te lo potrai più far portare.', si: 'Togli' }, () => { X.togli(g.id); this.cima.sel = 0; this.disegna(); this.nota(g.n + ' tolta dal garage'); }) }] })),
      { tit: `Posti occupati: ${L.length - 1} su ${X.posti}` }, { t: 'Come si registra', ico: 'chiave', d: 'Entra in un\'officina col veicolo che guidi e scegli «Registra a tuo nome». Poi lo trovi qui e te lo fai portare dove vuoi, com\'era.' },
    ]; } };
  }

  // ---------------- SFIDE (gt71): i record, una voce per tipo di sfida. Quelle nuove le dà js/sfide.js: { t, ico, n, tot, righe: [[nome, record, fatta]], d, extra: [voci] }
  sfide() {
    const X = this.X, S = X.statistiche(), F = X.sfide();
    const L = [{ t: 'Gare a tempo', ico: 'orologio', n: S.gare.filter((g) => g.vinta).length, tot: S.gare.length, righe: S.gare.map((g) => [g.n.replace(/^Gara (in )?/, '').replace(/^./, (c) => c.toUpperCase()), g.r, g.vinta]), d: 'Partono dalle colonne gialle con la bandiera: ti fermi e scegli «Partecipa alla gara».' }, ...F.pagine];
    return { t: 'Sfide', voci: () => [
      ...L.filter((p) => p.tot).flatMap((p) => [{ t: p.t, ico: p.ico, sub: `${p.n} su ${p.tot}`, det: (D) => {
        D.append(el('h3', '', p.t)); if (p.d) D.append(el('p', '', p.d)); const w = el('div', 'pzR'); w.append(el('span', '', p.cosa || 'Vinte'), el('b', '', p.n + ' su ' + p.tot), this.barra(p.n / p.tot)); D.append(w);
        const T = el('table'); for (const [n, r, ok] of p.righe) { const q = T.insertRow(); q.insertCell().textContent = n; q.insertCell().textContent = r; if (ok) q.className = 'ok'; } D.append(T);
      } }, ...(p.extra || [])]),
      { t: 'Sulla mappa', ico: 'mappa', act: () => X.mappa('sfide'), d: 'Gare e sfide sulla mappa.' },
    ] };
  }

  // ---------------- STATISTICHE
  statistiche() {
    const X = this.X, S = X.statistiche(), M = new Map(S.righe), usate = new Set(), tab = (D, K) => { const T = el('dl', 'due'); for (const k of K) { if (!M.has(k)) continue; const w = el('div'); w.append(el('dt', '', k), el('dd', '', M.get(k) || '0')); T.append(w); } D.append(T); };
    for (const k of Object.values(GRUPPI).flat()) usate.add(k); for (const k of ['Tempo di gioco', 'Gare vinte', 'Salti unici', 'Ceramiche nascoste', 'Zone visitate', ...S.gare.map((g) => g.n)]) usate.add(k);
    const altro = S.righe.map((r) => r[0]).filter((k) => !usate.has(k)), v = (t, ico, K) => ({ t, ico, det: (D) => { D.append(el('h3', '', t)); tab(D, K); } });
    return { t: 'Statistiche', voci: () => [
      { t: 'Collezioni', ico: 'cuore', det: (D) => { D.append(el('h3', '', 'Collezioni')); for (const r of X.raccolte()) { const w = el('div', 'pzR'); w.append(el('span', '', r.t), el('b', '', r.n + ' su ' + r.tot), this.barra(r.tot ? r.n / r.tot : 0)); D.append(w); } } },
      v('Guida', 'auto', GRUPPI.guida), v('A piedi', 'scendi', GRUPPI.piedi), v('Soldi', 'soldi', GRUPPI.soldi),
      { t: 'Gare', ico: 'orologio', det: (D) => { D.append(el('h3', '', 'Gare vinte: ' + (M.get('Gare vinte') || '0'))); const T = el('table'); const h = T.insertRow(); h.className = 'h'; for (const t of ['Gara', 'Record']) h.insertCell().textContent = t; for (const g of S.gare) { const r = T.insertRow(); r.insertCell().textContent = g.n.replace(/^Gara (in )?/, '').replace(/^./, (c) => c.toUpperCase()); r.insertCell().textContent = g.r; if (g.vinta) r.className = 'ok'; } D.append(T); } },
      altro.length ? v('Altro', 'statistiche', altro) : null,
    ] };
  }

  // ---------------- OPZIONI
  opzioni() {
    const O = this.X.opzioni; let g = '';
    return { t: 'Opzioni', voci: () => { const L = []; g = ''; for (const o of O()) { if (o.g !== g) { g = o.g; L.push({ tit: g }); } L.push(o); }
      L.push({ tit: 'Informazioni' }, { t: 'Riconoscimenti e fonti', ico: 'copia', det: (D) => { D.append(el('h3', '', 'Albisola GT')); for (const p of this.X.crediti) { D.append(el('h4', '', p[0]), el('p', '', p[1])); } } }); return L; } };
  }

  // ---------------- COMANDI
  comandi() {
    const q = () => this.vediCom ?? this.mezzo;
    return { t: 'Comandi', voci: () => [
      { t: 'Mostra', opt: { l: [[0, 'Tastiera'], [1, 'Controller'], [2, 'Telefono']], get: q, set: (v) => { this.vediCom = v; } }, det: (D) => { D.append(el('h3', '', 'Adesso: ' + COM[this.X.modo()][0].toLowerCase())); this.tabella(D, righe(this.X.modo(), this.X.volo(), this.X.pronta).slice(0, 6), q(), this.X.modo()); this.tabella(D, COM[COM.length - 1][2].slice(0, 2), q(), COM.length - 1); } },
      { t: 'Controller', ico: 'comandi', sub: 'Il disegno coi tasti, contesto per contesto', pag: () => paginaPad(this.X, (t) => el('h3', '', t)) },
      ...COM.map(([t, ico], i) => ({ t, ico, det: (D) => { D.append(el('h3', '', t)); this.tabella(D, righe(i, this.X.volo(), this.X.pronta), q(), i); } })),
    ] };
  }
  // la cella del controller: '=gas+freno', '=marciaGiu marciaSu', '=caduta:apri', '=muovi giù'
  cella(v, i, c) {
    const J = this.X.joy, base = i === 1 && this.X.bici() ? 'bici' : CTX[i]; let n = 0, nota = '';
    const uno = (t) => { const [x, y] = t.split(':'), a = y || x, q = J.scritta(a, y ? x : base); if (!q) return null; if (q.nota) nota = q.nota; return q.html; };
    for (const alt of v.slice(1).split('|')) {
      let h = ''; for (const p of alt.split(' ')) { const P = p.split('+').map((t) => (/^(giù|su|appena)$/.test(t) ? `<em>${t}</em>` : uno(t))); if (P.some((t) => !t)) continue; h += P.join('<em>+</em>'); }
      if (!h) continue; if (n++) c.append(el('em', '', 'o')); c.insertAdjacentHTML('beforeend', h);
    }
    if (n && nota) c.append(el('em', '', nota)); return n > 0;
  }
  tabella(D, R, k, i) {
    const T = el('div', 'pzK');
    for (const r of R) {
      const v = r[1 + k]; if (!v) continue; if (v[0] === '=') { const w = el('div'), c = el('span', 'k'); w.append(el('span', 'a', r[0]), c); if (this.cella(v, i, c)) T.append(w); continue; } const w = el('div'), c = el('span', 'k'); w.append(el('span', 'a', r[0]), c);
      if (k === 2 || v.length > 24 || /^(Cammina|Dal menu|Lascia)/.test(v)) { const m = /^@(\S+) ?(.*)$/.exec(v); if (m) { const i = el('i', 'tasto t'); i.innerHTML = icona(m[1]); c.append(i); if (m[2]) c.append(el('em', '', m[2])); } else c.append(el('em', '', v)); }
      else v.split('|').forEach((g, i) => { if (i) c.append(el('em', '', 'o')); g.split(/\+(?=.)/).forEach((x, j) => { if (j) c.append(el('em', '', '+')); const P = /^(Trascina|Tasto|Levetta|Clic|Rotella)/.test(x) ? [x] : x === '1 … 8' ? ['1-8'] : x.split(' '); for (const y of P) c.append(el('i', 'tasto', y)); }); });
      T.append(w);
    }
    D.append(T);
  }
}
