// Strumenti alla guida (gt58): velocità, contagiri con la zona rossa, marcia, pressione del turbo e bombola del NOS.
// Una lastra sola disegnata su un canvas alla misura vera dello schermo (nitida anche sui telefoni densi) e solo quando qualcosa
// cambia: i valori si arrotondano a quello che si vede, e se il disegno sarebbe uguale non si rifà.
// Varianti: bici (barra della velocità, niente giri né marcia), scooter col variatore (niente marcia), barca (nodi, avanti o indietro),
// velivoli (gt59: la barra è la manetta o i giri del rotore, la quota sta al posto della marcia, lo stallo in rosso).
const SM = '#f3f1ea', SP = 'rgba(243,241,234,.7)', OFF = 'rgba(243,241,234,.2)', RED = '#ff5038', CIELO = '#8fb9ff', BLU = '#2d63d6', VERDE = '#5fd08a', LAS = 'rgba(8,18,38,.66)';
const F = "'GT Cifre','Arial Narrow',system-ui,sans-serif", N = 26;   // tacche della barra dei giri

export class Strumenti {
  constructor(cv) {
    this.cv = cv; this.c = cv.getContext('2d'); this.w = this.h = 0; this.key = ''; this.on = true;
    const mis = () => {   // la misura si legge quando cambia, non a ogni fotogramma
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(3, window.devicePixelRatio || 1); if (!w || !h) return;
      if (w !== this.w || h !== this.h || d !== this.d) { this.w = w; this.h = h; this.d = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); this.key = ''; }
    };
    if (window.ResizeObserver) new ResizeObserver(mis).observe(cv); addEventListener('resize', mis); mis();
    if (document.fonts) document.fonts.load('700 40px "GT Cifre"').then(() => { this.key = ''; }).catch(() => {});
  }
  // rec: la barra è il recupero di un'elettrica, ev: la bombola è lo spunto
  // s: { vel, uni, giri 0..1, rosso 0..1, marcia, sotto, cambia, turbo (null o 0..1), nos (null o 0..1), spinge, bici }
  draw(s) {
    if (!this.w) return;
    const n = Math.round(s.giri * N), tb = s.turbo == null ? -1 : Math.round(s.turbo * 24), nb = s.nos == null ? -1 : Math.round(s.nos * 40);
    const key = [s.vel, s.uni, n, Math.round(s.rosso * N), s.marcia, s.sotto, s.cambia ? 1 : 0, tb, nb, s.spinge ? 1 : 0, s.male ? 1 : 0, s.rec ? 1 : 0, s.fari || 0].join();
    if (key === this.key) return; this.key = key;
    const c = this.c, W = this.w, H = this.h, u = H / 84, big = u > 1.3; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, W, H);
    const px = (v, min = 11) => Math.max(min, v * u), extra = tb >= 0 || nb >= 0, y0 = extra ? 0 : 12 * u;
    c.fillStyle = LAS; c.beginPath(); if (c.roundRect) c.roundRect(0, y0, W, H - y0, 7); else c.rect(0, y0, W, H - y0); c.fill();
    // giri: tacche che crescono verso la zona rossa (sempre in vista, anche spenta)
    const m = 8 * u, gw = (W - m * 2) / N, base = y0 + 27 * u, red = Math.round(s.rosso * N);
    for (let i = 0; i < N; i++) {
      const h = (7 + 13 * (i / (N - 1)) ** 1.5) * u, hot = !s.bici && i >= red;
      c.fillStyle = i < n ? (hot ? RED : s.rec ? VERDE : SM) : hot ? 'rgba(255,80,56,.38)' : OFF; c.fillRect(m + i * gw, base - h, Math.max(1.5, gw - 1.6 * Math.min(u, 1.4)), h);
    }
    // velocità
    const y1 = y0 + 62 * u, xv = m + (big ? 62 : 65) * u; c.textBaseline = 'alphabetic'; c.fillStyle = SM;
    // in volo l'unità sta sotto il numero, come «quota» sotto i metri: accanto non c'è posto per tutti e due (gt59)
    c.textAlign = 'right'; c.font = `700 ${(s.alta ? 37 : 40) * u}px ${F}`; c.fillText(String(s.vel), xv, y1 - (s.alta ? 5 : 0) * u);
    c.textAlign = s.alta ? 'right' : 'left'; c.font = `600 ${px(big || s.alta ? 10 : 12.5)}px ${F}`; c.fillStyle = SP; c.fillText(s.uni, s.alta ? xv : xv + 4 * u, y1 + (s.alta ? (big ? 5 : 6) * u : 0));
    // spia dei fari sopra l'unità: verde e raggi in giù gli anabbaglianti, blu e raggi dritti gli abbaglianti (come nelle auto vere)
    if (s.fari && !s.alta) {
      const x = xv + 13.5 * u, y = y0 + 40 * u, k = 1.15 * u, g = s.fari === 1 ? 2.2 : 0; c.strokeStyle = c.fillStyle = s.fari === 1 ? VERDE : '#4d8dff'; c.lineWidth = 1.5 * k; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y - 5 * k); c.quadraticCurveTo(x + 9 * k, y - 4 * k, x + 9 * k, y); c.quadraticCurveTo(x + 9 * k, y + 4 * k, x, y + 5 * k); c.closePath(); c.fill();
      c.beginPath(); for (const q of [-4, 0, 4]) { c.moveTo(x - 2.5 * k, y + q * k); c.lineTo(x - 9 * k, y + (q + g) * k); } c.stroke();
    }
    // marcia (o verso, o quota)
    if (s.marcia !== '') {
      c.textAlign = 'right'; const xr = W - m, len = String(s.marcia).length;
      c.font = `700 ${(s.alta ? 27 : len > 3 ? 21 : 31) * u}px ${F}`; if (s.alta) { const w = c.measureText(s.marcia).width, p = xr - xv - 7 * u; if (w > p) c.font = `700 ${27 * u * p / w}px ${F}`; } c.fillStyle = s.cambia ? CIELO : SM; c.fillText(s.marcia, xr, y1 - (s.sotto ? 5 : 0) * u);
      if (s.sotto) { c.font = `600 ${px(10)}px ${F}`; c.fillStyle = s.male ? RED : SP; c.fillText(s.sotto, xr, y1 + (big ? 5 : 6) * u); }
    }
    // turbo e NOS, se montati: due barre sotto, ciascuna metà della larghezza (o tutta, se c'è solo una)
    if (extra) {
      const L = []; if (tb >= 0) L.push(['TURBO', tb / 24, SM]); if (nb >= 0) L.push([s.ev ? 'SPUNTO' : 'NOS', nb / 40, s.spinge ? CIELO : BLU]);
      const g = 9 * u, bw = (W - m * 2 - g * (L.length - 1)) / L.length, y = H - 7 * u;
      c.textAlign = 'left'; c.font = `700 ${px(9.5)}px ${F}`;
      L.forEach(([t, v, col], i) => {
        const x = m + i * (bw + g), tw = c.measureText(t).width + 4 * u; c.fillStyle = SM; c.fillText(t, x, y);
        c.fillStyle = OFF; c.fillRect(x + tw, y - 7 * u, bw - tw, 6 * u); c.fillStyle = col; c.fillRect(x + tw, y - 7 * u, (bw - tw) * v, 6 * u);
      });
    }
  }
}

// i valori da mostrare, dal veicolo (js/car.js); alt: quota dell'idrovolante. Turbo e NOS solo se il veicolo li ha montati
const cl = (v) => Math.max(0, Math.min(1, v || 0));
export function letture(car, alt) {
  const S = car.S, sea = S.boat, lim = S.limiter + 200, R = {};
  R.bici = !!S.pedal; R.uni = sea ? 'nodi' : 'km/h'; R.vel = Math.round(sea ? Math.abs(car.u) * 1.944 : car.kmh);
  R.giri = S.pedal ? cl(car.kmh / 50) : cl(car.rpm / lim); R.rosso = S.pedal ? 1 : S.redline / lim;
  R.cambia = car.shiftT > 0; R.sotto = ''; R.marcia = '';
  if (S.volo) {   // velivoli: manetta (o giri del rotore), quota; la zona rossa è il postbruciatore del caccia
    const A = car.A, h = S.volo.heli; R.giri = A ? cl(h ? A.spool * (0.7 + 0.3 * A.lev) : A.lev) : 0; R.rosso = S.volo.jet ? 0.93 : 1; R.cambia = false; R.alta = true; R.marcia = alt() + ' m';
    R.male = !!A && car.fly && !h && A.stall > 0.5; R.sotto = R.male ? 'stallo' : car.fly ? 'quota' : A && A.wet ? 'acqua' : 'a terra';
  }
  else if (sea) { R.marcia = car.gear === -1 ? 'R' : 'A'; R.sotto = car.gear === -1 ? 'retro' : 'avanti'; }
  else if (!S.pedal && !S.cvt) { R.marcia = car.gear === -1 ? 'R' : car.gear === 0 ? 'N' : String(car.gear); R.sotto = car.auto ? 'auto' : 'man.'; }
  if (S.ev) {   // elettriche (gt65): niente marce né giri. La barra è la potenza che il motore dà, verde quando recupera; accanto quanti kW sono
    const kW = Math.round((car.pot || 0) / 2) * 2; R.rec = kW < 0; R.giri = cl(Math.abs(kW) / S.ev.P); R.rosso = 1; R.cambia = false; R.ev = true;
    R.marcia = car.gear === -1 ? 'R' : String(kW).replace('-', '−'); R.sotto = car.gear === -1 ? 'retro' : 'kW';
  }
  R.turbo = S.turbo ? cl(car.boost) : null; R.nos = S.nos ? cl(car.nosK ?? 1) : null; R.spinge = !!car.nosOn;
  return R;
}
