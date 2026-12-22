// Scalinate all'aperto (gt56): gradini veri appoggiati al terreno al posto della rampa liscia. Le linee vengono da
// data/scale.json (tools/scale.py); i gradini finiscono nella mesh dei muri del riquadro, nessuna chiamata di disegno in più.
// Si cammina sul terreno come prima: ogni pedata sta alla quota media del
// terreno che copre, un po' più su dove il versante pende di lato (sennò mezza pedata resterebbe sotto terra).
const PED = [.66, .65, .62], ALZ = [.50, .49, .47], FERRO = [.20, .21, .22];
export function buildScale(L, { quad, post, ground }) {
  for (const [w, mano, p] of L || []) {
    // linea -> punti ogni 10 cm con quota e direzione
    const S = []; let acc = 0;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], l = Math.hypot(dx, dz); if (l < .01) continue;
      for (; acc < l; acc += .1) { const x = p[k] + dx * acc / l, z = p[k + 1] + dz * acc / l; S.push({ x, z, y: ground(x, z), nx: -dz / l, nz: dx / l }); }
      acc -= l;
    }
    const h = w / 2, V = (s, o, y) => [s.x + s.nx * o, y, s.z + s.nz * o]; let prev = null, rail = null;
    for (let i = 0; i + 3 < S.length;) {
      let j = i + 3; while (j + 1 < S.length && j - i < 12 && Math.abs(S[j].y - S[i].y) < .17) j++;
      const a = S[i], b = S[j], dy = b.y - a.y;
      if (Math.abs(dy) < .02 * (j - i)) { i = j; prev = null; rail = null; continue; }   // in piano: pianerottolo, resta la pavimentazione
      const y0 = (a.y + b.y) / 2, m = S[(i + j) >> 1], y = y0 + .03 + Math.min(.12, Math.max(0, Math.max(ground(m.x + m.nx * h, m.z + m.nz * h), ground(m.x - m.nx * h, m.z - m.nz * h)) - y0)), lo = Math.min(a.y, b.y) - .5;
      quad(V(a, -h, y), V(b, -h, y), V(b, h, y), V(a, h, y), PED);
      for (const o of [-h, h]) quad(V(a, o, lo), V(b, o, lo), V(b, o, y), V(a, o, y), ALZ);
      const ya = prev === null ? a.y - .3 : prev; quad(V(a, -h, ya), V(a, h, ya), V(a, h, y), V(a, -h, y), ALZ);
      if (j + 3 >= S.length || Math.abs(S[Math.min(S.length - 1, j + 3)].y - b.y) < .06) quad(V(b, -h, b.y - .3), V(b, h, b.y - .3), V(b, h, y), V(b, -h, y), ALZ);   // ultimo gradino: chiuso anche dietro
      if (mano) {   // corrimano su un lato: montante ogni due metri circa e tubo inclinato
        if (!rail || i - rail.i >= 18) { const o = h - .08, q = { i, v: V(a, o, y + .92) }; post(q.v[0], q.v[2], .02, y - .1, q.v[1], FERRO); if (rail) { const [A, B] = [rail.v, q.v]; quad(A, B, [B[0], B[1] + .05, B[2]], [A[0], A[1] + .05, A[2]], FERRO); quad([A[0] - .025, A[1] + .05, A[2]], [B[0] - .025, B[1] + .05, B[2]], [B[0] + .025, B[1] + .05, B[2]], [A[0] + .025, A[1] + .05, A[2]], FERRO); } rail = q; }
      }
      prev = y; i = j;
    }
  }
}
