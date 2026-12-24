// Rotolata a terra (gt63): chi si butta (o è sbalzato) da un veicolo in corsa rotola con la velocità che aveva, con attrito, urti contro
// muri, arredi e veicoli, uno o più giri secondo la velocità; poi si rialza da sé, o resta giù se nel frattempo è morto.
// Uso (js/main.js):
//   new Rotola(hero);                       una volta sola, dopo aver creato l'eroe: aggiunge hero.rotola e hero.rot
//   hero.place(x, z, yaw, y);               l'eroe già a piedi, fuori dalla fiancata (almeno 0,6 m), rivolto come si vuole: la posa di
//                                           partenza è quella che si vedeva, da lì cade e comincia a rotolare
//   const danno = hero.rotola(vx, vz, lato);   velocità del veicolo nel mondo (m/s); lato: +1 se è uscito a sinistra del mezzo, -1 a
//                                           destra (la testa sta lontana dalle ruote), 0 se non conta. Torna il danno della caduta: 0
//                                           sotto i 15 km/h, 8 a 30, 21 a 50, 54 a 80, 85 a 100, mortale oltre i 110. NON lo applica: lo fa
//                                           chi chiama, hurtHero(danno, 'fall'). Anche se è mortale: finisce di rotolare e resta giù.
//   hero.rot.on                             vero finché rotola o si sta rialzando: i comandi non contano (se ne occupa Walker.update)
//   hero.rot.stop()                         interrompe (ripresa in auto, spostamento): hero.place() lo fa già
//   hero.rot.forte                          quota del danno degli urti mentre rotola (1; meno se il danno della caduta è già stato contato)
// Eventi in hero.events, letti da js/main.js: { t: 'rotola', s: 'botto' | 'giro' | 'urto' | 'su', v }; 'urto' porta anche il danno in più (dmg).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI, giro = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const ROT = { MIN: 4.17, ATTR: 6.5, ATTRV: 0.12, SU: 1.5333 };   // sotto MIN niente danno; frenata strisciando (m/s², più ATTRV volte la velocità); durata della mossa per rialzarsi
export const dannoCaduta = (v) => (v < ROT.MIN ? 0 : 0.11 * v * v);
export class Rotola {
  // st: 'gira' rotola, 'giu' fermo a terra, 'su' si rialza. g: giri fatti (interi = sulla schiena); tc: secondi della mossa per rialzarsi;
  // molle: 0..1 si è abbandonato a terra; alto: rimbalzo; pn, rn: pendenza del suolo nel sistema dell'eroe; da: di quanto è girato l'eroe alla partenza (js/persona.js)
  constructor(hero) { this.h = hero; this.on = false; this.st = ''; this.t = 0; this.g = 0; this.N = 1; this.lat = 1; this.tc = 0; this.molle = 0; this.alto = 0; this.va = 0; this.pn = this.rn = 0; this.da = 0; this.via0 = false; this.v0 = 0; this.forte = 1; hero.rot = this; hero.rotola = (vx, vz, lato = 0) => this.via(vx, vz, lato); }
  via(vx, vz, lato = 0) {
    const h = this.h, v = Math.hypot(vx, vz); if (h.pk) h.pk.stop(); if (h.swim) return 0; let dx = vx, dz = vz; if (v < 0.5) { dx = Math.sin(h.a); dz = Math.cos(h.a); vx = dx; vz = dz; } else { dx /= v; dz /= v; }
    // rotola attorno al suo asse lungo, di traverso alla corsa: con la testa a sinistra (S) o a destra (D) della strada
    const aS = Math.atan2(-dz, dx), aD = Math.atan2(dz, -dx); this.lat = lato || (Math.abs(giro(aS - h.a)) < Math.abs(giro(aD - h.a)) ? 1 : -1); const a = this.lat > 0 ? aS : aD; this.da = giro(h.a - a); h.a = this.a = a; this.st = 'gira';
    this.on = true; this.forte = 1; this.t = 0; this.tc = 0; this.molle = 0; this.v0 = v; this.g = 0.2; this.N = this.giri(v); this.alto = 0; this.va = Math.min(2.4, 0.5 + v * 0.09); this.pn = this.rn = 0; this.via0 = true;
    h.vx = vx; h.vz = vz; h.vy = 0; h.ground = true; h.atk = null; h.guard = h.flinch = h.strafe = 0; h.arm = null; h.clip = h.mani = h.feet = null; h.stun = 0; h.capriola = -1; return dannoCaduta(v);
  }
  frena(v) { return ROT.ATTR + ROT.ATTRV * v; }
  giri(v) { const s = v * v / (2 * this.frena(v)); return clamp(Math.round(s / 3.2), 1, v > 24 ? 4 : 3); }
  stop() { if (!this.on) return; this.on = false; this.st = ''; }
  update(dt) {
    const h = this.h; if (!this.on) return false; if (h.swim) { this.stop(); return false; } this.t += dt; h.stun = Math.max(0, h.stun - dt); const E = h.events, morto = h.down > 0; h.jumpCD = 0.2; if (this.via0) { this.via0 = false; E.push({ t: 'rotola', s: 'botto', v: this.v0 }); }
    if (this.st === 'su') {
      this.molle = Math.min(1, this.molle + dt * 3); this.tc += dt * this.ritmo; h.vx = h.vz = 0; h.speed = 0; h.step(dt); this.piega(dt, clamp(1 - this.tc / 0.8, 0, 1)); if (morto || this.tc >= ROT.SU * 0.93 || !h.ground) this.stop(); return true;
    }
    // il corpo sul terreno: attrito finché tocca, in volo no; muri, arredi e veicoli lo fermano e lo rimandano un po' indietro
    this.molle = clamp(this.molle + (h.ground && this.N - this.g < 0.13 ? dt * 2.6 : -dt * 4), 0, 1); const v = Math.hypot(h.vx, h.vz), a = this.frena(v), v1 = h.ground ? Math.max(0, v - a * dt) : v, S = v * v / (2 * a); if (v > 1e-3) { h.vx *= v1 / v; h.vz *= v1 / v; } const x = h.x, z = h.z, n = Math.max(1, Math.ceil(v1 * dt / 0.18)); for (let i = 0; i < n; i++) h.step(dt / n); if (h.swim) { this.stop(); return true; }
    const rx = (h.x - x) / dt, rz = (h.z - z) / dt, px = h.vx - rx, pz = h.vz - rz, vn = Math.hypot(px, pz), d = Math.hypot(h.x - x, h.z - z);
    if (this.st === 'gira') {
      if (vn > 1.2 && vn > v1 * 0.15) { h.vx = rx - px * 0.22; h.vz = rz - pz * 0.22; const w = Math.min(vn, v1), s = Math.hypot(h.vx, h.vz); if (w > 2.5) E.push({ t: 'rotola', s: 'urto', v: w, dmg: dannoCaduta(w * 0.8) * this.forte }); this.N = Math.max(Math.ceil(this.g + 0.15), Math.min(this.N, Math.ceil(this.g + s * s / (2 * a) / 2.5))); }
      const g0 = Math.floor(this.g * 2 + 0.5); this.g = Math.min(this.N, this.g + (h.ground ? Math.min((this.N - this.g) * Math.min(1, S > 0.004 ? d / S : 1), Math.max(2.4, v1 * 0.5) * dt) : dt * 1.1)); if (!h.ground && this.g >= this.N) this.N++;
      if (h.ground && v1 > 1 && Math.floor(this.g * 2 + 0.5) !== g0) { this.va = Math.min(1.5, v1 * 0.085); E.push({ t: 'rotola', s: 'giro', v: v1 }); }   // sulla spalla: un piccolo rimbalzo
      h.a = this.a + 0.16 * Math.sin(this.g * PI) * Math.sin(this.g * 4.3) * clamp(v1 / 6, 0, 1);
    }
    this.va -= 11 * dt; this.alto += this.va * dt; if (this.alto < 0) { this.alto = 0; this.va = 0; } this.piega(dt, 1); h.speed = Math.hypot(h.vx, h.vz);
    if (this.st === 'gira' && h.ground && v1 < 0.35) { this.st = 'giu'; this.t = 0; this.N = Math.max(0, Math.round(this.g)); h.vx = h.vz = 0; }
    if (this.st === 'giu' && this.g !== this.N) this.g += clamp(this.N - this.g, -2.4 * dt, 2.4 * dt);   // fermato a metà giro (un muro, un'auto): si lascia andare sulla schiena, dalla parte più vicina, senza scatti
    else if (this.st === 'giu' && !morto && h.ground && this.t > 0.08 + clamp((this.v0 - 7) / 16, 0, 1) * 0.9) { this.st = 'su'; this.tc = 0; this.ritmo = 1.45 - 0.35 * clamp((this.v0 - 6) / 14, 0, 1); E.push({ t: 'rotola', s: 'su', v: 0 }); }
    return true;
  }
  // il corpo steso segue la pendenza, k quanto
  piega(dt, k) {
    const h = this.h, s = Math.sin(h.a), c = Math.cos(h.a), f = (x, z) => h.surf(h.x + x, h.z + z), q = Math.min(1, dt * 12); let p = 0, r = 0; if (h.ground && k > 0) { p = clamp((f(s * 0.6, c * 0.6) - f(-s * 0.6, -c * 0.6)) / 1.2, -0.7, 0.7); r = clamp((f(c * 0.35, -s * 0.35) - f(-c * 0.35, s * 0.35)) / 0.7, -0.7, 0.7); }
    this.pn += (-Math.atan(p) * k - this.pn) * q; this.rn += (Math.atan(r) * k - this.rn) * q;
  }
}
