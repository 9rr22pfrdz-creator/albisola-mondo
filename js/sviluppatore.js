// Modalità sviluppatore (gt58): si accende e si spegne dal menu di pausa. Teletrasporto, segnalazioni, veicoli, personaggio, mondo,
// camera libera, dati sullo schermo. Le pagine sono quelle del menu (js/pausa.js); main.js passa con G gli oggetti del gioco e poche
// funzioni che toccano il suo stato. Regole: a modalità spenta nessuno di questi pezzi lavora (main.js guarda solo «on» e «cam»);
// uscendo ogni effetto si spegne; soldi, armi e veicoli presi da qui restano nella partita.
import * as THREE from 'three';
import { icona, metti } from './icone.js?v=gt102';
import { Scatti } from './scatti.js?v=gt102';
import { Consumo } from './consumo.js?v=gt102';
import { Rilievo } from './rilievo.js?v=gt102';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (tag, cls = '', txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const leggi = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const liscio = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const REPK = 'albisola-segnalazioni', FOTOK = 'albisola-segnalazioni-foto', POSTIK = 'albisola-posti', SCATTIK = 'albisola-scatti', PROVAK = 'albisola-prova', MATK = 'albisola-materiali';
export const CATEG = ['Geometria', 'Strada', 'Palazzo', 'Negozio', 'Veicolo', 'Grafica', 'Altro'];
const ROSA = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
export const verso = (a) => { const d = ((180 - a * 180 / Math.PI) % 360 + 360) % 360; return ROSA[Math.round(d / 45) % 8] + ' ' + Math.round(d) + '°'; };   // a = 0 guarda verso +z, cioè a sud
const COLN = ['Nero', 'Bianco', 'Grigio chiaro', 'Grigio scuro', 'Rosso', 'Vinaccia', 'Blu', 'Celeste', 'Verde', 'Giallo', 'Arancio', 'Viola'];
const VEL = [6, 25, 80, 250];   // camera libera: metri al secondo

// testo pronto da incollare in chat; quello delle segnalazioni di prima resta com'era, i dati nuovi vanno in coda
export function riga(r) {
  const più = [r.cat, r.v, r.dir && 'guardo a ' + r.dir, r.y !== undefined && 'quota ' + r.y + ' m', r.veh, r.kmh ? r.kmh + ' km/h' : '', r.fps ? r.fps + ' fps' : '', r.ora && 'ore ' + r.ora].filter(Boolean);
  return `${r.lat.toFixed(6)}, ${r.lng.toFixed(6)} (x ${r.x}, z ${r.z}${r.via ? ', ' + r.via : ''}) — ${r.t}` + (più.length ? ` [${più.join(' · ')}]` : '');
}
async function copia(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* senza permesso si fa alla vecchia maniera */ }
  const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;left:-999px'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* niente */ } ta.remove(); return ok;
}

export class Sviluppo {
  constructor(G) {
    this.G = G; this.on = false; this.cam = null; this.attesa = null; this.lento = 1; this.fn = this.ft = this.fr = 0; this.tempo = null; this.ult = null; this.arrivo = 'auto'; this.cerca = ''; this.coord = ''; this.colore = -1; this.sali = false; this.trafK = 1; this.pedK = 1;
    this.fx = { inv: false, ferro: false, colpi: false, fiato: false, nos: false }; this.diag = false; this.linee = null; this.kd = {}; this.lt = this.dt = 0;
    this.segna = null;   // la segnalazione che si sta scrivendo
    this.reg = this.regV = null;   // (gt67) il registratore di scatti acceso, e l'ultimo spento (il resoconto resta)
    this.ril = new Rilievo(G); if (leggi(MATK, false)) setTimeout(() => this.ril.accendi(), 1500);   // materiali veri: dalla gt81 si accendono dalle impostazioni, anche fuori da questa modalità
    this.modulo();
  }
  accendi() { this.on = true; document.body.classList.add('dev'); if (leggi(SCATTIK, false)) this.setReg(true); }
  // tutto quello che è acceso si spegne e il gioco torna com'era
  spegni() {
    this.on = false; document.body.classList.remove('dev'); for (const k in this.fx) this.fx[k] = false; this.lento = 1; this.fn = this.ft = this.fr = 0; this.setTempo(null); this.setTraffico(1); this.setPedoni(1); if (this.cam) this.camFine(); this.setDiag(false); this.setLinee(false); this.nudo(false); this.setReg(false); this.ril.spegni();
  }

  // ---------------- a ogni fotogramma col gioco in moto: gli effetti accesi, l'arrivo di un teletrasporto; rende il passo di tempo
  passo(dt) {
    const G = this.G, F = this.fx, h = G.hero;
    if (this.prova) this.prova.passo(); if (F.inv) { h.hp = 100; h.armor = Math.max(h.armor, 0); } if (F.fiato) { h.stamina = 1; h.tired = false; }
    if (F.colpi) { const A = G.ARM, k = A.cur, Q = G.ARMS[k]; if (Q && Q.max) { A.inv[k] = Q.max; if (Q.clip) A.clip[k] = Q.clip; } }
    if (F.nos && G.car.S && G.car.S.nos) G.car.nosK = 1;
    if (F.ferro) { const D = G.NOW().dmg; if (D && !D.dead && D.hp <= G.HP.FIRE) { D.hp = G.HP.FIRE + 60; D.fireT = -1; } }
    const W = this.attesa; if (W && !this.cam && Math.hypot(G.qui()[0] - W.x, G.qui()[1] - W.z) > 300) this.attesa = null;   // nel frattempo si è altrove (riportati via da altro): niente da aspettare
    else if (W && !this.cam) { W.t += dt; const t = G.world.tileAt(W.x, W.z); if ((t && t.ready) || W.t > 20) { this.attesa = null; W.fn(!!t); } }
    return dt * this.lento;
  }
  get fermo() { return !!(this.cam || this.attesa); }   // il giocatore sta fermo dov'è: camera in giro, o terreno non ancora arrivato
  // in fondo al fotogramma (anche col gioco in pausa): riquadro dei dati e linee
  fine(dt) { const t = performance.now(); this.fn++; if (t - this.ft > 500) { this.fr = this.ft ? this.fn * 1000 / (t - this.ft) : 0; this.fn = 0; this.ft = t; }   // fotogrammi veri (quelli del gioco hanno il passo limitato)
    if (this.diag && (this.dt -= dt) <= 0) { this.dt = 0.25; this.scriviDiag(); } if (this.linee && (this.lt -= dt) <= 0) { this.lt = 0.25; this.rifaiLinee(); } }

  // ---------------- teletrasporto
  comune(x, z) { const q = this.G.zona(x, z); return q ? q.town || q.name : ''; }
  dove(x, z) { const q = this.G.zona(x, z); return q ? q.name + (q.town ? ', ' + q.town : '') : ''; }
  dentro(x, z) { const m = this.G.meta; return x > m.x0 + 4 && z > m.z0 + 4 && x < m.x0 + m.ntx * m.tile - 4 && z < m.z0 + m.ntz * m.tile - 4; }
  vai(q, come = this.arrivo) {
    if (!this.dentro(q.x, q.z)) { this.G.flash('Quel punto è fuori dalla mappa'); return; }   // flash: si legge col menu aperto e anche dalla mappa o dalla camera
    const [x, z, a] = this.G.qui(), era = this.G.ST.mode === 'foot' ? 'piedi' : 'auto'; if (this.cam) this.camFine(true);
    const no = this.G.vai({ x: q.x, z: q.z, a: q.a ?? a, n: q.n }, come); if (no) { this.G.flash(no); return; }
    this.ult = { x, z, a, n: 'Dove eri prima', come: era };
  }
  voce(q, ico) {   // una destinazione: scelta va subito come dice «Arrivi»; a destra i due modi separati
    const [x, z] = this.G.qui(), d = Math.hypot(q.x - x, q.z - z);
    return { t: q.n, ico, sub: q.s ?? this.dove(q.x, q.z), val: d < 950 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km', act: () => this.vai(q, q.come), det: (D) => { const [la, ln] = this.G.LL(q.x, q.z); D.append(el('h3', '', q.n), el('p', '', this.dove(q.x, q.z)), el('p', '', `x ${Math.round(q.x)}, z ${Math.round(q.z)}\n${la.toFixed(5)}, ${ln.toFixed(5)}`)); },
      az: [{ t: 'Col veicolo', act: () => this.vai(q, 'auto') }, { t: 'A piedi', k: 'b2', act: () => this.vai(q, 'piedi') }, ...(q.az || [])] };
  }
  vicini(L) { const [x, z] = this.G.qui(); return L.map((q) => [Math.hypot(q.x - x, q.z - z), q]).sort((a, b) => a[0] - b[0]).map((e) => e[1]); }
  luoghi() {
    const G = this.G, D = G.DOORS, per = (f) => D.filter(f), porta = (d) => ({ n: d.n, x: d.x, z: d.z, a: d.a, s: this.dove(d.x, d.z) }), num = (L, n) => L.map((q, i) => ({ ...q, n: n + ' ' + (i + 1) }));
    const S = G.SEAD || {}, spiagge = []; for (const b of S.beach || []) if (!spiagge.some((q) => Math.hypot(q.x - b[0], q.z - b[1]) < 160)) spiagge.push({ n: 'Spiaggia', x: b[0], z: b[1] });
    const quante = {}; for (const q of spiagge) { const zn = this.G.zona(q.x, q.z) || { name: '…' }, n = 'Spiaggia di ' + (zn.name === 'Centro' ? zn.town : zn.name), k = (quante[n] = (quante[n] || 0) + 1); q.n = k > 1 ? n + ' ' + k : n; }
    return this._L || (this._L = {
      mare: [...(S.ports || []).map((q) => ({ n: 'Porto · ' + q.zone, x: q.x, z: q.z, s: [this.viaVicina(q.x, q.z), q.n + ' barche'].filter(Boolean).join(' · '), come: 'piedi', mare: 1 })), ...(S.plane ? [{ n: 'Idrovolante', x: S.plane.x, z: S.plane.z, a: S.plane.a, come: 'piedi', mare: 1, s: 'Al suo ormeggio' }] : []), ...spiagge],
      volo: ((G.PISTE && G.PISTE.campi) || []).map((c) => { const q = c.posti && c.posti[0], e = (c.eliporti || [])[0], p = q || e || c.ingresso; return { n: c.nome, x: q ? q.x + 9 : p.x + 5, z: q ? q.z + 9 : p.z + 5, a: 0, y: p.y, come: 'piedi', s: q ? c.posti.length + ' aerei, ' + (c.eliporti || []).length + ' piazzole' : 'Piazzola per elicotteri' }; }),
      officine: G.GARS.map((q) => ({ n: q[3], x: q[0], z: q[1], a: q[4], s: (q[2] ? 'Gommista' : 'Officina') + ' · ' + this.dove(q[0], q[1]) })),
      conc: per((d) => d.c === 'auto').map((d) => ({ ...porta(d), s: (d.k === 'motorcycle' ? 'Moto' : 'Auto') + ' · ' + this.dove(d.x, d.z) })), armi: G.GUNS.map((q) => ({ n: q.n, x: q.x, z: q.z, a: q.a })),
      bar: per((d) => d.c === 'bar').map(porta), cibo: per((d) => d.c === 'cibo').map(porta), moda: per((d) => d.c === 'moda').map(porta), cura: per((d) => d.c === 'cura').map(porta),
      case: G.HOMES.map((d) => ({ n: (d.free ? 'Rifugio' : d.st || 'Casa') + '', x: d.x, z: d.z, a: d.a, d, s: this.dove(d.x, d.z) })),
      gare: ((G.ACTD && G.ACTD.races) || []).map((r) => ({ n: r.n, x: r.x, z: r.z, a: r.a })), rampe: num(((G.ACTD && G.ACTD.jumps) || []).map((r) => { const d = [45, 25, 10].find((d) => this.dentro(r.x - Math.sin(r.a) * d, r.z - Math.cos(r.a) * d)) || 0; return { x: r.x - Math.sin(r.a) * d, z: r.z - Math.cos(r.a) * d, a: r.a }; }), 'Rampa'),
      caselli: G.caselli().map((t) => ({ n: 'Casello di ' + this.comune(t[0], t[1]), x: t[0], z: t[1], a: t[2] })), ps: G.HOSP.map((h) => ({ n: h.n, x: h.x, z: h.z, s: h.s })),
      ric: G.ACTD && G.ACTD.fence ? [{ n: 'Cortile del Ricettatore', x: G.ACTD.fence.x, z: G.ACTD.fence.z, a: G.ACTD.fence.a }] : [],
    });
  }
  viaVicina(x, z) { let b = null, bd = 400; for (const r of this.G.MAPV.R) if (r.name) for (let i = 0; i < r.X.length; i += 3) { const d = Math.hypot(r.X[i] - x, r.Z[i] - z); if (d < bd) { bd = d; b = r.name; } } return b; }
  vie() {   // le vie col nome, dalla rete stradale già in memoria: una voce per via e per comune, al centro del tratto più lungo
    if (this._vie || !this.G.MAPV.R.length) return this._vie || []; const M = new Map();
    for (const r of this.G.MAPV.R) { if (!r.name || r.tun) continue; const k = r.X.length >> 1, q = { n: r.name, x: r.X[k], z: r.Z[k], a: Math.atan2(r.X[Math.min(k + 1, r.X.length - 1)] - r.X[k - 1 < 0 ? 0 : k - 1], r.Z[Math.min(k + 1, r.X.length - 1)] - r.Z[k - 1 < 0 ? 0 : k - 1]), L: r.L }, c = this.comune(q.x, q.z), id = r.name + '|' + c, o = M.get(id); if (!o || o.L < q.L) { q.s = c; M.set(id, q); } }
    return (this._vie = [...M.values()]);
  }
  // «44.3356, 8.4812», «x 320 z -45», un indirizzo di mappe con @lat,lng: due numeri, gradi se ricadono qui attorno, altrimenti metri
  leggiCoord(t) {
    const N = (t.includes('.') || !/\d,\d/.test(t) ? t.match(/-?\d+(?:\.\d+)?/g) : t.replace(/(\d),(\d)/g, '$1.$2').match(/-?\d+(?:\.\d+)?/g)) || []; if (N.length < 2) return null; let [a, b] = N.map(Number);
    for (let i = 0; i + 1 < N.length; i++) if (N[i].includes('.') && +N[i] > 43 && +N[i] < 46 && +N[i + 1] > 7 && +N[i + 1] < 10) { const o = this.G.meta.origin; a = (+N[i + 1] - o.lng) * 111319.49 * Math.cos(o.lat * Math.PI / 180); b = (o.lat - +N[i]) * 111132.95; break; }
    return { n: 'Punto ' + Math.round(a) + ', ' + Math.round(b), x: a, z: b, s: this.dentro(a, b) ? this.dove(a, b) : 'Fuori dalla mappa' };
  }
  pagTele() {
    const G = this.G, L = this.luoghi(), lista = (t, f, ico) => ({ t, ico, val: String(f().length), pag: () => ({ t, voci: () => this.vicini(f()).map((q) => this.voce(q)) }) }), posti = leggi(POSTIK, []);
    const com = new Map(); for (const p of G.meta.places) { const c = this.comune(p.x, p.z) || 'Altri'; if (!com.has(c)) com.set(c, []); com.get(c).push({ n: p.n.replace(/^(Savona|Celle Ligure) – /, ''), x: p.x, z: p.z, a: p.a }); }
    return { t: 'Teletrasporto', voci: () => [
      { t: 'Arrivi', opt: { l: [['auto', 'Col veicolo'], ['piedi', 'A piedi']], get: () => this.arrivo, set: (v) => { this.arrivo = v; } }, d: 'Col veicolo: sulla strada più vicina. A piedi: proprio lì.' },
      { t: 'Cerca un posto o una via', ico: 'mira', pag: () => this.pagCerca() }, { t: 'Coordinate', ico: 'strada', pag: () => this.pagCoord() },
      this.ult ? { t: 'Torna dov\'eri prima', ico: 'indietro', sub: this.dove(this.ult.x, this.ult.z), act: () => { const u = this.ult; this.vai(u, u.come); } } : null,
      { t: 'I tuoi posti', ico: 'cuore', val: String(leggi(POSTIK, posti).length), pag: () => this.pagPosti() },
      { tit: 'Luoghi' }, ...[...com].sort((a, b) => b[1].length - a[1].length).map(([c, P]) => lista(c, () => P, 'segnale')),
      { tit: 'Servizi e attività' }, { t: 'Porti e mare', ico: 'porto', val: String(L.mare.length), pag: () => ({ t: 'Porti e mare', voci: () => [{ tit: 'Porti e moli' }, ...this.vicini(L.mare.filter((q) => q.mare)).map((q) => this.voce(q)), { tit: 'Spiagge' }, ...this.vicini(L.mare.filter((q) => !q.mare)).map((q) => this.voce(q))] }) }, lista('Campi di volo', () => L.volo, 'aereo'), lista('Officine e gommisti', () => L.officine, 'chiave'), lista('Concessionari', () => L.conc, 'auto'), lista('Armerie', () => L.armi, 'mira'),
      lista('Bar', () => L.bar), lista('Ristoranti', () => L.cibo), lista('Vestiti', () => L.moda), lista('Parrucchieri', () => L.cura), lista('Case', () => L.case.map((q) => ({ ...q, s: (q.d.own ? 'Tua · ' : 'In vendita · ') + q.s })), 'garage'),
      lista('Gare', () => L.gare, 'orologio'), lista('Rampe dei salti', () => L.rampe, 'su'), lista('Ceramiche da trovare', () => G.CER.P.map((p, i) => ({ n: 'Ceramica ' + (i + 1), x: p[0], z: p[1], come: 'piedi', i })).filter((q) => !G.CER.got.has(q.i))),
      lista('Caselli', () => L.caselli, 'strada'), ...[...L.ps, ...L.ric].map((q) => this.voce(q, 'segnale')),
    ] };
  }
  pagCerca() {
    const T = () => { const L = this.luoghi(); return [...this.G.meta.places.map((p) => ({ ...p, s: 'Luogo' })), ...Object.values(L).flat(), ...this.vie()]; };
    return { t: 'Cerca', campo: { ph: 'Via, negozio o luogo', ico: 'mira', get: () => this.cerca, set: (v) => { this.cerca = v; } }, vuoto: 'Scrivi almeno due lettere.',
      voci: () => { const q = liscio(this.cerca.trim()).split(/\s+/).filter(Boolean); if (q.join('').length < 2) return []; const R = T().filter((p) => { const s = liscio(p.n + ' ' + (p.s || '')); return q.every((w) => s.includes(w)); }); const n = (p) => (liscio(p.n).startsWith(q[0]) ? 0 : 1); return this.vicini(R).sort((a, b) => n(a) - n(b)).slice(0, 60).map((p) => this.voce(p)); } };
  }
  pagCoord() {
    return { t: 'Coordinate', campo: { ph: '44.3318, 8.5017 oppure x, z', ico: 'strada', get: () => this.coord, set: (v) => { this.coord = v; } }, vuoto: 'Latitudine e longitudine, oppure x e z del gioco.', voci: () => { const q = this.leggiCoord(this.coord); return q ? [this.voce(q, 'segnale')] : []; } };
  }
  pagPosti() {
    const G = this.G;
    return { t: 'I tuoi posti', voci: () => { const P = leggi(POSTIK, []).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z)); return [
      { t: 'Salva questo posto', ico: 'piu', d: 'Resta su questo dispositivo.', act: (M) => { const [x, z, a] = this.cam ? [this.cam.x, this.cam.z, this.cam.yaw] : G.qui(), r = G.world.nearestRoad(x, z, 40, true), base = (r && r.name) || this.dove(x, z).split(',')[0] || 'Posto'; let n = base, i = 2; while (P.some((p) => p.n === n)) n = base + ' ' + i++; P.unshift({ n, x: +x.toFixed(1), z: +z.toFixed(1), a: +a.toFixed(2), come: G.ST.mode === 'foot' ? 'piedi' : 'auto' }); scrivi(POSTIK, P.slice(0, 60)); M.disegna(); M.nota('Salvato: ' + n); } },
      ...P.map((p) => this.voce({ ...p, az: [{ t: 'Togli', k: 'b2', act: (M) => { scrivi(POSTIK, leggi(POSTIK, []).filter((o) => o.n !== p.n)); M.disegna(); M.nota('Tolto dai tuoi posti'); } }] }, 'cuore')),
    ]; } };
  }

  // ---------------- segnalazioni: punto, nota, categoria e lo stato del gioco; una piccola foto resta solo sul telefono
  segnalazioni() { const a = leggi(REPK, []); return Array.isArray(a) ? a.filter((r) => r && Number.isFinite(r.lat) && Number.isFinite(r.lng)) : []; }
  modulo() {
    const $ = this.G.$, C = $('#rCat'); metti($('#rClose'), 'chiudi');
    for (const c of CATEG) { const b = el('button', '', c); b.addEventListener('click', () => { if (this.segna) this.segna.cat = this.segna.cat === c ? '' : c; for (const q of C.children) q.classList.toggle('on', !!this.segna && q.textContent === this.segna.cat); }); C.appendChild(b); }
  }
  segnalaApri() {
    const G = this.G, $ = G.$, c = this.cam, [x, z, a] = c ? [c.x, c.z, c.yaw] : G.qui(), r = G.world.nearestRoad(x, z, 40, true), [lat, lng] = G.LL(x, z), v = G.VEHICLES[G.NOW().veh], foot = G.ST.mode === 'foot';
    this.segna = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, lat, lng, via: r ? r.name : '', cat: '', y: +(c ? c.y : foot ? G.hero.y : G.car.y).toFixed(1), dir: verso(G.guarda()), a: +G.guarda().toFixed(2), v: G.V, veh: c ? 'camera libera' : foot ? 'a piedi' : v.n, kmh: foot || c ? 0 : Math.round(G.car.kmh || 0), fps: Math.round(this.fr || G.fps()), ora: G.ora() };
    const s = this.segna; $('#rWhere').textContent = `${s.via || 'Punto'} · ${lat.toFixed(5)}, ${lng.toFixed(5)}`; $('#rInfo').textContent = [s.veh + (s.kmh ? ' a ' + s.kmh + ' km/h' : ''), 'guardo a ' + s.dir, `quota ${s.y} m · ore ${s.ora} · ${s.fps} fps · ${s.v}`].join('\n');
    for (const q of $('#rCat').children) q.classList.remove('on'); const cv = $('#rFoto'); G.fotografa(cv); this.foto = cv; $('#rText').value = '';
  }
  segnalaSalva(t) {
    const s = this.segna; if (!s || !t) return false; const a = this.segnalazioni(), d = new Date().toISOString().slice(0, 16), id = Date.now().toString(36), r = { ...s, t, d, id }; for (const k in r) if (r[k] === '' || r[k] === undefined || (k === 'kmh' && !r[k])) if (k !== 'via') delete r[k];
    a.push(r); if (!scrivi(REPK, a)) return false; this.segna = null;
    try { const F = leggi(FOTOK, {}); F[id] = this.foto.toDataURL('image/jpeg', 0.6); const K = Object.keys(F); while (K.length > 40) delete F[K.shift()]; if (!scrivi(FOTOK, F)) { for (const k of K.slice(0, K.length >> 1)) delete F[k]; scrivi(FOTOK, F); } } catch (e) { /* senza foto la segnalazione vale lo stesso */ }
    return true;
  }
  pagSegnala() {
    const G = this.G, tutte = () => 'Segnalazioni Albisola GT:\n' + this.segnalazioni().map((r, i) => `${i + 1}. ${riga(r)}`).join('\n');
    return { t: 'Segnalazioni', voci: () => { const a = this.segnalazioni(), F = leggi(FOTOK, {}); return [
      { t: 'Segnala qui', ico: 'segnale', d: 'In gioco c\'è anche il pulsante del segnaposto.', act: () => G.repOpen() },
      a.length ? { t: 'Copia tutte', ico: 'copia', val: String(a.length), d: 'Solo il testo: le foto restano sul telefono.', act: async (M) => M.nota(await copia(tutte()) ? 'Copiate: incollale in chat' : 'Copia non riuscita') } : null,
      a.length ? { t: 'Svuota', ico: 'cestino', ko: 1, conf: { t: 'Cancellare tutte le segnalazioni?', d: 'Copiale prima, se ti servono.', si: 'Cancella' }, act: (M) => { scrivi(REPK, []); localStorage.removeItem(FOTOK); M.disegna(); M.nota('Segnalazioni cancellate'); } } : null,
      { tit: a.length ? 'Dalla più recente' : 'Nessuna segnalazione' },
      ...a.map((r, i) => ({ t: r.t, sub: [r.cat, r.via || this.dove(r.x, r.z)].filter(Boolean).join(' · '), det: (D) => { D.append(el('h3', '', r.via || 'Punto')); if (r.id && F[r.id]) { const im = el('img', 'pzF'); im.src = F[r.id]; im.alt = ''; D.append(im); } const p = el('p', 'sel', r.t); D.append(p, el('p', '', [r.d && r.d.replace('T', ' '), `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}`, r.dir && 'Guardavi a ' + r.dir, r.veh && r.veh + (r.kmh ? ' a ' + r.kmh + ' km/h' : ''), r.v].filter(Boolean).join('\n'))); },
        az: [{ t: 'Vai lì', act: () => this.vai({ ...r, n: r.via || 'Segnalazione' }, 'piedi') }, { t: 'Col veicolo', k: 'b2', act: () => this.vai({ ...r, n: r.via || 'Segnalazione' }, 'auto') }, { t: 'Copia', k: 'b2', act: async (M) => M.nota(await copia(riga(r)) ? 'Copiata' : 'Copia non riuscita') }, { t: 'Cancella', k: 'b2', act: (M) => { const b = this.segnalazioni(); b.splice(i, 1); scrivi(REPK, b); if (r.id) { const f = leggi(FOTOK, {}); delete f[r.id]; scrivi(FOTOK, f); } M.disegna(); M.nota('Cancellata'); } }] })).reverse(),
    ]; } };
  }

  // ---------------- veicoli, personaggio, mondo
  si(t, k, d) { return { t, d, opt: { l: [[false, 'No'], [true, 'Sì']], get: () => this.fx[k], set: (v) => { this.fx[k] = v; } } }; }
  pagVeicoli() {
    const G = this.G, tune = () => window.__game && window.__game.setTune, dillo = (M, r) => M.nota(r);
    return { t: 'Veicoli', voci: () => [
      { t: 'Fai comparire', ico: 'auto', val: String(G.VEHICLES.length), pag: () => this.pagCatalogo() },
      { t: 'Ripara', ico: 'chiave', act: (M) => dillo(M, G.ripara()) },
      { t: 'Raddrizza', ico: 'raddrizza', d: 'Dritto e fermo, dov\'è.', act: (M) => dillo(M, G.raddrizza()) },
      tune() ? { t: 'Elabora al massimo', ico: 'turbina', d: 'Tutto al livello più alto, NOS compreso.', act: (M) => dillo(M, G.elabora(true)) } : null,
      tune() ? { t: 'Riporta di serie', ico: 'motore', act: (M) => dillo(M, G.elabora(false)) } : null,
      this.si('NOS sempre pieno', 'nos', 'Solo dove è montato.'), this.si('Indistruttibile', 'ferro', 'Il veicolo che guidi non prende danni.'),
    ] };
  }
  pagCatalogo() {
    const G = this.G, gr = [['Auto', (v) => !v.two && !v.boat && !v.plane && !v.big && !v.siren], ['Furgoni, camion e autobus', (v) => v.big && !v.siren && !v.plane], ['Emergenza', (v) => v.siren], ['Moto e scooter', (v) => v.two && !v.bici], ['Biciclette', (v) => v.bici], ['Barche e idrovolante', (v) => v.boat || (v.plane && !v.air)], ['Aerei', (v) => v.air && !v.heli], ['Elicotteri', (v) => v.heli]];
    return { t: 'Fai comparire', voci: () => { const L = [
      { t: 'Colore', opt: { l: [[-1, 'Di serie'], ...COLN.map((n, i) => [i, n])], get: () => this.colore, set: (v) => { this.colore = v; } }, d: '' }, { t: 'Come arriva', opt: { l: [[false, 'Davanti a te'], [true, 'Ci sali subito']], get: () => this.sali, set: (v) => { this.sali = v; } }, d: 'Barche e idrovolante compaiono nel mare più vicino.' }];
      for (const [t, f] of gr) { const V = G.VEHICLES.map((v, i) => [v, i]).filter(([v]) => f(v)); if (!V.length) continue; L.push({ tit: t }); for (const [v, i] of V) L.push({ t: v.n, sub: v.d, act: (M) => { const no = G.veicolo(i, this.colore < 0 ? null : G.PAINT[this.colore], this.sali); if (no) M.nota(no); else { M.chiudi(); G.flash(v.n + (this.sali ? '' : ' è qui')); } } }); }
      return L; } };
  }
  pagPersona() {
    const G = this.G;
    return { t: 'Personaggio', voci: () => [
      { t: 'Salute e giubbotto pieni', ico: 'cuore', act: (M) => { G.hero.hp = 100; G.hero.armor = 100; M.nota('Salute e giubbotto pieni'); } }, this.si('Invincibile', 'inv', ''), this.si('Fiato infinito', 'fiato', 'In corsa e a nuoto.'),
      { tit: 'Armi' }, { t: 'Tutte le armi', ico: 'mira', act: (M) => { for (const k of G.ORDER) { if (k === 'fist') continue; const A = G.ARMS[k]; G.ARM.inv[k] = A.max || 1; if (A.clip) G.ARM.clip[k] = A.clip; } M.nota('Tutte le armi, colpi al massimo'); } }, this.si('Colpi infiniti', 'colpi', 'Caricatore sempre pieno.'),
      { tit: 'Soldi: ' + Math.round(G.partita().money).toLocaleString('it-IT', { useGrouping: 'always' }) + ' €' }, ...[1000, 10000].map((v) => ({ t: '+ ' + (v / 1000 + '.000') + ' €', ico: 'soldi', act: (M) => { G.soldi(v); M.testa(); M.disegna(); } })), { t: 'Azzera i soldi', ico: 'cestino', ko: 1, conf: { t: 'Azzerare i soldi?', d: 'Garage, case e armi restano.', si: 'Azzera' }, act: (M) => { G.partita().money = 0; M.testa(); M.disegna(); } },
    ] };
  }
  setTempo(v) { const D = this.G.DN; this.tempo = v; D.speed = v === 'fermo' ? 0 : v === 'veloce' ? 0.5 : 1 / 60; }
  setTraffico(k) { const T = this.G.traffic, meno = k < this.trafK; this.trafK = k; T.K = k; T.nearT = 0; if (meno) this.G.vuotaTraffico(); }   // T.K moltiplica le auto volute (js/traffic.js, scan). nearT: si riconta prima di rimettere auto, se no «Niente» ne rifaceva subito quante prima
  setPedoni(k) { const C = this.G.crowd; if (this.pedMax === undefined) this.pedMax = C.MAX; this.pedK = k; C.MAX = Math.round(this.pedMax * k); if (k < 1 && this.on) C.clear(); }
  pagMondo() {
    const G = this.G, D = G.DN, hm = (h) => String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60 + 0.01)).padStart(2, '0'), quanto = (L) => L.map((v) => [v, v === 1 ? 'Normale' : v ? v * 100 + '%' : 'Niente']);
    return { t: 'Mondo', voci: () => [
      { t: 'Ora del giorno', bar: { a: 0, b: 23.75, p: 0.25, get: () => D.hour, set: (v) => { D.hour = v; if (!this.tempo) this.setTempo('normale'); G.ST.ridisegna = true; }, f: hm }, d: 'Vale subito, anche in pausa.' },
      { t: 'Scorrere del tempo', opt: { l: [['fermo', 'Fermo'], ['normale', 'Normale'], ['veloce', 'Veloce']], get: () => this.tempo || 'normale', set: (v) => this.setTempo(v) }, d: 'Normale: un\'ora al minuto. Veloce: ogni due secondi.' },
      { t: 'Rallentatore', opt: { l: [[1, 'No'], [0.5, 'Metà'], [0.25, 'Un quarto']], get: () => this.lento, set: (v) => { this.lento = v; } }, d: 'Per guardare urti e animazioni.' },
      { t: 'Traffico', opt: { l: quanto([0, 0.5, 1, 1.5, 2]), get: () => this.trafK, set: (v) => this.setTraffico(v) }, d: 'Mai più di 60 auto.' }, { t: 'Pedoni', opt: { l: quanto([0, 0.25, 0.5, 1]), get: () => this.pedK, set: (v) => this.setPedoni(v) } },
      { t: 'Togli i veicoli vicini', ico: 'cestino', d: 'Entro 60 metri. I tuoi restano.', act: (M) => M.nota(G.vuotaVeicoli(60) + ' veicoli tolti') },
      { t: 'Fai arrivare l\'ambulanza', ico: 'sirena', d: 'Serve il traffico acceso.', act: (M) => { const no = G.ambulanza(); if (no) M.nota(no); else { M.chiudi(); G.flash('L\'ambulanza sta arrivando'); } } },
      { t: 'Rifai vedere i consigli', ico: 'copia', act: (M) => { G.partita().tips.length = 0; M.nota('I consigli ricompariranno'); } },
    ] };
  }

  // ---------------- camera libera: si vola senza veicolo; il giocatore resta fermo dov'è finché non si torna (o lo si chiama lì)
  camInizio() {
    const G = this.G, c = G.camera, d = c.getWorldDirection(new THREE.Vector3()); G.sosta(); this.cam = { x: c.position.x, y: c.position.y, z: c.position.z, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(clamp(d.y, -1, 1)), v: this.vel ?? 1, p: [c.position.x, c.position.z], suolo: 0 }; this.joy = [0, 0]; this.vert = 0; this.kd = {};
    document.body.classList.add('libera'); this.sopra(); }
  camFine(resta) { const G = this.G, [x, z] = G.qui(); this.cam = null; document.body.classList.remove('libera'); G.$('#libera').classList.add('hide'); if (!resta) this.attesa = { x, z, t: 0, fn: () => G.rientra() }; }
  camera(dt) {
    const C = this.cam, G = this.G, K = this.kd, s = Math.sin(C.yaw), c = Math.cos(C.yaw), cp = Math.cos(C.pitch), sp = Math.sin(C.pitch);
    const P = G.pad(); if (P && dt) { C.yaw -= P.gx * dt * 2.6; C.pitch = clamp(C.pitch - P.gy * dt * 1.9, -1.5, 1.5); }
    const av = ((K.KeyW || K.ArrowUp) ? 1 : 0) - ((K.KeyS || K.ArrowDown) ? 1 : 0) - this.joy[1] - (P ? P.ly : 0), la = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0) + this.joy[0] + (P ? P.lx : 0), su = ((K.KeyE || K.Space) ? 1 : 0) - (K.KeyQ ? 1 : 0) + this.vert + (P ? P.forza('alza') - P.forza('abbassa') : 0), v = VEL[C.v] * (K.ShiftLeft || K.ShiftRight ? 3 : 1) * dt;
    C.x += (s * cp * av - c * la) * v; C.z += (c * cp * av + s * la) * v; C.y += (sp * av + su) * v;
    const m = G.meta; C.x = clamp(C.x, m.x0 + 20, m.x0 + m.ntx * m.tile - 20); C.z = clamp(C.z, m.z0 + 20, m.z0 + m.ntz * m.tile - 20); C.suolo = G.world.groundAt(C.x, C.z); C.y = clamp(C.y, Math.max(0.2, C.suolo + 0.4), 1500);
    C.p[0] = C.x; C.p[1] = C.z; const cam = G.camera; cam.position.set(C.x, C.y, C.z); cam.lookAt(C.x + s * cp, C.y + sp, C.z + c * cp); if (cam.fov !== 60) { cam.fov = 60; cam.updateProjectionMatrix(); }
    if ((C.t = (C.t || 0) - dt) <= 0) { C.t = 0.3; this.info(); }
  }
  tasto(k, giu) { if (!this.cam) return false; if (giu && k === 'KeyR') { this.velocita(1); return true; } if (giu && k === 'Enter') { this.vieni(); return true; } if (!/^(Key[WASDEQ]|Arrow|Space|Shift)/.test(k)) return false; this.kd[k] = giu; return true; }
  velocita(d) { const C = this.cam; C.v = this.vel = (C.v + d + VEL.length) % VEL.length; this.info(); }
  vieni() { const C = this.cam; if (!C) return; this.vai({ x: C.x, z: C.z, a: C.yaw, n: 'Qui' }, this.G.ST.mode === 'foot' ? 'piedi' : 'auto'); }
  info() { const C = this.cam, G = this.G; if (!C || !this.sv) return; const t = VEL[C.v] + ' m/s'; if (this.sv.textContent !== t) this.sv.textContent = t; const i = `x ${C.x.toFixed(0)}  z ${C.z.toFixed(0)}  quota ${C.y.toFixed(0)} m\n${this.dove(C.x, C.z)}` + (G.pad() ? `\nLevette per volare e guardare · ${['alza', 'abbassa'].map((a) => G.pad().scritta(a, 'camera').testo).join(' ')} su e giù · ${['prec', 'succ'].map((a) => G.pad().scritta(a, 'camera').testo).join(' ')} velocità · ${G.pad().scritta('vieni', 'camera').testo} vieni qui · ${G.pad().scritta('fine', 'camera').testo} torna al gioco` : G.isTouch ? '' : '\nWASD vola · E Q su e giù · Maiusc veloce · R velocità · Invio vieni qui · Esc menu'); if (this.lbi.textContent !== i) this.lbi.textContent = i; }
  sopra() {   // i comandi della camera sopra lo schermo: a sinistra ci si muove, altrove si guarda
    const G = this.G, L = G.$('#libera'); L.classList.remove('hide');
    if (!this.sv) {
      const b = (id, h, fn) => { const q = el('button'); q.id = id; q.innerHTML = h; q.addEventListener('pointerdown', (e) => e.stopPropagation()); if (fn) q.addEventListener('click', fn); L.appendChild(q); return q; };
      this.lbi = el('div'); this.lbi.id = 'lbInfo'; L.appendChild(this.lbi); b('lbEsci', 'Torna al gioco', () => this.camFine()); b('lbQui', 'Vieni qui', () => this.vieni()); this.sv = b('lbVel', '', () => this.velocita(1));
      for (const [id, n, v] of [['lbSu', 'su', 1], ['lbGiu', 'giu', -1]]) { const q = b(id, icona(n)); q.addEventListener('pointerdown', () => { this.vert = v; q.classList.add('on'); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) q.addEventListener(e, () => { this.vert = 0; q.classList.remove('on'); }); }
      const J = el('div'), k = el('i'); J.id = 'lbJ'; J.appendChild(k); L.appendChild(J); const D = new Map();
      L.addEventListener('pointerdown', (e) => { L.setPointerCapture(e.pointerId); const q = J.getBoundingClientRect(), s = e.pointerType === 'touch' && e.clientX < innerWidth * 0.38 && e.clientY > innerHeight * 0.3; D.set(e.pointerId, { x: e.clientX, y: e.clientY, s, cx: q.left + q.width / 2, cy: q.top + q.height / 2 }); });
      L.addEventListener('pointermove', (e) => { const q = D.get(e.pointerId), C = this.cam; if (!q || !C) return;
        if (q.s) { let dx = (e.clientX - q.x) / 50, dy = (e.clientY - q.y) / 50; const l = Math.max(1, Math.hypot(dx, dy)); dx /= l; dy /= l; this.joy = [dx, dy]; k.style.transform = `translate(${dx * 36}px,${dy * 36}px)`; return; }
        C.yaw -= (e.clientX - q.x) * 0.005; C.pitch = clamp(C.pitch - (e.clientY - q.y) * 0.004, -1.5, 1.5); q.x = e.clientX; q.y = e.clientY; });
      const via = (e) => { const q = D.get(e.pointerId); if (!q) return; D.delete(e.pointerId); if (q.s) { this.joy = [0, 0]; k.style.transform = ''; } }; L.addEventListener('pointerup', via); L.addEventListener('pointercancel', via);
      L.addEventListener('wheel', (e) => { const C = this.cam; if (C && Math.abs(e.deltaY) > 2) { C.v = this.vel = clamp(C.v + (e.deltaY < 0 ? 1 : -1), 0, VEL.length - 1); this.info(); } }, { passive: true });
    }
    this.info();
  }
  // via tutto dallo schermo (per le schermate); il primo tocco o tasto lo rimette, e non fa altro
  nudo(v) {
    document.body.classList.toggle('nudo', v); if (this._nu) { this._nu(); this._nu = null; } if (!v) return;
    const f = (e) => { if (e.type === 'keydown' && /^(Shift|Control|Alt|Meta|Print)/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); if (e.type !== 'pointerdown') setTimeout(() => this.nudo(false), 0); }, E = ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown'];
    const t = setTimeout(() => { for (const n of E) addEventListener(n, f, { capture: true, passive: false }); }, 350); this._nu = () => { clearTimeout(t); for (const n of E) removeEventListener(n, f, { capture: true }); };
  }

  // ---------------- dati sullo schermo e linee degli ingombri
  setDiag(v) { this.diag = v; this.dt = 0; this.G.$('#diag').classList.toggle('hide', !v); }
  testoPos() { const G = this.G, c = this.cam, [x, z] = c ? [c.x, c.z] : G.qui(), y = c ? c.y : G.ST.mode === 'foot' ? G.hero.y : G.car.y, [la, ln] = G.LL(x, z), r = G.world.nearestRoad(x, z, 40, true); return { x, y, z, la, ln, via: r ? r.name : '', dir: verso(G.guarda()) }; }
  scriviDiag() {
    const G = this.G, p = this.testoPos(), I = G.renderer.info, W = G.world, v = G.VEHICLES[G.NOW().veh], D = G.NOW().dmg, f = this.fr || G.fps(), foot = G.ST.mode === 'foot', n = this.G.contati();
    const L = [`${f.toFixed(0)} fps · ${(1000 / Math.max(1, f)).toFixed(1)} ms · ${G.V}`, `${(n.tri / 1000).toFixed(0)}k triangoli · ${n.calls} draw`, `${I.memory.geometries} geometrie · ${I.memory.textures} trame`, `riquadri ${W.tiles.size} · in arrivo ${W.pending() + W.buildQueue.length}`, `x ${p.x.toFixed(1)}  z ${p.z.toFixed(1)}  quota ${p.y.toFixed(1)}`, `${p.la.toFixed(6)}, ${p.ln.toFixed(6)}`, p.via || '—', p.dir,
      foot ? `a piedi ${(G.hero.speed * 3.6).toFixed(0)} km/h` : `${v.n} ${(G.car.kmh || 0).toFixed(0)} km/h` + (D ? ` · salute ${Math.round(D.hp)}` : ''), `auto ${G.traffic.cars.length} · pedoni ${G.crowd.peds.length}`, ...(this.reg ? [`scatti ${this.reg.lunghi.length}` + (this.reg.lunghi.length ? ` · ultimo ${Math.round(this.reg.lunghi[this.reg.lunghi.length - 1].raw)} ms` : '')] : [])];
    const E = G.$('#diag'); while (E.children.length < L.length) E.appendChild(el('span')); L.forEach((t, i) => { if (E.children[i].textContent !== t) E.children[i].textContent = t; });
  }
  setReg(v) { if (!!v === !!this.reg) return; if (v) this.reg = new Scatti(this.G); else { this.reg.spegni(); this.regV = this.reg; this.reg = null; } }
  setLinee(v) {
    if (!v) { if (this.linee) { this.G.scene.remove(this.linee); this.linee.geometry.dispose(); this.linee.material.dispose(); this.linee = null; } return; } if (this.linee) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9000 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9000 * 3), 3));
    this.linee = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.9, fog: false, toneMapped: false })); this.linee.frustumCulled = false; this.linee.renderOrder = 99; this.G.scene.add(this.linee); this.lt = 0;
  }
  rifaiLinee() {   // giallo palazzi e muri pieni, azzurro cerchi (pali, alberi, veicoli), rosso muretti e parapetti
    const G = this.G, c = this.cam, [x, z] = c ? [c.x, c.z] : G.qui(), W = G.world, g = this.linee.geometry, P = g.attributes.position.array, C = g.attributes.color.array; let n = 0;
    const seg = (ax, ay, az, bx, by, bz, k) => { if (n > 8996) return; P.set([ax, ay, az, bx, by, bz], n * 3); C.set([...k, ...k], n * 3); n += 2; }, GI = [1, 0.78, 0.1], AZ = [0.35, 0.75, 1], RO = [1, 0.3, 0.2];
    const muro = (ax, az, bx, bz, y0, y1, k) => { seg(ax, y0, az, bx, y0, bz, k); seg(ax, y1, az, bx, y1, bz, k); seg(ax, y0, az, ax, y1, az, k); };
    for (const o of W.nearColliders(x, z, 45)) {
      if (o.r) { for (let i = 0, m = o.r.length; i < m; i += 2) { const j = (i + 2) % m, b = o.y0 ?? W.groundAt(o.r[i], o.r[i + 1]); muro(o.r[i], o.r[i + 1], o.r[j], o.r[j + 1], b + 0.1, b + 2.2, GI); } }
      else if (o.c) { const [cx, cz, r] = o.c, b = o.y0 ?? W.surfaceAt(cx, cz), N = r > 1 ? 14 : 8; for (let i = 0; i < N; i++) { const u = i / N * Math.PI * 2, w = (i + 1) / N * Math.PI * 2; muro(cx + Math.sin(u) * r, cz + Math.cos(u) * r, cx + Math.sin(w) * r, cz + Math.cos(w) * r, b + 0.1, b + 1.2, AZ); } }
      else if (o.seg) { const s = o.seg, b = o.y ?? W.groundAt(s[0], s[1]); muro(s[0], s[1], s[2], s[3], b + 0.1, b + 1, RO); }
    }
    g.setDrawRange(0, n); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  }
  esporta() { const o = { tipo: 'albisola-gt', v: 1, quando: new Date().toISOString().slice(0, 16), dati: {} }; for (const k of ['albgt.save', 'albgt.opt', REPK, POSTIK]) { const v = leggi(k, null); if (v !== null) o.dati[k] = v; } return JSON.stringify(o); }
  importa(t) {
    let o; try { o = JSON.parse(t); } catch (e) { return 'Il testo non è un salvataggio completo'; } const S = o && o.tipo === 'albisola-gt' && o.dati && o.dati['albgt.save']; if (!S || S.v !== 1 || typeof S.st !== 'object' || !Number.isFinite(S.money)) return 'Il testo non è un salvataggio di Albisola GT';
    this.G.nonSalvare(); for (const k of ['albgt.save', 'albgt.opt', REPK, POSTIK]) if (o.dati[k] && typeof o.dati[k] === 'object') scrivi(k, o.dati[k]); location.reload(); return '';
  }
  async svuotaCache(M) {   // riscarica programma e stile saltando le copie del browser, poi ricarica (partita salva)
    M.nota('Riscarico il gioco…'); this.G.salva(); try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) { /* non ci sono */ }
    const L = [location.pathname, ...new Set(performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin) && !/\/data\/t\//.test(u)))]; for (let i = 0; i < L.length; i += 8) await Promise.all(L.slice(i, i + 8).map((u) => fetch(u, { cache: 'reload' }).catch(() => {}))); location.reload();
  }
  async setMateriali(v) {
    if (!v) { scrivi(MATK, false); this.ril.spegni(); return; } if (!this.ril.puo()) { this.G.flash('Serve la qualità Alta'); return; }
    const ok = await this.ril.accendi(); scrivi(MATK, ok); if (!ok) this.G.flash('Materiali non scaricati'); this.G.ST.ridisegna = true;
  }
  pagDiag() {
    const G = this.G, area = (D, v, ro) => { const t = el('textarea'); t.value = v; t.readOnly = !!ro; t.rows = 4; t.style.cssText = 'width:100%;resize:none;border:0;border-radius:5px;padding:8px;font:12px/1.4 var(--cifre);background:var(--smalto);color:var(--notte);user-select:text;-webkit-user-select:text'; t.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); t.blur(); } }); D.append(t); return t; };
    return { t: 'Dati e prove', voci: () => [
      { t: 'Dati sullo schermo', opt: { l: [[false, 'No'], [true, 'Sì']], get: () => this.diag, set: (v) => this.setDiag(v) }, d: 'Fotogrammi, triangoli, posizione, velocità.' }, { t: 'Linee d\'urto', opt: { l: [[false, 'No'], [true, 'Sì']], get: () => !!this.linee, set: (v) => this.setLinee(v) }, d: 'Entro 45 metri. Giallo: palazzi. Azzurro: pali, alberi, veicoli. Rosso: muretti.' },
      { t: 'Registratore di scatti', opt: { l: [[false, 'No'], [true, 'Sì']], get: () => !!this.reg, set: (v) => { scrivi(SCATTIK, !!v); this.setReg(v); } }, d: 'Segna i fotogrammi in ritardo degli ultimi cinque minuti, e perché. Poi copia il resoconto.' },
      { t: 'Copia il resoconto degli scatti', ico: 'copia', d: 'Computer, fluidità, cause. Niente di personale.', act: async (M) => { const R = this.reg || this.regV; if (!R) { M.nota('Prima accendi il registratore e gioca'); return; } M.nota(await copia(R.testo()) ? 'Resoconto copiato' : 'Copia non riuscita'); }, det: (D) => { const R = this.reg || this.regV; D.append(el('h3', '', 'Resoconto degli scatti'), el('p', '', R ? '' : 'Il registratore è spento.')); if (R) area(D, R.testo(), true).rows = 14; } },
      { t: 'Vai a piazza Dante', ico: 'mappa', act: () => this.vai({ x: -14, z: 800, a: Math.atan2(-12, -20), n: 'Piazza Dante' }, 'piedi') },
      { t: 'Prova di consumo', ico: 'orologio', d: 'Circa sei minuti da sola: città, lungomare, ora di punta, volo, piazza Dante. Poi copi il resoconto.', conf: { t: 'Iniziare la prova?', d: 'Circa sei minuti senza toccare lo schermo, staccato dal caricatore. Finisce da sola. La partita resta com\'è.', si: 'Inizia', k: '' }, act: (M) => { const P = new Consumo(this, copia, (t) => scrivi(PROVAK, t)), no = P.via(); if (no) M.nota(no); else this.prova = P; } },
      { t: 'Prova di volo', ico: 'orologio', d: 'Circa due minuti da sola: aereo basso, picchiata, caccia, elicottero di notte. Poi copi il resoconto.', conf: { t: 'Iniziare la prova?', d: 'Circa due minuti senza toccare lo schermo, staccato dal caricatore. Finisce da sola. La partita resta com\'è.', si: 'Inizia', k: '' }, act: (M) => { const P = new Consumo(this, copia, (t) => scrivi(PROVAK, t), true), no = P.via(); if (no) M.nota(no); else this.prova = P; } },
      ...(leggi(PROVAK, '') ? [{ t: 'Copia l\'ultima prova', ico: 'copia', act: async (M) => M.nota(await copia(leggi(PROVAK, '')) ? 'Resoconto copiato' : 'Copia non riuscita'), det: (D) => { area(D, leggi(PROVAK, ''), true).rows = 14; } }] : []),
      ...(leggi('albgt.disegno', []).length ? [{ t: 'Copia i guasti del disegno', ico: 'copia', d: 'Quando la città non si vedeva e il gioco l\'ha rifatta. Mandami questo elenco.', act: async (M) => M.nota(await copia(G.V + '\n' + navigator.userAgent + '\n' + JSON.stringify(leggi('albgt.disegno', []))) ? 'Elenco copiato' : 'Copia non riuscita') }] : []),
      ...(leggi('albgt.scocche', []).length ? [{ t: 'Copia le auto rimaste senza carrozzeria', ico: 'copia', d: 'Il gioco le ha rifatte. Mandami questo elenco.', act: async (M) => M.nota(await copia(G.V + '\n' + JSON.stringify(leggi('albgt.scocche', []))) ? 'Elenco copiato' : 'Copia non riuscita') }] : []),
      { t: 'Copia posizione', ico: 'copia', d: 'Coordinate, via e direzione.', act: async (M) => { const p = this.testoPos(); M.nota(await copia(`${p.la.toFixed(6)}, ${p.ln.toFixed(6)} (x ${p.x.toFixed(1)}, z ${p.z.toFixed(1)}, quota ${p.y.toFixed(1)} m${p.via ? ', ' + p.via : ''}, guardo a ${p.dir}, ${G.V})`) ? 'Posizione copiata' : 'Copia non riuscita'); } },
      { t: 'Ricarica questo riquadro', ico: 'raddrizza', d: 'Ricostruisce il pezzo di città dove sei.', act: (M) => { const [x, z] = this.cam ? [this.cam.x, this.cam.z] : G.qui(), t = G.world.tileAt(x, z); if (!t) { M.nota('Nessun riquadro caricato qui'); return; } G.world.unload(t.k); if (!this.cam) this.attesa = { x, z, t: 0, fn: () => G.rientra() }; M.chiudi(); G.flash('Riquadro ' + t.k.replace('_', ', ') + ' ricaricato'); } },
      { t: 'Svuota la cache e ricarica', ico: 'cestino', conf: { t: 'Riscaricare il gioco?', d: 'Partita, opzioni e segnalazioni restano. Serve la rete.', si: 'Riscarica', k: '' }, act: (M) => this.svuotaCache(M) },
      { tit: 'Salvataggio' }, { t: 'Esporta', ico: 'avanti', det: (D) => { G.salva(); D.append(el('h3', '', 'Esporta'), el('p', '', 'Partita, opzioni, segnalazioni e posti.')); area(D, this.esporta(), true); }, az: [{ t: 'Copia il testo', act: async (M) => M.nota(await copia(this.esporta()) ? 'Salvataggio copiato' : 'Copia non riuscita') }] },
      { t: 'Importa', ico: 'indietro', det: (D) => { D.append(el('h3', '', 'Importa'), el('p', '', 'Prende il posto della partita di adesso.')); this.ta = area(D, ''); this.ta.placeholder = 'Incolla qui'; }, az: [{ t: 'Importa e ricarica', act: (M) => { const no = this.importa(this.ta.value.trim()); if (no) M.nota(no); } }] },
    ] };
  }

  // ---------------- pagina d'ingresso
  pagina(M) {
    this.M = M; const G = this.G;
    return { t: 'Sviluppatore', voci: () => [
      { t: 'Teletrasporto', ico: 'mappa', d: 'Luoghi, negozi, case, gare e ogni via. Anche dalla mappa grande' + (M.mezzo ? '.' : ' (T).'), pag: () => this.pagTele() }, { t: 'Segnalazioni', ico: 'segnale', val: String(this.segnalazioni().length), d: 'Segna un errore dove sei e copia l\'elenco.', pag: () => this.pagSegnala() },
      { t: 'Veicoli', ico: 'auto', d: 'Fai comparire, ripara, rendi indistruttibile.', pag: () => this.pagVeicoli() }, { t: 'Personaggio', ico: 'cuore', d: 'Salute, armi, fiato, soldi.', pag: () => this.pagPersona() }, { t: 'Mondo', ico: 'orologio', d: 'Ora, rallentatore, traffico, pedoni.', pag: () => this.pagMondo() },
      { t: this.cam ? 'Torna al gioco dalla camera' : 'Camera libera', ico: 'camera', d: '«Vieni qui» porta il personaggio dov\'è la camera.', act: () => { if (this.cam) this.camFine(); else this.camInizio(); M.chiudi(); } },
      { t: 'Nascondi l\'interfaccia', ico: 'dietro', d: 'Un tocco o un tasto la rimette.', act: () => { M.chiudi(); this.nudo(true); } },
      { t: 'Dati e prove', ico: 'statistiche', d: 'Fotogrammi, scatti, linee d\'urto, cache, salvataggio.', pag: () => this.pagDiag() },
    ], fondo: () => ({ t: 'Esci dalla modalità sviluppatore', ico: 'chiudi', d: 'Segnalazioni e posti salvati restano.', act: () => { G.dev(false); M.rifai('partita'); M.nota('Modalità sviluppatore spenta'); } }) };
  }
}
