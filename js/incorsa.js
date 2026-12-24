// Scendere col veicolo che va (gt63). F, SCENDI o Y funzionano sempre; il modo lo decide la velocità (numeri qui sotto):
//   fino a 15 km/h  si apre, si mette giù il piede e si corrono due passi con la velocità del veicolo (in moto e bici si frena e si scende);
//   oltre           ci si butta di lato e si rotola (js/rotola.js, che dice anche il danno: ~7 a 30 km/h, ~21 a 50, ~70 a 90, oltre 100 dai 110).
// Il giubbotto toglie solo GIUBBOTTO del danno. In mare aperto ci si tuffa. Da che parte: quella di chi guida se è libera (niente muri, pali,
// veicoli in arrivo, vuoto sotto), sennò l'altra; se sono occupate tutte e due si aspetta un attimo, e poi si esce dietro il veicolo, dove
// la strada è libera di sicuro. Il veicolo vuoto resta quello della fisica vera (js/car.js), senza nessuno ai pedali: rallenta da solo, lo
// sterzo torna dritto, urta, investe e si rovina come prima; quasi fermo, si ferma. Moto e bici vanno dritte un attimo e poi cadono.
// main.js: scendi() da toggleFoot, passo(dt) a ogni passo, guida(dt) i comandi del veicolo quando si è a piedi, passa(o) se diventa un veicolo
// lasciato (js/main.js LEFT), ferma() quando ci si risale, via() saliti, cade() se una moto urta. js/board.js: toccato() e posto().
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const CORSA = { FERMO: 0.6, PASSO: 15 / 3.6, MARE: 3, DI_LATO: 2.8, ATTESA: 1.2, ACQUA: 0.3, STACCO: 0.5 };   // m/s, m/s, m/s, m/s, s, quota del danno cadendo in acqua, s da quando si preme a quando si è fuori
export class InCorsa {
  static GIUBBOTTO = 0.25;
  constructor(H) { Object.assign(this, H); this.on = false; this.att = 0; this.st = ''; this.t = 0; this.giuT = 0; this.sg = 0; this.I = { thr: 0, brk: 0, steer: 0, hand: 1 }; this.L = []; this.bagno = false; }
  // chi gioca vuole scendere: true se ci pensa questo modulo (il veicolo si muove)
  scendi() {
    const c = this.car, v = c.speed, N = this.now(), mare = this.isSea(N.veh);
    if (this.att > 0) return true;
    if (v < (mare ? CORSA.MARE : this.isTerra(N.veh) ? 3 : CORSA.FERMO) && !(c.air && !mare)) return false;
    if (mare && c.fly) { this.flash('Prima ammara'); return true; }   // l'idrovolante non ha il paracadute
    this.att = CORSA.ATTESA; this.prova(0); return true;
  }
  prova(dt) {
    const c = this.car, N = this.now(), V = this.VEHICLES[N.veh], lancio = c.speed > CORSA.PASSO || c.air || this.isSea(N.veh) || this.isTerra(N.veh);
    this.att -= dt; let s = this.libero(1, lancio) ? 1 : this.libero(-1, lancio) ? -1 : 0;
    if (!s && this.att > 0) return;
    this.att = 0; this.bagno = false; s = s || 1; this.lato = s;
    const f = this.punto(s, V.W / 2 + 0.6, 0), st = c.steer;
    this.on = true; this.st = lancio || !V.two ? 'va' : 'frena'; this.t = 0; this.sg = clamp(-st / 0.4, -1, 1) * 0.7; this.giuT = lancio && V.two ? 0.55 + Math.random() * 0.5 : 0;
    this.aPiedi(f[0], f[1], c.y); this.BOARD.mare = this.isSea(N.veh); this.grazia(1.6);
    if (!this.BOARD.exit(f[0], f[1], lancio ? 'lancio' : 'passo', s)) { this.via(); c.u = c.v = c.r = 0; return; }
    this.tip('corsa', 'Puoi scendere anche col veicolo in corsa: sotto i 15 km/h salti giù e corri, più forte ti butti e rotoli. Più vai, più fa male: oltre i 110 difficilmente ti rialzi.', 9);
  }
  // un punto del mondo a d metri di fianco (s: +1 sinistra) e f metri avanti
  punto(s, d, f) { const c = this.car, a = Math.sin(c.yaw), b = Math.cos(c.yaw), P = this._p || (this._p = [0, 0]); P[0] = c.x + b * d * s + a * f; P[1] = c.z - a * d * s + b * f; return P; }
  // la strada di chi esce da quel lato è libera? muri e pali, veicoli (che intanto si muovono), e il suolo che ci sia
  libero(s, lancio) {
    const c = this.car, h = this.hero, V = this.VEHICLES[this.now().veh], a = Math.sin(c.yaw), b = Math.cos(c.yaw), vx = a * c.u + b * c.v, vz = b * c.u - a * c.v, lat = lancio ? CORSA.DI_LATO : 0.7, d0 = V.W / 2 + 0.55, L = this.L, mare = this.isSea(this.now().veh), T0 = CORSA.STACCO + (s < 0 && !V.two && !mare ? 0.3 : 0);   // dal lato del passeggero prima si scivola sul sedile
    h.x = c.x; h.z = c.z; h.y = c.y; this.vehBoxes(L); if (!this.now().gone) L.shift(); h.boxes.length = 0;
    for (let i = 0; i <= 7; i++) {
      const t = T0 * 0.5 + i * 0.09, q = d0 + lat * Math.max(0, t - T0), yw = c.yaw + c.r * t * 0.5, sa = Math.sin(yw) * c.u * t, ca = Math.cos(yw) * c.u * t, x = c.x + sa + b * q * s, z = c.z + ca - a * q * s;
      const yc = this.world.surfaceAt(c.x + sa, c.z + ca, h.y + 1.2); if (!mare) h.y = yc;   // la strada sale o scende
      const [px, pz] = h.pushOut(x, z); if (Math.hypot(px - x, pz - z) > 0.3) return false;
      const g = this.world.surfaceAt(x, z, yc + 1); if (!mare && (g < yc - 1.6 || g > yc + 1.2)) return false;
      for (const o of L) { const ox = x - o.x - (o.vx || 0) * t, oz = z - o.z - (o.vz || 0) * t, S = Math.sin(o.yaw), C = Math.cos(o.yaw); if (Math.abs(ox * S + oz * C) < o.L / 2 + 0.4 && Math.abs(ox * C - oz * S) < o.W / 2 + 0.4) return false; }
    }
    return true;
  }
  // all'uscita: il punto più vicino a (x, z) dove si sta davvero in piedi, dalla stessa parte dei muri del veicolo; sennò dietro
  posto(x, z) {
    const h = this.hero, c = this.car, V = this.VEHICLES[this.now().veh]; h.boxes.length = 0;
    const ok = (X, Z) => { for (let i = 1; i <= 4; i++) { const k = i / 4, qx = c.x + (X - c.x) * k, qz = c.z + (Z - c.z) * k, [px, pz] = h.pushOut(qx, qz); if (Math.hypot(px - qx, pz - qz) > 0.25) return false; } return true; };
    if (ok(x, z)) return [x, z];
    for (const [s, d, f] of [[this.lato, V.W / 2 + 0.45, 0], [-this.lato, V.W / 2 + 0.45, 0], [0, 0, -V.L / 2 - 0.6], [0, 0, -V.L / 2 - 1.4]]) { const P = this.punto(s, d, f); if (ok(P[0], P[1])) return [P[0], P[1]]; }
    return h.pushOut(c.x, c.z);
  }
  // chi si è buttato tocca terra (o acqua): v velocità orizzontale, giu quella verticale
  // dan (gt63): danno già deciso (sbalzato di sella in un urto), -1 quello della velocità
  toccato(h, v, giu, lato, dan = -1) {
    const come = dan < 0 ? 'lancio' : 'bike';
    if (h.swim) {
      this.audio.splash(Math.min(6, 2 + v * 0.2)); for (let i = 0; i < 9; i++) this.FX.spray(h.x, 0.05, h.z, h.vx * 0.2 + Math.cos(i * 0.7) * 1.8, h.vz * 0.2 + Math.sin(i * 0.7) * 1.8, Math.min(1.4, 0.5 + v * 0.05));
      const d = (dan < 0 ? this.danno(v) : dan) * CORSA.ACQUA; h.vx *= 0.25; h.vz *= 0.25; if (d > 1) this.hurt(d, come); return;
    }
    this.vehBoxes(h.boxes); this.grazia(1.2); this.audio.thud(Math.min(5, 1.2 + v * 0.12)); this.FX.dust(h.x, h.y + 0.1, h.z, h.vx * 0.05, h.vz * 0.05, 4);
    let d = h.rotola(h.vx, h.vz, lato); if (dan >= 0) { d = dan; h.rot.forte = 0.35; } if (d > 0) this.hurt(d, come); if (giu > 9.8) this.hurt(0.9 * (giu - 9.8) ** 2, 'fall');
  }
  // in aria contro qualcosa, a w m/s; quieto: il danno c'è già (sbalzato di sella)
  urtato(w, quieto) { this.audio.thud(Math.min(5, 1 + w * 0.2)); if (!quieto && w > 2.5) this.hurt(this.danno(w * 0.8), 'lancio'); }
  // chi guidava è stato sbalzato di sella: il mezzo va avanti per conto suo, su un fianco (js/main.js, fallOff)
  resta(lato) { this.on = true; this.st = 'va'; this.t = 0; this.sg = 0; this.giuT = 0; this.att = 0; this.bagno = false; this.lato = lato; this.grazia(1.6); }
  // ---- il veicolo vuoto
  passo(dt) {
    if (this.att > 0) { if (this.ST.mode === 'car') this.prova(dt); else this.att = 0; }
    if (!this.on) return; const c = this.car, N = this.now(); this.t += dt;
    if (this.ST.mode === 'car' || N.gone) { this.via(); return; }
    if (this.giuT > 0 && (this.giuT -= dt) <= 0) this.cade();
    const T = this.world.TILE, q = this.world.tiles.get(Math.floor((c.x - this.world.x0) / T) + '_' + Math.floor((c.z - this.world.z0) / T)); if (!q || !q.ready) { this.via(); c.u = c.v = c.r = 0; return; }   // fuori dal mondo caricato: lì resta
    if (N.fallen && c.speed > 3 && !c.air) { this.sc = (this.sc || 0) - dt; if (this.sc <= 0) { this.sc = 0.05; this.FX.sparks(c.x, c.y + 0.12, c.z, 3, Math.sin(c.yaw) * c.u, Math.cos(c.yaw) * c.u); } }   // striscia sul fianco
    if (c.inWater > 0.2 && !this.bagno && !this.isSea(N.veh)) { this.bagno = true; this.audio.splash(4); for (let i = 0; i < 8; i++) this.FX.spray(c.x, 0.05, c.z, Math.cos(i * 0.8) * 2.4, Math.sin(i * 0.8) * 2.4, 1.2); }
    if (c.speed < 0.35 && !c.air && this.t > 0.6) { if ((this.fermoT = (this.fermoT || 0) + dt) > 0.4) this.via(); } else this.fermoT = 0;
  }
  // i comandi: nessuno. Lo sterzo torna, e quando ormai si ferma (o dopo un bel po' in discesa) resta ferma dov'è
  guida(dt) {
    const I = this.I, c = this.car; I.thr = I.brk = 0; I.hand = 1; I.steer = 0; if (!this.on) return I;
    this.sg *= Math.exp(-1.6 * dt); I.steer = this.sg; const v = c.speed;
    if (this.st === 'frena') { I.hand = v < 1 ? 1 : 0; I.brk = v < 1 ? 0 : 0.5; return I; }   // ci si sta fermando (moto al volo, o ci si risale)
    I.hand = this.now().fallen || (v < 1.1 && this.t > 1) ? 1 : 0; if (this.t > 2) I.brk = this.t > 25 ? 0.25 : 0.05; return I;   // la marcia inserita la tiene un po'
  }
  cade() { const N = this.now(), c = this.car; if (!this.on || !N.two || N.fallen) return; this.giuT = 0; N.fallen = -this.lato * 1.42; c.r += (Math.random() - 0.5) * 1.6; this.audio.smash(4 + c.speed * 0.2, 0.05); }
  // diventa uno dei veicoli lasciati: continua con la velocità che ha
  passa(o) { const c = this.car, a = Math.sin(c.yaw), b = Math.cos(c.yaw); if (c.speed > 0.5) { o.vx = a * c.u + b * c.v; o.vz = b * c.u - a * c.v; o.w = c.r; o.corre = this.now().fallen ? 0 : 1; } this.via(); }
  ferma() { if (this.on) this.st = 'frena'; }
  via() { this.on = false; this.st = ''; this.giuT = 0; this.att = 0; }
}
