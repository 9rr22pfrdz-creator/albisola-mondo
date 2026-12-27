// Suono sintetizzato con Web Audio (nessun campione registrato): motore 4 cilindri che segue i giri,
// aspirazione/scarico col gas, scoppiettii in rilascio, cambio marcia, stridio gomme, vento, urti, clacson.
// voci delle elettriche: tre toni [forma, quante volte i giri, Hz da fermo, volume andando, volume in più tirando], avviso a passo d'uomo
const VOCI_EV = [
  { vol: 1, avviso: 1, filtro: 3600, toni: [['triangle', 6, 60, 0.035, 0.07], ['sine', 14.5, 90, 0.014, 0.03], ['sine', 2, 42, 0.03, 0.05]] },
  { vol: 0.28, avviso: 0, filtro: 2200, toni: [['sine', 6, 60, 0.035, 0.06], ['sine', 14.5, 90, 0.01, 0.02], ['sine', 2, 42, 0.03, 0.04]] },                    // silenzioso
  { vol: 1, avviso: 0.8, filtro: 900, toni: [['sawtooth', 1.5, 40, 0.07, 0.16], ['triangle', 3, 80, 0.05, 0.1], ['sine', 6, 60, 0.02, 0.03]] },                 // profondo
  { vol: 1, avviso: 1, filtro: 4200, toni: [['triangle', 4, 196, 0.03, 0.06], ['triangle', 6.02, 295, 0.022, 0.05], ['sine', 8.05, 396, 0.016, 0.045]] },   // stellare: un accordo che sale
];
// voci di serie di certe elettriche (gt66, campo voce in js/vehicles.js): due motori che battono fra loro; la futuristica, una quinta morbida che sale
const EV_SERIE = {
  doppia: { vol: 1, avviso: 1, filtro: 3000, toni: [['triangle', 5, 52, 0.035, 0.09], ['triangle', 5.09, 57, 0.03, 0.08], ['sine', 1.5, 36, 0.035, 0.09]] },
  futura: { vol: 0.9, avviso: 0.9, filtro: 2600, toni: [['sine', 3, 131, 0.05, 0.08], ['sine', 4.5, 196, 0.04, 0.07], ['triangle', 9.03, 392, 0.008, 0.02]] },
};
// (gt66) motori grossi delle auto: la forma d'onda parte da mezza accensione (gli scarichi dei due lati non suonano uguali: è quello che distingue
// l'urlo di un dieci cilindri dal ringhio di un otto), poi quanto passa di acuto, quanto è ruvido il battito, il basso [parte dell'accensione, volume],
// il soffio della turbina e il volume. Cinque e sei cilindri (gt67): il cinque zoppica, col mezzo tono fra un'accensione e l'altra; il sei in linea è
// rotondo e pulito. Fino a quattro, e in mare, tutto resta com'era
const TIMBRI = {
  5: { onda: [0.44, 1, 0.52, 0.6, 0.22, 0.44, 0.26, 0.28, 0.1, 0.2, 0.12, 0.13, 0.05, 0.1, 0.06, 0.06], acuto: 1.12, ruvido: 0.15, basso: [0.4, 0.5], soffio: 1.6, vol: 1 },       // gorgoglio a battito dispari
  6: { onda: [0.16, 1, 0.14, 0.7, 0.12, 0.46, 0.08, 0.36, 0.07, 0.24, 0.05, 0.17, 0.04, 0.11, 0.03, 0.08], acuto: 1.25, ruvido: 0.08, basso: [0.5, 0.46], soffio: 1.3, vol: 0.98 },   // tondo in basso, setoso in alto
  8: { onda: [0.62, 1, 0.34, 0.72, 0.3, 0.42, 0.2, 0.34, 0.14, 0.24, 0.1, 0.17, 0.07, 0.12, 0.05, 0.08], acuto: 1.1, ruvido: 0.17, basso: [0.25, 0.62], soffio: 1, vol: 1 },      // ringhio pieno e cupo, che si schiarisce in alto
  10: { onda: [0.5, 1, 0.62, 0.55, 0.5, 0.46, 0.34, 0.3, 0.26, 0.2, 0.17, 0.13, 0.1, 0.08, 0.06, 0.05], acuto: 1.45, ruvido: 0.1, basso: [0.2, 0.42], soffio: 0, vol: 0.94 },      // urlo: metallico, con le armoniche dispari forti
  12: { onda: [0.1, 1, 0.08, 0.58, 0.07, 0.4, 0.05, 0.3, 0.04, 0.2, 0.03, 0.13, 0.02, 0.09, 0.02, 0.06], acuto: 1.55, ruvido: 0.045, basso: [1 / 6, 0.34], soffio: 0, vol: 0.92 },  // liscio, fitto, quasi un canto
};
export class CarAudio {
  constructor() { this.ctx = null; this.on = false; this.vol = 0.8; this.fxMul = 1; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.on = true;
    const master = this.master = c.createGain(); master.gain.value = this.vol * this.fxMul;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master.connect(comp);
    this.uscita = comp; const menu = this.menu = c.createGain(); menu.gain.value = master.gain.value; menu.connect(comp);   // menu: i suoni che si sentono anche a gioco fermo (gt74)
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1; comp.connect(lim); lim.connect(c.destination);
    // rumore bianco riutilizzabile
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    const noise = () => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.start(); return s; };
    // --- motore: forma d'onda periodica ricca di armoniche (accensioni 4 cilindri) + sub
    const real = new Float32Array(24), imag = new Float32Array(24);
    const amps = [0, 1, 0.75, 0.55, 0.62, 0.3, 0.42, 0.18, 0.3, 0.12, 0.2, 0.08, 0.15, 0.06, 0.1, 0.05, 0.08, 0.04, 0.05, 0.03, 0.04, 0.02, 0.03, 0.02];
    for (let i = 1; i < 24; i++) { imag[i] = amps[i] * (i % 2 ? 1 : -0.8); real[i] = amps[i] * 0.3 * Math.sin(i * 1.7); }
    const wave = c.createPeriodicWave(real, imag);
    this.osc = c.createOscillator(); this.osc.setPeriodicWave(wave);
    this.osc2 = c.createOscillator(); this.osc2.type = 'sawtooth';
    this.sub = c.createOscillator(); this.sub.type = 'sine';
    const shaper = c.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.2); } shaper.curve = curve;
    this.engF = c.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.Q.value = 2.5;
    this.engG = c.createGain(); this.engG.gain.value = 0;
    const g1 = c.createGain(); g1.gain.value = 0.55; const g2 = c.createGain(); g2.gain.value = 0.18; const gs = c.createGain(); gs.gain.value = 0.5;
    this.onda = wave; this.onde = {}; this.timbro = 0; this.g2 = g2; this.gs = gs;
    this.osc.connect(g1); this.osc2.connect(g2); this.sub.connect(gs);
    g1.connect(shaper); g2.connect(shaper); gs.connect(this.engF); shaper.connect(this.engF); this.engF.connect(this.engG); this.engG.connect(master);
    // ruvidità: modulazione d'ampiezza veloce (irregolarità delle accensioni)
    this.am = c.createOscillator(); this.am.type = 'triangle'; this.amG = c.createGain(); this.amG.gain.value = 0.12; this.am.connect(this.amG); this.amG.connect(this.engG.gain);
    // aspirazione / scarico: rumore filtrato
    this.intake = noise(); this.intF = c.createBiquadFilter(); this.intF.type = 'bandpass'; this.intF.Q.value = 1.2; this.intG = c.createGain(); this.intG.gain.value = 0;
    this.intake.connect(this.intF); this.intF.connect(this.intG); this.intG.connect(master);
    // turbo (fischio)
    this.turbo = c.createOscillator(); this.turbo.type = 'sine'; this.turboG = c.createGain(); this.turboG.gain.value = 0; this.turbo.connect(this.turboG); this.turboG.connect(master);
    // gomme
    this.tyre = noise(); this.tyreF = c.createBiquadFilter(); this.tyreF.type = 'bandpass'; this.tyreF.frequency.value = 1400; this.tyreF.Q.value = 6;
    this.tyreG = c.createGain(); this.tyreG.gain.value = 0; this.tyre.connect(this.tyreF); this.tyreF.connect(this.tyreG); this.tyreG.connect(master);
    // rotolamento + vento
    this.road = noise(); this.roadF = c.createBiquadFilter(); this.roadF.type = 'lowpass'; this.roadF.frequency.value = 300; this.roadG = c.createGain(); this.roadG.gain.value = 0;
    this.road.connect(this.roadF); this.roadF.connect(this.roadG); this.roadG.connect(master);
    this.wind = noise(); this.windF = c.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 700; this.windF.Q.value = 0.5; this.windG = c.createGain(); this.windG.gain.value = 0;
    this.wind.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(master);
    for (const o of [this.osc, this.osc2, this.sub, this.am, this.turbo]) o.start();
    this.prevThr = 0; this.boost = 0; this.popT = 0;
    // --- città (gt45): brusio di fondo, rombo del traffico vicino, l'auto che passa, la risacca vicino al mare
    const bus = this.cityBus = c.createGain(); bus.gain.value = 0; bus.connect(master);
    const brown = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), bd = brown.getChannelData(0); let lb = 0;   // rumore marrone: più cupo del bianco
    for (let i = 0; i < bd.length; i++) { lb = (lb + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = lb * 3.5; }
    const bnoise = () => { const s = c.createBufferSource(); s.buffer = brown; s.loop = true; s.start(); return s; };
    const chain = (src, type, hz, q, g0 = 0) => { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; const g = c.createGain(); g.gain.value = g0; src.connect(f); f.connect(g); g.connect(bus); return [f, g]; };
    [this.humF, this.humG] = chain(bnoise(), 'lowpass', 180, 0.5);
    [this.roarF, this.roarG] = chain(noise(), 'lowpass', 400, 0.7);
    [this.seaF, this.seaG] = chain(bnoise(), 'bandpass', 420, 0.6);
    this.seaL = c.createOscillator(); this.seaL.frequency.value = 0.11; const sl = c.createGain(); sl.gain.value = 0; this.seaL.connect(sl); sl.connect(this.seaG.gain); this.seaLG = sl;   // onde: il volume va e viene
    // il veicolo più vicino che passa: motore (dente di sega cupo) e gomme, con l'effetto Doppler
    this.pasO = c.createOscillator(); this.pasO.type = 'sawtooth'; this.pasO.frequency.value = 50;
    const pf = c.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 320; pf.Q.value = 1.5; this.pasG = c.createGain(); this.pasG.gain.value = 0;
    this.pasO.connect(pf); pf.connect(this.pasG); this.pasG.connect(bus); this.pasF = pf;
    [this.pasNF, this.pasNG] = chain(noise(), 'bandpass', 900, 0.8);
    for (const o of [this.seaL, this.pasO]) o.start();
  }
  // suoni della città attorno a chi ascolta: L = { foot, hum 0..1, sea 0..1, roar, pass: { v, d, dop } | null }
  city(dt, L) {
    const c = this.ctx; if (!c || !this.cityBus) return; const t = c.currentTime;
    this.cityBus.gain.setTargetAtTime(L.foot ? 1 : 0.45, t, 0.4);   // alla guida il proprio motore copre quasi tutto
    this.humG.gain.setTargetAtTime(0.035 + 0.06 * L.hum, t, 0.8);
    this.roarG.gain.setTargetAtTime(Math.min(0.2, L.roar * 0.11), t, 0.15);
    this.roarF.frequency.setTargetAtTime(260 + Math.min(900, L.roar * 500), t, 0.2);
    const sea = L.sea; this.seaG.gain.setTargetAtTime(0.05 * sea, t, 0.8); this.seaLG.gain.setTargetAtTime(0.04 * sea, t, 0.8);
    const P = L.pass;
    if (P) {
      const near = 1 / (1 + (P.d / 7) ** 2), sp = Math.min(1, P.v / 14);
      this.pasO.frequency.setTargetAtTime((26 + P.v * 2.6) * P.dop, t, 0.08);
      this.pasF.frequency.setTargetAtTime(200 + 500 * near, t, 0.1);
      this.pasG.gain.setTargetAtTime(near * (0.05 + 0.1 * sp), t, 0.08);
      this.pasNF.frequency.setTargetAtTime((600 + P.v * 40) * P.dop, t, 0.08);
      this.pasNG.gain.setTargetAtTime(near * sp * 0.16, t, 0.08);
    } else { this.pasG.gain.setTargetAtTime(0, t, 0.3); this.pasNG.gain.setTargetAtTime(0, t, 0.3); }
  }
  setVolume(v) { this.vol = v; if (this.menu) this.menu.gain.value = v * this.fxMul; if (this.master && !this.zitta) this.master.gain.value = v * this.fxMul; }
  // bilanciamento con la radio: se la radio non si può abbassare (iPhone, flusso senza CORS) si alzano gli effetti
  setFxMul(m) { this.fxMul = m; this.setVolume(this.vol); }
  stop() { if (this.ctx) this.ctx.suspend(); }
  pop(level = 1) {   // scoppiettio dallo scarico
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 180 + Math.random() * 300; f.Q.value = 3;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * level, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.12);
  }
  // (gt71 foto) modalità foto: il mondo fermo tace, e torna al volume di prima. L'otturatore passa da un'uscita sua: due scatti secchi, lo specchio che si alza e la tendina
  foto(on) { this.inFoto = on; this.tace(); }
  // (gt74) gioco in pausa: motore, vento, città e tutto quello che suona di continuo sfuma in un decimo di secondo, poi si stacca dal mixer: staccato non si calcola più. Non si ferma
  // l'intero contesto: ci passano anche la radio e i clic del menu
  pausa(on) { if (on !== this.inPausa) { this.inPausa = on; this.tace(); } }
  tace() {
    const via = !!(this.inPausa || this.inFoto); if (!this.master || via === !!this.zitta) return; this.zitta = via; const g = this.master.gain, t = this.ctx.currentTime; clearTimeout(this.staccoT);
    if (via) this.staccoT = setTimeout(() => { this.master.disconnect(); this.staccato = true; }, 250); else if (this.staccato) { this.master.connect(this.uscita); this.staccato = false; }
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(via ? 0 : this.vol * this.fxMul, t + (via ? 0.12 : 0.3));
  }
  scatto() {
    const c = this.ctx; if (!c) return; const t0 = c.currentTime + 0.005, out = c.createGain(); out.gain.value = Math.min(1, this.vol) * 0.5; out.connect(c.destination);
    for (const [dt, hz, q, v, d] of [[0, 1500, 1.1, 0.5, 0.03], [0.004, 4200, 2.2, 0.28, 0.018], [0.075, 2300, 1.4, 0.42, 0.026], [0.082, 620, 1.2, 0.35, 0.05]]) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = t0 + dt; s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.012); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.03);
    } setTimeout(() => out.disconnect(), 400);
  }
  thud(v) {
    const c = this.ctx; if (!c) return; const t = c.currentTime; const lvl = Math.min(1, v / 12);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    const g = c.createGain(); g.gain.setValueAtTime(0.9 * lvl, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.4);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500;
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.5 * lvl, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); s.connect(f); f.connect(g2); g2.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.3);
  }
  step(lvl = 1) {   // un passo (o un atterraggio): colpetto sordo
    const c = this.ctx; if (!c) return; const t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 500; f.Q.value = 0.9;
    const g = c.createGain(); g.gain.setValueAtTime(0.05 + 0.09 * lvl, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06 + 0.03 * lvl);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.14);
  }
  splash(v = 3) {   // tuffo o bracciata
    const c = this.ctx; if (!c) return; const t = c.currentTime, lvl = Math.min(1, v / 7), s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.45);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1 + 0.45 * lvl, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25 + 0.5 * lvl);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.9);
  }
  smash(v, mass) {   // urto contro un oggetto abbattibile: colpo sordo + lamiera/metallo
    const c = this.ctx; if (!c) return; const t = c.currentTime; const lvl = Math.min(1, 0.35 + v / 25);
    this.thud(v * (mass > 0.1 ? 1 : 0.5));
    for (const [fr, d] of [[mass > 0.1 ? 420 : 900, 0.35], [mass > 0.1 ? 1130 : 2350, 0.22], [mass > 0.1 ? 1870 : 3700, 0.15]]) {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(fr * (0.9 + Math.random() * 0.2), t);
      const g = c.createGain(); g.gain.setValueAtTime(0.18 * lvl, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.05);
    }
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = mass > 0.1 ? 900 : 2600; f.Q.value = 0.8;
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.6 * lvl, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + (mass > 0.1 ? 0.6 : 0.3)); s.connect(f); f.connect(g2); g2.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.7);
  }
  // esplosione: botto basso che rimbomba, scoppio di rumore, sfrigolio di pezzi che ricadono (vol: 0..1 con la distanza)
  boom(vol = 1, rit = 0) {   // rit: secondi dopo cui arriva (da lontano il suono ci mette, e resta solo il cupo: gt71)
    const c = this.ctx; if (!c || vol <= 0.01) return; const t = c.currentTime + rit;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(24, t + 1.4);
    const g = c.createGain(); g.gain.setValueAtTime(1.2 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 1.7);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(rit > 0.3 ? 900 : 5000, t); f.frequency.exponentialRampToValueAtTime(180, t + 1.8);
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(1.0 * vol, t + 0.012); g2.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    s.connect(f); f.connect(g2); g2.connect(this.master); s.start(t, Math.random()); s.stop(t + 2.3);
    if (rit < 0.3) for (let i = 0; i < 6; i++) setTimeout(() => this.smash(4 + Math.random() * 6, Math.random() < 0.5 ? 0.16 : 0.03), 500 + i * 180 + Math.random() * 200);
  }
  // fiamme: crepitio continuo (lvl 0 = spento), più forte quanto più è vicino il fuoco
  fire(lvl) {
    const c = this.ctx; if (!c) return;
    if (!this.fireG) {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6;
      const am = c.createGain(); am.gain.value = 0; const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 13; const lg = c.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      this.fireG = c.createGain(); this.fireG.gain.value = 0; s.connect(f); f.connect(am); am.connect(this.fireG); this.fireG.connect(this.master); s.start(); lfo.start(); this.fireLfo = lfo;
    }
    this.fireG.gain.setTargetAtTime(Math.min(0.5, lvl * 0.5), c.currentTime, 0.15); this.fireLfo.frequency.setTargetAtTime(9 + Math.random() * 9, c.currentTime, 0.05);
  }
  // ---- elaborazioni (gt58): soffio della valvola della turbina, sibilo del NOS, rumori dell'officina
  noiseHit(type, f0, f1, q, g0, dur, at = 0) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(g0, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  blowoff(k = 1) { this.noiseHit('bandpass', 4200, 1100, 1.4, 0.3 * k, 0.34); if (k > 0.6) for (let i = 0; i < 3; i++) this.noiseHit('bandpass', 2400 - i * 300, 1500, 3, 0.1 * k, 0.07, 0.2 + i * 0.075); }
  nosHiss(k) {
    const c = this.ctx; if (!c || (!this.nosG && k <= 0)) return;   // i nodi nascono la prima volta che si preme
    if (!this.nosG) { const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3600; const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 420; const lg = c.createGain(); lg.gain.value = 2.2;
      this.nosG = c.createGain(); this.nosG.gain.value = 0; s.connect(f); f.connect(this.nosG); s.connect(l); l.connect(lg); lg.connect(this.nosG); this.nosG.connect(this.master); s.start(); this.nosK = 0; }
    if (k > 0.05 && this.nosK <= 0.05) this.noiseHit('highpass', 6500, 2600, 0.7, 0.22, 0.28);   // l'apertura della bombola
    if (k !== this.nosK) { this.nosK = k; this.nosG.gain.setTargetAtTime(k * 0.13, c.currentTime, 0.04); }
  }
  tick(k = 0) {   // spostarsi (0) o entrare (1) in una voce del menu dell'officina
    const c = this.ctx; if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(k ? 880 : 620, t); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.06);
  }
  wrench(paid) { for (let i = 0; i < 9; i++) this.noiseHit('bandpass', 2600, 1900, 4, 0.13, 0.035, i * 0.042); this.noiseHit('bandpass', 1500, 500, 3, 0.25, 0.1, 0.42); if (paid) this.cash(); }   // avvitatore, poi il pezzo che va a posto
  shiftSound(up, car = null) {
    const c = this.ctx; if (!c || (car && car.S.ev)) return; const t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = up ? 2400 : 1600; f.Q.value = 2;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(up ? 0.25 : 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.25);
    if (up && car && car.S.turbo && this.boost > 0.4) this.blowoff(0.7 * this.boost);
    if (up && this.boost > 0.5) { if (car && car.S.exh) this.popN = (this.popN || 0) + 1; for (let i = 0; i < 2; i++) setTimeout(() => this.pop(0.6), 30 + i * 60); }
  }
  // sirena bitonale: kind 1 polizia, 2 ambulanza, 3 pompieri (0 spenta)
  siren(kind) {
    const c = this.ctx; if (!c) return;
    if (this.sirO) { const [a, l, g] = this.sirO; a.stop(); l.stop(); g.disconnect(); this.sirO = null; }
    if (!kind) return;
    const [f0, f1, rate] = kind === 1 ? [466, 622, 1.9] : kind === 2 ? [392, 660, 1.15] : [370, 494, 0.8];
    const g = c.createGain(); g.gain.value = 0.2; g.connect(this.master);
    const a = c.createOscillator(); a.type = 'square'; a.frequency.value = (f0 + f1) / 2;
    const l = c.createOscillator(); l.type = 'square'; l.frequency.value = rate; const lg = c.createGain(); lg.gain.value = (f1 - f0) / 2; l.connect(lg); lg.connect(a.frequency);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1900; a.connect(f); f.connect(g); a.start(); l.start(); this.sirO = [a, l, g];
  }
  // urlo di un passante (vol già attenuato con la distanza; f = donna): voce a dente di sega con vibrato, filtrata come una vocale
  scream(vol, f = false) {
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime, d = 0.55 + Math.random() * 0.6, f0 = (f ? 620 : 380) * (0.88 + Math.random() * 0.25);
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * 0.82, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.12, t + 0.12); o.frequency.exponentialRampToValueAtTime(f0 * (0.7 + Math.random() * 0.2), t + d);
    const l = c.createOscillator(); l.frequency.value = 5.5 + Math.random() * 3; const lg = c.createGain(); lg.gain.value = f0 * 0.035; l.connect(lg); lg.connect(o.frequency);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * vol, t + 0.04); g.gain.setValueAtTime(0.16 * vol, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    for (const [fr, q, k] of [[f ? 1050 : 750, 5, 1], [f ? 2600 : 2100, 7, 0.55]]) {   // due formanti: una «a» aperta
      const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; const bg = c.createGain(); bg.gain.value = k * 2.2; o.connect(b); b.connect(bg); bg.connect(g);
    }
    g.connect(this.master); o.start(t); l.start(t); o.stop(t + d + 0.05); l.stop(t + d + 0.05);
  }
  // soldi raccolti: due tintinnii
  cash() {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    [[1568, 0], [2093, 0.07]].forEach(([hz, dt]) => {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz; const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.16, t + dt + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.25);
      o.connect(g); g.connect(this.master); o.start(t + dt); o.stop(t + dt + 0.3);
    });
  }
  // ---- botte e salute
  whoosh(vol = 1) {   // colpo a vuoto: fruscio che sale e scende
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(1800, t + 0.08); f.frequency.exponentialRampToValueAtTime(700, t + 0.16);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * vol, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.2);
  }
  punch(vol = 1, kick = false) {   // colpo a segno: tonfo sul corpo e schiocco
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(kick ? 120 : 160, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.12);
    const g = c.createGain(); g.gain.setValueAtTime(0.7 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.18);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = kick ? 1100 : 1900; f.Q.value = 0.9;
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.55 * vol, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); s.connect(f); f.connect(g2); g2.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.09);
  }
  grunt(vol = 1, low = true) {   // gemito di chi prende un colpo
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime, d = 0.16 + Math.random() * 0.12, f0 = (low ? 125 : 210) * (0.9 + Math.random() * 0.2);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 1.15, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + d);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2 * vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    for (const [fr, q] of [[low ? 520 : 700, 4], [low ? 1150 : 1500, 6]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; o.connect(b); b.connect(g); }
    g.connect(this.master); o.start(t); o.stop(t + d + 0.03);
  }
  heart(vol = 1) {   // battito (salute bassa): due colpi sordi
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime;
    [[0, 1], [0.17, 0.7]].forEach(([dt, k]) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(62, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.13);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.5 * vol * k, t + dt + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.16);
      o.connect(g); g.connect(this.master); o.start(t + dt); o.stop(t + dt + 0.2);
    });
  }
  pickup(kind) {   // raccolta: arpeggio che sale (salute) o due note metalliche (giubbotto)
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    const notes = kind === 'armor' ? [[880, 0, 'square'], [1320, 0.09, 'square']] : [[784, 0, 'triangle'], [988, 0.07, 'triangle'], [1175, 0.14, 'triangle'], [1568, 0.21, 'triangle']];
    for (const [hz, dt, ty] of notes) {
      const o = c.createOscillator(); o.type = ty; o.frequency.value = hz; const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(ty === 'square' ? 0.07 : 0.14, t + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.3);
      o.connect(g); g.connect(this.master); o.start(t + dt); o.stop(t + dt + 0.32);
    }
  }
  dead() {   // morte: accordo basso che scende
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    for (const hz of [110, 131, 165]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * 0.5, t + 2.4);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + 2.7);
    }
  }
  // colpo di clacson di un'altra auto (volume già attenuato con la distanza)
  // sparo: schiocco di rumore filtrato e un colpo basso; la mitraglietta è più secca, il fucile a pompa più pieno e lungo
  gun(k, vol = 1) {
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime;
    const P = k === 'shotgun' ? { f: 2600, f1: 300, d: 0.5, lo: 85, g: 1.15 } : k === 'smg' ? { f: 4200, f1: 900, d: 0.16, lo: 140, g: 0.6 } : { f: 3400, f1: 600, d: 0.3, lo: 110, g: 0.85 };
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(P.f, t); f.frequency.exponentialRampToValueAtTime(P.f1, t + P.d);
    const g = c.createGain(); g.gain.setValueAtTime(P.g * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + P.d); s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + P.d + 0.02);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(P.lo, t); o.frequency.exponentialRampToValueAtTime(P.lo * 0.4, t + P.d * 0.5);
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.9 * P.g * vol, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + P.d * 0.6); o.connect(g2); g2.connect(this.master); o.start(t); o.stop(t + P.d * 0.6 + 0.02);
    // coda: l'eco tra i palazzi
    const s2 = c.createBufferSource(); s2.buffer = this.noiseBuf; const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 700; f2.Q.value = 0.7;
    const g3 = c.createGain(); g3.gain.setValueAtTime(0.0001, t + 0.05); g3.gain.exponentialRampToValueAtTime(0.12 * P.g * vol, t + 0.09); g3.gain.exponentialRampToValueAtTime(0.0001, t + 0.09 + P.d * 1.6);
    s2.connect(f2); f2.connect(g3); g3.connect(this.master); s2.start(t + 0.05, Math.random()); s2.stop(t + 0.1 + P.d * 1.6);
  }
  click(vol = 1, hz = 2400, dove = this.master) {   // meccanica: grilletto a vuoto, caricatore
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 3;
    const g = c.createGain(); g.gain.setValueAtTime(0.45 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); s.connect(f); f.connect(g); g.connect(dove); s.start(t, Math.random()); s.stop(t + 0.05);
  }
  reload(k) { this.click(0.7, 1500); setTimeout(() => this.click(0.8, 2100), k === 'shotgun' ? 700 : 420); if (k === 'shotgun') setTimeout(() => this.click(0.8, 1800), 1400); }
  pump() { this.click(0.9, 1300); setTimeout(() => this.click(1, 1900), 130); }
  // razzo in partenza: soffio forte, un colpo basso e un sibilo che si allontana
  rocket(vol = 1) {
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7;
    f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.15); f.frequency.exponentialRampToValueAtTime(900, t + 1.2);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.25 * vol, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 1.5);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.9 * vol, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g2); g2.connect(this.master); o.start(t); o.stop(t + 0.32);
  }
  glass(vol = 1) {   // vetro che si rompe (molotov): tintinnii acuti
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime;
    for (let i = 0; i < 7; i++) {
      const t0 = t + i * 0.018 + Math.random() * 0.03, s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3500 + Math.random() * 4000; f.Q.value = 8;
      const g = c.createGain(); g.gain.setValueAtTime(0.5 * vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08 + Math.random() * 0.1); s.connect(f); f.connect(g); g.connect(this.master); s.start(t0, Math.random()); s.stop(t0 + 0.2);
    }
  }
  ignite(vol = 1) {   // fiammata che si accende: un soffio sordo che si gonfia
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.25); f.frequency.exponentialRampToValueAtTime(400, t + 0.9);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.8 * vol, t + 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 1.05);
  }
  ping(vol = 1) {   // colpo sulla lamiera
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime, hz = 1800 + Math.random() * 1500;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * 0.7, t + 0.12);
    const g = c.createGain(); g.gain.setValueAtTime(0.12 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.15);
    this.click(0.5 * vol, 3500);
  }
  // portiera: 'open' scatto della serratura e guarnizione che si stacca; 'shut' colpo sordo della lamiera che sbatte e
  // scatto della serratura; 'tap' un tocco leggero (rimbalzo, portiera accostata); big: furgoni e camion, più cupi
  door(kind, vol = 1, big = false) {
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime, k = big ? 0.75 : 1;
    if (kind === 'open') {
      this.click(0.8 * vol, 1700 * k); setTimeout(() => this.click(0.5 * vol, 2600 * k), 45);
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(900 * k, t + 0.05); f.frequency.exponentialRampToValueAtTime(400 * k, t + 0.3); f.Q.value = 0.8;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + 0.04); g.gain.exponentialRampToValueAtTime(0.08 * vol, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.35);
      return;
    }
    const lvl = kind === 'tap' ? 0.25 * vol : vol;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(95 * k, t); o.frequency.exponentialRampToValueAtTime(38 * k, t + 0.18);
    const g = c.createGain(); g.gain.setValueAtTime(0.85 * lvl, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.3);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2400 * k, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.15);
    const g2 = c.createGain(); g2.gain.setValueAtTime(0.5 * lvl, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); s.connect(f); f.connect(g2); g2.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.2);
    if (kind === 'shut') setTimeout(() => this.click(0.6 * vol, 2200 * k), 25);
  }
  // bicicletta (gt46): ruota libera che ticchetta quando non si pedala (più fitta con la velocità), fruscio leggero della catena
  // quando si pedala. on 0..1 volume (0: non si è in bici)
  pedal(car, thr, on) {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    if (!this.fwO) {
      if (!on) return;
      this.fwO = c.createOscillator(); this.fwO.type = 'square'; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600; hp.Q.value = 2.5;
      this.fwG = c.createGain(); this.fwG.gain.value = 0; this.fwO.connect(hp); hp.connect(this.fwG); this.fwG.connect(this.master); this.fwO.start();
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 3;
      this.chG = c.createGain(); this.chG.gain.value = 0; s.connect(bp); bp.connect(this.chG); this.chG.connect(this.master); s.start();
    }
    const sp = Math.abs(car.u), rev = sp / (2 * Math.PI * (car.S.r || 0.34)), coast = thr < 0.05 && sp > 0.6;
    this.fwO.frequency.setTargetAtTime(Math.max(4, rev * 30), t, 0.05);
    this.fwG.gain.setTargetAtTime(on * (coast ? 0.022 + Math.min(0.02, sp * 0.002) : 0), t, 0.04);
    this.chG.gain.setTargetAtTime(on * (thr > 0.05 && sp > 0.4 ? 0.012 + 0.03 * thr * Math.min(1, sp / 7) : 0), t, 0.08);
  }
  // campanello della bicicletta: due colpi metallici
  bell(vol = 1) {
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime;
    for (const d of [0, 0.13]) for (const [f, a] of [[2650, 0.16], [4120, 0.07], [6900, 0.03]]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(a * vol, t + d + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.7);
      o.connect(g); g.connect(this.master); o.start(t + d); o.stop(t + d + 0.75);
    }
  }
  beep(vol, pitch = 1) {
    const c = this.ctx; if (!c || vol < 0.01) return; const t = c.currentTime, d = 0.28 + Math.random() * 0.3;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * vol, t + 0.02); g.gain.setValueAtTime(0.22 * vol, t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.06); g.connect(this.master);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; f.connect(g);
    for (const hz of [415, 523]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = hz * pitch; o.connect(f); o.start(t); o.stop(t + d + 0.08); }
  }
  // sirena di un mezzo di soccorso del traffico, in lontananza (kind 0 = nessuna)
  sirenFar(kind, vol) {
    const c = this.ctx; if (!c) return;
    if (this.farO && this.farK !== kind) { const [a, l, g] = this.farO; a.stop(); l.stop(); g.disconnect(); this.farO = null; }
    if (!kind) return;
    if (!this.farO) {
      const [f0, f1, rate] = kind === 1 ? [466, 622, 1.9] : kind === 2 ? [392, 660, 1.15] : [370, 494, 0.8];
      const g = c.createGain(); g.gain.value = 0; g.connect(this.master);
      const a = c.createOscillator(); a.type = 'square'; a.frequency.value = (f0 + f1) / 2;
      const l = c.createOscillator(); l.type = 'square'; l.frequency.value = rate; const lg = c.createGain(); lg.gain.value = (f1 - f0) / 2; l.connect(lg); lg.connect(a.frequency);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300; a.connect(f); f.connect(g); a.start(); l.start(); this.farO = [a, l, g]; this.farK = kind;
    }
    this.farO[2].gain.setTargetAtTime(vol, c.currentTime, 0.15);
  }
  // auto elettriche (gt65): toni che salgono coi giri del motore, un ronzio quando recupera, sotto i 20 km/h l'avvisatore per chi è a
  // piedi. k volume (0 spenta); la voce si sceglie in officina (S.suo). Lo spunto alza tono e volume, senza soffio né scoppi
  elettrica(car, thr, k) {
    const c = this.ctx; if (!c || (k <= 0 && !this.evK)) return; const t = c.currentTime; this.evK = k;   // i nodi nascono la prima volta che si sale su un'elettrica
    if (!this.evG) {
      const f = this.evF = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5; this.evG = c.createGain(); this.evG.gain.value = 0; f.connect(this.evG); this.evG.connect(this.master);
      this.evO = Array.from({ length: 6 }, () => { const o = c.createOscillator(), g = c.createGain(); g.gain.value = 0; o.connect(g); g.connect(f); o.start(); return [o, g]; });
    }
    this.evG.gain.setTargetAtTime(k, t, 0.05); if (k <= 0) return;
    const V = !car.S.suo && EV_SERIE[car.S.voce] || VOCI_EV[car.S.suo || 0] || VOCI_EV[0], u = Math.abs(car.u), rps = car.rpm / 60, via = Math.min(1, u / 2.5), sp = car.nosF || 0, forza = Math.min(1, Math.pow(thr, 0.7) + 0.5 * sp), rec = Math.min(1, (car.reg || 0) / 0.25), O = this.evO;
    const suona = (i, tipo, hz, g) => { const [o, a] = O[i]; if (o.type !== tipo) o.type = tipo; o.frequency.setTargetAtTime(Math.min(7000, hz), t, 0.03); a.gain.setTargetAtTime(g, t, 0.05); };
    V.toni.forEach(([tipo, ordine, base, fermo, tiro], i) => suona(i, tipo, base + rps * ordine * (1 + 0.05 * sp), V.vol * (fermo * via + tiro * forza * Math.min(1, 0.35 + u / 12))));
    suona(3, 'sawtooth', 55 + rps * 3, V.vol * 0.05 * rec * via);   // recupero
    const lento = V.avviso * Math.min(1, u / 0.7) * (1 - Math.min(1, Math.max(0, (u - 4.4) / 1.6))), trema = 0.75 + 0.25 * Math.sin(t * 9);   // avvisatore: due note che salgono piano, da 16 a 21 km/h sfuma
    suona(4, 'sine', 392 + u * 26, 0.05 * lento * trema); suona(5, 'sine', 523 + u * 34, 0.035 * lento);
    this.evF.frequency.setTargetAtTime(V.filtro * (0.7 + 0.5 * forza), t, 0.05);
  }
  // passa al timbro di un motore grosso (n cilindri, 0 quello di sempre): solo quando si cambia auto
  cambiaTimbro(n) {
    if (n === this.timbro) return; this.timbro = n; const c = this.ctx, T = TIMBRI[n], t = c.currentTime;
    if (T && !this.onde[n]) { const re = new Float32Array(T.onda.length + 1), im = new Float32Array(T.onda.length + 1); T.onda.forEach((a, i) => { const f = (i + 1) * (i + 2) * 0.9; re[i + 1] = a * Math.sin(f); im[i + 1] = a * Math.cos(f); }); this.onde[n] = c.createPeriodicWave(re, im); }   // fasi sparse: meno picchi, più corpo
    this.osc.setPeriodicWave(T ? this.onde[n] : this.onda); this.g2.gain.setTargetAtTime(T ? 0.1 : 0.18, t, 0.05); this.gs.gain.setTargetAtTime(T ? T.basso[1] : 0.5, t, 0.05);
  }
  horn(on, pitch = 1) {
    const c = this.ctx; if (!c) return;
    if (on && !this.hornO) {
      const g = c.createGain(); g.gain.value = 0.25; g.connect(this.master);
      const a = c.createOscillator(), b = c.createOscillator(); a.type = b.type = 'square'; a.frequency.value = 415 * pitch; b.frequency.value = 523 * pitch;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; a.connect(f); b.connect(f); f.connect(g); a.start(); b.start(); this.hornO = [a, b, g];
    } else if (!on && this.hornO) { const [a, b, g] = this.hornO; a.stop(); b.stop(); g.disconnect(); this.hornO = null; }
  }
  update(dt, car, thr, drivingSound = true) {
    const c = this.ctx; if (!c) return; const t = c.currentTime; const tc = 0.03;
    const S = car.S, nT = !S.ev && !S.boat && !S.plane && TIMBRI[S.cyl] ? S.cyl : 0, Q = TIMBRI[nT], die = S.voce === 'gasolio', rpm = car.rpm; const f = rpm / 60 * (S.cyl || 4) / 2 * (die ? 0.72 : 1);   // frequenza di accensione (4 cilindri; le moto ne hanno 1, 2 o 4). A gasolio gira più piano (gt65)
    let on = typeof drivingSound === 'number' ? drivingSound : drivingSound ? 1 : 0;   // a piedi: il motore si sente meno allontanandosi
    const ped = !!car.S.pedal; this.pedal(car, thr, ped ? on : 0); if (ped) { on = 0; this.popT = 0; }   // in bici: niente motore, catena e ruota libera
    const vera = on; this.elettrica(car, thr, S.ev ? vera : 0); if (S.ev) { on = 0; this.popT = 0; this.boost = 0; }   // dal motore a scoppio non esce niente
    this.cambiaTimbro(nT); const am = S.ev ? 0 : Q ? Q.ruvido : die ? 0.26 : 0.12; if (am !== (this.amV ?? 0.12)) { this.amV = am; this.amG.gain.setTargetAtTime(am, t, 0.05); }   // il battito si somma al volume del motore: a gasolio più ruvido, sulle elettriche spento
    this.osc.frequency.setTargetAtTime(Q ? f * 0.5 : f, t, tc); this.osc2.frequency.setTargetAtTime(f * 0.5, t, tc); this.sub.frequency.setTargetAtTime(Q ? f * Q.basso[0] : f * 0.5, t, tc);
    this.am.frequency.setTargetAtTime(f * 0.25 + 3, t, tc);
    const load = Math.max(thr, 0.15), X = S.exh || 0, T = S.turbo;   // X: stadio dello scarico elaborato, T: turbina (gt58); 0 e niente di serie
    this.engF.frequency.setTargetAtTime((260 + rpm * 0.33 * (0.45 + thr * 0.9)) * (1 + 0.14 * X) * (die ? 0.62 : Q ? Q.acuto : 1), t, tc);
    this.engG.gain.setTargetAtTime(on * (0.16 + 0.26 * load + rpm / 7200 * 0.12) * (1 + 0.09 * X) * (Q ? Q.vol : 1), t, tc);
    this.intF.frequency.setTargetAtTime(500 + rpm * 0.4, t, tc);
    this.intG.gain.setTargetAtTime(on * thr * (0.04 + rpm / 7200 * 0.16) * (1 + 0.1 * X + (T ? 0.3 * car.boost : 0)), t, tc);
    if (T) this.boost = car.boost; else if (!S.ev) this.boost += ((thr > 0.5 && rpm > 2800 ? 1 : 0) - this.boost) * Math.min(1, dt * (thr > 0.5 ? 1.5 : 6));
    this.turbo.frequency.setTargetAtTime(T ? 1500 + 5200 * this.boost + rpm * 0.15 : 2200 + rpm * 0.6 * this.boost, t, T ? 0.06 : tc);   // con la turbina vera il fischio sale con la pressione
    this.turboG.gain.setTargetAtTime(on * this.boost * (T ? 0.02 + 0.03 * T.k : 0.012 * (Q ? Q.soffio : 1)), t, tc);
    this.nosHiss(on > 0.9 && !S.ev ? car.nosF || 0 : 0);
    // scoppiettii in rilascio dagli alti regimi
    if (!S.ev && (!die || X) && this.prevThr > 0.6 && thr < 0.1 && rpm > (X ? S.redline * 0.55 : 4500)) this.popT = 0.6 + 0.2 * X;
    if (this.popT > 0) { this.popT -= dt; if (Math.random() < dt * (14 + 5 * X)) { this.pop(0.5 + Math.random() * 0.4 + 0.12 * X); this.popN = (this.popN || 0) + 1; } }   // popN: la fiammatella dallo scarico (js/main.js)
    this.prevThr = thr;
    const sp = car.speed;
    const slip = Math.max(0, Math.max(car.slipR, car.slipF) - 0.09) * Math.min(1, sp / 6) + car.wheelSpin * 0.5 + (car.hand && sp > 3 ? 0.4 : 0);   // sgommata (gt63): wheelSpin 1, fischio più alto con le ruote che girano (car.ws)
    this.tyreG.gain.setTargetAtTime(car.air ? 0 : Math.min(0.32, slip * 0.9), t, 0.05);
    this.tyreF.frequency.setTargetAtTime(1100 + Math.min(800, (sp + (car.ws || 0)) * 18), t, 0.1);
    const wet = car.S.boat || (car.S.plane && !car.fly && !car.ashore);   // in mare (gt50): al posto della strada lo scroscio dell'acqua sotto lo scafo
    this.roadG.gain.setTargetAtTime(car.air ? 0 : wet ? Math.min(0.26, 0.02 + sp * 0.014) : Math.min(0.22, sp * 0.007) * (ped ? 0.35 : 1), t, 0.1);
    this.roadF.frequency.setTargetAtTime(wet ? 650 + sp * 32 : 160 + sp * 6, t, 0.1);
    this.windG.gain.setTargetAtTime(Math.min(0.2, sp * sp * 0.00006), t, 0.1);
  }
  // (gt71) otturatore degli autovelox: due scatti secchi e piccoli, senza note
  scatto() {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    for (const [d, v, fr] of [[0, 0.3, 3400], [0.055, 0.2, 2200]]) { const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = 1.1; const g = c.createGain(); g.gain.setValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.035); s.connect(f); f.connect(g); g.connect(this.master); s.start(t + d, Math.random()); s.stop(t + d + 0.06); }
  }
}
// (gt71 aria) anelli e lanci: note brevi e basse di volume, pizzicate. Ogni anello di fila sale di un gradino, mai due volte lo stesso colpo secco
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
Object.assign(CarAudio.prototype, {
  nota(hz, d, vol, dt = 0, ty = 'triangle') { const c = this.ctx, t = c.currentTime + dt, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = ty; o.frequency.value = hz; f.type = 'lowpass'; f.frequency.setValueAtTime(hz * 5, t); f.frequency.exponentialRampToValueAtTime(hz * 1.4, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.02); },
  anello(n, centro) { if (!this.ctx) return; const hz = 294 * 2 ** (PENTA[Math.min(n, PENTA.length - 1)] / 12); this.whoosh(0.45); this.nota(hz, 0.42, 0.085); if (centro) this.nota(hz * 1.5, 0.5, 0.05, 0.05); },
  mancato() { if (!this.ctx) return; this.nota(165, 0.38, 0.09, 0, 'sine'); this.nota(139, 0.5, 0.08, 0.09, 'sine'); },
  sfera() { if (!this.ctx) return; this.whoosh(0.6); this.nota(392, 0.6, 0.06); this.nota(587, 0.7, 0.05, 0.07); this.nota(784, 0.8, 0.035, 0.14); },
});
