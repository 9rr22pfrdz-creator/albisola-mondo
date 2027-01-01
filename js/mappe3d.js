// Le due mappe del gioco sul disegno 3D di js/mappa3d.js (gt73): la grande sulla tela del gioco (a mappa aperta la città non si disegna)
// e la minimappa tonda sotto la sua tela 2D, che resta trasparente e porta solo i segni. Qui sta solo il raccordo: quando si prepara,
// quando si ridisegna, dov'è sullo schermo. MAP (js/main.js) resta il padrone di centro e scala: x, z, s.
import { Mappa3D, Vista } from './mappa3d.js?v=gt101';

const TETTO = 2.2e6;   // pixel al massimo della mappa grande su telefoni, tablet e in qualità bassa, se il gioco non ne usa già di più: una tela smussata pesa 36 byte a pixel
const MINC = 0.78;   // minimappa inclinata: un po' meno della mappa grande (39°), la strada davanti non si schiaccia

export class Mappe3D {
  // LAV: la coda dei lavori; mini: l'elemento della minimappa; opz: { inclinata() quanto pende la mappa grande (0 dall'alto, 1 cinquanta gradi), mini3d() per la minimappa }
  constructor({ renderer, meta, V, LAV, leggera, entrabili, mini, opz }) {
    this.M = new Mappa3D({ renderer, meta, V, leggera, entrabili }); this.LAV = LAV; this.opz = opz; this.leggera = leggera; this.v = new Vista(); this.vm = new Vista(); this.v.M = this.vm.M = this.M; this.v.inc = opz.inclinata(); this.vm.inc = opz.mini3d() ? MINC : 0; this.vm.alt = 0.4;   // sulla minimappa i palazzi sono più bassi: la strada davanti deve restare scoperta
   
    this.ult = { x: 1e9, z: 0, rot: 0, s: 0, inc: 0, P: null, pos: 0 }; this.lenta = 0; this.media = 16; this.via = 0; this.aspetta = 20;
    this.el = mini; this.r = { x: 0, y: 0, d: 0, t: -1e9, cl: '' }; this.fresca = false; this.chiusa = true; this.n = -1; this.dopo = false; const mis = () => { this.r.t = -1e9; }; addEventListener('resize', mis); if (window.ResizeObserver) new ResizeObserver(mis).observe(mini);
    LAV.metti(() => this.M.compila(), 2, 'mappa3d programmi');
  }
  get pronta() { return this.M.pronta; }
  prepara(far, net, fatto) { const M = this.M; M.onpronta = fatto; M.lavoro = () => this.LAV.metti(() => M.finisci(), 2, 'mappa3d file'); M.scarica(); this.LAV.metti(() => M.prepara(far, net), 2, 'mappa3d'); }
  riprova() { if (!this.pronta) this.M.riprova(); }
  // la scheda grafica è stata tolta e ridata (sul telefono, tornando da un'altra app): le teline sono vuote, si ridisegna anche da fermi
  rifatta() { this.M.sporco = this.fresca = this.dopo = true; }
  // a mappa aperta la tela prende i pixel veri dello schermo (fino a 2 per punto, entro TETTO), anche se la qualità del gioco ne usa meno; alla chiusura torna com'era
  apri(on) { const R = this.M.R; let d = Math.min(2, window.devicePixelRatio || 1); if (this.leggera) d = Math.min(d, Math.sqrt(TETTO / (innerWidth * innerHeight))); if (on && !this.pr && R.getPixelRatio() < d) { this.pr = R.getPixelRatio(); R.setPixelRatio(d); } else if (!on && this.pr) { R.setPixelRatio(this.pr); this.pr = 0; } }
  // pendenza massima: 62 gradi da vicino; da lontano cinquanta, se no oltre i monti si vede il bordo del mondo
  limite(s) { return 1 + 0.24 * Math.max(0, Math.min(1, Math.log(s / 0.3))); }
  // ---- mappa grande. vai: MAP -> vista; torna: vista -> MAP
  vai(MAP, W, H) { const v = this.v; v.rot = MAP.rot; if (!this.pronta) v.inc = v.rot = 0; v.w = W; v.h = H; v.cx = MAP.x; v.cz = MAP.z; v.s = MAP.s; v.inc = Math.min(v.inc, this.limite(v.s)); return v.aggiorna(this.M); }
  torna(MAP) { const v = this.v, M = this.M; MAP.x = Math.min(M.x0 + M.WW, Math.max(M.x0, v.cx)); MAP.z = Math.min(M.z0 + M.HH, Math.max(M.z0, v.cz)); MAP.s = v.s; }
  zoom(MAP, W, H, f, mx, my) { this.vai(MAP, W, H).zoom(f, mx, my); this.torna(MAP); }
  trascina(MAP, W, H, x0, y0, x1, y1) { this.vai(MAP, W, H).trascina(x0, y0, x1, y1); this.torna(MAP); }
  // gira fino a rot attorno al pixel (mx, my); sposta: di tanti pixel in piano, alla stessa velocità su colline e valli (levetta)
  gira(MAP, W, H, rot, mx, my) { this.vai(MAP, W, H).zoom(1, mx, my, rot); MAP.rot = rot; this.torna(MAP); }
  sposta(MAP, W, H, dx, dy) { this.vai(MAP, W, H).sposta(dx, dy); this.torna(MAP); }
  // la pendenza scelta a mano vale subito, senza l'animazione di passo
  pende(k) { this.v.inc = this.vo = k; this.k = 0; this.da = null; }
  inquadra(MAP, W, H, P, m) { this.vai(MAP, W, H).inquadra(P, m); this.torna(MAP); }
  // una sola volta per fotogramma: chi chiede di ridisegnare di nuovo aspetta il prossimo
  tocca() { const n = this.LAV.TEMPO.n; if (this.n === n) { this.dopo = true; return false; } this.n = n; this.dopo = false; return true; }
  grande() { this.M.disegna(this.v, 0, 0); }
  // a mappa aperta, ogni fotogramma: porta avanti l'inclinazione; vero se c'è da ridisegnare
  passo(dt) { const v = this.v, vo = this.opz.inclinata(), a = Math.min(vo, this.limite(v.s)); let si = this.dopo || this.M.sporco || this.chiusa; if (v.inc !== a && vo === this.vo && !this.k) { v.inc = a; si = true; } else if (v.inc !== a) { const k = this.k = Math.min(1, (this.k || 0) + dt / 0.45); if (k >= 1) { v.inc = a; this.k = 0; } else { if (this.da === undefined || this.da === null) this.da = v.inc; v.inc = this.da + (a - this.da) * k * k * (3 - 2 * k); } if (v.inc === a) this.da = null; si = true; } this.vo = vo; this.chiusa = false; return si; }
  chiudi() { this.chiusa = true; this.apri(false); this.M.libera(); this.M.scegli(-1); }
  // ---- miniatura del menu di pausa, centrata su (x, z): disegna nel contesto 2D (già in pixel CSS, d pixel veri per punto) e torna la vista per i segni
  veduta(c, x, z, W, H, d, NAV) { const v = this.vf || (this.vf = new Vista()); v.w = W; v.h = H; v.inc = this.opz.inclinata() ? 1 : 0; v.s = v.inc ? 0.5 : 0.36; v.M = this.M; v.mira(x, z); this.M.percorso(NAV.R ? NAV.R.P : null, NAV.R ? NAV.pos : 0, NAV.dest); this.M.veduta(v, c, d); return v; }
  // ---- minimappa: segna(…) la vista (venti volte al secondo), prima() e mostra() a ogni fotogramma, prima e dopo il disegno del gioco
  // è ora di rifarla? Se il fotogramma ha già dovuto montare un pezzo di città aspetta il prossimo, al massimo tre centesimi di secondo
  ora(ritardo) { return this.LAV.TEMPO.pesante < 2.5 || ritardo > 0.03; }
  get passoMini() { return this.lenta ? 0.075 : 0.05; }
  segna(x, z, rot, span, NAV) {
    const v = this.vm, u = this.ult, P = NAV.R ? NAV.R.P : null, pos = NAV.R ? NAV.pos : 0; v.w = v.h = 200; v.cx = x; v.cz = z; v.rot = rot; v.s = 200 / span; const a = this.opz.mini3d() ? MINC : 0; v.inc += (a - v.inc) * 0.3; if (Math.abs(a - v.inc) < 0.01) v.inc = a; v.oy = v.inc * 0.2;
    const le = this.lenta > 0 && v.inc > 0; if (le !== v.lieve) { v.lieve = le; v.alt = le ? 0.1 : 0.4; u.x = 1e9; } v.aggiorna(this.M); this.M.percorso(P, pos, NAV.dest);
    if (this.M.sporco || Math.abs(x - u.x) + Math.abs(z - u.z) > 0.1 || Math.abs(rot - u.rot) > 0.002 || Math.abs(v.s - u.s) > u.s * 0.001 || v.inc !== u.inc || pos !== u.pos) { this.fresca = true; this.M.sporco = false; u.x = x; u.z = z; u.rot = rot; u.s = v.s; u.inc = v.inc; u.pos = pos; }   // da fermi non si ridisegna
  }
  // Dispositivo che non ce la fa: se per tre secondi il gioco sta sotto i 37 fotogrammi al secondo (o un quarto sotto il ritmo scelto o dato dal browser, se è più lento: a 30 fissi
  // non è fatica), la minimappa inclinata diventa leggera (palazzi a terra senza
  // pareti né bordi, telina più piccola, 13 volte al secondo). Torna piena dopo 20 s sopra i 53; se ricade, l'attesa raddoppia. La scelta nelle opzioni non cambia
  sforzo(raw) {
    if (raw > 250) return; const dt = raw / 1000, P = this.opz.atteso(); this.media += (raw - this.media) * Math.min(1, dt / 1.5);
    if (!this.lenta) { this.via = this.media > Math.max(27, P * 1.33) ? this.via + dt : 0; if (this.via > 3) { this.lenta = 1; this.via = 0; } }
    else { this.via = this.media < Math.max(19, P * 1.12) ? this.via + dt : 0; if (this.via > this.aspetta) { this.lenta = 0; this.via = 0; this.aspetta *= 2; } }
  }
  // prima della città: dov'è sullo schermo, e se è cambiata si ridisegna nella sua telina
  prima(gioco = true) {
    if (gioco) this.sforzo(this.LAV.TEMPO.raw); const r = this.r, cl = document.body.className, t = performance.now(); if (cl !== r.cl || t - r.t > 1500) { r.cl = cl; r.t = t; const b = this.el.getBoundingClientRect(), q = this.el.clientLeft; r.x = b.left + q; r.y = b.top + q; r.d = b.width - 2 * q; if (r.d > 20 && getComputedStyle(this.el).visibility === 'hidden') r.d = 0; }
    if (r.d < 20 || !this.vm.D) return; this.M.mini(this.vm, r.d, this.fresca); this.fresca = false;
  }
  // dopo la città: la telina sullo schermo
  mostra(buio = 0) { const r = this.r, t = this.M.stato.rt; if (r.d >= 20 && this.vm.D && t) this.M.riporta(t, r.x, r.y, r.d, r.d, 1, 1 - 0.18 * buio);   // di notte appena più scura: non abbaglia
  }
}
