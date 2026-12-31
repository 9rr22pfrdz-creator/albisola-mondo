// Prova di consumo (gt74, percorso rifatto con la gt77, modalità sviluppatore): circa cinque minuti da soli, sempre lo stesso percorso alle stesse ore, per
// confrontare due telefoni, due versioni o due scelte di grafica senza che c'entri come si gioca. Il guidatore automatico segue il navigatore coi comandi
// veri, tiene la destra e rallenta prima delle curve; se resta fermo riparte più avanti sul percorso. Ogni tappa ha un registratore suo (js/scatti.js).
// La prima e la penultima tappa sono uguali: se la seconda volta va peggio, il telefono si è scaldato e si è frenato. L'ultima dice chi è il collo: con metà
// risoluzione la scheda grafica ha un quarto del lavoro, il gioco lo stesso. In piazza Dante si misura quanto pesano, una
// per una, le cose che costano di più (VOCI). La partita non ci rimette: da qui in poi non si salva più, e alla fine si ricarica.
import { Scatti } from './scatti.js?v=gt92';

const CENTRO = { x: -2690, z: 3318, a: Math.atan2(-2477 + 2690, 3149 - 3318) }, MARE = { x: -86.6, z: 547.6, a: Math.atan2(-79.1 + 86.6, 566.1 - 547.6) }, PARCO = { x: -473, z: 373, a: 0 };
const DANTE = { x: -13.5, z: 803, a: Math.atan2(-26.1 + 13.5, 779.8 - 803) };
const TAPPE = [   // da: dove si comincia (se manca si prosegue da lì), ora, a: dove porta il navigatore, km: velocità, folla: quanto traffico, voce: fermi, con una cosa accesa e spenta a turno (VOCI)
  { n: 'Fermo in centro a Savona', s: 20, da: CENTRO, ora: 12 },
  { n: 'In auto da Savona ad Albissola', s: 50, a: [-600, 1500], km: 95 },
  { n: 'Lungomare di sera', s: 26, da: MARE, ora: 21.5, a: [828, 568], km: 60 },
  { n: 'Centro nell\'ora di punta', s: 24, da: CENTRO, ora: 18, a: [-2057, 2409], km: 35, folla: 2 },
  { n: 'Parcheggio pieno, urtando le auto', s: 20, da: PARCO, ora: 12, urta: true },
  { n: 'Piazza Dante di giorno', s: 17, da: DANTE, ora: 17, voce: 'materiali' },
  { n: 'Piazza Dante di giorno', s: 17, voce: 'corto' },
  { n: 'Piazza Dante di giorno', s: 17, voce: 'ombre' },
  { n: 'Piazza Dante di sera', s: 17, da: DANTE, ora: 22, voce: 'bagliori' },
  { n: 'Piazza Dante di sera', s: 17, voce: 'luci' },
  { n: 'Di nuovo fermo in centro', s: 12, da: CENTRO, ora: 12 },
  { n: 'Fermo, a metà risoluzione', s: 8, meta: true },
];
// (gt92) quanto pesa ogni cosa su quel telefono: la stessa vista, con la cosa spenta e accesa a turno ogni due secondi, così il caldo e i cambi di potenza pesano
// uguale di qua e di là. A risoluzione più alta del solito, se no chi sta al tetto dei 60 non fa vedere la differenza. metti(G, S, k): 1 accesa, 0 spenta
const VOCI = {
  materiali: { n: 'Materiali veri', puo: (G, S) => S.ril.puo(), metti: (G, S, k) => (k ? S.ril.accendi() : S.ril.spegni()), posati: (G, S, k) => !k || S.ril.posati() },
  corto: { n: 'Luci della notte lasciate negli shader di giorno', metti: (G, S, k) => forza(k ? 0 : 1), posati: pronti },
  ombre: { n: 'Ombre del sole', metti: (G, S, k) => { forza(k ? 1 : 3); G.renderer.shadowMap.autoUpdate = !!k; }, posati: pronti },
  bagliori: { n: 'Bagliori', metti: (G, S, k) => { window.__game.BAGLIORI.fermi = !k; }, posati: () => true },
  luci: { n: 'Lampioni e fari sulle superfici', metti: (G, S, k) => forza(k ? 0 : 1), posati: pronti },
};
// gli shader della città in una versione decisa qui (js/versioni.js); null: tornano a seguire l'ora
function forza(v) { const V = window.__game.VERS; V.on = v === null; if (v !== null) for (const m of V.S) V.veste(m, v); else for (const m of V.S) V.veste(m, V.v); }
function pronti(G) { const P = G.renderer.properties; for (const m of window.__game.VERS.S) { const p = P.get(m).currentProgram; if (p && !p.isReady()) return false; } return true; }
const FETTA = 2, SCARTO = 0.45, PIU = 1.3;   // secondi per giro; quanto si butta dopo ogni cambio; di quanto cresce la risoluzione
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), el = (tag, stile = '', txt) => { const e = document.createElement(tag); e.style.cssText = stile; if (txt !== undefined) e.textContent = txt; return e; }, min = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const PIENO = 'position:fixed;inset:0;z-index:40;', TASTO = 'min-height:44px;padding:0 18px;border:0;border-radius:5px;background:var(--smalto);color:var(--notte);font:600 16px/1 var(--testo)';

export class Consumo {
  // S: la modalità sviluppatore; copia(testo); fatto(testo): il resoconto, da tenere
  constructor(S, copia, fatto) { this.S = S; this.G = S.G; this.copia = copia; this.fatto = fatto; this.i = -1; this.R = []; this.tot = 0; }
  // torna un testo se adesso non si può
  via() {
    const G = this.G, W = window.__game, T = this.T = W.touch; G.salva(); const no = G.vai({ ...CENTRO, n: 'Prova di consumo' }, 'auto'); if (no) return no; G.nonSalvare();
    W.ride('maestrale'); W.teleport({ ...CENTRO, n: 'Prova di consumo' });   // la solita auto, di serie, e ci si è sopra anche partendo a piedi
    this.S.fx.ferro = true; this.S.setReg(false); W.PAD.passo = () => {}; W.lasciaTutto();
    const q = this.velo = el('div', PIENO + 'display:flex;align-items:flex-end;justify-content:center;padding-bottom:calc(var(--sB, 0px) + 12px)'), s = el('button', TASTO); this.scritta = s; q.append(s); s.addEventListener('click', () => this.fine(true)); for (const e of ['touchstart', 'pointerdown', 'mousedown', 'wheel']) q.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
    this.tasti = (e) => { e.stopImmediatePropagation(); if (e.code === 'Escape' && !this.finita) this.fine(true); }; for (const e of ['keydown', 'keyup']) addEventListener(e, this.tasti, true); document.body.append(q);
    try { navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* si spegnerà */ }   // nessuno tocca lo schermo per cinque minuti
    this.prossima(); return '';
  }
  // quanto manca, contando anche il tempo di caricare fra una tappa e l'altra (di solito tre secondi, sei quando si cambia posto)
  manca() {
    let s = this.st === 'corsa' ? this.t.s - this.tt : this.t.s + Math.max(1, (this.t.da ? 6 : 3) - this.tt), n = 0, i = 0; TAPPE.forEach((t, k) => { if (!this.puo(t)) return; n++; if (k <= this.i) i++; else s += t.s + (t.da ? 6 : 3); });
    return `Tappa ${i} di ${n}, ancora ${min(Math.ceil(s / 5) * 5)} · Interrompi`;
  }
  prossima() {
    const G = this.G, Z = this.S; let t = TAPPE[++this.i]; while (t && !this.puo(t)) t = TAPPE[++this.i]; if (!t) { this.fine(false); return; } this.t = t; this.salti = 0; Object.assign(this.T, { gas: 0, brake: 0, slide: 0, tilt: 0, hand: 1 });   // fermi col freno a mano: il pedale, da fermi, fa retromarcia
    let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };   // stesso traffico, stessa gente
    if (t.da) { if (this.i) G.vai({ ...t.da, n: t.n }, 'auto'); Z.setTempo('fermo'); G.DN.hour = t.ora; }
    const f = t.voce ? 0 : t.folla || 1; if (f !== Z.trafK) Z.setTraffico(f); if ((f ? 1 : 0) !== Z.pedK) Z.setPedoni(f ? 1 : 0);   // in piazza Dante niente traffico: di diverso deve esserci solo la voce che si prova
    if (Z.ril.on && t.voce !== 'materiali') Z.ril.spegni(); if (t.voce) { this.v = VOCI[t.voce]; this.k = 1; this.v.metti(G, Z, 1); this.giri = [[], []]; if (!this.pr) { this.pr = G.renderer.getPixelRatio(); G.renderer.setPixelRatio(this.pr * PIU); } } else if (this.pr) { G.renderer.setPixelRatio(this.pr); this.pr = 0; }
    if (t.meta) G.renderer.setPixelRatio(G.renderer.getPixelRatio() / 2);
    this.st = 'attesa'; this.tt = 0; this.bene = 0;
  }
  // a ogni fotogramma di gioco
  passo() {
    if (this.finita) return; const G = this.G, Z = this.S, L = G.LAV, dt = Math.min(0.25, L.TEMPO.raw / 1000), t = this.t; this.tot += dt; this.tt += dt; const s = this.manca(); if (this.scritta.textContent !== s) this.scritta.textContent = s;
    if (this.st === 'attesa') {   // si parte a mondo costruito, sempre dallo stesso stato
      this.bene = Z.attesa || G.world.pending() || G.world.buildQueue.length || L.daFare() || (this.v && !this.v.posati(G, Z, this.k)) ? 0 : this.bene + dt; if (this.bene < 1.5 && this.tt < 20) return;
      if (this.v && this.k && !this.visto) { this.visto = true; this.k = 0; this.v.metti(G, Z, 0); this.bene = 0; return; }   // spenta e accesa una volta prima di contare: la scheda prepara tutt'e due
      this.st = 'corsa'; this.fetta = -1; this.T.hand = t.a || t.urta ? 0 : 1; this.tt = this.fermoT = this.calls = this.tri = this.n = 0; this.sec = []; if (t.a) this.parte(t.a); if (t.urta) this.bersagli(); this.reg = Z.reg = new Scatti(G); return;
    }
    const I = G.contati(), q = Math.floor(this.tt); this.n++; this.sec[q] = (this.sec[q] || 0) + 1; this.calls += I.calls; this.tri += I.tri; if (this.v) this.turno(); if (t.a) this.segui(t.km); else if (t.urta) this.urta(dt); if (this.tt >= t.s) { this.chiudi(); this.prossima(); }
  }
  chiudi() {
    const r = this.reg; if (!r) return; r.spegni(); this.S.reg = this.reg = null; const c = r.conti(), n = Math.max(1, this.n), v = (x) => (Math.round(x * 10) / 10).toLocaleString('it-IT');
    this.testa = this.testa || r.testa(); const nome = this.t.n + (this.v ? `, ${this.v.n.toLowerCase()} a turno` : ''); this.R.push([`${nome}: ${v(c.al)} al secondo, in ritardo ${v(c.tardi)}%; gioco ${v(c.js)} ms, 99 su cento entro ${v(c.js99)}, ${Math.round(c.lavoro)} ms ogni secondo${c.gpu ? `; scheda ${v(c.gpu)} ms` : ''}; ${Math.round(this.calls / n)} disegni, ${Math.round(this.tri / n / 1000)} mila triangoli${this.salti ? `; ripartito ${this.salti} volte` : ''}`, `Fotogrammi secondo per secondo: ${this.sec.slice(0, this.t.s).map((q) => q || 0).join(' ')}\n` + r.testo(true), nome]);
    if (this.v) { this.v.metti(this.G, this.S, 1); if (this.t.voce === 'corto' || this.t.voce === 'ombre' || this.t.voce === 'luci') forza(null); this.costo(); this.v = null; this.visto = false; }
  }
  puo(t) { const v = t.voce && VOCI[t.voce]; return !v || !v.puo || v.puo(this.G, this.S); }
  // la voce in prova si accende e si spegne a turno; di ogni giro si tengono i fotogrammi dopo il cambio
  turno() {
    const f = Math.floor(this.tt / FETTA), k = f & 1; if (f !== this.fetta) { this.fetta = f; this.k = k; this.v.metti(this.G, this.S, k); this.da = this.tt + SCARTO; this.giri[k].push([0, 0]); return; }
    if (!this.v.posati(this.G, this.S, k)) this.da = this.tt + SCARTO; if (this.tt < this.da) return; const q = this.giri[k][this.giri[k].length - 1]; q[0]++; q[1] += this.G.LAV.TEMPO.raw;
  }
  // il confronto in millisecondi per fotogramma, che si sommano (i fotogrammi al secondo no). Ogni giro acceso col giro spento che gli sta prima e quello dopo;
  // vale il confronto di mezzo. (gt92) Prima si scartavano le coppie troppo diverse, ed erano proprio quelle in cui i materiali pesavano davvero
  costo() {
    const m = (q) => (q && q[0] > 5 ? q[1] / q[0] : 0), [A, B] = this.giri.map((L) => L.map(m)), D = [], v = (x) => (Math.round(x * 10) / 10 || 0).toLocaleString('it-IT');
    for (let i = 0; i < B.length; i++) { const L = [A[i], A[i + 1]].filter(Boolean); if (B[i] && L.length) D.push([B[i] - L.reduce((a, b) => a + b, 0) / L.length, B[i]]); } if (!D.length) { (this.C = this.C || []).push(`${this.v.n}: troppo pochi fotogrammi per dirlo`); return; }
    const S = D.map((d) => d[0]).sort((a, b) => a - b), q = S[S.length >> 1], su = D.map((d) => d[1]).sort((a, b) => a - b)[D.length >> 1], base = su - q;
    (this.C = this.C || []).push(`${this.v.n}: ${q < 0 ? '' : '+'}${v(q)} ms a fotogramma (${v(q / base * 100)}%), da ${v(S[0])} a ${v(S[S.length - 1])} su ${S.length} confronti; ${v(1000 / base)} al secondo senza, ${v(1000 / su)} con${su < 17.2 ? '; al tetto dei fotogrammi, il costo vero può essere più alto' : ''}`);
  }
  // il percorso può cominciare alle spalle: ci si gira da fermi, un'inversione fra le auto in sosta non riuscirebbe sempre
  parte([x, z]) { const g = window.__game, c = this.G.car; g.navTo(x, z, 'Prova'); const q = this.punto(12); if (q) c.place(c.x, c.z, Math.atan2(q[0] - c.x, q[1] - c.z)); }
  // ---- guida: verso un punto, col gas a tratti per tenere la velocità
  // torna vero quando è fermo da un po': contro un muro, in coda, fra le auto
  verso(x, z, km) {
    const c = this.G.car, T = this.T; let e = Math.atan2(x - c.x, z - c.z) - c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); const lim = km / (1 + 2.2 * Math.abs(e)), v = Math.abs(c.kmh || 0);
    T.slide = T.tilt = clamp(-e * 1.8, -1, 1); T.slideC = 1; T.gas = v < lim ? (v < lim - 8 ? 1 : 0.6) : 0; T.brake = v > lim + 6 ? clamp((v - lim) / 25, 0.3, 1) : 0;
    this.fermoT = v < 5 ? this.fermoT + this.G.LAV.TEMPO.raw / 1000 : 0; if (this.fermoT > 1.5) { this.fermoT = 0; return true; }
    return false;
  }
  // il punto del percorso a d metri da qui
  punto(d) {
    const N = window.__game.NAV, r = N.R; if (!r) return null; const P = r.P, C = r.C, s = Math.max(0, this.pos() + d); let i = 1; while (i < C.length - 1 && C[i] < s) i++;
    const q = clamp((s - C[i - 1]) / ((C[i] - C[i - 1]) || 1), 0, 1); return [P[i * 2 - 2] + (P[i * 2] - P[i * 2 - 2]) * q, P[i * 2 - 1] + (P[i * 2 + 1] - P[i * 2 - 1]) * q];
  }
  // il navigatore dice dove si è cinque volte al secondo: in mezzo si va avanti con la velocità
  pos() { const N = window.__game.NAV, t = this.tt; if (N.pos !== this.p0) { this.p0 = N.pos; this.tp = t; } return N.pos + Math.min(0.3, t - this.tp) * Math.abs(this.G.car.speed); }
  // lo stesso punto, spostato sulla corsia di destra
  corsia(d) { const p = this.punto(d - 2), q = this.punto(d + 2); if (!q) return null; const x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z) || 1; return [(p[0] + q[0]) / 2 - z / l * 1.5, (p[1] + q[1]) / 2 + x / l * 1.5, Math.atan2(x, z)]; }
  segui(km) {
    const T = this.T, c = this.G.car, q = this.corsia(5 + c.speed * 0.45); if (!q) { T.gas = T.slide = T.tilt = 0; T.brake = Math.abs(c.kmh || 0) > 3 ? 1 : 0; return; }   // arrivati: fermi
    let v = km / 3.6, a = this.punto(0), b = this.punto(6), y = Math.atan2(b[0] - a[0], b[1] - a[1]);   // quanto forte si può andare per fare le curve che vengono
    for (let d = 6; d < 90; d += 6) { a = b; b = this.punto(d + 6); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) break; const w = Math.atan2(b[0] - a[0], b[1] - a[1]), g = Math.abs(Math.atan2(Math.sin(w - y), Math.cos(w - y))); y = w; if (g > 0.03) v = Math.min(v, Math.sqrt(4.5 * 6 / g + 2 * 4.5 * Math.max(0, d - 6))); }
    if (this.verso(q[0], q[1], Math.max(12, v * 3.6))) { const p = this.corsia(16); if (p) { c.place(p[0], p[1], p[2]); this.salti++; } }   // muro o ingorgo: si riparte più avanti, così la strada fatta è sempre quella
  }
  bersagli() { const W = this.G.world, c = this.G.car, L = []; for (const t of W.tiles.values()) for (const S of t.cars || []) for (const q of S.items) if (!q._gone) L.push([Math.hypot(q[0] - c.x, q[1] - c.z), q]); this.L = L.sort((a, b) => a[0] - b[0]).slice(0, 14).map((l) => l[1]); this.dove = 0; }
  urta(dt) {
    const c = this.G.car, L = this.L, q = L[this.dove % (L.length || 1)]; if (!q) return; this.dove0 = (this.dove0 || 0) + dt; const fermo = this.verso(q[0], q[1], 40); if (!fermo && this.dove0 < 5 && Math.hypot(q[0] - c.x, q[1] - c.z) > 2.6) return;
    this.dove++; this.dove0 = 0; const n = L[this.dove % L.length]; if (fermo) { c.place(PARCO.x, PARCO.z, Math.atan2(n[0] - PARCO.x, n[1] - PARCO.z)); this.salti++; }   // incastrati fra le auto: si riprende la rincorsa dalla corsia
  }
  // ---- fine: il resoconto, da copiare. Di qui si esce solo ricaricando: il gioco torna com'era prima della prova
  fine(interrotta) {
    if (this.finita) return; this.finita = true; if (this.st === 'corsa') this.chiudi(); this.G.ST.paused = true; this.velo.remove();
    const G = this.G, R = this.R, testo = [`Prova di consumo in Albisola (${G.V})${interrotta ? ', interrotta' : ''}, ${new Date().toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}`, ...(this.testa || []), ...(this.C ? ['Quanto pesa ogni cosa, a risoluzione 1,3 volte:', ...this.C] : []), ...R.map((r) => r[0]), ...R.map((r) => `\n${r[2]}. ${r[1]}`)].join('\n'); this.fatto(testo);
    const D = el('div', PIENO + 'box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:calc(var(--sT, 0px) + 12px) calc(var(--sR, 0px) + 16px) calc(var(--sB, 0px) + 12px) calc(var(--sL, 0px) + 16px);background:rgba(8,18,38,.9);color:var(--smalto);font-family:var(--testo)'), t = el('textarea', 'flex:1;min-height:0;resize:none;border:0;border-radius:5px;padding:10px;font:12px/1.4 var(--cifre);background:var(--smalto);color:var(--notte);user-select:text;-webkit-user-select:text'), b = el('div', 'display:flex;gap:10px'), c = el('button', TASTO, 'Copia'), x = el('button', TASTO, 'Torna alla partita');
    t.value = testo; t.readOnly = true; c.addEventListener('click', async () => { c.textContent = (await this.copia(testo)) ? 'Copiato' : 'Copia non riuscita'; }); x.addEventListener('click', () => location.reload()); b.append(c, x); D.append(el('b', 'font:600 21px/1 var(--titoli)', interrotta ? 'Prova interrotta' : 'Prova finita'), t, b); for (const e of ['touchstart', 'pointerdown', 'mousedown', 'wheel']) D.addEventListener(e, (k) => k.stopPropagation(), { passive: true }); document.body.append(D);
  }
}
