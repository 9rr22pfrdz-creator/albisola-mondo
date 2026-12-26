// Salvataggi di un mondo di prima (gt56). Quando la mappa si rigenera, case, gare, salti e ceramiche possono cambiare posto o
// sparire: qui una partita salvata sul mondo vecchio si porta una volta sola su quello nuovo, senza perdere nulla.
// Il segno è G.mondo, la versione del mondo su cui la partita è stata salvata (data/meta.json «mondo», da tools/build_world.py):
// manca nelle partite fino a gt55. Se è quella di adesso non si tocca niente e non si scarica niente.
// data/vecchi.json (scaricato solo se serve) dice com'erano i posti che i salvataggi ricordano:
//   case { id: [x, z, prezzo, taglia, città, 1 se rifugio] }, gare { id: nome }: tutto ciò che è stato pubblicato, anche se ora
//   non c'è più (lo tengono aggiornato tools/case.mjs e tools/attivita.mjs);
//   salti [[x, z]], cer [[x, z]]: solo i posti di gt55, nell'ordine di allora (da gt56 il numero d'ordine non cambia più).
// Si lavora su una copia: finché la conversione non è riuscita la partita resta quella di prima, senza segno, e si riprova al
// prossimo avvio. La scrittura originale resta anche dopo, da parte (chiave BACK).
const KEY = 'albgt.save', BACK = 'albgt.save.prima';
const NEAR = 60;   // m: una casa sparita passa a quella più vicina entro questa distanza
const euro = (v) => Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' }) + ' €';
const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

async function scarica(url) {   // tre tentativi: senza questi dati non si converte
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch (e) { /* si riprova */ }
    await new Promise((r) => setTimeout(r, 400 * (k + 1)));
  }
  return null;
}
// coppie vecchio → nuovo per vicinanza, ognuno una volta sola: prima le più vicine
function coppie(A, B) {
  const L = [], m = new Map(), used = new Set();
  A.forEach((a, i) => B.forEach((b, j) => L.push([Math.hypot(a[0] - b[0], a[1] - b[1]), i, j])));
  L.sort((p, q) => p[0] - q[0]);
  for (const [, i, j] of L) if (!m.has(i) && !used.has(j)) { m.set(i, j); used.add(j); }
  return m;
}
// i numeri d'ordine già fatti (salti, ceramiche) sui posti nuovi: quanti erano, tanti restano
function sposta(done, A, B) {
  const m = coppie(A, B), out = new Set();
  const D = [...new Set(done.map(Number))].filter((i) => Number.isInteger(i) && i >= 0);
  for (const i of D) if (m.has(i)) out.add(m.get(i));
  for (let j = 0; out.size < Math.min(D.length, B.length) && j < B.length; j++) out.add(j);
  return [...out];
}

function converti(G0, V, { homes, act }) {
  const G = JSON.parse(JSON.stringify(G0)), say = [];
  // ---- case: stesso id; sennò la più vicina entro NEAR metri (meglio della stessa taglia); sennò il prezzo torna indietro e il
  // veicolo sul posto auto va nel garage, anche oltre i posti: uno lasciato in strada non verrebbe salvato
  const H = obj(G.homes), N = {}, C = obj(V.case), now = new Map(homes.map((d) => [d.id, d])), left = [];
  let back = 0, gone = 0, moved = 0, cars = 0;
  if (!Array.isArray(G.garage)) G.garage = [];
  const inGarage = (c) => {
    if (!c || c.k === 'maestrale') return;   // la Maestrale si fa sempre portare
    const e = c.reg && G.garage.find((q) => q.id === c.reg);
    if (e) { e.c = c.c; e.vd = c.vd || null; return; }   // era già registrato
    G.garN = Math.max(G.garN || 0, ...G.garage.map((q) => q.id)) + 1; G.garage.push({ id: G.garN, k: c.k, c: c.c, vd: c.vd || null }); cars++;
  };
  for (const id of Object.keys(H)) {
    const h = obj(H[id]);
    // il veicolo sul posto auto è quello che si stava usando (scritto anche in G.veh): non deve raddoppiare
    if (h.car && h.spot && G.car && G.veh && h.car.k === G.veh[0] && Math.hypot(G.car[0] - h.spot[0], G.car[1] - h.spot[1]) < 3.2) h.car = null;
    delete h.spot; if (h.car) delete h.car.a;   // il posto auto si ritrova sulla strada di adesso (homeSpot, js/main.js)
    if (now.has(id)) N[id] = h; else left.push([id, h, C[id]]);
  }
  const take = (id, h, d) => { if (N[d.id] && N[d.id].car) inGarage(h.car); else N[d.id] = { ...N[d.id], ...h }; const o = C[id]; if (o && d.p < o[2]) back += o[2] - d.p; };   // una casa che vale meno: la differenza
  for (const id of Object.keys(N)) { const o = C[id], d = now.get(id); if (o && d.p < o[2]) back += o[2] - d.p; }
  const pairs = [];
  for (const L of left) { const o = L[2]; if (o && !o[5]) for (const d of homes) { const q = Math.hypot(d.x - o[0], d.z - o[1]); if (!d.free && !N[d.id] && q <= NEAR) pairs.push([q + (d.sz === o[3] ? 0 : 1000), L, d]); } }
  pairs.sort((a, b) => a[0] - b[0]);
  const done = new Set();
  for (const [, L, d] of pairs) if (!done.has(L) && !N[d.id]) { done.add(L); take(L[0], L[1], d); moved++; }
  for (const L of left) {
    if (done.has(L)) continue; const [id, h, o] = L;
    if (!o) { N[id] = h; continue; }   // mai vista: resta scritta com'è
    const r = o[5] && homes.find((d) => d.free && d.town === o[4]);   // il rifugio di una città è sempre il rifugio di quella città
    if (r) { take(id, h, r); continue; }
    inGarage(h.car); if (!o[5]) { back += o[2]; gone++; }
  }
  G.homes = N; G.money = (+G.money || 0) + back;
  if (moved) say.push(moved === 1 ? 'una tua casa si è spostata lì vicino' : moved + ' tue case si sono spostate lì vicino');
  if (gone) say.push((gone === 1 ? 'una tua casa non c\'è più' : gone + ' tue case non ci sono più') + ': ti è stato reso quello che avevi pagato');
  if (back) say.push('in tutto hai riavuto ' + euro(back));
  if (cars) say.push(cars === 1 ? 'il veicolo che era lì davanti è nel tuo garage' : cars + ' veicoli che erano lì davanti sono nel tuo garage');
  // ---- gare: per nome (partenza – arrivo); quelle che non ci sono più si azzerano (le vittorie in tutto e i soldi restano)
  const A = G.act;
  if (A && typeof A === 'object') {
    const byN = new Map(act.races.map((r) => [r.n, r.id])), ids = new Set(act.races.map((r) => r.id)), GN = obj(V.gare);
    const to = (id) => (GN[id] ? byN.get(GN[id]) : ids.has(id) ? id : undefined);
    const best = {}, wins = {}; let zero = 0;
    for (const [id, t] of Object.entries(obj(A.best))) { const n = to(id); if (n) best[n] = best[n] ? Math.min(best[n], t) : t; }
    for (const [id, k] of Object.entries(obj(A.wins))) { const n = to(id); if (n) wins[n] = (wins[n] || 0) + k; else zero++; }
    A.best = best; A.wins = wins;
    if (zero) say.push(zero === 1 ? 'una gara che avevi vinto non si corre più' : zero + ' gare che avevi vinto non si corrono più');
    // ---- salti e ceramiche: sui posti nuovi più vicini, tanti quanti erano
    if (G0.mondo === undefined) {
      if (Array.isArray(A.jumps) && A.jumps.length) A.jumps = sposta(A.jumps, V.salti, act.jumps.map((j) => [j.x, j.z]));
      if (typeof A.cer === 'string' && A.cer) A.cer = sposta(A.cer.split(','), V.cer, act.pieces).join(',');
    }
  }
  return { G, say };
}

// G: la partita caricata; had: c'era un salvataggio. Restituisce { G, note, old }: note è l'avviso per chi gioca, old è vero se la
// partita viene da un mondo di prima (allora, col mondo costruito, va chiamata fuori())
export async function riporta(G, had, { meta, homes, act, q = '' }) {
  const W = meta.mondo || 1;
  if (!had) { G.mondo = W; return { G, note: '', old: false }; }
  if (G.mondo === W) return { G, note: '', old: false };
  const V = homes && homes.length && act && act.races ? await scarica('data/vecchi.json' + q) : null;
  try {
    if (!V) throw new Error('dati non arrivati');
    const R = converti(G, V, { homes, act }); R.G.mondo = W;
    try { const s = localStorage.getItem(KEY); if (s) localStorage.setItem(BACK, s); } catch (e) { /* senza spazio si va avanti: l'originale si riscrive solo adesso che la conversione è riuscita */ }
    return { G: R.G, note: 'La città è cambiata, la tua partita no.' + (R.say.length ? ' Solo questo: ' + R.say.join('; ') + '.' : ''), old: true };
  } catch (e) {
    console.warn('salvataggio di prima non convertito:', e.message);
    return { G, note: 'La città è cambiata e non sono riuscito ad aggiornare case, gare e raccolte della tua partita: niente è perso, riprovo al prossimo avvio.', old: true };
  }
}

// l'eroe o il veicolo salvati dove ora c'è un palazzo: in strada, nel punto più vicino. Va chiamata coi riquadri attorno già
// costruiti; sp è il punto di partenza di main.js, che segue l'eroe (o l'auto)
const dentro = (x, z, r) => { let s = false; const n = r.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) s = !s; } return s; };
export function fuori(world, G, sp) {
  const pieno = (x, z, R) => [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].some(([a, b]) => { const y = world.surfaceAt(x + a, z + b);
    return world.nearColliders(x + a, z + b, 2).some((c) => c.r && !(c.y1 !== undefined && c.y1 < y + 0.3) && !(c.y0 !== undefined && c.y0 > y + 2) && dentro(x + a, z + b, c.r)); });
  const via = (p, R, side) => {
    if (!p || !world.tileAt(p[0], p[1]) || !pieno(p[0], p[1], R)) return p;
    const r = world.nearestRoad(p[0], p[1], 250); if (!r) return p;
    const nx = Math.cos(r.a), nz = -Math.sin(r.a), s = (p[0] - r.x) * nx + (p[1] - r.z) * nz < 0 ? -1 : 1;
    for (const o of side ? [r.hw + 1, r.hw + 0.3, r.hw - 0.8, 0] : [Math.max(0, r.hw - 1.4), 0]) {   // a piedi sul bordo dalla parte del palazzo, il veicolo accostato
      const x = r.x + nx * o * s, z = r.z + nz * o * s; if (!pieno(x, z, R)) return [+x.toFixed(1), +z.toFixed(1), +r.a.toFixed(3)];
    }
    return [+r.x.toFixed(1), +r.z.toFixed(1), +r.a.toFixed(3)];
  };
  G.hero = via(G.hero, 0.35, true); G.car = via(G.car, 1.1, false);
  const p = G.hero || G.car; if (p) { sp.x = p[0]; sp.z = p[1]; sp.a = p[2]; sp.y = p[3]; }
}
