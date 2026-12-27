// Pulsanti, suggerimenti (gt58). Il gioco (js/main.js) dice ogni decimo di secondo com'è messo chi gioca (stato());
// qui si decide che cosa si vede: quali pulsanti sul telefono e con che icona e parola, quali suggerimenti col tasto sul computer.
// Si scrive sul DOM solo quando qualcosa cambia.
import { icona, metti } from './icone.js?v=gt74b';
const $ = (s) => document.querySelector(s);
const HTML = {}; const scrivi = (el, k, h) => { if (HTML[k] !== h) { HTML[k] = h; el.innerHTML = h; } };
const testo = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
// icona del tipo di veicolo
export const tipoVeh = (v) => (v.heli ? 'elicottero' : v.plane ? 'aereo' : v.boat ? 'barca' : v.bici ? 'bici' : v.two ? 'moto' : 'auto');
// un colpetto di vibrazione quando si preme (dove c'è: sull'iPhone Safari non la dà)
export const colpetto = (ms = 10) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* niente */ } };

// tasto della tastiera accanto al suggerimento; quello del controller lo dice js/pad.js secondo lo schema scelto. pad: usato per ultimo il controller
const TASTI = { apri: 'F', sali: 'F', nos: 'N', strada: 'R', accetta: 'G', ali: 'E' };

export class Comandi {
  constructor(joy) {
    this.joy = joy; this.cls = {}; this.pad = false; this.nosT = 0; this.nosV = null; this.fermo = 0; this.ferma = 0; this.via = 0; this.sug = '';
    metti($('#bMenu'), 'menu'); metti($('#bCam'), 'camera'); metti($('#bRadio'), 'radio'); metti($('#bBack'), 'dietro'); metti($('#bRep'), 'segnale'); metti($('#actQuit'), 'chiudi');
    metti($('#rPrev'), 'prec'); metti($('#rNext'), 'succ'); metti($('#rPlay'), 'gioca');
    metti($('#bRun'), 'scatto', 'SCATTO'); metti($('#bJump'), 'salta', 'SALTA'); metti($('#bAim'), 'mira', 'MIRA'); metti($('#bArma'), 'scambia', 'ARMA'); metti($('#bApri'), 'paracadute', 'APRI'); metti($('#bAli'), 'ali', 'ALI');
    metti($('#bNos'), 'nos', 'NOS'); metti($('#gUp'), 'piu'); metti($('#gDn'), 'meno'); metti($('#bReset'), 'raddrizza', 'Rimetti<br>in strada');
    if (document.body.classList.contains('touch')) $('#mini').after($('#gauge'));   // sul telefono gli strumenti stanno in colonna sotto la minimappa (gt63, comandi.css)
    // le scritte in mezzo stanno sotto la colonna delle informazioni, quanto alta sia: lo si sa quando cambia, senza misurare a ogni fotogramma
    if (window.ResizeObserver) new ResizeObserver(() => this.misura()).observe($('#info'));
  }
  misura() { const r = $('#info').getBoundingClientRect(); $('#grandi').style.setProperty('--infoB', (r.height > 8 ? Math.round(r.bottom) : 0) + 'px'); }
  classe(k, on) { on = !!on; if (this.cls[k] !== on) { this.cls[k] = on; document.body.classList.toggle(k, on); } }
  // s: { car (alla guida), v (veicolo), dead, dentro, sale (clip in corso), vicino (veicolo a portata o null), manuale, sirena, vola, libero (modo di volo),
  //      nos (null o { k: quanto ne resta, ev: è lo spunto di un'elettrica }), offerta, bloccato (serve rimettere in strada), v0 (velocità), nuoto, vela (lanciati: in caduta o appesi), cade (paracadute ancora chiuso), ali (ha la tuta alare e può usarla), aliSu (sono aperte) }
  stato(dt, s) {
    const V = s.v, g = s.car && !s.dead, mare = g && (V.boat || (V.plane && !V.air)), volo = g && V.plane;
    this.classe('mare', mare); this.classe('volo', volo); this.classe('bici', g && V.bici); this.classe('marce', g && s.manuale); this.classe('morto', s.dead); this.classe('vela', s.vela && !s.car); this.classe('cade', s.cade && !s.car); this.classe('ali', s.ali && !s.car); if (s.ali) metti($('#bAli'), 'ali', s.aliSu ? 'CHIUDI' : 'ALI');   // appesi al paracadute (gt59): niente salto, scatto e pugni
    const sali = !s.car && !s.dead && !s.dentro && !s.sale && s.vicino, str = !s.dead && !s.dentro && !s.sale && s.bloccato && !sali && !s.offerta;
    this.classe('sali', sali); this.classe('offerta', s.offerta); this.classe('ctx', g && (str || s.offerta));
    $('#bSali').classList.toggle('none', !sali); $('#bReset').classList.toggle('none', !str); if (str) metti($('#bReset'), 'raddrizza', mare ? 'Rimetti<br>in acqua' : volo ? 'Riporta<br>al campo' : 'Rimetti<br>in strada');
    if (sali) scrivi($('#bSali'), 'sali', `${icona(tipoVeh(sali))}<span><b>${s.capp ? 'RADDRIZZA' : 'SALI'}</b><small>${testo(sali.n)}</small></span>`);
    if (g) {
      metti($('#bFoot'), volo && s.vola ? 'paracadute' : 'scendi', volo && s.vola ? 'LANCIO' : 'SCENDI');
      metti($('#bHorn'), V.siren ? 'sirena' : V.bici ? 'campanello' : 'clacson'); $('#bHorn').classList.toggle('suona', !!s.sirena);
      metti($('#hand'), 'freno', V.two ? 'DERAPA' : 'A MANO');
      if (volo) { const l = V.heli && !s.libero, t = l ? 'DI LATO' : 'TIMONE'; metti($('#bYawL'), l ? 'latoSx' : 'timSx', t); metti($('#bYawR'), l ? 'latoDx' : 'timDx', t); }   // in elicottero, nel modo Facile, a girarlo basta la levetta: i due pulsanti lo spostano di lato
      const su = V.heli;   // in aereo i due pedali alzano e abbassano la manetta, in elicottero la quota (gt59)
      scrivi($('#gasZ b'), 'gas', su ? 'SU' : V.boat ? 'AVANTI' : V.bici ? 'PEDALA' : 'GAS'); scrivi($('#brakeZ b'), 'freno', su ? 'GIÙ' : V.boat ? 'INDIETRO' : 'FRENO');
    }
    // NOS: il pulsante solo se c'è la bombola; l'anello è quanto ne resta (sotto l'8% non riparte: js/car.js)
    const N = g && s.nos, b = $('#bNos'); b.classList.toggle('none', !N);
    if (N) { metti(b, N.ev ? 'spunto' : 'nos', N.ev ? 'SPUNTO' : 'NOS'); const k = Math.round(N.k * 50) / 50; if (k !== this.nosV) { this.nosV = k; b.style.setProperty('--k', k); b.classList.toggle('vuoto', k < 0.08); } }
    this.suggerisci(dt, s, g, sali, str, N);
  }
  // suggerimenti col tasto (computer e controller): compaiono quando servono e poi si tolgono da soli
  tasto(a) { const q = this.pad && this.joy.scritta(a); return this.pad ? (q ? q.html : '') : TASTI[a] ? `<span class="tasto">${TASTI[a]}</span>` : ''; }
  suggerisci(dt, s, g, sali, str, N) {
    this.via += dt; if (s.v !== this.v || g !== this.g) { this.v = s.v; this.g = g; this.via = 0; this.fermo = 0; this.nosT = 0; }
    this.fermo = g && s.v0 < 0.8 ? this.fermo + dt : 0;
    if (N && !s.dentro) this.nosT += dt; else this.nosT = 0;
    const P = this.pad, L = [], t = (k) => k, tieni = (a) => { const q = P && this.joy.scritta(a); return q && q.nota ? ' (tieni premuto)' : ''; };
    if (P && s.offerta) { if (!s.esito || s.riprova) L.push(['accetta', s.esito ? 'Riprova' : 'Accetta']); L.push(['rifiuta', s.esito ? 'Chiudi' : 'Lascia stare']); }   // sul controller non c'è un pulsante da toccare
    if (s.cade) L.push([t('apri'), 'Apri il paracadute']);
    if (s.ali && !s.car) L.push([t('ali'), s.aliSu ? 'Chiudi le ali' : 'Apri le ali']);
    if (sali) L.push([t('sali'), (s.capp ? 'Raddrizza ' : 'Sali su ') + sali.n]);
    if (g && !s.sale && !(s.v.plane && s.vola) && this.fermo > 0.8 && this.fermo < 6) L.push([t('sali'), 'Scendi']);
    if (N && this.nosT < 9 && N.k > 0.05) L.push([t('nos'), (N.ev ? 'Spunto' : 'NOS') + (P && this.joy.stessoTasto('nos', 'clacson') ? ' (tieni premuto, col gas)' : ' (tieni premuto)')]);
    if (str) L.push([t('strada'), s.v.boat || (s.v.plane && !s.v.air) ? 'Rimetti in acqua' : s.v.air ? 'Riporta al campo di volo' : 'Rimetti in strada'].map((x, i) => (i ? x + tieni('strada') : x)));
    const h = s.menu ? '' : L.map(([k, x]) => [this.tasto(k), x]).filter(([k]) => k).map(([k, x]) => `<div>${k}${testo(x)}</div>`).join('');
    if (h !== this.sug) { this.sug = h; $('#sug').innerHTML = h; }
  }
  // soldi che cambiano: per un paio di secondi al posto dell'ora si legge quanto (le variazioni ravvicinate si sommano)
  soldi(d) {
    if (!d) return; const el = $('#delta'); this.dv = (this.dT > 0 ? this.dv : 0) + d; this.dT = 2.4; if (!this.dv) return;
    el.textContent = (this.dv > 0 ? '+' : '−') + Math.abs(Math.round(this.dv)).toLocaleString('it-IT', { useGrouping: 'always' }); el.className = this.dv > 0 ? 'su' : 'giu'; $('#borsa').classList.add('var');
  }
  passa(dt) { if (this.dT > 0 && (this.dT -= dt) <= 0) $('#borsa').classList.remove('var'); }
}

// veicolo che non si muove anche se si prova (contro un muro, su un cordolo), in acqua, o una barca in secca: dopo un paio di
// secondi si offre «Rimetti in strada». Si toglie quando si riparte. Col freno a mano o gas e freno insieme (sgommate) non conta.
export class Bloccato {
  constructor() { this.t = 0; this.on = false; this.g = 0; }
  via() { this.t = 0; this.on = false; }   // appena rimesso in strada: il pulsante se ne va subito
  passo(dt, car, inp, guida, nuota) {
    if (!guida) { this.t = nuota ? this.t + dt : 0; this.on = this.t > 5; return this.on; }
    if (car.S.volo) {   // un velivolo fermo coi motori su sta solo andando a regime: conta se a terra, a manetta quasi piena, non si muove per un bel po' (gt59)
      const A = car.A; if (car.sink || car.inWater > 0.4) this.t += dt * 2; else if (!car.fly && !car.S.volo.heli && A && A.lev > 0.7 && Math.abs(car.speed) < 0.7) this.t += dt * 0.5; else if (car.fly || Math.abs(car.speed) > 2.5) this.t = 0; else this.t = Math.max(0, this.t - dt * 0.4);
      this.t = Math.min(this.t, 6); if (this.t > 2.4) this.on = true; else if (this.t <= 0) this.on = false; return this.on;
    }
    const spinge = (inp.thr > 0.4) !== (inp.brk > 0.4) && !inp.hand, v = Math.abs(car.speed);
    if (car.inWater > 0.4) this.t += dt * 3; else if (spinge && v < 0.7) this.t += dt; else if (v > 2.5) this.t = 0; else if (!spinge) this.t = Math.max(0, this.t - dt * 0.4);
    this.t = Math.min(this.t, 6); if (this.t > 2.4) this.on = true; else if (this.t <= 0) this.on = false;
    return this.on;
  }
}
