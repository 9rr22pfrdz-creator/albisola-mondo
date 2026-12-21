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
  return KEEP;
}
