// Auto in sosta a mezza distanza (gt92). Il modello vicino ha 4.500 triangoli e si usa fino a una quarantina di metri, il semplice ne ha 500: scambiarli lì
// si vedeva. In mezzo ora c'è lo stesso modello vicino con meno triangoli (circa 1.700, scarto sotto i 3 cm): stessi punti, stessi colori, solo
// un elenco di triangoli più corto, calcolato una volta per auto dal semplificatore di meshoptimizer (js/medie_lavoro.js). I vetri sono opachi, l'abitacolo non c'è
import * as THREE from 'three';
const PRONTE = new Map(), CHIESTE = new Map(); let W = null, rotto = false;
export const mediaDi = (i) => PRONTE.get(i) || null;
// geo: il modello vicino, appena fatto; poi(i) quando c'è il suo di mezzo
export function chiediMedia(i, geo, poi) {
  if (rotto || PRONTE.has(i) || CHIESTE.has(i) || !geo.index) return;
  if (!W) { try { W = new Worker(new URL('./medie_lavoro.js?v=gt100', import.meta.url), { type: 'module' }); } catch { rotto = true; return; } W.onmessage = arriva; W.onerror = () => { rotto = true; CHIESTE.clear(); }; }   // senza, resta il modello semplice
  const A = geo.attributes, n = A.position.count, ix = geo.index.array, pm = A.pm, F = new Float32Array(n * 7), P = A.position.array.slice(), N = A.normal.array, C = A.color.array, pa = pm.array; let m = 0; const I = new Uint32Array(ix.length), vetri = [];
  for (let t = 0; t < ix.length; t += 3) { const c = pa[ix[t]]; if (c > 7.5) continue; if (c > 5.5 && c < 7) { vetri.push(ix[t], ix[t + 1], ix[t + 2]); continue; } I[m++] = ix[t]; I[m++] = ix[t + 1]; I[m++] = ix[t + 2]; }   // senza abitacolo; i vetri, poche lastre, restano interi: semplificati sparivano
  for (let v = 0, a = 0, b = 0; v < n; v++, a += 7, b += 3) { F[a] = N[b]; F[a + 1] = N[b + 1]; F[a + 2] = N[b + 2]; F[a + 3] = C[b]; F[a + 4] = C[b + 1]; F[a + 5] = C[b + 2]; F[a + 6] = pa[v]; }
  const J = I.slice(0, m); CHIESTE.set(i, { geo, poi, vetri }); W.postMessage({ k: i, I: J, P, F, n: 1500, err: 0.03 }, [J.buffer, P.buffer, F.buffer]);
}
function arriva({ data: q }) {
  const c = CHIESTE.get(q.k); CHIESTE.delete(q.k); if (!c) return; if (q.no) { console.warn('auto a mezza distanza:', q.no); return; }
  const J = new Uint16Array(q.J.length + c.vetri.length); J.set(q.J); J.set(c.vetri, q.J.length); const g = new THREE.BufferGeometry(); for (const k in c.geo.attributes) g.setAttribute(k, c.geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(J, 1)); g.boundingSphere = c.geo.boundingSphere; PRONTE.set(q.k, g); c.poi(q.k);
}
export const dimentica = () => { PRONTE.clear(); CHIESTE.clear(); };   // forme cambiate
