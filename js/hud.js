// Partita e interfaccia: salvataggio, statistiche, soldi, nomi delle zone, messaggi d'aiuto.
// Tutto resta nel browser (localStorage); niente dati mandati fuori.
import { icona, NOMI } from './icone.js?v=gt102';
const KEY = 'albgt.save';
const blank = () => ({ v: 1, money: 0, t: 0, car: null, hero: null, st: { car: 0, foot: 0, swim: 0, vmax: 0, jumps: 0, smash: 0, splash: 0, exits: 0, air: 0, stolen: 0, peds: 0, ko: 0, deaths: 0, shots: 0, downed: 0, blasts: 0, meals: 0, robbed: 0, shops: 0, clothes: 0, killed: 0, rescues: 0 }, zones: [], tips: [], hp: 100, armor: 0 });
export function newGame() { return blank(); }
export function loadGame() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { const n = blank(); return Object.assign(n, s, { st: Object.assign(n.st, s.st || {}) }); } } catch (e) { /* salvataggio rovinato: partita nuova */ }
  return null;
}
export function saveGame(g) { try { localStorage.setItem(KEY, JSON.stringify(g)); return true; } catch (e) { return false; } }
export function clearGame() { try { localStorage.removeItem(KEY); for (const k of Object.keys(localStorage)) if (k.startsWith('albgt.fant.')) localStorage.removeItem(k); } catch (e) { /* niente */ } }

// zona in cui ci si trova (gt63): il quartiere o la frazione che contiene il punto, dentro il comune che lo contiene (confini veri);
// fuori da tutti, il comune. zones = [{ n, x, z, r, c, p }]: r 0 comune, 1 quartiere, 2 frazione; p i poligoni (tools/build_zones.py).
// Una frazione può stare dentro un quartiere (la Darsena nel Centro): vale la più piccola; oltre il bordo dei confini vale il comune col confine più vicino
function inZone(q, x, z) {
  const b = q._b || (q._b = q.p.map((p) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return [x0, z0, x1, z1]; }));
  for (let k = 0; k < b.length; k++) {
    if (x < b[k][0] || z < b[k][1] || x > b[k][2] || z > b[k][3]) continue;
    const p = q.p[k]; let c = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
    if (c) return true;
  }
  return false;
}
export function zoneAt(zones, x, z) {
  let town = null, small = null;
  for (const q of zones) if ((q.r === 0 ? !town : !small || q.r > small.r) && inZone(q, x, z)) { if (q.r === 0) town = q; else small = q; }
  if (!town) { let d = Infinity; for (const q of zones) if (q.r === 0) for (const p of q.p) for (let i = 0; i < p.length; i += 2) { const e = Math.hypot(p[i] - x, p[i + 1] - z); if (e < d) { d = e; town = q; } } }
  if (!town) return null;
  return { name: (small || town).n, town: small && small.n !== town.n ? town.n : '' };
}

const km = (m) => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(m < 10000 ? 2 : 1).replace('.', ',') + ' km';
export function fmtTime(s) { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`; }
export const euro = (v) => Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' }) + ' €';   // sempre col punto delle migliaia
export function fmtMoney(v) { return '€ ' + Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' }); }
export function statRows(g, nZones, X = {}) {
  const s = g.st, a = g.act || {}, n1 = (v) => (+v || 0).toFixed(1).replace('.', ',');
  const fmtR = (t) => { const m = Math.floor(t / 60), r = t - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ','); };
  const races = (X.races || []).map((r) => [r.n, a.best && a.best[r.id] ? fmtR(a.best[r.id]) : '—']);
  return [
    ['Tempo di gioco', fmtTime(g.t)], ['Soldi', fmtMoney(g.money)],
    ['Gare vinte', (X.races ? Object.keys(a.wins || {}).length + ' su ' + X.races.length : '') + ((a.won || 0) > Object.keys(a.wins || {}).length ? ' · ' + a.won + ' vittorie in tutto' : '')], ...races,
    ['Salti unici', (a.jumps || []).length + (X.jumps ? ' su ' + X.jumps : '')], ['Ceramiche nascoste', (a.cer ? a.cer.split(',').length : 0) + (X.cer ? ' su ' + X.cer : '')],
    ['Salto più lungo', n1(s.jumpD) + ' m'], ['Salto più alto', n1(s.jumpH) + ' m'], ['Impennata più lunga', n1(s.whT) + ' s · ' + Math.round(s.whD || 0) + ' m'], ['Derapata più lunga', n1(s.drift) + ' s'],
    ['Acrobazie pagate', String(s.stunts || 0)], ['Giri in volo', String(s.flips || 0)], ['Guadagni da acrobazie', fmtMoney(s.stuntMoney || 0)], ['Guadagni dalle gare', fmtMoney(a.raceMoney || 0)],
    ['Veicoli consegnati al Ricettatore', String(a.nOrd || 0) + ' · ' + fmtMoney(a.ordMoney || 0)],
    ['Strada in auto', km(s.car)], ['Strada a piedi', km(s.foot)], ['A nuoto', km(s.swim)],
    ['In barca', km((s.seaKm || 0) * 1000) + ' · ' + (s.boats || 0) + ' barche prese'], ['In volo', km((s.flyKm || 0) * 1000) + ' · ' + (s.flights || 0) + ' decolli, ' + (s.lands || 0) + ' atterraggi'],
    ['Quota più alta', Math.round(s.flyH || 0) + ' m'], ['Velocità in volo', Math.round(s.flyV || 0) + ' km/h'], ['Lanci col paracadute', String(s.paraN || 0)], ['Caduta libera più lunga', Math.round(s.cadH || 0) + ' m'],
    ['Velocità massima', Math.round(s.vmax) + ' km/h'], ['Volo più lungo in auto', s.air.toFixed(1).replace('.', ',') + ' s'],
    ['Salti a piedi', String(s.jumps)], ['Oggetti abbattuti', String(s.smash)], ['Auto finite in mare', String(s.splash)],
    ['Veicoli comprati dai concessionari', String(s.vbuy || 0)], ['Veicoli venduti ai concessionari', String(s.vsold || 0)],
    ['Volte sceso dall\'auto', String(s.exits)], ['Veicoli presi', String(s.stolen || 0)], ['Pedoni investiti', String(s.peds || 0)], ['Pedoni stesi a pugni', String(s.ko || 0)], ['Colpi sparati', String(s.shots || 0)], ['Esplosivi lanciati', String(s.blasts || 0)], ['Pedoni abbattuti con le armi', String(s.downed || 0)], ['Pedoni uccisi', String(s.killed || 0)], ['Interventi dell\'ambulanza', String(s.rescues || 0)], ['Passanti rapinati', String(s.robbed || 0)], ['Negozi rapinati', String(s.shops || 0)], ['Ricoveri al pronto soccorso', String(s.deaths || 0)], ['Pasti e consumazioni', String(s.meals || 0)], ['Capi di vestiario comprati', String(s.clothes || 0)], ['Case comprate', String(s.homes || 0)], ['Notti dormite', String(s.sleeps || 0)], ['Zone visitate', g.zones.length + (nZones ? ' su ' + nZones : '')],
  ];
}

// riquadro dei consigli: un messaggio alla volta, in coda; quelli "una volta sola" restano segnati nella partita.
// hold(m): un messaggio che ora non va (per esempio quelli sulla guida dentro un negozio) aspetta in coda, e se è già sullo
// schermo torna in coda. o.ok(): il messaggio vale solo finché è vero (vicino a quella porta, con quel menu aperto, in quel
// negozio): se smette di valere esce dalla coda o dallo schermo e, se non è rimasto in vista almeno 3 s, non conta come visto (tornerà
// quando servirà di nuovo).
// o.first: passa davanti a tutti, anche a quello sullo schermo (quello del menu appena aperto)
// (gt66) {contesto_azione} diventa il tasto del controller (help.tasto, js/main.js)
// (gt58) [nome] nel testo diventa l'icona di quel pulsante (js/icone.js). Sul telefono (max: quante lettere ci stanno) un consiglio
// lungo si divide alle frasi in pagine, una dopo l'altra, così non copre mai la strada né gli altri riquadri
const PER_SEC = 17;   // lettere al secondo, a leggere con calma guidando
export function pagine(t, max) {
  if (!max || t.length <= max) return [t];
  const P = [], fr = t.match(/[^.;!?]+[.;!?]*\s*/g) || [t]; let c = '';
  const metti = (q) => { if (c && (c + q).trim().length > max) { P.push(c.trim()); c = ''; } c += q; };
  for (const f of fr) if (f.trim().length <= max) metti(f); else for (const w of f.split(/(?<=\s)/)) metti(w);   // una frase troppo lunga si divide fra le parole
  if (c.trim()) P.push(c.trim());
  return P;
}
export class Help {
  constructor(el, game) { this.el = el; this.g = game; this.q = []; this.t = 0; this.cur = null; this.hold = null; this.max = null; }
  tip(id, text, secs = 7, o = null) {
    if (id) { if (this.g.tips.includes(id) || this.q.some(m => m.id === id) || (this.cur && this.cur.id === id)) return false; }
    const m = { id, text, secs: Math.min(secs, Math.max(4.5, text.length / PER_SEC + 3)), ok: o && o.ok };   // (gt73) i testi corti restano meno
    if (o && o.first) { if (this.cur) { const c = this.cur; this.unseen(c); this.q.unshift(c); this.cur = null; this.t = 0; } this.q.unshift(m); }   // subito: quello sullo schermo torna in coda
    else this.q.push(m);
    return true;
  }
  clear() { this.q.length = 0; this.t = 0; this.cur = null; this.el.classList.remove('show'); }
  unseen(m) { const k = this.g.tips.indexOf(m.id); if (k >= 0) this.g.tips.splice(k, 1); }
  pagina(m) {
    const t = m.pp[m.pg], n = m.pp.length; this.t = n > 1 ? Math.max(4, t.length / PER_SEC, m.secs * t.length / m.text.length) : m.secs;
    this.el.innerHTML = t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/\[([a-z]+)\]/g, (a, k) => (NOMI.includes(k) ? icona(k) : a)).replace(/\{(\w+)\}/g, (a, k) => (this.tasto && this.tasto(k)) || a) + (n > 1 ? `<small>${m.pg + 1} di ${n}</small>` : '');
    this.el.classList.add('show');
  }
  update(dt) {
    const H = this.hold; if (this.cur) this.cur.vt += dt;   // vt: da quanto è in vista
    for (let i = this.q.length - 1; i >= 0; i--) if (this.q[i].ok && !this.q[i].ok()) this.q.splice(i, 1);   // fuori contesto: via
    if (this.cur && this.cur.ok && !this.cur.ok()) { if (this.cur.vt < 3) this.unseen(this.cur); this.cur = null; this.el.classList.remove('show'); this.t = -0.3; }
    if (this.cur && H && H(this.cur)) { const m = this.cur; this.unseen(m); this.q.unshift(m); this.t = 0; }   // torna in coda
    if (this.cur) {
      this.t -= dt; if (this.t > 0) return;
      if (++this.cur.pg < this.cur.pp.length && !this.q.includes(this.cur)) { this.pagina(this.cur); return; }
      this.cur = null; this.el.classList.remove('show'); this.t = -0.6; return;
    }
    if (this.t < 0) { this.t += dt; return; }
    const i = H ? this.q.findIndex((q) => !H(q)) : 0; if (i < 0) return;
    const m = this.q.splice(i, 1)[0]; if (!m) return;
    m.pp = pagine(m.text, this.max ? this.max() : 0); m.pg = 0; m.vt = 0; this.cur = m; this.pagina(m);
    if (m.id) this.g.tips.push(m.id);
  }
}

// scritta grande (zona, veicolo): compare, resta, svanisce
export class Banner {
  constructor(el) { this.el = el; this.t = 0; }
  show(big, small = '', secs = 4) { this.el.innerHTML = ''; const b = document.createElement('b'); b.textContent = big; this.el.appendChild(b); if (small) { const s = document.createElement('span'); s.textContent = small; this.el.appendChild(s); } this.el.classList.add('show'); this.t = secs; }
  update(dt) { if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.el.classList.remove('show'); } }
}
