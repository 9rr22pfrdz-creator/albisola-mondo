// Lanci di precisione (gt71): una sfera in quota, pochi secondi per accettare, giù verso il bersaglio. Vedi js/sfide.js.
export class Lanci {
  static ramo = 'lanci'; static base = { rec: {}, ali: {}, tutti: 0 }; static pronta = false;   // record in punti: senza tuta e con la tuta
  constructor(H, D) { this.H = H; this.D = D || []; }
}
