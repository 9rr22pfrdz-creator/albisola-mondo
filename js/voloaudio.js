// Suoni dei velivoli (gt59), sintetizzati come quelli delle auto (js/audio.js) sullo stesso mixer: elica (passo delle pale più scarico),
// turbina (fischio e soffio, boato col postbruciatore), rotore col suo battito, vento con la velocità, cicalino di stallo.
// Le sorgenti nascono la prima volta che si sente un velivolo e restano: poi si muovono solo i volumi. Il motore dell'auto tace.
import { VOLO } from './volo.js?v=gt100';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// pale: quante; hz: giri al secondo dell'elica (o del rotore) a regime; el, tu, ro: quanto si sentono elica, turbina, rotore
const VOCI = {
  rondine: { pale: 2, hz: 42, el: 1, tu: 0, ro: 0, tono: 1 }, saetta: { pale: 3, hz: 45, el: 1.15, tu: 0, ro: 0, tono: 1.35 }, albatro: { pale: 3, hz: 36, el: 1.1, tu: 0, ro: 0, tono: 0.8 },
  gabbiano: { pale: 4, hz: 27, el: 0.85, tu: 0.5, ro: 0, tono: 0.9, due: 1.013 }, falco: { pale: 0, hz: 1, el: 0, tu: 1.2, ro: 0, tono: 0.55, jet: true },
  libellula: { pale: 2, hz: 7.4, el: 0.25, tu: 0.3, ro: 1, tono: 1.5 }, calabrone: { pale: 4, hz: 4.6, el: 0.15, tu: 0.65, ro: 1.25, tono: 1.1 },
};
export class VoloAudio {
  constructor(audio) { this.a = audio; this.n = null; this.k = null; this.v = 0; this.gear = 1; this.cade = this.vela = this.sbatte = this.ali = this.vicino = 0; }
  crea() {
    const c = this.a.ctx, m = this.a.master, N = this.n = { ctx: c }; const g = (v, to) => { const q = c.createGain(); q.gain.value = v; q.connect(to); return q; }, f = (t, hz, q, to) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = hz; b.Q.value = q; b.connect(to); return b; }, o = (t, to) => { const q = c.createOscillator(); q.type = t; q.connect(to); q.start(); return q; };
    const nb = this.a.noiseBuf, rum = (to) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(0, Math.random()); return s; };
    N.out = g(0, m);
    // elica: due denti di sega quasi intonati (il battimento è il «vrom» dei motori), attraverso un filtro che si apre col gas
    N.elG = g(0, N.out); N.elF = f('lowpass', 500, 1.8, N.elG); N.el1 = o('sawtooth', N.elF); N.el2 = o('sawtooth', N.elF); N.elS = o('triangle', N.elF); N.elAM = g(0, N.elG.gain); N.am = o('sine', N.elAM);
    N.scG = g(0, N.out); N.scF = f('bandpass', 260, 0.9, N.scG); rum(N.scF);
    // turbina: fischio alto, soffio largo, e il boato basso del postbruciatore
    N.fiG = g(0, N.out); N.fi = o('sine', N.fiG); N.fi2 = o('sine', N.fiG); N.soG = g(0, N.out); N.soF = f('bandpass', 700, 0.6, N.soG); rum(N.soF); N.abG = g(0, N.out); N.abF = f('lowpass', 210, 0.9, N.abG); rum(N.abF);
    // rotore: rumore basso aperto e chiuso da un'onda a impulsi al passo delle pale
    N.roG = g(0, N.out); N.roM = g(0.12, N.roG); N.roF = f('lowpass', 240, 1.4, N.roM); rum(N.roF); N.roT = g(0, N.roM.gain); const sh = c.createWaveShaper(), cu = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; cu[i] = Math.max(0, x) ** 5; } sh.curve = cu; sh.connect(N.roT); N.ro = o('sine', sh);
    N.viG = g(0, N.out); N.viF = f('bandpass', 600, 0.5, N.viG); rum(N.viF);
    N.stG = g(0, N.out); N.stF = f('lowpass', 2600, 0.7, N.stG); N.st = o('square', N.stF); N.st.frequency.value = 880;
  }
  // car: il velivolo; on 0..1: quanto lo si sente (dentro 1, da fuori secondo la distanza); dentro: vista dal posto di guida
  // vento addosso in caduta libera e sotto la vela, stoffa che sbatte mentre si apre (gt63). cade: m/s (js/velivoli.js li dà a ogni fotogramma di gioco, in pausa no)
  // al, vi: ali della tuta aperte e quanto si è vicini a qualcosa (gt71): la stoffa tesa frulla piano, e l'aria che rimbalza su tetti e pareti si sente più piena
  vento(v, e, sb, al = 0, vi = 0) {
    const c = this.a.ctx, m = this.a.master; if (!c || !m || (!this.w && v < 3)) return; let W = this.w;
    if (!W || W.ctx !== c) { const g = (x, to) => { const q = c.createGain(); q.gain.value = x; q.connect(to); return q; }, f = (t, hz, q, to) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = hz; b.Q.value = q; b.connect(to); return b; }; W = this.w = { ctx: c, on: 0 }; const s = c.createBufferSource(); s.buffer = this.a.noiseBuf; s.loop = true; W.bG = g(0, m); W.bF = f('lowpass', 220, 0.6, W.bG); W.aG = g(0, m); W.aF = f('bandpass', 700, 0.5, W.aG); W.sG = g(0, m); W.sF = f('bandpass', 1300, 0.8, W.sG); W.am = g(0, W.sG.gain); W.o = c.createOscillator(); W.o.type = 'sawtooth'; W.o.frequency.value = 17; W.o.connect(W.am); W.o.start(); for (const q of [W.bF, W.aF, W.sF]) s.connect(q); s.start(0, Math.random()); }
    if (v < 0.5 && !W.on) return; W.on = v >= 0.5; const t = c.currentTime, set = (p, x, q = 0.09) => p.setTargetAtTime(x, t, q), k = Math.min(1.35, v / 55), r = 1 + 0.10 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
    const n = al * vi; set(W.bG.gain, (0.42 * k * k + 0.02 * e) * r * (1 + 0.9 * n)); set(W.bF.frequency, 130 + 190 * k + 170 * n); set(W.aG.gain, (0.24 * k ** 2.4 + 0.028 * e) * r * (1 + 0.7 * n)); set(W.aF.frequency, 420 + 760 * k - 160 * n); set(W.sG.gain, 0.20 * sb + 0.018 * al * k, 0.03); set(W.am.gain, 0.17 * sb + 0.012 * al * k, 0.03);
  }
  update(dt, car, on, dentro) {
    this.vento(this.cade, this.vela, this.sbatte, this.ali, this.vicino); this.cade = this.vela = this.sbatte = this.ali = this.vicino = 0;
    const c = this.a.ctx; if (!c || !this.a.master) return; const P = car && car.S.volo, k = P ? car.S.voloK || (car.S.voloK = Object.keys(VOCI).find((q) => VOLO[q] === P)) : null;
    if (!k || on < 0.004) { if (this.n && this.v > 0) { this.n.out.gain.setTargetAtTime(0, c.currentTime, 0.12); this.v = 0; } return; }
    if (!this.n || this.n.ctx !== c) this.crea();
    const N = this.n, V = VOCI[k], A = car.A, t = c.currentTime, tc = 0.06, set = (p, v, q = tc) => p.setTargetAtTime(v, t, q), v = car.fly ? Math.hypot(...A.V) : Math.abs(car.u);
    this.v = on; set(N.out.gain, on * (dentro ? 0.8 : 1), 0.08);
    const viva = A.off || car.power === 0 ? 0 : 1, gi = P.heli ? A.spool : clamp((car.rpm - car.S.idle * 0.3) / (car.S.redline - car.S.idle * 0.3), 0, 1) * viva, e = P.heli ? A.eng * A.spool : A.eng * viva, mz = car.power < 0.75 && viva ? 0.75 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7.1) : 1;   // motore ferito: gira male
    const bpf = P.heli ? V.hz * 6 * V.tono : V.hz * Math.max(1, V.pale) * V.tono * (0.32 + 0.68 * gi);
    set(N.el1.frequency, bpf * mz); set(N.el2.frequency, bpf * (V.due || 1.006) * 0.5 * mz); set(N.elS.frequency, bpf * 2.01); set(N.am.frequency, bpf * 0.25 + 2); set(N.elF.frequency, 240 + 520 * gi + 900 * e);
    const el = V.el * Math.min(1, gi * 6) * (0.05 + 0.13 * e + 0.03 * gi); set(N.elG.gain, el); set(N.elAM.gain, el * 0.35); set(N.scG.gain, V.el * gi * (0.03 + 0.1 * e)); set(N.scF.frequency, 170 + 260 * gi);
    set(N.fi.frequency, (V.jet ? 900 : 1500) + (V.jet ? 1900 : 1700) * gi); set(N.fi2.frequency, (V.jet ? 1370 : 2210) + 2300 * gi); set(N.fiG.gain, V.tu * Math.min(1, gi * 4) * (0.006 + 0.012 * gi) * (dentro ? 0.5 : 1));
    set(N.soF.frequency, 380 + 900 * e); set(N.soG.gain, V.tu * (V.jet ? 1 : 0.35) * gi * (V.jet ? 0.22 + 0.24 * e : 0.05 + 0.24 * e)); set(N.abG.gain, V.jet ? 0.36 * viva + 0.5 * gi + 0.74 * e + 1.1 * A.ab : 0, 0.15);   // il rombo basso c'è sempre: col solo fischio il reattore sembrava un sibilo lontano
    const chop = V.ro * A.spool * (P.heli ? 1 : 0); set(N.ro.frequency, Math.max(0.1, V.hz * V.pale * (0.25 + 0.75 * A.spool)), 0.2); set(N.roG.gain, chop * (0.8 + 0.55 * e)); set(N.roT.gain, 2.1 + 1.2 * clamp(v / 40, 0, 1)); set(N.roF.frequency, 190 + 130 * e);
    set(N.viF.frequency, 380 + v * 7); set(N.viG.gain, Math.min(0.42, v * v * (P.jet ? 0.000014 : 0.00005) + (A.air || 0) * 0.06 + (A.chute || 0) * 0.1) * (car.fly ? 1 : 0.5), 0.12);
    const st = car.fly && A.stall > 0.35 && !P.heli ? 0.055 * (Math.sin(t * 26) > -0.2 ? 1 : 0) : 0; set(N.stG.gain, st, 0.01);
    if (P.gear && (A.gear >= 1) !== (this.gear >= 1) && car.fly) this.a.thud(0.7); this.gear = A.gear;
  }
}
