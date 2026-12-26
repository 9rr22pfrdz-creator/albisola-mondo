// Lanci di precisione (gt71): in quota ci sono delle sfere luminose; prenderne una con un velivolo accende il bersaglio lì sotto e chiede, per pochi secondi, se
// ci si vuole lanciare. Accettando si è fuori come con F, in caduta libera: da lì fa tutto chi gioca, la maniglia compresa. Punti secondo quanto si arriva vicini
// al centro, più qualcosa se si tocca piano e se la vela si è aperta tardi. Due record per bersaglio, senza e con la tuta alare; il premio è solo per i punti in
// più. Dati: data/sfide.json, lanci: { id, n nome, dove, x, y, z bersaglio, s [x, y, z] sfera, zat 1 se è una zattera }, fatti e provati da tools/sfide/lanci.mjs.
import * as THREE from 'three';
const ROSA = '#ff4fc3', VEDI = 1500, PRENDI = 20, DECIDI = 5, LONTANO = 320;   // metri da cui si vede la sfera; quanto ci si deve passare vicini; secondi per decidere; quanto allontanarsi perché torni
const ANELLI = [[3, 100], [8, 75], [18, 50], [35, 25]], EURO = 5, TUTTI = 2000, BUONO = 100, ZR = 9, ZY = 0.3;   // metri dal centro e punti; euro a punto; premio per tutti i bersagli con almeno tanti punti; zattera: raggio e piano (come in tools/sfide/lanci.mjs)
const cl = (v) => Math.max(0, Math.min(1, v)), euro = (v) => v.toLocaleString('it-IT', { useGrouping: 'always' }) + ' €', metri = (d) => (d < 10 ? d.toFixed(1).replace('.', ',') : String(Math.round(d))) + ' m';
// punti di un atterraggio: { base, dolce, bassa, tot, d }. Accanto a un palazzo, giù in strada, si resta all'ultimo cerchio
export function punti(q, f) {
  const d = Math.hypot(f.x - q.x, f.z - q.z), r = { base: 0, dolce: 0, bassa: 0, tot: 0, d }; if (f.morto || (f.acqua && !q.zat)) return r;
  for (const [m, p] of ANELLI) if (d <= m) { r.base = Math.abs(f.y - q.y) > 3.5 && !f.acqua ? 25 : p; break; } if (!r.base) return r;
  r.dolce = Math.round(25 * cl((5.2 - f.v) / 2.8)); r.bassa = f.quota >= 0 ? Math.round(25 * cl((220 - f.quota) / 140)) : 0; r.tot = r.base + r.dolce + r.bassa; return r;
}
// di nuovo per aria, a cadere, per riprovare senza dover tornare su col velivolo. True se si è in caduta
export function rilancia(H, x, y, z, a, v) {
  const S = H.state(), V = H.VOL, h = H.hero; if (S.mode !== 'foot' || S.dead || !S.can) return false; V.para.via(h); V.via_ = null; h.x = x; h.y = y; h.z = z; h.a = a; const st = V.C.ST; st.fyaw = a; st.lookT = 0;
  V.para.lancia(h, Math.sin(a) * v, 0, Math.cos(a) * v); V.camK = null; V.C.camPos.set(x - Math.sin(a) * 5, y + 2, z - Math.cos(a) * 5); H.audio.whoosh(1); return true;
}
// la zattera: assi su bidoni, bordo a spicchi. Un disegno solo, con lo stesso materiale delle altre cose a colori per vertice
function zattera() {
  const p = [], n = [], c = [], k = new THREE.Color(), metti = (g0, col) => { const g = g0.index ? g0.toNonIndexed() : g0; k.set(col); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b); };
  const LE = ['#b98a55', '#a87a48', '#c4965f']; for (let i = -8; i <= 8; i++) { const x = i * 1.04, l = Math.sqrt(Math.max(0, 8.7 * 8.7 - x * x)) * 2; if (l > 1) metti(new THREE.BoxGeometry(0.98, 0.14, l).translate(x, ZY - 0.07, 0), LE[(i + 9) % 3]); }
  for (const z of [-5, 0, 5]) metti(new THREE.BoxGeometry(Math.sqrt(81 - z * z) * 1.9, 0.2, 0.3).translate(0, ZY - 0.24, z), '#7d5a34');
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) * Math.PI / 6; metti(new THREE.CylinderGeometry(0.42, 0.42, 3.6, 10).rotateZ(Math.PI / 2).rotateY(a).translate(Math.sin(a) * 8.6, ZY - 0.36, Math.cos(a) * 8.6), i % 2 ? '#f4f1e8' : '#e2502c'); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeBoundingSphere(); return g;
}

export class Lanci {
  static ramo = 'lanci'; static base = { rec: {}, ali: {}, tutti: 0 }; static pronta = true;   // record in punti: senza tuta e con la tuta; tutti: 1 se il premio finale è già stato preso
  constructor(H, D, S) {
    this.H = H; this.S = S; this.D = Array.isArray(D) ? D : []; this.sf = [0, 1].map(() => H.segni.sfera({ col: ROSA, r: 9 })); this.vic = [null, null]; this.B = H.segni.bersaglio({ h: 320 });
    this.zat = new THREE.Mesh(zattera(), new THREE.MeshLambertMaterial({ vertexColors: true })); this.zat.visible = false; this.zat.receiveShadow = true; H.scene.add(this.zat); this.zq = null; for (const q of this.D) if (q.zat) this.molo(q);
    this.q = null; this.stato = ''; this.arma = null; this.fuori = 0; this.cT = 0; this.resta = 0; this.st = 0; this.px = this.py = this.pz = 0; this.pv = false; this.tab = { t: '', s: '', tardi: false, esci: null }; this.tk = -1; this.puls = 0;
  }
  // ---------- le zattere: per il resto del gioco sono moli (js/world.js, pierK): ci si sta sopra, le barche ci sbattono, dall'acqua ci si aggrappa
  molo(q) {
    const W = this.H.world, r = [], T = W.TILE; for (let k = 0; k < 12; k++) r.push(q.x + Math.sin(k * Math.PI / 6) * ZR, q.z + Math.cos(k * Math.PI / 6) * ZR); const p = { r, top: ZY, x0: q.x - ZR, x1: q.x + ZR, z0: q.z - ZR, z1: q.z + ZR }, K = W.pierK || (W.pierK = new Map());
    for (let i = Math.floor((p.x0 - W.x0) / T); i <= Math.floor((p.x1 - W.x0) / T); i++) for (let j = Math.floor((p.z0 - W.z0) / T); j <= Math.floor((p.z1 - W.z0) / T); j++) { const k = i + '_' + j; if (!K.has(k)) K.set(k, new Map()); K.get(k).set('zattera ' + q.id, p); }
    if (W.solidiVari) { const m = new THREE.Mesh(this.zat.geometry, this.zat.material); m.position.set(q.x, 0, q.z); m.updateMatrixWorld(true); W.solidiVari().push(m); W.cambi++; }   // e chi vola le urta dove si vedono, bordi compresi (js/contatto.js)
  }
  zattere(S) { let b = null, bd = 1600; for (const q of this.D) if (q.zat) { const d = Math.hypot(q.x - S.x, q.z - S.z); if (d < bd) { bd = d; b = q; } } if (b !== this.zq) { this.zq = b; this.zat.visible = !!b; if (b) this.zat.position.set(b.x, 0, b.z); } }
  // ---------- ogni fotogramma
  update(dt, S) {
    if (this.arma && !S.salto) { const q = this.arma; this.arma = null; if (S.aria === 'caduta' && this.S.inizia(this)) { this.stato = 'giu'; this.fuori = 0; this.bersaglio(q); this.tabella(); } } if ((this.cT -= dt) <= 0) { this.cT = 0.4; this.cerca(S); }
    if (this.vic[0]) { this.puls += dt * 2.6; this.brilla(this.sf[0], this.vic[0], S); if (this.vic[1]) this.brilla(this.sf[1], this.vic[1], S); if (this.pv && !S.salto && S.aria === 'volo' && !this.stato) for (const q of this.vic) if (q && this.presa(q, S)) { this.prendi(q, S); break; } }
    if (this.stato === 'giu') this.scende(dt, S); else if (this.stato === 'chiede') {   // buttarsi con F mentre il bersaglio è acceso è già una risposta; se no la proposta se n'è andata
      const q = this.q, si = S.aria === 'caduta' && !!this.H.ACT().ext; if (S.aria !== 'volo') this.S.ritira('lanci-' + q.id); if (si && this.S.inizia(this)) { this.stato = 'giu'; this.fuori = 0; this.tabella(); } else if (S.aria !== 'volo' || !this.H.ACT().ext) this.spegni();
    }
    if (this.resta > 0 && (this.resta -= dt) <= 0) { this.B.via(); this.q = null; }
    this.pv = S.aria === 'volo'; this.px = S.x; this.py = S.y; this.pz = S.z;
  }
  cerca(S) {
    this.zattere(S); let a = null, b = null, da = VEDI, db = VEDI; if (S.aria === 'volo' && !S.dead && !this.S.attiva && !this.stato) for (const q of this.D) { const d = Math.hypot(q.s[0] - S.x, q.s[2] - S.z); if (d >= db || !this.S.libera('lanci-' + q.id)) continue; if (d < da) { b = a; db = da; a = q; da = d; } else { b = q; db = d; } }
    if (a) this.H.help.tip('lanci', 'La sfera rosa è un lancio di precisione: passaci dentro e, se accetti, ti butti giù verso il bersaglio.', 8, { ok: () => !!this.vic[0] || this.stato === 'chiede' }); this.sfera(0, a); this.sfera(1, b);
    if (this.B.visibile && this.q && this.st < 4) { const w = this.H.world, q = this.q; if (w.tileAt(q.x, q.z) && w.tileAt(q.x + 35, q.z + 35) && w.tileAt(q.x - 35, q.z - 35)) { this.st++; this.B.stendi(); } }   // il terreno è arrivato: i cerchi ci si appoggiano
  }
  sfera(i, q) { if (this.vic[i] === q) return; this.vic[i] = q; if (q) this.sf[i].metti(q.s[0], q.s[1], q.s[2]); else this.sf[i].via(); }
  // da lontano la sfera si allarga un po', se no è un puntino; respira piano
  brilla(s, q, S) { const d = Math.hypot(q.s[0] - S.x, q.s[1] - S.y, q.s[2] - S.z), k = Math.max(1, d / 420) * (1 + 0.07 * Math.sin(this.puls)); s.g.scale.setScalar(k); s.nocciolo.scale.setScalar(1 + 0.25 * Math.sin(this.puls * 1.7)); }
  presa(q, S) {   // il punto più vicino fra il fotogramma prima e questo
    const [x, y, z] = q.s, dx = S.x - this.px, dy = S.y - this.py, dz = S.z - this.pz, l = dx * dx + dy * dy + dz * dz, t = l ? cl(((x - this.px) * dx + (y - this.py) * dy + (z - this.pz) * dz) / l) : 0; return Math.hypot(this.px + dx * t - x, this.py + dy * t - y, this.pz + dz * t - z) < PRENDI;
  }
  prendi(q) {
    const r = this.R.rec[q.id], a = this.R.ali[q.id];
    const ok = this.S.proponi({ id: 'lanci-' + q.id, t: q.n, s: `Bersaglio ${Math.round(q.s[1] - q.y)} m più giù${r || a ? ` · record ${r || a}${a && r ? `, con la tuta ${a}` : a ? ' con la tuta' : ''}` : ''}`, btn: 'Lanciati', secs: DECIDI, x: q.s[0], z: q.s[2], raggio: LONTANO, si: () => this.giu(q), no: () => this.spegni() });
    if (!ok) return; this.stato = 'chiede'; this.bersaglio(q); this.cT = 0; this.H.audio.sfera();
  }
  bersaglio(q) { this.q = q; this.resta = 0; this.st = 0; this.B.metti(q.x, q.y, q.z); }
  spegni() { this.stato = ''; this.B.via(); this.q = null; }
  giu(q) {
    const H = this.H; if (!this.S.inizia(this)) return this.spegni(); this.stato = 'giu'; this.q = q; this.fuori = 0;
    if (!H.lancia()) { this.S.finisci(this); this.spegni(); H.flash('Da qui non ci si può lanciare'); return; } this.tabella();
  }
  tabella() { this.tk = -1; const S = this.H.state(); this.scende(0, S); this.H.ACT().tabellone(this.tab); }
  scende(dt, S) {   // quanto manca al centro, in piano: la quota la dice già l'altimetro
    if (dt && S.aria !== 'caduta' && S.aria !== 'vela') { if ((this.fuori += dt) > 0.5) this.smetti(); return; } this.fuori = 0;
    const d0 = Math.hypot(S.x - this.q.x, S.z - this.q.z); this.B.colonna(cl((d0 - 5) / 35)); if (dt) this.guarda(dt, S, d0);
    const d = Math.round(d0), b = d < 100 ? d : Math.round(d / 5) * 5; if (b === this.tk) return; this.tk = b; this.tab.t = b + ' m'; this.tab.s = `dal centro · ${this.q.n}`;
  }
  // appena fuori si guarda verso il bersaglio, che sta quasi sotto; poi lo sguardo è di chi gioca
  guarda(dt, S, d) { const P = this.H.VOL.para, ST = this.H.VOL.C.ST; if (P.t > 3 || P.fase || ST.lookT > 0 || ST.look || ST.fcam === 3) return; ST.fpitch += (Math.max(0.62, Math.min(1.12, Math.atan2(S.y - this.q.y, d) - 0.12)) - ST.fpitch) * Math.min(1, dt * 5); }
  // arrivato giù: main la chiama una volta, anche quando è finita male
  atterrato(f) {
    if (this.stato !== 'giu') return; document.querySelector('#flash').classList.remove('show'); const q = this.q, H = this.H, R = this.R, p = punti(q, f), ali = !!f.ali, T = ali ? R.ali : R.rec, pr = T[q.id] || 0, soldi = Math.max(0, p.tot - pr) * EURO, s = []; this.stato = ''; this.S.finisci(this);
    if (f.morto) s.push(f.vela ? 'Troppo forte' : 'Il paracadute non era aperto'); else if (f.acqua && !q.zat) s.push('In acqua non vale'); else if (!p.base) s.push(`Fuori dal bersaglio: ${metri(p.d)} dal centro`);
    else { s.push(`A ${metri(p.d)} dal centro: ${p.base}`); s.push(`Tocco ${p.dolce > 20 ? 'morbido' : p.dolce > 8 ? 'discreto' : 'pesante'}: ${p.dolce} · vela a ${Math.round(f.quota)} m: ${p.bassa}`); }
    if (p.tot > pr) { T[q.id] = p.tot; s.push(pr ? `Nuovo record${ali ? ' con la tuta' : ''}! (prima ${pr})` : ali ? 'Primo punteggio con la tuta' : 'Primo punteggio qui'); } else if (pr) s.push(`Record${ali ? ' con la tuta' : ''} ${pr}`);
    let extra = 0; if (!R.tutti && this.D.length && this.D.every((e) => Math.max(R.rec[e.id] || 0, R.ali[e.id] || 0) >= BUONO)) { R.tutti = 1; extra = TUTTI; } if (soldi || extra) s.push('Premio ' + [soldi && euro(soldi), extra && euro(extra) + ' per tutti i bersagli'].filter(Boolean).join(' e '));
    if (soldi + extra) { H.money(soldi + extra); H.audio.cash(); H.salva(); } this.resta = 14;
    H.ACT().esito({ ok: p.tot > 0, t: p.tot ? `${p.tot} PUNTI` : 'NIENTE PUNTI', s, secs: 12, raggio: 400, piedi: true, riprova: f.morto ? undefined : () => this.riprova(q) });
  }
  smetti(perche) { const g = this.stato === 'giu'; this.stato = ''; if (g) this.S.finisci(this); if (g && perche) this.H.flash(perche); this.resta = 0; this.B.via(); this.q = null; }
  riprova(q) {
    const H = this.H, a = Math.atan2(q.x - q.s[0], q.z - q.s[2]); if (this.S.attiva || !rilancia(H, q.s[0], q.s[1], q.s[2], a, 22)) return; this.arma = q;   // js/sfide.js vede il salto e ferma tutto: la sfida riparte al fotogramma dopo (update)
  }
  // ---------- mappa e menu
  meglio(q) { return Math.max(this.R.rec[q.id] || 0, this.R.ali[q.id] || 0); }
  poi() { return this.D.map((q) => ({ k: 'lanci', x: q.s[0], z: q.s[2], n: q.n, t: 'Lancio di precisione', id: q.id })); }
  info(p) {
    const q = this.D.find((e) => e.id === p.id), r = this.R.rec[q.id], a = this.R.ali[q.id], L = [`${q.dove}. La sfera è a ${Math.round(q.s[1])} m: raggiungila in volo, passaci dentro e accetta il lancio.`, `Il bersaglio è ${q.zat ? 'una zattera in mare' : 'a terra'}, ${Math.round(q.s[1] - q.y)} m più giù. Fino a 100 punti per il centro, 25 per il tocco, 25 se apri basso.`];
    L.push(r || a ? `Il tuo record: ${r ? r + ' punti' : ''}${r && a ? ', ' : ''}${a ? a + ' con la tuta' : ''}.` : 'Non l\'hai ancora fatto.'); return L;
  }
  blips() { return this.stato === 'giu' && this.q ? [{ x: this.q.x, z: this.q.z, n: 1, next: true, last: true }] : []; }
  obiettivo() { return this.stato === 'giu' && this.q ? { t: 'Lancio di precisione', s: this.q.n, d: 'Atterra più vicino che puoi al centro' } : null; }
  pagina() {
    return { t: 'Lanci di precisione', ico: 'bersaglio', n: this.D.filter((q) => this.meglio(q) >= BUONO).length, tot: this.D.length, cosa: `Da ${BUONO} punti`, d: 'Le sfere rosa in quota: passaci dentro in volo, accetta e centra il bersaglio.',
      righe: this.D.map((q) => { const r = this.R.rec[q.id], a = this.R.ali[q.id]; return [q.n, [r ? r + ' punti' : '', a ? a + ' con la tuta' : ''].filter(Boolean).join(' · '), this.meglio(q) >= BUONO]; }) };
  }
}
