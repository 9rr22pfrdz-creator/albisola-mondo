// Il tempo di un fotogramma e i lavori pesanti a pezzetti (gt67).
// Uno schermo a 120 Hz lascia 8,3 ms a fotogramma e il gioco ne usa circa la metà: chi costruisce un riquadro, monta un'auto o taglia una
// scocca non può prendersene cinque di fila. Regola sola per tutti: il lavoro lungo si spezza in tappe (un generatore: ogni yield è un posto
// dove fermarsi), si fa prima che serva, e a ogni fotogramma se ne fa quanto ce ne sta (quota), poco a 120 Hz e di più a 60 o a 30.
export const TEMPO = {
  periodo: 1000 / 60, certo: false,   // quanto dura un fotogramma di questo schermo (ms), stimato; certo: si è visto abbastanza regolare
  t0: 0, pesante: 0, n: 0, raw: 16,   // raw: quanto è durato quello prima; quando è cominciato questo fotogramma, quanti ms se ne sono già andati in lavori pesanti, quanti ne sono passati
};
const D = new Float64Array(48); let di = 0, resto = 0; const _s = new Float64Array(48);
// inizio di un fotogramma: raw è quanto è passato dal precedente (ms, dall'orario del browser)
export function inizia(raw) {
  TEMPO.t0 = performance.now(); TEMPO.pesante = 0; TEMPO.n++; TEMPO.raw = raw; D[di++ % 48] = raw;
  if (di % 24 || di < 48) return; _s.set(D); _s.sort(); const b = _s[14]; let s = 0, n = 0; for (const v of D) if (Math.abs(v - b) < 1.3) { s += v; n++; }   // il passo di base è quello dei fotogrammi andati bene; la media toglie l'arrotondamento
  TEMPO.certo = n >= 28 && b > 3.5 && b < 42; TEMPO.periodo = Math.min(42, Math.max(4, s / n));
}
// la durata da dare al gioco. L'orario del fotogramma può essere arrotondato al millisecondo (Safari): a 120 Hz verrebbe 8, 8, 9 e chi va
// forte avanzerebbe a strappi di tre centimetri. Vicino al passo dello schermo si usa quello, e lo scarto si recupera piano: il tempo totale non cambia
export function passoLiscio(raw) {
  const P = TEMPO.periodo, k = Math.round(raw / P); if (!TEMPO.certo || k < 1 || k > 4 || Math.abs(raw - k * P) > Math.min(1.1, P * 0.2)) { resto = 0; return raw; }
  resto += raw - k * P; const c = Math.abs(resto) > 0.7 ? Math.sign(resto) * 0.15 : 0; resto -= c; return k * P + c;
}
// quanti ms può prendersi un lavoro in questo fotogramma: una parte del passo dello schermo, meno quello che altri lavori pesanti hanno già preso
export const quota = (parte = 0.18, min = 1, max = 6) => Math.min(max, Math.max(min, TEMPO.periodo * parte)) - TEMPO.pesante;
export const speso = (ms) => { TEMPO.pesante += ms; };

// ---- la coda: prima quello che serve subito (0), poi quello che servirà (1), poi il resto (2); quello che non si sa spezzare (3) solo a gioco fermo. f: funzione o generatore; chiave: chi c'è già non si
// rimette, al massimo passa davanti
const CODE = [[], [], [], []]; let ora = null;
export const GUASTI = [];   // lavori finiti in errore: il gioco va avanti lo stesso, ma non devono essercene (lo guardano tools/pad.cjs e tools/schermo.cjs)
export function metti(f, pr = 1, chiave = null) {
  if (chiave) {   // passa davanti anche chi è a metà, e ci resta se qualcosa di urgente lo interrompe
    if (ora && ora.chiave === chiave) { if (pr < ora.pr) ora.pr = pr; return; }
    for (let q = 0; q < 4; q++) { const i = CODE[q].findIndex((j) => j.chiave === chiave); if (i >= 0) { if (q > pr) { const [j] = CODE[q].splice(i, 1); j.pr = pr; CODE[pr].push(j); } return; } }
  }
  CODE[pr].push({ f, chiave, pr });
}
export const inCoda = () => CODE[0].length + CODE[1].length + CODE[2].length + CODE[3].length + (ora ? 1 : 0);
export const daFare = () => CODE[0].length + CODE[1].length + CODE[2].length + (ora && ora.pr < 3 ? 1 : 0) > 0;   // senza contare quelli da gioco fermo
export const stato = () => CODE.map((q) => q.length).join('/') + (ora ? ' ' + (ora.chiave || '·') : '');   // per le prove e il registratore degli scatti
export const SPIA = { f: null };   // chi vuole sapere che cosa si è fatto e in quanti ms (js/scatti.js, solo a registratore acceso)
// una tappa; falso se non c'è niente da fare
function tappa(fermo = false) {
  if (ora && ora.pr > 0 && CODE[0].length) { CODE[ora.pr].unshift(ora); ora = null; }   // arriva qualcosa di urgente: quello di prima aspetta a metà
  if (!ora) { ora = CODE[0].shift() || CODE[1].shift() || CODE[2].shift() || (fermo && CODE[3].shift()); if (!ora) return false; }
  const J = ora, t = SPIA.f ? performance.now() : 0; try { if (!J.it) { const r = J.f(); if (r && typeof r.next === 'function') J.it = r; else ora = null; } else if (J.it.next().done) ora = null; } catch (e) { ora = null; if (GUASTI.length < 20) GUASTI.push(`${J.chiave || ''}: ${e && e.message}`); console.warn('lavoro', J.chiave || '', e && e.message); }
  if (t && SPIA.f) SPIA.f(J.chiave, performance.now() - t);
  return true;
}
// in partita, a fine fotogramma: poche tappe, solo se ci stanno. Chi non ne trova mai il posto (gioco pesante) ne fa comunque una ogni tanto; quello
// che serve subito va avanti di una tappa per fotogramma in ogni caso
let fame = 0;
export function passo() {
  if (ora && ora.pr === 3) { CODE[3].unshift(ora); ora = null; }   // cominciato a gioco fermo: riprende alla prossima pausa
  if (!ora && !CODE[0].length && !CODE[1].length && !CODE[2].length) return;
  const t = performance.now(), ms = Math.min(quota(0.2, 1, 4), TEMPO.periodo * 0.7 - (t - TEMPO.t0)); if (ms < 0.4 && !CODE[0].length && !(ora && ora.pr === 0) && ++fame < 8) return; fame = 0;
  do { if (!tappa()) break; } while (performance.now() - t < ms * 0.6); speso(performance.now() - t);
}
// a gioco fermo (schermata d'inizio, menu): di filato per ms
export function fila(ms) { const t = performance.now(); while (performance.now() - t < ms) if (!tappa(true)) return false; return true; }

// ---- cose da fare fra n fotogrammi: quello che segue un botto (la gente che scappa) non deve cadere tutto nello stesso
const POI = [];
export const fra = (n, f) => { POI.push([TEMPO.n + n, f]); };
export function scaduti() { for (let i = 0; i < POI.length; i++) if (POI[i][0] <= TEMPO.n) { const f = POI[i][1]; POI.splice(i--, 1); f(); return; } }   // una per fotogramma
