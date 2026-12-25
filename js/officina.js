// Schermata dell'officina (gt58): a sinistra le categorie con l'icona e le voci, in basso a destra il confronto prima/dopo con i numeri
// veri (js/tuning.js perfTune), in mezzo il veicolo sul ponte che cambia mentre si sceglie. Si usa col dito (primo tocco: si vede,
// secondo tocco o bottone giallo: si monta), col mouse, con la tastiera (frecce, Invio, Esc, Q/E categoria) e col controller.
// Chi la apre passa gli agganci al gioco (js/main.js):
//   { veh() il veicolo di VEHICLES, tune() l'elaborazione montata, spec0() la spec di serie, color(), money(), touch, pad() true col controller,
//     view(id) che voce si guarda (il veicolo si gira se il pezzo sta dietro),
//     services() → righe dell'officina, service(id, colore) fa un lavoro, buy(next, costo) → true se pagato, look(tune | null) anteprima,
//     paint(colore | null) anteprima della vernice, colors: [esadecimali], paintPrice, close(), click(k) suono, shift(sx, giù) inquadratura }
import { icona } from './icone.js?v=gt70';
import { catsOf, itemsOf, voceDi, TUNE_BY, choices, stageName, stMax, diPrima, perfTune, tunable, isStock } from './tuning.js?v=gt70';

const $ = (s) => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const euro = (v) => Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' }) + ' €', n1 = (v, d = 1) => v.toFixed(d).replace('.', ',');
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const hexOf = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');

// righe del confronto: nome, numero da scrivere, quanto è piena la barra (0..1), se è meglio un numero più basso
const ROWS = [
  { k: 'top', n: 'Velocità', f: (p) => p.top + ' km/h', q: (p) => p.top / 360 },
  { k: 't', n: (p) => '0-' + p.goal, f: (p) => (p.t >= 40 ? '—' : n1(p.t) + ' s'), q: (p) => (1.1 - 0.36 * Math.log(p.t * (100 / p.goal) ** 0.7)), low: true },
  { k: 'cv', n: 'Potenza', f: (p) => p.cv + ' cv', q: (p) => Math.sqrt(p.cv / 1250) },
  { k: 'g', n: 'Tenuta', f: (p) => n1(p.g, 2) + ' g', q: (p) => (p.g - 0.5) / 2.0 },
  { k: 'brk', n: 'Frenata', f: (p) => n1(p.brk) + ' m', q: (p) => (p.goal / 3.6) ** 2 / 2 / p.brk / 26, low: true },
  { k: 'nos', n: (p) => (p.ev ? 'Spunto' : 'NOS'), f: (p) => (p.nos ? n1(p.nos).replace(',0', '') + ' s' : 'no'), q: (p) => p.nos / 6.6 },
];

export class Officina {
  constructor(H) {
    this.H = H; this.open = false; this.cat = 0; this.sel = 0; this.id = null; this.opts = []; this.rows = []; this.pad = {}; this.rep = 0;
    $('#soX').innerHTML = icona('chiudi'); $('#soBack').innerHTML = icona('indietro');
    $('#soX').addEventListener('click', (e) => { e.preventDefault(); this.H.close(); });
    $('#soBack').addEventListener('click', (e) => { e.preventDefault(); this.back(); });
    $('#soGo').addEventListener('click', (e) => { e.preventDefault(); this.enter(); });
    addEventListener('resize', () => { if (this.open) this.frame(); });
    this.bars = ROWS.map((r) => { const d = el('div', 'soB'), a = el('span', 'n'), v = el('b'), t = el('i', 'bar'), b0 = el('u'), b1 = el('s'), m = el('em'); t.append(b0, b1, m); d.append(a, v, t); $('#soBars').appendChild(d); return { r, d, a, v, b0, b1, m, s: '' }; });
  }
  show(name) { this.open = true; this.name = name; this.cat = 0; this.id = null; this.sel = 0; $('#svPanel').classList.add('hide'); $('#so').classList.remove('hide'); this.render(); this.frame(); }
  hide() { if (!this.open) return; this.open = false; this.H.look(null); this.H.paint(null); this.H.view(null); $('#so').classList.add('hide'); this.H.shift(0, 0); }
  veil(on) { $('#so').classList.toggle('hide', on); if (!on) this.render(); }   // durante i lavori (schermo nero) il menu sparisce, poi torna
  // il veicolo sta nello spazio libero: a destra delle voci e sopra il confronto
  frame() { const a = $('#soMain').getBoundingClientRect(), b = $('#soCmp').getBoundingClientRect(); this.H.shift(a.right / innerWidth, b.height ? (innerHeight - b.top) / innerHeight : 0); }

  cats() { const v = this.H.veh(); return [{ id: 'srv', n: 'Lavori', ico: 'chiave' }, ...(tunable(v) ? catsOf(v, this.H.tune()) : [])]; }
  // le righe della pagina: [{ id, n, sub, right, dots, off }]
  list() {
    const c = this.cats()[this.cat], v = this.H.veh(), t = this.H.tune();
    if (c.id === 'srv') return this.H.services();
    return itemsOf(v, c.id, t).map((q) => {
      const l = t[q.id] || 0, on = q.of ? t[q.of] > 0 : l > 0, up = q.of ? [] : choices(v, t, q.id).filter((o) => o.cost > 0);
      return { id: q.id, n: q.n, sub: stageName(v, t, q.id), dots: q.st && Math.max(stMax(q, v), l) > 1 ? [l, Math.max(stMax(q, v), l)] : null, on, c: q.set && q.set[0][2] !== undefined && on ? (q.set.find((p) => p[0] === (t[q.id + 'S'] ?? q.def)) || [])[2] : undefined,
        right: up.length ? (up.length > 1 && q.st ? 'da ' : '') + euro(Math.min(...up.map((o) => o.cost))) : '' };
    });
  }
  render() {
    const H = this.H, C = this.cats(), v = H.veh(), t = H.tune(); this.cat = clamp(this.cat, 0, C.length - 1);
    $('#soName').textContent = this.name; $('#soVeh').textContent = v.n; $('#soMoney').textContent = euro(H.money());
    const R = $('#soCat'); if (R.dataset.k !== C.map((c) => c.n).join()) {
      R.dataset.k = C.map((c) => c.n).join(); R.textContent = '';
      C.forEach((c, i) => { const b = el('button'); b.innerHTML = icona(c.ico) + `<span>${c.n}</span>`; b.title = c.n; b.addEventListener('click', (e) => { e.preventDefault(); this.goCat(i); }); R.appendChild(b); });
    }
    [...R.children].forEach((b, i) => { const s = i === this.cat; b.classList.toggle('sel', s); if (s && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    const L = $('#soList'); L.textContent = ''; L.className = ''; L.scrollTop = 0; this.btn = [];
    const q = this.id && TUNE_BY[this.id] && voceDi(this.id, v), paint = this.id === 'paint';
    $('#soBack').classList.toggle('hide', !this.id); $('#soT').textContent = paint ? 'Vernice' : q ? q.n : C[this.cat].n;
    $('#soD').textContent = paint ? 'Il colore della carrozzeria. Le elaborazioni restano montate.' : q ? q.d + (diPrima(v, t, q.id) ? ' Il pezzo che hai su questo veicolo oggi non si monta più: se lo smonti non torna.' : '') : C[this.cat].id === 'srv' ? '' : isStock(t) ? 'Tutto di serie.' : t.pre && C[this.cat].id === 'mot' ? 'Motore elaborato prima dei limiti di oggi: tiene tutta la sua potenza.' : '';
    if (!this.id) {
      this.rows = this.list();
      this.rows.forEach((r, i) => {
        const b = el('button', 'soR' + (r.on ? ' on' : '')), a = el('span', 'tx'), s = el('small', '', r.sub || ''); b.disabled = !!r.off; if (r.ico) b.insertAdjacentHTML('beforeend', icona(r.ico));
        a.append(document.createTextNode(r.n), s); if (r.c) { const d = el('i', 'dot'); d.style.background = r.c; s.prepend(d); }
        if (r.dots) { const d = el('i', 'lv'); for (let k = 0; k < r.dots[1]; k++) d.appendChild(el('i', k < r.dots[0] ? 'f' : '')); s.appendChild(d); }
        b.append(a, el('b', r.plus ? 'plus' : '', r.right || '')); this.wire(b, i, true); L.appendChild(b); this.btn.push(b);
      });
      if (!this.rows[this.sel] || this.rows[this.sel].off) this.sel = Math.max(0, this.rows.findIndex((r) => !r.off));
    } else {
      this.opts = paint ? H.colors.map((c) => ({ c: hexOf(c), hex: c, on: c === H.color(), cost: c === H.color() ? 0 : H.paintPrice, n: '' })) : choices(v, t, this.id);
      const grid = this.opts.some((o) => o.c); L.className = grid ? 'grid' : '';
      this.opts.forEach((o, i) => {
        const b = el('button', (grid ? 'soC' : 'soR') + (o.on ? ' on' : ''));
        if (grid) { if (o.c) b.style.setProperty('--c', o.c); else b.classList.add('no'); b.title = o.n; if (o.on) b.innerHTML = icona('spunta'); }
        else b.append(el('span', 'tx', o.n), o.on ? el('b', 'ok', 'Montato') : el('b', o.cost < 0 ? 'plus' : '', o.cost < 0 ? '+ ' + euro(-o.cost) : o.cost ? euro(o.cost) : 'Gratis'));
        this.wire(b, i, false); L.appendChild(b); this.btn.push(b);
      });
      if (!this.opts[this.sel]) this.sel = 0;
    }
    this.tasti();
    this.mark();
  }
  tasti() {   // i tasti scritti sotto: si rifanno da soli se cambia chi comanda
    const H = this.H; if (!this.open) return;
    const hint = (L) => L.map(([k, t]) => `<kbd class="tasto">${k}</kbd> ${t}`).join(' ');   // col controller i suoi tasti
    $('#soHint').innerHTML = H.touch && !H.pad() ? '' : H.pad() ? (this.id ? [['conferma', 'monta'], ['indietro', 'indietro']] : [['prec succ', 'categoria'], ['conferma', 'apri'], ['indietro', 'esci']]).map(([k, t]) => k.split(' ').map(H.tasto).join(' ') + ' ' + t).join(' ')
      : hint(this.id ? [['↑↓', 'scegli'], ['Invio', 'monta'], ['Esc', 'indietro']] : [['↑↓', 'scegli'], ['←→', 'categoria'], ['Invio', 'apri'], ['Esc', 'esci']]);
  }
  // selezione: evidenzia la voce, mostra il pezzo sul veicolo e il confronto (niente si ricostruisce)
  mark() {
    this.btn.forEach((b, i) => b.classList.toggle('sel', i === this.sel)); const b = this.btn[this.sel]; if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
    const H = this.H, v = H.veh(), t = H.tune(), go = $('#soGo'), o = this.id ? this.opts[this.sel] : null;
    go.classList.toggle('hide', !o);
    if (o) {
      const short = o.cost - H.money();
      go.disabled = !!(o.on || o.lock || short > 0); go.textContent = o.on ? (this.id === 'paint' ? 'È già di questo colore' : (o.c ? o.n + ' · ' : '') + 'Montato') : o.lock ? 'Prima monta una bombola' : short > 0 ? 'Ti mancano ' + euro(short)
        : (o.c && o.n ? o.n + ' · ' : '') + (this.id === 'paint' ? 'Vernicia' : o.cost < 0 ? (o.next[this.id] ? 'Cambia' : 'Smonta') : 'Monta') + (o.cost < 0 ? ' · + ' + euro(-o.cost) : o.cost ? ' · ' + euro(o.cost) : ' · gratis');
    }
    if (this.id === 'paint') H.paint(o ? o.hex : null); else { H.paint(null); H.look(this.shown = o && o.next ? o.next : t); } H.view(this.id);
    if (!tunable(v)) { $('#soCmp').classList.add('hide'); return; } $('#soCmp').classList.remove('hide');
    const S0 = H.spec0(), A = perfTune(S0, t, v), Z = perfTune(S0, {}, v), B = o && o.next && !o.on ? perfTune(S0, o.next, v) : A;
    const ttl = B !== A ? 'Prima e dopo' : isStock(t) ? 'Di serie' : 'Com\'è adesso'; if ($('#soCT').textContent !== ttl) $('#soCT').textContent = ttl;
    for (const u of this.bars) {
      const { r } = u, q = (P) => (r.k === 'nos' && !P.nos ? 0 : clamp(r.q(P), 0.02, 1)), qa = q(A), qb = q(B), qz = q(Z), fa = r.f(A), fb = r.f(B), dir = fa === fb ? 0 : qb > qa ? 1 : -1;
      const n = typeof r.n === 'function' ? r.n(A) : r.n, s = [n, fa, fb, qa.toFixed(3), qb.toFixed(3)].join('|'); if (u.s === s) continue; u.s = s;
      u.a.textContent = n; u.v.textContent = ''; if (dir) { u.v.append(el('small', '', fa.replace(/ .*/, '')), document.createTextNode(fb)); } else u.v.textContent = fa;
      u.d.dataset.d = dir; const lo = Math.min(qa, qb), hi = Math.max(qa, qb);
      u.b0.style.transform = `scaleX(${(dir ? lo : qa).toFixed(4)})`; u.b1.style.left = (dir ? lo * 100 : qa * 100).toFixed(2) + '%'; u.b1.style.width = (dir ? (hi - lo) * 100 : 0).toFixed(2) + '%';
      u.m.style.left = (qz * 100).toFixed(2) + '%'; u.m.style.opacity = Math.abs(qz - qa) > 0.01 ? 1 : 0;
    }
  }
  wire(b, i, list) {
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && this.sel !== i && !b.disabled) { this.sel = i; this.mark(); } });
    b.addEventListener('click', (e) => { e.preventDefault(); if (this.sel !== i) { this.sel = i; if (!list) { this.H.click(0); this.mark(); return; } } this.enter(); });
  }
  goCat(i) { const n = this.cats().length; this.cat = (i + n) % n; this.id = null; this.sel = 0; this.H.click(0); this.render(); }
  step(d) {
    const n = this.btn.length; if (!n) return;
    for (let k = 1; k <= n; k++) { const i = (this.sel + d * k + n * 8) % n; if (!this.btn[i].disabled) { this.sel = i; break; } } this.H.click(0); this.mark();
  }
  back() { if (this.id) { const was = this.id; this.id = null; this.sel = Math.max(0, this.list().findIndex((r) => r.id === was)); this.H.click(0); this.render(); } else this.H.close(); }
  enter() {
    const H = this.H;
    if (!this.id) {
      const r = this.rows[this.sel]; if (!r || r.off) return;
      if (this.cats()[this.cat].id === 'srv' && r.id !== 'paint') { H.service(r.id); return; }
      this.id = r.id; H.click(1); const O = r.id === 'paint' ? null : choices(H.veh(), H.tune(), r.id); this.sel = O ? Math.max(0, O.findIndex((o) => o.on)) : Math.max(0, H.colors.indexOf(H.color())); this.render(); return;
    }
    const o = this.opts[this.sel]; if (!o || o.on || o.lock) return;
    if (this.id === 'paint') { H.service('paint', o.hex); return; }
    if (H.buy(o.next, o.cost)) this.render();
  }
  key(c) {
    const g = $('#soList').classList.contains('grid'), cols = g ? Math.max(1, Math.round($('#soList').clientWidth / ((this.btn[0] ? this.btn[0].offsetWidth : 50) + 8))) : 1;
    if (c === 'ArrowUp' || c === 'KeyW') this.step(-cols); else if (c === 'ArrowDown' || c === 'KeyS') this.step(cols);
    else if (c === 'ArrowLeft' || c === 'KeyA') { if (g) this.step(-1); else if (this.id) this.back(); else this.goCat(this.cat - 1); }
    else if (c === 'ArrowRight' || c === 'KeyD') { if (g) this.step(1); else if (!this.id) this.goCat(this.cat + 1); }
    else if (c === 'KeyQ') this.goCat(this.cat - 1); else if (c === 'KeyE' || c === 'Tab') this.goCat(this.cat + 1);
    else if (c === 'Enter' || c === 'Space') this.enter(); else if (c === 'Escape' || c === 'Backspace') this.back();
  }
}
