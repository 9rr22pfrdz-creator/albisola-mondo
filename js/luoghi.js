// Luoghi simbolo ridisegnati guardando foto di riferimento (nessuna foto né ritaglio è pubblicato): torre della darsena, Crescent,
// Torretta, Duomo, portici, Priamar, chiese e ville. Ogni zona ha il suo elenco, con chiave l'id del palazzo nei riquadri (d.b[].id):
//   'id': { senza: 'tutto' | 'tetto' | metri | undefined, stile: { c, g, s, u, fh, … }, corpi(b), fai(b, S) }
// senza = che cosa NON disegnare del palazzo generico (gli ingombri restano sempre quelli della pianta); un numero tiene le
// pareti generiche solo fino a quell'altezza da terra (piano terreno con vetrine e porte), niente tetto.
// stile = valori del palazzo cambiati prima di disegnarlo (colori, famiglia di finestre, altezza dei piani), o una funzione stile(b).
// corpi = pareti con finestre su un'altra pianta: [{ r: [[x, z], …], y0, y1, fh, u, c, g, s, nb, seed, lati: [indici dei lati] }],
// disegnate dallo shader delle facciate insieme alle altre (di sera le finestre si accendono come ovunque).
// fai disegna i pezzi in più nella mesh dei muri del riquadro (colori lineari nei vertici): nessuna chiamata di disegno e
// nessuno shader in più. S = { quad(a, b, c, d, col), tri(a, b, c, col), prism, post, ground(x, z), lin(0xrrggbb), coll, t, d,
// lato(b, q) -> { a, b, u, n, L } (estremi, direzione lungo il lato, normale verso fuori, lunghezza), scatola(o, u, n, s0, s1, t0, t1, y0, y1, col) }
import { PORTO, LONTANI as PORTO_LONTANI, OGGETTI, murata } from './luoghi_porto.js?v=gt101';
import { CENTRO, CENTRO_PUNTI } from './luoghi_centro.js?v=gt101';
import { PAESI, PAESI_PUNTI, PAESI_LONTANI } from './luoghi_paesi.js?v=gt101';
import { SUPERIORE, SUPERIORE_PUNTI, SUPERIORE_LONTANI } from './luoghi_superiore.js?v=gt101';
import { CAPO, CAPO_PUNTI, CAPO_LONTANI } from './luoghi_capo.js?v=gt101';
import { LEVANTE_PUNTI } from './luoghi_levante.js?v=gt101';
import { PONENTE_PUNTI } from './luoghi_ponente.js?v=gt101';
import { NORD_PUNTI } from './luoghi_nord.js?v=gt101';
import { sopra } from './sopra.js?v=gt101';
import { PONTI_PUNTI } from './ponti.js?v=gt101';
import { LUCETO, LUCETO_PUNTI } from './luoghi_luceto.js?v=gt101';
import { PACE, PACE_PUNTI } from './luoghi_pace.js?v=gt101';
import { DEPOSITO_PUNTI } from './deposito.js?v=gt101';
import { muriSalto } from './salti.js?v=gt101';

export { murata };   // colore delle muraglie di fortezza (0 = non farle)
const TUTTI = { ...PORTO, ...CENTRO, ...PAESI, ...SUPERIORE, ...CAPO, ...LUCETO, ...PACE };
// monumenti e oggetti senza palazzo (gru, statue): { x, z, fai(S, x, z) }, disegnati dal riquadro che contiene il punto
const PUNTI = [...OGGETTI, ...CENTRO_PUNTI, ...PAESI_PUNTI, ...SUPERIORE_PUNTI, ...CAPO_PUNTI, ...PONTI_PUNTI, ...LEVANTE_PUNTI, ...PONENTE_PUNTI, ...NORD_PUNTI, ...LUCETO_PUNTI, ...PACE_PUNTI, ...DEPOSITO_PUNTI], LONTANI = [...SUPERIORE_LONTANI, ...PORTO_LONTANI, ...PAESI_LONTANI, ...CAPO_LONTANI];
// posti da tenere liberi: niente alberi, arredi, ombrelloni o auto ferme dentro monumenti, vasche, disegni a terra e cabine
// (libero: metri attorno al punto; vuoti: [[x, z, r], …] quando il cerchio attorno al punto non basta; muri: funzione (w) che dice
// quali muretti e recinzioni dei dati (d.wl) il luogo ridisegna per conto suo: finiscono in d.wlx invece che nei muri generici)
const VUOTI = PUNTI.flatMap((o) => [...(o.libero ? [[o.x, o.z, o.libero]] : []), ...(o.vuoti || [])]);
const ARREDI = PUNTI.flatMap((o) => o.arredi || []);   // panchine e paletti in più, coi modelli di sempre: [x, z, direzione, tipo]
const MURI = PUNTI.flatMap((o) => Array.isArray(o.muri) ? o.muri : []);   // muri come elenco [x, z, r]: via i tratti generici nel cerchio
export function sgombra(d) {
  if (d.h) for (const o of PUNTI) if (o.spiana && o.x >= d.ox && o.x < d.ox + 200 && o.z >= d.oz && o.z < d.oz + 200) o.spiana(d);   // terrapieni che il modello del terreno ha smussato
  for (const o of PUNTI) if (typeof o.muri === 'function' && d.wl && Math.abs(o.x - d.ox - 100) < 260 && Math.abs(o.z - d.oz - 100) < 260) d.wl = d.wl.filter((w) => { if (w[0] > 4 || !o.muri(w)) return true; (d.wlx || (d.wlx = [])).push(w); return false; });
  for (const o of PUNTI) if (o.arte && d.ar && Math.abs(o.x - d.ox - 100) < 120 && Math.abs(o.z - d.oz - 100) < 120) d.ar = d.ar.filter((a) => Math.hypot(a[0] - o.x, a[1] - o.z) > o.arte);   // sculture generiche al posto di quelle disegnate
  if (d.wl) for (const [mx, mz, mr] of MURI) if (mx > d.ox - mr && mx < d.ox + 200 + mr && mz > d.oz - mr && mz < d.oz + 200 + mr) d.wl = d.wl.flatMap((w) => {   // muretti e siepi generici al posto di quelli rifatti qui: via i tratti col centro nel cerchio (gt62)
    if (w[0] > 5) return [w]; const p = w[2], out = []; let run = [p[0], p[1]], via = 0; for (let q = 2; q < p.length; q += 2) { if (Math.hypot((p[q] + p[q - 2]) / 2 - mx, (p[q + 1] + p[q - 1]) / 2 - mz) < mr) { via = 1; if (run.length > 2) out.push([w[0], w[1], run, ...w.slice(3)]); run = [p[q], p[q + 1]]; } else run.push(p[q], p[q + 1]); }
    if (!via) return [w]; if (run.length > 2) out.push([w[0], w[1], run, ...w.slice(3)]); return out;
  });
  const V = VUOTI.filter((v) => v[0] > d.ox - v[2] && v[0] < d.ox + 200 + v[2] && v[1] > d.oz - v[2] && v[1] < d.oz + 200 + v[2]);
  if (V.length) for (const k of ['trees', 'props', 'umb', 'cars']) if (d[k]) d[k] = d[k].filter((o) => !V.some((v) => Math.hypot(o[0] - v[0], o[1] - v[1]) < v[2]));
  if (!d.arr) { d.arr = 1; ARREDI.forEach((o) => { if (o[0] >= d.ox && o[0] < d.ox + 200 && o[1] >= d.oz && o[1] < d.oz + 200) (d.props || (d.props = [])).push(o); }); }
}
export const luogo = (b) => (b.fa && b.fa.z ? undefined : TUTTI[b.id]);   // (gt81) una scheda rilevata può dire di vincere sul luogo simbolo
export const senzaDi = (b) => { const l = luogo(b); if (!l) return undefined; if (typeof l.stile === 'function') l.stile(b); else if (l.stile) Object.assign(b, l.stile); return l.senza; };
senzaDi.ids = Object.keys(TUTTI);   // chi disegna il mondo lontano (js/lontano.js) li ritrova da qui
export const corpiDi = (b) => { const l = luogo(b); return l && l.corpi ? l.corpi(b) : null; };
// modello lontano (data/far.json, [pianta, y0, y1, colore, tetto, i, j]): i volumi dei luoghi simbolo al posto della scatola unica.
// Voce: { p: [x, z] dentro la pianta, c, rc, y1, corpi: [[pianta, y0, y1, colore, tetto, tipo di finestre (7 = nessuna)], …] }; quel che manca resta com'è
export function lontani(L) {
  const out = [];
  for (const e of L) {
    const r = e[0]; let l = null;
    for (const q of LONTANI) {
      if (Math.abs(q.p[0] - r[0]) > 90 || Math.abs(q.p[1] - r[1]) > 90) continue;
      let dentro = false; for (let a = 0, n = r.length / 2, b = n - 1; a < n; b = a++) { const xa = r[a * 2], za = r[a * 2 + 1], xb = r[b * 2], zb = r[b * 2 + 1]; if ((za > q.p[1]) !== (zb > q.p[1]) && q.p[0] < (xb - xa) * (q.p[1] - za) / (zb - za) + xa) dentro = !dentro; }
      if (dentro) { l = q; break; }
    }
    if (!l) { out.push(e); continue; }
    if (l.corpi) for (const c of l.corpi) out.push([c[0], c[1], c[2], c[3], c[4], e[5], e[6], c[5]]);
    else out.push([r, e[1], l.y1 ?? e[2], l.c ?? e[3], l.rc ?? e[4], e[5], e[6]]);
  }
  return out;
}

export function* buildLuoghi(t, d, S) {   // un luogo per tappa (gt62)
  let qui = null; for (const b of d.b) { const l = luogo(b); if (l && l.fai) (qui || (qui = [])).push([l, b]); }
  const ogg = PUNTI.filter((o) => o.x >= d.ox && o.x < d.ox + 200 && o.z >= d.oz && o.z < d.oz + 200);   // oggetti senza palazzo
  const su = d.b.filter((b) => b.fa && b.fa.S && !luogo(b));   // (gt85) attici, torrette, pergolati sopra i tetti rilevati
  if (!qui && !ogg.length && !su.length && !d.tz) return;
  const { quad } = S;
  S.t = t; S.d = d; S.coll = t.coll;
  S.lato = (b, q) => {
    const r = b.r, n = r.length / 2, i = ((q % n) + n) % n, j = (i + 1) % n; let A = 0;
    for (let k = 0; k < n; k++) { const m = (k + 1) % n; A += r[k * 2] * r[m * 2 + 1] - r[m * 2] * r[k * 2 + 1]; }
    const a = [r[i * 2], r[i * 2 + 1]], c = [r[j * 2], r[j * 2 + 1]], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1, s = A > 0 ? 1 : -1;
    return { a, b: c, u: [dx / L, dz / L], n: [s * dz / L, -s * dx / L], L };
  };
  // parallelepipedo: o = origine [x, z], u = direzione lungo il lato, n = verso fuori; s lungo u, t lungo n, y in quota assoluta
  S.scatola = (o, u, n, s0, s1, t0, t1, y0, y1, col) => {
    const P = (s, q, y) => [o[0] + u[0] * s + n[0] * q, y, o[1] + u[1] * s + n[1] * q], k = (f) => col.map((v) => v * f);
    quad(P(s0, t1, y0), P(s1, t1, y0), P(s1, t1, y1), P(s0, t1, y1), col); quad(P(s0, t0, y0), P(s1, t0, y0), P(s1, t0, y1), P(s0, t0, y1), k(.92));
    quad(P(s0, t0, y0), P(s0, t1, y0), P(s0, t1, y1), P(s0, t0, y1), k(.95)); quad(P(s1, t0, y0), P(s1, t1, y0), P(s1, t1, y1), P(s1, t0, y1), k(.95));
    quad(P(s0, t0, y1), P(s1, t0, y1), P(s1, t1, y1), P(s0, t1, y1), col); quad(P(s0, t0, y0), P(s1, t0, y0), P(s1, t1, y0), P(s0, t1, y0), k(.7));
  };
  const verde = []; S.pianta = (...v) => verde.push(v);   // cespugli e siepi: [specie, x, z, quota, larghezza, altezza, profondità, giro, chiaro] (piantaVerde in js/alberi.js)
  if (d.tz) { yield; try { S.trama(0); muriSalto(S); } catch (e) { console.warn('muri dei terrazzamenti', e && e.message); } }
  for (const o of ogg) { yield; try { S.trama(0); o.fai(S, o.x, o.z); } catch (e) { console.warn('luogo', o.x, o.z, e && e.message); } }
  for (const [l, b] of qui || []) { yield; try { S.trama(0); l.fai(b, S); } catch (e) { console.warn('luogo', b.id, e && e.message); } }
  for (const b of su) { yield; try { S.trama(0); sopra(b, S); } catch (e) { console.warn('sopra', b.id, e && e.message); } }
  return verde;
}
