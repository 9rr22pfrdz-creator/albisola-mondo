// Autovelox al contrario (gt71): le colonnine premiano chi ci passa più forte. Regole, premi e contratto: vedi js/sfide.js e tools/sfide.mjs.
export class Velox {
  static ramo = 'vel'; static base = { rec: {}, stelle: {}, tutte: 0 }; static pronta = false;   // rec: id → km/h; stelle: id → 0-3 già pagate
  constructor(H, D) { this.H = H; this.D = D || []; }
}
