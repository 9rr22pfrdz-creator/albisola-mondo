// Anelli in volo (gt71): percorsi bassi fra i tetti; si parte passando nel primo anello già in volo. Vedi js/sfide.js.
export class Anelli {
  static ramo = 'anelli'; static base = { rec: {}, med: {} }; static pronta = false;   // rec: id → secondi; med: id → medaglia già pagata, 1-3
  constructor(H, D) { this.H = H; this.D = D || []; }
}
