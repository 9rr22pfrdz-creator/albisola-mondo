// Quanto è rigida la scocca sulle sue molle (gt72). Si vede e basta: la guida non ne sa niente (tools/assetto.mjs lo controlla). La morbidezza
// k dice quanto si muove rispetto alla misura di prima (1: tuffo di circa 4 gradi in frenata piena, quello che facevano tutte) e viene dai
// dati che il veicolo ha già: gomme e cavalli per chilo irrigidiscono; altezza sulla larghezza, baricentro alto, anni, cassoni e ponti da
// sterrato ammorbidiscono. Chi con questi conti verrebbe diverso da com'è ha nella voce del catalogo il campo mo, che moltiplica k.
// Da k viene tutto il resto: più rigida vuol dire meno ampiezza, molla più pronta, meno rimbalzo dopo e corsa verticale più corta
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const PISTA = 0.075, SERIE = 0.24;   // k di una tavoletta da pista: ci arriva qualunque auto elaborata al massimo; e fondo di serie: anche la più piantata, appena comprata, un filo si muove e lascia qualcosa da fare all'officina

// { k, h, max }: morbidezza e altezza del baricentro di serie, da tenere nella scheda (js/vehicles.js specOf). v voce del catalogo, S scheda
export function morbida(v, S) {
  const P = v.P || {}, alt = v.H / v.W, cv = v.ev ? v.ev.P * 1.36 : 282 * S.tq * S.redline / 7200, pp = cv / S.m * 1000;   // pp: cavalli per tonnellata
  const presa = clamp((S.mu - 0.9) / 0.7, 0, 1.1), forza = clamp(Math.log(pp / 75) / 1.72, 0, 1.1), sport = 0.6 * presa + 0.4 * forza;
  let a = -0.3 - 1.25 * sport + 0.35 * clamp((alt - 0.82) / 0.3, -0.7, 1.2) + 0.5 * clamp(S.h - 0.5, 0, 0.35);
  if (v.old) a += 0.15; if (v.ev) a -= 0.1;
  if (P.van || P.bed || P.cargo) a += 0.08; if (S.awd && !v.ev) a += 0.22 * clamp((130 - pp) / 40, 0, 1) * (P.clad || P.box || alt > 0.95 ? 1 : 0.4);   // quattro ruote motrici e pochi cavalli: molle lunghe, da sterrato
  const k = Math.cbrt((Math.exp(a) * (v.mo || 1)) ** 3 + SERIE ** 3), max = 0.93 * clamp(Math.sqrt(S.h / 0.5), 0.9, 1.35);   // max: mai più molle di com'erano fino alla gt70
  return { k: Math.min(max, k / (1 + (k / 1.45) ** 4) ** 0.25), h: S.h, max };
}

// i numeri che usano assetto() (js/guida.js), molla() e le due fisiche di prima (js/car.js), e gli urti (js/urti.js), da una scheda
// anche elaborata: molle, barre e altezza da terra portano k verso PISTA, un tanto a livello. Senza S.mol (due ruote, barche, velivoli) niente
export function molle(S) {
  const M = S.mol; if (!M) return null;
  const giu = 1 - S.h / M.h, t = clamp(Math.log(S.rollK || 1) / Math.log(0.44) + (giu > 0 ? giu * 0.7 : giu), -0.15, 1), fine = PISTA * clamp((M.k / 0.5) ** 0.25, 0.8, 1.25);
  const k = t > 0 ? M.k ** (1 - t) * fine ** t : M.k * (1 - t * 0.6), q = clamp(Math.log(1.05 / k) / 2.6, 0, 1), wb = S.a + S.b, max = M.max * Math.max(1, k / M.k);   // q: 0 molle, 1 tavoletta
  return {
    k, q, kp: Math.min(max, k * clamp(Math.sqrt(2.6 / wb), 0.85, 1.12)), kr: Math.min(max, k * clamp(Math.sqrt(1.8 / S.W), 0.9, 1.1)),   // corte: più tuffo; strette: più rollio
    w: 1 + 1.1 * q, z: 0.55 + 0.4 * q + (S.ev ? 0.12 : 0),   // prontezza (per quella di prima) e smorzamento della scocca
    v: 90 * (1 + 0.8 * q), c: 15 * (1 + 0.55 * q), corsa: 0.14 - 0.055 * q,   // molla verticale, ammortizzatore, corsa (m)
    uk: clamp(0.55 + 0.45 * k, 0.6, 1), uw: 13 * (1 + 0.35 * q), uz: 0.21 + 0.3 * q,   // ballo dopo una botta: ampiezza, prontezza, smorzamento
  };
}
