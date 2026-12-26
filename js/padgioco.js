// Il controller nel gioco (gt66): a ogni fotogramma dice a js/pad.js in che situazione si è, fa partire le azioni «a colpo» (sali,
// camera, mappa, radio, fari, armi…) e porta i tasti nei menu. Quello che si tiene premuto (gas, mira, spari, levette) lo leggono da
// main.js readInput, updateFoot, updatePara e js/volocmd.js, sempre per nome dell'azione. Qui stanno anche collegare e scollegare,
// il telefono coi pulsanti a schermo che spariscono, le vibrazioni e le opzioni. H: quello che serve del gioco (js/main.js).
import { NOMI_SCHEMI } from './pad.js?v=gt71';
import { icona } from './icone.js?v=gt71';

const $ = (s) => document.querySelector(s);
const vista = (s) => !$(s).classList.contains('hide');
const piu = (a, b) => (Math.abs(a) > Math.abs(b) ? a : b);
export const FARI = { auto: 'Fari automatici', on: 'Fari accesi', off: 'Fari spenti' };

export class Controller {
  constructor(joy, H) {
    this.J = joy; this.H = H; this.p = null; this.k = ''; this.kT = 0; this.zT = 0; this.l3 = ''; this.suona = false; this.nos = false; this.cur = ''; this.ult = ''; this.radio = false; this.vT = 0;
    // il primo dito sullo schermo riporta i pulsanti e le zone di tocco; il mouse e la tastiera i loro suggerimenti (main.js per i tasti)
    addEventListener('touchstart', () => this.via(2), { passive: true, capture: true }); addEventListener('mousedown', () => this.via(0), true); addEventListener('wheel', () => this.via(0), { passive: true, capture: true });
    if (H.isTouch) document.addEventListener('visibilitychange', () => { if (!document.hidden && H.CMD().pad) this.sveglio(true); });
  }
  via(m) { const C = this.H.CMD(); if (!C.pad) return; C.pad = false; this.J.inUso = false; C.classe('pad', false); this.H.PAUSA().usa(m === 2 || this.H.isTouch ? 2 : 0); this.inizio(); this.H.mezzo(); if (this.H.isTouch) this.sveglio(false); }
  // sul telefono, giocando senza toccare lo schermo, non lo si lascia spegnere
  async sveglio(on) { this.sveglia = on; try { if (on && navigator.wakeLock && !this.wl) { this.wl = await navigator.wakeLock.request('screen'); this.wl.addEventListener('release', () => { this.wl = null; }); if (!this.sveglia) this.sveglio(false); } else if (!on && this.wl) { const w = this.wl; this.wl = null; await w.release(); } } catch (e) { this.wl = null; } }
  contesto() {
    const H = this.H, ST = H.ST; if (!ST.started) return 'inizio'; if (document.body.classList.contains('nudo')) return 'nudo'; if (vista('#rep')) return 'nota'; if (vista('#menu')) return 'menu'; if (H.FOTO().on) return 'foto'; if (H.MAP().open) return 'mappa';
    if (H.SV.st) return 'officina'; if (H.MENU().open) return 'negozio'; if (H.SVI().cam) return 'camera'; if (H.VOL.para.on) return 'caduta'; if (ST.mode === 'foot') return ST.mira ? 'mira' : 'piedi';
    const v = H.veicolo(); return v.heli ? 'elicottero' : v.plane ? 'aereo' : v.boat ? 'barca' : v.bici ? 'bici' : v.two ? 'moto' : 'auto';
  }
  passo(dt) {
    const J = this.J, H = this.H, C = H.CMD(), ctx = this.contesto(); this.p = null; J.zitto = false;
    const c = J.passo(dt, ctx); if (J.perso) this.scollegato(); if (!c) { this.ferma(); return; } if (J.arrivato) this.collegato();
    if (J.usato && !C.pad) { C.pad = true; if (H.isTouch) { H.miraVia(); this.sveglio(true); } this.inizio(); H.mezzo(); } J.inUso = C.pad; C.classe('pad', C.pad);
    const gioco = !(ctx in { inizio: 1, nudo: 1, nota: 1, menu: 1, mappa: 1, officina: 1, negozio: 1, foto: 1 }); if (!gioco || ctx === 'camera') this.ferma();
    if (gioco) { this.k = ''; this.gioco(dt, ctx); return; }
    const r = J.r, q = J.q, giu = (k) => r[k] && !q[k];
    if (ctx === 'inizio') this.avvio(); else if (ctx === 'menu') H.PAUSA().joypad(this.croce(r), this.croce(q), dt, r.ry);
    else if (ctx === 'nudo') { if (Object.keys(r).some((k) => r[k] === true && !q[k])) { this.zittisci(); H.SVI().nudo(false); } }   // interfaccia nascosta: un tasto la rimette e non fa altro
    else if (ctx === 'nota') { if (giu('b') || giu('start')) { this.zittisci(); H.repClose(); } } else if (ctx === 'mappa') this.mappa(dt); else if (ctx === 'foto') H.FOTO().joypad(J, dt); else this.negozio(dt, ctx);
  }
  zittisci() { const J = this.J; for (const k in J.giu_) if (J.giu_[k].on) { J.muti.add(k); J.giu_[k].on = false; } }   // quello che è premuto adesso non conta più finché non lo si lascia
  // la croce, o una levetta qualsiasi spinta a fondo: nei menu valgono uguale
  croce(p) { const x = piu(p.lx, p.rx), y = p.ly; return { ...p, su: p.su || y < -0.55, giu: p.giu || y > 0.55, sx: p.sx || p.lx < -0.55, dx: p.dx || p.lx > 0.55, _x: x }; }
  direzione(dt, fn) {   // la prima volta subito, poi si ripete finché la si tiene
    const p = this.croce(this.J.r), d = p.su ? 'ArrowUp' : p.giu ? 'ArrowDown' : p.sx ? 'ArrowLeft' : p.dx ? 'ArrowRight' : ''; if (d !== this.k) { this.k = d; this.kT = 0.38; if (d) fn(d); } else if (d && (this.kT -= dt) <= 0) { this.kT = 0.12; fn(d); }
  }

  // ---------------- schermata iniziale, mappa, banchi e officine
  avvio() {
    const J = this.J, H = this.H; if (!$('#loading').classList.contains('done')) return; const st = (r) => (r.su || r.sx ? -1 : r.giu || r.dx ? 1 : 0), d = st(this.croce(J.r)); if (d && d !== st(this.croce(J.q))) H.inizioSel(d);
    if (J.premuto('conferma')) { H.inizioOk(); this.audio(); } else if (J.premuto('indietro')) H.inizioNo();
  }
  // la levetta sposta la mappa sotto il mirino al centro, il tasto di conferma sceglie il punto e poi ci porta (come Invio)
  mappa(dt) {
    const J = this.J, H = this.H, M = H.MAP(), tasto = (code) => H.mapKey({ code, preventDefault() {} }), x = piu(J.r.lx, J.r.rx), y = piu(J.r.ly, J.r.ry); H.mapMira(true);
    if (Math.hypot(x, y) > 0.05) { M.x += x * dt * 620 / M.s; M.z += y * dt * 620 / M.s; H.mapVia(); H.mapDraw(); }
    const z = J.tenuto('zoomPiu') ? 1 : J.tenuto('zoomMeno') ? -1 : 0; this.zT = z ? this.zT + dt : 0; if (z && this.zT > 0.35) H.mapZoom(1 + z * dt * 1.8);   // tenuto, continua
    const r = J.r, q = J.q; for (const [k, c] of [['su', 'ArrowUp'], ['giu', 'ArrowDown'], ['sx', 'ArrowLeft'], ['dx', 'ArrowRight']]) if (r[k] && !q[k]) tasto(c);
    for (const [a, c] of [['zoomPiu', 'Equal'], ['zoomMeno', 'Minus'], ['centra', 'KeyC'], ['togli', 'Delete'], ['filtro', 'KeyF'], ['conferma', 'Enter'], ['indietro', 'Escape']]) if (J.premuto(a)) { tasto(c); if (!M.open) return; }
    if (J.premuto('chiudi')) H.mapClose();
  }
  negozio(dt, ctx) {
    const J = this.J, H = this.H, f = ctx === 'officina' ? H.svKey : (e) => H.MENU().key(e), manda = (code) => f({ code, repeat: false, preventDefault() {} }); this.direzione(dt, manda);
    const gira = ctx === 'negozio' && (J.tenuto('prec') ? 'KeyQ' : J.tenuto('succ') ? 'KeyE' : ''); this.gT = gira ? (this.gT || 0) - dt : 0;   // davanti allo specchio i dorsali girano la persona, tenuti continuano
    if (ctx === 'negozio' && J.premuto('mira') && H.INT.st === 'inside' && H.ARM.firearm()) { H.INT.keep = true; H.MENU().hide(); return; }   // come con la tastiera: puntando l'arma il banco si chiude, e il tasto tenuto mira già
    if (J.premuto('conferma')) manda('Enter'); else if (J.premuto('indietro')) manda('Escape'); else if (ctx === 'officina') { if (J.premuto('prec')) manda('KeyQ'); else if (J.premuto('succ')) manda('KeyE'); } else if (gira && this.gT <= 0) { this.gT = 0.14; manda(gira); }
  }

  // ---------------- in gioco
  gioco(dt, ctx) {
    const J = this.J, H = this.H, ST = H.ST, A = H.ACT(); this.p = J;
    if (J.premuto('menu')) { this.p = null; this.ferma(); H.toggleMenu(true); H.PAUSA().usa(1); return; }
    if (ctx === 'camera') { const S = H.SVI(); if (J.premuto('vieni')) S.vieni(); else if (J.premuto('fine')) S.camFine(); else if (J.premuto('prec')) S.velocita(-1); else if (J.premuto('succ')) S.velocita(1); else if (J.premuto('mappa')) H.mapOpen(); return; }   // camera libera: levette e grilletti li legge js/sviluppatore.js
    if (ctx === 'piedi' || ctx === 'mira') this.armi(dt); else if (H.RUOTA.on) H.RUOTA.chiudi(false);
    if (H.RUOTA.on) { this.guida(dt, ctx); return; }
    if (J.premuto('foto') && H.fotoVai()) { this.p = null; this.ferma(); return; }   // (gt71)
    if (J.premuto('sali')) H.toggleFoot(); if (J.premuto('camera')) H.cycleCam();
    // una proposta o un esito davanti: accetta e rifiuta valgono prima delle altre cose che fanno gli stessi tasti
    if (J.premuto('accetta') && A.key()) J.usa('accetta'); else if (J.premuto('mappa') && !H.LIFE.dead && !H.INT.st) { this.p = null; this.ferma(); H.mapOpen(); return; }
    if (J.premuto('rifiuta') && A.rifiuta()) J.usa('rifiuta'); if (J.premuto('ritirati')) { if (A.busy()) A.fail('Ti sei ritirato'); else A.esci(); }
    if (J.premuto('strada')) H.resetCar();
    this.guida(dt, ctx);
  }
  // clacson, NOS, marce, fari, radio: solo ai comandi di un veicolo (se no si lasciano)
  guida(dt, ctx) {
    const J = this.J, H = this.H, car = H.car, alla = H.ST.mode === 'car' && ctx !== 'camera'; if (!alla) { this.ferma(true); return; }
    // clacson e NOS sullo stesso tasto: decide il momento in cui lo si preme. Col NOS montato e il gas giù è il NOS, se no il clacson, e resta quello finché non lo si lascia
    const insieme = J.stessoTasto('nos', 'clacson'); if (J.premuto('clacson')) this.l3 = insieme && car.S.nos && !H.NOW().dead && J.forza('gas') > 0.25 ? 'nos' : 'clacson';
    const c = J.tenuto('clacson') && this.l3 === 'clacson'; this.nos = J.tenuto('nos') && (!insieme || this.l3 === 'nos'); if (c !== this.suona) { this.suona = c; H.hornSet(c); }
    if (!car.auto && !car.S.volo && !car.S.boat) { if (J.premuto('marciaSu')) car.shift(1); if (J.premuto('marciaGiu')) car.shift(-1); }
    if (J.premuto('fari')) H.fari();
    if (H.RADIO.air) { if (J.premuto('radioSucc')) $('#rNext').click(); if (J.premuto('radioPrec')) $('#rPrev').click(); if (J.premuto('radioVia')) { H.flash(H.RADIO.on ? 'Radio spenta' : 'Radio accesa'); $('#rPlay').click(); } const r = J.tenuto('radio'); if (r !== this.radio) { this.radio = r; H.radioApri(r); } }
    if ((this.vT -= dt) <= 0 && !H.ST.paused) { this.vT = 0.09; const s = Math.max(car.skF || 0, car.skR || 0), n = car.nosF || 0; if (n > 0.05 || (s > 0.25 && Math.abs(car.u) + Math.abs(car.v) > 2)) J.vibra(0.25 * n + 0.12 * Math.min(1, s), 0.2 * n + 0.35 * Math.min(1, s), 130); }
  }
  ferma(solo) { if (this.suona) { this.suona = false; this.H.hornSet(false); } this.nos = false; if (this.radio) { this.radio = false; this.H.radioApri(false); } if (!solo && this.H.RUOTA.on) this.H.RUOTA.chiudi(false); }
  // impennata con la levetta tirata indietro e il gas (gli altri modi, gas e freno insieme, li vede da sé main.js)
  impenna(gas) { const J = this.J; return gas > 0.2 && J.S.impenna && J.S.impenna.length === 1 && J.ly > 0.6 && J.ly > Math.abs(J.lx) * 0.9; }
  // armi a colpo di tasto: fondina, cambio rapido, ruota
  armi(dt) {
    const J = this.J, H = this.H, A = H.ARM, R = H.RUOTA; if (A.cur !== this.cur) { if (this.cur && this.cur !== 'fist') this.ult = this.cur; this.cur = A.cur; }
    if (H.LIFE.dead || H.INT.busy || H.BOARD.on) { if (R.on) R.chiudi(false); return; }
    if (R.on) { R.punta(J.vx, J.vy); if (!J.tenuto('ruota')) R.chiudi(true); } else if (J.premuto('ruota')) R.apri();
    if (R.on) { J.gx = J.gy = 0; J.zitto = true; return; }   // con la ruota aperta si continua solo a camminare
    if (J.premuto('fondina')) { if (A.cur !== 'fist') A.select('fist'); else { const k = this.ult && A.has(this.ult) ? this.ult : [...H.ORDER].reverse().find((q) => q !== 'fist' && A.has(q)); if (k) A.select(k); else H.flash('Non hai armi'); } }
    if (J.premuto('scambia')) { if (this.ult && this.ult !== A.cur && A.has(this.ult)) A.select(this.ult); else A.next(1); }
  }

  // ---------------- collegare e scollegare
  collegato() { const H = this.H; if (H.ST.started) H.flash('Controller collegato'); this.inizio(); }
  scollegato() {
    const H = this.H, C = H.CMD(), era = C.pad; this.ferma(); C.pad = false; this.J.inUso = false; C.classe('pad', false); this.inizio(); if (era) H.mezzo(); if (H.isTouch) this.sveglio(false); if (!H.ST.started) return;
    if (era && !H.ST.paused && !H.MAP().open && !H.SV.st && !H.MENU().open && !H.LIFE.dead) { H.toggleMenu(true); H.PAUSA().usa(H.isTouch ? 2 : 0); H.PAUSA().nota('Controller scollegato: gioco in pausa'); } else H.flash('Controller scollegato');
  }
  // schermata iniziale: i tasti del controller al posto di quelli di sempre
  inizio() {
    const E = $('#startHelp'); if (this.H.ST.started) return; if (this.base === undefined) this.base = E.innerHTML; const J = this.J, C = this.H.CMD(); if (!J.r) { if (E.innerHTML !== this.base) E.innerHTML = this.base; return; }
    const v = (a, c, t) => { const s = J.scritta(a, c); return s ? `<span>${s.html} ${t}</span>` : ''; };
    E.innerHTML = C.pad || !this.H.isTouch ? v('conferma', 'inizio', 'gioca') + v('gas', 'auto', 'gas') + v('freno', 'auto', 'freno') + v('sali', 'auto', 'sali e scendi') + v('menu', 'auto', 'menu e tutti i comandi') : this.base + `<span>${icona('comandi')} Controller collegato</span>`;
  }
  // partendo dal controller il browser può tenere muto l'audio finché non si tocca lo schermo (o non si fa clic): lo si dice, e al primo tocco si accende
  audio() {
    const H = this.H; setTimeout(() => { const a = H.audio; if (!a.ctx || a.ctx.state === 'running') return; H.flash(H.isTouch ? 'Tocca una volta lo schermo per l\'audio' : 'Un clic o un tasto della tastiera per l\'audio');
      const E = ['touchend', 'pointerup', 'keydown', 'click'], su = () => { for (const e of E) removeEventListener(e, su, true); a.ctx.resume(); H.radioRiprova(); }; for (const e of E) addEventListener(e, su, true); }, 700);
  }

  // ---------------- vibrazioni: che cosa è successo e quanto forte
  evento(t, v = 1) {
    const J = this.J; if (!J.inUso) return;
    if (t === 'urto') { if (v > 1) J.vibra(Math.min(1, 0.2 + v * 0.06), Math.min(1, 0.25 + v * 0.05), Math.min(420, 90 + v * 22)); } else if (t === 'botta') J.vibra(0.25, 0.35, 70); else if (t === 'salto') { if (v > 2) J.vibra(Math.min(0.9, v * 0.07), 0.2, 130); }
    else if (t === 'sparo') J.vibra(...({ shotgun: [0.8, 0.5, 130], rocket: [1, 0.7, 260], smg: [0.2, 0.45, 50] }[v] || [0.35, 0.5, 80])); else if (t === 'scoppio') { if (v > 0.03) J.vibra(v, v * 0.7, 180 + 420 * v); } else if (t === 'male') J.vibra(Math.min(1, 0.2 + v / 45), 0.3, 150); else if (t === 'scatto') J.vibra(0, 0.25, 25);
  }

  // ---------------- opzioni (js/pausa.js le mostra fra le altre)
  opzioni(get, set) {
    const J = this.J, bar = (k) => ({ a: 0.4, b: 2.2, p: 0.1, get: get(k, 1), set: set(k), f: (v) => Math.round(v * 100) + '%' }), g = 'Controller', S = { predefinito: 'Il più naturale per chi gioca oggi: grilletti per gas e freno, mira e spari, le levette premute per scatto, clacson e NOS, i dorsali per le armi.', classico: 'Scatto, salto e colpi sui tasti di destra, come una volta.', mancino: 'Levette, dorsali e grilletti scambiati fra destra e sinistra.', prima: 'La disposizione delle versioni passate, senza ruota delle armi.' };
    return [
      { g, t: 'Schema', opt: { l: NOMI_SCHEMI, get: () => (NOMI_SCHEMI.some((q) => q[0] === J.opt().padS) ? J.opt().padS : 'predefinito'), set: set('padS') }, det: (D) => { const h = document.createElement('h3'), p = document.createElement('p'), k = J.opt().padS in S ? J.opt().padS : 'predefinito'; h.textContent = 'Schema ' + NOMI_SCHEMI.find((q) => q[0] === k)[1].toLowerCase(); p.textContent = S[k] + ' I tasti uno per uno sono in Comandi, alla voce Controller.'; D.append(h, p); } },
      { g, t: 'Tasti mostrati', opt: { l: [['auto', 'Automatici'], ['lettere', 'A B X Y'], ['forme', '✕ ○ □ △'], ['posizione', 'Posizione']], get: () => (J.opt().padG in { lettere: 1, forme: 1, posizione: 1 } ? J.opt().padG : 'auto'), set: set('padG') }, d: 'Automatici: li sceglie il gioco riconoscendo il controller. Se non corrispondono ai tuoi, sceglili qui. Posizione: un rombo con acceso il tasto da premere, va bene per tutti.' },
      { g, t: 'Visuale a piedi', bar: bar('padVP'), d: 'Quanto gira in fretta la visuale con la levetta.' }, { g, t: 'Visuale alla guida', bar: bar('padVA'), d: 'Quanto gira in fretta la visuale con la levetta, in auto, in barca e in volo.' }, { g, t: 'Mentre miri', bar: bar('padVM'), d: 'Quanto si sposta in fretta la mira con la levetta.' },
      { g, t: 'Visuale su e giù', opt: { l: [[false, 'Normale'], [true, 'Invertita']], get: () => !!J.opt().padY, set: set('padY') }, d: 'Invertita: spingendo la levetta in su si guarda in giù. Gli aerei hanno la loro voce, in Volo.' },
      { g, t: 'Zona morta', bar: { a: 0.04, b: 0.3, p: 0.02, get: get('padZ', 0.12), set: set('padZ'), f: (v) => Math.round(v * 100) + '%' }, d: 'Quanto si muovono le levette prima che il gioco se ne accorga. Se il personaggio o la visuale si spostano da soli, alzala.' },
      { g, t: 'Vibrazione', opt: { l: [[true, 'Sì'], [false, 'No']], get: () => J.opt().padV !== false, set: (v) => { set('padV')(v); if (v) { J.inUso = true; J.vibra(0.6, 0.6, 180); } } }, d: 'Urti, spari, sgommate ed esplosioni. Non tutti i browser e i controller la danno: su iPhone di solito no.' },
    ];
  }
}
