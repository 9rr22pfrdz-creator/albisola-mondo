// Prova di consumo (gt74, modalità sviluppatore): tre minuti da soli, sempre lo stesso percorso alle stesse ore, per confrontare due telefoni, due versioni o due
// scelte di grafica senza che c'entri come si gioca. Il guidatore automatico segue il navigatore coi comandi veri; ogni tappa ha un registratore suo (js/scatti.js).
// La prima e la penultima tappa sono uguali: se la seconda volta va peggio, il telefono si è scaldato e si è frenato. L'ultima dice chi è il collo: con metà
// risoluzione la scheda grafica ha un quarto del lavoro, il gioco lo stesso. La partita non ci rimette: da qui in poi non si salva più, e alla fine si ricarica.
import { Scatti } from './scatti.js?v=gt73';

const CENTRO = { x: -2690, z: 3318, a: Math.atan2(-2477 + 2690, 3149 - 3318) }, MARE = { x: -86.6, z: 547.6, a: Math.atan2(-79.1 + 86.6, 566.1 - 547.6) }, PARCO = { x: -473, z: 373, a: 0 };
const TAPPE = [   // da: dove si comincia (se manca si prosegue da lì), ora, a: dove porta il navigatore, km: velocità
  { n: 'Fermo in centro a Savona', s: 12, da: CENTRO, ora: 12 },
  { n: 'In auto in centro', s: 40, a: [-2057, 2409], km: 45 },
  { n: 'Lungomare di sera', s: 32, da: MARE, ora: 21.5, a: [300, 860], km: 45 },
  { n: 'Parcheggio pieno, urtando le auto', s: 36, da: PARCO, ora: 12, urta: true },
  { n: 'Di nuovo fermo in centro', s: 12, da: CENTRO, ora: 12 },
  { n: 'Fermo, a metà risoluzione', s: 8, meta: true },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), el = (tag, stile = '', txt) => { const e = document.createElement(tag); e.style.cssText = stile; if (txt !== undefined) e.textContent = txt; return e; }, min = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const PIENO = 'position:fixed;inset:0;z-index:40;', TASTO = 'min-height:44px;padding:0 18px;border:0;border-radius:5px;background:var(--smalto);color:var(--notte);font:600 16px/1 var(--testo)';

export class Consumo {
  // S: la modalità sviluppatore; copia(testo); fatto(testo): il resoconto, da tenere
  constructor(S, copia, fatto) { this.S = S; this.G = S.G; this.copia = copia; this.fatto = fatto; this.i = -1; this.R = []; this.tot = 0; }
  // torna un testo se adesso non si può
  via() {
    const G = this.G, W = window.__game, T = this.T = W.touch; G.salva(); const no = G.vai({ ...CENTRO, n: 'Prova di consumo' }, 'auto'); if (no) return no; G.nonSalvare();
    W.ride('maestrale'); W.teleport({ ...CENTRO, n: 'Prova di consumo' });   // la solita auto, di serie, e ci si è sopra anche partendo a piedi
    this.S.fx.ferro = true; this.S.setReg(false); W.PAD.passo = () => {}; W.lasciaTutto(); 
    const q = this.velo = el('div', PIENO + 'display:flex;align-items:flex-end;justify-content:center;padding-bottom:calc(var(--sB, 0px) + 12px)'), s = el('button', TASTO); this.scritta = s; q.append(s); s.addEventListener('click', () => this.fine(true)); for (const e of ['touchstart', 'pointerdown', 'mousedown', 'wheel']) q.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
    this.tasti = (e) => { e.stopImmediatePropagation(); if (e.code === 'Escape' && !this.finita) this.fine(true); }; for (const e of ['keydown', 'keyup']) addEventListener(e, this.tasti, true); document.body.append(q);
    try { navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* si spegnerà */ }   // nessuno tocca lo schermo per tre minuti
    this.prossima(); return '';
  }
  prossima() {
    const G = this.G, t = TAPPE[++this.i]; if (!t) { this.fine(false); return; } this.t = t; Object.assign(this.T, { gas: 0, brake: 0, slide: 0, tilt: 0, hand: 1 });   // fermi col freno a mano: il pedale, da fermi, fa retromarcia
   
    let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };   // stesso traffico, stessa gente
    if (t.da) { if (this.i) G.vai({ ...t.da, n: t.n }, 'auto'); this.S.setTempo('fermo'); G.DN.hour = t.ora; } if (t.meta) G.renderer.setPixelRatio(G.renderer.getPixelRatio() / 2);
    this.st = 'attesa'; this.tt = 0; this.bene = 0;
  }
  // a ogni fotogramma di gioco
  passo() {
    if (this.finita) return; const G = this.G, L = G.LAV, dt = Math.min(0.25, L.TEMPO.raw / 1000), t = this.t; this.tot += dt; this.tt += dt; const s = `Prova di consumo ${min(this.tot)} · Interrompi`; if (this.scritta.textContent !== s) this.scritta.textContent = s;
    if (this.st === 'attesa') {   // si parte a mondo costruito, sempre dallo stesso stato
      this.bene = this.S.attesa || G.world.pending() || G.world.buildQueue.length || L.daFare() ? 0 : this.bene + dt; if (this.bene < 1.5 && this.tt < 20) return;
      this.st = 'corsa'; this.T.hand = t.a || t.urta ? 0 : 1; this.tt = this.fermoT = this.retro = this.calls = this.tri = this.n = 0; if (t.a) this.parte(t.a); if (t.urta) this.bersagli(); this.reg = this.S.reg = new Scatti(G); return;
    }
    const I = G.contati(); this.n++; this.calls += I.calls; this.tri += I.tri; if (t.a) this.segui(t.km); else if (t.urta) this.urta(dt); if (this.tt >= t.s) { this.chiudi(); this.prossima(); }
  }
  chiudi() {
    const r = this.reg; if (!r) return; r.spegni(); this.S.reg = this.reg = null; const c = r.conti(), n = Math.max(1, this.n), v = (x) => (Math.round(x * 10) / 10).toLocaleString('it-IT');
    this.testa = this.testa || r.testa(); this.R.push([`${this.t.n}: ${v(c.al)} al secondo, in ritardo ${v(c.tardi)}%; gioco ${v(c.js)} ms, 99 su cento entro ${v(c.js99)}, ${Math.round(c.lavoro)} ms ogni secondo${c.gpu ? `; scheda ${v(c.gpu)} ms` : ''}; ${Math.round(this.calls / n)} disegni, ${Math.round(this.tri / n / 1000)} mila triangoli`, r.testo(true), this.t.n]);
  }
  // il percorso può cominciare alle spalle: ci si gira da fermi, un'inversione fra le auto in sosta non riuscirebbe sempre
  parte([x, z]) { const g = window.__game, c = this.G.car; g.navTo(x, z, 'Prova'); const q = this.punto(12); if (q) c.place(c.x, c.z, Math.atan2(q[0] - c.x, q[1] - c.z)); }
  // ---- guida: verso un punto, col gas a tratti per tenere la velocità
  verso(x, z, km) {
    const c = this.G.car, T = this.T; let e = Math.atan2(x - c.x, z - c.z) - c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); const lim = km / (1 + 2.2 * Math.abs(e)), v = Math.abs(c.kmh || 0);
    T.slide = T.tilt = clamp(-e * 1.5, -1, 1); T.slideC = 1; T.gas = v < lim ? 0.7 : 0; T.brake = v > lim + 12 ? 0.6 : 0;
    this.fermoT = v < 2 ? this.fermoT + this.G.LAV.TEMPO.raw / 1000 : 0; if (this.fermoT > 1.2) { this.retro = this.tt + 1.4; this.fermoT = 0; } if (this.tt < this.retro) { T.gas = 0; T.brake = 1; T.slide = T.tilt = -T.slide; }   // incastrati: un po' di retromarcia
  }
  // il punto del percorso a d metri da qui
  punto(d) {
    const N = window.__game.NAV, r = N.R; if (!r) return null; const P = r.P, C = r.C, s = N.pos + d; let i = 1; while (i < C.length - 1 && C[i] < s) i++;
    const q = clamp((s - C[i - 1]) / ((C[i] - C[i - 1]) || 1), 0, 1); return [P[i * 2 - 2] + (P[i * 2] - P[i * 2 - 2]) * q, P[i * 2 - 1] + (P[i * 2 + 1] - P[i * 2 - 1]) * q];
  }
  segui(km) { const T = this.T, q = this.punto(7 + this.G.car.speed * 0.55); if (q) this.verso(q[0], q[1], km); else { T.gas = T.slide = T.tilt = 0; T.brake = Math.abs(this.G.car.kmh || 0) > 3 ? 1 : 0; } }   // arrivati: fermi
  bersagli() { const W = this.G.world, c = this.G.car, L = []; for (const t of W.tiles.values()) for (const S of t.cars || []) for (const q of S.items) if (!q._gone) L.push([Math.hypot(q[0] - c.x, q[1] - c.z), q]); this.L = L.sort((a, b) => a[0] - b[0]).slice(0, 14).map((l) => l[1]); this.dove = 0; }
  urta(dt) { const c = this.G.car, q = this.L[this.dove % (this.L.length || 1)]; if (!q) return; this.dove0 = (this.dove0 || 0) + dt; this.verso(q[0], q[1], 30); if (Math.hypot(q[0] - c.x, q[1] - c.z) < 2.6 || this.dove0 > 5) { this.dove++; this.dove0 = 0; } }
  // ---- fine: il resoconto, da copiare. Di qui si esce solo ricaricando: il gioco torna com'era prima della prova
  fine(interrotta) {
    if (this.finita) return; this.finita = true; if (this.st === 'corsa') this.chiudi(); this.G.ST.paused = true; this.velo.remove();
    const G = this.G, R = this.R, testo = [`Prova di consumo in Albisola (${G.V})${interrotta ? ', interrotta' : ''}, ${new Date().toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}`, ...(this.testa || []), ...R.map((r) => r[0]), ...R.map((r) => `\n${r[2]}. ${r[1]}`)].join('\n'); this.fatto(testo);
    const D = el('div', PIENO + 'box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:calc(var(--sT, 0px) + 12px) calc(var(--sR, 0px) + 16px) calc(var(--sB, 0px) + 12px) calc(var(--sL, 0px) + 16px);background:rgba(8,18,38,.9);color:var(--smalto);font-family:var(--testo)'), t = el('textarea', 'flex:1;min-height:0;resize:none;border:0;border-radius:5px;padding:10px;font:12px/1.4 var(--cifre);background:var(--smalto);color:var(--notte);user-select:text;-webkit-user-select:text'), b = el('div', 'display:flex;gap:10px'), c = el('button', TASTO, 'Copia'), x = el('button', TASTO, 'Torna alla partita');
    t.value = testo; t.readOnly = true; c.addEventListener('click', async () => { c.textContent = (await this.copia(testo)) ? 'Copiato' : 'Copia non riuscita'; }); x.addEventListener('click', () => location.reload()); b.append(c, x); D.append(el('b', 'font:600 21px/1 var(--titoli)', interrotta ? 'Prova interrotta' : 'Prova finita'), t, b); for (const e of ['touchstart', 'pointerdown', 'mousedown', 'wheel']) D.addEventListener(e, (k) => k.stopPropagation(), { passive: true }); document.body.append(D);
  }
}
