// Versioni degli shader della città (gt92): giorno, tramonto e notte. Lampioni, fari e torri illuminate (gt91) stavano in ogni shader anche di giorno, spenti
// da una condizione: su una scheda finta non pesano, ma su iPhone e iPad uno shader troppo lungo va più piano tutto, anche nelle parti che non si usano.
// Qui i materiali che coprono più schermo hanno due interruttori (define): SENZA_LUCI quando non c'è nessuna luce vera accesa, SENZA_OMBRA quando il sole è
// sotto e l'ombra non si legge. L'immagine è la stessa: si toglie solo quello che darebbe zero.
// La versione che servirà si prepara prima, in sottofondo; il cambio si fa pochi materiali per fotogramma, quando è pronta.
const NOMI = [['SENZA_LUCI', 1], ['SENZA_OMBRA', 2]];
export class Versioni {
  constructor(renderer, scene, camera) { this.R = renderer; this.scene = scene; this.camera = camera; this.S = new Set(); this.V = new WeakMap(); this.v = 0; this.pronte = new Set([0]); this.fila = []; this.prova = null; this.calma = 0; this.on = true; }
  // un materiale della città: da adesso segue la versione corrente. Va chiamata prima che si disegni la prima volta. Rende il materiale
  segna(m) { if (!this.S.has(m)) { this.S.add(m); m.addEventListener('dispose', () => this.S.delete(m)); this.veste(m, this.v); } return m; }
  veste(m, v) { if ((this.V.get(m) || 0) === v) return; this.V.set(m, v); const D = m.defines || (m.defines = {}); for (const [n, b] of NOMI) if (v & b) D[n] = ''; else delete D[n]; m.needsUpdate = true; }
  // luci: c'è almeno una luce vera accesa; ombra: il sole fa ombra; poi: la versione che verrà fra poco (o undefined)
  passo(dt, luci, ombra, poi) {
    if (!this.on) return; let v = (luci ? 0 : 1) | (ombra ? 0 : 2); if (v === 3) v = 1;   // mai tutt'e due: crepuscolo senza sole né lampioni
    // togliere una luce si può fare con calma (chi passa davanti a un'officina non fa cambiare tutto due volte); metterla no
    if (v & ~this.v) { this.calma += dt; if (this.calma < 4) v = this.v & v; } else this.calma = 0;
    if (v !== this.v) { if (this.pronte.has(v)) { this.v = v; this.fila = [...this.S]; } else if (!this.prova) this.prepara(v); }
    else if (poi !== undefined && !this.prova && !this.pronte.has(poi)) this.prepara(poi);
    if (this.fila.length) for (let n = 0; n < 3 && this.fila.length;) { const m = this.fila.pop(); if (this.S.has(m) && (this.V.get(m) || 0) !== this.v) { this.veste(m, this.v); n++; } if (!this.fila.length && this.dopo) this.dopo(this.v); }   // tre per fotogramma: al primo disegno la scheda prepara la sua combinazione
  }
  // all'inizio, prima di ogni disegno: si parte dalla versione giusta per l'ora
  parti(luci, ombra) { let v = (luci ? 0 : 1) | (ombra ? 0 : 2); if (v === 3) v = 1; this.v = v; this.pronte = new Set([v]); for (const m of this.S) this.veste(m, v); }
  // compila la versione v senza fermare il gioco: un oggetto per materiale, poi il materiale torna com'era
  // (gt93) `rari` rende un gruppo coi materiali che adesso in scena non ci sono (piscine, gallerie, portici): senza, la loro versione nuova nasceva passandoci davanti
  prepara(v) {
    const L = new Map(), P = [], tutti = (f) => { this.scene.traverse(f); if (this.rari) this.rari().traverse(f); }; tutti((o) => { const m = o.isMesh && (Array.isArray(o.material) ? o.material[0] : o.material); if (m && this.S.has(m)) { const k = (m.customProgramCacheKey() || m.uuid) + (o.isInstancedMesh ? '#' : '') + (o.receiveShadow ? '' : '-'); if (!L.has(k)) L.set(k, o); } });
    const F = [...L.values()], n = this.S.size, passo = () => {   // due alla volta: preparare il testo costa anche a chi lo manda
      const Q = F.splice(0, 2); if (Q.length) {
        const M = Q.map((o) => (Array.isArray(o.material) ? o.material[0] : o.material)), prima = M.map((m) => this.V.get(m) || 0); M.forEach((m) => this.veste(m, v));
        this.R.compile({ traverse: (f) => Q.forEach(f), traverseVisible() {} }, this.camera, this.scene); for (const m of M) { const p = this.R.properties.get(m).currentProgram; if (p) P.push(p); } M.forEach((m, i) => this.veste(m, prima[i]));
        setTimeout(passo, 30); return;
      }
      if (P.some((p) => p.program && !p.isReady())) { setTimeout(passo, 60); return; }
      this.prova = null; if (n) this.pronte.add(v);
    };
    this.prova = v; setTimeout(passo, 0);
  }
  // materiali nuovi (i materiali veri accesi, un contesto perso): le altre versioni vanno preparate di nuovo
  rifai() { this.pronte = new Set([this.v]); }
}
