// Raggi lungo gli assi contro una scocca (gt67): scritte, fari e fregi si posano sulla carrozzeria con centinaia di raggi per modello, e il
// raggio di three.js guarda ogni volta tutti i triangoli. Qui i triangoli si dividono una volta in caselle viste da davanti, di lato e da
// sopra, e un raggio guarda solo la sua. Il punto è lo stesso, numero per numero: stessa formula, stesso ordine.
import * as THREE from 'three';
const ASSI = { x: [2, 1], y: [0, 2], z: [0, 1] };   // direzione del raggio → le due coordinate viste di faccia

// geo: geometria con indice, già nel sistema in cui si chiede. Restituisce (o, d) → punto più vicino lungo d (un solo asse) da o, o null
export function proiettore(geo, C = 0.08) {
  const p = geo.attributes.position.array, I = geo.index.array, nT = I.length / 3, viste = {}, R = new THREE.Ray(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
  const vista = (asse) => {
    const [U, V] = ASSI[asse]; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < p.length; i += 3) { const u = p[i + U], v = p[i + V]; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    const nu = Math.floor((u1 - u0) / C) + 1, nv = Math.floor((v1 - v0) / C) + 1, B = Array.from({ length: nu * nv }, () => []);
    for (let t = 0; t < nT; t++) {
      const i = I[t * 3] * 3, j = I[t * 3 + 1] * 3, k = I[t * 3 + 2] * 3, ua = Math.min(p[i + U], p[j + U], p[k + U]), ub = Math.max(p[i + U], p[j + U], p[k + U]), va = Math.min(p[i + V], p[j + V], p[k + V]), vb = Math.max(p[i + V], p[j + V], p[k + V]);
      for (let y = Math.floor((va - v0 - 1e-6) / C); y <= Math.floor((vb - v0 + 1e-6) / C); y++) for (let x = Math.floor((ua - u0 - 1e-6) / C); x <= Math.floor((ub - u0 + 1e-6) / C); x++) if (x >= 0 && y >= 0 && x < nu && y < nv) B[y * nu + x].push(t);
    }
    return { U, V, u0, v0, nu, nv, B };
  };
  return (o, d) => {
    const asse = d[0] ? 'x' : d[1] ? 'y' : 'z', S = viste[asse] || (viste[asse] = vista(asse)), x = Math.floor((o[S.U] - S.u0) / C), y = Math.floor((o[S.V] - S.v0) / C); if (!(x >= 0 && y >= 0 && x < S.nu && y < S.nv)) return null;
    R.origin.fromArray(o); R.direction.fromArray(d); let m = Infinity, out = null;
    for (const t of S.B[y * S.nu + x]) {
      a.fromArray(p, I[t * 3] * 3); b.fromArray(p, I[t * 3 + 1] * 3); c.fromArray(p, I[t * 3 + 2] * 3); if (!R.intersectTriangle(a, b, c, false, q)) continue;
      const l = R.origin.distanceTo(q); if (l < m) { m = l; out = out ? out.copy(q) : q.clone(); }
    }
    return out;
  };
}
