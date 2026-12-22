// Aiuto del modo facile (gt59): chi vola non finisce contro la collina, le case, gli alberi o i cavi che ha davanti. Regola generale,
// senza punti scelti a mano: qualche volta al secondo si guarda avanti dieci secondi lungo la strada che il velivolo sta per fare (con
// l'inclinazione chiesta dalla levetta) e si vede quanto bisogna salire per passarci sopra.
//   se basta salire: si alza il muso, tanto più deciso quanto meno margine resta; se si passa già sopra non succede niente
//     (e il motore dà una spinta in più finché serve: l'aereo da turismo sale anche su per un versante ripido)
//   se salendo non ci si fa: si gira dalla parte più libera, la più vicina a quella che si sta chiedendo
// Appena la strada è libera i comandi tornano quelli di sempre. In modo libero non c'è. Solo numeri, come js/volo.js: si prova in node.
const G = 9.81, clamp = (v, a, b) => (v > a ? (v < b ? v : b) : a), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LATO = 16, RAG = 17;   // celle della mappa delle cime; raggio in cui si cerca (mezza cella in diagonale più mezza ala)

// la cosa più alta attorno a (x, z): impalcati, palazzi, alberi, pali, cavi. Quota assoluta, o -99. Si ricorda per cella
export function cima(w, x, z) {
  const M = w.cime || (w.cime = new Map()), i = Math.floor(x / LATO), j = Math.floor(z / LATO), k = i * 65536 + j; let e = M.get(k); const q = w.tileAt && w.tileAt(x, z), pieno = !w.tileAt || !!(q && q.ready);   // un riquadro ancora a metà non ha tutti i suoi palazzi
  if (e && (e.p || !pieno)) return e.y; if (M.size > 5000) M.clear();
  const cx = (i + 0.5) * LATO, cz = (j + 0.5) * LATO, g = w.groundAt(cx, cz); let y = -99;
  if (!pieno) { if (w.altoLontano) y = w.altoLontano(cx, cz, RAG); if (g > 1 && !campo(w, cx, cz)) y = Math.max(y, g + 8); }   // riquadro non ancora costruito: i palazzi lontani, e alberi supposti
  else {
    for (const [a, b] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) { const s = w.surfaceAt(cx + a, cz + b, 9999); if (s > w.groundAt(cx + a, cz + b) + 2.5) y = Math.max(y, s + 1); }
    for (const c of w.nearColliders(cx, cz, RAG)) {
      if (c.veh || (c.b && c.b.dead)) continue; let t = -99;
      if (c.r) t = c.y1 === undefined ? -99 : c.yr ?? c.y1; else if (c.seg) t = c.tun ? -99 : c.y + 1.2;
      else if (c.c) { const y0 = c.y0 ?? w.groundAt(c.c[0], c.c[1]); t = c.y1 !== undefined ? c.y1 : y0 + (c.b ? (c.b.car ? 1.6 : c.b.mode === 'topple' ? Math.max(1.5, c.b.len * 1.1) : 1.6) : 9); }
      if (t > y) y = t;
    }
    const L = w.caviNear && w.caviNear(cx, cz, 40); if (L) for (const c of L) { const dx = c[4] - c[1], dz = c[5] - c[2], t = clamp(((cx - c[1]) * dx + (cz - c[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(cx - c[1] - dx * t, cz - c[2] - dz * t) < RAG) y = Math.max(y, c[3] + (c[6] - c[3]) * t + 0.5); }
  }
  M.set(k, { y, p: pieno }); return y;
}

// sulla pista e davanti alle testate alberi non ce ne sono, anche quando il riquadro non è ancora arrivato
function campo(w, x, z) { for (const p of w.piste || []) { const dx = p.bx - p.ax, dz = p.bz - p.az, l = Math.hypot(dx, dz), s = ((x - p.ax) * dx + (z - p.az) * dz) / l; if (s > -100 && s < l + 100 && Math.abs((x - p.ax) * dz - (z - p.az) * dx) / l < p.w / 2 + 14) return true; } return false; }

// una strada possibile: inclinazione voluta b. Rende { su: angolo di salita che serve, mar: margine (0 giusto giusto, negativo non ci si fa), t: fra quanto }
function strada(car, A, P, v, b, bank, pos, floor, C) {
  let x = car.x, z = car.z, a = Math.atan2(A.V[0], A.V[2]), s = 0, t = 0, su = -1, mar = 9, tm = 9, q = bank; const y = car.y + Math.min(0, A.V[1]) * 0.6;
  for (let d = 0.16; t < 10; d *= 1.09) {
    const dt = Math.min(d, 60 / v); t += dt; q += clamp(b - q, -P.pr * 0.75 * dt, P.pr * 0.75 * dt); a -= G * Math.tan(clamp(q, -1.25, 1.25)) / Math.max(v, P.vs * 1.2) * dt; x += Math.sin(a) * v * dt; z += Math.cos(a) * v * dt; s += v * dt;
    const g = Math.max(0, car.w.groundAt(x, z));
    if (pos && y - s * pos < g + 1.5) break;   // chi scende a manetta chiusa: conta quello che c'è prima di toccare terra, non dopo la pista
    const yp = pos ? y - s * pos : y, c = cima(car.w, x, z), top = Math.max(g + C.mg * clamp((g - floor) / 9, 0, 1), c + (c > g + 2 ? C.mc : -99)), n = top - yp; if (n <= 0) continue;
    // quanto si può essere saliti lì: la curva della richiamata, la spinta che avanza, la velocità in eccesso trasformata in quota
    const e = Math.max(1, s - v * C.rit), H = Math.min(e * C.gm, e * C.ss + C.en, e * e * C.cu), an = Math.atan(n / Math.max(e * 0.35, e - n / e / (4 * C.cu))); if (an > su) su = an; const m = (H - n) / Math.max(12, n); if (m < mar) { mar = m; tm = t; }
  }
  return { su, mar, t: tm };
}
const PROVE = [0, 0.45, -0.45, 1, -1];
// x, y: la levetta; fm inclinazione massima di adesso; spinta: accelerazione che avanza a tutta manetta. Scrive in A.sc { x, su, k, gira } o null
export function scampo(car, A, P, v, bank, x, y, fm, avanza, floor, edge) {
  const jet = P.jet ? 1.6 : 1, giu = y < -0.25, pos = A.lev < 0.12 ? clamp(-A.V[1] / v, 0.05, 0.2) : A.lev < 0.65 && v < P.vs * 1.9 && A.V[1] < -0.6 ? clamp(-A.V[1] / v, 0.03, 0.2) : 0;   // si sta scendendo per atterrare
  const C = { mg: giu ? 9 : 14 * jet, mc: pos ? 1.5 : giu ? 4 : 7, gm: Math.tan(Math.min(0.62, P.gu * 1.7)), ss: Math.max(0.02, (avanza + (pos ? 0 : 3)) / G) * 0.85, cu: (P.nm * 0.6 - 1) * G / (2 * v * v), rit: 0.5 + Math.max(0, Math.abs(bank) - 0.8) / P.pr, en: Math.max(0, v * v - (P.vs * 1.3) ** 2) / (2 * G) * 0.7 };
  const w0 = edge ? edge * 0.95 : x, S0 = strada(car, A, P, v, w0 * fm, bank, pos, floor, C), old = A.sc;
  let best = S0, bx = null;
  if (pos ? S0.mar < -0.1 && S0.t < 4 : S0.mar < (old && old.gira ? 0.7 : 0.2)) {   // salendo non basta: da che parte si gira? (con un po' di memoria: scelta una parte la si tiene; chi sta atterrando si sposta solo all'ultimo)
    let c0 = -1e9; for (const q of PROVE) { const S = strada(car, A, P, v, q * fm, bank, pos, floor, C), c = Math.min(S.mar, 0.8) + S.t * 0.12 - (edge ? 0.5 : 0.12) * Math.abs(q - w0) + (old && old.gira && Math.sign(old.x) === Math.sign(q) ? 0.35 : 0); if (c > c0) { c0 = c; best = S; bx = q; } }
  }
  if (best.su <= 0) return null;
  // quanto margine resta decide quanto si interviene; chi spinge giù il muso apposta viene aiutato più tardi
  const k = best.mar < 0 ? 1 : sst(giu ? 0.9 : 2.2, giu ? 0.25 : 0.7, best.mar); if (k < 0.02 && bx === null) return null;
  return { x: bx, su: Math.min(best.su * 1.12 + 0.02, Math.atan(C.gm)), k, gira: bx !== null, gas: !pos && best.mar < 1.2 };
}
// L'invito della pista: chi ha tolto manetta e si presenta più o meno davanti a una pista viene messo sull'asse e sul sentiero di discesa,
// finché tiene ferma la levetta. Vale per tutte le piste (w.piste: ax, az, bx, bz, w) e per tutti e due i versi. Toccata terra tiene la
// mezzeria. Rende { x: levetta che ci vorrebbe, g: angolo di discesa, s: metri dalla testata (negativi prima), k: 0..1 } o null
export function invito(car, A, P, v, terra) {
  if (P.float) return null; let best = null; const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  for (const p of car.w.piste || []) for (const vs of [1, -1]) {
    const ax = vs > 0 ? p.ax : p.bx, az = vs > 0 ? p.az : p.bz, dx = (p.bx - p.ax) * vs, dz = (p.bz - p.az) * vs, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; if (fx * ux + fz * uz < 0.75) continue;
    const s = (car.x - ax) * ux + (car.z - az) * uz, off = (car.x - ax) * uz - (car.z - az) * ux, lar = p.w / 2; if (terra ? s < -20 || s > l || Math.abs(off) > lar : s < -1500 - P.vs * 45 || s > l * 0.4 || Math.abs(off) > lar + Math.max(0, -s) * 0.4) continue;
    if (best && Math.abs(best.s) < Math.abs(s)) continue; let e = Math.atan2(ux, uz) + (terra ? clamp(-off * 0.03, -0.15, 0.15) - car.yaw : clamp(-off / (v * 4), -0.6, 0.6) - Math.atan2(A.V[0], A.V[2])); e = Math.atan2(Math.sin(e), Math.cos(e));
    if (terra) { best = { x: clamp(-e * 3, -0.6, 0.6), s, k: 1, resta: l - s }; continue; }
    const d = Math.max(20, l * 0.09 - s), y0 = Math.max(0, car.w.groundAt(ax + ux * 40, az + uz * 40)), g = Math.atan2(car.y - y0 - 1, d); if ((g > 0.3 && car.y - y0 > 45) || car.y - y0 > 320 + d * 0.1) continue;   // troppo alto: ci passa sopra
    best = { x: clamp(-e * 3, -0.9, 0.9), g: clamp(g, 0.015, 0.24), s, k: 1 };
  }
  return best;
}
// l'elicottero: quanto in fretta può andare avanti perché, salendo, passi sopra a quello che ha davanti (sapendo quanto frena), e la quota
// che gli serve. Si guarda lontano quanto basta a fermarsi, lungo la curva che sta facendo; a salire si comincia per tempo, non prima
export function scampoEli(car, A, P, vx, vz, vh) {
  const FR = 3; let vmax = 1e3, su = -99, a = Math.atan2(vx, vz), x = car.x, z = car.z, w = clamp(A.W[2], -0.5, 0.5); const y = car.y + Math.min(0, A.V[1]) * 0.8, fine = Math.max(45, vh * 5, vh * vh / (2 * FR) * 1.25 + vh);
  for (let s = 0, d = 10; s < fine; d = 14) {
    s += d; x += Math.sin(a) * d; z += Math.cos(a) * d; a += w * d / Math.max(12, vh); w *= 0.93; const g = Math.max(0, car.w.groundAt(x, z)), c = cima(car.w, x, z), n = Math.max(g + 9, c + 4) - y; if (n <= 0) continue;
    const l = Math.max(0, s - 6), t = n / (P.su * 0.8) + 0.8, tf = Math.sqrt(2 * l / FR); vmax = Math.min(vmax, Math.max(5, tf < t ? tf * FR : l / t + FR * t * 0.35)); if (s < Math.max(45, vh * (t + 3))) su = Math.max(su, n);
  }
  return { vmax, su };
}
