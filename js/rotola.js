// Rotolata a terra (gt63): chi si butta (o è sbalzato) da un veicolo in corsa rotola con la velocità che aveva, con attrito, urti contro
// muri, arredi e veicoli, uno o più giri secondo la velocità; poi si rialza da sé, o resta giù se nel frattempo è morto.
// Uso (js/main.js):
//   new Rotola(hero);                       una volta sola, dopo aver creato l'eroe: aggiunge hero.rotola e hero.rot
//   hero.place(x, z, yaw, y);               l'eroe già a piedi, fuori dalla fiancata (almeno 0,6 m), rivolto come si vuole
//   const danno = hero.rotola(vx, vz, lato);   velocità del veicolo nel mondo (m/s); lato: +1 se è uscito a sinistra del mezzo, -1 a
//                                           destra, 0 se non conta. Torna il danno della caduta (0 sotto i 15 km/h, sui 20 a 50, più di 100 oltre i 110): NON lo
//                                           applica, lo fa chi chiama: hurtHero(danno, 'fall'). Anche mortale: il corpo finisce di rotolare e resta giù.
//   hero.rot.on                             vero finché rotola o si sta rialzando: i comandi non contano (Walker.update se ne occupa da sé)
//   hero.rot.stop()                         interrompe (teletrasporto, ripresa in auto): place() lo fa già
// Eventi in hero.events: { t: 'rotola', s: 'botto' | 'giro' | 'urto' | 'su', v, dmg } per i suoni; 'urto' porta anche il danno in più.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI2 = Math.PI * 2;
export const ROT = { MIN: 4.2, ATTR: 7.5 };   // sotto questa velocità non c'è danno; quanto frena strisciando e rotolando (m/s²)
export const dannoCaduta = (v) => (v < ROT.MIN ? 0 : 0.11 * v * v);
export class Rotola {
  constructor(hero) { this.h = hero; this.on = false; this.st = ''; this.t = 0; this.g = 0; this.N = 1; hero.rot = this; hero.rotola = (vx, vz, lato = 0) => this.via(vx, vz, lato); }
  via(vx, vz, lato = 0) {
    const h = this.h, v = Math.hypot(vx, vz); if (h.pk) h.pk.stop(); this.on = true; this.st = 'gira'; this.t = 0; this.g = 0; this.v0 = v; this.N = clamp(Math.round(v / 7), 1, 4); this.lato = lato;
    h.vx = vx; h.vz = vz; h.vy = 0; h.atk = null; h.guard = 0; h.speed = 0; h.events.push({ t: 'rotola', s: 'botto', v }); return dannoCaduta(v);
  }
  stop() { if (!this.on) return; this.on = false; this.st = ''; this.h.capriola = -1; }
  update(dt) {
    const h = this.h; if (!this.on) return false; if (h.swim) { this.stop(); return false; } this.t += dt;
    const v = Math.hypot(h.vx, h.vz), v1 = Math.max(0, v - ROT.ATTR * dt), S = v * v / (2 * ROT.ATTR); if (v > 0) { h.vx *= v1 / v; h.vz *= v1 / v; }
    const x = h.x, z = h.z, n = Math.max(1, Math.ceil(v1 * dt / 0.2)); for (let i = 0; i < n; i++) h.step(dt / n);
    const d = Math.hypot(h.x - x, h.z - z), g0 = Math.floor(this.g); if (S > 0.02) this.g = Math.min(this.N, this.g + (this.N - this.g) * Math.min(1, d / S)); if (Math.floor(this.g) !== g0) h.events.push({ t: 'rotola', s: 'giro', v: v1 });
    h.speed = v1; h.capriola = this.g % 1; if (v1 < 0.3) { h.stun = Math.max(h.stun, 0.6); this.stop(); } return true;
  }
}
