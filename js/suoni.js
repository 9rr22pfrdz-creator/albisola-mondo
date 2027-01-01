// Suoni della strada (gt100): ogni veicolo vicino ha il suo motore e le sue gomme, al posto giusto fra destra e sinistra, col Doppler; sotto, passi dei
// passanti, uccelli di giorno, gabbiani vicino al mare e grilli di notte. Tutto sintetizzato come in js/audio.js, niente campioni. Prima della gt100 il
// traffico era un solo motore sui 50 Hz filtrato sotto i 400: gli altoparlanti piccoli quelle note non le fanno, e in città c'era silenzio.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), VOCI = 6, LONTANO = 110;
// giro: accensioni per giro di motore · giri al minimo e andando forte · taglio del filtro [piano, forte] in Hz · ruvido: quanto batte · vol
// gomme: quanto si sentono rotolare · marce: a che velocità (m/s) si cambia, [] variatore · onda: quanto pesano le armoniche alte (0 tonda, 1 ronzante)
const TIPI = {
  auto: { giro: 2, min: 850, max: 3600, taglio: [520, 1900], ruvido: 0.16, vol: 0.5, gomme: 1, marce: [5, 9, 14, 20, 28], onda: 0.45 },
  forte: { giro: 4, min: 800, max: 4600, taglio: [520, 2600], ruvido: 0.22, vol: 0.75, gomme: 1.15, marce: [9, 16, 24, 34], onda: 0.6 },
  diesel: { giro: 2, min: 780, max: 2700, taglio: [760, 1700], ruvido: 0.42, vol: 0.62, gomme: 1, marce: [4, 8, 12, 18, 25], onda: 0.6, ticchio: 0.16 },
  camion: { giro: 3, min: 560, max: 1900, taglio: [620, 1500], ruvido: 0.4, vol: 1, gomme: 1.5, marce: [3, 5, 8, 11, 15, 20], onda: 0.6, ticchio: 0.2 },
  ape: { giro: 1, min: 1500, max: 5200, taglio: [900, 3000], ruvido: 0.5, vol: 0.72, gomme: 0.5, marce: [3, 6, 10], onda: 0.95, ticchio: 0.1 },      // due tempi: la pernacchia
  scooter: { giro: 1, min: 1700, max: 6600, taglio: [800, 2900], ruvido: 0.28, vol: 0.62, gomme: 0.35, marce: [], onda: 0.85 },
  moto: { giro: 1.5, min: 1200, max: 5600, taglio: [620, 2900], ruvido: 0.3, vol: 0.8, gomme: 0.45, marce: [9, 15, 22, 30], onda: 0.7 },
  ev: { giro: 6, min: 0, max: 2400, taglio: [1500, 2600], ruvido: 0, vol: 0.13, gomme: 1, marce: [], onda: 0 },
  bici: { giro: 0, min: 0, max: 0, taglio: [800, 800], ruvido: 0, vol: 0, gomme: 0.12, marce: [], onda: 0 },
};
export const tipoDi = (V) => (V.bici ? 'bici' : V.ev ? 'ev' : V.two ? (V.cyl > 1 ? 'moto' : 'scooter') : V.big ? 'camion' : V.voce === 'gasolio' ? 'diesel' : V.gen === 'lavoro' && V.cyl === 2 ? 'ape' : V.cyl > 5 ? 'forte' : 'auto');
// giri del motore a quella velocità: in ogni marcia risalgono, a ogni cambio ricadono
function giriA(T, v, k) {
  const M = T.marce; if (!M.length) return T.min + (T.max - T.min) * Math.min(1, Math.pow(v / 16, 0.7));
  let i = 0; while (i < M.length - 1 && v > M[i] * k) i++; const q = Math.min(1.1, v / (M[i] * k)); return T.min + (T.max - T.min) * (i ? 0.1 + 0.9 * q : q) * (0.72 + 0.28 * i / (M.length - 1));
}
export class Strada {
  // c: il contesto audio · out: dove si esce · rumore: due secondi di rumore bianco
  constructor(c, out, rumore) {
    this.c = c; this.rumore = rumore; this.t = 0; this.onde = {};
    const f = this.muro = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = 0.3; this.bus = c.createGain(); this.bus.gain.value = 1; f.connect(this.bus); this.bus.connect(out);
    this.V = Array.from({ length: VOCI }, () => this.voce()); this.L = []; this.passiT = 0; this.ucT = 1; this.gaT = 4; this.piedi = new Map();
  }
  onda(k) {   // armoniche: le dispari più forti, in alto scendono tanto più piano quanto più ronza
    const q = Math.round(k * 20); if (this.onde[q]) return this.onde[q]; const N = 40, re = new Float32Array(N), im = new Float32Array(N); for (let i = 1; i < N; i++) { const a = Math.pow(i, -(1.5 - 0.85 * k)) * (i % 2 ? 1 : 0.72) * (i === 1 ? 0.6 : 1), f = i * (i + 1) * 0.7; re[i] = a * Math.sin(f); im[i] = a * Math.cos(f); }
    return (this.onde[q] = this.c.createPeriodicWave(re, im));
  }
  voce() {
    const c = this.c, o = c.createOscillator(), bf = c.createBiquadFilter(), bg = c.createGain(), hp = c.createBiquadFilter(), am = c.createOscillator(), ag = c.createGain(), n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(), tf = c.createBiquadFilter(), tg = c.createGain(), ta = c.createGain(), g = c.createGain();
    bf.type = 'lowpass'; bf.Q.value = 1.2; hp.type = 'highpass'; hp.frequency.value = 70; am.type = 'triangle'; ag.gain.value = 0; bg.gain.value = 0; ng.gain.value = tg.gain.value = ta.gain.value = 0; g.gain.value = 0;
    o.connect(bf); bf.connect(hp); hp.connect(bg); am.connect(ag); ag.connect(bg.gain); bg.connect(g);
    n.buffer = this.rumore; n.loop = true; nf.type = 'bandpass'; nf.Q.value = 0.7; n.connect(nf); nf.connect(ng); ng.connect(g);   // gomme sull'asfalto
    tf.type = 'bandpass'; tf.frequency.value = 2300; tf.Q.value = 1.6; n.connect(tf); tf.connect(ta); ta.connect(tg); am.connect(ta.gain); tg.connect(g);   // ticchettio dei diesel e dei due tempi: rumore che batte con le accensioni
    const p = c.createStereoPanner ? c.createStereoPanner() : null; if (p) { g.connect(p); p.connect(this.muro); } else g.connect(this.muro); o.start(); am.start(); n.start(0, Math.random() * 1.5);
    return { o, bf, bg, am, ag, nf, ng, tg, g, p, c: null, via: 0, giri: 800, v0: 0, acc: 0, w: 0 };
  }
  // q: { x, y, z, vx, vz chi ascolta · rx, rz la sua destra · cars, VEH · gente · dentro 0..1 (1 all'aperto) · guida: si è in un veicolo · abitacolo: coi vetri attorno (gt101: la strada arriva attutita, sempre meno che a piedi) · chiuso: e con gli occhi lì dentro · mare 0..1 · ora · folla 0..1 }
  passo(dt, q) {
    const c = this.c, t = c.currentTime, L = this.L; this.t += dt; L.length = 0;
    this.muro.frequency.setTargetAtTime(q.dentro < 1 ? 650 : q.abitacolo ? q.chiuso ? 700 : 950 : 18000, t, 0.12); this.bus.gain.setTargetAtTime((q.abitacolo ? q.chiuso ? 0.5 : 0.62 : q.guida ? 1.35 : 1.7) * (q.dentro < 1 ? 0.6 : 1), t, 0.3);
    for (const k of q.cars) {
      k._su = 0; if (k.dead || k.fly || k.wreck || k.burn || (k.fled && k.v < 1)) continue; const dx = k.x - q.x, dz = k.z - q.z; if (Math.abs(dx) > LONTANO || Math.abs(dz) > LONTANO) continue;
      const d = Math.hypot(dx, dz, (k.y || 0) - q.y); if (d > LONTANO) continue; const T = TIPI[tipoDi(q.VEH[k.k])], v = Math.abs(k.v || 0); k._sd = d; k._su = (T.vol * (0.5 + Math.min(1, v / 12)) + T.gomme * 0.05 * v / 12) / (1 + Math.pow(d / 7, 1.5)) * (k._voce ? 1.3 : 1); L.push(k);
    }
    L.sort((a, b) => b._su - a._su); if (L.length > VOCI) L.length = VOCI;
    for (const s of this.V) if (s.c && !L.includes(s.c)) { s.c._voce = null; s.c = null; s.via = 0.2; s.g.gain.setTargetAtTime(0, t, 0.05); } else if (!s.c && s.via > 0) s.via -= dt;
    for (const k of L) { if (k._voce) continue; const s = this.V.find((u) => !u.c && u.via <= 0); if (s) this.prendi(s, k, q); }
    for (const s of this.V) if (s.c) this.suona(s, dt, q, t);
    this.attorno(dt, q);
  }
  prendi(s, k, q) {
    const V = q.VEH[k.k], T = s.T = TIPI[tipoDi(V)]; s.c = k; k._voce = s; s.v0 = Math.abs(k.v || 0); s.acc = 0; s.nuova = true; s.o.setPeriodicWave(this.onda(T.onda)); let h = 0; for (const x of [k.k, k.col | 0, Math.round((k.L || 4) * 10)]) h = (h * 31 + x) % 997; s.k = 0.9 + 0.2 * h / 997; s.km = 0.88 + 0.24 * ((h * 7) % 100) / 100;   // due auto uguali non suonano identiche
    s.cil = V.cyl && !V.ev && !V.two && V.cyl > 4 ? V.cyl / 2 : T.giro;
  }
  suona(s, dt, q, t) {
    const k = s.c, T = s.T, v = Math.abs(k.v || 0), dx = k.x - q.x, dz = k.z - q.z, d = Math.max(0.5, k._sd), su = s.nuova;
    if (dt > 0) { s.acc += (clamp((v - s.v0) / dt / 2, -1, 1) - s.acc) * Math.min(1, dt * 5); s.v0 = v; } const gas = clamp(0.25 + 0.75 * s.acc + Math.min(0.25, v / 60), 0, 1), forza = Math.min(1, 0.3 + 0.4 * Math.min(1, v / 12) + 0.45 * gas * Math.min(1, v / 1.5 + Math.max(0, s.acc)));
    const vx = (k.free ? k.vx : k.hx * k.v) || 0, vz = (k.free ? k.vz : k.hz * k.v) || 0, dop = clamp(343 / (343 + ((vx - q.vx) * dx + (vz - q.vz) * dz) / d), 0.8, 1.25), g0 = giriA(T, v, s.km) * (1 + 0.16 * gas * Math.min(1, v));
    s.giri += (g0 - s.giri) * (su ? 1 : Math.min(1, dt * 7)); const f = T.giro ? Math.max(8, s.giri / 60 * s.cil * s.k * dop) : 20, vic = 1 / (1 + Math.pow(d / 7, 1.5)), aria = 1 / (1 + d / 55), tc = 0.06;
    const met = (p, x, tau = tc) => (su ? p.setValueAtTime(x, t) : p.setTargetAtTime(x, t, tau));
    met(s.o.frequency, f); met(s.am.frequency, T.ruvido ? Math.max(4, f / Math.max(1, s.cil)) : 4); met(s.bf.frequency, (T.taglio[0] + (T.taglio[1] - T.taglio[0]) * forza) * aria * Math.min(1.1, dop));
    const m = T.vol * (T === TIPI.ev ? Math.min(1, v / 4) : 0.4 + 0.6 * forza); met(s.bg.gain, m); met(s.ag.gain, m * T.ruvido); met(s.tg.gain, (T.ticchio || 0) * (1 - 0.5 * Math.min(1, v / 14)) * aria);
    met(s.nf.frequency, (620 + v * 26) * dop); met(s.ng.gain, T.gomme * 0.5 * Math.pow(Math.min(1, v / 20), 1.3) * (0.4 + 0.6 * aria));
    if (su) s.g.gain.setValueAtTime(0, t); s.g.gain.setTargetAtTime(vic, t, su ? 0.15 : 0.07); if (s.p) met(s.p.pan, clamp((dx * q.rx + dz * q.rz) / Math.max(d, 3), -1, 1) * 0.8); s.nuova = false;
  }
  // ---- quello che si sente attorno. Colpi brevi, ognuno coi suoi nodi, che muoiono da soli
  colpo(vol, pan, fai) { const c = this.c, g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; g.gain.value = vol; if (p) { p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(this.muro); } else g.connect(this.muro); const fine = fai(c, g, c.currentTime + 0.01); setTimeout(() => (p || g).disconnect(), (fine + 0.3) * 1000); }
  attorno(dt, q) {
    const R = Math.random, alto = clamp(1 - (q.quota || 0) / 60, 0, 1), calma = (q.dentro < 1 ? 0.35 : 1) * (q.guida ? q.ferma ? 0.45 : 0.16 : 0.8) * alto, h = q.ora;
    // passi di chi cammina entro dodici metri: dal conto della strada fatta, sinistro e destro
    if (q.gente && q.dentro === 1 && !q.guida) for (const p of q.gente) {
      if (p.inCar || p.gone || p.dead || !(p.speed > 0.4)) continue; const dx = p.x - q.x, dz = p.z - q.z; if (Math.abs(dx) > 12 || Math.abs(dz) > 12 || Math.abs((p.y || 0) - q.y) > 3) continue; const d = Math.hypot(dx, dz), L = 0.55 + 0.16 * p.speed; p._sp = (p._sp || R() * L) + p.speed * dt; if (p._sp < L) continue; p._sp = Math.min(p._sp - L, L); const f0 = 750 + ((p.x * 7 + p.z * 3) % 5 + 5) * 90 + R() * 250;
      this.colpo(0.16 * Math.min(1.6, 0.7 + p.speed * 0.2) / (1 + (d / 3.5) ** 2), (dx * q.rx + dz * q.rz) / Math.max(2, d) * 0.8, (c, g, t) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.rumore; f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = 1.1; e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.075); s.connect(f); f.connect(e); e.connect(g); s.start(t, R()); s.stop(t + 0.09); return 0.1; });
    }
    if (calma < 0.05) { if (this.gri) this.gri.gain.setTargetAtTime(0, this.c.currentTime, 0.5); return; }
    // passeri: qualche cinguettio, più fitto al mattino e prima di sera
    const giorno = h > 6 && h < 20.6 ? 1 + (h < 9 || h > 18.5 ? 0.8 : 0) : 0;
    if (giorno && (this.ucT -= dt * giorno) <= 0) { this.ucT = 1.2 + R() * 5; const n = 2 + (R() * 5 | 0), b = 3300 + R() * 1500, ver = R() < 0.5;
      this.colpo((0.02 + 0.045 * R()) * calma, R() * 1.8 - 0.9, (c, g, t) => { let u = 0; for (let i = 0; i < n; i++) { const o = c.createOscillator(), e = c.createGain(), d = 0.045 + R() * 0.05, f = b * (0.92 + R() * 0.16); o.type = 'sine'; o.frequency.setValueAtTime(f * (ver ? 1.25 : 0.85), t + u); o.frequency.exponentialRampToValueAtTime(f * (ver ? 0.85 : 1.2), t + u + d * 0.6); o.frequency.exponentialRampToValueAtTime(f, t + u + d); e.gain.setValueAtTime(0.0001, t + u); e.gain.linearRampToValueAtTime(1, t + u + 0.012); e.gain.exponentialRampToValueAtTime(0.001, t + u + d); o.connect(e); e.connect(g); o.start(t + u); o.stop(t + u + d + 0.01); u += d + 0.05 + R() * 0.12; } return u; }); }
    // gabbiani: due o tre versi che scendono, solo vicino al mare
    if (h > 5.5 && h < 21 && q.mare > 0.08 && (this.gaT -= dt) <= 0) { this.gaT = 7 + R() * 16; const n = 2 + (R() * 3 | 0), b = 720 + R() * 180;
      this.colpo((0.03 + 0.05 * R()) * calma * Math.min(1, 0.4 + q.mare), R() * 1.6 - 0.8, (c, g, t) => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 0.9; f.connect(g); let u = 0; for (let i = 0; i < n; i++) { const o = c.createOscillator(), e = c.createGain(), d = 0.34 + R() * 0.2; o.type = 'sawtooth'; o.frequency.setValueAtTime(b * 0.95, t + u); o.frequency.linearRampToValueAtTime(b * 1.45, t + u + d * 0.25); o.frequency.exponentialRampToValueAtTime(b * 0.9, t + u + d); e.gain.setValueAtTime(0.0001, t + u); e.gain.linearRampToValueAtTime(1, t + u + 0.05); e.gain.setValueAtTime(0.9, t + u + d * 0.55); e.gain.exponentialRampToValueAtTime(0.001, t + u + d); o.connect(e); e.connect(f); o.start(t + u); o.stop(t + u + d + 0.01); u += d + 0.08 + R() * 0.15; } return u; }); }
    // grilli: un trillo fisso che va e viene, di notte
    const notte = h > 21 || h < 5 ? 1 : h > 20 ? h - 20 : h < 6 ? 6 - h : 0;
    if (notte > 0 && !this.gri) { const c = this.c, o = c.createOscillator(), a = c.createOscillator(), b = c.createOscillator(), ag = c.createGain(), bg = c.createGain(), m = c.createGain(), m2 = c.createGain(); this.gri = c.createGain(); this.gri.gain.value = 0; o.frequency.value = 4350; a.frequency.value = 31; b.frequency.value = 1.35; ag.gain.value = bg.gain.value = 0.5; m.gain.value = m2.gain.value = 0.5; o.connect(m); a.connect(ag); ag.connect(m.gain); m.connect(m2); b.type = 'square'; b.connect(bg); bg.connect(m2.gain); m2.connect(this.gri); this.gri.connect(this.muro); for (const x of [o, a, b]) x.start(); }
    if (this.gri) this.gri.gain.setTargetAtTime(notte * 0.02 * calma * (1 - 0.6 * (q.folla || 0)), this.c.currentTime, 0.8);
  }
}
