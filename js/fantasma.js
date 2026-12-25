// Fantasma (gt71): nelle gare a tempo corre con te la tua prova migliore, traslucida. Le tracce stanno in chiavi loro, albgt.fant.<gara>,
// mai nella partita; clearGame (js/hud.js) le toglie. Le gare le guarda da ACT.osserva (js/activities.js).
export class Fantasma {
  static ramo = 'tempi'; static base = {}; static pronta = false;
  constructor(H, D) { this.H = H; this.D = D || {}; }
}
