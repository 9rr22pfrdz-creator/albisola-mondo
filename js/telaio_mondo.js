// Il mondo del gioco visto dalla fisica nuova (js/telaio.js): quote, muri, pali, auto in sosta, e i veicoli che si toccano fra loro. Non cambia niente di
// js/world.js, lo interroga soltanto.
import { Telaio, PASSI, G, clamp, lerp, sst } from './telaio.js';
import { DATI, inerzie } from './telaio_dati.js';
import { REG_URTI, sagoma, scontro, contatto, lasciaC, pulito } from './telaio_urti.js';
// ---------------------------------------------------------------- un veicolo qualunque del catalogo del gioco (js/vehicles.js): misure e peso suoi, baricentro e inerzie dalle regole di
// ricerca/fisica/massa.md, molle gomme e motore del parente più stretto in proporzione al peso
// i fondi della mappa: quanto tengono rispetto all'asfalto asciutto, e quanto frenano in più chi ci rotola sopra (misure e stime in ricerca/fisica/gomme.md)
export const ASFALTO = 0, PORFIDO = 1, LASTRE = 2, TERRA = 3, ERBA = 4, SABBIA = 5, FONDI = [[1, 0], [0.78, 0.004], [0.95, 0.002], [0.65, 0.015], [0.55, 0.035], [0.5, 0.08]];
const SOTTO = [LASTRE, ERBA, TERRA, TERRA, SABBIA, TERRA, TERRA, LASTRE, LASTRE, ERBA];   // dove la mappa delle superfici non dice niente vale la copertura del suolo (tile.lc)
const DUE = { scooter: 'zanzara', vintage: 'zanzara', maxi: 'gabbiano', naked: 'falco', sport: 'saetta', enduro: 'stambecco' };
const TQ = { ponente: 0.6, pulce: 0.3, falesia: 0.85, lampo: 1.4, squalo: 1.95, camoscio: 0.36, mulo: 0.5 };   // la coppia che i parenti hanno nel catalogo
const furgone = (v) => v.H > 1.95 && v.s !== 'armadio' || v.gen === 'lavoro' && v.H > 1.6 || !!v.P.van, alta = (v) => v.gen === 'suv' || /suv|armadio|monovolume|mensola|elettrica_a/.test(v.s);
const PARENTE = (v) => furgone(v) ? 'mulo' : v.s === 'fuoristrada' || v.s === 'armadio' ? 'camoscio' : v.P.mod && v.mot === 'cen' ? 'squalo' : v.gen === 'super' && !alta(v) ? 'lampo' : v.gen === 'sportiva' && v.tr ? 'falesia' : v.L < 4.1 ? 'pulce' : 'ponente';
// quanto sta su il baricentro, in parte dell'altezza del tetto (1270 veicoli NHTSA) · quanto peso sta davanti, da dove stanno motore e trazione
const ALTO = (v) => v.big ? (v.s === 'corriera' ? 0.4 : 0.36) : v.s === 'fuoristrada' ? 0.348 : v.s === 'armadio' ? 0.37 : v.gen === 'lavoro' && v.H <= 1.9 && !v.P.van ? 0.375 : furgone(v) ? 0.36 : alta(v) ? 0.388 : v.gen === 'super' || v.gen === 'sportiva' && v.H < 1.45 ? 0.367 : 0.376;
const AVANTI = (v) => v.s === 'corriera' ? 0.37 : v.big ? 0.4 : v.s === 'treruote' ? 0.38 : v.mot === 'post' ? 0.4 : v.mot === 'cen' ? 0.42 : v.ev ? (v.tr ? 0.49 : 0.57) : v.s === 'formica' ? 0.48 : v.tr === 'post' ? (v.gen === 'lavoro' ? 0.55 : 0.52) : v.tr === 'int' ? 0.56 : furgone(v) ? 0.57 : 0.61;
const FATTI = new Map();
export function datiDi(v, S = v) {
  const ch = v.k + '|' + (S.m || v.m), C = FATTI.get(ch); if (C !== undefined) return C; const D = calcola(v, S); FATTI.set(ch, D); return D;
}
function calcola(v, S) {
  if (v.boat || v.plane || v.volo || v.bici || !v.P) return null;
  if (v.two) { const B = DATI[DUE[v.P.k]]; if (!B) return null; const m = B.m - 78, q = m / B.m; return { ...B, k: v.k, m, h: B.h * 0.88, I: B.I.map((i) => i * q) }; }   // in sosta: senza chi guida, quindi più leggere
  if (DATI[v.k]) return DATI[v.k]; const P = v.P; if (!P.L) return null;
  const K = PARENTE(v), B = DATI[K], wb = P.L - P.fa - P.ra, m = S.m || v.m || B.m, q = m / B.m, davanti = AVANTI(v), a = wb * (1 - davanti), b = wb * davanti, W = v.W, H = v.H, T = W * (v.s === 'corriera' ? 0.83 : furgone(v) ? 0.875 : 0.855), R = P.wr || B.ant.r;   // v.W è la larghezza intera; P.W è metà
  const traz = v.tr || 'ant', classe = v.mot ? 'centrale' : furgone(v) ? 'furgone' : alta(v) || v.s === 'fuoristrada' ? 'fuori' : 'auto', g = (r) => ({ ...r, kt: r.kt * Math.max(0.7, q), ct: r.ct * Math.max(0.7, q), barra: r.barra * q, r: R, m: r.m * clamp(q, 0.6, 5), I: r.I * clamp(q, 0.6, 5) * (R / r.r) ** 2, smorza: r.smorza * q });
  const k = v.ev ? 1 : Math.max(0.1, (v.tq || TQ[K]) / TQ[K]), M = B.mot, mot = v.ev ? { ev: true, T: v.ev.T, P: v.ev.P, kW: v.ev.P, rec: v.ev.T * 0.22, min: 0, max: 16000, lim: 16300, C: [[0, v.ev.T], [16000, v.ev.T * 0.2]], I: 0.1, fre: 0, fk: 10, parte: 0, ritardo: 0.05 } : { ...M, T: M.T * k, kW: M.kW * k, fre: M.fre * k, fk: M.fk * k, I: M.I * clamp(k, 0.3, 4), C: M.C.map((c) => [c[0], c[1] * k]) };
  const muso = a + P.fa, coda = b + P.ra, tetto = P.dB !== undefined && P.eC !== undefined ? [clamp(muso - P.dB, -coda + 0.6, muso - 0.1), clamp(-coda + P.eC, -coda + 0.05, muso - 0.7)] : B.tetto;
  return { ...B, k: v.k, m, wb, W, H, h: H * ALTO(v), davanti, tf: T, tr: T, traz, classe, I: inerzie(m, P.L, W, H, a, b, T, classe), muso, coda, tetto, y0: Math.max(0.15, (P.y0 || 0.16) + 0.03), cda: B.cda * W * H / (B.W * B.H), mot, marce: v.ev ? [1] : B.marce, fin: v.ev ? v.fin : B.fin * R / B.ant.r, blocco: traz === 'ant' ? null : B.blocco, fre: B.fre.map((f) => f * q), mano: B.mano * q, ant: g(B.ant), post: g(B.post) };
}
// lo stesso veicolo, k volte più pesante: molle, gomme e freno a mano crescono col peso, così sta alla sua quota e si corica uguale
function pesante(D, k) { const g = (r) => ({ ...r, kt: r.kt * k, ct: r.ct * k, barra: r.barra * k, smorza: r.smorza * k, fine: r.fine * k, m: r.m * k, I: r.I * k }); return { ...D, m: D.m * k, I: D.I.map((i) => i * k), mano: (D.mano || 1500) * k, ant: g(D.ant), post: g(D.post) }; }
// ---------------------------------------------------------------- un veicolo in sosta: motore spento, freno a mano tirato e una marcia dentro. Una moto sta sul cavalletto finché non la si sposta: poi cade da dove la si spinge
const sosta = {
  reg: {}, att: {}, caduto: 'ferma', azzera() { },
  passo(t, h) {
    const D = t.D; t.aMx = t.aMy = t.aMz = 0; t.aFx = null; t.marcia = 0; (t.com || (t.com = { gas: 0 })).gas = 0; t.motK = 0; if (D.due) { t.ruote[0].Tb = 0; t.ruote[1].Tb = 60; } else {
      // dietro il freno a mano; le ruote che tirano trascinano il motore spento in prima, o il fermo del cambio nelle elettriche. Con REG_URTI.peso da 0,5 in su sono bloccate tutte e quattro: dopo una botta
      // l'auto si ferma presto. Ma se la si continua a spingere (sp: da quanto, in secondi) a passo d'uomo le ruote cedono, se no in una via stretta sarebbe un muro; e più in fretta si pianta di più, se no un'auto potente se la porta via
      const M = D.mot, n = t.traente.length, g = M && !M.ev && D.marce ? M.fre * D.marce[0] * D.fin * 0.9 / n : 0, P = clamp(REG_URTI.peso * 2, 0, 1); let cede = 1, pianta = 1;
      if (P > 0) { t.sf = (t.sf || 0) + (Math.sqrt(t.Fx * t.Fx + t.Fz * t.Fz) / (t.m * G) - (t.sf || 0)) * Math.min(1, h * 8); t.sp = clamp((t.sp || 0) + (t.sf > (t.sp > 0.5 ? 0.04 : 0.15) ? h : -2 * h), 0, 1); const k = Math.min(1, P * 4) * sst(0.4, 0.8, t.sp), v = t.vel, l = k * (1 - sst(0.6, 1.8, v)); cede = 1 - 0.9 * l; pianta = 1 - 0.65 * l + 0.6 * k * sst(1.8, 4, v); }
      t.presaK = REG_URTI.gomme * pianta; for (let i = 0; i < 4; i++) { const r = t.ruote[i], blocco = r.W * r.r * r.D.mu * t.presaK * 1.6; r.Tb = cede * Math.max((r.ant ? 0 : D.mano || 1500) + (t.traente.includes(r) ? M && M.ev ? blocco : g : 0), P * blocco); }
    }
    if (D.due && t.ritta !== false) { const l = t.lean; if (Math.abs(l) > 0.15 || t.colpo > 0.8) t.ritta = false; else t.aMz = (-l * 6 * t.m * G * t.h - (t.om[0] * t.R[6] + t.om[1] * t.R[7] + t.om[2] * t.R[8]) * -t.m * 0.8) * -1; }
  }
};
export class Mondo {
  constructor(world, x = {}) { this.world = world; this.vivi = []; this.extra = []; this.pezzi = []; this.auto_ = x.auto || null; this.rompi = x.rompi !== false; this.Due = x.Due || Telaio; this.nId = 0; this.coppie = []; this.attivi = []; this.scarti = []; this.fondo = ASFALTO; this.rotola = 0; this.posti = [0, 1, 2, 3].map(() => ({ i: NaN, j: NaN, t: null, n: 0 })); }
  aggiungi(t) { t.id = ++this.nId; this.vivi.push(t); return t; }
  togli(t) { const i = this.vivi.indexOf(t); if (i >= 0) this.vivi.splice(i, 1); for (const c of this.coppie) if (c.a === t || c.b === t) c.via = true; }
  // ---- tutti insieme: 480 volte al secondo prima si guarda chi tocca chi (una volta per coppia, forze uguali e contrarie), poi ognuno fa il suo passetto.
  // L'ordine in cui stanno nella lista non conta. inputDi(t): i comandi di chi guida, o null
  passo(dt, inputDi) {
    const V = this.vivi, A = this.attivi; A.length = 0; for (let i = 0; i < V.length; i++) { const t = V[i]; t.su_ = t.prepara(dt, inputDi ? inputDi(t) || null : null); if (t.su_) A.push(t); } if (!A.length) return; this.vicine(dt);
    const n = Math.max(1, Math.ceil(dt * PASSI - 1e-6)), h = dt / n, K = this.coppie; for (let s = 0; s < n; s++) {
      if (K.length) { for (let i = 0; i < V.length; i++) if (V[i].inC) sagoma(V[i]); for (let i = 0; i < K.length; i++) { const c = K[i]; if (!c.a.su_ && !c.b.su_ || scontro(c.a, c.b, c.C, h) <= 0) continue; const f = c.a.su_ ? c.b.su_ ? null : c.b : c.a; if (f) { if (vivace(f === c.a ? c.b : c.a)) this.desta(f, dt); else f.eF.fill(0); } } }   // due che si toccano da fermi non si tengono svegli a vicenda
      for (let i = 0; i < A.length; i++) A[i].avanza(h);
    }
    for (let i = 0; i < A.length; i++) {
      const t = A[i]; t.finisci(dt); if (t.inp || t.fermo || t.R[4] > 0.5) { t.posa = 0; continue; }   // coricato, e nessuno lo guida: appoggiato su una gomma di taglio trema un filo all'infinito, e allora lo si ferma
      const o = t.om; t.posa = t.vel < 0.25 && o[0] * o[0] + o[1] * o[1] + o[2] * o[2] < 0.5 ? (t.posa || 0) + dt : 0; if (t.posa > 1) { t.fermo = true; t.posa = 0; for (let k = 0; k < 3; k++) t.v[k] = t.om[k] = 0; }
    }
  }
  desta(t, dt) { t.sveglia(); t.su_ = t.prepara(dt, null); this.attivi.push(t); }
  // chi può toccarsi in questo fotogramma. Il contatto resta anche quando si staccano un attimo: la lamiera già piegata non spinge una seconda volta
  vicine(dt) {
    const V = this.vivi, K = this.coppie; for (const c of K) c.q = false; for (let i = 0; i < V.length; i++) { V[i].inC = false; if (V[i].pm0 !== V[i].perm) pulito(V[i]); }
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
      const a = V[i], b = V[j]; if (!a.su_ && !b.su_) continue; const x = a.p[0] - b.p[0], z = a.p[2] - b.p[2], r = raggio(a) + raggio(b) + 0.2 + (a.vel + b.vel) * dt * 1.3; if (x * x + z * z > r * r || Math.abs(a.p[1] - b.p[1]) > 4) continue; let c = null; for (const q of K) if (q.a === a && q.b === b || q.a === b && q.b === a) c = q;
      if (!c) { c = this.scarti.pop() || {}; const g = a.id < b.id; c.a = g ? a : b; c.b = g ? b : a; c.C = contatto(null); c.via = false; K.push(c); } c.q = true; a.inC = b.inC = true;
    }
    for (let i = K.length - 1; i >= 0; i--) { const c = K[i]; if (c.q && !c.via) { if (++c.C.n > 40 || c.C.z > 24) { lasciaC(c.C); c.C = contatto(null); } } else { lasciaC(c.C); c.a = c.b = c.C = null; this.scarti.push(c); K[i] = K[K.length - 1]; K.pop(); } }
  }
  suolo(x, z, y) { let g = this.world.surfaceAt(x, z, y - 0.5, 0.5); for (const p of this.pezzi) { const q = p(x, z); if (q > g && q < y) g = q; } return g; }
  // quanto tiene la strada in (x, z) a quota y, dalla mappa delle superfici con cui il gioco disegna il terreno (World.walkGrid: R asfalto, G marciapiede, B prato o sterrato; 0,5 è il bordo).
  // Lascia in fondo e rotola che cosa c'è. Dove la mappa non c'è ancora, o si è su un ponte, un molo o in galleria, è asfalto. Non crea niente
  presa(x, z, y) {
    this.fondo = ASFALTO; this.rotola = 0; const W = this.world, T = W.TILE; if (!T || !W.tiles) return 1; const i = Math.floor((x - W.x0) / T), j = Math.floor((z - W.z0) / T), s = this.posti[(i & 1) | (j & 1) << 1];
    if (s.i !== i || s.j !== j || --s.n < 0) { s.i = i; s.j = j; s.n = 500; const t = W.tiles.get(i + '_' + j); s.t = null; if (t && t.wg) { const R = t.wg.R, G = t.wg.G; for (let q = 0; q < R.length; q += 61) if (R[q] | G[q]) { s.t = t; break; } } }   // tutta nera: un riquadro senza immagine (le prove fuori dal browser)
    const t = s.t; if (!t) return 1; const g = t.wg, N = g.N, u = (x - t.ox) / T * N - 0.5, v = (z - t.oz) / T * N - 0.5, a = clamp(Math.floor(u), 0, N - 2), b = clamp(Math.floor(v), 0, N - 2), fu = clamp(u - a, 0, 1), fv = clamp(v - b, 0, 1), q = b * N + a, k0 = (1 - fu) * (1 - fv), k1 = fu * (1 - fv), k2 = (1 - fu) * fv, k3 = fu * fv;
    const asf = sst(97, 158, g.R[q] * k0 + g.R[q + 1] * k1 + g.R[q + N] * k2 + g.R[q + N + 1] * k3), B = g.B[q] * k0 + g.B[q + 1] * k1 + g.B[q + N] * k2 + g.B[q + N + 1] * k3, cubetti = B < 40; if (asf >= 1 && !cubetti) return 1; const pav = sst(97, 158, g.G[q] * k0 + g.G[q + 1] * k1 + g.G[q + N] * k2 + g.G[q + N + 1] * k3);
    if (Math.abs(y - W.groundAt(x, z)) > 0.6) return 1; let f = TERRA; if (B > 200) f = ERBA; else if (!cubetti && t.lc) { const C = W.CPT + 1; f = SOTTO[t.lc.charCodeAt(clamp(Math.floor((z - t.oz) / W.GS), 0, C - 2) * C + clamp(Math.floor((x - t.ox) / W.GS), 0, C - 2)) - 48] ?? TERRA; }
    const A = FONDI[cubetti ? PORFIDO : ASFALTO], P = FONDI[cubetti ? PORFIDO : LASTRE], S = FONDI[f]; this.fondo = asf > 0.5 ? (cubetti ? PORFIDO : ASFALTO) : pav > 0.5 ? (cubetti ? PORFIDO : LASTRE) : f; this.rotola = lerp(lerp(S[1], P[1], pav), A[1], asf); return lerp(lerp(S[0], P[0], pav), A[0], asf);
  }
  vicini(x, z, r, o) { this.world.nearColliders(x, z, r + 1.5, o); for (const c of this.extra) o.push(c); return o; }   // un metro e mezzo in più: di un autobus in sosta si vedono solo la testa e la coda
  abbatti(c, t) { if (this.rompi) this.world.smash(c.b, t.v[0], t.v[2], t.p[0], t.p[2]); else c.b.dead = true; }
  abbattiMuro(c, t) { if (this.rompi) this.world.smashWall(c, t.v[0], t.v[2]); else c.w.dead = true; }
  // un'auto in sosta toccata diventa un veicolo vero, fermo col freno a mano: chi la urta la sposta quanto è giusto
  auto(b, t) { if (b.dead || b.preso) return; b.preso = true; (this.daFare || (this.daFare = [])).push([b, t]); }
  // fra un fotogramma e l'altro: f(dati, x, z, yaw, oggetto) crea il modello; qui nasce il corpo
  sosta(dati, f) { const L = this.daFare; if (!L || !L.length) return; this.daFare = []; for (const [b] of L) { const c = b.item, D = dati(c._v); if (!D) { b.preso = false; b.car = 0; continue; } const o = this.ferma(D, c[0], c[1], c[2], c._y); this.world.takeParked(c); b.dead = true; if (f) f(o, c); } }
  ferma(D, x, z, yaw, y = null) { if (!D.due && REG_URTI.peso > 0) D = pesante(D, 1 + REG_URTI.peso / 2); const o = this.aggiungi(new (D.due ? this.Due : Telaio)(this, D, Object.create(sosta))).metti(x, z, yaw, y); o.mano = o.sta = true; o.ritta = true; return o; }
}
// si muove abbastanza da svegliare chi tocca? (la stessa soglia con cui ci si addormenta in js/telaio.js)
const vivace = (t) => { const v = t.v, o = t.om, i = t.inp; return !!i && (i.gas > 0.02 || i.freno > 0.02) || v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + o[0] * o[0] + o[1] * o[1] + o[2] * o[2] > 0.0025; };
const raggio = (t) => Math.hypot(Math.max(t.D.muso, t.D.coda), t.D.W / 2);
