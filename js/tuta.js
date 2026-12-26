// Tuta alare (gt71): si compra una volta, le ali si aprono e si chiudono in caduta libera, prima della vela.
// js/para.js, finché aperte è true, chiama passo() al posto della caduta di sempre; ad ali chiuse la caduta è quella di prima, tale e quale.
//
// Il volo: portanza e resistenza vere, sul vettore velocità. La levetta di lato inclina (e la virata la fa la portanza inclinata), avanti toglie portanza e si
// picchia, indietro la aumenta: la velocità presa in picchiata si ritrova tutta nella richiamata. A tirare troppo a lungo si rallenta e le ali smettono di
// reggere (stallo): ci vuole muso giù e velocità. Prima di mollare le ali fremono (fre). Nessun aiuto: né vicino a terra, né contro i palazzi. La posa è in js/lancio.js, le ali di stoffa in js/ali.js.
import { Stoffa } from './ali.js?v=gt71';
import { Corpo } from './lancio.js?v=gt71';
const G = 9.81, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// v0: velocità a levetta ferma (m/s); cd0, cdi: resistenza della sagoma e delle ali (planata = 1 / (cd0 + cdi) a levetta ferma); max: portanza massima rispetto a
// quella di crociera; phi: inclinazione massima; vs: sotto questa velocità, tirando, si stalla; carico: accelerazione massima delle ali (g); apre, chiude: secondi
export const ALI = { v0: 42, cd0: 0.145, cdi: 0.170, picchia: 0.15, max: 1.95, phi: 1.17, vs: 23, carico: 3.8, apre: 0.75, chiude: 0.4, prezzo: 2900 };
const L = [], bordo = (x, z, r) => { let b = 1e9; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) { const ax = r[j], az = r[j + 1], dx = r[i] - ax, dz = r[i + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = ax + dx * t - x, pz = az + dz * t - z, d = px * px + pz * pz; if (d < b) b = d; } return Math.sqrt(b); };   // distanza da una pianta
export class Tuta {
  static ramo = 'tuta'; static base = { ha: 0, tinta: 0, lung: 0, raso: 0, vel: 0 }; static pronta = true;   // lung, raso: metri della planata più lunga e di quella più lunga rasente; vel: km/h
  constructor(H) { this.H = H; this.aperte = false; this.volo = false; this.detto = false; this.azzera(); this.stoffa = H.scene && H.HERO ? new Stoffa(H, this) : null; }   // volo: in questo lancio le ali si sono aperte almeno una volta
  azzera() { this.ap = this.vis = 0; this.v = 0; this.phi = 0; this.tira = 0; this.st = this.fre = 0; this.gam = 1.5; this.car = 1; this.vic = 0; this.lato = 0; this.met = this.ras = this.rasM = this.vmax = 0; this.tv = 0; }
  get ha() { return !!(this.pronta && this.R && this.R.ha); }
  via() { this.aperte = this.volo = this.detto = false; this.azzera(); }   // un lancio nuovo, o finito male
  tasto() {   // E, il tasto del controller o ALI: torna true se è cambiato qualcosa
    const P = this.H.VOL && this.H.VOL.para; if (!this.ha || !P || !P.on || P.fase) return false;
    this.aperte = !this.aperte; this.tv = 0; if (this.aperte) { this.volo = true; this.tira = 0; this.phi = 0; } const a = this.H.audio; if (a && a.whoosh) a.whoosh(this.aperte ? 0.8 : 0.4); return true;
  }
  fronde(l) { this.st = Math.min(1, this.st + 0.45); this.phi += l > 0 ? -0.5 : 0.5; }   // un ramo preso con un'ala: si perde l'assetto per un momento
  // in negozio (js/clothes.js): chi la guarda se la vede addosso, in piedi a braccia aperte con le ali che si tendono. i: il colore; -1: basta
  prova(i) {
    const s = this.stoffa, h = this.H.hero; if (!s || !s.mesh || !(i >= 0) && !this.pv) return;
    if (!(i >= 0)) { this.pv = false; if (h.lancio === this.pc) h.lancio = null; s.mesh.visible = false; this.azzera(); return; }
    s.tinta(i); if (this.pv) return; this.pv = true; this.azzera(); this.v = 7; this.car = 0.2; s.mesh.visible = true;
    this.pc = this.pc || new Corpo({ stato: 'prova', vx: 0, vy: 0, vz: 0, ha: 0, fase: 0, t: 9, ta: 0, ts: 0, e: 0, u: 0, k: 0, br: 0, roll: 0, pit: 0, suolo: 9, guarda: 0, alzo: 0, pend: 0, su: 0, urto: 0, passa: (dt) => { this.vis = Math.min(1, this.vis + dt / 0.9); s.t += dt; s.sporco = true; } }); this.pc.via(); h.lancio = this.pc;
  }
  passo(P, dt, ix, iy, h, w) {   // aggiorna P.vx, P.vy, P.vz (m/s) e P.ha (rotta): spostamento e urti li fa para.js
    this.tv += dt; this.phi += (ix * ALI.phi - this.phi) * Math.min(1, dt * 4.4); this.tira += (-iy - this.tira) * Math.min(1, dt * (iy > 0 ? 3.6 : 4.2)); this.ap = Math.min(1, this.ap + dt / ALI.apre);
    const n = Math.max(1, Math.ceil(dt * 120)), d = dt / n, ap = this.ap * this.ap * (3 - 2 * this.ap), T = this.tira, cb = Math.cos(this.phi), sb = Math.sin(this.phi), giu = Math.max(0, -T), su = Math.max(0, T);
    // tirando la portanza sale fino a un massimo, e proprio in fondo cala; in curva le ali lavorano un po' di più da sole (se no si scenderebbe a vite)
    const c0 = T < 0 ? 1 - giu * (1.6 - 0.74 * sst(0.7, 1.2, this.gam)) : 1 + (ALI.max - 1) * Math.sin(Math.min(1, su / 0.82) * Math.PI / 2) - 0.32 * sst(0.82, 1, su), cg = 1 + 0.78 * (1 / cb - 1);
    let vx = P.vx, vy = P.vy, vz = P.vz, ha = P.ha, car = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.hypot(vx, vy, vz) || 1e-3, tx = vx / v, ty = vy / v, tz = vz / v, vh = Math.hypot(vx, vz);
      // stallo: lenti e tirando le ali mollano; tornano a reggere con la velocità e la levetta non più tirata
      const s = T > 0.35 && v < ALI.vs + 6.6 * T ? 2.4 : v > ALI.vs + 2 && T < 0.3 ? -1.9 : v > ALI.vs + 12 ? -1.2 : 0; this.st = clamp(this.st + s * d, 0, 1);
      const q = 0.955 * G * (v / ALI.v0) ** 2, r = 1 - 0.78 * this.st, c = c0 * cg * r, L = Math.min(ALI.carico * G, q * c) * ap, D = q * ((ALI.cd0 + ALI.cdi * c0 * c0 * cg * r + ALI.picchia * giu + 0.35 * this.st + 0.16 * sst(0.8, 1, su)) * ap + 0.56 * (1 - ap));
      // su: perpendicolare alla velocità, nel piano verticale della rotta (cadendo a piombo è in avanti); la portanza sta lì, inclinata di phi verso dove si vira
      const sn = Math.sin(ha), cs = Math.cos(ha); let ux = -ty * sn, uy = tz * cs + tx * sn, uz = -ty * cs; const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
      let rx = -cs, ry = 0, rz = sn; const k = rx * tx + rz * tz; rx -= tx * k; ry -= ty * k; rz -= tz * k; const m = Math.hypot(rx, ry, rz) || 1;
      vx += (L * (ux * cb + rx / m * sb) - D * tx) * d; vy += (L * (uy * cb + ry / m * sb) - D * ty - G) * d; vz += (L * (uz * cb + rz / m * sb) - D * tz) * d; car += L / G / n;
      const a = Math.atan2(vx, vz) - ha, k2 = sst(3, 14, vh); ha += (a - 2 * Math.PI * Math.round(a / (2 * Math.PI))) * Math.min(1, d * 9 * k2) - sb * 1.5 * (1 - k2) * d;
    }
    P.vx = vx; P.vy = vy; P.vz = vz; P.ha = ha; this.car += (car - this.car) * Math.min(1, dt * 5); this.gam = Math.atan2(-vy, Math.hypot(vx, vz));
  }
  // vic: 0 lontani da tutto, 1 a due metri (suolo, tetti, pareti di fianco, chiome); palazzi e alberi attorno si guardano dodici volte al secondo. Intanto si contano i metri
  vicino(dt, P) {
    const h = this.H.hero; let t = 0;
    if (this.aperte && P.on && !P.fase) {
      if ((this.lt = (this.lt || 0) - dt) <= 0) { this.lt = 0.08; this.lato = 99; if (P.suolo < 110) { L.length = 0; for (const c of this.H.world.nearColliders(h.x, h.z, 14, L)) if (c.r && c.y1 !== undefined && c.y1 > h.y - 2 && !(c.y0 > h.y + 3)) this.lato = Math.min(this.lato, bordo(h.x, h.z, c.r)); else if (c.c && c.b && c.b.mode === 'topple' && c.b.len > 3.5 && c.y0 !== undefined) this.lato = Math.min(this.lato, Math.hypot(Math.max(0, h.y - c.y0 - c.b.len), Math.max(0, Math.hypot(h.x - c.c[0], h.z - c.c[1]) - c.b.len * 0.24))); } }
      const m = Math.min(P.suolo, this.lato), d = Math.hypot(P.vx, P.vz) * dt; t = 1 - sst(2, 26, m); this.met += d; if (this.tv > 1.5) this.vmax = Math.max(this.vmax, this.v); if (m < 10) this.rasM = Math.max(this.rasM, this.ras += d); else if (m > 16) this.ras = 0;
    }
    this.vic += (t - this.vic) * Math.min(1, dt * (t > this.vic ? 9 : 3));
  }
  // arrivati: i record valgono solo per chi lo può raccontare. La riga di lato dice quanto si è planato
  atterrato(f) {
    const R = this.R, m = Math.round(this.met), r = Math.round(this.rasM), v = Math.round(this.vmax * 3.6), L = []; if (!this.volo) { if (!this.ha && f.vela && !f.morto) this.H.help.tip('tutadove', `Nei negozi di articoli sportivi c'è la tuta alare (${ALI.prezzo.toLocaleString('it-IT', { useGrouping: 'always' })} €): chi ce l'ha, prima del paracadute, plana.`, 9); return; }
    if (f.morto || m < 60) return; const n = R.lung || R.raso; if (m > R.lung) { R.lung = m; if (n) L.push('record'); } if (r > R.raso) { R.raso = r; if (n && r > 40 && !L.length) L.push('record rasente'); } if (v > R.vel) R.vel = v;
    this.H.flash(`Planata di ${m.toLocaleString('it-IT', { useGrouping: 'always' })} m` + (r > 40 ? `, ${r.toLocaleString('it-IT', { useGrouping: 'always' })} rasente` : '') + (L.length ? ': ' + L[0] : '')); this.H.salva();
  }
  pagina() {
    const R = this.R, q = [['Planata più lunga', R.lung, 2000, 'm'], ['Tratto rasente più lungo (sotto i 10 m)', R.raso, 400, 'm'], ['Velocità massima', R.vel, 220, 'km/h']], F = (v) => v.toLocaleString('it-IT', { useGrouping: 'always' });
    return { t: 'Tuta alare', ico: 'ali', n: q.filter((x) => x[1] >= x[2]).length, tot: 3, cosa: 'Traguardi', d: R.ha ? `Lanciati da un velivolo e apri le ali. Traguardi: ${F(2000)} m di planata, 400 m rasente tetti e colline, 220 km/h.` : `Si compra nei negozi di articoli sportivi e da montagna: ${F(ALI.prezzo)} €.`, righe: q.map(([n, v, t, u]) => [n, v ? F(v) + ' ' + u : 'Ancora niente', v >= t]) };
  }
  // ogni fotogramma (js/sfide.js), dopo la fisica: la stoffa, il vestito, quanto si è vicini a qualcosa
  update(dt, S) {
    const s = this.stoffa; if (!this.ha || !s) return; const P = this.H.VOL.para, on = P.on; if (S.dead || S.salto) this.via_ = true;
    if (!on && !P.stato) {
      if (s.mesh.visible) { s.mesh.visible = false; this.H.HM.helmet(false); this.azzera(); }
      if (S.aria === 'volo') { if ((this.att = (this.att || 0) + dt) > 3) { this.att = 0; s.prepara(); } }   // la tuta è pronta prima di buttarsi
      else if (s.prima && (S.mode === 'car' || !S.can || this.via_ && !S.dead)) s.spoglia(); if (!S.dead) this.via_ = false; return;   // la si toglie dove non si vede: in macchina, in un locale, dietro un menu, dal pronto soccorso
    }
    if (!s.mesh.visible) { s.tinta(this.R.tinta | 0); s.veste(); this.via_ = false; this.H.HM.helmet(true); s.mesh.visible = true; } else if (!on) { const B = this.H.HM.body(); if (B && !B.helm) this.H.HM.helmet(true); }   // chi si schianta il casco ce l'ha ancora in testa
    const a = this.aperte && on && !P.fase ? this.ap : 0; this.vis += clamp(a - this.vis, -dt / ALI.chiude, dt / (ALI.apre * 0.6)); this.v = Math.hypot(P.vx, P.vy, P.vz); this.fre = a * clamp((ALI.vs + 11 - this.v) / 7, 0, 1) * clamp(this.tira * 1.4, 0, 1) * (1 - this.st); s.t += dt; s.sporco = true;
    if (on && !P.fase && P.t > 0.7 && !this.detto) { this.detto = true; this.H.help.tip('tuta', this.H.isTouch ? 'Tuta alare: ALI apre e chiude le ali. La levetta di lato inclina e vira, avanti è picchiata, indietro tira su; a tirare troppo si stalla. APRI apre il paracadute.' : 'Tuta alare: E apre e chiude le ali. A e D inclinano e virano, W picchiata, S tira su; a tirare troppo si stalla. F o Spazio aprono il paracadute.', 10, { first: true, ok: () => P.on && !P.fase }); }
    this.vicino(dt, P);
    if (!this.aperte) { const q = Math.min(1, dt * 5); this.phi -= this.phi * q; this.tira -= this.tira * q; this.st -= this.st * q; }
  }
}
