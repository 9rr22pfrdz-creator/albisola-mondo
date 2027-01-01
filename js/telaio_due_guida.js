// Chi guida la moto vera (js/telaio_due.js). Chi gioca chiede con la levetta quanto vuole curvare; qui si decide la piega che ci vuole e la corsa per arrivarci, e poi
// si fa l'unica cosa che fa un motociclista: spingere sul manubrio e spostare il corpo. Il resto (sterzo che va dalla parte sbagliata, ruote che escono, piega) lo fa la moto.
//   levetta → curva chiesta (in g) → piega che la regge → corsa di piega a campana, con l'inerzia delle braccia → coppia al manubrio, con mezzo decimo di ritardo
// La coppia è quella che serve a quella corsa (tabelle MANI di js/telaio_due_dati.js, ricavate dal modello) più una correzione cedevole: buche, gas e freno si sentono.
// Aiuti dichiarati, tutti in passo() e tutti spinte da fuori (Mas, Mal, Mim), con il loro cursore:
//  · corpo: una parte della spinta che la butta giù la dà il corpo di chi guida e non il manubrio (Mas). Accorcia il controsterzo: a 0 (Reale) lo fa tutto il manubrio
//  · equilibrio: ginocchia e piedi sotto gli 8 m/s; oltre 0,5 ne resta un filo anche forte (Generosa), e tiene su quando una ruota scivola
//  · su una ruota sola e in volo: il corpo (Mas, Mal, Mim)
// Comandi: { gas, freno 0..1, sterzo -1..1 (destra +), peso -1..1 (indietro -, avanti +), dietro (solo freno posteriore) }
import { MANI } from './telaio_due_dati.js';
const G = 9.81, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
// subito: quanta parte della curva risponde già al primo tocco · dolce: quanto è progressivo il resto · pronta, torna: quanto in fretta va giù e si rialza · corpo: quanto il corpo aiuta a buttarla giù
// anticipo: quanto conta la sveltezza del pollice, oltre a dov'è la levetta · mani: forza delle braccia (1 = 100 Nm)
// sciolta: quanto la lascia muovere sotto di sé (0 la tiene ferma, 1 la segue) · equilibrio: aiuto da piano · dritto: busto in piedi da piano
// aiuti: quanto intervengono i controlli accesi (a 0 è come spegnerli tutti). Gli interruttori, 1 acceso e 0 spento. abs: le ruote non si bloccano e il dietro non si alza, e in piega si frena
// con la presa che resta · tc: il gas non fa partire il dietro · imp: antimpennata, il gas da solo non alza la ruota davanti (col peso indietro si impenna lo stesso)
export const REG_DUE = { presa: 1, aiuti: 0.75, abs: 1, tc: 1, imp: 1, subito: 0.6, dolce: 1.7, pronta: 1, torna: 1, mani: 1, sciolta: 0.5, equilibrio: 0.7, corpo: 0.25, anticipo: 0.5, piega: 1, peso: 1, dritto: 0.85, impenna: 1, stoppa: 1, regge: 0.9, motore: 1, freni: 1, tiene: 1, assorbe: 0.5, svolte: 0, finoA: 40, veloce: 1, coda: 1, agile: 1 };
// Quanto stringe (svolte, da 0 a 3) e fino a che velocità (finoA, km/h; un cinquantino prima): da lì sfuma, e a 1,75 volte tanto non c'è più.
// · fino a 1 è solo chi guida che osa di più, la presa è quella di sempre: a levetta oltre la metà la sdraia fino a 45 gradi anche se è uno scooter. piega: la curva che osa, in g (chi già ne fa di più resta
//   com'è); presa: quanta della presa che c'è (di solito 0,8); frena: a gas chiuso rallenta un filo da sé; corpo: quanto aiuta il corpo da sdraiati, per buttarla giù e per rialzarla;
//   erba: finché è sdraiata così, su erba, terra e porfido le gomme perdono meno, se no ogni aiuola presa in piega sarebbe una caduta
// · oltre 1 la piega non cresce: entra una finzione, una mano che tira la moto verso l'interno tanto quanto è sdraiata. mano: per ogni punto oltre 1, quanta curva in più rispetto a quella che dà la piega
//   (a 2 il doppio); km: quanto il manubrio lo sa già, se no la moto si sdraia per rincorrerla; tiene: presa in più per ogni punto, perché a tutto gas le gomme hanno anche quella curva da reggere; oltre: sopra 2 passa da un lato all'altro così in fretta che andava oltre la piega giusta e scivolava: qui il corpo la ferma
export const SVOLTE = { fine: 1.75, piega: 0.92, presa: 0.88, frena: 0.3, erba: 1, corpo: 0.5, mano: 1, km: 1, tiene: 0.25, oltre: 0.8 };
// il freno dietro (scivola): gira: quanto esce la coda a levetta in fondo, in radianti · forte: quanto di meno a 140 all'ora · svelta, k, z: quanto in fretta ci arriva · max: la spinta più forte che chi guida ci mette (rad/s²) · torna: quanto in fretta finisce, lasciato il freno
export const CODA = { gira: 0.48, forte: 0.7, svelta: 7, k: 8, z: 0.9, max: 45, torna: 2, alza: 0.4, segue: 1, prende: 4, ruota: 1, ferma: 2, regge: 1.5 };
// La guida veloce (veloce; 1 = come una moto vera, dove più si va forte più le ruote che girano la tengono dritta): da 70 all'ora comincia a contare, da 120 conta tutta. Per ogni punto sopra 1,
// svelta: quanto più in fretta piega, si rialza e cambia lato · mano: quanta curva in più (la stessa finzione di SVOLTE). Sotto 1 è solo più pesante
export const VELOCE = { da: 19, a: 33, svelta: 0.6, mano: 0.35, max: 3 };
const veloce_ = (Q, v) => Q.veloce === 1 ? 0 : (Q.veloce - 1) * sst(VELOCE.da, VELOCE.a, v);
const citta_ = (Q, D, v) => { const a = Q.finoA / 3.6 * D.calma; return Q.svolte > 0 ? 1 - sst(a, a * SVOLTE.fine, v) : 0; };
export const TIPI_DUE = [
  ['Equilibrata', { svolte: 1.6, finoA: 60, corpo: 0.45, torna: 1.25, mani: 1.15 }, 'Una moto vera con chi la sa guidare: risponde subito e perdona il giusto.'],
  ['Reale', { svolte: 0, aiuti: 0.45, subito: 0.5, dolce: 1.7, pronta: 0.82, torna: 0.85, mani: 0.75, sciolta: 0.8, equilibrio: 0.4, corpo: 0, anticipo: 0.2, assorbe: 0.25 }, 'Braccia normali e pochi aiuti: va accompagnata, e forte ci mette di più a piegarsi.'],
  ['Generosa', { svolte: 1.6, finoA: 65, presa: 1.2, aiuti: 1, subito: 0.5, dolce: 1.7, pronta: 1.15, torna: 1.3, mani: 1.25, sciolta: 0.3, equilibrio: 1, corpo: 0.7, anticipo: 1, piega: 1.1, peso: 1.15, regge: 1.3, freni: 1, tiene: 1.5, assorbe: 0.85 }, 'Più svelta e più ferma sotto di te: il corpo la butta giù, e perdona gas e freno in curva.'],
  ['Senza aiuti', { svolte: 0, corpo: 0.25, torna: 1, mani: 1, abs: 0, tc: 0, imp: 0, equilibrio: 0.3, sciolta: 0.8 }, 'Controlli elettronici spenti: gas e freno in piega vanno dosati, e la sportiva a tutto gas si alza da sola.']];
// I cursori della pagina: solo quelli che si sentono guidando. Gli altri valori di REG_DUE li decide il carattere.
// chiave, titolo, da, a, passo, unità, decimali, spiegazione (come AUTO_R in js/strada_voci.js)
export const DUE_R = [
  'Curve',
  ['svolte', 'Quanto stringe', 0, 3, 0.05, '', 2, 'Con la levetta in fondo. Basso: curve larghe, come una moto vera guidata con prudenza. Alto: gira quasi su sé stessa.'],
  ['finoA', 'Fino a che velocità stringe', 20, 150, 5, 'km/h', 0, 'Oltre questa velocità l’effetto di sopra cala piano, e quasi al doppio sparisce.'],
  ['agile', 'Agilità', 0.5, 2, 0.05, '', 2, 'Quanto in fretta va giù, si rialza e passa da un lato all’altro. Basso: pesante. Alto: leggera e nervosa.'],
  ['veloce', 'Agilità in velocità', 0.5, 3, 0.05, '', 2, 'Conta da 80 km/h in su. A 1 è una moto vera: più va forte, più è pesante da girare. Alto: cambia corsia di scatto e stringe di più. Basso: più ferma.'],
  ['dolce', 'Dolcezza della levetta', 0, 4, 0.05, '', 2, 'Basso: ogni tocco si sente subito. Alto: i piccoli tocchi fanno poco, e si corregge con più precisione.'],
  ['piega', 'Piega massima', 0.5, 1.3, 0.05, '', 2, 'Quanto si sdraia con la levetta in fondo. A 1 è quella vera di quel tipo di moto.'],
  'Gas e freni',
  ['motore', 'Motore', 0.4, 3, 0.05, '', 2, 'A 1 è quello vero, a 2 spinge il doppio.'],
  ['freni', 'Freni', 0.4, 2.5, 0.05, '', 2, 'A 1 sono quelli veri. Oltre un certo punto decidono le gomme.'],
  ['coda', 'Freno dietro: quanto scivola', 0, 2, 0.05, '', 2, 'Con il tasto del freno dietro la ruota si blocca e la coda esce, tanto più quanto giri la levetta. A 0 rallenta e basta. Alto: si mette quasi di traverso.'],
  'Impennata e stoppie',
  ['impenna', 'Impennata: quanto si alza facile', 0, 3, 0.05, '', 2, 'Levetta indietro e gas. Basso: si alza poco. Alto: si alza di colpo.'],
  ['stoppa', 'Stoppie: quanto si alza facile', 0, 3, 0.05, '', 2, 'Levetta avanti e freno. Basso: il dietro si alza poco. Alto: si alza di colpo.'],
  ['regge', 'Quanto resti in equilibrio', 0, 5, 0.1, 's', 1, 'Dopo questo tempo su una ruota, se insisti, ti ribalti.'],
  'Strada e cadute',
  ['presa', 'Tenuta delle gomme', 0.6, 2, 0.05, '', 2, 'Basso: come sul bagnato. Alto: perdona gas e freno dati in piega.'],
  ['tiene', 'Resistenza alle botte', 0.5, 4, 0.05, '', 2, 'Basso: cadi al primo urto. Alto: resti in sella anche dopo botte forti.'],
  ['assorbe', 'Sospensioni morbide', 0, 1, 0.05, '', 2, 'Basso: marciapiedi e dossi ti fanno saltare, come nella realtà. Alto: ci passi sopra quasi senza sentirli.']];
const TM = 0.045;   // dalla testa alle mani: il ritardo dei muscoli
const molla = (x, v, c, w, z, h) => { const f = 1 + 2 * h * z * w, w2 = h * w * w; return (v + w2 * (c - x)) / (f + h * w2); };   // la velocità dopo h secondi di una molla verso c
export class GuidaDue {
  constructor(reg = {}) { this.reg = { ...REG_DUE, ...reg }; this.g = new Float64Array(18); this.o = { gas: 0, freno: 0, peso: 0, u: 0.1, v: 0.1, phi: 0.1, th: 0.1, q: 0.1, mu: 0.1, alza: false, giuM: false, ruota: false, ced: false, inAria: false, mgh: 0.1, f: 0.1, p: 0.1, pi: 0.1, fx: 0.1, fz: 0.1 }; this.azzera(); }
  azzera(t) {
    // un campo alla volta, e non tutti insieme con Object.assign: così il motore di JavaScript li tiene come numeri veri e a ogni passetto non crea memoria
    this.s = this.ay = this.fr_ = this.pr = this.ar = this.int = this.T = this.fr = this.fd = this.fL = this.pL = this.sale = this.imp = this.impT = this.iT = this.tA = this.tB = this.sto = this.stoT = this.fw = this.pw = this.lat = this.lon = this.bR = this.sl = this.arB = this.be = this.mossa = 0;
    this.botta = this.sch = this.rum = this.ru1 = this.ru2 = this.suV = this.avV = this.av = this.suX = this.muro = this.uso = this.usL = this.foga = this.salta = this.pen = this.spi = this.n = this.sv = this.al = this.st_ = 0; this.tcg = this.aw = this.sb = this.piede = this.schS = this.re = 1;
    this.nA = t ? t.ruote[0].W : 0; this.nB = t ? t.ruote[1].W : 0; this.retroM = false; this.caduto = null; this.co = this.cs = this.sb_ = this.cX = 0; this.rs = 1234567; this.att = { abs: false, tc: false, imp: false }; this.aF = [0, 0];
    if (t && t.due13) { this.fr_ = 0; t.Mas = t.Mal = t.Mim = 0; }
  }
  // la riga delle tabelle a questa velocità
  riga(k, v) { const T = MANI[k], g = this.g; let i = 1; const n = T.length; while (i < n - 1 && v > T[i][0]) i++; const a = T[i - 1], b = T[i], q = clamp((Math.log(Math.max(v, 0.1)) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0])), 0, 1); for (let j = 0; j < 18; j++) g[j] = a[j] + (b[j] - a[j]) * q; }
  ferma(o, f) { const a = Math.abs(f) * 3.8197, i = a > 2 ? 2 : a | 0, g = this.g, A = g[1 + o + 2 * i], B = g[3 + o + 2 * i]; return (f < 0 ? -1 : 1) * (A + (B - A) * Math.min(a - i, 1.5)); }   // o 0: coppia, 1: sterzo; un nodo ogni 15 gradi
  // la curva più stretta che si può chiedere, in g: forte la decide la piega, da piano quanto gira il manubrio (v2: velocità al quadrato diviso g)
  // tutta: quanto contano le svolte in città (0 a levetta fino a metà, 1 in fondo). Lì piega e manubrio non si tolgono più spazio a vicenda: comanda quello dei due che arriva prima
  curva(D, mu, v2, tutta = 1) {
    const Q = this.reg, v = Math.sqrt(v2 * G), ci = tutta * Math.min(1, Q.svolte) * sst(4, 7, v) * citta_(Q, D, v) * sst(0.68, 0.78, mu / D.ant.mu / Q.presa);
    if (ci > 0) { const n = 1 + 3 * ci, k = v2 * 0.62 / D.wb, p = Math.tan(Math.min(D.piega * Q.piega / 57.296, 1.05)) * 0.86, a = Math.min(lerp(p, Math.max(p, SVOLTE.piega), ci), mu * lerp(0.56 + 0.24 * Math.min(1, Q.presa), SVOLTE.presa, ci)); return a * k / (a ** n + k ** n + 1e-9) ** (1 / n); }
    const a = Math.min(Math.tan(Math.min(D.piega * this.reg.piega / 57.296, 1.05)) * 0.86, mu * (0.56 + 0.24 * Math.min(1, this.reg.presa))), k = v2 * 0.62 / D.wb; return a * k / (a + k + 1e-6); }
  // al contrario: quanta levetta ci vuole per una certa curvatura (1/m, sinistra +). Serve ai piloti automatici. Destra +, come nei comandi
  // quanta curva in più della piega dà la mano di SVOLTE, per ogni punto di levetta
  stringe(D, v, mu, a0) { const Q = this.reg, a = Q.svolte > 1 ? (Q.svolte - 1) * SVOLTE.mano * citta_(Q, D, v) : 0, b = Q.veloce > 1 ? veloce_(Q, v) * VELOCE.mano : 0; return a + b > 0 ? Math.max(a, b) * sst(3, 6, v) * sst(0.1, 1, a0) * sst(0.68, 0.78, mu / D.ant.mu / Q.presa) : 0; }
  levetta(t, k) { const Q = this.reg, D = t.D, v2 = Math.max(0.5, t.u * t.u / G), mu = D.ant.mu * Q.presa, ay = Math.abs(k) * v2, c0 = this.curva(D, mu, v2, 0), c1 = this.curva(D, mu, v2); let a = 0, b = 1; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if ((Q.subito * m + (1 - Q.subito) * m ** (1 + Q.dolce)) * lerp(c0, c1, sst(0.4, 0.9, m)) * (1 + 1.5 * this.stringe(D, Math.abs(t.u), mu, m)) < ay) a = m; else b = m; } return k > 0 ? -b : b; }
  passo(t, h, inp) {
    const D = t.D, Q = this.reg, R = t.R, A = t.ruote[0], B = t.ruote[1], m = t.m, L = D.wb, c = t.com || (t.com = { gas: 0 }), mgh = m * G * D.h; t.assorbe = Q.assorbe; t.motK = Q.motore; t.aFx = null; t.tc = 1; t.Mas = t.Mal = t.Mim = 0;
    const gas = inp ? clamp(inp.gas || 0, 0, 1) : 0, peso = inp ? clamp(inp.peso || 0, -1, 1) : 0, u = t.u, v = Math.abs(u), ci = Math.min(1, Q.svolte) * citta_(Q, D, v), su_ = Math.min(1, A.presa, B.presa), lh = Math.hypot(R[6], R[8]) || 1, fx = R[6] / lh, fz = R[8] / lh;
    const phi = Math.atan2(-R[1], R[4]), p = -(t.om[0] * fx + t.om[2] * fz), thM = Math.asin(clamp(R[7], -1, 1)), th = thM - this.pen, q = -(t.om[0] * fz - t.om[2] * fx), del = t.qj[2], dd = t.gu[7];   // piega (sinistra +), muso in su rispetto alla strada (pen: quanto sale; se no in salita, o con una ruota su un marciapiede, crederebbe di impennare e toglierebbe gas), sterzo
    this.tA = A.aria ? this.tA + h : 0; this.tB = B.aria ? this.tB + h : 0; const su0 = this.tA > 0.06, su1 = this.tB > 0.06, inAria = su0 && su1, ruota = su0 && !su1, ced = su1 && !su0; this.n++;   // un saltello su una buca non cambia il modo di guidare
    this.pen += ((inAria ? 0 : clamp((A.g0 - B.g0) / Math.max(L * 0.25, Math.hypot(A.gX - B.gX, A.gZ - B.gZ)), -0.35, 0.35)) - this.pen) * Math.min(1, h * (inAria ? 3 : 8)); if (this.cadere(t, h, phi, p, thM)) { c.gas = 0; return; }
    let freno = inp ? clamp(inp.freno || 0, 0, 1) : 0; { const w = ci * sst(0.1, 0.4, Math.max(Math.abs(phi), Math.abs(this.fr_))); this.sv += (w - this.sv) * Math.min(1, h * (w > this.sv ? 25 : 4)); t.presaK = Q.presa * (1 + this.sv * SVOLTE.erba * (1 - su_)) * (1 + SVOLTE.tiene * this.st_); }   // svolte in città: l'erba e il porfido (vedi SVOLTE)
    // ---- levetta. Il primo tratto è quasi dritto (risponde subito), poi cresce sempre di più
    const s0 = inp ? -clamp(inp.sterzo || 0, -1, 1) : 0; this.sl += (s0 - this.sl) * Math.min(1, h * 10); { const d = s0 - this.sl, d4 = d * d * d * d; let x = clamp(s0 + Q.anticipo * d * 1.06 * d4 / (d4 + 0.06), -1, 1); if (x * s0 <= 0) x = 0; this.s += (x - this.s) * Math.min(1, h * 140); } const a0 = Math.abs(this.s), f = Math.sign(this.s) * (Q.subito * a0 + (1 - Q.subito) * a0 ** (1 + Q.dolce));
    // ^ l'anticipo conta per gli scatti, non per le correzioni: se amplificasse anche quelle, andando dritti si serpeggerebbe
    // quanta curva si può chiedere: la piega del mezzo, la presa che resta se si frena o si accelera, e da piano quanto gira il manubrio
    { const w = SVOLTE.frena * ci * sst(0.68, 0.78, su_) * (1 - sst(0.03, 0.25, gas)) * sst(0.5, 0.95, Math.abs(f)) * sst(4.5, 7, u) * (1 - this.muro); this.al += (w - this.al) * Math.min(1, h * 8); freno = Math.max(freno, this.al); }   // e il gas chiuso che rallenta un filo di più
    const mu = A.D.mu * Q.presa * Math.min(A.presa, B.presa), ax = Math.abs(t.acc[0] * fx + t.acc[2] * fz) / G, axr = Math.max(ax, this.fr * 0.8 * mu * sst(3, 8, v)), resta = this.re = Math.min(Math.sqrt(Math.max(0.16, 1 - (axr / (mu * 0.98)) ** 2)), this.re + h * 0.6), kM = 0.62 / L, aS = this.curva(D, mu, u * u / G, sst(0.4, 0.9, a0)) * resta, A0 = f * aS * (1 - CODA.alza * this.co * Math.abs(f));
    this.ay += (A0 - this.ay) * Math.min(1, h * 90); const ft = Math.atan(this.ay * 1.165 * (1 - 1.3 * Math.max(0, this.usL - 0.84)) * (1 - 0.25 * sst(0.45, 0.85, this.foga)) * (1 - 0.6 * sst(0.1, 0.4, this.salta)));
    // ^ chi guida si fida di meno, e piega di meno, se davanti è quasi al limite (usL), se la si sbatte di qua e di là (foga) o se su una strada rotta le ruote saltano (salta): medie dell'ultimo secondo
    // ---- la corsa: una molla che si satura piano, quindi una campana e non un tratto a velocità fissa. Le braccia dicono quanto in fretta si può
    // citta: 1 sotto i 27 all'ora, 0 sopra i 45 (un cinquantino prima). Lì la moto è leggera in mano: il corpo conta più del doppio, e il manubrio comincia già a girare verso la curva. Forte no
    const citta = 1 - sst(7.5 * D.calma, 12.5 * D.calma, v); if (this.n % 4 === 1) this.riga(D.k, Math.max(v, 1)); const g = this.g, ve = veloce_(Q, v), lesto = ve ? clamp(Q.agile * (1 + VELOCE.svelta * ve), 0.35, Math.max(VELOCE.max, Q.agile)) : Q.agile, ag = Math.min(1, Q.corpo * lesto), Tx = 100 * Q.mani * lesto * (D.k === 'zanzara' ? 0.6 : 1), giu = Math.abs(ft) > Math.abs(this.fr_) && ft * this.fr_ >= -0.02, q0 = Math.min((giu ? Q.pronta : Q.torna) * lesto, 0.85 + 4 * ag), corpo = Math.max(ag, SVOLTE.corpo * this.sv), qv = (q0 < 1.1 ? q0 : 1.1 + (D.svelta - 1.1) * (1 - Math.exp((1.1 - q0) / (D.svelta - 1.1)))) * D.lesta * (1 + 0.3 * citta * clamp(1.6 - q0, 0, 0.62)) * Math.min(1, 0.4 + 0.6 * Q.presa);   // oltre un certo punto sono le gomme a non darne di più; e senza il corpo (0) col solo manubrio più in fretta di così a scatti si cade più spesso
    // uso: quanta presa dell'anteriore è già impegnata. Per rialzarsi bisogna sterzare ancora di più in dentro: se è quasi finita ci si rialza piano (ris), o scappa via davanti
    this.uso += ((A.aria ? 0 : Math.abs(A.Fy) / Math.max(200, A.mu * A.N)) - this.uso) * Math.min(1, h * 20); this.usL += (this.uso - this.usL) * Math.min(1, h * 6);
    // be: quanta parte della spinta che fa rotolare la moto la dà il corpo invece del manubrio. Col solo manubrio la moto va prima dalla parte sbagliata; col solo corpo
    // girerebbe attorno al punto dove tocca, come un paletto. Da piegati il corpo non spinge più giù (le gomme sono già cariche), ma aiuta a fermarla e a rialzarla
    const er = ft - this.fr_, da = clamp((8 - v) / 3, 0, 1), cv = Math.min(0.62 + 0.1 * citta, corpo * D.corpo * (1 + 1.4 * citta * sst(2.5, 5, v))) * (1 - 0.65 * sst(20, 45, v)), cb = lerp(cv, Math.max(cv, Math.min(lerp(0.55, 1.5, sst(4.5, 7.5, v)), 0.47 * D.corpo * Q.equilibrio / 0.7)), da), be0 = Math.min(cb * (this.ar * phi > 0 ? 1 - sst(0.2, 0.48, Math.abs(phi)) * (1 - 0.6 * da) : Math.min(1, Math.max((0.66 + 0.12 * citta) * corpo, 0.17 * da) / (cb + 0.01))), 8 / (Math.abs(this.ar) + 0.01));
    this.be += (be0 - this.be) * Math.min(1, h * 40); const be = this.be;   // cambia piano: se no, con la levetta che trema, il corpo aiuterebbe più da una parte che dall’altra
    const marg = Math.max(0, resta * mu * 0.93 * clamp(this.nA / A.W, 0.3, 1) - Math.abs(Math.tan(ft)) * 0.9) * G, aD = Math.max(4, 5.8 + marg / (0.25 * (1 - 0.7 * cb))), w0 = lerp(8.4, 5, sst(8, 45, v)) * qv, ris = er * this.fr_ < 0 ? 1 - 0.6 * sst(0.72, 0.97, this.uso) : 1, aL = 13.1 * qv * ris;
    const pM = Math.min(2.35 * lerp(1, 0.85, sst(12, 50, v)) * lerp(0.94, 1, sst(3, 9, v)) * qv, 0.72 * Tx / Math.max(1, Math.abs(g[9]) * sst(8, 14, v))), pD = Math.sqrt(2 * aD * Math.abs(er)) + 0.1, pT = Math.min(pM * ris * pD / (pM * ris + pD) * 1.25, 1.7 * qv), vd = pT * Math.tanh(er * w0 / 1.6 / pT), a1 = aL * Math.tanh(1.6 * w0 * (vd - this.pr) / aL);
    const suolo = !(inAria || ruota || ced); this.ar += (a1 - this.ar) * Math.min(1, h * 40); this.arB += (this.ar - this.arB) * Math.min(1, h / 0.036); this.pr += this.ar * h; this.fr_ += this.pr * h; this.salta += ((v > 9 && (A.aria || B.aria) ? 1 : 0) - this.salta) * Math.min(1, h); this.foga += (Math.abs(this.pr) - this.foga) * Math.min(1, h);
    const dr = phi - this.fr_, la = suolo ? 0.1 : 0.02; if (Math.abs(dr) > la) { this.fr_ += (dr - la * Math.sign(dr)) * Math.min(1, h * 7); if (!suolo) this.pr += (p - this.pr) * Math.min(1, h * 7); }   // se la strada la porta altrove, si riparte da lì
    // ---- la coppia al manubrio
    const ri = Math.min(1, h / lerp(0.055, 0.03, sst(8, 30, v))); this.fL += (this.fr_ - this.fL) * ri; this.pL += (this.pr - this.pL) * ri;   // la moto arriva sempre un po' dopo: lo si sa, e non la si forza
    const l6 = clamp(this.nA / A.W, 0.3, 1) ** 0.6, e = phi - this.fL, ep = p - this.pL, kk = 1.25 - 0.5 * Q.sciolta, su = sst(1.8, 3.6, v), Fr = Math.min(0, A.Fx) * A.D.tondo * Math.sin(phi) * 1.05; let Tc = 0;
    if (suolo) this.int = clamp(this.int + e * h * su, -0.08, 0.08); else this.int *= 1 - Math.min(1, h * 3);
    if (su > 0) { const ed = del - this.ferma(1, lerp(this.fr_, ft, 0.3 * citta * sst(3.4, 6.2, v))) - g[11] * this.pr - g[12] * this.ar * (1 - be) - this.cs - (t.campo ? L * t.campo * Math.cos(phi) / Math.max(9, v * v) * SVOLTE.km : 0); Tc = su * (this.ferma(0, this.fr_) + g[9] * this.pr + (g[10] * (1 - be) + TM * g[9]) * this.ar + 0.85 * TM * g[10] * (1 - be) * clamp((a1 - this.ar) * 40, -400, 400) + Fr + kk * l6 * (g[13] * e + g[14] * ep) + g[15] * ed + g[16] * dd / Math.sqrt(clamp(this.nA / A.W, 0.3, 1)) + g[17] * this.int * l6); }
    if (suolo && !A.aria) { const x = Math.abs(A.b) - 0.13; if (x > 0) { const k = Math.sign(A.b) * Math.min(1, x * 7) * su; if (Tc * k > 0) Tc *= 1 - Math.abs(k); Tc -= 45 * k; } }   // l'anteriore che striscia: chi guida lo sente leggero e smette di girare
    this.nA += (A.N - this.nA) * Math.min(1, h * 60); this.nB += (B.N - this.nB) * Math.min(1, h * 25); if (suolo && su > 0) { const w = 1 - clamp(this.nA / (A.W * 0.45), 0, 1); if (w > 0) Tc = lerp(Tc, clamp(-200 * (del - this.ferma(1, this.fr_)) - 14 * dd, -150, 150), w * su); }   // davanti quasi per aria: il manubrio non trova resistenza, lo si tiene fermo dov'è giusto
    if (su < 1) { const dk = clamp(Math.atan(L * f * kM * 1.1) , -D.P.fineS * 0.97, D.P.fineS * 0.97); Tc += (1 - su) * clamp(320 * (dk - del) - 22 * dd, -130, 130); }   // a passo d'uomo il manubrio lo si gira e basta
    if (ced && !inAria) Tc = clamp(-900 * del - 45 * dd, -350, 350); else if (!suolo) { const te = A.aria ? clamp(Math.atan2(t.vl + t.a * t.om[1], Math.max(u, 3)), -0.25, 0.25) * (ruota ? 0.3 : 1) : 0; if (A.aria) Tc = clamp(200 * (te - del) - 14 * dd, -Tx * 1.5, Tx * 1.5); }
    { const lm = ced ? 350 : Tx + 30 * (1 - su); Tc = clamp(Tc, -lm, lm); } this.T += (Tc - this.T) * Math.min(1, h / (ced ? 0.008 : TM));   // col muso in giù l'avancorsa si rovescia: le braccia fanno da puntello
    // la mano che stringe (vedi SVOLTE): va con la piega che c'è, quindi da dritti è zero; lasciata la levetta se ne va in due decimi, e in aria o contro un muro non c'è
    { const w = suolo && (Q.svolte > 1 || Q.veloce > 1) ? this.stringe(D, v, mu, a0) * (1 - this.muro) : 0; this.st_ += (w - this.st_) * Math.min(1, h * (w > this.st_ ? 8 : 12)); t.campo = suolo && this.st_ > 1e-4 ? this.st_ * G * Math.tan(clamp(phi, -0.95, 0.95)) : 0; }
    t.Tst = this.T; t.cedK = 1 + clamp(Math.abs(dd) - 2.5, 0, 12) * 1.5;   // l'ammortizzatore di sterzo e le braccia: un colpo svelto trova più resistenza di uno lento
    // ---- il corpo. Da piano il busto resta in piedi e va giù la moto; forte il bacino esce verso la curva. Parte prima della moto, e il busto arriva quando può (ha la sua molla)
    const P = D.pil, di = Q.dritto * (1 - sst(18.4, 26.2, v)), sp = sst(24, 38, v) * Q.peso, lato = clamp(lerp(this.fr_, ft, 0.6) / 0.6, -1, 1), po = t.po, alza = peso < -0.3 && gas > 0.35 && v > 1.5, giuM = peso > 0.3 && (freno > 0.35 && (v > 2.5 || th < -0.1) || v < 2.5 && th < -0.5);   // giuM: quasi ferma e già in piedi sul davanti, basta il peso a finirla
    this.rumore(h, v); const PB = D.P.busto, kg = 1 - PB.m * (PB.c[1] - PB.perno[1]) * G / Math.max(0.5, Math.cos(phi)) / PB.k, bR = kg * (-di * this.fr_ + 0.1 * sp * lato) + 0.1 * (this.s - f * 0.3) * sst(1, 5, v) * (1 - Math.min(1, Math.abs(this.fr_) * 1.5)) + this.rum; this.bR += (bR - this.bR) * Math.min(1, h * 40); t.bRef = this.bR;   // kg: si tiene anche contro il proprio peso
    { const X = lato * 0.14 * sp + this.fw * 0.25, lon = peso < 0 ? peso * P.dietro : peso * P.avanti, Z = lon + 0.03 * (gas - this.fr) * (peso ? 0 : 1); let w = molla(po[0], po[3], X, 5.5, 0.9, h); po[6] = (w - po[3]) / h; po[3] = w; po[0] += w * h; w = molla(po[2], po[5], Z, 8, 0.9, h); po[8] = (w - po[5]) / h; po[5] = w; po[2] += w * h; } t.cdaK = lerp(1, 0.84, sst(22, 45, v)); this.lat = po[0]; this.lon = po[2];
    // ---- aiuto dichiarato da piano: ginocchia e peso sotto gli 8 m/s, i piedi sotto i 3. Svanisce del tutto
    const sg = Math.max(clamp((8 - v) / 4, 0, 1) * Q.equilibrio, 0.35 * Math.max(0, Q.equilibrio - 0.5) * 2, Q.equilibrio * sst(0.08, 0.22, Math.abs(e)) * (1 - sst(13, 19, v))), pi = 1 - sst(1.2, 3.2, v), oltre = Q.svolte > 2 ? SVOLTE.oltre * sst(2, 2.8, Q.svolte) * citta_(Q, D, v) * sst(-0.05, 0.1, e * Math.sign(phi)) * sst(0.6, 1.8, p * Math.sign(phi)) : 0; this.piede = v < 1.6 && !inAria ? 1 : 0; if ((sg > 0 || pi > 0 || be > 0 || this.co > 0 || oltre > 0) && !inAria) { const k = mgh * (suolo ? 1 : 1.2), M = clamp(sg * k * (e + 0.35 * ep), -0.3 * k, 0.3 * k) + clamp(Math.max(pi, CODA.regge * this.co, oltre) * k * (2.2 * e + 0.6 * ep), -0.7 * k, 0.7 * k); t.Mas = -M + be * suolo * (t.I[2] + m * D.h * D.h) * clamp(this.arB, -20, 20); }
    // un muro o un'auto che striscia di fianco: la spalla e il ginocchio reggono, per il tempo del contatto
    const fl = Math.abs(t.fuX * fz - t.fuZ * fx); this.muro = fl > m * 0.6 ? Math.min(1, this.muro + h * 30) : Math.max(0, this.muro - h * 2.5); if (this.muro > 0 && suolo) { const k = mgh * this.muro; t.Mas -= clamp(k * (1.2 * e + 0.3 * ep), -0.35 * k, 0.35 * k); t.cedK += 4 * this.muro; }
    const o = this.o; o.gas = gas; o.freno = freno; o.peso = peso; o.u = u; o.v = v; o.phi = phi; o.th = th; o.q = q; o.mu = mu; o.alza = alza; o.giuM = giuM; o.ruota = ruota; o.ced = ced; o.inAria = inAria; o.mgh = mgh; o.f = f; o.p = p; this.mossa = Math.max(Math.abs(this.s) * 0.4, this.mossa - h * 0.5, Math.abs(this.pr) * 0.2); o.pi = Math.max(Math.abs(phi), 0.85 * Math.abs(ft), this.mossa); o.fx = fx; o.fz = fz; this.pedali(t, h, inp, o);
  }
  // gas, freni, cambio, impennata e stoppie, retromarcia a piedi
  pedali(t, h, inp, o) {
    const D = t.D, Q = this.reg, A = t.ruote[0], B = t.ruote[1], m = t.m, c = t.com, { gas, freno, u, v, phi, th, q, mu, alza, giuM, ruota, ced, inAria, mgh, f, p } = o, at = this.att, ai = Q.aiuti > 0.05 ? Q.aiuti : 0, kA = Q.abs ? ai : 0, kT = Q.tc ? ai : 0, kI = Q.imp ? ai : 0, aph = Math.abs(phi);
    this.cambia(t, h, gas, v); c.gas = gas; this.fr += (freno - this.fr) * Math.min(1, h * 16); this.fd += ((inp ? clamp(inp.dietro || 0, 0, 1) : 0) - this.fd) * Math.min(1, h * 12); const bl = Q.coda > 0 ? this.fd : 0; at.abs = at.tc = at.imp = false;
    const ell = (r) => Math.sqrt(Math.max(0.05, 1 - (r.Fy / Math.max(1, (r.mu || mu) * r.N * 0.97)) ** 2));   // quel che resta della presa per spingere o frenare
    if (kT) { const sk = (B.k - 0.02) / (0.09 + 0.12 * (1 - ai) + 0.25 / Math.max(1, v)) * (1 + 1.3 * aph); this.tcg = sk > 1 ? Math.max(0.05, this.tcg - h * 9 * (sk - 0.8)) : Math.min(1, this.tcg + h * 2.5); if (this.tcg < 0.96) at.tc = true; } else this.tcg = 1; const gp = ruota ? 1 : lerp(1, Math.min(1, 0.25 + ell(B)), kT);
    this.aw = !alza && (this.nA < A.W * (0.12 + 0.35 * Math.min(0.6, aph) + 0.12 * Math.min(1.5, Math.abs(p))) || th > 0.06 || Math.abs(A.b) > 0.16) && q > -0.3 && !inAria ? Math.max(0.1, this.aw - h * 8 * kI) : Math.min(1, this.aw + h * 2.5); t.tc = this.tcg * this.aw * gp; if (this.aw < 0.96 && gas > 0.1) at.imp = true; if (th > 0.1 && ruota && (alza || kI)) t.tc *= alza && this.imp < 1.5 ? clamp(0.6 + (this.imp - th) * 5 - q * 1.1, 0, 1) : alza ? 1 : clamp(1 - (th - 0.08) * 8, 0, 1);   // in impennata la mano destra regge la ruota dove la si vuole
    { const g = giuM ? th < -0.1 && this.sto < 1.5 ? clamp(0.75 + (this.sto + th) * 5 + q * 1.1, 0, 1) : 1 : clamp(Math.min(0.62 + 0.8 * (this.nB / B.W - 0.55 * Math.min(0.6, aph) - 0.1 * Math.min(1.5, Math.abs(p))) + 0.5 * q, 1 + (th + 0.13) * 8), th < -0.25 ? 0 : 0.35, 1); this.sb += (lerp(1, g, Math.min(1, kA * 1.5)) - this.sb) * Math.min(1, h * (g < this.sb ? 25 : 12)); }
    // in piega servono tutte e due le ruote appoggiate: chi guida non frena e non accelera tanto da alzarne una
    const aA = Math.min(1, kA * 1.35), aT = Math.min(1, kT * 1.35), Ff = giuM ? 1e9 : m * G * t.a / D.h * (1 - aA * lerp(0.05, 0.55, sst(0.05, 0.35, o.pi))), q1 = 1 - aT * lerp(0, 0.45, sst(0.05, 0.4, o.pi)), q2 = 1 - 0.4 * aT * sst(0.45, 0.85, o.pi), Fg = alza || ruota || !kI && !kT ? 1e9 : m * G * t.b / D.h * q1 * q2 * (kI ? 1 : 1 + 200 * (1 - sst(0.05, 0.25, o.pi)));   // dritti è l'antimpennata, in piega l'antipattinamento
    // una ruota ferma contro un marciapiede non ha la spinta per salirci (sopra i 9 cm nessuna gomma ci riesce): a passo d'uomo chi guida mette i piedi e spinge, finché c'è gas
    { let g = 0; if (gas > 0.1 && Math.abs(u) < 1.6 && !inAria) for (const r of t.ruote) if (r.N > 1) g = Math.max(g, r.gx * o.fx + r.gz * o.fz); this.spi += ((g > 0.3 ? 1 : 0) - this.spi) * Math.min(1, h * (g > 0.3 ? 6 : 12)); if (this.spi > 0.02 && u < 1.6) { const F = this.aF, f = m * G * this.spi * sst(0.1, 0.45, gas) * clamp((1.3 - u) * 1.6, 0, 1); F[0] = o.fx * f; F[1] = o.fz * f; t.aFx = F; } }
    { const F = t.coppia(t.rpm) * Q.motore * Math.abs(t.rapporto()) * D.resa / B.r, Fp = (B.mu || mu) * Math.max(B.N, 100) * 0.8 * ell(B); if (F > Fg) { t.tc = Math.min(t.tc, Fg / F); if (F * gas > Fg) { if (q1 * q2 < 0.9) at.tc = true; else at.imp = true; } }
      if (kT > 0.5 && B.presa < 0.9 && F > Fp && !inAria) t.tc = Math.min(t.tc, lerp(1, Fp / F, Math.min(1, (kT - 0.5) * 4) * (1 - sst(0.75, 0.9, B.presa)))); }   // su erba, terra e sabbia il gas a fondo non fa partire la ruota dietro
    const kf = Q.freni * Math.max(1, Q.presa) * this.sb; let Fr = Ff; for (const w of t.ruote) {
      let T = D.fre[w.ant ? 0 : 1] * kf * Math.max(this.fr, w.ant ? 0 : this.fd); if (!w.ant && !this.fd) T *= clamp(w.N / w.W, 0.2, 1); if (T > 0 && aA > 0.05) { const c = Math.max(0, Fr * (w.ant ? 0.85 : 1)) * w.r; if (T > c * 1.15) at.abs = true; T = Math.min(T, c); Fr -= T / w.r; } if (T > 0 && kA && v > 1.5) {
        const lim = 0.1 + 0.06 * (1 - ai) - 0.03 * Math.min(1, aph), sl = -w.k; w.abs = sl > lim ? Math.max(0.05, w.abs - h * 40 * clamp(sl / lim - 0.6, 0.3, 2.5)) : Math.min(1, w.abs + h * 10); if (w.abs < 0.97) at.abs = true;
        const pr = (w.mu || mu) * w.N * ell(w) * (w.ant ? 0.9 - 0.25 * sst(0.25, 0.75, aph) : 0.85) * w.r; if (T > pr * 1.15) at.abs = true; T = lerp(T, Math.min(T, pr), Math.min(1, kA * 1.3)); } else w.abs = 1; w.Tb = T * w.abs; }   // piegati si frena con quel che resta della presa (ABS in curva)
    if (bl > 0.02) { B.Tb = Math.max(B.Tb, D.fre[1] * 1.6 * Math.max(1, Q.presa) * bl); t.tc *= 1 - Math.min(1, bl * 1.6); }   // il freno dietro da solo: blocca la ruota anche con l'ABS acceso, e la frizione è tirata
    this.scivola(t, h, bl, o);
    if (!alza && th > 0.35 && ruota) B.Tb += m * 1.2;   // se si lascia, un filo di freno dietro la riporta giù
    // ---- impennata e stoppie. Chi guida tira o spinge col corpo: la ruota sale fino all'equilibrio, ci resta un po', e se si insiste va oltre
    // più a lungo si insiste più chi guida ci mette tutto il peso: prima o poi si alzano tutte, anche uno scooter piccolo lanciato
    const pi = 1 - sst(4, 12, v), go = alza && Q.impenna > 0, gs = giuM && Q.stoppa > 0, eq = Math.atan(t.b / D.h) - 0.16, e2 = Math.atan(t.a / D.h) - 0.16; this.iT = go ? this.iT + h : 0;
    this.imp = go ? Math.min(this.imp + h * (0.5 + 0.33 * Q.impenna), this.impT > Q.regge ? 2 : Math.max(eq, this.imp > eq ? this.imp : 0)) : Math.max(0, this.imp - h * 2.2); this.impT = go && (th > eq * 0.75 || this.iT > 2.6) ? this.impT + h : go ? this.impT : 0;
    this.sto = gs ? Math.min(this.sto + h * (0.75 + 0.5 * Q.stoppa) * lerp(1, 1.4, pi), this.stoT > lerp(0.7 * Q.regge, Math.min(0.6 * Q.regge, 0.55), pi) ? 2 : Math.max(e2, this.sto > e2 ? this.sto : 0)) : Math.max(0, this.sto - h * 2.2); this.stoT = gs && th < -e2 * 0.75 ? this.stoT + h : gs ? this.stoT : 0;
    const ie = t.I[0] + m * (t.b * t.b + D.h * D.h) * 0.8, lim = m * G * t.b * (go ? 0.6 * Math.max(0.5, Q.impenna) + 0.55 * sst(0.8, 2.6, this.iT) : 0.28), is = t.I[0] + m * (t.a * t.a + D.h * D.h) * 0.8, ls = m * G * t.a * (gs ? (0.75 + 0.35 * pi) * Math.max(0.5, Q.stoppa) : 0.28);
    const av = kA || kT || kI;   // in volo è il corpo, non la centralina: si sbraccia di meno solo a controlli tutti spenti
    const tt = this.imp - this.sto; if (go || gs || ((ruota || ced) && Math.abs(th) > 0.05)) { const on = tt >= 0 && th > -0.05, kk = on ? ie : is, li = on ? lim : ls; t.Mal = -clamp(((tt - th) * 20 - q * 7) * kk, -li, li); } else if (inAria) t.Mal = -clamp((0.02 - o.peso * 0.25 - th) * (6 + 8 * av) - q * (2.5 + 2 * av), -3 - 4 * av, 3 + 4 * av) * t.I[0];
    // su una ruota sola non c'è niente che sterzi: si tiene in equilibrio col corpo, e a chiederlo un po' curva. All'inizio fa resistenza, poi si lascia andare; così anche a raddrizzarla
    if ((ruota && th > 0.06) || (ced && th < -0.06)) {
      const du = lerp(3.4, 1.5, sst(6, 30, v)), X = f * lerp(0.24, 0.13, sst(6, 35, v)) * (ced ? 0.4 : 1); this.pw += ((X - this.fw) * du * du - 2 * du * 0.8 * this.pw) * h; this.fw += this.pw * h; t.Mas = -clamp(mgh * (1.9 * (phi - this.fw) + 0.55 * (p - this.pw)), -(ced ? 0.6 : 0.4) * mgh, (ced ? 0.6 : 0.4) * mgh); t.Mim = ced ? clamp((6 * Math.atan2(t.vl, Math.max(v, 2)) - t.om[1]) * t.I[1] * 14, -m * 4, m * 4) : clamp((G * Math.tan(clamp(phi, -0.5, 0.5)) / Math.max(v, 4) - t.om[1]) * t.I[1] * 8, -m * 2.2, m * 2.2); this.fr_ = phi; this.pr = p * 0.5;
    } else { this.fw *= 1 - Math.min(1, h * 4); this.pw = 0; if (inAria) { const X = clamp(this.fr_, -0.4, 0.4) * 0.4, l = (0.1 + 0.22 * av) * mgh; t.Mas = -clamp(t.I[2] * (26 * (phi - X) + 8 * p), -l, l); if (v > 3) t.Mim = clamp((3.5 * Math.atan2(t.vl, Math.max(u, 3)) - t.om[1]) * t.I[1] * 6, -l * 0.7, l * 0.7); } }   // in volo ci si rimette dritti e si punta il muso dove si va
    // ---- da fermi: piedi per terra, e all'indietro si spinge a piedi
    if (v < 0.5 && gas < 0.03 && freno < 0.05) { A.Tb = Math.max(A.Tb, 60); B.Tb = Math.max(B.Tb, 80); } if (!inp) { A.Tb = B.Tb = 200; } this.retroM = false;
    if (u < 0.6 && freno > 0.3 && gas < 0.05 && !inAria && Math.abs(th) < 0.15) { A.Tb = B.Tb = 0; this.retroM = u < -0.15; const g = clamp((-1.1 - u) * m * 3, -m * 1.5, 0), F = this.aF; F[0] = o.fx * g; F[1] = o.fz * g; t.aFx = F; }
  }
  // ---- il freno dietro. La ruota bloccata non tiene più di lato e la coda esce; quanto esce lo decide la levetta (CODA.gira per coda), e chi guida controsterza e la tiene lì. Lasciato il freno, la
  // coda rientra piano: se riprendesse presa di colpo, la moto sbalzerebbe via chi guida. co: quanto sta scivolando adesso; sb_: l'angolo fra dove guarda e dove va (sinistra +)
  scivola(t, h, bl, o) {
    const Q = this.reg, v = o.v, u = o.u; this.sb_ = v > 1.5 ? clamp(-Math.atan2(t.vl, Math.max(u, 1)), -1.2, 1.2) : this.sb_ * (1 - Math.min(1, h * 6)); const on = o.inAria || o.ruota || o.ced ? 0 : Math.min(1, bl * 1.5) * sst(1.5, 4, v); this.co += (on - this.co) * Math.min(1, h * (on > this.co ? 14 : CODA.torna)); if (this.co < 0.004) { this.co = this.cs = this.cX = 0; return; }
    if (o.inAria) { this.cs = 0; return; } const X = Math.min(1, bl * 1.5) * Math.min(0.62, CODA.gira * Q.coda) * Math.sign(this.s) * sst(0.03, 0.75, Math.abs(this.s)) * (1 - CODA.forte * sst(18, 38, v)), g = (t.acc[0] * o.fz - t.acc[2] * o.fx) / Math.max(v, 3); this.cX += (X - this.cX) * Math.min(1, h * CODA.svelta);
    const e = this.cX - this.sb_, la = 1 - Math.min(1, bl * 1.5), k2 = e * this.sb_ < 0 ? 1 - la : 1; this.cs = this.co * this.sb_ * (1 - CODA.ruota * la); t.Mim += this.co * clamp(CODA.k * CODA.k * e * k2 - 2 * CODA.z * CODA.k * (1 + CODA.ferma * la) * (t.om[1] - g * (1 - la)), -CODA.max, CODA.max) * t.I[1];
    t.campo += this.co * lerp(CODA.segue, CODA.prende, la) * G * Math.sin(this.sb_);   // e la strada segue il muso: mentre scivola un po', lasciato il freno di più (è lì che si riapre il gas)
  }
  // cade: troppo piegata, troppo in piedi, sbalzato, o una botta che strappa le mani dal manubrio
  cadere(t, h, phi, p, th) {
    if (this.caduto) return true; const su = t.R[4], m = t.m, B = t.ruote[1]; this.sch = Math.abs(B.b) > 0.22 && !B.aria && t.vel > 6 ? 0.6 : Math.max(0, this.sch - h); if (this.sch > 0.59) this.schS = Math.sign(phi) || 1;
    this.botta += Math.hypot(t.fuX, t.fuZ) / m * h + (t.fuB || 0); t.fuB = 0; this.botta *= 1 - Math.min(1, h * 9); let c = null;
    if (Math.max(th, th - this.pen) > 1.25) c = 'impennata'; else if (Math.min(th, th - this.pen) < -1.2) c = 'stoppie'; else if (this.sch > 0 && phi * this.schS < 0.1 && Math.abs(p) > 5.5) c = 'sbalzato'; else if (Math.abs(phi) > 1.2 || su < 0.15) c = this.botta > 2 ? 'urto' : 'scivolata'; else if (this.botta > 4.6 * this.reg.tiene) c = 'urto'; else if (t.rotto) c = 'urto';
    if (c) { this.caduto = c; t.Tst = 0; for (const r of t.ruote) r.Tb = 15; } return !!c;
  }
  // nessuno tiene il busto fermo: un dondolio lento e mai uguale, più piano si va più si vede
  rumore(h, v) { if (this.n % 24 === 0) { this.rs = (this.rs * 16807) % 2147483647; this.ru1 = this.rs / 1073741823 - 1; } this.ru2 += (this.ru1 - this.ru2) * Math.min(1, h * 2.2); this.rum += (this.ru2 * lerp(0.16, 0.05, sst(4, 25, v)) * sst(0.5, 3, v) - this.rum) * Math.min(1, h * 2.2); }
  // cambio automatico: sale quando il motore ha dato, scala quando serve
  cambia(t, h, gas, v) {
    const D = t.D, M = D.mot; this.sale = Math.max(0, this.sale - h); if (D.cvt) return; if (t.cambio > 0) { const w = Math.abs(t.ruote[1].om * t.rapporto()) * 30 / Math.PI; if (w > M.min * 1.3) t.rpm += (w - t.rpm) * Math.min(1, h * 30); return; }   // nel cambio il motore si mette al giro giusto da solo: se no, in piega, la frizione darebbe uno strappo
     if (t.marcia < 1) t.marcia = 1; const n = D.marce.length, k = 30 / Math.PI * D.fin / D.post.r, giri = (i) => v * k * D.marce[i - 1], sp = sst(0.15, 0.85, gas), su = Math.max(lerp(M.max * 0.36, M.max * 0.985, sp), M.C[1][0] * 0.85), g = giri(t.marcia);
    if (t.marcia < n && g > su && B0(t) && this.sale <= 0) { t.marcia++; t.cambio = 0.1; this.sale = 0.6; } else if (t.marcia > 1 && this.sale <= 0) { const a = giri(t.marcia - 1), sotto = lerp(M.max * 0.24, M.max * 0.58, sst(0.3, 1, gas)), lim = lerp(M.max * 0.38, M.max * 0.84, sst(0.3, 1, Math.max(gas, this.fr * 0.9))); if (g < sotto && a < lim || g < M.min * 1.3) { t.marcia--; t.cambio = 0.1; this.sale = 0.3; } }
  }
  // quel che si vede (t.vis). I movimenti piccoli e svelti di chi guida non cambiano la guida: molle solo per il disegno
  figura(t, dt) {
    const V = t.vis, v = Math.abs(t.u), ac = t.acc, R = t.R, q = t.qj, dv = clamp(dt, 0.001, 0.05); V.forca = q[3]; V.forcellone = q[4]; V.busto = q[5]; V.lat = t.po[0]; V.Tman = this.T; V.piede = this.piede;
    const ds = this.ferma(1, this.fr_); V.del = q[2] + clamp((q[2] - ds) * 0.6 * sst(8, 16, v), -0.06, 0.06);   // lo sterzo contrario, forte, è di mezzo grado: lo si fa vedere un po' di più
    const n = clamp(dv * 240, 1, 8) | 0, h = dv / n, av = ac[0] * R[6] + ac[1] * R[7] + ac[2] * R[8], su = ac[0] * R[3] + ac[1] * R[4] + ac[2] * R[5], al = su > 9 ? 0.06 : 0; for (let i = 0; i < n; i++) { this.suV = molla(this.suX, this.suV - 0.55 * su * h, al, 21, 0.35, h); this.suX = clamp(this.suX + this.suV * h, -0.06, 0.08); this.avV = molla(this.av, this.avV, clamp(-av * 0.011, -0.12, 0.14) + t.po[2] * 0.9, 8, 0.5, h); this.av += this.avV * h; } V.su = this.suX; V.bustoAv = this.av;
  }
}
const B0 = (t) => t.ruote[1].k < 0.15;
