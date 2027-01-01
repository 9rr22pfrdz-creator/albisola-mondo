// I numeri delle cinque due ruote per js/telaio_due.js: pesi, geometria dello sterzo, molle, motori, gomme. Masse e inerzie dei pezzi sono quelle misurate di una
// GSX-R1000 (Sharp, Evangelou, Limebeer 2004) riportate in proporzione di peso e passo; passo, inclinazione dello sterzo, avancorsa e pesi sono delle schede dei
// mezzi veri della stessa taglia. Fonti e tipo di ogni numero: ricerca/fisica/moto_teoria.md, paragrafo 3. In fondo le tabelle di chi guida, scritte da
// `node tools/prova_due.mjs --tabelle`: se cambiano i numeri qui sopra vanno rifatte. Unità: metri, chili, secondi, newton, radianti (gradi dove scritto).
const coppia = (T, kW, giu, su, lim) => {   // coppia piena da giu in poi, finché la potenza non arriva al massimo; poi la potenza tiene fino a su e cala
  const C = [[500, T * 0.45], [giu, T]], w = (r) => r * Math.PI / 30, rp = kW * 1000 / T * 30 / Math.PI; if (rp > giu) C.push([rp, T]); const a = Math.max(rp, giu); for (let i = 1; i <= 3; i++) { const r = a + (su - a) * i / 3; C.push([r, Math.min(T, kW * 1000 / w(r))]); } C.push([lim, kW * 1000 / w(lim) * 0.9]); return C;
};
const motore = (T, kW, min, giu, su, lim, x) => ({ T, kW, min, max: su, lim, C: coppia(T, kW, giu, su, lim), ritardo: 0.06, ...x });
// gomme da moto, «formula magica»: coefficienti pubblicati da Sharp 2004 (tabelle I-III). Anteriore 120/70, posteriori 160 e 180; Fz0 si adatta al peso del mezzo
const COMUNI = { Cx: 1.6064, pEx: [0.0263, 0.27056, -0.0769, 1.1268], pKx: [25.94, -4.233, 0.3369] };
const GOMME = {
  p160: { ...COMUNI, Fz0: 1600, pDx: [1.2017, -0.0922], Cy: 0.93921, pDy: [1.1524, -0.01794, -0.06531], pEy: [-0.94635, -0.09845, -1.6416], pKy: [26.601, 1.0167, 1.4989, 0.52567, -0.24064, 0.7667, 0], Cg: 0.50732, Eg: -4.7481, Ct: 1.3115, qB: [10.354, 4.3004, -0.34033, -0.13202, 10.118, -1.0508], qD: [0.20059, 0.05282, -0.21116, -0.15941, 0.30941, 0, 0.10037, 0], qE: [-3.9247, 10.809, 0.9836], qH: [-0.04908, 0], sig: [9.694e-6, -1.333e-8, 1.898e-9] },
  a120: { ...COMUNI, Fz0: 1100, pDx: [1.381, -0.04143], Cy: 0.8327, pDy: [1.3, 0, 0], pEy: [-1.2556, -3.2068, -3.998], pKy: [22.841, 2.1578, 2.5058, -0.08088, -0.22882, 0.69677, -0.03077], Cg: 0.86765, Eg: -15.815, Ct: 1.0917, qB: [10.486, -0.001154, -0.68973, 1.0411, 27.445, -1.0792], qD: [0.19796, 0.06563, 0.2199, 0.21866, 0.3682, 0.1218, 0.25439, -0.17873], qE: [-0.91586, 0.11625, 1.4387], qH: [-0.003789, -0.01557], sig: [8.633e-6, 3.725e-8, 8.389e-10] },
  p180: { ...COMUNI, Fz0: 1600, pDx: [1.355, -0.0603], Cy: 0.9, pDy: [1.3, 0, 0], pEy: [-2.2227, -1.669, -4.288], pKy: [15.791, 1.6935, 1.4604, 0.669, 0.18708, 0.45512, 0.013293], Cg: 0.61397, Eg: -19.99, Ct: 1.3153, qB: [10.041, -1.61e-8, -0.76784, 0.73422, 16.39, -0.35549], qD: [0.26331, 0.030987, -0.62013, 0.98524, 0.50453, 0.36312, -0.19168, -0.40709], qE: [-0.19924, -0.017638, 3.6511], qH: [-0.028448, -0.009862], sig: [9.694e-6, -1.333e-8, 1.898e-9] },
};
// corpo: quanto si sente chi guida quando la butta giù col corpo (mezzi alti e leggeri: di più); lesta: sveltezza di quel mezzo; svelta: oltre quale sveltezza le sue gomme non ne danno
// di più; calma: fin dove arriva per lui la guida «da città» (1 = 27-45 km/h). Queste le ha scelte tools/prova_vera.mjs: la corsa di piega deve restare dentro i numeri delle moto vere
// dalla scheda ai pezzi. massa: il mezzo col pieno; pil: chi guida; h, qa: altezza del baricentro e quota di peso davanti, con chi guida seduto. Qui x è avanti dal
// punto dove tocca la ruota dietro e z è l'altezza; js/telaio_due.js li porta sul baricentro
function due(k, s) {
  const e = s.eps * Math.PI / 180, L = s.wb, off = s.Ra * Math.sin(e) - s.trail * Math.cos(e), ax = (z) => L + s.trail - z * Math.tan(e), P = (z, d) => [ax(z) + d * Math.cos(e), z + d * Math.sin(e)];   // P: un punto lungo lo sterzo, all'altezza z e d più avanti
  const mt = s.massa + s.pil, su = s.pil * 0.468, ba = s.pil * 0.3, Lo = Math.sqrt(s.Lb ** 2 - (s.zPer - s.Rp) ** 2), Na = mt * 9.81 * s.qa, Np = mt * 9.81 - Na;
  const avan = { m: s.mAvan, c: P(s.hAvan, -0.005), I: [1.341, 1.584, 0.4125].map((i) => i * s.mAvan / 9.99 * (s.hAvan / 0.77) ** 2) }, fod = { m: s.mFod, c: P(s.Ra * 1.15, off * 0.5), I: [0.15, 0.15, 0.02].map((i) => i * s.mFod / 7.25) }, ra = { m: s.mRa, c: [L, s.Ra], Ia: s.IRa, Id: s.IRa * 0.56 }, rp = { m: s.mRp, c: [0, s.Rp], Ia: s.IRp, Id: s.IRp * 0.6 };
  const braccio = { m: s.mBr, c: [s.Lb * (s.unit ? 0.55 : 0.36), (s.Rp + s.zPer) / 2], I: [0.0025, 0.0324, 0.0324, 0].map((i) => i * s.mBr * (s.Lb / 0.55) ** 2) }, busto = { m: su, c: [s.xBus, s.busto], perno: [s.xBus - 0.05, s.busto - 0.3], I: [1.428, 1.347, 0.916, -0.443].map((i) => i * su / 33.68), k: 380 * su / 33.68, cs: 34 * su / 33.68 }, bacino = { m: ba, c: [s.xBus - 0.07, s.busto - 0.33] };
  const B = [avan, fod, ra, rp, braccio, busto, bacino], mT = mt - B.reduce((a, b) => a + b.m, 0), x = (mt * s.qa * L - B.reduce((a, b) => a + b.m * b.c[0], 0)) / mT, z = (mt * s.h - B.reduce((a, b) => a + b.m * b.c[1], 0)) / mT, kk = (mT + ba) / 165.13 * (L / 1.41) ** 2;   // il telaio è quel che resta per far tornare peso e baricentro
  const ruota = (W, kt, N, rho, g, R) => ({ r: R + N / kt, m: W.m, I: W.Ia, kt, ct: 250, tondo: rho, rol: s.rol, mu: 1.3 * s.mu, ap: 0.13, kp: 0.12, cam: 0.5, G: { ...GOMME[g], Fz0: GOMME[g].Fz0 * N / (g[0] === 'a' ? 1153 : 1305), R0: rho, mu: s.mu }, sens: 0.05, lun: 1.04, cx: 1.45, cy: 1.3, rx: 2.6, ry: 2.5, slit: 0.05, sx: 0.1, sy: 0.18, smorza: 700, barra: 0, fine: 1.2e5, rc: 0, anti: g[0] === 'a' ? 0 : 0.3, hz: 1.8, zb: 0.3, zr: 0.5 });   // da sens in poi: quel che serve quando la moto è a terra da sola (js/telaio.js)
  return { k, due: true, m: mt, wb: L, h: s.h, davanti: s.qa, I: [mt * 0.18 * (L / 1.4) ** 2, mt * 0.15 * (L / 1.4) ** 2, mt * 0.12], W: s.W, H: s.H, tetto: [0, 0], y0: 0.18, rigida: 1e5, blocco: null, traz: 'post', retro: 0, muso: L * (1 - s.qa) + s.fa, coda: L * s.qa + s.ra, cda: s.cda * 0.95, hAria: s.hAria - s.h, clf: 0, clr: 0, piega: s.piega, corpo: s.corpo || 1, svelta: s.svelta || 1.35, lesta: s.lesta || 1, calma: s.calma || 1, resa: s.resa || 0.92, mot: s.mot, marce: s.marce, cvt: s.cvt, fin: s.fin, fre: s.fre, pil: { m: s.pil, lato: 0.16, dietro: 0.2, avanti: 0.16 },
    ant: { ...ruota(ra, s.kta, Na, s.rhoa, 'a120', s.Ra), su: s.corsaA * 0.68, giu: s.corsaA * 0.32 }, post: { ...ruota(rp, s.ktp, Np, s.rhop, s.g, s.Rp), su: s.corsaP * 0.68, giu: s.corsaP * 0.32 },
    P: { eps: e, sterzo: [ax(0.749), 0.749], perno: [s.Lb, s.zPer], telaio: { m: mT, c: [x, z], I: [11.085 * kk - ba * 0.06, 22.013 * kk - ba * 0.06, 14.982 * kk, 3.691 * kk] }, avan, fod, ra, rp, braccio, busto, bacino, cSter: s.cSter, fineS: s.fineS * Math.PI / 180, kTors: s.kTors, cTors: 100, Lo, Ra: s.Ra, Rp: s.Rp,
      forca: { k: s.kA, cc: s.cA * 0.7, cr: s.cA * 1.3, su: s.corsaA * 0.68, giu: s.corsaA * 0.32, fine: 2e6 }, mono: { k: s.kP * Lo * Lo, prog: 0.6, cc: s.cP * 0.7 * Lo * Lo, cr: s.cP * 1.3 * Lo * Lo, su: s.corsaP * 0.68 / Lo, giu: s.corsaP * 0.32 / Lo }, catena: s.unit ? null : { Rc: s.corona, Rp: s.pign, x: s.Lb + 0.075, z: s.zPer }, Imot: s.mot.I } };
}
// fa, ra: quanto sporge oltre le ruote; W, H: ingombro. piega: quella massima di quel tipo di mezzo (pedane e gomme), in gradi
export const DATI_DUE = {
  // naked di media cilindrata (Yamaha MT-07: passo 1,40, 24,8 gradi, avancorsa 90 mm, 184 kg col pieno, 120/70 e 180/55)
  falco: due('falco', { wb: 1.40, eps: 24.8, trail: 0.090, massa: 184, pil: 78, h: 0.60, qa: 0.475, busto: 1.20, xBus: 0.50, Ra: 0.299, Rp: 0.312, mAvan: 9.5, hAvan: 0.80, mFod: 7.2, mRa: 11.5, mRp: 14, IRa: 0.47, IRp: 0.60, kta: 1.3e5, ktp: 1.41e5, rhoa: 0.06, rhop: 0.09, mu: 0.93, rol: 0.015, mBr: 7, Lb: 0.53, zPer: 0.37, kA: 17000, cA: 1400, corsaA: 0.13, kP: 19000, cP: 2000, corsaP: 0.13, corona: 0.106, pign: 0.041, cSter: 4, fineS: 35, cda: 0.47, hAria: 0.85, kTors: 9.3e4, g: 'p180',
    fa: 0.36, ra: 0.36, W: 0.76, H: 1.16, piega: 47, corpo: 1.05, lesta: 1.12, mot: motore(68, 54, 1300, 5500, 9000, 9800, { I: 0.018, fre: 11, fk: 3, parte: 3800 }), marce: [2.9, 2.05, 1.6, 1.32, 1.13, 1.0], fin: 4.9, fre: [1060, 360] }),
  // supersportiva 1000 (R1, CBR, GSX-R: 1,41, 24 gradi, 98 mm, 201 kg, 120/70 e 190/55)
  saetta: due('saetta', { wb: 1.41, eps: 24, trail: 0.098, massa: 201, pil: 78, h: 0.585, qa: 0.495, busto: 1.14, xBus: 0.50, Ra: 0.299, Rp: 0.316, mAvan: 10, hAvan: 0.77, mFod: 7.25, mRa: 11.5, mRp: 14.5, IRa: 0.46, IRp: 0.64, kta: 1.3e5, ktp: 1.41e5, rhoa: 0.06, rhop: 0.095, mu: 1, rol: 0.015, mBr: 8, Lb: 0.57, zPer: 0.40, kA: 20000, cA: 2100, corsaA: 0.12, kP: 20000, cP: 2800, corsaP: 0.125, corona: 0.108, pign: 0.041, cSter: 7, fineS: 27, cda: 0.33, hAria: 0.72, kTors: 1e5, g: 'p180',
    fa: 0.34, ra: 0.33, W: 0.68, H: 1.14, piega: 51, corpo: 0.92, lesta: 1.13, mot: motore(112, 145, 1500, 8500, 13000, 14000, { I: 0.014, fre: 14, fk: 3.5, parte: 5000, ritardo: 0.05 }), marce: [2.6, 2.05, 1.72, 1.48, 1.32, 1.2], fin: 4.4, fre: [1150, 330] }),
  // enduro stradale (Yamaha Ténéré 700: 1,595, 27 gradi, 105 mm, 205 kg, 90/90-21 e 150/70-18)
  stambecco: due('stambecco', { wb: 1.595, eps: 27, trail: 0.105, massa: 205, pil: 78, h: 0.70, qa: 0.47, busto: 1.33, xBus: 0.57, Ra: 0.345, Rp: 0.330, mAvan: 10.5, hAvan: 0.95, mFod: 8, mRa: 13, mRp: 15, IRa: 0.71, IRp: 0.85, kta: 1.25e5, ktp: 1.35e5, rhoa: 0.048, rhop: 0.075, mu: 0.83, rol: 0.018, mBr: 7, Lb: 0.58, zPer: 0.43, kA: 11000, cA: 1150, corsaA: 0.21, kP: 14500, cP: 1800, corsaP: 0.20, corona: 0.115, pign: 0.038, cSter: 6.5, fineS: 38, cda: 0.63, hAria: 1.0, kTors: 9.3e4, g: 'p160',
    fa: 0.33, ra: 0.36, W: 0.84, H: 1.3, piega: 42, corpo: 1.38, lesta: 0.97, svelta: 1.3, mot: motore(68, 54, 1400, 5000, 8800, 9600, { I: 0.018, fre: 11, fk: 3, parte: 3400 }), marce: [2.85, 2.05, 1.6, 1.3, 1.09, 0.96], fin: 5.9, fre: [1060, 420] }),
  // scooter 50 (Piaggio Zip: 1,215, 94 kg, 100/80-10 e 120/70-10; sterzo stimato)
  zanzara: due('zanzara', { wb: 1.215, eps: 26.5, trail: 0.075, massa: 94, pil: 72, h: 0.60, qa: 0.40, busto: 1.13, xBus: 0.42, Ra: 0.206, Rp: 0.210, mAvan: 6, hAvan: 0.68, mFod: 3.5, mRa: 5, mRp: 5.5, IRa: 0.15, IRp: 0.17, kta: 1.1e5, ktp: 1.2e5, rhoa: 0.05, rhop: 0.06, mu: 0.76, rol: 0.02, mBr: 22, Lb: 0.42, zPer: 0.26, kA: 9500, cA: 700, corsaA: 0.07, kP: 16000, cP: 1100, corsaP: 0.075, unit: true, cSter: 1.5, fineS: 42, cda: 0.5, hAria: 0.85, kTors: 3.3e4, g: 'p160',
    fa: 0.3, ra: 0.36, W: 0.66, H: 1.2, piega: 36, corpo: 1.36, calma: 0.8, lesta: 1.01, svelta: 1.22, resa: 0.85, mot: motore(4.6, 2.8, 1700, 5000, 7200, 8600, { I: 0.005, fre: 0.8, fk: 0.35, parte: 4600, cvt: 7000 }), cvt: [2.4, 0.95], fin: 12.5, fre: [330, 170] }),
  // scooterone (Honda SH300i: 1,438, 27,5 gradi, 98 mm, 169 kg di cui 104 dietro, 110/70-16 e 130/70-16)
  gabbiano: due('gabbiano', { wb: 1.438, eps: 27.5, trail: 0.098, massa: 169, pil: 78, h: 0.60, qa: 0.40, busto: 1.20, xBus: 0.50, Ra: 0.277, Rp: 0.290, mAvan: 8, hAvan: 0.80, mFod: 6.5, mRa: 9.5, mRp: 11, IRa: 0.40, IRp: 0.65, kta: 1.25e5, ktp: 1.35e5, rhoa: 0.055, rhop: 0.065, mu: 0.84, rol: 0.018, mBr: 42, Lb: 0.48, zPer: 0.31, kA: 14000, cA: 1100, corsaA: 0.115, kP: 24000, cP: 1900, corsaP: 0.095, unit: true, cSter: 2, fineS: 40, cda: 0.55, hAria: 0.9, kTors: 6.3e4, g: 'p160',
    fa: 0.36, ra: 0.44, W: 0.76, H: 1.46, piega: 41, corpo: 1.54, lesta: 1.01, svelta: 1.22, resa: 0.86, mot: motore(28, 20, 1600, 5000, 7800, 8600, { I: 0.012, fre: 5, fk: 1.5, parte: 3800, cvt: 7000 }), cvt: [2.5, 0.78], fin: 7.6, fre: [640, 400] }),
};
// ---- tabelle di chi guida (MANI), una riga per velocità: v; coppia ferma e sterzo a 0, 15, 30, 45 gradi di piega; quanto ci vuole in più per ogni rad/s di piega e per ogni
// rad/s² (coppia, poi sterzo); correzione per errore di piega, di velocità di piega, di sterzo, per la velocità dello sterzo, per l'errore che resta
export const MANI = {
  falco: [
    [2.5, 0, 0, -16.25, 0.4441, -17.875, 0.5803, -19.663, 0.5803, 56.36, -10.55, -0.7544, 0.0126, 362.3, 86.2, -94.5, -17.6, 133.4],
    [3.5, 0, 0, -13.94, 0.2422, -18.5, 0.3855, -26.17, 0.4356, 26.15, -5.6, -0.3112, -0.0266, 305.4, 86.4, -96.8, -15.8, 154.8],
    [5, 0, 0, -10.41, 0.1174, -18.62, 0.2049, -19.86, 0.253, 8.88, -3.84, -0.11, -0.0281, 269.8, 73.5, -139.4, -22.3, 152.2],
    [7, 0, 0, -8.12, 0.0567, -16.88, 0.1023, -20.25, 0.1327, -1.38, -3.43, -0.0383, -0.0196, 245.2, 91.2, -83.9, -30, 187.9],
    [10, 0, 0, -6.73, 0.0244, -14.99, 0.0439, -19.53, 0.0581, -10.47, -3.63, -0.0119, -0.0114, 228.6, 89.4, -93.3, -45, 195.5],
    [14, 0, 0, -6, 0.0091, -13.73, 0.0157, -18.49, 0.0205, -19.32, -3.69, -0.0049, -0.0064, 166, 56.6, -74.5, -41.7, 167.3],
    [20, 0, 0, -5.3, 0.0009, -12.37, 0.0005, -16.83, -0.0002, -30.65, -3.7, -0.0046, -0.0034, 161.5, 27.4, 0, -25.8, 140.4],
    [28, 0, 0, -2.48, -0.003, -6.21, -0.0068, -6.98, -0.0109, -44.59, -3.69, -0.0065, -0.0021, 211.5, 15, 0, -11.2, 148],
    [40, 0, 0, 0.81, -0.0054, 1.42, -0.0113, 4.23, -0.0178, -64.56, -3.66, -0.0104, -0.0016, 243.7, 5.3, 0, -6.5, 152.1],
    [58, 0, 0, 1.71, -0.0077, 3.55, -0.0146, 6.76, -0.0226, -93.23, -3.57, -0.0201, -0.002, 235.3, -18.8, 0, -4.5, 135.4]],
  saetta: [
    [2.5, 0, 0, 0, 0.4477, 0, 0.4477, 0, 0.4477, 68.25, -14.64, -0.7635, 0.0267, 2308, 371, 0, -45, 78.5],
    [3.5, 0, 0, -16.61, 0.2447, -22.22, 0.3878, -31.5, 0.4357, 33.02, -7.63, -0.3211, -0.0186, 306.3, 88.7, -105.2, -14.7, 157.9],
    [5, 0, 0, -12.72, 0.1181, -22.63, 0.2061, -25.21, 0.2533, 12.66, -4.77, -0.1153, -0.0245, 258.6, 76.5, -131.7, -21.5, 150.9],
    [7, 0, 0, -10.18, 0.057, -20.88, 0.1027, -25.97, 0.1328, 0.71, -3.87, -0.0408, -0.0179, 268.3, 100.4, -104.6, -43.1, 191],
    [10, 0, 0, -8.66, 0.0245, -18.88, 0.0442, -25.41, 0.0582, -9.1, -3.9, -0.013, -0.0106, 223.7, 85.9, -91.6, -45, 189.7],
    [14, 0, 0, -7.87, 0.0092, -17.58, 0.016, -24.41, 0.0208, -18.56, -3.9, -0.0054, -0.006, 172.5, 58.7, -78, -45, 170.4],
    [20, 0, 0, -7.15, 0.0011, -16.19, 0.0008, -22.72, 0.0003, -30.29, -3.87, -0.0046, -0.0032, 149.9, 28.4, 0, -36, 140.7],
    [28, 0, 0, -4.08, -0.0026, -9.56, -0.0064, -12.17, -0.0102, -44.51, -3.85, -0.0062, -0.0019, 197.4, 15.9, 0, -24.4, 144.2],
    [40, 0, 0, -0.56, -0.005, -1.51, -0.0108, -0.4, -0.0168, -64.83, -3.82, -0.0093, -0.0013, 234.8, 5.2, 0, -11.2, 151.5],
    [58, 0, 0, 0.2, -0.0067, 0.15, -0.0135, 1.64, -0.0206, -94.3, -3.74, -0.0154, -0.0011, 249.2, -10.7, 0, -3.3, 151],
    [80, 0, 0, 1.31, -0.0082, 2.68, -0.0155, 4.76, -0.0236, -129.1, -3.56, -0.0266, -0.0016, 223.3, -47.5, 0, 0, 123.3]],
  stambecco: [
    [2.5, 0, 0, -16.03, 0.5195, -17.633, 0.6301, -19.396, 0.6301, 97.34, -18.56, -1.0067, 0.0428, 417.3, 93.3, -118.3, -20.1, 118.5],
    [3.5, 0, 0, -15.63, 0.298, -13.53, 0.4484, -11.43, 0.5988, 46.02, -8.81, -0.4359, -0.0203, 343.9, 98.4, -120.7, -18.2, 150.6],
    [5, 0, 0, -11.5, 0.1508, -16.35, 0.2529, -11.29, 0.3002, 17.08, -5.12, -0.1617, -0.031, 303.6, 76.3, -175.8, -25, 139.5],
    [7, 0, 0, -8.29, 0.0774, -15.36, 0.1336, -14.23, 0.1653, 1.64, -4.16, -0.0599, -0.0236, 270.3, 74.3, -201.2, -22.9, 160.9],
    [10, 0, 0, -6.24, 0.0379, -13.09, 0.0636, -14.68, 0.0769, -11.68, -4.44, -0.0206, -0.0143, 225.8, 61.3, -220, -17.4, 164.5],
    [14, 0, 0, -5.16, 0.0194, -11.39, 0.0294, -13.59, 0.0311, -23.61, -4.56, -0.0088, -0.0082, 191.2, 45.8, -160, -10.2, 159.4],
    [20, 0, 0, -4.26, 0.0094, -9.71, 0.0109, -11.69, 0.0055, -38.55, -4.6, -0.0062, -0.0045, 183.8, 26.3, 0, -3.8, 151.3],
    [28, 0, 0, -1.41, 0.0049, -3.55, 0.0022, -1.7, -0.0086, -56.72, -4.63, -0.0077, -0.0028, 230.5, 14.9, 0, -1.6, 155.9],
    [40, 0, 0, 1.9, 0.0023, 4, -0.0028, 10.38, -0.0253, -82.55, -4.64, -0.0121, -0.0021, 264, 4.4, 0, -1.4, 158.9],
    [52, 0, 0, 2.52, 0.0009, 5.44, -0.0055, 8.36, -0.0119, -107.33, -4.62, -0.0196, -0.0026, 242.8, -24.1, 0, -8.1, 132.6]],
  zanzara: [
    [2.5, 0, 0, -7.66, 0.3965, -10.07, 0.5577, -11.077, 0.6964, 20.2, -2.6, -0.5954, -0.0328, 250.2, 56.4, -58.5, -10.8, 104.4],
    [3.5, 0, 0, -5.91, 0.2166, -9.16, 0.3458, -12.41, 0.475, 8.78, -1.48, -0.233, -0.0436, 223.7, 52.5, -69.2, -11.3, 115.2],
    [5, 0, 0, -4.17, 0.1084, -8.17, 0.184, -8.59, 0.2241, 2.26, -1.26, -0.0802, -0.0319, 201.4, 42.2, -107.6, -12.8, 112.7],
    [7, 0, 0, -3.13, 0.0556, -6.89, 0.0938, -7.97, 0.1155, -1.83, -1.37, -0.0276, -0.0196, 184.5, 36.3, -165.5, -10.5, 112.9],
    [10, 0, 0, -2.5, 0.0272, -5.82, 0.0425, -7, 0.049, -5.47, -1.5, -0.0086, -0.0107, 153.7, 28.1, -197, -6.2, 105.6],
    [16, 0, 0, -2.05, 0.0103, -4.91, 0.0112, -5.98, 0.0065, -10.85, -1.57, -0.0031, -0.0047, 119.3, 19.2, -159.9, -2.1, 96.3]],
  gabbiano: [
    [2.5, 0, 0, -13.81, 0.4709, -15.43, 0.6333, -16.973, 0.6632, 49.44, -7.08, -0.803, 0.0024, 351.2, 77.3, -86, -15.2, 128.5],
    [3.5, 0, 0, -11.56, 0.2628, -14.13, 0.4098, -18.07, 0.4586, 21.86, -3.48, -0.324, -0.0348, 305.9, 76.9, -93.4, -14.5, 151.3],
    [5, 0, 0, -8.12, 0.132, -13.94, 0.2243, -13.23, 0.2704, 6.64, -2.51, -0.1138, -0.0323, 281.5, 65.9, -145.8, -19.9, 148],
    [7, 0, 0, -5.88, 0.0676, -12.03, 0.1168, -13.27, 0.1449, -2.32, -2.51, -0.04, -0.0214, 219.5, 52.8, -151.1, -13.8, 142.8],
    [10, 0, 0, -4.52, 0.0332, -10.06, 0.055, -12.07, 0.0657, -10.36, -2.79, -0.0129, -0.0121, 185.8, 38.2, -182.8, -7.8, 132.4],
    [14, 0, 0, -3.81, 0.0169, -8.78, 0.025, -10.78, 0.0253, -18.24, -2.89, -0.0055, -0.0067, 162.4, 26.9, -159.9, -2.1, 126.8],
    [20, 0, 0, -3.16, 0.0081, -7.47, 0.0087, -9.11, 0.0026, -28.49, -2.93, -0.0049, -0.0035, 143.5, 12.5, 0, 0, 115.8],
    [28, 0, 0, -0.68, 0.0042, -2.05, 0.0011, -0.23, -0.01, -41.25, -2.94, -0.0074, -0.0021, 194.8, 6.7, 0, 0, 129.9],
    [38, 0, 0, 2.06, 0.0023, 4.32, -0.0027, 10.08, -0.0267, -56.54, -2.92, -0.012, -0.0017, 221.9, -0.9, 0, -2.3, 135.5]],
};
