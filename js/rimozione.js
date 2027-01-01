// Veicoli abbandonati (gt101): chi lascia l'auto in mezzo alla strada la ritrova al deposito.
// Ogni veicolo lasciato dal giocatore ha un orologio: cinque minuti in carreggiata, dieci altrove, mai in un parcheggio o sul posto di casa. Tornarci
// accanto a piedi o risalirci lo azzera. Allo scadere:
// - il giocatore è in zona: arriva un carro attrezzi vero, si mette davanti, fa scendere il pianale, lo tira su col verricello e parte per la Pace
//   (js/deposito.js). Chi lo segue lo vede arrivare, entrare nel piazzale e scaricare; a chi non lo segue basta saperlo in deposito;
// - il giocatore è lontano da almeno un minuto di fila: il veicolo passa in deposito da sé. Se torna prima, il carro arriva davvero.
// Perché nessuno ne faccia arrivare mille: un carro per volta, una pausa fra l'uno e l'altro, prima i più vecchi; quelli in più oltre tre in attesa
// passano in deposito appena nessuno guarda. Il deposito tiene otto veicoli: il nono manda via il più vecchio. Un relitto bruciato va via e basta.
// Il carro lo manda il traffico (Traffic.dispatch); da fermo lo muove questo modulo, che prende in prestito dai soccorsi (js/rescue.js) posti e passi.
import * as THREE from 'three';
import { VEHICLES } from './vehicles.js?v=gt100';
import { Rescue } from './rescue.js?v=gt100';
import { DEP, qua } from './deposito.js?v=gt100';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const TEMPI = { strada: 300, altrove: 600, via: 60, pausa: 75 };   // secondi: le due attese, quanto si deve stare lontani, fra un carro e l'altro
const VICINO = 250, CODA = 3, TIRO = 0.8, RISCATTO = 100;                  // metri, veicoli in attesa, m/s del verricello, euro per riprenderlo
const PZ = -3.4, PY = 1.0, CORSA = 3.39, INCL = 0.283, CODAP = -3.56, LUNGO = 5.02, ALTO = 0.075;   // pianale: cerniera (z, y), quanto scorre, quanto si inclina (rad), dove finisce, quanto è lungo, il piano sopra la cerniera
const PIEDE = PZ - (PZ - CODAP + CORSA) * Math.cos(INCL);                  // dove tocca terra, steso (z del carro): circa -6.8
const PASSO = 4.3, RAGGIO = 6.5;                                           // del carro: fra gli assi, curva più stretta
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), SU = new THREE.Vector3(0, 1, 0);

// gli assi di un veicolo (z avanti e dietro) e mezza lunghezza
function assi(k) { const V = VEHICLES[k], P = V.P || {}, h = V.L / 2; return { a: h - (P.fa ?? V.L * 0.2), b: -h + (P.ra ?? V.L * 0.2), h }; }
// pianale a metà corsa e: fino a metà scorre, poi si inclina
const giu = (e) => INCL * sm((e - 0.5) / 0.5), fuori = (e) => CORSA * sm(e / 0.62);
function stendi(G, e) { const f = giu(e), y = -PY, z = -PZ - fuori(e); G.rotation.x = -f; G.position.set(0, PY + y * Math.cos(f) + z * Math.sin(f), PZ - y * Math.sin(f) + z * Math.cos(f)); }

export class Rimozione {
  // O: { scene, world, crowd, traffic, LEFT, prepara, G, lascia(o, tieni), butta(o), posa(o), scheda(M), mio(o), cedi(), crea(e, x, y, z, yaw), rilascia(M, x, y, z, yaw, o), paga(n) }
  constructor(O, VEHI) {
    Object.assign(this, O); this.k = VEHI; this.V = VEHICLES[VEHI]; this.m = null; this.pausa = 0; this.events = []; this.tick = 0; this.vivi = new Map(); this.rientri = [];   // vivi: scheda del deposito -> veicolo in scena
    this.st = { viaggi: 0, caricati: 0, scaricati: 0, senza: 0, persi: 0, why: {} };
    this.cavo = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 5), new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.6, metalness: 0.4 })); this.cavo.visible = false; this.cavo.frustumCulled = false; this.scene.add(this.cavo);
    if (!Array.isArray(this.G.dep)) this.G.dep = []; this.G.dep = this.G.dep.filter((e) => e && typeof e.k === 'string').slice(-8);
  }
  // ---- che cosa si guarda
  conta(o) { const V = VEHICLES[o.M.veh]; return (o.mine || o.wreck) && !o.casa && !o.home && !o.posto && !o.dep && !V.boat && !V.plane && !V.air; }
  // 'strada' se invade la carreggiata di più di 35 cm, 'parcheggio' se sta dove si parcheggia, altrimenti 'altrove'
  dove(o) {
    const D = this.traffic.net && this.traffic.net.nearestLane(o.x, o.z, o.y, 30);
    if (D) { const A = D.A, q = this.traffic.net.pos(A, D.sb, 0, {}), c = Math.abs(Math.sin(o.yaw) * q.tx + Math.cos(o.yaw) * q.tz), m = (o.W * c + o.L * Math.sqrt(Math.max(0, 1 - c * c))) / 2; if (Math.abs(D.lat) - m < A.hw - 0.35) return 'strada'; }
    let n = 0; for (const t of this.world.tiles.values()) if (t.cars && o.x > t.ox - 9 && o.z > t.oz - 9 && o.x < t.ox + 209 && o.z < t.oz + 209) for (const S of t.cars) for (const c of S.items) if (Math.abs(c[0] - o.x) < 8 && Math.abs(c[1] - o.z) < 8 && Math.abs(c._y - o.y) < 2) n++;   // anche i posti rimasti vuoti
    return n ? 'parcheggio' : 'altrove';
  }
  grosso(o) { return o.L > 6.2 || o.W > 2.25 || o.m > 3600; }   // sul pianale non ci sta: passa in deposito quando nessuno guarda
  vede(C, x, z) { return Rescue.prototype.see.call(this, C, x, z); }

  // ---- ogni fotogramma. C: { x, z, cam: { x, z, dx, dz }, foot, traffic }
  update(dt, C) {
    this.events.length = 0; if (this.pausa > 0) this.pausa -= dt;
    if ((this.tick += dt) >= 1) { this.guarda(this.tick, C); this.deposito(C); this.tick = 0; }
    if (this.m) { this.m.t += dt; this.m.pt += dt; this.passo(this.m, C, dt); }
    for (let i = this.rientri.length - 1; i >= 0; i--) { const r = this.rientri[i]; r.e = Math.max(0, r.e - dt / 5); stendi(r.g, r.e); if (!r.e || !r.g.parent) this.rientri.splice(i, 1); }   // pianali lasciati fuori a metà lavoro
  }
  // l'ultimo veicolo da cui si è scesi non è fra quelli lasciati: lo si guarda con una scheda a parte, e diventa uno di loro solo quando lo si porta via
  guarda(dt, C) {
    const coda = [], V = this.LEFT.slice(), io = this.mio(this.io); this.io = io; if (io) V.push(io);
    for (const o of V) {
      if (!this.conta(o)) continue; const d = Math.hypot(o.x - C.x, o.z - C.z); if (this.m && this.m.o === o) { o.ab = o.ab || 1; continue; }
      if (C.foot && d < 6 && !o.via) { o.ab = 0; o.lon = 0; continue; }   // ci sta accanto: è ancora roba sua
      o.ab = (o.ab || 0) + dt; o.lon = d > VICINO ? (o.lon || 0) + dt : 0;
      if (!o.dv || Math.hypot(o.x - o.dv[0], o.z - o.dv[1]) > 1 || (o.dv[3] -= dt) < 0) { if (d > 400 && o.dv) o.dv[3] = 20; else o.dv = [o.x, o.z, this.dove(o), 20]; }
      if (!o.via && (o.dv[2] === 'parcheggio' || o.ab < TEMPI[o.dv[2]])) continue;
      if (o.lon >= TEMPI.via) { this.sparisce(o); continue; }
      if (d <= VICINO && (o.vx || 0) ** 2 + (o.vz || 0) ** 2 < 0.05) coda.push(o);
    }
    coda.sort((a, b) => b.ab - a.ab);
    for (let i = coda.length - 1; i >= 0; i--) { const o = coda[i], d = Math.hypot(o.x - C.x, o.z - C.z); if ((i >= CODA || this.grosso(o) || o.irr > 2 || C.traffic === false) && d > 60 && !this.vede(C, o.x, o.z)) { this.sparisce(o); coda.splice(i, 1); } }
    if (this.m || this.pausa > 0 || C.traffic === false || !this.traffic.net) return;
    for (const o of coda) if (!this.grosso(o) && !(o.irr > 2) && !(o.rit > 0 && (o.rit -= dt) > 0)) { if (this.chiama(o)) break; o.irr = (o.irr || 0) + 1; o.rit = 6; }
  }
  // passa in deposito senza carro (nessuno guarda)
  vero(o) { if (o !== this.io) return o; const n = this.cedi(); n.ab = o.ab; n.irr = o.irr; n.dv = o.dv; this.io = null; return n; }
  sparisce(o) { o = this.vero(o); this.st.senza++; if (!o.wreck) this.segna(this.scheda(o.M)); this.butta(o); }
  segna(e) {
    const L = this.G.dep; for (let i = L.length - 1; i >= 0; i--) if ((e.reg && L[i].reg === e.reg) || (VEHICLES.find((v) => v.k === e.k) || {}).hero && L[i].k === e.k) this.togli(L[i]);
    while (L.length >= DEP.posti.length) this.togli(L[0]); const presi = new Set(L.map((q) => q.p)); if (e.p === undefined || presi.has(e.p)) for (e.p = 0; presi.has(e.p);) e.p++; L.push(e); return e;
  }
  togli(e) { const i = this.G.dep.indexOf(e), o = this.vivi.get(e); if (i >= 0) this.G.dep.splice(i, 1); this.vivi.delete(e); if (o && this.LEFT.includes(o)) { o.dep = null; this.butta(o); } }
  // un veicolo tuo richiamato dal garage: non è più sul carro né in deposito (di: funzione (chiave, registrazione) → è lui)
  libera(di) { for (const e of this.G.dep.slice()) if (di(e.k, e.reg)) { const o = this.vivi.get(e); if (o) o.dep = null; this.vivi.delete(e); this.G.dep.splice(this.G.dep.indexOf(e), 1); } const m = this.m; if (m && m.M && di(VEHICLES[m.M.veh].k, m.M.reg || 0)) { const M = m.M; this.scene.attach(M.group); m.M = null; this.fine(m, 'ripreso'); this.butta({ M, coll: [] }); } }

  // ---- i veicoli in deposito sono veri solo da vicino; chi ne riprende uno paga
  deposito(C) {
    const d = Math.hypot(C.x - DEP.x, C.z - DEP.z), L = this.G.dep;
    for (const e of L.slice()) {
      const o = this.vivi.get(e);
      if (o && !this.LEFT.includes(o)) { this.vivi.delete(e); L.splice(L.indexOf(e), 1); o.dep = null; this.paga(RISCATTO, o); continue; }
      if (o) { const [x, z] = qua(0, DEP.posti[e.p]); if (o.wreck) { o.dep = null; this.vivi.delete(e); L.splice(L.indexOf(e), 1); } else if (d > DEP.R + 40) { Object.assign(e, this.scheda(o.M)); o.dep = null; this.butta(o); this.vivi.delete(e); } else if (Math.hypot(o.x - x, o.z - z) > 25) { o.dep = null; o.ab = 0; this.vivi.delete(e); L.splice(L.indexOf(e), 1); } continue; }   // distrutto, lontano, spinto fuori
      if (d < DEP.R && this.world.tiles.get(this.riq())) { const [x, z] = qua(0, DEP.posti[e.p]), n = this.crea(e, x, this.world.surfaceAt(x, z, this.world.groundAt(x, z) + 1), z, e.g ? DEP.yaw + Math.PI : DEP.yaw); if (n) { n.dep = e; this.vivi.set(e, n); } else L.splice(L.indexOf(e), 1); return; }   // uno per volta
    }
  }
  riq() { const W = this.world; return Math.floor((DEP.x - W.x0) / W.TILE) + '_' + Math.floor((DEP.z - W.z0) / W.TILE); }

  // ---- la chiamata: dove ci si mette (davanti al veicolo, con lo spazio per il pianale) e da che corsia
  chiama(o) {
    const net = this.traffic.net, D = net.nearestLane(o.x, o.z, o.y, 22); if (!D) return false;
    for (const A of [D.A, D.A.rev]) {
      if (!A) continue; const s = A === D.A ? D.sb : A.L - D.sb, M = this.meta(A, s, o); if (!M) continue;
      const c = this.traffic.dispatch(this.k, { A: M.A, s: M.s, noPull: true }); if (!c) continue;
      o = this.vero(o); c.call = false; c.zitta = true; c.beacon = true; c.vf = 0.92; c.cf = 0.9; c.ind = 0.3;
      this.m = { st: 'viaggio', t: 0, pt: 0, c, o, M: null, D: M, e: 0, p: null, fermo: 0, x: o.x, z: o.z, A0: D.A, s0: D.sb }; this.st.viaggi++; this.prepara(this.k, true); this.events.push({ t: 'chiama', x: o.x, z: o.z }); return true;
    }
    return false;
  }
  // il punto d'arrivo: { A, s, x, z, yaw }. Se il tratto finisce prima si va in quello dopo, il più dritto
  meta(A, s, o) {
    const net = this.traffic.net, q = net.pos(A, clamp(s, 0, A.L), A.lane, {}), a = assi(o.M.veh), c = Math.abs(Math.sin(o.yaw) * q.tx + Math.cos(o.yaw) * q.tz), est = a.h * c + o.W / 2 * Math.sqrt(Math.max(0, 1 - c * c));
    let t = s + est - PIEDE + 0.7, B = A;
    for (let n = 0; n < 4; n++) {
      if (t < B.c0 + 2) t = B.c0 + 2; if (t < B.L - B.c1 - 2) break;
      const e = net.pos(B, B.L - 0.1, 0, {}); let best = null, bd = 0.5; for (const X of net.nodes[B.b].out) { if (X === B.rev) continue; const f = net.pos(X, Math.min(3, X.L / 2), 0, {}), k = e.tx * f.tx + e.tz * f.tz; if (k > bd) { bd = k; best = X; } }
      if (!best) return null; t -= B.L; B = best;
    }
    const p = net.pos(B, t, B.lane, {}), y = this.world.surfaceAt(p.x, p.z, p.y + 0.6), fx = p.x + p.tx * (PIEDE + 0.2), fz = p.z + p.tz * (PIEDE + 0.2), L = Math.hypot(fx - o.x, fz - o.z); if (L > 24 || Math.abs(y - o.y) > 3) return null;
    for (let i = 0; i <= 6; i++) { const u = i / 6, x = o.x + (fx - o.x) * u, z = o.z + (fz - o.z) * u; if (this.traffic.solid(x, z, o.y + (y - o.y) * u, 0.9, this.world.nearColliders(x, z, 1.4, []).filter((w) => !w.veh))) return null; }   // il verricello tira dritto: niente muri in mezzo
    return { A: B, s: t, x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz) };
  }

  // ---- una missione, a tappe
  vai(m, st) { m.st = st; m.pt = 0; }
  passo(m, C, dt) {
    const c = m.c, vivo = Rescue.prototype.live.call(this, c), d = Math.hypot(c.x - C.x, c.z - C.z), T = this.traffic;
    if (!vivo) { this.perso(m); return; }
    if (!m.M && m.st !== 'rientra' && m.st !== 'esce' && !this.LEFT.includes(m.o)) { this.fine(m, 'ripreso'); return; }   // il giocatore se l'è ripreso (o è sparito)
    if (!m.M && m.o && (Math.hypot(m.o.x - m.x, m.o.z - m.z) > 2.5 || m.o.rib && !m.o.rib.rovesciata)) { this.fine(m, 'spostato'); return; }
    if (d > 280 || (m.st === 'va' && d > 150 && !this.vede(C, c.x, c.z))) { this.lontano(m); return; }
    if (c.own && c.own.ponte) { stendi(c.own.ponte, m.e); if (m.su && m.M && m.M.group.parent !== c.own.ponte) { c.own.ponte.add(m.M.group); m.M.group.position.copy(m.su.p); m.M.group.quaternion.copy(m.su.q); } }   // il modello intero è arrivato adesso: il carico passa sul pianale nuovo
    this.cavo.visible = false; const o = m.o;
    if (m.p && (m.p.gone || m.p.dead || m.p.rag)) { if (m.p.keep) m.p.keep = false; m.p = null; m.solo = true; }   // colpito: il carro finisce da solo

    switch (m.st) {
      case 'viaggio':
        if ((m.tp = (m.tp || 0) - dt) <= 0) { m.tp = 1; this.prepara(this.k, false); }
        if (!m.stl || Math.hypot(c.x - m.stl[0], c.z - m.stl[1]) > 1.5) { m.stl = [c.x, c.z]; m.fermo = 0; } else m.fermo += dt;
        if (c.lost || (c.free && c.stall) || m.t > 300 || m.fermo > 90) { this.fine(m, 'bloccato'); return; }
        // finché ha altre auto davanti resta in coda come tutti
        if (c.park || (m.fermo > 4 && Math.hypot(c.x - m.x, c.z - m.z) < 24 && !this.coda(c))) { c.park = true; c.call = false; c.beacon = true; c.v = 0; T.promote(c, true); this.accosta(m); }
        else if (m.fermo > 12 && (m.hopT = (m.hopT || 0) - dt) <= 0 && !this.vede(C, c.x, c.z)) { m.hopT = 2; if (T.hop(c, 14)) m.fermo = 0; }
        break;
      case 'manovra':   // gli ultimi metri, o il giro attorno al veicolo se è arrivato da dietro
        if (!m.via || this.segui(m, C, dt, 3.2)) this.vai(m, 'scende'); else if (m.fermo > 45) this.fine(m, 'bloccato');
        break;
      case 'sposta':   // non ci si passa: l'operaio mette i carrellini sotto le ruote e gira il veicolo contro il bordo, dritto
        if (m.pt > 0.6 && !m.p) { const [x, z] = this.at(c, -(this.V.W / 2 + 0.55), 2.55); m.p = this.operaio(x, z, c.yaw - 1.3, C); if (!m.p) { this.fine(m, 'stretto'); return; } }
        if (!m.p) break;
        if (m.sp.f === 0) { const q = m.sp, l = o.W / 2 + 0.5, k = this.loc(c, o.x, o.z)[0] > 0 ? -1 : 1; if (!q.v) { q.v = 1; q.k = k; Rescue.prototype.job.call(this, m.p, o.x + Math.cos(o.yaw) * l * k, o.z - Math.sin(o.yaw) * l * k, 1.5, o.yaw, 0.5); } if (this.vicino(m.p, 0.8) || m.pt > 12) { q.f = 1; q.t = 0; } }
        else if (m.sp.f === 1) {
          const q = m.sp; q.t += dt; const u = sm(q.t / q.T), a = q.a0 + q.da * u; o.x = q.x0 + (q.x1 - q.x0) * u; o.z = q.z0 + (q.z1 - q.z0) * u; o.yaw = ang(a); m.x = o.x; m.z = o.z; this.posa(o);
          const l = o.W / 2 + 0.5; Rescue.prototype.job.call(this, m.p, o.x + Math.cos(o.yaw) * l * q.k, o.z - Math.sin(o.yaw) * l * q.k, 1.2, o.yaw, 0.3);
          if (q.t > q.T) { q.f = 2; m.p.meta = null; m.pt = 0; const M = this.meta(m.D.A, this.s(m.D.A, o), o); if (M) m.D = M; }
        } else { this.manda(m, -(this.V.W / 2 + 0.55), 2.55, 1.6, c.yaw + Math.PI / 2); if (this.vicino(m.p, 0.6) || m.pt > 12) { this.sale(m); this.accosta(m); } }
        break;
      case 'scende':
        if (m.pt < 0.6) break;
        if (!m.p && !m.solo) { const [x, z] = this.at(c, -(this.V.W / 2 + 0.55), 2.55); m.p = this.operaio(x, z, c.yaw - 1.3, C); if (!m.p) m.solo = true; }
        this.manda(m, -(this.V.W / 2 + 0.7), -3.2, 1.5, c.yaw + Math.PI / 2); this.vai(m, 'apre'); break;
      case 'apre':
        m.e = clamp(m.e + dt / 6, 0, 1); if (!m.suono) { m.suono = 1; this.events.push({ t: 'pianale', x: c.x, z: c.z }); }
        if (m.e >= 1 && (m.solo || this.vicino(m.p) || m.pt > 11)) { const A = assi(o.M.veh), za = this.loc(c, o.x + Math.sin(o.yaw) * A.a, o.z + Math.cos(o.yaw) * A.a)[1], zb = this.loc(c, o.x + Math.sin(o.yaw) * A.b, o.z + Math.cos(o.yaw) * A.b)[1]; m.k = za >= zb ? 1 : -1; const H = this.gancio(m), [lx, lz] = this.loc(c, H[0], H[2]); this.manda(m, lx - 0.9, lz + 0.5, 1.5, c.yaw + Math.PI); this.vai(m, 'aggancia'); }
        break;
      case 'aggancia':
        if (m.p && this.vicino(m.p, 0.7)) { m.p.kneel = 1; m.ag = (m.ag || 0) + dt; }
        this.tira_cavo(m, clamp(m.pt / 1.5, 0, 1));
        if (m.solo ? m.pt > 2 : (m.ag || 0) > 1.6 || m.pt > 9) { if (m.p) { m.p.kneel = 0; this.manda(m, -(this.V.W / 2 + 1.1), -5.2, 1.4, c.yaw + Math.PI / 2); } this.prendi(m); this.vai(m, 'tira'); this.events.push({ t: 'verricello', x: c.x, z: c.z }); }
        break;
      case 'tira':
        if (this.tira(m, dt)) { this.carica(m); this.vai(m, 'chiude'); this.events.push({ t: 'porta', x: c.x, z: c.z, v: 1.2 }); } else { this.tira_cavo(m, 1); if (m.pt > 45) { this.fine(m, 'bloccato'); return; } }
        break;
      case 'chiude':
        m.e = clamp(m.e - dt / 5.5, 0, 1); if (m.pt > 2) this.manda(m, -(this.V.W / 2 + 0.55), 2.55, 1.5, c.yaw + Math.PI / 2);
        if (m.e <= 0 && (!m.p || this.vicino(m.p, 0.6) || m.pt > 14)) { this.sale(m); this.st.caricati++; if (this.parte(m)) this.vai(m, 'va'); else this.lontano(m); }
        break;
      case 'va':   // per strada, coi lampeggianti, fino alla Pace
        if (!m.stl || Math.hypot(c.x - m.stl[0], c.z - m.stl[1]) > 1.5) { m.stl = [c.x, c.z]; m.fermo = 0; } else m.fermo += dt;
        if (c.park) { const i = this.posto(m, C); if (i < 0) { this.lontano(m); return; } m.i = i; c.v = 0; m.via = this.entra(DEP.posti[i], assi(m.M.veh).h); m.iv = 0; this.vai(m, 'entra'); }
        else if ((c.lost || m.fermo > 15) && (m.hopT = (m.hopT || 0) - dt) <= 0 && !this.vede(C, c.x, c.z)) { m.hopT = 2; if (T.hop(c, 14)) m.fermo = 0; else if (m.fermo > 90 || c.lost) this.lontano(m); }
        break;
      case 'entra': if (this.segui(m, C, dt, 3)) { this.vai(m, 'posa'); m.zc = null; this.events.push({ t: 'pianale', x: c.x, z: c.z }); } else if (m.fermo > 60 && !this.vede(C, c.x, c.z)) this.lontano(m); break;
      case 'posa':   // stende il pianale e lo lascia scendere nel posto
        m.e = clamp(m.e + dt / 6, 0, 1); if (m.e < 1) break;
        if (m.zc === null) { this.scene.attach(m.M.group); m.su = null; const g = m.M.group; m.zc = this.loc(c, g.position.x, g.position.z)[1]; }
        m.zc -= TIRO * dt; { const A = assi(m.M.veh), H = this.at(c, 0, m.zc + m.k * A.a), R = this.at(c, 0, m.zc + m.k * A.b); m.H = H; m.R = R; this.mettilo(m, m.k > 0 ? H : R, m.k > 0 ? R : H, 1); rotolaM(m.M, -TIRO * dt * m.k); this.urti(m);
          if (m.zc < PIEDE - 0.3 - A.h) { const g = m.M.group, M = m.M, e = this.segna({ ...this.scheda(M), p: m.i, g: m.k < 0 ? 1 : 0 }); this.urti(m, true); m.M = null; const n = this.rilascia(M, g.position.x, g.position.y, g.position.z, _e.setFromQuaternion(g.quaternion).y); n.dep = e; this.vivi.set(e, n); this.st.scaricati++; this.vai(m, 'rientra'); } }
        break;
      case 'rientra': m.e = clamp(m.e - dt / 5.5, 0, 1); if (!m.e) { m.via = this.escePer(c); m.iv = 0; this.vai(m, 'esce'); } break;
      case 'esce': if (this.segui(m, C, dt, 3)) { const D = T.net.nearestLane(c.x, c.z, c.y, 30), A = this.corsiaDi(D, c.yaw); if (A) T.rimetti(c, A, A === D.A ? D.sb : A.L - D.sb); this.fine(m, ''); } break;
    }
  }
  at(c, x, z) { return Rescue.prototype.at.call(this, c, x, z); }
  loc(c, x, z) { return Rescue.prototype.loc.call(this, c, x, z); }
  corsiaDi(D, yaw) { if (!D) return null; const q = this.traffic.net.pos(D.A, D.sb, 0, {}); return Math.sin(yaw) * q.tx + Math.cos(yaw) * q.tz >= 0 ? D.A : D.A.rev || D.A; }

  // ---- l'operaio
  operaio(x, z, a, C) { const p = this.crowd.addForced(x, z, 'worker', 'm', C); if (!p) return null; p.keep = true; p.tough = false; p.cash = 0; p.a = p.ta = a; p.mode = 'job'; p.lead = null; p.job = { x, z, v: 1.4, r: 0.3 }; this.events.push({ t: 'porta', x, z, v: 0.9 }); return p; }
  manda(m, lx, lz, v, a) { const p = m.p; if (!p || p.meta === m.st + lx) return; p.meta = m.st + lx; const [x, z] = this.at(m.c, lx, lz); Rescue.prototype.job.call(this, p, x, z, v, a, 0.35); }
  vicino(p, r = 0.5) { return !p || Rescue.prototype.near.call(this, p, r); }
  sale(m) { if (m.p) { m.p.keep = false; this.crowd.remove(m.p); m.p = null; this.events.push({ t: 'porta', x: m.c.x, z: m.c.z, v: 0.9 }); } }
  scesi(c) { return !!(this.m && this.m.c === c && this.m.p); }   // in cabina non c'è nessuno

  // ---- il percorso del carro da fermo: punti [x, z], seguiti col passo e lo sterzo di un camion
  accosta(m) {
    const c = m.c, D = m.D, [lx, lz] = this.loc(c, m.o.x, m.o.z), dist = Math.hypot(c.x - D.x, c.z - D.z), L = []; this.vai(m, 'manovra'); m.fermo = 0; m.via = null; m.iv = 0; void lx;
    if (dist < 1.3) return; const fx = Math.sin(D.yaw), fz = Math.cos(D.yaw), a = (c.x - D.x) * fx + (c.z - D.z) * fz; if (a > -0.5) return;   // è già più avanti: il cavo è lungo abbastanza
    if (lz > 2) {   // il veicolo è davanti al muso: ci si gira attorno, dalla parte più stretta che è libera
      const o = m.o, co = Math.abs(Math.cos(o.yaw - D.yaw)), si = Math.abs(Math.sin(o.yaw - D.yaw)), lar = (o.W * co + o.L * si) / 2, lun = (o.L * co + o.W * si) / 2, ox = o.x - D.x, oz = o.z - D.z, os = ox * fx + oz * fz, ol = ox * fz - oz * fx; let best = null;
      for (const s of [1, -1]) { const l = ol + s * (lar + this.V.W / 2 + (m.sp ? 0.15 : 0.45)); let ok = true; for (let q = -lun - 3; q <= lun + 4 && ok; q += 1.5) { const x = D.x + fx * (os + q) + fz * l, z = D.z + fz * (os + q) - fx * l; if (this.traffic.solid(x, z, c.y, this.V.W / 2 + 0.1, this.world.nearColliders(x, z, 2, []).filter((w) => !w.veh)) || Math.abs(this.world.surfaceAt(x, z, c.y + 0.6) - c.y) > 0.9) ok = false; } if (ok && (!best || Math.abs(l) < Math.abs(best))) best = l; }
      if (best !== null && !m.sp && !m.dr) { const x = D.x + fx * os + fz * best, z = D.z + fz * os - fx * best, N = this.traffic.net.nearestLane(x, z, c.y, 20); if (N && Math.abs(N.lat) + this.V.W / 2 > N.A.hw + 0.5) { m.dr = 1; if (this.dritto(m)) return; } }   // ci passerebbe solo sul marciapiede: meglio raddrizzarlo
      if (best === null) { if (m.sp || !this.dritto(m)) this.fine(m, 'stretto'); return; }
      for (const q of [-lun - 3, 0, lun + 1.5]) L.push([D.x + fx * (os + q) + fz * best, D.z + fz * (os + q) - fx * best]);
    }
    L.push([D.x - fx * 2.5, D.z - fz * 2.5], [D.x, D.z]); m.via = L;
  }
  s(A, o) { const q = this.traffic.net.nearestLane(o.x, o.z, o.y, 25); return q ? q.A === A ? q.sb : q.A.rev === A ? A.L - q.sb : this.sul(A, o) : this.sul(A, o); }
  sul(A, o) { let b = 0, bd = 1e9; for (let i = 0; i < A.n; i++) { const d = (A.X[i] - o.x) ** 2 + (A.Z[i] - o.z) ** 2; if (d < bd) { bd = d; b = A.S[i]; } } return b; }
  coda(c) { const h = this.V.L / 2; return this.traffic.cars.some((q) => { if (q === c || q.dead || Math.abs(q.x - c.x) > 18 || Math.abs(q.z - c.z) > 18) return false; const [lx, lz] = this.loc(c, q.x, q.z); return lz > h && lz < h + 9 && Math.abs(lx) < 2; }); }
  // dove va messo un veicolo di traverso perché il carro ci passi accanto: parallelo alla strada, contro il bordo che è libero. false: nemmeno così
  dritto(m) {
    const o = m.o, net = this.traffic.net, N = net.nearestLane(o.x, o.z, o.y, 25); if (!N || o.rib) return false; const q = net.pos(N.A, N.sb, 0, {}), y0 = Math.atan2(q.tx, q.tz), a = Math.abs(ang(y0 - o.yaw)) < Math.PI / 2 ? y0 : ang(y0 + Math.PI), A = N.A; let sg = Math.sign(N.lat) || 1;
    for (const s of [sg, -sg]) {
      const l = s * (A.hw - o.W / 2 - 0.1), P = net.pos(A, N.sb, l, {}), ok = [-1, 0, 1].every((k) => { const x = P.x + Math.sin(a) * k * o.L * 0.33, z = P.z + Math.cos(a) * k * o.L * 0.33; return !this.traffic.solid(x, z, o.y, o.W * 0.45, this.world.nearColliders(x, z, 2, []).filter((w) => !w.veh)); });
      if (!ok || 2 * A.hw - o.W - 0.1 < this.V.W + 0.35) continue;
      const da = ang(a - o.yaw); m.sp = { f: 0, x0: o.x, z0: o.z, x1: P.x, z1: P.z, a0: o.yaw, da, T: 3 + Math.abs(da) * 2.5 + Math.hypot(P.x - o.x, P.z - o.z) }; this.vai(m, 'sposta'); return true;
    }
    return false;
  }
  segui(m, C, dt, v) {   // true: arrivato
    const c = m.c, P = m.via, f = [Math.sin(c.yaw), Math.cos(c.yaw)], rb = PASSO * 0.45, rx = c.x - f[0] * rb, rz = c.z - f[1] * rb, guarda = 4.6 + rb * 0;
    while (m.iv < P.length - 1 && (P[m.iv][0] - rx) * f[0] + (P[m.iv][1] - rz) * f[1] < guarda) m.iv++;
    const E = P[P.length - 1], U = P[P.length - 2] || [c.x, c.z], ul = Math.hypot(E[0] - U[0], E[1] - U[1]) || 1, ex = (E[0] - U[0]) / ul, ez = (E[1] - U[1]) / ul, resta = (E[0] - c.x) * ex + (E[1] - c.z) * ez;
    if (m.iv === P.length - 1 && resta < 0.1) { m.vk = 0; c.st = 0; return true; }
    // si punta un po' avanti sulla spezzata; oltre l'ultimo punto si prolunga l'ultimo tratto
    let T = P[m.iv]; if (m.iv === P.length - 1) { const k = Math.max(0, (rx - E[0]) * ex + (rz - E[1]) * ez + guarda + rb); T = [E[0] + ex * k, E[1] + ez * k]; }
    const al = ang(Math.atan2(T[0] - rx, T[1] - rz) - c.yaw), ld = Math.max(2.5, Math.hypot(T[0] - rx, T[1] - rz)), ku = clamp(2 * Math.sin(al) / ld, -1 / RAGGIO, 1 / RAGGIO); m.ku = (m.ku || 0) + clamp(ku - (m.ku || 0), -0.25 * dt, 0.25 * dt);
    let vt = Math.min(v, 0.5 + Math.max(0, resta) * 0.8, 3 - 9 * Math.abs(m.ku)); if (this.ostacolo(c, C, 1.4 + (m.vk || 0))) { vt = 0; m.fermo += dt; } else if (vt > 0.2) m.fermo = 0;
    m.vk = (m.vk || 0) + clamp(vt - (m.vk || 0), -4 * dt, 1.1 * dt); const ds = Math.max(0, m.vk) * dt, ya = c.yaw + m.ku * ds, nx = rx + Math.sin(c.yaw + m.ku * ds / 2) * ds, nz = rz + Math.cos(c.yaw + m.ku * ds / 2) * ds;
    c.yaw = ang(ya); c.x = nx + Math.sin(ya) * rb; c.z = nz + Math.cos(ya) * rb; c.hx = Math.sin(ya); c.hz = Math.cos(ya); c.ra = (c.ra || 0) + ds / this.V.P.wr; c.st = Math.atan(m.ku * PASSO); c.brk = vt < m.vk - 0.1 ? 1 : 0;
    const W = this.world, h = PASSO / 2, y1 = W.surfaceAt(c.x + c.hx * h, c.z + c.hz * h, c.y + 0.8), y2 = W.surfaceAt(c.x - c.hx * h, c.z - c.hz * h, c.y + 0.8); c.y += ((y1 + y2) / 2 - c.y) * Math.min(1, dt * 10); c.pitch += (Math.atan2(y1 - y2, PASSO) - c.pitch) * Math.min(1, dt * 8); c.roll = 0;
    return false;
  }
  ostacolo(c, C, g) {   // qualcuno davanti al muso
    const h = this.V.L / 2, w = this.V.W / 2 + 0.35, hit = (x, z, r) => { const [lx, lz] = this.loc(c, x, z); return lz > h - 0.5 && lz < h + g + r && Math.abs(lx) < w + r * 0.8; };
    this.osta = 'io'; if (hit(C.x, C.z, C.foot ? 0.4 : 1.6)) return true; for (const q of this.traffic.cars) if (q !== c && !q.dead && Math.abs(q.x - c.x) < 14 && Math.abs(q.z - c.z) < 14 && q.offs.some((o) => hit(q.x + Math.sin(q.yaw) * o, q.z + Math.cos(q.yaw) * o, q.r))) { this.osta = q; return true; }
    for (const p of this.crowd.peds) if (Math.abs(p.x - c.x) < 9 && Math.abs(p.z - c.z) < 9 && !p.held && hit(p.x, p.z, 0.3)) { this.osta = p; return true; } this.osta = null; return false;
  }
  // dentro il piazzale: dalla strada al posto (c = cs), passandoci sopra, fermandosi con la coda del pianale al bordo del veicolo; e fuori
  curva(a0, c0, c1) { const d = Math.abs(c1 - c0), s = Math.sign(c1 - c0), R = RAGGIO + 0.3, t = Math.acos(clamp(1 - d / (2 * R), 0, 1)), L = [], b = d - 2 * R * (1 - Math.cos(t)); for (let i = 1; i <= 5; i++) L.push([a0 + R * Math.sin(t * i / 5), c0 + s * R * (1 - Math.cos(t * i / 5))]); const [a1, k] = L[4]; for (let i = b > 1 ? 0 : 1; i <= 5; i++) L.push([a1 + R * (Math.sin(t) - Math.sin(t * (1 - i / 5))), k + s * (b + R * (Math.cos(t * (1 - i / 5)) - Math.cos(t)))]); return L; }
  entra(cs, h) { const L = this.curva(-20.5, 1.9, cs); return [...L, [-3, cs], [0, cs], [4, cs], [0.3 + h - PIEDE, cs]].map((p) => qua(...p)); }
  escePer(c) { const dx = c.x - qua(0, 0)[0], dz = c.z - qua(0, 0)[1], [ux, uz] = [qua(1, 0)[0] - qua(0, 0)[0], qua(1, 0)[1] - qua(0, 0)[1]], a = dx * ux + dz * uz, cs = dx * -uz + dz * ux, L = this.curva(a + 0.5, cs, 1.9), z = L[L.length - 1][0]; return [...L, [z + 4, 1.9], [Math.max(z + 7, DEP.uscita), 1.9]].map((p) => qua(...p)); }

  // ---- il veicolo sul verricello
  gancio(m) { const o = m.M ? null : m.o, g = m.M, A = assi((o || m).M.veh), z = m.k > 0 ? A.a : A.b; if (o) return [o.x + Math.sin(o.yaw) * z, o.y, o.z + Math.cos(o.yaw) * z]; void g; return [m.H[0], m.yH, m.H[1]]; }
  prendi(m) {
    const o = m.o, A = assi(o.M.veh), at = (z) => [o.x + Math.sin(o.yaw) * z, o.z + Math.cos(o.yaw) * z]; m.H = at(m.k > 0 ? A.a : A.b); m.R = at(m.k > 0 ? A.b : A.a); m.D2 = A.a - A.b; m.yH = o.y; m.wreck = !!o.wreck; m.L = o.L; m.ty = 0;
    m.p0 = o.M.group.position.clone(); m.q0 = o.M.group.quaternion.clone(); m.M = o.M; this.lascia(o); o.M.group.visible = true; m.coll = o.coll.map((c) => ({ c: [...c.c], y0: c.y0, veh: true, q: c.q })); this.world.dyn.push(...m.coll);
    const u = 2.51 + Math.abs(m.k > 0 ? A.a : A.b), max = LUNGO - 0.55 - (A.h - Math.abs(m.k > 0 ? A.a : A.b)); m.zf = PZ + (Math.min(u, max) - (PZ - CODAP + CORSA)) * Math.cos(INCL);   // dove si ferma l'asse agganciato
  }
  // un passo: il gancio va dritto al piede del pianale e poi su; l'altro asse gli viene dietro come un rimorchio e intanto si allinea. true: è su
  tira(m, dt) {
    const c = m.c, ds = TIRO * dt; let [lx, lz] = this.loc(c, ...m.H); m.ty += dt;
    if (lz < PIEDE - 0.4) { const dz = PIEDE - 0.35 - lz, l = Math.hypot(lx, dz); lx -= lx / l * ds; lz += dz / l * ds; } else { lz += ds; lx -= Math.sign(lx) * Math.min(Math.abs(lx), ds * 0.8); }
    m.H = this.at(c, lx, lz); let [rx, rz] = this.loc(c, ...m.R); rx -= Math.sign(rx) * Math.min(Math.abs(rx), (lz > PIEDE - 1 ? 0.9 : 0.25) * ds); let dx = lx - rx, dz = lz - rz; const l = Math.hypot(dx, dz) || 1; m.R = this.at(c, lx - dx / l * m.D2, lz - dz / l * m.D2);
    this.mettilo(m, m.k > 0 ? m.H : m.R, m.k > 0 ? m.R : m.H, sm(m.ty / 1.6)); rotolaM(m.M, ds * m.k); this.urti(m); return lz >= m.zf;
  }
  // quota di un asse: il suolo o il piano di carico, il più alto
  quota(c, x, z) { const [, lz] = this.loc(c, x, z), g = this.world.surfaceAt(x, z, c.y + 0.7); if (lz < PIEDE - 0.05) return g; _v.set(0, PY + ALTO / Math.cos(INCL) + (lz - PZ) * Math.tan(INCL), lz).applyMatrix4(this.mat(c)); return Math.max(g, _v.y); }
  mat(c) { _q.setFromEuler(_e.set(-c.pitch, c.yaw, c.roll || 0)); return (this._m || (this._m = new THREE.Matrix4())).compose(_w.set(c.x, c.y, c.z), _q, _u); }
  mettilo(m, F, R, w) {   // F, R: assi avanti e dietro
    const c = m.c, A = assi(m.M.veh), yF = this.quota(c, F[0], F[1]), yR = this.quota(c, R[0], R[1]), k = A.a / (A.a - A.b), g = m.M.group, yaw = Math.atan2(F[0] - R[0], F[1] - R[1]); m.yH = m.k > 0 ? yF : yR;
    _w.set(F[0] + (R[0] - F[0]) * k, yF + (yR - yF) * k + 0.02 + (m.M.rideY || 0), F[1] + (R[1] - F[1]) * k); _q.setFromEuler(_e.set(-Math.atan2(yF - yR, A.a - A.b), yaw, 0));
    if (w < 1) { g.position.copy(m.p0).lerp(_w, w); g.quaternion.copy(m.q0).slerp(_q, w); } else { g.position.copy(_w); g.quaternion.copy(_q); } m.yaw = yaw;
  }
  urti(m, via) { if (via) { const S = new Set(m.coll); this.world.dyn = this.world.dyn.filter((q) => !S.has(q)); m.coll = null; return; } if (!m.coll) { m.coll = (m.cq || []).map((c) => ({ ...c, c: [...c.c] })); this.world.dyn.push(...m.coll); } const g = m.M.group.position, s = Math.sin(m.yaw), k = Math.cos(m.yaw); for (const q of m.coll) { q.c[0] = g.x + s * q.q; q.c[1] = g.z + k * q.q; q.y0 = g.y; } }
  carica(m) {   // da qui in poi è un pezzo del pianale
    m.cq = m.coll.map((c) => ({ ...c, c: [...c.c] })); this.urti(m, true); const P = m.c.own.ponte; m.c.own.group.updateMatrixWorld(true); P.attach(m.M.group); m.su = { p: m.M.group.position.clone(), q: m.M.group.quaternion.clone() }; m.M.night && m.M.night(0); m.M.lamps && m.M.lamps(false, false);
  }
  tira_cavo(m, k) {   // dal verricello al gancio
    const c = m.c; if (!c.own || !c.own.ponte) return; c.own.group.updateMatrixWorld(true); _v.set(0, 1.2, 1.0).applyMatrix4(c.own.ponte.matrixWorld); const H = this.gancio(m), dz = m.k > 0 ? 0.5 : -0.5, y = m.M ? m.yaw : m.o.yaw; _w.set(H[0] + Math.sin(y) * dz, H[1] + 0.3, H[2] + Math.cos(y) * dz).sub(_v).multiplyScalar(k);
    const L = _w.length() || 1, q = this.cavo; q.visible = true; q.position.copy(_v).addScaledVector(_w, 0.5); q.scale.set(1, L, 1); q.quaternion.setFromUnitVectors(SU, _w.divideScalar(L));
  }

  // ---- partenza, arrivo, e quando qualcosa va storto
  parte(m) {
    const T = this.traffic, c = m.c, D = T.net.nearestLane(c.x, c.z, c.y, 30), A = this.corsiaDi(D, c.yaw), Q = T.net.nearestLane(...qua(DEP.strada, 1.9), undefined, 20); if (!A || !Q) return false;
    const B = this.corsiaDi(Q, DEP.yaw); T.rimetti(c, A, A === D.A ? D.sb : A.L - D.sb); c.dest = { A: B, s: B === Q.A ? Q.sb : B.L - Q.sb, noPull: true, max: 16000 }; c.beacon = true; c.keep = true; c.keepT = 0; m.fermo = 0; m.stl = null; return T.reroute(c);
  }
  posto(m, C) { const L = this.G.dep, presi = new Set(L.map((e) => e.p)); for (let i = 0; i < DEP.posti.length; i++) if (!presi.has(i)) return i; for (const e of L) { const o = this.vivi.get(e); if (!o || !this.vede(C, o.x, o.z)) { const i = e.p; this.togli(e); return i; } } const e = L[0], i = e.p; this.togli(e); return i; }
  // il giocatore non c'è più (o non c'è modo di arrivarci): il carico è in deposito, il carro torna traffico
  lontano(m) { if (m.M) { const M = m.M; if (!m.wreck) this.segna({ ...this.scheda(M), g: m.k < 0 ? 1 : 0 }); this.scene.attach(M.group); if (m.coll) this.urti(m, true); m.M = null; this.butta({ M, coll: [] }); } this.fine(m, 'lontano'); }
  // il carro rubato se ne va col suo carico; esploso o buttato in aria, il carico torna un veicolo lasciato lì
  perso(m) {
    const c = m.c; if (m.M && (m.coll || c.burn || c.fly || c.wreck)) { const M = m.M, g = M.group; this.scene.attach(g); if (m.coll) this.urti(m, true); m.M = null; const y = _e.setFromQuaternion(g.quaternion).y, n = this.rilascia(M, g.position.x, this.world.surfaceAt(g.position.x, g.position.z, g.position.y + 0.5), g.position.z, y); n.wreck = m.wreck; if (m.wreck) n.mine = false; }
    m.M = null; this.st.persi++; this.fine(m, 'perso');
  }
  fine(m, why) {
    if (this.m !== m) return; this.m = null; this.pausa = TEMPI.pausa; this.cavo.visible = false; if (why) this.st.why[why] = (this.st.why[why] || 0) + 1; const c = m.c;
    if (m.M) { const M = m.M, g = M.group; this.scene.attach(g); if (m.coll) this.urti(m, true); m.M = null; this.rilascia(M, g.position.x, this.world.surfaceAt(g.position.x, g.position.z, g.position.y + 0.5), g.position.z, _e.setFromQuaternion(g.quaternion).y); }
    if (m.o && this.LEFT.includes(m.o) && (why === 'bloccato' || why === 'stretto')) { m.o.irr = (m.o.irr || 0) + 1; this.pausa = 20; }
    if (m.p) { m.p.keep = false; m.p.job = null; m.p.kneel = 0; m.p.mode = 'walk'; m.p.steerT = 0; }
    if (m.e > 0) { const P = (c.own || m.own || {}).ponte; if (P) this.rientri.push({ g: P, e: m.e }); }
    if (Rescue.prototype.live.call(this, c)) { if (c.park && why !== '') { const D = this.traffic.net.nearestLane(c.x, c.z, c.y, 30), A = this.corsiaDi(D, c.yaw); if (A) this.traffic.rimetti(c, A, A === D.A ? D.sb : A.L - D.sb); } this.traffic.release(c); }
  }
  clear() { const m = this.m; if (m) this.lontano(m); }   // traffico spento

  // ---- per gli altri: minimappa, luci di sera, prove degli shader
  blip() { const m = this.m; return m && m.st !== 'rientra' && m.st !== 'esce' ? { x: m.c.x, z: m.c.z } : null; }
  lights(add, t, cam) { const c = this.m && this.m.c; if (!c || !c.beacon || c.dead || c.fly) return; const d = Math.hypot(c.x - cam.x, c.z - cam.z); if (d > 90) return; const f = (t * 2.2) % 1; add(c.x, c.y + 2.8, c.z, 14, f < 0.5 ? 1.7 : 0.25, [1.0, 0.55, 0.1], d * 0.5); }
  scorte(g) { return [new THREE.Mesh(g, this.cavo.material)]; }
}
const _u = new THREE.Vector3(1, 1, 1);
function rotolaM(M, ds) { const r = (VEHICLES[M.veh].P || {}).wr || 0.33; for (const w of M.wheels || []) if (!w.prop && w.spin) w.spin.rotation.x += ds / r; }
