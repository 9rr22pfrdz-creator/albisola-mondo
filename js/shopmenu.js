// Menu dei negozi (gt46): un solo componente per tutti (armerie, bar, ristoranti, e quelli che verranno), sul pannello #svPanel
// delle officine (titolo, soldi, righe con prezzo e sottotitolo, righe spente, intestazione di sezione, suggerimento dei tasti).
// Il negozio passa una definizione:
//   { title, items() -> [{ id, t, sub, p, plus, off }], pick(it, M), back() -> true se ha gestito Esc (pagina indietro),
//     caption() -> intestazione, hint() -> suggerimento da tastiera, onClose(),
//     facoltativi: hover(it, M) la voce sotto il cursore (per farla vedere subito: anteprima), pal() -> { list: [{ c, n }], sel,
//     pick(i) } tavolozza di colori sotto le righe (←→ o tocco), key(code) -> true se ha usato il tasto }; nelle voci col: un
//     colore da mostrare (pallino), peek: il primo tocco la mette sotto il cursore (e la fa vedere), il secondo la sceglie
// pick può chiudere (M.hide()), cambiare pagina (M.sel = 0) o bloccare il menu per un po' (M.busy = secondi: un gesto).
import { icona } from './icone.js?v=gt101';

const $ = (s) => document.querySelector(s);

export class ShopMenu {
  constructor(o) { this.o = o; this.d = null; this.sel = 0; this.items = []; this.busy = 0; $('#svX').innerHTML = icona('chiudi'); }
  get open() { return !!this.d; }
  show(d) {
    this.d = d; this.sel = 0; this.busy = 0;
    document.body.classList.add('svc'); $('#svc').classList.remove('hide'); $('#svPanel').classList.remove('hide'); $('#svFade').classList.remove('on'); $('#svPal').classList.add('hide');
    this.render();
  }
  hide() {
    const d = this.d; if (!d) return; this.d = null; this.busy = 0;
    document.body.classList.remove('svc'); $('#svc').classList.add('hide'); $('#svPal').style.gridTemplateColumns = '';
    if (d.onClose) d.onClose();
  }
  render() {
    const d = this.d; if (!d) return;
    this.items = d.items(); if (!this.items[this.sel] || this.items[this.sel].off) this.sel = Math.max(0, this.items.findIndex((it) => !it.off));
    $('#svName').textContent = d.title; $('#svMoney').textContent = this.o.money();
    const L = $('#svList'); L.textContent = ''; L.classList.toggle('busy', this.busy > 0);
    const cap = d.caption && d.caption(); if (cap) { const h = document.createElement('small'); h.className = 'svSub'; h.textContent = cap; L.appendChild(h); }
    this.items.forEach((it, i) => {
      const b = document.createElement('button'); b.className = 'svI' + (i === this.sel ? ' sel' : ''); b.disabled = !!it.off;
      const a = document.createElement('span'); a.textContent = it.t; const sm = document.createElement('small'); sm.textContent = it.sub || ''; a.appendChild(sm);
      if (it.col) { const dot = document.createElement('i'); dot.className = 'svDot'; dot.style.background = it.col; a.prepend(dot); }
      const pr = document.createElement('b'); pr.textContent = it.p ? (it.plus ? '+' : '') + it.p.toLocaleString('it-IT', { useGrouping: 'always' }) + ' €' : ''; if (it.plus) pr.className = 'plus'; b.append(a, pr);
      b.addEventListener('click', (e) => { e.preventDefault(); if (it.peek && i !== this.sel && !it.off) { this.sel = i; this.render(); return; } this.sel = i; this.pick(i); }); L.appendChild(b);
    });
    // tavolozza: un bottone tondo per colore (quello scelto con l'anello), al massimo 8 per riga
    const P = $('#svPal'), pal = d.pal && d.pal(); P.classList.toggle('hide', !pal); P.textContent = ''; P.style.gridTemplateColumns = pal ? `repeat(${Math.min(8, pal.list.length)},1fr)` : '';
    if (pal) pal.list.forEach((q, i) => {
      const b = document.createElement('button'); b.style.background = q.c; b.title = q.n || ''; if (i === pal.sel) b.className = 'sel';
      b.addEventListener('click', (e) => { e.preventDefault(); if (!this.d || this.busy > 0) return; pal.pick(i); this.render(); }); P.appendChild(b);
    });
    this.tasti();
    const s = L.querySelector('.sel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
    if (d.hover) d.hover(this.items[this.sel], this);
  }
  tasti() {   // i tasti scritti sotto: si rifanno da soli se cambia chi comanda
    const d = this.d; if (!d) return; const pal = d.pal && d.pal();
    const tp = this.o.tasto && this.o.tasto(); if (tp) $('#svHint').innerHTML = [[tp('conferma'), 'scegli'], [tp('indietro'), 'indietro'], pal && [tp('sx') + ' ' + tp('dx'), 'colore'], d.key && [tp('prec') + ' ' + tp('succ'), 'gira']].filter(Boolean).map(([k, t]) => k + ' ' + t).join(' · ');   // col controller i suoi tasti (js/pad.js)
    else $('#svHint').textContent = this.o.touch ? '' : d.hint ? d.hint() : '↑↓ scegli · Invio conferma · Esc esci';
  }
  pick(i) {
    const it = this.items[i]; if (!this.d || !it || it.off || this.busy > 0) return;
    if (it.id === 'exit') { this.hide(); return; }
    this.d.pick(it, this); if (this.d) this.render();
  }
  // Esc (o Indietro): prima torna alla pagina di prima, se c'è; poi chiude
  back() { if (!this.d || this.busy > 0) return; if (this.d.back && this.d.back()) { this.sel = 0; this.render(); } else this.hide(); }
  key(e) {
    const c = e.code; e.preventDefault(); if (e.repeat || !this.d) return;
    const n = this.items.length, step = (k) => { for (let j = 1; j <= n; j++) { const i = (this.sel + k * j + n * 4) % n; if (!this.items[i].off) { this.sel = i; break; } } this.render(); };
    if (c === 'ArrowUp' || c === 'KeyW') step(-1);
    else if (c === 'ArrowDown' || c === 'KeyS') step(1);
    else if (c === 'Enter' || c === 'Space') this.pick(this.sel);
    else if (c === 'Escape' || c === 'Backspace') this.back();
    else if ((c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowRight' || c === 'KeyD') && this.d.pal && this.d.pal() && this.busy <= 0) { const q = this.d.pal(), n = q.list.length; q.pick((q.sel + (c === 'ArrowLeft' || c === 'KeyA' ? n - 1 : 1)) % n); this.render(); }
    else if (this.d.key) this.d.key(c);
  }
  // il blocco durante un gesto (mangiare, bere): finito, il menu torna a rispondere
  update(dt) { if (this.busy > 0 && (this.busy -= dt) <= 0) { this.busy = 0; this.render(); } }
}
