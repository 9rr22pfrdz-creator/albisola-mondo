// Carrozzerie che non si vedono (gt94). Sull'iPad è capitato che di un'auto ammaccata restassero solo i vetri, chi guida e l'ombra: la scheda grafica aveva
// scartato il disegno della vernice senza dirlo a nessuno, e qui non si è mai riusciti a farlo succedere. Quindi si guarda il risultato: ogni tanto, per un'auto
// vicina col modello suo, si chiede alla scheda se almeno un punto dei vetri e almeno uno della carrozzeria sono finiti sullo schermo (una domanda sola in volo,
// la risposta si legge qualche fotogramma dopo: non si aspetta mai). Vetri sì e carrozzeria no, due volte di fila: si rifà la sua copia nella scheda grafica e
// si scrive che cos'era successo (Sviluppatore, Dati e prove).
import * as THREE from 'three';
import { FACCE } from './models.js?v=gt93';

const ROVESCI = new Set([...FACCE.values()].flat());
const OGNI = 12, VICINA = 45, KEY = 'albgt.scocche';
export class Scocche {
  constructor(renderer) { this.R = renderer; this.gl = renderer.getContext(); this.n = 0; this.i = 0; this.giro = null; this.libere = []; this.guasti = []; this.viste = 0; try { this.guasti = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { /* memoria del sito chiusa */ } renderer.domElement.addEventListener('webglcontextrestored', () => { this.giro = null; this.libere.length = 0; }); }
  // auto: [{ group, mat }] col modello loro; una volta per fotogramma, prima di disegnare
  passo(auto, camera) {
    if (this.giro) { this.leggi(); return; } if (++this.n % OGNI || !auto.length || !this.gl.createQuery) return;
    for (let k = 0; k < auto.length; k++) { const M = auto[this.i = (this.i + 1) % auto.length], p = M.group.position; if (!M.group.parent || !M.group.visible || !M.mat || Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z) > VICINA) continue; this.chiedi(M); return; }
  }
  // un pezzo può avere vernice e vetro insieme (due materiali): si domanda per tutti e due. Bastano i pezzi più grossi
  pezzi(M) {
    const L = [], giu = (o) => { if (!o.visible) return; if (o.isMesh) { const m = [].concat(o.material), s = m.includes(M.mat), v = m.some((q) => FACCE.has(q) || q.facce || ROVESCI.has(q)); if (s || v) L.push([o, s, v, Math.min(o.geometry.drawRange.count, (o.geometry.index || o.geometry.attributes.position).count)]); } for (const c of o.children) giu(c); }; giu(M.group);
    return L.sort((a, b) => b[3] - a[3]);
  }
  chiedi(M) {
    const L = this.pezzi(M), S = L.filter((q) => q[1]).slice(0, 6), V = L.filter((q) => q[2]).slice(0, 6); if (!V.length || !S.length) return;
    const G = this.giro = { M, D: [], O: [], t: 0 }; for (const o of new Set([...S, ...V].map((q) => q[0]))) this.guarda(G, o);
  }
  // la domanda si apre e si chiude attorno a un disegno dell'oggetto, una volta per la vernice e una per il vetro
  guarda(G, o) {
    const gl = this.gl, fatte = [false, false], a = o.onBeforeRender, b = o.onAfterRender; let aperta = false; G.O.push([o, a, b]);
    o.onBeforeRender = (...x) => { a.apply(o, x); const s = x[4] === G.M.mat ? 1 : 0; if (fatte[s] || (!s && !x[4].transparent) || x[4].userData.lente || gl.getQuery(gl.ANY_SAMPLES_PASSED, gl.CURRENT_QUERY)) return; fatte[s] = aperta = true; const q = this.libere.pop() || gl.createQuery(); G.D.push({ o, scocca: !!s, q, si: null }); gl.beginQuery(gl.ANY_SAMPLES_PASSED, q); };
    o.onAfterRender = (...x) => { if (aperta) { aperta = false; gl.endQuery(gl.ANY_SAMPLES_PASSED); } b.apply(o, x); };
  }
  leggi() {
    const G = this.giro, gl = this.gl; if (!G.t++) for (const [o, a, b] of G.O) { o.onBeforeRender = a; o.onAfterRender = b; }
    let manca = false; for (const d of G.D) if (d.si === null) { if (gl.getQueryParameter(d.q, gl.QUERY_RESULT_AVAILABLE)) { d.si = !!gl.getQueryParameter(d.q, gl.QUERY_RESULT); this.libere.push(d.q); } else manca = true; }
    if (manca && G.t < 90) return; this.giro = null; if (manca) return; this.viste++;
    // vale solo se la carrozzeria è stata disegnata davvero (dietro la camera, o tolta da js/vista.js, non c'è domanda)
    const S = G.D.filter((d) => d.scocca), V = G.D.some((d) => !d.scocca && d.si), M = G.M; if (!S.length) return; if (!V || S.some((d) => d.si)) { M.senza = 0; return; }
    if ((M.senza = (M.senza || 0) + 1) < 2) return; M.senza = 0; if ((M.rifatte = (M.rifatte || 0) + 1) > 3) return; this.scrivi(M, S); this.rifai(M);
  }
  scrivi(M, S) {
    const R = this.R, gl = this.gl, g = S[0].o.geometry, p = R.properties.get(M.mat).currentProgram, buoni = {}; for (const k in g.attributes) buoni[k] = g.attributes[k].array.length / g.attributes[k].itemSize;
    this.guasti.push({ v: M.veh, corpo: S[0].o.name === 'corpo', hp: M.dmg ? Math.round(M.dmg.hp) : null, bozza: M.bozza, tratto: [g.drawRange.start, g.drawRange.count], indici: g.index ? g.index.count : 0, vettori: buoni, programma: !!(p && gl.getProgramParameter(p.program, gl.LINK_STATUS)), errore: gl.getError(), quando: Math.round(performance.now() / 1000) });
    if (this.guasti.length > 12) this.guasti.shift(); try { localStorage.setItem(KEY, JSON.stringify(this.guasti)); } catch (e) { /* idem */ }
  }
  // tutto nuovo nella scheda grafica: il corpo unito si scioglie (si rifà da sé, js/corpo.js), ogni pezzo riceve vettori suoi e la vernice il suo programma
  rifai(M) {
    if (M.group.corpo) M.group.corpo.via();
    M.group.traverse((o) => { if (!o.isMesh || ![].concat(o.material).includes(M.mat)) return; const g = o.geometry; for (const k in g.attributes) { const a = g.attributes[k]; if (a.isBufferAttribute && a.array.length) g.setAttribute(k, new THREE.BufferAttribute(a.array.slice(), a.itemSize, a.normalized)); } if (g.index && g.index.array.length) g.setIndex(new THREE.BufferAttribute(g.index.array.slice(), 1)); });
    M.mat.needsUpdate = true;
  }
}
