// Banco di prova del traffico (gt60): fa girare la classe Traffic vera, senza disegnare, in una quindicina di posti e per molti
// minuti di gioco, col giocatore fermo, che guida, che lascia l'auto di traverso, nella corsia o dentro una rotonda, che tampona o che spara, e misura quantità, code, stalli,
// contatti, nascite in vista, frenate, velocità e costo. Uso:
//   node tools/traffico.mjs [--js cartella/js] [--min 6] [--posti savona,aurelia] [--modi fermo,guida,traverso,lasciata,anello,rovescia,rovinc,pedone,urti,spari] [--k 1] [--ora 12] [--seme 1] [--json file] [--stalli] [--moto [--top 8] [--scie file] [--vero --maschere dir]] [--dec]
// Il mondo qui è finto (niente muri né auto in sosta, la strada alla sua quota): quello che dipende da loro va guardato nel gioco.
import { register } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const JS = path.resolve(arg('js', path.join(ROOT, 'js'))), MIN = +arg('min', 6), SEME = +arg('seme', 1), KT = +arg('k', 1), ORA = +arg('ora', 12), DT = 1 / 30;

// three.js dal progetto, e quel poco di pagina che i moduli toccano quando si caricano
const three = pathToFileURL(path.join(ROOT, 'vendor/three.module.min.js')).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true, format: 'module' } : n(s, c); } export async function load(u, c, n) { return u.startsWith('file:') && u.includes('.js') ? n(u, { ...c, format: 'module' }) : n(u, c); }`));
const niente = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === 'width' || k === 'height' ? 256 : niente), apply: () => niente, set: () => true, construct: () => niente });
globalThis.document = { createElement: () => niente, createElementNS: () => niente, addEventListener() {}, querySelector: () => niente, body: niente }; globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.self = globalThis;
globalThis.Image = function () { return niente; }; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.location = { search: '' };
// sempre la stessa sorte
let sd = SEME >>> 0; const semina = (n) => { sd = (SEME * 7919 + n * 104729) >>> 0; };
Math.random = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const mod = (f) => import(pathToFileURL(path.join(JS, f)).href + versione); const versione = (readFileSync(path.join(JS, 'traffic.js'), 'utf8').match(/bodies\.js(\?v=\w+)/) || [])[1] || '';
const { Traffic, Net } = await mod('traffic.js'), { contact, inertia } = await mod('bodies.js'), { VEHICLES } = await mod('vehicles.js'), { DN } = await mod('daynight.js'), { RIB, strappo } = existsSync(path.join(JS, 'ribalta.js')) ? await mod('ribalta.js') : { RIB: {} };   // (--js di una versione di prima della gt72: niente ribaltamenti)
{ const { specOf } = await mod('vehicles.js'); RIB.spec = specOf; RIB.veicoli = VEHICLES; }
const { Movimento } = await import('./movimento.mjs'), MOTO = process.argv.includes('--moto'), VERO = process.argv.includes('--vero'), TOP = +arg('top', 0), { Decisioni } = await import('./decisioni.mjs'), DEC = process.argv.includes('--dec'), IMM = process.argv.includes('--imm') ? (await import('./immissioni.mjs')).Immissioni : null, IM = [], VM = VERO ? await mondoVero() : null;   // (gt72) come si muovono: tools/movimento.mjs
const RETE = readFileSync(path.join(ROOT, 'data/net.json'), 'utf8');

// i posti: nome, punto vicino al quale si comincia (si prende il tratto più vicino)
const POSTI = { savona: [-2900, 3700, 'Savona, corso Mazzini'], saffi: [-2815, 2941, 'Savona, piazza Saffi (rotonda)'], ricci: [-3450, 2350, 'Savona, corso Ricci'], folconi: [-3374, 3570, 'Savona, largo dei Folconi (rotonda)'], londra: [-2301, 3505, 'porto di Savona, rotonda Londra'], legino: [-4023, 4288, 'Savona, rotonda di via Stalingrado'], nizza: [-4900, 5250, 'via Nizza (Aurelia)'], casello: [-5380, 5579, 'rotonda del casello di Savona'], spotorno: [-1861, 2003, 'Savona, rotonda di via Valloria'], famagosta: [-2096, 2844, 'Savona, via Famagosta'],
  autostrada: [-1182, 801, 'autostrada, galleria Pasasco'], marina: [-1050, 1560, 'Albissola Marina, Aurelia'], capo: [300, 640, 'Albisola Capo, corso Ferrari'], superiore: [-222, -150, 'Albisola Superiore (rotonda)'], grana: [-967, -763, 'Grana, via Saettone (rotonda)'], gialle: [4167, -1819, 'Celle, largo Fiamme Gialle (rotonda)'], celle: [3150, -900, 'Celle, Aurelia'], collina: [3005, -1855, 'Celle, via Belvedere (collina)'], sanda: [1750, -1830, 'via Sanda (collina)'], mare: [1800, 315, 'Aurelia fra Albisola e Celle'], pace: [-380, -2050, 'via della Pace, verso i monti'] };
const posti = arg('posti', Object.keys(POSTI).join(',')).split(','), modi = arg('modi', 'fermo,guida,traverso,urti').split(',');

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), angolo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const mondo = () => ({ x0: -6800, z0: -2800, TILE: 200, tiles: { get: () => 1 }, dynT: [], surfaceAt: (x, z, y) => (y > 1e8 ? 0 : y - 0.5), groundAt: () => 0, nearColliders: (x, z, r, o = []) => o, smash() {}, smashWall() {}, roadAt: () => 0, paveAt: () => 0, isWater: () => false });
// (gt72) --vero: il mondo del gioco (tools/mondo_nodo.mjs), coi riquadri attorno al posto. Le maschere di strada e marciapiede stanno nelle immagini
// dei riquadri: servono decodificate, 256x256x2 byte l'una (--maschere cartella, file k.rg)
async function mondoVero() { const M = (await import('./mondo_nodo.mjs')).apri(), W = M.world, D = arg('maschere'); W.walkGrid = (t) => { if (t.wg) return t.wg; const N = 256, G = new Uint8Array(N * N), R = new Uint8Array(N * N); try { const b = readFileSync(path.join(D, t.k + '.rg')); for (let i = 0; i < N * N; i++) { R[i] = b[i * 2]; G[i] = b[i * 2 + 1]; } } catch { /* senza maschere: niente marciapiedi */ } return t.wg = { G, R, B: R, N }; }; return M; }
const scena = { add() {}, remove() {} }, SPEC = { L: 4.4, W: 1.8, m: 1280, Iz: 2200 };
const med = (L, q) => { if (!L.length) return 0; const S = L.slice().sort((a, b) => a - b); return S[Math.min(S.length - 1, Math.floor(q * S.length))]; };

// perché un'auto è ferma: si risale la fila fino a chi la blocca
function perche(T, c) {
  let q = c, n = 0; const via = new Set(); while (q.who && q.who.npc && q.who.v < 0.5 && !via.has(q) && n++ < 30) { via.add(q); q = q.who; }
  const net = T.net, R = q.route, B = R[1], J = net.nodes[R[0].b], dove = `${Math.round(q.x)},${Math.round(q.z)}`;
  let s; if (via.has(q)) s = 'in giro (si aspettano a vicenda)'; else if (q.free || q.fly) s = 'auto urtata o senza guida'; else if (q.park) s = 'mezzo di soccorso'; else if (q.who) s = q.who === T.P ? 'giocatore' : q.who.corpse ? 'corpo a terra' : q.who.npc ? 'dietro a chi va piano' : 'veicolo lasciato in strada';
  else if (q.turn) s = 'dentro un incrocio'; else if (J.sig && net.sigState(J, R[0], T.t) < 2) s = 'semaforo'; else if (B && B.cars.some((k) => k.v < 1.5 && k.s < B.c0 + 9)) s = 'uscita piena'; else s = J.rb ? 'rotonda' : R[0].yt === 2 ? 'stop' : 'precedenza';
  return { s, dove, n: via.size };
}

// a richiesta (STATO=secondi): che cosa sta facendo ogni auto ferma
function stato(T) {
  for (const c of T.cars) if (c.v < 0.5) { const w = perche(T, c), n = T.net.nodes[c.route[0].b]; console.log('   ', c.id, VEHICLES[c.k].k, `${c.x.toFixed(0)},${c.z.toFixed(0)}`, 'fermo', c.idle.toFixed(0), 'attesa', c.wait.toFixed(0), c.turn ? 'svolta ' + c.turn.A.id + '>' + c.turn.B.id : `tratto ${c.route[0].id} ${c.s.toFixed(0)}/${(c.route[0].L - c.route[0].c1).toFixed(0)}`, 'poi', c.route.slice(1, 5).map((A) => A.id + (A.f & 1 ? 'r' : '') + '[' + (A.L - A.c0 - A.c1).toFixed(0) + ']').join(' '), 'chi', c.who ? c.who.id || 'altro' : '-', w.s, 'impegno', c.commit, 'ceduto', n.ced ? n.ced.c.id : '-', 'dentro', n.inside.map((q) => q.id).join(), 'prenotato', n.book.filter((q, i) => !(i % 2)).map((q) => q.id).join(), c.fear ? c.fear.st : '', c.man ? 'manovra ' + c.man.n : '', c.back > 0 ? 'indietro' : '', c.free ? 'LIBERA' + (c.stall ? ' piantata' : '') + (c.fled ? ' lasciata' : '') + ' volte ' + (c.volte || 0) + ' fra ' + (c.storta || 0).toFixed(1) : ''); }
}

function prova(posto, modo, k) {
  semina(k); const M = { posto, modo, n80: [], n150: [], n225: [], want: [], ferme: 0, tot: 0, stalli: {}, lunghi: {}, punti: {}, nate: 0, sparite: 0, contatti: 0, inch: 0, vq: 0, vn: 0, ms: 0, fot: 0, clacson: 0, coda: 0, piedi: 0, tmax: 0, durate: [], ingh: 0, via: [], causa: {} };
  const W = VERO ? VM.world : mondo(), T = new Traffic(scena, W); if (VERO) { VM.attorno(POSTI[posto][0], POSTI[posto][1], +arg('raggio', 2)); for (const t of W.tiles.values()) for (const q of t.coll) if (q.b && q.b.car) q.kk = 1; } T.net = new Net(JSON.parse(RETE)); T.lights(); DN.hour = ORA; if (KT !== 1) T.K = KT;
  const mv = MOTO ? new Movimento(T, VEHICLES, VERO ? W : null, JSON.parse(RETE).names) : null; if (mv && arg('scie')) mv.tr = new Map(); M.mv = mv; const RJ = DEC ? JSON.parse(RETE) : null; let ost = null; const dc = DEC ? new Decisioni(T, RJ, () => ost) : null; M.dc = dc; const im = IMM ? new IMM(T) : null; if (im) IM.push(im);
  const net = T.net, o = {}, [px, pz] = POSTI[posto]; let A = null, s = 0, bd = 1e9;
  for (const X of net.arcs) { if (X.f & 1 || X.L < 12 || X.rank < (posto === 'autostrada' ? 10 : 6)) continue; for (let q = X.c0 + 3; q < X.L - X.c1 - 3; q += 4) { net.pos(X, q, 0, o); const d = Math.hypot(o.x - px, o.z - pz); if (d < bd) { bd = d; A = X; s = q; } } }
  net.pos(A, s, A.lane, o);
  const car = { x: o.x, y: o.y, z: o.z, yaw: Math.atan2(o.tx, o.tz), u: 0, v: 0, r: 0, S: SPEC, circles: [[1.3, 0.9], [0, 0.9], [-1.3, 0.9]], prev: {} };
  const hero = { x: 0, y: o.y, z: 0, a: car.yaw }, foot = modo !== 'guida', X = { L: SPEC.L, W: SPEC.W, m: SPEC.m, horn: false, siren: false, view: { x: 0, z: 0, dx: 0, dz: 1 } };
  const lato = (d, off) => { net.pos(A, clamp(s + d, A.c0, A.L - A.c1), off, o); return o; };
  if (foot) { lato(0, A.hw + 1.6); hero.x = o.x; hero.z = o.z; lato(-6, A.hw + 3.2); car.x = o.x; car.z = o.z; }
  let R = [A], sg = s, v = 0, off = 0, bloc = 0, C = { n: 0 }; const visti = new Map(), toc = new Set(), vista = (x, z, D) => { const dx = x - X.view.x, dz = z - X.view.z, d = Math.hypot(dx, dz); return d < D && dx * X.view.dx + dz * X.view.dz > 0.6 * d; };
  const N = Math.round(MIN * 60 / DT); let va = 0, primo = true;
  for (let f = 0; f < N; f++) {
    const t = f * DT;
    if (modo === 'guida') {   // il giocatore segue le strade, un po' più svelto del traffico, e si ferma dietro a chi trova
      const Q = R[0]; while (R.length < 6) { const L = R[R.length - 1], B = T.pick(L, { route: R, big: false }); if (!B) { R.push(net.nodes[L.b].out[0] || L); break; } R.push(B); }
      let lim = Math.min(Q.vmax * 1.12, net.capAt(Q, sg) * 1.15), g = 1e9, vl = 0;
      { const rest = Q.L - sg, B = R[1]; if (B) lim = Math.min(lim, Math.sqrt((Math.max(3.5, net.turn(Q, B).v)) ** 2 + 5 * rest)); }
      const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); for (const c of T.cars) { const dx = c.x - car.x, dz = c.z - car.z, a = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (a > 0 && a < 45 && l < 1.9 && Math.abs(c.y - car.y) < 3) { const q = a - (c.L + SPEC.L) / 2; if (q < g) { g = q; vl = Math.max(0, (c.hx * fx + c.hz * fz) * c.v); } } }
      let a = v < lim ? 3 : -5; if (g < 1e8) a = Math.min(a, 3 * (1 - ((2 + v * 0.8 + v * (v - vl) / 6) / Math.max(g, 0.1)) ** 2)); v = Math.max(0, v + clamp(a, -8, 3) * DT);
      bloc = v < 0.3 ? bloc + DT : 0; if (bloc > 9) { sg += 22; bloc = 5; }   // un giocatore vero gira attorno
      sg += v * DT; while (sg > R[0].L && R.length > 1) { sg -= R[0].L; R.shift(); }
      net.pos(R[0], sg, R[0].lane, o); const yw = Math.atan2(o.tx, o.tz), l = Math.hypot(o.x - car.x, o.z - car.z); const kk = l > 4 ? 1 : 0.35; car.x += (o.x - car.x) * kk; car.z += (o.z - car.z) * kk; car.y = o.y; car.yaw += angolo(yw - car.yaw) * 0.2; car.u = v; car.v = 0; car.r = 0;
      va += angolo(car.yaw - va) * 0.08; X.view.x = car.x - Math.sin(va) * 7; X.view.z = car.z - Math.cos(va) * 7;
    } else {
      if ((modo === 'traverso' || modo === 'lasciata') && t >= 40 && !C.n) { C.n = 1; lato(Math.min(18, A.L - A.c1 - s - 3), modo === 'lasciata' ? A.lane : 0); car.x = o.x; car.z = o.z; car.y = o.y; car.yaw = Math.atan2(o.tx, o.tz) + (modo === 'lasciata' ? 0.12 : Math.PI / 2); ost = { x: o.x, y: o.y, z: o.z, hx: o.tx, hz: o.tz, r: modo === 'lasciata' ? 2.2 : 0.9 }; }
      if (modo === 'anello' && t >= 40 && !C.n) { C.n = 1; hero.x += 25; hero.z -= 15; let Y = null, d = 1e9; for (const X of net.arcs) if (X.f & 1 && X.L > 7) { net.pos(X, X.L / 2, 0, o); const q = Math.hypot(o.x - px, o.z - pz); if (q < d) { d = q; Y = X; } } net.pos(Y, Y.L / 2, Y.lane, o); car.x = o.x; car.z = o.z; car.y = o.y; car.yaw = Math.atan2(o.tx, o.tz); ost = { x: o.x, y: o.y, z: o.z, hx: o.tx, hz: o.tz, r: 2.2 }; }   // nella corsia di un anello
      if (modo === 'pedone' && t >= 40) {   // uno che ciondola in mezzo alla corsia: qualche passo, una pausa, e ancora
        const q = C.p || (C.p = { v: 0, L: 0.6, W: 0.6, r: 0.35, offs: [0], stat: true, walker: true, ped: {}, a: 0, b: 0, x: 0, y: 0, z: 0, hx: 0, hz: 1 }); q.a = Math.sin(t * 0.21) * 1.6 + Math.sin(t * 0.83) * 0.3; q.b = Math.sin(t * 0.17 + 1) * 1.1;
        lato(Math.min(18, A.L - A.c1 - s - 3) + q.a, A.lane + q.b); q.x = o.x; q.z = o.z; q.y = o.y; q.hx = o.tx; q.hz = o.tz; T.pedBod.length = 0; T.pedBod.push(q); ost = ost || { x: o.x, y: o.y, z: o.z, hx: o.tx, hz: o.tz, r: 0.35 };
        for (const c of T.cars) { const dx = q.x - c.x, dz = q.z - c.z, al = dx * c.hx + dz * c.hz, si = dz * c.hx - dx * c.hz; if (Math.abs(al) < c.L / 2 + 0.3 && Math.abs(si) < c.W / 2 + 0.3) { if (process.env.SFIORA && !c._pt && c.v > 3) console.log(`SFIORA ${posto} t${t.toFixed(1)} ${c.id} v${c.v.toFixed(1)} si ${si.toFixed(1)} al ${al.toFixed(1)} verso ${(c.hx * q.hx + c.hz * q.hz).toFixed(1)} lat ${c.lat.toFixed(1)} chi ${c.who === q ? 'lui' : c.who ? 'altro' : '-'} ${c.turn ? 'svolta' : ''} ${c.ovB ? 'schiva' : ''} hw${A.hw} b${q.b.toFixed(1)}`); if (!c._pt) M.pedoni = (M.pedoni || 0) + 1; c._pt = true; if (c.v > (M.pedv || 0)) M.pedv = c.v; } else if (al > 6 || al < -6) c._pt = false; if (Math.abs(al) < c.L / 2 && Math.abs(si) < 3.5 && c.v > 0.3) { (M.pasv || (M.pasv = [])).push(c.v); M.pasd = M.pasd || []; M.pasd.push(Math.abs(si) - c.W / 2); } }
      }
      if ((modo === 'rovescia' || modo === 'rovinc') && t >= 40 && !C.fine) {   // (gt72) un'auto del traffico si ribalta nella sua corsia (rovinc: dentro un incrocio o una rotonda) e resta lì: le altre le girano attorno come a un'auto lasciata
        if (!C.c) { let d = 70; for (const c of T.cars) { const q = Math.hypot(c.x - hero.x, c.z - hero.z); if (q < d && !c.two && !c.free && (modo === 'rovinc' ? c.turn || c.route[0].f & 1 : !c.turn) && c.v > (modo === 'rovinc' ? 3 : 5)) { d = q; C.c = c; } } C.g = 0; if (C.c && !VERO) { const f0 = W.surfaceAt, q = C.c, y0 = q.y; W.surfaceAt = (x, z, y) => (Math.abs(x - q.x) + Math.abs(z - q.z) < 9 ? y0 : f0(x, z, y)); W.groundAt = () => y0; } }   // il mondo finto non ha un suolo vero: lì sotto si mette un piano
        const c = C.c; if (c && (!c.rib || c.rib.fermo)) { if (c.rib && c.rib.rovesciata || C.g > 8) { C.fine = true; c.keep = !!c.rib; ost = { x: c.x, y: c.y, z: c.z, hx: c.hx, hz: c.hz, r: 0.9 }; M.rovd = `${c.x.toFixed(0)},${c.z.toFixed(0)} ${c.rib ? 'su ' + c.rib.su.toFixed(1) : 'no'}`; C.d = 0; } else { C.g++; T.launch(c, c.hz * 1.5, 2.5, -c.hx * 1.5, 0); if (c.rib) { c.rib.w.fill(0); strappo(c.rib, 0, 0, 0, -c.hx * (2.4 + C.g * 0.35), 0, -c.hz * (2.4 + C.g * 0.35)); } } }
      }
      if (C.fine && f % 30 === 0) { for (const b of T.fissi) if (b === C.c) C.d++; M.rovd = M.rovd.replace(/ fissa.*|$/, ` fissa ${C.d} s su ${(t - 40).toFixed(0)}`); }
      if (modo === 'spari' && t >= 45 && f % 900 < 90 && f % 15 === 0 && T.alarm) T.alarm(hero.x, hero.z, 55, 0.95);
      if (modo === 'urti' && t > 20 && f % 540 === 0) {   // una botta come quelle del giocatore: la prima auto che passa scivola via di traverso
        let b = null, d = 60; for (const c of T.cars) { const q = Math.hypot(c.x - hero.x, c.z - hero.z); if (q < d && !c.free && !c.fly && c.v > 2) { d = q; b = c; } } if (b) { T.freeze(b, 'player'); const a = Math.random() * 6.28; b.vx += Math.sin(a) * 3.5; b.vz += Math.cos(a) * 3.5; b.w += (Math.random() - 0.5) * 3.2; }
      }
      va = t * 0.12 + Math.sin(t * 0.31) * 0.8; X.view.x = hero.x - Math.sin(va) * 4; X.view.z = hero.z - Math.cos(va) * 4;
    }
    if (C.n === 1) { C.n = 2; for (const c of T.cars) if (Math.hypot(c.x - car.x, c.z - car.z) < c.L / 2 + 3.5) c.dead = true; }   // dove si lascia l'auto non c'era nessuno
    X.view.dx = Math.sin(va); X.view.dz = Math.cos(va); car.prev.x = car.x; car.prev.z = car.z; car.prev.yaw = car.yaw;
    const t0 = performance.now(); T.update(DT, car, true, foot ? hero : null, X); const dt = performance.now() - t0; if (f > 60) { M.ms += dt; M.fot++; if (dt > M.tmax) M.tmax = dt; }
    if (mv) mv.passo(DT); if (im) im.passo(DT); if (dc) dc.passo(DT);
    const P = T.P; for (const e of T.events) if (e.t === 'honk') M.clacson++; else if (e.t === 'fuori') M.piedi++;
    // chi è nato, chi è sparito, chi frena, chi è fermo
    const ora = new Set(); let n80 = 0, n150 = 0, n225 = 0, fermi = 0;
    for (const c of T.cars) {
      const id = c.id, d = Math.hypot(c.x - P.x, c.z - P.z); ora.add(id); if (d < 80) n80++; if (d < 150) n150++; if (d < 226) n225++;
      let q = visti.get(id); if (!q) { visti.set(id, q = { v: c.v, v2: c.v, b: 0, f: 0, x: c.x, z: c.z, w: '' }); if (f > 40 && vista(c.x, c.z, 160)) { M.nate++; } }
      if (c.v < q.v2 - 10.4 * DT && !c.free && !c.fly && !c.man) { if (!q.b) M.inch++; q.b = 8; } else if (q.b) q.b--;   // su due fotogrammi: lontano il traffico può fare un passo doppio
      if (c.v < 0.3 && !(c.fled && c.free)) { q.f += DT; fermi++; if (q.f > 16 && !(f % 15)) q.pw = perche(T, c).s; if (q.f > 30 && !q.s30) { q.s30 = true; const w = perche(T, c); q.w = w.s; M.stalli[w.s] = (M.stalli[w.s] || 0) + 1; } if (q.f > 60 && !q.s60) { q.s60 = true; const w = perche(T, c); M.lunghi[w.s] = (M.lunghi[w.s] || 0) + 1; const kq = w.s + ' @ ' + w.dove; M.punti[kq] = (M.punti[kq] || 0) + 1; } } else if (c.v > 1) { if (q.f > 8) M.durate.push(q.f); q.f = 0; q.s30 = q.s60 = false; }
      const Ac = c.turn ? null : c.route[0]; if (Ac && !c.free && !c.fly && !c.bici) { M.vq += c.v / Ac.vmax; M.vn++; }
      q.v2 = q.v; q.v = c.v; q.x = c.x; q.z = c.z; q.big = c.keep;
    }
    M.tot += T.cars.length * DT; M.ferme += fermi * DT;
    for (const [id, q] of visti) if (!ora.has(id)) { if (f > 40 && vista(q.x, q.z, 160)) M.sparite++; if (q.f > 8) { M.durate.push(q.f); if (q.f > 18) { M.ingh++; M.causa[q.pw] = (M.causa[q.pw] || 0) + 1; } } visti.delete(id); }
    if (f % 5 === 0) { const L = T.cars, tn = new Set(); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.fly || b.fly || Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 11 || Math.abs(a.y - b.y) > 2) continue; if (contact(a, b)) { const kk = a.id + '_' + b.id; tn.add(kk); if (!toc.has(kk)) { M.contatti++; if (process.env.CONTATTI) { const S = (c) => `${c.id} ${VEHICLES[c.k].k} v${c.v.toFixed(1)} ${c.turn ? 'svolta ' + c.turn.A.id + '>' + c.turn.B.id + ' ' + c.u.toFixed(0) + '/' + c.turn.len.toFixed(0) : 'tratto ' + c.route[0].id + ' ' + c.s.toFixed(0) + '/' + c.route[0].L.toFixed(0) + ' hw' + c.route[0].hw + (c.route[0].f & 1 ? 'r' : '')} lat${c.lat.toFixed(1)}${c.free ? ' LIBERA' : ''}${c.man ? ' MAN' : ''}${c.back > 0 ? ' INDIETRO' : ''}${c.ovB ? ' AGGIRA' : ''}${c.skip ? ' SALTA' : ''}${c.fear ? ' ' + c.fear.st : ''} L${c.L.toFixed(1)}x${c.W.toFixed(1)} @${c.x.toFixed(1)},${c.z.toFixed(1)}<${c.hx.toFixed(2)},${c.hz.toFixed(2)}> chi ${c.who ? c.who.id || "altro" : "-"}`; console.log(`   contatto t${t.toFixed(0)} ${a.x.toFixed(0)},${a.z.toFixed(0)} versi ${(a.hx * b.hx + a.hz * b.hz).toFixed(2)} | ${S(a)} | ${S(b)}`); } } } } toc.clear(); for (const q of tn) toc.add(q); }
    if (process.env.STATO && f === Math.round(+process.env.STATO / DT)) stato(T);
    if (f % 30 === 0 && t > 10) { M.n80.push(n80); M.n150.push(n150); M.n225.push(n225); M.want.push(T.want); { const w = {}; let m = 0; for (const c of T.cars) { const q = (c.turn ? c.turn.B : c.route[0]).name; m = Math.max(m, w[q] = (w[q] || 0) + 1); } M.via.push(T.cars.length ? m / T.cars.length : 0); } let cd = 0; for (const c of T.cars) if (c.v < 0.5 && c.who && c.who.npc) cd++; M.coda = Math.max(M.coda, cd); }
  }
  return M;
}

const mm = (L) => `${Math.min(...L)}/${(L.reduce((a, b) => a + b, 0) / L.length).toFixed(1)}/${Math.max(...L)}`, sdv = (L) => { const m = L.reduce((a, b) => a + b, 0) / L.length; return Math.sqrt(L.reduce((a, b) => a + (b - m) ** 2, 0) / L.length); };
const out = []; let k = 0; console.log('posto       modo      entro 80 m    entro 150 m   entro 225 m   volute ferme% v/lim  fermate>30s >60s inghiottite  peggiore coda contatti nate sparite inchiodate clacson  ms');
for (const p of posti) for (const m of modi) {
  k++; const M = prova(p, m, k); if (MOTO && TOP < 0) for (const r of M.mv.righe(-TOP)) console.log('  ', r); if (arg('scie')) { writeFileSync(`${arg('scie')}-${p}-${m}.json`, JSON.stringify([...M.mv.tr])); M.mv.tr = null; } out.push(M); const somma = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  console.log([p.padEnd(11), m.padEnd(9), mm(M.n80).padEnd(13), mm(M.n150).padEnd(13), mm(M.n225).padEnd(13), (M.want.reduce((a, b) => a + b, 0) / M.want.length).toFixed(0).padStart(5), (100 * M.ferme / Math.max(1, M.tot)).toFixed(0).padStart(4), (M.vq / Math.max(1, M.vn)).toFixed(2).padStart(6), String(somma(M.stalli)).padStart(9), String(somma(M.lunghi)).padStart(6), String(M.ingh).padStart(6), med(M.durate, 1).toFixed(0).padStart(9) + 's', String(M.coda).padStart(4), String(M.contatti).padStart(6), String(M.nate).padStart(6), String(M.sparite).padStart(6), String(M.inch).padStart(8), String(M.clacson).padStart(8), (M.ms / M.fot).toFixed(3).padStart(8)].join(' '));
  if (process.argv.includes('--stalli')) for (const [q, n] of Object.entries(M.punti).sort((a, b) => b[1] - a[1]).slice(0, 5)) console.log('      ', n, q);
}
const S = (f) => out.reduce((a, M) => a + f(M), 0), tutti = (f) => { const r = {}; for (const M of out) for (const q in M[f]) r[q] = (r[q] || 0) + M[f][q]; return Object.entries(r).sort((a, b) => b[1] - a[1]).map((q) => q.join(' ')).join(', '); }, ore = S((M) => M.tot) / 3600;
console.log(`TOTALE ${out.length} prove, ${(MIN * out.length).toFixed(0)} min, ${ore.toFixed(1)} ore-auto | ferme ${(100 * S((M) => M.ferme) / S((M) => M.tot)).toFixed(1)}% | v/limite ${(S((M) => M.vq) / S((M) => M.vn)).toFixed(3)} | contatti ${S((M) => M.contatti)} | nate in vista ${S((M) => M.nate)} sparite in vista ${S((M) => M.sparite)} | inchiodate ${S((M) => M.inch)} | clacson ${S((M) => M.clacson)} | sparite perché bloccate ${S((M) => M.ingh)} | in una via sola ${(100 * S((M) => M.via.reduce((a, b) => a + b, 0) / M.via.length) / out.length).toFixed(0)}% | sbalzo medio (scarto tipo entro 150 m) ${(S((M) => sdv(M.n150)) / out.length).toFixed(2)} | ms ${(S((M) => M.ms) / S((M) => M.fot)).toFixed(3)}, per auto ${(S((M) => M.ms) / S((M) => M.fot) / (S((M) => M.tot) / (S((M) => M.fot) * DT)) * 1000).toFixed(1)} µs`);
if (S((M) => M.rovd ? 1 : 0)) console.log('rovesciate: ' + out.filter((M) => M.rovd).map((M) => `${M.posto} ${M.rovd}`).join('; '));
if (S((M) => M.pasv ? 1 : 0)) { const pv = [], pd = []; for (const M of out) if (M.pasv) { for (const q of M.pasv) pv.push(q); for (const q of M.pasd) pd.push(q); } pv.sort((a, b) => a - b); pd.sort((a, b) => a - b); console.log(`accanto a chi ciondola in strada: sfiorato ${S((M) => M.pedoni || 0)} volte (al più a ${(3.6 * Math.max(...out.map((M) => M.pedv || 0))).toFixed(0)} km/h), velocità nel passargli accanto metà ${(3.6 * pv[pv.length >> 1]).toFixed(0)} 90% ${(3.6 * pv[Math.floor(pv.length * 0.9)]).toFixed(0)} km/h, distanza metà ${pd[pd.length >> 1].toFixed(2)} 10% ${pd[Math.floor(pd.length * 0.1)].toFixed(2)} m`); }
console.log('fermate oltre 30 s: ' + tutti('stalli')); console.log('fermate oltre 60 s: ' + tutti('lunghi')); console.log('sparite bloccate: ' + tutti('causa')); if (S((M) => M.piedi)) console.log('scappati a piedi: ' + S((M) => M.piedi));
if (MOTO) { const T0 = out.map((M) => M.mv).reduce((a, b) => a.unisci(b)); console.log('MOVIMENTO'); for (const r of T0.righe(TOP)) console.log('  ' + r); for (const M of out) delete M.mv; }
if (IMM) { const a = IM[0]; for (const b of IM.slice(1)) { a.S.push(...b.S); a.dritta.push(...b.dritta); } console.log('IMMISSIONI\n' + a.scrivi()); }
if (DEC) { const T0 = out.map((M) => M.dc).reduce((a, b) => a.unisci(b)); console.log('DECISIONI'); for (const r of T0.righe()) console.log('  ' + r); if (arg('decjson')) writeFileSync(arg('decjson'), JSON.stringify(T0.dati())); for (const M of out) delete M.dc; }
if (arg('json')) writeFileSync(arg('json'), JSON.stringify(out));
process.exit(0);
