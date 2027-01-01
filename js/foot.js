// A piedi: il personaggio (modello e animazione) e la sua fisica.
// Cammina, corre, scatta finché ha fiato, salta, nuota; urta palazzi, pilastri, muri, alberi, arredi e veicoli; passa sotto
// i portici e i corpi sospesi; sale i gradini bassi (cordoli, marciapiedi) e non le pareti; cade dai bordi alti.
import * as THREE from 'three';
import { polyPush } from './car.js?v=gt100';
import { dress } from './wear.js?v=gt100';
import { PERSONA, Body } from './persona.js?v=gt100';
import { spingi, gira, stima, CARICA } from './andatura.js?v=gt100';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = 0.3;                     // raggio del corpo
// armi a due mani: g = impugnatura puntata, c = abbassata (nel busto, senza torsione), s = mano d'appoggio rispetto all'impugnatura, tw = torsione del busto
const LONG = {
  smg: { g: [-0.25, 0.3, 0.28], c: [-0.08, -0.02, 0.2], s: [0, -0.01, 0.2], tw: -0.7 },
  shotgun: { g: [-0.24, 0.28, 0.24], c: [-0.08, -0.02, 0.17], s: [0, 0.04, 0.3], tw: -0.85 },
  rocket: { g: [-0.2, 0.34, 0.2], c: [-0.1, -0.02, 0.18], s: [0, -0.02, 0.26], tw: -0.55 },   // in spalla: il tubo poggia sulla spalla destra
};
// (gt60) corsa e scatto più svelti del vero: i posti sono a grandezza naturale e a piedi ci si deve divertire (prima 4.3 e 7.0)
export const FOOT = { WALK: 1.8, RUN: 5.5, SPRINT: 9.3, SWIM: 1.7, SWIMF: 2.9, JUMP: 5.0, GRAV: 13.5, STEP: 0.55, WATER: -1.15, FLOAT: -1.28 };
const F_SU = FOOT.STEP + 0.05;

export class Walker {
  constructor(world) {
    this.w = world; this.x = this.y = this.z = 0; this.vx = this.vz = this.vy = 0; this.a = 0;
    this.ground = true; this.swim = false; this.stamina = 1; this.tired = false; this.rest = 0; this.stun = 0;
    this.speed = 0; this.ph = 0; this.airT = 0; this.sprinting = false; this.events = []; this.boxes = []; this.jumpCD = 0;
    this.va = 0; this.pn = 0; this.fisso = 0; this.carica = 0; this.salta = 0; this.terra = 0; this.stN = 0;   // inerzia, inversione, salto (js/andatura.js, gt63)
  }
  // pk (gt60, js/parkour.js, solo il protagonista): si sta in piedi anche su tetti, veicoli, cassonetti, e si scavalca
  surf(x, z) {
    let g = this.w.surfaceAt(x, z, this.y - 0.6); if (!this.pk) return g;
    if (g < this.y - 0.5 && !this.swim) { const t = this.w.groundAt(x, z); if (t - g > 2.6 && this.y > t - 0.5) g = t; }   // sul prato sopra una galleria poco profonda: si sta sul terreno, non si sprofonda fino all'asfalto di sotto
    else if (g > this.y + 1.05) { const s = this.w.surfaceAt(x, z, g - 3.1); if (s < this.y + F_SU) g = s; }   // di fianco a una galleria che corre più in alto del terreno: il suo impalcato non è il suolo di chi sta sotto
    if (g < this.y - 0.6 && !this.swim) g = this.ciglio(x, z, g);
    return this.pk.piano(x, z, g);
  }
  // fra il bordo di un impalcato e il suo parapetto può restare una striscia senza piano (fino a 70 cm): il piano arriva fino al
  // parapetto, purché sia dalla parte di chi cammina; se no correndo contro la ringhiera di un viadotto si cadeva di sotto (gt60)
  ciglio(x, z, g) {
    for (const c of this.w.nearColliders(x, z, 0.8, [], true)) {
      if (!c.seg || c.h === undefined || (c.w && c.w.dead)) continue; const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const b = c.ya + (c.yb - c.ya) * t, nx = x - s[0] - dx * t, nz = z - s[1] - dz * t, d = Math.hypot(nx, nz); if (d > 0.8 || d < 0.05 || b < g + 0.6 || b > this.y + 0.3 || b < this.y - 1.6) continue;
      const k = 0.85 / d; if (Math.abs(this.w.surfaceAt(x - nx + nx * k, z - nz + nz * k, b - 0.6) - b) < 0.3) return b;
    }
    return g;
  }
  place(x, z, a, yHint) {
    if (this.pk) this.pk.stop(); if (this.rot) this.rot.stop();
    this.x = x; this.z = z; this.a = a; this.vx = this.vz = this.vy = 0; this.speed = 0; this.ground = true; this.swim = false; this.stun = 0; this.va = this.pn = this.carica = this.salta = 0;
    this.y = this.w.surfaceAt(x, z, yHint === undefined ? 1e9 : yHint + 0.4);
    if (this.y < FOOT.WATER) { this.swim = true; this.ground = false; this.y = FOOT.FLOAT; }
  }
  // dove il corpo (cerchio di raggio R) può stare: lo spinge fuori da tutto ciò che è solido
  pushOut(nx, nz) {
    const y = this.y, near = this.w.nearColliders(nx, nz, 1.6, [], true), pk = this.pk && this.pk.attivo ? this.pk : null;
    for (let it = 0; it < 2; it++) {
      for (const c of near) {
        if (pk && !c.r && pk.sopra(c, nx, nz, y)) continue;               // i piedi sono già sopra la sua cima vera
        if (c.r) {
          if (pk && c.par) { const p = pk.parapetto(c, nx, nz); if (p) { [nx, nz] = p; continue; } }   // in piedi su un tetto piano: il parapetto tiene
          // sul terreno vale anche il tetto (falda che spunta a monte); su ponti e viadotti solo la gronda
          if (c.y1 !== undefined && (c.y1 < y + 0.3 || c.yt < y + 0.3) && !(c.yr > y + 0.3 && y < this.w.groundAt(nx, nz) + 0.6)) continue;
          if (c.y0 !== undefined && c.y0 > y + 2.0) continue;            // corpo sospeso: portico, passaggio, palazzo sopra una galleria
          const r = polyPush(nx, nz, R, c.r); if (r) { nx += r[0] * r[2]; nz += r[1] * r[2]; }
        } else if (c.c) {
          if (c.veh || (c.b && c.b.dead)) continue;   // i veicoli lasciati in giro sono già tra gli ingombri (boxes)
          if (c.y1 !== undefined && c.y1 < y + 0.3) continue;            // pilone sotto l'impalcato su cui cammino
          if (c.y0 === undefined) c.y0 = this.w.groundAt(c.c[0], c.c[1]);
          if (c.y0 > y + 2.5 || (c.b && y > c.y0 + 1.6)) continue;
          const dx = nx - c.c[0], dz = nz - c.c[1], d = Math.hypot(dx, dz) || 1e-3, m = R + Math.min(c.c[2], 1.2);
          if (d < m) { nx += dx / d * (m - d); nz += dz / d * (m - d); }
        } else if (c.seg) {
          const s = c.seg, dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, t = clamp(((nx - s[0]) * dx + (nz - s[1]) * dz) / L2, 0, 1), yc = pk && c.h !== undefined ? c.ya + (c.yb - c.ya) * t : c.y;   // yc: il piede del muro lì accanto, non quello del capo più basso (in salita ci si passava attraverso, gt60)
          if (y > yc + Math.max(2.5, pk ? c.h || 0 : 0) || y < yc - 2.3) continue;
          if (c.w) { if (c.w.dead) continue; if (y > yc + (c.h || c.w.h || 1) - 0.12) continue; }   // muretto saltato
          const px = s[0] + dx * t, pz = s[1] + dz * t, ex = nx - px, ez = nz - pz, d = Math.hypot(ex, ez) || 1e-3, m = R + (pk ? clamp((c.hw || 0) - 0.08, 0.08, 0.4) : 0.08);   // siepi e muri spessi: il corpo resta fuori dalla loro faccia (gt60)
          if (d < m) {
            // resto dal lato da cui arrivo (il muro non si attraversa nemmeno a scatti)
            const side = (this.x - px) * ex + (this.z - pz) * ez;
            if (side >= 0) { nx += ex / d * (m - d); nz += ez / d * (m - d); } else { nx -= ex / d * (m + d); nz -= ez / d * (m + d); }
          }
        }
      }
      for (const b of this.boxes) {                                       // veicoli: scatole orientate
        if (Math.abs(b.y - y) > 2.2 || (pk && pk.sopraV(b, nx, nz, y))) continue;
        const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = nx - b.x, dz = nz - b.z, lf = dx * s + dz * c, ls = dx * c - dz * s;
        const hl = b.L / 2 + R, hw = b.W / 2 + R; if (Math.abs(lf) >= hl || Math.abs(ls) >= hw) continue;
        const pf = hl - Math.abs(lf), ps = hw - Math.abs(ls);
        if (pf < ps) { const k = Math.sign(lf || 1) * pf; nx += s * k; nz += c * k; } else { const k = Math.sign(ls || 1) * ps; nx += c * k; nz -= s * k; }
      }
    }
    return [nx, nz];
  }
  // il centro del corpo è dentro un palazzo solido a questa quota? (stesse eccezioni di pushOut)
  murato(x, z) {
    const y = this.y, pk = this.pk && this.pk.attivo ? this.pk : null;
    for (const c of this.w.nearColliders(x, z, 0.1, [], true)) {
      const r = c.r; if (!r || (pk && c.par)) continue;
      if (c.y1 !== undefined && (c.y1 < y + 0.3 || c.yt < y + 0.3) && !(c.yr > y + 0.3 && y < this.w.groundAt(x, z) + 0.6)) continue;
      if (c.y0 !== undefined && c.y0 > y + 2.0) continue;
      let k = false; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) k = !k;
      if (k) return true;
    }
    return false;
  }
  // sopra i piedi c'è un piano g più alto di un gradino (impalcato, molo, volta di una galleria): se sotto ce n'è un altro il suolo è
  // quello, a terra e in volo; se no g (il terreno sale davvero: ci si torna sopra)
  sotto(x, z, g) { for (const q of [this.y - 1.7, g - 3.1]) { const s = this.w.surfaceAt(x, z, q); if (s <= this.y + 0.05) return s; } return g; }   // 3,1: una galleria si «vede» da tre metri sotto
  // stretto fra due solidi (l'intercapedine fra un palazzo e un muro): si va verso (ax, az), o lungo un solo asse, purché non si finisca
  // più a ridosso di adesso; se no in una fessura più stretta del corpo si restava fermi per sempre (gt60)
  libero(ax, az) {
    const x = this.x, z = this.z, stretto = (a, b) => { const p = this.pushOut(a, b); return Math.hypot(p[0] - a, p[1] - b); }, m = Math.max(0.02, stretto(x, z));
    for (const [a, b] of Math.abs(ax - x) > Math.abs(az - z) ? [[ax, az], [ax, z], [x, az]] : [[ax, az], [x, az], [ax, z]]) if ((a !== x || b !== z) && !this.murato(a, b) && stretto(a, b) <= m) return [a, b];
    return null;
  }
  // prova a spostarsi in (nx, nz): restituisce la quota del suolo lì, o NaN se è una parete o un gradino troppo alto
  tryMove(nx, nz, lim) {
    const g = this.surf(nx, nz); if (g - this.y > lim) return NaN;
    const dx = nx - this.x, dz = nz - this.z, d = Math.hypot(dx, dz);
    if (this.ground && d > 1e-4) { const k = 0.45 / d, g2 = this.surf(this.x + dx * k, this.z + dz * k); if (g2 - this.y > 0.62 && g2 > g) return NaN; }   // pendio troppo ripido
    return g;
  }
  // inp = { mx, mz: direzione voluta nel mondo (lunghezza 0..1), sprint, walk, jump }
  update(dt, inp) {
    this.events.length = 0;
    if (this.rot && this.rot.update(dt)) { this.va = this.pn = this.carica = this.salta = 0; return; }   // rotolata a terra (js/rotola.js, gt63)
    if (this.pk && this.pk.update(dt, inp)) { this.va = this.pn = this.carica = this.salta = 0; return; }                       // parkour: la mossa guida il corpo
    let mx = inp.mx || 0, mz = inp.mz || 0, L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; L = 1; }
    if (this.stun > 0) { this.stun -= dt; L = 0; }
    if (this.jumpCD > 0) this.jumpCD -= dt;
    // andatura
    let vmax = 0; this.sprinting = false;
    if (L > 0.08) {
      const wantSprint = inp.sprint && !this.tired && L > 0.6;
      if (this.swim) { vmax = wantSprint ? FOOT.SWIMF : FOOT.SWIM; this.sprinting = wantSprint; }
      else if (wantSprint) { vmax = FOOT.SPRINT; this.sprinting = true; }
      else vmax = (L < 0.62 || inp.walk) ? FOOT.WALK * Math.min(1, L / 0.6) : FOOT.RUN;
      if (this.fisso > 0 && this.guard > 0.5 && vmax > 2.8 && !this.swim) { const c = clamp(((mx * Math.sin(this.a) + mz * Math.cos(this.a)) / L + 0.1) / 0.8, 0, 1); vmax = 2.8 + (vmax - 2.8) * c; }   // in guardia, girati verso qualcuno (gt63): di lato e all'indietro ci si sposta a passi svelti, avanti si corre
      if (!this.swim && this.ground) {
        if (this.y < -0.2) { const k = clamp((-this.y - 0.2) / 0.9, 0, 1); vmax *= 1 - 0.55 * k; if (k > 0.4) this.sprinting = false; }   // nell'acqua bassa si arranca
        const ux = mx / L, uz = mz / L, sl = (this.surf(this.x + ux * 0.45, this.z + uz * 0.45) - this.y) / 0.45;
        if (sl > 0.3) vmax *= clamp(1.18 - sl * 0.6, 0.4, 1);            // in salita si rallenta
      }
    }
    // fiato
    if (this.sprinting && (this.speed > 2 || this.swim)) {
      this.stamina -= dt / (this.swim ? 24 : 22); this.rest = 0.5;   // fiato (gt60): 22 s di scatto (circa 200 m), 24 di nuoto veloce
      if (this.stamina <= 0) { this.stamina = 0; this.tired = true; this.events.push({ t: 'tired' }); }
    } else { this.rest -= dt; if (this.rest <= 0) this.stamina = Math.min(1, this.stamina + dt / 4.5); if (this.tired && this.stamina > 0.25) this.tired = false; }   // si riprende in 4 s e mezzo
    // velocità orizzontale: a terra con l'inerzia (js/andatura.js), in acqua e in aria come viene
    if (this.ground && !this.swim) spingi(this, dt, L > 0.08 ? L : 0, mx, mz, vmax, inp);
    else {
      this.pn = 0; const tvx = L > 0.08 ? mx / L * vmax : 0, tvz = L > 0.08 ? mz / L * vmax : 0, acc = (this.swim ? 6 : 4) * dt; let dvx = tvx - this.vx, dvz = tvz - this.vz; const dl = Math.hypot(dvx, dvz); if (dl > acc) { dvx *= acc / dl; dvz *= acc / dl; }
      this.vx += dvx; this.vz += dvz;
    }
    // salto: di corsa si stacca subito, da fermi ci si piega un attimo
    if (this.ground) this.salta = 0;
    if (inp.jump && this.ground && !this.swim && this.jumpCD <= 0 && this.y > -0.7) { this.jumpCD = 0.35; if (Math.hypot(this.vx, this.vz) < 1.2) this.carica = CARICA; else this.stacca(); }
    else if (this.carica > 0) { this.carica -= dt; if (!this.ground || this.swim || this.stun > 0) this.carica = 0; else if (this.carica <= 0) { this.carica = 0; this.stacca(); } }
    // spostamento a piccoli passi (mai più di 20 cm per volta: niente muri attraversati; in aria mai più di un sessantesimo di secondo: il salto è alto uguale anche a 30 fotogrammi, gt74)
    const dist = Math.hypot(this.vx, this.vz) * dt, ns = Math.max(1, Math.ceil(dist / 0.2), this.ground ? 0 : Math.ceil(dt * 60 - 0.1)), h = dt / ns, x0 = this.x, z0 = this.z;
    for (let k = 0; k < ns; k++) this.step(h);
    if (this.pk) for (const e of this.events) if (e.t === 'land') { this.pk.atterra(e.v, inp); break; }
    const real = Math.hypot(this.x - x0, this.z - z0) / dt;
    this.speed += (real - this.speed) * Math.min(1, dt * 14);
    const want = Math.hypot(this.vx, this.vz);
    if (want > 0.6 && real < want * 0.5) { const kk = Math.max(0.3, real / want); this.vx *= kk; this.vz *= kk; }   // contro un muro non si accumula velocità
    // orientamento: verso dove va, con la sua inerzia
    if (this.swim || !this.ground) { this.va = 0; if (L > 0.08) { let da = Math.atan2(mx, mz) - this.a; da -= 2 * Math.PI * Math.round(da / (2 * Math.PI)); this.a += da * Math.min(1, dt * (this.swim ? 4 : 5)); } } else gira(this, dt, L, mx, mz);
    if (!this.ground && !this.swim) stima(this, dt, FOOT.GRAV);
    // passo dell'animazione: avanza con la strada fatta
    this.ph += this.speed * dt * (this.swim ? 2.6 : this.speed > 6.8 ? 1.5 : this.speed > 2.6 ? 2.05 : 3.3);
  }
  stacca() { this.vy = this.salta = FOOT.JUMP; this.ground = false; this.airT = 0; this.stN = 0; this.terra = 2 * FOOT.JUMP / FOOT.GRAV; this.events.push({ t: 'jump' }); }
  step(h) {
    const F = FOOT;
    const ax = this.x + this.vx * h, az = this.z + this.vz * h; let [nx, nz] = this.pushOut(ax, az);
    if (this.pk) { const d = Math.hypot(nx - ax, nz - az), m = 0.12 + Math.hypot(ax - this.x, az - this.z); if (d > m) { nx = ax + (nx - ax) * m / d; nz = az + (nz - az) * m / d; } }   // scendendo di fianco a un'auto o a un muro si scivola fuori, senza scatti (gt60)
    // negli angoli fra due palazzi la spinta dell'uno porta dentro l'altro: lì ci si ferma, dentro non si entra (gt60)
    if ((nx !== ax || nz !== az) && this.murato(nx, nz) && !this.murato(this.x, this.z)) {
      const p = this.libero(ax, az); if (p) [nx, nz] = p; else { nx = this.x; nz = this.z; } this.vx *= 0.3; this.vz *= 0.3;
    }
    if (this.swim) {
      for (const p of this.w.piersNear(nx, nz, R)) {                     // banchine e moli sono pieni anche sott'acqua: ci si ferma contro, non si nuota lì sotto (gt60)
        if (p.top < this.y + 1) continue; const r = polyPush(nx, nz, R, p.r); if (r && r[2] < 0.8) { nx += r[0] * r[2]; nz += r[1] * r[2]; this.events.push({ t: 'quay', h: p.top - this.y }); }
      }
      const g = this.surf(nx, nz);
      if (g > F.WATER + 0.07) {                                          // tocco il fondo: esco dall'acqua camminando
        if (g - this.y > 2.2) { nx = this.x; nz = this.z; this.events.push({ t: 'quay', h: g - this.y }); }   // scogliera o banchina alta: non si sale
        else {                                                           // spiaggia, oppure un bordo basso (fino a un metro sull'acqua) su cui ci si issa
          const climb = g - this.y > 1.35; this.swim = false; this.ground = true; this.y = g; this.vy = 0;
          if (climb) { this.stun = 0.7; this.vx = this.vz = 0; }
          this.events.push({ t: 'out', climb });
        }
      } else this.y += (F.FLOAT - this.y) * Math.min(1, h * 6);
      this.x = nx; this.z = nz; return;
    }
    if (this.ground) {
      let g = this.tryMove(nx, nz, F.STEP);
      if (Number.isNaN(g)) {                                             // bloccato: scivolo lungo l'ostacolo, un asse alla volta
        const gx = this.tryMove(nx, this.z, F.STEP), gz = this.tryMove(this.x, nz, F.STEP);
        if (!Number.isNaN(gx) && (Number.isNaN(gz) || Math.abs(nx - this.x) >= Math.abs(nz - this.z))) { nz = this.z; g = gx; this.vz *= 0.5; }
        else if (!Number.isNaN(gz)) { nx = this.x; g = gz; this.vx *= 0.5; }
        else { nx = this.x; nz = this.z; g = this.surf(nx, nz); if (g - this.y > F_SU) g = this.sotto(nx, nz, g); this.vx *= 0.3; this.vz *= 0.3; }
      }
      this.x = nx; this.z = nz;
      if (g < this.y - 0.6) { this.ground = false; this.vy = 0; this.airT = 0; }   // oltre il bordo: si cade
      else this.y = Math.max(this.y - 9 * h, g);                          // i piccoli dislivelli in discesa si seguono senza scatti
      if (this.ground && this.y < F.WATER && g < F.WATER) { this.ground = false; this.swim = true; this.events.push({ t: 'splash', v: 1 }); }
      return;
    }
    // in aria
    this.airT += h; this.vy -= F.GRAV * h; let ny = this.y + this.vy * h;
    let g = this.surf(nx, nz);
    if (g - Math.max(ny, this.y) > 0.3) { nx = this.x; nz = this.z; g = this.surf(nx, nz); this.vx *= 0.4; this.vz *= 0.4; }   // contro un bordo più alto dei piedi
    if (g - this.y > 0.45) { const s = this.sotto(nx, nz, g); if (s < g) { g = s; ny = Math.min(ny, this.y); this.vy = Math.min(this.vy, 0); } }   // testata: non ci si ritrova di sopra (gt60)
    this.x = nx; this.z = nz;
    if (ny <= g) {
      if (g < F.WATER) {                                                  // in acqua
        if (ny <= F.FLOAT) { this.swim = true; this.y = F.FLOAT - Math.min(0.5, -this.vy * 0.05); this.events.push({ t: 'splash', v: -this.vy }); this.vy = 0; this.vx *= 0.4; this.vz *= 0.4; }
        else this.y = ny;
        return;
      }
      this.y = g; this.ground = true; const v = -this.vy; this.vy = 0;
      if (this.airT > 0.12) this.events.push({ t: 'land', v });
      if (v > 9.5) { this.stun = Math.min(1.1, (v - 9.5) * 0.12 + 0.35); this.vx *= 0.2; this.vz *= 0.2; }    // caduta lunga: ci si ferma un attimo
    } else {
      this.y = ny;
      if (g < F.WATER && ny <= F.FLOAT) { this.swim = true; this.y = F.FLOAT - Math.min(0.5, -this.vy * 0.05); this.events.push({ t: 'splash', v: -this.vy }); this.vy = 0; this.vx *= 0.4; this.vz *= 0.4; }
    }
  }
}

// ---------------------------------------------------------------- modello
// Figura a blocchi con gomiti e ginocchia; guarda verso +z. pose() la anima da uno stato del Walker.
// Con rig = true non crea mesh: ogni pezzo è un segnaposto (userData.g geometria condivisa, userData.s colore: pelle,
// maglia, maniche, avambracci, pantaloni, cosce, polpacci, scarpe, capelli…) che la folla (js/peds.js) disegna a istanze.
const GC = new Map(), gc = (k, f) => { let g = GC.get(k); if (!g) GC.set(k, (g = f())); return g; };
const bx = (w, h, d) => gc(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
export function makeHero(colors = {}, rig = false) {
  const C = Object.assign({ skin: '#dcb18e', shirt: '#2f6db5', pants: '#2b3140', shoe: '#eeeeea', hair: '#3a2a20' }, colors);
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const M = rig ? null : { skin: mat(C.skin), shirt: mat(C.shirt), pants: mat(C.pants), shoe: mat(C.shoe), hair: mat(C.hair) };
  if (M) Object.assign(M, { sleeve: mat(C.shirt), fore: mat(C.skin), thigh: mat(C.pants), shin: mat(C.pants) });   // separati: l'aspetto (setLook) li colora uno per uno
  const parts = [];
  const part = (geo, m, x, y, z) => {
    if (rig) { const o = new THREE.Object3D(); o.position.set(x, y, z); o.userData.g = geo; o.userData.s = m; parts.push(o); return o; }
    const o = new THREE.Mesh(geo, typeof m === 'string' ? M[m] : m); o.position.set(x, y, z); o.castShadow = true; o.userData.s = m; return o;
  };
  const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  const chest = new THREE.Group(); chest.position.y = 0.1; hips.add(chest);
  const hipM = part(bx(0.36, 0.2, 0.21), 'pants', 0, 0.02, 0); hips.add(hipM);
  const chestM = part(bx(0.42, 0.44, 0.23), 'shirt', 0, 0.24, 0); chest.add(chestM);
  const head = new THREE.Group(); head.position.set(0, 0.5, 0); chest.add(head);
  head.add(part(gc('neck', () => new THREE.CylinderGeometry(0.05, 0.055, 0.08, 8)), 'skin', 0, 0.02, 0));
  const skull = part(gc('skull', () => new THREE.SphereGeometry(0.118, 12, 10)), 'skin', 0, 0.17, 0.005); skull.scale.set(0.95, 1.12, 1); head.add(skull);
  // capelli: nel rig una calotta; nel modello vero un gruppo con taglio, cappello e occhiali (js/wear.js), che il casco nasconde
  const hair = rig ? part(gc('hair', () => new THREE.SphereGeometry(0.124, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)), 'hair', 0, 0.185, -0.012) : new THREE.Group(); if (rig) hair.scale.set(0.97, 1.1, 1.03); head.add(hair);
  const limb = (parent, x, y, w1, l1, m1, w2, l2, m2, end) => {
    const a = new THREE.Group(); a.position.set(x, y, 0); parent.add(a); a.add(part(bx(w1, l1, w1), m1, 0, -l1 / 2, 0));
    const b = new THREE.Group(); b.position.y = -l1; a.add(b); b.add(part(bx(w2, l2, w2), m2, 0, -l2 / 2, 0)); end(b, l2);
    return [a, b];
  };
  const hand = (b, l) => b.add(part(bx(0.075, 0.1, 0.09), 'skin', 0, -l - 0.04, 0));
  const shoe = (b, l) => b.add(part(bx(0.115, 0.09, 0.27), 'shoe', 0, -l - 0.035, 0.055));
  const J = { root, hips, chest, head, hipM, chestM, hair };
  J.gun = new THREE.Object3D(); chest.add(J.gun);   // armi lunghe (a due mani): la posa le mette davanti al fianco
  // casco (solo in sella)
  const helmet = new THREE.Group(); head.add(helmet); helmet.visible = false;
  if (!rig) {
    helmet.add(part(new THREE.SphereGeometry(0.15, 12, 10), mat(C.helmet || '#e8e8e4'), 0, 0.17, 0.0));
    helmet.add(part(new THREE.BoxGeometry(0.2, 0.07, 0.03), mat('#101215'), 0, 0.17, 0.14));
  }
  [J.la, J.lf] = limb(chest, -0.255, 0.43, 0.1, 0.29, 'sleeve', 0.085, 0.26, 'fore', hand);
  [J.ra, J.rf] = limb(chest, 0.255, 0.43, 0.1, 0.29, 'sleeve', 0.085, 0.26, 'fore', hand);
  J.hand = new THREE.Object3D(); J.hand.position.y = -0.3; J.lf.add(J.hand);   // pistola e mazza: nel pugno del braccio armato
  [J.ll, J.lk] = limb(hips, -0.1, -0.02, 0.15, 0.44, 'thigh', 0.125, 0.4, 'shin', shoe);
  [J.rl, J.rk] = limb(hips, 0.1, -0.02, 0.15, 0.44, 'thigh', 0.125, 0.4, 'shin', shoe);
  if (rig) {   // pezzi che solo alcuni pedoni hanno (la folla nasconde quelli che non servono)
    J.x = {
      hairL: part(bx(0.25, 0.3, 0.09), 'hair', 0, 0.1, -0.1),                                                    // capelli lunghi dietro
      skirt: part(gc('skirt', () => new THREE.CylinderGeometry(0.2, 0.29, 0.4, 10, 1, true)), 'skirtC', 0, -0.17, 0),   // gonna
      cap: part(gc('cap', () => new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)), 'capC', 0, 0.2, 0),
      brim: part(bx(0.2, 0.02, 0.12), 'capC', 0, 0.21, 0.13),
      bag: part(bx(0.07, 0.24, 0.3), 'bagC', 0.27, -0.12, 0),                                                    // borsa a tracolla
      pack: part(bx(0.3, 0.36, 0.14), 'bagC', 0, 0.26, -0.18),                                                   // zaino
      helm: part(gc('helm', () => new THREE.SphereGeometry(0.15, 12, 10)), 'helmC', 0, 0.17, 0),                 // casco (chi scende dallo scooter)
      visor: part(bx(0.2, 0.07, 0.03), 'visorC', 0, 0.17, 0.14),
    };
    head.add(J.x.hairL, J.x.cap, J.x.brim, J.x.helm, J.x.visor); hips.add(J.x.skirt, J.x.bag); chest.add(J.x.pack);
  }
  // ---- arma in mano. w.arm = { k: tipo, aim: 0 abbassata … 1 puntata, p: alzo della mira (rad), kick: rinculo 0..1 }
  // Pistola, mazza, granata e molotov nel pugno del braccio armato (J.la); mitraglietta, fucile a pompa e lanciarazzi a due mani,
  // il busto girato di traverso: J.gun li regge e le braccia ci arrivano da sole (cinematica inversa a due ossa).
  // A.th: lancio in corso (0..1): carica dietro la testa, poi il braccio va avanti e l'oggetto parte a metà.
  function armPose(T, A, w) {
    const k = clamp(A.aim, 0, 1), kick = A.kick || 0, p = A.p || 0;
    if (A.k === 'bat') {
      if (!(w.atk && w.atk.n === 3) && k > 0) { T.la = -0.35 + T.la * 0.3 + (-2.2 + 0.35) * k; T.lf = -1.05 - 0.55 * k; T.lz = -0.12 - 0.3 * k; T.chestZ = -0.3 * k; return; }   // mirando: mazza sulla spalla, pronta
      if (w.atk && w.atk.n === 3) {   // colpo di mazza: carica dietro la spalla, poi giù di traverso
        const u = w.atk.u, back = u < 0.38 ? Math.sin(u / 0.38 * Math.PI / 2) : Math.max(0, 1 - (u - 0.38) / 0.14), hit = u < 0.38 ? 0 : u < 0.6 ? (u - 0.38) / 0.22 : Math.max(0, 1 - (u - 0.6) / 0.4);
        T.la = -0.4 - 2.3 * back - 1.0 * hit; T.lf = -1.6 * back - 0.25 * hit; T.lz = -0.3 * back + 0.35 * hit; T.chestZ = -0.75 * back + 0.7 * hit; T.lean = 0.05 + 0.25 * hit;
        T.ra = -0.5 * hit; T.rf = -0.6; T.head = 0.05;
      } else { T.la = -0.35 + T.la * 0.3; T.lf = -1.05; T.lz = -0.12; }
      return;
    }
    if (A.k === 'grenade' || A.k === 'molotov') {
      const u = A.th || 0;
      if (!u) {   // in mano; mirando, pronta al lancio: il braccio alzato accanto all'orecchio, l'altro teso verso il bersaglio
        const m = (a, b) => a + (b - a) * k;
        T.la = m(-0.28 + T.la * 0.3, -2.1 - p * 0.5); T.lf = m(-0.75, -1.7); T.lz = m(-0.1, -0.28); T.chestZ = m(T.chestZ, -0.3);
        T.ra = m(T.ra, -1.25 - p); T.rf = m(T.rf, -0.25); T.head = m(T.head, 0.02); return;
      }
      const back = u < 0.4 ? Math.sin(u / 0.4 * Math.PI / 2) : Math.max(0, 1 - (u - 0.4) / 0.14), fw = u < 0.4 ? 0 : u < 0.62 ? (u - 0.4) / 0.22 : Math.max(0, 1 - (u - 0.62) / 0.38);
      T.la = -0.3 - 3.0 * back - 1.25 * fw; T.lf = -1.75 * back - 0.15 * fw; T.lz = -0.3 * back - 0.1 * fw; T.chestZ = -0.55 * back + 0.5 * fw;
      T.lean += 0.2 * fw - 0.08 * back; T.ra = -0.7 * back - 0.25 * fw; T.rf = -0.5; T.head = 0.05 - 0.1 * back;
      return;
    }
    if (A.k === 'pistol') {   // un braccio: lungo il lato quando è giù, teso verso il bersaglio quando spara
      const ca = -0.22 + T.la * 0.3, cf = -0.55;
      T.la = ca + (-(Math.PI / 2) - p - T.lean - ca - 0.35 * kick) * k; T.lf = cf + (-0.05 - 0.3 * kick - cf) * k;
      T.chestZ = T.chestZ * (1 - k) + 0.18 * k; T.lz = -0.08 * (1 - k) - 0.2 * k; T.head = T.head * (1 - k) + 0.04 * k;
      return;
    }
    const L = LONG[A.k]; if (!L) return;
    const tw = L.tw, ct = Math.cos(-tw), st = Math.sin(-tw);
    // posizione e orientamento dell'arma nel busto (senza torsione), poi riportati nel busto girato
    const gx = L.c[0] + (L.g[0] - L.c[0]) * k, gy = L.c[1] + (L.g[1] - L.c[1]) * k, gz = L.c[2] + (L.g[2] - L.c[2]) * k - 0.05 * kick;
    const pitch = 0.6 * (1 - k) - (p + T.lean) * k - 0.12 * kick, yaw = 0.42 * (1 - k);
    const sp = Math.sin(pitch), cp = Math.cos(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
    const fwd = (x, y, z) => { const y1 = y * cp - z * sp, z1 = y * sp + z * cp; return [gx + x * cy + z1 * sy, gy + y1, gz - x * sy + z1 * cy]; };   // punto dell'arma nel busto
    const loc = (v) => [v[0] * ct + v[2] * st, v[1], -v[0] * st + v[2] * ct];
    const g = loc([gx, gy, gz]); J.gun.position.set(g[0], g[1], g[2]); J.gun.rotation.set(pitch, yaw - tw, 0, 'YXZ');
    T.chestZ = tw; T.head = T.head * 0.5 - 0.06 * k;
    const a = ik(-0.255, loc(fwd(0, -0.02, 0))), b = ik(0.255, loc(fwd(L.s[0], L.s[1], L.s[2])));
    T.la = a[0]; T.lz = a[1]; T.lf = a[2]; T.ra = b[0]; T.rz = b[1]; T.rf = b[2];
  }
  // due ossa (braccio 0.29, avambraccio fino al pugno 0.30) dalla spalla (sx, 0.43, 0) al punto t del busto:
  // [rotazione x della spalla, rotazione z della spalla, gomito]
  function ik(sx, t) {
    const A1 = 0.29, B1 = 0.3; let vx = t[0] - sx, vy = t[1] - 0.43, vz = t[2];
    const L0 = Math.hypot(vx, vy, vz) || 1e-3, d = clamp(L0, 0.1, A1 + B1 - 0.003); vx *= d / L0; vy *= d / L0; vz *= d / L0;
    const be = -(Math.PI - Math.acos(clamp((A1 * A1 + B1 * B1 - d * d) / (2 * A1 * B1), -1, 1)));
    const qy = -A1 - B1 * Math.cos(be), qz = -B1 * Math.sin(be);
    const ph = Math.asin(clamp(-vx / qy, -1, 1)), y1 = qy * Math.cos(ph);
    return [Math.atan2(vz, vy) - Math.atan2(qz, y1), ph, be];
  }
  // in ginocchio (gamba destra a terra, sinistra avanti col piede piatto) o accovacciato; le mani lavorano davanti, in basso
  function kneelPose(w, dt) {
    const k = w.kneel, t = (w.kt = (w.kt || 0) + dt);
    if (k === 3) { const L = 0.62; return { lean: L, hy: 0.5, head: 0.15, chestZ: 0, la: -0.55 - L, ra: -0.55 - L, lf: -0.35, rf: -0.35, az: 0.22, ll: -1.55 - L, rl: -1.45 - L, lk: 2.25, rk: 2.15 }; }
    const cpr = k === 2 ? Math.max(0, Math.sin(t * 11.3)) : 0, L = k === 2 ? 0.62 + 0.1 * cpr : k === 4 ? 0.5 : 0.42, hy = 0.52 - 0.025 * cpr;
    const T = { lean: L, hy, head: 0.3 - 0.1 * cpr, chestZ: 0, ll: -1.33 - L, lk: 1.38, rl: 0.22 - L, rk: 1.32, az: 0.12 };
    if (k === 2) { T.la = T.ra = -0.42 - L; T.lf = T.rf = -0.06; T.az = 0.04; }   // braccia tese, una mano sull'altra
    else if (k === 4) { T.la = T.ra = -0.55 - L; T.lf = T.rf = -0.5; T.az = 0.3; }   // le mani ai lati della testa
    else { const g = Math.sin(t * 1.7), h = Math.sin(t * 2.6 + 1); T.la = -0.5 - L + 0.12 * g; T.ra = -0.38 - L + 0.1 * h; T.lf = -0.55 + 0.25 * g; T.rf = -0.75 - 0.2 * h; T.head = 0.38; }   // guarda, tocca, controlla
    return T;
  }
  const cur = {};   // angoli correnti (si avvicinano a quelli voluti: niente scatti tra un movimento e l'altro)
  const set = (k, v, r) => { cur[k] = cur[k] === undefined ? v : cur[k] + (v - cur[k]) * r; return cur[k]; };
  // clip animata (salire e scendere dai veicoli, strattoni, pugni a chi è in sella): w.clip(w, dt, ik) restituisce la posa
  // voluta (gli stessi campi di T, più cu schiena curva, llz/rlz gambe in fuori, hz busto di lato, hdy testa girata, r rapidità); i canali in più
  // tornano a zero da soli quando la clip finisce
  function clipPose(w, dt) {
    const T = w.clip(w, dt, ik), r = Math.min(1, dt * (T.r || 24));
    hips.rotation.x = set('lean', T.lean, r); hips.position.y = set('hy', T.hy, r); head.rotation.x = set('head', T.head, r); chest.rotation.y = set('cz', T.chestZ || 0, r); chest.rotation.x = set('cu', T.cu || 0, r);
    J.la.rotation.x = set('la', T.la, r); J.ra.rotation.x = set('ra', T.ra, r); J.lf.rotation.x = set('lf', T.lf, r); J.rf.rotation.x = set('rf', T.rf, r);
    set('az', T.az ?? 0.08, r); J.la.rotation.z = set('lz', T.lz ?? -(T.az ?? 0.08), r); J.ra.rotation.z = set('rz', T.rz ?? (T.az ?? 0.08), r);
    J.ll.rotation.x = set('ll', T.ll, r); J.rl.rotation.x = set('rl', T.rl, r); J.lk.rotation.x = set('lk', T.lk, r); J.rk.rotation.x = set('rk', T.rk, r);
    J.ll.rotation.z = set('llz', T.llz || 0, r); J.rl.rotation.z = set('rlz', T.rlz || 0, r); hips.rotation.z = set('hz', T.hz || 0, r); head.rotation.y = set('hdy', T.hdy || 0, r);
    cur.free = true;
  }
  function pose(w, dt) { puppetPose(w, dt); if (body) { pw = w; pd += dt; } else if (w.roof) under(w.roof); }
  // corpo classico sotto un tetto (js/occupants.js, roofOver): si abbassa dal bacino quanto basta perché la testa non lo passi
  const HP = [[0, 0.32, 0], [0.09, 0.27, 0], [-0.09, 0.27, 0], [0, 0.27, 0.1], [0, 0.27, -0.1], [0, 0.15, 0.13]].map((a) => new THREE.Vector3(...a)), _hp = new THREE.Vector3();
  function under(R) {
    let m = 0; for (const o of [hips, chest, head]) o.updateMatrix();
    for (const p of HP) { _hp.copy(p).applyMatrix4(head.matrix).applyMatrix4(chest.matrix).applyMatrix4(hips.matrix); m = Math.max(m, _hp.y - R.at(_hp.x, _hp.z)); }
    hips.position.y -= m;
  }
  const PI2 = Math.PI * 2, wrap = (a) => a - PI2 * Math.round(a / PI2);
  function puppetPose(w, dt) {
    if (w.clip) return clipPose(w, dt);
    if (!(w.capriola >= 0) && cur.lean > 4) cur.lean -= PI2;   // finita la capriola: il giro è fatto
    const arm = w.arm && w.arm.k !== 'fist' ? w.arm : null, r = Math.min(1, dt * (w.capriola >= 0 ? 40 : w.atk || (arm && arm.k !== 'bat') ? 30 : 13)), sp = w.speed, mv = Math.min(1, sp / 1.3), run = clamp((sp - 1.9) / 2.2, 0, 1), spr = clamp((sp - 6) / 2.4, 0, 1), p = w.ph;
    let T;
    if (w.rot && w.rot.on) {   // rotolata a terra (gt63): capriole raccolte, poi disteso sulla schiena, poi su
      const R = w.rot, k = R.st === 'gira' ? 1 : 0, s = R.st === 'su' ? clamp(R.tc / 1.4, 0, 1) : 0, l = 1 - s; T = { lean: k ? wrap(PI2 * R.g - Math.PI / 2) : -Math.PI / 2 * l, hy: k ? 0.34 : 0.14 + 0.81 * s, head: 0.5 * k, chestZ: 0, la: -1.2 * k + 0.2 * l, ra: -1.2 * k + 0.1 * l, lf: -0.5 - 0.8 * k, rf: -0.5 - 0.8 * k, az: 0.3, ll: -1.5 * k - 1.3 * Math.sin(Math.PI * s), rl: -1.3 * k - 0.9 * Math.sin(Math.PI * s), lk: 0.1 + 1.7 * k + 1.5 * Math.sin(Math.PI * s), rk: 0.1 + 1.5 * k + 1.4 * Math.sin(Math.PI * s) };
      if (cur.lean !== undefined) cur.lean = T.lean + wrap(cur.lean - T.lean);
    } else if (w.limp) {   // a terra, molle: gambe distese, braccia aperte (composto, w.laid: braccia lungo il corpo, su una barella)
      T = w.laid ? { lean: 0, hy: 0.95, head: 0, chestZ: 0, la: 0.04, ra: 0.04, lf: -0.12, rf: -0.12, az: 0.07, ll: 0.02, rl: -0.02, lk: 0.06, rk: 0.06 }
        : { lean: 0, hy: 0.95, head: 0.1, chestZ: 0, la: 0.25, ra: -0.15, lf: -0.3, rf: -0.5, az: 0.7, ll: 0.08, rl: -0.12, lk: 0.15, rk: 0.35 };
    } else if (w.cower) {   // rannicchiato con le mani sulla testa
      T = { lean: 0.75, hy: 0.62, head: 0.5, chestZ: 0, la: -2.5, ra: -2.5, lf: -1.9, rf: -1.9, az: 0.35, ll: -1.3, rl: -1.1, lk: 1.9, rk: 1.7 };
    } else if (w.hands) {   // mani in alto davanti a un'arma (tremano un po'); w.give 0..1: una mano scende a lasciare i soldi
      const g = clamp(w.give || 0, 0, 1), b = Math.sin((w.idleT = (w.idleT || 0) + dt) * 23) * 0.035;
      T = { lean: -0.05 + 0.12 * g, hy: 0.95 - 0.02 * g, head: -0.1 + 0.4 * g, chestZ: -0.18 * g, la: -2.85 + b, ra: -2.85 + 2.05 * g - b, lf: -0.5, rf: -0.5 + 0.25 * g, az: 0.3, ll: 0.03, rl: -0.05, lk: 0.07, rk: 0.1 };
    } else if (w.kneel) {   // soccorritori: 1 in ginocchio accanto a qualcuno, 2 massaggio cardiaco, 3 accovacciato per sollevare, 4 in ginocchio alla testa
      T = kneelPose(w, dt);
    } else if (w.ride) {   // in sella: R = { seat: altezza dell'anca, lean: busto in avanti, arm: braccia verso il manubrio, thigh, knee }
      const R = w.ride; T = { lean: R.lean, hy: R.seat, head: -R.lean * 0.8, chestZ: 0, la: -R.arm, ra: -R.arm, lf: -R.el, rf: -R.el, az: 0.12, ll: -R.thigh, rl: -R.thigh, lk: R.knee, rk: R.knee };
    } else if (w.swim) {
      const k = Math.min(1, sp / 1.2), q = sp > 0.25 ? p : (w.idleT = (w.idleT || 0) + dt * 1.6);
      T = { lean: 1.22 - 0.5 * (1 - k), hy: 0.95 + (-0.2 - w.y - 0.95) * 1 + 0.03 * Math.sin(q * 2), head: -0.95 + 0.45 * (1 - k), chestZ: 0.12 * Math.sin(q) * k,
        la: -1.6 + (-1.55 * Math.cos(q)) * k - 0.2 * Math.sin(q) * (1 - k), ra: -1.6 + (1.55 * Math.cos(q)) * k + 0.2 * Math.sin(q) * (1 - k), lf: -0.35 - 0.35 * Math.max(0, Math.sin(q)) * k, rf: -0.35 - 0.35 * Math.max(0, -Math.sin(q)) * k, az: 0.25 * (1 - k),
        ll: 0.28 * Math.sin(q * 2.4) * (0.4 + 0.6 * k) + 0.5 * (1 - k), rl: -0.28 * Math.sin(q * 2.4) * (0.4 + 0.6 * k) + 0.5 * (1 - k), lk: 0.25 + 0.5 * (1 - k), rk: 0.25 + 0.5 * (1 - k) };
    } else if (w.capriola >= 0) {   // capriola: raccolti sulle spalle, un giro intero (il corpo nuovo ha la sua mossa)
      const u = w.capriola, k = Math.sin(Math.PI * clamp(u * 1.15, 0, 1)), g = clamp((u - 0.12) / 0.66, 0, 1);
      T = { lean: 0.5 * k + PI2 * g * g * (3 - 2 * g), hy: 0.95 - 0.6 * k, head: 0.7 * k, chestZ: 0, la: -1.5 * k, ra: -1.5 * k, lf: -0.4 - 0.9 * k, rf: -0.4 - 0.9 * k, az: 0.12, ll: -1.9 * k, rl: -1.7 * k, lk: 0.1 + 2.1 * k, rk: 0.1 + 1.9 * k };
    } else if (!w.ground) {
      // di corsa le gambe pedalano ancora un passo e le braccia continuano larghe; cadendo si aspetta il suolo a ginocchia pronte (gt63)
      const s = Math.sin(p), c = Math.cos(p), corsa = w.salta > 0 && w.vy > -w.salta * 1.15 && sp > 1.2, su = w.salta > 0 && w.vy > 0 ? 1 : 0;
      T = corsa ? { lean: 0.12, hy: 0.95, head: 0, chestZ: 0.1 * s, ll: -0.2 - 0.75 * s, rl: -0.2 + 0.75 * s, lk: 0.35 + 0.75 * Math.max(0, c), rk: 0.35 + 0.75 * Math.max(0, -c), la: 0.8 * s, ra: -0.8 * s, lf: -1.35, rf: -1.35, az: 0.3 }
        : { lean: 0.12, hy: 0.95, head: su ? 0 : 0.25, chestZ: 0, la: su ? -1.5 : -0.5, ra: su ? -1.4 : -0.35, lf: -0.6, rf: -0.6, az: su ? 0.25 : 0.55, ll: -0.5, rl: -0.2, lk: su ? 0.35 : 0.8, rk: su ? 0.4 : 0.6 };
    } else {
      const A = (0.36 + 0.4 * run + 0.22 * spr) * mv, s = Math.sin(p), c = Math.cos(p), K = (0.5 + 0.75 * run + 0.3 * spr) * mv, aa = (0.3 + 0.55 * run + 0.25 * spr) * mv, el = -(0.12 + 1.15 * run + 0.25 * spr) * mv - 0.06;
      const idle = (1 - mv) * Math.sin((w.idleT = (w.idleT || 0) + dt * 1.7)) * 0.015;
      const st = w.stoop || 0, tk = w.talk ? (1 - mv) : 0, tq = (w.idleT || 0) * 2.3;
      // mirando si cammina anche all'indietro (il passo va al contrario) e di lato (passi più corti): w.strafe = direzione del moto rispetto al viso
      const fb = Math.cos(w.strafe || 0), sg = fb < 0 ? -1 : 1, sk = Math.max(0.45, Math.abs(fb)), As = A * sk * sg, Ks = K * sk;
      T = { lean: 0.02 + st + 0.1 * run + 0.13 * spr + (w.stun > 0 ? 0.5 : 0), hy: 0.95 - (0.012 + 0.03 * run) * Math.abs(c) * mv - (w.stun > 0 ? 0.18 : 0) + idle, head: w.stun > 0 ? 0.3 : -0.05 * run, chestZ: 0.07 * s * mv * (0.4 + run),
        ll: -As * s, rl: As * s, lk: 0.06 + Ks * Math.max(0, c) + (w.stun > 0 ? 0.6 : 0), rk: 0.06 + Ks * Math.max(0, -c) + (w.stun > 0 ? 0.6 : 0),
        la: aa * s, ra: -aa * s, lf: el - 0.25 * Math.max(0, -s) * run, rf: el - 0.25 * Math.max(0, s) * run, az: 0.06 + 0.05 * run };
      if (st) T.head -= st * 0.9;
      if (w.molle > 0) { const m = w.molle * w.molle * (3 - 2 * w.molle), q = 0.8 * m; T.hy -= 0.3 * m; T.lean += 0.45 * m; T.ll -= 1.15 * q; T.rl -= 1.0 * q; T.lk += 1.75 * q; T.rk += 1.6 * q; T.la += 0.5 * m; T.ra += 0.5 * m; T.lf -= 0.4 * m; T.rf -= 0.4 * m; T.az += 0.25 * m; }   // atterraggio: ginocchia che ammortizzano
      if (tk) { T.ra -= tk * (0.45 + 0.35 * Math.sin(tq)); T.rf -= tk * (1.2 + 0.4 * Math.sin(tq * 1.7)); T.lf -= tk * 0.5 * Math.max(0, Math.sin(tq * 0.6)); T.head += 0.06 * Math.sin(tq * 0.8) * tk; }   // chi chiacchiera gesticola
      // in guardia (pugni chiusi davanti al mento) e colpi: w.guard 0..1, w.atk = { n: 0 e 1 i due pugni, 2 il calcio, u: 0..1 }
      const gk = w.atk ? 1 : clamp(w.guard || 0, 0, 1);
      if (gk > 0) { const m = (a, b) => a + (b - a) * gk; T.la = m(T.la, -0.62); T.ra = m(T.ra, -0.62); T.lf = m(T.lf, -1.95); T.rf = m(T.rf, -1.95); T.az = m(T.az, 0.22); T.lean = m(T.lean, 0.1); T.head = m(T.head, 0.08); }
      if (w.atk) {
        const u = w.atk.u, e = u < 0.42 ? Math.sin(u / 0.42 * Math.PI / 2) : Math.max(0, 1 - (u - 0.42) / 0.58);   // allungo, poi si torna in guardia
        if (w.atk.n === 0) { T.la = -0.62 - 0.95 * e; T.lf = -1.95 + 1.8 * e; T.chestZ = 0.42 * e; }
        else if (w.atk.n === 1) { T.ra = -0.62 - 0.95 * e; T.rf = -1.95 + 1.8 * e; T.chestZ = -0.48 * e; }
        else if (w.atk.n === 2) { const c0 = Math.min(1, u * 5); T.rl = -1.45 * e - 0.3 * c0 * (1 - e); T.rk = 0.12 + 1.3 * c0 * (1 - e); T.ll = 0.12 * e; T.lk = 0.08; T.lean = 0.1 - 0.32 * e; T.hy -= 0.03 * e; }
      }
      if (arm) armPose(T, arm, w);
      if (w.push === 1) { T.la = T.ra = -0.78 - T.lean; T.lf = T.rf = -0.95; T.az = 0.16; T.lean += 0.06; }   // spinge (la barella dei soccorritori)
      else if (w.push === 2) { T.ra = 0.42; T.rf = -0.25; T.rz = 0.22; }   // tira dietro di sé con una mano
    }
    if (w.flinch > 0) { const f = Math.min(1, w.flinch); T.lean -= 0.4 * f; T.head += 0.35 * f; T.la -= 0.5 * f; T.ra -= 0.5 * f; T.lf -= 0.8 * f; T.rf -= 0.8 * f; }   // colpito: busto e testa indietro
    hips.rotation.x = set('lean', T.lean, r); hips.position.y = set('hy', T.hy, r); head.rotation.x = set('head', T.head, r); chest.rotation.y = set('cz', T.chestZ, r);
    if (W) W.bend(head.rotation.x);   // capelli lunghi piegati quando la testa va all'indietro (js/wear.js)
    J.la.rotation.x = set('la', T.la, r); J.ra.rotation.x = set('ra', T.ra, r); J.lf.rotation.x = set('lf', T.lf, r); J.rf.rotation.x = set('rf', T.rf, r);
    set('az', T.az, r); J.la.rotation.z = set('lz', T.lz ?? -T.az, r); J.ra.rotation.z = set('rz', T.rz ?? T.az, r);
    J.ll.rotation.x = set('ll', T.ll, r); J.rl.rotation.x = set('rl', T.rl, r); J.lk.rotation.x = set('lk', T.lk, r); J.rk.rotation.x = set('rk', T.rk, r);
    if (cur.free) {   // dopo una clip: gambe, busto e testa tornano dritti
      J.ll.rotation.z = set('llz', 0, r); J.rl.rotation.z = set('rlz', 0, r); hips.rotation.z = set('hz', 0, r); head.rotation.y = set('hdy', 0, r); chest.rotation.x = set('cu', 0, r);
      cur.free = Math.abs(cur.llz) + Math.abs(cur.rlz) + Math.abs(cur.hz) + Math.abs(cur.hdy) + Math.abs(cur.cu || 0) > 1e-3;
    }
  }
  // la prossima posa si prende subito, senza avvicinarsi piano da quella di prima (chi ricompare già seduto al volante)
  const snap = () => { for (const k in cur) if (k !== 'free') delete cur[k]; if (body) body.snap(); };
  // aspetto (js/look.js): i colori di colors, e quello che colors.look aggiunge o cambia (es. { hat: 'visiera', hatC: '#c0272d' })
  const W = rig ? null : dress(J, M, hair); if (W) W.setLook({ skin: C.skin, hairC: C.hair, topC: C.shirt, bottomC: C.pants, shoesC: C.shoe, shoes2C: C.shoe === '#eeeeea' ? C.shoe : '#2a2a2c', ...colors.look });
  // ---- corpo nuovo (js/persona.js): solo per chi lo chiede con persona(true). Le mosse si calcolano una volta per fotogramma, quando
  // three.js aggiorna le matrici: così contano anche i ritocchi fatti a J dopo pose() (il braccio di chi mangia, la poltrona del salone)
  let body = null, pw = null, pd = 0; const over = { ra: 0, la: 0, all: 0 };
  function persona(want) {
    const on = !!(want && !rig && PERSONA.ready); if (on === !!body) return on;
    if (on) { body = new Body(J, root); body.over = over; body.setLook(W.look()); body.helmet(helmet.visible); root.updateMatrixWorld = function (f) { if (body && pw) { const w = pw, d = pd; pw = null; pd = 0; body.update(w, d, w.surf ? (w.sfn || (w.sfn = { ground: (x, z) => w.surf(x, z) })) : undefined); } THREE.Group.prototype.updateMatrixWorld.call(this, f); }; }
    else { root.remove(body.mesh); body.unsocket(); body.dispose(); body = null; pw = null; delete root.updateMatrixWorld; }
    shell(); return on;
  }
  // col corpo nuovo il burattino non si disegna: restano cappelli, occhiali, cresta e casco
  function shell() { root.traverse((o) => { if (!o.isMesh || o.userData.persona) return; const base = o.userData.s !== undefined && o.parent !== helmet, k = o.userData.k; if (base || k) o.layers.mask = body && !(k && /^(hat:|gl:|crest)/.test(k)) ? 0 : 1; }); }
  const setLook = W ? (L0) => { const L = W.setLook(L0); if (body) { body.setLook(L); shell(); } return L; } : () => null;
  return { group: root, pose, snap, J, parts, ik, over, persona, body: () => body, helmet: (on) => { helmet.visible = on; hair.visible = !on; if (body) body.helmet(on); }, setLook, getLook: W ? W.look : () => null, warmLook: W ? W.warm : () => 0 };
}
