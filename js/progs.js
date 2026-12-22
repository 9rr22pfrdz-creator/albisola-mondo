// Shader che restano pronti (gt52).
// three.js butta via il programma di uno shader quando si libera l'ultimo materiale che lo usa: la volta dopo che serve
// lo ricompila, e su Mac una compilazione blocca il gioco anche per un secondo (riquadri del terreno dopo un
// teletrasporto, insegne, auto del traffico tornate anonime, interni dei negozi). Regola generale: quando si libera un
// materiale che è l'ultimo a tenere in vita un programma, il materiale non si libera ma resta da parte, fuori scena,
// e tiene vivo il programma. Ne resta al più uno per programma, quindi la memoria non cresce.
import * as THREE from 'three';

export function keepPrograms(renderer) {
  const KEEP = new Map(), dispose = THREE.Material.prototype.dispose;
  THREE.Material.prototype.dispose = function () {
    const P = renderer.properties.get(this).programs;
    if (P) for (const p of P.values()) if (p.usedTimes === 1 && !KEEP.has(p)) {
      for (const q of P.values()) if (!KEEP.has(q)) KEEP.set(q, this);
      return;   // tenuto da parte: le sue tessiture le libera chi le ha create, qui resta solo il programma
    }
    dispose.call(this);
  };
  // (gt58) compileAsync di three.js guarda ogni 10 ms se i programmi sono pronti, ma se intanto un materiale è stato buttato (un'auto del
  // traffico che sparisce, un riquadro che si scarica) il suo programma non c'è più: errore, e la promessa non finiva mai. Qui lo si salta
  renderer.compileAsync = function (scene, camera, target = null) {
    const M = renderer.compile(scene, camera, target);
    return new Promise((ok) => {
      const guarda = () => { for (const m of M) { const P = renderer.properties.get(m).currentProgram; if (!P || !P.program || P.isReady()) M.delete(m); } if (M.size) setTimeout(guarda, 10); else ok(scene); };
      setTimeout(guarda, 10);
    });
  };
  return KEEP;
}
