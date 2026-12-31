// Salto e atterraggio (palestra; PALESTRA.md). Si monta con montaSalto(Walker, FOOT), senza toccare js/foot.js. Il corpo lo muove js/moto.js.
// - Slancio: chi salta prima si carica, poco. Da fermi ci si piega; di corsa si aspetta che tocchi il piede da cui staccare, abbassandosi in quel passo.
//   Il tasto premuto un attimo prima di toccare terra vale lo stesso. La spinta dura quanto le gambe ci mettono a stendersi, non un fotogramma.
// - Atterraggio: secondo l'altezza da cui si arriva. Gambe che cedono; giù fino alle mani per terra; rotolata se si va avanti; faccia a terra.
// w.sl = stato (lo legge il corpo): pre 0..1 quanto è caricato, corsa; w.att = ultimo atterraggio { n, k, v, h, vo }
export const SALTO = {
  nuovo: true,
  slancio: 1,      // durata dello slancio (1: circa 0,16 s da fermi, da 0,05 a 0,17 s di corsa)
  alto: 0.8,       // metri: quanto si salta di corsa; da fermi tre quarti
  molle: 1,        // quanto ci si piega atterrando
  mani: 2.3,       // da quanti metri di caduta si finisce con le mani a terra
  rotola: 2.6,     // da quanti metri, andando avanti, si rotola
  faccia: 4.8,     // da quanti metri le gambe non reggono e si finisce lunghi
};
export const SALTO0 = { ...SALTO };
const TP = 0.075, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), fraz = (x) => x - Math.floor(x), lerp = (a, b, t) => a + (b - a) * t;
const vuoto = () => ({ buf: 0, ten: false, on: false, t: 0, T: 0, pre: 0, corsa: 0, fr: 1, sp: 0, V: 0, cap: -1, cx: 0, cz: 0, vc: 0, dopo: 0, k: 1, fermo: 0, cede: 0, si: false, libero: true });
export function montaSalto(Walker, FOOT) {
  const W = Walker.prototype; if (W.passoSalto) return; const passo = (W.passoSalto = W.update), posto = W.place, via = W.stacca;
  // js/foot.js decide se il tasto è un salto (davanti a un ostacolo è il parkour a prenderselo): qui il salto si prenota, e parte dopo lo slancio
  W.stacca = function () { const J = this.sl; if (!J || J.libero !== false) return via.call(this); if (!J.on) { J.buf = Math.max(J.buf, 0.1); J.si = true; } };
  W.place = function (...a) { this.sl = vuoto(); this.att = null; if (this.capriola >= 0) this.capriola = -1; return posto.apply(this, a); };
  W.update = function (dt, inp) {
    const J = this.sl || (this.sl = vuoto()), S = SALTO, G = FOOT.GRAV;
    J.libero = true; if (!S.nuovo || this.vecchio || this.swim || (this.rot && this.rot.on) || (this.pk && this.pk.on)) { J.on = false; J.pre = J.sp = J.buf = 0; if (J.cap >= 0) { J.cap = -1; this.capriola = -1; } return passo.call(this, dt, inp); }
    const L = Math.min(1, Math.hypot(inp.mx || 0, inp.mz || 0)), v = Math.hypot(this.vx, this.vz), I = J.I || (J.I = {}); Object.assign(I, inp);
    if (inp.jump && !J.ten) J.buf = 0.17; else J.buf -= dt; J.ten = !!inp.jump; J.dopo -= dt; if (J.fermo > 0) { J.fermo -= dt; I.mx = I.mz = 0; J.buf = Math.min(J.buf, 0); }   // giù con le mani a terra: prima ci si tira su
    if (J.buf <= 0) J.si = false;
    // rotolata: si va avanti col giro del corpo, poi si riprende a correre
    if (J.cede > 0) { J.cede -= dt; I.mx = J.cx * 0.99; I.mz = J.cz * 0.99; I.sprint = I.walk = false; if (!this.ground) J.cede = 0; else if (J.cede <= 0) { J.cap = 0.07; this.capriola = J.cap; } }   // prima i piedi toccano e le ginocchia cedono, poi si va giù con le mani
    if (J.cap >= 0) {
      J.cap += dt / 0.74; if (J.cap >= 0.8 || !this.ground) { J.cap = -1; this.capriola = -1; J.dopo = 0; } else { this.capriola = J.cap; const q = lerp(J.vc, Math.min(J.vc, 3.6), clamp(J.cap * 1.6, 0, 1)); this.vx = J.cx * q; this.vz = J.cz * q; I.mx = J.cx * 0.99; I.mz = J.cz * 0.99; I.sprint = false; I.walk = false; }
    }
    // caricamento
    const pronto = this.ground && !J.on && J.cap < 0 && !(J.cede > 0) && !(this.stun > 0) && !(J.fermo > 0) && J.dopo <= 0 && this.jumpCD <= 0;
    if (J.si && J.buf > 0 && pronto) {
      J.on = true; J.si = false; J.t = dt; J.buf = 0; J.fr = 1; J.corsa = clamp((v - 1.2) / 1.6, 0, 1); let T = lerp(0.16, 0.12, clamp(v / 1.5, 0, 1)) * S.slancio;
      if (J.corsa > 0.5 && this.cad > 0.4) { let a = 9; for (const g of [0.25, 0.75]) { let q = fraz(g - (this.gf || 0)) / this.cad; if (q < 0.05 * S.slancio) q += 1 / this.cad; a = Math.min(a, q); } T = Math.min(a, 0.17 * S.slancio); J.fr = clamp(a / Math.max(T, 0.02), 1, 2.4); }
      J.T = Math.max(0.03, T); J.k = lerp(0.75, 1, J.corsa) * (this.sprinting ? 1.05 : 1);
    }
    if (J.on) {
      if (!this.ground) { J.on = false; } else if ((J.t += dt) >= J.T) {   // si stacca
        J.on = false; const h = S.alto * J.k, b = 0.66 * TP; J.V = G * (Math.sqrt(b * b + 2 * h / G) - b); J.sp = TP; this.jumpCD = 0.2; via.call(this); this.salta = J.V;
      }
    }
    J.pre = J.on ? Math.min(1, J.t / J.T) : 0;
    if (J.sp > 0) { J.sp -= dt; const u = clamp(1 - J.sp / TP, 0, 1); this.vy = J.V * (0.3 + 0.7 * u * (2 - u)) + G * dt; if (J.sp <= 0) { J.sp = 0; this.vy = J.V + G * dt / 2; } }   // le gambe si stendono: la velocità cresce
    const x0 = this.vx, z0 = this.vz; J.libero = false; I.jump = this.ground ? J.buf > 0 && pronto && !J.on && !J.si : !!inp.jump; passo.call(this, dt, I); J.libero = true; if (this.carica > 0) { this.carica = 0; J.si = true; } if (J.si && this.jumpCD > 0.3) this.jumpCD = 0;
    if (this.pk) { if (this.pk.cede > 0) { this.pk.cede = 0; this.molle = 0; } if (this.pk.on) { J.on = J.si = false; J.pre = J.sp = J.buf = 0; } }   // la rotolata la decide questo file
    if (J.sp > 0) { this.terra = 2 * J.V / G; this.salta = J.V; }
    // atterraggio
    for (const e of this.events) if (e.t === 'land') {
      const h = e.v * e.v / (2 * G), vo = Math.hypot(x0, z0), piano = L > 0.4 ? vo > 1.8 : vo > 3; this.stun = 0; this.vx = x0; this.vz = z0;
      const k = h >= S.faccia && this.aFaccia ? 'faccia' : h >= S.rotola && piano ? 'rotola' : h >= S.mani ? 'mani' : 'molle'; J.sp = 0; J.on = false; this.att = { n: ((this.att && this.att.n) || 0) + 1, k, v: e.v, h, vo };
      if (k === 'rotola') { J.cede = 0.1; const c = 1 / vo; J.cx = x0 * c; J.cz = z0 * c; J.vc = Math.max(3.4, vo * 0.92); }
      else if (k === 'molle') { const q = 1 - clamp((h - 0.6) / 1.6, 0, 1) * 0.45; this.vx *= q; this.vz *= q; J.dopo = 0.07; }
      else { const q = k === 'mani' ? 0.22 : 0.4; this.vx *= q; this.vz *= q; J.fermo = k === 'mani' ? 0.45 + 0.5 * clamp((h - S.mani) / 3, 0, 1) : 1.3; J.dopo = 0.1; if (k === 'faccia' && this.aFaccia) this.aFaccia(e.v, x0, z0); }
      break;
    }
  };
}
