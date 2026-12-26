// Anelli in volo (gt71): percorsi bassi fra i tetti. Il primo anello è dorato e si vede volando lì attorno; passarci fa già partire il tempo e chiede, finché si
// vola, se si vuole continuare: accettando il resto del percorso resta acceso, se no sparisce. Chi ha la tuta alare vede già dal velivolo, e cadendo ad ali
// chiuse, il primo anello dei percorsi da fare con quella: celeste, vale solo ad ali aperte. Conta il punto in cui si taglia il piano dell'anello fra un
// fotogramma e l'altro. Mancarne uno costa cinque secondi, prenderlo nel mezzo ne toglie mezzo; dopo tre mancati di fila, o quaranta secondi a vuoto, è finita.
// Dati: data/sfide.json, anelli: { id, n nome, cl aereo|elicottero|tuta, dove, r raggio, x, z, len, m [bronzo, argento, oro] secondi, a [[x, y, z, verso, su]…],
// i, f rincorsa e uscita [x, z, y] }, fatti e volati da tools/sfide/anelli.mjs. Contratto dei moduli: js/sfide.js.
import { VEHICLES } from './vehicles.js?v=gt71';
import { startAir } from './volo.js?v=gt71';
import { rilancia } from './lanci.js?v=gt71';
const VEDI = 900, DECIDI = 8, MANCA = 5, CENTRO = 0.5, VUOTO = 40, FUORI = 90;   // metri da cui si vede il primo; secondi per decidere; penalità e sconto; secondi senza anelli; metri oltre cui tagliare il piano non conta
const PREMI = [400, 800, 1500], POI_ = 100, REC = 300, MED = ['', 'BRONZO', 'ARGENTO', 'ORO'], ADATTI = { aereo: 'da fare con un aereo', elicottero: 'da fare con un elicottero', tuta: 'da fare con la tuta alare aperta' };
const ORO = '#ffc21c', ALI = '#62d8ff', ORA = '#ff8a1f', POI = '#ffd98a', FINE = '#46ff9c', ROSSO = '#ff3b30', FORZE = [1, 0.75, 0.45];
const fmtT = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60 + 1e-6), r = Math.max(0, s - m * 60); return m + ':' + (r < 9.95 ? '0' : '') + r.toFixed(1).replace('.', ','); }, euro = (v) => v.toLocaleString('it-IT', { useGrouping: 'always' }) + ' €';

export class Anelli {
  static ramo = 'anelli'; static base = { rec: {}, med: {}, parz: {} }; static pronta = true;   // rec: id → secondi; med: id → medaglia già pagata, 1-3; parz: id → tempi del record a ogni anello
  constructor(H, D, S) {
    this.H = H; this.S = S; this.D = Array.isArray(D) ? D : []; this.L = FORZE.map(() => H.segni.anello({ r: 1, spesso: 0.05, velo: 0.06, alone: 0.17 })); this.eco = H.segni.anello({ r: 1, spesso: 0.05, velo: 0.2 }); this.ecoT = 0; this.ecoR = 1; this.perAli = H.segni.anello({ r: 1, spesso: 0.05, velo: 0.06, alone: 0.17 }); this.pa = null; this.paT = 0;
    this.d = null; this.gara = false; this.i = 0; this.t = 0; this.tab = { t: '', s: '', tardi: false, esci: () => this.S.smetti('Ti sei ritirato') }; this.cT = 0; this.vedo = null; this.px = this.py = this.pz = 0; this.pv = false; this.pulsa = 0; this.subito = ''; this.subT = 0; this.tagli = []; this.segnaI = -2; this.attendi = 0; this.chiede = false; this.vicino = false; this.f = 0; this.alza = 0; this.tk = this.sk = -1; this.chiuse = 0;
  }
  // con che cosa si sta volando, per scegliere i percorsi
  classe(S) { return S.aria === 'volo' ? this.H.NOW().dead ? '' : (VEHICLES[S.veh.idx].heli ? 'elicottero' : 'aereo') : S.aria === 'caduta' && S.ali ? 'tuta' : ''; }
  // il velivolo su cui si è seduti, anche posato: da lì si può riprovare
  bordo(S) { return S.mode === 'car' && this.H.car.S.volo && !this.H.NOW().dead && !this.H.car.sink ? (VEHICLES[S.veh.idx].heli ? 'elicottero' : 'aereo') : ''; }
  // accende i segni da un anello in poi (da: indice del prossimo; −1: niente)
  segna(da) {
    if (da === this.segnaI) return; this.segnaI = da; const A = this.d && this.d.a;
    for (let k = 0; k < this.L.length; k++) { const s = this.L[k], a = da >= 0 && A && A[da + k]; if (!a) { s.via(); continue; } s.g.scale.setScalar(this.d.r); s.metti(a[0], a[1], a[2], a[3], a[4]).tinta(da === 0 && k === 0 ? ORO : da + k === A.length - 1 ? FINE : k ? POI : ORA).forza(da === 0 && k ? 0.3 : FORZE[k]); if (da === 0 && k > 1) s.via(); }
  }
  // l'anello appena passato si allarga e svanisce; rosso se lo si è mancato
  risuona(a, ok) { this.eco.metti(a[0], a[1], a[2], a[3], a[4]).tinta(ok ? '#ffffff' : ROSSO); this.ecoT = 1; this.ecoR = this.d.r; }
  // fra il fotogramma prima e questo si è tagliato il piano dell'anello? Torna la distanza dal centro (−1 no); this.f a che punto del fotogramma
  taglia(a, S) {
    const c = Math.cos(a[4]), fx = Math.sin(a[3]) * c, fy = Math.sin(a[4]), fz = Math.cos(a[3]) * c, y = S.y + this.alza, p0 = (this.px - a[0]) * fx + (this.py - a[1]) * fy + (this.pz - a[2]) * fz, p1 = (S.x - a[0]) * fx + (y - a[1]) * fy + (S.z - a[2]) * fz;
    if (!(p0 < 0 && p1 >= 0)) return -1; const f = this.f = p0 / (p0 - p1); return Math.hypot(this.px + (S.x - this.px) * f - a[0], this.py + (y - this.py) * f - a[1], this.pz + (S.z - this.pz) * f - a[2]);
  }
  update(dt, S) {
    if (this.ecoT > 0) { this.ecoT -= dt * 2.4; const k = Math.max(0, this.ecoT); if (!k) this.eco.via(); else { this.eco.g.scale.setScalar(this.ecoR * (1.35 - 0.35 * k)); this.eco.forza(k * k); } }
    if (this.attendi > 0) { if (S.aria !== 'caduta') this.attendi = 0; else if ((this.attendi -= dt) <= 0 && !S.ali) this.S.tuta.tasto(); }   // si riprova la tuta: le ali si riaprono, com'erano
    const cl = this.classe(S); this.alza = S.aria === 'volo' ? 1 : 0;
    if (this.gara || this.chiede) this.corri(dt, S, cl); else this.cerca(dt, S, cl);
    if ((this.paT -= dt) <= 0) { this.paT = 0.5; this.mostraAli(S, cl); }
    this.pv = !!cl && !S.salto; this.px = S.x; this.py = S.y + this.alza; this.pz = S.z;
  }
  // in giro: il primo anello più vicino fra i percorsi adatti, due volte al secondo; da vicino si guarda se ci si passa dentro
  cerca(dt, S, cl) {
    if (!cl || S.dead || this.S.attiva) { if (this.d) { this.segna(-1); this.d = null; } return; }
    if ((this.cT -= dt) <= 0) {
      this.cT = 0.5; if (this.subT > 0 && (this.subT -= 0.5) <= 0) this.subito = ''; let b = null, bd = VEDI; for (const d of this.D) { if (d.cl !== cl || d.id !== this.subito && !this.S.libera('anelli-' + d.id)) continue; const a = d.a[0], q = Math.hypot(a[0] - S.x, a[2] - S.z, (a[1] - S.y) * 0.5); if (q < bd) { bd = q; b = d; } }
      if (b !== this.d) { this.segnaI = -2; this.d = b; this.segna(b ? 0 : -1); if (b) this.H.help.tip('anelli', 'L\'anello dorato è l\'inizio di un percorso: se ci passi dentro parte il tempo, e decidi volando se farlo.', 8, { ok: () => !!this.d }); } this.vicino = bd < 260;
    }
    if (!this.d) return; this.pulsa += dt * 3.2; this.L[0].forza(0.78 + 0.22 * Math.sin(this.pulsa));
    if (!this.vicino || !this.pv || S.salto) return; const q = this.taglia(this.d.a[0], S); if (q < 0 || q > this.d.r) return; this.passaPrimo(dt, S, q);
  }
  // il primo anello più vicino fra i percorsi della tuta, finché le ali non sono aperte (poi è quello dorato di cerca)
  mostraAli(S, cl) {
    let b = null, bd = VEDI; const tu = this.S.tuta; if (!this.gara && !this.chiede && !this.S.attiva && !S.dead && tu && tu.ha && cl !== 'tuta' && (cl || S.aria === 'caduta')) for (const d of this.D) { if (d.cl !== 'tuta') continue; const a = d.a[0], q = Math.hypot(a[0] - S.x, a[2] - S.z, (a[1] - S.y) * 0.5); if (q < bd) { bd = q; b = d; } }
    if (b === this.pa) return; this.pa = b; const s = this.perAli; if (!b) { s.via(); return; } const a = b.a[0]; s.g.scale.setScalar(b.r); s.metti(a[0], a[1], a[2], a[3], a[4]).tinta(ALI).forza(0.8);
    this.H.help.tip('anelliali', 'L\'anello celeste è l\'inizio di un percorso per la tuta alare: lanciati, apri le ali e passaci dentro.', 8, { ok: () => !!this.pa });
  }
  passaPrimo(dt, S, q) {
    const d = this.d, sub = this.subito === d.id, via = () => { this.t = (1 - this.f) * dt; this.i = 1; this.mancati = this.fila = this.centri = this.serie = 0; this.vuoto = 0; this.tagli.length = 0; this.tagli.push(0); this.risuona(d.a[0], true); this.segna(1); this.H.audio.anello(0, false); };
    if (sub) { this.subito = ''; if (this.S.inizia(this)) { via(); this.gara = true; this.mostra(true); } return; }
    const r = this.R.rec[d.id], ok = this.S.proponi({ id: 'anelli-' + d.id, t: d.n, s: `${d.a.length} anelli · oro ${fmtT(d.m[2])}${r ? ` · record ${fmtT(r)}` : ` · bronzo ${fmtT(d.m[0])}`}`, btn: 'Continua', secs: DECIDI, x: d.a[0][0], z: d.a[0][2], raggio: 250,
      si: () => { this.chiede = false; if (!this.d || !this.S.inizia(this)) return this.spegni(); this.gara = true; this.mostra(true); }, no: () => this.spegni() });
    if (ok) { via(); this.chiede = true; }
  }
  spegni() { this.chiede = this.gara = false; this.segna(-1); this.d = null; this.cT = 0.5; }
  // in corsa (anche mentre la proposta è ancora lì: il tempo è già partito)
  corri(dt, S, cl) {
    const d = this.d, A = d.a, H = this.H; if (this.chiede && !H.ACT().ext) return this.spegni();   // la proposta se n'è andata da sola (una gara, un incidente)
    if (cl !== d.cl) { if (d.cl === 'tuta' && S.aria === 'caduta') { if ((this.chiuse = (this.chiuse || 0) + dt) < 4) { this.t += dt; return this.mostra(); } } return this.chiude(S.aria === 'vela' ? 'Paracadute aperto' : S.aria ? 'Ti sei lanciato' : 'Sei a terra'); } this.chiuse = 0;
    this.t += dt; this.vuoto += dt;
    if (this.pv && !S.salto) for (let k = 0; k < 3 && this.i + k < A.length; k++) {   // anche uno più avanti: chi ne salta uno paga quello e va avanti
      const j = this.i + k, q = this.taglia(A[j], S); if (q < 0) continue; if (q > d.r) { if (k || q > FUORI) continue; this.perso(j); this.i++; this.segna(this.i); if (this.i === A.length || this.fila > 2) return this.arriva(dt); break; }
      for (let z = 0; z < k; z++) this.perso(this.i + z); this.vuoto = 0; this.fila = 0; const cen = q < d.r / 3; if (cen) { this.centri++; this.t -= CENTRO; } this.serie++; this.i = j + 1; this.risuona(A[j], true); H.audio.anello(this.serie, cen);
      const tj = this.t - (1 - this.f) * dt; this.tagli[j] = +tj.toFixed(1); if (this.gara) { const p = this.R.parz[d.id]; if (p && p[j] !== undefined && p[j] !== null) H.ACT().distacco(tj - p[j]); } this.segna(this.i); if (this.i === A.length) return this.arriva(dt); break;
    }
    if (this.vuoto > VUOTO) return this.chiude('Quaranta secondi senza un anello'); this.mostra();
  }
  perso(j) { this.mancati++; this.fila++; this.serie = 0; this.t += MANCA; this.tagli[j] = null; this.risuona(this.d.a[j], false); this.H.audio.mancato(); if (this.gara) this.H.ACT().distacco(MANCA); }
  mostra(subito) {
    if (!this.gara) return; const k = Math.floor(this.t * 10); if (k === this.tk && !subito) return; this.tk = k; const T = this.tab, d = this.d; T.t = fmtT(this.t); T.tardi = this.t > d.m[0];
    if (subito || this.sk !== this.i * 100 + this.mancati) { this.sk = this.i * 100 + this.mancati; T.s = `${d.n} · anello ${Math.min(this.i + 1, d.a.length)}/${d.a.length}${this.mancati ? ` · ${this.mancati === 1 ? '1 mancato' : this.mancati + ' mancati'}` : ''}`; } if (subito) this.H.ACT().tabellone(T);
  }
  // finito, bene o male: medaglia, record, premio
  arriva(dt) {
    if (!this.gara) { this.S.ritira('anelli-' + this.d.id); return this.spegni(); } if (this.fila > 2) return this.chiude('Tre anelli mancati di fila');
    const d = this.d, R = this.R, H = this.H, t = +(this.t - (1 - this.f) * dt).toFixed(2), med = d.m.filter((q) => t <= q).length, gia = R.med[d.id] || 0, pr = R.rec[d.id], rec = !pr || t < pr; let soldi = 0; const s = [];
    for (let i = gia; i < med; i++) soldi += PREMI[i]; if (!soldi) soldi = pr && rec ? REC : POI_; if (med > gia) R.med[d.id] = med; if (rec) { R.rec[d.id] = t; R.parz[d.id] = this.tagli.slice(0, d.a.length); for (let i = 0; i < d.a.length; i++) if (R.parz[d.id][i] === undefined) R.parz[d.id][i] = null; }
    s.push(`Tempo ${fmtT(t)}${this.mancati ? `, ${this.mancati === 1 ? 'un anello mancato' : this.mancati + ' anelli mancati'}` : ', tutti gli anelli'}`); if (this.centri) s.push(`${this.centri === 1 ? 'Uno preso' : this.centri + ' presi'} nel mezzo: −${(this.centri * CENTRO).toFixed(1).replace('.', ',')} s`);
    if (pr) s.push(rec ? `Nuovo record! (prima ${fmtT(pr)})` : `Record ${fmtT(pr)}`); if (med < 3) s.push(`${MED[med + 1][0] + MED[med + 1].slice(1).toLowerCase()} a ${fmtT(d.m[med])}`); s.push(`Premio ${euro(soldi)}`);
    H.money(soldi); H.audio.cash(); this.gara = false; this.S.finisci(this); H.ACT().esito({ ok: true, t: med ? MED[med] : 'ARRIVATO', s, riprova: () => this.riprova(d), secs: 9, raggio: 3000, piedi: d.cl === 'tuta' }); this.spegni(); H.salva();
  }
  chiude(perche) { const S = this.H.state(), d = this.d, g = this.gara; if (!g) { this.S.ritira('anelli-' + d.id); return this.spegni(); } this.gara = false; this.S.finisci(this); this.H.ACT().esito({ ok: false, t: 'INTERROTTO', s: [perche, (n => `${n === 1 ? '1 anello' : n + ' anelli'} su ${d.a.length}`)(Math.max(0, this.i - this.mancati))], riprova: d.cl === 'tuta' || this.bordo(S) === d.cl ? () => this.riprova(d) : undefined, secs: 7, raggio: 3000, piedi: d.cl === 'tuta' }); this.spegni(); }
  smetti(perche) { if (this.gara && perche) this.H.flash(perche); this.spegni(); }
  // da capo: si è già in volo alla rincorsa, verso il primo anello
  riprova(d) {
    const H = this.H, S = H.state(), [x, z, y] = d.i, a = d.a[0], yaw = Math.atan2(a[0] - x, a[2] - z); if (S.dead || !S.can) return;
    if (d.cl === 'tuta') { if (S.mode !== 'foot' && !S.aria) return H.flash('Prima scendi'); if (!rilancia(H, x, y + 12, z, yaw, 45)) return; this.attendi = 0.6; }
    else { if (this.bordo(S) !== d.cl) return H.flash('Per riprovare devi stare su un ' + d.cl); const P = H.car.S.volo; startAir(H.car, x, y - 1, z, yaw, P.heli ? 26 : Math.max(P.vs * 1.7, 44)); H.VOL.cam.reset(); }
    this.subito = d.id; this.subT = 30; this.cT = 0; this.pv = false;
  }
  // ---------- mappa e menu
  conta() { let n = 0; for (const d of this.D) if (this.R.med[d.id]) n++; return n; }
  si(d) { return d.cl !== 'tuta' || !!(this.S.tuta && this.S.tuta.pronta); }
  poi() { return this.D.filter((d) => this.si(d)).map((d) => ({ k: 'anelli', x: d.x, z: d.z, n: d.n, t: 'Anelli in volo', id: d.id })); }
  info(q) {
    const d = this.D.find((e) => e.id === q.id), r = this.R.rec[d.id], m = this.R.med[d.id] || 0;
    return [`Percorso ${ADATTI[d.cl]}: ${d.a.length} anelli, ${(d.len / 1000).toFixed(1).replace('.', ',')} km. ${d.dove}.`, `Il primo anello è dorato, a ${Math.round(d.a[0][1])} m sul mare: passaci dentro già in volo e decidi se continuare.`, `Bronzo ${fmtT(d.m[0])}, argento ${fmtT(d.m[1])}, oro ${fmtT(d.m[2])}.`, r ? `Il tuo record: ${fmtT(r)}${m ? ', ' + MED[m].toLowerCase() : ''}.` : 'Non l\'hai ancora fatto.'];
  }
  blips() { const A = this.d && this.d.a, o = []; if (A) for (let k = this.i; k < Math.min(A.length, this.i + 2); k++) o.push({ x: A[k][0], z: A[k][2], n: k + 1, next: k === this.i, last: k === A.length - 1 }); return o; }
  obiettivo() { return this.gara ? { t: 'Anelli in volo', s: this.d.n, d: `Anello ${Math.min(this.i + 1, this.d.a.length)} di ${this.d.a.length}` } : null; }
  pagina() {
    const L = this.D.filter((d) => this.si(d));
    return { t: 'Anelli in volo', ico: 'anelli', n: L.filter((d) => this.R.med[d.id]).length, tot: L.length, cosa: 'Con medaglia', d: 'Passa in volo nell\'anello dorato: il tempo parte da lì, e decidi volando se continuare.', righe: L.map((d) => { const r = this.R.rec[d.id], m = this.R.med[d.id] || 0; return [`${d.n} (${d.cl === 'tuta' ? 'tuta alare' : d.cl})`, r ? `${fmtT(r)}${m ? ' · ' + MED[m].toLowerCase() : ''}` : '', m > 0]; }) };
  }
}
