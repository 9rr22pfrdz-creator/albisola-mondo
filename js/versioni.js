// Versioni degli shader della città (gt92): giorno, tramonto e notte. Lampioni, fari e torri illuminate (gt91) stavano in ogni shader anche di giorno, spenti
// da una condizione: su una scheda finta non pesano, ma su iPhone e iPad uno shader troppo lungo va più piano tutto, anche nelle parti che non si usano.
// Qui i materiali che coprono più schermo hanno due interruttori (define): SENZA_LUCI quando non c'è nessuna luce vera accesa, SENZA_OMBRA quando il sole è
// sotto e l'ombra non si legge. L'immagine è la stessa: si toglie solo quello che darebbe zero.
// (gt99) Ogni versione si prepara per TUTTE le combinazioni di materiale e forma incontrate (js/provini.js, `visti`), non una per nome: i materiali semplici si
// chiamano tutti uguale, e quelli saltati nascevano in partita al cambio di luce (sul Mac fino a due secondi). Si provano con un doppione del materiale: quelli
// veri si cambiano, pochi per fotogramma, solo quando sono pronti tutti.
import { tipoDi } from './provini.js?v=gt102';
const NOMI = [['SENZA_LUCI', 1], ['SENZA_OMBRA', 2]];
const TUTTE = [0, 1, 2], veste = (D, v) => { for (const [n, b] of NOMI) if (v & b) D[n] = ''; else delete D[n]; return D; };
export class Versioni {
  constructor(renderer, scene, camera) { this.R = renderer; this.scene = scene; this.camera = camera; this.S = new Set(); this.v = 0; this.fila = []; this.prova = null; this.calma = 0; this.on = true; this.P = null; this.nS = -1; this.T = new Map(); this.giri = 0; }
  // un materiale della città: da adesso segue la versione corrente. Va chiamata prima che si disegni la prima volta. Rende il materiale
  segna(m) { if (!this.S.has(m)) { this.S.add(m); this.nS = -1; m.addEventListener('dispose', () => { this.S.delete(m); this.nS = -1; }); this.veste(m, this.v); } return m; }
  di(m) { const D = m.defines; return D ? NOMI.reduce((a, [n, b]) => a | (n in D ? b : 0), 0) : 0; }
  veste(m, v) { if (this.di(m) === v) return; veste(m.defines || (m.defines = {}), v); m.needsUpdate = true; }
  // le combinazioni che alla versione v mancano ancora, ognuna con un materiale vivo del suo tipo
  manca(v) {
    if (!this.P) return []; if (this.nS !== this.S.size) { this.nS = this.S.size; this.T.clear(); for (const m of this.S) this.T.set(tipoDi(m), m); }
    const b = 1 << v, L = []; for (const c of this.P.visti) if (!(c.v & b) && this.T.has(c.tipo)) L.push(c); return L;
  }
  pronta(v) { return !this.manca(v).length; }
  tutte() { return TUTTE.every((v) => this.pronta(v)); }
  // luci: c'è almeno una luce vera accesa; ombra: il sole fa ombra; quieto: adesso si può lavorare per le ore che verranno
  passo(dt, luci, ombra, quieto) {
    if (!this.on) return; let v = (luci ? 0 : 1) | (ombra ? 0 : 2); if (v === 3) v = 1;   // mai tutt'e due: crepuscolo senza sole né lampioni
    // togliere una luce si può fare con calma (chi passa davanti a un'officina non fa cambiare tutto due volte); metterla no
    if (v & ~this.v) { this.calma += dt; if (this.calma < 4) v = this.v & v; } else this.calma = 0;
    const vuole = v !== this.v; this.serve = v; if (this.P) this.P.fretta = vuole;
    this.tardi = vuole ? (this.tardi || performance.now()) : 0;   // dopo otto secondi si cambia comunque: meglio uno scatto che le strade al buio
    if (vuole && (this.pronta(v) || performance.now() - this.tardi > 8000)) { this.tardi = 0; this.v = v; this.fila = [...this.S]; } else if (vuole ? this.prova !== v : this.prova === null && quieto && ++this.giri % 20 === 0) { if (!vuole) this.nS = -1; const q = vuole ? v : TUTTE.find((u) => !this.pronta(u)); if (q !== undefined) this.prepara(q); }
    if (this.fila.length) for (let n = 0; n < 3 && this.fila.length;) { const m = this.fila.pop(); if (this.S.has(m) && this.di(m) !== this.v) { this.veste(m, this.v); n++; } }   // tre per fotogramma
  }
  // all'inizio, prima di ogni disegno: si parte dalla versione giusta per l'ora
  parti(luci, ombra) { let v = (luci ? 0 : 1) | (ombra ? 0 : 2); if (v === 3) v = 1; this.v = v; for (const m of this.S) this.veste(m, v); }
  // la versione v senza fermare il gioco: si compila in parallelo, due alla volta (preparare il testo costa anche a chi lo manda), poi si disegna una volta
  prepara(v) {
    const F = this.manca(v), P = this.P, b = 1 << v, ok = (c) => { c.v |= b; }; this.prova = v; let n = F.length; if (!n) { this.prova = null; return; }
    const G = this.gen = (this.gen || 0) + 1, fine = () => { if (--n === 0 && this.gen === G) this.prova = null; }, passo = () => {
      if (this.gen !== G) return; const Q = F.splice(0, 2).map((c) => { const m = this.T.get(c.tipo); if (!m) { fine(); return null; } return P.doppione(c, m, veste({ ...m.defines }, v), () => { ok(c); fine(); }); }).filter(Boolean);
      if (Q.length) P.compila(this.R, this.camera, Q, () => { if (this.gen === G) { if (v === this.serve) P.piano.unshift(...Q); else P.piano.push(...Q); } }); if (F.length) setTimeout(passo, 30);
    }; setTimeout(passo, 0);
  }
  // scheda grafica ripartita da capo: niente è più pronto
  rifai() { this.gen = (this.gen || 0) + 1; this.prova = null; if (this.P) { for (const c of this.P.visti) c.v = 0; this.P.piano.length = 0; } }
}
