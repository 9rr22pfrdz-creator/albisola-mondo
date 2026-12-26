// Comandi della modalità foto (gt71): una fila di pastiglie in basso, la regolazione scelta sopra, lo scatto a destra. Mentre si inquadra
// spariscono tutti; mentre si regola resta solo il cursore. Le stesse voci per dita, mouse, tastiera (frecce) e controller (croce).
import { CORNICI, anteprima } from './fotocornici.js?v=gt70';
import { FILTRI } from './fotolab.js?v=gt70';
import { icona } from './icone.js?v=gt70';

const el = (t, c, p, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; if (p) p.appendChild(e); return e; }, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const MINI = [78, 52];

export class Pannello {
  constructor(F) {
    this.F = F; this.foto = { x: 0, y: 0, w: innerWidth, h: innerHeight }; this.t = 0; this.viaT = 0; this.aiutoT = 0; this.volte = 0; const R = this.R = el('div'); R.id = 'foto'; R.className = 'hide'; document.body.appendChild(R);
    this.cor = el('canvas', 'fCor', R); this.vetro = el('div', 'fVetro', R); this.mira = el('div', 'fMira', R); this.oriz = el('div', 'fOriz', R); this.lam = el('div', 'fLampo', R);
    const su = el('div', 'fSu fUi', R), b = (c, ico, t, f, p) => { const q = el('button', 'fTondo ' + c, p, icona(ico)); q.type = 'button'; q.setAttribute('aria-label', t); q.title = t; q.onclick = f; return q; };
    b('fEsci', 'chiudi', 'Torna al gioco', () => F.chiudi(), su); this.aiuto = el('div', 'fAiuto', su); b('fRim', 'raddrizza', 'Tutto come prima', () => F.rimetti(), su); b('fNudo', 'dietro', 'Nascondi i comandi', () => this.nudo(true), su);
    const giu = this.giu = el('div', 'fGiu fUi', R); this.reg = el('div', 'fReg', giu); this.fila = el('div', 'fVoci', giu);
    this.sc = el('button', 'fScatto fUi', R, '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle class="q" cx="50" cy="50" r="45" pathLength="100"/></svg><i></i>'); this.sc.type = 'button'; this.sc.setAttribute('aria-label', 'Scatta'); this.sc.onclick = () => F.scatta();
    this.not = el('div', 'fNota', R); this.st = el('button', 'fStampa', R); this.st.type = 'button'; this.st.onclick = () => this.apriScheda(); this.sch = el('div', 'fScheda hide', R); this.pill = F.voci.map((v, i) => { const p = el('button', 'fVoce', this.fila, '<small></small><b></b>'); p.type = 'button'; p.firstChild.textContent = v.t; p.onclick = () => this.voce(i); return p; });
    this.gesti();
  }
  apri() { const H = this.F.H; this.R.className = H.isTouch ? 'tocco' : ''; this.spoglio = false; this.scheda = false; this.sch.classList.add('hide'); this.aiutoT = this.volte++ < 3 ? 11 : 5; this.mezzo = ''; this.usaMezzo(H.CMD().pad ? 'pad' : H.isTouch ? 'dita' : 'tasti'); this.incornicia(); this.tutto(); this.viaT = 0; this.nuova = 3; }
  chiudi() { this.R.classList.add('hide'); this.presa = null; this.P.clear(); if (this.scheda) this.posa(); }
  tutto() { this.voce(this.F.voce, true); this.incornicia(); }
  usaMezzo(m) {
    if (this.mezzo === m) return; if (this.mezzo) this.aiutoT = Math.max(this.aiutoT, 5); this.mezzo = m; this.R.dataset.mezzo = m; const J = this.F.H.JOY, d = (...a) => a.map((x) => J.corta(x, 'foto')).join('');
    this.aiuto.innerHTML = m === 'pad' ? `<span>${J.disegno('L')} sposta</span><span>${J.disegno('R')} gira</span><span>${d('abbassa', 'alza')} giù e su</span><span>${d('zoomMeno', 'zoomPiu')} zoom</span><span>${d('scatta')} scatta</span><span>${d('nascondi')} nascondi</span>`
      : m === 'dita' ? '<span>Un dito gira</span><span>Due avvicinano, spostano, inclinano</span><span>Un tocco mette a fuoco</span>' : '<span>Trascina: gira</span><span>Tasto destro: sposta</span><span>Rotella: avvicina</span><span><i class="tasto">WASD</i> <i class="tasto">Q</i> <i class="tasto">E</i> muovi</span><span>Clic: fuoco</span><span><i class="tasto">Spazio</i> scatta</span><span><i class="tasto">H</i> nascondi</span>';
  }

  // ---------- voci
  c() { return this.F.voci[this.F.voce]; }
  voce(i, forza) {
    const F = this.F, V = F.voci; if (V[i].se && !V[i].se()) i = 0; const nuova = F.voce !== i; F.voce = i; if (!nuova && !forza) return; const v = V[i]; this.reg.innerHTML = ''; this.reg.dataset.k = v.id; this.corsa = this.scelte = this.sN = null;
    if (v.tipo === 'corsa') {
      const c = this.corsa = el('div', 'fCorsa' + (v.cielo ? ' cielo' : ''), this.reg, '<div><u></u><i></i><b></b></div>'); this.val = el('output', '', this.reg); if (v.base !== undefined && v.min < v.base) c.querySelector('u').style.left = (v.base - v.min) / (v.max - v.min) * 100 + '%'; else c.querySelector('u').remove();
      let id = null, t0 = 0; const da = (e) => { const r = c.firstChild.getBoundingClientRect(); let k = clamp((e.clientX - r.left) / r.width, 0, 1), x = v.min + k * (v.max - v.min); if (v.base !== undefined && v.min < v.base && Math.abs(x - v.base) < (v.max - v.min) * 0.018) x = v.base; if (v.passo) x = Math.round(x / v.passo) * v.passo; this.metti(v, v.gira ? Math.min(x, v.max - 0.01) : x); };
      c.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); if (e.timeStamp - t0 < 340) { this.torna(v); t0 = 0; return; } t0 = e.timeStamp; id = e.pointerId; try { c.setPointerCapture(id); } catch (x) { /* già lasciato */ } this.presa = v; da(e); }; c.onpointermove = (e) => { if (e.pointerId === id) da(e); }; c.onpointerup = c.onpointercancel = (e) => { if (e.pointerId === id) { id = null; this.presa = null; if (v.dopoTutto) v.dopoTutto(); } };
    } else {
      const c = el('div', 'fScelte' + (v.foto ? ' foto' : v.forme ? ' forme' : ''), this.reg); this.scelte = v.L.map((q, k) => { const p = el('button', '', c); p.type = 'button'; if (v.foto) { const m = el('canvas', '', p); m.width = MINI[0] * 2; m.height = MINI[1] * 2; } if (v.forme) { const a = q.ar || 1.78, s = 25, m = el('i', q.m ? 'carta' : '', p); m.style.width = (a >= 1 ? s * Math.min(1, a / 1.5) + (a > 2 ? 7 : 0) : s * a * 0.95) + 'px'; m.style.height = (a >= 1 ? s * Math.min(1.5, 1.35) / a : s * 1.05) * (a > 1 && a < 1.2 ? 0.78 : 1) + 'px'; } el('span', '', p).textContent = q.t; p.onclick = () => this.metti(v, k); return p; }); if (v.foto) F.miniature = false;
    }
    this.valori(); const p = this.pill[i]; if (p.offsetParent) this.fila.scrollTo({ left: p.offsetLeft - (this.fila.clientWidth - p.offsetWidth) / 2, behavior: forza ? 'auto' : 'smooth' });
  }
  metti(v, x) { const F = this.F; if (F.lavoro) return; v.set(x); if (v.dopo) v.dopo(x); F.sporco = true; this.valori(); }
  torna(v) { if (this.F.lavoro) return; if (v.torna) v.torna(); else if (v.base !== undefined) v.set(v.base); if (v.dopo) v.dopo(); this.F.sporco = true; this.valori(); }
  // frecce e croce: su e giù cambiano voce, destra e sinistra il valore (tenute, scorrono)
  scorri(d) { const V = this.F.voci; let i = this.F.voce; for (let k = 0; k < V.length; k++) { i = (i + d + V.length) % V.length; if (!V[i].se || V[i].se()) break; } this.mostrati(); this.voce(i); }
  passo(d) { const v = this.c(); this.mostrati(); if (v.tipo === 'scelte') { this.metti(v, (v.get() + d + v.L.length) % v.L.length); return; } this.sposta(v, v.id === 'ora' ? d / 6 : d * (v.max - v.min) / 50, true); }
  tieni(q, dt, k) { const v = this.c(); if (v.tipo === 'corsa') { this.sposta(v, q * (v.max - v.min) * dt * (0.12 + 0.55 * k * k)); this.tiene = 0.3; } }
  sposta(v, d, scatto) { let x = v.get() + d; const era = v.get(); if (v.gira) x = (x + v.max) % v.max; else x = clamp(x, v.min, v.max); if (scatto && v.base !== undefined && (era - v.base) * (x - v.base) < 0) x = v.base; if (scatto && Math.abs(x - v.base) < (v.max - v.min) * 0.004) x = v.base; this.metti(v, x); }
  valori() {
    const V = this.F.voci; for (let i = 0; i < V.length; i++) { const v = V[i], p = this.pill[i], c = !v.se || v.se(), t = v.tipo === 'corsa' ? v.fmt(v.get()) : v.L[v.get()].t; if (p.hidden === c) p.hidden = !c; if (p.lastChild.textContent !== t) p.lastChild.textContent = t; p.classList.toggle('on', i === this.F.voce); p.classList.toggle('mod', v.base !== undefined ? Math.abs(v.get() - v.base) > 1e-3 && !(v.id === 'forza') : v.tipo === 'scelte' && v.get() > 0); }
    const v = this.c(); if (this.corsa && v.tipo === 'corsa') { const k = (v.get() - v.min) / (v.max - v.min) * 100, b = this.corsa.querySelector('b'), i = this.corsa.querySelector('i'), z = v.base !== undefined && v.min < v.base ? (v.base - v.min) / (v.max - v.min) * 100 : 0; b.style.left = k + '%'; i.style.left = Math.min(k, z) + '%'; i.style.width = Math.abs(k - z) + '%'; const t = v.fmt(v.get()); if (this.val.textContent !== t) this.val.textContent = t; }
    if (this.scelte && v.L) { const n = v.get(); this.scelte.forEach((p, k) => p.classList.toggle('on', k === n)); const p = this.scelte[n], s = p.parentNode; if (this.sN !== p) { s.scrollTo({ left: p.offsetLeft - (s.clientWidth - p.offsetWidth) / 2, behavior: this.sN ? 'smooth' : 'auto' }); this.sN = p; } }
  }
  // i filtri si scelgono guardando la propria foto, non un nome
  vuoleMini(F) { return !F.miniature && F.fermoT > 0.18 && F.n >= 6 && this.c().foto && !this.spoglio; }
  miniature(lab, F) {
    if (!this.vuoleMini(F)) return; F.miniature = true; const r = lab.r, pr = r.getPixelRatio(), w = MINI[0] * 2, h = MINI[1] * 2, D = r.domElement, col = Math.max(1, Math.floor(D.width / w)), T = F.tono(), q = this.foto, W = innerWidth, H = innerHeight; let a = q.w, b = q.w * MINI[1] / MINI[0]; if (b > q.h) { b = q.h; a = b * MINI[0] / MINI[1]; } a *= 0.8; b *= 0.8;
    const t = { x: (q.x + (q.w - a) / 2) / W, y: 1 - (q.y + (q.h + b) / 2) / H, w: a / W, h: b / H }; this.scelte.forEach((p, k) => { const x = k % col * w, y = Math.floor(k / col) * h; r.setViewport(x / pr, y / pr, w / pr, h / pr); lab.sviluppa({ ...T, filtro: { ...FILTRI[k], grana: 0 }, k: 1 }, null, lab.media, t, t, MINI); });
    this.scelte.forEach((p, k) => { const x = k % col * w, y = Math.floor(k / col) * h; p.firstChild.getContext('2d').drawImage(D, x, D.height - y - h, w, h, 0, 0, w, h); }); r.setViewport(0, 0, W, H);
  }
  incornicia() { const C = CORNICI[this.F.T.cornice]; this.foto = anteprima(this.cor, C, innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1), innerHeight < 480 ? 8 : 26, this.F.info()).foto; this.F.sporco = true; this.F.miniature = false; if (this.sN) this.valori(); }

  // ---------- quando si vedono: niente mentre si inquadra, solo il cursore mentre si regola
  tempo(dt) {
    const F = this.F, C = this.R.classList; if (this.tiene > 0) this.tiene -= dt; const reg = !!this.presa || this.tiene > 0; if (this.nuova > 0) this.nuova--; if (F.mosso && !reg && !this.nuova || this.P.size && this.gesto) this.viaT = 0.45; else if (this.viaT > 0) this.viaT -= dt;
    C.toggle('via', this.viaT > 0 || this.spoglio); C.toggle('regola', reg); const o = F.C.roll && F.mosso ? 1 : 0; this.oriz.classList.toggle('on', !!o || (reg && this.c().id === 'inclina')); if (this.aiutoT > 0 && !this.viaT) this.aiutoT -= dt; this.aiuto.classList.toggle('on', this.aiutoT > 0);
    if ((this.t += dt) > 0.12) { this.t = 0; if (!this.spoglio && this.viaT <= 0) this.valori(); if (this.oraS !== F.ora) { this.oraS = F.ora; if (CORNICI[F.T.cornice].testo) this.incornicia(); F.miniature = false; } } if (this.stT > 0 && (this.stT -= dt) <= 0) this.st.classList.remove('on'); if (this.notT > 0 && (this.notT -= dt) <= 0) this.not.classList.remove('on');
  }
  mostrati() { if (this.spoglio) this.nudo(false); }
  nudo(on) { this.spoglio = on; if (on) this.nota(this.mezzo === 'dita' ? 'Tocca per rivedere i comandi' : this.mezzo === 'pad' ? this.F.H.JOY.corta('nascondi', 'foto') + ' per rivedere i comandi' : '<i class="tasto">H</i> per rivedere i comandi', 1.6); }
  nota(t, s = 3.5) { this.not.innerHTML = t; this.not.classList.add('on'); this.notT = s; }
  progresso(v) { this.sc.classList.toggle('lavora', v > 0); this.sc.querySelector('.q').style.strokeDashoffset = 100 - v * 100; }
  lampo() { const l = this.lam; l.classList.remove('on'); void l.offsetWidth; l.classList.add('on'); }

  // ---------- la foto fatta. Computer: il file si salva da solo e resta una stampa nell'angolo. Telefono: la foto grande, da condividere o tenere premuta
  mostra(b, nome, w, h) {
    if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(b); this.b = b; this.nome = nome; this.mis = w + ' × ' + h; if (this.F.H.isTouch) { this.apriScheda(); return; }
    this.salva(); this.st.innerHTML = ''; const i = el('img', '', this.st); i.src = this.url; i.alt = ''; el('span', '', this.st, `<b>Salvata</b>${this.mis}`); this.st.classList.add('on'); this.stT = 6;
  }
  salva() { const a = el('a', '', document.body); a.href = this.url; a.download = this.nome; a.click(); a.remove(); }
  apriScheda() {
    if (!this.url) return; const S = this.sch; S.innerHTML = ''; S.classList.remove('hide'); this.scheda = true; this.st.classList.remove('on'); this.P.clear(); const i = el('img', '', S); i.src = this.url; i.alt = 'La foto scattata'; const g = el('div', 'fAzioni', S); el('small', '', g, this.mis);
    let f = null; try { f = new File([this.b], this.nome, { type: 'image/jpeg' }); if (!(navigator.canShare && navigator.canShare({ files: [f] }))) f = null; } catch (e) { f = null; } const b = (t, c, fn) => { const q = el('button', 'gbtn ' + c, g); q.type = 'button'; q.textContent = t; q.onclick = fn; return q; };
    if (f && this.F.H.isTouch) b('Condividi o salva', '', () => { navigator.share({ files: [f] }).catch((e) => { if (e && e.name !== 'AbortError') this.nota('Tieni premuta la foto per salvarla'); }); }); b(f && this.F.H.isTouch ? 'Scarica' : 'Salva', f && this.F.H.isTouch ? 'b2' : '', () => this.salva()); b('Continua', 'b2', () => this.posa()); if (this.F.H.isTouch) el('p', '', g, 'Oppure tieni premuta la foto.'); S.onclick = (e) => { if (e.target === S) this.posa(); };
  }
  posa() { this.scheda = false; this.sch.classList.add('hide'); this.sch.innerHTML = ''; }

  // ---------- dita e mouse sulla foto
  gesti() {
    const F = this.F, V = this.vetro, P = this.P = new Map(); let due = null, tasto = 0, corsa = 0, t0 = 0;
    const coppia = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), a: Math.atan2(b.y - a.y, b.x - a.x) }; }, metro = () => 2 * F.C.D * 12 / F.C.mm / innerHeight;
    V.addEventListener('contextmenu', (e) => e.preventDefault()); V.addEventListener('pointerdown', (e) => { e.preventDefault(); if (P.size >= 2 || F.lavoro) return; try { V.setPointerCapture(e.pointerId); } catch (x) { /* dito già alzato */ } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (e.pointerType === 'mouse') this.usaMezzo('tasti'); else this.usaMezzo('dita'); tasto = e.button; if (P.size === 1) { corsa = 0; t0 = e.timeStamp; this.gesto = false; } else { due = coppia(); due.giro = 0; corsa = 99; this.gesto = true; } });
    V.addEventListener('pointermove', (e) => {
      const q = P.get(e.pointerId); if (!q || F.lavoro) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
      if (P.size === 2) { const c = coppia(), m = metro(); F.sposta(-(c.x - due.x) * m, (c.y - due.y) * m); F.avanti(F.C.D * (1 - due.d / c.d)); let g = c.a - due.a; g = Math.atan2(Math.sin(g), Math.cos(g)); if (due.gira) F.inclina(-g); else { due.giro += g; if (Math.abs(due.giro) > 0.14) due.gira = true; } c.giro = due.giro; c.gira = due.gira; due = c; return; }   // si inclina solo dopo un giro deciso delle dita
      corsa += Math.abs(dx) + Math.abs(dy); if (corsa < 7 && !this.gesto) return; this.gesto = true; if (e.pointerType === 'mouse' && (tasto || e.shiftKey)) { const m = metro(); F.sposta(-dx * m, dy * m); return; } const k = 0.0054 * clamp(24 / F.C.mm, 0.14, 1.15); F.gira(-dx * k, -dy * k);
    });
    const su = (e) => { if (!P.delete(e.pointerId)) return; if (P.size) { corsa = 99; return; } F.dritta(); if (!this.gesto && e.type === 'pointerup' && corsa < 7 && e.timeStamp - t0 < 450 && !tasto) { if (this.spoglio) this.nudo(false); else this.puntaFuoco(e.clientX, e.clientY); } this.gesto = false; };
    for (const n of ['pointerup', 'pointercancel']) V.addEventListener(n, su); V.addEventListener('wheel', (e) => { e.preventDefault(); if (F.lavoro) return; const d = clamp(e.deltaY * (e.deltaMode ? 24 : 1), -160, 160); this.usaMezzo('tasti'); if (e.ctrlKey || e.shiftKey) F.zoom(Math.exp(-d * (e.ctrlKey ? 0.008 : 0.0022))); else F.avanti(F.C.D * (1 - Math.exp(d * 0.0014))); }, { passive: false });
    this.R.addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'IMG') e.preventDefault(); });
  }
  puntaFuoco(x, y) { const F = this.F, q = this.foto; if (x < q.x || y < q.y || x > q.x + q.w || y > q.y + q.h || !F.lab.f) return; const era = F.T.sfoca; F.mettiAFuoco(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); const m = this.mira; m.style.left = x + 'px'; m.style.top = y + 'px'; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); if (!era) this.voce(F.voci.findIndex((v) => v.id === 'sfoca')); this.valori(); }
}
