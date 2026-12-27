// Il ritmo del gioco (gt74): ogni quanto si fa un fotogramma, e quando non serve farne. Il calore di un telefono è lavoro al secondo:
// uno schermo a 120 ne chiederebbe il doppio di uno a 60, e in pausa la città ferma si ridisegnava tutta a ogni giro.
export class Ritmo {
  // tela: quella del gioco; mani(): un numero che cambia quando si preme o si lascia un tasto del controller (lui non manda eventi)
  constructor(tela, mani) {
    this.tela = tela; this.mani = mani; this.m = 0; this.w = this.h = 0;
    this.D = new Float64Array(48).fill(1000 / 60); this.i = 0; this.P = 0; this.regolare = this.certo = false;   // P: ogni quanto chiama il browser (ms), 0 finché non si sa; certo: si è visto abbastanza spesso; regolare: sempre uguale
    this.prima = 0; this.ult = -1e9; this.n = 1; this.max = 0; this.presto = true; this.fino = this.limite = 0; this.V = new Float64Array(16);
    // un dito, un tasto, una finestra che cambia: il prossimo giro si fa comunque, così il tetto non mangia un colpetto né lo ritarda, e in pausa si ridisegna. Un tasto tenuto giù si ripete da solo: quello no
    for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'touchcancel', 'mousedown', 'mouseup', 'keydown', 'keyup', 'click', 'input', 'change', 'resize', 'focus', 'pageshow', 'visibilitychange']) addEventListener(e, (x) => { if (!x.repeat) this.sveglia(); else this.desta = true; }, { capture: true, passive: true });
    tela.addEventListener('webglcontextrestored', () => this.sveglia());
  }
  // qualcosa è cambiato: il prossimo giro si fa, e in pausa la scena si ridisegna per un po'
  sveglia() { this.presto = this.desta = true; }
  // a ogni chiamata del browser: questo giro si fa? max: fotogrammi al secondo, 0 quanti ne dà lo schermo. Se ne tiene uno ogni n, sempre lo stesso n: alternare passi corti
  // e lunghi per fare 60 giusti su uno schermo a 90 si vedrebbe a scatti. Il tetto non fa mai scendere sotto: a 90 col tetto a 60 si resta a 90, non a 45. Si decide a tempo, non contando: un giro perso dal browser non ne fa perdere un altro
  vai(now, max) {
    const r = now - this.prima; this.prima = now; this.max = max;
    if (r > 2 && r < 60) { this.D[this.i++ % 48] = r; if (this.i % 24 === 0) { const b = [...this.D].sort((p, q) => p - q)[16]; let s = 0, m = 0; for (const v of this.D) if (Math.abs(v - b) < 1.6) { s += v; m++; } this.P = s / m; this.certo = m >= 28; this.regolare = m > 42; } }
    this.n = max && this.P ? Math.max(1, Math.floor(1000 / this.P / max + 0.2)) : 1; const m = this.mani(), T = this.tela;
    if (m !== this.m) { this.m = m; this.presto = true; } if (T.width !== this.w || T.height !== this.h) { this.w = T.width; this.h = T.height; this.presto = true; }   // tela nuova: è vuota
    if (this.n > 1 && !this.presto && now - this.ult < (this.n - 0.5) * this.P) return false;
    this.presto = false; this.ult = now; return true;
  }
  // il passo che ci si aspetta quando va tutto bene, se è più lento del solito per scelta (il tetto) o perché il browser ne dà 30 da solo (risparmio energetico); 0 se no
  get atteso() { return this.n > 1 ? this.n * this.P : this.regolare && Math.abs(this.P - 1000 / 30) < 1.5 ? this.P : 0; }
  // scena ferma: a gioco in pausa l'immagine è sempre la stessa e il browser la tiene da sé. Si ridisegna solo finché qualcosa può cambiare (viva), per sette decimi dopo un
  // tocco, e finché la camera non si è assestata (al massimo cinque secondi)
  ferma(now, viva, camera) {
    if (viva || this.desta || this.m) { this.desta = false; this.fino = now + 700; this.limite = now + 5000; }
    const E = camera.matrixWorld.elements, V = this.V; let d = 0; for (let i = 0; i < 16; i++) { d = Math.max(d, Math.abs(E[i] - V[i])); V[i] = E[i]; } if (d > 1e-4 && now < this.limite) this.fino = Math.max(this.fino, now + 100);
    return now > this.fino;
  }
}
