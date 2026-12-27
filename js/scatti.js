// Registratore di scatti (gt67, modalità sviluppatore). Acceso segna ogni fotogramma arrivato in ritardo e che cosa stava succedendo: un urto, un pezzo di
// città che si costruisce, un modello che arriva, shader nuovi, byte mandati alla scheda grafica, il passo del gioco più caro, la memoria ripulita. Tiene
// gli ultimi cinque minuti e ne fa un resoconto breve da incollare in chat: serve a capire gli scatti su un computer che non è il nostro. Per misurare
// avvolge le funzioni del gioco solo mentre è acceso, e spegnendolo rimette le originali: spento non c'è niente da pagare. Nel resoconto non c'è niente di personale:
// schermo, scheda grafica, programma con cui si naviga, e dove si era nel gioco.
const DURATA = 300, FETTA = 10, MAX = 500, PASSO = 0.25, CASE = 400;   // secondi tenuti, secondi per fetta, scatti tenuti, istogrammi a quarti di ms fino a 100
const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('it-IT', { maximumFractionDigits: 1, useGrouping: false }), n0 = (v) => Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' });
const peso = (b) => (b > 1e6 ? n1(b / 1048576) + ' MB' : Math.round(b / 1024) + ' KB'), quanti = (n, uno, tanti) => n + ' ' + (n === 1 ? uno : tanti), min = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const segna = (H, v) => { H[Math.min(CASE - 1, Math.max(0, Math.floor(v / PASSO)))]++; };
const quanto = (H, p) => { let n = 0, s = 0; for (const v of H) n += v; if (!n) return 0; for (let i = 0; i < CASE; i++) if ((s += H[i]) >= n * p) return (i + 0.5) * PASSO; return CASE * PASSO; }, detto = (H, p) => { const v = quanto(H, p); return v > CASE * PASSO - 1 ? 'oltre ' + CASE * PASSO : n1(v); };

export class Scatti {
  // G: gli oggetti del gioco (js/main.js); G.spie(): [oggetto, funzione, nome] dei passi da cronometrare
  constructor(G) {
    this.G = G; this.giu = []; this.t0 = performance.now(); this.lunghi = []; this.tolti = 0; this.fette = []; this.vuoto(); this.salta = 3; this.arrivi = []; this.sotto = 0;
    const R = this, r = G.renderer, gl = this.gl = r.getContext(), up = (n) => { this.F.byte += n || 0; this.F.invii++; };
    for (const [o, k, nome] of G.spie()) if (o && typeof o[k] === 'function') this.avvolgi(o, k, function (f, io, a) { const t = performance.now(), s = R.sotto; R.sotto = 0; try { return f.apply(io, a); } finally { const d = performance.now() - t; R.F.passi[nome] = (R.F.passi[nome] || 0) + d - R.sotto; R.sotto = s + d; } });
    this.avvolgi(G.Dmg.prototype, 'hit', function (f, io, a) { R.F.urti++; R.F.forza = Math.max(R.F.forza, a[4] || 0); return f.apply(io, a); });
    // quello che passa verso la scheda grafica
    const conta = (k, quanti) => this.avvolgi(gl, k, (f, io, a) => { up(quanti(a)); return f.apply(io, a); }), lato = (v) => (v && (v.byteLength || (v.width || v.videoWidth || 0) * (v.height || v.videoHeight || 0) * 4)) || 0;
    conta('bufferData', (a) => (typeof a[1] === 'number' ? 0 : a[4] ? a[4] * a[1].BYTES_PER_ELEMENT : lato(a[1]))); conta('bufferSubData', (a) => (a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : lato(a[2])));
    for (const k of ['texImage2D', 'texSubImage2D', 'texSubImage3D', 'compressedTexSubImage2D']) conta(k, (a) => { for (let i = a.length - 1; i > 1; i--) if (a[i] && typeof a[i] === 'object') return lato(a[i]); return 0; });
    G.LAV.SPIA.f = (k, ms) => { const L = this.F.lavori; L.push([k, ms]); }; this.giu.push(() => { G.LAV.SPIA.f = null; });
    try { const O = this.oss = new PerformanceObserver((L) => { for (const e of L.getEntries()) if (e.name.startsWith(location.origin)) { const n = decodeURI(e.name.slice(location.origin.length)).replace(/\?.*$/, '').replace(/^.*\/data\//, ''); this.arrivi.push([n, e.decodedBodySize || e.transferSize || 0]); } }); O.observe({ type: 'resource' }); this.giu.push(() => O.disconnect()); } catch (e) { /* si fa senza */ }
    // la pulizia della memoria non si dichiara: un oggetto buttato via avvisa quando sparisce
    try { const fr = this.fr = new FinalizationRegistry(() => { if (R.fr !== fr) return; R.F.gc = 1; fr.register({}, 0); }); fr.register({}, 0); this.giu.push(() => { R.fr = null; }); } catch (e) { /* si fa senza */ }
    this.noti = new WeakSet(r.info.programs);   // gli shader che c'erano già
    // quanto lavora la scheda grafica, dove il browser lo dice
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.domande = []; this.libere = []; this.aperta = null;
  }
  avvolgi(o, k, f) { const era = o[k], sua = Object.prototype.hasOwnProperty.call(o, k); o[k] = function (...a) { return f(era, this, a); }; this.giu.push(() => { if (sua) o[k] = era; else delete o[k]; }); }
  spegni() { for (const f of this.giu.reverse()) f(); this.giu = []; if (this.aperta) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.aperta = null; } for (const d of [...this.domande, ...this.libere]) this.gl.deleteQuery(d.q || d); this.domande = []; this.libere = []; this.fine0 = performance.now(); }
  vuoto() { this.F = { passi: {}, urti: 0, forza: 0, byte: 0, invii: 0, lavori: [], gc: 0, js: 0, riq: null, riqMs: 0, prog: 0, geo: 0, tra: 0, mem: 0, gpu: null, t: 0 }; }
  fetta(t) { const k = Math.floor((t - this.t0) / 1000 / FETTA); let f = this.fette[this.fette.length - 1]; if (!f || f.k !== k) { this.fette.push(f = { k, n: 0, ms: 0, js: new Uint32Array(CASE), gpu: new Uint32Array(CASE), raw: new Uint32Array(CASE), passi: {}, byte: 0, lav: 0, radio: 0 }); while (this.fette[0].k < k - DURATA / FETTA) this.fette.shift(); } return f; }
  // all'inizio di un fotogramma: quanto è durato quello di prima, e se troppo perché
  inizio(raw) {
    const t = performance.now(), F = this.F, G = this.G, ST = G.ST; this.gira();
    if (ST.paused || !ST.started || ST.bg || raw > 3000 || !F.t) this.salta = 3;
    if (this.salta > 0) this.salta--;
    else {
      const f = this.fetta(t), P = G.LAV.TEMPO.periodo; f.n++; f.ms += raw; f.byte += F.byte; f.lav += F.js; if (G.radio()) f.radio++; segna(f.js, F.js); segna(f.raw, raw); for (const k in F.passi) f.passi[k] = (f.passi[k] || 0) + F.passi[k];
      if (raw > P * 1.7 && raw > P + 5) { F.raw = raw; F.quando = (t - this.t0) / 1000; F.arrivi = this.arrivi.splice(0); this.dove(F); this.lunghi.push(F); if (this.lunghi.length > MAX) { this.lunghi.shift(); this.tolti++; } }
    }
    this.arrivi.length = 0; this.vuoto(); const I = G.renderer.info, N = this.F; N.t = t; N.job = G.world._job && G.world._job.job.k; this.p0 = I.programs.length; this.g0 = I.memory.geometries; this.x0 = I.memory.textures; this.pronti = 0; for (const q of G.world.tiles.values()) if (q.ready) this.pronti++;
    this.m0 = performance.memory ? performance.memory.usedJSHeapSize : 0; if (this.mPrima && this.m0) F.mem = this.m0 - this.mPrima;   // scesa fra un fotogramma e l'altro
    if (this.ext && this.domande.length < 12) { const q = this.libere.pop() || this.gl.createQuery(); this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.aperta = q; this.domande.push({ q, F: N }); }
  }
  // in fondo al fotogramma
  fine() {
    const F = this.F, G = this.G; if (!F.t) return; if (this.aperta) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.aperta = null; }
    const I = G.renderer.info, W = G.world; F.prog = I.programs.length - this.p0; F.geo = I.memory.geometries - this.g0; F.tra = I.memory.textures - this.x0; const J = F.job || (W._job && W._job.job.k); if (J && W.speso > 0.05) { F.riq = J; F.riqMs = W.speso; }
    this.mPrima = performance.memory ? performance.memory.usedJSHeapSize : 0; F.mem = Math.min(0, this.mPrima - this.m0); F.js = performance.now() - F.t;
    if (F.prog > 0) { F.shader = []; for (const p of I.programs) if (!this.noti.has(p)) { this.noti.add(p); if (F.shader.length < 3) F.shader.push(this.nomeShader(p)); } }
  }
  // uno shader non ha nome: si dice che materiale è e chi lo usa, quanto basta per ritrovarlo e metterlo fra i provini (js/provini.js)
  nomeShader(p) {
    const P = this.G.renderer.properties; let s = ''; this.G.scene.traverse((o) => { if (s || !o.material) return; for (const m of [].concat(o.material, o.customDepthMaterial || [])) { const q = P.get(m).programs; if (!q || ![...q.values()].includes(p)) continue;
      const k = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; let n = o; while (n && !n.name) n = n.parent; s = [k.length < 40 && k, m.map && 'immagine', m.alphaTest && 'ritagli', m.transparent && 'trasparente', o.receiveShadow && 'ombra', o.isBatchedMesh ? 'gruppo' : o.isInstancedMesh ? 'istanze' : o.isPoints ? 'punti' : '', n && n.name, Object.keys(o.geometry ? o.geometry.attributes : {}).join('+')].filter(Boolean).join(', '); break; } });
    return (p.name || p.type || '?').replace(/^Mesh(.*)Material$/, '$1') + (s ? ` (${s})` : '');
  }
  // le risposte della scheda grafica arrivano qualche fotogramma dopo
  gira() {
    const gl = this.gl, D = this.domande; if (!this.ext) return; const rotta = gl.getParameter(this.ext.GPU_DISJOINT_EXT);
    while (D.length && D[0].q !== this.aperta && gl.getQueryParameter(D[0].q, gl.QUERY_RESULT_AVAILABLE)) { const d = D.shift(), ms = gl.getQueryParameter(d.q, gl.QUERY_RESULT) / 1e6; this.libere.push(d.q); if (rotta || !(ms > 0) || ms > 2000) continue; d.F.gpu = ms; const f = this.fette[this.fette.length - 1]; if (f && !this.G.ST.paused) segna(f.gpu, ms); }
  }
  dove(F) { const G = this.G, [x, z] = G.qui(), q = G.zona(x, z), foot = G.ST.mode === 'foot'; F.dove = (q ? q.name : 'x ' + Math.round(x) + ' z ' + Math.round(z)) + (foot ? ', a piedi' : `, ${Math.round(Math.abs(G.car.kmh || 0))} km/h`); }
  // il motivo più probabile, in una parola
  causa(F) {
    const lav = F.lavori.reduce((a, l) => a + l[1], 0), pul = F.gc || F.mem < -4e6, meta = F.raw * 0.5;
    if (F.js > meta || (F.js > 8 && F.raw < F.js * 2.5)) { const [k, v] = this.caro(F); if (F.urti && ((F.passi.danni || 0) > 2 || F.js > 8) && !(v > F.js * 0.6 && k === 'disegno')) return 'urto'; if (F.riqMs > F.js * 0.4) return 'pezzo di città'; if (lav > F.js * 0.4) return 'preparazione'; if (pul) return 'memoria ripulita'; return k ? 'gioco: ' + k : 'gioco'; }
    if (F.prog > 0) return 'shader nuovi'; if (F.byte > 2.5e6) return 'dati alla scheda grafica'; if (pul) return 'memoria ripulita'; if (F.gpu > F.raw * 0.6) return 'scheda grafica'; if (F.urti) return 'urto';
    return 'fuori dal gioco (browser, sistema o scheda grafica)';
  }
  caro(F) { let k = '', v = 0; for (const q in F.passi) if (F.passi[q] > v) { v = F.passi[q]; k = q; } return [k, v]; }
  lavoro(k) { const m = /^([gvm])(\d+)$/.exec(k || ''), V = this.G.VEHICLES; return m && V[m[2]] ? 'modello ' + V[m[2]].n : { mia: 'preparazione della tua auto', prove: 'prova dei danni', provini: 'prove degli shader', provini2: 'prove degli shader', vista: 'shader delle finestre' }[k] || (/^uniti/.test(k || '') ? 'dettagli riuniti' : 'preparativi'); }
  frase(F) {
    const L = [], [k, v] = this.caro(F); if (F.urti) L.push(F.urti > 1 ? `urto (${F.urti} colpi, danni ${n1(F.passi.danni || 0)} ms)` : `urto (danni ${n1(F.passi.danni || 0)} ms)`); if (F.riq) L.push(`costruiva il riquadro ${F.riq} (${n1(F.riqMs)} ms)`);
    const M = new Map(); for (const [c, ms] of F.lavori) { const n = this.lavoro(c); M.set(n, (M.get(n) || 0) + ms); } for (const [n, ms] of [...M].sort((a, b) => b[1] - a[1]).slice(0, 2)) if (ms > 0.3) L.push(`${n} (${n1(ms)} ms)`);
    if (F.prog > 0) L.push(quanti(F.prog, 'shader nuovo', 'shader nuovi') + (F.shader && F.shader.length ? ': ' + F.shader.join('; ') : '')); if (F.byte > 3e5) L.push(peso(F.byte) + ' alla scheda'); if (F.geo > 0) L.push(quanti(F.geo, 'forma nuova', 'forme nuove')); if (F.tra > 0) L.push(quanti(F.tra, 'immagine nuova', 'immagini nuove'));
    if (F.arrivi && F.arrivi.length) { const b = F.arrivi.reduce((a, q) => a + q[1], 0); L.push('arrivati ' + F.arrivi.slice(0, 2).map((q) => q[0]).join(', ') + (F.arrivi.length > 2 ? ` e altri ${F.arrivi.length - 2}` : '') + (b ? ` (${peso(b)})` : '')); }
    if (F.gc || F.mem < -4e6) L.push('memoria ripulita' + (F.mem < -4e6 ? ' di ' + peso(-F.mem) : '')); if (k && v > 1) L.push(`più caro: ${k} ${n1(v)} ms`); return L.join(' · ') || 'niente di particolare';
  }
  chi() {
    const u = navigator.userAgent, q = (r) => (u.match(r) || [])[1], c = q(/Edg\/(\d+)/) ? 'Edge ' + q(/Edg\/(\d+)/) : q(/Firefox\/(\d+)/) ? 'Firefox ' + q(/Firefox\/(\d+)/) : q(/OPR\/(\d+)/) ? 'Opera ' + q(/OPR\/(\d+)/) : q(/(?:Chrome|CriOS)\/(\d+)/) ? 'Chrome ' + q(/(?:Chrome|CriOS)\/(\d+)/) : q(/Version\/([\d.]+).*Safari/) ? 'Safari ' + q(/Version\/([\d.]+).*Safari/) : 'altro';
    return c + ' su ' + (/iPhone|iPad/.test(u) ? 'iOS' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'macOS' : /Windows/.test(u) ? 'Windows' : 'Linux');
  }
  scheda() { const gl = this.gl, e = gl.getExtension('WEBGL_debug_renderer_info'); let s = ''; try { s = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''; } catch (x) { /* niente */ } return String(s).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 90) || '?'; }
  somma(k) { const H = new Uint32Array(CASE); for (const f of this.fette) for (let i = 0; i < CASE; i++) H[i] += f[k][i]; return H; }
  // le due righe su chi e come: schermo, ritmo dato dal browser e scelto, qualità, radio (che da sola tiene accesi rete e decodifica)
  testa() {
    const G = this.G, c = G.renderer.domElement, con = G.OPT(), R = G.ritmo, n = this.fette.reduce((a, f) => a + f.n, 0), rad = this.fette.reduce((a, f) => a + f.radio, 0) / (n || 1);
    return [`Schermo ${screen.width}×${screen.height}, densità ${n1(devicePixelRatio || 1)}, disegno ${c.width}×${c.height}, ${R.certo ? Math.round(1000 / R.P) + ' Hz' : 'frequenza non riconosciuta'}, tetto ${R.max || 'nessuno'}${R.n > 1 ? ` (uno ogni ${R.n})` : ''}, qualità ${{ low: 'bassa', mid: 'media', high: 'alta' }[con.q] || con.q}, traffico ${con.traffic}, pedoni ${con.peds}, radio ${rad > 0.95 ? 'accesa' : rad > 0 ? `accesa ${Math.round(rad * 100)}% del tempo` : 'spenta'}`,
      `${this.chi()}, ${navigator.hardwareConcurrency || '?'} processori, scheda grafica: ${this.scheda()}`];
  }
  // i numeri in breve (js/consumo.js); lavoro: ms di gioco ogni secondo, cioè quanto scalda il processore
  conti() { let n = 0, ms = 0, lav = 0; for (const f of this.fette) { n += f.n; ms += f.ms; lav += f.lav; } const h = this.somma('js'); return { al: n * 1000 / (ms || 1), js: quanto(h, 0.5), js99: quanto(h, 0.99), gpu: quanto(this.somma('gpu'), 0.5), lavoro: lav / (ms || 1) * 1000, tardi: this.lunghi.length / (n || 1) * 100 }; }
  // il testo da mandare: chi, come va, le cause, gli scatti peggiori e gli ultimi. corto: senza chi, e solo i quattro peggiori
  testo(corto = false) {
    const G = this.G, ora = ((this.fine0 || performance.now()) - this.t0) / 1000, da = ora - DURATA, L = this.lunghi.filter((F) => F.quando > da), S = (k) => this.somma(k);
    let n = 0, ms = 0, lav = 0; const P = {}; for (const f of this.fette) { n += f.n; ms += f.ms; lav += f.lav; for (const k in f.passi) P[k] = (P[k] || 0) + f.passi[k]; } const hj = S('js'), hg = S('gpu'), hr = S('raw'), I = G.contati(), g50 = quanto(hg, 0.5);
    const O = [corto ? `Ultimi ${min(Math.min(ora, DURATA))} minuti` : `Scatti in Albisola (${G.V}), ultimi ${min(Math.min(ora, DURATA))} minuti`, ...(corto ? [] : this.testa())];
    if (!n) return O.concat('Ancora nessun fotogramma: si registra mentre si gioca, non nei menu.').join('\n');
    O.push(`Fotogrammi ${n0(n)}, media ${n1(n * 1000 / ms)} al secondo, in ritardo ${L.length} (${n1(L.length / n * 100)}%), oltre 33 ms ${L.filter((F) => F.raw > 33).length}, oltre 100 ms ${L.filter((F) => F.raw > 100).length}`,
      `Durata: la metà entro ${detto(hr, 0.5)} ms, 99 su cento entro ${detto(hr, 0.99)}. Lavoro del gioco: ${detto(hj, 0.5)} ms, 99 su cento entro ${detto(hj, 0.99)}, ${n0(lav / ms * 1000)} ms ogni secondo. Scheda grafica: ${g50 ? n1(g50) + ' ms, 99 su cento entro ' + detto(hg, 0.99) : 'il browser non lo dice'}`,
      'In media a fotogramma: ' + Object.entries(P).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${n1(v / n)}`).join(', ') + ` ms; ${n0(I.calls)} disegni, ${n0(I.tri / 1000)} mila triangoli` + (performance.memory ? `; memoria ${peso(performance.memory.usedJSHeapSize)}` : ''));
    if (!L.length) return O.concat('Nessuno scatto.').join('\n');
    const C = new Map(); for (const F of L) { const k = this.causa(F), q = C.get(k) || C.set(k, [0, 0]).get(k); q[0]++; q[1] = Math.max(q[1], F.raw); } O.push('Cause: ' + [...C].sort((a, b) => b[1][0] - a[1][0]).map(([k, [q, m]]) => `${k} ${q} (max ${Math.round(m)} ms)`).join(', '));
    const riga = (F) => `${min(F.quando)}  ${Math.round(F.raw)} ms (gioco ${n1(F.js)}${F.gpu ? ', scheda ' + n1(F.gpu) : ''})  ${F.dove}: ${this.frase(F)}`, peggio = [...L].sort((a, b) => b.raw - a.raw).slice(0, corto ? 4 : 12), ult = corto ? [] : L.slice(-6).filter((F) => !peggio.includes(F));
    O.push('I peggiori:', ...peggio.map(riga)); if (ult.length) O.push('Gli ultimi:', ...ult.map(riga)); if (this.tolti) O.push(`(altri ${this.tolti} più vecchi non tenuti)`); return O.join('\n');
  }
}
