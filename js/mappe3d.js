// Le due mappe del gioco sul disegno 3D di js/mappa3d.js (gt73): la grande sulla tela del gioco (a mappa aperta la città non si disegna)
// e la minimappa tonda sotto la sua tela 2D, che resta trasparente e porta solo i segni. Qui sta solo il raccordo: quando si prepara,
// quando si ridisegna, dov'è sullo schermo. MAP (js/main.js) resta il padrone di centro e scala: x, z, s.
import { Mappa3D, Vista } from './mappa3d.js?v=gt72';

const MINC = 0.78;   // minimappa inclinata: un po' meno della mappa grande (39°), la strada davanti non si schiaccia

export class Mappe3D {
  // LAV: la coda dei lavori; mini: l'elemento della minimappa; opz: { inclinata() per la mappa grande, mini3d() per la minimappa }
  constructor({ renderer, meta, V, LAV, leggera, entrabili, mini, opz }) {
    this.M = new Mappa3D({ renderer, meta, V, leggera, entrabili }); this.LAV = LAV; this.opz = opz; this.v = new Vista(); this.vm = new Vista(); this.v.M = this.vm.M = this.M; this.v.inc = opz.inclinata() ? 1 : 0; this.vm.inc = opz.mini3d() ? MINC : 0; this.vm.alt = 0.4;   // sulla minimappa i palazzi sono più bassi: la strada davanti deve restare scoperta
   
    this.el = mini; this.r = { x: 0, y: 0, d: 0, t: -1e9, cl: '' }; this.fresca = false; this.chiusa = true; this.n = -1; this.dopo = false; const mis = () => { this.r.t = -1e9; }; addEventListener('resize', mis); if (window.ResizeObserver) new ResizeObserver(mis).observe(mini);
    LAV.metti(() => this.M.compila(), 2, 'mappa3d programmi');
  }
  get pronta() { return this.M.pronta; }
  prepara(far, net, fatto) { this.M.onpronta = fatto; this.LAV.metti(() => this.M.prepara(far, net), 2, 'mappa3d'); }
  // a mappa aperta la tela prende i pixel veri dello schermo (fino a 2 per punto), anche se la qualità del gioco ne usa meno; alla chiusura torna com'era
  apri(on) { const R = this.M.R, d = Math.min(2, window.devicePixelRatio || 1); if (on && !this.pr && R.getPixelRatio() < d) { this.pr = R.getPixelRatio(); R.setPixelRatio(d); } else if (!on && this.pr) { R.setPixelRatio(this.pr); this.pr = 0; } }
  // ---- mappa grande. vai: MAP -> vista; torna: vista -> MAP
  vai(MAP, W, H) { const v = this.v; v.w = W; v.h = H; v.cx = MAP.x; v.cz = MAP.z; v.s = MAP.s; return v.aggiorna(this.M); }
  torna(MAP) { const v = this.v, M = this.M; MAP.x = Math.min(M.x0 + M.WW, Math.max(M.x0, v.cx)); MAP.z = Math.min(M.z0 + M.HH, Math.max(M.z0, v.cz)); MAP.s = v.s; }
  zoom(MAP, W, H, f, mx, my) { this.vai(MAP, W, H).zoom(f, mx, my); this.torna(MAP); }
  trascina(MAP, W, H, x0, y0, x1, y1) { this.vai(MAP, W, H).trascina(x0, y0, x1, y1); this.torna(MAP); }
  inquadra(MAP, W, H, P, m) { this.vai(MAP, W, H).inquadra(P, m); this.torna(MAP); }
  // una sola volta per fotogramma: chi chiede di ridisegnare di nuovo aspetta il prossimo
  tocca() { const n = this.LAV.TEMPO.n; if (this.n === n) { this.dopo = true; return false; } this.n = n; this.dopo = false; return true; }
  grande() { this.M.disegna(this.v, 0, 0); }
  // a mappa aperta, ogni fotogramma: porta avanti l'inclinazione; vero se c'è da ridisegnare
  passo(dt) { const v = this.v, a = this.opz.inclinata() ? 1 : 0; let si = this.dopo || this.M.sporco || this.chiusa; if (v.inc !== a) { const k = this.k = Math.min(1, (this.k || 0) + dt / 0.45); if (k >= 1) { v.inc = a; this.k = 0; } else { if (this.da === undefined || this.da === null) this.da = v.inc; v.inc = this.da + (a - this.da) * k * k * (3 - 2 * k); } if (v.inc === a) this.da = null; si = true; } this.chiusa = false; return si; }
  chiudi() { this.chiusa = true; this.apri(false); this.M.libera(); this.M.scegli(-1); }
  // ---- minimappa: segna(…) la vista (venti volte al secondo), mostra() a ogni fotogramma dopo il disegno del gioco
  segna(x, z, rot, span, NAV) { const v = this.vm; v.w = v.h = 200; v.cx = x; v.cz = z; v.rot = rot; v.s = 200 / span; v.oy = v.inc * 0.2; const a = this.opz.mini3d() ? MINC : 0; v.inc += (a - v.inc) * 0.3; if (Math.abs(a - v.inc) < 0.01) v.inc = a; v.aggiorna(this.M); this.fresca = true; this.M.percorso(NAV.R ? NAV.R.P : null, NAV.R ? NAV.pos : 0, NAV.dest); }
  mostra() {
    const r = this.r, cl = document.body.className, t = performance.now(); if (cl !== r.cl || t - r.t > 1500) { r.cl = cl; r.t = t; const b = this.el.getBoundingClientRect(), q = this.el.clientLeft; r.x = b.left + q; r.y = b.top + q; r.d = b.width - 2 * q; if (r.d > 20 && getComputedStyle(this.el).visibility === 'hidden') r.d = 0; }
    if (r.d < 20 || !this.vm.D) return; this.M.mini(this.vm, r.x, r.y, r.d, this.fresca); this.fresca = false;
  }
}
