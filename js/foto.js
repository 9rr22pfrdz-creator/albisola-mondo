// Modalità foto (gt71): il mondo si ferma e la camera si stacca. main.js, finché on è true, le dà tasti, camera e fine del disegno.
// Spenta non costa niente. ora0: l'ora vera della partita, che qui si può cambiare solo per la foto (writeSave salva quella).
export class Foto {
  static pronta = false;
  constructor(H) { this.H = H; this.on = false; this.ora0 = 0; this.pronta = Foto.pronta; }
  apri() { return false; }   // torna true se si è aperta
  chiudi() { }
  tasto(e, giu) { }          // tastiera, a modalità aperta
  joypad(J, dt) { }          // controller: azioni del contesto «foto» di js/pad.js
  camera(dt) { }             // al posto di updateCamera
  dopo() { }                 // appena disegnato il fotogramma
}
