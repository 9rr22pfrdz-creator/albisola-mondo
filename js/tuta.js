// Tuta alare (gt71): si compra una volta, le ali si aprono e si chiudono in caduta libera, prima della vela.
// js/para.js, finché aperte è true, chiama passo() al posto della caduta di sempre; ad ali chiuse la caduta è quella di prima, tale e quale.
export class Tuta {
  static ramo = 'tuta'; static base = { ha: 0 }; static pronta = false;
  constructor(H) { this.H = H; this.aperte = false; this.volo = false; }   // volo: in questo lancio le ali si sono aperte almeno una volta
  get ha() { return !!(this.pronta && this.R && this.R.ha); }
  via() { this.aperte = false; this.volo = false; }   // un lancio nuovo, o finito male
  tasto() { return false; }   // E, il tasto del controller o ALI: torna true se è cambiato qualcosa
  passo(P, dt, ix, iy, h, w) { }   // aggiorna P.vx, P.vy, P.vz (m/s) e P.ha (rotta): spostamento e urti li fa para.js
}
