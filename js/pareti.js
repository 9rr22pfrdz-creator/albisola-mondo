// Pareti (gt63): una scarpata troppo ripida per salirci è un muro, anche quando la strada ci si raccorda con una curva. Prima
// l'auto seguiva il terreno a qualunque pendenza e una parete di fianco la sparava in aria di decine di metri. Vale per tutto
// quello che si guida o si spinge (js/car.js, js/bodies.js), su terreno, moli, solai e fianchi delle rampe.
export const RIPIDO = 0.9;          // tangente della pendenza oltre la quale è un muro (42 gradi)
const ALTO = 0.3, SCALINO = 0.75, SU = 0.7;   // il terreno conta da 30 cm sopra le ruote; un gradino netto di altro (piede di una rampa, bordo di un solaio) lo si monta fino a 75 cm. SU come in js/car.js
const Q = Math.SQRT1_2, VERSI = [[[1, 0], [Q, Q], [Q, -Q], [0, 1], [0, -1]], [[0, 1], [0, -1]], [[-1, 0], [-Q, Q], [-Q, -Q], [0, 1], [0, -1]]];   // [avanti, lato]: muso, metà, coda
export const scivolo = (g) => { const k = Math.max(0, Math.min(1, (g - 0.62) / 0.28)); return k * k * (3 - 2 * k); };   // 0 fino a 32 gradi, 1 da 42: quanto le gomme non tengono più
export const minmod = (a, b) => (a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b);   // la pendenza vera sotto le ruote: su un ciglio o ai piedi di un muro conta il lato che non salta

// un cerchio d'urto (centro cx, cz, raggio R, a 'o' metri dal centro del veicolo lungo l'asse fx, fz) contro il suolo che si alza.
// y: quota del veicolo; aria: è in volo. Riempie P (nx, nz: dalla parete verso il veicolo; pen; g: tangente della parete), vero se tocca
export function parete(w, cx, cz, R, o, fx, fz, y, aria, spec, P) {
  const V = VERSI[o > 0.05 ? 0 : o < -0.05 ? 2 : 1]; let b = NaN, best = 0, fronte = false;
  for (let i = 0; i < V.length; i++) {
    const a = V[i][0], l = V[i][1], dx = fx * a + fz * l, dz = fz * a - fx * l, x = cx + dx * R, z = cz + dz * R;
    if (!spec && w.groundAt(x, z) < y + ALTO * 0.6) continue;   // quasi sempre finisce qui
    if (b !== b) { b = aria ? y : Math.max(w.surfaceAt(cx, cz, y, SU), y - 0.35 * Math.abs(o)); if (w.groundAt(cx, cz) > b + 2) return false; }   // sotto il monte (gallerie, piani interrati) i muri ci sono già
    const h = w.surfaceAt(x, z, Math.max(b, y), SU), su = h - b; if (su < ALTO) continue;
    let px = x, pz = z, gx = pend(w, px, pz, 1, 0, y), gz = pend(w, px, pz, 0, 1, y), g = Math.hypot(gx, gz);
    if (g < RIPIDO) {   // là in cima è già piano: fra il centro e quel punto c'è un salto netto?
      if (su < RIPIDO * R || aria) continue; let s0 = 0, s1 = 1; for (let k = 0; k < 4; k++) { const m = (s0 + s1) / 2; if (w.surfaceAt(cx + dx * R * m, cz + dz * R * m, Math.max(b, y), SU) - b > su / 2) s1 = m; else s0 = m; }
      px = cx + dx * R * s1; pz = cz + dz * R * s1; gx = pend(w, px, pz, 1, 0, y); gz = pend(w, px, pz, 0, 1, y); g = Math.hypot(gx, gz); if (g < RIPIDO) continue;
    }
    if (su < SCALINO && spec && Math.hypot(w.groundAt(px + 0.3, pz) - w.groundAt(px - 0.3, pz), w.groundAt(px, pz + 0.3) - w.groundAt(px, pz - 0.3)) < RIPIDO * 0.6) continue;
    const oltre = aria || (su > 0.9 && i) ? 99 : w.surfaceAt(cx + dx * (R + 1), cz + dz * (R + 1), Math.max(b, y), SU) - b; if (su < 0.9 && oltre < 0.9) continue;   // un mucchietto ripido ma basso (il ciglio di un tornante): ci si sale
    if (gx * dx + gz * dz <= 0) continue;   // la schiena di un dosso: di là scende
    const pen = Math.min((su - ALTO) / g, R) + (1 - Math.hypot(px - cx, pz - cz) / R) * R; if (pen > best) { best = pen; P.nx = -gx / g; P.nz = -gz / g; P.pen = pen; P.g = g; P.su = su; if (i === 0 && oltre > su) fronte = true; else if (!fronte) { const q = (i ? -l : P.nx * fz - P.nz * fx) < 0 ? -1 : 1; P.nx = fz * q; P.nz = -fx * q; } }   // davanti è libero: è il fianco che sfiora una scarpata (nel terreno a quadretti è un dente di sega), si viene solo scostati e si striscia
  }
  return best > 0;
}
function pend(w, x, z, a, b, y) { return (w.surfaceAt(x + a * 0.3, z + b * 0.3, y + 1, SU) - w.surfaceAt(x - a * 0.3, z - b * 0.3, y + 1, SU)) / 0.6; }
// nel riquadro ci sono moli, solai o rampe? Allora non basta guardare il terreno
export function speciale(w, x, z) { const i = Math.floor((x - w.x0) / w.TILE), j = Math.floor((z - w.z0) / w.TILE), k = i + '_' + j, t = w.tiles && w.tiles.get(k); return !!((w.ramps && w.ramps.has(k)) || (w.pierK && w.pierK.has(k)) || (t && t.piani && t.piani.length)); }
