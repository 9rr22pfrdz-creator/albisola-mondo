// Il mondo del gioco visto dalla fisica nuova (js/telaio.js): quote, muri, pali, auto in sosta. Non cambia niente di js/world.js, lo interroga soltanto.
import { Telaio } from './telaio.js';
import { DATI } from './telaio_dati.js';
// un veicolo qualunque del catalogo del gioco (js/vehicles.js): i numeri del parente più stretto, con le misure e il peso suoi
const DUE = { scooter: 'zanzara', vintage: 'zanzara', maxi: 'gabbiano', naked: 'falco', sport: 'saetta', enduro: 'stambecco' };   // due ruote in sosta: senza chi guida, quindi più leggere
const PARENTE = (v) => v.two ? null : v.H > 1.95 || v.gen === 'lavoro' ? 'mulo' : v.gen === 'super' ? 'squalo' : v.gen === 'sportiva' ? 'falesia' : v.s === 'fuoristrada' || v.s === 'suv' ? 'camoscio' : v.L < 3.9 ? 'pulce' : 'ponente';
export function datiDi(v, S) {
  if (v.two) { const B = DATI[DUE[v.P.k]]; if (!B || v.bici) return null; const m = B.m - 78, q = m / B.m; return { ...B, k: v.k, m, h: B.h * 0.88, I: B.I.map((i) => i * q) }; } if (DATI[v.k]) return DATI[v.k]; const k = PARENTE(v); if (!k || !v.P || !v.P.L) return null; const B = DATI[k], P = v.P, wb = P.L - P.fa - P.ra, m = S.m || B.m, q = m / B.m, a = wb * (1 - B.davanti), b = wb * B.davanti, iz = m * a * b, W = P.W || v.W;
  const g = (r) => ({ ...r, kt: r.kt * Math.max(0.7, Math.min(2.5, q)), barra: r.barra * q, r: P.wr || r.r, m: r.m * Math.min(2.2, q) }); return { ...B, k: v.k, m, wb, W, H: v.H, tf: W - 0.27, tr: W - 0.27, I: [iz * 0.93, iz, m * (W * 0.35) ** 2], muso: a + P.fa, coda: b + P.ra, fre: B.fre.map((f) => f * q), ant: g(B.ant), post: g(B.post) };
}
const lascia = (t) => { t.aMx = t.aMy = t.aMz = 0; t.aFx = null; (t.com || (t.com = {})).gas = 0; for (const r of t.ruote) r.Tb = 60; };   // nessuno in sella: cade dove la si spinge
export class Mondo {
  constructor(world, x = {}) { this.world = world; this.vivi = []; this.extra = []; this.pezzi = []; this.auto_ = x.auto || null; this.rompi = x.rompi !== false; this.nId = 0; }
  aggiungi(t) { t.id = ++this.nId; this.vivi.push(t); return t; }
  togli(t) { const i = this.vivi.indexOf(t); if (i >= 0) this.vivi.splice(i, 1); }
  suolo(x, z, y) { let g = this.world.surfaceAt(x, z, y - 0.5, 0.5); for (const p of this.pezzi) { const q = p(x, z); if (q > g && q < y) g = q; } return g; }
  vicini(x, z, r, o) { this.world.nearColliders(x, z, r, o); for (const c of this.extra) o.push(c); return o; }
  abbatti(c, t) { if (this.rompi) this.world.smash(c.b, t.v[0], t.v[2], t.p[0], t.p[2]); else c.b.dead = true; }
  abbattiMuro(c, t) { if (this.rompi) this.world.smashWall(c, t.v[0], t.v[2]); else c.w.dead = true; }
  // un'auto in sosta toccata diventa un veicolo vero, fermo col freno a mano: chi la urta la sposta quanto è giusto
  auto(b, t) { if (b.dead || b.preso) return; b.preso = true; (this.daFare || (this.daFare = [])).push([b, t]); }
  // fra un fotogramma e l'altro: f(dati, x, z, yaw, oggetto) crea il modello; qui nasce il corpo
  sosta(dati, f) { const L = this.daFare; if (!L || !L.length) return; this.daFare = []; for (const [b] of L) { const c = b.item, D = dati(c._v); if (!D) { b.preso = false; b.car = 0; continue; } const o = this.aggiungi(new Telaio(this, D, D.due ? { caduto: 'ferma', reg: {}, att: {}, passo: lascia } : null)).metti(c[0], c[1], c[2], c._y); o.mano = true; this.world.takeParked(c); b.dead = true; if (f) f(o, c); } }
}
