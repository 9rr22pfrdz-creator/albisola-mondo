// Il conto del modello di mezzo di un'auto (gt92), in un processo a parte: mai uno scatto nel gioco. Vedi js/medie.js
import { MeshoptSimplifier as S } from '../vendor/meshopt_simplifier.module.js';
self.onmessage = async ({ data: q }) => {
  try { await S.ready; const [r] = S.simplifyWithAttributes(q.I, q.P, 3, q.F, 7, [0.3, 0.3, 0.3, 0.6, 0.6, 0.6, 1], null, q.n * 3, q.err, ['Prune']), J = Uint16Array.from(r); self.postMessage({ k: q.k, J }, [J.buffer]); }
  catch (e) { self.postMessage({ k: q.k, no: String(e && e.message) }); }
};
