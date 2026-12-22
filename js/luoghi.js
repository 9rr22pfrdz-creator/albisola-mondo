// Luoghi simbolo ridisegnati guardando foto di riferimento (nessuna foto né ritaglio è pubblicato): torre della darsena, Crescent,
// Torretta, Duomo, portici, Priamar, chiese e ville. Ogni zona ha il suo elenco, con chiave l'id del palazzo nei riquadri (d.b[].id):
//   'id': { senza: 'tutto' | 'tetto' | undefined, fai(b, S) }
// senza = che cosa NON disegnare del palazzo generico (gli ingombri restano sempre quelli della pianta).
// fai disegna i pezzi in più nella mesh dei muri del riquadro (colori lineari nei vertici): nessuna chiamata di disegno e
// nessuno shader in più. S = { quad(a, b, c, d, col), tri(a, b, c, col), prism, post, ground(x, z), lin(0xrrggbb), coll, t, d,
// lato(b, q) -> { a, b, u, n, L } (estremi, direzione lungo il lato, normale verso fuori, lunghezza), scatola(o, u, n, s0, s1, t0, t1, y0, y1, col) }
import { PORTO } from './luoghi_porto.js?v=gt55';
import { CENTRO, CENTRO_PUNTI } from './luoghi_centro.js?v=gt55';
import { PAESI } from './luoghi_paesi.js?v=gt55';

const TUTTI = { ...PORTO, ...CENTRO, ...PAESI };
// monumenti e oggetti senza palazzo: { x, z, fai(S, x, z) }, disegnati dal riquadro che contiene il punto
const PUNTI = [...CENTRO_PUNTI];
export const senzaDi = (id) => { const l = TUTTI[id]; return l ? l.senza : undefined; };

export function buildLuoghi(t, d, S) {
  let qui = null; for (const b of d.b) { const l = TUTTI[b.id]; if (l && l.fai) (qui || (qui = [])).push([l, b]); }
  const T = d.ox === undefined ? null : PUNTI.filter((p) => p.x >= d.ox && p.x < d.ox + 200 && p.z >= d.oz && p.z < d.oz + 200);
  if (!qui && !(T && T.length)) return;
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
  for (const p of T || []) try { p.fai(S, p.x, p.z); } catch (e) { console.warn('luogo', p.x, p.z, e && e.message); }
  for (const [l, b] of qui || []) try { l.fai(b, S); } catch (e) { console.warn('luogo', b.id, e && e.message); }
}
