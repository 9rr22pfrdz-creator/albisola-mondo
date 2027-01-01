// Le parole e i numeri della prova su strada (js/strada.js): mezzi, cursori, tipi di guida, confronto.
export const MEZZI = { ponente: ['Berlina', 0x2f6fae], pulce: ['Citycar', 0xe8b62a], falesia: ['Coupé', 0xb3261e], lampo: ['Sportiva', 0x1d1f24], squalo: ['Supercar 4x4', 0xf0c419], camoscio: ['Fuoristrada', 0x5b6b3a], mulo: ['Furgone', 0xe9e9e6], falco: ['Moto naked', 0xc22f1e], saetta: ['Moto sportiva', 0x2456a6], stambecco: ['Moto da enduro', 0xf0a020], gabbiano: ['Scooterone', 0x9aa3a8], zanzara: ['Scooter 50', 0xe8b62a] };
// chiave, titolo, da, a, passo, unità, decimali, spiegazione
export const AUTO_R = [
  'Gomme e aiuti',
  ['presa', 'Presa delle gomme', 0.5, 1.8, 0.05, '', 2, 'A 1 tengono come quelle vere. Più alta: curve più veloci e frenate più corte, come nei giochi.'],
  ['aiuti', 'Aiuti elettronici', 0, 1, 0.05, '', 2, 'ABS, antipattinamento e stabilità insieme. A 0 fai tutto tu: le ruote si bloccano e pattinano.'],
  ['controsterzo', 'Controsterzo da solo', 0, 1.2, 0.05, '', 2, 'Se il dietro scappa, quanto le ruote davanti si girano da sole per raddrizzare. A 0 devi farlo tu.'],
  'Lo sterzo',
  ['dolce', 'Dolcezza al centro', 1, 3, 0.05, '', 2, 'A 1 la levetta è diretta. Più alta: i piccoli tocchi sterzano poco, a fondo corsa non cambia niente.'],
  ['mani', 'Sveltezza del volante', 0.3, 2.5, 0.05, '', 2, 'Quanto in fretta chi guida gira il volante quando muovi la levetta.'],
  'Motore e freni',
  ['motore', 'Motore', 0.4, 2, 0.05, '', 2, 'A 1 è quello di un’auto vera della stessa taglia.'],
  ['freni', 'Freni', 0.4, 2, 0.05, '', 2, 'La forza dell’impianto. Oltre un certo punto decidono le gomme.']];
export const MOTO_R = [
  'La levetta',
  ['subito', 'Primo tocco', 0, 1, 0.05, '', 2, 'Quanto risponde già il primo tratto della levetta. Alto: i piccoli tocchi fanno subito girare.'],
  ['dolce', 'Dolcezza al centro', 0, 4, 0.05, '', 2, 'Il resto della corsa. Più alta: serve più levetta per piegare tanto, e le correzioni sono più fini.'],
  ['pronta', 'Sveltezza a piegare', 0.4, 2, 0.05, '', 2, 'Quanto in fretta la moto va giù.'],
  ['torna', 'Sveltezza a rialzarsi', 0.4, 2, 0.05, '', 2, 'Quanto in fretta torna dritta, o passa da una parte all’altra.'],
  ['contro', 'Aiuto al controsterzo', 0, 1, 0.05, '', 2, 'Una moto vera per piegare sterza un attimo dalla parte sbagliata. A 0 è così. A 1 gira subito dove dici tu.'],
  'Piega e peso',
  ['piega', 'Piega massima', 0.5, 1.25, 0.05, '', 2, 'A 1 è quella di quel tipo di moto: 47 gradi la naked, di più la sportiva, meno gli scooter.'],
  ['peso', 'Quanto si sporge chi guida', 0, 1.6, 0.05, '', 2, 'Spostando il peso dentro la curva la moto piega un po’ meno alla stessa velocità.'],
  ['presa', 'Presa delle gomme', 0.6, 1.8, 0.05, '', 2, 'A 1 è una gomma stradale vera. Più alta: perdona di più gas e freno in piega.'],
  ['aiuti', 'Aiuti elettronici', 0, 1, 0.05, '', 2, 'ABS e antipattinamento anche in curva. A 0 un colpo di gas in piega ti butta giù.'],
  'Impennata e stoppie',
  ['impenna', 'Impennata: quanto si alza', 0, 2, 0.05, '', 2, 'Col peso indietro e il gas. A 0 non si alza mai da sola.'],
  ['stoppa', 'Stoppie: quanto si alza', 0, 2, 0.05, '', 2, 'Col peso avanti e il freno.'],
  ['regge', 'Quanto resta in equilibrio', 0, 3, 0.1, 's', 1, 'Se insisti oltre questo tempo, ti ribalti.'],
  'Motore e freni',
  ['motore', 'Motore', 0.4, 2, 0.05, '', 2, 'A 1 è quello vero.'],
  ['freni', 'Freni', 0.4, 2, 0.05, '', 2, 'A 1 sono quelli veri.']];
export const TIPI_AUTO = [
  ['Realistica', {}, 'Gomme, motore e freni come le auto vere. Gli aiuti sono quelli di serie.'],
  ['Vivace', { presa: 1.2, aiuti: 0.8, mani: 1.2, freni: 1.1 }, 'Si comporta uguale, ma tiene un quinto di più.'],
  ['Generosa', { presa: 1.45, aiuti: 0.9, mani: 1.35, controsterzo: 0.9, freni: 1.25, motore: 1.1 }, 'Tiene quanto l’auto del gioco di adesso, col peso e le sospensioni nuove.'],
  ['Senza aiuti', { aiuti: 0, controsterzo: 0 }, 'Niente ABS né controllo di stabilità: un’auto vera di trent’anni fa.']];
export const TIPI_MOTO = [
  ['Equilibrata', {}, 'Gira appena tocchi la levetta e piega quanto una moto vera.'],
  ['Realistica', { presa: 1, contro: 0.15, aiuti: 0.45, subito: 0.35, dolce: 1.6, pronta: 0.9, torna: 0.9 }, 'Per piegare controsterza davvero: entra in curva un attimo dopo.'],
  ['Generosa', { presa: 1.45, contro: 0.9, aiuti: 1, piega: 1.1, pronta: 1.25, torna: 1.35, freni: 1.15 }, 'Più svelta, piega di più e perdona il gas e il freno in curva.'],
  ['Senza aiuti', { aiuti: 0, contro: 0, presa: 1 }, 'Né ABS né antipattinamento: gas e freno in piega vanno dosati.']];
// [auto vera della stessa taglia (da, a), fisica nuova, fisica del gioco (gt100)]. Le prime sono i valori tipici delle prove su strada, le altre misurate con
// tools/prova_telaio.mjs (valori di serie) e con js/car.js alle stesse condizioni
export const RIGHE = [['a', 'Da 0 a 100 km/h', 's', 1, 18], ['f', 'Frenata da 100 km/h', 'm', 1, 50], ['g', 'Presa in curva a sterzo pieno', 'g', 2, 2.2], ['m', 'Velocità massima', 'km/h', 0, 350]];
export const CONFRONTO = {
  ponente: { a: [[8.5, 9.5], 8.8, 7.7], f: [[36, 39], 38.5, 33.3], g: [[0.85, 0.92], 0.89, 1.3], m: [[200, 215], 209, 200] },
  pulce: { a: [[12, 14.5], 12.5, 10.5], f: [[38, 42], 40.4, 36.9], g: [[0.78, 0.85], 0.82, 1.19], m: [[155, 170], 164, 162] },
  falesia: { a: [[5, 6], 5.6, 5.5], f: [[33, 36], 34, 30], g: [[0.92, 1], 0.96, 1.45], m: [[250, 265], 257, 232] },
  lampo: { a: [[3.5, 4.2], 3.9, 3.5], f: [[30, 33], 29.6, 25.1], g: [[1, 1.1], 1.04, 1.65], m: [[300, 320], 314, 319] },
  squalo: { a: [[2.9, 3.4], 3.3, 2.3], f: [[28, 32], 27.3, 22.4], g: [[1.05, 1.2], 1.14, 1.8], m: [[320, 340], 336, 345] },
  camoscio: { a: [[12, 15], 13.8, 13.6], f: [[41, 46], 43.6, 42.6], g: [[0.65, 0.75], 0.73, 1.16], m: [[150, 165], 152, 155] },
  mulo: { a: [[14, 17], 15.6, 13.4], f: [[42, 47], 44.3, 39], g: [[0.7, 0.78], 0.75, 1.1], m: [[145, 160], 148, 149] },
  falco: { a: [[4, 4.8], 4.6, 3.9], f: [[38, 43], 40.5, 23.1], g: [[1, 1.15], 1.08, 2.1], m: [[190, 210], 203, 181] },
  saetta: { a: [[3, 3.5], 4, 3], f: [[37, 42], 42.3, 23.2], g: [[1.2, 1.45], 1.33, 2.1], m: [[285, 300], 300, 242] },
  stambecco: { a: [[6, 8], 7.3, 7.1], f: [[39, 44], 41.3, 23.4], g: [[0.9, 1.05], 0.93, 1.86], m: [[140, 175], 176, 138] },
  gabbiano: { a: [[8, 11], 10.1, 6.1], f: [[38, 44], 36.3, 23.8], g: [[0.75, 0.9], 0.85, 1.95], m: [[125, 140], 133, 131] },
  zanzara: { g: [[0.65, 0.8], 0.72, 1.77], m: [[45, 65], 58, 52] } };
