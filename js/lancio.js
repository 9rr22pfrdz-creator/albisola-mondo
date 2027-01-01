// Caduta libera e vela, il corpo (gt63): le pose del paracadutista costruite dalle direzioni delle ossa, non da una clip, così si fondono
// di continuo secondo l'aria e i comandi: stacco dal mezzo, arco a pancia in giù, picchiata, frenata, virata, mano alla maniglia e
// strattone, seduto nell'imbracatura con le mani ai comandi, gambe pronte vicino a terra, corpo molle, schianto. Il volo è in js/para.js.
// Spazio: quello dell'eroe (x a sinistra, y in su, z avanti); a riposo il corpo è in piedi, braccia lungo i fianchi, rotazioni a zero.
import * as THREE from 'three';
import { BI, qmul, qax, qnl, qrot, qinv, qdir, ik2, add, nrm, cross } from './persona.js?v=gt101';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// una posa: [braccio 3, avambraccio 3, coscia 3, stinco 3 (direzioni, lato sinistro: il destro è specchiato), piede disteso, schiena inarcata, testa indietro]; D: il destro, se è diverso
const P = {
  arco: { S: [1, 0.12, -0.24, 0.34, 1, 0.16, 0.42, -1, -0.16, 0.18, -0.66, -0.80, 0.75], sc: 0.42, te: 0.62 },
  giu: { S: [0.42, -1, -0.46, 0.60, -1, -0.24, 0.13, -1, -0.04, 0.09, -1, -0.24, 1.0], sc: 0.12, te: 0.42 },
  largo: { S: [1, 0.30, 0.06, 0.72, 0.85, 0.34, 0.56, -1, 0.10, 0.34, -1, -0.30, 0.5], sc: 0.12, te: 0.55 },
  stacco: { S: [0.95, 0.42, 0.26, 0.62, 0.72, 0.62, 0.24, -0.86, 0.62, 0.12, -1, -0.42, 0.4], D: [1, 0.18, 0.05, 0.75, 0.55, 0.7, 0.26, -1, -0.10, 0.14, -0.86, -0.70, 0.7], sc: 0.05, te: 0.12 },
  // (gt71) tuta alare: braccia aperte e tese, gambe larghe, punte dei piedi; in picchiata le ali si stringono, tirando si scava il petto e le mani vanno avanti e giù
  ala: { S: [1, -0.20, -0.05, 1, -0.33, 0.03, 0.44, -1, -0.05, 0.40, -1, -0.10, 1.15], sc: 0.16, te: 0.62 },
  alaGiu: { S: [0.80, -0.86, -0.12, 0.74, -1, -0.03, 0.27, -1, -0.03, 0.25, -1, -0.10, 1.25], sc: 0.05, te: 0.50 },
  alaSu: { S: [1, 0.02, 0.10, 1, -0.10, 0.34, 0.50, -1, 0.14, 0.44, -1, 0.02, 0.95], sc: 0.02, te: 0.72 },
  prova: { S: [1, -0.36, 0.10, 1, -0.30, 0.20, 0.27, -1, 0.03, 0.25, -1, -0.05, 0.03], sc: -0.02, te: -0.03 },   // in negozio, davanti allo specchio: in piedi a braccia aperte
  apre: { S: [0.72, 0.95, 0.05, 0.12, 1, 0.30, 0.34, -1, -0.12, 0.18, -0.9, -0.55, 0.8], D: [0.62, -0.62, -0.62, 0.05, -0.92, 0.12, 0.34, -1, -0.12, 0.18, -0.9, -0.55, 0.8], sc: 0.34, te: 0.2 },   // la destra alla maniglia sul fianco, l'altra davanti alla testa a fare pari
  seduto: { S: [0.7, -0.5, 0.2, 0.3, 0.4, 0.8, 0.17, -0.88, 0.50, 0.10, -1, -0.20, 0.42], D: [0.7, -0.5, 0.2, 0.3, 0.4, 0.8, 0.15, -0.94, 0.40, 0.12, -1, -0.30, 0.5], sc: 0, te: -0.10 },
  piedi: { S: [0.8, -0.55, 0.3, 0.55, -0.1, 0.9, 0.14, -1, 0.30, 0.06, -1, -0.20, 0.06], D: [0.8, -0.55, 0.3, 0.55, -0.1, 0.9, 0.12, -1, 0.14, 0.07, -1, -0.34, 0.16], sc: 0, te: -0.15 },
  molle: { S: [0.85, 0.35, -0.62, 0.55, 0.62, -0.62, 0.30, -1, -0.34, 0.14, -0.9, -0.62, 0.7], D: [0.95, -0.12, -0.55, 0.8, 0.12, -0.8, 0.36, -1, -0.12, 0.2, -0.8, -0.85, 0.7], sc: 0.35, te: 0.05 },
  carponi: { S: [0.20, -0.10, 1, 0.10, 0.02, 1, 0.14, -0.22, 1, 0.06, -1, -0.16, 1.1], D: [0.24, 0.12, 1, 0.12, 0.10, 1, 0.16, -0.05, 1, 0.08, -1, -0.10, 1.1], sc: -0.05, te: 0.35 },   // chi non è morto si tira su: carponi, poi un ginocchio a terra, poi in piedi
  ginocchio: { S: [0.25, -0.75, 0.75, -0.10, -0.55, 0.9, 0.16, -0.25, 1, 0.06, -1, -0.10, 0.05], D: [0.45, -1, 0.15, 0.15, -0.95, 0.4, 0.14, -1, 0.02, 0.06, -0.12, -1, 0.9], sc: -0.18, te: 0.15 },
  ritto: { S: [0.22, -1, 0.02, 0.10, -1, 0.24, 0.10, -1, 0.20, 0.06, -1, -0.18, 0.02], D: [0.22, -1, -0.04, 0.10, -1, 0.20, 0.10, -1, 0.10, 0.06, -1, -0.26, 0.05], sc: -0.04, te: 0 },
  terra: { S: [1, 0.42, 0.10, 0.42, 1, 0.02, 0.24, -1, 0.02, 0.34, -1, -0.03, 1.25], D: [0.8, -0.62, 0.10, 1, 0.10, 0.02, 0.36, -1, 0.02, 0.10, -1, -0.06, 1.25], sc: 0.02, te: 0.10 },
};
for (const p of Object.values(P)) p.D = p.D || p.S;
const mesci = (o, p, k) => { if (k <= 0) return; if (k > 1) k = 1; for (let i = 0; i < 13; i++) { o.S[i] += (p.S[i] - o.S[i]) * k; o.D[i] += (p.D[i] - o.D[i]) * k; } o.sc += (p.sc - o.sc) * k; o.te += (p.te - o.te) * k; };
const SPINA = ['hips', 'sp1', 'sp2', 'sp3', 'neck', 'head'], TUTTE = [...SPINA, 'clavR', 'uarmR', 'foreR', 'handR', 'clavL', 'uarmL', 'foreL', 'handL', 'thighR', 'shinR', 'footR', 'toeR', 'thighL', 'shinL', 'footL', 'toeL'];

export class Corpo {
  // V (js/para.js): { fase 0 cade, 1 apre, 2 vela; t, ta secondi dal lancio e dalla maniglia; e vela aperta 0..1; k virata, br freno (+) o picchiata (-); vx vy vz; ha rotta;
  // roll, pit della vela; suolo metri sotto i piedi; stato 'vola' | 'molle' | 'schianto' | 'acqua'; pend pendenza sotto (schianto); guarda, alzo: dove guarda la camera }
  constructor(V) { this.V = V; this.o = { S: new Array(13).fill(0), D: new Array(13).fill(0), sc: 0, te: 0 }; this.W = null; this.nuovo = true; this.occhi = [0, 1.6, 0.1]; }
  via() { this.nuovo = this.nn = true; this.pt = 0.12; this.vt = 0; this.tw = 0; this.rz = 0; this.vr = 0; this.b = [0, 0]; this.sy = 0; this.sp = 0; this.pz = 0; this.T = 0; this.gir = 0; this.gv = 0; this.ts = 0; }
  corpo(B, A, dt) {
    const V = this.V, W = this.W || (this.W = B.LQ.map(() => [0, 0, 0, 1])), PP = this.P || (this.P = B.LQ.map(() => [0, 0, 0])), o = this.o; this.T += dt; const T = this.T;
    const v = Math.hypot(V.vx, V.vy, V.vz), giu = -V.vy, av = V.vx * Math.sin(V.ha) + V.vz * Math.cos(V.ha), aria = V.stato === 'schianto' || V.stato === 'acqua' ? 0 : Math.min(1.6, (v / 55) ** 2), e = V.fase ? V.e : 0, br = V.br, k = V.k;
    if (B.mats) { this.u = B.mats[0].userData.aria.value; this.u.set(0.016 * aria * (1 - 0.7 * e), T); }
    // ---- che posa: pesi continui
    const S0 = P.stacco; for (let i = 0; i < 13; i++) { o.S[i] = S0.S[i]; o.D[i] = S0.D[i]; } o.sc = S0.sc; o.te = S0.te;
    const arco = Math.min(sst(4, 17, v), sst(0.12, 0.95, V.t)); mesci(o, P.arco, arco); mesci(o, P.giu, sst(0.05, 1, -br) * arco); mesci(o, P.largo, sst(0.05, 1, br) * arco * (V.fase ? 1 - e : 1));
    const T7 = V.ali && V.ali.vis > 0 && V.stato === 'vola' ? V.ali : null, al = T7 ? sst(0, 1, T7.vis) : 0; if (al > 0) { mesci(o, P.ala, al); mesci(o, P.alaGiu, al * sst(0.05, 1, -T7.tira)); mesci(o, P.alaSu, al * sst(0.05, 1, T7.tira)); }   // (gt71)
    const pv = V.stato === 'prova'; if (pv) { mesci(o, P.prova, 1); V.passa(dt); const l = 0.025 * Math.sin(T * 1.3); o.S[1] += l; o.D[1] += l; o.S[4] += l; o.D[4] += l; }   // (gt71) la tuta in prova (js/tuta.js)
    const pr = V.fase ? 1 : 0, mano = V.fase ? sst(0, 0.26, V.ta) * (1 - sst(0.36, 0.8, V.ta)) : 0; mesci(o, P.apre, mano); if (mano > 0) o.D[5] += 1.3 * Math.sin(Math.PI * mano) * (1 - 0.4 * mano);   // la mano ci arriva passando davanti al petto: il gomito non si ribalta mai
    const sed = pr * sst(0.42, 1.25, V.ta); mesci(o, P.seduto, sed);
    // vicino a terra, piano: gambe sotto. Coi piedi pronti anche chi salta da pochi metri senza aprire
    const tti = V.stato === 'vola' && giu > 0.5 ? V.suolo / giu : 9; this.pz += ((V.fase === 2 ? sst(1.5, 0.45, tti) : v < 21 ? sst(0.95, 0.35, tti) : 0) - this.pz) * Math.min(1, dt * 9); mesci(o, P.piedi, this.pz * (V.fase ? 1 : 0.9));
    if (V.stato === 'molle') mesci(o, P.molle, sst(0, 0.35, V.ts)); const st = V.stato === 'schianto', aq = V.stato === 'acqua'; let bal = 0; if (st || aq) { this.ts += dt; const u = this.ts; bal = st ? Math.max(0, Math.sin(clamp(u / 0.52, 0, 1) * Math.PI)) * clamp((V.urto - 14) / 60, 0, 0.55) : 0; mesci(o, P.molle, 0.6 * sst(0.04, 0.2, u) * (1 - sst(0.3, 0.55, u))); mesci(o, P.terra, Math.max(1 - sst(0.05, 0.2, u), sst(0.36, 0.6, u)) * sst(0, 0.05, u)); }
    const su = st ? V.su : 0, s1 = sst(0, 0.38, su), s2 = sst(0.36, 0.72, su), s3 = sst(0.70, 1, su); if (su > 0) { mesci(o, P.carponi, s1); mesci(o, P.ginocchio, s2); mesci(o, P.ritto, s3); }
    // virata: il braccio e il ginocchio di dentro scendono nel vento, quelli di fuori si alzano; l'aria fa tremare le estremità, e le tiene vive un dondolio lento
    const g = arco * (1 - sed) * (st || aq ? 0 : 1) * (1 - 0.88 * al), kv = clamp(k, -1, 1) * g, tr = aria * (1 - 0.6 * e) * 0.030, len = 0.055 * g;
    for (const [q, s] of [[o.S, 1], [o.D, -1]]) {
      const f = kv * s, a = T * (s > 0 ? 1 : 1.07) + (s > 0 ? 0 : 2.1); q[1] += 0.10 * f; q[2] -= 0.30 * f; q[5] -= 0.34 * f; q[8] -= 0.16 * f; q[11] -= 0.22 * f; q[6] += 0.05 * Math.abs(f);
      q[2] += tr * 0.5 * Math.sin(a * 61) + len * Math.sin(a * 2.3); q[5] += tr * Math.sin(a * 83 + 1) + len * Math.sin(a * 1.9 + 1); q[3] += tr * Math.sin(a * 71) + len * 0.8 * Math.sin(a * 1.3 + 2); q[8] += tr * 0.4 * Math.sin(a * 57 + 3) + len * 0.7 * Math.sin(a * 1.6 + 4); q[11] += tr * 1.3 * Math.sin(a * 78 + 2) + len * Math.sin(a * 2.1 + 5); q[9] += tr * Math.sin(a * 67 + 4) + len * 0.6 * Math.sin(a * 1.1);
    }
    if (al > 0 && !pv) {   // ali aperte: la mano di dentro scende e quella di fuori sale, le punte tremano; in stallo braccia e gambe cedono a scatti
      const f = clamp(T7.phi, -1.2, 1.2) * al, m = T7.st * al, S = o.S, D = o.D, n = Math.sin(T * 13.1) * 0.5 + Math.sin(T * 7.7 + 1) * 0.5; S[2] -= 0.13 * f; D[2] += 0.13 * f; S[5] -= 0.20 * f; D[5] += 0.20 * f; S[1] += 0.10 * f; D[1] -= 0.10 * f; S[8] += 0.07 * f; D[8] -= 0.07 * f;
      S[2] += m * (0.20 * n + 0.10); D[2] += m * (0.10 - 0.24 * n); S[5] += m * 0.34 * n; D[5] -= m * 0.30 * n; S[8] += m * 0.16 * n; D[8] -= m * 0.18 * n; const l = 0.022 * al * Math.sin(T * 1.7); S[2] += l; D[2] += l * 0.7; S[4] += 0.02 * al * Math.sin(T * 2.3 + 1); D[4] += 0.02 * al * Math.sin(T * 2.1);
    }
    // ---- assetto del corpo: la pancia va incontro all'aria. Appena fuori da un aereo il vento viene da davanti (si sta quasi dritti), poi da sotto;
    // in picchiata si scende di testa. Aperta la vela le spalle si fermano e le gambe tirano avanti e indietro come un pendolo, fino a calmarsi
    let tp, w, z; if (V.stato === 'molle') { this.gv += (1.5 * sst(3, 14, v) - this.gv) * Math.min(1, dt); this.pt += this.gv * dt; this.vt = 0; tp = this.pt; w = 0; z = 1; }
    else if (pv) { tp = 0; w = 26; z = 1; }
    else if (st || aq) { tp = Math.PI / 2 + (st ? V.pend : 0); if (su > 0) { tp += (1.40 - tp) * s1; tp += (0.42 - tp) * s2; tp += (0.10 - tp) * s3; } w = 26; z = 1; }
    else if (V.fase && V.ta > 0.4) { tp = V.pit * 0.55 - 0.10 * this.pz; w = 4.6 + 2 * e; z = 0.3 + 0.35 * sst(1.6, 4, V.ta); }
    else { const f = Math.atan2(giu, Math.max(0.01, av)), c = 1.5 + 0.92 * Math.max(0, -br) - 0.16 * Math.max(0, br); tp = 0.16 + (clamp(f, -0.2, 1.7) - 0.16) * sst(3, 13, v); tp += (c - tp) * sst(10, 34, giu); tp += (0.12 - tp) * this.pz; w = 4.4; z = 0.85;
      if (al > 0) { const q = 1.571 + clamp(T7.gam - 0.30 - 0.24 * T7.tira + 0.30 * T7.st, -0.7, 1.25); tp += (1.5 + (q - 1.5) * sst(5, 24, Math.hypot(V.vx, V.vz)) - tp) * al; w = 4.4 + 2.2 * al; } }   // (gt71) il muso va dove va la traiettoria, con l'incidenza delle ali: tirando si alza prima lui
    const G = Math.PI * 2; if (st || aq || V.fase) { while (this.pt - tp > Math.PI) this.pt -= G; while (this.pt - tp < -Math.PI) this.pt += G; }
    if (w) { const n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n; for (let i = 0; i < n; i++) { this.vt += (w * w * (tp - this.pt) - 2 * z * w * this.vt) * h; this.pt += this.vt * h; } if (!st && !aq && V.fase) { this.pt = clamp(this.pt, -1.1, 2.4); } }
    const tw = st || aq ? 0 : kv * 0.55 * (1 - e) + (V.stato === 'molle' ? 0.5 * Math.sin(V.ts * 1.7) : 0.05 * g * Math.sin(T * 1.7)); this.tw += (tw - this.tw) * Math.min(1, dt * 6); this.rz += (V.roll * (st || aq ? 0 : 1) + (al > 0 ? (T7.phi + 0.16 * T7.st * Math.sin(T * 5.3)) * al : 0) - this.rz) * Math.min(1, dt * (5 + 9 * al));
    const H = W[BI.hips]; qmul(Q1, qax(0, 0, 1, this.rz), qax(1, 0, 0, this.pt)); qmul(H, Q1, qax(0, 1, 0, this.tw));
    // ---- schiena e testa: la testa guarda dove guarda il giocatore, fin dove arriva il collo
    const sc = o.sc, lib = (st && !su) || aq || V.stato === 'molle' ? 0 : 1, my = clamp(V.guarda, -1.15, 1.15) * 0.75 * lib + (st ? 1.0 * (1 - s1) : 0), mp = clamp(-V.alzo * 0.35, -0.3, 0.3) * lib; this.sy += (my - this.sy) * Math.min(1, dt * 5); this.sp += (mp - this.sp) * Math.min(1, dt * 5);
    qmul(W[BI.sp1], H, qax(1, 0, 0, -sc * 0.3)); qmul(W[BI.sp2], H, qax(1, 0, 0, -sc * 0.68)); const C = W[BI.sp3]; qmul(C, H, qax(1, 0, 0, -sc)); const te = o.te + this.sp;
    qmul(W[BI.neck], C, qax(1, 0, 0, -te * 0.4)); qmul(Q1, W[BI.neck], qax(0, 1, 0, this.sy)); qmul(W[BI.head], Q1, qax(1, 0, 0, -te * 0.6)); copia(W[BI.clavR], C); copia(W[BI.clavL], C);
    // ---- gambe
    for (const [s, q, x] of [['L', o.S, 1], ['R', o.D, -1]]) {
      const a = nrm([q[6] * x, q[7], q[8]]), b = nrm([q[9] * x, q[10], q[11]]), h = nrm(add([0.15, 0, 0], cross(a, b))), t = W[BI['thigh' + s]], n = W[BI['shin' + s]], f = W[BI['foot' + s]];
      qmul(t, H, qdir(a, h)); qmul(n, H, qdir(b, h)); qmul(f, n, qax(1, 0, 0, q[12] + aria * 0.05 * Math.sin(T * 73 + x))); qmul(W[BI['toe' + s]], f, qax(1, 0, 0, q[12] * 0.25));
    }
    // ---- dove sta il corpo: in caduta gira attorno alla pancia, appeso attorno alle spalle (dove tirano le funi), a terra sta basso
    const bd = B.D_(), app = V.fase ? sst(0.36, 0.95, V.ta) : 0, q0 = qrot(H, [0, 0.14, 0]), q1 = qrot(H, [0, 0.44, 0]), y = st ? 0.17 + bal + 0.34 * s1 + 0.03 * s2 + 0.38 * s3 : aq ? 1.33 : 0; const Hp = pv ? [0, B.hipY - 0.035 * B.legL, 0] : st || aq ? [0, y, 0] : [-(q0[0] + (q1[0] - q0[0]) * app), (1.10 - q0[1]) * (1 - app) + (1.41 - q1[1]) * app, -(q0[2] + (q1[2] - q0[2]) * app)];
    PP[0][0] = Hp[0]; PP[0][1] = Hp[1]; PP[0][2] = Hp[2]; const fk = (n) => { const i = BI[n], b = bd[i], p = PP[b.p], r = qrot(W[b.p], b.o), t = PP[i]; t[0] = p[0] + r[0]; t[1] = p[1] + r[1]; t[2] = p[2] + r[2]; return t; }; for (let i = 1; i < 6; i++) fk(SPINA[i]);
    // ---- braccia: dalla posa, e sotto la vela dalle mani ai comandi (tirando un lato, o tutti e due per frenare, la mano scende fino al fianco)
    const mani = pr * sst(0.55, 1.15, V.ta) * (st || aq || V.stato === 'molle' ? 0 : 1);
    for (const [s, q, x, j] of [['L', o.S, 1, 0], ['R', o.D, -1, 1]]) {
      let a = nrm([q[0] * x, q[1], q[2]]), b = nrm([q[3] * x, q[4], q[5]]); fk('clav' + s); const sh = fk('uarm' + s);
      const bt = clamp(Math.max(0, br) + Math.max(0, -k * x) * 0.75, 0, 1) * V.e; this.b[j] += (bt - this.b[j]) * Math.min(1, dt * 7);
      if (mani > 0) {
        const m = this.b[j], osc = 0.012 * Math.sin(T * 3.1 + j * 2), Tm = add(sh, qrot(C, [x * (0.03 + 0.07 * m), 0.43 - 0.80 * m + osc, 0.10 + 0.10 * Math.sin(m * Math.PI) + 0.02])), hx = nrm(qrot(C, [0.5 + 0.5 * m, 0, x * (-1 + 1.6 * m)])), r = ik2(sh, Tm, B.l('fore' + s), B.l('hand' + s) + 0.075, hx, -1), iq = qinv(C);
        const d1 = qrot(iq, qrot(r[0], GIU)), d2 = qrot(iq, qrot(r[1], GIU)); a = nrm(add(a.map((v) => v * (1 - mani)), d1, mani)); b = nrm(add(b.map((v) => v * (1 - mani)), d2, mani));
      }
      const h = nrm(add([0.05, 0, -0.22 * x], cross(b, a))), u = W[BI['uarm' + s]], f = W[BI['fore' + s]]; qmul(u, C, qdir(a, h)); qmul(f, C, qdir(b, h)); qmul(W[BI['hand' + s]], f, qax(0, 0, 1, x * ((0.28 * g + aria * 0.07 * Math.sin(T * 91 + x)) * (1 - mani))));
      B.fingers(A, s, Math.max(mani * 0.92, x < 0 ? mano : 0, 0.10 + 0.2 * (1 - arco)));
    }
    const Z = this.Z || (this.Z = B.LQ.map(() => [0, 0, 0, 1])); for (const n of TUTTE) { const i = BI[n], b = bd[i]; if (b.p < 0) copia(Q1, W[i]); else qmul(Q1, qinv(W[b.p]), W[i]); const z = Z[i];
      // nessun osso scatta: al massimo 11 gradi in un sessantesimo (il doppio nell'urto)
      if (!this.nn) { const d = Math.min(1, Math.abs(z[0] * Q1[0] + z[1] * Q1[1] + z[2] * Q1[2] + z[3] * Q1[3])), a = 2 * Math.acos(d), m = ((st && !su) || aq ? 24 : 11.5) * dt; if (a > m) qnl(Q1, z, Q1, m / a); } copia(z, Q1); copia(A.Q[i], Q1); } this.nn = false;
    A.H[0] = Hp[0] / B.legL; A.H[1] = (Hp[1] - B.hipY) / B.legL; A.H[2] = Hp[2] / B.legL;
    const t = PP[BI.head], oc = add(t, qrot(W[BI.head], [0, 0.09, 0.10])); this.occhi[0] = oc[0]; this.occhi[1] = oc[1]; this.occhi[2] = oc[2];
  }
}
const GIU = [0, -1, 0], Q1 = [0, 0, 0, 1], copia = (o, a) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; o[3] = a[3]; };

// lo zaino con la vela e gli spallacci: sul petto del burattino (che segue le ossa), si vede solo durante il lancio
export function zaino(mat) {
  const Ps = [], C = [], box = (x, y, z, w, h, d, c, s = 1, rz = 0) => { const co = Math.cos(rz), si = Math.sin(rz), p = (a, b, e) => { const q = (e > 0) === (z > 0) ? s : 1, X = a * w / 2 * q, Y = b * h / 2 * q; return [x + X * co - Y * si, y + X * si + Y * co, z + e * d / 2]; }, F = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]]; for (const f of F) for (const i of [0, 1, 2, 0, 2, 3]) { Ps.push(...p(...f[i])); C.push(...c); } };
  const N = [0.03, 0.035, 0.045], R = [0.62, 0.10, 0.03], G = [0.10, 0.11, 0.12]; box(0, 0.23, -0.185, 0.30, 0.42, 0.13, N, 0.8); box(0, 0.32, -0.255, 0.21, 0.05, 0.012, R); box(0, 0.13, -0.253, 0.19, 0.012, 0.012, G); for (const s of [-1, 1]) { box(s * 0.115, 0.30, 0.145, 0.045, 0.26, 0.02, N, 1, s * 0.12); box(s * 0.115, 0.455, 0.02, 0.05, 0.03, 0.27, N); }
  box(0, 0.27, 0.152, 0.23, 0.028, 0.018, G); box(-0.155, 0.20, 0.135, 0.03, 0.055, 0.03, R);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Ps, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.visible = false; return m;
}

// altimetro: quota sul suolo e velocità, piccoli, in basso al centro; «APRI» col tasto quando la quota è quella minima utile
export class Altimetro {
  constructor() { this.k = ''; this.t = 0; }
  crea() { const e = this.el = document.createElement('div'); e.id = 'cad'; e.innerHTML = '<div id="cadA"><span></span>APRI</div><div id="cadN"><b></b><small>m</small><b></b><small>km/h</small></div>'; document.querySelector('#hud').appendChild(e); this.b = e.querySelectorAll('#cadN b'); this.ta = e.querySelector('#cadA span'); }
  // avviso: 0 niente, 1 è ora, 2 subito
  mostra(dt, on, q, v, avviso, tasto) {
    if (!this.el) { if (!on) return; this.crea(); } if ((this.t -= dt) > 0 && on === this.on) return; this.t = 0.09; this.on = on; q = Math.max(0, q); q = q > 300 ? Math.round(q / 10) * 10 : Math.round(q); v = Math.round(v * 3.6);
    const k = on ? q + '|' + v + '|' + avviso + tasto : ''; if (k === this.k) return; this.k = k; this.el.className = !on ? '' : 'show' + (avviso === 2 ? ' subito' : avviso ? ' ora' : ''); if (!on) return; this.b[0].textContent = q.toLocaleString('it-IT', { useGrouping: 'always' }); this.b[1].textContent = v; if (this.tt !== tasto) { this.tt = tasto; this.ta.innerHTML = tasto; }
  }
}
