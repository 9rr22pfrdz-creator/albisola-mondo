// Regolazioni della guida delle auto (palestra; PALESTRA.md). La guida è quella del gioco (js/guida.js): qui si moltiplicano i suoi numeri, tutti a 1
// sono il gioco com'è; quelli di serie qui sono i valori scelti dall'utente il 31-12-2026. Si monta con montaAuto(Car), dopo gli altri, senza toccare js/car.js. Due ruote, barche e aerei restano fuori.
export const AUTO = {
  dolce: 1,         // levetta: 1 diretta come nel gioco; più alto, più dolce al centro
  sterzo: 1,        // prontezza del volante
  volta: 1,         // prontezza dell'auto a girare
  tenuta: 1,        // presa delle gomme
  retro: 0.86,      // presa dietro rispetto a davanti: sotto 1 il retro scappa prima
  motore: 1.05,     // spinta
  freni: 1.3,       // forza dei freni
  scocca: 1,        // quanto la scocca si corica e affonda
  aiuti: true };    // controllo di trazione e stabilità
const CHI = ['dolce', 'sterzo', 'volta', 'tenuta', 'retro', 'motore', 'freni', 'scocca'];
export function montaAuto(Car) {
  const C = Car.prototype; if (C.passoAuto) return; const step = C.passoAuto = C.step;
  C.step = function (dt, inp) {
    const S = this.S; if (S.two || S.boat || S.volo || !this.regolata) return step.call(this, dt, inp);
    const A = AUTO, f = CHI.map((k) => A[k]).join(); if (this.fA !== f || this.sA !== S) {   // la scheda del mezzo coi numeri cambiati, rifatta solo quando serve
      this.fA = f; this.sA = S; this.dA = Object.assign(Object.create(Object.getPrototypeOf(S)), S, { steerK: (S.steerK || 1) * A.sterzo, mu: S.mu * A.tenuta, gR: (S.gR || 1) * A.retro, brake: S.brake * A.freni, brkK: (S.brkK || 1) * A.freni, rollK: (S.rollK || 1) * A.scocca });
      this.mA = this.mo ? { ...this.mo, kp: this.mo.kp * A.scocca, kr: this.mo.kr * A.scocca } : this.mo;
    }
    const kM = this.kM, mo = this.mo, pw = this.power, as = this.assist, x = inp.steer || 0, I = this.inA || (this.inA = {}); Object.assign(I, inp); I.steer = inp.analog ? Math.sign(x) * Math.abs(x) ** A.dolce : x;
    this.S = this.dA; this.mo = this.mA; this.kM = kM * A.volta; this.power = pw * A.motore; this.assist = A.aiuti && as;
    try { step.call(this, dt, I); } finally { if (this.S === this.dA) this.S = S; if (this.mo === this.mA) this.mo = mo; this.kM = kM; this.power = pw; this.assist = as; }
  };
}
