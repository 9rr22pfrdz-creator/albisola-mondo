// L'autostrada della prova su strada (strada.html): le due carreggiate dell'A10 e le auto da sorpassare. Lo usa anche tools/prova_a10.mjs, senza browser.
// Le auto in marcia vanno su un binario: tengono corsia e distanza, sorpassano e rientrano, frenano se trovano qualcuno davanti. Non costano quasi niente. Appena qualcuno le tocca diventano veicoli
// veri (js/telaio.js) con la velocità che avevano, così la botta è quella giusta; chi le guida frena e si ferma.
import { Telaio, clamp, lerp, sst } from './telaio.js';
import { GuidaAuto, REG_AUTO } from './telaio_auto.js';
import { ANDATA, RITORNO } from './strada_a10.js';
export const DESTRA = 2.725, SINISTRA = -1.025;   // il centro delle due corsie disegnate, in metri a destra della mezzeria: gli stessi del traffico del gioco (js/traffic.js)
// da punti ogni 10 metri a punti ogni 2, su una curva morbida
function fitti(P) { const R = [], n = P.length, c = (a, b, d, e, t) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); for (let i = 0; i + 1 < n; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(n - 1, i + 2)]; for (let k = 0; k < 5; k++) R.push([0, 1, 2].map((j) => c(a[j], b[j], d[j], e[j], k / 5))); } return R; }
export const VIE = [ANDATA, RITORNO].map((P) => { const M = fitti(P); return { M, n: M.length, L: (M.length - 1) * 2 }; });
// il punto a s metri dall'inizio della carreggiata v, o metri a destra della mezzeria: [x, z, quota, direzione, pendenza]
export function punto(v, s, o = 0, r = [0, 0, 0, 0, 0]) {
  const { M, n } = VIE[v], q = clamp(s / 2, 0, n - 1.001), i = q | 0, t = q - i, a = M[i], b = M[i + 1], p = M[Math.max(0, i - 2)], e = M[Math.min(n - 1, i + 3)], x = e[0] - p[0], z = e[1] - p[1], l = Math.hypot(x, z) || 1; r[0] = lerp(a[0], b[0], t) - z / l * o; r[1] = lerp(a[1], b[1], t) + x / l * o; r[2] = lerp(a[2], b[2], t); r[3] = Math.atan2(x, z); r[4] = (e[2] - p[2]) / l; return r;
}
// il giro intero per frecce e pilota: la corsia di destra dell'andata e poi quella del ritorno, un punto ogni 2 metri
export const A10 = VIE.flatMap((V, v) => V.M.map((_, i) => punto(v, i * 2, DESTRA).slice(0, 2))), META = VIE[0].n;
// dove si è: carreggiata, metri dall'inizio, metri a destra della mezzeria. i: il punto del giro più vicino
export function dove(i, x, z) { const v = i < META ? 0 : 1, { M, n } = VIE[v]; let k = v ? i - META : i, d = 1e9, b = k; for (let j = Math.max(0, k - 12); j < Math.min(n, k + 13); j++) { const e = (M[j][0] - x) ** 2 + (M[j][1] - z) ** 2; if (e < d) { d = e; b = j; } } const p = punto(v, b * 2), s = Math.sin(p[3]), c = Math.cos(p[3]), dx = x - p[0], dz = z - p[1]; return { v, s: b * 2 + dx * s + dz * c, o: dz * s - dx * c }; }
// chi c'è: nome nel catalogo, colore, km/h, corsia di casa (0 destra, 1 chi va più forte e sta volentieri a sinistra)
const CHI = [['autocarro', 0xd8d4c8, 84, 0], ['ponente', 0x6d7a86, 112, 0], ['clizia', 0xb3261e, 104, 0], ['velluto', 0x1d2733, 136, 1], ['mulo_l', 0xe9e9e6, 98, 0], ['colle', 0xb8bcc0, 120, 1], ['corriera', 0x2f6fae, 92, 0], ['libeccio', 0x39424a, 110, 0], ['nido', 0x8a9aa8, 102, 0], ['doge', 0x14161a, 142, 1], ['pulce', 0xe8b62a, 94, 0], ['pistacchio', 0x5b6b3a, 116, 0], ['autocarro', 0x2b4a7a, 86, 0], ['ponente_f', 0xf0efe9, 124, 1], ['mulo', 0xd9d4c8, 106, 0], ['maretta', 0x7a1f1c, 100, 0], ['falesia', 0xb3261e, 138, 1], ['bottega', 0xffffff, 96, 0]];
export const QUANTE = { Niente: 0, Poche: 7, Normale: 12, Tante: 18 }, FORME_A10 = [...new Set(CHI.map((c) => c[0]))];
export class Traffico {
  // mondo: js/telaio_mondo.js · nasce(nome, colore): { D, ...quello che serve a disegnarla } · via(auto): non serve più
  constructor(mondo, nasce, via) { Object.assign(this, { mondo, nasce, via, L: [], on: false, n: 0, v: 0, sor: 0, quante: 12 }); this.P = [0, 0, 0, 0, 0]; }
  accendi(v, s) { this.spegni(); this.on = true; this.v = v; this.n = 0; const k = this.quante; for (let i = 0; i < k; i++) this.nuova(i, s + 45 + i * 620 / k); }
  spegni() { for (const a of this.L) this.leva(a); this.L.length = 0; this.on = false; }
  leva(a) { this.mondo.togli(a.T); this.via(a); }
  nuova(i, s) { const [nome, col, km, casa] = CHI[i % CHI.length], a = this.nasce(nome, col); Object.assign(a, { i, km, casa }); a.T = this.mondo.aggiungi(new Telaio(this.mondo, a.D, new GuidaAuto({ ...REG_AUTO }))); this.posa(a, s); this.L.push(a); return a; }
  // rimessa in marcia a s metri, nella corsia di casa
  posa(a, s) { const c = a.casa, v = a.km / 3.6 * (0.97 + (this.n++ * 7 % 10) * 0.006); Object.assign(a, { s, vd: v, va: v, c, o: c ? SINISTRA : DESTRA, vo: 0, acc: 0, pazienza: 0, dq: 0, urtata: false, ferma: 0, davanti: null, frena: false, com: null }); const p = punto(this.v, s, a.o, this.P); a.T.metti(p[0], p[1], p[3], p[2], v); a.T.fermo = true; a.dh = a.T.h; this.binario(a, 0); }
  // l'auto sul suo binario: posizione, velocità e ruote, come se ci fosse arrivata da sola
  binario(a, dt) {
    const T = a.T, p = punto(this.v, a.s, a.o, this.P), W = this.mondo, g = a.vicina ? W.suolo(p[0], p[1], p[2] + 1.5) : p[2], e = clamp(g - p[2], -0.5, 0.5); a.dq += (e - a.dq) * (dt ? Math.min(1, dt * 6) : 1); const y0 = T.yaw, yaw = p[3] - Math.atan2(a.vo, Math.max(6, a.va)), b = -Math.atan(p[4]) / 2, h = yaw / 2;
    T.p[0] = p[0]; T.p[1] = p[2] + a.dq + a.dh; T.p[2] = p[1]; const sh = Math.sin(h), ch = Math.cos(h), sb = Math.sin(b), cb = Math.cos(b); T.q = [ch * sb, sh * cb, -sh * sb, ch * cb]; T.matrice(); const s = Math.sin(yaw), c = Math.cos(yaw); T.v[0] = s * a.va; T.v[1] = p[4] * a.va; T.v[2] = c * a.va; T.om[0] = T.om[2] = 0; T.om[1] = dt ? clamp(Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0)) / dt, -1, 1) : 0;
    for (const r of T.ruote) { r.om = a.va / r.r; r.gi = ((r.gi || 0) + r.om * dt) % 6.28318; r.del = 0; }
  }
  // chi ha davanti e chi ha dietro, in una corsia che sta a o metri: [metri liberi davanti, la sua velocità, metri liberi dietro, la sua velocità]. X: gli altri, [s, o, velocità, mezza lunghezza, mezza larghezza, chi]
  intorno(a, o, X) { let da = 1e9, va = 0, di = 1e9, vi = 0; const l = (a.D.muso + a.D.coda) / 2, w = a.D.W / 2 + 0.35; for (const x of X) { if (x[5] === a || Math.abs(x[1] - o) > w + x[4]) continue; const d = x[0] - a.s; if (d >= 0) { if (d - l - x[3] < da) { da = d - l - x[3]; va = x[2]; } } else if (-d - l - x[3] < di) { di = -d - l - x[3]; vi = x[2]; } } return [da, va, di, vi]; }
  // io: { s, o, v: metri al secondo lungo la strada, l, w: mezza lunghezza e mezza larghezza }; altri: cose ferme da non investire (chi è caduto)
  passo(dt, io, altri = []) {
    if (!this.on) return; const X = this.X || (this.X = []); X.length = 0; X.push([io.s, io.o, io.v, io.l, io.w, io]); for (const q of altri) X.push([q.s, q.o, q.v || 0, 0.9, 0.9, q]); for (const a of this.L) X.push([a.s, a.o, a.va, (a.D.muso + a.D.coda) / 2, a.D.W / 2, a]); const fine = VIE[this.v].L - 25;
    for (const a of this.L) {
      const T = a.T; if (!a.urtata && !T.fermo) { a.urtata = true; a.ferma = 0; }   // qualcuno l'ha toccata: da adesso è un veicolo vero
      if (a.urtata) {
        const p = punto(this.v, a.s, 0, this.P), s = Math.sin(p[3]), c = Math.cos(p[3]), dx = T.p[0] - p[0], dz = T.p[2] - p[1]; a.s += dx * s + dz * c; a.o = dz * s - dx * c; a.va = T.v[0] * s + T.v[2] * c; const e = Math.atan2(Math.sin(T.yaw - p[3]), Math.cos(T.yaw - p[3])); a.frena = true;
        a.com = T.vel > 0.4 && T.R[4] > 0.3 ? { gas: 0, freno: 0.5, sterzo: clamp(e * 1.2 + (T.om[1] || 0) * 0.3, -0.6, 0.6), mano: 0, peso: 0 } : null; a.ferma += dt; if (Math.abs(a.s - io.s) > 260 || a.ferma > 20 && a.s < io.s - 60) this.ricambia(a, io, fine); continue;
      }
      const d = a.s - io.s; if (d < -170 || d > 720 || a.s > fine) { this.ricambia(a, io, fine, X); continue; } a.vicina = d > -90 && d < 260;
      if (d > 3) a.avanti = true; else if (d < -3) { if (a.avanti) this.sor++; a.avanti = false; }
      const q = this.intorno(a, a.o, X), meta = a.c ? SINISTRA : DESTRA, m = Math.abs(a.o - meta) > 0.4 ? this.intorno(a, meta, X) : q;
      // quanto accelerare per tenere la distanza: il modello del guidatore di Treiber (IDM), quello usato negli studi sul traffico
      const idm = (L, v1) => { const g = Math.max(0.5, L), x = 3 + Math.max(0, a.va * 0.75 + a.va * (a.va - v1) / (2 * Math.sqrt(1.3 * 2.5))); return 1.3 * (1 - (a.va / a.vd) ** 4 - (x / g) ** 2); }, ac = Math.max(-8.5, Math.min(idm(q[0], q[1]), idm(m[0], m[1]))); a.acc += (ac - a.acc) * Math.min(1, dt * 8); a.va = Math.max(0, a.va + a.acc * dt); a.frena = a.acc < -0.8;
      // cambiare corsia: a sinistra se chi è davanti rallenta e di là c'è posto, di nuovo a destra quando è libera, o appena si può se chi guida arriva da dietro (strada)
      if ((a.pazienza -= dt) < 0) { a.pazienza = 0.4; const libera = (o) => { const r = this.intorno(a, o, X); return r[0] > 12 + Math.max(0, a.va - r[1]) * 3 && r[2] > 8 + Math.max(0, r[3] - a.va) * 3.5; }; if (!a.c && q[0] < 25 + a.va * 1.1 && q[1] < a.vd - 2.5 && libera(SINISTRA)) { a.c = 1; a.pazienza = 5; } else if (a.c) { const r = this.intorno(a, DESTRA, X); const strada = io.s < a.s && a.s - io.s < 45 && Math.abs(io.o - a.o) < 1.6 && io.v > a.va - 2; if (r[0] > (strada ? 10 + Math.max(0, a.va - r[1]) * 2 : 45 + a.va * (a.casa ? 2.6 : 1)) && r[2] > (strada ? 5 : 12) + Math.max(0, r[3] - a.va) * 2) { a.c = 0; a.pazienza = 4; } } }
      const e = (a.c ? SINISTRA : DESTRA) - a.o, vo = clamp(e * 0.9, -1.25, 1.25); a.vo += (vo - a.vo) * Math.min(1, dt * 2.5); a.o += a.vo * dt * sst(1, 8, a.va); a.s += a.va * dt; this.binario(a, dt);
    }
  }
  // finita lontano, o ferma dopo una botta: ricompare davanti se chi guida va più forte di lei, se no da dietro
  ricambia(a, io, fine, X) {
    const avanti = io.v > a.km / 3.6 - 1 || io.v < 8; let s = io.s + (avanti ? 420 + this.n * 37 % 230 : -120 - this.n * 23 % 40); for (let k = 0; k < 8 && this.L.some((b) => b !== a && b.casa === a.casa && Math.abs(b.s - s) < 28); k++) s += avanti ? 17 : -6; if (s > fine || s < 5) { a.T.p[1] = -500; a.T.fermo = true; a.s = io.s - 200; a.o = 999; a.va = 0; a.vicina = false; return; }   // in fondo alla strada aspetta che ci sia posto
    if (a.urtata) { const i = this.L.indexOf(a); this.L.splice(i, 1); this.leva(a); const b = this.nuova(a.i, s); this.L.pop(); this.L.splice(i, 0, b); b.avanti = avanti; return; } this.posa(a, s); a.avanti = avanti; void X;
  }
  sgombra(s) { for (const a of this.L) if (a.s > s - 45 && a.s < s + 80) { const t = s + 90 + this.n * 31 % 260; if (a.urtata) { const i = this.L.indexOf(a); this.L.splice(i, 1); this.leva(a); const b = this.nuova(a.i, t); this.L.pop(); this.L.splice(i, 0, b); } else this.posa(a, t); } }
  comandi(t) { for (const a of this.L) if (a.T === t) return a.urtata ? a.com : null; return null; }
  // per il pilota automatico: quanto si può andare senza tamponare chi si ha davanti
  passoDi(io, max) { let m = max; for (const a of this.L) if (Math.abs(a.o - io.o) < io.w + a.D.W / 2 + 0.3 && a.s > io.s) m = Math.min(m, Math.max(0, a.va + (a.s - io.s - io.l - (a.D.muso + a.D.coda) / 2 - 8 - io.v * 0.8) * 0.3)); return m; }
}
