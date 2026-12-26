// Sfide (gt71): l'unico aggancio fra il gioco e le sfide (autovelox, fantasma, anelli, lanci, tuta). main.js chiama update e atterrato;
// ogni sfida è un modulo per conto suo. Qui stanno le regole che valgono per tutte: una alla volta, la proposta che si accetta o si
// lascia scadere mentre ci si muove, i dati salvati, i punti sulla mappa, la pagina «Sfide» del menu. Dati: data/sfide.json (tools/sfide.mjs).
//
// Un modulo: static ramo (nome in G.sfide e in data/sfide.json), static base (valori di partenza salvati), static pronta (finché è false
// non si vede da nessuna parte), constructor(H, D); se li ha: update(dt, S), poi(), info(q), blips(), pagina(), obiettivo(), atterrato(f, S),
// smetti(perché). Il suo ramo salvato è this.R. I segni luminosi si creano nel costruttore (js/segni.js).
import { Velox } from './velox.js?v=gt70';
import { Fantasma } from './fantasma.js?v=gt70';
import { Anelli } from './anelli.js?v=gt70';
import { Lanci } from './lanci.js?v=gt70';
import { Tuta } from './tuta.js?v=gt70';

const MODULI = [['velox', Velox], ['fantasma', Fantasma], ['anelli', Anelli], ['lanci', Lanci], ['tuta', Tuta]];
const PAUSA = 60;         // secondi prima che una proposta già vista possa tornare
const SALTO = 45;         // metri in un fotogramma: è un teletrasporto (o il pronto soccorso), non un movimento
export const POI_SFIDE = new Set(['gara', 'velox', 'anelli', 'lanci']);   // quelli che il filtro della mappa conta come sfide
export const FILTRI = [['', 'Tutto'], ['sfide', 'Solo le sfide'], ['senza', 'Senza le sfide']];
export const PRONTE = new Set(MODULI.filter(([, M]) => M.pronta).map(([n]) => n));   // le sfide che funzionano già: le altre non compaiono
const oggetto = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

export class Sfide {
  constructor(H, D) {
    const G = H.G; this.H = H; this.L = []; this.attiva = null; this.viste = new Map(); this.px = null; this.t = 0;
    if (!oggetto(G.sfide)) G.sfide = {};
    for (const [n, M] of MODULI) {
      const b = JSON.parse(JSON.stringify(M.base || {})), v = G.sfide[M.ramo], r = G.sfide[M.ramo] = Object.assign(b, oggetto(v) ? v : {}), m = new M(H, (D && D[M.ramo]) || null, this); m.R = r; m.pronta = !!M.pronta; this[n] = m; this.L.push(m);
    }
  }
  // ---------- una alla volta
  inizia(m) { if (this.attiva || this.H.ACT().busy()) return false; this.attiva = m; return true; }
  finisci(m) { if (this.attiva !== m) return; this.attiva = null; this.H.ACT().tabellone(null); }
  smetti(perche) { const m = this.attiva; this.ritira(); if (m) { if (m.smetti) m.smetti(perche); this.finisci(m); } }
  // ---------- proposta: { id, t, s, btn, secs, x, z, raggio, si(), no() }. Chi l'ha vista non se la rivede subito, né finché resta lì
  proponi(o) {
    const S = this.S, A = this.H.ACT(); if (!S || !S.can || this.attiva || A.busy() || A.ext) return false;
    if (!this.libera(o.id)) return false;
    const fine = (t, f) => () => { const q = this.viste.get(o.id); if (q) q.t = t ?? this.t; if (f) f(); };   // chi accetta può riprovare appena torna; chi la lascia andare aspetta
    if (!A.proponi({ id: o.id, t: o.t, s: o.s, btn: o.btn, secs: o.secs || 6, si: fine(-1e9, o.si), no: fine(null, o.no) })) return false;
    this.viste.set(o.id, { t: this.t, x: o.x ?? S.x, z: o.z ?? S.z, r: o.raggio || 60, dentro: true }); return true;
  }
  ritira(id) { this.H.ACT().ritira(id); }
  libera(id) { const v = this.viste.get(id); return !v || !v.dentro && this.t - v.t >= PAUSA; }   // (gt71 aria) se adesso la proposta tornerebbe: finché no, il suo segno non si accende
  // ---------- ogni fotogramma
  update(dt, S) {
    this.t += dt; this.S = S; S.salto = this.px !== null && Math.hypot(S.x - this.px, S.z - this.pz) > SALTO; this.px = S.x; this.pz = S.z;
    if (S.salto) this.smetti('Sei finito altrove'); else if (S.dead && !this.morto) this.smetti('Sei finito al pronto soccorso'); this.morto = S.dead;
    if (this.viste.size) for (const v of this.viste.values()) if (v.dentro && Math.hypot(S.x - v.x, S.z - v.z) > v.r) v.dentro = false;
    for (const m of this.L) if (m.update) m.update(dt, S);
  }
  // arrivati a terra (o in acqua) dopo un lancio, anche male: main la chiama una volta sola
  atterrato(f, S) { this.S = S; for (const m of this.L) if (m.atterrato) m.atterrato(f, S); }
  // ---------- mappe: il filtro vale per la mappa grande, la minimappa e il menu
  poi() { const L = []; for (const m of this.L) if (m.poi) for (const q of m.poi()) { q.m = m; L.push(q); } return L; }
  info(q) { return q.m && q.m.info ? q.m.info(q) : []; }
  blips() { return this.attiva && this.attiva.blips ? this.attiva.blips() : []; }
  get filtro() { const f = this.H.OPT.mappaF; return FILTRI.some((q) => q[0] === f) ? f : ''; }
  set filtro(v) { this.H.OPT.mappaF = v; this.H.saveOpt(); }
  passa(q) { const f = this.filtro; return !f || POI_SFIDE.has(q.k) === (f === 'sfide'); }
  // ---------- menu
  pronta(n) { return !n || !!(this[n] && this[n].pronta); }
  pagine() { return this.L.filter((m) => m.pagina).map((m) => m.pagina()).filter(Boolean); }
  obiettivo() { const m = this.attiva; return m && m.obiettivo ? m.obiettivo() : null; }
}
