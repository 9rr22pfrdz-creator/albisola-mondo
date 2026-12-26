// Il gioco attorno a un ribaltamento (gt72): js/ribalta.js muove il corpo, qui c'è quello che si vede e si sente. Lamiera e vetri dalla parte che
// tocca davvero, scintille, tonfi e lamiera che striscia, il filo di fumo di chi resta sul tetto, la camera che resta in piano, come se ne esce
// (dondolando con lo sterzo, a piedi, o spingendola da fuori). Finché nessuno si ribalta non fa niente.
// H: quello che gli dà js/main.js (audio, FX, dmgOf, promuovi, …). Un esemplare solo: CAPO
import { RIB, spingi, raddrizza, formaDi } from './ribalta.js?v=gt72';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), giro = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SPINGE = { lean: 0.5, hy: 0.84, head: -0.28, la: -1.42, ra: -1.42, lf: -0.3, rf: -0.3, az: 0.16, ll: -0.72, rl: 0.42, lk: 0.95, rk: 0.4, chestZ: 0, r: 14 };

export class Cappotto {
  constructor(H) {
    Object.assign(this, H); this.off = 0; this.casa = null; this.cam0 = -1; this.sp = null; this.t = 0; this.fatto = 0; this.T = { ...SPINGE }; this.clip = () => this.T; this.miaAuto = { x: 0, y: 0, z: 0, yaw: 0, L: 4, W: 1.8, H: 1.5, rib: null };
    RIB.spec = H.specOf; RIB.veicoli = H.VEHICLES; RIB.pendenza = H.pendenza; RIB.molle = H.molle; RIB.sosta = H.sosta; RIB.vicini = (R, L) => this.vicini(R, L); RIB.colpo = (R, e) => this.colpo(R, e); RIB.striscia = (R, x, y, z, v) => this.striscia(R, x, y, z, v);
    const N = H.now; Object.defineProperty(H.car, 'veh', { get: () => N().veh, configurable: true });
  }
  modello(o) { return o === this.car ? this.now() : o.M || o.own || null; }
  // il corpo di un modello che si sta ribaltando, o null (js/main.js, hurtModel)
  suo(M) { for (const R of RIB.attivi) if (this.modello(R.o) === M) return R; return null; }
  // un colpo dato dal mondo (punto px, pz, verso nx, nz) nel sistema del modello rovesciato: [lx, lz, dx, dz]
  locale(R, px, pz, nx, nz) { const M = R.R, x = px - R.p[0], z = pz - R.p[2], l = Math.hypot(M[0] * nx + M[2] * nz, M[6] * nx + M[8] * nz) || 1; return [M[0] * x + M[2] * z, M[6] * x + M[8] * z, (M[0] * nx + M[2] * nz) / l, (M[6] * nx + M[8] * nz) / l]; }
  vicini(R, L) {
    const p = R.p, vede = (q) => q !== R.o && Math.abs(q.x - p[0]) < 9 && Math.abs(q.z - p[2]) < 9 && Math.abs(q.y - p[1]) < 5;
    for (const c of this.traffic.cars) if (!c.dead && !c.fly && vede(c)) L.push(c); for (const o of this.LEFT) if (vede(o)) L.push(o);
    const N = this.now(); if (!N.gone && this.car !== R.o && vede(this.car)) { const F = formaDi(this.car); if (F) { const m = this.miaAuto, c = this.car; m.x = c.x; m.y = c.y; m.z = c.z; m.yaw = c.yaw; m.L = F.L; m.W = F.W; m.H = F.H; m.rib = c.rib; L.push(m); } }
  }
  vol(R, k = 70) { return R.o === this.car && this.ST.mode === 'car' ? 1 : this.volAt(R.p[0], R.p[2], k); }
  // un colpo della carrozzeria: rumore, scintille, ammaccatura dov'è (il tetto rientra verso il basso, i fianchi di lato), vetri di quel lato
  colpo(R, e) {
    const mia = R.o === this.car, v = Math.min(e.v, 22), dv = Math.min(e.dv, 14), vol = this.vol(R), T = R.t, ruota = e.i < 4, vicino = vol > 0.02;
    if (vicino && T - (R.tonfoT ?? -9) > 0.09) { R.tonfoT = T; this.audio.thud(Math.min(5, 0.6 + dv * 0.5) * vol); if (!ruota && dv > 2.2) this.audio.smash(Math.min(16, 3 + dv * 1.3) * vol, 0.14); }
    if (mia && this.ST.mode === 'car') { if (dv > 3) { this.spinta.dai(e.dx * dv * 1.3, e.dz * dv * 1.3, this.scosse() * 0.7); this.ST.shake = Math.max(this.ST.shake || 0, clamp(dv * 0.045, 0, 0.45)); } this.pad(dv); }
    if (!ruota && vicino) { if (this.molle(e.x, e.z, e.y)) this.FX.dust(e.x, e.y + 0.1, e.z, 0, 0, 4); else if (v > 2.5) this.FX.sparks(e.x, e.y + 0.05, e.z, Math.min(16, 2 + Math.round(v)), R.v[0] * 0.35, R.v[2] * 0.35); }
    if (v > 6 && vicino && T - (R.paura ?? -9) > 1) { R.paura = T; this.crowd.alarm(R.p[0], R.p[2], 9 + dv, 0.6); }
    if (ruota || dv < 1.6 || T - (R.latta ?? -9) < 0.1) return; R.latta = T;
    const M = this.modello(R.o) || (R.o.npc && this.volAt(R.p[0], R.p[2], 160) > 0 ? this.promuovi(R.o) : null); if (!M || M.dead || (mia && this.ferro())) return;
    const D = this.dmgOf(M); if (R.o.npc) R.o.dmg = D; const m = R.R, dx = m[0] * e.dx + m[1] * e.dy + m[2] * e.dz, dy = m[3] * e.dx + m[4] * e.dy + m[5] * e.dz, dz = m[6] * e.dx + m[7] * e.dy + m[8] * e.dz, sopra = dy < -0.72 && e.ly > R.F.hb * 0.8, sotto = dy > 0.72;
    const forza = this.crashHp(dv + 1.4, M.veh), perde = Math.min(forza / this.TOUGH, Math.max(0, D.hp - this.HP.FIRE - 60));   // un ribaltamento da solo non arriva mai al fuoco
    if (sotto) { D.hit(e.lx, e.lz, 0, 1, 1, undefined, perde); } else { const h = Math.hypot(dx, dz) || 1; D.hit(e.lx, e.lz, dx / h, dz / h, Math.min(forza, 330), sopra ? -e.ly : clamp(e.ly, R.F.hb * 0.35, R.F.H), perde, () => {}); }
    if (R.o.npc) R.o.hp = D.hp;
    // vetri: su un fianco vanno i finestrini di quel lato, sul tetto il parabrezza si incrina e, se il colpo è forte, tutto il resto
    const rompi = (k, n, come) => this.LAV.fra(n, () => { if (!M.dead && D.ready) { if (come) D[come](k); else D.smash(k, dx * 1.5, dz * 1.5); }; });
    if (!sotto && !sopra && Math.abs(dx) > 0.6 && dv > 2.6 && e.ly > R.F.hb * 0.6) { const s = e.lx > 0 ? '+' : '-'; rompi('S' + s, 5); if (dv > 4) rompi('Q' + s, 8); }
    else if (sopra && dv > 2.4) { rompi('W', 5, 'crack'); if (dv > 4) rompi(e.lz > 0 ? 'W' : 'R', 9); if (dv > 6) { rompi('S+', 12); rompi('S-', 14); } }
  }
  striscia(R, x, y, z, v) {
    const vol = this.vol(R, 60); if (vol < 0.02) return; const m = this.molle(x, z, y);
    if (m) { if (Math.random() < 0.5) this.FX.dust(x, y + 0.05, z, R.v[0] * 0.05, R.v[2] * 0.05, 2); } else if (Math.random() < 0.75) this.FX.sparks(x, y + 0.04, z, 1 + (v > 9 ? 2 : 1), R.v[0] * 0.5, R.v[2] * 0.5);
    if (R.t - (R.raschia ?? -9) > 0.11) { R.raschia = R.t; const k = clamp(v / 18, 0.15, 1); if (m) this.audio.noiseHit('lowpass', 420, 260, 0.7, 0.1 * k * vol, 0.2); else this.audio.noiseHit('bandpass', 900 + 700 * k + Math.random() * 300, 620 + 300 * k, 1.1, 0.085 * k * vol, 0.2); }
  }
  // un fotogramma, a veicoli mossi
  passo(dt) {
    const c = this.car, R = c.rib, ST = this.ST, guida = ST.mode === 'car';
    if (R) { if (guida && ST.cam === 2) { this.cam0 = 2; ST.cam = 0; } this.tr = (this.tr || 0) + dt; this.suolo = 0; }
    else { this.tr = 0; if (this.cam0 >= 0 && (this.suolo = (this.suolo || 0) + dt) > 0.7) { if (ST.cam === 0) ST.cam = this.cam0; this.cam0 = -1; } }
    if (!RIB.attivi.length && !this.sp) return;
    for (const r of RIB.attivi) if (r.posata && r.rovesciata && !r.fumo) { r.fumo = true; const M = this.modello(r.o), D = M && !M.dead && !(M === this.now() && this.ferro()) && (M.dmg || (r.o.npc ? null : this.dmgOf(M))); if (D && r.su < -0.3) { D.capo = r; r.dmg = D; } }   // sul tetto: un filo di fumo finché ci resta, senza togliere salute (js/main.js, updateDamage)
    if (R && guida && R.posata && R.rovesciata && R.F.grosso) this.tip('cappottone', this.touch ? 'Ti sei ribaltato, e questo pesa troppo per dondolare: tocca SCENDI, da fuori lo raddrizzi spingendolo.' : 'Ti sei ribaltato, e questo pesa troppo per dondolare: scendi con F, da fuori lo raddrizzi spingendolo.', 9);
    else if (R && guida && R.posata && R.rovesciata && !R.F.grosso) this.tip('cappotto', this.touch ? 'Ti sei ribaltato: sterza a destra e a sinistra, a ritmo, per dondolare e rimetterti sulle ruote. Oppure tocca SCENDI: da fuori la raddrizzi spingendola.' : 'Ti sei ribaltato: sterza a destra e a sinistra, a ritmo, per dondolare e rimetterti sulle ruote (A e D). Oppure scendi con F: da fuori la raddrizzi spingendola.', 9);
    this.spinta1(dt);
  }
  // quanto la camera guarda da un'altra parte rispetto al muso: mentre l'auto si gira sottosopra resta in piano e segue piano la corsa, non i giri
  dir(dt) {
    const c = this.car, R = c.rib;
    if (R) { if (this.casa === null) this.casa = c.yaw + this.off; const v = Math.hypot(R.v[0], R.v[2]); if (v > 5) this.casa += clamp(giro(Math.atan2(R.v[0], R.v[2]) - this.casa), -1, 1) * Math.min(1, dt * 0.9); else if (R.su > 0.8) this.casa += giro(c.yaw - this.casa) * Math.min(1, dt * 0.8); this.off = giro(this.casa - c.yaw); return this.off; }
    this.casa = null; if (this.off) { this.off *= Math.exp(-1.9 * dt); if (Math.abs(this.off) < 0.002) this.off = 0; } return this.off;
  }
  // ---- da fuori: spingerla finché torna sulle ruote. Muoversi annulla, come salendo
  comincia(o) {
    const R = o.rib, h = this.hero; if (!R || this.sp) return false; if (Math.hypot(R.v[0], R.v[2]) > 1.2) { this.flash('Aspetta che si fermi'); return true; }
    if (!spingi(R, h.x, h.z)) raddrizza(R); this.sp = { R, o, t: 0, tira: R.verso < 0, a: Math.atan2(R.p[0] - h.x, R.p[2] - h.z) }; h.clip = this.clip; h.speed = 0; this.audio.step(1.2); return true;
  }
  // l'eroe mentre spinge: vero se a comandarlo ci pensa questo (js/main.js, updateFoot)
  spinta1(dt) {
    const S = this.sp; if (!S) return; const h = this.hero; if (this.ST.mode !== 'foot' || this.LIFE.dead || h.down > 0 || Math.hypot(S.R.p[0] - h.x, S.R.p[2] - h.z) > 8) { this.ferma(); return; } const R = S.R, u = Math.min(1, (S.t += dt) / 0.25), f = Math.min(1, S.t / 0.9); const T = this.T;
    for (const k in SPINGE) T[k] = SPINGE[k]; T.lean = S.tira ? 0.12 - 0.4 * f : 0.3 + 0.28 * f; T.hy = 0.88 - 0.05 * f + 0.008 * Math.sin(S.t * 9); T.la = T.ra = -1.25 - 0.3 * (1 - Math.max(0, R.su)) - 0.05 * Math.sin(S.t * 9); h.a += giro(S.a - h.a) * u;
    if (R.o !== S.o || !R.spinta || S.t > 8) { const su = !S.o.rib || S.o.rib.su > 0.7; this.ferma(false); if (su) { this.audio.thud(1.5); this.fatto = 1; } this.scosta(S.o); }
  }
  // tornata giù l'auto, chi spingeva dev'essere in un posto da cui può muoversi e risalire: non dentro la fiancata, non dall'altra parte di un muro
  scosta(o) {
    const h = this.hero, s = Math.sin(o.yaw), c = Math.cos(o.yaw), dx = h.x - o.x, dz = h.z - o.z, F = formaDi(o), W = o.rib ? o.rib.W : F && F.W; if (!F || !this.bloccato(o, F.L / 2 + 0.2 - Math.abs(dx * s + dz * c), W / 2 + 0.2 - Math.abs(dx * c - dz * s))) return;
    const [x, z] = this.posto(o, W, F.L), a = h.a; h.place(x, z, a, o.y); h.a = Math.atan2(o.x - x, o.z - z);
  }
  ferma(via = true) { const S = this.sp; if (!S) return; if (via && S.R.o === S.o) S.R.spinta = 0; this.sp = null; if (this.hero.clip === this.clip) this.hero.clip = null; }
  // è lì che spinge: chi si muove smette
  occupato(muove) { if (!this.sp) return false; if (muove && this.sp.t > 0.3) { this.ferma(); return false; } return true; }
}
