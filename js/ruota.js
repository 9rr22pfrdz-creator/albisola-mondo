// Ruota delle armi col controller (gt66): si apre tenendo premuto il tasto delle armi, il tempo rallenta, la levetta della visuale
// punta l'arma e lasciando il tasto la si prende. Otto spicchi, uno per arma, sempre allo stesso posto: quelle che non si hanno restano
// in ombra. Si disegna una volta, poi cambiano solo le classi. Le armi e i loro dati li dà js/weapons.js.
import { ARMS, ORDER, ICON } from './weapons.js?v=gt74b';
import { icona } from './icone.js?v=gt74b';

const N = ORDER.length, R1 = 74, R2 = 158, RM = 118, GAP = 0.022;
const xy = (r, a) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
export class Ruota {
  constructor(o) { this.o = o; this.on = false; this.k = 0; this.i = 0; this.el = null; }
  get tempo() { return 1 - 0.8 * this.k; }   // quanto passa il tempo del gioco
  crea() {
    const el = this.el = document.createElement('div'); el.id = 'ruota'; el.setAttribute('aria-hidden', 'true');
    const da = Math.PI * 2 / N; let s = '';
    for (let i = 0; i < N; i++) { const a = i * da - da / 2 + GAP, b = i * da + da / 2 - GAP, g = GAP * R2 / R1; s += `<path d="M${xy(R1, a + g - GAP)}L${xy(R2, a)}A${R2} ${R2} 0 0 1 ${xy(R2, b)}L${xy(R1, b - g + GAP)}A${R1} ${R1} 0 0 0 ${xy(R1, a + g - GAP)}Z"/>`; }
    el.innerHTML = `<div><svg viewBox="-170 -170 340 340">${s}<circle r="66"/></svg>${ORDER.map((k, i) => `<span style="left:${(50 + RM * Math.sin(i * da) / 3.4).toFixed(2)}%;top:${(50 - RM * Math.cos(i * da) / 3.4).toFixed(2)}%">${ICON[k] || icona('pugno')}<small></small></span>`).join('')}<p><b></b><em></em></p></div>`;
    document.body.appendChild(el); this.sp = [...el.querySelectorAll('path')].slice(0, N); this.vo = [...el.querySelectorAll('span')]; this.nome = el.querySelector('p b'); this.col = el.querySelector('p em');
  }
  colpi(k) { const A = this.o.arm, W = ARMS[k]; return !A.has(k) || k === 'fist' || k === 'bat' ? '' : W.clip ? A.clip[k] + ' · ' + Math.max(0, A.inv[k] - A.clip[k]) : String(A.inv[k]); }
  apri() {
    if (this.on) return; if (!this.el) this.crea(); this.on = true; this.i = Math.max(0, ORDER.indexOf(this.o.arm.cur)); const A = this.o.arm;
    ORDER.forEach((k, i) => { const no = !A.has(k); this.sp[i].classList.toggle('no', no); this.vo[i].classList.toggle('no', no); this.vo[i].querySelector('small').textContent = this.colpi(k); });
    this.segna(this.i); this.el.classList.add('su');
  }
  segna(i) { this.i = i; const k = ORDER[i]; this.sp.forEach((p, j) => p.classList.toggle('on', j === i)); this.vo.forEach((p, j) => p.classList.toggle('on', j === i)); this.nome.textContent = ARMS[k].n; this.col.textContent = this.o.arm.has(k) ? this.colpi(k) : 'Non ce l\'hai'; }
  // x, y: la levetta (y in giù)
  punta(x, y) {
    if (!this.on || Math.hypot(x, y) < 0.5) return; const da = Math.PI * 2 / N, i = Math.round((Math.atan2(x, -y) + Math.PI * 2) / da) % N;
    if (i !== this.i) { this.segna(i); this.o.scatto(); }
  }
  chiudi(prendi) { if (!this.on) return null; this.on = false; this.el.classList.remove('su'); const k = ORDER[this.i]; if (prendi && this.o.arm.has(k)) { this.o.arm.select(k); return k; } return null; }
  passo(dt) { this.k += ((this.on ? 1 : 0) - this.k) * Math.min(1, dt * 12); if (!this.on && this.k < 0.01) this.k = 0; }
}
