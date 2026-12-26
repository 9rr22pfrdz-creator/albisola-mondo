// Autovelox al contrario (gt71): dove stanno le colonnine e quanto bisogna andare forte. Tutto calcolato, niente posti a mano:
//  - candidati: ogni 20 m di ogni strada della rete dove si guida, lontano da incroci, gallerie, caselli, corsie di parcheggi e strade private;
//  - la velocità a cui si passa viene prima da un conto veloce (rincorsa lungo la rete, curve, frenata), poi dalla fisica vera del gioco
//    (js/car.js) sul mondo vero, guidata da un pilota di prova nei due versi con due auto di serie: una berlina qualunque e la Maestrale
//    che tutti hanno dall'inizio. Il pilota prova più andature, dalla prudente all'impossibile: conta il passaggio più forte fatto senza
//    urtare niente e senza lasciare la strada;
//  - stelle: 75 e 92 per cento di quello che riesce alla berlina, 93 di quello che riesce alla Maestrale;
//  - posto della colonnina: fuori dalla carreggiata ma accanto (mai in mezzo al nulla), alla quota della strada, senza niente addosso, su un
//    marciapiede solo se resta il passo per una carrozzina, mai accanto a un posto
//    dove si parcheggia, e in vista da almeno 70 m per chi arriva;
//  - scelta: quote per tipo di strada (autostrada, statale, viali, colline, stradine, rettilinei e curve) e distanza fra l'una e l'altra.
// Un posto già pubblicato resta dov'è col suo id finché passa ancora la prova del posto; le soglie si rifanno solo con RIFAI=1.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Car, specOf, VEH, VEHICLES, root } from '../mondo_nodo.mjs';
const { zoneAt } = await import(pathToFileURL(path.join(root, 'js/hud.js')).href), hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), R1 = (v) => Math.round(v * 10) / 10;
const RB = 1, TUN = 2, PRIV = 8, DEAD = 16, LINK = 32, AISLE = 64, URB = 128;
const QUANTE = 24, LONTANE = 650, LUNGA = { 10: 2600, 8: 1100, 7: 1000 }, MEDIA = 'ponente', FORTE = 'maestrale';
// nomi inventati, uno a testa, nell'ordine in cui le colonnine si scoprono da ponente a levante
const NOMI = ['La Zia Pina', 'Occhio di Triglia', 'Il Ragioniere', 'La Suocera', 'Il Pettegolo', 'Gino Lampadina', 'La Sentinella Assonnata', 'Il Paparazzo', 'Baciccia Flash', 'La Comare Secca', 'Il Notaio', 'Palo d\'Oro', 'La Maestrina', 'Ciclope Colombo', 'Il Portinaio', 'La Perpetua', 'Fotofinish', 'Il Maresciallo Finto', 'La Curiosa', 'Guardone Onesto', 'Il Geometra', 'La Nonna Sprint', 'Stoccafisso', 'Il Cantoniere', 'La Vedetta', 'Sorridi Prego', 'Il Contastorie', 'La Bella Addormentata', 'Pesto Elettrico', 'L\'Ultimo Giapponino'];

export default async (M, prima) => {
  const net = M.J('net.json'), zones = M.J('zones.json'), W = M.world, urla = [];
  const E = net.edges.map((e, i) => { const n = e[9].length / 3, X = [], Z = [], Y = [], S = [0]; for (let k = 0; k < n; k++) { X.push(e[9][k * 3]); Z.push(e[9][k * 3 + 1]); Y.push(e[9][k * 3 + 2]); if (k) S.push(S[k - 1] + hyp(X[k] - X[k - 1], Z[k] - Z[k - 1])); } return { i, a: e[0], b: e[1], n: net.names[e[2]] || '', rank: e[3], hw: e[4], uno: e[5], f: e[7], X, Z, Y, S, L: S[n - 1] }; });
  const adj = net.nodes.map(() => []); for (const e of E) { adj[e.a].push(e); if (e.b !== e.a) adj[e.b].push(e); }
  const dirIn = (e, fine) => { const n = e.X.length, [p, q] = fine ? [n - 2, n - 1] : [1, 0], L = hyp(e.X[q] - e.X[p], e.Z[q] - e.Z[p]) || 1; return [(e.X[q] - e.X[p]) / L, (e.Z[q] - e.Z[p]) / L]; };   // verso di chi esce da quel capo
  // ---------- percorso: L metri di strada prima (o dopo) il punto, sempre dalla parte più dritta; punti [x, z, y, semilarghezza]
  function via(e0, s0, verso, L, avanti) {   // verso +1: si guida da a a b. avanti: dopo il punto, se no prima (all'indietro)
    const P = []; let e = e0, d = avanti ? verso : -verso, s = s0, tot = 0; const usati = new Set([e.i]);
    for (;;) {
      const fine = d > 0, idx = fine ? e.S.map((q, i) => i).filter((i) => e.S[i] > s + 0.01) : e.S.map((q, i) => i).filter((i) => e.S[i] < s - 0.01).reverse();
      for (const i of idx) { P.push([e.X[i], e.Z[i], e.Y[i], e.hw]); tot += Math.abs(e.S[i] - s); s = e.S[i]; } if (tot > L) break;
      const nodo = fine ? e.b : e.a, u = dirIn(e, fine); let m = null, mc = 0.72;
      for (const q of adj[nodo]) {
        if (usati.has(q.i) || q.rank < 3 || q.f & (PRIV | AISLE | RB)) continue; const daA = q.a === nodo; const senso = avanti ? daA : !daA; if (q.uno && !senso) continue;   // si percorre nel suo senso
        const v = dirIn(q, !daA).map((k) => -k), c = u[0] * v[0] + u[1] * v[1] + (q.n && q.n === e.n ? 0.1 : 0) - Math.abs(q.rank - e.rank) * 0.02; if (c > mc) { mc = c; m = [q, daA]; }
      }
      if (!m) break; e = m[0]; usati.add(e.i); d = m[1] ? 1 : -1; s = m[1] ? 0 : e.L;
    }
    return P;
  }
  const inPunto = (e, s) => { let k = 1; while (k < e.S.length - 1 && e.S[k] < s) k++; const f = (s - e.S[k - 1]) / (e.S[k] - e.S[k - 1] || 1), l = (A) => A[k - 1] + (A[k] - A[k - 1]) * f, L = e.S[k] - e.S[k - 1] || 1; return [l(e.X), l(e.Z), l(e.Y), (e.X[k] - e.X[k - 1]) / L, (e.Z[k] - e.Z[k - 1]) / L]; };
  // rincorsa + punto + uscita, a passi di 2 m, con la traiettoria di chi taglia un po' le curve restando in strada
  function pista(e, s, verso, prima, dopo) {
    const p = inPunto(e, s), A = [...via(e, s, verso, prima, false).reverse(), [p[0], p[1], p[2], e.hw], ...via(e, s, verso, dopo, true)], out = []; let qui = 0;
    const iP = via(e, s, verso, prima, false).length; let r = 0;
    for (let i = 0; i + 1 < A.length; i++) { const L = hyp(A[i + 1][0] - A[i][0], A[i + 1][1] - A[i][1]); if (i === iP) qui = out.length; for (; r < L; r += 2) { const f = r / L; out.push([0, 1, 2, 3].map((k) => A[i][k] + (A[i + 1][k] - A[i][k]) * f)); } r -= L; }
    const O = out.map((q) => [...q]); for (let g = 0; g < 60; g++) for (let i = 1; i + 1 < O.length; i++) { const x = (O[i - 1][0] + O[i + 1][0]) / 2, z = (O[i - 1][1] + O[i + 1][1]) / 2, dx = x - out[i][0], dz = z - out[i][1], d = hyp(dx, dz), m = Math.max(0.2, out[i][3] - 1.3), k = d > m ? m / d : 1; O[i][0] = out[i][0] + dx * k; O[i][1] = out[i][1] + dz * k; }
    for (let i = 0; i < O.length; i++) { const a = O[Math.max(0, i - 3)], b = O[i], c = O[Math.min(O.length - 1, i + 3)], l1 = hyp(b[0] - a[0], b[1] - a[1]), l2 = hyp(c[0] - b[0], c[1] - b[1]), h = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); O[i][4] = l1 > 0.5 && l2 > 0.5 ? Math.abs(h) / (l1 * l2) / ((l1 + l2) / 2) : 0; O[i].asse = out[i]; }
    return { O, qui };
  }
  const profilo = (O, lat, fren) => { const V = O.map((q) => Math.min(95, Math.sqrt(lat / Math.max(q[4], 1e-5)))); for (let i = V.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * fren * 2)); return V; };
  // conto veloce: berlina media, da ferma all'inizio della rincorsa
  function stima(e, s, verso) { const { O, qui } = pista(e, s, verso, LUNGA[e.rank] || 800, 160), V = profilo(O, 9, 7); let v = 0; for (let i = 0; i < qui; i++) v = Math.min(V[i + 1] ?? V[i], Math.sqrt(v * v + 2 * 2 * Math.max(0, 4.4 * (1 - (v / 56) ** 1.6)))); return { v: v * 3.6, lim: V[qui] * 3.6, k: O[qui] ? O[qui][4] : 0, lung: qui * 2, uscita: (O.length - qui) * 2 }; }

  // ---------- la prova con la fisica vera
  const S0 = { [MEDIA]: specOf(VEH[MEDIA]), [FORTE]: specOf(VEH[FORTE]) }, inp = { thr: 0, brk: 0, steer: 0, hand: 0, analog: true, wh: 0, nos: 0 };
  function corsa(P, chi, lat, fren) {
    const { O, qui } = P, V = profilo(O, lat, fren), c = new Car(W, S0[chi]); c.place(O[0][0], O[0][1], Math.atan2(O[4][0] - O[0][0], O[4][1] - O[0][1]), O[0][2] + 0.5); let i = 0, vm = 0, t = 0; const Q = O[qui].asse;
    while (t < 140) {
      while (i + 1 < O.length && hyp(O[i + 1][0] - c.x, O[i + 1][1] - c.z) < hyp(O[i][0] - c.x, O[i][1] - c.z) + 0.01) i++; if (i >= O.length - 3) break;
      const sp = c.u, la = Math.min(O.length - 1, i + Math.max(3, Math.round((3 + sp * 0.32) / 2))), dx = O[la][0] - c.x, dz = O[la][1] - c.z, D = hyp(dx, dz), a = Math.atan2(dx, dz) - c.yaw, al = Math.atan2(Math.sin(a), Math.cos(a)), kk = 2 * Math.sin(al) / Math.max(2, D);
      inp.steer = clamp(-(kk * sp * 1.0 - c.r) * 0.9 - al * 1.6, -1, 1); const vt = V[Math.min(O.length - 1, i + 1)]; inp.thr = sp < vt - 0.3 ? 1 : 0; inp.brk = sp > vt + 1 ? clamp((sp - vt) / 4, 0.2, 1) : 0;
      c.update(1 / 60, inp); t += 1 / 60; for (const e of c.events) if (e.t === 'hit' && e.v > 2 || e.t === 'smash') return { ko: 'urto ' + e.t + ' ' + (i * 2 - qui * 2), v: vm }; c.events.length = 0;
      const q = O[i].asse; if (hyp(q[0] - c.x, q[1] - c.z) > q[3] + 1.2) return { ko: 'fuori ' + (i * 2 - qui * 2), v: vm }; if (Math.abs(c.y - q[2]) > 4) return { ko: 'quota', v: vm };
      if (hyp(c.x - Q[0], c.z - Q[1]) < 10 && Math.abs(c.y - Q[2]) < 3) vm = Math.max(vm, c.kmh); if (i > qui + 25) return { v: vm };
    }
    return { ko: 'fermo', v: vm };
  }
  function prova(e, s, chi) {   // il passaggio più forte nei due versi: { v, verso, lat, note }
    let m = { v: 0 }; for (const verso of e.uno ? [1] : [1, -1]) { const P = pista(e, s, verso, LUNGA[e.rank] || 800, 160); if (P.O.length < 40) continue; for (const q of P.O) M.attorno(q[0], q[1], 0); for (const lat of [6, 8, 9.5, 11, 12.5, 14]) for (const fren of [6, 9]) { const r = corsa(P, chi, lat, fren); if (!r.ko && r.v > m.v) m = { v: r.v, verso, lat, m: P.qui * 2 }; else if (r.ko && !m.v) m.ko = r.ko; } } return m;
  }

  // ---------- posto della colonnina: { x, z, y, a } o null. Prima il lato destro di chi arriva dal verso migliore
  const libero = (x, z, y, r) => { for (const c of W.nearColliders(x, z, r + 0.5, [], true)) { if (c.r) { if (c.y1 !== undefined && c.y1 < y + 0.1 || c.y0 !== undefined && c.y0 > y + 3.7) continue; if (distR(x, z, c.r) < r) return false; } else if (c.c) { if (c.y1 !== undefined && c.y1 < y || c.y0 !== undefined && (c.y0 > y + 3 || c.y0 < y - 4)) continue; if (hyp(x - c.c[0], z - c.c[1]) < r + c.c[2]) return false; } else if (c.seg) { if (c.y !== undefined && (c.y > y + 2.4 || c.y + (c.h || 1) < y - 0.5)) continue; if (distS(x, z, c.seg) < r + (c.hw || 0.1)) return false; } } return true; };
  const distS = (x, z, [a, b, c, d]) => { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hyp(x - a - dx * t, z - b - dz * t); };
  const distR = (x, z, r) => { let b = 1e9, dentro = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1]; b = Math.min(b, distS(x, z, [xi, zi, xj, zj])); if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) dentro = !dentro; } return dentro ? 0 : b; };
  const negozi = M.J('negozi.json'), ZEB = new Map(), strisce = (x, z) => { const i = Math.floor((x - M.meta.x0) / M.meta.tile), j = Math.floor((z - M.meta.z0) / M.meta.tile), k = i + '_' + j; if (!ZEB.has(k)) ZEB.set(k, W.exists.has(k) ? M.J('t/' + k + '.json').zeb || [] : []); return ZEB.get(k); };
  const alto = (x, z, y) => W.surfaceAt(x, z, y) - W.groundAt(x, z) > 0.04 && Math.abs(W.groundAt(x, z) - y) < 1;   // sul marciapiede
  const STR = new Map(), CC = 30; for (const e of E) for (let k = 1; k < e.X.length; k++) { const n = Math.ceil((e.S[k] - e.S[k - 1]) / 15); const v = new Set(); for (let q = 0; q <= n; q++) v.add(Math.floor((e.X[k - 1] + (e.X[k] - e.X[k - 1]) * q / n) / CC) + ',' + Math.floor((e.Z[k - 1] + (e.Z[k] - e.Z[k - 1]) * q / n) / CC)); for (const c of v) { if (!STR.has(c)) STR.set(c, []); STR.get(c).push([e, k]); } }
  const daStrada = (x, z, y) => { let b = 1e9; const i = Math.floor(x / CC), j = Math.floor(z / CC); for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) for (const [e, k] of STR.get(a + ',' + c) || []) { if (Math.abs(e.Y[k] - y) > 5) continue; b = Math.min(b, distS(x, z, [e.X[k - 1], e.Z[k - 1], e.X[k], e.Z[k]]) - e.hw); } return b; };   // metri dal bordo di carreggiata più vicino, di qualunque strada
  // la sosta fa muro: una fila di furgoni davanti alla colonnina e non la si vede più
  let fila = []; const sosta = (X, Z, Y) => fila.some((c) => hyp(c.x - X, c.z - Z) < 1.2 && c.y > Y);
  const vista = (x, z, y, O, i0, passo) => { let m = 0; for (let k = 5; k < 90; k++) { const q = O[i0 + k * passo]; if (!q) break; const d = hyp(q[0] - x, q[1] - z), n = Math.ceil(d / 2); for (let i = 1; i < n; i++) { const f = i / n, X = q[0] + (x - q[0]) * f, Z = q[1] + (z - q[1]) * f, Y = q[2] + 1.3 + (y + 2.9 - q[2] - 1.3) * f; if (W.surfaceAt(X, Z, Y + 5) > Y || sosta(X, Z, Y)) return m; if (i < n - 1) for (const c of W.nearColliders(X, Z, 0.1)) { if (c.b) continue; if (c.r && (c.y1 === undefined || c.y1 > Y) && !(c.y0 > Y) && distR(X, Z, c.r) < 0.05) return m; if (c.seg && c.y < Y && c.y + (c.h || 1) > Y && distS(X, Z, c.seg) < 1.1) return m; } } m = d; } return m; };
  // barriere antirumore e reti dietro il guardrail: non fermano l'auto (t.pie, js/autostrada.js) ma coprono la colonnina a chi arriva
  const coperta = (x, z, y, O, i0, passo) => { let n = 0, k = 0; for (let j = 6; j < 40; j += 2) { const q = O[i0 + j * passo]; if (!q) break; n++; const dx = x - q[0], dz = z - q[1];
    for (const c of W.nearColliders((x + q[0]) / 2, (z + q[1]) / 2, hyp(dx, dz) / 2 + 1, [], true)) { if (!c.pie) continue; const [a, b, e, f] = c.seg, ex = e - a, ez = f - b, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6) continue; const t = ((a - q[0]) * ez - (b - q[1]) * ex) / D, u = ((a - q[0]) * dz - (b - q[1]) * dx) / D; if (t > 0 && t < 1 && u >= 0 && u <= 1 && c.y + c.h > q[2] + 1.3 + (y + 2.6 - q[2] - 1.3) * t) { k++; break; } } } return n && k / n > 0.2; };
  function posto(e, s, verso) {
    const [px, pz, py, tx, tz] = inPunto(e, s); M.attorno(px, pz, 1); const { O, qui } = pista(e, s, 1, 200, 200); const y0 = W.surfaceAt(px, pz, py + 1.5); if (Math.abs(y0 - py) > 1.2) return { no: 'quota strada' };
    fila = []; W.parkedIn(px, pz, 110, (c) => fila.push({ x: c[0], z: c[1], y: W.surfaceAt(c[0], c[1], y0 + 6) + VEHICLES[c._v].P.hr }));
    let no = 'occupato';
    for (const lato of [verso, -verso]) for (let d = 0.95; d <= 3.4; d += 0.15) {   // lato +1: a destra di chi va da a a b
      const x = px - tz * lato * (e.hw + d), z = pz + tx * lato * (e.hw + d), y = W.surfaceAt(x, z, y0 + 1); if (Math.abs(y - y0) > (e.rank === 10 ? 0.9 : 0.6)) { no = 'dislivello'; continue; }
      if (y < 0.4 || daStrada(x, z, y0) < 0.45) { no = 'in strada'; continue; } if (!libero(x, z, y, 0.62) || negozi.some((q) => hyp(q.x - x, q.z - z) < 3.5) || strisce(px, pz).some((q) => hyp(q[0] - x, q[1] - z) < 6)) { no = 'occupato'; continue; }
      let sosta = false; W.parkedIn(x, z, 4.2, () => { sosta = true; }); if (sosta) { no = 'auto in sosta'; continue; }   // dietro un'auto parcheggiata non si vede, e chi la sposta la urta
      let hi = -1e9, lo = 1e9; for (let k = 0; k < 8; k++) { const h = W.surfaceAt(x + Math.sin(k) * 0.35, z + Math.cos(k) * 0.35, y0 + 1); hi = Math.max(hi, h); lo = Math.min(lo, h); } if (hi - lo > 0.5) { no = 'pendio'; continue; }
      const mar = alto(x, z, y0); if (mar) { let w = 0; for (let k = 0.2; k < 4 && alto(x - tz * lato * k, z + tx * lato * k, y0) && libero(x - tz * lato * k, z + tx * lato * k, y, 0.1); k += 0.1) w = k; if (w < 1.2) { no = 'marciapiede stretto'; continue; } }
      const va = vista(x, z, y, O, qui, -1), vb = e.uno ? va : vista(x, z, y, O, qui, 1); if (Math.max(va, vb) < 70 || Math.min(va, vb) < 40) { no = `nascosta ${va | 0} ${vb | 0}`; continue; } if (coperta(x, z, y, O, qui, -1) || !e.uno && coperta(x, z, y, O, qui, 1)) { no = 'dietro una barriera'; continue; }
      return { x: R1(x), z: R1(z), y: Math.round(y * 100) / 100, a: +Math.atan2(tx, tz).toFixed(3), d: +d.toFixed(2), mar, va: va | 0, vb: vb | 0, sx: R1(px), sz: R1(pz) };
    }
    return { no };
  }

  // ---------- candidati e tipi
  const C = [];
  for (const e of E) {
    if (e.rank < 2 || e.f & (RB | TUN | PRIV | AISLE | LINK) || e.L < 60) continue; if (e.rank <= 3 && e.f & DEAD) continue;
    for (let s = 30; s <= e.L - 30; s += 20) { const p = inPunto(e, s); if (p[0] < M.meta.x0 + 90 || p[1] < M.meta.z0 + 90 || p[0] > M.meta.x0 + M.meta.ntx * M.meta.tile - 90 || p[1] > M.meta.z0 + M.meta.ntz * M.meta.tile - 90) continue; if ((net.tolls || []).some((q) => hyp(q[0] - p[0], q[1] - p[1]) < 260)) continue; C.push({ e, s, x: p[0], z: p[1], y: p[2] }); }
  }
  for (const c of C) { const a = stima(c.e, c.s, 1), b = c.e.uno ? a : stima(c.e, c.s, -1); c.verso = b.v > a.v ? -1 : 1; Object.assign(c, b.v > a.v ? b : a); c.curva = c.k > 1 / 260; const r = c.e.rank; c.tipo = r === 10 ? 'autostrada' : c.y > 110 && r >= 5 ? (c.curva ? 'monte in curva' : 'monte') : r >= 8 ? (c.curva ? 'statale in curva' : 'statale') : r === 7 ? 'provinciale' : r === 6 ? (c.curva ? 'collina in curva' : 'viale') : r === 5 ? (c.curva ? 'via in curva' : c.e.f & URB ? 'via' : 'campagna') : 'stradina'; c.zona = (zoneAt(zones, c.x, c.z) || {}).name || ''; }
  const TIPI = { autostrada: [3, 150], monte: [2, 75], 'monte in curva': [2, 60], 'statale in curva': [3, 80], statale: [2, 105], provinciale: [2, 90], 'collina in curva': [3, 70], viale: [2, 95], 'via in curva': [2, 60], via: [2, 80], campagna: [2, 70], stradina: [1, 55] };
  if (process.env.CONTA) { const N = {}; for (const c of C) { const q = N[c.tipo] = N[c.tipo] || { n: 0, buoni: 0, max: 0 }; q.n++; if (c.v > TIPI[c.tipo][1]) q.buoni++; q.max = Math.max(q.max, c.v | 0); } console.log(N); }
  // ---------- scelta: a giro, un tipo per volta, la più veloce per il suo tipo e lontana dalle altre; le zone già prese valgono meno
  const presi = [], zN = new Map(), ZT = {};
  const vecchi = (prima || []).map((q) => { let b = null, bd = 1e9; for (const c of C) { const d = hyp(c.x - q.x, c.z - q.z); if (d < bd) { bd = d; b = c; } } return { q, c: b, d: bd }; });
  for (const { q, c } of vecchi) { M.attorno(q.x, q.z, 1); const y = W.surfaceAt(q.x, q.z, q.y + 1); const { O, qui } = c ? pista(c.e, c.s, 1, 200, 200) : {}; if (!c || !libero(q.x, q.z, y, 0.5) || Math.abs(y - q.y) > 0.6 || coperta(q.x, q.z, y, O, qui, -1) || !c.e.uno && coperta(q.x, q.z, y, O, qui, 1)) { urla.push('non va più: ' + q.id + ' ' + q.n); continue; } presi.push({ ...c, vecchia: q, p: { x: q.x, z: q.z, y: Math.round(y * 100) / 100, a: q.a } }); ZT[c.tipo] = (ZT[c.tipo] || 0) + 1; zN.set(c.zona, (zN.get(c.zona) || 0) + 1); }
  const voto = (c) => { const dm = Math.min(...presi.map((q) => hyp(q.x - c.x, q.z - c.z)), 4000); if (dm < LONTANE || c.uscita < 80) return -9; return (c.v / TIPI[c.tipo][1] - 1) + Math.min(1, dm / 3500) * 0.9 - (zN.get(c.zona) || 0) * 0.45 - (presi.some((q) => q.e.n && q.e.n === c.e.n) ? 0.5 : 0); };
  const buoni = new Map(); for (const t in TIPI) buoni.set(t, C.filter((c) => c.tipo === t && c.v > TIPI[t][1]));
  let giro = 0; while (presi.length < QUANTE && giro++ < 60) for (const t in TIPI) {
    if (presi.length >= QUANTE || (ZT[t] || 0) >= TIPI[t][0]) continue; const L = buoni.get(t).map((c) => [voto(c), c]).filter((q) => q[0] > -1.2).sort((a, b) => b[0] - a[0]); let fatti = 0;
    for (const [, c] of L) { if (fatti++ > 150) break; if (!c.p) c.p = posto(c.e, c.s, c.verso); if (c.p.no) { const k = t + ': ' + c.p.no.replace(/ \d.*/, ''); (ZT.no = ZT.no || {})[k] = (ZT.no[k] || 0) + 1; continue; } presi.push(c); ZT[t] = (ZT[t] || 0) + 1; zN.set(c.zona, (zN.get(c.zona) || 0) + 1); break; }
    buoni.set(t, buoni.get(t).filter((c) => !c.p || !c.p.no));
  }
  console.log('scelti', presi.length, JSON.stringify(ZT));
  if (process.env.CONTA) for (const c of presi) console.log(c.tipo, c.zona, c.e.n, c.v | 0, JSON.stringify(c.p)); if (process.env.CONTA > 1) return prima;
  // ---------- soglie
  const usati = new Set((prima || []).map((q) => q.id)), nomi = new Set(presi.filter((q) => q.vecchia).map((q) => q.vecchia.n)); let nid = 1, ln = 0; const out = [];
  presi.sort((a, b) => (a.vecchia ? 0 : 1) - (b.vecchia ? 0 : 1) || a.x - b.x);
  for (const c of presi) {
    if (c.vecchia && !process.env.RIFAI) { out.push(c.vecchia); continue; }
    const m = prova(c.e, c.s, MEDIA), f = prova(c.e, c.s, FORTE); if (m.v < 35 || f.v < 40) { console.log('PROVA MALE', c.tipo, c.zona, c.e.n, JSON.stringify([m, f]), c.v | 0); continue; }
    const vm = Math.min(m.v, f.v), vf = Math.max(m.v, f.v); let s1 = Math.round(vm * 0.75), s2 = Math.round(vm * 0.92), s3 = Math.round(vf * 0.93); if (s3 < s2 + 5) s3 = s2 + 5; if (s1 > s2 - 6) s1 = s2 - 6;
    let id = c.vecchia && c.vecchia.id, n = c.vecchia && c.vecchia.n; if (!id) { while (usati.has('v' + nid)) nid++; id = 'v' + nid; usati.add(id); while (nomi.has(NOMI[ln])) ln++; n = NOMI[ln++]; nomi.add(n); }
    out.push({ id, n, x: c.p.x, z: c.p.z, y: c.p.y, a: c.p.a, s: [s1, s2, s3], w: c.zona, v: c.e.n });
    console.log(id.padEnd(4), n.padEnd(24), c.tipo.padEnd(17), c.zona.padEnd(22), (c.e.n || '-').slice(0, 26).padEnd(26), `stima ${c.v | 0} media ${m.v | 0} (${m.lat}) forte ${f.v | 0} (${f.lat}) soglie ${s1}/${s2}/${s3} rincorsa ${m.m} m, a ${c.p.d ?? '-'} m, ${c.p.mar ? 'marciapiede' : 'ciglio'}, vista ${c.p.va}/${c.p.vb}`, c.p.x, c.p.z);
  }
  for (const u of urla) console.log(u); return out;
};
