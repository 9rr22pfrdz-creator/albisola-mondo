// Sfide in volo (gt71): quello che serve a tools/sfide/anelli.mjs e lanci.mjs. Il campo «cima» (la cosa più alta di ogni quadretto di mondo, dalle collisioni
// vere), il margine libero attorno a un punto, la linea che passa per gli anelli e il pilota di prova: vola con la fisica vera (js/volo.js) e con gli stessi
// ingressi di chi gioca, da -1 a 1. Il pilota sta solo qui: nel gioco nessuno vola al posto del giocatore.
import { Car, specOf, VEHICLES, root } from '../mondo_nodo.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const VER = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/main\.js(\?v=\w+)/) || [, ''])[1], js = (f) => import(pathToFileURL(path.join(root, 'js', f)).href + VER);
export const { startAir, VOLO } = await js('volo.js'); export const { tetto, PARA, Paracadute } = await js('para.js');
export const { Tuta } = process.env.TUTA ? await import(pathToFileURL(process.env.TUTA).href) : await js('tuta.js');   // TUTA=percorso di un js/tuta.js non ancora unito
const { OGGETTI } = await js('luoghi_porto.js');
export const cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
export const caso = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };   // sempre gli stessi numeri: lo strumento rifà gli stessi percorsi
export const inR = (x, z, r) => { let k = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const zi = r[i * 2 + 1], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (r[j * 2] - r[i * 2]) * (z - zi) / (zj - zi) + r[i * 2]) k = !k; } return k; };
export async function prepara(M) {   // quello che nel gioco aggiungono js/velivoli.js e js/campo.js. Chi vola urta le forme disegnate (js/contatto.js): i riquadri caricati prima, senza forme, si rifanno
  const W = M.world; if (!M.tieni) { vuota(M); M.tieni = true; W.formaVeicolo = (await js('velivoli.js')).formaVeicolo; W.formaAlbero = (await js('alberi.js')).formaAlbero; const { Campi } = await js('campo.js'), C = new Campi(W.scene, W, M.J('piste.json')); for (const c of C.L) C.costruisci(c); } W.bounds = [W.x0, W.z0, W.x0 + W.ntx * W.TILE, W.z0 + W.ntz * W.TILE];
  W.caviNear = (x, z, r) => { const L = []; for (const o of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const t = W.tileAt(x + o[0], z + o[1]); if (t && t.cavi && !L.includes(t.cavi)) L.push(t.cavi); } return L.length ? L.flat() : null; }; return W;
}
export const vuota = (M) => { for (const k of [...M.world.tiles.keys()]) M.world.unload(k); };   // fra un percorso e l'altro: le forme pesano
// campo a quadretti di PASSO metri: suolo, tetti, chiome, pali, muri, cavi, e le gru del porto, che si vedono ma non si urtano. sotto: quota oltre la quale un impalcato
// non conta come suolo (si passa sotto il viadotto; i piloni restano)
const PASSO = 2;
export class Campo {
  constructor(M, P, bordo = 120, sotto = 1e4) {   // P: [[x, z], …] da coprire
    const W = this.W = M.world, S = PASSO, xs = P.map((p) => p[0]), zs = P.map((p) => p[1]); this.x0 = Math.min(...xs) - bordo; this.z0 = Math.min(...zs) - bordo;
    const NX = this.NX = Math.ceil((Math.max(...xs) + bordo - this.x0) / S), NZ = this.NZ = Math.ceil((Math.max(...zs) + bordo - this.z0) / S), T = W.TILE, H = this.H = new Float32Array(NX * NZ); this.memo = new Map(); this.funi = new Map();
    for (let x = this.x0 - T; x < this.x0 + NX * S + 2 * T; x += T) for (let z = this.z0 - T; z < this.z0 + NZ * S + 2 * T; z += T) M.carica(Math.floor((x - W.x0) / T), Math.floor((z - W.z0) / T));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = Math.max(0, W.surfaceAt(this.x0 + (i + 0.5) * S, this.z0 + (j + 0.5) * S, sotto));
    const put = (i, j, y) => { if (i >= 0 && j >= 0 && i < NX && j < NZ && y > H[j * NX + i]) H[j * NX + i] = y; }, I = (x) => Math.floor((x - this.x0) / S), J = (z) => Math.floor((z - this.z0) / S);
    const visti = new Set(), fune = (a, b) => { const m = Math.ceil(hyp(b[0] - a[0], b[2] - a[2], b[1] - a[1])) + 1; for (let k = 0; k <= m; k++) put(I(a[0] + (b[0] - a[0]) * k / m), J(a[2] + (b[2] - a[2]) * k / m), a[1] + (b[1] - a[1]) * k / m); };
    for (const t of W.tiles.values()) {
      for (const c of t.coll) {
        if (visti.has(c)) continue; visti.add(c);
        if (c.r) {
          if (c.y1 === undefined) continue; let b = c.bb; if (!b) { b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < c.r.length; i += 2) { b[0] = Math.min(b[0], c.r[i]); b[1] = Math.min(b[1], c.r[i + 1]); b[2] = Math.max(b[2], c.r[i]); b[3] = Math.max(b[3], c.r[i + 1]); } }
          for (let j = Math.max(0, J(b[1])); j <= Math.min(NZ - 1, J(b[3])); j++) for (let i = Math.max(0, I(b[0])); i <= Math.min(NX - 1, I(b[2])); i++) if ([[0.5, 0.5], [0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]].some(([u, v]) => inR(this.x0 + (i + u) * S, this.z0 + (j + v) * S, c.r))) put(i, j, c.yr ?? c.y1);
        } else if (c.c) {   // come js/volo.js (touch): i tronchi con la chioma, i pali
          const albero = c.b && c.b.mode === 'topple', g = W.groundAt(c.c[0], c.c[1]), h = c.y1 !== undefined ? c.y1 : g + (c.b ? (albero ? Math.max(1.5, c.b.len) : 1.6) : 9), r = c.c[2] + (albero && c.b.len > 3.5 && c.c[2] > 0.26 ? c.b.len * 0.24 : 0);
          for (let j = J(c.c[1] - r); j <= J(c.c[1] + r); j++) for (let i = I(c.c[0] - r); i <= I(c.c[0] + r); i++) put(i, j, h);
        }
      }
      for (const c of t.cavi || []) {   // le funi a parte: se sono alte ci si passa sotto
        const g = hyp(c[8] || 0, c[9] || 0) + 0.3, m = Math.ceil(hyp(c[4] - c[1], c[5] - c[2]) / 4) + 1; for (let k = 0; k <= m; k++) { const q = [c[1] + (c[4] - c[1]) * k / m, c[2] + (c[5] - c[2]) * k / m, c[3] + (c[6] - c[3]) * k / m, g], e = Math.floor(q[0] / 40) * 4096 + Math.floor(q[1] / 40); let L = this.funi.get(e); if (!L) this.funi.set(e, (L = [])); L.push(q); }
      }
    }
    for (const o of OGGETTI) if (o.x > this.x0 - 40 && o.z > this.z0 - 40 && o.x < this.x0 + NX * S + 40 && o.z < this.z0 + NZ * S + 40) o.fai({ quad: (a, b, c, d) => { for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) fune(p, q); }, ground: (x, z) => W.groundAt(x, z) });
  }
  cima(x, z) { const i = Math.floor((x - this.x0) / PASSO), j = Math.floor((z - this.z0) / PASSO); return i < 0 || j < 0 || i >= this.NX || j >= this.NZ ? 0 : this.H[j * this.NX + i]; }
  // la quota più bassa, da y in su, a cui può stare il centro di una sfera di raggio R sopra (x, z) senza toccare niente
  serve(x, z, R, y = 0) {
    const i0 = Math.floor((x - this.x0) / PASSO), j0 = Math.floor((z - this.z0) / PASSO), k = R * 1e8 + j0 * this.NX + i0; let m = this.memo.get(k);
    if (m === undefined) { m = R; const n = Math.ceil(R / PASSO); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= this.NX || j >= this.NZ) continue; const d = Math.max(0, hyp(a, b) - 0.5) * PASSO; if (d < R) { const h = this.H[j * this.NX + i] + Math.sqrt(R * R - d * d); if (h > m) m = h; } } this.memo.set(k, m); }
    y = Math.max(y, m); const L = this.funi.size ? this.vicine(x, z).filter((q) => hyp(q[0] - x, q[1] - z) < R + q[3] + 2).sort((a, b) => a[2] - b[2]) : [];
    for (const q of L) { const d = Math.max(0, hyp(q[0] - x, q[1] - z) - q[3] - 2), h = Math.sqrt(R * R - d * d); if (Math.abs(q[2] - y) < h) y = q[2] + h; } return y;   // sotto le funi se ci si sta, se no sopra
  }
  vicine(x, z) { const o = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const L = this.funi.get((Math.floor(x / 40) + i) * 4096 + Math.floor(z / 40) + j); if (L) o.push(...L); } return o; }
  // metri liberi attorno a (x, y, z), fino a max: la sfera più grande che ci sta
  margine(x, y, z, max = 40) { const n = Math.ceil(max / PASSO), i0 = Math.floor((x - this.x0) / PASSO), j0 = Math.floor((z - this.z0) / PASSO); let m = Math.min(max, y); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= this.NX || j >= this.NZ) continue; const h = this.H[j * this.NX + i], d = Math.max(0, hyp(a, b) - 0.5) * PASSO; m = Math.min(m, y >= h ? hyp(d, y - h) : d); } for (const q of this.vicine(x, z)) m = Math.min(m, hyp(q[0] - x, q[1] - z, q[2] - y) - q[3]); return m; }
}
// la linea per i punti P [x, z, y] (Catmull-Rom), N campioni a tratto: [x, z, y, indice]. chiusa: l'ultimo si ricollega al primo
export function linea(P, N = 24) {
  const n = P.length, at = (i) => P[cl(i, 0, n - 1)], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), S = [];
  for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let k = 0; k < N; k++) { const t = k / N; S.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t), i + t]); } } S.push([...P[n - 1].slice(0, 3), n - 1]); return S;
}
export function raggioMin(S, passo = 12) { let m = 1e9, dove = 0; for (let i = passo; i < S.length - passo; i++) { const p = S[i - passo], a = S[i], q = S[i + passo], A = hyp(a[0] - p[0], a[1] - p[1]), B = hyp(q[0] - a[0], q[1] - a[1]), C = hyp(q[0] - p[0], q[1] - p[1]), ar = Math.abs((a[0] - p[0]) * (q[1] - p[1]) - (a[1] - p[1]) * (q[0] - p[0])) / 2, r = A * B * C / (4 * ar || 1e-9); if (r < m) { m = r; dove = a[3]; } } return [m, dove]; }
export const lunga = (S) => { let L = 0; for (let i = 1; i < S.length; i++) L += hyp(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1], S[i][2] - S[i - 1][2]); return L; };
// il pilota: insegue un punto della linea più avanti, con la velocità vMax dove si può e meno dove si gira stretto. Gli anelli A [x, y, z, yaw, su, r]; torna
// { preso, tempo, scarti, urto, v }. Gli ingressi sono quelli della levetta: niente che un giocatore non possa fare
export function vola(M, k, S, A, vMax, ritardo = 0) {
  const W = M.world, vi = VEHICLES.findIndex((v) => v.k === k), c = new Car(W, specOf(vi)), P = c.S.volo, heli = !!P.heli, dt = 1 / 60;
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + hyp(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  // velocità ammessa in ogni punto dalla curva: quanto l'aereo sa girare (inclinazione e carico), e all'indietro quanto sa frenare
  const an = heli ? 9.81 * Math.tan(P.ti * 1.45) * 0.72 : 9.81 * Math.tan(Math.min(P.fi, 1.2)) * 0.62, V = S.map((a, i) => { const e = 9; if (i < e || i >= S.length - e) return vMax; const p = S[i - e], q = S[i + e], h = Math.abs(wrap(Math.atan2(q[0] - a[0], q[1] - a[1]) - Math.atan2(a[0] - p[0], a[1] - p[1]))), l = (L[i + e] - L[i - e]) / 2; return cl(Math.sqrt(an * l / Math.max(1e-3, h)), heli ? 8 : P.vs * 1.45, vMax); });
  const fr = heli ? 4 : 2.2; for (let i = S.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * fr * (L[i + 1] - L[i])));
  startAir(c, S[0][0], S[0][2], S[0][1], Math.atan2(S[3][0] - S[0][0], S[3][1] - S[0][1]), Math.min(vMax, V[0])); let i0 = 0, t = 0, n = 0, urto = '', last = [c.x, c.y, c.z], t0 = 0, vt = 0, nv = 0; const scarti = [], coda = []; let mar = 1e9;
  const inp = { thr: 0, brk: 0, pitch: 0, roll: 0, yaw: 0 };
  for (; t < 260 && n < A.length && i0 < S.length - 2; t += dt) {
    let b = 1e9, bi = i0; for (let d = -3; d < 30 && i0 + d < S.length; d++) { if (i0 + d < 0) continue; const q = S[i0 + d], D = hyp(q[0] - c.x, q[1] - c.z); if (D < b) { b = D; bi = i0 + d; } } i0 = bi;
    // la mira è un punto della linea poco più avanti: da lì l'arco che ci arriva, e la levetta che dà quell'inclinazione, quella salita, quella velocità
    const v = hyp(...c.A.V), ah = Math.max(heli ? 13 : 20, v * (heli ? 1.7 : 1.15 + 1.6 / P.ar)); let j = i0; while (j < S.length - 1 && L[j] - L[i0] < ah) j++; const g = S[j], psi = v < 6 ? c.yaw : Math.atan2(c.A.V[0], c.A.V[2]) + (heli ? 0.5 * wrap(c.yaw - Math.atan2(c.A.V[0], c.A.V[2])) + 0.35 * c.A.W[2] : 0), e = wrap(Math.atan2(g[0] - c.x, g[1] - c.z) - psi), D = Math.max(6, hyp(g[0] - c.x, g[1] - c.z));
    const om = 2 * Math.sin(cl(e, -1.5, 1.5)) / D * v, sale = Math.atan2(g[2] - (c.y + P.up * 0.4), D), vt0 = V[Math.min(S.length - 1, i0 + 4)], q = { thr: 0, brk: 0, pitch: 0, roll: 0, yaw: 0 };
    if (heli) { q.roll = cl(-om / Math.min(P.ya, 9.81 * Math.tan(P.ti * 1.45) / Math.max(12, v)), -1, 1); q.pitch = -cl(cl(vt0 / P.vmax, 0, 1) ** 0.8 + (vt0 - v) * 0.05, -1, 1); const w = Math.tan(sale) * v * 1.15; q.thr = cl(w / P.su, 0, 1); q.brk = cl(-w / P.giu, 0, 1); }
    else { const fm = Math.min(P.fi, Math.acos(cl(1 / Math.max(1.02, Math.min(P.nm, 0.9 * (v / P.vs) ** 2)), 0, 1))), sa = sale + Math.max(0, 0.02 * Math.abs(q.roll)); q.roll = cl(-Math.atan(v * om / 9.81) / fm, -1, 1); const u = vt0 - v; q.thr = u > 0 ? cl(u * 0.3, 0, 1) : 0; q.brk = u < -2 ? cl(-u * 0.2, 0, 1) : 0; q.pitch = cl(sa / (sa > 0 ? P.gu : P.gd), -1, 1); }
    if (process.env.TRACCIA === k && !(Math.round(t * 60) % 30)) console.log(t.toFixed(1), 'anello', n, 'v', v.toFixed(0), 'vuole', vt0.toFixed(0), 'fuori', b.toFixed(1), 'quota', (c.y + P.up * 0.4 - S[i0][2]).toFixed(1), 'e', e.toFixed(2), 'roll', q.roll.toFixed(2), 'W', c.A.W[2].toFixed(2), 'su', q.thr.toFixed(2), q.brk.toFixed(2));
    coda.push(q); Object.assign(inp, coda.length > ritardo ? coda.shift() : coda[0]); c.update(dt, inp);   // ritardo: i riflessi di una persona, in fotogrammi
    for (const f of c.events) if ((f.t === 'crash' || f.t === 'hit' || f.t === 'duro') && !urto) urto = `${f.t} ${f.how || ''} ${f.v && f.v.toFixed(0)} in ${Math.round(c.x)},${Math.round(c.y)},${Math.round(c.z)} dopo l'anello ${n}`; c.events.length = 0; vt += v; nv++;
    const a = A[n], sx = Math.sin(a[3]), cz = Math.cos(a[3]), ora = [c.x, c.y + P.up * 0.4, c.z], F = [sx * Math.cos(a[4]), Math.sin(a[4]), cz * Math.cos(a[4])], s = (X) => (X[0] - a[0]) * F[0] + (X[1] - a[1]) * F[1] + (X[2] - a[2]) * F[2], p0 = s(last), p1 = s(ora);
    if (p0 < 0 && p1 >= 0 && hyp(ora[0] - a[0], ora[2] - a[2]) < 60) { const f = p0 / (p0 - p1), X = last.map((w, i) => w + (ora[i] - w) * f); scarti.push(hyp(X[0] - a[0], X[1] - a[1], X[2] - a[2])); if (!n) t0 = t; n++; } last = ora; if (urto || !c.fly) break;
  }
  return { preso: n, tempo: t - t0, scarti, urto, v: vt / nv };
}

// chi si è lanciato, senza corpo: solo quello che js/para.js chiede al Walker
export const omino = (W, x, y, z, a) => ({ x, y, z, a, vx: 0, vy: 0, vz: 0, ground: false, swim: false, pushOut: (px, pz) => { let ox = px, oz = pz; for (const c of W.nearColliders(px, pz, 2)) if (c.c && !(c.y1 !== undefined && o.y > c.y1)) { const dx = ox - c.c[0], dz = oz - c.c[1], d = hyp(dx, dz) || 1e-3, r = c.c[2] + 0.35; if (d < r && o.y < (c.y1 ?? W.groundAt(c.c[0], c.c[1]) + 6)) { ox = c.c[0] + dx / d * r; oz = c.c[1] + dz / d * r; } } return [ox, oz]; }, murato: (px, pz) => W.nearColliders(px, pz, 1).some((c) => c.r && c.y1 !== undefined && c.y1 > o.y + 1 && !(c.y0 > o.y + 2) && inR(px, pz, c.r)) });
let o = null;
export function buttati(M, x, y, z, a, v, ali) { const P = new Paracadute({ add() { } }); o = omino(M.world, x, y, z, a); if (ali) { P.ali = ali; ali.H.VOL = { para: P }; } P.lancia(o, Math.sin(a) * v, 0, Math.cos(a) * v); return [P, o]; }
// il pilota della tuta: come vola, ma con le ali di js/tuta.js vere. S comincia nel punto del lancio
export function plana(M, S, A, ritardo = 6) {
  const ali = new Tuta({}); ali.R = { ha: 1 }; ali.pronta = true; const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + hyp(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const [P, h] = buttati(M, S[0][0], S[0][2], S[0][1], Math.atan2(S[3][0] - S[0][0], S[3][1] - S[0][1]), 45, ali), W = M.world, dt = 1 / 60, scarti = [], coda = []; let t = 0, t0 = 0, n = 0, i0 = 0, urto = '', last = [h.x, h.y, h.z], v = 0; ali.aperte = ali.volo = true;
  for (; t < 120 && n < A.length; t += dt) {
    let b = 1e9, bi = i0; for (let d = -3; d < 30 && i0 + d < S.length; d++) { if (i0 + d < 0) continue; const q = S[i0 + d], D = hyp(q[0] - h.x, q[1] - h.z); if (D < b) { b = D; bi = i0 + d; } } i0 = bi; v = hyp(P.vx, P.vy, P.vz);
    let j = i0; while (j < S.length - 1 && L[j] - L[i0] < Math.max(25, v * 1.35)) j++; const g = S[j], D = Math.max(8, hyp(g[0] - h.x, g[1] - h.z)), e = wrap(Math.atan2(g[0] - h.x, g[1] - h.z) - Math.atan2(P.vx, P.vz)), om = 2 * Math.sin(cl(e, -1.5, 1.5)) / D * v, giu = Math.atan2(h.y - g[2], D), ora = Math.atan2(-P.vy, hyp(P.vx, P.vz));
    coda.push([cl(-Math.atan(v * om / 9.81) / 1.17, -1, 1), cl((giu - 0.306) * 1.5 + (giu - ora) * 1.6, -0.75, 1)]); const q = coda.length > ritardo ? coda.shift() : [0, 0]; const f = P.step(dt, h, W, q[0], q[1]);
    if (f) urto = `a terra in ${Math.round(h.x)},${Math.round(h.y)},${Math.round(h.z)} dopo l'anello ${n}`;
    const a = A[n], F = [Math.sin(a[3]) * Math.cos(a[4]), Math.sin(a[4]), Math.cos(a[3]) * Math.cos(a[4])], qui = [h.x, h.y, h.z], s = (X) => (X[0] - a[0]) * F[0] + (X[1] - a[1]) * F[1] + (X[2] - a[2]) * F[2], p0 = s(last), p1 = s(qui); if (process.env.TRACCIA === 'tuta' && !(Math.round(t * 60) % 30)) console.log(t.toFixed(1), 'anello', n, 'v', v.toFixed(0), 'fuori', b.toFixed(1), 'quota', (h.y - S[i0][2]).toFixed(1), 'suolo', P.suolo.toFixed(0), q.map((w) => w.toFixed(2)).join(' '));
    if (p0 < 0 && p1 >= 0 && hyp(qui[0] - a[0], qui[2] - a[2]) < 80) { const k = p0 / (p0 - p1), X = last.map((w, i) => w + (qui[i] - w) * k); scarti.push(hyp(X[0] - a[0], X[1] - a[1], X[2] - a[2])); if (!n) t0 = t; n++; } last = qui; if (urto) break;
  }
  return { preso: n, tempo: t - t0, scarti, urto, v, suolo: P.suolo };
}
