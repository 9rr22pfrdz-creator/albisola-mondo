// Partita e interfaccia: salvataggio, statistiche, soldi, nomi delle zone, messaggi d'aiuto.
// Tutto resta nel browser (localStorage); niente dati mandati fuori.
const KEY = 'albgt.save';
const blank = () => ({ v: 1, money: 0, t: 0, car: null, hero: null, st: { car: 0, foot: 0, swim: 0, vmax: 0, jumps: 0, smash: 0, splash: 0, exits: 0, air: 0, stolen: 0, peds: 0, ko: 0, deaths: 0, shots: 0, downed: 0, blasts: 0 }, zones: [], tips: [], hp: 100, armor: 0 });
export function newGame() { return blank(); }
export function loadGame() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { const n = blank(); return Object.assign(n, s, { st: Object.assign(n.st, s.st || {}) }); } } catch (e) { /* salvataggio rovinato: partita nuova */ }
  return null;
}
export function saveGame(g) { try { localStorage.setItem(KEY, JSON.stringify(g)); return true; } catch (e) { return false; } }
export function clearGame() { try { localStorage.removeItem(KEY); } catch (e) { /* niente */ } }

// zona in cui ci si trova: la frazione o il quartiere più vicino entro il suo raggio, altrimenti il paese più vicino.
// zones = [{ n, x, z, r }] con r 0 città/paese, 1 quartiere, 2 frazione (tools/build_zones.py)
const RAD = [1e9, 650, 420];
export function zoneAt(zones, x, z) {
  let town = null, dt = 1e18, small = null, ds = 1e18;
  for (const q of zones) {
    const d = Math.hypot(q.x - x, q.z - z);
    if (q.r === 0) { if (d < dt) { dt = d; town = q; } } else if (d < RAD[q.r] && d < ds) { ds = d; small = q; }
  }
  if (!town && !small) return null;
  // in pieno centro del paese vince il paese (un quartiere vicino non lo scavalca se il centro è più vicino)
  if (small && town && dt < ds * 0.8) small = null;
  return { name: (small || town).n, town: town && small && town.n !== small.n ? town.n : '' };
}

const km = (m) => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(m < 10000 ? 2 : 1).replace('.', ',') + ' km';
export function fmtTime(s) { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`; }
export function fmtMoney(v) { return '€ ' + Math.round(v).toLocaleString('it-IT'); }
export function statRows(g, nZones) {
  const s = g.st;
  return [
    ['Tempo di gioco', fmtTime(g.t)], ['Soldi', fmtMoney(g.money)],
    ['Strada in auto', km(s.car)], ['Strada a piedi', km(s.foot)], ['A nuoto', km(s.swim)],
    ['Velocità massima', Math.round(s.vmax) + ' km/h'], ['Volo più lungo in auto', s.air.toFixed(1).replace('.', ',') + ' s'],
    ['Salti', String(s.jumps)], ['Oggetti abbattuti', String(s.smash)], ['Auto finite in mare', String(s.splash)],
    ['Volte sceso dall\'auto', String(s.exits)], ['Veicoli presi', String(s.stolen || 0)], ['Pedoni investiti', String(s.peds || 0)], ['Pedoni stesi a pugni', String(s.ko || 0)], ['Colpi sparati', String(s.shots || 0)], ['Esplosivi lanciati', String(s.blasts || 0)], ['Pedoni abbattuti con le armi', String(s.downed || 0)], ['Ricoveri al pronto soccorso', String(s.deaths || 0)], ['Zone visitate', g.zones.length + (nZones ? ' su ' + nZones : '')],
  ];
}

// riquadro d'aiuto in alto a sinistra: un messaggio alla volta, in coda; quelli "una volta sola" restano segnati nella partita
export class Help {
  constructor(el, game) { this.el = el; this.g = game; this.q = []; this.t = 0; this.cur = null; }
  tip(id, text, secs = 7) {
    if (id) { if (this.g.tips.includes(id) || this.q.some(m => m.id === id) || (this.cur && this.cur.id === id)) return false; }
    this.q.push({ id, text, secs }); return true;
  }
  clear() { this.q.length = 0; this.t = 0; this.cur = null; this.el.classList.remove('show'); }
  update(dt) {
    if (this.cur) { this.t -= dt; if (this.t <= 0) { this.cur = null; this.el.classList.remove('show'); this.t = -0.6; } return; }
    if (this.t < 0) { this.t += dt; return; }
    const m = this.q.shift(); if (!m) return;
    this.cur = m; this.t = m.secs; this.el.textContent = m.text; this.el.classList.add('show');
    if (m.id) this.g.tips.push(m.id);
  }
}

// scritta grande in basso a destra (zona, veicolo): compare, resta, svanisce
export class Banner {
  constructor(el) { this.el = el; this.t = 0; }
  show(big, small = '', secs = 4) { this.el.innerHTML = ''; const b = document.createElement('b'); b.textContent = big; this.el.appendChild(b); if (small) { const s = document.createElement('span'); s.textContent = small; this.el.appendChild(s); } this.el.classList.add('show'); this.t = secs; }
  update(dt) { if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.el.classList.remove('show'); } }
}
