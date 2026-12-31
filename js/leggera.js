// Memoria (gt90). three.js tiene per sempre una copia di tutto quello che manda alla scheda grafica: su un telefono la memoria è una sola, quindi forme e
// immagini si pagano due volte. Qui la copia si butta appena la scheda ha la sua. Serve solo se il contesto grafico si perde (può succedere quando si
// cambia app): chi l'ha buttata sa come rifarla (rifate: immagini; rifai() di js/world.js: riquadri)
import * as THREE from 'three';
const RIFARE = new Map();

// una forma che non cambia più: restano i punti e gli indici, che servono agli urti in volo e ai muretti che si rompono
export function alleggerisci(g) {
  if (g.userData.leggera) return; g.userData.leggera = true;
  for (const k in g.attributes) {
    const a = g.attributes[k], b = a.isInterleavedBufferAttribute ? a.data : a; if (k === 'position' || a.isInstancedBufferAttribute || b.usage !== 35044 || !b.array.length) continue;   // 35044: StaticDrawUsage
    b.onUpload(function () { this.array = new this.array.constructor(0); });
  }
}
// un'immagine che nessuno rilegge: fatta(t) la rifà da capo e la rimette in t.image
export function soloScheda(t, fatta) { RIFARE.set(t, fatta); t.onUpdate = () => { if (t.isDataArrayTexture) t.image.data = null; else t.source.data = null; }; t.addEventListener('dispose', () => RIFARE.delete(t)); return t; }
// lo stesso per un'immagine presa da un file: opz sono i campi della texture (colorSpace, anisotropy, format…). Le maschere a uno o due canali non ne pagano quattro
export async function immagine(src, opz) {
  const t = Object.assign(await new THREE.TextureLoader().loadAsync(src), opz); return soloScheda(t, () => { const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = src; });
}
export function rifate() { for (const [t, f] of RIFARE) f(t); }
